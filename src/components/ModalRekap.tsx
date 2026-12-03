import { formatRupiah } from '../data/mock';
import type { Receipt } from '../types';

interface Props {
  receipts: Receipt[];
  onClose: () => void;
}

export default function ModalRekap({ receipts, onClose }: Props) {
  const omzet = receipts.reduce((s, r) => s + r.total, 0);
  const count = receipts.length;
  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ padding: '16px 16px 20px', maxHeight: '94%' }}>
        <div className="sheet-handle" style={{ marginTop: -6, marginBottom: 10 }} />
        <div className="app-header" style={{ borderRadius: 18, padding: '16px', marginBottom: 12 }}>
          <div className="app-header-row">
            <div>
              <div style={{ fontSize: 19, fontWeight: 700, lineHeight: '24px' }}>Rekap Penjualan Hari Ini</div>
              <div style={{ fontSize: 15, color: '#BBF7D0', marginTop: 2 }}>{tanggal}</div>
            </div>
            <button className="btn btn-secondary btn-sm" style={{ background: '#fff', color: '#14532D' }} onClick={onClose}>Tutup</button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ background: '#DCFCE7', border: '1px solid #E6ECE7', borderRadius: 18, padding: 12, boxShadow: '0 2px 12px rgba(15,42,23,0.06)' }}>
            <div style={{ fontSize: 15, color: '#64748B' }}>Total Uang Masuk</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#15803D', marginTop: 6, lineHeight: '25px' }}>{formatRupiah(omzet)}</div>
          </div>
          <div className="card" style={{ padding: 12, border: '1px solid #E6ECE7' }}>
            <div style={{ fontSize: 15, color: '#64748B' }}>Transaksi Selesai</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#111827', marginTop: 6, lineHeight: '25px' }}>{count} Nota</div>
          </div>
        </div>

        <div style={{ marginTop: 12, fontSize: 18, fontWeight: 700, color: '#111827' }}>Riwayat Transaksi Terbaru</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          {receipts.length === 0 && (
            <div className="card" style={{ padding: 16, border: '1px solid #E6ECE7', color: '#64748B', fontSize: 14 }}>
              Belum ada transaksi hari ini.
            </div>
          )}
          {receipts.map((r) => (
            <div key={r.id} className="card" style={{ padding: 12, border: '1px solid #E6ECE7', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#111827', fontSize: 16, lineHeight: '20px' }}>#{r.id} · Pukul {r.time}</div>
                <div style={{ fontSize: 15, color: '#64748B', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.items.map((i) => `${i.name}${i.qty > 1 ? ` ${i.qty} ${i.unit}` : ''}`).join(', ')}
                </div>
              </div>
              <div style={{ fontWeight: 700, color: '#15803D', fontSize: 16, whiteSpace: 'nowrap' }}>{formatRupiah(r.total)}</div>
            </div>
          ))}
        </div>

        <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: 16, height: 56, fontSize: 18 }} onClick={onClose}>
          SIMPAN LAPORAN TUTUP TOKO
        </button>
      </div>
    </div>
  );
}
