import { Response, NextFunction } from 'express';
import { activityLogService } from '../services/activityLogService';
import { AuthenticatedRequest } from '../types/express';

export class ActivityLogController {
  
  async getLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { userId, table, action, startDate, endDate, page, limit } = req.query;

      const filters = {
        userId: userId as string,
        table: table as string,
        action: action as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      };

      const result = await activityLogService.getLogs(
        filters,
        page ? parseInt(page as string) : 1,
        limit ? parseInt(limit as string) : 10
      );

      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}
