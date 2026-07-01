import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/express';
import { AppError } from './errorMiddleware';

export const requirePermission = (permission: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError('Authentication required.', 401);
      }

      // Super Admin bypasses all checks
      if (user.role === 'Super Admin' || user.permissions.includes('all:all')) {
        return next();
      }

      // Check if user has the specific permission
      if (!user.permissions.includes(permission)) {
        throw new AppError('You do not have permission to access this resource.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const requireAnyRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError('Authentication required.', 401);
      }

      if (roles.includes(user.role)) {
        return next();
      }

      throw new AppError('Your role is not authorized to access this resource.', 403);
    } catch (error) {
      next(error);
    }
  };
};
