/* ==========================================================================
   ACADEX — #81 VERİ · GRAFİK SÖZLEŞMESİ (tests/sunum-81-veri.js)

   NEDEN VAR (03.12.2026, #81 §5, #80 T06):
     (1) chartSeri: birimsiz seriler. İlk seri grafiğin birimini ("sign‑ups") alıyor, ikincisi '' kalıyordu; hiçbiri "aynı birim"
         sayılmıyor, ser [] dönüyor, exportPptx addChart([]) TypeError ile bütün PPTX'i düşürüyordu.
     (2) vtTurev: "conversion = Paid ÷ Visitors × 100" için ×100 ölçeği okunmuyor, oran 2 haneye yuvarlanıyordu (0,0060 → 0,01;
         üç ay aynı). İstenen oran grafiği hiç kurulmuyor, ham Sign-ups/Paid grafiği kalıyordu.
     Sözleşme: metrik (formulAd), pay/payda (formul), ölçek/birim (formulOlcek → %), dönem (turev.donem), seri kimliği (turev t1).
     Kurallar genel (her "A ÷ B × 100" isteği); T06 değerleri sabit değil, beklenenler testte veriden hesaplanır.
   Çalıştırma:  node tests/sunum-81-veri.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const ink = fs.readFileSync(path.join(ROOT, 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (x == null ? '' : String(x).trim());
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const GR0 = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const grafik = (gr) => new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', gr + ';return { chartVals, chartSeri };')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const G = grafik(GR0);
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV0 = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const VG = cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */');
const GV0 = cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */');
let N = 0; const E = (type, x, y, w, h, o) => Object.assign({ id: 'gv' + (++N), type, x, y, w, h, text: '', size: 24, color: '#0D1838', align: 'left', bold: false }, o);
const kur = (bv = BV0, gv = GV0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', SA + bv + VG + gv + ';return { bvKur, gvYerlestir, gvFormulMetin };')(arr, ICERIK, titleOf, G.chartVals, E, 960, 540);
const K = kur();
const fx = (n) => path.join(__dirname, 'fixtures/b80', n);
const NOT6 = fs.readFileSync(fx('T06.not.txt'), 'utf8');
const T06 = () => JSON.parse(fs.readFileSync(fx('T06.deck.json'), 'utf8'));
const r4 = (x) => Math.round(x * 10000) / 10000;
const BEK = [[7230, 1204500], [7985, 1187900], [8940, 1262300]].map(([a, b]) => r4(a / b * 100));      /* veriden: 0,6003 / 0,6722 / 0,7082 */
const grafikler = (sl) => sl.flatMap((s, i) => arr(s.els).filter((e) => e && e.type === 'chart').map((e) => [i, e.chart]));

/* A — chartSeri: birimsiz seriler */
test('A1 #80 T06 grafiği: iki birimsiz seri de korunur (eskiden ser []), seri adı olan c.unit eksen birimi sayılmaz', () => {
  const c = grafikler(T06().slides)[0][1], r = G.chartSeri(c);
  assert.equal(r.ser.length, 2); assert.deepEqual(r.ser.map((x) => x.ad), ['Sign-ups', 'Paid']); assert.equal(r.birim, ''); assert.deepEqual(r.ayri, []);
});
test('A2 negatif: gerçekten farklı birimler yine ayrılır; tek birimsiz seri grafik birimini alır; açık birim korunur', () => {
  const r = G.chartSeri({ unit: '', series: [{ ad: 'Gelir', birim: 'TL', data: [1, 2] }, { ad: 'Marj', birim: '%', data: [3, 4] }] });
  assert.equal(r.ser.length, 1); assert.deepEqual(r.ayri, ['Marj (%)']);
  assert.equal(G.chartSeri({ unit: 'kişi', series: [{ ad: 'A', birim: '', data: [1] }, { ad: 'B', birim: '', data: [2] }] }).birim, 'kişi');
  assert.equal(G.chartSeri({ unit: 'kişi', series: [{ ad: 'A', birim: '', data: [1] }, { ad: 'B', birim: '', data: [2] }] }).ser.length, 2);
  assert.equal(G.chartSeri({ unit: 'TL', series: [{ ad: 'A', birim: 'TL', data: [1] }, { ad: 'B', birim: '', data: [2] }] }).ser.length, 2);
});
test('A3 exportPptx: boş seri addChart\'a gitmez, kayda error olarak geçer; ilk 4 seri sözleşmesi (D9) korunur', () => {
  assert.match(ink, /var serP = CSp\.ser\.slice\(0, 4\)\.filter\(/);
  assert.match(ink, /if \(!serP\.length\) \{ qaK\.push\(\['EXPORT_CHART_SKIPPED', si, e\.id\]\); continue; \}\s*\/\*[^*]*\*\/\s*sl\.addChart\(ct, serP/);
  const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')(); assert.equal(TEKNIK.EXPORT_CHART_SKIPPED[0], 'error');
});

/* B — türetilmiş oran sözleşmesi */
test('B1 T06 notu: pay Paid, payda Visitors, ölçek 100, metrik "conversion", grafik istendi; seri veriden 4 hane, birim %', () => {
  const b = K.bvKur(NOT6);
  assert.deepEqual(b.formul, ['paid', 'visitors']); assert.equal(b.formulOlcek, 100); assert.equal(b.formulAd, 'conversion'); assert.equal(b.formulGrafik, 1);
  assert.deepEqual(b.turev[0].d, BEK); assert.equal(b.turev[0].birim, '%'); assert.match(b.turev[0].tam, /× 100$/);
  assert.deepEqual(b.turev[0].d.map((x) => x.toFixed(2)), ['0.60', '0.67', '0.71']);
});
test('B2 görünür formül: ölçek ve metrik adı yazılır, örnek son dönemden ve doğru değerle', () => {
  const b = K.bvKur(NOT6), f = K.gvFormulMetin(b, true);
  assert.match(f, /^conversion \(PAID\/VISITORS\) = PAID ÷ VISITORS × 100/); assert.match(f, /8940 ÷ 1262300 × 100 = 0\.71%/);
  assert.match(K.gvFormulMetin(b, false), /= %0,71/);
});
test('B3 negatif: ölçeksiz oran (LTV/CAC) ölçeklenmez; grafik istenmeyen not grafik bayrağı almaz', () => {
  const b = K.bvKur('| Yıl | LTV | CAC |\n|---|---|---|\n| 2023 | 960 | 300 |\n| 2024 | 1020 | 340 |\nFormül görünsün: LTV/CAC = LTV ÷ CAC.');
  assert.deepEqual(b.formul, ['ltv', 'cac']); assert.equal(b.formulOlcek, undefined); assert.equal(b.formulGrafik, undefined); assert.deepEqual(b.turev[0].d, [3.2, 3]); assert.equal(b.turev[0].birim, '');
});

/* C — istenen grafik gerçek T06 destesinde kurulur */
test('C1 #80 T06: ham Sign-ups/Paid grafiği istenen dönüşüm oranıyla değişir (metrik, birim, dönem, değerler)', () => {
  const d = T06(), b = K.bvKur(NOT6), r = K.gvYerlestir(d.slides, b, true), g = grafikler(d.slides);
  assert.equal(g.length, 1); assert.equal(r.grafik, g[0][0]);
  assert.deepEqual(g[0][1].data, BEK); assert.equal(g[0][1].unit, '%'); assert.equal(g[0][1].name, 'conversion'); assert.deepEqual(g[0][1].labels, ['Jan 2025', 'Feb 2025', 'Mar 2025']);
  assert.ok(G.chartSeri(g[0][1]).ser[0].data.every((v) => v > 0.5 && v < 0.8));
});
test('C2 negatif: doğru grafik (değer + ad + %) zaten varsa dokunulmaz; grafik istenmediyse dokunulmaz', () => {
  const b = K.bvKur(NOT6);
  const d1 = T06(); const c1 = grafikler(d1.slides)[0][1]; c1.data = BEK.slice(); c1.unit = '%'; c1.name = 'conversion'; delete c1.series; const o1 = JSON.stringify(d1.slides);
  assert.equal(K.gvYerlestir(d1.slides, b, true).grafik, undefined); assert.equal(JSON.stringify(d1.slides).length, JSON.stringify(d1.slides).length); assert.deepEqual(grafikler(d1.slides)[0][1], JSON.parse(o1)[6].els.find((e) => e.type === 'chart').chart);
  const b2 = Object.assign({}, b); delete b2.formulGrafik; const d2 = T06(), o2 = JSON.stringify(d2.slides); K.gvYerlestir(d2.slides, b2, true); assert.equal(JSON.stringify(d2.slides), o2);
});
const ilgisiz = () => { const d = T06(); const c = grafikler(d.slides)[0][1]; c.data = BEK.slice(); c.unit = 'index'; c.name = 'Churn score'; delete c.series; d.slides[6].els[0].text = 'Churn score by month'; return d; };
test('C3 ilgisiz ama aynı değerli grafik geçerli sayılmaz: dokunulmaz, istenen oran grafiği ayrıca kurulur', () => {
  const b = K.bvKur(NOT6), d = ilgisiz(), r = K.gvYerlestir(d.slides, b, true), g = grafikler(d.slides);
  assert.equal(g.length, 2); assert.ok(g.some((x) => x[1].name === 'Churn score' && x[1].unit === 'index')); assert.equal(r.grafikEklendi, 1);
  const yeni = g.find((x) => x[1].name === 'conversion'); assert.ok(yeni); assert.deepEqual(yeni[1].data, BEK); assert.equal(yeni[1].unit, '%');
});
test('C4 dönüştürülen asetatın başlığı, açıklaması ve notu yeni metrikle uyumlu (ham Sign-ups/%13 kalmaz)', () => {
  const b = K.bvKur(NOT6), d = T06(); K.gvYerlestir(d.slides, b, true); const s = d.slides[6];
  const bas = s.els.find((e) => e.type === 'h').text, alt = s.els.filter((e) => e.type === 't' && !e.gv).map((e) => e.text).join(' | ');
  assert.match(bas, /conversion/i); assert.doesNotMatch(bas, /sign/i);
  assert.doesNotMatch(alt, /13%|96 k|Sign-ups/i); assert.match(alt, /Jan 2025: 0\.60% · Feb 2025: 0\.67% · Mar 2025: 0\.71%/);
  assert.match(s.notes, /^The chart shows conversion/); assert.match(s.notes, /0\.71%/); assert.doesNotMatch(s.notes, /sign.ups/i); assert.match(s.notes, /strategic implications/, 'ilgisiz not cümlesi kalır');
});
test('C5 kullanıcının ayrıca istediği ham grafik kaldırılmaz/dönüştürülmez; oran grafiği ayrıca kurulur', () => {
  const N = NOT6 + '\nAlso chart Sign-ups and Paid by month.', b = K.bvKur(N); assert.ok(b.grafikSeri.length >= 2);
  const d = T06(), r = K.gvYerlestir(d.slides, b, true), g = grafikler(d.slides);
  assert.ok(g.some((x) => arr(x[1].series).length === 2 && x[1].series[0].data[0] === 96360), 'ham grafik aynı'); assert.equal(r.grafikEklendi, 1); assert.ok(g.some((x) => x[1].name === 'conversion'));
});
test('C6 grafik hiç yoksa metriği anan grafiksiz asetata sağ sütunda eklenir; metin sola daralır', () => {
  const b = K.bvKur(NOT6), d = T06(); d.slides.forEach((s) => { s.els = s.els.filter((e) => e.type !== 'chart'); });
  const r = K.gvYerlestir(d.slides, b, true), g = grafikler(d.slides); assert.equal(g.length, 1); assert.equal(r.grafikEklendi, 1);
  const s = d.slides[g[0][0]], c = s.els.find((e) => e.type === 'chart'); assert.equal(c.x, 500); assert.deepEqual(c.chart.data, BEK);
  assert.ok(s.els.filter((e) => e.type !== 'h' && e.type !== 'mark' && e !== c && !e.muted).every((e) => e.x >= 480 || e.x + e.w <= 480 || e.y + e.h <= 150));
  const d4 = T06(); d4.slides.forEach((s) => { s.els = s.els.filter((e) => !/^(chart|table)$/.test(e.type)); }); d4.slides.forEach((s) => { s.els.forEach((e) => { if (typeof e.text === 'string') e.text = e.text.replace(/conversion|paid|visitor|rate|ratio/gi, 'x'); }); });
  assert.equal(K.gvYerlestir(d4.slides, b, true).grafikEklendi, undefined, 'metriği anan asetat yoksa uydurma yer yok');
});
/* M — mutasyonlar */
test('M1 eski chartSeri (yalnız ilk seri c.unit devralır) T06 grafiğinde boş liste döner → A1 düşer', () => {
  const eski = degis(GR0, [["var eb = function (x) { return txt(x && x.birim || '') || cu; }, b0 = ss.length ? eb(ss[0]) : cu;", "var eb = function (x) { return txt(x && x.birim || ''); }, b0 = ss.length ? txt(ss[0].birim || c.unit || '') : cu;"]]);
  assert.equal(grafik(eski).chartSeri(grafikler(T06().slides)[0][1]).ser.length, 0);
});
test('M2 ölçek okunmazsa oran 100 kat küçük kalır; 2 hane yuvarlama üç ayı eşitler', () => {
  const K2 = kur(degis(BV0, [["var ol = b.formulOlcek === 100 ? 100 : 1;", 'var ol = 1;']]));
  assert.notDeepEqual(K2.bvKur(NOT6).turev[0].d, BEK);
  const K3 = kur(degis(BV0, [['Math.round(v / w * ol * 10000) / 10000', 'Math.round(v / w * ol * 100) / 100']]));
  const d = K3.bvKur(NOT6).turev[0].d; assert.notDeepEqual(d, BEK);
});
test('M3 grafik onarımı kapatılınca T06 grafiği ham kalır (C1 düşer)', () => {
  const K4 = kur(BV0, degis(GV0, [['if (B.formulGrafik && TV &&', 'if (false && TV &&']]));
  const d = T06(); K4.gvYerlestir(d.slides, K4.bvKur(NOT6), true); assert.notDeepEqual(grafikler(d.slides)[0][1].data, BEK);
});
test('M5 geçerlilik yalnız değerle (ad/birim yok) sınanınca ilgisiz grafik doğru sayılır → C3 düşer', () => {
  const K2 = kur(BV0, degis(GV0, [['return esit(c) && birimUy(c) && adUy(', 'return esit(c) || birimUy(c) && adUy(']]));
  assert.equal(K2.gvYerlestir(ilgisiz().slides, K2.bvKur(NOT6), true).grafik, undefined);
});
test('M6 korunma kaldırılınca istenen ham grafik dönüştürülür → C5 düşer', () => {
  const K2 = kur(BV0, degis(GV0, [['return hamSer(x[1].chart).length && !korunur(x[1].chart);', 'return hamSer(x[1].chart).length;']]));
  const d = T06(); K2.gvYerlestir(d.slides, K2.bvKur(NOT6 + '\nAlso chart Sign-ups and Paid by month.'), true); assert.ok(!grafikler(d.slides).some((x) => arr(x[1].series).length === 2));
});
test('M7 uyum adımı kaldırılınca ham başlık/not kalır → C4 düşer', () => {
  const K2 = kur(BV0, degis(GV0, [['if (hd && !adUy(hd.text)) hd.text = Bas;', '']]));
  const d = T06(); K2.gvYerlestir(d.slides, K2.bvKur(NOT6), true); assert.match(d.slides[6].els.find((e) => e.type === 'h').text, /Sign-ups/);
});
summary();
