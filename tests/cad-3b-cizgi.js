/* ==========================================================================
   ACADEX CAD — ÇİZGİDEN 3B (tests/cad-3b-cizgi.js), 13.12.2026

   NEDEN VAR: "Bu projede (DXF yemekhane) 3B gezinme olmuyor; her projede 3B gezelim." cad/cad-3b.js artık DUVAR nesnesi
   olmayan çizimlerde (DXF/DWG) plan çizgilerinden sahne kurar (insaCizgi). Bu dosya sentetik bir DXF yemekhanesiyle:
   katman sınıfları, duvar çifti / eğri duvar / kolon taraması / pencere / kapı kanadı / mobilya bloğu, bölge (ekrandaki plan),
   birim kestirimi (yanlış beyan edilen birim), katman adı olmayan (0) çizimler, içeride başlangıç ve çarpışma,
   ayrıca 60 paftalık çizimde süreyi denetler. Gerçek Chrome gerekir (yoksa ATLANDI).
   Çalıştır: node tests/cad-3b-cizgi.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0; const bekleyen = [];
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const ta = (ad, fn) => bekleyen.push([ad, fn]);
const js = read('cad/cad-3b.js');

t('A1 DUVAR nesnesi yoksa çizgiden kurulur; bölge seçim ya da ekran; sınıflar katman + blok adından', () => {
  assert.match(js, /if \(!\(o && o\.mimari\) && !mimariVar\(d\)\) return insaCizgi\(d, o\)/);
  assert.match(js, /BOLGE = C\.G\.kapsam\(d, secL\)/); assert.match(js, /U\.wx\(0\), U\.wy\(U\.h\)/);
  assert.match(js, /insaCizgi: insaCizgi, sinifBul: sinifBul/);
});

/* sentetik DXF yemekhanesi (mm; A-WALL çift çizgi, A-GLAZ, S-COLS tarama, A-FURN masalar, KITC-002 bloğu, DOOR-100 bloğu, yazı/ölçü/aks, eğri duvar) */
const URET = "/* sentetik DXF benzeri yemekhane: mm, katmanlar, bloklar; ikinci pafta uzakta */\nwindow.dxfYap = function (o) {\n  o = o || {}; var C = window.CAD, d = C.yeniBelge({ profil: 'mimari' }); d.birim = o.birim || 'mm'; var K = o.tek ? '0' : null;\n  var kat = function (ad) { ad = K || ad; if (!C.katman(d, ad)) d.katman.push({ ad: ad, renk: '#C8CDD6', tip: 'surekli', kal: .25, gorunur: true, kilit: false }); return ad; };\n  var L = function (k, x1, y1, x2, y2) { C.ekle(d, { tip: 'line', k: kat(k), x1: x1, y1: y1, x2: x2, y2: y2 }); };\n  var ofs = o.ofs || [0, 0], X = function (x) { return x + ofs[0]; }, Y = function (y) { return y + ofs[1]; };\n  /* yatay duvar: y alt yüz, t kalınlık, boşluklar [x0,x1] */\n  var parcala = function (a, b, gaps) { var iv = [[a, b]]; gaps.forEach(function (g) { var y = []; iv.forEach(function (q) { if (g[1] <= q[0] || g[0] >= q[1]) { y.push(q); return; } if (g[0] > q[0]) y.push([q[0], g[0]]); if (g[1] < q[1]) y.push([g[1], q[1]]); }); iv = y; }); return iv; };\n  var wH = function (y, x0, x1, t, gaps) { parcala(x0, x1, gaps).forEach(function (q) { L('A-WALL', X(q[0]), Y(y), X(q[1]), Y(y)); L('A-WALL', X(q[0]), Y(y + t), X(q[1]), Y(y + t)); }); gaps.forEach(function (g) { L('A-WALL', X(g[0]), Y(y), X(g[0]), Y(y + t)); L('A-WALL', X(g[1]), Y(y), X(g[1]), Y(y + t)); }); };\n  var wV = function (x, y0, y1, t, gaps) { parcala(y0, y1, gaps).forEach(function (q) { L('A-WALL', X(x), Y(q[0]), X(x), Y(q[1])); L('A-WALL', X(x + t), Y(q[0]), X(x + t), Y(q[1])); }); gaps.forEach(function (g) { L('A-WALL', X(x), Y(g[0]), X(x + t), Y(g[0])); L('A-WALL', X(x), Y(g[1]), X(x + t), Y(g[1])); }); };\n  var W = 20000, Hh = 12000, t = 250;\n  var pen = [[2000, 3800], [5000, 6800], [8000, 9800], [11000, 12800]];\n  wH(0, 0, W, t, [[9000, 11000]]);            /* güney: giriş 2 m */\n  wH(Hh - t, 0, W, t, pen);                   /* kuzey: 4 pencere */\n  wV(0, t, Hh - t, t, []); wV(W - t, t, Hh - t, t, [[5000, 6000]]);\n  wV(14000, t, Hh - t, 100, [[5500, 6500]]);  /* mutfak bölmesi, kapı 1 m */\n  pen.forEach(function (g) { [Hh - t + 80, Hh - t + 170].forEach(function (y) { L('A-GLAZ', X(g[0]), Y(y), X(g[1]), Y(y)); }); });\n  /* kolon taraması */\n  [[5000, 4000], [10000, 4000], [5000, 8000], [10000, 8000]].forEach(function (c) { C.ekle(d, { tip: 'hatch', k: kat('S-COLS'), sinir: [[[X(c[0] - 200), Y(c[1] - 200)], [X(c[0] + 200), Y(c[1] - 200)], [X(c[0] + 200), Y(c[1] + 200)], [X(c[0] - 200), Y(c[1] + 200)]]], desen: 'KATI', aci: 0, olcek: 1 }); });\n  /* masalar */\n  for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { var x = 1500 + i * 3000, y = 2000 + j * 3000; C.ekle(d, { tip: 'pline', k: kat('A-FURN'), kapali: true, p: [[X(x), Y(y)], [X(x + 1800), Y(y)], [X(x + 1800), Y(y + 800)], [X(x), Y(y + 800)]] }); }\n  /* mutfak tezgahı bloğu */\n  d.bloklar = d.bloklar || {}; d.bloklar['KITC-002'] = { ad: 'KITC-002', baz: [0, 0], v: [{ tip: 'pline', k: '0', kapali: true, p: [[0, 0], [4000, 0], [4000, 700], [0, 700]] }, { tip: 'line', k: '0', x1: 0, y1: 350, x2: 4000, y2: 350 }] };\n  C.ekle(d, { tip: 'insert', k: kat('A-EQPM'), blok: 'KITC-002', x: X(15000), y: Y(10500), s: 1, a: 0 });\n  /* kapı bloğu: kanat dikdörtgeni + yay */\n  d.bloklar['DOOR-100'] = { ad: 'DOOR-100', baz: [0, 0], v: [{ tip: 'pline', k: '0', kapali: true, p: [[0, 0], [40, 0], [40, 1000], [0, 1000]] }, { tip: 'arc', k: '0', cx: 0, cy: 0, r: 1000, a1: 0, a2: 90 }] };\n  C.ekle(d, { tip: 'insert', k: kat('A-DOOR'), blok: 'DOOR-100', x: X(14100), y: Y(5500), s: 1, a: 0 });\n  /* yazı, ölçü, aks (yok sayılır) */\n  C.ekle(d, { tip: 'text', k: kat('A-ANNO-TEXT'), x: X(6000), y: Y(6000), h: 300, m: 'YEMEKHANE', a: 0 });\n  C.ekle(d, { tip: 'line', k: kat('S-GRID'), x1: X(-2000), y1: Y(4000), x2: X(22000), y2: Y(4000) });\n  C.ekle(d, { tip: 'dim', k: kat('A-DIMS'), t: 'lin', p1: [X(0), Y(0)], p2: [X(W), Y(0)], off: -1500, yon: 'y' });\n  /* eğri duvar: kuzeydoğu köşesinde yarım daire çıkıntı */\n  C.ekle(d, { tip: 'arc', k: kat('A-WALL'), cx: X(17000), cy: Y(-3000), r: 2000, a1: 180, a2: 360 });\n  C.ekle(d, { tip: 'arc', k: kat('A-WALL'), cx: X(17000), cy: Y(-3000), r: 2250, a1: 180, a2: 360 });\n  return d;\n};\n";

const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const kos = (govde) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'c3c-')); let c = null, zt = 0;
  const bit = (f, v) => { clearTimeout(zt); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    const dosya = path.join(kok, u); if (!dosya.startsWith(kok) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) { y.writeHead(404); return y.end(); }
    let veri = fs.readFileSync(dosya);
    if (u === '/cad/index.html') veri = Buffer.from(veri.toString('utf8').replace('</body>', `<script>${URET}
var R = {}, HATA = [], bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
addEventListener('error', function (e) { if (e.message && !/supabase/i.test(e.message)) HATA.push(e.message); });
(async function () { try { await bekle(400); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body>`));
    y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(veri);
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=0', '--window-size=1400,900', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/cad/index.html'], { stdio: 'ignore' });
    zt = setTimeout(() => bit(rej, new Error('120 sn içinde sonuç yok')), 120000);
  });
});
if (!CHROME) console.log('  ATLANDI  B Chrome testleri (Chrome yok)');
else {
  ta('B1 yemekhane: duvar çiftleri + eğri duvar, 4 kolon, 4 pencere, kapı kanadı, 13 mobilya; yazı/ölçü/aks yükseltilmez; birim mm', async () => {
    const r = await kos(`var d = dxfYap({}), s = CAD.uc3b.insaCizgi(d, {}); R.s = s.cizgi.sayac; R.birim = s.cizgi.birim; R.kat = s.cizgi.katman; R.kb = s.B.kutu;`);
    assert.deepEqual([r.s.duvar, r.s.egri, r.s.kolon, r.s.pencere, r.s.kapi, r.s.mobilya], [13, 1, 4, 4, 1, 13]); assert.equal(r.birim, 'mm');
    assert.equal(r.kat['A-ANNO-TEXT'], undefined); assert.equal(r.kat['S-GRID'], undefined); assert.equal(r.kat['A-WALL'], 'duvar');
    assert.ok(r.kb[2] - r.kb[0] > 19 && r.kb[2] - r.kb[0] < 24, 'genişlik metre ' + (r.kb[2] - r.kb[0]));
  });
  ta('B2 birim kestirimi: dosya "cm" dese de duvar kalınlıklarından mm okunur; katmansız (0) çizimde de duvarlar bulunur', async () => {
    const r = await kos(`var a = CAD.uc3b.insaCizgi(dxfYap({ birim: 'cm' }), {}); R.a = [a.cizgi.birim, a.cizgi.olcekDegisti, a.duvar];
      var b = CAD.uc3b.insaCizgi(dxfYap({ tek: true }), {}); R.b = [b.cizgi.sayac.duvar, b.cizgi.sayac.kolon];`);
    assert.deepEqual(r.a, ['mm', true, 13]); assert.ok(r.b[0] >= 13 && r.b[1] === 4, JSON.stringify(r.b));
  });
  ta('B3 bölge: ekranda görünen plan yükseltilir, uzaktaki ikinci pafta girmez; 3B penceresi bilgiyi yazar', async () => {
    const r = await kos(`var C = CAD, U = CUI, d = dxfYap({}), d2 = dxfYap({ ofs: [100000, 0] }); d2.v.forEach(function (v) { v.id = null; C.ekle(d, v); }); CAPP.belgeAc(d); await bekle(700);
      U.yakinlas([-3000, -6000, 23000, 13000], 1.1); await bekle(900); C.uc3b.ac(); R.bilgi = document.querySelector('[data-c3-bilgi]').textContent; document.querySelector('[data-c3-kapat]').click();
      R.hepsi = C.uc3b.insaCizgi(d, {}).cizgi.sayac.duvar;`);
    assert.match(r.bilgi, /Plan çizgilerinden · 13 duvar · 4 kolon · 4 pencere/); assert.equal(r.hepsi, 26);
  });
  ta('B4 gezinti: başlangıç bina içinde (dört yönde duvar), kuzeye yürüyen duvarı geçemez', async () => {
    const r = await kos(`var s = CAD.uc3b.insaCizgi(dxfYap({}), {}), b = s.baslangic, k = s.B.kutu; R.b = b; R.ic = !!b && b[0] > k[0] && b[0] < k[2] && b[1] > k[1] && b[1] < k[3];
      var son = CAD.uc3b.yuruYol(s.B.carp, b[0], b[1], b[0], b[1] - 40); R.dur = son[1] > b[1] - 40 + 1;`);
    assert.equal(r.ic, true); assert.equal(r.dur, true);
  });
  ta('B6 maket gezinmesi: oklar kaydırır, +/− yakınlaştırır; çift tık oraya iner (içeride gez); içeride çift tık oraya yürür; M ve düğme konumu taşır', async () => {
    const r = await kos(`var C = CAD; CAPP.belgeAc(dxfYap({})); await bekle(700); var a = C.uc3b.ac(); await bekle(1800); var d0 = a.durum();
      var tus = function (k, ms) { dispatchEvent(new KeyboardEvent('keydown', { key: k })); return bekle(ms).then(function () { dispatchEvent(new KeyboardEvent('keyup', { key: k })); }); };
      await tus('ArrowUp', 500); await tus('-', 300); var d1 = a.durum(); R.kay = Math.hypot(d1.kam.tx - d0.kam.tx, d1.kam.tz - d0.kam.tz) > .5; R.uzak = d1.kam.dist > d0.kam.dist;
      var tv = a.kok.querySelector('canvas'), rc = tv.getBoundingClientRect(); tv.dispatchEvent(new MouseEvent('dblclick', { clientX: rc.left + rc.width / 2, clientY: rc.top + rc.height / 2, bubbles: true })); await bekle(100);
      var d2 = a.durum(); R.indi = d2.mod === 'yuru' && Math.hypot(d2.yuru.x - d1.kam.tx, d2.yuru.z - d1.kam.tz) < 6;
      tv.dispatchEvent(new MouseEvent('dblclick', { clientX: rc.left + rc.width / 2, clientY: rc.top + rc.height * .85, bubbles: true })); await bekle(1200); var d3 = a.durum(); R.yurudu = Math.hypot(d3.yuru.x - d2.yuru.x, d3.yuru.z - d2.yuru.z) > .3;
      await tus('m', 50); var d4 = a.durum(); R.maket = d4.mod === 'maket' && Math.abs(d4.kam.tx - d3.yuru.x) < .01; a.kapat();`);
    assert.deepEqual([r.kay, r.uzak, r.indi, r.yurudu, r.maket], [true, true, true, true, true]);
  });
  ta('B5 hız: 60 paftalık (4 bin nesne) çizim 2,5 sn altında kurulur', async () => {
    const r = await kos(`var C = CAD, d = dxfYap({}); for (var i = 1; i < 60; i++) { var e = dxfYap({ ofs: [(i % 8) * 25000, Math.floor(i / 8) * 20000] }); e.v.forEach(function (v) { v.id = null; C.ekle(d, v); }); }
      var t0 = performance.now(), s = C.uc3b.insaCizgi(d, {}); R.ms = performance.now() - t0; R.duvar = s.duvar;`);
    assert.equal(r.duvar, 780); assert.ok(r.ms < 2500, r.ms + ' ms');
  });
}
(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 20).join('\n        ')); } }
  console.log('\n' + gec + ' test gecti' + (kal ? ' (' + kal + ' BASARISIZ)' : ''));
  process.exitCode = kal ? 1 : 0;
})();
