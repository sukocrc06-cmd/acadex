'use strict';
/* v1.0 Stable · Phase 02 MİMARİ SÖZLEŞME DÖNÜŞÜMÜ (13.12.2026).
   KANIT TÜRÜ: kayıtlı GERÇEK Gemini yazım yanıtları (tests/fixtures/sunum-p02-kok.json) + yerel saf işlev çağrıları (B96 katmanı, gerçek işleyici kaynağından dilimlenir) +
   istemci gerekEksikAd dilimi. Sağlayıcı/Tavily çağrısı YOK; anlam denetimi bu dosyada KAPALI (onay = 'ok' taklidi) → tam ürün zinciri kanıtı DEĞİLDİR.
   Paket A: akademik hesap sözleşmesi (SOZ_*) · Paket B: istenen açıklama boyutları (BOYUT_*) · Paket C: köken/kaynak bağı. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const SRV = readSource('supabase/functions/sunum-research/index.ts'), ink = read('js/acadex-ink.js'), FX = JSON.parse(read('tests/fixtures/sunum-p02-kok.json'));
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const B96 = new Function(derle(cut(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const J = new Function(derle(cut(SRV, 'const jsonOnar = ', 'const yazimTamam')) + '; return { jsonCoz };')();
const HAM = J.jsonCoz(FX.finance.yazim), NOT = FX.finance.istek.instructions, FQ = FX.finance.istek;
const satirlar = (r) => r.slides.flatMap((s) => (s.table ? s.table.rows.map((q) => q.join(' | ')) : []));
const ortak = (not, ham, srcs) => { const bp = B96.hazirla(FQ.topic, not, 'en', FQ.slideCount, FQ.contentCount, srcs || [], ''); return B96.isleOrtak(kopya(ham || HAM), bp, srcs || []); };
const dv = (r, a) => (satirlar(r).find((x) => x.startsWith(a)) || '').split(' | ').pop();
const KALEMLER = 'cash = 40000 $; short-term investments = 20000 $; receivables = 60000 $; inventory = 70000 $; prepaid costs = 10000 $; current liabilities = 100000 $';
const sub = (a, b) => NOT.replace(a, b);

/* =============================== A · hesap sözleşmeleri =============================== */
test('MA1 envanter: tek sözleşme (likidite, sürüm 1), altı rol; Medical eski yolda, hesap istemeyen konuda (ML/Güneş) müdahale yok', () => {
  assert.equal(B96.SOZ_SURUM, 1); assert.deepEqual(B96.SOZ_ENVANTER.map((x) => x.id), ['likidite']); assert.deepEqual(B96.SOZ_ENVANTER[0].roller.sort(), ['alacak', 'borc', 'nakit', 'pesin', 'stok', 'yatirim']);
  for (const k of ['ml']) { const q = FX[k].istek, bp = B96.hazirla(q.topic, q.instructions, q.language, q.slideCount, q.contentCount, [], ''); assert.equal(bp.G.hazir.length, 0, k + ': hazır paket yok'); }
  const r = B96.sozlesmeUygula({ talimat: '' }, { measures: ['gross margin'], inputs: [] }, [], [], false); assert.equal(r.ele.size, 0);
});
test('MA2 ÖZGÜN Financial (altı girdi, değiştirilmedi), calc yok: dönen varlıklar 200.000, cari 2, hızlı varlıklar 120.000, asit-test 1,2, alternatif 1,3; değerler kodda sabit değil', () => {
  assert.ok(NOT.includes(KALEMLER.replace(/ \$/g, ' $')) || NOT.includes('prepaid costs = 10000'), 'özgün istek');
  const r = ortak(NOT); assert.equal(dv(r, 'Current assets'), '$200,000'); assert.equal(dv(r, 'Current ratio'), '2'); assert.equal(dv(r, 'Quick assets'), '$120,000'); assert.equal(dv(r, 'Quick ratio |'), '1.2'); assert.equal(dv(r, 'Quick ratio (only inventory excluded)'), '1.3');
  const blok = cut(SRV, 'const SOZ_SURUM = 1;', 'const hazirPaket = ').replace(/[^\n]*\/\*[\s\S]*?\*\/[^\n]*/g, ''); assert.ok(!/\b(?:200000|120000|1\.2|1\.3|40000|70000)\b/.test(blok), 'sabit sayı yok');
  assert.ok(r.slides.every((s) => !/190,000|110,000|1\.80|1\.10/.test(JSON.stringify(s))), 'modelin yanlış 190.000/1,80/1,10 değerleri teslimde yok');
});
test('MA3 değişen girdiler aynı sözleşmeyle yeniden hesaplanır (sabit sonuç yok); kısa vadeli yatırımsız ve "prepaid expenses" adıyla da', () => {
  let r = ortak(NOT.replace(/cash = 40000[^.]+100000 \$/, 'cash = 15000 $; short-term investments = 5000 $; receivables = 30000 $; inventory = 45000 $; prepaid expenses = 5000 $; current liabilities = 80000 $'));
  assert.equal(dv(r, 'Current ratio'), '1.25'); assert.equal(dv(r, 'Quick ratio |'), '0.625'); assert.equal(dv(r, 'Quick assets'), '$50,000');
  r = ortak(NOT.replace(/cash = 40000[^.]+100000 \$/, 'cash = 10 $; receivables = 30 $; inventory = 20 $; current liabilities = 25 $')); assert.equal(dv(r, 'Current ratio'), '2.4'); assert.equal(dv(r, 'Quick ratio |'), '1.6');
});
test('MA4 Codex karşı örnekleri: reklam gideri (ad sözleşmede yok) ve istekte "exclude" denen kalem dönen varlıklara girmez; brüt/dışlama etiketli ad bağlanmaz; sözcüğün aynı cümlede geçmesi üyelik değildir', () => {
  let r = ortak(sub('current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $')); assert.equal(dv(r, 'Current assets'), '$200,000'); assert.equal(dv(r, 'Current ratio'), '2'); assert.match(JSON.stringify(r.slides), /Not used[^"]*advertising expense/);
  r = ortak(sub('current liabilities = 100000 $', 'current liabilities = 100000 $. Current assets include cash but exclude advertising expense and inventory.')); assert.equal(dv(r, 'Current assets'), '$130,000'); assert.equal(dv(r, 'Current ratio'), '1.3');
  r = ortak(sub('receivables = 60000 $', 'gross receivables = 60000 $')); assert.equal(dv(r, 'Current ratio'), '', 'brüt alacak adı sözleşmede yok → alacak rolü bağlanmaz → hesap kurulmaz'); assert.ok(!/\| 2$/.test(satirlar(r).join('\n')), 'uydurma yok');
  const adaylar = ['cash flow', 'inventory turnover', 'current liabilities and equity', 'short-term loans']; adaylar.forEach((a) => assert.equal(B96.sozRol(a), null, a));
  assert.equal(B96.sozRol('Cash'), 'nakit'); assert.equal(B96.sozRol('prepaid costs'), 'pesin'); assert.equal(B96.sozRol('Prepaid Expenses'), 'pesin'); assert.equal(B96.sozRol('inventory excluding obsolete'), null);
});
test('MA5 eksik veri, belirsizlik, sıfır payda, birim ve değer aralığı: sözleşme uygulanmaz, sayı uydurulmaz, ölçü eksik kalır (REQUIRED_DATA_MISSING yolu)', () => {
  const dene = (a, b) => ortak(sub(a, b)), YOK = (r) => assert.ok(!/\| 2$|\| 1\.2$|Infinity|NaN/.test(satirlar(r).join('\n')), satirlar(r).join('\n'));
  let r = dene('; current liabilities = 100000 $', ''); YOK(r); console.log('    eksik(borç yok):', JSON.stringify(r.iz.eksik)); assert.ok(r.iz.eksik.length > 0, 'borç yok → eksik');
  r = dene('current liabilities = 100000 $', 'current liabilities = 0 $'); YOK(r); assert.ok(r.iz.eksik.length > 0, 'sıfır payda');
  r = dene('inventory = 70000 $', 'inventory = 70000 EUR'); YOK(r); r = dene('inventory = 70000 $', 'inventory = -70000 $'); YOK(r);
  r = dene('receivables = 60000 $', 'receivables = 60000 $; accounts receivable = 10000 $'); YOK(r);      /* aynı rolde iki girdi: belirsiz */
  r = dene('cash = 40000 $;', ''); YOK(r);      /* nakit rolü yok */
});
test('MA6 geçerli farklı tanımlar: asit-test esas tanımla (nakit + yatırım + alacak) ve yalnız stoku çıkaran alternatif ayrı satırda; not farkı akademik tanımla açıklar, "yanlış sayı" demez', () => {
  const r = ortak(NOT), s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Quick ratio ('))); assert.ok(s);
  assert.match(s.notes, /Definition note: quick assets are cash \+ short-term investments \+ receivables \(inventory and prepaid items excluded\); the alternative that excludes only inventory is shown on its own row/); assert.match(s.notes, /Assumption: receivables are taken as net of allowances/);
  assert.ok(!/wrong|incorrect|error/i.test(s.notes));
  const tr = B96.hazirla(FQ.topic, NOT, 'tr', FQ.slideCount, FQ.contentCount, [], ''); assert.equal(tr.G.verilen.length, 1, 'TR dilinde de girdiler okunur'); assert.match(B96.onHesap(tr.G, tr.H, []), /Current ratio = 2;/);
});

/* =============================== C · kök ve kaynak bağı =============================== */
const KAY = (id, text) => ({ id, title: 'Liquidity ratios ' + id, url: 'https://ornek.edu/' + id, text, snippet: text });
test('MC1 hesap kökeni: girdiler "istekte verilen" (kullanıcı), toplamlar/oranlar uygulama hesabı; formülü anlatan kaynak kimliği asetata bağlanır, yoksa not "kaynakta doğrudan pasaj yok" der (boş src ile kaynaklı görünmez)', () => {
  const kay = [KAY(1, 'Current ratio is current assets divided by current liabilities. The quick ratio compares quick assets with current liabilities.'), KAY(2, 'Unrelated page about marketing budgets.')];
  let r = ortak(NOT, HAM, kay), s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Current ratio'))); assert.deepEqual(s.src.filter((n) => n === 1 || n === 2).sort(), [1]); assert.match(s.notes, /No selected source passage states the quick-ratio definition[^.]*directly/, 'yalnız terim geçen cümle hızlı oran tanımını kanıtlamaz');
  const tam = [...kay, KAY(3, 'The quick ratio equals cash plus marketable securities plus receivables divided by current liabilities.'), KAY(4, 'Quick ratio = (Current assets - Inventory) / Current liabilities.')]; r = ortak(NOT, HAM, tam); s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Current ratio')));
  assert.ok(s.src.includes(3) && s.src.includes(4) && s.src.includes(1) && !s.src.includes(2)); assert.ok(!/No selected source passage/.test(s.notes)); assert.match(s.notes, /A listed source states only the variant that excludes inventory alone/);
  assert.match(s.table.rows[0][0], /^Inputs \(given in the request\)/);
  r = ortak(NOT, HAM, [KAY(2, 'Unrelated page about marketing budgets.')]); s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Current ratio'))); assert.match(s.notes, /No selected source passage states the current ratio or the quick-ratio definition[^.]*directly; that definition comes from the application's standard textbook definition and no source is cited for it/); assert.ok(!(s.src || []).includes(2), 'ilgisiz kaynak bağlanmaz');
});
test('MC2 doğru uygulama hesabı kaynak alıntısı gibi gösterilmez: hesap satırı kaynak numarası taşımaz, ilgisiz kaynakta aynı sayı bulunması anlam doğruluğu sayılmaz', () => {
  const kay = [KAY(1, 'A firm reported a current ratio of 2 and a quick ratio of 1.2 in its annual report.')]; const r = ortak(NOT, HAM, kay), s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Current ratio')));
  assert.ok(!s.table.rows.some((q) => /\[\d+\]/.test(q.join(' '))), 'hesap hücrelerinde atıf yok'); assert.ok(!(s.src || []).includes(1), 'yalnız sayı eşleşmesi ("current ratio of 2") formül dayanağı değil: kaynak "divided by" tanımı taşımıyor');
});

/* =============================== B · açıklama boyutları =============================== */
const MLq = FX.ml.istek, Gml = () => { const v = B96.verilenAl(MLq.instructions); return B96.gereksinim(MLq.topic, v.kalan, 'tr', MLq.slideCount, () => MLq.contentCount); };
const S = (o) => Object.assign({ bullets: [], stats: [], notes: '' }, o), ok = () => 'ok';
test('MB1 boyutlar yalnız İSTENENDEN türer: ML istemi dört boyutu (avantaj, dezavantaj, performans, kullanım) ister; "çalışma mantığı" ayrı işaret aramaz; boyut sözü olmayan istem boyut eklemez', () => {
  assert.deepEqual(Gml().boyut, ['avantaj', 'dezavantaj', 'performans', 'kullanim']);
  const v = B96.verilenAl('Denetimli ve denetimsiz öğrenmeyi, SVM ve KNN algoritmalarını incele. Karşılaştırmalı tablolar kullan.'); assert.deepEqual(B96.gereksinim('x', v.kalan, 'tr', 8, () => 5).boyut, []);
  assert.deepEqual(B96.gereksinim('x', 'Explain SVM, KNN and K-Means. Cover their advantages and limitations.', 'en', 8, () => 5).boyut, ['avantaj', 'dezavantaj']);
});
test('MB2 aynı açıklamanın tekrarı eksik boyutu gizlemez; yalnız bileşen adı/boş başlık boyut değildir; boyut hücresi + içerik kökü karşılar', () => {
  const G = Object.assign(Gml(), { boyut: ['avantaj', 'dezavantaj'], boyutBilesen: undefined }), E = (sl) => B96.gerekEksik(G, sl, ok, []);
  const tekrar = S({ title: 'Random Forest', bullets: ['Random Forest çok sayıda karar ağacını bagging ile birleştirerek tahmin üretir.', 'Random Forest, ağaçların oylamasıyla çalışan topluluk yöntemidir ve her ağaç farklı örneklemle eğitilir.'] });
  let e = E([tekrar]); assert.ok(e.includes('Random Forest') && e.boyut.get('Random Forest').join() === 'avantaj,dezavantaj', 'tekrarlanan mantık avantaj/dezavantaj yerine geçmez: ' + JSON.stringify([...e.boyut]));
  const bos = S({ title: 'Random Forest', kind: 'table', table: { headers: ['Algoritma', 'Avantaj', 'Dezavantaj'], rows: [['Random Forest', '', '']] } }); e = E([bos]); assert.ok(e.boyut.has('Random Forest'), 'boş başlık hücresi sayılmaz');
  const dolu = S({ title: 'Algoritma karşılaştırması', kind: 'table', table: { headers: ['Algoritma', 'Avantaj', 'Dezavantaj'], rows: [['Random Forest', 'Aşırı öğrenmeye dayanıklı, değişken önemi verir', 'Yorumlanabilirliği düşük, bellek tüketimi yüksek']] } });
  e = E([tekrar, dolu]); assert.ok(!e.boyut.has('Random Forest'), JSON.stringify([...e.boyut]));
  const madde = S({ title: 'SVM', bullets: ['SVM yüksek boyutlu veride etkilidir; bu önemli bir avantajıdır.', 'Büyük veri kümelerinde eğitim süresi uzar; dezavantaj olarak çekirdek seçimi de zordur.'] }); e = E([madde]); assert.ok(!e.boyut.has('SVM'), JSON.stringify([...e.boyut]));
  assert.ok(!B96.gerekEksik(Object.assign({}, G, { boyut: [] }), [tekrar], ok, []).includes('Random Forest'), 'boyut istenmediyse tekrar eden açıklama bileşeni eksik yapmaz');
});
test('MB3 istenmeyen boyut eklenmez: boyut listesi boşsa tekrar eden açıklama bileşeni eksik yapmaz (eski davranış)', () => {
  const G = Object.assign(Gml(), { boyut: [], boyutBilesen: undefined }), sl = [S({ title: 'Random Forest', bullets: ['Random Forest çok sayıda karar ağacını bagging ile birleştirerek tahmin üretir.', 'Random Forest ağaçların oylamasıyla çalışan topluluk yöntemidir ve her ağaç farklı örneklemle eğitilir.'] })];
  assert.ok(!B96.gerekEksik(G, sl, ok, []).includes('Random Forest'));
});
test('MB4 gerçek ML yazımı (kayıtlı gerçek Gemini yanıtı, anlam denetimi taklit "ok"): boyut kabul matrisi — her bileşen için eksik boyutlar adıyla; Random Forest performans ve kullanımı karşılar, avantaj/dezavantajı karşılamaz', () => {
  const sl = J.jsonCoz(FX.ml.yazim).slides, e = B96.gerekEksik(Gml(), sl, ok, []), M = Object.fromEntries([...e.boyut]);
  console.log('    ML boyut matrisi (eksik boyutlar):', JSON.stringify(M));
  assert.deepEqual(M['Random Forest'], ['avantaj', 'dezavantaj']); assert.ok(M['SVM'] && M['KNN'], 'yazılmayan algoritmalar tüm boyutlarda eksik'); assert.ok(e.includes('Random Forest'));
  assert.ok(!Object.values(M).some((x) => x.includes('mantik')), 'çalışma mantığı ayrı boyut değil');
});
test('MB5 istemci eşliği: BOYUT_ISARET sunucu ile birebir; gerekEksikAd dusen[].boyut taşıyan bileşeni ancak boyut karşılanınca kaldırır; syDusen boyutu (yalnız izinli adlar) taşır', () => {
  const sun = cut(SRV, 'const BOYUT_ISARET: Record<string, RegExp> = ', '\n').replace(/^const BOYUT_ISARET: Record<string, RegExp> = /, '').replace(/;$/, ''), ist = cut(ink, '  var BOYUT_ISARET = ', '\n').replace(/^  var BOYUT_ISARET = /, '').replace(/;$/, '');
  assert.equal(ist, sun, 'istemci = sunucu');
  const lib = new Function('arr', cut(ink, '  var syDusen = function', '  var syDusenMetin') + ';return { gerekEksikAd, syDusen };')((x) => (Array.isArray(x) ? x : []));
  const el = (type, extra) => Object.assign({ id: 'e', type }, extra), dusen = [{ baslik: 'Random Forest', neden: 'desteksiz', gerek: 1, cok: 1, boyut: ['avantaj', 'dezavantaj', 'kts'] }];
  const sl = (els) => ({ slides: [{ els }], yol: { dusen: lib.syDusen(dusen) } });
  const tekrar = sl([el('h', { text: 'Random Forest' }), el('ul', { text: 'Random Forest çok sayıda ağacı bagging ile birleştirerek tahmin üretir\nRandom Forest oylama ile çalışan topluluk yöntemidir ve ağaçlar farklı örnekle eğitilir' })]);
  assert.deepEqual(lib.gerekEksikAd(tekrar), ['Random Forest']);
  const tam = sl([el('h', { text: 'Random Forest' }), el('ul', { text: 'Random Forest çok sayıda ağacı bagging ile birleştirerek tahmin üretir\nAvantajı: aşırı öğrenmeye dayanıklıdır ve değişken önemi verir\nDezavantajı: yorumlanabilirliği düşüktür, bellek tüketimi yüksektir' })]);
  assert.deepEqual(lib.gerekEksikAd(tam), []);
  assert.deepEqual(lib.syDusen([{ baslik: 'A', neden: 'desteksiz', gerek: 1, boyut: ['avantaj', 'x'] }])[0].boyut, ['avantaj']);
});

/* =============================== P02-KAPANIŞ =============================== */
test('MK1 A: doğrulanmış hesaplar klasik yazımdan ÖNCE hazırlanır (onHesap): istekteki girdilerden 200.000/2/120.000/1,2/1,3, girdi değişince değişir, girdi/sözleşme yoksa boş (ML), modelin yanlış değeri sonradan tabloyla değişmeye devam eder', () => {
  const bp = B96.hazirla(FQ.topic, NOT, 'en', FQ.slideCount, FQ.contentCount, [], ''), m = B96.onHesap(bp.G, bp.H, []);
  for (const x of ['Current assets = $200,000', 'Current ratio = 2', 'Quick assets = $120,000', 'Quick ratio = 1.2', 'Quick ratio (only inventory excluded) = 1.3']) assert.ok(m.includes(x), x + ' | ' + m);
  const b2 = B96.hazirla(FQ.topic, NOT.replace('receivables = 60000 $', 'receivables = 90000 $'), 'en', FQ.slideCount, FQ.contentCount, [], ''); assert.ok(B96.onHesap(b2.G, b2.H, []).includes('Quick ratio = 1.5'));
  const q = FX.ml.istek, b3 = B96.hazirla(q.topic, q.instructions, q.language, q.slideCount, q.contentCount, [], ''); assert.equal(B96.onHesap(b3.G, b3.H, []), '');
  assert.match(cut(SRV, 'let hesapOn = ""', 'let blok = gqBlok'), /VERIFIED|onHesap/); assert.ok(SRV.includes('bas + gs.blok + hesapOn'), 'Gemini klasik yazım metnine eklenir, kaynak bütçesine sayılmaz');
  assert.equal(dv(ortak(NOT), 'Quick ratio |'), '1.2', 'sonradan koruma durur');
});
test('MK2 B: kaynak değişken başına cümleyle bağlanır; yalnız terim geçen kaynak bağlanmaz; yalnız stoku çıkaran varyant esas 1,2 kaynağı sayılmaz; modelin doğrulanmamış atfı hesap asetatında taşınmaz', () => {
  const kay = [KAY(1, 'Current ratio = Current assets / Current liabilities.'), KAY(2, 'Current ratio and quick ratio are discussed with current liabilities in many reports.'), KAY(3, 'The quick ratio measures quick assets (current assets minus inventory) relative to its current liabilities.')];
  const ham = kopya(HAM); ham.slides.forEach((s) => { if (s.calc || s.table) s.src = [1, 2, 3]; });
  const r = ortak(NOT, ham, kay), s = r.slides.find((x) => x.table && satirlar({ slides: [x] }).some((q) => q.startsWith('Current ratio')));
  assert.deepEqual([...s.src].sort(), [1, 3], 'cur formülü = 1, alt varyant = 3; yalnız terim geçen 2 yok: ' + s.src);
  assert.match(s.notes, /No selected source passage states the quick-ratio definition[^.]*directly/); assert.match(s.notes, /A listed source states only the variant that excludes inventory alone; it is not the main quick-ratio definition/);
});
test('MK3 C: akademik boyut eksiği otomatik onarımla "çözülmüş" gösterilmez: dusen[].boyut taşıyan giriş yalnız "bos" onarımına girmez (BLOCKED), tekrar/anahtar kelime boyut sayılmaz (MB2)', () => {
  const ek = cut(ink, '  var imDusenEkle = function', '  var imTekAsetat'); assert.ok(/o\.neden === 'bos'/.test(ek)); const sd = cut(SRV, "sayiIz.dusen", "\n").slice(0, 400); assert.ok(sd.length > 0);
  const lib = new Function('arr', cut(ink, '  var syDusen = function', '  var syDusenMetin') + ';return { syDusen };')((x) => (Array.isArray(x) ? x : []));
  assert.equal(lib.syDusen([{ baslik: 'Random Forest', neden: 'desteksiz', gerek: 1, boyut: ['avantaj'] }])[0].neden, 'desteksiz');
});
summary();
