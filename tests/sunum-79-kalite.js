/* ==========================================================================
   ACADEX — #79 KALİTE DÜZELTMESİ: İLK 10 GERÇEK SUNUM SONRASI (tests/sunum-79-kalite.js)

   NEDEN VAR (02.12.2026, #79):
     #78 canlı 10 sunum benchmark'ı (paket ACADEX_78_LIVE_10_PRESENTATION_BENCHMARK) L-01…L-40 bulgularını verdi.
     Her bölüm gerçek eski örneği (benchmark içeriğinden, kimlikler maskeli) ve başka konudan yeni bir örneği sınar;
     #78 metnine özel sabit yoktur. Mutasyon testleri düzeltmeyi geri alınca testin düştüğünü gösterir.
     Bölümler:
       L01  son QA kalıcılığı: bekleyen fotoğraf/not işi, yakalama sırasında değişim, elle koşu, kayıt/yeniden açılış
       L02/L23/L29/L35  sayı biçimi deste dilinde: EN grafik ayırıcı/notu, TEKNIK LOCALE_NUMBER (metin, tablo, not), sunucu EN "60 %"
       L03/L21/L25/L26  ölçü kimliği: zincirde başka serinin değeri, tablo başlığındaki "Annual" istek değil, yıllık↔kümülatif / salınan↔önlenen / uydurulmuş metrik adı uyarısı (fixture sunum-79-kimlik.json)
       L04/L08/L14/L27/L28  köken: tablo hücresinde "(source7)", "Data is illustrative", düz değerli varsayım tablosu etiketi, uydurma "(company data)", künyede dosya adı, kısmi kurgu kaynakça notu
       L10  güvenlik değeri: göz/cilt kimyasal yıkama tabanı (fixture sunum-79-guvenlik.json, S07), erişim süresi/olumsuz cümle istisnası, kaynaksız süre/doz uyarısı
       L13/L19/L20  test asetatı: cevap anahtarı / doğru seçenek (QUIZ_*), görsel gönderme fiili "isolates", soru/seçenek etiketi bileşen değil (fixture sunum-79-egitim.json)
       L30  kısa boşluksuz etiket ("02") dar kutuda kırılmaz: sığdırma küçültür, kardeşler aynı punto, kırılma TEXT_OVERFLOW (Chrome, S01/5)
       L16  atıflı sayı atfedilen kaynak parçalarında yok ve sunucu yalnız bağlam parçası buldu → UNSUPPORTED_NUMERIC_CLAIM uyarı (S10 A4 "1.2 t CO₂")
       L37  sohbet editörü: model yanıt verdi ama sunucu denetimi düşürdü → nedeni (yalnız kod) günlüğe ve panele; "model kapalı" çipi açılmaz (S10 kopyası)
       L39  konuşmacı koçu: "local" gibi yer/ölçek sıfatı terim değil; olası soru aralığın tek ucunu tek değer gibi sormaz (S10 kopyası A3)
       L24  zayıf etiketli grafik maddeye inerken aynı etiket+değer zaten bir maddedeyse yinelenmez → "(continued)" asetatı doğmaz (S10 A6/A7)
       L34  kaynakça: satır sonlu PDF başlığı tek madde; notta "described in [12]," silinince yüklem askıda kalmaz (S10 kaynakça + not 10)
       L31  plan "gecersiz/sayi": kural aynı (plan bütünüyle düşer), günlüğe yalnız sayı türü kodu (yil/yuzde/sira/diger/kitle/kacin); S05 "sunucu" = Gemini 5xx, yeniden deneme yok (tasarım)
       L22  CALCULATION_BASIS_MISSING: kullanıcının kendi hedefi ("21 milyon TL", künyede ölçeksiz 21) "kullanıcı verisinde yok" sayılmaz (S03 @3); temelsiz hedef yine bulgu
       L32  yeniden açılışta kayıtlı son QA bulgusunun gerekçesi boş görünmez: "kayıtta tutulmaz" + nasıl alınacağı; model metni yine kaydedilmez (S04 @6/@8)
       L05  son QA taşma bulgusu: tablo ölçülür, grafik/diyagram/formül asetatında ölçüm kararı yok (Chrome measureH ile S02/7)
       L12/L15  istenen süreç / zaman aralığı / senaryo eşlemesi: istemde REQUIRED satırı (urZorunlu), QA TIMELINE_PERIOD_SHORT, SCENARIO_UNMAPPED, REQUESTED_VISUAL_MISSING zaman (fixture sunum-79-zaman.json)
       L38  Acadia not önerisi: asetatta/kaynakta olmayan sayı taşıyan cümle önizlemeden önce atılır; soru #70 K5 önizlemesinde P0 kalır (fixture sunum-79-acadia.json, S10 kopyası)
       L11  not–asetat uyumu: komşuyu anlatan not NOTES_SLIDE_MISMATCH (uyarı, P1); sunucu not uzatma i/komşu sınaması
       L06/L07/L09  hesap sözleşmesi: notun ifadesi/NRR/GRR/büyüme uygulamada; yer tutucu, eksik seri, tahmini iddia, hesaba [n] (fixture sunum-79-hesap.json)
   Canlı model/ağ çağrılmaz.

   Çalıştırma:  node tests/sunum-79-kalite.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };

/* ========================================================================== L01. son QA kalıcılığı */
const IST = cut(ink, '  /* ---------- #74 (Phase 18) SON ÇOK KİPLİ QA', '  /* #74 son */');
const YKS = cut(ink, '  var ykSinif = function (src, kod, onem) {', '  var ykIz = ');
const SAT = cut(ink, '  var SA_BOLUM = [', '  var sayiAyarla = function');
const titleOf = (s) => String(((s.els || [])[0] || {}).text || '');
/* sanal saat: setTimeout kuyruğu; her adımda mikro görevler boşaltılır (sonQa async) */
const saat = () => {
  const K = []; let simdi = 0;
  const st = (g, ms) => { K.push({ t: simdi + (ms || 0), g }); K.sort((a, b) => a.t - b.t); return K.length; };
  const bosalt = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  const ilerle = async (hedef, olay) => {
    for (;;) {
      await bosalt();
      const s = K[0], o = olay && olay.filter((x) => !x.oldu).sort((a, b) => a.t - b.t)[0];
      const t = Math.min(s ? s.t : Infinity, o ? o.t : Infinity);
      if (t > hedef) { simdi = hedef; return; }
      simdi = t;
      if (o && o.t === t) { o.oldu = true; o.g(); continue; }
      K.shift(); s.g();
    }
  };
  return { st, ilerle, get simdi() { return simdi; } };
};
const kur = (o) => {
  const d = o.deck, LY = { appendChild: () => {} };
  const doc = { createElement: () => ({ setAttribute() {}, style: {}, parentNode: null }) };
  const anahtar = (x) => 'abc123:' + JSON.stringify(x.slides).length;
  return new Function('deck', 'window', 'document', 'arr', 'X', 'titleOf', 'gvYazi', 'gorselAnahtar', 'gorselTur', 'gqDil', 'yaziHazirSoz', 'h2cLib', 'gorselCek', 'fn', 'W', 'H', 'LY', 'gorselKos', 'console', 'setTimeout',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};var QA_KRITIK={SECTION_DROPPED:1};var YK_P1={};var overflows=null, snapHazir=null;' + SAT + YKS + (o.ist || IST) +
    ';return { sonQa, fqOtomatik, fqAnahtar, fqKayitli, fqIsBas, fqIsVar, fqTaze, get deck() { return deck; }, set deck(v) { deck = v; } };')(
    d, { AX_EN: { t: {} } }, doc, arr, (t) => String(t), titleOf, (s) => (s.els || []).map((e) => e.text || '').join(' '), anahtar, (s) => (s.lay === 'cover' ? 'cover' : 'content'), () => 'tr', async () => {},
    o.h2c ? async () => ({}) : async () => { throw new Error('yok'); }, o.cek || (async () => ({ img: 'data:image/jpeg;base64,AAAA' })), o.fn, 960, 540, LY, null, { warn() {} }, o.st);
};
const tamam = () => ({ durum: 'tamam', model: 'gemini-3.5-flash-lite', son_qa: { v: 1, saglayici: 'gemini', bulgular: [], kapsam: [] }, tok: { gir: 10, cik: 5, dusun: 0, top: 15 } });
const sahteFn = () => { const f = async (ad, body) => { f.n++; f.son = body; return tamam(); }; f.n = 0; return f; };
/* S05 biçimi (#78): kapak + tablo asetatı; fotoğraf + künye basımdan ~5 sn sonra gelir. Yeni konu: göl suyu kalitesi */
const deste = (konu) => ({ id: 'd79', slides: [{ lay: 'cover', els: [{ text: konu }] }, { lay: 'content', els: [{ text: 'Bulgular' }, { text: 'Oran 2024 %18,77' }], notes: 'not' }, { lay: 'content', els: [{ text: 'Sonuç' }] }] });
const fotoKoy = (d) => { d.slides[0].els.push({ type: 'img', text: '' }, { type: 't', text: 'Fotoğraf: Wikimedia Commons, CC BY-SA 4.0' }); };

for (const konu of ['Belediyenin su kayıp oranı', 'Göl suyu kalitesi izleme']) {
  test('L01a [' + konu + '] fotoğraf 3 sn sessizlikten SONRA gelir: son QA bekler, fotoğraflı son durumu tek çağrıyla denetler, özet kaydedilir', async () => {
    const S = saat(), d = deste(konu), f = sahteFn(), C = kur({ deck: d, fn: f, st: S.st, h2c: true });
    const bitti = C.fqIsBas(d);      /* illustrate isteği yolda */
    C.fqOtomatik(d);
    await S.ilerle(60000, [{ t: 7000, g: () => { fotoKoy(d); bitti(); } }]);
    assert.equal(f.n, 1, 'tek son QA çağrısı');
    assert.ok(JSON.stringify(f.son.asetatlar).includes('Wikimedia'), 'modele giden girdi fotoğraf künyesini içerir (yakalama yerleşimden sonra)');
    assert.ok(d.sonqa && d.sonqa.h === C.fqAnahtar(d), 'özet şimdiki desteye ait');
    assert.ok(!C.fqIsVar(d));
  });
}
test('L01b yakalama sürerken künye yerleşir: model ÇAĞRILMAZ, otomatik koşu yeni durumda bir kez yeniden kurulur, sonuç kaydedilir', async () => {
  const S = saat(), d = deste('Belediyenin su kayıp oranı'), f = sahteFn(); let ilk = true;
  const cek = async () => { if (ilk) { ilk = false; fotoKoy(d); } return { img: 'data:image/jpeg;base64,AAAA' }; };
  const C = kur({ deck: d, fn: f, st: S.st, h2c: true, cek });
  C.fqOtomatik(d);
  await S.ilerle(5000);
  assert.equal(f.n, 0, 'ilk koşu bayat girdiyle modele gitmez');
  await S.ilerle(60000);
  assert.equal(f.n, 1); assert.ok(JSON.stringify(f.son.asetatlar).includes('Wikimedia'));
  assert.ok(d.sonqa && d.sonqa.h === C.fqAnahtar(d));
});
test('L01c sürekli değişen deste: yeniden kurma en çok 2 tur, model hiç çağrılmaz (sonsuz döngü/ücretli çağrı yok)', async () => {
  const S = saat(), d = deste('Göl suyu kalitesi izleme'), f = sahteFn(); let k = 0;
  const cek = async () => { d.slides[2].els.push({ text: 'x' + (k++) }); return { img: 'data:image/jpeg;base64,AAAA' }; };
  const C = kur({ deck: d, fn: f, st: S.st, h2c: true, cek });
  C.fqOtomatik(d);
  await S.ilerle(600000);
  assert.equal(f.n, 0); assert.ok(!d.sonqa);
  assert.ok(k <= 3 * 3 + 1, 'tur sınırı: ' + k);
});
test('L01d elle koşu (yeniden): değişim varsa çağrı yok, sonuç "degisti", otomatik yeniden kurma yok', async () => {
  const S = saat(), d = deste('Belediyenin su kayıp oranı'), f = sahteFn(); let ilk = true;
  const cek = async () => { if (ilk) { ilk = false; fotoKoy(d); } return { img: 'data:image/jpeg;base64,AAAA' }; };
  const C = kur({ deck: d, fn: f, st: S.st, h2c: true, cek });
  await C.sonQa(true); await S.ilerle(60000);
  assert.equal(f.n, 0);
  await C.sonQa(true); assert.equal(f.n, 1, 'ikinci elle koşu durgun destede çalışır');
});
test('L01e kayıt → yeniden açılış: JSON gidiş-dönüşte özet geçerli, aynı içerik için ikinci otomatik çağrı yok', async () => {
  const S = saat(), d = deste('Göl suyu kalitesi izleme'), f = sahteFn(), C = kur({ deck: d, fn: f, st: S.st, h2c: true });
  C.fqOtomatik(d); await S.ilerle(60000); assert.equal(f.n, 1);
  const d2 = JSON.parse(JSON.stringify(d)), S2 = saat(), f2 = sahteFn(), C2 = kur({ deck: d2, fn: f2, st: S2.st, h2c: true });
  assert.ok(C2.fqKayitli(d2), 'yeniden açılışta kayıtlı özet');
  C2.fqOtomatik(d2); await S2.ilerle(60000); assert.equal(f2.n, 0);
});
test('L01f üreticiler işaretli: illustrate, otomatik fotoğraf ve not istekleri fqIsBas ile başlar, her çıkış yolunda biter', () => {
  const ILL = cut(ink, '  var illustrate = function (made, topic) {', '  /* BOŞ ŞERİT BASILMADAN ÖNCE YAZILIR');
  /* typeof koruması: #74 bloğunu dilimlemeyen düzenekler (sunum-gorsel-yuva) illustrate'i yine koşar */
  assert.match(ILL, /var isBitti = typeof fqIsBas === 'function' \? fqIsBas\(deck\) : function \(\) \{\};[^\n]*\n    fn\('sunum-research', \{ action: 'illustrate'/);
  assert.equal(ink.split("var isBitti = typeof fqIsBas === 'function' ? fqIsBas(deck) : function () {};").length - 1, 3, 'üç üretici de işaretli');
  assert.equal(ILL.split('isBitti()').length - 1, 5, 'illustrate: aday yok, kapak denemesi yok, kapak sonucu, kapak hatası, istek hatası');
  const AP = cut(ink, '  var autoPhotos = function (made, q) {', '  var notlariYaz = function');
  assert.equal(AP.split('isBitti()').length - 1, 4);
  const NT = cut(ink, '  var notlariYaz = function', '  var illustrate = function');
  assert.equal(NT.split('isBitti()').length - 1, 2);
});
test('L01-M mutasyonlar: bekleme ve yeniden sınama kaldırılınca bayat sonuç geri gelir', async () => {
  /* M1: fqIsVar beklemesi yok → 4,5 sn'de fotoğrafsız girdiyle çağrı */
  const M1 = degis(IST, [["      if (fqIsVar(d)) { once = null; if (++dene < 40) setTimeout(bak, 3000); return; }\n", '']]);
  { const S = saat(), d = deste('Belediyenin su kayıp oranı'), f = sahteFn(), C = kur({ deck: d, fn: f, st: S.st, h2c: true, ist: M1 }); const b = C.fqIsBas(d); C.fqOtomatik(d);
    await S.ilerle(60000, [{ t: 7000, g: () => { fotoKoy(d); b(); } }]);
    assert.ok(!JSON.stringify(f.son.asetatlar).includes('Wikimedia'), 'mutasyonda fotoğrafsız girdi gider (test bunu yakalar)'); }
  /* M2: gönderim öncesi yeniden sınama yok → bayat girdiyle çağrı, özet yazılmaz */
  const M2 = degis(IST, [['if (deck !== d || anahtar !== fqAnahtar(d)) { sonuc = ', 'if (false) { sonuc = ']]);
  { const S = saat(), d = deste('Belediyenin su kayıp oranı'), f = sahteFn(); let ilk = true;
    const cek = async () => { if (ilk) { ilk = false; fotoKoy(d); } return { img: 'x' }; };
    const C = kur({ deck: d, fn: f, st: S.st, h2c: true, cek, ist: M2 }); C.fqOtomatik(d); await S.ilerle(5000);
    assert.equal(f.n, 1, 'mutasyonda bayat çağrı yapılır'); assert.ok(!d.sonqa, 've özet kaybolur (L-01 belirtisi)'); }
});

/* ========================================================================== L06/L07/L09. hesap sözleşmesi
   #78 S05: "%? (hesaplama gerektirir)" ve tek serili "Verilen ve Faturalanan" grafiği; S06: NRR [3] ile atıflı, "2 %-3 %" büyüme,
   formül yalnız notta, "115 % NRR". Beklenen değerler elle hesaplandı (aşağıda), uygulamanın çıktısından kopyalanmadı. */
const { loadFromSource } = require('./_ts-extract.js');
const FX = JSON.parse(read('tests/fixtures/sunum-79-hesap.json'));
const kopya = (x) => JSON.parse(JSON.stringify(x));
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const chartVals = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return chartVals;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf2 = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const HZ = cut(ink, '  /* ---------- #79 HESAP SÖZLEŞMESİ', '  /* #79 hesap son */');
const VT = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const govde = (hz, vt) => ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
  (vt || VT) + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + cut(ink, '  /* #74 (Phase 18)', '  /* #74 son */') + (hz == null ? HZ : hz);
const hzYap = (hz, vt) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(hz, vt) + ';return {bvKur:bvKur,hzBulgu:typeof hzBulgu==="function"?hzBulgu:null,hzYerlestir:typeof hzYerlestir==="function"?hzYerlestir:null,hzGrafik:typeof hzGrafik==="function"?hzGrafik:null,hzGonder:typeof hzGonder==="function"?hzGonder:null};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const HK = hzYap();
const yuv = (a) => a.map((v) => (v == null ? null : Math.round(v * 100) / 100));
const hzDeste = (X, K = HK) => { const d = kopya(X.deste); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(X.not)); return d; };
const hzKod = (d, K = HK) => { const b = []; K.hzBulgu(d, b); return b.map((z) => z.code + '@' + z.slide); };
const hzUret = (X, K = HK) => { const b = K.bvKur(X.not), d = kopya(X.deste); const g = K.hzGrafik(d.slides, b), r = K.hzYerlestir(d.slides, b, X.dil === 'en'); d.butunluk = Object.assign({}, d.butunluk, b); return { d, g, r }; };
const metin = (s) => s.els.map((e) => e.text || '').join(' | ');
/* elle: (12.450.000−9.210.000)/12.450.000 = 26,024…; 2024: 2.514.750/13.400.000 = 18,766… */
const S05_KAYIP = [26.02, 23.96, 21.86, 18.77];
/* elle: NRR Q2 = (1.240.000 + 70.250 − 41.000)/1.240.000 = 102,359…; Q3 (1.318.500+88.100−39.800)/1.318.500 = 103,663…; Q4 (1.402.750+96.400−45.300)/1.402.750 = 103,643… */
const S06_NRR = [null, 102.36, 103.66, 103.64], S06_BUY = [null, 6.33, 6.39, 7.74];

test('L06a S05 (gerçek not): "Kayıp oranı = (Verilen − Faturalanan) ÷ Verilen" uygulamada hesaplanır, yüzde, dört yıl, formül görünür metni', () => {
  const b = HK.bvKur(FX.S05.not), h = arr(b.hesap).find((x) => x.tur === 'ifade');
  assert.ok(h, 'ifade hesabı'); assert.deepEqual(yuv(h.d), S05_KAYIP); assert.equal(h.birim, '%'); assert.deepEqual(h.donem, ['2021', '2022', '2023', '2024']);
  assert.equal(h.ad, 'Kayıp oranı'); assert.match(h.f[0], /^Kayıp oranı = \(Verilen − Faturalanan\) ÷ Verilen × 100$/); assert.equal(h.istek, 1);
  assert.ok(!arr(b.formul).length, 'A/B formülü değil (vtTurev dokunmaz)');
});
test('L06b S05 QA: yer tutucu ve "hesaplanmalı" REQUIRED_DATA_MISSING; gündem satırındaki "%30" (bütçe etkisi) hesap iddiası sayılmaz', () => {
  const k = hzKod(hzDeste(FX.S05));
  assert.ok(k.includes('REQUIRED_DATA_MISSING@7'), k.join(' ')); assert.ok(k.includes('REQUIRED_DATA_MISSING@10'), k.join(' '));
  assert.ok(!k.some((x) => /^CALCULATION_MISMATCH@[12]$/.test(x)), 'gündem/akış yan cümlesi: ' + k.join(' '));
  assert.equal(ICERIK.REQUIRED_DATA_MISSING[0], 'error', 'P0 kalır');
});
test('L06c S05 basım: yer tutucu dönemi kesinse doldurulur ("Belediye (2024)" → %18,77), açıklama silinir; "hesaplanmalı" kalan asetat yine bulgu', () => {
  const { d, r } = hzUret(FX.S05); const s7 = metin(d.slides[6]);
  assert.equal(r.doldu, 1); assert.match(s7, /= %18,77\./); assert.ok(!/%\s*\?|hesaplama gerektirir/.test(s7), s7);
  const k = hzKod(d); assert.ok(!k.includes('REQUIRED_DATA_MISSING@7'), k.join(' ')); assert.ok(k.includes('REQUIRED_DATA_MISSING@10'), 'metni uygulama yeniden yazmaz');
});
test('L07 S05 grafik: başlık iki kullanıcı serisini anıyor → ikinci seri eklenir (çizilen önde, değerler nottan); önce VISUAL_DATA_MISMATCH', () => {
  assert.ok(hzKod(hzDeste(FX.S05)).includes('VISUAL_DATA_MISMATCH@6'));
  const { d, g } = hzUret(FX.S05), c = d.slides[5].els.find((e) => e.type === 'chart').chart;
  assert.equal(g, 1); assert.deepEqual(c.series.map((x) => x.ad), ['Verilen', 'Faturalanan']);
  assert.deepEqual(c.series[0].data, c.data, 'series[0] = çizilen veri'); assert.deepEqual(c.series[1].data, [9210000, 9870500, 10240000, 10885250]);
  assert.ok(!hzKod(d).includes('VISUAL_DATA_MISMATCH@6'));
});
test('L09a S06 (gerçek not): "MRR" / "Churned MRR" adı çakışmaz; NRR dönem başı MRR paydasıyla, MRR çeyrek büyümesi', () => {
  const b = HK.bvKur(FX.S06.not);
  assert.deepEqual(b.seri.map((s) => s.ad), ['mrr', 'churned mrr', 'expansion']);
  const n = b.hesap.find((h) => h.tur === 'nrr'), g = b.hesap.find((h) => h.tur === 'buyume' && h.ad === 'MRR');
  assert.deepEqual(yuv(n.d), S06_NRR); assert.deepEqual(yuv(g.d), S06_BUY); assert.equal(Math.round(g.ek.kum * 100) / 100, 21.88);
  assert.match(n.f[1], /^NRR = \(Starting MRR \+ Expansion − Churned MRR\) ÷ Starting MRR × 100$/); assert.equal(n.formulIstek, 1, 'not "Show NRR formula" diyor');
});
test('L09b S06 QA: tahmini "2 %-3 %" büyüme CALCULATION_MISMATCH, hesaplanan NRR\'ye [3] SYNTHETIC_CITED (L-08: not "Data is illustrative" → kurgusal; önce USER_DATA_CITED uyarısıydı), formül yalnız notta FORMULA_NOT_VISIBLE; 102.4 / 103.6 tutar', () => {
  const k = hzKod(hzDeste(FX.S06));
  assert.ok(k.includes('CALCULATION_MISMATCH@8'), k.join(' ')); assert.ok(k.includes('SYNTHETIC_CITED@7'), k.join(' ')); assert.ok(!k.includes('USER_DATA_CITED@7'), 'kurgusal destede aynı satır iki kez sayılmaz'); assert.ok(k.some((x) => x.startsWith('FORMULA_NOT_VISIBLE@')), k.join(' '));
  assert.ok(!k.includes('CALCULATION_MISMATCH@7'), '102.4 % / 103.6 % yuvarlanmış doğru değer');
});
test('L09c S06 not: "The 115 % NRR figure" tek başına da CALCULATION_MISMATCH (görünür satır kaldırılınca); "For example, a 104 % NRR" örnek cümlesi sınanmaz', () => {
  const d = hzDeste(FX.S06); d.slides[7].els = d.slides[7].els.filter((e) => !/2 %-3 %/.test(e.text || ''));
  const b = []; HK.hzBulgu(d, b); const z = b.find((x) => x.code === 'CALCULATION_MISMATCH' && x.slide === 8);
  assert.ok(z && /notta 115%/.test(z.why), JSON.stringify(b)); assert.ok(!b.some((x) => x.slide === 6 && x.code === 'CALCULATION_MISMATCH'));
});
test('L09d S06 basım: formül + üç çeyrek EN biçimiyle görünür asetata girer, FORMULA_NOT_VISIBLE kalkar', () => {
  const { d, r } = hzUret(FX.S06); assert.equal(r.satir.length, 1);
  const t = d.slides[r.satir[0]].els.find((e) => e.gv === 'formul').text;
  assert.match(t, /Q2 2024: 102\.36% · Q3 2024: 103\.66% · Q4 2024: 103\.64% \(computed from your data\)$/);
  assert.ok(!hzKod(d).some((x) => x.startsWith('FORMULA_NOT_VISIBLE')));
});
test('L06-K1 yeni konu (EN, otel doluluk): farklı ad/ifade; doğru iddia sessiz, yanlış dönem değeri yakalanır, kıyas cümlesi sınanmaz', () => {
  const X = { dil: 'en', not: '| Year | Capacity | Empty beds |\n|---|---|---|\n| 2020 | 52,000 | 23,400 |\n| 2021 | 54,000 | 13,500 |\n| 2022 | 55,000 | 4,950 |\nOccupancy rate = (Capacity − Empty beds) ÷ Capacity; show the formula.',
    deste: { lang: 'en', butunluk: {}, slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Hotel occupancy' }] },
      { lay: 'list', notes: '', els: [{ type: 'h', text: 'Occupancy recovery' }, { type: 'ul', text: 'Occupancy rate reached 91 % in 2022.\nOccupancy rate was 60 % in 2021.\nIndustry average occupancy rate is above 70 %.' }] }] } };
  const b = HK.bvKur(X.not), h = b.hesap.find((x) => x.tur === 'ifade');
  assert.deepEqual(yuv(h.d), [55, 75, 91]);      /* elle: 28.600/52.000, 40.500/54.000, 50.050/55.000 */
  const bu = []; HK.hzBulgu(hzDeste(X), bu); const cm = bu.filter((z) => z.code === 'CALCULATION_MISMATCH');
  assert.equal(cm.length, 1); assert.match(cm[0].why, /^60%/); assert.ok(bu.some((z) => z.code === 'FORMULA_NOT_VISIBLE'));
});
test('L09-K2 yeni konu (TR, GRR): daralma + kayıp, genişleme yok; GRR dönem başı ARR paydası', () => {
  const not = '| Çeyrek | ARR (TL) | Kayıp ARR (TL) | Daralma (TL) |\n|---|---|---|---|\n| Ç1 2025 | 2.000.000 | 40.000 | 20.000 |\n| Ç2 2025 | 2.100.000 | 50.000 | 10.000 |\n| Ç3 2025 | 2.150.000 | 63.000 | 21.000 |\nBrüt gelir tutma (GRR) göster.';
  const b = HK.bvKur(not), g = b.hesap.find((h) => h.tur === 'grr');
  assert.deepEqual(b.seri.map((s) => s.ad), ['arr', 'kayıp arr', 'daralma']);
  assert.deepEqual(yuv(g.d), [null, 97, 96]);      /* elle: (2.000.000−60.000)/2.000.000; (2.100.000−84.000)/2.100.000 */
  assert.ok(!b.hesap.some((h) => h.tur === 'nrr'), 'NRR anılmadı');
});
test('L06-K3 hesap istenmeyen not: yalnız büyüme (istek yok); "kayıp oranı %25" ve "hesaplanmalı" yanlış alarm vermez', () => {
  const not = FX.S05.not.replace(/Kayıp oranı[^\n]*/, 'Grafik iste.'), b = HK.bvKur(not);
  assert.ok(b.hesap.every((h) => h.tur === 'buyume' && !h.istek));
  const d = kopya(FX.S05.deste); d.slides[6].els = [{ type: 'h', text: 'Kayıp' }, { type: 't', text: 'Kayıp oranı %25 civarında; kesin değer ayrıca hesaplanmalı.' }]; d.butunluk = Object.assign({}, d.butunluk, b);
  assert.deepEqual(hzKod(d).filter((x) => !x.startsWith('VISUAL')), []);
});
test('L06-K4 dönem belirsizse yer tutucu doldurulmaz (uydurma yok), QA söyler', () => {
  const X = kopya(FX.S05); X.deste.slides[6].els = [{ type: 'h', text: 'Kayıp oranı' }, { type: 't', text: 'Kayıp oranı = %? (hesaplama gerektirir).' }];
  const { d, r } = hzUret(X); assert.equal(r.doldu, 0); assert.ok(/%\?/.test(metin(d.slides[6])));
  assert.ok(hzKod(d).includes('REQUIRED_DATA_MISSING@7'));
});
test('L06-S istek/sunucu: istemci hesabı ≤4 kalem gider; sunucu temizler, USER CALCULATIONS satırı TR/EN biçimli, sayılar kullanıcı dizininde', () => {
  const g = HK.hzGonder(HK.bvKur(FX.S06.not).hesap);
  assert.equal(g.length, 4); assert.deepEqual(g[0].d, [null, 102.36, 103.66, 103.64]); assert.ok(JSON.stringify(g).length < 900);
  const S = loadFromSource('supabase/functions/sunum-research/index.ts', ['urHesap', 'urHesapSatir']);
  assert.deepEqual(S.urHesap(g, ''), [], 'talimat yoksa hesap yok');
  const h = S.urHesap([...g, { ad: '<x>', d: [1] }, { ad: 'y', d: [Infinity] }], 'not'); assert.equal(h.length, 4);
  assert.deepEqual(S.urHesap([{ ad: 'a<b>`', f: 'x'.repeat(400), birim: 'TL', donem: ['Q1'], d: ['1', 5] }], 'n'), [], 'sayı olmayan değer null; hepsi null → atılır');
  const en = S.urHesapSatir(h, 'en'), tr = S.urHesapSatir(S.urHesap(HK.hzGonder(HK.bvKur(FX.S05.not).hesap), 'n'), 'tr');
  assert.match(en, /NRR = \(Starting MRR \+ Expansion − Churned MRR\) ÷ Starting MRR × 100 \[show\]: Q2 2024 102\.36%; Q3 2024 103\.66%; Q4 2024 103\.64%/);
  assert.match(tr, /Kayıp oranı = \(Verilen − Faturalanan\) ÷ Verilen × 100 \[show\]: 2021 %26,02; 2022 %23,96; 2023 %21,86; 2024 %18,77/);
  const srv = read('supabase/functions/sunum-research/index.ts');
  /* Solution First: kullanıcının kirala/al vakasının bağımsız hesaplanmış bugünkü değerleri (B96.finIstem; finans vakası yoksa boş dize, istem token-nötr) USER CALCULATIONS ile zorunlu çıktı satırı arasında yer alır; STUDENT FIRST P0-02: ardından kullanıcının NBD senaryosunun bağımsız hesabı (yalnız web/konu yolu, belge yolunda yok; ayrışmayan senaryoda boş dize) */ assert.match(srv, /\+ urHesapSatir\(hesapK, lang\) \+ urZorunlu\(topic, niyet\.talimat, lang\) \+ B96\.finIstem\(niyet\.talimat \|\| ""\, lang\) \+ \(docText \? "" : B96\.npvIstem\(B96\.npvMetin\(topic, niyet\.talimat\), lang\)\) \+ up\.satir;/); assert.match(srv, /const userIdx = buildNumIndex\(\(niyet\.talimat \|\| ""\) \+ hesapK\.map/);
  assert.match(ink, /if \(t && typeof bvKur === 'function' && typeof hzGonder === 'function'\) \{ var hz = arr\(bvKur\(t\)\.hesap\); if \(hz\.length\) b\.hesap = hzGonder\(hz\.slice\(0, 4\)\); \}/);
});
test('L06-B bağlantılar: bvKur → hzKur, qaIcerik → hzBulgu, basımda gvYerlestir\'den önce, künyeye hesap', () => {
  assert.match(ink, /if \(typeof mfKur === 'function'\) b = mfKur\(t, b\);[^\n]*\n    if \(typeof hzKur === 'function'\) b = hzKur\(t, b\);/);
  assert.match(ink, /p0 \+= ykV && typeof hzBulgu === 'function' \? hzBulgu\(d, out\.bulgu\) : 0;/);
  assert.match(ink, /typeof hzYerlestir === 'function'\) \{ hzGrafik\(made, plotMeta\.butunluk\); hzYerlestir\(made, plotMeta\.butunluk, ENn\); \}[^\n]*\n    if \(mode !== 'append' && plotMeta\.butunluk && typeof gvYerlestir/);
  assert.match(ink, /if \(arr\(bv0\.hesap\)\.length\) deck\.butunluk\.hesap = bv0\.hesap\.slice\(0, 6\);/);
});
test('L06-M mutasyonlar: payda, yan cümle, ad çakışması, yer tutucu dönemi, ikinci seri', () => {
  const dene = (ad, hz, vt, f) => { let K = null; try { K = hzYap(hz, vt); f(K); } catch (e) { return; } assert.fail('mutasyon yakalanmadı: ' + ad); };
  dene('NRR paydası bu dönem', degis(HZ, [['(Lv[j - 1] + e - c) / Lv[j - 1] * 100', '(Lv[j - 1] + e - c) / Lv[j] * 100']]), null,
    (K) => assert.deepEqual(yuv(K.bvKur(FX.S06.not).hesap.find((h) => h.tur === 'nrr').d), S06_NRR));
  dene('yan cümle bölmesi yok', degis(HZ, [["l0.t.split(/,\\s+|;\\s*/)", '[l0.t]']]), null,
    (K) => assert.ok(!hzKod(hzDeste(FX.S05, K), K).some((x) => /^CALCULATION_MISMATCH@[12]$/.test(x))));
  dene('ad çakışması düzeltmesi yok', null, degis(VT, [["es.forEach(function (x) { var a = ws(x.tam)", "[].forEach(function (x) { var a = ws(x.tam)"]]),
    (K) => assert.deepEqual(K.bvKur(FX.S06.not).seri.map((s) => s.ad), ['mrr', 'churned mrr', 'expansion']));
  dene('dönem kesinliği yok', degis(HZ, [["if (idx.length !== 1 || h.d[idx[0]] == null) return;", "if (!idx.length) idx = [h.d.length - 1];"]]), null,
    (K) => { const X = kopya(FX.S05); X.deste.slides[6].els = [{ type: 'h', text: 'Kayıp oranı' }, { type: 't', text: 'Kayıp oranı = %? (hesaplama gerektirir).' }]; assert.equal(hzUret(X, K).r.doldu, 0); });
  dene('ikinci seri eklenmez', degis(HZ, [["c.series = sira.map(", "if (0) c.series = sira.map("]]), null, (K) => assert.equal(arr(hzUret(FX.S05, K).d.slides[5].els.find((e) => e.type === 'chart').chart.series).length, 2));
  dene('hesap hiç yok (#78 durumu)', degis(HZ, [["    if (H.length) b.hesap = H.slice(0, 6);", "    void H;"]]), null, (K) => assert.ok(hzKod(hzDeste(FX.S05, K), K).includes('REQUIRED_DATA_MISSING@10')));
});


/* ========================================================================== L02/L23/L29/L35. sayı biçimi deste dilinde
   #78: EN destede chartSVG "61.500" (S06) ve "14,2" (S10), EN grafikte Türkçe "2026, 2028, 2029 verisi yok" (S10); TR notta "1,544 m³" (S09,
   NOTES_UNSUPPORTED_CLAIM diye yakalanmıştı); EN asetatta "15-20 %", "80 %" (S10), "42.2 %" (S02). Grafik verisi #78 paketinden birebir. */
const GRS = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const svgYap = (g, deste) => new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', 'deck', g + ';return chartSVG;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => String(t), (c) => c, '#2F6BFF', deste);
const S06_GRAFIK = { type: 'line', labels: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'], data: [61500, 70250, 88100, 96400], unit: '$', name: 'Expansion', kaynak: 'kullanici', series: [{ ad: 'Expansion', birim: '$', data: [61500, 70250, 88100, 96400] }, { ad: 'Churned MRR', birim: '$', data: [37200, 41000, 39800, 45300] }] };
const S10_GRAFIK = { type: 'bar', labels: ['2025', '2027', '2030'], data: [14.2, 36.9, 78.5], unit: '€ million', kaynak: 'kullanici' };
const yazilar = (svg) => [...svg.matchAll(/>([^<>]+)</g)].map((m) => m[1]);
const TK = Function('arr', cut(ink, '  var META_RE = ', '  /* A + C + E') + '\nreturn { teknikIcerik: teknikIcerik, yerelSayi: yerelSayi };')(arr);
const tkKos = (d) => { const o = []; TK.teknikIcerik(d, d.slides, null, {}, (c, sev, n, el) => o.push(c + '@' + n + (el == null ? '' : ':' + el))); return o.filter((x) => x.startsWith('LOCALE_NUMBER')); };

test('L02a S06/S10 gerçek grafik EN destede İngilizce biçim: 61,500 · 14.2 · "no data for 2026, 2028, 2029"; Türkçe sözcük yok', () => {
  const sv = svgYap(GRS, { lang: 'en' }), a = yazilar(sv(S06_GRAFIK, 960, 400)), b = yazilar(sv(S10_GRAFIK, 960, 400));
  ['61,500', '96,400', '45,300'].forEach((x) => assert.ok(a.includes(x), x + ' · ' + a.join('|')));
  assert.ok(!a.some((x) => /^\d{1,3}\.\d{3}$/.test(x)), 'TR binlik: ' + a.join('|'));
  ['14.2', '36.9', '78.5'].forEach((x) => assert.ok(b.includes(x), x)); assert.ok(!b.some((x) => /\d,\d/.test(x)));
  assert.ok(b.includes('no data for 2026, 2028, 2029'), b.join('|')); assert.ok(!/verisi yok|veri yok|ayrı birim|Seri \d/.test(a.concat(b).join(' ')));
});
test('L02b aynı grafik TR destede ve destesiz (özet kartı) Türkçe kalır (önceki çıktı birebir); c.lang desteyi geçer', () => {
  const tr = svgYap(GRS, { lang: 'tr' }), yok = svgYap(GRS, null), b = yazilar(tr(S10_GRAFIK, 960, 400));
  assert.ok(b.includes('14,2') && b.includes('2026, 2028, 2029 verisi yok'), b.join('|')); assert.ok(yazilar(tr(S06_GRAFIK, 960, 400)).includes('61.500'));
  assert.equal(yok(S06_GRAFIK, 960, 400), tr(S06_GRAFIK, 960, 400)); assert.equal(yok(S10_GRAFIK, 960, 400), tr(S10_GRAFIK, 960, 400));
  assert.ok(yazilar(tr(Object.assign({ lang: 'en' }, S10_GRAFIK), 960, 400)).includes('14.2'));
  const pasta = yazilar(svgYap(GRS, { lang: 'en' })({ type: 'pie', labels: ['A', 'B'], data: [1500, 500] }, 600, 300));
  assert.ok(pasta.includes('A · 1,500 (75%)'), pasta.join('|')); assert.ok(yazilar(tr({ type: 'pie', labels: ['A', 'B'], data: [1500, 500] }, 600, 300)).includes('A · 1.500 (%75)'));
});
test('L29 LOCALE_NUMBER: S09 TR notu "1,544 m³ … 1,346 m³" ve TR asetatta "12,450,000" işaretlenir; TR "1.544", "%1,5", "14.11.2026" geçer', () => {
  const S09_NOT = '2009’da kişi başına düşen kullanılabilir su miktarı 1,544 m³’e geriledi, 2020’de ise 1,346 m³’e düştü.';
  assert.deepEqual(TK.yerelSayi(S09_NOT, false), ['1,544', '1,346']);
  const d = { lang: 'tr', slides: [{ id: 'a', lay: 'list', notes: S09_NOT, els: [{ id: 'a1', type: 't', text: 'Kayıp %1,5 azaldı; 1.544 m³ (14.11.2026).' }] },
    { id: 'b', lay: 'list', els: [{ id: 'b1', type: 'ul', text: 'Verilen su 12,450,000 m³' }, { id: 'b2', type: 'table', table: { headers: ['Yıl', 'm³'], rows: [['2021', '9,210,000']] } }] }] };
  assert.deepEqual(tkKos(d), ['LOCALE_NUMBER@1', 'LOCALE_NUMBER@2:b1', 'LOCALE_NUMBER@2:b2']);
  d.slides[0].notes = S09_NOT.replace('1,544', '1.544').replace('1,346', '1.346'); d.slides[1].els[0].text = 'Verilen su 12.450.000 m³'; d.slides[1].els[1].table.rows = [['2021', '9.210.000']];
  assert.deepEqual(tkKos(d), [], 'Türkçe ayırıcıyla doğru yazım');
});
test('L02c EN metin: "61.500", "1.234.567", "1.234,5", "14,2" işaretlenir; "0.035", "1.544", "1,544", "[1,2]", "Q1,2", tarih, DOI geçer', () => {
  ['Expansion reached 61.500 USD', 'Population 1.234.567', 'Cost 1.234,5 EUR', 'Budget 14,2 € million'].forEach((t) => assert.equal(TK.yerelSayi(t, true).length, 1, t));
  ['p = 0.035 and R² = 0.912', 'Length 1.544 m', 'Revenue 1,544 USD', 'Shown in [1,2] and (3,4)', 'Q1,2 2024', 'Dated 14.11.2026', 'doi:10.1000/182.500', 'https://x.org/a/61.500'].forEach((t) => assert.deepEqual(TK.yerelSayi(t, true), [], t));
  const d = { lang: 'en', slides: [{ id: 'a', lay: 'list', els: [{ id: 'a1', type: 't', text: 'Expansion reached 61.500 USD' }] }, { id: 'r', lay: 'refs', els: [{ id: 'r1', type: 't', text: '[1] Doe, J. (2020). 12,345 pages. 61.500' }] }] };
  assert.deepEqual(tkKos(d), ['LOCALE_NUMBER@1:a1'], 'kaynakça denetlenmez');
  assert.equal(ICERIK.LOCALE_NUMBER, undefined); assert.equal(TEKNIK.LOCALE_NUMBER[0], 'warning');
});
test('L35 sunucu yazim: EN "15-20 %" → "15-20%", "± 20 %" → "±20%", "42.2 %" → "42.2%"; TR kuralı aynı ("%60")', () => {
  const S = loadFromSource('supabase/functions/sunum-research/index.ts', ['AYLAR', 'trDec', 'yazim']);
  assert.equal(S.yazim('representing 15-20 % of local emissions; up to 80 % over a decade', 'en'), 'representing 15-20% of local emissions; up to 80% over a decade');
  assert.equal(S.yazim('accuracy ± 20 % and 42.2 % were male', 'en'), 'accuracy ±20% and 42.2% were male');
  assert.equal(S.yazim('Oran 60 % ve 27.3 GW', 'tr'), 'Oran %60 ve 27,3 GW');
  assert.equal(S.yazim('100 % renewable by 2030', 'en'), '100% renewable by 2030');
});
test('L02-M mutasyonlar: deste dili okunmazsa EN grafik TR biçime döner; not kuralı kaldırılırsa S09 notu geçer', () => {
  assert.throws(() => { const sv = svgYap(degis(GRS, [["var EN = c.lang ? c.lang === 'en' : typeof deck !== 'undefined' && !!deck && deck.lang === 'en'", 'var EN = false']]), { lang: 'en' }); assert.ok(yazilar(sv(S06_GRAFIK, 960, 400)).includes('61,500')); });
  const T2 = Function('arr', degis(cut(ink, '  var META_RE = ', '  /* A + C + E'), [["      if (s.notes && yerelSayi(s.notes, d.lang === 'en').length) add('LOCALE_NUMBER', null, n, null);\n", '']]) + '\nreturn { teknikIcerik: teknikIcerik };')(arr);
  const o = []; T2.teknikIcerik({ lang: 'tr', slides: [{ id: 'a', lay: 'list', notes: '1,544 m³', els: [] }] }, [{ id: 'a', lay: 'list', notes: '1,544 m³', els: [] }], null, {}, (c) => o.push(c));
  assert.throws(() => assert.ok(o.includes('LOCALE_NUMBER')));
});

/* ========================================================================== L03/L21/L25/L26. ölçü kimliği */
const MKB = cut(ink, '  /* ---------- #79 ÖLÇÜ KİMLİĞİ', '  /* #79 kimlik son */');
const mkYap = (mk, vt) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(HZ + (mk == null ? MKB : mk), vt) + ';return {bvKur:bvKur,kbBulgu:kbBulgu,mkBulgu:typeof mkBulgu==="function"?mkBulgu:null};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const MK = mkYap();
const KX = JSON.parse(read('tests/fixtures/sunum-79-kimlik.json'));
const mkDeste = (not, deste, K = MK) => { const d = kopya(deste); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(not)); return d; };
const kbK = (d, K = MK) => { const b = []; K.kbBulgu(d, b); return b.map((z) => z.code + '@' + z.slide); };
const mkB = (d, K = MK) => { const b = []; const p = K.mkBulgu(d, b); return { p, b, k: b.map((z) => z.code + '@' + z.slide) }; };
const tekAsetat = (lang, satirlar, not, title) => ({ lang, title: title || '', slides: [{ id: 's1', lay: 'list', notes: not || '', els: [{ id: 'h', type: 'h', text: 'Başlık' }, { id: 'u', type: 'ul', text: satirlar.join('\n') }] }] });
/* yeni konu: tramvay hattı yolcu + maliyet (iki seri, karışık birim) */
const TRAM = '| Year | Riders (k) | Cost (€ m) |\n|---|---|---|\n| 2022 | 120 | 3.1 |\n| 2023 | 300 | 4.4 |\n| 2024 | 560 | 6.0 |';

test('L03a S10 (gerçek): "4,920 t CO₂ avoided as fleet grows to 55 buses" — 4,920 CO₂ serisinin, 55 otobüsün; SERIES_VALUE_CHANGED (P0) ve SERIES_PERIOD_MISSING yok', () => {
  const d = mkDeste(KX.S10.not, KX.S10.deste), k = kbK(d);
  assert.ok(/4,920 t CO₂ avoided as fleet grows to 55 buses/.test(JSON.stringify(d.slides)), 'gerçek satır fixture\'da');
  assert.ok(!k.some((x) => /^SERIES_(VALUE_CHANGED|PERIOD_MISSING)@/.test(x)), k.join(' '));
});
test('L03b karşı örnek (yeni konu): kendi serisinin zincirinde yanlış değer hâlâ SERIES_VALUE_CHANGED; başka serinin değeri olmayan sayı ayıklanmaz', () => {
  assert.ok(kbK(mkDeste(TRAM, tekAsetat('en', ['Riders rose from 120 to 340 to 560.']))).some((x) => /^SERIES_VALUE_CHANGED@1$/.test(x)), '340 yanlış');
  assert.ok(!kbK(mkDeste(TRAM, tekAsetat('en', ['Riders rose from 120 to 300 to 560.']))).some((x) => /^SERIES_VALUE_CHANGED/.test(x)), 'doğru zincir');
  assert.ok(!kbK(mkDeste(TRAM, tekAsetat('en', ['Cost reached €4.4 m as riders grew to 300.']))).some((x) => /^SERIES_VALUE_CHANGED/.test(x)), 'iki serinin birer değeri');
  assert.equal(ICERIK.SERIES_VALUE_CHANGED[0], 'error', 'P0 kalır');
});
test('L21 S10: "Annual CO2 (t)" tablo başlığı yıllık seri isteği değil; düz cümlede "annual series" istek kalır (TR de)', () => {
  assert.equal(MK.bvKur(KX.S10.not).yillik, undefined, 'tablo başlığı');
  assert.equal(MK.bvKur('Buses: 20 / 55 / 120\nAnnual CO2: 1850 / 4920 / 10600\n2025, 2027, 2030').yillik, undefined, 'seri satırı adı');
  assert.ok(MK.bvKur(KX.S10.not + '\nShow the annual series 2025–2030.').yillik, 'açık istek');
  assert.ok(MK.bvKur('2015-2025 yıllık karşılaştırma serisini grafikle göster').yillik, '#69 fixture B cümlesi');
});
test('L25 S10 (gerçek): "Annual CO2" verisi "avoided" ve notta "cumulative savings" diye yazılmış → METRIC_IDENTITY_ASSUMED (warning, P0 değil)', () => {
  const r = mkB(mkDeste(KX.S10.not, KX.S10.deste));
  assert.ok(r.b.some((z) => /önlenen/.test(z.why) && /avoided/.test(z.why)), JSON.stringify(r.b));
  assert.ok(r.b.some((z) => /^not: .*yıllık → kümülatif/.test(z.why)), 'not cümlesi');
  assert.ok(r.b.every((z) => z.severity === 'warning') && r.p === 0, 'yalnız uyarı');
  assert.ok(!/cumulative|1,850 tonnes/.test(JSON.stringify(MK.bvKur(KX.S10.not).mkimlik)), 'notun metni saklanmaz');
});
test('L25 karşı örnek (yeni konu): veri "avoided/cumulative" diyorsa aynı satır uyarı vermez; değersiz cümle bağlanmaz', () => {
  const not = '| Year | Trucks | Cumulative avoided CO2 (t) |\n|---|---|---|\n| 2025 | 10 | 900 |\n| 2026 | 25 | 2,400 |';
  assert.deepEqual(mkB(mkDeste(not, tekAsetat('en', ['2,400 t CO₂ avoided in total by 2026.'], 'Cumulative savings reach 2,400 t.'))).k, []);
  assert.deepEqual(mkB(mkDeste(TRAM, tekAsetat('en', ['Ridership growth avoids car trips.'], 'Cumulative savings grow every year.'))).k, [], 'kullanıcı değeri yok');
});
test('L26 S03 (gerçek): adsız "2024 gerçekleşen 18,4 milyon TL" → destede "gerçekleşen yatırım" METRIC_IDENTITY_ASSUMED', () => {
  const r = mkB(mkDeste(KX.S03.not, KX.S03.deste));
  assert.ok(r.b.some((z) => /18,4 milyon TL/.test(z.why) && /ad: yatirim/.test(z.why)), JSON.stringify(r.b));
});
test('L26 karşı örnek (yeni konu): verideki ad ya da deste adı aynı ad → uyarı yok; başka ad uydurulursa uyarı', () => {
  const not = '2023 gelir 5,2 milyon TL, 2024 gelir 6,1 milyon TL.';
  assert.deepEqual(mkB(mkDeste(not, tekAsetat('tr', ['2024 geliri 6,1 milyon TL'] ))).k, []);
  assert.deepEqual(mkB(mkDeste(not, tekAsetat('tr', ['2024 kârı 6,1 milyon TL']))).k, ['METRIC_IDENTITY_ASSUMED@1']);
  assert.deepEqual(mkB(mkDeste(KX.S03.not, tekAsetat('tr', ['18,4 milyon TL — 2024 gerçekleşen yatırım'], '', 'Depo otomasyonu yatırım planı'))).k, [], 'deste adı');
});
test('L03/L21/L25-M mutasyonlar: başka seri ayıklaması, istek süzgeci ya da kimlik kuralları geri alınınca test düşer', () => {
  const vt1 = degis(VT, [["      tk = tk.filter(function (o) { return hangi(o) || !SER.some(", "      tk = tk.filter(function (o) { return true || !SER.some("]]);
  assert.ok(kbK(mkDeste(KX.S10.not, KX.S10.deste, mkYap(null, vt1)), mkYap(null, vt1)).some((x) => /^SERIES_VALUE_CHANGED@/.test(x)), 'L-03 geri: sahte P0 döner');
  const vt2 = degis(VT, [["annual|yearly|year[- ]by[- ]year/i.test(tIs)", "annual|yearly|year[- ]by[- ]year/i.test(t)"]]);
  assert.ok(mkYap(null, vt2).bvKur(KX.S10.not).yillik, 'L-21 geri: başlık istek sayılır');
  const mk1 = degis(MKB, [["      if (a.nit.kumulatif && notNit.yillik && !notNit.kumulatif) o.push('yıllık → kümülatif');\n", ''], ["      if (yon && !notNit[yon])", '      if (false)']]);
  assert.ok(!mkB(mkDeste(KX.S10.not, KX.S10.deste, mkYap(mk1)), mkYap(mk1)).k.length, 'L-25 geri: S10 sessiz');
  const mk2 = degis(MKB, [["if (ad.length && !ad.some(", "if (false && !ad.some("]]);
  assert.ok(!mkB(mkDeste(KX.S03.not, KX.S03.deste, mkYap(mk2)), mkYap(mk2)).k.length, 'L-26 geri: S03 sessiz');
});

/* ========================================================================== L04/L08/L14/L27/L28. köken ve etiket
   #78 S01/S08: tablo hücresinde "(source7)" / "(source 1)" (sunucu hücreleri cleanCite'tan geçirmiyordu, istemci "(source N)"yi atıf sayıyordu);
   S06 "Data is illustrative." → sentetik:false, etiket yok; S09 varsayım tablosu (düz değer, seri değil) etiketsiz, kaynakça notu "bütün sayısal
   veriler kurgusal"; S04 uydurma "(company data)"; S01 künyede dosya adı başlık. Metinler benchmark'tan birebir. */
const PVY = (gv, yk) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + (yk || gv || ((x) => x))(govde()) + ';return {bvKur:bvKur,gvBulgu:gvBulgu,gvYerlestir:gvYerlestir,ykAtif:ykAtif};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const PV = PVY();
const S06_NOT = 'Table (EN format):\n| Quarter | MRR ($) | Churned MRR ($) | Expansion ($) |\n|---|---|---|---|\n| Q1 2024 | 1,240,000 | 37,200 | 61,500 |\n| Q2 2024 | 1,318,500 | 41,000 | 70,250 |\n| Q3 2024 | 1,402,750 | 39,800 | 88,100 |\n| Q4 2024 | 1,511,300 | 45,300 | 96,400 |\nData is illustrative. Show NRR formula and a chart.';
const S09_NOT = 'Senaryo maliyetleri varsayımsaldır: A 120 milyon TL, B 185 milyon TL, C 240 milyon TL. Bunlara kaynak numarası verme. Zaman çizelgesi düzeni kullan.';
const S09_KAPAK = { lay: 'cover', els: [{ id: 'c', type: 'h', text: "Türkiye'de Tarımsal Kuraklık Riski" }, { id: 'k', type: 't', text: 'Varsayımsal değerler içerir · kullanıldığı yerde işaretli' }] };
const S09_TABLO = () => ({ lay: 'table', els: [{ id: 'h', type: 'h', text: 'Senaryo Maliyetleri Karşılaştırması' }, { id: 't', type: 'table', table: { headers: ['Senaryo', 'Maliyet (TL)'], rows: [['A', '120 milyon TL'], ['B', '185 milyon TL'], ['C', '240 milyon TL']] } }] });
const S06_TABLO = () => ({ lay: 'table', els: [{ id: 'h', type: 'h', text: 'Quarterly Financial Metrics Table' }, { id: 't', type: 'table', table: { headers: ['Quarter', 'MRR ($)', 'Churned MRR ($)', 'Expansion ($)'], rows: [['Q1 2024', '1,240,000', '37,200', '61,500'], ['Q2 2024', '1,318,500', '41,000', '70,250'], ['Q3 2024', '1,402,750', '39,800', '88,100'], ['Q4 2024', '1,511,300', '45,300', '96,400']] } }] });
const gvK = (d, K = PV) => { const b = []; K.gvBulgu(d, b); return b.map((z) => z.code + '@' + z.slide); };
const refs = (n) => ({ lay: 'refs', els: [{ id: 'r', type: 't', text: Array.from({ length: n }, (_, i) => '[' + (i + 1) + '] kaynak' + (i + 1) + '.org. (2024). Başlık.').join('\n') }] });
const ykK = (d, K = PV) => { const b = []; K.ykAtif(d, b); return b.map((z) => z.code + '@' + z.slide + (z.why ? ' ' + z.why : '')); };
const S01_7 = () => ({ lay: 'table', els: [{ id: 'h', type: 'h', text: 'Sınırlılıklar ve Tartışma: Veri ve Metodolojik Kısıtlar' }, { id: 't', type: 'table', table: { headers: ['Kriter', 'Tatlı Su', 'Deniz'], rows: [['Örnekleme kapsamı', 'Sınırlı tür (2)', 'Geniş (475)'], ['Mikroplastik yoğunluğu', 'Düşük rapor', 'Yüksek rapor (source7)'], ['Metod çeşitliliği', 'Mikroskopi, morfometri', 'FTIR, kimyasal analiz']] } }, { id: 'k', type: 't', text: 'Kaynak: [1, 2, 6]' }] });
const S08_3 = () => ({ lay: 'table', els: [{ id: 'h', type: 'h', text: 'Concrete examples for each PDCA stage' }, { id: 't', type: 'table', table: { headers: ['Stage', 'Example'], rows: [['Plan', 'Define hypothesis and experimental variables (source 1)'], ['Do', 'Carry out the experiment according to the plan (source 1)'], ['Check', 'Analyze collected data to see if the hypothesis holds (source 1)'], ['Act', 'Adjust the hypothesis and plan for the next iteration (source 2)']] } }, { id: 'k', type: 't', text: 'Source: [1, 2]' }] });
const SRV = loadFromSource('supabase/functions/sunum-research/index.ts', ['cleanCite', 'UR_KOKEN', 'urKoken']);
const srv = read('supabase/functions/sunum-research/index.ts');

test('L04a S01/S08 (gerçek): tablo hücresindeki "(source7)" / "(source 1)" numara kaynakçada olsa da CITATION_PLACEHOLDER (uyarı); P0 değil', () => {
  const d1 = { lang: 'tr', slides: [{ lay: 'cover', els: [] }, S01_7(), refs(7)] }, d8 = { lang: 'en', slides: [S08_3(), refs(3)] };
  const b1 = []; assert.equal(PV.ykAtif(d1, b1), 0);
  assert.deepEqual(b1.map((z) => z.code + '@' + z.slide + ':' + z.el + ':' + z.severity), ['CITATION_PLACEHOLDER@2:t:warning']);
  assert.match(b1[0].why, /\(source7\)/);
  assert.deepEqual(ykK(d8).map((x) => x.split(' ')[0]), ['CITATION_PLACEHOLDER@1']);
  /* kaynakçasız destede de */
  assert.deepEqual(ykK({ lang: 'en', slides: [S08_3()] }).map((x) => x.split(' ')[0]), ['CITATION_PLACEHOLDER@1']);
});

test('L04b karşı örnek: "[1]" atfı, ayraçsız "Kaynak 3" / "Source: [1, 2]" ve "(ISO 14001)" yer tutucu değil; kaynakçada olmayan "(source 9)" P0 de verir', () => {
  const d = { lang: 'tr', slides: [{ lay: 'list', els: [{ id: 'u', type: 'ul', text: 'Ölçüm ISO standardına göre yapıldı (ISO 14001) [1]\nAyrıntı Kaynak 3 içinde verilir\nYöntem 2019 sonrası değişti (2019)' }, { id: 'k', type: 't', text: 'Source: [1, 2]' }] }, refs(3)] };
  assert.deepEqual(ykK(d), []);
  const d2 = { lang: 'en', slides: [{ lay: 'list', els: [{ id: 'u', type: 'ul', text: 'Tram ridership tripled (source 9)' }] }, refs(3)] };
  assert.deepEqual(ykK(d2).map((x) => x.split(' ')[0]).sort(), ['CITATION_PLACEHOLDER@1', 'CITATION_REF_MISSING@1']);
});

test('L04c sunucu: cleanCite "(source7)", "(Source 1)", "(Kaynak 2 ve 4)" siler; tablo başlığı ve hücreleri shape\'te cleanCite\'tan geçer', () => {
  assert.equal(SRV.cleanCite('Yüksek rapor (source7)'), 'Yüksek rapor');
  assert.equal(SRV.cleanCite('Define hypothesis and experimental variables (source 1)'), 'Define hypothesis and experimental variables');
  assert.equal(SRV.cleanCite('Kayıp oranı yüksek (Kaynak 2 ve 4)'), 'Kayıp oranı yüksek');
  assert.equal(SRV.cleanCite('ISO 14001 (2015)'), 'ISO 14001 (2015)');
  assert.match(srv, /headers: \(s\.table\.headers \|\| \[\]\)\.map\(\(h: any\) => cleanCite\(String\(h\)\)\)/);
  assert.match(srv, /\(c === null \|\| c === undefined \? "" : (?:yt\()?cleanCite\(String\(c\)\)\)?\)/);      /* #85: hücre ayrıca yer tutucu temizliğinden (yt) geçer */
});

test('L08a S06 (gerçek not): "Data is illustrative." sentetik; kapak + tablo asetatı SYNTHETIC_LABEL_MISSING, basımda etiketlenir', () => {
  const B = PV.bvKur(S06_NOT); assert.equal(B.sentetik, true); assert.equal(B.sentKapsam, undefined);
  const d = { lang: 'en', butunluk: B, slides: [{ lay: 'cover', els: [{ id: 'c', type: 'h', text: 'Quarterly Churn and Net Revenue Retention Report' }] }, S06_TABLO()] };
  assert.deepEqual(gvK(d).filter((x) => /^SYNTHETIC_LABEL/.test(x)), ['SYNTHETIC_LABEL_MISSING@1', 'SYNTHETIC_LABEL_MISSING@2']);
  const m = kopya(d.slides), r = PV.gvYerlestir(m, B, true);
  assert.deepEqual(r.etiket, [0, 1]);
  assert.deepEqual(gvK(Object.assign({}, d, { slides: m })).filter((x) => /^SYNTHETIC_LABEL/.test(x)), []);
});

test('L08b karşı örnek: "illustrative example" isteği veriyi kurgusal yapmaz; "Veriler temsilidir." / "The numbers are illustrative." yapar', () => {
  ['Use an illustrative example.', 'Give an illustrative example of the data model.', 'Örnek bir vaka anlat.', 'Show real data from the sources.'].forEach((t) => assert.equal(PV.bvKur(t).sentetik, false, t));
  ['Veriler temsilidir.', 'The numbers are illustrative.', 'Values are for illustration only.', 'Show illustrative data only.'].forEach((t) => assert.equal(PV.bvKur(t).sentetik, true, t));
});

test('L08c S09 (gerçek): düz değer olarak verilen varsayım (A/B/C maliyet) tablosu veri asetatı → kısmi etiket; etiketli olunca bulgu kalkar', () => {
  const B = PV.bvKur(S09_NOT); assert.equal(B.sentKapsam, 'kismi'); assert.deepEqual(B.deger, [120, 185, 240]);
  const d = { lang: 'tr', butunluk: B, slides: [S09_KAPAK, S09_TABLO()] };
  assert.deepEqual(gvK(d), ['SYNTHETIC_LABEL_MISSING@2']);
  const m = kopya(d.slides), r = PV.gvYerlestir(m, B, false);
  assert.deepEqual(r.etiket, [1]);
  assert.ok(m[1].els.some((e) => e.gv === 'sentetik' && e.text === 'Varsayımsal değer · kullanıcı varsayımı'));
  assert.deepEqual(gvK(Object.assign({}, d, { slides: m })), []);
});

test('L08d karşı örnek (yeni konu): tek kullanıcı değeri, yalnız yıl ya da kaynaktan gelen sayılar varsayım tablosu sayılmaz', () => {
  const B = PV.bvKur('Tram depot costs are hypothetical: depot 42 million EUR, rolling stock 96 million EUR.');
  assert.equal(B.sentKapsam, 'kismi');
  const tb = (rows) => ({ lang: 'en', butunluk: B, slides: [{ lay: 'cover', els: [{ id: 'k', type: 't', text: 'Contains hypothetical values · labelled where used' }] }, { lay: 'table', els: [{ id: 'h', type: 'h', text: 'Tram' }, { id: 't', type: 'table', table: { headers: ['Item', 'Value'], rows } }] }] });
  assert.deepEqual(gvK(tb([['Depot', '42 million EUR'], ['Opened', '2019']])), []);
  assert.deepEqual(gvK(tb([['Riders 2023', '120,000'], ['Stops', '24']])), []);
  assert.deepEqual(gvK(tb([['Depot', '42 million EUR'], ['Rolling stock', '96 million EUR']])), ['SYNTHETIC_LABEL_MISSING@2']);
});

test('L28 kısmi kurgusal destede kaynakça notu "bütün sayısal veriler kurgusal" demez; iki basım yolu da aynı metni kullanır', () => {
  const K = Function(cut(ink, '  var BV_REFS_KISMI = {', '\n  };\n') + '\n  };\nreturn BV_REFS_KISMI;')();
  assert.doesNotMatch(K.tr, /kurgusal|bütün|tüm/); assert.doesNotMatch(K.en, /fictional|all |every/i);
  assert.match(K.tr, /işaretli/); assert.match(K.en, /marked/);
  assert.match(ink, /notes: bv\.sentetik && bv\.sentKapsam === 'kismi' \? BV_REFS_KISMI\[/);
  assert.equal((ink.match(/plotMeta\.butunluk\.sentKapsam === 'kismi' \? BV_REFS_KISMI\.(?:en|tr)/g) || []).length, 2);
});

test('L14 sunucu: "(company data)" talimatta yoksa uydurma köken etiketi (atılır); kullanıcı "company data" verdiyse ya da açıklama ayracıysa kalır', () => {
  const S04 = 'Hybrid work policy proposal for a 400-person insurance company', N04 = 'Audience: executive board. Include risks, a decision matrix and next steps. Do not use any competitor names.';
  assert.equal(SRV.urKoken('company data', S04, N04), true);
  assert.equal(SRV.urKoken('Şirket verisi', 'Depo otomasyonu', ''), true);
  assert.equal(SRV.urKoken('internal records', 'Tram depot', ''), true);
  assert.equal(SRV.urKoken('company data', 'Churn review', 'Use our company data: churn 4%.'), false);
  ['TÜFE', 'e.g. pilots', 'Q1 2024', 'data center', 'company', 'NPR'].forEach((a) => assert.equal(SRV.urKoken(a, S04, N04), false, a));
  assert.match(srv, /urKoken\(a, topic, niyet\.talimat \|\| ""\) \|\|/);
});

test('L27 künye başlığı dosya adı/numara: S01 "projelerimiz_20260427142016.pdf", "970696.pdf", "3741759" → SOURCE_TITLE_MISSING (info); gerçek başlıklar geçer', () => {
  const kd = Function(cut(ink, '  var kkDosyaAdi = ', '  var kkBulgu = ') + 'return kkDosyaAdi;')();
  ['projelerimiz_20260427142016.pdf', '970696.pdf', '3741759', 'report_2024.docx'].forEach((t) => assert.equal(kd(t), true, t));
  ['Microplastics in fishes and their living environments surrounding a ....', 'Panthera Lojistik', 'ISO 14001', 'COVID-19 in Turkey', 'PDCA Cycle Explained: 4 Steps', '', null].forEach((t) => assert.equal(kd(t), false, String(t)));
  assert.equal(ICERIK.SOURCE_TITLE_MISSING[0], 'info');
  /* #90: kaynak kaydının alanı "baslik"tır ("title" hiç yoktu: kural ölüydü); başlık iki alandan okunur */
  assert.match(cut(ink, '  var kkBulgu = function', '  var kkNumara = '), /if \(kkDosyaAdi\(reg\[x\]\.baslik \|\| reg\[x\]\.title\)\) it\('SOURCE_TITLE_MISSING'/);
  assert.match(cut(ink, '  var kaynakKur = function', '  var kyKayit = function'), /k = \{ sid: sid, n: [^\n]*baslik: z\.baslik/, 'kaynakKur başlığı baslik alanına yazar');
});

test('L04/L08-M mutasyonlar: düz atıf kuralı, "illustrative" kalıbı ya da düz değer eşlemesi geri alınınca test düşer', () => {
  const k1 = PVY(null, (g) => degis(g, [['tx.match(YA_YER) || tx.match(YA_DUZ)', 'tx.match(YA_YER)']]));
  assert.deepEqual(ykK({ lang: 'tr', slides: [S01_7(), refs(7)] }, k1), []);
  const k2 = PVY((g) => degis(g, [['BV_SENT.test(t) || BV_ORNEK.test(t)', 'BV_SENT.test(t)']]));
  assert.equal(k2.bvKur(S06_NOT).sentetik, false);
  const k3 = PVY((g) => degis(g, [["return arr(e.table.rows).some(function (r) { return !!bvVeri(arr(r).join(' '), B); }) || gvDegerSay(", "return arr(e.table.rows).some(function (r) { return !!bvVeri(arr(r).join(' '), B); }) && gvDegerSay("]]));
  assert.deepEqual(gvK({ lang: 'tr', butunluk: k3.bvKur(S09_NOT), slides: [S09_KAPAK, S09_TABLO()] }, k3), []);
});

/* ========================================================================== L10. güvenlik değeri */
const GUB = cut(ink, '  /* ---------- #79 GÜVENLİK DEĞERİ', '  /* #79 güvenlik son */');
const guYap = (gu) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(HZ + MKB + (gu == null ? GUB : gu)) + ';return {bvKur:bvKur,guBulgu:typeof guBulgu==="function"?guBulgu:null};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const GU = guYap();
const GX = JSON.parse(read('tests/fixtures/sunum-79-guvenlik.json'));
const guK = (d, K = GU) => { const b = []; const p = K.guBulgu(d, b); return { p, b, k: b.map((z) => z.code + '@' + z.slide) }; };
/* #80 L-10: değer yalnız yetkili güvenlik kaynağında doğrulanır; bu kümenin kaynağı yetkili (osha.gov). Yetkisiz kaynak ve eylem kuralları tests/sunum-80-guvenlik.js */
const guDeste = (lang, rows, parca, not, tablo) => ({ lang, title: '', butunluk: GU.bvKur(not || ''), kaynaklar: [{ sid: 's1', n: 1, tur: 'web', url: 'https://www.osha.gov/eyewash', parca: (parca || []).map((m, i) => ({ pid: 'p' + i, metin: m })) }],
  slides: [{ id: 'k', lay: 'cover', notes: '', els: [] }, { id: 'a', lay: tablo ? 'table' : 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Başlık' }, tablo ? { id: 'u', type: 'table', table: tablo } : { id: 'u', type: 'ul', text: rows.join('\n') }] }] });

test('L10a S07 (gerçek): tabloda "Göz yıkama istasyonu · Kimyasal temasında 15 saniye akıtma" → SAFETY_VALUE_CONFLICT (error, P0) + kaynakta yok uyarısı; öbür satırlar sessiz', () => {
  const r = guK(kopya(GX.deste));
  assert.ok(/15 saniye akıtma/.test(JSON.stringify(GX.deste.slides[3])), 'gerçek satır fixture\'da');
  assert.ok(r.k.includes('SAFETY_VALUE_CONFLICT@4'), r.k.join(' '));
  assert.ok(r.k.includes('SAFETY_VALUE_UNVERIFIED@4'), 'kaynak parçalarında 15 saniye yok');
  assert.equal(r.p, 1, 'tek P0'); assert.equal(ICERIK.SAFETY_VALUE_CONFLICT[0], 'error'); assert.equal(ICERIK.SAFETY_VALUE_UNVERIFIED[0], 'warning');
  assert.ok(/ANSI Z358\.1/.test(r.b.find((z) => z.code === 'SAFETY_VALUE_CONFLICT').why));
  assert.ok(/SAFETY_VALUE_UNVERIFIED: 1/.test(cut(ink, '  var YK_P1 = {', '};')), 'kaynaksız güvenlik değeri P1 (needs_review), P2 değil');
});
test('L10b karşı örnek (yeni konu, EN): kaynaktaki "at least 15 minutes" sessiz; "within 10 seconds" erişim süresi taban sayılmaz; "rinse skin for 5 minutes" P0; güvenlik dışı süre sessiz', () => {
  const P = ['Flush the eyes with water for at least 15 minutes and seek medical help.', 'Eyewash units must be reachable within 10 seconds of the hazard.'];
  assert.deepEqual(guK(guDeste('en', ['Eyewash: flush eyes for at least 15 minutes'], P)).k, []);
  assert.deepEqual(guK(guDeste('en', ['Eyewash stations must be reachable within 10 seconds'], P)).k, []);
  assert.deepEqual(guK(guDeste('en', ['Eyewash stations must be reachable within 20 seconds'], P)).k, ['SAFETY_VALUE_UNVERIFIED@2'], 'erişim süresi kaynakta yok: yalnız uyarı');
  assert.ok(guK(guDeste('en', ['After chemical contact, rinse skin for 5 minutes'], P)).k.includes('SAFETY_VALUE_CONFLICT@2'));
  assert.deepEqual(guK(guDeste('en', ['Team meetings last 15 minutes', 'Each demo takes 30 seconds'], P)).k, []);
});
test('L10c karşı örnek (TR): olumsuz cümle taban sayılmaz; not cümlesi de denetlenir; kullanıcının verdiği değer kaynaksız sayılmaz; aralığın üstü tabanı geçerse sessiz', () => {
  const P = ['Göze kimyasal sıçrarsa göz duşunda en az 15 dakika yıkayın.'];
  assert.deepEqual(guK(guDeste('tr', ['Göz yıkama: 15 saniye yetmez, en az 15 dakika yıkayın'], P)).k, ['SAFETY_VALUE_UNVERIFIED@2'], 'olumsuz cümle P0 vermez; kaynakta olmayan 15 saniye yine incelemeye düşer');
  const d = guDeste('tr', ['Laboratuvar kuralları'], P); d.slides[1].notes = 'Kimyasal temasta gözü 2 dakika yıkayın.';
  const r = guK(d); assert.ok(r.k.includes('SAFETY_VALUE_CONFLICT@2'), r.k.join(' ')); assert.ok(/^not: /.test(r.b[0].why));
  assert.deepEqual(guK(guDeste('tr', ['Göz duşu: kimyasal temasta 15–20 dakika yıkama'], ['Gözü 15-20 dakika bol suyla yıkayın.'])).k, [], 'aralık kaynakta, üst uç tabanın üstünde');
  const ku = guK(guDeste('tr', ['İlk yardım çantası her 45 dakikada kontrol edilir'], [], 'İlk yardım çantası her 45 dakikada bir kontrol edilecek.'));
  assert.deepEqual(ku.k, ['SAFETY_VALUE_UNVERIFIED@2'], '#80 §3: kullanıcının verdiği sayı güvenlik kanıtı değil (önce sessizdi)'); assert.match(ku.b[0].why, /kullanıcı değeri/);
  assert.deepEqual(guK(guDeste('tr', ['İlk yardım çantası her 45 dakikada kontrol edilir'], [])).k, ['SAFETY_VALUE_UNVERIFIED@2']);
});
test('L10d tablo başlığı bağlamı: bağlam yalnız başlıkta olsa da satır denetlenir', () => {
  const t = { headers: ['Göz duşu adımı', 'Süre'], rows: [['Gözü açık tut ve yıka', '3 dakika']] };
  assert.ok(guK(guDeste('tr', [], [], '', t)).k.includes('SAFETY_VALUE_CONFLICT@2'));
});
test('L10-M mutasyonlar: erişim/olumsuz istisnası ya da kaynak eşlemesi geri alınınca test düşer', () => {
  const P = ['Flush the eyes with water for at least 15 minutes.', 'Eyewash units must be reachable within 10 seconds.'];
  const m1 = guYap(degis(GUB, [['!T.re.test(r.t) || GU_ERISIM.test(r.g) || ', '!T.re.test(r.t) || ']]));
  assert.ok(guK(guDeste('en', ['Eyewash stations must be reachable within 10 seconds'], P), m1).k.includes('SAFETY_VALUE_CONFLICT@2'));
  const m2 = guYap(degis(GUB, [['GU_ERISIM.test(r.g) || GU_OLUMSUZ.test(r.g)) return;', 'GU_ERISIM.test(r.g)) return;']]));
  assert.ok(guK(guDeste('tr', ['Göz yıkama: 15 saniye yetmez'], P), m2).k.includes('SAFETY_VALUE_CONFLICT@2'));
  const m3 = guYap(degis(GUB, [['return !KO.some(', 'return !KO.every(']]));
  assert.ok(guK(guDeste('en', ['Eyewash: flush eyes for at least 15 minutes'], P), m3).k.includes('SAFETY_VALUE_UNVERIFIED@2'));
  const m4 = guYap(degis(GUB, [["bvM(r.e && r.e.type === 'table' ? r.c : r.t)", 'bvM(r.t)']]));
  assert.ok(!guK(guDeste('tr', [], [], '', { headers: ['Göz duşu adımı', 'Süre'], rows: [['Gözü açık tut ve yıka', '3 dakika']] }), m4).k.includes('SAFETY_VALUE_CONFLICT@2'), '#80: satırın kendisi güvenlik talimatı (SAFETY_INSTRUCTION_UNVERIFIED kalabilir); başlık bağlamı olmadan P0 yok');
});

/* ---------- L-11 not–asetat uyumu ---------- */
const NSB = cut(ink, '  /* ---------- #79 L-11 NOT–ASETAT UYUMU', '  /* #79 not son */');
const nsYap = (ns) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(HZ + MKB + GUB + (ns == null ? NSB : ns)) + ';return {nsBulgu:typeof nsBulgu==="function"?nsBulgu:null};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const NS = nsYap();
const NX = JSON.parse(read('tests/fixtures/sunum-79-not.json'));
const nsK = (d, K = NS) => { const b = []; K.nsBulgu(d, b); return b.map((z) => z.code + '@' + z.slide); };
/* yeni konu (EN, kahve demleme): doğru notlar köprü cümlesiyle komşuyu anar */
const nsEn = () => ({ lang: 'en', title: 'Brewing', slides: [
  { id: 'c', lay: 'cover', notes: 'Welcome.', els: [{ id: 'h0', type: 'h', text: 'Brewing coffee' }] },
  { id: 'a', lay: 'list', notes: 'Grind size controls extraction speed: finer grounds expose more surface, coarser grounds slow the water down. Burr grinders keep particles uniform. Next, we look at water temperature.', els: [{ id: 'h1', type: 'h', text: 'Grind size' }, { id: 'u1', type: 'ul', text: 'Finer grounds extract faster\nCoarse grounds suit immersion\nBurr grinders give uniform particles' }] },
  { id: 'b', lay: 'list', notes: 'Water temperature shapes flavour: too cool water under-extracts and tastes sour, too hot water pulls bitterness. A kettle thermometer helps beginners. Let’s move on to brewing ratios.', els: [{ id: 'h2', type: 'h', text: 'Water temperature' }, { id: 'u2', type: 'ul', text: 'Cool water tastes sour\nBoiling water pulls bitterness\nUse a kettle thermometer' }] },
  { id: 'e', lay: 'list', notes: 'Brewing ratio balances strength: more coffee per gram of water makes a stronger cup. Weigh both with a kitchen scale for repeatable results.', els: [{ id: 'h3', type: 'h', text: 'Brewing ratio' }, { id: 'u3', type: 'ul', text: 'More coffee makes a stronger cup\nWeigh coffee and water\nKitchen scale for repeatability' }] },
  { id: 'z', lay: 'end', notes: 'Thanks.', els: [{ id: 'h9', type: 'h', text: 'Thank you' }] }] });

test('L11a S07 (gerçek): 4. asetatın notu 5.yi, 5.ninki 6.yı anlatıyor → NOTES_SLIDE_MISMATCH@4,@5 (uyarı, P1); 6. ve öbürleri sessiz; kendi notlarıyla düzeltilmiş deste sessiz', () => {
  const k = nsK(kopya(NX.deste));
  assert.deepEqual(k, ['NOTES_SLIDE_MISMATCH@4', 'NOTES_SLIDE_MISMATCH@5'], k.join(' '));
  assert.equal(ICERIK.NOTES_SLIDE_MISMATCH[0], 'warning');
  assert.ok(/NOTES_SLIDE_MISMATCH: 1/.test(cut(ink, '  var YK_P1 = {', '};')), 'yanlış not P1 (needs_review)');
  const b = []; NS.nsBulgu(kopya(NX.deste), b); assert.equal(b[0].why, 'not 5. asetatı anlatıyor');
  /* düzeltilmiş: her asetata kendi içeriğini anlatan not (öğeler aynı) */
  const d = kopya(NX.deste);
  d.slides[3].notes = 'Göz yıkama istasyonu, koruyucu gözlük ve laboratuvar önlüğü her deneyden önce yerinde olmalı. Tablo hangi ekipmanın ne zaman kullanıldığını gösteriyor.';
  d.slides[4].notes = 'Kimyasal bilgi formu incelenerek riskler anlaşılır; etiketleme GHS ve NFPA sınıflandırmasıyla yapılır ve depolamada uyumlu kimyasallar ayrı tutulur.';
  assert.deepEqual(nsK(d), []);
});
test('L11b karşı örnek (yeni konu, EN): doğru notlar köprü cümlesiyle komşuyu ansa da sessiz; notlar bir kaydırılınca yakalanır; tek içerik asetatı ve boş not sessiz', () => {
  assert.deepEqual(nsK(nsEn()), []);
  const d = nsEn(); const N = d.slides.map((s) => s.notes); d.slides[1].notes = N[2]; d.slides[2].notes = N[3];
  assert.deepEqual(nsK(d), ['NOTES_SLIDE_MISMATCH@2', 'NOTES_SLIDE_MISMATCH@3']);
  const b = []; NS.nsBulgu(d, b); assert.equal(b[0].why, 'the note describes slide 3');
  const t = nsEn(); t.slides.splice(2, 2); assert.deepEqual(nsK(t), [], 'tek içerik asetatı');
  const e = nsEn(); e.slides.forEach((s) => { s.notes = ''; }); assert.deepEqual(nsK(e), []);
});
test('L11c not kimlikle taşınır: asetatlar yer değiştirince not kendi asetatıyla gider, bulgu çıkmaz; PPTX her asetata kendi notunu yazar (addNotes(s.notes))', () => {
  const d = nsEn(); const t = d.slides[1]; d.slides[1] = d.slides[3]; d.slides[3] = t;
  assert.deepEqual(nsK(d), []);
  const px = cut(ink, '  var exportPptx = ', '\n  };\n');
  assert.ok(/addNotes\(/.test(px), 'PPTX notları asetat başına');
});
test('L11-M mutasyon: köprü süzgeci, bitişiklik ve eşikler', () => {
  const kopru = nsEn(); kopru.slides[1].notes = 'Grind size matters. Next, we look at water temperature: cool water tastes sour, boiling water pulls bitterness, use a kettle thermometer.';
  assert.deepEqual(nsK(kopru), [], 'köprü cümlesi sayılmaz');
  assert.ok(nsK(kopru, nsYap(degis(NSB, [["return c.trim() && !NS_KOPRU.test(c);", 'return c.trim();']]))).length, 'm1: köprü süzgeci olmadan yanlış uyarı');
  assert.ok(nsK(kopya(NX.deste), nsYap(degis(NSB, [['b < oz * 3 || b - oz < 5', 'b < oz * 99 || b - oz < 99']]))).length === 0, 'm2: eşik çok yüksekse S07 kaçar');
  const uz = nsEn(); uz.slides[1].notes = uz.slides[3].notes;      /* iki asetat ötedeki not: bitişik değil */
  assert.deepEqual(nsK(uz), []);
  assert.ok(nsK(uz, nsYap(degis(NSB, [['I[j] - i === j - k', 'true'], ['[k - 1, k + 1]', 'I.map(function (_, x) { return x; }).filter(function (x) { return x !== k; })']]))).length, 'm3: bitişiklik kalkınca uzak asetat da sayılır');
});

test('L11-K sunucu: NS_DUR/NS_KOPRU istemciyle birebir; notKomsu S07 4./5. asetatı yakalar, düzeltilmiş ve EN deste sessiz; not uzatma yalnız gönderilen i\'ye ve komşu olmayan nota yazar; notlar eyleminde de süzülür', () => {
  const S = loadFromSource('supabase/functions/sunum-research/index.ts', ['NS_DUR', 'NS_KOPRU', 'nsKok', 'nsYazi', 'notKomsu']);
  assert.equal(S.NS_DUR.source, ink.match(/  var NS_DUR = \/(.+)\/;\n/)[1]);
  assert.equal(S.NS_KOPRU.source, ink.match(/  var NS_KOPRU = \/(.+)\/iu;\n/)[1]);
  const sv = (d) => d.slides.filter((s) => !/cover|refs|end/.test(s.lay)).map((s) => ({ title: (s.els.find((e) => e.type === 'h') || {}).text || '', notes: s.notes,
    bullets: s.els.filter((e) => e.type === 'ul' || e.type === 't').map((e) => e.text), table: (s.els.find((e) => e.type === 'table') || {}).table || null, stats: [] }));
  const A = sv(kopya(NX.deste));
  assert.deepEqual(A.map((_, i) => S.notKomsu(A, i)), [false, false, true, true, false]);
  const B = sv(nsEn()); assert.deepEqual(B.map((_, i) => S.notKomsu(B, i)), [false, false, false]);
  assert.equal(S.notKomsu(B, 0, B[1].notes), true, 'komşunun notu bu asetata yazılmaz');
  assert.match(srv, /const ri = Number\(r\?\.i\), s: any = payN\.some\(\(p: any\) => p\.i === ri\) \? slides\[ri\] : null;/);
  assert.match(srv, /if \(notKomsu\(slides, ri, nt\)\) continue;/);
  assert.match(srv, /filter\(\(x: any\) => wc\(x\.s\.notes\) < 45 \|\| kayik\.has\(x\.i\)\)/);
  assert.match(srv, /outN\.forEach\(\(x: any, k: number\) => \{ if \(notKomsu\(nsS, k, x\.notes\)\) x\.notes = "";/);
});

/* ---------- L38: Acadia not/soru önerisinde kaynaksız sayı ---------- */
const EDB = cut(ink, '  /* #79 L-38: Acadia not/soru', '  var REMOTE = {');
const edYap = (blok, kay) => new Function('arr', 'deck', 'titleOf', 'bodyOf', blok + '\nreturn { edSayiTok: edSayiTok, edSayiSuz: edSayiSuz, edKaynakYazi: edKaynakYazi };')(
  (x) => (Array.isArray(x) ? x : []), { kaynaklar: kay || [] },
  (s) => ((s.els || []).find((e) => e.type === 'h') || {}).text || '',
  (s) => (s.els || []).filter((e) => e.type === 't' || e.type === 'ul').map((e) => e.text).join('\n'));
const AX = JSON.parse(read('tests/fixtures/sunum-79-acadia.json'));
const axKay = AX.kaynakParca.map((k) => ({ sid: k.sid, parca: k.parca }));
test('L38a S10 kopyası: Acadia notunun üç cümlesi de asetatta/kaynakta olmayan sayı taşıyor (2023, 750,000, 0.12/kWh …) → hepsi atılır; soru (250,000, 30,000) süzgeçte de yakalanır ama soru yolunda #70 K5 önizlemesi (SAYI_YENI P0 + açık onay) karar verir', () => {
  const E = edYap(EDB, axKay), kay = E.edKaynakYazi(AX.asetat);
  const z = E.edSayiSuz(AX.oneriNot, kay);
  assert.equal(z.t, '', 'uydurma sayılı hiçbir cümle önizlemeye gelmez');
  assert.equal(z.at, 3);
  assert.equal(E.edSayiSuz(AX.oneriSoru.replace(/^Soru:\s*/, ''), kay).at, 1);
  const iyi = 'Diesel buses emit about 1.2 t CO₂ per bus per year, so the fleet choice is also a climate choice. Electric buses cost more up front but less to run.';
  assert.deepEqual(E.edSayiSuz(iyi, kay), { t: iyi, at: 0 }, 'asetattaki sayı (1.2) kalır, sayısız cümle kalır');
  const karisik = E.edSayiSuz(iyi + ' A 2023 study puts the price at $750,000.', kay);
  assert.equal(karisik.t, iyi); assert.equal(karisik.at, 1, 'yalnız uydurma cümle atılır');
});
test('L38b yeni konu (TR fotosentez): ayraç biçimi fark etmez (1.250 = 1250 = 1 250), kaynak parçasındaki sayı geçerli; tek basamak ve [n] atıfı süzülmez', () => {
  const s = { notes: '', els: [{ type: 'h', text: 'Fotosentez verimi' }, { type: 'ul', text: 'Yaprak alanı 1.250 cm² ölçüldü [2]\nIşık doygunluğu yaklaşık %30 artış sağlar' }] };
  const E = edYap(EDB, [{ sid: 'x', parca: [{ metin: 'C4 bitkilerinde verim 2,5 kat yüksektir.' }] }]), kay = E.edKaynakYazi(s);
  assert.deepEqual(E.edSayiSuz('Ölçülen alan 1250 cm². Işık %30 artış sağlar. C4 bitkileri 2,5 kat verimlidir. 3 adımda anlatalım.', kay).at, 0);
  assert.equal(E.edSayiSuz('Ölçülen alan 1 250 cm² idi.', kay).at, 0);
  assert.equal(E.edSayiSuz('Verim %45 arttı.', kay).at, 1, '%45 asetatta yok');
  assert.equal(E.edSayiSuz('Bu 2019 yılında yayımlandı.', kay).at, 1, 'uydurma yıl');
  assert.deepEqual(E.edSayiTok('2023 30 otobüs'), ['2023', '30'], 'boşlukla ayrılmış iki ayrı sayı birleşmez');
});
test('L38c bağlantı: REMOTE.note süzülmüş notu yazar, hepsi atılırsa etiketli yerel taslak (_yerel 2, "kaynaksız sayı"); REMOTE.q süzgeçten geçmez (yanlış öncül #70 K5 önizlemesinde P0, sessizce değiştirilmez); EN karşılıkları var', () => {
  const r = cut(ink, '  var REMOTE = {', '  var PREV = ');
  assert.match(r, /var z = edSayiSuz\(String\(n\)\.trim\(\), edKaynakYazi\(s\)\);\n\s+if \(!z\.t\) \{ AI\.note\(s, true\); s\._yerel = 2;/);
  assert.match(r, /s\.notes = z\.t;/);
  assert.doesNotMatch(cut(r, '    q: function (s) {', '  };'), /edSayiSuz/, 'soru K5 önizlemesine gider (sunum-editor-guvenli C1: !SAYI_YENI)');
  assert.match(ink, /var PREV = \{ rich: 1, short: 1, list: 1, note: 1 \};/);
  assert.match(ink, /work\._yerel === 2 \? 'yerel taslak, Acadia’nın notu kaynaksız sayı taşıyordu'/);
  const en = read('js/i18n-en.js');
  ['yerel taslak, Acadia’nın notu kaynaksız sayı taşıyordu',
    'Acadia’nın notundaki her cümle asetatta ya da kaynakta olmayan bir sayı taşıyordu; aşağıdaki not yalnız asetat maddelerinden yerel taslak.'].forEach((k) => assert.ok(en.includes('"' + k + '"'), k));
  assert.match(ink, /edQaP0|edFark/, 'önizleme P0 koruması (#70) yerinde kalır');
});
test('L38-M mutasyon: kaynak karşılaştırması ya da ayraç normalleştirmesi kalkınca test düşer', () => {
  const m1 = edYap(degis(EDB, [['&& K.indexOf(x.replace(/[.,\\s\\u00a0\\u202f]/g, \'\')) < 0', '&& false']]), axKay);
  assert.ok(m1.edSayiSuz(AX.oneriNot, m1.edKaynakYazi(AX.asetat)).t.length > 0, 'm1: süzgeçsiz uydurma not geçer');
  const m2 = edYap(degis(EDB, [['return x.replace(/[.,\\s\\u00a0\\u202f]/g, \'\'); })', 'return x; })']]), []);
  const s = { notes: '', els: [{ type: 'ul', text: 'Alan 1.250 cm²' }] };
  assert.equal(m2.edSayiSuz('Alan 1250 cm².', m2.edKaynakYazi(s)).at, 1, 'm2: normalleştirme yoksa aynı sayı yanlış atılır');
});

/* ---------- L13 / L19 / L20: test asetatı, görsel gönderme fiili, soru etiketi ---------- */
const QZB = cut(ink, '  /* ---------- #79 L-13 TEST ASETATI', '  /* #79 test son */');
const qzYap = (qz, yk) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + (yk ? yk(govde(HZ + MKB + GUB + NSB + (qz == null ? QZB : qz))) : govde(HZ + MKB + GUB + NSB + (qz == null ? QZB : qz))) +
  ';return {qzBulgu:typeof qzBulgu==="function"?qzBulgu:null,ykOgretim:ykOgretim,ykGorselYok:ykGorselYok};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const QZ = qzYap();
const EG = JSON.parse(read('tests/fixtures/sunum-79-egitim.json'));
const kod = (f, d) => { const b = []; f(d, b); return b.map((z) => z.code + '@' + z.slide); };
const addie = (sec, not) => ({ lang: 'tr', title: 'ADDIE ile ders tasarımı', butunluk: {}, slides: [
  { id: 'a', lay: 'cover', notes: '', els: [{ id: 'a1', type: 'h', text: 'ADDIE ile ders tasarımı' }] },
  { id: 'b', lay: 'table', notes: '', els: [{ id: 'b1', type: 'h', text: 'ADDIE aşamaları' }, { id: 'b2', type: 'table', table: { headers: ['Aşama', 'Ne yapılır'], rows: [
    ['Analiz', 'Öğrenci ihtiyaçları ve mevcut durum belirlenir'], ['Tasarım', 'Öğrenme hedefleri ve ölçme yöntemleri yazılır'], ['Geliştirme', 'Materyaller ve etkinlikler hazırlanır'],
    ['Uygulama', 'Ders sınıfta yürütülür'], ['Değerlendirme', 'Sonuçlar ölçülür ve süreç gözden geçirilir']] } }] },
  { id: 'c', lay: 'list', notes: not == null ? 'Doğru cevap: C.' : not, els: [{ id: 'c1', type: 'h', text: 'Kısa test' }, { id: 'c2', type: 't', text: 'Soru: Öğrenme hedefleri ve ölçme yöntemleri hangi aşamada yazılır?' }, { id: 'c3', type: 'ul', text: sec }] },
  { id: 'd', lay: 'end', notes: '', els: [{ id: 'd1', type: 'h', text: 'Sorular?' }] }] });
test('L13a S08 (gerçek): soru destedeki Check tanımına uyuyor, seçenekler yalnız Do/Act → QUIZ_CORRECT_OPTION_MISSING@4 (uyarı, P1); not cevap anahtarı taşıyor → QUIZ_ANSWER_MISSING yok, not silinince çıkar; Check eklenince susar', () => {
  assert.deepEqual(kod(QZ.qzBulgu, kopya(EG.S08)), ['QUIZ_CORRECT_OPTION_MISSING@4']);
  const b = []; QZ.qzBulgu(kopya(EG.S08), b); assert.equal(b[0].severity, 'warning'); assert.match(b[0].why, /“Check”/);
  const yk = cut(ink, '  var YK_P1 = {', '};'); assert.match(yk, /QUIZ_ANSWER_MISSING: 1, QUIZ_CORRECT_OPTION_MISSING: 1/);
  const n = kopya(EG.S08); n.slides[3].notes = 'I ask a short question to check understanding.';
  assert.deepEqual(kod(QZ.qzBulgu, n), ['QUIZ_ANSWER_MISSING@4', 'QUIZ_CORRECT_OPTION_MISSING@4']);
  const c = kopya(EG.S08); c.slides[3].els.push({ id: 'zz', type: 't', text: 'Option C: Check – analyze the collected data.' });
  assert.deepEqual(kod(QZ.qzBulgu, c), []);
});
test('L13b yeni konu (TR ADDIE): soru Tasarım tanımına uyuyor, seçeneklerde yok → uyarı; Tasarım eklenince ve sorusuz "a)" listesinde bulgu yok; eşit örtüşmede karar verilmez', () => {
  assert.deepEqual(kod(QZ.qzBulgu, addie('A) Analiz\nB) Uygulama')), ['QUIZ_CORRECT_OPTION_MISSING@3']);
  assert.deepEqual(kod(QZ.qzBulgu, addie('A) Analiz\nB) Uygulama\nC) Tasarım')), []);
  assert.deepEqual(kod(QZ.qzBulgu, addie('A) Analiz\nB) Uygulama\nC) Tasarım', '')), ['QUIZ_ANSWER_MISSING@3']);
  const liste = addie('a) Analiz yapılır\nb) Uygulama yapılır'); liste.slides[2].els[1].text = 'Ders planının iki temel adımı';
  assert.deepEqual(kod(QZ.qzBulgu, liste), [], 'soru yoksa test asetatı değil');
  const esit = addie('A) Geliştirme\nB) Uygulama'); esit.slides[2].els[1].text = 'Soru: Öğrenci ihtiyaçları ve öğrenme hedefleri hangi aşamada ele alınır?';
  assert.deepEqual(kod(QZ.qzBulgu, esit), [], 'iki bileşen eşit örtüşüyor: doğru cevap belirsiz');
});
test('L20 S08 test asetatı: "Question:/Option A:" etiketleri PDCA bileşeni sayılmaz (CONCEPT_INCOMPLETE yok); gerçek eksik çerçeve (SWOT 3/4) hâlâ yakalanır', () => {
  assert.ok(!kod(QZ.ykOgretim, kopya(EG.S08)).includes('CONCEPT_INCOMPLETE@4'));
  const sw = { lang: 'en', butunluk: {}, slides: [{ id: 's', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'SWOT for a campus café' }, { id: 'u', type: 'ul', text: 'Strengths: loyal student base\nWeaknesses: short opening hours\nOpportunities: evening events' }] }] };
  assert.deepEqual(kod(QZ.ykOgretim, sw), ['CONCEPT_INCOMPLETE@1']);
  const tr = kopya(sw); tr.slides[0].els[1].text = 'Soru A: hangisi güçlü yön?\nSeçenek A: öğrenci kitlesi\nSeçenek B: kısa saatler'; tr.slides[0].els[0].text = 'SWOT testi';
  assert.deepEqual(kod(QZ.ykOgretim, tr), []);
});
test('L19 S10 asetat 6: "The chart isolates CO₂" (notta, asetatta grafik yok) → VISUAL_REFERENCE_MISSING; grafik varken ve "bottom line presents" kalıbında yok', () => {
  assert.deepEqual(kod(QZ.ykGorselYok, kopya(EG.S10_6)), ['VISUAL_REFERENCE_MISSING@1']);
  const g = kopya(EG.S10_6); g.slides[0].els.push({ id: 'ch', type: 'chart', chart: { type: 'bar', labels: ['a'], data: [1] } });
  assert.deepEqual(kod(QZ.ykGorselYok, g), []);
  const b = kopya(EG.S10_6); b.slides[0].notes = 'The bottom line presents a clear choice for the council.';
  assert.deepEqual(kod(QZ.ykGorselYok, b), []);
  ['The table reveals the gap.', 'This graph displays monthly sales.', 'The figure summarizes the trend.'].forEach((t) => { const x = kopya(EG.S10_6); x.slides[0].notes = t; assert.deepEqual(kod(QZ.ykGorselYok, x), ['VISUAL_REFERENCE_MISSING@1'], t); });
});
test('L13/L19/L20-M mutasyon: örtüşme eşiği, seçenek başı, soru etiketi ve fiil listesi geri alınınca testler düşer', () => {
  assert.deepEqual(kod(qzYap(degis(QZB, [['if (o[0] < 2 || o[0] < 2 * (o[1] || 0)) return;', '']])).qzBulgu, addie('A) Geliştirme\nB) Uygulama', '')).filter((k) => /CORRECT/.test(k)), ['QUIZ_CORRECT_OPTION_MISSING@3'], 'm1: eşiksiz belirsiz soruda da uyarı');
  assert.deepEqual(kod(qzYap(degis(QZB, [['if (bas.some(function (h) { return qzAdVar(hd, h); })) return;', '']])).qzBulgu, addie('A) Analiz\nB) Uygulama\nC) Tasarım')), ['QUIZ_CORRECT_OPTION_MISSING@3'], 'm2: seçenek sınaması olmadan yanlış uyarı');
  const eskiEt = (g) => degis(g, [['|örn|(?:soru|question|seçenek|option|şık|choice|cevap|yanıt|answer|doğru cevap|correct answer)(?:\\s+[A-Ea-e\\d])?)$/iu;', '|örn)$/iu;']]);
  assert.ok(kod(qzYap(null, eskiEt).ykOgretim, kopya(EG.S08)).includes('CONCEPT_INCOMPLETE@4'), 'm3: eski etiket listesiyle yanlış pozitif geri gelir');
  const eskiFiil = (g) => degis(g, [['|isolates?|reveals?|displays?|presents?|demonstrates?|summari[sz]es?|breaks\\s+down|plots?)', ')']]);
  assert.deepEqual(kod(qzYap(null, eskiFiil).ykGorselYok, kopya(EG.S10_6)), [], 'm4: eski fiil listesi "isolates"i kaçırır');
});

/* ---------- L12 / L15: istenen süreç, zaman aralığı, senaryo eşlemesi ---------- */
const ZMB = cut(ink, '  /* ---------- #79 L-12/L-15 ZAMAN', '  /* #79 zaman son */');
const zmYap = (zm, yk) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + (yk || ((g) => g))(govde(HZ + MKB + GUB + NSB + QZB + (zm == null ? ZMB : zm))) +
  ';return {zmKur:zmKur,zmBulgu:zmBulgu,vgBulgu:vgBulgu};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const ZM = zmYap();
const ZF = JSON.parse(read('tests/fixtures/sunum-79-zaman.json'));
const s09 = () => { const x = kopya(ZF.S09); x.deste.butunluk = ZM.zmKur(kopya(x.deste.butunluk), x.komut.konu, x.komut.not); return x.deste; };
const inet = (son, tablo) => ({ lang: 'en', title: 'Internet history', butunluk: ZM.zmKur({}, 'History of the internet: a 1969–2020 timeline', ''), slides: [
  { id: 'a', lay: 'cover', notes: '', els: [{ id: 'a1', type: 'h', text: 'Internet history 1969–2020' }] },
  { id: 'b', lay: 'time', notes: '', els: [{ id: 'b1', type: 'h', text: 'From ARPANET to 2020' }].concat([['1969', 'ARPANET links four sites'], ['1983', 'TCP/IP becomes the standard'], ['1991', 'The web is opened to the public']].concat(son).reduce((a, p, k) => a.concat([{ id: 'y' + k, type: 't', text: p[0] }, { id: 'z' + k, type: 't', text: p[1] }]), [])) },
  { id: 'c', lay: 'table', notes: '', els: [{ id: 'c1', type: 'h', text: 'Budget options' }, { id: 'c2', type: 'table', table: tablo }] },
  { id: 'd', lay: 'list', notes: 'Scenario B is cheapest.', els: [{ id: 'd1', type: 'h', text: 'Recommendation' }, { id: 'd2', type: 't', text: 'Fund Scenario B first.' }] }] });
test('L15a S09 (gerçek): konu "2000–2023 zaman çizelgesi" → gorselIstek zaman + aralık; çizelge 2008\'de bitiyor → TIMELINE_PERIOD_SHORT@4; B asetatta anılıyor, A/C yalnız tabloda → SCENARIO_UNMAPPED@10; ikisi de uyarı ve P1', () => {
  const d = s09(); assert.deepEqual(d.butunluk.gorselIstek, ['zaman']); assert.deepEqual(d.butunluk.zamanAralik, [2000, 2023]);
  const b = []; ZM.zmBulgu(d, b);
  assert.deepEqual(b.map((z) => z.code + '@' + z.slide), ['TIMELINE_PERIOD_SHORT@4', 'SCENARIO_UNMAPPED@10']);
  assert.ok(b.every((z) => z.severity === 'warning')); assert.match(b[0].why, /2000–2008/); assert.match(b[1].why, /A, C/);
  assert.match(cut(ink, '  var YK_P1 = {', '};'), /TIMELINE_PERIOD_SHORT: 1, SCENARIO_UNMAPPED: 1/);
  assert.match(ink, /if \(typeof zmBulgu === 'function' && typeof bvM === 'function'\) zmBulgu\(d, out\.bulgu\);/);
  assert.match(ink, /if \(typeof zmKur === 'function'\) zmKur\(bv, o\.topic, o\.not\);/);
  assert.match(ink, /deck\.butunluk\.zamanAralik = bv0\.zamanAralik\.slice\(0, 2\)/);
});
test('L15b karşı örnek (S09 düzeltilmiş): çizelge 2023\'e uzar ya da "veri yok" denir → sessiz; her senaryo asetatta anlatılır → sessiz; notta anlatmak yetmez', () => {
  const u = s09(); u.slides[3].els.push({ id: 'n1', type: 't', text: '2018' }, { id: 'n2', type: 't', text: 'Kuraklık eylem planı güncellenir.' }, { id: 'n3', type: 't', text: '2023' }, { id: 'n4', type: 't', text: 'Tarımsal kuraklık stratejisi 2023–2027 yayımlanır.' });
  assert.deepEqual(kod(ZM.zmBulgu, u).filter((k) => /TIMELINE/.test(k)), []);
  const y = s09(); y.slides[3].els.push({ id: 'n5', type: 't', text: 'Kaynaklarda 2009–2023 için ayrıntılı veri yok.' });
  assert.deepEqual(kod(ZM.zmBulgu, y).filter((k) => /TIMELINE/.test(k)), []);
  const s = s09(); s.slides[6].els.push({ id: 'p1', type: 't', text: 'Senaryo A: yalnız erken uyarı (Politika 1). Senaryo B: Politika 1 + 2. Senaryo C: üç politika birlikte.' });
  assert.deepEqual(kod(ZM.zmBulgu, s).filter((k) => /SCENARIO/.test(k)), []);
  const n = s09(); n.slides[6].notes = 'Senaryo A erken uyarı, Senaryo C üç politikanın toplamıdır.';
  assert.deepEqual(kod(ZM.zmBulgu, n).filter((k) => /SCENARIO/.test(k)), ['SCENARIO_UNMAPPED@10'], 'not dinleyiciye görünmez');
});
test('L15c yeni konu (EN internet tarihi 1969–2020): çizelge 2020\'ye uzanınca ve tabloda açıklama sütunu varken sessiz; 1995\'te bitince ve tek harf + maliyet tablosunda uyarı', () => {
  const T3 = { headers: ['Option', 'What it funds', 'Cost (USD)'], rows: [['A', 'backbone upgrade', '2 million'], ['B', 'school links', '1 million']] };
  const T2 = { headers: ['Scenario', 'Cost (USD)'], rows: [['A', '2 million'], ['B', '1 million'], ['C', '3 million']] };
  assert.deepEqual(kod(ZM.zmBulgu, inet([['2007', 'Smartphones bring the mobile web'], ['2020', 'Remote work moves online']], T3)), []);
  assert.deepEqual(kod(ZM.zmBulgu, inet([['1995', 'Commercial traffic opens']], T2)), ['TIMELINE_PERIOD_SHORT@2', 'SCENARIO_UNMAPPED@4']);
  const b = []; ZM.zmBulgu(inet([['1995', 'x']], T2), b); assert.match(b[0].why, /requested 1969–2020; the timeline covers 1969–1995/); assert.match(b[1].why, /^B named on a slide; A, C appear only/);
  assert.deepEqual(ZM.zmKur({}, 'Kuraklık 2000–2023', 'Zaman çizelgesi kullanma.'), {}, 'yasaklanan çizelge istek değil');
  assert.deepEqual(ZM.zmKur({}, 'Türkiye ekonomisi 2000–2023', ''), {}, 'yıl aralığı tek başına çizelge isteği değil');
});
test('L12 S07 (gerçek): "adım adım süreç" istendi, destede yok → REQUESTED_VISUAL_MISSING; istenen zaman çizelgesi yoksa aynı bulgu onu da adıyla söyler; numaralı süreç asetatı eklenince susar', () => {
  const d = kopya(ZF.S07.deste); assert.deepEqual(d.butunluk.gorselIstek, ['surec']);
  const b = []; ZM.vgBulgu(d, b); assert.deepEqual(b.map((z) => z.code), ['REQUESTED_VISUAL_MISSING']); assert.match(b[0].why, /adım adım süreç/);
  const z = s09(); z.slides[3].lay = 'list'; const b2 = []; ZM.vgBulgu(z, b2); assert.match(b2.find((x) => x.code === 'REQUESTED_VISUAL_MISSING').why, /zaman çizelgesi/);
  const p = kopya(ZF.S07.deste); p.slides.splice(2, 0, { id: 'p', lay: 'list', notes: '', els: [{ id: 'p1', type: 'h', text: 'Güvenli deney süreci' }, { id: 'p2', type: 'ul', text: 'Adım 1: Önlük ve gözlüğü giy\nAdım 2: MSDS formunu oku\nAdım 3: Deneyi yap ve atığı ayır' }] });
  assert.deepEqual(kod(ZM.vgBulgu, p), []);
});
test('L12/L15-K sunucu: urZorunlu yalnız istenene "REQUIRED" satırı yazar (S07 süreç, S09 aralık + senaryo), istenmeyende boş; istem bağlantısı tek yerde; UR_SUREC/UR_ZAMAN istemcinin VG_SUREC/VG_ZAMAN kopyası', () => {
  const S = loadFromSource('supabase/functions/sunum-research/index.ts', ['UR_SUREC', 'UR_ZAMAN', 'urZorunlu']);
  const a = S.urZorunlu(ZF.S07.komut.konu, ZF.S07.komut.not, 'tr'); assert.match(a, /^\nREQUIRED .*Adım 1:/); assert.doesNotMatch(a, /spans|scenario/);
  const b = S.urZorunlu(ZF.S09.komut.konu, ZF.S09.komut.not, 'tr'); assert.match(b, /spans 2000–2023/); assert.match(b, /\(A, B, C\)/); assert.doesNotMatch(b, /Adım 1/);
  assert.equal(S.urZorunlu('Photosynthesis basics', 'Keep it short.', 'en'), '');
  assert.equal(S.urZorunlu('Bütçe', 'A 120 milyon TL, B 185 milyon TL.', 'tr'), '', 'senaryo sözcüğü yoksa harf + sayı senaryo değil');
  assert.equal(srv.split('urZorunlu(topic, niyet.talimat, lang)').length - 1, 1);
  assert.equal(String(S.UR_SUREC), String(eval(cut(ink, '  var VG_SUREC = ', ';\n').replace(/^\s*var VG_SUREC = |;\s*$/g, ''))));
  assert.equal(String(S.UR_ZAMAN), String(eval(cut(ink, '  var VG_ZAMAN = ', ';\n').replace(/^\s*var VG_ZAMAN = |;\s*$/g, ''))));
});
test('L12/L15-M mutasyon: tolerans, görünür metin sınırı, başlık hariç tutma ve zaman isteği geri alınınca testler düşer', () => {
  const m1 = zmYap(degis(ZMB, [['if (Z[1] - mx > tol || mn - Z[0] > tol)', 'if (false)']]));
  assert.deepEqual(kod(m1.zmBulgu, s09()).filter((k) => /TIMELINE/.test(k)), [], 'm1: kural kapalıyken S09 kaçar');
  const m2 = zmYap(degis(ZMB, [["var t = arr(s && s.els).map(yazi).join('\\n');", "var t = arr(s && s.els).map(yazi).join('\\n') + '\\n' + String(s && s.notes || '');"]]));
  const n = s09(); n.slides[6].notes = 'Senaryo A erken uyarı, Senaryo C üç politikanın toplamıdır.';
  assert.deepEqual(kod(m2.zmBulgu, n).filter((k) => /SCENARIO/.test(k)), [], 'm2: not sayılırsa görünmeyen eşleme geçer');
  const m3 = zmYap(degis(ZMB, [["return e && String(e.text || '').trim() !== bs;", 'return !!e;']]));
  assert.deepEqual(kod(m3.zmBulgu, s09()).filter((k) => /TIMELINE/.test(k)), [], 'm3: başlıktaki 2023 sayılırsa kısa çizelge kaçar');
  const m4 = zmYap(null, (g) => degis(g, [["(g === 'zaman' && !zamanVar)", 'false']]));
  const z = s09(); z.slides[3].lay = 'list'; assert.ok(!kod(m4.vgBulgu, z).includes('REQUESTED_VISUAL_MISSING@null'), 'm4: eksik çizelge söylenmez');
});

/* ---------- L05: son QA "taşma" bulgusu tablo asetatında ölçümle bastırılmaz (B78 S02/7) ---------- */
const OLC = cut(ink, '  var FQ_OLCULMEZ = {', '  var sonQaBulgu = function (d) {');
const olcYap = (ov, src) => new Function('arr', 'qaOwn', 'overflows', 'snapHazir', 'gqDil', (src || OLC) + ';return { fqOlcuTasma, fqOlcuSuz };')(
  arr, (o, k) => Object.prototype.hasOwnProperty.call(o, k), ov, () => true, () => 'en');
/* S02/7 biçimi (#78, metin benchmark'tan): 820×320 kutuda 2×4 tablo, uzun hücreler; Chrome ölçümü 364 px */
const S02_7 = { lay: 'table', els: [{ type: 'h', x: 70, y: 46, w: 820, h: 74, size: 42, text: 'Methods comparison table' }, { type: 'mark', x: 70, y: 118, w: 190, h: 16, size: 24 },
  { type: 'table', x: 70, y: 150, w: 820, h: 320, size: 27, table: { headers: ['Design', 'Sample size', 'Sleep manipulation', 'Working‑memory measure'], rows: [['Longitudinal survey', '83 students', 'Natural variation (term vs. summer)', 'CANTAB'], ['Within‑subject deprivation', 'Case‑study (small group)', '2‑night restriction', '2‑back spatial task']] } },
  { type: 't', x: 70, y: 478, w: 820, h: 34, size: 15, text: 'Source: [1, 6]' }] };
const SIGMAZ_TB = { lay: 'table', els: [{ type: 'h', x: 70, y: 46, w: 820, h: 74, size: 42, text: 'Overflowing table' }, { type: 'table', x: 70, y: 150, w: 820, h: 200, size: 22,
  table: { headers: ['Step', 'Detail'], rows: Array.from({ length: 8 }, (_, i) => ['Step ' + (i + 1), 'A long explanatory cell that keeps going with several clauses, conditions and qualifiers so that it wraps over many lines even at small sizes, and then goes on with a second full sentence so that even the tight cell padding of the smallest readable size cannot fit eight rows']) } },      /* #96: sıkı dolgu (sx-tb-sik) tek satırlık hücreleri sığdırır; amaç 12 px'te de sığmayan tablo */
  { type: 't', x: 70, y: 360, w: 820, h: 34, size: 15, text: 'Source: [1]' }] };
/* yeni konu: göl suyu kalitesi, kısa tablo (taşmaz) ve grafik asetatı (ölçülemez) */
const GOL_TB = { lay: 'table', els: [{ type: 'h', x: 70, y: 46, w: 820, h: 74, size: 42, text: 'Göl suyu ölçümleri' }, { type: 'table', x: 70, y: 150, w: 820, h: 320, size: 22, table: { headers: ['Nokta', 'pH'], rows: [['Kuzey', '7,4'], ['Güney', '7,9']] } }] };
const GOL_GR = { lay: 'chart', els: [{ type: 'h', x: 70, y: 46, w: 820, h: 74, size: 42, text: 'Çözünmüş oksijen' }, { type: 'chart', x: 70, y: 150, w: 820, h: 320, chart: { type: 'bar', labels: ['K', 'G'], values: [8, 6] } }, { type: 't', x: 70, y: 478, w: 820, h: 34, size: 15, text: 'mg/L' }] };
const olcDeste = () => kopya({ slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Kapak' }] }, S02_7, GOL_TB, GOL_GR] });
const tablo = (taşan) => (e) => (e.type === 'table' ? taşan : false);
const ovf = (z, d, K) => K.fqOlcuSuz(d, { code: 'AI_TEXT_OVERFLOW', severity: 'warning', slide: z, why: '' }).severity;
test('L05a tablo ölçülür: taşan tablo (yazı kutuları taşmasa da) uyarı kalır; taşmayan tablo bilgiye iner; grafikli asetat ölçülemez → uyarı; yalnız yazılı asetat #77 I-24 gibi bilgiye iner', () => {
  const d = olcDeste(), K = olcYap(tablo(true));
  assert.equal(K.fqOlcuTasma(d, 2), true, 'S02/7 tablo ölçüldü'); assert.equal(ovf(2, d, K), 'warning', 'S02/7 bastırılmaz');
  const K2 = olcYap(tablo(false)); assert.equal(K2.fqOlcuTasma(d, 3), false); assert.equal(ovf(3, d, K2), 'info', 'yeni konu: taşmayan tablo bilgiye iner');
  assert.equal(K2.fqOlcuTasma(d, 4), null, 'grafik ölçülemez'); assert.equal(ovf(4, d, K2), 'warning', 'grafikli asetatta karar verilmez');
  ['mmd', 'math', 'viz'].forEach((t) => { const x = olcDeste(); x.slides[3].els[1].type = t; assert.equal(K2.fqOlcuTasma(x, 4), null, t); });
  const x = olcDeste(); x.slides[3].els[1].muted = true; assert.equal(K2.fqOlcuTasma(x, 4), false, 'gizli grafik engel değil');
  assert.equal(K2.fqOlcuTasma(d, 1), false, 'yalnız yazı: I-24 korunur'); assert.equal(ovf(1, d, K2), 'info');
  const y = olcDeste(); y.slides[2].els[1].table = null; y.slides[2].els = y.slides[2].els.slice(1); assert.equal(K2.fqOlcuTasma(y, 3), null, 'ölçülecek öğe yok → karar yok');
  assert.equal(olcYap(() => { throw new Error('ölçüm'); }).fqOlcuTasma(d, 2), null, 'ölçüm hatası → karar yok');
});
test('L05-M mutasyonlar: tabloyu ölçmemek ya da ölçülemeyeni geçmek düzeltmeyi geri alır', () => {
  const d = olcDeste();
  const m1 = olcYap(tablo(true), degis(OLC, [[" || (e.type === 'table' && e.table)", '']])); assert.notEqual(ovf(2, d, m1), 'warning', 'm1: tablo ölçülmezse S02/7 bastırılır (eski hata)');
  const m2 = olcYap(tablo(false), degis(OLC, [['    if (gor.some(function (e) { return qaOwn(FQ_OLCULMEZ, e.type); })) return null;\n', '']])); assert.equal(ovf(4, d, m2), 'info', 'm2: grafikli asetat yanlışlıkla bilgiye iner');
});
test('L05b gerçek Chrome: üretim measureH ile S02/7 tablosu taşar, kısa tablo taşmaz, grafikli asetat ölçülmez', async () => {
  const CH = require('./_capraz-duzenek.js');
  if (!CH.CHROME) { console.log('    ATLANDI: Chrome yok'); return; }
  const { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url');
  const { W, sayfa } = CH.duzenek(), H = CH.yeniSunucu({ senkron: true });
  const KANCA = "  window.__U = { fq: fqOlcuTasma, yukle: function (D) { var d = svYeniDeste({ snapshot: { deste: D }, ad: 'p79' }); d.title = D.title; d.butunluk = bvKur(''); renderAll(); return d; } };\n";
  const govde = `var U = window.__U; window.supabaseClient.functions.invoke = function () { return Promise.resolve({ data: {} }); };
  U.yukle(${JSON.stringify(Object.assign({ lang: 'en', title: 'L05' }, { slides: olcDeste().slides.concat([SIGMAZ_TB]) }))}); await sakin(); S.temaSec(TEMA); await sakin(); for (var w = 0; w < 600 && (!S.hazirMi() || S.kuyruk()); w++) await bekle(100);
  R.fq = [1, 2, 3, 4, 5].map(function (i) { return U.fq(S.deck(), i); }); R.tb = S.deck().slides[1].els.filter(function (e) { return e.type === 'table'; }).map(function (e) { return [e.size, e.h]; })[0]; R.sik = [1, 4].map(function (i) { return S.deck().slides[i].els.filter(function (e) { return e.type === 'table'; }).map(function (e) { return [e.size, e.sik ? 1 : 0]; })[0]; });`;
  await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  const f = path.join(W, 'p79-l05.html'); fs.writeFileSync(f, sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'));
  const R = await new Promise((res, rej) => execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-l05'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
    H.srv.close(); if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }));
  /* #88-T §6: S02/7 artık sığdırılır (kutu alt boşluğa uzar, punto ≥ TB_PUNTO_MIN); okunur alt puntoda bile sığmayan tablo yine taşma ölçülür */
  assert.ok(!R.hata, R.hata); assert.deepEqual(R.fq, [false, false, false, null, true], 'kapak yazı / S02/7 sığdırıldı / kısa tablo / grafik / sığmayan tablo');
  assert.ok(R.tb[0] >= 12 && R.tb[0] < 27, 'punto indi ama okunur: ' + R.tb);
  /* #96: sıkı dolgu yalnız en küçük puntoda da sığmayan tabloda; sığan tabloya dokunulmaz, punto 12'nin altına inmez */
  assert.deepEqual(R.sik[1], [12, 1], 'sığmayan tablo: punto 12, sıkı dolgu denendi: ' + JSON.stringify(R.sik)); assert.equal(R.sik[0][1], 0, 'sığan tablo sıkı değil');
});

/* ---------- L-30: tek parça etiket ("02") dar kutuda kırılıyordu ---------- */
const TSM = JSON.parse(read('tests/fixtures/sunum-79-tasma.json'));
const L30_KANCA = "  window.__U = { kir: kiriliyor, ov: overflows, fit: fitSlide, yukle: function (D) { var d = svYeniDeste({ snapshot: { deste: D }, ad: 'p79' }); d.title = D.title; renderAll(); return d; } };\n";
/* Sayfa: (a) S01/5 olduğu gibi (w50, yerel yazı tipinde sığar) (b) aynı asetat, etiket kutusu tek satır genişliğinin 4 px altına (B78'de Libre Baskerville ile 50 px'te olan durum)
   (c) yeni konu EN: uzun tek sözcük "Chlorophyll" (tek parça değil) ve geniş kutuda "A" (d) kardeş etiketler: yalnız biri dar */
const l30Govde = (D) => `var U = window.__U; window.supabaseClient.functions.invoke = function () { return Promise.resolve({ data: {} }); };
  U.yukle(${JSON.stringify(D)}); await sakin(); S.temaSec(TEMA); await sakin(); for (var w = 0; w < 600 && (!S.hazirMi() || S.kuyruk()); w++) await bekle(100);
  var lab = function (s) { return s.els.filter(function (e) { return e.type === 'h' && /^0\\d$/.test(e.text); }); };
  var tek = function (e) { var b = document.createElement('div'); b.className = 'sx-el'; b.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:' + e.size + 'px;font-family:' + getComputedStyle(document.querySelector('.sx-el')).fontFamily; b.textContent = e.text; document.body.appendChild(b); var x = b.scrollWidth; b.remove(); return x; };
  var ds = S.deck().slides, sa = ds[1], sb = JSON.parse(JSON.stringify(ds[1])), sc = ds[2], sd = JSON.parse(JSON.stringify(ds[1]));
  R.a = lab(sa).map(function (e) { return [U.kir(e, sa), U.ov(e, sa)]; }); var a2 = JSON.parse(JSON.stringify(sa)); U.fit(a2); R.aFit = lab(a2).map(function (e) { return e.size; });
  lab(sb).forEach(function (e) { e.w = tek(e) - 4; }); R.b = lab(sb).map(function (e) { return [U.kir(e, sb), U.ov(e, sb)]; });
  U.fit(sb); R.bFit = lab(sb).map(function (e) { return [e.size, U.kir(e, sb), U.ov(e, sb)]; });
  R.c = sc.els.filter(function (e) { return e.type !== 'mark'; }).map(function (e) { return [e.text, U.kir(e, sc)]; }); var c2 = JSON.parse(JSON.stringify(sc)); U.fit(c2); R.cFit = c2.els.map(function (e) { return e.size; });
  var dl = lab(sd); dl[1].w = tek(dl[1]) - 4; U.fit(sd); R.d = lab(sd).map(function (e) { return [e.size, U.kir(e, sd)]; });`;
const l30Kos = (ink, ad) => new Promise((res, rej) => {
  const CH = require('./_capraz-duzenek.js'), { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url');
  const { W, sayfa } = CH.duzenek(ink ? { ink } : undefined), H = CH.yeniSunucu({ senkron: true });
  const gol = { lay: 'list', bg: 'clear', els: [{ type: 'h', x: 70, y: 46, w: 820, h: 74, size: 42, text: 'Photosynthesis in brief' }, { type: 'h', x: 70, y: 160, w: 80, h: 103, size: 38, text: 'A' },
    { type: 't', x: 170, y: 164, w: 60, h: 120, size: 22, text: 'Chlorophyll' }, { type: 't', x: 250, y: 164, w: 600, h: 95, size: 22, text: 'Light reactions split water and release oxygen.' }] };
  const D = { lang: 'tr', title: 'L30', slides: [{ lay: 'cover', els: [{ type: 'h', x: 70, y: 200, w: 820, h: 80, size: 48, text: 'Kapak' }] }, kopya(TSM.S01_5), gol] };
  H.srv.listen(0, '127.0.0.1', () => {
    const f = path.join(W, 'p79-' + ad + '.html'); fs.writeFileSync(f, sayfa('ok', H.srv.address().port, 0, l30Govde(D)).replace('  window.__S = { set:', () => L30_KANCA + '  window.__S = { set:'));
    execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + ad), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
      res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); });
  });
});
test('L30a kaynak: kısa boşluksuz etiket kırılmadan ölçülür; kırılma yükseklikten okunur (genişlik payı yok); sığdırma, taşma ve yuva denetimi aynı ölçümü kullanır', () => {
  assert.match(ink, /var tekParca = function \(e\) \{ return !!e && \(e\.type === 'h' \|\| e\.type === 't'\) && typeof e\.text === 'string' && e\.text\.length > 0 && e\.text\.length <= 4 && !\/\\s\/\.test\(e\.text\); \};/);
  assert.match(ink, /var kiriliyorN = function \(n\) \{ var hk = n\.scrollHeight; kirilmaz\(n\); return hk > n\.scrollHeight \+ 2; \};/);
  assert.match(ink, /var kir = tekParca\(e\) \? kiriliyorN\(n\) : e\.type === 'h' && sozBolunuyorN\(n, e\.w\);\n      var sozK = !kir && e\.size > SOZ_MIN && govdeDar\(e\) && sozTasiyorN\(n, e\.w, e\.size\);[^\n]*\n      var tooTall = n\.scrollHeight > e\.h \+ 3, tooWide = kir \|\| sozK \|\| n\.scrollWidth > e\.w \+ 3;/);      /* #88-T: başlıkta sözcük ortası kırılma da. MASTER V3 F2-D05: arada Faz 2'nin dar gövde ölçüsü (sozK, tests/sunum-v3-faz2.js); kırılma ölçüsü ve taşma koşulu aynı */
  assert.match(ink, /var overflows = function \(e, sl\) \{ var h = measureH\(e, sl\); return \(h > 0 && h > e\.h \+ 3\) \|\| kiriliyor\(e, sl\); \};/);
  assert.match(ink, /e\.x \+ e\.w > W \+ 1 \|\| kiriliyor\(e, d\)\) return null;/);
  assert.match(ink, /fitSlide = function \(sl\) \{ var n = 0; if \(sl && sl\.els\) \{ fitKutu\(sl\); sl\.els\.forEach\(function \(e\) \{ if \(fitEl\(e\)\) n\+\+; if \(e && e\.type === 'table' && fitTablo\(e, sl\)\) n\+\+; \}\); n \+= kardesPunto\(sl\); \} return n; \};/);
});
test('L30b gerçek Chrome: S01/5 (gerçek) sığarken dokunulmaz; dar kutuda kırılma bulunur ve sığdırma tek satıra indirir, kardeşler aynı puntoda; yeni konu (uzun sözcük, geniş kutu) etkilenmez', async () => {
  if (!require('./_capraz-duzenek.js').CHROME) { console.log('    ATLANDI: Chrome yok'); return; }
  const R = await l30Kos(null, 'l30');
  assert.ok(!R.hata, R.hata);
  assert.deepEqual(R.a, [[false, false], [false, false], [false, false]], 'S01/5 yerel yazı tipinde sığıyor: bulgu yok');
  assert.deepEqual(R.aFit, [38, 38, 38], 'sığan etiket küçülmez');
  assert.deepEqual(R.b, [[true, true], [true, true], [true, true]], 'dar kutu: kırılma = taşma (TEXT_OVERFLOW yolu)');
  R.bFit.forEach((x) => { assert.ok(x[0] < 38 && x[0] >= 22, 'punto ' + x[0]); assert.equal(x[1], false); assert.equal(x[2], false); });
  assert.equal(new Set(R.bFit.map((x) => x[0])).size, 1, 'kardeşler aynı punto');
  assert.deepEqual(R.c.map((x) => x[1]), [false, false, false, false], 'uzun sözcük ve geniş kutu tek parça kırılması sayılmaz');
  assert.deepEqual(R.cFit, [42, 38, 22, 22], 'yeni konu asetatında sığdırma değişmez');
  assert.equal(new Set(R.d.map((x) => x[0])).size, 1, 'yalnız 02 dar: 01 ve 03 de aynı puntoya iner'); assert.ok(R.d[0][0] < 38); R.d.forEach((x) => assert.equal(x[1], false));
});
test('L30-M mutasyonlar (Chrome): sığdırmada kırılma ölçümü, taşmada kırılma denetimi ya da kardeş eşitlemesi kaldırılınca testler düşer', async () => {
  if (!require('./_capraz-duzenek.js').CHROME) { console.log('    ATLANDI: Chrome yok'); return; }
  const m = (a, b) => { assert.equal(ink.split(a).length, 2, a); return ink.split(a).join(b); };
  const M1 = await l30Kos(m("var kir = tekParca(e) ? kiriliyorN(n) : e.type === 'h' && sozBolunuyorN(n, e.w);", 'var kir = false;'), 'l30m1');
  assert.ok(M1.bFit.some((x) => x[0] === 38 && x[1]), 'M1: sığdırma kırılmayı görmeyince etiket kırık kalır');
  const M2 = await l30Kos(m('return (h > 0 && h > e.h + 3) || kiriliyor(e, sl); };', 'return (h > 0 && h > e.h + 3); };'), 'l30m2');
  assert.ok(M2.b.some((x) => x[0] && !x[1]), 'M2: kırılma TEXT_OVERFLOW\'a ulaşmaz');
  const M3 = await l30Kos(m(' n += kardesPunto(sl);', ''), 'l30m3');
  assert.ok(new Set(M3.d.map((x) => x[0])).size > 1, 'M3: kardeşler farklı puntoda kalır');
});

/* ---------- L-16: atıflı sayı, yalnız bağlam kanıtı ---------- */
const ABB = cut(ink, '  /* ---------- #79 ATIFLI SAYI (L-16)', '  /* #79 atıflı sayı son */');
const abYap = (ab) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(HZ + MKB + (ab == null ? ABB : ab)) + ';return {abBulgu:abBulgu};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const AB = abYap(), AFX = JSON.parse(read('tests/fixtures/sunum-79-atif.json'));
const abK = (d, K = AB) => { const b = []; K.abBulgu(d, b); return b; };
/* yeni konu: göl fosfor yükü (TR) — tek asetat, iki kaynak */
const gol = (o = {}) => ({ lang: o.lang || 'tr', title: 'Göl fosfor yükü', butunluk: o.butunluk || {},
  kaynaklar: [{ sid: 'k1', n: 1, parca: [{ pid: 'p1', metin: o.parca || 'Tarımsal yayılı kirlilik göllerde ötrofikasyonun başlıca nedenidir; fosfor girdisi yağışla artar.' }] },
    { sid: 'k2', n: 2, parca: [{ pid: 'p2', metin: 'İzleme istasyonlarında aylık örnekleme yapılır.' }] }],
  slides: [{ id: 'a', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Fosfor bütçesi' },
    { id: 'u', type: 'ul', text: (o.satir || 'Havzadan göle yılda yaklaşık 3,4 ton fosfor girer. [1, 2]') + '\nAylık örnekleme sürer.',
      iddia: o.iddiaYok ? undefined : [{ cid: 'c1', text: (o.satir || 'Havzadan göle yılda yaklaşık 3,4 ton fosfor girer. [1, 2]').replace(/\s*\[[\d,\s]+\]/, ''), durum: 'unverified',
        kanit: o.kanit || [{ sid: 'k1', pid: 'p1', rol: 'baglam' }, { sid: 'k2', pid: 'p2', rol: 'baglam' }] }] }] }].concat(o.ek || []) });
test('L16a S10 (gerçek, B78): yalnız A4 "1.2 t CO₂ … [1, 4, 5]" bulgu; A10 atıfsız (CALCULATION_BASIS_MISSING\'in işi), A13 "€ 78.5 m" iddiasında kanıt yok (sınanmaz; değer A8/A9\'da da var); B78\'in öteki 9 destesinde bulgu yok (ölçüldü)', () => {
  const b = abK(kopya(AFX.deste));
  assert.deepEqual(b.map((z) => z.code + '@' + z.slide), ['UNSUPPORTED_NUMERIC_CLAIM@4']);
  assert.equal(b[0].severity, 'warning'); assert.match(b[0].why, /“1\.2” is cited \[1, 4, 5\] but appears in none of the cited source passages/);
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(b[0].why), 'EN deste EN gerekçe');
});
test('L16b yeni konu (TR göl fosforu): yalnız bağlam + parçada yok → uyarı; karşı örneklerin hiçbiri bulgu vermez', () => {
  const b = abK(gol()); assert.deepEqual(b.map((z) => z.code + '@' + z.slide), ['UNSUPPORTED_NUMERIC_CLAIM@1']); assert.match(b[0].why, /“3,4” \[1, 2\] atıflı ama atfedilen kaynak parçalarında yok/);
  const K = { parca: gol({ parca: 'Havzadan göle yılda yaklaşık 3,4 ton fosfor girdiği hesaplanmıştır.' }),
    aday: gol({ kanit: [{ sid: 'k1', pid: 'p1', rol: 'aday' }, { sid: 'k2', pid: 'p2', rol: 'baglam' }] }),
    kanitYok: gol({ kanit: [] }),
    kullanici: gol({ butunluk: { deger: [{ v: 3.4 }] } }),
    atifsiz: gol({ satir: 'Havzadan göle yılda yaklaşık 3,4 ton fosfor girer.' }),
    varsayim: gol({ satir: 'Varsayım: havzadan göle yılda 3,4 ton fosfor girer. [1]' }),
    hesap: gol({ satir: 'Yük = 0,85 × 4 = 3,4 ton fosfor. [1]' }),
    eski: gol({ iddiaYok: true }),
    baskaAsetat: gol({ ek: [{ id: 'b', lay: 'list', notes: '', els: [{ id: 't', type: 't', text: 'Ölçülen yük 3,4 ton.' }] }] }),
    kucuk: gol({ satir: 'Havzada 4 istasyon vardır. [1]' }),
    yil: gol({ satir: 'İzleme 2019 yılında başladı. [1]' }) };
  for (const [ad, d] of Object.entries(K)) assert.deepEqual(abK(d).map((z) => z.code), [], ad);
});
test('L16c bağlantı: qaIcerik abBulgu\'yu mkBulgu\'dan sonra typeof korumalı çağırır; kod yeni değil (YK_P1 uyarı), metne/iddia durumuna dokunmaz', () => {
  assert.match(ink, /if \(ykV && typeof mkBulgu === 'function'\) mkBulgu\(d, out\.bulgu\);[^\n]*\n    if \(ykV && typeof abBulgu === 'function'\) abBulgu\(d, out\.bulgu\);/);
  assert.match(cut(ink, '  var YK_P1 = {', '};'), /UNSUPPORTED_NUMERIC_CLAIM: 1/);
  const d = kopya(AFX.deste), once = JSON.stringify(d); abK(d); assert.equal(JSON.stringify(d), once, 'deste değişmedi');
  assert.ok(!/\.(?:durum|kontrol|text|notes)\s*=(?!=)/.test(ABB), 'yazım yok');
});
test('L16-M mutasyonlar: bağlam koşulu, parça yokluğu, başka asetat koşulu kaldırılınca karşı örnekler düşer', () => {
  const M1 = abYap(degis(ABB, [["!c.kanit.every(function (k) { return k && k.rol === 'baglam'; })", 'false']]));
  assert.throws(() => assert.deepEqual(abK(gol({ kanit: [{ sid: 'k1', pid: 'p1', rol: 'aday' }] }), M1), []));
  const M2 = abYap(degis(ABB, [['return !PV.some(function (v) { return esit(v, x.v); }) && ', 'return ']]));
  assert.throws(() => assert.deepEqual(abK(gol({ parca: 'Havzadan göle yılda 3,4 ton fosfor girer.' }), M2), []));
  const M3 = abYap(degis(ABB, [['\n            && !sl.some(function (t, j) { return j !== i && oku(gor(j)).some(function (v) { return esit(v, x.v); }); })', '']]));
  const bA = gol({ ek: [{ id: 'b', lay: 'list', notes: '', els: [{ id: 't', type: 't', text: 'Ölçülen yük 3,4 ton.' }] }] });
  assert.deepEqual(abK(bA), []); assert.throws(() => assert.deepEqual(abK(bA, M3), []), 'başka asetatta görünen değer bulgu olur');
});

/* ---------- L-37: sohbet editöründe "yanıt geçersiz" nedeni ---------- */
const SDM = (src) => new Function('fn', 'SD_MS', 'sdSema', 'ON_RED_TR', cut(src, '  var sdKapali = false;', '  var sdIz = function') + cut(src, '  /* #79 L-37: "yanıt geçersiz"', '  var sdRedMetin = function') +
  ';return {sdModel:sdModel, sdYanitMetin:sdYanitMetin, kapali:function(){return sdKapali}};');
const ONR = Function('return ' + cut(ink, '  var ON_RED_TR = {', '};\n').replace('  var ON_RED_TR = ', '') + '}')();
const sdK = (src, y) => { const M = SDM(src)(() => Promise.resolve(y), 1, () => null, ONR); return M.sdModel({}, { sigar: true, govde: {} }, {}).then((r) => ({ r, kapali: M.kapali(), M })); };
test('L37a gerçek akış (S10 kopyası, canlı 01.12): sunucu 200 + durum "yanit" → istemci "yanit" + nedeni taşır; "model kapalı" bayrağı yalnız sunucu "kapali" deyince', async () => {
  for (const n of ['atif', 'sayi', 'olumsuz', 'json', 'alan']) { const { r, kapali } = await sdK(ink, { v: 1, durum: 'yanit', neden: n, model: 'openai/gpt-oss-120b' }); assert.deepEqual([r.durum, r.neden, kapali], ['yanit', n, false], n); }
  const z = await sdK(ink, { v: 1, durum: 'yanit', neden: '<b>metin</b>' }); assert.equal(z.r.neden, undefined, 'kod olmayan neden taşınmaz');
  const k = await sdK(ink, { v: 1, durum: 'kapali' }); assert.deepEqual([k.r.durum, k.kapali], ['kapali', true]);
  assert.match(ink, /var md = P\.querySelector\('\[data-sh-model\]'\); if \(md\) md\.hidden = !sdKapali;/, 'çip yalnız sdKapali ile görünür (düzenek gizli çipin metnini okudu: L-40)');
  const s = await sdK(ink, { v: 1, durum: 'tamam', plan: { bozuk: 1 } }); assert.deepEqual([s.r.durum, s.r.neden], ['yanit', 'istemci']);
});
test('L37b neden metni: güvenlik reddi kuralın kendi iletisi, biçim hatası ayrı, istemci şeması ayrı; EN karşılıkları var; sunucu günlüğü yalnız kod', async () => {
  const { M } = await sdK(ink, { durum: 'yanit' });
  assert.equal(M.sdYanitMetin('atif'), ONR.atif); assert.equal(M.sdYanitMetin('adres'), ONR.url); assert.equal(M.sdYanitMetin('sayi'), ONR.sayi);
  assert.equal(M.sdYanitMetin('json'), 'Model yanıt verdi ama yanıtı beklenen biçimde değildi.'); assert.equal(M.sdYanitMetin('bos'), M.sdYanitMetin('niyet'));
  assert.match(M.sdYanitMetin('istemci'), /istemci denetiminde/); assert.match(M.sdYanitMetin('sira'), /Sıralamada/); assert.equal(M.sdYanitMetin(''), '');
  ['Model yanıt verdi ama yanıtı beklenen biçimde değildi.', 'Sunucu öneriyi kabul etti ama istemci denetiminde biçim dışı kaldı.', 'Sıralamada madde metni değişmiş.'].forEach((m) => assert.ok(ink.indexOf("'" + m + "': '") > 0, 'EN: ' + m));
  const srv = read('supabase/functions/sunum-research/index.ts');
  assert.match(srv, /ev: "sohbet_duzenle", rid, durum: r\.yanit\.durum, neden: r\.yanit\.neden \|\| null,/);
  assert.match(srv, /if \("hata" in v\) \{ durum = "yanit"; neden = v\.hata; \}/, 'neden sdDogrula kodudur (metin değil)');
});
test('L37-M mutasyon: neden aktarımı kaldırılınca ret nedeni kaybolur', async () => {
  const M = degis(ink, [[", neden: y.durum === 'yanit' && typeof y.neden === 'string' && /^[a-z]{2,12}$/.test(y.neden) ? y.neden : undefined };", ' };']]);
  const { r } = await sdK(M, { v: 1, durum: 'yanit', neden: 'atif' }); assert.equal(r.neden, undefined);
});

/* ---------- L-39: koç terimleri ve aralıklı sayı ---------- */
const KCY = (src) => new Function('arr', 'ON_ATIF', 'kunyeSahibi', cut(src, '  var STOP = /', '\n') + '\n  var lower = function (t) { return String(t || "").toLocaleLowerCase("en"); };' + cut(src, '  var wordsOf = function', '\n') + '\n' +
  cut(src, '  var KC_GENEL = /', '  var kcKoc = function') + ';return {kcTerim:kcTerim, kcSayi:kcSayi};')(arr, /\s*\[\d+(?:,\s*\d+)*\]/g, () => false);
const KC3 = { id: 'a3', els: [{ id: 'h', type: 'h', text: 'Rising Emissions Threaten Mid-Size Cities' }, { id: 'n1', type: 't', text: '01' },
  { id: 'u', type: 'ul', text: 'Urban transport: largest local GHG source, driving health costs.\nMid-size city bus fleet typically 100-150 vehicles, representing 15-20 % of local emissions.\nTransition to electric buses can cut fleet-wide CO₂ by up to 80 % over a decade. [1]' }] };
test('L39a gerçek S10 A3 (B78 kopya koç kartı): terimlerde "local" yok; olası soru "(100–150)" der, "(100)" demez', () => {
  const K = KCY(ink); const t = K.kcTerim(KC3);
  assert.ok(t.indexOf('local') < 0, t.join(',')); assert.ok(t.indexOf('emissions') >= 0 && t.indexOf('transport') >= 0, t.join(','));
  assert.equal(K.kcSayi('Mid-size city bus fleet typically 100-150 vehicles, representing 15-20 % of local emissions.'), '100–150');
  assert.match(ink, /soru\.push\(pqT\('Bu sayının kaynağı ne\? \(' \+ kcSayi\(sayili\[0\]\) \+ '\)', 'What is the source of this number\? \(' \+ kcSayi\(sayili\[0\]\) \+ '\)'\)\);/);
});
test('L39b yeni konu (TR arıcılık) + karşı örnekler: tek sayı aynen, ondalık/binlik korunur, atıf sayı değil; "yerel/büyük" terim değil, alan terimi kalır', () => {
  const K = KCY(ink);
  assert.equal(K.kcSayi('Bir kovanda 40.000 işçi arı bulunur. [2]'), '40.000'); assert.equal(K.kcSayi('Bal verimi 3,5 kat arttı.'), '3,5');
  assert.equal(K.kcSayi('Koloni kaybı %12–18 arasında. [3]'), '12–18'); assert.equal(K.kcSayi('Kış kaybı 2 to 5 percent.'), '2–5'); assert.equal(K.kcSayi('Sıcaklık 30 ile 35 derece arası.'), '30–35');
  assert.equal(K.kcSayi('[4] Ana arı 2 yıl yaşar.'), '2'); assert.equal(K.kcSayi('Sayı yok.'), '');
  const t = K.kcTerim({ els: [{ type: 'ul', text: 'Yerel arıcılar büyük kovanlarda polinasyon yapar.\nPolinasyon verimi yerel iklime bağlıdır.' }] });
  assert.ok(t.indexOf('yerel') < 0 && t.indexOf('büyük') < 0, t.join(',')); assert.equal(t[0], 'polinasyon');
});
test('L39-M mutasyon: aralık dalı kaldırılınca "100" geri gelir; "local" KC_GENEL\'den çıkınca terimlere döner', () => {
  const M1 = KCY(degis(ink, [["return r ? r[1] + '–' + r[2] : m[0].replace(/[.,]+$/, '');", "return r ? r[1] : m[0].replace(/[.,]+$/, '');"]]));
  assert.equal(M1.kcSayi('fleet typically 100-150 vehicles'), '100');
  const M2 = KCY(degis(ink, [['|ortal|avera|local|yerel|', '|ortal|avera|yerel|']])); assert.ok(M2.kcTerim(KC3).indexOf('local') >= 0);
});

/* ---------- L-24 / L-34: sunucu metin yolu ---------- */
const CWV = (src) => new Function(cut(src, '      const cwVar = ', '\n').replace(/: string\[\]|: string|: number/g, '') + ';return cwVar;')();
const S10_A6 = ['2025: 1,850 t CO₂ avoided with 20 electric buses.', '2027: 4,920 t CO₂ avoided as fleet grows to 55 buses.', '2030: 10,600 t CO₂ avoided at full 120-bus deployment.'];
test('L24a gerçek S10 A6: grafik 2025/1850, 2027/4920, 2030/10600 maddelerde var → hiçbiri eklenmez (6 madde → 3, bölünecek ≥6 liste kalmaz)', () => {
  const cw = CWV(srv); assert.deepEqual([[ '2025', 1850], ['2027', 4920], ['2030', 10600]].map(([l, v]) => cw(S10_A6, l, v)), [0, 1, 2]);
  /* v1 CIC §5.3: tek bir noktanın hakem kararı bütün grafiği listeye çevirmez (önceki kural burada yinelenen değerin uyarısını maddeye taşıyordu); grafik özgün kalır, nokta kayıtta "dogrulanamadi" işaretlenir */
  assert.ok(!srv.includes('j = cwVar(s.bullets, ln, v)'), 'grafik listeye çevrilmez'); assert.match(srv, /koken: "anlam_karari", durum: "dogrulanamadi"/, 'nokta kararı kayda işlenir');
});
test('L24b yeni konu (TR göl fosforu) + karşı örnekler: başka yıl, başka değer, ondalık, kısmi sayı eşleşmez; TR binlik/ondalık; etiket yoksa yalnız değer', () => {
  const cw = CWV(srv), B = ['2019 yılında toplam fosfor 1.250 ton ölçüldü.', 'Klorofil-a 2021’de 3,5 µg/L.', 'Göl yüzeyi 18500 hektar.'];
  assert.equal(cw(B, '2019', 1250), 0); assert.equal(cw(B, '2020', 1250), -1, 'başka yıl'); assert.equal(cw(B, '2019', 125), -1, 'kısmi sayı');
  assert.equal(cw(B, '2021', 3.5), 1); assert.equal(cw(B, '2021', 3), -1); assert.equal(cw(B, '', 18500), 2); assert.equal(cw(B, 'Alan (ha)', 18500), -1, 'etiket maddede yok');
  assert.equal(cw(['Q1: 40% churn'], 'Q1 (%)', 40), 0, 'etiketin birim parantezi düşer'); assert.equal(cw([], '2025', 1850), -1);
});
test('L34a kaynakça satırı: sunucu apa başlığı tek satır, istemci şerit + "üretilen satır" karşılaştırması aynı düzleştirmeyle', () => {
  const A = loadFromSource('supabase/functions/sunum-research/index.ts', ['hostOf', 'yearOf', 'adresOku', 'doiOf', 'baslikTemiz', 'apa']);
  const x = A.apa({ title: 'Electrification\nof Transit Buses in the United States\nReduces Greenhouse Gas Emissions', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10919085', site: 'pmc.ncbi.nlm.nih.gov', date: '2024' }, 'en', 'December 1, 2026');
  assert.equal(x, 'pmc.ncbi.nlm.nih.gov. (2024). Electrification of Transit Buses in the United States Reduces Greenhouse Gas Emissions. Retrieved December 1, 2026, from https://pmc.ncbi.nlm.nih.gov/articles/PMC10919085');
  assert.ok(!/\n/.test(A.apa({ title: 'Göl\n\tfosforu', url: 'https://ornek.gov.tr/a', site: '', date: '' }, 'tr', '2 Aralık 2026')));
  assert.match(ink, /return '\[' \+ \(i \+ 1\) \+ '\] ' \+ String\(x\.apa \|\| x\.url\)\.replace\(\/\\s\+\/g, ' '\)\.trim\(\);/);
  assert.match(ink, /uret: !!\(m && x && m\[2\] === String\(x\.apa \|\| x\.url\)\.replace\(\/\\s\+\/g, ' '\)\.trim\(\)\)/, 'istemci karşılaştırması da düzleştirilmiş satırla');
});
test('L34b not: atıf cümlenin öğesiyse yerine "the source"/"kaynakta"; sıradan sondaki atıf yine silinir; yeni sayı/olgu yok', () => {
  const N = loadFromSource('supabase/functions/sunum-research/index.ts', ['cleanNote']).cleanNote;
  assert.equal(N('Using the modelling approach described in [12], we test three primary variables.'), 'Using the modelling approach described in the source, we test three primary variables.');
  assert.equal(N("Bu yöntem [2]'de açıklanmıştır."), 'Bu yöntem kaynakta açıklanmıştır.'); assert.equal(N("Veriler [4]'ten alındı."), 'Veriler kaynaktan alındı.');
  assert.match(N("[3]'e göre kayıp %12'dir."), /^[Kk]aynağa göre kayıp %12'dir\.$/);
  assert.equal(N('Costs fell 20 % [1].'), 'Costs fell 20 %.'); assert.equal(N('Phosphorus load rose [1, 2] sharply.'), 'Phosphorus load rose sharply.');
  assert.equal(N('Lake Mogan [3] is shallow.'), 'Lake Mogan is shallow.', 'öğe olmayan atıf silinir');
});
test('L24/34-M mutasyon: yineleme denetimi ya da başlık düzleştirmesi kaldırılınca eski hata döner', () => {
  const M1 = CWV(degis(srv, [['return bl.findIndex((x) => r.test(n(x)) && ', 'return bl.findIndex((x) => false && r.test(n(x)) && ']])); assert.equal(M1(S10_A6, '2025', 1850), -1);
  const M2 = degis(srv, [['baslik = baslikTemiz(s.title);', 'baslik = String(s.title || "");']]      /* #95-LIVE: düzleştirme baslikTemiz içinde (künye başlığı temizliği) */);
  const fs2 = require('fs'), os = require('os'), p = require('path'), tmp = fs2.mkdtempSync(p.join(os.tmpdir(), 'l34-')); fs2.mkdirSync(p.join(tmp, 'x'));
  fs2.writeFileSync(p.join(tmp, 'x', 'i.ts'), M2);
  const A = require('./_ts-extract.js').loadFromSource(p.relative(ROOT, p.join(tmp, 'x', 'i.ts')), ['hostOf', 'yearOf', 'adresOku', 'doiOf', 'baslikTemiz', 'apa']);
  fs2.rmSync(tmp, { recursive: true, force: true });
  assert.match(A.apa({ title: 'A\nB', url: 'https://a.org', site: 'a.org', date: '' }, 'en', 'x'), /A\nB/);
});

/* ---------- L-31: plan sayı reddi tanısı ---------- */
test('L31a sayı türü kodu: yıl / yüzde / sıra / diğer; girdide birebir geçen sayı atlanır; kural değişmedi (plan yine düşer)', () => {
  const P = loadFromSource('supabase/functions/sunum-research/index.ts', ['upSayiTur']).upSayiTur, I = (...x) => new Set(x);
  assert.equal(P('Rollout timeline 2025–2030', I()), 'yil'); assert.equal(P('Rollout timeline 2025–2030', I('2025')), 'yil', 'ikinci uç');
  assert.equal(P('Phase 1: depot pilot', I()), 'sira'); assert.equal(P('1. Hazırlık ve kapsam', I()), 'sira'); assert.equal(P('Aşama 2 — fosfor yükü', I()), 'sira');
  assert.equal(P('Maliyet %40 düşer', I()), 'yuzde'); assert.equal(P('Cuts 80 % of CO2', I()), 'yuzde');
  assert.equal(P('Fleet of 120 buses', I()), 'diger'); assert.equal(P('1.5 m depth limit', I()), 'diger', 'ondalık sıra sayılmaz');
  assert.equal(P('2024 göl verisi ve 3 senaryo', I('2024')), 'diger', 'girdideki yıl atlanır, sıradaki sayı sınıflanır');
  assert.match(srv, /return \{ plan: null, neden: "sayi", sayiTur: upSayiTur\(/, 'red dalı aynı: plan null');
  assert.match(srv, /sayi_tur: ozet\.sayiTur, (?:harf_tur: ozet\.harfTur, )?enjekte:/);      /* #81: harf_tur eki (sunum-81-plan A3 ayrıca sınar) */
});
test('L31-M mutasyon: yıl dalı kaldırılınca "2025–2030" diger olur', () => {
  const p = require('path'), os = require('os'), tmp = fs.mkdtempSync(p.join(os.tmpdir(), 'l31-')); fs.mkdirSync(p.join(tmp, 'x'));
  fs.writeFileSync(p.join(tmp, 'x', 'i.ts'), degis(srv, [[' : /^(?:19|20)\\d{2}$/.test(n) ? "yil"', '']]));
  const P = require('./_ts-extract.js').loadFromSource(p.relative(ROOT, p.join(tmp, 'x', 'i.ts')), ['upSayiTur']).upSayiTur; fs.rmSync(tmp, { recursive: true, force: true });
  assert.equal(P('Rollout timeline 2025–2030', new Set()), 'diger');
});

/* ---------- L-22: hesap temeli, kullanıcı değerinin ölçeği ---------- */
const HT = (src) => new Function('arr', 'ICERIK', cut(src, '  var bvM = function (t)', '\n  var ') + '\n' + cut(src, '  var bvSayilar = function (t, kural) {', '\n  var bv') + '\n' +
  src.match(/  var YT_VARSAY = [^\n]+/)[0] + '\n' + cut(src, '  var YH_PARA = ', '  var ykHesapTemel = function') + cut(src, '  var ykHesapTemel = function', '\n    return 0;\n  };\n') + '\n    return 0;\n  };\nreturn ykHesapTemel;')(arr, ICERIK);
const htK = (src, slides, B) => { const b = []; HT(src)({ slides, butunluk: B || {}, kaynaklar: [] }, b); return b; };
const htL = (baslik, L) => ({ lay: 'list', els: [{ type: 'h', text: baslik }, { type: 'ul', text: L.join('\n') }] });
const S03 = JSON.parse(read('tests/fixtures/sunum-79-kimlik.json')).S03;
const S03_DEGER = [18.4, 21, 24.5];      /* B78 S03 deste3.butunluk.deger (canlı künye, ölçeksiz): not "2024 gerçekleşen 18,4 milyon TL, 2025 hedef 21 milyon TL, 2026 hedef 24,5 milyon TL" */
test('L22a gerçek S03 (B78): "21 milyon TL - 2025 hedef" kullanıcının notunda → CALCULATION_BASIS_MISSING yok; künyede 21 yoksa (eski ölçekli davranış) bulgu yine çıkar', () => {
  assert.match(S03.not, /2025 hedef 21 milyon TL/);
  assert.deepEqual(htK(ink, S03.deste.slides, { deger: S03_DEGER }).map((z) => z.code), []);
  const b = htK(ink, S03.deste.slides, { deger: [18.4, 24.5] });
  assert.deepEqual(b.map((z) => z.code), ['CALCULATION_BASIS_MISSING']); assert.match(b[0].why, /21 milyon TL/);
});
test('L22b yeni konu (EN müze ziyaretçisi + TR kütüphane) karşı örnekler: ölçekli kullanıcı değeri geçer; farklı değer, ölçeksiz küçük sayı, varsayım etiketi davranışı değişmez', () => {
  const en = [htL('Targets', ['Target: 3.5 million visitors in 2027'])];
  assert.deepEqual(htK(ink, en, { deger: [3.5] }).map((z) => z.code), [], 'kullanıcı 3.5 million verdi');
  assert.deepEqual(htK(ink, en, { deger: [3.4] }).map((z) => z.code), ['CALCULATION_BASIS_MISSING'], '3,4 ≠ 3,5: ham eşitlik birebir');
  assert.deepEqual(htK(ink, en, { deger: [3500000] }).map((z) => z.code), [], 'ölçekli kayıt da (önceki yol) geçer');
  assert.deepEqual(htK(ink, en).map((z) => z.code), ['CALCULATION_BASIS_MISSING'], 'kullanıcı değeri yoksa temelsiz');
  const tr = [htL('KPI', ['Yıllık 2.500 üye hedefi'])];
  assert.deepEqual(htK(ink, tr, { deger: [2.5] }).map((z) => z.code), ['CALCULATION_BASIS_MISSING'], 'ölçek sözcüğü yok: ham karşılaştırma yalnız ölçekli yazımda (2.500 ≠ 2,5)');
  assert.deepEqual(htK(ink, tr, { deger: [2500] }).map((z) => z.code), []);
  assert.deepEqual(htK(ink, [htL('KPI', ['Yıllık 4 milyon TL hedef (varsayım)'])]).map((z) => z.code), [], 'varsayım etiketli');
});
test('L22-M mutasyon: ham kullanıcı değeri karşılaştırması kaldırılınca S03 yanlış gerekçeyle yine düşer (HEAD davranışı)', () => {
  const m = degis(ink, [['|| (o > 1 && ham.indexOf(x.v) >= 0) ', '']]);
  const b = htK(m, S03.deste.slides, { deger: S03_DEGER });
  assert.deepEqual(b.map((z) => z.code), ['CALCULATION_BASIS_MISSING']); assert.match(b[0].why, /kullanıcı verisinde\/kaynakta yok/);
});

/* ---------- L-32: kayıtlı özetten gelen son QA bulgusu ---------- */
const L32 = (src, dil) => {
  const fqg = cut(src, '  var fqGerekceYok = function', '\n');
  const sqb = cut(src, '  var sonQaBulgu = function (d) {', '\n  };');
  return new Function('gqDil', 'fqTaze', 'fqKayitli', 'fqOlcuSuz', fqg + '\n' + sqb + '\n  };\nreturn sonQaBulgu;')(() => dil, () => null,
    () => ({ bulgu: [[6, 'AI_PROVENANCE_CONFLICT', 'warning', 'w126'], [8, 'AI_CITATION_MISMATCH', 'warning', 'w1dw']] }), (d, z) => z);
};
test('L32a kayıtlı özet dalı gerekçe yerine "kayıtta tutulmaz" yazar ve işaretler; tam sonuç dalı modelin gerekçesini taşımaya devam eder', () => {
  assert.match(ink, /var k = fqKayitli\(d\); return k \? k\.bulgu\.map\(function \(z\) \{ return fqOlcuSuz\(d, \{ code: z\[1\], severity: z\[2\], slide: z\[0\], el: null, why: fqGerekceYok\(\), kayitli: true,/);
  assert.match(ink, /if \(r && r\.durum === 'tamam'\) return r\.bulgu\.map\(function \(z\) \{ return fqOlcuSuz\(d, \{ code: z\.code, severity: z\.severity, slide: z\.slide, el: null, why: z\.why,/);
});
test('L32b S04 @6/@8 yeniden açılış: TR/EN neden + çare yazılır, önem değişmez (P1 kalır), EN metinde Türkçe harf yok', () => {
  for (const dil of ['tr', 'en']) {
    const B = L32(ink, dil)({});
    assert.deepEqual(B.map((z) => z.code + '@' + z.slide + '@' + z.severity), ['AI_PROVENANCE_CONFLICT@6@warning', 'AI_CITATION_MISMATCH@8@warning'], 'önem kayıttaki gibi');
    for (const z of B) {
      assert.ok(z.kayitli === true && z.why.length > 30, dil + ': boş/kısa gerekçe');
      assert.match(z.why, dil === 'en' ? /not stored.*run the final check again/ : /kayıtta tutulmaz.*son denetimi yeniden çalıştır/, dil);
      if (dil === 'en') assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(z.why), z.why);
    }
  }
});
test('L32-M mutasyon: kayıtlı dalda boş gerekçe geri gelirse L32b koşulu düşer', () => {
  const mut = ink.split("why: fqGerekceYok(), kayitli: true,").join("why: '', kayitli: true,");
  assert.notEqual(mut, ink);
  const B = L32(mut, 'tr')({});
  assert.ok(!B.every((z) => z.why.length > 30 && /kayıtta tutulmaz/.test(z.why)), 'mutasyon yakalanmadı');
});

summary();
