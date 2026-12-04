/* ==========================================================================
   ACADEX — #81 SENTETİK DESTE · KAYNAKÇA YUVASI (tests/sunum-81-sayim.js)

   NEDEN VAR (03.12.2026, #81 §5, #80 T05/T06):
     Sayfa sayısı istendiğinde kaynakça yeri peşin ayrılıyordu: sunucuya contentCount = icerikKapasite(n, 1), sayiAyarla ek = 1.
     Kurgusal/sentetik veri destesinde veri asetatları kaynaktan soyulur (bvSoy), hiçbir asetat kaynağa bağlı kalmaz, kaynakça
     basılmaz → deste bir asetat eksik (T05 12 istendi 11 basıldı, T06 10→9; SLIDE_COUNT_UNDER, REFS_MISSING).
     Sözleşme: sentetik notta contentCount kaynakça yeri ayırmaz (kaynakcaYeri); sayiAyarla'nın ek'i kaynakçanın GERÇEKTEN basılıp
     basılmayacağıdır (kaynakcaBasilir: soyulmadan kalan asetat atfı). Gerçek veride davranış aynı.
   Çalıştırma:  node tests/sunum-81-sayim.js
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
const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const SA0 = cut('  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const kur = (sa = SA0) => new Function('arr', 'ICERIK', sa + BV + ';return { sayiAyarla, icerikKapasite, kaynakcaYeri, kaynakcaBasilir, bvKur, bvSoy };')(arr, ICERIK);
const K = kur();
const NOT5 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T05.not.txt'), 'utf8').split('---\n')[1];
const NOT6 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T06.not.txt'), 'utf8');
/* T05 benzeri şerit: kapak + 10 gövde + kapanış; tek web kaynağı yalnız veri asetatlarına bağlı (bvSoy soyar) */
const SERIT = (atifKavram) => [{ k: 'cover', t: 'Acil servis bekleme süresi' }].concat(
  ['Bekleme süresi neden önemli', 'Başvuru ve bekleme tablosu', 'Başvuru grafiği', 'Bekleme süresi grafiği', 'Toplam değişim ve CAGR', 'Trend analizi', 'Formüller', 'Sınırlılıklar', 'Sonuçlar', 'Öneriler'].map((t, i) =>
    ({ k: i === 1 ? 'table' : i === 2 || i === 3 ? 'chart' : 'list', t, b: i >= 1 && i <= 4 ? ['2020 yılında başvuru 148.200, 2024 yılında 190.310; ortalama bekleme 41,5 dk → 36,1 dk.'] : ['Genel açıklama ' + i], src: (i >= 1 && i <= 4) || (atifKavram && i === 6) ? [1] : [], data: null })),
  [{ k: 'end', t: 'Teşekkürler' }]);
/* bas.then içindeki sıra: bvSoy → sayiAyarla(ek) → atıf süzgeci → kaynakça; basılan toplam = şerit + gündem */
const bas = (KK, not, n, atifKavram) => {
  const out = SERIT(atifKavram), srcs = [{ id: 1, apa: 'x' }], pm = {}, bv = KK.bvKur(not);
  if (bv.sentetik) KK.bvSoy(out, bv);
  KK.sayiAyarla(out, n, pm, srcs.length && (!bv.sentetik || KK.kaynakcaBasilir(out, srcs)) ? 1 : 0, not);
  const kul = new Set(out.flatMap((s) => arr(s.src))); const refs = srcs.some((x) => kul.has(x.id));
  return { toplam: out.length + (refs ? 1 : 0) + (pm.gundem || 0), refs, pm };
};

test('A1 kapasite: sentetik notta kaynakça yeri istenmez (T05: 12 → 9 içerik), gerçek veride değişmez', () => {
  assert.equal(K.kaynakcaYeri(NOT5), 0); assert.equal(K.kaynakcaYeri(NOT6), 0); assert.equal(K.kaynakcaYeri('Türkiye enflasyonu 2020-2024'), 1);
  assert.equal(K.icerikKapasite(12, K.kaynakcaYeri(NOT5)), 9); assert.equal(K.icerikKapasite(12, 1), 8);
  assert.match(ink, /contentCount: icerikKapasite\(o\.n, kaynakcaYeri\(o\.not\)\)/);
});
test('A2 T05 benzeri sentetik deste (hiçbir atıf kalmaz): istenen 12 tam basılır, kaynakça yok', () => {
  const r = bas(K, NOT5, 12, false); assert.equal(r.refs, false); assert.equal(r.toplam, 12); assert.equal(r.pm.sayi.eksik, 0);
  const o = SERIT(false); K.bvSoy(o, K.bvKur(NOT5)); assert.ok(o.every((x) => !arr(x.src).length), 'veri asetatları soyulmalı (önkoşul)');
});
test('A3 sentetik ama kavram asetatı kaynağa bağlı: kaynakça basılır, toplam yine 12 (fazla birleşir)', () => {
  const r = bas(K, NOT5, 12, true); assert.equal(r.refs, true); assert.equal(r.toplam, 12);
});
test('A4 negatif: gerçek veri notunda kaynakça yeri ayrılır ve basılır (12)', () => {
  const r = bas(K, 'Gerçek kamu verisiyle analiz yap.', 12, false); assert.equal(r.refs, true); assert.equal(r.toplam, 12);
});
test('M1 eski davranış (sentetikte de ek = 1) T05 benzeri destede 11 basar → A2 düşer', () => {
  const out = SERIT(false), pm = {}, bv = K.bvKur(NOT5); K.bvSoy(out, bv); K.sayiAyarla(out, 12, pm, 1, NOT5);
  assert.equal(out.length + (pm.gundem || 0), 11);
});
summary();
