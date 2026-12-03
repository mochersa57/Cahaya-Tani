export type Role = 'kasir' | 'admin';

export type ProductStatus = 'aman' | 'menipis' | 'habis';
export type ProductUnit = 'kg' | 'karung' | 'botol' | 'liter' | 'pcs';

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number; // harga utuh/utama
  hargaEceranKg?: number;
  unit: ProductUnit;
  stockGudang: number; // stok karung/gudang
  stockEceran: number; // stok eceran kg
  status: ProductStatus;
  eceranPerKarung?: number; // isi per karung
  image: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  qty: number;
  unit: ProductUnit;
  price: number;
  note?: string;
}

export interface Receipt {
  id: string;
  time: string;
  cashier: string;
  items: CartItem[];
  total: number;
  paid: number;
  change: number;
}
