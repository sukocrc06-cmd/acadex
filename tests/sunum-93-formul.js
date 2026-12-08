/* ==========================================================================
   ACADEX — #93 KALAN (K3): HESAP VAADİ / FORMÜL BANDI (tests/sunum-93-formul.js)

   NEDEN VAR (07.12.2026): #93 §10 hesap vaadi (js/acadex-ink.js "#93 §10 HESAP VAADİ" bloğu, hf*) bağımsız denetimde şu hataları verdi; düzeltmeler
   kaynakta "#93 kalan (K3…)" işaretini taşır. Her madde için (1) hatayı üreten özgün girdi düzeltilmiş davranışı verir, (2) karşı örnek (doğru pozitif)
   değişmez, (3) düzeltme metni bellekteki kopyada geri alınınca aynı test düşer (mutasyon, "-M").
     FR-1  R1-08: HF_EN/HF_TR araç/hata dışlaması gerçek vaadi düşürüyordu ("Calculating Error Rates", "Tool Life", "Machine Utilization", "Engine
           Displacement", "Instrument Uncertainty", "Hesaplama Hatası Payı"). Artık "calculating" + araç/hata adı yalnız başlığın (bölümün) sonuysa ya da
           ardından tarih/pazar/anlatı sözcüğü geliyorsa vaat dışı; "calculation(s) + araç/hata" ad tamlaması hep vaat dışı; "calculate"/"how to calculate"
           fiildir, ardındaki ad nesnedir (dışlanmaz). TR "hata" yalnız sonda/noktalama/pazar/tarih/ve/ile önünde.
     FR-2  R2-5: hfMetinFormul en uzun ad kuralı cümle malzemesini ada katıyordu ("and/the/analysis the break-even point", "Bu analizde …"). Ad artık
           vaadin NESNESİNE (hfNesne) göre sınanır: baştaki işlev sözcüğü ve TR hâl ekli ilk sözcük ad olamaz (nesnenin kendi sözcüğü değilse: "Likidite",
           "Kapasite" adın kendisidir); EN/TR anlatım biçimi sözcükleri ("Step by Step", "Explained", "Hızlı") ölçü değildir; vaat bölümü boşsa öteki bölüm.
     FR-3  Başka ölçünün formülü: sol taraf başlığın vaat ettiği ölçünün BÜTÜN içerik sözcüklerini taşır ("contribution margin"/tek "margin" ≠ operating
           margin; "net margin" ≠ gross margin; "Internal rate" ≠ interest rate: kök eşliği ilk 5 harfle yetinmez). 3 harfli TR kök yalnız iyelik/hâl/çoğul
           ekiyle eşleşir ("yaş"/"yaşın", "kâr"/"kârın"; "kâr" ≠ "kârlılık").
     FR-4  Tanı kimliği (PPV/NPV/duyarlılık/özgüllük) tanı dışı başlığa: "false positive" tek başına bağlam değildir (klinik sözcük gerekir); duyarlılık/
           özgüllük başlıkta tanı ölçüsü olmalı ("Price/Climate Sensitivity", "Sensitivity to …", "Specificity of Enzymes", "Sensitivity Analysis",
           "Fiyat Duyarlılığı" değil); niteleyici kardeş terime de uygulanır ("Sensitivity and Specificity of Enzymes", "D-dimerin Duyarlılığı ve Özgüllüğü").
     FR-5  Mecaz/hesaplama alanı başlığı vaat sayılıyordu ("Dayton Barış Formülü", "Uç Hesaplama…", "A Formula for Peace…", "Coca-Cola'nın Gizli Formülü");
           TR karar TR küçültmesinde (büyük harf "BARIŞ"/"BİLİMSEL" dışlamayı atlatıyordu), dönen sözcük özgün başlığın aynı yerinden.
     FR-6  TR finans bağlamı ("geri ödeme" her biçimi, yatırım, getiri oranı; büyük harf dahil; EN pays back/investment) NPV/PPV KISALTMASINI tanı
           kimliğine bağlamaz; tam ad (Duyarlılık) finans sözcüğü geçen tarama destesinde kimlik almaya devam eder.
   Senaryo kimlikleri: FR-<n><harf>; "-M" mutasyon. Sunucu aynası YOK (sunum-research'te hf* simgesi yok) → "-K" yok.

   NE SINAMAZ: saf Node dilimi (tests/sunum-93-kurgu.js B08 / sunum-93-denetim.js F7 ile aynı hfKur dilimi); ağ, model, Chrome YOK. Başlık/not/kaynak
   metinleri sentetiktir; kuralın davranışını kanıtlar, canlı üretim başarısını KANITLAMAZ. Bant yerleşimi (gvKoy/hfBant, basım, PDF/PPTX) değişmedi;
   gerçek akış sunum-93-kurgu.js C bölümünde (Chrome) koşar. Kapalı listeler (HF_ISLEV, HF_DAR_ON, mecaz/anlatım sözcükleri) listede olmayan
   biçimde temkinli yöne düşer: formül UYDURULMAZ, vaat bulgusu kalır.
   Çalıştırma:  node tests/sunum-93-formul.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []);
const TRH = /[çğıöşüÇĞİÖŞÜ]/;

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- düzenek: sunum-93-kurgu.js B08 ile aynı dilim (kaynak parametreli: mutasyon) ---------- */
const SEV = (kod) => { const m = ink.match(new RegExp('\\n    ' + kod + ": \\['(\\w+)'")); assert.ok(m, 'ICERIK kaydı yok: ' + kod); return m[1]; };
const ICERIK = { PROMISED_TERM_MISSING: [SEV('PROMISED_TERM_MISSING')], CALCULATION_MISMATCH: [SEV('CALCULATION_MISMATCH')], SYNTHETIC_LABEL_MISSING: [SEV('SYNTHETIC_LABEL_MISSING')] };
const gvKoy = (sl, h, o) => { const e = Object.assign({ type: 't', x: 70, y: 540 - 22 - h, w: 820, h }, o); sl.els.push(e); return e; };
const kyKayit = (d) => { const r = {}; arr(d && d.kaynaklar).forEach((k) => { r[k.sid] = k; }); return r; };
const hfKur = (src) => new Function('arr', 'titleOf', 'elMetni', 'gvKoy', 'gvIcerik', 'kyYapi', 'kyKayit', 'ICERIK', 'W', 'H',
  satir(src, '  var qaKok = ') + '\n' + satir(src, '  var VT_BAG = ') + '\n' + satir(src, '  var vtKat = ') + '\n' + cut(src, '  var vtGovde = function', '  var vaatBulgu = function') + cut(src, '  var vtNotta = function', '  /* #93 §10 son */') +
  ';return { hfVaatSoz, hfKimlikBul, hfBul, hfMetinFormul, hfSeritKur, hfVaat };')(arr, (s) => s.t, (e) => e.text || '', gvKoy, (s) => !/^(cover|refs|end)$/.test(s.lay), () => false, kyKayit, ICERIK, 960, 540);
const HF = hfKur(ink);
const kimlik = (H, t, D) => { const k = H.hfBul(t, D, '', [], !TRH.test(t)); return k && k.koken === 'kimlik' ? k.metin : null; };
/* basılmış asetat taslağı: başlık + madde; kaynak kaydı sid → { n, parca } */
const asetat = (t, b, ek) => Object.assign({ t, lay: 'list', notes: '', src: [], els: [{ type: 'h', text: t, x: 70, y: 46, w: 820, h: 74 }, { type: 'ul', text: b.join('\n'), x: 70, y: 160, w: 820, h: 200 }] }, ek || {});

/* ====================================================================== FR-1: R1-08 araç/hata kuyruğu ====================================================================== */
const VAAT_GERI = [['Calculating Error Rates', 'Calculating'], ['Calculating Tool Life', 'Calculating'], ['Calculating Machine Utilization', 'Calculating'], ['Calculating Engine Displacement', 'Calculating'],
  ['Calculating Instrument Uncertainty', 'Calculating'], ['Calculating Error in 3 Steps', 'Calculating'], ['Calculating Engineering Costs', 'Calculating'], ['Hesaplama Hatası Payı', 'Hesaplama']];
const VAAT_FIIL = [['How to Calculate Error Rates', 'How to Calculate'], ['How to Calculate Errors', 'How to Calculate'], ['Calculate Tool Wear', 'Calculate']];
const VAAT_YOK = ['Calculating Machines: From Pascal to Babbage', 'Calculation Errors Behind the Mars Climate Orbiter Loss', 'Carbon Footprint Calculation Tools Market', 'Hesaplama Araçları Pazarı',
  'Ada Lovelace ve Hesaplama Makinesi', 'Vergi Hesaplama Yazılımları Pazarı', 'Calculating Machines', 'Calculation Errors in History', 'Calculating Machines in History',
  'Calculating Machines of the 17th Century', 'Calculating Machines in the 1850s', 'Calculation Tools for Engineers', 'Hesaplama Hataları', 'Hesaplama Hataları ve Tarihi', 'Hesaplama Makinelerinin Tarihi'];
test('FR-1a sonda R1-08: araç/hata adı ölçünün niteleyicisiyse hesap vaadi kalır ("Calculating Error Rates", "Tool Life", "Hesaplama Hatası Payı"); "calculate"/"how to calculate" fiildir; karşı örnek: ad başlığın sonu ya da tarih/pazar/anlatı önündeyse vaat değildir', () => {
  VAAT_GERI.concat(VAAT_FIIL).forEach(([t, v]) => assert.equal(HF.hfVaatSoz(t), v, t));
  VAAT_YOK.forEach((t) => assert.equal(HF.hfVaatSoz(t), '', t));
  /* yıl/yüzyıl kolu yalnız 3–4 haneli yıl ya da sıra sayısı: "of 2 Methods" vaat kalır */
  assert.equal(HF.hfVaatSoz('Calculating Errors of 2 Methods'), 'Calculating');
});
test('FR-1a-M mutasyon: kuyruk koşulu kalkarsa (HF_ARAC_SON boş, TR hata koşulsuz) denetim turunun koşulsuz dışlaması döner: gerçek vaatler kaybolur (FR-1a yakalar)', () => {
  const HM = hfKur(degis(ink, [[satir(ink, '  var HF_ARAC_SON = '), "  var HF_ARAC_SON = '';"], [String.raw`|hata\\p{L}*(?:\\s*$|\\s*[:—–(,;]|\\s+(?:pazar|tarih|ve|ile|neden|tür(?:ü|ler)|kaynak|önle|etki|örnek|sonuç)\\p{L}*)))'`, String.raw`|hata\\p{L}*))'`]]));
  assert.deepEqual(VAAT_GERI.filter(([t]) => HM.hfVaatSoz(t) !== '').map(([t]) => t), [], 'eski davranış: hepsi vaat dışı ("engines?" sözcük sınırsız: "Engineering" de)');
});
test('FR-1b-M mutasyon: "calculate"/"how to calculate" yeniden koşullu dışlamaya bağlanırsa "How to Calculate Errors" vaat dışı kalır (FR-1a yakalar)', () => {
  const HM = hfKur(degis(ink, [[String.raw`HF_SIN + 'calculating' + HF_SON + '(?!\\s+' + HF_ARAC_EN + HF_ARAC_SON + ')|' + HF_SIN + '(?:calculate|how to (?:calculate|compute))' + HF_SON + '|'`,
    String.raw`HF_SIN + '(?:calculating|calculate|how to (?:calculate|compute))' + HF_SON + '(?!\\s+' + HF_ARAC_EN + HF_ARAC_SON + ')|'`]]));
  assert.equal(HM.hfVaatSoz('How to Calculate Errors'), ''); assert.equal(HM.hfVaatSoz('How to Calculate Error Rates'), 'How to Calculate', 'niteleyici kolu aynı');
});

/* ====================================================================== FR-2: R2-5 formül adı = vaadin nesnesi ====================================================================== */
const AD2 = [['Calculating the Break-even Point', 'Revenue and break-even point = fixed costs ÷ (price − variable cost)', 'break-even point = fixed costs ÷ (price − variable cost)'],
  ['Calculating the Break-even Point', 'In units, the break-even point = fixed costs ÷ contribution margin per unit', 'break-even point = fixed costs ÷ contribution margin per unit'],
  ['Break-even Analysis: How to Calculate the Break-even Point', 'For this analysis the break-even point = fixed costs ÷ (price per unit − variable cost per unit).', 'break-even point = fixed costs ÷ (price per unit − variable cost per unit)'],
  ['Dönem Kârının Hesaplanması', 'Bu dönemde dönem kârı = gelirler − giderler.', 'dönem kârı = gelirler − giderler'],
  ['Kârlılık analizi: öz sermaye kârlılığı nasıl hesaplanır', 'Bu analizde öz sermaye kârlılığı = net kâr ÷ öz sermaye.', 'öz sermaye kârlılığı = net kâr ÷ öz sermaye'],
  ['Öz Sermaye Kârlılığı Hesaplama', 'Buna göre öz sermaye kârlılığı = net kâr ÷ öz sermaye', 'öz sermaye kârlılığı = net kâr ÷ öz sermaye'],
  ['Cari Oranın Hesaplanması', 'Likidite analizinde cari oran = dönen varlıklar ÷ kısa vadeli borçlar.', 'cari oran = dönen varlıklar ÷ kısa vadeli borçlar'],
  ['Calculating Return on Investment for Marketing Investment Decisions', 'Marketing investment decisions use return on investment = net gain ÷ cost of investment.', 'return on investment = net gain ÷ cost of investment'],
  ['Calculating the Current Ratio', 'The current ratio = current assets ÷ current liabilities.', 'current ratio = current assets ÷ current liabilities']];
/* karşı örnekler: adın kendisi (TR -te/-de ile biten "Likidite"/"Kapasite"), anlatım biçimi sözcüğü, iki bölümlü başlık, 3 harfli kök, "per" ölçü adının parçası */
const AD_KARSI = [['Calculating Break-Even Point', 'Remember: Break-even point = fixed costs / (price - variable cost). Profit follows.', 'Break-even point = fixed costs / (price - variable cost)'],
  ['Öz Sermaye Kârlılığının Hesaplanması', 'Öz sermaye kârlılığı = net kâr / öz sermaye.', 'Öz sermaye kârlılığı = net kâr / öz sermaye'],
  ['Likidite Oranının Hesaplanması', 'Likidite oranı = dönen varlıklar ÷ kısa vadeli borçlar.', 'Likidite oranı = dönen varlıklar ÷ kısa vadeli borçlar'],
  ['Kapasite Kullanım Oranı Hesaplama', 'Kapasite kullanım oranı = fiili üretim ÷ tam kapasite.', 'Kapasite kullanım oranı = fiili üretim ÷ tam kapasite'],
  ['Cari Oranın Hızlı Hesaplanması', 'Cari oran = dönen varlıklar ÷ kısa vadeli borçlar.', 'Cari oran = dönen varlıklar ÷ kısa vadeli borçlar'],
  ['Calculating Customer Lifetime Value Step by Step', 'Customer lifetime value = average order value × purchase frequency × lifespan.', 'Customer lifetime value = average order value × purchase frequency × lifespan'],
  ['Calculating Customer Lifetime Value Explained', 'Customer lifetime value = average order value × purchase frequency × lifespan.', 'Customer lifetime value = average order value × purchase frequency × lifespan'],
  ['NPV: How to Calculate It', 'NPV = sum of discounted cash flows − initial investment.', 'NPV = sum of discounted cash flows − initial investment'],
  ['Ortalama Yaşın Hesaplanması', 'Ortalama yaş = yaşların toplamı ÷ kişi sayısı.', 'Ortalama yaş = yaşların toplamı ÷ kişi sayısı'],
  ['Hisse Başına Kârın Hesaplanması', 'Hisse başına kâr = net kâr ÷ hisse sayısı.', 'Hisse başına kâr = net kâr ÷ hisse sayısı'],
  ['Calculating Per Capita Income', 'Per capita income = total income ÷ population.', 'Per capita income = total income ÷ population'],
  ['Calculating Revenue per Employee', 'Revenue per employee = total revenue ÷ number of employees.', 'Revenue per employee = total revenue ÷ number of employees'],
  ['Calculating ROI and Payback', 'ROI = net gain ÷ cost of investment.', 'ROI = net gain ÷ cost of investment'],
  ['Calculating Return on Investment (ROI)', 'ROI = net gain ÷ cost of investment.', 'ROI = net gain ÷ cost of investment'],
  ['Calculating Margin of Safety', 'Margin of safety = (actual sales − break-even sales) ÷ actual sales.', 'Margin of safety = (actual sales − break-even sales) ÷ actual sales']];
test('FR-2a sonda R2-5: görünür formül adı cümle parçası taşımaz (baştaki "the/and/bu/buna göre", hâl ekli "dönemde"/"analizde"/"analizinde", başlığın başka bölümündeki "analysis" ad değildir)', () => {
  AD2.forEach(([t, not, bek]) => assert.equal(HF.hfMetinFormul(t, not), bek, t));
});
test('FR-2b karşı örnek: adın kendisi -te/-de ile bitebilir ("Likidite", "Kapasite"); "Step by Step"/"Explained"/"Hızlı" ölçü değildir; "NPV: How to Calculate It" öteki bölümden; 3 harfli kök ("yaş", "kâr"); "per" adın parçası; kısaltma iki ölçülü başlıkta', () => {
  AD_KARSI.forEach(([t, not, bek]) => assert.equal(HF.hfMetinFormul(t, not), bek, t));
  /* kurgu şeridi ve denetim aynı adı kullanır (hfBul → hfSeritKur) */
  const S = [{ k: 'cover', t: 'Kapak', b: [] }, { k: 'list', t: AD2[3][0], b: ['Gelirler dönem içinde tahakkuk eder', 'Giderler aynı dönemle eşleştirilir'], notes: AD2[3][1] }];
  assert.equal(HF.hfSeritKur(S, false, []), 1); assert.deepEqual(S[1].formul, { metin: AD2[3][2], koken: 'not' });
});
test('FR-2-M mutasyon: baştaki işlev sözcüğü / hâl eki denetimi kalkarsa "and/the break-even point", "Bu dönemde dönem kârı" yazılır; yalnız hâl eki kalkarsa "dönemde dönem kârı" (FR-2a yakalar)', () => {
  const HM = hfKur(degis(ink, [[String.raw`if (HF_ISLEV.test(w0) || tr && /^\p{L}{4,}n?[dt][ae]n?$/u.test(w0) && !OW.some(function (o) { return o.indexOf(w0) === 0; })) return false;`, '']]));
  assert.deepEqual(AD2.slice(0, 4).map(([t, not]) => HM.hfMetinFormul(t, not).split(' = ')[0]), ['and break-even point', 'the break-even point', 'the break-even point', 'Bu dönemde dönem kârı']);
  const HT = hfKur(degis(ink, [[String.raw`tr && /^\p{L}{4,}n?[dt][ae]n?$/u.test(w0) && !OW.some(function (o) { return o.indexOf(w0) === 0; })`, 'false']]));
  assert.equal(HT.hfMetinFormul(AD2[3][0], AD2[3][1]), 'dönemde dönem kârı = gelirler − giderler');
});
test('FR-2b-M mutasyon: hâl eki istisnası (nesnenin kendi sözcüğü), anlatım biçimi kesimi ya da öteki bölüm yedeği kalkarsa doğru formül kaybolur (FR-2b yakalar)', () => {
  const HI = hfKur(degis(ink, [[' && !OW.some(function (o) { return o.indexOf(w0) === 0; })', '']]));
  assert.deepEqual([AD_KARSI[2], AD_KARSI[3]].map(([t, not]) => HI.hfMetinFormul(t, not)), ['', ''], '"Likidite"/"Kapasite" hâl eki sanılır');
  const HZ = hfKur(degis(ink, [["k = a.toLocaleLowerCase('tr').search(HF_TARZ_TR); if (k >= 0) a = a.slice(0, k); ", ''], [String.raw`|[,;(]|\s(?:step[- ]by[- ]step|quickly|easily|correctly|accurately|manually|precisely|explained|made easy|(?:worked |an? )?examples?|walkthrough|basics|tutorial|guide|overview)(?![\p{L}])/iu;`, '|[,;(]/iu;']]));
  assert.deepEqual([AD_KARSI[4], AD_KARSI[6]].map(([t, not]) => HZ.hfMetinFormul(t, not)), ['', ''], '"Hızlı"/"Explained" ölçünün sözcüğü sanılır');
  const HY = hfKur(degis(ink, [["return r || bas(on.split(/[:—–|]/).pop()) || bas(ard.split(/[:—–|]/)[0]); };", 'return r; };']]));
  assert.equal(HY.hfMetinFormul(AD_KARSI[7][0], AD_KARSI[7][1]), '', 'vaat bölümü boş ("It"): nesne yok');
});

/* ====================================================================== FR-3: başka ölçünün formülü ====================================================================== */
const OPM = [{ n: 2, metin: 'The contribution margin = revenue − variable costs per unit sold.' }], GRM = [{ n: 2, metin: 'Unlike gross margin, net margin = net income ÷ revenue for the period.' }];
const BASKA = [['Calculating Customer Lifetime Value', 'Discounted Lifetime Value = margin × retention ÷ (1 + discount − retention). Next slide.'], ['Brüt Kâr Marjı Nasıl Hesaplanır', 'Net kâr marjı = net kâr ÷ satışlar.'],
  ['Calculating Interest Rate', 'Internal rate = cash in ÷ cash out.'], ['Calculating Margin of Safety', 'Margin = (actual sales − break-even sales) ÷ actual sales.'], ['Kârlılık Hesaplama', 'Kâr = gelirler − giderler.'],
  ['Calculating Net Margin', 'Margin = net income ÷ revenue.']];
test('FR-3a sonda: nottaki/kaynaktaki BAŞKA ölçünün formülü bant olmaz (Operating ← contribution margin, Gross ← net margin, Discounted LV, Net kâr marjı, Internal ≠ Interest, tek "Margin", "Kâr" ≠ "Kârlılık")', () => {
  assert.equal(HF.hfBul('Calculating Operating Margin', 'x', '', OPM, true), null); assert.equal(HF.hfBul('Calculating Gross Margin', 'x', '', GRM, true), null);
  BASKA.forEach(([t, not]) => assert.equal(HF.hfMetinFormul(t, not), '', t));
});
test('FR-3b karşı örnek: aynı ölçünün formülü (not, kaynak [n]); ı/i katlaması (Index, Interest); iki ölçülü başlıkta ölçülerden birinin bütün adı; kısaltma (BMI) eki', () => {
  assert.deepEqual(HF.hfBul('Calculating Operating Margin', 'x', 'Operating margin = operating income ÷ revenue.', [], true), { metin: 'Operating margin = operating income ÷ revenue', koken: 'not' });
  assert.deepEqual(HF.hfBul('Calculating Gross Margin', 'x', '', [{ n: 2, metin: 'Gross margin = (revenue − cost of goods sold) ÷ revenue.' }], true), { metin: 'Gross margin = (revenue − cost of goods sold) ÷ revenue [2]', koken: 'kaynak', n: 2 });
  [['Brüt Kâr Marjı Nasıl Hesaplanır', 'Brüt kâr marjı = (satışlar − satışların maliyeti) ÷ satışlar.'], ['Calculating Body Mass Index', 'Body mass index (BMI) = weight in kilograms ÷ height in metres squared.'],
    ['Calculating Compound Interest', 'Compound interest = principal × (1 + rate)^n − principal.'], ['Calculating Gross Margin and Net Margin', 'Gross margin = (revenue − cost of goods sold) ÷ revenue.'],
    ['Calculating Gross Margin and Net Margin', 'Net margin = net income ÷ revenue.'], ['Calculating Net Income Margin', 'Net income margin = net income ÷ revenue.'], ['The Compound Interest Formula', 'Compound interest = principal × (1 + rate)^n − principal.']]
    .forEach(([t, not]) => assert.equal(HF.hfMetinFormul(t, not), not.replace(/\.$/, ''), t));
});
test('FR-3c denetim (hfVaat): başka ölçünün kaynak formülü bulguya "eklenecek formül" diye girmez → "formül uydurulmaz"; aynı ölçünün kaynağı bandı verir', () => {
  const d = (m) => ({ lang: 'en', slides: [], kaynaklar: [{ sid: 's2', n: 2, parca: [{ metin: m }] }] }), s = () => asetat('Calculating Operating Margin', ['Operating costs exclude interest and taxes', 'Margins differ across segments'], { src: ['s2'] });
  const v = HF.hfVaat(d(OPM[0].metin), s(), true, 'Calculating Operating Margin'); assert.ok(v, 'vaat bulgusu kalır'); assert.equal(v.fix.metin, ''); assert.match(v.why, /nothing is invented/);
  const w = HF.hfVaat(d('Operating margin = operating income ÷ revenue.'), s(), true, 'Calculating Operating Margin'); assert.equal(w.fix.metin, 'Operating margin = operating income ÷ revenue [2]');
});
/* #94-R1 RA-09: niteleyicili ölçünün formülü (Marginal cost = …) çıplak ölçü ("Cost") vaadine bant olmaz; formülün sol yanı niteleyicinin ardından
   kesilip "cost = …" diye yazılıyordu. Niteleyici kapalı listedir (HF_NITELIK: ölçü adını daraltan sıfatlar), aynı ölçü ve niteleyicisiz formül bandı verir. */
const RA09_KAYNAK = 'Marginal cost = change in total cost ÷ change in quantity.';
test('R1-RA09 niteleyicili ölçünün formülü çıplak ölçüye bant olmaz (Cost ← Marginal cost, Cost ← Total cost, Maliyet ← Marjinal maliyet); aynı ölçü ve niteleyicisiz formül bandı verir', () => {
  [['Calculating Cost', RA09_KAYNAK], ['Calculating Cost', 'Total cost = fixed cost + variable cost.'], ['Maliyet Hesaplama', 'Marjinal maliyet = toplam maliyetteki değişim ÷ miktardaki değişim.']].forEach(([t, n]) => assert.equal(HF.hfMetinFormul(t, n), '', t + ' ← ' + n));
  [['Calculating Marginal Cost', RA09_KAYNAK], ['Calculating Cost', 'Cost = fixed cost + variable cost.'], ['Maliyet Hesaplama', 'Maliyet = sabit maliyet + değişken maliyet.']].forEach(([t, n]) => assert.equal(HF.hfMetinFormul(t, n), n.replace(/\.$/, ''), t));
});
/* #94-R1 RB-05: "… Hataları ve Nedenleri", "Calculation Errors and Their Causes" hata NEDENİ/TÜRÜ/ÖNLEMİ anlatır, hesap vaadi değildir (FR-1a'daki gerçek vaatler kalır) */
const RB05_YOK = ['Calculating Errors and Their Causes', 'Calculating Errors and Their Sources', 'Calculating Error Types', 'Calculating Errors and Examples', 'Calculating Errors and Consequences', 'Hesaplama Hatalarının Türleri', 'Hesaplama Hatalarını Önleme', 'Hesaplama Hatalarının Etkileri', 'Hesaplama Hatası Örnekleri', 'Hesaplama Hatalarının Sonuçları', 'Hesaplama Hataları ve Nedenleri'];      /* hepsi düzeltmeden önce vaat sayılıyordu (son satır hariç: eski kural da yakalıyordu) */
test('R1-RB05 hata nedeni/türü/önlemi başlığı hesap vaadi değildir; "Calculating Error Rates" ve "Hesaplama Hatası Payı" vaat kalır', () => {
  RB05_YOK.forEach((t) => assert.equal(HF.hfVaatSoz(t), '', t)); assert.equal(HF.hfVaatSoz('Calculating Error Rates'), 'Calculating'); assert.equal(HF.hfVaatSoz('Hesaplama Hatası Payı'), 'Hesaplama');
});
test('R1-RA09-M / R1-RB05-M mutasyon: niteleyici koruması kalkarsa "cost = change in total cost ÷ …" yazılır; neden/tür/önlem kuyruğu kalkarsa hata başlıkları vaat sayılır', () => {
  const HM = hfKur(degis(ink, [["      if (sol && HF_NITELIK.test(hfKat(W[W.length - sol.split(/\\s+/).length - 1] || ''))) continue;", '']]));
  assert.equal(HM.hfMetinFormul('Calculating Cost', RA09_KAYNAK), 'cost = change in total cost ÷ change in quantity');
  const HR = hfKur(degis(ink, [['|(?:and (?:their |its )?)?(?:causes?|sources?|types?|consequences?|prevention|examples?)', ''], ['|tür(?:ü|ler)|kaynak|önle|etki|örnek|sonuç)', ')']]));
  assert.deepEqual(RB05_YOK.map((t) => HR.hfVaatSoz(t) !== ''), [true, true, true, true, true, true, true, true, true, true, false], RB05_YOK.map((t) => HR.hfVaatSoz(t)).join('|'));
});
const HF_NITELIK_KOR = "      if (sol && HF_NITELIK.test(hfKat(W[W.length - sol.split(/\\s+/).length - 1] || ''))) continue;";
const HF_KAPSAM = ' && OP.some(function (p) { return p.every(function (o) { return S.some(function (w) { return hfKokEs(w, o); }); }); })';
test('FR-3-M mutasyon: nesne kapsamı kalkarsa "margin = revenue − …" ve "margin = net income ÷ …" geri gelir; kök eşliği ilk 5 harfle yetinirse "Internal rate" interest rate sayılır; 3 harfli kök her eki alırsa "Kâr" kârlılık sayılır (FR-3a yakalar)', () => {
  const HM = hfKur(degis(ink, [[HF_KAPSAM, ''], [HF_NITELIK_KOR, '']]));      /* #94-R1: RA-09 niteleyici korumasının da kalkması gerekir ("contribution"/"net" ölçü niteleyicisi; ikinci savunma), yoksa bu mutasyon kapsam korumasını tek başına sınamaz */
  assert.deepEqual([HM.hfBul('Calculating Operating Margin', 'x', '', OPM, true).metin, HM.hfBul('Calculating Gross Margin', 'x', '', GRM, true).metin], ['margin = revenue − variable costs per unit sold [2]', 'margin = net income ÷ revenue for the period [2]']);
  const HK = hfKur(degis(ink, [['return i >= Math.max(5, a.length - 1); };', 'return i >= 5; };']]));
  assert.equal(HK.hfMetinFormul(BASKA[2][0], BASKA[2][1]), 'Internal rate = cash in ÷ cash out');
  const HE = hfKur(degis(ink, [['(a.length >= 4 || HF_EK3.test(b.slice(a.length)))', 'true']]));
  assert.equal(HE.hfMetinFormul(BASKA[4][0], BASKA[4][1]), 'Kâr = gelirler − giderler');
  const H3 = hfKur(degis(ink, [['(a.length >= 4 || HF_EK3.test(b.slice(a.length)))', 'a.length >= 4']]));
  assert.equal(H3.hfMetinFormul(AD_KARSI[8][0], AD_KARSI[8][1]), '', '3 harfli kök eki yoksa "Ortalama yaş" kaybolur (karşı örneği de sabitler)');
});

/* ====================================================================== FR-4: tanı dışı başlıkta tanı kimliği ====================================================================== */
const TANI_BAG = [['Calculating Price Sensitivity', 'Marketing analytics: false positive leads waste budget.'], ['Calculating Sensitivity', 'Spam filter\nFalse positive emails are moved to the inbox.'],
  ['Calculating PPV', 'A/B test results\nFalse positive conversions inflate uplift.'], ['Calculating Specificity', 'Ürün tanıtımı\nTanım: yanlış pozitif oranı'],
  ['Calculating PPV', 'Model evaluation\nFalse positives and true positives in the classifier.']];
const TANI_AD = [['Calculating Climate Sensitivity', 'Detection studies report false positive trend signals in the screening of climate records.'], ['Calculating Sensitivity to Hyperparameters', 'Clinical prediction model\nThe classifier has few false positive results.'],
  ['Calculating the Specificity of Enzymes', 'Enzymes are used in each diagnostic test kit.\nSubstrate specificity is kcat/Km.'], ['Calculating Sensitivity Analysis for the Budget', 'Screening test programme budget\nWe vary the cost of the screening test by ±20%.'],
  ['Calculating Analytical Sensitivity', 'Diagnostic test kits'], ['Fiyat Duyarlılığının Hesaplanması', 'Tarama testi\nYanlış pozitif sonuçlar']];
const TANI_KARDES = [['Calculating Sensitivity and Specificity of Enzymes', 'Enzymes are used in each diagnostic test kit; false positives in patients.'], ['D-dimerin Duyarlılığı ve Özgüllüğü Nasıl Hesaplanır', 'Hastalarda tarama testi; yanlış negatif']];
const TANI = [['Calculating Sensitivity', 'Diagnostic accuracy\nThe test missed 4 patients with the disease (false negatives).', /^Sensitivity = true positives ÷/],
  ['Calculating Sensitivity and Specificity', 'Screening test accuracy\nTrue positives and false negatives in the screening test.', /^Sensitivity = .+\nSpecificity = /],
  ['Calculating Sensitivity of Rapid Antigen Tests', 'Patients with symptoms; false negatives delay isolation.', /^Sensitivity = /], ['Calculating PSA Specificity', 'Prostate screening\nFalse positives lead to unnecessary biopsies.', /^Specificity = /],
  ['Calculating the Sensitivity and Specificity of the PCR Test', 'Diagnostic test accuracy', /^Sensitivity = .+\nSpecificity = /],
  ['Calculating NPV', 'Screening test accuracy\nTrue negatives and false negatives determine the NPV of a screening test.', /^Negative predictive value \(NPV\) = /],
  ['Duyarlılık Nasıl Hesaplanır?', 'Tarama testi\nYanlış negatif sonuçlar hastalığı gözden kaçırır.', /^Duyarlılık = doğru pozitif ÷/], ['Testin Duyarlılığının Hesaplanması', 'Hastalarda yanlış negatif sonuçlar', /^Duyarlılık = /],
  ['DUYARLILIK NASIL HESAPLANIR', 'TARAMA TESTİ\nYANLIŞ NEGATİF', /^Duyarlılık = /], ["PSA'nın Özgüllüğünün Hesaplanması", 'Prostat taraması\nYanlış pozitif sonuçlar gereksiz biyopsiye yol açar.', /^Özgüllük = /],
  ['Tarama Testinin Duyarlılığı ve Özgüllüğü Nasıl Hesaplanır', 'Tarama testi', /^Duyarlılık = .+\nÖzgüllük = /], ['Calculating and Interpreting Negative Predictive Value', 'x', /^Negative predictive value \(NPV\) = /]];
test('FR-4a sonda: "false positive" tek başına tanı bağlamı değildir (pazarlama, spam, A/B, sınıflandırıcı, "Tanım/tanıtım"); tanı dışı duyarlılık/özgüllük başlığı ve kardeş terimi tanı destesinde de kimlik almaz', () => {
  TANI_BAG.concat(TANI_AD, TANI_KARDES).forEach(([t, D]) => assert.equal(kimlik(HF, t, D), null, t));
});
test('FR-4b karşı örnek: tanı testi başlıkları (EN/TR/büyük harf, PSA, "PSA\'nın", "of the PCR Test", kardeş terim) kimlik ve doğru formül alır; tam ad (Negative predictive value) bağlamsız da kimliktir', () => {
  TANI.forEach(([t, D, re]) => { const k = kimlik(HF, t, D); assert.ok(k && re.test(k), t + ' → ' + JSON.stringify(k)); });
});
test('FR-4-M mutasyon: eski bağlam ("false positive" yeter) pazarlama/spam/A-B destesine; niteleyici denetimi kalkarsa iklim/enzim/sensitivity analysis başlığına; kardeş terim yürüyüşü kalkarsa enzim/D-dimer çiftine tanı formülü yazılır (FR-4a yakalar)', () => {
  const NIT = ['!K.dar || bag && hfDarUygun(K, t) :', '!K.dar || bag :'];
  const M1 = hfKur(degis(ink, [[' || (HF_HATA.test(D) || HF_HATA.test(DL)) && (HF_KLINIK.test(D) || HF_KLINIK.test(DL)),', ' || HF_HATA.test(D) || HF_HATA.test(DL),'], NIT]));
  assert.deepEqual(TANI_BAG.filter(([t, D]) => !kimlik(M1, t, D)).map(([t]) => t), [], 'eski bağlam: hepsi kimlik alır');
  const M2 = hfKur(degis(ink, [NIT]));
  assert.deepEqual(TANI_AD.filter(([t, D]) => !kimlik(M2, t, D)).map(([t]) => t), [], 'niteleyici denetimi yok: hepsi kimlik alır');
  const M3 = hfKur(degis(ink, [["    while (on && (HF_DAR_ES.test(on) || HF_DAR_ES.test(on.toLocaleLowerCase('tr')))) on = W.pop() || '';\n", ''],
    [String.raw`while ((y = ard.replace(/^\s*(?:,|\s(?:and|&|ve|ile))\s*(?:sensitivit|specificit|sensitivite|spesifisite|duyarlılı|özgüllü)\p{L}*/u, '')) !== ard) ard = y;`, '']]));
  assert.deepEqual(TANI_KARDES.map(([t, D]) => kimlik(M3, t, D) && kimlik(M3, t, D).split(' = ')[0]), ['Sensitivity', 'Özgüllük'], 'kardeş terim: bir yarısı kimlik alır');
});

/* ====================================================================== FR-5: mecaz / hesaplama alanı başlığı ====================================================================== */
const MECAZ = ['Dayton Barış Formülü', 'DAYTON BARIŞ FORMÜLÜ', 'Uç Hesaplama ve Nesnelerin İnterneti', 'Kenar Hesaplama', 'A Formula for Peace in the Middle East', 'The Dayton Peace Formula', "Coca-Cola'nın Gizli Formülü",
  'BİLİMSEL HESAPLAMA', 'Mutluluğun Formülü', 'Barışın Formülü', 'Kazanma Formülü', 'BAŞARI FORMÜLÜ'];
const GERCEK = [['Bileşik Faiz Formülü', 'Formülü'], ['The Formula for Compound Interest', 'Formula for'], ['Formula for Life Expectancy', 'Formula for'], ['Formula for Lifetime Value', 'Formula for'], ['Özgüllük Formülü', 'Formülü'],
  ['KÂR MARJI HESAPLAMA', 'HESAPLAMA'], ['İNDİRGENMİŞ DEĞERİN HESAPLANMASI', 'HESAPLANMASI'], ['İÇ VERİM ORANI HESAPLAMASI', 'HESAPLAMASI'], ['Kazanç Formülü', 'Formülü'], ['Emeklilik Maaşı Nasıl Hesaplanır', 'Nasıl Hesaplanır']];
test('FR-5a sonda: mecaz "formül" ve hesaplama alanı adı hesap vaadi değildir (TR büyük harf dahil); PROMISED_TERM_MISSING yazılmaz', () => {
  MECAZ.forEach((t) => assert.equal(HF.hfVaatSoz(t), '', t));
  ['Dayton Barış Formülü', 'A Formula for Peace in the Middle East', 'Uç Hesaplama ve Nesnelerin İnterneti'].forEach((t) => assert.equal(HF.hfVaat({ lang: TRH.test(t) ? 'tr' : 'en', slides: [], kaynaklar: [] }, asetat(t, ['Taraflar 1995 yılında anlaştı', 'Barış gücü bölgeye yerleşti']), !TRH.test(t), t), null, t));
});
test('FR-5b karşı örnek: gerçek formül/hesap başlıkları vaat kalır; dönen sözcük özgün başlığın aynı yerinden ("HESAPLANMASI", küçültülmüş "hesaplanması" değil)', () => {
  GERCEK.forEach(([t, v]) => assert.equal(HF.hfVaatSoz(t), v, t));
});
test('FR-5-M mutasyon: hfVaatSoz yeniden özgün başlıkta karar verirse büyük harfli mecaz/alan başlığı vaat sayılır; mecaz listeleri kalkarsa küçük harfli mecazların hepsi vaat sayılır (FR-5a yakalar)', () => {
  const M1 = hfKur(degis(ink, [['m = T.match(HF_EN) || (l ? [L.length === T.length ? T.substr(l.index, l[0].length) : l[0]] : null);', 'm = T.match(HF_EN) || T.match(HF_TR) || l;']]));
  assert.deepEqual(['DAYTON BARIŞ FORMÜLÜ', 'BİLİMSEL HESAPLAMA', 'BAŞARI FORMÜLÜ'].map((t) => M1.hfVaatSoz(t)), ['FORMÜLÜ', 'HESAPLAMA', 'FORMÜLÜ']);
  const M2 = hfKur(degis(ink, [['|başarı|başarının|barış|barışın|gizli|sihirli|mutluluk|mutluluğun|aşk|aşkın|zafer|zaferin|kazanma|kazanmanın) )formül', '|başarı) )formül'],
    ['|uç|kenar|sis|mobil|bilişsel|nöromorfik|ızgara) )hesaplama', ') )hesaplama'], ["|(?:peace|love|victory|leadership|longevity|friendship|greatness|prosperity)' + HF_SON + '))|", "))|"], ['|perfect|peace|love) )formulas?$', '|perfect) )formulas?$']]));
  /* "BİLİMSEL"/"BAŞARI" K3 öncesi listede de vardı (onların düzeltmesi M1'in sınadığı küçültme kararıdır) */
  assert.deepEqual(MECAZ.filter((t) => !['BİLİMSEL HESAPLAMA', 'BAŞARI FORMÜLÜ'].includes(t)).filter((t) => M2.hfVaatSoz(t) === ''), [], 'mecaz listeleri yok: hepsi vaat');
});

/* ====================================================================== FR-6: TR finans bağlamı ====================================================================== */
const FIN = [['NPV Hesaplaması', 'Tarama testi programının yatırım analizi\nYatırımın NPV değeri pozitif; geri ödeme 4 yıl.'], ['NPV Hesaplaması', 'Tarama testi ekonomisi\nYatırımın getiri oranı %9; geri ödemesi 4 yılda.'],
  ['NPV Hesaplaması', 'TARAMA TESTİ\nGERİ ÖDEME SÜRESİ 4 YIL'], ['NPV Hesaplaması', 'Tarama testi\nYanlış pozitif sonuçlar; geri ödemeli program 4 yıl.'],
  ['Calculating NPV', 'Cost-Effectiveness of a New Diagnostic Test\nThe diagnostic test costs $12 per patient.\nThe screening programme pays back in 4 years; NPV is positive.']];
test('FR-6a sonda: TR finans bağlamı ("geri ödeme" her biçimi, yatırım, getiri oranı; büyük harf) ve EN karşılığı ("pays back") NPV kısaltmasını negatif öngörü değerine bağlamaz', () => {
  FIN.forEach(([t, D]) => assert.equal(HF.hfBul(t, D, '', [], !TRH.test(t)), null, D));
});
test('FR-6b karşı örnek: tarama destesindeki NPV kimliği kalır; finans sözcüğü TAM ADI (Duyarlılık) düşürmez; "NPV and Payback" (denetim DN-F7b) yine kimliksiz', () => {
  const k = kimlik(HF, 'NPV Hesaplaması', 'Tarama testi doğruluğu\nYanlış negatifler NPV değerini düşürür.'); assert.ok(k && /^Negatif öngörü değeri \(NPV\) = doğru negatif ÷/.test(k), k);
  const d = kimlik(HF, 'Duyarlılık Nasıl Hesaplanır?', 'Tarama testi ekonomisi\nYatırımın geri ödemesi 4 yıl.\nYanlış negatif sonuçlar hastalığı gözden kaçırır.'); assert.ok(d && /^Duyarlılık = /.test(d), d);
  assert.equal(HF.hfBul('Calculating NPV and Payback for the Programme', 'Cost-Effectiveness of a New Diagnostic Test\nInvestment pays back in 4 years.', '', [], true), null);
});
test('FR-6-M mutasyon: TR/EN eklemeleri kalkarsa "geri ödeme 4 yıl"/"pays back" destesinde NPV tanı formülü alır; finans yalnız özgün metinde sınanırsa büyük harf kaçar; finans tam adı da keserse Duyarlılık kaybolur (FR-6a/6b yakalar)', () => {
  const HM = hfKur(degis(ink, [['|pays? back|paid back|repay|geri öde|yatırım|investment|getiri oran|rate of return|', '|geri ödeme süre|internal rate of return|']]));
  assert.deepEqual([FIN[0], FIN[4]].map(([t, D]) => !!kimlik(HM, t, D)), [true, true]);
  const HD = hfKur(degis(ink, [['fin = HF_BASKA.test(D) || HF_BASKA.test(DL);', 'fin = HF_BASKA.test(D);']]));
  assert.ok(kimlik(HD, FIN[2][0], FIN[2][1]), 'büyük harf "GERİ ÖDEME" kaçar');
  const HT = hfKur(degis(ink, [['fin = HF_BASKA.test(D) || HF_BASKA.test(DL);', 'fin = HF_BASKA.test(D) || HF_BASKA.test(DL); bag = bag && !fin;']]));
  assert.equal(kimlik(HT, 'Duyarlılık Nasıl Hesaplanır?', 'Tarama testi ekonomisi\nYatırımın geri ödemesi 4 yıl.\nYanlış negatif sonuçlar hastalığı gözden kaçırır.'), null);
});

test('FR-AG hiçbir test ağa çıkmadı', () => { assert.equal(AG, 0); });

summary();
