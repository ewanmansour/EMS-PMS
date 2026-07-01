import { Router } from 'express';
import { AttendanceController } from '../controllers/attendanceController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new AttendanceController();

router.use(authMiddleware);

router.post('/check-in', requirePermission('write:attendance'), controller.checkIn);
router.post('/check-out', requirePermission('write:attendance'), controller.checkOut);
router.get('/my-status', controller.getMyStatus);
router.get('/stats', requirePermission('read:attendance'), controller.getTodayStats);
router.get('/', requirePermission('read:attendance'), controller.list);

export default router;
