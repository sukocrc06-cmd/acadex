/* ===================== LexLab · ACADEX ADLİYESİ 2 (08.12.2026) =====================
   Giriş holü (mermer hol, asansörler, tabela, danışma), sinematik asansör yolculuğu ve 8 kat sahnesi.
   Kaynak: /tmp/hk/adliye/js/01..03 → `cat js/0*.js > lexlab-adliye.js`. Çekirdekteki G.sahneLobi, G.asansor ve
   G.sahneKat'ı aynı imzayla değiştirir; sınıf adları (lx-rehber, lx-gorevli, lx-mubasir-k, lx-kapi-k…) korunur. */
(function () {
'use strict';
var G = window.LX; if (!G || !window.LXKISI) return;
var L = G.L, X = G.X, $ = G.$, $$ = G.$$, D = document;
var KISI = function (o) { return window.LXKISI.kisi(o); };
var KAT = function () { return (L.KAT || []).slice().sort(function (a, b) { return a.no - b.no; }); };
var N = 0, uid = function (p) { return p + (++N); };

/* yürüyen: dış grup sahne boyunca kayar (--d süre, --g gecikme), iç grup adım atar */
var yuru = function (o, sure, gecikme, ters, y, cls) {
  o.x = 0; o.y = y; o.flip = !!ters;
  var a = Math.max(.7, Math.min(1.5, 150 * (o.olcek || 1) * sure / 1500));
  return '<g class="lx-yuru hl-yuru yuruk' + (ters ? ' ters' : '') + (cls ? ' ' + cls : '') + '" style="--d:' + sure + 's;--g:' + gecikme + 's;--a:' + a.toFixed(2) + 's"><g class="lx-adim">' + KISI(o) + '</g></g>';
};

/* ---------------- ortak parçalar ---------------- */
var saksi = function (x, y, s, cls) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><ellipse cx="0" cy="2" rx="40" ry="8" fill="#3A2A1E" opacity=".18"/>' +
    '<g class="hl-yaprak ' + (cls || '') + '"><path d="M0 -60 C-40 -100 -60 -150 -40 -190 C-20 -150 -8 -110 0 -60Z" fill="#3E7A4E"/><path d="M0 -60 C30 -110 60 -140 52 -186 C30 -150 12 -110 0 -60Z" fill="#4E8E5C"/><path d="M0 -60 C-12 -120 -4 -170 12 -210 C16 -160 10 -110 0 -60Z" fill="#5FA06C"/><path d="M0 -62 C-60 -80 -80 -120 -78 -140 C-50 -120 -24 -96 0 -62Z" fill="#2F6A40"/><path d="M0 -62 C50 -76 76 -110 80 -132 C52 -116 26 -94 0 -62Z" fill="#3E7A4E"/></g>' +
    '<path d="M-30 -64 h60 l-8 64 h-44 z" fill="#F4EEE4" stroke="#CDBFA4" stroke-width="2"/><path d="M-32 -68 h64 v8 h-64z" fill="#E6DAC4"/><path d="M-26 -40 h52" stroke="#C99A2E" stroke-width="2" opacity=".6"/></g>';
};
var sutun = function (x, y0, y1, w) {
  w = w || 56; var h = y1 - y0;
  return '<g><rect x="' + (x - w / 2) + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="url(#hlSut)"/>' + [-.3, 0, .3].map(function (k) { return '<path d="M' + (x + k * w) + ' ' + (y0 + 16) + ' V' + (y1 - 14) + '" stroke="#D9C7A8" stroke-width="2" opacity=".7"/>'; }).join('') +
    '<rect x="' + (x - w / 2 - 10) + '" y="' + (y0 - 18) + '" width="' + (w + 20) + '" height="20" rx="3" fill="#EFE3CC" stroke="#CDB894" stroke-width="1.5"/><rect x="' + (x - w / 2 - 6) + '" y="' + (y0 - 26) + '" width="' + (w + 12) + '" height="10" fill="#E2D2B4"/>' +
    '<rect x="' + (x - w / 2 - 10) + '" y="' + (y1 - 4) + '" width="' + (w + 20) + '" height="18" rx="3" fill="#EFE3CC" stroke="#CDB894" stroke-width="1.5"/><path d="M' + (x - w / 2 - 10) + ' ' + (y0 + 2) + ' h' + (w + 20) + '" stroke="#C99A2E" stroke-width="2" opacity=".55"/></g>';
};
var pankart = function (x, y, w, h, satir, cls) {
  var s = '<g transform="translate(' + x + ' ' + y + ')"><g class="hl-pankart ' + (cls || '') + '"><path d="M-6 0 h' + (w + 12) + '" stroke="#8A6A2E" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M0 0 h' + w + ' v' + h + ' l-' + (w / 2) + ' 26 l-' + (w / 2) + ' -26 z" fill="url(#hlPan)" stroke="#5A0F1C" stroke-width="1.5"/>' +
    '<path d="M6 6 h' + (w - 12) + ' v' + (h - 6) + ' l-' + (w / 2 - 6) + ' 21 l-' + (w / 2 - 6) + ' -21 z" fill="none" stroke="#E2B53C" stroke-width="1.5" opacity=".7"/>';
  for (var i = 0; i < 10; i++) { var fx = 6 + i * (w - 12) / 9, fy = h + 26 - Math.abs(fx - w / 2) / (w / 2) * 26; s += '<path d="M' + fx.toFixed(1) + ' ' + (fy - 6).toFixed(1) + ' v12" stroke="#E2B53C" stroke-width="2.4" stroke-linecap="round"/>'; }
  s += '<g transform="translate(' + (w / 2) + ' 40)" stroke="#E2B53C" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M0 -16 V14 M-10 14 H10 M-20 -10 H20"/><path d="M-20 -10 L-26 2 Q-20 7 -14 2 Z M20 -10 L14 2 Q20 7 26 2 Z" fill="#E2B53C" fill-opacity=".25"/></g>';
  satir.forEach(function (t, i) { s += '<text x="' + (w / 2) + '" y="' + (84 + i * 22) + '" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="700" font-size="17" fill="#F7E7C4">' + X(t) + '</text>'; });
  return s + '<path d="M' + (w / 2 - 22) + ' ' + (98 + satir.length * 26 - 10) + ' q22 8 44 0" stroke="#E2B53C" stroke-width="2" fill="none"/></g></g>';
};
var asansor = function (x, y, no, etiket, id, cls, ici) {
  /* x: kapı sol kenarı, y: zemin; kapı 136 × 214 */
  var w = 136, h = 214, t = y - h;
  var s = '<g class="hl-asansor ' + (cls || '') + '" data-hl-asansor="' + id + '" role="button" tabindex="0" aria-label="Asansör: ' + X(etiket) + '">';
  s += '<rect x="' + (x - 16) + '" y="' + (t - 16) + '" width="' + (w + 32) + '" height="' + (h + 16) + '" rx="6" fill="url(#hlCer)" stroke="#9A8A6A" stroke-width="1.5"/>';
  s += '<rect x="' + x + '" y="' + t + '" width="' + w + '" height="' + h + '" fill="url(#hlKabin)"/><rect x="' + (x + 30) + '" y="' + (t + 16) + '" width="76" height="8" rx="4" fill="#FFF3C8" opacity=".9"/>';
  var cid = uid('hlA');
  s += '<clipPath id="' + cid + '"><rect x="' + x + '" y="' + t + '" width="' + w + '" height="' + h + '"/></clipPath>';
  s += '<g class="hl-ic">' + (ici || '') + '</g>';
  s += '<g class="hl-kapi" clip-path="url(#' + cid + ')"><rect class="hl-kL" x="' + x + '" y="' + t + '" width="' + (w / 2) + '" height="' + h + '" fill="url(#hlCelik)" stroke="#8C949E" stroke-width="1"/><rect class="hl-kR" x="' + (x + w / 2) + '" y="' + t + '" width="' + (w / 2) + '" height="' + h + '" fill="url(#hlCelik)" stroke="#8C949E" stroke-width="1"/>' +
    '<path class="hl-kL" d="M' + (x + 12) + ' ' + (t + 10) + ' v' + (h - 20) + '" stroke="#fff" stroke-width="3" opacity=".35"/><path class="hl-kR" d="M' + (x + w / 2 + 12) + ' ' + (t + 10) + ' v' + (h - 20) + '" stroke="#fff" stroke-width="3" opacity=".35"/></g>';
  /* üst gösterge */
  s += '<g transform="translate(' + (x + w / 2) + ' ' + (t - 46) + ')"><rect x="-72" y="-22" width="144" height="40" rx="7" fill="#1E1A1C" stroke="#C99A2E" stroke-width="1.5"/><path d="M-60 -2 l8 -10 l8 10 h-5 v8 h-6 v-8z" fill="#E2B53C" class="hl-ok"/>' +
    '<text x="6" y="-4" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="700" font-size="13" fill="#F4E4C1">' + X(etiket) + '</text><text class="hl-no" x="6" y="12" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#E2B53C">' + no + '</text>' + (ici ? [1, 2, 3, 4].map(function (n) { return '<text class="hl-sn hl-sn' + n + '" x="6" y="12" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="12" fill="#FFD27A">▲ ' + n + '. KAT</text>'; }).join('') : '') + '</g>';
  /* çağırma düğmesi */
  s += '<g transform="translate(' + (x + w + 26) + ' ' + (t + 104) + ')"><rect x="-9" y="-24" width="18" height="48" rx="5" fill="#2A2426" stroke="#9A8A6A"/><circle cy="-10" r="5" fill="#9AE6B4" class="hl-cagir"/><circle cy="10" r="5" fill="#5E5658"/></g>';
  return s + '</g>';
};

/* ---------------- GİRİŞ HOLÜ ---------------- */
G.sahneLobi = function () {
  var W = 1200, H = 620, Z = 452, v = G.vakit ? G.vakit() : 'gunduz';
  var gok = { sabah: ['#FCE3C4', '#FFF4E0'], gunduz: ['#BFE0F5', '#EAF6FC'], aksam: ['#F6B98A', '#FCE0C2'], gece: ['#27375E', '#4A5A84'] }[v] || ['#BFE0F5', '#EAF6FC'];
  var s = '<svg class="lx-sahne lxk hl" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Acadex Adliyesi giriş holü: mermer sütunlar, altın tabela, asansörler, danışma masası, yürüyen hukuk öğrencileri ve avukatlar">';
  s += '<defs>' +
    '<linearGradient id="hlDuv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E0C2"/><stop offset=".55" stop-color="#EBD2AE"/><stop offset="1" stop-color="#DDBE92"/></linearGradient>' +
    '<linearGradient id="hlZem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2CDAA"/><stop offset=".35" stop-color="#F1E2C8"/><stop offset="1" stop-color="#D2B88E"/></linearGradient>' +
    '<linearGradient id="hlSut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E6D5B6"/><stop offset=".35" stop-color="#FFF8EC"/><stop offset=".7" stop-color="#F3E6CF"/><stop offset="1" stop-color="#D6C29F"/></linearGradient>' +
    '<linearGradient id="hlPan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6E1424"/><stop offset=".5" stop-color="#8E2433"/><stop offset="1" stop-color="#651220"/></linearGradient>' +
    '<linearGradient id="hlCelik" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9B1BA"/><stop offset=".45" stop-color="#E4E8EC"/><stop offset=".55" stop-color="#F3F5F7"/><stop offset="1" stop-color="#9AA2AB"/></linearGradient>' +
    '<linearGradient id="hlCer" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9B48C"/><stop offset=".5" stop-color="#EAD9B4"/><stop offset="1" stop-color="#BFA77C"/></linearGradient>' +
    '<linearGradient id="hlKabin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7B0"/><stop offset="1" stop-color="#C9955A"/></linearGradient>' +
    '<linearGradient id="hlTab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2418"/><stop offset="1" stop-color="#1C110C"/></linearGradient>' +
    '<linearGradient id="hlAltin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7A6"/><stop offset=".5" stop-color="#E2B53C"/><stop offset="1" stop-color="#A97A1E"/></linearGradient>' +
    '<linearGradient id="hlGok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + gok[0] + '"/><stop offset="1" stop-color="' + gok[1] + '"/></linearGradient>' +
    '<linearGradient id="hlKor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E2"/><stop offset="1" stop-color="#EAD6B4"/></linearGradient>' +
    '<linearGradient id="hlHuz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1CC" stop-opacity=".45"/><stop offset="1" stop-color="#FFF4D6" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="hlGun" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2C8" stop-opacity=".55"/><stop offset="1" stop-color="#FFF2C8" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="hlMasa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3A26"/><stop offset="1" stop-color="#3A2418"/></linearGradient>' +
    '<linearGradient id="hlYans" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<mask id="hlYM"><rect x="0" y="' + Z + '" width="' + W + '" height="' + (H - Z) + '" fill="url(#hlYans)"/></mask>' +
    '<filter id="hlParla" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>' +
    '<radialGradient id="hlVin" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2A1608" stop-opacity=".42"/></radialGradient>' +
    '</defs>';
  /* duvar, damarlar, tavan */
  s += '<rect width="' + W + '" height="' + Z + '" fill="url(#hlDuv)"/>';
  s += '<g fill="none" stroke="#D8C2A0" stroke-width="1.2" opacity=".5"><path d="M0 120 C120 96 180 160 300 130 S480 70 560 110"/><path d="M640 90 C760 130 840 60 980 100 S1120 150 1200 120"/><path d="M0 300 C90 280 160 330 260 300"/><path d="M900 320 C980 290 1080 340 1200 300"/></g>';
  s += '<rect width="' + W + '" height="28" fill="#E3CFAE"/><path d="M0 28 H' + W + '" stroke="#C99A2E" stroke-width="2.5"/>';
  [180, 420, 600, 780, 1020].forEach(function (x, i) { s += '<g><ellipse cx="' + x + '" cy="30" rx="26" ry="6" fill="#FFF8DE"/><path class="hl-huzme" style="--i:' + i + '" d="M' + (x - 24) + ' 32 L' + (x + 24) + ' 32 L' + (x + 90) + ' ' + Z + ' L' + (x - 90) + ' ' + Z + ' Z" fill="url(#hlHuz)"/></g>'; });
  /* sağ: yüksek pencere ve gün ışığı */
  s += '<g><rect x="930" y="64" width="250" height="372" rx="6" fill="url(#hlGok)" stroke="#CDB894" stroke-width="6"/>' +
    (v === 'gece' ? '<circle cx="1120" cy="120" r="14" fill="#FFF4C8"/>' : '<g class="hl-bulut" fill="#fff" opacity=".85"><ellipse cx="990" cy="130" rx="34" ry="11"/><ellipse cx="1012" cy="122" rx="20" ry="11"/></g>') +
    '<path d="M930 330 C980 300 1010 320 1050 290 C1090 270 1130 300 1180 280 V436 H930Z" fill="#7FB08A" opacity=".75"/><path d="M970 436 V340 M1110 436 V320" stroke="#5E4632" stroke-width="5"/><circle cx="970" cy="330" r="26" fill="#5E9A6C"/><circle cx="1110" cy="310" r="32" fill="#4E8E5C"/>' +
    '<path d="M1055 64 V436 M930 250 H1180" stroke="#CDB894" stroke-width="7"/></g>';
  s += '<path class="hl-gun" d="M930 70 L1180 70 L940 ' + (H - 20) + ' L640 ' + (H - 20) + ' Z" fill="url(#hlGun)"/>';
  /* orta: kemerli koridor (derinlik) */
  s += '<g><path d="M470 ' + Z + ' V250 A130 130 0 0 1 730 250 V' + Z + ' Z" fill="url(#hlKor)" stroke="#CDB894" stroke-width="10"/>' +
    '<path d="M520 ' + Z + ' V280 A80 80 0 0 1 680 280 V' + Z + ' Z" fill="#FFF9EC" stroke="#E2D0AE" stroke-width="5"/>' +
    '<path d="M556 ' + Z + ' V300 A44 44 0 0 1 644 300 V' + Z + ' Z" fill="#FFFDF6" stroke="#EADBBE" stroke-width="3"/>' +
    '<path d="M470 ' + Z + ' L556 410 H644 L730 ' + Z + ' Z" fill="#EADBC2" opacity=".8"/>' +
    '<g class="hl-uzak">' + yuru({ olcek: .13, cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', cubbe: 'ogrenci' }, 16, -3, false, 420, 'hl-kor') + yuru({ olcek: .12, cins: 'K', ten: '#E7BD98', sac: '#4A3426', kiyafet: '#7A3E3E', sacTip: 'topuz' }, 19, -9, true, 418, 'hl-kor') + '</g></g>';
  /* sütunlar */
  s += sutun(420, 120, Z) + sutun(780, 120, Z) + sutun(30, 120, Z, 44) + sutun(896, 120, Z, 44);
  /* tabela + terazi + ışık */
  s += '<rect class="hl-tabparla" x="410" y="70" width="380" height="110" rx="40" fill="#FFD27A" filter="url(#hlParla)"/>';
  s += '<g><path d="M410 180 V110 Q410 74 450 70 Q600 50 750 70 Q790 74 790 110 V180 Z" fill="url(#hlTab)" stroke="url(#hlAltin)" stroke-width="5"/>' +
    '<path d="M422 170 V112 Q422 84 454 82 Q600 64 746 82 Q778 84 778 112 V170 Z" fill="none" stroke="#C99A2E" stroke-width="1.5" opacity=".7"/>' +
    '<g fill="#C99A2E" opacity=".85">' + [0, 1, 2, 3, 4].map(function (i) { return '<ellipse cx="' + (548 - i * 8) + '" cy="' + (88 + i * 5) + '" rx="5" ry="2.4" transform="rotate(' + (-40 + i * 12) + ' ' + (548 - i * 8) + ' ' + (88 + i * 5) + ')"/><ellipse cx="' + (652 + i * 8) + '" cy="' + (88 + i * 5) + '" rx="5" ry="2.4" transform="rotate(' + (40 - i * 12) + ' ' + (652 + i * 8) + ' ' + (88 + i * 5) + ')"/>'; }).join('') + '</g>' +
    '<g transform="translate(600 98)"><g class="hl-terazi" stroke="url(#hlAltin)" stroke-width="3.2" fill="none" stroke-linecap="round"><path d="M0 -20 V18 M-14 18 H14 M-30 -12 H30"/><g class="hl-kefe1"><path d="M-30 -12 L-38 4 Q-30 10 -22 4 Z" fill="#E2B53C" fill-opacity=".4"/></g><g class="hl-kefe2"><path d="M30 -12 L22 4 Q30 10 38 4 Z" fill="#E2B53C" fill-opacity=".4"/></g></g></g>' +
    '<text x="600" y="150" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="30" letter-spacing="1.5" fill="url(#hlAltin)" class="hl-yazi">ACADEX ADLİYESİ</text>' +
    '<text x="600" y="170" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="600" font-size="11" letter-spacing="3" fill="#E2C27A">— ADALET · BİLGİ · BAŞARI —</text></g>';
  /* pankartlar */
  s += pankart(358, 196, 124, 136, ['Hayallerine', 'Adım At!'], 'p1') + pankart(718, 196, 124, 136, ['Geleceğin', 'Hukukçuları'], 'p2');
  /* sol: asansörler */
  var K8 = KAT();
  var icki = '<g class="hl-icki">' + KISI({ x: 124, y: Z - 4, olcek: .4, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E7BD98', sac: '#5A3A22', sacTip: 'kivircik', cubbe: 'ogrenci', esya: 'canta', ifade: 'rahat' }) + '</g>';
  s += asansor(56, Z, '1 – 4', 'Katlar 1–4', 'alt', 'a1 hl-dongu', icki) + asansor(214, Z, '5 – 8', 'Katlar 5–8', 'ust', 'a2');
  /* zemin ve yansıma */
  s += '<rect y="' + Z + '" width="' + W + '" height="' + (H - Z) + '" fill="url(#hlZem)"/>';
  var tl = ''; for (var r = 0; r < 4; r++) { var y0 = Z + [0, 26, 62, 112][r], y1 = Z + [26, 62, 112, 168][r]; for (var c = -8; c < 10; c++) { if ((r + c) % 2) continue; var xa0 = 600 + c * 70 + (c * 160) * (y0 - Z) / (H - Z), xb0 = 600 + (c + 1) * 70 + ((c + 1) * 160) * (y0 - Z) / (H - Z), xa1 = 600 + c * 70 + (c * 160) * (y1 - Z) / (H - Z), xb1 = 600 + (c + 1) * 70 + ((c + 1) * 160) * (y1 - Z) / (H - Z); tl += '<path d="M' + xa0.toFixed(0) + ' ' + y0 + ' L' + xb0.toFixed(0) + ' ' + y0 + ' L' + xb1.toFixed(0) + ' ' + y1 + ' L' + xa1.toFixed(0) + ' ' + y1 + 'Z"/>'; } }
  s += '<g fill="#C9AE84" opacity=".28">' + tl + '</g>';
  s += '<g stroke="#CDB894" stroke-width="1.2" opacity=".55">' + [-6, -4, -2, 0, 2, 4, 6, 8, 10].map(function (i) { return '<path d="M' + (600 + i * 70) + ' ' + Z + ' L' + (600 + i * 230) + ' ' + H + '"/>'; }).join('') + [0, 1, 2].map(function (i) { var y = Z + 30 + i * i * 22 + i * 26; return '<path d="M0 ' + y + ' H' + W + '"/>'; }).join('') + '</g>';
  s += '<g mask="url(#hlYM)" opacity=".5" transform="translate(0 ' + (2 * Z) + ') scale(1 -1)"><rect x="470" y="250" width="260" height="202" fill="#FFF6E2"/>' + [420, 780].map(function (x) { return '<rect x="' + (x - 28) + '" y="250" width="56" height="202" fill="#FFF8EC"/>'; }).join('') + '<rect x="56" y="238" width="136" height="214" fill="#C9CED4"/><rect x="214" y="238" width="136" height="214" fill="#C9CED4"/><rect x="930" y="250" width="250" height="186" fill="' + gok[1] + '"/></g>';
  s += '<path d="M0 ' + Z + ' H' + W + '" stroke="#C9B48C" stroke-width="3"/>';
  /* bitkiler ve bank */
  s += saksi(1150, 470, .9, 'y1') + saksi(452, 462, .55, 'y2') + saksi(870, 462, .6, 'y3');
  s += '<g transform="translate(990 470)"><rect x="0" y="-34" width="140" height="10" rx="4" fill="#7A5034"/><rect x="0" y="-60" width="140" height="10" rx="4" fill="#8A6040"/><rect x="10" y="-24" width="8" height="24" fill="#4A3426"/><rect x="122" y="-24" width="8" height="24" fill="#4A3426"/></g>';
  /* güvenlik görevlisi asansörlerin önünde */
  s += '<g class="lx-gorevli hl-gorevli">' + KISI({ x: 300, y: 494, olcek: .5, sevimli: true, cins: 'E', ten: '#C68E64', sac: '#1A1A1A', kiyafet: '#26364F', alt: '#1D2638', bere: '#26364F', ifade: 'ciddi' }) + '</g>';
  /* danışma: görevli + masa + balon */
  s += '<g class="lx-rehber hl-rehber" data-hl-danisma role="button" tabindex="0" aria-label="Danışma: rehberi aç">' + KISI({ x: 600, y: 470, olcek: .5, sevimli: true, cins: 'K', ten: '#EFC7A4', sac: '#3A2418', sacTip: 'topuz', cubbe: 'avukat', ifade: 'rahat', kollar: true }) + '</g>';
  s += '<g data-hl-danisma><path d="M486 404 Q600 386 714 404 L726 478 Q600 494 474 478 Z" fill="url(#hlMasa)"/><path d="M482 398 Q600 380 718 398 L716 408 Q600 392 484 408 Z" fill="#E2B53C"/>' +
    '<path d="M500 420 Q600 406 700 420 L704 466 Q600 478 496 466 Z" fill="#6E1424" stroke="#C99A2E" stroke-width="1.5"/>' +
    '<circle cx="562" cy="443" r="11" fill="none" stroke="#E2B53C" stroke-width="2"/><path d="M562 438 v1 M562 442 v7" stroke="#E2B53C" stroke-width="2.6" stroke-linecap="round"/><text x="580" y="450" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="20" letter-spacing="1" fill="#F7E7C4">DANIŞMA</text>' +
    '<g><rect x="520" y="366" width="44" height="30" rx="3" fill="#2A2E3A"/><rect x="524" y="370" width="36" height="22" rx="2" fill="#6FA8D6" class="hl-ekran"/><rect x="538" y="396" width="8" height="6" fill="#2A2E3A"/></g><g><rect x="644" y="366" width="44" height="30" rx="3" fill="#2A2E3A"/><rect x="648" y="370" width="36" height="22" rx="2" fill="#7FB8E0" class="hl-ekran e2"/><rect x="662" y="396" width="8" height="6" fill="#2A2E3A"/></g></g>';
  s += '<g class="hl-balon" transform="translate(640 300)"><path d="M0 -26 h132 a12 12 0 0 1 12 12 v24 a12 12 0 0 1 -12 12 h-104 l-14 14 l2 -14 h-16 a12 12 0 0 1 -12 -12 v-24 a12 12 0 0 1 12 -12z" fill="#fff" stroke="#E6D6BC" stroke-width="1.5"/>' +
    '<g transform="translate(10 -2)" stroke="#C99A2E" stroke-width="2" fill="none" stroke-linecap="round"><path d="M0 -10 V8 M-7 8 H7 M-12 -6 H12 M-12 -6 L-15 1 Q-12 4 -9 1 Z M12 -6 L9 1 Q12 4 15 1 Z"/></g><text x="30" y="5" font-family="Bricolage Grotesque, sans-serif" font-weight="700" font-size="16" fill="#2A1418">Hoş geldiniz!</text></g>';
  /* asansöre binen öğrenci (döngü) */
  s += '<g class="hl-binici yuruyor" style="--a:.9s"><g class="lx-adim">' + KISI({ x: 0, y: 0, olcek: .46, sevimli: true, flip: true, cins: 'E', gorunum: 'genc', ten: '#E7BD98', sac: '#5A3A22', sacTip: 'kivircik', cubbe: 'ogrenci', esya: 'canta' }) + '</g></g>';
  /* kat paneli */
  s += '<g class="hl-katp"><rect x="948" y="92" width="240" height="' + (70 + K8.length * 34) + '" rx="16" fill="rgba(255,253,248,.93)" stroke="#E6D6BC" stroke-width="1.5"/>' +
    '<g transform="translate(980 126)" fill="none" stroke="#5A4A3A" stroke-width="2"><path d="M0 0 h24 M2 -4 h20 l-10 -7 z M4 0 v14 M12 0 v14 M20 0 v14 M-1 16 h26"/></g><text x="1016" y="140" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="17" letter-spacing="1" fill="#2A1418">KAT SEÇİN</text>';
  K8.slice().reverse().forEach(function (k, i) {
    var y = 160 + i * 34, ad = k.ad.length > 24 ? k.ad.slice(0, 23) + '…' : k.ad;
    s += '<g class="hl-kat" data-hl-kat="' + k.id + '" role="button" tabindex="0" aria-label="' + k.no + '. kat: ' + X(k.ad) + '" style="--kc:' + k.renk + ';--i:' + i + '"><rect class="hl-kat-z" x="956" y="' + (y - 13) + '" width="224" height="30" rx="8"/><rect x="976" y="' + (y - 9) + '" width="22" height="22" rx="6" fill="' + k.renk + '"/><text x="987" y="' + (y + 7) + '" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="13" fill="#fff">' + k.no + '</text><text x="1008" y="' + (y + 7) + '" font-family="Instrument Sans, sans-serif" font-weight="600" font-size="13" fill="#2A1418">' + X(ad) + '</text></g>';
  });
  s += '</g>';
  /* yürüyenler */
  s += yuru({ olcek: .38, sevimli: true, cins: 'K', gorunum: 'genc', ten: '#F0CBA8', sac: '#6A3E22', sacTip: 'uzun', cubbe: 'ogrenci', esya: 'kitap' }, 30, -6, true, 492, 'hl-arka');
  s += yuru({ olcek: .38, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#D9A57C', sac: '#2A2A2A', cubbe: 'ogrenci', esya: 'kitap' }, 30, -21, false, 494, 'hl-arka');
  s += yuru({ olcek: .5, sevimli: true, cins: 'E', ten: '#E0B08A', sac: '#4A3426', kiyafet: '#2C3E5C', esya: 'evrak' }, 24, -14, true, 548);
  s += yuru({ olcek: .48, sevimli: true, cins: 'K', ten: '#C68E64', sac: '#1A1A1A', kiyafet: '#B06A3A', sacTip: 'kivircik' }, 33, -27, false, 540);
  s += yuru({ olcek: .62, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#EBC29E', sac: '#4A2C1A', sacTip: 'kivircik', cubbe: 'ogrenci', esya: 'canta', ifade: 'rahat' }, 22, -3, false, 606, 'hl-ana');
  /* toz ve vinyet */
  s += '<g class="hl-toz" fill="#FFF3C8">' + [[980, 200], [1040, 330], [880, 260], [1100, 400], [760, 360], [1000, 120], [820, 420], [1140, 240]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (1.4 + i % 3) + '" style="--i:' + i + '"/>'; }).join('') + '</g>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#hlVin)" pointer-events="none"/>';
  return s + '</svg>';
};

/* hol etkileşimleri: kat paneli, asansör, danışma */
var holBagla = function () {
  var svg = $('.lx-ekran.lobi svg.hl'); if (!svg || svg.__hl) return; svg.__hl = 1;
  var git = function (e, f) { e.addEventListener('click', f); e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(); } }); };
  $$('[data-hl-kat]', svg).forEach(function (g) { git(g, function () { G.asansor(g.getAttribute('data-hl-kat')); }); });
  $$('[data-hl-asansor]', svg).forEach(function (g) { git(g, function () { if (G.panelAsansor) G.panelAsansor(); else G.asansor(g.getAttribute('data-hl-asansor') === 'ust' ? 'istinaf' : 'ceza'); }); });
  var dn = function () { var b = $('.lx-panel [data-rehber], [data-rehber]'); if (G.rehber) G.rehber(); else if (b) b.click(); else if (G.toast) G.toast('Danışma: kat seçmek için sağdaki paneli ya da asansörü kullan.'); };
  $$('[data-hl-danisma]', svg).forEach(function (g) { git(g, dn); });
};
var cizEski = G.ciz;
if (cizEski && !cizEski.__hl) { G.ciz = function () { var r = cizEski.apply(this, arguments); try { holBagla(); } catch (e) { } return r; }; G.ciz.__hl = 1; }
G.holBagla = holBagla;

/* ===================== 8 KAT SAHNESİ =====================
   Ortak koridor (kat rengi, tavan ışıkları, mermer zemin, duruşma listesi, mübaşir, bekleyenler) +
   kata özgü açık salon: ceza duruşması, aile mahkemesi, icra dairesi, uzlaşma masası, istinaf arşivi,
   iş davası, idari yargı heyeti, Anayasa Mahkemesi genel kurulu. viewBox 1000 × 420 (eskisiyle aynı). */
var tonla = window.LXKISI2 ? window.LXKISI2.ton : function (h) { return h; };
var P = function (o, ek) { var r = {}; for (var k in o) r[k] = o[k]; for (var j in ek) r[j] = ek[j]; r.sevimli = true; return r; };
var HAKIM = { ceza: { cins: 'K', ten: '#EBC29E', sac: '#3A2418', sacTip: 'topuz', cubbe: 'ceza', gozluk: true, ifade: 'ciddi' }, hukuk: { cins: 'E', ten: '#D9A57C', sac: '#5A5A5A', cubbe: 'hukuk', ifade: 'ciddi', gorunum: 'yasli' }, idare: { cins: 'E', ten: '#E3B48D', sac: '#2A2A2A', cubbe: 'idare', ifade: 'ciddi', gozluk: true } };
var tokmakKisi = function (o) { return '<g class="hk-tokmak">' + KISI(P(o, { kollar: true, kol: 'tokmak' })) + '</g>'; };

/* salon iç mekânları: (x0,y0,w,h) kutusuna çizilir; arka duvar + zemin + eşyalar + kişiler */
var IC = {
  salon: function (k, o) {
    var s = '<rect x="0" y="0" width="520" height="270" fill="url(#hkAhsap)"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<rect x="' + (14 + i * 72) + '" y="16" width="60" height="150" rx="3" fill="none" stroke="#3E2416" stroke-width="2" opacity=".35"/>'; }).join('');
    s += '<rect x="146" y="22" width="228" height="40" rx="5" fill="#2A1A14" stroke="#C99A2E" stroke-width="1.5"/><text x="260" y="48" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="15" letter-spacing=".5" fill="#E2C27A">TÜRK MİLLETİ ADINA</text>';
    s += '<g transform="translate(260 86)" stroke="#C99A2E" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M0 -14 V12 M-10 12 H10 M-20 -8 H20 M-20 -8 L-26 3 Q-20 7 -14 3 Z M20 -8 L14 3 Q20 7 26 3 Z"/></g>';
    s += '<rect x="0" y="200" width="520" height="70" fill="#8A6040"/><path d="M0 200 H520" stroke="#5A3A26" stroke-width="2"/>';
    (o.heyet || []).forEach(function (h) { s += h; });
    s += '<path d="M90 130 H430 V200 H90 Z" fill="url(#hkKursu)" stroke="#3E2416" stroke-width="1.5"/><path d="M84 124 H436 V134 H84 Z" fill="#6E4A30"/><path d="M210 150 h100" stroke="#E2B53C" stroke-width="2" opacity=".6"/>';
    (o.on || []).forEach(function (h) { s += h; });
    return s;
  },
  masa: function (k, o) {
    var s = '<rect x="0" y="0" width="520" height="270" fill="' + tonla(k.acik, -.06) + '"/><rect x="0" y="200" width="520" height="70" fill="' + tonla(k.acik, -.16) + '"/>';
    s += '<rect x="40" y="30" width="120" height="90" rx="6" fill="#BFE0F5" stroke="#fff" stroke-width="5"/><path d="M100 30 V120 M40 75 H160" stroke="#fff" stroke-width="4"/><rect x="330" y="40" width="130" height="70" rx="4" fill="#fff" stroke="' + k.renk + '" stroke-width="2"/><text x="395" y="70" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="14" fill="' + k.renk + '">UZLAŞMA</text><text x="395" y="92" text-anchor="middle" font-family="Instrument Sans" font-size="11" fill="#5A4A3A">kazan · kazan</text>';
    (o.arka || []).forEach(function (h) { s += h; });
    s += '<ellipse cx="260" cy="214" rx="170" ry="34" fill="#7A5034"/><ellipse cx="260" cy="208" rx="170" ry="32" fill="#A87450"/><ellipse cx="260" cy="206" rx="150" ry="24" fill="#B9845E" opacity=".6"/>';
    s += '<g transform="translate(200 196)"><rect x="-8" y="-12" width="16" height="12" rx="2" fill="#fff"/><g class="hk-buhar" stroke="#fff" stroke-width="2" fill="none" opacity=".8"><path d="M-3 -16 q-3 -6 0 -12"/><path d="M3 -16 q3 -6 0 -12"/></g></g><g transform="translate(330 198)"><rect x="-8" y="-12" width="16" height="12" rx="2" fill="#fff"/></g><rect x="236" y="190" width="48" height="10" rx="2" fill="#F7F2E6" transform="rotate(-6 260 195)"/>';
    return s;
  },
  gise: function (k, o) {
    var s = '<rect x="0" y="0" width="520" height="270" fill="' + tonla(k.acik, -.05) + '"/><rect x="0" y="200" width="520" height="70" fill="' + tonla(k.acik, -.18) + '"/>';
    s += '<g>' + [0, 1, 2].map(function (r) { return '<rect x="300" y="' + (24 + r * 46) + '" width="200" height="6" fill="#8A6040"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var c = ['#C99A2E', '#7A1F2B', '#3E5C88', '#2F5A46'][(i + r) % 4]; return '<rect x="' + (304 + i * 24) + '" y="' + (24 + r * 46 - 34) + '" width="18" height="34" rx="2" fill="' + c + '" opacity=".9"/>'; }).join(''); }).join('') + '</g>';
    s += '<rect x="30" y="30" width="200" height="34" rx="5" fill="' + k.renk + '"/><text x="130" y="53" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="15" fill="#fff">İCRA DAİRESİ · GİŞE 3</text>';
    (o.arka || []).forEach(function (h) { s += h; });
    s += '<rect x="20" y="150" width="480" height="60" fill="#E8DCC6" stroke="#B8A68A" stroke-width="2"/><rect x="14" y="142" width="492" height="12" rx="3" fill="#8A6040"/>';
    s += '<g transform="translate(150 140)"><rect x="-26" y="-14" width="52" height="14" fill="#E9C46A" stroke="#A8862A"/><rect x="-24" y="-24" width="48" height="12" fill="#F2D88E" stroke="#A8862A"/><rect x="-22" y="-33" width="44" height="10" fill="#E9C46A" stroke="#A8862A"/></g>';
    s += '<g class="hk-damga" transform="translate(215 128)"><rect x="-8" y="-30" width="16" height="22" rx="3" fill="#5A3A26"/><rect x="-16" y="-10" width="32" height="10" rx="2" fill="#2A1A14"/></g><g class="hk-iz" transform="translate(215 146) rotate(-8)"><rect x="-30" y="-10" width="60" height="20" rx="3" fill="none" stroke="#B3262E" stroke-width="2.4"/><text y="5" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="12" fill="#B3262E">HACİZ</text></g>';
    (o.on || []).forEach(function (h) { s += h; });
    return s;
  },
  arsiv: function (k, o) {
    var s = '<rect x="0" y="0" width="520" height="270" fill="' + tonla(k.acik, -.06) + '"/><rect x="0" y="200" width="520" height="70" fill="' + tonla(k.acik, -.2) + '"/>';
    [20, 180].forEach(function (x0) { s += '<rect x="' + x0 + '" y="20" width="150" height="180" fill="#6E4A30"/>' + [0, 1, 2, 3].map(function (r) { return '<rect x="' + (x0 + 4) + '" y="' + (24 + r * 44) + '" width="142" height="40" fill="#4A3020"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { var c = ['#E9C46A', '#D8B45A', '#C9A24A', '#F2D88E'][(i + r) % 4]; return '<rect x="' + (x0 + 8 + i * 23) + '" y="' + (30 + r * 44) + '" width="20" height="32" rx="2" fill="' + c + '"/><rect x="' + (x0 + 12 + i * 23) + '" y="' + (40 + r * 44) + '" width="12" height="4" fill="#fff" opacity=".7"/>'; }).join(''); }).join(''); });
    s += '<rect x="350" y="30" width="150" height="34" rx="5" fill="' + k.renk + '"/><text x="425" y="53" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="14" fill="#fff">5. HUKUK DAİRESİ</text>';
    (o.arka || []).forEach(function (h) { s += h; });
    s += '<path d="M340 152 H510 V200 H340 Z" fill="url(#hkKursu)"/><path d="M336 146 H514 V156 H336 Z" fill="#6E4A30"/>';
    (o.on || []).forEach(function (h) { s += h; });
    return s;
  },
  buyuk: function (k, o) {
    var s = '<rect x="0" y="0" width="520" height="270" fill="#F4E8EC"/><path d="M0 0 H520 V40 Q260 70 0 40 Z" fill="' + tonla(k.renk, .82) + '"/>';
    [40, 140, 380, 480].forEach(function (x) { s += '<rect x="' + (x - 14) + '" y="40" width="28" height="160" fill="url(#hlSut)"/><rect x="' + (x - 20) + '" y="34" width="40" height="10" fill="#E6D2C8"/>'; });
    s += '<g class="hk-avize" transform="translate(260 30)"><path d="M0 0 V20" stroke="#C99A2E" stroke-width="2"/><ellipse cx="0" cy="28" rx="40" ry="10" fill="#E2B53C"/>' + [-30, -15, 0, 15, 30].map(function (x) { return '<circle cx="' + x + '" cy="36" r="4" fill="#FFF3C8"/>'; }).join('') + '<ellipse class="hk-avize-i" cx="0" cy="40" rx="90" ry="30" fill="#FFF3C8" opacity=".35"/></g>';
    s += '<g transform="translate(260 96)"><circle r="24" fill="' + k.renk + '"/><circle r="18" fill="none" stroke="#E2B53C" stroke-width="2"/><g stroke="#E2B53C" stroke-width="2" fill="none"><path d="M0 -10 V8 M-7 8 H7 M-12 -6 H12"/></g></g>';
    s += '<rect x="0" y="200" width="520" height="70" fill="#8E6A70"/><path d="M0 200 H520" stroke="#5A3A40" stroke-width="2"/>';
    (o.heyet || []).forEach(function (h) { s += h; });
    s += '<path d="M60 150 Q260 120 460 150 V200 H60 Z" fill="url(#hkKursu)" stroke="#3E2416" stroke-width="1.5"/><path d="M56 146 Q260 114 464 146 L464 154 Q260 124 56 154 Z" fill="' + k.renk + '"/>';
    (o.on || []).forEach(function (h) { s += h; });
    return s;
  }
};

/* kat başına kurgu: iç mekân türü, kişiler, kapı tabelaları */
var KURGU = {
  ceza: function (k) {
    return { ic: 'salon', kapi: ['Duruşma Salonu 11', 'Savcılık'], o: {
      heyet: [tokmakKisi(P(HAKIM.ceza, { x: 230, y: 180, olcek: .34 })), KISI(P({ cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', cubbe: 'savci', ifade: 'ciddi' }, { x: 380, y: 186, olcek: .3 }))],
      on: [KISI(P({ cins: 'K', ten: '#E7BD98', sac: '#6A3E22', kiyafet: '#5B6472', gozluk: true }, { x: 60, y: 262, olcek: .3 })), KISI(P({ cins: 'E', ten: '#C68E64', sac: '#1A1A1A', kiyafet: '#6B7B5A', ifade: 'endise' }, { x: 300, y: 264, olcek: .32 })), KISI(P({ cins: 'E', ten: '#E0B08A', sac: '#2A2A2A', kiyafet: '#3E5A3E', alt: '#3E5A3E', bere: '#3E5A3E', ifade: 'ciddi' }, { x: 350, y: 264, olcek: .32 })), KISI(P({ cins: 'E', ten: '#EBC29E', sac: '#4A3426', cubbe: 'avukat', kollar: true, kol: 'isaret' }, { x: 160, y: 264, olcek: .32 }))]
    } };
  },
  hukuk: function (k) {
    return { ic: 'salon', kapi: ['Aile Mahkemesi', 'Asliye Hukuk 4'], o: {
      heyet: [tokmakKisi(P(HAKIM.hukuk, { x: 260, y: 180, olcek: .34 }))],
      on: [KISI(P({ cins: 'K', ten: '#F0CBA8', sac: '#8A5A2B', kiyafet: '#7A5BA8', ifade: 'uzgun' }, { x: 120, y: 264, olcek: .31 })), KISI(P({ cins: 'K', gorunum: 'cocuk', yas: 8, ten: '#F0CBA8', sac: '#8A5A2B', kiyafet: '#E9A23B' }, { x: 170, y: 264, olcek: .34 })), KISI(P({ cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', kiyafet: '#3E5C88', ifade: 'ciddi' }, { x: 390, y: 264, olcek: .32 })), KISI(P({ cins: 'K', ten: '#EBC29E', sac: '#3A2418', sacTip: 'topuz', kiyafet: '#2F6F6A', gozluk: true, kol: 'dosya' }, { x: 270, y: 264, olcek: .3 }))]
    } };
  },
  sulh: function (k) {
    return { ic: 'gise', kapi: ['Sulh Hukuk 2', 'İcra Mahkemesi'], o: {
      arka: [KISI(P({ cins: 'E', ten: '#E3B48D', sac: '#5A5A5A', kiyafet: '#5B6472', gozluk: true }, { x: 300, y: 196, olcek: .32 })), KISI(P({ cins: 'K', ten: '#EBC29E', sac: '#2A1A12', sacTip: 'topuz', kiyafet: '#B06A3A' }, { x: 110, y: 196, olcek: .3 }))],
      on: [KISI(P({ cins: 'E', ten: '#C98F67', sac: '#222', kiyafet: '#8A6A3E', sakal: true, ifade: 'endise', esya: 'evrak' }, { x: 420, y: 264, olcek: .33 })), KISI(P({ cins: 'K', ten: '#E7BD98', sac: '#6A3E22', kiyafet: '#3F7A6B', kol: 'dosya' }, { x: 470, y: 264, olcek: .31 }))]
    } };
  },
  arb: function (k) {
    return { ic: 'masa', kapi: ['Arabuluculuk 1', 'Arabuluculuk 2'], o: {
      arka: [KISI(P({ cins: 'K', ten: '#EBC29E', sac: '#3A2418', sacTip: 'uzun', kiyafet: '#2F6BFF', ifade: 'rahat', kollar: true, kol: 'isaret' }, { x: 260, y: 214, olcek: .34 })), '<g class="hk-el1">' + KISI(P({ cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', kiyafet: '#3E5C88', ifade: 'rahat', flip: true }, { x: 140, y: 220, olcek: .34 })) + '</g>', '<g class="hk-el2">' + KISI(P({ cins: 'E', ten: '#C68E64', sac: '#1A1A1A', kiyafet: '#8A6A3E', sakal: true, ifade: 'rahat' }, { x: 380, y: 220, olcek: .34 })) + '</g>']
    } };
  },
  istinaf: function (k) {
    return { ic: 'arsiv', kapi: ['İstinaf Kalemi', 'Duruşma Salonu 51'], o: {
      arka: [KISI(P(HAKIM.hukuk, { x: 380, y: 160, olcek: .26, cubbe: 'hukuk' })), KISI(P(HAKIM.ceza, { x: 425, y: 160, olcek: .26, cubbe: 'hukuk' })), KISI(P({ cins: 'E', ten: '#EBC29E', sac: '#2A2A2A', cubbe: 'hukuk' }, { x: 470, y: 160, olcek: .26 }))],
      on: ['<g class="hk-araba">' + '<g class="yuruyor">' + KISI(P({ cins: 'E', ten: '#E3B48D', sac: '#5A5A5A', kiyafet: '#6A4FA8', gozluk: true }, { x: 0, y: 0, olcek: .3 })) + '</g><g transform="translate(36 -2)"><rect x="0" y="-46" width="54" height="36" rx="3" fill="#8A6040"/><rect x="4" y="-62" width="14" height="18" fill="#E9C46A"/><rect x="20" y="-60" width="14" height="16" fill="#D8B45A"/><rect x="36" y="-64" width="14" height="20" fill="#F2D88E"/><circle cx="10" cy="-6" r="6" fill="#2A2A2A"/><circle cx="44" cy="-6" r="6" fill="#2A2A2A"/></g></g>']
    } };
  },
  is: function (k) {
    return { ic: 'salon', kapi: ['İş Mahkemesi 3', 'Bilirkişi Odası'], o: {
      heyet: [tokmakKisi(P(HAKIM.hukuk, { x: 260, y: 180, olcek: .34, gorunum: 'yetiskin', sac: '#2A2A2A', sakal: true }))],
      on: [KISI(P({ cins: 'E', ten: '#C68E64', sac: '#1A1A1A', kiyafet: '#3E6A9A', alt: '#2E4A6E', bere: '#E2B53C', ifade: 'endise' }, { x: 130, y: 264, olcek: .33 })), KISI(P({ cins: 'E', ten: '#EBC29E', sac: '#5A4636', kiyafet: '#2A2A33', kravat: '#7A1F2B', ifade: 'ciddi' }, { x: 400, y: 264, olcek: .33 })), KISI(P({ cins: 'K', ten: '#E7BD98', sac: '#2A1A12', cubbe: 'avukat', sacTip: 'topuz', kollar: true, kol: 'isaret' }, { x: 200, y: 264, olcek: .31 }))]
    } };
  },
  idare: function (k) {
    return { ic: 'salon', kapi: ['Müzakere Odası', 'Duruşma Salonu'], o: {
      heyet: [KISI(P(HAKIM.idare, { x: 180, y: 182, olcek: .3 })), tokmakKisi(P(HAKIM.idare, { x: 260, y: 180, olcek: .32, gozluk: false, cins: 'K', sacTip: 'topuz', sac: '#3A2418' })), KISI(P(HAKIM.idare, { x: 340, y: 182, olcek: .3, sakal: true }))],
      on: [KISI(P({ cins: 'K', ten: '#EBC29E', sac: '#6A3E22', kiyafet: '#5E6B7A', gozluk: true, kol: 'dosya' }, { x: 90, y: 264, olcek: .3 })), KISI(P({ cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', cubbe: 'avukat', kollar: true, kol: 'isaret' }, { x: 420, y: 264, olcek: .32 }))]
    } };
  },
  anayasa: function (k) {
    var hy = []; [[120, .22], [180, .24], [240, .25], [300, .25], [360, .24], [420, .22]].forEach(function (p, i) { hy.push(KISI(P({ cins: i % 2 ? 'K' : 'E', ten: ['#EBC29E', '#D9A57C', '#E3B48D'][i % 3], sac: i % 3 ? '#3A2418' : '#5A5A5A', sacTip: i % 2 ? 'topuz' : '', cubbe: 'ceza', ifade: 'ciddi', gorunum: i === 2 ? 'yasli' : '' }, { x: p[0], y: 158, olcek: p[1] }))); });
    hy.splice(3, 0, tokmakKisi(P({ cins: 'E', ten: '#E3B48D', sac: '#C9C4BA', gorunum: 'yasli', cubbe: 'ceza', ifade: 'ciddi' }, { x: 270, y: 156, olcek: .27 })));
    return { ic: 'buyuk', kapi: ['Genel Kurul', 'Bireysel Başvuru Bürosu'], o: { heyet: hy, on: [KISI(P({ cins: 'K', ten: '#E7BD98', sac: '#3A2418', cubbe: 'avukat', sacTip: 'uzun' }, { x: 140, y: 264, olcek: .3 })), KISI(P({ cins: 'E', ten: '#C68E64', sac: '#2A2A2A', kiyafet: '#8E2F4F', gozluk: true, kol: 'dosya' }, { x: 390, y: 264, olcek: .3 }))] } };
  }
};

G.sahneKat = function (k, dosyalar) {
  dosyalar = dosyalar || [];
  var kr = (KURGU[k.id] || KURGU.ceza)(k), id = uid('hk');
  var s = '<svg class="lx-sahne lxk hk hk-' + k.id + '" viewBox="0 0 1000 420" role="img" aria-label="' + X(k.no + '. kat, ' + k.ad) + ': koridor, açık salon kapısından görülen ' + X(kr.kapi[0]) + ', mübaşir, bekleyenler ve duruşma listesi">';
  s += '<defs><linearGradient id="hkAhsap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A5A3A"/><stop offset="1" stop-color="#6A4228"/></linearGradient><linearGradient id="hkKursu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4E30"/><stop offset="1" stop-color="#4E3020"/></linearGradient>' +
    '<linearGradient id="hlSut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E6D5B6"/><stop offset=".35" stop-color="#FFF8EC"/><stop offset="1" stop-color="#D6C29F"/></linearGradient>' +
    '<linearGradient id="' + id + 'd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + tonla(k.acik, .3) + '"/><stop offset="1" stop-color="' + tonla(k.acik, -.1) + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2CDAA"/><stop offset=".4" stop-color="#F1E2C8"/><stop offset="1" stop-color="#CDB28A"/></linearGradient>' +
    '<radialGradient id="' + id + 'l" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFF3C8" stop-opacity=".6"/><stop offset="1" stop-color="#FFF3C8" stop-opacity="0"/></radialGradient>' +
    '<clipPath id="' + id + 'c"><rect x="40" y="60" width="520" height="270"/></clipPath>' +
    '<radialGradient id="' + id + 'v" cx=".5" cy=".45" r=".8"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1A0E06" stop-opacity=".3"/></radialGradient></defs>';
  s += '<rect width="1000" height="330" fill="url(#' + id + 'd)"/>';
  [140, 420, 700, 900].forEach(function (x, i) { s += '<ellipse cx="' + x + '" cy="32" rx="34" ry="5" fill="#FFFBEF"/><ellipse class="lx-lamba hk-lamba" style="--i:' + i + '" cx="' + x + '" cy="80" rx="140" ry="80" fill="url(#' + id + 'l)"/>'; });
  s += '<rect width="1000" height="28" fill="' + k.renk + '"/><text x="22" y="19" font-family="JetBrains Mono" font-weight="600" font-size="12" letter-spacing="3" fill="#fff">' + k.no + '. KAT · ' + X(k.ad.toLocaleUpperCase('tr')) + '</text><text x="978" y="19" text-anchor="end" font-family="JetBrains Mono" font-size="11" letter-spacing="2" fill="rgba(255,255,255,.75)">ACADEX ADLİYESİ</text>';
  /* açık salon */
  s += '<g><rect x="28" y="48" width="544" height="290" rx="6" fill="#5A3A26"/><g clip-path="url(#' + id + 'c)"><g transform="translate(40 60)">' + IC[kr.ic](k, kr.o) + '</g></g>' +
    '<g class="hk-kanat"><rect class="hk-kL" x="40" y="60" width="26" height="270" fill="#7E5A3F"/><rect class="hk-kR" x="534" y="60" width="26" height="270" fill="#7E5A3F"/></g>' +
    '<rect x="180" y="30" width="240" height="28" rx="5" fill="#fff" stroke="' + k.renk + '" stroke-width="2"/><text x="300" y="49" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="13" fill="#2A1418">' + X(kr.kapi[0]) + '</text>' +
    '<rect class="lx-durusma-var" x="430" y="36" width="96" height="16" rx="4" fill="#B3262E"/><text x="478" y="48" text-anchor="middle" font-family="JetBrains Mono" font-size="9.5" font-weight="700" fill="#fff">DURUŞMA VAR</text></g>';
  /* ikinci kapı (kapalı) */
  s += '<g><rect x="604" y="104" width="112" height="226" rx="4" fill="#6B4A32"/><g class="lx-kapi-k"><rect x="612" y="112" width="47" height="218" fill="#7E5A3F"/><rect x="661" y="112" width="47" height="218" fill="#7E5A3F"/><circle cx="654" cy="224" r="3" fill="#E2B53C"/><circle cx="666" cy="224" r="3" fill="#E2B53C"/></g>' +
    '<rect x="586" y="76" width="148" height="24" rx="5" fill="#fff" stroke="' + k.renk + '" stroke-width="2"/><text x="660" y="93" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="10.5" fill="#2A1418">' + X(kr.kapi[1]) + '</text></g>';
  /* duruşma listesi */
  s += '<g><rect x="830" y="56" width="152" height="122" rx="8" fill="#1B1F2A" stroke="' + k.renk + '" stroke-width="2"/><text x="844" y="78" font-family="JetBrains Mono" font-size="10" letter-spacing="2" fill="#C99A2E">DURUŞMA LİSTESİ</text>';
  var dl = dosyalar.length ? dosyalar.slice(0, 5) : [{ esas: '2026/112 Esas' }, { esas: '2026/87 Esas' }, { esas: '2026/45 Esas' }];
  dl.forEach(function (d, i) { s += '<text class="hk-sat" style="--i:' + i + '" x="844" y="' + (98 + i * 16) + '" font-family="JetBrains Mono" font-size="10" fill="' + (i === 0 ? '#FFB347' : '#E8ECF2') + '">' + X(String(d.esas).replace(' Esas', '')) + ' · ' + (9 + i) + ':' + (i % 2 ? '30' : '00') + '</text>'; });
  s += '</g>';
  /* zemin */
  s += '<rect y="330" width="1000" height="90" fill="url(#' + id + 'z)"/><path d="M0 330 H1000" stroke="#9E8E70" stroke-width="3"/>';
  for (var z = 0; z < 12; z++) s += '<path d="M' + (z * 100 - 50) + ' 330 L' + (z * 120 - 160) + ' 420" stroke="#B8A27E" stroke-width="1" opacity=".5"/>';
  s += '<rect x="28" y="332" width="544" height="40" fill="#5A3A26" opacity=".12"/>';
  /* bank, bekleyenler, mübaşir, bitki */
  s += '<rect x="744" y="300" width="170" height="14" rx="4" fill="#5B6472"/><rect x="752" y="312" width="8" height="18" fill="#5B6472"/><rect x="898" y="312" width="8" height="18" fill="#5B6472"/>';
  s += KISI(P({ cins: 'K', ten: '#E7BD98', sac: '#6A3E22', kiyafet: '#3F7A6B', ifade: 'endise' }, { x: 790, y: 352, olcek: .4 }));
  s += KISI(P({ cins: 'E', ten: '#C98F67', sac: '#222', kiyafet: '#8A6A3E', sakal: true }, { x: 870, y: 352, olcek: .42 }));
  s += '<g class="lx-mubasir-k">' + KISI(P({ cins: 'E', ten: '#E3B48D', sac: '#5A5A5A', kiyafet: '#5B6472', kol: 'dosya', gozluk: true }, { x: 740, y: 356, olcek: .44 })) + '</g>';
  s += '<g transform="translate(968 330)"><path d="M-16 0 h32 l-5 -34 h-22 z" fill="#B0683E"/><g class="hl-yaprak" fill="#3E7A4E"><path d="M0 -34 C-34 -70 -30 -104 -8 -116 C-4 -88 -2 -62 0 -34Z"/><path d="M0 -34 C26 -64 38 -92 24 -110 C12 -84 4 -60 0 -34Z" fill="#4E8E5C"/></g></g>';
  s += yuru(P({ cins: 'K', ten: '#EBC29E', sac: '#2A1A12', cubbe: 'avukat', sacTip: 'topuz', esya: 'evrak' }, { olcek: .42 }), 26, -6, false, 410, 'hk-yuru');
  s += yuru(P({ cins: 'E', gorunum: 'genc', ten: '#D9A57C', sac: '#2A2A2A', cubbe: 'ogrenci', esya: 'canta' }, { olcek: .42 }), 32, -19, true, 414, 'hk-yuru');
  s += '<rect width="1000" height="420" fill="url(#' + id + 'v)" pointer-events="none"/>';
  return s + '</svg>';
};

/* ===================== SİNEMATİK ASANSÖR =====================
   1) holde öğrenci asansöre yürür, kapı açılır, biner  2) kabin içi: gösterge kat kat yükselir, kabin titrer, "ding"
   3) kapı kat koridoruna açılır, öğrenci koridora çıkar. Atla düğmesi; aynı oturumda tekrarında kısa sürüm. */
var ilkGecis = true, asTimer = [];
var sesCal = function () {
  if (!G.ses) return;
  try { var C = new (window.AudioContext || window.webkitAudioContext)(), t = C.currentTime; [[880, 0], [660, .22]].forEach(function (n) { var o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(.18, t + n[1] + .02); g.gain.exponentialRampToValueAtTime(.001, t + n[1] + .7); o.connect(g); g.connect(C.destination); o.start(t + n[1]); o.stop(t + n[1] + .8); }); setTimeout(function () { C.close && C.close(); }, 1400); } catch (e) { }
};
var simdikiNo = function () { var h = ''; try { h = (location.hash || '').slice(1); } catch (e) { } var k = KAT().filter(function (x) { return x.id === h; })[0]; return k ? k.no : 0; };
var OGR = { olcek: 1, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E7BD98', sac: '#5A3A22', sacTip: 'kivircik', cubbe: 'ogrenci', esya: 'canta', ifade: 'rahat' };

G.asansor = function (katId) {
  var k = katId ? KAT().filter(function (x) { return x.id === katId; })[0] : null;
  var gitK = function () { G.ekran(katId ? 'kat' : 'lobi', katId); };
  if (G.RM || !k && katId) { gitK(); return; }
  asTimer.forEach(clearTimeout); asTimer = [];
  var bas = simdikiNo(), hedef = k ? k.no : 0, renk = k ? k.renk : '#7A1F2B', kisa = !ilkGecis; ilkGecis = false;
  var ov = $('#hl-as'); if (ov) ov.remove();
  ov = D.createElement('div'); ov.id = 'hl-as'; ov.className = 'hl-as' + (kisa ? ' kisa' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Asansör: ' + (k ? k.no + '. kat, ' + k.ad : 'giriş holü'));
  ov.style.setProperty('--kc', renk);
  var kor = k ? G.sahneKat(k, []) : G.sahneLobi();
  var dugmeler = KAT().slice().reverse().map(function (x) { return '<g transform="translate(0 ' + ((8 - x.no) * 30) + ')"><circle r="11" class="hl-dg' + (x.no === hedef ? ' on' : '') + '"/><text y="4" text-anchor="middle" font-family="JetBrains Mono" font-size="11" font-weight="700">' + x.no + '</text></g>'; }).join('') + '<g transform="translate(0 240)"><circle r="11" class="hl-dg' + (hedef === 0 ? ' on' : '') + '"/><text y="4" text-anchor="middle" font-family="JetBrains Mono" font-size="11" font-weight="700">G</text></g>';
  ov.innerHTML = '<div class="hl-as-s">' +
    /* 1. hol önü */
    '<svg class="hl-as-1" viewBox="0 0 1200 675" aria-hidden="true"><rect width="1200" height="675" fill="#EFDDBF"/><rect y="560" width="1200" height="115" fill="#E2CDAA"/><path d="M0 560 H1200" stroke="#C9B48C" stroke-width="3"/>' +
    '<rect x="420" y="150" width="360" height="410" fill="url(#hlCerA)" rx="8"/><rect x="450" y="190" width="300" height="370" fill="#E8C78C"/>' +
    '<g class="hl-a1-kapi"><rect class="hl-a1-L" x="450" y="190" width="150" height="370" fill="url(#hlCelA)" stroke="#8C949E"/><rect class="hl-a1-R" x="600" y="190" width="150" height="370" fill="url(#hlCelA)" stroke="#8C949E"/></g>' +
    '<rect x="520" y="96" width="160" height="42" rx="8" fill="#1E1A1C" stroke="#C99A2E" stroke-width="2"/><text x="600" y="124" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="20" fill="#FFD27A">' + (bas || 'G') + '</text>' +
    '<g class="hl-a1-kisi yuruyor" style="--a:.8s"><g>' + KISI(P(OGR, { x: 0, y: 0, olcek: .9, flip: true })) + '</g></g>' +
    '<defs><linearGradient id="hlCelA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9B1BA"/><stop offset=".5" stop-color="#F0F3F6"/><stop offset="1" stop-color="#9AA2AB"/></linearGradient><linearGradient id="hlCerA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9B48C"/><stop offset=".5" stop-color="#EAD9B4"/><stop offset="1" stop-color="#BFA77C"/></linearGradient></defs></svg>' +
    /* 2. kabin içi */
    '<svg class="hl-as-2" viewBox="0 0 1200 675" aria-hidden="true"><defs><linearGradient id="hlKb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6A4228"/><stop offset=".5" stop-color="#9A6A44"/><stop offset="1" stop-color="#6A4228"/></linearGradient><linearGradient id="hlAyna" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D8DEE4"/><stop offset=".5" stop-color="#F4F6F8"/><stop offset="1" stop-color="#C2CAD2"/></linearGradient></defs>' +
    '<g class="hl-kabin"><rect width="1200" height="675" fill="url(#hlKb)"/><rect x="300" y="60" width="600" height="520" rx="6" fill="url(#hlAyna)" opacity=".9"/><path d="M300 60 L900 580 M900 60 L300 580" stroke="#fff" stroke-width="40" opacity=".08"/>' +
    '<rect x="0" y="0" width="1200" height="40" fill="#2A1A14"/>' + [200, 500, 700, 1000].map(function (x) { return '<rect x="' + (x - 50) + '" y="12" width="100" height="10" rx="5" fill="#FFF3C8"/>'; }).join('') +
    '<rect x="0" y="600" width="1200" height="75" fill="#3A2A20"/><path d="M60 470 H1140" stroke="#C99A2E" stroke-width="10" stroke-linecap="round"/>' +
    '<g transform="translate(600 640)">' + KISI(P(OGR, { x: 0, y: 0, olcek: 1.45, kollar: true })) + '</g>' +
    '<g transform="translate(1060 170)"><rect x="-26" y="-30" width="52" height="300" rx="10" fill="#2A2426" stroke="#C99A2E"/><g fill="#F4E4C1">' + dugmeler + '</g></g>' +
    '<g transform="translate(600 30)"><rect x="-110" y="-4" width="220" height="64" rx="10" fill="#120E10" stroke="#C99A2E" stroke-width="2"/><path class="hl-gost-ok" d="M-80 34 l12 -16 l12 16 h-7 v10 h-10 v-10z" fill="#FFD27A"/><text class="hl-gost" x="18" y="44" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="34" fill="#FFD27A">' + (bas || 'G') + '</text></g></g></svg>' +
    /* 3. kat koridoru: kapı açılır */
    '<div class="hl-as-3"><div class="hl-as-kor">' + kor + '</div><div class="hl-as-k3 L"></div><div class="hl-as-k3 R"></div>' +
    '<div class="hl-as-baslik"><b>' + (k ? k.no + '. kat' : 'Giriş holü') + '</b><span>' + X(k ? k.ad : 'Danışma ve araçlar') + '</span></div>' +
    '<svg class="hl-as-cik" viewBox="0 0 1200 675" aria-hidden="true"><g class="hl-a3-kisi yuruyor" style="--a:.8s"><g>' + KISI(P(OGR, { x: 0, y: 0, olcek: .9 })) + '</g></g></svg></div>' +
    '</div><button type="button" class="hl-as-atla">Atla ›</button>';
  D.body.appendChild(ov);
  var ks = $('.hl-as-kor svg', ov); if (ks) ks.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  var son = function () { asTimer.forEach(clearTimeout); asTimer = []; gitK(); ov.classList.add('bit'); setTimeout(function () { ov.remove(); }, 450); };
  $('.hl-as-atla', ov).onclick = son;
  var esc = function (e) { if (e.key === 'Escape') { D.removeEventListener('keydown', esc); son(); } }; D.addEventListener('keydown', esc);
  var T = function (ms, f) { asTimer.push(setTimeout(f, ms)); };
  var t1 = kisa ? 0 : 2300, adim = Math.max(1, Math.abs(hedef - bas)), sure = Math.min(2400, 500 + adim * 260);
  void ov.offsetWidth; ov.classList.add(kisa ? 's2' : 's1');
  /* sahne 2: gösterge sayar */
  T(t1, function () {
    ov.classList.remove('s1'); ov.classList.add('s2');
    var g = $('.hl-gost', ov), ok = $('.hl-gost-ok', ov), yon = hedef >= bas ? 1 : -1, n = bas, i = 0;
    if (yon < 0) ok.setAttribute('transform', 'rotate(180 -68 30)');
    var say = function () { if (n === hedef) return; n += yon; i++; g.textContent = n || 'G'; if (n !== hedef) T(sure / adim, say); };
    T(380, say);
  });
  T(t1 + sure + 520, function () { sesCal(); ov.classList.add('ding'); });
  /* sahne 3: kapı açılır, öğrenci çıkar */
  T(t1 + sure + 900, function () { ov.classList.remove('s2'); ov.classList.add('s3'); });
  T(t1 + sure + 900 + (kisa ? 1300 : 2300), son);
};

/* ilk açılış: çekirdek holü/katı bu modül yüklenmeden çizdi; yeni sahneyle yeniden çiz */
var yenidenCiz = function () {
  try {
    var m = D.getElementById('lx-main');
    if (!m || !G.ciz) return;
    if ($('.lx-ekran.lobi', D) && !$('svg.hl', m)) G.ciz();
    else if ($('.lx-ekran.kat', D) && !$('svg.hk', m)) G.ciz();
  } catch (e) { }
};
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', yenidenCiz); else yenidenCiz();
setTimeout(yenidenCiz, 400);
})();
