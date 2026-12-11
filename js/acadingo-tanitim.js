/* ==========================================================================
   ACADINGO · tanıtım sayfası sahnesi (index.html #acadingo), 11.12.2026
   "Üç sınav, üç yol": sahne sabitlenir; kaydırma ilerlemesi (--p) Acadia'yı gövde yoldan
   kavşağa, sonra YDS, IELTS ve TOEFL kollarında sırayla yürütür.
   Adım 0 kavşak; adım 1–12 = sınav k (0–2) × panel j (0–3). Kol bitince bayrak kalkar,
   yeni kola geçerken Acadia kolun başına "zıplar" (.atla). Sınav çipleri o kolun başına kaydırır.
   Hareket azaltılınca CSS kartları alt alta gösterir; bu betik yalnız etiketleri günceller.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document;
  function kur() {
    var el = D.querySelector('[data-acg]'); if (!el) return;
    var track = el.querySelector('.acg-track'), kartlar = el.querySelectorAll('.acg-kart'), cipler = el.querySelectorAll('.acg-sinav li'),
      govde = el.querySelector('.acg-yol .iz.govde'), acadia = el.querySelector('.acg-yol .acadia-y'),
      sakin = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches,
      N = kartlar.length, BAS = .2, SON = .9, son = -1, sonA = -1, sonK = -2, atlaT = 0, kollar = [];
    /* kollar: yol ölçüsü zemindeki pathLength'siz kopyadan alınır */
    el.querySelectorAll('.acg-yol .kol').forEach(function (g, i) {
      var z = el.querySelector('.acg-yol .zemin [data-kol="' + i + '"]'), uz = z && z.getTotalLength ? z.getTotalLength() : 0;
      kollar.push({ g: g, z: z, uz: uz, iz: g.querySelector('.iz'), duraklar: g.querySelectorAll('.durak'), bayrak: g.querySelector('.bayrak') });
    });
    var K = kollar.length, P = K ? (N - 1) / K : 4;   /* kol başına panel */
    var gz = el.querySelector('.acg-yol .zemin path:not([data-kol])'), guz = gz && gz.getTotalLength ? gz.getTotalLength() : 0;
    function nokta(z, uz, f) { return z.getPointAtLength(uz * f); }
    function koy(g, q, dy) { g.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + (q.y + (dy || 0)).toFixed(1) + ')'); }
    /* durakları ve bayrakları yerleştir: durak j, kolun BAS + (j+.5)/P × (SON − BAS) noktasında (kavşak virajı boş kalır) */
    function f(q) { return BAS + q * (SON - BAS); }
    kollar.forEach(function (o) {
      if (!o.uz) return;
      o.duraklar.forEach(function (d, j) { koy(d, nokta(o.z, o.uz, f((j + .5) / P))); });
      if (o.bayrak) koy(o.bayrak, nokta(o.z, o.uz, 1));
    });
    function ciz(a) {
      if (a === sonA) return; sonA = a;
      var k = a === 0 ? -1 : Math.floor((a - 1) / P), j = a === 0 ? -1 : (a - 1) % P;
      el.dataset.a = a; el.dataset.k = k;
      kartlar.forEach(function (kt, i) { kt.classList.toggle('on', i === a); kt.classList.toggle('gecti', i < a); kt.setAttribute('aria-hidden', i === a ? 'false' : 'true'); });
      cipler.forEach(function (li, i) { li.classList.toggle('on', i === k); li.classList.toggle('gecti', i < k); var b = li.querySelector('button'); if (b) b.setAttribute('aria-current', i === k ? 'step' : 'false'); });
      kollar.forEach(function (o, i) {
        o.g.classList.toggle('on', i === k); o.g.classList.toggle('gecti', i < k);
        o.duraklar.forEach(function (d, jj) { d.classList.toggle('on', i === k && jj === j); d.classList.toggle('gecti', i < k || (i === k && jj < j)); });
        if (o.bayrak) o.bayrak.classList.toggle('cek', i < k || (i === k && j === P - 1));
      });
      /* kola giriş ya da başka kola geçiş: Acadia yeni kolun başına zıplar */
      if (acadia && k !== sonK && sonK > -2 && k >= 0) {
        acadia.classList.remove('atla'); void acadia.getBBox(); acadia.classList.add('atla');
        clearTimeout(atlaT); atlaT = setTimeout(function () { acadia.classList.remove('atla'); }, 600);
      }
      sonK = k;
    }
    function tik() {
      if (sakin) return;
      var r = track.getBoundingClientRect(), boy = track.offsetHeight - W.innerHeight, p = Math.min(1, Math.max(0, -r.top / Math.max(1, boy)));
      if (Math.abs(p - son) < .0005) return; son = p;
      el.style.setProperty('--p', p.toFixed(4));
      var a = Math.min(N - 1, Math.floor(p * N)), x = p * N;
      if (a === 0) {
        var g = Math.min(1, x);
        if (govde) govde.style.setProperty('--q', g.toFixed(4));
        kollar.forEach(function (o) { if (o.iz) o.iz.style.setProperty('--q', 0); });
        if (acadia && guz) koy(acadia, gz.getPointAtLength(guz * g), -30);
      } else {
        var k = Math.floor((a - 1) / P), q = Math.min(1, Math.max(0, (x - 1 - k * P) / P));
        if (govde) govde.style.setProperty('--q', 1);
        kollar.forEach(function (o, i) { if (o.iz) o.iz.style.setProperty('--q', i < k ? 1 : i === k ? f(q).toFixed(4) : 0); });
        var o = kollar[k]; if (acadia && o && o.uz) koy(acadia, nokta(o.z, o.uz, f(q)), -30);
      }
      ciz(a);
    }
    var bekle = false, iste = function () { if (!bekle) { bekle = true; W.requestAnimationFrame(function () { bekle = false; tik(); }); } };
    W.addEventListener('scroll', iste, { passive: true }); W.addEventListener('resize', iste);
    cipler.forEach(function (li, i) {
      var b = li.querySelector('button'); if (!b) return;
      b.addEventListener('click', function () {
        var hedef = 1 + i * P;
        if (sakin) { if (kartlar[hedef]) kartlar[hedef].scrollIntoView({ block: 'center' }); return; }
        var top = track.getBoundingClientRect().top + W.scrollY, boy = track.offsetHeight - W.innerHeight;
        W.scrollTo({ top: top + boy * (hedef + .5) / N, behavior: 'smooth' });
      });
    });
    ciz(0); tik();
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', kur); else kur();
})();
