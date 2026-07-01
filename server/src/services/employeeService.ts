import prisma from '../prisma/client';
import crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { EmployeeRepository, EmployeeFilters } from '../repositories/employeeRepository';
import { UserRepository } from '../repositories/userRepository';
import { sendVerificationEmail } from '../utils/email';
import { activityLogService } from './activityLogService';
import { notificationService } from './notificationService';
import { AppError } from '../middleware/errorMiddleware';

export class EmployeeService {
  private employeeRepo = new EmployeeRepository();
  private userRepo = new UserRepository();

  async createEmployee(data: any, actorId: string | null): Promise<any> {
    // 1. Check if employee email or nationalId already exists
    const existingEmail = await prisma.employee.findFirst({
      where: { email: data.email }
    });
    if (existingEmail) {
      throw new AppError('An employee with this email already exists.', 400);
    }

    const existingNational = await prisma.employee.findFirst({
      where: { nationalId: data.nationalId }
    });
    if (existingNational) {
      throw new AppError('An employee with this National ID already exists.', 400);
    }

    // Check if employeeId is unique
    const existingEmpId = await prisma.employee.findFirst({
      where: { employeeId: data.employeeId }
    });
    if (existingEmpId) {
      throw new AppError('An employee with this Employee ID already exists.', 400);
    }

    // 2. Fetch the requested Role
    const roleName = data.role || 'Employee';
    const role = await prisma.role.findUnique({
      where: { name: roleName }
    });
    if (!role) {
      throw new AppError(`Role '${roleName}' does not exist.`, 400);
    }

    // 3. Create User & Employee in a Prisma Transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user login credentials
      const tempPassword = 'TempPassword123!'; // Default password to be changed
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      const verificationToken = crypto.randomBytes(32).toString('hex');

      const user = await tx.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          isVerified: false,
          verificationToken,
          roleId: role.id,
        }
      });

      // Create employee profile linked to user
      const employee = await tx.employee.create({
        data: {
          employeeId: data.employeeId,
          userId: user.id,
          firstName: data.firstName,
          lastName: data.lastName,
          photo: data.photo || null,
          nationalId: data.nationalId,
          passport: data.passport || null,
          email: data.email,
          phone: data.phone,
          address: data.address,
          dateOfBirth: new Date(data.dateOfBirth),
          gender: data.gender,
          maritalStatus: data.maritalStatus,
          departmentId: data.departmentId || null,
          position: data.position,
          managerId: data.managerId || null,
          salary: parseFloat(data.salary),
          employmentType: data.employmentType,
          hireDate: new Date(data.hireDate),
          contractEndDate: data.contractEndDate ? new Date(data.contractEndDate) : null,
          workLocation: data.workLocation,
          shift: data.shift,
          status: 'Active',
        }
      });

      return { employee, user };
    });

    // 4. Send Verification email asynchronously
    try {
      await sendVerificationEmail(result.user.email, result.user.verificationToken!);
    } catch (err) {
      console.error('Failed to send onboarding verification email:', err);
    }

    // 5. Create audit logs
    await activityLogService.log({
      userId: actorId,
      action: 'CREATE_EMPLOYEE',
      table: 'employees',
      recordId: result.employee.id,
      newValue: result.employee,
    });

    // 6. Push a global notification (Socket.IO + Persistence)
    // Find all users who are HR or Super Admin
    const admins = await prisma.user.findMany({
      where: {
        role: {
          name: { in: ['Super Admin', 'HR'] }
        }
      }
    });

    for (const admin of admins) {
      await notificationService.notify(
        admin.id,
        'New Employee Added',
        `${result.employee.firstName} ${result.employee.lastName} was registered as ${result.employee.position}.`,
        'Info'
      );
    }

    return result.employee;
  }

  async updateEmployee(id: string, data: any, actorId: string | null): Promise<any> {
    const existing = await this.employeeRepo.findById(id);
    if (!existing) {
      throw new AppError('Employee not found.', 404);
    }

    // Format dates and numbers
    const updateData: any = {};
    if (data.firstName !== undefined) updateData.firstName = data.firstName;
    if (data.lastName !== undefined) updateData.lastName = data.lastName;
    if (data.photo !== undefined) updateData.photo = data.photo;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.maritalStatus !== undefined) updateData.maritalStatus = data.maritalStatus;
    if (data.departmentId !== undefined) updateData.departmentId = data.departmentId || null;
    if (data.position !== undefined) updateData.position = data.position;
    if (data.managerId !== undefined) updateData.managerId = data.managerId || null;
    if (data.salary !== undefined) updateData.salary = parseFloat(data.salary);
    if (data.employmentType !== undefined) updateData.employmentType = data.employmentType;
    if (data.workLocation !== undefined) updateData.workLocation = data.workLocation;
    if (data.shift !== undefined) updateData.shift = data.shift;
    
    // Status update logic
    if (data.status !== undefined) {
      updateData.status = data.status;
      // If status changes, update user status or trigger side-effects
      // e.g. If status is Suspended/Fired, we might restrict access.
    }

    if (data.dateOfBirth) updateData.dateOfBirth = new Date(data.dateOfBirth);
    if (data.hireDate) updateData.hireDate = new Date(data.hireDate);
    if (data.contractEndDate !== undefined) {
      updateData.contractEndDate = data.contractEndDate ? new Date(data.contractEndDate) : null;
    }

    const updated = await this.employeeRepo.updateEmployee(id, updateData);

    // Also update login user email if email was changed (note: usually restricted, but support if specified)
    if (data.email && data.email !== existing.email) {
      // Validate unique email
      const emailDup = await prisma.user.findUnique({ where: { email: data.email } });
      if (emailDup) {
        throw new AppError('Email is already registered.', 400);
      }
      
      await prisma.$transaction(async (tx) => {
        await tx.employee.update({
          where: { id },
          data: { email: data.email }
        });
        if (existing.userId) {
          await tx.user.update({
            where: { id: existing.userId },
            data: { email: data.email }
          });
        }
      });
      updated.email = data.email;
    }

    // Log update audit trail
    await activityLogService.log({
      userId: actorId,
      action: 'UPDATE_EMPLOYEE',
      table: 'employees',
      recordId: id,
      previousValue: existing,
      newValue: updated,
    });

    return updated;
  }

  async deleteEmployee(id: string, actorId: string | null): Promise<void> {
    const existing = await this.employeeRepo.findById(id);
    if (!existing) {
      throw new AppError('Employee not found.', 404);
    }

    // Delete both user and employee (deleting employee triggers cascade or user triggers cascade)
    // Our schema has employee linked to user, onDelete: Cascade. So deleting the user deletes the employee!
    if (existing.userId) {
      await prisma.user.delete({ where: { id: existing.userId } });
    } else {
      await this.employeeRepo.deleteEmployee(id);
    }

    await activityLogService.log({
      userId: actorId,
      action: 'DELETE_EMPLOYEE',
      table: 'employees',
      recordId: id,
      previousValue: existing,
    });
  }

  async getEmployeeProfile(id: string): Promise<any> {
    const employee = await this.employeeRepo.findById(id);
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }
    return employee;
  }

  async getEmployeeProfileByUserId(userId: string): Promise<any> {
    const employee = await this.employeeRepo.findByUserId(userId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }
    return this.getEmployeeProfile(employee.id);
  }


  async listEmployees(
    filters: EmployeeFilters,
    page: number = 1,
    limit: number = 10,
    orderByField: string = 'createdAt',
    orderDirection: 'asc' | 'desc' = 'desc'
  ): Promise<any> {
    const skip = (page - 1) * limit;
    const employees = await this.employeeRepo.findMany(filters, skip, limit, orderByField, orderDirection);
    const total = await this.employeeRepo.count(filters);

    return {
      employees,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
export const employeeService = new EmployeeService();
