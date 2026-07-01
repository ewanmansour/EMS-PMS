import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireAnyRole } from '../middleware/roleMiddleware';

const router = Router();
const controller = new TaskController();

router.use(authMiddleware);

// Admin/HR/Manager task management routes
router.post('/', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.create);
router.delete('/:id', requireAnyRole(['Super Admin', 'HR', 'Manager']), controller.delete);

// Tasks status updates, logs, and retrieval (accessible by employees/managers)
router.put('/:id', controller.update);
router.get('/:id', controller.getById);
router.get('/', controller.list);

// Time Logs
router.post('/:id/logs', controller.createTimeLog);
router.get('/:id/logs', controller.getTimeLogs);
router.delete('/logs/:logId', controller.deleteTimeLog);

export default router;
