/* ==========================================================================
   ACADEX · ana sayfa TEK RİTİM (js/acadex-ritim.js + css/acadex-ritim.css), 29.11.2026
   Kids tanıtım sayfasındaki düzenin (kids/assets/kids-yolculuk.js) ana sayfa karşılığı:
     - Tek ritim: aynı eğri, aynı süre, aynı aralık (RITIM). CSS karşılığı index.html :root
       --ease / --ease-io / --d-slow (expo.out = cubic-bezier(.16,1,.3,1), .9s).
     - Lenis (js/acadex-lenis.js): fare tekerleğinde yumuşak kaydırma, ScrollTrigger ile aynı saatte.
       index.html'deki eski elle yazılmış tekerlek yumuşatması Lenis varken kurulmaz (AXRITIM.lenisVar).
     - GSAP (js/acadex-gsap.js): her bölümde tek giriş. .rise / .rise-s öğeleri bölüm bölüm birlikte
       gelir; başlarken .on eklenir (bölümdeki süsler aynı anda), bitince satır içi stil silinir.
       index.html'deki IntersectionObserver bu sayfada .rise'ları GSAP'e bırakır.
     - React Bits'ten uyarlanan üç efekt, React'siz: hero başlığı kelime kelime yükselir (SplitText),
       "Ücretsiz başla" düğmesi imleci hafifçe izler (Magnet), hero zemin ışığı fareye uyar.
   Kapı: hareketi azalt açıksa, veri tasarrufu / zayıf cihazda (index.html'deki acx-lite ile aynı
   formül) ya da IntersectionObserver yoksa hiçbir şey yapmaz; sayfa eskisi gibi çalışır.
   GSAP yüklenemezse yedek(): .rise'lar eski IntersectionObserver gibi açılır, başlık görünür.
   W.AXRITIM = { ritim, aktif, lenisVar, gsap, kaydir(y), lenis() }
   ========================================================================== */
(function (W) {
  'use strict';
  var D = W.document, H = D.documentElement;
  var RITIM = { ease: 'expo.out', sure: 0.9, ara: 0.06 };
  function egri(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }   /* expo.out, Lenis için */
  var mq = function (q) { return !!(W.matchMedia && W.matchMedia(q).matches); };
  var nav = W.navigator || {};
  var lite = !!(nav.connection && nav.connection.saveData) || ((nav.hardwareConcurrency || 8) <= 4 && (nav.deviceMemory || 8) <= 4);
  var aktif = !mq('(prefers-reduced-motion: reduce)') && !lite && 'IntersectionObserver' in W;
  /* eski tekerlek yumuşatmasıyla aynı koşul: geniş ekran + fare */
  var lenisVar = aktif && mq('(min-width: 861px)') && mq('(pointer: fine)');
  var gs = null, ST = null, lenis = null;

  function kaydir(y) {
    if (lenis) lenis.scrollTo(y);
    else W.scrollTo({ top: y, behavior: aktif ? 'smooth' : 'auto' });
  }
  var A = W.AXRITIM = { ritim: RITIM, aktif: aktif, lenisVar: lenisVar, gsap: false, kaydir: kaydir, lenis: function () { return lenis; } };
  if (!aktif) return;
  H.classList.add('ax-ritim');
  /* yavaş ağda başlık uzun süre gizli kalmasın */
  setTimeout(function () { H.classList.add('ax-hazir'); }, 2500);

  function betik(src, var_) {
    return new Promise(function (ok, no) {
      if (var_()) return ok();
      var s = D.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { var_() ? ok() : no(new Error(src + ' boş')); }; s.onerror = no; D.head.appendChild(s);
      setTimeout(function () { no(new Error('zaman aşımı')); }, 8000);
    });
  }

  /* ---------------- Lenis ---------------- */
  function lenisKur() {
    if (!lenisVar || !W.Lenis) return;
    lenis = new W.Lenis({
      duration: RITIM.sure, easing: egri, autoRaf: false, allowNestedScroll: true,
      /* eski tekerleğin bıraktığı yerler: yazı alanı, seçim, yöntem şeridi, açılır pencereler */
      prevent: function (n) { return !!(n.matches && n.matches('textarea,select,[data-mt-stage],.mt-tabs,dialog,[role="dialog"],[aria-modal="true"],[data-lenis-prevent]')); }
    });
    lenis.on('scroll', ST.update);
    gs.ticker.add(function (t) { if (lenis) lenis.raf(t * 1000); });
    gs.ticker.lagSmoothing(0);
    /* sayfa içi bağlantılar aynı ritimle kayar (eski davranış: data-goto / data-mt-go kendi işini yapar) */
    D.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-goto') || a.hasAttribute('data-mt-go')) return;
      var id = a.getAttribute('href').slice(1), t = id ? D.getElementById(id) : null;
      if (!t) return;
      e.preventDefault(); lenis.scrollTo(t);   /* scroll-margin-top'u Lenis kendisi uygular */
      if (W.history && history.replaceState) history.replaceState(null, '', '#' + id);
    });
  }

  /* ---------------- React Bits uyarlamaları ---------------- */
  /* hero başlığı: kelimeler sırayla yükselir (SplitText, kelime kipi). Ekran okuyucu tek başlık okur. */
  function kelimeler(el, l) {
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var f = D.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { f.appendChild(D.createTextNode(w)); return; }
          var k = D.createElement('span'); k.className = 'ax-kelime'; k.textContent = w; f.appendChild(k); l.push(k);
        });
        n.parentNode.replaceChild(f, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName.toLowerCase() !== 'svg') kelimeler(n, l);
    });
    return l;
  }
  /* <br> boşluk sayılır ("getir,<br>sınava" → "getir, sınava") */
  function metin(el) {
    var t = '';
    [].forEach.call(el.childNodes, function (n) { t += n.nodeType === 3 ? n.textContent : n.tagName === 'BR' ? ' ' : n.nodeType === 1 ? metin(n) : ''; });
    return t;
  }
  function baslik() {
    var h = D.querySelector('[data-hero] h1');
    if (h && !h.dataset.kelime) {
      h.dataset.kelime = '1'; h.setAttribute('aria-label', metin(h).replace(/\s+/g, ' ').trim());
      var l = kelimeler(h, []);
      if (l.length) gs.fromTo(l, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: RITIM.ara, delay: 0.1 });
    }
    H.classList.add('ax-hazir');
  }
  /* düğme: imleci hafifçe izler, bırakınca yerine döner (Magnet) */
  function miknatis() {
    D.querySelectorAll('.cta-main').forEach(function (b) {
      if (b.dataset.mik) return; b.dataset.mik = '1'; b.classList.add('ax-mik');
      var qx = gs.quickTo(b, 'x', { duration: RITIM.sure, ease: RITIM.ease }), qy = gs.quickTo(b, 'y', { duration: RITIM.sure, ease: RITIM.ease });
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) / 4); qy((e.clientY - r.top - r.height / 2) / 4);
      });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }
  /* hero zemin ışığı fareye uyar (--ax-mx / --ax-my, css/acadex-ritim.css) */
  function zemin() {
    var h = D.querySelector('[data-hero]'); if (!h) return;
    var p = { x: 0, y: 0 }, yaz = function () { h.style.setProperty('--ax-mx', p.x.toFixed(3)); h.style.setProperty('--ax-my', p.y.toFixed(3)); };
    var qx = gs.quickTo(p, 'x', { duration: RITIM.sure, ease: RITIM.ease, onUpdate: yaz }), qy = gs.quickTo(p, 'y', { duration: RITIM.sure, ease: RITIM.ease, onUpdate: yaz });
    h.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = h.getBoundingClientRect(); qx((e.clientX - r.left) / r.width * 2 - 1); qy((e.clientY - r.top) / r.height * 2 - 1);
    });
    h.addEventListener('pointerleave', function () { qx(0); qy(0); });
  }

  /* ---------------- her bölümde tek giriş ---------------- */
  function girisler() {
    var bolum = [], ogeler = [], isaret = [];
    D.querySelectorAll('.rise, .rise-s > *').forEach(function (el) {
      var s = el.closest('section') || D.body, i = bolum.indexOf(s);
      if (i < 0) { i = bolum.push(s) - 1; ogeler.push([]); isaret.push([]); }
      ogeler[i].push(el);
      var m = el.classList.contains('rise') ? el : el.parentNode;
      if (isaret[i].indexOf(m) < 0) isaret[i].push(m);
    });
    bolum.forEach(function (s, i) {
      var o = ogeler[i], m = isaret[i];
      o.forEach(function (el) { el.style.transition = 'none'; });
      /* 27.11 (Kids) dersi: bitiş değeri açıkça verilir */
      gs.fromTo(o, { y: 32, autoAlpha: 0 }, {
        y: 0, autoAlpha: 1, stagger: RITIM.ara,
        scrollTrigger: { trigger: s, start: 'top 80%', once: true },
        onStart: function () { m.forEach(function (x) { x.classList.add('on'); }); },
        onComplete: function () { gs.set(o, { clearProps: 'transform,opacity,visibility,transition' }); }
      });
    });
  }

  /* GSAP yoksa: eski tek seferlik açılış */
  function yedek(e) {
    A.aktif = false; H.classList.add('ax-hazir'); H.classList.remove('ax-ritim');
    if (W.console) console.warn('Acadex ritim sade modda:', e && e.message);
    var io = new IntersectionObserver(function (g) { g.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } }); }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    D.querySelectorAll('.rise,.rise-s').forEach(function (el) { io.observe(el); });
  }

  function kur() {
    gs = W.gsap; ST = W.ScrollTrigger; gs.registerPlugin(ST); A.gsap = true;
    gs.defaults({ ease: RITIM.ease, duration: RITIM.sure });
    ST.config({ ignoreMobileResize: true });
    H.classList.add('ax-gsap');
    lenisKur(); baslik(); girisler();
    if (mq('(pointer: fine)')) { miknatis(); zemin(); }
    W.addEventListener('load', function () { ST.refresh(); });
  }

  function basla() {
    var y = [betik('/js/acadex-gsap.js', function () { return !!(W.gsap && W.ScrollTrigger); })];
    if (lenisVar) y.push(betik('/js/acadex-lenis.js', function () { return !!W.Lenis; }).catch(function (e) { if (W.console) console.warn('Lenis yok, doğal kaydırma:', e && e.message); }));
    Promise.all(y).then(kur, yedek);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', basla); else basla();
})(window);
