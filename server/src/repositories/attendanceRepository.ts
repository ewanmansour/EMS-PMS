import prisma from '../prisma/client';
import { Attendance } from '@prisma/client';

export interface AttendanceFilters {
  employeeId?: string;
  departmentId?: string;
  date?: Date;
  startDate?: Date;
  endDate?: Date;
  status?: string;
}

export class AttendanceRepository {
  async createCheckIn(data: {
    employeeId: string;
    date: Date;
    checkIn: Date;
    checkInIp?: string;
    status: string;
    isLate: boolean;
  }): Promise<Attendance> {
    return prisma.attendance.create({
      data: {
        employeeId: data.employeeId,
        date: data.date,
        checkIn: data.checkIn,
        checkInIp: data.checkInIp || null,
        status: data.status,
        isLate: data.isLate,
      },
    });
  }

  async updateCheckOut(
    id: string,
    data: {
      checkOut: Date;
      workingHours: number;
      status: string;
      isEarlyLeave: boolean;
      overtime: number;
    }
  ): Promise<Attendance> {
    return prisma.attendance.update({
      where: { id },
      data: {
        checkOut: data.checkOut,
        workingHours: data.workingHours,
        status: data.status,
        isEarlyLeave: data.isEarlyLeave,
        overtime: data.overtime,
      },
    });
  }

  async findById(id: string): Promise<Attendance | null> {
    return prisma.attendance.findUnique({ where: { id } });
  }

  async findByEmployeeAndDate(employeeId: string, date: Date): Promise<Attendance | null> {
    return prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date,
        },
      },
    });
  }

  async findMany(
    filters: AttendanceFilters,
    skip: number = 0,
    take: number = 10
  ): Promise<any[]> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.status) whereClause.status = filters.status;
    if (filters.date) whereClause.date = filters.date;

    if (filters.startDate || filters.endDate) {
      whereClause.date = {};
      if (filters.startDate) whereClause.date.gte = filters.startDate;
      if (filters.endDate) whereClause.date.lte = filters.endDate;
    }

    if (filters.departmentId) {
      whereClause.employee = {
        departmentId: filters.departmentId,
      };
    }

    return prisma.attendance.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { date: 'desc' },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            department: {
              select: { name: true }
            }
          }
        }
      }
    });
  }

  async count(filters: AttendanceFilters): Promise<number> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.status) whereClause.status = filters.status;
    if (filters.date) whereClause.date = filters.date;

    if (filters.startDate || filters.endDate) {
      whereClause.date = {};
      if (filters.startDate) whereClause.date.gte = filters.startDate;
      if (filters.endDate) whereClause.date.lte = filters.endDate;
    }

    if (filters.departmentId) {
      whereClause.employee = {
        departmentId: filters.departmentId,
      };
    }

    return prisma.attendance.count({ where: whereClause });
  }

  async getTodayStats(date: Date): Promise<any> {
    const totalPresent = await prisma.attendance.count({
      where: {
        date,
        status: { in: ['Present', 'Late', 'Half Day'] }
      }
    });

    const totalLate = await prisma.attendance.count({
      where: {
        date,
        isLate: true,
      }
    });

    const totalAbsent = await prisma.attendance.count({
      where: {
        date,
        status: 'Absent',
      }
    });

    return {
      totalPresent,
      totalLate,
      totalAbsent,
    };
  }

  async getEmployeeAttendanceRange(employeeId: string, startDate: Date, endDate: Date): Promise<Attendance[]> {
    return prisma.attendance.findMany({
      where: {
        employeeId,
        date: {
          gte: startDate,
          lte: endDate,
        }
      },
      orderBy: { date: 'asc' },
    });
  }
}
