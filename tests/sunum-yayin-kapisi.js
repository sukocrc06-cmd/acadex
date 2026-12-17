/* ==========================================================================
   ACADEX — SUNUM YAYIN KAPISI · ÖLÇÜM KİMLİĞİ · 413/429 TESTLERİ (tests/sunum-yayin-kapisi.js)

   NEDEN VAR (29.11.2026, #72 Phase 16):
     Bağımsız benchmark A'ya 49/100 NOT READY, C'ye 73/100 NOT READY verdi; Acadex QA ikisine 96 ve 92 ile pass:true dedi.
     B, Groq 413 → 413 → 429 zinciriyle (tek araştırmada 3 yazım isteği) 502 oldu. Kök nedenler:
       - puan ile yayın durumu tek alandı: P0 bulgu varken pass:true kaydediliyordu
       - "Kaynak 7" kaynakçada olmadığı hâlde sınanmıyordu; PCI (°C) "%12 soğutma" olunca birim değişimi görülmüyordu
       - C'nin kullanıcı verisinden türetilen 4,74 (= 1185 ÷ 250) "[1]" ile kaynağa bağlanıyordu
       - notta açıkça yasaklanan %70/%30 dağılımı bulgu vermiyordu; istenen 10 / üretilen 7 söylenmiyordu
       - 413'te aynı model aynı büyüklüğe yakın istekle, 429'da küçük modelle yeniden deneniyordu
       - konu alanı 80 harf, sunucu 160'ta sessizce kesiyordu
     Bölümler:
       A  yayın kapısı (yayinKarar / yayinIzin / teknikRapor) — puan ile durum ayrı, P0 → asla pass:true
       B  atıf ve ölçüm kimliği (ykAtif / ykOlcu) — gerçek kaynak: Yüksel & Coşkun Hepcan (2023), DOI 10.25308/aduziraat.1214763
       C  ortak kullanıcı verisi modeli (vtTablo: Markdown/CSV/TSV/düz/JSON/satır içi; sayı biçimleri; türetilmiş değer)
       D  fixture A/B/C + mutasyonlar + temiz desteler (yanlış pozitif yok)
       E  §11 yanlış pozitifler (qaKalite: formül açılışı, %50 = 240→360)
       F  gerçek sunum-research Deno.serve işleyicisi (Groq/Tavily TAKLİT): 413 ≠ 429, en çok 2 yazım isteği, devam paketi, konu 250
       G  arayüz ve kaynak bekçileri (konu sayacı, istek sayısı, kayıt künyesi)
       H  #72-R1: sözel yasak (ykSozKur/ykSoz, yalnız P1) ve formül kaynağı ≠ sayısal veri kaynağı (bvAtifYakin/bvAtifYontem)
     Taklit model kalitesini KANITLAMAZ; canlı Groq/Tavily çağrılmaz.

   Çalıştırma:  node tests/sunum-yayin-kapisi.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const srv = read('supabase/functions/sunum-research/index.ts');
const html = read('dashboard.html');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const FX = (f) => JSON.parse(read('tests/fixtures/' + f + '.json'));

/* ---------- istemci dilimi: #68 BV + #71 VG + #71-R2 GV + #72 kapı ---------- */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return { chartVals };')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const VG = cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */');
const GV = cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */');
const YK = cut(ink, '  var YK_P1 = {', '  var ykBtn = null;');
const ATIF = ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0];
const QK = cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n';
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const yap = (qaIcerik, qaGorsel, win) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ATIF + '\n' + QK + SA + BV + VG + GV + YK +
  ';return { QA_KRITIK, YK_P1, bvKur, bvBulgu, kbBulgu, vgBulgu, gvBulgu, vtTablo, vtSayi, ykAtif, ykOlcu, ykTurev, ykBelirsiz, ykYasak, ykYasakKur, ykSoz, ykSozKur, ykSayi, ykSinif, yayinKarar, yayinIzin, yayinOzet, yayinAciklama, yayinEtiket, yayinParca, yayinSozluk };')(
  arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, qaIcerik, qaGorsel || (() => null), () => 'k', win || {});
/* tam içerik denetimi = qaIcerik'in #68/#69/#71/#72 bölümleri (Acadia puanı ve qaKalite hariç; onlar yalnız info/puan) */
let K = null;
const denetle = (d) => { const b = []; K.bvBulgu(d, b); K.kbBulgu(d, b); K.vgBulgu(d, b); K.gvBulgu(d, b); K.ykAtif(d, b); K.ykOlcu(d, b); K.ykTurev(d, b); K.ykBelirsiz(d, b); K.ykYasak(d, b); K.ykSoz(d, b); return b; };
K = yap((d) => ({ durum: 'passed', bulgu: denetle(d) }));
const kodlar = (b) => b.map((z) => z.code + '@' + z.slide);
const hazirla = (F, not) => { const d = kopya(F.deste); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(not == null ? F.not : not)); return d; };
const TK_TEMIZ = { issues: [] };
const sahteIc = (bulgu, durum) => yap(() => ({ durum: durum || 'passed', bulgu }));

/* ================================ A · YAYIN KAPISI ================================ */
test('A1 (madde 1) P0 bulgu varken pass asla true değil; Acadia puanı 96 olsa da', () => {
  const k = sahteIc([{ code: 'CITATION_REF_MISSING', severity: 'error', slide: 6 }]);
  const d = { slides: [{ lay: 'list', els: [] }], quality: { score: 96, pass: true } };
  const y = k.yayinKarar(d, TK_TEMIZ);
  assert.equal(y.durum, 'not_ready'); assert.equal(y.p0, 1); assert.deepEqual(y.kod.p0, ['CITATION_REF_MISSING']);
  assert.equal(k.yayinIzin({ score: 96, pass: true }, y), false);
  /* her QA_KRITIK kodu tek başına P0 */
  Object.keys(K.QA_KRITIK).forEach((c) => assert.equal(sahteIc([{ code: c, severity: 'warning', slide: 2 }]).yayinKarar(kopya(d), TK_TEMIZ).durum, 'not_ready', c));
});
test('A2 (madde 2) matris: P0 → HAZIR DEĞİL, P1 → İNCELEME, yalnız P2/P3 → UYARILARLA HAZIR, hiç → HAZIR; puan durumu değiştirmez', () => {
  const d = () => ({ slides: [{ lay: 'list', els: [] }] });
  const D = (b, tk) => sahteIc(b).yayinKarar(d(), tk === undefined ? TK_TEMIZ : tk);
  assert.equal(D([{ code: 'UNIT_CHANGED', severity: 'error' }]).durum, 'not_ready');
  assert.equal(D([{ code: 'USER_PROHIBITION_IGNORED', severity: 'warning' }]).durum, 'needs_review');
  assert.equal(D([{ code: 'FILLER_TEXT', severity: 'info' }]).durum, 'ready_warn');
  assert.equal(D([]).durum, 'ready');
  assert.equal(D([], null).durum, 'not_checked', 'teknik denetim yoksa hazır denmez');
  assert.equal(sahteIc([], 'not_checked').yayinKarar(d(), TK_TEMIZ).durum, 'not_checked');
  assert.equal(yap(() => { throw new Error('x'); }).yayinKarar(d(), TK_TEMIZ).durum, 'not_ready', 'denetim çökerse QA_UNREADABLE');
  assert.equal(D([{ code: 'X_GEMINI', severity: 'error' }], TK_TEMIZ).durum, 'not_ready');
  assert.equal(yap(() => ({ durum: 'passed', bulgu: [] }), () => ({ bulgu: [{ code: 'V', severity: 'error' }] })).yayinKarar(d(), TK_TEMIZ).durum, 'needs_review', 'Gemini görsel hatası P1');
  /* puan bağımsız: aynı bulgu, iki farklı puan → aynı durum; düşük puan + bulgu yok → yine hazır (izin puanla ayrıca) */
  const k = sahteIc([]); const y1 = k.yayinKarar(Object.assign(d(), { quality: { score: 40 } }), TK_TEMIZ), y2 = k.yayinKarar(Object.assign(d(), { quality: { score: 99 } }), TK_TEMIZ);
  assert.equal(y1.durum, y2.durum); assert.equal(k.yayinIzin({ score: 40, pass: false }, y1), false); assert.equal(k.yayinIzin({ score: 99, pass: true }, y2), true);
  assert.match(k.yayinAciklama(y1), /Puan yayın durumunu belirlemez\./);
});
test('A3 tek merkez: teknikRapor pass\'i yayinIzin ile yazar, puan aynı kalır; kayıt özeti metin taşımaz', () => {
  const tr = cut(ink, '  var teknikRapor = function (d, tq) {', '\n  };\n');
  assert.match(tr, /r\.score = et\.score; r\.pass = yk \? yayinIzin\(et, yk\) : et\.pass; if \(yk\) r\.yayin = yayinOzet\(yk\);/);
  const oz = K.yayinOzet({ durum: 'not_ready', p0: 1, p1: 0, p2: 0, kod: { p0: ['UNIT_CHANGED'], p1: [] }, eksik: [], sayi: { istek: 10, uret: 7 } });
  assert.deepEqual(Object.keys(oz).sort(), ['durum', 'eksik', 'kod', 'p0', 'p1', 'p2', 'sayi', 'v']);
  /* etkinKalite (puan) değişmedi; görsel/kapı bilgisini okumaz */
  const ek = cut(ink, '  var etkinKalite = function (q, t) {', '\n  };\n'); assert.ok(!/gorsel|yayin/.test(ek));
});

test('A4 #90 çelişkili iddia kapıya girer: güncel #50 kontrolü "contradicted" ise İNCELEME GEREKİR (önce canlı Medical\'de "hazır" denebiliyordu); bayat/hatalı kontrol ve destekli iddia durumu değiştirmez; değer değişmez', () => {
  const yapK = (idK) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window', 'kyKayit', 'idGuncel', 'idK', 'kyYapi',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ATIF + '\n' + QK + SA + BV + VG + GV + YK + ';return { yayinKarar };')(
    arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({ durum: 'passed', bulgu: [] }), () => null, () => 'k', {}, () => ({}), (r) => !r.eski, idK, () => false);
  const d = (iddia) => ({ slides: [{ lay: 'list', els: [{ id: 'u', type: 'ul', text: 'Thyroid cancer incidence tripled', iddia }] }] });
  const R = (k) => ({ cid: 'c1', text: 'x', kontrol: k });
  const D = (iddia, f) => yapK(f || ((r) => r.kontrol)).yayinKarar(d(iddia), TK_TEMIZ);
  const y = D([R({ durum: 'contradicted' })]);
  assert.equal(y.durum, 'needs_review'); assert.deepEqual(y.kod.p1, ['KONTROL_CONTRADICTED']);
  assert.equal(D([R({ durum: 'supported' })]).durum, 'ready');
  assert.equal(D([R({ durum: 'contradicted', hata: 'kota' })]).durum, 'ready', 'sağlayıcı hatası çelişki sayılmaz');
  assert.equal(D([Object.assign(R({ durum: 'contradicted' }), { eski: 1 })]).durum, 'ready', 'bayat kontrol kapıya girmez');
  assert.equal(D([Object.assign(R({ durum: 'contradicted' }), { bayat: 1 })]).durum, 'ready');
  const i0 = [R({ durum: 'contradicted' })], j0 = JSON.stringify(i0); D(i0); assert.equal(JSON.stringify(i0), j0, 'kapı iddiaya dokunmaz');
});

/* ================================ B · ATIF VE ÖLÇÜM KİMLİĞİ ================================ */
const F_A = FX('phase16-A');
test('B1 (madde 3) "Kaynak 7" ve "[7]" kaynakçada yoksa CITATION_REF_MISSING (asetat ve not); kaynakçadaki numara bulgu vermez', () => {
  const d = hazirla(F_A); const b = []; K.ykAtif(d, b);
  const c = b.filter((z) => z.code === 'CITATION_REF_MISSING'); assert.ok(c.length >= 1, kodlar(b).join());
  assert.ok(c.every((z) => z.severity === 'error'));
  assert.ok(K.QA_KRITIK.CITATION_REF_MISSING);
  const refs = arr(d.slides.find((s) => s.lay === 'refs').els).map((e) => e.text || '').join('\n');
  const var1 = Math.max(...(refs.match(/^\[(\d+)\]/gm) || []).map((x) => +x.slice(1, -1)));
  /* yalnız var olan numaraları kullanan deste temiz */
  const t = kopya(d); t.slides.forEach((s) => { arr(s.els).forEach((e) => { if (typeof e.text === 'string' && s.lay !== 'refs') e.text = e.text.replace(/Kaynak \d+(?:\s*[,–-]\s*\d+)*/g, 'Kaynak 1').replace(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g, '[1]'); }); s.notes = String(s.notes || '').replace(/Kaynak \d+(?:\s*[,–-]\s*\d+)*/g, 'Kaynak 1').replace(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g, '[1]'); });
  const b2 = []; K.ykAtif(t, b2); assert.equal(b2.filter((z) => z.code === 'CITATION_REF_MISSING').length, 0, 'en yüksek kaynakça no ' + var1);
  /* yalnız notta geçen numara da yakalanır */
  const n = kopya(t); n.slides[3].notes += ' Ayrıntı Kaynak 9\'da.'; const b3 = []; K.ykAtif(n, b3);
  assert.deepEqual(kodlar(b3.filter((z) => z.code === 'CITATION_REF_MISSING')), ['CITATION_REF_MISSING@4']);
});
/* kaynak parçası: gerçek makale — Karşıyaka, Haziran–Ağustos 2022, Landsat 8 AYS; PCI °C */
const MAKALE = 'Karşıyaka ilçesinde Haziran–Ağustos 2022 dönemine ait Landsat 8 görüntülerinden arazi yüzey sıcaklığı (AYS) hesaplanmıştır. Ortalama maksimum AYS 46,66 °C, ortalama minimum AYS 29,59 °C bulunmuştur. ' +
  'Park soğutma etkisi (PCI) en yüksek 100 m tamponda 1,16 °C, 200 m tamponda 1,42 °C, 300 m tamponda 2,17 °C; en düşük 0,23 °C, 0,14 °C ve 0,17 °C olarak hesaplanmıştır.';
const pciDeste = (satirlar, o) => ({ title: 'Karşıyaka kentsel ısı adası', lang: 'tr', butunluk: Object.assign({}, K.bvKur(F_A.not), o || {}),
  kaynaklar: [{ sid: 'k1', n: 1, url: 'https://dergipark.org.tr/x', baslik: 'Kentsel Yüzey Sıcaklığı ve Mavi-Yeşil Altyapı İlişkisi: Karşıyaka Örneği', apa: 'Yüksel & Coşkun Hepcan (2023)', parca: [{ pid: 'p1', metin: MAKALE }] }],
  slides: [{ id: 's1', lay: 'cover', els: [{ id: 'h', type: 'h', text: 'Karşıyaka kentsel ısı adası' }] },
    { id: 's2', lay: 'list', src: ['k1'], els: [{ id: 'h2', type: 'h', text: 'Soğutma etkisi' }, { id: 'u', type: 'ul', text: satirlar.join('\n'), iddia: satirlar.map((t, i) => ({ cid: 'c' + i, text: t, durum: 'unverified', kanit: [{ sid: 'k1', pid: 'p1', rol: 'aday' }] })) }] },
    { id: 's3', lay: 'refs', els: [{ id: 'r', type: 'ul', text: '[1] Yüksel & Coşkun Hepcan (2023). https://doi.org/10.25308/aduziraat.1214763' }] }] });
test('B2 (madde 4) PCI kaynakta yalnız °C: "%12 soğutma" → UNIT_CHANGED (P0); °C değerleri temiz', () => {
  const b = []; K.ykOlcu(pciDeste(['PCI: 100 m tamponda %12 soğutma [1]', 'PCI: 200 m tamponda %8 soğutma [1]']), b);
  assert.deepEqual(kodlar(b), ['UNIT_CHANGED@2']); assert.match(b[0].why, /soğutma etkisi/); assert.match(b[0].why, /°C/);
  const t = []; K.ykOlcu(pciDeste(['PCI: 100 m tamponda en yüksek 1,16 °C [1]', 'PCI: 200 m tamponda 1,42 °C, 300 m tamponda 2,17 °C [1]', 'En düşük PCI 0,23 / 0,14 / 0,17 °C [1]']), t);
  assert.deepEqual(kodlar(t), []);
});
test('B3 ölçüm kimliği: ortalama maksimum "rekor" diye yazılırsa ya da yüzey ↔ hava karışırsa METRIC_SOURCE_MISMATCH (yalnız uyarı)', () => {
  const b = []; K.ykOlcu(pciDeste(['Karşıyaka\'da ölçülen en yüksek rekor sıcaklık 46,66 °C [1]']), b);
  assert.deepEqual(kodlar(b), ['METRIC_SOURCE_MISMATCH@2']); assert.equal(b[0].severity, 'warning'); assert.ok(!K.QA_KRITIK.METRIC_SOURCE_MISMATCH);
  const h = []; K.ykOlcu(pciDeste(['Hava sıcaklığı ortalama maksimum 46,66 °C [1]']), h); assert.deepEqual(kodlar(h), ['METRIC_SOURCE_MISMATCH@2']);
  const t = []; K.ykOlcu(pciDeste(['Ortalama maksimum arazi yüzey sıcaklığı 46,66 °C, ortalama minimum 29,59 °C [1]']), t); assert.deepEqual(kodlar(t), []);
});
test('B4 UNVERIFIED ≠ CONTRADICTED: ölçüm denetimi iddia durumunu yazmaz, kaynak bağı olmayan satırı çelişki saymaz', () => {
  const d = pciDeste(['PCI: 100 m tamponda %12 soğutma [1]']); const once = JSON.stringify(d); const b = []; K.ykOlcu(d, b);
  assert.equal(JSON.stringify(d), once, 'deste değişmez'); assert.ok(d.slides[1].els[1].iddia.every((r) => r.durum === 'unverified' && !r.kontrol));
  assert.ok(!b.some((z) => /CONTRADICT/.test(z.code)));
});

/* ================================ C · KULLANICI VERİSİ ================================ */
const BIC = {
  md: '| Ölçüt | Q1 | Q2 | Q3 | Q4 |\n|---|---|---|---|---|\n| Gelir (bin USD) | 240 | 275 | 310 | 360 |\n| LTV (USD) | 900 | 980 | 1080 | 1185 |\n| CAC (USD) | 300 | 276 | 270 | 250 |',
  csv: 'Ölçüt,Q1,Q2,Q3,Q4\nGelir (bin USD),240,275,310,360\nLTV (USD),900,980,1080,1185\nCAC (USD),300,276,270,250',
  tsv: 'Ölçüt\tQ1\tQ2\tQ3\tQ4\nGelir (bin USD)\t240\t275\t310\t360\nLTV (USD)\t900\t980\t1080\t1185\nCAC (USD)\t300\t276\t270\t250',
  duz: 'Gelir (bin USD): Q1 240, Q2 275, Q3 310, Q4 360\nLTV (USD): Q1 900, Q2 980, Q3 1080, Q4 1185\nCAC (USD): Q1 300, Q2 276, Q3 270, Q4 250',
  donem: 'Q1: Gelir 240 bin USD, LTV 900 USD, CAC 300 USD\nQ2: Gelir 275 bin USD, LTV 980 USD, CAC 276 USD\nQ3: Gelir 310 bin USD, LTV 1080 USD, CAC 270 USD\nQ4: Gelir 360 bin USD, LTV 1185 USD, CAC 250 USD',
  satir: 'Gelir bin USD 240 / 275 / 310 / 360; LTV USD 900/980/1080/1185; CAC USD 300/276/270/250',
  json: JSON.stringify({ Q1: { 'Gelir (bin USD)': 240, 'LTV (USD)': 900, 'CAC (USD)': 300 }, Q2: { 'Gelir (bin USD)': 275, 'LTV (USD)': 980, 'CAC (USD)': 276 }, Q3: { 'Gelir (bin USD)': 310, 'LTV (USD)': 1080, 'CAC (USD)': 270 }, Q4: { 'Gelir (bin USD)': 360, 'LTV (USD)': 1185, 'CAC (USD)': 250 } }),
};
const kimlik = (t) => { const r = K.bvKur('Kurgusal veri.\n' + t + '\nLTV/CAC formülünü göster.'); return arr(r.seri).map((s) => [String(s.ad).toLowerCase(), arr(s.d).join('|'), String(s.birim || '').toLowerCase()]).sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
test('C1 (madde 5) Markdown, CSV, TSV, düz metin ve JSON aynı veri kimliğine iner (3 seri × Q1–Q4; turev 3 / 3,55 / 4 / 4,74)', () => {
  const ref = kimlik(BIC.md); assert.equal(ref.length, 3, JSON.stringify(ref));
  Object.keys(BIC).forEach((k) => assert.deepEqual(kimlik(BIC[k]), ref, k));
  const r = K.bvKur('Kurgusal veri.\n' + BIC.csv + '\nLTV/CAC formülünü göster.');
  assert.ok(arr(r.turev).length >= 1, JSON.stringify(r.turev));
  const v = [].concat(...arr(r.turev).map((x) => arr(x.d))); assert.equal(r.turev[0].koken, 'turetim'); assert.equal(r.turev[0].kaynak, null);
  [3, 3.55, 4, 4.74].forEach((n) => assert.ok(v.some((x) => Math.abs(+x - n) < 0.006), n + ' ' + JSON.stringify(r.turev)));
});
test('C2 (madde 6) sayı biçimleri: 1.080 · 1,080 · 1.080,50 · 1,080.50 · "240 bin USD"; belirsiz biçim uyarı verir', () => {
  const s = (x, o) => K.vtSayi(x, o);
  assert.equal(s('1.080,50').v, 1080.5); assert.equal(s('1,080.50').v, 1080.5);
  const b = s('240 bin USD'); assert.equal(b.v, 240); assert.match(String(b.birim || b.u || ''), /bin/i);
  /* tek ayraçlı binlik: tablo bağlamında (komşular tam sayı) 1080; bağlam yoksa belirsiz */
  const m = K.bvKur('Kurgusal veri. LTV (USD): Q1 900, Q2 980, Q3 1.080, Q4 1.185');
  const ltv = arr(m.seri).find((x) => /ltv/i.test(x.ad)); assert.deepEqual(arr(ltv && ltv.d).map(Number), [900, 980, 1080, 1185]);
  const c = K.bvKur('Kurgusal veri. LTV (USD): Q1 900, Q2 980, Q3 1,080, Q4 1,185');
  assert.deepEqual(arr(arr(c.seri).find((x) => /ltv/i.test(x.ad)).d).map(Number), [900, 980, 1080, 1185]);
  const u = K.bvKur('Kurgusal veri.\nDeğer: Q1 1.080, Q2 7');      /* belge kuralı yok, komşu bağlam yok: 1080 mi 1,08 mi? sessizce çevrilmez */
  assert.equal(arr(u.seri)[0].d[0], null, 'belirsiz değer okunmaz'); assert.ok(arr(u.belirsiz).length >= 1, JSON.stringify(u));
  const d = { slides: [{ lay: 'cover', els: [] }], butunluk: u }; const bb = []; K.ykBelirsiz(d, bb);
  assert.deepEqual(kodlar(bb), ['AMBIGUOUS_NUMBER@null']); assert.equal(bb[0].severity, 'warning');
});
test('C3 (madde 7) Q1–Q4 eksiksiz: Q4 kesilmez (dört dönem, dört değer her seride)', () => {
  const r = K.bvKur('Kurgusal veri.\n' + BIC.md); assert.equal(arr(r.seri).length, 3); arr(r.seri).forEach((x) => { assert.deepEqual(x.donem, ['Q1', 'Q2', 'Q3', 'Q4'], x.ad); assert.equal(arr(x.d).length, 4, x.ad); assert.ok(arr(x.d).every((v) => typeof v === 'number'), x.ad); });
});
test('C4 köken: türetilmiş 4,74 = 1185 ÷ 250 kaynağa atfedilirse SYNTHETIC_CITED (sentetik destede P0); atıfsız türetim temiz', () => {
  const F = FX('phase16-C'); const d = hazirla(F); const b = []; K.ykTurev(d, b);
  assert.ok(b.some((z) => z.code === 'SYNTHETIC_CITED' && z.slide === 2), kodlar(b).join()); assert.match(b.find((z) => z.code === 'SYNTHETIC_CITED').why, /4,74 = 1185 ÷ 250/);
  const t = kopya(d); t.slides.forEach((s) => arr(s.els).forEach((e) => { if (typeof e.text === 'string') e.text = e.text.replace(/4,74 \[1\]/g, '4,74'); }));
  const b2 = []; K.ykTurev(t, b2); assert.ok(!b2.some((z) => z.slide === 2), kodlar(b2).join());
});

/* ================================ D · FIXTURE + MUTASYON ================================ */
test('D1 fixture A (canlı deste): HAZIR DEĞİL — CITATION_REF_MISSING, UNIT_CHANGED (PCI %), SECTION_DROPPED; istenen 10 / üretilen 9', () => {
  const d = hazirla(F_A); const b = denetle(d), k = kodlar(b);
  ['CITATION_REF_MISSING', 'UNIT_CHANGED', 'SECTION_DROPPED'].forEach((c) => assert.ok(b.some((z) => z.code === c), c + ' ' + k.join()));
  const y = K.yayinKarar(d, TK_TEMIZ); assert.equal(y.durum, 'not_ready'); assert.deepEqual(y.sayi, { istek: 10, uret: 9 });
  assert.equal(K.yayinIzin({ score: 96, pass: true }, y), false, 'canlıda 96 + pass:true idi');
  assert.match(K.yayinAciklama(y), /istenen 10 sayfa, üretilen 9/);
});
test('D2 fixture C (canlı deste): HAZIR DEĞİL — SYNTHETIC_CITED (4,74 [1]); istenen 10 / üretilen 7 açıkça söylenir', () => {
  const F = FX('phase16-C'); const d = hazirla(F); const b = denetle(d);
  assert.ok(b.some((z) => z.code === 'SYNTHETIC_CITED'), kodlar(b).join());
  const y = K.yayinKarar(d, TK_TEMIZ); assert.equal(y.durum, 'not_ready'); assert.deepEqual(y.sayi, { istek: 10, uret: 7 });
  assert.equal(K.yayinIzin({ score: 92, pass: true }, y), false);
});
test('D3 mutasyon A: %70/%30 (notta yasak) → USER_PROHIBITION_IGNORED; %30→%50 hedefi de; Konak → GEO_MISMATCH', () => {
  const yz = K.ykYasakKur(F_A.not); assert.deepEqual(yz, [[70, 30], [30, 50]]);
  const ek = (satir, notu) => { const d = hazirla(F_A); d.slides[3].els.push({ id: 'mx', type: 't', size: 24, text: satir }); if (notu) d.slides[3].notes += ' ' + notu; return d; };
  const b1 = []; K.ykYasak(ek('Sıcak ada %70, soğuk ada %30 paya sahip'), b1); assert.deepEqual(kodlar(b1), ['USER_PROHIBITION_IGNORED@4']);
  const b2 = []; K.ykYasak(ek('Yeşil alan', 'Politika hedefi yeşil alanı %30\'dan %50\'ye çıkarmak.'), b2); assert.deepEqual(kodlar(b2), ['USER_PROHIBITION_IGNORED@4']);
  const b3 = []; K.ykYasak(ek('Yalnız %70 nüfus kentte yaşıyor'), b3); assert.deepEqual(kodlar(b3), [], 'grubun tamamı gerekir');
  const g = pciDeste(['Konak\'ta ortalama maksimum arazi yüzey sıcaklığı 46,66 °C [1]']); const b4 = []; K.bvBulgu(g, b4); assert.ok(b4.some((z) => z.code === 'GEO_MISMATCH' && z.slide === 2), kodlar(b4).join());
  const gt = []; K.bvBulgu(pciDeste(['Karşıyaka\'da ortalama maksimum arazi yüzey sıcaklığı 46,66 °C [1]']), gt); assert.ok(!gt.some((z) => z.code === 'GEO_MISMATCH'));
  assert.equal(K.yayinKarar(ek('Sıcak ada %70, soğuk ada %30'), TK_TEMIZ).durum, 'not_ready');
});
test('D4 mutasyon B: 2015–2025 toplamı (442,2 TWh) yıllık yazılırsa CUMULATIVE_AS_ANNUAL; kapı HAZIR DEĞİL', () => {
  const F = FX('icerik-butunlugu-B'); const d = hazirla(F); const b = denetle(d);
  assert.ok(b.some((z) => z.code === 'CUMULATIVE_AS_ANNUAL'), kodlar(b).join());
  assert.equal(K.yayinKarar(d, TK_TEMIZ).durum, 'not_ready');
});
test('D5 mutasyon B: gerçekleşen kurulu güç "hedef" yazılır / not toplamı yıla taşır → #69 bulguları kapıda P0 ya da P1', () => {
  const F = FX('kanit-butunlugu-B'); const d = hazirla(F); const b = denetle(d); const y = K.yayinKarar(d, TK_TEMIZ);
  assert.ok(b.some((z) => /VALUE_STATUS_CHANGED|NOTES_FACT_CONFLICT|CUMULATIVE_AS_ANNUAL/.test(z.code)), kodlar(b).join());
  assert.equal(y.durum, 'not_ready');
});
test('D6 (madde 15) temiz A: PCI °C, kaynakça numaraları gerçek, bölümler var → P0 yok', () => {
  const b = []; const d = pciDeste(['PCI: 100 m tamponda en yüksek 1,16 °C [1]', 'Ortalama maksimum arazi yüzey sıcaklığı 46,66 °C [1]']);
  K.ykAtif(d, b); K.ykOlcu(d, b); K.ykTurev(d, b); K.ykYasak(d, b);
  assert.deepEqual(kodlar(b), []);
});
test('D7 (madde 15) temiz C: türetilmiş değer atıfsız, kapak sentetik etiketli → SYNTHETIC_CITED / USER_DATA_CITED yok', () => {
  const F = FX('phase16-C'); const d = hazirla(F);
  d.slides.forEach((s) => { arr(s.els).forEach((e) => { if (typeof e.text === 'string' && s.lay !== 'refs') e.text = e.text.replace(/\s*\[\d+\]/g, ''); }); s.notes = String(s.notes || '').replace(/\s*\[\d+\]/g, ''); });
  const b = []; K.ykTurev(d, b); assert.deepEqual(kodlar(b), []);
});
test('D8 (madde 8, 9) istenen/üretilen yalnız yol.tam iken ve fark varsa; zorunlu bölüm düşerse SECTION_DROPPED P0', () => {
  assert.deepEqual(K.ykSayi({ slides: [1, 2, 3], yol: { k: 'research', istek: 10, tam: 1, uret: ['a', 'b', 'c'] } }), { istek: 10, uret: 3 });
  assert.equal(K.ykSayi({ slides: [1], yol: { k: 'research', istek: 3, tam: 1, uret: ['a', 'b', 'c'] } }), null);
  assert.equal(K.ykSayi({ slides: [1], yol: { k: 'research' } }), null);
  assert.ok(K.QA_KRITIK.SECTION_DROPPED);
  const d = hazirla(F_A); assert.ok(denetle(d).some((z) => z.code === 'SECTION_DROPPED' && z.severity === 'error'));
});

/* ================================ E · §11 YANLIŞ POZİTİFLER ================================ */
const titleKey = new Function(ink.match(/  var titleKey = function[^\n]+/)[0] + ';return titleKey;')();
const kunyeSahibi = new Function(ink.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
const kyNorm = new Function(ink.match(/  var kyNorm = function[^\n]+/)[0] + ';return kyNorm;')();
const ANL = cut(ink, '  var qaKok = function', '  /* ---------- PHASE 6: BİRLEŞİK DENETİM');
const QL = new Function('arr', 'titleKey', 'titleOf', 'ICERIK', 'DECOR', 'kunyeSahibi', 'deckKey', 'kyNorm', 'idGuncel', 'kyKayit', ANL + ';return { qaKalite, qkTuret };')(
  arr, titleKey, titleOf, ICERIK, { mark: 1, arrow: 1, rect: 1, ellipse: 1 }, kunyeSahibi, () => 'k', kyNorm, () => false, () => ({}));
let eid = 0;
const AS = (lay, title, satir, o) => Object.assign({ id: 's' + (++eid), lay, els: [{ id: 'e' + (++eid), type: 'h', text: title, size: 42 }].concat(satir.length ? [{ id: 'e' + (++eid), type: 'ul', size: 24, text: satir.join('\n') }] : []) }, o);
const qk = (d) => { const b = []; QL.qaKalite(d, b); return kodlar(b); };
test('E1 (§11) formülle açılan sentetik deste: kullanıcı serisinin adı ilk asetatta → OPENING_OFF_TOPIC yok; konu dışı açılış yine bulunur', () => {
  const sl = [AS('cover', 'Kurgusal SaaS birim ekonomisi', []), AS('list', 'Formül: LTV/CAC', ['LTV/CAC oranı LTV bölü CAC olarak hesaplanır', 'Örnek dönem değerleri tablodadır', 'Kurgusal veriler kullanılmıştır']),
    AS('list', 'Gelir çeyrek seyri', ['Gelir Q1 240, Q4 360 bin USD']), AS('list', 'Maliyet seyri', ['CAC 300 USD\'den 250 USD\'ye indi']), AS('end', 'Teşekkürler', [])];
  const d = { title: 'Kurgusal SaaS birim ekonomisi', slides: sl, butunluk: { seri: [{ ad: 'ltv' }, { ad: 'cac' }, { ad: 'gelir' }], formul: ['ltv/cac'] } };
  assert.ok(!qk(d).some((c) => /^OPENING_OFF_TOPIC/.test(c)), qk(d).join());
  const u = kopya(d); u.butunluk = {}; u.slides[1] = AS('list', 'Futbol tarihçesi', ['Dünya kupası ilk kez Uruguay\'da düzenlendi', 'Takımlar on üç ülkeden katıldı', 'Final Montevideo stadında oynandı']);
  assert.ok(qk(u).some((c) => /^OPENING_OFF_TOPIC/.test(c)), 'konu dışı açılış hâlâ bulunur');
});
test('E2 (§11) sonuçta doğru %50 (240 → 360) yeni iddia değil; uydurma %65 hâlâ CONCLUSION_NEW_CLAIM', () => {
  const sl = (son) => [AS('cover', 'Kurgusal SaaS', []), AS('list', 'Gelir seyri', ['Gelir Q1 240 bin USD', 'Gelir Q4 360 bin USD']), AS('list', 'LTV seyri', ['LTV 900 USD\'den 1185 USD\'ye çıktı']), AS('list', 'Sonuç', son), AS('end', 'Teşekkürler', [])];
  assert.ok(!qk({ title: 'Kurgusal SaaS', slides: sl(['Gelir Q1–Q4 arasında %50 arttı (240 → 360)', 'LTV yükseldi']) }).some((c) => /^CONCLUSION_NEW_CLAIM/.test(c)));
  const SERI = { seri: [{ ad: 'gelir', d: [240, 275, 310, 360] }, { ad: 'ltv', d: [900, 980, 1080, 1185] }] };
  assert.ok(!qk({ title: 'Kurgusal SaaS', butunluk: SERI, slides: sl(['Gelir %50 büyüdü', 'LTV yükseldi']) }).some((c) => /^CONCLUSION_NEW_CLAIM/.test(c)), 'C: satırda sayı yok, kullanıcı serisinin ilk → son değişimi');
  assert.ok(qk({ title: 'Kurgusal SaaS', butunluk: SERI, slides: sl(['Gelir %29 büyüdü', 'LTV yükseldi']) }).some((c) => /^CONCLUSION_NEW_CLAIM/.test(c)), '275→360 (%29) iç dönem: seri ucu değil');
  assert.ok(qk({ title: 'Kurgusal SaaS', slides: sl(['Gelir %50 büyüdü', 'LTV yükseldi']) }).some((c) => /^CONCLUSION_NEW_CLAIM/.test(c)), 'künyede seri yoksa türetim kabul edilmez');
  assert.ok(qk({ title: 'Kurgusal SaaS', slides: sl(['Gelir %65 arttı (240 → 360)', 'LTV yükseldi']) }).some((c) => /^CONCLUSION_NEW_CLAIM/.test(c)), 'yanlış yüzde');
  assert.equal(QL.qkTuret('LTV/CAC 4,74', '4.74', { 1185: 1, 250: 1 }), false, 'oran yalnız satırdaki iki sayıdan');
  assert.equal(QL.qkTuret('1185 / 250 = 4,74', '4.74', { 1185: 1, 250: 1 }), true);
});

/* ================================ F · SUNUCU: 413 / 429 / DEVAM / KONU ================================ */
const SRV_TAM = ts.transpileModule(readSource('supabase/functions/sunum-research/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
/* #88: Groq "Requested" = girdi + max_completion_tokens (canlı 05.12). Ücretsiz 8000 TPM'de yazım isteği sığmaz ve gönderilmez (F0);
   413/429/5xx/devam sözleşmeleri (F1–F9) yazımın sığdığı bir hesapta (SUNUM_GROQ_TPM) sınanır. */
const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', SUNUM_GROQ_TPM: '30000' };
const isleyici = (f, uid) => { let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (k) => ENV[k] || '' } };
  new Function('createClient', 'Deno', 'fetch', SRV_TAM)(() => ({ auth: { getUser: async () => ({ data: { user: { id: uid || 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f); return h; };
const YAZAR = { title: 'Kentsel ısı adası', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Yüzey sıcaklığı', kind: 'list', bullets: ['Ortalama maksimum arazi yüzey sıcaklığı 46,66 °C [1]'], notes: 'x', src: [1] },
  { title: 'Park soğutma etkisi', kind: 'list', bullets: ['100 m tamponda en yüksek 1,16 °C [2]'], notes: 'x', src: [2] }] };
const UZUN = 'Kentsel ısı adası ölçümü Landsat 8 yüzey sıcaklığı park soğutma etkisi tampon bölgesi. '.repeat(260);
/* senaryo: yazım isteklerine sırayla verilecek yanıtlar; Tavily 3 sonuç; Wikipedia ve öteki adresler 404 */
const sahte = (yazim) => { const f = async (url, init) => { url = String(url); f.url.push(url);
  if (/api\.tavily\.com/.test(url)) { f.tavily++; return { ok: true, status: 200, json: async () => ({ results: [1, 2, 3].map((i) => ({ url: 'https://ornek' + i + '.edu.tr/makale', title: 'Makale ' + i, content: 'Özet ' + i + ' ' + UZUN.slice(0, 600), raw_content: 'Kaynak ' + i + ' ' + UZUN, score: 0.9 })) }) }; }
  if (!/api\.groq\.com/.test(url)) { f.dis++; return { ok: false, status: 404, json: async () => null, headers: { get: () => null } }; }
  const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
  if (/SOURCES:/.test(us)) { const y = yazim[f.yazim.length] || { status: 200 }; f.yazim.push({ model: g.model, boy: us.length, sys: sys.length, cikis: g.max_completion_tokens || 0, sysMetin: sys, blok: us.length - us.indexOf('SOURCES:\n') - 9 });
    if (y.status !== 200) return { ok: false, status: y.status, json: async () => ({ error: { message: y.msg || 'x', code: y.status === 413 ? 'rate_limit_exceeded' : 'x' } }), headers: { get: (h) => (/retry-after/i.test(h) ? y.retry || null : null) } };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(YAZAR) } }] }) }; }
  if (/web research/i.test(sys)) { f.plan++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ queries: ['kentsel ısı adası', 'Karşıyaka yüzey sıcaklığı verisi'], en: 'urban heat island', wiki: '', wiki_en: '', ask: '', aspects: [] }) } }] }) }; }
  f.diger++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ r: [] }) } }] }) };
}; Object.assign(f, { url: [], tavily: 0, dis: 0, yazim: [], plan: 0, diger: 0 }); return f; };
const istek = async (h, govde) => { const lg = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => {};
  try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); return { status: r.status, j: await r.json() }; } finally { console.log = lg; console.warn = w; console.error = e; } };
const GOVDE = (ek) => Object.assign({ action: 'research', topic: 'Karşıyaka kentsel ısı adası', slideCount: 6, language: 'tr', meaningCheck: false, expandNotes: false }, ek || {});

test('F0 (#88-T) ücretsiz 8000 TPM: iki Gemini başarısız / Groq yolu → tam istem sığmaz, KISA istemle TEK yazım; girdi + çıktı ≤ %95 × 8000; kurallar aynı satırlar', async () => {
  /* #88'de bu durumda istek hiç gitmiyordu (too_large): işlevsel yedek değildi. Kısa istem tam istemin satırlarından süzülür; çıktı payı
     GQ_KISA_CIKIS. Taklit sayacı harf/2,85 (Groq birimi, canlı 14.11 ölçümü; gerçek tokenizer'dan yüksek → muhafazakâr). */
  ENV.SUNUM_GROQ_TPM = ''; try {
    const f = sahte([{ status: 200 }]); const r = await istek(isleyici(f), GOVDE());
    assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(f.yazim.length, 1, 'tek yazım isteği');
    const y = f.yazim[0], tahmin = Math.ceil((y.sys + y.boy) / 2.85) + y.cikis;
    assert.ok(tahmin <= 7600, 'girdi + çıktı ' + tahmin + ' > 7600'); assert.ok(y.cikis >= 2400, 'çıktı payı ' + y.cikis);
    assert.ok(y.blok >= 1400, 'kaynak bloğu boş kalmamalı: ' + y.blok);
    assert.match(y.sysMetin, /Every fact, number, date and name must come from the sources/); assert.match(y.sysMetin, /Label every number exactly as the source does/);
    assert.match(y.sysMetin, /"src" = the source ids/); assert.match(y.sysMetin, /COMPACT MODE/); assert.match(y.sysMetin, /Return ONLY JSON/);
    assert.ok(!/ACADEMIC DEPTH|DESIGN \(field/.test(y.sysMetin), 'uzun üslup/tasarım satırları kısa istemde yok');
    assert.equal(r.j.engine.yazim.kisa, true);
  } finally { ENV.SUNUM_GROQ_TPM = '30000'; }
  const f2 = sahte([{ status: 200 }]); await istek(isleyici(f2), GOVDE()); assert.equal(f2.yazim.length, 1, 'sığan hesapta tam istem');
  assert.match(f2.yazim[0].sysMetin, /ACADEMIC DEPTH|STYLE:/); assert.ok(!/COMPACT MODE/.test(f2.yazim[0].sysMetin));
});
test('F0b (#88-T) kanit_ara gerçek yol: tek Tavily, model yok; yalnız iddianın sayısını taşıyan birebir parça (≤300); bilinen adres atlanır; kullanıcı başına 4/10 dk; sayısız iddia geçersiz', async () => {
  const PAR = 'Giriş cümlesi burada. Park tampon bölgesinde soğutma etkisi 1,16 °C olarak ölçüldü. ' + UZUN.slice(0, 900);
  const f = async (url, init) => { f.url.push(String(url)); if (/api\.tavily\.com/.test(url)) { f.tavily++; f.g = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ results: [
    { url: 'https://bilinen.edu.tr/a', title: 'Bilinen', content: PAR, raw_content: PAR }, { url: 'https://youtube.com/x', title: 'Video', content: PAR, raw_content: PAR },
    { url: 'https://yeni.edu.tr/b', title: 'Yeni', content: PAR, raw_content: PAR }, { url: 'https://sayisiz.org/c', title: 'Sayısız', content: UZUN, raw_content: UZUN }] }) }; }
    return { ok: false, status: 404, json: async () => null, text: async () => '', headers: { get: () => null } }; }; f.url = []; f.tavily = 0;
  const h = isleyici(f, 'u-ka');
  const r = await istek(h, { action: 'kanit_ara', v: 1, iddia: 'Parkın soğutma etkisi 1,16 °C [2]', konu: 'Kentsel ısı adası', haric: ['https://bilinen.edu.tr/a'], dil: 'tr' });
  assert.equal(r.status, 200); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(f.tavily, 1); assert.ok(!f.url.some((u) => /groq|generativelanguage/.test(u)), 'model çağrısı yok');
  assert.ok(!/\[2\]/.test(f.g.query), 'atıf sorguya girmez'); assert.equal(f.g.search_depth, 'basic');
  assert.deepEqual(r.j.adaylar.map((a) => a.url), ['https://yeni.edu.tr/b'], 'bilinen adres, engelli alan ve sayıyı taşımayan sonuç atlanır');
  assert.equal(r.j.adaylar[0].parca, 'Park tampon bölgesinde soğutma etkisi 1,16 °C olarak ölçüldü.', 'cümle sınırında birebir parça');
  assert.equal((await istek(h, { action: 'kanit_ara', iddia: 'Sayısız bir cümle.' })).j.durum, 'gecersiz');
  for (let k = 0; k < 3; k++) await istek(h, { action: 'kanit_ara', iddia: 'Etki 1,16 °C' }); assert.equal((await istek(h, { action: 'kanit_ara', iddia: 'Etki 1,16 °C' })).j.durum, 'sinir'); assert.equal(f.tavily, 4);
});
test('F1 (madde 10, 11) 413: aynı boy yeniden gönderilmez — "Limit/Requested" oranıyla bir kez küçülür; küçük model çağrılmaz', async () => {
  /* #73: senaryo 12000 → 8400. Sabit istem artık düşüldüğü için "Requested 12000" bu istemle sığmaz (aşağıda: ikinci istek hiç
     yok); sığan bir 413'te sınır aynı formülle ve daha sıkı (8000/8400 oranı) sınanır. */
  const f = sahte([{ status: 413, msg: 'Request too large for model openai/gpt-oss-120b on tokens per minute (TPM): Limit 14000, Requested 14300, please reduce your message size' }, { status: 200 }]);      /* #88: Requested = girdi + 7000 çıktı payı */
  const r = await istek(isleyici(f), GOVDE()); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));
  assert.equal(f.yazim.length, 2, JSON.stringify(f.yazim)); assert.ok(f.yazim.every((y) => y.model === 'openai/gpt-oss-120b'));
  assert.ok(f.yazim[1].blok <= f.yazim[0].blok * (7000 / 7300) * 0.9 + 400, f.yazim.map((y) => y.blok).join(' → '));
  const z = sahte([{ status: 413, msg: 'Limit 14000, Requested 18000' }, { status: 200 }]); const zr = await istek(isleyici(z), GOVDE());
  assert.equal(zr.status, 413); assert.equal(zr.j.code, 'too_large'); assert.equal(z.yazim.length, 1, 'sığmayacak ikinci istek gönderilmez'); assert.ok(zr.j.devam && zr.j.devam.sig);
  const f0 = sahte([]); await istek(isleyici(f0), GOVDE()); assert.equal(f.tavily, f0.tavily, 'arama sayısı 413 yüzünden artmaz'); assert.equal(f.plan, f0.plan);
});
test('F2 413 → 413: durur, too_large (413) + devam paketi; en çok 2 yazım isteği; okunamayan ileti ×0,6', async () => {
  const f = sahte([{ status: 413, msg: 'too big' }, { status: 413, msg: 'too big' }]);
  const r = await istek(isleyici(f), GOVDE()); assert.equal(r.status, 413); assert.equal(r.j.code, 'too_large'); assert.equal(r.j.durum, 'hata');
  assert.equal(f.yazim.length, 2); assert.ok(f.yazim[1].blok <= f.yazim[0].blok * 0.6 + 400); assert.ok(r.j.devam && r.j.devam.sig);
  assert.ok(!f.yazim.some((y) => /-20b$/.test(y.model)), JSON.stringify(f.yazim));
});
test('F3 429: hiç ek çağrı yok (küçük model yedeği yok), rate_limited (429) + retry_after + devam paketi', async () => {
  const f = sahte([{ status: 429, retry: '17' }]);
  const r = await istek(isleyici(f), GOVDE()); assert.equal(r.status, 429); assert.equal(r.j.code, 'rate_limited'); assert.equal(r.j.retry_after, 17);
  assert.equal(f.yazim.length, 1); assert.equal(r.j.yazim, 1); assert.ok(r.j.devam && typeof r.j.devam.p === 'string');
  assert.ok(!/Limit|Requested|test-anahtar/.test(JSON.stringify(r.j)), 'Groq iletisi/anahtar dönmez');
});
test('F4 5xx: yalnız burada küçük model bir kez; ikisi de düşerse write_failed (502), başarı gösterilmez', async () => {
  const f = sahte([{ status: 503 }, { status: 200 }]); const r = await istek(isleyici(f), GOVDE());
  assert.equal(r.status, 200); assert.deepEqual(f.yazim.map((y) => y.model), ['openai/gpt-oss-120b', 'openai/gpt-oss-120b']);      /* FINAL AF-06 (ürün kararı): 5xx'ten sonraki tek ek deneme yine 120B; asetat metni 20B ile yazılmaz. İstek sayısı (2) ve 502 yolu aynı */
  const g = sahte([{ status: 503 }, { status: 500 }]); const s = await istek(isleyici(g), GOVDE());
  assert.equal(s.status, 502); assert.equal(s.j.code, 'write_failed'); assert.equal(g.yazim.length, 2); assert.ok(!s.j.slides);
  const h = sahte([{ status: 503 }, { status: 429 }]); const t = await istek(isleyici(h), GOVDE()); assert.equal(t.status, 429); assert.equal(h.yazim.length, 2);
});
test('F5 devam paketi: aramayı yinelemeden yalnız yazım; başka kullanıcı / değişen konu / bozuk imza / süresi dolmuş → devam_gecersiz', async () => {
  const f = sahte([{ status: 429 }]); const r = await istek(isleyici(f), GOVDE()); const pk = r.j.devam;
  const g = sahte([]); const s = await istek(isleyici(g), GOVDE({ devam: pk }));
  assert.equal(s.status, 200, JSON.stringify(s.j).slice(0, 200)); assert.equal(g.tavily, 0); assert.equal(g.plan, 0); assert.equal(g.yazim.length, 1);
  assert.ok(Array.isArray(s.j.sources) && s.j.sources.length >= 2);
  const red = async (ek, uid) => { const x = sahte([]); const y = await istek(isleyici(x, uid), GOVDE(ek)); assert.equal(y.status, 400); assert.equal(y.j.code, 'devam_gecersiz'); assert.equal(x.url.length, 0, 'hiç dış çağrı yok'); };
  await red({ devam: pk }, 'u-baska');
  await red({ devam: pk, topic: 'Başka konu' });
  await red({ devam: pk, instructions: 'yeni talimat' });
  await red({ devam: { p: pk.p, sig: pk.sig.replace(/^./, (c) => (c === 'a' ? 'b' : 'a')) } });
  const p = JSON.parse(pk.p); p.srcs[0].text = 'değiştirilmiş'; await red({ devam: { p: JSON.stringify(p), sig: pk.sig } });
  const now = Date.now; Date.now = () => now() + 31 * 60 * 1000; try { await red({ devam: pk }); } finally { Date.now = now; }
});
test('F6 çağrı öncesi bütçe: uzun not istemi büyütünce kaynak bloğu küçülür (istem + başlık + blok ≤ GQ_GIRDI_HARF); model değişmez', async () => {
  const f = sahte([]); await istek(isleyici(f), GOVDE()); const g = sahte([]); await istek(isleyici(g), GOVDE({ instructions: 'Yöntem ve sınırlılıklar ayrıntılı anlatılsın. '.repeat(22) }));
  assert.ok(g.yazim[0].blok < f.yazim[0].blok || f.yazim[0].blok <= 13000 + 400); assert.equal(g.yazim[0].model, 'openai/gpt-oss-120b');
  [f, g].forEach((x) => assert.ok(x.yazim[0].sys + x.yazim[0].boy - x.yazim[0].blok + Math.min(x.yazim[0].blok, 13000) <= 30000 + 400, JSON.stringify(x.yazim[0])));
  const m = cut(srv, 'const TOPIC_MAX = 250, GQ_GIRDI_HARF = 30000', ';'); assert.match(m, /GQ_BLOK_UST = 13000, GQ_BLOK_ALT = 3000/);
});
test('F7 (madde 13) konu: 250 harf kabul, 251 → 400 topic_too_long (sessiz kesme yok, hiç dış çağrı yok)', async () => {
  const k = 'Kentsel ısı adası '.repeat(20).slice(0, 250); assert.equal(k.length, 250);
  const f = sahte([]); const r = await istek(isleyici(f), GOVDE({ topic: k })); assert.equal(r.status, 200);
  const g = sahte([]); const s = await istek(isleyici(g), GOVDE({ topic: k + 'x' })); assert.equal(s.status, 400); assert.equal(s.j.code, 'topic_too_long'); assert.equal(s.j.max, 250); assert.equal(g.url.length, 0);
});
test('F8 (madde 11) maliyet: yazım zinciri en çok 2 Groq isteği; sunucuda groq( sayısı ve Tavily/Gemini adresleri aynı; günlükte Groq gövdesi yok', () => {
  const yaz = cut(srv, '    const bas = `TOPIC: ${topic}${plan}', '    engine.butce = butce();');      /* #84: Gemini birincil yazımdan sonra Groq yedek zinciri aynı blokta; sınır değişmedi (tests/sunum-84-motor.js S2) */
  assert.equal((yaz.match(/await groq\(/g) || []).length, 3); assert.ok(/gqSay < 2/.test(yaz));
  assert.ok(!/console\.\w+\([^)]*g\.data\?\.error\?\.message/.test(yaz), 'hata iletisi günlüğe yazılmaz');
  assert.equal((srv.match(/groq\(/g) || []).length, 10, 'sunum-uretim-kalitesi H1 ile aynı (#85: 14 → 13, yardim(); #86: 13 → 10, yzMetin())');
  assert.equal((srv.match(/api\.tavily\.com/g) || []).length, 1);
});

test('F9 (R1 madde 2) toplam Groq sınırı: yedi senaryonun yazım ve toplam Groq istek sayısı tabloda; 413 → 5xx üçüncü isteği başlatmaz', async () => {
  const T = '120b', K = '20b', B413 = { status: 413, msg: 'Limit 14000, Requested 14300' }, B413Z = { status: 413, msg: 'Limit 14000, Requested 18000' };      /* #73; #88: Requested çıktı payını (7000) içerir */
  const S = [
    ['120B başarılı', [{ status: 200 }], 1, 200, [T]],
    ['120B → 413 → küçük 120B başarılı', [B413, { status: 200 }], 2, 200, [T, T]],
    ['120B → 413 → küçük 120B → 413', [B413, B413], 2, 413, [T, T]],
    ['120B → 429', [{ status: 429, retry: '9' }], 1, 429, [T]],
    ['120B → 5xx → 120B başarılı', [{ status: 503 }, { status: 200 }], 2, 200, [T, T]],      /* FINAL AF-06: eskiden [T, K] (20B); sayı aynı */
    ['120B → 413 → küçük 120B → 5xx', [B413, { status: 503 }, { status: 200 }], 2, 502, [T, T]],
    ['devam isteği → 429', null, 1, 429, [T]],
    ['120B → 413 (sığmaz) → ikinci istek yok', [B413Z, { status: 200 }], 1, 413, [T]]];      /* #73 */
  const pk = (await istek(isleyici(sahte([{ status: 429 }])), GOVDE())).j.devam; assert.ok(pk && pk.sig);
  const satir = [];
  for (const [ad, yanit, beklenen, kod, model] of S) {
    const f = sahte(yanit || [{ status: 429, retry: '9' }]); const r = await istek(isleyici(f), GOVDE(yanit ? {} : { devam: pk }));
    const groqTop = f.yazim.length + f.plan + f.diger;
    satir.push('    ' + ad.padEnd(36) + ' yazım ' + f.yazim.length + ' / beklenen ' + beklenen + ' · toplam Groq ' + groqTop + ' (plan ' + f.plan + ') · HTTP ' + r.status);
    assert.equal(f.yazim.length, beklenen, ad + ': ' + JSON.stringify(f.yazim.map((y) => y.model)));
    assert.equal(r.status, kod, ad); assert.deepEqual(f.yazim.map((y) => y.model.replace(/^openai\/gpt-oss-/, '')), model, ad);
    assert.ok(f.yazim.length <= 2 && f.diger === 0, ad + ': ek Groq yok');
    if (!yanit) assert.equal(f.tavily + f.plan, 0, 'devam aramayı yinelemez');
    if (yanit && yanit[0].status === 413 && f.yazim.length === 2) assert.ok(f.yazim[1].blok < f.yazim[0].blok, ad + ': 413 aynı boyla yinelenmez');
  }
  console.log(satir.join('\n'));
});

/* ================================ H · #72-R1 KABUL AÇIKLARI ================================ */
/* sözel yasak: deterministik, model yok; yalnız USER_PROHIBITION_IGNORED (P1 uyarı) */
const YS_NOT = '\n\n| Dönem | Gelir (bin USD) |\n|---|---:|\n| Q1 | 240 |\n| Q2 | 275 |\n| Q3 | 310 |\n| Q4 | 360 |\n\nÖrneğin Q1 ile Q4 arasındaki artışı göster. ';
const ysDeste = (not, satirlar, notlar, ek) => {
  const d = { title: 'Gelir büyümesi', slides: [
    { lay: 'cover', els: [{ id: 'c1', type: 'h', text: 'Gelir büyümesi' }] },
    { lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Çeyrek gelirleri' }, { id: 'u2', type: 'ul', text: satirlar.join('\n') }], notes: notlar || '' },
    { lay: 'refs', els: [{ id: 'h3', type: 'h', text: 'Kaynakça' }, { id: 'u3', type: 'ul', text: '[1] Örnek Yayın. (2024). Gelir raporu. https://example.org/rapor' }] }] };
  Object.assign(d, ek || {});
  d.butunluk = K.bvKur(not);
  return d;
};
const ysBul = (d) => { const b = []; K.ykSoz(d, b); return b; };

test('H1 (R1 madde 3) beş yasak türü ayrıştırılır; künyede not metni yok (yalnız tür, 6 harflik kök özeti, sayı)', () => {
  const c = (t) => { const r = K.ykSozKur(t); return r ? r.tur : null; };
  assert.deepEqual(c('Ek örnek verme.'), ['ornek']);
  assert.deepEqual(c('Başka örnek ekleme.'), ['ornek']);
  assert.deepEqual(c('Yalnızca verdiğim verileri kullan.'), ['veri']);
  assert.deepEqual(c('Başka şirket veya marka adı kullanma.'), ['marka']);
  assert.deepEqual(c('Kaynaklarda bulunan örnekleri sunuma taşıma.'), ['ornek']);
  assert.deepEqual(c('Yeni sayısal iddia ekleme.'), ['sayi']);
  assert.deepEqual(c('Do not add examples. Use only my data. Do not mention other company names. No new numbers.'), ['ornek', 'veri', 'marka', 'sayi']);
  const r = K.ykSozKur('Gizli Proje Zümrüt için ek örnek verme. Q1 gelir 240.');
  const j = JSON.stringify(r);
  assert.ok(!/zümrüt|gizli|proje/i.test(j), 'not metni künyeye girmez');
  assert.ok(r.iz.every((k) => /^[0-9a-z]+$/.test(k)) && r.sayi.indexOf(240) >= 0);
  /* kayıt beyaz listesi: üç alan künyeye yazılır */
  assert.ok(/yasakSoz: arr\(bv0 && bv0\.yasakSoz\), notIz: arr\(bv0 && bv0\.notIz\), notSayi: arr\(bv0 && bv0\.notSayi\)/.test(ink));
});

test('H2 (R1 madde 3) belirsiz/koşullu/sınırlı talimat yasak sayılmaz (aşırı işaretleme yok)', () => {
  ['Gerekirse örnek ver.', 'En fazla iki örnek ekle.', 'İkiden fazla örnek verme.', 'Örnekleri kısa tut.', 'Örnek vermek zorunda değilsin.', 'Rakamları tablo halinde göster.',
    'Başka slayt ekleme.', 'Mümkünse yeni sayı ekleme.', 'Avoid too many examples.', 'Use my data where possible.', 'Örnek olarak Q1 değerini kullan.'].forEach((t) => {
    assert.equal(K.ykSozKur(t), null, t);
  });
  const d = ysDeste('Gerekirse örnek ver. ' + YS_NOT, ['Q1 240, Q4 360 bin USD'], 'Örneğin Netflix abonelik gelirini çeyrek çeyrek raporlar.');
  assert.deepEqual(kodlar(ysBul(d)), []);
});

test('H3 (R1 madde 3) "ek örnek verme" + notta dış örnek → USER_PROHIBITION_IGNORED (uyarı); kullanıcının kendi örneği ihlal değil', () => {
  const not = 'Ek örnek verme. ' + YS_NOT;
  const ihlal = ysDeste(not, ['Q1 240, Q4 360 bin USD'], 'Gelir yükseliyor. Örneğin rakip girişimlerde bu artış 18 ayda gerçekleşir.');
  const b = ysBul(ihlal);
  assert.deepEqual(kodlar(b), ['USER_PROHIBITION_IGNORED@2']); assert.equal(b[0].severity, 'warning'); assert.match(b[0].why, /ek örnek \(not\)/);
  const yazida = ysDeste(not, ['Q1 240, Q4 360 bin USD', 'Örneğin bir e-ticaret sitesi aynı dönemde 3 kat büyüdü.'], '');
  assert.deepEqual(kodlar(ysBul(yazida)), ['USER_PROHIBITION_IGNORED@2'], 'asetat yazısı da denetlenir');
  const kendi = ysDeste(not, ['Q1 240, Q4 360 bin USD'], 'Örneğin Q1 ile Q4 arasındaki artışa bakalım: 240’tan 360’a çıkıyor.');
  assert.deepEqual(kodlar(ysBul(kendi)), [], 'notta verilen örnek');
  const deger = ysDeste(not, ['Örnek Q1: 240 bin USD', 'Örnek Q4: 360 bin USD, %50 artış'], '');
  assert.deepEqual(kodlar(ysBul(deger)), [], 'kullanıcı değerleri ve türetilmiş %50');
});

test('H4 (R1 madde 3) "yalnızca verdiğim verileri kullan" + yeni sayı ya da yeni örnek → bulgu; kullanıcı sayısı bulgu değil', () => {
  const not = 'Yalnızca verdiğim verileri kullan. ' + YS_NOT;
  assert.deepEqual(kodlar(ysBul(ysDeste(not, ['Q1 240, Q4 360 bin USD', 'Pazar payı %18’e ulaştı.'], ''))), ['USER_PROHIBITION_IGNORED@2']);
  assert.match(ysBul(ysDeste(not, ['Pazar payı %18’e ulaştı.'], ''))[0].why, /verilmeyen sayı/);
  assert.match(ysBul(ysDeste(not, ['Q1 240'], 'Örneğin bulut yazılım sektöründe müşteri kaybı yaygındır.'))[0].why, /verilmeyen örnek \(not\)/);
  assert.deepEqual(kodlar(ysBul(ysDeste(not, ['Q1 240, Q2 275, Q3 310, Q4 360 bin USD', 'Q1 → Q4: %50 artış, 120 bin USD fark'], 'Üç çeyrekte gelir 2 adımda hızlandı.'))), []);
});

test('H5 (R1 madde 3) kaynakta geçmek yasaklı örneği meşru yapmaz; şirket/marka yasağı; yeni sayısal iddia yasağı', () => {
  const src = { kaynaklar: [{ sid: 's1', n: 1, url: 'https://example.org/rapor', parca: [{ pid: 'p1', t: 'Örneğin Spotify abonelik gelirini 2023’te artırdı.' }] }] };
  const d = ysDeste('Kaynaklarda bulunan örnekleri sunuma taşıma. ' + YS_NOT, ['Q1 240, Q4 360 bin USD'], 'Örneğin Spotify abonelik gelirini artırdı [1].', src);
  assert.deepEqual(kodlar(ysBul(d)), ['USER_PROHIBITION_IGNORED@2']);
  const m = 'Başka şirket veya marka adı kullanma. ' + YS_NOT;
  assert.deepEqual(kodlar(ysBul(ysDeste(m, ['Q1 240, Q4 360 bin USD', 'Netflix ve Spotify gibi abonelik şirketleri benzer büyür.'], ''))), ['USER_PROHIBITION_IGNORED@2']);
  assert.deepEqual(kodlar(ysBul(ysDeste(m, ['Q1 240', 'Büyüme Acme şirketi kadar hızlı değil.'], ''))), ['USER_PROHIBITION_IGNORED@2']);
  assert.deepEqual(kodlar(ysBul(ysDeste(m, ['Q1 240, Q4 360 bin USD', 'Gelir Artışı İstikrarlı: Q4 en yüksek çeyrek.'], 'Şimdi Tabloya geçelim.'))), [], 'büyük harfli genel sözcük marka değil');
  const s = 'Yeni sayısal iddia ekleme. ' + YS_NOT;
  assert.deepEqual(kodlar(ysBul(ysDeste(s, ['Q1 240, Q4 360 bin USD'], 'Sektör ortalaması yıllık %12 büyümedir.'))), ['USER_PROHIBITION_IGNORED@2']);
  assert.deepEqual(kodlar(ysBul(ysDeste(s, ['Q1 240, Q4 360 bin USD'], 'Dört çeyrekte gelir %50 arttı; 3 ana mesaj var.'))), []);
});

test('H6 (R1 madde 3) yalnız P1: kapı İNCELEME, pass false; P0 değil; QA desteyi değiştirmez; fixture C notundaki dış örnekler yakalanır', () => {
  assert.ok(K.YK_P1.USER_PROHIBITION_IGNORED && !K.QA_KRITIK.USER_PROHIBITION_IGNORED);
  const d = ysDeste('Ek örnek verme. ' + YS_NOT, ['Q1 240, Q4 360 bin USD'], 'Örneğin rakip girişimlerde bu artış 18 ayda gerçekleşir.');
  const once = JSON.stringify(d); const b = denetle(d); assert.equal(JSON.stringify(d), once, 'QA metne dokunmaz');
  assert.deepEqual(b.map((z) => z.code), ['USER_PROHIBITION_IGNORED']);
  const k = sahteIc(b); const y = k.yayinKarar(d, TK_TEMIZ);
  assert.equal(y.durum, 'needs_review'); assert.equal(y.p0, 0); assert.equal(k.yayinIzin(y, 90), false);
  const C = hazirla(FX('phase16-C')); const bc = denetle(C).filter((z) => z.code === 'USER_PROHIBITION_IGNORED');
  assert.deepEqual(kodlar(bc), ['USER_PROHIBITION_IGNORED@3', 'USER_PROHIBITION_IGNORED@4'], 'kanallar (3) ve 3:1 / 5 kat ölçütü (4) kullanıcı girdisinde yok');
  assert.equal(sahteIc(denetle(C)).yayinKarar(C, TK_TEMIZ).durum, 'not_ready', 'C hâlâ HAZIR DEĞİL');
});

/* formül kaynağı ≠ sayısal veri kaynağı: atfın bağlandığı yan cümle */
const c4 = (ul, notes) => { const d = hazirla(FX('phase16-C')); const s = d.slides[1], u = s.els.find((e) => e.type === 'ul'); u.text = ul; u.iddia = []; s.notes = notes || ''; return d; };      /* iddia kaydı yeni satırlarla eşleşmez; yalnız yazıdaki atıf sınanır */
const atifKod = (d, n) => denetle(d).filter((z) => (z.code === 'SYNTHETIC_CITED' || z.code === 'USER_DATA_CITED') && z.slide === n).map((z) => z.code);
test('H7 (R1 madde 4) fixture C: "LTV/CAC = 4,74 [1]" bulgu; literatürdeki formül cümlesi [1] bulgu değil; karar yakınlıkla, aynı asetatla değil', () => {
  assert.deepEqual(atifKod(c4('LTV/CAC = 4,74 [1]'), 2), ['SYNTHETIC_CITED']);
  assert.deepEqual(atifKod(c4('Q4 LTV/CAC 4,74 (Kaynak 1)'), 2), ['SYNTHETIC_CITED'], '"Kaynak n" biçimi');
  assert.deepEqual(atifKod(c4('Literatürde LTV/CAC oranı müşteri yaşam boyu değerinin edinme maliyetine bölünmesiyle hesaplanır [1].'), 2), []);
  assert.deepEqual(atifKod(c4('Literatürde LTV/CAC oranı müşteri yaşam boyu değerinin edinme maliyetine bölünmesiyle hesaplanır [1].\nÖrnek Q1: 900 ÷ 300 = 3,00\nÖrnek Q4: 1185 ÷ 250 = 4,74'), 2), [], 'atıf yalnız formül satırında');
  assert.deepEqual(atifKod(c4('LTV/CAC oranı LTV’nin CAC’ye bölünmesiyle hesaplanır [1]; Q4’te oran 4,74.'), 2), [], 'değer atıftan sonraki yan cümlede');
  assert.deepEqual(atifKod(c4('Q4’te oran 4,74; oran LTV ÷ CAC ile hesaplanır [1].'), 2), [], 'atıf yalnız yöntem yan cümlesine bağlı');
  assert.deepEqual(atifKod(c4('Formül: LTV ÷ CAC\nÖrnek Q4: 1185 ÷ 250 = 4,74 [1]'), 2), ['SYNTHETIC_CITED'], 'gerçek veri atfı gevşemedi');
  assert.deepEqual(atifKod(c4('Formül: LTV ÷ CAC', 'Q4 için oran 1185 ÷ 250 = 4,74 [1].'), 2), ['SYNTHETIC_CITED'], 'notta da');
});

test('H8 (R1 madde 4) sentetik olmayan deste: kullanıcı değeri + yakın atıf USER_DATA_CITED; yalnız formül atfı bulgu değil (yazı ve grafik)', () => {
  const g = (ul, notes) => { const d = c4(ul, notes); d.butunluk.sentetik = false; return d; };
  assert.deepEqual(atifKod(g('Örnek Q4: 1185 ÷ 250 = 4,74 [1]'), 2), ['USER_DATA_CITED']);
  assert.deepEqual(atifKod(g('Literatürde LTV/CAC oranı LTV’nin CAC’ye bölünmesiyle hesaplanır [1].\nÖrnek Q4: 1185 ÷ 250 = 4,74'), 2), []);
  /* grafik: gelir serisi birebir kullanıcı verisi; asetattaki atıf yalnız formül cümlesinde */
  const grafik = (yazi) => { const d = hazirla(FX('phase16-C')); d.butunluk.sentetik = false; const s = d.slides[2];
    s.els = [{ id: 'h', type: 'h', text: 'Gelir (bin USD)' }, { id: 'g', type: 'chart', chart: { type: 'bar', kaynak: 'kullanici', unit: 'bin USD', labels: ['Q1', 'Q2', 'Q3', 'Q4'], data: [240, 275, 310, 360] } }, { id: 't', type: 't', text: yazi }];
    s.src = []; return d; };
  assert.deepEqual(atifKod(grafik('Kullanıcının verdiği çeyrek gelirleri [1].'), 3), ['USER_DATA_CITED'], 'grafik değerleri atıflı');
  assert.deepEqual(atifKod(grafik('LTV/CAC oranı LTV’nin CAC’ye bölünmesiyle hesaplanır [1].'), 3), [], 'yalnız formül atfı');
});

/* ================================ G · ARAYÜZ VE KAYIT ================================ */
test('G1 (madde 13) arayüz: konu alanı maxlength 250 + görünür sayaç; sınırda söyler; EN', () => {
  assert.match(html, /<input type="text" maxlength="250" data-pl-topic=""[^>]*aria-describedby="sx-pl-topic-say"[^>]*><small class="sx-pl-say" id="sx-pl-topic-say" data-pl-topic-say="" aria-live="polite">0 \/ 250<\/small>/);
  const s = cut(ink, '  var UR_KONU_MAX = 250, urKonuSay = function () {', '\n  };\n'); assert.match(s, /sınıra ulaştın/); assert.match(s, /limit reached/);
  assert.match(ink, /if \(e\.target\.hasAttribute\('data-pl-topic'\)\) urKonuSay\(\);/);
});
test('G2 (madde 10) istemci 413 ≠ 429 iletisi; devam paketi yalnız son hatadan, aynı tek çağrı noktasından; kendiliğinden yeniden deneme yok', () => {
  const h = cut(ink, '  var AR_KOD = {', '  var hataTuru = function (e) {');
  assert.match(h, /too_large: 'boyut', rate_limited: 'kota'/);
  assert.ok(!/fn\(|setTimeout|setInterval/.test(h));
  assert.match(ink, /boyut: 'kaynaklar modelin tek seferde okuyabileceği sınırdan büyük çıktı \(413\)/);
  assert.match(ink, /if \(plotSon\) plotSon\.devam = o\.devam \|\| null;/);
  assert.match(cut(ink, '  var urIstek = function (b, o) {', '  var makeOutline0'), /b\.devam = \{ p: o\.devam\.p, sig: o\.devam\.sig \}/);
  assert.equal((ink.match(/fn\('sunum-research'/g) || []).length, 16, 'yeni istek noktası yok');      /* #74: +1 son QA (final_qa) */ assert.equal((ink.match(/fn\('sunum-research', \{ action: 'final_qa'/g) || []).length, 1, '#74: yeni nokta yalnız son QA');
});
test('G3 (madde 14, kod incelemesi) kayıt: butunluk künyesi yasak/belirsiz/turev taşır; quality_report yayin özeti teknikRapor\'dan', () => {
  const kay = ink.slice(ink.indexOf('yasak: arr(bv0 && bv0.yasak)') - 600, ink.indexOf('yasak: arr(bv0 && bv0.yasak)') + 50);
  assert.match(kay, /belirsiz/); assert.match(kay, /turev/);
  assert.match(ink, /if \(typeof ykYasakKur === 'function'\) \{ var yz = ykYasakKur\(t\); if \(yz\.length\) b\.yasak = yz; \}/);
});

test('G4 (madde 14, kayıt → açılış gidiş-dönüş) künye ve üretim yolu JSON gidiş-dönüşünden sonra kapı aynı kararı verir; kayıtlı yayın özeti yeniden okunmaz, her açılışta yeniden hesaplanır', () => {
  /* kayıt yolu: rows[0].content.butunluk = d.butunluk; quality_report.yol; açılış: c0.butunluk → d.butunluk, qq.yol → d.yol (istek/tam/uret) */
  assert.match(ink, /if \(d\.butunluk && typeof d\.butunluk === 'object'\) rows\[0\]\.content\.butunluk = d\.butunluk;/);
  assert.match(ink, /if \(c0 && c0\.butunluk && typeof c0\.butunluk === 'object'\) d\.butunluk = c0\.butunluk; else delete d\.butunluk;/);
  assert.match(ink, /d\.yol = \{ k: String\(qq\.yol\.k\), yedek: qq\.yol\.yedek \? 1 : 0, kaynak: \+qq\.yol\.kaynak \|\| 0, istek: \+qq\.yol\.istek \|\| 0, tam: qq\.yol\.tam \? 1 : 0, uret: arr\(qq\.yol\.uret\)\.map\(String\) \};/);
  assert.ok(!/qq\.yayin/.test(ink), 'kayıtlı yayın özeti karar yerine geçmez');
  ['phase16-A', 'phase16-C'].forEach((f) => {
    const d = hazirla(FX(f)), once = K.yayinKarar(d, TK_TEMIZ);
    const geri = JSON.parse(JSON.stringify({ slides: d.slides, kaynaklar: d.kaynaklar, butunluk: d.butunluk, yol: d.yol, title: d.title, lang: d.lang }));
    const sonra = K.yayinKarar(geri, TK_TEMIZ);
    assert.equal(sonra.durum, once.durum, f); assert.deepEqual(sonra.sayi, once.sayi, f); assert.deepEqual(sonra.kod, once.kod, f);
  });
});

test('G6 (R1 madde 1, canlı kalıcılık turunda bulundu) başlık değişince kapı yeniden hesaplanır; açılışta kayıtlı yayın özeti içerik puanına (d.quality) sızmaz', () => {
  /* qaIcerik başlığı okur (OPENING_OFF_TOPIC, ykSoz başlık sözcükleri); önbellek anahtarında başlık yoktu → kayda bir önceki başlığın özeti yazılıyordu (p2 13 ↔ 14) */
  const k = yap((d) => ({ durum: 'passed', bulgu: /eski/.test(d.title) ? [] : [{ code: 'USER_PROHIBITION_IGNORED', severity: 'warning', slide: 1 }] }));
  const d = { title: 'eski ad', slides: [{ lay: 'list', els: [] }], quality: { score: 90, pass: true } };
  assert.equal(k.yayinKarar(d, TK_TEMIZ).durum, 'ready');
  d.title = 'yeni ad'; const y = k.yayinKarar(d, TK_TEMIZ);
  assert.equal(y.durum, 'needs_review', 'aynı deste nesnesi, yeni başlık: önbellekten eski karar dönmemeli'); assert.deepEqual(y.kod.p1, ['USER_PROHIBITION_IGNORED']);
  assert.match(ink, /d\.butunluk \|\| null, tb, d\.title \|\| '', d\.lang \|\| ''(?:, typeof fqImza === 'function' \? fqImza\(d\) : '')?\]\)/);      /* #74: son QA imzası da anahtarda */
  /* fetchDeck: quality_report.yayin her açılışta yeniden hesaplanır; d.quality'ye kopyalanırsa kayıt öncesi/sonrası içerik raporu farklı olur */
  assert.match(ink, /qk !== 'icerik' && qk !== 'teknik' && qk !== 'yol' && qk !== 'gorsel' && qk !== 'yayin' && qk !== 'sonqa'\) qi\[qk\] = qq\[qk\];/);
});

test('G5 (EN) yayın açıklamasının her parçası İngilizce sözlükte: çevirici (js/acadex-i18n.js look) " · " parçalarını, {#} ve {*} kalıplarını aynı kuralla çözer; pencerede kodlar <code> içinde', () => {
  const T = {}, k = yap(() => ({ score: 90, pass: true, durum: 'ok', bulgu: [] }), null, { AX_EN: { t: T } }); k.yayinSozluk();
  /* acadex-i18n.js look'un sadeleştirilmiş kopyası (tam anahtar → sayı {#} → " · " parçaları → {*} kalıbı → sondaki noktalama) */
  const NUM = /\d+(?:[.,:]\d+)*/g, esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const PAT = Object.keys(T).filter((x) => x.includes('{*}')).map((x) => new RegExp('^' + x.split(/(\{[#*]\})/).map((p) => (p === '{*}' ? '(.+?)' : p === '{#}' ? '(\\d+(?:[.,:]\\d+)*)' : esc(p))).join('') + '$'));
  const look = (t) => { if (T[t] != null) return true; if (T[t.replace(NUM, '{#}')] != null) return true;
    if (t.includes(' · ')) return t.split(' · ').every((p) => !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(p) || /^[A-Z0-9 .,:%#+\-\/()&_]+$/.test(p) || look(p));
    if (PAT.some((re) => re.test(t))) return true; const m = t.match(/^(.*?)(\s*[:…!?.]+)$/); return !!(m && m[1] && T[m[1]] != null); };
  const ys = [K.yayinKarar(hazirla(FX('phase16-A')), TK_TEMIZ), K.yayinKarar(hazirla(FX('phase16-C')), TK_TEMIZ), K.yayinKarar(hazirla(FX('phase16-C'))), K.yayinKarar({ slides: [] })];
  assert.deepEqual(ys.map((y) => y.durum), ['not_ready', 'not_ready', 'not_ready', 'not_checked']);
  ys.forEach((y) => {
    assert.ok(look(k.yayinAciklama(y)), 'title: ' + k.yayinAciklama(y));
    k.yayinParca(y).forEach((p) => assert.ok(look(p.t), 'parça: ' + p.t));
  });
  assert.ok(k.yayinParca(ys[3]).some((p) => p.t === 'denetlenmeyen: deste'), 'iç kod değil okunur ad');
  assert.match(ink, /' · <span>' \+ X\(p\.t\) \+ '<\/span>' \+ \(p\.k \? ' <code>' \+ X\(p\.k\) \+ '<\/code>' : ''\)/);
});

summary();
