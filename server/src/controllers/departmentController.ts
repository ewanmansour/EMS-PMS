import { Response, NextFunction } from 'express';
import { departmentService } from '../services/departmentService';
import { AuthenticatedRequest } from '../types/express';
import { z } from 'zod';

const createDepartmentSchema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters'),
  description: z.string().optional(),
  managerId: z.string().optional().nullable(),
});

const updateDepartmentSchema = createDepartmentSchema.partial();

export class DepartmentController {
  
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user?.userId || null;
      const validated = createDepartmentSchema.parse(req.body);
      const department = await departmentService.createDepartment({
        name: validated.name,
        description: validated.description,
        managerId: validated.managerId || undefined,
      }, actorId);

      res.status(201).json({
        status: 'success',
        data: { department }
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = updateDepartmentSchema.parse(req.body);
      const department = await departmentService.updateDepartment(id, validated, actorId);

      res.status(200).json({
        status: 'success',
        data: { department }
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      await departmentService.deleteDepartment(id, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Department deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const department = await departmentService.getDepartment(id);

      res.status(200).json({
        status: 'success',
        data: { department }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const departments = await departmentService.listDepartments();
      res.status(200).json({
        status: 'success',
        data: { departments }
      });
    } catch (error) {
      next(error);
    }
  }
}
