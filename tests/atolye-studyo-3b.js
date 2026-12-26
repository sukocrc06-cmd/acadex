/* ==========================================================================
   tests/atolye-studyo-3b.js: Atölye proje stüdyosu ("Eskizden yapıya") 3B maket masası (26.12.2026)
   NEDEN VAR: panonun izometrik çizimi canlı makete, evre sonuçları şantiye canlandırmasına, 3. evre 3B kütle kurmaya döndü.
   Sessizce bozulabilecek yerler: bitişik blokların iç duvarı, güneş açısı, imar taşması, WebGL yokken eski çizim,
   iki cihazda çalışılan projenin birleşmesi, koyu temada seçili düğme.
   A) Saf: cad/atolye/studyo-geo.js, bulut birleşme kuralı, CSS   B) Gerçek Chrome (yoksa ATLANDI)
   Çalıştır: node tests/atolye-studyo-3b.js
   ========================================================================== */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0; const bekleyen = [];
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message)); } };
const ta = (ad, fn) => bekleyen.push([ad, fn]);
const G = require('../cad/atolye/studyo-geo.js');
const B2 = [{ x: 5, y: 5, w: 10, d: 8, kat: 2 }, { x: 13, y: 9, w: 8, d: 6, kat: 1 }], al = (L) => L.reduce((s, r) => s + r.w * r.d, 0);

t('A1 birleşen bloklar tek hacimdir: örtüşen alan bir kez sayılır, dış duvar kapalı bir çevredir, iç duvar yoktur', () => {
  const g0 = G.izgara(B2, 0), g1 = G.izgara(B2, 1), k = G.kenar(g0);
  assert.equal(al(G.dortgen(g0)), 10 * 8 + 8 * 6 - 2 * 4); assert.equal(al(G.dortgen(g1)), 80); assert.equal(al(G.dortgen(g0, g1)), 48 - 8);
  assert.ok(Math.abs(k.reduce((s, q) => s + q.nx * q.L, 0)) < 1e-9 && Math.abs(k.reduce((s, q) => s + q.ny * q.L, 0)) < 1e-9, 'çevre kapalı');
  k.forEach((q) => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; assert.ok(G.dolu(g0, x - q.nx * .1, y - q.ny * .1) && !G.dolu(g0, x + q.nx * .1, y + q.ny * .1), 'duvar dışarı bakar'); });
});
t('A2 pencereler duvarın içinde kalır, birbirine binmez, kapının üstüne gelmez', () => {
  for (const L of [1, 2.5, 6, 11.5, 24]) for (const o of [.1, .25, .5]) for (const kp of [null, L / 2]) { const W = G.pencere(L, 3.4, o, kp).slice().sort((a, b) => a.a - b.a); W.forEach((w, i) => { assert.ok(w.a >= 0 && w.b <= L && w.b > w.a && w.y0 >= 0 && w.y1 < 3.4, JSON.stringify([L, o, w])); if (i) assert.ok(w.a >= W[i - 1].b); if (kp != null) assert.ok(w.b <= kp - 1 + 1e-9 || w.a >= kp + 1 - 1e-9, 'kapı'); }); }
});
t('A3 güneş: Ankara 21 Haziran öğle ~73,5°, 21 Aralık ~26,7°; öğle güneyde, sabah doğuda; Antalya kışın Erzurum\'dan yüksek', () => {
  const h = G.gunes(39.9, 6, 12), a = G.gunes(39.9, 12, 12), s = G.gunes(39.9, 6, 8);
  assert.ok(Math.abs(h.yukseklik - 73.5) < 1 && Math.abs(a.yukseklik - 26.7) < 1, h.yukseklik + ' ' + a.yukseklik); assert.ok(h.yon[2] > 0 && Math.abs(h.yon[0]) < .02 && s.yon[0] > 0); assert.ok(G.gunes(36.9, 12, 12).yukseklik > a.yukseklik); assert.ok(h.batis - h.dogus > a.batis - a.dogus + 4);
});
t('A4 çek-it: karşı yüz yerinde kalır, 0,5 m ızgara, en az 3 m, 1–6 kat, arsa dışına çıkmaz; taşan parça söylenir', () => {
  const b = { x: 5, y: 5, w: 10, d: 8, kat: 2 }, a = { G: 30, D: 25 };
  assert.deepEqual(G.cek(b, 'D', 18.3, a), Object.assign({}, b, { w: 13.5 })); const w = G.cek(b, 'B', 2.2, a); assert.equal(w.x + w.w, 15); assert.equal(w.x, 2);
  assert.equal(G.cek(b, 'D', 5.2, a).w, 3); assert.equal(G.cek(b, 'D', 99, a).w, 25); assert.equal(G.cek(b, 'U', 9, a).kat, 6); assert.equal(G.cek(b, 'U', -3, a).kat, 1); const k = G.cek(b, 'K', -9, a); assert.deepEqual([k.y, k.y + k.d], [0, 13]);
  assert.equal(G.asan(b, 4, [3, 3, 20, 20], 8.5).length, 0); assert.ok(G.asan(b, 4, [6, 3, 20, 20], 8.5).length >= 1); assert.ok(G.asan(Object.assign({}, b, { kat: 3 }), 4, [3, 3, 20, 20], 8.5).length >= 1);
});
t('A5 bulut: iki cihazda çalışılan projenin SON hâli kalır (zaman alanı `son`)', () => {
  const m = /studyo: (function \(a, b\) \{.*\}),\n/.exec(read('cad/atolye/atolye-bulut.js')); assert.ok(m); const f = new Function('return ' + m[1])();
  const bul = (L, id) => L.find((p) => p.id === id); const yerel = [{ id: 'x', son: 5, n: 'eski' }, { id: 'y', son: 9, n: 'yerel' }], uzak = [{ id: 'x', son: 8, n: 'yeni' }, { id: 'y', son: 2, n: 'eski' }, { id: 'z', son: 1, n: 'z' }], s = f(yerel, uzak);
  assert.equal(bul(s, 'x').n, 'yeni'); assert.equal(bul(s, 'y').n, 'yerel'); assert.equal(s.length, 3); assert.match(read('cad/atolye/studyo.js'), /\bson: Date\.now\(\)|\.son = Date\.now\(\)/);
});
t('A6 yükleme: geometri studyo.js\'ten önce, 3B paket yalnız import() ile; dış adres yok; ilerleme halkası kart genişliğine yayılmaz; koyu temada seçili düğme ayrı renkte', () => {
  const h = read('cad/atolye/index.html'), s = read('cad/atolye/studyo.js'), u = read('cad/atolye/studyo-3b.js'); assert.ok(h.indexOf('studyo-geo.js') > 0 && h.indexOf('studyo-geo.js') < h.indexOf('studyo.js?')); assert.doesNotMatch(h, /<script[^>]+studyo-3b/); assert.doesNotMatch(u, /https?:\/\//);
  assert.match(s, /\.st-kart \.im \.ax-halka\{[^}]*width:54px;height:54px/); assert.doesNotMatch(s, /\.st-kart \.im svg\{/); assert.match(s, /body\[data-tema="koyu"\] \.ax-sek button\[aria-selected=true\][^{]*\{background:#3F6FD8/);
});

const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
/* örnek proje: bit'ten önceki bütün evreler dolu */
const VERI = `var ornek = function (bit) {const p=ATL.K.st[0],a=p.arsa,c=a.cek,x0=c.B,y0=c.K,W=a.G-c.B-c.D,D=a.D-c.K-c.G,s=v=>Math.floor(v*2)/2;
p.ev.arsa={p:90};const iz=[];for(let q=0;q<5;q++){const L=[];for(let t=0;t<30;t++)L.push([x0+W*(.2+q*.12)+Math.sin(t*.3+q)*2,y0+D*t/30]);L.w=2.4;iz.push(L)}p.ev.kavram={p:70,k:'avlu',c:'deneme',iz};
const w=s(W*.55),d=s(D);p.ev.kutle={p:80,B:[{x:x0,y:y0,w,d:s(d*.6),kat:2},{x:x0+w-2,y:y0+s(d*.3),w:s(W-w),d:s(d*.6),kat:1}]};
p.ev.ilis={p:75,pos:p.prog.map((q,i)=>[120+(i*157)%480,90+(i*97)%300])};let cx=x0,cy=y0,rh=0,f=0;const B0=p.ev.kutle.B[0];
p.ev.plan={p:70,R:p.prog.map(q=>{let rw=Math.sqrt(q.m*1.25),rd=q.m/rw;if(cx+rw>B0.x+B0.w){cx=B0.x;cy+=rh;rh=0}if(cy+rd>B0.y+B0.d){f=Math.min(1,f+1);cx=B0.x;cy=B0.y;rh=0}const r={x:cx,y:cy,w:rw,d:rd,f};cx+=rw;rh=Math.max(rh,rd);return r})};
p.ev.aks={p:80,nx:4,ny:3,sis:'ba',dos:.2};p.ev.kesit={p:80,kh:4,n:24,a:29};p.ev.imar={p:80};
const sil=['juri','imar','kesit','aks','plan','ilis','kutle','kavram','arsa'];for(const e of sil){if(e===bit)break;delete p.ev[e]}if(bit==='juri'){p.ev.juri={p:80};p.bitti=true}p.son=Date.now();ATL.studyoAc(p.id); return p};`;
const kos = (govde, o = {}) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'as3-')); let c = null, zt = 0;
  const bit = (f, v) => { clearTimeout(zt); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) { /* profil kilitli */ } f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    const d = path.join(kok, u); if (!d.startsWith(kok) || !fs.existsSync(d) || fs.statSync(d).isDirectory()) { y.writeHead(404); return y.end(); }
    let v = fs.readFileSync(d); if (u === '/cad/atolye/index.html') v = Buffer.from(v.toString('utf8').replace(/<script[^>]+src="https:[^>]+><\/script>/g, '').replace('<head>', '<head><script>' + (o.once || '') + '</script>').replace('</body>', `<script>
var R = {}, HATA = [], $ = function (s) { return document.querySelector(s); }, bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, olana = async function (f, ad) { for (var i = 0; i < 400; i++) { var x = f(); if (x) return x; await bekle(100); } throw new Error('olmadı: ' + ad); };
addEventListener('error', function (e) { if (e.message && !/supabase/i.test(e.message)) HATA.push(e.message); }); ${VERI}
var isaret = function (tur, x, y) { $('.s3-tuval').dispatchEvent(new PointerEvent(tur, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y })); };
(async function () { try { await bekle(500); $('[data-yeni]').click(); $('[data-tp="kutuphane"]').click(); $('[data-olustur]').click(); await bekle(200); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body>`));
    y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(v);
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=0', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof')].concat(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [], ['http://127.0.0.1:' + srv.address().port + '/cad/atolye/index.html#kampanya']), { stdio: 'ignore' });
    zt = setTimeout(() => bit(rej, new Error('240 sn içinde sonuç yok')), 240000);
  });
});
if (!CHROME) console.log('  ATLANDI  B Chrome testleri (Chrome yok)');
else {
  ta('B1 pano: maket kurulur, dokuz evrenin canlandırması baştan sona oynar ve sahneyi olduğu gibi bırakır; gece pencereleri yanar', async () => {
    const r = await kos(`var p = ornek('juri'), D = document.createElement('div'); D.style.cssText = 'position:fixed;inset:0;z-index:9999'; ATL.simKapat(); document.body.appendChild(D);
      var m = await import(new URL('studyo-3b.js?v=1', location.href)); R.gl = 1; R.ev = []; for (var e of ['arsa', 'kavram', 'kutle', 'ilis', 'plan', 'aks', 'kesit', 'imar', 'juri']) { var bitti = false, a = m.pano(D, p, { kh: 4, filmBitti: function () { bitti = true; } }); await bekle(150); var u0 = m.durum().ucgen, ok = a.oynat(e); await olana(function () { return bitti; }, 'canlandırma ' + e); await bekle(250); R.ev.push([e, ok, m.durum().ucgen > 500 && (e === 'juri' || m.durum().ucgen === u0), m.durum().oynuyor]); }
      a = m.pano(D, p, { kh: 4 }); await bekle(150); var g0 = a.gorunen().join(); a.oynat(['kavram', 'kutle', 'aks']); R.ara = a.gorunen(); await olana(function () { return !m.durum().oynuyor; }, 'sıralı canlandırma'); R.geri = a.gorunen().join() === g0;
      a.zaman(12, 6); R.oglen = a.oku().gece; a.zaman(23, 6); R.gece = a.oku().gece; a.kapat(); R.kapali = !document.querySelector('.s3-tuval');`);
    r.ev.forEach((x) => assert.deepEqual(x.slice(1), [true, true, false], x[0])); assert.equal(r.ev.length, 9); assert.ok(r.ara.includes('eskiz') && !r.ara.includes('cephe') && !r.ara.includes('peyzaj'), 'baştan izlerken sonraki evreler gizli: ' + r.ara); assert.equal(r.geri, true); assert.deepEqual([r.oglen, r.gece, r.kapali], [false, true, true]);
  });
  ta('B2 3B kütle kurma: üst yüz çekilince kat artar, yan yüz çekilince blok uzar, geri al eski hâli getirir; kaydedince evre puanı yazılır ve sonuçta maket açılır', async () => {
    const r = await kos(`var p = ornek('kutle'); await bekle(300); document.querySelectorAll('.st-ev button')[2].click(); var d = await olana(function () { var f = function (n) { return n._s3 || [].map.call(n.children, f).find(Boolean); }; return f(document.body); }, '3B kütle'); await bekle(1200);
      var oku = function () { return $('.st-bl').innerText.replace(/\\s+/g, ' '); }, cek = async function (y, k) { var e = d.ekran(0, y), a = e[0], c = e[1]; isaret('pointermove', a[0], a[1]); isaret('pointerdown', a[0], a[1]); for (var i = 1; i <= 6; i++) isaret('pointermove', a[0] + (c[0] - a[0]) * k * i / 6, a[1] + (c[1] - a[1]) * k * i / 6); isaret('pointerup', a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k); await bekle(400); };
      R.b0 = oku(); await cek('U', 9); R.b1 = oku(); R.asti = d.kotu(); $('[data-geri]').click(); await bekle(300); R.b2 = oku(); await cek(p.arsa.yol, 3); R.b3 = oku(); $('[data-geri]').click(); R.hud = $('.s3-hud').children.length;
      $('[data-g2]').click(); await bekle(200); R.iki = getComputedStyle($('.st-svg')).display !== 'none' && !$('.s3-duz .s3-tuval'); $('[data-g3]').click(); await bekle(500); R.uc = !!$('.s3-duz .s3-tuval');
      [].find.call(document.querySelectorAll('.at-btn'), function (b) { return /Kütleyi kaydet/.test(b.textContent); }).click(); await olana(function () { return $('.st-sonuc .s3-tuval'); }, 'sonuç maketi'); R.puan = ATL.K.st[0].ev.kutle.p;`);
    const kat = (s) => +/(\d+) kat/.exec(s)[1]; assert.ok(kat(r.b1) > kat(r.b0), r.b0 + ' → ' + r.b1); assert.equal(r.asti, true); assert.equal(r.b2, r.b0); assert.notEqual(r.b3, r.b0); assert.equal(r.hud, 4); assert.deepEqual([r.iki, r.uc], [true, true]); assert.ok(r.puan >= 0);
  });
  ta('B3 WebGL2 yoksa pano, 3. evre ve kartlar eski çizimle çalışır', async () => {
    const r = await kos(`var p = ornek('kesit'); await bekle(600); R.pano = !!$('[data-s3] .st-yapi') && !$('.s3-tuval') && !$('[data-s3]').classList.contains('var') && $('.s3-bar').hidden; document.querySelectorAll('.st-ev button')[2].click(); await bekle(600); R.evre = $('.st-svg').getBoundingClientRect().height > 100 && $('.s3-duz').hidden && !!$('.st-iso .st-yapi'); ATL.simKapat(); ATL.ekran('kampanya'); await bekle(400); R.kart = !!$('.st-kart .im .st-yapi'); R.halka = $('.st-kart .im .ax-halka').getBoundingClientRect().width;`, { once: "HTMLCanvasElement.prototype.getContext=(function(f){return function(t){return /webgl/.test(t)?null:f.apply(this,arguments)}})(HTMLCanvasElement.prototype.getContext)" });
    assert.deepEqual([r.pano, r.evre, r.kart], [true, true, true]); assert.ok(r.halka <= 60, 'halka ' + r.halka);
  });
  ta('B4 portföy kartı: maket görseli arka planda gelir, projedeki kayıt değişmez', async () => {
    const r = await kos(`var p = ornek('imar'), o = JSON.stringify(p); ATL.simKapat(); ATL.ekran('kampanya'); var i = await olana(function () { return $('.st-kart .im img'); }, 'kart görseli'); R.b = i.src.length; R.ayni = JSON.stringify(ATL.K.st[0]) === o; R.halka = $('.st-kart .im .ax-halka').getBoundingClientRect().width;`);
    assert.ok(r.b > 4000); assert.equal(r.ayni, true); assert.ok(r.halka <= 60);
  });
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message)); } }
  console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
  if (kal) process.exitCode = 1;
})();
