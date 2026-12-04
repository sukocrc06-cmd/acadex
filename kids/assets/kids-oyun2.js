/* ==========================================================================
   ACADEX KIDS · temaların üçüncü oyunları (kids/assets/kids-oyun2.js), 12.11.2026
   Üç motor, on oyun. İçerik ve cümleler konu paketinde (kids-temalar.js → oyun3):
     sec       dinle, doğru kartı seç: Kim der? (Animals), Odalar (My Home),
               Çark (Weather: çarkı çevir, söylenen havayı bul), Nasılım? (Feelings)
     yerlestir söylenen şeyi bul, yerine uçur: Fotoğraf (Family), Piknik (Food),
               Topla (Toys), Giydir (Clothes: havaya göre giydir), Çanta (School)
     simon     "Touch your nose!": büyük çocuk figüründe doğru yere dokun (My Body)
   Kurallar kids-oyun.js ile aynı: yalnız dokunma, yanlışta ceza yok (sallanır, dokunulanın
   adı söylenir, yönerge yinelenir), yönerge hoparlörle yeniden dinlenir.
   OYUN.cumleler(paket) katalog için bu oyunların söylediği bütün cümleleri verir.
   ========================================================================== */
(function (W) {
  'use strict';
  var C = W.KIDS_CIZ, R = W.KIDS_RESIM, SES = W.KIDS_SES, O = W.KIDS_OYUN, K = W.KIDS_KONU;
  var kar = O.kar, yildizHesap = O.yildizHesap, salla = O.salla, yonerge = O.yonerge, turNokta = O.turNokta;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function rasgele(l, degil) { var a = l.filter(function (x) { return x !== degil; }); return a[Math.floor(Math.random() * a.length)] || l[0]; }
  function hedefler(T, l) { return T.hedefler ? T.hedefler(l) : l; }
  /* paketin içinde oyuna uygun kelime yoksa (ör. mevsim eşyaları paketi) konunun bütün kelimelerinden alınır */
  /* paketten az kelime çıkarsa aynı soru yinelenip durur: konunun aynı oyuna uyan kelimeleriyle (önce öğrenilmiş paketlerden) en az 4'e tamamlanır */
  function tamamla(l, hepsi, tur) {
    if (l.length >= 4) return l;
    var ilk = l.length ? hepsi.indexOf(l[0]) : 0, ek = function (f) { return kar(hepsi.filter(function (x, i) { return l.indexOf(x) < 0 && f(i); })); };
    return l.concat(ek(function (i) { return i < ilk; }), ek(function (i) { return i >= ilk; })).slice(0, Math.max(4, Math.min(tur || 4, 6)));
  }
  function hedefGuvenli(T, a, P) { return tamamla(hedefler(T, a.renkler), hedefler(T, K.hepsi ? K.hepsi(P.id) : a.renkler), a.bant.tur); }
  function vurgu(x, metin) { var i = metin.toLowerCase().indexOf(x.en.toLowerCase()); metin = esc(metin); return i < 0 ? metin : metin.slice(0, i) + '<b style="--r:' + x.hex + '">' + metin.slice(i, i + x.en.length) + '</b>' + metin.slice(i + x.en.length); }
  /* dokunulan şeyi hedefe uçur (kopyası uçar, asıl yerinde kalır) */
  function ucur(den, ya, html) {
    return new Promise(function (coz) {
      if (!den || !ya || !den.getBoundingClientRect || !W.document.body.animate) return coz();
      var a = den.getBoundingClientRect(), b = ya.getBoundingClientRect(), u = W.document.createElement('div');
      u.className = 'ko-ucan'; u.innerHTML = html; u.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
      W.document.body.appendChild(u);
      var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      if (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) { u.remove(); return coz(); }
      u.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 60) + 'px) scale(1.1)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.6)', opacity: 0.4 }],
        { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.then(function () { u.remove(); coz(); }, function () { u.remove(); coz(); });
    });
  }
  function sonra(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function resim(id) { return R.var(id) ? R.ciz(id) : C.simge(id); }

  /* ---------------- motor 1: sec ---------------- */
  function sec(kok, a, P) {
    var T = P.oyun3, liste = hedefGuvenli(T, a, P), siradaki = O.torba(liste), tur = 0, yanlis = 0, hedef = null, bitti = false, kilit = true, adaylar = [], ek = null;
    var oda = !!T.odalar, cark = !!T.cark, durum = !!T.durum, tura = Math.min(a.bant.tur, Math.max(3, liste.length + 1));
    kok.innerHTML = '<div class="ko ko-sec ko-o-' + T.id + '">' + yonerge('', a.bant.yazi) + '<div class="ko-sahne2" data-ust></div><div class="ko-kartlar2" data-ko-alan></div></div>';
    var ust = kok.querySelector('[data-ust]'), alan = kok.querySelector('[data-ko-alan]'), soz = kok.querySelector('[data-ko-soz]'), tn = kok.querySelector('[data-ko-tur]'), aci = 0;
    function metin() { return ek && ek.soz || T.soz(hedef); }
    function sor() { soz.innerHTML = ek ? esc(metin()) : vurgu(hedef, metin()); return SES.soyle(metin(), 'en'); }
    function secenekler() {
      if (oda) {
        var dogru = T.odalar.filter(function (x) { return hedef.oda.indexOf(x.id) > -1; }), yan = T.odalar.filter(function (x) { return hedef.oda.indexOf(x.id) < 0; });
        return kar([rasgele(dogru)].concat(kar(yan).slice(0, Math.min(a.bant.secenek, 4) - 1)));
      }
      /* yanlış seçenekler de oyuna uyan kelimelerden (mevsim sorusunda mevsimler); yetmezse paketin öteki kelimeleri */
      var yakin = T.yakin && T.yakin[hedef.id], n = Math.min(a.bant.secenek, 4) - 1, uy = function (l) { return kar(l.filter(function (x) { return x !== hedef && x.id !== yakin; })); }, yan = uy(liste).slice(0, n);
      return kar([hedef].concat(yan, uy(a.renkler).filter(function (x) { return yan.indexOf(x) < 0; }).slice(0, n - yan.length)));
    }
    function kart(x) {
      var rs = oda ? C.simge(x.simge) : R.ciz(x.id);
      return '<button type="button" class="ko-kart2" data-ko-id="' + x.id + '" style="--r:' + x.hex + '" aria-label="' + esc(x.en) + '"' + (cark ? ' disabled' : '') + '>' + rs + (a.bant.yazi ? '<b lang="en">' + esc(x.en) + '</b>' : '') + '</button>';
    }
    function ustCiz() {
      if (oda) ust.innerHTML = '<div class="ko-buyukres" style="--r:' + hedef.hex + '">' + R.ciz(hedef.id) + '</div>';
      else if (durum) ust.innerHTML = '<div class="ko-durum"><span class="ko-durum-r">' + resim(hedef.resim) + '</span><span class="ko-durum-acd">' + C.acadia({ mood: 'dusun' }) + '</span>' + (a.bant.yazi ? '<p lang="en">' + esc(hedef.durum) + '</p>' : '') + '</div>';
      else if (cark) {
        if (!ust.querySelector('[data-cark]')) {
          var dil = '', renk = ['#FF9EB5', '#FFD23F', '#9BE0B4', '#A5DBFF', '#D9C2FF', '#FFB3B3', '#BDE8F2', '#FFE08A'];
          for (var i = 0; i < 8; i++) { var a1 = (i * 45 - 90) * Math.PI / 180, a2 = ((i + 1) * 45 - 90) * Math.PI / 180, am = (a1 + a2) / 2; dil += '<path d="M60 60 L' + (60 + 54 * Math.cos(a1)).toFixed(1) + ' ' + (60 + 54 * Math.sin(a1)).toFixed(1) + ' A54 54 0 0 1 ' + (60 + 54 * Math.cos(a2)).toFixed(1) + ' ' + (60 + 54 * Math.sin(a2)).toFixed(1) + ' Z" fill="' + renk[i] + '" stroke="#23304D" stroke-width="2.4"/><text x="' + (60 + 36 * Math.cos(am)).toFixed(1) + '" y="' + (66 + 36 * Math.sin(am)).toFixed(1) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#23304D">?</text>'; }
          ust.innerHTML = '<div class="ko-cark"><span class="ko-cark-ok" aria-hidden="true"></span><svg viewBox="0 0 120 120" class="ko-cark-r" data-cark aria-hidden="true">' + dil + '<circle cx="60" cy="60" r="10" fill="#fff" stroke="#23304D" stroke-width="2.4"/></svg>' +
            '<div class="ko-pencere" data-pencere>' + R.ciz('cloudy') + '</div><button type="button" class="ka-buyuk ko-cevir" data-cevir>Çevir ' + C.simge('oynat') + '</button></div>';
          ust.querySelector('[data-cevir]').addEventListener('click', cevir);
        }
        ust.querySelector('[data-cevir]').disabled = false; ust.querySelector('[data-cevir]').hidden = false;
      } else if (ek && ek.resim) ust.innerHTML = '<button type="button" class="ko-buyukres" data-tekrar style="--r:' + hedef.hex + '" aria-label="Yeniden dinle">' + resim(ek.resim) + '</button>';
      else ust.innerHTML = '<button type="button" class="ko-ses-b" data-tekrar aria-label="Sesi yeniden dinle">' + C.simge('ses') + '<i></i><i></i><i></i></button>';
      var t = ust.querySelector('[data-tekrar]'); if (t) t.addEventListener('click', function () { SES.fx('dokun'); sor(); });
    }
    function cevir() {
      var b = ust.querySelector('[data-cevir]'); if (!b || b.disabled || bitti) return;
      b.disabled = true; SES.fx('cevir'); aci += 720 + Math.floor(Math.random() * 8) * 45 + 22;
      var c = ust.querySelector('[data-cark]'); c.style.transform = 'rotate(' + aci + 'deg)';
      sonra(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 1700).then(function () {
        if (bitti) return; b.hidden = true; ust.querySelector('[data-pencere]').innerHTML = '<span class="ko-soru">?</span>';
        alan.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); kilit = false; SES.fx('dogru'); sor();
      });
    }
    function yeni() {
      if (tur >= tura) { bitti = true; return SES.soyle(T.son, 'en').then(function () { a.bitti(yildizHesap(yanlis, [1, 3])); }); }
      turNokta(tn, tur, tura); hedef = siradaki(); ek = T.tur ? T.tur(hedef) : null; adaylar = secenekler();
      alan.innerHTML = adaylar.map(kart).join(''); ustCiz();
      if (cark) { kilit = true; soz.innerHTML = 'Spin the wheel!'; SES.soyle('Spin the wheel!', 'en'); return; }
      kilit = false; sor();
    }
    alan.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ko-id]'); if (!b || kilit || bitti || b.disabled) return;
      var id = b.getAttribute('data-ko-id'), x = adaylar.filter(function (y) { return y.id === id; })[0];
      var dogru = oda ? hedef.oda.indexOf(id) > -1 : id === hedef.id;
      if (dogru) {
        kilit = true; tur++; SES.fx('dogru'); b.classList.add('ko-dogru'); if (a.dogru) a.dogru(hedef.id);
        if (cark) ust.querySelector('[data-pencere]').innerHTML = R.ciz(hedef.id);
        if (durum) { var r_ = ust.querySelector('.ko-durum-acd'); if (r_) r_.innerHTML = R.ciz(hedef.id); }
        SES.soyle(T.dogru(hedef, x, ek), 'en').then(function () { if (!bitti) setTimeout(yeni, 350); });
      } else {
        yanlis++; if (a.yanlis) a.yanlis(hedef.id); SES.fx('yanlis'); salla(b);
        var h0 = hedef; SES.soyle(x.en + '.', 'en').then(function () { if (!bitti && h0 === hedef) sor(); });
      }
    });
    kok.querySelector('[data-ko-dinle]').addEventListener('click', function () { SES.fx('dokun'); if (kilit && cark) SES.soyle('Spin the wheel!', 'en'); else sor(); });
    yeni();
    return { dur: function () { bitti = true; SES.sus(); } };
  }

  /* ---------------- motor 2: yerlestir ---------------- */
  /* giysi bedene oturur: çizim kendi sınırına kırpılıp yuvanın kutusuna hizalanır. Dış giysi (mont, ayakkabı) içtekinin
     üstüne giyilir, onu silmez; aynı kattaki yenisi eskisinin yerine geçer. Eldiven çifti iki ele ayrılır */
  var DIS = ['coat', 'jacket', 'raincoat', 'sweater', 'apron', 'shoes', 'boots', 'sandals', 'slippers'], HIZA = { ayak: 'xMidYMax', bas: 'xMidYMax', goz: 'xMidYMid', bel: 'xMidYMid', el: 'xMidYMid' };
  function giydir(y, x) {
    var dis = DIS.indexOf(x.id) > -1 ? 'dis' : 'ic', cift = x.yer === 'el' && x.cok;
    [].slice.call(y.querySelectorAll('[data-kat="' + dis + '"]')).forEach(function (e) { e.remove(); });
    (cift ? [0, 1] : [0]).forEach(function (n) {
      var i = W.document.createElement('i'); i.setAttribute('data-kat', dis); i.innerHTML = R.ciz(x.id);
      if (dis === 'ic') y.insertBefore(i, y.querySelector('[data-kat="dis"]')); else y.appendChild(i);
      var s = i.querySelector('svg'), k = s && s.getBBox ? s.getBBox() : null; if (!k || !k.width) return;
      var w = cift ? k.width / 2 : k.width; s.setAttribute('viewBox', [k.x + n * w - 2, k.y - 2, w + 4, k.height + 4].join(' ')); s.setAttribute('preserveAspectRatio', (HIZA[x.yer] || 'xMidYMin') + ' meet'); if (cift) s.style.overflow = 'hidden';
    });
  }
  var KAP = { sepet: function () { return R.sepet(); }, kutu: function () { return R.kutu(); }, canta: function () { return R.canta(); }, kase: function () { return R.kase(); }, akvaryum: function () { return R.akvaryum(); } };
  function yerlestir(kok, a, P) {
    var T = P.oyun3, liste = kar(hedefGuvenli(T, a, P)), tura = Math.min(a.bant.tur, liste.length), sira = liste.slice(0, tura), tur = 0, yanlis = 0, hedef = null, bitti = false, kilit = false, adaylar = [];
    var yabanci = (T.yabanci || []).map(function (id) { for (var i = 0; i < K.PAKET.length; i++) { var y = K.al(K.PAKET[i]).ogeler({ kelimeSay: 99 }).filter(function (o) { return o.id === id; })[0]; if (y) return y; } return null; }).filter(Boolean);
    var kapHtml;
    if (T.kap === 'cerceve') kapHtml = '<div class="ko-cerceve">' + R.cerceve() + '<div class="ko-foto ko-f' + tura + '">' + sira.map(function (x, i) { return '<span class="ko-yuva" data-yuva="' + i + '"><i>?</i></span>'; }).join('') + '</div></div>';
    else if (T.kap === 'giy') kapHtml = '<div class="ko-giy"><div class="ko-hava" data-hava></div><div class="ko-giyfig-k">' + R.giyFigur() + '<span class="ko-g ko-g-govde" data-g="govde"></span><span class="ko-g ko-g-bacak" data-g="bacak"></span><span class="ko-g ko-g-ayak" data-g="ayak"></span><span class="ko-g ko-g-boyun" data-g="boyun"></span><span class="ko-g ko-g-el" data-g="el"></span><span class="ko-g ko-g-bel" data-g="bel"></span><span class="ko-g ko-g-bas" data-g="bas"></span><span class="ko-g ko-g-goz" data-g="goz"></span></div></div>';
    else kapHtml = '<div class="ko-kap ko-kap-' + T.kap + '"><div class="ko-icinde" data-icinde>' + sira.map(function () { return '<span class="ko-konan"></span>'; }).join('') + '</div>' + KAP[T.kap]() + '</div>';
    kok.innerHTML = '<div class="ko ko-yer ko-o-' + T.id + '">' + yonerge('', a.bant.yazi) + '<div class="ko-yer-sahne" data-sahne2>' + kapHtml + '</div><div class="ko-tepsi2" data-ko-alan></div></div>';
    var alan = kok.querySelector('[data-ko-alan]'), soz = kok.querySelector('[data-ko-soz]'), tn = kok.querySelector('[data-ko-tur]'), sahne = kok.querySelector('[data-sahne2]');
    function sor() { soz.innerHTML = vurgu(hedef, T.soz(hedef)); return SES.soyle(T.soz(hedef), 'en'); }
    function hedefYer() {
      if (T.kap === 'cerceve') return sahne.querySelector('[data-yuva="' + tur + '"]');
      if (T.kap === 'giy') return sahne.querySelector('[data-g="' + hedef.yer + '"]');
      return sahne.querySelector('[data-icinde]').children[tur];
    }
    function yerles(x) {
      var y = hedefYer();
      if (T.kap === 'cerceve') { y.innerHTML = R.ciz(x.id); y.classList.add('ko-dolu'); }
      else if (T.kap === 'giy') { giydir(y, x); y.classList.remove('ko-giydi'); void y.offsetWidth; y.classList.add('ko-giydi'); }
      else { y.innerHTML = R.ciz(x.id); y.classList.add('ko-dolu'); }
    }
    function yeni() {
      if (tur >= tura) {
        bitti = true; sahne.classList.add('ko-tamam'); if (T.kap === 'cerceve') SES.fx('pat');
        return SES.soyle(T.son, 'en').then(function () { a.bitti(yildizHesap(yanlis, [1, 3])); });
      }
      kilit = false; turNokta(tn, tur, tura); hedef = sira[tur];
      var kalan = sira.slice(tur + 1).concat(a.renkler.filter(function (x) { return sira.indexOf(x) < 0 && hedefler(T, [x]).length; })), n = Math.min(a.bant.secenek, 4) - 1;
      var diger = kar(kalan).slice(0, n); if (yabanci.length && diger.length) diger[diger.length - 1] = rasgele(yabanci);
      if (diger.length < n) diger = diger.concat(kar(a.renkler.filter(function (x) { return x !== hedef && diger.indexOf(x) < 0; })).slice(0, n - diger.length));
      adaylar = kar([hedef].concat(diger));
      alan.innerHTML = adaylar.map(function (x) { return '<button type="button" class="ko-kart2" data-ko-id="' + x.id + '" style="--r:' + x.hex + '" aria-label="' + esc(x.en) + '">' + R.ciz(x.id) + (a.bant.yazi ? '<b lang="en">' + esc(x.en) + '</b>' : '') + '</button>'; }).join('');
      if (T.kap === 'giy') { var hv = sahne.querySelector('[data-hava]'); hv.innerHTML = resim(hedef.hava); hv.classList.remove('ko-yeni'); void hv.offsetWidth; hv.classList.add('ko-yeni'); }
      if (T.kap === 'cerceve') { var yv = hedefYer(); sahne.querySelectorAll('.ko-yuva').forEach(function (s) { s.classList.toggle('ko-simdi', s === yv); }); }
      sor();
    }
    alan.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ko-id]'); if (!b || kilit || bitti) return;
      var id = b.getAttribute('data-ko-id'), x = adaylar.filter(function (y) { return y.id === id; })[0];
      if (id === hedef.id) {
        kilit = true; SES.fx('dogru'); b.classList.add('ko-gitti'); if (a.dogru) a.dogru(hedef.id);
        ucur(b.querySelector('svg') || b, hedefYer(), R.ciz(x.id)).then(function () { if (bitti) return; yerles(x); SES.fx('pat'); tur++; return SES.soyle(T.dogru(x), 'en'); }).then(function () { if (!bitti) setTimeout(yeni, 250); });
      } else {
        yanlis++; if (a.yanlis) a.yanlis(hedef.id); SES.fx('yanlis'); salla(b);
        var h0 = hedef; SES.soyle(x.en + '.', 'en').then(function () { if (!bitti && h0 === hedef) sor(); });
      }
    });
    kok.querySelector('[data-ko-dinle]').addEventListener('click', function () { SES.fx('dokun'); sor(); });
    yeni();
    return { dur: function () { bitti = true; SES.sus(); } };
  }

  /* ---------------- motor 3: simon ---------------- */
  /* küçük parça büyük parçanın üstünde durur: "head" sorulunca yanağa, "arms" sorulunca dirseğe dokunmak da doğru */
  var UST = { cheeks: 'head', eyebrows: 'head', elbow: 'arms' };
  function simon(kok, a, P) {
    var T = P.oyun3, liste = hedefGuvenli(T, a, P), siradaki = O.torba(liste), tura = a.bant.tur, tur = 0, yanlis = 0, hedef = null, bitti = false, kilit = false, hepsi = {};
    P.ogeler({ kelimeSay: 99 }).forEach(function (x) { hepsi[x.id] = x; });
    kok.innerHTML = '<div class="ko ko-simon">' + yonerge('', a.bant.yazi) + '<div class="ko-simon-sahne"><span class="ko-simon-acd">' + C.acadia({ mood: 'mutlu', pose: 'isaret' }) + '</span>' + R.beden() + '</div></div>';
    var fig = kok.querySelector('.ko-beden'), soz = kok.querySelector('[data-ko-soz]'), tn = kok.querySelector('[data-ko-tur]');
    function sor() { soz.innerHTML = vurgu(hedef, T.soz(hedef)); return SES.soyle(T.soz(hedef), 'en'); }
    function yeni() {
      fig.querySelectorAll('.ko-yandi').forEach(function (x) { x.classList.remove('ko-yandi'); });
      if (tur >= tura) { bitti = true; return SES.soyle(T.son, 'en').then(function () { a.bitti(yildizHesap(yanlis, [1, 3])); }); }
      kilit = false; turNokta(tn, tur, tura); hedef = siradaki(); sor();
    }
    function dokun(g) {
      if (!g || kilit || bitti) return;
      var id = g.getAttribute('data-parca'); if (UST[id] === hedef.id) { id = hedef.id; g = fig.querySelector('[data-parca="' + id + '"]'); }
      if (id === hedef.id) { kilit = true; tur++; SES.fx('dogru'); g.classList.add('ko-yandi'); if (a.dogru) a.dogru(hedef.id); SES.soyle(T.dogru(hedef), 'en').then(function () { if (!bitti) setTimeout(yeni, 300); }); }
      else { yanlis++; if (a.yanlis) a.yanlis(hedef.id); SES.fx('yanlis'); salla(fig); var h0 = hedef; SES.soyle((hepsi[id] || hedef).en + '.', 'en').then(function () { if (!bitti && h0 === hedef) sor(); }); }
    }
    fig.addEventListener('click', function (e) { dokun(e.target.closest('[data-parca]')); });
    fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dokun(e.target.closest('[data-parca]')); } });
    kok.querySelector('[data-ko-dinle]').addEventListener('click', function () { SES.fx('dokun'); sor(); });
    yeni();
    return { dur: function () { bitti = true; SES.sus(); } };
  }

  /* ---------------- motor 4: karisik (sayı × renk × kelime; her tur yeni bir birleşim) ---------------- */
  var NMAX = { 3: 3, 4: 5, 5: 8 };
  function karisikKur(P, bant) {
    var TM = W.KIDS_TEMALAR, V = W.KIDS_VERI, renkli = P.karisik === 'renk', uy = function (l) { return l.filter(function (x) { return TM.karisikUygun(x) && R.var(x.id) && (!renkli || R.boyanir(x.id)); }); };
    return {
      renkli: renkli, nmax: NMAX[bant.secenek] || 5,
      ogeler: tamamla(uy(P.ogeler(bant)), uy(K.hepsi(P.id)), bant.tur),
      renkler: V.RENK.slice(0, Math.min(bant.renkSay || 6, 10)).filter(function (x) { return x.id !== 'white'; })
    };
  }
  function parcalar(h) { var TM = W.KIDS_TEMALAR, V = W.KIDS_VERI; return [V.SAYI[h.n - 1].en].concat(h.r ? [h.r.en] : []).concat([h.n === 1 ? h.o.en : TM.cogul(h.o)]); }
  function anahtarK(h) { return h.o.id + '|' + h.n + '|' + (h.r ? h.r.id : ''); }
  function karisik(kok, a, P) {
    var K_ = karisikKur(P, a.bant), tura = a.bant.tur, tur = 0, yanlis = 0, hedef = null, bitti = false, kilit = false, adaylar = [], son = '';
    var rnd = function (l) { return l[Math.floor(Math.random() * l.length)]; };
    var siradaki = O.torba(K_.ogeler);
    function uret() { return { o: siradaki(), n: 1 + Math.floor(Math.random() * K_.nmax), r: K_.renkli ? rnd(K_.renkler) : null }; }
    function kart(h) {
      var ic = (h.r ? R.boya(h.o.id, h.r.hex) : R.ic(h.o.id)), tek = '<svg class="kc" viewBox="0 0 100 100" aria-hidden="true">' + ic + '</svg>', s = '';
      for (var i = 0; i < h.n; i++) s += '<i style="--i:' + i + '">' + tek + '</i>';
      return '<button type="button" class="ko-karisik-k ko-kn' + (h.n > 6 ? 'c' : h.n > 3 ? 'o' : h.n > 1 ? 'a' : '1') + '" data-ko-k="' + anahtarK(h) + '" aria-label="' + esc(parcalar(h).join(' ')) + '">' + s + '</button>';
    }
    kok.innerHTML = '<div class="ko ko-sec ko-karisik">' + yonerge('', a.bant.yazi) + '<div class="ko-kartlar2 ko-karisik-a" data-ko-alan></div></div>';
    var alan = kok.querySelector('[data-ko-alan]'), soz = kok.querySelector('[data-ko-soz]'), tn = kok.querySelector('[data-ko-tur]');
    function sor() { var p = parcalar(hedef); soz.innerHTML = 'Find <b style="--r:' + (hedef.r ? hedef.r.hex : hedef.o.hex) + '">' + esc(p.join(' ')) + '</b>!'; return SES.dizi(['Find'].concat(p.slice(0, -1)).concat([p[p.length - 1] + '!']), 'en'); }
    function yeni() {
      if (tur >= tura || !K_.ogeler.length) { bitti = true; return SES.soyle('Super! You found them all!', 'en').then(function () { a.bitti(yildizHesap(yanlis, [1, 3])); }); }
      kilit = false; turNokta(tn, tur, tura);
      var dn = 0; do { hedef = uret(); } while (anahtarK(hedef) === son && dn++ < 8); son = anahtarK(hedef);
      var gor = {}, l = [hedef], n = Math.min(a.bant.secenek, 4) - 1, deneme = 0; gor[anahtarK(hedef)] = 1;
      while (l.length <= n && deneme++ < 60) {
        var v = { o: hedef.o, n: hedef.n, r: hedef.r }, tip = deneme % 3;
        if (tip === 0) v.n = Math.max(1, Math.min(K_.nmax, hedef.n + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))));
        else if (tip === 1 && K_.renkli) v.r = rnd(K_.renkler);
        else v.o = rnd(K_.ogeler);
        if (!gor[anahtarK(v)]) { gor[anahtarK(v)] = 1; l.push(v); }
      }
      adaylar = kar(l); alan.innerHTML = adaylar.map(kart).join(''); sor();
    }
    alan.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ko-k]'); if (!b || kilit || bitti) return;
      var h = adaylar.filter(function (x) { return anahtarK(x) === b.getAttribute('data-ko-k'); })[0];
      if (h === hedef) { kilit = true; tur++; SES.fx('dogru'); b.classList.add('ko-dogru'); if (a.dogru) a.dogru(hedef.o.id); var p = parcalar(hedef); p[p.length - 1] += '!'; SES.dizi(p, 'en').then(function () { if (!bitti) setTimeout(yeni, 350); }); }
      else { yanlis++; if (a.yanlis) a.yanlis(hedef.o.id); SES.fx('yanlis'); salla(b); var h0 = hedef, q = parcalar(h); q[q.length - 1] += '.'; SES.dizi(q, 'en').then(function () { if (!bitti && h0 === hedef) sor(); }); }
    });
    kok.querySelector('[data-ko-dinle]').addEventListener('click', function () { SES.fx('dokun'); sor(); });
    yeni();
    return { dur: function () { bitti = true; SES.sus(); } };
  }
  O.tamamla = tamamla; O.karisikKur = karisikKur;
  O.karisik = function (kok, a) { return karisik(kok, a, a.paket); };
  /* katalog: karışık durağın kayıtlı parçaları (çoğullar; sayı ve renk sözcükleri zaten kayıtlı) */
  O.karisikParca = function (P) {
    if (!P.karisik) return []; var TM = W.KIDS_TEMALAR, l = ['Find', 'Super! You found them all!'];
    P.ogeler({ kelimeSay: 99 }).filter(TM.karisikUygun).forEach(function (x) { l.push(TM.cogul(x) + '!', TM.cogul(x) + '.', x.en + '!', x.en + '.'); });
    return l;
  };

  var MOTOR = { sec: sec, yerlestir: yerlestir, simon: simon };
  /* her temanın oyununu kendi kimliğiyle kaydet (konuAc OYUN[d.id] ile çağırır) */
  K.PAKET.forEach(function (pid) {
    var P = K.al(pid), T = P.oyun3; if (!T || !T.motor || O[T.id]) return;
    O[T.id] = function (kok, a) { return MOTOR[T.motor](kok, a, a.paket && a.paket.oyun3 && a.paket.oyun3.id === T.id ? a.paket : P); };
  });
  /* katalog: bu oyunların söyleyebileceği bütün İngilizce cümleler */
  O.cumleler = function (P) {
    var T = P.oyun3, l = [], hepsi = P.ogeler({ kelimeSay: 99 }); if (!T || !T.motor) return l;
    hedefler(T, hepsi).forEach(function (x) {
      if (T.turlar) T.turlar(x).forEach(function (t) { l.push(t.soz); }); else l.push(T.soz(x));
      if (T.odalar) T.odalar.filter(function (r) { return x.oda.indexOf(r.id) > -1; }).forEach(function (r) { l.push(T.dogru(x, r)); }); else l.push(T.dogru(x));
    });
    if (T.odalar) T.odalar.forEach(function (r) { l.push(r.en + '.'); });
    (T.yabanci || []).forEach(function (id) { for (var i = 0; i < K.PAKET.length; i++) { var y = K.al(K.PAKET[i]).ogeler({ kelimeSay: 99 }).filter(function (o) { return o.id === id; })[0]; if (y) { l.push(y.en + '.'); break; } } });
    if (T.cark) l.push('Spin the wheel!');
    l.push(T.son);
    return l;
  };
  O.MOTOR = MOTOR;
})(window);
