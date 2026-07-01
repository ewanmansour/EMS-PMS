import { Router } from 'express';
import { ActivityLogController } from '../controllers/activityLogController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new ActivityLogController();

router.use(authMiddleware);

router.get('/', requirePermission('read:logs'), controller.getLogs);

export default router;
