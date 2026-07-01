import prisma from '../prisma/client';
import { Employee } from '@prisma/client';

export interface EmployeeFilters {
  search?: string;
  departmentId?: string;
  status?: string;
  position?: string;
  minSalary?: number;
  maxSalary?: number;
  hireDateStart?: Date;
  hireDateEnd?: Date;
}

export class EmployeeRepository {
  async createEmployee(data: any): Promise<Employee> {
    return prisma.employee.create({ data });
  }

  async updateEmployee(id: string, data: any): Promise<Employee> {
    return prisma.employee.update({
      where: { id },
      data,
    });
  }

  async deleteEmployee(id: string): Promise<Employee> {
    return prisma.employee.delete({
      where: { id },
    });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.employee.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            isVerified: true,
            role: {
              select: {
                id: true,
                name: true,
              }
            }
          }
        },
        department: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          }
        },
        subordinates: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          }
        },
        documents: true,
      }
    });
  }

  async findByUserId(userId: string): Promise<Employee | null> {
    return prisma.employee.findUnique({
      where: { userId },
      include: {
        department: true,
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        }
      }
    });
  }

  async findByEmployeeId(employeeId: string): Promise<Employee | null> {
    return prisma.employee.findUnique({
      where: { employeeId },
    });
  }

  async findMany(
    filters: EmployeeFilters,
    skip: number = 0,
    take: number = 10,
    orderByField: string = 'createdAt',
    orderDirection: 'asc' | 'desc' = 'desc'
  ): Promise<any[]> {
    const whereClause: any = {};

    if (filters.departmentId) {
      whereClause.departmentId = filters.departmentId;
    }
    if (filters.status) {
      whereClause.status = filters.status;
    }
    if (filters.position) {
      whereClause.position = filters.position;
    }
    
    // Salary bounds
    if (filters.minSalary !== undefined || filters.maxSalary !== undefined) {
      whereClause.salary = {};
      if (filters.minSalary !== undefined) whereClause.salary.gte = filters.minSalary;
      if (filters.maxSalary !== undefined) whereClause.salary.lte = filters.maxSalary;
    }

    // Hire Date bounds
    if (filters.hireDateStart || filters.hireDateEnd) {
      whereClause.hireDate = {};
      if (filters.hireDateStart) whereClause.hireDate.gte = filters.hireDateStart;
      if (filters.hireDateEnd) whereClause.hireDate.lte = filters.hireDateEnd;
    }

    // Keyword Search
    if (filters.search) {
      whereClause.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { employeeId: { contains: filters.search, mode: 'insensitive' } },
        { position: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.employee.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { [orderByField]: orderDirection },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          }
        },
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          }
        }
      }
    });
  }

  async count(filters: EmployeeFilters): Promise<number> {
    const whereClause: any = {};

    if (filters.departmentId) whereClause.departmentId = filters.departmentId;
    if (filters.status) whereClause.status = filters.status;
    if (filters.position) whereClause.position = filters.position;

    if (filters.minSalary !== undefined || filters.maxSalary !== undefined) {
      whereClause.salary = {};
      if (filters.minSalary !== undefined) whereClause.salary.gte = filters.minSalary;
      if (filters.maxSalary !== undefined) whereClause.salary.lte = filters.maxSalary;
    }

    if (filters.hireDateStart || filters.hireDateEnd) {
      whereClause.hireDate = {};
      if (filters.hireDateStart) whereClause.hireDate.gte = filters.hireDateStart;
      if (filters.hireDateEnd) whereClause.hireDate.lte = filters.hireDateEnd;
    }

    if (filters.search) {
      whereClause.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { employeeId: { contains: filters.search, mode: 'insensitive' } },
        { position: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.employee.count({ where: whereClause });
  }

  // Get employee summaries for dashboard widgets
  async getDashboardSummaries(): Promise<any> {
    const totalEmployees = await prisma.employee.count();
    const activeEmployees = await prisma.employee.count({ where: { status: 'Active' } });
    const onLeaveEmployees = await prisma.employee.count({ where: { status: 'On Leave' } });
    
    return {
      totalEmployees,
      activeEmployees,
      onLeaveEmployees,
    };
  }
}
