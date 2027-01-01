/* ==========================================================================
   ACADEX — FORMULO TEK ÇATI (tests/formulo-cati.js)

   NEDEN VAR (01.01.2027): Formulo yalnız mühendislik ortak derslerindeydi; iktisat,
   maliye, işletme, finans ve dış ticaret dersleri (20 ders, 350+ formül), bölüm seçimi,
   arama, hesap tabloları ve yazdırma föyü eklendi.
     - Formüllerin sonucu kitap örnekleriyle ve ayrı yazılmış hesapla karşılaştırılır.
     - % birimli değişken formüle ondalık girer (25 % → 0,25); "%p" yüzde puandır.
     - Vergi dilimi gibi her yıl değişen oranlar sabit yazılmaz (kaydırıcı ya da örnek tarife).
     - İngilizcede formül içindeki sözcükler de İngilizcedir (SMM → COGS).
     - Her formülün sahnesi, her lab adının çizimi vardır.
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
const VERI = ['formulo-veri', 'formulo-veri-ek', 'formulo-veri-iktisat', 'formulo-veri-iktisat-2', 'formulo-veri-isletme', 'formulo-veri-finans'];
function yukle(ek) {
  const div = () => ({ set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; }, querySelector: () => null, querySelectorAll: () => [] });
  const W = { matchMedia: () => ({ matches: false }), document: { createElement: div }, localStorage: { getItem: () => null, setItem: () => {} }, console };
  W.window = W; const ctx = vm.createContext(W);
  VERI.concat(ek || []).forEach((f) => vm.runInContext(read('formulo/assets/' + f + '.js'), ctx)); return W;
}
const W = yukle(['formulo-lab', 'formulo-lab-ek', 'formulo-hesap']), FO = W.FORMULO, H = W.FORMULO_HESAP;
const bul = (id) => FO.formuller.find((f) => f.id === id);
const hes = (id, v) => { const f = bul(id), u = {}; Object.keys(f.v).forEach((k) => { u[k] = f.v[k].val; }); return f.o.f(Object.assign(u, v)); };
const yakin = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6) * Math.max(1, Math.abs(b)), (m || '') + ' ' + a + ' ≠ ' + b);
const YENI = FO.dersler.slice(8);

test('20 yeni ders, her birinde en az 15 formül; kimlik, konu, sembol ve aralıklar tutarlı', () => {
  assert.equal(YENI.length, 20); const ids = new Set();
  FO.formuller.forEach((f) => { assert.ok(!ids.has(f.id), 'tekrar ' + f.id); ids.add(f.id); });
  YENI.forEach((d) => {
    const fs_ = FO.formuller.filter((f) => f.d === d.id); assert.ok(fs_.length >= 15, d.id + ' ' + fs_.length);
    d.konular.forEach((k) => assert.ok(fs_.some((f) => f.k === k.id), d.id + ' boş konu ' + k.id));
    fs_.forEach((f) => {
      assert.ok(d.konular.some((k) => k.id === f.k), f.id); assert.ok(f.tr && f.en && (f.h || f.tablo), f.id); assert.ok(f.tablo || (f.anl && f.anl.every((a) => a.tr && a.en && a.tr !== a.en)), f.id + ' anlatım iki dilde');
      if (!f.v) return;
      Object.keys(f.v).forEach((k) => { const q = f.v[k]; assert.ok([q.min, q.max, q.st, q.val].every(Number.isFinite) && q.min <= q.val && q.val <= q.max && q.st > 0, f.id + '.' + k); assert.ok(f.h.includes('data-v="' + k + '"'), f.id + ' sembol ' + k); assert.ok(q.tr && q.en, f.id + '.' + k); });
      const v = {}; Object.keys(f.v).forEach((k) => { v[k] = f.v[k].val; }); assert.ok(Number.isFinite(f.o.f(v)), f.id);
    });
  });
});
test('kitap değerleri: finans ve türev', () => {
  const bs = { S: 42, K: 40, r: 10, s: 20, T: 0.5 }; yakin(hes('tur-bs-alim', bs), 4.759422, 1e-5, 'Hull örneği alım'); yakin(hes('tur-bs-satim', bs), 0.808599, 1e-4, 'Hull örneği satım');
  const c = hes('tur-bs-alim', bs); yakin(hes('tur-parite', { c, K: 40, r: 10, T: 0.5, S: 42 }), hes('tur-bs-satim', bs), 1e-6, 'parite');
  yakin(hes('fin-taksit', { K: 100000, r: 1, n: 12 }), 8884.878868, 1e-8); yakin(hes('fin-kalan', { T: hes('fin-taksit', { K: 100000, r: 1, n: 60 }), r: 1, n: 60, k: 0 }), 100000, 1e-8);
  yakin(hes('fin-efektif', { r: 12, m: 12 }), 12.682503, 1e-6); yakin(hes('kur-nbd', { C: 1000, a: 500, b: 500, c: 500, r: 10 }), 243.425995, 1e-6);
  /* durasyon: kapalı biçim = nakit akışlarından doğrudan */
  let P = 0, D = 0; for (let t = 1; t <= 7; t++) { const cf = (t === 7 ? 108 : 8) / Math.pow(1.11, t); P += cf; D += t * cf; } yakin(hes('yat-durasyon', { y: 11, n: 7, c: 8 }), D / P, 1e-9); yakin(hes('yat-tahvil', { C: 80, y: 11, n: 7, F: 1000 }), P * 10, 1e-9);
  yakin(hes('yat-port-risk', { w: .5, a: 20, b: 20, r: 1 }), 20); yakin(hes('yat-port-risk', { w: .5, a: 20, b: 20, r: -1 }), 0, 1e-9);
  yakin(hes('ban-rmd', { z: 2.33, s: 1, V: 1000, t: 1 }), 23.3); yakin(FO.Phi(1.96), 0.9750021, 1e-6); yakin(FO.Phi(-3), 0.0013498980316, 1e-8);
});
test('kitap değerleri: iktisat, maliye, işletme', () => {
  const is = { h: 10, A: 300, b: 5, m: 400, c: .75, k: .5 }, Y = hes('mak-islm', is), i = hes('mak-lm', { k: .5, Y, m: 400, h: 10 }); yakin(hes('mak-is', { A: 300, b: 5, i, c: .75 }), Y, 1e-9, 'IS ve LM aynı noktada');
  const s = { s: 30, n: 1, g: 2, d: 7, al: .5 }, k = hes('buy-duragan', s); yakin(hes('buy-birikim', Object.assign({ k }, s)), 0, 1e-9, 'durağan durumda Δk = 0'); yakin(hes('buy-uretim', { k, al: .5 }), hes('buy-duragan-y', s), 1e-9);
  yakin(hes('para-fisher', { i: 50, p: 50 }), 0, 1e-9); yakin(hes('ver-ickdv', { P: 120, k: 20 }), 100); yakin(hes('ver-netbrut', { N: hes('ver-brutnet', { B: 50000, s: 15, g: 20 }), s: 15, g: 20 }), 50000);
  const t = hes('kam-laffer-tepe', { e: .5 }); [-2, 2].forEach((d) => assert.ok(hes('kam-laffer', { t, e: .5 }) > hes('kam-laffer', { t: t + d, e: .5 }), 'Laffer tepesi'));
  const q = hes('ure-eoq', { D: 1000, S: 10, H: .5 }); yakin(q, 200); [-5, 5].forEach((d) => assert.ok(hes('ure-stok-maliyet', { D: 1000, S: 10, H: .5, Q: q }) < hes('ure-stok-maliyet', { D: 1000, S: 10, H: .5, Q: q + d })));
  const b = hes('ver-borc-sabit', { b: 60, r: 5, g: 3 }); yakin(hes('ver-borc-dinamik', { b: 60, r: 5, g: 3, p: b }), 60, 1e-9, 'borcu sabitler');
  yakin(hes('muh-dupont', { m: 8, d: 1.2, k: 2.5 }), 24); yakin(hes('muh-reeskont', { A: 103000, n: 12, t: 90 }), 3000); yakin(hes('paz-marj-fiyat', { c: 60, m: 40 }), 100);
  const r = hes('dis-cif', { F: 1000, n: 100, s: 1 }); yakin(r, 1000 + 100 + r * 1.1 * .01, 1e-9, 'CIF kendi sigortasını içerir'); yakin(hes('kar-lq', { l: 2, m: 3 }), 4 / 3, 1e-9);
});
test('% birimi yerine koyarken ondalığa döner; yüzde puan dönmez', () => {
  assert.equal(bul('fin-taksit').v.r.oran, true); assert.equal(bul('mak-phillips').v.u.oran, undefined); assert.equal(bul('mak-phillips').v.u.u, '%');
  assert.match(read('formulo/assets/formulo-veri-ek.js'), /sayi\(f\.v\[k\]\.oran \? v\[k\] \/ 100 : v\[k\]\)/);
});
test('İngilizce: formül, birim ve açıklamalarda Türkçe harf kalmaz; Türkçeye dönünce aynı', () => {
  const ilk = JSON.stringify(FO.formuller.map((f) => [f.h, f.o && f.o.s, f.o && f.o.u])); FO.birimDil('en');
  FO.formuller.filter((f) => YENI.some((d) => d.id === f.d)).forEach((f) => { const t = [(f.h || '').replace(/<[^>]+>/g, ''), ...(f.tablo || []).map((r) => r[0].replace(/<[^>]+>/g, '') + r[2]), f.o ? f.o.s + f.o.u + f.o.en : '', ...(f.v ? Object.values(f.v).map((x) => x.u + x.en) : []), ...(f.anl || []).map((a) => a.en), f.bag ? f.bag.en : '', f.not ? f.not.en : ''].join(' ').replace(/Türkiye|û/g, ''); assert.doesNotMatch(t, /[çğışÇĞİŞöÖüÜ]/, f.id + ': ' + t); });
  assert.match(bul('muh-smm').h, /COGS/); FO.birimDil('tr'); assert.equal(JSON.stringify(FO.formuller.map((f) => [f.h, f.o && f.o.s, f.o && f.o.u])), ilk);
});
test('her formülün sahnesi, her lab adının çizimi var; eski lablar yerinde', () => {
  const sah = read('formulo/assets/formulo-sahne.js') + read('formulo/assets/formulo-sahne-ek.js'); const yeni = FO.formuller.filter((f) => YENI.some((d) => d.id === f.d));
  yeni.forEach((f) => { assert.ok(f.sh, f.id + ' sahnesiz'); assert.ok(sah.includes("ekle('" + f.sh + "'") || new RegExp('^    ' + f.sh + ': \\{', 'm').test(sah), f.id + ' sahne ' + f.sh); });
  FO.formuller.forEach((f) => { if (f.lab) { assert.ok(W.FOLAB[f.lab], f.id + ' lab ' + f.lab); assert.ok(FO.lablar[f.lab], f.lab); } });
  assert.equal(FO.lablar.taylor.tr, 'Taylor yaklaşımı', 'Calculus labının adı ezilmedi'); YENI.forEach((d) => assert.ok(FO.formuller.some((f) => f.d === d.id && f.lab), d.id + ' dersinde lab yok'));
});
test('bölümler: dersleri var, profildeki bölüm adlarıyla eşleşir', () => {
  const P = read('js/acadex-bolumler.js'); assert.ok(FO.bolumler.length >= 10);
  FO.bolumler.forEach((b) => { assert.ok(b.tr && b.en); assert.equal(new Set(b.d).size, b.d.length, b.id); b.d.forEach((i) => assert.ok(FO.dersler.some((d) => d.id === i), b.id + ' ' + i)); });
  ['Economics', 'Public Finance', 'Business Administration', 'Banking and Finance', 'International Trade and Business', 'Management Information Systems'].forEach((x) => { assert.ok(P.includes("'" + x + "'"), x); assert.ok(FO.bolumler.some((b) => b.p.includes(x)), x); });
  YENI.forEach((d) => assert.ok(FO.bolumler.some((b) => b.d.includes(d.id)), d.id + ' hiçbir bölümde yok')); assert.match(read('formulo/assets/formulo-bulut.js'), /'sinavlar', 'bolum'\]/);
});
const giris = (x, d) => { const v = {}; x.al.forEach((s) => { const p = s.split('|'); v[p[0]] = H.sayi(p[4]); }); if (x.m) v[x.m[0]] = x.m[3]; if (x.sec) v[x.sec[0]] = x.sec[1][0]; return Object.assign(v, d); };
const sayi = (s) => H.sayi(String(s).replace(/[^\d.,−-]/g, ''));
test('hesap tabloları: 13 tablo başlangıç değerleriyle çalışır, satır ve başlık sayısı tutar', () => {
  assert.equal(H.T.length, 13);
  H.T.forEach((x) => { const r = x.hesap(giris(x)); assert.ok(r.oz.length && r.sat.length, x.id); r.sat.forEach((s) => assert.equal(s.length, r.bas.length, x.id)); assert.doesNotMatch(JSON.stringify(r), /NaN|undefined|Infinity/, x.id); x.d.forEach((i) => assert.ok(FO.dersler.some((d) => d.id === i), x.id + ' ' + i)); });
});
test('hesap tabloları: kredi kapanır, İVO NBD’yi sıfırlar, dilimli vergi, PERT, endeks', () => {
  const k = H.bul('kredi'); ['esit', 'ana'].forEach((y) => { const r = k.hesap(giris(k, { y, v: 30 })); assert.equal(r.sat[r.sat.length - 1][5], '0', y); });
  yakin(W.FORMULO_HESAP.ivo([-1000, 600, 600])[0], 0.130662386, 1e-6); assert.equal(H.ivo([-100, 230, -132]).length, 2, 'iki İVO da bulunur');
  const v = H.bul('vergi').hesap(giris(H.bul('vergi'))); yakin(sayi(v.oz[0][1]), 150000 * .15 + 250000 * .2 + 100000 * .27, 1e-6); assert.match(v.not, /örnektir/);
  const p = H.bul('pert'); assert.equal(p.hesap(giris(p)).oz[0][1], 'A → B → D'); assert.throws(() => p.hesap(giris(p, { i: 'A B 1 2 3\nB A 1 2 3' })), (e) => /döngü/.test(e.soyle));
  const e = H.bul('endeks').hesap(giris(H.bul('endeks'), { d: 'x 10 2 12 1\ny 5 4 10 2' })); yakin(sayi(e.oz[0][1]), 160, 1e-6); yakin(sayi(e.oz[1][1]), 160, 1e-6);
  const d = H.bul('karar'); assert.throws(() => d.hesap(giris(d, { d: 'p 0,5 0,6\na 1 2' })), (x) => /toplamı 1/.test(x.soyle));
});
test('sayı okuma: Türkçe ve İngilizce yazım', () => {
  [['1.234,5', 1234.5], ['1234,5', 1234.5], ['1234.5', 1234.5], ['150.000', 150000], ['−3', -3], ['12,5 %', 12.5]].forEach(([a, b]) => assert.equal(H.sayi(a), b, a)); assert.ok(Number.isNaN(H.sayi('abc'))); assert.ok(Number.isNaN(H.sayi('')));
});
test('sayfa: betik sırası, arama, föy, panel kartı yeni dersi tanımasa da kırılmaz', () => {
  const h = read('formulo/index.html'); ['formulo-veri-ek', 'formulo-veri-iktisat', 'formulo-veri-iktisat-2', 'formulo-veri-isletme', 'formulo-veri-finans', 'formulo-lab', 'formulo-lab-ek', 'formulo-sahne', 'formulo-sahne-ek', 'formulo-plus', 'formulo-hesap', 'formulo'].map((x) => h.indexOf('<script src="assets/' + x + '.js">')).reduce((a, b) => { assert.ok(b > a); return b; }, 0);
  assert.match(h, /formulo-cati\.css/); assert.match(h, /data-fo-ara/); const a = read('formulo/assets/formulo.js'); assert.match(a, /bol\[0\] === 'foy'/); assert.match(a, /e\.ctrlKey \|\| e\.metaKey/); assert.match(read('formulo/assets/formulo-cati.css'), /@media print/);
  const k = read('formulo/assets/formulo-kart.js'); assert.match(k, /if \(!ff && s && s\.ad && s\.dAd\)/); assert.match(k, /esc\(s\.dAd\)/); assert.doesNotMatch(read('formulo/assets/formulo-hesap.js'), /fetch\(|supabase/i, 'hesap verisi dışarı gitmez');
});
summary();
