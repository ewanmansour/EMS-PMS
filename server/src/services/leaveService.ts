import prisma from '../prisma/client';
import { LeaveRequestRepository, LeaveFilters } from '../repositories/leaveRequestRepository';
import { EmployeeRepository } from '../repositories/employeeRepository';
import { notificationService } from './notificationService';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class LeaveService {
  private leaveRepo = new LeaveRequestRepository();
  private employeeRepo = new EmployeeRepository();

  async requestLeave(userId: string, data: { type: string; startDate: string; endDate: string; reason: string }): Promise<any> {
    const employee = await this.employeeRepo.findByUserId(userId);
    if (!employee) {
      throw new AppError('Employee profile not found.', 404);
    }

    const start = new Date(data.startDate);
    const end = new Date(data.endDate);

    if (start > end) {
      throw new AppError('Start date cannot be after end date.', 400);
    }

    const request = await this.leaveRepo.create({
      employeeId: employee.id,
      type: data.type,
      startDate: start,
      endDate: end,
      reason: data.reason,
    });

    await activityLogService.log({
      userId,
      action: 'SUBMIT_LEAVE_REQUEST',
      table: 'leave_requests',
      recordId: request.id,
      newValue: request,
    });

    // Notify Manager
    if (employee.managerId) {
      const managerEmployee = await this.employeeRepo.findById(employee.managerId);
      if (managerEmployee && managerEmployee.userId) {
        await notificationService.notify(
          managerEmployee.userId,
          'New Leave Request',
          `${employee.firstName} ${employee.lastName} submitted a request for ${data.type} leave.`,
          'Leave'
        );
      }
    } else {
      // Notify HR if no direct manager is set
      const hrs = await prisma.user.findMany({
        where: { role: { name: 'HR' } }
      });
      for (const hr of hrs) {
        await notificationService.notify(
          hr.id,
          'New Leave Request (No Manager)',
          `${employee.firstName} ${employee.lastName} requested ${data.type} leave.`,
          'Leave'
        );
      }
    }

    return request;
  }

  async processManagerDecision(
    leaveId: string,
    managerUserId: string,
    decision: 'Approved' | 'Rejected',
    rejectionReason?: string
  ): Promise<any> {
    // Fetch manager's employee profile
    const managerEmp = await this.employeeRepo.findByUserId(managerUserId);
    if (!managerEmp) {
      throw new AppError('Manager profile not found.', 404);
    }

    const leave = await this.leaveRepo.findById(leaveId);
    if (!leave) {
      throw new AppError('Leave request not found.', 404);
    }

    if (leave.status !== 'Pending_Manager') {
      throw new AppError('This leave request is not pending manager approval.', 400);
    }

    // Verify actor is the direct manager
    if (leave.employee.managerId !== managerEmp.id) {
      // Allow HR to bypass manager approval if needed, or throw error
      const managerUser = await prisma.user.findUnique({
        where: { id: managerUserId },
        include: { role: true }
      });
      if (managerUser?.role.name !== 'HR' && managerUser?.role.name !== 'Super Admin') {
        throw new AppError('You are not authorized to make decisions on this request.', 403);
      }
    }

    const status = decision === 'Approved' ? 'Pending_HR' : 'Rejected';

    const updated = await this.leaveRepo.update(leaveId, {
      status,
      managerId: managerEmp.id,
      managerDecision: decision,
      managerDecisionDate: new Date(),
      ...(decision === 'Rejected' && { rejectionReason, status: 'Rejected' })
    });

    await activityLogService.log({
      userId: managerUserId,
      action: `MANAGER_LEAVE_${decision.toUpperCase()}`,
      table: 'leave_requests',
      recordId: leaveId,
      newValue: updated,
    });

    // Notify Employee
    const employeeUser = await prisma.user.findUnique({
      where: { email: leave.employee.email }
    });

    if (employeeUser) {
      await notificationService.notify(
        employeeUser.id,
        `Leave Request ${decision}`,
        `Your manager has ${decision.toLowerCase()} your leave request.`,
        'Leave'
      );
    }

    // Notify HR if approved by manager
    if (decision === 'Approved') {
      const hrs = await prisma.user.findMany({
        where: { role: { name: 'HR' } }
      });
      for (const hr of hrs) {
        await notificationService.notify(
          hr.id,
          'Leave Pending HR Approval',
          `Leave request for ${leave.employee.firstName} was approved by manager and is pending HR validation.`,
          'Leave'
        );
      }
    }

    return updated;
  }

  async processHRDecision(
    leaveId: string,
    hrUserId: string,
    decision: 'Approved' | 'Rejected',
    rejectionReason?: string
  ): Promise<any> {
    const hrEmp = await this.employeeRepo.findByUserId(hrUserId);
    if (!hrEmp) {
      throw new AppError('HR employee profile not found.', 404);
    }

    const leave = await this.leaveRepo.findById(leaveId);
    if (!leave) {
      throw new AppError('Leave request not found.', 404);
    }

    if (leave.status !== 'Pending_HR') {
      throw new AppError('This leave request is not pending HR approval.', 400);
    }

    const status = decision === 'Approved' ? 'Approved' : 'Rejected';

    const updated = await this.leaveRepo.update(leaveId, {
      status,
      hrId: hrEmp.id,
      hrDecision: decision,
      hrDecisionDate: new Date(),
      ...(decision === 'Rejected' && { rejectionReason })
    });

    // If fully approved, change Employee Status to 'On Leave'
    if (decision === 'Approved') {
      await prisma.employee.update({
        where: { id: leave.employeeId },
        data: { status: 'On Leave' }
      });
    }

    await activityLogService.log({
      userId: hrUserId,
      action: `HR_LEAVE_${decision.toUpperCase()}`,
      table: 'leave_requests',
      recordId: leaveId,
      newValue: updated,
    });

    // Notify Employee
    const employeeUser = await prisma.user.findUnique({
      where: { email: leave.employee.email }
    });

    if (employeeUser) {
      await notificationService.notify(
        employeeUser.id,
        `Leave Request ${decision} by HR`,
        `HR has ${decision.toLowerCase()} your leave request. Status: ${status}`,
        'Leave'
      );
    }

    return updated;
  }

  async listLeaves(filters: LeaveFilters, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const leaves = await this.leaveRepo.findMany(filters, skip, limit);
    const total = await this.leaveRepo.count(filters);

    return {
      leaves,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getLeaveRequestDetails(id: string) {
    const request = await this.leaveRepo.findById(id);
    if (!request) {
      throw new AppError('Leave request not found.', 404);
    }
    return request;
  }
}
export const leaveService = new LeaveService();
