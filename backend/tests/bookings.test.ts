import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createTempDbPath, type TempDbContext } from './helpers/testDb.js';
import { loginAdmin, registerUser } from './helpers/testAuth.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seat Management API', () => {
  let tempDb: TempDbContext;
  let appContext: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: string;

  beforeEach(async () => {
    tempDb = createTempDbPath();
    appContext = createApp({ dbPath: tempDb.dbPath });
    adminToken = await loginAdmin(appContext.app);
    userToken = (await registerUser(appContext.app, { email: 'buyer1@example.com' })).token;
    otherUserToken = (await registerUser(appContext.app, { email: 'buyer2@example.com' })).token;

    const eventRes = await request(appContext.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-101',
        name: 'Symphony Live',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 49.99,
        seatsAvailable: 10,
      });

    upcomingEventId = eventRes.body.event.id;
  });

  afterEach(() => {
    appContext.close();
    tempDb.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed booking, and decrements seatsAvailable', async () => {
      const res = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
      });
      expect(res.body.booking.id).toBeTypeOf('string');
      expect(res.body.booking.bookedAt).toBeTypeOf('string');

      const eventCheck = await request(appContext.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventCheck.body.event.seatsAvailable).toBe(7);
    });

    it('rejects invalid ticket counts (0, negative, fractional, or exceeding seatsAvailable) without modifying seats', async () => {
      for (const badTickets of [0, -2, 1.5, 11]) {
        const res = await request(appContext.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeDefined();
      }

      const eventCheck = await request(appContext.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventCheck.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking an event whose dateTime has already passed', async () => {
      const pastEventRes = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-99',
          name: 'Yesterday Show',
          venue: 'Club',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 25,
          seatsAvailable: 20,
        });
      const pastEventId = pastEventRes.body.event.id;

      const bookRes = await request(appContext.app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(400);
      expect(bookRes.body.error).toMatch(/past|started/i);
    });

    it('preserves historical booking totalPrice even if admin later updates event ticketPrice', async () => {
      const bookRes = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.totalPrice).toBe(99.98);

      await request(appContext.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookings = await request(appContext.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(99.98);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin or invalid seat counts', async () => {
      const userAttempt = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 20 });
      expect(userAttempt.status).toBe(403);

      const badAttempt = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badAttempt.status).toBe(400);

      const adminRes = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(adminRes.status).toBe(200);
      expect(adminRes.body.event.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the authenticated user bookings with event metadata', async () => {
      await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(appContext.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        event: {
          id: upcomingEventId,
          eventCode: 'BOOK-101',
          name: 'Symphony Live',
        },
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and rejects cancelling twice', async () => {
      const bookRes = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(appContext.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventCheck = await request(appContext.app)
        .get(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventCheck.body.event.seatsAvailable).toBe(10);

      const secondCancel = await request(appContext.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids another user (even admin) from cancelling someone else booking', async () => {
      const bookRes = await request(appContext.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const otherCancel = await request(appContext.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(appContext.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('rejects cancellation once the event has started or passed', async () => {
      // Create an event slightly in the future, book it, then move event dateTime to the past
      const soonRes = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Starting Soon',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(1),
          ticketPrice: 30,
          seatsAvailable: 10,
        });
      const soonEventId = soonRes.body.event.id;

      const bookRes = await request(appContext.app)
        .post(`/api/events/${soonEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      await request(appContext.app)
        .put(`/api/events/${soonEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastIso(1) });

      const cancelRes = await request(appContext.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|passed/i);
    });

    it('returns 404 when booking or cancelling a non-existent resource', async () => {
      const bookMissing = await request(appContext.app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(bookMissing.status).toBe(404);

      const cancelMissing = await request(appContext.app)
        .post('/api/bookings/non-existent-id/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelMissing.status).toBe(404);
    });
  });
});
