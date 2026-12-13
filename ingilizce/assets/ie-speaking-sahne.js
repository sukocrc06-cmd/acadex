/* ==========================================================================
   ACADINGO · IELTS · Speaking sınav odası sahnesi (assets/ie-speaking-sahne.js), 12.12.2026
   ie-speaking-ek.js'den SONRA, ie-speaking.js'den ÖNCE yüklenir; IE.spk'ya ekler:
     GOREVLI / gorevliSec()   dört görevli (ad, cins, Kokoro sesi, ten, saç, ceket, gözlük); sınav başına
                              biri rastgele, bir önceki tekrar gelmez (acx.ing.ielts.gorevli)
     sahne(g)                 SVG 960×540: perspektifli oda (pencere, ışık huzmesi + toz, saat, hız
                              göstergesi, pano, sertifika, kapı, tavan lambası), görevli masada, ön planda
                              aday Acadia. Katmanlar .so-k1 (arka) .so-k2 (görevli + masa) .so-k3 (aday)
     sahneKur(kok, g)         tek requestAnimationFrame döngüsü; sekme gizliyken ya da sahne ekrandan
                              çıkınca durur. kamera(ad) · ifade(ad) · bak(ad) · durum(ad,on) · konus(on, seviyeFn)
                              · dinle(olcer) · hiz(w) · centik(n) · dolgu(söz) · part(n) · kartGel/kum/notYaz
                              · kagitCevir() · cikis(bitti) · dur()
     CUMLE / ozet(metin) / satirlar(v, g)   görevlinin bütün cümleleri; tools/ielts-ses.js bunları Kokoro
                              ile seslendirir: depo 'ielts-ses' › speaking-gorevli/<g.id>-<ozet>-*.mp3
     ses                      Kokoro kaydı varsa onu çalar (WebAudio ile ağız açıklığı), yoksa tarayıcı
                              sesi (kelime sınırı olaylarıyla ağız). Karar sınav başında bir kez verilir.
   Hareket azaltılınca: kamera ve ışık anında, paralaks/toz/nefes yok, kapıdan çıkış atlanır.
   Dar ekranda (<700 px) sade sahne: paralaks ve toz kapalı.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var SP = IE.spk = IE.spk || {};
  var NS = 'http://www.w3.org/2000/svg';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sakin = function () { return IE.sakin ? IE.sakin() : false; };

  /* ---------- B · görevliler ---------- */
  var GOREVLI = [
    { id: 'alex', ad: 'Alex', cins: 'e', ses: 'bm_george', ten: '#F1C7A1', sac: '#4A3326', sacTip: 'kisa', ceket: '#2D5BD3', gozluk: 1 },
    { id: 'sarah', ad: 'Sarah', cins: 'k', ses: 'bf_emma', ten: '#EDBE9A', sac: '#8A3E24', sacTip: 'uzun', ceket: '#2F7A5B', gozluk: 0 },
    { id: 'priya', ad: 'Priya', cins: 'k', ses: 'bf_isabella', ten: '#B97E58', sac: '#231A1C', sacTip: 'topuz', ceket: '#7A3E8C', gozluk: 1 },
    { id: 'daniel', ad: 'Daniel', cins: 'e', ses: 'bm_daniel', ten: '#DDA683', sac: '#A3A3AD', sacTip: 'kel', ceket: '#4F5566', gozluk: 1, sakal: 1 }
  ];
  function gorevliSec() {
    var ls = W.ACX && W.ACX.ls, son = ls ? ls.al('acx.ing.ielts.gorevli', '') : '';
    var aday = GOREVLI.filter(function (g) { return g.id !== son; }), g = aday[Math.floor(Math.random() * aday.length)];
    if (ls) ls.yaz('acx.ing.ielts.gorevli', g.id);
    return g;
  }

  /* ---------- görevlinin cümleleri (planKur ve ses üreticisi aynı yerden alır) ---------- */
  var CUMLE = {
    selam: function (g) { return 'Good morning. My name is ' + g.ad + ', and I will be your examiner today. In this first part, I\'d like to ask you some questions about yourself.'; },
    selamKisa: 'Good morning. Let\'s begin.',
    hizli: 'Quick round. Ten short questions, about twenty seconds each. Here we go.',
    p1giris: function (konu, ilk) { return (ilk ? 'Let\'s talk about ' : 'Now let\'s talk about ') + String(konu || '').toLowerCase() + '.'; },
    p2giris: 'Now I\'m going to give you a topic, and I\'d like you to talk about it for one to two minutes. You have one minute to prepare.',
    p2basla: 'All right. Remember you have one to two minutes for this. I\'ll tell you when the time is up. Can you start speaking now, please?',
    p3giris: function (kart) { return 'We\'ve been talking about ' + String(kart.baslik || '').replace(/^Describe /, '').replace(/\.$/, '') + '. Now I\'d like to ask you some more general questions.'; },
    tesekkur: 'Thank you.',
    son: 'Thank you. That is the end of the speaking test.',
    sonHizli: 'Thank you. That\'s the end of the quick round.'
  };
  /* FNV-1a 32 bit: istemci ve tools/ielts-ses.js aynı özeti üretir (dosya adı = <g.id>-<ozet>) */
  function ozet(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var h = 0x811c9dc5;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function satirlar(v, g) {
    var L = [CUMLE.selam(g), CUMLE.selamKisa, CUMLE.hizli, CUMLE.p2giris, CUMLE.p2basla, CUMLE.tesekkur, CUMLE.son, CUMLE.sonHizli];
    (v.part1 || []).forEach(function (t) { L.push(CUMLE.p1giris(t.konu, true), CUMLE.p1giris(t.konu, false)); (t.sorular || []).forEach(function (q) { L.push(q); }); });
    (v.part2 || []).forEach(function (c) { L.push(c.baslik, CUMLE.p3giris(c)); (c.part3 || []).forEach(function (q) { L.push(q); }); });
    var T = SP.TAKIP || {}; Object.keys(T).forEach(function (k) { T[k].forEach(function (q) { L.push(q); }); });
    var gor = {}; return L.map(function (x) { return String(x || '').replace(/\s+/g, ' ').trim(); }).filter(function (x) { if (!x || gor[x]) return false; gor[x] = 1; return true; });
  }

  /* ---------- A · sahne ---------- */
  var KAM = { genel: { x: 480, y: 285, s: 1 }, gorevli: { x: 480, y: 232, s: 1.62 }, aday: { x: 440, y: 300, s: 1.12 }, kart: { x: 450, y: 368, s: 1.8 }, kapi: { x: 690, y: 330, s: 1.14 } };
  function rasgele(t) { return function () { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
  function sacCiz(g) {
    var on = '', arka = '';
    if (g.sacTip === 'uzun') {
      arka = '<path class="so-sac" d="M436 192 C428 148 456 128 482 128 C512 128 534 150 526 198 C532 238 536 270 520 290 L506 250 L456 250 L440 290 C426 268 430 236 436 192 Z"/>';
      on = '<path class="so-sac" d="M441 186 C440 150 462 138 484 138 C508 138 524 154 521 184 C506 164 486 157 466 166 C455 171 446 178 441 186 Z"/><path class="so-sac-p" d="M470 148 C484 144 500 146 510 154"/>';
    } else if (g.sacTip === 'topuz') {
      arka = '<circle class="so-sac" cx="482" cy="140" r="18"/>';
      on = '<path class="so-sac" d="M440 190 C437 154 458 142 481 142 C505 142 523 156 521 190 C511 170 495 162 481 162 C465 162 449 172 440 190 Z"/><path class="so-sac-p" d="M462 152 C474 147 490 147 502 152"/>';
    } else if (g.sacTip === 'kel') {
      on = '<path class="so-sac" d="M440 204 C435 182 439 168 449 160 L453 198 Z M520 204 C525 182 521 168 511 160 L507 198 Z"/>';
    } else {
      on = '<path class="so-sac" d="M440 188 C435 150 457 135 482 135 C509 135 527 152 521 190 C513 168 498 160 478 162 C460 164 448 172 440 188 Z"/><path class="so-sac-p" d="M462 146 C476 140 494 141 506 150"/>';
    }
    return { on: on, arka: arka };
  }
  function sahne(g) {
    g = g || GOREVLI[0];
    var r = rasgele(7), sac = sacCiz(g), toz = '';
    for (var i = 0; i < 16; i++) toz += '<circle class="so-toz" cx="' + (150 + r() * 260).toFixed(0) + '" cy="' + (110 + r() * 380).toFixed(0) + '" r="' + (1 + r() * 1.8).toFixed(1) + '" style="animation-delay:-' + (r() * 12).toFixed(1) + 's;animation-duration:' + (9 + r() * 8).toFixed(1) + 's"/>';
    var yildiz = ''; for (i = 0; i < 9; i++) yildiz += '<circle cx="' + (128 + r() * 166).toFixed(0) + '" cy="' + (78 + r() * 90).toFixed(0) + '" r="' + (0.8 + r()).toFixed(1) + '"/>';
    var zeminCiz = '', bx; for (bx = 100; bx <= 860; bx += 76) zeminCiz += 'M' + bx + ' 350 L' + (480 + (bx - 480) * 1.506).toFixed(0) + ' 600 ';
    [364, 382, 406, 438, 478, 528, 592].forEach(function (y) { zeminCiz += 'M0 ' + y + ' H960 '; });
    var gz = g.gozluk ? '<g class="so-gozluk"><circle cx="465" cy="192" r="11.5"/><circle cx="495" cy="192" r="11.5"/><path d="M476.5 191 h7 M453.5 190 l-12 -2 M506.5 190 l12 -2"/><path class="so-parla" d="M458 186 l6 -6 M488 186 l6 -6"/></g>' : '';
    return '<svg class="so-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sınav odası: görevli ' + esc(g.ad) + ' masada, karşısında aday Acadia">' +
      '<defs>' +
        '<linearGradient id="so-gokG" x1="0" y1="0" x2="0" y2="1"><stop class="so-gok1" offset="0"/><stop class="so-gok2" offset="1"/></linearGradient>' +
        '<linearGradient id="so-isinG" x1="0" y1="0" x2="0" y2="1"><stop class="so-isin1" offset="0"/><stop class="so-isin2" offset="1"/></linearGradient>' +
        '<radialGradient id="so-golgeG"><stop offset="0" stop-color="#1A2A5C" stop-opacity=".28"/><stop offset="1" stop-color="#1A2A5C" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="so-lambaG"><stop offset="0" stop-color="#FFE2A0" stop-opacity=".55"/><stop offset="1" stop-color="#FFE2A0" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="so-pencereK"><rect x="120" y="70" width="180" height="170" rx="4"/></clipPath>' +
        '<clipPath id="so-isinK"><polygon points="120,70 300,70 560,600 250,600"/></clipPath>' +
        '<clipPath id="so-ekranK"><rect x="602" y="327" width="46" height="16" rx="2"/></clipPath>' +
        '<clipPath id="so-yuzK"><ellipse cx="480" cy="194" rx="40" ry="46"/></clipPath>' +
      '</defs>' +
      '<g class="so-kam">' +
      /* ---- k1: oda ---- */
      '<g class="so-k1">' +
        '<rect class="so-duvar" x="-80" y="-120" width="1120" height="480"/>' +
        '<polygon class="so-yan" points="-80,-160 100,-40 100,350 -80,560"/><polygon class="so-yan" points="860,-40 1040,-160 1040,560 860,350"/>' +
        '<polygon class="so-zemin" points="-80,560 100,350 860,350 1040,560 1040,700 -80,700"/>' +
        '<path class="so-zcizgi" d="' + zeminCiz + '"/>' +
        '<rect class="so-supurge" x="100" y="340" width="760" height="10"/>' +
        /* pencere: gökyüzü, uzak binalar, güneş/ay, yıldızlar */
        '<g class="so-pencere"><g clip-path="url(#so-pencereK)"><rect x="120" y="70" width="180" height="170" fill="url(#so-gokG)"/>' +
          '<circle class="so-gunes" cx="258" cy="110" r="16"/><g class="so-yildiz">' + yildiz + '</g>' +
          '<path class="so-bina" d="M120 240 V196 h26 v-20 h22 v34 h18 v-44 h30 v54 h20 v-28 h24 v22 h20 v26 Z"/>' +
          '<path class="so-agac" d="M262 240 c-18 -6 -20 -30 -4 -38 c-2 -18 22 -24 28 -10 c16 -4 22 18 10 26 c8 12 -6 26 -18 22 z"/></g>' +
          '<rect class="so-cerceve" x="120" y="70" width="180" height="170" rx="4"/><path class="so-kayit" d="M210 70 V240 M120 155 H300"/><rect class="so-esik" x="110" y="238" width="200" height="10" rx="3"/></g>' +
        /* ışık huzmesi + zemindeki ışık + toz */
        '<g class="so-isik-g"><polygon class="so-isin" points="120,70 300,70 560,600 250,600" fill="url(#so-isinG)"/><polygon class="so-isin-z" points="218,470 496,470 560,600 250,600"/>' +
          '<g class="so-tozlar" clip-path="url(#so-isinK)">' + toz + '</g></g>' +
        /* pano, sertifika, hız göstergesi, saat */
        '<g class="so-pano"><rect x="334" y="104" width="78" height="66" rx="4"/><rect class="p1" x="342" y="112" width="24" height="20" transform="rotate(-4 354 122)"/><rect class="p2" x="372" y="116" width="30" height="18" transform="rotate(3 387 125)"/><rect class="p3" x="346" y="138" width="34" height="22" transform="rotate(2 363 149)"/><circle cx="354" cy="113" r="2"/><circle cx="387" cy="117" r="2"/><circle cx="363" cy="139" r="2"/></g>' +
        '<g class="so-sertifika"><rect x="566" y="62" width="68" height="50" rx="3"/><rect class="ic" x="573" y="69" width="54" height="36" rx="2"/><path d="M582 80 h36 M586 88 h28 M590 96 h20"/><circle class="muhur" cx="616" cy="99" r="5"/></g>' +
        '<g class="so-hizg" transform="translate(692 128)"><rect class="zem" x="-42" y="-42" width="84" height="66" rx="10"/>' +
          '<path class="z1" d="M-30 0 A30 30 0 0 1 -26.6 -13.9"/><path class="z2" d="M-26.6 -13.9 A30 30 0 0 1 16.4 -25.1"/><path class="z3" d="M16.4 -25.1 A30 30 0 0 1 30 0"/>' +
          '<path class="so-ibre" d="M0 0 V-25"/><circle r="3.5"/><text class="so-hizd" y="17" text-anchor="middle">— w/min</text><text class="so-hizl" y="-31" text-anchor="middle">pace</text></g>' +
        '<g class="so-saat" transform="translate(806 104)"><circle class="kadran" r="40"/><path class="cent" d="M0 -34 V-29 M34 0 H29 M0 34 V29 M-34 0 H-29"/><path class="so-akrep" d="M0 0 V-18"/><path class="so-yelkovan" d="M0 0 V-27"/><path class="so-saniye" d="M0 5 V-31"/><circle r="3.5"/></g>' +
        /* kapı (sağ duvar) */
        '<g class="so-kapi"><polygon class="so-kapi-bosluk" points="872,172 944,181 944,459 872,366"/><polygon class="so-kapi-isik" points="872,172 944,181 944,459 872,366"/>' +
          '<g class="so-kanat"><polygon points="872,172 944,181 944,459 872,366"/><path d="M882 196 L934 203 L934 300 L882 282 Z"/><circle cx="934" cy="330" r="4"/></g>' +
          '<path class="so-kasa" d="M872 366 V172 L944 181 V459"/><text class="so-kapi-y" x="908" y="160" text-anchor="middle" transform="rotate(7 908 160)">ROOM 3</text></g>' +
        '<g class="so-bitki" transform="translate(816 334)"><path class="saksi" d="M-16 0 h32 l-5 32 h-22 z"/><path class="so-yaprak" d="M0 0 C-30 -24 -24 -52 -4 -66 C-8 -38 2 -18 0 0 M0 0 C28 -30 34 -48 18 -60 C14 -32 4 -16 0 0 M0 0 C-10 -20 -30 -30 -38 -28 C-28 -18 -14 -8 0 0"/></g>' +
        /* tavan lambası (akşam/gece yanar) */
        '<g class="so-lamba"><path d="M480 -130 V30"/><path class="baslik" d="M454 54 C454 32 506 32 506 54 Z"/><ellipse class="ampul" cx="480" cy="56" rx="9" ry="4"/><circle class="so-lamba-isik" cx="480" cy="80" r="230" fill="url(#so-lambaG)"/></g>' +
      '</g>' +
      /* ---- k2: görevli + masa ---- */
      '<g class="so-k2">' +
        '<ellipse cx="480" cy="464" rx="300" ry="18" fill="url(#so-golgeG)"/>' +
        '<g class="so-olcek" transform=\"translate(480 352) scale(1.22) translate(-480 -352)\"><rect class="so-sandalye-g" x="418" y="160" width="124" height="190" rx="24"/>' +
        '<g class="so-gorevli" style="--ten:' + g.ten + ';--sac:' + g.sac + ';--ceket:' + g.ceket + '">' +
          '<g class="so-govde-g"><path class="so-govde" d="M396 352 C396 300 412 270 446 260 L480 266 L514 260 C548 270 564 300 564 352 Z"/>' +
            '<path class="so-gomlek" d="M456 261 L480 304 L504 261 Z"/><path class="so-yaka" d="M456 261 L468 286 L480 270 L492 286 L504 261"/>' +
            '<path class="so-ip" d="M466 262 L494 314 M494 262 L494 314"/><rect class="so-kart-yaka" x="486" y="312" width="18" height="22" rx="3"/></g>' +
          '<g class="so-bas">' + sac.arka +
            '<rect class="so-boyun" x="466" y="228" width="28" height="38" rx="9"/>' +
            '<ellipse class="so-kulak" cx="440" cy="200" rx="7" ry="10"/><ellipse class="so-kulak" cx="520" cy="200" rx="7" ry="10"/>' +
            '<ellipse class="so-yuz" cx="480" cy="194" rx="40" ry="46"/><ellipse class="so-yuz-g" cx="500" cy="204" rx="30" ry="40" clip-path="url(#so-yuzK)"/>' +
            (g.cins === 'k' ? '<ellipse class="so-yanak" cx="458" cy="210" rx="8" ry="4.5"/><ellipse class="so-yanak" cx="502" cy="210" rx="8" ry="4.5"/>' : '') +
            sac.on +
            (g.sakal ? '<path class="so-sakal" d="M446 212 C452 244 470 252 480 252 C490 252 508 244 514 212 C506 228 494 236 480 236 C466 236 454 228 446 212 Z M468 218 q12 -6 24 0 q-12 4 -24 0 Z"/>' : '') +
            '<path class="so-kas so-kas1" d="M455 176 q10 -6 20 0"/><path class="so-kas so-kas2" d="M485 176 q10 -6 20 0"/>' +
            '<g class="so-gozler"><ellipse class="so-goz" cx="465" cy="192" rx="3.8" ry="4.6"/><ellipse class="so-goz" cx="495" cy="192" rx="3.8" ry="4.6"/></g>' + gz +
            '<path class="so-burun" d="M481 197 q-5 10 1 12"/>' +
            '<g class="so-agiz-g"><ellipse class="so-agiz" cx="480" cy="222" rx="7.5" ry="1"/><path class="so-dudak d-notr" d="M471 221 q9 3 18 0"/><path class="so-dudak d-gul" d="M468 218 q12 11 24 0"/><path class="so-dudak d-dus" d="M472 222 q8 -3 16 1"/></g>' +
          '</g>' +
        '</g></g>' +
        /* masa */
        '<polygon class="so-masa" points="300,318 660,318 712,392 248,392"/><rect class="so-masa-on" x="248" y="392" width="464" height="68"/>' +
        '<path class="so-damar" d="M262 410 C340 404 420 418 520 410 C600 404 660 414 700 410 M262 438 C360 432 440 444 560 436 C620 432 670 440 700 438"/><path class="so-masa-k" d="M248 392 H712"/>' +
        '<g class="so-bardak"><path d="M318 298 L340 298 L337 328 L321 328 Z"/><path class="su" d="M320.4 310 L337.6 310 L337 328 L321 328 Z"/><path class="parla" d="M323 302 L324 324"/></g>' +
        '<g class="so-isimlik"><polygon class="on" points="626,386 700,386 696,368 630,368"/><text x="663" y="381" text-anchor="middle">' + esc(g.ad) + '</text></g>' +
        /* görevlinin kâğıtları + duraksama çentikleri */
        '<g class="so-kagitlar"><polygon class="alt" points="494,336 570,332 578,354 498,358"/><g class="so-kagit-ust"><polygon class="so-kagit" points="488,334 566,330 574,352 492,357"/><path class="so-satir" d="M500 338 h50 M502 344 h56 M504 350 h40"/><path class="so-centik" d=""/></g></g>' +
        '<g class="so-cihaz"><rect x="594" y="321" width="78" height="28" rx="6"/><rect class="so-ekran" x="602" y="327" width="46" height="16" rx="2"/><path class="so-dalga" clip-path="url(#so-ekranK)" d="M602 335 H648"/><circle class="so-isik" cx="660" cy="335" r="4.5"/></g>' +
        /* Part 2: kum saati, konu kartı (yüzü kapalı düşer, çevrilir), adayın notları */
        '<g class="so-kum" transform="translate(286 316)"><path class="cam" d="M-11 -24 h22 c0 12 -9 16 -9 24 c0 8 9 12 9 24 h-22 c0 -12 9 -16 9 -24 c0 -8 -9 -12 -9 -24 Z"/>' +
          '<path class="so-kum-ust" d="M-9 -21 h18 c-1 8 -7 12 -9 18 c-2 -6 -8 -10 -9 -18 Z"/><path class="so-kum-alt" d="M-9 22 h18 c-1 -7 -6 -10 -9 -14 c-3 4 -8 7 -9 14 Z"/><path class="so-kum-akis" d="M0 -2 V18"/><path class="kapak" d="M-14 -26 h28 M-14 26 h28"/></g>' +
        '<g class="so-kart3"><g class="so-kart3-ic"><polygon class="so-k-arka" points="372,360 462,360 468,388 366,388"/><path class="so-k-desen" d="M380 366 L458 366 M378 372 L460 372 M376 378 L462 378 M374 384 L464 384"/>' +
          '<g class="so-k-on"><polygon points="372,360 462,360 468,388 366,388"/><path d="M382 367 h60 M381 373 h44 M380 378 h50 M379 383 h36"/></g></g></g>' +
        '<g class="so-notkagit"><polygon points="520,362 604,358 612,388 522,392"/><text class="so-not-y" x="528" y="372"></text></g>' +
        /* kollar ve eller masanın üstünde */
        '<g class="so-kollar" transform=\"translate(480 352) scale(1.22) translate(-480 -352)\" style="--ten:' + g.ten + ';--ceket:' + g.ceket + '">' +
          '<path class="so-kol-d" d="M412 296 C394 322 392 346 406 356 L444 356"/><path class="so-kol-i" d="M412 296 C394 322 392 346 406 356 L444 356"/><ellipse class="so-el" cx="450" cy="353" rx="11" ry="8"/>' +
          '<g class="so-kol"><path class="so-kol-d" d="M550 296 C568 322 566 346 552 356 L524 356"/><path class="so-kol-i" d="M550 296 C568 322 566 346 552 356 L524 356"/><ellipse class="so-el" cx="518" cy="352" rx="11" ry="8"/><path class="so-kalem" d="M512 356 L498 334"/></g>' +
          '<g class="so-kol2"><path class="so-kol-d" d="M552 292 C582 272 592 238 590 208"/><path class="so-kol-i" d="M552 292 C582 272 592 238 590 208"/><path class="so-avuc" d="M580 210 C578 190 582 180 586 180 L588 196 L590 176 C592 172 597 172 597 177 L596 196 L600 182 C602 178 607 179 606 184 L602 204 C606 200 611 202 609 207 C603 216 598 222 590 222 C584 222 581 218 580 210 Z"/></g>' +
        '</g>' +
      '</g>' +
      /* ---- k3: aday Acadia (ön plan) ---- */
      '<g class="so-k3"><g class="so-sandalye-g2" transform="translate(186 448) scale(1.5)"><path class="so-sandalye" d="M-46 2 C-46 -16 46 -16 46 2 L48 130 H-48 Z"/><path class="so-sandalye-i" d="M-35 8 C-35 -4 35 -4 35 8 L36 130 H-36 Z"/></g>' +
        '<g class="so-aday-yol"><g class="so-aday3" transform="translate(186 448) scale(1.5)">' +
        '<g class="so-ay"><path class="so-ay-gov" d="M0 -52 C7 -19 19 -7 52 0 C19 7 7 19 0 52 C-7 19 -19 7 -52 0 C-19 -7 -7 -19 0 -52 Z"/>' +
          '<ellipse class="so-ay-yanak" cx="-17" cy="11" rx="6" ry="3.5"/><ellipse class="so-ay-yanak" cx="17" cy="11" rx="6" ry="3.5"/>' +
          '<g class="so-ay-gozler"><ellipse cx="-10" cy="-4" rx="6.5" ry="8"/><ellipse cx="10" cy="-4" rx="6.5" ry="8"/><g class="so-ab"><circle cx="-8" cy="-5" r="3.6"/><circle cx="12" cy="-5" r="3.6"/></g></g>' +
          '<path class="so-ag-gul" d="M-6 10 Q0 16 6 10"/><ellipse class="so-ag-ac" cx="0" cy="12" rx="5" ry="1"/>' +
          '<path class="so-ay-papyon" d="M-9 26 l-9 -6 v12 z M9 26 l9 -6 v12 z"/><circle class="so-ay-papyon" cx="0" cy="26" r="3.6"/></g>' +
        '<circle class="so-ay-el so-el1" cx="-56" cy="6" r="8"/><circle class="so-ay-el so-el2" cx="56" cy="6" r="8"/>' +
        '<g class="so-dus"><circle cx="34" cy="-50" r="4"/><circle cx="44" cy="-62" r="6"/><path d="M42 -76 c-4 -14 14 -20 22 -12 c8 -8 26 -2 22 10 c10 4 6 20 -6 18 c-4 8 -20 8 -24 0 c-12 2 -20 -10 -14 -16 Z"/><text x="64" y="-73" text-anchor="middle">…</text></g>' +
      '</g></g><g class="so-dolgular"></g></g>' +
      '</g>' +
      '<rect class="so-ton" x="-80" y="-160" width="1120" height="860"/>' +
    '</svg>';
  }

  /* ---------- sahne denetleyicisi: tek döngü ---------- */
  function sahneKur(kok, g) {
    var svg = kok.querySelector('.so-svg'); if (!svg) return null;
    var $ = function (s) { return svg.querySelector(s); };
    var kam = $('.so-kam'), K = [$('.so-k1'), $('.so-k2'), $('.so-k3')], DER = [0.25, 0.55, 1];
    var agiz = $('.so-agiz'), gozler = $('.so-gozler'), bas = $('.so-bas'), govde = $('.so-govde-g');
    var ab = $('.so-ab'), agAc = $('.so-ag-ac'), ay = $('.so-ay'), el1 = $('.so-el1'), el2 = $('.so-el2'), aday3 = $('.so-aday3');
    var dalgaP = $('.so-dalga'), ibre = $('.so-ibre'), hizd = $('.so-hizd'), centikP = $('.so-centik'), dolgular = $('.so-dolgular');
    var dar = function () { return W.innerWidth < 700; };
    var cam = Object.assign({ r: 0 }, KAM.genel), hedef = Object.assign({ r: 0 }, KAM.genel);
    var par = { x: 0, y: 0 }, parH = { x: 0, y: 0 };
    var gSevFn = null, gKonus = false, olcer = null, aSev = 0, gecmis = [], son = 0, raf = 0, calisiyor = false, bitti = false, gorunur = true;
    var bakis = { x: 0, y: 0 }, bakisH = { x: 0, y: 0 }, kirpZ = 0, sesBas = 0, susBas = 0, sonSalla = 0, sonNot = 0, cesaret = false, toplamSes = 0;
    var BAK = { on: [0, 0], aday: [-3.2, 2.2], kagit: [1.8, 3.6], saat: [3.6, -2.4], yukari: [0.5, -3] };

    function uygula() {
      kam.setAttribute('transform', 'translate(480 270) rotate(' + cam.r.toFixed(3) + ') scale(' + cam.s.toFixed(4) + ') translate(' + (-cam.x).toFixed(2) + ' ' + (-cam.y).toFixed(2) + ')');
    }
    function kamera(ad, aninda) { var k = KAM[ad] || KAM.genel; hedef.x = k.x; hedef.y = k.y; hedef.s = k.s; hedef.r = 0; if (aninda || sakin()) { cam.x = k.x; cam.y = k.y; cam.s = k.s; cam.r = 0; uygula(); } uyan(); }
    function ifade(ad) { svg.setAttribute('data-ifade', ad || 'notr'); }
    function bak(ad) { var b = BAK[ad] || BAK.on; bakisH.x = b[0]; bakisH.y = b[1]; uyan(); }
    function durum(ad, on) { kok.classList.toggle(ad, !!on); svg.classList.toggle(ad, !!on); }
    /* görevli konuşuyor: seviyeFn 0..1 (Kokoro analizörü ya da kelime sınırı darbesi); null → kendiliğinden */
    function konus(on, fn) { gKonus = !!on; gSevFn = fn || null; durum('konusuyor', on); if (on) { bak('aday'); ifade('notr'); } uyan(); }
    function dinle(o) {
      olcer = o || null; aSev = 0; sesBas = susBas = 0; cesaret = false; toplamSes = 0;
      durum('dinliyor', !!o); if (o) { bak('aday'); kamera('aday'); } else { svg.classList.remove('dusun', 'konusan'); kamera('genel'); ifade('notr'); }
      uyan();
    }
    function salla() { if (sakin()) return; svg.classList.remove('salla'); void svg.getBoundingClientRect(); svg.classList.add('salla'); setTimeout(function () { svg.classList.remove('salla'); }, 1000); }
    function notAl(ms) { durum('not', true); bak('kagit'); setTimeout(function () { durum('not', false); if (olcer) bak('aday'); }, ms || 1300); }

    function dongu(t) {
      raf = 0; if (bitti) return;
      var dt = son ? Math.min(.1, (t - son) / 1000) : .016; son = t;
      var k = 1 - Math.exp(-dt * 3.2), hareket = false;
      ['x', 'y', 's', 'r'].forEach(function (p) { var d = hedef[p] - cam[p]; if (Math.abs(d) > (p === 's' ? .0005 : .02)) { cam[p] += d * k; hareket = true; } else cam[p] = hedef[p]; });
      uygula();
      /* E · paralaks */
      if (!dar() && !sakin()) { par.x += (parH.x - par.x) * k * 1.4; par.y += (parH.y - par.y) * k * 1.4; K.forEach(function (L, i) { L.setAttribute('transform', 'translate(' + (-par.x * DER[i] * 12).toFixed(2) + ' ' + (-par.y * DER[i] * 7).toFixed(2) + ')'); }); if (Math.abs(parH.x - par.x) > .002 || Math.abs(parH.y - par.y) > .002) hareket = true; }
      /* görevli: nefes, bakış, göz kırpma */
      if (!sakin()) { var nf = Math.sin(t / 900); govde.setAttribute('transform', 'translate(0 ' + (nf * .9).toFixed(2) + ')'); bas.setAttribute('transform', 'translate(0 ' + (nf * 1.2).toFixed(2) + ')'); hareket = true; }
      bakis.x += (bakisH.x - bakis.x) * Math.min(1, k * 2.5); bakis.y += (bakisH.y - bakis.y) * Math.min(1, k * 2.5);
      gozler.setAttribute('transform', 'translate(' + bakis.x.toFixed(2) + ' ' + bakis.y.toFixed(2) + ')');
      if (!kirpZ) kirpZ = t + 2500 + Math.random() * 3500;
      if (t > kirpZ) { svg.classList.add('kirp'); kirpZ = t + 2600 + Math.random() * 3800; setTimeout(function () { svg.classList.remove('kirp'); }, 140); }
      /* C · ağız: konuşma seviyesi */
      var gs = 0;
      if (gKonus) { gs = gSevFn ? gSevFn(t) : -1; if (gs < 0) gs = .35 + .35 * Math.sin(t / 70) * Math.sin(t / 190); if (sakin()) gs = .3; }
      agiz.setAttribute('ry', (1 + Math.max(0, gs) * 7.5).toFixed(2)); agiz.setAttribute('rx', (7.5 - Math.max(0, gs) * 1.6).toFixed(2));
      /* H · aday Acadia ve G · görevlinin tepkileri */
      if (olcer) {
        var s = 0; try { s = olcer.oku(); } catch (e) { s = 0; }
        aSev += (s - aSev) * .5; var konusan = aSev > .07;
        agAc.setAttribute('ry', (1 + (sakin() ? (konusan ? .4 : 0) : Math.min(1, aSev * 1.4)) * 7).toFixed(2)); svg.classList.toggle('konusan', konusan);
        if (!sakin()) {
          var sal = Math.sin(t / 120) * Math.min(1, aSev * 1.6);
          ay.setAttribute('transform', 'rotate(' + (sal * 4).toFixed(2) + ')');
          el1.setAttribute('transform', 'translate(' + (Math.sin(t / 150) * aSev * 6).toFixed(2) + ' ' + (-Math.abs(Math.sin(t / 130)) * aSev * 26).toFixed(2) + ')');
          el2.setAttribute('transform', 'translate(' + (Math.cos(t / 170) * aSev * 6).toFixed(2) + ' ' + (-Math.abs(Math.cos(t / 140)) * aSev * 22).toFixed(2) + ')');
        }
        gecmis.push(Math.min(1, s * 1.5)); if (gecmis.length > 46) gecmis.shift();
        dalgaP.setAttribute('d', 'M602 335 ' + gecmis.map(function (v, i) { return 'L' + (602 + i) + ' ' + (335 - v * 7 * (i % 2 ? 1 : -1)).toFixed(1); }).join(' '));
        if (konusan) { if (!sesBas) sesBas = t; susBas = 0; svg.classList.remove('dusun'); toplamSes += dt; if (cesaret) { cesaret = false; ifade('notr'); }
          if (t - sesBas > 2600 && t - sonSalla > 5200) { sonSalla = t; salla(); }
          if (toplamSes > 9 && t - sonNot > 9000) { sonNot = t; notAl(1300); } }
        else { if (!susBas) susBas = t; sesBas = 0; var sus = (t - susBas) / 1000;
          if (sus > 1.5) { svg.classList.add('dusun'); ab.setAttribute('transform', 'translate(2 -3)'); }
          if (sus > 3 && !cesaret) { cesaret = true; ifade('gul'); bak('aday'); } }
        if (!svg.classList.contains('dusun')) ab.setAttribute('transform', 'translate(1.5 -.8)');
        hareket = true;
      }
      if (gKonus) hareket = true;
      if ((hareket || svg.classList.contains('kirp')) && gorunur && !D.hidden) raf = requestAnimationFrame(dongu);
      else { calisiyor = false; son = 0; }
    }
    function uyan() { if (bitti || raf || !gorunur) return; calisiyor = true; raf = requestAnimationFrame(dongu); }
    /* boşta göz kırpma ve nefes için döngü durgunken de ara ara uyanır */
    var nabiz = setInterval(function () { if (!D.hidden) uyan(); }, 1500);
    var io = W.IntersectionObserver ? new IntersectionObserver(function (e) { gorunur = e[0].isIntersecting; if (gorunur) uyan(); }) : null; if (io) io.observe(kok);
    function gor() { if (!D.hidden) uyan(); } D.addEventListener('visibilitychange', gor);
    /* E · paralaks: fare ya da telefon eğimi (izin isteyen iOS'ta yok) */
    function fare(e) { var r = kok.getBoundingClientRect(); parH.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)); parH.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2)); uyan(); }
    function egim(e) { if (e.gamma == null) return; parH.x = Math.max(-1, Math.min(1, e.gamma / 25)); parH.y = Math.max(-1, Math.min(1, (e.beta - 45) / 25)); uyan(); }
    kok.addEventListener('pointermove', fare); W.addEventListener('deviceorientation', egim);
    svg.classList.toggle('sade', dar());

    /* F · ışık: günün saati; bölümler ilerledikçe huzme kayar */
    var bolumKay = 0;
    function isik() {
      var h = new Date().getHours(), ad = h >= 6 && h < 11 ? 'sabah' : h >= 11 && h < 16 ? 'ogle' : h >= 16 && h < 20 ? 'aksam' : 'gece';
      svg.setAttribute('data-isik', ad);
      var egimD = { sabah: -16, ogle: 2, aksam: 20, gece: 0 }[ad] + bolumKay;
      var ig = $('.so-isik-g'); ig.style.transform = 'skewX(' + egimD + 'deg)';
      var d = new Date(), sa = $('.so-akrep'), dk = $('.so-yelkovan'), sn = $('.so-saniye');
      sa.style.transform = 'rotate(' + ((d.getHours() % 12) * 30 + d.getMinutes() / 2) + 'deg)'; dk.style.transform = 'rotate(' + (d.getMinutes() * 6) + 'deg)'; sn.style.animationDelay = '-' + d.getSeconds() + 's';
      return ad;
    }
    isik();
    var isikT = setInterval(isik, 60000);

    /* I · sahne içi göstergeler */
    function hiz(w) {
      if (!w) { ibre.style.transform = 'rotate(-90deg)'; hizd.textContent = '— w/min'; svg.removeAttribute('data-hiz'); return; }
      var h = Math.max(0, Math.min(1, (w - 50) / 170)); ibre.style.transform = 'rotate(' + (-90 + h * 180).toFixed(1) + 'deg)'; hizd.textContent = w + ' w/min';
      svg.setAttribute('data-hiz', w < 90 ? 'yavas' : w > 165 ? 'hizli' : 'iyi');
    }
    function centik(n) {
      var d = '';
      for (var i = 0; i < n; i++) { var gr = Math.floor(i / 5), j = i % 5, gx = 503 + gr * 22, gy = 338 + gr * .6; d += j < 4 ? 'M' + (gx + j * 4) + ' ' + gy + ' l1 11 ' : 'M' + (gx - 3) + ' ' + (gy + 10) + ' L' + (gx + 16) + ' ' + (gy + 1) + ' '; }
      centikP.setAttribute('d', d);
    }
    function dolgu(soz) {
      if (sakin()) return;
      var b = D.createElementNS(NS, 'g'); b.setAttribute('class', 'so-dg'); b.setAttribute('transform', 'translate(' + (236 + Math.random() * 40).toFixed(0) + ' 392)');
      var w = 12 + String(soz).length * 9;
      b.innerHTML = '<g class="so-dg-ic"><rect x="' + (-w / 2) + '" y="-14" width="' + w + '" height="24" rx="12"/><text y="3" text-anchor="middle">' + esc(soz) + '</text></g>';
      dolgular.appendChild(b); setTimeout(function () { b.remove(); }, 2300);
    }
    /* J · Part 2 */
    function kartGel() {
      var k = $('.so-kart3'); k.classList.remove('cevir', 'dus'); void k.getBoundingClientRect(); k.classList.add('dus'); kamera('kart'); bak('kagit');
      setTimeout(function () { k.classList.add('cevir'); }, sakin() ? 0 : 900);
    }
    function kum(on, p) { svg.classList.toggle('kumda', !!on); if (on) { var u = $('.so-kum-ust'), a = $('.so-kum-alt'); p = Math.max(0, Math.min(1, p || 0)); u.style.transform = 'scaleY(' + (1 - p).toFixed(3) + ')'; a.style.transform = 'scaleY(' + (.08 + p * .92).toFixed(3) + ')'; } }
    function notYaz(t) {
      svg.classList.add('notlu'); var el = $('.so-not-y'), satir = [];
      String(t || '').split(/\n+/).forEach(function (s) { s = s.trim(); while (s.length > 22) { var c = s.lastIndexOf(' ', 22); c = c > 6 ? c : 22; satir.push(s.slice(0, c)); s = s.slice(c).trim(); } if (s) satir.push(s); });
      satir = satir.slice(0, 4);
      el.innerHTML = satir.map(function (s, i) { return '<tspan x="' + (528 + i * .6) + '" dy="' + (i ? 6.4 : 0) + '">' + esc(s) + '</tspan>'; }).join('');
    }
    function kartTemizle() { var k = $('.so-kart3'); k.classList.remove('dus', 'cevir'); svg.classList.remove('notlu', 'kumda'); }
    /* G · bölüm sonu: kâğıdı çevirir; K · geçiş: kamera hafif döner, ışık kayar */
    function kagitCevir() { if (sakin()) return; var k = $('.so-kagit-ust'); k.classList.remove('cevir'); void k.getBoundingClientRect(); k.classList.add('cevir'); bak('kagit'); setTimeout(function () { k.classList.remove('cevir'); centik(0); }, 700); }
    function part(n) {
      bolumKay = (n - 1) * 5; isik();
      if (sakin()) return kamera('genel', true);
      cam.r = -3.2; cam.s = .9; hedef.r = 0; kamera('genel');
    }
    /* K · sınav sonu: kapı açılır, Acadia kalkıp çıkar */
    function cikis(bitince) {
      if (sakin()) return bitince && bitince();
      ifade('gul'); bak('aday'); kamera('kapi'); svg.classList.add('cikiyor');
      setTimeout(function () { svg.classList.add('kapi-acik'); }, 350);
      setTimeout(function () { svg.classList.add('yuruyor'); }, 800);
      setTimeout(function () { if (bitince) bitince(); }, 3000);
    }
    function dur() { bitti = true; cancelAnimationFrame(raf); clearInterval(nabiz); clearInterval(isikT); if (io) io.disconnect(); D.removeEventListener('visibilitychange', gor); W.removeEventListener('deviceorientation', egim); kok.removeEventListener('pointermove', fare); }

    kamera('genel', true); ifade('notr'); bak('aday'); centik(0); hiz(0); uyan();
    return { kamera: kamera, ifade: ifade, bak: bak, durum: durum, konus: konus, dinle: dinle, salla: salla, notAl: notAl, hiz: hiz, centik: centik, dolgu: dolgu, kartGel: kartGel, kum: kum, notYaz: notYaz, kartTemizle: kartTemizle, kagitCevir: kagitCevir, part: part, cikis: cikis, isik: isik, dur: dur, g: g, _kam: function () { return { x: cam.x, y: cam.y, s: cam.s, r: cam.r, hx: hedef.x, hy: hedef.y, hs: hedef.s }; } };
  }

  /* ---------- C · görevlinin sesi ---------- */
  var ses = (function () {
    var AC = null, an = null, buf = null, aktif = null, iptal = 0, mod = null, harita = null, haritaP = null, blob = {}, sinir = 0, sinirVar = false;
    function hazirla() {
      try {
        if (!AC) { var C = W.AudioContext || W.webkitAudioContext; if (C) { AC = new C(); an = AC.createAnalyser(); an.fftSize = 512; an.connect(AC.destination); buf = new Uint8Array(an.fftSize); } }
        if (AC && AC.state === 'suspended') AC.resume();
      } catch (e) { AC = null; an = null; }
    }
    function sb() { try { return W.supabaseClient || supabaseClient; } catch (e) { return W.supabaseClient || null; } }
    /* depo: speaking-gorevli/liste.json { dosya: { '<g.id>-<ozet>': 'ad.mp3' } } → yalnız bu görevlinin dosyaları imzalanır */
    function adresler(g) {
      if (haritaP) return haritaP;
      var c = sb(); if (!c || !c.storage) return (haritaP = Promise.resolve(null));
      var d = c.storage.from('ielts-ses');
      haritaP = (async function () {
        try {
          var r = await d.download('speaking-gorevli/liste.json'); if (r.error || !r.data) return null;
          var l = JSON.parse(await r.data.text()), dosya = (l && l.dosya) || {}, on = g.id + '-', anah = Object.keys(dosya).filter(function (k) { return k.indexOf(on) === 0; });
          if (!anah.length) return null;
          var u = await d.createSignedUrls(anah.map(function (k) { return 'speaking-gorevli/' + dosya[k]; }), 21600); if (u.error || !u.data) return null;
          var out = {}; u.data.forEach(function (x, i) { if (x && x.signedUrl) out[anah[i].slice(on.length)] = x.signedUrl; });
          return Object.keys(out).length ? out : null;
        } catch (e) { return null; }
      })();
      return haritaP;
    }
    /* sınav başında bir kez: Kokoro kayıtları 3 sn içinde hazırsa bütün sınav onlarla, değilse tarayıcı sesiyle */
    function basla(g) {
      hazirla(); iptal++; mod = null; harita = null; haritaP = null;
      var bekle = new Promise(function (ok) { setTimeout(function () { ok(null); }, 3000); });
      return Promise.race([adresler(g), bekle]).then(function (h) { harita = h; mod = h ? 'kokoro' : 'tarayici'; return mod; });
    }
    function seviye() {
      if (!an || !aktif) return -1;
      an.getByteTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i += 2) { var v = (buf[i] - 128) / 128; s += v * v; }
      return Math.min(1, Math.sqrt(s / (buf.length / 2)) * 4.5);
    }
    function yukle(metin) {
      var oz = ozet(metin); if (!harita || !harita[oz]) return Promise.resolve(null);
      if (blob[oz]) return blob[oz];
      blob[oz] = fetch(harita[oz]).then(function (r) { if (!r.ok) throw new Error('ses'); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }).catch(function () { delete blob[oz]; return null; });
      return blob[oz];
    }
    function onYukle(metinler) { if (mod === 'kokoro') (metinler || []).forEach(function (m) { yukle(m); }); }
    function klip(url, ctl, bitti) {
      var a = new Audio(url), bag = null, tamam = false;
      var son = function () { if (tamam) return; tamam = true; aktif = null; if (bag) { try { bag.disconnect(); } catch (e) { /* yok */ } } if (bitti) bitti(); };
      try { if (AC && an) { bag = AC.createMediaElementSource(a); bag.connect(an); } } catch (e) { bag = null; }
      aktif = a; a.onended = son; a.onerror = son;
      if (ctl) ctl.konus(true, bag ? seviye : null);
      var p = a.play(); if (p && p.catch) p.catch(son);
      return a;
    }
    function sesSec(g) {
      var SS = W.speechSynthesis; if (!SS) return null;
      var L = SS.getVoices().filter(function (x) { return /^en-GB/i.test(x.lang); });
      var kadin = /female|libby|sonia|hazel|susan|kate|serena|martha|fiona|moira|tessa|emma|amy/i, erkek = /\bmale|ryan|george|daniel|arthur|oliver|thomas|brian|william/i;
      return L.filter(function (x) { return (g && g.cins === 'k' ? kadin : erkek).test(x.name) && !(g && g.cins === 'k' ? /\bmale/i : kadin).test(x.name.replace(/female/i, '')); })[0] || L[0] || null;
    }
    function tts(metin, g, ctl, bitti) {
      var SS = W.speechSynthesis;
      if (!SS || !W.SpeechSynthesisUtterance) { if (ctl) ctl.konus(true, null); return setTimeout(function () { if (ctl) ctl.konus(false); bitti(); }, 400 + metin.length * 25); }
      try { SS.cancel(); } catch (e) { /* yok */ }
      var u = new SpeechSynthesisUtterance(metin); u.lang = 'en-GB'; u.rate = .95; var v = sesSec(g); if (v) u.voice = v;
      sinir = 0; sinirVar = false;
      var t0 = performance.now(), tamam = false, guv = setTimeout(function () { son(); }, 3000 + metin.length * 90);
      function son() { if (tamam) return; tamam = true; clearTimeout(guv); if (ctl) ctl.konus(false); bitti(); }
      u.onboundary = function () { sinirVar = true; sinir = performance.now(); };
      u.onend = u.onerror = son;
      if (ctl) ctl.konus(true, function (t) { var n = performance.now(); if (!sinirVar) return n - t0 > 500 ? -1 : 0; var d = n - sinir; return d < 260 ? Math.max(.15, 1 - d / 260) * (.75 + .25 * Math.sin(n / 45)) : .05; });
      try { SS.speak(u); } catch (e) { son(); }
    }
    /* metinler sırayla; her biri Kokoro kaydı (varsa) ya da tarayıcı sesi */
    function soyle(metinler, g, ctl, bitti) {
      var no = ++iptal, L = [].concat(metinler).filter(Boolean), i = 0;
      L.forEach(function (m) { yukle(m); });
      (function sonraki() {
        if (no !== iptal) return;
        if (i >= L.length) { if (ctl) ctl.konus(false); if (bitti) bitti(); return; }
        var m = L[i++];
        if (mod === 'kokoro') yukle(m).then(function (u) { if (no !== iptal) return; if (u) klip(u, ctl, function () { if (ctl) ctl.konus(false); setTimeout(sonraki, 180); }); else tts(m, g, ctl, function () { setTimeout(sonraki, 120); }); });
        else tts(m, g, ctl, function () { setTimeout(sonraki, 120); });
      })();
    }
    function dur() { iptal++; if (aktif) { try { aktif.pause(); } catch (e) { /* yok */ } aktif = null; } try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) { /* yok */ } }
    return { hazirla: hazirla, basla: basla, soyle: soyle, onYukle: onYukle, dur: dur, seviye: seviye, mod: function () { return mod; }, sesSec: sesSec };
  })();

  SP.GOREVLI = GOREVLI; SP.gorevliSec = gorevliSec; SP.CUMLE = CUMLE; SP.ozet = ozet; SP.satirlar = satirlar;
  SP.sahne = sahne; SP.sahneKur = sahneKur; SP.KAM = KAM; SP.ses = ses;
})();
