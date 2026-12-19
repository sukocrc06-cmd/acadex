/* ==========================================================================
   ACADEX KIDS · çizimler (js/kids-ciz.js), 12.11.2026 — kids/assets/kids-ciz.js ile aynı dosya; yönetim paneli kartlarda kullanır
   Tek çizim dili: kalın lacivert kontur, düz renk, yuvarlak köşe. Hepsi SVG, dışarıdan
   görsel yok. Mini Acadia (maskot), hayvan avatarlar, resimli şifre simgeleri, adalar,
   bulut, balon, boya lekesi. W.KIDS_CIZ
   ========================================================================== */
(function (W) {
  'use strict';
  var M = '#23304D';   /* mürekkep */
  function svg(vb, ic, cls, ek) { return '<svg class="kc ' + (cls || '') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false"' + (ek || '') + '>' + ic + '</svg>'; }
  function yildizNokta(cx, cy, R, r) {
    var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; p.push((cx + q * Math.cos(a)).toFixed(1) + ',' + (cy + q * Math.sin(a)).toFixed(1)); }
    return p.join(' ');
  }

  /* ---------- Mini Acadia ---------- */
  var GOZ = {
    mutlu: '<ellipse cx="41" cy="50" rx="4.2" ry="5.4" fill="' + M + '"/><ellipse cx="59" cy="50" rx="4.2" ry="5.4" fill="' + M + '"/><circle cx="42.6" cy="48" r="1.6" fill="#fff"/><circle cx="60.6" cy="48" r="1.6" fill="#fff"/>',
    kutlama: '<path d="M36 51 q5 -7 10 0 M54 51 q5 -7 10 0" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/>',
    dusun: '<ellipse cx="42" cy="49" rx="4" ry="5" fill="' + M + '"/><ellipse cx="60" cy="49" rx="4" ry="5" fill="' + M + '"/><circle cx="43.5" cy="47" r="1.5" fill="#fff"/><circle cx="61.5" cy="47" r="1.5" fill="#fff"/><path d="M36 41 l9 -2 M55 39 l9 2" stroke="' + M + '" stroke-width="2.4" stroke-linecap="round"/>',
    uyku: '<path d="M36 50 q5 4 10 0 M54 50 q5 4 10 0" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/>'
  };
  var AGIZ = {
    mutlu: '<path d="M44 59 q6 7 12 0" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/>',
    kutlama: '<path d="M43 58 q7 11 14 0 z" fill="#E5484D" stroke="' + M + '" stroke-width="2.6" stroke-linejoin="round"/>',
    dusun: '<circle cx="51" cy="61" r="2.6" fill="none" stroke="' + M + '" stroke-width="2.6"/>',
    uyku: '<path d="M46 60 q4 3 8 0" fill="none" stroke="' + M + '" stroke-width="2.6" stroke-linecap="round"/>'
  };
  function acadia(o) {
    o = o || {}; var mood = GOZ[o.mood] ? o.mood : 'mutlu', pts = yildizNokta(50, 52, 37, 20);
    var kol = o.mood === 'kutlama'
      ? '<path d="M20 44 q-9 -9 -6 -19 M80 44 q9 -9 6 -19" fill="none" stroke="' + M + '" stroke-width="3.2" stroke-linecap="round"/>'
      : (o.pose === 'isaret' ? '<path d="M80 46 q10 -4 14 -14" fill="none" stroke="' + M + '" stroke-width="3.2" stroke-linecap="round"/><circle cx="94" cy="31" r="3" fill="#FFD23F" stroke="' + M + '" stroke-width="2"/>'
        : o.pose === 'el' ? '<g class="kc-acd-el"><path d="M80 46 q12 -6 12 -20" fill="none" stroke="' + M + '" stroke-width="3.2" stroke-linecap="round"/><circle cx="92" cy="24" r="4.5" fill="#FFD23F" stroke="' + M + '" stroke-width="2"/></g>' : '');
    return svg('0 0 100 100', '<g class="kc-acadia kc-' + mood + '">' + kol +
      '<polygon points="' + pts + '" fill="' + M + '" stroke="' + M + '" stroke-width="19" stroke-linejoin="round"/>' +
      '<polygon points="' + pts + '" fill="#FFD23F" stroke="#FFD23F" stroke-width="13" stroke-linejoin="round"/>' +
      '<path d="M30 30 q6 -9 16 -9" fill="none" stroke="#FFF1B0" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="33" cy="58" rx="5" ry="3.4" fill="#FF9E8A"/><ellipse cx="67" cy="58" rx="5" ry="3.4" fill="#FF9E8A"/>' +
      GOZ[mood] + '<g class="kc-acd-agiz">' + AGIZ[mood] + '</g></g>', 'kc-acd' + (o.cls ? ' ' + o.cls : ''));
  }

  /* ---------- hayvan avatarlar ---------- */
  var HAYVAN = {
    ayi: { r: '#C98A4B', k: 'yuvarlak', b: '#F3D9B5' }, tavsan: { r: '#F4F1EA', k: 'uzun', b: '#FFC9D4' }, kedi: { r: '#FF9F45', k: 'sivri', b: '#FFE2BF' },
    kopek: { r: '#E9C58E', k: 'sarkik', b: '#FFF3DD' }, panda: { r: '#FFFFFF', k: 'yuvarlak', b: '#FFFFFF', koyu: 1 }, tilki: { r: '#F0703A', k: 'sivri', b: '#FFF3E4' },
    kurbaga: { r: '#5CC97B', k: 'goz', b: '#C9F2C4' }, civciv: { r: '#FFD84D', k: 'yok', b: '#FFD84D', gaga: 1 }
  };
  /* sınıfta eşsiz yüz (20261114b): hayvan + arka plan rengi; 8 × 8 = 64 farklı yüz */
  var YUZ_RENK = [['Kırmızı', '#FF6B6B'], ['Turuncu', '#FF9F43'], ['Sarı', '#FFD23F'], ['Yeşil', '#4CC38A'], ['Mavi', '#4AA8FF'], ['Mor', '#A07CF0'], ['Pembe', '#FF7AA8'], ['Turkuaz', '#2EC4B6']];
  var HAYVAN_AD = { tavsan: 'Tavşan', ayi: 'Ayı', kedi: 'Kedi', civciv: 'Civciv', panda: 'Panda', kurbaga: 'Kurbağa', tilki: 'Tilki', kopek: 'Köpek' };
  function renkNo(r) { if (r == null || r === '') return -1; r = +r; return r >= 0 && r < 8 && r === Math.floor(r) ? r : -1; }
  /* "Mavi kedi" (renk yoksa yalnız hayvan) */
  function yuzAd(hayvan, renk) { var a = HAYVAN_AD[hayvan] || '', n = renkNo(renk); return n < 0 ? a : YUZ_RENK[n][0] + ' ' + a.toLocaleLowerCase('tr'); }
  function avatar(ad, renk) {
    var h = HAYVAN[ad] || HAYVAN.ayi, ks = h.koyu ? M : h.r, kulak = '', rn = renkNo(renk);
    var zemin = rn < 0 ? '' : '<circle cx="50" cy="52" r="47" fill="' + YUZ_RENK[rn][1] + '" stroke="' + M + '" stroke-width="3"/><circle cx="50" cy="52" r="40" fill="#fff" opacity=".35"/>';
    if (h.k === 'yuvarlak') kulak = '<circle cx="26" cy="26" r="12" fill="' + ks + '" stroke="' + M + '" stroke-width="3"/><circle cx="74" cy="26" r="12" fill="' + ks + '" stroke="' + M + '" stroke-width="3"/>';
    if (h.k === 'uzun') kulak = '<ellipse cx="36" cy="18" rx="8" ry="20" fill="' + h.r + '" stroke="' + M + '" stroke-width="3"/><ellipse cx="64" cy="18" rx="8" ry="20" fill="' + h.r + '" stroke="' + M + '" stroke-width="3"/><ellipse cx="36" cy="18" rx="3" ry="12" fill="' + h.b + '"/><ellipse cx="64" cy="18" rx="3" ry="12" fill="' + h.b + '"/>';
    if (h.k === 'sivri') kulak = '<path d="M18 40 L22 10 L44 26 Z M82 40 L78 10 L56 26 Z" fill="' + h.r + '" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>';
    if (h.k === 'sarkik') kulak = '<ellipse cx="18" cy="48" rx="9" ry="20" fill="#A8743A" stroke="' + M + '" stroke-width="3"/><ellipse cx="82" cy="48" rx="9" ry="20" fill="#A8743A" stroke="' + M + '" stroke-width="3"/>';
    if (h.k === 'goz') kulak = '<circle cx="32" cy="24" r="12" fill="' + h.r + '" stroke="' + M + '" stroke-width="3"/><circle cx="68" cy="24" r="12" fill="' + h.r + '" stroke="' + M + '" stroke-width="3"/>';
    var goz = h.k === 'goz'
      ? '<circle cx="32" cy="24" r="5" fill="' + M + '"/><circle cx="68" cy="24" r="5" fill="' + M + '"/><circle cx="33.5" cy="22.5" r="1.6" fill="#fff"/><circle cx="69.5" cy="22.5" r="1.6" fill="#fff"/>'
      : (h.koyu ? '<ellipse cx="36" cy="50" rx="9" ry="11" fill="' + M + '"/><ellipse cx="64" cy="50" rx="9" ry="11" fill="' + M + '"/><circle cx="37" cy="49" r="3" fill="#fff"/><circle cx="63" cy="49" r="3" fill="#fff"/>'
        : '<circle cx="37" cy="50" r="4.6" fill="' + M + '"/><circle cx="63" cy="50" r="4.6" fill="' + M + '"/><circle cx="38.4" cy="48.4" r="1.5" fill="#fff"/><circle cx="64.4" cy="48.4" r="1.5" fill="#fff"/>');
    var burun = h.gaga ? '<path d="M43 60 L57 60 L50 70 Z" fill="#FF8A3D" stroke="' + M + '" stroke-width="2.6" stroke-linejoin="round"/>'
      : (h.k === 'goz' ? '<path d="M36 62 q14 12 28 0" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/>'
        : '<ellipse cx="50" cy="66" rx="14" ry="10" fill="' + h.b + '"/><ellipse cx="50" cy="61" rx="4.6" ry="3.4" fill="' + M + '"/><path d="M50 64 v4 M50 68 q-5 5 -9 1 M50 68 q5 5 9 1" fill="none" stroke="' + M + '" stroke-width="2.4" stroke-linecap="round"/>');
    return svg('0 0 100 100', zemin + kulak + '<circle cx="50" cy="54" r="34" fill="' + h.r + '" stroke="' + M + '" stroke-width="3"/>' +
      (h.k === 'goz' ? '' : '<ellipse cx="27" cy="62" rx="5" ry="3.4" fill="#FF9E8A" opacity=".8"/><ellipse cx="73" cy="62" rx="5" ry="3.4" fill="#FF9E8A" opacity=".8"/>') + goz + burun, 'kc-av');
  }

  /* ---------- resimli şifre / çıkartma simgeleri ---------- */
  var S = 'stroke="' + M + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var SIMGE = {
    elma: '<path d="M50 34 c-22 -14 -38 6 -30 30 c6 18 20 24 30 16 c10 8 24 2 30 -16 c8 -24 -8 -44 -30 -30 z" fill="#E5484D" ' + S + '/><path d="M50 34 q0 -12 8 -18" fill="none" ' + S + '/><path d="M58 20 q12 -8 20 2 q-12 8 -20 -2 z" fill="#4CC38A" ' + S + '/><path d="M32 50 q2 -10 10 -12" fill="none" stroke="#FFB4B6" stroke-width="4" stroke-linecap="round"/>',
    top: '<circle cx="50" cy="52" r="34" fill="#4AA8FF" ' + S + '/><path d="M20 38 q30 16 60 0 M18 60 q32 -14 64 0" fill="none" stroke="#FFD23F" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="52" r="34" fill="none" ' + S + '/>',
    balik: '<path d="M16 52 q26 -30 56 0 q-30 30 -56 0 z" fill="#FF8A3D" ' + S + '/><path d="M70 52 l18 -16 v32 z" fill="#FF8A3D" ' + S + '/><circle cx="32" cy="48" r="4" fill="' + M + '"/><path d="M46 38 q8 14 0 28" fill="none" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/>',
    cicek: '<path d="M50 60 v30" ' + S + ' fill="none"/><path d="M50 78 q-14 -10 -20 2 q12 8 20 -2 z" fill="#4CC38A" ' + S + '/><g fill="#FF7AA8" ' + S + '><circle cx="50" cy="22" r="12"/><circle cx="70" cy="36" r="12"/><circle cx="62" cy="58" r="12"/><circle cx="38" cy="58" r="12"/><circle cx="30" cy="36" r="12"/></g><circle cx="50" cy="42" r="10" fill="#FFD23F" ' + S + '/>',
    ay: '<path d="M62 14 a38 38 0 1 0 22 62 a30 30 0 0 1 -22 -62 z" fill="#FFD23F" ' + S + '/><circle cx="40" cy="48" r="3.4" fill="' + M + '"/><path d="M40 62 q8 6 14 0" fill="none" ' + S + '/>',
    araba: '<path d="M10 62 v-12 q0 -6 8 -6 h10 l10 -16 h28 l12 16 h6 q8 0 8 8 v10 z" fill="#E5484D" ' + S + '/><path d="M36 44 l6 -10 h10 v10 z M58 34 h6 l8 10 h-14 z" fill="#CDEBFF" ' + S + '/><circle cx="30" cy="66" r="10" fill="#fff" ' + S + '/><circle cx="72" cy="66" r="10" fill="#fff" ' + S + '/><circle cx="30" cy="66" r="3" fill="' + M + '"/><circle cx="72" cy="66" r="3" fill="' + M + '"/>',
    kus: '<ellipse cx="48" cy="54" rx="28" ry="24" fill="#4AA8FF" ' + S + '/><path d="M74 48 l16 4 l-16 6 z" fill="#FFD23F" ' + S + '/><circle cx="62" cy="46" r="4" fill="' + M + '"/><path d="M30 52 q14 -14 26 4 q-14 10 -26 -4 z" fill="#2F7FD6" ' + S + '/><path d="M42 78 v10 M54 78 v10" ' + S + ' fill="none"/>',
    cilek: '<path d="M50 90 q-34 -18 -30 -48 q30 -14 60 0 q4 30 -30 48 z" fill="#E5484D" ' + S + '/><path d="M26 40 q10 -14 24 -6 q14 -8 24 6 q-12 8 -24 2 q-12 6 -24 -2 z" fill="#4CC38A" ' + S + '/><g fill="#FFD23F"><circle cx="38" cy="56" r="2.4"/><circle cx="52" cy="54" r="2.4"/><circle cx="64" cy="58" r="2.4"/><circle cx="44" cy="70" r="2.4"/><circle cx="58" cy="70" r="2.4"/></g>',
    kedi: '<path d="M20 44 L24 14 L44 30 Z M80 44 L76 14 L56 30 Z" fill="#8E7CF0" ' + S + '/><circle cx="50" cy="56" r="32" fill="#8E7CF0" ' + S + '/><circle cx="38" cy="52" r="4.4" fill="' + M + '"/><circle cx="62" cy="52" r="4.4" fill="' + M + '"/><path d="M46 62 h8 l-4 5 z" fill="#FF9E8A" stroke="' + M + '" stroke-width="2"/><path d="M50 67 q-5 6 -10 2 M50 67 q5 6 10 2 M22 60 h12 M66 60 h12" fill="none" stroke="' + M + '" stroke-width="2.4" stroke-linecap="round"/>',
    yildiz: '<polygon points="' + yildizNokta(50, 52, 36, 17) + '" fill="#FFD23F" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>',
    gokkusagi: '<g fill="none" stroke-width="8" stroke-linecap="round"><path d="M12 78 a38 38 0 0 1 76 0" stroke="#E5484D"/><path d="M21 78 a29 29 0 0 1 58 0" stroke="#FFD23F"/><path d="M30 78 a20 20 0 0 1 40 0" stroke="#4CC38A"/><path d="M39 78 a11 11 0 0 1 22 0" stroke="#4AA8FF"/></g><path d="M8 78 a42 42 0 0 1 84 0" fill="none" ' + S + '/>',
    firca: '<path d="M60 14 l22 22 l-34 34 l-22 -22 z" fill="#FFB347" ' + S + '/><path d="M26 48 l22 22 q-4 18 -30 16 q-4 -24 8 -38 z" fill="#E5484D" ' + S + '/>',
    kilit: '<rect x="24" y="44" width="52" height="40" rx="10" fill="#C9D3E6" ' + S + '/><path d="M34 44 v-10 a16 16 0 0 1 32 0 v10" fill="none" ' + S + '/><circle cx="50" cy="62" r="5" fill="' + M + '"/>',
    dolap: '<path d="M30 18 L42 12 q8 10 16 0 L70 18 L88 34 L76 46 L70 40 L70 86 L30 86 L30 40 L24 46 L12 34 Z" fill="#8E7CF0" ' + S + '/><path d="M42 12 q8 10 16 0" fill="none" ' + S + '/><circle cx="50" cy="56" r="7" fill="#FFD23F" ' + S + '/>',
    nota: '<path d="M40 70 V22 L80 14 V62" fill="none" ' + S + ' stroke-width="5"/><ellipse cx="32" cy="72" rx="12" ry="9" fill="#FF6B5B" ' + S + '/><ellipse cx="72" cy="64" rx="12" ry="9" fill="#FF6B5B" ' + S + '/><path d="M40 32 L80 24" ' + S + ' stroke-width="5"/>',
    veli: '<circle cx="36" cy="30" r="12" fill="#FFC2A1" ' + S + '/><path d="M16 80 q0 -32 20 -32 q20 0 20 32 z" fill="#4AA8FF" ' + S + '/><circle cx="68" cy="44" r="9" fill="#FFC2A1" ' + S + '/><path d="M54 82 q0 -24 14 -24 q14 0 14 24 z" fill="#FFD23F" ' + S + '/>',
    ses: '<path d="M16 40 h14 l20 -16 v52 l-20 -16 h-14 z" fill="#FFD23F" ' + S + '/><path d="M62 36 q10 14 0 28 M72 26 q18 24 0 48" fill="none" ' + S + '/>',
    mikrofon: '<rect x="36" y="12" width="28" height="46" rx="14" fill="#E5484D" ' + S + '/><path d="M24 46 a26 26 0 0 0 52 0 M50 72 v14 M36 88 h28" fill="none" ' + S + '/>',
    oynat: '<path d="M32 20 L78 50 L32 80 Z" fill="#fff" ' + S + '/>',
    ev: '<path d="M14 50 L50 18 L86 50" fill="none" ' + S + '/><path d="M24 46 v38 h52 v-38" fill="#fff" ' + S + '/><rect x="42" y="58" width="16" height="26" rx="3" fill="#FFB347" ' + S + '/>',
    album: '<rect x="18" y="16" width="64" height="70" rx="8" fill="#8E7CF0" ' + S + '/><rect x="28" y="16" width="6" height="70" fill="#6C59D8"/><polygon points="' + yildizNokta(58, 50, 16, 8) + '" fill="#FFD23F" stroke="' + M + '" stroke-width="2.6" stroke-linejoin="round"/>',
    tik: '<path d="M18 54 l20 20 l44 -48" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>',
    geri: '<path d="M60 18 L28 50 L60 82" fill="none" stroke="' + M + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  /* bilinmeyen ad: tema çizimlerinden (kids-resim.js) */
  function disIc(ad) { return W.KIDS_RESIM && W.KIDS_RESIM.var(ad) ? W.KIDS_RESIM.ic(ad) : ''; }
  function simge(ad, cls) { return svg('0 0 100 100', SIMGE[ad] || disIc(ad) || SIMGE.yildiz, 'kc-simge ' + (cls || '')); }

  /* ---------- sahne parçaları ---------- */
  function bulut(cls) { return svg('0 0 200 90', '<path d="M30 76 q-24 0 -24 -20 q0 -18 22 -20 q4 -24 32 -24 q20 0 28 16 q10 -8 26 -4 q20 4 20 22 q22 0 22 16 q0 14 -18 14 z" fill="#fff" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>', 'kc-bulut ' + (cls || '')); }
  /* ek: büyüyen ada süsleri ve sakinler (kids-odul.js), simgenin önünde/arkasında çizilir */
  function ada(renk, ic, kilitli, ek) {
    return svg('0 0 200 170',
      '<path d="M22 86 q78 -34 156 0 q-6 44 -40 62 q-38 20 -76 0 q-34 -18 -40 -62 z" fill="#B98A5A" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M56 122 q10 10 22 6 M110 136 q12 4 22 -6" fill="none" stroke="#8F6740" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="100" cy="84" rx="82" ry="26" fill="' + (kilitli ? '#D5DDEA' : renk) + '" stroke="' + M + '" stroke-width="3"/>' +
      '<path d="M40 80 q20 -10 44 -8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>' +
      '<g class="kc-ada-ana" transform="translate(62 2) scale(.76)"' + (kilitli ? ' opacity=".5"' : '') + '>' + (SIMGE[ic] || disIc(ic)) + '</g>' + (ek ? '<g class="kc-ada-ek">' + ek + '</g>' : ''), 'kc-ada', ' overflow="visible"');
  }
  function balon(renk) {
    return svg('0 0 100 150', '<path d="M50 104 q-6 22 4 42" fill="none" stroke="' + M + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M50 6 c26 0 42 20 42 46 c0 28 -22 52 -42 52 c-20 0 -42 -24 -42 -52 c0 -26 16 -46 42 -46 z" fill="' + renk + '" stroke="' + M + '" stroke-width="3"/>' +
      '<path d="M44 102 h12 l4 9 h-20 z" fill="' + renk + '" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M24 40 q4 -18 20 -22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>', 'kc-balon');
  }
  function leke(renk) {
    return svg('0 0 100 100', '<path d="M50 8 c14 -4 22 8 32 12 c12 6 14 20 8 30 c-4 8 4 16 -2 26 c-8 12 -22 8 -32 14 c-12 6 -26 2 -32 -10 c-4 -10 -16 -12 -14 -26 c2 -12 10 -14 12 -24 c4 -14 14 -18 28 -22 z" fill="' + renk + '" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M30 32 q8 -12 20 -12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>', 'kc-leke');
  }
  /* boyama resmi: 0 güneş, ağaç, elma, top · 1 bulut, ev, şapka (kardan adamda), çiçek. data-parca ile boyanır */
  function boyamaResmi(n) {
    var B = 'fill="#fff" stroke="' + M + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    var par = function (id, ic) { return '<g data-parca="' + id + '" tabindex="0" role="button" aria-label="' + id + '">' + ic + '</g>'; }, ks = ' stroke="' + M + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    /* 19.12.2026 madalya başına ayrı resim: 2 deniz, 3 bahçe (temel renkler), 4 hayvanlar, 5 parti (ikinci renk paketi) */
    var SV = function (ic) { return '<svg class="kc kc-boyama" viewBox="0 0 400 300" role="img" aria-label="Boyama resmi">' + ic + '</svg>'; };
    var gz = function (cx, cy) { return '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + M + '"/>'; };
    if (n === 2) return SV('<path d="M0 124 q50 -12 100 0 t100 0 t100 0 t100 0 v176 h-400 z" fill="#D6F0FF"' + ks + '/>' +
      '<path d="M96 98 V30 l46 60 z" fill="#FFF7E0"' + ks + '/>' +
      par('boat', '<path d="M40 100 h126 l-22 34 h-82 z" ' + B + '/>') +
      par('fish', '<path d="M262 200 q32 -30 64 0 q-32 30 -64 0 z" ' + B + '/><path d="M326 200 l20 -16 v32 z" ' + B + '/>' + gz(280, 196)) +
      par('starfish', '<path d="M80 222 l8 18 l20 2 l-15 13 l5 20 l-18 -11 l-18 11 l5 -20 l-15 -13 l20 -2 z" ' + B + '/>') +
      par('seaweed', '<path d="M186 296 q-18 -30 0 -58 q18 -28 0 -56 h30 q18 28 0 56 q-18 28 0 58 z" ' + B + '/>') +
      par('octopus', '<path d="M300 112 q0 -34 34 -34 q34 0 34 34 v24 q-6 10 -12 0 q-6 10 -12 0 q-6 10 -12 0 q-6 10 -12 0 q-6 10 -12 0 q-6 10 -10 0 z" ' + B + '/>' + gz(322, 108) + gz(346, 108)));
    if (n === 3) return SV('<path d="M0 236 q100 -24 200 -4 q100 20 200 -6 v74 h-400 z" fill="#EAF7E3"' + ks + '/>' +
      par('kite', '<path d="M318 22 l30 40 l-30 42 l-30 -42 z" ' + B + '/>') + '<path d="M318 104 q-10 30 8 54 q-14 24 4 52" fill="none"' + ks + '/>' +
      par('butterfly', '<path d="M186 84 q-38 -40 -44 0 q6 36 44 0 z M190 84 q38 -40 44 0 q-6 36 -44 0 z" ' + B + '/>') + '<path d="M188 62 v44" fill="none"' + ks + '/>' +
      par('car', '<path d="M30 252 v-28 q0 -8 8 -8 h20 l18 -24 h60 l20 24 h20 q8 0 8 8 v28 z" ' + B + '/>') + '<circle cx="70" cy="254" r="14" fill="' + M + '"/><circle cx="160" cy="254" r="14" fill="' + M + '"/><path d="M84 214 l10 -14 h40 l10 14 z" fill="#BDE8FF"' + ks + '/>' +
      par('carrot', '<path d="M224 196 l16 72 l16 -72 z" ' + B + '/>') + '<path d="M240 196 q-12 -20 -4 -26 q6 8 4 26 q8 -18 16 -16 q-2 10 -16 16" fill="#7ED39C"' + ks + '/>' +
      par('frog', '<path d="M290 270 q0 -42 40 -42 q40 0 40 42 z" ' + B + '/><circle cx="312" cy="230" r="11" ' + B + '/><circle cx="348" cy="230" r="11" ' + B + '/>' + gz(312, 230) + gz(348, 230)));
    if (n === 4) return SV('<path d="M0 236 q100 -24 200 -4 q100 20 200 -6 v74 h-400 z" fill="#EAF7E3"' + ks + '/>' +
      par('pig', '<path d="M50 160 l-6 -26 l24 12 z M110 160 l6 -26 l-24 12 z" ' + B + '/><circle cx="80" cy="180" r="36" ' + B + '/><circle cx="80" cy="192" r="14" ' + B + '/>' + gz(68, 168) + gz(92, 168) + '<circle cx="75" cy="192" r="3" fill="' + M + '"/><circle cx="85" cy="192" r="3" fill="' + M + '"/>') +
      par('bear', '<circle cx="176" cy="118" r="13" ' + B + '/><circle cx="224" cy="118" r="13" ' + B + '/><circle cx="200" cy="148" r="38" ' + B + '/>' + '<circle cx="200" cy="162" r="15" fill="#F3E3C8"' + ks + '/>' + gz(186, 140) + gz(214, 140) + '<circle cx="200" cy="158" r="4" fill="' + M + '"/>') +
      par('cat', '<path d="M292 128 l6 -32 l20 20 z M352 128 l-6 -32 l-20 20 z" ' + B + '/><path d="M290 150 q0 -36 32 -36 q32 0 32 36 q0 28 -32 28 q-32 0 -32 -28 z" ' + B + '/>') + '<circle cx="308" cy="146" r="6" fill="#FFD23F"' + ks + '/><circle cx="336" cy="146" r="6" fill="#FFD23F"' + ks + '/>' +
      par('mouse', '<circle cx="232" cy="242" r="11" ' + B + '/><path d="M220 276 q0 -30 34 -30 q34 0 34 30 z" ' + B + '/>' + gz(270, 262)) + '<path d="M220 274 q-26 6 -34 -12" fill="none"' + ks + '/>');
    if (n === 5) return SV('<path d="M0 248 h400 v52 h-400 z" fill="#FFF1D6"' + ks + '/>' +
      par('cake', '<rect x="40" y="196" width="100" height="56" rx="8" ' + B + '/><path d="M40 214 q12 12 25 0 q12 12 25 0 q12 12 25 0 q12 12 25 0" fill="none"' + ks + '/>') + '<rect x="84" y="170" width="12" height="26" rx="4" fill="#4AA8FF"' + ks + '/><path d="M90 168 q-8 -12 0 -20 q8 8 0 20" fill="#FFD23F"' + ks + '/>' +
      par('box', '<rect x="170" y="176" width="84" height="76" rx="6" ' + B + '/>') + '<path d="M212 176 v76 M170 214 h84" fill="none" stroke="#E5484D" stroke-width="7"/>' +
      par('umbrella', '<path d="M262 104 q58 -72 116 0 q-14 -10 -29 0 q-15 -10 -29 0 q-15 -10 -29 0 q-15 -10 -29 0 z" ' + B + '/>') + '<path d="M320 102 v62 q0 14 -14 10" fill="none"' + ks + '/>' +
      par('rock', '<path d="M290 252 q2 -32 36 -36 q34 -2 42 36 z" ' + B + '/>'));
    if (n === 1) return '<svg class="kc kc-boyama" viewBox="0 0 400 300" role="img" aria-label="Boyama resmi">' +
      '<path d="M0 240 q100 -22 200 -6 q100 18 200 -6 v74 h-400 z" fill="#EAF7E3"' + ks + '/>' +
      par('cloud', '<path d="M56 92 c-30 0 -34 -38 -6 -42 c4 -30 48 -34 58 -8 c22 -12 48 4 42 26 c16 8 8 24 -8 24 z" ' + B + '/>') +
      par('house', '<path d="M40 250 V172 L96 126 L152 172 V250 Z" ' + B + '/><path d="M82 250 V208 q14 -14 28 0 V250 Z" fill="#FFD23F"' + ks + '/><path d="M60 180 h20 v18 h-20 z M112 180 h20 v18 h-20 z" fill="#BDE8FF"' + ks + '/>') +
      '<circle cx="244" cy="214" r="46" fill="#fff"' + ks + '/><circle cx="244" cy="138" r="34" fill="#fff"' + ks + '/><circle cx="232" cy="134" r="4" fill="' + M + '"/><circle cx="256" cy="134" r="4" fill="' + M + '"/><path d="M244 142 l18 6 l-18 4 z" fill="#FF8A3D"' + ks + '/><path d="M232 158 q12 8 24 0" fill="none"' + ks + '/><circle cx="244" cy="200" r="4" fill="' + M + '"/><circle cx="244" cy="222" r="4" fill="' + M + '"/>' +
      par('hat', '<path d="M200 112 q-2 -12 10 -12 h6 V52 q0 -8 8 -8 h40 q8 0 8 8 V100 h6 q12 0 10 12 z" ' + B + '/><path d="M216 88 h56" fill="none" stroke="#FF6F7D" stroke-width="7"/>') +
      '<path d="M344 262 V206 M344 240 q-18 -2 -22 -18 q18 0 22 18 M344 246 q18 -2 22 -18 q-18 0 -22 18" fill="#7ED39C"' + ks + '/>' +
      par('flower', [0, 1, 2, 3, 4].map(function (i) { var t = (i * 72 - 90) * Math.PI / 180; return '<circle cx="' + (344 + 24 * Math.cos(t)).toFixed(1) + '" cy="' + (182 + 24 * Math.sin(t)).toFixed(1) + '" r="17" ' + B + '/>'; }).join('') + '<circle cx="344" cy="182" r="13" fill="#FFD23F"' + ks + '/>') + '</svg>';
    return '<svg class="kc kc-boyama" viewBox="0 0 400 300" role="img" aria-label="Boyama resmi">' +
      '<path d="M0 232 q100 -30 200 -6 q100 24 200 -8 v82 h-400 z" fill="#EAF7E3" stroke="' + M + '" stroke-width="3"/>' +
      '<g data-parca="sun" tabindex="0" role="button" aria-label="sun"><g stroke="' + M + '" stroke-width="3" stroke-linecap="round"><path d="M70 14 v14 M70 112 v14 M14 70 h14 M112 70 h14 M30 30 l10 10 M100 100 l10 10 M110 30 l-10 10 M40 100 l-10 10"/></g><circle cx="70" cy="70" r="32" ' + B + '/></g>' +
      '<rect x="262" y="150" width="26" height="90" rx="6" fill="#B98A5A" stroke="' + M + '" stroke-width="3"/>' +
      '<g data-parca="tree" tabindex="0" role="button" aria-label="tree"><path d="M275 30 c40 0 66 26 66 60 c0 34 -28 62 -66 62 c-38 0 -66 -28 -66 -62 c0 -34 26 -60 66 -60 z" ' + B + '/></g>' +
      '<g data-parca="apple" tabindex="0" role="button" aria-label="apple"><path d="M140 196 c-20 -12 -36 6 -28 28 c6 16 18 22 28 14 c10 8 22 2 28 -14 c8 -22 -8 -40 -28 -28 z" ' + B + '/><path d="M140 196 q0 -10 8 -16" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/></g>' +
      '<g data-parca="ball" tabindex="0" role="button" aria-label="ball"><circle cx="350" cy="236" r="30" ' + B + '/><path d="M324 224 q26 14 52 0 M322 246 q28 -12 56 0" fill="none" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/></g></svg>';
  }


  /* ---------- Numbers: rakam kartı ve nokta kartı ---------- */
  function sayiKart(n, renk) {
    return svg('0 0 100 100', '<rect x="6" y="6" width="88" height="88" rx="24" fill="#fff" stroke="' + M + '" stroke-width="3"/>' +
      '<text x="50" y="' + (n >= 10 ? 70 : 74) + '" text-anchor="middle" font-family="\'Baloo 2\',Nunito,sans-serif" font-weight="800" font-size="' + (n >= 10 ? 56 : 68) + '" fill="' + renk + '" stroke="' + M + '" stroke-width="3" paint-order="stroke" stroke-linejoin="round">' + n + '</text>', 'kc-sayi');
  }
  var NOKTA = { 1: [[50, 50]], 2: [[32, 50], [68, 50]], 3: [[26, 70], [50, 30], [74, 70]], 4: [[32, 32], [68, 32], [32, 68], [68, 68]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 30], [50, 30], [72, 30], [28, 70], [50, 70], [72, 70]], 7: [[28, 26], [50, 26], [72, 26], [39, 50], [61, 50], [39, 74], [61, 74]], 8: [[22, 34], [41, 34], [59, 34], [78, 34], [22, 66], [41, 66], [59, 66], [78, 66]],
    9: [[28, 26], [50, 26], [72, 26], [28, 50], [50, 50], [72, 50], [28, 74], [50, 74], [72, 74]], 10: [[16, 36], [33, 36], [50, 36], [67, 36], [84, 36], [16, 64], [33, 64], [50, 64], [67, 64], [84, 64]] };
  /* 11-20: beşerli sıralar (12 = 5 + 5 + 2), çocuk beşer beşer sayar */
  function noktaYer(n) {
    if (NOKTA[n]) return NOKTA[n];
    var sat = Math.ceil(n / 5), ara = sat > 3 ? 18 : 20, l = [];
    for (var i = 0; i < n; i++) l.push([18 + (i % 5) * 16, 50 + (Math.floor(i / 5) - (sat - 1) / 2) * ara]);
    return l;
  }
  function noktalar(n, renk) {
    var r = n > 10 ? 6.4 : n >= 8 ? 7.5 : n >= 5 ? 9 : 11;
    return svg('0 0 100 100', '<rect x="6" y="6" width="88" height="88" rx="24" fill="#fff" stroke="' + M + '" stroke-width="3"/>' +
      noktaYer(n).map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + renk + '" stroke="' + M + '" stroke-width="2.6"/>'; }).join(''), 'kc-nokta');
  }
  /* sayılı balon: balonun üstüne rakam */
  function sayiBalon(n, renk) {
    return balon(renk).replace('</svg>', '<text x="50" y="' + (n >= 10 ? 66 : 70) + '" text-anchor="middle" font-family="\'Baloo 2\',Nunito,sans-serif" font-weight="800" font-size="' + (n >= 10 ? 40 : 48) + '" fill="#fff" stroke="' + M + '" stroke-width="3" paint-order="stroke">' + n + '</text></svg>');
  }

  /* ---------- avatar giysileri (avatarla aynı 100x100 düzlem, taşabilir) ---------- */
  var GIYSI = {
    fiyonk: '<path d="M60 18 L48 8 L48 30 Z M60 18 L72 8 L72 30 Z" transform="translate(6 2)" fill="#FF6FA5" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><circle cx="66" cy="20" r="5" fill="#FFB3CF" stroke="' + M + '" stroke-width="3"/>',
    sapka: '<path d="M34 26 L50 -10 L66 26 Z" fill="#8E7CF0" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M40 13 L60 13 M37 20 L63 20" stroke="#FFD23F" stroke-width="4"/><circle cx="50" cy="-11" r="6" fill="#FFD23F" stroke="' + M + '" stroke-width="3"/>',
    kulaklik: '<path d="M18 56 q0 -46 32 -46 q32 0 32 46" fill="none" stroke="' + M + '" stroke-width="6" stroke-linecap="round"/><path d="M18 56 q0 -46 32 -46 q32 0 32 46" fill="none" stroke="#4AA8FF" stroke-width="2.4" stroke-linecap="round"/><rect x="8" y="48" width="16" height="24" rx="7" fill="#4AA8FF" stroke="' + M + '" stroke-width="3"/><rect x="76" y="48" width="16" height="24" rx="7" fill="#4AA8FF" stroke="' + M + '" stroke-width="3"/>',
    tac: '<path d="M30 28 L30 8 L40 18 L50 4 L60 18 L70 8 L70 28 Z" fill="#FFD23F" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="20" r="3.6" fill="#E5484D"/><circle cx="38" cy="23" r="2.6" fill="#4AA8FF"/><circle cx="62" cy="23" r="2.6" fill="#4CC38A"/>',
    gozluk: '<circle cx="37" cy="50" r="11" fill="rgba(170,220,255,.35)" stroke="' + M + '" stroke-width="3.4"/><circle cx="63" cy="50" r="11" fill="rgba(170,220,255,.35)" stroke="' + M + '" stroke-width="3.4"/><path d="M48 49 q2 -3 4 0" fill="none" stroke="' + M + '" stroke-width="3"/>',
    gunes: '<rect x="24" y="42" width="24" height="16" rx="7" fill="' + M + '"/><rect x="52" y="42" width="24" height="16" rx="7" fill="' + M + '"/><path d="M48 48 h4" stroke="' + M + '" stroke-width="3"/><path d="M29 46 l6 -2 M57 46 l6 -2" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>',
    /* tema giysileri: konu adası bitince açılır */
    kulak: '<path d="M24 34 q26 -22 52 0" fill="none" stroke="' + M + '" stroke-width="7" stroke-linecap="round"/><path d="M24 34 q26 -22 52 0" fill="none" stroke="#FF6FA5" stroke-width="3" stroke-linecap="round"/><path d="M24 30 L22 2 L44 18 Z M76 30 L78 2 L56 18 Z" fill="#FF9F45" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M27 22 L26 10 L36 17 Z M73 22 L74 10 L64 17 Z" fill="#FFC9D4"/>',
    cicektac: '<path d="M22 30 q28 -18 56 0" fill="none" stroke="#4CC38A" stroke-width="4" stroke-linecap="round"/>' + [[24, 28, '#FF6FA5'], [37, 19, '#FFD23F'], [50, 16, '#8E7CF0'], [63, 19, '#4AA8FF'], [76, 28, '#FF6FA5']].map(function (x) { return '<circle cx="' + x[0] + '" cy="' + x[1] + '" r="7" fill="' + x[2] + '" stroke="' + M + '" stroke-width="2.6"/><circle cx="' + x[0] + '" cy="' + x[1] + '" r="2.6" fill="#FFF3B0"/>'; }).join(''),
    bant: '<path d="M16 38 q34 -20 68 0 v10 q-34 -20 -68 0 z" fill="#E5484D" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M20 41 q30 -16 60 0" fill="none" stroke="#fff" stroke-width="2.4"/>',
    asci: '<path d="M30 28 q-16 -2 -14 -16 q2 -12 16 -8 q4 -14 18 -14 q14 0 18 14 q14 -4 16 8 q2 14 -14 16 z" fill="#fff" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><rect x="30" y="22" width="40" height="10" rx="2" fill="#fff" stroke="' + M + '" stroke-width="3"/>',
    pervane: '<path d="M26 28 q0 -24 24 -24 q24 0 24 24 z" fill="#4AA8FF" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M50 4 v24" stroke="#FFD23F" stroke-width="5"/><path d="M50 4 v-6" stroke="' + M + '" stroke-width="3"/><path d="M50 -4 q-14 -6 -20 0 q6 6 20 0 q14 6 20 0 q-6 -6 -20 0 z" fill="#E5484D" stroke="' + M + '" stroke-width="2.6" stroke-linejoin="round"/>',
    bere: '<path d="M22 32 q0 -30 28 -30 q28 0 28 30 z" fill="#E5484D" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><rect x="20" y="26" width="60" height="11" rx="5" fill="#fff" stroke="' + M + '" stroke-width="3"/><circle cx="50" cy="-1" r="7" fill="#fff" stroke="' + M + '" stroke-width="3"/>',
    maske: '<rect x="20" y="40" width="60" height="20" rx="10" fill="#8E7CF0" stroke="' + M + '" stroke-width="3"/><path d="M29 51 q8 5 16 0 M55 51 q8 5 16 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M20 48 h-6 M80 48 h6" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/>',
    kep: '<path d="M34 20 v12 q16 8 32 0 v-12" fill="' + M + '" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M16 18 L50 4 L84 18 L50 30 Z" fill="' + M + '" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M50 17 L80 20 V36" fill="none" stroke="#FFD23F" stroke-width="3" stroke-linecap="round"/><circle cx="80" cy="38" r="3.6" fill="#FFD23F"/>',
    semsiye: '<path d="M14 26 q36 -36 72 0 z" fill="#4CC38A" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M38 26 q12 -30 24 0" fill="#FFD23F" stroke="' + M + '" stroke-width="3" stroke-linejoin="round"/><path d="M50 -6 v-4" stroke="' + M + '" stroke-width="3" stroke-linecap="round"/><path d="M50 26 v6" stroke="' + M + '" stroke-width="3"/>',
    yanak: '<path d="M27 58 l2.6 5.4 l6 .8 l-4.4 4.2 l1 6 l-5.2 -2.8 l-5.2 2.8 l1 -6 l-4.4 -4.2 l6 -.8 z" fill="#FFD23F" stroke="' + M + '" stroke-width="2.2" stroke-linejoin="round"/><path d="M73 58 l2.6 5.4 l6 .8 l-4.4 4.2 l1 6 l-5.2 -2.8 l-5.2 2.8 l1 -6 l-4.4 -4.2 l6 -.8 z" fill="#FFD23F" stroke="' + M + '" stroke-width="2.2" stroke-linejoin="round"/>'
  };
  function giysi(ad) { return GIYSI[ad] ? svg('0 0 100 100', GIYSI[ad], 'kc-giysi', ' overflow="visible"') : ''; }
  /* giydirilmiş avatar: g = {bas, yuz} */
  function avatarGiy(hayvan, g, renk) {
    g = g || {}; var ek = giysi(g.yuz) + giysi(g.bas);
    return ek ? '<span class="kc-giyik">' + avatar(hayvan, renk) + ek + '</span>' : avatar(hayvan, renk);
  }

  W.KIDS_CIZ = { acadia: acadia, avatar: avatar, yuzAd: yuzAd, renkNo: renkNo, YUZ_RENK: YUZ_RENK, HAYVAN_AD: HAYVAN_AD, simge: simge, bulut: bulut, ada: ada, balon: balon, leke: leke, boyamaResmi: boyamaResmi, sayiKart: sayiKart, noktalar: noktalar, sayiBalon: sayiBalon, giysi: giysi, avatarGiy: avatarGiy, GIYSI: Object.keys(GIYSI), HAYVAN: Object.keys(HAYVAN), SIMGE: Object.keys(SIMGE), MUREKKEP: M };
})(window);
