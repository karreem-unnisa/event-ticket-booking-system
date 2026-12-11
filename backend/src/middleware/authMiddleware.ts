import type { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService.js';
import type { JwtPayload } from '../types/index.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export function createAuthMiddleware(authService: AuthService) {
  function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Authentication token is required'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication token is required'));
      return;
    }

    const payload = authService.verifyToken(token);
    const existingUser = authService.getPublicUserById(payload.sub);
    if (!existingUser) {
      next(new UnauthorizedError('User account no longer exists'));
      return;
    }

    req.user = {
      sub: existingUser.id,
      email: existingUser.email,
      role: existingUser.role,
    };
    next();
  }

  function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }
    next();
  }

  return { authenticate, requireAdmin };
}
