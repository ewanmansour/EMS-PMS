import prisma from '../prisma/client';
import { Project } from '@prisma/client';

export class ProjectRepository {
  async create(data: {
    name: string;
    description?: string;
    status?: string;
    startDate: Date;
    endDate?: Date;
    budget?: number;
    managerId?: string;
    departmentId?: string;
    memberIds?: { employeeId: string; role?: string }[];
  }): Promise<Project> {
    const { memberIds, ...projectData } = data;
    
    return prisma.project.create({
      data: {
        ...projectData,
        members: memberIds
          ? {
              create: memberIds.map((m) => ({
                employeeId: m.employeeId,
                role: m.role || 'Member',
              })),
            }
          : undefined,
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        members: {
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
        },
        tasks: true,
      },
    });
  }

  async update(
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
    }
  ): Promise<Project> {
    return prisma.project.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Project> {
    return prisma.project.delete({
      where: { id },
    });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.project.findUnique({
      where: { id },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            position: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        members: {
          include: {
            employee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                employeeId: true,
                position: true,
                photo: true,
              },
            },
          },
        },
        tasks: {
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
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async findAll(filters?: {
    departmentId?: string;
    managerId?: string;
    employeeId?: string;
  }): Promise<any[]> {
    const where: any = {};

    if (filters?.departmentId) {
      where.departmentId = filters.departmentId;
    }
    if (filters?.managerId) {
      where.managerId = filters.managerId;
    }
    if (filters?.employeeId) {
      where.members = {
        some: {
          employeeId: filters.employeeId,
        },
      };
    }

    return prisma.project.findMany({
      where,
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            members: true,
            tasks: true,
          },
        },
        tasks: {
          select: {
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addMember(projectId: string, employeeId: string, role?: string): Promise<any> {
    return prisma.projectMember.create({
      data: {
        projectId,
        employeeId,
        role: role || 'Member',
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

  async removeMember(projectId: string, employeeId: string): Promise<any> {
    return prisma.projectMember.delete({
      where: {
        projectId_employeeId: {
          projectId,
          employeeId,
        },
      },
    });
  }

  async isMember(projectId: string, employeeId: string): Promise<boolean> {
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_employeeId: {
          projectId,
          employeeId,
        },
      },
    });
    return !!membership;
  }
}
