/* ==========================================================================
   ACADEX — FORMULO: EKONOMETRİ I-II (tests/formulo-eko.js)

   NEDEN VAR (01.01.2027): BF301 ve BF302 dersleri, "Kendi verinle regresyon" aracı ve
   "Çıktı okuma" sayfası eklendi. Beklenen sayılar Python statsmodels 0.15 ve scipy 1.18
   ile aynı veriden alınmıştır; buradaki kodla üretilmemiştir.
   Çalıştırma:  node tests/formulo-eko.js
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
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-lab', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-cikti'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, DG = FO.dag, CK = W.FORMULO_CIKTI;
const EK = FO.formuller.filter((f) => f.d === 'ec1' || f.d === 'ec2');
const hes = (id, v) => { const f = EK.find((x) => x.id === id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6) * Math.max(1e-12, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const VERI = [[52, 10, 9], [58, 12, 9], [61, 15, 8], [55, 11, 10], [70, 20, 8], [66, 18, 9], [74, 22, 7], [60, 14, 9], [79, 25, 7], [72, 21, 8], [63, 16, 9], [81, 27, 7]];
const Y = VERI.map((r) => r[0]), X = [VERI.map((r) => r[1]), VERI.map((r) => r[2])], o = FO.ols(Y, X);

test('dağılımlar scipy ile aynı: t, F, ki-kare, normal; kritik değerler', () => {
  [[2.3, 28, 0.029112015135652505], [0.5, 1, 0.7048327646991335], [-6, 200, 9.115120348810346e-09], [12, 3, 0.0012450158007893362]].forEach(([t, n, p]) => yakin(DG.tp(t, n), p, 1e-9));
  [[3.5, 3, 60, 0.02076694923786079], [0.2, 10, 5, 0.985131199591887], [120, 1, 200, 3.5347222977592567e-22]].forEach(([F, a, b, p]) => yakin(DG.fp(F, a, b), p, 1e-8));
  [[8, 2, 0.018315638888734182], [3.84, 1, 0.05004352124870519], [60, 30, 0.0009206823961486636], [0.1, 5, 0.9998376833880774]].forEach(([x, k, p]) => yakin(DG.cp(x, k), p, 1e-9));
  yakin(DG.tk(.05, 8), 2.3060041352041662); yakin(DG.tk(.01, 120), 2.617421145106866); yakin(DG.fk(.05, 3, 60), 2.7580782958425836); yakin(DG.fk(.01, 1, 10), 10.04428927339658); yakin(DG.ck(.05, 2), 5.991464547107983); [[-3, 0.0013498980316300933], [0.6, 0.7257468822499265], [1.96, 0.9750021048517795]].forEach(([x, p]) => yakin(DG.Phi(x), p, 1e-9));
});
test('en küçük kareler statsmodels ile aynı: katsayı, hata, t, p, R², F ve testler', () => {
  const B = { b: [37.513594562175, 1.670531787285089, -0.11645341863253122], se: [5.678782344695704, 0.09054020959574403, 0.5073358053049363], t: [6.605922235638203, 18.450717032177213, -0.22953912855122935], p: [9.860132121607128e-05, 1.8466445127783156e-08, 0.8235815816973764], vif: [4.28521924563508, 4.28521924563508] };
  Object.keys(B).forEach((k) => B[k].forEach((q, j) => yakin(o[k][j], q, 1e-7, k + j)));
  const T = { r2: 0.9939992782697865, ar2: 0.9926657845519613, F: 745.4097945739795, pF: 1.0044207941604033e-10, s: 0.8004299901782627, dw: 2.5991612681442016, jb: 0.1903064022851522, jbP: 0.9092336281668578, bp: 3.260798224531182, bpP: 0.19585139183347716, bg: 3.205550637355436, bgP: 0.07338880138420555 }; Object.keys(T).forEach((k) => yakin(o[k], T[k], 1e-6, k));
  assert.equal(FO.ols([1, 2, 3, 4, 5], [[2, 2, 2, 2, 2]]), null, 'sabit X'); assert.equal(FO.ols([1, 2, 3, 4, 5, 7], [[1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10, 12]]), null, 'tam doğrusallık');
});
test('iki ders, 17 konu; kimlik, sembol, aralık tutarlı; uç değerler sonlu', () => {
  assert.deepEqual(Array.from(FO.dersler.filter((d) => d.cikti), (d) => d.kod + ':' + d.konular.length), ['BF301:8', 'BF302:9']); assert.equal(EK.filter((f) => f.d === 'ec1').length, 47); assert.equal(EK.filter((f) => f.d === 'ec2').length, 57); assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  EK.forEach((f) => {
    const D = FO.dersler.find((d) => d.id === f.d); assert.ok(D.konular.some((k) => k.id === f.k) && f.h && f.anl.every((a) => a.tr.length > 15 && a.en.length > 15 && a.tr !== a.en), f.id); if (!f.v) return; const K = Object.keys(f.v);
    for (let i = 0; i < 300; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = i === 0 ? q.val : i < 200 ? (Math.random() < .5 ? q.min : q.max) : Math.min(q.max, q.min + Math.round(Math.random() * (q.max - q.min) / q.st) * q.st); }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); }
    K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
  });
});
test('kartlar gerçek regresyonla aynı sonucu verir', () => {
  const x = X[0], n = x.length, top = (a) => a.reduce((s, q) => s + q, 0), mx = top(x) / n, my = top(Y) / n, sxx = top(x.map((q) => (q - mx) ** 2)), sxy = top(x.map((q, i) => (q - mx) * (Y[i] - my))), b = FO.ols(Y, [x]);
  yakin(hes('ec1-b2', { a: sxy, b: sxx }), b.b[1]); yakin(hes('ec1-b2ham', { n, a: top(x.map((q, i) => q * Y[i])), b: top(x), c: top(Y), d: top(x.map((q) => q * q)) }), b.b[1], 1e-9); yakin(hes('ec1-b1', { y: my, b: b.b[1], x: mx }), b.b[0]); yakin(hes('ec1-seb2', { s: b.s, x: sxx }), b.se[1]); yakin(hes('ec1-seb1', { s: b.s, n, m: mx, x: sxx }), b.se[0]); yakin(hes('ec1-F1', { e: b.ess, r: b.rss, n }), b.t[1] ** 2); yakin(hes('ec1-F', { r: o.r2, k: 3, n }), o.F); yakin(hes('ec1-ar2', { r: o.r2, n, k: 3 }), o.ar2); yakin(hes('ec1-jb', { n, s: o.S, k: o.K }), o.jb);
  const z = X[1], mz = top(z) / n, c = (p, q) => top(p.map((u, i) => u * q[i])), dx = x.map((q) => q - mx), dz = z.map((q) => q - mz), dy = Y.map((q) => q - my); yakin(hes('ec1-cb2', { a: c(dy, dx), b: c(dy, dz), c: c(dx, dx), d: c(dz, dz), e: c(dx, dz) }), o.b[1]); const r23 = c(dx, dz) / Math.sqrt(c(dx, dx) * c(dz, dz)); yakin(hes('ec1-vvar', { s: o.s, x: sxx, r: r23 }), o.se[1]); yakin(hes('ec1-vif', { r: r23 * r23 }), o.vif[0]); yakin(hes('ec2-rho', { d: o.dw }), 1 - o.dw / 2);
  yakin(hes('ec2-lp', { a: 0, b: 1, x: 0 }), .5); const P = (q) => hes('ec2-lp', { a: -3, b: .5, x: q }); yakin((P(8.0001) - P(7.9999)) / .0002, hes('ec2-lme', { b: .5, P: P(8) }), 1e-6); const Q = (q) => hes('ec2-pp', { a: -1.8, b: .3, x: q }); yakin((Q(8.001) - Q(7.999)) / .002, hes('ec2-pme', { b: .3, z: .6 }), 1e-5);
  let s = 0; for (let k = 0; k < 400; k++) s += hes('ec2-koyck', { b: .4, l: .6, k }); yakin(s, hes('ec2-koycklr', { b: .4, l: .6 }), 1e-9); let y = 20; for (let i = 0; i < 3; i++) y = 4 + .6 * y; yakin(hes('ec2-arong', { m: hes('ec2-arort', { c: 4, f: .6 }), f: .6, h: 3, y: 20 }), y);
});
test('regresyon aracı: başlıklı ve başlıksız veri, hatalı girdi, kaçış', () => {
  const T = H.bul('regresyon'), m = 'satis reklam fiyat\n' + VERI.map((r) => r.join(' ')).join('\n'), r = T.hesap({ g: 95, d: m }); assert.equal(r.sat.length, 3); assert.equal(r.sat[1][0], 'reklam'); assert.match(r.oz[0][1], /^satis = 37,514 \+ 1,671·reklam − 0,116·fiyat$/); assert.match(r.ek, /VIF/); assert.match(r.ek, /2,6/);
  const q = T.hesap({ g: 95, d: VERI.map((z) => z[0] + '\t' + z[1]).join('\n') }); assert.match(q.ek, /<svg/); assert.match(q.ek, /Adım adım/); assert.doesNotMatch(q.ek + r.ek, /NaN|undefined/);
  const s = T.hesap({ g: 95, d: '<img/onerror=x> <b>\n1 2\n3 3\n2 5\n6 7\n5 9' }); assert.doesNotMatch(s.ek, /<img|<b>/, 'başlık kaçışlı');
  [['1 2\n2 3', /az/], ['1 2\n3\n4 5', /tutmuyor/], ['1 2\n2 2\n3 2\n5 2\n4 2', /sabit/], ['2 1\n4 2\n6 3\n8 4\n10 5', /kusursuz/], ['y x\n1 a\n2 3', /okunamadı/]].forEach(([d, e]) => assert.throws(() => T.hesap({ g: 95, d }), (x) => e.test(x.soyle), d)); const ex = T.hesap({ g: 95, d: T.m[3] }); assert.ok(H.sayi(ex.oz[1][1]) < .98);
});
test('çıktı okuma: her üretimde boşlar tablodaki sayılardan bulunabilir, tek doğru şık', () => {
  const say = { ec1: new Set(), ec2: new Set() };
  ['ec1', 'ec2'].forEach((id) => { for (let i = 0; i < 60; i++) { const D = CK.D[id], q = D.uret(), B = D.bos(q), S = D.soru(q); D.o = q; const h = CK.html(id); assert.doesNotMatch(h, /NaN|undefined|Infinity/); Object.keys(B).forEach((k) => { assert.ok(h.includes('data-fck-h="' + k + '"'), k); const c = H.sayi(B[k][2].match(/<b>([^<]+)<\/b>(?![\s\S]*<b>)/)[1]); assert.ok(Math.abs(c - B[k][1]) <= Math.max(Math.abs(B[k][1]) * .015, .0015), id + ' ' + k + ' ' + c + ' ' + B[k][1]); const kart = B[k][3][0] === '#' ? B[k][3].slice(1) : id + '-' + B[k][3]; assert.ok(EK.some((f) => f.id === kart), kart); }); S.forEach((s) => { assert.equal(new Set(s[1]).size, s[1].length); assert.ok(s[1][s[2]]); }); say[id].add(S[0][2] + '/' + S[1][2]); } });
  assert.ok(say.ec2.size >= 3, 'farklı tanılar çıkmalı'); assert.ok(say.ec1.size >= 2);
});
test('İngilizcede Türkçe kalmaz; sahne, lab, sayfa bağları ve ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); EK.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); }); assert.equal(new Set(EK.map((f) => f.lab).filter(Boolean)).size, 13);
  FO.birimDil('en'); EK.forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.en, f.o ? f.o.s + f.o.u + f.o.en : '', ...(f.v ? Object.values(f.v).map((x) => x.u + x.en) : []), ...f.anl.map((a) => a.en), f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, /[çğışÇĞİŞöÖüÜ]|dönem/, f.id + ': ' + t); }); FO.birimDil('tr');
  const E = yukle('en'), R = E.FORMULO_HESAP.bul('regresyon').hesap({ g: 95, d: VERI.map((r) => r.slice(0, 2).join(' ')).join('\n') }); assert.doesNotMatch(JSON.stringify(R), /[çğışÇĞİŞöÖüÜ]/); ['ec1', 'ec2'].forEach((id) => assert.doesNotMatch(E.FORMULO_CIKTI.html(id), /[çğışÇĞİŞöÖüÜ]/));
  ['veri-eko', 'lab-eko', 'hesap-eko', 'cikti'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase|EViews/i, x));
  const h = read('formulo/index.html'); ['formulo-veri-fm', 'formulo-veri-eko', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-cikti', 'formulo'].map((x) => h.indexOf('assets/' + x + '.js"')).reduce((a, b) => { assert.ok(b > a && a >= 0); return b; }, 0); assert.match(read('formulo/assets/formulo.js'), /bol\[0\] === 'cikti'/);
});
summary();
