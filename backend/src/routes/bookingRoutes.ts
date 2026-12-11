import { Router } from 'express';
import { BookingController } from '../controllers/bookingController.js';
import type { createAuthMiddleware } from '../middleware/authMiddleware.js';

export function createBookingRouter(
  controller: BookingController,
  authMiddleware: ReturnType<typeof createAuthMiddleware>
): Router {
  const router = Router();

  router.use(authMiddleware.authenticate);

  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
