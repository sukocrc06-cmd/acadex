/* ===================== LexLab · TAM EKRAN GİRİŞ HOLÜ (12.12.2026) =====================
   Giriş holü sahnesi ekranın tamamını kaplar (svg slice); üstüne cam görünümlü katman:
   · üst çubuk sahnenin üstünde saydam: solda logo kartı, ortada gezinme hapı (Ana Sayfa · Dersler · Sınavlar ·
     Analizler · Profil), sağda simge düğmeleri ve unvan rozeti (aşağı kaydırınca düz zemine döner)
   · sağda HTML "Kat seçin" kartı (SVG'deki panel tam ekranda gizlenir): önerilen kat vurgulu, kilitli kat kilitli
   · altta üç kart: Hukuk Fakültesi Öğrencisi · Stajyer Avukat · HMGS Merkezi (Keşfet), Acadex Asistan (danışma),
     ilerleme raporu yuvarlak düğmesi, "Duruşma salonları" tabelası (moot court), aşağı kaydırma ipucu
   Düğmeler var olan kapıları tıklar (data-fakulte / data-arac / data-ek-kapi …), yoksa G.* işlevlerini çağırır;
   yeni özellik ya da kayıt yok. Yalnız S.ekran === 'lobi' iken body.lx-tam; başka ekranda eski düzen.
   · alt kısım "adliye kanatları": Öğren = kütüphane, Uygula = adliye koridoru, Sına = sınav salonu bandı;
     kartlar koridordaki kapılar (kemerli üst, pirinç ad levhası, kapı penceresinde canlı illüstrasyon)
   Hareket azaltma tercihinde giriş canlandırmaları kapalı. Kaynak: acadex tasarım/hukuk/lexlab-tam.js */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L) return;
var L = G.L, K = G.K || {}, D = document, $ = G.$, $$ = G.$$, X = G.X || function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var KISI = function (o) { return window.LXKISI && window.LXKISI.kisi ? window.LXKISI.kisi(o) : ''; };
var IC = {
  ev: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  ders: '<path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/><path d="M12 6v14"/>',
  sinav: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12l2 2 4-4M9 17h6"/>',
  analiz: '<path d="M4 20h16"/><path d="M6 16v-5M10 16V8M14 16v-3M18 16V5"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  kat: '<path d="M3 21h18M4 9h16M12 3l9 5H3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  ok: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  asistan: '<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
  asagi: '<path d="M6 9l6 6 6-6"/>'
};
var ic = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; };

/* ---------------- yönlendirme: var olan kapıyı tıkla, yoksa G işlevi ---------------- */
var tikla = function (sec, yedek) {
  for (var i = 0; i < sec.length; i++) { var e = D.querySelector('#lx-main ' + sec[i]) || D.querySelector(sec[i]); if (e) { if (typeof e.click === 'function') e.click(); else e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; } }
  if (yedek) { try { yedek(); return true; } catch (e) { /* yok */ } }
  return false;
};
var GIT = {
  ev: function () { window.scrollTo({ top: 0, behavior: G.RM ? 'auto' : 'smooth' }); },
  ders: function () { tikla(['[data-fakulte="katalog"]', '[data-an="f:katalog"]'], function () { G.kutuphane(); }); },
  sinav: function () { tikla(['[data-arac="hmgs"]', '[data-an="a:hmgs"]'], function () { G.hmgs('pano'); }); },
  analiz: function () { tikla(['[data-ek-kapi="rapor"]', '[data-an="rapor"]', '[data-an="an:rapor"]']); },
  profil: function () { tikla(['#lx-kar'], function () { G.kariyer(); }); },
  stajyer: function () { G.asansor('sulh'); },
  moot: function () { tikla(['[data-arac="moot"]', '[data-an="a:moot"]'], function () { G.moot(); }); },
  /* Acadex Asistan = danışmadaki rehber (Av. Defne): konuşma paneline iner, panel kısa süre parlar */
  asistan: function () {
    var p = $('#lx-main [data-panel]'); if (!p) { tikla(['.lx-ekran.lobi svg.hl [data-hl-danisma]']); return; }
    window.scrollTo({ top: p.getBoundingClientRect().top + window.scrollY - 90, behavior: G.RM ? 'auto' : 'smooth' });
    p.classList.remove('lt-parla'); void p.offsetWidth; p.classList.add('lt-parla');
    var b = $('button', p); if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, G.RM ? 0 : 600);
  },
  asagi: function () { var p = $('.lt-hero'); if (p) window.scrollTo({ top: p.getBoundingClientRect().bottom + window.scrollY - 70, behavior: G.RM ? 'auto' : 'smooth' }); }
};
var NAV = [['ev', 'Ana Sayfa'], ['ders', 'Dersler'], ['sinav', 'Sınavlar'], ['analiz', 'Analizler'], ['profil', 'Profil']];

/* ---------------- kat kartı ---------------- */
var sira = function () { try { return G.xpHesap().sira; } catch (e) { return 0; } };
var onerilen = function () { var k = G.K || K; return k.rol === 'stajyer' ? 'sulh' : k.rol ? 'ceza' : null; };
var katHTML = function () {
  var on = onerilen(), s = sira();
  var liste = (L.KAT || []).slice().sort(function (a, b) { return b.no - a.no; });
  return '<section class="lt-kat" aria-label="Kat seçin"><button type="button" class="lt-kat-u" aria-expanded="false" data-lt-katac><i>' + ic('kat') + '</i><b>Kat Seçin</b><span class="lt-kat-ok" aria-hidden="true">▾</span></button>' +
    '<ol class="lt-kat-l">' + liste.map(function (k, i) {
      var kilit = k.kilit && s < k.kilit;
      return '<li style="--kc:' + k.renk + ';--i:' + i + '"><button type="button" data-lt-kat="' + X(k.id) + '"' + (k.id === on ? ' class="on" aria-current="true"' : '') + ' title="' + X(k.no + '. kat · ' + k.ad + (kilit ? ' · kilitli' : '')) + '">' +
        '<b>' + k.no + '</b><span>' + X(k.ad) + '</span>' + (kilit ? '<i class="lt-kilit" aria-label="kilitli">' + ic('kilit') + '</i>' : k.id === on ? '<i class="lt-ok">' + ic('ok') + '</i>' : '') + '</button></li>';
    }).join('') + '</ol></section>';
};

/* ---------------- alt kartlar ---------------- */
var sahneSVG = function (tur) {
  var arka = {
    ogrenci: '<rect width="150" height="150" fill="#F6E5DA"/><g fill="#E7CDBB"><rect x="96" y="30" width="44" height="6" rx="2"/><rect x="100" y="38" width="8" height="70"/><rect x="114" y="38" width="8" height="70"/><rect x="128" y="38" width="8" height="70"/><path d="M96 30 L118 14 L140 30Z"/></g><rect x="0" y="122" width="150" height="28" fill="#E9D3C1"/><g transform="translate(18 104)"><rect width="40" height="7" rx="2" fill="#7A1F2B"/><rect x="3" y="-7" width="34" height="7" rx="2" fill="#2F5A46"/><rect x="6" y="-14" width="28" height="7" rx="2" fill="#C99A2E"/></g>',
    stajyer: '<rect width="150" height="150" fill="#E6E9F2"/><g stroke="#C9CFE0" stroke-width="3" fill="none" stroke-linecap="round"><path d="M118 24v40M104 64h28M96 32h44M96 32l-8 16q8 6 16 0zM140 32l-8 16q8 6 16 0z"/></g><rect x="0" y="122" width="150" height="28" fill="#D6DBE8"/>',
    hmgs: '<rect width="150" height="150" fill="#ECE4F4"/><g transform="translate(100 18)" fill="none" stroke="#D3C6E4" stroke-width="2.5"><rect width="38" height="48" rx="4"/><path d="M8 12h22M8 20h22M8 28h14M8 36h18"/></g><rect x="0" y="118" width="150" height="32" fill="#7A5A3E"/><rect x="0" y="114" width="150" height="8" fill="#9A7650"/><g transform="translate(104 98)"><rect width="38" height="7" rx="2" fill="#3E3A7A"/><rect x="2" y="-7" width="34" height="7" rx="2" fill="#C93B2B"/><rect x="4" y="-14" width="30" height="7" rx="2" fill="#E3A80F"/></g>'
  }[tur];
  var kisi = {
    ogrenci: { x: 70, y: 232, olcek: .62, sevimli: true, cins: 'K', gorunum: 'genc', ten: '#F0CBA8', sac: '#6A3E22', sacTip: 'uzun', cubbe: 'ogrenci', esya: 'kitap', ifade: 'rahat' },
    stajyer: { x: 72, y: 236, olcek: .62, sevimli: true, cins: 'E', ten: '#E0B08A', sac: '#2A1E18', kiyafet: '#26304A', alt: '#1D2638', esya: 'evrak', ifade: 'rahat' },
    hmgs: { x: 66, y: 236, olcek: .62, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E6B48E', sac: '#4A2C1A', sacTip: 'kivircik', kiyafet: '#3A3F55', alt: '#2A2E3C', esya: 'kitap', ifade: 'ciddi' }
  }[tur];
  return '<svg viewBox="0 0 150 150" aria-hidden="true" preserveAspectRatio="xMidYMax slice">' + arka + '<g class="lt-kisi">' + KISI(kisi) + '</g></svg>';
};
var KART = [
  { k: 'ogrenci', t: 'Hukuk Fakültesi Öğrencisi', s: 'Temelleri sağlam at, geleceğini inşa et.', c: '#8E2433', fil: '<path d="M4 21h16M5 10h14M12 3l8 5H4z"/><path d="M7 11v8M11 11v8M15 11v8M19 11v8" />', git: function () { GIT.ders(); } },
  { k: 'stajyer', t: 'Stajyer Avukat', s: 'Uygulamayla öğren, mesleğe adım at.', c: '#26306A', fil: '<path d="M12 4v16M7 20h10M4 7h16M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>', git: GIT.stajyer },
  { k: 'hmgs', t: 'HMGS Merkezi', s: 'Sınavına hazırlan, hedefine ulaş.', c: '#5B3E8E', fil: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v2h6V3M8 10h8M8 14h8M8 18h5"/>', git: GIT.sinav }
];
var altHTML = function () {
  return '<div class="lt-alt">' + KART.map(function (x, i) {
    return '<article class="lt-kart" style="--c:' + x.c + ';--i:' + i + '"><div class="lt-res">' + sahneSVG(x.k) + '</div>' +
      '<div class="lt-kart-m"><h3>' + X(x.t) + '</h3><p>' + X(x.s) + '</p><button type="button" class="lt-kesfet" data-lt-kart="' + i + '">Keşfet <span aria-hidden="true">→</span></button></div>' +
      '<svg class="lt-fil" viewBox="0 0 24 24" aria-hidden="true">' + x.fil + '</svg></article>';
  }).join('') + '</div>';
};

/* ---------------- kurulum ---------------- */
var navKur = function () {
  var top = $('.lx-top'); if (!top || $('.lt-nav', top)) return;
  var n = D.createElement('nav'); n.className = 'lt-nav'; n.setAttribute('aria-label', 'LexLab gezinme');
  n.innerHTML = NAV.map(function (x, i) { return '<button type="button" data-lt-nav="' + x[0] + '"' + (i ? '' : ' aria-current="page"') + '>' + ic(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('');
  var r = $('.lx-top-r', top); top.insertBefore(n, r);
  n.addEventListener('click', function (e) { var b = e.target.closest('[data-lt-nav]'); if (b && GIT[b.getAttribute('data-lt-nav')]) GIT[b.getAttribute('data-lt-nav')](); });
};
var kaydir = function () {
  var h = $('.lt-hero'); D.body.classList.toggle('lt-kaydi', !!h && h.getBoundingClientRect().bottom < 90);
};
var kur = function (m) {
  try { kanatKur(m); } catch (e) { setTimeout(function () { throw e; }); }
  var kap = $('.lx-sahne-k', m); if (!kap || kap.classList.contains('lt-hero')) return;
  D.body.classList.add('lx-tam'); navKur();
  kap.classList.add('lt-hero');
  var svg = $('svg.hl', kap); if (svg) svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  var o = D.createElement('div'); o.className = 'lt-ust';
  o.innerHTML = katHTML() +
    '<button type="button" class="lt-tabela" data-lt-git="moot"><span>Duruşma<br>Salonları</span><i aria-hidden="true">→</i></button>' +
    '<button type="button" class="lt-asistan" data-lt-git="asistan">' + ic('asistan') + '<span>Acadex Asistan</span><i aria-hidden="true">→</i></button>' +
    '<button type="button" class="lt-yuvarlak" data-lt-git="analiz" aria-label="İlerleme raporu">' + ic('analiz') + '</button>' +
    altHTML() +
    '<button type="button" class="lt-asagi" data-lt-git="asagi">bütün modüller ' + ic('asagi') + '</button>';
  kap.appendChild(o);
  o.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lt-kat]'); if (b) { G.asansor(b.getAttribute('data-lt-kat')); return; }
    var a = e.target.closest('[data-lt-katac]'); if (a) { var ac = !o.classList.contains('kat-acik'); o.classList.toggle('kat-acik', ac); a.setAttribute('aria-expanded', String(ac)); return; }
    var k = e.target.closest('[data-lt-kart]'); if (k) { KART[+k.getAttribute('data-lt-kart')].git(); return; }
    var g = e.target.closest('[data-lt-git]'); if (g && GIT[g.getAttribute('data-lt-git')]) GIT[g.getAttribute('data-lt-git')]();
  });
  kaydir();
};

/* ---------------- alt kısım: adliye kanatları (Öğren · Uygula · Sına) ----------------
   lexlab-ana.js'in .ek-kg gruplarını kanada çevirir: üstte çizimli geniş bant (kütüphane / adliye koridoru /
   sınav salonu, karakterler LXKISI), grup başlığı bandın içine taşınır; kartlar koridordaki kapılar. */
var rnd = function (t) { return function () { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; };
var raf_ = function (x, w, r) {
  var s = '<g transform="translate(' + x + ' 18)"><rect width="' + w + '" height="132" rx="4" fill="#7A4A2F"/><rect x="6" y="6" width="' + (w - 12) + '" height="120" fill="#5A3421"/>';
  for (var k = 0; k < 3; k++) {
    var y = 10 + k * 40, bx = 10, R = ['#8E2433', '#2F5A46', '#C99A2E', '#26306A', '#B85C38', '#5B3E8E', '#3E7A8C', '#E3D2B0'];
    while (bx < w - 18) { var bw = 6 + Math.floor(r() * 7), bh = 24 + Math.floor(r() * 10); s += '<rect x="' + bx + '" y="' + (y + 34 - bh) + '" width="' + bw + '" height="' + bh + '" rx="1" fill="' + R[Math.floor(r() * R.length)] + '"/>'; bx += bw + 1 + (r() < .12 ? 6 : 0); }
    s += '<rect x="6" y="' + (y + 34) + '" width="' + (w - 12) + '" height="5" fill="#94603F"/>';
  }
  return s + '</g>';
};
var KANAT = [
  { ad: 'Kütüphane kanadı', c: '#8E2433', svg: function () {
      var r = rnd(11);
      return '<rect width="1200" height="180" fill="#F3E6D2"/><rect y="150" width="1200" height="30" fill="#C9A57A"/><path d="M0 150 H1200" stroke="#A9855A" stroke-width="2"/>' +
        raf_(24, 300, r) + raf_(340, 160, r) + raf_(880, 296, r) +
        '<g class="lt-merdiven"><path d="M488 20 L452 150 M512 20 L476 150" stroke="#8A5A3A" stroke-width="5" stroke-linecap="round"/><path d="M484 40 h24 M478 62 h24 M472 84 h24 M466 106 h24 M460 128 h24" stroke="#8A5A3A" stroke-width="4"/></g>' +
        '<g transform="translate(560 18)"><path d="M0 120 V44 a70 44 0 0 1 140 0 V120 Z" fill="#CFE6F2" stroke="#7A4A2F" stroke-width="6"/><path d="M70 0 V120 M0 64 H140" stroke="#7A4A2F" stroke-width="4"/><path class="lt-isin" d="M20 120 L-40 132 L200 132 L120 120 Z" fill="#FFF4D2" opacity=".5"/></g>' +
        '<g transform="translate(560 116)"><rect width="250" height="12" rx="3" fill="#8A5A3A"/><rect x="18" y="12" width="8" height="22" fill="#6A4228"/><rect x="224" y="12" width="8" height="22" fill="#6A4228"/>' +
          '<g transform="translate(200 -26)"><circle class="lt-lamba" cx="0" cy="8" r="34" fill="#FFE9A0" opacity=".35"/><path d="M-4 26 h8 v-14 h-8z" fill="#C99A2E"/><path d="M-16 12 q16 -18 32 0z" fill="#2F7A4E" stroke="#1E4A30" stroke-width="2"/></g>' +
          '<g transform="translate(40 -10)"><path d="M0 10 l26 -4 l26 4 v6 l-26 -4 l-26 4z" fill="#fff" stroke="#9A8A70"/><path class="lt-sayfa" d="M26 6 l26 4 v6 l-26 -4z" fill="#FBF6EA" stroke="#9A8A70"/></g></g>' +
        '<g transform="translate(700 152)">' + KISI({ x: 0, y: 0, olcek: .4, sevimli: true, cins: 'K', gorunum: 'genc', ten: '#F0CBA8', sac: '#6A3E22', sacTip: 'uzun', cubbe: 'ogrenci', esya: 'kitap', ifade: 'rahat' }) + '</g>' +
        '<g class="lt-yuru" style="--t:26s"><g class="yuruyor" style="--a:1s">' + KISI({ x: 0, y: 152, olcek: .36, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E6B48E', sac: '#2A1E18', kiyafet: '#3E5C88', alt: '#2A2E3C', esya: 'kitap' }) + '</g></g>';
    } },
  { ad: 'Adliye koridoru', c: '#26306A', svg: function () {
      var kapi = function (x, no, renk) { return '<g transform="translate(' + x + ' 30)"><rect x="-6" y="-6" width="92" height="126" rx="4" fill="#8A5A3A"/><rect width="80" height="114" fill="' + renk + '"/><rect x="8" y="10" width="64" height="44" rx="3" fill="rgba(255,255,255,.12)"/><rect x="8" y="62" width="64" height="44" rx="3" fill="rgba(0,0,0,.08)"/><circle cx="68" cy="66" r="4" fill="#E3C26B"/><rect x="14" y="-24" width="52" height="14" rx="3" fill="#1E1A1C"/><text x="40" y="-14" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="700" fill="#FFD27A">SALON ' + no + '</text></g>'; };
      return '<rect width="1200" height="180" fill="#ECE3D2"/><rect y="98" width="1200" height="52" fill="#D9C9A9"/><path d="M0 98 H1200" stroke="#B9A47E" stroke-width="3"/><rect y="150" width="1200" height="30" fill="#B79A72"/><path d="M0 150 H1200" stroke="#8E7250" stroke-width="2"/>' +
        kapi(90, 1, '#7A4A2F') + kapi(300, 2, '#6A4228') + kapi(900, 3, '#7A4A2F') + kapi(1090, 4, '#6A4228') +
        '<g transform="translate(470 100)"><rect width="200" height="12" rx="3" fill="#7A4A2F"/><rect y="-30" width="200" height="10" rx="3" fill="#94603F"/><rect x="10" y="12" width="8" height="38" fill="#5A3421"/><rect x="182" y="12" width="8" height="38" fill="#5A3421"/></g>' +
        '<g transform="translate(700 26)"><rect width="150" height="66" rx="4" fill="#C99A63" stroke="#7A4A2F" stroke-width="4"/><rect x="12" y="10" width="34" height="26" fill="#FFF" transform="rotate(-4 29 23)"/><rect x="56" y="12" width="40" height="22" fill="#FFE38A"/><rect x="104" y="10" width="34" height="30" fill="#CFE6F2" transform="rotate(3 121 25)"/><rect x="30" y="42" width="60" height="16" fill="#F6C7BE"/><text x="75" y="-6" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700" fill="#7A4A2F">DURUŞMA LİSTESİ</text></g>' +
        '<g transform="translate(560 40)"><circle r="20" fill="#fff" stroke="#1E1A1C" stroke-width="3"/><path class="lt-yelkovan" d="M0 0 V-14" stroke="#1E1A1C" stroke-width="2.5" stroke-linecap="round"/><path d="M0 0 h9" stroke="#1E1A1C" stroke-width="2.5" stroke-linecap="round"/></g>' +
        '<g transform="translate(620 152)">' + KISI({ x: 0, y: 0, olcek: .36, sevimli: true, cins: 'K', ten: '#D9A27E', sac: '#2A1E18', kiyafet: '#7A3E8C', alt: '#3A2A40', ifade: 'rahat' }) + '</g>' +
        '<g class="lt-yuru" style="--t:20s"><g class="yuruyor" style="--a:.95s">' + KISI({ x: 0, y: 152, olcek: .38, sevimli: true, cins: 'E', ten: '#E0B08A', sac: '#3A2A1E', cubbe: 'avukat', esya: 'evrak' }) + '</g></g>' +
        '<g class="lt-yuru ters" style="--t:28s"><g class="yuruyor" style="--a:1.05s">' + KISI({ x: 0, y: 152, olcek: .36, sevimli: true, cins: 'K', ten: '#F1C7A1', sac: '#8A3E24', sacTip: 'uzun', cubbe: 'avukat', esya: 'canta', flip: true }) + '</g></g>';
    } },
  { ad: 'Sınav salonu', c: '#5B3E8E', svg: function () {
      var s = '<rect width="1200" height="180" fill="#E6E2EE"/><rect y="150" width="1200" height="30" fill="#BDB2CF"/><path d="M0 150 H1200" stroke="#9C8FB4" stroke-width="2"/>' +
        '<g transform="translate(440 18)"><rect width="320" height="74" rx="6" fill="#2E4A3E" stroke="#7A5A3E" stroke-width="6"/><text x="160" y="34" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-size="20" font-weight="800" fill="#F4F1E6">HMGS · 120 soru</text><text x="160" y="58" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12" fill="#CFE3D6">155 dakika · baraj 70</text></g>' +
        '<g transform="translate(860 52)"><circle r="26" fill="#fff" stroke="#1E1A1C" stroke-width="3"/><path class="lt-yelkovan" d="M0 0 V-19" stroke="#1E1A1C" stroke-width="2.5" stroke-linecap="round"/><path d="M0 0 h11" stroke="#1E1A1C" stroke-width="2.5" stroke-linecap="round"/><circle r="2.5" fill="#C93B2B"/></g>' +
        '<g transform="translate(120 30)"><rect width="190" height="70" rx="4" fill="#D6E7F2" stroke="#7A6A9A" stroke-width="5"/><path d="M95 0 V70 M0 35 H190" stroke="#7A6A9A" stroke-width="3"/></g>';
      var ogr = [{ x: 170, ten: '#F0CBA8', sac: '#6A3E22', sacTip: 'uzun', cins: 'K', k: '#8E2433' }, { x: 420, ten: '#E6B48E', sac: '#2A1E18', cins: 'E', k: '#3A3F55', sacTip: 'kivircik' }, { x: 690, ten: '#D9A27E', sac: '#4A2C1A', cins: 'K', k: '#2F5A46', sacTip: 'topuz' }, { x: 960, ten: '#F1C7A1', sac: '#8A5A2A', cins: 'E', k: '#26306A' }];
      ogr.forEach(function (o, i) {
        s += '<g transform="translate(' + o.x + ' 160)">' + KISI({ x: 0, y: 0, olcek: .36, sevimli: true, cins: o.cins, gorunum: 'genc', ten: o.ten, sac: o.sac, sacTip: o.sacTip, kiyafet: o.k, alt: '#2A2E3C', ifade: 'ciddi' }) + '</g>' +
          '<g transform="translate(' + (o.x - 70) + ' 112)"><rect width="140" height="10" rx="3" fill="#8A5A3A"/><rect x="0" y="10" width="140" height="40" fill="#A6744C"/><rect x="38" y="-4" width="40" height="6" fill="#fff" transform="rotate(-3 58 -1)"/><path class="lt-kalem k' + (i % 3) + '" d="M70 -2 l16 -8" stroke="#E3A80F" stroke-width="3" stroke-linecap="round"/></g>';
      });
      return s;
    } }
];
var kanatKur = function (m) {
  var kap = $('.lx-kapilar.ek-kapi', m); if (!kap) return;
  $$('.ek-kg', kap).forEach(function (g, i) {
    if (g.classList.contains('lt-kanat') || !KANAT[i]) return;
    var k = KANAT[i], h3 = $('h3', g), L_ = $('.ek-kg-l', g); if (!L_) return;
    g.classList.add('lt-kanat'); g.setAttribute('data-kanat', String(i)); g.style.setProperty('--kc', k.c);
    var kartlar = $$('.ek-kk', L_), bas = kartlar.filter(function (b) { return $('.ek-et.devam', b); }).length;
    var b = D.createElement('div'); b.className = 'lt-kb';
    var svg = ''; try { svg = k.svg(); } catch (e) { svg = ''; }
    b.innerHTML = '<svg class="lt-kb-s" viewBox="0 0 1200 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + svg + '</svg><div class="lt-kb-y"><span class="lt-kb-k">' + X(k.ad) + '</span><span class="lt-kb-n">' + kartlar.length + ' oda · ' + bas + ' başlandı</span></div>';
    if (h3) $('.lt-kb-y', b).insertBefore(h3, $('.lt-kb-n', b));
    g.insertBefore(b, L_);
    kartlar.forEach(function (c) { c.classList.add('lt-kapi'); });
  });
};
var birak = function () { D.body.classList.remove('lx-tam', 'lt-kaydi'); };
window.addEventListener('scroll', function () { if (D.body.classList.contains('lx-tam')) kaydir(); }, { passive: true });

var oncekiCiz = G.ciz;
G.ciz = function () {
  var r = oncekiCiz.apply(this, arguments);
  try { if (G.S && G.S.ekran === 'lobi') kur($('#lx-main')); else birak(); } catch (e) { setTimeout(function () { throw e; }); }
  return r;
};
if (G.S && G.S.ekran === 'lobi') kur($('#lx-main'));
G.tamEkran = { kur: kur, kanatKur: kanatKur, KANAT: KANAT, GIT: GIT, KART: KART, NAV: NAV, katHTML: katHTML, onerilen: onerilen };
})();
