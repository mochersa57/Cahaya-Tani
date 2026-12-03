import { getDB, persist } from './client';

export async function catatLogStok(opts: {
  idProduk: string;
  jenisAksi: string;
  perubahanKarung?: number;
  perubahanKg?: number;
  idPengguna?: string;
}) {
  const db = await getDB();
  db.run(
    `INSERT INTO log_stok (id, id_produk, jenis_aksi, perubahan_karung, perubahan_kg, waktu_catat, id_pengguna)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      opts.idProduk,
      opts.jenisAksi,
      opts.perubahanKarung ?? 0,
      opts.perubahanKg ?? 0,
      new Date().toISOString(),
      opts.idPengguna ?? 'u2',
    ],
  );
  await persist();
}

export async function getLogStok(idProduk: string) {
  const db = await getDB();
  const stmt = db.prepare(
    'SELECT id, jenis_aksi, perubahan_karung, perubahan_kg, waktu_catat FROM log_stok WHERE id_produk = ? ORDER BY waktu_catat DESC LIMIT 50;',
  );
  stmt.bind([idProduk]);
  const rows: Array<Record<string, unknown>> = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}
