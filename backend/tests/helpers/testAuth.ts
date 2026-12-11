import type { Express } from 'express';
import request from 'supertest';

export async function loginAdmin(app: Express): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({
    email: 'admin@eventhub.com',
    password: 'Admin@123',
  });
  return res.body.token as string;
}

export async function registerUser(
  app: Express,
  overrides: Partial<{ name: string; email: string; password: string }> = {}
): Promise<{ token: string; user: { id: string; name: string; email: string; role: string } }> {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: overrides.name ?? 'Test User',
      email: overrides.email ?? `user-${unique}@example.com`,
      password: overrides.password ?? 'Password123!',
    });

  return {
    token: res.body.token as string,
    user: res.body.user,
  };
}
