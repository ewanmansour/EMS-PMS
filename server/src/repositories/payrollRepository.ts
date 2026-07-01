import prisma from '../prisma/client';
import { Payroll } from '@prisma/client';

export interface PayrollFilters {
  employeeId?: string;
  month?: number;
  year?: number;
  status?: string;
}

export class PayrollRepository {
  async create(data: {
    employeeId: string;
    month: number;
    year: number;
    baseSalary: number;
    bonuses?: number;
    deductions?: number;
    insurance?: number;
    taxes?: number;
    overtimePay?: number;
    netSalary: number;
    status?: string;
  }): Promise<Payroll> {
    return prisma.payroll.create({
      data: {
        employeeId: data.employeeId,
        month: data.month,
        year: data.year,
        baseSalary: data.baseSalary,
        bonuses: data.bonuses || 0.0,
        deductions: data.deductions || 0.0,
        insurance: data.insurance || 0.0,
        taxes: data.taxes || 0.0,
        overtimePay: data.overtimePay || 0.0,
        netSalary: data.netSalary,
        status: data.status || 'Draft',
      },
    });
  }

  async update(id: string, data: any): Promise<Payroll> {
    return prisma.payroll.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Payroll> {
    return prisma.payroll.delete({ where: { id } });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.payroll.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            position: true,
            department: {
              select: { name: true }
            }
          }
        }
      }
    });
  }

  async findByEmployeeMonthYear(employeeId: string, month: number, year: number): Promise<Payroll | null> {
    return prisma.payroll.findUnique({
      where: {
        employeeId_month_year: {
          employeeId,
          month,
          year,
        }
      }
    });
  }

  async findMany(
    filters: PayrollFilters,
    skip: number = 0,
    take: number = 10
  ): Promise<any[]> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.month) whereClause.month = filters.month;
    if (filters.year) whereClause.year = filters.year;
    if (filters.status) whereClause.status = filters.status;

    return prisma.payroll.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            position: true,
            department: {
              select: { name: true }
            }
          }
        }
      }
    });
  }

  async count(filters: PayrollFilters): Promise<number> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.month) whereClause.month = filters.month;
    if (filters.year) whereClause.year = filters.year;
    if (filters.status) whereClause.status = filters.status;

    return prisma.payroll.count({ where: whereClause });
  }

  async getSummaryStats(month: number, year: number): Promise<any> {
    const aggregations = await prisma.payroll.aggregate({
      where: {
        month,
        year,
      },
      _sum: {
        baseSalary: true,
        bonuses: true,
        deductions: true,
        netSalary: true,
        overtimePay: true,
      },
      _count: {
        id: true,
      }
    });

    return {
      count: aggregations._count.id,
      totalBase: aggregations._sum.baseSalary || 0,
      totalBonuses: aggregations._sum.bonuses || 0,
      totalDeductions: aggregations._sum.deductions || 0,
      totalNet: aggregations._sum.netSalary || 0,
      totalOvertime: aggregations._sum.overtimePay || 0,
    };
  }
}
