import { Router } from 'express';
import { PayrollController } from '../controllers/payrollController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new PayrollController();

router.use(authMiddleware);

router.post('/generate', requirePermission('write:payroll'), controller.generate);
router.put('/:id', requirePermission('write:payroll'), controller.update);
router.get('/summary', requirePermission('read:payroll'), controller.getSummary);
router.get('/:id/slip', controller.downloadSlip); // Ownership check is in controller
router.get('/', controller.list);                  // Tenant-level filtering is in controller

export default router;
