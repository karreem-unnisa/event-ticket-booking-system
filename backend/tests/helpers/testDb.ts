import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface TempDbContext {
  dbPath: string;
  cleanup: () => void;
}

export function createTempDbPath(): TempDbContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(dir, 'test.sqlite');
  return {
    dbPath,
    cleanup: () => {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
