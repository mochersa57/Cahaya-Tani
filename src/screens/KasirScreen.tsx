import { useMemo, useState } from 'react';
import { categories, formatRupiah } from '../data/mock';
import type { Product, Role } from '../types';

interface Props {
  role: Role;
  userName?: string;
  products: Product[];
  cartCount: number;
  cartTotal: number;
  onLogout: () => void;
  onOpenStok: () => void;
  onOpenRekap: () => void;
  onOpenCart: () => void;
  onAddProduct: (p: Product) => void;
}

const statusLabel: Record<string, string> = { aman: 'Aman', menipis: 'Menipis', habis: 'Habis' };
const statusClass: Record<string, string> = { aman: 'badge-green', menipis: 'badge-yellow', habis: 'badge-red' };

export default function KasirScreen({
  role, userName, products, cartCount, cartTotal, onLogout, onOpenStok, onOpenRekap, onOpenCart, onAddProduct,
}: Props) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('Semua');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = cat === 'Semua' || p.category === cat;
      const matchQ = !q || p.name.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, query, cat]);

  return (
    <div style={{ height: '100vh', maxHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <h1>Cahaya Tani</h1>
            <div className="sub">{role === 'admin' ? `Pemilik: ${userName ?? 'Pak Harry'}` : `Kasir: ${userName ?? 'Bu Sari'}`}</div>
          </div>
          <div className="header-actions">
            {role === 'admin' && (
              <button className="btn btn-ghost btn-sm" onClick={onOpenRekap} title="Rekap">
                <IconChart />
                <span>Rekap</span>
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={onOpenStok} title="Stok">
              <IconBox />
              <span>Stok</span>
            </button>
            <button className="btn btn-ghost btn-icon" onClick={onLogout} title="Keluar" aria-label="Keluar">
              <IconLogout />
            </button>
          </div>
        </div>
      </header>

      <div style={{ padding: '12px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="search-bar">
          <IconSearch />
          <input placeholder="Ketik nama pupuk atau obat..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="chips">
          {categories.map((c) => (
            <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px 120px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map((p) => (
          <article key={p.id} className="card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'stretch' }}>
            <img
              src={p.image}
              alt={p.name}
              style={{ width: 92, height: 92, borderRadius: 14, objectFit: 'cover', background: '#e2e8f0', flexShrink: 0 }}
            />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, lineHeight: '20px', color: '#0F172A' }}>{p.name}</h3>
                <span className={`badge ${statusClass[p.status]}`}>{statusLabel[p.status]}</span>
              </div>
              <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
                {p.unit === 'karung'
                  ? `Stok: ${p.stockGudang} karung · ${p.stockEceran} kg eceran`
                  : `Stok: ${p.stockGudang} ${p.unit}`}
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#15803D' }}>{formatRupiah(p.price)}</div>
                  <div style={{ fontSize: 12, color: '#64748B' }}>/{p.unit}</div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ minWidth: 88 }}
                  disabled={p.status === 'habis'}
                  onClick={() => onAddProduct(p)}
                >
                  {p.status === 'habis' ? 'Habis' : '+ Tambah'}
                </button>
              </div>
            </div>
          </article>
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B', fontSize: 14 }}>Produk tidak ditemukan.</div>
        )}
      </div>

      <div
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: '#fff', borderRadius: '24px 24px 0 0',
          boxShadow: '0 -4px 20px rgba(15,23,42,0.08)',
          padding: '14px 16px 18px',
          display: 'flex', alignItems: 'center', gap: 12,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Total ({cartCount} item)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>{formatRupiah(cartTotal)}</div>
        </div>
        <button className="btn btn-primary btn-lg" style={{ minWidth: 140 }} onClick={onOpenCart}>
          Bayar
          <IconArrow />
        </button>
      </div>
    </div>
  );
}

function IconSearch() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>;
}
function IconBox() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 8l-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>;
}
function IconChart() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19h16M7 16V9m5 7V5m5 11v-7"/></svg>;
}
function IconLogout() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>;
}
function IconArrow() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
}
