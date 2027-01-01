/* ==========================================================================
   ACADEX — FORMULO: BUS 201 / BUS 202 STATISTICS (tests/formulo-st.js)

   NEDEN VAR (02.01.2027): İşletme istatistiği I-II, örnekleme makinesi, test seçici, dört araç ve
   Fincan Kafe vakası eklendi. Beklenen sayılar scipy 1.18 ile alınmıştır, buradaki kodla üretilmemiştir.
   Çalıştırma:  node tests/formulo-st.js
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
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-veri-inv', 'formulo-veri-kr', 'formulo-veri-muh', 'formulo-veri-st', 'formulo-lab', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-lab-inv', 'formulo-lab-kr', 'formulo-lab-muh', 'formulo-lab-st', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-hesap-inv', 'formulo-hesap-kr', 'formulo-hesap-muh', 'formulo-hesap-st', 'formulo-vaka', 'formulo-vaka-st', 'formulo-arac-st'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.st2, AR = W.FORMULO_ARAC, OL = FO.olas;
const ST = FO.formuller.filter((f) => f.d === 'st1' || f.d === 'st2');
const bul = (id) => ST.find((f) => f.id === id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); Object.keys(v || {}).forEach((k) => assert.ok(k in u, id + '.' + k)); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-9) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));
const G = (...a) => a.map((v, i) => ({ ad: 'G' + i, v }));
const TRH = /[çğışÇĞİŞöÖüÜ]|milyon|\byıl|\bbin\b/;

test('43 + 49 formül, 9 + 9 konu; sembol, aralık ve uç değerler tutarlı; BUS 201 haftalı', () => {
  assert.equal(ST.filter((f) => f.d === 'st1').length, 43); assert.equal(ST.filter((f) => f.d === 'st2').length, 49); assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length); const D1 = FO.dersler.find((x) => x.id === 'st1'), D2 = FO.dersler.find((x) => x.id === 'st2'); assert.match(D1.konular[2].tr, /^4–5\. hafta/); assert.match(D1.ara.h7[0], /Vize/); assert.match(D2.konular[0].tr, /^1\. /);
  [D1, D2].forEach((D) => { assert.equal(D.konular.length, 9); D.konular.forEach((k) => assert.ok(ST.some((f) => f.d === D.id && f.k === k.id), k.id)); });
  ST.forEach((f) => { const K = Object.keys(f.v); assert.ok(f.h && f.anl.every((a) => a.tr.length > 15 && a.en.length > 15 && a.tr !== a.en), f.id + JSON.stringify(f.anl)); K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
    for (let i = 0; i < 200; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = i < 120 ? (Math.random() < .5 ? q.min : q.max) : Math.min(q.max, q.min + Math.round(Math.random() * (q.max - q.min) / q.st) * q.st); }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); } });
});
test('olasılık: binom, Poisson, hipergeometrik scipy ile aynı; toplamları 1; Bayes elle', () => {
  yakin(OL.bin(20, .15, 4), .18212167211195066); yakin(OL.poi(6, 9), .06883848902056285); yakin(OL.hip(50, 5, 8, 1), .42262455398440607); const t = (n, fn) => { let s = 0; for (let i = 0; i <= n; i++) s += fn(i); return s; }; yakin(t(100, (i) => OL.bin(100, .3, i)), 1); yakin(t(100, (i) => OL.poi(20, i)), 1); yakin(t(8, (i) => OL.hip(50, 5, 8, i)), 1); assert.equal(OL.kom(40, 10), 847660528); yakin(hes('st1-bayes', { a: 1, h: 95, y: 4 }), 100 * 95 / (95 + 396));
  yakin(hes('st1-norm', { a: 124 - 39 * 1.96, b: 124 + 39 * 1.96, m: 124, s: 39 }), 95.00042097035593, 1e-9); yakin(hes('st1-normter', { m: 0, s: 1, p: 97.5 }), 1.959963984540054); yakin(hes('st1-gat', { m: 0, s: Math.sqrt(10), n: 10, g: 95 }), 2.262157162798205, 1e-8); yakin(Math.ceil(hes('st1-noran')), 385);
});
test('test araçları scipy ile aynı: t, Welch, eşli, ANOVA, ki-kare', () => {
  const T = H.istest; let r = T('t1', G([13.1, 12.4, 15.2, 11.8, 14.6, 13.9, 12.2, 16.1, 13.5, 12.9, 14.4, 13.0]), 12, .05); yakin(r.st, 4.276043631806472); yakin(r.p, .0013073593433082112, 1e-9);
  r = T('t2', G([96, 104, 88, 112, 99, 107, 93, 118, 101, 95], [85, 79, 92, 74, 88, 97, 81, 70, 90, 83]), 0, .05); yakin(r.st, 4.461375509751062); yakin(r.df, 17.82613836473255); yakin(r.p, .00030824950009847, 1e-9); yakin(r.ga[0], 9.200372634913458, 1e-7); yakin(r.ga[1], 25.599627365086526, 1e-7);
  r = T('tp', G([82, 95, 78, 110, 101, 88, 93, 105, 76, 99], [88, 97, 85, 112, 109, 90, 101, 104, 83, 106]), 0, .05); yakin(r.st, 4.706787243316415); yakin(r.p, .0011095173158219857, 1e-9);
  r = T('an', G([48, 52, 55, 46, 50, 58], [61, 57, 66, 59, 63, 60], [53, 49, 56, 51, 58, 50]), 0, .05); yakin(r.st, 11.212715855573009); yakin(r.p, .0010518003292367812, 1e-9); r = T('ki', G([72, 28], [55, 45]), 0, .05); yakin(r.st, 6.234494660770143); yakin(r.p, .012528533907346701, 1e-9); yakin(r.st, hes('st2-ki22')); r = T('ki', G([20, 30, 50], [35, 25, 40], [10, 45, 15]), 0, .05); yakin(r.st, 36.41008634222921); assert.equal(r.df, 4);
  yakin(hes('st2-kw', { a: 19, b: 38, c: 21, n: 4 }), 4.192307692307693); yakin(hes('st2-fanova', { b: 720, k: 3, w: 1746, n: 30 }), hes('st2-ssb') / 2 / (hes('st2-ssw') / 27)); yakin(hes('st2-welch', { x: 101.3, y: 83.9, a: 9.57, n: 10, b: 8.3, m: 10 }), 4.3436, 1e-3);
});
test('kendi verinle test aracı: beş seçenek, karar cümlesi ve uyarılar; bozuk veri reddedilir', () => {
  const T = H.bul('istest'), D = { t1: '13,1 12,4 15,2 11,8 14,6 13,9', t2: 'Merkez: 96 104 88 112\nSahil: 85 79 92 74', tp: 'Once: 82 95 78 110\nSonra: 88 97 85 112', an: 'A: 48 52 55\nB: 61 57 66\nC: 53 49 56', ki: 'Merkez: 72 28\nSahil: 55 45' }; Object.keys(D).forEach((y) => { const r = T.hesap(giris(T, { y, d: D[y] })); assert.match(r.ek, /H₀/); assert.match(r.oz[2][1], /H₀ reddedil/); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/); r.sat.forEach((s) => assert.equal(s.length, r.bas.length)); });
  assert.match(T.hesap(giris(T, { y: 'ki', d: 'A: 3 2\nB: 1 4' })).not, /Fisher/); assert.doesNotMatch(T.hesap(giris(T, { y: 't2', d: '<img src=x>: 1 2 3\nB: 4 5 7' })).ek, /<img/); [['t1', '5'], ['t1', '5 5 5'], ['t2', 'A: 1 2'], ['tp', 'A: 1 2 3\nB: 1 2'], ['an', 'A: 1 2\nB: 2 3'], ['ki', 'A: 1 2\nB: 3'], ['ki', 'A: 0 2\nB: 0 3'], ['ki', 'A: 1,5 2\nB: 3 4'], ['t2', 'A: 1 x\nB: 2 3']].forEach(([y, d]) => assert.throws(() => T.hesap(giris(T, { y, d })), (e) => !!e.soyle, y + d));
});
test('veri özeti ve dağılım hesaplayıcı scipy ile aynı', () => {
  const T = H.bul('ozet'), r = T.hesap(giris(T)); yakin(sayi(r.oz[0][1]), 125.55); yakin(sayi(r.oz[1][1]), 120); yakin(sayi(r.oz[2][1]), 31.54, 1e-3); assert.equal(r.oz[3][1], '238'); assert.equal(r.sat[3][1], '106,75 · 135,75'); yakin(sayi(r.sat[8][1]), 2.48, 1e-2); assert.match(r.not, /sağa çarpık/); assert.match(r.ek, /<svg/); ['1 2 3', '1 2 x 4'].forEach((d) => assert.throws(() => T.hesap(giris(T, { d })), (e) => !!e.soyle)); assert.doesNotMatch(JSON.stringify(T.hesap(giris(T, { d: '5 5 5 5' }))), /undefined|Infinity/);
  const D = H.dagilim; yakin(D('t', 2.262, 9).ust, .025006422751227313, 1e-8); yakin(D('t', -2.262, 9).alt, .025006422751227313, 1e-8); yakin(D('F', 3.354, 2, 27).ust, .05000523991584749, 1e-8); yakin(D('k', 7.815, 3).ust, .049993902974883875, 1e-8); yakin(D('b', 4, 20, 15).alt, .8298468462686539); yakin(D('p', 9, 6).alt, .9160759830051242); yakin(D('b', 4, 20, 15).ust + D('b', 3, 20, 15).alt, 1);
  const Q = H.bul('dagilim'); [['z', 1.96, 1, 1], ['t', -2.262, 9, 1], ['k', 7.8, 3, 1], ['k', .5, 1, 1], ['F', 3.35, 2, 27], ['F', 1, 1, 5], ['b', 4, 20, 15], ['b', 0, 5, 0], ['p', 9, 6, 1]].forEach(([y, x, a, b]) => assert.doesNotMatch(JSON.stringify(Q.hesap(giris(Q, { y, x, a, b }))), /NaN|undefined|Infinity/, y + x)); yakin(sayi(Q.hesap(giris(Q, { y: 't', x: 1, a: 9 })).oz[2][1]), 1.833, 1e-3); [['b', 21, 20, 15], ['b', 1.5, 20, 15], ['k', -1, 3, 1], ['t', 1, 0, 1], ['p', 2, 0, 1]].forEach(([y, x, a, b]) => assert.throws(() => Q.hesap(giris(Q, { y, x, a, b })), (e) => !!e.soyle));
});
test('satış tahmini: saf trend ve mevsimde hata sıfır, en iyi yöntem seçilir', () => {
  const S = [.9, .8, 1.05, 1.25], Yt = Array.from({ length: 20 }, (_, i) => 100 + 3 * (i + 1)), Ys = Yt.map((y, i) => y * S[i % 4]), P = H.tahmin; P.YO.tr(Yt, [1, 2]).forEach((x, i) => yakin(x, 100 + 3 * (21 + i))); P.mevsim(Ys, 4).forEach((x, i) => yakin(x, S[i], 2e-2)); P.YO.ms(Ys, [1, 2, 3, 4], { m: 4 }).forEach((x, i) => yakin(x, (100 + 3 * (21 + i)) * S[i], 2e-2)); yakin(P.YO.ho([1, 2, 3, 4], [1], { k: 2 })[0], 3.5); yakin(P.YO.ud([10, 20], [1], { a: .3 })[0], 13);
  const T = H.bul('tahmin'), r = T.hesap(giris(T)); assert.equal(r.oz[0][1], 'Trend × mevsim'); assert.equal(r.sat.length, 5); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/); assert.equal(T.hesap(giris(T, { m: 1 })).sat.length, 4); [{ d: '1 2 3' }, { a: 2 }, { h: 0 }, { k: 1.5 }, { k: 14 }].forEach((d) => assert.throws(() => T.hesap(giris(T, d)), (e) => !!e.soyle));
});
test('örnekleme makinesi: ortalama ve standart hata kurama uyar', () => {
  ['n', 'd', 'c', 'i'].forEach((k) => { const Q = AR.ornekleme.kutle(k); yakin(Q.P.reduce((a, b) => a + b, 0), 1); const s = { k, n: 25, M: [], son: [] }; AR.ornekleme.ornekle(s, 12000); assert.equal(s.son.length, 25); const m = s.M.reduce((a, b) => a + b, 0) / s.M.length, sd = Math.sqrt(s.M.reduce((a, b) => a + (b - m) ** 2, 0) / s.M.length), se = Q.s / 5; assert.ok(Math.abs(m - Q.m) < 6 * se / Math.sqrt(12000), k); assert.ok(Math.abs(sd / se - 1) < .05, k + sd / se); const ic = s.M.filter((x) => Math.abs(x - Q.m) < 1.96 * se).length / s.M.length; assert.ok(ic > .935 && ic < .965, k + ic); assert.doesNotMatch(AR.ornekleme.html(s), /NaN|undefined/); }); assert.match(AR.ornekleme.html({ k: 'c', n: 5, M: [], son: [] }), /Örneklem çek/);
});
test('test seçici: her testin senaryosu, kartı ve çeldiricisi var; yol ağacı her teste ulaşır', () => {
  const X = AR.testsec; Object.keys(X.TS).forEach((k) => { assert.ok(X.SN.some((s) => s[0] === k), k); assert.ok(bul(X.TS[k][4]), k); assert.ok(X.YK[k].length >= 3 && !X.YK[k].includes(k) && X.YK[k].every((q) => X.TS[q])); }); const u = new Set(), git = (d, n) => { assert.ok(n < 8); if (X.TS[d]) return u.add(d); assert.ok(X.YOL[d], d); X.YOL[d][2].forEach((c) => git(c[2], n + 1)); }; git('b', 0); assert.equal(u.size, Object.keys(X.TS).length);
  const s = { m: 'a', d: 0, n: 0, r: 0, yol: ['b'] }, g = new Set(); for (let i = 0; i < X.SN.length; i++) { X.yeni(s); assert.equal(new Set(s.se).size, 4); assert.ok(s.se.includes(s.q[0])); g.add(s.q); assert.match(X.html(s), /data-ts=/); s.c = s.se[0]; assert.match(X.html(s), /Sıradaki senaryo/); } assert.equal(g.size, X.SN.length); s.m = 'y'; s.yol = ['b', 'k', 'ks', 'k2', 'tp']; assert.match(X.html(s), /Eşleştirilmiş t testi/);
});
test('vaka: kartlarla aynı, 8 adım, kart bağları geçerli; yeni sayılar sonlu', () => {
  const v = VK.ilk, r = VK.hesap(v); yakin(r.m, hes('st1-agirlik', { a: v.a, x: v.x, b: v.b, y: v.y })); yakin(r.u, hes('st1-gat', { m: r.m, s: v.s, n: 30, g: 95 }), 1e-8); yakin(r.nn, hes('st1-nort', { s: v.s, e: v.e, g: 95 })); yakin(r.w, hes('st2-welch', { x: r.m, y: v.m2, a: v.s, n: 30, b: v.s2, m: v.n2 })); yakin(r.z, hes('st2-p2', { a: 100 * v.k1 / v.n1, b: 100 * v.k2 / v.n3, n: v.n1, m: v.n3 })); yakin(r.yh, hes('st2-tahmin', { m: r.m, b: hes('st2-egim', { r: v.r, b: v.sy, a: v.sx }), x: v.t0, a: v.mx })); yakin(r.F, hes('st2-mevt', { t: r.T, s: v.si }));
  const A = VK.adimlar(v, r); assert.equal(A.length, 8); A.forEach((a) => assert.ok(a[6][0] === '#' ? bul(a[6].slice(1)) : bul('st2-' + a[6]), a[6])); assert.match(W.FORMULO_VAKA.html('st2'), /href="#\/st1\/st1-agirlik"/); for (let i = 0; i < 300; i++) Object.values(VK.hesap(VK.yeni())).forEach((x) => assert.ok(Number.isFinite(x)));
});
test('İngilizcede Türkçe kalmaz; sahne, lab, yol ve ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); ST.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); });
  const E = yukle('en'); E.FORMULO.birimDil('en'); E.FORMULO.formuller.filter((f) => /^st\d/.test(f.d)).forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.o.s, f.en, f.o.u + f.o.en, ...Object.values(f.v).map((x) => x.u + x.en), ...f.anl.map((a) => a.en), f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, TRH, f.id + ': ' + t); });
  const EH = E.FORMULO_HESAP; ['ozet', 'tahmin'].forEach((id) => assert.doesNotMatch(JSON.stringify(EH.bul(id).hesap(giris(EH.bul(id)))), TRH, id)); ['z', 't', 'k', 'F', 'b', 'p'].forEach((y) => assert.doesNotMatch(JSON.stringify(EH.bul('dagilim').hesap({ y, x: 2, a: 9, b: 27, q: 5 })), TRH, y)); [['t1', '1 2 4'], ['t2', 'A: 1 2 4\nB: 5 7 9'], ['tp', 'A: 1 2 4\nB: 5 7 8'], ['an', 'A: 1 2\nB: 3 5\nC: 2 9'], ['ki', 'A: 9 8\nB: 7 15']].forEach(([y, d]) => assert.doesNotMatch(JSON.stringify(EH.bul('istest').hesap({ y, d, h: 2, q: 5 })), TRH, y));
  assert.doesNotMatch(E.FORMULO_VAKA.html('st2'), TRH); const X = E.FORMULO_ARAC; assert.doesNotMatch(X.ornekleme.html({ k: 'i', n: 20, M: Array(50).fill(50), son: [50] }), TRH); const s = { m: 'a', d: 0, n: 0, r: 0, yol: ['b'] }; X.testsec.SN.forEach(() => { X.testsec.yeni(s); assert.doesNotMatch(X.testsec.html(s).replace(/İzmir/g, ''), TRH); s.c = s.q[0]; assert.doesNotMatch(X.testsec.html(s).replace(/İzmir/g, ''), TRH); }); s.m = 'y'; assert.doesNotMatch(X.testsec.html(s), TRH);
  ['veri-st', 'lab-st', 'hesap-st', 'vaka-st', 'arac-st'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase/i, x)); const h = read('formulo/index.html'); ['formulo-veri-muh', 'formulo-veri-st', 'formulo-lab-muh', 'formulo-lab-st', 'formulo-hesap-muh', 'formulo-hesap-st', 'formulo-vaka', 'formulo-vaka-st', 'formulo-arac-st', 'formulo'].map((x) => h.indexOf('assets/' + x + '.js"')).reduce((a, b) => { assert.ok(b > a && a >= 0); return b; }, 0); assert.match(read('formulo/assets/formulo.js'), /bol\[0\] === 'arac'/); assert.match(read('supabase/functions/formulo-hoca/index.ts'), /İşletme İstatistiği/);
});
test('dayanıklılık (01.01.2027): kredi dosyası gelmese de istatistik hesaplar; tek kart hatası sayfayı gizlemez; eksik dosyada sayfa bir kez yenilenir', () => {
  const X = { matchMedia: () => ({ matches: false }), document: { createElement: () => ({}) }, localStorage: { getItem: () => null } }; X.window = X; const c = vm.createContext(X);
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-veri-st'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), c));
  X.FORMULO.formuller.filter((f) => /^st/.test(f.d) && f.o).forEach((f) => { const d = {}; Object.keys(f.v).forEach((k) => { d[k] = f.v[k].val; }); assert.ok(Number.isFinite(f.o.f(d)), f.id); assert.ok(Math.abs(f.o.f(d) - bul(f.id).o.f(d)) < 1e-9, f.id); });
  assert.match(read('formulo/assets/formulo.js'), /try \{ kartKur\(k\); \} catch/);
  const h = read('formulo/index.html'); assert.ok(h.indexOf("'fo.yenile'") > 0 && h.indexOf("'fo.yenile'") < h.indexOf('<link rel="stylesheet"'), 'dinleyici ilk dosyadan önce');
  [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m) => new vm.Script(m[1]));   /* satır içi betikler sözdizimce geçerli */
  assert.match(read('_headers'), /\n\/formulo\/\*\n {2}Cache-Control: no-cache, must-revalidate/);
});
summary();
