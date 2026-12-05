/* ==========================================================================
   ACADEX FARMAKOPE · oyun masası (labs/farmakope/fk-oyun.js)
   Kök avcısı (INN kökleri, 60 sn), aralıklı tekrar kartları (Leitner 5 kutu),
   vaka masası, etkileşim dedektifi, sınav modu (otomatik üretilen 20 soru).
   Soru üreticileri saftır (rastgele sayı üreteci verilebilir) ve testlerde kullanılır.
   ========================================================================== */
(function (root, factory) {
  var O = factory();
  if (typeof module === 'object' && module.exports) module.exports = O;
  if (root) root.FKOYUN = O;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kisa = function (t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  var sec = function (a, r) { return a[Math.floor((r || Math.random)() * a.length)]; };
  var karistir = function (a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((r || Math.random)() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  /* doğru + çeldiriciler → { sec:[4], dogru:index } */
  var paket = function (dogru, celdirici, r) {
    var c = []; celdirici.forEach(function (x) { if (x && x !== dogru && c.indexOf(x) < 0) c.push(x); });
    var s = karistir([dogru].concat(karistir(c, r).slice(0, 3)), r);
    return { sec: s, dogru: s.indexOf(dogru) };
  };
  var kokluler = null;
  var kokListe = function (V) { if (kokluler) return kokluler; kokluler = []; V.ILAC.forEach(function (d) { var k = V.kokBul(d.ad); if (k) kokluler.push([d, k]); }); return kokluler; };

  var U = {
    kok: function (V, r) {
      var p = sec(kokListe(V), r), d = p[0], k = p[1];
      var q = paket(k[1], V.KOK.map(function (x) { return x[1]; }), r);
      q.tur = 'kok'; q.ilac = [d.id]; q.baslik = 'Kök avcısı';
      q.soru = 'Adın içindeki kök ne anlatıyor?'; q.buyuk = d.ad; q.kok = k[0];
      q.aciklama = '“' + k[0] + '” kökü: ' + k[1] + '. Örnekler: ' + k[2].join(', ') + '.';
      return q;
    },
    sinif: function (V, r) {
      var d = sec(V.ILAC, r), s = V.sinifBul(d.sinif);
      var ayni = V.SINIF.filter(function (x) { return x.sis === s.sis && x.id !== s.id; }).map(function (x) { return x.ad; });
      var q = paket(s.ad, ayni.length >= 3 ? ayni : ayni.concat(V.SINIF.map(function (x) { return x.ad; })), r);
      q.tur = 'sinif'; q.ilac = [d.id]; q.baslik = 'Hangi rafta?'; q.soru = 'Bu ilaç hangi sınıfa girer?'; q.buyuk = d.ad;
      q.aciklama = d.ad + ': ' + s.ad + '. ' + kisa(s.mek, 180);
      return q;
    },
    hedef: function (V, r) {
      var d = sec(V.ILAC, r), s = V.sinifBul(d.sinif);
      var q = paket(s.hedef, V.SINIF.filter(function (x) { return x.hedef !== s.hedef; }).map(function (x) { return x.hedef; }), r);
      q.tur = 'hedef'; q.ilac = [d.id]; q.baslik = 'Mekanizma'; q.soru = 'Bu ilacın etki ettiği hedef hangisi?'; q.buyuk = d.ad;
      q.aciklama = d.ad + ' → ' + s.hedef + ': ' + s.sonuc + '.';
      return q;
    },
    yan: function (V, r) {
      var d = sec(V.ILAC.filter(function (x) { return x.yan; }), r), s = V.sinifBul(d.sinif);
      var diger = V.ILAC.filter(function (x) { var t = V.sinifBul(x.sinif); return t.sis === s.sis && x.sinif !== d.sinif; }).map(function (x) { return x.ad; });
      if (diger.length < 3) diger = diger.concat(V.ILAC.map(function (x) { return x.ad; }));
      var q = paket(d.ad, diger, r);
      q.tur = 'yan'; q.ilac = [d.id]; q.baslik = 'Yan etki profili'; q.soru = 'Şu yan etkiler hangi ilaca ait olabilir? “' + kisa(d.yan, 150) + '”';
      q.aciklama = d.ad + ' (' + s.ad + '). ' + (d.ipucu || '');
      return q;
    },
    etk: function (V, r) {
      var e = sec(V.ETK.filter(function (x) { return x.siddet >= 2; }), r), ad = function (id) { var d = V.ilacBul(id); return d ? d.ad : id; };
      var var_ = function (a, b) { return V.ETK.some(function (x) { return (x.a === a && x.b === b) || (x.a === b && x.b === a); }); };
      /* çeldiriciler yalnızca etkileşim yükü düşük ilaçlardan: listede geçmeyen, dar terapötik aralıklı ya da güçlü CYP etkili sınıflardan olmayan */
      var RISK = /^(vka|doak|heparin|antiplatelet|trombolitik|antiaritmik|glikozit|duygudurum|makrolid|antifungal|antitb|antiviral|immunsupresan|antiepileptik|opioid|bzd|ssri|snri|tca|antidep_diger|antipsikotik|kinolon|insulin|su|nsaid|k_tutucu|acei|arb|arni|loop|tiyazid|alkilleyici|antimetabolit|tki|antidot|elektrolit|statin|ccb_nondhp|folat_ab|ab_diger|parkinson|triptan|oksuruk|antiemetik|lipid_diger|ksantin|tiroid|kortiko|hormonal_onk|seks_hormon)$/;
      var etkte = {}; V.ETK.forEach(function (x) { etkte[x.a] = etkte[x.b] = 1; });
      var GUV = V.ILAC.filter(function (x) { return !etkte[x.id] && !RISK.test(x.sinif) && V.sinifBul(x.sinif).sis !== 'acil'; });
      var sad = function (d) { return d.ad.replace(/\s*\(.*?\)/g, ''); };
      ad = function (id) { var d = V.ilacBul(id); return d ? sad(d) : id; };
      var dogru = ad(e.a) + ' + ' + ad(e.b), cel = [], g = 0;
      while (cel.length < 3 && g++ < 200) { var a = sec(GUV, r), b = sec(GUV, r); if (a.id !== b.id && !var_(a.id, b.id) && V.sinifBul(a.sinif).sis !== V.sinifBul(b.sinif).sis) cel.push(sad(a) + ' + ' + sad(b)); }
      var q = paket(dogru, cel, r);
      q.tur = 'etk'; q.ilac = [e.a, e.b]; q.baslik = 'Etkileşim dedektifi'; q.soru = 'Bu reçete ikililerinden hangisi klinik olarak önemli bir etkileşim taşır?';
      q.aciklama = dogru + ': ' + e.mek + ' Sonuç: ' + e.sonuc + ' Ne yapılır: ' + e.ne; q.siddet = e.siddet;
      return q;
    },
    vaka: function (V, r, v) {
      v = v || sec(V.VAKA, r);
      var q = paket(v.sec[v.dogru], v.sec, r);
      q.tur = 'vaka'; q.ilac = v.ilac; q.baslik = v.baslik; q.oyku = v.oyku; q.soru = v.soru; q.aciklama = v.aciklama; q.vaka = v.id;
      return q;
    }
  };
  var sinav = function (V, n, r) {
    var turler = ['sinif', 'hedef', 'yan', 'kok', 'etk', 'vaka', 'sinif', 'hedef'], L = [], g = {}, d = 0;
    while (L.length < (n || 20) && d++ < 400) { var q = U[turler[L.length % turler.length]](V, r), k = q.tur + q.ilac.join() + (q.vaka || ''); if (g[k]) continue; g[k] = 1; L.push(q); }
    return karistir(L, r);
  };

  /* ---------------- arayüz ---------------- */
  var soruHtml = function (q) {
    return (q.oyku ? '<p class="fk-soru" style="padding:10px 12px;border-radius:12px;background:var(--pa)">' + X(q.oyku) + '</p>' : '') +
      '<p class="fk-soru">' + X(q.soru) + (q.buyuk ? '<b class="buyuk">' + X(q.buyuk) + '</b>' : '') + '</p>' +
      '<div class="fk-sec">' + q.sec.map(function (s, i) { return '<button type="button" data-s="' + i + '">' + X(s) + '</button>'; }).join('') + '</div><div class="fk-geri" aria-live="polite"></div>';
  };
  /* bir soruyu kutuya koyar; yanıtta cb(dogruMu) */
  var sor = function (el, q, ctx, cb, sonraEtiket) {
    el.innerHTML = soruHtml(q);
    el.querySelector('.fk-sec').addEventListener('click', function f(e) {
      var b = e.target.closest('button[data-s]'); if (!b) return;
      var i = +b.getAttribute('data-s'), ok = i === q.dogru, B = el.querySelectorAll('.fk-sec button');
      [].forEach.call(B, function (x, j) { x.disabled = true; if (j === q.dogru) x.classList.add('ok'); });
      if (!ok) b.classList.add('no');
      var g = el.querySelector('.fk-geri'); g.className = 'fk-geri ' + (ok ? 'ok' : 'no');
      g.innerHTML = '<b>' + (ok ? 'Doğru! ' : 'Olmadı. ') + '</b>' + X(q.aciklama) + '<div class="fk-aks">' +
        (q.ilac || []).map(function (id) { var d = ctx.V.ilacBul(id); return d ? '<button type="button" class="fk-b" data-ilac="' + id + '">📖 ' + X(d.ad) + '</button>' : ''; }).join('') +
        (sonraEtiket ? '<button type="button" class="fk-b pri" data-sonra>' + X(sonraEtiket) + '</button>' : '') + '</div>';
      ctx.havan(ok ? 'mutlu' : 'uzgun');
      this.removeEventListener('click', f);
      cb(ok);
    });
  };

  var OYUN = {
    kok: function (el, ctx) {
      var sure = 60, puan = 0, kombo = 0, t = null, bitti = false, en = (ctx.oyun().kok || 0);
      var ciz = function () {
        el.innerHTML = '<div class="fk-kart"><h3>Kök avcısı</h3><p class="fk-soru">DSÖ, ilaçlara ortak kökler verir: <b>-olol</b> beta bloker, <b>-pril</b> ACE inhibitörü… 60 saniyede kaç kökü yakalarsın? Seri doğrular kombo yapar.</p><div class="fk-skor"><span>En iyi: ' + en + '</span></div><button type="button" class="fk-b pri" data-bas>Avı başlat</button></div>';
      };
      var tur = function () {
        var q = U.kok(ctx.V), kutu = el.querySelector('.kk');
        kutu.innerHTML = soruHtml(q);
        kutu.querySelector('.fk-sec').addEventListener('click', function (e) {
          var b = e.target.closest('button[data-s]'); if (!b || sure <= 0) return;
          var ok = +b.getAttribute('data-s') === q.dogru;
          if (ok) { kombo++; puan += 1 + Math.floor(kombo / 3); b.classList.add('ok'); ctx.havan('mutlu'); }
          else { kombo = 0; b.classList.add('no'); kutu.querySelectorAll('.fk-sec button')[q.dogru].classList.add('ok'); ctx.havan('uzgun'); }
          skor();
          setTimeout(function () { if (sure > 0 && !bitti) tur(); }, ok ? 350 : 1100);
        });
      };
      var skor = function () { var s = el.querySelector('.fk-skor'); if (s) s.innerHTML = '<span>⏱ ' + sure + ' sn</span><span>Puan: ' + puan + '</span>' + (kombo >= 3 ? '<span class="kombo">Kombo ×' + kombo + '</span>' : '') + '<span>En iyi: ' + en + '</span>'; var z = el.querySelector('.fk-zaman i'); if (z) z.style.width = (sure / 60 * 100) + '%'; };
      var bitir = function () {
        clearInterval(t); t = null;
        var rekor = puan > en; if (rekor) { en = puan; ctx.oyunYaz('kok', puan); }
        el.innerHTML = '<div class="fk-kart"><h3>Av bitti!</h3><p class="fk-soru"><b class="buyuk">' + puan + ' puan</b>' + (rekor ? 'Yeni rekor! Havan dibeği sevinçten tokmağını düşürdü.' : 'Rekorun ' + en + '. Bir tur daha?') + '</p><button type="button" class="fk-b pri" data-bas>Yeniden</button></div>';
        ctx.rozet();
      };
      el.onclick = function (e) {
        if (e.target.closest('[data-bas]')) {
          sure = 60; puan = 0; kombo = 0;
          el.innerHTML = '<div class="fk-kart"><div class="fk-zaman"><i style="width:100%"></i></div><div class="fk-skor"></div><div class="kk"></div></div>';
          skor(); tur(); clearInterval(t);
          t = setInterval(function () { sure--; skor(); if (sure <= 0) bitir(); }, 1000);
        }
      };
      ciz();
      return function () { bitti = true; clearInterval(t); el.onclick = null; };
    },

    kart: function (el, ctx) {
      var K = ctx.kartlar(), sira = [], cur = null;
      var vadeli = function () { var n = Date.now(); return Object.keys(K).filter(function (id) { return ctx.V.ilacBul(id) && K[id].v <= n; }); };
      var kutular = function () { var c = [0, 0, 0, 0, 0, 0]; Object.keys(K).forEach(function (id) { c[K[id].k || 1]++; }); var m = Math.max(1, Math.max.apply(null, c)); return '<div class="fk-kutular" aria-label="Leitner kutuları">' + [1, 2, 3, 4, 5].map(function (k) { return '<div title="' + ctx.V.LEITNER[k] + ' günde bir"><i style="height:' + Math.round(c[k] / m * 42) + 'px"></i><b>' + c[k] + '</b>K' + k + '</div>'; }).join('') + '</div>'; };
      var ciz = function () {
        sira = karistir(vadeli()); var top = Object.keys(K).length;
        if (!sira.length) {
          el.innerHTML = '<div class="fk-kart"><h3>Tekrar kartları</h3>' + kutular() + '<p class="fk-soru">' + (top ? 'Bugünlük tekrar bitti. Kartlar kutu atladıkça daha seyrek gelir: 1, 2, 4, 8, 16 gün. Yarın görüşürüz!' : 'Destende henüz kart yok. İlaç sayfasında “Karta ekle”ye bas ya da aşağıdan hızlı deste kur.') + '</p><div class="fk-aks"><button type="button" class="fk-b pri" data-ekle="ogren">Mühürlediklerimden ekle</button><button type="button" class="fk-b" data-ekle="rast">10 rastgele ilaç ekle</button></div></div>';
          return;
        }
        goster();
      };
      var goster = function () {
        cur = sira.shift(); var d = ctx.V.ilacBul(cur), s = ctx.V.sinifBul(d.sinif), k = ctx.V.kokBul(d.ad);
        el.innerHTML = '<div class="fk-kart"><h3>Tekrar kartları <small class="k">' + (sira.length + 1) + ' kart kaldı</small></h3>' + kutular() +
          '<div class="fk-fc"><div class="fk-fc-i"><div class="yz"><span class="k">' + X(ctx.V.sistemBul(s.sis).ad) + '</span><b class="ad">' + X(d.ad) + '</b><span class="hand" style="font-size:20px;color:var(--yes)">Sınıfı, mekanizması, bir yan etkisi?</span></div>' +
          '<div class="yz ar"><p><b>' + X(s.ad) + '</b>' + (k ? ' · kök <b>' + X(k[0]) + '</b>' : '') + '</p><p>' + X(kisa(s.mek, 220)) + '</p><p><b>Kullanım:</b> ' + X(kisa(d.kul, 160)) + '</p><p><b>Yan etki:</b> ' + X(kisa(d.yan, 140)) + '</p>' + (d.ipucu ? '<p class="hand" style="font-size:19px;color:var(--yes)">' + X(d.ipucu) + '</p>' : '') + '</div></div></div>' +
          '<div class="fk-aks"><button type="button" class="fk-b pri" data-cevir>Kartı çevir</button></div></div>';
      };
      el.onclick = function (e) {
        var t = e.target;
        if (t.closest('[data-ekle]')) { var L = t.closest('[data-ekle]').getAttribute('data-ekle') === 'ogren' ? ctx.ogrenilen() : karistir(ctx.V.ILAC).slice(0, 10).map(function (d) { return d.id; }); if (!L.length) { ctx.havan('uzgun', 'Önce bir ilacı mühürle, sonra kartını ekleriz.'); return; } L.forEach(function (id) { if (!K[id]) K[id] = { k: 1, v: Date.now() }; }); ctx.kartYaz(K); ciz(); return; }
        if (t.closest('[data-cevir]')) { el.querySelector('.fk-fc').classList.add('cev'); t.closest('.fk-aks').innerHTML = '<button type="button" class="fk-b" data-c="0">✗ Bilemedim</button><button type="button" class="fk-b ok" data-c="1">✓ Bildim</button>'; return; }
        var c = t.closest('[data-c]');
        if (c) { var ok = c.getAttribute('data-c') === '1', n = ctx.V.tekrarSonraki(K[cur].k, ok); K[cur] = { k: n.kutu, v: n.vade }; ctx.kartYaz(K); ctx.havan(ok ? 'mutlu' : 'uzgun'); ctx.rozet(); if (sira.length) goster(); else ciz(); }
      };
      ciz();
      return function () { el.onclick = null; };
    },

    vaka: function (el, ctx) {
      var liste = function () {
        var cozulen = ctx.vakalar();
        el.innerHTML = '<div class="fk-kart"><h3>Vaka masası</h3><p class="fk-soru">Bir hasta seç, öyküyü oku, doğru ilacı ya da kararı bul. Çözdüğün her vaka MedLab XP getirir.</p><div class="fk-ilist">' +
          ctx.V.VAKA.map(function (v) { var s = ctx.V.sistemBul(v.sis); return '<button type="button" class="fk-i' + (cozulen[v.id] ? ' og' : '') + '" data-v="' + v.id + '" style="--bc:' + (s ? s.renk : '#555') + '"><i>' + (cozulen[v.id] ? '✓' : '?') + '</i><span>' + X(v.baslik) + '<small>' + X(s ? s.ad : '') + '</small></span></button>'; }).join('') + '</div></div>';
      };
      el.onclick = function (e) {
        var b = e.target.closest('[data-v]');
        if (b) { var v = ctx.V.VAKA.filter(function (x) { return x.id === b.getAttribute('data-v'); })[0], q = U.vaka(ctx.V, null, v); el.innerHTML = '<div class="fk-kart"><h3>' + X(v.baslik) + '</h3><div class="kk"></div></div>'; sor(el.querySelector('.kk'), q, ctx, function (ok) { if (ok) { ctx.vakaYaz(v.id); ctx.rozet(); } }, 'Vaka listesine dön'); return; }
        if (e.target.closest('[data-sonra]')) liste();
      };
      liste();
      return function () { el.onclick = null; };
    },

    etk: function (el, ctx) {
      var n = 0, d = 0, TUR = 8;
      var yeni = function () {
        if (n >= TUR) { el.innerHTML = '<div class="fk-kart"><h3>Dosya kapandı</h3><p class="fk-soru"><b class="buyuk">' + d + ' / ' + TUR + '</b>' + (d >= 6 ? 'Keskin bir dedektifsin: eczacı çağırmadan yakaladın.' : 'Etkileşimler çoğu zaman aynı ipuçlarından doğar: CYP enzimleri, potasyum, QT, serotonin, böbrek.') + '</p><button type="button" class="fk-b pri" data-yeni>Yeni dosya</button></div>'; return; }
        var q = U.etk(ctx.V);
        el.innerHTML = '<div class="fk-kart"><h3>Etkileşim dedektifi <small class="k">dosya ' + (n + 1) + '/' + TUR + '</small></h3><div class="kk"></div></div>';
        sor(el.querySelector('.kk'), q, ctx, function (ok) { n++; if (ok) { d++; ctx.oyunYaz('etk', (ctx.oyun().etk || 0) + 1, true); ctx.rozet(); } }, n + 1 >= TUR ? 'Sonucu gör' : 'Sonraki dosya');
      };
      el.onclick = function (e) { if (e.target.closest('[data-sonra]')) yeni(); else if (e.target.closest('[data-yeni]')) { n = 0; d = 0; yeni(); } };
      yeni();
      return function () { el.onclick = null; };
    },

    sinav: function (el, ctx) {
      var L = [], i = 0, d = 0, yanlis = [];
      var giris = function () { el.innerHTML = '<div class="fk-kart"><h3>Sınav modu</h3><p class="fk-soru">20 soru: sınıf, hedef, yan etki, kök, etkileşim ve vaka karışık. Her seferinde yeni sorular üretilir. %80 ve üstü “Sınav ustası” rozetini getirir.</p><div class="fk-skor"><span>En iyi: %' + (ctx.oyun().sinav || 0) + '</span></div><button type="button" class="fk-b pri" data-bas>Sınava başla</button></div>'; };
      var soru = function () {
        if (i >= L.length) {
          var y = Math.round(d / L.length * 100); if (y > (ctx.oyun().sinav || 0)) ctx.oyunYaz('sinav', y);
          el.innerHTML = '<div class="fk-kart"><h3>Sınav bitti</h3><p class="fk-soru"><b class="buyuk">%' + y + '</b>' + d + ' doğru, ' + (L.length - d) + ' yanlış.</p>' +
            (yanlis.length ? '<p class="k">Tekrar okunacak sayfalar</p><div class="fk-aks">' + yanlis.map(function (id) { var x = ctx.V.ilacBul(id); return x ? '<button type="button" class="fk-b" data-ilac="' + id + '">📖 ' + X(x.ad) + '</button>' : ''; }).join('') + '</div>' : '') +
            '<div class="fk-aks"><button type="button" class="fk-b pri" data-bas>Yeni sınav</button>' + (yanlis.length ? '<button type="button" class="fk-b" data-kartla>Yanlışları karta ekle</button>' : '') + '</div></div>';
          ctx.rozet(); return;
        }
        var q = L[i];
        el.innerHTML = '<div class="fk-kart"><div class="fk-zaman"><i style="width:' + (i / L.length * 100) + '%"></i></div><h3>' + X(q.baslik) + ' <small class="k">soru ' + (i + 1) + '/' + L.length + '</small></h3><div class="kk"></div></div>';
        sor(el.querySelector('.kk'), q, ctx, function (ok) { if (ok) d++; else q.ilac.forEach(function (id) { if (yanlis.indexOf(id) < 0) yanlis.push(id); }); i++; }, i + 1 >= L.length ? 'Sonuç' : 'Sonraki soru');
      };
      el.onclick = function (e) {
        if (e.target.closest('[data-bas]')) { L = sinav(ctx.V, 20); i = 0; d = 0; yanlis = []; soru(); }
        else if (e.target.closest('[data-sonra]')) soru();
        else if (e.target.closest('[data-kartla]')) { var K = ctx.kartlar(); yanlis.forEach(function (id) { if (ctx.V.ilacBul(id)) K[id] = { k: 1, v: Date.now() }; }); ctx.kartYaz(K); e.target.closest('[data-kartla]').outerHTML = '<span class="k">Kartlar eklendi ✓</span>'; }
      };
      giris();
      return function () { el.onclick = null; };
    }
  };

  var LISTE = [
    { id: 'kart', ad: 'Tekrar kartları', d: 'Leitner kutuları: bildiğin kart seyrekleşir, bilemediğin yarın yine gelir.', ik: '<rect x="8" y="12" width="30" height="22" rx="4" fill="#E2C27A" stroke="#5A2A17" stroke-width="2"/><rect x="12" y="8" width="30" height="22" rx="4" fill="#FFFDF7" stroke="#5A2A17" stroke-width="2"/><path d="M18 19h18M18 24h12" stroke="#8E2A1E" stroke-width="2"/>' },
    { id: 'kok', ad: 'Kök avcısı', d: '-olol, -pril, -sartan… 60 saniyede INN köklerini yakala, kombo yap.', ik: '<circle cx="22" cy="22" r="14" fill="none" stroke="#5A2A17" stroke-width="3"/><path d="M32 32l10 10" stroke="#5A2A17" stroke-width="4" stroke-linecap="round"/><text x="22" y="27" text-anchor="middle" font-size="13" font-weight="700" fill="#8E2A1E">-ol</text>' },
    { id: 'vaka', ad: 'Vaka masası', d: 'Hasta öyküsünü oku, doğru ilacı ya da antidotu seç.', ik: '<rect x="10" y="6" width="28" height="36" rx="3" fill="#FFFDF7" stroke="#5A2A17" stroke-width="2"/><path d="M24 14v12M18 20h12" stroke="#C9483B" stroke-width="4"/><path d="M16 32h16M16 37h10" stroke="#7A6A55" stroke-width="2"/>' },
    { id: 'etk', ad: 'Etkileşim dedektifi', d: 'Reçetedeki tehlikeli ikiliyi bul: CYP, potasyum, QT, serotonin.', ik: '<circle cx="17" cy="24" r="10" fill="#8E2A1E"/><circle cx="31" cy="24" r="10" fill="#2F5D50" opacity=".85"/><text x="24" y="28" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">!</text>' },
    { id: 'sinav', ad: 'Sınav modu', d: '20 soruluk karışık deneme; yanlışların doğrudan tekrar kartına.', ik: '<rect x="9" y="6" width="30" height="36" rx="3" fill="#FFFDF7" stroke="#5A2A17" stroke-width="2"/><path d="M14 16l3 3 6-6M14 28l3 3 6-6" stroke="#2E8E5B" stroke-width="2.5" fill="none"/><path d="M27 17h8M27 29h8" stroke="#7A6A55" stroke-width="2"/>' }
  ];


  /* ---------------- rozetler (saf hesap) ---------------- */
  var ROZET = [
    { id: 'ilk', ad: 'İlk reçete', d: 'İlk ilacını mühürle', r: '#B8893A' },
    { id: 'cirak', ad: 'Çırak', d: '10 ilaç mühürle', r: '#7A3B20' },
    { id: 'kalfa', ad: 'Kalfa', d: '50 ilaç mühürle', r: '#2F5D50' },
    { id: 'usta', ad: 'Usta eczacı', d: '150 ilaç mühürle', r: '#5A4FCF' },
    { id: 'cordus', ad: 'Cordus\'un mirası', d: 'Kitabın bütün sayfalarını doldur', r: '#8E2A1E' },
    { id: 'cekmece', ad: 'Çekmece ustası', d: 'Bir sistemin bütün ilaçlarını mühürle', r: '#C9483B' },
    { id: 'kok', ad: 'Kök avcısı', d: 'Kök avında 20 puan', r: '#D9822B' },
    { id: 'dedektif', ad: 'Dedektif', d: '10 etkileşimi yakala', r: '#46506A' },
    { id: 'klinisyen', ad: 'Klinisyen', d: '10 vaka çöz', r: '#2E8E5B' },
    { id: 'sinav', ad: 'Sınav ustası', d: 'Sınav modunda %80 ve üstü', r: '#2F6BFF' },
    { id: 'hafiza', ad: 'Hafıza sarayı', d: '10 kartı 5. kutuya taşı', r: '#7A4FA8' },
    { id: 'sadik', ad: 'Sadık okur', d: 'Günün ilacını 7 farklı gün aç', r: '#B9821F' }
  ];
  var say = function (o) { return o ? (Array.isArray(o) ? o.length : Object.keys(o).length) : 0; };
  var rozetHesap = function (V, st) {
    var og = st.ogren || [], oy = st.oyun || {}, K = st.kart || {}, R = [];
    var n = og.length;
    if (n >= 1) R.push('ilk'); if (n >= 10) R.push('cirak'); if (n >= 50) R.push('kalfa'); if (n >= 150) R.push('usta');
    if (n >= V.ILAC.length && V.ILAC.every(function (d) { return og.indexOf(d.id) >= 0; })) R.push('cordus');
    if (V.SISTEM.some(function (s) { var L = V.sistemIlac(s.id); return L.length && L.every(function (d) { return og.indexOf(d.id) >= 0; }); })) R.push('cekmece');
    if ((oy.kok || 0) >= 20) R.push('kok');
    if ((oy.etk || 0) >= 10) R.push('dedektif');
    if (say(st.vaka) >= 10) R.push('klinisyen');
    if ((oy.sinav || 0) >= 80) R.push('sinav');
    if (Object.keys(K).filter(function (id) { return K[id].k >= 5; }).length >= 10) R.push('hafiza');
    if (say(st.gun) >= 7) R.push('sadik');
    return R;
  };

  return { ROZET: ROZET, rozetHesap: rozetHesap, U: U, sinav: sinav, karistir: karistir, paket: paket, OYUN: OYUN, LISTE: LISTE };
});
