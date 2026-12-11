import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createTempDbPath, type TempDbContext } from './helpers/testDb.js';
import { loginAdmin, registerUser } from './helpers/testAuth.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let tempDb: TempDbContext;
  let appContext: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tempDb = createTempDbPath();
    appContext = createApp({ dbPath: tempDb.dbPath });
    adminToken = await loginAdmin(appContext.app);
    const user = await registerUser(appContext.app);
    userToken = user.token;
  });

  afterEach(() => {
    appContext.close();
    tempDb.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const res = await request(appContext.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const createRes = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-100',
          name: 'Indie Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 45,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const adminCreate = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-100',
          name: 'Indie Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 45,
          seatsAvailable: 100,
        });
      const eventId = adminCreate.body.event.id;

      const updateRes = await request(appContext.app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(appContext.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event with all required fields', async () => {
      const dateTime = futureIso(10);
      const res = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-2027',
          name: 'Global TypeScript Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime,
          ticketPrice: 199.5,
          seatsAvailable: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'TECH-2027',
        name: 'Global TypeScript Summit',
        venue: 'Convention Center',
        category: 'conference',
        dateTime,
        ticketPrice: 199.5,
        seatsAvailable: 250,
      });
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('rejects duplicate eventCode (case-insensitive) with 409', async () => {
      await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-01',
          name: 'Rock Festival',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 80,
          seatsAvailable: 500,
        });

      const dupRes = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'rock-01',
          name: 'Another Event',
          venue: 'Other Arena',
          category: 'concert',
          dateTime: futureIso(8),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });

    it('rejects negative price, fractional seats, or invalid dateTime with 400', async () => {
      const res = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Bad Event',
          venue: 'Nowhere',
          category: 'concert',
          dateTime: 'not-a-date',
          ticketPrice: -10,
          seatsAvailable: 5.5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted by dateTime ascending', async () => {
      await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastIso(3),
          ticketPrice: 40,
          seatsAvailable: 50,
        });

      await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-02',
          name: 'Later Event',
          venue: 'Main Stage',
          category: 'theatre',
          dateTime: futureIso(15),
          ticketPrice: 70,
          seatsAvailable: 80,
        });

      await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-01',
          name: 'Sooner Event',
          venue: 'Main Stage',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 60,
          seatsAvailable: 120,
        });

      const res = await request(appContext.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-01');
      expect(res.body.events[1].eventCode).toBe('FUT-02');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'JAZZ-01',
          name: 'Midnight Jazz Gala',
          venue: 'Symphony Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100,
        },
        {
          eventCode: 'DEV-01',
          name: 'Cloud Architecture Conf',
          venue: 'Tech Park Center',
          category: 'conference',
          dateTime: futureIso(20),
          ticketPrice: 250,
          seatsAvailable: 300,
        },
        {
          eventCode: 'PLAY-01',
          name: 'Hamlet Modern',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(10),
          ticketPrice: 45,
          seatsAvailable: 60,
        },
      ];

      for (const ev of seedEvents) {
        await request(appContext.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('filters by name, venue, and category', async () => {
      const byName = await request(appContext.app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('JAZZ-01');

      const byVenue = await request(appContext.app)
        .get('/api/events/search?venue=royal')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('PLAY-01');

      const byCat = await request(appContext.app)
        .get('/api/events/search?category=CONFERENCE')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCat.body.events).toHaveLength(1);
      expect(byCat.body.events[0].eventCode).toBe('DEV-01');
    });

    it('filters by price range and date range', async () => {
      const byPrice = await request(appContext.app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('JAZZ-01');

      const start = futureIso(8);
      const end = futureIso(15);
      const byDate = await request(appContext.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].eventCode).toBe('PLAY-01');

      const invalidRange = await request(appContext.app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invalidRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates event details and rejects conflicting eventCode', async () => {
      const ev1 = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EV-1',
          name: 'Event One',
          venue: 'Venue A',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 50,
        });

      const ev2 = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EV-2',
          name: 'Event Two',
          venue: 'Venue B',
          category: 'sports',
          dateTime: futureIso(6),
          ticketPrice: 60,
          seatsAvailable: 60,
        });

      const id1 = ev1.body.event.id;
      const id2 = ev2.body.event.id;

      const conflictRes = await request(appContext.app)
        .put(`/api/events/${id2}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'ev-1' });
      expect(conflictRes.status).toBe(409);

      const updateRes = await request(appContext.app)
        .put(`/api/events/${id1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', ticketPrice: 65 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.event.name).toBe('Event One Updated');
      expect(updateRes.body.event.ticketPrice).toBe(65);
    });

    it('deletes an existing event and returns 404 for unknown id', async () => {
      const created = await request(appContext.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Hall',
          category: 'theatre',
          dateTime: futureIso(4),
          ticketPrice: 30,
          seatsAvailable: 20,
        });
      const id = created.body.event.id;

      const delRes = await request(appContext.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const secondDel = await request(appContext.app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDel.status).toBe(404);
    });
  });
});
