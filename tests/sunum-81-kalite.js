/* ==========================================================================
   ACADEX — #81 BAYAT KALİTE PUANI (tests/sunum-81-kalite.js)

   NEDEN VAR (03.12.2026, #81 §6, #80 T09):
     Basımda otomatik kalite ölçümü (kaliteOlc) konuşmacı notları yazılmadan gönderildi: T09 qualityKey'inde 4 asetatın not boyu 0.
     notlariYaz notları sonra doldurdu → deckKey değişti → rozet "bayat". Ayrıca anahtar YANIT anında alınıyordu: yanıt gelmeden not
     değişirse ölçülmemiş deste "taze" sayılabilirdi.
     Sözleşme: (1) basım ölçümü #79 fqIsBas işleri (not, fotoğraf) bitince (kaliteSonra; en çok KALITE_BEKLE_MS); (2) qualityKey =
     GÖNDERİLEN destenin anahtarı (key0).
   Çalıştırma:  node tests/sunum-81-kalite.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = ink) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []);
const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const KEY = ink.match(/  var deckKey = function \(d\) \{[^\n]+/)[0];
const IS = cut('  var fqIsler = typeof WeakMap', '  /* #74-R2 (R2-01)');
const KO0 = cut('  var kaliteBusy = null;', '  var kalBtn = Q(');
const T09 = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T09.deck.json'), 'utf8'));

/* sahte saat + sahte ağ: fn çağrısını bekletir; resolve elle */
const kur = (ko = KO0) => {
  let now = 0; const zam = []; const istek = [];
  const setTimeout = (f, ms) => { zam.push({ t: now + (ms || 0), f }); };
  const ilerle = (ms) => { const son = now + ms; for (;;) { zam.sort((a, b) => a.t - b.t); const z = zam[0]; if (!z || z.t > son) break; zam.shift(); now = z.t; z.f(); } now = son; };
  const D = { now: () => now };
  const fn = (ad, body) => new Promise((res) => istek.push({ ad, body, res }));
  const ctx = { deck: null };
  const api = new Function('arr', 'titleOf', 'setTimeout', 'Date', 'fn', 'ctx', 'chartVals', 'bodyOf', 'gorselVar', 'yerTutucu', 'paintKalite', 'dirty', 'kaliteYazi', 'teknikTazeSonuc', 'etkinKalite', 'say',
    KEY + IS + '\n' + ko.replace(/\bdeck\b/g, 'ctx.deck') + ';return { kaliteSonra, kaliteOlc, fqIsBas, fqIsVar, deckKey };')(
    arr, titleOf, setTimeout, D, fn, ctx, () => [], () => '', () => false, () => false, () => {}, () => {}, () => [], () => null, (q) => q, () => {});
  return Object.assign(api, { ctx, istek, ilerle });
};
const bos = (d) => { const o = JSON.parse(JSON.stringify(d)); o.slides.forEach((s, i) => { if (i % 3 === 0) s.notes = ''; }); delete o.quality; delete o.qualityKey; return o; };
const tik = () => new Promise((r) => setImmediate(r));

test('A1 #80 T09 gerçek destesi: kayıtlı anahtarda 4 asetatın not boyu 0, güncel destede değil (bayatın kanıtı)', () => {
  const d = T09(), K = kur();
  assert.equal(d.qualityKey.split('|').filter((x) => /:0$/.test(x)).length, 4); assert.notEqual(d.qualityKey, K.deckKey(d));
});
test('A2 basım ölçümü not işi bitene kadar gönderilmez; bitince notlu deste gönderilir ve puan taze kalır', async () => {
  const K = kur(), d = bos(T09()); K.ctx.deck = d;
  const bitti = K.fqIsBas(d); K.kaliteSonra(d); K.ilerle(10000); assert.equal(K.istek.length, 0, 'not işi sürerken ölçüldü');
  T09().slides.forEach((s, i) => { d.slides[i].notes = s.notes; }); bitti(); K.ilerle(2000);
  assert.equal(K.istek.length, 1); assert.ok(K.istek[0].body.presentation.slides.every((s, i) => s.speaker_notes === T09().slides[i].notes));
  K.istek[0].res({ quality: { score: 80 } }); await tik();
  assert.equal(d.qualityKey, K.deckKey(d));
});
test('A3 yanıt beklenirken not değişirse anahtar gönderilen desteninkidir → dürüstçe bayat', async () => {
  const K = kur(), d = bos(T09()); K.ctx.deck = d; const k0 = K.deckKey(d);
  K.kaliteOlc(d); d.slides[3].notes = 'Yeni not geldi.'; K.istek[0].res({ quality: { score: 70 } }); await tik();
  assert.equal(d.qualityKey, k0); assert.notEqual(d.qualityKey, K.deckKey(d));
});
test('A4 iş hiç bitmezse en çok KALITE_BEKLE_MS sonra yine ölçülür; yeni deste eskisini beklemez', () => {
  const K = kur(), d = bos(T09()); K.ctx.deck = d; K.fqIsBas(d); K.kaliteSonra(d);
  K.ilerle(89000); assert.equal(K.istek.length, 0); K.ilerle(3000); assert.equal(K.istek.length, 1);
  const K2 = kur(), a = bos(T09()), b = bos(T09()); K2.ctx.deck = a; K2.fqIsBas(a); K2.kaliteSonra(a); K2.ctx.deck = b; K2.kaliteSonra(b); K2.ilerle(10); assert.equal(K2.istek.length, 1); assert.equal(K2.istek[0].body.presentation.slides.length, b.slides.length);
});
test('M1 eski davranış (beklemeden ölç) not işi sürerken boş notlu desteyi gönderir → A2 düşer', () => {
  const K = kur(degis(KO0, [["      if (typeof fqIsVar === 'function' && fqIsVar(d) && Date.now() - t0 < KALITE_BEKLE_MS) { setTimeout(dene, KALITE_ARALIK_MS); return; }\n", '']])), d = bos(T09()); K.ctx.deck = d;
  K.fqIsBas(d); K.kaliteSonra(d); K.ilerle(10); assert.equal(K.istek.length, 1);
});
test('M2 anahtar yanıt anında alınırsa ölçülmemiş not taze sayılır → A3 düşer', async () => {
  const K = kur(degis(KO0, [['d.quality = q; d.qualityKey = key0;', 'd.quality = q; d.qualityKey = deckKey(d);']])), d = bos(T09()); K.ctx.deck = d;
  K.kaliteOlc(d); d.slides[3].notes = 'Yeni not geldi.'; K.istek[0].res({ quality: { score: 70 } }); await tik();
  assert.equal(d.qualityKey, K.deckKey(d));
});
summary();
