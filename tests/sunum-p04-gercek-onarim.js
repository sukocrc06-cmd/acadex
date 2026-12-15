'use strict';
/* v1.0 Stable · Phase 04 · PAKET D: gerçek bulgudan onarıma bağlantı ve yanlış hedefe ekleme koruması.
   KANIT TÜRÜ: (1) kayıtlı GERÇEK ML destesi (tests/fixtures/sunum-p04-ml-gercek-deste.json: gerçek Gemini yazımı + gerçek Tavily kaynak parçaları, 13.12 kabul turu; yalnız asetat/başlık/parça/dusen alanları),
   (2) istemci işlevleri kaynaktan dilimlenir (imBoyutKur/imBoyut/imBoyutUygula). Model çağrısı YOK. Kontrollü varyant açıkça etiketli ve gerçek başarı sayılmaz. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, k) => { k = k || ink; const i = k.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = k.indexOf(b, i + a.length); assert.ok(j > i); return k.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const GERCEK = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-p04-ml-gercek-deste.json'), 'utf8'));
const kur = (kaynak) => new Function('arr', 'titleOf', 'onDil', 'pqT', 'yaziFit', 'deckRef', 'slaytMaddeleri', 'imTurDene', [cut('  var kyHash = function', '\n', kaynak), cut('  var syDusen = function', '  var syDusenMetin', kaynak), cut('  var imBoyutKur = function', '  /* sayım eksik', kaynak), 'return { imBoyutKur, imBoyut, imBoyutUygula, gerekEksikAd, syDusen };'].join('\n'))
  .call(null, arr, (s) => s.title, (d) => (d && d.lang === 'en' ? 1 : 0), (tr, en) => en, () => {}, null, (s) => s.els.filter((e) => e.type === 't' || e.type === 'ul').flatMap((e) => String(e.text).split('\n')),
    /* DÜZEN yardımcısı taklidi: gerçek imTurDene gerçek sayfada denendi (rapor, ml-onar-r13); burada yalnız bağlayıcı kod sınanır */
    (s, c) => { s.els = [s.els.find((e) => e.type === 'h'), { id: 'ul-yeni', type: 'ul', text: c.b.join('\n') }]; s.lay = 'list'; return true; });
const dilim = kur(ink);
const klon = () => JSON.parse(JSON.stringify(GERCEK));
/* bu destede "t" öğeli kartlı asetatlar var; kartlarda ekleneceği ul yok */
const ulluSurum = () => { const d = klon(); d.slides.forEach((s) => { if (!s.els.some((e) => e.type === 'ul')) s.els.push({ id: 'ul-' + s.id, type: 'ul', text: s.els.filter((e) => e.type === 't').map((e) => e.text).slice(0, 2).join('\n') }); }); return d; };

test('P4D-1 gerçek bulgu alanı: qaListe birleştirmesi eksikAd\'ı taşır (önce düşüyordu); imPlan SECTION_DROPPED + eksikAd için imBoyut\'a bağlıdır', () => {
  const i0 = ink.indexOf('  var qaListe = function (d) {'); assert.ok(i0 > 0); const ql = ink.slice(i0, i0 + 5000);
  assert.ok(/if \(z\.eksikAd && !x\.eksikAd\) x\.eksikAd = z\.eksikAd;/.test(ql), 'qaListe eksikAd taşımıyor');
  assert.ok(/x\.code === 'REQUIRED_DIMENSION_MISSING'\) && arr\(x\.eksikAd\)\.length\) p = imBoyut\(d, x\)/.test(ink));
  const bulguUretici = ink.slice(ink.indexOf("code: 'SECTION_DROPPED', severity: ICERIK.SECTION_DROPPED[0]"), ink.indexOf("code: 'SECTION_DROPPED', severity: ICERIK.SECTION_DROPPED[0]") + 200);
  assert.ok(/eksikAd: gEks\.slice\(0, 8\)/.test(bulguUretici), 'bulguyu üreten yer eksikAd veriyor');
});
test('P4D-2 gerçek kayıt: başka algoritmaya/çok öğeli listeye/tablo kırıntısına ait kaynak cümlesi hedef algoritmaya EKLENMEZ (Karar ağaçları, Random Forest, SVM, KNN)', () => {
  const d = ulluSurum(), tum = d.kaynaklar.flatMap((k) => k.parca.map((p) => p.metin)).join('\n');
  assert.ok(/Bu amaçla kullanılan algoritmalar AdaBoost, CatBoost, XGBoost, Karar Ağaçları/.test(tum), 'gerçek: çok öğeli liste cümlesi');
  assert.ok(/Bunu sırasıyla %85’lik bir doğrulukla ile Lojistik Regresyon ve %70’lik bir doğruluk ile kNN/.test(tum), 'gerçek: iki algoritmayı karşılaştıran cümle');
  assert.ok(/\| Algoritmalar etiketli verilerle eğitilir \| Algoritmalar etiketlenmemiş/.test(tum), 'gerçek: tablo kırıntısı');
  ['Karar ağaçları', 'Random Forest', 'SVM', 'KNN'].forEach((ad) => assert.equal(dilim.imBoyutKur(d, ad), null, ad + ' için yanlış hedefli cümle seçildi'));
  assert.equal(dilim.imBoyut(d, { eksikAd: ['Karar ağaçları', 'Random Forest', 'SVM', 'KNN'] }), null, 'uygun kaynak yok: iş kurulmaz (güvenli durur)');
});
test('P4D-3 MUTASYON: sertleştirme satırı kaldırılırsa aynı gerçek destede yanlış cümleler seçilir (test hassasiyeti)', () => {
  const i1 = ink.indexOf('if (/[|]/.test(c) ||'), j1 = ink.indexOf(') return;', i1) + 9; assert.ok(i1 > 0 && j1 > i1); const eski = ink.slice(0, i1) + ink.slice(j1);
  assert.notEqual(eski, ink, 'mutasyon uygulanamadı'); const d = ulluSurum(), L = kur(eski);
  const sec = ['Karar ağaçları', 'Random Forest', 'KNN'].filter((ad) => L.imBoyutKur(d, ad)); assert.ok(sec.length >= 2, 'mutasyonda yanlış seçim beklenir: ' + sec.join(','));
});
test('P4D-4 GERÇEK destede geçerli ama YİNELEYEN cümle (slayt zaten "İkili sınıflandırma problemleri…" diyor) eklenmez: yoğunluk artar, bilgi artmaz → iş kurulmaz', () => {
  const d = ulluSurum(); assert.equal(dilim.imBoyutKur(d, 'Lojistik regresyon'), null); assert.equal(dilim.imBoyut(d, { eksikAd: ['Lojistik regresyon'] }), null);
});
test('P4D-4b KONTROLLÜ VARYANT (etiketli sentetik yeni cümle, kartlı/ul\'suz "list" asetatı; GERÇEK başarı sayılmaz): iş "boyutek" adıyla, onaylı, doğru asetat kimliğiyle kurulur; mevcut satırlar korunur; atıf eklenir', () => {
  const d = klon(); const sl = d.slides.find((s) => /Lojistik/.test(s.title)); sl.lay = 'list'; assert.ok(!sl.els.some((e) => e.type === 'ul'));
  const once = sl.els.filter((e) => e.type === 't').map((e) => e.text);
  d.kaynaklar[0].parca.push({ metin: 'Lojistik regresyon, hastalık olasılığını tahmin etmek için tıbbi tanıda yaygın biçimde kullanılır.' });
  const j = dilim.imBoyut(d, { eksikAd: ['Lojistik regresyon'] }); assert.ok(j, 'iş kurulmadı'); assert.equal(j.tur, 'boyutek'); assert.equal(j.onay, 1, 'kullanıcı onayı şart'); assert.equal(j.sid, sl.id);
  const s = dilim.imBoyutUygula(d, j); assert.ok(s, 'uygulanmadı'); const ul = sl.els.find((e) => e.type === 'ul');
  once.forEach((m) => assert.ok(ul.text.includes(m), 'mevcut satır kayboldu')); assert.match(ul.text, /hastalık olasılığını tahmin etmek[^\n]*\[\d+\]$/m); assert.ok(ul.onarSat.length === 1);
});
test('P4D-4c Markdown artığı: baştaki "* **Ad**:" işareti temizlenir; gövdede başka Markdown/bağlantı kalan cümle alınmaz', () => {
  const d = klon(); d.slides.find((s) => /Lojistik/.test(s.title)).lay = 'list';
  d.kaynaklar[0].parca = [{ metin: '* **Lojistik Regresyon**: Hastalık olasılığını tahmin etmek için tıbbi tanıda yaygın biçimde kullanılır.' }];
  const B = dilim.imBoyutKur(d, 'Lojistik regresyon'); assert.ok(B); assert.equal(B.s[0].c.indexOf('*'), -1); assert.match(B.s[0].c, /^Lojistik Regresyon: Hastalık/);
  d.kaynaklar[0].parca = [{ metin: 'Lojistik regresyon [hastalık olasılığı](http://x.y) tahmini için yaygın biçimde kullanılır ve tercih edilir.' }]; assert.equal(dilim.imBoyutKur(d, 'Lojistik regresyon'), null);
});
test('P4D-4d ERİŞİLEBİLİRLİK: P03 işi "boyut" adıyla yazı-kutusu işine gölgeleniyordu; imUygula yolunda tek dal "boyutek" → imBoyutUygula, "boyut" → qaPlan/qaUygula', () => {
  assert.match(ink, /if \(is\.tur === 'boyutek'\) return imBoyutUygula\(d, is\);/); assert.match(ink, /if \(is\.tur === 'boyut'\) \{ if \(!x\) return false; var q = qaPlan\(x\)/);
  assert.equal((ink.match(/is\.tur === 'boyut'\) return imBoyutUygula/g) || []).length, 0, 'gölgelenen eski dal kalmamalı');
  assert.match(ink, /tur: 'boyutek', x: x, ad: L\[i\]/);
});
test('P4D-5 gerçek destede kart asetatı (ul yok) hedef olmaz: Lojistik regresyon için iş KURULMAZ, bulgu elle kalır', () => {
  const d = klon(); assert.equal(dilim.imBoyutKur(d, 'Lojistik regresyon'), null); assert.equal(dilim.imBoyut(d, { eksikAd: ['Lojistik regresyon'] }), null);
});
summary();
