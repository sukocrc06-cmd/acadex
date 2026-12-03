/* ==========================================================================
   tests/test-paneli-gorunurluk.js · 02.12.2026 Test Paneli "Bildir": düğme kaybolmasın, her kayıt panele düşsün

   NEDEN VAR (test ekibi):
     - "Kids'te düğme bazen kayboluyor": Kids'e özel z-index:70, Tahta (80), ders penceresi (90), kreş katmanı (80),
       uçuş (300) gibi tam ekran katmanların altında kalıyordu. Acadex'te de pencereler (100000+) düğmeyi örtüyordu.
     - "Telefonda / tablette hiç çıkmıyor": açılış tek denemelikti. Supabase kütüphanesi 1,2 sn'de yüklenmemişse,
       oturum o an okunamadıysa ya da ağ yoksa düğme o açılış boyunca hiç çıkmıyordu. Kids'te kütüphane ya da
       /js/acadex-test.js yavaş ağda yüklenemezse bir daha denenmiyordu.
     - "Giden her kayıt panele düşsün": kayıt gönderilirken sekme kapanırsa kayboluyordu; yanıt yolda kaybolup
       yeniden gönderilince ikinci kopya açılabiliyordu; gidemeyen bir kayıt kuyruğun geri kalanını tıkıyordu.
   Bu dosya şunları korur:
     A. kaynak: düğme katmanı her şeyin üstünde, Kids'te ezilmiyor; özet kartı / sınav salonunda gizlenmiyor
     B. gerçek Chrome (390×844 telefon): geç yüklenen Supabase, tam ekran katman, DOM'dan silinme, sürükleme ve
        ekrana sığdırma, önce-kuyruk gönderim, kayıp yanıtta tek kopya, tıkanmayan kuyruk, ekipte olmayan hesap
     C. gerçek Chrome: bu cihazda doğrulanmış üyeye ağ yokken de düğme çıkar
     D. Kids: kütüphane / düğme dosyası yüklenemezse yeniden denenir; ağ hatası test ekibi bayrağını silmez
   08.12.2026: Bildir penceresi yenilendi (bekleyenler IndexedDB'de, pencere <dialog>). Senaryolar aynı; sayfa gerçek saatle yerel
   sunucudan açılır (sanal saat IndexedDB ile çalışmıyor) ve kuyruk() IndexedDB'nin yansısını verir. 23. saniyede bekleyenler bilerek
   ESKİ localStorage biçimiyle yazılır: 02.12 sürümünün cihazda bıraktığı kayıtlar da gitmeli.
   Supabase TAKLİT (gerçek sunucu yok); Chrome yoksa B/C ATLANDI.
   Çalıştırma:  node tests/test-paneli-gorunurluk.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const ax = read('js/acadex-test.js'), kt = read('kids/assets/kids-test.js');
const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => { try { return fs.statSync(p).isFile(); } catch (e) { return false; } });

/* ---------------- A. kaynak ---------------- */
test('A1 düğme katmanı sayfadaki her katmanın üstünde; pencere düğmenin de üstünde', () => {
  const z = +/var BUTON_Z = (\d+);/.exec(ax)[1];
  assert.ok(z >= 2147482000 && z < 2147483000, 'Kids test girişi (2147483000) yine üstte kalmalı');
  assert.match(ax, /'#axt \.fab\{position:fixed;[^']*z-index:' \+ BUTON_Z \+ ';/);
  assert.match(ax, /'#axt \.box\{position:fixed;[^']*z-index:' \+ \(BUTON_Z \+ 11\)/);
  assert.match(ax, /if \(b\.showModal\) b\.showModal\(\);/, 'pencere üst katmanda (açık başka <dialog> varsa onun da üstünde)');
  /* Acadex ve Kids'teki bütün sabit katmanlar düğmenin altında */
  const css = ['css/style.css', 'css/acadex-ink.css'].concat(fs.readdirSync(path.join(ROOT, 'kids/assets')).filter((f) => /\.(css|js)$/.test(f) && f !== 'kids-test.js').map((f) => 'kids/assets/' + f));
  for (const f of css) for (const m of read(f).matchAll(/z-index:\s*(\d+)/g)) assert.ok(+m[1] < z, f + ' z-index ' + m[1]);
});

test('A2 Kids düğmeyi kendi katmanıyla ezmiyor (eski z-index:70 Tahta/ders penceresi/uçuşun altında kalıyordu)', () => {
  const kural = /st\.textContent = '(#axt \.fab\{[^']*)';/.exec(kt)[1];
  assert.doesNotMatch(kural, /z-index/);
  assert.match(kural, /left:max\(12px,env\(safe-area-inset-left,0px\)\)!important/, 'yer yine sol alt');
  for (const [f, sec, zz] of [['kids/assets/kids-tahta.css', '.kh{', 80], ['kids/assets/kids-tahta.css', '.ky-ort{', 90], ['kids/assets/kids-ucus.css', '.ku{', 300], ['kids/assets/kids-kres.css', '.kr-katman{', 80]]) {
    assert.ok(read(f).includes(sec) && new RegExp(sec.replace(/[.{]/g, '\\$&') + '[^}]*z-index:' + zz).test(read(f)), f + ' ' + sec + ' (örten katman)');
  }
  const html = read('kids/index.html');
  assert.ok(html.includes(kt.trim().slice(0, 1500)), 'kids/index.html eski: node kids/assets/birlestir.js');
  assert.match(read('kids/sw.js'), /const SURUM = 'acadex-kids-2026-12-0[2-9]/, 'önbellek sürümü yenilendi');
});

test('A3 özet kartı / sınav salonunda gizlenmez, küçülür', () => {
  assert.doesNotMatch(ax, /body\.axr-open #axt \.fab,body\.axs-hall-on #axt \.fab\{display:none\}/);
  assert.match(ax, /'body\.axr-open #axt \.fab,body\.axs-hall-on #axt \.fab\{right:4px;bottom:46vh\}'/, 'alt çubuğun üstünde değil, kenar ortasında; düğme her yerde küçük');
});

test('A4 açılış tek deneme değil: kütüphane/oturum/ağ yoksa yeniden; yalnız kesin "ekipte değil" durdurur', () => {
  assert.match(ax, /var c = sb\(\); if \(!c\) return yeniden\(\);/);
  assert.match(ax, /var s1 = await oturum\(c\), u = s1 && s1\.user; if \(!u\) return yeniden\(\);/);
  assert.match(ax, /if \(r\.error\) return yeniden\(\);/);
  assert.match(ax, /if \(!r\.data\) \{ yok = email; lsKoy\(LS_EKIP, null\); kaldir\(\); return; \}/);
  assert.match(ax, /c\.auth\.onAuthStateChange\(/);
});

/* ---------------- B/C. gerçek Chrome ---------------- */
const TAKLIT = `
window.SONUC = {}; window.FAKE = { uye: true, uyeHata: false, insertKip: 'normal', satirlar: [], authCb: null, email: 't@x.com', bekleyen: [] };
function sorgu(t) {
  var q = { t: t, op: 'select', f: {}, row: null };
  var api = {
    select: function () { return api; }, order: function () { return api; },
    eq: function (k, v) { q.f[k] = v; return api; },
    insert: function (r) { q.op = 'insert'; q.row = JSON.parse(JSON.stringify(r)); return api; },
    single: function () { return api; }, maybeSingle: function () { return api; },
    then: function (ok, no) { return cevap(q).then(ok, no); }
  };
  return api;
}
function ag() { var e = new TypeError('Failed to fetch'); return Promise.reject(e); }
function cevap(q) {
  var F = window.FAKE;
  if (q.t === 'tp_members') {
    if (F.uyeHata) return ag();
    if (q.f.email) return Promise.resolve({ data: F.uye && q.f.email === F.email ? { email: F.email, name: 'Test', color: '#E06AA0' } : null, error: null });
    return Promise.resolve({ data: F.uye ? [{ email: F.email, name: 'Test', color: '#E06AA0' }, { email: 's@x.com', name: 'Şevval', color: '#1E8A55' }] : [], error: null });
  }
  if (q.t === 'tp_items' && q.op === 'select') { var b = F.satirlar.filter(function (x) { return x.id === q.f.id; })[0]; return Promise.resolve({ data: b ? { no: b.no, title: b.title } : null, error: null }); }
  if (q.t === 'tp_items' && q.op === 'insert') {
    var r = q.row; F.denenen = (F.denenen || 0) + 1;
    if (F.insertKip === 'ag') return ag();
    if (F.insertKip === 'asili') return new Promise(function () {});
    if (r.title === 'bozuk kayıt') return Promise.resolve({ data: null, error: { code: '23514', message: 'new row violates check constraint "tp_items_title_check"' } });
    if (F.satirlar.some(function (x) { return x.id === r.id; })) return Promise.resolve({ data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "tp_items_pkey"' } });
    var yeni = { id: r.id, no: F.satirlar.length + 1, title: r.title }; F.satirlar.push(yeni);
    if (F.insertKip === 'kayip') return ag();   /* sunucu yazdı, yanıt yolda kayboldu */
    return Promise.resolve({ data: { no: yeni.no, title: yeni.title }, error: null });
  }
  return Promise.resolve({ data: null, error: null });
}
window.TAKLIT_ISTEMCI = {
  auth: {
    getSession: function () { return Promise.resolve({ data: { session: { user: { id: 'u1', email: window.FAKE.email }, expires_at: Date.now() / 1000 + 3600 } } }); },
    refreshSession: function () { return Promise.resolve({ data: { session: null } }); },
    onAuthStateChange: function (cb) { window.FAKE.authCb = cb; return { data: { subscription: { unsubscribe: function () {} } } }; }
  },
  from: sorgu,
  storage: { from: function () { return { upload: function () { return Promise.resolve({ error: null }); }, remove: function () { return Promise.resolve({}); } }; } }
};
/* IndexedDB'deki bekleyenlerin yansısı, eski biçimde: { kayit: { id, … }, gorsel, t, deneme } */
var KQ = [], VTB = null;
function vtAc() { return new Promise(function (ok) { if (VTB) return ok(VTB); var r = indexedDB.open('axt', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kuyruk', { keyPath: 'id' }); }; r.onsuccess = function () { VTB = r.result; ok(VTB); }; }); }
setInterval(function () { vtAc().then(function (db) { var g = db.transaction('kuyruk').objectStore('kuyruk').getAll(); g.onsuccess = function () { KQ = g.result.sort(function (a, b) { return a.t - b.t; }).map(function (x) { return { kayit: Object.assign({ id: x.id }, x.kayit), gorsel: x.gorsel, t: x.t, deneme: x.deneme }; }); }; }); }, 60);
function kuyruk() { return KQ.slice(); }
function kuyrukTemizle() { localStorage.removeItem('axt-kuyruk'); KQ = []; return vtAc().then(function (db) { db.transaction('kuyruk', 'readwrite').objectStore('kuyruk').clear(); }); }
function fab() { return document.querySelector('#axt .fab'); }
function orta(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
function bitir() { fetch('/sonuc', { method: 'POST', body: JSON.stringify(window.SONUC) }); }
function adim(ms, f) { setTimeout(function () { try { f(); } catch (e) { window.SONUC.hata = (window.SONUC.hata || '') + ' | ' + ms + ': ' + e.message; } }, ms); }
`;
const sayfa = (ad, onceki, senaryo, gen, yuk) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-gor-')); let c = null, t = 0;
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;height:100vh">' +
    '<script>' + TAKLIT + onceki + '</script><script src="/js/acadex-test.js"></script><script>' + senaryo + '</script></body></html>';
  const bit = (f, v) => { clearTimeout(t); srv.close(); if (srv.closeAllConnections) srv.closeAllConnections(); if (!c) return f(v); c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { } f(v); }); c.kill(); };
  const srv = http.createServer((q, y) => {
    if (q.url === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); bit(res, JSON.parse(b)); }); return; }
    if (q.url === '/') { y.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return y.end(html); }
    if (q.url === '/js/acadex-test.js') { y.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }); return y.end(ax); }
    y.writeHead(404); y.end();
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars', '--remote-debugging-port=0', '--window-size=' + gen + ',' + yuk, '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/'], { stdio: 'ignore' });
    t = setTimeout(() => bit(rej, new Error(ad + ': sonuç yazılmadı')), 90000);
  });
});

const ANA = `
adim(4000, function () { SONUC.erkenDugme = !!fab(); window.supabaseClient = TAKLIT_ISTEMCI; });   /* kütüphane geç yüklendi */
adim(12000, function () {
  SONUC.gecYukleme = !!fab();
  var k = document.createElement('div'); k.style.cssText = 'position:fixed;inset:0;z-index:2147480000;background:rgba(0,0,0,.3)'; k.id = 'katman'; document.body.appendChild(k);
  var o = orta(fab()), e = document.elementFromPoint(o.x, o.y); SONUC.katmanUstu = !!(e && e.closest('#axt'));
  SONUC.ekranda = o.r.left >= 0 && o.r.top >= 0 && o.r.right <= innerWidth && o.r.bottom <= innerHeight;
  document.body.classList.add('axs-hall-on'); var cs = getComputedStyle(fab()); SONUC.salonGorunur = cs.display !== 'none' && fab().getBoundingClientRect().width <= 48 && fab().getBoundingClientRect().width > 30; document.body.classList.remove('axs-hall-on');
  document.getElementById('axt').remove(); document.getElementById('axt-css').remove();
});
adim(16000, function () {
  SONUC.geriGeldi = !!fab() && !!document.getElementById('axt-css');
  var f = fab(), o = orta(f), ev = function (t, x, y) { f.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x, clientY: y, button: 0, isPrimary: true })); };
  ev('pointerdown', o.x, o.y); ev('pointermove', o.x - 60, o.y - 300); ev('pointermove', o.x - 120, o.y - 400); ev('pointerup', o.x - 120, o.y - 400);
  var r = f.getBoundingClientRect(); SONUC.tasindi = Math.abs(r.top - (o.r.top - 400)) < 2; SONUC.yerSakli = !!localStorage.getItem('axt-yer');
  localStorage.setItem('axt-yer', JSON.stringify({ x: 1.7, y: -0.4 })); window.dispatchEvent(new Event('resize'));
  r = f.getBoundingClientRect(); SONUC.sigdi = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
  localStorage.removeItem('axt-yer'); window.dispatchEvent(new Event('resize'));
});
adim(17000, function () {   /* ağ yok: kayıt önce cihaza yazılır */
  FAKE.insertKip = 'ag'; fab().click();
  document.querySelector('[data-axt-kind="hata"]').click();
  var t = document.querySelector('[data-k="title"]'); t.value = 'Kart dönmüyor'; t.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('[data-axt-save]').click();
});
adim(19000, function () {
  var k = kuyruk(); SONUC.agYok = { kuyruk: k.length, kimlik: !!(k[0] && k[0].kayit.id), ekran: (document.querySelector('#axt .box h3') || {}).textContent };
  FAKE.insertKip = 'kayip'; window.dispatchEvent(new Event('online'));   /* sunucu yazar, yanıt kaybolur */
});
adim(21000, function () {
  SONUC.kayip = { kuyruk: kuyruk().length, satir: FAKE.satirlar.length };
  FAKE.insertKip = 'normal'; window.dispatchEvent(new Event('online'));   /* yeniden gönderim: ikinci kopya açılmamalı */
});
adim(23000, function () {
  SONUC.tekKopya = { kuyruk: kuyruk().length, satir: FAKE.satirlar.length };
  var k = kuyruk(); k.push({ kayit: { id: 'bozuk-1', kind: 'hata', title: 'bozuk kayıt', page: 'Genel', device: 'telefon', detail: {} }, gorsel: [], t: 1 });
  k.push({ kayit: { id: 'iyi-1', kind: 'oneri', title: 'Ses çalsın', page: 'Genel', device: 'telefon', detail: {} }, gorsel: [], t: 2 });
  localStorage.setItem('axt-kuyruk', JSON.stringify(k)); window.dispatchEvent(new Event('online'));
});
adim(25000, function () {
  var k = kuyruk(); SONUC.tikanmaz = { kalan: k.map(function (x) { return x.kayit.id; }), deneme: k[0] && k[0].deneme, iyiGitti: FAKE.satirlar.some(function (x) { return x.id === 'iyi-1'; }) };
  kuyrukTemizle();
  document.querySelector('[data-axt-close]').click(); fab().click(); document.querySelector('[data-axt-kind="oneri"]').click();
  var t = document.querySelector('[data-k="title"]'); t.value = 'Sekme kapanırsa'; t.dispatchEvent(new Event('input', { bubbles: true }));
  FAKE.insertKip = 'asili'; document.querySelector('[data-axt-save]').click();   /* gönderim bitmeden */
});
adim(26000, function () {
  SONUC.onceKuyruk = kuyruk().map(function (x) { return x.kayit.title; });
  FAKE.uye = false; FAKE.email = 'b@x.com'; FAKE.authCb('SIGNED_IN', { user: { id: 'u2', email: 'b@x.com' } });
});
adim(30000, function () { SONUC.ekipDisi = { dugme: !!document.getElementById('axt'), onbellek: localStorage.getItem('axt-ekip') }; bitir(); });
`;

if (!CHROME) {
  test('B/C gerçek Chrome — ATLANDI (Chrome yok)', () => {});
} else {
  test('B gerçek Chrome 390×844: geç kütüphane, katman, silinme, sürükleme, önce-kuyruk, tek kopya, tıkanmayan kuyruk', async () => {
    const S = await sayfa('ana', '', ANA, 390, 844);
    assert.equal(S.hata, undefined, S.hata);
    assert.equal(S.erkenDugme, false); assert.equal(S.gecYukleme, true, 'Supabase geç yüklenince düğme yine çıkmalı');
    assert.equal(S.katmanUstu, true, 'tam ekran katman düğmeyi örtmemeli'); assert.equal(S.ekranda, true);
    assert.equal(S.salonGorunur, true, 'sınav salonunda küçülür, kaybolmaz');
    assert.equal(S.geriGeldi, true, 'sayfa silince bekçi geri koyar');
    assert.equal(S.tasindi, true); assert.equal(S.yerSakli, true); assert.equal(S.sigdi, true, 'kayıtlı yer ekran dışındaysa ekrana sığar');
    assert.deepEqual(S.agYok, { kuyruk: 1, kimlik: true, ekran: 'Kaydedildi, bekliyor' });
    assert.deepEqual(S.kayip, { kuyruk: 1, satir: 1 }, 'yanıt kaybolunca kayıt kuyrukta kalır');
    assert.deepEqual(S.tekKopya, { kuyruk: 0, satir: 1 }, 'yeniden gönderim ikinci kopya açmaz');
    assert.deepEqual(S.tikanmaz, { kalan: ['bozuk-1'], deneme: 1, iyiGitti: true }, 'gidemeyen kayıt ötekini tıkamaz');
    assert.deepEqual(S.onceKuyruk, ['Sekme kapanırsa'], 'gönderim bitmeden kayıt cihazda');
    assert.deepEqual(S.ekipDisi, { dugme: false, onbellek: 'null' }, 'ekipte olmayan hesapta düğme kalkar');
  });

  test('C bu cihazda doğrulanmış üye: ağ yokken de düğme çıkar', async () => {
    const once = `localStorage.setItem('axt-ekip', JSON.stringify({ email: 't@x.com', me: { email: 't@x.com', name: 'Test', color: '#E06AA0' }, ekip: [], t: 1 })); window.FAKE.uyeHata = true; window.supabaseClient = window.TAKLIT_ISTEMCI;`;
    const S = await sayfa('onbellek', once, `adim(5000, function () { SONUC.dugme = !!fab(); bitir(); });`, 1280, 800);
    assert.equal(S.hata, undefined, S.hata);
    assert.equal(S.dugme, true);
  });
}

/* ---------------- D. Kids yükleme ---------------- */
function kids(basarisiz, uyeHata) {
  const zaman = [], betik = [], dinle = {};
  const D = { createElement: () => { const s = {}; betik.push(s); return s; }, head: { appendChild(s) { if (!s.src) return; setImmediate(() => (s.src.includes('supabase-js') ? (basarisiz.lib-- > 0 ? s.onerror() : (W.supabase = { createClient: () => istemci }, s.onload())) : (basarisiz.btn-- > 0 ? s.onerror() : (W.acadexTest = {}, s.onload())))); } }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: (t, f) => { dinle['d' + t] = f; }, dispatchEvent() { } };
  const depo = { 'sb-yrcdvcsowblzmkpbmkut-auth-token': JSON.stringify({ access_token: 'a', refresh_token: 'b', user: { email: 't@x.com' } }), 'acadex.kids.ekip': 't@x.com' };
  const istemci = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve(uyeHata ? { data: null, error: { message: 'Failed to fetch' } } : { data: { email: 't@x.com' }, error: null }) }) }) }) };
  const W = { document: D, localStorage: { getItem: (k) => depo[k] || null, setItem: (k, v) => { depo[k] = v; }, removeItem: (k) => { delete depo[k]; } }, location: { hash: '', pathname: '/kids/', search: '' }, addEventListener: (t, f) => { dinle[t] = f; }, CustomEvent: function () { } };
  W.window = W; vm.createContext(Object.assign(W, { setTimeout: (f, ms) => zaman.push([f, ms]) }));
  vm.runInContext(kt, W);
  return { W, zaman, betik, dinle, depo };
}
const bekle = () => new Promise((r) => setTimeout(r, 20));

test('D1 Kids: düğme dosyası yüklenemezse artan aralıklarla yeniden denenir, sonunda yüklenir', async () => {
  const k = kids({ lib: 0, btn: 2 });
  assert.equal(k.zaman.length, 1); k.zaman.shift()[0](); await bekle();
  assert.deepEqual(k.zaman.map((z) => z[1]), [5000], '1. hata → 5 sn sonra');
  k.zaman.shift()[0](); await bekle();
  assert.deepEqual(k.zaman.map((z) => z[1]), [15000], '2. hata → 15 sn sonra');
  k.zaman.shift()[0](); await bekle();
  assert.ok(k.W.acadexTest, 'üçüncüde yüklendi'); assert.equal(k.zaman.length, 0);
  assert.equal(k.betik.filter((s) => /acadex-test\.js/.test(s.src)).length, 3);
});

test('D2 Kids: kütüphane yüklenemezse de denenir; bağlantı gelince hemen', async () => {
  const k = kids({ lib: 1, btn: 0 });
  k.zaman.shift()[0](); await bekle();
  assert.equal(k.W.acadexTest, undefined); assert.deepEqual(k.zaman.map((z) => z[1]), [5000]);
  k.dinle.online(); await bekle();
  assert.ok(k.W.acadexTest, 'online olayı beklemeden yükler');
});

test('D3 Kids: ağ hatası test ekibi bayrağını silmez (geliştirmedeki bölümler kapanmasın)', async () => {
  const k = kids({ lib: 0, btn: 0 }, true);
  k.zaman.shift()[0](); await bekle(); await bekle();
  assert.equal(k.depo['acadex.kids.ekip'], 't@x.com');
  assert.equal(JSON.stringify(k.W.KIDS_EKIP), '{"email":"t@x.com"}');
});

summary();
