import { Response, NextFunction } from 'express';
import { leaveService } from '../services/leaveService';
import { AuthenticatedRequest } from '../types/express';
import { z } from 'zod';

const requestLeaveSchema = z.object({
  type: z.enum(['Annual', 'Sick', 'Emergency', 'Unpaid']),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end date'),
  reason: z.string().min(5, 'Reason must be at least 5 characters long'),
});

const decisionSchema = z.object({
  decision: z.enum(['Approved', 'Rejected']),
  rejectionReason: z.string().optional(),
});

export class LeaveController {
  
  async request(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const validated = requestLeaveSchema.parse(req.body);
      const request = await leaveService.requestLeave(userId, validated);

      res.status(201).json({
        status: 'success',
        data: { request }
      });
    } catch (error) {
      next(error);
    }
  }

  async decideManager(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const managerUserId = req.user!.userId;
      const { decision, rejectionReason } = decisionSchema.parse(req.body);
      const request = await leaveService.processManagerDecision(id, managerUserId, decision, rejectionReason);

      res.status(200).json({
        status: 'success',
        data: { request }
      });
    } catch (error) {
      next(error);
    }
  }

  async decideHR(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const hrUserId = req.user!.userId;
      const { decision, rejectionReason } = decisionSchema.parse(req.body);
      const request = await leaveService.processHRDecision(id, hrUserId, decision, rejectionReason);

      res.status(200).json({
        status: 'success',
        data: { request }
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const request = await leaveService.getLeaveRequestDetails(id);

      res.status(200).json({
        status: 'success',
        data: { request }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { employeeId, status, type, managerId, page, limit } = req.query;

      const filters = {
        employeeId: employeeId as string,
        status: status as string,
        type: type as string,
        managerId: managerId as string,
      };

      const result = await leaveService.listLeaves(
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
