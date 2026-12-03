import type { Product, ProductStatus, ProductUnit } from '../types';
import { getDB, persist } from './client';

function rowToProduct(row: Record<string, unknown>): Product {
  const unit = (String(row.satuan ?? 'pcs') as ProductUnit);
  const stokKarung = Number(row.stok_karung ?? 0);
  const stokEceran = Number(row.stok_eceran_kg ?? 0);
  let status: ProductStatus = 'aman';
  if (stokKarung <= 0 && stokEceran <= 0) status = 'habis';
  else if (stokKarung <= 2 || (stokKarung > 0 && stokEceran <= 5)) status = 'menipis';
  return {
    id: String(row.id),
    name: String(row.nama_produk),
    category: String(row.kategori),
    price: Number(row.harga_utuh),
    hargaEceranKg: row.harga_eceran_kg == null ? undefined : Number(row.harga_eceran_kg),
    unit,
    stockGudang: stokKarung,
    stockEceran: stokEceran,
    eceranPerKarung: row.isi_per_karung == null ? undefined : Number(row.isi_per_karung),
    image: String(row.gambar ?? ''),
    status,
  };
}

export async function getAllProduk(): Promise<Product[]> {
  const db = await getDB();
  const stmt = db.prepare('SELECT * FROM produk ORDER BY rowid ASC;');
  const rows: Product[] = [];
  while (stmt.step()) rows.push(rowToProduct(stmt.getAsObject()));
  stmt.free();
  return rows;
}

export async function updateProduk(id: string, patch: Partial<Product>) {
  const db = await getDB();
  db.run(
    `UPDATE produk SET
      nama_produk = COALESCE(?, nama_produk),
      harga_utuh = COALESCE(?, harga_utuh),
      harga_eceran_kg = COALESCE(?, harga_eceran_kg),
      stok_karung = COALESCE(?, stok_karung),
      stok_eceran_kg = COALESCE(?, stok_eceran_kg),
      status = COALESCE(?, status)
     WHERE id = ?;`,
    [
      patch.name ?? null,
      patch.price ?? null,
      patch.hargaEceranKg ?? null,
      patch.stockGudang ?? null,
      patch.stockEceran ?? null,
      patch.status ?? null,
      id,
    ],
  );
  await persist();
}
