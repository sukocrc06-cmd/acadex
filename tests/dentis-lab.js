/* ==========================================================================
   ACADEX MEDLAB — DENTİS LAB (tests/dentis-lab.js), 04.12.2026
   Diş hekimliği lab'ı (labs/dentis/). Denetlenenler:
     - veri bütünlüğü: FDI numarası, tepsi/Spaulding/vaka anahtarları gerçek alete ve tepsiye gider,
       soru biçimi (5 şık, doğru sırası), her DUS dersinde en az 6 soru
     - sentetik radyografi: her filmin her bulgusunun film üstünde bir sıcak noktası var (bul oyunu çözülebilir)
     - ürün kuralları: öğretmen/ödev yok; kütüphane yalnız bağlantı verir (https, noopener), kitap metni yok
     - MedLab bağlantısı: lab kaydı, kart, Acadia adı, test paneli sayfası
     - (Chrome varsa) her sekme ve alt bölüm hatasız açılır, temel akışlar puan yazar
   Calistirma:  node tests/dentis-lab.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const D = (f) => 'labs/dentis/' + f;

/* veri: dn-veri.js + dn-soru2.js (tarayıcıdaki sırayla) */
const V = require(path.join(ROOT, D('dn-veri.js')));
vm.runInNewContext(read(D('dn-soru2.js')), { window: { AXDENTIS: V } });

/* modüller DOM'a yüklemede dokunmaz: saf yardımcılar için küçük bir sahte DN yeter */
const yukle = () => {
  const X = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const win = { AXDENTIS: V, DN: { st: {}, core: { V, X, RM: true, shuffle: (a) => a.slice(), seviye: () => 'dt', ilerleme: () => ({}), kaydet: () => 0 } } };
  const ctx = vm.createContext({ window: win, performance: { now: () => 0 }, requestAnimationFrame: () => 0 });
  ['dn-anatomi.js', 'dn-vaka.js'].forEach((f) => vm.runInContext(read(D(f)), ctx));
  return win.DN;
};

test('FDI: 32 daimi + 20 süt numarası çözülür, ad ve yan doğru', () => {
  let n = 0;
  for (const q of [1, 2, 3, 4]) for (let d = 1; d <= 8; d++) { const f = V.fdi(+(q + '' + d)); assert.ok(f && !f.sut && V.TIP[f.k], 'daimi ' + q + d); n++; }
  for (const q of [5, 6, 7, 8]) for (let d = 1; d <= 5; d++) { const f = V.fdi(+(q + '' + d)); assert.ok(f && f.sut && V.SUT[f.k], 'süt ' + q + d); n++; }
  assert.equal(n, 52);
  assert.equal(V.fdi(19), null); assert.equal(V.fdi(56), null); assert.equal(V.fdi(90), null);
  assert.equal(V.fdi(36).yan, 'sol'); assert.equal(V.fdi(46).yan, 'sağ'); assert.equal(V.fdi(11).yan, 'sağ');
  assert.match(V.disAd(36), /alt birinci molar/i); assert.match(V.disAd(13), /üst kanin/i);
  for (const k of Object.keys(V.TIP)) assert.ok(V.SURME_YAS[k] > 0, 'sürme yaşı ' + k);
  for (const k of Object.keys(V.SUT)) { const y = V.SUT_YAS[k]; assert.ok(y && y[0] < y[1], 'süt yaşı ' + k); }
});

test('asistan verisi: tepsi, Spaulding, dört el ve hasta anahtarları gerçek kayda gider', () => {
  const alet = new Set(V.ALET.map((a) => a.k)); assert.equal(alet.size, V.ALET.length, 'alet anahtarı tekil');
  for (const t of V.TEPSI) for (const g of ['g', 'u', 'y']) for (const k of t[g]) assert.ok(alet.has(k), t.k + '.' + g + ' → ' + k);
  for (const t of V.TEPSI) assert.ok(t.g.length >= 3, t.k + ' tepsisi zayıf');
  for (const s of V.SPAULDING) for (const k of s.ornek) assert.ok(alet.has(k), 'Spaulding ' + s.k + ' → ' + k);
  for (const y of ['sag', 'sol']) { const Z = V.DORTEL[y]; for (const b of ['operator', 'statik', 'asistan', 'transfer']) assert.ok(Array.isArray(Z[b]) && Z[b].length === 2, y + '.' + b); }
  const anam = new Set(V.ANAMNEZ.map((a) => a.k));
  for (const h of V.HASTA) { assert.ok(h.dogru.length, h.ad); for (const k of h.dogru) assert.ok(anam.has(k), h.ad + ' → ' + k); }
  for (const a of V.ANAMNEZ) assert.ok(V.ANAMNEZ_IS[a.is], 'anamnez işi ' + a.k);
  for (const m of V.MATERYAL) assert.ok(m.t.k < m.t.c && m.t.c < m.t.s, m.k + ' zaman sırası');
  assert.match(V.UYARI, /örnek/);
});

test('vakalar: tek doğru tanı ve tedavi, tepsi anahtarı geçerli, testlerin durumu bilinen', () => {
  assert.ok(V.VAKA.length >= 8);
  const tepsi = new Set(V.TEPSI.map((t) => t.k));
  for (const v of V.VAKA) {
    assert.equal(v.tani.filter((t) => t[1]).length, 1, v.k + ' tek doğru tanı');
    assert.equal(v.tedavi.filter((t) => t[1]).length, 1, v.k + ' tek doğru tedavi');
    assert.ok(v.soru.length >= 2, v.k + ' en az iki soru');
    for (const t of v.test) assert.ok(['ok', 'orta', 'kotu'].includes(t[2]), v.k + ' test durumu');
    assert.ok(v.asistan === null || tepsi.has(v.asistan), v.k + ' asistan tepsisi');
    assert.ok(v.dis === 0 || V.fdi(v.dis), v.k + ' diş numarası');
  }
  for (const p of V.PROSEDUR) assert.ok(p.adim.length >= 5, p.k + ' adım');
});

test('DUS bankası: biçim doğru, her ders en az 6 soru, sorular tekrarsız', () => {
  const ders = Object.keys(V.DERS), say = {}, gor = new Set();
  for (const s of V.SORU) {
    assert.ok(V.DERS[s[0]], 'ders yok: ' + s[0]);
    assert.equal(s[2].length, 5, s[1] + ' beş şık');
    assert.ok(Number.isInteger(s[3]) && s[3] >= 0 && s[3] < 5, s[1] + ' doğru sırası');
    assert.ok(s[4] && s[4].length > 20, s[1] + ' açıklama');
    assert.equal(new Set(s[2]).size, 5, s[1] + ' şıklar farklı');
    assert.ok(!gor.has(s[1]), 'yinelenen soru: ' + s[1]); gor.add(s[1]);
    say[s[0]] = (say[s[0]] || 0) + 1;
  }
  for (const k of ders) assert.ok((say[k] || 0) >= 6, k + ' dersinde ' + (say[k] || 0) + ' soru');
  assert.equal(ders.filter((k) => V.DERS[k].g === 'temel').length, 8);
  assert.equal(ders.filter((k) => V.DERS[k].g === 'klinik').length, 8);
  /* deneme net kuralı: dört yanlış bir doğruyu götürür */
  assert.match(read(D('dn-dus.js')), /DE\.net = d - y \/ 4/);
});

test('radyografi: her filmin her bulgusu film üstünde bulunabilir', () => {
  const DN = yukle();
  const src = read(D('dn-radyo.js')), m = /var MAP = (\{[^\n]+\});/.exec(src);
  assert.ok(m, 'MAP bulunamadı');
  const MAP = vm.runInNewContext('(' + m[1] + ')');
  for (const f of V.RADYO_FILM) {
    assert.ok(MAP[f.k], 'eşleme yok: ' + f.k);
    const r = DN.rx.sahne(f.tur, f.bul.map((b) => MAP[f.k][b[0]]));
    assert.match(r.svg, /<rect/); const vb = r.vb.split(' ').map(Number);
    for (const b of f.bul) {
      const key = MAP[f.k][b[0]].split('@')[0], y = r.yer[key] || r.yer[b[0]];
      assert.ok(y, f.k + ': sıcak nokta yok → ' + b[0]);
      assert.ok(y[0] > 0 && y[0] < vb[2] && y[1] > 0 && y[1] < vb[3] && y[2] > 5, f.k + '.' + b[0] + ' film dışında: ' + y);
    }
  }
  /* vaka radyografileri de çizilir */
  for (const v of V.VAKA) if (v.rx.tur !== 'yok') assert.ok(DN.rx.sahne(v.rx.tur, v.rx.bulgu).svg.length > 500, v.k);
});

test('kütüphane: yalnız bağlantı, https, yeni sekme ve noopener; lisans ve kim dolu', () => {
  const k = read(D('dn-kutuphane.js'));
  assert.match(k, /target="_blank" rel="noopener noreferrer"/);
  for (const b of V.KITAP) {
    assert.match(b.url, /^https:\/\//, b.k + ' https değil');
    for (const a of ['ad', 'kim', 'lisans', 'ne']) assert.ok(String(b[a]).length > 3, b.k + '.' + a);
    assert.ok(V.RAF[b.raf], b.k + ' rafı');
  }
  assert.match(k, /metnini kopyalamaz/);
});

test('ürün kuralı: öğretmen, ödev ya da "öğretmene ilet" yok', () => {
  const tum = fs.readdirSync(path.join(ROOT, 'labs/dentis')).filter((f) => /\.(js|html)$/.test(f)).map((f) => read(D(f))).join('\n');
  assert.ok(!/öğretmen|ödev|sınıfa ilet|hocaya ilet/i.test(tum), 'öğretmen/ödev özelliği yok');
});

test('MedLab: lab kaydı, kapak kartı, Acadia adı ve test paneli sayfası', () => {
  assert.match(read('js/acadex-medlab.js'), /dentis: \{ t: 'Dentis Lab', src: 'labs\/dentis\/index\.html' \}/);
  const d = read('dashboard.html'); assert.match(d, /data-medlab-open="dentis"/); assert.match(d, /axm-cover-dns/);
  assert.match(read('css/acadex-medlab.css'), /\.axm-cover-dns\{/);
  assert.match(read('js/acadex-medlab-acadia.js'), /dentis: 'Dentis Lab'/);
  assert.match(read('js/acadex-test.js'), /dentis: 'Dentis Lab'/);
  assert.match(read('panel.html'), /'Dentis Lab'/);
  const h = read(D('index.html'));
  const sira = ['dn-veri.js', 'dn-soru2.js', 'dn-app.js', 'dn-klinik.js', 'dn-anatomi.js', 'dn-asistan.js', 'dn-vaka.js', 'dn-radyo.js', 'dn-dus.js', 'dn-kutuphane.js'].map((f) => h.indexOf('src="' + f + '"'));
  assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), 'betik sırası: ' + sira);
  assert.match(h, /axm-embed/);
});

/* ---------- gerçek Chrome: her sekme ve alt bölüm ---------- */
const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => { try { return fs.statSync(p).isFile(); } catch (e) { return false; } });
const ADIMLAR = `(async () => {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), q = (s) => document.querySelector(s), out = {};
  const gez = { klinik: [''], anatomi: ['odontogram', 'kesit', 'surme', 'bul'], asistan: ['tepsi', 'dortel', 'steril', 'materyal', 'kabul'], vaka: ['vakalar', 'prosedur', 'p-kanal', 'p-cekim', 'p-implant', 'apse'], radyo: ['film', 'opak', 'teknik'], dus: ['dersler', 'deneme', 'defter', 'endo'], kutuphane: ['', 'ducep'] };
  for (const t in gez) for (const a of gez[t]) { DN.core.setTab(t + (a ? ':' + a : '')); await bekle(60); out[t + ':' + a] = (document.getElementById(t).textContent || '').length; }
  ['dt', 'as'].forEach((s) => { const b = q('[data-lvl="' + s + '"]'); if (b) b.click(); });
  /* tepsi: kompozit temel set */
  DN.core.setTab('asistan:tepsi'); await bekle(50);
  V_TEPSI = AXDENTIS.TEPSI.filter((t) => t.k === 'kompozit')[0];
  V_TEPSI.g.forEach((k) => q('[data-alet="' + k + '"]').click()); q('[data-tepsi-kontrol]').click();
  /* vaka: dt seviyesi, doğru tanı ve tedaviyle bitir */
  q('[data-lvl="dt"]').click(); DN.core.setTab('vaka:reversibl'); await bekle(50);
  const v = AXDENTIS.VAKA.filter((x) => x.k === 'reversibl')[0];
  q('[data-sor="0"]').click(); q('[data-sor="1"]').click(); q('[data-ileri]').click();
  v.test.forEach((t, i) => q('[data-test="' + i + '"]').click()); q('[data-ileri]').click();
  if (q('[data-rx-ac]')) q('[data-rx-ac]').click(); q('[data-ileri]').click();
  q('[data-sec="' + v.tani.findIndex((x) => x[1]) + '"]').click(); q('[data-ileri]').click();
  q('[data-sec="' + v.tedavi.findIndex((x) => x[1]) + '"]').click(); q('[data-ileri]').click();
  /* radyoloji: ilk filmin ilk bulgusuna dokun */
  DN.core.setTab('radyo:film'); await bekle(80);
  out.ilerleme = JSON.parse(localStorage.getItem('acadex.dentis.ilerleme') || '{}');
  out.hash = location.hash;
  return JSON.stringify(out);
})()`;

test('Chrome: her sekme ve alt bölüm hatasız açılır; tepsi ve vaka puan yazar', async () => {
  if (!CHROME) { console.log('  ATLANDI  Chrome yok'); return; }
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'acx-dentis-')), port = 9700 + Math.floor(Math.random() * 250);
  const ch = cp.spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(W, 'p'), '--allow-file-access-from-files', '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' });
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    let tgt = null;
    for (let k = 0; k < 60 && !tgt; k++) { await bekle(200); try { tgt = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((x) => x.type === 'page'); } catch (e) {} }
    assert.ok(tgt, 'CDP hedefi yok');
    const ws = new WebSocket(tgt.webSocketDebuggerUrl); let id = 0; const pend = {}, hatalar = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m.result || m); delete pend[m.id]; } if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); };
    const send = (method, params) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    await new Promise((r) => { ws.onopen = r; });
    await send('Runtime.enable');
    await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, D('index.html'))).href });
    await bekle(1500);
    const r = await send('Runtime.evaluate', { expression: ADIMLAR, awaitPromise: true, returnByValue: true });
    ws.close();
    assert.ok(!r.exceptionDetails, 'adımlar: ' + JSON.stringify(r.exceptionDetails && (r.exceptionDetails.exception || r.exceptionDetails).description));
    assert.deepEqual(hatalar, [], 'sayfa hataları');
    const o = JSON.parse(r.result.value);
    for (const k of Object.keys(o)) if (k.indexOf(':') > 0) assert.ok(o[k] > 80, k + ' boş görünüyor (' + o[k] + ')');
    assert.equal(o.ilerleme.asistan.tepsi, 100, 'tepsi tam puan');
    assert.ok(o.ilerleme.vaka.reversibl >= 90, 'vaka puanı ' + o.ilerleme.vaka.reversibl);
    assert.match(o.hash, /^#!radyo\/film$/);
  } finally { try { ch.kill(); } catch (e) {} setTimeout(() => { try { fs.rmSync(W, { recursive: true, force: true }); } catch (e) {} }, 500); }
});

summary();
