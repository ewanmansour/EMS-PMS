import { Response, NextFunction } from 'express';
import { projectService } from '../services/projectService';
import { AuthenticatedRequest } from '../types/express';
import { z } from 'zod';
import prisma from '../prisma/client';

const createProjectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  description: z.string().optional(),
  status: z.enum(['Planning', 'Active', 'Completed', 'On_Hold']).optional(),
  startDate: z.string().transform((val) => new Date(val)),
  endDate: z.string().optional().nullable().transform((val) => val ? new Date(val) : null),
  budget: z.number().optional().nullable(),
  managerId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  memberIds: z.array(z.object({
    employeeId: z.string(),
    role: z.string().optional(),
  })).optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  status: z.enum(['Planning', 'Active', 'Completed', 'On_Hold']).optional(),
  startDate: z.string().transform((val) => new Date(val)).optional(),
  endDate: z.string().optional().nullable().transform((val) => val ? new Date(val) : null),
  budget: z.number().optional().nullable(),
  managerId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
});

const addMemberSchema = z.object({
  employeeId: z.string(),
  role: z.string().optional(),
});

export class ProjectController {
  
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user?.userId || null;
      const validated = createProjectSchema.parse(req.body);
      
      const project = await projectService.createProject({
        name: validated.name,
        description: validated.description,
        status: validated.status,
        startDate: validated.startDate,
        endDate: validated.endDate || undefined,
        budget: validated.budget || undefined,
        managerId: validated.managerId || undefined,
        departmentId: validated.departmentId || undefined,
        memberIds: validated.memberIds,
      }, actorId);

      res.status(201).json({
        status: 'success',
        data: { project }
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = updateProjectSchema.parse(req.body);
      
      const project = await projectService.updateProject(id, {
        name: validated.name,
        description: validated.description,
        status: validated.status,
        startDate: validated.startDate,
        endDate: validated.endDate,
        budget: validated.budget,
        managerId: validated.managerId,
        departmentId: validated.departmentId,
      }, actorId);

      res.status(200).json({
        status: 'success',
        data: { project }
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      await projectService.deleteProject(id, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Project deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const project = await projectService.getProject(id);

      res.status(200).json({
        status: 'success',
        data: { project }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { departmentId, managerId } = req.query;
      const userId = req.user?.userId;
      const role = req.user?.role;
      
      // Determine filters based on role
      let employeeIdFilter: string | undefined = undefined;

      // If user is Employee, only list projects they are members of
      if (role === 'Employee' && userId) {
        const employee = await prisma.employee.findUnique({ where: { userId } });
        if (employee) {
          employeeIdFilter = employee.id;
        }
      }

      const projects = await projectService.listProjects({
        departmentId: departmentId as string,
        managerId: managerId as string,
        employeeId: employeeIdFilter,
      });

      res.status(200).json({
        status: 'success',
        data: { projects }
      });
    } catch (error) {
      next(error);
    }
  }

  async addMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = addMemberSchema.parse(req.body);

      const member = await projectService.addProjectMember(
        id,
        validated.employeeId,
        validated.role,
        actorId
      );

      res.status(201).json({
        status: 'success',
        data: { member }
      });
    } catch (error) {
      next(error);
    }
  }

  async removeMember(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id, employeeId } = req.params;
      const actorId = req.user?.userId || null;

      await projectService.removeProjectMember(id, employeeId, actorId);

      res.status(200).json({
        status: 'success',
        message: 'Member removed from project successfully.'
      });
    } catch (error) {
      next(error);
    }
  }
}
