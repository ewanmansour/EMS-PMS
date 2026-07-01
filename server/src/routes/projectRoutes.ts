import { Router } from 'express';
import { ProjectController } from '../controllers/projectController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireAnyRole } from '../middleware/roleMiddleware';

const router = Router();
const controller = new ProjectController();

router.use(authMiddleware);

// Admin/HR/Manager management routes
router.post('/', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.create);
router.put('/:id', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.update);
router.delete('/:id', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.delete);
router.post('/:id/members', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.addMember);
router.delete('/:id/members/:employeeId', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.removeMember);

// General authenticated routes
router.get('/:id', controller.getById);
router.get('/', controller.list);

export default router;
