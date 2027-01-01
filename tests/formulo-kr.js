/* ==========================================================================
   ACADEX — FORMULO: CREDIT ANALYSIS AND ALLOCATION (tests/formulo-kr.js)

   NEDEN VAR (01.01.2027): Kredi dersi, "Kredi dosyası masası", stres, fiyatlama ve karşılık tabloları,
   kredi komitesi oyunu ve mobilya firması vakası eklendi. Φ⁻¹ ve Vasicek beklenenleri scipy 1.18'den.
   Çalıştırma:  node tests/formulo-kr.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
function yukle(dil) {
  const div = () => ({ set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; }, querySelector: () => null, querySelectorAll: () => [] });
  const W = { matchMedia: () => ({ matches: false }), document: { createElement: div }, localStorage: { getItem: () => null, setItem: () => {} }, console, FORMULO_APP: { dil: () => dil || 'tr' } };
  W.window = W; const ctx = vm.createContext(W);
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-veri-inv', 'formulo-veri-kr', 'formulo-lab', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-lab-inv', 'formulo-lab-kr', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-hesap-inv', 'formulo-hesap-kr', 'formulo-vaka', 'formulo-vaka-kr', 'formulo-komite'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.kr, KM = W.FORMULO_KOMITE;
const KR = FO.formuller.filter((f) => f.d === 'kr'), D = FO.dersler.find((d) => d.id === 'kr');
const bul = (id) => KR.find((f) => f.id === 'kr-' + id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); Object.keys(v || {}).forEach((k) => assert.ok(k in u, id + '.' + k)); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-9) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));

test('12 konu, 69 formül, uyarı; sembol, aralık, uç değerler ve adım ayracı tutarlı', () => {
  assert.equal(D.konular.length, 12); assert.equal(KR.length, 69); assert.match(D.uyari[0], /örnektir/); assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  KR.forEach((f) => { assert.ok(D.konular.some((k) => k.id === f.k) && f.h && f.v && f.anl.every((a) => a.tr.length > 15 && a.en.length > 15 && a.tr !== a.en), f.id); const K = Object.keys(f.v);
    K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
    for (let i = 0; i < 300; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = i === 0 ? q.val : i < 200 ? (Math.random() < .5 ? q.min : q.max) : Math.min(q.max, q.min + Math.round(Math.random() * (q.max - q.min) / q.st) * q.st); }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); } });
});
test('ödeme planları: bugünkü değer krediyi, kalan borç adım adım hesabı verir', () => {
  const K = 80, i = .3, n = 5; let pv = 0; for (let t = 1; t <= n; t++) pv += hes('esanapara', { K, i: 30, n, t }) / 1.3 ** t; yakin(pv, K);
  let T = hes('balon', { K, B: 20, i: 30, n }), B = K; for (let t = 1; t <= n; t++) B = B * 1.3 - T; yakin(B, 20); T = hes('odemesiz', { K, i: 30, m: 2, n }); B = K * 1.3 ** 2; for (let t = 0; t < n; t++) B = B * 1.3 - T; yakin(B, 0, 1e-8);
  B = 1e6; const a = B / FO.anuite(.03, 120); for (let t = 0; t < 36; t++) B = B * 1.03 - a; yakin(hes('kalan', { T: a, i: 3, n: 120, t: 36 }), B, 1e-9); const k = hes('kapasite', { C: 54, m: 1.25, i: 30, n: 5 }); yakin(54 / (k / FO.anuite(i, n)), 1.25); yakin(hes('llcr', { C: 54, K: k, i: 30, n: 5 }), 1.25); yakin(hes('yapi', { B: K, T: K / FO.anuite(i, 7), i: 30, n: 7 }), 0);
});
test('olasılık ve kayıp: Φ⁻¹ ile Vasicek scipy ile aynı; ömür boyu kayıp toplamla aynı', () => {
  yakin(FO.ters(.001), -3.090232306167813); yakin(FO.ters(.03), -1.880793608151251); [[3, .15, 99.9, .22908915180439504], [1, .2, 99.9, .14552526613107136], [20, .4, 95, .6012133719335523]].forEach(([p, r, q, w]) => { yakin(FO.vasicek(p / 100, r, q / 100), w); yakin(hes('vasicek', { p, r, q }), 100 * w); });
  let s = 0; for (let t = 1; t <= 4; t++) s += .08 * .92 ** (t - 1) * .45 * 100 / 1.25 ** t; yakin(hes('omur', { E: 100, l: 45, p: 8, r: 25, n: 4 }), s); yakin(hes('goc', { a: 80, b: 15, d: 1, e: 12 }), 100 * (.01 + .8 * .01 + .15 * .12)); yakin(hes('ulp', { u: 2, n: 100, r: 1 }), 200); yakin(hes('ulp', { u: 2, n: 100, r: 0 }), 20); yakin(hes('skor', { s: 620, b: 600, o: 30, d: 20 }), 100 / 61);
});
test('fiyatlama tutarlı: en düşük faizde RAROC istenene, başabaşta beklenen kazanç sıfıra eşit', () => {
  const i = hes('faiz', { f: 28, g: 1.5, p: 3, l: 45, s: 10, h: 15 }); yakin(hes('raroc', { i, f: 28, g: 1.5, K: 100, c: 0, e: hes('el', { p: 3, l: 45, E: 100 }), s: 10 }), 15); const b = hes('basfaiz', { f: 30, p: 3, l: 45 }) / 100; yakin(.97 * (1 + b) + .03 * .55, 1.3); const p = hes('esik', { m: 6, l: 45 }) / 100; yakin((1 - p) * 6 - p * 45, 0);
  const T = H.bul('fiyat'), r = T.hesap(giris(T)); yakin(sayi(r.oz[0][1]), 28 + 1.5 + 1.35 + 2 - .5, 1e-3); yakin(sayi(T.hesap(giris(T, { i: 32.35 })).oz[1][1]), 20, 1e-3); yakin(sayi(T.hesap(giris(T, { p: sayi(r.oz[3][1]) })).oz[0][1]), 34, 1e-3);
});
test('lablar: kayıp yoğunluğu toplamı 1 ve ortalaması PD×LGD; ödeme planları krediyi kapatır', () => {
  assert.match(read('formulo/assets/formulo-lab-kr.js'), /function yog/); const src = read('formulo/assets/formulo-lab-kr.js'), al = (n) => src.slice(src.indexOf('  function ' + n + '('), src.indexOf('\n', src.indexOf('  function ' + n + '('))); const ctx = vm.createContext({ FO, pw: Math.pow, kk: Math.sqrt, an: FO.anuite, Math }); vm.runInContext(['yog', 'pl', 'lg', 'bsz', 'rr', 'es'].map(al).join('\n'), ctx);
  const v = { p: 8, r: .15, l: 45 }; let a = 0, m = 0; const h = 45 / 20000; for (let i = 1; i < 20000; i++) { const q = ctx.yog(v, i * h) * h; a += q; m += q * i * h; } yakin(a, 1, 1e-3); yakin(m, 3.6, 1e-3);
  ['e', 'a', 'b', 'o'].forEach((k) => { const q = { K: 80, i: 30, n: 5, b: 40 }, P = ctx.pl(q, k); assert.equal(P.length, 5); yakin(P.reduce((s, x) => s + x[1], 0), 80, 1e-9, k); yakin(P.reduce((s, x, t) => s + (x[0] + x[1]) / 1.3 ** (t + 1), 0), 80, 1e-9, k); assert.ok(P.every((x) => x[0] >= -1e-9), k); });
  const t = { V: 120, K: 80, m: 8, t: 1.5, i: 5 }; yakin(ctx.lg(t, ctx.bsz(t)), 0); const c = { i: 34, f: 29.5, l: 45, s: 10, h: 20 }; yakin(ctx.rr(c, ctx.es(c, 20)), 20);
});
test('kredi dosyası masası: rakamlar elle hesapla aynı, öneri duruma göre değişir', () => {
  const T = H.bul('dosya'), v = giris(T), r = H.dosya.hesap(v); yakin(r.fav, 120); yakin(r.ver, 18); yakin(r.oz, 210); yakin(r.dis, 24); yakin(r.cf, 58); yakin(r.d0, 1.45); yakin(r.d1, 58 / (40 + 45 / FO.anuite(.35, 5))); yakin(r.z, 6.56 * .2 + 3.26 * .175 + 6.72 * .255 + 1.05 * 210 / 190); yakin(H.dosya.hesap(Object.assign({}, v, { K: r.kap })).d1, 1.25);
  const o = T.hesap(v); assert.match(o.ek, /İstenen tutar fazla/); assert.match(T.hesap(giris(T, { K: 5 })).ek, /ödenebilir/); assert.match(T.hesap(giris(T, { C: 560 })).ek, /nakit üretmiyor/); assert.match(T.hesap(giris(T, { Ub: 400 })).ek, /Özkaynak erimiş/); assert.match(T.hesap(giris(T, { Ap: 30 })).ek, /ödeme gücü kalmamış/); assert.match(T.hesap(giris(T, { K: 0 })).ek, /Tutar girilmedi/);
  [o, T.hesap(giris(T, { F: 0, Ap: 0, K: 0, i: 0 })), T.hesap(giris(T, { Ub: 400 }))].forEach((x) => assert.doesNotMatch(JSON.stringify(x), /NaN|undefined|Infinity/)); [{ S: 0 }, { n: 0 }, { A: -1 }, { T: 120 }].forEach((d) => assert.throws(() => T.hesap(giris(T, d)), (e) => !!e.soyle));
});
test('stres ve karşılık tabloları: eşik noktaları ve aşamalar', () => {
  const S = H.bul('stres'), v = giris(S), r = S.hesap(v); yakin(sayi(r.oz[0][1]), 1.45, 1e-3); const x = 100 * (1 - (1.2 * 40 + 110) / 168); yakin(sayi(r.oz[1][1]), x, 1e-1); yakin(sayi(r.oz[3][1]), 100 * (58 / 1.2 - 10) / 120 - 25, 1e-2); assert.equal(r.sat.length, 7); assert.match(r.sat[6][1], /✗/); assert.match(S.hesap(giris(S, { G: 110 })).oz[1][1], /altında/);
  const K = H.bul('karsilik'), k = K.hesap(giris(K)); assert.equal(k.sat.length, 5 + 3 + 1); yakin(sayi(k.sat[0][2]), 80); yakin(sayi(k.sat[0][6]), 80 * .4 * .015 / 1.25, 1e-2); yakin(sayi(k.sat[2][6]), hes('omur', { E: 40, l: 50, p: 14, r: 25, n: 4 }), 1e-2); yakin(sayi(k.sat[4][6]), 8.4); yakin(sayi(k.oz[1][1]), k.sat.slice(0, 5).reduce((s, q) => s + sayi(q[6]), 0), 1e-2); ['A 1 2 3', 'A 1 0 2 40 3 4', 'A 1 0 120 40 3 1'].forEach((d) => assert.throws(() => K.hesap(giris(K, { d })), (e) => !!e.soyle));
});
test('komite: her oyunda 4/3/3 dağılım, en iyi karar gerçekten en yükseği, benzetim beklenene yaklaşır', () => {
  for (let n = 0; n < 200; n++) { const O = KM.uret(); assert.equal(O.length, 10); assert.equal(new Set(O.map((b) => b.ad)).size, 10); const s = { o: 0, t: 0, r: 0 }; O.forEach((b) => { const r = KM.deger(b); s[r.iyi]++; assert.ok(r.p > 0 && r.p <= .6 && r.l >= .1 && r.l <= .75); yakin(r.E[r.iyi], Math.max(r.E.o, r.E.t, 0)); }); assert.deepEqual(s, { o: 4, t: 3, r: 3 }); }
  const O = KM.uret(), K = O.map((b, i) => 'otr'[i % 3]), e = O.reduce((s, b, i) => s + b.r.E[K[i]], 0); let t = 0; for (let i = 0; i < 40000; i++) t += KM.yil(O, K).reduce((s, x) => s + x.k, 0); assert.ok(Math.abs(t / 40000 - e) < .5, t / 40000 + ' ' + e);
  const s = { O, K: [], i: 0 }; assert.match(KM.html(s), /Kararın ne/); s.K[0] = 'o'; assert.match(KM.html(s), /Beklenen kazanç/); s.K = K; s.i = 10; s.Y = KM.yil(O, K); assert.match(KM.html(s), /bir yıl sonra/); assert.doesNotMatch(KM.html(s), /NaN|undefined/);
});
test('vaka: kartlarla aynı, 8 adım; yeni sayılarda hikâye bozulmaz', () => {
  const v = VK.ilk, r = VK.hesap(v); yakin(r.cf, hes('cfads', { F: v.F, t: v.t, y: v.y, w: v.w })); yakin(r.ds, hes('dscr', { C: r.cf, A: v.D, I: r.T })); yakin(r.lgd, hes('lgd', { R: r.V, m: v.o, E: r.K, i: v.i, t: v.s })); yakin(r.el, hes('el', { p: v.p, l: r.lgd, E: r.K })); yakin(r.fa, hes('faiz', { f: v.f, g: v.g, p: v.p, l: r.lgd, s: v.ks, h: v.kh })); yakin(r.z, hes('altman2', { a: v.a, b: v.b, c: v.c, d: v.d })); yakin(r.V, hes('kesinti', { V: v.V, h: v.h, o: 0 }));
  const A = VK.adimlar(v, r); assert.equal(A.length, 8); A.forEach((a) => assert.ok(bul(a[6]), a[6])); assert.match(W.FORMULO_VAKA.html('kr'), /uydurma/); for (let i = 0; i < 300; i++) { const y = VK.yeni(), q = VK.hesap(y); assert.ok(q.ds < y.m && q.d2 >= y.m - 1e-9 && q.K < y.K && q.lgd > 10 && q.lgd < 75, JSON.stringify(y)); }
});
test('İngilizcede Türkçe kalmaz; sahne, lab, yol ve ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'), TR = /[çğışÇĞİŞöÖüÜ]|milyon|milyar|\byıl/; KR.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); });
  const E = yukle('en'); E.FORMULO.birimDil('en'); E.FORMULO.formuller.filter((f) => f.d === 'kr').forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.o.s, f.en, f.o.u + f.o.en, ...Object.values(f.v).map((x) => x.u + x.en), ...f.anl.map((a) => a.en), f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, TR, f.id + ': ' + t); });
  E.FORMULO_HESAP.dersIcin('kr').forEach((x) => assert.doesNotMatch(JSON.stringify(x.hesap(giris(x))), TR, x.id)); assert.doesNotMatch(E.FORMULO_VAKA.html('kr'), TR); const O = E.FORMULO_KOMITE.uret(), s = { O, K: [], i: 0 }, ad = (h) => O.reduce((t, b) => t.split(b.ad).join(''), h); assert.doesNotMatch(ad(E.FORMULO_KOMITE.html(s)), TR); s.K = Array(10).fill('t'); assert.doesNotMatch(ad(E.FORMULO_KOMITE.html(s)), TR); s.i = 10; s.Y = E.FORMULO_KOMITE.yil(O, s.K); assert.doesNotMatch(ad(E.FORMULO_KOMITE.html(s)), TR);
  ['veri-kr', 'lab-kr', 'hesap-kr', 'vaka-kr', 'komite'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase/i, x)); const h = read('formulo/index.html'); ['formulo-veri-inv', 'formulo-veri-kr', 'formulo-lab-inv', 'formulo-lab-kr', 'formulo-hesap-inv', 'formulo-hesap-kr', 'formulo-vaka', 'formulo-vaka-kr', 'formulo-komite', 'formulo'].map((x) => h.indexOf('assets/' + x + '.js"')).reduce((a, b) => { assert.ok(b > a && a >= 0); return b; }, 0); assert.match(read('formulo/assets/formulo.js'), /bol\[0\] === 'komite'/);
});
summary();
