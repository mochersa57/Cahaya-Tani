import type { Database } from 'sql.js';
import { products, receipts } from '../data/mock';

export function seedIfEmpty(db: Database) {
  const res = db.exec('SELECT COUNT(*) AS total FROM produk;');
  const total = Number(res[0]?.values?.[0]?.[0] ?? 0);
  if (total > 0) return;

  db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role)
     VALUES (?, ?, ?, ?, ?);`,
    ['u1', 'Pak Harry', 'pemilik', '1234', 'admin'],
  );
  db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role)
     VALUES (?, ?, ?, ?, ?);`,
    ['u2', 'Bu Sari', 'kasir', '1234', 'kasir'],
  );
  db.run(
    `INSERT INTO pengguna (id, nama_lengkap, username, pin_sandi, role)
     VALUES (?, ?, ?, ?, ?);`,
    ['u3', 'Bambang', 'bambang', '1234', 'kasir'],
  );

  for (const p of products) {
    db.run(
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

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const r of receipts) {
    const tanggal = `${today}T${r.time}:00`;
    db.run(
      `INSERT INTO transaksi (id, tanggal_waktu, total_tagihan, uang_diterima, kembalian, id_pengguna)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [r.id, tanggal, r.total, r.paid, r.change, 'u2'],
    );
    for (const item of r.items) {
      db.run(
        `INSERT INTO detail_transaksi (id, id_transaksi, id_produk, jenis_penjualan, qty_atau_berat, sub_total)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [item.id, r.id, item.productId, item.unit === 'kg' ? 'eceran' : 'utuh', item.qty, item.price * item.qty],
      );
    }
  }
}
