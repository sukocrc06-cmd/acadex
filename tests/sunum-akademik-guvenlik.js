/* ==========================================================================
   ACADEX — v1.0 AKADEMİK GÜVENLİK SON KONTROLÜ (tests/sunum-akademik-guvenlik.js)

   P0-1  Türetim güvenliği: sayısal tutarlılık akademik doğruluk değildir. Birim/rol cebiri, halka bütünlüğü, türetilmiş sayının yetkisi, zincir dışı iddia.
   P0-2  Fiziksel bileşen varlığı ≠ akademik yeterlilik: planlı asetatta anılan bileşen "bölüm yok" (SECTION_DROPPED) sayılmaz; yeterlilik onarım/doğrulamayla ayrı kalır.
   Ek    Arama planı isteminde alias açıklamasındaki ${LQ} gerçek hedef dile dönüşür.

   Çalıştırma:  node tests/sunum-akademik-guvenlik.js
   Önce/sonra:  ESKI_SRV=<eski index.ts> ESKI_INK=<eski acadex-ink.js> node tests/sunum-akademik-guvenlik.js     (yeni davranış testleri eski kodda DÜŞER: kanıt)
                GUV_TABLO=1 → vaka tablosu (JSON) yazdırır
   ========================================================================== */
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const oku = (rel, env) => (process.env[env] ? fs.readFileSync(process.env[env], 'utf8').replace(/\r\n/g, '\n') : readSource(rel));
const SRV = oku('supabase/functions/sunum-research/index.ts', 'ESKI_SRV'), INK = oku('js/acadex-ink.js', 'ESKI_INK');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const al = (a, b) => { const i = SRV.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 40)); const j = SRV.indexOf(b, i); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 40)); return SRV.slice(i, j); };
const B96 = (() => { const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a); return new Function(derle(SRV.slice(a, b)) + '; return B96;')(); })();
const TZ = (() => { const src = al('const SAYI_RE', '/* Aynı ajans haberinin'), B = al('const B96: any = (() => {', '/* #96 son */') + '\n';
  const ek = /const turevKarar\b/.test(src) ? ', turevBirimler, turevKalan, turevKarar' : '';
  return new Function(derle(B + src + `\n;return { turevZincir, turevAnahtar, buildNumIndex, verified${ek} };`))(); })();
const YENI = typeof TZ.turevKarar === 'function';

/* ---- sunucu türetim kararı: yeni kod turevKarar'ı, eski kod eski işleyiciyi (tüm cümle muaf + sayılar havuza + havuz düz yazıyı doğrular) çalıştırır ---- */
const kosul = (kul, tr = true, kaynak = '') => { const kulIdx = new Set(TZ.buildNumIndex(kul)), knownIdx = new Set([...kulIdx, ...TZ.buildNumIndex(kaynak)]);
  if (YENI) { const havuz = new Map(), girdi = TZ.turevBirimler(kul);
    return { zincir: (b) => { const k = TZ.turevKarar(b, kulIdx, knownIdx, havuz, girdi, tr); return { ok: k.muaf, zincir: k.zincir, kalan: k.kalan, neden: k.neden }; }, duz: (b) => TZ.verified(b, new Set([...knownIdx])) }; }
  const havuz = new Set();
  return { zincir: (b) => { const r = TZ.turevZincir(b, new Set([...knownIdx, ...havuz]), tr); if (r.ok) TZ.turevAnahtar(r.sayilar).forEach((x) => havuz.add(x)); return { ok: r.ok, zincir: r.ok, kalan: [] }; }, duz: (b) => TZ.verified(b, new Set([...knownIdx, ...havuz])) }; };
const MESAFE = 'Mesafe 1200 metre, süre 40 saniye.';
const kabul = (kul, c, tr = true) => kosul(kul, tr).zincir(c).ok;

/* ================== P0-1 · TÜRETİM GÜVENLİĞİ ================== */
const T_VAKA = [
  /* [etiket, kullanıcı metni, cümle, beklenen muaf mı] — yönetici karşı örnekleri + doğru karşıtları + başka alanlar */
  ['D1 doğru: birimli sonuç m/s', MESAFE, 'v = 1200 / 40 = 30 m/s', true],
  ['D2 doğru: birim yazılmamış (iddia yok)', MESAFE, 'v = 1200 / 40 = 30', true],
  ['D3 doğru: etikette birim', MESAFE, 'v (m/s) = 1200 / 40 = 30', true],
  ['D4 doğru: sözcükle yazılmış birim', MESAFE, 'Hız = 1200 / 40 = 30 metre/saniye', true],
  ['Y1 YÖNETİCİ: yanlış birim kg', MESAFE, 'v = 1200 / 40 = 30 kg', false],
  ['Y2 YÖNETİCİ: yanlış birim %', MESAFE, 'v = 1200 / 40 = 30%', false],
  ['Y3 YÖNETİCİ: ters rol (40 / 1200), m/s iddiası', MESAFE, 'v = 40 / 1200 = 0,0333 m/s', false],
  ['Y4 YÖNETİCİ: halka sessizce atlanıyor (30 = 9)', MESAFE, 'v = 1200 / 40 = 30 = 9', false],
  ['Y5 etiketteki yanlış birim', MESAFE, 'v (kg) = 1200 / 40 = 30', false],
  ['Y6 farklı birimler toplanıyor (m + s)', MESAFE, 't = 1200 + 40 = 1240', false],
  ['Y7 tanınmayan kısa birim iddiası', MESAFE, 'v = 1200 / 40 = 30 xyz', false],
  ['Y8 orta halka düz yazı', MESAFE, 'v = 1200 / 40 = yaklaşık otuz = 30', false],
  ['Y9 işlenenin birimi bilinmiyor, birim iddiası var', 'Mesafe 1200, süre 40.', 'v = 1200 / 40 = 30 m/s', false],
  ['D5 işlenenin birimi bilinmiyor, birim iddiası yok', 'Mesafe 1200, süre 40.', 'v = 1200 / 40 = 30', true],
  ['Y10 yanlış aritmetik (birim doğru)', MESAFE, 'v = 1200 / 40 = 35 m/s', false],
  ['Y11 uydurma işlenen', MESAFE, 'v = 5000 / 40 = 125 m/s', false],
  /* tıp: doz = kilo × (mg/kg) */
  ['D6 tıp doğru: kg × mg/kg = mg', 'Hasta 70 kg, doz 5 mg/kg.', 'Doz = 70 × 5 = 350 mg', true],
  ['Y12 tıp: sonuç kg', 'Hasta 70 kg, doz 5 mg/kg.', 'Doz = 70 × 5 = 350 kg', false],
  ['Y13 tıp: ters bölme, mg iddiası', 'Hasta 70 kg, doz 5 mg/kg.', 'Doz = 70 / 5 = 14 mg', false],
  /* finans */
  ['D7 finans doğru: TL − TL = TL', 'Gelir 480.000 TL, maliyet 360.000 TL.', 'Kâr = 480.000 - 360.000 = 120.000 TL', true],
  ['Y14 finans: kâr kg', 'Gelir 480.000 TL, maliyet 360.000 TL.', 'Kâr = 480.000 - 360.000 = 120.000 kg', false],
  ['D8 finans doğru: oran (boyutsuz)', 'Gelir 480.000 TL, maliyet 360.000 TL.', 'Oran = (480.000 - 360.000) / 480.000 = 0,25', true],
  ['Y15 finans: oran TL', 'Gelir 480.000 TL, maliyet 360.000 TL.', 'Oran = (480.000 - 360.000) / 480.000 = 0,25 TL', false],
  /* EOQ (envanter): gerçek yanıtlardaki biçimler korunur */
  ['D9 EOQ doğru: Q zinciri + "birim"', 'Yıllık talep 12.000 birim, sipariş maliyeti 150 TL, taşıma maliyeti 6 TL', 'Q = √(2 * D * Co / Cc) = √(2 * 12.000 * 150 / 6) = √600.000 = 774,60 birim', true],
  ['Y16 EOQ: Q için TL iddiası', 'Yıllık talep 12.000 birim, sipariş maliyeti 150 TL, taşıma maliyeti 6 TL', 'Q = √(2 * D * Co / Cc) = √(2 * 12.000 * 150 / 6) = √600.000 = 774,60 TL', false],
];
test('P0-1 türetim güvenliği (birim, rol, halka): yönetici karşı örnekleri, doğru karşıtları ve üç ayrı alan; doğru hesap korunur', () => {
  const hata = T_VAKA.filter(([, kul, c, bek]) => kabul(kul, c) !== bek).map((x) => x[0]);
  assert.deepEqual(hata, [], 'beklenmeyen karar: ' + hata.join(' | '));
});
test('P0-1b EOQ zinciri: ikinci halka önceki türetilmiş değeri işlenen olarak kullanır (birim "adet / yıl" dahil); türetilmiş değer yalnız zincir işleneni', () => {
  const k = kosul('Yıllık talep 12.000 birim, sipariş maliyeti 150 TL, taşıma maliyeti 6 TL');
  assert.equal(k.zincir('Q = √(2 * D * Co / Cc) = √(2 * 12.000 * 150 / 6) = √600.000 = 774,60').ok, true);
  assert.equal(k.zincir('D / Q = 12.000 / 774,60 = 15,49 adet / yıl').ok, true, 'doğru EOQ zinciri');
  assert.equal(kosul('Yıllık talep 12.000 birim, sipariş maliyeti 150 TL, taşıma maliyeti 6 TL').zincir('D / Q = 12.000 / 774,60 = 15,49').ok, false, 'havuzsuz: 774,60 kullanıcıdan gelmez, işlenen değil');
});
test('P0-1c YETKİ: türetilmiş sayı ilgisiz bir olgusal iddiayı doğrulamaz; doğru hesapla birlikte yazılan ilgisiz iddia muaf olmaz', () => {
  const k = kosul(MESAFE);
  assert.equal(k.zincir('v = 1200 / 40 = 30 m/s').ok, true);
  const p = k.zincir('Hastalığın görülme oranı %30 olarak bildirilmiştir [3].');
  assert.equal(p.ok, false, 'düz yazı cümlesi havuzdaki 30 ile doğrulanmaz');
  assert.equal(k.duz('Hastalığın görülme oranı %30 olarak bildirilmiştir [3].'), false, 'havuz düz yazıyı doğrulamaz (eski kod havuzu düz yazı doğrulamasına katıyordu)');
  const z = kosul(MESAFE).zincir('v = 1200 / 40 = 30 m/s. Ayrıca hastalığın prevalansı %45 olarak bildirilmiştir.');
  assert.equal(z.ok, false, 'zincir geçerli ama zincir dışı %45 kaynaksız → muaf değil'); if (YENI) assert.ok(z.kalan.includes('45') && z.zincir === true, JSON.stringify(z));
  const kaynakli = kosul(MESAFE, true, 'Prevalence was 45 percent in the cohort.').zincir('v = 1200 / 40 = 30 m/s. Ayrıca hastalığın prevalansı %45 olarak bildirilmiştir.');
  assert.equal(kaynakli.ok, true, 'zincir dışı sayı kaynakta/kullanıcıda varsa normal doğrulamadan geçer');
});
test('P0-1d sunucu bağlantısı: işleyici tek karar noktasını (turevKarar) çağırır; havuz hiçbir doğrulamaya katılmaz (verified(…turevHavuz) yok); geçerli zincirin sonuçları yalnız sonraki zincirlere işlenen', () => {
  if (!YENI) return assert.fail('eski kod: turevKarar yok');
  assert.match(SRV, /const tk = turevKarar\(b, userIdx, knownIdx, turevHavuz, girdiBirim, lang === "tr"\)/);
  assert.ok(!/verified\([^)]*turevHavuz/.test(SRV), 'havuz doğrulamaya girmiyor');
  assert.ok(!/new Set\(\[\.\.\.knownIdx, \.\.\.turevHavuz\]\)/.test(SRV), 'kaynak sayıları + havuz birleşimi yok');
  assert.match(SRV, /\[Kullanıcı verisinden hesaplandı\]/);
});

/* ================== P0-2 · FİZİKSEL VARLIK ≠ YETERLİLİK ================== */
const IST = (() => { const a = INK.indexOf('  var gerekGovde = function (k) {'), b = INK.indexOf('  var syDusenMetin = function', a); assert.ok(a > 0 && b > a);
  return new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + INK.slice(a, b) + '; return { gerekDegerle: gerekDegerle, gerekEksikAd: gerekEksikAd };')(); })();
const dusen = (t, extra) => Object.assign({ id: null, t, neden: 'bos', gerek: 1, cok: 1, boyut: ['avantaj', 'dezavantaj', 'performans', 'kullanim'] }, extra || {});
const SL = (baslik, satirlar, plan, ekstra) => Object.assign({ plan: plan || undefined, els: [{ type: 'h', text: baslik }, { type: 'ul', text: satirlar.join('\n') }] }, ekstra || {});
const ML_SATIR = ['SVM mekanizması: Sınıflar arası marjini maksimize eden karar sınırı çizer.', 'KNN algoritması: Yeni veriye en yakın K kadar komşuyu inceler.', 'Uzaklık metriği: KNN sınıflandırmasında öklid mesafesi kullanılır.'];
const BASLIK = 'Destek Vektör Makineleri ve K-En Yakın Komşu';
test('P0-2 planlı asetat: bileşenin fiziksel varlığı bölüm kaybı (SECTION_DROPPED) değildir; ama yalnız varlığı yüzünden bütün açıklama boyutları karşılanmış sayılmaz', () => {
  const plan = { id: 'p5', amac: 'mechanism', neden: 'plan' }, D = [dusen('SVM'), dusen('KNN')];
  const planli = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL(BASLIK, ML_SATIR, plan)] }), duz = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL(BASLIK, ML_SATIR, null)] });
  assert.deepEqual(planli.eksik, [], 'planlı asetatta anılan bileşen "bölüm yok" değil: ' + JSON.stringify(planli));
  assert.deepEqual(duz.eksik, [], 'plansız aynı içerik');
  assert.deepEqual(planli.hepsi.slice().sort(), ['KNN', 'SVM'], 'varlık yeterlilik sayılmaz: ikisi de hâlâ tam karşılanmış değil');
  const pb = Object.fromEntries(planli.boyut.map((x) => [x.ad, x])); assert.ok(pb.SVM && pb.KNN, JSON.stringify(planli.boyut));
  assert.ok(planli.boyut.every((x) => x.eksik.length === 4 && x.kapsam === 'icerik'), 'planlı: sunucunun doğrulamadığı içerik boyut kanıtı sayılmaz: ' + JSON.stringify(planli.boyut));
});
test('P0-2b gerçek yokluk hâlâ bölüm kaybıdır: hiçbir görünür öğede anılmayan bileşen, yalnız ≥3 bileşen sayan cümlede geçen bileşen (planlı asetat dahil)', () => {
  const plan = { id: 'p5', amac: 'mechanism', neden: 'plan' };
  const R1 = IST.gerekDegerle({ yol: { dusen: [dusen('SVM'), dusen('KNN'), dusen('Naive Bayes')] }, slides: [SL(BASLIK, ML_SATIR, plan)] });
  assert.deepEqual(R1.eksik, ['Naive Bayes'], 'başka konuda bileşen hiç yok: ' + JSON.stringify(R1));
  const R2 = IST.gerekDegerle({ yol: { dusen: [dusen('SVM'), dusen('KNN'), dusen('Naive Bayes')] }, slides: [SL('Algoritmalar', ['SVM, KNN ve Naive Bayes sınıflandırma algoritmalarıdır, hepsi denetimli yöntemdir.'], plan)] });
  assert.deepEqual(R2.eksik.slice().sort(), ['KNN', 'Naive Bayes', 'SVM'], 'sayım cümlesi varlık değildir: ' + JSON.stringify(R2));
  const R3 = IST.gerekDegerle({ yol: { dusen: [dusen('SVM')] }, slides: [] });
  assert.deepEqual(R3.eksik, ['SVM'], 'asetat yok');
});
test('P0-2c onarım sonrası doğrulama ayrı kalır: planlı asetatta yalnız onarımın eklediği (onarSat) satırlar içerik/boyut kanıtıdır; varlık tek başına kanıt değil', () => {
  const plan = { id: 'p5', amac: 'mechanism', neden: 'plan' }, tek = { id: null, t: 'SVM', neden: 'bos', gerek: 1 };      /* boyut istenmedi: yalnız içerik birimi aranır */
  const onarsiz = IST.gerekDegerle({ yol: { dusen: [tek] }, slides: [SL(BASLIK, ML_SATIR, plan)] });
  assert.deepEqual(onarsiz.hepsi, ['SVM'], 'varlık var ama doğrulanmış içerik yok');
  const satir = 'SVM yöntemi sınıflar arasındaki marjini maksimize eden karar sınırını çizerek sınıflandırma yapar.';
  const onarli = IST.gerekDegerle({ yol: { dusen: [tek] }, slides: [{ plan, els: [{ type: 'h', text: BASLIK }, { type: 'ul', text: ML_SATIR.join('\n') }, { type: 'ul', text: satir, onarSat: [satir] }] }] });
  assert.deepEqual(onarli.hepsi, [], 'onaylı onarımın eklediği kaynak cümlesi içerik birimi sayılır: ' + JSON.stringify(onarli));
});
test('P0-2d sunucu: gerekEksik fiziksel varlığı anlam kararından ayırır; anlam kararı "ok" değilse içerik sayılmaz ama bileşen "desteksiz" (varlık) olur, "bos" (asetat yok) olmaz', () => {
  const G = B96.hazirla('Makine öğrenmesi', "SVM, KNN ve Naive Bayes'i incele.", 'tr', 12, 10, [], '').G;
  const slides = [{ title: BASLIK, bullets: ML_SATIR }, { title: 'Sonuç', bullets: ['Doğru algoritma seçimi veri yapısına bağlıdır ve deneme gerektirir.'] }];
  const R = B96.gerekEksik(G, slides, () => 'unsupported');
  assert.ok(R.includes('SVM') && R.includes('KNN'), 'içerik doğrulanmadı: eksik listesinde: ' + JSON.stringify(R));
  assert.ok((R.baslikli || []).includes('SVM') && (R.baslikli || []).includes('KNN'), 'ama bileşenler destede VAR: neden desteksiz olmalı (bos değil): ' + JSON.stringify(R.baslikli));
  const R0 = B96.gerekEksik(G, [{ title: 'Konu dışı', bullets: ['Başka bir konuyu anlatan cümle burada yer alır ve ilgisizdir.'] }], () => 'unsupported');
  assert.ok(R0.includes('SVM') && !(R0.baslikli || []).includes('SVM'), 'hiç anılmayan bileşen: bos kalır');
  const R3 = B96.gerekEksik(G, [{ title: 'Algoritmalar', bullets: ['SVM, KNN ve Naive Bayes sınıflandırma algoritmalarıdır, hepsi kullanılır.'] }], () => 'unsupported');
  assert.ok(!(R3.baslikli || []).includes('SVM'), 'sayım cümlesi varlık sayılmaz');
});
test('P0-2e özel istisna yok: SVM/KNN adı kodda geçmez; aynı kural farklı konuda (farmakoloji, ekonomi) çalışır', () => {
  assert.ok(!/SVM|KNN/.test(INK.slice(INK.indexOf('var gerekDegerle = function'), INK.indexOf('var gerekEksikAd = function'))), 'istemci işlevinde bileşen adı yok');
  const p = { id: 'p3', amac: 'mechanism', neden: 'plan' };
  const f = IST.gerekDegerle({ yol: { dusen: [dusen('Warfarin'), dusen('Heparin')] }, slides: [SL('Antikoagülan İlaçlar', ['Warfarin mekanizması: K vitamini bağımlı pıhtılaşma faktörlerinin sentezini baskılar.', 'Heparin mekanizması: Antitrombin etkisini artırarak trombin oluşumunu engeller.'], p)] });
  assert.deepEqual(f.eksik, [], JSON.stringify(f)); assert.deepEqual(f.hepsi.slice().sort(), ['Heparin', 'Warfarin']);
  const e = IST.gerekDegerle({ yol: { dusen: [dusen('Enflasyon'), dusen('İşsizlik')] }, slides: [SL('Makro Göstergeler', ['Enflasyon: Genel fiyat düzeyindeki sürekli artış alım gücünü aşındırır.'], p)] });
  assert.deepEqual(e.eksik, ['İşsizlik'], JSON.stringify(e));
});

/* ================== EK · arama planı istemi: alias açıklamasında ${LQ} gerçek dile döner ================== */
test('EK arama planı istemi: alias açıklamasındaki dil adı (${LQ}) tek tırnaklı metinde sabit kalmaz; Türkçe/İngilizce destede gerçek hedef dil yazılır', () => {
  const a = SRV.indexOf('const LQ = lang === "en"'), b = SRV.indexOf('const gq = await yardim("arama_plan"', a); assert.ok(a > 0 && b > a);
  const f = new Function('lang', 'niyet', derle(SRV.slice(a, b) + '\nreturn sysQ;'));
  const tr = f('tr', { talimat: 'Kohort çalışması' }), en = f('en', { talimat: 'Cohort study' }), yok = f('tr', { talimat: '' });
  assert.ok(!tr.includes('${') && !en.includes('${'), 'çözülmemiş yer tutucu istemde kalmamalı');
  assert.match(tr, /"alias":"the same item named in Turkish, 2-5 words/); assert.match(en, /"alias":"the same item named in English, 2-5 words/);
  assert.ok(!yok.includes('"alias"') && !yok.includes('${'), 'USER FOCUS yoksa req/alias istenmez');
});

if (process.env.GUV_TABLO) {
  const tablo = { surum: YENI ? 'sonra' : 'once', turev: T_VAKA.map(([e, kul, c, bek]) => ({ vaka: e, cumle: c, beklenen: bek ? 'muaf' : 'muaf DEĞİL', sonuc: kabul(kul, c) ? 'muaf' : 'muaf değil', dogru: kabul(kul, c) === bek })) };
  const plan = { id: 'p5', amac: 'mechanism', neden: 'plan' }, D = [dusen('SVM'), dusen('KNN')];
  const g = (sl) => { const r = IST.gerekDegerle({ yol: { dusen: D }, slides: [sl] }); return { eksik: r.eksik, boyut: r.boyut.map((x) => x.ad + ':' + x.kapsam), hepsi: r.hepsi }; };
  tablo.bilesen = { planli: g(SL(BASLIK, ML_SATIR, plan)), plansiz: g(SL(BASLIK, ML_SATIR, null)) };
  console.log('GUV_TABLO ' + JSON.stringify(tablo));
}
summary();
