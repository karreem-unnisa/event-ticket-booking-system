import { Router } from 'express';
import { AuthController } from '../controllers/authController.js';
import type { createAuthMiddleware } from '../middleware/authMiddleware.js';

export function createAuthRouter(
  controller: AuthController,
  authMiddleware: ReturnType<typeof createAuthMiddleware>
): Router {
  const router = Router();

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.get('/me', authMiddleware.authenticate, controller.me);

  return router;
}
