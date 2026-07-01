import { Router } from 'express';
import { ReportController } from '../controllers/reportController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new ReportController();

router.use(authMiddleware);

router.get('/employees', requirePermission('read:employees'), controller.getEmployeeReport);
router.get('/attendance', requirePermission('read:attendance'), controller.getAttendanceReport);
router.get('/payroll', requirePermission('read:payroll'), controller.getPayrollReport);
router.get('/leaves', requirePermission('read:leaves'), controller.getLeaveReport);

export default router;
