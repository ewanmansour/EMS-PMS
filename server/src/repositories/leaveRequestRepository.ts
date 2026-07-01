import prisma from '../prisma/client';
import { LeaveRequest } from '@prisma/client';

export interface LeaveFilters {
  employeeId?: string;
  status?: string;
  type?: string;
  managerId?: string; // Direct manager approvals
  hrId?: string;      // HR approvals
}

export class LeaveRequestRepository {
  async create(data: {
    employeeId: string;
    type: string;
    startDate: Date;
    endDate: Date;
    reason: string;
  }): Promise<LeaveRequest> {
    return prisma.leaveRequest.create({
      data: {
        employeeId: data.employeeId,
        type: data.type,
        startDate: data.startDate,
        endDate: data.endDate,
        reason: data.reason,
        status: 'Pending_Manager',
      },
    });
  }

  async update(id: string, data: any): Promise<LeaveRequest> {
    return prisma.leaveRequest.update({
      where: { id },
      data,
    });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            managerId: true,
            department: {
              select: { name: true }
            }
          }
        },
        manager: {
          select: { id: true, firstName: true, lastName: true }
        },
        hr: {
          select: { id: true, firstName: true, lastName: true }
        }
      }
    });
  }

  async findMany(
    filters: LeaveFilters,
    skip: number = 0,
    take: number = 10
  ): Promise<any[]> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.status) whereClause.status = filters.status;
    if (filters.type) whereClause.type = filters.type;

    // Filter by manager: employee's manager matches the ID
    if (filters.managerId) {
      whereClause.employee = {
        managerId: filters.managerId,
      };
    }

    return prisma.leaveRequest.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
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

  async count(filters: LeaveFilters): Promise<number> {
    const whereClause: any = {};

    if (filters.employeeId) whereClause.employeeId = filters.employeeId;
    if (filters.status) whereClause.status = filters.status;
    if (filters.type) whereClause.type = filters.type;

    if (filters.managerId) {
      whereClause.employee = {
        managerId: filters.managerId,
      };
    }

    return prisma.leaveRequest.count({ where: whereClause });
  }

  async getLeaveStats(): Promise<any> {
    const totalRequests = await prisma.leaveRequest.count();
    const pendingManager = await prisma.leaveRequest.count({ where: { status: 'Pending_Manager' } });
    const pendingHR = await prisma.leaveRequest.count({ where: { status: 'Pending_HR' } });
    const approved = await prisma.leaveRequest.count({ where: { status: 'Approved' } });
    const rejected = await prisma.leaveRequest.count({ where: { status: 'Rejected' } });

    return {
      totalRequests,
      pendingManager,
      pendingHR,
      approved,
      rejected,
    };
  }
}
