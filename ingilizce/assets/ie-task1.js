/* ==========================================================================
   ACADINGO · IELTS · Writing Task 1 stüdyosu (assets/ie-task1.js), 12.12.2026
   #task1          galeri (6 grafik) + 4 blok yapı + dil atölyesi (4 aile)
   #task1/<id>     6 adım: soru → ana özellikler → overview → model cevap (cümle cümle,
                   grafik eşzamanlı vurgulanır, isteğe bağlı sesli) → dil kutusu → kendin yaz
   Yazma denetimi yerel ve kesin olmayan ölçüler (kelime, overview, sayı, görüş, paragraf,
   soruyu kopyalama). ACX.yz('kompozisyon') açıksa band tahmini ekler (resmî değil).
   İçerik ve grafik verileri özgün/kurgusal; kitaplardan kopya yok.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var TUR_AD = { cizgi: 'Çizgi grafik', sutun: 'Sütun grafik', pasta: 'Pasta grafik', tablo: 'Tablo', surec: 'Süreç', harita: 'Harita', karma: 'Karma grafik' };
  var ADIM = ['Soru', 'Ana özellikler', 'Overview', 'Model cevap', 'Dil kutusu', 'Kendin yaz'];
  var PAR_AD = ['Giriş', 'Overview', 'Ayrıntı 1', 'Ayrıntı 2'];

  /* ---------- dil atölyesi (özgün örnekler) ---------- */
  var FIIL = [['increased', 'an increase'], ['rose', 'a rise'], ['decreased', 'a decrease'], ['fell', 'a fall'], ['dropped', 'a drop'], ['grew', 'growth'], ['declined', 'a decline'], ['fluctuated', 'a fluctuation']];
  var ZARF = [['slightly', 'slight'], ['gradually', 'gradual'], ['steadily', 'steady'], ['significantly', 'significant'], ['sharply', 'sharp'], ['dramatically', 'dramatic']];
  var ATOLYE = [
    { id: 'egilim', ad: 'Eğilim', alt: 'çizgi ve sütun grafik', ipucu: 'Aynı bilgiyi iki kalıpla yaz: fiil + zarf ya da sıfat + isim. Sınavda ikisini değiştirerek kullanmak kelime puanını yükseltir.' },
    { id: 'oran', ad: 'Oran', alt: 'pasta ve tablo', ipucu: 'Pasta grafik miktar değil oran gösterir: "the amount of" değil "the proportion/share of". Yüzdeleri kesirle çeşitlendir.', kalip: [['50%', 'half'], ['52%', 'just over half'], ['48%', 'just under half'], ['25%', 'a quarter'], ['33%', 'a third'], ['75%', 'three quarters'], ['10%', 'a tenth'], ['20%', 'a fifth']], cumle: ['X accounted for 25% of …', 'X made up a quarter of …', 'X represented the largest share of …', 'The figure for X was twice as high as that for Y.'] },
    { id: 'surec', ad: 'Süreç', alt: 'diyagram', ipucu: 'Süreçte yapan değil yapılan önemlidir: edilgen çatı (is collected, are sorted). Sıralama sözcükleriyle bağla.', kalip: [['First,', 'ilk adım'], ['Next, / Then,', 'sonraki'], ['After that,', 'ardından'], ['Once this stage is complete,', 'bu bitince'], ['At the same time,', 'eşzamanlı'], ['Finally,', 'son adım']], cumle: ['The bottles are collected and taken to a plant.', 'Once they have been sorted, they are washed.', 'The glass is then crushed into small pieces.'] },
    { id: 'harita', ad: 'Harita', alt: 'iki dönem karşılaştırma', ipucu: 'Bugüne kadar olan değişimde present perfect passive: has been built / has been replaced. Yön ve konum sözcükleri şart.', kalip: [['has been built', 'yapıldı'], ['has been replaced by', 'yerine … geldi'], ['has been converted into', '… e dönüştürüldü'], ['has been extended', 'genişletildi'], ['has been demolished', 'yıkıldı'], ['remains unchanged', 'değişmedi']], cumle: ['To the north of the river, the farmland has been replaced by houses.', 'The shop in the centre has been converted into a supermarket.'] }
  ];

  IE.sayfa.task1 = function (kok, p) {
    var liste = IE.bolum('task1');
    if (!liste.length) { kok.innerHTML = '<div class="ie-yuk kagit">Task 1 içeriği bulunamadı. Yönetici içerik SQL\'ini çalıştırınca burada açılır.</div>'; return; }
    if (p[0]) { var r = IE.bul(p[0]); if (r && r.bolum === 'task1') return studyo(kok, r, liste); }
    galeri(kok, liste);
  };

  function ilerle(id) { var s = IE.durum(); s.task1 = s.task1 || {}; return s.task1[id] || {}; }
  function ilerleYaz(id, ek) { var s = IE.durum(); s.task1 = s.task1 || {}; s.task1[id] = Object.assign({}, s.task1[id] || {}, ek); IE.durumYaz(s); }

  /* ================= GALERİ ================= */
  function galeri(kok, liste) {
    kok.innerHTML =
      '<section class="it1-bas"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="it1-bas-g">' +
          '<div data-gir="yukari"><span class="yer"><span class="saat" style="background:var(--writing)">Writing</span><span>Task 1 · 20 dk · en az 150 kelime</span></span>' +
            '<h1 class="disp">Task 1 <span class="alt">stüdyosu</span></h1>' +
            '<p class="giris">Grafiği yorumlamazsın, raporlarsın. Yedi grafik türü, her birinde aynı dört blok: giriş, overview, iki ayrıntı paragrafı.</p>' +
            '<div class="dugmeler"><a class="btn" href="#task2">Task 2 stüdyosu →</a></div></div>' +
          '<div class="kagit it1-blok" data-gir="dus" style="--r:1.2deg"><span class="etiket">dört blok</span>' +
            [['Giriş', 'soruyu kendi kelimelerinle yeniden yaz', '1 cümle'], ['Overview', 'en önemli 2 eğilim, sayısız', '1–2 cümle'], ['Ayrıntı 1', 'ilk grup veriyi sayılarla karşılaştır', '2–3 cümle'], ['Ayrıntı 2', 'öteki grup veriyi karşılaştır', '2–3 cümle']].map(function (x, i) {
              return '<div class="it1-b" style="--i:' + i + '"><b>' + x[0] + '</b><span>' + x[1] + '</span><small>' + x[2] + '</small></div>';
            }).join('') +
            '<p class="it1-olcut">Puan: <b>görevi karşılama</b> · <b>tutarlılık</b> · <b>kelime</b> · <b>dil bilgisi</b>, her biri %25. Task 1, Writing puanının üçte biri.</p></div>' +
        '</div>' +
      '</div></section>' +
      '<section class="bolum"><div class="wrap"><span class="etiket">' + liste.length + ' grafik</span><div class="it1-galeri">' + liste.map(function (r, i) {
        var ilr = ilerle(r.id), adim = ilr.adim || 0;
        return '<a class="kagit it1-kart' + (ilr.bitti ? ' bitti' : '') + '" href="#task1/' + r.id + '" style="--d:' + (i * .06) + 's" data-gir="yukari"><div class="it1-mini" data-mini="' + r.id + '"></div>' +
          '<span class="mono">' + esc(TUR_AD[r.veri.tur]) + '</span><b>' + esc(r.baslik.split('·').pop().trim()) + '</b>' +
          '<span class="it1-nokta" aria-label="' + adim + '/6 adım">' + ADIM.map(function (_, k) { return '<i class="' + (k < adim ? 'on' : '') + '"></i>'; }).join('') + '</span>' + (ilr.bitti ? '<span class="damga it1-damga">yazıldı</span>' : '') + '</a>';
      }).join('') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap"><div class="kagit it1-atolye" data-gir="yukari"><header><span class="etiket">dil atölyesi</span><div class="it-sec" role="tablist">' +
        ATOLYE.map(function (a, i) { return '<button role="tab" aria-selected="' + (i === 0) + '" data-at="' + a.id + '">' + a.ad + '<small>' + a.alt + '</small></button>'; }).join('') + '</div></header><div data-at-ic></div></div></div></section>';
    liste.forEach(function (r) { var el = IE.el('[data-mini="' + r.id + '"]', kok); if (el && IE.grafik) IE.grafik.ciz(el, r.veri, { mini: true }); });
    var ic = IE.el('[data-at-ic]', kok);
    function at(id) {
      IE.els('[data-at]', kok).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-at') === id ? 'true' : 'false'); });
      var a = ATOLYE.filter(function (x) { return x.id === id; })[0];
      if (id === 'egilim') {
        ic.innerHTML = '<p class="it1-ip">' + esc(a.ipucu) + '</p><div class="it1-donus"><label>Fiil <select data-f>' + FIIL.map(function (f, i) { return '<option value="' + i + '">' + f[0] + '</option>'; }).join('') + '</select></label><label>Zarf <select data-z>' + ZARF.map(function (z, i) { return '<option value="' + i + '"' + (i === 2 ? ' selected' : '') + '>' + z[0] + '</option>'; }).join('') + '</select></label></div>' +
          '<div class="it1-cift"><p data-c1></p><span class="it1-ok" aria-hidden="true">⇅</span><p data-c2></p></div><svg class="it1-egim" viewBox="0 0 300 90" aria-hidden="true"><path data-eg pathLength="1"/></svg>';
        var f = IE.el('[data-f]', ic), z = IE.el('[data-z]', ic), EG = { slightly: .12, gradually: .3, steadily: .4, significantly: .65, sharply: .8, dramatically: .95 };
        var g = function () {
          var fi = FIIL[+f.value], zi = ZARF[+z.value], a2 = /^[aeiou]/.test(zi[1]) ? 'an ' : 'a ', isim = fi[1].replace(/^an? /, ''), sayilamaz = fi[1] === 'growth';
          IE.el('[data-c1]', ic).innerHTML = 'From May to June, sales <b>' + fi[0] + ' ' + zi[0] + '</b>.';
          IE.el('[data-c2]', ic).innerHTML = 'From May to June, there was <b>' + (sayilamaz ? '' : a2) + zi[1] + ' ' + isim + '</b> in sales.';
          var e = EG[zi[0]], asagi = /decreas|fell|drop|declin/.test(fi[0]), dal = fi[0] === 'fluctuated';
          var y0 = asagi ? 15 : 75, y1 = asagi ? 15 + 60 * e : 75 - 60 * e;
          IE.el('[data-eg]', ic).setAttribute('d', dal ? 'M10 45 L60 25 L110 62 L160 28 L210 60 L260 35 L290 45' : 'M10 ' + y0 + ' C100 ' + y0 + ' 200 ' + y1 + ' 290 ' + y1);
          var sv = IE.el('.it1-egim', ic); sv.classList.remove('oyna'); void sv.offsetWidth; sv.classList.add('oyna');
        };
        f.onchange = g; z.onchange = g; g();
      } else {
        ic.innerHTML = '<p class="it1-ip">' + esc(a.ipucu) + '</p><div class="it1-kalip">' + a.kalip.map(function (k, i) { return '<span style="--i:' + i + '"><b>' + esc(k[0]) + '</b><small>' + esc(k[1]) + '</small></span>'; }).join('') + '</div><ul class="it1-cum">' + a.cumle.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
      }
    }
    IE.els('[data-at]', kok).forEach(function (b) { b.onclick = function () { at(b.getAttribute('data-at')); }; });
    at('egilim');
  }

  /* ================= STÜDYO ================= */
  function studyo(kok, r, liste) {
    var v = r.veri, ilr = ilerle(r.id), adim = Math.min(5, ilr.adimAc != null ? ilr.adimAc : 0), sira = liste.indexOf(r), sonraki = liste[sira + 1];
    kok.innerHTML =
      '<section class="it1-st"><div class="wrap">' +
        '<a class="ie-geri" href="#task1">← Task 1 stüdyosu</a>' +
        '<header class="it1-st-b"><span class="mono">' + esc(TUR_AD[v.tur]) + ' · ' + (sira + 1) + '/' + liste.length + '</span><h1 class="disp">' + esc(r.baslik.split('·').pop().trim()) + '</h1></header>' +
        '<ol class="it1-ray" role="tablist">' + ADIM.map(function (a, i) { return '<li><button role="tab" data-adim="' + i + '"><i>' + (i + 1) + '</i>' + a + '</button></li>'; }).join('') + '</ol>' +
        '<div class="it1-g">' +
          '<div class="kagit it1-grafik" data-gir="dus"><div data-graf></div></div>' +
          '<div class="it1-panel" data-panel aria-live="polite"></div>' +
        '</div>' +
      '</div></section>';
    var gr = IE.grafik.ciz(IE.el('[data-graf]', kok), v);
    var panel = IE.el('[data-panel]', kok), ses = null;
    function sesDur() { if (W.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* yok */ } ses = null; }
    IE.ayril = function () { sesDur(); clearInterval(yazSaat); };
    var yazSaat = null;

    function git(i) {
      sesDur(); gr.temizle(); adim = i;
      var en = Math.max(ilerle(r.id).adim || 0, i + 1); ilerleYaz(r.id, { adim: en, adimAc: i });
      IE.els('[data-adim]', kok).forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.classList.toggle('gecti', k < en); });
      panel.classList.remove('gir'); void panel.offsetWidth; panel.classList.add('gir');
      [soru, ozellik, overview, model, dil, yaz][i]();
    }
    IE.els('[data-adim]', kok).forEach(function (b) { b.onclick = function () { git(+b.getAttribute('data-adim')); }; });
    function ileri(t) { return '<div class="it1-ileri">' + (adim < 5 ? '<button class="btn ana" data-ileri>' + (t || 'Sonraki adım') + ' →</button>' : '') + '</div>'; }
    function ileriBag() { var b = IE.el('[data-ileri]', panel); if (b) b.onclick = function () { git(adim + 1); }; }

    /* 1. soru + giriş paraphrase */
    function soru() {
      var giris = v.model[0].map(function (c) { return c.c; }).join(' ');
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">sınav kâğıdı</span><p class="it1-soru">You should spend about 20 minutes on this task.</p><p class="it1-soru"><b>' + esc(v.soru) + '</b></p><p class="it1-soru">Write at least 150 words.</p></div>' +
        '<div class="kagit it1-k"><span class="etiket">giriş: soruyu kopyalama, yeniden yaz</span><p class="it1-para">' + farkVurgu(v.soru.split('. ')[0], giris) + '</p><p class="it1-ip">Sarı kelimeler sorudan farklı. Fiili (shows → illustrates/compares), yapıyı ve ifadeleri değiştir; sayıları ve tarihleri koru. Sorudan üç kelimelik öbek kopyalamak sayılmaz.</p></div>' + ileri('Ana özellikleri bul');
      ileriBag();
    }
    /* 2. ana özellikler */
    function ozellik() {
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">ilk 2 dakika: neye bakacaksın?</span><p class="it1-ip">Her şeyi yazmazsın. En büyük, en küçük, en çok değişen, ters yöne giden ve sıralamayı değiştiren noktaları seç. Karta dokun, grafikte görün.</p>' +
        '<div class="it1-oz">' + v.ozellikler.map(function (o, i) { return '<button class="it1-ozk" data-oz="' + i + '" style="--i:' + i + '"><i>' + (i + 1) + '</i>' + esc(o.tr) + '</button>'; }).join('') + '</div></div>' + ileri('Overview\'u seç');
      IE.els('[data-oz]', panel).forEach(function (b) {
        var f = function () { IE.els('[data-oz]', panel).forEach(function (x) { x.classList.toggle('on', x === b); }); gr.vurgula(v.ozellikler[+b.getAttribute('data-oz')].v); };
        b.onmouseenter = f; b.onfocus = f; b.onclick = f;
      });
      ileriBag();
    }
    /* 3. overview seçimi */
    function overview() {
      var sec = v.overview.map(function (x, i) { return [x, i]; }), tohum = r.id.length;
      sec.sort(function (a, b) { return ((a[1] * 7 + tohum) % 5) - ((b[1] * 7 + tohum) % 5); });
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">overview: puanın kalbi</span><p class="it1-ip">Overview\'u olmayan bir Task 1, görevi karşılama ölçütünde genelde 5\'in üstüne çıkamaz. Ayrıntı yok, sayı yok: yalnız büyük resim. Hangisi doğru overview?</p>' +
        '<div class="it1-ov">' + sec.map(function (x) { return '<button class="it1-ovs" data-ov="' + x[1] + '"><span>' + esc(x[0].m) + '</span><em hidden>' + esc(x[0].neden) + '</em></button>'; }).join('') + '</div></div>' + ileri('Model cevabı izle');
      IE.els('[data-ov]', panel).forEach(function (b) {
        b.onclick = function () {
          var x = v.overview[+b.getAttribute('data-ov')]; b.classList.add(x.dogru ? 'dogru' : 'yanlis'); b.querySelector('em').hidden = false;
          if (x.dogru) { IE.els('[data-ov]', panel).forEach(function (y) { y.disabled = true; }); if (A.sevin) A.sevin(); ilerleYaz(r.id, { overview: true }); } else if (A.uz) A.uz();
        };
      });
      ileriBag();
    }
    /* 4. model cevap: cümle cümle */
    function model() {
      var tum = []; v.model.forEach(function (p, pi) { p.forEach(function (c) { tum.push({ c: c.c, v: c.v, p: pi }); }); });
      var kelime = IE.kelimeSay(tum.map(function (x) { return x.c; }).join(' '));
      panel.innerHTML = '<div class="kagit it1-k it1-model"><header><span class="etiket">model cevap · ' + kelime + ' kelime</span><div class="dugmeler"><button class="btn" data-oyna>▶ Cümle cümle kur</button>' + (A.sesVar ? '<button class="btn" data-sesli>🔊 Sesli</button>' : '') + '</div></header>' +
        v.model.map(function (p, pi) { return '<div class="it1-mp" data-mp="' + pi + '"><small>' + PAR_AD[pi] + '</small><p>' + p.map(function (c) { var k = tum.findIndex(function (t) { return t.c === c.c; }); return '<span class="it1-c" data-c="' + k + '">' + esc(c.c) + '</span>'; }).join(' ') + '</p></div>'; }).join('') +
        '<p class="it1-ip">Bir cümleye dokun: grafikte hangi parçayı anlattığını görürsün. Model özgün bir örnektir; sınavda ezber cümle değil, kalıp kullan.</p></div>' + ileri('Dil kutusuna geç');
      var cs = IE.els('.it1-c', panel);
      function odak(k) { cs.forEach(function (x, i) { x.classList.toggle('on', i === k); }); gr.vurgula(tum[k] && tum[k].v); }
      cs.forEach(function (x, k) { x.onclick = function () { odak(k); }; x.onmouseenter = function () { if (!panel.classList.contains('oynuyor')) odak(k); }; });
      var zaman = null;
      IE.el('[data-oyna]', panel).onclick = function () {
        clearTimeout(zaman); sesDur(); panel.classList.add('oynuyor'); cs.forEach(function (x) { x.classList.add('gizli'); x.classList.remove('on'); });
        var k = 0; (function sonraki() {
          if (!panel.isConnected) return;
          if (k >= cs.length) { panel.classList.remove('oynuyor'); gr.temizle(); return; }
          cs[k].classList.remove('gizli'); cs[k].classList.add('yaz'); odak(k); k++;
          zaman = setTimeout(sonraki, IE.sakin() ? 300 : Math.max(1500, tum[k - 1].c.length * 24));
        })();
      };
      var sb = IE.el('[data-sesli]', panel);
      if (sb) sb.onclick = function () {
        clearTimeout(zaman); var k = 0; panel.classList.add('oynuyor');
        (function oku() { if (!panel.isConnected || k >= cs.length) { panel.classList.remove('oynuyor'); return; } odak(k); ses = A.ses(tum[k].c, .95, function () { k++; oku(); }); })();
      };
    }
    /* 5. dil kutusu */
    function dil() {
      var tum = v.model.map(function (p) { return p.map(function (c) { return c.c; }).join(' '); }).join('\n');
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">bu grafiğin dili</span><p class="it1-ip">Bir kalıba dokun: model cevapta nerede kullanıldığını görürsün. Kendi yazında en az üçünü kullan.</p><div class="it1-dil">' +
        v.dil.map(function (d, i) { return '<button data-dil="' + i + '" style="--i:' + i + '">' + esc(d) + '</button>'; }).join('') + '</div><blockquote class="it1-ornek" data-ornek>…</blockquote></div>' + ileri('Kendin yaz');
      IE.els('[data-dil]', panel).forEach(function (b) {
        b.onclick = function () {
          IE.els('[data-dil]', panel).forEach(function (x) { x.classList.toggle('on', x === b); });
          var parca = v.dil[+b.getAttribute('data-dil')].split(/\s*[\/(]\s*/)[0].replace(/…/g, '').trim().split(' ').slice(0, 3).join(' ').toLowerCase();
          var cumle = tum.replace(/([.!?])\s+/g, '$1\n').split('\n').filter(function (c) { return c.toLowerCase().indexOf(parca) >= 0; })[0];
          IE.el('[data-ornek]', panel).innerHTML = cumle ? esc(cumle).replace(new RegExp('(' + parca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'), '<mark>$1</mark>') : 'Bu kalıbı kendi cümlende dene.';
        };
      });
      ileriBag();
    }
    /* 6. kendin yaz */
    function yaz() {
      var ilr2 = ilerle(r.id), metin = ilr2.yazi || '';
      panel.innerHTML = '<div class="kagit it1-k it1-yaz"><header><span class="etiket">sıra sende · 20 dk</span><span class="it1-saat mono" data-ys>20:00</span><button class="btn" data-ys-bas>Süreyi başlat</button></header>' +
        '<textarea data-yt rows="14" spellcheck="false" placeholder="The ' + esc(TUR_AD[v.tur].toLowerCase()) + ' illustrates …">' + esc(metin) + '</textarea>' +
        '<div class="it1-say"><div class="it1-sb"><i data-sb></i><span class="it1-150"></span></div><b data-sk>0</b><span>/ 150 kelime</span></div>' +
        '<ul class="it1-kontrol" data-kl></ul>' +
        '<div class="dugmeler"><button class="btn ana" data-teslim>Kontrol et ve kaydet</button><button class="btn" data-model-ac>Modelle yan yana</button></div>' +
        '<div data-sonuc></div></div>' +
        (sonraki ? '<div class="it1-ileri"><a class="btn" href="#task1/' + sonraki.id + '">Sonraki grafik: ' + esc(sonraki.baslik.split('·').pop().trim()) + ' →</a></div>' : '<div class="it1-ileri"><a class="btn" href="#task1">Galeriye dön</a></div>');
      var ta = IE.el('[data-yt]', panel), kl = IE.el('[data-kl]', panel);
      function denet() {
        var t = ta.value, k = IE.kelimeSay(t), d = denetle(t, v);
        IE.el('[data-sk]', panel).textContent = k; IE.el('[data-sb]', panel).style.setProperty('--v', Math.min(1, k / 200).toFixed(3)); IE.el('.it1-say', panel).classList.toggle('tamam', k >= 150);
        kl.innerHTML = d.map(function (x) { return '<li class="' + (x.ok ? 'ok' : 'yok') + '"><i aria-hidden="true">' + (x.ok ? '✓' : '·') + '</i>' + esc(x.ad) + (x.ok || !x.ip ? '' : '<small>' + esc(x.ip) + '</small>') + '</li>'; }).join('');
        ilerleYaz(r.id, { yazi: t });
        return { k: k, d: d };
      }
      ta.oninput = denet; denet();
      IE.el('[data-ys-bas]', panel).onclick = function (e) {
        var b = e.currentTarget, bit = Date.now() + 20 * 60e3; b.disabled = true; clearInterval(yazSaat);
        yazSaat = setInterval(function () { var kal = (bit - Date.now()) / 1000, el = IE.el('[data-ys]', panel); if (!el) { clearInterval(yazSaat); return; } el.textContent = IE.sure(kal); el.classList.toggle('az', kal < 180); if (kal <= 0) { clearInterval(yazSaat); IE.soyle('20 dakika doldu. Sınavda şimdi Task 2\'ye geçerdin.', 5000); } }, 1000);
        ta.focus();
      };
      IE.el('[data-model-ac]', panel).onclick = function () { panel.classList.toggle('yanyana'); var m = IE.el('.it1-yy', panel); if (m) { m.remove(); return; } var d = D.createElement('div'); d.className = 'it1-yy kagit'; d.innerHTML = '<span class="etiket">model</span>' + v.model.map(function (p) { return '<p>' + esc(p.map(function (c) { return c.c; }).join(' ')) + '</p>'; }).join(''); IE.el('.it1-yaz', panel).appendChild(d); };
      IE.el('[data-teslim]', panel).onclick = async function (e) {
        var b = e.currentTarget, o = denet(), son = IE.el('[data-sonuc]', panel), tamam = o.d.filter(function (x) { return x.ok; }).length;
        if (o.k < 40) { IE.soyle('Önce biraz daha yaz; overview ve en az iki ayrıntı paragrafı.', 3500); return; }
        b.disabled = true; b.textContent = 'okunuyor…';
        var yz = A.yz ? await A.yz('kompozisyon', { gorev: v.soru, tur: 'task1', sev: 'C1', metin: ta.value.slice(0, 4000) }, 22000) : null;
        var bnd = yz && yz.band ? ['tr', 'cc', 'lr', 'gra'].map(function (k) { var x = +yz.band[k]; return x >= 1 && x <= 9 ? Math.round(x * 2) / 2 : null; }) : null;
        ilerleYaz(r.id, { bitti: Date.now(), kelime: o.k, kontrol: tamam + '/' + o.d.length, band: bnd && bnd.every(function (x) { return x != null; }) ? bnd : null });
        son.innerHTML = '<div class="it1-sonuc"><b>' + tamam + '/' + o.d.length + '</b> yapı ölçütü tuttu · ' + o.k + ' kelime' +
          (bnd && bnd.every(function (x) { return x != null; }) ? '<div class="it1-band">' + ['Görevi karşılama', 'Tutarlılık', 'Kelime', 'Dil bilgisi'].map(function (a, i) { return '<span style="--v:' + (bnd[i] / 9).toFixed(3) + '"><small>' + a + '</small><i></i><b>' + bnd[i].toFixed(1) + '</b></span>'; }).join('') + '</div>' + (yz.yorum_tr ? '<p>' + esc(yz.yorum_tr) + '</p>' : '') + '<small>Yapay zekâ tahmini; resmî IELTS puanı değildir.</small>'
            : '<p class="it1-ip">Yapay zekâ değerlendirmesi şu an kapalı; yukarıdaki yapı ölçütleri yerel denetim. Modelle yan yana koyup karşılaştır.</p>') + '</div>';
        b.disabled = false; b.textContent = 'Yeniden kontrol et';
        if (tamam >= o.d.length - 1 && A.sevin) A.sevin();
        if (A.bitir) A.bitir('ielts', 'task1-' + r.id);
      };
    }
    git(adim);
  }

  /* giriş paraphrase: sorudaki kelimelerden farklı olanları vurgula */
  function farkVurgu(soru, giris) {
    var s = {}; soru.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).forEach(function (w) { if (w) s[w] = 1; });
    return giris.split(/(\s+)/).map(function (w) { var k = w.toLowerCase().replace(/[^a-z0-9]/g, ''); return !k || s[k] || k.length < 3 ? esc(w) : '<mark>' + esc(w) + '</mark>'; }).join('');
  }

  /* yazı denetimi (saf, yerel): kesin değil, yapı ipuçları */
  var OVERVIEW = /\b(overall|in general|generally speaking|in summary|to summarise|to summarize|it is clear that|it is evident that|as is (clear|evident))\b/i;
  var GORUS = /\b(i think|i believe|in my opinion|i feel|in my view|personally|i would say)\b/i;
  function uclu(t) { var k = String(t).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean), o = []; for (var i = 0; i + 2 < k.length; i++) o.push(k[i] + ' ' + k[i + 1] + ' ' + k[i + 2]); return o; }
  function kopya(soru, t) { var a = {}, b = uclu(t.split(/\n/)[0] || t); uclu(soru).forEach(function (x) { a[x] = 1; }); if (!b.length) return 0; return b.filter(function (x) { return a[x]; }).length / b.length; }
  function denetle(t, v) {
    var k = IE.kelimeSay(t), par = String(t).split(/\n\s*\n|\n/).filter(function (x) { return x.trim(); }).length, sayiGerek = v.tur !== 'surec' && v.tur !== 'harita';
    var gecmis = v.tur === 'harita' ? /\b(has|have) been\b/i.test(t) : v.tur === 'surec' ? /\b(is|are) \w+ed\b/i.test(t) : true;
    return [
      { ad: 'En az 150 kelime', ok: k >= 150, ip: 'Eksik kelime görevi karşılama puanını düşürür.' },
      { ad: 'Overview var', ok: OVERVIEW.test(t), ip: '"Overall, …" ile başlayan bir genel bakış cümlesi ekle.' },
      { ad: 'Giriş sorudan kopya değil', ok: k < 8 ? false : kopya(v.soru, t) < .35, ip: 'İlk cümleni kendi kelimelerinle yeniden yaz.' },
      { ad: sayiGerek ? 'Sayılarla destek' : 'Aşama/öğe adları kullanıldı', ok: sayiGerek ? (String(t).match(/\d/g) || []).length >= 4 : /\b(first|then|next|finally|north|south|east|west|centre|center)\b/i.test(t), ip: sayiGerek ? 'Ayrıntı paragraflarında grafikten değerler ver.' : 'Sıralama ya da yön sözcükleri ekle.' },
      { ad: 'Kişisel görüş yok', ok: k > 0 && !GORUS.test(t), ip: 'Task 1 raporudur: "I think" gibi görüş ifadelerini çıkar.' },
      { ad: 'En az 3 paragraf', ok: par >= 3, ip: 'Giriş + overview, ayrıntı 1, ayrıntı 2: paragraflara böl.' },
      { ad: v.tur === 'harita' ? 'Present perfect edilgen (has been …)' : v.tur === 'surec' ? 'Edilgen çatı (is/are …ed)' : 'Karşılaştırma sözcükleri', ok: v.tur === 'harita' || v.tur === 'surec' ? gecmis : /\b(whereas|while|compared with|in contrast|by contrast|than|however)\b/i.test(t), ip: v.tur === 'harita' ? 'Değişimi "has been built/replaced" ile anlat.' : v.tur === 'surec' ? 'Süreçte "is collected, are sorted" gibi edilgen kullan.' : 'whereas, compared with, in contrast gibi bağlaçlarla karşılaştır.' }
    ];
  }

  IE.task1 = { denetle: denetle, kopya: kopya, farkVurgu: farkVurgu, OVERVIEW: OVERVIEW, GORUS: GORUS };
})();
