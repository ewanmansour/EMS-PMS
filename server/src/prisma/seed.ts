import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Define Permissions
  const permissionsData = [
    { name: 'all:all', description: 'Super access to all resources' },
    
    // Employees
    { name: 'read:employees', description: 'Read employee profiles' },
    { name: 'write:employees', description: 'Create and update employee profiles' },
    { name: 'delete:employees', description: 'Delete employee profiles' },
    
    // Departments
    { name: 'read:departments', description: 'Read departments' },
    { name: 'write:departments', description: 'Create and update departments' },
    { name: 'delete:departments', description: 'Delete departments' },
    
    // Attendance
    { name: 'read:attendance', description: 'View attendance records' },
    { name: 'write:attendance', description: 'Clock in/out or modify attendance' },
    
    // Leaves
    { name: 'read:leaves', description: 'View leave requests' },
    { name: 'write:leaves', description: 'Submit leave requests' },
    { name: 'approve:leaves', description: 'Approve or reject leave requests' },
    
    // Payroll
    { name: 'read:payroll', description: 'View payroll' },
    { name: 'write:payroll', description: 'Generate and process payroll' },
    
    // Audit Logs
    { name: 'read:logs', description: 'View system audit logs' },
    
    // Settings
    { name: 'read:settings', description: 'View company settings' },
    { name: 'write:settings', description: 'Modify company settings' },
  ];

  const permissions: Record<string, any> = {};
  for (const perm of permissionsData) {
    permissions[perm.name] = await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    });
  }

  // 2. Define Roles
  const rolesData = [
    { name: 'Super Admin', description: 'Full access to system configurations' },
    { name: 'HR', description: 'Manage employee profiles, payroll, and departments' },
    { name: 'Manager', description: 'Manage team attendance, schedules, and leaves' },
    { name: 'Employee', description: 'View personal records, clock attendance, request leaves' },
  ];

  const roles: Record<string, any> = {};
  for (const r of rolesData) {
    roles[r.name] = await prisma.role.upsert({
      where: { name: r.name },
      update: {},
      create: r,
    });
  }

  // 3. Link Roles to Permissions
  const rolePermissionsMap: Record<string, string[]> = {
    'Super Admin': ['all:all'],
    'HR': [
      'read:employees', 'write:employees', 'delete:employees',
      'read:departments', 'write:departments', 'delete:departments',
      'read:attendance', 'write:attendance',
      'read:leaves', 'write:leaves', 'approve:leaves',
      'read:payroll', 'write:payroll',
      'read:logs', 'read:settings', 'write:settings'
    ],
    'Manager': [
      'read:employees',
      'read:departments',
      'read:attendance', 'write:attendance',
      'read:leaves', 'write:leaves', 'approve:leaves',
    ],
    'Employee': [
      'read:attendance', 'write:attendance',
      'read:leaves', 'write:leaves',
    ]
  };

  for (const [roleName, permNames] of Object.entries(rolePermissionsMap)) {
    const roleId = roles[roleName].id;
    for (const permName of permNames) {
      const permissionId = permissions[permName].id;
      
      // Link using composite PK
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId,
          }
        },
        update: {},
        create: {
          roleId,
          permissionId,
        }
      });
    }
  }

  // 4. Create Super Admin User
  const adminEmail = 'admin@ems.company.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('AdminPassword123!', 10);
    const superAdminRole = roles['Super Admin'];

    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        isVerified: true,
        roleId: superAdminRole.id,
      }
    });

    // Create Employee record for Admin
    await prisma.employee.create({
      data: {
        employeeId: 'EMP-0001',
        userId: adminUser.id,
        firstName: 'System',
        lastName: 'Admin',
        nationalId: 'NAT-000001',
        email: adminEmail,
        phone: '+15550100',
        address: 'EMS Corporate HQ, New York',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'Male',
        maritalStatus: 'Single',
        position: 'Super Administrator',
        salary: 150000,
        employmentType: 'Full-time',
        hireDate: new Date(),
        workLocation: 'On-site',
        shift: 'Morning',
        status: 'Active',
      }
    });

    console.log('Seeded Super Admin user (admin@ems.company.com / AdminPassword123!)');
  } else {
    console.log('Super Admin user already exists');
  }

  // 5. Seed Departments, Employees, Projects & Tasks
  console.log('Seeding PMS projects and tasks...');
  
  // Get or Create Department
  const techDept = await prisma.department.upsert({
    where: { name: 'Technology' },
    update: {},
    create: {
      name: 'Technology',
      description: 'Software Engineering & IT Operations',
    }
  });

  // Get Roles
  const managerRole = roles['Manager'];
  const employeeRole = roles['Employee'];

  // Create Manager User & Employee
  const managerEmail = 'manager@ems.company.com';
  let managerEmployee = await prisma.employee.findFirst({ where: { email: managerEmail } });
  if (!managerEmployee) {
    const managerHashedPassword = await bcrypt.hash('ManagerPassword123!', 10);
    const managerUser = await prisma.user.create({
      data: {
        email: managerEmail,
        password: managerHashedPassword,
        isVerified: true,
        roleId: managerRole.id,
      }
    });
    managerEmployee = await prisma.employee.create({
      data: {
        employeeId: 'EMP-0002',
        userId: managerUser.id,
        firstName: 'John',
        lastName: 'Doe',
        nationalId: 'NAT-000002',
        email: managerEmail,
        phone: '+15550101',
        address: '123 Tech Lane, Austin',
        dateOfBirth: new Date('1985-05-15'),
        gender: 'Male',
        maritalStatus: 'Married',
        position: 'Development Manager',
        salary: 95000,
        employmentType: 'Full-time',
        hireDate: new Date(),
        workLocation: 'Hybrid',
        shift: 'Morning',
        status: 'Active',
        departmentId: techDept.id,
      }
    });
    // Set department manager
    await prisma.department.update({
      where: { id: techDept.id },
      data: { managerId: managerEmployee.id }
    });
  }

  // Create Developer User & Employee
  const devEmail = 'developer@ems.company.com';
  let devEmployee = await prisma.employee.findFirst({ where: { email: devEmail } });
  if (!devEmployee) {
    const devHashedPassword = await bcrypt.hash('DevPassword123!', 10);
    const devUser = await prisma.user.create({
      data: {
        email: devEmail,
        password: devHashedPassword,
        isVerified: true,
        roleId: employeeRole.id,
      }
    });
    devEmployee = await prisma.employee.create({
      data: {
        employeeId: 'EMP-0003',
        userId: devUser.id,
        firstName: 'Alice',
        lastName: 'Smith',
        nationalId: 'NAT-000003',
        email: devEmail,
        phone: '+15550102',
        address: '456 Code Ave, Seattle',
        dateOfBirth: new Date('1992-09-20'),
        gender: 'Female',
        maritalStatus: 'Single',
        position: 'Full Stack Engineer',
        salary: 80000,
        employmentType: 'Full-time',
        hireDate: new Date(),
        workLocation: 'Remote',
        shift: 'Morning',
        status: 'Active',
        departmentId: techDept.id,
        managerId: managerEmployee.id,
      }
    });
  }

  // Seed Project
  const projectName = 'EMS Portal Upgrade';
  let project = await prisma.project.findFirst({ where: { name: projectName } });
  if (!project) {
    project = await prisma.project.create({
      data: {
        name: projectName,
        description: 'Migrating codebase to clean architecture and adding Project Management System.',
        status: 'Active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        budget: 50000,
        managerId: managerEmployee.id,
        departmentId: techDept.id,
      }
    });

    // Add members
    await prisma.projectMember.createMany({
      data: [
        { projectId: project.id, employeeId: managerEmployee.id, role: 'Project Manager' },
        { projectId: project.id, employeeId: devEmployee.id, role: 'Lead Developer' }
      ]
    });

    // Create Tasks
    const task1 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Database Schema Integration',
        description: 'Incorporate Project, Task, and TimeLog models into Prisma and seed.',
        status: 'Completed',
        priority: 'High',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        assignedToId: devEmployee.id,
      }
    });

    const task2 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Kanban Board Component',
        description: 'Build a fully responsive and drag-and-drop Kanban Board frontend UI.',
        status: 'In_Progress',
        priority: 'Medium',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        assignedToId: devEmployee.id,
      }
    });

    const task3 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Time Logging Modal',
        description: 'Create a popup modal allowing developers to log hours daily.',
        status: 'Todo',
        priority: 'Low',
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        assignedToId: devEmployee.id,
      }
    });

    // Create TimeLog
    await prisma.timeLog.create({
      data: {
        taskId: task1.id,
        employeeId: devEmployee.id,
        hoursLogged: 4.5,
        date: new Date(),
        description: 'Wrote prisma models, updated database, and verified relationships.',
      }
    });

    console.log('Seeded projects, tasks, members, and time logs successfully.');
  } else {
    console.log('Projects and tasks already seeded.');
  }

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
