export const schema = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS pengguna (
  id TEXT PRIMARY KEY,
  nama_lengkap TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  pin_sandi TEXT NOT NULL,
  role TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS produk (
  id TEXT PRIMARY KEY,
  nama_produk TEXT NOT NULL,
  kategori TEXT NOT NULL,
  harga_utuh REAL NOT NULL,
  harga_eceran_kg REAL,
  stok_karung INTEGER NOT NULL DEFAULT 0,
  stok_eceran_kg REAL NOT NULL DEFAULT 0,
  isi_per_karung INTEGER,
  satuan TEXT NOT NULL DEFAULT 'pcs',
  gambar TEXT,
  status TEXT NOT NULL DEFAULT 'aman'
);

CREATE TABLE IF NOT EXISTS transaksi (
  id TEXT PRIMARY KEY,
  tanggal_waktu TEXT NOT NULL,
  total_tagihan REAL NOT NULL,
  uang_diterima REAL NOT NULL,
  kembalian REAL NOT NULL,
  id_pengguna TEXT NOT NULL,
  FOREIGN KEY (id_pengguna) REFERENCES pengguna(id)
);

CREATE TABLE IF NOT EXISTS detail_transaksi (
  id TEXT PRIMARY KEY,
  id_transaksi TEXT NOT NULL,
  id_produk TEXT NOT NULL,
  jenis_penjualan TEXT NOT NULL,
  qty_atau_berat REAL NOT NULL,
  sub_total REAL NOT NULL,
  FOREIGN KEY (id_transaksi) REFERENCES transaksi(id) ON DELETE CASCADE,
  FOREIGN KEY (id_produk) REFERENCES produk(id)
);

CREATE TABLE IF NOT EXISTS log_stok (
  id TEXT PRIMARY KEY,
  id_produk TEXT NOT NULL,
  jenis_aksi TEXT NOT NULL,
  perubahan_karung INTEGER NOT NULL DEFAULT 0,
  perubahan_kg REAL NOT NULL DEFAULT 0,
  waktu_catat TEXT NOT NULL,
  id_pengguna TEXT,
  FOREIGN KEY (id_produk) REFERENCES produk(id),
  FOREIGN KEY (id_pengguna) REFERENCES pengguna(id)
);

CREATE TABLE IF NOT EXISTS rekap_harian (
  tanggal_rekap TEXT PRIMARY KEY,
  total_omzet REAL NOT NULL DEFAULT 0,
  jumlah_nota INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_detail_transaksi ON detail_transaksi(id_transaksi);
CREATE INDEX IF NOT EXISTS idx_log_stok_produk ON log_stok(id_produk);
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi(tanggal_waktu);
`;
