import prisma from '../prisma/client';
import { Task, TimeLog } from '@prisma/client';

export class TaskRepository {
  async create(data: {
    projectId: string;
    title: string;
    description?: string;
    priority?: string;
    dueDate?: Date;
    assignedToId?: string;
  }): Promise<Task> {
    return prisma.task.create({
      data: {
        projectId: data.projectId,
        title: data.title,
        description: data.description,
        priority: data.priority || 'Medium',
        dueDate: data.dueDate,
        assignedToId: data.assignedToId || null,
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
    });
  }

  async update(
    id: string,
    data: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      dueDate?: Date | null;
      assignedToId?: string | null;
    }
  ): Promise<Task> {
    return prisma.task.update({
      where: { id },
      data,
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
    });
  }

  async delete(id: string): Promise<Task> {
    return prisma.task.delete({
      where: { id },
    });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
        timeLogs: {
          include: {
            employee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                employeeId: true,
              },
            },
          },
          orderBy: { date: 'desc' },
        },
      },
    });
  }

  async findAll(filters?: {
    projectId?: string;
    assignedToId?: string;
    status?: string;
  }): Promise<any[]> {
    const where: any = {};

    if (filters?.projectId) {
      where.projectId = filters.projectId;
    }
    if (filters?.assignedToId) {
      where.assignedToId = filters.assignedToId;
    }
    if (filters?.status) {
      where.status = filters.status;
    }

    return prisma.task.findMany({
      where,
      include: {
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            photo: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTimeLog(data: {
    taskId: string;
    employeeId: string;
    hoursLogged: number;
    date: Date;
    description?: string;
  }): Promise<TimeLog> {
    return prisma.timeLog.create({
      data: {
        taskId: data.taskId,
        employeeId: data.employeeId,
        hoursLogged: data.hoursLogged,
        date: data.date,
        description: data.description,
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
    });
  }

  async findTimeLogsByTaskId(taskId: string): Promise<any[]> {
    return prisma.timeLog.findMany({
      where: { taskId },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });
  }

  async deleteTimeLog(id: string): Promise<TimeLog> {
    return prisma.timeLog.delete({
      where: { id },
    });
  }
}
