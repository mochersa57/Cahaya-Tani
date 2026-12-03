import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { schema } from './schema';
import { seedIfEmpty } from './seed';

const sqlite = new SQLiteConnection(CapacitorSQLite);
let db: any = null;
let initialized = false;

export async function initDB(): Promise<void> {
  if (initialized) return;

  db = await sqlite.createConnection(
    'pos_cahaya_tani',
    false,
    'no-encryption',
    1,
    false
  );

  await db.execute(schema);
  await seedIfEmpty(db);

  initialized = true;
}

export function getDB(): any {
  if (!db) {
    throw new Error('Database belum diinisialisasi. Panggil initDB() terlebih dahulu.');
  }
  return db;
}

export function isDBReady(): boolean {
  return initialized;
}

export async function closeDB(): Promise<void> {
  if (db) {
    await sqlite.closeConnection('pos_cahaya_tani', false);
    db = null;
    initialized = false;
  }
}
