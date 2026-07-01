import { Router } from 'express';
import { SettingsController } from '../controllers/settingsController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/roleMiddleware';

const router = Router();
const controller = new SettingsController();

router.use(authMiddleware);

router.get('/', requirePermission('read:settings'), controller.getSettings);
router.put('/', requirePermission('write:settings'), controller.updateSettings);

export default router;
