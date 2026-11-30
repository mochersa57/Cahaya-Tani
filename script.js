(function () {
  'use strict';

  /* ============ Helper ============ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmtRp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
  const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString('id-ID');
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  const ECER_LOW = 5, UNIT_LOW = 5, SACK_LOW = 3;
  const KEY = 'cahayatani_state_v1';
  const SESS = 'cahayatani_session_v1';
  const REPORTS = 'cahayatani_reports_v1';
  const CATS = ['nonsubsidi', 'eceran', 'obat', 'sarana'];

  const USERS = {
    bambang: { pin: '1234', role: 'kasir', label: 'Kasir', name: 'Pak Bambang' },
    harry: { pin: '1234', role: 'pemilik', label: 'Pemilik', name: 'Pak Harry' }
  };

  /* ============ Data master ============ */
  const SACKS = [
    { id: 'urea', name: 'Pupuk Urea Non-Subsidi', label: 'Pupuk Urea Non-Subsidi (50 kg)', short: 'Urea Non-Subsidi',
      ecerName: 'Pupuk Urea Eceran', ecerShort: 'Urea Eceran', sackKg: 50, price: 380000, ecerPrice: 8500 },
    { id: 'npk', name: 'Pupuk NPK Phonska Plus', label: 'Pupuk NPK Phonska Plus (25 kg)', short: 'NPK Phonska Plus',
      ecerName: 'Pupuk NPK Eceran', ecerShort: 'NPK Eceran', sackKg: 25, price: 245000, ecerPrice: 10000 }
  ];
  const UNITS = [
    { id: 'roundup', cat: 'obat', name: 'Herbisida Roundup 1 Liter', cartName: 'Herbisida Roundup 1L', short: 'Roundup 1L',
      price: 88000, unit: 'botol', unitCap: 'Botol', icon: '🧴', tone: 'blue' },
    { id: 'decis', cat: 'obat', name: 'Insektisida Decis 25 EC (100 ml)', cartName: 'Insektisida Decis 25 EC', short: 'Decis 25 EC',
      price: 32000, unit: 'botol', unitCap: 'Botol', icon: '🐞', tone: 'lime' },
    { id: 'sprayer', cat: 'sarana', name: 'Sprayer Gendong 16 Liter', cartName: 'Sprayer Gendong 16L', short: 'Sprayer 16L',
      price: 325000, unit: 'unit', unitCap: 'Unit', icon: '🧰', tone: 'gray' },
    { id: 'sarung', cat: 'sarana', name: 'Sarung Tangan Tani', cartName: 'Sarung Tangan Tani', short: 'Sarung Tangan',
      price: 15000, unit: 'pasang', unitCap: 'Pasang', icon: '🧤', tone: 'gray' }
  ];

  const ITEMS = [];
  SACKS.forEach(s => ITEMS.push({
    key: s.id + ':sack', kind: 'sack', cat: 'nonsubsidi', sid: s.id, sack: s,
    name: s.label, cartName: s.name, short: s.short, price: s.price,
    unit: 'karung', unitCap: 'Karung', icon: '🌿', tone: 'green'
  }));
  SACKS.forEach(s => ITEMS.push({
    key: s.id + ':ecer', kind: 'ecer', cat: 'eceran', sid: s.id, sack: s,
    name: s.ecerName + ' (Kiloan)', cartName: s.ecerName, short: s.ecerShort, price: s.ecerPrice,
    unit: 'kg', unitCap: 'kg', icon: '⚖️', tone: 'yellow'
  }));
  UNITS.forEach(u => ITEMS.push({
    key: u.id, kind: 'unit', cat: u.cat, sid: u.id,
    name: u.name, cartName: u.cartName, short: u.short, price: u.price,
    unit: u.unit, unitCap: u.unitCap, icon: u.icon, tone: u.tone
  }));
  const CAT = {};
  ITEMS.forEach(i => { CAT[i.key] = i; });

  /* ============ State ============ */
  function defaultState() {
    return {
      sacks: { urea: { stock: 12, ecer: 2 }, npk: { stock: 8, ecer: 18 } },
      units: { roundup: 15, decis: 20, sprayer: 6, sarung: 40 },
      txCount: 27,
      totalIn: 3345000,
      history: [
        { no: '#NOTA-027', time: '11:30', items: 'Urea Non-Subsidi 2 Karung', total: 760000 },
        { no: '#NOTA-026', time: '11:15', items: 'Decis 25 EC (2 Botol)', total: 64000 }
      ]
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.sacks && p.units && Array.isArray(p.history)) return Object.assign(defaultState(), p);
      }
    } catch (e) { /* abaikan */ }
    return defaultState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* abaikan */ } }

  let S = loadState();
  let cart = [];          // [{ key, qty }]
  let cash = 0;
  let role = null;
  let editKey = null;     // baris eceran yang sedang mode Ubah/Hapus

  const stockOf = it => it.kind === 'sack' ? S.sacks[it.sid].stock
    : it.kind === 'ecer' ? S.sacks[it.sid].ecer : S.units[it.sid];
  const getLine = key => cart.find(l => l.key === key);
  const qtyInCart = key => { const l = getLine(key); return l ? l.qty : 0; };
  const lineTotal = l => Math.round(CAT[l.key].price * l.qty);
  const cartTotal = () => cart.reduce((t, l) => t + lineTotal(l), 0);

  /* ============ Toast & Dialog ============ */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  let dlgCb = null;
  function showDialog(o) {
    $('#dlgTitle').textContent = o.title || '';
    $('#dlgMsg').textContent = o.message || '';
    const inp = $('#dlgInput');
    inp.hidden = !o.input;
    if (o.input) {
      inp.value = o.input.value || '';
      inp.placeholder = o.input.placeholder || '';
      inp.inputMode = o.input.mode || 'numeric';
    }
    $('#dlgCancel').hidden = !!o.hideCancel;
    $('#dlgOk').textContent = o.confirmText || 'OK';
    dlgCb = o.onConfirm || null;
    $('#dialog').classList.add('open');
    if (o.input) setTimeout(() => inp.focus(), 60);
  }
  function closeDialog() { $('#dialog').classList.remove('open'); dlgCb = null; }
  $('#dlgCancel').addEventListener('click', closeDialog);
  $('#dlgOk').addEventListener('click', () => {
    const cb = dlgCb;
    if (cb && cb($('#dlgInput').value) === false) return;
    closeDialog();
  });

  /* ============ Login ============ */
  function showScreen(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }
  function login(userKey, keep) {
    const u = USERS[userKey];
    role = u.role;
    $('#who').textContent = u.label + ': ' + u.name;
    $('#btnRecap').hidden = role !== 'pemilik';
    try {
      if (keep) localStorage.setItem(SESS, userKey); else localStorage.removeItem(SESS);
    } catch (e) { /* abaikan */ }
    $('#loginErr').textContent = '';
    showScreen('screen-pos');
    renderProducts();
  }
  function logout() {
    ['cart', 'stock', 'recap'].forEach(closePanel);
    closeEcer();
    cart = []; cash = 0; editKey = null;
    $('#cashInput').value = '';
    $('#search').value = '';
    try { localStorage.removeItem(SESS); } catch (e) { /* abaikan */ }
    $('#username').value = ''; $('#pin').value = ''; $('#keep').checked = false;
    showScreen('screen-login');
  }

  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const k = $('#username').value.trim().toLowerCase();
    const u = USERS[k];
    if (!u || u.pin !== $('#pin').value) {
      $('#loginErr').textContent = 'Username atau PIN salah.';
      return;
    }
    login(k, $('#keep').checked);
  });
  $('#togglePin').addEventListener('click', e => {
    const p = $('#pin');
    const show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    e.currentTarget.classList.toggle('on', show);
  });
  $('#simKasir').addEventListener('click', () => login('bambang', false));
  $('#simOwner').addEventListener('click', () => login('harry', false));
  $('#btnLogout').addEventListener('click', logout);

  /* ============ Panel ============ */
  function openPanel(name) {
    if (name === 'cart') renderCart();
    if (name === 'stock') { $('#stockSearch').value = ''; renderStock(); }
    if (name === 'recap') renderRecap();
    $('#panel-' + name).classList.add('open');
  }
  function closePanel(name) { $('#panel-' + name).classList.remove('open'); }
  $$('[data-close]').forEach(b => b.addEventListener('click', () => closePanel(b.dataset.close)));
  $('#btnStock').addEventListener('click', () => openPanel('stock'));
  $('#btnRecap').addEventListener('click', () => openPanel('recap'));
  $('#btnPay').addEventListener('click', () => {
    if (!cart.length) { toast('Keranjang masih kosong'); return; }
    openPanel('cart');
  });

  /* ============ Katalog produk ============ */
  const list = $('#productList');
  let lockSpy = false;

  function itemView(it) {
    const st = stockOf(it);
    let chip;
    if (it.kind === 'sack') {
      chip = st <= 0 ? ['red', 'Stok habis']
        : st <= SACK_LOW ? ['amber', '⚠️ Stok: ' + st + ' Karung'] : ['green', 'Stok: ' + st + ' Karung'];
    } else if (it.kind === 'ecer') {
      chip = st <= 0 ? ['red', 'Eceran habis (buka karung di menu Stok)']
        : st <= ECER_LOW ? ['amber', '⚠️ Sisa Eceran: ' + fmtNum(st) + ' kg (Menipis!)']
          : ['green', 'Sisa Eceran: ' + fmtNum(st) + ' kg'];
    } else {
      chip = st <= 0 ? ['red', 'Stok habis']
        : st <= UNIT_LOW ? ['amber', '⚠️ Stok: ' + st + ' ' + it.unitCap] : ['green', 'Stok: ' + st + ' ' + it.unitCap];
    }
    const avail = st - qtyInCart(it.key);
    return `
      <article class="card" data-cat="${it.cat}">
        <div class="ico tone-${it.tone}">${it.icon}</div>
        <div class="info">
          <h3>${it.name}</h3>
          <div class="price">${fmtRp(it.price)} / ${it.unit}</div>
          <span class="chip ${chip[0]}">${chip[1]}</span>
        </div>
        <button class="btn-add" data-key="${it.key}" ${avail <= 0 ? 'disabled' : ''}>+ Tambah</button>
      </article>`;
  }

  function renderProducts() {
    const q = $('#search').value.trim().toLowerCase();
    const items = q ? ITEMS.filter(i => (i.name + ' ' + i.short).toLowerCase().includes(q)) : ITEMS;
    list.innerHTML = items.length
      ? items.map(itemView).join('')
      : '<div class="empty">Barang tidak ditemukan.<br>Coba kata kunci lain.</div>';
    updateCartbar();
  }

  function updateCartbar() {
    $('#cartSum').textContent = cart.length + ' Barang • ' + fmtRp(cartTotal());
  }

  function setActiveTab(cat) {
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));
  }

  $('#tabs').addEventListener('click', e => {
    const t = e.target.closest('.tab');
    if (!t) return;
    if ($('#search').value) { $('#search').value = ''; renderProducts(); }
    setActiveTab(t.dataset.cat);
    const el = list.querySelector('[data-cat="' + t.dataset.cat + '"]');
    if (el) {
      lockSpy = true;
      list.scrollTo({ top: el.offsetTop - 6, behavior: 'smooth' });
      setTimeout(() => { lockSpy = false; }, 700);
    }
  });

  list.addEventListener('scroll', () => {
    if (lockSpy || $('#search').value) return;
    let cur = CATS[0];
    const scrollable = list.scrollHeight > list.clientHeight + 4;
    if (scrollable && list.scrollTop > 0 && list.scrollTop + list.clientHeight >= list.scrollHeight - 4) {
      cur = CATS[CATS.length - 1];
    } else {
      CATS.forEach(c => {
        const el = list.querySelector('[data-cat="' + c + '"]');
        if (el && el.offsetTop <= list.scrollTop + 30) cur = c;
      });
    }
    setActiveTab(cur);
  });

  $('#search').addEventListener('input', renderProducts);

  list.addEventListener('click', e => {
    const b = e.target.closest('.btn-add');
    if (!b || b.disabled) return;
    const it = CAT[b.dataset.key];
    if (it.kind === 'ecer') { openEcer(it.key, false); return; }
    if (qtyInCart(it.key) + 1 > stockOf(it)) { toast('Stok ' + it.short + ' tidak cukup'); return; }
    const l = getLine(it.key);
    if (l) l.qty += 1; else cart.push({ key: it.key, qty: 1 });
    renderProducts();
    toast('+1 ' + it.short + ' masuk keranjang');
  });

  /* ============ Sheet pupuk eceran ============ */
  const ecer = { key: null, kg: 1, edit: false };

  function ecerMax() {
    const it = CAT[ecer.key];
    return stockOf(it) - (ecer.edit ? 0 : qtyInCart(ecer.key));
  }

  function openEcer(key, edit) {
    ecer.key = key; ecer.edit = edit;
    const it = CAT[key];
    if (!edit && ecerMax() <= 0) { toast('Stok eceran habis. Buka karung di menu Stok.'); return; }
    ecer.kg = edit ? qtyInCart(key) : Math.min(1, ecerMax());
    $('#ecerName').textContent = it.cartName;
    $('#ecerPrice').textContent = fmtRp(it.price) + ' / kg';
    $('#ecerInput').value = String(ecer.kg).replace('.', ',');
    $('#ecerSubmit').textContent = edit ? 'SIMPAN PERUBAHAN' : 'TAMBAH KE KERANJANG';
    updateEcer();
    $('#ecerBackdrop').classList.add('open');
    $('#ecerSheet').classList.add('open');
  }
  function closeEcer() {
    $('#ecerBackdrop').classList.remove('open');
    $('#ecerSheet').classList.remove('open');
  }

  function updateEcer() {
    const it = CAT[ecer.key];
    const max = ecerMax();
    $$('#ecerQuick button').forEach(b => b.classList.toggle('active', Number(b.dataset.kg) === ecer.kg));
    const box = $('#ecerSub'), btn = $('#ecerSubmit');
    box.classList.remove('err');
    if (!(ecer.kg > 0)) {
      box.textContent = 'Masukkan berat (kg)'; box.classList.add('err'); btn.disabled = true;
    } else if (ecer.kg > max + 1e-9) {
      box.textContent = 'Sisa eceran hanya ' + fmtNum(max) + ' kg'; box.classList.add('err'); btn.disabled = true;
    } else {
      box.textContent = 'Subtotal: ' + fmtRp(it.price * ecer.kg); btn.disabled = false;
    }
  }

  $('#ecerQuick').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    ecer.kg = Number(b.dataset.kg);
    $('#ecerInput').value = String(ecer.kg);
    updateEcer();
  });
  $('#ecerInput').addEventListener('input', e => {
    const v = parseFloat(e.target.value.replace(',', '.'));
    ecer.kg = isNaN(v) ? 0 : v;
    updateEcer();
  });
  $('#ecerClose').addEventListener('click', closeEcer);
  $('#ecerBackdrop').addEventListener('click', closeEcer);
  $('#ecerSubmit').addEventListener('click', () => {
    if ($('#ecerSubmit').disabled) return;
    const l = getLine(ecer.key);
    if (ecer.edit && l) l.qty = ecer.kg;
    else if (l) l.qty = Math.round((l.qty + ecer.kg) * 100) / 100;
    else cart.push({ key: ecer.key, qty: ecer.kg });
    closeEcer();
    editKey = null;
    renderProducts();
    if ($('#panel-cart').classList.contains('open')) renderCart();
    toast(fmtNum(ecer.kg) + ' kg ' + CAT[ecer.key].short + (ecer.edit ? ' diperbarui' : ' ditambahkan'));
  });

  /* ============ Keranjang & pembayaran ============ */
  const TRASH = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

  function lineView(l) {
    const it = CAT[l.key];
    if (it.kind === 'ecer') {
      const ctrl = editKey === l.key
        ? `<button class="pill pill-green" data-act="ecer-edit" data-key="${l.key}">Ubah berat</button>
           <button class="pill pill-red" data-act="del" data-key="${l.key}">Hapus</button>
           <button class="pill pill-line" data-act="cancel" data-key="${l.key}">Batalkan</button>`
        : `<button class="pill pill-red" data-act="toggle" data-key="${l.key}">Ubah / Hapus</button>`;
      return `<div class="line">
        <div><div class="l-name">${it.cartName} (${fmtNum(l.qty)} kg)</div><div class="l-price">${fmtRp(lineTotal(l))}</div></div>
        <div class="l-ctrl col">${ctrl}</div></div>`;
    }
    return `<div class="line">
      <div><div class="l-name">${it.cartName}</div><div class="l-price">${fmtRp(lineTotal(l))}</div></div>
      <div class="l-ctrl">
        <button class="trash" data-act="del" data-key="${l.key}" aria-label="Hapus">${TRASH}</button>
        <div class="stepper">
          <button data-act="dec" data-key="${l.key}" aria-label="Kurangi">−</button>
          <span>${l.qty}</span>
          <button data-act="inc" data-key="${l.key}" aria-label="Tambah">+</button>
        </div>
      </div></div>`;
  }

  function renderCart() {
    $('#cartItems').innerHTML = cart.length
      ? cart.map(lineView).join('')
      : '<div class="empty">Keranjang masih kosong.<br>Pilih barang di halaman kasir.</div>';
    renderPay();
    updateCartbar();
  }

  function presetValues(total) {
    const c = [
      Math.ceil(total / 10000) * 10000,
      Math.ceil(total / 50000) * 50000,
      Math.ceil(total / 100000) * 100000,
      Math.ceil(total / 100000) * 100000 + 100000
    ];
    const out = [];
    c.forEach(v => { if (v > total && !out.includes(v)) out.push(v); });
    return out.slice(0, 2);
  }

  function renderPay() {
    const total = cartTotal();
    const ps = presetValues(total);
    const btns = [{ v: total, label: 'Uang Pas' }].concat(ps.map(v => ({ v, label: fmtRp(v) })));
    $('#presets').innerHTML = btns.map(b =>
      `<button data-val="${b.v}" class="${total > 0 && cash === b.v ? 'active' : ''}" ${total <= 0 ? 'disabled' : ''}>${b.label}</button>`
    ).join('');
    $('#payTotal').textContent = fmtRp(total);
    const diff = cash - total;
    const box = $('#changeBox');
    if (cash > 0 && diff < 0) {
      box.classList.add('short');
      $('#changeLbl').textContent = 'Uang Kurang';
      $('#changeVal').textContent = fmtRp(-diff);
    } else {
      box.classList.remove('short');
      $('#changeLbl').textContent = 'Uang Kembalian';
      $('#changeVal').textContent = fmtRp(cash > 0 ? diff : 0);
    }
    $('#btnFinish').disabled = !(cart.length && cash >= total);
  }

  $('#cartItems').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const key = b.dataset.key, act = b.dataset.act, l = getLine(key);
    if (!l) return;
    if (act === 'inc') {
      if (l.qty + 1 > stockOf(CAT[key])) { toast('Stok tidak cukup'); return; }
      l.qty += 1;
    } else if (act === 'dec') {
      l.qty -= 1;
      if (l.qty <= 0) cart = cart.filter(x => x.key !== key);
    } else if (act === 'del') {
      cart = cart.filter(x => x.key !== key);
      editKey = null;
    } else if (act === 'toggle') {
      editKey = key;
    } else if (act === 'cancel') {
      editKey = null;
    } else if (act === 'ecer-edit') {
      openEcer(key, true);
      return;
    }
    renderCart();
    renderProducts();
    if (!cart.length) closePanel('cart');
  });

  $('#presets').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    cash = Number(b.dataset.val);
    $('#cashInput').value = cash.toLocaleString('id-ID');
    renderPay();
  });

  $('#cashInput').addEventListener('input', e => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    cash = digits ? parseInt(digits, 10) : 0;
    e.target.value = digits ? cash.toLocaleString('id-ID') : '';
    renderPay();
  });

  $('#btnFinish').addEventListener('click', () => {
    const total = cartTotal();
    if (!cart.length || cash < total) return;
    for (const l of cart) {
      if (l.qty > stockOf(CAT[l.key])) { toast('Stok ' + CAT[l.key].short + ' tidak cukup'); return; }
    }
    // kurangi stok
    cart.forEach(l => {
      const it = CAT[l.key];
      if (it.kind === 'sack') S.sacks[it.sid].stock -= l.qty;
      else if (it.kind === 'ecer') S.sacks[it.sid].ecer = Math.round((S.sacks[it.sid].ecer - l.qty) * 100) / 100;
      else S.units[it.sid] -= l.qty;
    });
    // ringkasan nota
    const summary = cart.map(l => {
      const it = CAT[l.key];
      if (it.kind === 'ecer') return it.short + ' ' + fmtNum(l.qty) + ' kg';
      return l.qty > 1 ? it.short + ' ' + l.qty + ' ' + it.unitCap : it.short;
    }).join(', ');
    const d = new Date();
    S.txCount += 1;
    const no = '#NOTA-' + pad(S.txCount, 3);
    S.totalIn += total;
    S.history.unshift({ no, time: pad(d.getHours()) + ':' + pad(d.getMinutes()), items: summary, total });
    S.history = S.history.slice(0, 50);
    save();

    const change = cash - total;
    cart = []; cash = 0; editKey = null;
    $('#cashInput').value = '';
    closePanel('cart');
    renderProducts();
    showDialog({
      title: 'Nota tersimpan ✔',
      message: no + '\nTotal: ' + fmtRp(total) + '\nUang kembalian: ' + fmtRp(change),
      confirmText: 'Transaksi Baru',
      hideCancel: true
    });
  });

  /* ============ Stok ============ */
  function renderStock() {
    const q = $('#stockSearch').value.trim().toLowerCase();
    const ok = name => !q || name.toLowerCase().includes(q);
    let html = '';

    SACKS.forEach(s => {
      if (!ok(s.name)) return;
      const st = S.sacks[s.id];
      const low = st.ecer <= ECER_LOW;
      let status;
      if (st.ecer <= 0) status = '<span class="st-out">Eceran: Habis</span>';
      else if (low) status = `<span class="st-warn">⚠️ Eceran: ${fmtNum(st.ecer)} kg (Menipis!)</span>`;
      else status = `<span class="st-ok">Eceran: ${fmtNum(st.ecer)} kg (Aman)</span>`;
      html += `
        <div class="stock-card ${low ? 'low' : ''}">
          <h3>${s.name}</h3>
          <div class="stock-row"><span>Gudang: ${st.stock} Karung (${s.sackKg} kg)</span>${status}</div>
          <div class="stock-actions">
            <button class="btn-primary" data-act="open" data-id="${s.id}" ${st.stock < 1 ? 'disabled' : ''}>+ Buka 1 Karung (${s.sackKg} kg)</button>
            <button class="btn-outline" data-act="zero" data-id="${s.id}" ${st.ecer <= 0 ? 'disabled' : ''}>Nol-kan Sisa</button>
          </div>
        </div>`;
    });

    UNITS.forEach(u => {
      if (!ok(u.name)) return;
      const n = S.units[u.id];
      html += `
        <div class="stock-card ${n <= UNIT_LOW ? 'low' : ''}">
          <h3>${u.name}</h3>
          <div class="stock-row"><span>Stok Tersedia: ${n} ${u.unitCap}</span>${n <= UNIT_LOW ? '<span class="st-warn">⚠️ Menipis!</span>' : ''}</div>
          <div class="stock-actions single">
            <button class="btn-primary" data-act="add" data-id="${u.id}">+ Tambah Stok Masuk</button>
          </div>
        </div>`;
    });

    $('#stockList').innerHTML = html || '<div class="empty">Barang tidak ditemukan.</div>';
  }

  $('#stockSearch').addEventListener('input', renderStock);

  $('#stockList').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const id = b.dataset.id, act = b.dataset.act;

    if (act === 'open') {
      const s = SACKS.find(x => x.id === id);
      S.sacks[id].stock -= 1;
      S.sacks[id].ecer = Math.round((S.sacks[id].ecer + s.sackKg) * 100) / 100;
      save(); renderStock(); renderProducts();
      toast('1 karung dibuka: eceran +' + s.sackKg + ' kg');
    } else if (act === 'zero') {
      const s = SACKS.find(x => x.id === id);
      showDialog({
        title: 'Nol-kan sisa eceran?',
        message: 'Sisa eceran ' + s.name + ' (' + fmtNum(S.sacks[id].ecer) + ' kg) akan diatur menjadi 0 kg.',
        confirmText: 'Ya, Nol-kan',
        onConfirm: () => {
          S.sacks[id].ecer = 0;
          cart = cart.filter(l => l.key !== id + ':ecer');
          save(); renderStock(); renderProducts();
          if ($('#panel-cart').classList.contains('open')) renderCart();
          toast('Sisa eceran dinolkan');
        }
      });
    } else if (act === 'add') {
      const u = UNITS.find(x => x.id === id);
      showDialog({
        title: 'Tambah stok masuk',
        message: u.name + '\nJumlah yang masuk (' + u.unit + '):',
        input: { value: '1', placeholder: 'Jumlah', mode: 'numeric' },
        confirmText: 'Simpan',
        onConfirm: val => {
          const n = parseInt(val, 10);
          if (!(n > 0) || n > 100000) { toast('Jumlah tidak valid'); return false; }
          S.units[id] += n;
          save(); renderStock(); renderProducts();
          toast('Stok ' + u.short + ' +' + n);
        }
      });
    }
  });

  /* ============ Rekap penjualan ============ */
  function renderRecap() {
    $('#recapDate').textContent = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'
    });
    $('#recapTotal').textContent = fmtRp(S.totalIn);
    $('#recapCount').textContent = S.txCount + ' Nota';
    $('#recapList').innerHTML = S.history.length
      ? S.history.map(h => `
        <div class="tx">
          <div><b>${h.no} • Pukul ${h.time}</b><small>${h.items}</small></div>
          <strong>${fmtRp(h.total)}</strong>
        </div>`).join('')
      : '<div class="empty">Belum ada transaksi.</div>';
  }

  $('#btnCloseStore').addEventListener('click', () => {
    showDialog({
      title: 'Simpan laporan tutup toko?',
      message: 'Total uang masuk ' + fmtRp(S.totalIn) + ' dari ' + S.txCount + ' nota akan disimpan sebagai laporan hari ini.',
      confirmText: 'Simpan Laporan',
      onConfirm: () => {
        try {
          const r = JSON.parse(localStorage.getItem(REPORTS) || '[]');
          r.push({ tanggal: new Date().toISOString(), totalMasuk: S.totalIn, jumlahNota: S.txCount });
          localStorage.setItem(REPORTS, JSON.stringify(r));
        } catch (e) { /* abaikan */ }
        toast('Laporan tutup toko tersimpan');
      }
    });
  });

  /* ============ Init ============ */
  try {
    const k = localStorage.getItem(SESS);
    if (k && USERS[k]) login(k, true);
  } catch (e) { /* abaikan */ }
})();
