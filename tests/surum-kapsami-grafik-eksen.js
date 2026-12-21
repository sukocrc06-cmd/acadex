/* RELEASE BLOCKER FIX (21.12.2026) P2-01: karışık/negatif çubuk grafikte PPTX değer ekseni alt sınırı etiket payı taşır.
   Bağımsız denetim (gerçek Keynote, c01): alt sınır verinin kendisine (-1.200.000) eşitti; negatif çubuğun veri etiketi alttaki kategori etiketiyle (Y0) çakışıyordu.
   Saf birim özellikleri (kaynaktan dilimlenen ac4bPptxEksen, rastgele küme): alt sınır ≤ en küçük değer (veri KESİLMEZ) ve etiket için anlamlı pay var; sınır ana birimin tam katı (sıfır çizgisi kılavuzda);
   tümü 0/boş → {}; yalnız pozitif → {min:0} (değişmedi); yalnız negatif → max 0 (değişmedi). Gerçek PPTX XML'i (Chrome + pptxgenjs) ve gerçek Keynote görüntüsü `acadia-ac4b-kapanis` P2/P3/P3b + rapor kanıtında. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const bas = SRC.indexOf('  var ac4bPptxEksen = function'), son = SRC.indexOf('\n  /* ====', bas); assert.ok(bas > 0 && son > bas, 'tanım bulunamadı');
const eksen = new Function('arr', SRC.slice(bas, son).replace('var ac4bPptxEksen =', 'return ') + '\n').bind(null, (x) => (Array.isArray(x) ? x : []))();
const seri = (v) => [{ values: v }];
const rnd = (() => { let a = 12345; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; })();

test('E1 c01 (denetim): -1.200.000 … 450.000 → alt sınır -1.500.000, üst 1.000.000 (en yüksek çubuk 450.000 için pay; ana birimin tam katı), ana birim 500.000; veri kesilmez', () => {
  const r = eksen(true, seri([-1200000, 320000, 410000, 450000, 380000, 300000])); assert.deepEqual(r, { valAxisMinVal: -1500000, valAxisMaxVal: 1000000, valAxisMajorUnit: 500000 }); assert.ok(r.valAxisMinVal < -1200000, 'etiket payı var'); assert.ok(r.valAxisMaxVal > 450000, 'en yüksek çubuğun etiketi için üst pay var'); assert.equal(r.valAxisMaxVal % r.valAxisMajorUnit, 0, 'üst sınır ana birimin tam katı (Keynote aksi hâlde ekseni eşit bölüyor)'); });
test('E2 rastgele 2000 küme: alt sınır ≤ en küçük değer ve en küçüğün %5\'inden fazla pay; sınır ana birimin tam katı; hepsi ≤ 0 iken üst sınır 0, aksi hâlde en yüksek çubuğa ≥ %10 pay', () => {
  for (let i = 0; i < 2000; i++) { const n = 2 + Math.floor(rnd() * 6), olc = Math.pow(10, Math.floor(rnd() * 8) - 2), v = Array.from({ length: n }, () => Math.round((rnd() * 2 - 0.8) * olc * 100) / 100); if (!v.some((x) => x < 0)) continue;
    const mn = Math.min(...v), mx = Math.max(...v), r = eksen(true, seri(v)); if (mn === 0 && mx === 0) continue;
    assert.ok(r.valAxisMinVal <= mn, 'veri kesildi: ' + JSON.stringify([v, r])); assert.ok(mn - r.valAxisMinVal >= 0.05 * (Math.max(mx, 0) - mn) - 1e-9, 'etiket payı yetersiz: ' + JSON.stringify([v, r]));
    assert.ok(Math.abs(r.valAxisMinVal / r.valAxisMajorUnit - Math.round(r.valAxisMinVal / r.valAxisMajorUnit)) < 1e-6, 'sınır birimin katı değil: ' + JSON.stringify([v, r])); if (mx <= 0) assert.equal(r.valAxisMaxVal, 0); else { assert.ok(r.valAxisMaxVal >= mx && r.valAxisMaxVal - mx >= 0.1 * (mx - mn) - 1e-9, 'üst pay yetersiz: ' + JSON.stringify([v, r])); assert.ok(Math.abs(r.valAxisMaxVal / r.valAxisMajorUnit - Math.round(r.valAxisMaxVal / r.valAxisMajorUnit)) < 1e-6, 'üst sınır birimin katı değil: ' + JSON.stringify([v, r])); } } });
test('E3 değişmeyenler: yalnız pozitif → {min:0}; tümü 0/boş → {}; çubuk değilse {}; boş seri {}', () => {
  assert.deepEqual(eksen(true, seri([4.94, 5.17, 4.99])), { valAxisMinVal: 0 }); assert.deepEqual(eksen(true, seri([0, 0, 0])), {}); assert.deepEqual(eksen(true, seri([0, null, 0])), {}); assert.deepEqual(eksen(false, seri([-3, 4])), {}); assert.deepEqual(eksen(true, seri([null, null])), {}); assert.deepEqual(eksen(true, []), {}); });
test('E4 küçük ondalık ve çok büyük değerler: sonlu sayı, min < en küçük', () => {
  const a = eksen(true, seri([-0.4, 0.9, 0.3])), b = eksen(true, seri([-3e9, 2e9])); [a, b].forEach((r, i) => { assert.ok(isFinite(r.valAxisMinVal) && r.valAxisMajorUnit > 0, JSON.stringify(r)); }); assert.ok(a.valAxisMinVal < -0.4 && b.valAxisMinVal < -3e9); });
test('E5 mutasyon: etiket payı kodu devre dışı kalırsa (eski davranış: karışık işaretlide sınır YOK) E1 kırılır — test düzeltmeye duyarlı', () => {
  const k = "if (!(adim > 0) || !isFinite(alt) || alt > mn)"; assert.equal(SRC.slice(bas, son).split(k).length, 2, 'mutasyon tek yerde'); const bozuk = new Function('arr', SRC.slice(bas, son).replace('var ac4bPptxEksen =', 'return ').replace(k, 'if (true)') + '\n').bind(null, (x) => (Array.isArray(x) ? x : []))();
  const r = bozuk(true, seri([-1200000, 320000, 410000, 450000, 380000, 300000])); assert.deepEqual(r, {}, 'eski davranış: sınır verilmez (Keynote otomatik: alt sınır = veri, etiket çakışır)'); assert.notDeepEqual(r, { valAxisMinVal: -1500000, valAxisMaxVal: 1000000, valAxisMajorUnit: 500000 }); });
summary();
