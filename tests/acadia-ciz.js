/* ==========================================================================
   ACADEX CAD — ACADIA ÇİZİM AJANI + DOĞRAMA BİLGİ BANKASI (tests/acadia-ciz.js), 13.12.2026

   NEDEN VAR: Acadia komut girerek çiziyor (cad/acadia-ciz.js) ve pencere/cam/cephe sistemi öneriyor
   (cad/acadia-dograma.js). Bu dosya: doğal dil → plan (oda, kolon, n+1 taslak), taslağın geometrisi (dış kabuk
   alanı, oda sayısı, her odaya kapı + pencere + mahal), planın yalnız bilinen komutlardan oluşması; bilgi bankası
   eşleşmesi, seçicinin bağlama göre sistem/cam önermesi, yasal sınır değer yazılmaması ve telifli metin
   kullanılmaması (yalnız okuma önerisi) kurallarını denetler. Tarayıcıda uçtan uca çizim Playwright ile yapıldı.
   Çalıştırma:  node tests/acadia-ciz.js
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
const TANIM = { DUVAR: 1, KAPI: 1, PENCERE: 1, MAHAL: 1, KOLON: 1, YONETMELIK: 1 };
global.window = { CUI: { d: null, sec: [] }, CKOM: { TANIM: TANIM }, CAPP: {} }; global.document = { getElementById: () => null, addEventListener() {}, querySelector: () => null };
vm.runInThisContext(HTML.slice(bas, son));
window.CUI.d = window.CAD.yeniBelge({ profil: 'mimari' });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'cad/acadia-ciz.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'cad/cad-detay.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'cad/acadia-dograma.js'), 'utf8'));
const AJ = window.CACIZ, B = window.CDOGRAMA;
const komutlar = (p) => p.adim.filter((a) => typeof a === 'string' && /^[A-ZÇĞİÖŞÜ]{3,}$/.test(a) && !/^(KAPAT)$/.test(a));

test('doğal dil → doğru plan türü; detay isteği ajana gelmez', () => {
  assert.match(AJ.anla('3+1 110 m² daire taslağı çiz').ad, /^3\+1 daire taslağı/);
  assert.match(AJ.anla('6x4 m oda çiz').ad, /^Oda 6 × 4 m/);
  assert.equal(AJ.anla('4x3 kolon 5 m aralıkla yerleştir').ad, 'Kolon ızgarası');
  assert.equal(AJ.anla('pencere detayı çiz'), null); assert.equal(AJ.anla('merhaba'), null);
});
test('taslak: kabuk alanı ±%8, her odaya kapı + pencere + mahal, sonda yönetmelik', () => {
  const p = AJ.planTaslak(3, 110, 0, 0), k = p.kutu, alan = (k[2] - k[0]) * (k[3] - k[1]) / 1e4;
  assert.ok(Math.abs(alan - 110) / 110 < .08, 'alan ' + alan);
  assert.equal(p.odalar.length, 6);
  const say = (t) => p.adim.filter((a) => a === t).length;
  assert.equal(say('KAPI'), 7); assert.equal(say('PENCERE'), 6); assert.equal(say('MAHAL'), 6); assert.equal(p.adim[p.adim.length - 1], 'YONETMELIK');
  assert.deepEqual([...new Set(komutlar(p))].filter((c) => !TANIM[c]), [], 'bilinmeyen komut');
  p.odalar.forEach((r) => assert.ok(r.w > 150 && r.h > 150, r.ad + ' boyutu'));
});
test('kolon planı: nx*ny nokta, oda planı kapalı', () => {
  const k = AJ.planKolon(4, 3, 500, 0, 0); assert.equal(k.adim.filter((a) => typeof a === 'string' && /;/.test(a)).length, 12);
  assert.ok(AJ.planOda(600, 400, 20, 0, 0).adim.includes('KAPAT'));
});
test('bilgi bankası: konu eşleşmesi ve seçici gerekçeleri', () => {
  assert.equal(B.bul('low-e cam nedir').id, 'cam-modelleri'); assert.equal(B.bul('spider cam cephe').id, 'giydirme-sistemleri'); assert.equal(B.bul('vasistas mı çift açılım mı').id, 'acilim');
  let o = B.oner(B.baglam('20 katlı batı cepheli tam cam ofis, yol kenarı'));
  assert.match(o.sistem, /Panel \(unitized\)/); assert.match(o.cam, /güneş kontrol/); assert.match(o.cam, /akustik/); assert.ok(o.detay.includes('unitized-panel'));
  o = B.oner(B.baglam('3 katlı kuzey cepheli konut penceresi'));
  assert.match(o.sistem, /Delikli cephe/); assert.doesNotMatch(o.cam, /güneş kontrol/); assert.match(o.dograma, /çift açılım/);
  assert.ok(B.cevap('ankara 12 katlı güney cephe ofis hangi cam olmalı'));
  o.detay.forEach((id) => assert.ok(window.CDETAY.bul(id), 'detay var: ' + id));
});
test('kural: yasal sınır değer yok, telifli kitap yalnız okuma önerisi', () => {
  const s = fs.readFileSync(path.join(ROOT, 'cad/acadia-dograma.js'), 'utf8');
  assert.match(s, /yasal sınır değer YAZILMAZ/); assert.match(s, /içerik kopyalanmaz/);
  B.KONU.forEach((k) => assert.ok(k.kaynak.length && k.kaynak.every((x) => B.KAYNAK[x]), k.id));
});
console.log('\n' + gecen + ' test gecti' + (kalan ? ' (' + kalan + ' BASARISIZ)' : ''));
if (kalan) process.exitCode = 1;
