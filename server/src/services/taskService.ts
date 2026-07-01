import prisma from '../prisma/client';
import { TaskRepository } from '../repositories/taskRepository';
import { ProjectRepository } from '../repositories/projectRepository';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class TaskService {
  private taskRepo = new TaskRepository();
  private projectRepo = new ProjectRepository();

  async createTask(
    data: {
      projectId: string;
      title: string;
      description?: string;
      priority?: string;
      dueDate?: Date;
      assignedToId?: string;
    },
    actorId: string | null
  ) {
    // 1. Verify project exists
    const project = await this.projectRepo.findById(data.projectId);
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    // 2. If assigned employee is specified, verify they are a member of the project
    if (data.assignedToId) {
      const isMember = await this.projectRepo.isMember(data.projectId, data.assignedToId);
      if (!isMember) {
        throw new AppError('The assigned employee is not a member of this project.', 400);
      }
    }

    const task = await this.taskRepo.create(data);

    await activityLogService.log({
      userId: actorId,
      action: 'CREATE_TASK',
      table: 'tasks',
      recordId: task.id,
      newValue: task,
    });

    return task;
  }

  async updateTask(
    id: string,
    data: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      dueDate?: Date | null;
      assignedToId?: string | null;
    },
    actorId: string | null
  ) {
    const existing = await this.taskRepo.findById(id);
    if (!existing) {
      throw new AppError('Task not found.', 404);
    }

    // If changing assignee, verify membership
    if (data.assignedToId) {
      const isMember = await this.projectRepo.isMember(existing.projectId, data.assignedToId);
      if (!isMember) {
        throw new AppError('The assigned employee is not a member of this project.', 400);
      }
    }

    const updated = await this.taskRepo.update(id, data);

    await activityLogService.log({
      userId: actorId,
      action: 'UPDATE_TASK',
      table: 'tasks',
      recordId: id,
      previousValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async deleteTask(id: string, actorId: string | null) {
    const existing = await this.taskRepo.findById(id);
    if (!existing) {
      throw new AppError('Task not found.', 404);
    }

    const deleted = await this.taskRepo.delete(id);

    await activityLogService.log({
      userId: actorId,
      action: 'DELETE_TASK',
      table: 'tasks',
      recordId: id,
      previousValue: existing,
    });

    return deleted;
  }

  async getTask(id: string) {
    const task = await this.taskRepo.findById(id);
    if (!task) {
      throw new AppError('Task not found.', 404);
    }
    return task;
  }

  async listTasks(filters?: {
    projectId?: string;
    assignedToId?: string;
    status?: string;
  }) {
    return this.taskRepo.findAll(filters);
  }

  async createTimeLog(
    data: {
      taskId: string;
      employeeId: string;
      hoursLogged: number;
      date: Date;
      description?: string;
    },
    actorId: string | null
  ) {
    // 1. Verify task exists
    const task = await this.taskRepo.findById(data.taskId);
    if (!task) {
      throw new AppError('Task not found.', 404);
    }

    // 2. Verify hoursLogged is positive
    if (data.hoursLogged <= 0) {
      throw new AppError('Hours logged must be greater than zero.', 400);
    }

    // 3. Verify employee is a member of the project containing the task
    const isMember = await this.projectRepo.isMember(task.projectId, data.employeeId);
    if (!isMember) {
      throw new AppError('The employee is not a member of this task\'s project.', 403);
    }

    const timeLog = await this.taskRepo.createTimeLog(data);

    await activityLogService.log({
      userId: actorId,
      action: 'CREATE_TIMELOG',
      table: 'timeLogs',
      recordId: timeLog.id,
      newValue: timeLog,
    });

    return timeLog;
  }

  async deleteTimeLog(id: string, actorId: string | null) {
    const log = await prisma.timeLog.findUnique({ where: { id } });
    if (!log) {
      throw new AppError('Time log not found.', 404);
    }

    // Only the employee who created the log or admin can delete it (checked in controller)
    const deleted = await this.taskRepo.deleteTimeLog(id);

    await activityLogService.log({
      userId: actorId,
      action: 'DELETE_TIMELOG',
      table: 'timeLogs',
      recordId: id,
      previousValue: log,
    });

    return deleted;
  }
}

export const taskService = new TaskService();
