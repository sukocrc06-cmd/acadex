/* ==========================================================================
   ACADINGO · IELTS · Listening Lab (assets/ie-listening.js), 12.12.2026
   Rotalar: #listening (lobi + ses denemesi + tuzak rehberi) · #listening/sinav (kayıt BİR KEZ
   çalar, durdurma yok; bitince 2 dk kontrol, sonra kendiliğinden biter) · #listening/pratik
   (bölüm bölüm, durdur/tekrar/hız, bölüm kontrolünden sonra transkript) · sonuc · incele.
   Sınav ekranı, puanlama, sonuç ve inceleme Reading motorundan (ie-reading.js, TUR.listening).
   Ses: önce tarayıcının sesi (speechSynthesis). Rol başına ayrı ses (cins + aksan, yoksa perde
   farkı). Chrome uzun cümlede susabildiği için metin cümle cümle okunur. Kokoro dosyaları depoda
   varsa (IE.sesDosya, tools/ielts-ses.js) satır satır onlar çalar; eksik ya da bozuk dosyada o satır
   tarayıcı sesine düşer. Hız düğmesi dosyada playbackRate'tir.
   Konum taslakta (taslak[id].dinle): sayfa yenilenirse bulunduğu cümlenin başından sürer.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE || !IE.reading) return;
  var esc = IE.esc, A = W.ACX || {};
  var SS = W.speechSynthesis, sesVar = !!(SS && W.SpeechSynthesisUtterance);
  var KADIN = /female|woman|samantha|victoria|karen|moira|tessa|fiona|serena|susan|zira|hazel|libby|sonia|natasha|aria|jenny|emma|kate|martha|catherine|amelie|ava|allison|joanna|salli|kimberly|google uk english female|google us english/i;
  var ERKEK = /\bmale\b|\bman\b|daniel|alex|fred|oliver|george|ryan|guy|thomas|arthur|david|mark|james|william|lee|rishi|aaron|gordon|google uk english male/i;

  /* rol → ses: aynı aksan + cins, olmazsa aynı dil; roller mümkünse farklı ses alır */
  function sesler() { return sesVar ? SS.getVoices().filter(function (v) { return /^en(-|_|$)/i.test(v.lang); }) : []; }
  function cinsi(v) { return KADIN.test(v.name) ? 'k' : ERKEK.test(v.name) ? 'e' : '?'; }
  function sesAta(roller) {
    var L = sesler(), kul = {}, out = {};
    Object.keys(roller).forEach(function (k) {
      var r = roller[k], ak = String(r.aksan || 'en-GB').toLowerCase().replace('_', '-');
      var aday = [
        L.filter(function (v) { return v.lang.toLowerCase().replace('_', '-') === ak && cinsi(v) === r.cins; }),
        L.filter(function (v) { return cinsi(v) === r.cins; }),
        L.filter(function (v) { return v.lang.toLowerCase().replace('_', '-') === ak; }),
        L
      ];
      var sec = null;
      for (var i = 0; i < aday.length && !sec; i++) sec = aday[i].filter(function (v) { return !kul[v.name]; })[0] || null;
      for (var j = 0; j < aday.length && !sec; j++) sec = aday[j][0] || null;
      if (sec) kul[sec.name] = 1;
      out[k] = sec;
    });
    return out;
  }
  function cumleler(t) { return String(t).replace(/([.!?])\s+(?=[A-Z"'])/g, '$1\n').split('\n').filter(Boolean); }

  /* ================= OYNATICI ================= */
  function kur(o, el, mod, cb) {
    var v = o.v, sinav = mod === 'sinav', L = [];
    v.metinler.forEach(function (m) { m.senaryo.forEach(function (z, i) { L.push({ m: m.no, i: i, z: z }); }); });
    o.t.dinle = o.t.dinle || { i: 0, bitti: false, kontrolBitis: null };
    var d = o.t.dinle, calisiyor = false, durdu = false, bekTimer = null, kontrolTimer = null, hiz = 1, harita = null, sira = 0, dosya = null, cal = null;
    var rolRenk = { anlatici: 'var(--ink3)', kadin: 'var(--listening)', erkek: 'var(--writing)', rehber: 'var(--reading)', maya: 'var(--speaking)', tom: 'var(--writing)', hoca: 'var(--listening)' };

    el.innerHTML =
      '<div class="il-sahne">' +
        '<div class="il-kulak" aria-hidden="true"><span class="il-halka h1"></span><span class="il-halka h2"></span><span class="il-halka h3"></span>' +
          '<svg viewBox="0 0 120 120"><path d="M24 70 V60 A36 36 0 0 1 96 60 V70" class="ilk-b"/><rect x="14" y="64" width="22" height="34" rx="9" class="ilk-k"/><rect x="84" y="64" width="22" height="34" rx="9" class="ilk-k"/></svg>' +
          '<div class="il-eq">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '</div></div>' +
        '<div class="il-bilgi"><span class="il-kim" data-il-kim>hazır</span><b data-il-durum>' + (sinav ? 'Kayıt bir kez çalacak.' : 'Pratik kipi: durdurabilir, bölümü yeniden dinleyebilirsin.') + '</b><small data-il-alt>' + (sesVar ? 'Kulaklık tak, sesi aç.' : 'Bu tarayıcı sesli okumayı desteklemiyor.') + '</small></div>' +
        '<ol class="il-bolumler">' + v.metinler.map(function (m) { return '<li data-il-b="' + m.no + '"><span>Part ' + m.no + '</span><i><b></b></i></li>'; }).join('') + '</ol>' +
        '<div class="il-dug">' +
          '<button class="btn ana" data-il-bas>' + (d.i > 0 && !d.bitti ? '▶ Kaldığın yerden sürdür' : '▶ Başlat') + '</button>' +
          (sinav ? '' : '<button class="btn" data-il-dur hidden>⏸ Durdur</button><button class="btn" data-il-geri>⟲ Bölümün başı</button><button class="btn" data-il-atla hidden>Bekleme süresini atla ⏭</button><label class="il-hiz">hız <select data-il-hiz><option value=".85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option></select></label>') +
        '</div>' +
        (sinav ? '<p class="il-not">Gerçek sınavda kayıt durdurulmaz ve bir kez çalar. Soruları bekleme sürelerinde oku; cevapları dinlerken yaz.</p>' : '') +
      '</div>';
    var $ = function (s) { return el.querySelector(s); };
    function durumYaz(kim, b, alt) {
      if (kim != null) { var r = v.roller[kim] || {}; $('[data-il-kim]').textContent = kim ? (r.ad || kim) : 'bekleme'; $('[data-il-kim]').style.setProperty('--t', rolRenk[kim] || 'var(--ink3)'); }
      if (b != null) $('[data-il-durum]').textContent = b;
      if (alt != null) $('[data-il-alt]').textContent = alt;
    }
    function ilerleme() {
      v.metinler.forEach(function (m) {
        var top = L.filter(function (x) { return x.m === m.no; }), bit = top.filter(function (x) { return L.indexOf(x) < d.i; }).length;
        var li = $('[data-il-b="' + m.no + '"]'); li.querySelector('b').style.transform = 'scaleX(' + (d.bitti ? 1 : bit / top.length) + ')';
        li.classList.toggle('on', !d.bitti && L[d.i] && L[d.i].m === m.no);
      });
    }
    function kaydet() { if (o.kaydet) o.kaydet(); else { var s = IE.durum(); s.taslak[o.r.id] = o.t; IE.durumYaz(s); } }
    function konusuyor(var_) { el.classList.toggle('konusuyor', var_); }

    function oyna() {
      if (calisiyor) return;
      if (!sesVar && !dosya) { IE.soyle('Tarayıcın sesli okumayı desteklemiyor. Chrome ya da Edge ile dene.', 5000); return; }
      calisiyor = true; durdu = false; sira++;
      harita = harita || (sesVar ? sesAta(v.roller) : {});
      $('[data-il-bas]').hidden = true; if (!sinav) { $('[data-il-dur]').hidden = false; }
      adim(sira);
    }
    function adim(benim) {
      if (benim !== sira || durdu || !el.isConnected) return;
      ilerleme();
      if (d.i >= L.length) return bitis();
      var x = L[d.i];
      if (o.metinSec && o.t.metin !== x.m) o.metinSec(x.m, true);
      if (x.z.bekle) {
        var kalan = x.z.bekle; konusuyor(false); durumYaz('', x.z.n || 'Soruları oku', kalan + ' sn');
        if (!sinav) $('[data-il-atla]').hidden = false;
        clearInterval(bekTimer);
        bekTimer = setInterval(function () {
          if (benim !== sira || durdu) { clearInterval(bekTimer); return; }
          kalan--; durumYaz(null, null, kalan + ' sn');
          if (kalan <= 0) { clearInterval(bekTimer); if (!sinav) $('[data-il-atla]').hidden = true; d.i++; kaydet(); adim(benim); }
        }, 1000);
        return;
      }
      var r = v.roller[x.z.k] || {}, parcalar = cumleler(x.z.s || x.z.t), k = 0;
      durumYaz(x.z.k, 'Part ' + x.m + ' · ' + (v.metinler[x.m - 1] || {}).baslik, sinav ? 'Dinle ve yaz.' : 'Durdurabilir, bölümün başına dönebilirsin.');
      konusuyor(true);
      var sonra = function () { konusuyor(false); d.i++; kaydet(); setTimeout(function () { adim(benim); }, x.z.k === 'anlatici' ? 700 : 350); };
      var url = dosya && dosya[x.m + '-' + x.i];
      if (url) {   /* doğal ses */
        var a = cal = new Audio(url), bitti0 = false;
        a.playbackRate = hiz; a.preservesPitch = true;
        var tamam = function () { if (bitti0) return; bitti0 = true; if (benim === sira && !durdu) sonra(); };
        a.onended = tamam;
        a.onerror = function () { if (bitti0) return; bitti0 = true; if (benim === sira && !durdu) tts(); };
        var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'AbortError') return; a.onerror(); });
        return;
      }
      tts();
      function tts() {
      if (!sesVar) { sonra(); return; }
      (function soyle() {
        if (benim !== sira || durdu) return;
        if (k >= parcalar.length) { sonra(); return; }
        var u = new SpeechSynthesisUtterance(parcalar[k++]);
        u.lang = r.aksan || 'en-GB'; if (harita[x.z.k]) u.voice = harita[x.z.k];
        u.rate = (r.hiz || 1) * hiz; u.pitch = r.perde || 1;
        var bitti = false, guv = setTimeout(function () { if (!bitti) { bitti = true; soyle(); } }, 4000 + u.text.length * 120);   /* onend gelmezse takılma */
        u.onend = u.onerror = function () { if (bitti) return; bitti = true; clearTimeout(guv); soyle(); };
        try { SS.speak(u); } catch (e) { bitti = true; clearTimeout(guv); setTimeout(soyle, 50); }
      })();
      }
    }
    function bitis() {
      calisiyor = false; konusuyor(false); d.bitti = true; ilerleme(); kaydet();
      if (!sinav) { durumYaz('', 'Kayıt bitti.', 'Bölümleri kontrol et ya da "Bitir ve puanla"ya bas.'); $('[data-il-bas]').hidden = false; $('[data-il-bas]').textContent = '▶ Baştan dinle'; $('[data-il-dur]').hidden = true; return; }
      d.kontrolBitis = d.kontrolBitis || Date.now() + 120e3; kaydet();
      clearInterval(kontrolTimer);
      kontrolTimer = setInterval(function () {
        if (!el.isConnected) { clearInterval(kontrolTimer); return; }
        var kal = (d.kontrolBitis - Date.now()) / 1000; durumYaz('', 'Cevaplarını kontrol et', IE.sure(kal) + ' sonra sınav biter');
        if (kal <= 0) { clearInterval(kontrolTimer); if (cb && cb.bitti) cb.bitti(); }
      }, 1000);
    }
    function dur() { durdu = true; calisiyor = false; sira++; clearInterval(bekTimer); clearInterval(kontrolTimer); konusuyor(false); if (cal) { try { cal.pause(); } catch (e) { /* yok */ } cal = null; } try { if (sesVar) SS.cancel(); } catch (e) { /* yok */ } }

    $('[data-il-bas]').onclick = function () { if (d.bitti && !sinav) { d.i = 0; d.bitti = false; } oyna(); };
    if (!sinav) {
      $('[data-il-dur]').onclick = function () { dur(); $('[data-il-dur]').hidden = true; $('[data-il-bas]').hidden = false; $('[data-il-bas]').textContent = '▶ Sürdür'; durumYaz('', 'Durduruldu', ''); };
      $('[data-il-geri]').onclick = function () { var bas = L.findIndex(function (x) { return x.m === (L[Math.min(d.i, L.length - 1)] || L[0]).m; }); dur(); d.i = Math.max(0, bas); d.bitti = false; kaydet(); ilerleme(); oyna(); };
      $('[data-il-atla]').onclick = function () { clearInterval(bekTimer); $('[data-il-atla]').hidden = true; d.i++; kaydet(); adim(sira); };
      $('[data-il-hiz]').onchange = function (e) { hiz = +e.target.value; if (cal) cal.playbackRate = hiz; };
    }
    ilerleme();
    if (IE.sesDosya && o.r && o.r.id) IE.sesDosya(o.r.id).then(function (x) {
      if (!x || !el.isConnected) return; dosya = x;
      el.classList.add('dogal');
      if (!calisiyor) durumYaz(null, null, 'Doğal ses hazır (Kokoro). Kulaklık tak, sesi aç.');
    });
    if (sinav && d.bitti) bitis();   /* kontrol süresindeyken yenilendi */
    if (sesVar && SS.onvoiceschanged !== undefined) SS.onvoiceschanged = function () { harita = null; };
    return { dur: dur, L: L };
  }

  /* ================= LOBİ ================= */
  var TUZAK = [
    ['Düzeltme', 'Konuşmacı önce bir şey söyler, sonra düzeltir: "Sunday… actually, Saturday." Son söyleneni yaz.'],
    ['Harf harf', 'İsimler ve kodlar harf harf okunur. A/E/I, G/J, B/P/V karışmasın; harfleri duyduğun anda yaz.'],
    ['Sayılar', '15/50, 13/30 vurgusu farklı. Para, tarih, saat için rakam yaz: kelime sınırını korur.'],
    ['Eş anlamlı', 'Soru kağıdındaki kelime kayıtta nadiren aynen geçer: "about" ↔ "roughly", "needs" ↔ "short of".'],
    ['Kelime sınırı', 'ONE WORD ONLY ise iki kelime yanlış. "a/the" ekleme; çoğul eki önemli (satellites ≠ satellite).'],
    ['Yön', 'Planlarda konuşmacının bakış açısını takip et: "as you come in", "opposite", "on the far side".']
  ];
  function lobi(kok, r, liste) {
    var s = IE.durum(), t = (s.taslak || {})[r.id], gec = ((s.listening || {})[r.id] || {}).gecmis || [], v = r.veri;
    kok.innerHTML =
      '<section class="ir-lobi" data-b="listening"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="ir-lobi-g">' +
          '<div data-gir="yukari"><span class="yer"><span class="saat" style="background:var(--listening)">Listening</span><span>4 bölüm · 40 soru · ~30 dk</span></span>' +
            '<h1 class="disp">Listening <span class="alt">Lab</span></h1>' +
            '<p class="giris">Kayıt bir kez çalar. Dört bölüm giderek zorlaşır: gündelik konuşma, tek kişilik anlatım, öğrenci tartışması, akademik ders. Sonunda transkriptte her cevabın duyulduğu yer işaretli.</p>' +
            '<div class="dugmeler">' +
              (t ? '<a class="btn ana" href="#listening/' + t.mod + '/' + r.id + '">Kaldığın yerden sürdür (' + (t.mod === 'sinav' ? 'sınav' : 'pratik') + ')</a>' : '<a class="btn ana" href="#listening/sinav/' + r.id + '">' + esc(r.baslik.split('·').pop().trim()) + ' · sınava başla</a>') +
              '<a class="btn" href="#listening/pratik/' + r.id + '">Pratik kipi</a>' +
              (gec.length ? '<a class="btn" href="#listening/sonuc/' + r.id + '">Son sonucun</a>' : '') +
            '</div>' +
            (t ? '<button class="ir-sil" data-ir-sil>taslağı sil, baştan başla</button>' : '') +
          '</div>' +
          '<div class="kagit il-deneme" data-gir="dus" style="--r:1.5deg"><span class="etiket">ses denemesi</span>' +
            '<p>Sınavdan önce sesleri dinle. Her konuşmacının sesi farklı; tarayıcında İngilizce ses yoksa Chrome ya da Edge kullan.</p>' +
            '<div class="il-roller">' + Object.keys(v.roller).filter(function (k) { return k !== 'anlatici'; }).map(function (k) { var x = v.roller[k]; return '<button data-il-dene="' + k + '"><b>' + esc(x.ad) + '</b><small>' + esc(x.aksan) + '</small></button>'; }).join('') + '</div>' +
            '<p class="il-ses-d" data-il-ses-d>' + (sesVar ? '' : 'Bu tarayıcı sesli okumayı desteklemiyor.') + '</p></div>' +
        '</div>' +
        (gec.length ? '<div class="ir-gecmis" data-gir="yukari"><span class="etiket">denemelerin</span><div class="ir-cubuk">' + gec.slice(-8).map(function (g) { return '<span style="--b:' + (g.band / 9).toFixed(3) + '"><b>' + IE.bandYaz(g.band) + '</b><small>' + g.dogru + '/40</small></span>'; }).join('') + '</div></div>' : '') +
      '</div></section>' + IE.reading.denemeler(IE.reading.TUR.listening, liste || [r]) +
      '<section class="bolum"><div class="wrap"><span class="etiket">dört bölüm</span><div class="il-dort">' + v.metinler.map(function (m, i) {
        var tip = m.gruplar.map(function (g) { return IE.reading.TIP_AD[g.tip]; }).filter(function (x, j, a) { return a.indexOf(x) === j; });
        return '<div class="kagit il-bk" style="--i:' + i + '" data-gir="yukari"><span class="mono">PART ' + m.no + ' · ' + m.ilk + '–' + m.son + '</span><b>' + ['Gündelik konuşma', 'Gündelik anlatım', 'Eğitim ortamında tartışma', 'Akademik ders'][i] + ' · ' + esc(m.baslik) + '</b><small>' + esc(tip.join(' · ')) + '</small><i class="ir-zorluk" style="--z:' + (i + 1) + '"></i></div>';
      }).join('') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap"><span class="etiket">tuzak rehberi</span><h2 class="disp il-h2">Kayıt seni nasıl kandırır?</h2><div class="il-tuzak">' +
        TUZAK.map(function (x, i) { return '<div class="kagit" data-gir="yukari" style="--d:' + (i * .05) + 's"><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('') +
        '<div class="kagit il-duzeltme" data-gir="yukari" data-il-duz><b>Canlı örnek: düzeltme tuzağı</b><p class="il-dz"><span>The group meets on</span> <s>Sunday</s> <em>… actually, from next term,</em> <mark>Saturday</mark>.</p><button class="btn" data-il-dz>🔊 Dinle</button></div>' +
      '</div></div></section>';
    var sil = IE.el('[data-ir-sil]', kok); if (sil) sil.onclick = function () { var s2 = IE.durum(); delete s2.taslak[r.id]; IE.durumYaz(s2); lobi(kok, r, liste); };
    var harita = null;
    IE.els('[data-il-dene]', kok).forEach(function (b) {
      b.onclick = function () {
        if (!sesVar) return; harita = harita || sesAta(v.roller);
        var k = b.getAttribute('data-il-dene'), x = v.roller[k], u = new SpeechSynthesisUtterance('Hello, my name is ' + x.ad + '. Can you hear me clearly?');
        u.lang = x.aksan; if (harita[k]) u.voice = harita[k]; u.pitch = x.perde || 1; u.rate = x.hiz || 1; SS.cancel(); SS.speak(u);
        IE.el('[data-il-ses-d]', kok).textContent = harita[k] ? 'Ses: ' + harita[k].name + ' (' + harita[k].lang + ')' : 'İngilizce ses bulunamadı; tarayıcının varsayılan sesi kullanılıyor.';
      };
    });
    if (IE.sesDosya) IE.sesDosya(r.id).then(function (x) { var y = IE.el('[data-il-ses-d]', kok); if (x && y) y.textContent = 'Bu denemenin doğal sesleri hazır: sınavda kayıtlı Kokoro sesleri çalacak (deneme düğmeleri tarayıcı sesidir).'; });
    var dz = IE.el('[data-il-dz]', kok);
    if (dz) dz.onclick = function () {
      var kutu = IE.el('[data-il-duz]', kok); kutu.classList.remove('oyna'); void kutu.offsetWidth; kutu.classList.add('oyna');
      if (sesVar) { SS.cancel(); var u = new SpeechSynthesisUtterance('The group meets on Sunday… actually, from next term, Saturday.'); u.lang = 'en-GB'; SS.speak(u); }
    };
    IE.ayril = function () { if (sesVar) try { SS.cancel(); } catch (e) { /* yok */ } };
  }

  IE.sayfa.listening = IE.reading.sayfaGenel('listening', lobi);
  IE.dinle = { kur: kur, sesAta: sesAta, cumleler: cumleler, cinsi: cinsi };
})();
