import { z } from 'zod';

export const createEmployeeSchema = z.object({
  employeeId: z.string().min(2, 'Employee ID is required'),
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  photo: z.string().optional(),
  nationalId: z.string().min(5, 'National ID is required'),
  passport: z.string().optional().nullable(),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(7, 'Invalid phone number'),
  address: z.string().min(5, 'Address is required'),
  dateOfBirth: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date of birth'),
  gender: z.enum(['Male', 'Female', 'Other']),
  maritalStatus: z.enum(['Single', 'Married', 'Divorced', 'Widowed']),
  departmentId: z.string().optional().nullable(),
  position: z.string().min(2, 'Position is required'),
  managerId: z.string().optional().nullable(),
  salary: z.union([z.number(), z.string()]).transform((val) => Number(val)),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Intern']),
  hireDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid hire date'),
  contractEndDate: z.string().optional().nullable().refine((val) => !val || !isNaN(Date.parse(val)), 'Invalid end date'),
  workLocation: z.enum(['Remote', 'On-site', 'Hybrid']),
  shift: z.enum(['Morning', 'Evening', 'Night']),
  role: z.enum(['HR', 'Manager', 'Employee']).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();
