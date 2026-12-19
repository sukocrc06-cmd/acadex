/* ==========================================================================
   ACADEX — #93 KALAN K4: ASETAT ROLÜ · BAŞLIK TEKRARI · SIRA/ÖLÇÜ · KIYAS BAĞI · SAHTE ADIM (tests/sunum-93-rol.js)

   NEDEN VAR (07.12.2026): #93 bağımsız denetimi ve canlı v93 desteleri (Güneş, Rönesans, Medical) şu kalan hataları yeniden üretti. Her düzeltme
   js/acadex-ink.js içinde "#93 kalan" işaretlidir; bu dosya gerilemelerini tutar.
     R1  (R2-6) kyYapi (iddia kaydı, kaynak görünümü) ile asetatRol (yoğunluk/QA rolü) gündem başlığında zıt karar veriyordu: "Gündem ve hedefler"
         rolde içerik / kyYapi'de yapısal; "Bugünün gündemi" ikisinde de içerik; "Akış hızı ölçümleri" rolde içerik ama kyYapi'de yapısal (iddia kaydı
         hiç kurulmuyordu). İkisi artık tek tanımı (ROL_GUNDEM) okur.
     R2  baslikTekrar: üst konu ↔ alt konu ("Risk Yönetimi" ↔ "Risk Yönetimi Araçları") "neredeyse aynı başlık" sayılıp silme önerisi alıyordu. Tek
         fazla kök genel değilse (BT_GENEL: Nedir/Overview/Introduction…) çift gövdeyle sınanır.
     R3  sayiSira: "Hasta sayısı 45. en sık…" sıra sayısı sanılıp 45 bütün ölçü ayrıştırıcılarından düşüyordu (A09 ilkesi: ölçü sessizce kaybolmaz).
     R4  bgBulgu (10): "100 MW güneş santrali ve 50 MW batarya depolama …; ortalamanın üzerinde" CLAIM_SCOPE_TOO_BROAD alıyordu; kıyas sözcüğü iki
         değeri birbirine bağlamıyordu.
     R5  spPlanla: sunucu istemi "process" tasarımında her maddeye "Adım n:"/"Step n:" yazdırıyor; koşut maddeler (Güneş 6 teşvik araçları, Rönesans 7
         dönemler) süreç sayılıp kolon başlığı "Adım 1/2" basılıyordu. Önek yalnız gerçek sıra kanıtıyla kalır (spAdimDogrula).
         ÇİZİMDEKİ ÇİFT NUMARA ("01 … Step 1:", VARY 1/2/8/12) bu dosyanın konusu DEĞİL: K6 paketi (siraSade) yapar; burada yalnız karar girdisi.
   Her madde: (1) hata girdisi düzeltilmiş davranışı verir, (2) karşı örnek (doğru pozitif / dokunulmaması gereken) aynı kalır, (3) düzeltme bellekteki
   kaynak kopyasında geri alınınca aynı test düşer (mutasyon, "-M").

   NE SINAMAZ: saf Node dilimleri (ağ, model, Chrome YOK; R5 DZ basımı da Node'da). Fixture'lar sunucu yanıtı TAKLİDİDİR (canlı künyelerden):
   kuralların davranışını kanıtlar, canlı üretim kalitesini KANITLAMAZ.
   Çalıştırma:  node tests/sunum-93-rol.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const txt = (x) => String(x == null ? '' : x).trim();
const FX = (ad) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-93-' + ad + '.json'), 'utf8'));
const ms = (f) => { const t0 = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t0) / 1e6; };

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };

/* ====================================================================== R1: GÜNDEM ROLÜ (kyYapi = asetatRol) ====================================================================== */
/* #49 bloğunun tamamı (kyYapi, asetatRol, ROL_GUNDEM, iddiaKur, kaynakKur aynı dilimde; sunum-kaynak-kayit ile aynı kurulum) */
const KB49 = (src) => cut(src, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const kyKur = (src) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'fitTaban', satir(src, '  var kaynakSatir = function') + '\n' + KB49(src) + ';return { kyYapi, asetatRol, iddiaKur, kaynakKur };')(arr, txt, titleOf, DECOR, kunyeSahibi, null);
const KY = kyKur(ink);
let eid = 0;
const el = (type, o) => Object.assign({ id: 'e' + (++eid), type, x: 0, y: 0, w: 400, h: 80, size: 24, text: '' }, o);
const MADDE = ['Kent içi trafikte ortalama akış hızı saatte 24 km [1]', 'Akşam zirvesinde hız yüzde 30 düşüyor [1]', 'Toplu taşıma şeridi hızı iki katına çıkarıyor [1]'];
const gAs = (t, v) => ({ id: 's' + (++eid), lay: 'list', v: v || 0, bg: 'clear', notes: '', els: [el('h', { text: t, size: 42 }), el('ul', { text: MADDE.join('\n') })] });
const WEB = { tmp: 1, n: 1, tur: 'web', baslik: 'Kent Ulaşım Raporu', url: 'https://ornek.org/ulasim', site: 'ornek.org', apa: 'Örnek (2024).', parca: [{ metin: 'Kent içi trafikte ortalama akış hızı saatte 24 km olarak ölçüldü.', tur: 'pasaj' }] };
const GUNDEM = ['Gündem', 'Agenda', 'İçindekiler', 'Sunum akışı', 'Akış', 'Table of contents', 'Gündem: bugünkü konular', 'Agenda for today', 'Outline of today’s talk', 'Agenda (45 dk)', 'Agenda - today',
  'Bugünün gündemi', 'Bugünkü gündem', 'Today’s agenda', "Today's agenda", "This session's outline", 'Sunumun akışı', 'Gündem ve hedefler', 'Agenda and objectives', 'Outline & goals', 'İçindekiler ve kapsam',
  'Contents at a glance', 'Gündem, hedefler ve kapsam', 'GÜNDEM VE HEDEFLER', 'AGENDA AND OBJECTIVES'];
const ICERIK = ['Akış hızı ölçümleri', 'Agenda 2030 hedefleri', 'Agenda 2030: sürdürülebilir kalkınma hedefleri', 'Outline of the Marshall Plan', 'Contents of the mRNA vaccine', 'Gündem ve enflasyon',
  'Agenda setting theory', 'Agenda-setting theory', 'Akış, hız ve basınç', 'Akış-hız ilişkisi', 'Gündemi belirleyen faktörler', 'Outline and Marshall Plan aid', 'Contents and packaging of the vaccine', 'Gündem maddesi olarak enflasyon',
  'Akış diyagramı ve sipariş süreci', 'Outline and scope of the reform'];
test('R1a (R2-6) başlığın KENDİSİ gündemse (yalın, ayraçlı, sahipli, yapısal eşle bağlaçlı) iki işlev de gündem der; gündem sözcüğüyle BAŞLAYAN içerik başlığı ikisinde de içeriktir (TR = EN)', () => {
  GUNDEM.forEach((t) => { const s = gAs(t); assert.equal(KY.asetatRol(s), 'agenda', 'rol: ' + t); assert.equal(KY.kyYapi(s), true, 'kyYapi: ' + t); });
  ICERIK.forEach((t) => { const s = gAs(t); assert.equal(KY.asetatRol(s), 'content', 'rol: ' + t); assert.equal(KY.kyYapi(s), false, 'kyYapi: ' + t); });
});
test('R1b iki işlev HİÇBİR başlıkta ayrışmaz; v=10 (gündem kurgusu), kapak, kapanış ve kaynakça yine yapısal; 20 kB tek sözcük hızlı', () => {
  GUNDEM.concat(ICERIK).forEach((t) => { const s = gAs(t); assert.equal(KY.asetatRol(s) === 'agenda', KY.kyYapi(s), 'ayrıştı: ' + t); });
  assert.equal(KY.kyYapi(gAs('Bugün konuşacaklarımız', 10)), true); assert.equal(KY.asetatRol(gAs('Bugün konuşacaklarımız', 10)), 'agenda');
  [['cover', 'cover'], ['end', 'closing'], ['refs', 'references']].forEach(([lay, rol]) => { const s = { id: 'x', lay, els: [el('h', { text: 'Kaynakça' })] }; assert.equal(KY.kyYapi(s), true, lay); assert.equal(KY.asetatRol(s), rol, lay); });
  assert.ok(ms(() => { KY.kyYapi(gAs('Gündem ' + 'a'.repeat(20000))); KY.kyYapi(gAs('Gündem ve ' + 'hedefler, '.repeat(2000))); }) < 50, '20 kB');
});
test('R1c sonuç: içerik asetatı "Akış hızı ölçümleri" artık iddia kaydı alır (kanıt kontrolüne girer); sahipli gündem "Bugünün gündemi" almaz', () => {
  const H = KY.kaynakKur([], [WEB]).harita, serit = (t) => ({ t, k: 'list', b: MADDE.slice(), src: [1], pv: [[{ id: 1, p: 0, rol: 'aday' }], [], []] });
  assert.equal(KY.iddiaKur(gAs('Akış hızı ölçümleri'), serit('Akış hızı ölçümleri'), H), 3, 'içerik: üç madde, üç iddia');
  assert.equal(KY.iddiaKur(gAs('Bugünün gündemi'), serit('Bugünün gündemi'), H), 0, 'gündem: iddia yok');
});
test('R1-M mutasyon: kyYapi eski önek kalıbına dönerse iki işlev yeniden ayrışır ve "Akış hızı…" iddia kaydını kaybeder; asetatRol eski kalıbına dönerse "Gündem ve hedefler" yeniden içerik olur', () => {
  const ESKI_KY = "/^(gündem|[iİ]çindekiler|akış|sunum akışı|agenda|outline|contents)(?![\\p{L}\\p{N}])/iu.test(String(titleOf(sl) || '').trim())";
  const M1 = kyKur(degis(ink, [["(sl.v || 0) === 10 || ROL_GUNDEM.test(String(titleOf(sl) || '').trim()))); };", "(sl.v || 0) === 10 || " + ESKI_KY + ")); };"]]));
  assert.ok(['Gündem ve enflasyon', 'Akış hızı ölçümleri', 'Agenda setting theory', 'Bugünün gündemi'].every((t) => M1.kyYapi(gAs(t)) !== (M1.asetatRol(gAs(t)) === 'agenda')), 'eski kyYapi: rol ile ayrışır');
  const H = M1.kaynakKur([], [WEB]).harita; assert.equal(M1.iddiaKur(gAs('Akış hızı ölçümleri'), { t: 'Akış hızı ölçümleri', k: 'list', b: MADDE.slice(), src: [1], pv: [[], [], []] }, H), 0, 'eski: iddia kurulmuyordu');
  const ESKI_ROL = "/^(?:gündem|[iİ]çindekiler|sunum akışı|akış|agenda|outline|contents|table of contents)(?:\\s*$|\\s*[:–—-]|\\s+(?:for today|of (?:the|this|today['’]s) (?:talk|presentation|session|lecture|deck)|bugün))/iu.test(String(titleOf(sl) || '').trim())";
  const M2 = kyKur(degis(ink, [["    if (lay === 'list' && ((sl.v || 0) === 10 || ROL_GUNDEM.test(String(titleOf(sl) || '').trim()))) return 'agenda';", "    if (lay === 'list' && ((sl.v || 0) === 10 || " + ESKI_ROL + ")) return 'agenda';"]]));
  ['Gündem ve hedefler', 'Agenda and objectives', 'Bugünün gündemi', "Today's agenda"].forEach((t) => assert.equal(M2.asetatRol(gAs(t)), 'content', 'eski rol: ' + t));
  assert.equal(KY.asetatRol(gAs('Gündem ve hedefler')), 'agenda');
});

/* ====================================================================== R2: ÜST KONU ↔ ALT KONU BAŞLIĞI ====================================================================== */
const btKur = (src) => new Function('arr', satir(src, '  var normT = ') + '\n' + satir(src, '  var qaKok = ') + '\n' + satir(src, '  var SA_KRITIK = ') + '\n' +
  cut(src, '  var BT_DEVAM = ', '  var flowIssues = function') + ';return { baslikTekrar, btKorunur };')(arr);
const BT = btKur(ink);
const kap = () => ({ k: 'cover', t: 'Kapak', b: [] });
const serit = (t, b, o) => Object.assign({ k: 'list', t, b: b.slice() }, o || {});
const tekrar = (M, S) => M.baslikTekrar(S, S.map((_, i) => i).filter((i) => !/^(cover|end|refs)$/.test(S[i].k)));
const G1 = ['Battery storage smooths the evening demand peak for the regional grid operator', 'Lithium iron phosphate cells dominate new utility scale storage projects', 'Capacity payments reward plants that remain available during scarcity hours'];
const G2 = ['Hedging with futures contracts limits exposure to sudden commodity price swings', 'Insurance transfers catastrophic losses to specialised underwriters and reinsurers', 'Diversified suppliers reduce dependence on a single critical vendor in crises'];
const ALT = [['Risk Yönetimi', 'Risk Yönetimi Araçları'], ['Risk Yönetimi Araçları', 'Risk Yönetimi'], ['Pazarlama Stratejisi', 'Pazarlama Stratejisi Uygulamaları'], ['Yenilenebilir Enerji', 'Yenilenebilir Enerji Kaynakları'],
  ['Marketing Strategy', 'Marketing Strategy Metrics'], ['Digital Marketing', 'Digital Marketing Metrics'], ['Supply Chain', 'Supply Chain Risks'], ['Supply Chain Risks', 'Supply Chain']];
const GENEL = [['Tedarik Zinciri', 'Tedarik Zinciri Nedir'], ['Risk Yönetimi', 'Risk Yönetimi: Genel'], ['Storage Market', 'Storage Market Overview'], ['Risk Management', 'Introduction to Risk Management'],
  ['RISK MANAGEMENT', 'RISK MANAGEMENT INTRODUCTION'], ['Risk Management Basics', 'Risk Management'], ['Supply Chain', 'Supply Chain Explained'], ['Pazar Büyüklüğü ve Trendler', 'Pazar Büyüklüğü ve Trendleri'], ['Storage Market Overview', 'Storage Market Overview']];
test('R2a alt konu TR = EN, iki sırada: tek fazla kök yeni konu açıyorsa "neredeyse aynı başlık" DEĞİL; gövde farklıysa bulgu yok, gövde aynıysa "govde" (gerçek tekrar yine yakalanır)', () => {
  ALT.forEach(([a, b]) => { assert.deepEqual(tekrar(BT, [kap(), serit(a, G1), serit(b, G2)]), [], a + ' / ' + b); assert.deepEqual(tekrar(BT, [kap(), serit(a, G1), serit(b, G1.slice().reverse())]), [{ i: 2, j: 1, tur: 'govde' }], 'aynı gövde: ' + a + ' / ' + b); });
});
test('R2b karşı örnek: genel ek (Nedir/Genel/Overview/Introduction/Basics/Explained; büyük harfte TR küçültme "ıntro"), çekim farkı ve birebir aynı başlık "baslik" kalır; tek ortak köklü çift ("Marketing" ↔ "Marketing Metrics") eskisi gibi bulgu almaz', () => {
  GENEL.forEach(([a, b]) => assert.deepEqual(tekrar(BT, [kap(), serit(a, G1), serit(b, G2)]), [{ i: 2, j: 1, tur: 'baslik' }], a + ' / ' + b));
  assert.deepEqual(tekrar(BT, [kap(), serit('Marketing', G1), serit('Marketing Metrics', G2)]), []);
});
test('R2-M mutasyon: alt konu satırı kalkınca "Risk Yönetimi" ↔ "Risk Yönetimi Araçları" yeniden "baslik"; BT_GENEL TR küçük harfi ("ıntro") tanımazsa "Introduction to …" alt konu sanılır', () => {
  const satirA = ink.split('\n').find((l) => l.includes('!BT_GENEL.test(')); assert.ok(satirA, 'alt konu satırı');
  const M1 = btKur(degis(ink, [[satirA + '\n', '']]));
  ALT.forEach(([a, b]) => assert.deepEqual(tekrar(M1, [kap(), serit(a, G1), serit(b, G2)]), [{ i: 2, j: 1, tur: 'baslik' }], a));
  const M2 = btKur(degis(ink, [['|[iı]ntro|', '|intro|']]));
  assert.deepEqual(tekrar(M2, [kap(), serit('Risk Management', G1), serit('Introduction to Risk Management', G2)]), [], 'mutant: ıntro genel sayılmaz');
  assert.deepEqual(tekrar(BT, [kap(), serit('Risk Management', G1), serit('Introduction to Risk Management', G2)]), [{ i: 2, j: 1, tur: 'baslik' }]);
});

/* ====================================================================== R3 + R4: SAYI DİLİMLERİ (tests/sunum-93-sayi.js ile aynı kurulum) ====================================================================== */
const ICERIKK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');      /* sayiSira + sayiKimlik + sayiDiz */
const ED = satir(ink, '  var ATIF_RE = ') + '\n' + satir(ink, '  var atifNo = function') + '\n' + cut(ink, '  var ED_GETIRI = ', '  var edP0 = ');
const BUYUK = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  var QA_KRITIK = ');      /* bvBulgu, kbBulgu, bgBulgu */
const KAD = ['bvKur', 'bvBulgu', 'kbBulgu', 'bgBulgu', 'bvSayilar'];
const kur = (o) => { o = o || {}; return new Function('arr', 'txt', 'ICERIK', 'titleOf', 'deck', (o.sk || SK) + SA + ED + (o.buyuk || BUYUK) + ';return {' + KAD.join(',') + '};')(arr, txt, ICERIKK, titleOf, null); };
const K = kur();
const BVM = satir(ink, '  var bvM = function');
const IB50 = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') + satir(ink, '  var bvK = function') + '\n' + BVM + '\n' + cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const kur50 = (ib) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB49(ink) + (ib || IB50) + ';return { sayiCoz };')(arr, txt, titleOf, DECOR, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t == null ? '' : t), {});
const C = kur50();
const GP = ink.split('\n'), gpi = GP.findIndex((l) => l.startsWith('  var gpOlcumSay = function'));
const kurP = (sk) => new Function((sk || SK) + BVM + '\n' + cut(ink, '  var bvSayilar = function (t, kural) {', '  var bvBirim = ') + cut(ink, '  var vtSayi = function', '  var vtBaslik = ') + satir(ink, '  var ON_ATIF = ') + '\n' + satir(ink, '  var onSayilar = function') + '\n' +
  cut(ink, '  var onDegerler = function', '  var onTip = ') + satir(ink, '  var numKey = function') + '\n' + GP[gpi] + '\n' + GP[gpi + 1] + '\n' + satir(ink, '  var UY_SIRA = ') + '\n' + satir(ink, '  var uyTemiz = function') + '\n' + satir(ink, '  var uySayili = function') + '\n' +
  cut(ink, '  var SY_SAYI = ', '  var kararSabit = ') + '\nreturn { sayiDiz, sayiSira, bvSayilar, onSayilar, onDegerler, gpOlcumSay, uySayili };')();
const P = kurP();
const sayilar = (t) => ({ diz: P.sayiDiz(t).map((x) => Number(String(x.ham).replace(',', '.'))), coz: C.sayiCoz(t).filter((o) => o.tur !== 'tarih' && o.tur !== 'yil').map((o) => (o.deger != null ? o.deger : o.alt + '..' + o.ust)), bv: P.bvSayilar(t).filter((x) => !x.yil).map((x) => x.v), gp: P.gpOlcumSay(t), uy: P.uySayili(t) });
const olcuYok = (t) => { const s = sayilar(t); assert.deepEqual([s.diz, s.coz, s.bv, s.gp, s.uy], [[], [], [], 0, false], 'sıra kalmalı: ' + t + ' → ' + JSON.stringify(s)); };

/* ---------- R3: nicelik adı + "45. en sık" ---------- */
const NICEL = [['Hasta sayısı 45. en sık görülen tanı grubu solunum yolu enfeksiyonudur', 45], ['Hasta sayısı: 45. en sık tanı grip', 45], ['Hasta sayısı 45. en sık neden kalp yetmezliği', 45],
  ['Hastaneye yatış oranı 12. en sık neden enfeksiyon', 12], ['Toplam 45. en yüksek değer Mart ayında görüldü', 45], ['Pazar payı 3. büyük üretici olarak', 3], ['Hasta sayisi 45. en sik tani', 45]];
const NICEL_EN = [['Patient count: 45. most common diagnosis is influenza', 45], ['Patient count 45. Most common diagnosis is influenza', 45]];
const SIRA = ['Kalp hastalığı ölümlerin 3. en sık nedenidir', 'Kalp hastalığı toplam 3. en sık nedenidir', 'Hasta sayısı açısından 3. en sık sebebi grip', "Avrupa'nın 2. en büyük pazarı", 'Türkiye hasta sayısında 45. sırada',
  'Hasta sayısı 45. sırada yer aldı', 'Ölüm sayısı 2. kez arttı', 'Türkiye toplamda 12. en büyük ihracatçı', "3'üncü büyük üretici", 'Patient count was 45th most common', 'the 2nd largest market', 'ranked 45th by patient count'];
/* gpOlcumSay (görsel planlayıcının ölçüm SAYIMI) kendi ön süzgecinde "45. en"i hâlâ siler: bu paketin dışında bırakıldı (rapor K4 §riskler; sayı
   doğrulamadan saklanmaz, yalnız asetat "veri yüklü" sayımında bir eksik ölçü). Bu yüzden aşağıda gp sınanmaz; davranışı R3c belgeler. */
test('R3a nicelik adı + "45. en sık/yüksek/büyük" ÖLÇÜDÜR: sayı sayiDiz, sayiCoz, bvSayilar ve "sayı iddiası" adında kalır (TR, ASCII yazım; EN zaten ölçü)', () => {
  NICEL.concat(NICEL_EN).forEach(([t, v]) => { const s = sayilar(t); assert.deepEqual([s.diz, s.coz, s.bv, s.uy], [[v], [v], [v], true], t + ' → ' + JSON.stringify(s)); });
});
test('R3c bilinen sınır (düzeltilmedi, belgelenir): görsel planlayıcının ölçüm sayımı "n. Harf" ön süzgeciyle "45. en …"i (TR ve EN) yine saymaz; aynı satırdaki başka ölçü sayılır', () => {
  assert.equal(P.gpOlcumSay(NICEL[0][0]), 0); assert.equal(P.gpOlcumSay('Patient count 45. Most common diagnosis is influenza'), 0);
  assert.equal(P.gpOlcumSay('Hasta sayısı 45. en sık tanı; yatış oranı %12'), 1);
});
test('R3b karşı örnek: açık sıra işareti (sırada, kez, -üncü, 45th, 2nd) ve "en sık … nedeni/sebebi" sıra başı SIRA kalır (ölçü değil); "toplamda" (-da) nicelik adı değildir; 20 kB hızlı', () => {
  SIRA.forEach(olcuYok);
  assert.ok(ms(() => P.sayiDiz('Hasta sayısı ' + 'a'.repeat(20000) + ' 45. en sık')) < 100, '20 kB');
});
test('R3-M mutasyon: nicelik koşulu kalkınca "Hasta sayısı 45. en sık…" yeniden sıra sayılır, 45 üç ayrıştırıcıdan da düşer', () => {
  const M = [[' && !(ID_SIRA_BELIRSIZ.test(sn) && ID_SIRA_NICEL.test(on) && !ID_SIRA_KANIT.test(s.slice(b, b + 60)))', '']], Pm = kurP(degis(SK, M)), Cm = kur50(degis(IB50, M));
  NICEL.forEach(([t]) => { assert.deepEqual(Pm.sayiDiz(t), [], t); assert.deepEqual(Pm.bvSayilar(t).filter((x) => !x.yil), [], t); assert.deepEqual(Cm.sayiCoz(t).filter((o) => o.tur !== 'tarih' && o.tur !== 'yil'), [], t); });
});

/* ---------- R4: kıyas iki değeri bağlamalı ---------- */
const kay = (L) => arr(L).map((m, i) => ({ sid: 'k' + (i + 1), n: i + 1, baslik: 'Kaynak ' + (i + 1), url: 'https://ornek.org/' + (i + 1), parca: [{ pid: 'p' + (i + 1), metin: m }] }));
const deste = (L, lang) => ({ title: 'Deneme', lang: lang || 'tr', updated: Date.UTC(2026, 11, 7), kaynaklar: kay(['Rapor.']), slides: [
  { id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }] }, { id: 's2', lay: 'list', notes: '', els: [{ id: 'e1', type: 'h', text: 'Proje' }, { id: 'e2', type: 'ul', text: L.join('\n') }] }] });
const kapsam = (KK, L, lang) => { const d = deste(L, lang); d.butunluk = KK.bvKur(''); const once = JSON.stringify(d), b = []; KK.bgBulgu(d, b); assert.equal(JSON.stringify(d), once, 'denetim desteyi değiştirmez'); return b.filter((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD'); };
const BAGSIZ = [['tr', 'Depolamalı güneş santrali projesi 100 MW güneş santrali ve 50 MW batarya depolama içeriyor; bölgedeki ortalamanın üzerinde.'],
  ['tr', 'Depolamalı güneş projesi 100 MW güneş santrali ve 50 MW batarya depolama ile ülkedeki en büyük tesislerin iki katından fazla kapasite sunar.'],
  ['tr', 'Depolamalı GES projesinde 100 MW güneş santrali ve 50 MW batarya depolama kapasitesi bulunuyor, bu da önceki projelerden fazla.'],
  ['en', 'The hybrid solar project combines 100 MW of solar PV and 50 MW of battery storage, more than any other plant in the region.'],
  ['en', 'The solar-plus-storage plant pairs 100 MW of solar with 50 MW of battery storage, above the national average.'],
  ['en', 'The solar-plus-storage plant pairs 100 MW of solar with 50 MW of battery storage — more than double the national average.']];
const BAGLI = [['tr', "Önlisans almış 33 GW'lık depolamalı rüzgar ve güneş proje stoğu, 2,1 GW'lık batarya depolama hedefinin oldukça üzerindedir."], ['en', 'The 33 GW pipeline of solar-plus-storage projects far exceeds the 2.1 GW battery storage target.'],
  ['tr', 'Depolamalı güneş projelerinin 100 MW gücü, 50 MW batarya depolama hedefinin iki katı.'], ['tr', 'Depolamalı güneş projeleri 100 MW ile 50 MW batarya depolama hedefinin üzerinde.'],
  ['en', 'At 100 MW, the solar-plus-storage pipeline is more than the 50 MW battery storage capacity.'], ['tr', "Depolamalı güneş projelerinin 100 MW'lık gücü 50 MW'lık batarya depolama hedefini aştı."]];
test('R4a (bgBulgu 10) iki değer "ve/with" ile yan yana sayılıyor, kıyas üçüncü öğeyle (ortalama, başka tesisler, önceki projeler): CLAIM_SCOPE_TOO_BROAD YOK (TR = EN)', () => {
  BAGSIZ.forEach(([lang, t]) => assert.deepEqual(kapsam(K, [t], lang), [], t));
});
test('R4b karşı örnek: kıyas iki değerin ARASINDA ya da ikinci değerden sonra aynı yan cümlede ise bulgu kalır (uyarı, gerekçe aynı); 2×20 kB hızlı', () => {
  BAGLI.forEach(([lang, t]) => { const b = kapsam(K, [t], lang); assert.equal(b.length, 1, t); assert.equal(b[0].severity, 'warning'); assert.match(b[0].why, lang === 'en' ? /different scopes, not directly comparable/ : /kapsam farklı, doğrudan kıyaslanamaz/); });
  assert.ok(ms(() => kapsam(K, ['Depolamalı ' + 'a'.repeat(20000) + ' 100 MW ve 50 MW batarya depolama ' + 'b'.repeat(20000) + ' üzerinde'])) < 200, '2×20 kB');
});
test('R4-M mutasyon: bağ koşulu kalkınca yan yana iki değer yeniden "kapsamı farklı kıyas" bulgusu alır', () => {
  const M = kur({ buyuk: degis(BUYUK, [["(typeof bgKiyasBag !== 'function' || bgKiyasBag(t, kp.depolu, kp.oz))", 'true']]) });
  BAGSIZ.forEach(([lang, t]) => assert.equal(kapsam(M, [t], lang).length, 1, 'mutant: ' + t));
});

/* ====================================================================== R5: SAHTE ADIM ÖNEKİ (karar girdisi) ====================================================================== */
const spKur = (src) => new Function('arr', 'donustur', 'sayiCek', 'tabloGrafik', 'renderMmd', 'curLang',
  satir(src, '  var GUNDEM_RE = ') + '\n' + satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var gpOlcumSay = function', '  var gpSayi = function') +
  cut(src, '  var DUZENLER = [', '  var WF = ') + satir(src, '  var duzenOf = function') + '\n' +
  cut(src, '  var TZ_KART = ', '  var ISTEMCI_SURUM = ') + cut(src, '  var plTemiz = function', '  var fromLegacy = function') + cut(src, '  var TM_SUREC = ', '  var tmTamamla = function') +
  cut(src, '  /* ===================== #91 SEMANTİK PLANLAYICI', '  /* #91 son */') +
  ';return { spPlanla, spDuzen, tmSirali };')(arr, () => null, () => [], () => null, () => Promise.resolve(''), () => 'tr');
const SP = spKur(ink);
const fx93 = (ad, re) => { const x = FX(ad).sunucu.slides.find((s) => re.test(s.title)); assert.ok(x, 'fixture asetatı: ' + re); return serit(x.title, x.bullets, { tz: x.tasarim, rol: x.rol }); };
const SUREC_TR = ['Fotovoltaik olay: Fotonlar yarı iletkende elektronları serbest bırakır.', 'Yük ayrışımı: PN eklemi elektronları tek yöne iter.', 'Akım toplama: Metal kontaklar doğru akımı toplar.', 'Inverter dönüşümü: Doğru akım alternatif akıma çevrilir.'].map((x, i) => 'Adım ' + (i + 1) + ': ' + x);
const SUREC_EN = ['Photon absorption: Photons free electrons in the semiconductor.', 'Charge separation: The PN junction pushes electrons one way.', 'Current collection: Metal contacts collect the direct current.', 'Inverter conversion: Direct current becomes alternating current.'].map((x, i) => 'Step ' + (i + 1) + ': ' + x);
const POLICY = ['Step 1: Legal basis — A 2022 regulation opened existing renewable support to storage plants.', 'Step 2: Revenue floor — A price floor was introduced for storage output.', 'Step 3: Fee exemption — Winning bidders were exempted from transmission fees.'];
const planla = (M, s, en) => { const S = [kap(), s]; M.spPlanla(S, !!en); return S[1]; };
test('R5a sahte adım TR = EN (canlı Güneş 6 YEKDEM teşvikleri, Rönesans 7 dönemler, EN politika araçları): yalnız "Adım/Step n:" öneki düşer, "process" önerisi silinir, süreç akışı seçilmez; etiket + açıklama, sıra, madde sayısı ve paralel diziler aynı', () => {
  [['gunes', /YEKDEM/, false], ['ronesans', /Maniyerizm/, false]].forEach(([ad, re]) => { const s = fx93(ad, re), b0 = s.b.slice(); s.pv = b0.map(() => []); s.warnI = []; const r = planla(SP, s);
    assert.deepEqual(r.b, b0.map((x) => x.replace(/^Adım \d+: /, '')), ad + ': yalnız önek'); assert.equal(r.pv.length, b0.length, ad + ': kanıt dizisi hizalı');
    assert.notEqual(r.tz, 'process', ad); assert.ok(!r.vz, ad); assert.notEqual(SP.spDuzen(r).l, 'süreç akışı', ad); assert.equal(SP.tmSirali(r.b), false, ad); });
  const en = planla(SP, serit('Policy Instruments for Storage', POLICY, { tz: 'process', rol: 'mechanism' }), true);
  assert.deepEqual(en.b, POLICY.map((x) => x.replace(/^Step \d+: /, ''))); assert.notEqual(en.tz, 'process');
  /* büyük harfli "ADIM n:" (TR küçültmesi ı ↔ i) ve küçük harfle başlayan gövde: TR büyük harfi ("İletim"), arayüz dili değil önek sözcüğü belirler */
  const k = planla(SP, serit('Destekler', ['ADIM 1: iletim bedeli muafiyeti tanındı ve yatırımcıya destek sağlandı.', 'ADIM 2: ithalat vergisi kaldırıldı ve maliyet düştü.', 'ADIM 3: ihale süreleri kısaltıldı ve izinler hızlandı.'], { tz: 'process' }), true);
  assert.deepEqual(k.b.map((x) => x.slice(0, 6)), ['İletim', 'İthala', 'İhale ']);
  assert.ok(ms(() => planla(SP, serit('Teşvikler', ['Adım 1: ' + 'a'.repeat(20000), 'Adım 2: b c d e f g', 'Adım 3: c d e f g h']))) < 100, '20 kB tek sözcük');

});
const KARISIK = ['Adım 1: pH değeri kan gazında 7,35 ile 7,45 arasında tutulur.', 'Adım 2: eGFR böbrek işlevinin yaygın göstergesidir.', 'Adım 3: mRNA aşıları hücreye protein tarifini taşır.', 'Adım 4: iPhone verileri uyku süresini kaydeder.'];
test('R5e (#94 RB-07) önek düşerken karışık harfli terim bozulmaz: pH, eGFR, mRNA, iPhone olduğu gibi kalır (basılan = kaydedilen metin); düz küçük harf yine büyür (TR/EN)', () => {
  const s = planla(SP, serit('Klinik ölçümler ve cihazlar', KARISIK, { tz: 'process' }));
  assert.deepEqual(s.b, KARISIK.map((x) => x.replace(/^Adım \d+: /, '')), 'terimler birebir');
  const e = planla(SP, serit('Measures', ['Step 1: pH of arterial blood stays in a narrow band.', 'Step 2: eGFR estimates kidney filtration.', 'Step 3: iOS health records keep nightly sleep duration for each user.'], { tz: 'process' }), true);
  assert.deepEqual(e.b.map((x) => x.split(' ')[0]), ['pH', 'eGFR', 'iOS']);
  const k = planla(SP, serit('Destekler', ['Adım 1: iletim bedeli muafiyeti tanındı ve yatırımcıya destek sağlandı.', 'Adım 2: ithalat vergisi kaldırıldı ve maliyet düştü.', 'Adım 3: ihale süreleri kısaltıldı ve izinler hızlandı.'], { tz: 'process' }), true);
  assert.deepEqual(k.b.map((x) => x.slice(0, 6)), ['İletim', 'İthala', 'İhale '], 'karşı örnek: düz küçük harf büyür');
});
test('R5e-M mutasyon: karışık harf koruması kalkınca "pH" → "PH", "eGFR" → "EGFR", "iPhone" → "İPhone"', () => {
  const M = spKur(degis(ink, [['return /^\\p{Ll}+\\p{Lu}/u.test(y) ? y : y.charAt(0)', 'return y.charAt(0)']]));
  const s = planla(M, serit('Klinik ölçümler ve cihazlar', KARISIK, { tz: 'process' }));
  assert.deepEqual(s.b.map((x) => x.split(' ')[0]), ['PH', 'EGFR', 'MRNA', 'İPhone']);
});
const kalir = (M, t, b, o, en) => { const s = serit(t, b, Object.assign({ tz: 'process' }, o || {})), b0 = s.b.slice(); planla(M, s, en); assert.deepEqual(s.b, b0, t + ' | ' + b0[0]); return s; };
/* yalnız başlık kanıtı: maddeler ad öbeği (eylem adı, emir, fiil yok); sırayı tekil "etki mekanizması" başlığı söyler */
const MEK_AD = ['Adım 1: Beta-1 reseptörü — Kalpte yoğun bulunan ve adrenalinle uyarılan hedef protein.', 'Adım 2: Sinüs düğümü — Kalp hızını belirleyen doğal uyarı merkezi, ilaçla yavaşlar.', 'Adım 3: Kalp debisi — Atım hacmi ile kalp hızının çarpımı, sonuçta azalır.'];
const MEK_AD_EN = ['Step 1: Beta-1 receptor — A heart protein normally stimulated by adrenaline.', 'Step 2: Sinus node — The natural pacemaker that sets heart rate, now slower.', 'Step 3: Cardiac output — Stroke volume times heart rate, which falls.'];
const GERCEK = [['Güneş Pilinin İşleyiş Mekanizması', SUREC_TR], ['How a Photovoltaic Cell Works', SUREC_EN, null, true], ['Güneş Enerjisinin Önemi ve Kapsamı', SUREC_TR, { tz: 'cards' }], ['Why Solar Matters', SUREC_EN, null, true],
  ['Beta Blokerlerin Etki Mekanizması', ['Adım 1: Reseptör bağlanması — İlaç beta-1 reseptörlerine bağlanır ve onları kapatır.', 'Adım 2: Kalp hızında düşüş — Sinüs düğümü daha yavaş uyarı üretir ve hız düşer.', 'Adım 3: Kan basıncında azalma — Kalp debisi azalır ve basınç geriler.']],
  ['Mechanism of Action of Beta Blockers', ['Step 1: Receptor binding — The drug binds beta-1 receptors and blocks them.', 'Step 2: Slower heart rate — The sinus node fires more slowly.', 'Step 3: Lower blood pressure — Cardiac output falls.'], null, true],
  ['Beta Blokerlerin Etki Mekanizması', MEK_AD], ['Mechanism of Action of Beta Blockers', MEK_AD_EN, null, true],
  ['Onboarding', ['Step 1: Download the app from the store', 'Step 2: Verify your identity with a photo', 'Step 3: Fund the account by bank transfer'], null, true],
  ['Application', ['Step 1: First, gather your transcripts and references', 'Step 2: Then fill in the online form carefully', 'Step 3: Finally, attend the interview on campus'], null, true],
  ['Kompost', ['Adım 1: Kahverengi ve yeşil atıklar ayrı kaplarda toplanır', 'Adım 2: Atıklar katmanlar hâlinde kutuya yığılır', 'Adım 3: Yığın haftada bir karıştırılır']],
  ['Kompost', ['Adım 1: Atıkları ayır', 'Adım 2: Katmanlar hâlinde yığ', 'Adım 3: Haftada bir karıştır']],
  ['Başvuru', ['Adım 1: Önce belgeler forma yüklenir', 'Adım 2: Ardından ücret ödenir', 'Adım 3: Son olarak randevuya gidilir']]];
test('R5b karşı örnek: gerçek sıra korunur — başlık süreç/işleyiş/tekil "etki mekanizması" diyor; maddeler emir, zaman bağlacı, edilgen geniş zaman, eylem adı aşama ("Yük ayrışımı", "absorption") ya da kısa yalın emir taşıyor; canlı Medical "Next Steps" tz=process kalır', () => {
  const med = fx93('medical', /Actionable/), m0 = med.b.slice(); planla(SP, med, true); assert.deepEqual(med.b, m0); assert.equal(med.tz, 'process');
  GERCEK.forEach(([t, b, o, en]) => kalir(SP, t, b, o, en));
  assert.equal(kalir(SP, 'Güneş Pilinin İşleyiş Mekanizması', SUREC_TR, { tz: 'list' }).vz, 12, 'işleyiş başlığı: süreç akışı (#91 A1 aynı)');
});
test('R5c dokunulmaz: elle seçim (vz), kurgu, gerekçeli karar (plan.neden), gündem, sırasız/eksik önek, "Phase n" adlı dönemler', () => {
  const g = fx93('gunes', /YEKDEM/).b;
  kalir(SP, 'Teşvikler', g, { vz: 1 }); kalir(SP, 'Teşvikler', g, { kurgu: 1 }); kalir(SP, 'Teşvikler', g, { plan: { neden: 'semantik' } }); kalir(SP, 'Gündem', g);
  kalir(SP, 'Teşvikler', [g[1], g[0], g[2]]); kalir(SP, 'Teşvikler', [g[0], g[1].replace(/^Adım 2: /, ''), g[2]]);
  kalir(SP, 'Clinical trials', ['Phase 1: small safety trial in healthy volunteers', 'Phase 2: dosing and early efficacy in patients', 'Phase 3: large randomised comparison'], null, true);
});

/* ---------- R5 basım (Node): VARY + DZ dilimi (sunum-duzen-zekasi düzeneği); kolon başlığı "Adım 1/2" basılmaz ---------- */
const dzKur = (src) => { let id = 0;
  const E = (type, x, y, w, h, o) => Object.assign({ id: ++id, type, x, y, w, h, text: '', size: 24 }, o);
  const head = (t) => [E('h', 70, 46, 820, 74, { text: t, size: 42 }), E('mark', 70, 118, 190, 16, {})];
  const statsOf = (bb) => (bb || []).map((x) => { const m = String(x).split(' — '); return m.length > 1 ? { value: m[0], label: m[1] } : null; }).filter(Boolean);
  const V = new Function('E', 'head', 'statsOf', 'NAVY', 'BLUE', 'SOFT', 'statBoy', 'arr', 'txt', "var deck = { lang: 'tr' };" + satir(src, '  var ilkBuyuk = function') + '\n' + cut(src, "var TINT = ['#DCE6FF'", '/* ---------- özetten taşınan zenginlik') + ';return { VARY, VSIRA, LAILE };')(
    E, head, statsOf, '#0D1838', '#2F6BFF', '#6A7593', (ss, o) => o[3], arr, txt);
  const LAY = {}; ['list', 'time', 'stat', 'two', 'quote', 'chart', 'table', 'cover', 'end', 'refs'].forEach((k) => { LAY[k] = { f: (t, bb) => head(t).concat([E('ul', 90, 160, 780, 340, { text: arr(bb).join('\n') })]) }; });
  const RET = ";var bas = function (s, kind) { var cx = { heads: s.heads, split: s.split, data: s.data }; cx.v = s.vz && kind === 'list' ? s.vz : vSec(s, kind, kind === 'list' && !tmSirali(arr(s.b))); cx.zorla = !!s.vz; cx.aile = vSay.aile || ''; cx.tek = vSay.tek;" +
    " cx.yedek = s.vz && kind === 'list' ? null : vSay.yedek; vSay.yedek = null; var sl = newSlide(kind, String(s.t).trim(), s.b, cx); DZ.duzelt(kind, sl.v || 0, !!(s.vz && kind === 'list')); if (kind === 'list') vSay.aile = LAILE[sl.v || 0] || ''; return { v: sl.v || 0, sl: sl }; }; return { bas: bas };";
  return new Function('VSIRA', 'VARY', 'LAILE', 'arr', 'LAY', 'uid', satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var tmSirali = function (b) {', '  var tmTekSayi = ') + cut(src, 'var vSay = {}, vSec', "if (mode === 'append') push(); else pushUretim(); var made = strips.map") +
    cut(src, '  var newSlide = function (kind, t, b, c) {', '  /* ---------- rendering ---------- */') + RET)(V.VSIRA, V.VARY, V.LAILE, arr, LAY, () => ++id); };
const basim = (src, M, ad, re, en) => { const s = fx93(ad, re); planla(M, s, en); const r = dzKur(src).bas(s, 'list'); return { v: r.v, yazi: r.sl.els.filter((e) => /^(h|t|ul)$/.test(e.type) && e.text).map((e) => e.text) }; };
test('R5d basım (VARY + DZ, Node): Güneş ve Rönesans asetatında hiçbir görünür yazı "Adım n" ile başlamaz, süreç çeşidi (8/12) seçilmez; Medical gerçek adımları korur', () => {
  [['gunes', /YEKDEM/], ['ronesans', /Maniyerizm/]].forEach(([ad, re]) => { const b = basim(ink, SP, ad, re); assert.ok(![8, 12].includes(b.v), ad + ' v=' + b.v);
    assert.ok(!b.yazi.some((x) => /(?:^|\n)Adım \d/.test(x)), ad + ': ' + JSON.stringify(b.yazi.map((x) => x.slice(0, 20)))); });
  const m = basim(ink, SP, 'medical', /Actionable/, true); assert.ok(m.yazi.some((x) => /(?:^|\n)Step 1\b/.test(x)), 'Medical: gerçek adım');
});
test('R5-M mutasyon: (1) sınama çağrılmazsa Güneş 6 yeniden "Adım n:" + process ve kolon başlığı "Adım 1"; (2) tekil "mekanizma" de silinirse etki mekanizmasının gerçek adımları soyulur; (3) eylem adı kanıtı kalkarsa "Yük ayrışımı/Akım toplama" aşamaları soyulur', () => {
  const src1 = degis(ink, [['var yap = []; arr(S).forEach(function (s) { try { spAdimDogrula(s); }', 'var yap = []; arr(S).forEach(function (s) { try { void s; }']]), M1 = spKur(src1);
  const s = planla(M1, fx93('gunes', /YEKDEM/)); assert.match(s.b[0], /^Adım 1: /); assert.equal(s.tz, 'process');
  assert.ok(basim(src1, M1, 'gunes', /YEKDEM/).yazi.some((x) => /^Adım 1$/.test(x)), 'mutant: kolon başlığı "Adım 1"');
  const M2 = spKur(degis(ink, [['var SP_ADIM_MEK = /mekanizmalar\\p{L}*|mechanisms(?![\\p{L}])/giu;', 'var SP_ADIM_MEK = /mekanizma\\p{L}*|mechanisms?/giu;']]));
  [['Beta Blokerlerin Etki Mekanizması', MEK_AD, false], ['Mechanism of Action of Beta Blockers', MEK_AD_EN, true]].forEach(([t, b, en]) => { const e = serit(t, b, { tz: 'process' }); planla(M2, e, en); assert.notDeepEqual(e.b, b, 'mutant: tekil mekanizma kanıt sayılmaz → soyulur: ' + t); });
  const M3 = spKur(degis(ink, [[' || (etSon && SP_ADIM_EYLEM.test(etSon))', '']]));
  const p = serit('Güneş Enerjisinin Önemi ve Kapsamı', SUREC_TR, { tz: 'cards' }); planla(M3, p); assert.notDeepEqual(p.b, SUREC_TR, 'mutant: eylem adı aşaması soyulur');
});

test('R-AG hiçbir test ağa çıkmadı', () => { assert.equal(AG, 0); });

summary();
