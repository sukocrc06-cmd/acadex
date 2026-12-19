/* ==========================================================================
   ACADEX — ACADIA ÇÖZÜM MOTORU (tests/acadia-motor.js)  ·  18.12.2026

   NEDEN VAR: son canlı kabulde Acadia tam onarım 2/14 (kısmi dahil 3/14), zararlı uygulanan onarım 1 (C1-N1), yanlış kritik bulgu 2/4 destede, 5 hak harcandı 0 uygulanan onarım.
   Kök nedenler (docs: ACADEX_ACADIA_SOLUTION_ENGINE_RAPOR.md): (1) başlangıç yatırımı terimi simge benzerliğiyle aranıyordu (– I tanınmadı → ikinci kez çıkarma uygulandı);
   (2) yeniden oluşturmada öğrenci girdisi modele gitmiyordu ve sunucu kullanıcı sayısını "kaynakta yok" diye reddediyordu; (3) sohbet düzenleyici yalnız metin değiştiriyordu
   (ekle/sil/atıf yok; "yerine koy" terim değiştirme sanılıyordu); (4) doğru kısaltma ("operating system" → "OS") ad değişikliği sayılıyordu.
   Bu dosya YEREL doğrulamadır: gerçek sağlayıcı çağrısı yok; sentetik model yanıtı gerçek model başarısı DEĞİLDİR. Bölümler:
     A kısaltma (K7) + karşı örnekler (3 konu) · B NBD çift çıkarma kapısı · C sohbet niyetleri (ekle/sil/yankı/atıf/formül) · D sunucu: öğrenci girdisi + kaynak sahipliği
     E yeniden oluşturma adayı eskiden zayıf olmamalı · F kayıtlı 16 işlemin eski/yeni davranışı.
   Çalıştırma:  node tests/acadia-motor.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { sliceDeclaration, makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
global.fetch = () => Promise.reject(new Error('ağ yok'));

const arr = (x) => (Array.isArray(x) ? x : []), txt = (e) => String((e && e.text) || ''), X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DECOR = { rect: 1, line: 1, ellipse: 1, shape: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(ink.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
const KS = ink.match(/  var kaynakSatir = function[^\n]+/)[0], CB = ink.match(/  var cleanB = function[^\n]+/)[0];
const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const K52 = cut(ink, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
const B53 = cut(ink, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
const B55 = cut(ink, '  /* ---------- #55 (Phase 10)', "  (function () {\n    if (Q('[data-sh]')) return; sdCss();");
const AKB = cut(ink, '  /* ---------- #95-R1 §7/§8 AKADEMİK DENETİM', '  /* ---------- #95-R1 son ---------- */');
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA = [ink.match(/  var qaKok = function[^\n]+/)[0], cut(ink, '  var qaAnlati = function', '  /* ---------- PHASE 6'), ink.match(/  var deckKey = function[^\n]+/)[0], ink.match(/  var titleKey = function[^\n]+/)[0],
  cut(ink, '  var qaIcerik = function', '  var qaTeknik'), cut(ink, '  var qaListe = function', '  /* onarılabilir mi'), cut(ink, '  var qaHedef = function', '  var qaGeo')].join('\n');
const STUB = `
  var undoS = [], redoS = [], qaSec = null, qaOn = null, qaSon = null, SAY = { hist: 0, render: 0, dirty: 0, kalite: 0, say: 0, mesaj: null };
  var paintHist = function () { SAY.hist++; }, renderAll = function () { SAY.render++; }, dirty = function () { SAY.dirty++; }, paintKalite = function () { SAY.kalite++; }, say = function (m) { SAY.say++; SAY.mesaj = m; };
  var snap = function () { return JSON.stringify({ slides: deck.slides, cur: deck.cur, title: deck.title }); };
  var qaTeknik = function (d) { return { durum: 'passed', bulgu: TEK(d) }; }, qaGorsel = function () { return { bulgu: [] }; }, qaGorunum = function () { return []; };
  var qaMetin = function (s, k) { return k; }, qaOneri = function () { return ''; }, qaOncelik = function (k, o) { return o === 'error' ? 'yuksek' : o === 'info' ? 'dusuk' : 'orta'; };
  var QA_KAYNAK = ['technical', 'content', 'visual'], QA_ONEM = { error: 3, warning: 2, info: 1 }, QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
  var snapHazir = function () { return true; }, FMIN = { t: 1, h: 1, ul: 1 };
  var selId = null, root = { acik: false, classList: { toggle: function (c, v) { root.acik = !!v; } } };
  var Q = function (s) { return null; };
`;
const SM = cut(ink, '  var slaytMaddeleri = function', '  /* #70 (K6): düzen değişince');
const YK = cut(ink, '  var IM_YO_YAPI = ', '  var IM_YO_KALITE_TR = ');
const YN = cut(ink, '  var imYanki = function', '  var imKisa = function'), KC = ink.match(/  var imKocNot = function[\s\S]*?\n  var imNotKoc/)[0].replace(/\n  var imNotKoc$/, ''), KY = (ink.match(/  var kyYapi = function[^\n]+/) || [''])[0];
const AC = cut(ink, '  /* ---------- ACADIA ÇÖZÜM MOTORU (18.12.2026)', '  var AK_MARJ = ');
const ALE = cut(ink, '  /* ---------- ALE (18.12.2026) YENİDEN OLUŞTUR v2 (istemci)', '  var imTekAsetat = function (d, o) {');      /* ALE P0-02: sahiplik işaretleri (imSahipNot) */
const ADLAR = ['kyHash', 'kyKayit', 'onDenetle', 'sdAnla', 'sdHedef', 'sdOgeler', 'sdYerel', 'sdDenetle', 'sdAd', 'sdKapsam', 'SD_HEDEF_TR',
  'acKosu', 'acKisalt', 'acNiyet', 'acSatirSec', 'acYerel', 'acDenetle', 'acHesapSatir', 'acSay', 'AC_IS', 'imYoKalite', 'acGirdi', 'AC_KIS', 'imYanki', 'imKocNot', 'acYankiAyir', 'imSahipNot', 'imSahipEl',
  'akSenaryo', 'akNbd', 'akBasTerimSay', 'akNpvKapi', 'akNpvSatir', 'akNpvFormulDegisim', 'akBulgu', 'akFormulKes', 'akSayi', 'akHesap', 'AK_ORAN', 'akCumleler', 'akYuzdeler', 'idKat', 'idKimlik', 'onDil'];
const FAB = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK', 'PANEL',
  KS + CB + KB + IB + K52 + B53 + B55 + AKB + AC + QA + STUB + SM + YK + KY + YN + KC + ALE + ';return {' + ADLAR.map((a) => 'get ' + a + '() { return typeof ' + a + " === 'undefined' ? undefined : " + a + '; }').join(',') +
  ', ayarla: function (d) { deck = d; }, get deck() { return deck; } };');
const kur = (d) => FAB(arr, txt, titleOf, DECOR, kunyeSahibi, d || { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => (d && d.lang) || 'tr', X, { AX_EN: { t: {} } }, ICERIK, () => [], {});
module.exports = { kur, ink, cut, read, kopya, arr, titleOf };

if (require.main === module) {
/* ---------- A. kısaltma (K7) ---------- */
const F = kur();
test('A1 operating system → OS kabul; operating cost → OS ret; yeni ad Linux ret', () => {
  const pm = '';
  assert.deepEqual(F.acKisalt('Operating system updates close known vulnerabilities.', 'OS updates close known vulnerabilities.', pm).yeni, ['os']);
  assert.deepEqual(F.acKisalt('Operating cost updates close known vulnerabilities.', 'OS updates close known vulnerabilities.', pm).yeni, []);
  assert.deepEqual(F.acKisalt('Operating system updates close known vulnerabilities.', 'Linux updates close known vulnerabilities.', pm).yeni, []);
});
test('A2 ters yön: kısaltma açılırsa eski ad kaybı sayılmaz; farklı açılım sayılır', () => {
  assert.deepEqual(F.acKisalt('OS updates close known vulnerabilities.', 'Operating system updates close known vulnerabilities.', '').eski, ['os']);
  assert.deepEqual(F.acKisalt('OS updates close known vulnerabilities.', 'Open source updates close known vulnerabilities.', '').eski, ['os']);   /* tanım yoksa baş harfler eşleşir (bilinen sınır) */
  assert.deepEqual(F.acKisalt('OS updates close known vulnerabilities.', 'Open source updates close known vulnerabilities.', 'The operating system (OS) manages hardware.').eski, []);   /* metinde başka açılımla tanımlıysa kabul yok */
  assert.deepEqual(F.acKisalt('OS updates close known vulnerabilities.', 'Operating system updates close known vulnerabilities.', 'The operating system (OS) manages hardware.').eski, ['os']);
  assert.deepEqual(F.acKisalt('OS updates close known vulnerabilities.', 'Operating cost updates close known vulnerabilities.', '').eski, []);
});
test('A3 üç konuda: Gross Domestic Product → GDP, Magnetic Resonance Imaging → MRI, Net Present Value → NPV; yanlış açılım ret', () => {
  assert.deepEqual(F.acKisalt('Gross domestic product grew 3% in 2023.', 'GDP grew 3% in 2023.', '').yeni, ['gdp']);
  assert.deepEqual(F.acKisalt('Magnetic resonance imaging detects soft-tissue lesions.', 'MRI detects soft-tissue lesions.', '').yeni, ['mri']);
  assert.deepEqual(F.acKisalt('Net present value declines as the rate rises.', 'NPV declines as the rate rises.', '').yeni, ['npv']);
  assert.deepEqual(F.acKisalt('Gross domestic product grew 3% in 2023.', 'GNP grew 3% in 2023.', '').yeni, []);
  assert.deepEqual(F.acKisalt('Magnetic resonance imaging detects lesions.', 'CT detects lesions.', '').yeni, []);
  assert.deepEqual(F.acKisalt('Internet of Things devices send data.', 'IoT devices send data.', '').yeni.length, 0);   /* IoT karma harf: AC_KIS ≥2 büyük harf ister (I, T) → 'iot' aday; baş harfler I-o-T = "iot" */
});

/* ---------- veri ---------- */
const H = F.kyHash;
const kay = (url, ps, o) => { o = o || {}; const sid = 'w' + H(url); return Object.assign({ sid, n: null, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null,
  kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }, o.ek || {}); };
const as = (id, t, els, o) => Object.assign({ id, lay: 'list', notes: 'Not ' + id + '.', els: [{ id: 'h' + id.slice(1), type: 'h', text: t, x: 40, y: 30, w: 880, h: 60, size: 32 }].concat(els) }, o || {});
const ul = (id, L, o) => Object.assign({ id, type: 'ul', text: L.join('\n'), x: 40, y: 120, w: 520, h: 300, size: 20 }, o || {});
const NUF = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu.', IDD = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişidir.';
const finans = (ek) => { const ks = [kay('https://www.tuik.gov.tr/a', [NUF])]; ks.forEach((k, i) => { k.n = i + 1; });
  const d = { id: 'd1', lang: 'tr', cur: 4, kaynaklar: ks, slides: [
    as('s1', 'Girdiler', [ul('u1', ['Başlangıç yatırımı 100.000 TL, yıllık nakit akışı 30.000 TL ve süre 5 yıl.', 'İskonto oranı %12 alınır.'])]),
    as('s2', 'Yöntem', [ul('u2', ['Nakit akışları bugüne indirilir.', 'İki proje karşılaştırılır.'])]),
    as('s3', 'Nüfus', [ul('u3', [IDD, 'Göç kentlere yönelir.', 'Planlama buna göre yapılır [1].'])]),
    as('s4', 'Tartışma', [ul('u4', ['Sonuçlar dikkatle yorumlanır.', 'Sınırlılıklar belirtilir.'])]),
    as('s5', 'Net bugünkü değer hesabı', [ul('u5', ['Net bugünkü değer hesabı', 'Nakit akışları bugüne indirilir [1].', 'Sonuç yatırımın değer yarattığını gösterir.'])])] };
  return Object.assign(d, ek || {}); };
const calis = (komut, d) => { const G = kur(d); const A = G.sdAnla(komut, d, null, null); const O = A.is ? G.sdOgeler(A, d) : { H: [] }; if (O.H) A.H = O.H; const K = O.H && A.as && A.as.length ? G.sdYerel(A, d) : null; return { G, A, O, K }; };
const yeni = (K) => K && K.hedefler && K.hedefler[0] && K.hedefler[0].replacement_text;

/* ---------- B. NBD çift çıkarma kapısı (C1-N1) ---------- */
test('B1 doğru formül "– I" eksik sanılmaz; ikinci çıkarma kapıdan geçmez', () => {
  const c = (a, b) => F.akNpvKapi(a, b, '');
  assert.equal(F.akBasTerimSay('NPV = Σ CF_t/(1+r)^t – I', ''), 1);
  assert.equal(c('NPV = Σ CF_t/(1+r)^t – I', 'NPV = Σ CF_t/(1+r)^t – I – I'), 'cift_cikarma');
  assert.equal(c('NBD = Σ NA_t/(1+i)^t − I₀', 'NBD = Σ NA_t/(1+i)^t − I₀ − I₀'), 'cift_cikarma');
});
test('B2 gerçekten eksik formüle eklenen tek terim serbest; eşdeğer gösterim serbest; terim kaybı ret', () => {
  const c = (a, b) => F.akNpvKapi(a, b, '');
  assert.equal(c('NPV = Σ CF_t/(1+r)^t', 'NPV = Σ CF_t/(1+r)^t – I'), null);
  assert.equal(c('NPV = −C₀ + Σ CF_t/(1+r)^t', 'NPV = −I₀ + Σ CF_t/(1+r)^t'), null);
  assert.equal(c('NPV = Σ CF_t/(1+r)^t – I', 'NPV = Σ CF_t/(1+r)^t'), 'terim_kaybi');
});
test('B3 üç yazım biçimi (– − - ve I / I₀ / C0) aynı sonucu verir', () => {
  for (const sym of ['I', 'I₀', 'C0', 'C₀', 'I_0']) for (const eksi of ['–', '−', '-', '—']) {
    const f = 'NPV = Σ CF_t/(1+r)^t ' + eksi + ' ' + sym;
    assert.equal(F.akBasTerimSay(f, ''), 1, f);
    assert.equal(F.akNpvKapi(f, f + ' ' + eksi + ' ' + sym, ''), 'cift_cikarma', f);
  }
});

/* ---------- C. sohbetle ekle / sil / yankı / atıf / formül ---------- */
test('C1 "Beşinci asetata NBD formülünü ekle" → 5. asetata formül satırı, model yok, sayı uydurma yok', () => {
  const d = finans(), r = calis('Beşinci asetata NBD formülünü ekle.', d);
  assert.equal(r.A.is, 'hesap'); assert.deepEqual(r.A.as, [4]);
  assert.ok(r.K && !r.K.bos, JSON.stringify(r.K)); assert.equal(r.K.yapi, 'ac'); assert.equal(r.K.motor, 'yerel');
  const y = yeni(r.K); assert.ok(y.indexOf(d.slides[4].els[1].text + '\n') === 0); assert.match(y, /NBD = Σ NA_t \/ \(1 \+ i\)\^t/); assert.ok(!/8\.143/.test(y), 'yalnız formül istendi');
});
test('C2 "Formülde sayıları yerine koyarak göster" terim değiştirme değil, senaryo sayılarıyla hesap', () => {
  const d = finans(), r = calis('Formülde sayıları yerine koyarak göster.', d);
  assert.equal(r.A.is, 'hesap'); assert.equal(r.A.terim, undefined);
  const y = yeni(r.K); assert.match(y, /NBD = −100\.000 \+ 30\.000 \/ \(1 \+ 0,12\)\^1/); assert.match(y, /= 8\.143,29 TL/);
  assert.equal((y.match(/−100\.000/g) || []).length, 1, 'yatırım bir kez');
});
test('C3 senaryo yoksa sayı uydurulmaz; hiçbir şey değişmez', () => {
  const d = finans(); d.slides[0].els[1].text = 'Proje iki yıl sürer.'; const r = calis('Formülde sayıları yerine koyarak göster.', d);
  assert.equal(r.K && r.K.bos, 'hesap-yok');
});
test('C4 "Başlığı tekrar eden maddeyi kaldır" yalnız başlığı yineleyen satırı çıkarır', () => {
  const d = finans(), r = calis('Başlığı tekrar eden maddeyi kaldır.', d);
  assert.equal(r.A.is, 'yanki'); const y = yeni(r.K); assert.equal(y, 'Nakit akışları bugüne indirilir [1].\nSonuç yatırımın değer yarattığını gösterir.');
});
test('C5 başlığı yinelemeyen listede dürüst "bulamadım"', () => {
  const d = finans(); d.slides[4].els[1].text = 'Nakit akışları bugüne indirilir [1].\nSonuç yatırımın değer yarattığını gösterir.'; const r = calis('Başlığı tekrar eden maddeyi kaldır.', d);
  assert.equal(r.K && r.K.bos, 'yanki-yok');
});
test('C6 "2. maddeyi sil" ve tırnaklı madde silme; hepsini silme ret', () => {
  const d = finans(), r = calis('2. maddeyi sil', d); assert.equal(yeni(r.K), 'Net bugünkü değer hesabı\nSonuç yatırımın değer yarattığını gösterir.');
  const r2 = calis('"Sonuç yatırımın değer yarattığını gösterir." maddesini kaldır', d); assert.equal(yeni(r2.K), 'Net bugünkü değer hesabı\nNakit akışları bugüne indirilir [1].');
  const r3 = calis('1. ve 2. ve 3. maddeyi sil', d); assert.ok(!r3.K || r3.K.bos, 'üç maddenin hepsi silinmez');
});
test('C7 atıf ekle: yalnız maddeyi TAM destekleyen mevcut kaynak; yoksa dürüst ret', () => {
  const d = finans(); d.slides[4].els[1].text = IDD + '\nKentleşme sürüyor.'; d.cur = 4;
  const r = calis('Bu ifadeye mevcut doğru kaynağı ekle', d); assert.equal(r.A.is, 'atifekle');
  assert.ok(r.K && !r.K.bos, JSON.stringify(r.K && r.K.bos)); assert.equal(yeni(r.K), IDD.replace(/\.$/, ' [1].') + '\nKentleşme sürüyor.'.replace(/^/, ''));
  const d2 = finans(); d2.slides[4].els[1].text = 'Kentleşme sürüyor.\nGöç artıyor.'; const r2 = calis('Bu ifadeye mevcut doğru kaynağı ekle', d2);
  assert.ok(r2.K && r2.K.bos, 'belirsiz satır ya da kaynak yok → ret');
});
test('C8 atıf kaldır: metin aynı kalır, yalnız [n] gider ve dürüst not düşer', () => {
  const d = finans(), r = calis('[1] atıfını kaldır', d); assert.equal(r.A.is, 'atifsil');
  assert.equal(yeni(r.K), 'Net bugünkü değer hesabı\nNakit akışları bugüne indirilir.\nSonuç yatırımın değer yarattığını gösterir.');
  assert.ok(r.K.sinir.some((s) => /doğrulanmış sayılmaz/.test(s)));
});
test('C9 terim değiştirme bozulmadı: tırnaklı çift hâlâ terim, "yerine koy" sayısız bağlamda terim yolunda kalır', () => {
  const d = finans(), A = kur(d).sdAnla('"Nakit akışları" yerine "gelirler" yaz', d, null, null); assert.equal(A.is, 'terim');
});

/* ---------- D. sunucu: öğrenci girdisi kaynak değildir (T1-N1, T1-N3) ---------- */
const KOS = require('./_ar-kos.js');
const TA = (ek) => { ek = Object.assign({}, ek || {}); const f = (R, ON) => { const j = ON && ON[0] && ON[0].j; assert.ok(j && j.engine && j.engine.ek, 'TA: üretim bileti yok'); const dz = j.engine.sayi.dusen[0];
  return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: 'en', plan: { id: dz.id, baslik: dz.baslik, amac: dz.amac }, komsu: ['Sensitivity and specificity'], butce: 2,
    kaynaklar: j.sources.filter((s) => s.parca && s.parca.length).map((s) => ({ n: s.id, baslik: s.title, parca: s.parca.map((p) => p.metin) })) }, ek); }; f.__ta = 1; return f; };
const GM = (o) => JSON.stringify(Object.assign({ ok: true, bullets: ['False positives lead to unnecessary follow-up procedures [1]', 'Assume sensitivity is 63% and prevalence is 7%'], notes: 'Explain the limits of screening and relate them to the assumed 63% sensitivity and 7% prevalence.' }, o || {}));
const GIRDI = { istek: 'Assume 63% sensitivity and 7% prevalence', veri: ['Sensitivity is 63% and prevalence is 7% (assumed)'], tablo: [], not: '' };
test('D1 girdi YOK: kaynakta olmayan 63/7 sayıları reddedilir (eski sözleşme korunur)', async () => {
  const r = await KOS.kos(TA(), { geminiDiger: () => KOS.gm(GM()) }); assert.deepEqual([r.j.durum, r.j.neden], ['red', 'atif'], JSON.stringify(r.j));
});
test('D2 girdi VAR: kullanıcı sayıları kaynak eksikliği değildir; atıflı madde + atıfsız kullanıcı maddesi kabul; istem user_inputs taşır', async () => {
  let us0 = '', sys0 = ''; const r = await KOS.kos(TA({ girdi: GIRDI }), { geminiDiger: (us, sys) => { us0 = us; sys0 = sys; return KOS.gm(GM()); } });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(r.j.slide.maddeler.length, 2); assert.deepEqual(r.j.slide.kaynak, [1]);
  const u = JSON.parse(us0); assert.equal(u.user_inputs.request, GIRDI.istek); assert.deepEqual(u.user_inputs.given, GIRDI.veri); assert.match(sys0, /user_inputs holds the STUDENT'S OWN scenario/);
});
test('D3 girdi sayıları yalnız kullanıcı sayısı olan maddeyi açar: atıfsız madde başka sayı taşırsa, 3\'ten fazlaysa ya da girdi yoksa ret', async () => {
  const H = (b) => ({ geminiDiger: () => KOS.gm(GM({ bullets: b })) });
  let r = await KOS.kos(TA({ girdi: GIRDI }), H(['False positives lead to unnecessary follow-up procedures [1]', 'Assume sensitivity is 63% and prevalence is 91%'])); assert.deepEqual([r.j.durum, r.j.neden], ['red', 'atif'], 'atıfsız madde kullanıcıda olmayan 91 taşıyor');
  r = await KOS.kos(TA({ girdi: GIRDI }), H(['Sensitivity is 63%', 'Prevalence is 7%', 'Assume 63% sensitivity again', 'And 7% prevalence again'])); assert.deepEqual([r.j.durum, r.j.neden], ['red', 'atif'], 'dördüncü atıfsız madde');
  r = await KOS.kos(TA({ girdi: GIRDI }), H(['Sensitivity is 63%', 'Prevalence is 7%'])); assert.equal(r.j.durum, 'red', 'hiç atıflı madde yok: yalnız kullanıcı verisinden slayt yazılmaz');
  r = await KOS.kos(TA({ girdi: GIRDI }), H(['False positives lead to unnecessary follow-up procedures [1]', 'Overdiagnosis finds conditions that never cause symptoms [1] and the rate is 44%'])); assert.deepEqual([r.j.durum, r.j.neden], ['red', 'sayi'], 'atıflı madde kullanıcıda da kaynakta da olmayan sayı taşıyor');
});
test('D4 bozuk girdi biçimi yok sayılır; boy sınırlanır; kaynaksız slayt yine yazılmaz', async () => {
  let us0 = ''; let r = await KOS.kos(TA({ girdi: { veri: 'x', istek: 5, tablo: [{}] } }), { geminiDiger: (us) => { us0 = us; return KOS.gm(GM({ bullets: ['False positives lead to unnecessary follow-up procedures [1]', 'Overdiagnosis finds conditions that would never cause symptoms [1]'], notes: 'Explain the two limits of screening that the passages state.' })); } });
  assert.equal(r.j.durum, 'tamam'); assert.ok(!('user_inputs' in JSON.parse(us0)), 'geçersiz girdi bloğu açmaz');
  r = await KOS.kos(TA({ girdi: { istek: 'x'.repeat(5000), veri: new Array(40).fill('a 12 '.repeat(100)) } }), { geminiDiger: (us) => { us0 = us; return KOS.gm(GM({ bullets: ['False positives lead to unnecessary follow-up procedures [1]', 'Overdiagnosis finds conditions that would never cause symptoms [1]'], notes: 'Explain the two limits of screening that the passages state.' })); } });
  const u = JSON.parse(us0).user_inputs; assert.ok(u.request.length <= 300 && u.given.length <= 8 && u.given.every((x) => x.length <= 200));
});
test('D5 hak sözleşmesi değişmedi: içerik reddi harcanır, sağlayıcı işlemeyen iade; girdi hakkı çoğaltmaz', async () => {
  let r = await KOS.kos(TA({ girdi: GIRDI }), { geminiDiger: () => KOS.gm(GM({ bullets: ['Sensitivity is 63%', 'Prevalence is 7%'] })) }); assert.equal(r.j.durum, 'red'); assert.equal(r.j.hak, 'harcandi');
  r = await KOS.kos(TA({ girdi: GIRDI }), { geminiDiger: () => KOS.hataY(503), groqDiger: () => KOS.hataY(503) }); assert.equal(r.j.hak, 'iade', 'sağlayıcı işlemediyse iade');
});

/* ---------- E. yeniden oluşturma adayı eskiden zayıf olmamalı (T3-N1, T4-N3) ---------- */
const slide = (L, o) => as('s1', 'Temel kavramlar', [ul('u1', L)], o);
test('E1 tanımlı terim/kısaltma düşen aday "terim" kaybıdır; terimi koruyan ya da açan aday temiz', () => {
  const s = slide(['Gross domestic product (GDP) measures output [1]', 'Inflation: a general rise in prices [2]', 'Unemployment: share of jobless workers [3]']); const K = kur({ slides: [s] });
  assert.ok(K.imYoKalite(s, { b: ['Output is measured by national accounts [1]', 'Prices rise over time [2]', 'Jobless workers are counted [3]'], not: '' }).includes('terim'));
  assert.ok(!K.imYoKalite(s, { b: ['GDP measures output [1]', 'Inflation is a general rise in prices [2]', 'Unemployment is the share of jobless workers [3]'], not: '' }).includes('terim'));
  assert.ok(!K.imYoKalite(s, { b: ['Gross domestic product measures output [1]', 'Inflation is a general rise in prices [2]', 'Unemployment is the share of jobless workers [3]'], not: '' }).includes('terim'));
});
test('E2 dört madde üçe inip köklerin %70\'inden azı kalıyorsa içerik kaybı; aynı kapsam korunuyorsa temiz', () => {
  const s = slide(['Maintenance requires regular firmware updates and replacement of worn hardware parts [1]', 'Storage capacity limits how much video footage can be retained for review [2]', 'Integration with existing building systems needs custom connectors and testing [3]', 'Network connectivity outages interrupt remote monitoring and alerting [4]']); const K = kur({ slides: [s] });
  assert.ok(K.imYoKalite(s, { b: ['Maintenance involves hardware, operating system, and other tasks [1]', 'Storage and network issues occur [2]', 'Systems work together [3]'], not: '' }).includes('icerik'));
  assert.ok(!K.imYoKalite(s, { b: ['Regular firmware updates and hardware replacement keep systems running [1]', 'Storage capacity limits how much video footage can be retained [2]', 'Integration with building systems needs custom connectors and testing [3]', 'Network connectivity outages interrupt remote monitoring and alerting [4]'], not: '' }).includes('icerik'));
});
test('E3 kullanıcı sayısı yeni adayda düşerse "sayi" (mevcut kural korunur)', () => {
  const s = slide(['Assumed sensitivity is 63% and prevalence is 7%', 'Screening can mislead when prevalence is low [1]']); const K = kur({ slides: [s] });
  assert.ok(K.imYoKalite(s, { b: ['Screening can mislead when prevalence is low [1]', 'Follow-up tests are needed [1]'], not: '' }).includes('sayi'));
});
/* ALE P0-02 (18.12.2026, BİLEREK değişen beklenti): eski sözleşme asetatın konuşmacı notunu KİMİN yazdığına bakmadan "öğrenci notu" diye gönderiyordu; canlı T1-N1/T1-N3/NC5'te
   model yapay zekâ notundan atıfsız madde yazdı ve öneri reddedildi. Yeni sözleşme: not yalnız öğrencinin elle yazdığı notsa (s.nk = kyHash(not)) gider; işaretsiz (eski kayıt,
   model notu) ya da işaretten sonra değişmiş not GİTMEZ (sahiplik uydurulmaz). */
test('E4 acGirdi: yalnız kullanıcı notundan üretilen destede senaryo cümleleri + seri; sınırlı; eksik bölümde öğrencinin cümlesi; not YALNIZ öğrencinin elle yazdığı notsa', () => {
  const d = finans(); d.butunluk = { seri: [{ ad: 'cashflow', birim: 'TL', d: [30000, 30000, 30000] }] }; const K = kur(d);
  const g = K.acGirdi(d, { ifade: 'Vergi ve hurda değeri yok sayılsın.' }, d.slides[4]);
  assert.equal(g.istek, 'Vergi ve hurda değeri yok sayılsın.'); assert.ok(g.veri.some((x) => /100\.000/.test(x)) && g.veri.some((x) => /^cashflow: 30000; 30000; 30000 TL$/.test(x))); assert.equal(g.not, '', 'yapay zekâ notu öğrenci girdisi değildir'); assert.ok(!g.notOgrenci); assert.ok(g.veri.length <= 8 && g.veri.every((x) => x.length <= 200));
  d.slides[4].nk = K.kyHash(d.slides[4].notes); const gS = K.acGirdi(d, {}, d.slides[4]); assert.equal(gS.not, 'Not s5.', 'öğrencinin elle yazdığı not gider'); assert.equal(gS.notOgrenci, true); assert.equal(K.imSahipNot(d.slides[4]), true);
  d.slides[4].notes = 'Not s5. Sonradan başka yolla değişti.'; assert.equal(K.imSahipNot(d.slides[4]), false, 'işaretten sonra değişen not: özet tutmaz'); assert.equal(K.acGirdi(d, {}, d.slides[4]).not, '');
  assert.equal(K.imSahipEl({ text: 'a', sah: K.kyHash('a') }), true); assert.equal(K.imSahipEl({ text: 'b', sah: K.kyHash('a') }), false); assert.equal(K.imSahipEl({ text: 'a' }), false, 'eski kayıtta işaret yok: sahiplik uydurulmaz');
  const d2 = finans(); assert.equal(kur(d2).acGirdi(d2, {}, d2.slides[4]), null, 'butunluk yoksa senaryo cümleleri gitmez; yapay zekâ notu da gitmez → gönderilecek öğrenci girdisi yok'); const K2 = kur(d2); d2.slides[4].nk = K2.kyHash(d2.slides[4].notes); assert.deepEqual(K2.acGirdi(d2, {}, d2.slides[4]).veri, []); assert.equal(K2.acGirdi(d2, {}, d2.slides[4]).not, 'Not s5.');
});

/* ---------- G. sahte "eksik bölüm" kökü: ortak baş ad + ";" ile ayrılmış biçim isteği (T3-N3) ---------- */
const SRV = read('supabase/functions/sunum-research/index.ts');
const B96 = (() => { const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a); const js = ts.transpileModule(SRV.slice(a, b), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText; return new Function(js + '; return B96;')(); })();
const bil = (konu, talimat) => { const G = B96.gereksinim(konu, talimat, 'tr', 10, () => 7); return { ad: G.bilesen.map((b) => b.ad), ek: G.ek }; };
test('G1 T3-N3: ";" öncesi biçim isteği bileşen adına yapışmaz; son öğenin tamamlayıcı baş adı ("veri akışı") listenin hepsine aittir', () => {
  const r = bil('Üniversite sistemleri', 'Entegrasyonu bir şemayla göster; öğrenci kaydı, ders ataması, devam bilgisi ve not aktarımının veri akışını anlat.');
  assert.deepEqual(r.ad, ['öğrenci kaydı', 'ders ataması', 'devam bilgisi', 'not aktarımı']);
  assert.ok(r.ek.includes('Entegrasyonu bir şemayla göster') && r.ek.some((x) => /veri akışı/.test(x)), 'hiçbir istek düşmedi: ' + r.ek.join(' | '));
});
test('G2 karşı örnekler (3 konu): ortak baş ad başka konularda da; her öğede tamlama varsa, 2 öğede ya da bareyse DOKUNULMAZ; ";" öncesi biçim/açıklama isteği yoksa bölünmez', () => {
  let r = bil('Makroekonomi', 'Enflasyon, işsizlik ve büyümenin etkilerini açıkla.'); assert.deepEqual(r.ad, ['Enflasyon', 'işsizlik', 'büyüme']); assert.ok(r.ek.some((x) => /etkileri/.test(x)));
  r = bil('Tarih', 'Roma\'nın, Bizans\'ın ve Osmanlı\'nın yükselişini açıkla.'); assert.ok(r.ad.length >= 3 && !r.ek.some((x) => /^Her bileşen/.test(x)), 'her öğede tamlama zaten var: ' + r.ad.join('|'));
  r = bil('Biyoloji', 'Hücre ve dokunun yapısını açıkla.'); assert.ok(!r.ek.some((x) => /^Her bileşen/.test(x)), 'iki öğede ortak baş varsayımı yapılmaz');
  r = bil('Kimya', 'Atom yapısı; periyodik tablo ve bağ türlerini anlat.'); assert.ok(r.ad.some((x) => /bağ/i.test(x)) && !r.ek.some((x) => /^Atom yapısı$/.test(x)), 'adı yalnız konu listesi olan ";" bölünmez: ' + r.ad.join('|') + ' / ' + r.ek.join('|'));
  r = bil('Fizik', 'Isı transferini bir tabloyla göster; iletim, taşınım ve ışınımın örneklerini anlat.'); assert.deepEqual(r.ad.slice(0, 2), ['iletim', 'taşınım'], r.ad.join('|')); assert.ok(r.ek.includes('Isı transferini bir tabloyla göster'));
});

/* ---------- H. IM yerel işler: başlık yankısı (C1-N3) ve boş şablon koç notu (C1-N4) ---------- */
test('H1 imYanki: TITLE_ECHO satırı yerelde, atıf/sayı kaybetmeden çıkar; ≥1 madde kalır, en çok 2 satır; sayı/atıf taşıyan satır dokunulmaz', () => {
  const s = as('s1', 'Gelir Yönetimi Süreçleri', [ul('u1', ['Gelir yönetimi süreçleri', 'Fiyat, kapasiteye göre dinamik belirlenir [2]', 'Talep tahmini rezervasyon verisiyle yapılır [3]'])]); const K = kur({ slides: [s] });
  const p = K.imYanki(K.deck, { code: 'TITLE_ECHO', slideIndex: 0 }); assert.ok(p && p.tur === 'yanki'); assert.equal(p.yeni, 'Fiyat, kapasiteye göre dinamik belirlenir [2]\nTalep tahmini rezervasyon verisiyle yapılır [3]');
  const s2 = as('s1', 'Gelir Yönetimi Süreçleri', [ul('u1', ['Gelir yönetimi süreçleri [4]', 'Fiyat dinamik belirlenir [2]'])]); const K2 = kur({ slides: [s2] }); assert.equal(K2.imYanki(K2.deck, { code: 'TITLE_ECHO', slideIndex: 0 }), null, 'yalnız bu satırda geçen atıf [4] düşerdi: atıf kaybı yok');
  const s3 = as('s1', 'Enflasyon', [ul('u1', ['Enflasyon', 'Enflasyon %4 oldu'])]); const K3 = kur({ slides: [s3] }); const p3 = K3.imYanki(K3.deck, { code: 'TITLE_ECHO', slideIndex: 0 }); assert.equal(p3 && p3.yeni, 'Enflasyon %4 oldu', 'sayı taşıyan satır yankı sayılmaz');
  const s4 = as('s1', 'Enflasyon', [ul('u1', ['Enflasyon', 'Enflasyon!'])]); const K4 = kur({ slides: [s4] }); assert.equal(K4.imYanki(K4.deck, { code: 'TITLE_ECHO', slideIndex: 0 }), null, 'hepsi yankıysa madde silinip asetat boşaltılmaz');
});
test('H2 imKocNot: terim, kaynaklı iddia ya da sayı yoksa şablon koç notu önerilmez (bulgu açık kalır); biri varsa not önerilir', () => {
  const mk = (k, cum, sayi) => new Function('kcKoc', 'kcNotMetni', 'kcCumleler', 'onSayilar', 'curLang', KC + ';return imKocNot;')(() => k, () => 'NOT', () => cum, (c) => (sayi && /\d/.test(c) ? [1] : []), () => 'tr');
  const d = { slides: [{}], lang: 'tr' }, bos = { terim: [], kaynakli: [], soru: [], dil: 'tr' };
  assert.equal(mk(bos, ['Süreç adım adım ilerler'], 0)(d, 0), null, 'boş iskelet not önerilmez');
  assert.equal(mk(Object.assign({}, bos, { terim: ['NBD'] }), ['x'], 0)(d, 0), 'NOT');
  assert.equal(mk(Object.assign({}, bos, { kaynakli: [{ metin: 'a' }] }), ['x'], 0)(d, 0), 'NOT');
  assert.equal(mk(bos, ['Oran %5 arttı'], 1)(d, 0), 'NOT');
});

test('H3 targetsOf (T4-N1): kartlı/sütunlu düzende maddeler t öğesidir; kısaltma hedefi bulunur ("bulamadım" yok); ul varsa ul, tek kısa başlık/künye hedef değil', () => {
  const kod = cut(ink, '  var headOf = function', '  var numKey = function');
  const mk = (selId) => new Function('kunyeSahibi', 'selId', kod + ';return targetsOf;')(() => false, selId);
  const e = (id, type, text, o) => Object.assign({ id, type, text, x: 70, y: 200, w: 300, h: 100, size: 20 }, o || {});
  const uzun = (n) => 'Bu madde bakım, depolama, entegrasyon ve bağlantı sınırlılıklarını ayrıntılı biçimde anlatan uzun bir cümledir ' + n;
  const kart = { els: [e('h', 't', 'Teknik Sınırlılıklar', { bold: true, y: 40, h: 60 }), e('a', 't', uzun(1)), e('b', 't', uzun(2)), e('c', 't', uzun(3)), e('d', 't', uzun(4))] };
  assert.deepEqual(mk(null)(kart).map((x) => x.el.id), ['a', 'b', 'c', 'd'], 'kart maddeleri hedef');
  const ulS = { els: [e('h', 't', 'Başlık', { bold: true, y: 40 }), e('u', 'ul', uzun(1) + '\n' + uzun(2))] }; assert.deepEqual(mk(null)(ulS).map((x) => x.el.id), ['u']);
  const kisa = { els: [e('h', 't', 'Başlık', { bold: true, y: 40 }), e('k', 't', 'Kısa not', { y: 300, h: 30 })] }; assert.equal(mk(null)(kisa).length, 0, 'kısa tek metin hedef değil');
});

test('F5 T1-N2a kayıtlı doğal cümle ("5. asetata NBD formülünü ve sayısal yerine koymayı ekle."): terim değiştirme değil; hesap ekleme; formül + yerine konmuş satır, model yok', () => {
  const d = finans(), r = calis('5. asetata NBD formülünü ve sayısal yerine koymayı ekle.', d);
  assert.equal(r.A.is, 'hesap', 'eski davranış: "Hangi terimi hangisiyle değiştireyim?" (yanlış niyet)'); assert.equal(r.A.terim, undefined);
  assert.ok(r.K && !r.K.bos && r.K.yapi === 'ac', JSON.stringify(r.K)); const y = yeni(r.K); assert.match(y, /NBD = Σ NA_t \/ \(1 \+ i\)\^t/); assert.match(y, /8\.143|8\.14|8,14/);
});

/* ---------- F. KAYITLI gerçek işlemlerin yeniden oynatması (yalnız yerelde kayıt dizini varsa; özel belge içeriği repoya KOPYALANMAZ, sağlayıcı çağrısı YOK) ----------
   Eski davranış: model yanıtı kabul edildi/reddedildi + hak harcandı. Yeni davranış: aynı kayıtlı yanıt, güncel aday kalite kapısı ve gereksinim ayrıştırıcısından geçer.
   Bu "gerçek model başarısı" DEĞİLDİR: model yanıtı eski istemle üretilmiş kayıttır; yeni istemin gerçek model davranışı ölçülmedi. */
const KAYIT = process.env.ACADIA_KAYIT || path.join(process.env.HOME || '', 'Documents/acadex-bplus-96/tr/sunucu');
const kayit = (konu, ad) => { const f = path.join(KAYIT, konu, ad); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const kayitTest = (ad, konu, dosya, fn) => test(ad, () => { const o = kayit(konu, dosya); if (!o) { console.log('  ATLANDI (kayıt yok): ' + ad.split(' ')[0]); return; } fn(o); });
kayitTest('F1 T3-N1 kayıtlı aday (3 tanım maddesi → LMS/OBS tanımı ve kullanım amaçları düşmüş): yeni kapı adayı eskiden zayıf bulur (hak harcanmadan önce önizleme güvenliği)', 'T3', '029-asetat_uret.json', (o) => {
  const s = as('p1', o.istek.plan.baslik, [ul('u1', o.istek.mevcut)]), K = kur({ slides: [s] });
  const k = K.imYoKalite(s, { b: o.yanit.slide.maddeler, not: o.yanit.slide.not || '' }); assert.ok(k.includes('terim') || k.includes('icerik'), 'zayıf aday: ' + JSON.stringify(k));
});
kayitTest('F2 T4-N3 kayıtlı aday (4 madde → 3, bakım dolgusu): kapı içerik kaybı bulur', 'T4', '032-asetat_uret.json', (o) => {
  const s = as('p1', o.istek.plan.baslik, [ul('u1', o.istek.mevcut)]), K = kur({ slides: [s] });
  assert.ok(K.imYoKalite(s, { b: o.yanit.slide.maddeler, not: o.yanit.slide.not || '' }).length > 0);
});
kayitTest('F3 T3-N3 kayıtlı kullanıcı isteği: ayrıştırıcı "not aktarımı" bileşenini kaynak cümlesinden temiz çıkarır; "göster" ve "veri akışı" bileşen adı değildir; hiçbir istek düşmez', 'T3', '012-research.json', (o) => {
  const dz = (o.yanit.engine.sayi || {}).dusen || o.yanit.engine.dusen || []; const ifade = (dz.find((x) => x.ifade) || {}).ifade; assert.ok(ifade);
  const r = bil('Üniversite sistemleri', ifade); assert.ok(r.ad.some((x) => /^not aktarımı$/i.test(x)), r.ad.join('|')); assert.ok(!r.ad.some((x) => /göster|veri akışı/i.test(x)), r.ad.join('|'));
  assert.ok(r.ek.some((x) => /göster/.test(x)) && r.ek.some((x) => /veri akışı/.test(x)), 'istek düşmedi');
});
kayitTest('F4 T1-N3 kayıtlı eksik bölüm isteği: eski istek kullanıcı girdisi olmadan gitti → kanit_yok; yeni sözleşmede girdi ayrı blokta (D2/D3) ve "yalnız girdiden slayt" hâlâ reddedilir (D3)', 'T1', '026-asetat_uret.json', (o) => {
  assert.equal(o.yanit.neden, 'kanit_yok'); assert.ok(!('girdi' in o.istek), 'eski istemci girdi göndermiyordu');
});

summary();
}
