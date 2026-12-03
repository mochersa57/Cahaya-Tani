import { formatRupiah } from '../data/mock';
import type { Product } from '../types';

interface Props {
  product: Product;
  onClose: () => void;
  onPilihKarung: () => void;
  onPilihEceran: () => void;
}

export default function SheetPilihPenjualan({ product, onClose, onPilihKarung, onPilihEceran }: Props) {
  const canKarung = product.stockGudang > 0;
  const canEceran = (product.stockEceran > 0) && !!product.hargaEceranKg;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ padding: '16px 16px 20px' }}>
        <div className="sheet-handle" style={{ marginTop: -6, marginBottom: 10 }} />
        <div className="app-header" style={{ borderRadius: 18, padding: '14px 16px', marginBottom: 12 }}>
          <div className="app-header-row">
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, lineHeight: '23px' }}>Pilih Jenis Penjualan</div>
              <div style={{ fontSize: 14, color: '#BBF7D0', marginTop: 2 }}>{product.name}</div>
            </div>
            <button className="btn btn-secondary btn-icon" style={{ background: '#fff' }} onClick={onClose} aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.2"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            className="card"
            disabled={!canKarung}
            onClick={onPilihKarung}
            style={{ padding: 16, border: '1px solid #E6ECE7', textAlign: 'left', opacity: canKarung ? 1 : 0.5 }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Jual per Karung</div>
            <div style={{ fontSize: 14, color: '#64748B', marginTop: 4 }}>
              {formatRupiah(product.price)} / karung · Stok {product.stockGudang} karung
            </div>
          </button>

          <button
            className="card"
            disabled={!canEceran}
            onClick={onPilihEceran}
            style={{ padding: 16, border: '1px solid #E6ECE7', textAlign: 'left', opacity: canEceran ? 1 : 0.5 }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Jual Eceran (kg)</div>
            <div style={{ fontSize: 14, color: '#64748B', marginTop: 4 }}>
              {formatRupiah(product.hargaEceranKg ?? 0)} / kg · Stok {product.stockEceran} kg eceran
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
