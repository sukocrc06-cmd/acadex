/* ==========================================================================
   ACADEX DENTİS LAB · klinik odası (labs/dentis/dn-klinik.js), 04.12.2026
   Ana ekran: canlı bir diş kliniği. Her nesne bir modül kapısıdır (data-git):
   lamba → diş anatomisi, koltuk → vaka, tepsi → asistan/tepsi, otoklav → asistan/steril,
   materyal tezgâhı → asistan/materyal, ekran → radyoloji, tahta → DUS, kitaplık → kütüphane.
   Ortam canlandırmaları CSS'te (index.html .kl-*); saat gerçek saati gösterir.
   Hareket azaltılınca canlandırmalar durur, kapılar aynı çalışır.
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, saatT = 0;

  /* kapı: tıklanabilir grup + parıltı çerçevesi + etiket */
  var kapi = function (git, ad, kutu, ic, etkY) {
    var x = kutu[0], y = kutu[1], w = kutu[2], h = kutu[3], ew = ad.length * 8.2 + 28, ex = x + w / 2 - ew / 2, ey = (etkY != null ? etkY : y - 34);
    return '<g class="kl-hs" tabindex="0" role="button" aria-label="' + X(ad) + '" data-git="' + git + '">' +
      '<rect class="kl-glow" x="' + (x - 8) + '" y="' + (y - 8) + '" width="' + (w + 16) + '" height="' + (h + 16) + '" rx="18" fill="rgba(31,158,146,.08)" stroke="#1F9E92" stroke-width="3" stroke-dasharray="8 6"/>' +
      ic +
      '<g class="kl-etk"><rect x="' + ex + '" y="' + ey + '" width="' + ew + '" height="26" rx="13" fill="#0D1838"/><text x="' + (ex + ew / 2) + '" y="' + (ey + 17.5) + '" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-weight="700" font-size="13" fill="#fff">' + X(ad) + '</text></g>' +
      '</g>';
  };

  var sahne = function () {
    var kitaplar = V.KITAP.map(function (k, i) {
      var raf = i < 5 ? 0 : i < 10 ? 1 : 2, j = i < 5 ? i : i < 10 ? i - 5 : i - 10;
      var bx = 1018 + j * 27 + (raf === 2 ? 8 : 0), by = [262, 342, 422][raf], bh = 62 - (i % 3) * 6;
      return '<g class="kl-kitap"><rect x="' + bx + '" y="' + (by + 66 - bh) + '" width="22" height="' + bh + '" rx="3" fill="' + k.renk + '" stroke="#0D1838" stroke-width="2"/><rect x="' + (bx + 4) + '" y="' + (by + 72 - bh) + '" width="14" height="4" rx="1" fill="#fff" opacity=".7"/></g>';
    }).join('');
    return '<svg viewBox="0 0 1200 640" role="img" aria-label="Dentis Lab klinik odası: hasta koltuğu, operasyon lambası, alet tepsisi, otoklav, röntgen ekranı, DUS tahtası, kitaplık ve maskot Mine">' +
      '<defs>' +
      '<linearGradient id="kl-duvar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF7F4"/><stop offset="1" stop-color="#D3EDE8"/></linearGradient>' +
      '<linearGradient id="kl-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD0F2"/><stop offset="1" stop-color="#DDF0FB"/></linearGradient>' +
      '<linearGradient id="kl-isik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6C9" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="kl-zemin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6D6DD"/><stop offset="1" stop-color="#AFC2CC"/></linearGradient>' +
      '<linearGradient id="kl-ekran" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16233F"/><stop offset="1" stop-color="#0A1226"/></linearGradient>' +
      '<linearGradient id="kl-koltuk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3FBFB0"/><stop offset="1" stop-color="#1F9E92"/></linearGradient>' +
      '<clipPath id="kl-pencere"><rect x="76" y="66" width="218" height="178" rx="6"/></clipPath>' +
      '<clipPath id="kl-ekranc"><rect x="874" y="86" width="222" height="128" rx="6"/></clipPath>' +
      '</defs>' +
      /* duvar, fayans, zemin */
      '<rect width="1200" height="640" fill="url(#kl-duvar)"/>' +
      '<rect y="380" width="1200" height="140" fill="#F7FBFA"/>' +
      '<g stroke="#D3E6E2" stroke-width="2">' + (function () { var s = ''; for (var x = 0; x <= 1200; x += 40) s += '<path d="M' + x + ' 380V520"/>'; for (var y = 400; y < 520; y += 20) s += '<path d="M0 ' + y + 'H1200"/>'; return s; })() + '</g>' +
      '<rect y="376" width="1200" height="8" fill="#1F9E92" opacity=".8"/>' +
      '<rect y="520" width="1200" height="120" fill="url(#kl-zemin)"/>' +
      '<g stroke="#9FB3BE" stroke-width="2" opacity=".7"><path d="M0 560H1200M0 604H1200"/><path d="M200 520L120 640M420 520L380 640M640 520L640 640M860 520L900 640M1080 520L1160 640"/></g>' +
      /* pencere */
      '<rect x="66" y="56" width="238" height="198" rx="10" fill="#fff" stroke="#0D1838" stroke-width="4"/>' +
      '<g clip-path="url(#kl-pencere)"><rect x="76" y="66" width="218" height="178" fill="url(#kl-gok)"/><circle cx="246" cy="104" r="22" fill="#F7C948"/>' +
      '<g class="kl-bulut" fill="#fff"><ellipse cx="120" cy="110" rx="34" ry="12"/><ellipse cx="140" cy="102" rx="22" ry="12"/></g>' +
      '<g class="kl-bulut b2" fill="#fff" opacity=".85"><ellipse cx="60" cy="150" rx="28" ry="10"/><ellipse cx="78" cy="143" rx="18" ry="10"/></g>' +
      '<path d="M76 244 C110 200 150 214 176 192 C200 206 240 196 294 226 V244Z" fill="#7CC59A"/><path d="M76 244 C120 222 180 230 294 238 V244Z" fill="#5BAE7E"/></g>' +
      '<path d="M185 66V244M76 156H294" stroke="#fff" stroke-width="6"/><path d="M185 66V244M76 156H294" stroke="#0D1838" stroke-width="1.5" opacity=".25"/>' +
      '<rect x="58" y="248" width="254" height="12" rx="4" fill="#fff" stroke="#0D1838" stroke-width="3"/>' +
      /* saat */
      '<g transform="translate(398 104)"><circle r="36" fill="#fff" stroke="#0D1838" stroke-width="4"/>' + (function () { var s = ''; for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; s += '<path d="M' + (Math.sin(a) * 27).toFixed(1) + ' ' + (-Math.cos(a) * 27).toFixed(1) + 'L' + (Math.sin(a) * 31).toFixed(1) + ' ' + (-Math.cos(a) * 31).toFixed(1) + '" stroke="#0D1838" stroke-width="' + (i % 3 ? 2 : 3.5) + '" stroke-linecap="round"/>'; } return s; })() +
      '<path class="kl-akrep" d="M0 0V-16" stroke="#0D1838" stroke-width="4.5" stroke-linecap="round"/><path class="kl-yelkovan" d="M0 0V-25" stroke="#1F9E92" stroke-width="3" stroke-linecap="round"/><circle r="3.5" fill="#0D1838"/></g>' +
      /* DUS tahtası */
      kapi('dus', 'DUS ve sınav', [632, 58, 186, 150],
        '<rect x="632" y="58" width="186" height="150" rx="8" fill="#2E5D50" stroke="#7A5230" stroke-width="8"/>' +
        '<text x="650" y="92" font-family="Caveat,cursive" font-size="28" font-weight="700" fill="#F4F1E8">DUS</text>' +
        '<text x="708" y="92" font-family="Caveat,cursive" font-size="16" fill="#F7C948">40 + 80 = 120</text>' +
        '<path class="kl-tebesir" d="M650 116 C670 110 690 122 710 114 S750 110 770 118" stroke="#F4F1E8" stroke-width="3" fill="none" stroke-dasharray="120" stroke-linecap="round"/>' +
        '<g font-family="Caveat,cursive" font-size="17" fill="#DDEEE8"><text x="650" y="148">✓ endo</text><text x="710" y="148">✓ perio</text><text x="650" y="172">○ cerrahi</text><text x="730" y="172">○ radyo</text></g>' +
        '<rect x="786" y="128" width="26" height="22" rx="2" fill="#F7C948" transform="rotate(6 799 139)"/><rect x="760" y="196" width="40" height="8" rx="3" fill="#7A5230"/>') +
      /* röntgen ekranı */
      kapi('radyo', 'Radyoloji', [866, 78, 238, 144],
        '<rect x="866" y="78" width="238" height="144" rx="10" fill="#1A2440" stroke="#0D1838" stroke-width="4"/>' +
        '<g clip-path="url(#kl-ekranc)"><rect x="874" y="86" width="222" height="128" fill="url(#kl-ekran)"/>' +
        '<path d="M900 150 Q985 106 1070 150" stroke="#C9D3DC" stroke-width="2" fill="none" opacity=".3"/>' +
        (function () { var s = ''; for (var i = 0; i < 14; i++) { var t = i / 13, x = 902 + t * 166, yu = 128 + Math.pow(t - .5, 2) * 70, w = i > 4 && i < 9 ? 8 : 10; s += '<rect x="' + (x - w / 2) + '" y="' + (yu - 18) + '" width="' + w + '" height="20" rx="3" fill="#E7EDF3" opacity=".85"/><rect x="' + (x - w / 2) + '" y="' + (yu + 14) + '" width="' + w + '" height="20" rx="3" fill="#E7EDF3" opacity=".8"/><rect x="' + (x - 1.3) + '" y="' + (yu - 12) + '" width="2.6" height="10" fill="#1A2440" opacity=".6"/>'; } return s; })() +
        '<rect x="1046" y="172" width="16" height="12" rx="3" fill="#E7EDF3" transform="rotate(-38 1054 178)" opacity=".9"/>' +
        '<rect class="kl-tara" x="874" y="86" width="12" height="128" fill="#7FD8F0" opacity=".18"/></g>' +
        '<rect x="972" y="222" width="26" height="22" fill="#8796A6"/><rect x="948" y="242" width="74" height="8" rx="4" fill="#8796A6"/>') +
      /* kitaplık */
      kapi('kutuphane', 'Kütüphane', [1004, 252, 176, 256],
        '<rect x="1004" y="252" width="176" height="256" rx="6" fill="#B48354" stroke="#0D1838" stroke-width="4"/>' +
        '<g fill="#7A5230"><rect x="1010" y="328" width="164" height="10"/><rect x="1010" y="408" width="164" height="10"/><rect x="1010" y="488" width="164" height="10"/></g>' +
        kitaplar +
        '<g class="kl-bitki"><rect x="1132" y="226" width="30" height="28" rx="4" fill="#E8735A" stroke="#0D1838" stroke-width="3"/><path d="M1147 228 C1130 206 1132 192 1140 186 M1147 228 C1150 200 1162 190 1170 192 M1147 228 C1144 210 1150 196 1154 184" stroke="#3E8E5B" stroke-width="7" fill="none" stroke-linecap="round"/></g>', 214) +
      /* dolap ve tezgâh */
      '<rect x="630" y="330" width="360" height="190" rx="8" fill="#FFFFFF" stroke="#0D1838" stroke-width="4"/>' +
      '<rect x="620" y="320" width="380" height="16" rx="5" fill="#C9D3DC" stroke="#0D1838" stroke-width="3"/>' +
      '<g stroke="#0D1838" stroke-width="2.5" fill="none"><path d="M750 340V514M870 340V514"/><path d="M640 424H984"/></g>' +
      '<g fill="#8796A6"><rect x="684" y="372" width="30" height="6" rx="3"/><rect x="796" y="372" width="30" height="6" rx="3"/><rect x="916" y="372" width="30" height="6" rx="3"/><rect x="684" y="462" width="30" height="6" rx="3"/><rect x="796" y="462" width="30" height="6" rx="3"/><rect x="916" y="462" width="30" height="6" rx="3"/></g>' +
      /* otoklav */
      kapi('asistan:steril', 'Sterilizasyon', [662, 236, 160, 84],
        '<rect x="662" y="236" width="160" height="84" rx="12" fill="#EEF2F5" stroke="#0D1838" stroke-width="4"/>' +
        '<circle cx="712" cy="278" r="28" fill="#C9D3DC" stroke="#0D1838" stroke-width="3"/><circle cx="712" cy="278" r="18" fill="#9FB0BF"/>' +
        '<circle class="kl-halka" cx="712" cy="278" r="23" fill="none" stroke="#1F9E92" stroke-width="4" stroke-dasharray="30 115" stroke-linecap="round"/>' +
        '<rect x="752" y="256" width="56" height="24" rx="4" fill="#0D1838"/><text x="780" y="273" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="13" fill="#7FF0C8">134°C</text>' +
        '<circle class="kl-led" cx="764" cy="298" r="5" fill="#2FD07A"/><circle cx="782" cy="298" r="5" fill="#F7C948"/><circle cx="800" cy="298" r="5" fill="#C9D3DC"/>' +
        '<g class="kl-buhar" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"><path d="M690 230 q-6 -8 0 -16"/><path d="M712 230 q6 -8 0 -16"/><path d="M734 230 q-6 -8 0 -16"/></g>') +
      /* materyal tezgâhı */
      kapi('asistan:materyal', 'Materyal karıştırma', [848, 258, 126, 62],
        '<path d="M856 300 h56 l-6 18 h-44z" fill="#F6C8D7" stroke="#0D1838" stroke-width="3"/><ellipse cx="884" cy="300" rx="28" ry="7" fill="#E9A3BF" stroke="#0D1838" stroke-width="3"/>' +
        '<path d="M896 288 l26 -24" stroke="#8796A6" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="930" y="270" width="18" height="48" rx="4" fill="#BFE6D8" stroke="#0D1838" stroke-width="2.5"/><rect x="952" y="282" width="16" height="36" rx="4" fill="#F7E3A1" stroke="#0D1838" stroke-width="2.5"/><rect x="930" y="266" width="18" height="8" rx="2" fill="#1F9E92"/>') +
      /* hasta koltuğu + tükürük ünitesi */
      kapi('tedavi', '3B tedavi: hasta koltukta', [250, 286, 380, 262],
        '<ellipse cx="430" cy="560" rx="150" ry="16" fill="#0D1838" opacity=".12"/>' +
        '<rect x="400" y="470" width="44" height="80" rx="10" fill="#C9D3DC" stroke="#0D1838" stroke-width="4"/><rect x="340" y="540" width="170" height="18" rx="9" fill="#8796A6" stroke="#0D1838" stroke-width="3"/>' +
        '<g class="kl-koltuk-sirt"><path d="M262 330 C258 312 272 300 290 304 L392 412 C400 424 392 438 376 436 L306 430 Z" fill="url(#kl-koltuk)" stroke="#0D1838" stroke-width="4" stroke-linejoin="round"/>' +
        '<rect x="246" y="296" width="54" height="30" rx="14" fill="url(#kl-koltuk)" stroke="#0D1838" stroke-width="4" transform="rotate(-40 273 311)"/></g>' +
        '<path d="M330 436 L540 436 C556 436 560 452 548 460 L506 478 L340 478 C326 478 320 444 330 436 Z" fill="url(#kl-koltuk)" stroke="#0D1838" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M520 470 L590 510 L600 528" stroke="#0D1838" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M548 462 C572 466 594 484 604 508 L610 530 L588 534 L578 512 C570 496 556 484 540 478 Z" fill="url(#kl-koltuk)" stroke="#0D1838" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M300 420 h70" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>' +
        '<rect x="560" y="346" width="14" height="124" fill="#C9D3DC" stroke="#0D1838" stroke-width="3"/><path d="M548 346 C548 326 600 326 600 346 Z" fill="#EEF2F5" stroke="#0D1838" stroke-width="3"/><ellipse cx="574" cy="340" rx="18" ry="5" fill="#CFE3F7"/><rect x="586" y="320" width="12" height="16" rx="2" fill="#F7E3A1" stroke="#0D1838" stroke-width="2"/>') +
      /* tepsi kolu */
      kapi('asistan:tepsi', 'Alet tepsisi', [488, 226, 160, 52],
        '<path d="M588 270 L606 330" stroke="#8796A6" stroke-width="8" stroke-linecap="round"/>' +
        '<rect x="488" y="258" width="160" height="16" rx="5" fill="#C9D3DC" stroke="#0D1838" stroke-width="3"/>' +
        '<g class="kl-tepsi-alet"><path d="M502 256 l40 -16" stroke="#0D1838" stroke-width="3" stroke-linecap="round"/><circle cx="546" cy="238" r="7" fill="#CFE3F7" stroke="#0D1838" stroke-width="2.5"/></g>' +
        '<g class="kl-tepsi-alet" style="animation-delay:.08s"><path d="M560 256 l44 -10 l6 -6" stroke="#0D1838" stroke-width="3" fill="none" stroke-linecap="round"/></g>' +
        '<g class="kl-tepsi-alet" style="animation-delay:.16s"><path d="M608 256 l30 -14 M608 252 l30 -6" stroke="#8796A6" stroke-width="3" stroke-linecap="round"/></g>') +
      /* lamba */
      kapi('anatomi', 'Diş anatomisi', [420, 136, 120, 74],
        '<path class="kl-isin" d="M452 196 L506 196 L340 330 L262 312 Z" fill="url(#kl-isik)"/>' +
        '<g class="kl-lamba-kol"><path d="M520 0 V60 L486 96 L478 150" stroke="#C9D3DC" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M520 0 V60 L486 96 L478 150" stroke="#0D1838" stroke-width="2" fill="none" opacity=".3"/>' +
        '<circle cx="486" cy="96" r="9" fill="#8796A6" stroke="#0D1838" stroke-width="3"/>' +
        '<path d="M430 150 h96 c8 0 12 6 10 14 l-12 34 c-2 6 -6 8 -12 8 h-68 c-6 0 -10 -2 -12 -8 l-12 -34 c-2 -8 2 -14 10 -14z" fill="#EEF2F5" stroke="#0D1838" stroke-width="4"/>' +
        '<ellipse cx="478" cy="198" rx="40" ry="7" fill="#FFF6C9" stroke="#0D1838" stroke-width="2.5"/></g>') +
      /* bitki */
      '<g class="kl-bitki"><path d="M48 560 h56 l-8 -64 h-40z" fill="#F7F3EA" stroke="#0D1838" stroke-width="4"/><path d="M76 498 C56 470 50 440 60 420 M76 498 C78 460 90 436 104 426 M76 498 C70 470 74 446 82 430 M76 498 C94 480 112 476 120 470" stroke="#3E8E5B" stroke-width="10" fill="none" stroke-linecap="round"/></g>' +
      /* Mine */
      '<g class="kl-hs" tabindex="0" role="button" aria-label="Mine: ipucu" data-git="mine">' +
      '<rect class="kl-glow" x="130" y="404" width="124" height="150" rx="18" fill="rgba(31,158,146,.08)" stroke="#1F9E92" stroke-width="3" stroke-dasharray="8 6"/>' +
      '<g transform="translate(150 422) scale(1.4)">' + C.mine(60, { salla: true, ayna: true }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>' +
      '<g class="kl-etk"><rect x="118" y="364" width="150" height="30" rx="15" fill="#fff" stroke="#0D1838" stroke-width="2.5"/><text x="193" y="384" text-anchor="middle" font-family="Caveat,cursive" font-weight="700" font-size="19" fill="#0D1838">bir nesneye dokun!</text></g></g>' +
      '</svg>';
  };

  var KART = [
    { git: 'anatomi', ad: 'Diş anatomisi', d: 'Odontogram, FDI numaralama, kesit katmanları, morfoloji ve sürme takvimi.', toplam: 3, renk: '#F7C948', ik: '<path d="M10 12c3-2 6 0 9 1 3-1 6-3 9-1 3 3 1 9 0 13-1 5-1 11-4 11-2 0-2-7-5-7s-3 7-5 7c-3 0-3-6-4-11-1-4-3-10 0-13z" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4"/>' },
    { git: 'asistan', ad: 'Asistan istasyonu', d: 'Tepsi hazırla, dört el, sterilizasyon, materyal karıştırma, hasta kabulü.', toplam: 5, renk: '#F28B8B', ik: '<rect x="6" y="26" width="32" height="8" rx="2" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4"/><path d="M12 26l3-14M20 26V9M28 26l-2-15M34 26l-3-11" stroke="#0D1838" stroke-width="2.4" stroke-linecap="round"/>' },
    { git: 'vaka', ad: 'Vaka ve prosedür', d: 'Sanal hasta: şikâyet, muayene, röntgen, tanı, tedavi. Adım adım prosedür animasyonları.', toplam: 12, renk: '#5B3FA0', ik: '<circle cx="22" cy="12" r="6" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4"/><path d="M8 38c2-11 7-16 14-16s12 5 14 16" fill="#E3D8F4" stroke="#0D1838" stroke-width="2.4"/>' },
    { git: 'tedavi', ad: '3B tedavi · Klinik günü', d: 'Fantom kafada gerçek 3B: çürüğü frezle temizle, doldur, kanalı şekillendir, dişi çek. Puanı ölçüm verir.', toplam: 7, renk: '#E4676B', ik: '<path d="M10 12c3-2 6 0 9 1 3-1 6-3 9-1 3 3 1 9 0 13-1 5-1 11-4 11-2 0-2-7-5-7s-3 7-5 7c-3 0-3-6-4-11-1-4-3-10 0-13z" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4"/><path d="M30 4l6 6-9 9" stroke="#E4676B" stroke-width="3" stroke-linecap="round"/>' },
    { git: 'radyo', ad: 'Radyoloji', d: 'Filmde bulguyu bul, opak/lüsent ayır, açı hatalarını gör.', toplam: 3, renk: '#2E64B8', ik: '<rect x="5" y="8" width="34" height="26" rx="4" fill="#16233F" stroke="#0D1838" stroke-width="2.4"/><path d="M11 26c2-6 4-9 6-9s2 5 5 5 2-5 5-5 4 4 6 9" stroke="#E7EDF3" stroke-width="2.4" fill="none"/>' },
    { git: 'dus', ad: 'DUS ve sınav', d: 'DUS dağılımına göre özgün sorular, açıklamalar, deneme.', toplam: 17, renk: '#B4474A', ik: '<path d="M9 6h20l6 6v26H9z" fill="#fff" stroke="#0D1838" stroke-width="2.4"/><path d="M14 18h16M14 24h16M14 30h10" stroke="#B4474A" stroke-width="2.4" stroke-linecap="round"/>' },
    { git: 'kutuphane', ad: 'Kütüphane', d: 'Ücretsiz ve açık lisanslı diş hekimliği kaynakları.', toplam: V.KITAP.length, renk: '#0F6E66', ik: '<rect x="7" y="8" width="8" height="30" rx="1.5" fill="#1F9E92" stroke="#0D1838" stroke-width="2.4"/><rect x="17" y="8" width="8" height="30" rx="1.5" fill="#F28B8B" stroke="#0D1838" stroke-width="2.4"/><path d="M28 10l7-2 5 28-7 2z" fill="#F7C948" stroke="#0D1838" stroke-width="2.4"/>' }
  ];
  var SOZ = {
    dt: ['DUÇEP’in sekiz anabilim dalı bu odada: lambadan başla, dişleri tanı.', 'Bugün bir sanal hastaya tanı koymaya ne dersin? Koltuğa dokun.', 'DUS tahtasında her dersten soru var; yanlışlarının açıklamasını oku.'],
    as: ['Asistanın günü tepsiyle başlar: tepsiye dokun, işleme göre aletleri diz.', 'Otoklavda bir döngü izle: ıslak paket neden steril sayılmaz?', 'Hasta kabulünde anamnezden kırmızı bayrakları yakala.']
  };

  var tazele = function () {
    if (!el) return;
    KART.forEach(function (k) { var b = el.querySelector('[data-kart="' + k.git + '"] .bar i'); if (b) b.style.width = C.modulYuzde(k.git, k.toplam) + '%'; });
  };
  var saat = function () {
    if (!el) return; var d = new Date(), h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes();
    var a = el.querySelector('.kl-akrep'), y = el.querySelector('.kl-yelkovan');
    if (a) a.setAttribute('transform', 'rotate(' + (h * 30).toFixed(1) + ')'); if (y) y.setAttribute('transform', 'rotate(' + (m * 6) + ')');
  };
  var git = function (g) {
    if (g === 'mine') { var l = SOZ[C.seviye()]; C.toast(l[Math.floor(Math.random() * l.length)]); return; }
    C.setTab(g);
  };

  DN.st.klinik = {
    init: function (e) {
      el = e;
      var sv = C.seviye();
      el.innerHTML = '<div class="kl-ust"><div><span class="k">Acadex MedLab · diş hekimliği</span><h1>Dentis Lab</h1><p>Klinikte bir nesneye dokun; her biri bir istasyonun kapısı.</p></div>' +
        '<div data-kl-mine>' + C.mineDer(SOZ[sv][0]) + '</div></div>' +
        '<div class="kl-sahne">' + sahne() + '</div>' +
        '<div class="kl-alt">' + KART.map(function (k) {
          return '<button type="button" class="kl-kart" data-kart="' + k.git + '" data-tab-git="' + k.git + '"><svg viewBox="0 0 44 44" aria-hidden="true">' + k.ik + '</svg><div><b>' + X(k.ad) + '</b><span>' + X(k.d) + '</span><div class="bar" aria-hidden="true"><i style="width:0%;background:' + k.renk + '"></i></div></div></button>';
        }).join('') + '</div>';
      el.querySelectorAll('.kl-hs').forEach(function (h) {
        h.addEventListener('click', function () { git(h.getAttribute('data-git')); });
        h.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); git(h.getAttribute('data-git')); } });
      });
      saat(); clearInterval(saatT); saatT = setInterval(saat, 15000);
      tazele();
    },
    show: function () { tazele(); saat(); },
    tazele: tazele,
    seviye: function (s) { var m = el && el.querySelector('[data-kl-mine]'); if (m) m.innerHTML = C.mineDer(SOZ[s][0]); },
    ctx: function () { return { sel: { key: 'dentis.klinik', title: 'Klinik odası', la: 'Dentis Lab', rows: [], about: 'öğrenci Dentis Lab ana ekranında; istasyon seçiyor.' } }; }
  };
})();
