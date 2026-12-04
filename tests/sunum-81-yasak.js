/* ==========================================================================
   ACADEX — #81 KULLANICI YASAĞI · METRİĞE ÖZGÜ UYDURMA (tests/sunum-81-yasak.js)

   NEDEN VAR (03.12.2026, #81 §4, #80 T10):
     Not "State emissions only from a cited source …; do not invent emission figures" diyordu. #72-R1 ykSozKur bu cümleyi
     YS_UYDUR yüzünden genel "kaynaksız sayı" yasağı sayıp atladı (yasakSoz []); destede kullanıcının vermediği %30 / %110
     emisyon değerleri [4] atfıyla kaldı, "talep %50–60 azalır → benzer emisyon azalması" metrik aktarımı da bulgusuzdu.
     Sözleşme: butunluk.uydur = metrik grupları (not metni yok). Denetim ykUydur: metriğe ait sayı (±60 harf ya da başlık + yüzde)
     kullanıcı değeri ya da o metriği anan kaynak parçası değilse USER_PROHIBITION_IGNORED (error); azalma > %100 CALCULATION_MISMATCH;
     başka metriğin değeri "benzer/aynı" ile aktarılırsa METRIC_MISLABELED. Kurallar genel (emisyon, maliyet, gelir, getiri, tasarruf).
   Çalıştırma:  node tests/sunum-81-yasak.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = ink) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi') + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const YK0 = cut('  var YK_P1 = {', '  var ykBtn = null;');
const kur = (yk = YK0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'window',
  ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n') + ' };\n' + cut('  var hataTuru = function (e) {', '  var outlineNo = 0') +
  cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') + yk +
  ';return {bvKur,ykUydur,ykUydurKur,ykSozKur,QA_KRITIK,YK_P1};')(arr, ICERIK, titleOf, G.chartVals, (t, x, y, w, h, o) => Object.assign({ type: t }, o), 960, 540, {});
const K = kur();
const NOT10 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.not.txt'), 'utf8').split('---\n')[1];
const T10 = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.deck.json'), 'utf8'));
const bul = (d, KK = K) => { const b = []; KK.ykUydur(d, b); return b; };
const kod = (b) => b.map((z) => z.code + '@' + z.slide + ':' + z.severity).sort();
const deste = (not, satirlar, ek = {}) => ({ lang: ek.lang || 'tr', title: ek.title || '', butunluk: K.bvKur(not), kaynaklar: arr(ek.kaynak).map((m, i) => ({ sid: 's' + i, n: i + 1, tur: 'web', url: 'https://ornek' + i + '.org/x', parca: [{ pid: 'p0', metin: m }] })),
  slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: ek.not || '', els: [{ id: 'h', type: 'h', text: ek.baslik || 'Sonuçlar' }, { id: 'u', type: 'ul', text: satirlar.join('\n') }] }] });
const YASAK_EN = 'Show the table. State emissions only from a cited source; do not invent emission figures.';
const YASAK_TR = 'Tabloyu göster. Emisyon rakamı uydurma; emisyonu yalnız kaynaklı ver.';

test('A1 sözleşme: EN/TR uydurma yasağı metrik grubunu künyeye yazar; koşulsuz değil, not metni yok', () => {
  assert.deepEqual(K.bvKur(NOT10).uydur, ['emisyon']); assert.deepEqual(K.ykUydurKur(YASAK_TR), ['emisyon']);
  assert.deepEqual(K.ykUydurKur('Do not invent cost or revenue figures.'), ['maliyet', 'gelir']);
  assert.deepEqual(K.ykUydurKur('Emissions are important for the campus.'), []); assert.deepEqual(K.ykUydurKur('Show emissions in a chart.'), []);
  assert.ok(!JSON.stringify(K.bvKur(NOT10).uydur).includes('invent'));
});
test('A2 gerçek #80 T10: %30 (error, P0), %110 azalma (hesap), talep→emisyon aktarımı (METRIC_MISLABELED); 660 sistem ve %50–60 talep bulgu değil', () => {
  const d = T10(); d.butunluk = K.bvKur(NOT10); const b = bul(d);
  assert.deepEqual(kod(b), ['CALCULATION_MISMATCH@8:warning', 'METRIC_MISLABELED@4:error', 'USER_PROHIBITION_IGNORED@8:error']);
  assert.match(b.find((z) => z.code === 'USER_PROHIBITION_IGNORED').why, /%30/);
  assert.ok(K.QA_KRITIK.METRIC_MISLABELED || ICERIK.METRIC_MISLABELED[0] === 'error');
});
test('B1 pozitif (TR/EN): kullanıcının vermediği emisyon değeri error; atıf eklemek meşru kılmaz', () => {
  assert.deepEqual(kod(bul(deste(YASAK_TR, ['Emisyon ilk yılda %25 azalır [1].'], { kaynak: ['Kampüs ısıtma sistemleri pahalıdır.'] }))), ['USER_PROHIBITION_IGNORED@2:error']);
  assert.deepEqual(kod(bul(deste(YASAK_EN, ['Phase 1: 30% reduction.'], { lang: 'en', baslik: 'Emission-reduction projection' }))), ['USER_PROHIBITION_IGNORED@2:error']);
  assert.deepEqual(kod(bul(deste(YASAK_EN, ['x'], { lang: 'en', not: 'The retrofit cuts CO2 by 12,400 tonnes per year.' }))), ['USER_PROHIBITION_IGNORED@2:error']);
});
test('B2 negatif: kaynaktaki emisyon değeri, kullanıcının verdiği değer, sayısız ifade, "hesaplanamadı", başka metrik', () => {
  assert.deepEqual(bul(deste(YASAK_EN, ['Heat pumps cut emissions by 40% [1].'], { lang: 'en', kaynak: ['Studies show heat pumps cut emissions by 40% compared with gas boilers.'] })), []);
  assert.deepEqual(bul(deste(YASAK_TR + ' Mevcut emisyon 5.200 ton CO2.', ['Mevcut emisyon 5.200 ton CO2 (kullanıcı verisi).'])), []);
  assert.deepEqual(bul(deste(YASAK_EN, ['Emission reduction cannot be calculated: no baseline or emission factors were provided.'], { lang: 'en' })), []);
  assert.deepEqual(bul(deste(YASAK_EN, ['Heat demand grows to 72.6 GWh by 2031.', 'About 660 district systems exist, few fully decarbonized.'], { lang: 'en', baslik: 'Emissions and demand' })), []);
  assert.deepEqual(bul(deste('Show the table.', ['Emission falls 30%.'], { lang: 'en' })), [], 'yasak yoksa denetim yok');
});
test('B3 azalma %100\'ü aşamaz yalnız azalma bağlamında; büyüme %110 olabilir', () => {
  assert.deepEqual(kod(bul(deste('Maliyet rakamı uydurma.', ['Maliyet %120 azalır.']))).filter((k) => /CALC/.test(k)), ['CALCULATION_MISMATCH@2:warning']);
  assert.deepEqual(kod(bul(deste('Maliyet rakamı uydurma. Maliyet %110 artar.', ['Maliyet %110 artar.']))), []);
});
test('M1 kaynak kontrolü kapatılınca kaynaklı değer de ihlal olur (B2 düşer)', () => {
  const K2 = kur(degis(YK0, [['return ait(x) && !tanidik(x.v, g) && !kaynakta(g, x.v);', 'return ait(x) && !tanidik(x.v, g);']]));
  assert.notDeepEqual(bul(deste(YASAK_EN, ['Heat pumps cut emissions by 40% [1].'], { lang: 'en', kaynak: ['Studies show heat pumps cut emissions by 40% compared with gas boilers.'] }), K2), []);
});
test('M2 yakınlık şartı kaldırılınca uzak sayı ("660 sistem") yanlış pozitif olur', () => {
  const NT = 'About 660 district energy systems operate on college campuses according to the national review, and only a few of them publish any emission data.';
  const K2 = kur(degis(YK0, [['return ait(x) && !tanidik(x.v, g) && !kaynakta(g, x.v);', 'return !tanidik(x.v, g) && !kaynakta(g, x.v);']]));
  assert.notDeepEqual(bul(deste(YASAK_EN, ['x'], { lang: 'en', not: NT }), K2), []);
  assert.deepEqual(bul(deste(YASAK_EN, ['x'], { lang: 'en', not: NT })), []);
});
test('M3 eski davranış (ykSozKur uydurma cümlesini atlar, ykUydurKur yok) T10\'da hiç bulgu vermez', () => {
  const K2 = kur(degis(YK0, [['  var ykUydurKur = function (t) {\n    var out = [];', '  var ykUydurKur = function (t) {\n    return []; var out = [];']]));
  const d = T10(); d.butunluk = K2.bvKur(NOT10); assert.deepEqual(bul(d, K2), []);
});
/* C — #81-R1: izin listesi metriğe bağlı; kaynak eşleşmesi bağlamlı */
test('C1 başka metriğin kullanıcı değeri (T10 ısı talebi 41,0 GWh) emisyon değeri olarak izinli değil', () => {
  const d = T10(); d.butunluk = K.bvKur(NOT10); assert.deepEqual(d.butunluk.uydurSayi.emisyon || [], []);
  assert.deepEqual(kod(bul(deste(NOT10, ['Emissions fall 41% by 2028.'], { lang: 'en' }))), ['USER_PROHIBITION_IGNORED@2:error']);
  assert.deepEqual(kod(bul(deste('Do not invent cost figures.\n| Year | Capex (€ m) | Heat demand (GWh) |\n|---|---|---|\n| 2026 | 9.7 | 18.4 |', ['Cost rises to 18.4 m€.'], { lang: 'en' }))), ['USER_PROHIBITION_IGNORED@2:error']);
});
test('C2 aynı metriğin kullanıcı değeri (tablo sütunu ya da cümle) izinli', () => {
  assert.deepEqual(bul(deste('Do not invent cost figures.\n| Year | Capex (€ m) | Heat demand (GWh) |\n|---|---|---|\n| 2026 | 9.7 | 18.4 |', ['Cost of phase 1 is 9.7 m€.'], { lang: 'en' })), []);
  assert.deepEqual(K.bvKur('Do not invent cost figures.\n| Year | Capex (€ m) | Heat demand (GWh) |\n|---|---|---|\n| 2026 | 9.7 | 18.4 |').uydurSayi, { maliyet: [9.7] });
});
test('C3 kaynak sayıyı başka bağlamda içeriyorsa yetmez; aynı cümlede metrikle birlikte geçmeli', () => {
  const ks = ['Campus heat demand fell 40% after insulation upgrades in older buildings, which were then studied for several years by the national energy agency. Emissions data were not published.'];
  assert.deepEqual(kod(bul(deste(YASAK_EN, ['Emissions fall 40% [1].'], { lang: 'en', kaynak: ks }))), ['USER_PROHIBITION_IGNORED@2:error']);
});
test('M4 eski ortak izin listesi (notun bütün sayıları her metriğe) C1\'i kaçırır', () => {
  const K2 = kur(degis(YK0, [["var z = izinG[g] = US ? arr(US[g])", "var z = izinG[g] = US ? arr(B.notSayi).concat(arr(US[g]))"]]));
  assert.deepEqual(bul(deste(NOT10, ['Emissions fall 41% by 2028.'], { lang: 'en' }), K2), []);
});
test('M5 eski bağlamsız kaynak eşleşmesi (parçanın herhangi bir yerinde metrik + sayı) C3\'ü kaçırır', () => {
  const K2 = kur(degis(YK0, [["return m.split(/(?<=[.!?])\\s+/).some(function (c) { return YU_GRUP[g].test(c) && bvSayilar(c).some(function (x) { return Math.abs(x.v - v) < 1e-9 && YU_GRUP[g].test(c.slice(Math.max(0, x.bas - 60), x.son + 60)); }); });", 'return YU_GRUP[g].test(m) && bvSayilar(m).some(function (x) { return Math.abs(x.v - v) < 1e-9; });']]));
  const ks = ['Campus heat demand fell 40% after insulation upgrades in older buildings, which were then studied for several years by the national energy agency. Emissions data were not published.'];
  assert.deepEqual(bul(deste(YASAK_EN, ['Emissions fall 40% [1].'], { lang: 'en', kaynak: ks }), K2).length, 0);
});
summary();
