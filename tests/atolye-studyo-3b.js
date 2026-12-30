/* ==========================================================================
   tests/atolye-studyo-3b.js: Atölye proje stüdyosu ("Eskizden yapıya") 3B maket masası (26.12.2026)
   NEDEN VAR: panonun izometrik çizimi canlı makete, evre sonuçları şantiye canlandırmasına, 3. evre 3B kütle kurmaya döndü.
   Sessizce bozulabilecek yerler: bitişik blokların iç duvarı, güneş açısı, imar taşması, WebGL yokken eski çizim,
   iki cihazda çalışılan projenin birleşmesi, koyu temada seçili düğme.
   A) Saf: cad/atolye/studyo-geo.js, studyo-plan.js (plandan yapıya), studyo-dosya.js (paftalar), studyo-olay.js (olaylar, jüri), bulut birleşme kuralı, CSS   B) Gerçek Chrome (yoksa ATLANDI)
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
const G = require('../cad/atolye/studyo-geo.js'), P = require('../cad/atolye/studyo-plan.js'), O = require('../cad/atolye/studyo-olay.js');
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

/* rastgele proje: 1–4 blok, 1–5 kat, dağınık (çakışan, taşan, eksik) mekânlar */
const uret = (t) => { let s = t * 7919 + 13; const R = () => (s = s * 16807 % 2147483647) / 2147483647, y = (a, b) => Math.round((a + R() * (b - a)) * 2) / 2, B = [{ x: 4, y: 4, w: y(7, 22), d: y(7, 18), kat: 1 + (R() * 5 | 0) }]; for (let i = R() * 4 | 0; i > 0; i--) { const b = B[R() * B.length | 0]; B.push({ x: y(b.x, b.x + b.w), y: y(b.y, b.y + b.d), w: y(3, 14), d: y(3, 12), kat: 1 + (R() * 4 | 0) }); }
  const Z = ['giris', 'ortak', 'ozel', 'servis'], prog = [], O = []; for (let i = 0; i < 4 + (R() * 8 | 0); i++) { const b = B[R() * B.length | 0], m = 8 + R() * 90 | 0, w = Math.round(Math.sqrt(m * 1.25) * 10) / 10; prog.push({ ad: 'M' + i, m, z: i ? Z[1 + (R() * 3 | 0)] : Z[0], f: R() < .25 ? 'i' : '' }); O.push(R() < .1 ? null : { x: y(b.x, b.x + b.w * .6), y: y(b.y, b.y + b.d * .6), w, d: Math.round(m / w * 10) / 10, f: R() * b.kat | 0 }); }
  return { id: 't' + t, iklim: ['sk', 'sn', 'il', 'ka', 'so'][t % 5], arsa: { G: 40, D: 40, yol: 'GKDB'[t % 4], cek: { K: 3, G: 3, D: 3, B: 3 }, egim: 5, manzara: 'G' }, prog, ev: { kutle: { B }, plan: { R: O }, aks: { nx: 3, ny: 3, sis: 'ba', dos: .2 }, kesit: { kh: 3 + R(), n: 20, a: 28 }, cephe: { m: 'tugla', cam: { G: R() * .7, K: R() * .7, D: R() * .7, B: R() * .7 }, kir: { G: 'yatay', K: 'yok', D: 'dusey', B: 'kepenk' }, pen: ['kare', 'serit', 'dusey'][t % 3], cati: ['duz', 'yesil', 'besik', 'kirma'][t % 4] } } }; };
t('A7 plandan yapıya, 400 rastgele plan: mekânlar katı tam örter (boşluk ve çakışma yok), dış çevre kapanır, pencere ve kapı duvarın içinde kalır, merdiven bütün katlarda yapının içindedir', () => {
  for (let i = 1; i <= 400; i++) { const p = uret(i), Y = P.kur(p), ad = 'plan ' + i; assert.equal(Y.katlar.length, Math.max(...p.ev.kutle.B.map((b) => b.kat)), ad);
    Y.katlar.forEach((T) => { const g = G.izgara(p.ev.kutle.B, T.f); assert.ok(Math.abs(T.oda.reduce((a, o) => a + o.m2, 0) - T.m2) < .05, ad + ' alan'); T.cevre.forEach((Z) => { const a = Z[0], b = Z[Z.length - 1]; assert.ok(Math.hypot(a.x0 - b.x1, a.y0 - b.y1) < .01, ad + ' çevre'); });
      T.dis.forEach((k) => { const L = k.pen.slice().sort((a, b) => a.a - b.a); L.forEach((w, j) => { assert.ok(w.a > 0 && w.b < k.L && w.b > w.a && w.y1 > w.y0 && w.y1 < Y.kh, ad + ' pencere ' + JSON.stringify(w)); if (j) assert.ok(w.a >= L[j - 1].b - 1e-6, ad + ' pencere çakışması'); if (k.kapi != null) assert.ok(w.b <= k.kapi - .9 || w.a >= k.kapi + .9, ad + ' giriş'); }); });
      T.kapi.forEach((k) => assert.ok(T.ic.some((s) => s.dik === k.dik && Math.abs((k.dik ? s.a[0] - k.x : s.a[1] - k.y)) < .01 && (k.dik ? k.y - k.gen / 2 > s.a[1] - .2 && k.y + k.gen / 2 < s.b[1] + .2 : k.x - k.gen / 2 > s.a[0] - .2 && k.x + k.gen / 2 < s.b[0] + .2)), ad + ' kapı duvarda'));
      if (Y.merdiven) [[.1, .1], [.9, .1], [.1, .9], [.9, .9], [.5, .5]].forEach((q) => assert.ok(G.dolu(g, Y.merdiven.x + Y.merdiven.w * q[0], Y.merdiven.y + Y.merdiven.d * q[1]), ad + ' merdiven')); });
    if (Y.katlar.length > 1 && !Y.merdiven) assert.ok(Y.uyari.some((u) => /Merdiven için yer yok/.test(u)), ad); }
});
t('A8 plan düzgünse uyarı yok, her mekâna ulaşılır; giriş yol cephesinde; yerleşmeyen mekân ve merdivene verilen yer söylenir', () => {
  const pr = [['Hol', 40, 'giris'], ['Salon', 48, 'ortak'], ['Ofis', 24, 'ozel'], ['WC', 12, 'servis', 'i'], ['Atölye', 60, 'ortak']].map((x) => ({ ad: x[0], m: x[1], z: x[2], f: x[3] || '' })), p = { id: 'd', iklim: 'il', arsa: { G: 24, D: 22, yol: 'G', cek: { K: 3, G: 5, D: 3, B: 3 } }, prog: pr, ev: { kutle: { B: [{ x: 4, y: 4, w: 16, d: 12, kat: 2 }] }, plan: { R: [{ x: 10, y: 9, w: 6, d: 7, f: 0 }, { x: 4, y: 4, w: 10, d: 5, f: 0 }, { x: 4, y: 10, w: 4, d: 6, f: 0 }, { x: 14, y: 4, w: 3, d: 4, f: 0 }, { x: 4, y: 4, w: 10, d: 6, f: 1 }] } } };
  const Y = P.kur(p); assert.deepEqual(Y.uyari, []); assert.equal(Y.giris.ny, 1); assert.ok(Y.merdiven); Y.katlar.forEach((T) => T.oda.forEach((o) => assert.ok(o.ulas, T.ad + ' ' + o.ad)));
  const wc = Y.katlar[0].dis.flatMap((k) => k.pen).filter((w) => w.islak); assert.ok(wc.length && wc.every((w) => w.y0 >= 1.5), 'ıslak hacim penceresi yüksek');
  p.ev.plan.R[2] = null; assert.ok(P.kur(p).uyari.some((u) => /Ofis plana yerleştirilmemiş/.test(u))); p.ev.plan.R[4] = { x: 4, y: 4, w: 16, d: 12, f: 1 }; assert.ok(P.kur(p).uyari.some((u) => /Merdiven için boşluk kalmamıştı; Atölye/.test(u)));
});
t('A9 paftalar: ölçek kâğıda sığar, her katın planı ve dört görünüş var, NaN yok, kullanıcı metni kaçışlı', () => {
  const w = { STGEO: G, STPLAN: P, document: {} }; new Function('window', 'module', 'require', read('cad/atolye/studyo-dosya.js'))(w, undefined, undefined); const S = w.STDOSYA;
  assert.equal(S.olcek(30, 20, 356, 216), 100); assert.equal(S.olcek(60, 20, 356, 216), 200);
  for (let i = 1; i <= 60; i++) { const p = uret(i); p.ev.kavram = { iz: [[[1, 1], [5, 6]]] }; const Y = P.kur(p), T = [['Ad', '1']], L = S.paftalar(p, Y, { ad: '<b>Proje</b>', tip: 'Tip', sehir: 'S', iklim: 'I', ogrenci: 'Ö', tarih: 'T', kavram: '', kavramAd: '', alan: T, imar: T, merdiven: [['a', 'b', 'c', 'd']], cephe: 'c', tasiyici: T, sisNeden: '', program: [['a', 'b', 'c', 'd']], uyum: [['a', 'b', 'c', 'd']], karne: T, izo: '' }), h = L.join('');
    assert.equal(L.length, Y.katlar.length + 6, 'pafta ' + i); assert.doesNotMatch(h, /NaN|undefined|Infinity/, 'pafta ' + i); assert.ok(!h.includes('<b>Proje')); assert.equal((h.match(/GÖRÜNÜŞÜ/g) || []).length, 4); }
});

/* studyo.js'in olay ve jüriye verdiği hesapların Node karşılığı */
const alanF = (B, f) => al(G.dortgen(G.izgara(B, f))), kats = (B) => B.reduce((m, b) => Math.max(m, b.kat), 0), OY = { taban: (B) => alanF(B, 0), insaat: (B) => { let t = 0; for (let f = 0; f < kats(B); f++) t += alanF(B, f); return t; }, katSay: kats, bloklar: (p) => (p.ev.kutle && p.ev.kutle.B) || [], brut: (p) => Math.round(p.prog.reduce((a, x) => a + x.m, 0) * 1.2), kh: (p) => (p.ev.kesit && p.ev.kesit.kh) || 3.2, tr: (v, b) => String(Math.round(v * 100) / 100).replace('.', ',') };
t('A10 güneş haritası: yönler ve gölge doğru, komşular her seferinde aynı ve yola/manzaraya girmez', () => {
  const p = { id: 'k1', sehir: 'Ankara', arsa: { G: 30, D: 30, yol: 'G', manzara: 'B' }, imar: { hmax: 9.5 } }, B = [{ x: 10, y: 10, w: 10, d: 10, kat: 3 }], y = G.gunesHarita(p, B, 3, 6, { komsusuz: 1 }), k = G.gunesHarita(p, B, 3, 12, { komsusuz: 1 });
  assert.equal(k.yon.K, 0, 'kışın kuzey duvarı doğrudan güneş almaz'); assert.ok(k.yon.G > 7 && k.yon.G > k.yon.D && Math.abs(k.yon.D - k.yon.B) < .6); assert.ok(y.yon.D > k.yon.D); assert.ok(y.cati > 12 && y.gun > 14 && k.gun < 10);
  const z = (H, x, d) => H.yuzey.filter((q) => q.tur === 'zemin').sort((a, b) => Math.hypot(a.m[0] - x, a.m[2] - d) - Math.hypot(b.m[0] - x, b.m[2] - d))[0].saat; assert.ok(z(k, 15, 8) < 1.5 && z(k, 15, 26) > 7, 'gölge kuzeye düşer'); H1: { const h = G.gunesHarita(p, B, 3, 12); assert.ok(h.bahce <= k.bahce); }
  for (let i = 0; i < 40; i++) { const q = Object.assign({}, p, { id: 'z' + i }), K = G.komsu(q); assert.deepEqual(K, G.komsu(q)); K.forEach((b) => { assert.ok(b.yon === 'K' || b.yon === 'D'); assert.ok(b.x >= 30 || b.x + b.w <= 0 || b.y + b.d <= 0 || b.y >= 30, 'arsaya girmez'); assert.ok(b.h > 0); }); }
});
t('A11 sürpriz olaylar: farklı evrelere dağılır, her kararın bir en iyi cevabı var, görev koşul sağlanınca kapanır; kalıntı bloğun kenarında çıkar', () => {
  let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) { const z = ['kolay', 'orta', 'zor'][i % 3], L = O.sec(R, z); assert.equal(L.length, (i % 3) + 1); assert.equal(new Set(L.map((id) => O.LISTE[id].sonra)).size, L.length); if (z === 'kolay') assert.ok(!L.includes('kalinti')); }
  for (let i = 1; i <= 60; i++) Object.keys(O.LISTE).forEach((id) => { const p = uret(i), o = O.LISTE[id]; p.prog.length; if (id === 'oda') delete p.ev.ilis; if (id === 'zemin') delete p.ev.aks; if (o.kosul && !o.kosul(p, OY)) return; p.olay = { plan: [id], d: {} }; p.ev[o.sonra] = p.ev[o.sonra] || {}; assert.equal(O.bak(p, o.sonra, OY).acilan, id); const v = p.olay.d[id].v; assert.doesNotMatch(o.metin(p, OY, v), /undefined|NaN/, id); assert.deepEqual(O.acik(p), [id]);
    if (o.tur === 'karar') { const S = o.sec(p, OY, v), en = Math.max(...S.map((q) => q.p)); assert.equal(S.length, 3); assert.equal(en, 100, id); assert.equal(S.filter((q) => q.p === en).length, 1); const n = p.prog.length; O.karar(p, id, 0, OY); assert.equal(p.olay.d[id].s, 'bitti'); assert.equal(p.prog.length, n + (id === 'oda' ? 1 : 0)); assert.equal(O.puan(p), S[0].p); }
    else { assert.equal(o.gecti(p, OY, v), false, id + ' açıldığında sağlanmış olmamalı'); if (id === 'kalinti') { const B = p.ev.kutle.B; p.ev.kutle.B = [{ x: p.arsa.kalinti.x > 15 ? 2 : p.arsa.kalinti.x + 4, y: 2, w: 5, d: 5, kat: 1 }]; void B; } else p.ev.cephe.cam = { G: .26, K: .26, D: .26, B: .26 }; const g = o.gecti(p, OY, v); assert.equal(O.bak(p, o.evre, OY).biten.length, g ? 1 : 0); if (id === 'kalinti') assert.equal(g, true); if (!g) { O.birak(p, id); assert.equal(O.puan(p), 20); } }
    assert.equal(O.acik(p).length, 0); });
});
t('A12 akıllı jüri: sorular projenin sayılarından kurulur, seçenekler birbirinden farklı; batı camı kötüyse o soru öne gelir', () => {
  for (let i = 1; i <= 80; i++) { const p = uret(i), L = O.sorular(p, OY); assert.ok(L.length >= 4, 'proje ' + i); L.forEach((q) => { assert.ok(q.s.length >= 3 && new Set(q.s).size === q.s.length); assert.ok(q.ip && q.a && q.q); assert.doesNotMatch(JSON.stringify(q), /undefined|NaN/); }); }
  const p = uret(4); p.ev.cephe.cam.B = .7; p.ev.cephe.kir.B = 'yok'; const kotu = O.sorular(p, OY).find((q) => q.t === 'Batı cephesi'); if (kotu && /%[3-9]/.test(kotu.q)) assert.match(kotu.s[0], /azaltmam gerekir/); p.ev.cephe.cam.B = .1; assert.match(O.sorular(p, OY).find((q) => q.t === 'Batı cephesi').s[0], /fazla ısınmaz/);
});
t('A13 Atölye gezinmesiyle çakışan öznitelik yok (data-git menü düğmesi sayılır)', () => { ['studyo.js', 'studyo-olay.js', 'studyo-dosya.js'].forEach((f) => assert.doesNotMatch(read('cad/atolye/' + f), /data-git/)); });

const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
/* örnek proje: bit'ten önceki bütün evreler dolu */
const VERI = `var ornek = function (bit) {const p=ATL.K.st[0],a=p.arsa,gv=p.gv&&(p.gv={n:0,p:90}),c=a.cek,x0=c.B,y0=c.K,W=a.G-c.B-c.D,D=a.D-c.K-c.G,s=v=>Math.floor(v*2)/2;
p.ev.arsa={p:90};const iz=[];for(let q=0;q<5;q++){const L=[];for(let t=0;t<30;t++)L.push([x0+W*(.2+q*.12)+Math.sin(t*.3+q)*2,y0+D*t/30]);L.w=2.4;iz.push(L)}p.ev.kavram={p:70,k:'avlu',c:'deneme',iz};
const w=s(W*.55),d=s(D);p.ev.kutle={p:80,B:[{x:x0,y:y0,w,d:s(d*.6),kat:2},{x:x0+w-2,y:y0+s(d*.3),w:s(W-w),d:s(d*.6),kat:1}]};
p.ev.ilis={p:75,pos:p.prog.map((q,i)=>[120+(i*157)%480,90+(i*97)%300])};let cx=x0,cy=y0,rh=0,f=0;const B0=p.ev.kutle.B[0];
p.ev.plan={p:70,R:p.prog.map(q=>{let rw=Math.sqrt(q.m*1.25),rd=q.m/rw;if(cx+rw>B0.x+B0.w){cx=B0.x;cy+=rh;rh=0}if(cy+rd>B0.y+B0.d){f=Math.min(1,f+1);cx=B0.x;cy=B0.y;rh=0}const r={x:cx,y:cy,w:rw,d:rd,f};cx+=rw;rh=Math.max(rh,rd);return r})};
p.ev.aks={p:80,nx:4,ny:3,sis:'ba',dos:.2};p.ev.kesit={p:80,kh:4,n:24,a:29};p.ev.cephe={p:80,m:'tugla',cam:{G:.45,K:.2,D:.3,B:.2},kir:{G:'yatay',D:'dusey',K:'yok',B:'kepenk'},pen:'kare',cati:'kirma'};p.ev.imar={p:80};
const sil=['juri','imar','cephe','kesit','aks','plan','ilis','kutle','kavram','arsa'];for(const e of sil){if(e===bit)break;delete p.ev[e]}if(bit==='juri'){p.ev.juri={p:80};p.bitti=true}p.son=Date.now();ATL.studyoAc(p.id); return p};`;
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
  ta('B1 pano: maket kurulur, on evrenin canlandırması baştan sona oynar ve sahneyi olduğu gibi bırakır; gece pencereleri yanar', async () => {
    const r = await kos(`var p = ornek('juri'), D = document.createElement('div'); D.style.cssText = 'position:fixed;left:0;top:0;width:480px;height:320px;z-index:9999'; ATL.simKapat(); document.body.appendChild(D);
      var m = await import(new URL('studyo-3b.js?v=1', location.href)); R.gl = 1; R.ev = []; for (var e of ['arsa', 'kavram', 'kutle', 'ilis', 'plan', 'aks', 'kesit', 'cephe', 'imar', 'juri']) { var bitti = false, a = m.pano(D, p, { kh: 4, filmBitti: function () { bitti = true; } }); await bekle(150); var u0 = m.durum().ucgen, ok = a.oynat(e); await olana(function () { return bitti; }, 'canlandırma ' + e); await bekle(250); R.ev.push([e, ok, m.durum().ucgen > 500 && (e === 'juri' || m.durum().ucgen === u0), m.durum().oynuyor]); }
      a = m.pano(D, p, { kh: 4 }); await bekle(150); var g0 = a.gorunen().join(); a.oynat(['kavram', 'kutle', 'aks']); R.ara = a.gorunen(); await olana(function () { return !m.durum().oynuyor; }, 'sıralı canlandırma'); R.geri = a.gorunen().join() === g0;
      a.zaman(12, 6); R.oglen = a.oku().gece; a.zaman(23, 6); R.gece = a.oku().gece; a.kapat(); R.kapali = !document.querySelector('.s3-tuval');`);
    r.ev.forEach((x) => assert.deepEqual(x.slice(1), [true, true, false], x[0])); assert.equal(r.ev.length, 10); assert.ok(r.ara.includes('eskiz') && !r.ara.includes('cephe') && !r.ara.includes('peyzaj'), 'baştan izlerken sonraki evreler gizli: ' + r.ara); assert.equal(r.geri, true); assert.deepEqual([r.oglen, r.gece, r.kapali], [false, true, true]);
  });
  ta('B2 3B kütle kurma: üst yüz çekilince kat artar, yan yüz çekilince blok uzar, geri al eski hâli getirir; kaydedince evre puanı yazılır ve sonuçta maket açılır', async () => {
    const r = await kos(`var p = ornek('kutle'); p.olay = null; await bekle(300); document.querySelectorAll('.st-ev button')[2].click(); var d = await olana(function () { var f = function (n) { return n._s3 || [].map.call(n.children, f).find(Boolean); }; return f(document.body); }, '3B kütle'); await bekle(1200);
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
  ta('B5 cephe evresi: seçim maketi ve değerleri değiştirir, kaydedilir; eski (cephe evresi olmayan) bitmiş proje açılır ve evre sonradan yapılabilir', async () => {
    const r = await kos(`var p = ornek('imar'); await bekle(300); document.querySelectorAll('.st-ev button')[7].click(); await olana(function () { return $('.s3-tuval'); }, 'maket'); await bekle(600); var o0 = $('.st-o').innerText; $('[data-cm=B]').value = 66; $('[data-cm=B]').oninput(); $('[data-kr=B]').value = 'yok'; $('[data-kr=B]').onchange.call($('[data-kr=B]')); $('[data-ct=duz]').click(); $('[data-m=siva_beyaz]').click(); await bekle(500); R.degis = $('.st-o').innerText !== o0; R.kotu = document.querySelectorAll('.st-o .no').length; $('[data-kontrol]').click(); await olana(function () { return $('.st-sonuc .s3-tuval'); }, 'sonuç'); R.c = p.ev.cephe;
      delete p.ev.cephe; p.ev.juri = { p: 80 }; p.bitti = true; ATL.studyoAc(p.id); await bekle(300); R.eski = !document.querySelectorAll('.st-ev button')[7].disabled && !!$('[data-dosya]');`);
    assert.equal(r.degis, true); assert.ok(r.kotu >= 1); assert.deepEqual([r.c.m, r.c.cati, r.c.cam.B, r.c.kir.B], ['siva_beyaz', 'duz', .66, 'yok']); assert.ok(r.c.p < 100); assert.equal(r.eski, true);
  });
  ta('B6 Acadex CAD: proje kat planı olarak açılır, yapı motoru bütün katları, girişi ve merdiveni bulur; ikinci açılışta aynı çizim, stüdyoda değişince yeni çizim', async () => {
    const r = await kos(`var p = ornek('imar'); ATL.kaydet(); var ac = function (ek) { return new Promise(function (ok, no) { var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;width:1200px;height:800px;z-index:99999'; f.src = '../index.html?studyo=' + p.id + '&kh=4' + (ek || ''); document.body.appendChild(f); var n = 0, z = setInterval(function () { var w = f.contentWindow; if (w.CUI && w.CUI.d && w.CUI.d.studyo && w.document.querySelector('.cd-atolye').href.indexOf(p.id) > 0) { clearInterval(z); ok([w, f]); } else if (++n > 300) { clearInterval(z); no(new Error('CAD açılmadı')); } }, 100); }); };
      var a = await ac(), w = a[0], d = w.CUI.d, B = w.YAPI.kur(d, d.yapi), S = STPLAN.kur(p, { kh: 4 }); R.kat = B.katlar.map(function (k) { return [k.ad, k.hat.reduce(function (s, h) { return s + Math.abs(w.YAPI.alan(h)); }, 0), k.kapi.length, k.pencere.length, k.merdiven.length, k.mahal.length]; }); R.bek = S.katlar.map(function (T) { return [T.ad, T.m2, T.kapi.length + (T.giris ? 1 : 0), T.dis.reduce(function (s, k) { return s + k.pen.length; }, 0), T.merdiven ? 1 : 0, T.oda.filter(function (o) { return o.m2 >= 1.5; }).length]; }); R.giris = !!B.giris; R.cati = B.cati.tip;
      var say = function (w) { return Object.keys(w.CAD.depo.projeler).filter(function (k) { return (w.CAD.depo.projeler[k].d || {}).studyo; }).length; }; R.n1 = say(w); w.CAD.ekle(d, { tip: 'line', k: 'DUVAR', x1: 0, y1: 0, x2: 9, y2: 9 }); w.CAD.otoKayit(d); w.CAD.depoYaz(); R.v = d.v.length; a[1].remove(); a = await ac(); R.v2 = a[0].CUI.d.v.length; R.n2 = say(a[0]); a[1].remove(); p.ev.cephe.cati = 'duz'; ATL.kaydet(); a = await ac(); R.n3 = say(a[0]); R.cati3 = a[0].CUI.d.yapi.cati; a[1].remove();`);
    assert.equal(r.kat.length, r.bek.length); r.kat.forEach((k, i) => { const b = r.bek[i]; assert.equal(k[0], b[0]); assert.ok(Math.abs(k[1] - b[1]) < b[1] * .03, k[0] + ' alan ' + k[1] + ' / ' + b[1]); assert.deepEqual(k.slice(2), b.slice(2), k[0]); });
    assert.equal(r.giris, true); assert.equal(r.cati, 'kirma'); assert.deepEqual([r.n1, r.n2, r.n3], [1, 1, 2]); assert.equal(r.v2, r.v); assert.equal(r.cati3, 'duz');
  });
  ta('B7 üç seçenek: ayrı saklanır, karşılaştırma tablosu kurulur, seçilen kütle kaydedilir; güneş haritası açılıp kapanır', async () => {
    const r = await kos(`var p = ornek('kutle'); p.olay = null; await bekle(300); document.querySelectorAll('.st-ev button')[2].click(); await olana(function () { return $('.s3-duz .s3-tuval'); }, '3B'); await bekle(500); $('[data-al="1"]').click(); R.bos = $('.st-bl').innerText.indexOf('Henüz blok yok') >= 0; $('[data-kpy]').click(); $('[data-bs="1"]').click(); await bekle(200); R.alt = p.alt.L.map(function (q) { return q ? q.B.length : 0; }); $('.s3-duz [data-hr]').click(); await bekle(400); R.har = /bahçe/.test($('[data-lj]').innerText); $('.s3-duz [data-hr]').click(); R.kapali = $('[data-lj]').hidden;
      $('[data-krs]').click(); await bekle(800); R.kart = document.querySelectorAll('.st-krs article').length; R.img = document.querySelectorAll('.st-krs img').length; R.tuval = !!$('.s3-duz .s3-tuval'); $('[data-sc="0"]').click(); await bekle(200); R.b = $('.st-bl').children.length; $('[data-al="1"]').click(); $('[data-kontrol]').click(); await bekle(300); R.son = [p.ev.kutle.B.length, p.alt.i, p.alt.L[0].B.length];`);
    assert.equal(r.bos, true); assert.deepEqual(r.alt, [2, 0, 0]); assert.deepEqual([r.har, r.kapali, r.tuval], [true, true, true]); assert.deepEqual([r.kart, r.img, r.b], [2, 2, 2]); assert.deepEqual(r.son, [1, 1, 2]);
  });
  ta('B8 sürpriz olay evre sonunda gelir ve cevaplanır; cevaplanmadan jüriye geçilmez; jüri tek tek sorar, ikinci cevap yarım puandır', async () => {
    const r = await kos(`setInterval(function () { document.querySelectorAll('.at-modal').forEach(function (x) { if (/yeni unvan/i.test(x.textContent)) x.remove(); }); }, 40); var p = ornek('imar'); p.olay = { plan: ['sel'], d: {} }; await bekle(200); document.querySelectorAll('.st-ev button')[6].click(); $('[data-kontrol]').click(); R.kart = !!$('.st-sonuc [data-ol="sel"]'); ATL.studyoAc(p.id); document.querySelectorAll('.st-ev button')[9].click(); await bekle(100); R.engel = !!$('.at-modal [data-k]') && !$('[data-jr]'); $('.at-modal [data-k="0"]').click(); $('[data-tm]').click(); R.olay = p.olay.d.sel; await bekle(200);
      document.querySelectorAll('.st-ev button')[9].click(); await bekle(200); R.n = 0; while ($('[data-jr] [data-jc]')) { $('[data-jc]').click(); if (!$('[data-ile]')) { R.ip = /ipucu|Bir kez daha/.test($('[data-jy]').innerText); $('[data-jc]:not([disabled])').click(); } $('[data-ile]').click(); R.n++; if (R.n > 20) break; } await bekle(200); R.p = p.ev.juri.p; R.bitti = p.bitti; R.rap = document.querySelectorAll('.st-rap>div').length;`);
    assert.deepEqual([r.kart, r.engel], [true, true]); assert.equal(r.olay.p, 100); assert.equal(r.n, 6); assert.ok(r.p >= 0 && r.p <= 100 && r.bitti && r.rap === 2);
  });
  ta('B9 yapım filmi: kayıt dosyası çıkar, sahnede artık parça kalmaz, kamera ve saat geri gelir (kayıt yoksa ATLANDI)', async () => {
    const r = await kos(`var p = ornek('imar'); p.ev = { arsa: p.ev.arsa, kutle: p.ev.kutle, imar: p.ev.imar }; ATL.simKapat(); var D = document.createElement('div'); D.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px;z-index:9999'; document.body.appendChild(D); var m = await import(new URL('studyo-3b.js?v=1', location.href)); R.tip = m.filmTipi(); if (R.tip) { var a = m.pano(D, p, { kh: 4, saat: 11 }); await bekle(300); R.n0 = a.parca(); R.g0 = a.gorunen().join(); var k = document.createElement('canvas'); k.width = 320; k.height = 180; var son = null, c = a.film({ tuval: k, evAd: function (x) { return x; }, kunye: ['Deneme'], ilerle: function (v) { R.v = v; }, bitti: function (b, u) { son = [b.size, u]; } }); for (var i = 0; i < 900 && !son; i++) await bekle(100); R.son = son; R.n1 = a.parca(); R.g1 = a.gorunen().join(); R.saat = a.oku().saat; }`);
    if (!r.tip) { console.log('        (kayıt desteklenmiyor: ATLANDI)'); return; } assert.ok(r.son && r.son[0] > 5000, 'dosya ' + r.son); assert.ok(/^(mp4|webm)$/.test(r.son[1])); assert.equal(r.n1, r.n0); assert.equal(r.g1, r.g0); assert.equal(r.saat, 11);
  });
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message)); } }
  console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
  if (kal) process.exitCode = 1;
})();
