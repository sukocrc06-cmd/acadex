/* ==========================================================================
   ACADEX — SUNUM İÇERİK BÜTÜNLÜĞÜ TESTLERİ (tests/sunum-icerik-butunlugu.js)

   NEDEN VAR (29.11.2026, #68 Phase 13):
     - Benchmark A/B/C (fixtures/icerik-butunlugu-*.json, canlı yanıtların kişisel veri içermeyen kopyası): sunucu n−2
       içerik asetatı üretiyordu, istemci sayiAyarla fazlayı KONUMLA, sonuçtan hemen önceden atıyordu. Atılanlar tam da
       sınırlılık (A), karşılaştırma (B), tablo + kurgusal veri uyarısı (C) oldu. Şimdi: sunucuya contentCount gider,
       fazla önce birleşir, sonra gündem bırakılır, en son en az bilgi taşıyan KRİTİK OLMAYAN asetat çıkar; kullanıcının
       istediği bölüm hiç çıkmaz, birleşen/çıkan başlıklarla söylenir.
     - Veri bütünlüğü bvBulgu (yalnız bulgu, metne dokunmaz): Ç1–Ç4 → yıl, gelir ↔ LTV, 2015–2025 toplamı → 2025,
       güneş+rüzgâr → "yenilenebilir", yüzey → hava sıcaklığı, Karşıyaka ↔ Harare, kurgusal veriye web atfı.
       Error bulgu varsa qaIcerik durumu 'error' (görsel onay tek başına geçirmez).
     - Kurgusal veri asetatı web kaynağına bağlanmaz (bvSoy); kavram/formül asetatı kaynağını korur ve onunla birleşmez.
     - Talimat ≤1000 harf (istemci + sunucu), yeni model çağrısı yok.
     Bu testler deterministiktir: gerçek model çıktısının anlamını değil, kesme/birleştirme ve denetimin davranışını ölçer.

   Bölümler:  A sayı ve koruma (1–4, 13, 14) · B veri bütünlüğü (5–8) · C sentetik/harici (9, 12) · D talimat (10) ·
              E QA kapısı ve #67 (11) · F sözleşme.
   Çalıştırma:  node tests/sunum-icerik-butunlugu.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadFromSource, makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const srv = read(SRV_PATH);
const html = read('dashboard.html');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FX = {};
['A', 'B', 'C'].forEach((k) => { FX[k] = JSON.parse(read('tests/fixtures/icerik-butunlugu-' + k + '.json')); });

/* ---------- istemci dilimleri ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
/* #71: fromResearch grafiği chartNum/chartSay ile okur (eksik değer null kalır, 0 olmaz) */
const CN = new Function('arr', ink.match(/  var chartNum = function[^\n]+/)[0] + ink.match(/  var chartVals = function[^\n]+/)[0] + ink.match(/  var chartSay = function[^\n]+/)[0] + ';return { chartNum, chartSay };')(arr);
const fromResearch = new Function('arr', 'txt', 'chartNum', 'chartSay', cut(ink, '  var CH_ILERI = ', '  var chartSVG = ') + cut(ink, '  var fromResearch = function (d) {', '  /* akıllı düzen:') + ';return fromResearch;')(arr, txt, CN.chartNum, CN.chartSay);
const shape = new Function(cut(ink, '  var shape = function (out, o, title) {', '  /* opts:') + ';return shape;')();
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_ONERI = Function('return ' + cut(ink, '  var QA_ONERI = {', '\n  };\n').replace(/^ {2}var QA_ONERI = /, '') + '\n}')();
const QA_KRITIK = Function(ink.match(/  var QA_KRITIK = \{[^}]+\}/)[0] + ';return QA_KRITIK;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #68 son */');
const K = new Function('arr', 'ICERIK', SA + BV + ';return { sayiAyarla, icerikKapasite, saTalep, bvKur, bvBulgu, bvSoy, bvVeri };')(arr, ICERIK);
const UR = new Function(ink.match(/  var UR_NOT_MAX = [^\n]+/)[0] + ';return { UR_NOT_MAX, urNot };')();
/* QA kapısı: sunum-uretim-kalitesi.js ile aynı dilim + #68 bloğu (bvBulgu kapsamda) */
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const titleKey = new Function(ink.match(/  var titleKey = function[^\n]+/)[0] + ';return titleKey;')();
const kyNorm = new Function(ink.match(/  var kyNorm = function[^\n]+/)[0] + ';return kyNorm;')();
const kunyeSahibi = new Function(ink.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
const ANL = cut(ink, '  var qaKok = function', '  /* ---------- PHASE 6: BİRLEŞİK DENETİM');
const QI = cut(ink, '  var qaIcerik = function (d) {', '  var qaTeknik = function');
/* #74-R2 (R2-03): qaIcerik uyarı satırlarını uySatir/uyGuven ile sınıflar; kesit gerçek yolu taşımalı (yoksa ReferenceError) */
const UY = cut(ink, '  /* #74-R2 (R2-03)', '  var uyIsaret = function');
const qaYap = (bvVar) => new Function('arr', 'titleKey', 'titleOf', 'ICERIK', 'DECOR', 'kunyeSahibi', 'deckKey', 'kyNorm', 'idGuncel', 'kyKayit', 'kkGruplar', 'kkBulgu',
  (bvVar ? cut(ink, '  var SA_KRITIK', '  var sayiAyarla') + BV : '') + 'var deck = null;' + UY + ANL + QI + ';return qaIcerik;')(arr, titleKey, titleOf, ICERIK, { mark: 1, arrow: 1, rect: 1, ellipse: 1 }, kunyeSahibi, () => 'k', kyNorm, (r) => !!(r && r.kontrol && r.kontrol.guncel), () => ({}), () => ({}), () => {});      /* #52 nitelik bulguları bu dosyanın konusu değil */
const qaIcerik = qaYap(true), qaIcerik0 = qaYap(false);

/* sunucudan gelen yanıtı makeOutline'ın araştırma kolundaki sırayla işler (ağ yok) */
const uret = (F, n) => {
  const r = fromResearch(kopya(F.sunucu)), pm = {}, B = K.bvKur(F.not);
  const govde = kopya(r.items.filter((x) => x.t));
  const out = shape(r.items, { n: n, pm: pm, researched: true, ai: true }, r.title);
  if (B.sentetik) B.soyulan = K.bvSoy(out, B);
  K.sayiAyarla(out, n, pm, r.sources.length ? 1 : 0, F.not);
  return { r, pm, B, out, govde, ic: out.filter((s) => !/^(cover|end|refs)$/.test(s.k)) };
};
const varMi = (o, re) => o.ic.some((s) => re.test(s.t) || (o.pm.sayi.birlesen || []).some((x) => x.t === s.t && (re.test(x.a) || re.test(x.b))));
const bulgu = (deck, not) => { const d = kopya(deck); d.butunluk = K.bvKur(not); const b = []; const p0 = K.bvBulgu(d, b); return { p0, b, kod: (c, n) => b.filter((z) => z.code === c && (n == null || z.slide === n)) }; };
/* tek asetatlı küçük deste (B bölümünün kontrollü önce/sonra karşılığı) */
const deste = (satirlar, kaynaklar, iddiaKanit) => ({ title: 't', lang: 'tr', kaynaklar: kaynaklar || [], slides: [
  { id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }] },
  { id: 's2', lay: 'list', els: [{ id: 'e1', type: 'h', text: 'Bulgular' }, { id: 'e2', type: 'ul', text: satirlar.join('\n'), iddia: iddiaKanit ? satirlar.map((t, i) => ({ cid: 'c' + i, text: t, durum: 'unverified', kanit: iddiaKanit })) : undefined }] }] });

/* ========== A. sayı ve koruma ========== */
test('A1 (1) 8 içerik asetatı, 10 sınırı: sayı aşılmaz, sessiz kayıp yok, sonuç ve kapak yerinde', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const o = uret(FX[k], 10), s = o.pm.sayi;
    assert.equal(o.govde.length, 8, k + ': sunucu 8 içerik asetatı döndürmüştü');
    assert.ok(s.toplam <= 10, k + ': toplam ' + s.toplam);
    assert.equal(o.out[0].k, 'cover'); assert.equal(o.out[o.out.length - 1].k, 'end');
    assert.ok(/^Sonuç|Temel Çıkarımlar/.test(o.ic[o.ic.length - 1].t), k + ': son içerik sonuç asetatı');
    assert.deepEqual(s.cikan, [], k + ': hiçbir asetat çıkarılmadı (birleşti)');
    assert.deepEqual(s.kritikCikan, []);
    assert.equal(s.kesilen, s.birlesen.length + s.cikan.length, k + ': kesilen = birleşen + çıkan');
    /* her sunucu başlığı ya kendi asetatında ya birleşen kaydında */
    o.govde.forEach((g) => assert.ok(o.ic.some((x) => x.t === g.t) || s.birlesen.some((x) => x.a === g.t || x.b === g.t), k + ': kayıp başlık ' + g.t));
  });
});

test('A2 (2) sınırlılık asetatı korunur — önce: son destede yoktu', () => {
  const eski = FX.A.deste.slides.map((s) => s.els.filter((e) => e.type === 'h').map((e) => e.text).join(' '));
  assert.ok(!eski.some((t) => /Sınırlılık/.test(t)), 'önce: A son destesinde sınırlılık asetatı yok');
  assert.ok(varMi(uret(FX.A, 10), /Sınırlılık/), 'sonra: sınırlılık asetatı var');
  assert.ok(varMi(uret(FX.C, 10), /Sınırlamalar/), 'C: sınırlamalar asetatı var');
});

test('A3 (3) kurgusal veri uyarısı korunur', () => {
  const eski = FX.C.deste.slides.slice(1).map((s) => s.els.map((e) => e.text || '').join(' ')).join(' ');
  assert.ok(!/yalnızca kurgusal|kurgusal veri/i.test(eski.replace(FX.C.deste.slides[0].els.map((e) => e.text || '').join(' '), '')), 'önce: uyarı maddesi yoktu');
  const o = uret(FX.C, 10);
  assert.ok(o.ic.some((s) => arr(s.b).some((b) => /kurgusal/i.test(b))), 'sonra: kurgusal uyarısı bir maddede');
  assert.ok(o.ic.some((s) => s.k === 'table'), 'C: tablo asetatı da korunur');
});

test('A4 (4) karşılaştırma asetatı korunur', () => {
  const o = uret(FX.B, 10);
  assert.ok(o.ic.some((s) => s.k === 'two' && /vs|Karşılaştır/i.test(s.t)), 'B: karşılaştırma (two) asetatı');
  assert.ok(!FX.B.deste.slides.some((s) => s.lay === 'two'), 'önce: son destede yoktu');
  assert.equal(o.pm.sayi.gundemYok, 1, 'B: yer gündemden açıldı');
});

test('A5 (13) birleştirmeden sonra sıra korunur', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const o = uret(FX[k], 10), sira = o.govde.map((g) => g.t);
    const yer = o.ic.map((s) => { const b = o.pm.sayi.birlesen.find((x) => x.t === s.t); return sira.indexOf(b ? b.a : s.t); });
    assert.ok(yer.every((v) => v >= 0), k + ': her asetat sunucu sırasında bulunur');
    assert.deepEqual(yer, yer.slice().sort((a, b) => a - b), k + ': sıra');
  });
});

test('A6 (14) grafik ve tablo verisi değişmez', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const o = uret(FX[k], 10);
    o.ic.filter((s) => s.data).forEach((s) => { const g = o.govde.find((x) => x.t === s.t); assert.ok(g, k + ': ' + s.t); assert.deepEqual(s.data, g.data, k + ': veri ' + s.t); });
    assert.ok(o.ic.filter((s) => s.data).length >= (k === 'A' ? 0 : 1));
  });
});

test('A7 kurgusal veri asetatı kaynaklı kavram asetatıyla birleşmez; sıkışırsa kritik olmayan çıkar, kritik en son', () => {
  const o = uret(FX.C, 10), f = o.ic.find((s) => /Formül/.test(s.t));
  assert.ok(f && !f.kurgu && arr(f.src).length, 'formül asetatı ayrı ve kaynaklı');
  o.pm.sayi.birlesen.forEach((x) => { const a = o.govde.find((g) => g.t === x.a), b = o.govde.find((g) => g.t === x.b); assert.ok(a && b); });
  const o6 = uret(FX.A, 7);      /* oda daralınca: kritik (sınırlılık) ve sonuç kalır */
  assert.ok(o6.pm.sayi.toplam <= 7);
  assert.ok(varMi(o6, /Sınırlılık/), 'sınırlılık 7 asetatta da kalır');
  assert.ok(/^Sonuç/.test(o6.ic[o6.ic.length - 1].t));
  assert.equal(K.icerikKapasite(10, 1), 6); assert.equal(K.icerikKapasite(10, 0), 7); assert.equal(K.icerikKapasite(3, 1), 1);
});

/* #96-K (gerçek makale kabulü 12.12.2026): sunucu özgün belgeden 9 içerik asetatı yazdı; istemci özet kartından 2 tablo + 2 formül asetatı ekledi, 12 sayfaya
   sığdırırken veri taşıyan kart asetatları "en son çıkar" sayıldı ve modelin bağlam, öneri, sentez asetatları (liste) düştü. Aşağıdaki dizi o desteyle aynı biçimde. */
test('A8b (#96-K) belge yolunda karttan eklenen ham tablo/formül asetatı (kartEk) sayfa sınırında modelin yazdığı asetattan ÖNCE çıkar; işaret yoksa eski sıra; notta adıyla istenen kart görseli kalır', () => {
  const MODEL = [['Evaluating the evidence', 'stat'], ['Theoretical framework', 'list'], ['Effect sizes by domain', 'list'], ['Learner and tool moderators', 'two'], ['Methodological design choices', 'table'], ['Contextual moderating factors', 'list'], ['Publication bias adjustments', 'table'], ['Instructional guidance', 'list'], ['Synthesis of evidence', 'list']];
  const kurD = (isaret) => [{ t: 'K', k: 'cover', b: [] }].concat(MODEL.map(([t, k]) => ({ t, k, b: ['a one two three', 'b four five six', 'c seven eight nine', 'd ten eleven twelve'], data: /table|stat/.test(k) ? { headers: ['h'], rows: [['1']] } : null })))
    .concat([{ t: 'Summary of major meta-analyses', k: 'table', b: [], data: { headers: ['a'], rows: [['1']] } }, { t: 'Theoretical framework and rationale', k: 'table', b: [], data: { headers: ['a'], rows: [['1']] } }, { t: 'Key formulas', k: 'math', b: [], data: [{ latex: 'g' }] }, { t: 'More formulas', k: 'math', b: [], data: [{ latex: 'd' }] }].map((x) => isaret ? Object.assign(x, { kartEk: 1 }) : x))
    .concat([{ t: 'Thank you', k: 'end', b: [] }]);
  const kalan = (st) => MODEL.filter(([t]) => st.some((s) => s.t === t || String(s.t).split(' · ').includes(t))).length;
  { const st = kurD(1), pm = { lang: 'en' }; K.sayiAyarla(st, 12, pm, 0, '');
    assert.equal(kalan(st), 9, 'modelin dokuz içerik asetatı kalır: ' + st.map((s) => s.t).join(' | ')); assert.deepEqual(pm.sayi.cikan, [], 'model asetatı çıkarılmadı'); assert.deepEqual(pm.sayi.birlesen, []);
    assert.deepEqual(pm.sayi.kartCikan.slice().sort(), ['Key formulas', 'More formulas', 'Summary of major meta-analyses', 'Theoretical framework and rationale'], 'kart ekleri çıktı ve kayda geçti');
    assert.equal(st[st.length - 2].t, 'Synthesis of evidence', 'deste modelin sentez asetatıyla biter'); assert.ok(pm.sayi.toplam <= 12); }
  { const st = kurD(1), pm = { lang: 'en' }; K.sayiAyarla(st, 15, pm, 0, '');      /* yer varsa kart görseli girer */
    assert.equal(kalan(st), 9); assert.ok(st.some((s) => s.kartEk), 'boş yer kart görseliyle dolar'); assert.ok(pm.sayi.toplam <= 15); }
  { const st = kurD(1), pm = { lang: 'en' }; K.sayiAyarla(st, 12, pm, 0, 'Key formulas asetatını mutlaka koy');      /* kullanıcı adıyla istediyse çıkmaz */
    assert.ok(st.some((s) => s.t === 'Key formulas'), 'istenen kart görseli kalır'); assert.ok(!pm.sayi.kartCikan.includes('Key formulas')); }
  { const st = kurD(0), pm = { lang: 'en' }; K.sayiAyarla(st, 12, pm, 0, '');      /* işaret yok (yönetmen/yerel yol): eski sıra, kart tablosu/formülü kalır, model listeleri düşer */
    assert.deepEqual(pm.sayi.kartCikan, []); assert.ok(kalan(st) < 9, 'eski davranış yeniden üretildi: ' + kalan(st) + '/9'); assert.ok(st.some((s) => s.t === 'More formulas')); }
  assert.match(ink, /if \(\(o\.researched && plotMeta\.via === 'docstory'\) \|\| plotMeta\.via === 'local'\) v\.forEach\(function \(x\) \{ x\.kartEk = 1; \}\);/, 'işaret yalnız belge yolunda (docstory) ve #96-M ile kullanıcının seçtiği yerel taslakta (local) konur; web/kart yolu aynı');
});

test('A8 kullanıcının adıyla istediği bölüm hiç çıkmaz; sığmazsa fazla söylenir', () => {
  const st = [{ t: 'K', k: 'cover', b: [] }].concat(['Bir', 'İki', 'Üç', 'Dört', 'Sınırlılıklar', 'Sonuç'].map((t) => ({ t, k: 'stat', b: ['x'], data: { stats: [] } }))).concat([{ t: 'Son', k: 'end', b: [] }]);
  const pm = {}; K.sayiAyarla(st, 5, pm, 0, 'sınırlılıkları mutlaka koy');
  assert.ok(st.some((s) => s.t === 'Sınırlılıklar'));
  assert.ok(st.some((s) => s.t === 'Sonuç'));
  assert.ok(pm.sayi.toplam <= 5 || pm.sayi.fazla > 0);
  assert.equal(pm.sayi.cikan.length, pm.sayi.kesilen);
});

/* #78 (B): model istenenden az içerik asetatı yazınca tek güvenli tamamlama uzun listeyi bölmek; uydurma yok, aday yoksa eksik dürüst */
test('A9 #78 eksik üretim: ≥6 maddeli liste iki yarıya bölünür (köken/uyarı birlikte), yeni madde yok; aday yoksa eksik söylenir; mutasyon', () => {
  const kur = () => [{ t: 'K', k: 'cover', b: [] }, { t: 'Bulgular', k: 'list', b: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'], pv: [['s1:p1'], [], [], [], ['s2:p1'], [], []], src: [1, 2], warnI: [1, 5], why: { 1: 'w1', 5: 'w5' }, fixed: [{ i: 4, was: 'x' }], notes: 'not' },
    { t: 'Yöntem', k: 'list', b: ['m1', 'm2'] }, { t: 'Veri', k: 'chart', b: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'], data: { chart: {} } }, { t: 'Son', k: 'end', b: [] }];
  const st = kur(), pm = { lang: 'tr' }; K.sayiAyarla(st, 7, pm, 1, '');
  const g = st.filter((x) => !/^(cover|end)$/.test(x.k)), b1 = st.find((x) => x.t === 'Bulgular'), b2 = st.find((x) => x.t === 'Bulgular (devam)');
  assert.equal(g.length, 4, '7 − kapak − kapanış − kaynakça = 4 içerik; model 3 yazdı, bölme 4 yapar');
  assert.deepEqual(b1.b.concat(b2.b), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'], 'madde sırası ve sayısı aynı, yeni madde yok');
  assert.deepEqual([b1.b.length, b2.b.length], [4, 3]);
  assert.deepEqual(b2.pv, [['s2:p1'], [], []]); assert.deepEqual(b1.warnI, [1]); assert.deepEqual(b2.warnI, [1]); assert.equal(b2.why[1], 'w5'); assert.equal(b2.fixed[0].i, 0);
  assert.equal(b2.notes, '', 'not çoğaltılmaz'); assert.deepEqual(b2.src, [1, 2]); assert.equal(st.indexOf(b2), st.indexOf(b1) + 1);
  assert.equal(st.find((x) => x.t === 'Veri').b.length, 6, 'veri asetatı bölünmez');
  assert.deepEqual(pm.sayi.bolunen, ['Bulgular']); assert.equal(pm.sayi.eksik, 0);
  const en = kur(), pe = { lang: 'en' }; K.sayiAyarla(en, 7, pe, 1, ''); assert.ok(en.some((x) => x.t === 'Bulgular (continued)'));
  const az = kur(); az[1].b = az[1].b.slice(0, 5); const pa = {}; K.sayiAyarla(az, 8, pa, 1, '');
  assert.equal(pa.sayi.bolunen.length, 0, '5 madde bölünmez (yarısı 2 maddelik zayıf asetat olurdu)'); assert.ok(pa.sayi.eksik > 0, 'eksik dürüstçe söylenir');
  const MUT = new Function('arr', 'ICERIK', SA.replace('while (g.length < hedef) {', 'while (false) {') + BV + ';return { sayiAyarla };')(arr, ICERIK);
  const m = kur(), pmm = { lang: 'tr' }; MUT.sayiAyarla(m, 7, pmm, 1, ''); assert.ok(pmm.sayi.eksik > 0, 'mutasyon: bölme kalkınca eksik kalır');
});

/* ========== B. veri bütünlüğü ========== */
test('B1 (5) Ç1–Ç4 yıla dönerse PERIOD_CHANGED (önce), çeyrek kalırsa bulgu yok (sonra)', () => {
  const o = bulgu(FX.C.deste, FX.C.not);
  assert.ok(o.kod('PERIOD_CHANGED').length >= 3, 'önce: C destesinde Ç1–Ç4 yerine 2022→2025');
  const iyi = bulgu(deste(['CAC: Ç1 120 USD → Ç4 95 USD']), FX.C.not);
  assert.equal(iyi.kod('PERIOD_CHANGED').length, 0);
  const kotu = bulgu(deste(['CAC: 2022 120 USD → 2025 95 USD']), FX.C.not);
  assert.equal(kotu.kod('PERIOD_CHANGED').length, 1);
});

test('B2 (6) gelir (bin USD) ↔ LTV karışması METRIC_MISLABELED', () => {
  assert.equal(bulgu(FX.C.deste, FX.C.not).kod('METRIC_MISLABELED', 3).length, 1, 'önce: asetat 3 "gelir" diyor, değerler LTV');
  assert.equal(bulgu(deste(['Gelir: Ç1 240 → Ç4 360 bin USD']), FX.C.not).kod('METRIC_MISLABELED').length, 0);
  assert.equal(bulgu(deste(['Müşteri başına gelir: 360 USD → 450 USD']), FX.C.not).kod('METRIC_MISLABELED').length, 1);
  assert.equal(bulgu(deste(['Gelir: Ç1 240 → Ç4 360 USD']), FX.C.not).kod('UNIT_CHANGED').length, 1, 'bin USD → USD birim değişimi');
});

test('B3 (7) 2015–2025 toplamı 2025 değeri gibi yazılırsa CUMULATIVE_AS_ANNUAL', () => {
  const o = bulgu(FX.B.deste, FX.B.not);
  assert.equal(o.kod('CUMULATIVE_AS_ANNUAL', 8).length, 1, 'önce: sonuç asetatı');
  assert.ok(o.kod('METRIC_SCOPE_CHANGED').length >= 1, 'güneş+rüzgâr → yenilenebilir');
  const ky = FX.B.deste.kaynaklar, kn = [{ sid: ky.find((k) => arr(k.parca).some((p) => /442,2/.test(p.metin))).sid, rol: 'aday' }];
  assert.equal(bulgu(deste(['2015–2025 toplam güneş ve rüzgâr üretimi 442,2 TWh'], ky, kn), FX.B.not).kod('CUMULATIVE_AS_ANNUAL').length, 0);
  assert.equal(bulgu(deste(['2025 güneş ve rüzgâr üretimi 442,2 TWh'], ky, kn), FX.B.not).kod('CUMULATIVE_AS_ANNUAL').length, 1);
  assert.equal(bulgu(deste(['2025 güneş ve rüzgâr kurulu gücü 442,2 GW'], ky, kn), FX.B.not).kod('UNIT_CHANGED').length, 1, 'TWh → GW');
});

test('B3b #90 §8 karışık MW/MWh tablosu: "500 kWh – 1 MWh" satırı kaynağın "1 MW + 2 MWh" cümlesindeki 1 MW ile birim değişimi sayılmaz; gerçek değişim (yalnız "2 MWh" → "2 MW") yine kritik', () => {
  const ky = [{ sid: 'sbess', n: 1, tur: 'web', baslik: 'BESS maliyet', url: 'https://example.com/bess', site: 'example.com', parca: [{ pid: 'pb1', metin: 'Fayda ölçeğinde konteyner sistemleri 1 MW + 2 MWh yapılandırmasında sunulur.' }, { pid: 'pb2', metin: 'Saha depolaması tek konteynerde 2 MWh kapasite sağlar.' }] }];
  const kn = (pid) => [{ sid: 'sbess', pid: pid, rol: 'aday' }];
  assert.equal(bulgu(deste(['Orta Ölçekli C&I: 500 kWh - 1 MWh kapasite'], ky, kn('pb1')), '').kod('UNIT_CHANGED').length, 0, 'aralık ucu + kaynak iki birimi ayrı veriyor: yanlış kritik');
  assert.equal(bulgu(deste(['Fayda ölçeğinde sistem 1 MWh'], ky, kn('pb1')), '').kod('UNIT_CHANGED').length, 0, 'kaynak cümlesi MWh de kullanıyor: eşleşen 1 başka büyüklüğün değeri');
  assert.equal(bulgu(deste(['Saha depolaması tek konteynerde 2 MW kapasite sağlar'], ky, kn('pb2')), '').kod('UNIT_CHANGED').length, 1, 'gerçek birim değişimi (MWh → MW) bulunmalı');
  assert.equal(bulgu(deste(['Konteyner 1 MW güç sunar'], [{ ...ky[0], parca: [{ pid: 'pb3', metin: 'Konteyner 1 MWh enerji depolar.' }] }], kn('pb3')), '').kod('UNIT_CHANGED').length, 1, 'MWh → MW (tek birimli kaynak) bulunmalı');
});

test('B4 (8) Karşıyaka satırı Harare kaynağına bağlıysa GEO_MISMATCH; yüzey → hava METRIC_SCOPE_CHANGED', () => {
  const o = bulgu(FX.A.deste, FX.A.not);
  assert.equal(o.kod('GEO_MISMATCH', 7).length, 1);
  assert.ok(o.kod('METRIC_SCOPE_CHANGED', 8).length, 'sonuçta "yüzey" düştü');
  assert.ok(o.kod('CITATION_NOT_IN_SOURCES').length >= 1, 'kaynakçada olmayan yazar-yıl atfı');
  assert.ok(!o.b.some((z) => z.code === 'CITATION_NOT_IN_SOURCES' && /SCIRP/.test(z.why)), 'SCIRP kaynak sitesinde var (ı/i tuzağı)');
  const ky = FX.A.deste.kaynaklar, kar = ky.find((k) => /Karşıyaka/.test(k.baslik));
  assert.equal(bulgu(deste(['Karşıyaka’da yüzey sıcaklığı 2 °C azaldı'], ky, [{ sid: kar.sid, rol: 'aday' }]), FX.A.not).kod('GEO_MISMATCH').length, 0);
});

test('B5 bvBulgu desteyi değiştirmez (sid, cid, metin, iddia aynı)', () => {
  ['A', 'B', 'C'].forEach((k) => { const d = kopya(FX[k].deste); d.butunluk = K.bvKur(FX[k].not); const once = JSON.stringify(d); K.bvBulgu(d, []); assert.equal(JSON.stringify(d), once, k); });
});

/* ========== C. sentetik / harici ========== */
test('C0 (ALE) formül atfı ≠ değer atfı: satırda görünür atıf sayının yan cümlesinde değilse öğenin kanıt kaydı tek başına SYNTHETIC_CITED yapmaz; atıf görünmüyorsa ya da değerin yanındaysa bulgu aynen', () => {
  const dene = (metin) => { const D = kopya(FX.C.deste), e = D.slides[6].els.find((x) => x.id === 'mx11o0o6qb53'); assert.ok(e && e.iddia && e.iddia[0].kanit.length, 'öğe kanıt kaydı taşıyor'); e.text = metin; e.iddia[0].text = metin.replace(/\s*\[\d+\]/g, ''); return bulgu(D, FX.C.not).kod('SYNTHETIC_CITED', 7).filter((z) => z.el === e.id).length; };
  assert.equal(dene('360 USD (2022) → 450 USD (2025) – marj ve churn iyileşmesiyle artıyor.'), 1, 'atıf görünmüyor, kanıt kaydı web kaynağında: bulgu kalır');
  assert.equal(dene('LTV, müşteri başına gelirin brüt marj ve ömürle çarpımıdır [1]; kurgusal şirkette 360 USD (2022) → 450 USD (2025).'), 0, 'atıf formülün yan cümlesinde: değer kaynağa bağlanmış değil');
  assert.equal(dene('Kurgusal şirkette 360 USD (2022) → 450 USD (2025) [1].'), 1, 'atıf değerin yanında: bulgu kalır');
});
test('C1 (9) kurgusal veri asetatı web kaynağına bağlanmaz; kavram asetatı bağlı kalır', () => {
  const o = uret(FX.C, 10);
  assert.ok(o.B.sentetik);
  assert.ok(o.B.soyulan.length >= 4, 'soyulan: ' + o.B.soyulan.length);
  o.ic.filter((s) => s.kurgu).forEach((s) => { assert.deepEqual(arr(s.src), [], s.t); assert.ok(arr(s.pv).every((p) => !arr(p).length), s.t); });
  assert.ok(o.ic.some((s) => !s.kurgu && arr(s.src).length), 'kavram/formül asetatı kaynaklı');
  /* önce: aynı değerler web atfıyla geliyordu */
  assert.ok(bulgu(FX.C.deste, FX.C.not).kod('SYNTHETIC_CITED').length >= 3);
  assert.equal(bulgu(FX.C.deste, FX.C.not).kod('NOTES_SOURCES_CONFLICT').length, 1, 'kaynakça notu "bütün veriler bu kaynaklardan"');
  /* kurgusal olmayan destede soyma yok */
  ['A', 'B'].forEach((k) => { const u = uret(FX[k], 10); assert.ok(!u.B.sentetik); assert.ok(!u.ic.some((s) => s.kurgu)); });
});

test('C2 (12) kaynak ve iddia kimlikleri (sid/pid/cid) korunur; durum unverified kalır', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const d = kopya(FX[k].deste), sid = d.kaynaklar.map((x) => x.sid).join(), cid = [];
    d.slides.forEach((s) => s.els.forEach((e) => arr(e.iddia).forEach((i) => cid.push(i.cid + i.durum))));
    d.butunluk = K.bvKur(FX[k].not); const q = qaIcerik(d);
    assert.equal(d.kaynaklar.map((x) => x.sid).join(), sid);
    const cid2 = []; d.slides.forEach((s) => s.els.forEach((e) => arr(e.iddia).forEach((i) => cid2.push(i.cid + i.durum))));
    assert.deepEqual(cid2, cid); assert.ok(cid.every((c) => /unverified$/.test(c)));
    assert.ok(q.bulgu.length);
  });
});

test('C3 kurgusal kaynakça notu ve gerçek kaynakça sözleşmesi', () => {
  assert.ok(/kullanıcının verdiği kurgusal verilerdir; kaynaklar yalnız kavram ve formülleri destekler/.test(ink));
  assert.ok(/fictional data you were given; these sources only support the concepts/.test(ink));
  assert.ok(/if \(bv\.sentetik\) bv\.soyulan = bvSoy\(out, bv\);[^\n]*\n(?:\s*var kg = kgKur\(out, bv\);[^\n]*\n)?(?:\s*if \(typeof tmTamamla === 'function'\) tmTamamla\(out, bv, plotMeta[^\n]*\n)?(?:\s*if \(typeof ikiTabloKur === 'function'\)[^\n]*\n)?(?:\s*if \(typeof gpSeritProfil === 'function'\)[^\n]*\n(?:[^\n]*tmTamamla[^\n]*\n)?)?(?:\s*atifSrcKat\(out, srcs,[^\n]*\n)?\s*if \(o\.n > 0\) sayiAyarla\(out, \+o\.n, plotMeta/.test(ink), 'soyma birleştirmeden önce');
  assert.ok(/USER DATA/.test(srv), 'sunucu istem kuralı');
});

/* ========== D. talimat ========== */
test('D1 (10) 200–1000 harflik talimat kesilmez; sayaç ve sınır iki yanda 1000', () => {
  const t = (FX.C.asil + ' ').repeat(12).slice(0, 2400).trim();
  assert.ok(t.length > 1100 && t.length <= 2500);  /* #A1: epi istemi 1111 harf 1000'de kesiliyordu */
  assert.equal(UR.urNot(t), t);
  assert.equal(UR.UR_NOT_MAX, 2500);
  [FX.A.asil, FX.B.asil, FX.C.asil].forEach((a) => { assert.ok(a.length > 300); assert.equal(UR.urNot(a), a.replace(/\s+/g, ' ').trim()); });
  const F = loadFromSource(SRV_PATH, ['UR_TALIMAT_MAX', 'urTalimatTam', 'urTalimat']);
  assert.equal(F.UR_TALIMAT_MAX, 2500); assert.equal(F.urTalimat(t), t);
  assert.ok(/maxlength="2500"[^>]*data-pl-not|data-pl-not[^>]*maxlength="2500"/.test(html));
  assert.ok(/data-pl-not-say=""[^>]*>0 \/ 2500</.test(html));
  assert.equal(UR.urNot(''), '', 'boş not eski davranış');
});

test('D2 sunucu contentCount sınırlı ve yeni model çağrısı yok', () => {
  assert.ok(/const nc = Number\.isInteger\(Number\(body\?\.contentCount\)\)[^\n]+<= n - 2 \? Number\(body\.contentCount\) : n - 2;/.test(srv));
  assert.ok(/Write \$\{nc\} content slides/.test(srv));
  assert.equal((ink.match(/contentCount: icerikKapasite\(o\.n, (?:[01]|kaynakcaYeri\(o\.not\))\)/g) || []).length >= 2, true);      /* #81: web yolunda kaynakça yeri sentetik notta 0 (tests/sunum-81-sayim.js) */
  const blok = BV; assert.ok(!/\bfn\(|fetch|XMLHttpRequest|invoke|\.rpc\(|\.from\(|localStorage|setTimeout/.test(blok + SA.slice(SA.indexOf('  var icerikKapasite'))));
});

/* ========== E. QA kapısı ve #67 ========== */
test('E1 P0 varsa qaIcerik durumu error; görsel onay tek başına geçirmez', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const d = kopya(FX[k].deste); d.butunluk = K.bvKur(FX[k].not);
    const q = qaIcerik(d);
    assert.equal(q.durum, 'error', k); assert.ok(/Veri bütünlüğü hatası/.test(q.not), k);
    assert.ok(q.bulgu.some((b) => QA_KRITIK[b.code]), k + ': kritik kod');
  });
  /* temiz deste: kapı kapanmaz */
  const t = deste(['Kentsel yeşil alanlar gölge sağlar']); t.butunluk = K.bvKur('');
  assert.notEqual(qaIcerik(t).durum, 'error');
});

test('E2 (11) #67 korunur: sonuçtaki yeni sayı uyarısı aynı, metin değişmez', () => {
  const d = kopya(FX.C.deste);
  const a = qaIcerik0(kopya(d)).bulgu.filter((b) => b.code === 'CONCLUSION_NEW_CLAIM').map((b) => b.slide + b.why);
  const dd = kopya(d); dd.butunluk = K.bvKur(FX.C.not); const once = JSON.stringify(dd);
  const b = qaIcerik(dd).bulgu.filter((x) => x.code === 'CONCLUSION_NEW_CLAIM').map((x) => x.slide + x.why);
  assert.deepEqual(b, a); assert.ok(a.length >= 1, 'C: 4,7 sonuçta yeni');
  assert.equal(JSON.stringify(dd), once, 'QA içeriği değiştirmez');
});

/* ========== F. sözleşme ========== */
test('F1 kodlar ICERIK/QA_ONERI/QA_KRITIK içinde; teknik önek yok', () => {
  const kod = ['SECTION_DROPPED', 'CONTENT_DROPPED', 'SECTIONS_MERGED', 'PERIOD_CHANGED', 'METRIC_MISLABELED', 'UNIT_CHANGED', 'CUMULATIVE_AS_ANNUAL', 'METRIC_SCOPE_CHANGED', 'GEO_MISMATCH', 'SYNTHETIC_CITED', 'NOTES_SOURCES_CONFLICT', 'CITATION_NOT_IN_SOURCES'];
  kod.forEach((c) => { assert.ok(ICERIK[c], c); assert.ok(Array.isArray(ICERIK[c]) && ICERIK[c][1] && ICERIK[c][2], c); assert.ok(Array.isArray(QA_ONERI[c]) && QA_ONERI[c][0] && QA_ONERI[c][1], c); assert.ok(!/^(CHART_|SLIDE_|EXPORT_|PDF_|PPTX_)/.test(c)); });
  ['SECTION_DROPPED', 'PERIOD_CHANGED', 'METRIC_MISLABELED', 'UNIT_CHANGED', 'CUMULATIVE_AS_ANNUAL', 'GEO_MISMATCH', 'SYNTHETIC_CITED'].forEach((c) => assert.ok(QA_KRITIK[c], c));
  assert.equal(ICERIK.SECTIONS_MERGED[0], 'info'); assert.equal(ICERIK.CONTENT_DROPPED[0], 'warning'); assert.equal(ICERIK.CITATION_NOT_IN_SOURCES[0], 'warning');
  ['SECTION_DROPPED', 'PERIOD_CHANGED', 'METRIC_MISLABELED', 'UNIT_CHANGED', 'CUMULATIVE_AS_ANNUAL', 'METRIC_SCOPE_CHANGED', 'GEO_MISMATCH', 'SYNTHETIC_CITED', 'NOTES_SOURCES_CONFLICT'].forEach((c) => assert.equal(ICERIK[c][0], 'error', c));
});

test('F2 bütünlük künyesi desteyle saklanır, notun kendisi saklanmaz', () => {
  ['A', 'B', 'C'].forEach((k) => { const B = K.bvKur(FX[k].not); assert.ok(!JSON.stringify(B).includes(FX[k].not.slice(0, 40)), k); });
  assert.ok(/rows\[0\]\.content\.butunluk = d\.butunluk/.test(ink));
  assert.ok(/d\.butunluk = c0\.butunluk/.test(ink));
});

test('F3 fixture\'larda masaüstü yolu ve kişisel veri yok', () => {
  ['A', 'B', 'C'].forEach((k) => { const s = read('tests/fixtures/icerik-butunlugu-' + k + '.json'); assert.ok(!/\/Users\/|Desktop|@gmail|eyJhbGci|sb_secret/.test(s), k); });
});

summary();
