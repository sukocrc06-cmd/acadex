/* ==========================================================================
   ACADEX STAT · tanıtım sayfası sahnesi (index.html #stat, css/acadex-stat-tanitim.css), 16.12.2026
   "Veriden bulguya": sahne sabitlenir, kaydırma ilerlemesi (p) beş adımı yürütür:
   0 veri (satırlar dolar) · 1 analiz seçimi (sihirbaz soruları işaretlenir, test önerilir) ·
   2 grafik (kutu grafikleri çizilir, noktalar düşer) · 3 APA tablosu (satırlar + denetçi notu) ·
   4 bulgular (paragraf kendini yazar). Örnek sayılar kendi içinde tutarlıdır:
   n = 30 + 30, Ort. 42,1 / 47,8, SS 6,3 / 7,0 → t(58) = −3,32, p = ,002, d = 0,86 (SciPy ile denetlendi).
   Hareket azaltılınca sahne sabitlenmez; bu betik yalnız son durumu çizer.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document;
  var BALON = [
    'Verini getir: SPSS .sav, Excel ya da CSV. Değer etiketleri ve eksik değerler olduğu gibi gelir.',
    'Hangi testi seçeceğini bilmiyorsan üç soruda birlikte buluruz.',
    'Önce gözle bakalım: kontrol grubunun kaygısı daha yüksek görünüyor.',
    'APA tablon hazır. Varsayımları da senin yerine kontrol ettim.',
    'Bulgular paragrafın yazıldı. Word\'e aktar, tezine yapıştır.'
  ];
  var DUYGU = [['mutlu', 'selam'], ['dusunuyor', 'dusun'], ['odakli', 'isaret'], ['odakli', 'oku'], ['kutlama', 'oku']];
  var SEKME = [0, 2, 2, 2, 2]; /* üst sekme: Veri / Değişkenler / Çıktı */
  var METIN = 'Bağımsız örneklem t testi sonuçlarına göre deney grubunun kaygı puanları (Ort. = 42,1; SS = 6,3), kontrol grubunun puanlarından (Ort. = 47,8; SS = 7,0) anlamlı düzeyde düşüktür, t(58) = −3,32, p = ,002, d = 0,86. Etki büyüklüğü geniştir (Cohen, 1988).';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function italik(s) { return esc(s).replace(/(^|[\s,(])(t|p|d|SS|Ort\.)(?=\(| =)/g, '$1<i>$2</i>'); }
  function prof(o) { if (!W.AcadiaKit) return ''; o.bas = 'kep'; o.goz = 'gozluk'; o.boyun = 'papyon'; return W.AcadiaKit.svg(o); }

  /* kutu grafiği noktaları: belirlenimci, gruba göre yayılır */
  function noktalar(svg) {
    var g = svg.querySelector('[data-sta-nok]'); if (!g) return [];
    var Y = function (v) { return 260 - (v - 25) * 5.75; }, out = [], ns = 'http://www.w3.org/2000/svg';
    var grup = [[170, '#2F6BFF', [31, 34, 36, 37, 38, 39, 40, 41, 42, 42, 43, 44, 45, 47, 49, 51, 54]], [350, '#E07035', [36, 40, 42, 43, 45, 46, 47, 48, 48, 49, 50, 51, 52, 54, 56, 58, 60]]];
    var t = 0;
    grup.forEach(function (gr) {
      gr[2].forEach(function (v, i) {
        var c = D.createElementNS(ns, 'circle');
        c.setAttribute('cx', (gr[0] + 62 + ((i * 37) % 23) - 11).toFixed(1));
        c.setAttribute('cy', Y(v).toFixed(1)); c.setAttribute('r', '3.6'); c.setAttribute('fill', gr[1]);
        c.setAttribute('class', 'nok'); c.dataset.s = (t++ % 2 ? 1 : 0) + i * 2; g.appendChild(c); out.push(c);
      });
    });
    out.sort(function (a, b) { return a.dataset.s - b.dataset.s; });
    return out;
  }

  function kur() {
    var el = D.querySelector('[data-sta]'); if (!el) return;
    var track = el.querySelector('.sta-track'), plan = el.querySelectorAll('.sta-plan li'), N = 5,
      sakin = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches,
      k = el.querySelectorAll('.sta-k'), sat = el.querySelectorAll('.sta-sat'), sor = el.querySelectorAll('.sta-sor'),
      sonuc = el.querySelector('.sta-sonuc'), ciz = el.querySelectorAll('.sta-gr .ciz, .sta-gr .kutu'), apa = el.querySelectorAll('.sta-apa tbody tr'),
      yazi = el.querySelector('[data-sta-yazi]'), sek = el.querySelectorAll('.sta-sek span'), acd = el.querySelector('[data-sta-acd]'),
      balon = el.querySelector('[data-sta-balon]'), nok = noktalar(el.querySelector('.sta-gr')), son = -1, sonA = -1, sonY = -1;
    function adim(a) {
      if (a === sonA) return; sonA = a; el.dataset.a = a;
      plan.forEach(function (li, j) { li.classList.toggle('sta-su', j === a); li.classList.toggle('sta-gecti', j < a); var b = li.querySelector('button'); if (b) b.setAttribute('aria-current', j === a ? 'step' : 'false'); });
      sek.forEach(function (s, j) { s.classList.toggle('on', j === SEKME[a]); });
      if (acd) acd.innerHTML = prof({ mood: DUYGU[a][0], pose: DUYGU[a][1], size: 96 });
      if (balon) { balon.textContent = BALON[a]; balon.classList.remove('sta-yeni'); void balon.offsetWidth; balon.classList.add('sta-yeni'); }
    }
    function tik() {
      var p;
      if (sakin) p = .999; else { var r = track.getBoundingClientRect(), boy = track.offsetHeight - W.innerHeight; p = Math.min(.999, Math.max(0, -r.top / Math.max(1, boy))); }
      if (Math.abs(p - son) < .0004) return; son = p;
      var a = Math.min(N - 1, Math.floor(p * N)), q = p * N - a;
      el.style.setProperty('--p', p.toFixed(4));
      var u = function (i, bas, hiz) { return a > i ? 1 : a < i ? 0 : Math.max(0, Math.min(1, (q - (bas || 0)) * (hiz || 1.3))); };
      /* 0: satırlar dolar */
      var u0 = u(0, 0, 1.5);
      sat.forEach(function (s, i) { s.classList.toggle('on', u0 > i / (sat.length + 1)); });
      k[0].classList.toggle('sta-tam', u0 > .85);
      /* 1: sorular sırayla işaretlenir, öneri gelir */
      var u1 = u(1, 0, 1.4);
      sor.forEach(function (s, i) { s.classList.toggle('on', u1 > i * .22); s.classList.toggle('ok', u1 > i * .22 + .16); });
      sonuc.classList.toggle('on', u1 > .72);
      /* 2: kutular çizilir, noktalar düşer */
      var u2 = u(2, 0, 1.35);
      ciz.forEach(function (c) { c.style.strokeDashoffset = (1 - Math.min(1, u2 * 1.6)).toFixed(3); });
      nok.forEach(function (c, i) { c.classList.toggle('on', u2 > .45 + .4 * i / nok.length); });
      k[2].classList.toggle('sta-tam', u2 > .9);
      /* 3: APA satırları + denetçi */
      var u3 = u(3, 0, 1.4);
      apa.forEach(function (s, i) { s.classList.toggle('on', u3 > .1 + i * .25); });
      k[3].classList.toggle('sta-tam', u3 > .7);
      /* 4: paragraf yazılır */
      var u4 = u(4, .02, 1.35), n = Math.round(METIN.length * Math.min(1, u4));
      if (n !== sonY && yazi) { sonY = n; yazi.innerHTML = italik(METIN.slice(0, n)) + (n < METIN.length ? '<span class="sta-imlec"></span>' : ''); }
      k[4].classList.toggle('sta-tam', u4 >= 1);
      adim(a);
    }
    var bekle = false, iste = function () { if (!bekle) { bekle = true; W.requestAnimationFrame(function () { bekle = false; tik(); }); } };
    if (!sakin) {
      /* sahne ekrandayken dinle, uzaktayken boşta kal */
      var gorunur = true;
      if ('IntersectionObserver' in W) new IntersectionObserver(function (e) { gorunur = e[0].isIntersecting; if (gorunur) iste(); }, { rootMargin: '200px 0px' }).observe(el);
      W.addEventListener('scroll', function () { if (gorunur) iste(); }, { passive: true }); W.addEventListener('resize', iste);
    }
    plan.forEach(function (li, j) {
      var b = li.querySelector('button'); if (!b) return;
      b.addEventListener('click', function () {
        if (sakin) return;
        var t = track.getBoundingClientRect().top + W.scrollY, boy = track.offsetHeight - W.innerHeight, y = t + boy * (j + .6) / N;
        if (W.AXRITIM && W.AXRITIM.kaydir) W.AXRITIM.kaydir(y); else W.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
    tik(); adim(Math.min(N - 1, Math.floor((sakin ? .999 : son) * N)));
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', kur); else kur();
})();
