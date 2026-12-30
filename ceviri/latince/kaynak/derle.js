/* Whitaker's WORDS veri dosyalarını tarayıcı verisine çevirir (Acadex Çeviri · Latince).
   Kullanım: node ceviri/latince/kaynak/derle.js <whitakers-words klasörü>   → ../veri.js
   WORDS: © William A. Whitaker; veri ve program her amaçla serbest (LICENCE.txt). Program kodu ALINMADI, yalnız sözlük ve ek tablosu. */
'use strict';
const fs = require('fs'), path = require('path'), K = process.argv[2];
if (!K) { console.error('klasör gerekli'); process.exit(1); }
const oku = (f) => fs.readFileSync(path.join(K, f), 'latin1').split(/\r?\n/);
const sade = (x) => x.toLowerCase().replace(/v/g, 'u').replace(/j/g, 'i');
/* sözlük: kökler | tür+bölüm | kod | İngilizce anlam */
const S = [];
oku('DICTLINE.GEN').forEach((l) => {
  if (!l.trim()) return;
  const kok = [0, 19, 38, 57].map((i) => l.slice(i, i + 19).trim()).map((x) => x || ''), b = l.slice(76, 100).trim().split(/\s+/), kod = l.slice(100, 110).trim().split(/\s+/).join('');
  while (kok.length > 1 && !kok[kok.length - 1]) kok.pop();
  S.push([kok.join(' ').replace(/ {2,}/g, ' - '), b.join(' '), kod, l.slice(110).trim()].join('|'));
});
/* ekler: tür, bölüm, dal, özellikler, kök no, ek, sıklık */
const E = [];
oku('INFLECTS.LAT').forEach((l) => {
  l = l.replace(/--.*$/, '').trim(); if (!l) return;
  const t = l.split(/\s+/), sik = t.pop(); t.pop();
  let ek = ''; if (!/^\d+$/.test(t[t.length - 1])) ek = t.pop();
  const uz = +t.pop(), no = +t.pop(); if (uz !== ek.length) throw new Error('ek: ' + l);
  E.push([t.join(' '), no, sade(ek), sik].join('|'));
});
/* kuraldışı biçimler: biçim / tanım / anlam */
const U = [], u = oku('UNIQUES.LAT').filter((x) => x.trim());
for (let i = 0; i + 2 < u.length + 1; i += 3) if (u[i + 2]) U.push([sade(u[i].trim()), u[i + 1].trim().split(/\s+/).join(' '), u[i + 2].trim()].join('|'));
fs.writeFileSync(path.join(__dirname, '..', 'veri.js'), "/* ELLE DÜZENLENMEZ: node ceviri/latince/kaynak/derle.js. Kaynak: Whitaker's WORDS, © William A. Whitaker; her amaçla serbest kullanım izni. */\n(function (g) { var V = " + JSON.stringify({ S: S.join('\n'), E: E.join('\n'), U: U.join('\n') }) + "; if (typeof module !== 'undefined' && module.exports) module.exports = V; else g.LATVERI = V; })(typeof self !== 'undefined' ? self : this);\n");
console.log(S.length, 'madde,', E.length, 'ek,', U.length, 'kuraldışı');
