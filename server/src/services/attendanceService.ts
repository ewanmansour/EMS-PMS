import prisma from '../prisma/client';
import { AttendanceRepository, AttendanceFilters } from '../repositories/attendanceRepository';
import { EmployeeRepository } from '../repositories/employeeRepository';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';
import fs from 'fs';
import path from 'path';

export class AttendanceService {
  private attendanceRepo = new AttendanceRepository();
  private employeeRepo = new EmployeeRepository();

  private getSettings() {
    try {
      const settingsFilePath = path.join(__dirname, '../prisma/settings.json');
      if (fs.existsSync(settingsFilePath)) {
        return JSON.parse(fs.readFileSync(settingsFilePath, 'utf-8'));
      }
    } catch (error) {
      console.error('Error reading settings file:', error);
    }
    return {
      workingHours: {
        start: '09:00',
        end: '17:00',
        gracePeriodMinutes: 15,
      },
      timezone: 'UTC',
    };
  }

  private getNormalizedToday(timeZone: string): Date {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = parseInt(parts.find(p => p.type === 'year')!.value);
    const month = parseInt(parts.find(p => p.type === 'month')!.value);
    const day = parseInt(parts.find(p => p.type === 'day')!.value);
    return new Date(Date.UTC(year, month - 1, day));
  }

  async checkIn(userId: string, ipAddress?: string): Promise<any> {
    // 1. Fetch employee matching userId
    const employee = await this.employeeRepo.findByUserId(userId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    if (employee.status !== 'Active') {
      throw new AppError(`Cannot check in. Employee account status is ${employee.status.toLowerCase()}`, 400);
    }

    // Load settings
    const settings = this.getSettings();
    const timeZone = settings.timezone || 'UTC';

    // 2. Normalize today's date (Midnight UTC of target timezone)
    const today = this.getNormalizedToday(timeZone);

    // 3. Verify if already checked-in today
    const existing = await this.attendanceRepo.findByEmployeeAndDate(employee.id, today);
    if (existing) {
      throw new AppError('You have already checked in today.', 400);
    }

    // 4. Calculate if late in target timezone
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const timeParts = formatter.formatToParts(now);
    const currentHour = parseInt(timeParts.find(p => p.type === 'hour')!.value);
    const currentMinute = parseInt(timeParts.find(p => p.type === 'minute')!.value);

    const startTimeStr = settings.workingHours?.start || '09:00';
    const [startHour, startMinute] = startTimeStr.split(':').map(Number);
    const gracePeriod = settings.workingHours?.gracePeriodMinutes ?? 15;

    const limitInMinutes = startHour * 60 + startMinute + gracePeriod;
    const currentInMinutes = currentHour * 60 + currentMinute;

    const isLate = currentInMinutes > limitInMinutes;
    const status = isLate ? 'Late' : 'Present';

    // 5. Save Check-in
    const attendance = await this.attendanceRepo.createCheckIn({
      employeeId: employee.id,
      date: today,
      checkIn: now,
      checkInIp: ipAddress,
      status,
      isLate,
    });

    await activityLogService.log({
      userId,
      action: 'CLOCK_IN',
      table: 'attendance',
      recordId: attendance.id,
      newValue: attendance,
    });

    return attendance;
  }

  async checkOut(userId: string): Promise<any> {
    const employee = await this.employeeRepo.findByUserId(userId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    // Load settings
    const settings = this.getSettings();
    const timeZone = settings.timezone || 'UTC';
    const today = this.getNormalizedToday(timeZone);

    // Find active check-in
    const attendance = await this.attendanceRepo.findByEmployeeAndDate(employee.id, today);
    if (!attendance) {
      throw new AppError('You have not checked in today yet.', 400);
    }

    if (attendance.checkOut) {
      throw new AppError('You have already checked out today.', 400);
    }

    const now = new Date();
    const checkInTime = new Date(attendance.checkIn);

    // Calculate working hours
    const msWorked = now.getTime() - checkInTime.getTime();
    const workingHours = parseFloat((msWorked / (1000 * 60 * 60)).toFixed(2));

    // Parse start and end hours for work calculations
    const startTimeStr = settings.workingHours?.start || '09:00';
    const endTimeStr = settings.workingHours?.end || '17:00';
    const [startHour, startMinute] = startTimeStr.split(':').map(Number);
    const [endHour, endMinute] = endTimeStr.split(':').map(Number);

    const standardWorkHours = (endHour * 60 + endMinute - (startHour * 60 + startMinute)) / 60;

    // Calculate Overtime
    const overtime = workingHours > standardWorkHours 
      ? parseFloat((workingHours - standardWorkHours).toFixed(2)) 
      : 0.0;

    // Detect Early Leave in target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const timeParts = formatter.formatToParts(now);
    const currentHour = parseInt(timeParts.find(p => p.type === 'hour')!.value);
    const currentMinute = parseInt(timeParts.find(p => p.type === 'minute')!.value);

    const endLimitInMinutes = endHour * 60 + endMinute;
    const currentInMinutes = currentHour * 60 + currentMinute;
    const isEarlyLeave = currentInMinutes < endLimitInMinutes;

    // Update Status
    let status = attendance.status; // Retain 'Late' if it was late
    if (isEarlyLeave) {
      status = 'Half Day'; // Or could just mark early leave flag
    }

    const updated = await this.attendanceRepo.updateCheckOut(attendance.id, {
      checkOut: now,
      workingHours,
      status,
      isEarlyLeave,
      overtime,
    });

    await activityLogService.log({
      userId,
      action: 'CLOCK_OUT',
      table: 'attendance',
      recordId: attendance.id,
      newValue: updated,
    });

    return updated;
  }

  async getTodayStats(): Promise<any> {
    const settings = this.getSettings();
    const timeZone = settings.timezone || 'UTC';
    const today = this.getNormalizedToday(timeZone);
    return this.attendanceRepo.getTodayStats(today);
  }

  async getAttendanceHistory(filters: AttendanceFilters, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const logs = await this.attendanceRepo.findMany(filters, skip, limit);
    const total = await this.attendanceRepo.count(filters);

    return {
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getMyStatus(userId: string): Promise<any> {
    const employee = await this.employeeRepo.findByUserId(userId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    const settings = this.getSettings();
    const timeZone = settings.timezone || 'UTC';
    const today = this.getNormalizedToday(timeZone);

    const attendance = await this.attendanceRepo.findByEmployeeAndDate(employee.id, today);
    return {
      checkedIn: !!attendance,
      checkedOut: !!attendance?.checkOut,
      attendance,
    };
  }
}
export const attendanceService = new AttendanceService();
