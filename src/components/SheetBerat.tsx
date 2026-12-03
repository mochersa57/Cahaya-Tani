import { useMemo, useState } from 'react';
import { formatRupiah } from '../data/mock';
import type { Product } from '../types';

interface Props {
  product: Product;
  onClose: () => void;
  onAdd: (product: Product, qty: number) => void;
}

const presets = [1, 2, 5, 10];

export default function SheetBerat({ product, onClose, onAdd }: Props) {
  const [qty, setQty] = useState<number>(2);
  const [custom, setCustom] = useState('');

  const activeQty = custom ? Math.max(0, Number(custom)) : qty;
  const subtotal = useMemo(() => activeQty * product.price, [activeQty, product.price]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ padding: '16px 16px 20px' }}>
        <div className="sheet-handle" style={{ marginTop: -6, marginBottom: 10 }} />
        <div className="app-header" style={{ borderRadius: 18, padding: '14px 16px', marginBottom: 12 }}>
          <div className="app-header-row">
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, lineHeight: '23px' }}>{product.name.replace(' 50 kg', '').replace(' 25 kg', '')}</div>
              <div style={{ fontSize: 16, color: '#BBF7D0', marginTop: 2 }}>{formatRupiah(product.price)} / kg</div>
            </div>
            <button className="btn btn-secondary btn-icon" style={{ background: '#fff' }} onClick={onClose} aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.2"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {presets.map((p) => {
            const active = !custom && qty === p;
            return (
              <button
                key={p}
                onClick={() => { setQty(p); setCustom(''); }}
                style={{
                  height: 54, borderRadius: 14, fontWeight: 600, fontSize: 16,
                  background: active ? '#15803D' : '#fff',
                  color: active ? '#fff' : '#111827',
                  border: active ? '1px solid #15803D' : '1.5px solid #CFD9D1',
                  boxShadow: active ? '0 3px 8px rgba(21,128,61,0.35)' : 'none',
                }}
              >
                {p} kg
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 12, fontSize: 16, fontWeight: 600, color: '#111827' }}>Atau ketik berat lain (kg):</div>
        <div className="input-wrap" style={{ marginTop: 8, height: 52 }}>
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="2"
            value={custom || String(qty)}
            onChange={(e) => { setCustom(e.target.value); }}
          />
          <span style={{ color: '#111827', fontSize: 16 }}>kg</span>
        </div>

        <div style={{ marginTop: 12, background: '#DCFCE7', border: '1px solid #E6ECE7', borderRadius: 18, padding: '20px 16px', textAlign: 'center' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#15803D' }}>Subtotal: {formatRupiah(subtotal)}</span>
        </div>

        <button
          className="btn btn-primary btn-block btn-lg"
          style={{ marginTop: 12, height: 56, fontSize: 18 }}
          disabled={activeQty <= 0}
          onClick={() => onAdd(product, activeQty)}
        >
          TAMBAH KE KERANJANG
        </button>
      </div>
    </div>
  );
}
