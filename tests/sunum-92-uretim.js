/* ==========================================================================
   ACADEX — #92 ÜRETİM ÖNCELİKLİ SUNUM KALİTESİ · ACADIA ONARIM (tests/sunum-92-uretim.js)

   NEDEN VAR (06.12.2026): canlı v91-R1'de üç deste (Rönesans 71, Güneş 75, Medical 64). Medical kurgusunda 7 içerik asetatının 5'i
   "fotoğraf + açıklama", 0 diyagram/tablo; PPV/NPV başlıklı asetatta NPV yoktu; gündem "Understanding False Positives" derken asetat
   "…False Positives and Negatives in Clinical Context"ti; aynı sayfa sayısı sorunu üç adla listeleniyordu; sayı taşımayan asetatlar
   "doğrulanmamış sayı" uyarısı alıyordu; hedef kapasite tablosu "üretim güç birimiyle yazılmış" diye, açıklanmış toplam destek paketi
   "hesap temeli yok" diye işaretleniyordu; Acadia toplu onarımı 25 önemli sorunun 8'ini çözüyordu. Kökler ve düzeltmeler ACADEX_92_RAPOR.md'de.

   Sunucu yanıtı ve fotoğraf adayları TAKLİTTİR: bu testler istemci planlayıcısının, denetim kurallarının, onarım zincirinin ve sunucunun
   deterministik parçalarının davranışını kanıtlar; canlı model/arama kalitesini KANITLAMAZ (yazım sözleşmesinin etkisi canlıda ölçülmedi).
   A: öğretim düzenleri (saf dilim, TR/EN) · B: gündem ve başlık vaadi (saf dilim) · E: sunucu (sözleşme, kaynak türü, görsel, sayfa bütçesi, sürüm)
   · C: gerçek Chrome + üretim hattı (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-92-uretim.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const zlib = require('node:zlib');
const { makeRunner, readSource, sliceDeclaration } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FX = (ad) => JSON.parse(read('tests/fixtures/sunum-91-' + ad + '.json'));

/* ---------- A: öğretim düzenleri (saf dilim) ---------- */
const spKur = (src) => new Function('arr', 'donustur', 'sayiCek', 'tabloGrafik', 'renderMmd', 'curLang',
  satir(src, '  var GUNDEM_RE = ') + '\n' + satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var gpOlcumSay = function', '  var gpSayi = function') +
  cut(src, '  var DUZENLER = [', '  var WF = ') + satir(src, '  var duzenOf = function') + '\n' +
  cut(src, '  var TZ_KART = ', '  var ISTEMCI_SURUM = ') + cut(src, '  var plTemiz = function', '  var fromLegacy = function') + cut(src, '  var TM_SUREC = ', '  var tmTamamla = function') +
  cut(src, '  /* ===================== #91 SEMANTİK PLANLAYICI', '  /* #91 son */') +
  ';return { spPlanla, spKarar, spGorunum, spDuzen, spNedenMetin, spCift, spMatris };')(
  arr, () => null, () => [], () => null, () => Promise.resolve(''), () => 'tr');
const SP = spKur(ink);
const serit = (t, b, o) => Object.assign({ k: 'list', t, b: b.slice() }, o || {});
const kap = () => ({ k: 'cover', t: 'Kapak', b: [] });
const CIFT_EN = ['PPV: the probability that a person with a positive result truly has the disease', 'NPV: the probability that a person with a negative result is truly free of the disease',
  'PPV: PPV = (true positives) ÷ (true positives + false positives)', 'NPV: NPV = (true negatives) ÷ (true negatives + false negatives) [2, 3]'];
const CIFT_TR = ['Duyarlılık: hasta kişilerin testte pozitif çıkma olasılığıdır', 'Özgüllük: sağlıklı kişilerin testte negatif çıkma olasılığıdır',
  'Duyarlılık: taramada hastayı kaçırmamak önemliyse öne çıkar', 'Özgüllük: gereksiz ileri tetkiki azaltmak önemliyse öne çıkar [1]'];
const MAT_EN = ['True Positive: the disease is present and the test is positive', 'False Positive: the disease is absent but the test is positive',
  'True Negative: the disease is absent and the test is negative', 'False Negative: the disease is present but the test is negative [4, 6]'];
const MAT_TR = ['Gerçek Pozitif: kişi hasta ve test pozitif', 'Yanlış Pozitif: kişi sağlıklı ama test pozitif', 'Gerçek Negatif: kişi sağlıklı ve test negatif', 'Yanlış Negatif: kişi hasta ama test negatif [2]'];

test('A1 tanım çifti TR = EN: iki kavramın "Ad: açıklama" maddeleri (tanım + formül) iki sütun olur; ad sütun başlığına taşınır, açıklama/formül/atıf birebir kalır', () => {
  [['Positive and Negative Predictive Values (PPV and NPV)', CIFT_EN, ['PPV', 'NPV'], true], ['Duyarlılık ve Özgüllük', CIFT_TR, ['Duyarlılık', 'Özgüllük'], false]].forEach(([t, b, H, en]) => {
    const S = [kap(), serit(t, b, { pv: [['a'], ['b'], ['c'], ['d']] })], y = SP.spPlanla(S, en);
    assert.equal(y.length, 1, t); assert.equal(S[1].k, 'two'); assert.deepEqual(S[1].heads, H); assert.equal(S[1].split, 2);
    assert.equal(S[1].sp.neden, 'tanim_cifti'); assert.ok(SP.spNedenMetin(S[1]).includes('iki kavram'));
    b.forEach((x) => { const ic = x.replace(/^[^:]+:\s*/, ''); assert.ok(S[1].b.includes(ic), 'açıklama birebir: ' + ic.slice(0, 40)); });
    assert.deepEqual(S[1].pv, [['a'], ['c'], ['b'], ['d']], 'kaynak parçası kaydı maddesiyle birlikte taşınır');
    assert.match(S[1].b[3], /\[\d[\d, ]*\]$/, 'atıf maddesinde kalır');
  });
});
test('A2 tanım çifti karşı örnekleri: başlık iki adı anmıyorsa, adlar üç kavramsa, maddeler "Ad: değer" göstergesiyse ya da bir madde adsızsa iki sütun KURULMAZ', () => {
  const dene = (t, b) => { const S = [kap(), serit(t, b)]; SP.spPlanla(S, true); return S[1].k; };
  assert.notEqual(dene('Key Concepts in Screening', CIFT_EN), 'two', 'başlık adları anmıyor');
  assert.notEqual(dene('PPV and NPV', CIFT_EN.slice(0, 2).concat(['LR: the likelihood ratio combines both intrinsic measures of a test'])), 'two', 'üç ayrı ad');
  assert.notEqual(dene('Installed power and generation', ['Installed power: 20,398 MW', 'Generation: 25 TWh']), 'two', 'gösterge, tanım değil');
  assert.notEqual(dene('PPV and NPV', CIFT_EN.slice(0, 3).concat(['Both values change with the prevalence of the disease in the tested group'])), 'two', 'adsız madde');
  assert.equal(SP.spCift('PPV and NPV', CIFT_EN.map((x) => x.replace(/\s*\[[\d, ]+\]$/, ''))).split, 2);
});
test('A3 2×2 sonuç matrisi TR = EN: iki ikili boyutun dört sonucu gerçek tablo olur (satır = ilk sözcük, sütun = ikinci sözcük); hücreler maddelerin kendi metni, sayı uydurulmaz, atıf açıklamada', () => {
  [[MAT_EN, 'Four Outcomes of a Screening Test', ['', 'Positive', 'Negative'], ['True', 'False'], true, 'Source: [4, 6]'], [MAT_TR, 'Bir Tarama Testinin Dört Sonucu', ['', 'Pozitif', 'Negatif'], ['Gerçek', 'Yanlış'], false, 'Kaynak: [2]']].forEach(([b, t, H, R, en, kay]) => {
    const S = [kap(), serit(t, b, { pv: [['a'], ['b'], ['c'], ['d']] })], y = SP.spPlanla(S, en);
    assert.equal(y.length, 1, t); assert.equal(S[1].k, 'table'); assert.deepEqual(S[1].data.headers, H); assert.deepEqual(S[1].data.rows.map((r) => r[0]), R);
    assert.equal(S[1].sp.neden, 'iki_boyutlu_sonuc');
    const hucre = [].concat(...S[1].data.rows.map((r) => r.slice(1)));
    b.forEach((x) => { const ic = x.replace(/^[^:]+:\s*/, '').replace(/\s*\[[\d, ]+\]$/, ''); assert.ok(hucre.includes(ic), 'hücre birebir: ' + ic); });
    assert.ok(!/\d/.test(hucre.join(' ')), 'sayı uydurulmadı'); assert.deepEqual(S[1].b, [kay]); assert.deepEqual(S[1].pvR, [['a', 'c'], ['b', 'd']]);
  });
});
test('A4 matris karşı örnekleri + #91-R1 bekçileri: çapraz çarpım değilse, beş maddeyse ya da hücre çok uzunsa tablo kurulmaz; sırasız maddeler süreç olmaz, maddelerden grafik kurulmaz', () => {
  const dene = (t, b, o) => { const S = [kap(), serit(t, b, o)]; SP.spPlanla(S, true); return S[1]; };
  assert.notEqual(dene('Energy Mix', ['Solar Power: grows fast in sunny regions', 'Wind Power: strong on coasts and plains', 'Hydro Storage: a flexible reserve', 'Grid Losses: a hidden cost of distance']).k, 'table');
  assert.notEqual(dene('Outcomes', MAT_EN.concat(['Overall Accuracy: the share of all correct results'])).k, 'table', 'beş madde');
  assert.notEqual(dene('Outcomes', MAT_EN.map((x, i) => (i ? x : x + ' ' + 'and this cell carries a very long explanation that would never fit a matrix cell on a slide at all'))).k, 'table', 'uzun hücre');
  const sirasiz = dene('How Screening Works', ['Tests look for early signs of disease', 'Doctors discuss the benefits and the harms', 'Programs invite people by age group'], { tz: 'process' });
  assert.equal(sirasiz.k, 'list'); assert.ok(!sirasiz.vz, 'açık sıralı adım yok → süreç akışı değil');
  const olcu = dene('Capacity Figures', ['Installed solar capacity reached 20,398 MW', 'Target capacity for 2035 is 52,900 MW', 'Rooftop capacity is 3,100 MW']);
  assert.notEqual(olcu.k, 'chart', 'aynı birim, farklı kapsam: grafik kurulmaz');
});
test('A5 mutasyon: tanım çifti kuralı kaldırılırsa A1, çapraz çarpım denetimi kaldırılırsa A4 düşer (testler kuralı gerçekten sınıyor)', () => {
  const M1 = spKur(degis(ink, "if (H.length !== 2 || c.length < 2", "if (true || c.length < 2")), S1 = [kap(), serit('Duyarlılık ve Özgüllük', CIFT_TR)]; M1.spPlanla(S1, false);
  assert.notEqual(S1[1].k, 'two');
  const M2 = spKur(degis(ink, "p.ic.length >= 8 && p.ic.length <= 110; })) return null;", "p.ic.length >= 8 && p.ic.length <= 9999; })) return null;"));
  const S2 = [kap(), serit('Outcomes', MAT_EN.map((x, i) => (i ? x : x + ' ' + 'and this cell carries a very long explanation that would never fit a matrix cell on a slide at all')))]; M2.spPlanla(S2, true);
  assert.equal(S2[1].k, 'table', 'hücre uzunluğu bekçisi kalkınca sığmayacak hücre tabloya girer');
});

/* ---------- B: gündem ve başlık vaadi (saf dilim) ---------- */
const GM = new Function(satir(ink, '    var gundemMadde = function') + '\nreturn gundemMadde;')();
test('B1 gündem maddesi: eksiltili çift ("Positives and Negatives") bağlaçta kesilmez, edatta kesilir; #88-T sözleşmeleri (AB1) aynı; doğal sınır yoksa kesildiği görünür', () => {
  assert.equal(GM('Understanding False Positives and Negatives in Clinical Context'), 'Understanding False Positives and Negatives');
  assert.equal(GM('Introduction to Medical Screening and Asymptomatic Health Assessment'), 'Introduction to Medical Screening');
  assert.equal(GM('Comparative Analysis of Screening Efficacy and Mortality Benefits'), 'Comparative Analysis of Screening Efficacy');
  assert.equal(GM('Belediyeye Önerilen Yol Haritası: mahalle ölçeğinde üç aşamalı uygulama planı ve bütçe'), 'Belediyeye Önerilen Yol Haritası');
  assert.match(GM('A very long title without any natural phrase boundary whatsoever keeps going on'), /…$/);
  assert.equal(GM('Short title'), 'Short title');
  const eski = new Function(satir(degis(ink, ".split(/\\s+/).length < 2) return; en = h;", ".split(/\\s+/).length < 0) return; en = h;"), '    var gundemMadde = function') + '\nreturn gundemMadde;')();
  const UZ = 'Understanding the Real Clinical Meaning of False Positives and Negatives';
  assert.equal(eski(UZ), 'Understanding the Real Clinical Meaning of False Positives', 'mutasyon: kural kalkınca çift sessizce bölünür (tam başlık gibi görünür)');
  assert.match(GM(UZ), /…$/, 'doğal sınır yoksa kesildiği görünür; yarım çift tam başlık gibi sunulmaz');
});
const VT = new Function('arr', satir(ink, '  var VT_BAG = ') + '\n' + satir(ink, '  var vtKat = function') + '\n' + cut(ink, '  var vtAcilim = function', '  var vaatBulgu = function') + '\nreturn { vtEksik: vtEksik };')(arr);
test('B2 başlık vaadi TR = EN: yan yana iki kısaltmadan ya da koşut çiftten biri asetatta hiç yoksa bulunur; daraltılmış başlık önerilir', () => {
  const a = VT.vtEksik('Positive and Negative Predictive Values (PPV and NPV)', 'PPV is the probability that a positive result reflects disease. Positive predictive value rises with prevalence.', true);
  assert.deepEqual(a.eksik, ['NPV', 'Negative']); assert.equal(a.yeni, 'Positive Predictive Values (PPV)');
  const b = VT.vtEksik('Understanding False Positives and Negatives in Clinical Context', 'A false positive leads to unnecessary follow-up tests and anxiety for the patient.', true);
  assert.deepEqual(b.eksik, ['Negatives']); assert.equal(b.yeni, 'Understanding False Positives in Clinical Context');
  const c = VT.vtEksik('Yanlış Pozitifler ve Negatifler', 'Yanlış pozitif sonuç gereksiz tetkike yol açar ve hastayı kaygılandırır.', false);
  assert.deepEqual(c.eksik, ['Negatifler']); assert.equal(c.yeni, 'Yanlış Pozitifler');
  const d = VT.vtEksik('CAC ve LTV', 'CAC kanal başına hesaplanır ve reklam harcamasına bölünür.', false); assert.deepEqual(d.eksik, ['LTV']); assert.equal(d.yeni, '', 'kısa başlık kendiliğinden daraltılmaz');
});
test('B3 başlık vaadi karşı örnekleri: iki kavram da işleniyorsa, açılım baş harfleriyle ya da destede tanımlı açılımıyla geçiyorsa, çift serbestse (eş anlamlı tuzağı) bulgu YOK', () => {
  assert.equal(VT.vtEksik('Understanding False Positives and Negatives in Clinical Context', 'A false positive leads to follow-up; a false negative delays treatment.', true), null);
  assert.equal(VT.vtEksik('PPV and NPV', 'PPV depends on prevalence. The negative predictive value stays high when the disease is rare.', true), null, 'baş harfleri tutan açılım');
  assert.equal(VT.vtEksik('CAC ve LTV', 'Müşteri edinme maliyeti (CAC) kanal başına hesaplanır. Yaşam boyu değer ise gelirden türetilir.', false, 'Giriş\nYaşam boyu değer (LTV) bir müşterinin toplam geliridir.'), null, 'destede tanımlı açılım');
  assert.equal(VT.vtEksik('Supply and Demand Dynamics', 'Prices rise when buyers want more goods than sellers offer.', true), null, 'serbest çift sınanmaz');
  assert.equal(VT.vtEksik('Costs and Benefits of Screening', 'The advantages include earlier treatment; the harms include overdiagnosis.', true), null);
  assert.equal(VT.vtEksik('RISKS AND REWARDS', 'Only rewards are discussed on this slide in some detail.', true), null, 'büyük harfli başlık kısaltma sayılmaz');
});

/* ---------- E: sunucu ---------- */
const TSJ = (() => { const ts = require('typescript'); return ts.transpileModule(SRV, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText; })();
const dj = (a, b) => { const i = TSJ.indexOf(a); assert.ok(i >= 0, a); const j = TSJ.indexOf(b, i + a.length); assert.ok(j > i, b); return TSJ.slice(i, j); };
const GDEP = ['keysOf', 'GORSEL_BOS', 'gorselKok', 'ULKE', 'YER_EK', 'yerMi', 'gorselOzne', 'gorselAyirt'];
const sj = (bas) => { const m = TSJ.match(new RegExp('(?:^|\\n)(' + bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+)')); assert.ok(m, 'satır yok: ' + bas); return m[1]; };
test('E1 yazım sözleşmesi: öğretim biçimleri, akademik dil ve yazım denetimi yalnız Gemini bloğunda (Groq istemi token-nötr); kavramsal biçime sayı uydurma yasağı ve varsayımsal etiketi var', () => {
  const a = SRV.indexOf('const YZ_DOGRULUK = `'), b = SRV.indexOf('`;', a + 25), blok = SRV.slice(a, b);
  ['TEACHING FORMS', '"forms"', 'kind "two"', 'kind "table"', 'kind "diagram"', 'no invented measurement', 'Hypothetical example:', 'Varsayımsal örnek:', 'gets NO "image"', 'never a portrait of its author', 'A title delivers what it names', 'ACADEMIC VOICE', 'LANGUAGE: proofread'].forEach((k) => assert.ok(blok.includes(k), k));
  ['TEACHING FORMS', 'ACADEMIC VOICE', 'LANGUAGE: proofread'].forEach((k) => assert.equal(SRV.split(k).length, 2, k + ' tek yerde (Groq isteminde yok)'));
  assert.match(SRV, /sys \+ YZ_DOGRULUK/, 'blok yalnız Gemini yazımına eklenir');
});
test('E2 kaynak türü: hesaplama aracı ve sınav hazırlık sayfası geri düşer (engel değil); istemci = sunucu; DOI\'li makale, kurumsal alan ve yalnız "calculate" geçen başlık etkilenmez', () => {
  const kn = new Function(['hostOf', 'TRUSTED', 'doiOf'].map((n) => sliceDeclaration(TSJ, n)).join('\n') + '\n' + dj('const KN_KULLANICI = ', '// yayın yılı:') + '\nreturn { knSinif, knSirala };')();
  const kk = new Function(satir(ink, '  var KK_GUVEN = ') + '\n' + satir(ink, '  var KK_RESMI = ') + '\n' + satir(ink, '  var KK_AKADEMIK = ') + '\n' + cut(ink, '  var KK_KULLANICI = ', '  /* ajans imzası') + '\nreturn kkNitelik;')();
  const ist = (u, t) => { const U = new URL(u); return kk(U.hostname.replace(/^www\./, ''), U.pathname, t); };
  [['https://www.mdcalc.com/calc/1234/ppv-calculator', 'PPV Calculator', 'arac'], ['https://example-health.com/tools/screening', 'Sensitivity and Specificity Calculator', 'arac'], ['https://www.mcat-prep.com/biostatistics/ppv', 'PPV and NPV explained', 'sinav'],
    ['https://learn.example.org/usmle/step1/screening', 'Screening tests', 'sinav'], ['https://ornek.com.tr/saglik/test', 'Tanı testi hesaplayıcı', 'arac'], ['https://ornek.com.tr/tus', 'TUS sınavına hazırlık notları', 'sinav'],
    ['https://example.org/research/how-to-calculate-ppv', 'How to calculate predictive values', ''], ['https://www.who.int/tools/calculator', 'Risk calculator', ''], ['https://example.org/guideline', 'Screening guideline for adults', '']].forEach(([u, t, bek]) => {
    assert.equal(kn.knSinif(u, t, ''), bek, 'sunucu ' + u); assert.equal(ist(u, t), bek, 'istemci ' + u); });
  assert.equal(kn.knSinif('https://journals.example.com/doi/10.1000/j.jmed.2024.01.005', 'A risk calculator for screening decisions', ''), 'arac');
  assert.equal(kn.knSirala('https://journals.example.com/doi/10.1000/j.jmed.2024.01.005', 'A risk calculator for screening decisions', ''), '', 'DOI\'li makale sıralamada ceza almaz');
  assert.equal(kn.knSirala('https://www.mdcalc.com/calc/1234/ppv-calculator', 'PPV Calculator', ''), 'arac');
  const m = (re) => { const x = SRV.match(re); assert.ok(x, String(re)); return x[1]; }, ic = (re) => { const x = ink.match(re); assert.ok(x, String(re)); return x[1]; };
  assert.equal(ic(/var KK_ARAC = (\/[^\n]+?\/), KK_SINAV/), m(/const KN_ARAC = (\/[^\n]+?\/), KN_SINAV/)); assert.equal(ic(/KK_SINAV = (\/[^\n]+?\/);/), m(/KN_SINAV = (\/[^\n]+?\/);/));
  assert.match(ink, /KK_ZAYIF = \{[^}]*\barac: 1\b[^}]*\bsinav: 1\b[^}]*\}/, 'arac ve sinav zayıf sınıf (listeye başka sınıf eklenebilir)'); assert.match(ink, /SOURCE_WEAK_TYPE: \['info'/, 'yalnız bilgi: tür tek başına bilgiyi yanlış yapmaz');
});
test('E3 görsel: destenin ortak konu sözcüğü tek başına eşleşme değildir (canlı Rönesans 3: kaşık koleksiyonu); ayırt edici kök uyuyorsa ya da sorgu yalnız konudan ibaretse eski kural', () => {
  const G = new Function(GDEP.map((n) => sliceDeclaration(TSJ, n)).join('\n') + '\nreturn { gorselAyirt, gorselKok, gorselOzne };')();
  const ortak = new Set(G.gorselKok('renaissance'));
  assert.equal(G.gorselAyirt('renaissance humanism scholar manuscript', 'Renaissance silver spoon collection in a display case', ortak), false, 'yalnız dönem adı uyuyor');
  assert.equal(G.gorselAyirt('renaissance humanism scholar manuscript', 'A scholar reading an illuminated manuscript', ortak), true);
  assert.equal(G.gorselAyirt('renaissance', 'Renaissance silver spoon collection', ortak), true, 'sorgu yalnız konu: eski kural');
  assert.equal(G.gorselAyirt('solar panel rooftop', 'Solar panels on a rooftop', new Set()), true, 'ortak kök yok: eski kural');
  assert.match(SRV, /\(tur === "stok" && !ayirtOk\(q, String\(x\.alt \|\| ""\)\)\)/, 'aday listesinde yalnız stok fotoğrafına; ad ipucu (Wikipedia/Commons) ayrı kural');
});
test('E4 sayfa bütçesi: doğrulamada boşalan asetatın yeri aynı destenin doğrulanmış devam içeriğine açılır (önce nota gidiyordu, sayı eksik kalıyordu); bütçe yoksa içerik yine nota, uydurma yok', () => {
  const devamAc = new Function(dj('const devamAc = ', '/* #85-T: kullanıcı notunda') + '\nreturn devamAc;')();
  const kur = () => [{ title: 'A', kind: 'list', bullets: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'], stats: [], src: [1], plan: { id: 'p1' }, devam: { b: ['a7', 'a8', 'a9'], w: [], st: [], t: [], n: 6 } },
    { title: 'B', kind: 'stat', bullets: [], stats: [], chart: null, table: null, diagram: null, src: [] }, { title: 'C', kind: 'list', bullets: ['c1', 'c2'], stats: [], src: [2] }];
  const satirKod = dj('const dolu0 = ', '\n'); assert.match(SRV, /devamAc\(slides0, lang, kayip, Math\.max\(0, nc - dolu0\)\)/);
  const dolu = (slides0) => new Function('slides0', satirKod.replace('const dolu0 =', 'return') )(slides0);
  const S = kur(), nc = 3; assert.equal(dolu(S), 2, 'boşalan asetat (B) dolu sayılmaz');
  const k1 = { devam: 0, tablo: 0 }, y = devamAc(S, 'en', k1, Math.max(0, nc - dolu(S)));
  assert.equal(y.length, 4); assert.equal(y[1].title, 'A (continued)'); assert.deepEqual(y[1].bullets, ['a7', 'a8', 'a9']); assert.equal(k1.devam, 1);
  assert.equal(y.filter((x) => x.title && (x.bullets.length || (x.stats || []).length)).length, 3, 'boş asetat düşünce sayı = istenen');
  const k0 = { devam: 0, tablo: 0 }, e = devamAc(kur(), 'en', k0, Math.max(0, nc - 3));      /* eski hesap: slides0.length */
  assert.equal(e.length, 3); assert.match(e[0].notes, /^Detail: a7; a8; a9\.$/, 'eski hesapta içerik nota gidiyordu'); assert.equal(k0.devamNota, 1);
});
test('E5 sürüm: istemci = sunucu = önbellek sürümü, ≥ 92; kaynak kalite sürümü 5', () => {
  /* #93: sürüm her turda artar (bu satır sabit 92 arıyordu, #93'te sürüm 93 olunca kırılırdı; sunum-91-motor E1 aynı nedenle #92'de değişti).
     Sözleşme gevşetilmedi: istemci = sunucu birebir eşit, ≥ 92 ve dashboard.html'de HEM betik HEM stil adresinin son iki hanesi aynı sürüm. */
  const vi = +(ink.match(/var ISTEMCI_SURUM = (\d+);/) || [])[1], vs = +(SRV.match(/const SUNUM_SURUM = (\d+);/) || [])[1];
  assert.ok(vi >= 92, 'sürüm ≥ 92'); assert.equal(vi, vs, 'istemci = sunucu');
  const h = read('dashboard.html'), mj = h.match(/acadex-ink\.js\?v=(\d{8})(\d{2})"/), mc = h.match(/acadex-ink\.css\?v=(\d{8})(\d{2})"/);
  assert.ok(mj && mc, 'betik ve stil adresi sürümlü'); assert.equal(+mj[2], vi, 'betik önbellek eki = sürüm'); assert.equal(+mc[2], vi, 'stil önbellek eki = sürüm'); assert.equal(mj[1], mc[1], 'betik ve stil aynı tarih damgası');
  assert.match(ink, /var KK_SURUM = 8;/);      /* KAYNAK GÜVENİLİRLİĞİ v3.0: 6 → 8 */      /* MASTER V3 FIX-07: kaynak türü genişledi (geri/yz/parazit/topluluk), eski kayıt yeniden hesaplanır */
});

/* ---------- C: gerçek Chrome + üretim hattı ---------- */
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const unzip = (buf) => {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs);
    out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl;
  }
  return out;
};
const sik = (t) => String(t || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, '');
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = (F, o) => new Promise((res, rej) => {
  o = o || {}; const { W, sayfa } = duzenek(o.ink ? { ink: o.ink } : undefined); const H = yeniSunucu({ senkron: true });
  H.srv.listen(0, '127.0.0.1', () => {
    const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = ${JSON.stringify(F)}, X = window.__X; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  Qp('[data-pl-go]').click(); await bekle(1500);
  R.kurgu = X.ic('strips.map(function (s) { return { t: s.t, k: s.k, l: spDuzen(s).l, sp: s.sp || null, heads: s.heads || null }; })');
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  var SL = "deck.slides.map(function (s) { return { id: s.id, lay: s.lay, v: s.v || 0, t: titleOf(s), notes: s.notes || '', tip: s.els.map(function (e) { return e.type; }), tablo: (s.els.filter(function (e) { return e.type === 'table'; })[0] || {}).table || null, metin: s.els.map(function (e) { return e.type === 'table' && e.table ? [].concat(e.table.headers, [].concat.apply([], e.table.rows)).join(' ') : (e.text || ''); }).join(' '), gundem: s.gundem || null, madde: slaytMaddeleri(s) }; })";
  var QA = "qaListe(deck).bulgu.map(function (x) { return { code: x.code, sev: x.severity, s: x.slideIndex, msg: x.message, tur: x.tur || '', fix: x.fix || null }; })";
  R.sl = X.ic(SL); R.qa = X.ic(QA);
  ${o.sonra || ''}
  `;
    let html = sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
    if (o.pptx && BUNDLE) html = html.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    const f = path.join(W, 'c92.html'); fs.writeFileSync(f, html);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m || !m[1].trim()) return rej(new Error('diag yok ya da boş (sayfa betiği tamamlanmadı)'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});
const asetat = (taban, t, b, ek) => Object.assign(kopya(taban), { title: t, kind: 'list', bullets: b, stats: [], heads: [], split: 0, warn: [], why: {}, image: { q: '', entity: '' }, tasarim: '', rol: 'definition', plan: Object.assign({}, taban.plan, { istenen: 'list', tur: 'list', tasarim: '', neden: '' }) }, ek || {});
const VAAT_B = ['A false positive result sends a healthy person to further invasive testing', 'False positive findings raise anxiety and the cost of care for the patient', 'The share of false positive results grows when the disease is rare', 'Clinicians explain a false positive result before ordering a biopsy'];
const YOGUN = Array.from({ length: 5 }, (_, i) => 'Finding ' + (i + 1) + ': ' + 'screening programmes change outcomes only when the invited group attends, the test is repeated on schedule and every abnormal result is followed by timely diagnostic work'.split(' ').slice(0, 21).join(' '));

if (!CHROME) { console.log('  ATLANDI  C1–C9, C3b (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else (async () => {
  const med = FX('medical'), gun = FX('gunes'); let M = null, G = null;
  const mf = kopya(med), ms = mf.sunucu.slides;
  ms[4] = asetat(ms[4], 'Positive and Negative Predictive Values (PPV and NPV)', CIFT_EN.map((x) => x.replace(/\s*\[[\d, ]+\]$/, '')), { src: [2, 3] });
  ms[2] = asetat(ms[2], 'Four Outcomes of a Screening Test', MAT_EN.map((x) => x.replace(/\s*\[[\d, ]+\]$/, '')), { src: [4, 6] });
  ms[5] = asetat(ms[5], 'Understanding False Positives and Negatives in Clinical Context', VAAT_B, { src: [1, 3] });
  const SONRA_M = `
  var no = function (re) { var L = X.ic(SL); for (var i = 0; i < L.length; i++) if (re.test(L[i].t)) return i; return -1; };
  /* (a) Acadia: başlık vaadi işi, önizleme, uygulama, yeniden denetim, gündem eşitlemesi, geri al */
  R.vaat = X.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, false), p = P.oto.filter(function (z) { return z.tur === 'vaat'; })[0]; if (!p) return { yok: 1, elle: P.elle.map(function (z) { return z.code; }) }; imS = { P: P, durum: 'pv' }; var html = imOnizle(deck); var o = { onay: p.onay, html: html.slice(html.indexOf('data-im-is=\\"vaat\\"'), html.indexOf('data-im-is=\\"vaat\\"') + 1400) }; var r0 = imUygula(P, deck); o.onaysiz = r0.yapilan.filter(function (t) { return /narrowed|daraltıldı/.test(t); }).length; if (r0.before) undo(); P = imPlan(deck, qaListe(deck).bulgu, false); p = P.oto.filter(function (z) { return z.tur === 'vaat'; })[0]; P.oto = [p]; P.model = []; p.secildi = 1; var u0 = undoS.length, r = imUygula(P, deck); if (r.before) { undoS.push(r.before); dirty(); } o.yap = r.yapilan; o.coz = r.cozulmedi; o.undo = undoS.length - u0; return o; })()");
  R.sl2 = X.ic(SL); R.qa2 = X.ic(QA);
  /* (a2) aynı deste durumundan PDF baskı gövdesi ve gerçek PPTX */
  R.pdf = X.ic("deck.slides.map(function (s) { var d = document.createElement('div'); d.innerHTML = slideHTML(s); return d.textContent; })");
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); };
    try { await X.ic("exportPptx(null)"); if (!window.__pptx.length) await X.ic("exportPptx(null)"); } catch (e) { R.pptxHata = String(e && e.message || e); } R.pptx = window.__pptx[window.__pptx.length - 1] || null; }
  X.ic("undo()"); await bekle(200); R.sl3 = X.ic(SL);
  /* (a3) asetat silinince gündem eşitlenir, geri alınca döner */
  R.sil = X.ic("(function () { var i = 4, t = gundemMadde(titleOf(deck.slides[i])), once = slaytMaddeleri(deck.slides[1]); push(); deck.slides.splice(i, 1); dirty(); var m = slaytMaddeleri(deck.slides[1]); undo(); return { t: t, once: once, m: m, geri: slaytMaddeleri(deck.slides[1]) }; })()");
  /* (b) elle özelleştirilmiş gündem korunur */
  R.ozel = X.ic("(function () { push(); var g = deck.slides[1], e = g.els.filter(function (z) { return (z.type === 'ul' || z.type === 't') && !z.muted && /Foundations/.test(z.text || ''); })[0]; if (!e) return { yok: 1 }; e.text = String(e.text).replace('Foundations', 'My own wording for foundations'); dirty(); var s = deck.slides[3], h = s.els.filter(function (z) { return z.type === 'h'; })[0], eski = h.text; h.text = 'A Completely New Title For This Slide'; dirty(); var m = slaytMaddeleri(deck.slides[1]).join(' | '); h.text = eski; undo(); return { m: m }; })()");
  /* (c) kök bulgu: Acadia puanının deste geneli sorunları asetata iner; sayfa sayısı tek kimlik. Deneme asetatı düzenekte kurulur (canlı düzen kart/fotoğraflı olabilir) */
  var YOGUN = ${JSON.stringify(YOGUN.join('\n'))};
  X.ic("window.__ys = function (t, b) { var s = newSlide('list', t, b, { zorla: 1 }); if (!s.els.some(function (e) { return e.type === 'ul' && !e.muted; })) { s.els = LAY.list.f(t, b, { zorla: 1 }); s.v = 0; } return s; }; 1");
  R.kok = X.ic("(function () { var s = window.__ys('Dense Findings', " + JSON.stringify(YOGUN) + ".split('\\\\n')), i = 3; deck.slides.splice(i, 0, s); fitSlide(s); s.notes = 'Short note.'; var y0 = JSON.stringify(deck.yol || null); deck.yol = deck.yol || {}; deck.yol.tam = 1; deck.yol.istek = arr(deck.yol.uret).length + 1;" +
    " deck.quality = { score: 64, pass: false, issues: ['slide_count_mismatch', 'dense_slides', 'weak_speaker_notes', 'few_visuals'] }; deck.qualityKey = deckKey(deck); var kd = function (L) { return L.map(function (x) { return x.code + '@' + (x.slideIndex == null ? '-' : x.slideIndex); }); };" +
    " var L = qaListe(deck).bulgu, P = imPlan(deck, L, false); var o = { i: i, kod: kd(L), is: P.oto.filter(function (p) { return p.sid === s.id && p.tur !== 'notbos'; }).map(function (p) { return p.tur + ':' + p.x.code; }), kapsanan: P.kapsanan || 0, top: P.top, say: L.length, elle: P.elle.filter(function (x) { return x.slideIndex === i; }).map(function (x) { return x.code; }), notis: P.oto.filter(function (p) { return p.tur === 'notbos' && p.sid === s.id; }).length };" +
    " imS = { P: P, durum: 'pv' }; var html = imOnizle(deck); o.neden = (html.match(/data-im-neden/g) || []).length; o.fark = (html.match(/data-im-etiket=\\"(fark|not)\\"/g) || []).length;" +
    " s.notes = 'Short note!!'; o.bayat = kd(qaListe(deck).bulgu); deck.slides.splice(i, 1); deck.yol = JSON.parse(y0); deck.quality = null; deck.qualityKey = null; return o; })()");
  /* (d) doğrulanmamış ifade ≠ sayı; eski uyarı yeni metne taşınmaz */
  R.uy = X.ic("(function () { var s = window.__ys('Warn Test', ['First plain line about counselling', 'Second plain line about counselling']), u = s.els.filter(function (z) { return z.type === 'ul' && !z.muted; })[0], i = 3; deck.slides.splice(i, 0, s); fitSlide(s); var bul = function () { var x = qaListe(deck).bulgu.filter(function (z) { return z.code === 'UNVERIFIED_NUMBERS' && z.slideIndex === i; })[0]; return x ? { tur: x.tur, msg: x.message, sev: x.severity } : null; }; var o = {};" +
    " u.text = 'Screening always prevents every death from the disease\\\\nSecond plain line about counselling'; u.warn = ['Screening always prevents every death from the disease']; u.why = {}; o.ifade = bul();" +
    " u.text = 'PPV is 77% at 15% prevalence\\\\nSecond plain line about counselling'; u.warn = ['PPV is 77% at 15% prevalence']; o.sayi = bul();" +
    " u.text = 'In 2023 the agency published a new guideline for adults\\\\nSecond plain line about counselling'; u.warn = ['Global capacity reached 1,200 GW in 2023']; o.eski = bul();" +
    " u.text = 'Capacity reached 1,200 GW worldwide\\\\nSecond plain line about counselling'; u.warn = ['Global capacity reached 1,200 GW in 2023']; o.suren = bul();" +
    " o.warnBicim = typeof u.warn[0]; deck.slides.splice(i, 1); return o; })()");
  /* (e) uzun ama rahat sığan madde bulgu değil; paragraf bulgu */
  R.uzun = X.ic("(function () { var a = window.__ys('Comfort', ['This bullet has more than eighteen words yet it still fits its box comfortably at the normal reading size on screen', 'Short second bullet']), b = window.__ys('Paragraph', ['This bullet is a real paragraph of more than twenty eight words which keeps going with clause after clause so that the audience starts reading the slide instead of listening to the speaker at all', 'Short second bullet']); deck.slides.splice(3, 0, a, b); fitSlide(a); fitSlide(b); var L = qaListe(deck).bulgu; var o = { rahat: L.filter(function (x) { return x.code === 'LONG_BULLETS' && x.slideIndex === 3; }).length, paragraf: L.filter(function (x) { return x.code === 'LONG_BULLETS' && x.slideIndex === 4; }).length }; deck.slides.splice(3, 2); return o; })()");
  `;
  await test('C1 Medical (EN): tanım çifti iki sütun, dört sonuç 2×2 tablo olarak KURGUDA ve ÇIKTIDA; soyut kavram asetatına fotoğraf konmaz; içerik/atıf kaybı yok', async () => {
    M = await kos(mf, { sonra: SONRA_M, pptx: 1 });
    const kc = M.kurgu.find((s) => /PPV and NPV/.test(s.t)), km = M.kurgu.find((s) => /Four Outcomes/.test(s.t));
    assert.equal(kc.k, 'two'); assert.deepEqual(kc.heads, ['PPV', 'NPV']); assert.equal(kc.sp.neden, 'tanim_cifti'); assert.equal(km.k, 'table'); assert.equal(km.sp.neden, 'iki_boyutlu_sonuc');
    const sc = M.sl.find((s) => /PPV and NPV/.test(s.t)), sm = M.sl.find((s) => /Four Outcomes/.test(s.t));
    assert.equal(sc.lay, 'two', 'iki sütun basıldı'); assert.ok(!sc.tip.includes('img'), 'tanım asetatına fotoğraf yok'); ['PPV', 'NPV', '(true positives) ÷ (true positives + false positives)', '(true negatives) ÷ (true negatives + false negatives)'].forEach((k) => assert.ok(sc.metin.includes(k), k));
    assert.ok(sm.tablo, 'gerçek tablo basıldı'); assert.deepEqual(sm.tablo.headers.slice(1), ['Positive', 'Negative']); assert.deepEqual(sm.tablo.rows.map((r) => r[0]), ['True', 'False']); assert.ok(!sm.tip.includes('img'));
    assert.match(sm.metin, /\[\d/, 'tablonun atıfı açıklamada'); assert.match(sc.metin, /\[\d/, 'iki sütunun atıfı maddede');
    const tum = M.sl.map((s) => s.metin + ' ' + s.notes).join(' ').toLowerCase();
    [ms[4], ms[2]].forEach((x) => x.bullets.forEach((b) => b.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 5).forEach((w) => assert.ok(tum.includes(w), 'içerik kaybı: ' + w))));
  });
  await test('C2 gündem = asetat başlığı: eksiltili çift bölünmez; başlık vaadi bulgusu yalnız eksik kavramlı asetatta (PPV/NPV ikisini de işleyen asetatta yok)', async () => {
    const g = M.sl[1]; assert.equal(g.v, 10, 'gündem'); assert.ok(g.madde.includes('Understanding False Positives and Negatives'), JSON.stringify(g.madde)); assert.ok(!g.madde.includes('Understanding False Positives'));
    assert.deepEqual(g.gundem, g.madde, 'kendiliğinden kurulan maddeler kayıtlı');
    const iv = M.sl.findIndex((s) => /Understanding False Positives/.test(s.t)), ic = M.sl.findIndex((s) => /PPV and NPV/.test(s.t));
    const v = M.qa.filter((x) => x.code === 'PROMISED_TERM_MISSING'); assert.equal(v.length, 1, JSON.stringify(v)); assert.equal(v[0].s, iv); assert.equal(v[0].sev, 'warning');
    assert.equal(v[0].fix.yeni, 'Understanding False Positives in Clinical Context'); assert.ok(!M.qa.some((x) => x.code === 'PROMISED_TERM_MISSING' && x.s === ic));
  });
  await test('C3 Acadia başlık vaadi: iş onay ister, önizleme gerekçe + mevcut → önerilen farkı gösterir; onaysız uygulanmaz; onayla başlık daralır, bulgu yeniden denetimde kalkar, gündem eşitlenir; geri al ikisini de döndürür', async () => {
    const v = M.vaat; assert.ok(!v.yok, JSON.stringify(v)); assert.equal(v.onay, 1); assert.equal(v.onaysiz, 0, 'onay verilmeden uygulanmadı');
    assert.match(v.html, /data-im-neden/); assert.match(v.html, /data-im-etiket="fark"/); assert.match(v.html, /<del>[^<]*and Negatives[^<]*<\/del>|<del>/); assert.match(v.html, /data-im-secim/);
    assert.equal(v.yap.length, 1, JSON.stringify(v)); assert.equal(v.coz, 0);
    const s2 = M.sl2.find((s) => /Understanding False Positives/.test(s.t)); assert.equal(s2.t, 'Understanding False Positives in Clinical Context');
    assert.ok(!M.qa2.some((x) => x.code === 'PROMISED_TERM_MISSING'), 'yeniden denetimde kalktı');
    assert.ok(M.sl2[1].madde.includes('Understanding False Positives in Clinical Context'), 'gündem eşitlendi: ' + JSON.stringify(M.sl2[1].madde)); assert.ok(!M.sl2[1].madde.includes('Understanding False Positives and Negatives'));
    assert.ok(M.sl3.some((s) => s.t === 'Understanding False Positives and Negatives in Clinical Context'), 'geri al: başlık'); assert.ok(M.sl3[1].madde.includes('Understanding False Positives and Negatives'), 'geri al: gündem');
  });
  if (!BUNDLE) console.log('  ATLANDI  C3b (gerçek PPTX): pptxgenjs paketi yok — PPTXGEN_BUNDLE ile pptxgen.bundle.js yolunu verin. Bu test GEÇTİ sayılmadı.');
  else await test('C3b PDF = PPTX = deste (onarımdan sonraki aynı durum): asetat sayısı, her başlık, eşitlenmiş gündem maddeleri, 2×2 tablo hücreleri ve iki sütunun başlık/formülleri iki çıktıda da aynı', async () => {
    assert.ok(M.pptx, 'PPTX üretilmedi: ' + (M.pptxHata || 'writeFile çağrılmadı'));
    const z = unzip(Buffer.from(M.pptx, 'base64')), ad = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/(\d+)\.xml/)[1] - +b.match(/(\d+)\.xml/)[1]);
    const X = ad.map((k) => sik((z[k].toString('utf8').match(/<a:t>[^<]*<\/a:t>/g) || []).map((t) => t.slice(5, -6)).join(''))), P = M.pdf.map(sik), S = M.sl2;
    assert.equal(X.length, S.length, 'PPTX asetat sayısı'); assert.equal(P.length, S.length, 'PDF asetat sayısı');
    S.forEach((s, i) => { if (!s.t) return; assert.ok(P[i].includes(sik(s.t)), 'PDF başlık ' + (i + 1) + ': ' + s.t); assert.ok(X[i].includes(sik(s.t)), 'PPTX başlık ' + (i + 1) + ': ' + s.t); });
    S[1].madde.forEach((m) => { assert.ok(P[1].includes(sik(m)), 'PDF gündem: ' + m); assert.ok(X[1].includes(sik(m)), 'PPTX gündem: ' + m); });
    assert.ok(S[1].madde.includes('Understanding False Positives in Clinical Context'), 'iki çıktı da onarımdan sonraki gündemi taşır');
    const im = S.findIndex((s) => /Four Outcomes/.test(s.t)), ic = S.findIndex((s) => /PPV and NPV/.test(s.t));
    [].concat(S[im].tablo.headers, ...S[im].tablo.rows).filter(Boolean).forEach((h) => { assert.ok(P[im].includes(sik(h)), 'PDF tablo hücresi: ' + h); assert.ok(X[im].includes(sik(h)), 'PPTX tablo hücresi: ' + h); });
    ['PPV', 'NPV', '(true positives) ÷ (true positives + false positives)', '(true negatives) ÷ (true negatives + false negatives)'].forEach((k) => { assert.ok(P[ic].includes(sik(k)), 'PDF: ' + k); assert.ok(X[ic].includes(sik(k)), 'PPTX: ' + k); });
  });
  await test('C4 elle özelleştirilmiş gündem korunur: maddesi elle değişen gündem, başlık değişse de yeniden kurulmaz; kendiliğinden gündem asetat silinince eşitlenir, geri alınca döner', async () => {
    const d = M.sil; assert.ok(d.once.includes(d.t), 'silinecek asetat gündemde: ' + JSON.stringify(d)); assert.ok(!d.m.includes(d.t), 'silinen asetat gündemden çıktı: ' + JSON.stringify(d.m)); assert.equal(d.m.length, d.once.length - 1); assert.deepEqual(d.geri, d.once, 'geri al');
    assert.ok(!M.ozel.yok, 'gündem maddesi bulunamadı'); assert.ok(M.ozel.m.includes('My own wording for foundations'), M.ozel.m); assert.ok(!M.ozel.m.includes('A Completely New Title'), M.ozel.m);
  });
  await test('C5 kök bulgu: aynı sayfa sayısı sorunu TEK bulgu; yoğunluk ve kısa not asetat numarasıyla ve onarım ailesiyle; farklı gerçek sorun (few_visuals) gizlenmez; puan bayatlasa da yoğunluk yeniden ölçülür', async () => {
    const k = M.kok, say = k.kod.filter((c) => /^(SLIDE_COUNT_|slide_count_mismatch)/.test(c)); assert.deepEqual(say, ['SLIDE_COUNT_UNDER@-'], JSON.stringify(k.kod));
    assert.ok(!k.kod.some((c) => /^(dense_slides|weak_speaker_notes|visual_repetition|thin_slides)@/.test(c)), 'deste geneli kopya yok: ' + JSON.stringify(k.kod));
    assert.ok(k.kod.includes('DENSE_SLIDE@' + k.i), JSON.stringify(k.kod)); assert.ok(!k.kod.includes('LONG_BULLETS@' + k.i), 'yoğun asetat uzun maddeyi kapsar');
    assert.ok(k.kod.includes('NOTES_SHORT@' + k.i)); assert.ok(k.kod.includes('few_visuals@-'), 'yerelleştirilemeyen sorun kalır');
    assert.equal(k.is.length, 1, 'yoğun asetata TEK yapı işi (taşma + yoğunluk aynı kök): ' + JSON.stringify(k)); assert.match(k.is[0], /^(kisa|bol):/, 'yazı küçültme değil, kısaltma/bölme');
    assert.ok(!k.elle.includes('DENSE_SLIDE') && !k.elle.includes('TEXT_OVERFLOW'), 'aynı kökün ikinci bulgusu "elle" sayılmaz: ' + JSON.stringify(k.elle)); assert.equal(k.notis, 1, 'kısa not için tek iş');
    if (k.kod.some((c) => /^(TEXT_OVERFLOW|FONT_AT_MIN)@/.test(c) && c.endsWith('@' + k.i))) assert.ok(k.kapsanan >= 1, 'taşma bulgusu aynı işe bağlandı: ' + JSON.stringify(k));
    assert.ok(k.neden >= 2 && k.fark >= 1, 'önizlemede gerekçe ve fark: ' + JSON.stringify({ n: k.neden, f: k.fark }));
    assert.ok(k.bayat.includes('DENSE_SLIDE@' + k.i), 'bayat puanda da ölçülür'); assert.ok(!k.bayat.includes('few_visuals@-'), 'bayat puanın deste geneli sorunu söylenmez');
  });
  await test('C6 sayısal denetim: sayı taşımayan uyarı "doğrulanmamış ifade" diye adlandırılır (kod ve önem aynı); sayılı uyarı "sayı" kalır; yalnız yılı ortak yeni satır eski uyarıyı devralmaz, sayısı duran satırda uyarı sürer', async () => {
    const u = M.uy; assert.ok(u.ifade, JSON.stringify(u)); assert.equal(u.ifade.tur, 'ifade'); assert.match(u.ifade.msg, /ifade|statement/); assert.doesNotMatch(u.ifade.msg, /sayı|number/);
    assert.ok(u.sayi); assert.equal(u.sayi.tur, 'sayi'); assert.match(u.sayi.msg, /sayı|number/); assert.equal(u.sayi.sev, u.ifade.sev, 'önem düşürülmedi');
    assert.equal(u.eski, null, 'eski uyarı yeni metne taşınmadı'); assert.ok(u.suren, 'sayı hâlâ asetatta: uyarı sürer');
  });
  await test('C7 yoğunluk: 18 sözcükten uzun ama rahat sığan madde bulgu değil; 28 sözcüğü aşan paragraf bulgu', async () => {
    assert.equal(M.uzun.rahat, 0, JSON.stringify(M.uzun)); assert.equal(M.uzun.paragraf, 1);
  });

  const gf = kopya(gun), gs = gf.sunucu.slides;
  gs[3] = asetat(gs[3], 'Duyarlılık ve Özgüllük', CIFT_TR.map((x) => x.replace(/\s*\[[\d, ]+\]$/, '')), { src: [3] });
  gs[5] = asetat(gs[5], 'Bir Tarama Testinin Dört Sonucu', MAT_TR.map((x) => x.replace(/\s*\[[\d, ]+\]$/, '')), { src: [6] });
  const SONRA_G = `
  R.olcu = X.ic("(function () { var ekle = function (s) { deck.slides.push(s); yaziFit(s); return deck.slides.length - 1; }, o = {}, n0 = deck.slides.length;" +
    " var a = ekle(newSlide('table', '2035 Hedef Kapasite', [], { zorla: 1, data: { headers: ['Yıl', 'Hedef kurulu güç', 'Açıklama'], rows: [['2025', '20.000 MW', 'yerli panel üretimi artıyor'], ['2035', '52.900 MW', 'yeni üretim tesisleri devrede']] } }));" +
    " var b = ekle(newSlide('list', 'Depolama', ['Batarya depolama kapasitesi 7.500 MWh olarak planlanıyor', 'Pompaj depolamalı santrallerin kurulu gücü 1.200 MW'], { zorla: 1 }));" +
    " var c = ekle(newSlide('list', 'Üretim', ['Güneşten elektrik üretimi 20.398 MW olarak gerçekleşti'], { zorla: 1 }));" +
    " var c2 = ekle(newSlide('list', 'Rüzgâr', ['Rüzgâr santrallerinin kurulu gücü 25.000 MWh seviyesine ulaştı'], { zorla: 1 }));" +
    " var d2 = ekle(newSlide('list', 'Destek', ['Birim maliyet: kW başına 900 USD', 'Toplam destek paketi 1,2 milyar USD olarak açıklandı [2]'], { zorla: 1 }));" +
    " var e = ekle(newSlide('list', 'Bütçe', ['Birim maliyet: kW başına 900 USD', 'Toplam bütçe 4,5 milyon USD olarak hesaplandı'], { zorla: 1 }));" +
    " var L = qaListe(deck).bulgu, say = function (kod, i) { return L.filter(function (x) { return x.code === kod && x.slideIndex === i; }).length; };" +
    " o.tablo = say('METRIC_SCOPE_CHANGED', a); o.depo = say('METRIC_SCOPE_CHANGED', b); o.gercek = say('METRIC_SCOPE_CHANGED', c); o.neden = L.filter(function (x) { return x.code === 'METRIC_SCOPE_CHANGED' && x.slideIndex === c; }).map(function (x) { return x.why; });" +
    " o.gercek2 = say('METRIC_SCOPE_CHANGED', c2); o.neden2 = L.filter(function (x) { return x.code === 'METRIC_SCOPE_CHANGED' && x.slideIndex === c2; }).map(function (x) { return x.why; });" +
    " o.aciklanan = say('CALCULATION_BASIS_MISSING', d2); o.turetilen = say('CALCULATION_BASIS_MISSING', e); deck.slides.splice(n0); return o; })()");
  `;
  await test('C8 Güneş (TR): öğretim düzenleri TR = EN (tanım çifti iki sütun, dört sonuç 2×2 tablo); gündem başlıklarla birebir', async () => {
    G = await kos(gf, { sonra: SONRA_G });
    const sc = G.sl.find((s) => /Duyarlılık ve Özgüllük/.test(s.t)), sm = G.sl.find((s) => /Dört Sonucu/.test(s.t));
    assert.equal(sc.lay, 'two'); ['Duyarlılık', 'Özgüllük', 'hasta kişilerin testte pozitif çıkma olasılığıdır'].forEach((k) => assert.ok(sc.metin.includes(k), k));
    assert.ok(sm.tablo); assert.deepEqual(sm.tablo.headers.slice(1), ['Pozitif', 'Negatif']); assert.deepEqual(sm.tablo.rows.map((r) => r[0]), ['Gerçek', 'Yanlış']);
    const g = G.sl[1]; assert.equal(g.v, 10); assert.ok(g.madde.includes('Duyarlılık ve Özgüllük')); assert.deepEqual(g.gundem, g.madde);
  });
  await test('C9 ölçüm kapsamı ve toplam: hedef kapasite tablosu ve depolama kapasitesi (MWh) işaretlenmez, gerçek MW/MWh hatası yakalanır; atıflı açıklanmış toplam hesap temeli istemez, dayanaksız türetilmiş toplam ister', async () => {
    const o = G.olcu; assert.equal(o.tablo, 0, 'hedef kapasite tablosu'); assert.equal(o.depo, 0, 'depolama kapasitesi enerji birimiyle yazılır');
    /* #93 §1 (F5): iki gerçek hata ayrı asetatta, her biri KENDİ gerekçesiyle sınanır. Önce ikisi tek asetattaydı ve "güç birimiyle YA DA enerji birimiyle"
       kabul ediliyordu: bulgu asetat başına bir kez yazıldığı için yalnız "üretim … MW" görünüyor, çekimli "kurulu gücü … MWh" (eski /kurulu güç/
       ç→c yumuşamasını kaçırıyordu) hiç yakalanmadığı hâlde test geçiyordu. Beklenti gevşetilmedi, sıkılaştırıldı. */
    assert.equal(o.gercek, 1, 'gerçek birim hatası (üretim MW): ' + JSON.stringify(o)); assert.ok(JSON.stringify(o.neden).includes('güç birimiyle'), JSON.stringify(o.neden));
    assert.equal(o.gercek2, 1, 'gerçek birim hatası (kurulu gücü MWh): ' + JSON.stringify(o)); assert.ok(JSON.stringify(o.neden2).includes('enerji birimiyle'), JSON.stringify(o.neden2));
    assert.equal(o.aciklanan, 0, 'açıklanmış bağımsız toplam'); assert.equal(o.turetilen, 1, 'dayanaksız toplam hâlâ sorulur');
  });
  summary();
})().catch((e) => { console.error(e); process.exit(1); });
