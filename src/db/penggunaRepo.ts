import type { Role } from '../types';
import { getDB } from './client';

export interface Pengguna {
  id: string;
  nama: string;
  username: string;
  role: Role;
}

export async function login(username: string, pin: string): Promise<Pengguna | null> {
  const db = getDB();
  const res = await db.query(
    'SELECT id, nama_lengkap, username, role FROM pengguna WHERE lower(username) = lower(?) AND pin_sandi = ? LIMIT 1;',
    [username.trim(), pin],
  );
  const rows = res.values ?? [];
  if (rows.length === 0) return null;
  const row = rows[0] as Record<string, unknown>;
  return {
    id: String(row.id),
    nama: String(row.nama_lengkap),
    username: String(row.username),
    role: String(row.role) === 'admin' ? 'admin' : 'kasir',
  };
}
