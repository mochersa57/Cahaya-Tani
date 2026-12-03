import { getDB } from './client';

export async function catatLogStok(opts: {
  idProduk: string;
  jenisAksi: string;
  perubahanKarung?: number;
  perubahanKg?: number;
  idPengguna?: string;
}) {
  const db = getDB();
  await db.run(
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
}

export async function getLogStok(idProduk: string) {
  const db = getDB();
  const res = await db.query(
    'SELECT id, jenis_aksi, perubahan_karung, perubahan_kg, waktu_catat FROM log_stok WHERE id_produk = ? ORDER BY waktu_catat DESC LIMIT 50;',
    [idProduk],
  );
  return res.values ?? [];
}
