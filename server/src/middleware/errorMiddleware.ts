import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export class AppError extends Error {
  statusCode: number;
  errors?: any;

  constructor(message: string, statusCode: number, errors?: any) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorMiddleware = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // Log the error stack in development mode
  if (process.env.NODE_ENV === 'development') {
    console.error('[EXPRESS ERROR]:', err);
  }

  // Handle Prisma Database Errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        // Unique constraint violation
        statusCode = 400;
        const targets = (err.meta?.target as string[]) || [];
        message = `Unique constraint failed on field(s): ${targets.join(', ')}`;
        break;
      }
      case 'P2025': {
        // Record not found
        statusCode = 404;
        message = err.meta?.cause as string || 'Resource not found';
        break;
      }
      case 'P2003': {
        // Foreign key constraint violation
        statusCode = 400;
        message = 'Foreign key constraint failed. Related record does not exist or is referenced elsewhere.';
        break;
      }
      default:
        statusCode = 500;
        message = `Database Error: ${err.code}`;
        break;
    }
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
