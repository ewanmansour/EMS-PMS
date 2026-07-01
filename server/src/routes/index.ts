import { Router } from 'express';
import authRoutes from './authRoutes';
import employeeRoutes from './employeeRoutes';
import departmentRoutes from './departmentRoutes';
import attendanceRoutes from './attendanceRoutes';
import leaveRoutes from './leaveRoutes';
import payrollRoutes from './payrollRoutes';
import documentRoutes from './documentRoutes';
import reportRoutes from './reportRoutes';
import activityLogRoutes from './activityLogRoutes';
import settingsRoutes from './settingsRoutes';
import notificationRoutes from './notificationRoutes';
import projectRoutes from './projectRoutes';
import taskRoutes from './taskRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/employees', employeeRoutes);
router.use('/departments', departmentRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);
router.use('/payroll', payrollRoutes);
router.use('/documents', documentRoutes);
router.use('/reports', reportRoutes);
router.use('/logs', activityLogRoutes);
router.use('/settings', settingsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);

export default router;
