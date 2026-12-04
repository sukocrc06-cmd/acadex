/* ==========================================================================
   ACADEX — #81-R1 ALGILAMA + ONARIM (tests/sunum-81-onarim.js)

   NEDEN VAR (04.12.2026, #81-R1 §2): #81 T05 yanlış hesaplarını ve T10 yasak emisyon iddialarını yalnız QA bulgusu olarak yakalıyordu.
   Artık yeni basımda aynı kural yerinde onarır:
     - hzOnar: hzBulgu'nun yanlış yüzdesi, kullanıcı verisinden TEK doğru değer hesaplanabiliyorsa (tek hesap, dönem/aralık belli) aynı yan
       cümlede düzeltilir (görünür metin + not). Aday birden çoksa dokunulmaz → bulgu ve yayın kapısı kalır.
     - ykUydurOnar: yasaklı metrikte kaynaksız/aktarılmış/%100'ü aşan azalma cümlesi görünür metinde "hesaplanamadı" olur, notta çıkar.
   Yeni sayı üretilmez. Bu dosya ALGILAMA testi değildir: onarımdan sonra bulgunun kalkması ve doğru değerin yazılması sınanır.
   Çalıştırma:  node tests/sunum-81-onarim.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = ink) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut('  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi') + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const VT0 = cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const HZ0 = cut('  /* ---------- #79 HESAP SÖZLEŞMESİ', '  /* #81-R1 hesap onarım son */');
const YK0 = cut('  var YK_P1 = {', '  var ykBtn = null;');
const kur = (hz = HZ0, yk = YK0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n') + ' };\n' +
  cut('  var hataTuru = function (e) {', '  var outlineNo = 0') + VT0 + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  yk + cut('  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + hz + ';return {bvKur,hzBulgu,hzOnar,ykUydur,ykUydurOnar};')(
  arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const K = kur();
const FX = (k) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/' + k + '.deck.json'), 'utf8'));
const NOT = (k) => fs.readFileSync(path.join(__dirname, 'fixtures/b80/' + k + '.not.txt'), 'utf8').split('---\n')[1];
const deste = (k, KK = K) => { const d = FX(k); d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(NOT(k))); return d; };
const hz = (d, KK = K) => { const b = []; KK.hzBulgu(d, b); return b.filter((z) => z.code === 'CALCULATION_MISMATCH').map((z) => z.slide).sort((a, c) => a - c); };
const yk = (d, KK = K) => { const b = []; KK.ykUydur(d, b); return b.map((z) => z.code + '@' + z.slide).sort(); };
const metin = (d, n) => d.slides[n - 1].els.filter((e) => typeof e.text === 'string').map((e) => e.text).join(' | ');

test('A1 gerçek T05: tek doğru değeri olan yanlış yüzdeler yerinde düzelir (asetat 6: %23,5; asetat 8 metin + not: %19,4)', () => {
  const d = deste('T05'); assert.deepEqual(hz(d), [5, 6, 8, 10, 11]);
  assert.equal(K.hzOnar(d), 3);
  assert.match(metin(d, 6), /2021 zirvesinden itibaren bekleme süresinin %23,5 azaldığını/);      /* 47,2 → 36,1 */
  assert.match(metin(d, 8), /2022-2024 yıllarında %19,4 oranında/); assert.match(d.slides[7].notes, /bekleme süresini %19,4 oranında/);      /* 44,8 → 36,1 */
  assert.doesNotMatch(metin(d, 8) + d.slides[7].notes, /%37(?![\d,])/);
});
test('A2 T05: belirsiz kalanlara dokunulmaz, bulgu kalır (asetat 5 "yıldan yıla %9,5"; asetat 10/11 %13,4 iki adaylı)', () => {
  const d = deste('T05'), o5 = metin(d, 5), o10 = metin(d, 10); K.hzOnar(d);
  assert.equal(metin(d, 5), o5); assert.equal(metin(d, 10), o10); assert.deepEqual(hz(d), [5, 8, 10, 11]);
  assert.match(metin(d, 8), /\(%13,4\)/, 'aynı asetattaki dönemsiz %13,4 değişmez');
});
test('A3 doğru değerler ve öteki sayılar değişmez (%28,4, %6,4, %5,9, 36,1 dk)', () => {
  const d = deste('T05'); K.hzOnar(d); const t = d.slides.map((s, i) => metin(d, i + 1) + ' ' + s.notes).join(' ');
  ['%28,4', '%6,4', '%5,9', '36,1'].forEach((x) => assert.ok(t.includes(x), x));
});
const NOTX = 'Tablo (örnek veri):\n| Yıl | Sipariş | Teslim süresi (gün) |\n|---|---|---|\n| 2019 | 500 | 40 |\n| 2020 | 520 | 36 |\n| 2021 | 560 | 30 |\n| 2022 | 600 | 32 |\nSipariş artışını 2019→2022 toplam yüzde değişim olarak hesapla.';
const yeni = (satir, not = '') => ({ lang: 'tr', title: '', butunluk: K.bvKur(NOTX), slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: not, els: [{ id: 'h', type: 'h', text: 'Sonuç' }, { id: 'u', type: 'ul', text: satir }] }] });
test('B1 yeni konu (karşı örnek): aralıklı yanlış azalma düzelir; doğru değer ve iki adaylı cümle değişmez', () => {
  const d = yeni('Teslim süresi 2019–2022 arasında %25 azaldı.\nSipariş 2019–2022 arasında %20 arttı.', 'Teslim süresi 2020–2021 döneminde %10 azaldı.');
  assert.equal(K.hzOnar(d), 2); assert.equal(d.slides[1].els[1].text, 'Teslim süresi 2019–2022 arasında %20 azaldı.\nSipariş 2019–2022 arasında %20 arttı.');
  assert.equal(d.slides[1].notes, 'Teslim süresi 2020–2021 döneminde %16,7 azaldı.'); assert.deepEqual(hz(d), []);
  const d2 = yeni('Teslim süresi 2022\'de %9 azaldı.'), o = d2.slides[1].els[1].text; K.hzOnar(d2); assert.equal(d2.slides[1].els[1].text, o, '2022 tek yıl: yıllık ve 2019→2022 iki aday');
});
test('B2 sayı satırda iki kez geçerse dokunulmaz (hangi geçiş belirsiz)', () => {
  const d = yeni('Teslim süresi 2019–2022 arasında %25 azaldı (%25).'), o = d.slides[1].els[1].text; K.hzOnar(d); assert.equal(d.slides[1].els[1].text, o);
});

test('B3 karşı örnek (regresyonda bulundu): "LTV/CAC oranı %58 arttı" CAC büyümesiyle sınanmaz, onarılmaz (kanit-butunlugu C)', () => {
  const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kanit-butunlugu-C.json'), 'utf8')), d = JSON.parse(JSON.stringify(F.deste)); d.butunluk = K.bvKur(F.not);
  const o = JSON.stringify(d.slides); assert.deepEqual(hz(d), []); assert.equal(K.hzOnar(d), 0); assert.equal(JSON.stringify(d.slides), o);
});
test('M4 oran adı ayıklaması kaldırılınca %58 yanlışlıkla %7,4 olur (B3 düşer)', () => {
  const K2 = kur(degis(HZ0, [["  var hzAdVar = function (k, h) { k = hzOransiz(k, h);", '  var hzAdVar = function (k, h) {'], ['|| !x.y || hzOransiz(bvK(yc), y[0]) !== bvK(yc) && /\\//.test(bvK(yc).replace(/\\d+\\s*\\/\\s*\\d+/g, \'\'))) return;', '|| !x.y) return;']]));
  const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/kanit-butunlugu-C.json'), 'utf8')), d = JSON.parse(JSON.stringify(F.deste)); d.butunluk = K2.bvKur(F.not);
  K2.hzOnar(d); assert.match(metin(d, 8), /%7,4 artarak/);
});
test('C1 gerçek T10: yasak emisyon iddiaları onarılır, ykUydur bulgusu kalmaz; yeni sayı yazılmaz', () => {
  const d = deste('T10'); assert.deepEqual(yk(d), ['CALCULATION_MISMATCH@8', 'METRIC_MISLABELED@4', 'USER_PROHIBITION_IGNORED@8']);
  assert.equal(K.ykUydurOnar(d), 3); assert.deepEqual(yk(d), []);
  assert.match(metin(d, 8), /Phase 1: emission impact not quantified/); assert.match(metin(d, 8), /Phase 3: emission impact not quantified \(no cited source or user-provided baseline\)\./);
  assert.doesNotMatch(metin(d, 8), /30%|110%|\[4\]/); assert.doesNotMatch(d.slides[3].notes, /implying similar emission/); assert.match(d.slides[3].notes, /We now outline the retrofit concept\./);
});
test('C2 izinli emisyon değeri (kaynakta aynı cümlede) ve başka metriğin satırı değişmez', () => {
  const N = 'Show the table. State emissions only from a cited source; do not invent emission figures.';
  const d = { lang: 'en', title: '', butunluk: K.bvKur(N), kaynaklar: [{ sid: 's', parca: [{ metin: 'Heat pumps cut emissions by 40% compared with gas boilers.' }] }],
    slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: 'Demand rises 12%.', els: [{ id: 'h', type: 'h', text: 'Results' }, { id: 'u', type: 'ul', text: 'Heat pumps cut emissions by 40% [1].\nDemand rises 12%.' }] }] };
  const o = JSON.stringify(d.slides); assert.equal(K.ykUydurOnar(d), 0); assert.equal(JSON.stringify(d.slides), o);
});
test('C3 TR: görünür satır "hesaplanamadı" olur, not cümlesi çıkar', () => {
  const N = 'Tabloyu göster. Emisyon rakamı uydurma; emisyonu yalnız kaynaklı ver.';
  const d = { lang: 'tr', title: '', butunluk: K.bvKur(N), slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: 'Emisyon %25 azalır. Sonraki asetata geçiyoruz.', els: [{ id: 'h', type: 'h', text: 'Sonuçlar' }, { id: 'u', type: 'ul', text: 'Emisyon ilk yılda %25 azalır [1].\nMaliyet planı hazır.' }] }] };
  K.ykUydurOnar(d); assert.equal(d.slides[1].els[1].text, 'Emisyon etkisi: hesaplanamadı (kaynak ya da kullanıcı verisi yok).\nMaliyet planı hazır.'); assert.equal(d.slides[1].notes, 'Sonraki asetata geçiyoruz.');
});
test('D1 basım hattı: onarım gvYerlestir\'den sonra, fitSlide\'dan önce; künyeye yalnız sayı (onarim), uydurSayi kalıcı', () => {
  const h = cut("if (mode !== 'append' && plotMeta.butunluk && typeof gvYerlestir === 'function')", 'var fitted = 0;');
  assert.match(h, /hzOnar\(od\)[\s\S]*ykUydurOnar\(od\)/); assert.match(h, /kaynaklar: kyR\.kaynaklar/);
  assert.match(ink, /deck\.butunluk\.onarim = plotMeta\.onarim/); assert.match(ink, /uydurSayi: bv0 && bv0\.uydurSayi/);
});

test('M1 tek aday şartı kaldırılınca (ilk aday yazılır) belirsiz asetat 10 değişir → A2 düşer', () => {
  const K2 = kur(degis(HZ0, [['if (V.length === 1 && isFinite(V[0]))', 'if (V.length >= 1 && isFinite(V[0]))']]));
  const d = deste('T05', K2), o = metin(d, 10); K2.hzOnar(d); assert.notEqual(metin(d, 10), o);
});
test('M2 tek geçiş şartı kaldırılınca B2\'deki çift sayı değişir', () => {
  const K2 = kur(degis(HZ0, [['m = f.yc.match(re); if (!m || m.length !== 1) return;', 'm = f.yc.match(re); if (!m) return;']]));
  const d = yeni('Teslim süresi 2019–2022 arasında %25 azaldı (%25).'), o = d.slides[1].els[1].text; K2.hzOnar(d); assert.notEqual(d.slides[1].els[1].text, o);
});
test('M3 onarım kapatılınca T10 bulguları kalır (C1 düşer)', () => {
  const K2 = kur(HZ0, degis(YK0, [['    ykUydur(d, []);\n    arr(ykUydur.duz).forEach(', '    ykUydur(d, []);\n    [].forEach(']]));
  const d = deste('T10', K2); K2.ykUydurOnar(d); assert.equal(yk(d, K2).length, 3);
});
summary();
