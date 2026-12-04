/* ==========================================================================
   ACADEX FARMAKOPE · mekanizma tiyatrosu ve ADME yolculuğu (labs/farmakope/fk-mekanizma.js)
   Her ilaç sınıfının "tip" alanı bir sahne şablonu seçer (blok, agonist, enzim, kanal,
   kanalAc, tasiyici, duvar, ribozom, dna, antikor, nukleer, mikrotubul, pihti, fiziksel).
   Sahne SVG + CSS animasyonudur; perde açılır, ilaç hedefe gelir, sonuç yazılır.
   ADME: ilacın pk alanından (yol; metabolizma; atılım; t½) adım adım yolculuk.
   ========================================================================== */
(function (W) {
  'use strict';
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kisa = function (t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  var hex = function (r) { var p = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  /* ilaç molekülü: renkli altıgen + kısa ad */
  var ilacG = function (x, y, renk, ad, sinif, r) {
    r = r || 17;
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + (sinif || 't-ilac') + '"><polygon points="' + hex(r) + '" fill="' + renk + '" stroke="#FFF7E6" stroke-width="2.5"/><circle r="' + (r * 0.35) + '" fill="#FFF7E6" opacity=".55"/>' +
      (ad ? '<text y="' + (r + 15) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#FFF7E6">' + X(kisa(ad, 18)) + '</text>' : '') + '</g></g>';
  };
  var zar = function (y) { /* fosfolipit çift tabaka */
    var s = '<g class="zar"><rect x="0" y="' + y + '" width="640" height="26" fill="#E7B98A" opacity=".18"/>';
    for (var x = 8; x < 640; x += 16) s += '<circle cx="' + x + '" cy="' + (y + 3) + '" r="6" fill="#E2C27A"/><circle cx="' + x + '" cy="' + (y + 23) + '" r="6" fill="#E2C27A"/><path d="M' + (x - 2) + ' ' + (y + 8) + 'v10M' + (x + 2) + ' ' + (y + 8) + 'v10" stroke="#C9A35E" stroke-width="1.4"/>';
    return s + '</g>';
  };
  var etiket = function (x, y, t, cls, renk, anchor) { return '<text x="' + x + '" y="' + y + '" class="' + (cls || 't-u') + '" fill="' + (renk || '#F4EAD5') + '" font-size="13" font-weight="600" text-anchor="' + (anchor || 'start') + '">' + X(t) + '</text>'; };
  var alt = function (t) { return '<g class="t-sonuc"><rect x="0" y="292" width="640" height="28" fill="rgba(0,0,0,.55)"/><text x="320" y="311" text-anchor="middle" fill="#E2C27A" font-size="14" font-weight="700">→ ' + X(kisa(t, 84)) + '</text></g>'; };
  var ust = function (s) { return '<text x="14" y="44" fill="#C9B48A" font-size="11" font-family="JetBrains Mono,monospace" letter-spacing="1.5">HEDEF</text><text x="14" y="62" fill="#F4EAD5" font-size="14" font-weight="700">' + X(kisa(s.hedef, 58)) + '</text>'; };
  var reseptor = function (x, y) { return '<path d="M' + (x - 34) + ' ' + (y + 52) + 'V' + (y - 8) + 'q0-14 14-14h6v34h28v-34h6q14 0 14 14V' + (y + 52) + '" fill="#6FA8DC" stroke="#CFE3F7" stroke-width="2"/><path d="M' + (x - 20) + ' ' + (y + 52) + 'v40M' + (x + 20) + ' ' + (y + 52) + 'v40" stroke="#6FA8DC" stroke-width="10" stroke-linecap="round"/>'; };
  var dogalG = function (x, y, ad, sinif) { return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + sinif + '"><circle r="13" fill="#F2D27A" stroke="#FFF7E6" stroke-width="2"/><text y="-19" text-anchor="middle" font-size="11.5" fill="#F2D27A" font-weight="700">' + X(kisa(ad, 26)) + '</text></g></g>'; };

  var SAHNE = {
    blok: function (s, d, c) {
      return zar(208) + reseptor(320, 166) + ilacG(320, 150, c, d.ad) + dogalG(320, 132, s.dogal, 't-dogal') +
        '<g class="t-sonuc"><text x="320" y="262" text-anchor="middle" font-size="26" fill="#E5544A" font-weight="800">✕</text><text x="320" y="282" text-anchor="middle" font-size="12" fill="#F4B8B0">sinyal yok</text></g>' + alt(s.sonuc);
    },
    agonist: function (s, d, c) {
      return zar(208) + reseptor(320, 166) + ilacG(320, 150, c, d.ad) +
        '<circle class="t-dalga" cx="320" cy="262" r="18" fill="none" stroke="#9CE2C3" stroke-width="3"/><circle class="t-dalga" style="animation-delay:3s" cx="320" cy="262" r="18" fill="none" stroke="#9CE2C3" stroke-width="3"/>' +
        '<g class="t-sonuc"><path d="M360 262h70" stroke="#9CE2C3" stroke-width="3" marker-end="url(#ok)"/><text x="438" y="266" font-size="12.5" fill="#9CE2C3" font-weight="700">sinyal açık</text></g>' + alt(s.sonuc);
    },
    enzim: function (s, d, c) {
      var sub = '', ur = '';
      for (var i = 0; i < 3; i++) {
        sub += '<rect class="e-sub" style="animation-delay:' + (i * 0.6) + 's" x="80" y="160" width="18" height="18" rx="3" fill="#F2D27A"/>';
        ur += '<circle class="e-ur" style="animation-delay:' + (0.5 + i * 0.6) + 's" cx="396" cy="169" r="9" fill="#9CE2C3"/>';
      }
      var yig = ''; for (var j = 0; j < 5; j++) yig += '<rect x="' + (150 + j * 4) + '" y="' + (180 - j * 20) + '" width="18" height="18" rx="3" fill="#F2D27A"/>';
      return '<style>.e-sub{animation:e-sub 1.8s linear 2 both}.e-ur{animation:e-ur 1.8s linear 2 both}@keyframes e-sub{0%{transform:translateX(0);opacity:0}15%{opacity:1}100%{transform:translateX(196px);opacity:.2}}@keyframes e-ur{0%{opacity:0}20%{opacity:1}100%{transform:translateX(200px);opacity:0}}</style>' +
        '<path d="M60 190H600" stroke="#5C4632" stroke-width="5" stroke-dasharray="14 8"/>' + sub + ur +
        '<path d="M330 169L286 142A52 52 0 1 1 286 196Z" fill="#7FB3A4" stroke="#D6EFE6" stroke-width="2.5"/>' +
        etiket(340, 248, 'enzim', 't-u', '#D6EFE6', 'middle') + etiket(380, 112, s.dogal, 't-u', '#F2D27A') +
        ilacG(306, 169, c, d.ad, 't-ilac', 14) + '<g class="t-sonuc">' + yig + '<text x="130" y="226" font-size="12" fill="#F2D27A">substrat birikir</text></g>' + alt(s.sonuc);
    },
    kanal: function (s, d, c) {
      var a = '', b = '';
      for (var i = 0; i < 6; i++) {
        a += '<circle class="t-akis" style="animation-iteration-count:1.5;animation-delay:' + (i * 0.25) + 's" cx="' + (314 + (i % 2) * 12) + '" cy="200" r="6" fill="#F2D27A"/>';
        b += '<circle class="t-sek" style="animation-delay:' + (2.4 + i * 0.25) + 's" cx="' + (296 + (i % 3) * 22) + '" cy="180" r="6" fill="#F2D27A"/>';
      }
      return zar(208) + a + b + '<rect x="286" y="190" width="18" height="62" rx="6" fill="#6FA8DC"/><rect x="336" y="190" width="18" height="62" rx="6" fill="#6FA8DC"/>' +
        etiket(370, 228, s.dogal + ' akışı', 't-u', '#F2D27A') + ilacG(320, 196, c, d.ad, 't-ilac', 15) + alt(s.sonuc);
    },
    kanalAc: function (s, d, c) {
      var a = '', b = '';
      for (var i = 0; i < 3; i++) a += '<circle class="t-akis" style="animation-duration:2.4s;animation-delay:' + (i * 0.8) + 's" cx="320" cy="200" r="5" fill="#9CE2C3"/>';
      for (var j = 0; j < 8; j++) b += '<circle class="t-akis" style="animation-duration:1.1s;animation-delay:' + (2.6 + j * 0.14) + 's" cx="' + (306 + (j % 3) * 14) + '" cy="200" r="5" fill="#9CE2C3"/>';
      return '<style>.ka-l{animation:ka-l .8s var(--ease) 2.3s forwards}.ka-r{animation:ka-r .8s var(--ease) 2.3s forwards}@keyframes ka-l{to{transform:translateX(-14px)}}@keyframes ka-r{to{transform:translateX(14px)}}</style>' +
        zar(208) + a + b + '<rect class="ka-l" x="292" y="190" width="18" height="62" rx="6" fill="#6FA8DC"/><rect class="ka-r" x="330" y="190" width="18" height="62" rx="6" fill="#6FA8DC"/>' +
        etiket(372, 228, s.dogal, 't-u', '#9CE2C3') + ilacG(262, 200, c, d.ad, 't-ilac', 13) + alt(s.sonuc);
    },
    tasiyici: function (s, d, c) {
      var y = ''; for (var i = 0; i < 6; i++) y += '<circle cx="' + (270 + i * 18) + '" cy="270" r="6" fill="#F2D27A"/>';
      return '<style>.ts{animation:t-don 1.1s linear 2.1 both;transform-box:fill-box;transform-origin:center}</style>' + zar(208) +
        '<g class="ts"><circle cx="320" cy="221" r="34" fill="#6FA8DC" stroke="#CFE3F7" stroke-width="2.5"/><circle cx="320" cy="194" r="8" fill="#F2D27A"/><circle cx="320" cy="248" r="8" fill="#20140C"/></g>' +
        etiket(370, 190, s.dogal, 't-u', '#F2D27A') + ilacG(320, 168, c, d.ad, 't-ilac', 14) + '<g class="t-sonuc">' + y + '</g>' + alt(s.sonuc);
    },
    duvar: function (s, d, c) {
      return '<g class="t-patla"><rect x="210" y="110" width="220" height="130" rx="65" fill="#3F7F5F" stroke="#9CE2C3" stroke-width="10" stroke-dasharray="18 5"/><rect x="236" y="134" width="168" height="82" rx="41" fill="#5FA37E"/>' +
        '<path d="M260 175c20-18 40 18 60 0s40 18 60 0" stroke="#D6EFE6" stroke-width="3" fill="none"/></g>' +
        '<g class="t-kir"><path d="M300 106l8 10-6 6 8 10M352 236l-6-10 7-5-6-10M222 160l12 4-4 8 12 4" stroke="#E5544A" stroke-width="3.5" fill="none"/></g>' +
        etiket(440, 120, 'bakteri hücre duvarı', 't-u', '#9CE2C3') + ilacG(312, 98, c, d.ad, 't-ilac', 15) + alt(s.sonuc);
    },
    ribozom: function (s, d, c) {
      var kodon = ''; for (var x = 60; x < 590; x += 20) kodon += '<path d="M' + x + ' 210v-10" stroke="#F2D27A" stroke-width="3"/>';
      var zincir = ''; for (var i = 0; i < 7; i++) zincir += '<circle cx="' + (330 + i * 15) + '" cy="' + (128 - (i % 2) * 8) + '" r="6.5" fill="' + ['#9CE2C3', '#F2D27A', '#E5967A', '#6FA8DC'][i % 4] + '"/>';
      return '<path d="M50 212H600" stroke="#F2D27A" stroke-width="4"/>' + kodon + etiket(60, 236, 'mRNA', 't-u', '#F2D27A') +
        '<g transform="translate(320 0)"><g class="t-git-dur"><ellipse cx="0" cy="190" rx="46" ry="26" fill="#B98BD6" stroke="#EAD8F7" stroke-width="2"/><ellipse cx="0" cy="150" rx="36" ry="22" fill="#9A6FC0" stroke="#EAD8F7" stroke-width="2"/>' +
        '<g class="t-buyu"><g class="t-dus" transform="translate(-320 0)">' + zincir + '</g></g></g></g>' +
        etiket(470, 90, 'ribozom → protein', 't-u', '#EAD8F7') + ilacG(300, 168, c, d.ad, 't-ilac', 13) + alt(s.sonuc);
    },
    dna: function (s, d, c) {
      var a = 'M40 170', b = 'M40 170', r = '';
      for (var x = 40; x <= 600; x += 10) { var y1 = 170 + 34 * Math.sin(x / 34), y2 = 170 - 34 * Math.sin(x / 34); a += 'L' + x + ' ' + y1.toFixed(1); b += 'L' + x + ' ' + y2.toFixed(1); if (x % 20 === 0) r += '<path d="M' + x + ' ' + y1.toFixed(1) + 'L' + x + ' ' + y2.toFixed(1) + '" stroke="' + (x % 40 ? '#9CE2C3' : '#E5967A') + '" stroke-width="3"/>'; }
      return r + '<path d="' + a + '" stroke="#6FA8DC" stroke-width="5" fill="none"/><path d="' + b + '" stroke="#B98BD6" stroke-width="5" fill="none"/>' +
        '<g transform="translate(320 0)"><g class="t-git-dur"><path d="M-30 130l30 40-30 40" fill="#E2C27A" opacity=".85"/></g></g>' +
        '<g class="t-kir"><path d="M300 150l8-14 6 10 8-14M300 196l8 14 6-10 8 14" stroke="#E5544A" stroke-width="3" fill="none"/></g>' +
        etiket(470, 104, s.dogal, 't-u', '#9CE2C3') + ilacG(316, 172, c, d.ad, 't-ilac', 13) + alt(s.sonuc);
    },
    antikor: function (s, d, c) {
      return zar(230) + '<g class="t-gri"><path d="M320 150l10-26 10 26 26 4-20 18 6 26-22-14-22 14 6-26-20-18z" fill="#F2D27A" stroke="#FFF7E6" stroke-width="2"/></g>' +
        etiket(370, 140, s.dogal, 't-u', '#F2D27A') +
        '<g transform="translate(320 196)"><g class="t-ilac"><path d="M0 0v40M0 0l-30-34M0 0l30-34" stroke="' + c + '" stroke-width="12" stroke-linecap="round"/><path d="M-30-34l-8-14M30-34l8-14" stroke="#FFF7E6" stroke-width="6" stroke-linecap="round"/><text y="66" text-anchor="middle" font-size="12" font-weight="700" fill="#FFF7E6">' + X(kisa(d.ad, 18)) + '</text></g></g>' + alt(s.sonuc);
    },
    nukleer: function (s, d, c) {
      return '<path d="M120 30V290" stroke="#E2C27A" stroke-width="12" stroke-dasharray="3 9"/>' + etiket(130, 40, 'hücre zarı', 't-u', '#E2C27A') +
        '<circle cx="470" cy="180" r="86" fill="#3A2C4E" stroke="#B98BD6" stroke-width="4"/><path d="M420 190c15-20 30 20 45 0s30 20 45 0" stroke="#9CE2C3" stroke-width="4" fill="none"/>' + etiket(470, 116, 'çekirdek (DNA)', 't-u', '#EAD8F7', 'middle') +
        '<g class="t-cekirdek"><path d="M222 166a18 18 0 0 0 36 0" fill="#6FA8DC" stroke="#CFE3F7" stroke-width="2"/>' + ilacG(240, 150, c, d.ad, 't-ilac', 13) + '</g>' +
        '<g class="t-yaz"><path d="M480 210q30 30 60 20" stroke="#F2D27A" stroke-width="4" fill="none"/><text x="520" y="256" fill="#F2D27A" font-size="13" font-weight="700">gen ifadesi değişir</text></g>' + alt(s.sonuc);
    },
    mikrotubul: function (s, d, c) {
      var k = ''; for (var i = 0; i < 7; i++) k += '<rect x="298" y="' + (250 - i * 24) + '" width="20" height="22" rx="5" fill="#9CE2C3"/><rect x="322" y="' + (250 - i * 24) + '" width="20" height="22" rx="5" fill="#6FA8DC"/>';
      return '<g class="t-titre"><g class="t-yuk">' + k + '</g></g>' + etiket(360, 200, 'tübülin → mikrotübül (iğ ipliği)', 't-u', '#9CE2C3') +
        ilacG(320, 88, c, d.ad, 't-ilac', 14) + '<g class="t-sonuc"><text x="160" y="160" font-size="24" fill="#E5544A" font-weight="800">✕</text><text x="110" y="182" font-size="12" fill="#F4B8B0">bölünme durur</text></g>' + alt(s.sonuc);
    },
    pihti: function (s, d, c) {
      var ad = ['XII', 'XI', 'IX', 'X', 'II', 'fibrin'], g = '';
      ad.forEach(function (a, i) { g += (i >= 3 ? '<g class="t-gri">' : '<g>') + '<g class="t-u" style="animation-delay:' + (0.2 + i * 0.25) + 's"><rect x="' + (50 + i * 92) + '" y="150" width="70" height="42" rx="10" fill="' + (i === 5 ? '#C9483B' : '#7A3B20') + '" stroke="#E2C27A" stroke-width="2"/><text x="' + (85 + i * 92) + '" y="177" text-anchor="middle" fill="#F4EAD5" font-weight="700" font-size="15">' + a + '</text></g></g>' + (i < 5 ? '<path class="t-u" d="M' + (122 + i * 92) + ' 171h18" stroke="#E2C27A" stroke-width="3"/>' : ''); });
      var ag = ''; for (var j = 0; j < 6; j++) ag += '<path d="M' + (470 + j * 12) + ' 210l30 60M' + (560 - j * 12) + ' 210l-30 60" stroke="#F4B8B0" stroke-width="2"/>';
      return '<g class="t-gri">' + ag + '</g>' + etiket(470, 290, '', 't-u') + ilacG(361, 128, c, d.ad, 't-ilac', 14) + alt(s.sonuc);
    },
    fiziksel: function (s, d, c) {
      var n = ''; for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2, x = Math.round(Math.cos(a) * 190), y = Math.round(Math.sin(a) * 110); n += '<circle class="fz" style="--x:' + x + 'px;--y:' + y + 'px;animation-delay:' + (2.2 + i * 0.08) + 's" cx="' + (320 + Math.cos(a) * 30).toFixed(0) + '" cy="' + (170 + Math.sin(a) * 30).toFixed(0) + '" r="6" fill="#F2D27A"/>'; }
      return '<style>.fz{animation:fz 1.2s var(--ease) both}@keyframes fz{from{transform:translate(var(--x),var(--y))}}</style>' + n + ilacG(320, 170, c, d.ad, 't-ilac', 22) + etiket(420, 70, s.dogal, 't-u', '#F2D27A') + alt(s.sonuc);
    }
  };

  var tiyatro = function (s, d, renk) {
    var f = SAHNE[s.tip] || SAHNE.blok;
    return '<svg viewBox="0 0 640 320" role="img" aria-label="' + X(d.ad + ' mekanizması: ' + s.mek) + '"><defs><radialGradient id="th-bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#3A2618"/><stop offset="1" stop-color="#160D07"/></radialGradient><marker id="ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9CE2C3"/></marker></defs>' +
      '<rect width="640" height="320" fill="url(#th-bg)"/><ellipse cx="320" cy="34" rx="260" ry="60" fill="#FFE9B0" opacity=".06"/>' + ust(s) + f(s, d, renk) + '</svg>';
  };

  /* ---------------- ADME yolculuğu ---------------- */
  var YOL = { o: 'ağızdan', iv: 'damar içi', im: 'kas içi', sc: 'deri altı', inh: 'inhalasyon', sl: 'dil altı', top: 'topikal', goz: 'göz', 'göz': 'göz', td: 'transdermal', rek: 'rektal', in: 'burun içi', it: 'intratekal', vajinal: 'vajinal' };
  var adimlar = function (d, s, sis) {
    var y = d.pk.yol, sad = function (k) { return y.indexOf(k) >= 0; };
    var yolAd = y.map(function (k) { return YOL[k] || k; }).join(', ') || 'belirtilmemiş';
    var em;
    if (sad('o')) em = 'Mide ve ince bağırsaktan emilir; kapı (portal) ven ile önce karaciğere uğrar. İlk geçiş etkisi biyoyararlanımı azaltabilir.' + (sad('iv') ? ' Damar içi formda bu basamak atlanır: biyoyararlanım %100.' : '');
    else if (sad('iv')) em = 'Doğrudan kana verilir: emilim basamağı yoktur, biyoyararlanım %100 ve etki hızlıdır.';
    else if (sad('inh')) em = 'Akciğerlere solunur; etkisini doğrudan hava yollarında gösterir, sistemik emilim görece azdır.';
    else if (sad('sl')) em = 'Dil altı damarlardan kana geçer; karaciğeri ilk geçişte atlar, etki dakikalar içinde başlar.';
    else if (sad('im') || sad('sc')) em = 'Kas ya da deri altı dokudan kana yavaşça geçer; depo formlar etkiyi uzatır.';
    else if (sad('td')) em = 'Deriden yavaş ve düzenli emilir; karaciğer ilk geçişini atlar.';
    else em = 'Uygulandığı yerde etki eder; sistemik emilim sınırlıdır ama sıfır değildir.';
    return [
      { ad: 'Giriş', alt: yolAd, t: 'Uygulama yolu: ' + yolAd + '.' },
      { ad: 'Emilim', alt: sad('o') ? 'bağırsak' : (sad('iv') ? 'atlanır' : 'doku'), t: em },
      { ad: 'Metabolizma', alt: kisa(d.pk.met || '—', 22), t: d.pk.met ? 'Metabolizma: ' + d.pk.met + '. (KC = karaciğer; CYP = sitokrom P450 enzimleri; etkileşimlerin çoğu burada doğar.)' : 'Metabolizma bilgisi bu kartta yok: prospektüse bak.' },
      { ad: 'Dağılım', alt: 'kan dolaşımı', t: 'Kanla taşınır, plazma proteinlerine kısmen bağlanır ve dokulara dağılır. Hedef: ' + s.hedef + '.' },
      { ad: 'Etki', alt: kisa(sis ? sis.ad : '', 22), t: s.sonuc.charAt(0).toLocaleUpperCase('tr') + s.sonuc.slice(1) + '.' },
      { ad: 'Atılım', alt: kisa(d.pk.ati || '—', 22), t: (d.pk.ati ? 'Atılım: ' + d.pk.ati + '.' : 'Atılım bilgisi bu kartta yok.') + (d.pk.t12 ? ' Yarı ömür: ' + d.pk.t12 + ' (yaklaşık 4–5 yarı ömürde vücuttan büyük ölçüde temizlenir).' : '') }
    ];
  };
  var NOK = [[70, 160], [175, 225], [285, 100], [395, 195], [500, 95], [585, 215]];
  var adme = function (el, d, s, sis) {
    var A = adimlar(d, s, sis), i = 0, oto = null;
    var yol = 'M' + NOK.map(function (p) { return p.join(' '); }).join('L');
    var svg = '<svg viewBox="0 0 640 290" role="img" aria-label="ADME yolculuğu"><path d="M300 40c-30 0-40 20-40 40v12c-50 10-90 40-100 90l-10 90h340l-10-90c-10-50-50-80-100-90V80c0-20-10-40-40-40z" fill="#EADBB9" opacity=".5"/>' +
      '<path d="' + yol + '" fill="none" stroke="#B8893A" stroke-width="3" stroke-dasharray="7 7"/>';
    A.forEach(function (a, k) { svg += '<g class="dg" data-i="' + k + '"><circle class="n" cx="' + NOK[k][0] + '" cy="' + NOK[k][1] + '" r="15" fill="#FFFDF7" stroke="#B8893A" stroke-width="3"/><text x="' + NOK[k][0] + '" y="' + (NOK[k][1] + 5) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#5C4632">' + (k + 1) + '</text><text x="' + NOK[k][0] + '" y="' + (NOK[k][1] - 24) + '" text-anchor="middle" font-size="13.5" fill="#5C4632" font-weight="600">' + X(a.ad) + '</text><text x="' + NOK[k][0] + '" y="' + (NOK[k][1] + 34) + '" text-anchor="middle" font-size="11" fill="#7A6A55">' + X(a.alt) + '</text></g>'; });
    svg += '<g class="hap"><rect x="-14" y="-7" width="28" height="14" rx="7" fill="#8E2A1E" stroke="#fff" stroke-width="2"/><rect x="0" y="-7" width="14" height="14" rx="0" fill="#E2C27A" stroke="#fff" stroke-width="2" style="clip-path:inset(0 0 0 0 round 0 7px 7px 0)"/></g></svg>';
    el.innerHTML = '<div class="fk-adme">' + svg + '<div class="not" aria-live="polite"></div><div class="fk-aks"><button type="button" class="fk-b" data-a="geri">‹ Geri</button><button type="button" class="fk-b pri" data-a="ileri">İleri ›</button><button type="button" class="fk-b" data-a="oto">▶ Otomatik</button></div></div>';
    var hap = el.querySelector('.hap'), not = el.querySelector('.not');
    var git = function (k) {
      i = Math.max(0, Math.min(A.length - 1, k));
      hap.style.transform = 'translate(' + NOK[i][0] + 'px,' + NOK[i][1] + 'px)';
      [].forEach.call(el.querySelectorAll('.dg'), function (g) { g.classList.toggle('on', +g.getAttribute('data-i') <= i); });
      not.innerHTML = '<b>' + (i + 1) + '. ' + X(A[i].ad) + '</b>' + X(A[i].t);
    };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
      if (a === 'oto') { if (oto) { clearInterval(oto); oto = null; b.textContent = '▶ Otomatik'; return; } git(0); b.textContent = '❚❚ Durdur'; oto = setInterval(function () { if (i >= A.length - 1) { clearInterval(oto); oto = null; b.textContent = '▶ Otomatik'; return; } git(i + 1); }, 1900); return; }
      git(a === 'ileri' ? i + 1 : i - 1);
    });
    git(0);
    return function () { if (oto) clearInterval(oto); };
  };

  W.FKMEK = { tiyatro: tiyatro, adme: adme, adimlar: adimlar, SAHNE: SAHNE };
})(window);
