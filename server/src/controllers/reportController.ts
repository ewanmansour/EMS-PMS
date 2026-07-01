import { Response, NextFunction } from 'express';
import { reportService } from '../services/reportService';
import { AuthenticatedRequest } from '../types/express';
import { AppError } from '../middleware/errorMiddleware';

export class ReportController {
  
  private streamResponse(res: Response, result: { data: any; mimeType: string }, filename: string) {
    let ext = 'pdf';
    if (result.mimeType === 'text/csv') ext = 'csv';
    if (result.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') ext = 'xlsx';

    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.${ext}"`);
    res.send(result.data);
  }

  async getEmployeeReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const format = (req.query.format as 'pdf' | 'csv' | 'xlsx') || 'pdf';
      const result = await reportService.generateEmployeeReport(format);
      
      this.streamResponse(res, result, `employee-report-${Date.now()}`);
    } catch (error) {
      next(error);
    }
  }

  async getAttendanceReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const format = (req.query.format as 'pdf' | 'csv' | 'xlsx') || 'pdf';
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        throw new AppError('startDate and endDate query params are required.', 400);
      }

      const result = await reportService.generateAttendanceReport(
        new Date(startDate as string),
        new Date(endDate as string),
        format
      );

      this.streamResponse(res, result, `attendance-report-${Date.now()}`);
    } catch (error) {
      next(error);
    }
  }

  async getPayrollReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const format = (req.query.format as 'pdf' | 'csv' | 'xlsx') || 'pdf';
      const { month, year } = req.query;

      if (!month || !year) {
        throw new AppError('Month and year query params are required.', 400);
      }

      const result = await reportService.generatePayrollReport(
        parseInt(month as string),
        parseInt(year as string),
        format
      );

      this.streamResponse(res, result, `payroll-report-${month}-${year}`);
    } catch (error) {
      next(error);
    }
  }

  async getLeaveReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const format = (req.query.format as 'pdf' | 'csv' | 'xlsx') || 'pdf';
      const result = await reportService.generateLeaveReport(format);

      this.streamResponse(res, result, `leave-report-${Date.now()}`);
    } catch (error) {
      next(error);
    }
  }
}
