import prisma from '../prisma/client';
import { DepartmentRepository } from '../repositories/departmentRepository';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class DepartmentService {
  private deptRepo = new DepartmentRepository();

  async createDepartment(data: { name: string; description?: string; managerId?: string }, actorId: string | null) {
    // 1. Verify unique name
    const existingName = await this.deptRepo.findByName(data.name);
    if (existingName) {
      throw new AppError(`A department named '${data.name}' already exists.`, 400);
    }

    // 2. Verify manager eligibility
    if (data.managerId) {
      const activeDept = await prisma.department.findUnique({
        where: { managerId: data.managerId }
      });
      if (activeDept) {
        throw new AppError('This manager is already assigned to manage another department.', 400);
      }
    }

    const department = await this.deptRepo.create(data);

    await activityLogService.log({
      userId: actorId,
      action: 'CREATE_DEPARTMENT',
      table: 'departments',
      recordId: department.id,
      newValue: department,
    });

    return department;
  }

  async updateDepartment(id: string, data: { name?: string; description?: string; managerId?: string | null }, actorId: string | null) {
    const existing = await this.deptRepo.findById(id);
    if (!existing) {
      throw new AppError('Department not found.', 404);
    }

    if (data.name && data.name !== existing.name) {
      const existingName = await this.deptRepo.findByName(data.name);
      if (existingName) {
        throw new AppError(`A department named '${data.name}' already exists.`, 400);
      }
    }

    // Validate manager uniqueness (excluding this department)
    if (data.managerId) {
      const activeDept = await prisma.department.findUnique({
        where: { managerId: data.managerId }
      });
      if (activeDept && activeDept.id !== id) {
        throw new AppError('This manager is already assigned to manage another department.', 400);
      }
    }

    const updated = await this.deptRepo.update(id, data);

    await activityLogService.log({
      userId: actorId,
      action: 'UPDATE_DEPARTMENT',
      table: 'departments',
      recordId: id,
      previousValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async deleteDepartment(id: string, actorId: string | null) {
    const existing = await this.deptRepo.findById(id);
    if (!existing) {
      throw new AppError('Department not found.', 404);
    }

    if (existing._count?.employees > 0) {
      throw new AppError('Cannot delete a department that contains active employees. Please reassign them first.', 400);
    }

    const deleted = await this.deptRepo.delete(id);

    await activityLogService.log({
      userId: actorId,
      action: 'DELETE_DEPARTMENT',
      table: 'departments',
      recordId: id,
      previousValue: existing,
    });

    return deleted;
  }

  async getDepartment(id: string) {
    const dept = await this.deptRepo.findById(id);
    if (!dept) {
      throw new AppError('Department not found.', 404);
    }
    return dept;
  }

  async listDepartments() {
    return this.deptRepo.findAll();
  }
}
export const departmentService = new DepartmentService();
