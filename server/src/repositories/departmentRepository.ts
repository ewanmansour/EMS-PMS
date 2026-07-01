import prisma from '../prisma/client';
import { Department } from '@prisma/client';

export class DepartmentRepository {
  async create(data: { name: string; description?: string; managerId?: string }): Promise<Department> {
    return prisma.department.create({
      data: {
        name: data.name,
        description: data.description,
        managerId: data.managerId || null,
      },
    });
  }

  async update(id: string, data: { name?: string; description?: string; managerId?: string | null }): Promise<Department> {
    return prisma.department.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        managerId: data.managerId,
      },
    });
  }

  async delete(id: string): Promise<Department> {
    return prisma.department.delete({ where: { id } });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.department.findUnique({
      where: { id },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          }
        },
        _count: {
          select: { employees: true }
        }
      }
    });
  }

  async findByName(name: string): Promise<Department | null> {
    return prisma.department.findUnique({ where: { name } });
  }

  async findAll(): Promise<any[]> {
    return prisma.department.findMany({
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          }
        },
        _count: {
          select: { employees: true }
        }
      },
      orderBy: { name: 'asc' },
    });
  }
}
