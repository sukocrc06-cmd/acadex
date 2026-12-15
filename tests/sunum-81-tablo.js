/* ==========================================================================
   ACADEX — #81 T05 TABLO YAZI BOYU (tests/sunum-81-tablo.js)

   NEDEN VAR (04.12.2026, #81, #80 T05 / I-27): T05 tablosu (6 satır × 3 sütun, 820×340 kutu) 16 px basıldı → PPTX 12 pt (tbPptx = px × 0,75,
   ölçüm: #80 presentation.pptx slide4 sz=1200), kutunun yarısı boş. Kural genel: basamak aynı, 19 px altındaysa kutu yüksekliği ve sütun
   genişliği izin verdikçe en çok 19 px (≈14,25 pt). PPTX ↔ editör eşliği değişmedi (tbPptx aynı).
   Çalıştırma:  node tests/sunum-81-tablo.js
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
const arr = (x) => (Array.isArray(x) ? x : []);
const TB0 = cut('  /* #81 T05: tablo yazı boyu', '  var tbPptx = function');
const PP = cut('  var tbPptx = function', '  var tableHTML = function');
const kur = (tb = TB0) => new Function('arr', 'var TB_SATIR = 8;' + tb + PP + ';return {tbYazi, tbPptx};')(arr);
const K = kur();
const T05 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T05.deck.json'), 'utf8')).slides[3].els.find((e) => e.type === 'table').table;
const tablo = (nr, nc, hucre = '12,5') => ({ headers: Array.from({ length: nc }, (_, i) => 'Sütun ' + (i + 1)), rows: Array.from({ length: nr }, () => Array.from({ length: nc }, () => hucre)) });

test('A1 gerçek #80 T05 tablosu: 16 → 19 px; PPTX 12 pt → 14,25 pt (tbPptx aynı kural)', () => {
  assert.equal(T05.rows.length, 5); assert.equal(K.tbYazi(T05, 820, 340), 19);
  const hd = T05.headers, rows = T05.rows; assert.equal(K.tbPptx(hd, rows, 3, 820 / 96, 340 / 96, 16).fontSize, 12, '#80 ölçümü');
  assert.equal(K.tbPptx(hd, rows, 3, 820 / 96, 340 / 96, K.tbYazi(T05, 820, 340)).fontSize, 14.25);
});
test('A2 basamaklar korunur: ≤4 satır 27/23/19 değişmez; büyütme 19\'u aşmaz', () => {
  assert.equal(K.tbYazi(tablo(2, 3), 820, 340), 27); assert.equal(K.tbYazi(tablo(3, 3), 820, 340), 23); assert.equal(K.tbYazi(tablo(4, 3), 820, 340), 19);
  assert.ok(K.tbYazi(tablo(5, 2), 820, 340) <= 19);
});
test('B1 yükseklik sınırı: 8 satır 340 kutuda 17 (9 × (1,3·17+15) = 334 ≤ 340), 320 kutuda 15; hiçbir zaman basamağın altına inmez', () => {
  const y = (px, n) => n * (1.3 * px + 15);
  assert.equal(K.tbYazi(tablo(8, 3), 820, 340), 17); assert.ok(y(17, 9) <= 340 && y(18, 9) > 340);
  assert.equal(K.tbYazi(tablo(8, 3), 820, 320), 15); assert.equal(K.tbYazi(tablo(8, 3), 820, 200), 14, 'sığmıyorsa basamak');
});
test('B2 uzun hücreler genişliğe sığmazsa 16 kalır', () => {
  assert.equal(K.tbYazi(tablo(5, 5, 'Çok uzun bir hücre metni burada yer alıyor'), 820, 340), 16);
});
test('M1 sığma sınaması kaldırılınca uzun hücreli tablo da 19 olur (B2 düşer)', () => {
  const K2 = kur(degis(TB0, [['Math.min(19, Math.floor(fit))', '19']]));
  assert.equal(K2.tbYazi(tablo(5, 5, 'Çok uzun bir hücre metni burada yer alıyor'), 820, 340), 19);
});
test('M2 büyütme kaldırılınca T05 yine 16 (A1 düşer)', () => {
  const K2 = kur(degis(TB0, [['if (bas >= 19 || !nc) return bas;', 'return bas;']]));
  assert.equal(K2.tbYazi(T05, 820, 340), 16);
});
test('D1 (#88-T §6) canlı Medical: 4 satır × 4 sütun uzun hücreli tablo PPTX tahmininde kutuya sığar (son satır kırpılmaz); punto okunur alt sınırın (9 pt = editör 12 px) altına inmez', () => {
  const hd = ['Screening Modality', 'Target Condition', 'Recommended Frequency / Age', 'Efficacy / Benefit Evidence'];
  const rows = [['Mammography', 'Breast Cancer', 'Every 2 years (Ages 50-74)', 'Reduces mortality by about 20%'], ['Low-Dose CT', 'Lung Cancer', 'Ages 50-80 (High risk)', 'Effective tool to detect lung cancer early'],
    ['PSA Testing', 'Prostate Cancer', 'Ages 55-69 (Shared decision)', 'High overdiagnosis; USPSTF recommends against routine screening [7, 8]'], ['Urine/Blood Screening', 'Metabolic / Infectious', 'Periodic / Arrival guidelines', 'Identifies silent markers and baseline health [3, 5]']];
  const w = 820 / 96, h = 300 / 96, r = K.tbPptx(hd, rows, 4, w, h, 22);
  const boy = (pt) => [hd].concat(rows).reduce((t, x) => { let sat = 1; for (let k = 0; k < 4; k++) sat = Math.max(sat, Math.ceil(String(x[k]).length * pt * 0.55 / 72 / Math.max(0.2, r.colW[k] - 0.2))); return t + sat * pt * 1.2 / 72 + 0.1; }, 0);
  assert.ok(boy(r.fontSize) <= h, 'tahmini yükseklik ' + boy(r.fontSize).toFixed(2) + ' > ' + h.toFixed(2) + ' (' + r.fontSize + ' pt)'); assert.ok(r.fontSize >= 9);
  const eski = new Function('arr', 'var TB_SATIR = 8;' + TB0 + PP.replace('    if (boy(alt) > h) alt = 9;', '') + ';return {tbPptx};')(arr).tbPptx(hd, rows, 4, w, h, 22);
  assert.ok(boy(eski.fontSize) > h, 'mutasyon: eski 2 pt sınırı kutuyu aşar (D1 yakalar)');
});
test('D2 (#88-T §6) kaynakça: uzun listede (canlı Medical 8 künye) yalnız erişim tarihi öbeği düşer; künye/adres/numara kalır; kısa liste aynen', () => {
  const R = new Function(cut('  var refsSatir = function', '  var cite = function') + ';return refsSatir;')();
  const en = (i) => ({ apa: 'site' + i + '.org. (n.d.). A fairly long article title number ' + i + ' about screening and overdiagnosis. Retrieved December 5, 2026, from https://www.site' + i + '.org/health/a-very-long-path/article-' + i + '.aspx' });
  const L = R(Array.from({ length: 8 }, (_, i) => en(i + 1)));
  /* #95-R3-FINAL §3: uzun listede ek olarak yazar yerindeki alan adı (adresle aynı) düşer; başlık, yıl, numara ve tam adres kalır (alan adı adreste) */
  assert.equal(L.length, 8); assert.ok(L.every((l, i) => l === '[' + (i + 1) + '] A fairly long article title number ' + (i + 1) + ' about screening and overdiagnosis. (n.d.). https://www.site' + (i + 1) + '.org/health/a-very-long-path/article-' + (i + 1) + '.aspx'), L[0]);
  const tr = R(Array.from({ length: 8 }, (_, i) => ({ apa: 'kurum' + i + '.gov.tr. (2024). Uzun bir rapor başlığı ' + i + ' tarama programları, aşırı tanı ve toplum sağlığı hizmetlerinin değerlendirilmesi üzerine. Erişim tarihi: 5 Aralık 2026. https://kurum' + i + '.gov.tr/rapor/' + i })));
  assert.ok(tr.every((l) => !/Erişim tarihi/.test(l) && /https:\/\/kurum\d\.gov\.tr\/rapor/.test(l)));
  const k = R([en(1), en(2)]); assert.ok(k.every((l) => /Retrieved December 5, 2026/.test(l)), 'kısa liste değişmez');
});
test('C1 bağlantı: LAY.table yazı boyunu tbYazi\'den alır (kutu 820 × 320/340)', () => {
  assert.match(ink, /size: tbYazi\(d, 820, th\) \}\)\]\);/); assert.match(ink, /th = ek\.length \? 250 : b && b\[0\] \? 320 : 340/);      /* v1.0: görünür ek madde yokken kutu eskisiyle aynı 320/340 */
});
summary();
