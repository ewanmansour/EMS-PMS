import { ActivityLogRepository, ActivityLogFilters } from '../repositories/activityLogRepository';

export class ActivityLogService {
  private logRepo = new ActivityLogRepository();

  async log(data: {
    userId: string | null;
    action: string;
    table: string;
    recordId: string | null;
    previousValue?: any;
    newValue?: any;
  }) {
    const prevString = data.previousValue ? JSON.stringify(data.previousValue) : undefined;
    const newString = data.newValue ? JSON.stringify(data.newValue) : undefined;

    return this.logRepo.createLog({
      userId: data.userId,
      action: data.action,
      table: data.table,
      recordId: data.recordId,
      previousValue: prevString,
      newValue: newString,
    });
  }

  async getLogs(filters: ActivityLogFilters, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const logs = await this.logRepo.getLogs(filters, skip, limit);
    const total = await this.logRepo.countLogs(filters);

    return {
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
export const activityLogService = new ActivityLogService();
