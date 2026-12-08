/* ==========================================================================
   ACADEX — #90 §6 TR/EN EŞLİĞİ (tests/sunum-90-dil.js)

   NEDEN VAR (05.12.2026): canlı İngilizce destelerde dönüşümler Türkçedeki gibi çalışmıyordu (Medical EN 8 içerik asetatından 6'sı
   liste, 5'i "kalabalık"; Güneş 4 ardışık liste). Kural kural ölçüldü; kökler:
   - JS "\b" yalnız ASCII sınırıdır: "hiç", "artmadı", "sağlamadı", "hariç", "Akış", "Sunum akışı", "kullandığını", "yıkıntı",
     "osmanlı" hiç eşleşmiyordu; "i" bayrağı "İçindekiler"i "içindekiler"e eşlemez. EN karşılıkları ("not", "Contents") tamdı.
   - Sözcük kümeleri dil başına eşit değildi: EN "doesn't/wasn't/cannot" olumsuzluk sayılmıyor, TR "bu nedenle/dolayısıyla" neden
     sayılmıyor, EN "15-fold / 22 percent / trillion" KPI değil, EN "In 1968," tarih değil, TR her "nasıl" süreç / EN yalnız "how to",
     TR "ulaşmıştır" gerçekleşen değil, "No recommendations." istek sayılıyordu.
   - Deste dili ≠ arayüz dili: kurgu penceresi arkadaki eski destenin dilini okuyordu (yeni İngilizce kurguya "Ayrıntı:", "(grafik)");
     koç notu desteye arayüz dilinde yazılıyordu; sayaçlar/yenile düğmesi arayüz metniyken deste diliyle yazılıyordu.
   - Devam turu (H): bgBulgu "özgüllük/çoğu", ikon "ağ/iş" (ğ/ş ASCII sözcük harfi değil: "ağ\b" tek başına "ağ"ı değil "ağaç"ı eşliyordu),
     edFark EN her "every"yi kapsam sayıyordu (TR yalnız "her ülke/şirket…"), ON_KESIN "tamamen" ↔ "completely", vgIstek ret yan cümle düzeyinde.
   - Doğrulayıcı onarımı (I): virgüllü yasak listesi ("Grafik, tablo ya da diyagram kullanma" ↔ "Don't use charts, tables or diagrams") istek sayılıyordu;
     "-mesine/-masına" ad biçimi olumsuz sayılıyordu; TR "X nasıl hazırlanır" süreç değildi; sıfat "leading/resulting" neden sayılıyordu;
     "Every customer" kapsam sayılmıyordu; "Ramadan" -madan sayılıyordu; EN "KPIs" istek değildi.
   Her madde TR/EN ÇİFT örnekle sınanır (aynı anlam iki dilde aynı sonucu vermeli); konuya özel sözcük listesi yok.
   Ağ/model/Chrome yok. Çalıştırma:  node tests/sunum-90-dil.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const INK = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, a) => cut(src, a, '\n');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);

/* ---------- dilimler ---------- */
const tzKur = (src) => new Function(cut(src, '  var TZ_BAG = ', '  /* #86: plan penceresinin') + ';return { tzBol: tzBol, tzKisa: tzKisa };')();
const TZ = tzKur(INK);
const ritimKurDilim = (src) => new Function('arr', 'donustur', 'sayiCek', 'tabloGrafik', 'renderMmd',
  satir(src, '  var GUNDEM_RE = ') + '\n' + satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var gpOlcumSay = function', '  var gpSayi = function') +
  cut(src, '  var plTemiz = function', '  var fromLegacy = function') + cut(src, '  var TM_SUREC = ', '  var tmTamamla = function') +
  ';return { syKpi: syKpi, smartKind: smartKind, ritimTur: ritimTur, ritimKur: ritimKur, TM_TARIH: TM_TARIH, TM_SUREC: TM_SUREC, tmUyar: tmUyar, gpOlcumSay: gpOlcumSay, GUNDEM_RE: GUNDEM_RE };')(
  arr, () => null, () => [], () => null, () => Promise.resolve(''));
const R = ritimKurDilim(INK);
const onKur = (src) => new Function(satir(src, '  var ID_KAT = ') + '\n' + satir(src, '  var idKat = ') + '\n' + satir(src, '  var ON_OLUMSUZ = ') + '\n' + satir(src, '  var ON_NEDEN = ') + '\n' +
  satir(src, '  var onSay = ') + '\n' + satir(src, '  var ID_GERCEK = ') + ';return { onSay: onSay, ON_OLUMSUZ: ON_OLUMSUZ, ON_NEDEN: ON_NEDEN, ID_GERCEK: ID_GERCEK, idKat: idKat };')();
const ON = onKur(INK);

/* ================================ A · tzBol / tzKisa ================================ */
const BAS_TR = 'Rüzgâr santralleri kıyı bölgelerinde yoğunlaşmış durumdadır', BAS_EN = 'Wind farms are concentrated in the coastal regions of the country';
test('A1 olumsuz kuyruk iki dilde de kısaltılmaz (nota taşınırsa ekrandaki önerme anlam değiştirir)', () => {
  const cift = [
    [', ayrıca iç bölgelerde kapasite hiç artmadı.', ', while inland capacity never grew at all.'],
    [', ayrıca iç bölgelerdeki yatırımlar beklenen verimi sağlamadı.', ', while inland projects did not reach the expected yield.'],
    [', ayrıca iç bölgeler hedefe ulaşamıyor.', ', while inland projects cannot reach the target.'],
    [', ayrıca iç bölgelerdeki yatırım verimli değildir.', ', while inland investment wasn’t efficient.'],
    [', ayrıca iç bölgeler artık yatırım almayacak.', ', while inland regions won\'t receive investment.']];
  cift.forEach(([tr, en]) => { assert.equal(TZ.tzBol(BAS_TR + tr), null, 'TR ' + tr); assert.equal(TZ.tzBol(BAS_EN + en), null, 'EN ' + en); });
});
test('A2 olumlu kuyruk iki dilde de güvenli sınırdan kısalır; TR eke ya da EN sözcüğe benzeyen olumlu biçim olumsuz sayılmaz', () => {
  const cift = [
    [', ayrıca iç bölgelerde kapasite son yıllarda istikrarlı büyüdü.', ', while inland projects grew steadily in recent seasons.'],
    [', böylece üretimin artması şebekeyi rahatlattı.', ', enabling immediately available supply for the grid.'],
    [', özellikle kıyı kentlerinde yatırımcı ilgisi yüksektir.', ', especially in coastal cities with amazing wind resources.'],
    [', örneğin Ege kıyısında yeni santraller açıldı.', ', for example new farms opened on the western coast.'],
    [', dolayısıyla şebeke yatırımı öne çıktı.', ', thus grid investment came to the fore.']];
  cift.forEach(([tr, en]) => {
    const a = TZ.tzBol(BAS_TR + tr), b = TZ.tzBol(BAS_EN + en);
    assert.ok(a && a.c === BAS_TR, 'TR ' + tr + ' → ' + JSON.stringify(a)); assert.ok(b && b.c === BAS_EN, 'EN ' + en + ' → ' + JSON.stringify(b)); });
});
test('A3 kapsam daraltan kuyruk ("hariç" ↔ "except") iki dilde de kısaltılmaz', () => {
  assert.equal(TZ.tzBol(BAS_TR + '; hariç tutulan bölgeler ayrıca incelenmiştir.'), null);
  assert.equal(TZ.tzBol(BAS_EN + '; except the regions examined separately in the report.'), null);
});
test('A4 tzKisa: "Terim: açıklama" kalabalık listesi TR ve EN aynı biçimde kısalır, ayrıntı nota', () => {
  const TR = ['Kıyı santralleri: Rüzgâr santralleri kıyı bölgelerinde yoğunlaşmış durumdadır, özellikle Ege kıyısındaki kentlerde yatırımcı ilgisi yüksektir.',
    'Şebeke dengesi: Depolama sistemleri akşam talebini karşılayabilmektedir, böylece şebeke operatörleri pik saatlerde rahatlamaktadır.'];
  const EN = ['Coastal plants: Wind farms are concentrated in the coastal regions of the country, especially in western cities where investor interest is high.',
    'Grid balance: Storage systems can now cover most of the evening demand peak, enabling grid operators to relax during the most critical hours.'];
  const a = TZ.tzKisa(TR), b = TZ.tzKisa(EN);
  assert.ok(a && b, JSON.stringify({ a, b })); assert.equal(a.b.length, b.b.length); assert.equal(a.ek.length, 2); assert.equal(b.ek.length, 2);
  /* #93 §5 (bilinçli beklenti değişikliği): EN "enabling …" ortaç kuyruğu tek başına cümle değildir ("Grid balance: enabling grid operators…" sarkan parça;
     canlı v92 Medical 4) → nota maddenin tamamı yazılır. TR "böylece … rahatlamaktadır" çekimli fiille biten bağımsız cümledir: "Terim: kuyruk" aynen. Ekran metni iki dilde aynı kalır. */
  assert.equal(b.ek[1], EN[1]); assert.match(a.ek[1], /^Şebeke dengesi: böylece/);
});
test('A5 mutasyon: eski ASCII "\\b" olumsuzluk sınaması geri konursa A1 TR çifti yakalar', () => {
  const M = degis(INK, 'TZ_DAR.test(kuyruk) || TZ_OLUMSUZ.test(kuyruk)) return null;', "TZ_DAR.test(kuyruk) || /\\b(?:not|no|never|without|değil|yok|hiç|olmadan|olmaz|asla)\\b|(?:ma|me)(?:z|dı|di|yan|yen|sı|si)\\b/i.test(kuyruk)) return null;");
  const T = tzKur(M); assert.notEqual(T.tzBol(BAS_TR + ', ayrıca iç bölgelerde kapasite hiç artmadı.'), null, 'eski kural TR olumsuzluğu görmüyordu');
  assert.notEqual(T.tzBol(BAS_EN + ', while inland projects cannot reach the target.'), null, 'eski kural EN cannot görmüyordu');
});

/* ================================ B · dönüşüm kuralları (smartKind / ritimKur / tm) ================================ */
test('B1 TM_TARIH: TR yıl + ek ↔ EN edat + yıl', () => {
  [["1968'de DSÖ tarama ilkelerini yayımladı.", 'In 1968, the WHO published screening principles.'], ["2030'a kadar kapasite ikiye katlanacak.", 'By 2030 capacity will double.'],
    ['Ocak 2020: ilk vaka bildirildi.', 'January 2020: the first case was reported.']].forEach(([tr, en]) => {
    assert.equal(R.TM_TARIH.test(tr), true, tr); assert.equal(R.TM_TARIH.test(en), true, en); });
  assert.equal(R.TM_TARIH.test('Indian 1968 report'), false, 'edat sözcük olmalı ("Indian" değil)');
  assert.equal(R.tmUyar('zaman', ["1968'de A oldu.", "1975'te B oldu.", "2003'te C oldu."]), R.tmUyar('zaman', ['In 1968, A happened.', 'In 1975, B happened.', 'In 2003, C happened.']));
});
test('B2 TM_SUREC: "nasıl" ↔ "how" yalnız süreç fiiliyle; sonuç/etki başlığı iki dilde de süreç değil', () => {
  [['Güneş Panelleri Nasıl Elektrik Üretir', 'How Solar Panels Generate Electricity'], ['Güneş Paneli Nasıl İşler', 'How a Solar Panel Works'],
    ['Aşı Nasıl Üretilir', 'How a Vaccine Is Produced'], ['Başvuru Süreci', 'Application Process']].forEach(([tr, en]) => {
    assert.equal(R.TM_SUREC.test(tr), true, tr); assert.equal(R.TM_SUREC.test(en), true, en); });
  [['Tarama Tıbbı Nasıl Değiştirdi', 'How Screening Changed Medicine'], ['Bölgesel Kapasite', 'Regional Capacity']].forEach(([tr, en]) => {
    assert.equal(R.TM_SUREC.test(tr), false, tr); assert.equal(R.TM_SUREC.test(en), false, en); });
});
test('B3 syKpi: "15 kat" ↔ "15-fold", "yüzde 22" ↔ "22 percent", "trilyon" ↔ "trillion" aynı değeri ve etiketi verir', () => {
  [['Tiroid kanseri insidansı: 15 kat artış', 'Thyroid cancer incidence: 15-fold increase', '15 kat', '15-fold'],
    ['Panel verimi: yüzde 22', 'Panel efficiency: 22 percent', 'yüzde 22', '22 percent'],
    ['Küresel pazar: 2 trilyon dolar', 'Global market: 2 trillion dollars', '2 trilyon', '2 trillion']].forEach(([tr, en, vt, ve]) => {
    const a = R.syKpi(tr), b = R.syKpi(en); assert.ok(a && b, JSON.stringify({ tr, a, en, b })); assert.equal(a.value, vt); assert.equal(b.value, ve); });
  assert.equal(R.syKpi('Kurulum: 2019'), null); assert.equal(R.syKpi('Installation: 2019'), null);
});
test('B4 gpOlcumSay: gen/model/gaz adı ve sıra eki ölçüm değil (DSC2, CO2, COVID-19, 5G, 2\'nci ↔ 2nd); gerçek ölçü iki dilde aynı sayılır', () => {
  [['DSC2 ve DSG2 gen panelleri', 'gene panels such as DSC2 and DSG2'], ['CO2 salımı, 5G ağları ve COVID-19', 'CO2 emissions, 5G networks and COVID-19'],
    ["2'nci dalga ve 3'üncü aşama", '2nd wave and 3rd phase']].forEach(([tr, en]) => { assert.equal(R.gpOlcumSay(tr), 0, tr); assert.equal(R.gpOlcumSay(en), 0, en); });
  assert.equal(R.gpOlcumSay('21,9 GW ve %15'), 2); assert.equal(R.gpOlcumSay('21.9 GW and 15%'), 2);
});
const L = (t, b) => ({ t: t, k: 'list', b: b });
const PLAIN_TR = [L('Arka plan', ['Kıyı bölgeleri uzun süredir önemlidir.', 'Yatırımcılar farklı modeller dener.', 'Yerel halk süreci izler.']),
  L('Değerlendirme', ['Uzmanlar sonuçları tartışır.', 'Politika yapıcılar önerileri inceler.', 'Topluluk geri bildirim verir.'])];
const PLAIN_EN = [L('Background', ['Coastal regions have long mattered.', 'Investors try different models.', 'Local people follow the process.']),
  L('Assessment', ['Experts discuss the results.', 'Policy makers review the proposals.', 'The community gives feedback.'])];
const uclu = (orta, P) => [P[0], orta, P[1]].map((x) => JSON.parse(JSON.stringify(x)));
test('B5 ritimKur üçlü liste: KPI ve süreç dönüşümü TR ve EN destede aynı şeridi aynı türe çevirir', () => {
  const kpiTR = L('Temel göstergeler', ['Tiroid insidansı: 15 kat artış', 'Panel verimi: yüzde 22', 'Küresel pazar: 2 trilyon dolar']);
  const kpiEN = L('Key indicators', ['Thyroid incidence: 15-fold increase', 'Panel efficiency: 22 percent', 'Global market: 2 trillion dollars']);
  const surTR = L('Güneş Panelleri Nasıl Elektrik Üretir', ['Adım 1: Işık hücreye ulaşır', 'Adım 2: Elektronlar harekete geçer', 'Adım 3: Evirici akımı çevirir']);
  const surEN = L('How Solar Panels Generate Electricity', ['Step 1: Light reaches the cell', 'Step 2: Electrons start to move', 'Step 3: The inverter converts current']);
  [[kpiTR, kpiEN, 'stat'], [surTR, surEN, 'diagram']].forEach(([tr, en, tur]) => {
    const A = uclu(tr, PLAIN_TR), B = uclu(en, PLAIN_EN), na = R.ritimKur(A, false), nb = R.ritimKur(B, true);
    assert.equal(na, 1, 'TR ' + tur); assert.equal(nb, 1, 'EN ' + tur); assert.equal(A[1].k, tur); assert.equal(B[1].k, tur, JSON.stringify(B[1]).slice(0, 200)); });
  const yanTR = L('Tarama Tıbbı Nasıl Değiştirdi', ['Erken tanı yaygınlaştı', 'Aşırı tanı tartışması başladı', 'Rehberler güncellendi']);
  const yanEN = L('How Screening Changed Medicine', ['Early diagnosis became common', 'The overdiagnosis debate began', 'Guidelines were updated']);
  const A = uclu(yanTR, PLAIN_TR), B = uclu(yanEN, PLAIN_EN); assert.equal(R.ritimKur(A, false), 0); assert.equal(R.ritimKur(B, true), 0, 'süreç olmayan "nasıl/how" başlığı diyagram olmaz');
});
test('B6 ritimTur karşılaştırma tablosu: yalnız ad içindeki rakam (DSC2, CO2) karşılaştırılabilir sayı değil — iki dilde de tabloya çevrilmez', () => {
  const tr = L('Tanı ölçütleri', ['Gen paneli: DSC2 ve DSG2 genlerini kapsar', 'Gaz ölçümü: CO2 izlemiyle yapılır', 'Ağ altyapısı: 5G bağlantısı kullanılır']);
  const en = L('Diagnostic criteria', ['Gene panel: covers the DSC2 and DSG2 genes', 'Gas measurement: done with CO2 monitoring', 'Network layer: uses a 5G connection']);
  const a = R.ritimTur(JSON.parse(JSON.stringify(tr)), false), b = R.ritimTur(JSON.parse(JSON.stringify(en)), true);
  assert.ok(!a || a.k !== 'table', 'TR ' + JSON.stringify(a)); assert.ok(!b || b.k !== 'table', 'EN ' + JSON.stringify(b));
});

/* ================================ C · Acadia denetimi ================================ */
test('C1 ON_OLUMSUZ: EN kısaltmalı olumsuzluk (düz ve kıvrık kesme) ve TR "-madan" ↔ "without" sayılır', () => {
  [["Screening wasn't effective.", 'Screening hasn’t reduced mortality.', "It shouldn't be used.", 'Nothing changed.'].forEach((t) => assert.equal(ON.onSay(ON.ON_OLUMSUZ, t), 1, t))];
  /* #90 denetim: TR -madan sayımda değil, onKutup'ta kök tabanlı (sunum-akilli-onarim L5: "yapmadan → yaparak" ↔ "without → after" iki dilde ret) */
  assert.equal(ON.onSay(ON.ON_OLUMSUZ, 'Kayıt yapmadan devam edildi.'), 0);
  assert.equal(ON.onSay(ON.ON_OLUMSUZ, 'Tarama etkili değildi.'), ON.onSay(ON.ON_OLUMSUZ, 'Screening was not effective.'));
  assert.equal(ON.onSay(ON.ON_OLUMSUZ, 'Mortality fell.'), 0);
});
test('C1b denetim (06.12): -ma/-me ad + ayrılma eki sayımda olumsuzluk değil (TR = EN sayısı); zarf-fiil kutbu onKutup\'ta (sunum-akilli-onarim L5)', () => {
  const n = (t) => ON.onSay(ON.ON_OLUMSUZ, t);
  [['Pazarlamadan sorumlu ekip büyüdü.', 'The team responsible for marketing grew.'], ['Kullanıcıların %80\'i yeni uygulamadan memnun.', '80% of users are satisfied with the new app.'],
    ['Gelirin yarısı reklamcılık ve pazarlamadan geliyor.', 'Half of revenue comes from advertising and marketing.'], ['Veriler mobil uygulamadan toplandı.', 'Data were collected from the mobile app.']]
    .forEach(([tr, en]) => { assert.equal(n(tr), 0, tr); assert.equal(n(en), 0, en); });
});
test('C2 ON_OLUMSUZ istemci = sunucu birebir (onKutup kopya eşliği)', () => {
  const c = satir(INK, '  var ON_OLUMSUZ = ').replace(/^\s*var ON_OLUMSUZ = /, '').replace(/;.*$/, ''), s = satir(SRV, 'const ON_OLUMSUZ = ').replace(/^const ON_OLUMSUZ = /, '').replace(/;.*$/, '');
  assert.equal(s, c);
});
test('C3 ON_NEDEN: TR "bu nedenle / dolayısıyla / yol açtı / sayesinde" ↔ EN "therefore / thus / led to / thanks to" aynı sayılır', () => {
  [['Fiyatlar arttı, bu nedenle talep düştü.', 'Prices rose, therefore demand fell.'], ['Maliyet düştü; dolayısıyla kurulum hızlandı.', 'Costs fell; thus installation accelerated.'],
    ['Kuraklık kıtlığa yol açtı.', 'The drought led to scarcity.'], ['Teşvik sayesinde kapasite arttı.', 'Capacity grew thanks to incentives.']].forEach(([tr, en]) => {
    assert.equal(ON.onSay(ON.ON_NEDEN, tr), 1, tr); assert.equal(ON.onSay(ON.ON_NEDEN, en), 1, en); });
});
test('C4 ID_GERCEK: TR "ulaşmıştır / ulaşıldı" ↔ EN "has reached / attained" gerçekleşen değer', () => {
  [['Kurulu güç 21,9 GW seviyesine ulaşmıştır.', 'Installed capacity has reached 21.9 GW.'], ['Hedefe ulaşıldı.', 'The target was attained.']].forEach(([tr, en]) => {
    assert.equal(ON.ID_GERCEK.test(ON.idKat(tr)), true, tr); assert.equal(ON.ID_GERCEK.test(ON.idKat(en)), true, en); });
});

/* ================================ D · kullanıcı isteği (yasak yan cümle) ================================ */
test('D1 SA_YASAK: "Öneri yok." ↔ "No recommendations." yasak; "Sonunda öneriler olsun." ↔ "Add recommendations at the end." istek', () => {
  const Y = new Function(satir(INK, '  var SA_YASAK = ') + ';return SA_YASAK;')();
  [['Öneri yok', 'No recommendations'], ['Tedavi önerisi verme', "Don't add treatment advice"], ['Yöntem bölümü olmadan', 'Without a methods section']].forEach(([tr, en]) => {
    assert.equal(Y.test(tr), true, tr); assert.equal(Y.test(en), true, en); });
  [['Sonunda öneriler olsun', 'Add recommendations at the end'], ['Karar verme sürecinde yöntem anlatılsın', 'Explain the decision-making method']].forEach(([tr, en]) => {
    assert.equal(Y.test(tr), false, tr); assert.equal(Y.test(en), false, en); });
});
test('D2 vgIstek: ret yan cümlesi iki dilde aynı ("olmadan" ↔ "without", "kullanma" ↔ "never/avoid", "grafik yok" ↔ "no chart")', () => {
  const V = new Function(cut(INK, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  [['Grafik olmadan anlat.', 'Explain it without a chart.'], ['Grafik kullanma.', 'Never use a chart.'], ['Grafik yok.', 'No charts.'], ['Tablo ekleme.', 'Avoid tables.']].forEach(([tr, en]) => {
    assert.deepEqual(V(tr), [], tr); assert.deepEqual(V(en), [], en); });
  [['Grafik ekle.', 'Add a chart.', ['grafik']], ['Adım adım süreç ve tablo istiyorum.', 'I want a step-by-step process and a table.', ['tablo', 'surec']]].forEach(([tr, en, b]) => {
    assert.deepEqual(V(tr), b, tr); assert.deepEqual(V(en), b, en); });
});

/* ================================ E · gündem / yapı asetatı ================================ */
test('E1 gündem başlığı TR "İçindekiler / Akış / Sunum akışı" ↔ EN "Contents / Outline / Agenda"; "Akışkanlar" gündem değil', () => {
  [['Gündem', 'Agenda'], ['İçindekiler', 'Contents'], ['Akış', 'Outline'], ['Sunum akışı', 'Agenda']].forEach(([tr, en]) => {
    assert.equal(R.GUNDEM_RE.test(tr), true, tr); assert.equal(R.GUNDEM_RE.test(en), true, en); });
  assert.equal(R.GUNDEM_RE.test('Akışkanlar mekaniği'), false); assert.equal(R.GUNDEM_RE.test('Contentsless'), false);
  assert.equal(INK.split('/^(gündem|içindekiler|akış|sunum akışı|agenda|outline|contents)\\b/i').length, 1, 'eski ASCII sınırlı gündem kalıbı kalmadı');
  /* #93 kalan (R2-6): kyYapi artık asetatRol ile ortak ROL_GUNDEM'i kullanır (başlığın KENDİSİ gündem: "Bugünün gündemi" gündem, "Akış hızı…" içerik;
     iki işlev aynı asetata zıt karar veriyordu). Önek kuralı yalnız QA (2) ve şerit düzeyindeki GUNDEM_RE'de kalır: sayım 5 → 4 bilinçli; yerine iki
     işlevin ortak tanımı kullandığı sınanır. Davranış testleri tests/sunum-93-rol.js (R1) ve sunum-93-denetim DN-F5'tedir. */
  assert.equal(INK.split('/^(gündem|[iİ]çindekiler|akış|sunum akışı|agenda|outline|contents)(?![\\p{L}\\p{N}])/iu').length, 4, 'QA (2), GUNDEM_RE aynı önek kuralı');
  assert.match(INK, /var kyYapi = function \(sl\) \{[^\n]*ROL_GUNDEM\.test\(/, 'kyYapi ortak gündem tanımını kullanır');
  assert.match(INK, /if \(lay === 'list' && \(\(sl\.v \|\| 0\) === 10 \|\| ROL_GUNDEM\.test\(/, 'asetatRol aynı tanımı kullanır');
});

/* ================================ F · arayüz dili ≠ deste dili ================================ */
test('F1 curLang: kurgu penceresi açıkken kurgunun dili (arkadaki eski destenin dili değil); kapalıyken deste dili', () => {
  const cl = new Function('plot', 'plotLang', 'deck', satir(INK, '  var curLang = function () { if (plot') + ';return curLang;');
  assert.equal(cl({ open: true }, () => 'en', { lang: 'tr' })(), 'en', 'açık TR destenin üstünde İngilizce kurgu');
  assert.equal(cl({ open: true }, () => 'tr', { lang: 'en' })(), 'tr');
  assert.equal(cl({ open: false }, () => 'tr', { lang: 'en' })(), 'en', 'editörde deste dili');
  assert.equal(cl({ open: false }, () => 'en', {})(), 'en', 'dili yazılmamış eski deste: seçici');
});
test('F2 arayüz iletileri arayüz dilinde (gqDil): not/konu sayacı ve "yenile" düğmesi; kurgu akışı ritimKur/tzKisa notu curLang (deste) dilinde', () => {
  assert.match(cut(INK, '  var urSay = function', '\n  };\n'), /en = gqDil\(\) === 'en'/);
  assert.match(cut(INK, '  var UR_KONU_MAX = 250, urKonuSay = function', '\n  };\n'), /en = gqDil\(\) === 'en'/);
  assert.match(cut(INK, '  var arSurum = function', '\n  };\n'), /gqDil\(\) === 'en' \? 'reload →' : 'yenile →'/);
  assert.ok(!/curLang\(\) === 'en' \? 'reload/.test(INK));
  assert.match(INK, /rz = ritimKur\(strips, curLang\(\) === 'en'\)/);
});
test('F3 koç notu desteye deste dilinde yazılır; koç kartı (dil verilmezse) arayüz dilinde kalır', () => {
  const blok = satir(INK, '  var kcDilT = function') + '\n' + cut(INK, '  var kcNotMetni = function (k) {', '  /* koç notu: yalnız seçili asetat');
  const K = (ui) => new Function('pqT', 'mmss', blok + ';return kcNotMetni;')((tr, en) => (ui === 'en' ? en : tr), (ms) => '00:' + String(Math.round(ms / 1000)).padStart(2, '0'));
  const k = (dil) => ({ mesaj: 'M', amac: 'A', sure: 30, akilda: 'X', gecis: 'G', terim: ['t'], soru: ['q'], kaynakli: [], dil: dil });
  assert.match(K('tr')(k('en')), /^— Coach note —\nKey message: M/, 'TR arayüz + EN deste → EN not');
  assert.match(K('en')(k('tr')), /^— Koç notu —\nAna mesaj: M/, 'EN arayüz + TR deste → TR not');
  assert.match(K('en')(k(undefined)), /^— Coach note —/, 'dil yoksa arayüz dili (koç kartı)');
  assert.match(INK, /k2 = kcKoc\(deck, i, curLang\(\) === 'en' \? 'en' : 'tr'\)/, 'öneri notu deste dilinde');
  assert.match(satir(INK, '  var imKocNot = function'), /kcKoc\(d, i, \(d && d\.lang \? d\.lang : curLang\(\)\) === 'en' \? 'en' : 'tr'\)/, 'Acadia koç notu deste dilinde');
  assert.match(INK, /k = kcKoc\(deck, i\), h = ''/, 'koç kartı (arayüz) dil vermez');
});
test('F4 mutasyon: curLang yalnız deck.lang okursa F1 açık-pencere çifti yakalar', () => {
  const M = degis(INK, 'if (plot && plot.open) return plotLang(); return deck.lang || plotLang();', 'return deck.lang || plotLang();');
  const cl = new Function('plot', 'plotLang', 'deck', satir(M, '  var curLang = function () { return deck') + ';return curLang;');
  assert.notEqual(cl({ open: true }, () => 'en', { lang: 'tr' })(), 'en');
});

/* ================================ G · sunucu ================================ */
test('G1 sunucu TARIHBAS: "In 1968: …" ↔ "1968\'de: …"; trKonu ve görsel süzgeçleri TR harfiyle biten sözcüğü tanır', () => {
  const T = new RegExp(...(() => { const m = satir(SRV, 'const TARIHBAS = ').match(/^const TARIHBAS = \/(.*)\/(\w*);/); return [m[1], m[2]]; })());
  assert.ok(T.test('In 1968: the WHO published principles')); assert.ok(T.test("1968'de: DSÖ ilkeleri yayımladı")); assert.ok(!T.test('Indian 1968: report'));
  const TARIHI = new Function(satir(SRV, 'const TARIHI = ').replace(/^const /, 'var ') + ';return TARIHI;')();
  [['Osmanlı haritası', 'Ottoman map'], ['Kurtuluş savaşı', 'War of independence'], ['On dokuzuncu yüzyılda kent', 'City in the nineteenth century']].forEach(([tr, en]) => {
    assert.equal(TARIHI.test(tr), true, tr); assert.equal(TARIHI.test(en), true, en); });
  assert.equal(TARIHI.test('Güneş paneli kurulumu'), false);
  const OL = new Function(satir(SRV, 'const OLUMSUZ = ').replace(/^const /, 'var ') + ';return OLUMSUZ;')();
  assert.equal(OL.test('Deprem sonrası yıkıntı'), true); assert.equal(OL.test('debris after the earthquake'), true);
  assert.match(SRV, /\(\?<!\[\\p\{L\}\\p\{N\}\]\)\(\?:ve\|ile\|için\|icin\|nasıl\|nasil\|nedir\|neden\|etkileri\?\|yolları\|üzerine\|alanında\|önemi\)\(\?!\[\\p\{L\}\\p\{N\}\]\)\/iu\.test\(topic\)/);
});
test('G2 liste kapasitesi istemi yalnız Gemini bloğunda (YZ_DOGRULUK); Groq yazım istemi token-nötr kalır', () => {
  const a = SRV.indexOf('const YZ_DOGRULUK = `'), b = SRV.indexOf('`;', a + 25), i = SRV.indexOf('all bullets of a slide together at most 520 characters');
  assert.ok(a > 0 && i > a && i < b, 'satır YZ_DOGRULUK içinde'); assert.equal(SRV.split('at most 520 characters').length, 2);
});

/* ================================ H · kalan ASCII "\b" ve dil başına eşdeğer kümeler (devam turu) ================================ */
test('H1 bgBulgu: TR "özgüllük/duyarlılığı" ↔ EN "specificity/sensitivity"; TR "çoğu" ↔ EN "most" pay sayılır', () => {
  const B = new Function(satir(INK, '  var BG_OLASI = ') + '\n' + satir(INK, '  var BG_PAY = ') + ';return { O: BG_OLASI, P: BG_PAY };')();
  [['Özgüllük P(T−|D−) olarak tanımlanır', 'Specificity is defined as P(T−|D−)'], ['Testin duyarlılığı yüksektir', 'The sensitivity of the test is high']].forEach(([tr, en]) => {
    assert.equal(B.O.test(tr), true, tr); assert.equal(B.O.test(en), true, en); });
  [['Öğrencilerin çoğu çevrim içi dersi tercih etti', 'Most students preferred online classes'], ['Çoğu katılımcı uygulamayı kullandı', 'Most participants used the app']].forEach(([tr, en]) => {
    assert.equal(B.P.test(tr), true, tr); assert.equal(B.P.test(en), true, en); });
  [['Çoğul ekler incelendi', 'Plural suffixes were reviewed']].forEach(([tr, en]) => { assert.equal(B.P.test(tr), false, tr); assert.equal(B.P.test(en), false, en); });
});
test('H2 ikon: TR "ağ" ↔ EN "network", TR "iş" ↔ EN "job"; "ağaç/ağır/ağrı" ve "işlem/işaret" eşleşmez', () => {
  const re = (ad) => { const a = "['" + ad + "', /", s = cut(INK, a, '/iu]'); return new RegExp(s.slice(a.length), 'iu'); };
  const N = re('network'), J = re('briefcase');
  [['Ağ yapısı', 'Network structure'], ['Sosyal ağlar', 'Social networks']].forEach(([tr, en]) => { assert.equal(N.test(tr), true, tr); assert.equal(N.test(en), true, en); });
  ['Ağaç dikimi', 'Ağır sanayi', 'Ağrı yönetimi'].forEach((x) => assert.equal(N.test(x), false, x));
  [['İş gücü piyasası', 'Job market'], ['Yeni işler', 'New jobs']].forEach(([tr, en]) => { assert.equal(J.test(tr), true, tr); assert.equal(J.test(en), true, en); });
  ['İşlem hızı', 'İşaret dili'].forEach((x) => assert.equal(J.test(x), false, x));
});
test('H3 edFark: "her yıl" ↔ "every year" kapsam genişlemesi değil; "her ülke" ↔ "every country" ve "şüphesiz" ↔ "undoubtedly" iki dilde aynı', () => {
  const E = new Function(satir(INK, '  var ED_KESIN = ') + '\n' + satir(INK, '  var ED_GENIS = ') + ';return { K: ED_KESIN, G: ED_GENIS };')();
  [['Kapasite her yıl arttı', 'Capacity grew every year', false], ['Model her ülkede geçerlidir', 'The model holds in every country', true], ['Tüm kullanıcılar etkilendi', 'All users were affected', true]].forEach(([tr, en, v]) => {
    assert.equal(E.G.test(tr), v, tr); assert.equal(E.G.test(en), v, en); });
  [['Bu şüphesiz en iyi yöntemdir', 'This is undoubtedly the best method'], ['Çalışma etkisini kanıtladı', 'The study proved its effect']].forEach(([tr, en]) => {
    assert.equal(E.K.test(tr), true, tr); assert.equal(E.K.test(en), true, en); });
});
test('H4 ON_KESIN: TR "tamamen" ↔ EN "completely/entirely" Acadia önerisinde mutlak sayılır', () => {
  const K = new Function(satir(INK, '  var ID_KAT = ') + '\n' + satir(INK, '  var idKat = ') + '\n' + satir(INK, '  var ON_KESIN = ') + '\n' + satir(INK, '  var onSay = ') + ';return function (t) { return onSay(ON_KESIN, t); };')();
  [['Sorun tamamen ortadan kalktı', 'The problem completely disappeared'], ['Sorun tamamen çözüldü', 'The problem was entirely solved']].forEach(([tr, en]) => { assert.equal(K(tr), 1, tr); assert.equal(K(en), 1, en); });
});
test('H5 vgIstek: ret yalnız kendi yan cümlesini siler ("Grafik ekle, jargon kullanma" ↔ "Add a chart, avoid jargon")', () => {
  const V = new Function(cut(INK, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  [['Grafik ekle, jargon kullanma.', 'Add a chart, avoid jargon.', ['grafik']], ['Grafik kullanma, tablo yeterli.', 'Never use a chart, a table is enough.', ['tablo']],
    ['Grafik olmadan, yalnız metin.', 'Without a chart, text only.', []]].forEach(([tr, en, b]) => { assert.deepEqual(V(tr), b, tr); assert.deepEqual(V(en), b, en); });
});
test('H6 mutasyon: eski "\\bçoğu\\b" geri konursa H1 TR çiftini yakalar', () => {
  const M = degis(INK, '(?<![\\p{L}\\p{N}])çoğu(?![\\p{L}\\p{N}])', '\\bçoğu\\b');
  const P = new Function(satir(M, '  var BG_PAY = ') + ';return BG_PAY;')();
  assert.equal(P.test('Öğrencilerin çoğu çevrim içi dersi tercih etti'), false, 'mutasyon TR çiftini düşürmeli'); assert.equal(P.test('Most students preferred online classes'), true);
});

/* ================================ I · doğrulayıcı onarımı (05.12.2026) ================================
   Önceki yamada bulunan gerilemeler; her biri TR/EN çift ve tabana göre farkla sınanır. */
test('I1 vgIstek: virgüllü YASAK listesi iki dilde de istek değil; kendi yüklemi olan parça istek kalır', () => {
  const V = new Function(cut(INK, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  [['Grafik, tablo ya da diyagram kullanma.', "Don't use charts, tables or diagrams."], ['Grafik, tablo veya diyagram ekleme.', 'Do not add a chart, table or diagram.'],
    ['Tablo, grafik kullanma.', 'No charts, tables or photos.'], ['Tablo, grafik olmadan anlat.', 'Avoid tables, charts and KPI boxes.'], ['Grafik, tablo yok.', 'Avoid charts, tables and KPIs.']].forEach(([tr, en]) => {
    assert.deepEqual(V(tr), [], tr); assert.deepEqual(V(en), [], en); });
  [['Grafik ekle, tablo ekleme.', 'Add a chart, no tables.', ['grafik']], ['Grafik, tablo ve KPI ekle.', 'Add a chart, a table, and KPIs.', ['grafik', 'tablo', 'kpi']],
    ['Jargon kullanma, grafik ve tablo ekle.', 'Avoid jargon, add a chart and a table.', ['grafik', 'tablo']]].forEach(([tr, en, b]) => {
    assert.deepEqual(V(tr), b, tr); assert.deepEqual(V(en), b, en); });
});
test('I1b denetim (06.12): pekiştiren devam parçası yasağı paylaşır (TR = EN); eksiltili istek istek kalır; never/avoid/skip yalnız ardından görsel adı gelirse ret; mutasyon', () => {
  const V = new Function(cut(INK, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  [['Grafik kullanma, özellikle pasta grafiği.', 'No charts, not even simple bar charts.'], ['Tablo istemiyorum, hele karşılaştırma tablosu hiç.', 'Do not use tables, particularly comparison tables.'],
    ['Grafik koyma, basit bir çubuk grafik bile.', 'Avoid charts, especially pie charts.'], ['Görsel kullanma, özellikle grafik.', 'No visuals, in particular no chart.'],
    ['Grafik eklemeye gerek yok.', 'There is no need to add a chart.'], ['Slayta tablo koyma.', 'Never put a table on the slide.'], ['Pasta grafiği kullanma.', 'Avoid a pie chart.'],
    ['Fotoğraf ve grafik kullanma.', 'Skip photos and charts.'], ['KPI kutusu kullanma.', 'Avoid KPI boxes.']].forEach(([tr, en]) => {
    assert.deepEqual(V(tr), [], tr); assert.deepEqual(V(en), [], en); });
  [['Jargon kullanma, bir karşılaştırma tablosu lütfen.', 'Avoid jargon, one comparison table please.', ['tablo']], ['Giriş yapma, 2019-2023 gelir için çubuk grafik ekle.', 'Skip the intro, a bar chart for 2019-2023 revenue.', ['grafik']],
    ['Grafik ekle, jargon kullanma.', 'Add a chart, avoid jargon.', ['grafik']], ['Hiç geri dönmeyen müşterilerin grafiğini ekle.', 'Add a chart of customers who never came back.', ['grafik']],
    ['Önlenebilir maliyetlerin tablosunu ekle.', 'Add a table of avoidable costs.', ['tablo']], ['Aylara göre atlanan ödemelerin grafiğini göster.', 'Show a chart of skipped payments by month.', ['grafik']],
    ['Kaçınılacak risklerin grafiğini ekle.', 'Include a chart of risks to avoid.', ['grafik']],
    ['Jargon kullanma, özellikle bir karşılaştırma grafiği ekle.', 'Avoid jargon, especially add a comparison chart.', ['grafik']],
    ['Müşterilerin ödeme adımını ne sıklıkla atladığını gösteren bir grafik ekle.', 'Show a chart of how often customers skip the checkout step.', ['grafik']],
    ['Her süreç adımında kaçınılacak risklerin tablosunu ekle.', 'Add a table of risks to avoid in each process step.', ['tablo']]].forEach(([tr, en, b]) => {
    assert.deepEqual(V(tr), b, tr); assert.deepEqual(V(en), b, en); });
  const M = degis(INK, ' || ((VG_PEKIS.test(c) || VG_PEKIS_SON.test(c)) && !VG_ISTE.test(c))', '');
  const VM = new Function(cut(M, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  assert.deepEqual(VM('Grafik kullanma, özellikle pasta grafiği.'), ['grafik'], 'mutasyon: pekiştirme paylaşılmazsa yasak istek olur');
});
test('I2 mutasyon: virgülden düz bölme (önceki yama) geri konursa I1 yasak listesi istek olur', () => {
  const M = degis(INK, "String(t || '').split(/[.;\\n]+/).forEach(function (cm) { var P = cm.split(','),", "String(t || '').split(/[.;,\\n]+/).forEach(function (cm) { var P = [cm],");
  const V = new Function(cut(M, '  var VG_RET = ', '  var VG_ADIM = ') + ';return vgIstek;')();
  assert.notDeepEqual(V('Grafik, tablo ya da diyagram kullanma.'), [], 'mutasyon TR yasak listesini istek saymalı');
  assert.notDeepEqual(V("Don't use charts, tables or diagrams."), [], 'mutasyon EN yasak listesini istek saymalı');
});
test('I3 tzBol: "-mesine/-masına" ad biçimi olumsuz değil (TR = EN kısalır); "Ramadan" -madan değil', () => {
  [[', bu da elektrik fiyatlarının düşmesine katkı sağladı.', ', which helped electricity prices fall noticeably.'],
    [', böylece şebeke yatırımlarının gelişmesine yol açtı.', ', thereby driving the development of grid investment.'],
    [', bu sayede yerel istihdamın yükselmesine destek oldu.', ', thereby supporting the rise of local employment.'],
    [', bu da bölgesel gelirin artmasına yol açtı.', ', which led to an increase in regional income.']].forEach(([tr, en]) => {
    const a = TZ.tzBol(BAS_TR + tr), b = TZ.tzBol(BAS_EN + en);
    assert.ok(a && a.c === BAS_TR, 'TR ' + tr + ' → ' + JSON.stringify(a)); assert.ok(b && b.c === BAS_EN, 'EN ' + en + ' → ' + JSON.stringify(b)); });
  const a = TZ.tzBol(BAS_TR + ', özellikle Ramazan döneminde talep yükselir.'), b = TZ.tzBol(BAS_EN + ', especially during Ramadan when demand rises.');
  assert.ok(a && b, JSON.stringify({ a, b }));
  /* emir kipi -masın ve -madan (kök ≥ 3) hâlâ olumsuz */
  assert.equal(TZ.tzBol(BAS_TR + ', ayrıca iç bölgelerde yatırım beklemeden kurulmasın.'), null);
  assert.equal(TZ.tzBol(BAS_TR + ', ayrıca izin almadan önce beklemeden başlanmaz.'), null);
});
test('I4 TM_SUREC: TR "X nasıl hazırlanır/hesaplanır/yazılır/seçilir" ↔ EN "How X Is Prepared…" ve "How to X" süreç; "Nasıl Değişir" ↔ "How AI Is Changing Work" değil', () => {
  [['Bütçe Nasıl Hazırlanır', 'How a Budget Is Prepared'], ['Vergi Nasıl Hesaplanır', 'How Tax Is Calculated'], ['İş Planı Nasıl Yazılır', 'How a Business Plan Is Written'],
    ['Hisse Senedi Nasıl Seçilir', 'How Stocks Are Selected'], ['Aşı Nasıl Geliştirilir', 'How Vaccines Are Developed'], ['Bütçe Nasıl Hazırlanır', 'How to Prepare a Budget']].forEach(([tr, en]) => {
    assert.equal(R.TM_SUREC.test(tr), true, tr); assert.equal(R.TM_SUREC.test(en), true, en); });
  [['Pazar Nasıl Değişir', 'How the Market Changed'], ['YZ İşi Nasıl Değiştiriyor', 'How AI Is Changing Work'], ['Rönesans Avrupa’yı Nasıl Değiştirdi', 'How the Renaissance Changed Europe']].forEach(([tr, en]) => {
    assert.equal(R.TM_SUREC.test(tr), false, tr); assert.equal(R.TM_SUREC.test(en), false, en); });
});
test('I5 ON_NEDEN: sıfat "leading/resulting" ↔ "önde gelen/elde edilen" neden değil; "leading to / resulting in" ↔ "yol açtı" neden; ON_OLUMSUZ "Ramadan" olumsuz değil', () => {
  [['Apple önde gelen telefon üreticisidir.', 'Apple is a leading provider of phones.'], ['Elde edilen veriler incelendi.', 'The resulting data were analysed.']].forEach(([tr, en]) => {
    assert.equal(ON.onSay(ON.ON_NEDEN, tr), 0, tr); assert.equal(ON.onSay(ON.ON_NEDEN, en), 0, en); });
  [['Kuraklık kıtlığa yol açtı.', 'The drought resulted in scarcity, leading to higher prices.']].forEach(([tr, en]) => {
    assert.ok(ON.onSay(ON.ON_NEDEN, tr) >= 1, tr); assert.equal(ON.onSay(ON.ON_NEDEN, en), 1, en); });
  assert.equal(ON.onSay(ON.ON_NEDEN, 'The drought resulting in scarcity.'), 1);
  assert.equal(ON.onSay(ON.ON_OLUMSUZ, 'Ramadan sales rose 12%.'), 0); assert.equal(ON.onSay(ON.ON_OLUMSUZ, 'Ramazan satışları %12 arttı.'), 0);
});
test('I6 edFark kapsam: "Her müşteri…" ↔ "Every customer…" iki dilde genişleme; "her yıl/adım/5 yılda" ↔ "every year/step/5 years" değil; EN iyelik "her team" değil', () => {
  const E = new Function(satir(INK, '  var ED_KESIN = ') + '\n' + satir(INK, '  var ED_GENIS = ') + ';return { K: ED_KESIN, G: ED_GENIS };')();
  [['Her müşteri yeni planı tercih ediyor.', 'Every customer prefers the new plan.'], ['Her hasta taramadan yarar görür.', 'Every patient benefits from screening.'],
    ['Her kurum bunu yapar.', 'Every institution does this.']].forEach(([tr, en]) => { assert.equal(E.G.test(tr), true, tr); assert.equal(E.G.test(en), true, en); });
  [['Gelir her yıl arttı.', 'Revenue grew every year.'], ['Her adımda kontrol edilir.', 'Every step is checked.'], ['Her 5 yılda bir plan yenilenir.', 'Every 5 years the plan is revised.'],
    ['Her biri kabul etti.', 'Every one of them agreed.']].forEach(([tr, en]) => { assert.equal(E.G.test(tr), false, tr); assert.equal(E.G.test(en), false, en); });
  ['She thanked her team.', 'Marie Curie won her second Nobel Prize.'].forEach((x) => assert.equal(E.G.test(x), false, x));
});

test('I7 denetim (06.12): ON_NEDEN "bu yüzden/bu sebeple" ↔ "for this reason/as a result/that is why"; ON_KESIN "tümüyle/bütünüyle/tamamıyla" ↔ "fully/totally"; "Sonuç olarak" (özet bağlacı) neden değil', () => {
  [['Bu yüzden fiyatlar yükseldi.', 'For this reason, prices rose.'], ['Fiyat artışı sonucunda talep düştü.', 'As a result of higher prices, demand fell.'], ['Fiyat arttı, bu yüzden talep düştü.', 'That is why demand fell.']]
    .forEach(([tr, en]) => { assert.equal(ON.onSay(ON.ON_NEDEN, tr), 1, tr); assert.equal(ON.onSay(ON.ON_NEDEN, en), 1, en); });
  assert.equal(ON.onSay(ON.ON_NEDEN, 'Sonuç olarak üç bulgu öne çıkıyor.'), ON.onSay(ON.ON_NEDEN, 'In conclusion, three findings stand out.'));
  assert.equal(ON.onSay(ON.ON_NEDEN, 'Sonuç olarak talep düştü.'), ON.onSay(ON.ON_NEDEN, 'As a result, demand fell.'), 'özet bağlacı iki dilde de neden değil');
  const KS = new Function(satir(INK, '  var ID_KAT = ') + '\n' + satir(INK, '  var idKat = ') + '\n' + satir(INK, '  var ON_KESIN = ') + '\n' + satir(INK, '  var onSay = ') + ';return function (t) { return onSay(ON_KESIN, t); };')();
  [['Sistem tümüyle yenilendi.', 'The system was fully renewed.'], ['Süreç bütünüyle otomatik.', 'The process is totally automated.'], ['Plan tamamıyla uygulandı.', 'The plan was completely applied.']]
    .forEach(([tr, en]) => { assert.equal(KS(tr), 1, tr); assert.equal(KS(en), 1, en); });
});
test('I8 denetim (06.12): ED_GENIS "each user"/"everyone"/"everything" ↔ "her kullanıcı"/"herkes" iki dilde kapsam; "each year"/"each other" ↔ "her yıl" değil', () => {
  const E = new Function(satir(INK, '  var ED_KESIN = ') + '\n' + satir(INK, '  var ED_GENIS = ') + ';return { K: ED_KESIN, G: ED_GENIS };')();
  [['Her kullanıcı için ücret sabit.', 'For each user the fee is fixed.'], ['Herkes bu planı kullanıyor.', 'Everyone uses this plan.'], ['Tüm şeyler değişti.', 'Everything changed.']]
    .forEach(([tr, en]) => { assert.equal(E.G.test(tr), true, tr); assert.equal(E.G.test(en), true, en); });
  [['Herkese aynı fiyat uygulanır.', 'Everyone gets the same price.']].forEach(([tr, en]) => { assert.equal(E.G.test(tr), true, tr); assert.equal(E.G.test(en), true, en); });
  [['Gelir her yıl arttı.', 'Revenue grew each year.'], ['Her biri kabul etti.', 'Each of them agreed.'], ['Ekipler birbirine destek verdi.', 'The teams supported each other.']]
    .forEach(([tr, en]) => { assert.equal(E.G.test(tr), false, tr); assert.equal(E.G.test(en), false, en); });
});
test('G1b denetim (06.12): TARIHBAS TR edatlı yıl ↔ EN edatlı yıl aynı (beri/kadar/sonra/önce/itibarıyla ↔ Since/By/After/Before/As of)', () => {
  const T = new RegExp(...(() => { const m = satir(SRV, 'const TARIHBAS = ').match(/^const TARIHBAS = \/(.*)\/(\w*);/); return [m[1], m[2]]; })());
  [["2010'dan beri: ihracat ikiye katlandı", 'Since 2010: exports doubled'], ["2030'a kadar: hedef net sıfır", 'By 2030: net zero target'], ["2008'den sonra: kriz yayıldı", 'After 2008: the crisis spread'],
    ["1990'dan önce: plan yoktu", 'Before 1990: there was no plan'], ['2024 itibarıyla: 40 şube', 'As of 2024: 40 branches'],
    ['2030 yılına kadar: net sıfır', 'By 2030: net zero'], ['2010 yılından beri: ihracat arttı', 'Since 2010: exports rose'], ['2008 sonrası: kriz yayıldı', 'After 2008: the crisis spread'], ['1990 öncesi: plan yoktu', 'Before 1990: no plan']].forEach(([tr, en]) => { assert.equal(T.test(tr), true, tr); assert.equal(T.test(en), true, en); });
  assert.equal(T.test('2010 yılından beri ihracat …: x'), false, 'iki nokta yıldan uzakta');
});

test('L1 denetim (06.12): langOf Türkçe ek sayımında özel adı saymaz (İngilizce satırda Sabancı/Topkapı "tr" yapmaz); Türkçe satır ve Türkçe başlık "tr" kalır', () => {
  const ln = INK.split('\n'), g = (a) => ln.find((l) => l.startsWith(a)); assert.ok(g('  var TRW = ') || INK.includes('TRW'), 'TRW');
  const kaynak = ['  var langOf = function'].map(g).join('\n'), i = INK.indexOf('TRW = '), bas = INK.lastIndexOf('\n', i), son = INK.indexOf('\n', INK.indexOf('ENS = ', i));
  const langOf = new Function(INK.slice(bas, son) + '\n' + kaynak + ';return langOf;')();
  assert.notEqual(langOf('Koç Holding and Sabancı lead the market in Türkiye'), 'tr');
  assert.equal(langOf('Visitors to Topkapı Palace rose in 2023'), 'en');
  ['Ankara’daki yatırımlar arttı', 'Pazar Payı Analizi', 'Rönesans Sanatçıları', 'Kriz Yönetimi Planı'].forEach((t) => assert.equal(langOf(t), 'tr', t));
});

test('L2 denetim (06.12): imUygula model/yerel iş sonuç satırı EN arayüzde çevrilir ("Asetat N:", "metin düzeltildi", "iddia kaynakla uyumlu yazıldı")', () => {
  const tek = cut(INK, '      if (is.tur === \'boyut\')', '    /* #85: her iş kendi yedeğiyle');
  assert.doesNotMatch(tek.replace(/pqT\('[^']*', '[^']*'\)/g, ''), /'Asetat '|: (?:yazı kutusuna|konuyla ilgisiz|notta önceki|kaynakçada olmayan|art arda üç)/, 'tek() içinde çevrilmemiş sonuç satırı kalmadı');
  const l = INK.split('\n').find((x) => x.includes("var u = onUygula(is.P, T, O);")); assert.ok(l);
  assert.match(l, /pqT\('Asetat ', 'Slide '\) \+ \(T\.as \+ 1\)/); assert.match(l, /pqT\('metin düzeltildi', 'the text was fixed'\)/); assert.match(l, /pqT\('iddia kaynakla uyumlu yazıldı', 'the claim was aligned with its source'\)/);
  assert.doesNotMatch(l.replace(/pqT\('[^']*', '[^']*'\)/g, ''), /'(?:Asetat |metin düzeltildi|iddia kaynakla uyumlu yazıldı)/, 'çevrilmemiş Türkçe dize kalmadı');
});

summary();
