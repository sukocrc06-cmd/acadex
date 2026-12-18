/* ==========================================================================
   ORBIS · YDS denemeleri ortak yardımcı (kaynak, yayına girmez) — 18.12.2026
   Yazım kuralı: her soru DOĞRU seçenek BAŞTA yazılır: K(tip, gövde, [doğru, ç1, ç2, ç3, ç4], açıklama, ek).
   paket() denemeyi kurarken seçenekleri tohumlu karıştırır ve doğru harfleri dengeler
   (bozan soruları S ile yazılır; harfi I–V sırası belirler). Açıklamalar harfe değil içeriğe atıf yapar.
   ========================================================================== */
'use strict';
const HARF = ['A', 'B', 'C', 'D', 'E'];
function K(tip, govde, sec, aciklama, ek) { return { tip: tip, govde: govde, secenekler: sec, dogruIlk: true, aciklama: aciklama, ek: ek || null }; }
function S(tip, govde, sec, cevap, aciklama, ek) { return { tip: tip, govde: govde, secenekler: sec, cevap: cevap, aciklama: aciklama, ek: ek || null }; }
function rnd(seed) { let x = seed >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
/* doğru harf hedefleri: sabit (bozan) cevaplar sayılır, kalanlar en az kullanılan harflere tohumlu sırayla dağılır */
function paket(o) {
  const r = rnd(o.meta.no * 7919 + 17), say = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  o.sorular.forEach(function (q) { if (!q.dogruIlk) say[q.cevap]++; });
  const sorular = o.sorular.map(function (q) {
    let cevap = q.cevap, sec = q.secenekler.slice();
    if (q.dogruIlk) {
      const min = Math.min.apply(null, HARF.map(function (h) { return say[h]; }));
      const aday = HARF.filter(function (h) { return say[h] <= min + 1; });
      cevap = aday[Math.floor(r() * aday.length)]; say[cevap]++;
      const dogru = sec[0], yanlis = sec.slice(1);
      for (let i = yanlis.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = yanlis[i]; yanlis[i] = yanlis[j]; yanlis[j] = t; }
      const yer = HARF.indexOf(cevap); sec = yanlis.slice(0, yer).concat([dogru], yanlis.slice(yer));
    }
    const s = { tip: q.tip, govde: q.govde, secenekler: sec, cevap: cevap, aciklama: q.aciklama };
    if (q.ek) Object.keys(q.ek).forEach(function (k) { s[k] = q.ek[k]; });
    return s;
  });
  return { id: 'deneme-' + o.meta.no, baslik: 'YDS Deneme ' + o.meta.no, meta: o.meta, parcalar: o.parcalar, sorular: sorular };
}
module.exports = { K: K, S: S, paket: paket };
