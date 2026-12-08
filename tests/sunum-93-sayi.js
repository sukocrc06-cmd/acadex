/* ==========================================================================
   ACADEX — #93 SAYI · ÖLÇÜ · KAPSAM · DURUM (tests/sunum-93-sayi.js)

   NEDEN VAR (06.12.2026, canlı v92 "Türkiye'de Güneş Enerjisi ve Batarya Depolama Yatırımları", 12 asetat):
     - Asetat 5'in tek kritik bulgusu ("kurulu güç enerji birimiyle yazılmış", METRIC_SCOPE_CHANGED) YANLIŞ POZİTİFTİ: satır bir pil hücresi
       fabrikasının yıllık üretim kapasitesiydi ("…tesisin ilk etapta 500 MWh/yıl kapasite ile…"). Kural yalnız sözcüğe bakıyordu (kapasite +
       enerji birimi + depolama sözcüğü yok), kaynağa hiç bakmıyordu; aynı kural çekimli "kurulu gücü … MWh" gerçek hatasını KAÇIRIYORDU.
     - Asetat 4'te 33 GW'lık depolamalı üretim proje stoğu 2,1 GW'lık batarya depolama hedefiyle "üzerinde" diye kıyaslanıyordu (kapsam farklı);
       hiçbir kural söylemiyordu.
     - "beklenmektedir" tahmin sayılmıyordu; hedef değerin gerçekleşmiş gibi yazılması (ters yön) hiç denetlenmiyordu.
     - "21. yüzyıl" 21, "3. sırada" 3, "Adım 2:" 2 diye ölçü okunuyordu; "megavatlık", "megavat saat", "MWp", "MWe" birimsizdi.
   Senaryo kimlikleri görev sözleşmesindeki adlardır (A03, A04, A05, A09, A10); KAPSAM = farklı kapsamlı iki değerin kıyası.
   A–F: saf dilim (gerçek kaynak dilimleri; kural konuya özel değil) · M: mutasyon (kural bozulunca test düşer) · C: gerçek Chrome + üretim
   hattı (#93 Güneş fixture'ı; yoksa ATLANDI, geçti sayılmaz). Fixture SUNUCU YANITI TAKLİDİDİR (kaynak parçaları sentetik): bu testler
   denetim kurallarının davranışını kanıtlar, canlı üretim başarısını KANITLAMAZ.
   Çalıştırma:  node tests/sunum-93-sayi.js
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
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const kopya = (x) => JSON.parse(JSON.stringify(x));
const GUN = JSON.parse(read('tests/fixtures/sunum-93-gunes.json'));

/* ---------- dilimler ---------- */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_KRITIK = Function(ink.match(/  var QA_KRITIK = \{[^}]+\}/)[0] + ';return QA_KRITIK;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');      /* sayiSira + sayiKimlik + sayiDiz */
const ED = satir(ink, '  var ATIF_RE = ') + '\n' + satir(ink, '  var atifNo = function') + '\n' + cut(ink, '  var ED_GETIRI = ', '  var edP0 = ');      /* edFark */
const BUYUK = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  var QA_KRITIK = ');      /* bvBulgu, kbBulgu, bgBulgu ve yardımcıları */
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const KAD = ['bvKur', 'bvBulgu', 'kbBulgu', 'bgBulgu', 'bvSayilar', 'bvBirim', 'kbOlcu', 'kbDurum', 'edFark'];
const kur = (o) => { o = o || {}; return new Function('arr', 'txt', 'ICERIK', 'titleOf', 'deck', (o.sk || SK) + SA + ED + (o.buyuk || BUYUK) + ';return {' + KAD.join(',') + '};')(arr, txt, ICERIK, titleOf, null); };
const K = kur();
/* #50 (kanıt kontrolü) bağlamı: sayiCoz, idKimlik, idKarar, olcuKarsi */
const BVM = satir(ink, '  var bvM = function');
const KB49 = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB50 = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') + satir(ink, '  var bvK = function') + '\n' + BVM + '\n' + cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const kur50 = (ib) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB49 + (ib || IB50) + ';return { sayiCoz, sayiDiz, sayiKimlik, idKimlik, idKarar, kyHash, olcuKarsi };')(arr, txt, titleOf, { mark: 1 }, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t == null ? '' : t), {});
const C = kur50();
/* tek satırlık yardımcılar: onarımın sayı koruması, yoğunluk/ölçüm sayımı, uyarı adı, KPI */
const GP = ink.split('\n'), gpi = GP.findIndex((l) => l.startsWith('  var gpOlcumSay = function'));
const kurP = (sk) => new Function((sk || SK) + BVM + '\n' + cut(ink, '  var bvSayilar = function (t, kural) {', '  var bvBirim = ') + cut(ink, '  var vtSayi = function', '  var vtBaslik = ') + satir(ink, '  var ON_ATIF = ') + '\n' + satir(ink, '  var onSayilar = function') + '\n' +
  cut(ink, '  var onDegerler = function', '  var onTip = ') + satir(ink, '  var numKey = function') + '\n' + GP[gpi] + '\n' + GP[gpi + 1] + '\n' + satir(ink, '  var UY_SIRA = ') + '\n' + satir(ink, '  var uyTemiz = function') + '\n' + satir(ink, '  var uySayili = function') + '\n' +
  cut(ink, '  var SY_SAYI = ', '  var kararSabit = ') + '\nreturn { sayiDiz, sayiSira, bvSayilar, vtSayi, onSayilar, onDegerler, onSayiYeni, numKey, gpOlcumSay, uySayili, syKpi };')();
const P = kurP();

/* ---------- deste kurucular ---------- */
const kay = (L) => arr(L).map((m, i) => ({ sid: 'k' + (i + 1), n: i + 1, baslik: 'Kaynak ' + (i + 1), url: 'https://ornek.org/' + (i + 1), parca: [{ pid: 'p' + (i + 1), metin: m }] }));
const deste = (bas, satirlar, kaynaklar, o) => { o = o || {}; return { title: 'Deneme', lang: o.lang || 'tr', updated: Date.UTC(2026, 11, 6), kaynaklar: kay(kaynaklar), slides: [
  { id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }, { id: 'e0b', type: 't', text: 'Aralık 2026' }] },
  { id: 's2', lay: 'list', notes: o.not || '', els: [{ id: 'e1', type: 'h', text: bas }].concat(o.els || [{ id: 'e2', type: 'ul', text: satirlar.join('\n') }]) }] }; };
/* fixture asetatı (sunucu yanıtı) → iki sütunlu deste asetatı: başlık + (ara başlık + maddeler) × 2; metin fixture'dan birebir */
const fxAsetat = (re) => { const x = GUN.sunucu.slides.find((s) => re.test(s.title)); assert.ok(x, 'fixture asetatı yok: ' + re); const k = x.split || x.bullets.length;
  return [{ id: 'h', type: 'h', text: x.title }, { id: 't1', type: 't', text: arr(x.heads)[0] || '' }, { id: 'u1', type: 'ul', text: x.bullets.slice(0, k).join('\n') }, { id: 't2', type: 't', text: arr(x.heads)[1] || '' }, { id: 'u2', type: 'ul', text: x.bullets.slice(k).join('\n') }].filter((e) => e.text); };
const fxDeste = (re) => { const els = fxAsetat(re); return { title: GUN.sunucu.title, lang: 'tr', updated: Date.UTC(2026, 11, 6), kaynaklar: GUN.sunucu.sources.map((k) => ({ sid: 'k' + k.id, n: k.id, baslik: k.title, url: k.url, parca: arr(k.parca).map((p, j) => ({ pid: 'p' + k.id + '_' + j, metin: p.metin })) })),
  slides: [{ id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: GUN.sunucu.title }] }, { id: 's2', lay: 'two', notes: '', els: els }] }; };
const bul = (KK, d, ad) => { d = kopya(d); d.butunluk = KK.bvKur(''); const once = JSON.stringify(d), b = []; arr(ad || ['bvBulgu', 'kbBulgu', 'bgBulgu']).forEach((f) => KK[f](d, b)); assert.equal(JSON.stringify(d), once, 'denetim desteyi değiştirmez'); return b; };
const kodlar = (b) => b.map((z) => z.code + (z.why ? ': ' + z.why : ''));
const var_ = (b, kod, re) => b.some((z) => z.code === kod && (!re || re.test(String(z.why))));

/* ========== A03: canlı fabrika kapasitesi ========== */
const CANLI5 = "İlk kapasite: Polatlı'daki tesisin ilk etapta 500 MWh/yıl kapasite ile faaliyete geçirilmesi planlanmaktadır.";
test('A03 canlı Güneş asetat 5 (fixture metni + fixture kaynakları): pil hücresi fabrikasının "500 MWh/yıl" kapasitesi METRIC_SCOPE_CHANGED, UNIT_CHANGED ya da başka kritik bulgu üretmez', () => {
  assert.ok(GUN.sunucu.slides.some((s) => s.bullets.includes(CANLI5)), 'fixture canlı satırı taşıyor');
  assert.ok(GUN.sunucu.sources.length >= 3 && GUN.sunucu.sources.some((k) => arr(k.parca).length), 'kaynak parçası var (kural kaynaksız destede hiç çalışmaz: boş geçiş değil)');
  const b = bul(K, fxDeste(/Lityum İyon Batarya/), ['bvBulgu']);
  assert.ok(!var_(b, 'METRIC_SCOPE_CHANGED'), kodlar(b).join(' ; ')); assert.ok(!var_(b, 'UNIT_CHANGED'), kodlar(b).join(' ; '));
  assert.deepEqual(b.filter((z) => z.severity === 'error' || QA_KRITIK[z.code]).map((z) => z.code), [], 'kritik bulgu yok');
});
test('A03 kapasite + enerji birimi her zaman kurulu güç değildir: yıllık oran (MWh/yıl, per year, yıllık), imalat (fabrika, gigafactory, hücre), depolama (satırda / ara başlıkta / UZUN asetat başlığında) ve kaynağın aynı birimli yazımı bulgu vermez', () => {
  [['Hücre', ['The plant starts with a capacity of 500 MWh per year.']], ['Cells', ['The gigafactory will reach a capacity of 30 GWh by 2030.']], ['Santral', ['Santral yıllık 450 GWh kapasiteye sahip.']],
    ['Santral', ['Güneş santralinin kapasitesi 450 GWh/yıl.']], ['Tesis', ['Fabrikanın kapasitesi yılda 2 GWh pil hücresi.']], ['Fabrika', ['Güneş enerjisiyle çalışan fabrikanın kapasitesi 500 MWh.']],
    ['Depolama', ['Batarya depolama kapasitesi 7.500 MWh olarak planlanıyor']], ['Hibrit', ['Depolamalı rüzgâr santralinin kapasitesi 200 MWh.']],
    ['Türkiye Batarya Depolama Yatırımlarında Güncel Durum ve Hedefler Özeti', ['Güneş santraline bağlı sistemin kapasitesi 200 MWh.']],      /* başlık 9 sözcük: eski kural başlığa yalnız ≤6 sözcükte bakıyordu */
    ['Cells', ['The cell factory has an installed capacity of 500 MWh per year.']]].forEach(([bas, L]) => { const b = bul(K, deste(bas, L, ['Sektör raporu yayımlandı.']), ['bvBulgu']); assert.deepEqual(kodlar(b), [], bas + ' | ' + L[0]); });
  /* kaynak aynı değeri aynı enerji birimiyle veriyor: kaynağın kendi yazımı deste hatası sayılmaz; kaynak vermiyorsa aynı satır yakalanır */
  assert.deepEqual(kodlar(bul(K, deste('Santral', ['Güneş santralinin kapasitesi 450 MWh.'], ['Güneş santrali 450 MWh kapasitelidir.']), ['bvBulgu'])), []);
  assert.ok(var_(bul(K, deste('Santral', ['Güneş santralinin kapasitesi 450 MWh.'], ['Güneş santrali geçen yıl devreye alındı.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED', /enerji birimiyle/));
});

/* ========== A04: gerçek MW/MWh karışıklığı yakalanmaya devam eder ========== */
test('A04-detect güçlü kademe: "kurulu güç / kurulu gücü / installed capacity" + enerji birimi kritik bulgudur (çekimli "kurulu gücü" önce KAÇIYORDU); "megavat saat" yazımı da', () => {
  [['Rüzgâr', 'Rüzgâr santrallerinin kurulu gücü 25.000 MWh seviyesine ulaştı'], ['Rüzgâr', 'Kurulu güç 25.000 MWh seviyesine ulaştı'], ['Rüzgâr', 'Santralin kurulu gücünün 300 GWh olduğu açıklandı'],
    ['Wind', 'Installed wind capacity reached 25,000 MWh.'], ['Rüzgâr', 'Rüzgâr santrallerinin kurulu gücü 25.000 megavat saat oldu']].forEach(([bas, l]) => {
    const b = bul(K, deste(bas, [l], ['Sektör raporu yayımlandı.']), ['bvBulgu']); assert.ok(var_(b, 'METRIC_SCOPE_CHANGED', /kurulu güç enerji birimiyle/), l + ' → ' + kodlar(b).join(' ; '));
    assert.equal(b.find((z) => z.code === 'METRIC_SCOPE_CHANGED').severity, 'error', 'önem düşürülmedi'); assert.ok(QA_KRITIK.METRIC_SCOPE_CHANGED, 'yayın kapısında kritik');
  });
});
test('A04-detect genel kademe: elektrik üreten varlığın (GES, rüzgâr, wind farm) kapasitesi oransız enerji birimiyle yazılmışsa ve kaynak öyle yazmıyorsa yakalanır', () => {
  ['Karapınar GES kapasitesi 1.350 MWh olarak açıklandı.', "Türkiye'nin rüzgâr kapasitesi 12.000 MWh'ye ulaştı.", 'The wind farm has a capacity of 300 MWh.'].forEach((l) => {
    const b = bul(K, deste('Kapasite', [l], ['Sektör raporu yayımlandı.']), ['bvBulgu']); assert.ok(var_(b, 'METRIC_SCOPE_CHANGED', /enerji birimiyle/), l + ' → ' + kodlar(b).join(' ; ')); });
});
test('A04-detect UNIT_CHANGED ve ters dal değişmedi: kaynak MW ↔ deste MWh (iki yön), kaynak "MWh/yıl" ↔ deste MW, "megavatlık" ↔ kaynak MWh; "üretim … MW" hâlâ "üretim güç birimiyle"; depolama ve hedef kapasite tablosu temiz', () => {
  const u = (l, k) => bul(K, deste('Tesis', [l], [k]), ['bvBulgu']);
  assert.ok(var_(u('Tesis 500 MWh ile açılacak.', 'Tesis 500 MW gücünde olacak.'), 'UNIT_CHANGED', /500 MWh — kaynakta MW/));
  assert.ok(var_(u('Tesis 2 MW ile açılacak.', 'Tesis 2 MWh enerji depolayacak.'), 'UNIT_CHANGED', /2 MW — kaynakta MWh/));
  assert.ok(var_(u('Tesis 500 MW ile açılacak.', 'Tesis ilk etapta 500 MWh/yıl kapasiteyle faaliyete geçecek.'), 'UNIT_CHANGED', /kaynakta MWh/), 'fabrika kapasitesini güç birimine çevirmek hâlâ hata');
  assert.ok(var_(u('Tesis 500 megavatlık olacak.', 'Tesis 500 MWh enerji depolayacak.'), 'UNIT_CHANGED', /500 MW — kaynakta MWh/), '#93: "megavatlık" artık güç birimi (önce birimsizdi, hiç sınanmıyordu)');
  assert.deepEqual(kodlar(u('Tesis 500 MWh/yıl kapasiteyle açılacak.', 'Tesis ilk etapta 500 MWh/yıl kapasiteyle faaliyete geçecek.')), [], 'aynı birim: bulgu yok');
  assert.ok(var_(bul(K, deste('Üretim', ['Güneşten elektrik üretimi 20.398 MW olarak gerçekleşti'], ['Rapor.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED', /üretim güç birimiyle/));
  assert.deepEqual(kodlar(bul(K, deste('Depolama', ['Batarya depolama kurulu gücü 7.500 MWh', 'Pompaj depolamalı santrallerin kurulu gücü 1.200 MW'], ['Rapor.']), ['bvBulgu'])), []);
  const tablo = deste('2035 Hedef Kapasite', [], ['Rapor.'], { els: [{ id: 't', type: 'table', table: { headers: ['Yıl', 'Hedef kurulu güç', 'Açıklama'], rows: [['2025', '20.000 MW', 'yerli panel üretimi artıyor'], ['2035', '52.900 MW', 'yeni üretim tesisleri devrede']] } }] });
  assert.deepEqual(kodlar(bul(K, tablo, ['bvBulgu'])), [], '#92 C9 tablosu');
});
test('A04 ölçüm kimliği (F2): kbOlcu "kurulu güç"ü yalnız güçlü işaretle verir, yalın kapasite ayrı kapsamdır; edFark kapasite → üretim değişimini doğru adla söyler, kapasite ↔ kurulu güç eş anlamlı yeniden yazımı değişiklik saymaz', () => {
  assert.equal(K.kbOlcu('tesisin ilk etapta 500 MWh/yıl kapasite ile faaliyete geçirilmesi'), 'capacity'); assert.equal(K.kbOlcu('Rüzgâr santrallerinin kurulu gücü 25 GW'), 'installed_capacity');
  assert.equal(K.kbOlcu('installed capacity of 5 GW'), 'installed_capacity'); assert.equal(K.kbOlcu('pil hücresi üretimi 2 GWh'), 'generation'); assert.equal(K.kbOlcu('yüzey sıcaklığı 46 °C'), 'surface');
  const f = (e, y) => K.edFark(e, y, { mod: 'rich' }).filter((x) => x.kod === 'OLCU_DEGISTI');
  const d = f('Tesisin kapasitesi 500 MWh olarak açıklandı.', 'Tesisin üretimi 500 MWh olarak açıklandı.'); assert.equal(d.length, 1, JSON.stringify(d)); assert.match(d[0].neden, /kapasite ölçümü iken üretim/); assert.doesNotMatch(d[0].neden, /kurulu güç/, 'yalın kapasite "kurulu güç" diye adlandırılmaz');
  assert.equal(f('Santralin kapasitesi 500 MW olarak açıklandı.', 'Santralin kurulu gücü 500 MW olarak açıklandı.').length, 0, 'kapasite ↔ kurulu güç aynı aile');
  assert.equal(f('Santralin kurulu gücü 500 MW olarak açıklandı.', 'Santralin üretimi 500 MW olarak açıklandı.').length, 1, 'kurulu güç → üretim hâlâ değişiklik');
});

/* ========== A05: değerin durumu ========== */
const HEDEF_TR = 'Ulusal Enerji Planı 2030 için 2,1 GW batarya depolama kapasitesi hedefliyor.', HEDEF_EN = 'The national plan sets a target of 2.1 GW of battery storage capacity for 2030.';
test('A05 tahmin işareti (F3): "beklenmektedir / beklenmekte / öngörülmektedir" tahmindir (canlı 273,8 milyar satırı); "beklenti anketi" tahmin değildir', () => {
  const canli = GUN.sunucu.slides.find((s) => /Lityum İyon Batarya/.test(s.title)).bullets.find((b) => /273,8/.test(b)); assert.ok(canli);
  assert.equal(K.kbDurum(canli), 'forecast'); assert.equal(K.kbDurum('Kapasitenin 5 GW olması beklenmekte.'), 'forecast'); assert.equal(K.kbDurum('Talebin %12 artması öngörülmektedir.'), 'forecast');
  assert.equal(K.kbDurum('Beklenti anketi %40 gösterdi.'), '', 'ad biçimi tahmin işareti değil'); assert.equal(K.kbDurum('Kapasite 5 GW oldu.'), '');
});
test('A05 hedef değer gerçekleşmiş gibi sunulamaz (ters yön, TR + EN): kaynak aynı değeri aynı birimle YALNIZ hedef/tahmin diye veriyor, satır açık gerçekleşme yüklemi taşıyor → VALUE_STATUS_CHANGED (kritik)', () => {
  const tr = bul(K, deste('Depolama', ["Batarya depolama kapasitesi 2,1 GW'a ulaştı."], [HEDEF_TR]), ['kbBulgu']);
  assert.ok(var_(tr, 'VALUE_STATUS_CHANGED', /2,1 GW gerçekleşmiş diye yazılmış; kaynakta yalnız hedef\/tahmin/), kodlar(tr).join(' ; ')); assert.equal(tr[0].severity, 'error'); assert.equal(tr[0].slide, 2);
  const en = bul(K, deste('Storage', ['Battery storage capacity reached 2.1 GW.'], [HEDEF_EN], { lang: 'en' }), ['kbBulgu']);
  assert.ok(var_(en, 'VALUE_STATUS_CHANGED', /2\.1 GW is written as realised; the source gives it only as a target\/forecast/), kodlar(en).join(' ; '));
  const en2 = bul(K, deste('Storage', ['Battery storage capacity reached 2.1 GW.'], ['The 2.1 GW battery storage target is to be reached by 2030.'], { lang: 'en' }), ['kbBulgu']);
  assert.ok(var_(en2, 'VALUE_STATUS_CHANGED', /written as realised/), '"to be reached" kaynakta gerçekleşme değildir');
  /* kodun adı ve önerisi iki yönü de anlatır (önce yalnız "gerçekleşen → hedef" diyordu) */
  assert.match(ICERIK.VALUE_STATUS_CHANGED[1], /↔/); assert.match(ICERIK.VALUE_STATUS_CHANGED[2], /↔/); assert.equal(ICERIK.VALUE_STATUS_CHANGED[0], 'error');
});
test('A05 karşı örnekler: temkinli / koşullu / gelecek kipli / hedef diyen / başlığı hedef olan satır, yılları ayrık satır, kaynağın gerçekleşmeyi de andığı ya da değeri yalın andığı durum, başka birim → bulgu YOK', () => {
  const yok = (l, k, o) => { const b = bul(K, deste((o && o.bas) || 'Depolama', [l], k, o), ['kbBulgu']); assert.ok(!var_(b, 'VALUE_STATUS_CHANGED'), l + ' → ' + kodlar(b).join(' ; ')); };
  yok("Batarya depolama kapasitesi 2030'da 2,1 GW'a ulaşabilir.", [HEDEF_TR]); yok("Batarya depolama kapasitesinin 2,1 GW'a ulaşması hedefleniyor.", [HEDEF_TR]);
  yok("Batarya depolama kapasitesi 2,1 GW'a ulaştığında ithalat azalır.", [HEDEF_TR]); yok("Batarya depolama kapasitesi 2,1 GW'a ulaşmış olacak.", [HEDEF_TR]);
  yok("Batarya depolama kapasitesi 2,1 GW'a ulaştı.", [HEDEF_TR], { bas: '2030 Hedefleri' }); yok("Batarya depolama kapasitesi 2024'te 2,1 GW'a ulaştı.", [HEDEF_TR]);
  yok("Batarya depolama kapasitesi 2,1 GW'a ulaştı.", ['Plan 2030 için 2,1 GW batarya depolama kapasitesi hedefliyordu.', "Batarya depolama kapasitesi 2025'te 2,1 GW'a ulaştı."]);
  yok("Batarya depolama kapasitesi 2,1 GW'a ulaştı.", [HEDEF_TR, 'Batarya depolama kapasitesi 2,1 GW.']); yok("Batarya depolama kapasitesi 2,1 GWh'e ulaştı.", [HEDEF_TR]);
  yok('Battery storage capacity is expected to reach 2.1 GW.', [HEDEF_EN], { lang: 'en' }); yok('Battery storage capacity would have reached 2.1 GW under the plan.', [HEDEF_EN], { lang: 'en' });
  yok('If the plan holds, battery storage capacity reached 2.1 GW in the model run.', [HEDEF_EN], { lang: 'en' });
});
test('A05 ileri yön değişmedi: satır "hedef" diyor, kaynak aynı değer + birim + yıl için gerçekleşen diyor → VALUE_STATUS_CHANGED (eski gerekçe metniyle)', () => {
  const b = bul(K, deste('Güneş', ['2024 hedefi 19,6 GW güneş kurulu gücü.'], ["Güneş kurulu gücü 2024 yılında 19,6 GW'a ulaştı."]), ['kbBulgu']);
  assert.ok(var_(b, 'VALUE_STATUS_CHANGED', /19,6 GW hedef\/plan diye yazılmış; kaynakta 2024 için gerçekleşen/), kodlar(b).join(' ; '));
});

/* ========== KAPSAM: farklı kapsamlı iki değerin kıyası ========== */
test('KAPSAM canlı Güneş asetat 4 (fixture, iki sütun): "…33 GW\'lık depolamalı rüzgar ve güneş enerji proje stoğu…" + öteki sütunda "Bu kapasite, … 2,1 GW\'lık batarya depolama hedefinin oldukça üzerindedir" → CLAIM_SCOPE_TOO_BROAD (uyarı; mevcut kod)', () => {
  const d = fxDeste(/Lisanslı Depolamalı GES/), yazi = d.slides[1].els.map((e) => e.text).join('\n');
  assert.match(yazi, /33 GW'lık depolamalı rüzgar ve güneş enerji proje stoğu/); assert.match(yazi, /Bu kapasite, UEP 2030 hedefinde belirtilen toplam 2,1 GW'lık batarya depolama hedefinin oldukça üzerindedir/);
  const b = bul(K, d, ['bgBulgu']).filter((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD'); assert.equal(b.length, 1, JSON.stringify(b)); assert.equal(b[0].severity, 'warning'); assert.equal(b[0].slide, 2); assert.equal(b[0].el, 'u2', 'kıyaslayan maddenin öğesi');
  assert.match(b[0].why, /GW depolamalı üretim projelerinin santral gücü, 2,1 GW depolamanın kendi kapasitesi\/hedefi/);
  assert.ok(!QA_KRITIK.CLAIM_SCOPE_TOO_BROAD, 'uyarı: tek başına "hazır değil" yapmaz');
});
test('KAPSAM tek satır TR + EN ve gönderimli iki satır yakalanır; depolama ↔ depolama, olumsuz/"karşılaştırılamaz", farklı boyut (GW ↔ GWh), öncülü olmayan gönderim ve gönderimsiz ikinci satır bulgu vermez', () => {
  const k = (L, lang) => bul(K, deste('Stok', L, ['Rapor.'], { lang: lang }), ['bgBulgu']).filter((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD');
  const tr = k(["Önlisans almış 33 GW'lık depolamalı rüzgar ve güneş proje stoğu, 2,1 GW'lık batarya depolama hedefinin oldukça üzerindedir."]); assert.equal(tr.length, 1); assert.match(tr[0].why, /^33 GW depolamalı üretim/);
  const en = k(['The 33 GW pipeline of solar-plus-storage projects far exceeds the 2.1 GW battery storage target.'], 'en'); assert.equal(en.length, 1); assert.match(en[0].why, /^33 GW is the plant capacity of generation-with-storage projects, 2\.1 GW is a storage capacity\/target/);
  assert.equal(k(["Önlisans almış 33 GW'lık depolamalı güneş projesi var.", "Bu kapasite, 2,1 GW'lık batarya depolama hedefinin üzerindedir."]).length, 1, 'aynı asetatta gönderim');
  assert.equal(k(["Önlisans verilen 4 GW'lık batarya depolama kapasitesi, 2,1 GW'lık batarya depolama hedefinin üzerindedir."]).length, 0, 'benzer ↔ benzer');
  assert.equal(k(['The 4 GW of licensed battery storage exceeds the 2.1 GW battery storage target.'], 'en').length, 0);
  assert.equal(k(["33 GW'lık depolamalı güneş proje stoğu ile 2,1 GW'lık batarya depolama hedefi doğrudan karşılaştırılamaz; ilki santral gücüdür."]).length, 0);
  assert.equal(k(["33 GW'lık depolamalı güneş proje stoğu, 7,5 GWh'lik batarya depolama hedefinin üzerindedir."]).length, 0, 'boyut farklı: bu kuralın işi değil');
  assert.equal(k(['Rüzgâr kurulu gücü 12 GW oldu.', "Bu kapasite, 2,1 GW'lık batarya depolama hedefinin üzerindedir."]).length, 0, 'öncül depolamalı üretim değil');
  assert.equal(k(["Önlisans almış 33 GW'lık depolamalı güneş projesi var.", "Ulusal plan 2,1 GW'lık batarya depolama hedefinin üzerinde bir büyüme öngörmüyor."]).length, 0, 'gönderim yok: iki ayrı olgu');
});

/* ========== A09 / A10: sayı sınıflandırması ========== */
const sayilar = (t) => ({ diz: P.sayiDiz(t).map((x) => x.ham), coz: C.sayiCoz(t).filter((o) => o.tur !== 'tarih' && o.tur !== 'yil').map((o) => (o.deger != null ? o.deger : o.alt + '..' + o.ust)), bv: P.bvSayilar(t).filter((x) => !x.yil).map((x) => x.v), on: P.onSayilar(t), deger: P.onDegerler(t).map((o) => o[0]), gp: P.gpOlcumSay(t), uy: P.uySayili(t) });
const olcuYok = (t) => { const s = sayilar(t); assert.deepEqual([s.diz, s.coz, s.bv, s.on, s.deger, s.gp, s.uy], [[], [], [], [], [], 0, false], t + ' → ' + JSON.stringify(s)); };
test('A09 yüzyıl, sıra, adım/bölüm etiketi, liste ve gündem numarası, atıf ölçülmüş değer değildir: ortak ayrıştırıcıların HEPSİNDE (sayiDiz, sayiCoz, bvSayilar, onarımın sayı koruması, ölçüm sayımı, "doğrulanmamış sayı" adı) boş', () => {
  ['14. yüzyıl ve XIV. yüzyıl', "21'inci yüzyılda başladı", 'the 21st century', '21st-century skills', 'Türkiye 3. sırada yer aldı', "Avrupa'nın 2. en büyük pazarı", "3'üncü büyük üretici", 'the 2nd largest market',
    'Adım 2: Lisans başvurusu', 'Step 3: apply for the licence', 'Bölüm 4', 'Aşama 1 – Fizibilite', "Tablo 2'de gösterildiği gibi", '1. Giriş', '2) Yöntem', '(3) Bulgular', '01 Giriş 02 Yöntem 03 Bulgular', 'Kaynak [1, 3, 6] ve [2–4]'].forEach(olcuYok);
  /* çok satırlı liste: numara yalnız SATIR BAŞINDA liste numarasıdır (uySayili tek satır alır: burada sınanmaz) */
  const L = sayilar('1. Giriş\n2. Yöntem\n3) Bulgular'); assert.deepEqual([L.diz, L.coz, L.bv, L.on, L.gp], [[], [], [], [], 0], JSON.stringify(L));
});
test('A09 ölçü olgusu kaybolmaz: aynı satırdaki gerçek değer okunur; benzer görünen ölçüler ("2 yüzyıl sürdü", "her bölüm 4 kişi", "toplam 12. Sonra…", "%05", "09:30", "Faz 3 çalışmasında 300 hasta") ölçü kalır', () => {
  assert.deepEqual(sayilar('21. yüzyılda 3 ülke öne çıktı').bv, [3]); assert.deepEqual(sayilar('Türkiye 12 GW ile 3. sırada').bv, [12]); assert.deepEqual(sayilar('Adım 2: Lisans başvurusu 45 gün sürer').bv, [45]);
  assert.deepEqual(sayilar('the 2nd largest market with 40 GW').bv, [40]); assert.deepEqual(sayilar('1. Giriş\n2. Yöntem 12 hasta').bv, [12]); assert.deepEqual(sayilar('Kaynak [1, 3, 6] ve 273,8 milyar').bv, [273.8]);
  assert.deepEqual(sayilar('2 yüzyıl sürdü').bv, [2], 'süre: iki yüzyıl'); assert.deepEqual(sayilar('her bölüm 4 kişiden oluşur').bv, [4]); assert.deepEqual(sayilar('toplam 12. Sonra 5 kişi geldi').bv, [12, 5], 'cümle sonu noktası sıra değil');
  assert.deepEqual(sayilar('Pay %05 oldu').bv, [5]); assert.deepEqual(sayilar('Saat 09:30').bv, [9, 30]); assert.deepEqual(sayilar('Faz 3 çalışmasında 300 hasta').bv, [3, 300], 'etiket noktalaması yok: belirsiz, ölçü kalır');
  /* cümle sonu noktası + büyük harf sıra eki değildir; oran önekli sayı her zaman ölçüdür; başlık düzeni ("3. Büyük") belirsiz: ölçü kalır (önceki davranış) */
  assert.deepEqual(sayilar('toplam 12. Büyük şirketler arttı').bv, [12]); assert.deepEqual(sayilar('toplam 12. En büyük pay sanayide').bv, [12]); assert.deepEqual(sayilar('Pay %5. büyük şirketler arttı').bv, [5]); assert.deepEqual(sayilar('Dünyanın 3. Büyük Ekonomisi').bv, [3]);
  assert.equal(P.uySayili('Adım 2: Kurulu güç 40 GW oldu'), true); assert.equal(P.uySayili('2023 yılında kuruldu'), true, 'yıl sayı iddiası kalır');
});
test('A09 sıra ve yüzyıl OLGUDUR, ölçü değil kimliktir: "3. sırada" ↔ "5. sırada", "21." ↔ "20. yüzyıl", "2nd" ↔ "3rd" kaynağı desteklemez; aynısı destekler; etiket/liste numarası kimliğe girmez', () => {
  assert.deepEqual(C.idKimlik('Türkiye 12 GW ile 3. sırada yer aldı'), ['3']); assert.deepEqual(C.idKimlik('21. yüzyılda kapasite 40 GW oldu'), ['21']); assert.deepEqual(C.idKimlik('the 2nd largest market'), ['2nd']);
  assert.deepEqual(C.idKimlik('Adım 2: Başvuru 45 gün sürer'), []); assert.deepEqual(C.idKimlik('01 Giriş 02 Yöntem'), []);
  const sec = (ps) => ({ parcalar: ps.map((m, i) => { const sid = 'w' + C.kyHash('kaynak' + i); return { sid, pid: 'p' + C.kyHash(sid + '|' + m), metin: m, tur: 'web' }; }), tam: true });
  const kr = (m, p) => C.idKarar(m, sec([p])).durum;
  assert.equal(kr('Türkiye 12 GW ile 3. sırada yer aldı.', 'Türkiye 12 GW ile 3. sırada yer aldı.'), 'supported'); assert.notEqual(kr('Türkiye 12 GW ile 3. sırada yer aldı.', 'Türkiye 12 GW ile 5. sırada yer aldı.'), 'supported');
  assert.equal(kr('21. yüzyılda kapasite 40 GW oldu.', '21. yüzyılda kapasite 40 GW oldu.'), 'supported'); assert.notEqual(kr('21. yüzyılda kapasite 40 GW oldu.', '20. yüzyılda kapasite 40 GW oldu.'), 'supported');
  assert.equal(kr('It is the 2nd largest market with 40 GW.', 'It is the 2nd largest market with 40 GW.'), 'supported'); assert.notEqual(kr('It is the 2nd largest market with 40 GW.', 'It is the 3rd largest market with 40 GW.'), 'supported');
  assert.equal(kr('Adım 2: Başvuru 45 gün sürer.', 'Başvuru 45 gün sürer.'), 'supported', 'adım etiketi kaynakta aranmaz (önce 2 "eksik sayı"ydı)');
});
test('A09 onarımın sayı koruması: adım etiketi eklemek/çıkarmak "yeni sayı / kayıp sayı" değildir; gerçek değer değişikliği hâlâ yeni sayıdır', () => {
  assert.equal(P.onSayiYeni('Adım 1: Başvuru 45 gün sürer', 'Başvuru 45 gün sürer'), false); assert.deepEqual(P.onSayilar('Adım 2: Başvuru 45 gün sürer'), ['45']);
  assert.equal(P.onSayiYeni('21. yüzyılda başvuru 45 gün sürer', 'Başvuru 45 gün sürer'), false, 'yüzyıl ölçü değil (kimlik denetimi ayrıca yakalar)');
  assert.equal(P.onSayiYeni('Başvuru 60 gün sürer', 'Adım 2: Başvuru 45 gün sürer'), true); assert.equal(P.onSayiYeni('Başvuru 45 gün ve 3 belge ister', 'Başvuru 45 gün sürer'), true);
});
test('A09 kapak tarihi ("Aralık 2026") tarihtir: ölçüm sayımına, ölçü listesine ve KPI\'ya girmez; kapak asetatı sayı kurallarınca denetlenmez', () => {
  assert.equal(P.gpOlcumSay('Aralık 2026'), 0); assert.deepEqual(C.sayiCoz('Aralık 2026').map((o) => o.tur), ['tarih']); assert.deepEqual(P.bvSayilar('Aralık 2026').map((x) => x.yil), [true]); assert.equal(P.syKpi('Aralık 2026'), null);
  assert.equal(P.syKpi('21. yüzyılda enerji dönüşümü'), null); assert.equal(P.syKpi('Türkiye 3. sırada yer aldı'), null); assert.equal(P.syKpi('Kurulu güç: 40 GW').value, '40 GW', 'gerçek gösterge KPI olur');
  assert.deepEqual(kodlar(bul(K, deste('İçerik', ['Kurulu güç artıyor.'], ["Aralık 2026 hedefi 5 GW'tır."]))), [], 'kapaktaki "Aralık 2026" hiçbir sayı bulgusu üretmez');
});
test('A10 birimler doğru boyutla tanınır: megavatlık / megavata / MWp / MWe / megawatts → güç; megavat saat / megawatt-hours / kilowatt-hour → enerji; iddia denetimi güç ile enerjiyi eşlemez', () => {
  const boy = (t) => C.sayiCoz(t).map((o) => [o.deger, o.boyut, o.carpan]);
  [['500 megavatlık santral', 1e6], ['500 megavata ulaştı', 1e6], ['500 MWp', 1e6], ['500 MWe', 1e6], ['500 megawatts', 1e6], ['500 gigavatlık', 1e9], ['500 kWp', 1e3]].forEach(([t, c]) => assert.deepEqual(boy(t), [[500, 'guc', c]], t));
  [['500 megavat saat', 1e6], ['500 megawatt-hours', 1e6], ['500 megawatt hours', 1e6], ['500 kilowatt-hour', 1e3], ['500 gigavat saatlik', 1e9]].forEach(([t, c]) => assert.deepEqual(boy(t), [[500, 'enerji', c]], t));
  const br = (t) => { const x = K.bvSayilar(t)[0]; return K.bvBirim(t, x); };
  assert.equal(br('500 megavatlık santral'), 'MW'); assert.equal(br('500 megavata ulaştı'), 'MW'); assert.equal(br('500 MWe'), 'MW'); assert.equal(br('500 MWp'), 'MWp'); assert.equal(br('500 megavat saat'), 'MWh'); assert.equal(br('500 megawatt-hours'), 'MWh'); assert.equal(br('500 kilowatt-hours'), 'kWh'); assert.equal(br("33 GW'lık"), 'GW');
  const sec = (p) => ({ parcalar: [{ sid: 'w1', pid: 'p' + C.kyHash('w1|' + p), metin: p, tur: 'web' }], tam: true });
  assert.equal(C.idKarar('Santral 500 megavatlık.', sec('Santral 500 MW gücündedir.')).durum, 'supported'); assert.notEqual(C.idKarar('Santral 500 megavatlık.', sec('Santral 500 MWh enerji depolar.')).durum, 'supported', 'önce birimsiz 500 = 500 MWh sayılabiliyordu');
  assert.equal(C.idKarar('Tesis 0,5 GWh kapasiteli.', sec('Tesis 500 megavat saat kapasitelidir.')).durum, 'supported', 'aynı boyutta çevrim');
});
test('A10 TR/EN ondalık ve binlik: 273,8 = 273.8; "1.234" tek başına BELİRSİZ (tahmin edilmez); 1,234.5 ve 1.234,5 kesin; %17,5 = 17.5%; aralık tek ölçü; "yaklaşık" yalnız açık yaklaşıklıkta pay tanır', () => {
  assert.equal(C.sayiCoz('273,8 milyar dolar')[0].deger, 273.8); assert.equal(C.sayiCoz('$273.8 billion')[0].deger, 273.8); assert.equal(C.olcuKarsi(C.sayiCoz('273,8 milyar dolar')[0], C.sayiCoz('273.8 billion dollars')[0]), 'esit');
  const b = C.sayiCoz('1.234 MW')[0]; assert.equal(b.belirsiz, 1); assert.deepEqual(b.adaylar, [1234, 1.234]); assert.equal(b.deger, undefined); assert.deepEqual([P.vtSayi('1.234').v, P.vtSayi('1.234').belirsiz], [null, 1], 'veri modeli de tahmin etmez');
  assert.equal(C.sayiCoz('1,234.5 MW')[0].deger, 1234.5); assert.equal(C.sayiCoz('1.234,5 MW')[0].deger, 1234.5); assert.deepEqual(P.bvSayilar('1,234.5 ve 1.234,5').map((x) => x.v), [1234.5, 1234.5]);
  assert.equal(C.olcuKarsi(C.sayiCoz('%17,5')[0], C.sayiCoz('17.5%')[0]), 'esit'); assert.deepEqual(P.onDegerler('%17,5')[0], P.onDegerler('17.5%')[0]);
  const r = C.sayiCoz('5-10 MW')[0]; assert.deepEqual([r.alt, r.ust, r.boyut], [5, 10, 'guc']); const r2 = C.sayiCoz('%15 – %17')[0]; assert.deepEqual([r2.tur, r2.alt, r2.ust], ['yuzde', 15, 17]);
  const sec = (p) => ({ parcalar: [{ sid: 'w1', pid: 'p' + C.kyHash('w1|' + p), metin: p, tur: 'web' }], tam: true });
  assert.equal(C.sayiCoz('yaklaşık 33 GW')[0].yaklasik, 1); assert.equal(C.idKarar('Yaklaşık 33 GW stok var.', sec('Stok 32,4 GW.')).durum, 'supported'); assert.notEqual(C.idKarar('Stok 33 GW.', sec('Stok 32,4 GW.')).durum, 'supported', 'kesin iddia yaklaşık eşleşmeyle desteklenmez');
});

/* ========== M: mutasyon (kural bozulunca ilgili test düşmeli) ========== */
test('M1 A03 mutasyonu: iki kademeli koşul eski sözcük kuralına çevrilince canlı fabrika satırı yeniden kritik bulgu üretir (testin canlı hatayı gerçekten yakaladığının kanıtı)', () => {
  const eski = kur({ buyuk: degis(BUYUK, [["if (BV_KURULU.test(z.t) ? !BV_DEPO.test(z.c) && !(kYil && kIma)\n            : BV_KAP.test(z.t) && (BV_SANTRAL.test(z.t) || BV_SANTRAL_K.test(z.t)) && !kYil && !kIma && !BV_DEPO.test(z.c + ' ' + z.bas) && !kKay())", 'if (BV_KAP.test(z.t) && !BV_DEPO.test(z.c))']]) });
  const b = bul(eski, fxDeste(/Lityum İyon Batarya/), ['bvBulgu']); assert.ok(var_(b, 'METRIC_SCOPE_CHANGED', /kurulu güç enerji birimiyle yazılmış/), 'eski kural canlı yanlış pozitifi üretiyor: ' + kodlar(b).join(' ; '));
  assert.ok(!var_(bul(eski, deste('Rüzgâr', ['Rüzgâr santrallerinin kurulu gücü 25.000 MWh seviyesine ulaştı'], ['Rapor.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED'), 'eski kural çekimli "kurulu gücü"nü kaçırıyordu');
});
test('M2 A03/A04 mutasyonları: yıllık oran koşulu kalkınca "450 GWh/yıl" santral satırı; güçlü işaret eski /kurulu güç/ olunca çekimli biçim kaçar', () => {
  const oransiz = kur({ buyuk: degis(BUYUK, [['(BV_SANTRAL.test(z.t) || BV_SANTRAL_K.test(z.t)) && !kYil && !kIma', '(BV_SANTRAL.test(z.t) || BV_SANTRAL_K.test(z.t)) && !kIma']]) });
  assert.ok(var_(bul(oransiz, deste('Santral', ['Güneş santralinin kapasitesi 450 GWh/yıl.'], ['Rapor.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED'));
  const yumusamasiz = kur({ buyuk: degis(BUYUK, [['var BV_KURULU = /kurulu\\s+g[üu][çc]|', 'var BV_KURULU = /kurulu güç|']]) });
  assert.ok(!var_(bul(yumusamasiz, deste('Şebeke', ['Şebekenin kurulu gücü 25.000 MWh seviyesine ulaştı'], ['Rapor.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED'));
  assert.ok(var_(bul(K, deste('Şebeke', ['Şebekenin kurulu gücü 25.000 MWh seviyesine ulaştı'], ['Rapor.']), ['bvBulgu']), 'METRIC_SCOPE_CHANGED'), 'gerçek kural yakalar (üreten varlık adı olmadan da: güçlü kademe)');
});
test('M3 A05 mutasyonu: ters yön çağrısı kalkınca hedefin gerçekleşmiş diye yazılması yeniden görünmez olur; KAPSAM mutasyonu: olumsuzluk kapısı kalkınca "karşılaştırılamaz" diyen satır bulgu alır', () => {
  const terssiz = kur({ buyuk: degis(BUYUK, [['      if (KB_GERCEK.test(metin)) durumTers(n, el, metin, ctx, birimYedek, z, s);', '']]) });
  assert.ok(!var_(bul(terssiz, deste('Depolama', ["Batarya depolama kapasitesi 2,1 GW'a ulaştı."], [HEDEF_TR]), ['kbBulgu']), 'VALUE_STATUS_CHANGED'));
  const kapisiz = kur({ buyuk: degis(BUYUK, [['if (BG_KIYAS.test(t) && !BG_KIYAS_YOK.test(t) && ', 'if (BG_KIYAS.test(t) && ']]) });
  assert.ok(var_(bul(kapisiz, deste('Stok', ["33 GW'lık depolamalı güneş proje stoğu ile 2,1 GW'lık batarya depolama hedefi doğrudan karşılaştırılamaz; hedefin üzerinde demek yanıltıcıdır."], ['Rapor.']), ['bgBulgu']), 'CLAIM_SCOPE_TOO_BROAD'));
  assert.ok(!var_(bul(K, deste('Stok', ["33 GW'lık depolamalı güneş proje stoğu ile 2,1 GW'lık batarya depolama hedefi doğrudan karşılaştırılamaz; hedefin üzerinde demek yanıltıcıdır."], ['Rapor.']), ['bgBulgu']), 'CLAIM_SCOPE_TOO_BROAD'));
});
test('M4 A09 mutasyonu: ortak yerdeki sıra/yüzyıl kuralı kalkınca "21. yüzyıl" yine 21, "3. sırada" yine 3 okunur (üç ayrıştırıcıda birden)', () => {
  const M = [['    if (sayiSira(s, a, b, ham)) return true;      /* #93 §5 */\n', '']], Pm = kurP(degis(SK, M)), Cm = kur50(degis(IB50, M));
  assert.deepEqual(Pm.sayiDiz('21. yüzyılda Türkiye 3. sırada').map((x) => x.ham), ['21', '3']); assert.deepEqual(Pm.bvSayilar('21. yüzyılda Türkiye 3. sırada').map((x) => x.v), [21, 3]); assert.deepEqual(Cm.sayiCoz('21. yüzyılda Türkiye 3. sırada').map((o) => o.deger), [21, 3]);
  assert.deepEqual(P.sayiDiz('21. yüzyılda Türkiye 3. sırada'), []); assert.deepEqual(C.sayiCoz('21. yüzyılda Türkiye 3. sırada'), []);
});

/* ========== C: gerçek Chrome + üretim hattı (#93 Güneş fixture'ı) ========== */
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
  Qp('[data-pl-go]').click(); await bekle(1500);
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  R.n = X.ic('deck.slides.length'); R.kaynak = X.ic('arr(deck.kaynaklar).reduce(function (a, k) { return a + arr(k.parca).length; }, 0)');
  R.sl = X.ic("deck.slides.map(function (s) { return { t: titleOf(s), metin: s.els.map(function (e) { return e.text || ''; }).join('\\\\n') }; })");
  R.qa = X.ic("qaListe(deck).bulgu.map(function (x) { return { code: x.code, sev: x.severity, s: x.slideIndex, why: [].concat(x.why || []).join(' | ') }; })");
  `;
    const html = sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
    const f = path.join(W, 'c93sayi.html'); fs.writeFileSync(f, html);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m || !m[1].trim()) return rej(new Error('diag yok ya da boş (sayfa betiği tamamlanmadı)'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});

if (!CHROME) { console.log('  ATLANDI  C1–C2 (gerçek Chrome + üretim hattı): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else (async () => {
  let R = null, RE = null;
  const no = (X, re) => X.sl.findIndex((s) => re.test(s.t));
  await test('C1 A03 üretim hattı (fixture → kurgu → basım → qaListe): 12 asetat; "Lityum İyon Batarya…" asetatında 500 MWh/yıl satırı duruyor ve METRIC_SCOPE_CHANGED / UNIT_CHANGED yok; depolamalı stok ↔ depolama hedefi kıyası CLAIM_SCOPE_TOO_BROAD alıyor', async () => {
    R = await kos(GUN);
    assert.equal(R.n, GUN.beklenen.asetat, 'asetat sayısı sözleşmesi'); assert.ok(R.kaynak > 0, 'deste kaynak parçası taşıyor');
    const i5 = no(R, /Lityum İyon Batarya/), i4 = no(R, /Lisanslı Depolamalı GES/); assert.ok(i5 > 0 && i4 > 0, JSON.stringify(R.sl.map((s) => s.t)));
    assert.ok(R.sl[i5].metin.includes('500 MWh/yıl kapasite'), 'canlı satır basıldı: ' + R.sl[i5].metin);
    const q5 = R.qa.filter((x) => x.s === i5); assert.ok(!q5.some((x) => x.code === 'METRIC_SCOPE_CHANGED' || x.code === 'UNIT_CHANGED'), JSON.stringify(q5));
    assert.ok(!R.qa.some((x) => x.code === 'METRIC_SCOPE_CHANGED'), 'destede ölçüm kapsamı yanlış pozitifi yok: ' + JSON.stringify(R.qa.filter((x) => x.code === 'METRIC_SCOPE_CHANGED')));
    const k4 = R.qa.filter((x) => x.s === i4 && x.code === 'CLAIM_SCOPE_TOO_BROAD'); assert.equal(k4.length, 1, JSON.stringify(R.qa.filter((x) => x.s === i4))); assert.equal(k4[0].sev, 'warning'); assert.match(k4[0].why, /2,1 GW depolamanın kendi kapasitesi\/hedefi/);
  });
  await test('C2 A03 mutasyonu aynı hatta: eski sözcük kuralıyla aynı fixture canlıdaki kritik bulguyu ("kurulu güç enerji birimiyle yazılmış", asetat 5) yeniden üretir', async () => {
    const eskiInk = degis(ink, [["if (BV_KURULU.test(z.t) ? !BV_DEPO.test(z.c) && !(kYil && kIma)\n            : BV_KAP.test(z.t) && (BV_SANTRAL.test(z.t) || BV_SANTRAL_K.test(z.t)) && !kYil && !kIma && !BV_DEPO.test(z.c + ' ' + z.bas) && !kKay())", 'if (BV_KAP.test(z.t) && !BV_DEPO.test(z.c))']]);
    RE = await kos(GUN, { ink: eskiInk }); const i5 = no(RE, /Lityum İyon Batarya/);
    const q = RE.qa.filter((x) => x.s === i5 && x.code === 'METRIC_SCOPE_CHANGED'); assert.equal(q.length, 1, JSON.stringify(RE.qa.filter((x) => x.s === i5))); assert.equal(q[0].sev, 'error'); assert.match(q[0].why, /kurulu güç enerji birimiyle yazılmış/);
  });
  summary();
})().catch((e) => { console.error(e); process.exit(1); });
