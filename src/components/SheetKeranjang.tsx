import { useMemo, useState } from 'react';
import { formatRupiah } from '../data/mock';
import type { CartItem } from '../types';

interface Props {
  items: CartItem[];
  total: number;
  editingId: string | null;
  onEdit: (id: string | null) => void;
  onCancelEdit: () => void;
  onClose: () => void;
  onQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onCheckout: (paid: number, change: number) => void;
}

export default function SheetKeranjang({ items, total, editingId, onEdit, onCancelEdit, onClose, onQty, onRemove, onCheckout }: Props) {
  const [paid, setPaid] = useState<string>('');
  const paidNum = Number(paid || 0);
  const change = useMemo(() => Math.max(0, paidNum - total), [paidNum, total]);
  const canPay = items.length > 0 && paidNum >= total && total > 0;

  const quickCash = [total, 50000, 100000, 200000].filter((v, i, a) => v > 0 && a.indexOf(v) === i).slice(0, 4);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ padding: '16px 16px 20px', maxHeight: '94%' }}>
        <div className="sheet-handle" style={{ marginTop: -6, marginBottom: 10 }} />
        <div className="app-header" style={{ borderRadius: 18, padding: '14px 16px', marginBottom: 12 }}>
          <div className="app-header-row">
            <div style={{ fontSize: 18, fontWeight: 700, lineHeight: '23px' }}>Rincian Belanja &amp; Pembayaran</div>
            <button className="btn btn-secondary btn-icon" style={{ background: '#fff' }} onClick={onClose} aria-label="Tutup">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.2"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.length === 0 && <div style={{ color: '#64748B', fontSize: 14, padding: '12px 0' }}>Keranjang masih kosong.</div>}
          {items.map((item) => {
            const isEdit = editingId === item.id;
            return (
              <div key={item.id} className="card" style={{ padding: 14, border: '1px solid #E6ECE7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, color: '#111827' }}>{item.name}</div>
                    <div style={{ fontSize: 16, color: '#111827', marginTop: 2 }}>{formatRupiah(item.price)}</div>
                  </div>
                  <div style={{ fontWeight: 700, color: '#15803D', whiteSpace: 'nowrap' }}>{formatRupiah(item.price * item.qty)}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8 }}>
                  {isEdit ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => onCancelEdit()}>Batalkan</button>
                      <button className="btn btn-danger-soft btn-sm" onClick={() => onRemove(item.id)}>Hapus</button>
                    </div>
                  ) : (
                    <button className="btn btn-secondary btn-sm" onClick={() => onEdit(item.id)}>Ubah / Hapus</button>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button className="btn btn-secondary btn-icon" style={{ width: 36, height: 36 }} onClick={() => onQty(item.id, -1)}>-</button>
                    <div style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}>{item.qty}</div>
                    <button className="btn btn-primary btn-icon" style={{ width: 36, height: 36 }} onClick={() => onQty(item.id, 1)}>+</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <hr className="divider" style={{ margin: '16px 0' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>Pembayaran</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {quickCash.map((v) => (
              <button
                key={v}
                className={`btn btn-sm ${paidNum === v ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPaid(String(v))}
              >
                {v === total ? 'Uang Pas' : formatRupiah(v)}
              </button>
            ))}
          </div>
          <div className="input-wrap">
            <span style={{ color: '#64748B', fontWeight: 600 }}>Rp</span>
            <input type="number" placeholder="Nominal uang diterima" value={paid} onChange={(e) => setPaid(e.target.value)} />
          </div>

          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, border: '1px solid #E6ECE7' }}>
            <Row label="Total Belanja" value={formatRupiah(total)} bold />
            <Row label="Uang Diterima" value={formatRupiah(paidNum)} />
            <Row label="Kembalian" value={formatRupiah(change)} green />
          </div>

          <button className="btn btn-primary btn-block btn-lg" style={{ height: 56, fontSize: 18 }} disabled={!canPay} onClick={() => onCheckout(paidNum, change)}>
            Simpan &amp; Cetak Nota
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold, green }: { label: string; value: string; bold?: boolean; green?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
      <span style={{ color: '#64748B', fontWeight: bold ? 700 : 500 }}>{label}</span>
      <span style={{ fontWeight: 800, color: green ? '#15803D' : '#0F172A' }}>{value}</span>
    </div>
  );
}
