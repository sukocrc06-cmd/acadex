/* ==========================================================================
   ACADEX FİNANS 2.0 · MOTOR · finansal hesaplar (finans/motor/hesap.js), 06.12.2026
   Deterministik, test edilebilir saf fonksiyonlar. Tutar parametreleri ve sonuçlar KURUŞ (tam sayı).
   Yapay zekâ hiçbir sonucu üretmez; Acadia yalnız buradan çıkan doğrulanmış sonucu yorumlar.
   window.AXF.hesap = { odemePlani, annuite, nbd, ivo, kdv, forward, oran, tohum, gunFarki }
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {}, P = AXF.para;
  /* annüite taksit (kuruş): P·r / (1 − (1+r)^−n) */
  var annuite = function (anapara, r, n) { if (n <= 0) throw new Error('vade > 0 olmalı'); return P.yuvarla(r === 0 ? anapara / n : anapara * r / (1 - Math.pow(1 + r, -n))); };
  /* tüketici kredisi ödeme planı: faize vergi (KKDF + BSMV gibi) eklenir; son taksit kuruş farkını kapatır */
  var odemePlani = function (anapara, aylikFaiz, vade, vergiOrani) {
    vergiOrani = vergiOrani || 0;
    var t = annuite(anapara, aylikFaiz * (1 + vergiOrani), vade), kalan = anapara, L = [], top = { taksit: 0, faiz: 0, vergi: 0 };
    for (var ay = 1; ay <= vade; ay++) {
      var faiz = P.carp(kalan, aylikFaiz), vergi = P.carp(faiz, vergiOrani), ana = t - faiz - vergi;
      if (ay === vade) ana = kalan;
      var tk = ana + faiz + vergi; kalan -= ana;
      L.push({ ay: ay, taksit: tk, faiz: faiz, vergi: vergi, anapara: ana, kalan: kalan });
      top.taksit += tk; top.faiz += faiz; top.vergi += vergi;
    }
    return { taksit: t, satirlar: L, toplam: top, maliyet: top.faiz + top.vergi };
  };
  /* net bugünkü değer: yatırım (kuruş, bugün) ve dönem sonu nakit akışları (kuruş) */
  var nbd = function (yatirim, akislar, r) { return P.yuvarla(akislar.reduce(function (a, c, t) { return a + c / Math.pow(1 + r, t + 1); }, -yatirim)); };
  /* iç verim oranı: ikiye bölme (−%99 … %1000) */
  var ivo = function (yatirim, akislar) {
    var f = function (r) { return akislar.reduce(function (a, c, t) { return a + c / Math.pow(1 + r, t + 1); }, -yatirim); };
    var lo = -0.99, hi = 10; if (f(lo) * f(hi) > 0) return null;
    for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  var kdv = function (matrah, oran) { return P.carp(matrah, oran); };
  /* faiz paritesi: F = S × (1 + i_yerel·g/360) / (1 + i_döviz·g/360) */
  var forward = function (spot, iYerel, iDoviz, gun) { return spot * (1 + iYerel * gun / 360) / (1 + iDoviz * gun / 360); };
  var oran = function (pay, payda) { return payda ? pay / payda : null; };
  var gunFarki = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
  /* tohumlu üreteç (mulberry32): aynı oturum + aynı senaryo sürümü = aynı veriler */
  var tohum = function (s) {
    var a = (typeof s === 'string' ? s.split('').reduce(function (h, c) { return Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; }, 2166136261) : s) >>> 0;
    var r = function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.arasi = function (x, y) { return x + r() * (y - x); };
    r.tam = function (x, y) { return Math.floor(r.arasi(x, y + 1)); };
    r.sec = function (L) { return L[Math.floor(r() * L.length)]; };
    r.adim = function (x, y, adim) { return Math.round(r.arasi(x, y) / adim) * adim; };
    return r;
  };
  AXF.hesap = { annuite: annuite, odemePlani: odemePlani, nbd: nbd, ivo: ivo, kdv: kdv, forward: forward, oran: oran, gunFarki: gunFarki, tohum: tohum };
})(typeof window !== 'undefined' ? window : globalThis);
