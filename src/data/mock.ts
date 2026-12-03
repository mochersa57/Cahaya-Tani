import type { CartItem, Product, Receipt } from '../types';

export const categories = ['Semua', 'Pupuk', 'Benih', 'Pestisida', 'Alat'];

export const products: Product[] = [
  {
    id: 'p1',
    name: 'Pupuk Urea Nitrea 50 kg',
    category: 'Pupuk',
    price: 375000,
    hargaEceranKg: 8500,
    unit: 'karung',
    stockGudang: 12,
    stockEceran: 25,
    status: 'aman',
    eceranPerKarung: 50,
    image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=300&q=80&auto=format&fit=crop',
  },
  {
    id: 'p2',
    name: 'NPK Phonska Plus 25 kg',
    category: 'Pupuk',
    price: 285000,
    hargaEceranKg: 12500,
    unit: 'karung',
    stockGudang: 8,
    stockEceran: 10,
    status: 'aman',
    eceranPerKarung: 25,
    image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=300&q=80&auto=format&fit=crop',
  },
  {
    id: 'p3',
    name: 'Benih Padi Inpari 32',
    category: 'Benih',
    price: 85000,
    unit: 'kg',
    stockGudang: 5,
    stockEceran: 0,
    status: 'menipis',
    image: 'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?w=300&q=80&auto=format&fit=crop',
  },
  {
    id: 'p4',
    name: 'Insektisida Decis 25 EC',
    category: 'Pestisida',
    price: 65000,
    unit: 'botol',
    stockGudang: 0,
    stockEceran: 0,
    status: 'habis',
    image: 'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=300&q=80&auto=format&fit=crop',
  },

  {
    id: 'p6',
    name: 'Fungisida Antracol 70 WP',
    category: 'Pestisida',
    price: 48000,
    unit: 'pcs',
    stockGudang: 15,
    stockEceran: 0,
    status: 'aman',
    image: 'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=300&q=80&auto=format&fit=crop',
  },
];

export const initialCart: CartItem[] = [
  { id: 'c1', productId: 'p1', name: 'Pupuk Urea Nitrea 50 kg', qty: 1, unit: 'karung', price: 375000 },
  { id: 'c2', productId: 'p1', name: 'Pupuk Urea Nitrea 50 kg (Eceran)', qty: 2, unit: 'kg', price: 8500 },
];

export const receipts: Receipt[] = [
  {
    id: 'INV-001',
    time: '08:15',
    cashier: 'Kasir',
    items: [
      { id: 'r1', productId: 'p1', name: 'Pupuk Urea Nitrea 50 kg', qty: 1, unit: 'karung', price: 375000 },
    ],
    total: 375000,
    paid: 400000,
    change: 25000,
  },
  {
    id: 'INV-002',
    time: '09:42',
    cashier: 'Kasir',
    items: [
      { id: 'r2', productId: 'p1', name: 'Pupuk Urea Nitrea 50 kg (Eceran)', qty: 3, unit: 'kg', price: 8500 },
      { id: 'r3', productId: 'p2', name: 'NPK Phonska Plus 25 kg', qty: 1, unit: 'karung', price: 285000 },
    ],
    total: 310500,
    paid: 311000,
    change: 500,
  },
  {
    id: 'INV-003',
    time: '10:28',
    cashier: 'Kasir',
    items: [
      { id: 'r4', productId: 'p6', name: 'Fungisida Antracol 70 WP', qty: 2, unit: 'pcs', price: 48000 },
    ],
    total: 96000,
    paid: 100000,
    change: 4000,
  },
];

export const formatRupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n).replace('Rp', 'Rp ');
