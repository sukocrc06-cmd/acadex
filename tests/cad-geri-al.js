/* ==========================================================================
   ACADEX CAD — FARK TABANLI GERİ AL (tests/cad-geri-al.js), 13.12.2026

   NEDEN VAR: eski geri al her işlemde bütün belgeyi iki kez JSON'a çeviriyor ve 120'ye kadar tam kopya
   tutuyordu; büyük DXF/DWG projelerinde her düzenleme takılıyordu. Yeni yol (cad/index.html → "geri al /
   yinele: FARK TABANLI") yalnız değişen nesnelerin eski hâlini saklar. Bu dosya: ekle/değiştir/sil/sıra/üst
   alan/blok adımlarının geri alınıp yinelenmesi, değişmeyen nesnelerin aynı nesne kalması, işlem dışı
   değişikliğin geri alınmaması, rastgele 400 işlemde eski davranışla birebir sonuç, büyük belgede süre ve
   adım boyutu, C.bul kimlik haritası.
   Çalıştırma:  node tests/cad-geri-al.js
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
const yukle = () => { global.window = {}; vm.runInThisContext(HTML.slice(bas, son)); return global.window.CAD; };
const J = (d) => JSON.stringify(d);
const cizgi = (C, d, x) => C.ekle(d, { tip: 'line', k: '0', x1: x, y1: 0, x2: x + 10, y2: 5 });

test('ekle → geri al → yinele', () => {
  const C = yukle(), d = C.yeniBelge(); cizgi(C, d, 0); const s0 = J(d);
  C.islem(d, 'Çizgi', (dd) => { cizgi(C, dd, 50); }); const s1 = J(d);
  assert.equal(d.v.length, 2); assert.equal(C.gecmisAdi().geri, 'Çizgi');
  assert.equal(C.geriAl(d).ad, 'Çizgi'); assert.equal(J(d), s0);
  assert.equal(C.yinele(d).ad, 'Çizgi'); assert.equal(J(d), s1);
});
test('taşıma: yalnız değişen nesne adıma girer, ötekiler aynı nesne kalır', () => {
  const C = yukle(), d = C.yeniBelge(); for (let i = 0; i < 50; i++) cizgi(C, d, i * 20);
  const s0 = J(d), oteki = d.v[7];
  C.islem(d, 'Taşı', (dd) => { dd.v[3].x1 += 5; dd.v[3].x2 += 5; });
  C.geriAl(d); assert.equal(J(d), s0); assert.ok(d.v[7] === oteki, 'değişmeyen nesne kimliği');
});
test('silme ve sıra geri gelir', () => {
  const C = yukle(), d = C.yeniBelge(); for (let i = 0; i < 6; i++) cizgi(C, d, i); const s0 = J(d);
  C.islem(d, 'Sil', (dd) => { C.sil(dd, dd.v[2].id); C.sil(dd, dd.v[0].id); }); assert.equal(d.v.length, 4);
  C.geriAl(d); assert.equal(J(d), s0);
  C.islem(d, 'Sırala', (dd) => { dd.v.reverse(); }); C.geriAl(d); assert.equal(J(d), s0);
});
test('üst alanlar (katman, kısıt) ve bloklar', () => {
  const C = yukle(), d = C.yeniBelge(); C.hazirla && C.hazirla(d); const s0 = J(d);
  C.islem(d, 'Katman', (dd) => { dd.katman[0].renk = '#FF0000'; dd.katman.push({ ad: 'YENI', renk: '#fff', tip: 'surekli', kal: .25, gorunur: true, kilit: false }); dd.aktif = 'YENI'; });
  C.islem(d, 'Blok', (dd) => { dd.bloklar.KAPI = { ad: 'KAPI', baz: [0, 0], v: [{ id: 'a', tip: 'line', k: '0', x1: 0, y1: 0, x2: 1, y2: 1 }], att: [] }; });
  C.islem(d, 'Ek alan', (dd) => { dd.yeniAlan = { a: [1, 2] }; });
  C.geriAl(d); C.geriAl(d); C.geriAl(d); assert.equal(J(d), s0);
  C.yinele(d); C.yinele(d); C.yinele(d); assert.equal(d.aktif, 'YENI'); assert.ok(d.bloklar.KAPI); assert.equal(J(d.yeniAlan), '{"a":[1,2]}');
});
test('değişmeyen işlem adım yazmaz; işlem dışı değişiklik geri alınmaz', () => {
  const C = yukle(), d = C.yeniBelge(); cizgi(C, d, 0);
  C.islem(d, 'Boş', () => {}); assert.equal(C.gecmisAdi().geri, null);
  C.islem(d, 'A', (dd) => { cizgi(C, dd, 30); });
  d.v[0].x1 = 999; /* panel/içe aktarma: islem dışı */
  C.islem(d, 'B', (dd) => { cizgi(C, dd, 60); });
  C.geriAl(d); C.geriAl(d); assert.equal(d.v.length, 1); assert.equal(d.v[0].x1, 999);
});
test('rastgele 400 işlem: eski (tam kopya) davranışla birebir', () => {
  const C = yukle(), d = C.yeniBelge(); for (let i = 0; i < 30; i++) cizgi(C, d, i * 3);
  let seed = 7; const r = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const yigin = [J(d)], ileri = [];
  for (let n = 0; n < 400; n++) {
    const k = r();
    if (k < .5 || yigin.length < 2) {
      C.islem(d, 'op' + n, (dd) => { const t = r();
        if (t < .3) cizgi(C, dd, r() * 100);
        else if (t < .5 && dd.v.length) C.sil(dd, dd.v[Math.floor(r() * dd.v.length)].id);
        else if (t < .8 && dd.v.length) { const e = dd.v[Math.floor(r() * dd.v.length)]; e.x1 += 1; if (r() < .3) e.renk = '#ABCDEF'; }
        else if (t < .9) dd.katman[0].kal = Math.round(r() * 10) / 10;
        else dd.v.reverse(); });
      const s = J(d); if (s !== yigin[yigin.length - 1]) { yigin.push(s); ileri.length = 0; }
    } else if (k < .8) { if (C.geriAl(d)) { ileri.push(yigin.pop()); assert.equal(J(d), yigin[yigin.length - 1], 'geri al ' + n); } }
    else { if (C.yinele(d)) { yigin.push(ileri.pop()); assert.equal(J(d), yigin[yigin.length - 1], 'yinele ' + n); } }
  }
});
test('büyük belge: 60 000 nesnede tek düzenleme hızlı, adım tek nesne', () => {
  const C = yukle(), d = C.yeniBelge(); for (let i = 0; i < 60000; i++) d.v.push({ id: 'L-' + i, tip: 'pline', k: '0', p: [[i, 0], [i + 1, 2], [i + 3, 4]], kapali: false });
  d.sonId = 60000;
  C.islem(d, 'ilk', (dd) => { dd.v[0].kapali = true; }); /* taban kurulur */
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) C.islem(d, 'Taşı', (dd) => { dd.v[100 + i].p[0][0] += 1; });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 10; console.log('        işlem başına ' + ms.toFixed(1) + ' ms');
  assert.ok(ms < 80, 'süre ' + ms);
  let adimNesne = 0; /* adım yalnız tek nesne taşır: geri al sonrası yalnız o nesne yeni */
  const once = d.v.slice(); const g = C.geriAl(d); assert.ok(g); assert.equal(d.v[109].p[0][0], 109);
  d.v.forEach((e, i) => { if (e !== once[i]) adimNesne++; }); assert.equal(adimNesne, 1, 'değişen nesne sayısı');
});
test('C.bul kimlik haritası: ekle/sil sonrası doğru, olmayan null', () => {
  const C = yukle(), d = C.yeniBelge(); for (let i = 0; i < 1000; i++) cizgi(C, d, i);
  assert.equal(C.bul(d, d.v[500].id), d.v[500]); C.sil(d, d.v[500].id); assert.equal(C.bul(d, 'LINE-501'), null);
  const e = cizgi(C, d, 5); assert.equal(C.bul(d, e.id), e); assert.equal(C.bul(d, 'YOK'), null);
});

console.log('\n' + gecen + ' test gecti' + (kalan ? ' (' + kalan + ' BASARISIZ)' : ''));
if (kalan) process.exitCode = 1;
