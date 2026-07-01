import { Response, NextFunction } from 'express';
import { payrollService } from '../services/payrollService';
import { AuthenticatedRequest } from '../types/express';
import { z } from 'zod';
import prisma from '../prisma/client';

const generatePayrollSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2000),
});

const updatePayrollSchema = z.object({
  bonuses: z.number().min(0).optional(),
  deductions: z.number().min(0).optional(),
  status: z.enum(['Draft', 'Paid']).optional(),
});

export class PayrollController {
  
  async generate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user?.userId || null;
      const validated = generatePayrollSchema.parse(req.body);
      const result = await payrollService.generateMonthlyPayroll(validated.month, validated.year, actorId);

      res.status(200).json({
        status: 'success',
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;
      const validated = updatePayrollSchema.parse(req.body);
      const payroll = await payrollService.updatePayrollEntry(id, validated, actorId);

      res.status(200).json({
        status: 'success',
        data: { payroll }
      });
    } catch (error) {
      next(error);
    }
  }

  async downloadSlip(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = req.user!;

      // Fetch the payroll entry to check ownership
      const payroll = await prisma.payroll.findUnique({
        where: { id },
        include: { employee: true }
      });
      if (!payroll) {
        return res.status(404).json({ status: 'error', message: 'Payroll record not found.' });
      }

      // Check permissions: HR, Super Admin or is the employee themselves
      const isOwner = payroll.employee.userId === user.userId;
      const hasPermission = user.permissions.includes('read:payroll') || user.role === 'Super Admin';

      if (!isOwner && !hasPermission) {
        return res.status(403).json({ status: 'error', message: 'You are not authorized to download this pay slip.' });
      }

      const pdfBuffer = await payrollService.getSalarySlipBuffer(id);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="pay-slip-${payroll.employee.employeeId}-${payroll.month}-${payroll.year}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      next(error);
    }
  }

  async getSummary(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { month, year } = req.query;
      if (!month || !year) {
        return res.status(400).json({ status: 'error', message: 'Month and year queries are required.' });
      }

      const summary = await payrollService.getSummary(parseInt(month as string), parseInt(year as string));

      res.status(200).json({
        status: 'success',
        data: { summary }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { employeeId, month, year, status, page, limit } = req.query;
      const user = req.user!;

      let finalEmployeeId = employeeId as string;
      const hasPermission = user.permissions.includes('read:payroll') || user.role === 'Super Admin';

      if (!hasPermission) {
        // Find their own employee profile and force filter
        const emp = await prisma.employee.findUnique({
          where: { userId: user.userId }
        });
        if (!emp) {
          return res.status(404).json({ status: 'error', message: 'Employee profile not found.' });
        }
        finalEmployeeId = emp.id;
      }

      const filters = {
        employeeId: finalEmployeeId,
        month: month ? parseInt(month as string) : undefined,
        year: year ? parseInt(year as string) : undefined,
        status: status as string,
      };

      const result = await payrollService.listPayroll(
        filters,
        page ? parseInt(page as string) : 1,
        limit ? parseInt(limit as string) : 10
      );

      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}
