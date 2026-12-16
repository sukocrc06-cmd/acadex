/* ==========================================================================
   ACADEX — #93 KALAN K6: NOT META-İDDİASI · ESER KÜNYESİ · ALT ŞERİT · ÇİFT NUMARA (tests/sunum-93-icerik.js)

   NEDEN VAR (07.12.2026): canlı v93 destelerinde (Rönesans, Güneş, Medical) kalan beş içerik/çıktı kusuru. Her düzeltme yerinde
   "#93 kalan" işareti taşır. Bu dosya her madde için (1) canlı kusurun girdisini, (2) doğru davranışın karşı örneklerini,
   (3) düzeltme metni bellekteki kopyada geri alınınca aynı testin düştüğünü (mutasyon) tutar.
     K6-1 Notta kaynak meta-iddiası: "Bu sunum, 2015 akademik kaynakları temel alınarak hazırlanmıştır." (altı kaynağın hiçbiri tarihli değil,
          yarıdan azı akademik) ve "… 2026 yılı itibarıyla güncel durumu yansıtmaktadır." (en yeni kaynak 2025). İstemci ndBulgu (f) →
          NOTES_UNSUPPORTED_CLAIM (mevcut kod, uyarı/P1); ndOnar yeni basımda cümleyi nottan çıkarır. Sunucu: yalnız Gemini YZ_DOGRULUK NOTES satırı
          (Groq istemi token-nötr). Deterministik kurucu bu cümleyi yazmıyor (kapak/gündem/kaynakça/kapanış/kcNotMetni/ndOnar yedeği: grep).
     K6-2 Commons 2B eser kopyasının künyesi "Fotoğraf: Sandro Botticelli" yazıyordu (Artist = ressam). Sunucu eserMi (yalnız dosyanın kendi künyesi:
          kamu malı + 2B eser kategorisi/PD-Art ya da 1839 öncesi yapım yılı) → p.eser; istemci credText "Eser:"/"Artwork:". Lisans/kaynak aynı.
          Künye satırını içerikten ayıran altı tanıyıcı "Eser:/Artwork: … Wikimedia Commons" satırını da künye sayar.
     K6-3 Rönesans 9 (tablo + "Kaynak:" açıklaması) ve 11 (kaynakça) alt şeridinde deste adı yok: KASITLI (temaAlt 25.11.2026: 504'ün altına inen
          öğe 70–710 bandına giriyorsa deste adı basılmaz, numara + plaka kalır; PPTX ve PDF aynı temaAlt). Kod değişmedi; bu dosya kuralı canlı
          geometriyle belgeler.
     K6-4 PDF'te ğ/ş/İ: kod değişmedi (raporda tek gerçek Chrome baskısı + pdffonts kanıtı). Bu dosyada test yok.
     K6-5 Medical 9 "01 … Step 1:": kendi sıra numarasını çizen VARY.list çeşitleri (1/2/8/10/12) maddenin baştaki aynı sıra işaretini yinelemez
          (siraSade/siraOn); kaldırılan önek öğede siraOn olarak durur, slaytMaddeleri onu geri koyar (düzen değişince kaybolmaz).
   #93 kalan-2 (08.12.2026, bağımsız denetimin kalan bulguları; düzeltmeler "#93 kalan-2" işaretli):
     RB-04 K6-1 veri yılı yayın yılı değildir: "2023 yılı verilerine dayanır" + 2024'te yayımlanmış kaynak bulgu değildir (ND_MY'den veri/data
          çıktı; "tarihli/yayımlanan/published" nitelikli veri yayın yılı kalır). Veri yılı (ND_MV) yalnız bütün kaynaklar tarihliyken ve en yeni
          kaynaktan sonraysa desteklenmez (IC-1g).
     RA-03/RB-01 K6-5 siraSade: "n." ardından sıra sayısı alan ad ("1. çeyrekte", "2. yılda", "1. Dünya Savaşı") anlamlı sıra sayısıdır, önek
          düşmez; düşen önekli kısa maddede üretim uyarısı ve iddia kaydı çizilen öğeye siraOn ile bağlanır (≥12 harf eşiği yüzünden sarı işaret,
          UNVERIFIED_NUMBERS ve kanıt kontrolü o satırda çalışmıyordu); karışık harfli ilk sözcük ("eGFR", "pH", "iPhone") büyük harfe çevrilmez (IC-5f).
   Senaryo kimlikleri: IC-<madde><harf>; "-M" mutasyon.

   NE SINAMAZ: saf Node dilimleri (ağ, model, Chrome YOK). Commons künyeleri temsili extmetadata'dır (canlı çağrı yok); 93 fixture'ları canlı
   v93 yanıtından geri kurulmuş SENTETİK pasajlı yanıtlardır: kuralın davranışını kanıtlar, canlı üretim başarısını KANITLAMAZ.
   Çalıştırma:  node tests/sunum-93-icerik.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const SRV = readSource(SRV_PATH);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (x == null ? '' : String(x).trim());

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ======================= K6-1: notta kaynak meta-iddiası ======================= */
/* düzenek: tests/sunum-81-not.js kur() + #49/#50/#52 blokları (kkKalite gerçek); kaynak parametreli (mutasyon) */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const CV = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi') + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const ndKur = (src, kal = true) => {
  const ND = cut(src, '  /* ---------- #79 L-11 NOT', '  /* #81-R1 not son */');
  const KAL = cut(src, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */') + cut(src, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */') +
    cut(src, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
  return new Function('arr', 'txt', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'kunyeSahibi', 'DECOR',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + (kal ? satir(src, '  var kaynakSatir = function') + '\n' + KAL : '') + satir(src, '  var ATIF_KAYNAK = ') + '\n' + cut(src, '  var QA_KRITIK = ', ' };\n') + ' };\n' +
    cut(src, '  var hataTuru = function (e) {', '  var outlineNo = 0') + cut(src, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut(src, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') +
    cut(src, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') + cut(src, '  var YK_P1 = {', '  var ykBtn = null;') + ND + ';return {bvKur,ndKur,ndBulgu,ndOnar,ndMeta:typeof ndMeta==="function"?ndMeta:null,kkKalite:typeof kkKalite==="function"?kkKalite:null,YK_P1};')(
    arr, txt, ICERIK, titleOf, CV.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {}, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t == null ? '' : t), () => null, {});
};
const F_CAGRI = "      if (KQ) NC.forEach(function (c) { var w = ndMeta(c, KQ, en); if (w) add('NOTES_UNSUPPORTED_CLAIM', n, null, w, 1, c); });\n";
const ND1 = ndKur(ink), ND0 = ndKur(degis(ink, [[F_CAGRI, '']]));      /* ND0 = (f) çağrısı yok (M1) */
/* 93 fixture → deste: kaynak türü web/wiki, tarih sunucunun date alanı; cover + 8 içerik asetatı (canlı 10. asetat = @9) */
const deste = (ad) => {
  const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-93-' + ad + '.json'), 'utf8')), S = F.sunucu;
  const kaynaklar = S.sources.map((x, i) => ({ sid: 'w' + i, n: i + 1, tur: /wikipedia\.org/.test(x.url) ? 'wiki' : 'web', baslik: x.title, url: x.url, site: x.site, tarih: x.date, apa: x.apa, erisim: '',
    parca: (x.parca || []).map((p, j) => ({ pid: 'p' + i + j, metin: p.metin, yer: null, tur: 'pasaj' })) }));
  const slides = [{ lay: 'cover', els: [{ id: 'h0', type: 'h', text: S.title }] }].concat(S.slides.map((s, i) => ({ lay: 'list', notes: s.notes, src: [], els: [{ id: 'h' + i, type: 'h', text: s.title }, { id: 't' + i, type: 'ul', text: (s.bullets || []).join('\n') }] })));
  return { lang: F.dil, title: S.title, butunluk: {}, kaynaklar, slides };
};
const bul = (K, d) => { const b = []; K.ndBulgu(kopya(d), b); return b; };
const yeni = (d, K1 = ND1, K0 = ND0) => { const b0 = bul(K0, d); return bul(K1, d).filter((z) => !b0.some((q) => q.code === z.code && q.slide === z.slide)); };
const RON_C = 'Bu sunum, 2015 akademik kaynakları temel alınarak hazırlanmıştır.', GUN_C = 'Bu sunum, kaynak verilerine dayanarak 2026 yılı itibarıyla güncel durumu yansıtmaktadır.';
const ky = (tarihler, url) => tarihler.map((t, i) => ({ sid: 's' + i, n: i + 1, tur: 'web', url: url || 'https://www.example' + i + '.com/a', baslik: 'B' + i, site: 'x', tarih: t, parca: [] }));
const d1 = (lang, not, kaynaklar) => ({ lang, title: 'T', butunluk: {}, kaynaklar, slides: [{ lay: 'cover', els: [] }, { lay: 'list', notes: not, src: [], els: [{ id: 'h', type: 'h', text: 'Başlık' }, { id: 'u', type: 'ul', text: 'Madde bir\nMadde iki' }] }] });
const KARSI = [
  ['TR konu yılı (kaynak yılı değil)', d1('tr', 'Bu sunum, 2008 krizinin etkilerini temel alarak hazırlanmıştır.', ky(['2020'])), 0],
  ['TR kaynak yılı var', d1('tr', 'Bu sunum 2023 tarihli kaynaklara dayanmaktadır.', ky(['2023', '2021'])), 0],
  ['TR kaynak yılı yok', d1('tr', 'Bu sunum 2023 tarihli kaynaklara dayanmaktadır.', ky(['2019', '2021'])), 1],
  ['EN as-of desteklenir', d1('en', 'As of 2024, this presentation reflects the latest data.', ky(['2025', '2022'])), 0],
  ['EN as-of desteklenmez', d1('en', 'As of 2024, this presentation reflects the latest data.', ky(['2023', '2022'])), 1],
  ['EN peer-reviewed, çoğunluk akademik', d1('en', 'This presentation draws on peer-reviewed studies.', ky(['2020', '2021'], 'https://www.sciencedirect.com/science/article/pii/S1')), 0],
  ['EN peer-reviewed, akademik yok', d1('en', 'This presentation draws on peer-reviewed studies.', ky(['2020', '2021'])), 1],
  ['TR özne yok (kaynaklara göre)', d1('tr', 'Kaynaklara göre 2023 yılında kurulu güç arttı.', ky(['2020'])), 0],
  ['TR "akademik kaynaklar belirtir" (özne yok; bilinçli kapsam dışı)', d1('tr', 'Akademik kaynaklar Rönesans\'ın Floransa\'da başladığını belirtir.', ky([''])), 0],
  ['TR bilimsel yöntem (kaynak adı yok)', d1('tr', 'Bu sunum bilimsel yöntemleri temel alır.', ky([''])), 0],
  ['TR yılsız güncel, tarihli kaynak var', d1('tr', 'Bu sunum güncel verileri yansıtmaktadır.', ky(['2024'])), 0],
  ['TR yılsız güncel, tarihli kaynak yok', d1('tr', 'Bu sunum güncel verileri yansıtmaktadır.', ky(['', ''])), 1],
  ['ndOnar yedek cümlesi', d1('en', 'Explain “X” using only the points on this slide.', ky([''])), 0],
  ['koç notu biçimi', d1('tr', 'Bu asetatta ana mesaj: rüzgâr kapasitesi arttı. Süre (tahmini): 01:15', ky([''])), 0],
  ['belge kaynaklı deste (künye yok)', d1('tr', 'Bu sunum 2015 akademik kaynaklarına dayanır.', [{ sid: 'b', n: 1, tur: 'belge', ref: 'r', baslik: 'Ders notu', tarih: '', parca: [] }]), 0],
  ['kaynaksız deste', d1('tr', 'Bu sunum 2015 akademik kaynaklarına dayanır.', []), 0],
  ['erişim yılı yayın yılı değil', d1('tr', 'Bu sunum 2026 yılı kaynaklarına dayanmaktadır.', [{ sid: 'a', n: 1, tur: 'web', url: 'https://www.example.com/a', baslik: 'A', site: 'x', tarih: '', erisim: '2026-12-07', parca: [] }]), 1],
];
const karsiSay = (K) => KARSI.filter(([, d, bek]) => bul(K, d).filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM').length !== bek).map(([ad]) => ad);

test('IC-1a canlı Rönesans/Güneş 10. asetat notu → NOTES_UNSUPPORTED_CLAIM@9 (gerekçe künyeden: 2015 + akademik / tarihli kaynak yok; 2026 / kaynak yılları 2022–2025); Medical yeni bulgu yok', () => {
  const R = deste('ronesans'), G = deste('gunes'), M = deste('medical');
  assert.ok(R.slides[8].notes.includes(RON_C) && G.slides[8].notes.includes(GUN_C), 'fixture cümleleri');
  const yr = yeni(R), yg = yeni(G);
  assert.deepEqual(yr.map((z) => z.code + '@' + z.slide), ['NOTES_UNSUPPORTED_CLAIM@9']); assert.deepEqual(yg.map((z) => z.code + '@' + z.slide), ['NOTES_UNSUPPORTED_CLAIM@9']);
  assert.match(yr[0].why, /2015/); assert.match(yr[0].why, /akademik/); assert.match(yr[0].why, /tarihli kaynak yok/);
  assert.match(yg[0].why, /2026/); assert.match(yg[0].why, /kaynak yılları 2022–2025/);
  assert.equal(yr[0].severity, 'warning'); assert.ok(ND1.YK_P1.NOTES_UNSUPPORTED_CLAIM, 'P1: yayın kapısı needs_review');
  assert.deepEqual(yeni(M), [], 'Medical');
});
test('IC-1a-M mutasyon: (f) çağrısı silinince canlı cümleler bulgusuz kalır (eski davranış)', () => {
  assert.equal(bul(ND0, deste('ronesans')).filter((z) => z.slide === 9 && z.code === 'NOTES_UNSUPPORTED_CLAIM').length, 0);
  assert.equal(bul(ND0, deste('gunes')).filter((z) => z.slide === 9 && z.code === 'NOTES_UNSUPPORTED_CLAIM').length, 0);
});
test('IC-1b ndOnar (yeni basım) yalnız meta-iddia cümlesini nottan çıkarır; kalan cümleler aynı sırada, asetat metni değişmez', () => {
  [['ronesans', RON_C], ['gunes', GUN_C]].forEach(([ad, c]) => {
    const d = deste(ad), once = d.slides[8].notes, els0 = JSON.stringify(d.slides.map((s) => s.els)); const n = ND1.ndOnar(d);
    assert.ok(n >= 1, ad + ' onarım sayısı'); assert.ok(!d.slides[8].notes.includes(c), ad + ': cümle kaldı');
    assert.equal(d.slides[8].notes, once.replace(c, '').replace(/\s{2,}/g, ' ').trim(), ad + ': öteki cümleler değişti');
    assert.equal(JSON.stringify(d.slides.map((s) => s.els)), els0, ad + ': asetat metni değişti');
  });
});
test('IC-1c 17 karşı örnek: konu yılı, desteklenen kaynak yılı, EN as-of, akademik çoğunluk, öznesiz betim, yılsız güncel, koç/yedek notu, belge/kaynaksız deste, erişim yılı', () => {
  assert.deepEqual(karsiSay(ND1), []);
});
test('IC-1c-M mutasyonlar: erişim yılı yayın yılı sayılırsa, yalın yıl regex\'i kullanılırsa, belge/kart koruması kalkarsa karşı örnek düşer', () => {
  const M2 = ndKur(degis(ink, [["var q = kkKalite(k) || {}; return { yil: q.yil || null,", "var q = kkKalite(k) || {}; return { yil: (typeof kkYil === 'function' ? kkYil(k.erisim) : null) || q.yil || null,"]]));
  assert.ok(karsiSay(M2).includes('erişim yılı yayın yılı değil'), 'M2');
  const ndMy = satir(ink, '  var ND_MY = ');
  const M3 = ndKur(degis(ink, [[ndMy, '  var ND_MY = /(?:^|[^\\d])((?:19|20)\\d{2})(?!\\d)()/g;']]));
  assert.ok(karsiSay(M3).includes('TR konu yılı (kaynak yılı değil)'), 'M3');
  const M4 = ndKur(degis(ink, [[" || K.some(function (k) { return k.tur === 'belge' || k.tur === 'kart'; })", '']]));
  assert.ok(karsiSay(M4).includes('belge kaynaklı deste (künye yok)'), 'M4');
});
test('IC-1d tests/fixtures gerçek desteleri: (f) yeni bulgu üretmez (yanlış pozitif yok); kural yalnız künyesi olan destede çalışır (81-not düzeneği #52\'siz: etkisiz)', () => {
  const FX = path.join(__dirname, 'fixtures'), D = [];
  const tara = (dir) => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) tara(p); else if (/\.json$/.test(f) && fs.statSync(p).size < 4e6) { let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { continue; }
    const ad = (o, k) => { if (o && typeof o === 'object') { if (Array.isArray(o.slides) && o.slides.some((s) => s && Array.isArray(s.els))) D.push([path.relative(FX, p) + k, o]); else for (const x of Object.keys(o)) if (typeof o[x] === 'object') ad(o[x], k + '.' + x); } }; ad(j, ''); } } };
  tara(FX); assert.ok(D.length >= 20, 'taranan deste: ' + D.length);
  const Y = []; D.forEach(([ad, d]) => { let y = []; try { y = yeni(d); } catch (e) { return; } if (y.length) Y.push(ad + ' ' + y.map((z) => z.code + '@' + z.slide).join(',')); });
  assert.deepEqual(Y, []);
  const K81 = ndKur(ink, false), R = deste('ronesans'); assert.deepEqual(bul(K81, R).map((z) => z.code + '@' + z.slide), bul(ndKur(degis(ink, [[F_CAGRI, '']]), false), R).map((z) => z.code + '@' + z.slide), '#52 yoksa ndKunye null');
});
test('IC-1e başarım: 20 kB tek belirteç / özne+çerçeve tekrarı / rakam dizisi notları toplam < 200 ms', () => {
  const big = ['a'.repeat(20000), 'dayan' + 'ı'.repeat(20000), 'Bu sunum 2015 kaynaklarına dayanır '.repeat(600), '2'.repeat(20000), '2015 '.repeat(4000) + 'kaynak'];
  const t0 = process.hrtime.bigint(); big.forEach((t) => ND1.ndBulgu(d1('tr', t, ky(['2020'])), [])); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 200, ms + ' ms');
});
test('IC-1f sunucu: kaynak meta-iddiası yasağı YALNIZ Gemini YZ_DOGRULUK NOTES satırında (tek yerde); Groq sys/COMPACT/sysG istemine girmez (token-nötr)', () => {
  const C = 'A note never describes the sources or the deck itself (no source year, count, type, academic status or "up to date as of" claim).';
  const a = SRV.indexOf('const YZ_DOGRULUK = `'), b = SRV.indexOf('`;', a + 25), i = SRV.indexOf(C);
  assert.ok(a > 0 && i > a && i < b, 'cümle YZ_DOGRULUK içinde'); assert.equal(SRV.split(C).length, 2, 'tek yerde');
  assert.ok(!satir(SRV, '- COMPACT MODE: ').includes('describes the sources'), 'COMPACT');
  assert.match(SRV, /sys \+ YZ_DOGRULUK/, 'blok yalnız Gemini yazımına eklenir');
});

/* #93 kalan-2 (RB-04): [ad, deste, beklenen NOTES_UNSUPPORTED_CLAIM sayısı] */
const VERI_YILI = [
  ['TR veri yılı, kaynak 2024 yayımı', d1('tr', 'Bu sunum, TÜİK’in 2023 yılı verilerine dayanmaktadır.', ky(['2024-03-15', '2024-02-01'])), 0],
  ['TR "2022 yılı verilerini yansıtmaktadır", kaynak 2023+2024', d1('tr', 'Bu sunum 2022 yılı verilerini yansıtmaktadır.', ky(['2023', '2024'])), 0],
  ['TR veri yılı, kaynaklar tarihsiz', d1('tr', 'Bu sunum 2023 verilerine dayanır.', ky(['', ''])), 0],
  ['TR veri yılı + güncel, kaynaklar tarihsiz', d1('tr', 'Bu sunum 2023 yılı verilerine dayanarak güncel durumu yansıtmaktadır.', ky(['', ''])), 0],
  ['EN 2022 data, source 2023', d1('en', 'This presentation is based on 2022 data from the World Bank.', ky(['2023-07-01'])), 0],
  ['EN data from 2022, source 2023', d1('en', 'This presentation draws on data from 2022.', ky(['2023'])), 0],
  ['EN 2021 data, source 2024', d1('en', 'This presentation draws on 2021 data.', ky(['2024'])), 0],
  ['TR veri yılı bir kaynağın yılı', d1('tr', 'Bu sunum 2023 yılı verilerine dayanmaktadır.', ky(['2023'])), 0],
  ['TR veri yılı en yeni kaynaktan sonra', d1('tr', 'Bu sunum 2025 yılı verilerine dayanmaktadır.', ky(['2023', '2024'])), 1],
  ['EN data year after every source', d1('en', 'This presentation is based on 2025 data.', ky(['2022', '2023'])), 1],
  ['TR veri yılı sonra ama bir kaynak tarihsiz', d1('tr', 'Bu sunum 2025 yılı verilerine dayanmaktadır.', ky(['2023', ''])), 0],
  ['TR yayımlanan veri = yayın yılı', d1('tr', 'Bu sunum 2019 yılında yayımlanan verilere dayanır.', ky(['2023', '2024'])), 1],
  ['EN data published in 2019', d1('en', 'This presentation relies on data published in 2019.', ky(['2023'])), 1],
  ['TR kaynak yılı iddiası kalır', d1('tr', 'Bu sunum 2019 yılı kaynaklarına dayanmaktadır.', ky(['2023', '2024'])), 1]];
const veriSay = (K) => VERI_YILI.filter(([, d, bek]) => bul(K, d).filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM').length !== bek).map(([ad]) => ad);
test('IC-1g #93 kalan-2 (RB-04): veri yılı yayın yılı değil ("2023 yılı verilerine dayanır" + 2024 kaynak, "2022 data", "data from 2022" bulgu değil); veri yılı yalnız bütün kaynaklar tarihliyken en yeni kaynaktan sonraysa bulgu; "yayımlanan veri" ve kaynak yılı iddiası bulgu kalır; 17 karşı örnek ve canlı cümleler değişmez', () => {
  assert.deepEqual(veriSay(ND1), []); assert.deepEqual(karsiSay(ND1), []);
  const w = bul(ND1, VERI_YILI[8][1]).filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM')[0]; assert.match(w.why, /2025/); assert.match(w.why, /kaynak yılları 2023–2024/);
  const d = kopya(VERI_YILI[0][1]), once = d.slides[1].notes; assert.equal(ND1.ndOnar(d), 0, 'veri yılı cümlesi nottan silinmez'); assert.equal(d.slides[1].notes, once);
});
test('IC-1g-M mutasyonlar: (a) ND_MY yine veri/data adını kaynak yılı sayarsa veri yılı cümleleri bulgu olur; (b) veri yılı kuralı kalkarsa en yeni kaynaktan sonraki veri yılı bulgusuz kalır', () => {
  const ESKI = "  var ND_MY = /(?:^|[^\\d])((?:19|20)\\d{2})(?!\\d)(?:['’]\\p{L}{1,6})?(?:\\s+(?:yılı\\p{L}*|tarihli|yayımlanan|akademik|bilimsel|güncel|academic|scientific|published|peer-reviewed)){0,2}\\s+(?:kaynak\\p{L}*|veri\\p{L}*|literatür\\p{L}*|sources?|data|literature|references?|studies)(?![\\p{L}])|(?:^|[^\\p{L}])(?:sources?|data|literature|references?|studies)\\s+(?:published\\s+)?(?:in|from|of)\\s+((?:19|20)\\d{2})(?!\\d)/giu;";
  const A = ndKur(degis(ink, [[satir(ink, '  var ND_MY = '), ESKI]]));
  ['TR veri yılı, kaynak 2024 yayımı', 'TR "2022 yılı verilerini yansıtmaktadır", kaynak 2023+2024', 'EN 2022 data, source 2023', 'EN data from 2022, source 2023', 'EN 2021 data, source 2024'].forEach((ad) => assert.ok(veriSay(A).includes(ad), 'eski davranış: ' + ad));
  const B = ndKur(degis(ink, [["    if (KY.length === K.length) Yv.forEach(function (y) { if (mx < y && o.indexOf(String(y)) < 0) o.push(String(y)); });      /* #93 kalan-2 (RB-04) */\n", '']]));
  assert.deepEqual(veriSay(B).filter((ad) => /sonra|after/.test(ad)), ['TR veri yılı en yeni kaynaktan sonra', 'EN data year after every source']);
});

/* ======================= K6-2: Commons eser künyesi ======================= */
const srvYukle = (src, adlar) => { const js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return new Function(adlar.map((n) => sliceDeclaration(js, n)).join('\n\n') + '\nreturn { ' + adlar.join(', ') + ' };')(); };
const ESER_AD = ['stripTags', 'artistOf', 'ESER_KAT', 'ESER_PD', 'eserMi'];
/* temsili Commons extmetadata (canlı çağrı yok) */
const META = {
  botticelli: [{ Artist: { value: '<a href="//commons.wikimedia.org/wiki/Sandro_Botticelli">Sandro Botticelli</a>' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: 'circa 1475' }, Categories: { value: 'Adoration of the Magi (Botticelli, Uffizi)|Self-portraits by Sandro Botticelli|Paintings in the Uffizi Gallery|PD-Art (PD-old-100)' } }, true],
  leonardo_pdart: [{ Artist: { value: 'Leonardo da Vinci' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: '' }, Categories: { value: 'Mona Lisa|PD-Art (PD-old-100)' } }, true],
  tablo1860: [{ Artist: { value: 'Ivan Aivazovsky' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: '1860' }, Categories: { value: 'Paintings by Ivan Aivazovsky|Seascapes' } }, true],
  kategorisiz1500: [{ Artist: { value: 'Albrecht Dürer' }, LicenseShortName: { value: 'PD-old' }, DateTimeOriginal: { value: '1500' }, Categories: { value: '' } }, true],
  campbell: [{ Artist: { value: 'Gary Campbell-Hall' }, LicenseShortName: { value: 'CC BY 2.0' }, DateTimeOriginal: { value: '2012-06-03 11:20:00' }, Categories: { value: 'Florence Cathedral|Photographs by Gary Campbell-Hall' } }, false],
  nasa: [{ Artist: { value: 'NASA' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: '2015-07-14' }, Categories: { value: 'Photographs by NASA|Solar panels' } }, false],
  brady1860: [{ Artist: { value: 'Mathew Brady Mathew Brady' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: '1860' }, Categories: { value: 'Photographs by Mathew Brady|Daguerreotypes' } }, false],
  dagerrotip1839: [{ Artist: { value: 'Louis Daguerre' }, LicenseShortName: { value: 'Public domain' }, DateTimeOriginal: { value: '1839' }, Categories: { value: 'Daguerreotypes by Louis Daguerre' } }, false],
  heykel_cc: [{ Artist: { value: 'Jörg Bittner Unna' }, LicenseShortName: { value: 'CC BY 3.0' }, DateTimeOriginal: { value: '2014-01-01' }, Categories: { value: 'David (Michelangelo)|Sculptures by Michelangelo' } }, false],
  fresk_cc: [{ Artist: { value: 'Modern Photographer' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, DateTimeOriginal: { value: '2019-05-05' }, Categories: { value: 'Frescos in the Sistine Chapel' } }, false],
};
const eserFark = (S) => Object.entries(META).filter(([, [m, bek]]) => S.eserMi(m) !== bek).map(([ad]) => ad);
const credKur = (src, lang) => new Function('curLang', satir(src, '  var credText = function') + ';return credText;')(() => lang);
const commons = (S, m, ek) => Object.assign({ photographer: S.artistOf(m.Artist.value), source: 'Wikimedia Commons', license: S.stripTags(m.LicenseShortName.value) }, S.eserMi(m) ? { eser: true } : {}, ek || {});
const fotoKur = (src) => { const fi = satir(src, '  var fotoImg = function'), a = src.indexOf(fi), b = src.indexOf("return E('img', x, y, w, h, o); };", a) + "return E('img', x, y, w, h, o); };".length;
  return new Function('E', 'fn', 'curLang', src.slice(a, b) + '\n' + satir(src, '  var fotoGeri = function') + '\n' + satir(src, '  var credText = function') + ';return { fotoImg, fotoGeri, credText };')((t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), () => Promise.resolve(), () => 'tr'); };
const smKur = (src) => new Function('arr', 'titleOf', cut(src, '  var slaytMaddeleri = function', '  /* #70 (K6): düzen değişince') + ';return slaytMaddeleri;')(arr, titleOf);

test('IC-2a sunucu eserMi yalnız dosyanın kendi künyesinden: kamu malı + 2B eser kategorisi/PD-Art ya da 1839 öncesi yıl → eser; CC fotoğraf, PD fotoğraf (1839 ve sonrası), CC heykel/fresk fotoğrafı → değil', () => {
  assert.deepEqual(eserFark(srvYukle(SRV, ESER_AD)), []);
});
test('IC-2a-M mutasyon: kamu malı koşulu (ESER_PD) kalkarsa CC fresk/heykel fotoğrafı eser sayılır; yıl sınırı 1839\'u kapsarsa dagerrotip eser sayılır', () => {
  const m1 = degis(SRV, [['const eserMi = (m: any): boolean => { if (!m || !ESER_PD.test(stripTags(m.LicenseShortName?.value || ""))) return false;', 'const eserMi = (m: any): boolean => { if (!m) return false;']]);
  assert.ok(eserFark(srvYukle(m1, ESER_AD)).includes('fresk_cc'), 'M1');
  const m2 = degis(SRV, [['(1[0-7]\\d\\d|18[0-2]\\d|183[0-8])', '(1[0-7]\\d\\d|18[0-3]\\d)']]);
  assert.ok(eserFark(srvYukle(m2, ESER_AD)).includes('dagerrotip1839'), 'M2');
});
test('IC-2b sunucu bağlantıları: commonsSearch ve wikiImage (dosyaBilgi) eser bayrağını taşır; bayrak false iken alan yanıtta yok; gorsel-yuva sabitleri korunur', () => {
  assert.ok(SRV.includes('title: dosyaAdi(String(pg.title || "")), desc, eser: eserMi(meta) || undefined });'), 'commonsSearch');
  assert.ok(SRV.includes('lisansUrl: stripTags(m.LicenseUrl?.value || ""), eser: eserMi(m) };') && SRV.includes('return { yazar: "", lisans: "", lisansUrl: "", eser: false };'), 'dosyaBilgi');
  assert.ok(SRV.includes('license: kb.lisans, license_url: kb.lisansUrl, eser: kb.eser || undefined, title: String(pg.title || entity), skor };'), 'wikiImage');
  assert.match(SRV, /desc\?: string; skor\?: number; eser\?: boolean \};/, 'Photo tipi');
  assert.match(SRV, /const kb = pg\.pageimage \? await dosyaBilgi\(String\(pg\.pageimage\)\)/); assert.match(SRV, /photographer: kb\.yazar,/); assert.match(SRV, /license: kb\.lisans, license_url: kb\.lisansUrl/);
  assert.equal(JSON.stringify({ a: 1, eser: false || undefined }), '{"a":1}', 'false → JSON\'da yok');
});
test('IC-2c credText: eserde TR "Eser: …" / EN "Artwork: …"; fotoğrafta biçim birebir eski (kunye-boyu biçimi); lisans ve kaynak aynı', () => {
  const S = srvYukle(SRV, ESER_AD), b = commons(S, META.botticelli[0]), c = commons(S, META.campbell[0]);
  assert.equal(credKur(ink, 'tr')(b), 'Eser: Sandro Botticelli / Wikimedia Commons · Public domain');
  assert.equal(credKur(ink, 'en')(b), 'Artwork: Sandro Botticelli / Wikimedia Commons · Public domain');
  assert.equal(credKur(ink, 'tr')(c), 'Fotoğraf: Gary Campbell-Hall / Wikimedia Commons · CC BY 2.0');
  assert.equal(credKur(ink, 'en')(c), 'Photo: Gary Campbell-Hall / Wikimedia Commons · CC BY 2.0');
  assert.equal(credKur(ink, 'tr')({ photographer: 'Aleksandra Nowak', source: 'Wikimedia Commons', license: 'CC BY-SA 4.0' }), 'Fotoğraf: Aleksandra Nowak / Wikimedia Commons · CC BY-SA 4.0');
  assert.equal(credKur(ink, 'tr')({ photographer: 'X', source: 'Unsplash' }), 'Fotoğraf: X / Unsplash', 'stok fotoğraf');
});
test('IC-2c-M mutasyon: credText eser dalı kalkarsa canlı kusur geri gelir ("Fotoğraf: Sandro Botticelli")', () => {
  const m = degis(ink, [["return (p.eser ? (en ? 'Artwork: ' : 'Eser: ') : en ? 'Photo: ' : 'Fotoğraf: ')", "return (en ? 'Photo: ' : 'Fotoğraf: ')"]]);
  assert.equal(credKur(m, 'tr')(commons(srvYukle(SRV, ESER_AD), META.botticelli[0])), 'Fotoğraf: Sandro Botticelli / Wikimedia Commons · Public domain');
});
test('IC-2d gidiş-dönüş: fotoImg → fotoGeri → credText eserde "Eser:" kalır; fotoğrafın kaynak nesnesi eski şekil (eser anahtarı yok)', () => {
  const F = fotoKur(ink), S = srvYukle(SRV, ESER_AD);
  const el = F.fotoImg(commons(S, META.botticelli[0], { large: 'https://upload.invalid/b.jpg', page: 'https://commons.invalid/b', id: 'c1', w: 1200, h: 800 }), 0, 0, 100, 100, '', { id: 'k1' }, false);
  assert.equal(el.kaynak.eser, 1); assert.equal(F.credText(F.fotoGeri(el)), 'Eser: Sandro Botticelli / Wikimedia Commons · Public domain');
  const el2 = F.fotoImg(commons(S, META.campbell[0], { large: 'https://upload.invalid/c.jpg', id: 'c2' }), 0, 0, 1, 1, '', { id: 'k2' }, false);
  assert.deepEqual(Object.keys(el2.kaynak), ['saglayici', 'id', 'sayfa', 'yazar', 'lisans', 'lisansUrl', 'w', 'h']);
  assert.equal(F.fotoGeri(el2).eser, false); assert.equal(F.credText(F.fotoGeri(el2)), 'Fotoğraf: Gary Campbell-Hall / Wikimedia Commons · CC BY 2.0');
  const M = fotoKur(degis(ink, [["license_url: k.lisansUrl || '', eser: !!k.eser, w:", "license_url: k.lisansUrl || '', w:"]]));
  assert.equal(M.credText(M.fotoGeri(M.fotoImg(commons(S, META.botticelli[0], { large: 'x', id: 'c1' }), 0, 0, 1, 1, '', { id: 'k' }, false))).slice(0, 9), 'Fotoğraf:', 'mutasyon: fotoGeri eseri düşürür');
});
test('IC-2e künye satırı içerik değil: slaytMaddeleri "Eser: … / Wikimedia Commons" künyesini maddeye almaz, "Eser: Mona Lisa — Leonardo" içeriğini alır; mutasyonda künye madde olur', () => {
  const s = { lay: 'list', els: [{ id: 'h', type: 'h', text: 'Rönesans resmi' }, { id: 't1', type: 't', text: 'Eser: Mona Lisa — Leonardo da Vinci, 1503' }, { id: 'im', type: 'img', creditId: 'cr' }, { id: 'cr', type: 't', text: 'Eser: Sandro Botticelli / Wikimedia Commons · Public domain' }, { id: 'cr2', type: 't', text: 'Artwork: Leonardo da Vinci / Wikimedia Commons · Public domain' }] };
  assert.deepEqual(smKur(ink)(s), ['Eser: Mona Lisa — Leonardo da Vinci, 1503']);
  const m = smKur(degis(ink, [["/^(?:photo|fotoğraf):|^(?:eser|artwork):[^\\n]*wikimedia commons/i.test(v)", "/^(?:photo|fotoğraf):/i.test(v)"]]));
  assert.ok(m(s).some((x) => /Wikimedia Commons/.test(x)), 'mutasyon');
});
test('IC-2f qzBilesen: "Eser: … Wikimedia Commons" künyesi bileşen adı ("Eser") olmaz, "Fotoğraf:" künyesiyle aynı davranır; mutasyonda "Eser" bileşen olur', () => {
  const qz = (src) => new Function('arr', satir(src, '  var bvM = function') + '\n' + cut(src, '  var qzSatir = function', '  var qzAdVar = function') + ';return qzBilesen;')(arr);
  const d = (k) => ({ slides: [{ lay: 'list', els: [{ type: 't', text: 'Sfumato: renkler arasında yumuşak geçiş tekniği' }, { type: 't', text: k + ': Leonardo da Vinci / Wikimedia Commons · Public domain' }] }] });
  const ad = (Q, k) => Q(d(k), -1).map((b) => b.ad);
  assert.deepEqual(ad(qz(ink), 'Eser'), ['Sfumato']); assert.deepEqual(ad(qz(ink), 'Fotoğraf'), ['Sfumato']); assert.deepEqual(ad(qz(ink), 'Artwork'), ['Sfumato']);
  const m = qz(degis(ink, [[" && !/^\\s*(?:eser|artwork)\\s*:[^\\n]*wikimedia commons/i.test(l)) B.push", ') B.push']]));
  assert.deepEqual(ad(m, 'Eser'), ['Sfumato', 'Eser'], 'mutasyon');
});
test('IC-2g künye tanıyıcıları: "(eser|artwork) … wikimedia commons" istemcide tam 6 yerde (slaytMaddeleri, ykOgretim, iki asetat satırı tarayıcısı, qzBilesen, kkKutuUzun)', () => {
  assert.equal((ink.match(/\(\?:eser\|artwork\)(?:\\s\*)?:\[\^\\n\]\*wikimedia commons/g) || []).length, 6);
  ['  var slaytMaddeleri = function', '  var qzBilesen = function'].forEach((k) => assert.ok(ink.indexOf(k) > 0, k));
});

/* ======================= K6-3: alt şerit (kasıtlı) ======================= */
const dilim = (bas, son) => cut(ink, bas, son);
const temaKur = (src) => new Function('arr', "var NAVY='#0D1838',BLUE='#2F6BFF',SOFT='#6A7593',TINT=['#DCE6FF','#D9EFE3','#F6E7C4','#F4DDDA'],deck={tema:null},curLang=function(){return 'tr';};" +
  cut(src, '  var rgb3 = ', '  var fontYuklu = ') + cut(src, '  var temaCikar = ', '  var zipLib = ') + cut(src, '  var IKON = {', '  var ikonSec = ') + cut(src, '  var ikonSec = ', '  /* "Eylül 2021') +
  ';return {TEMALAR,temaAlt,set:function(t){deck.tema=t;},deste:function(d){Object.assign(deck,d);}};')(arr);
const altSerit = (T) => { T.set(T.TEMALAR.find((t) => t.id === 'ax-pastel'));
  const kapak = { lay: 'cover', els: [] }, s8 = { lay: 'list', els: [{ type: 'ul', x: 70, y: 160, w: 820, h: 340 }] }, s9 = { lay: 'table', els: [{ type: 'table', x: 70, y: 150, w: 820, h: 96 }, { type: 't', x: 70, y: 478, w: 820, h: 34, text: 'Kaynak: [1, 3, 5, 6]' }] },
    s10 = { lay: 'list', els: [{ type: 'ul', x: 70, y: 160, w: 500, h: 340 }, { type: 'img', x: 600, y: 160, w: 290, h: 260 }, { type: 't', x: 600, y: 425, w: 290, h: 14 }] }, s11 = { lay: 'refs', els: [{ type: 'ul', x: 70, y: 146, w: 820, h: 370 }] };
  T.deste({ title: 'Rönesans sanatının gelişimi', lang: 'tr', slides: [kapak, {}, {}, {}, {}, {}, {}, s8, s9, s10, s11] });
  const f = (s) => T.temaAlt(s).map((e) => e.type + ':' + (e.text || ''));
  return { s8: f(s8), s9: f(s9), s10: f(s10), s11: f(s11) }; };
test('IC-3a alt şerit (canlı Rönesans geometrisi, kasıtlı kural): tablo açıklaması 478/34 ve kaynakça 146/370 504\'ü geçip 70–710 bandına iner → deste adı düşer, numara + plaka kalır; gövdesi 500\'de biten asetatta deste adı + numara', () => {
  const r = altSerit(temaKur(ink));
  assert.deepEqual(r.s8, ['t:RÖNESANS SANATININ GELİŞİMİ', 't:8']); assert.deepEqual(r.s10, ['t:RÖNESANS SANATININ GELİŞİMİ', 't:10']);
  assert.deepEqual(r.s9, ['rect:', 't:9']); assert.deepEqual(r.s11, ['rect:', 't:11']);
  assert.match(ink, /var pels = temaDekor\(s\)\.concat\(s\.els, temaAlt\(s\)\);/, 'PPTX aynı temaAlt'); assert.match(ink, /temaDekor\(s\)\.concat\(s\.els, temaAlt\(s\)\)\.map\(function \(e\) \{ return elHTML\(e, false\); \}\)/, 'PDF (slideHTML) aynı temaAlt');
});
test('IC-3a-M mutasyon: eşik 504 → 520 yapılırsa deste adı tablo açıklamasının üstüne basılır (kural bilinçsiz değişemez)', () => {
  const r = altSerit(temaKur(degis(ink, [['return !e.muted && e.y + e.h > 504 && e.x < x1', 'return !e.muted && e.y + e.h > 520 && e.x < x1']])));
  assert.ok(r.s9.includes('t:RÖNESANS SANATININ GELİŞİMİ'), JSON.stringify(r.s9));
});

/* ======================= K6-5: çift sıra numarası ======================= */
const CH = ['chartNum', 'chartVals', 'chartSay', 'chartEl'].map((k) => ink.match(new RegExp('  var ' + k + ' = function[^\\n]+'))[0]).join('\n') + '\nvar txt = typeof txt === \'function\' ? txt : function (x) { return String(x == null ? \'\' : x).trim(); };\n';
const ILK = (lang) => "var deck = { lang: '" + lang + "' };" + ink.match(/  var ilkBuyuk = function[^\n]+/)[0] + '\n';
const varyKur = (src, lang, ilksiz) => { let id = 0;
  const E = (type, x, y, w, h, o) => Object.assign({ id: ++id, type, x, y, w, h, text: '', size: 24 }, o);
  const head = (t) => [E('h', 70, 46, 820, 74, { text: t, size: 42 }), E('mark', 70, 118, 190, 16, {})];
  const statsOf = (bb) => (bb || []).map((x) => { const m = String(x).split(' — '); return m.length > 1 ? { value: m[0], label: m[1] } : null; }).filter(Boolean);
  const a = src.indexOf("var TINT = ['#DCE6FF'"), b = src.indexOf('/* ---------- özetten taşınan zenginlik'); assert.ok(a > 0 && b > a, 'VARY bloğu');
  return new Function('E', 'head', 'statsOf', 'NAVY', 'BLUE', 'SOFT', 'statBoy', 'arr', 'chartVals', (ilksiz ? '' : ILK(lang)) + CH + src.slice(a, b) + ';return { VARY, siraSade };')(E, head, statsOf, '#0D1838', '#2F6BFF', '#6A7593', (ss, o) => o[3], arr, (d) => (d && Array.isArray(d.data) ? d.data : [])); };
const MED = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-93-medical.json'), 'utf8')).sunucu.slides.find((s) => /^Actionable Next Steps/.test(s.title));
const CIFT = /^\s*(?:step|adım|adim)\s*\d|^\s*\d+\s*[.)]\s/iu;
/* sayı öğesi ('h', yalnız rakam) + ardındaki metin öğesi: metin de sıra işaretiyle başlıyorsa çift numara */
const ciftler = (els) => { const o = []; els.forEach((e, i) => { if (e.type === 'h' && /^\d{1,2}$/.test(String(e.text))) { const t = els.slice(i + 1).find((x) => x.type === 't'); if (t && CIFT.test(t.text)) o.push(e.text + ' ' + t.text.slice(0, 24)); } }); return o; };
const KISA = {
  en: ['Step 1: Collect the samples', 'Step 2: Label every tube', 'Step 3: Send them to the lab', 'Step 4: Record the results'],
  tr: ['Adım 1: Numuneleri topla', 'Adım 2: Tüpleri etiketle', 'Adım 3: Laboratuvara gönder', 'Adım 4: Sonuçları kaydet'],
  num: ['1. Hedefi belirle', '2. Veriyi topla', '3. Sonucu raporla'],
  tire: ['Step 1 — Open the valve slowly', 'Step 2 — Check the gauge', 'Step 3 — Close the valve'],
};
test('IC-5a canlı Medical 9 ("Actionable Next Steps", Step 1–4): kartlar (1) ve numaralı satırlar (2) çeşidinde "01" + "Step 1:" çift numarası yok; gövde ve sıra korunur', () => {
  const V = varyKur(ink, 'en'), b = MED.bullets;
  assert.equal(b.length, 4); assert.ok(b.every((x, i) => x.startsWith('Step ' + (i + 1) + ':')), 'fixture');
  [0, 1].forEach((k) => { const els = V.VARY.list[k](MED.title, b.slice()); assert.ok(els, 'çeşit ' + (k + 1) + ' seçilebilir'); assert.deepEqual(ciftler(els), [], 'çeşit ' + (k + 1));
    const T = els.filter((e) => e.type === 't'); assert.equal(T.length, 4); assert.ok(T[0].text.startsWith('Review test operating characteristics'), T[0].text); assert.equal(T[2].siraOn, 'Step 3: '); });
});
test('IC-5b TR/EN kısa adım listeleri: 1/2/8/10/12 çeşitlerinin hiçbirinde çift numara yok ("Adım n:", "Step n —", "n.")', () => {
  const kapsam = [];      /* çıktı vermeyen çeşit testi boş geçirmesin: hangi (liste, çeşit) çizildi */
  [['en', KISA.en], ['tr', KISA.tr], ['tr', KISA.num], ['en', KISA.tire]].forEach(([lang, b], j) => { const V = varyKur(ink, lang);
    [0, 1, 7, 9, 11].forEach((k) => { const els = V.VARY.list[k](lang === 'en' ? 'How the samples move' : 'Numune süreci', b.slice(), k === 11 ? { zorla: 1 } : undefined); if (!els) return; kapsam.push(j + ':' + (k + 1)); assert.deepEqual(ciftler(els), [], lang + ' çeşit ' + (k + 1) + ': ' + b[0]); }); });
  assert.equal(kapsam.length, 20, 'her liste her numaralı çeşitte çizilmeli: ' + kapsam.join(' '));
  const V = varyKur(ink, 'tr'), e12 = V.VARY.list[11]('Numune süreci', KISA.tr.slice()); assert.ok(e12, 'süreç okları adım listesinde seçilebilir');
  assert.deepEqual(e12.filter((e) => e.type === 't').map((e) => e.text), ['Numuneleri topla', 'Tüpleri etiketle', 'Laboratuvara gönder', 'Sonuçları kaydet']);
});
test('IC-5b-M mutasyon: süreç oklarında (12) siraSade geri alınırsa "1" + "Adım 1:" çift numarası döner', () => {
  const m = degis(ink, [["        var sb = siraSade(b), fs = n === 4 ? 17 : 19, sat = 0;", "        var sb = b, fs = n === 4 ? 17 : 19, sat = 0;"]]);      /* MASTER V3 F2-D05: Faz 2'de siraSade kutu boyu ölçümünün satırına taşındı (tests/sunum-v3-faz2.js); mutasyon aynı: adım listesi soyulmaz */
  assert.ok(ciftler(varyKur(m, 'tr').VARY.list[11]('Numune süreci', KISA.tr.slice())).length >= 3);
});
test('IC-5c karşı örnekler aynen kalır: tek madde "1. Meşrutiyet", Phase/Aşama adı, bozuk sıra (2,1,3), ondalık "1.5 milyon", çıplak "Step 1:" etiketi, 1\'den başlamayan bölünmüş dizi', () => {
  const V = varyKur(ink, 'tr'), ayni = (b) => assert.deepEqual(Array.from(V.siraSade(b.slice())), b, b.join(' | '));
  ayni(['1. Meşrutiyet ilan edildi']);
  ayni(['Phase 1: Safety in a small group', 'Phase 2: Efficacy and dosing', 'Phase 3: Large confirmatory trial']);
  ayni(['Aşama 1: Planlama', 'Aşama 2: Uygulama', 'Aşama 3: Değerlendirme']);
  ayni(['2. Veriyi topla', '1. Hedefi belirle', '3. Sonucu raporla']);
  ayni(['1.5 milyon kullanıcı', '2.4 milyon indirme', '3.1 milyon oturum']);
  ayni(['Step 1:', 'Step 2:', 'Step 3:']);
  ayni(['Step 4: Review results', 'Step 5: Report findings', 'Step 6: Archive the data']);
  assert.deepEqual(ciftler(V.VARY.list[11]('Klinik faz süreci', ['Phase 1: Safety check', 'Phase 2: Dose finding', 'Phase 3: Confirmation'])).length, 0, 'Phase sayı öğesinin ardında CIFT değil (ad taşır)');
});
test('IC-5c-M mutasyonlar: sıra denetimi kalkarsa bozuk sıra soyulur; SIRA_IS Phase/Aşama\'yı da alırsa klinik faz adı kaybolur', () => {
  const m1 = varyKur(degis(ink, [['return r && +(r[1] || r[2]) === i + 1 && String(b[i])', 'return r && String(b[i])']]), 'tr');
  assert.notDeepEqual(Array.from(m1.siraSade(['2. Veriyi topla', '1. Hedefi belirle', '3. Sonucu raporla'])), ['2. Veriyi topla', '1. Hedefi belirle', '3. Sonucu raporla']);
  const m2 = varyKur(degis(ink, [['(?:(?:step|adım|adim)\\s*(\\d{1,2})', '(?:(?:step|adım|adim|phase|aşama)\\s*(\\d{1,2})']]), 'en');
  assert.notDeepEqual(Array.from(m2.siraSade(['Phase 1: Safety in a small group', 'Phase 2: Efficacy and dosing', 'Phase 3: Large confirmatory trial'])), ['Phase 1: Safety in a small group', 'Phase 2: Efficacy and dosing', 'Phase 3: Large confirmatory trial']);
});
test('IC-5d gidiş-dönüş: slaytMaddeleri numaralı çeşidin kaldırdığı öneki (siraOn) geri koyar → özgün maddeler birebir (düzen değişince "Step 1:" kaybolmaz); eski kayıtta (siraOn yok) sonuç aynı', () => {
  const SM = smKur(ink);
  [['en', MED.title, MED.bullets, [0, 1]], ['tr', 'Numune süreci', KISA.tr, [0, 1, 7, 9, 11]], ['tr', 'Plan', KISA.num, [0, 1, 7, 9]]].forEach(([lang, t, b, ks]) => { const V = varyKur(ink, lang);
    ks.forEach((k) => { const els = V.VARY.list[k](t, b.slice(), k === 11 ? { zorla: 1 } : undefined); assert.ok(els, lang + ' çeşit ' + (k + 1) + ' çizilmedi'); assert.deepEqual(SM({ lay: 'list', els }), b, lang + ' çeşit ' + (k + 1)); }); });
  const eski = { lay: 'list', els: [{ type: 'h', text: 'Plan' }, { type: 'h', text: '01' }, { type: 't', text: 'Step 1: Collect the samples' }, { type: 'h', text: '02' }, { type: 't', text: 'Step 2: Label every tube' }] };
  const SM0 = smKur(degis(ink, [["var v = String((e.siraOn || '') + (e.text || '')).trim();", "var v = String(e.text || '').trim();"]]));
  assert.deepEqual(SM(eski), SM0(eski)); assert.deepEqual(SM(eski), ['Step 1: Collect the samples', 'Step 2: Label every tube']);
});
test('IC-5d-M mutasyon: slaytMaddeleri siraOn\'u okumazsa düzen değişince "Step n:" kaybolur', () => {
  const SM0 = smKur(degis(ink, [["var v = String((e.siraOn || '') + (e.text || '')).trim();", "var v = String(e.text || '').trim();"]]));
  const els = varyKur(ink, 'en').VARY.list[1](MED.title, MED.bullets.slice()); assert.notDeepEqual(SM0({ lay: 'list', els }), MED.bullets);
});
test('IC-5e ilkBuyuk\'süz eski düzenek dilimi atmaz (typeof korumalı); başarım 20 kB madde < 5 ms/çağrı; işaretsiz listede öğe birebir eski (siraOn alanı yok)', () => {
  const V = varyKur(ink, 'en', true), els = V.VARY.list[11]('How the samples move', KISA.en.slice()); assert.ok(els); assert.deepEqual(ciftler(els), []);
  const W = varyKur(ink, 'en'), duz = ['Costs fall as volume grows', 'Quality improves with training', 'Teams share one dashboard'];
  W.VARY.list[1]('Notes', duz.slice()).filter((e) => e.type === 't').forEach((e, i) => { assert.equal(e.text, duz[i]); assert.ok(!('siraOn' in e)); });
  const big = ['Step 1: ' + 'a'.repeat(20000), 'Step 2: ' + ' '.repeat(20000) + 'x', ' '.repeat(20000), '1' + '.'.repeat(20000)], t0 = process.hrtime.bigint();
  for (let k = 0; k < 20; k++) W.siraSade(big); assert.ok(Number(process.hrtime.bigint() - t0) / 1e6 / 20 < 5);
});

/* #93 kalan-2 (RA-03/RB-01): gerçek VARY + fromResearch uyarı ataması (kaynaktaki satırdan) + gerçek iddiaKur. [dil, şerit maddeleri] */
const DECOR6 = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const kyNorm6 = new Function(satir(ink, '  var kyNorm = function') + ';return kyNorm;')(), kyHash6 = new Function(satir(ink, '  var kyHash = function') + ';return kyHash;')();
const iddiaKurS = (src) => new Function('arr', 'kyNorm', 'kyHash', 'kyYapi', 'DECOR', 'kanitCevir', cut(src, '  var iddiaKur = function (sl, s, harita) {', '  /* metin değiştiyse kayıt silinmez') + ';return iddiaKur;')(arr, kyNorm6, kyHash6, () => false, DECOR6, () => []);
const uyarAtaS = (src) => { const L = satir(src, '      var wl = arr(s.warnI)'); return new Function('arr', 'uyarEs', 's', 'sl', L.slice(L.indexOf('var wl'), L.indexOf(' iddiaKur(sl, s, kyR.harita);')) + ';')
  .bind(null, arr, new Function(satir(src, '  var uyarEs = function') + ';return uyarEs;')()); };
const baglan = (src, lang, b, k) => { const V = varyKur(src, lang), els = V.VARY.list[k](lang === 'en' ? 'Key figures' : 'Temel göstergeler', b.slice(), k === 11 ? { zorla: 1 } : undefined); if (!els) return null;
  const s = { k: 'list', t: lang === 'en' ? 'Key figures' : 'Temel göstergeler', b, warnI: b.map((x, i) => i), why: b.map(() => 'Kaynakta yok') }, sl = { id: 'S', lay: 'list', v: k + 1, els };
  uyarAtaS(src)(s, sl); iddiaKurS(src)(sl, s, {}); const T = els.filter((e) => e.type === 't');
  return { T, uyarili: T.filter((e) => arr(e.warn).length).length, iddiali: T.filter((e) => arr(e.iddia).length).length,
    capa: T.every((e) => arr(e.iddia).every((r) => r.h === kyHash6(kyNorm6(e.text)))), metin: T.map((e) => arr(e.iddia).map((r) => r.text).join('|')) }; };
const KISA_UY = [['tr', ['1. Maliyet %12', '2. Kâr marjı %8', '3. ROI %45 arttı']], ['en', ['1. Cost 12%', '2. Tax 8%', '3. Fees $45']], ['en', ['Step 1: Cost up 12%', 'Step 2: Margin at 8%', 'Step 3: ROI rose 45%']],
  ['tr', ['Adım 1: Faiz %50', 'Adım 2: Kur 34 TL', 'Adım 3: İşsizlik %9']]];
const SIRA_ANLAM = [['tr', ['1. çeyrekte gelir %12 arttı', '2. çeyrekte gelir %8 arttı', '3. çeyrekte gelir %5 azaldı']], ['tr', ['1. yılda 2 milyon TL yatırım yapılır', '2. yılda 5 milyon TL yatırım yapılır', '3. yılda kâra geçilir']],
  ['tr', ['1. Dünya Savaşı 1914’te başladı', '2. Dünya Savaşı 1939’da başladı']], ['en', ['1. Quarter revenue grew 12%', '2. Quarter revenue grew 8%', '3. Quarter revenue fell 5%']]];
const KARMA = ['1. eGFR below 60 mL/min', '2. pH under 7.35 on gas', '3. iPhone app logs dose'];
test('IC-5f #93 kalan-2 (RA-03/RB-01): numaralı çeşitlerde (1/2/8/10/12) önek düşen kısa maddenin uyarısı ve iddia kaydı çizilen öğeye bağlanır (çapa çizilen metin, kayıt önekli şerit maddesi); anlamlı sıra sayısı ("1. çeyrekte", "1. yılda", "1. Dünya Savaşı") düşmez; "eGFR/pH/iPhone" korunur; karşı örnekler soyulur', () => {
  const kapsam = [];
  KISA_UY.forEach(([lang, b]) => [0, 1, 7, 9, 11].forEach((k) => { const r = baglan(ink, lang, b, k); if (!r) return; kapsam.push(lang + (k + 1));
    assert.ok(r.T.every((e, i) => e.siraOn && e.text !== b[i]), 'önek düştü: ' + b[0] + ' v' + (k + 1));
    assert.deepEqual([r.uyarili, r.iddiali], [b.length, b.length], 'uyarı/iddia bağlı: ' + b[0] + ' v' + (k + 1)); assert.ok(r.capa, 'çapa çizilen metin');
    assert.deepEqual(r.metin, b, 'kayıt metni şerit maddesi: ' + b[0]); }));
  assert.ok(kapsam.length >= 12, 'çizilen çeşitler: ' + kapsam.join(' '));
  SIRA_ANLAM.forEach(([lang, b]) => { const V = varyKur(ink, lang); assert.deepEqual(Array.from(V.siraSade(b.slice())), b, 'aynen: ' + b[0]);
    [0, 1].forEach((k) => { const r = baglan(ink, lang, b, k); if (!r) return; assert.deepEqual(r.T.map((e) => e.text), b, 'görünür metin dönemi taşır: ' + b[0]); assert.equal(r.iddiali, b.length); }); });
  const V = varyKur(ink, 'en'), sb = V.siraSade(KARMA.slice()); assert.deepEqual(Array.from(sb), ['eGFR below 60 mL/min', 'pH under 7.35 on gas', 'iPhone app logs dose']);
  const els = V.VARY.list[1]('Labs', KARMA.slice()); assert.deepEqual(smKur(ink)({ lay: 'list', els }), KARMA, 'gidiş-dönüş birebir');
  [['tr', ['1. Ayrıca bütçeyi kontrol et', '2. Güncel raporu paylaş', '3. Turizm verisini ekle']], ['tr', KISA.num], ['en', ['1. Review the yearly plan', '2. Daily checks start', '3. Ship it now']]].forEach(([lang, b]) => {      /* "ayrıca/güncel/turizm/yearly/daily" sıra adı değil */
    const r = Array.from(varyKur(ink, lang).siraSade(b.slice())); assert.notDeepEqual(r, b, 'karşı örnek soyulur: ' + b[0]); });
});
test('IC-5f-M mutasyonlar: (a) siraOn uyarı eşlemesi, (b) iddiaKur siraOn karşılaştırması, (c) sıra sayısı adı denetimi, (d) karışık harf koruması geri alınırsa ilgili girdi eski kusura döner', () => {
  const a = degis(ink, [[' if (!w0 && e.siraOn) w0 = wl.filter(', ' if (false) w0 = wl.filter(']]);
  assert.ok(KISA_UY.some(([lang, b]) => { const r = baglan(a, lang, b, 1); return r && r.uyarili < b.length; }), '(a) kısa madde uyarısız');
  const b2 = degis(ink, [["var so = e.siraOn ? kyNorm(e.siraOn + e.text).replace(/ı/g, 'i') : '';", "var so = '';"]]);
  assert.ok(KISA_UY.some(([lang, b]) => { const r = baglan(b2, lang, b, 1); return r && r.iddiali < b.length; }), '(b) kısa madde iddia kaydısız');
  const c = degis(ink, [[' && !(r[2] && /\\d\\s*\\./.test(r[0]) && SIRA_AD.test(String(b[i]).slice(r[0].length)))', '']]);
  assert.ok(SIRA_ANLAM.every(([lang, b]) => { const s = Array.from(varyKur(c, lang).siraSade(b.slice())); return s.join() !== b.join(); }), '(c) dönem öneki yine düşer');
  const d = degis(ink, [[" && !/^\\p{Ll}+\\p{Lu}/u.test(g) ? ilkBuyuk(g) : g;", ' ? ilkBuyuk(g) : g;']]);
  assert.notDeepEqual(Array.from(varyKur(d, 'en').siraSade(KARMA.slice())), ['eGFR below 60 mL/min', 'pH under 7.35 on gas', 'iPhone app logs dose'], '(d) "PH"/"EGFR"');
});

test('IC-96M (#96-M) nota taşınan doğrulanmış madde cümlesi: özeti (ntT) asetatta saklıysa "notta dayanaksız sayı" bulgusu verilmez ve ndOnar cümleyi silmez; özet yoksa ya da cümle sonradan değiştiyse eski kural aynen işler', () => {
  const EKN = cut(ink, '  var ekNotaSade = function', '  var ekNota = function'), K = ndKur(degis(ink, [['  /* #81-R1 not son */', EKN + '  /* #81-R1 not son */']]));
  const oz = new Function(satir(ink, '  var kyHash = function') + '\n' + EKN + ';return ekNotaOz;')();
  const C = 'Economic context: Low socioeconomic status backgrounds yielded a substantial effect size measuring 1.751.', not = 'Explain the points on this slide. ' + C;
  const d = (ntT, n) => { const x = d1('en', n || not, ky(['2024'])); if (ntT) x.slides[1].ntT = ntT; return x; };
  const say = (x) => bul(K, x).filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM').length;
  assert.equal(say(d(null)), 1, 'özet yok: eski kural (1.751 asetatta yok)'); assert.equal(say(d([oz(C)])), 0, 'özet tutuyor: bulgu yok');
  assert.equal(say(d([oz(C)], not.replace('1.751', '1.851'))), 1, 'cümle değişti: özet tutmaz');
  const a = d([oz(C)]); assert.equal(K.ndOnar(a), 0); assert.equal(a.slides[1].notes, not, 'basımda silinmez');
  const b = d(null); assert.ok(K.ndOnar(b) >= 1); assert.ok(!/1\.751/.test(b.slides[1].notes), 'özet yoksa eski davranış: cümle nottan çıkar');
  assert.equal(bul(ND1, d([oz(C)])).filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM').length, 1, 'dilimde ekNotaOz yoksa (typeof koruması) eski kural');
});

test('IC-AG hiçbir test ağa çıkmadı', () => { assert.equal(AG, 0); });

summary();
