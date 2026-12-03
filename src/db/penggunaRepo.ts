import type { Role } from '../types';
import { getDB } from './client';

export interface Pengguna {
  id: string;
  nama: string;
  username: string;
  role: Role;
}

export async function login(username: string, pin: string): Promise<Pengguna | null> {
  const db = await getDB();
  const stmt = db.prepare(
    'SELECT id, nama_lengkap, username, role FROM pengguna WHERE lower(username) = lower(?) AND pin_sandi = ? LIMIT 1;',
  );
  stmt.bind([username.trim(), pin]);
  if (!stmt.step()) {
    stmt.free();
    return null;
  }
  const row = stmt.getAsObject();
  stmt.free();
  return {
    id: String(row.id),
    nama: String(row.nama_lengkap),
    username: String(row.username),
    role: String(row.role) === 'admin' ? 'admin' : 'kasir',
  };
}
