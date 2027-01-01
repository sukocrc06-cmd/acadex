/* ==========================================================================
   ACADEX — FORMULO: BUS 105 / BUS 106 ACCOUNTING (tests/formulo-muh.js)

   NEDEN VAR (02.01.2027): Muhasebe I-II, yevmiye alıştırması, muhasebe döngüsü masası, stok,
   amortisman, mutabakat, şüpheli alacak ve nakit akış tabloları ile Pusula Danışmanlık vakası eklendi.
   Muhasebenin kendi denetimleri kullanılır: borç = alacak, varlık = borç + özkaynak, kapanışta sıfır.
   Çalıştırma:  node tests/formulo-muh.js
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
  ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-finans', 'formulo-veri-fm', 'formulo-veri-eko', 'formulo-veri-inv', 'formulo-veri-kr', 'formulo-veri-muh', 'formulo-lab', 'formulo-lab-ek', 'formulo-lab-eko', 'formulo-lab-inv', 'formulo-lab-kr', 'formulo-lab-muh', 'formulo-hesap', 'formulo-hesap-eko', 'formulo-hesap-inv', 'formulo-hesap-kr', 'formulo-hesap-muh', 'formulo-vaka', 'formulo-vaka-muh', 'formulo-yevmiye'].forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.acc1, Y = W.FORMULO_YEVMIYE, P = FO.hesapPlani;
const MU = FO.formuller.filter((f) => f.d === 'acc1' || f.d === 'acc2');
const bul = (id) => MU.find((f) => f.id === id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); Object.keys(v || {}).forEach((k) => assert.ok(k in u, id + '.' + k)); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-9) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));
const TRH = /[çğışÇĞİŞöÖüÜ]|milyon|milyar|\byıl|\bbin\b/;

test('34 + 50 formül, 8 + 10 konu; sembol, aralık, uç değerler ve uyarı tutarlı', () => {
  assert.equal(MU.filter((f) => f.d === 'acc1').length, 34); assert.equal(MU.filter((f) => f.d === 'acc2').length, 50); assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  ['acc1', 'acc2'].forEach((d, i) => { const D = FO.dersler.find((x) => x.id === d); assert.equal(D.konular.length, [8, 10][i]); assert.match(D.uyari[0], /örnektir/); assert.ok(D.yevmiye); D.konular.forEach((k) => assert.ok(MU.some((f) => f.d === d && f.k === k.id), k.id)); });
  MU.forEach((f) => { const K = Object.keys(f.v); assert.ok(f.h && f.anl.every((a) => a.tr.length > 15 && a.en.length > 15 && a.tr !== a.en), f.id); K.forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
    for (let i = 0; i < 200; i++) { const v = {}; K.forEach((k) => { const q = f.v[k]; v[k] = i < 120 ? (Math.random() < .5 ? q.min : q.max) : Math.min(q.max, q.min + Math.round(Math.random() * (q.max - q.min) / q.st) * q.st); }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + JSON.stringify(v)); } });
});
test('hesap planı: kod sınıfı ile tür uyumlu (1-2 varlık, 3-4 borç, 5 özkaynak, 6-7 sonuç)', () => {
  const T = { 1: 'AX', 2: 'AX', 3: 'L', 4: 'LN', 5: 'ED', 6: 'RCGO', 7: 'G' }; Object.keys(P).forEach((k) => assert.ok(T[P[k].kod[0]].includes(P[k].t), k)); assert.equal(FO.hesapAd('CASH'), 'Cash (100 Kasa)'); assert.equal(FO.hesapAd('CASH', true), 'Cash (100)'); ['100:Kasa', '120:Alıcılar', '153:Ticari Mallar', '191:İndirilecek KDV', '257:Birikmiş Amortismanlar', '320:Satıcılar', '391:Hesaplanan KDV', '500:Sermaye', '690:Dönem Kârı veya Zararı'].forEach((s) => { const [a, b] = s.split(':'); assert.ok(Object.values(P).some((x) => x.kod === a && x.tr === b), s); });
});
test('kartlar: mutabakat iki yandan aynı, amortisman toplamı, FIFO+stok, tahvil nominale ulaşır', () => {
  yakin(hes('acc2-banka'), hes('acc2-defter')); let t = 0; for (let y = 1; y <= 4; y++) t += hes('acc2-azalan', { C: 500000, n: 5, t: y }); yakin(500000 - t, 500000 * .6 ** 4); yakin(hes('acc2-fifo') + 150 * 60, 28000); yakin(hes('acc2-lifo') + 150 * 50, 28000); yakin(hes('acc2-ort') * 500, 28000);
  let b = hes('acc2-tfiyat', { F: 1000, c: 25, i: 30, n: 5 }); for (let y = 0; y < 5; y++) { yakin(hes('acc2-tfaizg', { b, i: 30 }) - 250, hes('acc2-titfa', { b, i: 30, F: 1000, c: 25 })); b += hes('acc2-titfa', { b, i: 30, F: 1000, c: 25 }); } yakin(b, 1000); yakin(hes('acc2-kdvh', { t: 12000, v: 20 }), 10000); yakin(hes('acc2-eps', { n: 900000, d: 120000, a: 200000, b: 60000, m: 4 }), 780000 / 220000); yakin(hes('acc2-reeskont', { n: 200000, i: 40, g: 75 }) * (1 + .4 * 75 / 360), 200000); yakin(hes('acc1-yer', { a: 7, b: 1, k: 2 }), 7100 - 1700); yakin(hes('acc1-ksm', { L: 36600, E: 128600, b: 600 }), 165800);
});
test('amortisman planı: üç yöntem de toplamı tam dağıtır, kıst yıl ve hurda sınırı', () => {
  [[500, 50, 5, 12], [500, 50, 5, 4], [900, 0, 8, 1], [300, 200, 10, 6], [100, 5, 1, 12], [100, 5, 1, 7], [100, 5, 2, 12]].forEach(([C, S, n, m]) => { const D = FO.amortisman(C, S, n, m); D.forEach((d, i) => { assert.equal(d.length, m < 12 ? n + 1 : n); yakin(d.reduce((a, b) => a + b, 0), C - S, 1e-9, i); assert.ok(d.every((x) => x >= -1e-9)); }); }); assert.deepEqual(Array.from(FO.amortisman(500000, 50000, 5)[1], Math.round), [200000, 120000, 72000, 43200, 14800]);
  const T = H.bul('amortisman'), r = T.hesap(giris(T)); assert.equal(r.sat.length, 5); yakin(sayi(r.sat[4][2]), 50000); yakin(sayi(r.sat[4][4]), 50000); yakin(sayi(r.sat[4][6]), 50000); yakin(sayi(r.sat[1][5]), 108000); [{ S: 600000 }, { n: 2.5 }, { m: 13 }, { u: 'x' }, { u: '0' }].forEach((d) => assert.throws(() => T.hesap(giris(T, d)), (e) => !!e.soyle));
});
test('stok: üç yöntemde maliyet + stok aynı; FIFO iki sistemde aynı; elle çözüm; fazla satış hatası', () => {
  const E = [['A', 200, 50], ['A', 300, 60], ['S', 350, 90], ['A', 250, 66], ['S', 180, 95]].map(([t, n, p]) => ({ t, n, p })); yakin(H.stok(E, 'F', true).c, 200 * 50 + 300 * 60 + 30 * 66); yakin(H.stok(E, 'L', true).c, 300 * 60 + 50 * 50 + 180 * 66); yakin(H.stok(E, 'O', true).c, 350 * 56 + 180 * (150 * 56 + 250 * 66) / 400); yakin(H.stok(E, 'L', false).c, 250 * 66 + 280 * 60); yakin(H.stok(E, 'O', false).c, 530 * 44500 / 750);
  for (let i = 0; i < 200; i++) { let q = 0; const X = []; for (let j = 0; j < 12; j++) { const s = q > 5 && Math.random() < .5, n = s ? 1 + Math.floor(Math.random() * q) : 1 + Math.floor(Math.random() * 100); X.push({ t: s ? 'S' : 'A', n, p: 10 + Math.floor(Math.random() * 90) }); q += s ? -n : n; } const T = X.reduce((a, e) => a + (e.t === 'A' ? e.n * e.p : 0), 0); [true, false].forEach((s) => ['F', 'O', 'L'].forEach((y) => { const r = H.stok(X, y, s); yakin(r.c + r.k, T, 1e-7); assert.ok(r.k >= -1e-6); })); yakin(H.stok(X, 'F', true).c, H.stok(X, 'F', false).c, 1e-7); }
  const T = H.bul('stok'); assert.equal(T.hesap(giris(T)).sat.length, 3); ['A 5 10\nS 6 20', 'B 5 10', '', 'A 5'].forEach((d) => assert.throws(() => T.hesap(giris(T, { d })), (e) => !!e.soyle));
});
test('döngü masası: her kayıt kümesinde mizan ve bilanço denk, kapanış hesapları sıfırlar', () => {
  const K = Object.keys(P).filter((k) => k !== 'IS'); for (let i = 0; i < 300; i++) { const R = Array.from({ length: 1 + i % 25 }, () => { const b = K[Math.floor(Math.random() * K.length)]; let a; do a = K[Math.floor(Math.random() * K.length)]; while (a === b); return { t: Math.random() < .3 ? 'D' : 'K', b, a, x: 1 + Math.floor(Math.random() * 9999) }; }), o = H.dongu.hesapla(R); yakin(o.A, o.L + o.oz, 1e-9); yakin(o.Z.reduce((s, z) => s + z.n, 0), 0, 1e-9); yakin(o.m1, o.Z.reduce((s, z) => s + Math.max(0, -z.n), 0)); }
  const T = H.bul('dongu'), o = H.dongu.hesapla(H.dongu.oku(T.m[3])); yakin(o.m0, 193000); yakin(o.ni, 32600); yakin(o.A, 165200); assert.equal(o.ters.length, 0); const bak = {}; o.Z.forEach((z) => { bak[FO.hesapAd(z.k)] = z.n; }); H.dongu.kapanis(o).forEach(([b, a, x]) => { bak[b] = (bak[b] || 0) + sayi(x); bak[a] = (bak[a] || 0) - sayi(x); }); o.Z.forEach((z) => { if ('RGCD'.includes(P[z.k].t)) yakin(bak[FO.hesapAd(z.k)], 0); }); yakin(bak[FO.hesapAd('IS')], 0); yakin(-bak[FO.hesapAd('RE')], 28600);
  const r = T.hesap({ d: T.m[3] }); assert.match(r.ek, /Büyük defter/); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined/); assert.match(T.hesap({ d: 'K SAL CASH 500' }).not, /ters bakiye/); ['', 'K CASH CASH 5', 'K CASH CAP x', 'K CASH CAP -5', 'K XX CAP 5'].forEach((d) => assert.throws(() => T.hesap({ d }), (e) => !!e.soyle));
});
test('mutabakat, yaşlandırma ve nakit akışı tabloları kartlarla aynı; fark bildirilir', () => {
  const M = H.bul('mutabakat'); assert.equal(M.hesap(giris(M)).oz[2][1], 'tutuyor'); assert.match(M.hesap(giris(M, { m: 400 })).oz[2][1], /fark/); const S = H.bul('supheli'), s = S.hesap(giris(S)); yakin(sayi(s.oz[0][1]), 4800 + 6000 + 6250 + 7500); yakin(sayi(s.oz[1][1]), 20550); yakin(sayi(s.oz[3][1]), 18000); assert.match(S.hesap(giris(S, { k: 50000 })).ek, /Allowance for Doubtful Accounts \(129 Şüpheli Alacak Karşılığı\)<\/td><td>Bad Debt/);
  const N = H.bul('nakitakis'), v = giris(N), n = N.hesap(v); yakin(sayi(n.oz[0][1]), 180 + 60 - 10 - 35 - 25 + 4 + 15 + 6); yakin(sayi(n.oz[1][1]), -170); yakin(sayi(n.oz[2][1]), 10); assert.equal(n.oz[3][1], 'tutuyor'); assert.match(N.hesap(giris(N, { c1: 100 })).oz[3][1], /fark/); yakin(hes('acc2-cfo', { n: 180, a: 60, g: 10, r: 35, s: 25, b: 15 }), 185);
});
test('yevmiye: her işlem denk, artı tutarlı, seçenekte cevap var, denetim doğru çalışır', () => {
  assert.ok(Y.Q.filter((q) => q.d === 'acc1').length >= 28 && Y.Q.filter((q) => q.d === 'acc2').length >= 24); Y.Q.forEach((q) => { assert.ok(Y.GR[q.d].some((g) => g[0] === q.g)); for (let i = 0; i < 60; i++) { const t = q.fn(), B = t.e.filter((e) => e[1] === 'B'), A = t.e.filter((e) => e[1] === 'A'), T = (X) => X.reduce((s, e) => s + e[2], 0); yakin(T(B), T(A), 1e-9, t.tr); assert.ok(t.e.every((e) => P[e[0]] && e[2] > 0), t.tr + JSON.stringify(t.e)); assert.equal(new Set(t.e.map((e) => e[0])).size, t.e.length); assert.ok(t.sor == null || t.sor < t.e.length); assert.doesNotMatch(t.tr + t.en, /undefined|NaN|#/); assert.doesNotMatch(t.en, TRH); t.e.forEach((e) => assert.ok(Y.neden(e[0], e[1]).length > 10, e.join())); } });
  ['acc1', 'acc2'].forEach((d) => { const s = { d: 0, n: 0, r: 0, g: '' }; for (let i = 0; i < 120; i++) { const S = Y.yeniSoru(d, s), c = {}; assert.ok(S.h.length >= 4 && S.h.length <= 7, S.h.length); S.t.e.forEach((e) => { assert.ok(S.h.includes(e[0])); c[e[0]] = e[1]; }); const x = S.t.sor == null ? NaN : S.t.e[S.t.sor][2]; assert.ok(Y.denetle(S, c, x).ok); if (S.t.sor != null) { assert.ok(!Y.denetle(S, c, x * 1.1 + 5).ok && Y.denetle(S, c, x * 1.1 + 5).hesap); } const w = Object.assign({}, c); w[S.t.e[0][0]] = S.t.e[0][1] === 'B' ? 'A' : 'B'; assert.ok(!Y.denetle(S, w, x).ok); const ek = S.h.find((k) => !c[k]); assert.ok(!Y.denetle(S, Object.assign({ [ek]: 'B' }, c), x).ok); s.S = S; assert.match(Y.html(d, s), /Kontrol et/); S.c = { v: c, r: { ok: true } }; assert.match(Y.html(d, s), /Sıradaki işlem/); } });
});
test('vaka: döngü motoruyla ve kartlarla aynı, 8 adım, yeni sayılarda bilanço denk', () => {
  const kayit = (v, r) => [['CASH', 'CAP', v.s], ['PRE', 'CASH', v.k], ['EQP', 'CASH', v.p], ['EQP', 'NP', v.q - v.p], ['SUP', 'AP', v.m], ['CASH', 'SREV', v.n], ['AR', 'SREV', v.a], ['CASH', 'UNE', v.u], ['SAL', 'CASH', v.w], ['CASH', 'AR', v.t], ['AP', 'CASH', v.o], ['DIV', 'CASH', v.d]].map(([b, a, x]) => ({ t: 'K', b, a, x })).concat([['RENT', 'PRE', v.k / 3], ['SUPE', 'SUP', v.m - v.r], ['DEP', 'ACC', v.q / v.y / 12], ['UNE', 'SREV', v.u / 3 * v.h], ['INTE', 'INTP', (v.q - v.p) * v.i / 100 / 12]].map(([b, a, x]) => ({ t: 'D', b, a, x })));
  for (let i = 0; i < 200; i++) { const v = i ? VK.yeni() : VK.ilk, r = VK.hesap(v), o = H.dongu.hesapla(kayit(v, r)); yakin(r.tb, o.m0); yakin(r.tc, o.m0); yakin(r.ni, o.ni); yakin(r.A, o.A); yakin(r.L, o.L); yakin(r.A, r.L + v.s + r.re); assert.ok(r.c > 0 && r.ni > 0); }
  const A = VK.adimlar(VK.ilk, VK.hesap(VK.ilk)); assert.equal(A.length, 8); A.forEach((a) => assert.ok(bul('acc1-' + a[6]), a[6])); assert.match(W.FORMULO_VAKA.html('acc1'), /uydurma/);
});
test('İngilizcede Türkçe kalmaz; sahne, lab, yol ve ürün kuralı', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); MU.forEach((f) => { assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' ' + f.sh); if (f.lab) assert.ok(W.FOLAB[f.lab] && FO.lablar[f.lab], f.lab); });
  const E = yukle('en'); E.FORMULO.birimDil('en'); E.FORMULO.formuller.filter((f) => /^acc/.test(f.d)).forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.o.s, f.en, f.o.u + f.o.en, ...Object.values(f.v).map((x) => x.u + x.en), ...f.anl.map((a) => a.en), f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, TRH, f.id + ': ' + t); });
  ['dongu', 'stok', 'amortisman', 'mutabakat', 'supheli', 'nakitakis'].forEach((id) => { const x = E.FORMULO_HESAP.bul(id); assert.doesNotMatch(JSON.stringify(x.hesap(giris(x))), TRH, id); }); assert.doesNotMatch(E.FORMULO_VAKA.html('acc1'), TRH); ['acc1', 'acc2'].forEach((d) => { const s = { d: 0, n: 0, r: 0, g: '' }; for (let i = 0; i < 40; i++) { s.S = E.FORMULO_YEVMIYE.yeniSoru(d, s); assert.doesNotMatch(E.FORMULO_YEVMIYE.html(d, s), TRH); s.S.c = { v: {}, r: { ok: false } }; assert.doesNotMatch(E.FORMULO_YEVMIYE.html(d, s), TRH); } });
  ['veri-muh', 'lab-muh', 'hesap-muh', 'vaka-muh', 'yevmiye'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment|fetch\(|supabase/i, x)); const h = read('formulo/index.html'); ['formulo-veri-kr', 'formulo-veri-muh', 'formulo-lab-kr', 'formulo-lab-muh', 'formulo-hesap-kr', 'formulo-hesap-muh', 'formulo-vaka', 'formulo-vaka-muh', 'formulo-yevmiye', 'formulo'].map((x) => h.indexOf('assets/' + x + '.js"')).reduce((a, b) => { assert.ok(b > a && a >= 0); return b; }, 0); assert.match(read('formulo/assets/formulo.js'), /bol\[0\] === 'yevmiye'/);
});
summary();
