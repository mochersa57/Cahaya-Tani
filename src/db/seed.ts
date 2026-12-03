import { products, receipts } from '../data/mock';

export async function seedIfEmpty(db: any): Promise<void> {
  const res = await db.query('SELECT COUNT(*) AS total FROM produk;');
  const total = Number(res.values?.[0]?.total ?? 0);
  if (total > 0) return;

  await db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role) VALUES (?, ?, ?, ?, ?);`,
    ['u1', 'Pak Harry', 'pemilik', '1234', 'admin'],
  );
  await db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role) VALUES (?, ?, ?, ?, ?);`,
    ['u2', 'Bu Sari', 'kasir', '1234', 'kasir'],
  );
  await db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role) VALUES (?, ?, ?, ?, ?);`,
    ['u3', 'Bambang', 'bambang', '1234', 'kasir'],
  );

  const today = new Date().toISOString().slice(0, 10);

  for (const p of products) {
    await db.run(
      `INSERT INTO produk (id, nama_produk, kategori, harga_utuh, harga_eceran_kg, stok_karung, stok_eceran_kg, isi_per_karung, satuan, gambar, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        p.id,
        p.name,
        p.category,
        p.price,
        p.hargaEceranKg ?? null,
        p.stockGudang,
        p.stockEceran,
        p.eceranPerKarung ?? null,
        p.unit,
        p.image,
        p.status,
      ],
    );
  }

  for (const r of receipts) {
    const waktu = `${today}T${r.time}:00`;
    await db.run(
      `INSERT INTO transaksi (id, tanggal_waktu, total_tagihan, uang_diterima, kembalian, id_pengguna) VALUES (?, ?, ?, ?, ?, ?);`,
      [r.id, waktu, r.total, r.paid, r.change, 'u2'],
    );
    for (const item of r.items) {
      await db.run(
        `INSERT INTO detail_transaksi (id, id_transaksi, id_produk, jenis_penjualan, qty_atau_berat, sub_total) VALUES (?, ?, ?, ?, ?, ?);`,
        [
          item.id,
          r.id,
          item.productId,
          item.unit === 'kg' ? 'eceran' : 'utuh',
          item.qty,
          item.price * item.qty,
        ],
      );
    }
  }
}
