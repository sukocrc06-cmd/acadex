/* ==========================================================================
   tests/cad-3b.js — Acadex CAD · 3B maket ve gezinti, örnek projeler (12.12.2026)
   NEDEN VAR: "CAD'de çizilen projenin 3B'si olsa, gezebilsek" isteği. Bağımlılıksız WebGL2 görüntüleyici çizimdeki
   duvar/kapı/pencere/kolon/merdiven/mahal nesnelerinden sahne kurar; yürürken duvardan geçilmez, kapıdan geçilir.
   A) Statik + saf: yükleme sırası, komut, CDN/three.js yok; üçgenleme alanı, güneş konumu, çarpışma (vm)
   B) Gerçek Chrome (yoksa ATLANDI): örnek projeler açılır, bütün mahaller bulunur, kapı/pencere duvara oturur,
      yürüyüş duvardan geçmez kapıdan geçer, WebGL2 gerçekten çizer (swiftshader), Projeler penceresi, Esc kapatır
   Çalıştır: node tests/cad-3b.js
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
const js = read('cad/cad-3b.js');

/* --- A: statik --- */
t('A1 cad/index.html cad-3b.js\'i çekirdek ve cad-ek2.js\'ten sonra yükler', () => {
  const h = read('cad/index.html'), a = h.indexOf('cad-ek2.js'), b = h.indexOf('cad-3b.js');
  assert.ok(a > 0 && b > a);
});
t('A2 bağımlılık yok: three.js, CDN ya da modül içe aktarımı kullanılmaz; WebGL2 + gölge haritası', () => {
  assert.doesNotMatch(js, /three|cdn\.|import\s*\(|<script/i);
  assert.match(js, /getContext\('webgl2'/); assert.match(js, /sampler2DShadow/); assert.match(js, /DEPTH_COMPONENT24/);
});
t('A3 komut 3B (3D, GEZ, MAKET) mimari grupta; üst çubukta "3B gez"; Esc kapatır; hareket azaltmaya uyar', () => {
  assert.match(js, /ad: '3B', tr: '3B maket ve gezinti', kisa: \['3D', 'GEZ', 'MAKET'/);
  assert.match(js, /grup: 'mimari'/); assert.match(js, /3B gez/); assert.match(js, /e\.key === 'Escape'/); assert.match(js, /prefers-reduced-motion/);
});

/* --- A: saf işlevler (taklit CAD ile vm) --- */
const U3 = (() => {
  const win = { CAD: {}, CUI: null, CKOM: null, CAPP: null, console, Math, JSON, localStorage: { getItem: () => null, setItem() {} }, location: { search: '' }, URLSearchParams,
    document: { querySelector: () => null, getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} }, body: { classList: { add() {}, remove() {} } } },
    matchMedia: () => ({ matches: false }), setTimeout: () => 0 };
  win.window = win; vm.createContext(win); vm.runInContext(js, win); return win.CAD.uc3b;
})();
t('A4 üçgenleme: L biçimli ve içbükey odada üçgen alanları toplamı oda alanına eşit', () => {
  const alan = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a / 2); };
  [[[0, 0], [6, 0], [6, 3], [3, 3], [3, 5], [0, 5]], [[0, 0], [4, 0], [4, 4], [2, 1.5], [0, 4]], [[0, 0], [0, 5], [6, 5], [6, 0]]].forEach((P) => {
    const T = U3.ucgenle(P); let s = 0; T.forEach((u) => { s += alan([P[u[0]], P[u[1]], P[u[2]]]); });
    assert.equal(T.length, P.length - 2); assert.ok(Math.abs(s - alan(P)) < 1e-9, s + ' ≠ ' + alan(P));
  });
});
t('A5 güneş: enlem 39°, öğle yüksekliği Haziran ≈ 74°, Aralık ≈ 28°; sabah doğuda, kuzey açısı döndürür, gece ufuk altı', () => {
  const h6 = U3.gunes(6, 12, 0), h12 = U3.gunes(12, 12, 0);
  assert.ok(Math.abs(h6.yukseklik - 74.2) < 1.5, h6.yukseklik); assert.ok(Math.abs(h12.yukseklik - 27.8) < 1.5, h12.yukseklik);
  assert.ok(h6.yon[2] > 0, 'öğlen güneş güneyde (+z)');
  assert.ok(U3.gunes(6, 8, 0).yon[0] > 0, 'sabah doğu (+x)'); assert.ok(U3.gunes(6, 17, 0).yon[0] < 0, 'akşam batı');
  const r = U3.gunes(6, 12, 90); assert.ok(Math.abs(r.yon[2]) < .05 && Math.abs(r.yon[0]) > .2, 'kuzey 90° döndürülünce güney yönü eksen değiştirir');
  assert.equal(U3.gunes(12, 20, 0).gece, true);
});
t('A6 çarpışma: duvara doğru yürüyen kişi duvar yüzünden r kadar önce durur; boşluktan geçer', () => {
  const S = [[0, -5, 0, -0.45, .1], [0, 0.45, 0, 5, .1]];   /* x = 0'da duvar, ortada 90 cm boşluk */
  const a = U3.yuruYol(S, -3, -2, 3, -2); assert.ok(a[0] < 0 && a[0] > -.4, 'duvarın önünde durur: ' + a[0]);
  const b = U3.yuruYol(S, -3, 0, 3, 0); assert.ok(b[0] > 2.9, 'boşluktan geçer: ' + b[0]);
});

/* --- B: gerçek Chrome --- */
const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const kos = (sorgu, govde) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'c3-')); let c = null, zt = 0;
  const bit = (f, v) => { clearTimeout(zt); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    const dosya = path.join(kok, u); if (!dosya.startsWith(kok) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) { y.writeHead(404); return y.end(); }
    let veri = fs.readFileSync(dosya);
    if (u === '/cad/index.html') veri = Buffer.from(veri.toString('utf8').replace('</body>', `<script>
var R = {}, HATA = [], bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
addEventListener('error', function (e) { if (e.message) HATA.push(e.message); });
(async function () { try { await bekle(300); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body>`));
    y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(veri);
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=0', '--window-size=1280,800', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/cad/index.html' + (sorgu || '')], { stdio: 'ignore' });
    zt = setTimeout(() => bit(rej, new Error('90 sn içinde sonuç yok')), 90000);
  });
});
if (!CHROME) console.log('  ATLANDI  B Chrome testleri (Chrome yok)');
else {
  ta('B1 örnek projeler (dördü): bütün mahaller bulunur, alanlar makul, her kapı/pencere duvara oturur, sahne kurulur', async () => {
    const r = await kos('', `var U = CAD.uc3b; R.o = {}; Object.keys(U.ORNEK).forEach(function (k) { var d = U.ornekYap(k), s = U.insa(d), M = d.v.filter(function (v) { return v.tip === 'mahal'; });
      var A = d.v.filter(function (v) { return v.tip === 'kapi' || v.tip === 'pencere'; }), otur = A.filter(function (v) { var g = CAD.duvarNokta(d, v.duvar, v.s); return g && g.t - v.gen / 2 >= -1 && g.t + v.gen / 2 <= g.q.l + 1; }).length;
      R.o[k] = { mahal: M.length, istenen: (U.ORNEK[k].ad.match(/\\((.*)\\)/) || [])[1], alan: Math.round(M.reduce(function (a, v) { return a + CAD.mahalAlan(d, v); }, 0)), aciklik: A.length, otur: otur, sahne: s.aciklik, duvar: s.duvar, carp: s.B.carp.length, ucgen: s.B.t.p.length / 9, kolon: d.v.filter(function (v) { return v.tip === 'kolon'; }).length, merdiven: d.v.filter(function (v) { return v.tip === 'merdiven'; }).length }; });`);
    assert.deepEqual([r.o.studyo.mahal, r.o.konut.mahal, r.o.kutuphane.mahal, r.o.apartman.mahal], [2, 6, 5, 57]);
    Object.keys(r.o).forEach((k) => { const o = r.o[k]; assert.equal(o.otur, o.aciklik, k + ' açıklık duvar dışına taşıyor'); assert.equal(o.sahne, o.aciklik, k); assert.ok(o.duvar > 10 && o.carp > 10 && o.ucgen > 300, k + JSON.stringify(o)); });
    assert.ok(r.o.studyo.alan >= 38 && r.o.studyo.alan <= 46, 'stüdyo net alan ' + r.o.studyo.alan);
    assert.ok(r.o.konut.alan >= 110 && r.o.konut.alan <= 132, 'konut net alan ' + r.o.konut.alan);
    assert.ok(r.o.kutuphane.alan >= 220 && r.o.kutuphane.alan <= 260, 'kütüphane net alan ' + r.o.kutuphane.alan);
    assert.ok(r.o.konut.kolon >= 8 && r.o.konut.merdiven === 1 && r.o.kutuphane.merdiven === 1 && r.o.kutuphane.kolon >= 4);
  });
  ta('B2 yürüyüş: başlangıç bina dışında, kapıdan girilir; aynı noktadan duvara yürüyen içeri giremez', async () => {
    const r = await kos('', `var U = CAD.uc3b; R.o = {}; ['studyo', 'konut', 'kutuphane'].forEach(function (k) { var d = U.ornekYap(k), s = U.insa(d), K = s.B.kutu, cx = (K[0] + K[2]) / 2, cz = (K[1] + K[3]) / 2, dis = U.disari(s, cx, cz);
      var bas = [dis.x + dis.nx * 1.6, dis.z + dis.nz * 1.6], ic = [dis.x - dis.nx * 1.5, dis.z - dis.nz * 1.5], gir = U.yuruYol(s.B.carp, bas[0], bas[1], ic[0], ic[1]);
      var yon = [1, -1].filter(function (sg) { var q = [dis.x + dis.ux * 2.2 * sg, dis.z + dis.uz * 2.2 * sg]; return q[0] > K[0] + .5 && q[0] < K[2] - .5 && q[1] > K[1] + .5 && q[1] < K[3] - .5 || (dis.nx ? q[1] > K[1] + .5 && q[1] < K[3] - .5 : q[0] > K[0] + .5 && q[0] < K[2] - .5); })[0] || 1, yan = [bas[0] + dis.ux * 2.2 * yon, bas[1] + dis.uz * 2.2 * yon], duvar = U.yuruYol(s.B.carp, yan[0], yan[1], yan[0] - dis.nx * 3.1, yan[1] - dis.nz * 3.1);
      var icerde = function (p) { return p[0] > K[0] + .2 && p[0] < K[2] - .2 && p[1] > K[1] + .2 && p[1] < K[3] - .2; };
      var derin = function (p) { return (p[0] - dis.x) * dis.nx + (p[1] - dis.z) * dis.nz; };   /* + dışarı, − içeri (kapının duvarına göre) */
      R.o[k] = { disarida: !icerde(bas), girdi: Math.hypot(gir[0] - ic[0], gir[1] - ic[1]) < .05, duvar: derin(duvar) < 0 }; });`);
    Object.keys(r.o).forEach((k) => assert.deepEqual([r.o[k].disarida, r.o[k].girdi, r.o[k].duvar], [true, true, false], k));
  });
  ta('B3 görüntüleyici: WebGL2 sahneyi çizer (piksel gökten farklı), içeride gez modu odanın adını gösterir, kesit ve Esc', async () => {
    const r = await kos('?ornek=konut', `await bekle(900); var a = CAD.uc3b.ac(CAPP.ornek ? null : null); a.kapat(); var d = CAD.uc3b.ornekYap('konut'); a = CAD.uc3b.ac(d);
      if (!a.kok.querySelector('[data-c3-uyari]').hidden && /WebGL2/.test(a.kok.querySelector('[data-c3-uyari]').textContent)) { R.webgl = false; } else {
        R.webgl = true; a.kamera({ yaw: -.7, pitch: .7 }); a.ciz(); var c = a.kok.querySelector('canvas'), x = document.createElement('canvas'); x.width = c.width; x.height = c.height; var g = x.getContext('2d'); a.ciz(); g.drawImage(c, 0, 0);
        var p = g.getImageData(c.width / 2, c.height / 2, 1, 1).data, k = g.getImageData(4, 4, 1, 1).data; R.orta = [p[0], p[1], p[2]]; R.kose = [k[0], k[1], k[2]];
        a.kok.querySelector('[data-c3-mod=yuru]').click(); a.git(11.5, -8.6, 2.3, 0); a.ciz(); R.oda = (a.kok.querySelector('.c3-oda b') || {}).textContent;
        var kes = a.kok.querySelector('[data-c3-kes]'); kes.value = 1.2; kes.oninput(); R.kesit = a.kok.querySelector('[data-c3-kesd]').textContent;
        R.cizildi = a.durum().cizildi; }
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await bekle(50); R.kapandi = !document.querySelector('.c3');
      CAPP.projeler(); R.orn = document.querySelectorAll('[data-c3-ornek]').length; R.ust = !!document.querySelector('.cd-ust-r [data-c3-ac]'); CAPP.kapat();`);
    assert.equal(r.kapandi, true); assert.equal(r.orn, 4); assert.equal(r.ust, true);
    if (!r.webgl) { console.log('        (WebGL2 yok: çizim adımı ATLANDI)'); return; }
    assert.notDeepEqual(r.orta, r.kose, 'sahnenin ortası gök rengiyle aynı: hiçbir şey çizilmemiş');
    assert.equal(r.oda, 'Salon ve hol'); assert.equal(r.kesit, '1,20 m'); assert.ok(r.cizildi > 0);
  });
  ta('B4 adres: ?ornek=kutuphane&3b=1 örneği açar ve 3B görünümü (yapı motoru; WebGL2 yoksa sade görüntüleyici) başlatır (Atölye vitrini)', async () => {
    const r = await kos('?ornek=kutuphane&3b=1', `for (var i = 0; i < 160 && !(window.YAPI && YAPI.acik() && YAPI.acik().V) && !document.querySelector('.c3'); i++) await bekle(250); R.ad = CUI.d.ad; R.acik = !!document.querySelector('.y3, .c3'); R.bilgi = (document.querySelector('.y3, .c3') || {}).textContent;`);
    assert.match(r.ad, /mahalle kütüphanesi/); assert.equal(r.acik, true); assert.match(r.bilgi, /5 mahal/);
  });
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } }
  console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
  if (kal) process.exitCode = 1;
})();
