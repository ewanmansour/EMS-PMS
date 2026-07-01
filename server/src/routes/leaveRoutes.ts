import { Router } from 'express';
import { LeaveController } from '../controllers/leaveController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new LeaveController();

router.use(authMiddleware);

router.post('/request', requirePermission('write:leaves'), controller.request);
router.post('/:id/decide-manager', requirePermission('approve:leaves'), controller.decideManager);
router.post('/:id/decide-hr', requirePermission('approve:leaves'), controller.decideHR);
router.get('/:id', requirePermission('read:leaves'), controller.getById);
router.get('/', requirePermission('read:leaves'), controller.list);

export default router;
