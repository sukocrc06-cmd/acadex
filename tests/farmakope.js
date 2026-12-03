/* ==========================================================================
   ACADEX MEDLAB — FARMAKOPE (tests/farmakope.js), 03.12.2026

   NEDEN VAR:
     - labs/farmakope/ veri dosyaları elle büyüyor: her ilaç kartının sınıfı var olmalı, id'ler tekil,
       her sınıfın en az bir ilacı, hikâye/etkileşim/vaka başvuruları gerçek ilaca gitmeli.
     - Soru üreticileri (fk-oyun.js) her zaman 4 farklı seçenek ve geçerli doğru yanıt üretmeli.
     - Etkileşim dedektifinin çeldiricileri bilinen bir etkileşim çifti olmamalı.
     - Eğitim sınırı: doz verilmez ("mg/kg", "günde X mg" gibi doz kalıpları kartlarda yok).
     - Animasyonlu anlatım (fk-film.js): her ilacın her uygulama yolu için yolculuk filmi kurulabilmeli.
     - MedLab bağlantısı: kayıt (js/acadex-medlab.js), dashboard kartı, gömülü (axm-embed) mod.
   Calistirma:  node tests/farmakope.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const L = (f) => path.join(ROOT, 'labs/farmakope', f);
const V = require(L('fk-veri.js'));
['fk-ilac-1.js', 'fk-ilac-2.js', 'fk-ilac-3.js', 'fk-ilac-4.js', 'fk-hikaye.js'].forEach((f) => require(L(f)));
const O = require(L('fk-oyun.js'));
let tohum = 7; const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);

test('ilaç kartları: en az 300, id tekil, sınıf var, alanlar dolu', () => {
  assert.ok(V.ILAC.length >= 300, 'ilaç sayısı ' + V.ILAC.length);
  const ids = new Set(); for (const d of V.ILAC) { assert.ok(!ids.has(d.id), 'yinelenen ' + d.id); ids.add(d.id); }
  for (const d of V.ILAC) {
    assert.ok(V.sinifBul(d.sinif), d.id + ' sınıfı yok: ' + d.sinif);
    for (const k of ['ad', 'en', 'kul', 'yan', 'dik']) assert.ok(String(d[k]).length > 3, d.id + ' alanı boş: ' + k);
    assert.ok(d.pk.yol.length, d.id + ' uygulama yolu yok');
  }
  for (const s of V.SINIF) { assert.ok(V.sistemBul(s.sis), s.id + ' sistemi yok'); assert.ok(V.sinifIlac(s.id).length, s.id + ' boş sınıf'); }
  for (const s of V.SISTEM) assert.ok(V.sistemIlac(s.id).length >= 5, s.id + ' çekmecesi zayıf');
});

test('doz bilgisi yok (eğitim sınırı)', () => {
  const doz = /(?<![A-Za-z0-9])\d+([.,]\d+)?\s?(mg|mcg|µg|g|ml|IU|ünite)(\/kg)?(?![a-zçğıöşü])/i;
  for (const d of V.ILAC) for (const k of ['kul', 'yan', 'dik', 'ipucu']) assert.ok(!doz.test(d[k] || ''), d.id + '.' + k + ' doz içeriyor: ' + d[k]);
});

test('hikâye, etkileşim ve vaka başvuruları gerçek ilaca gider', () => {
  assert.ok(V.HIKAYE.length >= 20 && V.ETK.length >= 30 && V.VAKA.length >= 20);
  for (const h of V.HIKAYE) for (const id of h.ilac) assert.ok(V.ilacBul(id), 'hikâye ' + h.id + ' → ' + id);
  for (const e of V.ETK) { assert.ok(V.ilacBul(e.a) && V.ilacBul(e.b), 'etkileşim ' + e.a + '+' + e.b); assert.ok([1, 2, 3].includes(e.siddet)); }
  for (const v of V.VAKA) { assert.equal(v.sec.length, 4, v.id); assert.ok(v.dogru >= 0 && v.dogru < 4); for (const id of v.ilac) assert.ok(V.ilacBul(id), 'vaka ' + v.id + ' → ' + id); }
});

test('INN kökü, Leitner, günün ilacı', () => {
  assert.equal(V.kokBul('Atorvastatin')[0], '-vastatin');
  assert.equal(V.kokBul('Metoprolol')[0], '-olol');
  assert.equal(V.kokBul('Losartan')[0], '-sartan');
  assert.deepEqual(V.tekrarSonraki(1, true, 0), { kutu: 2, vade: 2 * 864e5 });
  assert.equal(V.tekrarSonraki(5, true, 0).kutu, 5);
  assert.equal(V.tekrarSonraki(4, false, 0).kutu, 1);
  const g = V.gununIlaci('2026-12-03'); assert.equal(g.id, V.gununIlaci('2026-12-03').id); assert.ok(V.ilacHikaye(g.id).length, 'günün ilacının hikâyesi var');
});

test('soru üreticileri: 4 farklı seçenek, geçerli doğru', () => {
  for (let i = 0; i < 60; i++) for (const q of O.sinav(V, 20, rnd)) {
    assert.equal(q.sec.length, 4, q.tur); assert.equal(new Set(q.sec).size, 4, q.tur + ' yinelenen seçenek');
    assert.ok(q.dogru >= 0 && q.dogru < 4); assert.ok(q.aciklama);
  }
});

test('etkileşim çeldiricileri bilinen etkileşim değil', () => {
  const ad = (d) => d.ad.replace(/\s*\(.*?\)/g, '');
  const cift = new Set(V.ETK.flatMap((e) => { const a = ad(V.ilacBul(e.a)), b = ad(V.ilacBul(e.b)); return [a + ' + ' + b, b + ' + ' + a]; }));
  for (let i = 0; i < 200; i++) { const q = O.U.etk(V, rnd); q.sec.forEach((s, j) => { if (j !== q.dogru) assert.ok(!cift.has(s), 'çeldirici gerçek etkileşim: ' + s); }); }
});

test('rozet hesabı', () => {
  assert.deepEqual(O.rozetHesap(V, {}), []);
  const der = V.sistemIlac('der').map((d) => d.id);
  assert.deepEqual(O.rozetHesap(V, { ogren: der, oyun: { kok: 20, sinav: 80, etk: 10 }, vaka: Object.fromEntries(V.VAKA.slice(0, 10).map((v) => [v.id, 1])) }).sort(), ['cekmece', 'dedektif', 'ilk', 'klinisyen', 'kok', 'sinav']);
});

test('MedLab bağlantısı ve sayfa', () => {
  const m = read('js/acadex-medlab.js'), d = read('dashboard.html'), h = read('labs/farmakope/index.html'), a = read('labs/farmakope/fk-app.js');
  assert.match(m, /farmakope: \{ t: 'Farmakope', src: 'labs\/farmakope\/index\.html' \}/);
  assert.match(d, /data-medlab-open="farmakope"/);
  assert.match(read('css/acadex-medlab.css'), /\.axm-cover-fkp/);
  assert.match(h, /classList\.add\('axm-embed'\)/);
  for (const f of ['fk-veri.js', 'fk-ilac-1.js', 'fk-ilac-2.js', 'fk-ilac-3.js', 'fk-ilac-4.js', 'fk-hikaye.js', 'fk-mekanizma.js', 'fk-film.js', 'fk-oyun.js', 'fk-app.js']) assert.ok(h.indexOf('src="' + f + '"') > 0, f + ' yüklenmiyor');
  assert.ok(h.indexOf('fk-app.js') > h.indexOf('fk-oyun.js') && h.indexOf('fk-film.js') < h.indexOf('fk-app.js'));
  assert.match(a, /pubchem\.ncbi\.nlm\.nih\.gov\/rest\/pug\/compound\/name\//, 'kimya öğrencinin tarayıcısından PubChem');
  assert.ok(!/öğretmen|ödev|sınıfa ilet/i.test(h + a + read('labs/farmakope/fk-oyun.js')), 'öğretmen/ödev özelliği yok');
});

test('yolculuk filmi: her ilaç ve her yol için kurgu', () => {
  global.window = { document: {} }; require(L('fk-film.js')); const F = global.window.FKFILM;
  const sistemik = (y) => !/^(top|göz|goz|in|vajinal)$/.test(y);
  for (const d of V.ILAC) {
    const s = V.sinifBul(d.sinif), sis = V.sistemBul(s.sis);
    for (const y of d.pk.yol) {
      const k = F.kurgu(d, s, sis, y), ad = k.sahne.map((x) => x.ad);
      assert.equal(ad[ad.length - 1], 'Özet', d.id + '/' + y);
      assert.ok(ad.includes('Hedef'), d.id + '/' + y + ' hedef sahnesi yok');
      assert.equal(ad.includes('Atılım'), sistemik(y), d.id + '/' + y + ' atılım');
      if (y === 'o') assert.deepEqual(ad.slice(0, 4), ['Yutma', 'Çözünme', 'Emilim', F.bilgi(d, s, sis).biyo ? 'Proteoliz' : 'Karaciğer']);
      for (const x of k.sahne) { assert.ok(x.sure > 0 && typeof x.kur === 'function'); const a = typeof x.alt === 'function' ? [x.alt(0.1), x.alt(0.9)] : [x.alt]; a.forEach((t) => assert.ok(t && !/undefined|null/.test(t), d.id + '/' + y + ' altyazı: ' + t)); }
    }
  }
  const b = (id) => { const d = V.ilacBul(id), s = V.sinifBul(d.sinif); return F.bilgi(d, s, V.sistemBul(s.sis)); };
  assert.equal(b('clopidogrel').onilac, true); assert.equal(b('gentamicin').atilim, 'bobrek'); assert.equal(b('rituximab').biyo, true);
});

summary();
