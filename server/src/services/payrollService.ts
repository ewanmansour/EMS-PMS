import prisma from '../prisma/client';
import { PayrollRepository, PayrollFilters } from '../repositories/payrollRepository';
import { EmployeeRepository } from '../repositories/employeeRepository';
import { AttendanceRepository } from '../repositories/attendanceRepository';
import { generateSalarySlipPDF } from '../utils/pdf';
import { notificationService } from './notificationService';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class PayrollService {
  private payrollRepo = new PayrollRepository();
  private employeeRepo = new EmployeeRepository();
  private attendanceRepo = new AttendanceRepository();

  async generateMonthlyPayroll(month: number, year: number, actorId: string | null): Promise<any> {
    // 1. Fetch all active or on-leave employees
    const employees = await prisma.employee.findMany({
      where: {
        status: { in: ['Active', 'On Leave'] }
      }
    });

    if (employees.length === 0) {
      throw new AppError('No active employees found to generate payroll.', 400);
    }

    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    // 2. Fetch all attendance logs for the month in one single query
    const attendanceLogs = await prisma.attendance.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        }
      }
    });

    // Group attendance logs by employeeId in memory
    const logsByEmployee = new Map<string, typeof attendanceLogs>();
    for (const log of attendanceLogs) {
      const list = logsByEmployee.get(log.employeeId) || [];
      list.push(log);
      logsByEmployee.set(log.employeeId, list);
    }

    // 3. Fetch existing payroll entries to check status and avoid overwriting Paid payrolls
    const existingPayrolls = await prisma.payroll.findMany({
      where: { month, year }
    });
    const existingPayrollMap = new Map(existingPayrolls.map(p => [p.employeeId, p]));

    let generatedCount = 0;

    for (const emp of employees) {
      const existing = existingPayrollMap.get(emp.id);
      if (existing && existing.status === 'Paid') {
        // Skip paid payroll entries to protect financial history
        continue;
      }

      const empLogs = logsByEmployee.get(emp.id) || [];
      const totalOvertimeHours = empLogs.reduce((acc, log) => acc + (log.overtime || 0), 0);
      
      // Overtime rate: (Base / 160 hours standard) * 1.5 hourly multiplier
      const hourlyRate = emp.salary / 160;
      const overtimePay = parseFloat((totalOvertimeHours * hourlyRate * 1.5).toFixed(2));

      // Deductions & Tax rates (Calculated)
      const taxes = parseFloat((emp.salary * 0.15).toFixed(2)); // 15% flat income tax
      const insurance = 120.00; // Flat health insurance premium
      const deductions = existing ? existing.deductions : 0.00;
      const bonuses = existing ? existing.bonuses : 0.00;

      const netSalary = parseFloat((emp.salary + overtimePay + bonuses - (taxes + insurance + deductions)).toFixed(2));

      // Upsert payroll entry
      await prisma.payroll.upsert({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month,
            year,
          }
        },
        update: {
          baseSalary: emp.salary,
          overtimePay,
          taxes,
          insurance,
          deductions,
          bonuses,
          netSalary,
          status: 'Draft',
        },
        create: {
          employeeId: emp.id,
          month,
          year,
          baseSalary: emp.salary,
          overtimePay,
          taxes,
          insurance,
          deductions,
          bonuses,
          netSalary,
          status: 'Draft',
        }
      });

      generatedCount++;
    }

    await activityLogService.log({
      userId: actorId,
      action: 'GENERATE_PAYROLL',
      table: 'payrolls',
      recordId: null,
      newValue: { month, year, generatedCount },
    });

    // Notify all active employees about payroll generation
    for (const emp of employees) {
      if (emp.userId) {
        await notificationService.notify(
          emp.userId,
          'Pay Slip Generated',
          `Your salary slip for ${month}/${year} has been generated as draft.`,
          'Payroll'
        );
      }
    }

    return { success: true, message: `Payroll generated for ${generatedCount} employees.` };
  }

  async updatePayrollEntry(id: string, data: { bonuses?: number; deductions?: number; status?: string }, actorId: string | null): Promise<any> {
    const existing = await this.payrollRepo.findById(id);
    if (!existing) {
      throw new AppError('Payroll record not found.', 404);
    }

    const bonuses = data.bonuses !== undefined ? parseFloat(data.bonuses as any) : existing.bonuses;
    const deductions = data.deductions !== undefined ? parseFloat(data.deductions as any) : existing.deductions;
    const status = data.status || existing.status;

    // Recalculate net salary
    const totalEarnings = existing.baseSalary + existing.overtimePay + bonuses;
    const totalDeductions = existing.taxes + existing.insurance + deductions;
    const netSalary = parseFloat((totalEarnings - totalDeductions).toFixed(2));

    const updated = await this.payrollRepo.update(id, {
      bonuses,
      deductions,
      status,
      netSalary,
      ...(status === 'Paid' && { paymentDate: new Date() }),
    });

    await activityLogService.log({
      userId: actorId,
      action: 'UPDATE_PAYROLL_ENTRY',
      table: 'payrolls',
      recordId: id,
      previousValue: existing,
      newValue: updated,
    });

    // Notify employee if marked as Paid
    if (status === 'Paid' && existing.status !== 'Paid') {
      const employeeUser = await prisma.user.findFirst({
        where: { employee: { id: existing.employeeId } }
      });
      if (employeeUser) {
        await notificationService.notify(
          employeeUser.id,
          'Salary Disbursed',
          `Your salary for ${existing.month}/${existing.year} has been marked as disbursed.`,
          'Payroll'
        );
      }
    }

    return updated;
  }

  async listPayroll(filters: PayrollFilters, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const records = await this.payrollRepo.findMany(filters, skip, limit);
    const total = await this.payrollRepo.count(filters);

    return {
      records,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getSalarySlipBuffer(payrollId: string): Promise<Buffer> {
    const payroll = await this.payrollRepo.findById(payrollId);
    if (!payroll) {
      throw new AppError('Payroll record not found.', 404);
    }

    const employee = await this.employeeRepo.findById(payroll.employeeId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    const employeeData = {
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      position: employee.position,
      departmentName: employee.department?.name,
    };

    return generateSalarySlipPDF(payroll, employeeData);
  }

  async getSummary(month: number, year: number) {
    return this.payrollRepo.getSummaryStats(month, year);
  }
}
export const payrollService = new PayrollService();
