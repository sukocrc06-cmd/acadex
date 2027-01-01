/* ==========================================================================
   ACADEX — FORMULO: BF308 INVESTMENT (tests/formulo-inv.js)

   NEDEN VAR (01.01.2027): Yatırım dersi, "Kendi verinle portföy", "Opsiyon stratejisi kurucu",
   üç tablo ve emeklilik fonu vakası eklendi. Beklenen sayılar Python scipy 1.18 ile (kısıtlı
   portföyler SLSQP eniyilemesiyle) alınmıştır; buradaki kodla üretilmemiştir.
   Çalıştırma:  node tests/formulo-inv.js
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
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-veri-inv', 'formulo-lab', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-lab-inv', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-hesap-inv', 'formulo-vaka', 'formulo-vaka-inv'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.inv, OP = H.opsiyon;
const IV = FO.formuller.filter((f) => f.d === 'inv'), D = FO.dersler.find((d) => d.id === 'inv');
const bul = (id) => IV.find((f) => f.id === 'inv-' + id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));
const V = [[4.2, 3.1, 6.5, 1.9], [-2.5, 1.2, -4.8, 2.0], [6.1, 4.4, 8.9, 1.7], [1.3, -0.8, 2.2, 2.1], [-5.4, -2.9, -7.5, 1.6], [7.8, 5.2, 9.1, 1.8], [2.6, 3.8, -1.4, 2.2], [-1.9, 0.6, 5.7, 1.9], [3.5, 2.4, 4.1, 2.0], [5.0, 1.9, 7.3, 1.5], [-3.2, -1.1, -2.6, 2.3], [4.8, 4.0, 3.9, 1.8]];
function mc(X) { const n = X.length, k = X[0].length, m = [], C = []; for (let j = 0; j < k; j++) m.push(X.reduce((s, r) => s + r[j], 0) / n); for (let i = 0; i < k; i++) { C.push([]); for (let j = 0; j < k; j++) C[i].push(X.reduce((s, r) => s + (r[i] - m[i]) * (r[j] - m[j]), 0) / (n - 1)); } return { m, C }; }
const risk = (C, w) => Math.sqrt(w.reduce((s, a, i) => s + w.reduce((t, b, j) => t + a * b * C[i][j], 0), 0)), ort = (m, w) => w.reduce((s, a, i) => s + a * m[i], 0);

test('12 konu, 79 formül, uyarı notu; kimlik, sembol, aralık tutarlı; uç değerler sonlu', () => {
  assert.equal(D.konular.length, 12); assert.equal(IV.length, 79); assert.match(D.uyari[0], /yatırım tavsiyesi değildir/); assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  IV.forEach((f) => { assert.ok(D.konular.some((k) => k.id === f.k) && f.h && f.v && f.anl.every((a) => a.tr.length > 15 && a.en.length > 15 && a.tr !== a.en), f.id); const K = Object.keys(f.v);
    for (let i = 0; i < 300; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = i === 0 ? q.val : i < 200 ? (Math.random() < .5 ? q.min : q.max) : Math.min(q.max, q.min + Math.round(Math.random() * (q.max - q.min) / q.st) * q.st); }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); }
    K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); }); });
});
test('opsiyon: Black-Scholes scipy ile aynı; parite tutar; binom yakınsar', () => {
  [[100, 100, .2, .3, .5, 13.676723249350488, 4.160465052946435], [42, 40, .1, .2, .5, 4.759422392871532, 0.8085993729000904], [80, 120, .05, .6, 2, 18.548159046851634, 47.128649211166774]].forEach(([S, K, r, s, T, c, p]) => { const q = FO.bs(S, K, r, s, T); yakin(q.c, c, 1e-8); yakin(q.p, p, 1e-8); yakin(hes('bsc', { S, K, r: r * 100, s: s * 100, T }), c, 1e-8); });
  yakin(hes('parite', { P: FO.bs(100, 95, Math.log(1.2), .3, .5).p, S: 100, X: 95, r: 20, T: .5 }), FO.bs(100, 95, Math.log(1.2), .3, .5).c, 1e-9); const p = (1.1 - .9) / (1.2 - .9), c = hes('binom', { p, a: 20, b: 0, r: 10 }), h = hes('hedge', { a: 20, b: 0, u: 120, d: 90 }); yakin(c, h * 100 - h * 90 / 1.1, 1e-9, 'korunan portföy risksiz');
});
test('durasyon ve konveksite: nakit akışlarından doğrudan hesapla aynı', () => {
  [[20, .25, 5, 3.4856551316178646, 11.6472049689441, 86.5536], [8, .1, 20, 9.745969177563987, 124.4916505971233, 82.9728725604828], [0, .3, 7, 7, 33.13609467455621, 15.936631617923334]].forEach(([c, y, n, d, k, P]) => { yakin(FO.durasyon(c / 100, y, n), d, 1e-9); const r = H.bul('tahvil').hesap(giris(H.bul('tahvil'), { F: 100000, c, y: y * 100, n, m: 1 })); yakin(sayi(r.oz[0][1]), 1000 * P, 1e-6); yakin(sayi(r.oz[3][1]), k, 1e-3); });
  const w = hes('bagis', { b: 6, H: 4, a: 2 }); yakin(w * 2 + (1 - w) * 6, 4); yakin(hes('perpd', { y: 20 }), FO.durasyon(.1, .2, 400), 1e-9);
});
test('teminat ve vadeli: çağrı fiyatında oran tam sürdürme teminatına eşit; taşıma maliyeti', () => {
  const P = hes('cagri', { L: 20000, Q: 1000, m: 35 }); yakin(hes('marj', { Q: 1000, P, L: 20000 }), 35); const S = hes('acagri', { A: 150000, Q: 1000, m: 30 }); yakin(hes('aciga', { A: 150000, Q: 1000, P: S }), 30); const F = hes('fcagri', { a: 11000, i: 13000, m: 5000, k: 10 }); yakin(13000 + hes('fkar', { N: 1, k: 10, b: F, a: 11000 }), 5000);
  const N = hes('nkon', { b: 1.1, h: 0, V: 48e6, F: 11000, k: 10 }); yakin(1.1 * .1 * 48e6 - N * 10 * 1100, 0, 1e-6, 'piyasa %10 düşünce net etki sıfır'); yakin(hes('fwd', { b: 28, n: 2, a: 30 }), hes('fwd', { b: 28, a: 30, n: 2 })); yakin(Math.pow(1.3, 2) * (1 + hes('fwd', { b: 28, n: 3, a: 30 }) / 100), Math.pow(1.28, 3));
});
test('portföy kartları: y* faydayı, teğet ağırlık Sharpe’ı en büyük yapar; M² ve PVGO tutar', () => {
  const q = { p: 32, f: 20, A: 4, s: 25 }, y = hes('ystar', q), U = (a) => hes('fayda', { m: hes('ec', { f: 20, y: a, p: 32 }), A: 4, s: hes('sc', { y: a, s: 25 }) }); [-.05, .05].forEach((d) => assert.ok(U(y) > U(y + d)));
  const sh = (w) => (w * 5 + (1 - w) * 14) / hes('prisk', { w, a: 12, b: 30, r: .004 / .036 }), t = hes('teget', { x: 5, b: 30, y: 14, c: .004, a: 12 }); [-.02, .02].forEach((d) => assert.ok(sh(t) > sh(t + d))); const m = hes('minv', { b: 30, c: .004, a: 12 }); [-.02, .02].forEach((d) => assert.ok(hes('prisk', { w: m, a: 12, b: 30, r: .004 / .036 }) < hes('prisk', { w: m + d, a: 12, b: 30, r: .004 / .036 })));
  yakin(hes('m2', { f: 20, p: 30, s: 25, k: 25, m: 30 }), 0, 1e-9); yakin(hes('pvgo', { P: hes('ddm', { D: 3, k: 30, g: hes('g', { R: 30, b: .5 }) }), E: 6, k: 30 }), 0, 1e-9, 'ROE = k ise büyüme değer katmaz'); yakin(hes('pe', { b: .5, k: 30, R: 30 }), 100 / 30);
});
test('kendi verinle portföy: eniyileme scipy ile aynı, kısıtlı ve serbest', () => {
  const PF = H.portfoy, a = mc(V), b = mc(V.map((r) => r.slice(0, 3))); const s = (x, rf, w) => (ort(x.m, w) - rf) / risk(x.C, w);
  yakin(risk(a.C, PF.enaz(a.C, true)), 0.22011103210782754, 1e-6); yakin(s(a, 1.5, PF.teget(a.m, a.C, 1.5, true)), 1.873201329001175, 1e-6); yakin(risk(b.C, PF.enaz(b.C, true)), 2.491379075325491, 1e-6); yakin(s(b, .5, PF.teget(b.m, b.C, .5, true)), 0.5292045096134128, 1e-6);
  [-0.6457421242159296, 1.5759499222161608, 0.06979220199976874].forEach((w, i) => yakin(PF.enaz(b.C, false)[i], w, 1e-7)); [-1.0012550210871654, 1.637549427504086, 0.3637055935830794].forEach((w, i) => yakin(PF.teget(b.m, b.C, .5, false)[i], w, 1e-7)); assert.equal(PF.teget(b.m, b.C, 50, true), null);
  const h = PF.hedef(b.m, b.C, 2.2, true); yakin(ort(b.m, h.w), 2.2, 1e-9); assert.ok(h.w.every((w) => w > -1e-9)); for (let i = 0; i < 3000; i++) { let w = [Math.random(), Math.random(), Math.random()]; const t = w[0] + w[1] + w[2]; w = w.map((x) => x / t); assert.ok(risk(b.C, w) >= risk(b.C, PF.enaz(b.C, true)) - 1e-9); }
  const T = H.bul('portfoy'), r = T.hesap(giris(T)); assert.equal(r.sat.length, 4); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/); assert.match(r.ek, /Teğet portföy/); assert.match(T.hesap(giris(T, { f: 50 })).oz[0][1], /yok/); assert.doesNotMatch(T.hesap(giris(T, { d: '<img/onerror=1> B\n1 2\n3 1\n2 5\n4 4' })).ek, /<img/);
  [['1 2\n2 3', /dönem/], ['1\n2\n3\n4', /2 ile 6/], ['1 2\n2 2\n3 2\n4 2\n1 2', /değişmiyor/], ['1 2\n2 4\n3 6\n5 10\n4 8', /tam karışımı/], ['a b\n1 x\n2 3\n4 5\n6 6', /okunamadı/]].forEach(([d, e]) => assert.throws(() => T.hesap(giris(T, { d })), (x) => e.test(x.soyle), d));
});
test('opsiyon kurucu: başabaş, en yüksek kâr ve kayıp, sınırsız durumlar', () => {
  const g = (s) => OP.incele(OP.bacaklar(s)); let x = g('1 C 100 8\n1 P 100 4'); assert.deepEqual(Array.from(x.be), [88, 112]); assert.equal(x.en, Infinity); assert.equal(x.az, -12);
  x = g('1 C 95 9\n-1 C 110 3'); assert.equal(x.en, 9); assert.equal(x.az, -6); assert.deepEqual(Array.from(x.be), [101]); x = g('1 S 0 100\n-1 C 110 5'); assert.equal(x.en, 15); assert.equal(x.az, -95); x = g('-1 C 100 8'); assert.equal(x.az, -Infinity); assert.equal(x.en, 8); assert.deepEqual(Array.from(x.be), [108]);
  x = g('1 C 90 13\n-2 C 100 7\n1 C 110 3'); assert.equal(x.en, 8); assert.equal(x.az, -2); assert.deepEqual(Array.from(x.be), [92, 108]); x = g('1 P 100 6'); assert.equal(x.en, 94); x = g('1 S 0 100\n1 P 100 0'); assert.ok(x.be.includes(100)); assert.equal(x.az, 0);
  for (let i = 0; i < 200; i++) { const B = OP.bacaklar(Array.from({ length: 1 + i % 5 }, () => (Math.random() < .5 ? '-' : '') + (1 + Math.floor(Math.random() * 3)) + ' ' + 'CPS'[Math.floor(Math.random() * 3)] + ' ' + (70 + 5 * Math.floor(Math.random() * 12)) + ' ' + (1 + Math.floor(Math.random() * 20))).join('\n')), q = OP.incele(B); for (let S = 0; S <= 400; S += .5) { const k = OP.kar(B, S); assert.ok(k <= q.en + 1e-9 && k >= q.az - 1e-9); } q.be.forEach((b) => yakin(OP.kar(B, b), 0, 1e-9)); }
  const T = H.bul('opsiyon'); assert.doesNotMatch(JSON.stringify(T.hesap(giris(T))), /NaN|undefined|Infinity/); assert.throws(() => T.hesap(giris(T, { b: '1 C x 5' })), (e) => /sayı/.test(e.soyle));
});
test('öteki tablolar: marj kartla aynı, performans sıralaması ve olanaksız beta uyarısı', () => {
  assert.deepEqual(Array.from(H.dersIcin('inv'), (x) => x.id), ['portfoy', 'opsiyon', 'tahvil', 'marj', 'performans']); const m = H.bul('marj'), u = m.hesap(giris(m)), k = m.hesap(giris(m, { y: 'kisa' })); yakin(sayi(u.oz[2][1]), hes('cagri', { L: 25000, Q: 1000, m: 35 }), 1e-3); yakin(sayi(k.oz[2][1]), hes('acagri', { A: 75000, Q: 1000, m: 35 }), 1e-3); [u, k].forEach((r) => r.sat.forEach((s) => assert.equal(s.length, r.bas.length)));
  const p = H.bul('performans'), r = p.hesap(giris(p)), a = r.sat[0]; yakin(sayi(a[4]), hes('sharpe', { p: 34, f: 20, s: 22 }), 1e-2); yakin(sayi(a[6]), hes('jensen', { p: 34, f: 20, b: .8, m: 30 })); yakin(sayi(a[7]), hes('m2', { f: 20, p: 34, s: 22, k: 25, m: 30 }), 1e-2); assert.throws(() => p.hesap(giris(p, { d: 'X 30 10 2' })), (e) => /bir arada/.test(e.soyle));
});
test('vaka: kartlarla aynı, 8 adım; yeni sayılar hep anlamlı', () => {
  const v = VK.ilk, r = VK.hesap(v); yakin(r.y, hes('ystar', { p: v.m, f: v.f, A: v.A, s: v.s })); yakin(r.ec, hes('ec', { f: v.f, y: r.y, p: v.m })); yakin(r.w, hes('bagis', { b: hes('perpd', { y: v.y }), H: v.H, a: v.z })); yakin(r.N, hes('nkon', { b: v.b, h: 0, V: r.hs * 1e6, F: v.F, k: v.k })); yakin(r.m2, hes('m2', { f: v.f, p: v.rp, s: v.sp, k: v.sm, m: v.rm })); yakin(r.al, hes('jensen', { p: v.rp, f: v.f, b: v.bp, m: v.rm }));
  const A = VK.adimlar(v, r); assert.equal(A.length, 8); A.forEach((a) => assert.ok(bul(a[6]), a[6])); assert.match(W.FORMULO_VAKA.html('inv'), /uydurmadır/); for (let i = 0; i < 300; i++) { const y = VK.yeni(), q = VK.hesap(y); assert.ok(q.w > 0 && q.w < 1 && q.y > 0 && q.y < 1 && q.pv < (1 - q.y) * y.V && y.sp > y.bp * y.sm, JSON.stringify(y)); }
});
test('İngilizcede Türkçe kalmaz; sahne, lab, sayfa bağları ve ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); IV.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); });
  FO.birimDil('en'); IV.forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.en, f.o.s + f.o.u + f.o.en, ...Object.values(f.v).map((x) => x.u + x.en), ...f.anl.map((a) => a.en), f.bag ? f.bag.en : '', f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, /[çğışÇĞİŞöÖüÜ]|milyon/, f.id + ': ' + t); }); FO.birimDil('tr');
  const E = yukle('en'); E.FORMULO_HESAP.dersIcin('inv').forEach((x) => assert.doesNotMatch(JSON.stringify(x.hesap(giris(x))), /[çğışÇĞİŞöÖüÜ]/, x.id)); assert.doesNotMatch(E.FORMULO_VAKA.html('inv'), /[çğışÇĞİŞöÖüÜ]|milyon|yıl/);
  ['veri-inv', 'lab-inv', 'hesap-inv', 'vaka-inv'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase/i, x)); const h = read('formulo/index.html'); ['formulo-veri-eko', 'formulo-veri-inv', 'formulo-lab-eko', 'formulo-lab-inv', 'formulo-hesap-eko', 'formulo-hesap-inv', 'formulo-vaka', 'formulo-vaka-inv', 'formulo'].map((x) => h.indexOf('assets/' + x + '.js"')).reduce((a, b) => { assert.ok(b > a && a >= 0); return b; }, 0); assert.match(read('formulo/assets/formulo.js'), /d\.uyari/);
});
summary();
