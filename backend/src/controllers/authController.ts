import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/authService.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { NotFoundError } from '../utils/errors.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await this.authService.register(parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await this.authService.login(parsed);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const userId = req.user?.sub;
      if (!userId) {
        throw new NotFoundError('User not found');
      }
      const user = this.authService.getPublicUserById(userId);
      if (!user) {
        throw new NotFoundError('User not found');
      }
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };
}
