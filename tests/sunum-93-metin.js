/* ==========================================================================
   ACADEX — #93 T2 METİN: otomatik metin editörü · yoğunluk kuralları · asetat rolü (tests/sunum-93-metin.js)

   NEDEN VAR (06.12.2026): canlı v92'de üç deste (Rönesans, Güneş, Medical). Metin tarafındaki kökler:
     - Kaynakça asetatı (Medical 11: 123 sözcük, Rönesans 11: 99 sözcük) DENSE_SLIDE aldı ("ekran metnini kısalt ya da asetatı böl").
     - Üç "Etiket: cümle." birimi TEK madde/paragraf olarak basıldı (Rönesans 3 ve 10).
     - Kısaltma süreç adımını çıplak etikete indirdi (Rönesans 7: "Kuralların Esnetilmesi."), açıklama notta kaldı.
     - Model kısaltması sayıyı ve atıfı ekrandan düşürdü (Güneş 3), sözcüğü bozdu (Güneş 5 "gerçekleştmektedir").
     - Nota taşınan kuyruk cümle değildi ("Detail: Sensitivity definition: representing the true positive rate…", Medical 4) ve
       köprü cümlesinin ARDINA yazıldı.
   Senaryo kimlikleri görev sözleşmesindeki adlardır. B03 ve B04'ün tanımı sözleşmede ayrıca yazılı değildi; burada şöyle bağlandı:
     B01 uzun madde anlam yitirmeden kısalır (sayı/birim/atıf ekranda, kuyruk notta okunur cümle, köprü cümlesinden önce)
     B02 Rönesans 3: üç birim → üç madde → kart/kolon biçimi; istemci = sunucu; bölünmemesi gereken karşı örnekler
     B03 madde/süreç adımı çıplak etikete inmez (Rönesans 7 kökü: tzBol baş parçada yalnız uzunluk arıyordu)
     B04 model kısaltma bekçisi: düşen sayı/atıf, madde kaybı, çıplak etiket, bozuk yazım reddedilir; iş yerel onarıma düşer
     B05 kaynakça/kapak/gündem/kapanış DENSE_SLIDE/LONG_BULLETS almaz; yetim "warning" durumu kalmaz; mutasyon
     B06 kaynakçada GERÇEK taşma yine söylenir (TEXT_OVERFLOW / FONT_AT_MIN rol tanımaz)
     B10 temiz deste: deterministik metin onarımı iki kez koşunca rahat asetat değişmez
   Sunucu yanıtı, model önerisi ve fotoğraf adayları TAKLİTTİR: bu testler deterministik kuralların ve onarım zincirinin davranışını
   kanıtlar; canlı model kalitesini KANITLAMAZ. Fixture başarısı gerçek üretim başarısı değildir.
   A: saf dilimler (Node) · S: sunucu (gerçek Deno.serve yolu, Gemini/Groq/Tavily taklit) · C: gerçek Chrome (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-93-metin.js
   ========================================================================== */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { TESLIM } = require('./_teslim-guncel.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const ink = readSource('js/acadex-ink.js');
const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp('(?:^|\\n)(' + bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+)')); assert.ok(m, 'satır yok: ' + bas); return m[1]; };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FX = (ad) => JSON.parse(read('tests/fixtures/sunum-93-' + ad + '.json'));
const RON = FX('ronesans'), GUN = FX('gunes'), MED = FX('medical');
const soz = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
const ATIF = /\s*\[\d+(?:\s*[,–-]\s*\d+)*\]/g;

/* ---------- A: saf dilimler ---------- */
const metinKur = (src) => new Function('arr', cut(src, '  /* ===================== #93 METİN', '  /* #93 metin son */') + cut(src, '  var TZ_BAG = ', '  /* #86: plan penceresinin') +
  ';return { etiketBol, notaAyrinti, onCiplak, onKirpik, onKisaRed, tzBol, tzKisa, tzTam, KISALTMA, SIRA, FIILSAYI, BAGLI };')(arr);
const M = metinKur(ink);
const sunucuEtiket = (src) => new Function(['const BAGLI = ', 'const KISALTMA = ', 'const SIRA = ', 'const FIILSAYI = '].map((b) => satir(src, b)).join('\n') + '\n' + cut(src, 'const etiketBol = ', '/* Terim kolonlu liste') +
  '\nreturn { etiketBol, KISALTMA, SIRA, FIILSAYI, BAGLI };')();
const SE = sunucuEtiket(SRV);
const TEK = RON.beklenen.tekMadde;
/* bölünmemesi gereken karşı örnekler (#44/#47 bekçileri + etiket kuralı) */
const BOLUNMEZ = [
  'Dönem: Rönesans 14. Yüzyılda başladı ve Avrupa kültürünü değiştirdi.',
  '14. Yüzyıl: Giotto yaşamdan çizimi yeniden başlattı. 15. Yüzyıl: Perspektif kuralları yazıldı.',
  'Kurucu: Dr. Ahmet: bu alanın öncüsü olarak anılır.',
  'Yazar: F. Scott: Amerikalı romancı olarak tanınır.',
  'Toplantı: Saat 10:30 itibarıyla ölçüm alındı ve kayıt altına geçti.',
  'Yöntem: Anket, görüşme vb. Araç: Çevrim içi form kullanıldı.',
  'Tanım: Rönesans yeniden doğuştur. Bunlar şunlardır: resim, heykel ve mimari.',
  'Rönesans yeniden doğuştur. Ekonomik Temel: Ticaretin gelişmesi zengin bir sınıf yarattı.',
  'Tanım: Rönesans yeniden doğuştur. Coğrafi keşifler sayesinde ticaretin gelişmesi ve zengin bir sınıfın oluşması: bunların hepsi sanatı besledi.',
  'Tek etiket: yalnız bir cümle vardır ve bölünecek ikinci bir etiket yoktur.',
  'Sensitivity: the true positive rate, e.g. Specificity: is a different thing.'];
const BOLUNUR = [
  ['Risk: Kur dalgalanması maliyeti artırır. Fırsat: Yerli üretim ithalatı azaltır.', 2],
  ['Sensitivity: The probability that a test is positive in disease. Specificity: The probability that a test is negative without disease. Prevalence: The share of people who have the disease.', 3],
  ['Dönem: 14. yüzyıl ile 17. yüzyıl arası. Bölge: İtalya ve Kuzey Avrupa.', 2]];

test('B02a etiketli birimler: Rönesans 3 ve 10\'un tek maddesi üç birime ayrılır; sözcük eklenmez, atılmaz, sıra değişmez (fixture "birimler" ile birebir)', () => {
  TEK.asetat.forEach((no, k) => {
    const madde = RON.sunucu.slides[TEK.dizin[k]].bullets[0], u = M.etiketBol(madde);
    assert.deepEqual(u, TEK[String(no)].birimler, 'asetat ' + no); assert.equal(u.join(' '), madde, 'birleşim = özgün madde');
    assert.deepEqual(u.map((x) => x.split(':')[0]), TEK[String(no)].etiketler);
  });
  BOLUNUR.forEach(([x, n]) => { const u = M.etiketBol(x); assert.ok(u && u.length === n, x + ' → ' + JSON.stringify(u)); assert.equal(u.join(' '), x); });
});
test('B02b bölünmemesi gerekenler: sıra sayısı (14. Yüzyıl), kısaltma (Dr., F., vb., e.g.), saat (10:30), bağlı sözcükle başlayan "etiket", etiketsiz baş, uzun/virgüllü "etiket", tek etiket', () => {
  BOLUNMEZ.forEach((x) => assert.equal(M.etiketBol(x), null, x + ' → ' + JSON.stringify(M.etiketBol(x))));
  /* fixture'ın öteki bütün maddeleri (üç deste): hiçbiri bölünmez */
  [RON, GUN, MED].forEach((F) => F.sunucu.slides.forEach((s, i) => arr(s.bullets).forEach((b) => { if (F === RON && TEK.dizin.indexOf(i) >= 0) return; assert.equal(M.etiketBol(b), null, F.konu + ' ' + (i + 3) + ': ' + b.slice(0, 50)); })));
});
test('B02c istemci = sunucu: dört bekçi düzenli ifadesi birebir, etiketBol bütün örneklerde aynı sonucu verir', () => {
  ['KISALTMA', 'SIRA', 'FIILSAYI', 'BAGLI'].forEach((k) => { assert.equal(M[k].source, SE[k].source, k); assert.equal(M[k].flags, SE[k].flags, k + ' bayrak'); });
  const ornek = BOLUNMEZ.concat(BOLUNUR.map((x) => x[0])); [RON, GUN, MED].forEach((F) => F.sunucu.slides.forEach((s) => arr(s.bullets).forEach((b) => ornek.push(b))));
  ornek.forEach((x) => assert.deepEqual(M.etiketBol(x), SE.etiketBol(x), x.slice(0, 60)));
  /* gövde de aynı kural: iki kopyanın düzenli ifadeleri ve sayı sınırları birebir */
  const ist = cut(ink, '  var etiketBol = function', '  /* #93 §4 etiket son */'), sun = cut(SRV_K, 'const etiketBol = ', '/* Terim kolonlu liste');
  ['/^([^:.!?\\n]{2,48}):\\s+\\S/', '/([.!?…])\\s+(?=\\p{Lu}[^:.!?\\n]{1,47}:\\s+\\S)/gu', 'KISALTMA.test(sol) || (SIRA.test(sol) && !FIILSAYI.test(sol)) || !etiket(t.slice(m.index + m[0].length))', 'out.length >= 2 ? out : null'].forEach((k) => { assert.ok(ist.includes(k), 'istemci: ' + k); assert.ok(sun.includes(k), 'sunucu: ' + k); });
  assert.match(ist, /length <= 5 && !BAGLI\.test/); assert.match(sun, /length <= 5 && !BAGLI\.test/);
});
test('B02d mutasyon: sıra sayısı bekçisi kaldırılırsa "Dönem: … 14. Yüzyılda …" bölünür (B02b yakalar)', () => {
  const Mm = metinKur(degis(ink, "      if (KISALTMA.test(sol) || (SIRA.test(sol) && !FIILSAYI.test(sol)) || !etiket(t.slice(m.index + m[0].length))) continue;\n      out.push(sol.trim()); son = m.index + m[0].length;\n    }\n    out.push(t.slice(son).trim());\n    return out.length >= 2 ? out : null;\n  };\n  /* #93 §4 etiket son */",
    "      if (!etiket(t.slice(m.index + m[0].length))) continue;\n      out.push(sol.trim()); son = m.index + m[0].length;\n    }\n    out.push(t.slice(son).trim());\n    return out.length >= 2 ? out : null;\n  };\n  /* #93 §4 etiket son */"));
  assert.notEqual(Mm.etiketBol('Kurucu: Dr. Ahmet: bu alanın öncüsü olarak anılır.'), null, 'bekçisiz kopya kısaltmadan böler');
  assert.equal(M.etiketBol('Kurucu: Dr. Ahmet: bu alanın öncüsü olarak anılır.'), null);
});

test('B01a tzKisa: sayı, birim ya da atıf taşıyan kuyruk ekrandan düşmez (Güneş 3 özgün maddeleri hiç kısalmaz); çok etiketli paragraf tek "Terim: açıklama" gibi kısaltılmaz', () => {
  const g3 = GUN.sunucu.slides[0].bullets; assert.ok(g3.some((b) => /19 Kasım 2022/.test(b)) && g3.some((b) => /bin 400 MW/.test(b)));
  assert.equal(M.tzKisa(g3, false), null, 'sayılı maddeler olduğu gibi');
  g3.forEach((b) => { const k = M.tzKisa([b], false); if (k) { assert.ok(!/\d/.test(k.ek.join(' ').replace(k.b[0], '')) || k.ek[0] === b, 'nota giden kuyrukta sayı yok'); (b.match(/\d+(?:[.,]\d+)?/g) || []).forEach((n) => assert.ok(k.b[0].indexOf(n) >= 0, n + ' ekranda')); } });
  const SAYILI = 'Kıyı santralleri: Rüzgâr santralleri kıyı bölgelerinde yoğunlaşmış durumdadır, ayrıca kurulu güç 2024 yılında 12 GW düzeyine ulaşmıştır.';
  assert.equal(M.tzKisa([SAYILI], false), null, 'kuyrukta 2024 ve 12 GW: kısalmaz');
  TEK.dizin.forEach((i) => assert.equal(M.tzKisa(RON.sunucu.slides[i].bullets, false), null, 'çok etiketli paragraf tzKisa ile kısaltılmaz'));
  const COK = 'Risk: Kur dalgalanması ekipman maliyetini artırır. Fırsat: Yerli üretim ithalat bağımlılığını azaltır. Sonuç: Dengeli bir yatırım planı gerekir.';
  assert.ok(COK.length > 110); assert.equal(M.tzKisa([COK], false), null);
  /* eski davranışın kanıtı: TZ_COK bekçisi olmadan paragraf ilk etiketin cümlesine iner, öteki iki etiket "Risk:" terimiyle nota gider */
  const Mm = metinKur(degis(ink, "      if (m && TZ_COK.test(m[2])) { out.push(x); continue; }", ''));
  const es = Mm.tzKisa([COK], false); assert.ok(es && !/Fırsat/.test(es.b[0]) && /^Risk: Fırsat: /.test(es.ek[0]), 'mutasyon: ' + JSON.stringify(es));
});
test('B01b nota giden parça okunur cümledir: bağımsız kuyruk "Terim: kuyruk.", bağımlı kuyruk (ortaç, "such as") maddenin tamamı — canlı Medical 4 "Detail: Sensitivity definition: representing…" yinelenmez', () => {
  const m4 = MED.sunucu.slides[1].bullets, k = M.tzKisa(m4, true); assert.ok(k, 'Medical 4 kısalır');
  assert.equal(k.b[0], 'Sensitivity definition: The probability that a test will be positive in a patient with disease');
  k.ek.forEach((e, i) => { assert.equal(e, m4[i], 'bağımlı kuyruk: nota maddenin tamamı'); assert.doesNotMatch(e, /^[^:]+: (?:representing|making)\b/, 'sarkan ortaç parçası yok'); });
  const TR = 'Şebeke dengesi: Depolama sistemleri akşam talebini karşılayabilmektedir, böylece şebeke operatörleri pik saatlerde rahatlamaktadır.';
  const t = M.tzKisa([TR], false); assert.equal(t.b[0], 'Şebeke dengesi: Depolama sistemleri akşam talebini karşılayabilmektedir'); assert.equal(t.ek[0], 'Şebeke dengesi: böylece şebeke operatörleri pik saatlerde rahatlamaktadır.');
  const NK = 'Rönesans döneminde Floransa sanatın ve bilimin merkezi oldu; ilerleyen yıllarda Medici ailesinin himayesi altında ressamlar ve mimarlar kenti dönüştürdü.';
  const n = M.tzKisa([NK], false); assert.equal(n.ek[0], 'İlerleyen yıllarda Medici ailesinin himayesi altında ressamlar ve mimarlar kenti dönüştürdü.', 'terimsiz bağımsız kuyruk büyük harfle başlar (TR i → İ)');
});
test('B01c not eki: "Ayrıntı:/Detail:" notun kendi metninden sonra ama köprü cümlesinden ÖNCE; atıf işareti nota gitmez; aynı parça iki kez yazılmaz; ikinci ekleme ikinci etiket açmaz', () => {
  const not = GUN.sunucu.slides[0].notes; assert.match(not, /Şimdi, lisanslı depolamalı güneş enerjisi projelerinin[^.]*\.$/);
  const y = M.notaAyrinti(not, ['Sektörel etki: böylece dış kaynaklara bağımlılık azalmaktadır [1, 3]'], false);
  const iA = y.indexOf('Ayrıntı: '), iK = y.indexOf('Şimdi, lisanslı'); assert.ok(iA > 0 && iK > iA, 'ek köprüden önce: ' + y.slice(-260));
  assert.ok(/\.$/.test(y) && y.slice(iK) === not.slice(not.indexOf('Şimdi, lisanslı')), 'köprü cümlesi son söz ve bölünmedi'); assert.doesNotMatch(y, /\[\d/, 'atıf işareti notta yok');
  assert.match(y, /Ayrıntı: Sektörel etki: böylece dış kaynaklara bağımlılık azalmaktadır\. Şimdi/);
  assert.equal(M.notaAyrinti(y, ['Sektörel etki: böylece dış kaynaklara bağımlılık azalmaktadır [1, 3]'], false), y, 'aynı parça yinelenmez');
  const y2 = M.notaAyrinti(y, ['İkinci parça'], false); assert.equal(y2.split('Ayrıntı: ').length, 2, 'tek etiket'); assert.ok(y2.indexOf('İkinci parça.') < y2.indexOf('Şimdi, lisanslı'));
  const en = MED.sunucu.slides[2].notes; assert.match(en, /We will now look at[^.]*\.$/); const e = M.notaAyrinti(en, ['A detail'], true); assert.ok(e.indexOf('Detail: A detail.') < e.indexOf('We will now look at') && e.indexOf('Detail: ') > 0);
  assert.equal(M.notaAyrinti('Kısa not', ['Parça'], false), 'Kısa not Ayrıntı: Parça.', 'köprü yoksa sona'); assert.equal(M.notaAyrinti('', ['Parça.'], true), 'Detail: Parça.');
  /* köprü olmayan son cümle (Güneş 10 "Bu sunum, …") bölünmez, ek sona gelir */
  const son = GUN.sunucu.slides[7].notes, s2 = M.notaAyrinti(son, ['Ek'], false); assert.ok(s2.indexOf(son) === 0 && /Ayrıntı: Ek\.$/.test(s2));
});

test('B03a çıplak etiket: Rönesans 7 süreç adımları ("Adım n: Etiket — açıklama") kısaltılmaz; eski tzBol etiketi ekranda bırakıp açıklamayı nota yolluyordu', () => {
  const b7 = RON.sunucu.slides[4].bullets; assert.equal(b7.length, 3); assert.ok(b7.every((b) => /^Adım \d: .+ — .+\.$/.test(b)));
  assert.equal(M.tzKisa(b7, false), null, 'hiçbir adım kısalmaz');
  b7.forEach((b) => { const g = b.replace(/^Adım \d: /, ''); assert.equal(M.tzBol(g, false), null, g.slice(0, 40)); assert.equal(M.tzTam(g.split(' — ')[0], false), false, 'etiket tam önerme değil'); });
  GUN.sunucu.slides[3].bullets.forEach((b) => { const k = M.tzKisa([b], false); assert.ok(!k || !/^Adım \d: [^—]+\.?$/.test(k.b[0]) || / — /.test(k.b[0]), 'Güneş 6 adımı etikete inmez: ' + JSON.stringify(k && k.b)); });
  /* kök: eski kural (ilk sınır + "baş ≥ 20 harf") geri gelirse adım etikete iner */
  const eski = "  var tzBol = function (g) {\n    var c = g.split(/;\\s+|\\s+[—–]\\s+|(?<=[a-zçğıöşü)\\]])\\.\\s+(?=[A-ZÇĞİÖŞÜ])/)[0];\n    if (c.length >= g.length - 2) { var mm = TZ_BAG.exec(g); c = mm ? g.slice(0, mm.index) : g; }\n    c = c.replace(/[\\s,;:.]+$/, ''); var kuyruk = g.slice(c.length).replace(/^[\\s,;:.—–-]+/, '').trim();\n    if (!kuyruk || c.length < 20 || !tzKuyruk(kuyruk)) return null;\n    return { c: c, k: kuyruk, tam: true };\n  };\n  var tzKisa = function (b, en) {";
  const a = ink.indexOf('  var tzBol = function (g, en, ust) {'), z = ink.indexOf('  var tzKisa = function (b, en) {'); assert.ok(a > 0 && z > a);
  const Mm = metinKur(ink.slice(0, a) + eski + ink.slice(z + '  var tzKisa = function (b, en) {'.length));
  const k = Mm.tzKisa(b7, false); assert.ok(k, 'eski kural kısaltır'); assert.equal(k.b[0], 'Adım 1: Yüksek Rönesans Ustalarının Mirası', 'canlıdaki çıplak etiket'); assert.match(k.ek[0], /Michelangelo ve diğer büyük ustaların/);
});
test('B03b tam önerme sınaması TR = EN: etiket (Başlık Biçimi, ≤ 3 sözcük) ve yüklemsiz ad öbeği ekranda tek başına kalmaz; çekimli fiille biten baş kalır; kısaltma cümle sonu değildir', () => {
  [['Yüksek Rönesans Ustalarının Mirası', false], ['Kuralların Esnetilmesi', false], ['Venedikli Maniyeristler', false], ['Leonardo ve diğer büyük ustaların kişisel tarzları', false],
    ['Rüzgâr santralleri kıyı bölgelerinde yoğunlaşmış durumdadır', true], ['Depolama sistemleri akşam talebini karşılayabilmektedir', true], ['Sanatçılar klasik denge kurallarını bir kenara bıraktı', true]].forEach(([c, bek]) => assert.equal(M.tzTam(c, false), bek, 'TR ' + c));
  [['High Renaissance Masters And Their Legacy', false], ['The three great masters of the period', false], ['Sensitivity definition', false],
    ['Wind farms are concentrated in the coastal regions of the country', true], ['Universal population-based screening involves testing all individuals in a specified category', true], ['Storage systems can now cover most of the evening demand peak', true]].forEach(([c, bek]) => assert.equal(M.tzTam(c, true), bek, 'EN ' + c));
  assert.equal(M.tzBol('The three great masters of the High Renaissance period, including Leonardo and Raphael, changed painting for the following generations.', true), null, 'yüklemsiz baş ekranda kalmaz');
  const dr = M.tzBol('Araştırmayı yürüten ekibin başında uzun yıllardır Prof. Demir bulunmaktadır; ekip ayrıca saha çalışmalarını sürdürmektedir.', false);
  assert.ok(dr && /Prof\. Demir bulunmaktadır$/.test(dr.c), 'kısaltma noktası sınır değil: ' + JSON.stringify(dr));
});

test('B04a model kısaltma bekçisi (saf): madde kaybı, düşen atıf, çıplak etiket ve içinden harf düşmüş sözcük reddedilir; meşru kısaltma geçer', () => {
  const uc = TEK['3'].birimler.join('\n'), tek = TEK['3'].madde;
  assert.equal(M.onKisaRed(uc, tek, 'ul', true), 'satir', 'üç madde tek paragrafa çökmüş (canlı Rönesans 3/10 onarım sonrası)');
  assert.equal(M.onKisaRed(uc, uc.replace(' büyük bir değişim', ' bir değişim'), 'ul', true), null, 'madde sayısı aynı, sözcük silinmiş: geçer');
  const g = GUN.sunucu.slides[0].bullets.map((b, i) => b + (i === 2 ? ' [1, 3]' : '')).join('\n');
  assert.equal(M.onKisaRed(g, g.replace(' [1, 3]', ''), 'ul', true), 'atifdus'); assert.equal(M.onKisaRed(g, g.replace(' [1, 3]', ' [1]'), 'ul', true), 'atifdus', 'atıf numarası eksilmiş');
  assert.equal(M.onKisaRed(g, g.replace(' [1, 3]', ''), 'ul', false), null, 'yoğunluk işi değilse atıf kuralı onDenetle\'nin kendi denetimlerinde');
  const b7 = RON.sunucu.slides[4].bullets.join('\n');
  assert.equal(M.onKisaRed(b7, b7.replace(/ — Sanatçılar[^\n]+/, '.'), 'ul', true), 'etiket', 'canlı Rönesans 7: "Adım 2: Kuralların Esnetilmesi."');
  assert.equal(M.onKisaRed(b7, b7.replace(' bir kenara bırakarak', ''), 'ul', true), null);
  const eski5 = 'Yerli üretim: Pomega Enerji, Ankara Polatlı\'da pil hücresi üretimi gerçekleştirmektedir.';
  assert.equal(M.onKisaRed(eski5, GUN.sunucu.slides[2].bullets[1], 't', true), 'yazim', 'canlı Güneş 5: "gerçekleştmektedir"'); assert.equal(M.onKirpik(eski5, GUN.sunucu.slides[2].bullets[1]), 'gerçekleştmektedir');
  [['The programme increased sensitivity in screening.', 'The programme increase sensitivity in screening.'], ['Kapasite önemli ölçüde yükselmiştir.', 'Kapasite ölçüde yükselmiştir.'], ['Screenings were organised nationally.', 'Screening was organised nationally.']].forEach(([a, b]) => assert.equal(M.onKirpik(a, b), null, b));
  assert.equal(M.onKirpik('The development of screening programmes continued.', 'The developent of screening programmes continued.'), 'developent');
});
test('B04b bekçi onDenetle\'ye bağlı ve sunucu istemi aynı sözleşmeyi söyler: sayı/birim nota taşınarak da düşemez; reddedilen yoğunluk önerisi yerel onarıma düşer; TR/EN ret metni var', () => {
  const od = cut(ink, '  var onDenetle = function (P, T, d) {', '  /* model yanıtı → öneri');
  assert.match(od, /if \(gev && typeof onKisaRed === 'function'\) \{ var kr = onKisaRed\(eski, y, e\.type, tasi\); if \(kr\) return kr; \}/);
  assert.doesNotMatch(od, /if \(!tasi && onSayilar\(eski\)/, 'sayı kuralında nota taşıma istisnası kalmadı'); assert.doesNotMatch(od, /!\(tasi && yt\.every/, 'birim/olgu kuralında da');
  const im = cut(ink, '  var imModel = function (P, d, cagir, oto) {', '  /* uygulama: tek undo'); assert.match(im, /if \(v && Q\.notaTasi && ON_ASETAT\[m\.x\.code\]\)/); assert.match(im, /m\.red = 'yerel'; m\.redNeden = v;/);
  const red = satir(ink, '  var ON_RED_TR = { satir: ');
  [['satir', 'Madde sayısı azalmış; maddeler tek paragrafa birleştirilmez.'], ['atifdus', 'Kaynak numarası ekrandan düşmüş.'], ['etiket', 'Madde yalnız etiketine indirilmiş; açıklama ekranda kalmalı.'], ['yazim', 'Bir sözcüğün yazımı bozulmuş.']].forEach(([k, tr]) => {
    assert.ok(red.includes(k + ": '" + tr + "'"), k); assert.ok(ink.includes("'" + tr + "': '"), 'EN karşılığı: ' + tr); });
  const sis = cut(SRV_K, 'const ON_SISTEM = (dil: string) => `', '`;');
  ['never answer insufficient_evidence for them', 'Keep the same number of lines', 'keep every number, unit and [n] citation in its line', 'never only its label', 'do not introduce new words', 'never change the spelling'].forEach((k) => assert.ok(sis.includes(k), k));
  assert.ok(sis.length < 4200, 'onarım istemi kısa kalır (' + sis.length + ' harf; istek gövdesi sınırı 12 KB ayrı)'); assert.match(SRV_K, /const TO_SISTEM = \(dil: string\) => ON_SISTEM\(dil\)\.replace\(/, 'toplu onarım aynı sözleşmeyi miras alır');
});

/* ---------- S: sunucu, gerçek Deno.serve yolu (Gemini/Groq/Tavily taklit) ---------- */
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const KAYNAK = [{ url: 'https://www.sanat.gov.tr/ronesans', title: 'Rönesans sanatı', content: TEK['3'].madde, raw_content: TEK['3'].madde + ' ' + TEK['10'].madde + ' Giotto yaşamdan çizimi yeniden başlattı. Rönesans yeniden doğuş anlamına gelir.', score: 0.9, published_date: '2025-02-01' },
  { url: 'https://www.kultur.gov.tr/ronesans-donemleri', title: 'Rönesans dönemleri', content: 'Rönesans 14. yüzyılda İtalya\'da başladı.', raw_content: 'Rönesans 14. yüzyılda İtalya\'da başladı ve 17. yüzyıla kadar sürdü. Sanatçılar doğaya sadık tasvirler üretti. ' + TEK['10'].madde, score: 0.8, published_date: '2025-01-10' }];
const ARAMA = { queries: ['rönesans sanatı', 'rönesans dönemleri'], en: 'renaissance art' };
const YAZAR = { title: 'Rönesans Sanatı', cover_image: { q: '', entity: '' }, slides: [
  { title: RON.sunucu.slides[0].title, kind: 'list', bullets: [TEK['3'].madde], notes: 'n', src: [1] },
  { title: 'Sanatın yeniden doğuşu', kind: 'quote', bullets: [TEK['10'].madde], notes: 'n', src: [1] },
  { title: 'Tek cümlelik ifade', kind: 'list', bullets: ['Dönem: Rönesans 14. Yüzyılda başladı ve Avrupa kültürünü değiştirdi.'], notes: 'n', src: [1] },
  { title: 'Giotto ve yaşamdan çizim', kind: 'list', bullets: ['Giotto yaşamdan çizimi yeniden başlattı.', 'Rönesans yeniden doğuş anlamına gelir.', 'Sanatçılar doğaya sadık tasvirler üretti.'], notes: 'n', src: [1] },
  { title: RON.sunucu.slides[7].title, kind: 'list', bullets: [TEK['10'].madde], notes: 'n', src: [1] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const sunucuKos = async (kaynak) => {
  const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: KAYNAK }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join('');
      if (/SOURCES:/.test(us)) return gm(JSON.stringify(YAZAR));
      return /web research/i.test((g.systemInstruction && g.systemInstruction.parts[0].text) || '') ? gm(JSON.stringify(ARAMA)) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) return gq(JSON.stringify(ARAMA)); if (!/SOURCES:/.test(us)) return gq('{}'); return gq(JSON.stringify(YAZAR));
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'research', topic: 'Rönesans dönemi sanatı', slideCount: 7, contentCount: 5, tone: 'academic', language: 'tr', meaningCheck: false, expandNotes: false }) }));
    return { status: x.status, j: await x.json() }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
test('B02e sunucu (gerçek istek yolu): tek maddelik etiketli paragraf listede, alıntıda ve SON asetatta üç maddeye ayrılır (tek madde işleminden önce); sıra sayılı tek cümle bölünmez; sayım engine.kayip.etiket', async () => {
  const r = await sunucuKos(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const S = r.j.slides;
  const ilk = S.find((s) => s.title === RON.sunucu.slides[0].title), son = S[S.length - 1], al = S.find((s) => s.title === 'Sanatın yeniden doğuşu');
  assert.ok(ilk && al && son, S.map((s) => s.title).join(' | ')); assert.equal(son.title, RON.sunucu.slides[7].title, 'son asetat');
  assert.deepEqual(ilk.bullets, TEK['3'].birimler); assert.deepEqual(son.bullets, TEK['10'].birimler, 'son asetat da ayrılır (uzunBol son asetata bakmaz)');
  assert.deepEqual(al.bullets, TEK['10'].birimler); assert.equal(al.kind, 'list', 'etiketli birimlere ayrılan "alıntı" listedir'); assert.equal(ilk.kind, 'list');
  const tek = S.find((s) => s.title === 'Tek cümlelik ifade'); assert.ok(!tek || tek.bullets.length === 1, 'sıra sayılı tek cümle bölünmedi: ' + JSON.stringify(tek && tek.bullets));
  assert.ok(S.every((s) => !arr(s.bullets).some((b) => /Yüzyılda başladı/.test(b)) || arr(s.bullets).filter((b) => /Yüzyılda başladı/.test(b))[0] === YAZAR.slides[2].bullets[0]), '"14. Yüzyılda" cümlesi bütün');
  assert.equal(r.j.engine.kayip.etiket, 9, 'üç asetat × üç birim'); assert.equal(S.length, 5, 'asetat sayısı değişmez');
  assert.ok(ilk.warn.every((i) => /\d/.test(ilk.bullets[i])), 'uyarı dizini bölünmüş maddelerle: ' + JSON.stringify(ilk.warn));
});
test('B02f mutasyon: sunucudaki ayırma çağrısı kaldırılırsa asetat yine tek paragraf kalır (B02e yakalar)', async () => {
  const m = derle(degis(SRV_K, 'bullets0.flatMap((b: string) => { const u = etiketBol(b); if (!u) return [b]; etk += u.length; return u; })', 'bullets0.slice()'));
  const r = await sunucuKos(m); assert.equal(r.status, 200); const son = r.j.slides[r.j.slides.length - 1];
  assert.equal(son.bullets.length, 1, 'eski davranış: tek paragraf'); assert.equal(soz(son.bullets[0]) > 50, true);
});

/* ---------- C: gerçek Chrome + üretim hattı ---------- */
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = (F, o) => new Promise((res, rej) => {
  o = o || {}; const { W, sayfa } = duzenek(o.ink ? { ink: o.ink } : undefined); const H = yeniSunucu({ senkron: true });
  H.srv.listen(0, '127.0.0.1', () => {
    const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = ${JSON.stringify(F)}, X = window.__X; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.__model = null; window.__cagri = [];
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__cagri.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F.sunucu)); /* #95-R4 B02-B: gerçek sunucu her üretimde ek çağrı bileti (engine.ek) döndürür; otomatik toplu onarım ancak biletle gider. Taklit toplu_onar bileti sınamaz. */ sv.engine = Object.assign({}, sv.engine, ${JSON.stringify(TESLIM)} /* #96-E2E: güncel sunucunun sürüm/derleme/teslim kapısı (kayıt v93) */, { ek: (sv.engine && sv.engine.ek) || { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); r({ data: sv, error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    if (name === 'sunum-research' && b.action === 'toplu_onar' && window.__model) return Promise.resolve({ data: window.__model(b), error: null });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  Qp('[data-pl-go]').click(); await bekle(1500);
  R.kurgu = X.ic('strips.map(function (s) { return { t: s.t, k: s.k, b: (s.b || []).slice(), l: spDuzen(s).l }; })');
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  var SL = "deck.slides.map(function (s) { return { id: s.id, lay: s.lay, v: s.v || 0, rol: asetatRol(s), t: titleOf(s), notes: s.notes || '', kutu: s.els.filter(function (e) { return (e.type === 't' || e.type === 'ul') && !e.muted && e.text; }).map(function (e) { return { tip: e.type, text: e.text, size: e.size }; }), madde: slaytMaddeleri(s), soz: kkSoz(bodyOf(s)) }; })";
  var QA = "qaListe(deck).bulgu.map(function (x) { return { code: x.code, sev: x.severity, s: x.slideIndex, why: x.why, src: x.sources }; })";
  X.ic("window.__ys = function (t, b) { var s = newSlide('list', t, b, { zorla: 1 }); if (!s.els.some(function (e) { return e.type === 'ul' && !e.muted; })) { s.els = LAY.list.f(t, b, { zorla: 1 }); s.v = 0; } return s; }; 1");
  R.sl = X.ic(SL); R.qa = X.ic(QA); R.dil = X.ic('deck.lang');
  ${o.sonra || ''}
  `;
    const html = sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
    const f = path.join(W, 'c93.html'); fs.writeFileSync(f, html);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m || !m[1].trim()) return rej(new Error('diag yok ya da boş (sayfa betiği tamamlanmadı)'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});

/* ---- sayfa betikleri (String.raw: ters eğik çizgiler sayfaya olduğu gibi gider) ---- */
const SONRA_RON = String.raw`
  var NOT = 'Depolama yatırımları hız kazanmıştır. Şimdi, bu yatırımları destekleyen teşvik yapısını ele alacağız.';
  var ul = "function (z) { return z.type === 'ul' && !z.muted; }";
  /* --- B05: kayıtlı puan dense_slides taşıyor (yönetmenin kendi ölçümü; modüle dokunulmaz) --- */
  X.ic("deck.quality = { score: 90, pass: true, issues: ['dense_slides'] }; deck.qualityKey = deckKey(deck); 1");
  var QI = "(function () { var q = qaIcerik(deck); return { durum: q.durum, bulgu: q.bulgu.map(function (z) { return z.code + '@' + z.slide; }) }; })()";
  R.b05 = { tam: X.ic(QI), liste: X.ic("qaListe(deck).bulgu.map(function (z) { return z.code + '@' + (z.slideIndex == null ? '-' : z.slideIndex + 1); })") };
  R.b05.mini = X.ic("(function () { var tum = deck.slides; deck.slides = [tum[0], tum[1], tum[2], tum[tum.length - 2], tum[tum.length - 1]]; deck.qualityKey = deckKey(deck); var o = { rol: deck.slides.map(asetatRol), soz: deck.slides.map(function (s) { return kkSoz(bodyOf(s)); }) }; o.temiz = " + QI + "; var k0 = kokYerel, q0 = qaIcerik, y0 = kkYogun; kkYogun = function (s) { var w = s && Array.isArray(s.els) ? kkSoz(bodyOf(s)) : 0; return w > KOK_YOGUN ? w : 0; }; o.mutRol = " + QI + "; kkYogun = y0; qaIcerik = eval('(' + q0.toString().replace('issKalan.length || yerel', 'iss.length || yerel') + ')'); o.mutYetim = " + QI + "; qaIcerik = q0; o.geri = " + QI + "; deck.slides = tum; deck.qualityKey = deckKey(deck); return o; })()");
  /* yapısal asetat ağır metin taşısa da yoğunluk/uzun madde bulgusu almaz; aynı metin içerik asetatında alır */
  var AGIR = []; for (var a = 0; a < 6; a++) AGIR.push('Bu madde sıradan bir içerik asetatında olsaydı hem asetatın toplam sözcük sayısını hem de tek maddenin uzunluğunu açıkça aşardı ve bulgu üretirdi');
  R.b05.agir = X.ic("(function () { var B = " + JSON.stringify(AGIR) + ", o = {}, n = deck.slides.length; var kod = function (i) { return qaIcerik(deck).bulgu.filter(function (z) { return z.slide === i + 1 && /^(DENSE_SLIDE|LONG_BULLETS)$/.test(z.code); }).map(function (z) { return z.code; }).sort(); }; [0, 1, n - 1].forEach(function (i) { var s = deck.slides[i], e = { id: 'agir' + i, type: 'ul', x: 80, y: 420, w: 1100, h: 200, size: 14, text: B.join('\\n') }; s.els.push(e); deck.qualityKey = deckKey(deck); o[asetatRol(s)] = { soz: kkSoz(bodyOf(s)), kod: kod(i) }; s.els.pop(); }); var c = window.__ys('Sıradan içerik', B); deck.slides.splice(3, 0, c); fitSlide(c); deck.qualityKey = deckKey(deck); o.icerik = { rol: asetatRol(c), soz: kkSoz(bodyOf(c)), kod: kod(3) }; deck.slides.splice(3, 1); deck.qualityKey = deckKey(deck); return o; })()");
  /* --- eşikler: düz listede 95 sözcük / 18 sözcük gevşemedi --- */
  var SZ = 'kaynak sistem ölçüm değer sonuç yöntem süreç yapı düzey etki alan konu bölüm örnek durum koşul'.split(' ');
  var cumle = function (n, k) { var o = []; for (var j = 0; j < n; j++) o.push(SZ[(j + k) % SZ.length]); return o.join(' '); };
  var E = { s95: [cumle(16, 0), cumle(16, 1), cumle(16, 2), cumle(16, 3), cumle(16, 4), cumle(15, 5)], s96: [cumle(16, 0), cumle(16, 1), cumle(16, 2), cumle(16, 3), cumle(16, 4), cumle(16, 5)], m18: [cumle(18, 0), cumle(12, 3), cumle(12, 6)], m19: [cumle(19, 0), cumle(12, 3), cumle(12, 6)], k18: [cumle(18, 0), cumle(18, 1), cumle(18, 2), cumle(18, 3), cumle(18, 4)], k19: [cumle(19, 0), cumle(18, 1), cumle(18, 2), cumle(18, 3), cumle(18, 4)], p28: [cumle(28, 0), cumle(10, 3), cumle(10, 6)], p29: [cumle(29, 0), cumle(10, 3), cumle(10, 6)] };
  R.esik = X.ic("(function () { var E = " + JSON.stringify(E) + ", o = {}; Object.keys(E).forEach(function (k) { var c = window.__ys('Sıradan içerik', E[k]); deck.slides.splice(3, 0, c); fitSlide(c); deck.qualityKey = deckKey(deck); var u = c.els.filter(" + ul + ")[0], iz = kkIz(u); o[k] = { soz: kkSoz(bodyOf(c)), ul: c.els.filter(" + ul + ").length, kuculdu: !!iz && (iz.son < iz.taban || u.size < iz.taban), kod: qaIcerik(deck).bulgu.filter(function (z) { return z.slide === 4 && /^(DENSE_SLIDE|LONG_BULLETS)$/.test(z.code); }).map(function (z) { return z.code; }).sort() }; deck.slides.splice(3, 1); }); deck.qualityKey = deckKey(deck); o.sabit = [KOK_YOGUN, KOK_MADDE, KOK_PARAGRAF, KOK_YOGUN_ALAN]; return o; })()");
  /* uzun paragraf "t" kutusunda: sığsa da 28 sözcüğü aşan içerik kutusu bulgudur; kısa kutu ve başlık değildir */
  R.kutu = X.ic("(function () { var c = window.__ys('Sıradan içerik', ['Kısa madde burada', 'İkinci kısa madde']); var uz = " + JSON.stringify(cumle(34, 0)) + "; c.els.push({ id: 'kutu1', type: 't', x: 80, y: 430, w: 1100, h: 180, size: 16, text: uz }); c.els.push({ id: 'kutu2', type: 't', x: 80, y: 620, w: 600, h: 40, size: 16, text: 'Kısa bir açıklama kutusu' }); deck.slides.splice(3, 0, c); deck.qualityKey = deckKey(deck); var o = { uzun: kkKutuUzun(c.els[c.els.length - 2], c), kisa: kkKutuUzun(c.els[c.els.length - 1], c), kod: qaIcerik(deck).bulgu.filter(function (z) { return z.slide === 4 && z.code === 'LONG_BULLETS'; }).map(function (z) { return z.el; }) }; deck.slides.splice(3, 1); deck.qualityKey = deckKey(deck); return o; })()");
  /* --- B01: gerçek asetatta kısaltma --- */
  var B1 = ['Kıyı santralleri: Rüzgâr santralleri 2024 yılında 12 GW kurulu güce ulaşmıştır, böylece şebeke operatörleri pik saatlerde rahatlamaktadır [1, 3]', 'Depolama: Batarya sistemleri akşam talebinin %40 kadarını karşılayabilmektedir, ayrıca yeni yatırımlar bölgesel dengeyi güçlendirmektedir [2]', 'Yerli üretim: Ankara Polatlı tesisinde pil hücresi üretimi sürmektedir; ilerleyen dönemde tedarik zinciri daha da güçlenecektir.'];
  var B1S = B1.slice(); B1S[1] = 'Depolama: Batarya sistemleri akşam talebini karşılayabilmektedir, ayrıca kurulu depolama gücü 2030 yılında 2,1 GW olacaktır [2]';
  R.b01 = X.ic("(function () { var dene = function (b, t, not, d) { var s = window.__ys(t, b); s.notes = not; fitSlide(s); var e = s.els.filter(" + ul + ")[0], iz = {}, o = { once: e.text.split('\\n') }; o.n = imKisaDene(d, s, true, iz); o.iz = iz; o.text = e.text.split('\\n'); o.notes = s.notes; o.n2 = imKisaDene(d, s, true); o.text2 = e.text.split('\\n'); o.notes2 = s.notes; return o; }; return { a: dene(" + JSON.stringify(B1) + ", 'Depolama ve şebeke', " + JSON.stringify(NOT) + ", deck), s: dene(" + JSON.stringify(B1S) + ", 'Depolama ve şebeke', " + JSON.stringify(NOT) + ", deck), en: dene(" + JSON.stringify(F.med4) + ", 'Sensitivity and Specificity', " + JSON.stringify(F.med4not) + ", { lang: 'en' }) }; })()");
  /* --- B02 onarım yolu: kayıtlı destede tek paragraf (canlı çıktı) → ayrı maddeler; uyarı ve atıf --- */
  R.b02 = X.ic("(function () { var s = window.__ys('Kapsam', [" + JSON.stringify(F.tek3 + ' [2, 3]') + "]); s.notes = " + JSON.stringify(NOT) + "; var e = s.els.filter(" + ul + ")[0]; e.warn = [e.text]; e.why = {}; e.why[e.text] = 'doğrula'; deck.slides.splice(3, 0, s); fitSlide(s); var o = { once: IM_OLCU.LONG_BULLETS(s) }; var x = { id: 'LONG_BULLETS@4', code: 'LONG_BULLETS', severity: 'info', slideIndex: 3, els: [String(e.id)], why: [], sources: ['content'] }; var P = imPlan(deck, [x], false); o.plan = { oto: P.oto.map(function (z) { return z.tur; }), model: P.model.length, elle: P.elle.length }; var r = imUygula(P, deck); o.yap = r.yapilan; o.geri = r.geriAlinan; s = deck.slides[3]; e = s.els.filter(" + ul + ")[0]; o.text = e.text.split('\\n'); o.warn = e.warn; o.why = e.why; o.notes = s.notes; o.sonra = IM_OLCU.LONG_BULLETS(s); o.n2 = imKisaDene(deck, s, true); o.text2 = e.text.split('\\n'); undo(); o.geriAl = deck.slides[3].els.filter(" + ul + ")[0].text.split('\\n').length; deck.slides.splice(3, 1); return o; })()");
  /* --- B03: süreç adımları gerçek asetatta --- */
  R.b03 = X.ic("(function () { var s = window.__ys('Maniyerizm', " + JSON.stringify(F.adim7) + "); s.notes = " + JSON.stringify(NOT) + "; fitSlide(s); var e = s.els.filter(" + ul + ")[0], n = imKisaDene(deck, s, true); return { n: n, text: e.text.split('\\n'), notes: s.notes }; })()");
  /* --- B04: model önerisi bekçiden geçer mi (taklit model; gerçek imModel → onSema → onDenetle zinciri) --- */
  window.__mut = null; window.__model = function (b) { return { durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { var t = j.hedefler[0]; return { i: i, oneri: { issue_code: j.kod, proposal_type: 'wording_only', targets: [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: window.__mut(t.metin) }], evidence: [], preserved_facts: [], added_facts: [], reason: 'kısa', limitations: [] } }; }) }; };
  var kur = "(function (b) { var s = window.__ys('Depolamalı GES dönemi', b); s.notes = " + JSON.stringify(NOT) + "; deck.slides.splice(3, 0, s); fitSlide(s); var e = s.els.filter(" + ul + ")[0]; var x = { id: 'LONG_BULLETS@4', code: 'LONG_BULLETS', severity: 'info', slideIndex: 3, els: [String(e.id)], why: [], sources: ['content'] }; var T = onHedef(x, deck), I = T.yok ? null : onIstek(T, deck); window.__P = { oto: [], model: T.yok ? [] : [{ tur: 'model', x: x, T: T, I: I }], elle: [], top: 1 }; return { yok: T.yok || null }; })";
  var bitir = "(function () { var m = window.__P.model[0], o = { red: m ? m.red || null : 'yok', neden: m ? m.redNeden || null : null, P: !!(m && m.P), oto: window.__P.oto.map(function (z) { return z.tur; }) }; if (o.oto.length) { var r = imUygula({ oto: window.__P.oto, model: [], elle: [], top: 1 }, deck); o.yap = r.yapilan; var s = deck.slides[3]; o.text = s.els.filter(" + ul + ")[0].text.split('\\n'); o.notes = s.notes; } deck.slides.splice(3, 1); return o; })()";
  var dene = async function (b, mut) { var o = { kur: X.ic(kur + '(' + JSON.stringify(b) + ')') }; window.__mut = mut; o.m = await X.ic("imModel(window.__P, deck)"); o.son = X.ic(bitir); return o; };
  var G3 = F.gun3; R.b04 = {};
  R.b04.sayi = await dene(G3, function (t) { return t.replace("iki haftada toplam bin 400 MW'ı aşan ", ''); });
  R.b04.atif = await dene(G3, function (t) { return t.replace(' [1, 3]', ''); });
  R.b04.satir = await dene(G3, function (t) { return t.split('\n').join(' '); });
  /* #95-R1 §4: model yalnız hedef aralığı görür (uzun satırlar 2–3); mutasyonlar aralıktaki satırda yapılır (önce aralık dışı satır 4–5 → mutasyon hiç uygulanmıyordu) */
  R.b04.yazim = await dene(G3, function (t) { return t.replace('saklanmasıyla', 'saklanmsıyla'); });
  R.b04.etiket = await dene(G3, function (t) { return t.replace(/Depolama sistemi: [^\n]+/, 'Depolama sistemi.'); });
  R.b04.iyi = await dene(G3, function (t) { return t.replace(' Mustafa Yılmaz', ''); });
  R.b04.yerel = await dene(F.kisalir, function (t) { return t.split('\n').join(' '); });
  R.b04.girdi = { g3: G3, kisalir: F.kisalir };
  /* --- B10: temiz asetat değişmez; onarım iki turda durulur --- */
  R.b10 = X.ic("(function () { var gor = function () { return deck.slides.map(function (s) { return JSON.stringify([s.id, s.lay, s.v || 0, s.els.map(function (e) { return [e.type, e.text || '', e.size || 0, e.x, e.y, e.w, e.h, e.warn || null]; }), s.notes || '']); }); }; var dogrudan = function () { return deck.slides.map(function (s) { return imKisaDene(deck, s, false); }); }; var o = { ilk: dogrudan() }; var s1 = window.__ys('Depolama ve şebeke', " + JSON.stringify(B1) + "), s2 = window.__ys('Kapsam', [" + JSON.stringify(F.tek3) + "]); s1.notes = s2.notes = " + JSON.stringify(NOT) + "; deck.slides.splice(3, 0, s1, s2); fitSlide(s1); fitSlide(s2); o.gundem = gundemTazele(deck); deck.qualityKey = deckKey(deck); var tur = function () { var L = qaListe(deck).bulgu, P = imPlan(deck, L, false); P.model = []; var is = P.oto.map(function (z) { return z.tur + '@' + (z.as || (z.x && z.x.slideIndex + 1)); }), r = imUygula(P, deck); return { is: is, yap: (r.yapilan || []).length, geri: r.geriAlinan || 0 }; }; var a = gor(); o.t1 = tur(); var b = gor(); o.t2 = tur(); var c = gor(); o.t3 = tur(); var e = gor(); var fark = function (p, q) { return p.map(function (x, i) { return x !== q[i] ? i + 1 : 0; }).filter(Boolean); }; o.d1 = fark(a, b); o.d2 = fark(b, c); o.d3 = fark(c, e); o.n = deck.slides.length; o.son = dogrudan(); o.m4 = deck.slides[3].els.filter(" + ul + ")[0].text.split('\\n'); o.m5 = deck.slides[4].els.filter(" + ul + ")[0].text.split('\\n'); deck.slides.splice(3, 2); deck.qualityKey = deckKey(deck); return o; })()");
  /* --- B06: kaynakçada GERÇEK taşma (en sonda: deste bundan sonra kullanılmaz) --- */
  R.b06 = X.ic("(function () { var i = deck.slides.length - 2, s = deck.slides[i], e = s.els.filter(" + ul + ")[0], L = e.text.split('\\n'), uz = []; for (var k = 0; k < 6; k++) uz = uz.concat(L.map(function (l) { return l.replace(/^\\[(\\d+)\\]/, function (m, n) { return '[' + (+n + k * L.length) + ']'; }); })); var kod = function () { return qaListe(deck).bulgu.filter(function (z) { return z.slideIndex === i; }).map(function (z) { return z.code; }).sort(); }; var o = { rol: asetatRol(s), once: kod(), boy0: e.size }; e.text = uz.join('\\n'); fitSlide(s); deck.qualityKey = deckKey(deck); o.n = uz.length; o.rol2 = asetatRol(s); o.kod = kod(); o.boy = e.size; o.soz = kkSoz(bodyOf(s)); o.kisa = imKisaDene(deck, s, true); var P = imPlan(deck, qaListe(deck).bulgu.filter(function (z) { return z.slideIndex === i; }), false); P.model = []; o.is = P.oto.map(function (z) { return z.tur; }); imUygula(P, deck); var hepsi = []; deck.slides.forEach(function (t) { if (asetatRol(t) === 'references') t.els.filter(" + ul + ").forEach(function (z) { hepsi = hepsi.concat(z.text.split('\\n')); }); }); o.korundu = uz.every(function (l) { return hepsi.indexOf(l) >= 0; }); o.satir = hepsi.length; return o; })()");
  R.cagri = window.__cagri;
`;
const SONRA_MED = String.raw`
  X.ic("deck.quality = { score: 90, pass: true, issues: ['dense_slides'] }; deck.qualityKey = deckKey(deck); 1");
  var KY = "(function () { var i = deck.slides.length - 2; return qaIcerik(deck).bulgu.filter(function (z) { return z.code === 'SOURCE_SYNDICATED'; }).map(function (z) { return { s: z.slide, sev: z.severity, why: z.why || '' }; }); })()";
  R.m = X.ic("(function () { var q = qaIcerik(deck), i = deck.slides.length - 2, s = deck.slides[i], e = s.els.filter(function (z) { return z.type === 'ul'; })[0]; return { i: i, bulgu: q.bulgu.map(function (z) { return z.code + '@' + z.slide; }), liste: qaListe(deck).bulgu.map(function (z) { return z.code + '@' + (z.slideIndex == null ? '-' : z.slideIndex + 1); }), rol: asetatRol(s), soz: kkSoz(bodyOf(s)), refs: e.text.split('\\n'), boy: e.size, kisa: imKisaDene(deck, s, false) }; })()");
  R.ky = { oldugu: X.ic(KY) };
  /* [8] hiçbir asetatta atıflanmıyor (canlı v92 Medical): bulgu kaynakça asetatına gelir */
  R.ky.atifsiz = X.ic("(function () { var i = deck.slides.length - 2, geri = []; deck.slides.forEach(function (s, j) { if (j === i) return; s.els.forEach(function (e) { if (typeof e.text !== 'string' || !/\\[[\\d,\\s]*\\b8\\b[\\d,\\s]*\\]/.test(e.text)) return; geri.push([e, e.text]); e.text = e.text.replace(/\\[([\\d,\\s]+)\\]/g, function (m, ic) { var N = ic.split(/\\s*,\\s*/).filter(function (n) { return n.trim() !== '8'; }); return N.length ? '[' + N.join(', ') + ']' : ''; }); }); }); deck.qualityKey = deckKey(deck); var o = { degisen: geri.length, bulgu: " + KY + ", refs: deck.slides[i].els.filter(function (z) { return z.type === 'ul'; })[0].text.split('\\n').length }; var k8 = deck.kaynaklar.filter(function (k) { return k.n === 8; })[0], b0 = k8.baslik; k8.baslik = 'A Different Preprint About Something Else Entirely'; o.farkliBaslik = " + KY + "; k8.baslik = b0; o.geriBaslik = " + KY + ".length; geri.forEach(function (g) { g[0].text = g[1]; }); deck.qualityKey = deckKey(deck); o.sonra = " + KY + "; return o; })()");
`;

/* düzeneğe taşınan canlı metinler (sayfa betiği F üzerinden okur) */
const G3 = GUN.sunucu.slides[0].bullets.map((b, i) => b + (i === 2 ? ' [1, 3]' : '')).concat(['Yerli üretim: Pomega Enerji, Ankara Polatlı\'da kurduğu yeni tesiste yerli pil hücresi üretimi gerçekleştirmektedir.']);
const KISALIR = ['Concept definition: Urban heat islands occur when dense urban areas are warmer than surrounding rural regions; built surfaces absorb and re-emit the heat of the day.',
  'Surface materials: Asphalt and concrete store heat during the day; they release it slowly after sunset and keep the neighbourhood warm long into the evening hours.'];
const ekle = (F0) => Object.assign(kopya(F0), { tek3: TEK['3'].madde, gun3: G3, kisalir: KISALIR, adim7: RON.sunucu.slides[4].bullets, med4: MED.sunucu.slides[1].bullets.map((b, i) => b + (i === 0 ? ' [1]' : '')), med4not: MED.sunucu.slides[1].notes });
const sayilar = (t) => (String(t).replace(ATIF, ' ').match(/%?\d+(?:[.,]\d+)?/g) || []);
const atiflar = (t) => (String(t).match(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g) || []);

if (process.env.M93_SONDA) { (async () => { const R = await kos(ekle(process.env.M93_SONDA === 'med' ? MED : RON), { sonra: process.env.M93_SONDA === 'med' ? SONRA_MED : SONRA_RON }); console.log(JSON.stringify(R, null, 1)); })().catch((e) => { console.error(e); process.exit(1); }); }
else if (!CHROME) { summary(); console.log('  ATLANDI  C bölümü (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); }
else {
  let R = null, RM = null, RX = null, H1 = null, H2 = null, H3 = null;
  const ron = async () => { if (H1) throw H1; if (!R) { try { R = await kos(ekle(RON), { sonra: SONRA_RON }); } catch (e) { H1 = e; throw e; } } return R; };
  const med = async () => { if (H2) throw H2; if (!RM) { try { RM = await kos(ekle(MED), { sonra: SONRA_MED }); } catch (e) { H2 = e; throw e; } } return RM; };
  /* kaynak mutasyonu (tek koşu, iki ayrı kök): (1) fromResearch etiketli paragrafı ayırmaz, (2) yoğunluk ölçümü asetat rolüne bakmaz */
  const INK_ESKI = degis(degis(ink, "if ((k === 'list' || k === 'quote') && typeof etiketBol === 'function' && b.some(function (v) { return etiketBol(v); })) {", 'if (false) {'),
    'if (!s || !Array.isArray(s.els) || kkYapi(s)) return 0; var w = kkSoz(bodyOf(s)); if (w <= KOK_YOGUN) return 0;', 'if (!s || !Array.isArray(s.els)) return 0; var w = kkSoz(bodyOf(s)); if (w <= KOK_YOGUN) return 0;');
  const SONRA_ESKI = String.raw`
  X.ic("deck.quality = { score: 90, pass: true, issues: ['dense_slides'] }; deck.qualityKey = deckKey(deck); 1");
  R.x = X.ic("(function () { var q = qaIcerik(deck); return { rol: deck.slides.map(asetatRol), bulgu: q.bulgu.map(function (z) { return z.code + '@' + z.slide; }) }; })()");
`;
  const eski = async () => { if (H3) throw H3; if (!RX) { try { RX = await kos(ekle(RON), { ink: INK_ESKI, sonra: SONRA_ESKI }); } catch (e) { H3 = e; throw e; } } return RX; };
  const yapisal = (r) => r.map((x, i) => (/^(cover|agenda|references|closing)$/.test(x) ? i + 1 : 0)).filter(Boolean);
  const yogun = (L, no) => L.filter((z) => /^(DENSE_SLIDE|LONG_BULLETS)@/.test(z) && no.indexOf(+z.split('@')[1]) >= 0);

  test('C-B02 üretim hattı (gerçek Chrome): Rönesans 3 ve 10\'un tek paragrafı kurguya ÜÇ madde olarak girer; 3. asetat kart/kolon biçiminde basılır (her etiket kendi kutusunda, açıklama ayrı kutuda), sözcük değişmez', async () => {
    const r = await ron(); assert.equal(r.dil, 'tr'); assert.equal(r.sl.length, 12);
    assert.equal(RON.sunucu.slides[0].bullets.length, 1, 'fixture: sunucu yanıtında tek madde (eski sunucu / canlı v92)');
    assert.deepEqual(r.kurgu[1].b, TEK['3'].birimler, 'kurgu: üç madde'); assert.deepEqual(r.kurgu[8].b, TEK['10'].birimler);
    const s3 = r.sl[2], kutu = s3.kutu.map((k) => k.text); assert.equal(s3.rol, 'content'); assert.equal(s3.t, RON.sunucu.slides[0].title);
    assert.ok(!s3.kutu.some((k) => TEK['3'].etiketler.filter((e) => k.text.indexOf(e + ':') >= 0 || k.text === e).length > 1), 'hiçbir kutu iki etiketi birlikte taşımaz');
    TEK['3'].birimler.forEach((u) => { const i = u.indexOf(': '), et = u.slice(0, i), ac = u.slice(i + 2); assert.ok(kutu.indexOf(et) >= 0, 'etiket kendi kutusunda: ' + et); assert.ok(kutu.indexOf(ac) >= 0, 'açıklama ayrı kutuda, kısalmadan: ' + ac.slice(0, 40)); });
    assert.ok(s3.lay === 'list' && s3.v > 0 && !s3.kutu.some((k) => k.tip === 'ul'), 'kart/kolon çeşidi (düz madde listesi değil): ' + s3.lay + '/' + s3.v);
    const s10 = r.sl[9], ul = s10.kutu.filter((k) => k.tip === 'ul'); assert.equal(ul.length, 1); assert.deepEqual(ul[0].text.split('\n'), TEK['10'].birimler, 'asetat 10: üç ayrı madde');
    [2, 9].forEach((i) => assert.ok(!yogun(r.qa.map((q) => q.code + '@' + (q.s + 1)), [i + 1]).some((z) => /^DENSE/.test(z)), 'asetat ' + (i + 1) + ' yoğun sayılmaz'));
  });
  test('C-B02m mutasyon (kaynak): istemcideki ayırma kapatılırsa aynı sunucu yanıtı kurguya TEK madde girer ve asetat tek paragraf basılır (C-B02 yakalar)', async () => {
    const x = await eski(); assert.equal(x.kurgu[1].b.length, 1); assert.equal(x.kurgu[1].b[0], TEK['3'].madde);
    const s3 = x.sl[2]; assert.ok(s3.kutu.some((k) => TEK['3'].etiketler.every((e) => k.text.indexOf(e) >= 0)), 'üç etiket tek kutuda: ' + JSON.stringify(s3.kutu.map((k) => k.text.slice(0, 30))));
  });
  test('C-B02r onarım yolu (kayıtlı deste): tek paragraflık madde Acadia ile üç maddeye ayrılır; sondaki atıf her birime gider; uyarı sayıyı taşıyan birimde kalır; not değişmez; tek geri al; ikinci koşu değiştirmez', async () => {
    const b = (await ron()).b02; assert.deepEqual(b.plan, { oto: ['kisa'], model: 0, elle: 0 }, 'model çağrısı gerekmeden yerel iş');
    assert.deepEqual(b.text, TEK['3'].birimler.map((u) => u + ' [2, 3]')); assert.equal(b.yap.length, 1); assert.match(b.yap[0], /tek paragraf 3 ayrı maddeye ayrıldı/); assert.equal(b.geri, 0);
    assert.deepEqual(b.warn, [TEK['3'].birimler[0] + ' [2, 3]'], 'uyarı "14. yüzyıl" birimine'); assert.equal(b.why[b.warn[0]], 'doğrula');
    assert.equal(b.notes, 'Depolama yatırımları hız kazanmıştır. Şimdi, bu yatırımları destekleyen teşvik yapısını ele alacağız.', 'yalnız bölme: nota bir şey taşınmaz');
    assert.ok(b.sonra < b.once, 'ölçü küçüldü: ' + b.once + ' → ' + b.sonra); assert.equal(b.n2, 0); assert.deepEqual(b.text2, b.text); assert.equal(b.geriAl, 1, 'tek geri al paragrafı geri getirir');
  });

  test('C-B01 kısaltma gerçek asetatta: sayı, birim ve atıf ekranda kalır; kuyruk notta "Ayrıntı:" altında, köprü cümlesinden önce; cümleler tam; ikinci koşu hiçbir şey değiştirmez', async () => {
    const b = (await ron()).b01, a = b.a; assert.equal(a.n, 3); assert.deepEqual(a.iz, { bol: 0, kisa: 3 });
    a.once.forEach((eski, i) => { const yeni = a.text[i]; assert.ok(yeni.length < eski.length && eski.indexOf(yeni.replace(ATIF, '')) === 0, 'baş parça özgün metnin başı: ' + yeni);
      assert.deepEqual(sayilar(yeni), sayilar(eski), 'sayılar ekranda: ' + yeni); assert.deepEqual(atiflar(yeni), atiflar(eski), 'atıf ekranda: ' + yeni); });
    assert.match(a.text[0], /2024 yılında 12 GW kurulu güce ulaşmıştır \[1, 3\]$/); assert.match(a.text[1], /%40 kadarını karşılayabilmektedir \[2\]$/);
    assert.equal(a.notes, 'Depolama yatırımları hız kazanmıştır. Ayrıntı: Kıyı santralleri: böylece şebeke operatörleri pik saatlerde rahatlamaktadır. Depolama: ayrıca yeni yatırımlar bölgesel dengeyi güçlendirmektedir. Yerli üretim: ilerleyen dönemde tedarik zinciri daha da güçlenecektir. Şimdi, bu yatırımları destekleyen teşvik yapısını ele alacağız.');
    assert.doesNotMatch(a.notes, /\[\d/); assert.equal(a.n2, 0); assert.deepEqual(a.text2, a.text); assert.equal(a.notes2, a.notes);
    /* karşı örnek: bir maddenin kuyruğunda sayı/birim varsa (2030, 2,1 GW) asetat hiç kısalmaz — sayı nota inmez, kartlar tutarsız kalmaz */
    assert.equal(b.s.n, 0); assert.deepEqual(b.s.text, b.s.once); assert.doesNotMatch(b.s.notes, /Ayrıntı/);
    /* EN (deste dili arayüzden bağımsız): canlı Medical 4 */
    const e = b.en; assert.equal(e.n, 4); assert.match(e.text[0], /^Sensitivity definition: The probability that a test will be positive in a patient with disease \[1\]$/);
    const iD = e.notes.indexOf('Detail: '), iK = e.notes.indexOf('Next, we examine the implications of false results.'); assert.ok(iD > 0 && iK > iD && e.notes.split('Detail: ').length === 2, 'tek "Detail:" ve köprüden önce');
    assert.ok(/false results\.$/.test(e.notes), 'köprü cümlesi son söz'); assert.doesNotMatch(e.notes, /Detail: [^.]*: (?:representing|making)\b/, 'sarkan ortaç parçası yok');
    e.once.forEach((m) => assert.ok(e.notes.indexOf(m.replace(ATIF, '')) > iD, 'nota tam cümle: ' + m.slice(0, 40))); assert.equal(e.n2, 0);
  });
  test('C-B01p üretim hattı (Medical, EN): basımdan önce kısalan iki kolonun ayrıntısı notta tam cümle; "Detail:" notun kendi metninden sonra, "Next, we examine…" köprüsünden önce', async () => {
    const r = await med(); assert.equal(r.dil, 'en'); const s4 = r.sl[3]; assert.equal(s4.rol, 'comparison');
    const ek = s4.kutu.filter((k) => k.tip === 'ul').map((k) => k.text).join('\n').split('\n'); assert.equal(ek.length, 4); assert.match(ek[0], /^Sensitivity definition: The probability that a test will be positive in a patient with disease$/);
    const n = s4.notes, iD = n.indexOf('Detail: '), iK = n.indexOf('Next, we examine the implications of false results.'); assert.ok(n.indexOf(MED.sunucu.slides[1].notes.split('. Next,')[0]) === 0, 'notun kendi metni başta ve bütün');
    assert.ok(iD > 0 && iK > iD && /false results\.$/.test(n), n.slice(-200)); MED.sunucu.slides[1].bullets.forEach((m) => assert.ok(n.indexOf(m) > iD && n.indexOf(m) < iK, 'tam cümle: ' + m.slice(0, 40)));
    assert.doesNotMatch(n, /Detail: Sensitivity definition: representing/, 'canlı v92 hatası');
  });

  test('C-B03 süreç adımları gerçek asetatta: Rönesans 7\'nin üç adımı kısaltılmaz, hiçbir madde etiketine inmez, nota taşınan bir şey yok', async () => {
    const b = (await ron()).b03; assert.equal(b.n, 0); assert.deepEqual(b.text, RON.sunucu.slides[4].bullets); assert.ok(b.text.every((l) => / — .{40,}\.$/.test(l))); assert.doesNotMatch(b.notes, /Ayrıntı/);
    /* üretim hattından geçen aynı asetat (7): her adımın açıklaması ekranda */
    const s7 = (await ron()).sl[6], ekran = s7.kutu.map((k) => k.text).join('\n');
    RON.sunucu.slides[4].bullets.forEach((m) => { const ac = m.split(' — ')[1].replace(/\.$/, ''); assert.ok(ekran.indexOf(ac.split(',')[0]) >= 0, 'açıklama ekranda: ' + ac.slice(0, 40)); }); assert.doesNotMatch(s7.notes, /Ayrıntı: /);
  });

  test('C-B04 model kısaltma bekçisi (gerçek imModel → onSema → onDenetle zinciri, taklit model): düşen sayı, düşen atıf, tek paragrafa çöken maddeler, çıplak etiket ve bozuk yazım reddedilir; meşru kısaltma geçer', async () => {
    const b = (await ron()).b04; assert.ok(b.girdi.g3.some((l) => /bin 400 MW/.test(l)) && b.girdi.g3.some((l) => /\[1, 3\]$/.test(l)) && b.girdi.g3.some((l) => /gerçekleştirmektedir/.test(l)), 'girdi: canlı Güneş 3 maddeleri + atıf');
    [['sayi', 'sayi'], ['atif', 'atifdus'], ['satir', 'satir'], ['yazim', 'yazim'], ['etiket', 'etiket']].forEach(([k, red]) => { assert.equal(b[k].kur.yok, null, k + ': hedef kuruldu'); assert.equal(b[k].son.red, red, k + ' → ' + JSON.stringify(b[k].son)); assert.equal(b[k].son.P, false, 'öneri uygulanacaklara girmedi'); });
    assert.equal(b.iyi.son.red, null, 'sayıya, atıfa, madde sayısına dokunmayan kısaltma geçer'); assert.equal(b.iyi.son.P, true);
    assert.ok((await ron()).cagri.filter((c) => c === 'sunum-research:toplu_onar').length >= 7, 'öneriler taklit modelden geldi (canlı model değil)');
  });
  test('C-B04y reddedilen yoğunluk önerisi yerel onarıma düşer: maddeleri birleştiren öneri yerine deterministik kısaltma uygulanır (madde sayısı aynı, ayrıntı notta, köprüden önce)', async () => {
    const y = (await ron()).b04.yerel; assert.equal(y.son.red, 'yerel'); assert.equal(y.son.neden, 'satir'); assert.deepEqual(y.son.oto, ['kisa']);
    assert.equal(y.son.text.length, 2, 'iki madde iki madde kalır'); y.son.text.forEach((l, i) => assert.ok(KISALIR[i].indexOf(l) === 0 && l.length < KISALIR[i].length, l));
    assert.match(y.son.notes, /^Depolama yatırımları hız kazanmıştır\. Ayrıntı: Concept definition: built surfaces absorb and re-emit the heat of the day\. Surface materials: they release it slowly[^.]*\. Şimdi, bu yatırımları destekleyen teşvik yapısını ele alacağız\.$/);
    assert.equal(y.son.yap.length, 1);
  });

  test('C-B05 yapısal asetat yoğunluk bulgusu almaz: kaynakça (Rönesans 11 = 99 sözcük, Medical 11 = 115 sözcük, R3 öncesi 123), kapak, gündem, kapanış için DENSE_SLIDE/LONG_BULLETS yok — kayıtlı puanda dense_slides dursa da', async () => {
    const r = await ron(), m = await med(); const rol = r.sl.map((s) => s.rol);
    assert.deepEqual([rol[0], rol[1], rol[10], rol[11]], ['cover', 'agenda', 'references', 'closing']); assert.deepEqual(yapisal(rol), [1, 2, 11, 12]);
    assert.deepEqual(rol.slice(2, 10), ['content', 'timeline', 'comparison', 'content', 'content', 'content', 'table', 'content'], 'rol adları mevcut düzenden');
    assert.equal(r.sl[10].soz, 99); assert.ok(r.sl[10].soz > 95); assert.equal(m.m.rol, 'references'); assert.equal(m.m.soz, 115);      /* #95-R3-FINAL §3: 123 − 8 yazar yerindeki alan adı (kompakt künye); hâlâ eşiğin üstünde, kural aynı */
    assert.deepEqual(yogun(r.b05.tam.bulgu, [1, 2, 11, 12]), []); assert.deepEqual(yogun(r.b05.liste, [1, 2, 11, 12]), []); assert.deepEqual(yogun(m.m.bulgu, [1, 2, 11, 12]), []); assert.deepEqual(yogun(m.m.liste, [1, 2, 11, 12]), []);
    assert.ok(!r.b05.tam.bulgu.concat(r.b05.liste, m.m.bulgu, m.m.liste).some((z) => /^dense_slides/.test(z)), 'deste geneli "dense_slides" satırı da kalmaz (yerelde ölçüldü)');
    assert.equal(m.m.kisa, 0, 'kaynakça kısaltma adayı değil'); assert.equal(m.m.boy, 15, 'gerçek Medical kaynakçası 15 px (#95-R3-FINAL §3; R3 13 px)');
    /* ağır metin taşıyan yapısal asetat da almaz; aynı metin içerik asetatında alır (kural rol içindir, sözcük sayısı için değil) */
    const a = r.b05.agir; ['cover', 'agenda', 'closing'].forEach((k) => { assert.ok(a[k].soz > 95, k + ' ' + a[k].soz); assert.deepEqual(a[k].kod, [], k); }); assert.equal(a.icerik.rol, 'content'); assert.deepEqual(a.icerik.kod, ['DENSE_SLIDE']);
  });
  test('C-B05y yetim "warning" kalmaz: yalnız yapısal asetatlar ve rahat bir içerik asetatı olan destede kayıtlı dense_slides hiçbir bulgu bırakmaz ve durum "passed" olur; mutasyonlar (rol bekçisi yok / yetim durum) yakalanır', async () => {
    const k = (await ron()).b05.mini; assert.deepEqual(k.rol, ['cover', 'agenda', 'content', 'references', 'closing']); assert.equal(k.soz[3], 99);
    assert.deepEqual(k.temiz, { durum: 'passed', bulgu: [] });
    assert.deepEqual(k.mutRol.bulgu, ['DENSE_SLIDE@4'], 'rol bilmeyen ölçüm kaynakçayı yoğun sayar (canlı v92)'); assert.equal(k.mutRol.durum, 'warning');
    assert.deepEqual(k.mutYetim, { durum: 'warning', bulgu: [] }, 'eski durum hesabı: bulgu yok ama "warning"'); assert.deepEqual(k.geri, k.temiz);
  });
  test('C-B05m mutasyon (kaynak): yoğunluk ölçümünden rol bekçisi çıkarılırsa Rönesans kaynakçası (99 sözcük) yeniden DENSE_SLIDE alır (C-B05 yakalar)', async () => {
    const x = (await eski()).x; assert.equal(x.rol[10], 'references'); assert.ok(x.bulgu.indexOf('DENSE_SLIDE@11') >= 0, JSON.stringify(x.bulgu));
    assert.ok((await ron()).b05.tam.bulgu.indexOf('DENSE_SLIDE@11') < 0);
  });
  test('C-B05e eşikler gevşemedi: düz listede 95 sözcük sınır (96 → DENSE_SLIDE), sıkışan listede 18 sözcük sınır (19 → LONG_BULLETS), rahat sığan listede 28 sözcük sınır (29 → LONG_BULLETS); içerik "t" kutusunda uzun paragraf bulunur', async () => {
    const r = await ron(), e = r.esik; assert.deepEqual(e.sabit, [95, 18, 28, 140]);
    assert.equal(e.s95.soz, 95); assert.deepEqual(e.s95.kod, []); assert.equal(e.s96.soz, 96); assert.deepEqual(e.s96.kod, ['DENSE_SLIDE']);
    assert.ok(e.k18.kuculdu && e.k19.kuculdu, 'sıkışan liste: yazı küçüldü'); assert.deepEqual(e.k18.kod, []); assert.deepEqual(e.k19.kod, ['LONG_BULLETS']);
    assert.ok(!e.m19.kuculdu && !e.p28.kuculdu && !e.p29.kuculdu); assert.deepEqual(e.m19.kod, [], '#92 §8: rahat sığan 19 sözcüklü madde bulgu değil (değişmedi)'); assert.deepEqual(e.p28.kod, []); assert.deepEqual(e.p29.kod, ['LONG_BULLETS']);
    assert.equal(r.kutu.uzun, 34); assert.equal(r.kutu.kisa, 0); assert.deepEqual(r.kutu.kod, ['kutu1'], 'uzun paragraf kutusu LONG_BULLETS alır, kısa kutu almaz');
  });
  test('C-B05k kaynakça yinelemesi (yalnız bilgi, mevcut SOURCE_SYNDICATED): Medical [8] başlığı [2] ile aynı — aynı asetatta atıflıyken oradan, HİÇ atıflanmıyorsa kaynakça asetatından söylenir; başlık farklıysa söylenmez; kaynakça satırı kısalmaz', async () => {
    const m = await med(), ky = m.ky; assert.deepEqual(ky.oldugu, [{ s: 8, sev: 'info', why: '[2] ↔ [8]' }], 'fixture: [2] ve [8] aynı asetatta (mevcut #52 kuralı)');
    assert.equal(ky.atifsiz.degisen, 1); const yeni = ky.atifsiz.bulgu.filter((z) => z.s === m.m.i + 1); assert.deepEqual(yeni, [{ s: 11, sev: 'info', why: '[8] ↔ [2] · [8] ×0' }], JSON.stringify(ky.atifsiz.bulgu));
    assert.deepEqual(ky.atifsiz.farkliBaslik, [], 'başlığı farklı atıfsız kaynak bulgu değil'); assert.deepEqual(ky.atifsiz.sonra, ky.oldugu, 'geri alınınca eski durum'); assert.equal(ky.atifsiz.refs, 8);
    /* refsSatir: yıl (ya da n.d.), başlık ve adres ekranda; sekiz satırın hiçbiri kısalmaz. #95-R3-FINAL §3: uzun kaynakçada yazar yerindeki alan adı
       adresle aynıysa yazılmaz (APA 7 yazarsız eser: başlık önde); alan adı adreste görünür kalır */
    assert.equal(m.m.refs.length, 8); MED.sunucu.sources.forEach((k, i) => { const l = m.m.refs[i]; assert.ok(l.indexOf('[' + (i + 1) + '] ') === 0, l.slice(0, 20)); assert.match(l, /^\[\d\] .+?\. \((?:\d{4}|n\.d\.)\)\. https:\/\//);
      const ev = String(k.url).replace(/^https?:\/\/(www\.)?/, '').split(/[\/?#]/)[0]; assert.ok(l.indexOf(ev) > 0, 'alan adı adreste: ' + ev);
      assert.ok(l.indexOf(String(k.title).replace(/\s+/g, ' ').trim().replace(/\.+$/, '')) > 0, 'başlık tam: ' + l); assert.ok(l.indexOf(k.url) > 0 && l.slice(-k.url.length) === k.url, 'adres tam ve sonda: ' + l.slice(-60)); });
  });

  test('C-B06 kaynakçada GERÇEK taşma yine söylenir: 36 satırlık kaynakça TEXT_OVERFLOW alır (rol bağışıklığı yalnız yoğunluk içindir); kısaltma işi açılmaz, hiçbir künye satırı silinmez ya da kırpılmaz', async () => {
    const b = (await ron()).b06; assert.equal(b.rol, 'references'); assert.equal(b.rol2, 'references'); assert.deepEqual(b.once, [], 'özgün kaynakça temiz');
    assert.equal(b.n, 36); assert.ok(b.soz > 500); assert.ok(b.kod.indexOf('TEXT_OVERFLOW') >= 0 || b.kod.indexOf('FONT_AT_MIN') >= 0, 'taşma söylenir: ' + JSON.stringify(b.kod));
    assert.ok(b.kod.indexOf('DENSE_SLIDE') < 0 && b.kod.indexOf('LONG_BULLETS') < 0, 'yoğunluk bulgusu yine yok'); assert.equal(b.kisa, 0); assert.ok(b.is.indexOf('kisa') < 0);
    assert.equal(b.korundu, true, '36 satırın hepsi birebir duruyor'); assert.equal(b.satir, 36);
  });

  test('C-B10 temiz deste: üretim hattından çıkan 12 asetatın hiçbiri kısaltma adayı değil; bulgusuz (kısaltılabilir ama rahat) asetata dokunulmaz; onarım yalnız bulgulu asetatı değiştirir ve ikinci/üçüncü turda hiçbir şey değişmez', async () => {
    const b = (await ron()).b10; assert.deepEqual(b.ilk, new Array(12).fill(0), 'basılan destede yerel kısaltma adayı yok');
    assert.equal(b.n, 14); assert.deepEqual(b.t1.is.filter((x) => /^kisa/.test(x)), ['kisa@5'], 'iş yalnız bulgulu asetata (tek paragraf)'); assert.equal(b.t1.yap, 1); assert.equal(b.t1.geri, 0);
    assert.deepEqual(b.d1, [5], 'ilk turda yalnız 5. asetat değişti (öteki 13 asetat bayt bayt aynı)'); assert.deepEqual(b.d2, []); assert.deepEqual(b.d3, []); assert.equal(b.t2.yap, 0); assert.equal(b.t3.yap, 0);
    assert.ok(!b.t2.is.concat(b.t3.is).some((x) => /^kisa/.test(x)), 'ikinci turda kısaltma işi yok'); assert.deepEqual(b.m5, TEK['3'].birimler);
    assert.equal(b.son[3], 3, '4. asetat kısaltılabilir'); assert.equal(b.m4.length, 3); assert.ok(b.m4.every((l) => l.length > 110), 'ama bulgusu yok: dokunulmadı'); assert.deepEqual(b.son.filter((x, i) => i !== 3), new Array(13).fill(0));
  });
  summary();
}
