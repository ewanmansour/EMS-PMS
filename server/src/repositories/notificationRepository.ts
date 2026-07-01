import prisma from '../prisma/client';
import { Notification } from '@prisma/client';

export class NotificationRepository {
  async createNotification(data: {
    recipientId: string;
    senderId?: string | null;
    title: string;
    message: string;
    type: string;
  }): Promise<Notification> {
    return prisma.notification.create({
      data: {
        recipientId: data.recipientId,
        senderId: data.senderId || null,
        title: data.title,
        message: data.message,
        type: data.type,
        isRead: false,
      },
    });
  }

  async findManyByUser(recipientId: string, skip: number = 0, take: number = 20): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { recipientId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    });
  }

  async countUnread(recipientId: string): Promise<number> {
    return prisma.notification.count({
      where: {
        recipientId,
        isRead: false,
      },
    });
  }

  async markAsRead(id: string): Promise<Notification> {
    return prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllAsRead(recipientId: string): Promise<any> {
    return prisma.notification.updateMany({
      where: { recipientId, isRead: false },
      data: { isRead: true },
    });
  }
}
