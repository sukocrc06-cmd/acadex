/* ==========================================================================
   ACADEX — #95 İş paketi B: kullanıcı talebi ↔ gerçek kapsam (tests/sunum-95-istek.js)  (08.12.2026)

   Canlı v94 (ekranlar 20–22, 30–31; ChatGPT E08/E10/E20, M03–M05, FQ01):
     - Medical: "mathematical formulas, worked numerical examples, reliable references, speaker notes" dört BÖLÜM BAŞLIĞI gibi aranıyordu;
       formül, kaynakça ve notlar varken SECTION_CONTENT_MISSING. Kritik SECTION_DROPPED etiketi ham kök: "sınırl".
     - Financial: "return on equity, operating margin, marginal cost, compound interest" → ndIstek ölçüt listesi kuralı " on "u
       (bileşik adın parçası) ölçüt açılışı sandı: tek "return" bölümü + üç zorunlu ayrıntı (asetat 7'ye yanlış bağlandı).
   Kök neden kod yolunda kanıtlandı (ndIstek PR regex'i, ndIstekBulgu başlık eşlemesi); canlı istem metninin birebiri elde değil:
   istemler ekran ve ChatGPT arşivindeki ifadelerden YENİDEN KURULDU. Gerçek eksiklik korunur: marginal cost, işlenmiş örnek, sınırlılıklar.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); return src.replace(a, b); };
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
/* sunum-81-not.js ile aynı dilim düzeneği (#68…#81-R1 blokları) */
const kur = (ink) => {
  const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n', ink).replace('  var ICERIK = ', '') + '\n}')();
  const TEKNIK = Function('return ' + cut('  var TEKNIK = {', '\n  };\n', ink).replace('  var TEKNIK = ', '') + '\n}')();
  const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi', ink) + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
  const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs', ink) + ';return titleOf;')();
  const ND0 = cut('  /* ---------- #79 L-11 NOT', '  /* #81-R1 not son */', ink);
  return new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n', ink) + ' };\n' +
    cut('  var hataTuru = function (e) {', '  var outlineNo = 0', ink) + cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */', ink) + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */', ink) +
    cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */', ink) + cut('  var YK_P1 = {', '  var ykBtn = null;', ink) + ND0 +
    ';var FQ_BOLUM_AD=' + cut('  var FQ_BOLUM_AD = ', ' };\n', ink).replace('  var FQ_BOLUM_AD = ', '') + ' };' +
    ';return {bvKur,ndKur,ndBulgu,bvBulgu,akBulgu,akHesap,akSatir,ndIstek,ak2Bulgu};')(arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
};
const K = kur(INK);
const NOT40 = 'The presenter explains the idea with one short example and links it to the previous slide for the audience.';
const mini = (KK, not, konu, slides, ek = {}) => { const d = Object.assign({ lang: 'en', title: konu, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, ek); d.butunluk = KK.bvKur(not); KK.ndKur(d.butunluk, konu, not); return d; };
/* #95-R2 §6: not asetatı anlatmalı; genel NOT40 artık yalnız ilgisiz not karşı örneğidir. Varsayılan not başlığı ve gövdeyi anlatır. */
const sl = (h, govde, ek = {}) => Object.assign({ id: 's' + Math.random().toString(36).slice(2, 7), lay: 'list', notes: 'The presenter explains ' + h + ' here: ' + String(govde).split('\n')[0].slice(0, 120) + '.', els: [{ id: 'h', type: 'h', text: h }, { id: 'u', type: 'ul', text: govde }] }, ek);
const refs = () => ({ id: 'r', lay: 'refs', notes: '', els: [{ id: 'h', type: 'h', text: 'References' }, { id: 'u', type: 'ul', text: '[1] CDC. Screening basics. https://cdc.gov/x\n[2] NIH. PPV. https://nih.gov/y' }] });
const scm = (KK, d) => { const b = []; KK.ndBulgu(d, b); return b.filter((z) => z.code === 'SECTION_CONTENT_MISSING').map((z) => z.why || z.message || ''); };

/* ---------- Financial ---------- */
const FIN_NOT = 'Include return on equity, operating margin, marginal cost, compound interest, worked examples and common calculation errors.';
const finDeste = (KK, ek) => mini(KK, FIN_NOT, 'Financial Ratios and Financial Formulas for Business Analysis', [
  sl('Profitability Ratios and Operating Margin Mechanics', 'Operating margin equals operating income divided by revenue and shows core profitability'),
  sl('Return on Equity Mechanics and DuPont Breakdown', 'Return on equity equals net income divided by average shareholder equity across the period'),
  sl('Time Value of Money and Compound Interest Formulas', 'Compound interest grows a deposit as FV = PV × (1 + r)^n over n periods'),
  sl('Break-Even Analysis, Marginal Cost, and Decision Takeaways', 'Contribution margin per unit covers fixed costs; break-even units equal fixed costs divided by contribution margin')].concat(ek || []).concat([refs()]));
test('B1 ndIstek: "return on equity" bileşik ad; dört konu ayrı öğe, hiçbiri ötekinin zorunlu ayrıntısı değil', () => {
  const B = K.ndKur({}, 'x', FIN_NOT).istekBolum;
  assert.deepEqual(B.map((q) => q.ad), ['return on equity', 'operating margin', 'marginal cost', 'compound interest', 'worked examples', 'common calculation errors']);
  B.forEach((q) => assert.deepEqual(q.zor, [], q.ad + ' zorunlu ayrıntı taşımamalı'));
});
test('B2 Financial destesi: ROE asetatına yanlış ayrıntı yüklenmez; gerçek eksikler (marginal cost tanımı, işlenmiş örnek, hesap hataları) kalır', () => {
  const w = scm(K, finDeste(K));
  assert.ok(!w.some((x) => /return/i.test(x)), 'ROE için bulgu yok: ' + w.join(' | '));
  assert.ok(!w.some((x) => /operating margin|compound interest/i.test(x)), 'operating margin ve compound interest kendi asetatlarında var');
  assert.ok(w.some((x) => /worked examples/.test(x) && /girdi, işlem ve sonucu/.test(x)), 'işlenmiş örnek eksik: ' + w.join(' | '));
  assert.ok(w.some((x) => /common calculation errors/.test(x)), 'hesap hataları eksik');
  assert.ok(w.some((x) => /marginal cost.*gövde onu anlatmıyor/.test(x)), 'marginal cost başlıkta, gövdede contribution margin (FQ07): ' + w.join(' | '));
  const tamam = scm(K, mini(K, FIN_NOT, 'x', [sl('Break-Even Analysis, Marginal Cost, and Decision Takeaways', 'Marginal cost is the extra cost of producing one more unit; compare it with marginal revenue before expanding output')]));
  assert.ok(!tamam.some((x) => /marginal cost/.test(x)), 'gövde marginal cost anlatınca bulgu yok');
});
test('B3 Financial: işlenmiş örnek (girdi + işlem + sonuç) eklenince örnek bulgusu kalkar; yalnız sayı listesi örnek sayılmaz', () => {
  const tek = scm(K, finDeste(K, [sl('Practice', 'Rates were 5%, 8% and 12% in three years')]));
  assert.ok(tek.some((x) => /worked examples/.test(x)), 'sayı listesi örnek değildir');
  /* #95-R2 §6 (bilinçli beklenti değişikliği): hesabı tutan tek satır artık bütün örnek değildir; formül/yöntem ve yorum da istenir */
  const yarim = scm(K, finDeste(K, [sl('Worked example: NPV', 'Initial outlay 1,000; cash flows 600 and 600 at 10%: NPV = 600 / 1.1 + 600 / 1.21 − 1,000 = 41.3')]));
  assert.ok(yarim.some((x) => /worked examples.*örnekte eksik: formül\/yöntem.*yorum/.test(x)), yarim.join(' | '));
  const iyi = scm(K, finDeste(K, [sl('Worked example: NPV', 'Inputs: C0 = 1,000; CF1 = 600; CF2 = 600; r = 10%\nNPV = Σ CF_t / (1 + r)^t − C0\nNPV = 600 / 1.1 + 600 / 1.21 − 1,000 = 41.3\nNPV is positive, so the project adds value at a 10% cost of capital.')]));
  assert.ok(!iyi.some((x) => /worked examples/.test(x)), iyi.join(' | '));
});

/* ---------- Medical ---------- */
const MED_NOT = 'Include mathematical formulas, worked numerical examples, reliable references and speaker notes.';
const medDeste = (KK, ek, o = {}) => mini(KK, MED_NOT, 'Interpreting Medical Screening Results', [
  sl('Defining Sensitivity and Specificity in Diagnostics', 'Sensitivity = TP ÷ (TP + FN); specificity = TN ÷ (TN + FP)', o.notsuz ? { notes: '' } : {}),
  sl('Positive and Negative Predictive Values', 'PPV = TP ÷ (TP + FP) and NPV = TN ÷ (TN + FN) depend on prevalence', o.notsuz ? { notes: '' } : {}),
  sl('Prevalence and Predictive Values', 'At 1% prevalence a test with 95% sensitivity and 95% specificity gives a much lower PPV', o.notsuz ? { notes: '' } : {})].concat(ek || []).concat(o.refsiz ? [] : [refs()]));
test('B4 Medical: formül, kaynakça ve not varken yanlış "başlığı eşleşen asetat yok" çıkmaz; işlenmiş örnek gerçekten yoksa söylenir', () => {
  const w = scm(K, medDeste(K));
  assert.ok(!w.some((x) => /mathematical formulas|reliable references|speaker notes/.test(x)), w.join(' | '));
  assert.equal(w.length, 1); assert.match(w[0], /worked numerical examples.*girdi, işlem ve sonucu/);
  const iyi = scm(K, medDeste(K, [sl('Worked example', 'Of 10,000 people at 1% prevalence: TP = 95, FP = 495\nPPV = TP ÷ (TP + FP) = 95 ÷ (95 + 495) = 16.1%\nSo only about one positive in six has the disease.')]));
  assert.deepEqual(iyi, []);
  const yorumsuz = scm(K, medDeste(K, [sl('Worked example', 'Of 10,000 people at 1% prevalence: TP = 95, FP = 495, PPV = 95 ÷ (95 + 495) = 16.1%')]));
  assert.ok(yorumsuz.some((x) => /örnekte eksik: formül\/yöntem, yorum$/.test(x)), yorumsuz.join(' | '));
});
test('B5 Medical: çıktı özellikleri kendi yerinde gerçekten yoksa bulgu (not yok, kaynakça yok, formül yok)', () => {
  const w = scm(K, medDeste(K, [], { notsuz: true, refsiz: true }));
  assert.ok(w.some((x) => /speaker notes.*konuşmacı notu yok/.test(x)), w.join(' | '));
  assert.ok(w.some((x) => /reliable references.*kaynakça yok/.test(x)), w.join(' | '));
  const f = mini(K, 'Include formulas and speaker notes.', 'x', [sl('Intro', 'Screening tests help find disease early in people without symptoms today')]);
  assert.ok(scm(K, f).some((x) => /formulas.*görünür formül yok/.test(x)));
});
test('B6 SECTION_DROPPED: ekranda ham kök ("sınırl") değil deste dilinde bölüm adı; .eksik ham anahtar kalır (son QA eşlemesi)', () => {
  const d = medDeste(K); d.butunluk = K.bvKur('Include limitations and speaker notes.');
  const b = []; K.bvBulgu(d, b); const z = b.find((x) => x.code === 'SECTION_DROPPED');
  assert.ok(z, 'sınırlılıklar gerçekten yok: bulgu kalmalı'); assert.match(z.why || z.message, /limitations/); assert.ok(!/sınırl(?!ılık)/.test(z.why || z.message));
  assert.deepEqual(z.eksik, ['sınırl']);
});
test('B7 korunan davranış: "a matrix comparing two options on cost, risk and speed" hâlâ ölçüt listesi (#81-R1 D2)', () => {
  const B = K.ndKur({}, 'x', 'Include methods, effect sizes as reported and a matrix comparing two options on cost, risk and speed.').istekBolum;
  assert.deepEqual(B.map((q) => q.ad), ['methods', 'effect sizes as reported', 'matrix']); assert.deepEqual(B[2].zor, ['cost', 'risk', 'speed']);
});
test('B8 TR karşı örnek: "özkaynak kârlılığı, faaliyet marjı ve bileşik faiz olsun" ayrı konular; "maliyet açısından seçenek tablosu" ölçüt açar', () => {
  assert.deepEqual(K.ndKur({}, 'x', 'Özkaynak kârlılığı, faaliyet marjı ve bileşik faiz olsun.').istekBolum.map((q) => q.zor.length), [0, 0, 0]);
  const T = K.ndKur({}, 'x', 'Giriş, seçenekleri karşılaştıran tablo maliyet açısından, risk ve süre olsun.').istekBolum;
  assert.ok(T.length >= 2);
});

/* ---------- mutasyonlar ---------- */
test('M1 ölçüt başı denetimi kaldırılırsa B1 düşer (eski "return" + üç ayrıntı)', () => {
  const KM = kur(degis(INK, 'return !!pm0 && ND_KAP.test(s.slice(0, pm0.index + pm0[0].length));', 'return !!pm0;'));
  const B = KM.ndKur({}, 'x', FIN_NOT).istekBolum; assert.ok(B.some((q) => q.zor.length > 0));
});
test('M2 çıktı özelliği yolu kaldırılırsa B4 düşer (formül/kaynakça/not başlık arar)', () => {
  const KM = kur(degis(INK, 'var ct = ndCikti(q0 && q0.ad); if (ct) { ndCiktiBulgu(ct, q0, sl, d, add); return; }', ''));
  assert.ok(scm(KM, medDeste(KM)).some((x) => /speaker notes|reliable references/.test(x)));
});
test('M3 etiket eşlemesi kaldırılırsa B6 ham kök gösterir', () => {
  const KM = kur(degis(INK, "'istenen bölüm yok: ' + eksAd.join(', ')", "'istenen bölüm yok: ' + eks.join(', ')"));
  const d = medDeste(KM); d.butunluk = KM.bvKur('Include limitations and speaker notes.'); const b = []; KM.bvBulgu(d, b);
  assert.match(b.find((x) => x.code === 'SECTION_DROPPED').why, /sınırl$/);
});

test('M4 çok konulu başlık ifade kuralı kaldırılırsa FQ07 (marginal cost) kaçar', () => {
  /* MASTER V3 FIX-01: ifade kuralının koşulu ndCokKonu(bas) oldu ("ve/and" ile biten boyut listesi çok konu sayılmaz); mutasyon aynı kuralı kaldırır */
  const KM = kur(degis(INK, "if (q.kok.length >= 2 && ndCokKonu(bas, q.ad) && !ndIfadeVar(govde, q.ad)", 'if (false'));
  assert.ok(!scm(KM, finDeste(KM)).some((x) => /marginal cost/.test(x)));
});

/* ---------- F: Gemini yazım istemi (yalnız YZ_DOGRULUK; Groq istemi token-nötr) ---------- */
test('F1 genel öğretim kuralları yalnız Gemini bloğunda, birer kez: not = tablonun yönü, işlenmiş örnek = girdi + işlem + sonuç, "yok" ≠ 0 / farklı ölçü, örneklem ≠ bulgu', () => {
  const SRV = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/sunum-research/index.ts'), 'utf8').replace(/\r\n/g, '\n');
  const a = SRV.indexOf('const YZ_DOGRULUK = `'), b = SRV.indexOf('`;', a + 25);
  ['never swapping what rows and columns stand for', 'shows its inputs, the operation and the result on the slide', 'is never written as 0', 'never its finding'].forEach((k) => {
    const i = SRV.indexOf(k); assert.ok(a > 0 && i > a && i < b, k + ' YZ_DOGRULUK içinde'); assert.equal(SRV.split(k).length, 2, k + ' bir kez'); });
  assert.ok(!/Medical|Financial|Rönesans|Güneş|Renaissance/.test(SRV.slice(a, b)), 'konu adı yok');
});

/* ---------- #95-R1 §7: kısayollar yetmez (not yarısı, örnek biçimi, kaynakça varlığı) ---------- */
const istekD = (not, slides, ek) => mini(K, not, 'Screening tests', slides, ek);
test('R1-7a notlar istendiyse HER içerik asetatında not olmalı (önce yarıdan fazlası eksikse bulgu); hepsi varsa bulgu yok', () => {
  const N = 'Include speaker notes and a worked example.';
  let d = istekD(N, [sl('Sensitivity', 'Sensitivity is the share of sick people with a positive test.'), sl('Specificity', 'Specificity is the share of healthy people with a negative test.'), sl('Worked example', 'PPV = 90 / (90 + 10) = 0.90', { notes: '' })]);
  assert.ok(scm(K, d).some((w) => /1\/3 içerik asetatında konuşmacı notu yok/.test(w)), JSON.stringify(scm(K, d)));
  d = istekD(N, [sl('Sensitivity', 'Sensitivity is the share of sick people with a positive test.'), sl('Worked example', 'PPV = 90 / (90 + 10) = 0.90')]); assert.ok(!scm(K, d).some((w) => /konuşmacı notu/.test(w)), JSON.stringify(scm(K, d)));
});
test('R1-7b işlenmiş örnek: biçim yetmez, hesap TUTMALI (PPV 90/(90+40) = 0.80 yanlış); doğru hesap (PPV, NPV, TR ondalık) kabul; sayısız biçim "doğrulanamadı"', () => {
  const N = 'Include speaker notes and a worked example.';
  /* #95-R2 §6: hesap kararı bileşen kararından ayrı sınanır (tek satırlık doğru hesap artık "örnekte eksik: formül/yöntem, …" alır; burada yalnız hesap) */
  const w = (b) => scm(K, istekD(N, [sl('Worked example', b)])).filter((x) => /example/.test(x) && !/örnekte eksik/.test(x));
  assert.match(w('PPV = 90 / (90 + 40) = 0.80')[0] || '', /örnekteki hesap tutmuyor/);
  assert.deepEqual(w('PPV = 90 / (90 + 10) = 0.90'), []); assert.deepEqual(w('NPV = -1000 + 600/1.1 + 600/1.21 = 41.32'), []); assert.deepEqual(w('PPV = 90 / (90 + 10) = 90%'), [], 'yüzde ↔ oran');
  assert.match(w('From 90 true positives and 10 false positives we get 3 → PPV')[0] || '', /doğrulanamadı|örnek yok/);
  assert.equal(K.akHesap('-1.000 + 600/1,1 + 600/1,21', false).toFixed(2), '41.32', 'TR binlik + ondalık');
  assert.equal(K.akHesap('constructor(1) + 2'), null); assert.equal(K.akHesap('1 / 0'), null); assert.equal(K.akHesap('2 + x'), null); assert.equal(K.akHesap('42'), null, 'işlem yoksa ifade değil');
});
test('R1-7c "güvenilir kaynak" istendiyse kaynakça varlığı yetmez: güvenilir listede ya da DOI\'li en az bir kaynak; yoksa bulgu', () => {
  const N = 'Include reliable references and speaker notes.', S = [sl('Sensitivity', 'Sensitivity is the share of sick people with a positive test.'), refs()];
  let d = istekD(N, S, { kaynaklar: [{ sid: 'w1', n: 1, url: 'https://blog.example.com/x', kalite: { guvenilir: null } }] }); assert.ok(scm(K, d).some((x) => /güvenilir listedeki kaynağa/.test(x)), JSON.stringify(scm(K, d)));
  d = istekD(N, S, { kaynaklar: [{ sid: 'w1', n: 1, url: 'https://www.cdc.gov/x', kalite: { guvenilir: true } }] }); assert.ok(!scm(K, d).some((x) => /güvenilir listede/.test(x)));
  d = istekD('Include references and speaker notes.', S, { kaynaklar: [{ sid: 'w1', n: 1, url: 'https://blog.example.com/x', kalite: { guvenilir: null } }] }); assert.ok(!scm(K, d).some((x) => /güvenilir listede/.test(x)), 'sıfatsız istekte nitelik aranmaz');
});
test('R2-6a güvenilir kaynak ORANI: tek güvenilir kaynak yetmez (temel sayılı iddiaların yarısı); DOI tek başına "reliable" değildir, "academic" isteğinde sayılır', () => {
  const K4 = [{ sid: 'w1', n: 1, url: 'https://www.cdc.gov/x', kalite: { guvenilir: true } }, { sid: 'w2', n: 2, url: 'https://blog.a.com/x', kalite: { guvenilir: null } }, { sid: 'w3', n: 3, url: 'https://blog.b.com/x', kalite: { guvenilir: null } }, { sid: 'w4', n: 4, url: 'https://doi.org/10.1/x', doi: '10.1/x', kalite: { guvenilir: null } }];
  const S = (a) => [sl('Prevalence', 'At 1% prevalence PPV falls to 16% [' + a[0] + ']\nSensitivity of 95% is common [' + a[1] + ']\nSpecificity of 90% adds false positives [' + a[2] + ']'), refs()];
  let w = scm(K, istekD('Include reliable references and speaker notes.', S([1, 2, 3]), { kaynaklar: K4 })); assert.ok(w.some((x) => /temel \(sayılı\) iddiaların 1\/3’i/.test(x)), 'tek güvenilir kaynak: ' + w.join(' | '));
  w = scm(K, istekD('Include reliable references and speaker notes.', S([1, 1, 2]), { kaynaklar: K4 })); assert.ok(!w.some((x) => /iddiaların/.test(x)), '2/3 yeterli: ' + w.join(' | '));
  w = scm(K, istekD('Include reliable references and speaker notes.', S([4, 4, 2]), { kaynaklar: K4 })); assert.ok(w.some((x) => /0\/3.*DOI tek başına güvenilirlik değil/.test(x)), 'DOI reliable değil: ' + w.join(' | '));
  w = scm(K, istekD('Include academic references and speaker notes.', S([4, 4, 2]), { kaynaklar: K4 })); assert.ok(!w.some((x) => /iddiaların/.test(x)), 'academic: DOI sayılır: ' + w.join(' | '));
});
test('v1.0-B ndIstek: numaralı bileşen listesinin giriş cümlesi ("Cover these components: (1) …") ve açıklama parçaları sahte konu olmaz (EN/TR); numarasız listede eski davranış aynı', () => {
  const EN = 'Create a 12-slide deck. Use only the sources. Cover these components: (1) Alpha mechanism: what it is and what it is not, and how it behaves. (2) Beta phase: first stage and inputs. (3) Gamma effect: outcomes and limits.';
  assert.deepEqual(K.ndIstek(EN), [], 'sahte konu üretildi: ' + JSON.stringify(K.ndIstek(EN).map((q) => q.ad)));
  assert.deepEqual(K.ndIstek('Şu bileşenleri kapsa: (1) Tanım: kavram nedir ve ne değildir. (2) Evre: hedef ve plan. (3) Sonuç: ölçülen çıktılar.'), []);
  assert.deepEqual(K.ndIstek('Include TCP, UDP and QUIC.').map((q) => q.ad.toLowerCase()), ['tcp', 'udp', 'quic'], 'numarasız liste eski gibi ayrılır');
  assert.deepEqual(K.ndIstek('Include a matrix and a timeline. (1) first (2) second.').map((q) => q.ad.toLowerCase()), ['matrix', 'timeline'], 'iki numara liste değildir; mevcut davranış');
});
test('R2-6b kavram düzeyi isteğin kendisinden: "Define X" tanım ister, adı geçmek yetmez; "Compare A and B" karşılaştırma; "explain how X works" mekanizma; not asetatı anlatmalı (TR/EN, konuya özgü kural yok)', () => {
  const B = K.ndIstek('Define sensitivity and specificity. Compare PPV and NPV. Include an explanation of lead-time bias.');
  assert.deepEqual(B.map((q) => [q.ad, q.seviye]), [['sensitivity', 'tanim'], ['specificity', 'tanim'], ['PPV', 'karsilastirma'], ['NPV', 'karsilastirma'], ['lead-time bias', 'mekanizma']]);
  assert.deepEqual(K.ndIstek('Duyarlılık ve özgüllüğü tanımla.').map((q) => q.seviye), ['tanim', 'tanim']);
  const N = 'Define sensitivity and specificity.';
  let w = scm(K, istekD(N, [sl('Sensitivity and specificity', 'Sensitivity and specificity appear in every screening programme and in many guideline documents')])); assert.ok(w.some((x) => /tanımı yok/.test(x)), 'yalnız adı geçiyor: ' + w.join(' | '));
  w = scm(K, istekD(N, [sl('Sensitivity and specificity', 'Sensitivity is the share of sick people who test positive; specificity is the share of healthy people who test negative')])); assert.deepEqual(w, []);
  w = scm(K, istekD('Compare PPV and NPV.', [sl('PPV and NPV', 'PPV is the chance that a positive result is true and NPV is the chance that a negative result is true in practice')])); assert.ok(w.some((x) => /karşılaştırma yok/.test(x)), w.join(' | '));
  w = scm(K, istekD('Compare PPV and NPV.', [sl('PPV and NPV', 'PPV falls as prevalence drops, whereas NPV rises when the disease becomes rarer in the population')])); assert.deepEqual(w, []);
  const ilg = istekD('Include speaker notes and references.', [sl('Sensitivity', 'Sensitivity is the share of sick people with a positive test.', { notes: NOT40 })]);
  assert.ok(scm(K, ilg).some((x) => /notu asetatı anlatmıyor/.test(x)), 'ilgisiz not');
});
test('R3-10a (§10) karşılaştırma: ortak ölçütlü tablosuz metin karşılaştırmadır; karşılaştırılan öğeyi taşımayan ilgisiz tablo karşılaştırma DEĞİLDİR; öğeleri satır satır veren tablo karşılaştırmadır', () => {
  const N = 'Compare PPV and NPV.', ilgisiz = { id: 't', type: 'table', table: { headers: ['Year', 'Clinic visits'], rows: [['2020', '10'], ['2021', '12']] } }, ilgili = { id: 't', type: 'table', table: { headers: ['Measure', 'Changes with prevalence'], rows: [['PPV', 'falls when the disease is rare'], ['NPV', 'rises when the disease is rare']] } };
  const govde = 'PPV is the chance that a positive result is true and NPV is the chance that a negative result is true in practice';
  assert.deepEqual(scm(K, istekD(N, [sl('PPV and NPV', 'On prevalence, PPV falls while NPV rises; on cost of a false result, PPV matters more for invasive follow-up than NPV does')])), [], 'tablosuz ortak ölçütlü karşılaştırma geçerli');
  const s1 = sl('PPV and NPV', govde); s1.els.push(ilgisiz); assert.ok(scm(K, istekD(N, [s1])).some((x) => /karşılaştırma yok/.test(x)), 'ilgisiz tablo karşılaştırma sayıldı');
  const s2 = sl('PPV and NPV', govde); s2.els.push(ilgili); assert.deepEqual(scm(K, istekD(N, [s2])), [], 'öğeleri taşıyan tablo karşılaştırmadır');
  const KM = kur(degis(INK, '&& ogeVar(e); })) return true;', '; })) return true;')); const s3 = sl('PPV and NPV', govde); s3.els.push(ilgisiz);
  assert.deepEqual(scm(KM, istekD(N, [s3])), [], 'mutasyon: öğe şartı kalkınca ilgisiz tablo yine karşılaştırma sayılır (test ısırıyor)');
});
test('R2-6c formülün varlığı doğruluğu değildir: yarım formül ya da akademik denetimin eksik dediği NPV formülü istek karşılamaz', () => {
  const N = 'Include formulas and references.';
  let w = scm(K, istekD(N, [sl('Formulas', 'PPV = TP / (TP + FP)')])); assert.ok(!w.some((x) => /formulas/.test(x)), w.join(' | '));
  w = scm(K, istekD(N, [sl('Formulas', 'PPV = TP / (TP + FP')])); assert.ok(w.some((x) => /formül eksik ya da yanlış/.test(x)), 'açık parantez: ' + w.join(' | '));
  w = scm(K, istekD(N, [sl('Formulas', 'NPV = Σ CF_t / (1 + r)^t')])); assert.ok(w.some((x) => /formül eksik ya da yanlış/.test(x)), 'C0 eksik: ' + w.join(' | '));
});
/* ---------- #95-R1 §8: deterministik akademik denetim (akBulgu) ---------- */
const ak = (slides, lang = 'en') => { const b = []; K.akBulgu({ lang, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, b); return b.map((z) => z.code + '@' + z.slide + ': ' + z.why); };
const tb = (H, R, notes) => ({ id: 'm', lay: 'table', notes, els: [{ id: 'h', type: 'h', text: 'Confusion matrix' }, { id: 't', type: 'table', table: { headers: H, rows: R } }] });
test('R1-8a karışıklık matrisi yönü tablodan çıkarılır: not satır/sütunu ters anlatırsa NOTES_FACT_CONFLICT; doğru anlatırsa ya da tablo sınıflanamazsa bulgu yok (TR/EN)', () => {
  const H = ['', 'Disease present', 'Disease absent'], R = [['Test positive', '90', '40'], ['Test negative', '10', '860']];
  assert.match(ak([tb(H, R, 'Rows show the actual disease status and columns show the test result.')]).join(), /NOTES_FACT_CONFLICT@2/);
  assert.deepEqual(ak([tb(H, R, 'Rows show the test result; columns show the true disease status.')]), []);
  assert.match(ak([tb(['', 'Hastalık var', 'Hastalık yok'], [['Test pozitif', '90', '40'], ['Test negatif', '10', '860']], 'Satırlar gerçek hastalık durumunu gösterir.')], 'tr').join(), /NOTES_FACT_CONFLICT@2: not matrisin yönünü ters/);
  assert.deepEqual(ak([tb(['', 'A', 'B'], [['X', '1', '2']], 'Rows show the actual disease status.')]), [], 'sınıflanamayan tablo');
});
test('R1-8b NPV formülü eksiksiz olmalı (iskonto çarpanı + başlangıç yatırımı); marjinal maliyet ↔ katkı payı tanımı karışmamalı; işlenmiş örnek hesabı tutmalı', () => {
  assert.match(ak([sl('NPV', 'NPV = Σ CF_t / (1 + r)^t')]).join(), /CALCULATION_MISMATCH@2: NPV formula is incomplete: missing initial investment/);
  assert.match(ak([sl('NPV', 'NPV = Σ CF_t / (1 + r) − C0')]).join(), /discount factor/);
  assert.deepEqual(ak([sl('NPV', 'NPV = Σ CF_t / (1 + r)^t − C0')]), []);
  assert.deepEqual(ak([sl('Negative predictive value', 'NPV = TN / (TN + FN)')]), [], 'tıpta NPV = negatif prediktif değer (93-kurgu C3 yanlış pozitifi)'); assert.deepEqual(ak([sl('NPV', 'NPV = true negatives / (true negatives + false negatives)')]), []);
  assert.match(ak([sl('Costs', 'Marginal cost = selling price − variable cost per unit')]).join(), /METRIC_MISLABELED@2: marginal cost is defined as price − variable cost/);
  assert.deepEqual(ak([sl('Costs', 'Contribution margin = price − variable cost per unit\nMarginal cost = ΔTC / ΔQ')]), []);
  assert.match(ak([sl('Örnek', 'NBD = −1.000 + 600/1,1 + 600/1,21 = 50,00')], 'tr').join(), /CALCULATION_MISMATCH@2: işlenmiş örnek tutmuyor/);
  assert.deepEqual(ak([sl('Örnek', 'NBD = −1.000 + 600/1,1 + 600/1,21 = 41,32')], 'tr'), []);
});
test('R1-8c örneklem büyüklüğü bulgu değildir: bulgu asetatında yalnız örneklem sayısı → CLAIM_SCOPE_TOO_BROAD; ölçülen sonuçla birlikte ya da yöntem asetatında bulgu yok', () => {
  assert.match(ak([sl('Findings', 'The study included 135 participants.')]).join(), /CLAIM_SCOPE_TOO_BROAD@2: sample size \(135\)/);
  assert.deepEqual(ak([sl('Findings', 'Of 135 participants, 62% reported improvement.')]), []);
  assert.deepEqual(ak([sl('Method', '135 participants were surveyed online.')]), []);
  assert.match(ak([sl('Bulgular', 'Çalışmaya 135 katılımcı dahil edildi.')], 'tr').join(), /örneklem büyüklüğü \(135\)/);
});
test('R1-8M bağlantı: qaIcerik akBulgu\'yu çağırır (typeof korumalı); ndOrnekVar biçimle değil hesapla karar verir', () => {
  assert.match(INK, /p0 \+= typeof akBulgu === 'function' \? akBulgu\(d, out\.bulgu\) : 0;/);
  assert.match(INK, /var ndOrnekVar = function \(s, en\) \{ return ndOrnekDurum\(s, en\) === 'dogru'; \};/);
});

/* ---------- #95-R2 §7: akademik bulgunun güvenli onarım yükü (fix) ---------- */
const akF = (slides, lang = 'en') => { const b = []; K.akBulgu({ lang, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, b); return b; };
test('R2-7a hesap yükü: girdiden yeniden hesaplanan sonuç asetattaki biçimle (ondalık, ayraç, binlik, yüzde); ayrıştırılamayan eşitlik sınanmaz', () => {
  let f = akF([sl('Worked example', 'PPV = 90 / (90 + 40) = 0.80')])[0].fix; assert.deepEqual([f.ak, f.eski, f.yeni], ['hesap', '0.80', '0.69']);
  f = akF([sl('Örnek', 'NBD = −1.000 + 600/1,1 + 600/1,21 = 50,00')], 'tr')[0].fix; assert.deepEqual([f.eski, f.yeni], ['50,00', '41,32']);
  f = akF([sl('Worked example', 'PPV = 90 / (90 + 40) = 80%')])[0].fix; assert.equal(f.yeni, '69', 'yüzde biçimi korunur');
  f = akF([sl('Big', 'Revenue = 1,200 × 3 = 3,000')])[0].fix; assert.equal(f.yeni, '3,600', 'binlik ayracı korunur');
  assert.equal(akF([sl('Two', 'x = 2 + 2 = 5, y = 3 + 3 = 7')])[0].fix.eski, '7', 'ayrıştırılamayan eşitlik ("5, y") sınanmaz; yalnız tutmayan çift onarılır');
});
test('R2-7b matris yükü: not cümlesi tablonun KENDİ etiketleriyle yeniden yazılır (yeni olgu yok); NPV ve marjinal maliyet yükü anlam seçimi (onaylı tür)', () => {
  const H = ['', 'Disease present', 'Disease absent'], R = [['Test positive', '90', '40'], ['Test negative', '10', '860']];
  let f = akF([tb(H, R, 'Rows show the actual disease status and columns show the test result. Prevalence matters.')])[0].fix;
  assert.equal(f.ak, 'matris'); assert.equal(f.cumle, 'Rows show the actual disease status and columns show the test result.');
  assert.equal(f.yeni, 'Rows show the test result (Test positive / Test negative) and columns show the actual condition (Disease present / Disease absent).');
  f = akF([sl('NPV', 'NPV = Σ CF_t / (1 + r)^t')])[0].fix; assert.deepEqual([f.ak, f.yeni], ['npv', 'NPV = Σ CF_t / (1 + r)^t − C0']);
  f = akF([sl('Costs', 'Marginal cost = selling price − variable cost per unit')])[0].fix; assert.deepEqual([f.ak, f.yeni], ['marj', 'Contribution margin per unit = selling price − variable cost per unit']);
  assert.equal(akF([sl('Findings', 'The study included 135 participants.')])[0].fix, undefined, 'örneklem bulgusunun güvenli onarımı yok (anlam)');
});

/* ---------- #95-R2 §7 AKADEMİK-2: canlı v94 Güneş G06/G07/G09, ML L05/L06/L07, belge sadakati ---------- */
const ak2 = (slides, ek = {}, lang = 'tr') => { const b = []; K.ak2Bulgu(Object.assign({ lang, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, ek), b); return b.map((z) => z.code + '@' + z.slide + ': ' + z.why); };
const tbl = (h, H, R, ek = {}) => Object.assign({ id: 't' + Math.random().toString(36).slice(2, 6), lay: 'table', notes: 'Not.', els: [{ id: 'h', type: 'h', text: h }, { id: 'tb', type: 'table', table: { headers: H, rows: R } }] }, ek);
test('R2-7c Güneş G06: sayısal sütunda "YOK/Bulunmuyor" → ZERO_FOR_MISSING; tablo "kaynak" sütunu ↔ atıf uyuşmuyorsa METRIC_SOURCE_MISMATCH; doğru tablo temiz', () => {
  const KY = { kaynaklar: [{ n: 1, sid: 'w1', baslik: 'TEİAŞ kurulu güç raporu', site: 'teias.gov.tr', url: 'https://teias.gov.tr/x' }, { n: 2, sid: 'w2', baslik: 'Ulusal Enerji Planı 2022', site: 'enerji.gov.tr', url: 'https://enerji.gov.tr/p' }] };
  const yanlis = tbl('Depolama kapasitesi [1]', ['Kalem', 'Kapasite', 'Kaynak'], [['Pompaj depolama', 'Bulunmuyor', 'Ulusal Enerji Planı'], ['Batarya (mevcut)', '0,2 GW', 'Ulusal Enerji Planı']]);
  const w = ak2([yanlis], KY); assert.ok(w.some((x) => /^ZERO_FOR_MISSING@2: .*Bulunmuyor/.test(x)), w.join(' | ')); assert.ok(w.some((x) => /^METRIC_SOURCE_MISMATCH@2: .*Ulusal Enerji Planı.*\[1\]/.test(x)), w.join(' | '));
  const dogru = tbl('Depolama kapasitesi [2]', ['Kalem', 'Kapasite', 'Kaynak'], [['Pompaj depolama', 'veri yok (raporlanmamış)', 'Ulusal Enerji Planı'], ['Batarya (mevcut)', '0,2 GW', 'Ulusal Enerji Planı']]);
  assert.deepEqual(ak2([dogru], KY), [], 'açıklamalı veri yok + doğru atıf temiz');
  /* #95-R2 §11 karşı örnek (belge destesi): açık eksik işareti "—"/"veri yok"/"n/a" doğru gösterimdir, bulgu değil; belirsiz "yok" bulgudur */
  ['—', 'veri yok', 'n/a', '-'].forEach((c) => assert.deepEqual(ak2([tbl('Bulgular [1]', ['Ölçüt', 'Uzaktan', 'Ofis'], [['Haftalık iş', '23', '21'], ['Gecikme bildirimi', '%58', c]])], KY).filter((x) => /^ZERO_FOR_MISSING/.test(x)), [], c));
  assert.ok(ak2([tbl('Bulgular [1]', ['Ölçüt', 'Uzaktan', 'Ofis'], [['Haftalık iş', '23', '21'], ['Gecikme bildirimi', '%58', 'yok']])], KY).some((x) => /^ZERO_FOR_MISSING/.test(x)), 'belirsiz "yok" yine bulgu');
});
test('R2-7d Güneş G07: aynı sütunda lisans/hedef/kurulu ve üretim/depolama → CLAIM_SCOPE_TOO_BROAD; aynı durumlu tek ölçü sütunu temiz; G09 toplam ile başka toplamın payı yan yana → VISUAL_DATA_MISMATCH; dönemsiz tasarruf → SERIES_PERIOD_MISSING', () => {
  const g07 = tbl('Depolama ve güneş', ['Kalem', 'Güç'], [['Depolamalı GES/RES önlisans', '33 GW'], ['Hibrit güneş (kurulu)', '3,5 GW'], ['2030 batarya hedefi', '2,1 GW']]);
  let w = ak2([g07]); assert.ok(w.some((x) => /^CLAIM_SCOPE_TOO_BROAD@2: .*farklı durumlar \((?=.*lisans)(?=.*hedef)(?=.*kurulu)/.test(x) && /üretim gücü ile depolama/.test(x)), w.join(' | '));
  const iyi = tbl('Kurulu güç', ['Kaynak türü', 'Kurulu güç'], [['Güneş (kurulu)', '19,8 GW'], ['Rüzgâr (kurulu)', '12,4 GW']]); assert.deepEqual(ak2([iyi]), []);
  const g09 = { id: 'g', lay: 'chart', notes: '', els: [{ id: 'h', type: 'h', text: 'Tasarruf' }, { id: 'c', type: 'chart', chart: { labels: ['Toplam tasarruf', 'Güneşin payı'], series: [{ name: 'milyar TL', values: [15, 5.4] }] } }, { id: 'u', type: 'ul', text: 'Toplam tasarruf 15 milyar TL oldu.' }] };
  w = ak2([g09]); assert.ok(w.some((x) => /^VISUAL_DATA_MISMATCH@2/.test(x)), w.join(' | ')); assert.ok(w.some((x) => /^SERIES_PERIOD_MISSING@2/.test(x)), w.join(' | '));
  const g09b = { id: 'g', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Tasarruf' }, { id: 'u', type: 'ul', text: '2019–2023 döneminde toplam tasarruf 15 milyar TL oldu.' }] }; assert.deepEqual(ak2([g09b]), [], 'dönemli tasarruf temiz');
});
test('R2-7e ML L05/L06/L07: kaynakta "X … training/optimization method" iken X sınıflandırıcı tablosunda → METRIC_SOURCE_MISMATCH; bağlamsız "en yüksek doğruluk" ve "her durumda gerektirir" → CLAIM_SCOPE_TOO_BROAD; bağlamlı/olumlu karşı örnekler temiz (ada özgü kural yok)', () => {
  const KY = { kaynaklar: [{ n: 1, sid: 'w1', parca: [{ metin: 'Sequential minimal optimization (SMO) is an algorithm for solving the quadratic programming problem that arises during the training of support-vector machines.' }] }] };
  const tab = tbl('Classifier comparison', ['Algorithm', 'Accuracy'], [['SVM', '91%'], ['SMO', '89%'], ['Random Forest', '93%']]);
  let w = ak2([tab], KY, 'en'); assert.ok(w.some((x) => /^METRIC_SOURCE_MISMATCH@2: “SMO”/.test(x)), w.join(' | '));
  assert.deepEqual(ak2([tbl('Classifier comparison', ['Algorithm', 'Accuracy'], [['SVM (trained with SMO)', '91%'], ['Random Forest', '93%']])], KY, 'en'), [], 'doğru ilişki temiz');
  const KX = { kaynaklar: [{ n: 1, sid: 'w1', parca: [{ metin: 'Coordinate descent (CDX) is a method for optimizing smooth objectives.' }] }] };
  assert.ok(ak2([sl('Models', 'CDX is a classification algorithm used in practice.')], KX, 'en').some((x) => /^METRIC_SOURCE_MISMATCH@2: “CDX”/.test(x)), 'genel kural: başka ad');
  w = ak2([sl('SVM', 'SVM gives the highest accuracy on biomedical data.\nDeep learning always requires huge datasets and powerful hardware.')], {}, 'en');
  assert.ok(w.some((x) => /üstünlük|superlative/.test(x)) || w.some((x) => /^CLAIM_SCOPE_TOO_BROAD@2/.test(x)), w.join(' | '));
  assert.deepEqual(ak2([sl('SVM', 'In a 2019 benchmark study, SVM gave the highest accuracy on the UCI breast cancer dataset.\nDeep learning often benefits from large datasets.')], {}, 'en'), [], 'bağlamlı üstünlük + çekinceli genelleme temiz');
});
test('R2-7f belge sadakati: belgede "örneğin" diye verilen çalışmanın sayısı "Bulgular" asetatında ana sonuç gibi → CLAIM_SCOPE_TOO_BROAD; belgenin kendi bulgusu temiz', () => {
  const KY = { kaynaklar: [{ n: 1, sid: 'b1', parca: [{ metin: 'This review synthesises 42 trials. For example, one school study reported a 37% drop in absences. Across trials the pooled effect was 12%.' }] }] };
  const w = ak2([sl('Findings', 'Absences fell by 37% [1]')], KY, 'en'); assert.ok(w.some((x) => /^CLAIM_SCOPE_TOO_BROAD@2: .*example study/.test(x)), w.join(' | '));
  assert.deepEqual(ak2([sl('Findings', 'Across trials the pooled effect was 12% [1]')], KY, 'en'), []);
  assert.deepEqual(ak2([sl('Background', 'One school study reported a 37% drop in absences [1]')], KY, 'en'), [], 'bulgu asetatı değilse örnek anlatımı serbest');
});
test('R2-7M mutasyon: tablo durum/ölçü denetimi ve yöntem rolü kaldırılınca G07/L05 kaçar', () => {
  const m1 = INK.replace("            if (dk.length >= 2) neden.push(", "            if (false) neden.push(").replace("            if (depo && uret && (gu || ene)) neden.push(", "            if (false) neden.push(");
  const K1 = kur(m1), b1 = []; K1.ak2Bulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, tbl('x', ['Kalem', 'Güç'], [['GES önlisans', '33 GW'], ['2030 batarya hedefi', '2,1 GW']])] }, b1); assert.equal(b1.length, 0, 'mutasyon ısırmadı (G07)');
  const K2 = kur(INK.replace("    var opt = ak2Roller(desteMetin + '\\n' + kaynakMetin);", "    var opt = [];")), b2 = [];
  K2.ak2Bulgu({ lang: 'en', kaynaklar: [{ n: 1, parca: [{ metin: 'Sequential minimal optimization (SMO) is an algorithm for solving the problem that arises during the training of support-vector machines.' }] }], slides: [{ id: 'k', lay: 'cover', els: [] }, tbl('x', ['Algorithm', 'Accuracy'], [['SMO', '89%'], ['SVM', '91%']])] }, b2); assert.equal(b2.length, 0, 'mutasyon ısırmadı (L05)');
});

test('SF-P3 ndIstek: "and" + yeni istek fiili ikinci istek yan cümlesidir ("Explain delivery guarantees (…) and include a limitations section"); "limitations" teslim garantileri öğesine yapışmaz (SF canlı mimari sahte SECTION_CONTENT_MISSING). Fiilsiz and bölünmez; mutasyon: bölme kalkınca "limit" kökü yine yapışır', () => {
  const NOT = 'Show the components (producers, message broker, topics/queues, consumers, event store, API gateway) and the event flow in a diagram. Compare event-driven and request-response communication in a table. Explain delivery guarantees (at-most-once, at-least-once, exactly-once) and include a limitations section.';
  const dg = (k) => k.ndKur({}, 'Event-driven microservices architecture with a message broker', NOT).istekBolum.find((q) => /deliv/.test(q.ad));
  const q = dg(K); assert.ok(q, 'teslim garantileri öğesi var');
  assert.ok(!q.kok.some((x) => /^limit/.test(x)), 'limitations yapışmaz: ' + JSON.stringify(q.kok)); assert.deepEqual(q.zor, ['at-most-once', 'at-least-once', 'exactly-once']);
  const B = K.ndKur({}, 'x', NOT).istekBolum.map((x) => x.ad); assert.ok(B.some((x) => /^event-driven$/.test(x)) && B.some((x) => /request-response/.test(x)), 'Compare A and B iki öğe kalır: ' + JSON.stringify(B));
  const M = kur(INK.replace('|\\s+and\\s+(?=(?:include|add|cover|show|explain|define|compare|describe)\\s)/i).forEach(function (c) {', '/).forEach(function (c) {'));
  assert.ok(dg(M).kok.some((x) => /^limit/.test(x)), 'mutasyon: limitations yine yapışır');
});

test('SF-P4 çok konulu başlık kuralı (#95 B) eylem başlığına uygulanmaz: "Delivery Guarantees Balance System Performance and Correctness" konu listesi değil, gövde üç garantiyi adlarıyla anlatıyor → "başlık diyor ama gövde onu anlatmıyor" gerekçesi yok (SF canlı mimari; sözcük tabanlı mekanizma düzeyi ölçütü ayrı bir inceleme uyarısıdır ve kalabilir). #95 B listesi aynen: "Break-Even Analysis, Marginal Cost, and …" yine yakalanır; mutasyon: ad parametresi kalkarsa sahte bulgu geri gelir', () => {
  const NOT = 'Compare event-driven and request-response communication in a table. Explain delivery guarantees (at-most-once, at-least-once, exactly-once) and include a limitations section.';
  const dst = (KK) => mini(KK, NOT, 'Event-driven microservices architecture with a message broker', [
    sl('Delivery Guarantees Balance System Performance and Correctness', /* canlı destenin metni birebir */ 'At-most-once: Messages can vanish without retries, offering the highest throughput but requiring handlers to tolerate gaps\nAt-least-once: Messages are redelivered upon failure, ensuring zero message loss while requiring idempotent consumer handlers\nExactly-once: Advanced coordination and transactional APIs guarantee single processing, though adding operational complexity [2, 4, 5, 6]'),
    sl('Limitations and Trade-Offs of Event-Driven Microservices', 'Tracing asynchronous flows needs distributed tracing tools\nEventual consistency leaves replicas temporarily inconsistent')].concat([refs()]));
  const BAS = /delivery guarantees” diyor ama gövde onu anlatmıyor/;
  assert.ok(!scm(K, dst(K)).some((x) => BAS.test(x)), 'eylem başlığında sahte gerekçe yok: ' + JSON.stringify(scm(K, dst(K))));
  assert.ok(scm(K, finDeste(K)).some((x) => /marginal cost/.test(x)), '#95 B gerçek listesi hâlâ yakalanır');
  const KM = kur(degis(INK, "if (q.kok.length >= 2 && ndCokKonu(bas, q.ad) && !ndIfadeVar(govde, q.ad)", "if (q.kok.length >= 2 && ndCokKonu(bas) && !ndIfadeVar(govde, q.ad)"));
  assert.ok(scm(KM, dst(KM)).some((x) => BAS.test(x)), 'mutasyon: sahte gerekçe geri gelir');
});

summary();
