/* ==========================================================================
   ATÖLYE · tanıtım sayfası sahnesi (index.html #atolye), 02.12.2026
   "Temelden çatıya": pafta sabitlenir, kaydırma ilerlemesi (p) stüdyo binasını kesitte kat kat kurar.
   Adımlar uygulamanın kendi kat düzeniyle aynı (cad/atolye/index.html → ODA):
   0 zemin kat (maket atölyesi, kütüphane) · 1 birinci kat (çizim salonu, hesap ofisi) ·
   2 ikinci kat (jüri odası, iklim laboratuvarı) · 3 üçüncü kat (program masası, CAD stüdyosu) ·
   4 çatı terası ("Eskizden yapıya"), sonra vinç çekilir, ışıklar yanar, paftaya ruhsat mührü basılır.
   Her katta: duvarlar eskiz gibi çizilir (--cz) → vinç döşemeyi indirir (--in) → oda içleri belirir (--ic).
   Hareket azaltılınca CSS sahneyi sabitlemez; bu betik yalnız bitmiş binayı çizer.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, N = 5;
  /* kat üst kotu (yerel 0); duvarlar 0…80, döşeme −8…0; çatının yereli döşeme üstü */
  var Y = [390, 302, 214, 126, 118];
  var KOT = ['±0.00', '+3.50', '+7.00', '+10.50', '+14.00'];
  var ODA = [['Maket atölyesi', 'Kütüphane'], ['Çizim salonu', 'Hesap ofisi'], ['Jüri odası', 'İklim laboratuvarı'], ['Program masası', 'CAD stüdyosu']];
  var NOT = ['temel atıldı · zemin kat yerinde', 'birinci kat: hoca tahtada, hesap masada', 'ikinci kat: jüri seni bekliyor', 'üçüncü kat: pafta ve CAD hazır', 'çatı terası tamam · ışıklar yandı'];
  var KANCA0 = 58;   /* vinç kancasının en üst konumu */
  var L = 158, R = 354, OW = 168;   /* sol ve sağ oda başlangıcı, oda genişliği */

  function kisi(x, y, ten, giy) { return '<g class="atn-kisi"><circle cx="' + x + '" cy="' + (y - 17) + '" r="4.6" fill="' + ten + '"/><path d="M' + (x - 6) + ' ' + y + 'v-6a6 6 0 0 1 12 0v6z" fill="' + giy + '"/></g>'; }
  function etiket(x, s) { var w = Math.round(s.length * 5.6 + 14); return '<g class="atn-et"><rect x="' + (x + 6) + '" y="4" width="' + w + '" height="13" rx="6.5"/><text x="' + (x + 13) + '" y="13.4">' + s + '</text></g>'; }
  /* oda içleri (yerel: tavan 0, döşeme 80) */
  var IC = [
    function () {
      var s = '<rect x="172" y="54" width="96" height="5" fill="#7A5A3A"/><path d="M178 59V80M262 59V80" stroke="#5A4A3A" stroke-width="3"/>' +
        '<rect x="184" y="36" width="18" height="18" fill="#F4F0E4" stroke="#6B5A44"/><path d="M210 54V34l13-10 13 10v20z" fill="#E8DCC4" stroke="#6B5A44"/><rect x="244" y="44" width="16" height="10" fill="#D9C7A4" stroke="#6B5A44"/>' + kisi(296, 80, '#E2B48C', '#C88A2E');
      var b = '', c = ['#C8573A', '#2E5E78', '#D9A23A', '#4E7A4A', '#7A4A7A'];
      [366, 446].forEach(function (x0, r) { b += '<rect x="' + x0 + '" y="22" width="62" height="58" fill="#8A6A4A"/>'; for (var sh = 0; sh < 3; sh++) for (var i = 0; i < 6; i++) b += '<rect x="' + (x0 + 4 + i * 9.6) + '" y="' + (26 + sh * 18) + '" width="7" height="14" fill="' + c[(i + sh + r) % 5] + '"/>'; });
      return s + b + kisi(436, 80, '#F0C8A4', '#7A4A7A');
    },
    function () {
      return '<rect x="170" y="22" width="94" height="36" fill="#1F3A2E" stroke="#6B5A44" stroke-width="3"/><path class="atn-teb" pathLength="1" d="M178 50h22v-16h22v16h22" fill="none" stroke="#E8EEF7" stroke-width="1.6"/><path d="M178 30h76" stroke="#E8EEF7" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>' +
        '<g transform="rotate(-12 296 50)"><rect x="276" y="44" width="40" height="22" fill="#F4F0E4" stroke="#B8AE98"/><path d="M281 52l26-4" stroke="#16325C" stroke-width="1.3"/></g><path d="M282 64l-4 16M310 60l4 20" stroke="#5A4A3A" stroke-width="3"/>' + kisi(270, 80, '#D9A57C', '#6B4A2E') +
        '<rect x="370" y="56" width="78" height="5" fill="#7A5A3A"/><path d="M376 61V80M442 61V80" stroke="#5A4A3A" stroke-width="3"/><rect x="390" y="30" width="38" height="26" rx="2" fill="#24324A"/><rect x="393" y="33" width="32" height="18" fill="#7FB3E0"/>' +
        '<text class="atn-mono" x="486" y="36" text-anchor="middle">TAKS · KAKS</text><text class="atn-mono" x="486" y="50" text-anchor="middle">2h + b = 63</text>' + kisi(462, 80, '#E2B48C', '#3A3A3A');
    },
    function () {
      return '<rect x="168" y="22" width="56" height="38" fill="#F4F0E4" stroke="#8A7A64"/><path d="M176 52h40V30h-20v10h-20z" fill="none" stroke="#16325C" stroke-width="1.6"/>' + kisi(236, 80, '#E7BD98', '#C8573A') +
        kisi(266, 58, '#E2B48C', '#3A3A3A') + kisi(288, 58, '#EBC29E', '#2E4A6B') + kisi(310, 58, '#D49A6A', '#4E7A4A') +
        '<rect x="254" y="54" width="68" height="7" fill="#5A3E2A"/><path d="M260 61V80M316 61V80" stroke="#5A3E2A" stroke-width="3.5"/>' +
        '<path d="M368 72a44 44 0 0 1 88 0" fill="none" stroke="#C9B48A" stroke-dasharray="3 4"/><circle class="atn-gunes" cx="412" cy="28" r="7" fill="#F2C14E"/>' +
        '<rect x="476" y="44" width="18" height="36" fill="#16325C"/><path class="atn-golge" d="M494 80h22" stroke="#24324A" stroke-width="6" opacity=".3"/><path d="M412 28L494 44" stroke="#C8573A" stroke-width="1" stroke-dasharray="4 3"/>';
    },
    function () {
      return '<g fill="none" stroke="#16325C" stroke-width="1.6"><circle cx="190" cy="44" r="14"/><circle cx="224" cy="30" r="9"/><circle cx="230" cy="62" r="11"/><path d="M203 39l12-5M201 52l19 6"/></g>' +
        '<rect x="256" y="24" width="58" height="40" fill="#F4F0E4" stroke="#8A7A64"/><rect x="262" y="30" width="30" height="28" fill="#E1E8F0"/><rect x="296" y="50" width="12" height="8" fill="#C8573A"/>' +
        '<rect x="368" y="20" width="112" height="44" rx="3" fill="#0F1B2E"/><path class="atn-cad" pathLength="1" d="M378 54h26v-18h28v-8h36" fill="none" stroke="#41D98C" stroke-width="1.8"/><path d="M378 30h92" stroke="#2E5E78" stroke-width=".7"/>' +
        '<rect x="384" y="70" width="56" height="4" fill="#7A5A3A"/>' + kisi(500, 80, '#F0C8A4', '#16325C');
    }
  ];
  function kat(k) {
    var dus = Y[k] - 48 - KANCA0, s = '<g class="atn-kat" data-k="' + k + '" transform="translate(0 ' + Y[k] + ')" style="--dus:' + dus + '">';
    s += '<g class="atn-ic"><rect class="atn-oda" x="' + L + '" y="0" width="' + OW + '" height="80"/><rect class="atn-oda" x="' + R + '" y="0" width="' + OW + '" height="80"/>' +
      '<rect class="atn-isik" x="' + L + '" y="0" width="' + OW + '" height="80"/><rect class="atn-isik" x="' + R + '" y="0" width="' + OW + '" height="80"/>' + IC[k]() + etiket(L, ODA[k][0]) + etiket(R, ODA[k][1]) + '</g>';
    var mer = 'M330 80'; for (var i = 0; i < 8; i++) mer += 'h3v-10';
    s += '<g class="atn-cz"><path class="d" pathLength="1" d="M154 80V-4"/><path class="d" pathLength="1" d="M526 80V-4"/><path class="b" pathLength="1" d="M326 0V50"/><path class="b" pathLength="1" d="M354 0V50"/><path class="m" pathLength="1" d="' + mer + '"/></g>';
    s += '<g class="atn-dos"><rect class="atn-doseme" x="146" y="-8" width="388" height="8"/><g class="atn-ask"><path d="M150 -8L340 -48L530 -8"/><circle cx="340" cy="-48" r="3"/></g></g>';
    s += '<g class="atn-kot"><path d="M548 80l-5-8h10z"/><path d="M538 80h30" stroke-width="1"/><text x="556" y="72">' + KOT[k] + '</text></g>';
    return s + '</g>';
  }
  function cati() {
    var dus = Y[4] - 66 - KANCA0;
    return '<g class="atn-kat atn-cati" data-k="4" transform="translate(0 ' + Y[4] + ')" style="--dus:' + dus + '">' +
      '<g class="atn-ic"><path d="M168 0v-10M168 -10h150" stroke="#16325C" stroke-width="1.2" fill="none"/><g class="atn-saksi"><rect x="176" y="-8" width="14" height="8" fill="#8A6A4A"/><circle cx="183" cy="-14" r="8" fill="#4E7A4A"/><rect x="456" y="-8" width="14" height="8" fill="#8A6A4A"/><circle cx="463" cy="-14" r="8" fill="#5E8A56"/></g>' +
      kisi(212, 0, '#E7BD98', '#C8573A') + kisi(232, 0, '#D9A57C', '#2E5E78') +
      '<g class="atn-bayrak"><path d="M500 0V-50" stroke="#16325C" stroke-width="2"/><path d="M500 -48l24 7-24 7z" fill="#C8573A"/></g></g>' +
      '<g class="atn-cz"><path class="d" pathLength="1" d="M154 0V-22"/><path class="d" pathLength="1" d="M526 0V-22"/><path class="m" pathLength="1" d="M158 -20H522"/></g>' +
      '<g class="atn-dos"><rect x="270" y="-42" width="168" height="24" rx="3" fill="#F4F0E4" stroke="#16325C" stroke-width="1.6"/><text class="atn-el" x="354" y="-25" text-anchor="middle">eskizden yapıya →</text><path d="M290 -18V0M418 -18V0" stroke="#16325C" stroke-width="2"/>' +
      '<g class="atn-ask"><path d="M270 -42L354 -66L438 -42"/><circle cx="354" cy="-66" r="3"/></g></g>' +
      '<g class="atn-kot"><path d="M548 0l-5-8h10z"/><path d="M538 0h30" stroke-width="1"/><text x="556" y="-8">' + KOT[4] + '</text></g></g>';
  }
  function vinc() {
    var kafes = '';
    for (var y = 470; y > 40; y -= 18) kafes += 'M60 ' + y + 'L72 ' + (y - 18) + 'M72 ' + y + 'L60 ' + (y - 18);
    for (var x = 72; x < 560; x += 18) kafes += 'M' + x + ' 30L' + (x + 9) + ' 38L' + (x + 18) + ' 30';
    return '<g class="atn-vinc"><path class="atn-vk" d="M60 470V22M72 470V22M40 30H560M40 38H560' + kafes + '"/><path class="atn-vk" d="M66 22V8L40 30M66 8L300 30"/><rect x="28" y="38" width="22" height="16" fill="#E07035"/><rect x="72" y="40" width="16" height="14" rx="2" fill="#E07035"/>' +
      '<rect class="atn-araba" x="332" y="38" width="16" height="7" fill="#16325C"/><line class="atn-kablo" data-atn-kablo x1="340" y1="45" x2="340" y2="' + KANCA0 + '"/></g>';
  }
  function svg() {
    var s = '<defs><pattern id="atn-tar" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#8A7A64" stroke-width="1.2"/></pattern>' +
      '<radialGradient id="atn-isikg" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient></defs>';
    s += '<rect x="20" y="470" width="600" height="30" fill="url(#atn-tar)" opacity=".55"/><path class="atn-zemin" d="M20 470H620"/>';
    s += '<rect class="atn-temel" x="140" y="470" width="400" height="12"/><rect class="atn-temel" x="146" y="482" width="30" height="10"/><rect class="atn-temel" x="504" y="482" width="30" height="10"/>';
    s += '<g class="atn-agac"><path d="M616 470v-30" stroke="#6B4A2E" stroke-width="5"/><circle cx="616" cy="430" r="16" fill="#4E7A4A"/><circle cx="606" cy="446" r="10" fill="#5E8A56"/></g>';
    s += vinc();
    for (var k = 0; k < 4; k++) s += kat(k);
    s += cati();
    s += '<g class="atn-kuzey" transform="translate(610 74)"><circle r="11"/><path d="M0 -9L4 6L0 3L-4 6Z"/><text y="-14" text-anchor="middle">K</text></g>';
    s += '<g class="atn-antet"><rect x="384" y="506" width="244" height="28"/><path d="M520 506v28M574 506v28"/><text class="b" x="392" y="518">ACADEX ATÖLYE</text><text x="392" y="529">stüdyo binası · kesit A–A</text>' +
      '<text x="528" y="517">ölçek</text><text class="b" x="528" y="529">1/100</text><text x="582" y="517">pafta</text><text class="b" x="582" y="529" data-atn-no>01/05</text></g>';
    s += '<g class="atn-muhur"><rect x="268" y="503" width="100" height="26" rx="4"/><text x="318" y="521" text-anchor="middle">RUHSAT ✓</text></g>';
    return s;
  }
  function kis(v) { return Math.min(1, Math.max(0, v)); }
  function yumusak(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function kur() {
    var el = D.querySelector('[data-atn]'); if (!el) return;
    var cizim = el.querySelector('[data-atn-svg]'); if (!cizim) return;
    cizim.innerHTML = svg();
    var track = el.querySelector('.atn-track'), plan = el.querySelectorAll('.atn-plan li'),
      sakin = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches,
      katlar = cizim.querySelectorAll('.atn-kat'), kablo = cizim.querySelector('[data-atn-kablo]'), no = cizim.querySelector('[data-atn-no]'),
      not = el.querySelector('[data-atn-not]'), mob = el.querySelector('[data-atn-mob]'), son = -1, sonA = -1;
    function adim(a) {
      if (a === sonA) return; sonA = a; el.dataset.a = a;
      plan.forEach(function (li, j) { li.classList.toggle('atn-su', j === a); li.classList.toggle('atn-gecti', j < a); var b = li.querySelector('button'); if (b) b.setAttribute('aria-current', j === a ? 'step' : 'false'); });
      if (no) no.textContent = '0' + (a + 1) + '/05';
      if (not) { not.textContent = NOT[a]; not.classList.remove('atn-yeni'); void not.offsetWidth; not.classList.add('atn-yeni'); }
      if (mob && plan[a]) { var p = plan[a].querySelector('p'); mob.innerHTML = p ? p.innerHTML : ''; }   /* metin sayfanın kendi listesinden: güvenli */
    }
    function tik() {
      var p;
      if (sakin) p = .999; else { var r = track.getBoundingClientRect(), boy = track.offsetHeight - W.innerHeight; p = Math.min(.999, Math.max(0, -r.top / Math.max(1, boy))); }
      if (Math.abs(p - son) < .0004) return; son = p;
      var a = Math.min(N - 1, Math.floor(p * N)), q = p * N - a, kanca = KANCA0;
      el.style.setProperty('--p', p.toFixed(4));
      katlar.forEach(function (g, k) {
        var cz, ini, ic;
        if (k < a || sakin) { cz = ini = ic = 1; } else if (k > a) { cz = ini = ic = 0; }
        else { cz = kis(q / .4); ini = yumusak(kis((q - .2) / .45)); ic = kis((q - .6) / .32); }
        g.style.setProperty('--cz', cz.toFixed(3)); g.style.setProperty('--in', ini.toFixed(3)); g.style.setProperty('--ic', ic.toFixed(3));
        if (k === a && ini > 0 && ini < 1) kanca = Y[k] - (k === 4 ? 66 : 48) - (1 - ini) * (Y[k] - (k === 4 ? 66 : 48) - KANCA0);
      });
      if (kablo) kablo.setAttribute('y2', kanca.toFixed(1));
      var isik = sakin ? 1 : a === N - 1 ? kis((q - .7) / .2) : 0;
      el.style.setProperty('--isik', isik.toFixed(3));
      el.classList.toggle('atn-bitti', isik > .05);
      el.classList.toggle('atn-ruhsat', isik > .6);
      adim(a);
    }
    var bekle = false, iste = function () { if (!bekle) { bekle = true; W.requestAnimationFrame(function () { bekle = false; tik(); }); } };
    if (!sakin) { W.addEventListener('scroll', iste, { passive: true }); W.addEventListener('resize', iste); }
    plan.forEach(function (li, j) {
      var b = li.querySelector('button'); if (!b) return;
      b.addEventListener('click', function () {
        if (sakin) return;
        var t = track.getBoundingClientRect().top + W.scrollY, boy = track.offsetHeight - W.innerHeight;
        W.scrollTo({ top: t + boy * (j + .97) / N - 2, behavior: 'smooth' });
      });
    });
    tik(); adim(Math.min(N - 1, Math.floor((sakin ? .999 : son) * N)));
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', kur); else kur();
})();
