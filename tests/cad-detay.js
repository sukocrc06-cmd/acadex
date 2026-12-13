/* ==========================================================================
   ACADEX CAD — ACADIA DETAY MOTORU (tests/cad-detay.js), 13.12.2026

   NEDEN VAR: Acadia mimari detayları kendisi çiziyor (cad/cad-detay.js). Geometriyi dil modeli değil
   parametrik reçeteler üretir; bu dosya her reçetenin geçerli, sonlu, katmanlı ve etiketli nesne ürettiğini,
   parametrelerin sınırlara kısıldığını, doğal dil çözümlemesinin doğru detayı ve değerleri seçtiğini,
   her kartta standart/kaynak notu ve "öğretim amaçlı" uyarısı bulunduğunu denetler.
   Çalıştırma:  node tests/cad-detay.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
let gecen = 0, kalan = 0;
const test = (ad, fn) => { try { fn(); gecen++; console.log('  ok    ' + ad); } catch (e) { kalan++; console.log('  FAIL  ' + ad + '\n        ' + (e && e.message)); } };

const HTML = fs.readFileSync(path.join(ROOT, 'cad/index.html'), 'utf8');
const bas = HTML.indexOf('<script>') + 8, son = HTML.indexOf('})(window);', bas) + 11;
global.window = { CUI: {}, CKOM: {}, CAPP: {} }; global.document = { getElementById: () => null, addEventListener() {} };
vm.runInThisContext(HTML.slice(bas, son));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'cad/cad-detay.js'), 'utf8'));
const DT = window.CDETAY, C = window.CAD;

test('16 reçete, 4 aile; kimlikler tekil', () => {
  assert.ok(DT.R.length >= 16); assert.equal(new Set(DT.R.map((r) => r.id)).size, DT.R.length);
  Object.keys(DT.AILE).forEach((a) => assert.ok(DT.R.filter((r) => r.aile === a).length >= 3, a));
});
test('her reçete: sonlu geometri, bilinen katman, kapalı tarama, etiket ve başlık', () => {
  const sonlu = (x) => typeof x === 'number' && isFinite(x);
  DT.R.forEach((r) => {
    const u = DT.uret(r.id, {});
    assert.ok(u.E.length > 20, r.id + ' nesne');
    u.E.forEach((e) => {
      assert.ok(DT.KAT[e.k], r.id + ' katman ' + e.k);
      if (e.p) e.p.forEach((q) => assert.ok(sonlu(q[0]) && sonlu(q[1]), r.id + ' nokta'));
      if (e.tip === 'hatch') { assert.ok(e.sinir[0].length >= 3 && C.DESEN[e.desen], r.id + ' tarama'); assert.ok(e.olcek > 0); }
      if (e.tip === 'line') assert.ok([e.x1, e.y1, e.x2, e.y2].every(sonlu), r.id + ' çizgi');
      if (e.tip === 'arc' || e.tip === 'circle') assert.ok(e.r > 0 && sonlu(e.cx) && sonlu(e.cy), r.id + ' yay');
      if (e.tip === 'text') assert.ok(e.h > 0 && typeof e.m === 'string' && e.m.length <= 500, r.id + ' yazı');
    });
    assert.ok(u.etiket.length >= 5, r.id + ' etiket ' + u.etiket.length);
    assert.ok(u.E.some((e) => e.tip === 'text' && /^DETAY · /.test(e.m)), r.id + ' başlık');
    assert.ok(u.E.some((e) => e.tip === 'text' && /öğretim amaçlı/.test(e.m)), r.id + ' uyarı');
    assert.ok(r.std.length >= 1 && u.notlar.length >= 1, r.id + ' kaynak/not');
  });
});
test('parametreler sınırlara kısılır, seçenek dışı değer varsayılana döner', () => {
  assert.equal(DT.uret('kenet-sacak', { egim: 90 }).p.egim, 45);
  assert.equal(DT.uret('kenet-sacak', { egim: -5 }).p.egim, 3);
  assert.equal(DT.uret('doner-kapi', { kanat: 5 }).p.kanat, 4);
  assert.equal(DT.uret('doner-kapi', { kanat: 'x' }).p.kanat, 3);
});
test('doğal dil: detay ve değerler', () => {
  let a = DT.anla('20 derece kenet çatı saçak detayı çiz, 16 cm taş yünü');
  assert.equal(a.id, 'kenet-sacak'); assert.equal(a.prm.egim, 20); assert.equal(a.prm.yal, 160);
  a = DT.anla('4 kanatlı 300 cm çaplı döner kapı planı çiz'); assert.equal(a.id, 'doner-kapi'); assert.equal(a.prm.kanat, 4); assert.equal(a.prm.cap, 3000);
  assert.equal(DT.anla('yeşil çatı detayı çizer misin').id, 'yesil-cati');
  assert.equal(DT.anla('giydirme cephe döşeme önü yangın bariyeri detayı').id, 'giydirme-doseme');
  assert.equal(DT.anla('bodrum perdesi su yalıtımı detayı çiz').id, 'bodrum-perde');
  assert.equal(DT.anla('merhaba nasılsın'), null); assert.equal(DT.anla('plan çiz'), null);
});
test('ürün kuralı: öğretmen/sınıf/ödev yok; üretici çizimi kopyası iddiası yok', () => {
  const s = fs.readFileSync(path.join(ROOT, 'cad/cad-detay.js'), 'utf8');
  assert.doesNotMatch(s, /öğretmene ilet|ödev ver|sınıf oluştur/i);
  assert.match(s, /Detaylar ÖZGÜNDÜR: üretici çizimi kopyalanmaz/);
});
console.log('\n' + gecen + ' test gecti' + (kalan ? ' (' + kalan + ' BASARISIZ)' : ''));
if (kalan) process.exitCode = 1;
