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
  const h = read('cad/index.html'), s = ['cad-3b.js', 'yapi/yapi-model.js', 'yapi/yapi-ornek.js', 'yapi/yapi-arayuz.js'].map((x) => h.indexOf('src="' + x));
  s.forEach((x, i) => assert.ok(x > 0 && (!i || x > s[i - 1]), String(s))); assert.doesNotMatch(h, /<script[^>]+yapi\/(uc|yapi-goruntu)\.js/);
});
t('A2 dış adres yok; three.js ve three-mesh-bvh lisansı pakette ve üçüncü taraf listesinde', () => {
  ['model', 'ornek', 'arayuz', 'goruntu', 'sahne', 'malzeme'].forEach((a) => assert.doesNotMatch(read('cad/yapi/yapi-' + a + '.js'), /https?:\/\//, a));
  assert.match(read('cad/yapi/uc.js'), /SPDX-License-Identifier: MIT/); assert.match(read('THIRD-PARTY-LICENSES.md'), /three-mesh-bvh/);
});
t('A3 yayın paketi cad/yapi/ dosyalarını alır, tools/cad-yapi/ dışarıda kalır', () => {
  const { neden } = require('../tools/cloudflare-paketle.js');
  if (!neden) return; fs.readdirSync(path.join(kok, 'cad/yapi')).forEach((a) => assert.equal(neden('cad/yapi/' + a, () => read('cad/yapi/' + a)), null, a));
  assert.notEqual(neden('tools/cad-yapi/uc.js', () => ''), null);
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
  ta('B2 aynı binanın duvar nesnesi olmayan DXF hâli: katlar yazıdan, odalar çizgiden bulunur; özgün modelle alan farkı ≤ %4', async () => {
    const r = await kos('', OZET + "R.o = ozet(CAD.uc3b.ornekYap('apartman')); R.d = ozet(dxfApartman());"); assert.equal(r.d.olcek, .001);
    assert.deepEqual(r.d.kat.map((k) => k.ad), r.o.kat.map((k) => k.ad));
    r.d.kat.forEach((k, i) => { const o = r.o.kat[i]; assert.ok(Math.abs(k.hat[0] - o.hat[0]) <= o.hat[0] * .04, k.ad + ' ' + k.hat + ' / ' + o.hat); assert.equal(k.balkon, o.balkon); assert.equal(k.pencere, o.pencere, k.ad + ' pencere'); assert.ok(k.kapi >= o.kapi * .6, k.ad + ' kapı ' + k.kapi + '/' + o.kapi); assert.equal(k.merdiven, 1); });
    const S = r.d.kat[1].mahal.filter((m) => /^Salon/.test(m[0])); assert.equal(S.length, 2); S.forEach((m) => assert.ok(Math.abs(m[1] - 22.6) < 1.5, String(m)));
    assert.equal(r.d.giris, true);
  });
  ta('B3 taranmış duvarlı DXF: tarama çizgileri duvar sayılmaz (dış duvar 25 cm kalır, oda adı zemin malzemesi olmaz)', async () => {
    const r = await kos('', "window.taramali = true; var d = dxfApartman(), B = YAPI.kur(d, YAPI.oner(d)), k = B.katlar[1]; R.n = d.v.length; R.hat = Math.abs(YAPI.alan(k.hat[0])); R.dis = k.duvar.filter(function (q) { return Math.abs(q.u[0]) > .9 && q.p[1] < -6; }).map(function (q) { return +q.t.toFixed(2); }); R.ad = k.mahal.map(function (m) { return m.ad; });");
    assert.ok(r.n > 15000); assert.ok(r.dis.length && r.dis.every((x) => x === .25), String(r.dis)); assert.ok(!r.ad.some((a) => /parke|seramik|mermer|fayans/i.test(a)), String(r.ad)); assert.ok(r.ad.some((a) => /^Çocuk Odası/.test(a)));
  });
  ta('B4 yemekhane benzeri DXF: ilgisiz çizgiler ve 7 plan arasından 3 kat, eğri cam cephe, kolonlar, masalar', async () => {
    const r = await kos('', OZET + 'R.d = ozet(dxfYemekhane());'); assert.deepEqual(r.d.kat.map((k) => k.ad), ['Zemin kat', '1. kat', '2. kat']);
    r.d.kat.forEach((k) => { assert.ok(k.hat[0] > 1020 && k.hat[0] < 1110, String(k.hat)); assert.equal(k.kolon, 10); assert.equal(k.mobilya, 18); assert.ok(k.cephe >= 6); assert.equal(k.merdiven, 1); assert.ok(k.mahal.some((m) => m[0] === 'Yemek Salonu')); });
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
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } }
  console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
  if (kal) process.exitCode = 1;
})();
