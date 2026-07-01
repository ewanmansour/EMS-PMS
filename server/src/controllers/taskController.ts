import { Response, NextFunction } from 'express';
import { taskService } from '../services/taskService';
import { AuthenticatedRequest } from '../types/express';
import { z } from 'zod';
import prisma from '../prisma/client';
import { AppError } from '../middleware/errorMiddleware';

const createTaskSchema = z.object({
  projectId: z.string(),
  title: z.string().min(2, 'Task title must be at least 2 characters'),
  description: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  dueDate: z.string().optional().nullable().transform((val) => val ? new Date(val) : null),
  assignedToId: z.string().optional().nullable(),
});

const updateTaskSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  status: z.enum(['Todo', 'In_Progress', 'Review', 'Completed']).optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  dueDate: z.string().optional().nullable().transform((val) => val ? new Date(val) : null),
  assignedToId: z.string().optional().nullable(),
});

const createTimeLogSchema = z.object({
  hoursLogged: z.number().positive('Hours logged must be positive'),
  date: z.string().transform((val) => new Date(val)),
  description: z.string().optional(),
});

export class TaskController {

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user?.userId || null;
      const validated = createTaskSchema.parse(req.body);

      const task = await taskService.createTask({
        projectId: validated.projectId,
        title: validated.title,
        description: validated.description,
        priority: validated.priority,
        dueDate: validated.dueDate || undefined,
        assignedToId: validated.assignedToId || undefined,
      }, actorId);

      res.status(201).json({
        status: 'success',
        data: { task }
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = updateTaskSchema.parse(req.body);

      // Perform a check: if user is Employee, they can only update status of tasks assigned to them
      const taskObj = await taskService.getTask(id);
      const userRole = req.user?.role;
      const userId = req.user?.userId;

      if (userRole === 'Employee' && userId) {
        const employee = await prisma.employee.findUnique({ where: { userId } });
        if (!employee || taskObj.assignedToId !== employee.id) {
          throw new AppError('You can only update tasks assigned to you.', 403);
        }
        
        // Employee can ONLY update the status field
        const allowedKeys = ['status'];
        const updateKeys = Object.keys(req.body);
        const hasDisallowed = updateKeys.some((k) => !allowedKeys.includes(k));
        if (hasDisallowed) {
          throw new AppError('Employees are only allowed to update the task status.', 403);
        }
      }

      const task = await taskService.updateTask(id, {
        title: validated.title,
        description: validated.description,
        status: validated.status,
        priority: validated.priority,
        dueDate: validated.dueDate,
        assignedToId: validated.assignedToId,
      }, actorId);

      res.status(200).json({
        status: 'success',
        data: { task }
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      await taskService.deleteTask(id, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Task deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const task = await taskService.getTask(id);

      res.status(200).json({
        status: 'success',
        data: { task }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { projectId, assignedToId, status } = req.query;
      const userRole = req.user?.role;
      const userId = req.user?.userId;

      let filterAssigneeId = assignedToId as string;

      // If user is Employee and requests all tasks, default to filtering by their own assignee id
      if (userRole === 'Employee' && userId && !assignedToId && !projectId) {
        const employee = await prisma.employee.findUnique({ where: { userId } });
        if (employee) {
          filterAssigneeId = employee.id;
        }
      }

      const tasks = await taskService.listTasks({
        projectId: projectId as string,
        assignedToId: filterAssigneeId,
        status: status as string,
      });

      res.status(200).json({
        status: 'success',
        data: { tasks }
      });
    } catch (error) {
      next(error);
    }
  }

  async createTimeLog(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // taskId
      const actorId = req.user?.userId || null;
      const validated = createTimeLogSchema.parse(req.body);

      // Resolve employee ID from user token
      if (!req.user?.userId) {
        throw new AppError('Unauthorized.', 401);
      }
      
      const employee = await prisma.employee.findUnique({
        where: { userId: req.user.userId },
      });
      
      if (!employee) {
        throw new AppError('Employee profile not found.', 404);
      }

      const timeLog = await taskService.createTimeLog({
        taskId: id,
        employeeId: employee.id,
        hoursLogged: validated.hoursLogged,
        date: validated.date,
        description: validated.description,
      }, actorId);

      res.status(201).json({
        status: 'success',
        data: { timeLog }
      });
    } catch (error) {
      next(error);
    }
  }

  async getTimeLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params; // taskId
      const timeLogs = await prisma.timeLog.findMany({
        where: { taskId: id },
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

      res.status(200).json({
        status: 'success',
        data: { timeLogs }
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteTimeLog(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { logId } = req.params;
      const actorId = req.user?.userId || null;
      const userRole = req.user?.role;
      const userId = req.user?.userId;

      // Access control: only creator of the log or Super Admin/HR can delete
      const log = await prisma.timeLog.findUnique({
        where: { id: logId },
        include: { employee: true },
      });

      if (!log) {
        throw new AppError('Time log not found.', 404);
      }

      if (userRole !== 'Super Admin' && userRole !== 'HR') {
        const employee = await prisma.employee.findUnique({ where: { userId } });
        if (!employee || log.employeeId !== employee.id) {
          throw new AppError('You can only delete your own time logs.', 403);
        }
      }

      await taskService.deleteTimeLog(logId, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Time log deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }
}
