/* ==========================================================================
   ACADINGO · IELTS · sınav günü yolculuğu (assets/ie-yol.js), 12.12.2026
   Ana ekran: sabahtan öğlene bir sınav günü. Duraklar = bölümler; yol çizgisi durakların
   gerçek konumundan ölçülür (masaüstünde yatay kıvrım, telefonda dikey). Güneş saatle
   yükselir; Acadia önerilen durağa yürür. Açık duraklar: IELTS'i tanı, Reading, Writing Task 1.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc;

  var DURAK = [
    { id: 'tani', saat: '08:30', ad: 'Kapı', alt: 'IELTS\'i tanı', renk: 'var(--ink)', ikon: '🎫', acik: true, git: 'tani', not: 'Kimlik, sınav düzeni, band hesabı' },
    { id: 'listening', saat: '09:00', ad: 'Listening', alt: '4 bölüm · 40 soru · ~30 dk', renk: 'var(--listening)', ikon: '🎧', acik: true, git: 'listening', not: 'Kayıt bir kez çalar; transkriptte kanıtlar' },
    { id: 'reading', saat: '09:40', ad: 'Reading', alt: '3 metin · 40 soru · 60 dk', renk: 'var(--reading)', ikon: '📖', acik: true, git: 'reading', not: 'Tam deneme + soru tipi rehberi' },
    { id: 'writing', saat: '10:40', ad: 'Writing', alt: 'Task 1 + Task 2 · 60 dk', renk: 'var(--writing)', ikon: '✍️', acik: true, git: 'task1', not: '6 grafik + 5 yazı tipi' },
    { id: 'speaking', saat: '±7 gün', ad: 'Speaking', alt: '3 bölüm · 11–14 dk', renk: 'var(--speaking)', ikon: '🗣️', acik: true, git: 'speaking', not: 'Görevli sorar, sen konuşursun' }
  ];

  function ilerleme() {
    var s = IE.durum();
    function enIyi(b) { var r = s[b] || {}, e = null, kac = 0; Object.keys(r).forEach(function (k) { (r[k].gecmis || []).forEach(function (g) { kac++; if (e == null || g.band > e) e = g.band; }); }); return [e, kac]; }
    var ok = enIyi('reading'), di = enIyi('listening'), sp = s.speaking.gecmis || [];
    var t1 = IE.bolum('task1'), t1Bitti = t1.filter(function (x) { var d = (s.task1 || {})[x.id]; return d && d.bitti; }).length;
    var t2 = IE.bolum('task2'), t2Bitti = t2.filter(function (x) { var d = (s.task2 || {})[x.id]; return d && d.bitti; }).length;
    /* Writing: Task 2 yapay zekâ bandı varsa (dört ölçüt); Task 2 puanın üçte ikisi, burada yalnız Task 2 */
    var yb = null; t2.forEach(function (x) { var d = (s.task2 || {})[x.id]; if (d && d.band) { var b = IE.genelBand(d.band).band; if (yb == null || b > yb) yb = b; } });
    var hepsi = [di[0], ok[0], yb, sp.length ? Math.max.apply(null, sp.map(function (g) { return g.band; })) : null];
    return { genel: hepsi.every(function (b) { return b != null; }) ? IE.genelBand(hepsi).band : null, yazBand: yb, okumaBand: ok[0], okumaKac: ok[1], dinleBand: di[0], dinleKac: di[1], konusBand: sp.length ? Math.max.apply(null, sp.map(function (g) { return g.band; })) : null, konusKac: sp.length,
      t1Toplam: t1.length || 6, t1Bitti: t1Bitti, t2Toplam: t2.length || 5, t2Bitti: t2Bitti, tani: !!s.taniGordu };
  }

  function oneri(p) {
    if (!p.tani) return 'tani';
    if (!p.dinleKac) return 'listening';
    if (!p.okumaKac) return 'reading';
    if (!p.t1Bitti && !p.t2Bitti) return 'writing';
    if (!p.konusKac) return 'speaking';
    if (p.t2Bitti < p.t2Toplam) return 'writing';
    return 'reading';
  }

  IE.sayfa.yol = function (kok) {
    var p = ilerleme(), hedef = W.ACX && W.ACX.ls.al('sinavHedef', null), hb = hedef && hedef.s === 'ielts' ? hedef.h : null, on = oneri(p);
    var saat = new Date().getHours() + new Date().getMinutes() / 60;
    kok.innerHTML =
      '<section class="iy-bas"><div class="wrap">' +
        '<div class="iy-bas-sol" data-gir="yukari">' +
          '<span class="yer"><span class="saat">IELTS Academic</span><span>sınav günü</span></span>' +
          '<h1 class="disp">Sınav gününe <span class="alt">yürüyerek</span> hazırlan.</h1>' +
          '<p class="giris">Gerçek sınav günü sırayla: kapıdan girersin, kulaklıkları takarsın, okursun, yazarsın, konuşursun. Her durak o bölümün laboratuvarı.</p>' +
        '</div>' +
        '<div class="kagit iy-kart" data-gir="dus" style="--r:1.4deg">' +
          '<div class="iy-kart-s"><small>hedefin</small><b>' + (hb != null ? (+hb).toFixed(1) : '—') + '</b>' + (hb == null ? '<a href="index.html#dosya">belirle</a>' : '') + '</div>' +
          '<div class="iy-kart-s"><small>tahmini genel</small><b>' + (p.genel != null ? IE.bandYaz(p.genel) : '—') + '</b><span>' + (p.genel != null ? 'dört bölümden' : 'dört bölüm gerek') + '</span></div>' +
          '<div class="iy-kart-s"><small>L · R · W · S</small><b class="iy-uc">' + [p.dinleBand, p.okumaBand, p.yazBand, p.konusBand].map(function (b) { return b == null ? '–' : (+b).toFixed(1); }).join(' ') + '</b><span>en iyi bandlar</span></div>' +
        '</div>' +
      '</div></section>' +
      '<section class="iy-gun" data-saat="' + saat.toFixed(2) + '"><div class="wrap">' +
        '<div class="iy-gok" aria-hidden="true"><span class="iy-gunes"></span><span class="iy-bulut b1"></span><span class="iy-bulut b2"></span></div>' +
        '<div class="iy-sahne">' +
          '<svg class="iy-yol" aria-hidden="true"><path class="iy-yol-z"/><path class="iy-yol-c"/><path class="iy-yol-i"/></svg>' +
          '<ol class="iy-duraklar">' + DURAK.map(function (d, i) {
            var durumMetin = d.id === 'reading' && p.okumaBand != null ? 'en iyi ' + IE.bandYaz(p.okumaBand) : d.id === 'listening' && p.dinleBand != null ? 'en iyi ' + IE.bandYaz(p.dinleBand) : d.id === 'speaking' && p.konusBand != null ? 'en iyi ' + IE.bandYaz(p.konusBand) : d.id === 'writing' ? (p.t1Bitti + p.t2Bitti) + '/' + (p.t1Toplam + p.t2Toplam) + ' görev' : d.id === 'tani' && p.tani ? 'görüldü ✓' : d.acik ? 'açık' : 'yolda';
            return '<li class="iy-durak' + (d.acik ? ' acik' : ' kapali') + (d.id === on ? ' iy-on' : '') + '" style="--t:' + d.renk + ';--i:' + i + '" data-durak="' + d.id + '">' +
              (d.acik ? '<a href="#' + d.git + '" class="iy-d">' : '<div class="iy-d" aria-disabled="true">') +
                '<span class="iy-saat mono">' + esc(d.saat) + '</span>' +
                '<span class="iy-tas"><span class="iy-ikon" aria-hidden="true">' + d.ikon + '</span></span>' +
                '<b>' + esc(d.ad) + '</b><small>' + esc(d.alt) + '</small>' +
                '<span class="iy-durum">' + esc(durumMetin) + '</span>' +
                '<span class="iy-not">' + esc(d.not) + '</span>' +
              (d.acik ? '</a>' : '</div>') + '</li>';
          }).join('') + '</ol>' +
          '<span class="iy-acadia" aria-hidden="true">' + (W.ACX && W.ACX.acadiaSvg ? W.ACX.acadiaSvg() : '') + '</span>' +
        '</div>' +
      '</div></section>' +
      '<section class="iy-alt"><div class="wrap"><div class="iy-ek">' +
        '<a class="kagit" href="#deneme" style="--t:var(--mavi)" data-gir="yukari"><i aria-hidden="true">⏱️</i><b>Tam deneme</b><span>' + (IE.deneme && IE.deneme.aktif() ? 'Süren denemene dön' : 'L → R → W → S, sonunda genel band') + '</span></a>' +
        '<a class="kagit" href="#kelime" style="--t:var(--vocab)" data-gir="yukari"><i aria-hidden="true">🗂️</i><b>Kelime desteleri</b><span>12 konu · aralıklı tekrar</span></a>' +
        '<a class="kagit" href="#karne" style="--t:var(--ink2)" data-gir="yukari"><i aria-hidden="true">📊</i><b>Karne ve plan</b><span>gidişat, zayıf soru tipleri, bu hafta</span></a>' +
      '</div></div></section>' +
      '<section class="iy-alt"><div class="wrap iy-alt-g">' +
        '<a class="kagit iy-oneri" href="#' + (DURAK.filter(function (d) { return d.id === on; })[0].git) + '" data-gir="yukari" style="--t:' + DURAK.filter(function (d) { return d.id === on; })[0].renk + '">' +
          '<small class="etiket">bugünkü durak</small><b>' + esc(oneriMetin(on, p)[0]) + '</b><span>' + esc(oneriMetin(on, p)[1]) + '</span><i aria-hidden="true">→</i></a>' +
        '<div class="kagit iy-liste" data-gir="yukari" style="--d:.08s"><small class="etiket">sınav sabahı çantan</small><ul>' +
          ['Kayıtta kullandığın kimlik (pasaport ya da kimlik kartı)', 'Kâğıt sınavda kurşun kalem ve silgi (çoğu merkez verir)', 'Saat sınav salonuna girmez: süreyi duvar saatinden ya da ekrandan izlersin', 'Su şişesi etiketsiz ve şeffaf olmalı', 'Kayıt saatinden en az 30 dakika önce orada ol'].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
        '</ul></div>' +
      '</div></section>';
    yolKur(kok);
  };

  function oneriMetin(on, p) {
    if (on === 'tani') return ['Kapıdan gir: IELTS\'i tanı', 'Sınavın gün akışı, band merdiveni ve genel puanın nasıl yuvarlandığı. 5 dakika.'];
    if (on === 'reading') return p.okumaKac ? ['Reading\'e bir deneme daha', 'Son denemende zorlandığın soru tipine rehberden bak, sonra 60 dakikalık denemeye gir.'] : ['İlk Reading denemen', '3 metin, 40 soru, 60 dakika. Sonunda her sorunun metindeki kanıtını görürsün.'];
    if (on === 'listening') return ['İlk Listening denemen', 'Kulaklığını tak: dört bölüm, 40 soru, kayıt bir kez çalar. Sonunda transkriptte cevapların duyulduğu yer işaretli.'];
    if (on === 'speaking') return ['Konuşma odasına gir', 'Görevli soruyu sesli sorar; Part 1, konu kartı ve tartışma. Sonunda dört ölçütte tahmini band.'];
    return p.t1Bitti ? ['Writing Task 2', 'Writing puanının üçte ikisi: soruyu çözümle, plan kur, model yazıyı izle, 40 dakikada kendin yaz.'] : ['Writing Task 1 stüdyosu', 'Grafiği oku, ana özellikleri bul, overview seç, model cevabın cümle cümle kurulduğunu izle, sonra kendin yaz.'];
  }

  /* yol: durak taşlarının gerçek merkezlerinden kıvrımlı çizgi; Acadia önerilen durağa yürür */
  function yolKur(kok) {
    var sahne = IE.el('.iy-sahne', kok), svg = IE.el('.iy-yol', kok); if (!sahne || !svg) return;
    var paths = svg.querySelectorAll('path'), ac = IE.el('.iy-acadia', kok), cizildi = false;
    function ciz() {
      var r0 = sahne.getBoundingClientRect(); if (!r0.width) return;
      var pt = IE.els('.iy-tas', sahne).map(function (t) { var r = t.getBoundingClientRect(); return [r.left - r0.left + r.width / 2, r.top - r0.top + r.height / 2]; });
      if (pt.length < 2) return;
      var dikey = Math.abs(pt[1][0] - pt[0][0]) < Math.abs(pt[1][1] - pt[0][1]), d = 'M' + pt[0][0] + ' ' + pt[0][1];
      for (var i = 1; i < pt.length; i++) {
        var a = pt[i - 1], b = pt[i];
        if (dikey) { var my = (a[1] + b[1]) / 2, sap = (i % 2 ? 1 : -1) * Math.min(60, r0.width * .14); d += ' C' + (a[0] + sap) + ' ' + my + ' ' + (b[0] + sap) + ' ' + my + ' ' + b[0] + ' ' + b[1]; }
        else { var mx = (a[0] + b[0]) / 2, sy = (i % 2 ? -1 : 1) * 46; d += ' C' + mx + ' ' + (a[1] + sy) + ' ' + mx + ' ' + (b[1] + sy) + ' ' + b[0] + ' ' + b[1]; }
      }
      svg.setAttribute('viewBox', '0 0 ' + r0.width + ' ' + r0.height); svg.setAttribute('width', r0.width); svg.setAttribute('height', r0.height);
      paths.forEach(function (p) { p.setAttribute('d', d); });
      var uz = paths[2].getTotalLength ? paths[2].getTotalLength() : 1000;
      var hedef = IE.els('.iy-durak', sahne).findIndex(function (li) { return li.classList.contains('iy-on'); });
      var hedefPt = pt[Math.max(0, hedef)];
      /* ilerleme çizgisi: önerilen durağa kadar */
      var kadar = 0, adim = uz / 200; for (var L = 0; L <= uz; L += adim) { var q = paths[2].getPointAtLength(L); if (Math.hypot(q.x - hedefPt[0], q.y - hedefPt[1]) < 6) { kadar = L; break; } }
      paths[2].style.strokeDasharray = uz; paths[2].style.strokeDashoffset = cizildi || IE.sakin() ? uz - kadar : uz;
      if (!cizildi && !IE.sakin()) requestAnimationFrame(function () { requestAnimationFrame(function () { paths[2].style.strokeDashoffset = uz - kadar; }); });
      if (ac) { ac.style.left = hedefPt[0] + 'px'; ac.style.top = hedefPt[1] + 'px'; ac.classList.add('var'); }
      cizildi = true;
    }
    requestAnimationFrame(ciz);
    var t; function yeniden() { clearTimeout(t); t = setTimeout(ciz, 120); }
    W.addEventListener('resize', yeniden);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(ciz);
    IE.ayril = function () { W.removeEventListener('resize', yeniden); };
    /* güneş: 06:00 doğu, 18:00 batı */
    var gun = IE.el('.iy-gun', kok), s = +gun.getAttribute('data-saat'), x = Math.max(.04, Math.min(.96, (s - 6) / 12));
    gun.style.setProperty('--gx', x.toFixed(3)); gun.style.setProperty('--gy', (Math.sin(x * Math.PI)).toFixed(3));
  }
})();
