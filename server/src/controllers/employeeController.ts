import { Response, NextFunction } from 'express';
import { employeeService } from '../services/employeeService';
import { createEmployeeSchema, updateEmployeeSchema } from '../validations/employee';
import { AuthenticatedRequest } from '../types/express';

export class EmployeeController {
  
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user?.userId || null;
      const validated = createEmployeeSchema.parse(req.body);
      const employee = await employeeService.createEmployee(validated, actorId);

      res.status(201).json({
        status: 'success',
        data: { employee }
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = updateEmployeeSchema.parse(req.body);
      const employee = await employeeService.updateEmployee(id, validated, actorId);

      res.status(200).json({
        status: 'success',
        data: { employee }
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      await employeeService.deleteEmployee(id, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Employee profile deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const employee = await employeeService.getEmployeeProfile(id);

      res.status(200).json({
        status: 'success',
        data: { employee }
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const employee = await employeeService.getEmployeeProfileByUserId(userId);

      res.status(200).json({
        status: 'success',
        data: { employee }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const {
        search,
        departmentId,
        status,
        position,
        minSalary,
        maxSalary,
        hireDateStart,
        hireDateEnd,
        page,
        limit,
        orderBy,
        orderDir
      } = req.query;

      const filters = {
        search: search as string,
        departmentId: departmentId as string,
        status: status as string,
        position: position as string,
        minSalary: minSalary ? parseFloat(minSalary as string) : undefined,
        maxSalary: maxSalary ? parseFloat(maxSalary as string) : undefined,
        hireDateStart: hireDateStart ? new Date(hireDateStart as string) : undefined,
        hireDateEnd: hireDateEnd ? new Date(hireDateEnd as string) : undefined,
      };

      const result = await employeeService.listEmployees(
        filters,
        page ? parseInt(page as string) : 1,
        limit ? parseInt(limit as string) : 10,
        orderBy as string || 'createdAt',
        (orderDir as 'asc' | 'desc') || 'desc'
      );

      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async uploadPhoto(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      if (!req.file) {
        return res.status(400).json({ status: 'error', message: 'No file uploaded.' });
      }

      // Save file path
      const photoUrl = `/uploads/photos/${req.file.filename}`;
      const employee = await employeeService.updateEmployee(id, { photo: photoUrl }, actorId);

      res.status(200).json({
        status: 'success',
        data: { photoUrl, employee }
      });
    } catch (error) {
      next(error);
    }
  }
}
