import prisma from '../prisma/client';
import { ActivityLog } from '@prisma/client';

export interface ActivityLogFilters {
  userId?: string;
  table?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
}

export class ActivityLogRepository {
  async createLog(data: {
    userId: string | null;
    action: string;
    table: string;
    recordId: string | null;
    previousValue?: string;
    newValue?: string;
  }): Promise<ActivityLog> {
    return prisma.activityLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        table: data.table,
        recordId: data.recordId,
        previousValue: data.previousValue,
        newValue: data.newValue,
      },
    });
  }

  async getLogs(
    filters: ActivityLogFilters,
    skip: number = 0,
    take: number = 10
  ): Promise<any[]> {
    const whereClause: any = {};

    if (filters.userId) whereClause.userId = filters.userId;
    if (filters.table) whereClause.table = filters.table;
    if (filters.action) whereClause.action = filters.action;
    
    if (filters.startDate || filters.endDate) {
      whereClause.createdAt = {};
      if (filters.startDate) whereClause.createdAt.gte = filters.startDate;
      if (filters.endDate) whereClause.createdAt.lte = filters.endDate;
    }

    return prisma.activityLog.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            employee: {
              select: {
                firstName: true,
                lastName: true,
              }
            }
          }
        }
      }
    });
  }

  async countLogs(filters: ActivityLogFilters): Promise<number> {
    const whereClause: any = {};

    if (filters.userId) whereClause.userId = filters.userId;
    if (filters.table) whereClause.table = filters.table;
    if (filters.action) whereClause.action = filters.action;
    
    if (filters.startDate || filters.endDate) {
      whereClause.createdAt = {};
      if (filters.startDate) whereClause.createdAt.gte = filters.startDate;
      if (filters.endDate) whereClause.createdAt.lte = filters.endDate;
    }

    return prisma.activityLog.count({ where: whereClause });
  }
}
