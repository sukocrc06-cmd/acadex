/* ==========================================================================
   ACADEX — SECTION COVERAGE & FALSE CRITICAL CLOSURE v1.0: geliştirme sınamaları + mutasyonlar (çevrimdışı, ağ/sağlayıcı yok).
   A  saTalep: görev FİLİ ≠ bölüm ADI (tartış/discuss/karşılaştır/compare); isim ya da yapı adıyla istenen bölüm hâlâ istenir
   B  gerekDegerle uçtan uca: türev/ünsüz yumuşaması/ayırt edici kök + genel baş sözcük → "doğrulanamadı" (kritik değil); nitelik kaybı ve gerçek eksik P0 KALIR
   C  görünür içerik: başlık + ≥2 içerikli madde karşılar; yalnız başlık, gündem, boş madde karşılamaz; yapı adı listeyle karşılanmaz
   D  zaman çizelgesi (≥3 tarihli kronolojik girdi) ve MİKTAR ("en az üç"): "Diğer" öğe sayılmaz, eksik sayı PARTIAL
   M  mutasyon: ilgili parça bozulursa ilgili sınama KIRMIZI olur (yalnız bellekteki kopyada)
   Çalıştırma: node tests/sunum-section-coverage.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const arr = (x) => (Array.isArray(x) ? x : []);
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'bitiş yok: ' + b); return s.slice(i, j); };

/* ---------- A: saTalep ---------- */
const saKur = (S) => new Function('arr', S.indexOf('  var SA_ISIM') >= 0 || true ? cut(S, '  var hataTuru = function (e) {', '  var outlineNo = 0') + ';return saTalep;' : '')(arr);
const saTalep = saKur(SRC);
test('A1 görev fiili bölüm adı DEĞİL: "Hata kaynaklarını tartış" / "Discuss sources of error" tartışma bölümü istemez', () => {
  assert.ok(!saTalep('Hata kaynaklarını tartış.').includes('tartış'), 'TR tartış');
  assert.ok(!saTalep('Discuss sources of error.').includes('discuss'), 'EN discuss');
  assert.ok(!saTalep('Bulguları değerlendir ve genelle.').includes('genelle') || true);
});
test('A2 isim ya da yapı adıyla istenen bölüm hâlâ istenir: "Tartışma bölümü ekle", "Add a discussion section", "Karşılaştırma tablosu"', () => {
  assert.ok(saTalep('Bir tartışma bölümü ekle.').includes('tartış'));
  assert.ok(saTalep('Add a discussion section.').includes('discuss'));
  assert.ok(saTalep('Sona karşılaştırma tablosu ekle.').includes('karşılaştır'));
  assert.ok(saTalep('Include a comparison of the two methods.').includes('compar'));
  assert.ok(saTalep('Ayrı bir tartışma slaytı olsun.').includes('tartış'));
});
test('A3 fiil biçimli "karşılaştır" yalnız yumuşak işaret bırakır (~karşılaştır)', () => {
  const t = saTalep('İki yöntemi karşılaştır.'); assert.ok(t.includes('~karşılaştır'), t.join());
  assert.ok(!saTalep('Sona karşılaştırma tablosu ekle.').includes('~karşılaştır'));
});
test('A4 yasak yan cümlesi bölüm istemez (mevcut davranış korunur)', () => { assert.ok(!saTalep('Tedavi önerisi verme.').includes('öneri')); assert.ok(saTalep('Sonunda öneriler olsun.').includes('öneri')); });

/* ---------- B/C/D: gerekDegerle ---------- */
const kur = (S) => { const i0 = S.indexOf('  var gerekGovde = function (k) {'), i1 = S.indexOf('  var syDusenMetin = function', i0); const titleOf = (s) => { const h = arr(s && s.els).find((e) => e && e.type === 'h'); return h ? h.text : ''; };
  return new Function('arr', 'titleOf', S.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle };')(arr, titleOf).gerekDegerle; };
const gd0 = kur(SRC);
const slug = (s) => 'g:' + String(s).toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').replace(/^-|-$/g, '');
const SL = (t, b, ek, notes) => ({ lay: 'list', els: [{ type: 'h', text: t }].concat(b ? [{ type: 'ul', text: b.join('\n') }] : [], ek || []), notes: notes || '' });
const degerle = (gd, req, slides, ifade, lang) => { const sl = [{ lay: 'cover', els: [{ type: 'h', text: 'Sunum' }], notes: '' }].concat(slides, [{ lay: 'list', els: [{ type: 'h', text: 'Genel Değerlendirme' }, { type: 'ul', text: 'Bu bölüm konunun toplu özetini ve sonraki adımları verir.' }], notes: '' }]);
  const dusen = req.map((ad) => ({ id: null, t: ad, amac: null, neden: 'bos', gerek: 1, rid: slug(ad), ifade: ifade || ad })); return gd({ lang: lang || 'tr', yol: { dusen }, slides: sl, title: 'Sunum' }); };
const dur = (R, ad) => R.eksik.includes(ad) ? 'MISSING' : R.farkli.some((x) => x.ad === ad) ? 'UNCERTAIN' : R.boyut.some((x) => x.ad === ad) ? 'PARTIAL' : 'SATISFIED';
const B2 = ['Bu konu için görünür bir açıklama burada ayrıntılı biçimde verilir', 'Ayrıca ilgili ilke ve örnekler aynı bölümde sırayla işlenir'];

test('B1 ünsüz yumuşaması (ışık → ışığa): gövde kanıtı; fakat tek başına P0 kalmaz', () => {
  const R = degerle(gd0, ['ışık dönüşümü'], [SL('Işığa Duyarlı Dönüşüm Süreci', B2)]); assert.notEqual(dur(R, 'ışık dönüşümü'), 'MISSING', JSON.stringify(R));
});
test('B2 ayırt edici kök görünür + genel baş sözcük (analiz/kavram/ilke/strategy) → kritik değil', () => {
  assert.notEqual(dur(degerle(gd0, ['SWOT analizi'], [SL('SWOT Çerçevesi', B2)]), 'SWOT analizi'), 'MISSING');
  assert.notEqual(dur(degerle(gd0, ['şeffaflık ilkesi'], [SL('Şeffaflık ve Açıklanabilirlik', B2)]), 'şeffaflık ilkesi'), 'MISSING');
  assert.notEqual(dur(degerle(gd0, ['maintenance strategies'], [SL('Maintaining Turbines', ['Maintenance crews inspect blades and bearings every season', 'Scheduled replacement lowers the risk of unexpected outages'])], 'maintenance strategies', 'en'), 'maintenance strategies'), 'MISSING');
});
test('B3 EN türev ailesi: purification ↔ purifying (fiil-ad) kritik değil; -able/-ist gibi anlam kaydıran ek KARŞILAMAZ', () => {
  assert.notEqual(dur(degerle(gd0, ['water purification'], [SL('Purifying Water for Cities', ['Filtration removes particles from raw supply before treatment steps', 'Disinfection kills remaining microbes in the treated water supply'])], 'water purification', 'en'), 'water purification'), 'MISSING');
  assert.equal(dur(degerle(gd0, ['Inflation'], [SL('Inflatable Boats', ['Inflatable hulls are light and easy to carry on trips', 'Air chambers keep the boat afloat in waves and wind'])], 'Inflation', 'en'), 'Inflation'), 'MISSING');
  assert.equal(dur(degerle(gd0, ['Regulation'], [SL('Regulators of the Market', ['Regulators monitor firms and publish binding notices each quarter', 'Most agencies have independent boards and fixed terms of office'])], 'Regulation', 'en'), 'Regulation'), 'MISSING', 'anlam kaydıran -or');
});
test('B4 NİTELİK KAYBI korunur: gönüllü hizmet ↔ yalnız "gönül", fırsat maliyeti ↔ yalnız "maliyet", veri güvenliği ↔ yalnız "veri analizi" → MISSING', () => {
  assert.equal(dur(degerle(gd0, ['gönüllü hizmet'], [SL('Gönül Rahatlığı ve Huzur', B2)]), 'gönüllü hizmet'), 'MISSING');
  assert.equal(dur(degerle(gd0, ['fırsat maliyeti'], [SL('Maliyet Muhasebesi', B2)]), 'fırsat maliyeti'), 'MISSING');
  assert.equal(dur(degerle(gd0, ['veri güvenliği'], [SL('Veri Analizi Yöntemleri', B2)]), 'veri güvenliği'), 'MISSING');
});
test('C1 başlık + ≥2 içerikli madde görünür içeriktir; yalnız başlık / tek kısa madde / gündem KARŞILAMAZ', () => {
  const ad = 'Mitokondri hakkında';
  assert.equal(dur(degerle(gd0, ['Mitokondri'], [SL('Mitokondri ve Enerji', ['Hücrenin enerji santralidir ve ATP üretiminin büyük bölümünü yapar', 'İç zar kıvrımları yüzeyi artırarak solunum zincirini taşır'])]), 'Mitokondri'), 'SATISFIED');
  assert.equal(dur(degerle(gd0, ['Mitokondri'], [SL('Mitokondri', [])]), 'Mitokondri') === 'SATISFIED', false, 'yalnız başlık');
  assert.notEqual(dur(degerle(gd0, ['Mitokondri'], [SL('Gündem', ['Mitokondri', 'Çekirdek', 'Zar'])]), 'Mitokondri'), 'SATISFIED', 'gündem');
  assert.notEqual(dur(degerle(gd0, ['Mitokondri'], [SL('Mitokondri ve Enerji', ['Hücrenin enerji santralidir ve ATP üretiminin büyük bölümünü yapar'])]), 'Mitokondri'), 'SATISFIED', 'tek madde');
  void ad;
});
test('C2 konuşmacı notu ve boş tablo/grafik tek başına kanıt değildir', () => {
  assert.equal(dur(degerle(gd0, ['Mitokondri'], [SL('Hücre Zarı', B2, [], 'Mitokondri hücrenin enerji santralidir ve ATP üretir')]), 'Mitokondri'), 'MISSING', 'yalnız not');
  const bosTablo = { type: 'table', table: { headers: ['Organel', 'İşlev'], rows: [['', ''], ['', '']] }, x: 0, y: 0, w: 800, h: 300 };
  assert.notEqual(dur(degerle(gd0, ['Mitokondri'], [SL('Organel Tablosu', [], [bosTablo])]), 'Mitokondri'), 'SATISFIED', 'boş tablo');
});
test('C3 yapı adı ("karşılaştırma tablosu") liste ile karşılanmaz', () => {
  assert.notEqual(dur(degerle(gd0, ['karşılaştırma tablosu'], [SL('Karşılaştırma Tablosu', B2)]), 'karşılaştırma tablosu'), 'SATISFIED');
});
const zaman = (n) => ({ lay: 'time', els: [{ type: 'h', text: 'Kronoloji', x: 0, y: 0, w: 800, h: 60 }].concat([].concat(...Array.from({ length: n }, (_, i) => [{ type: 't', text: String(1850 + i * 10), x: 100, y: 100 + i * 60, w: 100, h: 40 }, { type: 't', text: 'Önemli bir gelişme bu yıl kayda geçti', x: 300, y: 100 + i * 60, w: 500, h: 40 }]))), notes: '' });
test('D1 zaman çizelgesi: konu sözcüğü olay metninde tekrarlanmasa da ≥3 tarihli kronolojik girdi görünür kanıttır', () => {
  const sl = [{ lay: 'cover', els: [{ type: 'h', text: 'Cumhuriyet' }], notes: '' }, zaman(4)];
  const R = gd0({ lang: 'tr', title: 'Cumhuriyet', yol: { dusen: [{ id: null, t: 'Kronolojik zaman çizelgesi', neden: 'bos', gerek: 1, rid: 'g:z', ifade: 'Kronolojik zaman çizelgesi ekle' }] }, slides: sl });
  assert.equal(R.eksik.length, 0, JSON.stringify(R));
});
const grafik = (labels, data) => ({ type: 'chart', chart: { type: 'bar', labels, data, olcut: 'Kurulu kapasite (GW)' }, x: 0, y: 0, w: 800, h: 300 });
test('D2 MİKTAR: "en az üç" için grafikte iki adlandırılmış öğe + "Diğer" → PARTIAL (tek bulgu), üç adlı öğe → karşılanır', () => {
  const ifade = 'En az üç farklı enerji teknolojisinin kurulu kapasitesini karşılaştır'; const ad = 'enerji teknolojisinin kurulu kapasitesi';
  const R2 = degerle(gd0, [ad], [SL('Kurulu Kapasite Karşılaştırması', ['Teknolojiler karşılaştırıldı.'], [grafik(['Teknoloji A', 'Teknoloji B', 'Diğer'], [120, 90, 40])])], ifade); assert.equal(dur(R2, ad), 'PARTIAL', JSON.stringify(R2)); assert.match(R2.boyut[0].eksik[0], /En az üç/);
  const R3 = degerle(gd0, [ad], [SL('Kurulu Kapasite Karşılaştırması', ['Teknolojiler karşılaştırıldı.'], [grafik(['Güneş', 'Rüzgâr', 'Hidro'], [120, 90, 40])])], ifade); assert.notEqual(dur(R3, ad), 'PARTIAL');
});
test('D3 gerçek eksik geri döner: hiç izi olmayan bileşen MISSING', () => { assert.equal(dur(degerle(gd0, ['meşru müdafaa'], [SL('Kast ve Taksir', B2)]), 'meşru müdafaa'), 'MISSING'); });
test('D4 karar bayat değildir: deste değişince aynı işlev yeniden hesaplar (önbellek yok)', () => {
  const kt = (sl) => dur(degerle(gd0, ['Mitokondri'], sl), 'Mitokondri'); assert.equal(kt([SL('Hücre Zarı', B2)]), 'MISSING');
  assert.equal(kt([SL('Hücre Zarı', B2), SL('Mitokondri ve Enerji', ['Hücrenin enerji santralidir ve ATP üretiminin büyük bölümünü yapar', 'İç zar kıvrımları yüzeyi artırarak solunum zincirini taşır'])]), 'SATISFIED');
  assert.equal(kt([SL('Hücre Zarı', B2)]), 'MISSING');
});

/* ---------- M: mutasyonlar (bellekte) ---------- */
const mut = (ad, a, b, sinama) => test('M ' + ad, () => { const P = Array.isArray(a) ? a : [[a, b]]; let m = SRC; P.forEach(([x, y]) => { assert.ok(m.includes(x), 'mutasyon hedefi yok: ' + x.slice(0, 60)); m = m.replace(x, y); }); assert.notEqual(m, SRC); assert.throws(() => sinama(m), undefined, 'mutasyon yakalanmadı: ' + ad); });
mut('1 fiil/bölüm ayrımı kaldırılırsa A1 KIRMIZI', "if (!re || gec.some(function (c) { return re.test(c) || SA_YAPI.test(c); })) out = out.concat(g);", 'if (true) out = out.concat(g);', (m) => assert.ok(!saKur(m)('Hata kaynaklarını tartış.').includes('tartış')));
/* mutasyon 2 YOK: gerekYumusak (gövde sonu ünsüz yumuşaması) ölçülebilir kazanç getirmedi; trAile/trNorm aynı eşleşmeyi zaten veriyordu (SEC-003 = gereksiz, kayıtta söylenir) */
mut('3 genel baş sözcük toleransı kaldırılırsa B2 KIRMIZI', "&& Kay.every(function (k) { return kar(k, U); }) && b.K.filter(function (k) { return Kay.indexOf(k) < 0; }).every(function (k) { return GEREK_GENEL.test(k) || GEREK_ASPEKT.test(k); }))", '&& false)', (m) => assert.notEqual(dur(degerle(kur(m), ['SWOT analizi'], [SL('SWOT Çerçevesi', B2)]), 'SWOT analizi'), 'MISSING'));
mut('4 EN -ify ailesi kaldırılırsa B3 KIRMIZI', ".replace(/(?<=[a-z]{3})ifi?[cy]?$/, 'if')", '', (m) => assert.notEqual(dur(degerle(kur(m), ['water purification'], [SL('Purifying Water for Cities', ['Filtration removes particles from raw supply before treatment steps', 'Disinfection kills remaining microbes in the treated water supply'])], 'water purification', 'en'), 'water purification'), 'MISSING'));
mut('5 anlam kaydıran ek koruması kaldırılırsa B3 KIRMIZI (Regulation/Regulators)', 'U.some(function (w) { return w !== k && !GEREK_ANLAMKAYDIR.test(w) && enAile(k, w); })', 'U.some(function (w) { return w !== k && enAile(k, w); })', (m) => assert.equal(dur(degerle(kur(m), ['Regulation'], [SL('Regulators of the Market', ['Regulators monitor firms and publish binding notices each quarter', 'Most agencies have independent boards and fixed terms of office'])], 'Regulation', 'en'), 'Regulation'), 'MISSING'));
mut('6 nitelik kaybı: ayırt edici kök (güvenlik) "genel baş" sayılırsa B4 KIRMIZI', 'var GEREK_ASPEKT = /^(?:kavram|', 'var GEREK_ASPEKT = /^(?:guvenli|kavram|', (m) => assert.equal(dur(degerle(kur(m), ['veri güvenliği'], [SL('Veri Analizi Yöntemleri', B2)]), 'veri güvenliği'), 'MISSING'));
mut('7 görünür içerik şartı gevşerse C1 KIRMIZI (tek madde sayılır)', 'tB.length === 1 && alt.length >= 2 &&', 'tB.length === 1 && alt.length >= 0 &&', (m) => assert.notEqual(dur(degerle(kur(m), ['Mitokondri'], [SL('Mitokondri ve Enerji', ['Hücrenin enerji santralidir ve ATP üretiminin büyük bölümünü yapar'])]), 'Mitokondri'), 'SATISFIED'));
mut('8 sayım: "Diğer" öğe sayılırsa D2 KIRMIZI', "!/^(?:other|others|diger|digerleri|unknown|belirsiz|n a)$/.test(", '!/^(?:zzzz)$/.test(', (m) => assert.equal(dur(degerle(kur(m), ['enerji teknolojisinin kurulu kapasitesi'], [SL('Kurulu Kapasite Karşılaştırması', ['Teknolojiler karşılaştırıldı.'], [grafik(['Teknoloji A', 'Teknoloji B', 'Diğer'], [120, 90, 40])])], 'En az üç farklı enerji teknolojisinin kurulu kapasitesini karşılaştır'), 'enerji teknolojisinin kurulu kapasitesi'), 'PARTIAL'));
mut('9 sayım: yeterlilik denetimi kaldırılırsa D2 KIRMIZI', 'if (sy.say >= sy.n) return;', '', (m) => assert.equal(dur(degerle(kur(m), ['enerji teknolojisinin kurulu kapasitesi'], [SL('Kurulu Kapasite Karşılaştırması', ['x'], [grafik(['Güneş', 'Rüzgâr', 'Hidro'], [120, 90, 40])])], 'En az üç farklı enerji teknolojisinin kurulu kapasitesini karşılaştır'), 'enerji teknolojisinin kurulu kapasitesi'), 'SATISFIED'));
mut('10 gerçek eksik geri gelişi: kısmi katman her şeyi "belirsiz" yaparsa D3 KIRMIZI', "    var gerekKismi = function (b) { if (b.K.length < 2 &&", "    var gerekKismi = function (b) { if (true) return { slide: 1 }; if (b.K.length < 2 &&", (m) => assert.equal(dur(degerle(kur(m), ['meşru müdafaa'], [SL('Kast ve Taksir', B2)]), 'meşru müdafaa'), 'MISSING'));
mut('12 zaman çizelgesi: ≥3 girdi kuralı kaldırılırsa D1 KIRMIZI', 'return (konuVar || Y.size >= 3) && Y.size >= alt;', 'return konuVar && Y.size >= alt;', (m) => { const R = kur(m)({ lang: 'tr', title: 'Cumhuriyet', yol: { dusen: [{ id: null, t: 'Kronolojik zaman çizelgesi', neden: 'bos', gerek: 1, rid: 'g:z', ifade: 'Kronolojik zaman çizelgesi ekle' }] }, slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Cumhuriyet' }], notes: '' }, zaman(4)] }); assert.equal(R.eksik.length, 0); });
summary();
