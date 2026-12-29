import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA } from './schema.ts';

export type Db = DatabaseSync;

/** `apps/server/data/store.db` unless DB_PATH says otherwise. */
export function defaultDbPath(): string {
  return process.env['DB_PATH'] ?? fileURLToPath(new URL('../../data/store.db', import.meta.url));
}

/** Opens (and creates if needed) a database. Use `:memory:` in tests. */
export function openDatabase(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);
  return db;
}

/** Runs `work` atomically: any error rolls everything back. Do not nest. */
export function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
