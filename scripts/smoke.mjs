import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const profile = './.tmp-smoke-profile';

fs.rmSync(profile, { recursive: true, force: true });

async function fill(page, handle, text) {
  await handle.click();
  await page.keyboard.down('Control');
  await page.keyboard.press('A');
  await page.keyboard.up('Control');
  await page.keyboard.type(text);
}

async function clickText(page, text) {
  const ok = await page.evaluate((t) => {
    const els = [...document.querySelectorAll('button, [role="button"]')];
    const el = els.find((e) => (e.textContent ?? '').trim().includes(t));
    if (!el) return false;
    el.click();
    return true;
  }, text);
  if (!ok) throw new Error(`Tombol tidak ditemukan: ${text}`);
}

function log(ok, msg) {
  console.log(`${ok ? 'OK ' : 'FAIL'} ${msg}`);
  if (!ok) process.exitCode = 1;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  userDataDir: profile,
  args: ['--no-sandbox', '--disable-gpu'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 917 });
  page.on('pageerror', (err) => console.log('PAGEERROR', err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log('CONSOLE ERROR', msg.text());
  });

  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.body.innerText.includes('Masuk ke Akun'), { timeout: 15000 });
  log(true, 'login screen tampil');

  let inputs = await page.$$('input');
  await fill(page, inputs[0], 'kasir');
  await fill(page, inputs[1], '9999');
  await clickText(page, 'Masuk ke Kasir');
  await page.waitForFunction(() => document.body.innerText.includes('Username atau PIN salah'), { timeout: 8000 });
  log(true, 'PIN salah ditolak');

  inputs = await page.$$('input');
  await fill(page, inputs[1], '1234');
  await clickText(page, 'Masuk ke Kasir');
  await page.waitForFunction(() => document.body.innerText.includes('Kasir: Bu Sari'), { timeout: 15000 });
  log(true, 'login kasir valid');

  await page.waitForFunction(() => document.body.innerText.includes('Pupuk Urea Nitrea 50 kg'), { timeout: 10000 });
  log(true, 'produk terbaca dari SQLite');

  await clickText(page, 'Bayar');
  await page.waitForFunction(() => document.body.innerText.includes('Rincian Belanja & Pembayaran'), { timeout: 5000 });
  const nominal = await page.$('input[type=number]');
  await nominal.type('500000');
  await clickText(page, 'Simpan & Cetak Nota');
  await page.waitForFunction(() => !document.body.innerText.includes('Rincian Belanja & Pembayaran'), { timeout: 10000 });
  log(true, 'checkout tersimpan');

  await clickText(page, 'Stok');
  await page.waitForFunction(() => document.body.innerText.includes('Stok Gudang & Eceran'), { timeout: 5000 });
  let stockText = await page.evaluate(() => document.body.innerText);
  let gudang = stockText.match(/Gudang: (\d+) Karung \(50 kg\)/);
  let eceran = stockText.match(/Eceran: (\d+) kg/);
  log(gudang?.[1] === '11', `stok karung berkurang (${gudang?.[1] ?? '?'} karung)`);
  log(eceran?.[1] === '23', `stok eceran berkurang (${eceran?.[1] ?? '?'} kg)`);

  await clickText(page, 'Tutup');
  await page.waitForFunction(() => !document.body.innerText.includes('Stok Gudang & Eceran'), { timeout: 5000 });

  // UC-04 Auto-Unpack: beli eceran lebih dari stok eceran, karung harus terbuka otomatis.
  await page.waitForFunction(() => document.body.innerText.includes('Pupuk Urea Nitrea 50 kg'), { timeout: 15000 });
  await page.waitForFunction(() => {
    const bs = [...document.querySelectorAll('button')];
    return bs.some((b) => (b.textContent ?? '').includes('+ Tambah'));
  }, { timeout: 10000 });
  await clickText(page, '+ Tambah');
  await page.waitForFunction(() => document.body.innerText.includes('Pilih Jenis Penjualan'), { timeout: 10000 });
  await clickText(page, 'Jual Eceran (kg)');
  await new Promise(resolve => setTimeout(resolve, 800));
  const beratInput = await page.waitForSelector('input[type=number]', { timeout: 8000 });
  await beratInput.click({ clickCount: 3 });
  await beratInput.type('40');
  await clickText(page, 'TAMBAH KE KERANJANG');
  await page.waitForFunction(() => document.body.innerText.includes('Konversi otomatis'), { timeout: 8000 });
  log(true, 'toast konversi otomatis muncul');

  await clickText(page, 'Bayar');
  await page.waitForFunction(() => document.body.innerText.includes('Rincian Belanja & Pembayaran'), { timeout: 8000 });
  await new Promise(resolve => setTimeout(resolve, 500));
  const nominal2 = await page.waitForSelector('input[type=number]', { timeout: 8000 });
  await nominal2.type('1000000');
  await clickText(page, 'Simpan & Cetak Nota');
  const afterCheckout = await page.evaluate(() => document.body.innerText);
  console.log('DEBUG AFTER CHECKOUT CLICK:', afterCheckout.substring(0, 300));
  await page.waitForFunction(() => !document.body.innerText.includes('Rincian Belanja & Pembayaran'), { timeout: 10000 });
  log(true, 'checkout auto-unpack tersimpan');

  await clickText(page, 'Stok');
  await page.waitForFunction(() => document.body.innerText.includes('Stok Gudang & Eceran'), { timeout: 5000 });
  stockText = await page.evaluate(() => document.body.innerText);
  gudang = stockText.match(/Gudang: (\d+) Karung \(50 kg\)/);
  eceran = stockText.match(/Eceran: (\d+) kg/);
  const sisaKarung = gudang ? Number(gudang[1]) : -1;
  const sisaEceran = eceran ? Number(eceran[1]) : -1;
  // Sebelum: 11 karung, 23 kg. Beli 40 kg eceran -> buka 1 karung (50 kg) -> stok eceran jadi 73, terpakai 40 -> sisa 33. Karung jadi 10.
  log(sisaKarung === 10, `stok karung setelah auto-unpack = ${sisaKarung} (harapan 10)`);
  log(sisaEceran === 33, `stok eceran setelah auto-unpack = ${sisaEceran} (harapan 33)`);

  await clickText(page, 'Tutup');

  await clickText(page, 'Tutup');
  await page.waitForFunction(() => !document.body.innerText.includes('Stok Gudang & Eceran'), { timeout: 5000 });
  await page.click('button[aria-label="Keluar"]');
  await page.waitForFunction(() => document.body.innerText.includes('Masuk ke Akun'), { timeout: 8000 });

  inputs = await page.$$('input');
  await fill(page, inputs[0], 'pemilik');
  await fill(page, inputs[1], '1234');
  await clickText(page, 'Masuk ke Kasir');
  await page.waitForFunction(() => document.body.innerText.includes('Pemilik: Pak Harry'), { timeout: 15000 });
  log(true, 'login pemilik valid');

  await clickText(page, 'Rekap');
  await page.waitForFunction(() => document.body.innerText.includes('Rekap Penjualan Hari Ini'), { timeout: 5000 });
  const rekapText = await page.evaluate(() => document.body.innerText);
  log(rekapText.includes('INV-'), 'rekap menampilkan transaksi hari ini');
  log(!rekapText.includes('Belum ada transaksi hari ini'), 'rekap tidak kosong');
} catch (err) {
  console.error('SMOKE GAGAL:', err);
  process.exitCode = 1;
} finally {
  await browser.close();
  fs.rmSync(profile, { recursive: true, force: true });
}
