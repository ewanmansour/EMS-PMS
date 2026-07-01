import { Response, NextFunction } from 'express';
import { notificationService } from '../services/notificationService';
import { AuthenticatedRequest } from '../types/express';

export class NotificationController {
  
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { page, limit } = req.query;

      const result = await notificationService.getMyNotifications(
        userId,
        page ? parseInt(page as string) : 1,
        limit ? parseInt(limit as string) : 20
      );

      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async markRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const notification = await notificationService.markAsRead(id);

      res.status(200).json({
        status: 'success',
        data: { notification }
      });
    } catch (error) {
      next(error);
    }
  }

  async markAllRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      await notificationService.markAllRead(userId);

      res.status(200).json({
        status: 'success',
        message: 'All notifications marked as read.'
      });
    } catch (error) {
      next(error);
    }
  }
}
export default NotificationController;
