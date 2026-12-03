import { useState } from 'react';

interface Props {
  onLogin: (username: string, pin: string) => Promise<string | null>;
}

export default function LoginScreen({ onLogin }: Props) {
  const [username, setUsername] = useState('bambang');
  const [pin, setPin] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (u: string, p: string) => {
    setError('');
    setLoading(true);
    try {
      const err = await onLogin(u, p);
      if (err) setError(err);
    } catch {
      setError('Gagal mengakses database. Coba refresh halaman.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '40px 16px 28px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: '100%' }}>
      <div
        style={{
          background: 'linear-gradient(180deg, #1A8A44 0%, #14532D 100%)',
          borderRadius: 22,
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          boxShadow: '0 4px 14px rgba(5,46,22,0.35)',
          color: '#fff',
        }}
      >
        <div style={{ width: 64, height: 64, borderRadius: 18, background: '#fff', display: 'grid', placeItems: 'center' }}>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1B5E20" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 19 2 20 2c1 2 0 5.5-4.2 9.2A7 7 0 0 1 11 20Z" />
            <path d="M11 20v-5" />
            <path d="M8 17c2 0 3-1 3-3" />
          </svg>
        </div>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, lineHeight: '35px' }}>Kios Cahaya Tani</h1>
        <p style={{ margin: 0, fontSize: 16, color: '#DCFCE7', fontWeight: 400 }}>Sistem Kasir &amp; Stok Toko Pertanian</p>
      </div>

      <div style={{ padding: '16px 0 0' }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#0F172A' }}>Masuk ke Akun</h2>
      </div>

      <div className="field">
        <label>Username</label>
        <div className="input-wrap">
          <span className="input-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
          </span>
          <input placeholder="Masukkan username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label>PIN / Kata Sandi</label>
        <div className="input-wrap">
          <span className="input-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 1 1 8 0v3"/></svg>
          </span>
          <input
            type="password"
            placeholder="Masukkan PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(username, pin); }}
          />
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, color: '#0F172A', fontWeight: 400 }}>
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#15803D' }} />
        Tetap masuk di perangkat ini
      </label>

      {error && (
        <div style={{ background: '#FEE2E2', color: '#B91C1C', borderRadius: 12, padding: '10px 12px', fontSize: 14, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <button
        className="btn btn-primary btn-block"
        style={{ height: 50, fontSize: 20, marginTop: 4 }}
        disabled={loading}
        onClick={() => submit(username, pin)}
      >
        {loading ? 'Memeriksa...' : 'Masuk ke Kasir'}
      </button>

      <div style={{ fontSize: 12, color: '#64748B' }}>
        Demo: username <strong>kasir</strong> / <strong>pemilik</strong>, PIN <strong>1234</strong>
      </div>

      <div style={{ flex: 1, minHeight: 40 }} />

      <div style={{ fontSize: 16, color: '#4B5563' }}>Khusus uji coba prototype</div>
      <button className="btn btn-secondary btn-block" style={{ height: 45, fontSize: 15, fontWeight: 600 }} disabled={loading} onClick={() => submit('kasir', '1234')}>
        [Simulasi Masuk: Kasir]
      </button>
      <button className="btn btn-secondary btn-block" style={{ height: 45, fontSize: 15, fontWeight: 600 }} disabled={loading} onClick={() => submit('pemilik', '1234')}>
        [Simulasi Masuk: Pemilik/Admin]
      </button>
    </div>
  );
}
