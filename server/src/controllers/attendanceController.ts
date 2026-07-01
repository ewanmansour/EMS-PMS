import { Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendanceService';
import { AuthenticatedRequest } from '../types/express';

export class AttendanceController {
  
  async checkIn(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const attendance = await attendanceService.checkIn(userId, ipAddress);

      res.status(200).json({
        status: 'success',
        data: { attendance }
      });
    } catch (error) {
      next(error);
    }
  }

  async checkOut(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const attendance = await attendanceService.checkOut(userId);

      res.status(200).json({
        status: 'success',
        data: { attendance }
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const status = await attendanceService.getMyStatus(userId);

      res.status(200).json({
        status: 'success',
        data: status
      });
    } catch (error) {
      next(error);
    }
  }

  async getTodayStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const stats = await attendanceService.getTodayStats();
      res.status(200).json({
        status: 'success',
        data: { stats }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { employeeId, departmentId, date, startDate, endDate, status, page, limit } = req.query;

      const filters = {
        employeeId: employeeId as string,
        departmentId: departmentId as string,
        status: status as string,
        date: date ? new Date(date as string) : undefined,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      };

      const result = await attendanceService.getAttendanceHistory(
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
