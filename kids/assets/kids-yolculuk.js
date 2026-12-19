/* ==========================================================================
   ACADEX KIDS · tanıtım sayfası UZAY YOLCULUĞU (kids/assets/kids-yolculuk.js + .css), 20.11.2026
   Kaydırmak = yolculuk. Sayfa derin uzayda geçer; her bölüm bir gezegen.
     - Evren: üç katman yıldız (paralaks, kendi tuvali), bölümün renginde yumuşakça değişen nebula
     - Astronot rehber: sağ altta süzülür; kaydırınca jetpack yanar, yeni bölümde el sallar,
       konuşma balonunda "Hadi buraya!" der; ilk sahnede gezegene dalar
     - Sahneler (masaüstünde ekrana oturur, kaydırdıkça oynar):
         1 Okulla aynı gün: astronot gezegene dalar, gezegen ekranı kaplar, bölüm açılır
         2 Kolay giriş: gezegen yavaşça bir giriş kartına dönüşür (yüz, iki gizli resim, QR)
         3 Söyle: dev mikrofon, balonlar esneyerek yükselir, kaydırdıkça / dokununca patlar
         4 Masal: kitap açılır, otobüs yolda gelir ("Otobüs → bus"), sonra tren ve kuş
     - El çizimi sloganlar (SVG çizgi animasyonu), dokunulan sürprizler (yıldız, ateş topu,
       UFO → yıldız patlaması), imleç yıldız tozu, şişme ve jöle düğmeler (CSS)
   Altyapı: GSAP + ScrollTrigger yerel dosyadan (kids-gsap.js), yalnız bu sayfa açılınca yüklenir.
   Telefonda sahneler oturmaz, hafif açılış animasyonları oynar.
   27.11.2026 telefon/tablet akıcılığı: sahneleri ekrana oturtma (pin) + kaydırmayla oynatma (scrub) +
   yakalama (snap) yalnız fare/izleme dörtgeni olan geniş ekranda. Dokunmatik tablette aynı dört sahne
   bölüm görününce kendiliğinden bir kez oynar; parmağın kaydırması asla geri çekilmez/oturtulmaz.
   Adres çubuğu kayarken (yalnız yükseklik değişir) ScrollTrigger yenilenmez, yıldızlar yeniden
   dağılmaz; dokunmatik cihazda kaydırma yokken yıldız döngüsü seyrekleşir (pil). Hareketi azalt açıksa GSAP hiç
   yüklenmez; her sahne bitmiş hâliyle durur (CSS'in varsayılanı bitmiş hâldir).
   Çizimler Acadex'in kendi çizimleri (kids-ciz, kids-resim, kids-uzay); dış kaynak yok.
   29.11.2026 tek ritim: bütün hareketler RITIM'i kullanır (GSAP varsayılanı, Lenis, CSS --kr-egri/--kr-sure
   kids-yolculuk.css'te; expo.out = cubic-bezier(.16,1,.3,1)). Her bölümde tek hareket: eski bölümler
   GSAP'le tek seferde gelir (girisler; kids-scroll'un CSS girişi bu sayfada kapalı). Lenis (kids-lenis.js)
   yumuşak tekerlek, ScrollTrigger ile aynı saatte; tanıtım gizliyken (oyun/panel) kapatılır.
   React Bits'ten uyarlanan üç efekt, React'siz: başlıkta harf harf giriş (SplitText → harfler),
   düğmelerde mıknatıs (Magnet → miknatis), zeminde fareye uyan yıldızlar (Particles hover → fare).
   29.11.2026 (2): yukarıdaki dört sahnenin oturtma/scrub/snap zaman çizelgeleri kaldırıldı (dalış, kart
   dönüşümü, kaydırınca patlayan balonlar, gelen otobüs dahil). Her ekranda sahne içeriği diğer bölümler
   gibi tek seferde gelir; çizimler CSS'teki bitmiş hâlinde durur. Balonlar dokununca yine patlar.
   19.12.2026 (#256): dört sahneye sahneye özel, ekrana girince bir kez oynayan sıralı giriş geri geldi
   (sahneGirisleri); pin/scrub/snap yine yok.
   W.KIDS_YOLCULUK = { kur, durum, ritim }
   ========================================================================== */
(function (W) {
  'use strict';
  var D = W.document, H = D.documentElement;
  var SAKIN = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DAR = function () { return W.innerWidth <= 760; };
  /* sınıf hemen: kids-scroll.js gökyüzü / hero / yumuşak tekerleği bu sayfada açmaz */
  H.classList.add('kyo');
  if (SAKIN) H.classList.add('kyo-statik');

  var SOZ = { ust: 'Merhaba! Hadi uçalım! 🚀', nasil: 'Bir günü birlikte izleyelim!', bakis: 'Herkes kazanıyor!', baslangic: 'Üç adımda başla!', dene: 'Hadi, sen de oyna!', yas: 'Her yaşa bir dünya!', 'icerik-konular': '22 gezegen seni bekliyor!', fiyat: 'Kreşine gelelim mi?', sss: 'Merak ettiğin bir şey var mı?' };
  var kok, rehber, balon, evrenT, efektT, nebula, gs = null, ST = null, durum = { gsap: false, lenis: false, sahne: '' };
  /* tek ritim: aynı eğri, aynı süre, aynı aralık (CSS karşılığı kids-yolculuk.css → --kr-egri, --kr-sure) */
  var RITIM = { ease: 'expo.out', sure: 0.9, ara: 0.06 };
  function ritimEgri(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }   /* expo.out, Lenis için */
  var fare = { x: 0, y: 0 }, lenis = null;

  /* ---------------- çizimleri yerleştir ---------------- */
  function cizimler() {
    var U = W.KIDS_UZAY, V = W.KIDS_VERI, R = W.KIDS_RESIM;
    D.querySelectorAll('[data-ky-gz]').forEach(function (e, i) {
      var k = V && V.konuBul(e.getAttribute('data-ky-gz')); if (!k || !U) return;
      e.innerHTML = U.gezegen(k.renk, k.simge, false, 3, i + 1);
    });
    D.querySelectorAll('[data-ky-r]').forEach(function (e) { if (R) e.innerHTML = '<span class="kn-resim">' + R.ciz(e.getAttribute('data-ky-r')) + '</span>'; });
    var q = D.querySelector('[data-ky-qr]'); if (q && W.KIDS_QR) try { q.innerHTML = W.KIDS_QR.svg('https://acadex.com.tr/kids', { renk: '#23304D' }); } catch (e) { }
  }

  /* ---------------- evren: yıldız katmanları ---------------- */
  var Y = [], dpr = 1, ew = 0, eh = 0, ectx = null, sonY = -1;
  function evrenKur() {
    var k = D.createElement('div'); k.className = 'kyo-evren'; k.setAttribute('aria-hidden', 'true');
    k.innerHTML = '<div class="kyo-nebula"></div><canvas class="kyo-yildizlar"></canvas>';
    kok.insertBefore(k, kok.firstChild);
    nebula = k.firstChild; evrenT = k.lastChild; ectx = evrenT.getContext('2d');
    evrenBoyut(); W.addEventListener('resize', evrenBoyut, { passive: true });
  }
  function evrenBoyut() {
    /* adres çubuğu: yalnız yükseklik değiştiyse yıldızlar yerinde kalır, tuval boyu güncellenir */
    if (Y.length && W.innerWidth === ew && Math.abs(W.innerHeight - eh) < 220) {
      eh = W.innerHeight; evrenT.height = Math.round(eh * dpr); ectx.setTransform(dpr, 0, 0, dpr, 0, 0); yildizCiz(performance.now()); return;
    }
    dpr = Math.min(2, W.devicePixelRatio || 1); ew = W.innerWidth; eh = W.innerHeight;
    evrenT.width = Math.round(ew * dpr); evrenT.height = Math.round(eh * dpr); ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(220, Math.max(90, ew * eh / 6500))); Y = [];
    for (var i = 0; i < n; i++) { var k = i % 3; Y.push({ x: Math.random() * ew, y: Math.random() * eh * 3, r: [0.7, 1.1, 1.8][k] * (0.8 + Math.random() * 0.4), h: [0.05, 0.16, 0.34][k], f: Math.random() * 6.28, c: ['#FFFFFF', '#FFF3B0', '#BFE3FF', '#FFC9DE'][i % 4] }); }
    sonY = -1; yildizCiz(performance.now());
  }
  function yildizCiz(t) {
    var sy = W.scrollY || 0; ectx.clearRect(0, 0, ew, eh);
    for (var i = 0; i < Y.length; i++) {
      /* fare: yakın katman (büyük h) daha çok kayar, derinlik hissi (React Bits Particles hover) */
      var s = Y[i], y = ((s.y - sy * s.h - fare.y * s.h * 60) % (eh * 3) + eh * 3) % (eh * 3), x = s.x - fare.x * s.h * 60; if (y > eh + 4) continue;
      var p = SAKIN ? 0.85 : 0.55 + 0.45 * Math.sin(t / 1000 * (1 + s.h * 3) + s.f);
      ectx.globalAlpha = p; ectx.fillStyle = s.c; ectx.beginPath(); ectx.arc(x, y, s.r, 0, 6.283); ectx.fill();
      if (s.r > 1.8 && p > 0.9) { ectx.globalAlpha = (p - 0.9) * 6; ectx.fillRect(x - s.r * 3, y - 0.5, s.r * 6, 1); ectx.fillRect(x - 0.5, y - s.r * 3, 1, s.r * 6); }
    }
    ectx.globalAlpha = 1;
  }

  /* ---------------- efekt tuvali: imleç yıldız tozu ve patlamalar ---------------- */
  var P = [], fctx = null, fraf = 0;
  function efektKur() {
    efektT = D.createElement('canvas'); efektT.className = 'kyo-efekt'; efektT.setAttribute('aria-hidden', 'true'); kok.appendChild(efektT);
    fctx = efektT.getContext('2d'); efektBoyut(); W.addEventListener('resize', efektBoyut, { passive: true });
    if (SAKIN) return;
    var son = 0;
    W.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || kok.hidden) return;
      var t = performance.now(); if (t - son < 24) return; son = t;
      parca(e.clientX, e.clientY, 1, 0.25, ['#FFF3B0', '#FFFFFF', '#BFE3FF', '#FFC9DE']);
    }, { passive: true });
  }
  function efektBoyut() { var d = Math.min(2, W.devicePixelRatio || 1); efektT.width = Math.round(W.innerWidth * d); efektT.height = Math.round(W.innerHeight * d); fctx.setTransform(d, 0, 0, d, 0, 0); }
  function parca(x, y, n, guc, renk) {
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = (guc || 1) * (60 + Math.random() * 220); P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (guc < 0.5 ? 20 : 0), t: 0, s: 0.5 + Math.random() * 0.5, r: (guc < 0.5 ? 1.5 : 2.5) + Math.random() * 3, c: renk[i % renk.length], y5: i % 3 === 0 }); }
    if (!fraf) { fson = performance.now(); fraf = W.requestAnimationFrame(efektDon); }
  }
  var fson = 0;
  function yildiz5(x, y, r) { fctx.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; fctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } fctx.closePath(); fctx.fill(); }
  function efektDon(t) {
    var dt = Math.min(0.05, (t - fson) / 1000); fson = t; fraf = 0;
    fctx.clearRect(0, 0, W.innerWidth, W.innerHeight);
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.4; p.vy = p.vy * (1 - dt * 2.4) + 70 * dt;
      var a = Math.max(0, 1 - p.t / p.s); fctx.globalAlpha = a; fctx.fillStyle = p.c;
      if (p.y5) yildiz5(p.x, p.y, p.r * 1.7); else { fctx.beginPath(); fctx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, 6.283); fctx.fill(); }
      if (p.t > p.s) P.splice(i, 1);
    }
    fctx.globalAlpha = 1;
    if (P.length) fraf = W.requestAnimationFrame(efektDon);
  }
  function patlat(el, renk) { var r = el.getBoundingClientRect(); parca(r.left + r.width / 2, r.top + r.height / 2, 26, 1, renk || ['#FFD23F', '#FF9F3A', '#FFF3B0', '#FF6B5B', '#FFFFFF']); }

  /* ---------------- dokunulan sürprizler: yıldız, ateş topu, UFO ---------------- */
  var SURPRIZ = [
    ['kyo-s-yildiz', '<svg viewBox="0 0 40 40"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#FFD23F" stroke="#23304D" stroke-width="2.5" stroke-linejoin="round"/></svg>'],
    ['kyo-s-ates', '<i></i>'],
    ['kyo-s-ufo', '<svg viewBox="0 0 70 40"><ellipse cx="35" cy="16" rx="12" ry="11" fill="#9FE8FF" stroke="#23304D" stroke-width="2.5"/><ellipse cx="35" cy="24" rx="32" ry="9" fill="#C3C9DD" stroke="#23304D" stroke-width="2.5"/><circle cx="18" cy="25" r="2.6" fill="#FF6B5B"/><circle cx="35" cy="27" r="2.6" fill="#FFD23F"/><circle cx="52" cy="25" r="2.6" fill="#4CC38A"/></svg>']
  ];
  function surprizKur() {
    var bolum = [].slice.call(kok.querySelectorAll('#icerik > section'));
    bolum.forEach(function (b, i) {
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      var n = DAR() ? 1 : 2;
      for (var j = 0; j < n; j++) {
        var s = SURPRIZ[(i + j) % SURPRIZ.length], e = D.createElement('button');
        e.type = 'button'; e.className = 'kyo-surpriz ' + s[0]; e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); e.innerHTML = s[1];
        /* yazıların üstüne binmesin: yalnız sağ/sol kenar şeritleri */
        var sag = (i + j) % 2 === 1;
        e.style.left = sag ? 'auto' : (1 + (i * 7) % 4) + '%'; e.style.right = sag ? (1 + (i * 5) % 4) + '%' : 'auto';
        e.style.top = (12 + ((i * 23 + j * 41) % 66)) + '%';
        b.appendChild(e);
        var vur = function (ev) {
          var el = ev.currentTarget; if (el.classList.contains('kyo-vuruldu')) return;
          el.classList.add('kyo-vuruldu'); patlat(el, el.classList.contains('kyo-s-ufo') ? ['#BFF7E8', '#FFD23F', '#FFFFFF'] : null);
          setTimeout(function () { el.classList.remove('kyo-vuruldu'); }, 3500);
        };
        e.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') vur(ev); });
        e.addEventListener('pointerdown', vur);
      }
    });
  }

  /* ---------------- astronot rehber ---------------- */
  var bolumler = [], simdiki = null, sonKay = 0, ucusZ = 0;
  function rehberKur() {
    rehber = D.createElement('div'); rehber.className = 'kyo-rehber'; rehber.setAttribute('aria-hidden', 'true');
    rehber.innerHTML = '<div class="kyo-r-ic">' + (W.KIDS_UZAY ? W.KIDS_UZAY.astronotHtml('kedi') : '') + '</div><p class="kyo-r-balon"></p>';
    kok.appendChild(rehber); balon = rehber.querySelector('.kyo-r-balon');
    bolumler = [].slice.call(kok.querySelectorAll('#icerik > section'));
    soyle(SOZ.ust);
  }
  /* konuşma balonu birkaç saniye görünür, sonra içeriğin önünde durmasın diye söner */
  var susZ = 0;
  function soyle(s) {
    if (!balon || balon.textContent === s && !balon.classList.contains('kyo-sus')) return;
    balon.classList.remove('kyo-gel', 'kyo-sus'); void balon.offsetWidth; balon.textContent = s; balon.classList.add('kyo-gel');
    clearTimeout(susZ); susZ = setTimeout(function () { balon.classList.add('kyo-sus'); }, 3800);
  }
  function selam() { if (SAKIN) return; rehber.classList.remove('kyo-selam'); void rehber.offsetWidth; rehber.classList.add('kyo-selam'); }
  function bolumBak() {
    var orta = W.innerHeight * 0.45, bul = null, ilerleme = 0;
    for (var i = 0; i < bolumler.length; i++) { var r = bolumler[i].getBoundingClientRect(); if (r.top <= orta && r.bottom > orta) { bul = bolumler[i]; ilerleme = (orta - r.top) / Math.max(1, r.height); break; } }
    if (!bul) return;
    if (bul !== simdiki) {
      simdiki = bul; durum.sahne = bul.id || '';
      var renk = bul.getAttribute('data-ky-renk') || RENK[bul.id] || '#2A1E66';
      if (nebula) nebula.style.setProperty('--kyo-a', renk);
      soyle(bul.getAttribute('data-ky-soz') || SOZ[bul.id] || 'Hadi buraya!'); selam();
    } else if (ilerleme > 0.86) { soyle('Hadi buraya! 👇'); rehber.classList.add('kyo-isaret'); }
    else rehber.classList.remove('kyo-isaret');
  }
  var RENK = { nasil: '#3B2A8A', bakis: '#24407A', baslangic: '#2B5A7A', dene: '#1F5F5A', yas: '#6A3A7A', 'icerik-konular': '#7A4A2A', fiyat: '#4A2A86', sss: '#1A1B57' };
  /* kaydırma hızı: hızlıysa jetpack yanar, astronot öne eğilir */
  var kare = 0, bosKare = 0, sonOynama = 0;
  var DOKUN = !!(W.matchMedia && W.matchMedia('(pointer: coarse)').matches);
  function dongu(t) {
    kare = 0; if (kok.hidden) return;
    var y = W.scrollY, v = y - (sonY < 0 ? y : sonY); sonY = y;
    if (v) sonOynama = t;
    /* dokunmatik cihazda kaydırma yoksa yıldızlar 3 karede bir çizilir (pil, ısınma) */
    if (DOKUN && !v && t - sonOynama > 1200 && (++bosKare % 3)) { kare = W.requestAnimationFrame(dongu); return; }
    if (Math.abs(v) > 2 && !SAKIN) { rehber.classList.add('kz-ucuyor'); rehber.style.setProperty('--kyo-egim', Math.max(-14, Math.min(14, v * 0.6)).toFixed(1) + 'deg'); clearTimeout(ucusZ); ucusZ = setTimeout(function () { rehber.classList.remove('kz-ucuyor'); rehber.style.setProperty('--kyo-egim', '0deg'); }, 260); }
    yildizCiz(t); bolumBak();
    if (!SAKIN) kare = W.requestAnimationFrame(dongu);
  }
  function dur() { if (kare) W.cancelAnimationFrame(kare); kare = 0; }
  function basla() { if (!kare && !kok.hidden) kare = W.requestAnimationFrame(dongu); }

  /* ---------------- balonlar (dokununca patlar; sahnede kaydırınca da) ---------------- */
  function balonPatlat(b, sessiz) {
    if (b.classList.contains('kyo-patladi')) return;
    b.classList.add('kyo-patladi'); b.setAttribute('data-ky-yazi', b.getAttribute('data-ky-kelime'));
    if (!sessiz) patlat(b, [getComputedStyle(b).getPropertyValue('--r').trim() || '#FFD23F', '#FFFFFF', '#FFD23F']);
    var af = D.querySelector('.kyo-aferin'); if (af) { af.classList.remove('kyo-gel'); void af.offsetWidth; af.classList.add('kyo-gel'); }
  }
  function balonOnar(b) { b.classList.remove('kyo-patladi'); }
  function balonKur() {
    D.querySelectorAll('.kyo-balon').forEach(function (b) {
      b.addEventListener('click', function () { if (b.classList.contains('kyo-patladi')) { balonOnar(b); return; } balonPatlat(b); });
    });
  }

  /* ---------------- el çizimi: çizgi uzunlukları ---------------- */
  function cizgiHazirla() {
    D.querySelectorAll('.kyo-cizgi').forEach(function (p) { try { var L = Math.ceil(p.getTotalLength()); p.style.setProperty('--L', L); p.style.strokeDasharray = L; } catch (e) { } });
  }

  /* ---------------- GSAP sahneleri ---------------- */
  function betik(src, var_) {
    return new Promise(function (ok, no) {
      if (var_()) return ok();
      var s = D.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { var_() ? ok() : no(new Error(src + ' boş')); }; s.onerror = no; D.head.appendChild(s);
      setTimeout(function () { no(new Error('zaman aşımı')); }, 8000);
    });
  }
  /* Lenis yüklenmezse sayfa doğal kaydırmayla sürer; GSAP yüklenmezse sade mod */
  function gsapYukle() {
    var l = betik('/kids/assets/kids-lenis.js', function () { return !!W.Lenis; }).catch(function (e) { if (W.console) console.warn('Lenis yok, doğal kaydırma:', e && e.message); });
    return Promise.all([betik('/kids/assets/kids-gsap.js', function () { return !!(W.gsap && W.ScrollTrigger); }), l]);
  }

  /* ---------------- Lenis: yumuşak tekerlek, ScrollTrigger ile tek saat ---------------- */
  function lenisAc() {
    if (lenis || !W.Lenis || !gs || kok.hidden || SAKIN) return;
    lenis = new W.Lenis({
      duration: RITIM.sure, easing: ritimEgri, autoRaf: false, allowNestedScroll: true,
      /* oyun pencereleri, açılır pencereler, kaydırılan kutular kendi kaydırmasını korur */
      prevent: function (n) { return !!(n.matches && n.matches('dialog,[role="dialog"],.ktf,.kr-katman,.ku,[data-lenis-prevent]')); }
    });
    lenis.on('scroll', ST.update);
    durum.lenis = true;
  }
  /* durdurulmuş Lenis tekerleği yutar: tanıtım gizlenince (oyun, panel) tamamen kapatılır */
  function lenisKapat() { if (lenis) { lenis.destroy(); lenis = null; durum.lenis = false; } }
  function lenisKur() {
    if (!W.Lenis) return;
    gs.ticker.add(function (t) { if (lenis) lenis.raf(t * 1000); });
    gs.ticker.lagSmoothing(0);
    lenisAc();
    if (W.MutationObserver) new MutationObserver(function () { if (kok.hidden) lenisKapat(); else lenisAc(); }).observe(kok, { attributes: true, attributeFilter: ['hidden'] });
    /* sayfa içi bağlantılar (Nasıl çalışır, Teklif…) aynı ritimle kayar; görünüm adresleri (#giris, #oyna) dokunulmaz */
    kok.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'), id = a && a.getAttribute('href').slice(1);
      var hedef = id && D.getElementById(id);
      if (!lenis || !hedef || !kok.contains(hedef) || e.defaultPrevented || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); lenis.scrollTo(hedef);   /* Lenis bölümün scroll-margin-top'unu (60px) kendisi uygular */
    });
  }

  /* ---------------- React Bits uyarlamaları (React'siz) ---------------- */
  /* başlık: harfler sırayla maskeden yükselir (SplitText). Ekran okuyucu yine tek başlık okur. */
  function harfler(h) {
    if (!h || h.dataset.harf) return [];
    h.dataset.harf = '1'; h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    var hepsi = [];
    h.querySelectorAll('.kyo-dev-a, .kyo-dev-k').forEach(function (p) {
      var m = p.textContent; p.textContent = ''; p.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < m.length; i++) { var c = D.createElement('span'); c.className = 'kyo-harf'; c.textContent = m[i]; p.appendChild(c); hepsi.push(c); }
    });
    return hepsi;
  }
  /* düğmeler: imleci hafifçe izler, bırakınca yerine döner (Magnet); yalnız fare */
  function miknatis() {
    kok.querySelectorAll('.kl-dugme, .kl-teklif').forEach(function (b) {
      if (b.dataset.mik) return; b.dataset.mik = '1'; b.classList.add('kyo-mik-d');
      var qx = gs.quickTo(b, 'x', { duration: RITIM.sure, ease: RITIM.ease }), qy = gs.quickTo(b, 'y', { duration: RITIM.sure, ease: RITIM.ease });
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) / 4); qy((e.clientY - r.top - r.height / 2) / 4);
      });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }
  /* zemin: yıldız katmanları fareye yumuşakça uyar (yildizCiz fare'yi okur) */
  function fareZemin() {
    var qx = gs.quickTo(fare, 'x', { duration: RITIM.sure, ease: RITIM.ease }), qy = gs.quickTo(fare, 'y', { duration: RITIM.sure, ease: RITIM.ease });
    W.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || kok.hidden) return;
      qx(e.clientX / W.innerWidth * 2 - 1); qy(e.clientY / W.innerHeight * 2 - 1);
    }, { passive: true });
  }

  /* eski bölümler: her bölüm tek hareket, başlık ve kartları birlikte aşağıdan gelir.
     Seçiciler kids-scroll.js'teki GIRIS/BASLIK ile aynı (o giriş bu sayfada kapalı). */
  var GIRIS = '.kl-bolum>h2,.kl-dene h2,.kkn-bas>h2,.kt2-sol>h2,.kl-soz>*,.kl-adimlar>li,.kl-guvenler>li,.kl-sss>details,.kt2-kart,.kl-dene-oyun,.kkn-bas>p,.kl-alt,.kb-sekmeler,.kb-paneller,.kl-dene-yazi>p,.kl-dene-yazi>.kl-dugme';
  /* 29.11 (2): uzay sahneleri de tek giriş; oturtma (pin), kaydırmayla oynatma (scrub), yakalama (snap), dalış yok */
  function girisler() {
    gs.utils.toArray('#icerik > section:not(.kyo-hero):not(.kyo-sahne)').forEach(function (sec) {
      var o = [].filter.call(sec.querySelectorAll(GIRIS), function (el) { return !el.closest('.kt2-kart') || el.classList.contains('kt2-kart'); });
      if (!o.length) return;
      /* 27.11 dersi: bitiş değeri açıkça verilir, gs.from gizli hâli bitiş sanmasın */
      gs.fromTo(o, { y: 32, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: RITIM.ara, scrollTrigger: { trigger: sec, start: 'top 80%', once: true } });
    });
    sahneGirisleri();
  }

  /* 19.12.2026 (Test Paneli #256): hero'dan "Evde oyna!"ya kadar dört uzay sahnesi yine kaydırınca oynar.
     29.11 (2) kararı korunur: oturtma (pin), kaydırmayla oynatma (scrub), yakalama (snap) yok; her sahne
     ekrana girince BİR KEZ, sıralı oynar (aynı anda en çok iki öğe), dokunmatikte de aynı. Bitiş hâli CSS'teki
     bitmiş hâldir: transform bitince temizlenir (clearProps), CSS (hover, telefon düzeni) yeniden yönetir. */
  function cizgiCiz(tl, el, konum) {
    var L = [].slice.call(el ? el.querySelectorAll('.kyo-cizgi') : []);
    var t = el && el.querySelector('text');
    /* tek ritim: süre ve eğri GSAP varsayılanı (RITIM) */
    if (t) tl.fromTo(t, { strokeDashoffset: 1400, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, clearProps: 'strokeDashoffset,fillOpacity' }, konum);
    L.forEach(function (p) { var n = +p.style.getPropertyValue('--L') || 300; tl.fromTo(p, { strokeDashoffset: n }, { strokeDashoffset: 0 }, t ? '-=0.5' : konum); });
  }
  function sahneTl(id, start) {
    var sec = D.getElementById(id); if (!sec) return null;
    return { sec: sec, q: function (s) { return sec.querySelector(s); }, qa: function (s) { return [].slice.call(sec.querySelectorAll(s)); },
      tl: gs.timeline({ scrollTrigger: { trigger: sec.querySelector('.kyo-icerik') || sec, start: start || 'top 72%', once: true } }) };
  }
  var GIR = { y: 28, autoAlpha: 0 }, VAR = { y: 0, autoAlpha: 1, clearProps: 'transform' };
  function sahneGirisleri() {
    /* 1 · okulla aynı gün: el yazısı çizilir → başlık, metin → 09:00 kartı → ok çizilir → 18:30 kartı */
    var s = sahneTl('kyo-okul');
    if (s) {
      cizgiCiz(s.tl, s.q('.kyo-el'), 0);
      s.tl.fromTo(s.qa('.kyo-icerik > h2, .kyo-icerik > .kyo-alt'), GIR, Object.assign({ stagger: RITIM.ara }, VAR), 0.2)
        .fromTo(s.q('.kyo-k1'), { x: -48, autoAlpha: 0 }, { x: 0, autoAlpha: 1, clearProps: 'transform' }, '-=0.55');
      cizgiCiz(s.tl, s.q('.kyo-ok'), '-=0.5');
      s.tl.fromTo(s.q('.kyo-k2'), { x: 48, autoAlpha: 0 }, { x: 0, autoAlpha: 1, clearProps: 'transform' }, '-=0.35');
    }
    /* 2 · kolay giriş: metin ve adımlar sırayla → kart döner gelir → kartın içi (yüz, ad, resimler, QR) dolar */
    s = sahneTl('kyo-giris');
    if (s) {
      s.tl.fromTo(s.qa('.kyo-metin > h2, .kyo-metin > .kyo-alt'), GIR, Object.assign({ stagger: RITIM.ara }, VAR), 0)
        .fromTo(s.qa('.kyo-adim > li'), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: RITIM.ara, clearProps: 'transform' }, '-=0.6')
        .fromTo(s.q('.kyo-mkart'), { rotateY: -32, y: 36, autoAlpha: 0, transformPerspective: 900 }, { rotateY: 0, y: 0, autoAlpha: 1, clearProps: 'transform' }, 0.25)
        .fromTo(s.qa('.kyo-mkart-ic > *'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: RITIM.ara, clearProps: 'transform' }, '-=0.5');
    }
    /* 3 · söyle: başlık → mikrofon belirir → balonlar aşağıdan sırayla yükselir (CSS süzülmesi translate/rotate'te, çakışmaz) */
    s = sahneTl('kyo-soyle');
    if (s) {
      var bl = s.qa('.kyo-balon');
      s.tl.fromTo(s.qa('.kyo-icerik > h2, .kyo-icerik > .kyo-alt'), GIR, Object.assign({ stagger: RITIM.ara }, VAR), 0)
        .fromTo(s.q('.kyo-mik'), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, clearProps: 'transform' }, '-=0.5')
        .fromTo(s.q('.kyo-dalga'), { autoAlpha: 0 }, { autoAlpha: 1 }, '-=0.6')
        /* balonun CSS transform geçişi (hover) GSAP'in her karesini geciktirmesin: yükselirken kapalı */
        .fromTo(bl, { y: 140, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, clearProps: 'transform,transition',
          onStart: function () { bl.forEach(function (b) { b.style.transition = 'none'; }); } }, '-=0.5');
    }
    /* 4 · masal ("Evde oyna!"): el yazısı → başlık → kitap açılır → kelime kartı → yol uzar → otobüs soldan, tren sağdan, kuş yukarıdan */
    s = sahneTl('kyo-masal');
    if (s) {
      cizgiCiz(s.tl, s.q('.kyo-el'), 0);
      s.tl.fromTo(s.qa('.kyo-icerik > h2, .kyo-icerik > .kyo-alt'), GIR, Object.assign({ stagger: RITIM.ara }, VAR), 0.2)
        .fromTo(s.q('.kyo-sayfa-sol'), { rotateY: 70, autoAlpha: 0, transformPerspective: 1200 }, { rotateY: 0, autoAlpha: 1, clearProps: 'transform' }, '-=0.5')
        .fromTo(s.q('.kyo-sayfa-sag'), { rotateY: -70, autoAlpha: 0, transformPerspective: 1200 }, { rotateY: 0, autoAlpha: 1, clearProps: 'transform' }, '-=0.75')
        .fromTo(s.q('.kyo-kelime-kart'), { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, clearProps: 'transform' }, '-=0.5')
        .fromTo(s.q('.kyo-yol'), { scaleX: 0 }, { scaleX: 1, clearProps: 'transform' }, '-=0.6')
        /* araçların bitmiş hâli CSS transform'unda (masaüstü ±230px, telefonda yok): göreli kaydırma, bitince CSS'e bırakılır */
        .from(s.q('.kyo-a-bus'), { x: '-=520', autoAlpha: 0, clearProps: 'transform' }, '-=0.5')
        .from(s.q('.kyo-a-train'), { x: '+=520', autoAlpha: 0, clearProps: 'transform' }, '-=0.75')
        .from(s.q('.kyo-a-bird'), { y: '-=80', autoAlpha: 0, clearProps: 'transform' }, '-=0.6');
    }
  }

  function sahneler() {
    gs = W.gsap; ST = W.ScrollTrigger; gs.registerPlugin(ST); durum.gsap = true;
    gs.defaults({ ease: RITIM.ease, duration: RITIM.sure });
    /* telefonda adres çubuğu kayınca yalnız yükseklik değişir: yenileme yok (zıplama/titreme olmasın) */
    ST.config({ ignoreMobileResize: true });
    H.classList.add('kyo-gsap');
    lenisKur();
    var mm = gs.matchMedia();
    /* ortak (her ekranda): başlık harfleri, bölüm girişleri */
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var h = harfler(D.querySelector('.kyo-dev'));
      if (h.length) gs.fromTo(h, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: RITIM.ara, delay: 0.1 });
      girisler();
    });
    mm.add('(pointer: fine) and (prefers-reduced-motion: no-preference)', function () { miknatis(); fareZemin(); });

    W.addEventListener('load', function () { ST.refresh(); });
    D.addEventListener('kids:gorunum', function (e) { if (e.detail === 'tanitim') setTimeout(function () { ST.refresh(); }, 50); });
  }

  /* ---------------- çerçeve ---------------- */
  function kur() {
    kok = D.getElementById('kl-sayfa'); if (!kok || kok.dataset.ky) return; kok.dataset.ky = '1';
    cizimler(); evrenKur(); efektKur(); rehberKur(); surprizKur(); balonKur(); cizgiHazirla();
    W.addEventListener('scroll', function () { if (SAKIN) { yildizCiz(0); bolumBak(); } else basla(); }, { passive: true });
    D.addEventListener('visibilitychange', function () { if (D.hidden) dur(); else basla(); });
    if (W.MutationObserver) new MutationObserver(function () { if (kok.hidden) dur(); else basla(); }).observe(kok, { attributes: true, attributeFilter: ['hidden'] });
    bolumBak(); basla();
    if (SAKIN) return;
    gsapYukle().then(sahneler, function (e) { H.classList.add('kyo-statik'); if (W.console) console.warn('Uzay yolculuğu sade modda:', e && e.message); });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', kur); else kur();
  W.KIDS_YOLCULUK = { kur: kur, durum: function () { return durum; }, ritim: RITIM };
})(window);
