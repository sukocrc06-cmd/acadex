/* ==========================================================================
   BÖLÜM RAYI · ana sayfa içindekiler (css/acadex-bolum-ray.css), 16.12.2026
   Sayfadaki bölümlerden sağ kenarda dikey bir içindekiler kurar. Bulunulan bölüm
   (ekranın ortasındaki çizgi hangi bölümdeyse) vurgulanır, çentiği bölümdeki
   ilerlemeyle dolar; bölüm değişince adı 1,6 sn görünür. Tıklama AXRITIM.kaydir ile
   sayfanın kendi kaydırma ritmini kullanır. Sayfada olmayan bölüm atlanır; yeni bölüm
   eklemek için BOLUM listesine bir satır yeter.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document;
  var BOLUM = [
    ['[data-hero]', 'Giriş'], ['#alan-paketleri', 'Alan paketleri'], ['#nasil', 'Nasıl çalışır'], ['#alanlar', 'Neden Acadex'],
    ['#yontemler', 'Çalışma yöntemleri'], ['#akis', 'Acadex akışı'], ['#formulo', 'Formulo'], ['#atolye', 'Atölye'],
    ['#medlab', 'MedLab'], ['#acadingo', 'Acadingo'], ['#stat', 'Acadex Stat'], ['#gizlilik', 'Gizlilik'],
    ['#soru', 'Soru sor'], ['#dert', 'Derdini seç'], ['#kayit', 'Başla']
  ];
  function koyuMu(el) {
    var c = W.getComputedStyle(el).backgroundColor, m = c && c.match(/\d+(\.\d+)?/g);
    if (!m || (m.length > 3 && +m[3] === 0)) return el.classList.contains('dk');
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) < 110;
  }
  function kur() {
    var liste = BOLUM.map(function (b) { var el = D.querySelector(b[0]); return el ? { el: el, ad: b[1] } : null; }).filter(Boolean);
    if (liste.length < 3) return;
    var nav = D.createElement('nav'); nav.className = 'bry'; nav.setAttribute('aria-label', 'Sayfa bölümleri');
    var ol = D.createElement('ol'); nav.appendChild(ol);
    liste.forEach(function (b, i) {
      var li = D.createElement('li'), a = D.createElement('a');
      a.href = b.el.id ? '#' + b.el.id : '#top'; a.innerHTML = '<span></span><i><b></b></i>'; a.querySelector('span').textContent = b.ad;
      a.setAttribute('aria-label', b.ad);
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var y = b.el.getBoundingClientRect().top + W.scrollY - (i ? 0 : 1e6);
        y = Math.max(0, y);
        if (W.AXRITIM && W.AXRITIM.kaydir) W.AXRITIM.kaydir(y); else W.scrollTo({ top: y, behavior: 'smooth' });
        if (b.el.id && W.history && history.replaceState) history.replaceState(null, '', '#' + b.el.id);
      });
      b.a = a; b.koyu = null; li.appendChild(a); ol.appendChild(li);
    });
    D.body.appendChild(nav);
    var ust = [], su = -1, duyurT = 0, bekle = false;
    function olc() {
      ust = liste.map(function (b) { var r = b.el.getBoundingClientRect(); b.koyu = koyuMu(b.el); return { y: r.top + W.scrollY, h: b.el.offsetHeight }; });
    }
    function tik() {
      bekle = false;
      var orta = W.scrollY + W.innerHeight * .5, yeni = 0;
      for (var i = 0; i < ust.length; i++) if (ust[i].y <= orta) yeni = i;
      nav.classList.toggle('goster', W.scrollY > W.innerHeight * .5);
      var o = ust[yeni], p = o ? Math.min(1, Math.max(0, (orta - o.y) / Math.max(1, o.h))) : 0;
      liste[yeni].a.style.setProperty('--bp', p.toFixed(3));
      if (yeni !== su) {
        liste.forEach(function (b, j) { b.a.classList.toggle('su', j === yeni); b.a.classList.toggle('gecti', j < yeni); if (j === yeni) b.a.setAttribute('aria-current', 'location'); else b.a.removeAttribute('aria-current'); });
        if (su >= 0) {
          liste.forEach(function (b) { b.a.classList.remove('duyur'); });
          liste[yeni].a.classList.add('duyur'); clearTimeout(duyurT);
          duyurT = setTimeout(function () { liste[yeni].a.classList.remove('duyur'); }, 1600);
        }
        su = yeni; nav.classList.toggle('koyu', !!liste[yeni].koyu);
      }
    }
    function iste() { if (!bekle) { bekle = true; W.requestAnimationFrame(tik); } }
    olc(); tik();
    W.addEventListener('scroll', iste, { passive: true });
    W.addEventListener('resize', function () { olc(); iste(); });
    W.addEventListener('load', function () { olc(); iste(); });
    /* sahneler yüklenip boy değiştirince yeniden ölç */
    if ('ResizeObserver' in W) { var t = 0; new ResizeObserver(function () { clearTimeout(t); t = setTimeout(function () { olc(); iste(); }, 150); }).observe(D.body); }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', kur); else kur();
})();
