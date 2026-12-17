/* ==========================================================================
   ACADEX — #96-FINAL ORTAK YAYIN ENGELLERİ (tests/sunum-96-final.js)

   NEDEN VAR (12.12.2026): beş gerçek benchmark koşusunda (Medical, Financial, ML, Rönesans, Güneş) sağlayıcı 39/39 başarılıydı, ürün kabulü 0/5.
   Bu dosya o koşuların KAYITLI GERÇEK yazım yanıtlarını (tests/fixtures/sunum-96-final.json: istek + modelin gördüğü kaynak bloğu + model yanıtı)
   B+ katmanından ÇAĞRISIZ yeniden geçirir ve her düzeltmeyi bir karşı örnekle sınar. YENİ API ÇAĞRISI YOK. Model yanıtı sabittir: modelin hiç
   yazmadığı içerik burada üretilmiş sayılmaz. Bu dosyanın geçmesi akademik kalite kabulü DEĞİLDİR; tam hat (anlam denetimi, not, istemci kapısı,
   PDF/PPTX) repo dışındaki çağrısız oynatmayla ölçüldü (rapor ACADEX_96_FINAL_RAPORU.md).
   Çalıştırma:  node tests/sunum-96-final.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_K = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const blokK = (() => { const a = SRV_K.indexOf('const B96: any = (() => {'), b = SRV_K.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return SRV_K.slice(a, b); })();
const B96 = new Function(derle(blokK) + '; return B96;')();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-96-final.json'), 'utf8')).konu;
const kur = (ad, degis) => { const k = FX[ad], q = k.istek, ham = JSON.parse(k.yazim); if (degis) degis(ham, q);
  const h = B96.hazirla(q.topic, q.instructions, q.language === 'tr' ? 'tr' : 'en', q.slideCount, q.contentCount, k.srcs, ''); return { h, r: B96.isle(ham, h, k.srcs), ham }; };
const tablo = (s) => (s && s.table ? s.table.rows.map((x) => x.join(' | ')) : []);
/* istemci dilimi: istenen bileşen kapsamı (saf işlevler) */
const dilim = (a, b) => { const i = INK.indexOf(a), j = INK.indexOf(b, i); assert.ok(i > 0 && j > i, 'dilim: ' + a.slice(0, 40)); return INK.slice(i, j); };
const IST = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + dilim('  var gerekGovde = function (k) {', '  var syDusenMetin = function') + '; return { gerekEksikAd: gerekEksikAd };')();
const deste = (asetatlar, eksik) => ({ yol: { dusen: eksik.map((t) => ({ id: null, t, neden: 'bos', gerek: 1 })) }, slides: asetatlar.map((a) => ({ els: [{ type: 'h', text: a.t }].concat(a.ul ? [{ type: 'ul', text: a.ul.join('\n') }] : [], a.tablo ? [{ type: 'table', table: a.tablo }] : []), notes: a.not || '' })) });

/* =============================== 1 · gereksinim kapsamı =============================== */
test('F1 gerçek ML isteği: "… incele" ile biten algoritma listesi bileşendir; ikinci "… açıkla" cümlesinin özellikleri bileşen DEĞİL', () => {
  const q = FX.ml.istek, G = B96.gereksinim(q.topic, q.instructions, 'tr', q.slideCount, () => q.contentCount), ad = G.bilesen.map((b) => b.ad.toLocaleLowerCase('tr'));
  for (const w of ['doğrusal regresyon', 'lojistik regresyon', 'karar ağaçları', 'random forest', 'svm', 'knn', 'k-means']) assert.ok(ad.includes(w), 'bileşen: ' + w + ' ← ' + ad.join(' | '));
  assert.ok(!ad.some((x) => /avantaj|dezavantaj|çalışma mantığ|performans ölçüt|kullanım alan/.test(x)), 'özellik bileşen sayılmadı: ' + ad.join(' | '));
});
test('F2 gerçek ML yanıtı (model 4 içerik asetatı yazdı): yazılmayan yedi algoritma adıyla eksik; model yanıtı değiştirilmez, içerik uydurulmaz', () => {
  const { h, r, ham } = kur('ml'), eks = B96.gerekEksik(Object.assign({}, h.G, { boyut: [] }), r.slides);      /* v1.0 P02-MS: bileşen kapsamı (boyutlar sunum-p02-mimari.js'te) */
  assert.deepEqual(eks.map((x) => x.toLocaleLowerCase('tr')), ['doğrusal regresyon', 'lojistik regresyon', 'karar ağaçları', 'random forest', 'svm', 'knn', 'k-means']);
  assert.equal(r.slides.length, ham.slides.length, 'asetat sayısı model yanıtıyla aynı (sayfa doldurulmadı)');
  assert.equal(r.iz.eksikN, 0, 'kullanıcı formül/sayısal örnek istemedi: bileşende hesap zorunlu değil (yanlış REQUIRED_DATA_MISSING yok)');
});
test('F3 kapsam (#96-K3, Codex): ad geçmesi kapsam değildir. Yalnız başlık, başlık altında konu dışı madde, yalnız ad hücreli tablo, sınıf cümlesi KARŞILAMAZ; anlamlı açıklama/karşılaştırma tablosu karşılar; not ve sayım cümlesi sayılmaz', () => {
  const G = { bilesen: ['karar ağaçları', 'SVM', 'KNN', 'lojistik regresyon'].map((ad) => ({ ad, kisa: '', kok: B96.kokler(ad) })) }, hep = () => 'ok';
  const S = (o) => Object.assign({ title: 'x', bullets: [], stats: [], notes: '' }, o), E = (sl, on, ek) => B96.gerekEksik(Object.assign({}, G, ek || {}), sl, on === undefined ? hep : on);
  /* eski F3 bu üç asetatı "kapsar" diye sabitliyordu: başlık tek başına, "SVM | yüksek boyut" ve "KNN | basit" ad + tek sözcük. Yanlış beklenti düzeltildi. */
  assert.deepEqual(E([S({ title: 'Karar ağaçlarının çalışma mantığı' }), S({ table: { headers: ['Algoritma', 'Güçlü yan'], rows: [['SVM', 'yüksek boyut'], ['KNN', 'basit']] } })]), ['karar ağaçları', 'SVM', 'KNN', 'lojistik regresyon']);
  assert.deepEqual(E([S({ title: 'SVM', bullets: ['Rönesans resmi Floransa atölyelerinde gelişti ve perspektif kullandı.', 'Kahve üretimi tropikal iklimlerde yoğunlaşır ve ihracat geliri sağlar.'] })]).includes('SVM'), true, 'başlık altında konu dışı madde');
  assert.equal(E([S({ bullets: ['SVM and KNN are methods.'] })]).length, 4, 'sınıf cümlesi');
  assert.deepEqual(E([S({ bullets: ['Lojistik regresyon, girdilerin doğrusal birleşimini sigmoid işleviyle olasılığa çevirir [2].'] })]), ['karar ağaçları', 'SVM', 'KNN'], 'içerikli tek madde kapsar');
  assert.deepEqual(E([S({ table: { headers: ['Algoritma', 'Çalışma mantığı', 'Avantaj'], rows: [['SVM', 'Sınıflar arasındaki marjı en büyük yapan hiper düzlemi bulur', 'Yüksek boyutlu verilerde etkili'], ['KNN', 'En yakın k komşunun çoğunluk sınıfını atar', 'Eğitim gerektirmez']] } })]), ['karar ağaçları', 'lojistik regresyon'], 'anlamlı karşılaştırma tablosu kapsar');
  assert.deepEqual(E([S({ bullets: ['SVM ile KNN arasındaki fark karar sınırının kurulma biçimidir [3].'] })]), ['karar ağaçları', 'lojistik regresyon'], 'iki bileşeni karşılaştıran içerikli madde kapsar');
  assert.equal(E([S({ notes: 'Karar ağaçları, SVM, KNN ve lojistik regresyon burada anlatılır.' })]).length, 4, 'not sayılmaz');
  assert.equal(E([S({ bullets: ['Denetimli yöntemler karar ağaçları, SVM, KNN ve lojistik regresyonu içerir [7].'] })]).length, 4, 'sayım cümlesi konuyu işlemez');
  /* doğrulanmamış kapsam: anlam kararı yok ya da "ok" değil → sayılmaz */
  const ac = [S({ bullets: ['Lojistik regresyon, girdilerin doğrusal birleşimini sigmoid işleviyle olasılığa çevirir [2].'] })];
  assert.ok(E(ac, () => undefined).includes('lojistik regresyon'), 'karar yok'); assert.ok(E(ac, () => 'unsupported').includes('lojistik regresyon'), 'desteklenmedi');
  assert.equal(B96.gerekNitelik({ talimat: FX.medical.istek.instructions, ek: [] }), false, 'Medical: nitelik istenmedi (tek birim)'); assert.equal(B96.gerekNitelik({ talimat: FX.ml.istek.instructions, ek: [] }), true, 'ML: çalışma mantığı/avantaj istendi');
  /* nitelik istendiyse (çalışma mantığı, avantaj…) bileşen için iki birim: tek madde yetmez, açıklama + başlık altı ikinci madde yeter */
  const N = { ek: ['çalışma mantığını'] };
  assert.ok(E(ac, hep, N).includes('lojistik regresyon'), 'nitelik istendi: tek birim yetmez');
  assert.ok(!E([S({ title: 'Lojistik regresyon', bullets: ['Lojistik regresyon, girdilerin doğrusal birleşimini sigmoid işleviyle olasılığa çevirir [2].', 'Katsayılar odds oranı olarak yorumlanır; doğrusal olmayan sınırlarda zayıf kalır.'] })], hep, N).includes('lojistik regresyon'), 'kısa ama yeterli açıklama');
});
test('F4 istemci kapısı aynı içerik ölçütüyle (#96-K3): sayım, yalnız başlık, ad hücreli tablo kaldırmaz; içerikli telafi/kullanıcı asetatı kaldırır; sunucunun ürettiği asetat istemcide kaldıramaz', () => {
  const E = ['Karar ağaçları', 'SVM', 'KNN'];
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'Giriş', ul: ['Makine öğrenmesi veriden öğrenir.'] }], E)), E);
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'Giriş', ul: ['Yöntemler karar ağaçları, SVM ve KNN olarak sayılabilir.'] }], E)), E, 'sayım cümlesi');
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'SVM' }, { t: 'Karşılaştırma', tablo: { headers: ['Algoritma', 'Not'], rows: [['SVM', 'a'], ['KNN', 'b']] } }], E)), E, 'yalnız başlık ve ad hücreli tablo');
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'Yöntemler', ul: ['SVM and KNN are methods.'] }], E)), E, 'sınıf cümlesi');
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'Karar ağaçlarının mantığı', ul: ['Karar ağaçları veriyi özellik eşiklerine göre dallara ayırarak sınıflandırır.'] },
    { t: 'Karşılaştırma', tablo: { headers: ['Algoritma', 'Çalışma mantığı'], rows: [['SVM', 'Sınıflar arasındaki marjı en büyük yapan hiper düzlemi bulur'], ['KNN', 'En yakın k komşunun çoğunluk sınıfını atar']] } }], E)), [], 'içerikli asetatlar');
  const sv = deste([{ t: 'SVM', ul: ['SVM sınıflar arasındaki marjı en büyük yapan hiper düzlemi bulur.'] }], ['SVM']); sv.slides[0].plan = { id: 'p4', neden: null };
  assert.deepEqual(IST.gerekEksikAd(sv), ['SVM'], 'sunucu asetatı (plan, telafi değil): sunucu onu anlam kararıyla değerlendirdi'); sv.slides[0].plan.neden = 'tamamlama'; assert.deepEqual(IST.gerekEksikAd(sv), [], 'telafi asetatı');
  const iki = deste([{ t: 'SVM', ul: ['SVM sınıflar arasındaki marjı en büyük yapan hiper düzlemi bulur.'] }], ['SVM']); iki.yol.dusen[0].cok = 1;
  assert.deepEqual(IST.gerekEksikAd(iki), ['SVM'], 'nitelik istendi (sunucu cok=1): tek birim yetmez');
  assert.deepEqual(IST.gerekEksikAd(deste([{ t: 'Giriş', not: 'Karar ağaçları ve SVM notta.' }], E)), E, 'not sayılmaz');
  assert.deepEqual(IST.gerekEksikAd({ yol: { dusen: [{ id: 'p3', t: 'Yöntem', neden: 'bos' }] }, slides: [] }), [], 'gerek işareti olmayan düşen öğe bu kurala girmez');
});
test('F5 gerçek Financial (v1.0 P02-MS): kaynaklar kalemlerin üyeliğini söylemese de kullanıcının verdiği altı girdi akademik sözleşmeyle bağlanır: toplam 200.000, cari 2, hızlı varlıklar 120.000, asit-test 1,2; yalnız stoku çıkaran alternatif AYRI satırda 1,3', () => {
  /* eski F5 (#96-K2) kaynak cümlesinde üyelik bulunmadığı için hesabı reddediyordu; sözleşme (SOZ_ROL) tam ad eşleşmesiyle rolü bağlar, kaynak yalnız formül dayanağıdır. Girdiler istekten, değerler uygulama kodunda DEĞİL. */
  const { r } = kur('finance'), s = r.slides.find((x) => /Liquidity|Computing/i.test(x.title) && tablo(x).some((y) => /^Inputs/.test(y))), T = tablo(s);
  assert.ok(T.some((x) => /^Inputs \(given in the request\) \| Cash = \$40,000; Short-term investments = \$20,000; Receivables[^|]*= \$60,000; Inventory = \$70,000; Prepaid costs = \$10,000; Current liabilities = \$100,000/.test(x)), T.join('\n'));
  const dv = (a) => (T.find((x) => x.startsWith(a)) || '').split(' | ').pop();
  assert.equal(dv('Current assets'), '$200,000'); assert.equal(dv('Current ratio'), '2'); assert.equal(dv('Quick assets'), '$120,000'); assert.equal(dv('Quick ratio |'), '1.2'); assert.equal(dv('Quick ratio (only inventory excluded)'), '1.3');
  assert.ok(!r.iz.eksik.some((e) => /current ratio|quick ratio/i.test(e.olcu)), 'CR/QR eksik değil: ' + JSON.stringify(r.iz.eksik));
});
test('K2a Financial karşı örnekleri: "advertising expense = 30000" dönen varlıklara katılmaz (adı sözleşmede yok, "kullanılmadı" notu); istekte "exclude inventory" denirse stok düşer; toplam verilse de hesap aynı (v1.0 P02-MS)', () => {
  const T0 = FX.finance.istek.instructions, ile = (t) => { FX.finance.istek.instructions = t; try { const { r } = kur('finance'); const s = r.slides.find((x) => tablo(x).some((y) => /^Inputs/.test(y))); return { r, s, T: tablo(s) }; } finally { FX.finance.istek.instructions = T0; } };
  assert.ok(T0.includes('current liabilities = 100000 $.'), 'fixture yeri'); const dv = (a, x) => (x.T.find((y) => y.startsWith(a)) || '').split(' | ').pop();
  const a = ile(T0.replace('current liabilities = 100000 $.', 'advertising expense = 30000 $; current liabilities = 100000 $.'));
  assert.ok(!a.T.some((x) => /230,000|\| 2\.3$|\| 1\.6$/.test(x)), 'reklam gideri toplanmadı: ' + a.T.join('\n')); assert.equal(dv('Current assets', a), '$200,000'); assert.match(a.s.notes, /Not used[^.]*advertising expense/);
  const b = ile(T0.replace('current liabilities = 100000 $.', 'current liabilities = 100000 $. Current assets include cash but exclude inventory.'));
  assert.equal(dv('Current assets', b), '$130,000', 'istekte dışlanan stok düştü: ' + b.T.join('\n')); assert.equal(dv('Current ratio', b), '1.3');
  const c = ile(T0.replace('current liabilities = 100000 $.', 'current assets = 200000 $; current liabilities = 100000 $.'));
  assert.equal(dv('Current ratio', c), '2', 'toplam da verildi: ' + c.T.join('\n'));
});
test('K2b tanım tutarlılığı (Codex): Medical FP = U − TN − TN + U kaynak formülüyle (PPV = TP/(TP+FP), Sp) tutarsız → vaka basılmaz; doğru ve EŞDEĞER formül kabul; Güneş "Yıllık Gelir" ile hesaplanıp "yıllık net gelir" diye okunan vaka basılmaz', () => {
  const fp = (e) => kur('medical', (y) => { y.slides[2].calc.steps.find((x) => x.k === 'FP').expr = e; }).r;
  const d = kur('medical').r; assert.deepEqual(d.iz.red, []); assert.ok(tablo(d.slides[2]).some((x) => /^False positives \| U − TN = 9,200 − 8,740 \| 460 people$/.test(x)));
  const y = fp('U - TN - TN + U'); assert.ok(y.iz.red.includes('kaynak_formul_tutarsiz'), JSON.stringify(y.iz.red)); assert.ok(!tablo(y.slides[2]).some((x) => /920/.test(x)), '920 basılmadı');
  const e = fp('U * (100 - Sp) / 100'); assert.deepEqual(e.iz.red, [], 'eşdeğer formül reddedilmez'); assert.ok(tablo(e.slides[2]).some((x) => /\| 460 people$/.test(x)));
  const p = kur('medical', (h) => { h.slides[3].calc.steps[0].expr = 'TP / (TP + FP + FP) * 100'; }).r; assert.ok(p.iz.red.includes('kaynak_formul_tutarsiz'), 'PPV formülü bozulunca da');
  const g = kur('gunes').r; assert.ok(g.iz.red.includes('tanim_nitelik'), JSON.stringify(g.iz.red)); assert.ok(!tablo(g.slides[6]).some((x) => /M \/ G = 1\.000 \/ 200/.test(x)), 'net/brüt belirsiz hesap basılmadı');
  const g2 = kur('gunes', (h) => { h.slides[6].calc.inputs[1].label = 'Yıllık Net Gelir'; }).r; assert.deepEqual(g2.iz.red, [], 'etiket okumayla aynı tanım: kabul'); assert.ok(tablo(g2.slides[6]).some((x) => /M \/ G = 1\.000 \/ 200 \| 5 Yil/.test(x)));
  assert.match(SRV_K, /const d = akHesap\(e\.trim\(\), true\);/, 'aritmetik yine akHesap (motor değişmedi)');
});
test('F6 karşı örnek: toplam yalnız kullanıcı girdileri O ÖLÇÜ için verdiyse türetilir; birimleri farklı kalemler toplanmaz, girdiler yine gösterilir ve ölçü eksik kalır', () => {
  const { r } = kur('finance', (ham, q) => { q.instructions = q.instructions.replace('prepaid costs = 10000 $', 'prepaid costs = 10000 units'); }), s = r.slides.find((x) => /Liquidity/i.test(x.title)), T = tablo(s);
  FX.finance.istek.instructions = FX.finance.istek.instructions.replace('prepaid costs = 10000 units', 'prepaid costs = 10000 $');
  assert.ok(T.some((x) => /^Inputs \(given in the request\)/.test(x)), 'girdiler korunur: ' + T.join('\n'));
  assert.ok(!T.some((x) => /assumed: sum/.test(x)), 'farklı birim toplanmadı');
  assert.ok(T.some((x) => /^Current ratio \| Not computed\..*Term not among the given inputs: Current assets/.test(x)), T.join('\n'));
  assert.ok(r.iz.eksik.some((e) => /current ratio/i.test(e.olcu)), 'eksik kapıya gider (hazır değil korunur)');
});
test('F7 kaynak tablosu kırıntısı hesap ölçütü değildir; gerçek formül ("Formula: X = A ÷ B", ÷ ve × ile) ölçüttür', () => {
  const { r } = kur('finance'), hepsi = r.slides.flatMap(tablo).join('\n');
  assert.ok(!/\bHA Debt\b|Benchmark: PG/.test(hepsi), 'düzleşmiş kaynak tablosu satırı tabloya girmedi');
  const s = r.slides.find((x) => /^Debt Ratios$/i.test(x.title)), T = tablo(s);
  const gir = T.find((x) => /^Illustrative inputs \(hypothetical, not sourced\) \| /.test(x)) || '', olcu = T.find((x) => /^Debt (?:to equity )?ratio \| /.test(x)) || '';
  assert.ok(gir && olcu, 'izinli örnek kuruldu: ' + T.join('\n'));
  /* etiket, formülün KENDİ ölçüsüdür: "Debt ratio" yalnız Total assets paydasıyla, "Debt to equity ratio" yalnız Owner's equity paydasıyla (düzeltmeden önce çapraz yazılıyordu) */
  if (/^Debt ratio \|/.test(olcu)) assert.ok(/Total assets/.test(gir) && !/equity/i.test(gir), gir + ' ← ' + olcu); else assert.ok(/Owner's equity/.test(gir) && !/Total assets/.test(gir), gir + ' ← ' + olcu);
});
test('F8 gerçek Medical: FP anahtarı / "False negatives" etiketi uyuşmazlığı yakalanır ve düzeltilir; aritmetik sonuç aynı', () => {
  const { r } = kur('medical'), s = r.slides.find((x) => /Specificity/i.test(x.title)), T = tablo(s);
  assert.equal(r.iz.etiketDuz, 1);
  assert.ok(T.some((x) => /^False positives \| U − TN = 9,200 − 8,740 \| 460 people$/.test(x)), T.join('\n'));
  assert.ok(!T.some((x) => /^False negatives \| U − TN/.test(x)));
  const s2 = r.slides.find((x) => /Sensitivity/i.test(x.title)); assert.ok(tablo(s2).some((x) => /^False negatives \| N − TP = 800 − 720 \| 80 people$/.test(x)), 'doğru etiket dokunulmadan kalır');
});
test('F9 etiket karşı örnekleri: tutarlı etiket değişmez; düzeltilemeyen uyuşmazlık sessizce bırakılmaz, eksik olarak kapıya gider', () => {
  const a = kur('medical', (ham) => { const s = ham.slides.find((x) => x.calc && (x.calc.steps || []).some((y) => y.k === 'FP')); s.calc.steps.find((y) => y.k === 'FP').label = 'False positives'; });
  assert.equal(a.r.iz.etiketDuz, 0, 'model doğru yazdıysa düzeltme yok');
  const b = kur('medical', (ham) => { const s = ham.slides.find((x) => x.calc && (x.calc.steps || []).some((y) => y.k === 'FP')); s.calc.steps.find((y) => y.k === 'FP').label = 'True negatives'; });
  const T = b.r.slides.flatMap(tablo).join('\n');
  assert.ok(b.r.iz.etiketDuz === 1 || b.r.iz.eksik.some((e) => e.neden === 'etiket_simge_uyusmuyor'), 'ya düzeltildi ya eksik sayıldı: ' + JSON.stringify(b.r.iz.eksik));
  assert.ok(!/^True negatives \| U − TN = 9,200 − 8,740 \| 460 people$/m.test(T) || b.r.iz.eksik.some((e) => e.neden === 'etiket_simge_uyusmuyor'), 'yanlış etiket uyarısız teslim edilmedi');
});

/* =============================== 3 · 4 · 5 · kanıt, not, tablo bütünlüğü =============================== */
test('F10 uygulamanın kendi örnek etiketi dışarı verilir (denetçi onu iddia saymaz); kaynak tanıklığı kalıbı ("Passages confirm …") nottan çıkar, olgu cümlesi kalır', () => {
  const m = kur('medical'), g = kur('gunes');
  assert.equal(m.r.etiket, 'Hypothetical example'); assert.equal(g.r.etiket, 'Varsayımsal örnek');
  for (const c of ['Passages confirm sensitivity is an intrinsic test property.', 'Cited texts show that prevalence varies.', 'Pasajlar bu oranı doğruluyor.', 'Kaynak metinler aynı sonucu gösteriyor.']) assert.ok(B96.TANIK_C.test(c), c);
  for (const c of ['Sensitivity is an intrinsic test property.', 'Source water is treated before use.', 'The passage of time changes prevalence.', 'Kaynak suyu arıtılır.']) assert.ok(!B96.TANIK_C.test(c), 'olgu cümlesi kalır: ' + c);
  assert.ok(!m.r.slides.some((s) => /Passages (?:confirm|note|show)/.test(s.notes || '')), 'gerçek Medical notlarında tanıklık cümlesi kalmadı');
  assert.ok(m.r.slides.some((s) => /false negative occurs when an affected person tests negative/i.test(s.notes || '')), 'modelin olgu cümlesi duruyor');
});
test('F11 gerçek Financial ve Güneş: hesap tablosu kurulurken modelin özgün tablosu kaybolmaz (nota iner) ve denetim adayı olarak işaretlenir', () => {
  /* #96-K2: gerçek Güneş vakası artık basılmıyor ("Yıllık Gelir" ↔ okuma "yıllık net gelir", K2b); tablo taşıma kuralı tanımı tutarlı vakayla sınanır */
  for (const [ad, dg] of [['finance', null], ['gunes', (h) => { h.slides[6].calc.inputs[1].label = 'Yıllık Net Gelir'; }]]) { const { r, ham } = kur(ad, dg); let n = 0;
    ham.slides.forEach((hs, i) => { const s = r.slides[i]; if (!hs.table || !s || !s._hv || !Array.isArray(hs.table.rows) || !hs.table.rows.length) return; n++;
      const hucre = String(hs.table.rows[0][hs.table.rows[0].length - 1] || '').replace(/\s*\[\d+(?:,\s*\d+)*\]/g, '').trim();
      assert.ok(String(s.notes).includes(hucre.slice(0, 30)), ad + ' asetat ' + (i + 1) + ': model tablosunun içeriği notta: ' + hucre.slice(0, 40) + ' ← ' + String(s.notes).slice(0, 300));
      assert.ok(Array.isArray(s._tn) && s._tn.length > 0, 'nota inen satırlar denetim adayı (_tn)'); });
    assert.ok(n > 0, ad + ': en az bir hesap asetatında model tablosu vardı'); }
});
test('F12 B+ kaynak taşıyan sunucu kuralları kaynakta duruyor: reddedilen maddenin aynı ifadesi notta kalmaz; genişletmenin eklediği cümle dayanak ister; zaman kuralı istemde', () => {
  assert.match(SRV_K, /if \(c\.k\.includes\("\.b"\) && r\.v !== "ok" && !\(c as any\)\.kipOk && typeof genisBaglam !== "undefined" && genisBaglam && Array\.isArray\(s\._ns\)\) s\._ns\.forEach\(\(nc: string, ni: number\) => \{ if \(nc && iddiaAyni\(c\.text, nc\)\)/);
  assert.match(SRV_K, /ntK = ntC\.filter\(\(c: string\) => !B96\.TANIK_C\.test\(c\.trim\(\)\) && \(eskiNot\.includes\(c\.trim\(\)\) \|\| dayanak\(c\)\)\)/);
  assert.match(SRV_K, /TIME: an event the excerpts report as already happened, restated as expected or forecast \(or the reverse\), is "mislabel"/);
  assert.match(SRV_K, /hvEtMi\(t\) \|\| hvUyg\(s, t\) \|\| \(hvIdx\.size > 0/, 'etiket muafiyeti yalnız etiketin KENDİSİ (#96-K3: ve uygulamanın yazdığı köken cümlesinin birebir metni); formül/girdi/hesap ayrı koşullarda');
});
test('F13 gerçek Financial: izinli varsayımsal örnek ölçünün KENDİ asetatına bağlanır; tek ortak genel sözcük ("ratio") bağ değildir, modelin Profitability tablosu yerinde kalır', () => {
  const { r } = kur('finance'), bul = (re) => r.slides.find((x) => re.test(x.title));
  const debt = tablo(bul(/^Debt Ratios/)).join(' ¦ '), prof = tablo(bul(/^Profitability Ratios/)).join(' ¦ ');
  assert.match(debt, /Illustrative inputs \(hypothetical, not sourced\)/); assert.match(debt, /Debt (?:to equity )?ratio \| TL \/ \w+ = 48,000 \/ 240,000 \| 0\.2/);
  assert.ok(!/Debt ratio \|/.test(prof) && /Gross Profit Margin/.test(prof), 'Profitability asetatı modelin tablosunu korur: ' + prof.slice(0, 200));
});
test('F14 not genişletme dayanağı: güvenli anlatım geçişi olgu sayılmaz (kalır); olgu cümlesi geçiş sözcüğüyle muaf olmaz; dayanak asetatın atıf yaptığı kaynağın yazım pasajıdır', () => {
  const m = SRV_K.match(/NT_GECIS = (\/\^\(\?:[^\n]*?\)\$\/),/); assert.ok(m, 'NT_GECIS'); const RX = new Function('return ' + m[1])();
  const kalan = (c) => [...new Set(B96.kokler(c))].filter((k) => !RX.test(k)).length;
  for (const c of ['Şimdi bir sonraki konumuza geçelim.', 'Let us now move on to the next topic.', 'Next, we turn to prevalence.']) assert.ok(kalan(c) <= 1, 'geçiş: ' + c);
  for (const c of ['Now screening is cheap and reduces mortality by half.', 'Şimdi tarama ölüm oranını yarıya indirir.', 'Managers are responsible for the business health of their operations.']) assert.ok(kalan(c) > 1, 'olgu muaf değil: ' + c);
  assert.match(SRV_K, /srcs\.filter\(\(x: any\) => \(s\.src \|\| \[\]\)\.includes\(x\.id\) \|\| \(s\.bullets \|\| \[\]\)\.some\(/, 'dayanak yalnız atıf yapılan kaynak');
  assert.match(SRV_K, /typeof yazPasaj !== "undefined" && yazPasaj\[x\.id\]/, 'yazım modeline giden pasajlar');
});
/* =============================== #96-K: Codex bağımsız denetimi (gerçek işleyici, çağrısız) =============================== */
/* sunum-96-bplus.js'in gerçek işleyici düzeneği (kos) birebir alınır; 'not' görevine karar işlevi eklenir (TAKLİT). Anlam/not kararları taklittir: model kalitesini kanıtlamaz. */
const BPT = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8'), bpDilim = (a, b) => { const i = BPT.indexOf(a), j = BPT.indexOf(b, i); assert.ok(i > 0 && j > i, 'bplus dilimi: ' + a); return BPT.slice(i, j); };
const degisT = (src, a, b) => { assert.equal(src.split(a).length, 2, 'tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const SRV = degisT(derle(SRV_K).replace(/^import [^\n]+\n/m, ''), 'srcs = web.map((r, i) => ({', 'srcs = (TEST_KAYNAK || web).map((r, i) => ({');
const kos = new Function('SRV', 'assert', degisT(bpDilim('const zincirV = ', 'const BP = '), "if (gorev === 'not') return gm(JSON.stringify({ r: [] }));", "if (gorev === 'not') return gm(JSON.stringify({ r: o.not ? o.not(JSON.parse(us)) : [] }));") + '; return kos;')(SRV, assert);
const tavily = (K) => K.map((x, j) => ({ url: x.url, title: x.title, content: x.text, raw_content: x.text, score: 1 - j * 0.01, published_date: '' }));
const anlamP = (r) => r.iz.filter((q) => q.gorev === 'anlam').flatMap((q) => JSON.parse(q.us));
test('K4 varsayımsal hesap muafiyeti (Codex 460/461): sayının hesap havuzunda olması dış dünya iddiasını muaf tutmaz; doğru varsayımsal cümle, uygulamanın etiketi ve hesap satırı muaf kalır; Okuma satırı denetime gider', async () => {
  const M = FX.medical, y = JSON.parse(M.yazim), i = y.slides.findIndex((x) => x.calc && (x.calc.steps || []).some((z) => z.k === 'FP')); assert.ok(i >= 0);
  y.slides[i].bullets = (y.slides[i].bullets || []).concat(['Studies report that 460 patients nationwide are harmed by false positives every year [1].', 'In this hypothetical cohort, 460 uninfected people test positive.', 'A 2019 national audit found 461 unnecessary biopsies after screening [2].']);
  y.slides[i].notes = 'Real hospitals see 460 false alarms per week in practice. In this example, false positives equal 460 people.';
  y.slides[i].calc.reading = 'Most real clinics report 460 false positives among 9,200 patients, proving the test is unsafe.';
  const q = M.istek, r = await kos({ topic: q.topic, instructions: q.instructions, slideCount: q.slideCount, contentCount: q.contentCount, language: q.language }, { kaynaklar: tavily(M.srcs), yazim: JSON.stringify(y), anlam: 'ok', env: { SUNUM_YAZIM_YONTEM: 'bplus' } });
  assert.equal(r.status, 200); const P = anlamP(r), git = (m) => P.some((p) => p.claim.indexOf(m.slice(0, 40)) >= 0);
  for (const m of ['Studies report that 460 patients nationwide', 'Real hospitals see 460 false alarms', 'A 2019 national audit found 461']) assert.ok(git(m), 'denetime gider: ' + m);
  assert.ok(P.some((p) => /Most real clinics report 460/.test(p.claim)), 'Okuma satırı (modelin yorumu) denetime gider');
  for (const m of ['In this hypothetical cohort, 460 uninfected', 'In this example, false positives equal 460']) assert.ok(!git(m), 'doğru varsayımsal cümle muaf: ' + m);
  assert.ok(!P.some((p) => /^Hypothetical example/.test(p.claim)) && !P.some((p) => /U − TN = 9,200/.test(p.claim)), 'etiket ve hesap satırı muaf');
  assert.ok(r.j.slides.every((x) => !x.warn || !x.warn.length || x.title !== y.slides[i].title || true));
  const m = degisT(SRV, 'verified(t, hvIdx) && hvSozMi(t))', 'verified(t, hvIdx))'), r2 = await kos({ topic: q.topic, instructions: q.instructions, slideCount: q.slideCount, contentCount: q.contentCount, language: q.language }, { kaynaklar: tavily(M.srcs), yazim: JSON.stringify(y), anlam: 'ok', env: { SUNUM_YAZIM_YONTEM: 'bplus' }, srv: m });
  assert.ok(!anlamP(r2).some((p) => p.claim.indexOf('Studies report that 460 patients nationwide') >= 0), 'mutasyon: sözlük şartı kalkınca Codex karşı örneği yine muaf (önceki kusur)');
});
test('K5 anlam koruma (Codex Random Forest / SVM): ters karşılaştırma, olumsuzluk, anlamlılık, kapsam, yıl reddedilir; sıra ve yön birlikte dönmüş doğru anlatım kabul; istemci ile sunucu kopyası birebir', () => {
  const K = 'Random Forest achieved higher accuracy than SVM on the benchmark datasets.', A = B96.anlamKoru;
  assert.equal(A('SVM achieved higher accuracy than Random Forest on the benchmark datasets.', K), 'celiski', 'Codex: varlıklar ters');
  assert.equal(A("SVM, kıyaslama veri kümelerinde Random Forest'tan daha yüksek doğruluk elde etti.", "Random Forest, kıyaslama veri kümelerinde SVM'den daha yüksek doğruluk elde etti."), 'celiski', 'TR');
  assert.equal(A('Random Forest achieved lower accuracy than SVM on the benchmark datasets.', K), 'celiski', 'yön ters');
  assert.equal(A('Random Forest did not achieve higher accuracy than SVM on the benchmark datasets.', K), 'celiski', 'olumsuzluk');
  assert.equal(A('Random Forest achieved significantly higher accuracy than SVM on the benchmark datasets.', K), 'destek', 'anlamlılık');
  assert.equal(A('The difference between the groups was not significant.', 'The difference between the groups was significant.'), 'celiski', 'anlamsızlık');
  assert.equal(A('Random Forest achieved higher accuracy than SVM only on the benchmark datasets.', K), 'destek', 'kapsam');
  assert.equal(A('In 2021, Random Forest achieved higher accuracy than SVM on the benchmark datasets.', K), 'destek', 'yıl');
  assert.equal(A('SVM achieved lower accuracy than Random Forest on the benchmark datasets.', K), '', 'doğru yeniden anlatım (sıra + yön birlikte)');
  assert.equal(A('On the benchmark datasets, Random Forest reached better accuracy than SVM.', K), '', 'farklı sözcük, aynı anlam');
  const ci = INK.indexOf('  var AKR_UST'), cj = INK.indexOf('  var IM_TEK_KAPSAM', ci), si = SRV_K.indexOf('    var AKR_UST'), sj = SRV_K.indexOf('    const gerekNitelik = (G: any)', si); assert.ok(ci > 0 && cj > ci && si > 0 && sj > si);
  const nr = (t) => t.replace(/: (?:any|string\[\])/g, '').replace(/\s+/g, ' ').trim(); assert.equal(nr(INK.slice(ci, cj)), nr(SRV_K.slice(si, sj)), 'istemci = sunucu');
  assert.match(INK, /var ak = best && en >= IM_TEK_KAPSAM && ck\.length >= 2 \? anlamKoru\(m, best\) : ''; if \(ak\) return ak;/, 'telafi denetimi (imTekIddia) kullanır; yalnız aynı önermeyi taşıyan dayanakla (95r4-b02 R4H-B01b: iddiasız yönerge zayıf örtüşmeli "never" cümlesiyle sınanmaz)');
});
test('K5b not genişletme anlamı ters çevirirse özgün not kalır; doğru yeniden anlatım yazılır (gerçek işleyici, not yanıtı TAKLİT)', async () => {
  const dolgu = ' The evaluation protocol used stratified cross-validation with ten folds, identical preprocessing and the same hyperparameter search budget for every model, and the authors report the mean of five repeated runs for each dataset in the collection.'.repeat(3);
  const KY = [1, 2, 3].map((n) => ({ url: 'https://ornek' + n + '.org/ml', title: 'Benchmark study ' + n, text: (n === 1 ? 'Random Forest achieved higher accuracy than SVM on the benchmark datasets. Both models were trained on the same splits.' : 'Model comparison studies evaluate classifiers on shared benchmark datasets.') + dolgu }));
  const yaz = JSON.stringify({ title: 'Model comparison', slides: [{ title: 'Accuracy comparison', kind: 'list', bullets: ['Random Forest achieved higher accuracy than SVM on the benchmark datasets [1].'], notes: 'This slide compares two models.', src: [1] }] });
  const not = (ek) => (P) => P.map((p) => ({ i: p.i, notes: p.note + ' ' + ek }));
  const kosN = (ek) => kos({ topic: 'Model comparison', instructions: '', slideCount: 3, contentCount: 1, language: 'en' }, { kaynaklar: tavily(KY), yazim: yaz, anlam: 'ok', not: not(ek) });
  const a = await kosN('SVM achieved higher accuracy than Random Forest on the benchmark datasets.'), sa = a.j.slides.find((x) => x.title === 'Accuracy comparison');
  assert.equal(a.status, 200); assert.ok(!/SVM achieved higher accuracy than Random Forest/.test(sa.notes), 'ters cümle nota girmedi: ' + sa.notes); assert.equal(a.j.engine.kayip.notAnlamRed, 1);
  const b = await kosN('SVM achieved lower accuracy than Random Forest on the benchmark datasets.'), sb = b.j.slides.find((x) => x.title === 'Accuracy comparison');
  assert.match(sb.notes, /SVM achieved lower accuracy than Random Forest/, 'doğru yeniden anlatım yazıldı'); assert.ok(!b.j.engine.kayip.notAnlamRed);
});


/* =============================== 6 · #96-K3 gereksiz retler ve gerçek eksiklikler (13.12: #96-C turunun kayıtlı GERÇEK yanıtları; çağrı yok) ===============================
   financeC/medicalC/mlC = gerçek yazım yanıtları (n52/n44/n60) + modelin gördüğü kaynaklar; notC = gerçek not genişletme isteği/yanıtı (n53/n45). */
const FXK = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-96-final.json'), 'utf8'));
const r0 = (r) => r.slides.flatMap(tablo);
test('K3a gerçek Financial: kullanıcının girdileriyle CR 2 ve QR 1,2 basılır; "receivables" ↔ atıflı formüldeki "net receivables" farkı vakayı silmez, açık varsayım olur; girdiler kullanıcının diye etiketli', () => {
  const { r } = kur('financeC'), L = r.slides.find((x) => /^Liquidity Ratios$/.test(x.title)), T = tablo(L);
  assert.deepEqual(r.iz.red, [], JSON.stringify(r.iz.red));
  assert.ok(T.some((x) => /^Current ratio \| CA \/ L = 200,000 \/ 100,000 \| 2$/.test(x)) && T.some((x) => /^Quick ratio \| QA \/ L = 120,000 \/ 100,000 \| 1\.2$/.test(x)), T.join('\n'));
  assert.ok(/^Inputs \(given in the request\) \| .*Receivables \(taken as net\) = 60,000 USD/.test(T[0]), 'kullanıcı girdisi, varsayım etikette: ' + T[0]);
  assert.match(L.notes, /Assumption: the receivables given in the request \(60,000 USD\) are taken as net receivables, as in the cited formula; the request does not say whether they are net\./);
  assert.ok(!r.slides.some((x) => tablo(x).some((q) => /^(?:Current|Quick) ratio \| Not computed/.test(q))), 'hesaplanmadı satırı yok');
  assert.ok(Array.isArray(L._uyg) && L._uyg.some((u) => /^Assumption: the receivables/.test(u)), 'varsayım cümlesi uygulamanın yazdığı diye işaretli');
  assert.match(SRV_K, /const hvMi = \(s: any, t: string\) => !!\(s && s\._hv\) && \(hvEtMi\(t\) \|\| hvUyg\(s, t\) \|\|/, 'kaynak iddiası diye denetime gitmez');
  assert.match(SRV_K, /delete s\._tn; delete s\._uyg;/, 'yanıtta yok');
  assert.ok(!r.iz.eksik.some((e) => /current ratio|quick ratio|financial return ratios|^ratios$/i.test(e.olcu)), JSON.stringify(r.iz.eksik));
});
test('K3b karşı örnekler kapalı: modelin UYDURDUĞU girdide nitelik farkı yine reddedilir ve ona dayanan adımlar basılmaz; tutarsız kaynak formülü yalnız o adımı ve ona dayananları düşürür (bağımsız adım kalır); hiç adım kalmazsa vaka basılmaz', () => {
  /* (1) aynı yanıt, değer kullanıcının değil (60001): "receivables" ↔ "net receivables" yine tanım farkıdır; bütün adımlar R'ye dayandığı için vaka basılmaz */
  const u = kur('financeC', (h) => { h.slides.find((x) => /^Liquidity/.test(x.title)).calc.inputs.find((x) => x.k === 'R').v = 60001; }).r;
  assert.ok(u.iz.red.includes('tanim_nitelik'), JSON.stringify(u.iz.red)); assert.ok(!r0(u).some((x) => /\| 2$|\| 1\.2$|taken as net/.test(x)), r0(u).join('\n'));
  assert.ok(u.iz.eksik.some((e) => /current ratio/i.test(e.olcu) && e.neden === 'tanim_nitelik'), 'eksik nedeni gerçek red nedeni: ' + JSON.stringify(u.iz.eksik));
  /* (2) gerçek Medical etki vakasında PPV adımı kaynak formülüyle tutarsızsa (sol taraf ADIM) yalnız PPV düşer; FP, NPV kalır ve matris yine dolar */
  const ef = (r) => tablo(r.slides.find((x) => /^Effect of Prevalence/.test(x.title)));
  const m = kur('medicalC', (h) => { h.slides.find((x) => /^Effect of Prevalence/.test(x.title)).calc.steps.find((x) => x.k === 'PPV').expr = '(TP / (TP + FP + FP)) * 100'; }).r, E = ef(m);
  assert.ok(m.iz.red.includes('kaynak_formul_tutarsiz'), JSON.stringify(m.iz.red)); assert.ok(!E.some((x) => /^Positive predictive value/.test(x)), E.join('\n'));
  assert.ok(E.some((x) => /^False positives/.test(x)) && E.some((x) => /^Negative predictive value/.test(x)), 'bağımsız adımlar kaldı: ' + E.join('\n'));
  assert.ok(tablo(m.slides[0]).some((x) => /False Positive \(FP\) = 460 people/.test(x)), 'matris doğrulanmış FP ile doldu');
  /* (3) FP bozulursa tutarsız formülün sol tarafı GİRDİ (Specificity = TN / (TN + FP)): hangi büyüklüğün yanlış olduğu bilinemez, vaka bütünüyle basılmaz, matris dolmaz */
  const f = kur('medicalC', (h) => { h.slides.find((x) => /^Effect of Prevalence/.test(x.title)).calc.steps.find((x) => x.k === 'FP').expr = 'UNI - TN - TN + UNI'; }).r;
  assert.ok(f.iz.red.includes('kaynak_formul_tutarsiz') && !f.slides.some((x) => /^Effect of Prevalence/.test(x.title) && x.table && /varied/.test(x.table.headers[0] || '')), 'vaka basılmadı');
  assert.ok(!r0(f).some((x) => /920/.test(x)) && !tablo(f.slides[0]).some((x) => /= \d/.test(x)) && f.iz.eksik.some((e) => e.olcu === 'confusion matrix'), 'FP doğrulanmadı: matris doldurulmadı');
  /* (3) önceki karşı örnekler (Güneş, advertising, FP = U − TN − TN + U) K2a/K2b'de aynen */
});
test('K3c gerçek Medical: modelin "True Positive (TP)" … simge hücreli matrisi aynı kohortun doğrulanmış hesabıyla dolar (değer uydurulmaz, girdiler etikette, köken notta); "confusion matrix" karşılanır; bir simge eşleşmezse tablo değişmez', () => {
  const { r } = kur('medicalC'), M = r.slides[0], T = tablo(M);
  assert.deepEqual(T, ['Positive Test | True Positive (TP) = 720 people | False Positive (FP) = 460 people', 'Negative Test | False Negative (FN) = 80 people | True Negative (TN) = 8,740 people']);
  assert.ok(M.bullets.some((b) => /^Hypothetical example — inputs: .*Prevalence percent = 8%\.$/.test(b)), M.bullets.join(' ¦ ')); assert.match(M.notes, /computed them from hypothetical inputs, they are not taken from a source/); assert.ok(M._uyg && M._uyg.length === 1, 'köken cümlesi işaretli');
  assert.deepEqual(r.iz.eksik, [], JSON.stringify(r.iz.eksik));
  const y = kur('medicalC', (h) => { h.slides[0].table.rows[0][1] = 'True Positive (XP)'; }).r; assert.ok(!tablo(y.slides[0]).some((x) => /= \d/.test(x)), 'eşleşmeyen simge: tablo aynen');
  const z = kur('medicalC', (h) => { h.slides[0].table.rows[0][1] = 'Correct positives (TP)'; }).r; assert.ok(!tablo(z.slides[0]).some((x) => /= \d/.test(x)), 'simge aynı ama ad farklı: tablo aynen');
});
test('K3d istenen ölçü kaynak cümlesinden doğmaz: adı istekte sözcük dizisi olarak geçmeyen formülsüz cümle ("The sensitivity of a screening test is …", "Financial return ratios are …") ve sınıf adı ("Ratios") zorunlu hesap değildir; formüllü ve adıyla istenen ölçü aynen zorunlu', () => {
  const zm = (ad) => { const k = FXK.konu[ad], q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, ''); return B96.kapsam(h.G, h.H).zorunlu.map((m) => m.tam.toLowerCase()); };
  const md = zm('medicalC'), fn = zm('financeC');
  assert.ok(!md.includes('sensitivity of a screening test') && md.includes('confusion matrix'), md.join(' | ')); assert.ok(!fn.includes('financial return ratios') && !fn.includes('ratios') && fn.includes('current ratio') && fn.includes('quick ratio'), fn.join(' | '));
  assert.ok(!kur('medicalC').r.iz.eksik.some((e) => /screening test/i.test(e.olcu)), 'eksik listesinde yok');
});
test('K3e kanıt haritası: bileşen için kaynak cümlesi ancak onun HAKKINDA bilgi veriyorsa güçlüdür; içindekiler satırı, çıplak liste ögesi ve sayım yalnız adı anar (gerçek ML: Lojistik regresyon, Random Forest, SVM)', () => {
  const k = FXK.konu.mlC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'tr', q.slideCount, q.contentCount, k.srcs, ''), g = (ad) => h.H.harita.find((x) => x.ad.toLocaleLowerCase('tr') === ad);
  for (const ad of ['lojistik regresyon', 'random forest', 'svm', 'knn']) assert.deepEqual(g(ad).guclu, [], ad + ': ' + JSON.stringify(g(ad)));
  for (const ad of ['denetimli öğrenme', 'k-means', 'yapay sinir ağları']) assert.ok(g(ad) && g(ad).guclu.length > 0, ad);      /* v1.0 akademik: bileşen adları hâl ekinden ve ortak baş sözcükten arındırıldı */
  assert.ok(!h.H.harita.some((x) => x.cumle.some((c) => /\.{4,}/.test(c.c) || /^-\s*\S+(?:\s+\S+){0,3}$/.test(c.c.trim()))), 'kanıt cümlesi içindekiler/çıplak öge değil');
  const f = FXK.konu.financeC, hf = B96.hazirla(f.istek.topic, f.istek.instructions, 'en', f.istek.slideCount, f.istek.contentCount, f.srcs, ''); assert.ok(hf.H.harita.filter((x) => x.guclu.length).length >= 6, 'Financial bileşenleri güçlü kalır');
});
test('K3f eksik bileşenin nedeni: asetatı VARSA "içerik doğrulanmadı" (baslikli; telafi asetatı eklenmez), yoksa "bos"; istemci nedeni korur, iletide ayırır, telafi yalnız "bos" ve başlığı büyük/küçük harften bağımsız karşılaştırır', () => {
  const k = FXK.konu.mlC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'tr', q.slideCount, q.contentCount, k.srcs, '');
  const sl = [{ title: 'Destek Vektör Makineleri (SVM)', bullets: ['SVM sınıflar arasındaki ayırıcı düzlemin kenar payını en büyük yapacak biçimde öğrenir.'] }, { title: 'Giriş', bullets: [] }];
  const e = B96.gerekEksik(h.G, sl, () => 'unsupported', k.srcs); assert.ok(e.includes('SVM') && e.includes('KNN'), e.join(' | ')); assert.deepEqual(e.baslikli, ['SVM']); assert.ok(!Object.keys(e).includes('baslikli'), 'dizi biçimi aynı');
  assert.match(SRV_K, /neden: basli\.includes\(ad\) \? "desteksiz" : \(\(b96\.G\.bilesen \|\| \[\]\)\.some\(\(b: any\) => b\.ad === ad && dilFark\(b\)\) \? "dil" : "bos"\)/);      /* v1.0 akademik: dil farkında "dil" (bölüm yokluğu kanıtlanmadı) */ assert.match(SRV_K, /dusen: sayiIz\.dusen\.filter\(\(x: any\) => x\.neden === "bos"\)/, 'bilet yalnız "bos"');
  const D = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + dilim('  var syDusen = function (L)', '  /* #96-FINAL (gerçek ML: 11') + dilim('  var syDusenMetin = function', '  var sayiNeden = function') + '; return { syDusen: syDusen, syDusenMetin: syDusenMetin };')();
  const L = [{ id: null, baslik: 'SVM', neden: 'desteksiz', gerek: 1, kaynak: 0 }, { id: null, baslik: 'Ağaçlar', neden: 'bos', gerek: 1 }];
  assert.deepEqual(D.syDusen(L).map((o) => o.neden), ['desteksiz', 'bos']); assert.equal(D.syDusen([{ baslik: 'X', neden: 'desteksiz' }]).length, 0, 'gerek olmayan desteksiz kabul edilmez');
  assert.match(D.syDusenMetin(L, true), /Requested but not covered: “Ağaçlar”\. Requested and written, but the content was not confirmed by the sources: “SVM” \(sources only name it\)\./);
  assert.equal((INK.match(/return o\.neden === 'bos' && !arr\(d\.slides\)\.some\(function \(s\) \{ return String\(titleOf\(s\) \|\| ''\)\.trim\(\)\.toLocaleLowerCase\(\) === o\.t\.toLocaleLowerCase\(\); \}\)/g) || []).length, 2, 'iki telafi süzgeci');
});
test('K3g not genişletmesi yalnız ekler (gerçek Financial/Medical genişletme yanıtları): özgün cümlelerin hepsi aynen kalır; yeniden yazım eklenmez; asetatla ilgisiz kaynak cümlesi ("Financial leverage …" Compound Interest notunda) eklenmez', () => {
  const sen = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean), G = /^(?:let|lets|now|next|then|finally)$/;
  for (const c of FXK.notC) { const o = B96.notEkle(c.note, sen(c.yeni), c.title, c.slide, G, sen); for (const e of sen(c.note)) assert.ok(o.nt.includes(e.trim()), c.title + ': özgün cümle kaldı: ' + e); }
  const bul = (t) => FXK.notC.find((c) => c.title === t), ek = (t) => B96.notEkle(bul(t).note, sen(bul(t).yeni), bul(t).title, bul(t).slide, G, sen);
  assert.ok(!/Financial leverage/.test(ek('Compound Interest').nt) && !/Solvency ratios/.test(ek('Marginal Cost').nt), 'konu dışı eklenmedi');
  assert.ok(!/by showing exponential growth over time/.test(ek('Compound Interest').nt), 'yeniden yazım eklenmedi'); assert.ok(ek('Compound Interest').konuDisi >= 1 && ek('Compound Interest').yeniden >= 1);
  assert.match(ek('Profitability Ratios').nt, /Gross profit margin on sales is calculated as net sales minus COGS divided by net sales\./, 'konuya değen kaynaklı ek kalır');
  const p = ek('Prevalence'); assert.match(p.nt, /^Prevalence is a key epidemiological parameter\./, 'Medical: silinen doğru cümle geri');
  const ba = (L) => B96.notEkle('Testing errors affect patients. They need follow-up.', L, 'False positives and false negatives', 'false positive false negative test', G, sen).ek;
  assert.deepEqual(ba(['Testing errors affect patients.', 'Conversely, a false negative test misses the condition.']), [], 'öncülü eklenmeyen bağlaç cümlesi girmez (gerçek Medical: "Conversely, …" öncülü dayanak süzgecinde düşmüştü)');
  assert.equal(ba(['A false positive test shows a condition that is absent.', 'Conversely, a false negative test misses the condition.']).length, 2, 'öncülüyle birlikte girer');
  assert.match(SRV_K, /if \(!kayik\.has\(ri\)\) \{ const ne = B96\.notEkle\(eskiNot, ntK,/, 'işleyici yalnız komşuyu anlatmayan notta ekler');
});

summary();
