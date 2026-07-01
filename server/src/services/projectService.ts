import prisma from '../prisma/client';
import { ProjectRepository } from '../repositories/projectRepository';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class ProjectService {
  private projectRepo = new ProjectRepository();

  async createProject(
    data: {
      name: string;
      description?: string;
      status?: string;
      startDate: Date;
      endDate?: Date;
      budget?: number;
      managerId?: string;
      departmentId?: string;
      memberIds?: { employeeId: string; role?: string }[];
    },
    actorId: string | null
  ) {
    // 1. Verify manager exists if provided
    if (data.managerId) {
      const manager = await prisma.employee.findUnique({
        where: { id: data.managerId },
      });
      if (!manager) {
        throw new AppError('The specified project manager does not exist.', 404);
      }
    }

    // 2. Verify department exists if provided
    if (data.departmentId) {
      const dept = await prisma.department.findUnique({
        where: { id: data.departmentId },
      });
      if (!dept) {
        throw new AppError('The specified department does not exist.', 404);
      }
    }

    const project = await this.projectRepo.create(data);

    await activityLogService.log({
      userId: actorId,
      action: 'CREATE_PROJECT',
      table: 'projects',
      recordId: project.id,
      newValue: project,
    });

    return project;
  }

  async updateProject(
    id: string,
    data: {
      name?: string;
      description?: string;
      status?: string;
      startDate?: Date;
      endDate?: Date | null;
      budget?: number | null;
      managerId?: string | null;
      departmentId?: string | null;
    },
    actorId: string | null
  ) {
    const existing = await this.projectRepo.findById(id);
    if (!existing) {
      throw new AppError('Project not found.', 404);
    }

    // Validate manager if provided
    if (data.managerId) {
      const manager = await prisma.employee.findUnique({
        where: { id: data.managerId },
      });
      if (!manager) {
        throw new AppError('The specified project manager does not exist.', 404);
      }
    }

    // Validate department if provided
    if (data.departmentId) {
      const dept = await prisma.department.findUnique({
        where: { id: data.departmentId },
      });
      if (!dept) {
        throw new AppError('The specified department does not exist.', 404);
      }
    }

    const updated = await this.projectRepo.update(id, data);

    await activityLogService.log({
      userId: actorId,
      action: 'UPDATE_PROJECT',
      table: 'projects',
      recordId: id,
      previousValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async deleteProject(id: string, actorId: string | null) {
    const existing = await this.projectRepo.findById(id);
    if (!existing) {
      throw new AppError('Project not found.', 404);
    }

    const deleted = await this.projectRepo.delete(id);

    await activityLogService.log({
      userId: actorId,
      action: 'DELETE_PROJECT',
      table: 'projects',
      recordId: id,
      previousValue: existing,
    });

    return deleted;
  }

  async getProject(id: string) {
    const project = await this.projectRepo.findById(id);
    if (!project) {
      throw new AppError('Project not found.', 404);
    }
    return project;
  }

  async listProjects(filters?: {
    departmentId?: string;
    managerId?: string;
    employeeId?: string;
  }) {
    return this.projectRepo.findAll(filters);
  }

  async addProjectMember(
    projectId: string,
    employeeId: string,
    role?: string,
    actorId?: string | null
  ) {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }

    const alreadyMember = await this.projectRepo.isMember(projectId, employeeId);
    if (alreadyMember) {
      throw new AppError('This employee is already a member of this project.', 400);
    }

    const member = await this.projectRepo.addMember(projectId, employeeId, role);

    await activityLogService.log({
      userId: actorId || null,
      action: 'ADD_PROJECT_MEMBER',
      table: 'projectMembers',
      recordId: `${projectId}_${employeeId}`,
      newValue: member,
    });

    return member;
  }

  async removeProjectMember(
    projectId: string,
    employeeId: string,
    actorId: string | null
  ) {
    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    const alreadyMember = await this.projectRepo.isMember(projectId, employeeId);
    if (!alreadyMember) {
      throw new AppError('This employee is not a member of this project.', 404);
    }

    // Check if there are active tasks assigned to this employee in this project
    const activeTasks = await prisma.task.count({
      where: {
        projectId,
        assignedToId: employeeId,
        status: { in: ['Todo', 'In_Progress', 'Review'] },
      },
    });

    if (activeTasks > 0) {
      throw new AppError(
        'Cannot remove member. They still have active tasks assigned in this project.',
        400
      );
    }

    await this.projectRepo.removeMember(projectId, employeeId);

    await activityLogService.log({
      userId: actorId,
      action: 'REMOVE_PROJECT_MEMBER',
      table: 'projectMembers',
      recordId: `${projectId}_${employeeId}`,
    });
  }
}

export const projectService = new ProjectService();
