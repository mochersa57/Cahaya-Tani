import initSqlJs, { type Database } from 'sql.js';
import { schema } from './schema';
import { seedIfEmpty } from './seed';

const DB_NAME = 'pos-cahaya-tani';
const STORE_NAME = 'sqlite';
const KEY = 'main';

let dbPromise: Promise<Database> | null = null;

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadFromIDB(): Promise<Uint8Array | null> {
  const idb = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(KEY);
    req.onsuccess = () => resolve(req.result ? new Uint8Array(req.result) : null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveToIDB(db: Database) {
  const idb = await openIDB();
  const data = db.export();
  await new Promise<void>((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function migrateDemoData(db: Database) {
  try {
    // Perbaiki satuan data demo lama yang sempat terisi default 'pcs'.
    db.run("UPDATE produk SET satuan='karung' WHERE id IN ('p1','p2');");
    db.run("UPDATE produk SET satuan='kg' WHERE id='p3';");
    db.run("UPDATE produk SET satuan='botol' WHERE id='p4';");
    db.run("UPDATE produk SET satuan='pcs' WHERE id='p6';");
    db.run("UPDATE produk SET harga_eceran_kg=12500 WHERE id='p2' AND harga_eceran_kg IS NULL;");

    // Pastikan user demo 'bambang' tersedia pada database lama.
    db.run(
      `INSERT OR IGNORE INTO pengguna (id, nama_lengkap, username, pin_sandi, role)
       VALUES ('u3', 'Bambang', 'bambang', '1234', 'kasir');`,
    );

    // Nota demo (INV-001..003) dipindah ke tanggal hari ini agar rekap tidak kosong.
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    db.run(
      `UPDATE transaksi
       SET tanggal_waktu = ? || substr(tanggal_waktu, 11)
       WHERE id IN ('INV-001','INV-002','INV-003') AND date(tanggal_waktu) <> ?;`,
      [today, today],
    );
  } catch (err) {
    console.warn('Migrasi data demo dilewati:', err);
  }
}

export function getDB(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await initSqlJs({ locateFile: () => '/sql-wasm.wasm' });
      const saved = await loadFromIDB();
      const db = saved ? new SQL.Database(saved) : new SQL.Database();
      db.run(schema);
      try { db.run("ALTER TABLE produk ADD COLUMN satuan TEXT NOT NULL DEFAULT 'pcs';"); } catch { /* kolom sudah ada */ }
      seedIfEmpty(db);
      migrateDemoData(db);
      await saveToIDB(db);
      return db;
    })();
  }
  return dbPromise;
}

export async function persist() {
  const db = await getDB();
  await saveToIDB(db);
}

export function resetDB() {
  dbPromise = null;
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
