import { Router } from 'express';
import { EmployeeController } from '../controllers/employeeController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();
const controller = new EmployeeController();

// All employee routes require authentication
router.use(authMiddleware);

// Employee own profile
router.get('/me/profile', controller.getMyProfile);

// Management routes
router.post('/', requirePermission('write:employees'), controller.create);
router.put('/:id', requirePermission('write:employees'), controller.update);
router.delete('/:id', requirePermission('delete:employees'), controller.delete);
router.get('/:id', requirePermission('read:employees'), controller.getById);
router.get('/', requirePermission('read:employees'), controller.list);

// Photo upload
router.post('/:id/photo', requirePermission('write:employees'), upload.single('photo'), controller.uploadPhoto);

export default router;
