import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();
const controller = new AuthController();

router.post('/login', authRateLimiter, controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.post('/forgot-password', authRateLimiter, controller.forgotPassword);
router.post('/reset-password', authRateLimiter, controller.resetPassword);
router.get('/verify-email', controller.verifyEmail);

// Protected routes
router.post('/change-password', authMiddleware, controller.changePassword);
router.get('/me', authMiddleware, controller.getMe);

export default router;
