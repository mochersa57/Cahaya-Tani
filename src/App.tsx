import { useEffect, useMemo, useState } from 'react';
import './index.css';
import { initialCart } from './data/mock';
import type { CartItem, Product, ProductStatus, Receipt, Role } from './types';
import LoginScreen from './screens/LoginScreen';
import KasirScreen from './screens/KasirScreen';
import SheetBerat from './components/SheetBerat';
import SheetKeranjang from './components/SheetKeranjang';
import ModalStok from './components/ModalStok';
import ModalRekap from './components/ModalRekap';
import SheetPilihPenjualan from './components/SheetPilihPenjualan';
import { getAllProduk, updateProduk } from './db/produkRepo';
import { getRiwayatHariIni, simpanTransaksi } from './db/transaksiRepo';
import { catatLogStok } from './db/stokRepo';
import { login, type Pengguna } from './db/penggunaRepo';
import { initDB } from './db/client';

export default function App() {
  const [screen, setScreen] = useState<'login' | 'kasir'>('login');
  const [role, setRole] = useState<Role>('kasir');
  const [user, setUser] = useState<Pengguna | null>(null);
  const [cart, setCart] = useState<CartItem[]>(initialCart);
  const [products, setProducts] = useState<Product[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [dbReady, setDbReady] = useState(false);
  const [beratProduct, setBeratProduct] = useState<Product | null>(null);
  const [choiceProduct, setChoiceProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [editCartId, setEditCartId] = useState<string | null>(null);
  const [showStok, setShowStok] = useState(false);
  const [showRekap, setShowRekap] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'success' | 'error' } | null>(null);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((s, i) => s + i.qty * i.price, 0), [cart]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initDB();
        if (!active) return;
        const [prods, history] = await Promise.all([getAllProduk(), getRiwayatHariIni()]);
        if (!active) return;
        setProducts(prods);
        setReceipts(history);
      } catch (err) {
        console.error('Gagal memuat database:', err);
      } finally {
        if (active) setDbReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  const refreshProducts = async () => {
    const prods = await getAllProduk();
    setProducts(prods);
  };

  const refreshReceipts = async () => {
    const history = await getRiwayatHariIni();
    setReceipts(history);
  };

  const handleLogin = async (username: string, pin: string): Promise<string | null> => {
    const found = await login(username, pin);
    if (!found) return 'Username atau PIN salah. Coba lagi.';
    setUser(found);
    setRole(found.role);
    setScreen('kasir');
    return null;
  };

  const handleLogout = () => {
    setScreen('login');
    setUser(null);
    setShowCart(false);
    setShowStok(false);
    setShowRekap(false);
    setBeratProduct(null);
    setChoiceProduct(null);
  };

  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((p) => p.productId === item.productId && p.unit === item.unit && p.note === item.note);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + item.qty };
        return copy;
      }
      return [...prev, item];
    });
    setBeratProduct(null);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i))
        .filter((i) => i.qty > 0),
    );
  };

  const removeCartItem = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
    setEditCartId(null);
  };

  const hitungStatusProduk = (stokKarung: number, stokEceran: number, isKarung: boolean): ProductStatus => {
    if (stokKarung <= 0 && stokEceran <= 0) return 'habis';
    if (stokKarung <= 2 || (isKarung && stokEceran <= 5)) return 'menipis';
    return 'aman';
  };

  const updateStock = async (productId: string, patch: Partial<Product>) => {
    const before = products.find((p) => p.id === productId);
    await updateProduk(productId, patch);
    await refreshProducts();
    if (before) {
      let aksi = 'Penyesuaian_Stok';
      if (patch.stockGudang !== undefined && patch.stockGudang < before.stockGudang) aksi = 'Buka_Karung';
      else if (patch.stockEceran === 0 && before.stockEceran > 0) aksi = 'Reset_Susut';
      else if (patch.stockGudang !== undefined && patch.stockGudang > before.stockGudang) aksi = 'Tambah_Stok';
      await catatLogStok({
        idProduk: productId,
        jenisAksi: aksi,
        perubahanKarung: (patch.stockGudang ?? before.stockGudang) - before.stockGudang,
        perubahanKg: (patch.stockEceran ?? before.stockEceran) - before.stockEceran,
      });
    }
  };

  const addEceranToCart = async (p: Product, qty: number) => {
    if (p.status === 'habis') {
      setToast({ msg: 'Stok habis.', type: 'error' });
      return;
    }

    const isKarung = p.unit === 'karung' || p.eceranPerKarung != null;

    if (isKarung) {
      const availEceran = p.stockEceran;
      if (qty > availEceran && p.stockGudang > 0 && p.eceranPerKarung) {
        const needed = qty - availEceran;
        const neededKarung = Math.ceil(needed / p.eceranPerKarung);
        const canOpen = Math.min(neededKarung, p.stockGudang);

        const newGudang = p.stockGudang - canOpen;
        const newEceran = p.stockEceran + canOpen * p.eceranPerKarung;

        await updateProduk(p.id, {
          stockGudang: newGudang,
          stockEceran: newEceran,
          status: hitungStatusProduk(newGudang, newEceran, true),
        });
        await catatLogStok({
          idProduk: p.id,
          jenisAksi: 'Konversi_Otomatis',
          perubahanKarung: -canOpen,
          perubahanKg: canOpen * p.eceranPerKarung,
        });
        await refreshProducts();

        setToast({
          msg: `Konversi otomatis: ${canOpen} karung dibuka (${canOpen * p.eceranPerKarung} kg).`,
          type: 'info',
        });
      }
    } else {
      if (qty > p.stockGudang) {
        setToast({ msg: 'Stok tidak mencukupi.', type: 'error' });
        return;
      }
    }

    const current = products.find((x) => x.id === p.id);
    if (!current) return;
    if (current.stockEceran < qty && isKarung) {
      setToast({ msg: 'Stok eceran masih tidak mencukupi.', type: 'error' });
      return;
    }
    if (!isKarung && current.stockGudang < qty) {
      setToast({ msg: 'Stok tidak mencukupi.', type: 'error' });
      return;
    }

    addToCart({
      id: `c-${Date.now()}-${p.id}`,
      productId: p.id,
      name: p.name,
      qty: qty,
      unit: 'kg',
      price: p.hargaEceranKg ?? p.price,
      note: 'Eceran',
    });
    setBeratProduct(null);
    setToast({ msg: 'Ditambahkan ke keranjang.', type: 'success' });
  };

  const handleCheckout = async (paid: number, change: number) => {
    if (cart.length === 0) return;
    const now = new Date();
    const id = `INV-${now.getTime()}`;
    const pad = (n: number) => String(n).padStart(2, '0');
    const waktu = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    try {
      await simpanTransaksi({
        id,
        waktu,
        items: cart,
        total: cartTotal,
        paid,
        change,
        idPengguna: user?.id,
      });
      await refreshReceipts();
      await refreshProducts();
      setToast({ msg: 'Transaksi tersimpan.', type: 'success' });
    } catch (err) {
      console.error('Gagal menyimpan transaksi:', err);
      window.alert('Gagal menyimpan transaksi. Silakan coba lagi.');
      return;
    }
    setCart([]);
    setShowCart(false);
    setEditCartId(null);
  };

  if (!dbReady && screen === 'kasir') {
    return (
      <div className="app-shell">
        <div className="phone-frame" style={{ display: 'grid', placeItems: 'center' }}>
          <div style={{ textAlign: 'center', color: '#64748B' }}>
            <div style={{ width: 40, height: 40, border: '4px solid #DCFCE7', borderTopColor: '#15803D', borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }} />
            <div style={{ fontSize: 14 }}>Menyiapkan database...</div>
          </div>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="phone-frame">
        {screen === 'login' ? (
          <LoginScreen onLogin={handleLogin} />
        ) : (
          <KasirScreen
            role={role}
            userName={user?.nama}
            products={products}
            cartCount={cartCount}
            cartTotal={cartTotal}
            onLogout={handleLogout}
            onOpenStok={() => setShowStok(true)}
            onOpenRekap={() => setShowRekap(true)}
            onOpenCart={() => setShowCart(true)}
            onAddProduct={(p) => {
              if (p.status === 'habis') return;
              if (p.unit === 'karung') {
                const canKarung = p.stockGudang > 0;
                const canEceran = p.stockEceran > 0 && !!p.hargaEceranKg;
                if (canKarung && canEceran) {
                  setChoiceProduct(p);
                  return;
                }
                if (canEceran) {
                  setBeratProduct({ ...p, price: p.hargaEceranKg!, unit: 'kg', name: p.name });
                  return;
                }
                if (canKarung) {
                  addToCart({ id: `c-${Date.now()}-${p.id}`, productId: p.id, name: p.name, qty: 1, unit: 'karung', price: p.price });
                }
                return;
              }
              if (p.unit === 'kg' || p.unit === 'liter') {
                setBeratProduct(p);
                return;
              }
              addToCart({ id: `c-${Date.now()}-${p.id}`, productId: p.id, name: p.name, qty: 1, unit: p.unit, price: p.price });
            }}
          />
        )}

        {choiceProduct && (
          <SheetPilihPenjualan
            product={choiceProduct}
            onClose={() => setChoiceProduct(null)}
            onPilihKarung={() => {
              addToCart({ id: `c-${Date.now()}-${choiceProduct.id}`, productId: choiceProduct.id, name: choiceProduct.name, qty: 1, unit: 'karung', price: choiceProduct.price });
              setChoiceProduct(null);
            }}
            onPilihEceran={() => {
              setBeratProduct({ ...choiceProduct, price: choiceProduct.hargaEceranKg ?? choiceProduct.price, unit: 'kg', name: choiceProduct.name });
              setChoiceProduct(null);
            }}
          />
        )}

        {beratProduct && (
          <SheetBerat
            product={beratProduct}
            onClose={() => setBeratProduct(null)}
            onAdd={addEceranToCart}
          />
        )}

        {showCart && (
          <SheetKeranjang
            items={cart}
            total={cartTotal}
            editingId={editCartId}
            onEdit={setEditCartId}
            onCancelEdit={() => setEditCartId(null)}
            onClose={() => { setShowCart(false); setEditCartId(null); }}
            onQty={updateCartQty}
            onRemove={removeCartItem}
            onCheckout={handleCheckout}
          />
        )}

        {showStok && (
          <ModalStok
            products={products}
            onClose={() => setShowStok(false)}
            onUpdate={updateStock}
          />
        )}

        {showRekap && role === 'admin' && (
          <ModalRekap receipts={receipts} onClose={() => setShowRekap(false)} />
        )}

        {toast && (
          <div
            style={{
              position: 'absolute',
              top: 110,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 60,
              padding: '10px 16px',
              borderRadius: 12,
              background: toast.type === 'error' ? '#FEE2E2' : toast.type === 'success' ? '#DCFCE7' : '#BFDBFE',
              color: toast.type === 'error' ? '#991B1B' : toast.type === 'success' ? '#166534' : '#1E40AF',
              fontSize: 14,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
          >
            {toast.msg}
          </div>
        )}
      </div>
    </div>
  );
}
