/* ==========================================================================
   ACADEX — FORMULO FİNANS DERSLERİ (tests/formulo-cati.js)

   NEDEN VAR (01.01.2027): Formulo'ya Finans ve Bankacılık dersleri eklenmeye başlandı.
   İlk ders BF307 Corporate Finance, AYBÜ izlencesindeki haftalara göre.
     - Sonuçlar ders kitabı örnekleriyle ya da ayrı yazılmış hesapla karşılaştırılır.
     - % birimli değişken formüle ondalık girer (25 % → 0,25).
     - 8. hafta vize, 14. hafta tekrar: bu haftalarda formül yoktur, listede ayraç vardır.
     - İngilizcede Türkçe metin kalmaz; her formülün sahnesi, her lab adının çizimi vardır.
     - Vakadaki sayılar hesap()'tan gelir; hesap tablosuyla aynı değeri vermelidir.
   Çalıştırma:  node tests/formulo-cati.js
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
const W = yukle(), FO = W.FORMULO, H = W.FORMULO_HESAP, VK = W.FORMULO_VAKA.D.cf;
const CF = FO.formuller.filter((f) => f.d === 'cf'), D = FO.dersler.find((d) => d.id === 'cf');
const bul = (id) => CF.find((f) => f.id === 'cf-' + id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));

test('mühendislik dersleri aynen duruyor, üstüne Corporate Finance eklendi', () => {
  assert.equal(FO.formuller.filter((f) => !FO.dersler.find((d) => d.id === f.d).alan).length, 219); assert.equal(CF.length, 70); assert.equal(D.kod, 'BF307');
});
test('haftalar izlenceyle aynı: 8. hafta vize, 14. hafta tekrar, öteki haftaların hepsinde formül var', () => {
  assert.deepEqual(Array.from(D.konular, (k) => k.hf), ['1', '2', '3', '4', '5–6', '7', '9', '10', '11', '12', '13']);
  D.konular.forEach((k) => assert.ok(CF.some((f) => f.k === k.id), 'boş hafta ' + k.hf)); assert.match(D.ara.h7[0], /8\. hafta · Vize/); assert.match(D.ara.h13[0], /14\. hafta/);
});
test('kimlik, sembol ve aralıklar tutarlı; uç değerlerde sonuç sonlu', () => {
  assert.equal(new Set(FO.formuller.map((f) => f.id)).size, FO.formuller.length);
  CF.forEach((f) => {
    assert.ok(D.konular.some((k) => k.id === f.k), f.id); assert.ok(f.h && f.tr && f.en && f.anl && f.anl.every((a) => a.tr && a.en && a.tr !== a.en), f.id); if (!f.v) return;
    ['val', 'min', 'max'].forEach((u) => { const v = {}; Object.keys(f.v).forEach((k) => { v[k] = f.v[k][u]; }); assert.ok(Number.isFinite(f.o.f(v)), f.id + ' ' + u); });
    Object.keys(f.v).forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); });
  });
});
test('değerleme: kapalı biçim formüller nakit akışlarının tek tek toplamına eşit', () => {
  const pv = (fn, n, r) => { let s = 0; for (let t = 1; t <= n; t++) s += fn(t) / Math.pow(1 + r, t); return s; };
  yakin(hes('anpv', { C: 1000, r: 10, n: 7 }), pv(() => 1000, 7, .1)); yakin(hes('gan', { C: 1000, r: 20, g: 10, n: 5 }), pv((t) => 1000 * Math.pow(1.1, t - 1), 5, .2)); yakin(hes('perp', { C: 1000, r: 15, g: 5 }), pv((t) => 1000 * Math.pow(1.05, t - 1), 2000, .15));
  yakin(hes('tahvil', { C: 100, y: 12, n: 5, F: 1000 }), pv((t) => (t === 5 ? 1100 : 100), 5, .12)); yakin(hes('taksit', { P: 100000, r: 1, n: 12 }), 8884.878868, 1e-8); yakin(hes('ear', { A: 12, k: 12 }), 12.682503, 1e-6);
  yakin(hes('npv', { C: 1000, a: 500, b: 500, c: 500, r: 10 }), 243.425995, 1e-6); yakin(hes('npv', { C: 1000, a: 600, b: 600, c: 0, r: 100 * H.ivo([-1000, 600, 600])[0] }), 0, 1e-6); yakin(hes('reel', { r: 44, i: 20 }), 20);
});
test('mali tablo ve bütçeleme: DuPont = ROE, EBIT başabaşta sıfır, FCF elle hesapla aynı', () => {
  yakin(hes('dupont', { m: 100 * 165 / 3000, d: 3000 / 2000, k: 2000 / 800 }), hes('roe', { K: 165, B: 800 })); const Q = hes('basabas', { F: 6000, A: 2000, p: 100, c: 50 }); yakin(Q * 50 - 8000, 0);
  yakin(hes('fcf', { E: 200, t: 25, A: 100, Y: 80, n: 30 }), 200 - 50 + 100 - 80 - 30); yakin(hes('uni', { R: 600, C: 300, A: 100, t: 25 }), 150); yakin(hes('hurda', { S: 100, t: 25, B: 200 }), 125, 1e-9, 'zararına satış vergiyi azaltır');
});
test('risk, portföy ve MM: özdeşlikler tutar', () => {
  yakin(hes('prisk', { w: .5, a: 20, b: 20, r: -1 }), 0, 1e-9); yakin(hes('npf', { n: 2, s: 30, r: .2 }), hes('prisk', { w: .5, a: 30, b: 30, r: .2 })); yakin(hes('npf', { n: 25, s: 50, r: 0 }), hes('bagimsiz', { s: 50, n: 25 }));
  const p = .3, a = 40, b = -10, E = hes('beklenen', { p, a, b }); yakin(hes('vol', { p, a, b }), Math.sqrt(p * (a - E) ** 2 + (1 - p) * (b - E) ** 2)); yakin(hes('cml', { f: 20, a: 30, m: 25, s: 25 }), 30); yakin(hes('capm', { f: 20, b: 1, m: 30 }), 30);
  const e = hes('mm2', { u: 30, L: 800 / 1200, d: 20 }); yakin(hes('rwacc0', { E: 1200, D: 800, e, d: 20 }), 30, 1e-9, 'MM II ile vergisiz WACC değişmez'); const w = { E: 1200, D: 800, e: 35, d: 25, t: 25 }; yakin(hes('rwacc0', w) - hes('wacc', w), .4 * 25 * .25);
});
test('kâr dağıtımı: temettü modeli iki yönde, geri alım fiyatı değiştirmez', () => {
  yakin(hes('re', { D: 5, P: hes('gordon', { D: 5, r: 30, g: 15 }), g: 15 }), 30); const N = hes('geri', { N: 50, B: 200, P: 40 }); yakin((50 * 40 - 200) / N, 40); yakin(hes('carpan', { E: 600, m: 6 }), 3600); yakin(hes('hisse', { V: 2500, C: 300, D: 800, N: 50 }), 40);
});
test('% birimi yerine koyarken ondalığa döner; ders birimleri SI’ye çevrilmez', () => {
  assert.equal(bul('capm').v.f.oran, true); assert.equal(bul('capm').v.b.oran, undefined); assert.match(read('formulo/assets/formulo-veri-ek.js'), /sayi\(f\.v\[k\]\.oran \? v\[k\] \/ 100 : v\[k\]\)/); assert.match(read('formulo/assets/formulo-soru.js'), /if \(f\.dersBirimi\) return ''/);
});
test('İngilizcede Türkçe harf kalmaz; Türkçeye dönünce birimler aynı', () => {
  const ilk = JSON.stringify(CF.map((f) => f.o && f.o.u)); FO.birimDil('en');
  CF.forEach((f) => { const t = [f.h.replace(/<[^>]+>/g, ''), f.en, f.o ? f.o.s + f.o.u + f.o.en : '', ...(f.v ? Object.values(f.v).map((x) => x.u + x.en) : []), ...f.anl.map((a) => a.en), f.bag ? f.bag.en : '', f.not ? f.not.en : ''].join(' '); assert.doesNotMatch(t, /[çğışÇĞİŞöÖüÜ]|milyon|bin /, f.id + ': ' + t); });
  FO.birimDil('tr'); assert.equal(JSON.stringify(CF.map((f) => f.o && f.o.u)), ilk);
  const E = yukle('en'); E.FORMULO_HESAP.T.forEach((x) => assert.doesNotMatch(JSON.stringify(x.hesap(giris(x))), /[çğışÇĞİŞöÖüÜ]/, x.id)); assert.doesNotMatch(E.FORMULO_VAKA.html('cf'), /[çğışÇĞİŞöÖüÜ]|milyon|yıl/);
});
test('her formülün sahnesi, her lab adının çizimi var', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js');
  CF.forEach((f) => assert.ok(f.sh && (sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah)), f.id + ' sahne ' + f.sh)); FO.formuller.forEach((f) => { if (f.lab) { assert.ok(W.FOLAB[f.lab], f.id); assert.ok(FO.lablar[f.lab], f.lab); } });
  assert.equal(new Set(CF.map((f) => f.lab).filter(Boolean)).size, 10);
});
test('hesap tabloları çalışır; kredi kapanır, proje ve değerleme elle hesapla aynı', () => {
  assert.deepEqual(Array.from(H.dersIcin('cf'), (x) => x.id), ['kredi', 'proje', 'wacc', 'degerleme']);
  H.T.forEach((x) => { const r = x.hesap(giris(x)); r.sat.forEach((s) => assert.equal(s.length, r.bas.length, x.id)); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/, x.id); });
  const k = H.bul('kredi'); ['esit', 'ana'].forEach((y) => { const r = k.hesap(giris(k, { y, v: 30 })); assert.equal(r.sat[r.sat.length - 1][5], '0', y); });
  /* 1 yıllık proje: FCF₀ = −1000 − 100; FCF₁ = (1600 − 100 − 1000)(1 − 0,25) + 1000 + 100 */
  const p = H.bul('proje').hesap(giris(H.bul('proje'), { I: 1000, n: 1, S: 2000, g: 0, c: 20, F: 100, w: 5, H: 0, t: 25, r: 10 })); const f1 = (2000 * .8 - 100 - 1000) * .75 + 1000 + 100; yakin(sayi(p.oz[0][1]), -1100 + f1 / 1.1, 1e-4);
  const d = H.bul('degerleme').hesap(giris(H.bul('degerleme'), { a: '250 300', k: 25, g: 10, C: 300, D: 800, N: 50 })); yakin(sayi(d.oz[0][1]), hes('dcf', { a: 250, b: 300, T: hes('devam', { F: 300, g: 10, k: 25 }), k: 25 }), 1e-5); assert.throws(() => H.bul('degerleme').hesap(giris(H.bul('degerleme'), { k: 10, g: 10 })), (e) => /büyük/.test(e.soyle));
});
test('vaka: hesap tablosu ve formül kartlarıyla aynı sonuç; yeni sayılar hep anlamlı', () => {
  const v = VK.ilk, r = VK.hesap(v); yakin(r.bu, hes('bu', { E: 60, D: 40, e: v.bk, d: v.bd })); yakin(r.re, hes('capm', { f: v.rf, b: r.be, m: v.rf + v.mrp })); yakin(r.w, hes('wacc', { E: 75, D: 25, e: r.re, d: v.rd, t: v.t })); yakin(r.F[0], hes('fcf', { E: r.E[0], t: v.t, A: v.A[0], Y: v.Y[0], n: v.W[0] }));
  const d = H.bul('degerleme').hesap({ a: r.F.join(' ').replace(/\./g, ','), k: r.w, g: v.g, C: v.C, D: r.D, N: v.N }); yakin(sayi(d.oz[2][1]), r.P, 1e-3); yakin(r.hisse(r.w, v.g), r.P);
  const A = VK.adimlar(v, r); assert.equal(A.length, 8); A.forEach((a) => assert.ok(bul(a[6]), 'kart ' + a[6])); assert.match(W.FORMULO_VAKA.html('cf'), /uydurma bir şirket/);
  for (let i = 0; i < 400; i++) { const y = VK.yeni(), q = VK.hesap(y); assert.ok(q.w - 2 > y.g + 2 && q.F.every((x) => x > 0) && q.P > 5 && Number.isFinite(q.P), JSON.stringify(y)); }
});
test('sayfa: betik sırası, yollar, panel kartı; bölüm seçimi ve arama yok', () => {
  const h = read('formulo/index.html'), a = read('formulo/assets/formulo.js'); ['formulo-veri-ek', 'formulo-veri-finans', 'formulo-lab', 'formulo-lab-ek', 'formulo-sahne', 'formulo-sahne-ek', 'formulo-plus', 'formulo-hesap', 'formulo-vaka', 'formulo'].map((x) => h.indexOf('<script src="assets/' + x + '.js">')).reduce((x, y) => { assert.ok(y > x); return y; }, 0);
  assert.doesNotMatch(h, /data-fo-ara|veri-iktisat|veri-isletme/); assert.match(a, /bol\[0\] === 'hesap'/); assert.match(a, /bol\[0\] === 'vaka'/); assert.match(read('formulo/assets/formulo-kart.js'), /if \(!ff && s && s\.ad && s\.dAd\)/);
  ['hesap', 'vaka'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /fetch\(|supabase/i, 'veri dışarı gitmez')); ['veri-finans', 'hesap', 'vaka', 'lab-ek'].forEach((x) => assert.doesNotMatch(read('formulo/assets/formulo-' + x + '.js'), /öğretmene ilet|teacher|ödev|my_classes|assignment/i, x));
});
summary();
