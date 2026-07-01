import { Router } from 'express';
import { DepartmentController } from '../controllers/departmentController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new DepartmentController();

router.use(authMiddleware);

router.post('/', requirePermission('write:departments'), controller.create);
router.put('/:id', requirePermission('write:departments'), controller.update);
router.delete('/:id', requirePermission('delete:departments'), controller.delete);
router.get('/:id', requirePermission('read:departments'), controller.getById);
router.get('/', requirePermission('read:departments'), controller.list);

export default router;
