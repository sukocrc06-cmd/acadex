/* ==========================================================================
   tests/cad-yapi.js — Acadex CAD · yapı motoru (cad/yapi/): kat kat bina, içeride gezinti, DXF'ten kat tanıma (25.12.2026)
   NEDEN VAR: "4 katlı bina çizimi olsun, onun iyi bir simülasyonla gezinebilme olasılığı; her projede sağlam görünüm" isteği.
   Çok pafta tek dosyada durur; motor planları kat olarak üst üste koyar. Sessizce bozulabilecek yerler: kat eşleme, dış hat,
   merdiven, DXF'te duvar/kapı/oda tanıma, ölçek.
   A) Statik: yükleme sırası, CDN yok, ürün adı ve lisans, sade görüntüleyiciye düşüş
   B) Gerçek Chrome (yoksa ATLANDI): örnek bina, DXF (düz ve taramalı duvar), yemekhane benzeri DXF, yürüyerek kat çıkma, arayüz
   Çalıştır: node tests/cad-yapi.js
   ========================================================================== */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0; const bekleyen = [];
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const ta = (ad, fn) => bekleyen.push([ad, fn]);

/* --- A: statik --- */
t('A1 index.html yapı motorunu cad-3b.js\'ten sonra, model → örnek → arayüz sırasıyla yükler; ağır paket ilk açılışta inmez', () => {
  const h = read('cad/index.html'), s = ['cad-3b.js', 'yapi/yapi-model.js', 'yapi/yapi-ornek.js', 'yapi/yapi-arayuz.js', 'yapi/yapi-duzelt.js', 'yapi/yapi-juri.js'].map((x) => h.indexOf('src="' + x));
  s.forEach((x, i) => assert.ok(x > 0 && (!i || x > s[i - 1]), String(s))); assert.doesNotMatch(h, /<script[^>]+yapi\/(uc|yapi-goruntu)\.js/);
});
t('A2 dış adres yok; three.js ve three-mesh-bvh lisansı pakette ve üçüncü taraf listesinde', () => {
  ['model', 'ornek', 'arayuz', 'duzelt', 'juri', 'goruntu', 'sahne', 'malzeme'].forEach((a) => assert.doesNotMatch(read('cad/yapi/yapi-' + a + '.js'), /https?:\/\//, a));
  assert.match(read('cad/yapi/uc.js'), /SPDX-License-Identifier: MIT/); assert.match(read('THIRD-PARTY-LICENSES.md'), /three-mesh-bvh/);
});
t('A3 yayın paketi cad/yapi/ dosyalarını alır, tools/cad-yapi/ dışarıda kalır', () => {
  const { neden } = require('../tools/cloudflare-paketle.js');
  if (!neden) return; fs.readdirSync(path.join(kok, 'cad/yapi')).forEach((a) => assert.equal(neden('cad/yapi/' + a, () => read('cad/yapi/' + a)), null, a));
  assert.notEqual(neden('tools/cad-yapi/uc.js', () => ''), null);
});

/* --- A: saf model (vm) --- */
const Y0 = (() => { const w = { CAD: { uc3b: { ic: {} } }, Math, console, document: {} }; w.window = w; vm.createContext(w); vm.runInContext(read('cad/yapi/yapi-model.js'), w); return w.YAPI; })();
t('A4 çatı iskeleti: yüzlerin iz düşümü saçak dahil tabanı tam örter (L, T, U, artı, altıgen ve 300 rastgele biçim; kırma ve beşik)', () => {
  const B = [[[0, 0], [12, 0], [12, 8], [0, 8]], [[0, 0], [9, 0], [9, 9], [0, 9]], [[0, 0], [14, 0], [14, 6], [7, 6], [7, 12], [0, 12]], [[0, 0], [15, 0], [15, 6], [10, 6], [10, 13], [5, 13], [5, 6], [0, 6]], [[0, 0], [16, 0], [16, 12], [11, 12], [11, 5], [5, 5], [5, 12], [0, 12]], [[4, 0], [8, 0], [8, 4], [12, 4], [12, 8], [8, 8], [8, 12], [4, 12], [4, 8], [0, 8], [0, 4], [4, 4]], [[0, 4], [6, 0], [16, 0], [22, 4], [16, 12], [6, 12]]];
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { let x = 0; const u = []; for (let j = 2 + (r() * 4 | 0); j > 0; j--) { const g = 2.5 + r() * 6, h = 4 + r() * 8; u.push([x, h], [x + g, h]); x += g; } const a = r() * 6.28; B.push([[0, 0], [x, 0]].concat(u.reverse()).map((p) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)])); }
  B.forEach((P, i) => ['kirma', 'besik'].forEach((tip) => { const c = Y0.catiIskelet(P, { tip, sacak: .6, yon: 0 }), top = c.I.yuz.reduce((a, f) => a + (c.I.E[f.e].w ? Math.abs(Y0.alan([f.a, f.b, f.c, f.d])) : 0), 0), al = Math.abs(Y0.alan(c.taban.P)); assert.ok(Math.abs(top / al - 1) < .006, i + ' ' + tip + ' ' + top + '/' + al); }));
  const d = Y0.catiIskelet(B[0], { tip: 'kirma', sacak: 0 }); assert.ok(Math.abs(d.I.enc - 4) < 1e-6, 'mahya kısa kenarın yarısında'); assert.equal(Y0.kalkan(B[0], 0).length, 2);
});
t('A5 kesit kotları: kat yükseklikleri, subasman ve mahya; ölçü yazısı ve ölçeksiz liste kot sayılmaz', () => {
  const kes = [['±0.00', 0], ['+0.60', .6], ['+3.60', 3.6], ['+6.40', 6.4], ['+8.10 (mahya)', 8.1]].map(([m, v], i) => ({ m, x: 40 + i * .1, y: 5 + v }));
  const k = Y0.kotOku(kes.concat([{ m: '3.60', x: 41, y: 9 }, { m: '12.45', x: 44, y: 5 }]), 1, 2, 0); assert.deepEqual([Array.from(k.Z), Array.from(k.H), k.sub, k.mahya], [[.6, 3.6, 6.4], [3, 2.8], .6, 1.7]);
  assert.equal(Y0.kotOku([['+0.60', 1], ['+3.60', 2], ['+6.60', 3]].map(([m, y]) => ({ m, x: 0, y })), 1, 2, 0), null, 'tablodaki kotlar kesit değildir');
  const cm = Y0.kotOku(kes.map((q) => ({ m: q.m, x: q.x * 100, y: q.y * 100 })), .01, 2, 0); assert.deepEqual(Array.from(cm.H), [3, 2.8]);
});

/* --- B: gerçek Chrome --- */
const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const kos = (sorgu, govde) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'cy-')); let c = null, zt = 0;
  const bit = (f, v) => { clearTimeout(zt); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    const dosya = path.join(kok, u); if (!dosya.startsWith(kok) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) { y.writeHead(404); return y.end(); }
    let veri = fs.readFileSync(dosya);
    if (u === '/cad/index.html') veri = Buffer.from(veri.toString('utf8').replace('</body>', `<script src="../tests/fixtures/cad-yapi-dxf.js"></script><script>
var R = {}, HATA = [], bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
addEventListener('error', function (e) { if (e.message) HATA.push(e.message); });
(async function () { try { await bekle(300); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body>`));
    y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(veri);
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=0', '--window-size=1280,800', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/cad/index.html' + (sorgu || '')], { stdio: 'ignore' });
    zt = setTimeout(() => bit(rej, new Error('240 sn içinde sonuç yok')), 240000);
  });
});
const OZET = `var ozet = function (d) { var y = YAPI.oner(d), B = YAPI.kur(d, y); return { olcek: y.k, kat: B.katlar.map(function (k) { return { ad: k.ad, y: +k.y.toFixed(2), hat: k.hat.map(function (P) { return Math.round(Math.abs(YAPI.alan(P))); }), duvar: k.duvar.length, kapi: k.kapi.length, pencere: k.pencere.length, kolon: k.kolon.length, merdiven: k.merdiven.length, balkon: k.balkon.length, cephe: k.cephe.length, mobilya: k.mobilya.length, mahal: k.mahal.map(function (m) { return [m.ad, +m.m2.toFixed(1)]; }) }; }), giris: !!B.giris }; };`;
if (!CHROME) console.log('  ATLANDI  B Chrome testleri (Chrome yok)');
else {
  ta('B1 örnek bina: 4 kat üst üste, 57 mahal, her katta merdiven, balkonlar yalnız konut katlarında', async () => {
    const r = await kos('', OZET + "R.o = ozet(CAD.uc3b.ornekYap('apartman'));"), K = r.o.kat;
    assert.deepEqual(K.map((k) => k.ad), ['Zemin kat', '1. kat', '2. kat', '3. kat']); assert.equal(K.reduce((a, k) => a + k.mahal.length, 0), 57);
    K.forEach((k, i) => { if (i) assert.ok(k.y - K[i - 1].y > 2.7 && k.y - K[i - 1].y < 4.6, k.ad + ' yüksekliği'); assert.equal(k.hat.length, 1); assert.ok(k.hat[0] > 235 && k.hat[0] < 250, k.ad + ' ' + k.hat); assert.equal(k.merdiven, 1); });
    assert.deepEqual(K.map((k) => k.balkon), [0, 2, 2, 2]); assert.equal(r.o.giris, true);
  });
  ta('B2 aynı binanın duvar nesnesi olmayan DXF hâli: katlar yazıdan, odalar çizgiden bulunur; özgün modelle alan farkı ≤ %6', async () => {
    const r = await kos('', OZET + "R.o = ozet(CAD.uc3b.ornekYap('apartman')); R.d = ozet(dxfApartman());"); assert.equal(r.d.olcek, .001);
    assert.deepEqual(r.d.kat.map((k) => k.ad), r.o.kat.map((k) => k.ad));
    r.d.kat.forEach((k, i) => { const o = r.o.kat[i]; assert.ok(Math.abs(k.hat[0] - o.hat[0]) <= o.hat[0] * .06 /* giriş nişi dışarıda sayılır */, k.ad + ' ' + k.hat + ' / ' + o.hat); assert.equal(k.balkon, o.balkon); assert.equal(k.pencere, o.pencere, k.ad + ' pencere'); assert.ok(k.kapi >= o.kapi * .6, k.ad + ' kapı ' + k.kapi + '/' + o.kapi); assert.equal(k.merdiven, 1); });
    const S = r.d.kat[1].mahal.filter((m) => /^Salon/.test(m[0])); assert.equal(S.length, 2); S.forEach((m) => assert.ok(Math.abs(m[1] - 22.6) < 1.5, String(m)));
    assert.equal(r.d.giris, true);
  });
  ta('B3 taranmış duvarlı DXF: tarama çizgileri duvar sayılmaz (dış duvar 25 cm kalır, oda adı zemin malzemesi olmaz)', async () => {
    const r = await kos('', "window.taramali = true; var d = dxfApartman(), B = YAPI.kur(d, YAPI.oner(d)), k = B.katlar[1]; R.n = d.v.length; R.hat = Math.abs(YAPI.alan(k.hat[0])); R.dis = k.duvar.filter(function (q) { return Math.abs(q.u[0]) > .9 && q.p[1] < -6; }).map(function (q) { return +q.t.toFixed(2); }); R.ad = k.mahal.map(function (m) { return m.ad; });");
    assert.ok(r.n > 15000); assert.ok(r.dis.length && r.dis.every((x) => x === .25), String(r.dis)); assert.ok(!r.ad.some((a) => /parke|seramik|mermer|fayans/i.test(a)), String(r.ad)); assert.ok(r.ad.some((a) => /^Çocuk Odası/.test(a)));
  });
  ta('B4 yemekhane benzeri DXF: ilgisiz çizgilerin arasından 3 kat, eğri cam cephe, kolonlar, masalar', async () => {
    const r = await kos('', OZET + 'R.d = ozet(dxfYemekhane());'); assert.deepEqual(r.d.kat.map((k) => k.ad), ['Zemin kat', '1. kat', '2. kat']);
    r.d.kat.forEach((k) => { assert.ok(k.hat[0] > 1020 && k.hat[0] < 1110, String(k.hat)); assert.equal(k.kolon, 10); assert.equal(k.mobilya, 18); assert.ok(k.cephe >= 6); assert.equal(k.merdiven, 1); assert.ok(k.mahal.some((m) => m[0] === 'Yemek Salonu')); });
  });
  ta('B7 gerçek DXF (Türkçe 2+1, kapalı kutu duvarlar): 5 oda adıyla, 9 pencere, köşe kapıları; mobilya ölçüden tanınır', async () => {
    const r = await kos('', OZET + "var m = await (await fetch('/tests/fixtures/plan-2arti1.dxf')).text(), x = CAD.dxfOku(m, 'p'); x = x.d || x.belge || x; R.d = ozet(x); R.mob = YAPI.kur(x, YAPI.oner(x)).katlar[0].mobilya.map(function (q) { return q.ad; });"), k = r.d.kat[0];
    assert.equal(r.d.kat.length, 1); assert.ok(k.hat[0] >= 105 && k.hat[0] <= 111, String(k.hat)); assert.deepEqual(k.mahal.map((m) => m[0]).sort(), ['Banyo', 'Hol', 'Salon + Mutfak', 'Yatak Odası 1', 'Yatak Odası 2']); assert.equal(k.pencere, 9); assert.equal(k.kapi, 6);
    ['YATAK', 'KANEPE', 'MASA', 'SANDALYE', 'TEZGAH'].forEach((a) => assert.ok(r.mob.indexOf(a) >= 0, a + ' yok: ' + r.mob));
  });
  ta('B8 gerçek DXF (İngilizce katman ve blok adları): kapısız geçiş odaları ayırır, balkon dış hatta girmez', async () => {
    const r = await kos('', OZET + "var m = await (await fetch('/tests/fixtures/plan-1arti1.dxf')).text(), x = CAD.dxfOku(m, 'p'); R.d = ozet(x.d || x.belge || x);"), k = r.d.kat[0];
    assert.ok(k.hat[0] >= 58 && k.hat[0] <= 62, String(k.hat)); assert.deepEqual(k.mahal.map((m) => m[0]).sort(), ['Bathroom', 'Bedroom', 'Hall', 'Living + Kitchen']); assert.equal(k.pencere, 6); assert.equal(k.kapi, 5);
  });
  ta('B9 paftada cephe çizimi plandan büyük olsa da kat sayılmaz; birimi yanlış yazılmış (inç, "mm" yazan) dosyanın ölçeği kapı yayından bulunur', async () => {
    const r = await kos('', `var plan = function (d, kk) { var m = function (x) { return x / kk; }, K = function (n) { d.katman.push({ ad: n, renk: '#ccc', tip: 'surekli', kal: .2, gorunur: true, kilit: false }); }; K('WALL'); K('DOOR'); K('X');
      var L = function (k, a, b, c, e) { CAD.ekle(d, { tip: 'line', k: k, x1: m(a), y1: m(b), x2: m(c), y2: m(e) }); };
      [[0, 0, 12, .2], [0, 7.8, 12, 8], [0, 0, .2, 8], [11.8, 0, 12, 8], [6, .2, 6.15, 3], [6, 3.9, 6.15, 7.8]].forEach(function (q) { L('WALL', q[0], q[1], q[2], q[1]); L('WALL', q[2], q[1], q[2], q[3]); L('WALL', q[2], q[3], q[0], q[3]); L('WALL', q[0], q[3], q[0], q[1]); });
      [0, 1].forEach(function (i) { CAD.ekle(d, { tip: 'arc', k: 'DOOR', cx: m(6), cy: m(3 + i * .9), r: m(.9), a1: 90, a2: 180 }); });
      for (var i = 0; i < 90; i++) L('X', i * .33, 14, i * .33, 19); L('X', 0, 14, 30, 14); L('X', 0, 19, 30, 19); L('X', 0, 16, 30, 16); };
      R.a = [.001, .0254].map(function (kk) { var d = CAD.yeniBelge({ ad: 't', profil: 'temel', birim: 'mm' }); plan(d, kk); var y = YAPI.oner(d); return { k: y.k, kat: y.katlar.length, en: y.planlar.filter(function (p) { return p.sec; }).map(function (p) { return Math.round(p.en); }) }; });`);
    assert.deepEqual(r.a, [{ k: .001, kat: 1, en: [12] }, { k: .0254, kat: 1, en: [12] }]);
  });
  ta('B10 planı düzelt: duvar çiz / sil, kapı-pencere-geçit, oda adı; düzeltme projede kalır, çizimin kendisi değişmez', async () => {
    const r = await kos('', `var m = await (await fetch('/tests/fixtures/plan-2arti1.dxf')).text(), d = CAD.dxfOku(m, 'p'); d = d.d || d.belge || d; var n0 = d.v.length, yp = YAPI.oner(d), T = yp.katlar[0].taban, g = function (x, z) { return [x / yp.k + T[0], -z / yp.k + T[1]]; };
      var kur = function (L) { yp.katlar[0].duz = L; var k = YAPI.kur(d, yp).katlar[0]; return { m: k.mahal.map(function (q) { return [q.ad, +q.m2.toFixed(1)]; }), kapi: k.kapi.length, pen: k.pencere.length, mob: k.mobilya.length, k: k }; }, K = kur([]), sal = K.k.mahal.filter(function (q) { return /Salon/.test(q.ad); })[0], b = YAPI.kutu(sal.p), x = b[0] + (b[2] - b[0]) * .3, D = { i: 'duvar', a: g(x, b[1] - .1), b: g(x, b[3] + .1), t: .15 }, orta = (b[1] + b[3]) / 2, oz = function (z) { return { m: z.m, kapi: z.kapi, pen: z.pen, mob: z.mob }; };
      R.ilk = oz(K); R.duvar = oz(kur([D])); R.kapi = oz(kur([D, { i: 'kapi', p: g(x, orta), gen: .9 }])); R.cevir = oz(kur([D, { i: 'kapi', p: g(x, orta), gen: .9 }, { i: 'pencere', p: g(x, orta), gen: 1.2 }])); R.sil = oz(kur([D, { i: 'sil', a: D.a, b: D.b }])); R.ad = oz(kur([D, { i: 'ad', p: g(b[0] + .5, orta), ad: 'Çalışma odası' }]));
      var pc = K.k.pencere[0]; R.kapat = oz(kur([{ i: 'kapat', p: g(pc.p[0], pc.p[1]) }])); R.yonler = K.k.kapi.filter(function (o) { return o.cins !== 'gecit'; }).map(function (o) { return o.mt + o.yon; }).filter(function (q, i, a) { return a.indexOf(q) === i; }).length;
      delete yp.katlar[0].duz; var son = null, Z = YAPI.duzelt(d, yp, 0, function (q) { son = q; }), cv = document.querySelector('.y3-dz canvas'), bk = cv.getBoundingClientRect(), tik = function (p) { var e = Z.ekran(p); ['pointermove', 'pointerdown', 'pointerup'].forEach(function (t) { cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: e[0] + bk.left, clientY: e[1] + bk.top, bubbles: true, button: 0 })); }); };
      Z.sec('duvar'); tik([x, b[1] - .05]); tik([x, b[3] + .05]); R.ekran = Z.kat.mahal.length; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })); R.geri = Z.kat.mahal.length; dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true })); R.yinele = Z.kat.mahal.length; document.querySelector('.y3-dz [data-t]').click(); R.son = son; R.kayit = (yp.katlar[0].duz || []).length;
      Z = YAPI.duzelt(d, yp, 0, function (q) { son = q; }); cv = document.querySelector('.y3-dz canvas'); Z.sec('sil'); var ed = Z.kat.duvar.filter(function (q) { return q.elle; })[0]; tik([ed.p[0] + ed.u[0] * ed.l / 2, ed.p[1] + ed.u[1] * ed.l / 2]); R.silindi = Z.kat.mahal.length; document.querySelector('.y3-dz [data-v]').click(); R.vazgec = [son, yp.katlar[0].duz.length]; R.ayni = d.v.length === n0;`);
    assert.equal(r.ilk.m.length, 5); assert.equal(r.duvar.m.length, 6); assert.equal(r.kapi.kapi, r.ilk.kapi + 1); assert.equal(r.kapi.m.length, 6); assert.equal(r.cevir.kapi, r.ilk.kapi); assert.equal(r.cevir.pen, r.ilk.pen + 1);
    assert.deepEqual(r.sil.m, r.ilk.m); assert.ok(r.ad.m.some((q) => q[0] === 'Çalışma odası')); assert.equal(r.kapat.pen, r.ilk.pen - 1); assert.equal(r.kapat.m.length, 5); assert.ok(r.yonler >= 2, 'kapı yönleri çizimden okunmuyor');
    assert.deepEqual([r.ekran, r.geri, r.yinele, r.son, r.kayit, r.silindi, r.vazgec, r.ayni], [6, 5, 6, true, 1, 5, [false, 1], true]);
  });
  ta('B11 çok katlı pafta: kesintisiz duvar çizgisi üstünde kapı/pencere, "P1 160/130" etiketinden yükseklik, tek çizgi arsa sınırı bina değil, kesitten kat yükseklikleri ve çatı', async () => {
    const r = await kos('', OZET + 'var d = dxfCokKat(); R.d = ozet(d); var y = YAPI.oner(d), B = YAPI.kur(d, y); R.H = y.katlar.map(function (k) { return k.H; }); R.sub = B.sub; R.cati = B.cati.tip; R.mahya = B.cati.mahya; R.pen = B.katlar[1].pencere.map(function (o) { return [+o.gen.toFixed(2), +o.y0.toFixed(2), +o.y1.toFixed(2)]; }); R.dis = B.katlar[0].kapi.filter(function (o) { return o.dis; }).length;'), K = r.d.kat;
    assert.deepEqual(K.map((k) => k.ad), ['Zemin kat', '1. kat', '2. kat']); assert.deepEqual(r.H, [3, 3, 2.8]); assert.equal(r.sub, .45); assert.deepEqual([r.cati, r.mahya], ['kirma', 1.6]);
    K.forEach((k) => { assert.ok(k.hat[0] > 76 && k.hat[0] < 84, k.ad + ' ' + k.hat); assert.deepEqual(k.mahal.map((m) => m[0]).sort(), ['Mutfak', 'Salon', 'Yatak Odası']); assert.equal(k.pencere, 3, k.ad + ' pencere'); assert.equal(k.kapi, k.ad === 'Zemin kat' ? 3 : 2, k.ad + ' kapı'); });
    r.pen.forEach((p) => assert.ok(Math.abs(p[2] - p[1] - 1.3) < .02 && Math.abs(p[2] - 2.2) < .02, String(p))); assert.equal(r.dis, 1);
  });
  ta('B12 galeri ve çatı ekranda: boşluk iki katı birleştirir, korkuluk düşmeyi önler; kırma çatı seçilince mahya yüksekliği eklenir, seçim projede kalır', async () => {
    const r = await kos('', `var d = dxfCokKat(), yp = YAPI.oner(d); d.yapi = yp; yp.cati = { tip: 'duz' }; yp.sub = 0; var k1 = YAPI.kur(d, yp).katlar[1], s = k1.mahal.filter(function (m) { return m.ad === 'Salon'; })[0], b = YAPI.kutu(s.p), T = yp.katlar[1].taban, g = function (x, z) { return [x / yp.k + T[0], -z / yp.k + T[1]]; }; yp.katlar[1].duz = [{ i: 'galeri', a: g(b[0] + 1.6, b[1] + 1.2), b: g(b[2] - 1.2, b[3] - 1.2) }];
      CAD.uc3b.gez(d); for (var i = 0; i < 700 && !(YAPI.acik() && YAPI.acik().V) && !document.querySelector('.c3'); i++) await bekle(200); R.gl = !!(YAPI.acik() && YAPI.acik().V); if (R.gl) { var V = YAPI.acik().V, K = V.B.katlar[1], q = YAPI.kutu(K.bosAlan[0]), cz = (q[1] + q[3]) / 2; document.querySelector('[data-mod=yuru]').click(); V.R.setPixelRatio(.2); R.zemin = [V.zeminBul((q[0] + q[2]) / 2, K.y + 1, cz), V.zeminBul(q[0] - .8, K.y + 1, cz)].map(function (v) { return +(v - K.y).toFixed(2); });
        V.yerles([q[0] - .9, cz], K.y, 0); V.oyuncu.yaw = -Math.PI / 2; V.tus.w = true; for (i = 0; i < 200; i++) V.yuruAdim(1 / 60); V.tus.w = false; R.dustu = V.oyuncu.p.y < K.y - .5; R.ilerledi = +(V.oyuncu.p.x - q[0]).toFixed(2);
        document.querySelector('[data-mod=maket]').click(); document.querySelector('[data-ct=kirma]').click(); await bekle(300); for (i = 0; i < 300 && !(YAPI.acik() && YAPI.acik().V); i++) await bekle(200); R.mahya = YAPI.acik().V.B.mahya; R.tip = d.yapi.cati.tip; YAPI.acik().kapat(); }`);
    if (!r.gl) { console.log('        (WebGL2 yok: ATLANDI)'); return; }
    assert.ok(r.zemin[0] < -2 && Math.abs(r.zemin[1]) < .05, 'boşlukta döşeme var: ' + r.zemin); assert.equal(r.dustu, false); assert.ok(r.ilerledi < 0 && r.ilerledi > -.6, 'korkuluğa kadar yürür: ' + r.ilerledi); assert.ok(r.mahya > .8); assert.equal(r.tip, 'kirma');
  });
  ta('B5 gezinti: sokaktan girilir, merdivenle 1. kata yürüyerek çıkılır; kata inince kişi o katta kalır; geri dönünce kapanır', async () => {
    const r = await kos('', `CAD.uc3b.gez(CAD.uc3b.ornekYap('apartman')); for (var i = 0; i < 700 && !(YAPI.acik() && YAPI.acik().V) && !document.querySelector('.c3'); i++) await bekle(200); R.gl = !!(YAPI.acik() && YAPI.acik().V); if (R.gl) { var V = YAPI.acik().V, o = V.oyuncu; document.querySelector('[data-mod=yuru]').click(); V.R.setPixelRatio(.2);
      var git = function (x, z, n) { for (var i = 0; i < n; i++) { var dx = x - o.p.x, dz = z - o.p.z; if (Math.hypot(dx, dz) < .12) break; o.yaw = Math.atan2(-dx, -dz); V.tus.w = true; V.yuruAdim(1 / 60); } V.tus.w = false; };
      V.girisGit(); R.dis = V.yerBilgi().icerde; [[0, 6, 600], [0, 1.5, 600], [0, -.4, 600], [-.1, -.8, 400]].forEach(function (g) { git(g[0], g[1], g[2]); }); R.ic = V.yerBilgi(); [[0, -5.2, 900], [-1.3, -5.2, 500], [-1.3, -.6, 900], [-1.4, -.4, 100]].forEach(function (g) { git(g[0], g[1], g[2]); }); R.ust = V.yerBilgi();
      R.in = [0, 1, 2, 3].map(function (i) { V.kataGit(i); for (var j = 0; j < 40; j++) V.yuruAdim(1 / 60); return V.yerBilgi().i; });
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await bekle(200); R.kapandi = !document.querySelector('.y3'); }`);
    if (!r.gl) { console.log('        (WebGL2 yok: ATLANDI)'); return; }
    assert.equal(r.dis, false); assert.equal(r.ic.icerde, true); assert.equal(r.ic.i, 0); assert.equal(r.ust.i, 1, JSON.stringify(r.ust)); assert.deepEqual(r.in, [0, 1, 2, 3]); assert.equal(r.kapandi, true);
  });
  ta('B6 DXF\'te önce sorar: "Hangi plan hangi kat?" 4 kat önerir, Vazgeç hiçbir şey kaydetmez', async () => {
    const r = await kos('', `var d = dxfApartman(); CAD.uc3b.gez(d); await bekle(600); var k = document.querySelector('.y3-kr'); R.b = k && k.textContent; R.dug = k && k.querySelector('[data-t]').textContent; Array.prototype.filter.call(k.querySelectorAll('button'), function (b) { return /Vazgeç/.test(b.textContent); })[0].click(); await bekle(300); R.kap = !document.querySelector('.y3-kr'); R.yapi = !!d.yapi;`);
    assert.match(r.b, /Hangi plan hangi kat/); assert.match(r.dug, /4 katlı binayı kur/); assert.equal(r.kap, true); assert.equal(r.yapi, false);
  });
  /* 25.12.2026: L ve döner merdiven, jüri paftası */
  ta('B13 L ve döner merdiven: CAD nesnesi 3B\'de üst kata yürünür; ayrı çizgilerden ve "ters" yönle de tanınır; aynalama yönü çevirir', async () => {
    const r = await kos('', `var C = CAD, cins = [{ tur: 'l', x: 120, y: 120 }, { tur: 'l', x: 120, y: 420, ters: true }, { tur: 'l', x: 120, y: 120, kama: true }, { tur: 'sarmal', x: 400, y: 400, gen: 85, bos: 16, g: 26 }], bina = function (m, coz) { var d = C.yeniBelge({ ad: 'x', profil: 'temel', birim: 'cm' }), dik = function (x, y, w, h) { C.ekle(d, { tip: 'pline', k: 'DUVAR', kapali: true, p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }); }; ['DUVAR', 'MERDIVEN'].forEach(function (n) { d.katman.push({ ad: n, renk: '#ccc', tip: 'surekli', kal: .2, gorunur: true, kilit: false }); }); dik(0, 0, 1300, 20); dik(0, 880, 1300, 20); dik(0, 20, 20, 860); dik(1280, 20, 20, 860); m = Object.assign({ tip: 'merdiven', k: 'MERDIVEN', n: 17, g: 28, r: 300 / 17, gen: 100, bos: 0, a: 0 }, m); if (coz) C.acil(d, m).forEach(function (q) { q = JSON.parse(JSON.stringify(q)); delete q.id; if (q.tip !== 'dolgu') C.ekle(d, q); }); else C.ekle(d, m); return d; };
      R.cizgi = cins.map(function (m) { var d = bina(m, 1), q = YAPI.kur(d, YAPI.oner(d)).katlar[0].merdiven; return q.map(function (z) { return z.tur + (z.kama ? '+kama' : ''); }).join(); });
      var a = { tip: 'merdiven', tur: 'l', x: 0, y: 0, n: 17, g: 28, r: 17, gen: 100, bos: 0, a: 0 }; a = C.aynala(a, 0, 0, 0, 10) || a; R.ters = !!a.ters;
      var d2 = C.yeniBelge({ ad: 'M', profil: 'mimari', birim: 'cm' }); [0, 1].forEach(function (i) { var X = i * 2000; C.ekle(d2, { tip: 'duvar', k: '0', p: [[X, 0], [X + 1200, 0], [X + 1200, 800], [X, 800]], kal: 20, kapali: true, hiza: 'orta' }); }); [{ tur: 'l', x: 120, y: 120 }, { tur: 'sarmal', x: 750, y: 500, gen: 85, bos: 16, g: 26 }].forEach(function (m) { C.ekle(d2, Object.assign({ tip: 'merdiven', k: '0', n: 17, g: 28, r: 300 / 17, gen: 100, bos: 0, a: 0 }, m)); });
      d2.yapi = { katlar: [0, 1].map(function (i) { return { ad: i ? '1. kat' : 'Zemin kat', bolge: [i * 2000 - 100, -100, i * 2000 + 1300, 900], taban: [i * 2000 + 600, 400], H: 3, tekrar: 1 }; }), cati: 'duz', malz: {}, sinif: {} };
      YAPI.ac(d2); for (var i = 0; i < 400 && !(YAPI.acik() && YAPI.acik().V); i++) await bekle(200); R.gl = !!(YAPI.acik() && YAPI.acik().V); if (R.gl) { var V = YAPI.acik().V, o = V.oyuncu; document.querySelector('[data-mod=yuru]').click(); V.R.setPixelRatio(.2); R.cik = V.B.katlar[0].merdiven.map(function (m) { var yol = YAPI.merdivenYol(m); V.yerles(yol[0], V.B.katlar[0].y, 0); var ck = YAPI.merdivenCikis(m), or = ck[Math.floor(ck.length / 2)]; if (ck.length === 2) or = [(ck[0][0] + ck[1][0]) / 2, (ck[0][1] + ck[1][1]) / 2]; var so = yol[yol.length - 1], u = Math.hypot(or[0] - so[0], or[1] - so[1]) || 1; yol.concat([or, [or[0] + (or[0] - so[0]) / u * .5, or[1] + (or[1] - so[1]) / u * .5]]).forEach(function (g) { for (var i = 0; i < 300; i++) { var dx = g[0] - o.p.x, dz = g[1] - o.p.z; if (Math.hypot(dx, dz) < .1) break; o.yaw = Math.atan2(-dx, -dz); V.tus.w = true; V.yuruAdim(1 / 60); } V.tus.w = false; }); return [m.tur, +(o.p.y - V.B.katlar[0].y).toFixed(2)]; }); YAPI.acik().kapat(); }`);
    assert.deepEqual(r.cizgi, ['l', 'l', 'l+kama', 'sarmal']); assert.equal(r.ters, true);
    if (!r.gl) { console.log('        (WebGL2 yok: yürüyüş ATLANDI)'); return; } r.cik.forEach((q) => assert.ok(Math.abs(q[1] - 3) < .06, JSON.stringify(r.cik)));
  });
  ta('B14 jüri paftası: aynı planlı katlar tek plan, standart ölçek, görünüm durumu bozulmaz, PDF kâğıt boyutu doğru, eklenen açı saklanır', async () => {
    const r = await kos('', `var d = CAD.uc3b.ornekYap('apartman'); YAPI.ac(d); for (var i = 0; i < 500 && !(YAPI.acik() && YAPI.acik().V); i++) await bekle(200); R.gl = !!(YAPI.acik() && YAPI.acik().V);
      var z = YAPI.juriPlanDuzen(4, 380, 120, 22, 14, 5, 5); R.olcek = z.o; R.sigar = 22 * 1000 / z.o <= z.hw && 14 * 1000 / z.o <= z.hh; var b = [-5, 0, -4, 5, 12, 4], s = YAPI.juriSigdir(.6, .2, 34, 1.5, b, .9); R.uzak = Math.hypot(s.c[0], s.c[2]) > 8;
      if (R.gl) { var A = YAPI.acik(), V = A.V, once = JSON.stringify([V.D.saat, V.D.ay, V.D.mod, V.D.kat, V.D.kesX, V.D.kesZ, V.D.cevre]); V.R.setPixelRatio(.2); document.querySelector('[data-jp]').click(); await bekle(200); document.querySelector('[data-k=boyut][data-v="A3"]').click(); for (i = 0; i < 900 && A.juri.bekliyor(); i++) await bekle(200); R.durum = once === JSON.stringify([V.D.saat, V.D.ay, V.D.mod, V.D.kat, V.D.kesX, V.D.kesZ, V.D.cevre]);
        document.querySelector('[data-ek]').click(); R.gizli = getComputedStyle(A.juri.kok).display === 'none'; document.querySelector('.y3-jb input').value = 'Bahçe'; document.querySelector('.y3-jb .t').click(); document.querySelector('.y3-jb [data-d]').click(); R.geri = getComputedStyle(A.juri.kok).display !== 'none'; R.kare = d.yapi.juri.kare.map(function (q) { return q.ad; }); A.juri.kapat(); R.kapandi = !document.querySelector('.y3-jp') && !document.querySelector('.y3-jb'); A.kapat(); }
      var c = document.createElement('canvas'); c.width = 420; c.height = 297; c.getContext('2d').fillRect(0, 0, 9, 9); var by = Uint8Array.from(atob(c.toDataURL('image/jpeg').split(',')[1]), function (q) { return q.charCodeAt(0); }), pdf = YAPI.juriPdf(by, 420, 297, 420, 297), me = new TextDecoder('latin1').decode(pdf instanceof Blob ? await pdf.arrayBuffer() : pdf); R.kutu = (/MediaBox \\[([^\\]]+)/.exec(me) || [])[1]; R.xref = +(/startxref\\s+(\\d+)/.exec(me) || [])[1] === me.lastIndexOf('xref', me.indexOf('startxref') - 1);`);
    assert.ok([20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000].includes(r.olcek)); assert.equal(r.sigar, true); assert.equal(r.uzak, true); assert.equal(r.kutu, '0 0 1190.55 841.89'); assert.equal(r.xref, true);
    if (!r.gl) { console.log('        (WebGL2 yok: ATLANDI)'); return; }
    assert.equal(r.durum, true, '3B görünüm durumu geri gelmedi'); assert.equal(r.gizli, true, 'açı eklerken stüdyo gizlenir'); assert.equal(r.geri, true); assert.deepEqual(r.kare, ['Bahçe']); assert.equal(r.kapandi, true);
  });
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } }
  console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
  if (kal) process.exitCode = 1;
})();
