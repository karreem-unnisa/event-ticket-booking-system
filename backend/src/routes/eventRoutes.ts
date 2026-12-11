import { Router } from 'express';
import { EventController } from '../controllers/eventController.js';
import type { createAuthMiddleware } from '../middleware/authMiddleware.js';

export function createEventRouter(
  controller: EventController,
  authMiddleware: ReturnType<typeof createAuthMiddleware>
): Router {
  const router = Router();

  router.use(authMiddleware.authenticate);

  router.get('/', controller.list);
  // Registered before '/:id' so 'search' is not treated as an event id
  router.get('/search', controller.search);
  router.get('/:id', controller.getById);

  router.post('/', authMiddleware.requireAdmin, controller.create);
  router.put('/:id', authMiddleware.requireAdmin, controller.update);
  router.delete('/:id', authMiddleware.requireAdmin, controller.delete);

  return router;
}
