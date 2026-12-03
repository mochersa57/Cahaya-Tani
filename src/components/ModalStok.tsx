import { useMemo, useState } from 'react';
import { formatRupiah } from '../data/mock';
import type { Product } from '../types';

interface Props {
  products: Product[];
  onClose: () => void;
  onUpdate: (productId: string, patch: Partial<Product>) => void;
}

export default function ModalStok({ products, onClose, onUpdate }: Props) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => !s || p.name.toLowerCase().includes(s));
  }, [products, q]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ padding: '0 16px 20px', maxHeight: '94%' }}>
        <div className="sheet-handle" />
        <div className="app-header" style={{ margin: '12px 0 0', borderRadius: 18, padding: '14px 16px' }}>
          <div className="app-header-row">
            <div style={{ fontSize: 19, fontWeight: 700 }}>Stok Gudang &amp; Eceran</div>
            <button className="btn btn-secondary btn-sm" style={{ background: '#fff', color: '#14532D' }} onClick={onClose}>Tutup</button>
          </div>
        </div>

        <div className="search-bar" style={{ margin: '12px 0' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input placeholder="Cari nama barang..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((p) => {
            const hasKarung = p.unit === 'karung' || (p.eceranPerKarung ?? 0) > 0;
            const low = p.status === 'menipis';
            return (
              <div key={p.id} className="card" style={{ padding: 16, border: low ? '1.5px solid #F0BA38' : '1px solid #E6ECE7' }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#0F172A' }}>{p.name}</div>
                <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>{formatRupiah(p.price)} / {p.unit}</div>

                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 15 }}>
                  {hasKarung ? (
                    <>
                      <div style={{ color: '#111827' }}>
                        Gudang: <strong>{p.stockGudang}</strong> Karung {p.eceranPerKarung ? `(${p.eceranPerKarung} kg)` : ''}
                      </div>
                      <div style={{ color: low ? '#92400E' : '#166534', fontWeight: 700 }}>
                        {low ? '• ' : ''}Eceran: {p.stockEceran} kg {p.status === 'menipis' ? '(Menipis!)' : p.status === 'habis' ? '(Habis!)' : '(Aman)'}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: '#111827', fontWeight: 500 }}>Stok Tersedia: {p.stockGudang} {p.unit}</div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                  {hasKarung ? (
                    <>
                      <button
                        className="btn btn-primary btn-md"
                        style={{ flex: 1, minWidth: 150 }}
                        disabled={p.stockGudang <= 0}
                        onClick={() => onUpdate(p.id, {
                          stockGudang: Math.max(0, p.stockGudang - 1),
                          stockEceran: p.stockEceran + (p.eceranPerKarung ?? 0),
                          status: p.stockGudang - 1 <= 0 && p.stockEceran + (p.eceranPerKarung ?? 0) <= 0 ? 'habis' : 'aman',
                        })}
                      >
                        + Buka 1 Karung{p.eceranPerKarung ? ` (${p.eceranPerKarung} kg)` : ''}
                      </button>
                      <button
                        className="btn btn-secondary btn-md"
                        style={{ flex: 1, minWidth: 120 }}
                        onClick={() => onUpdate(p.id, {
                          stockEceran: 0,
                          status: p.stockGudang <= 0 ? 'habis' : 'aman',
                        })}
                      >
                        Nol-kan Sisa
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn btn-primary btn-md btn-block"
                      onClick={() => onUpdate(p.id, {
                        stockGudang: p.stockGudang + 1,
                        status: 'aman',
                      })}
                    >
                      + Tambah Stok Masuk
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
