import { Router } from 'express';
import { DocumentController } from '../controllers/documentController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';
import { upload } from '../middleware/uploadMiddleware';

const router = Router();
const controller = new DocumentController();

router.use(authMiddleware);

router.post('/upload/:employeeId', requirePermission('write:employees'), upload.single('document'), controller.upload);
router.get('/employee/:employeeId', controller.list);
router.delete('/:id', requirePermission('write:employees'), controller.delete);

export default router;
