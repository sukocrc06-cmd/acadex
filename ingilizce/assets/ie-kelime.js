/* ==========================================================================
   ACADINGO · IELTS · kelime ve deyim desteleri (assets/ie-kelime.js), 12.12.2026
   #kelime                  12 konu destesi + deyim destesi, bugünkü tekrar sayısı
   #kelime/<deste>          kelime listesi · #kelime/<deste>/kart · #kelime/<deste>/test
   #kelime/tekrar           bütün destelerden vadesi gelen kartlar (+ en çok 10 yeni)
   Aralıklı tekrar (Leitner): kutu 0–5, aralık ARALIK gün; "Bilmiyorum" kutu 1 + 10 dk,
   "Zor" kutu aynı, "Biliyorum" kutu +1. Durum ACX.ls 'ielts' → kelime[sözcük] = { k, t }.
   İçerik ielts_icerik 'kelime-1' (özgün tanım ve örnekler). Ses: ACX.ses (tarayıcı).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var ARALIK = [0, 1, 2, 4, 8, 16];   /* gün */
  var GUN = 864e5;

  function veri() { var r = IE.bul('kelime-1'); return r ? r.veri : null; }
  function desteler(v) { return v.desteler.concat([{ id: 'deyim', ad: 'Idioms', tr: 'Deyimler · yalnız Speaking', k: v.deyim.map(function (d) { return [d[0], 'idiom', d[1], '', d[2]]; }) }]); }
  function kd() { var s = IE.durum(); s.kelime = s.kelime || {}; return s; }
  function hal(s, w) { return s.kelime[w] || { k: 0, t: 0 }; }
  function vadeli(s, w, simdi) { var h = s.kelime[w]; return h && h.k > 0 && h.t <= simdi; }
  function notla(w, not, simdi) {   /* not: 0 bilmiyorum, 1 zor, 2 biliyorum (saf: yeni hâli döner) */
    var s = kd(), h = hal(s, w), k = not === 0 ? 1 : not === 1 ? Math.max(1, h.k) : Math.min(5, h.k + 1);
    var t = (simdi || Date.now()) + (not === 0 ? 10 * 60e3 : ARALIK[k] * GUN);
    s.kelime[w] = { k: k, t: t }; IE.durumYaz(s); return s.kelime[w];
  }
  function ogrenilen(s, d) { return d.k.filter(function (w) { return hal(s, w[0]).k >= 3; }).length; }

  IE.sayfa.kelime = function (kok, p) {
    var v = veri(); if (!v) { kok.innerHTML = '<div class="ie-yuk kagit">Kelime içeriği bulunamadı. Yönetici içerik SQL\'ini çalıştırınca burada açılır.</div>'; return; }
    var L = desteler(v);
    if (p[0] === 'tekrar') return calis(kok, tekrarListe(L), 'Bugünkü tekrar', '#kelime');
    var d = L.filter(function (x) { return x.id === p[0]; })[0];
    if (d && p[1] === 'kart') return calis(kok, d.k.slice(), d.ad, '#kelime/' + d.id);
    if (d && p[1] === 'test') return test(kok, d);
    if (d) return deste(kok, d);
    galeri(kok, L, v);
  };

  function tekrarListe(L) {
    var s = kd(), simdi = Date.now(), vade = [], yeni = [];
    L.forEach(function (d) { d.k.forEach(function (w) { if (vadeli(s, w[0], simdi)) vade.push(w); else if (!s.kelime[w[0]] && yeni.length < 10 && d.id !== 'deyim') yeni.push(w); }); });
    return vade.concat(yeni);
  }

  function galeri(kok, L, v) {
    var s = kd(), simdi = Date.now(), toplam = 0, ogr = 0, vade = 0;
    L.forEach(function (d) { toplam += d.k.length; ogr += ogrenilen(s, d); d.k.forEach(function (w) { if (vadeli(s, w[0], simdi)) vade++; }); });
    kok.innerHTML =
      '<section class="it-bas"><div class="wrap"><a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="ik-bas"><div data-gir="yukari"><h1 class="disp">Kelime <span class="alt">desteleri</span></h1><p class="giris">IELTS\'in en sık konuları, her biri on kelime. Kartları çevir, kendini sına; aralıklı tekrar unutmadan hemen önce kartı geri getirir.</p></div>' +
        '<div class="kagit ik-ozet" data-gir="dus" style="--r:1deg"><div><b data-ik-ogr>0</b><small>/ ' + toplam + ' öğrenildi</small></div><div class="ik-halka" style="--v:' + (ogr / toplam).toFixed(3) + '"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="ih-z"/><circle cx="20" cy="20" r="16" class="ik-d" pathLength="1"/></svg></div>' +
          '<a class="btn ana" href="#kelime/tekrar">Bugünkü tekrar · ' + (vade + Math.min(10, L.reduce(function (n, d) { return n + (d.id === 'deyim' ? 0 : d.k.filter(function (w) { return !s.kelime[w[0]]; }).length); }, 0))) + ' kart</a></div></div>' +
      '</div></section>' +
      '<section class="bolum"><div class="wrap"><div class="ik-galeri">' + L.map(function (d, i) {
        var o = ogrenilen(s, d), dv = d.k.filter(function (w) { return vadeli(s, w[0], simdi); }).length;
        return '<a class="kagit ik-deste' + (d.id === 'deyim' ? ' deyim' : '') + '" href="#kelime/' + d.id + '" style="--i:' + i + ';--v:' + (o / d.k.length).toFixed(3) + '" data-gir="yukari"><span class="ik-yigin" aria-hidden="true"><i></i><i></i><i></i></span><b>' + esc(d.ad) + '</b><small>' + esc(d.tr) + '</small>' +
          '<span class="ik-bar"><i></i></span><span class="mono">' + o + '/' + d.k.length + (dv ? ' · ' + dv + ' tekrar' : '') + '</span></a>';
      }).join('') + '</div><p class="it-not">' + esc(v.not) + '</p></div></section>';
    IE.say(IE.el('[data-ik-ogr]', kok), ogr, 900, 0);
  }

  function deste(kok, d) {
    var s = kd();
    kok.innerHTML = '<section class="it-bas"><div class="wrap"><a class="ie-geri" href="#kelime">← desteler</a><h1 class="disp">' + esc(d.ad) + ' <span class="alt">· ' + esc(d.tr) + '</span></h1>' +
      '<div class="dugmeler"><a class="btn ana" href="#kelime/' + d.id + '/kart">Kartlarla çalış</a>' + (d.id !== 'deyim' ? '<a class="btn" href="#kelime/' + d.id + '/test">Boşluk testi</a>' : '') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap"><div class="kagit ik-liste">' + d.k.map(function (w, i) {
        var h = hal(s, w[0]);
        return '<div class="ik-sat" style="--i:' + i + '"><button class="ik-ses" data-ik-ses="' + esc(w[0]) + '" title="dinle">🔊</button><b>' + esc(w[0]) + '</b><small class="mono">' + esc(w[1]) + '</small><span>' + esc(w[2]) + '</span><em>' + vurgu(w[4], w[0]) + '</em><span class="ik-kutu" title="kutu ' + h.k + '/5">' + [1, 2, 3, 4, 5].map(function (n) { return '<i class="' + (n <= h.k ? 'on' : '') + '"></i>'; }).join('') + '</span></div>';
      }).join('') + '</div>' + (d.id === 'deyim' ? '<p class="it-not">Deyimleri Writing\'de kullanma; Speaking\'de doğal geldiğinde kullan.</p>' : '') + '</div></section>';
    IE.els('[data-ik-ses]', kok).forEach(function (b) { b.onclick = function () { if (A.ses) A.ses(b.getAttribute('data-ik-ses'), .9); }; });
  }
  /* örnek cümlede kelimeyi (ya da kökünü: migrate → migrating) işaretle */
  function vurgu(ornek, w) {
    var lo = ornek.toLowerCase(), wl = w.toLowerCase(), i = lo.indexOf(wl), uz = wl.length;
    if (i < 0) { var kok0 = wl.split(' ')[0].slice(0, Math.max(4, Math.min(6, wl.length - 1))); i = lo.indexOf(kok0); if (i < 0) return esc(ornek); uz = kok0.length; }
    var son = i + uz; while (son < ornek.length && /[a-z]/i.test(ornek[son])) son++;
    return esc(ornek.slice(0, i)) + '<mark>' + esc(ornek.slice(i, son)) + '</mark>' + esc(ornek.slice(son));
  }

  /* kartlarla çalış */
  function calis(kok, liste, baslik, geri) {
    if (!liste.length) { kok.innerHTML = '<div class="ie-yuk kagit">Şu an tekrar edilecek kart yok. 🎉 <a href="#kelime">Destelere dön</a></div>'; return; }
    var i = 0, bil = 0;
    kok.innerHTML = '<section class="ik-calis"><div class="wrap"><a class="ie-geri" href="' + geri + '">← geri</a><div class="ik-ust"><b>' + esc(baslik) + '</b><span class="mono" data-ik-say></span></div><div class="ik-ilerle"><i data-ik-bar></i></div>' +
      '<div class="ik-sahne"><button class="ik-kart" data-ik-kart aria-label="Kartı çevir"><span class="ik-on"></span><span class="ik-arka"></span></button></div>' +
      '<div class="ik-not" data-ik-not hidden><button class="btn" data-ik-n="0">Bilmiyorum</button><button class="btn" data-ik-n="1">Zor</button><button class="btn ana" data-ik-n="2">Biliyorum</button></div>' +
      '<p class="it-not ik-ip">Karta dokun ya da boşluk tuşuna bas; sonra 1 · 2 · 3.</p></div></section>';
    var kart = IE.el('[data-ik-kart]', kok), nt = IE.el('[data-ik-not]', kok);
    function goster() {
      if (i >= liste.length) return bitti();
      var w = liste[i];
      kart.classList.remove('cevir'); nt.hidden = true;
      kart.querySelector('.ik-on').innerHTML = '<b>' + esc(w[0]) + '</b><small class="mono">' + esc(w[1]) + '</small><span class="ik-dinle" data-ik-dinle>🔊</span>';
      kart.querySelector('.ik-arka').innerHTML = '<b>' + esc(w[2]) + '</b>' + (w[3] ? '<span>' + esc(w[3]) + '</span>' : '') + '<em>' + vurgu(w[4], w[0]) + '</em>';
      IE.el('[data-ik-say]', kok).textContent = (i + 1) + ' / ' + liste.length;
      IE.el('[data-ik-bar]', kok).style.transform = 'scaleX(' + (i / liste.length).toFixed(3) + ')';
      kart.classList.remove('gel'); void kart.offsetWidth; kart.classList.add('gel');
    }
    function cevir() { kart.classList.add('cevir'); nt.hidden = false; }
    kart.onclick = function (e) { if (e.target.hasAttribute('data-ik-dinle')) { if (A.ses) A.ses(liste[i][0], .9); return; } if (kart.classList.contains('cevir')) kart.classList.remove('cevir'); else cevir(); };
    function notVer(n) { if (nt.hidden) return; notla(liste[i][0], n); if (n === 2) bil++; if (n === 0) liste.push(liste[i]); i++; goster(); }
    IE.els('[data-ik-n]', kok).forEach(function (b) { b.onclick = function () { notVer(+b.getAttribute('data-ik-n')); }; });
    function tus(e) { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (e.key === ' ') { e.preventDefault(); kart.click(); } else if (/^[123]$/.test(e.key)) notVer(+e.key - 1); }
    D.addEventListener('keydown', tus); IE.ayril = function () { D.removeEventListener('keydown', tus); };
    function bitti() {
      IE.el('.ik-sahne', kok).innerHTML = '<div class="kagit ik-bitti"><b>Bitti!</b><span>' + bil + ' kartı biliyordun. Kartlar unutmadan önce geri gelecek.</span><a class="btn ana" href="#kelime">Destelere dön</a></div>'; nt.hidden = true;
      IE.el('[data-ik-bar]', kok).style.transform = 'scaleX(1)'; if (A.sevin) A.sevin();
    }
    goster();
  }

  /* boşluk testi: örnek cümlede kelime boş, 4 seçenek aynı desteden */
  function soruKur(d, w) {
    var diger = d.k.filter(function (x) { return x[0] !== w[0]; }).map(function (x) { return x[0]; });
    for (var j = diger.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var t = diger[j]; diger[j] = diger[r]; diger[r] = t; }
    var sec = diger.slice(0, 3).concat([w[0]]).sort(function () { return Math.random() - .5; });
    var cumle = vurgu(w[4], w[0]).replace(/<mark>[^<]*<\/mark>/, '<span class="ik-bos">_____</span>');
    return { w: w, sec: sec, cumle: cumle };
  }
  function test(kok, d) {
    var sorular = d.k.slice().sort(function () { return Math.random() - .5; }).map(function (w) { return soruKur(d, w); }), i = 0, dogru = 0;
    kok.innerHTML = '<section class="ik-calis"><div class="wrap"><a class="ie-geri" href="#kelime/' + d.id + '">← ' + esc(d.ad) + '</a><div class="ik-ust"><b>Boşluk testi · ' + esc(d.ad) + '</b><span class="mono" data-ik-say></span></div><div class="ik-ilerle"><i data-ik-bar></i></div><div data-ik-t></div></div></section>';
    var yer = IE.el('[data-ik-t]', kok);
    function goster() {
      if (i >= sorular.length) { yer.innerHTML = '<div class="kagit ik-bitti"><b>' + dogru + ' / ' + sorular.length + '</b><span>' + (dogru >= 8 ? 'Harika; bu deste oturuyor.' : 'Yanlışlar tekrar destesine düştü; kartlarla bir tur daha.') + '</span><div class="dugmeler"><a class="btn ana" href="#kelime/' + d.id + '/kart">Kartlarla çalış</a><a class="btn" href="#kelime">Destelere dön</a></div></div>'; if (dogru >= 8 && A.sevin) A.sevin(); return; }
      var q = sorular[i];
      IE.el('[data-ik-say]', kok).textContent = (i + 1) + ' / ' + sorular.length; IE.el('[data-ik-bar]', kok).style.transform = 'scaleX(' + (i / sorular.length).toFixed(3) + ')';
      yer.innerHTML = '<div class="kagit ik-soru gel"><p>' + q.cumle + '</p><div class="ik-sec">' + q.sec.map(function (x) { return '<button data-ik-c="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div><p class="ik-ac" hidden></p></div>';
      IE.els('[data-ik-c]', yer).forEach(function (b) {
        b.onclick = function () {
          var ok = b.getAttribute('data-ik-c') === q.w[0];
          IE.els('[data-ik-c]', yer).forEach(function (x) { x.disabled = true; if (x.getAttribute('data-ik-c') === q.w[0]) x.classList.add('dogru'); });
          if (!ok) b.classList.add('yanlis');
          yer.querySelector('.ik-bos').textContent = q.w[0]; yer.querySelector('.ik-bos').classList.add(ok ? 'dogru' : 'yanlis');
          var ac = yer.querySelector('.ik-ac'); ac.hidden = false; ac.innerHTML = '<b>' + esc(q.w[0]) + '</b> = ' + esc(q.w[2]) + (q.w[3] ? ' · <em>' + esc(q.w[3]) + '</em>' : '');
          notla(q.w[0], ok ? 2 : 0); if (ok) dogru++;
          setTimeout(function () { i++; goster(); }, ok ? 1100 : 2300);
        };
      });
    }
    goster();
  }

  IE.kelime = { notla: notla, ARALIK: ARALIK, tekrarListe: tekrarListe, soruKur: soruKur, vurgu: vurgu, desteler: desteler };
})();
