/* ==========================================================================
   ACADEX — FORMULO: BF202 FINANCIAL MANAGEMENT (tests/formulo-fm.js)

   NEDEN VAR (01.01.2027): AYBÜ bu dersin haftalık izlencesini yayımlamıyor; ders 12 konu,
   hafta numarası yazılmaz. Sonuçlar ayrı yazılmış hesapla ve özdeşliklerle denetlenir;
   EPS-EBIT, AFN ve nakit dönüşüm süresi kartta, tabloda ve vakada aynı çıkmalıdır.
   Çalıştırma:  node tests/formulo-fm.js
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
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-lab', 'formulo-lab-ek', 'formulo-hesap', 'formulo-vaka', 'formulo-vaka-fm'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.fm;
const FM = FO.formuller.filter((f) => f.d === 'fm'), D = FO.dersler.find((d) => d.id === 'fm');
const bul = (id) => FM.find((f) => f.id === 'fm-' + id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));

test('12 konu, 74 formül; her konuda formül var, hafta numarası yok', () => {
  assert.equal(D.konular.length, 12); assert.equal(FM.length, 74); D.konular.forEach((k) => { assert.ok(FM.some((f) => f.k === k.id), k.id); assert.doesNotMatch(k.tr, /hafta/); });
});
test('kimlik, sembol ve aralıklar tutarlı; uç değerlerde sonuç sonlu', () => {
  assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  FM.forEach((f) => {
    assert.ok(D.konular.some((k) => k.id === f.k) && f.h && f.anl && f.anl.every((a) => a.tr && a.en && a.tr !== a.en), f.id); if (!f.v) return;
    const K = Object.keys(f.v); ['val', 'min', 'max'].forEach((u) => { const v = {}; K.forEach((k) => { v[k] = f.v[k][u]; }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + u); });
    for (let i = 0; i < 200; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = Math.random() < .5 ? q.min : q.max; }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); }
    K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
  });
});
test('zaman değeri ve tahvil: nakit akışlarını tek tek toplayınca aynı', () => {
  const pv = (fn, n, r) => { let s = 0; for (let t = 1; t <= n; t++) s += fn(t) / Math.pow(1 + r, t); return s; };
  yakin(hes('anpv', { P: 500, r: 20, n: 6 }), pv(() => 500, 6, .2)); yakin(hes('pesin', { P: 500, r: 20, n: 6 }), 500 + pv(() => 500, 5, .2)); yakin(hes('anfv', { P: 500, r: 20, n: 6 }), pv(() => 500, 6, .2) * Math.pow(1.2, 6)); yakin(hes('taksit', { K: 100000, r: 1, n: 12 }), 8884.878868, 1e-8);
  yakin(hes('tfiyat', { C: 250, y: 30, n: 4, F: 1000 }), pv((t) => (t === 4 ? 1250 : 250), 4, .3)); yakin(hes('alti', { C: 250, y: 30, n: 4, F: 1000 }), pv((t) => (t === 8 ? 1125 : 125), 8, .15)); yakin(hes('ytm', { C: 120, F: 1000, P: 1000, n: 7 }), 12, 1e-9, 'nominalde YTM = kupon');
  const N = hes('donem', { F: 40000, P: 10000, r: 26 }); yakin(hes('fv', { P: 10000, r: 26, n: N }), 40000); yakin(hes('fv', { P: 8000, r: hes('oran', { F: 27000, P: 8000, n: 3 }), n: 3 }), 27000);
});
test('hisse: iki aşamalı değer, temettüleri uzun uzun iskonto etmekle aynı; g₁ = g₂ ise Gordon', () => {
  let s = 0, d = 4; for (let t = 1; t <= 1500; t++) { d *= t <= 2 ? 1.4 : 1.15; s += d / Math.pow(1.35, t); if (!Number.isFinite(d)) break; } yakin(hes('iki', { D: 4, a: 40, r: 35, g: 15 }), s, 1e-6); yakin(hes('iki', { D: 4, a: 15, r: 35, g: 15 }), hes('gordon', { D: 4, r: 35, g: 15 }));
  yakin(hes('rs', { D: 4 * 1.15, P: hes('gordon', { D: 4, r: 35, g: 15 }), g: 15 }), 35);
});
test('risk, sermaye maliyeti ve bütçeleme', () => {
  const v = { p: .3, a: 50, q: .4, b: 25, c: -10 }, e = .3 * 50 + .4 * 25 - .3 * 10; yakin(hes('beklenen', v), e); yakin(hes('sapma', v), Math.sqrt(.3 * (50 - e) ** 2 + .4 * (25 - e) ** 2 + .3 * (-10 - e) ** 2)); yakin(hes('ihrac', { D: 4.6, P: 23, F: 0, g: 15 }), hes('rs', { D: 4.6, P: 23, g: 15 }));
  yakin(hes('wacc', { d: .4, a: 28, t: 25, p: .1, b: 31, c: 35 }), .4 * 21 + 3.1 + 17.5); const M = hes('mirr', { a: 600, b: 500, c: 400, C: 1000, r: 20 }); yakin(1000 * Math.pow(1 + M / 100, 3), 600 * 1.44 + 600 + 400);
  const n = hes('dpb', { C: 1000, r: 20, A: 400 }); yakin(400 * (1 - Math.pow(1.2, -n)) / .2, 1000); yakin(hes('pi', { P: hes('npv') + 1000, C: 1000 }), 1 + hes('npv') / 1000);
});
test('kaldıraç: DOL ve DFL gerçek değişimle aynı; DTL = DOL × DFL; kayıtsızlıkta EPS’ler eşit', () => {
  const b = { Q: 500, P: 100, V: 40, F: 15000 }, E = (q) => q * 60 - 15000; yakin(hes('dol', b), (E(505) / E(500) - 1) / .01, 1e-9); const s = { I: 200, t: 25, N: 40 }; yakin(hes('dfl', { E: 400, I: 200 }), (hes('eps', { ...s, E: 404 }) / hes('eps', { ...s, E: 400 }) - 1) / .01, 1e-9);
  yakin(hes('dtl', { K: 1500, F: 600, I: 300 }), 1500 / 900 * hes('dfl', { E: 900, I: 300 })); const e = hes('kayitsiz', { a: 60, d: 60, b: 40, c: 20 }); yakin(hes('eps', { E: e, I: 20, t: 25, N: 60 }), hes('eps', { E: e, I: 60, t: 25, N: 40 })); yakin(hes('bbtl', { F: 15000, V: 40, P: 100 }), hes('bb', { F: 15000, V: 40, P: 100 }) * 100);
});
test('işletme sermayesi: EOQ toplam maliyeti en küçük yapar; Baumol birimleri doğru', () => {
  const t = { H: 40, F: 500, D: 10000 }, q = hes('eoq', { D: 10000, F: 500, C: 25, P: 160 }); yakin(q, 500); [-10, 10].forEach((d) => assert.ok(hes('tic', { ...t, Q: q }) < hes('tic', { ...t, Q: q + d }))); yakin(hes('baumol', { F: 200, T: 9000, r: 36 }) * 1000, Math.sqrt(2 * 200 * 9e6 / .36));
  yakin(hes('satici', { s: 2, N: 30, d: 10 }), 37.2448979, 1e-7, '2/10 net 30'); yakin(hes('alacak', { S: 1200, d: hes('dso', { R: 150, S: 1200 }) }), 150);
});
test('hesap tabloları: 5 tablo; nakit bütçesi elle, AFN ve EPS-EBIT kartla aynı', () => {
  assert.deepEqual(Array.from(H.dersIcin('fm'), (x) => x.id), ['kredi', 'oranlar', 'nakit', 'epsebit', 'afn']); H.T.forEach((x) => { const r = x.hesap(giris(x)); r.sat.forEach((s) => assert.equal(s.length, r.bas.length, x.id)); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/, x.id); });
  const n = H.bul('nakit').hesap(giris(H.bul('nakit'), { a: 30, b: 50, c: 20, p: 60, F: 350, N: 150, H: 100, s: '900 1000 1200 1500' })); const c1 = 360 + 500 + 180 - 600 - 350, c2 = 450 + 600 + 200 - 720 - 350; assert.equal(sayi(n.sat[0][5]), c1); assert.equal(sayi(n.sat[1][6]), 150 + c1 + c2);
  const a = H.bul('afn'); yakin(sayi(a.hesap(giris(a)).oz[0][1]), hes('afn', { A: 800, L: 120, g: 25, m: 9, S: 1200, b: .6 })); assert.match(a.hesap(giris(a, { k: 80 })).oz[2][1], /gerekmez/); yakin(sayi(a.hesap(giris(a, { k: 80 })).oz[0][1]), 89 - 470 * .25);
  const e = H.bul('epsebit').hesap(giris(H.bul('epsebit'))); yakin(sayi(e.oz[0][1]), hes('kayitsiz', { a: 45, d: 48, b: 40, c: 20 }), 1e-4);
});
test('vaka: kartlarla aynı sonuç, 8 adım; yeni sayılar hep anlamlı', () => {
  const v = VK.ilk, r = VK.hesap(v); yakin(r.dso, hes('dso', { R: 150, S: 1200 })); yakin(r.icp, 365 / hes('stok', { C: 840, S: 140 })); yakin(r.ccc, hes('ccc', { s: r.icp, a: r.dso, o: r.pdp })); yakin(r.afn, hes('afn', { A: r.A, L: r.Lk, g: v.g, m: v.m, S: v.S, b: v.b / 100 })); yakin(r.tc, hes('satici', { s: v.is, N: v.vd, d: v.idg })); yakin(r.e, hes('kayitsiz', { a: r.Ns, d: r.Id, b: v.N, c: v.I })); yakin(r.eD(r.e), r.eS(r.e)); yakin(r.eD(r.E), hes('eps', { E: r.E, I: r.Id, t: v.t, N: v.N }));
  const A = VK.adimlar(v, r); assert.equal(A.length, 8); A.forEach((a) => assert.ok(bul(a[6]), a[6])); assert.match(W.FORMULO_VAKA.html('fm'), /uydurma bir şirket/); const g = new Set();
  for (let i = 0; i < 300; i++) { const y = VK.yeni(), q = VK.hesap(y); g.add(q.eD(q.E) > q.eS(q.E)); assert.ok(q.F >= 20 && q.ccc > 0 && q.ser > 0 && q.e > 0 && q.Ns > y.N, JSON.stringify(y)); } assert.equal(g.size, 2, 'bazen borç, bazen hisse çıkmalı');
});
test('İngilizcede Türkçe kalmaz; sahne ve lab eksiksiz; ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); FM.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); });
  FO.birimDil('en'); FM.forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.en, f.o ? f.o.s + f.o.u + f.o.en : '', ...(f.v ? Object.values(f.v).map((x) => x.u + x.en) : []), ...f.anl.map((a) => a.en), f.bag ? f.bag.en : '', f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, /[çğışÇĞİŞöÖüÜ]|milyon|bin /, f.id + ': ' + t); }); FO.birimDil('tr');
  const E = yukle('en'); E.FORMULO_HESAP.T.forEach((x) => assert.doesNotMatch(JSON.stringify(x.hesap(giris(x))), /[çğışÇĞİŞöÖüÜ]/, x.id)); assert.doesNotMatch(E.FORMULO_VAKA.html('fm'), /[çğışÇĞİŞöÖüÜ]|milyon|yıl/);
  ['veri-fm', 'vaka-fm'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase/i, x)); assert.match(read('formulo/index.html'), /formulo-veri-fm\.js[\s\S]*formulo-vaka\.js[\s\S]*formulo-vaka-fm\.js[\s\S]*assets\/formulo\.js/);
});
summary();
