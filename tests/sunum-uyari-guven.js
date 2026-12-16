/* ==========================================================================
   ACADEX — ANLAM DENETİMİ UYARISINA GÜVEN SINIFI (tests/sunum-uyari-guven.js)

   NEDEN VAR (#74-R2 R2-03/04, 30.11.2026):
     Kullanıcı destesi "Ayrılık Yas Süreci Zaman Çizelgesi": dört aşama maddesinin altı kırmızı dalgalı, yanlarında
     "şok tanımlamıyor", "öfke tanımlamıyor"… etiketleri. Kaynak: sunucudaki anlam denetimi (sunum-research, Groq
     "strict fact checker") 12 harften uzun HER maddeyi iddia sayıp kaynak parçasıyla sınıyor; betimleyici aşama
     maddesine "unsupported" + "X tanımlamıyor" gerekçesi dönüyor. İstemci bunu sayı olmasa da UNVERIFIED_NUMBERS
     (warning) ve görünür etiket diye çiziyordu. Benchmark (fixtures/benchmark-v1-qa.json): 130 işaretin 48'i sayısız.
     Düzeltme (js/acadex-ink.js → #74-R2 bloğu uyGuven/uySatir/uyIsaret): karar SÖZCÜĞE değil iddianın türüne bakar —
     sayı, mutlak ifade, nedensel/kanıt iddiası, gerekçede çelişki ya da tanım/yöntem asetatı → 'yuksek' (görünür uyarı,
     UNVERIFIED_NUMBERS); kalanı 'oneri' (silik işaret, info SOURCE_MATCH_UNCERTAIN). İşaret yalnız düzenleyicide;
     sunum kipi, PDF, PPTX, küçük resim, paylaşım işaretsiz. Veri (warn/why) değişmez; etiket metne girmez.
   #74-R3 (R3-01): R2 yalnız GÖRÜNÜMÜ değiştirmişti; uyarıyı üreten sunucu dalı (sunum-research → anlam denetimi,
     "unsupported" → s.warn/s.why) iddia türüne hiç bakmıyordu. Artık iki yerde birebir aynı sınıflandırıcı uyTur:
     'yok' = gerekçe yalnız tanım/açıklama eksikliği (nicel değil) ve satır kendini açıklıyor → sunucu uyarı YAZMAZ,
     istemci eski destede işaret/QA bulgusu göstermez. Sayı, mutlak/nedensel iddia, çelişki gerekçesi, kaynakta
     görülmeyen özel ad, tanım/yöntem asetatı → 'yuksek'; kalan belirsizler 'oneri' (silik + info).
   Bölümler:  A kabul matrisi (FP/FN, TR/EN) · K istemci ↔ sunucu eşliği · S sunucu dalı davranışı (gerçek kod,
              transpile) · M mutasyonlar · C gerçek Chrome (düzenleyici, sunum kipi, PDF, PPTX, kayıt, kapı).
   Çalıştırma:  node tests/sunum-uyari-guven.js     (Chrome yoksa C ATLANDI, geçti sayılmaz)
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js').replace('var UY_CIZ = false;', 'var UY_CIZ = true;');      /* MASTER V3 F1-02: üretimde işaret çizilmez; bu test işaretin KARAR mantığını (uyGuven/uyCiz) sınar */
const css = read('css/acadex-ink.css');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };

const UY = cut(ink, '  /* #74-R2 (R2-03)', '  var elInner = function');
const TS = read('supabase/functions/sunum-research/index.ts');
const UYS = cut(TS, '/* #74-R3 (R3-01)', 'const mixedUnits = ');
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_ONERI = Function('return ' + cut(ink, '  var QA_ONERI = {', '\n  };\n').replace(/^ {2}var QA_ONERI = /, '') + '\n}')();
const ESC = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kur = (kaynak, deck) => new Function('X', 'arr', 'titleOf', 'deck', kaynak + ';return { uyGuven, uySatir, uyIsaret, uyTur };')(
  ESC, (x) => (Array.isArray(x) ? x : []), (s) => (s && s.t) || '', deck || null);
const U = kur(UY);
const tsJs = (src) => require('typescript').transpileModule(src, { compilerOptions: { target: 99, module: 1 } }).outputText;
const SV = new Function(tsJs(UYS) + ';return { uyTur };')();

/* matris: [ad, başlık, konu, kaynak, [[satır, why, beklenen]]]. beklenen: yok = uyarı oluşmaz (FP önlenir),
   oneri = silik + info, yuksek = görünür uyarı (FN korunur). Dil: ad 'EN' içeriyorsa EN. */
const MX = [
  /* kullanıcının gerçek destesi, birebir */
  ['M01 ayrılık zaman çizelgesi TR (gerçek)', 'Ayrılık Yas Süreci Zaman Çizelgesi', 'Sevgili ayrılığı sonrası hayata dönme stratejileri', '', [
    ['Şok ve şaşkınlık: Olay gerçekleştiğinde inanamaz ve kafası karışır.', 'şok tanımlamıyor', 'yok'],
    ['Öfke ve pazarlık: Sevmediği yanları büyütür, "Keşke" soruları ortaya çıkar.', 'öfke tanımlamıyor', 'yok'],
    ['Boşluk ve hüzün: İmkansızlık hissi, duygusal boşluk başlar.', 'boşluk tanımlamıyor', 'yok'],
    ['Çözülme: Anılar buruklukla hatırlanır, yaşam devam eder. [2]', 'çözülme tanımlamıyor', 'yok']]],
  ['M01 breakup timeline EN', 'Breakup Grief Timeline', 'Getting back to life after a breakup', '', [
    ['Shock and disbelief: the event feels unreal and confusing.', 'does not define shock', 'yok'],
    ['Anger and bargaining: "what if" questions keep coming back.', 'source does not define anger', 'yok'],
    ['Resolution: memories fade into bittersweet ones, life goes on. [2]', 'resolution not described', 'yok']]],
  ['M02 ürün zaman çizelgesi TR', 'Ürün Geliştirme Zaman Çizelgesi', 'Yeni uygulama lansmanı', '', [
    ['Keşif: kullanıcı ihtiyaçlarının belirlenmesi', 'keşif tanımı yok', 'yok'], ['Prototip: ilk çalışan sürümün hazırlanması [1]', 'prototip belirtilmemiş', 'yok'],
    ['Lansman: ürünün pazara sunulması', 'lansman vurgusu yok', 'oneri']]],
  ['M02 product timeline EN', 'Product Development Timeline', 'New app launch', '', [
    ['Discovery: identifying user needs', 'source does not define discovery', 'yok'], ['Launch: bringing the product to market', 'launch not described', 'yok'],
    ['Prototype: first working version [3]', 'prototype not mentioned', 'oneri']]],
  ['M03 eğitsel açıklama TR', 'Fotosentez Nasıl Gerçekleşir?', 'Bitkilerde enerji', '', [
    ['Işık evresi: klorofil ışığı soğurur ve su parçalanır', 'ışık evresi tanımlanmamış', 'yok'], ['Karanlık evre: karbondioksit şekere dönüştürülür', 'karanlık evre açıklanmamış', 'yok']]],
  ['M03 educational EN', 'How Photosynthesis Works', 'Plant energy', '', [['Light stage: chlorophyll absorbs light and water is split', 'source does not explain light stage', 'yok']]],
  ['M04 numaralı adımlar TR', 'Burs Başvuru Süreci', 'Burs başvurusu', '', [
    ['1. Başvuru formunu eksiksiz doldurun', 'adım belirtilmemiş', 'yok'], ['Adım 3: Mülakata hazırlanın ve randevu alın', 'mülakat adımı tanımlanmamış', 'yok'],
    ['3. Mülakat ve sonuç', 'mülakat geçmiyor', 'oneri'], ['2) Belgeleri sisteme yükleyin', 'süreç adımları belirtilmemiş', 'oneri']]],
  ['M04 numbered steps EN', 'Application Steps', 'Scholarship', '', [['1. Fill in the application form completely', 'steps not specified', 'yok'], ['Step 2: Upload your documents to the portal', 'step not described', 'yok']]],
  ['M05 özel adlar kaynakta var TR', 'İzmir Turizm Eylem Planı', 'İzmir turizm stratejisi', 'İzmir Büyükşehir Belediyesi ve Ege Üniversitesi ortak gastronomi projesi başlattı.', [
    ['Gastronomi projesi: İzmir Büyükşehir Belediyesi ile Ege Üniversitesi ortak çalışıyor', 'proje tanımı yok', 'yok']]],
  ['M05 named entities grounded EN', 'Expansion Roadmap', 'Retail expansion', 'Acme Retail opened stores in Lisbon and Porto under Maria Silva.', [
    ['Iberia phase: Acme Retail opens stores in Lisbon and Porto', 'phase not described', 'yok']]],
  ['M05 özel ad kaynakta YOK TR', 'İzmir Turizm Eylem Planı', 'İzmir turizm stratejisi', 'Belediye gastronomi projeleri yürütüyor.', [
    ['Gastronomi projesi: İzmir Büyükşehir Belediyesi ile Dokuz Eylül Üniversitesi ortak çalışıyor', 'proje tanımı yok', 'yuksek']]],
  ['M05 özel ad, kaynak bilinmiyor TR', 'Yerel Turizm', 'Turizm', '', [['Turizm Şube Müdürlüğü belediye ortaklıkları başlattı [2, 3]', 'veri yok', 'yuksek']]],
  ['M05 named entity unknown source EN', 'Market Entry', 'Retail', '', [['The company opened its first store in Lisbon', 'not in source', 'yuksek']]],
  ['M06 kaynaklı doğru sayı TR', 'Pazar Büyüklüğü', 'E-ticaret', 'Pazar 2023 yılında 1,2 trilyon TL oldu.', [['Pazar 2023’te 1,2 trilyon TL', 'kaynakta yıl farklı olabilir', 'yuksek']]],
  ['M06 sourced number EN', 'Market Size', 'E-commerce', 'The market reached 1.2 trillion in 2023.', [['Market reached 1.2 trillion in 2023', 'not defined in source', 'yuksek']]],
  ['M07 yanlış sayı TR', 'Dönüşüm Hunisi', 'E-ticaret', '', [['Dönüşüm oranı 2023’te %3,2', 'kaynakta 2022 yılı', 'yuksek']]],
  ['M07 wrong number EN', 'Revenue Trend', 'SaaS', '', [['Revenue grew 12% in Q4', 'source says Q3', 'yuksek']]],
  ['M07 zaman çizelgesinde sayı TR', 'Ürün Geliştirme Zaman Çizelgesi', 'Uygulama', '', [['Beta: 3 ayda 10.000 kullanıcıya ulaşıldı', 'beta tanımlanmamış', 'yuksek']]],
  ['M08 yanlış bilimsel iddia TR (çelişki gerekçesi)', 'Kalbin Yapısı', 'Dolaşım sistemi', '', [['Sağ karıncık oksijenli kanı aorta pompalar', 'kaynak sol karıncık diyor', 'yuksek']]],
  /* ölçülmüş sınır: gerekçe genelken sayısız -lAr hüküm cümlesi ad çoğulundan ayırt edilemez → silik + info (uyarı kaybolmaz) */
  ['M08 yanlış bilimsel iddia TR (genel gerekçe)', 'Kalbin Yapısı', 'Dolaşım sistemi', '', [['Sağ karıncık oksijenli kanı aorta pompalar', 'kaynakta yok', 'oneri']]],
  ['M08 wrong scientific claim EN', 'Heart Anatomy', 'Circulation', '', [['The right ventricle pumps oxygenated blood into the aorta', 'not in source', 'yuksek']]],
  ['M08 tanım şikâyeti + yanlış TR', 'Kalbin Yapısı', 'Dolaşım', '', [['Sağ karıncık: oksijenli kanı aorta pompalayan oda', 'tanım yanlış, kaynakta sol karıncık', 'yuksek']]],
  ['M09 nedensellik TR', 'Ayrılık Sonrası İyileşme Süreci', 'Ayrılık', '', [['Sosyal medyayı bırakmak yas sürecini kısaltır', 'kaynakta yok', 'yuksek'], ['Düzenli egzersiz depresyon belirtilerini azaltır', 'kaynakta yok', 'yuksek']]],
  ['M09 nedensellik tanım şikâyetiyle TR', 'İyileşme Adımları', 'Ayrılık', '', [['Günlük yazmak: kaygıyı azaltır ve uykuyu iyileştirir', 'günlük tanımlanmamış', 'yuksek']]],
  ['M09 misleading causal EN', 'Recovery Steps', 'Breakup', '', [['Quitting social media shortens grief because memories fade', 'not in source', 'yuksek'], ['Studies show journaling reduces rumination', 'not in source', 'yuksek']]],
  ['M10 tanımsız yalın terim TR', 'Ayrılık Yas Süreci', 'Ayrılık', '', [['Çözülme', 'çözülme tanımlamıyor', 'oneri']]],
  ['M10 undefined bare term EN', 'Grief Stages', 'Breakup', '', [['Resolution', 'source does not define resolution', 'oneri']]],
  ['M10 kavram asetatında tanım TR', 'Temel Kavram: Bilişsel Uyumsuzluk', 'Psikoloji', '', [['Bilişsel uyumsuzluk: çelişen inançların yarattığı gerilim', 'kaynak bu tanımı vermiyor', 'yuksek']]],
  ['M10 concept slide EN', 'Key Concepts', 'Psychology', '', [['Cognitive dissonance: tension from holding conflicting beliefs', 'source gives no such definition', 'yuksek']]],
  ['M10 satırın kendisi tanım TR', 'Birim Ekonomisi', 'SaaS', '', [['Tanım: LTV, bir müşterinin yaşam boyu getirisi; CAC, edinim maliyetidir.', 'Kaynakta tanım yok', 'yuksek']]],
  ['M10 yöntem asetatı TR', 'Yöntem ve Veri Toplama', 'Araştırma', '', [['Yarı yapılandırılmış görüşmeler yapıldı', 'kaynakta yöntem yok', 'yuksek']]],
  ['M11 yeterince tanımlanmış kavram TR', 'Yas Sürecinde Duygular', 'Ayrılık', '', [['Kabullenme: kaybı gerçek olarak kabul edip yeni rutin kurmak', 'kabullenme tanımı yok', 'yok']]],
  ['M11 well-defined concept EN', 'Emotions in Grief', 'Breakup', '', [['Acceptance: treating the loss as real and building new routines', 'acceptance not defined', 'yok']]],
  ['M12 nicel eksiklik korunur TR', 'Hasta Yolculuğu Aşamaları', 'Hastane', '', [['Randevu: Hastanın ilk temas noktası; yoğunlukta bekleme uzayabilir', 'bekleme süresi belirtilmemiş', 'oneri']]],
  ['M13 mutlak ifade TR', 'Süreç', 'Yas', '', [['Yas her zaman beş aşamada ilerler', 'kaynak desteklemiyor', 'yuksek']]],
  ['M13 absolute EN', 'Grief Process', 'Grief', '', [['Grief always moves through five stages', 'not in source', 'yuksek']]],
  ['M14 birim çelişkisi (sayısız) TR', 'Gelir Yapısı', 'Finans', '', [['Gelir milyar dolar cinsinden raporlanır', 'birim yanlış: kaynakta milyon', 'yuksek']]],
  ['M14 belirleyicilik TR', 'Hizmet Kalitesi', 'Hastane', '', [['Süreç standartlarına uyum kaliteyi belirler', 'standart uyumu yok', 'yuksek']]],
  ['M15 sözcükten bağımsız (uydurma terimler) TR', 'Zorp Kılavuzu', 'Blet', '', [['Blet aşaması: kroz ve meviş birlikte işlenir', 'blet tanımlamıyor', 'yok'], ['Kroz', 'kroz tanımlamıyor', 'oneri']]],
];
const satirlar = () => MX.flatMap(([ad, b, k, src, L]) => L.map(([l, w, g]) => ({ ad, b, k, src, l, w, g, en: / EN\b/.test(ad) })));

test('A1 FP/FN matrisi (TR/EN): beklenen sınıf = gerçek sınıf, satır satır; sayım', () => {
  const S = satirlar(); const say = { TR: { fp: 0, fn: 0, n: 0 }, EN: { fp: 0, fn: 0, n: 0 } }; const fark = [];
  S.forEach((x) => {
    const r = U.uyTur(x.l, x.w, x.b, x.k, x.src), L = x.en ? 'EN' : 'TR'; say[L].n++;
    if (r !== x.g) { fark.push(`${x.ad} → ${x.l}: ${r} (beklenen ${x.g})`); if (x.g === 'yok') say[L].fp++; if (x.g === 'yuksek') say[L].fn++; }
  });
  console.log(`      matris: TR ${say.TR.n} satır, EN ${say.EN.n} satır; FP ${say.TR.fp}/${say.EN.fp}, FN ${say.TR.fn}/${say.EN.fn}`);
  assert.deepEqual(fark, []);
  assert.ok(S.filter((x) => x.g === 'yok').length >= 15 && S.filter((x) => x.g === 'yuksek').length >= 20, 'matris iki yönü de sınar');
});

test('A2 R2 davranışı (yalnız görünüm) aynı matriste: FP satırları uyarı olarak KALIYORDU', () => {
  /* R2'de 'yok' sınıfı yoktu: en iyi ihtimalle 'oneri' (silik + info). R3'te bu satırlar hiç uyarı üretmez. */
  const R2 = kur(UY.replace("    if (UY_TANIMSIZ.test(y) && !UY_NICEL.test(y) && uyAcik(t)) return 'yok';\n", ''));
  const fp = satirlar().filter((x) => x.g === 'yok');
  assert.ok(fp.every((x) => R2.uyTur(x.l, x.w, x.b, x.k, x.src) !== 'yok'));
  assert.ok(fp.every((x) => U.uyTur(x.l, x.w, x.b, x.k, x.src) === 'yok'));
});

test('A3 bölünmüş "Etiket: açıklama" çifti (gerçek hat #44): etiket, aynı gerekçeli açıklamanın sınıfını alır', () => {
  const s = { t: 'Ayrılık Yas Süreci Zaman Çizelgesi', els: [
    { id: 'a', type: 't', text: 'Şok ve şaşkınlık', warn: ['Şok ve şaşkınlık'], why: { 'Şok ve şaşkınlık': 'şok tanımlamıyor' } },
    { id: 'b', type: 't', text: 'Olay gerçekleştiğinde inanamaz ve kafası karışır.', warn: ['Olay gerçekleştiğinde inanamaz ve kafası karışır.'], why: { 'Olay gerçekleştiğinde inanamaz ve kafası karışır.': 'şok tanımlamıyor' } },
    { id: 'c', type: 't', text: 'Çözülme', warn: ['Çözülme'], why: { 'Çözülme': 'çözülme tanımlamıyor' } }] };
  const D = kur(UY, { title: 'Ayrılık', slides: [s] });
  assert.equal(D.uyGuven('Şok ve şaşkınlık', 'şok tanımlamıyor', s), 'yok');
  assert.equal(D.uyGuven('Çözülme', 'çözülme tanımlamıyor', s), 'oneri', 'eşi olmayan yalın terim silik kalır');
  assert.deepEqual(s.els.map((e) => D.uySatir(e, s).map((x) => x.g)), [[], [], ['oneri']], 'yok satırı listeye girmez');
});

test('A4 kaynak metni istemcide #49 parçalarından okunur: kaynakta geçen özel ad uyarı üretmez, geçmeyen üretir', () => {
  const l = 'Gastronomi projesi: İzmir Büyükşehir Belediyesi ile Ege Üniversitesi ortak çalışıyor', w = 'proje tanımı yok', s = { t: 'Eylem Planı', els: [] };
  const var_ = kur(UY, { title: 'İzmir', kaynaklar: [{ sid: 'k1', parca: [{ metin: 'İzmir Büyükşehir Belediyesi ve Ege Üniversitesi gastronomi projesi.' }] }] });
  const yok_ = kur(UY, { title: 'İzmir', kaynaklar: [{ sid: 'k1', parca: [{ metin: 'Belediye projeleri.' }] }] });
  assert.equal(var_.uyGuven(l, w, s), 'yok'); assert.equal(yok_.uyGuven(l, w, s), 'yuksek'); assert.equal(U.uyGuven(l, w, s), 'yuksek', 'kaynak bilinmiyor → R2 gibi');
});

test('A5 işaret HTML: yok = uyarısız satırla birebir; oneri etiketsiz silik; yuksek görünür; metin kaçışlı', () => {
  assert.equal(U.uyIsaret('li', 'Şok <b>', 'şok tanımlamıyor', 'yok'), '<li>Şok &lt;b&gt;</li>');
  assert.equal(U.uyIsaret('span', 'Şok <b>', 'şok tanımlamıyor', 'yok'), 'Şok &lt;b&gt;');
  const o = U.uyIsaret('li', 'Şok <b>', 'şok tanımlamıyor', 'oneri'), y = U.uyIsaret('li', 'Oran %3', 'kaynakta 2022', 'yuksek');
  assert.ok(/^<li class="warn-o" title="[^"]*düşük güven[^"]*">Şok &lt;b&gt;<\/li>$/.test(o), o);
  assert.ok(!/data-why/.test(o));
  assert.ok(/^<li class="warn" data-why="kaynakta 2022" title="Acadia: kaynakta 2022\. /.test(y), y);
});

test('A6 QA kodu: düşük güven yalnız info; UNVERIFIED_NUMBERS warning kalır; yok sınıfı bulgu üretmez', () => {
  assert.deepEqual(ICERIK.SOURCE_MATCH_UNCERTAIN.slice(0, 1), ['info']);
  assert.ok(ICERIK.SOURCE_MATCH_UNCERTAIN[1] && ICERIK.SOURCE_MATCH_UNCERTAIN[2]);
  assert.ok(QA_ONERI.SOURCE_MATCH_UNCERTAIN[0] && QA_ONERI.SOURCE_MATCH_UNCERTAIN[1]);
  assert.equal(ICERIK.UNVERIFIED_NUMBERS[0], 'warning');
  const qa = cut(ink, '        if (e.warn && e.warn.length) { var ug = uySatir(e, s);', '      });');
  assert.ok(/x\.g === 'yuksek'[\s\S]*UNVERIFIED_NUMBERS[\s\S]*else if \(ug\.length && !out\.bulgu\.some\([\s\S]*SOURCE_MATCH_UNCERTAIN/.test(qa), 'qaIcerik dalı (info asetat başına bir kez)');
  assert.ok(/\.filter\(function \(x\) \{ return x\.g !== 'yok'; \}\)/.test(cut(UY, '  var uySatir = function', '\n')), 'uySatir yok sınıfını dışarıda bırakır');
  assert.ok(!/SOURCE_MATCH_UNCERTAIN/.test(cut(ink, '  var YK_P1 = {', '};')), 'kapı P1 değil');
  assert.ok(!/SOURCE_MATCH_UNCERTAIN/.test(cut(ink, '  var ON_MODELE = {', '};')), 'onarıma gitmez');
});

test('A7 işaret yalnız düzenleyicide: elInner(e, edit) — slideHTML yolunda (edit=false) işaret yok', () => {
  const ei = cut(ink, '  var elInner = function (e, edit) {', "    if (e.type === 'icon')");
  assert.ok(/if \(edit && e\.type === 't' && e\.warn/.test(ei));
  assert.ok(/edit && e\.warn && e\.warn\.indexOf\(l\) >= 0 \? uyIsaret\('li'/.test(ei));
  assert.ok(!/class="warn"/.test(ei), 'eski satır içi uyarı kalmadı');
  assert.ok(/'>' \+ elInner\(e, edit\) \+/.test(ink));
  assert.ok(/\[data-stage\] \.sx-el \.warn-o\{[^}]*dotted/.test(css), 'silik işaret yalnız [data-stage] içinde');
  assert.ok(!/\.warn-o::after/.test(css), 'silik işaretin görünür etiketi yok');
});

test('A8 benchmark (fixtures/benchmark-v1-qa.json): sayılı işaret hep yuksek; yok yalnız tanım gerekçesinde; "veri yok" bastırılmaz', () => {
  const BM = JSON.parse(read('tests/fixtures/benchmark-v1-qa.json')); const decks = []; const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.slides)) decks.push(o); for (const k in o) walk(o[k]); }; walk(BM);
  const c = { sayili: 0, sayiliY: 0, sayisiz: 0, yuksek: 0, oneri: 0, yok: 0 }; const yokNeden = [];
  decks.forEach((dk) => { const D = kur(UY, dk); dk.slides.forEach((s) => { const t = (s.els.find((x) => x.type === 'h') || {}).text || ''; const ss = { t, els: s.els }; (s.els || []).forEach((e) => arr(e.warn).forEach((l) => {
    const why = (e.why || {})[l], g = D.uyGuven(l, why, ss);
    if (/\d/.test(String(l).replace(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g, ''))) { c.sayili++; if (g === 'yuksek') c.sayiliY++; } else { c.sayisiz++; c[g]++; if (g === 'yok') yokNeden.push(why); } })); }); });
  assert.equal(c.sayiliY, c.sayili, 'sayılı işaret düşmez');
  assert.ok(c.sayili + c.sayisiz >= 120, 'benchmark okundu');
  yokNeden.forEach((w) => assert.ok(/tanım|açıkla|belirtilme|defin|describ/i.test(w) && !/veri|data/i.test(w), 'yok gerekçesi: ' + w));
  assert.ok(c.yuksek >= 15, 'sayısız iddia uyarısı korunur: ' + c.yuksek);
  console.log(`      benchmark: sayılı ${c.sayili} (hepsi yuksek); sayısız ${c.sayisiz} → yuksek ${c.yuksek}, oneri ${c.oneri}, yok ${c.yok}`);
});
function arr(x) { return Array.isArray(x) ? x : []; }

/* ---------- K: istemci ↔ sunucu eşliği (biri değişirse öteki de) ---------- */
test('K1 UY_* düzenli ifadeleri iki tarafta birebir', () => {
  const ad = ['UY_MUTLAK', 'UY_IDDIA', 'UY_CELISKI', 'UY_OZEL', 'UY_OZEL_G', 'UY_SIKI', 'UY_SIRA', 'UY_TANIMSIZ', 'UY_NICEL', 'UY_BETIM', 'UY_HUKUM_TR', 'UY_HUKUM_EN'];
  ad.forEach((n) => { const a = UY.match(new RegExp('  var ' + n + ' = (/.*/[a-z]*);')), b = UYS.match(new RegExp('^const ' + n + ' = (/.*/[a-z]*);', 'm'));
    assert.ok(a && b, n); assert.equal(b[1], a[1], n); });
});
test('K2 sunucu uyTur (transpile) ile istemci uyTur bütün matriste ve benchmarkta aynı sonucu verir', () => {
  satirlar().forEach((x) => assert.equal(SV.uyTur(x.l, x.w, x.b, x.k, x.src), U.uyTur(x.l, x.w, x.b, x.k, x.src), x.ad));
  const BM = JSON.parse(read('tests/fixtures/benchmark-v1-qa.json')); let n = 0; const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.slides)) o.slides.forEach((s) => (s.els || []).forEach((e) => arr(e.warn).forEach((l) => { n++; assert.equal(SV.uyTur(l, (e.why || {})[l], '', o.title, ''), U.uyTur(l, (e.why || {})[l], '', o.title, '')); }))); for (const k in o) walk(o[k]); }; walk(BM);
  assert.ok(n >= 120);
});

/* ---------- S: sunucu dalı — gerçek kod (index.ts anlam denetimi döngüsü), taklit Groq kararı ---------- */
const DONGU = cut(TS, '        const PK = new Set(payload.map(', '        slides.forEach((s: any) => { const weak');      /* #94 F-02: döngü yalnız gönderilen paketin kimliklerini uygular (PK/GOR döngüden önce kurulur) */
/* MASTER V3 F2-D05: #96-P0'dan beri döngü geniş bağlam bayrağını (genisBaglam: Gemini yazımı) okur; bu bölüm Groq dalını sınar → false (sunum-arastirma-gorsel TOKEN ile aynı) */
const dongu0 = new Function('rv', 'payload', 'claims', 'slides', 'meaning', 'topic', 'uyTur', 'numTokens', 'dropLead', 'dropAttr', 'dropDated', 'cleanCite', 'genisBaglam', tsJs(DONGU));
const dongu = (...a) => dongu0(...a, false);
const numTokens = (t) => String(t || '').match(/\d+(?:[.,]\d+)?/g) || [];
const kosS = (title, bul, kararlar, ctx) => {
  const s = { title, bullets: bul.slice(), stats: [{ value: '%40', label: 'oran' }], warn: [], notes: '' }; const slides = [s], meaning = { checked: 0, flagged: 0, fixed: 0, betimsel: 0 };
  const claims = bul.map((b, bi) => ({ k: `0.b${bi}`, si: 0, bi, text: b, ctx: ctx || '' })).concat([{ k: '0.s0', si: 0, bi: 0, text: '%40 oran', ctx: '' }]);
  dongu({ r: kararlar }, claims.map((c) => ({ k: c.k })), claims, slides, meaning, 'Sevgili ayrılığı sonrası hayata dönme stratejileri', SV.uyTur, numTokens, (x) => x, (x) => x, (x) => x, (x) => x);
  return { s, meaning };
};
test('S1 kullanıcının zaman çizelgesi: Groq "unsupported · X tanımlamıyor" → sunucu uyarı YAZMAZ (kaynağında önlenir)', () => {
  const L = MX[0][4], { s, meaning } = kosS(MX[0][1], L.map((x) => x[0]), L.map((x, i) => ({ k: `0.b${i}`, v: 'unsupported', why: x[1] })));
  assert.deepEqual(s.warn, []); assert.equal(s.why, undefined); assert.equal(meaning.betimsel, 4); assert.equal(meaning.flagged, 0);
  assert.deepEqual(s.bullets, L.map((x) => x[0]), 'metin değişmez');
});
test('S2 sayı, nedensellik, mislabel, istatistik ve belirsiz terim sunucuda eskisi gibi işaretlenir', () => {
  const bul = ['Dönüşüm oranı 2023’te %3,2', 'Sosyal medyayı bırakmak yas sürecini kısaltır', 'Şok ve şaşkınlık: Olay gerçekleştiğinde inanamaz ve kafası karışır.', 'Çözülme'];
  const { s, meaning } = kosS('Ayrılık Yas Süreci Zaman Çizelgesi', bul, [
    { k: '0.b0', v: 'unsupported', why: 'kaynakta 2022 yılı' }, { k: '0.b1', v: 'unsupported', why: 'kaynakta yok' },
    { k: '0.b2', v: 'mislabel', why: 'şok tanımlamıyor' }, { k: '0.b3', v: 'unsupported', why: 'çözülme tanımlamıyor' }, { k: '0.s0', v: 'unsupported', why: 'tanım yok' }]);
  assert.deepEqual(s.warn, [0, 1, 2, 3], 'mislabel süzülmez; yalın terim (oneri) sunucuda kalır');
  assert.equal(s.stats[0].weak, 'tanım yok', 'istatistik yolu değişmez');
  assert.equal(meaning.flagged, 5); assert.equal(meaning.betimsel, 0);
});
test('S3 sunucu: özel ad kaynak parçasında (c.ctx) geçiyorsa yok, geçmiyorsa uyarı', () => {
  const l = 'Gastronomi projesi: İzmir Büyükşehir Belediyesi ile Ege Üniversitesi ortak çalışıyor', k = [{ k: '0.b0', v: 'unsupported', why: 'proje tanımı yok' }];
  assert.deepEqual(kosS('Eylem Planı', [l], k, 'İzmir Büyükşehir Belediyesi ve Ege Üniversitesi projesi').s.warn, []);
  assert.deepEqual(kosS('Eylem Planı', [l], k, 'Belediye projeleri').s.warn, [0]);
});
test('S4 sunucu dalı yapısı: süzgeç yalnız unsupported + madde (.b); meaning.betimsel yanıtta; yeni model çağrısı yok', () => {
  assert.ok(/r\.v === "unsupported" && !celis && c\.k\.includes\("\.b"\) && uyTur\(c\.text, why, s\.title, topic, c\.ctx \|\| ""\) === "yok"\) \{\s*meaning\.betimsel\+\+;/.test(DONGU));
  assert.ok(/unresolved: 0/.test(TS), 'çözümlenmemiş destek sayacı');
  assert.ok(/check: \{[^}]*meaning/.test(TS), 'meaning yanıtta');
  assert.equal((UYS.match(/groq\(|fetch\(|gmCagir\(/g) || []).length, 0);
});

/* ---------- M: mutasyonlar — testin gerçekten yakaladığını gösterir ---------- */
const mut = (ad, a, b, beklenen) => test('M ' + ad, () => {
  assert.equal(UY.split(a).length, 2, 'mutasyon yeri: ' + a);
  const M = kur(UY.replace(a, b)); let yakalandi = 0;
  satirlar().forEach((x) => { if (M.uyTur(x.l, x.w, x.b, x.k, x.src) !== x.g) yakalandi++; });
  assert.ok(yakalandi >= beklenen, `${ad}: ${yakalandi} satır yakaladı`);
});
mut('kavram asetatı yükseltmesi kaldırılırsa M10 (TR/EN) düşer', '    if (UY_SIKI.test(b) ||', '    if (false ||', 2);
mut('tanım satırı öneki yükseltmesi kaldırılırsa M10 düşer', "(t.indexOf(':') > 0 && UY_SIKI.test(tl.split(':')[0]))", 'false', 1);
mut('atıf [n] ayıklanmazsa sayı sanılır', ".replace(/\\[\\d+(?:\\s*[,–-]\\s*\\d+)*\\]/g, ' ')", '', 2);
mut('sıra numarası ayıklanmazsa numaralı adımlar düşer', "t = t0.replace(UY_SIRA, '')", 't = t0', 3);
mut('hep yuksek (R2 öncesi) FP satırlarını düşürür', "    var t0 = uyTemiz(l)", "    return 'yuksek'; var t0 = uyTemiz(l)", 15);
mut('hep yok (uyarıları susturmak) FN satırlarını düşürür', "    var t0 = uyTemiz(l)", "    return 'yok'; var t0 = uyTemiz(l)", 20);
mut('hep oneri (hepsini info yapmak) iki yönü de düşürür', "    var t0 = uyTemiz(l)", "    return 'oneri'; var t0 = uyTemiz(l)", 35);
mut('özel ad kaynak sınaması kaldırılırsa M05 düşer', '!uyOzelKok(t, kaynak)', 'false', 2);
mut('gerekçede çelişki okunmazsa M08/M14 düşer', 'UY_CELISKI.test(y)', 'false', 2);
mut('nicel gerekçe ayrımı kaldırılırsa M12 düşer', ' && !UY_NICEL.test(y)', '', 1);
mut('kendini açıklama koşulu kaldırılırsa yalın terim susar', ' && uyAcik(t)', '', 2);

/* ---------- C: gerçek Chrome ---------- */
let CH = null; try { CH = require('./_capraz-duzenek.js'); } catch (_) { CH = null; }
if (!CH || !CH.CHROME) {
  console.log('  ATLANDI  C1–C6 (başsız Chrome): Chrome bulunamadı — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
  summary();
} else (async () => {
  const { CHROME, yeniSunucu, duzenek } = CH;
  const { W, sayfa, temizle } = duzenek();
  const KANCA = '  window.__UY = { qi: qaIcerik, yk: yayinKarar, slideHTML: slideHTML, go: go };\n';
  const syf = (port, govde) => { let h = sayfa('ok', port, 0, govde); assert.equal(h.split('  window.__S = { set:').length, 2); return h.replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'); };
  /* kullanıcının gerçek asetatı birebir (MX[0]); R2 verisiyle (warn/why dolu) eski deste gibi yüklenir → istemci aynası sınanır */
  const L1 = MX[0][4].map((x) => x.slice(0, 2)), L6 = [['Sosyal medyayı bırakmak yas sürecini kısaltır', 'kaynakta yok']], L7 = [['Duygusal çözülme', 'çözülme tanımlamıyor']];   /* ≥12 harf: uyarEs daha kısa öğeye işaret taşımaz */
  const ST = [{ k: 'cover', t: 'Sevgili ayrılığı sonrası hayata dönme stratejileri', b: [] },
    { k: 'list', t: MX[0][1], b: L1.map((x) => x[0]), warnI: [0, 1, 2, 3], why: L1.map((x) => x[1]) },
    { k: 'list', t: 'Ayrılık Sonrası İyileşme Süreci', b: [L6[0][0], 'Arkadaşlarla düzenli görüşmek', 'Uyku düzenini korumak'], warnI: [0], why: [L6[0][1]] },
    { k: 'list', t: 'Duygusal Evreler', b: [L7[0][0], 'Kabul ve yeni rutinler'], warnI: [0], why: [L7[0][1]] },
    { k: 'end', t: 'Teşekkürler', b: [] }];
  const PM = { title: 'Ayrılık', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 5 };
  const NEDEN = L1.map((x) => x[1]).concat([L6[0][1], L7[0][1]]);
  const govde = `
    var U = window.__UY, H = []; window.addEventListener('error', function (e) { H.push(String(e.message)); });
    window.supabaseClient.functions.invoke = function (n, o) { var b = (o && o.body) || {}; return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
    var PPTX = []; var vekil = function (ad) { return new Proxy(function () {}, { get: function (t, k) { if (k === 'then') return undefined; return vekil(ad + '.' + String(k)); }, apply: function (t, s, a) { PPTX.push([ad, JSON.parse(JSON.stringify(a))]); return vekil(ad + '()'); }, set: function () { return true; } }); };
    window.PptxGenJS = function () { return { ShapeType: new Proxy({}, { get: function (t, k) { return 'shape:' + String(k); } }), ChartType: new Proxy({}, { get: function (t, k) { return 'chart:' + String(k); } }), addSlide: function () { return vekil('slide'); }, writeFile: function () { PPTX.push(['writeFile']); return Promise.resolve(); } }; };
    var NEDEN = ${JSON.stringify(NEDEN)}, gec = function (t) { return NEDEN.filter(function (n) { return String(t).indexOf(n) >= 0; }); };
    await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(ST)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(2500); await dur(800);
    var D = S.deck(), J = function (x) { return JSON.parse(JSON.stringify(x)); };
    R.veri = D.slides.map(function (s) { return s.els.filter(function (e) { return e.warn && e.warn.length; }).map(function (e) { return { type: e.type, text: e.text, warn: e.warn || null, why: e.why || null }; }); });
    var duz = function (i) { U.go(i); var st = d.querySelector('[data-stage]'); var o = { warn: st.querySelectorAll('.warn').length, oneri: st.querySelectorAll('.warn-o').length, metin: st.innerText, etiket: [], sus: [] };
      st.querySelectorAll('.warn,.warn-o').forEach(function (n) { var a = getComputedStyle(n, '::after').content, cs = getComputedStyle(n); o.etiket.push(a); o.sus.push(cs.textDecorationStyle + '|' + cs.textDecorationLine + '|' + (n.getAttribute('title') || '').slice(0, 40)); }); return o; };
    R.e1 = duz(1); R.e2 = duz(2); R.e3 = duz(3);
    var qi = U.qi(D); R.qa = qi.bulgu.filter(function (z) { return /UNVERIFIED_NUMBERS|SOURCE_MATCH_UNCERTAIN/.test(z.code); }).map(function (z) { return z.code + '@' + z.slide + '@' + z.severity; });
    R.yk = U.yk(D); var D2 = J(D); D2.slides.forEach(function (s) { s.els.forEach(function (e) { if (e.why && Object.keys(e.why).some(function (k) { return /tanımlamıyor/.test(e.why[k]); })) { e.warn = null; e.why = null; } }); });
    R.ykTemiz = U.yk(D2);
    R.sh = D.slides.map(function (s) { var h = U.slideHTML(s); return { warn: /class="warn(-o)?"/.test(h), neden: gec(h) }; });
    d.querySelector('[data-present]').click(); await bekle(900); var pr = d.querySelector('.sx-pr, [data-pr], #axu-pr') || d.querySelector('[data-pnav]').closest('div[hidden], div');
    var prs = []; for (var i = 0; i < 5; i++) { var kk = pr.closest('[class]') || pr; prs.push({ warn: kk.querySelectorAll('.warn,.warn-o').length, neden: gec(kk.innerText || ''), html: gec(kk.innerHTML) }); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await bekle(500); }
    R.pr = prs; d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await bekle(400);
    d.querySelector('[data-pdf]').click(); await bekle(500); var pb = d.querySelector('[data-print]'); R.pdf = { sayfa: pb ? pb.children.length : 0, warn: pb ? pb.querySelectorAll('.warn,.warn-o').length : -1, neden: pb ? gec(pb.innerHTML) : ['yok'], madde: pb ? pb.textContent.indexOf('Şok ve şaşkınlık') >= 0 : false };
    window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await sakin();
    d.querySelector('[data-pptx]').click(); await bekle(2500); if (!PPTX.some(function (x) { return x[0] === 'writeFile'; })) { d.querySelector('[data-pptx]').click(); await bekle(2500); }
    var pt = JSON.stringify(PPTX); R.pptx = { yazildi: PPTX.some(function (x) { return x[0] === 'writeFile'; }), neden: gec(pt), madde: pt.indexOf('Şok ve şaşkınlık') >= 0 };
    S.saveNow(); await bekle(1500); await dur(500); var yer = null; for (var j = 0; j < localStorage.length; j++) { var k = localStorage.key(j), v = localStorage.getItem(k); if (/\\.d\\./.test(k) && v && v.indexOf('Şok ve şaşkınlık') >= 0) yer = JSON.parse(v); }
    R.kayit = yer ? yer.slides.map(function (s) { return s.els.filter(function (e) { return e.type === 't' || e.type === 'ul'; }).map(function (e) { return e.text; }).join('\\n'); }) : null;
    R.hata = H;
  `;
  const kos = (dosya, icerik) => new Promise((res, rej) => {
    fs.writeFileSync(path.join(W, dosya), icerik);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(W, 'prof-uy'), '--allow-file-access-from-files', '--virtual-time-budget=120000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href], { timeout: 240000, maxBuffer: 64 << 20 }, (e, out) => {
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
      res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')));
    });
  });
  const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  let R = null;
  try { R = await kos('uy.html', syf(H.srv.address().port, govde)); } finally { H.srv.close(); temizle(); }
  if (process.env.UY_DOK) fs.writeFileSync(process.env.UY_DOK, JSON.stringify(R, null, 1));

  /* gerçek hat (#44 anlatiBicim): "Aşama: açıklama" maddesi başlık + açıklama öğelerine bölünür; warn/why her parçaya taşınır */
  const PARCA = L1.flatMap((x) => { const [a, b] = x[0].split(': '); return [[a, x[1]], [b[0].toLocaleUpperCase('tr') + b.slice(1), x[1]]]; });
  /* MASTER V3 F3 D02 (okunurluk geçişi) gövde yazısı 21 px'in altındaki liste çeşidini yazıyı büyüten başka bir çeşitle değiştirebilir: o çeşit maddeyi
     bölmeden tek öğe yapar (BUTUN). İki biçimde de sözleşme aynı: her öğe uyarısını ve nedenini taşır, metin birebir. F4'te bulunan gerileme: çeşit değişince
     uyarı düşüyordu (imTurDene → edUyariTasi ile düzeldi; C3 UNVERIFIED_NUMBERS bunu da sınar). */
  const BUTUN = L1.map((x) => [x[0], x[1]]);
  test('C1 gerçek üretim hattı (printDeck): warn/why parçalara taşındı, metin değişmedi', () => {
    assert.deepEqual(R.hata, []);
    assert.ok(R.veri[1].length >= 4, 'işaretli öğe: ' + R.veri[1].length);
    R.veri[1].forEach((e) => { const p = PARCA.find((x) => x[0] === e.text) || BUTUN.find((x) => x[0] === e.text); assert.ok(p, 'beklenmeyen öğe: ' + e.text); assert.deepEqual(e.warn, [e.text]); assert.equal(e.why[e.text], p[1]); });
    assert.deepEqual(R.veri[2].map((e) => e.warn), [[L6[0][0]]]);
    assert.deepEqual(R.veri[3].map((e) => e.warn), [[L7[0][0]]]);
  });
  test('C2 düzenleyici (MASTER V3 F1-02): denetim işareti HİÇ çizilmez; maddeler ekranda; e.warn verisi ve QA bulgusu durur (C3)', () => {
    [R.e1, R.e2, R.e3].forEach((e) => { assert.equal(e.warn, 0, 'warn işareti yok'); assert.equal(e.oneri, 0, 'warn-o işareti yok'); });
    NEDEN.slice(0, 4).forEach((n) => assert.ok(R.e1.metin.indexOf(n) < 0, 'ekranda etiket: ' + n));
    L1.forEach((x) => assert.ok(R.e1.metin.indexOf(x[0].split(': ')[0]) >= 0, 'madde ekranda: ' + x[0]));
  });
  test('C3 QA: zaman çizelgesi bulgu üretmez; iddia UNVERIFIED_NUMBERS warning; yalın terim info; kapı değişmez', () => {
    assert.deepEqual(R.qa.sort(), ['SOURCE_MATCH_UNCERTAIN@4@info', 'UNVERIFIED_NUMBERS@3@warning'], 'info asetat başına bir kez');
    assert.equal(R.yk.durum, R.ykTemiz.durum, 'kapı durumu'); assert.equal(R.yk.p0, R.ykTemiz.p0); assert.equal(R.yk.p1, R.ykTemiz.p1);
    assert.deepEqual(R.yk.kod, R.ykTemiz.kod);
  });
  test('C4 sunum kipi ve küçük resim (slideHTML): işaret ve gerekçe yok', () => {
    R.sh.forEach((x, i) => { assert.equal(x.warn, false, 'slideHTML ' + i); assert.deepEqual(x.neden, [], 'slideHTML ' + i); });
    assert.equal(R.pr.length, 5); R.pr.forEach((x, i) => { assert.equal(x.warn, 0, 'sunum ' + i); assert.deepEqual(x.neden, []); assert.deepEqual(x.html, []); });
  });
  test('C5 PDF ve PPTX: maddeler var, işaret/gerekçe yok', () => {
    assert.ok(R.pdf.sayfa >= 5 && R.pdf.madde); assert.equal(R.pdf.warn, 0); assert.deepEqual(R.pdf.neden, []);
    assert.ok(R.pptx.yazildi && R.pptx.madde); assert.deepEqual(R.pptx.neden, []);
  });
  test('C6 kayıt: kaydedilen madde metni etiketsiz, birebir', () => {
    assert.ok(R.kayit, 'yerel kayıt'); assert.ok([PARCA, BUTUN].some((L) => R.kayit[1] === L.map((x) => x[0]).join('\n')), 'kayıtta metin birebir değil: ' + R.kayit[1]);
    NEDEN.forEach((n) => assert.ok(R.kayit.join(' ').indexOf(n) < 0, 'kayda etiket girdi: ' + n));
  });
  summary();
})().catch((e) => { console.error(e); process.exitCode = 1; });

if (!(CH && CH.CHROME)) { /* summary yukarıda */ }
