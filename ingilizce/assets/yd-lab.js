/* ==========================================================================
   ACADINGO · YDS · soru tipi laboratuvarları (assets/yd-lab.js), 16.12.2026
   #lab              kitapçık sekmeleri: 10 tip, isabet halkası, çözülen/toplam
   #lab/<tip>        strateji kartı (adımlar kalemle işaretlenir, tuzaklar, sinyal sözcükler, süre)
   #lab/<tip>/<n>    pratik: seç → anında kontrol (yds_anahtar ilk kontrolde bir kez), açıklama,
                     önerilen süre halkası (yumuşak: süre dolunca yalnız renk değişir), eleme ✕
   İlerleme: s.lab['lab-<tip>'] = { cozum: { no: {s, ok, tip, sn} }, gecmis: [{t, d, n}] }
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;

  function halka(oran, renk, boy) {
    var r = 22, c = 2 * Math.PI * r, p = oran == null ? 0 : oran;
    return '<svg class="yl-halka" viewBox="0 0 56 56" width="' + (boy || 56) + '" height="' + (boy || 56) + '" aria-hidden="true"><circle cx="28" cy="28" r="' + r + '" class="z"/><circle cx="28" cy="28" r="' + r + '" class="d" style="stroke:' + renk + ';stroke-dasharray:' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '"/><text x="28" y="33" text-anchor="middle">' + (oran == null ? '·' : Math.round(oran * 100)) + '</text></svg>';
  }
  function labVeri(t) { return YD.bul('lab-' + t); }
  function kayit(st, t) { var id = 'lab-' + t; st.lab[id] = st.lab[id] || { cozum: {}, gecmis: [] }; st.lab[id].cozum = st.lab[id].cozum || {}; st.lab[id].gecmis = st.lab[id].gecmis || []; return st.lab[id]; }

  /* ---------- lobi ---------- */
  function lobi(kok) {
    var st = YD.durum(), is = YD.tipIsabet(st);
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">soru tipi laboratuvarları</span><h1 class="disp">On soru tipi, <span class="yd-alt">on ayrı tezgâh.</span></h1>' +
      '<p class="giris">YDS soruları her yıl aynı on kalıpta gelir. Her tezgâhta önce stratejiyi gör, sonra pratik yap: seçeneğin üstünü kalemle çizerek ele, işaretle, açıklamayı oku.</p></div></section>' +
      '<section class="wrap yl-raf">' + YD.SIRA.map(function (t, i) {
        var tip = YD.TIP[t], a = YD.tipAralik(t), l = labVeri(t), k = kayit(st, t), coz = Object.keys(k.cozum).length, top = l ? l.veri.sorular.length : 0;
        return '<a class="yl-kitap" href="#lab/' + t + '" style="--t:' + tip.renk + ';--i:' + i + '" data-gir="yukari">' +
          '<span class="yl-sirt mono">' + a[0] + '–' + a[1] + '</span>' +
          '<span class="yl-ik" aria-hidden="true">' + esc(tip.ikon) + '</span>' +
          '<b>' + esc(tip.ad) + '</b><small>' + esc(tip.soru) + '</small>' +
          '<span class="yl-alt">' + halka(is[t].oran, tip.renk, 46) + '<span>' + (top ? coz + '/' + top + ' çözüldü' : 'içerik yok') + '<br><em>' + YD.tipSay(t) + ' soru sınavda</em></span></span></a>';
      }).join('') + '</section>';
  }

  /* ---------- strateji ---------- */
  function strateji(kok, t) {
    var tip = YD.TIP[t], a = YD.tipAralik(t), l = labVeri(t), st = YD.durum(), k = kayit(st, t), coz = Object.keys(k.cozum).length, top = l ? l.veri.sorular.length : 0;
    var dogru = Object.keys(k.cozum).filter(function (n) { return k.cozum[n].ok; }).length;
    var ilk = 1; while (k.cozum[ilk] && ilk <= top) ilk++;
    kok.innerHTML = '<section class="wrap yl-tez" style="--t:' + tip.renk + '">' +
      '<a class="yd-geri" href="#lab">← bütün tipler</a>' +
      '<div class="yl-tez-ic">' +
        '<div class="kagit yl-str" data-gir="dus" style="--r:-.6deg">' +
          '<span class="yl-damga mono">SORU ' + a[0] + '–' + a[1] + ' · ' + YD.tipSay(t) + ' SORU</span>' +
          '<h1 class="disp"><span aria-hidden="true">' + esc(tip.ikon) + '</span> ' + esc(tip.ad) + '</h1><p class="yl-soru">' + esc(tip.soru) + '</p>' +
          '<h2>Çözüm sırası</h2><ol class="yl-adim">' + tip.adim.map(function (x, i) { return '<li style="--g:' + (i * .18 + .3) + 's"><span class="yl-tik" aria-hidden="true"></span>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<h2>Tuzaklar</h2><ul class="yl-tuzak">' + tip.tuzak.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h2>Sinyal sözcükler</h2><p class="yl-sinyal">' + tip.sinyal.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p>' +
        '</div>' +
        '<aside class="yl-yan">' +
          '<div class="kagit yl-sure" data-gir="yukari"><small>önerilen süre</small><b>' + tip.sn + ' sn</b><span>soru başına · toplam ' + Math.round(tip.sn * YD.tipSay(t) / 60) + ' dk</span></div>' +
          '<div class="kagit yl-bas" data-gir="yukari" style="--d:.08s">' + halka(coz ? dogru / coz : null, tip.renk, 74) +
            '<p>' + (top ? coz + '/' + top + ' soru çözüldü' + (coz ? ' · ' + dogru + ' doğru' : '') : 'Bu tezgâhta henüz soru yok.') + '</p>' +
            (top ? (coz < top ? '<a class="btn ana" href="#lab/' + t + '/' + ilk + '">' + (coz ? 'Kaldığın yerden: ' + ilk + '. soru' : 'Pratiğe başla') + ' →</a>' : '<a class="btn ana" href="#lab/' + t + '/1">Çözümleri incele</a>') : '') +
            (coz ? '<button type="button" class="btn yl-sifir" data-yl-sifir>Baştan çöz</button>' : '') +
            '<small class="yl-kl">Klavye: <kbd>A</kbd>–<kbd>E</kbd> seç · <kbd>Shift</kbd>+harf ele</small>' +
          '</div>' +
        '</aside>' +
      '</div></section>';
    var sf = YD.el('[data-yl-sifir]', kok);
    if (sf) sf.addEventListener('click', function () {
      var s = YD.durum(), kk = kayit(s, t), c = kk.cozum, n = Object.keys(c).length;
      if (n) kk.gecmis.push({ t: Date.now(), d: Object.keys(c).filter(function (x) { return c[x].ok; }).length, n: n });
      kk.cozum = {}; YD.durumYaz(s); YD.yenile();
    });
  }

  /* ---------- pratik ---------- */
  function pratik(kok, t, n) {
    var l = labVeri(t); if (!l) { kok.innerHTML = '<div class="yd-yuk kagit">Bu laboratuvarın içeriği yok.</div>'; return; }
    var sorular = l.veri.sorular, top = sorular.length; n = Math.max(1, Math.min(top, n));
    var q = sorular[n - 1], tip = YD.TIP[t], st = YD.durum(), k = kayit(st, t), c = k.cozum[n];
    var durum = { secim: c ? c.s : null, elenen: [], sonuc: null, t0: Date.now() };
    var parca = q.parca && l.veri.parcalar ? l.veri.parcalar[q.parca] : null;
    function ciz() {
      var k2 = kayit(YD.durum(), t);
      var nokta = sorular.map(function (x, i) { var z = k2.cozum[i + 1]; return '<a href="#lab/' + t + '/' + (i + 1) + '" class="' + (i + 1 === n ? 'on ' : '') + (z ? (z.ok ? 'ok' : 'yan') : '') + '" aria-label="' + (i + 1) + '. soru"></a>'; }).join('');
      kok.innerHTML = '<section class="wrap yl-pr" style="--t:' + tip.renk + '">' +
        '<div class="yl-pr-ust"><a class="yd-geri" href="#lab/' + t + '">← ' + esc(tip.ad) + ' stratejisi</a><nav class="yl-nokta" aria-label="Sorular">' + nokta + '</nav>' +
        '<span class="yl-sayac" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="z"/><circle cx="18" cy="18" r="15" class="d" pathLength="100" style="--s:' + tip.sn + 's"/></svg><b>' + tip.sn + '</b></span></div>' +
        YD.soru.html(q, { no: n + '/' + top, secim: durum.secim, elenen: durum.elenen, sonuc: durum.sonuc, parca: parca }) +
        '<div class="yl-alt-d">' + (n > 1 ? '<a class="btn" href="#lab/' + t + '/' + (n - 1) + '">← önceki</a>' : '<span></span>') +
          (durum.sonuc ? (n < top ? '<a class="btn ana" href="#lab/' + t + '/' + (n + 1) + '" data-yl-sonraki>Sonraki →</a>' : '<a class="btn ana" href="#lab/' + t + '">Tezgâha dön · özet</a>') : '<span class="yl-ip">Seçeneğe dokununca kontrol edilir.</span>') +
        '</div></section>';
      if (durum.sonuc) { var x = YD.el('[data-yl-sonraki]', kok) || YD.el('.yl-alt-d .btn.ana', kok); if (x) x.focus({ preventScroll: true }); }
    }
    async function kontrol(h) {
      durum.secim = h; ciz();
      var a = await YD.anahtar(l.id);
      if (!a) { YD.soyle('Cevap anahtarı alınamadı; bağlantını kontrol et.'); return; }
      var dog = a.cevap[n], ok = h === dog;
      durum.sonuc = { dogru: dog, aciklama: a.aciklama[n] };
      var s = YD.durum(), kk = kayit(s, t);
      if (!kk.cozum[n]) { kk.cozum[n] = { s: h, ok: ok, tip: q.tip, sn: Math.round((Date.now() - durum.t0) / 1000) }; YD.gunlukEkle(s, 1); YD.durumYaz(s); }
      if (W.ACX) { if (ok && W.ACX.sevin) W.ACX.sevin(); else if (!ok && W.ACX.uz) W.ACX.uz(); }
      ciz();
    }
    if (c) { YD.anahtar(l.id).then(function (a) { if (a) { durum.sonuc = { dogru: a.cevap[n], aciklama: a.aciklama[n] }; ciz(); } }); }
    ciz();
    YD.ayril = YD.soru.bagla(kok, {
      sec: function (h) { if (durum.sonuc) return; kontrol(h); },
      ele: function (h) { if (durum.sonuc) return; var i = durum.elenen.indexOf(h); if (i >= 0) durum.elenen.splice(i, 1); else durum.elenen.push(h); if (durum.secim === h) durum.secim = null; ciz(); }
    });
  }

  YD.sayfa.lab = function (kok, p) {
    var t = p[0];
    if (!t || !YD.TIP[t]) return lobi(kok);
    if (p[1]) return pratik(kok, t, parseInt(p[1], 10) || 1);
    strateji(kok, t);
  };
  YD.lab = { halka: halka, kayit: kayit };
})();
