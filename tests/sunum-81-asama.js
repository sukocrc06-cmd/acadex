/* ==========================================================================
   ACADEX — #81 T10 AŞAMA ÖZETİ EKSİK (tests/sunum-81-asama.js)

   NEDEN VAR (04.12.2026, #81, #80 T10 A6): not "chart the three phases" istedi; asetat 6 "Retrofit phases overview" yalnız Phase 1–2'yi
   saydı, Phase 3 yalnız zaman çizelgesinde (asetat 10) kaldı; bulgu yoktu (L-12/L-15 PARTIAL). Genel kural (zmBulgu c): başlığı aşama
   sözcüğü taşıyan ve ≥2 numaralı aşama sayan asetat, destenin görünür metnindeki en büyük aşama numarasına ulaşmıyorsa
   SECTION_CONTENT_MISSING (mevcut kod, uyarı/P1; yeni kod yok). Not sayılmaz; metne dokunulmaz.
   Çalıştırma:  node tests/sunum-81-asama.js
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
const TEKNIK = Function('return ' + cut('  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi') + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const ZM0 = cut('  /* ---------- #79 L-12/L-15 ZAMAN', '  /* #79 zaman son */');
const kur = (zm = ZM0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n') + ' };\n' +
  cut('  var hataTuru = function (e) {', '  var outlineNo = 0') + cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') +
  cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') + cut('  var YK_P1 = {', '  var ykBtn = null;') + cut('  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + zm + ';return {zmBulgu,YK_P1};')(
  arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const K = kur();
const T10 = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.deck.json'), 'utf8'));
const bul = (d, KK = K) => { const b = []; KK.zmBulgu(d, b); return b.filter((z) => z.code === 'SECTION_CONTENT_MISSING').map((z) => z.slide + ':' + z.severity); };
const deste = (sl, lang = 'tr') => ({ lang, title: '', butunluk: {}, slides: [{ id: 'k', lay: 'cover', els: [{ id: 'k1', type: 'h', text: 'Kapak' }] }].concat(sl.map((x, i) => ({ id: 's' + i, lay: 'list', notes: x[2] || '', els: [{ id: 'h' + i, type: 'h', text: x[0] }, { id: 'u' + i, type: 'ul', text: x[1].join('\n') }] }))) });

test('A1 gerçek #80 T10: asetat 6 (Phase 1–2) uyarı; asetat 10 (1–3) ve 8 (başlıkta aşama yok) bulgu değil; P1', () => {
  assert.deepEqual(bul(T10()), ['6:warning']);
  assert.equal(K.YK_P1.SECTION_CONTENT_MISSING, 1);
});
test('B1 yeni konu (TR): aşama özeti eksik numara; tam özet ve tek aşama asetatı bulgu değil', () => {
  const ozet = ['Aşama 1: Pilot okul', 'Aşama 2: İlçe geneli'], tam = ozet.concat(['Aşama 3: İl geneli']);
  assert.deepEqual(bul(deste([['Uygulama aşamaları', ozet], ['Takvim', tam]])), ['2:warning']);
  assert.deepEqual(bul(deste([['Uygulama aşamaları', tam], ['Takvim', tam]])), []);
  assert.deepEqual(bul(deste([['Aşama 1 ayrıntı', ['Aşama 1 pilot', 'Aşama 2 hazırlığı']], ['Takvim', tam]])), [], 'başlıkta numara: tek aşama asetatı');
});
test('B2 negatif: yalnız notta geçen daha büyük aşama sayılmaz; başlıkta aşama sözcüğü yoksa sayılmaz', () => {
  assert.deepEqual(bul(deste([['Rollout stages', ['Stage 1 pilot', 'Stage 2 expansion'], 'Stage 3 is out of scope.']], 'en')), []);
  assert.deepEqual(bul(deste([['Results', ['Phase 1: 30% cut', 'Phase 3: full']], ['Plan', ['Phase 1', 'Phase 2', 'Phase 3']]], 'en')), []);
});
const SONUC = () => deste([['Results', ['Phase 1: pilot savings', 'Phase 2: wider savings']], ['Plan', ['Phase 1', 'Phase 2', 'Phase 3']]], 'en');
test('M1 başlık koşulu kaldırılınca aşama başlığı olmayan sonuç asetatı yanlış pozitif olur', () => {
  assert.deepEqual(bul(SONUC()), []);
  const K2 = kur(degis(ZM0, [["if (P.length < 2 || !AS_BAS.test(String(titleOf(s) || ''))", "if (P.length < 2"]]));
  assert.deepEqual(bul(SONUC(), K2), ['2:warning']);
});
test('M2 eksik numara döngüsü kapatılınca T10 bulgusu kaybolur; başlık + en büyük numara koşulu birlikte kalkınca asetat 8 yanlış pozitif', () => {
  const K2 = kur(degis(ZM0, [['for (var k = 1; k <= asMax; k++)', 'for (var k = 1; k <= 0; k++)']]));
  assert.deepEqual(bul(T10(), K2), []);
  const K3 = kur(degis(ZM0, [["if (P.length < 2 || !AS_BAS.test(String(titleOf(s) || ''))", "if (P.length < 2"], ['if (yok.length && Math.max.apply(null, P) < asMax && ', 'if (yok.length && ']]));
  assert.ok(bul(T10(), K3).includes('8:warning'), 'iki koşul birlikte kalkınca asetat 8 yanlış pozitif');
});
summary();
