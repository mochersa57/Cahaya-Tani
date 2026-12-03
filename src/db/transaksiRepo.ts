import type { CartItem, Receipt } from '../types';
import { getDB, persist } from './client';

function hitungStatus(stokKarung: number, stokEceran: number, isKarung: boolean) {
  if (stokKarung <= 0 && stokEceran <= 0) return 'habis';
  if (stokKarung <= 2 || (isKarung && stokEceran <= 5)) return 'menipis';
  return 'aman';
}

export async function simpanTransaksi(opts: {
  id: string;
  waktu: string;
  items: CartItem[];
  total: number;
  paid: number;
  change: number;
  idPengguna?: string;
}) {
  const db = await getDB();
  const idPengguna = opts.idPengguna ?? 'u2';

  db.run('BEGIN TRANSACTION;');
  try {
    db.run(
      `INSERT INTO transaksi (id, tanggal_waktu, total_tagihan, uang_diterima, kembalian, id_pengguna)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [opts.id, opts.waktu, opts.total, opts.paid, opts.change, idPengguna],
    );

    for (const item of opts.items) {
      db.run(
        `INSERT INTO detail_transaksi (id, id_transaksi, id_produk, jenis_penjualan, qty_atau_berat, sub_total)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [item.id, opts.id, item.productId, item.unit === 'kg' ? 'eceran' : 'utuh', item.qty, item.price * item.qty],
      );

      const stmt = db.prepare('SELECT * FROM produk WHERE id = ? LIMIT 1;');
      stmt.bind([item.productId]);
      if (!stmt.step()) {
        stmt.free();
        continue;
      }
      const p = stmt.getAsObject() as Record<string, unknown>;
      stmt.free();

      const isKarung = String(p.satuan) === 'karung' || p.isi_per_karung != null;
      let stokKarung = Number(p.stok_karung ?? 0);
      let stokEceran = Number(p.stok_eceran_kg ?? 0);
      let dKarung = 0;
      let dKg = 0;

      if (item.unit === 'karung') {
        const qty = Math.min(item.qty, stokKarung);
        stokKarung -= qty;
        dKarung = -qty;
      } else if (item.unit === 'kg' || item.unit === 'liter') {
        if (isKarung) {
          const qty = Math.min(item.qty, stokEceran);
          stokEceran -= qty;
          dKg = -qty;
        } else {
          const qty = Math.min(item.qty, stokKarung);
          stokKarung -= qty;
          dKarung = -qty;
        }
      } else {
        const qty = Math.min(item.qty, stokKarung);
        stokKarung -= qty;
        dKarung = -qty;
      }

      const status = hitungStatus(stokKarung, stokEceran, isKarung);
      db.run(
        'UPDATE produk SET stok_karung = ?, stok_eceran_kg = ?, status = ? WHERE id = ?;',
        [stokKarung, stokEceran, status, item.productId],
      );
      db.run(
        `INSERT INTO log_stok (id, id_produk, jenis_aksi, perubahan_karung, perubahan_kg, waktu_catat, id_pengguna)
         VALUES (?, ?, 'Penjualan', ?, ?, ?, ?);`,
        [
          `log-${opts.id}-${item.id}`,
          item.productId,
          dKarung,
          dKg,
          opts.waktu,
          idPengguna,
        ],
      );
    }

    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }

  await persist();
}

export async function getRiwayatHariIni(): Promise<Receipt[]> {
  const db = await getDB();
  const stmt = db.prepare(
    `SELECT t.id, t.tanggal_waktu, t.total_tagihan, t.uang_diterima, t.kembalian,
            d.id AS detail_id, p.nama_produk, p.satuan, d.jenis_penjualan, d.qty_atau_berat, d.sub_total
     FROM transaksi t
     LEFT JOIN detail_transaksi d ON d.id_transaksi = t.id
     LEFT JOIN produk p ON p.id = d.id_produk
     WHERE date(t.tanggal_waktu) = date('now', 'localtime')
     ORDER BY t.tanggal_waktu DESC;`,
  );
  const map = new Map<string, Receipt>();
  while (stmt.step()) {
    const r = stmt.getAsObject() as Record<string, unknown>;
    const id = String(r.id);
    if (!map.has(id)) {
      map.set(id, {
        id,
        time: String(r.tanggal_waktu).slice(11, 16),
        cashier: 'Kasir',
        items: [],
        total: Number(r.total_tagihan),
        paid: Number(r.uang_diterima),
        change: Number(r.kembalian),
      });
    }
    if (r.detail_id) {
      map.get(id)!.items.push({
        id: String(r.detail_id),
        productId: '',
        name: String(r.nama_produk ?? ''),
        qty: Number(r.qty_atau_berat),
        unit: (r.jenis_penjualan === 'eceran' ? 'kg' : String(r.satuan ?? 'pcs')) as Receipt['items'][number]['unit'],
        price: Number(r.sub_total) / Math.max(1, Number(r.qty_atau_berat)),
      });
    }
  }
  stmt.free();
  return [...map.values()];
}
