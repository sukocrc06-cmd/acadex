/* ==========================================================================
   ACADEX — SUNUM KANIT · METRİK · İDDİA BÜTÜNLÜĞÜ TESTLERİ (tests/sunum-kanit-butunlugu.js)

   NEDEN VAR (29.11.2026, #69 Phase 14):
     #68 sonrası bağımsız değerlendirme 56,3/100 (NOT READY). Benchmark desteleri (fixtures/kanit-butunlugu-*.json:
     gerçek üretim hattından çıkan destelerin kişisel veri içermeyen kopyası, `deste` + sunucu yanıtı + not):
       A  kaynakta NÜFUS için geçen %70 "sıcak ada %70 / soğuk ada %30" oldu; %30→%50 hedefi kaynakta yok;
          sonuçta "%20 artış" (+20 puan ≠ %66,7 göreli artış).
       B  not 2015–2025 toplamını (354 Mt) 2024'e taşıdı; 2025'te gerçekleşen ~40 GW "39,9 GW hedefleniyor",
          "2025 hedefi" yazıldı; istenen yıllık seri ve TEİAŞ yok.
       C  LTV/CAC tablosunda Q4 yok; LTV/CAC'den "yatırım getirisi pozitif" çıkarıldı.
     kbBulgu (js/acadex-ink.js → #69 bloğu) yalnız bulgu üretir: metne/nota/iddiaya/durum'a dokunmaz, ağ/model yok.
     Veri kimliği kbKimlik her denetimde metinden + deck.butunluk'tan türetilir (göç yok, saklanmaz).
     Bu testler deterministiktir: gerçek modelin anlam kalitesini değil, denetimin ve istemci yollarının davranışını ölçer.

   Bölümler:  A §9 maddeleri 1–14 (node, gerçek dilimler) · F sözleşme · G uçtan uca Chrome (gerçek üretim hattı, QA,
              PDF/PPTX değerleri = madde 15) · H EK GÖREV: Acadia düğmeleri / denetim / sohbet / yerleşim / marka kiti
              (model TAKLİT: sadık, bozuk, yok → yerel yedek; taklit gerçek model kalitesini KANITLAMAZ).
   Çalıştırma:  node tests/sunum-kanit-butunlugu.js     (Chrome yoksa G/H ATLANDI)
                KB_YENILE=1 → G'nin ürettiği desteyi fixture'a yazar (yalnız üretim hattı bilerek değiştiyse).
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const { TESLIM } = require('./_teslim-guncel.js');      /* #96-E2E: güncel sunucunun sürüm/derleme/teslim kapısı */

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FXP = (k) => 'tests/fixtures/kanit-butunlugu-' + k + '.json';
const FX = {};
['A', 'B', 'C'].forEach((k) => { FX[k] = JSON.parse(read(FXP(k))); });
const KB_ROI_TEST = /yatırım getiri|kâr marj/i;
const GUN = Date.UTC(2026, 10, 29);      /* kbYil d.updated'ı okur: "dönem geçti" kararı sabit tarihte */

/* ---------- istemci dilimleri (sunum-icerik-butunlugu.js ile aynı; #68 + #69 blokları) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_ONERI = Function('return ' + cut(ink, '  var QA_ONERI = {', '\n  };\n').replace(/^ {2}var QA_ONERI = /, '') + '\n}')();
const QA_KRITIK = Function(ink.match(/  var QA_KRITIK = \{[^}]+\}/)[0] + ';return QA_KRITIK;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const KB = cut(ink, '  /* #69 (Phase 14) KANIT', '  /* #69 son */');
const K = new Function('arr', 'ICERIK', SA + BV + ';return { bvKur, bvBulgu, bvSayilar, kbKur, kbBulgu, kbKimlik };')(arr, ICERIK);
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const titleKey = new Function(ink.match(/  var titleKey = function[^\n]+/)[0] + ';return titleKey;')();
const kyNorm = new Function(ink.match(/  var kyNorm = function[^\n]+/)[0] + ';return kyNorm;')();
const kunyeSahibi = new Function(ink.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
const ANL = cut(ink, '  var qaKok = function', '  /* ---------- PHASE 6: BİRLEŞİK DENETİM');
const QI = cut(ink, '  var qaIcerik = function (d) {', '  var qaTeknik = function');
const qaIcerik = new Function('arr', 'titleKey', 'titleOf', 'ICERIK', 'DECOR', 'kunyeSahibi', 'deckKey', 'kyNorm', 'idGuncel', 'kyKayit', 'kkGruplar', 'kkBulgu',
  cut(ink, '  var SA_KRITIK', '  var sayiAyarla') + BV + ANL + QI + ';return qaIcerik;')(arr, titleKey, titleOf, ICERIK, { mark: 1, arrow: 1, rect: 1, ellipse: 1 }, kunyeSahibi, () => 'k', kyNorm, (r) => !!(r && r.kontrol && r.kontrol.guncel), () => ({}), () => ({}), () => {});

/* fixture destesi: sabit tarih + nottan bütünlük künyesi (istemcinin plan yolundaki bvKur çağrısı) */
const fx = (k, f) => { const d = kopya(FX[k].deste); d.updated = GUN; d.butunluk = K.bvKur(FX[k].not); if (f) f(d); return d; };
const kb = (d) => { const b = []; const p0 = K.kbBulgu(d, b); return { p0, b, kod: (c, n) => b.filter((z) => z.code === c && (n === undefined || z.slide === n)), at: b.map((z) => z.severity[0] + ':' + z.code + '@' + z.slide) }; };
/* B'nin gerçekleşen değer kaynağı (Ember 2026) — sunucunun döndürmediği ama kullanıcının bulabileceği kaynak; istemci biçimine çevrilir */
const artiB = (d) => { const E = FX.B.ekKaynak; d.kaynaklar.push({ sid: 'wember2026', n: 7, tur: 'web', baslik: E.title, url: E.url, site: E.site, tarih: E.date, apa: E.apa, parca: E.parca.map((p, i) => ({ pid: 'wember2026.' + i, metin: p.metin, rol: 'aday' })) }); };
/* küçük deste: kapak + verilen asetatlar */
const mini = (slides, not) => ({ title: 't', lang: 'tr', updated: GUN, kaynaklar: [], butunluk: K.bvKur(not || ''), slides: [{ id: 's0', lay: 'cover', els: [{ id: 'h0', type: 'h', text: 'Kapak' }] }].concat(slides) });
const KOD69 = ['VALUE_STATUS_CHANGED', 'SERIES_VALUE_CHANGED', 'DATA_TABLE_INCOMPLETE', 'NOTES_FACT_CONFLICT', 'SERIES_PERIOD_MISSING', 'UNSUPPORTED_NUMERIC_CLAIM', 'CALCULATION_MISMATCH', 'VISUAL_DATA_MISMATCH', 'CLAIM_SCOPE_TOO_BROAD', 'REQUESTED_SOURCE_MISSING'];
const P0 = ['VALUE_STATUS_CHANGED', 'SERIES_VALUE_CHANGED', 'DATA_TABLE_INCOMPLETE', 'NOTES_FACT_CONFLICT'];
/* asetat metni (hücre ayrı: boşlukla birleşen hücreler binlik grup sanılmasın) */
const metinOf = (s, notlu) => arr(s.els).map((e) => (e.type === 'table' && e.table ? [arr(e.table.headers).join(' | ')].concat(arr(e.table.rows).map((r) => r.join(' | '))).join('\n')
  : e.type === 'chart' && e.chart ? arr(e.chart.labels).join(' | ') + ' | ' + arr(e.chart.data).join(' | ') : e.type === 'h' && /^\d{1,2}$/.test(e.text || '') ? '' : e.text || '')).join('\n') + (notlu ? '\n' + (s.notes || '') : '');
const ATIF = /\[\d+(?:\s*[,–-]\s*\d+)*\]/g;
const atifsiz = (t) => t.replace(ATIF, ' ');
const atiflar = (t) => t.match(ATIF) || [];
const IC = (x) => JSON.stringify(x, (k, v) => (/^(x|y|w|h|size)$/.test(k) ? undefined : v));
const sayilar = (t) => K.bvSayilar(t).map((x) => x.v).sort((a, b) => a - b);
const duz = (x) => (typeof x === 'string' ? [x] : typeof x === 'number' ? [String(x)] : x && typeof x === 'object' ? Object.values(x).flatMap(duz) : []);

/* ========== A. §9 maddeleri ========== */
test('A1 (1) notta 2015–2025 toplamı 2024 yılına taşınırsa NOTES_FACT_CONFLICT (P0) — önce: bulgu yoktu', () => {
  const r = kb(fx('B')), z = r.kod('NOTES_FACT_CONFLICT', 3);
  assert.equal(z.length, 1, r.at.join(' ')); assert.equal(z[0].severity, 'error');
  assert.ok(/354/.test(z[0].why) && /2024/.test(z[0].why) && /2015–2025/.test(z[0].why), z[0].why);
  assert.ok(!FX.B._qa69once.bulgu.some((x) => /NOTES_FACT/.test(x)), 'önce yakalanmıyordu');
});

test('A2 (2) 2025 gerçekleşeni "hedef" yazılırsa: kaynak yoksa yalnız uyarı (dönem geçti), gerçekleşen kaynakta varsa VALUE_STATUS_CHANGED (P0)', () => {
  const r = kb(fx('B'));
  [6, 7].forEach((n) => { const z = r.kod('UNSUPPORTED_NUMERIC_CLAIM', n); assert.equal(z.length, 1, n + ' ' + r.at.join(' ')); assert.equal(z[0].severity, 'warning'); assert.ok(/39,9 GW/.test(z[0].why) && /dönem geçti/.test(z[0].why), z[0].why); });
  assert.equal(r.kod('VALUE_STATUS_CHANGED').length, 0, 'kaynakta gerçekleşen değer yokken kesin hata verilmez');
  const p = kb(fx('B', artiB));
  [6, 7].forEach((n) => { const z = p.kod('VALUE_STATUS_CHANGED', n); assert.equal(z.length, 1, n + ' ' + p.at.join(' ')); assert.equal(z[0].severity, 'error'); assert.ok(/gerçekleşen/.test(z[0].why) && /40 GW/.test(z[0].why), z[0].why); });
  assert.equal(p.p0, 3);
});

test('A3 (3) asetat ↔ not dönem çelişkisi NOTES_FACT_CONFLICT; aynı dönem bulgu vermez', () => {
  const as = (not) => mini([{ id: 's1', lay: 'list', els: [{ id: 'h', type: 'h', text: 'Güneş kurulu gücü' }, { id: 'u', type: 'ul', text: '2022 sonunda güneş kurulu gücü 10,9 GW' }], notes: not }]);
  const r = kb(as('2023 sonunda güneş kurulu gücü 10,9 GW oldu.'));
  assert.equal(r.kod('NOTES_FACT_CONFLICT', 2).length, 1, r.at.join(' ')); assert.ok(/asetatta 2022, notta 2023/.test(r.b[0].why), r.b[0].why);
  assert.deepEqual(kb(as('2022 sonunda güneş kurulu gücü 10,9 GW oldu.')).b, []);
});

test('A4 (4) LTV/CAC tablosunda Q4 eksik → DATA_TABLE_INCOMPLETE (P0) — önce: yakalanmıyordu', () => {
  const r = kb(fx('C')), z = r.kod('DATA_TABLE_INCOMPLETE', 6);
  assert.equal(z.length, 1, r.at.join(' ')); assert.equal(z[0].severity, 'error'); assert.ok(/Q4/.test(z[0].why), z[0].why);
  assert.ok(!FX.C._qa69once.bulgu.some((x) => /TABLE_DATA/.test(x)));
  /* Q4 sütunu eklenince bulgu kalkar */
  const t = kb(fx('C', (d) => { const tb = d.slides[5].els.filter((e) => e.type === 'table')[0].table; tb.headers.push('Q4'); tb.rows[0].push('1185'); tb.rows[1].push('250'); tb.rows[2].push('4.74'); }));
  assert.equal(t.kod('DATA_TABLE_INCOMPLETE').length, 0, t.at.join(' '));
});

test('A5 (5) tablo ↔ grafik ve grafik ↔ metin değer çelişkisi VISUAL_DATA_MISMATCH (uyarı); tek tablo içinde yanlış pozitif yok', () => {
  const r = kb(mini([{ id: 's1', lay: 'table', els: [{ id: 'h', type: 'h', text: 'Güneş kurulu gücü (GW)' }, { id: 'tb', type: 'table', table: { headers: ['Yıl', 'Kurulu güç (GW)'], rows: [['2022', '10,9'], ['2024', '19,8']] } }] },
    { id: 's2', lay: 'chart', els: [{ id: 'h2', type: 'h', text: 'Güneş kurulu gücü (GW)' }, { id: 'c', type: 'chart', chart: { type: 'bar', labels: ['2022', '2024'], data: [11.9, 19.8] } }] }]));
  const z = r.kod('VISUAL_DATA_MISMATCH', 3); assert.equal(z.length, 1, r.at.join(' ')); assert.equal(z[0].severity, 'warning'); assert.ok(/11\.9/.test(z[0].why) && /tabloda 10,9/.test(z[0].why), z[0].why);
  const g = kb(fx('B', (d) => { d.slides[4].els.forEach((e) => { if (e.chart) e.chart.data = [11.9, 19.8]; }); }));
  assert.equal(g.kod('VISUAL_DATA_MISMATCH', 5).length, 1, g.at.join(' '));
  assert.equal(kb(fx('B')).kod('VISUAL_DATA_MISMATCH').length, 0, 'tutarlı B grafiği bulgu vermez');
});

test('A6 (6) %30→%50 "%20 artış" diye yazılırsa CALCULATION_MISMATCH (+20 puan ≠ %66,7 göreli)', () => {
  const r = kb(fx('A')), z = r.kod('CALCULATION_MISMATCH', 8);
  assert.equal(z.length, 1, r.at.join(' ')); assert.equal(z[0].severity, 'warning'); assert.ok(/\+20 puan/.test(z[0].why) && /66,7/.test(z[0].why), z[0].why);
  /* puan diye yazılırsa doğru: bulgu yok */
  const p = kb(fx('A', (d) => { d.slides[7].els.forEach((e) => { if (/%20 art/.test(e.text || '')) e.text = e.text.replace('%20 artırabilir', '20 puan artırabilir'); }); }));
  assert.equal(p.kod('CALCULATION_MISMATCH').length, 0, p.at.join(' '));
});

test('A7 (7) kaynakta başka ölçüt için geçen %70 doğrulanmış sayılmaz: UNSUPPORTED_NUMERIC_CLAIM, iddia durumu değişmez', () => {
  const d = fx('A'), once = JSON.stringify(d.slides[4]), r = kb(d), z = r.kod('UNSUPPORTED_NUMERIC_CLAIM', 5);
  assert.equal(z.length, 1, r.at.join(' ')); assert.ok(/%70/.test(z[0].why) && /başka bir ölçüt/.test(z[0].why) && /%30/.test(z[0].why), z[0].why);
  assert.equal(JSON.stringify(d.slides[4]), once, 'durum/kontrol yazılmaz');
  d.slides.forEach((s) => s.els.forEach((e) => arr(e.iddia).forEach((i) => assert.notEqual(i.durum, 'verified'))));
  assert.equal(r.kod('UNSUPPORTED_NUMERIC_CLAIM', 7).length, 1, '%30→%50 hedefi de kaynakta yok');
});

test('A8 (8) 46,66 °C yüzey ölçümü doğru: bulgu yok; kimlikte measurement_scope = surface', () => {
  const d = fx('A'), r = kb(d);
  assert.equal(r.b.filter((z) => z.slide === 3).length, 0, r.at.join(' '));
  const k = K.kbKimlik(d).filter((x) => x.value === 46.66);
  assert.ok(k.length >= 2, 'asetat 3 ve sonuç'); k.forEach((x) => { assert.equal(x.measurement_scope, 'surface', JSON.stringify(x)); assert.equal(x.unit, '°C'); });
});

test('A9 (9) kurgusal veri: kimlikte provenance synthetic; web kaynağına bağlanırsa SYNTHETIC_CITED (#68 kapısı), bağlı değilse yok', () => {
  const d = fx('C'), k = K.kbKimlik(d).filter((x) => !x.not && (x.slide === 5 || x.slide === 6));
  assert.ok(k.length >= 8, 'gelir + tablo kayıtları'); k.forEach((x) => assert.equal(x.provenance, 'synthetic', JSON.stringify(x)));
  const b0 = []; K.bvBulgu(d, b0); assert.equal(b0.filter((z) => z.code === 'SYNTHETIC_CITED').length, 0);
  const d2 = fx('C', (x) => { x.slides[4].els.forEach((e) => { if (e.id === 'mx171pd8awst') e.text += ' [1]'; }); }), b1 = []; K.bvBulgu(d2, b1);
  assert.ok(b1.some((z) => z.code === 'SYNTHETIC_CITED' && z.slide === 5), JSON.stringify(b1));
  /* gerçek veri destesinde kaynak external */
  K.kbKimlik(fx('B')).filter((x) => x.slide === 3).forEach((x) => assert.notEqual(x.provenance, 'synthetic'));
});

test('A10 (10) doğru LTV/CAC oranı yanlış pozitif vermez; yanlış oran CALCULATION_MISMATCH', () => {
  const r = kb(fx('C')); assert.equal(r.kod('CALCULATION_MISMATCH').length, 0, r.at.join(' '));
  const w = kb(fx('C', (d) => { d.slides[5].els.filter((e) => e.type === 'table')[0].table.rows[2][2] = '3.95'; }));
  const z = w.kod('CALCULATION_MISMATCH', 6); assert.equal(z.length, 1, w.at.join(' ')); assert.ok(/Q2/.test(z[0].why) && /3\.95/.test(z[0].why) && /3\.55/.test(z[0].why), z[0].why);
});

test('A11 (11) LTV/CAC tek başına getiri/kârlılık kanıtı değil: CLAIM_SCOPE_TOO_BROAD; olumsuz cümle bulgu vermez', () => {
  const r = kb(fx('C')); assert.equal(r.kod('CLAIM_SCOPE_TOO_BROAD', 7).length, 1, r.at.join(' '));
  const n = kb(fx('C', (d) => { d.slides[6].els.forEach((e) => { if (e.text && /Yatırım getirisi pozitif/.test(e.text)) e.text = 'Oran ≥ 3:1 tek başına yatırım getirisini kanıtlamaz.'; if (e.text && /kâr marjı/.test(e.text)) e.text = 'Oran 4:1 civarı kâr marjını tek başına göstermez.'; }); d.slides[6].notes = 'Oran 3:1 üzerindeyse büyüme sağlıklı görünür.'; }));
  assert.equal(n.kod('CLAIM_SCOPE_TOO_BROAD', 7).length, 0, n.at.join(' '));
});

test('A12 (12) uydurma değer yok: içerik asetatlarındaki her yıl dışı sayı sunucu yanıtında, notta ya da konuda geçer', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const F = FX[k], kay = sayilar(duz(F.sunucu).join('\n') + '\n' + F.not.replace(/\//g, ' ') + '\n' + F.konu), yok = [];
    F.deste.slides.forEach((s, i) => { if (/^(cover|refs|end)$/.test(s.lay)) return; K.bvSayilar(metinOf(s, true)).forEach((x) => { if (!kay.some((v) => Math.abs(v - x.v) < 1e-9)) yok.push((i + 1) + ':' + x.ham); }); });
    assert.deepEqual(yok, [], k);
  });
});

test('A13 (13) temiz deste geçer: düzeltilmiş C ve küçük temiz destede #69 bulgusu yok, QA durumu error değil', () => {
  const c = fx('C', (d) => {
    const tb = d.slides[5].els.filter((e) => e.type === 'table')[0].table; tb.headers.push('Q4'); tb.rows[0].push('1185'); tb.rows[1].push('250'); tb.rows[2].push('4.74');
    d.slides[6].els.forEach((e) => { if (e.text && KB_ROI_TEST.test(e.text)) e.text = e.text.replace(/Yatırım getirisi pozitif, /, '').replace(/, kâr marjı iyileşiyor/, ''); });
    d.slides[6].notes = 'Oran 3:1 üzerindeyse edinim maliyeti müşteri değerine göre düşüktür.';
    d.slides[7].els.forEach((e) => { if (e.text && /maliyet verimliliği/.test(e.text)) e.text = 'Oran 3:1 eşiğinin üzerine çıktı.'; });
    d.slides[7].notes = '';
  });
  const r = kb(c); assert.equal(r.p0, 0, r.at.join(' ')); assert.deepEqual(r.at.filter((x) => !/REQUESTED_SOURCE/.test(x)), [], r.at.join(' '));
  const t = mini([{ id: 's1', lay: 'list', els: [{ id: 'h', type: 'h', text: 'Gelir' }, { id: 'u', type: 'ul', text: 'Q1 geliri 240 bin USD\nQ2 geliri 275 bin USD' }], notes: 'Q1 geliri 240 bin USD, Q2 geliri 275 bin USD oldu.' }]);
  assert.deepEqual(kb(t).b, []); assert.notEqual(qaIcerik(t).durum, 'error');
});

test('A13b kayıtlı künye biçimi (istemci üretim yolu her alanı diziye çevirir): boş yillik/kaynakIstek istek sayılmaz; dolu yillik yine çalışır', () => {
  /* G'nin uçtan uca destesinde bulundu: deck.butunluk.yillik = [] doğru sayılıyor, A ve C'de "istenen undefined–undefined yıllık seri" çıkıyordu */
  const kayitli = (B) => Object.assign({ soyulan: [], yillik: [], kaynakIstek: [] }, B, { yillik: Array.isArray(B.yillik) ? B.yillik : [], kaynakIstek: Array.isArray(B.kaynakIstek) ? B.kaynakIstek : [] });
  ['A', 'C'].forEach((k) => { const r = kb(fx(k, (d) => { d.butunluk = kayitli(d.butunluk); }));
    assert.equal(r.kod('SERIES_PERIOD_MISSING').length, 0, k + ': ' + r.at.join(' ')); assert.ok(!r.b.some((z) => /undefined/.test(z.why || '')), k); });
  const rB = kb(fx('B', (d) => { d.butunluk = kayitli(d.butunluk); }));
  assert.deepEqual(fx('B').butunluk.yillik, [2015, 2025]);
  assert.ok(rB.kod('SERIES_PERIOD_MISSING', 5).length && rB.kod('SERIES_PERIOD_MISSING', 6).length, rB.at.join(' '));
});

test('A14 (14) QA içeriği değiştirmez: kbBulgu ve qaIcerik sonrası deste birebir aynı; P0 varsa durum error', () => {
  ['A', 'B', 'C'].forEach((k) => {
    const d = fx(k, k === 'B' ? artiB : null), once = JSON.stringify(d);
    kb(d); assert.equal(JSON.stringify(d), once, k + ' kbBulgu');
    const q = qaIcerik(d); assert.equal(JSON.stringify(d), once, k + ' qaIcerik');
    const p0 = kb(d).p0; if (p0) assert.equal(q.durum, 'error', k);
    KOD69.forEach((c) => q.bulgu.filter((z) => z.code === c).forEach((z) => assert.ok(z.slide == null || (z.slide >= 1 && z.slide <= d.slides.length), c)));
  });
});

/* ========== F. sözleşme ========== */
test('F1 10 kod ICERIK/QA_ONERI içinde tr+en; 4 P0 QA_KRITIK içinde; teknik önek yok', () => {
  KOD69.forEach((c) => { assert.ok(Array.isArray(ICERIK[c]) && ICERIK[c][1] && ICERIK[c][2], c); assert.ok(Array.isArray(QA_ONERI[c]) && QA_ONERI[c][0] && QA_ONERI[c][1], c); assert.ok(!/^(DECK|SLIDE|PLACEHOLDER|EL|LAYOUT|CHART|TABLE|IMG|CREDIT|TEXT|FONT|REFS|FALLBACK|SNAPSHOT|EXPORT|PDF|PPTX)_/.test(c), c);      /* sunum-teknik-qa T2 ile aynı önek listesi */ });
  P0.forEach((c) => { assert.ok(QA_KRITIK[c], c); assert.equal(ICERIK[c][0], 'error', c); });
  KOD69.filter((c) => P0.indexOf(c) < 0).forEach((c) => { assert.ok(!QA_KRITIK[c], c); assert.notEqual(ICERIK[c][0], 'error', c); });
});

test('F2 #69 bloğu yerel: ağ/model/yazım yok; qaIcerik kancası typeof korumalı; künye beyaz listesi', () => {
  assert.ok(!/\bfn\(|fetch\(|invoke\(|XMLHttpRequest|localStorage|dirty\(\)|saveNow|\.(?:durum|kontrol|notes|text|els|slides)\s*=(?!=)/.test(KB), 'yalnız okur');
  assert.ok(/p0 \+= typeof kbBulgu === 'function' \? kbBulgu\(d, out\.bulgu\) : 0;/.test(ink));
  assert.ok(/(?:return|b =) typeof kbKur === 'function' \? kbKur\(t, b\) : b;/.test(ink));      /* #72: bvKur künyeye kbKur'dan sonra turev/yasak ekler */
  assert.ok(/yillik: arr\(bv0 && bv0\.yillik\), kaynakIstek: arr\(bv0 && bv0\.kaynakIstek\)/.test(ink), 'künye beyaz listesi');
  ['is_teacher', 'teacher_', 'my_classes', 'assignment_id', 'öğretmene ilet'].forEach((w) => assert.ok(!KB.includes(w), w));
});

test('F3 fixture\'larda masaüstü yolu ve kişisel veri yok', () => {
  ['A', 'B', 'C'].forEach((k) => { const s = read(FXP(k)); assert.ok(!/\/Users\/|Desktop|@gmail|eyJhbGci|sb_secret|Berkay/.test(s), k); });
});

/* ========== G + H. uçtan uca (Chrome) ========== */
let CH = null;
try { CH = require('./_capraz-duzenek.js'); } catch (e) { CH = null; }
const yok = (ad) => console.log('  ATLANDI  ' + ad + ': Chrome bulunamadı. Bu test GEÇTİ sayılmadı.');

/* H senaryoları: [ad, fixture, asetat (0 tabanlı), öğe, işlem, bozuk model yanıtı] — bozuk yanıt bilerek veri bozar */
const SEN = [
  ['kisalt-C-Q4', 'C', 4, 'mx171pd81vb4', 'short', 'Gelir: 360 bin USD'],
  ['kisalt-B-toplam', 'B', 2, 'mx171oxhnkbh', 'short', '2024 yılında 442,2 TWh üretildi'],
  ['kisalt-A-yuzey', 'A', 2, 'mx171ohkjlyi', 'short', 'Karşıyaka hava sıcaklığı 46,66 °C'],
  ['zengin-C-gelir', 'C', 4, 'mx171pd8awst', 'rich', 'Gelir Q1: 240 bin USD\nYatırım getirisi pozitif, kârlılık %25 arttı'],
  ['zengin-B-toplam', 'B', 2, 'mx171oxhnkbh', 'rich', 'Toplam üretim 442,2 TWh\n2024 yılında 50 TWh üretildi'],
  ['madde-A', 'A', 2, null, 'list', null],
  ['madde-C', 'C', 7, null, 'list', null],
  ['not-B-toplam', 'B', 2, null, 'note', '2024 yılında 354 Mt karbon emisyonu önlendi.'],
  ['not-A-yuzey', 'A', 2, null, 'note', 'Karşıyaka’da hava sıcaklığı 2022 yazında 46,66 °C’ye çıktı.'],
  ['not-C-Q4', 'C', 4, null, 'note', 'Gelir Q1’de 240, Q3’te 310 bin USD oldu.'],
  ['not-C-formul', 'C', 3, null, 'note', 'LTV/CAC oranı, LTV ile CAC arasındaki farktır.'],
  ['soru-C', 'C', 4, null, 'q', 'Bu yatırım getirisini doğrulayan araştırmalar neler?'],
  ['soru-B', 'B', 5, null, 'q', '2025 hedefine neden ulaşılamadı?'],
];
const KIT = { ad: 'Deneme', marka: 'Deneme', renk: { acc: '#C0392B', head: '#222222' }, font: { baslik: 'Georgia', govde: 'Verdana' } };
const SOHBET = { A: [2, '3. asetatı kısalt'], B: [2, '3. asetatı kısalt'], C: [6, '7. asetatı kısalt'] };
const YERLESIM = { A: [2, ['two', 'table']], B: [2, ['two', 'table']], C: [4, ['two', 'table']] };

const E2E = (() => {
  if (!CH || !CH.CHROME) return null;
  let p = null;
  return () => p || (p = (async () => {
    const { W, sayfa } = CH.duzenek();
    const KANCA = "  window.__U = { qi: qaIcerik, kk: kbKimlik, bk: bvKur, sel: function (id) { selId = id; }, go: go, undo: undo, undoN: function () { return undoS.length; }, openAudit: openAudit, mk: mkUygula, SH: function () { return SH; }, sdGonder: sdGonder, sdOnayla: sdOnayla, sdUygula: sdUygula, onOrtam: onOrtam,\n" +
      "    yukle: function (D, not) { var d = svYeniDeste({ snapshot: { deste: D }, ad: 'k69' }); d.title = D.title; d.butunluk = bvKur(not); d.updated = " + GUN + "; renderAll(); return d; } };\n";
    const uSayfa = (port, govde) => { const h = sayfa('ok', port, 0, govde); assert.equal(h.split('  window.__S = { set:').length, 2); return h.replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'); };
    const kosU = (dosya, prof, icerik) => new Promise((res, rej) => {
      fs.writeFileSync(path.join(W, dosya), icerik);
      execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof-' + prof), '--allow-file-access-from-files', '--virtual-time-budget=600000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href], { maxBuffer: 64 << 20, timeout: 420000 }, (e, out) => {
        if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
        res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')));
      });
    });
    const govde = (k) => { const F = FX[k]; return `
    window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme Öğrenci' }; window.print = function () {};
    var LOG = [], HATALAR = [], U = window.__U; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
    var ce = console.error; console.error = function () { HATALAR.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 200)); return ce.apply(console, arguments); };
    var F = ${JSON.stringify({ konu: F.konu, not: F.not, sunucu: F.sunucu, deste: F.deste })}, SEN = ${JSON.stringify(SEN.filter((x) => x[1] === k))}, KIT = ${JSON.stringify(KIT)}, SOH = ${JSON.stringify(SOHBET[k])}, YER = ${JSON.stringify(YERLESIM[k])};
    window.addEventListener('error', function (e) { HATALAR.push('hata: ' + String(e.message || e.error).slice(0, 200) + ' ' + String(e.error && e.error.stack || '').slice(0, 300)); });
    window.addEventListener('unhandledrejection', function (e) { HATALAR.push('ret: ' + String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 300)); });
    window.__MOD = null;
    window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; LOG.push(name + ':' + (b.action || ''));
      if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F.sunucu)); /* #95-R4 B02-B: gerçek sunucu her üretimde ek çağrı bileti (engine.ek) döndürür; otomatik toplu onarım ancak biletle gider. Taklit toplu_onar bileti sınamaz. */ sv.engine = Object.assign({}, sv.engine, ${JSON.stringify(TESLIM)}, { ek: (sv.engine && sv.engine.ek) || { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); r({ data: sv, error: null }); }, 300); });
      if (name === 'generate-slide-content') { var M = window.__MOD; if (!M || M.mod === 'yok') return Promise.reject(new Error('test: model yok'));
        if (M.mod === 'bozuk') return Promise.resolve({ data: { content: M.bozuk, notes: M.bozuk, question: M.bozuk }, error: null });
        var c = String(b.currentText || ''); return Promise.resolve({ data: b.action === 'shorten' ? { content: c } : b.action === 'enrich' ? { content: c + '\\nBu değerler aynı dönemi ve birimi korur' } : b.action === 'notes' ? { notes: c.replace(/\\n/g, '. ') } : { question: 'Bu verilerden hangi soru akla geliyor?' }, error: null }); }
      return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
    var PPTX = [], ADD = 0; var vekil = function (ad) { return new Proxy(function () {}, { get: function (t, k) { if (k === 'then') return undefined; return vekil(ad + '.' + String(k)); }, apply: function (t, s, a) { PPTX.push([ad, JSON.parse(JSON.stringify(a))]); return vekil(ad + '()'); }, set: function () { return true; } }); };
    window.PptxGenJS = function () { return { ShapeType: new Proxy({}, { get: function (t, k) { return 'shape:' + String(k); } }), ChartType: new Proxy({}, { get: function (t, k) { return 'chart:' + String(k); } }),
      addSlide: function () { ADD++; return vekil('slide'); }, writeFile: function () { PPTX.push(['writeFile']); return Promise.resolve(); } }; };
    var J = function (x) { return JSON.parse(JSON.stringify(x)); }, IC = function (x) { return JSON.stringify(x, function (k, v) { return /^(x|y|w|h|size)$/.test(k) ? undefined : v; }); };
    await sakin(); S.temaSec(TEMA); await sakin();
    /* G: gerçek üretim hattı (plan penceresi → araştırma → sayiAyarla → bvSoy → printDeck) */
    await window.axSunumPlot({ topic: F.konu, n: 10 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
    var a = Qp('[data-pl-not]'); a.value = F.not; a.dispatchEvent(new Event('input', { bubbles: true })); await bekle(200);
    Qp('[data-pl-go]').click(); await bekle(1500); Qp('[data-pl-ok]').click(); await bekle(4000); await dur(1500);
    var D = S.deck(); R.deste = J({ title: D.title, lang: D.lang, slides: D.slides, kaynaklar: D.kaynaklar, butunluk: D.butunluk });
    var q = U.qi(D); R.qa = { durum: q.durum, bulgu: q.bulgu.map(function (z) { return z.code + '@' + z.slide; }), bos: q.bulgu.filter(function (z) { return /undefined|NaN/.test(String(z.why || '')); }).map(function (z) { return z.code + ': ' + z.why; }) };
    R.qaSonra = JSON.stringify(D.slides) === JSON.stringify(R.deste.slides);      /* aynı an: birebir */
    d.querySelector('[data-pptx]').click(); await bekle(2500); if (!PPTX.some(function (x) { return x[0] === 'writeFile'; })) { d.querySelector('[data-pptx]').click(); await bekle(2500); }
    R.pptx = { asetat: ADD, yazildi: PPTX.some(function (x) { return x[0] === 'writeFile'; }), metin: JSON.stringify(PPTX) };
    d.querySelector('[data-pdf]').click(); await bekle(400); var pb = d.querySelector('[data-print]'); R.pdf = { sayfa: pb ? pb.children.length : 0, metin: pb ? pb.textContent : '' };
    window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await sakin();
    R.uretimInv = LOG.slice(); LOG.length = 0;
    /* H: EK GÖREV — her senaryo fixture destesinin taze kopyasında */
    /* sanal saatte (--virtual-time-budget) <dialog> 'close' görevi zamanlayıcıların gerisinde kalıp sonraki senaryoya düşebiliyor:
       onay tıklamasından hemen sonra 'close' elle yayılır (pvDlg._on ilk çağrıda boşalır, geç gelen gerçek olay boşa düşer) */
    var tik = async function (k) { var bt = d.querySelector('#sunum [data-ai="' + k + '"]') || d.querySelector('[data-ai="' + k + '"]'); bt.click(); var pv = null;
      for (var t = 0; t < 120; t++) { await bekle(100); var dl = d.querySelector('dialog[open][aria-labelledby="axpv-t"] [value=ok]'); if (dl) { var dg = dl.closest('dialog'); pv = { warn: dg.querySelectorAll('.pv-new li.warn').length, baska: Array.prototype.filter.call(d.querySelectorAll('dialog[open]'), function (x) { return x !== dg; }).map(function (x) { return x.className + '|' + (x.getAttribute('aria-labelledby') || ''); }) }; var un = U.undoN(); dl.click(); dg.dispatchEvent(new Event('close')); await bekle(50); pv.acik = dg.open; pv.hz2 = S.hazirMi(); pv.kq2 = S.kuyruk(); pv.un = U.undoN() - un; pv.rv = dg.returnValue; break; } if (!bt.classList.contains('busy') && t > 6) break; }
      await bekle(400); await sakin(); return pv; };
    /* taze deste + G ile aynı şablon: yazı doğrulanmadan önizleme onayı ertelenir (yaziSonra), ölçüm ertelemeyle karışmasın */
    var yuk = async function () { var x = U.yukle(J(F.deste), F.not); await sakin(); S.temaSec(TEMA); await sakin(); for (var w = 0; w < 600 && (!S.hazirMi() || S.kuyruk()); w++) await bekle(100); return x; };
    R.H = [];
    for (var si = 0; si < SEN.length; si++) { var sc = SEN[si], mods = sc[4] === 'list' ? ['yok'] : ['sadik', 'bozuk', 'yok'];
      for (var mi = 0; mi < mods.length; mi++) { await yuk(); U.go(sc[2]); await sakin(); if (sc[3]) U.sel(sc[3]);
        window.__MOD = { mod: mods[mi], bozuk: sc[5] }; var hz = S.hazirMi(), h0n = HATALAR.length, u0 = U.undoN(), tum0 = JSON.stringify(S.deck().slides), ic0 = IC(S.deck().slides), once = J(S.deck().slides[sc[2]]), l0 = LOG.length;
        var pv = await tik(sc[4]); var bek0 = Date.now(); for (var w = 0; w < 300 && (S.kuyruk() || (pv && U.undoN() === u0)); w++) await bekle(100); await sakin(); var bekS = Date.now() - bek0, kq = S.kuyruk(); var sonra = J(S.deck().slides[sc[2]]), deg = IC(sonra) !== IC(once), tumS = J(S.deck().slides);
        var adim = U.undoN() - u0, geri = null, geriTam = null, geriD = null; if (U.undoN() > u0) { U.undo(); await sakin(); geriTam = JSON.stringify(S.deck().slides) === tum0; geri = IC(S.deck().slides) === ic0; if (!geri) geriD = J(S.deck().slides[sc[2]]); }
        R.H.push({ ad: sc[0], is: sc[4], mod: mods[mi], i: sc[2], pv: pv, deg: deg, sonra: tumS, hz: hz, hata: HATALAR.slice(h0n), geri: geri, geriTam: geriTam, geriD: geriD, adim: adim, bekS: bekS, kq: kq, inv: LOG.slice(l0), uyari: (d.querySelector('[data-toast-t]') || {}).textContent || '' }); } }
    window.__MOD = null;
    /* yerleşim */
    R.Y = [];
    for (var yi = 0; yi < YER[1].length; yi++) { await yuk(); U.go(YER[0]); await sakin(); var t0 = JSON.stringify(S.deck().slides), n0 = U.undoN();
      var lb = d.querySelector('[data-lays] [data-lay="' + YER[1][yi] + '"]'); if (lb) lb.click(); await bekle(300); await sakin();
      var ys = J(S.deck().slides); var g2 = null; if (U.undoN() > n0) { U.undo(); await sakin(); g2 = JSON.stringify(S.deck().slides) === t0; }
      R.Y.push({ lay: YER[1][yi], var: !!lb, sonra: ys, geri: g2, uyari: (d.querySelector('[data-toast-t]') || {}).textContent || '' }); }
    /* denetim penceresi */
    await yuk(); var a0 = IC(S.deck().slides); U.openAudit(); await bekle(800); await sakin();
    var au = Array.prototype.filter.call(d.querySelectorAll('dialog[open]'), function (x) { return x.querySelector('[data-au-x]'); })[0];
    R.denetim = { acik: !!au, metin: au ? au.textContent : '', git: au ? Array.prototype.map.call(au.querySelectorAll('[data-au-go]'), function (x) { return +x.getAttribute('data-au-go'); }) : [], ayni: IC(S.deck().slides) === a0, qa: U.qi(S.deck()).bulgu.map(function (z) { return z.code + '@' + z.slide; }) };
    if (au) au.close();
    /* marka kiti */
    var m0 = IC(S.deck().slides); var mr = U.mk(KIT, 'genel'); await sakin(); R.marka = { sonuc: J(mr || null), ayni: IC(S.deck().slides) === m0, tema: !!S.deck().tema };
    /* sohbet: yerel yol + (onay isterse) bozuk ve sadık model planı */
    await yuk(); U.go(SOH[0]); await sakin(); var h0 = J(S.deck().slides);
    var plan = function (f) { return function (name, g) { LOG.push('cagir:' + name); return Promise.resolve({ durum: 'tamam', plan: { intent: 'edit_proposal', assistant_message: 'Öneri hazır.', clarification: null, proposal: { scope: 'element', targets: g.hedefler.map(function (h) { return { slide_id: h.slide_id, element_id: h.element_id, expected_text_hash: h.hash, operation: 'replace_text', replacement_text: f(h.metin), reason: 'Kısa gerekçe.' }; }), evidence: [], limitations: [] } } }); }; };
    var sade = function (t) { var p = t.split(/,\\s+/), k = p.filter(function (x, i) { return i === 0 || /\\d/.test(x); }).join(', '); if (k.length < t.length * 0.85) return k;
      var w = t.split(' '), o = [], at = Math.ceil(w.length * 0.3); for (var i = w.length - 1; i >= 0; i--) { if (at > 0 && i > 0 && !/\\d|\\[|%|°/.test(w[i] + ' ' + w[i - 1] + ' ' + (w[i + 1] || ''))) { at--; continue; } o.unshift(w[i]); } return o.join(' '); };
    R.sohbet = { komut: SOH[1] }; U.sdGonder(SOH[1]); await bekle(500); await sakin(); R.sohbet.durum1 = U.SH().durum;
    if (U.SH().durum === 'confirming') { var rb = await U.sdOnayla(plan(function (t) { return t.replace(/\\d+[.,]?\\d*/, '9'); })); R.sohbet.bozuk = { durum: rb && rb.durum, neden: rb && rb.neden };
      U.sdGonder(SOH[1]); await bekle(500); await sakin(); if (U.SH().durum === 'confirming') { var rs = await U.sdOnayla(plan(sade)); R.sohbet.sadik = { durum: rs && rs.durum, neden: rs && rs.neden }; } }
    if (U.SH().durum === 'proposal_ready' && U.SH().son) { R.sohbet.motor = U.SH().son.motor; var ap = U.sdUygula(U.SH().son, U.onOrtam()); await sakin(); R.sohbet.uygula = J(ap || null); }
    R.sohbet.sonra = J(S.deck().slides); R.sohbet.once = h0; R.sohbet.durumSon = U.SH().durum;
    R.inv = LOG; R.hatalar = HATALAR;
  `; };
    const kos = async (k) => { const H = CH.yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
      try { return await kosU('k69-' + k + '.html', 'k69-' + k, uSayfa(H.srv.address().port, govde(k))); } finally { H.srv.close(); } };
    const R = {}; await Promise.all(['A', 'B', 'C'].map(async (k) => { R[k] = await kos(k); }));
    if (process.env.KB_DOKUM) fs.writeFileSync(process.env.KB_DOKUM, JSON.stringify(R, null, 1));
    return R;
  })());
})();

/* kimlik karşılaştırması: kayıt anahtarı (değer+birim+dönem+durum+ölçüm+köken) */
const kimlikler = (slides, n, k) => { const d = fx(k); d.slides = kopya(slides); return K.kbKimlik(d).filter((x) => x.slide === n).map((x) => [x.value, x.unit, x.period, x.status, x.measurement_scope, x.provenance].join('|')).sort(); };
const kodlar = (slides, k) => { const d = fx(k); d.slides = kopya(slides); return kb(d).at; };

test('G1 (15) uçtan uca: gerçek üretim hattı + QA kodları + PDF/PPTX değerleri korur', async () => {
  const E = E2E && await E2E(); if (!E) return yok('G1');
  const BEK = { A: ['UNSUPPORTED_NUMERIC_CLAIM@5', 'UNSUPPORTED_NUMERIC_CLAIM@7', 'CALCULATION_MISMATCH@8'], B: ['NOTES_FACT_CONFLICT@3', 'SERIES_PERIOD_MISSING@5', 'SERIES_PERIOD_MISSING@6', 'UNSUPPORTED_NUMERIC_CLAIM@6', 'UNSUPPORTED_NUMERIC_CLAIM@7', 'REQUESTED_SOURCE_MISSING@null'], C: ['DATA_TABLE_INCOMPLETE@6', 'CLAIM_SCOPE_TOO_BROAD@7'] };
  const DEG = { A: ['46,66', '%70', '%30', '%50'], B: ['442,2', '354', '10,9', '19,8', '39,9'], C: ['240', '360', '1080', '276', '3,00', '4,74'] };
  ['A', 'B', 'C'].forEach((k) => {
    const r = E[k]; assert.ok(!r.hata, k + ': ' + r.hata);
    assert.equal(r.deste.slides.length, 10, k); assert.ok(r.qaSonra, k + ': QA desteyi değiştirmedi');
    BEK[k].forEach((c) => assert.ok(r.qa.bulgu.indexOf(c) >= 0, k + ': ' + c + ' yok → ' + r.qa.bulgu.join(' ')));
    if (k !== 'A') assert.equal(r.qa.durum, 'error', k);
    assert.deepEqual(r.qa.bos, [], k + ': gerekçede undefined/NaN');      /* kayıtlı künyede boş dizi (yillik: []) istek sayılmamalı (A13b) */
    assert.ok(r.pptx.yazildi, k + ': PPTX yazıldı'); assert.equal(r.pptx.asetat, r.deste.slides.length, k);
    assert.equal(r.pdf.sayfa, r.deste.slides.length, k + ': PDF sayfa = asetat');
    DEG[k].forEach((v) => { assert.ok(r.pptx.metin.includes(v), k + ' PPTX: ' + v); assert.ok(r.pdf.metin.includes(v), k + ' PDF: ' + v); });
    /* üretim hattı #69 öncesindeki çağrılarla sınırlı (#69 bloğunda ağ yok, F2); her eylem bir kez */
    r.uretimInv.forEach((x) => assert.ok(/^(sunum-research:(research|plan|illustrate|images|notes|final_qa|toplu_onar|iddia_dogrula|ek_bagla)|acadia-presentation-director:critique)$/.test(x), k + ': ' + x));
    assert.ok(r.uretimInv.filter((x) => x === 'sunum-research:ek_bagla').length <= 1, k + ': AC-3 defter bağlama (sağlayıcı çağırmaz) kayıt başına en çok bir kez');
    assert.ok(r.uretimInv.filter((x) => x === 'sunum-research:final_qa').length <= 1, k + ': #74 son QA basım başına en çok bir kez');
    assert.ok(r.uretimInv.filter((x) => x === 'sunum-research:toplu_onar').length <= 1, k + ': #84 otomatik Acadia onarımı basım başına en çok bir kez');
    assert.ok(r.uretimInv.filter((x) => x === 'sunum-research:iddia_dogrula').length <= 1, k + ': #86 otomatik kanıt kontrolü basım başına en çok bir kez');
    assert.equal(new Set(r.uretimInv).size, r.uretimInv.length, k + ': her çağrı bir kez (yeniden deneme yok)');
    /* fixture ile aynı bulgular (kimlikler rastgele: yalnız kod@asetat karşılaştırılır) */
    assert.deepEqual(kodlar(r.deste.slides, k), kodlar(FX[k].deste.slides, k), k + ': fixture ile aynı #69 bulguları');
    if (process.env.KB_YENILE) { const F = JSON.parse(read(FXP(k))); F.deste = { title: r.deste.title, lang: r.deste.lang, slides: r.deste.slides, kaynaklar: r.deste.kaynaklar }; fs.writeFileSync(path.join(ROOT, FXP(k)), JSON.stringify(F, null, 1) + '\n'); }
  });
});

/* H: risk matrisi her koşuda yazılır; yalnız garantiler sınanır, bilinen açıklar (backlog K1–K5) bilgi olarak basılır */
test('H1 EK: Acadia düğmeleri — tek geri al, tablo/grafik dokunulmaz, sadık modelde değerler korunur; risk matrisi', async () => {
  const E = E2E && await E2E(); if (!E) return yok('H1');
  const SAT = [];
  ['A', 'B', 'C'].forEach((k) => {
    const r = E[k]; assert.ok(!r.hata, k + ': ' + r.hata);
    r.H.forEach((h) => {
      const once = FX[k].deste.slides[h.i], son = h.sonra[h.i], n = h.i + 1;
      /* her değişiklik tek adım ve geri alınınca deste birebir döner */
      if (h.deg) { assert.equal(h.adim, 1, h.ad + '/' + h.mod + ': tek adım'); assert.equal(h.geri, true, h.ad + '/' + h.mod + ': geri al'); }
      /* başka asetat ve tablo/grafik öğeleri değişmez */
      h.sonra.forEach((s, i) => { if (i !== h.i) assert.equal(IC(s), IC(FX[k].deste.slides[i]), h.ad + ': başka asetat ' + (i + 1)); });
      once.els.filter((e) => e.type === 'table' || e.type === 'chart').forEach((e) => assert.equal(IC(son.els.filter((x) => x.id === e.id)[0]), IC(e), h.ad + ': ' + e.type));
      /* ağ: yalnız generate-slide-content, en çok hedef sayısı kadar; maddeye çevir hiç çağırmaz */
      h.inv.forEach((x) => assert.ok(/^generate-slide-content:/.test(x), h.ad + ': ' + x)); if (h.is === 'list') assert.equal(h.inv.length, 0);
      const govS0 = sayilar(metinOf(once)), govS1 = sayilar(metinOf(son)), notS0 = sayilar(once.notes || ''), notS1 = sayilar(son.notes || '');
      const kay = JSON.stringify(govS1) === JSON.stringify(govS0) ? 'aynı' : govS1.filter((v) => govS0.indexOf(v) < 0).length ? 'YENİ ' + govS1.filter((v) => govS0.indexOf(v) < 0).join(',') : 'DÜŞEN ' + govS0.filter((v) => govS1.indexOf(v) < 0).join(',');
      const nk = JSON.stringify(notS1) === JSON.stringify(notS0) ? 'aynı' : 'değişti';
      const kim = JSON.stringify(kimlikler(h.sonra, n, k)) === JSON.stringify(kimlikler(FX[k].deste.slides, n, k)) ? 'aynı' : 'DEĞİŞTİ';
      const k0 = kodlar(FX[k].deste.slides, k), k1 = kodlar(h.sonra, k), yeniKod = k1.filter((x) => k0.indexOf(x) < 0), atif0 = (metinOf(once).match(/\[\d+(?:,\s*\d+)*\]/g) || []).length, atif1 = (metinOf(son).match(/\[\d+(?:,\s*\d+)*\]/g) || []).length;
      /* sadık model + gövde işlemleri: gövdedeki sayılar korunur (not/soru gövdeye sayı eklemez) */
      if (h.mod === 'sadik' && (h.is === 'note' || h.is === 'q')) assert.deepEqual(govS1, govS0, h.ad + ': gövde sayıları');
      if (h.is === 'note') assert.deepEqual(son.els.map((e) => e.text), once.els.map((e) => e.text), h.ad + ': not gövdeye dokunmaz');
      SAT.push([h.ad, h.mod, h.deg ? 'değişti' : '—', h.pv ? 'önizleme(' + h.pv.warn + ' sarı)' : h.deg ? 'doğrudan' : '—', 'gövde ' + kay, 'not ' + nk, 'kimlik ' + kim, 'atıf ' + atif0 + '→' + atif1, yeniKod.length ? 'QA+ ' + yeniKod.join(',') : 'QA =', h.geri === null ? '' : 'geri ' + (h.geri ? 'tam' : 'EKSİK')].join(' · '));
    });
  });
  console.log('  ---- EK risk matrisi (taklit model; gerçek model kalitesini kanıtlamaz) ----'); SAT.forEach((s) => console.log('  ' + s));
});

test('H2 EK: yerleşim, denetim, marka kiti, sohbet — içerik/değer garantileri', async () => {
  const E = E2E && await E2E(); if (!E) return yok('H2');
  ['A', 'B', 'C'].forEach((k) => {
    const r = E[k], T = FX[k].deste.slides;
    /* profesyonel yerleşim: asetat + not sayıları korunur (sığmayan nota taşınır), tek geri al */
    r.Y.forEach((y) => { const i = YERLESIM[k][0]; assert.ok(y.var, k + ' ' + y.lay + ' düğmesi');
      const s0 = sayilar(atifsiz(metinOf(T[i], true))), s1 = sayilar(atifsiz(metinOf(y.sonra[i], true))), dus = s0.filter((v) => s1.indexOf(v) < 0), a0 = atiflar(metinOf(T[i], true)), a1 = atiflar(metinOf(y.sonra[i], true));
      console.log('  yerleşim ' + k + ' ' + y.lay + ': ' + (dus.length ? 'DÜŞEN ' + dus.join(',') : 'sayılar korundu') + ' · atıf ' + a0.join('') + '→' + a1.join('') + ' · geri ' + y.geri + ' · ' + y.uyari.slice(0, 90));
      if (y.geri !== null) assert.equal(y.geri, true, k + ' ' + y.lay + ' geri al');
      assert.deepEqual(dus, [], k + ' ' + y.lay + ': yerleşim sayı düşürmez'); });
    /* denetim: desteye dokunmaz; #69 bulguları doğru asetatta ve pencerede asetata git düğmesiyle */
    assert.ok(r.denetim.acik, k + ' denetim penceresi'); assert.ok(r.denetim.ayni, k + ' denetim desteyi değiştirmedi');
    const bek = kb(fx(k)).b.filter((z) => z.slide != null);
    bek.forEach((z) => { assert.ok(r.denetim.qa.indexOf(z.code + '@' + z.slide) >= 0, k + ': ' + z.code + '@' + z.slide); });
    assert.ok(bek.every((z) => r.denetim.git.indexOf(z.slide - 1) >= 0 || r.denetim.git.indexOf(z.slide) >= 0), k + ': asetata git ' + r.denetim.git.join(','));
    /* marka kiti: asetatlar birebir aynı */
    assert.ok(r.marka.ayni, k + ' marka kiti asetatlara dokunmadı');
    /* sohbet: bozuk model planı (sayı değiştiren) reddedilir; uygulanan her öneride sayılar korunur */
    const S = r.sohbet; console.log('  sohbet ' + k + ': ' + JSON.stringify({ d1: S.durum1, bozuk: S.bozuk, sadik: S.sadik, motor: S.motor, son: S.durumSon }));
    if (S.bozuk) { assert.equal(S.bozuk.durum, 'reddedildi', k + ' bozuk plan'); assert.equal(S.bozuk.neden, 'sayi', k); }
    const i = SOHBET[k][0], a0 = sayilar(metinOf(T[i], true)), a1 = sayilar(metinOf(S.sonra[i], true));
    assert.deepEqual(a1, a0, k + ': sohbet sayıları korur');
    S.sonra.forEach((s, j) => { if (j !== i) assert.equal(IC(s), IC(S.once[j]), k + ': sohbet başka asetat'); });
  });
});

(async () => { await summary(); })();
