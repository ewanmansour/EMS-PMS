import prisma from '../prisma/client';
import { User, Role, Permission } from '@prisma/client';

export interface UserWithRoleAndPermissions extends User {
  role: Role & {
    permissions: Array<{
      permission: Permission;
    }>;
  };
}

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findWithRoleAndPermissions(email: string): Promise<UserWithRoleAndPermissions | null> {
    return prisma.user.findUnique({
      where: { email },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              }
            }
          }
        }
      }
    }) as Promise<UserWithRoleAndPermissions | null>;
  }

  async findByVerificationToken(token: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: { verificationToken: token }
    });
  }

  async findByResetToken(token: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gte: new Date() },
      }
    });
  }

  async createUser(data: any): Promise<User> {
    return prisma.user.create({ data });
  }

  async updateUser(id: string, data: any): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }
}
