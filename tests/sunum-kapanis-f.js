'use strict';
/* v1.0 Stable · Phase 03 · ORTAK OTOMATİK ONARIM — Paket A: mevcut bileşendeki eksik açıklama boyutu.
   KANIT TÜRÜ: istemci işlevleri (imBoyutKur/imBoyut/imBoyutUygula, gerekEksikAd, syDusen) kaynaktan dilimlenir; stub'lar yalnız deste/arayüz yardımcıları (titleOf, yaziFit, pqT).
   Kaynak cümleleri: kayıtlı GERÇEK Tavily ML sonuçları (tests/fixtures/sunum-p02-ks.json) ve açıkça "sentetik" etiketli cümleler. Model çağrısı YOK; gerçek modelin akademik üretimi ölçülmedi. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = ink.indexOf(b, i + a.length); assert.ok(j > i); return ink.slice(i, j); };
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-p02-ks.json'), 'utf8'));
const GERCEK = [].concat(...F.ml.map((x) => x.results || [])).map((r) => r.raw_content || '').join('\n');
const arr = (x) => (Array.isArray(x) ? x : []);
const kur = () => { const L = new Function('arr', 'titleOf', 'onDil', 'pqT', 'yaziFit', 'deckRef', [cut('  var kyHash = function', '\n'), cut('  var syDusen = function', '  var syDusenMetin'), cut('  var imBoyutKur = function', '  /* sayım eksik'), 'return { imBoyutKur, imBoyut, imBoyutUygula, gerekEksikAd, syDusen };'].join('\n'))
  .call(null, arr, (s) => s.title, (d) => (d && d.lang === 'en' ? 1 : 0), (tr, en) => en, () => {}, null); return L; };
const el = (type, text, extra) => Object.assign({ id: Math.random().toString(36).slice(2), type, text }, extra || {});
const slide = (title, satir, plan) => ({ id: 's' + Math.random().toString(36).slice(2), title, plan: plan || { id: 'p1', neden: 'uret' }, els: [el('h', title), el('ul', satir.join('\n'))] });
const deste = (slaytlar, kaynak, boyut, ad) => ({ lang: 'en', slides: slaytlar, kaynaklar: kaynak || [], yol: { dusen: [{ t: ad || 'Random Forest', neden: 'desteksiz', gerek: 1, boyut: boyut || ['avantaj', 'dezavantaj'] }] } });
const kaynakMetin = (metin, n, ek) => [Object.assign({ n: n || 1, sid: 'k' + (n || 1), parca: [{ metin }] }, ek || {})];
const RF = () => slide('Random Forest', ['Random Forest combines many decision trees trained on bootstrap samples.', 'The forest predicts by majority vote of its trees.']);
const dilim = kur();

test('P3A-1 ÖNCE (gerçek kayıt): kaynak cümlesi başka algoritmaların avantajını anıyor; Random Forest eksik boyutları için onarım ÖNERİLMEZ (ilgisiz/yetersiz kaynakla onarım girişimi çözüm sayılmaz), bulgu açık kalır', () => {
  assert.ok(/random forest model gives the most successful results[^.]*advantages and disadvantages of the other algorithms/i.test(GERCEK), 'gerçek kaydın zayıf cümlesi');
  const d = deste([RF()], kaynakMetin(GERCEK.slice(0, 200000)), null);
  assert.deepEqual(dilim.gerekEksikAd(d), ['Random Forest']); assert.equal(dilim.imBoyut(d, { eksikAd: ['Random Forest'] }), null); assert.deepEqual(dilim.gerekEksikAd(d), ['Random Forest']);
});
const S_AV = 'Random Forest is robust to overfitting because it averages many decorrelated trees, which is a major advantage over a single tree.', S_DZ = 'A key disadvantage of Random Forest is its low interpretability, since thousands of trees cannot be read as rules.';
/* v1.0 KAPANIŞ · Paket F: onarım işi gereksinim kimliği + hedef alan imzasına bağlı; durum etiketi; bayat/başka deste/yeniden sıralama karşı örnekleri. Model çağrısı YOK; kaynak cümleleri sentetik etiketli. */
const dilim2 = (() => { const cut2 = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = ink.indexOf(b, i + a.length); assert.ok(j > i); return ink.slice(i, j); };
  return new Function('arr', 'titleOf', 'onDil', 'pqT', 'yaziFit', 'deckRef', [cut2('  var kyHash = function', '\n'), cut2('  var syDusen = function', '  var syDusenMetin'), cut2('  var imBoyutKur = function', '  /* sayım eksik'), 'return { imBoyutKur, imBoyut, imBoyutUygula, gerekEksikAd, syDusen, imRid };'].join('\n')).call(null, arr, (s) => s.title, (d) => (d && d.lang === 'en' ? 1 : 0), (tr, en) => en, () => {}, null); })();
const S2 = 'Random Forest is robust to overfitting because it averages many decorrelated trees, which is a major advantage over a single tree.';
const kur2 = (extra) => { const sl = RF(), d = deste([slide('Intro', ['Opening line about ensembles and trees.']), sl], kaynakMetin(S_AV + ' ' + S_DZ, 3)); d.id = 'deste-1'; d.yol.gereksinim = [{ rid: 'g:random-forest', ad: 'Random Forest', boyut: ['avantaj', 'dezavantaj'] }]; if (extra) extra(d, sl); return { d, sl }; };
test('F1 iş gereksinim kimliğini, değişmez asetat kimliğini, hedef alan imzasını ve beklenen katkıyı taşır', () => { const { d, sl } = kur2(); const is = dilim2.imBoyut(d, { eksikAd: ['Random Forest'] }); assert.ok(is); assert.equal(is.rid, 'g:random-forest'); assert.equal(is.sid, sl.id); assert.deepEqual(is.katki, ['avantaj', 'dezavantaj']); assert.ok(is.imz.ul && is.imz.rid === 'g:random-forest' && is.imz.d === 'deste-1'); });
test('F2 uygulanınca durum etiketi: tam boyutta "uygulandi" (Doğrulanmış tam çözüm DEĞİL), kısmi boyutta "kismi"', () => { const { d } = kur2(); const is = dilim2.imBoyut(d, { eksikAd: ['Random Forest'] }); assert.ok(dilim2.imBoyutUygula(d, is)); assert.equal(is.durum, 'uygulandi'); assert.notEqual(is.durum, 'dogrulanmis_tam_cozum');
  const k = kur2(); k.d.kaynaklar = kaynakMetin(S2, 3); const is2 = dilim2.imBoyut(k.d, { eksikAd: ['Random Forest'] }); assert.ok(is2); assert.ok(dilim2.imBoyutUygula(k.d, is2)); assert.equal(is2.durum, 'kismi'); });
test('F3 karşı örnek: aynı başlıklı BAŞKA asetat ya da yeniden sıralanmış deste — hedef değişmez asetat kimliğiyle bulunur, başlık/numara yetmez', () => { const { d, sl } = kur2(); const is = dilim2.imBoyut(d, { eksikAd: ['Random Forest'] }); const ikiz = slide('Random Forest', ['Random Forest is a different slide with the same title.']); d.slides.unshift(ikiz); d.slides.reverse();
  assert.ok(dilim2.imBoyutUygula(d, is), 'sıra değişse de kendi asetatına uygulanır'); assert.ok(sl.els[1].text.includes(S_AV + ' [3]')); assert.equal(ikiz.els[1].text, 'Random Forest is a different slide with the same title.', 'ikiz asetat değişmedi'); });
test('F4 karşı örnek: hedef madde listesi uygulamadan önce değiştiyse iş BAYAT (reddedildi), hiçbir şey yazılmaz', () => { const { d, sl } = kur2(); const is = dilim2.imBoyut(d, { eksikAd: ['Random Forest'] }); sl.els[1].text += '\nUser added line.'; const once = sl.els[1].text; assert.equal(dilim2.imBoyutUygula(d, is), false); assert.equal(is.bayat, true); assert.equal(is.durum, 'reddedildi'); assert.equal(sl.els[1].text, once); });
test('F5 karşı örnek: başka deste için üretilmiş iş ya da değişen gereksinim kimliği uygulanmaz', () => { const { d, sl } = kur2(); const is = dilim2.imBoyut(d, { eksikAd: ['Random Forest'] }); const o = kur2(); o.d.id = 'deste-2'; o.d.slides = d.slides; assert.equal(dilim2.imBoyutUygula(o.d, is), false); assert.equal(is.durum, 'reddedildi');
  const k = kur2(); const is3 = dilim2.imBoyut(k.d, { eksikAd: ['Random Forest'] }); k.d.yol.gereksinim = [{ rid: 'g:random-forest-baska', ad: 'Random Forest', boyut: [] }]; const once = k.sl.els[1].text; assert.equal(dilim2.imBoyutUygula(k.d, is3), false); assert.equal(k.sl.els[1].text, once); });
test('F6 kaynak cümlesi yoksa yeni bilgi oluşmaz: iş çıkmaz, içerik aynı (paraphrase başarı sayılmaz)', () => { const k = kur2(); k.d.kaynaklar = kaynakMetin('Random forests are popular.', 3); assert.equal(dilim2.imBoyut(k.d, { eksikAd: ['Random Forest'] }), null); });
summary();
