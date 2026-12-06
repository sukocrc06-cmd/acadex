/* ==========================================================================
   ACADEX FİNANS 2.0 · MOTOR · para (finans/motor/para.js), 06.12.2026
   Bütün tutarlar KURUŞ cinsinden tam sayı tutulur; kayan nokta yalnız oran tarafında kalır
   ve her çarpımdan sonra kuruşa yuvarlanır (yarım kuruş sıfırdan uzağa). Arayüz yalnız biçimler.
   window.AXF.para = { kr, tl, carp, bol, topla, yuvarla, bicim, oku, dagit }
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {};
  var guvenli = function (v) { if (!Number.isSafeInteger(v)) throw new Error('para: güvenli tam sayı değil (' + v + ')'); return v; };
  /* yarım sıfırdan uzağa; 1e-9 kayan nokta tozunu temizler (ör. 1.005 × 100) */
  var yuvarla = function (x) { var s = x < 0 ? -1 : 1, a = Math.abs(x); return s * Math.floor(a + 0.5 + 1e-9); };
  var kr = function (tlTutar) { return guvenli(yuvarla(Number(tlTutar) * 100)); };          /* 12,34 TL → 1234 */
  var tl = function (kurus) { return guvenli(kurus) / 100; };                                 /* yalnız gösterim ve grafik için */
  var carp = function (kurus, oran) { return guvenli(yuvarla(guvenli(kurus) * oran)); };       /* tutar × oran */
  var bol = function (kurus, bolen) { if (!bolen) throw new Error('para: sıfıra bölme'); return guvenli(yuvarla(guvenli(kurus) / bolen)); };
  var topla = function (L) { return L.reduce(function (a, v) { return guvenli(a + guvenli(v)); }, 0); };
  /* tutarı ağırlıklara kuruşu kaybetmeden dağıt (en büyük kalan yöntemi) */
  var dagit = function (kurus, agirlik) {
    var t = agirlik.reduce(function (a, w) { return a + w; }, 0); if (!t) return agirlik.map(function () { return 0; });
    var ham = agirlik.map(function (w) { return kurus * w / t; }), tab = ham.map(function (h) { return Math.floor(h); }), kalan = kurus - tab.reduce(function (a, v) { return a + v; }, 0);
    ham.map(function (h, i) { return [h - Math.floor(h), i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, kalan).forEach(function (x) { tab[x[1]]++; });
    return tab;
  };
  /* Türkçe biçim: 1.234,56 ₺ */
  var bicim = function (kurus, o) {
    o = o || {}; if (kurus == null || !isFinite(kurus)) return '—';
    var ond = o.ondalik == null ? 2 : o.ondalik, v = Math.abs(kurus) / 100, s = v.toFixed(ond).split('.');
    var ana = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (kurus < 0 ? '−' : (o.isaret && kurus > 0 ? '+' : '')) + ana + (s[1] ? ',' + s[1] : '') + (o.birim === false ? '' : ' ' + (o.birim || '₺'));
  };
  /* "1.234,56" · "1234.56" · "1234,5 TL" girişini kuruşa çevirir; anlaşılmazsa NaN */
  var oku = function (s) {
    if (typeof s === 'number') return kr(s);
    s = String(s == null ? '' : s).trim().replace(/\s|TL|₺|%/g, '').replace('−', '-');
    if (!s) return NaN;
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var v = Number(s); return isFinite(v) ? kr(v) : NaN;
  };
  AXF.para = { kr: kr, tl: tl, carp: carp, bol: bol, topla: topla, yuvarla: yuvarla, bicim: bicim, oku: oku, dagit: dagit };
})(typeof window !== 'undefined' ? window : globalThis);
