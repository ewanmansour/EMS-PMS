import { Request, Response, NextFunction } from 'express';

// Extend Express Request type to include cookies record
declare global {
  namespace Express {
    interface Request {
      cookies?: Record<string, string>;
    }
  }
}

export const cookieParserMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const cookieHeader = req.headers.cookie;
  const cookies: Record<string, string> = {};

  if (cookieHeader) {
    cookieHeader.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const name = parts.shift()?.trim();
      const val = parts.join('=')?.trim();
      if (name && val) {
        cookies[name] = decodeURIComponent(val);
      }
    });
  }

  req.cookies = cookies;
  next();
};
