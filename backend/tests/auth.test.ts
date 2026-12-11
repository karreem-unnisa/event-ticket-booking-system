import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createTempDbPath, type TempDbContext } from './helpers/testDb.js';

describe('Auth API (/api/auth)', () => {
  let tempDb: TempDbContext;
  let appContext: ReturnType<typeof createApp>;

  beforeEach(() => {
    tempDb = createTempDbPath();
    appContext = createApp({ dbPath: tempDb.dbPath });
  });

  afterEach(() => {
    appContext.close();
    tempDb.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without passwordHash', async () => {
      const res = await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
        });

      const res = await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Two',
          email: 'ALICE@example.com',
          password: 'Password456!',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });

    it('rejects invalid input (bad email, short password, missing name) with 400', async () => {
      const res = await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: '',
          email: 'not-an-email',
          password: '123',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('ignores attempts to self-assign admin role during registration', async () => {
      const res = await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Mallory',
          email: 'mallory@example.com',
          password: 'Password123!',
          role: 'admin',
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns a valid JWT token', async () => {
      await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Smith',
          email: 'bob@example.com',
          password: 'SecretPassword1',
        });

      const res = await request(appContext.app)
        .post('/api/auth/login')
        .send({
          email: 'BOB@example.com',
          password: 'SecretPassword1',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      });
    });

    it('logs in the seeded admin user with admin role', async () => {
      const res = await request(appContext.app)
        .post('/api/auth/login')
        .send({
          email: 'admin@eventhub.com',
          password: 'Admin@123',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user.role).toBe('admin');
    });

    it('rejects wrong password with 401', async () => {
      await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Smith',
          email: 'bob@example.com',
          password: 'SecretPassword1',
        });

      const res = await request(appContext.app)
        .post('/api/auth/login')
        .send({
          email: 'bob@example.com',
          password: 'WrongPassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects non-existent user with 401', async () => {
      const res = await request(appContext.app)
        .post('/api/auth/login')
        .send({
          email: 'ghost@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });
  });

  describe('Protected route & JWT verification', () => {
    it('returns current user on GET /api/auth/me with valid Bearer token', async () => {
      const reg = await request(appContext.app)
        .post('/api/auth/register')
        .send({
          name: 'Charlie',
          email: 'charlie@example.com',
          password: 'Password123!',
        });

      const res = await request(appContext.app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user',
      });
    });

    it('rejects missing or malformed token with 401', async () => {
      const noHeader = await request(appContext.app).get('/api/auth/me');
      expect(noHeader.status).toBe(401);

      const badToken = await request(appContext.app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });
});
