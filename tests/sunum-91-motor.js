/* ==========================================================================
   ACADEX — #91 SEMANTİK SUNUM MOTORU · AKILLI KALİTE DENETİMİ (tests/sunum-91-motor.js)

   NEDEN VAR (06.12.2026): canlı v90'da üç 12 asetatlık deste üretildi (Rönesans, Güneş, Medical Screening EN). 24 içerik
   asetatının 20'si kurguda "madde listesi" görünüyordu; Güneş'te "çalışma prensibi" süreç yerine liste, bir tablo yalnız
   "# | Ayrıntı" sütunluydu; Rönesans'ta bir başlıkta "(kaynak tarihsiz)" denetim etiketi basılıydı; Medical'da koşullu ölçüler
   ("PPV is 77% at 15% prevalence") 'karışık' okunup modelin doğru kararı bekçide reddediliyordu; kaynakça asetatı LONG_BULLETS alıyordu.
   Kökler ve düzeltmeler js/acadex-ink.js `#91 SEMANTİK PLANLAYICI` bloğunda ve ACADEX_91_RAPOR.md'de.

   Fixture metinleri canlı PPTX'lerden (tests/fixtures/sunum-91-*.json); sunucu yanıtı ve fotoğraf adayları TAKLİTTİR: bu testler
   istemci planlayıcısının, denetim kurallarının ve sunucu doğrulayıcısının davranışını kanıtlar; canlı model/arama kalitesini kanıtlamaz.
   A: semantik planlayıcı (saf dilim, TR/EN) · B: sayı eşdeğerliği ve gerçek çelişki · D: denetim etiketi yalıtımı, bulgu ayarı
   · E: sunucu sözleşmesi · C: gerçek Chrome + üretim hattı (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-91-motor.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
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

/* ---------- A: semantik planlayıcı (saf dilim) ---------- */
const spKur = (src) => new Function('arr', 'donustur', 'sayiCek', 'tabloGrafik', 'renderMmd', 'curLang',
  satir(src, '  var GUNDEM_RE = ') + '\n' + satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var gpOlcumSay = function', '  var gpSayi = function') +
  cut(src, '  var DUZENLER = [', '  var WF = ') + satir(src, '  var duzenOf = function') + '\n' +
  cut(src, '  var TZ_KART = ', '  var ISTEMCI_SURUM = ') + cut(src, '  var plTemiz = function', '  var fromLegacy = function') + cut(src, '  var TM_SUREC = ', '  var tmTamamla = function') +
  cut(src, '  /* ===================== #91 SEMANTİK PLANLAYICI', '  /* #91 son */') +
  ';return { spPlanla, spKarar, spGorunum, spDuzen, spDagilim, spNiyet, spNedenMetin, spSapma, spTabloZaman, spIkiTaraf, ritimKur, kararSabit };')(
  arr, () => null, () => [], () => null, () => Promise.resolve(''), () => 'tr');
const SP = spKur(ink);
const serit = (t, b, o) => Object.assign({ k: 'list', t, b: b.slice() }, o || {});
const kap = () => ({ k: 'cover', t: 'Kapak', b: [] });
const SUREC_TR = ['Fotovoltaik olay: Fotonlar yarı iletkende elektronları serbest bırakır.', 'Yük ayrışımı: PN eklemi elektronları tek yöne iter.', 'Akım toplama: Metal kontaklar doğru akımı toplar.', 'Inverter dönüşümü: Doğru akım alternatif akıma çevrilir.'].map((x, i) => 'Adım ' + (i + 1) + ': ' + x);
const SUREC_EN = ['Photon absorption: Photons free electrons in the semiconductor.', 'Charge separation: The PN junction pushes electrons one way.', 'Current collection: Metal contacts collect the direct current.', 'Inverter conversion: Direct current becomes alternating current.'].map((x, i) => 'Step ' + (i + 1) + ': ' + x);

test('A1 süreç TR = EN: işleyiş başlığı + sıralı "Aşama: ne olur" maddeleri süreç akışı olur; kurgu şeridi "süreç akışı" der, gerekçe kayıtlı', () => {
  [['Fotovoltaik Pillerin Çalışma Prensibi', SUREC_TR], ['How a Photovoltaic Cell Works', SUREC_EN], ['Working Principle of Photovoltaic Cells', SUREC_EN], ['Güneş Pilinin İşleyiş Mekanizması', SUREC_TR]].forEach(([t, b]) => {
    const S = [kap(), serit(t, b, { tz: 'list' })], y = SP.spPlanla(S, /[A-Z][a-z]+ (a|of) /.test(t));
    assert.equal(y.length, 1, t); assert.equal(y[0].tur, 'surec'); assert.equal(S[1].k, 'list'); assert.equal(S[1].vz, 12, 'süreç okları çeşidi');
    assert.deepEqual(S[1].b, b, 'madde metni değişmez (adım uydurulmaz, silinmez)');
    assert.equal(SP.spDuzen(S[1]).l, 'süreç akışı'); assert.equal(SP.spGorunum(S[1]).aile, 'semantik');
    assert.equal(S[1].sp.neden, 'sirali_asamalar'); assert.equal(S[1].plan.neden, 'semantik'); assert.ok(SP.spNedenMetin(S[1]).length > 10);
    assert.equal(SP.kararSabit(S[1]), true, 'tek karar: ritim/smartKind yeniden belirlemez');
  });
});
test('A2 başlık tek başına tür zorlamaz; içerik tek başına da zorlamaz (gerekçeli liste)', () => {
  const duz = ['Güneş enerjisi son yıllarda hızla yaygınlaştı ve maliyetler düştü.', 'Devlet teşvikleri yatırımcı ilgisini artırdı.', 'Şebeke entegrasyonu hâlâ en büyük teknik sorun olarak görülüyor.'];
  let S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', duz)]; assert.equal(SP.spPlanla(S, false).filter((y) => y.tur === 'surec').length, 0, 'aşama yapısı yok → süreç değil'); assert.equal(S[1].vz, undefined);
  S = [kap(), serit('Güneş Enerjisinin Önemi ve Kapsamı', SUREC_TR, { tz: 'cards' })]; SP.spPlanla(S, false); assert.notEqual(S[1].vz, 12, 'işleyiş niyeti yok → süreç değil'); assert.equal(S[1].k, 'list');
  S = [kap(), serit('How Screening Programs Are Evaluated', ['Coverage matters more than any single test.', 'Benefits must outweigh harms.', 'Programs need audit and feedback.'])];
  assert.equal(SP.spPlanla(S, true).filter((y) => y.tur === 'surec').length, 0, 'EN: sıra yapısı yok');
  /* 6'dan çok aşama ya da çok uzun aşama akışa sığmaz: dönüşmez */
  S = [kap(), serit('Üretim Süreci', SUREC_TR.concat(SUREC_TR.slice(0, 3)))]; assert.equal(SP.spPlanla(S, false).filter((y) => y.tur === 'surec').length, 0);
});
test('A3 dönem tablosu → zaman çizelgesi (TR = EN): bütün hücreler olayda kalır, tablo verisi saklanır; kronoloji niyeti yoksa ya da ilk sütun dönem değilse tablo kalır', () => {
  const tb = (h, r) => ({ headers: h, rows: r });
  const TR = tb(['Dönem', 'Ana Odak', 'Öncü İsimler'], [['Proto-Rönesans', 'Doğal gerçekçilik', 'Giotto'], ['Erken Rönesans', 'Doğrusal perspektif', 'Masaccio, Brunelleschi'], ['Yüksek Rönesans', 'Klasik denge', 'Leonardo, Michelangelo'], ['Mannerizm', 'Uzatılmış oranlar', 'Pontormo']]);
  const EN = tb(['Period', 'Main Focus', 'Leading Names'], [['Proto-Renaissance', 'Natural realism', 'Giotto'], ['Early Renaissance', 'Linear perspective', 'Masaccio, Brunelleschi'], ['High Renaissance', 'Classical balance', 'Leonardo, Michelangelo'], ['Mannerism', 'Elongated proportions', 'Pontormo']]);
  [['Rönesans Döneminde Sanatsal Gelişim Çizgisi', TR, false], ['Historical Development of Renaissance Art', EN, true], ['Timeline of Renaissance Art', EN, true]].forEach(([t, d, en]) => {
    const S = [kap(), { k: 'table', t, b: ['Dönemler ve özellikleri tablosu [2]'], data: kopya(d) }], y = SP.spPlanla(S, en);
    assert.equal(y.length, 1, t); assert.equal(S[1].k, 'time'); assert.equal(S[1].b.length, 4);
    assert.match(S[1].b[1], new RegExp('^' + d.rows[1][0] + ': ' + d.rows[1][1] + ' · ' + d.rows[1][2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); assert.match(S[1].b[3], /\[2\]$/, 'atıf korunur');
    assert.deepEqual(S[1].dataAsil, d, 'tablo verisi geri dönüş için saklanır'); assert.equal(S[1].sp.neden, 'donem_tablosu'); assert.equal(SP.spDuzen(S[1]).l, 'zaman çizelgesi');
  });
  let S = [kap(), { k: 'table', t: 'Yöntemlerin Karşılaştırması', b: [], data: kopya(TR) }]; assert.equal(SP.spPlanla(S, false).length, 0, 'kronoloji niyeti yok'); assert.equal(S[1].k, 'table');
  S = [kap(), { k: 'table', t: 'Tarihsel Gelişim', b: [], data: tb(['Ölçüt', 'A', 'B'], [['Hız', 'Yüksek', 'Düşük'], ['Maliyet', 'Düşük', 'Yüksek'], ['Risk', 'Orta', 'Orta']]) }];
  assert.equal(SP.spPlanla(S, false).length, 0, 'ilk sütun dönem değil'); assert.equal(S[1].k, 'table');
  S = [kap(), { k: 'table', t: 'Tarihsel Gelişim', b: [], data: tb(['Dönem', 'Odak'], [1, 2, 3, 4, 5, 6, 7].map((i) => ['Dönem ' + i, 'odak ' + i])) }]; assert.equal(SP.spPlanla(S, false).length, 0, '7 satır çizelgeye sığmaz');
});
test('A4 KPI: "değer — etiket" maddeleri gösterge olur, aralık ve birim bölünmez; uyarılı madde ve sunucunun gerekçeli kararı dönüşmez', () => {
  const b = ['%15–22 — Ticari panel verimi', '5–10 Yıl — Geri ödeme süresi', '%19,5 — Ortalama verim [3]'];
  let S = [kap(), serit('Maliyet ve Verimlilik Göstergeleri', b)]; assert.equal(SP.spPlanla(S, false).length, 1); assert.equal(S[1].k, 'stat');
  assert.deepEqual(S[1].data.stats.map((x) => x.value), ['%15–22', '5–10 Yıl', '%19,5'], 'aralık tek değer, birim yerinde'); assert.match(S[1].b[2], /\[3\]$/);
  S = [kap(), serit('Positive Predictive Value', ['77% — PPV at 15% prevalence', '26% — PPV in prostate biopsy'], { warnI: [0] })]; assert.equal(SP.spPlanla(S, true).length, 0, 'uyarılı sayı gösterge kartına çıkmaz'); assert.equal(S[1].k, 'list');
  S = [kap(), serit('Positive Predictive Value', ['77% — PPV at 15% prevalence', '26% — PPV in prostate biopsy'], { plan: { id: 'p4', tur: 'list', neden: 'dogrulanmis_sayi_yok' } })];
  assert.equal(SP.spPlanla(S, true).length, 0, 'sunucunun gerekçeli kararı korunur'); assert.match(SP.spNedenMetin(S[1]), /doğrulanamadı/);
});
test('A5 iki kolon yalnız iki GERÇEK taraf varsa; her iki tarafı anan madde varsa liste kalır', () => {
  const b = ['Güneş panelleri gündüz üretir ve çatıya kurulabilir.', 'Güneş yatırımının geri dönüşü kısadır.', 'Rüzgâr türbinleri gece de üretim yapar.', 'Rüzgâr santralleri geniş arazi ister.'];
  let S = [kap(), serit('Güneş ve Rüzgâr Enerjisinin Karşılaştırması', b)]; SP.spPlanla(S, false);
  assert.equal(S[1].k, 'two'); assert.equal(S[1].split, 2); assert.equal(S[1].heads.length, 2); assert.deepEqual(S[1].b.slice().sort(), b.slice().sort(), 'madde kaybı yok');
  S = [kap(), serit('Güneş ve Rüzgâr Enerjisinin Karşılaştırması', b.slice(0, 3).concat(['Güneş ile rüzgâr birlikte kullanıldığında arz dengelenir.']))]; SP.spPlanla(S, false); assert.equal(S[1].k, 'list', 'iki tarafı birden anan madde');
  S = [kap(), serit('Solar and Wind Power Compared', ['Solar panels produce by day.', 'Solar payback is short.', 'Wind turbines also produce at night.', 'Wind farms need wide land.'])]; SP.spPlanla(S, true); assert.equal(S[1].k, 'two', 'EN aynı kural');
});
test('A6 kullanıcının seçimi, gündem, kurgusal veri ve ikinci geçiş: plan ezilmez, yinelenmez', () => {
  let S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', SUREC_TR, { vz: 1 })]; assert.equal(SP.spPlanla(S, false).length, 0); assert.equal(S[1].vz, 1, 'elle seçilen çeşit');
  S = [kap(), serit('Gündem', ['Giriş', 'Çalışma prensibi', 'Sonuç'])]; assert.equal(SP.spPlanla(S, false).length, 0); assert.equal(SP.spGorunum(S[1]).aile, 'yapi');
  S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', SUREC_TR, { kurgu: 1 })]; assert.equal(SP.spPlanla(S, false).length, 0, 'kurgusal veri asetatı dönüşmez');
  S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', SUREC_TR)]; assert.equal(SP.spPlanla(S, false).length, 1); const j = JSON.stringify(S); assert.equal(SP.spPlanla(S, false).length, 0, 'ikinci geçiş'); assert.equal(JSON.stringify(S), j);
  /* kurulamayan aday (grafik verisi çıkmıyor: bu dilimde donustur null döner) özgün hâline döner, neden işaretlenir */
  S = [kap(), serit('Bölgelere Göre Kurulu Güç', ['Marmara: 1200 MW', 'Ege: 1500 MW', 'Akdeniz: 2100 MW'], { tz: 'list' })]; const o = kopya(S[1]); SP.spPlanla(S, false);
  if (S[1].k !== 'chart') { delete S[1].spRed; assert.deepEqual(S[1], o, 'içerik aynen geri'); }
});
test('R1 plan: kavramlar, karışık ölçüm kapsamı ve ters adım sırası süreç/grafik olmaz', () => {
  const S = [
    serit('Tarama Mekanizması', ['Duyarlılık: Hastalığı yakalama oranı.', 'Özgüllük: Sağlıklı kişileri ayırma oranı.', 'PPV: Pozitif sonucun anlamı.'], { tz: 'process' }),
    serit('Tarama Göstergeleri', ['Yetişkin PPV: 77% at 15% prevalence', 'Çocuk duyarlılığı: 91% with symptoms', 'Biyopsi özgüllüğü: 85% in hospital', 'Toplum PPV: 35% without symptoms', 'Klinik PPV: 51%'], { tz: 'list' }),
    serit('Panel Üretim Süreci', [SUREC_TR[1], SUREC_TR[0], SUREC_TR[2]])
  ];
  const original = S.map((x) => x.b.slice());
  SP.spPlanla(S, false); SP.ritimKur(S, false);
  S.forEach((x, i) => {
    assert.notEqual(x.k, 'chart'); assert.notEqual(x.k, 'diagram'); assert.notEqual(x.vz, 12);
    if (x.k === 'table') assert.deepEqual(x.data.rows.map((r) => r.join(': ')), original[i]);
    else assert.deepEqual(x.b, original[i]);
  });
});

test('R1 dönüşüm: iki kolona taşınan satır, atfı ve kendi pasajıyla birlikte taşınır', () => {
  const b = ['Solar reached 20 MW in 2024 [1]', 'Wind reached 35 MW in 2025 [2]', 'Solar uses roof space [1]', 'Wind needs open land [2]'];
  const v = serit('Solar and Wind Compared', b, { src: [1, 2], pv: [['solar1'], ['wind1'], ['solar2'], ['wind2']] });
  SP.spPlanla([v], true);
  assert.equal(v.k, 'two'); assert.deepEqual(v.b, [b[0], b[2], b[1], b[3]]);
  assert.deepEqual(v.pv, [['solar1'], ['solar2'], ['wind1'], ['wind2']]); assert.deepEqual(v.src, [1, 2]);
});
test('A7 kurgu şeridi gerçek planı gösterir; kart/ikon çeşidi semantik çeşitlilik SAYILMAZ; kapak, gündem, kaynakça, kapanış istatistiğe girmez', () => {
  const S = [kap(), serit('Gündem', ['a', 'b', 'c']), serit('A', ['x: y', 'z: w', 'q: r'], { tz: 'cards' }), serit('B', ['x', 'y'], { tz: 'icons' }), serit('C', ['x', 'y'], { tz: 'bento' }), serit('D', ['x', 'y'], { tz: 'list', img: { entity: 'Mona Lisa' } }),
    serit('E', ['x', 'y'], { tz: 'list' }), serit('F', SUREC_TR, { vz: 12 }), { k: 'time', t: 'G', b: ['1400: a', '1500: b'] }, { k: 'stat', t: 'H', b: [] }, { k: 'two', t: 'I', b: [] }, { k: 'refs', t: 'Kaynakça', b: [] }, { k: 'end', t: 'Son', b: [] }];
  assert.deepEqual(S.map((s) => SP.spDuzen(s).l), ['kapak', 'madde listesi', 'kartlar', 'ikon kartları', 'bento kartlar', 'fotoğraf + açıklama', 'madde listesi', 'süreç akışı', 'zaman çizelgesi', '3 sayı', 'iki kolon', 'kaynakça', 'kapanış']);
  const D = SP.spDagilim(S); assert.equal(D.icerik, 9, 'kapak/gündem/kaynakça/kapanış sayılmaz'); assert.equal(D.kart, 3); assert.equal(D.gorsel, 1); assert.equal(D.liste, 1); assert.equal(D.semantik, 4);
  assert.deepEqual(D.tur, { kart: 3, gorsel: 1, liste: 1, surec: 1, time: 1, stat: 1, two: 1 });
});
test('A8 kurgu ↔ çıktı sapması nedeniyle okunur (tür, çeşit, fotoğraf); sapma yoksa boş', () => {
  const d = { slides: [{ plan: { tur: 'stat', basilan: 'list', neden: 'dogrulanmis_sayi_yok' } }, { plan: { tur: 'list', planli: 12, cesit: 0, cesitNeden: 'cesit_kosulu' } }, { gorsel: { entity: 'Mona Lisa', durum: 'miss:sigmaz' } }, { gorsel: { entity: 'David', durum: 'hit' } }, { plan: { tur: 'list' } }] };
  assert.deepEqual(SP.spSapma(d).map((x) => x.i + ':' + x.ne + ':' + x.neden), ['0:tur:dogrulanmis_sayi_yok', '1:cesit:cesit_kosulu', '2:gorsel:sigmaz']);
  assert.match(ink, /sl\.plan = Object\.assign\(\{\}, sl\.plan \|\| \{\}, \{ planli: spG\.v, cesit: sl\.v \|\| 0, cesitNeden:/, 'basım çeşit sapmasını nedeniyle yazar');
});
test('A9 bağlantı: planlayıcı kurgu gösterilmeden önce ve ritimKur\'dan önce çalışır; şerit spDuzen ile çizilir; elle seçim planı siler; DZ gövdesi çağrılmaz', () => {
  const ss = cut(ink, '  var showStrips = function (p) {', '  var stripHTML = function');
  assert.ok(ss.indexOf("spPlanla(strips, curLang() === 'en')") > 0 && ss.indexOf("spPlanla(strips, curLang() === 'en')") < ss.indexOf("rz = ritimKur(strips, curLang() === 'en')"));
  const sh = cut(ink, '  var stripHTML = function', '  var kSec = function'); assert.match(sh, /var d = spDuzen\(s\), nd = spNedenMetin\(s\)/); assert.match(sh, /data-st-aile=/);
  assert.match(ink, /if \(s\.sp\) \{ s\.spElle = s\.sp\.tur; delete s\.sp; \}/);
  assert.ok(!/DZ\./.test(cut(ink, '  /* ===================== #91 SEMANTİK PLANLAYICI', '  /* #91 son */')), 'planlayıcı kilitli düzen zekâsına dokunmaz');
});
test('A10 mutasyon: niyet kümesi başlığa dar bakarsa (v90) "çalışma prensibi" süreç olmaz; içerik doğrulaması kalkarsa başlık tek başına zorlar', () => {
  const M1 = spKur(degis(ink, "if (SP_SUREC.test(t) || TM_SUREC.test(t)) o.surec += 2;", "if (TM_SUREC.test(t)) o.surec += 2;"));
  let S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', SUREC_TR, { tz: 'list' })]; assert.equal(M1.spPlanla(S, false).filter((y) => y.tur === 'surec').length, 0);
  const M2 = spKur(degis(ink, "tmSirali(ciplak)) {", "true) {"));
  S = [kap(), serit('Fotovoltaik Pillerin Çalışma Prensibi', ['Güneş enerjisi yaygınlaştı.', 'Teşvikler arttı.', 'Şebeke sorunu sürüyor.'])]; assert.equal(M2.spPlanla(S, false).filter((y) => y.tur === 'surec').length, 1, 'mutasyon yakalanır');
});

/* ---------- §4: sahte tablo ---------- */
test('A11 sahte tablo kurulmaz: sıra no + cümle ("# | Ayrıntı") yok; sunucu doğrulayıcısı da aynı tabloyu maddeye çevirir, neden kayıtlı', () => {
  assert.ok(!ink.includes("headers: ['#', EN ? 'Detail' : 'Ayrıntı']"), 'istemci yedeği kalktı');
  const blk = SRV.match(/const SAHTE_BAS = [^\n]+\nconst sahteTablo = [\s\S]*?\n  return [^\n]+\n/); assert.ok(blk, 'sahteTablo');
  const ts = require('typescript'), js = ts.transpileModule(blk[0] + 'export { sahteTablo };', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const m = { exports: {} }; new Function('module', 'exports', js)(m, m.exports); const f = m.exports.sahteTablo;
  assert.equal(f({ headers: ['#', 'Ayrıntı'], rows: [['1', 'Güneş temizdir'], ['2', 'Maliyet düşüyor'], ['3', 'Depolama gelişiyor']] }), true);
  assert.equal(f({ headers: ['No', 'Detail'], rows: [['1.', 'a'], ['2.', 'b']] }), true);
  assert.equal(f({ headers: ['Ölçüt', 'Değer'], rows: [['Verim', '%22'], ['Ömür', '25 yıl']] }), false, 'gerçek iki sütun');
  assert.equal(f({ headers: ['Yıl', 'Kurulu güç'], rows: [['2021', '7 GW'], ['2022', '9 GW']] }), false, 'yıl sütunu sıra numarası değil');
  assert.equal(f({ headers: ['#', 'A', 'B'], rows: [['1', 'x', 'y'], ['2', 'z', 'w']] }), false, 'üç sütunlu tablo');
  assert.match(SRV, /nedenOzel = "tablo_sahte"/); assert.match(SRV, /neden: nedenOzel \|\| DONUSUM\[kind\]/);
});

/* ---------- B: sayı eşdeğerliği ve gerçek çelişki ---------- */
const BVM = satir(ink, '  var bvM = function');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') + satir(ink, '  var bvK = function') + '\n' + BVM + '\n' + cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const idKur = (IBx) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB + IBx + ';return { sayiCoz, idKarar, idBekci, kyHash, onSayilarYok: 1 };')(
  (x) => (Array.isArray(x) ? x : []), (x) => String(x == null ? '' : x).trim(), titleOf, { mark: 1 }, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t), {});
const ID = idKur(IB);
const sec = (F, ps) => ({ parcalar: ps.map((m, i) => { const sid = 'w' + F.kyHash('kaynak' + i); return { sid, pid: 'p' + F.kyHash(sid + '|' + m), metin: m, tur: 'web' }; }), tam: true });
const karar = (F, m, p) => { const r = F.idKarar(m, sec(F, [p])); return (r.durum || '-') + ' ' + r.kod; };
const bekci = (F, m, p, k) => { const S = sec(F, [p]); return F.idBekci(m, S, { karar: k || 'supported', kanit: [{ sid: S.parcalar[0].sid, pid: S.parcalar[0].pid, iliski: k === 'contradicted' ? 'conflicts' : 'supports' }] }).durum; };

test('B1 eşdeğer yazımlar doğrulanır (TR/EN ondalık-binlik, yüzde işareti/sözcüğü, aralık): yanlış "desteklenmiyor" yok', () => {
  [['Panel efficiency is 15–22%.', 'Commercial panel efficiency ranges from 15 to 22 percent.'], ['Panel efficiency is 15% to 22%.', 'Commercial panel efficiency ranges from 15 to 22 percent.'],
    ['Panel efficiency is between 15 and 22 percent.', 'Commercial panel efficiency ranges from 15% to 22%.'], ['Panel verimi %15–22 arasındadır.', 'Ticari panel verimi yüzde 15 ile 22 arasında değişir.'],
    ['Average efficiency is 19.5 percent.', 'Average efficiency reached 19.5%.'], ['Ortalama verim %19,5 düzeyindedir.', 'Ortalama verim yüzde 19.5 oldu.'],
    ['Kurulu güç 20 398 MW oldu.', 'Kurulu güç 20.398 MW seviyesine ulaştı.'], ['Installed capacity reached 20,398 MW.', 'Installed capacity reached 20 398 MW in 2024.'],
    ['Population is 85.3 million people.', 'Population reached 85,300,000 people.'], ['Payback period is 5–10 years.', 'Payback periods typically range from 5 to 10 years.'],
    ['Costs fell by more than 70%.', 'Costs fell by over 70 percent in the last decade.']].forEach(([m, p]) => assert.equal(karar(ID, m, p), 'supported eslesti', m + ' ⇐ ' + p));
});
test('B2 çok ölçülü iddia (koşullu ölçü): değerler aynı cümlenin ayrı yan cümlelerindeyse cümlenin bütünü sınanır; v90\'da "karışık" + bekçi reddi', () => {
  const C = [['PPV is 77% at 15% prevalence.', 'At a prevalence of 15 percent, the positive predictive value (PPV) is 77 percent.'], ['77% — Positive Predictive Value at 15% Prevalence', 'With a prevalence of 15%, the positive predictive value was 77%.']];
  C.forEach(([m, p]) => { assert.equal(karar(ID, m, p), 'supported eslesti', m); assert.equal(bekci(ID, m, p), 'supported', 'modelin doğru kararı bekçiden geçer'); });
  /* mutasyon = v90: cümle düzeyi yok → karışık, bekçi reddeder */
  const M = idKur(degis(IB, "if (olc.length >= 2 && cl.t !== cl.c && idCokOlcu(kc, olc, cl.c, K)) cl = { t: cl.c, c: cl.c };", ''));
  C.forEach(([m, p]) => { assert.equal(karar(M, m, p), '- karisik', 'v90: ' + m); assert.equal(bekci(M, m, p), 'unverified'); });
});
test('B3 gerçek hata KABUL EDİLMEZ: farklı değer, yer değiştirmiş değerler, MW ↔ MWh, mg ↔ mcg, farklı mali yıl, % ↔ puan', () => {
  assert.notEqual(karar(ID, 'PPV is 77% at 15% prevalence.', 'At a prevalence of 15%, the positive predictive value (PPV) is 70%.').split(' ')[0], 'supported');
  assert.notEqual(karar(ID, 'Türkiye 83 milyon ve Almanya 85 milyon nüfusa sahiptir.', 'Türkiye 85 milyon, Almanya 83 milyon nüfusa sahiptir.').split(' ')[0], 'supported', 'yer değiştirmiş değerler cümle düzeyine çıkmaz');
  assert.notEqual(karar(ID, 'Kurulu güç 20 398 MW oldu.', 'Kurulu güç üretimi 20 398 MWh olarak gerçekleşti.').split(' ')[0], 'supported', 'güç ↔ enerji');
  assert.equal(karar(ID, 'The dose is 5 mg daily.', 'The recommended dose is 5 mcg daily.'), 'contradicted farkli', 'doz birimi (v90: supported)');
  assert.equal(bekci(ID, 'The dose is 5 mg daily.', 'The recommended dose is 5 mcg daily.'), 'unverified', 'model "destekli" dese de bekçi geçirmez');
  assert.equal(karar(ID, 'The dose is 5 mg daily.', 'The recommended dose is 5 mg daily.'), 'supported eslesti'); assert.equal(karar(ID, 'Doz günde 0,5 mg olarak verilir.', 'Doz günde 500 mcg olarak verilir.'), 'supported eslesti', 'aynı boyutta güvenli çevrim');
  assert.equal(karar(ID, 'Population is 85.3 million people.', 'Population reached 58.3 million people.'), 'contradicted farkli');
  assert.equal(bekci(ID, 'Revenue grew to $1.2 billion in FY2024.', 'In fiscal year 2023 revenue was $1.2 billion.'), 'unverified', 'mali yıl dönemdir (v90: supported)');
  assert.equal(bekci(ID, 'Revenue grew to $1.2 billion in FY2024.', 'In fiscal year 2024 revenue was USD 1.2 billion.'), 'supported');
  assert.notEqual(karar(ID, 'The share is 12.5%.', 'The share is 12.5 percentage points.').split(' ')[0], 'supported', '% ≠ puan');
  /* mutasyon = v90: doz birimi tablosu yokken 5 mg = 5 mcg */
  const M = idKur(degis(IB, "[/^(mg|miligram[a-z]*|milligrams?)(?![a-z0-9])/, 'kutle', 1e-6], [/^(mcg|[µμ]g|ug|mikrogram[a-z]*|micrograms?)(?![a-z0-9])/, 'kutle', 1e-9], ", ''));
  assert.equal(karar(M, 'The dose is 5 mg daily.', 'The recommended dose is 5 mcg daily.'), 'supported eslesti', 'mutasyon: v90 yanlış kabulü');
});
test('R1 kanıt: aynı değerler farklı grup, ters ölçüt veya farklı çalışmada destek sayılmaz', () => {
  const m = 'PPV is 77% at 15% prevalence.';
  const pairs = [
    ['PPV is 77% at 15% prevalence in adults.', 'At a prevalence of 15% in children, the PPV is 77%.'],
    ['In cohort A the PPV was 77%, and in cohort B the PPV was 15%.', 'In cohort B the PPV was 77%, and in cohort A the PPV was 15%.'],
    [m, 'At a prevalence of 77%, the PPV is 15%.'],
    [m, 'Study A reports PPV at 77%. Study B reports prevalence at 15%.'],
    ['PPV is 77% in study A at 15% prevalence.', 'PPV is 77% in study B at 15% prevalence.'],
    ['Revenue was $1.2 billion in FY2024.', 'Revenue was $1.2 billion in fiscal year 2023.']
  ];
  for (const [c, p] of pairs) {
    assert.doesNotMatch(karar(ID, c, p), /^supported /, c + ' ⇐ ' + p);
    assert.notEqual(bekci(ID, c, p), 'supported', c + ' ⇐ ' + p);
  }
  assert.equal(karar(ID, 'The dose is 5 mg daily.', 'The dose is 5000 mcg daily.'), 'supported eslesti');
  assert.equal(bekci(ID, 'The dose is 5 mg daily.', 'The dose is 5000 mcg daily.'), 'supported');
  const exact = 'The PPV is 77% in adults at a prevalence of 15%.';
  assert.equal(karar(ID, exact, exact), 'supported eslesti', 'aynı bağlam ve ölçü bağı korunur');
});
test('B4 sayı tanımı ortak (onSayilar ↔ sayiDiz): kimlik rakamı sayı değil, boşluklu binlik tek sayı; yazım çeşidi kayıp sayılmaz, gerçek sayı kaybı sayılır', () => {
  const SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');
  const P = new Function(SK + satir(ink, '  var ON_ATIF = ') + '\n' + satir(ink, '  var onSayilar = function') + '\nreturn { onSayilar, sayiDiz };')();
  assert.deepEqual(P.onSayilar('COVID-19 döneminde 20 398 vaka [3] görüldü, CO2 %12,5 arttı.'), ['20 398', '12,5'], 'COVID-19, atıf [3], CO2 sayı değil');
  assert.deepEqual(P.onSayilar('5G abonelikleri 2024’te 1.250 oldu.'), ['2024', '1.250']);
  assert.match(satir(ink, '  var onSayilar = function'), /typeof sayiDiz === 'function' \? sayiDiz\(t\)/);
  assert.match(cut(ink, '  var onKayip = function', '  var onKayGecerli = '), /hamS\(a\)\.some\(function \(n\) \{ return hb\.indexOf\(n\) < 0; \}\) && \(typeof onSayiYeni !== 'function'/, 'kayıp: ham yazım VE değer birlikte yoksa');
});

/* ---------- D: denetim etiketi yalıtımı · bulgu ayarı ---------- */
const DS = new Function('arr', cut(ink, '  var ON_EK = ', '  var ON_OLUMSUZ = ') + cut(ink, '  var DENETIM_EK = ', '  var elInner = function') + ';return { denetimSil, ON_EK };')(arr);
test('D1 denetim etiketleri izleyici çıktısından süzülür (TR/EN); gerçek bilimsel belirsizlik kalır; atıf ve noktalama bozulmaz', () => {
  const E = DS.ON_EK;
  ['tarihsiz', 'eski', 'cesit'].forEach((k) => [0, 1].forEach((L) => {
    assert.equal(DS.denetimSil('Verim %22 düzeyindedir ' + E[k][L] + ' [3].'), 'Verim %22 düzeyindedir [3].', k + L);
    assert.equal(DS.denetimSil('Erken Rönesans ve Perspektif ' + E[k][L]), 'Erken Rönesans ve Perspektif', 'başlık'); }));
  ['tarafsiz', 'tanim', 'celiski', 'yer'].forEach((k) => [0, 1].forEach((L) => { const t = 'Değer 5 ' + E[k][L] + '.'; assert.equal(DS.denetimSil(t), t, 'bilimsel belirsizlik kalır: ' + k); }));
  assert.equal(DS.denetimSil('Maliyet (2023) düştü.'), 'Maliyet (2023) düştü.'); assert.equal(DS.denetimSil('a\nVerim %22 ' + E.temkin[0] + ' [3].\nc'), 'a\nVerim %22 (mevcut kanıt bu iddiayı doğrulamaya yetmiyor) [3].\nc');
  assert.equal(DS.denetimSil('PPV is 77% ' + E.kismen[1] + ' [2].'), 'PPV is 77% (the evidence supports only part of this claim) [2].');
});
test('D2 süzgeç bütün izleyici çıktılarında: sunum kipi/küçük resim/PDF/paylaşım (elInner !edit) ve PPTX (addText); düzenleme görünümü ham metni çizer', () => {
  const el = cut(ink, '  var elInner = function (e, edit) {', '  var elHTML = function');
  assert.match(el, /return X\(edit \? e\.text : denetimSil\(e\.text\)\)/); assert.match(el, /X\(edit \? l : denetimSil\(l\)\)/);
  const px = cut(ink, '  var exportPptx = async function (btn) {', '  var pptxBtn = ');
  assert.match(px, /sl\.addText\(denetimSil\(e\.text\), Object\.assign\(yaziKut\(e, box\)/); assert.match(px, /\.filter\(function \(x\) \{ return x\.trim\(\); \}\)\.map\(denetimSil\)/);
  assert.match(ink, /printBox\.innerHTML = deck\.slides\.map\(slideHTML\)\.join\(''\)/, 'PDF basımı slideHTML (edit=false) yolundan');
});
test('D3 kaynakça üst verisi (tarihsiz/eski/çeşitlilik) toplu-otomatik onarıma girmez; bilgi notudur; kaynakça asetatı LONG_BULLETS almaz', () => {
  const y = satir(ink, '  var IM_MODEL_YOK = '); ['SOURCE_UNDATED: 1', 'SOURCE_STALE: 1', 'SOURCE_LOW_INDEPENDENCE: 1', 'UNSUPPORTED_NUMERIC_CLAIM: 1', 'GEO_MISMATCH: 1'].forEach((k) => assert.ok(y.includes(k), k));
  ['SOURCE_UNDATED', 'SOURCE_STALE', 'SOURCE_LOW_INDEPENDENCE'].forEach((k) => assert.match(ink, new RegExp('    ' + k + ": \\['info', ")));
  assert.ok(ink.includes("s.lay !== 'refs' && !(typeof kaynakSatir === 'function' && kaynakSatir(e.text)) && e.text.split('\\n').some(function (l) { return l.split(/\\s+/).length > 18; })) out.bulgu.push({ code: 'LONG_BULLETS'"), 'kaynakça künyesi uzun madde değil');
  /* kritik kurallar yerinde: yayın kapısı P0/P1 kümeleri ve içerik hatası sınıfı değişmedi */
  const qk = cut(ink, '  var QA_KRITIK = ', '  var QA_PRI = '); ['SYNTHETIC_CITED', 'PERIOD_CHANGED', 'UNIT_CHANGED', 'SERIES_VALUE_CHANGED', 'NOTES_FACT_CONFLICT', 'CITATION_REF_MISSING'].forEach((k) => assert.ok(qk.includes(k + ': 1'), 'QA_KRITIK ' + k));
  const p1 = cut(ink, '  var YK_P1 = ', '  var ykSinif = '); ['CITATION_MISMATCH', 'UNSUPPORTED_NUMERIC_CLAIM', 'CALCULATION_MISMATCH'].forEach((k) => assert.ok(p1.includes(k), 'YK_P1 ' + k));
});
test('D4 özet: "N önemli sorun" bilgi notunu saymaz; çözüldü / onay bekliyor / veri yok / çözülemedi ayrı; EN karşılığı var', () => {
  const imOzet = new Function('arr', cut(ink, '  var imOzet = function (P, r) {', '  var IM_IS_TR = ') + ';return imOzet;')(arr);
  const x = (c, s) => ({ code: c, severity: s }), P = { top: 9, oto: [{ x: x('A', 'warning') }, { x: x('B', 'warning'), onay: 1 }], model: [{ x: x('C', 'warning'), red: 'kanit' }], elle: [x('D', 'warning'), x('E', 'info'), x('F', 'info'), x('G', 'info'), x('H', 'info'), x('I', 'info')] };
  const h = imOzet(P, null), n = (k) => +new RegExp('data-' + k + '="(\\d+)"').exec(h)[1];
  assert.equal(n('top'), 9); assert.equal(n('bilgi'), 5); assert.equal(n('onemli'), 4, 'bilgi notu "sorun" değil'); assert.equal(n('coz'), 1); assert.equal(n('onay'), 1); assert.equal(n('veri'), 1); assert.equal(n('kal'), 1);
  assert.match(h, /<span>4 önemli sorun<\/span>/); assert.match(h, /1 çözülemedi \(elle düzeltilmeli\)/); assert.match(h, /5 bilgi notu \(isteğe bağlı\)/);
  assert.ok(ink.includes("'{#} önemli sorun': '{#} important issues'") && ink.includes("'{#} çözülemedi (elle düzeltilmeli)':"));
});

/* ---------- E: sunucu sözleşmesi ---------- */
test('E1 semantik düzen sözleşmesi yalnız Gemini bloğunda (Groq istemi token-nötr); sürüm istemci = sunucu = önbellek; görsel jeton dökümü yalnız varsa günlüğe', () => {
  const a = SRV.indexOf('const YZ_DOGRULUK = `'), b = SRV.indexOf('`;', a + 25), i = SRV.indexOf('SEMANTIC LAYOUT CONTRACT');
  assert.ok(a > 0 && i > a && i < b, 'sözleşme YZ_DOGRULUK içinde'); assert.equal(SRV.split('SEMANTIC LAYOUT CONTRACT').length, 2);
  const blok = SRV.slice(a, b); ['"process"', 'kind "time"', 'kind "two"', 'kind "table"', 'kind "chart"', 'kind "stat"', 'is not a table', 'Never invent steps, dates, rows or numbers'].forEach((k) => assert.ok(blok.includes(k), k));
  /* #92: sürüm her turda artar; sözleşme "istemci = sunucu = önbellek sürümü, ≥ 91" (sabit 91 #92'de kırılırdı; eşitlik sunum-92 E bölümünde 92 olarak sınanır) */
  const vi = +(ink.match(/var ISTEMCI_SURUM = (\d+);/) || [])[1], vs = +(SRV.match(/const SUNUM_SURUM = (\d+);/) || [])[1];
  assert.ok(vi >= 91); assert.equal(vi, vs);
  assert.match(read('dashboard.html'), new RegExp('acadex-ink\\.js\\?v=\\d{8}' + vi + '"'));      /* #94-R1: tarih damgası her turda değişir (08.12); sınanan sürüm eki */
  assert.match(SRV, /\.\.\.\(s\.tok\.gorsel != null \? \{ girGorsel: s\.tok\.gorsel \} : \{\}\)/);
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
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  Qp('[data-pl-go]').click(); await bekle(1500);
  R.serit = Array.prototype.map.call(d.querySelectorAll('[data-plotdlg] [data-st-kb]'), function (b) { return { l: (b.querySelector('span') || b).textContent.trim(), aile: b.getAttribute('data-st-aile') || '', neden: b.getAttribute('data-st-neden') || '' }; });
  R.kurgu = X.ic('strips.map(function (s) { var g = spGorunum(s); return { t: s.t, k: s.k, vz: s.vz || 0, aile: g.aile, v: g.v, l: spDuzen(s).l, sp: s.sp || null, n: arr(s.b).length }; })');
  R.dagilim = X.ic('spDagilim(strips)'); R.spY = X.ic('plotMeta.sp ? plotMeta.sp.yap : null');
  ${o.elle || ''}
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  R.sl = X.ic('deck.slides.map(function (s) { return { lay: s.lay, v: s.v || 0, t: titleOf(s), durum: s.gorsel ? s.gorsel.durum : "", plan: s.plan || null, notes: s.notes || "", tip: s.els.map(function (e) { return e.type; }), metin: s.els.map(function (e) { return e.text || ""; }).join(" ") }; })');
  R.sapma = X.ic('spSapma(deck)'); R.qa = X.ic('qaListe(deck).bulgu.map(function (x) { return { code: x.code, sev: x.severity, s: x.slideIndex }; })');
  ${o.sonra || ''}
  `;
    const f = path.join(W, 'c91.html'); fs.writeFileSync(f, sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'));
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});
const kayipsiz = (R, F) => { const tum = R.sl.map((s) => s.metin + ' ' + s.notes).join(' ').toLocaleLowerCase('tr');
  F.sunucu.slides.forEach((x) => (x.bullets || []).forEach((b) => String(b).replace(/\[[\d,\s–-]+\]/g, '').toLocaleLowerCase('tr').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 5).forEach((w) => assert.ok(tum.includes(w), 'içerik kaybı: "' + w + '" (' + String(b).slice(0, 50) + ')')))); };
const icerik = (R) => R.sl.filter((s) => !/^(cover|refs|end)$/.test(s.lay) && s.v !== 10);
if (!CHROME) { console.log('  ATLANDI  C1–C5 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else (async () => {
  const ron = FX('ronesans'), gun = FX('gunes'), med = FX('medical'); const OZ = {};
  await test('C1 Güneş (açık adımlı yerel karşı örnek, TR): "çalışma prensibi" kurguda VE çıktıda süreç akışı; kurgu etiketi = basılan düzen; sayfa sayısı ve içerik aynı', async () => {
    const sirali = kopya(gun);
    sirali.sunucu.slides.find((x) => /Çalışma Prensibi/.test(x.title)).bullets = SUREC_TR.slice();
    const R = await kos(sirali); OZ.gunes = R;
    const i = R.kurgu.findIndex((s) => /Çalışma Prensibi/.test(s.t)); assert.ok(i > 0); assert.equal(R.kurgu[i].l, 'süreç akışı'); assert.equal(R.serit[i].l, 'süreç akışı', 'ekrandaki şerit'); assert.equal(R.serit[i].neden, 'sirali_asamalar');
    const sl = R.sl.find((s) => /Çalışma Prensibi/.test(s.t)); assert.equal(sl.lay, 'list'); assert.equal(sl.v, 12, 'süreç okları basıldı'); assert.ok(sl.tip.includes('arrow'));
    assert.equal(R.sl.length, gun.n, 'sayfa sayısı'); kayipsiz(R, sirali);
    
    assert.equal(R.sapma.filter((x) => x.ne === 'tur').length, 0, 'tür sapması yok');
    R.sapma.forEach((x) => assert.ok(x.neden, 'her sapmanın nedeni var'));
  });
  await test('C2 Özgün Güneş: keşif tarihi içeren sırasız liste süreç olarak sunulmaz', async () => {
    const R = await kos(gun); OZ.gunes0 = R;
    const i = R.kurgu.findIndex((s) => /Çalışma Prensibi/.test(s.t)); assert.notEqual(R.serit[i].l, 'süreç akışı');
    const sl = R.sl.find((s) => /Çalışma Prensibi/.test(s.t)); assert.ok(![8, 12].includes(sl.v)); assert.notEqual(sl.lay, 'diagram'); assert.ok(!sl.tip.includes('arrow'));
    kayipsiz(R, gun);
  });
  await test('C3 Rönesans (canlı metin, TR): gelişim çizgisi tablosu zaman çizelgesi; eser ipuçlu şeritler "fotoğraf + açıklama" ve fotoğraf alır; denetim etiketi izleyici çıktısına girmez', async () => {
    const R = await kos(ron, { sonra: `
  var hs = X.ic('deck.slides[3].els.filter(function (e) { return e.type === "h"; })[0]'), ul = X.ic('deck.slides[3].els.filter(function (e) { return e.type === "ul" || e.type === "t"; }).filter(function (e) { return e.text && e.text.length > 30; })[0]');
  hs.text = hs.text + ' ' + X.ic('ON_EK.tarihsiz[0]'); ul.text = ul.text.split('\\n').map(function (l, i) { return i ? l : l + ' ' + X.ic('ON_EK.temkin[0]'); }).join('\\n');
  R.etiket = { cikti: X.ic('slideHTML(deck.slides[3])'), duzen: X.ic('deck.slides[3].els.map(function (e) { return elHTML(e, true); }).join("")'), ham: hs.text + ' ' + ul.text };` }); OZ.ronesans = R;
    const i = R.kurgu.findIndex((s) => /Gelişim Çizgisi/.test(s.t)); assert.equal(R.serit[i].l, 'zaman çizelgesi'); assert.equal(R.sl.find((s) => /Gelişim Çizgisi/.test(s.t)).lay, 'time');
    assert.equal(R.sl.filter((s) => s.lay === 'table').length, 0);
    const g = R.kurgu.map((s, j) => (s.aile === 'gorsel' ? j : -1)).filter((j) => j >= 0); assert.ok(g.length >= 3, 'fotoğraf + açıklama şeridi: ' + g.length);
    assert.ok(icerik(R).filter((s) => s.durum === 'hit').length >= 3, 'yerleşen içerik fotoğrafı'); assert.equal(R.sl.length, ron.n); kayipsiz(R, ron);
    assert.ok(/kaynak tarihsiz/.test(R.etiket.ham) && /kaynaklarla doğrulanmadı/.test(R.etiket.ham), 'etiket düzenleme metninde');
    assert.match(R.etiket.cikti, /mevcut kanıt bu iddiayı doğrulamaya yetmiyor/);
    assert.ok(!/kaynak tarihsiz|kaynaklarla doğrulanmadı/.test(R.etiket.cikti), 'izleyici çıktısında etiket yok'); assert.ok(/kaynak tarihsiz/.test(R.etiket.duzen), 'düzenleme görünümü ham metni çizer');
  });
  await test('C4 Medical (canlı metin, EN): TR ile aynı kurallar; sunucunun gerekçeli liste kararı korunur ve gerekçesi şeritte; kaynakça LONG_BULLETS almaz; elle seçim korunur', async () => {
    const R = await kos(med, { elle: `
  var ki = X.ic('strips.map(function (s) { return s.t; })').findIndex(function (t) { return /Risk Communication/.test(t); });
  X.ic('kSec(' + ki + ', duzenOf("list", 0))'); R.elle = { i: ki, l: X.ic('spDuzen(strips[' + ki + ']).l'), tz: X.ic('strips[' + ki + '].tz') };` }); OZ.medical = R;
    const p = R.kurgu.findIndex((s) => /Positive Predictive Value/.test(s.t)); assert.equal(R.kurgu[p].k, 'list', 'doğrulanmamış sayı gösterge kartına çıkmaz'); assert.equal(R.serit[p].neden, 'dogrulanmis_sayi_yok');
    assert.equal(R.qa.filter((x) => x.code === 'LONG_BULLETS' && R.sl[x.s].lay === 'refs').length, 0, 'kaynakça');
    assert.ok(R.qa.some((x) => x.code === 'UNVERIFIED_NUMBERS' && x.sev === 'warning'), 'kritik uyarı duruyor');
    assert.equal(R.elle.l, 'madde listesi'); assert.equal(R.elle.tz, 'list'); const es = R.sl.find((s) => /Risk Communication/.test(s.t)); assert.equal(es.lay, 'list'); assert.ok([1, 4, 11, 12].indexOf(es.v) < 0, 'elle "madde listesi" seçilen asetat kart/ikon ızgarası/bento/süreç basılmadı: v' + es.v);
    assert.equal(R.sl.length, med.n); kayipsiz(R, med);
  });
  await test('C5 üç fixture: kurgu dağılımı her içerik asetatını bir kez sayar', async () => {
    const say = (R) => ({ liste: R.serit.filter((s, i) => R.kurgu[i].aile === 'liste').length, sem: R.dagilim.semantik, kart: R.dagilim.kart, gorsel: R.dagilim.gorsel, ic: R.dagilim.icerik });
    const a = say(OZ.gunes), a0 = OZ.gunes0.serit.filter((s) => s.l === 'madde listesi').length;
    console.log('        kurgu dağılımı (içerik asetatı; semantik / kart / fotoğraf+açıklama / liste): Güneş ' + [a.sem, a.kart, a.gorsel, a.liste].join('/') + ' (özgün Güneş şeridi: ' + a0 + ' "madde listesi") · Rönesans ' + (function (x) { return [x.sem, x.kart, x.gorsel, x.liste].join('/'); })(say(OZ.ronesans)) + ' · Medical ' + (function (x) { return [x.sem, x.kart, x.gorsel, x.liste].join('/'); })(say(OZ.medical)));
    [OZ.gunes, OZ.ronesans, OZ.medical].forEach((R) => { const x = say(R); assert.equal(x.sem + x.kart + x.gorsel + x.liste, x.ic, 'her içerik şeridi tek ailede'); });
  });
  summary();
})().catch((e) => { console.error(e); process.exit(1); });
