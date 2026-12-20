/* ==========================================================================
   ORBIS · YDS laboratuvarı genişletme partileri (kaynak, yayına girmez) — 21.12.2026
   supabase/yds/lab/parti-NN.js dosyaları sırayla laboratuvarların SONUNA eklenir (eski soru
   numaraları değişmez: öğrencinin ilerlemesi soru numarasına bağlı).
   Parti biçimi: { no, <tip>: [K(...)] , cloze: { parcalar: { c2: {baslik, metin} }, sorular: [...] }, okuma: {...} }
   Yazım: doğru seçenek BAŞTA K(tip, gövde, [doğru, ç1..ç4], açıklama, { z: 'orta'|'sinav'|'zor', konu, parca });
   bozan S(...) ile (I–V harfi). Harfler laboratuvar başına tohumlu ve dengeli dağıtılır.
   Setler 10'arlı (aynı parçanın soruları bölünmez); bir partide bir tipin soruları kolaydan zora yazılır.
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const HARF = ['A', 'B', 'C', 'D', 'E'];
function rnd(seed) { let x = seed >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function partiler() {
  return fs.readdirSync(__dirname).filter((f) => /^parti-\d{2}\.js$/.test(f)).sort().map((f) => require(path.join(__dirname, f)));
}
function ekle(LAB) {
  partiler().forEach(function (P) {
    LAB.forEach(function (l, li) {
      const blok = P[l.tip]; if (!blok) return;
      const sorular = Array.isArray(blok) ? blok : blok.sorular, parcalar = Array.isArray(blok) ? null : blok.parcalar;
      if (parcalar) { l.parcalar = l.parcalar || {}; Object.keys(parcalar).forEach(function (k) { if (l.parcalar[k]) throw new Error(l.id + ': parça anahtarı yineleniyor ' + k); l.parcalar[k] = parcalar[k]; }); }
      const say = { A: 0, B: 0, C: 0, D: 0, E: 0 }; l.sorular.forEach(function (q) { if (q.cevap) say[q.cevap]++; });
      sorular.forEach(function (q) { if (!q.dogruIlk) say[q.cevap]++; });
      const r = rnd(P.no * 7919 + li * 104729 + 13);
      sorular.forEach(function (q) {
        let cevap = q.cevap, sec = q.secenekler.slice();
        if (q.dogruIlk) {
          const min = Math.min.apply(null, HARF.map(function (h) { return say[h]; }));
          const aday = HARF.filter(function (h) { return say[h] <= min; });
          cevap = aday[Math.floor(r() * aday.length)]; say[cevap]++;
          const dogru = sec[0], yanlis = sec.slice(1);
          for (let i = yanlis.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = yanlis[i]; yanlis[i] = yanlis[j]; yanlis[j] = t; }
          const yer = HARF.indexOf(cevap); sec = yanlis.slice(0, yer).concat([dogru], yanlis.slice(yer));
        }
        const s = { tip: q.tip, govde: q.govde, secenekler: sec, cevap: cevap, aciklama: q.aciklama, parti: P.no };
        if (q.ek) Object.keys(q.ek).forEach(function (k) { s[k] = q.ek[k]; });
        l.sorular.push(s);
      });
    });
  });
  return LAB;
}
module.exports = ekle;
module.exports.partiler = partiler;
