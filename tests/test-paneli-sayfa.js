/* ==========================================================================
   ACADEX — TEST PANELİ: KAYDIN SAYFASINA GİT (tests/test-paneli-sayfa.js), 05.12.2026

   NEDEN VAR: kayıtta "Sayfa: Kids · Oyunlar" yazıyordu ama o ekrana elle gidiliyordu (okul kodu, sınıf, çocuk, konu, durak).
   Artık sayfa adı bağlantı: panel.html → sayfaYol, Kids tarafı kids-test.js (?git=1) → kids-app.js testGit. Korunanlar:
     - listedeki her sayfanın bağlantısı var ve dosyası yerinde; kayda yazılmış yabancı adres bağlantı olmaz
     - Kids'te doğrudan o konu/durak açılır; ekipte olmayana normal giriş çıkar; cihazdaki oturuma ve çocuk listesine dokunulmaz
   Çalıştırma:  node tests/test-paneli-sayfa.js      (B bölümü Chrome ister; yoksa ATLANDI)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const panel = read('panel.html');
const yol = new Function(panel.slice(panel.indexOf('/* SAYFA YOL başı */'), panel.indexOf('/* SAYFA YOL sonu */')) + '; return sayfaYol;')();
const al = (page, adres) => yol({ page, detail: adres ? { adres } : {} });

test('A1 listedeki her sayfanın bağlantısı var, dosyası yerinde (yalnız "Genel" hariç)', () => {
  const PAGES = new Function(/var PAGES = \[[\s\S]*?\];/.exec(panel)[0] + ' return PAGES;')(); assert.ok(PAGES.length > 30);
  for (const p of PAGES) {
    const y = al(p); if (p === 'Genel') { assert.equal(y, ''); continue; }
    const d = y.split(/[?#]/)[0]; assert.ok(y[0] === '/' && fs.existsSync(path.join(ROOT, d, d.endsWith('/') ? 'index.html' : '')), p + ' → ' + y);
    const h = /^\/dashboard\.html#(.+)$/.exec(y); if (h) assert.ok(read('dashboard.html').includes('id="' + h[1] + '-view"') || /studylab|medlab/.test(h[1]), p + ': sekme yok ' + h[1]);
  }
  const L = new Function(/var LISTE = \[[\s\S]*?\];/.exec(read('kids/assets/kids-test.js'))[0] + ' return LISTE;')(); for (const p of L) assert.match(al(p), /^\/kids\//, p);
});
test('A2 kayda düşen adres ayrıntıyı taşır: Kids konu/durak/yaş, açık lab, dashboard sekmesi', () => {
  assert.equal(al('Kids · Oyunlar', 'kids/#oyna · ekran=konu · konu=toys · durak=karisik · yaş=minik'), '/kids/?git=1&ekran=konu&konu=toys&durak=karisik&yas=minik#oyna');
  assert.equal(al('Kids · Oyunlar', 'kids/#oyna · ekran=konu · konu=toys · durak=park · yaş=kasif · paket=2 · madalya=2 · oyun=golge'), '/kids/?git=1&ekran=konu&konu=toys&durak=park&yas=kasif&paket=2&madalya=2&oyun=golge#oyna');
  assert.equal(al('Kids · Konu penceresi', 'kids/#oyna · ekran=harita · konu=places · yaş=minik'), '/kids/?git=1&ekran=harita&konu=places&yas=minik&pencere=1#oyna');
  assert.equal(al('Kids · Albüm', 'kids/#oyna · ekran=harita · konu=places · yaş=minik'), '/kids/?git=1&ekran=album&yas=minik#oyna');
  assert.equal(al('Kids · Genel', 'kids/#ogretmen'), '/kids/#ogretmen'); assert.equal(al('Kids · Giriş', 'kids/#oyna · ekran=giris'), '/kids/#oyna');
  assert.equal(al('Anatomi Lab', 'dashboard.html#medlab · labs/anatomi/index.html#diz'), '/labs/anatomi/index.html#diz'); assert.equal(al('Genel', 'dashboard.html#docs'), '/dashboard.html#docs');
  assert.equal(al('CAD Atölye', 'cad/atolye/#ders'), '/cad/atolye/#ders');
});
test('A3 yabancı ya da bozuk adres bağlantı olmaz', () => {
  for (const a of ['javascript:alert(1)', 'https://evil.com/x', '../x', 'a//evil.com', 'x"onclick="y', 'a b']) assert.equal(al('Genel', a), '', a);
  assert.equal(al('Genel', '//evil.com'), '/evil.com', 'site içinde kalır'); assert.equal(al('Kids · Oyunlar', 'kids/#oyna · ekran=konu · konu=a&b · durak="x'), '/kids/?git=1&ekran=konu#oyna');
  assert.equal(al('Anatomi Lab', 'dashboard.html#medlab · labs/anatomi/../../x'), '/labs/anatomi/index.html');
});

const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
/* her adres aynı kökten çerçevede açılır; dış ağ kapalı */
const SUR = (L) => `<!doctype html><meta charset="utf-8"><body><script>
var bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, olana = async function (f, ad) { for (var t = 0; t < 12000; t += 50) { try { var v = f(); if (v) return v; } catch (e) {} await bekle(50); } throw new Error('olmadı: ' + ad); };
(async function () { var R = [], hata = ''; try { for (var x of ${JSON.stringify(L)}) {
  localStorage.clear(); if (x.ekip) { localStorage.setItem('sb-yrcdvcsowblzmkpbmkut-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'x', expires_at: 9999999999, user: { id: 'u', email: 'a@t.dev' } })); localStorage.setItem('acadex.kids.ekip', 'a@t.dev'); }
  var f = document.createElement('iframe'); f.style.cssText = 'width:390px;height:800px'; f.src = x.yol; document.body.appendChild(f); var W = null;
  await olana(function () { W = f.contentWindow; return W.KIDS_APP && W.document.querySelector('.ka-giris'); }, 'giriş ' + x.yol);
  if (!x.ekip) { await bekle(800); R.push({ basla: !!W.document.querySelector('[data-basla]'), yazi: W.document.querySelector('.ka-giris').innerText }); f.remove(); continue; }
  var b = await olana(function () { return W.document.querySelector('[data-basla]'); }, 'başla ' + x.yol), yazi = W.document.querySelector('.ka-giris').innerText; b.click(); await bekle(700);
  R.push({ yazi: yazi, sayfa: W.ACADEX_TEST_SAYFA.bul(), adres: W.ACADEX_TEST_SAYFA.adres(), ls: Object.keys(localStorage).filter(function (k) { return /oturum|cihaz/.test(k); }) }); f.remove();
} } catch (e) { hata = String(e && e.stack || e); } fetch('/sonuc', { method: 'POST', body: JSON.stringify({ R: R, hata: hata }) }); })();
</script>`;
const kos = (L) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tps-')); let c = null, t = 0;
  const bit = (f, v) => { clearTimeout(t); srv.close(); srv.closeAllConnections(); c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); };
  const srv = http.createServer((q, y) => {
    if (q.url === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata) bit(rej, new Error(r.hata)); else bit(res, r.R); }); return; }
    if (q.url === '/') { y.writeHead(200, { 'content-type': TUR['.html'] }); return y.end(SUR(L)); }
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; if (/sw\.js$/.test(u)) { y.writeHead(404); return y.end(); }
    fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { y.writeHead(404); return y.end(); } y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(b); });
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--remote-debugging-port=0', '--window-size=900,900', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/'], { stdio: 'ignore' });
    t = setTimeout(() => bit(rej, new Error('90 sn içinde sonuç yok')), 90000);
  });
});
if (!CHROME) console.log('  ATLANDI  B Chrome testi (Chrome yok)');
else test('B1 Kids: bağlantı o konuyu, durağı ve pencereyi açar; ekipte olmayana normal giriş; çocuk kaydına dokunulmaz', async () => {
  const A = ['kids/#oyna · ekran=konu · konu=toys · durak=karisik · yaş=minik · paket=1 · madalya=1', 'kids/#oyna · ekran=konu · konu=toys · durak=park · yaş=kasif · paket=2 · madalya=2 · oyun=golge'];
  const P = [['Kids · Oyunlar', A[0]], ['Kids · Oyunlar', A[1]], ['Kids · Konu penceresi', 'kids/#oyna · ekran=harita · konu=places · yaş=minik'], ...['Kids · Kitaplık', 'Kids · Resim yap', 'Kids · Kelimelerim', 'Kids · Dolabım', 'Kids · Albüm', 'Kids · Daha fazlası', 'Kids · Veli köşesi'].map((p) => [p, 'kids/#oyna · ekran=harita · yaş=minik'])];
  const L = P.map((p) => ({ yol: al(p[0], p[1]), ekip: true })); L.push({ yol: L[0].yol, ekip: false }, { yol: '/kids/?git=1&ekran=konu&konu=__proto__&yas=constructor#oyna', ekip: true });
  const r = await kos(L); P.forEach((p, i) => { assert.equal(r[i].sayfa, p[0], L[i].yol); assert.deepEqual(r[i].ls, [], 'örnek çocuk cihaza yazılmaz'); });
  assert.equal(r[0].adres, A[0], 'gidilen yer kayıttaki adresle aynı'); assert.equal(r[1].adres, A[1]); assert.match(r[0].yazi, /Toys · Karışık/);
  assert.equal(r[P.length].basla, false); assert.match(r[P.length].yazi, /Okul kodu/); assert.equal(r[P.length + 1].sayfa, 'Kids · Harita', 'bozuk konu haritaya düşer');
});
summary();
