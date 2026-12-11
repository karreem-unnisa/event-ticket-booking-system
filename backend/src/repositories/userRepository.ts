import type Database from 'better-sqlite3';
import type { UserRecord, UserRole } from '../types/index.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findById(id: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  create(user: UserRecord): UserRecord {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(user.id, user.name, user.email, user.passwordHash, user.role, user.createdAt);

    return user;
  }

  private mapRow(row: UserRow): UserRecord {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
