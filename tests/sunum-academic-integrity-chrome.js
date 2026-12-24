/* ==========================================================================
   ACADEX — ACADEMIC INTEGRITY · GERÇEK CHROME: aritmetik "toplam" düzeltmesinin öğrenci yolu (21.12.2026)
   NE SINAR (gerçek imPlan → imUygula → qaListe → undo yolu; sağlayıcı/ağ YOK):
     T1 yanlış toplam: QA CALCULATION_MISMATCH bulur (doğru değerle), plan öğesi ONAY ister; seçilmeden uygulanmaz (metin aynı); seçilince yalnız o sayı değişir, bulgu kapanır, tek geri al eskisini getirir
     T2 doğru toplam: bulgu YOK, plan öğesi YOK
     T3 öğrencinin kendi girdisi ("ad = değer") hiçbir yolda değişmez
   Chrome yoksa ATLANDI (geçti sayılmaz). Çalıştırma: node tests/sunum-academic-integrity-chrome.js
   ========================================================================== */
'use strict';
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = (govde) => { const Z = duzenek({ ink: ink.replace(SON, KANCA + SON) }); const h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  return Z.kos('ai.html', 'ai' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=60000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const U = (id, b) => ({ id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 });
const SL = (id, t, b) => ({ id, lay: 'list', v: 0, notes: 'This slide explains ' + t.toLowerCase() + ' for the audience.', els: [H(id, t), U(id, b)] });
const DESTE = (b, lang) => ({ id: 'd1', title: 'Budget plan', lang: lang || 'en', cur: 0, kaynaklar: [], slides: [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Budget plan')] }, SL('a1', 'Budget summary', b), { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }] });
const SCEN = (D) => `var o = {}; var D = ${JSON.stringify(D)}; X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1'); await bekle(600);
  var metin = function () { return X.ic('deck.slides[1].els.filter(function (e) { return e.type === "ul"; })[0].text'); };
  o.once = metin(); o.q0 = X.ic('qaListe(deck).bulgu.filter(function (x) { return x.code === "CALCULATION_MISMATCH"; }).map(function (x) { return x.why; })');
  o.plan = X.ic('(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); return P.oto.concat(P.model).filter(function (p) { return p.tur === "akduz"; }).map(function (p) { return { onay: p.onay ? 1 : 0, ak: p.fx && p.fx.ak || (p.fx && p.fx.tur) || null }; }); })()');
  X.ic('(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); imUygula(P, deck); return 1; })()'); await bekle(200); o.secilmeden = metin();
  var u0 = X.ic('undoS.length'); X.ic('(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); P.oto.forEach(function (p) { if (p.tur === "akduz") p.secildi = true; }); imUygula(P, deck); return 1; })()'); await bekle(300);
  o.sonra = metin(); o.q1 = X.ic('qaListe(deck).bulgu.filter(function (x) { return x.code === "CALCULATION_MISMATCH"; }).length'); o.du = X.ic('undoS.length') - u0;
  X.ic('undo(); 1'); await bekle(200); o.geri = metin(); R.o = o;`;

if (!CHROME) console.log('  ATLANDI  T1–T3 (gerçek Chrome yok). Bu testler GEÇTİ sayılmadı.');
else {
  test('T1 yanlış toplam: bulgu doğru değerle, onaysız değişmez, onayla yalnız o sayı değişir, bulgu kapanır, tek geri al', async () => {
    const r = await kos(SCEN(DESTE(['Budget lines: marketing = $55,000; research = $40,000; support = $30,000.', 'The three lines sum to $135,000.'])));
    assert.ok(r.q0.length >= 1 && /125,000/.test(r.q0.join(' ')), 'bulgu doğru değeri söylemedi: ' + JSON.stringify(r.q0));
    assert.ok(r.plan.some((p) => p.onay === 1), 'toplam düzeltmesi onay istemeli: ' + JSON.stringify(r.plan));
    assert.equal(r.secilmeden, r.once, 'seçilmeden uygulandı');
    assert.ok(/sum to \$125,000/.test(r.sonra) && /marketing = \$55,000; research = \$40,000; support = \$30,000/.test(r.sonra), 'düzeltme/girdi: ' + r.sonra);
    assert.equal(r.q1, 0, 'bulgu kapanmadı'); assert.equal(r.du, 1, 'tek geri al adımı olmalı: ' + r.du); assert.equal(r.geri, r.once, 'geri al eskisini getirmedi'); });
  test('T2 doğru toplam: bulgu da plan öğesi de yok', async () => {
    const r = await kos(SCEN(DESTE(['Budget lines: marketing = $55,000; research = $40,000; support = $30,000.', 'The three lines sum to $125,000.'])));
    assert.equal(r.q0.length, 0, 'sahte bulgu: ' + JSON.stringify(r.q0)); assert.equal(r.plan.length, 0); assert.equal(r.sonra, r.once); });
  test('T3 öğrencinin kendi girdisi değişmez (Türkçe, ortalama)', async () => {
    const r = await kos(SCEN(DESTE(['Sınav notları 30, 40 ve 50 olduğundan ortalama 45’tir.'], 'tr')));
    assert.ok(r.q0.length >= 1 && /40/.test(r.q0.join(' ')), 'bulgu: ' + JSON.stringify(r.q0));
    assert.ok(/30, 40 ve 50/.test(r.sonra), 'girdi değişti: ' + r.sonra); });
}
summary();
