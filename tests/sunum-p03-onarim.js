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
test('P3A-2 SONRA (sentetik kaynak cümleleri, etiketli): avantaj + dezavantaj birebir cümlelerle mevcut asetata eklenir; asetat sayısı aynı; mevcut satırlar aynen; bulgu yeniden hesaplanıp kapanır', () => {
  const sl = RF(), once = sl.els[1].text, d = deste([sl, slide('SVM', ['SVM finds a maximum margin hyperplane.'])], kaynakMetin(S_AV + ' ' + S_DZ, 3));
  assert.deepEqual(dilim.gerekEksikAd(d), ['Random Forest']); const is = dilim.imBoyut(d, { eksikAd: ['Random Forest'] }); assert.ok(is && is.tur === 'boyutek' && is.onay === 1 && is.as === 1);
  const sonuc = dilim.imBoyutUygula(d, is); assert.ok(sonuc, 'uygulandı'); assert.equal(d.slides.length, 2); assert.ok(sl.els[1].text.startsWith(once), 'mevcut doğru satırlar korunur');
  assert.ok(sl.els[1].text.includes(S_AV + ' [3]') && sl.els[1].text.includes(S_DZ + ' [3]')); assert.deepEqual(dilim.gerekEksikAd(d), [], 'yeniden değerlendirme: kapandı');
  assert.equal(d.slides[1].els[1].text, 'SVM finds a maximum margin hyperplane.', 'başka asetat değişmedi');
});
test('P3A-3 yalnız bir boyut bulunursa o eklenir, bulgu AÇIK kalır ("kısmen" der); kaynak cümlesi yoksa hiç iş çıkmaz', () => {
  const sl = RF(), d = deste([sl], kaynakMetin(S_AV, 3)), is = dilim.imBoyut(d, { eksikAd: ['Random Forest'] }); const s = dilim.imBoyutUygula(d, is);
  assert.match(s, /partly|kısmen/); assert.deepEqual(dilim.gerekEksikAd(d), ['Random Forest'], 'dezavantaj hâlâ yok → çözülmüş görünmez');
  assert.equal(dilim.imBoyut(deste([RF()], kaynakMetin('Random forests are popular.', 3)), { eksikAd: ['Random Forest'] }), null);
});
test('P3A-4 aynı eksiklik TEKRAR edilerek çözülmüş görünmez: kullanıcı satırında "advantage" sözcüğü olan sunucu asetatı sayılmaz; aynı kaynak cümlesi iki boyuta verilmez; destedeki cümle yinelenmez', () => {
  const tekrar = slide('Random Forest', ['Random Forest builds many trees.', 'Random Forest builds many trees. Random Forest has many trees.']); assert.deepEqual(dilim.gerekEksikAd(deste([tekrar], [])), ['Random Forest']);
  const iki = 'Random Forest has an advantage and a disadvantage: it is accurate but opaque, which is a disadvantage for audits.'; const d = deste([RF()], kaynakMetin(iki, 3)), is = dilim.imBoyut(d, { eksikAd: ['Random Forest'] }); assert.ok(is); dilim.imBoyutUygula(d, is);
  assert.equal(d.slides[0].els[1].text.split(iki).length - 1, 1, 'aynı cümle bir kez');
  const d2 = deste([slide('Random Forest', ['x', S_AV + ' [3]'])], kaynakMetin(S_AV + ' ' + S_DZ, 3)); const i2 = dilim.imBoyut(d2, { eksikAd: ['Random Forest'] }); assert.ok(i2 && !i2.ac.includes(S_AV.slice(0, 30)));
});
test('P3A-5 yanlış asetata onarım uygulanmaz: başlığı bileşeni anmayan asetat hedef olmaz; güvenilmez işaretli kaynaktan cümle alınmaz; satırı çok dolu asetata eklenmez', () => {
  const d = deste([slide('K-Means', ['K-Means partitions data into k clusters.'])], kaynakMetin(S_AV + ' ' + S_DZ, 3)); assert.equal(dilim.imBoyut(d, { eksikAd: ['Random Forest'] }), null);
  assert.equal(dilim.imBoyut(deste([RF()], kaynakMetin(S_AV + ' ' + S_DZ, 3, { kalite: { guvenilir: false } })), { eksikAd: ['Random Forest'] }), null);
  assert.equal(dilim.imBoyut(deste([slide('Random Forest', ['1.', '2.', '3.', '4.', '5.', '6.', '7.'])], kaynakMetin(S_AV + ' ' + S_DZ, 3)), { eksikAd: ['Random Forest'] }), null);
});
test('P3A-6 yetkisiz iş kendiliğinden uygulanmaz: iş kaydı onay ister (onay 1); bayat kayıt (asetat silindi) uygulanmaz; bileşeni dusen listesinde olmayan ad onarılmaz', () => {
  const d = deste([RF()], kaynakMetin(S_AV + ' ' + S_DZ, 3)); const is = dilim.imBoyut(d, { eksikAd: ['Random Forest'] }); assert.equal(is.onay, 1); d.slides.length = 0; assert.equal(dilim.imBoyutUygula(d, is), false);
  assert.equal(dilim.imBoyut(deste([RF()], kaynakMetin(S_AV + ' ' + S_DZ, 3)), { eksikAd: ['SVM'] }), null);
});
test('P3A-7 bağlantı: SECTION_DROPPED bulgusu (eksikAd) imPlan zincirinde imBoyut işine bağlıdır; uygulama imUygula dalı var; gerekEksikAd plan asetatında yalnız onarılmış satırı sayar', () => {
  assert.match(ink, /else if \(\(x\.code === 'SECTION_DROPPED' \|\| x\.code === 'REQUIRED_DIMENSION_MISSING'\) && arr\(x\.eksikAd\)\.length\) p = imBoyut\(d, x\);/); assert.match(ink, /if \(is\.tur === 'boyutek'\) return imBoyutUygula\(d, is\);/);
  assert.match(ink, /\(!pl \|\| arr\(el\.onarSat\)\.length\)/);
});
summary();
