import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { loginSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } from '../validations/auth';
import { AuthenticatedRequest } from '../types/express';

export class AuthController {
  
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate inputs
      const validated = loginSchema.parse(req.body);
      const result = await authService.login(validated.email, validated.password);

      // Set Refresh Token in Cookie
      const cookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      };

      if (validated.rememberMe) {
        cookieOptions.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
      }

      res.cookie('refreshToken', result.refreshToken, cookieOptions);

      res.status(200).json({
        status: 'success',
        data: {
          accessToken: result.accessToken,
          user: result.user,
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!token) {
        return res.status(400).json({ status: 'error', message: 'Refresh token is required.' });
      }

      const result = await authService.refresh(token);

      // Set updated refresh token in cookie
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        status: 'success',
        data: {
          accessToken: result.accessToken,
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      if (token) {
        await authService.logout(token);
      }

      res.clearCookie('refreshToken');
      res.status(200).json({
        status: 'success',
        message: 'Logged out successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = forgotPasswordSchema.parse(req.body);
      await authService.forgotPassword(validated.email);

      res.status(200).json({
        status: 'success',
        message: 'If the email exists, a password reset link has been dispatched.'
      });
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = resetPasswordSchema.parse(req.body);
      await authService.resetPassword(validated.token, validated.email, validated.newPassword);

      res.status(200).json({
        status: 'success',
        message: 'Password has been reset successfully. Please log in.'
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, email } = req.query;
      if (!token || !email) {
        return res.status(400).json({ status: 'error', message: 'Token and email parameters are required.' });
      }

      await authService.verifyEmail(token as string, email as string);

      res.status(200).json({
        status: 'success',
        message: 'Email verified successfully. You can now log in.'
      });
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const validated = changePasswordSchema.parse(req.body);
      await authService.changePassword(userId, validated);

      res.clearCookie('refreshToken');
      res.status(200).json({
        status: 'success',
        message: 'Password updated successfully. Please log in again.'
      });
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      res.status(200).json({
        status: 'success',
        data: { user }
      });
    } catch (error) {
      next(error);
    }
  }
}
