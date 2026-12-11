import express from 'express';
import cors from 'cors';
import { initializeDatabase } from './db/database.js';
import { UserRepository } from './repositories/userRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { AuthController } from './controllers/authController.js';
import { EventController } from './controllers/eventController.js';
import { BookingController } from './controllers/bookingController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export interface CreateAppOptions {
  dbPath?: string;
  jwtSecret?: string;
  adminEmail?: string;
  adminPassword?: string;
}

export function createApp(options: CreateAppOptions = {}) {
  const dbPath = options.dbPath ?? process.env.DATABASE_PATH ?? './data/database.sqlite';
  const jwtSecret = options.jwtSecret ?? process.env.JWT_SECRET ?? 'dev-secret-key-change-in-prod';

  const db = initializeDatabase({
    dbPath,
    adminEmail: options.adminEmail,
    adminPassword: options.adminPassword,
  });

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);
  const authService = new AuthService(userRepo, jwtSecret);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(db, bookingRepo, eventRepo);
  const authMiddleware = createAuthMiddleware(authService);
  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController, authMiddleware));
  app.use('/api/events', createEventRouter(eventController, bookingController, authMiddleware));
  app.use('/api/bookings', createBookingRouter(bookingController, authMiddleware));

  app.use(errorHandler);

  return {
    app,
    db,
    close: () => {
      db.close();
    },
  };
}
