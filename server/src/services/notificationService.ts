import { NotificationRepository } from '../repositories/notificationRepository';
import { sendToUser } from '../sockets/socketManager';

export class NotificationService {
  private notificationRepo = new NotificationRepository();

  async notify(
    recipientId: string,
    title: string,
    message: string,
    type: string,
    senderId: string | null = null
  ) {
    // 1. Persist notification in database
    const notification = await this.notificationRepo.createNotification({
      recipientId,
      senderId,
      title,
      message,
      type,
    });

    // 2. Dispatch real-time websocket alert to active socket connection
    sendToUser(recipientId, 'notification', {
      id: notification.id,
      title,
      message,
      type,
      isRead: false,
      createdAt: notification.createdAt,
    });

    return notification;
  }

  async getMyNotifications(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const notifications = await this.notificationRepo.findManyByUser(userId, skip, limit);
    const unreadCount = await this.notificationRepo.countUnread(userId);
    
    return {
      notifications,
      unreadCount,
    };
  }

  async markAsRead(id: string) {
    return this.notificationRepo.markAsRead(id);
  }

  async markAllRead(userId: string) {
    return this.notificationRepo.markAllAsRead(userId);
  }
}
export const notificationService = new NotificationService();
