/* ===================== LexLab · TAM EKRAN GİRİŞ HOLÜ (12.12.2026) =====================
   Giriş holü sahnesi ekranın tamamını kaplar (svg slice); üstüne cam görünümlü katman:
   · üst çubuk sahnenin üstünde saydam: solda logo kartı, ortada gezinme hapı (Ana Sayfa · Dersler · Sınavlar ·
     Analizler · Profil), sağda simge düğmeleri ve unvan rozeti (aşağı kaydırınca düz zemine döner)
   · sağda HTML "Kat seçin" kartı (SVG'deki panel tam ekranda gizlenir): önerilen kat vurgulu, kilitli kat kilitli
   · altta üç kart: Hukuk Fakültesi Öğrencisi · Stajyer Avukat · HMGS Merkezi (Keşfet), Acadex Asistan (danışma),
     ilerleme raporu yuvarlak düğmesi, "Duruşma salonları" tabelası (moot court), aşağı kaydırma ipucu
   Düğmeler var olan kapıları tıklar (data-fakulte / data-arac / data-ek-kapi …), yoksa G.* işlevlerini çağırır;
   yeni özellik ya da kayıt yok. Yalnız S.ekran === 'lobi' iken body.lx-tam; başka ekranda eski düzen.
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
var birak = function () { D.body.classList.remove('lx-tam', 'lt-kaydi'); };
window.addEventListener('scroll', function () { if (D.body.classList.contains('lx-tam')) kaydir(); }, { passive: true });

var oncekiCiz = G.ciz;
G.ciz = function () {
  var r = oncekiCiz.apply(this, arguments);
  try { if (G.S && G.S.ekran === 'lobi') kur($('#lx-main')); else birak(); } catch (e) { setTimeout(function () { throw e; }); }
  return r;
};
if (G.S && G.S.ekran === 'lobi') kur($('#lx-main'));
G.tamEkran = { kur: kur, GIT: GIT, KART: KART, NAV: NAV, katHTML: katHTML, onerilen: onerilen };
})();
