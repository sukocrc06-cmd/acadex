/* ==========================================================================
   ACADEX FİNANS 2.0 · senaryo oynatıcı (finans/ui/oyna.js), 06.12.2026
   Ekran düzeni: üstte görev adımları; solda durumdan beslenen sahne + KPI şeridi, sağda tek karar odağı.
   Cevap motora gider (AXF.oturum.gonder); dönen puan dört ölçütle, geri bildirim maddelerle gösterilir.
   Senaryo ekranları AXF.ekran[<senaryo>] = { sahne(ctx), kpi(ctx), ipucu{gorev: metin}, gorev{ <id>(ctx) } }.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, U = AXF.ui, K = AXF.katalog, X = U.X, $ = U.$, D = document;
  var cur = null;
  var olayOf = function (ot, gid) { return ot.olaylar.filter(function (o) { return o.tip === 'gorev' && o.gorev === gid; })[0]; };

  var ac = function (ot, gid) {
    var def = AXF.senaryo.bul(ot.senaryo, ot.surum), E = AXF.ekran[def.id], dn = K.DUNYA[def.dunya];
    if (!E) { $('#ana').innerHTML = '<p class="hata">Bu senaryonun ekranı yüklenmedi.</p>'; return; }
    var s = AXF.oturum.durum(ot), acik = AXF.oturum.acikGorevler(ot);
    if (ot.bitti && !gid) { sonuc(ot, def); return; }
    var akt = gid || acik[0] || def.gorevler[def.gorevler.length - 1].id, G = def.gorevler.filter(function (g) { return g.id === akt; })[0], yapildi = !!s._tamam[akt];
    cur = { ot: ot, def: def, E: E, s: s, akt: akt };
    var adim = def.gorevler.map(function (g) { return { id: g.id, ad: g.ad, kilit: !(g.onkosul || []).every(function (o) { return s._tamam[o]; }) }; });
    $('#ana').innerHTML = '<section class="oyna" style="--dc:' + dn.renk + ';--da:' + dn.acik + '">' +
      '<div class="oy-bas"><a class="geri-l" href="#senaryo/' + def.id + '">' + U.ikon('geri', 16) + X(def.ad) + '</a><span class="cip-k">' + U.ikon({ banka: 'banka', sirket: 'sirket', holding: 'holding' }[def.dunya], 16) + X(dn.ad) + '</span><button type="button" class="cip-k btn-cip" data-acadia>' + U.ikon('acadia', 16) + 'Acadia</button></div>' +
      U.adimlar(adim, akt, s._tamam) +
      '<div class="oy-izgara"><div class="oy-sol"><div class="sahne" data-sahne></div><div data-kpi></div></div>' +
      '<div class="oy-sag"><div class="gorev-k"><p class="eyb hand">görev ' + (def.gorevler.indexOf(G) + 1) + ' / ' + def.gorevler.length + '</p><h1 class="disp">' + X(G.ad) + '</h1><p class="gk-kisa">' + X(G.kisa) + '</p><div data-gorev></div></div><div data-geri></div></div></div></section>';
    var ctx = baglamOlustur();
    sahneCiz(ctx);
    if (yapildi) { var ol = olayOf(ot, akt); $('[data-gorev]').innerHTML = '<p class="yapildi">' + U.ikon('ok', 16) + 'Bu görevi tamamladın. Sonucun aşağıda; değiştirmek için senaryoyu baştan başlatabilirsin.</p>'; geriGoster(ol.veri, true); }
    else { try { E.gorev[akt](ctx); } catch (e) { $('[data-gorev]').innerHTML = '<p class="hata">Görev açılamadı: ' + X(e.message) + '</p>'; if (W.console) console.error(e); } }
    AXF.baglam = function () { var c = cur; if (!c) return null; var ozet = 'öğrenci "' + c.def.ad + '" senaryosunda, "' + G.ad + '" görevinde'; return { mentor: AXF.kabuk.MENTOR[c.def.dunya], baslik: c.def.ad + ' · ' + G.ad, ozet: ozet, ipucu: E.ipucu && E.ipucu[akt], satirlar: E.satirlar ? E.satirlar(ctx) : [], sorular: (E.sorular && E.sorular[akt]) || [] }; };
    if (AXF.kopru) AXF.kopru.gonder();
  };
  var baglamOlustur = function () {
    var c = cur;
    return { s: c.s, ot: c.ot, def: c.def, Y: c.def.yardimci, el: $('[data-gorev]'), sahneEl: $('[data-sahne]'),
      gonder: function (cevap) { return gonder(cevap); },
      sahneYenile: function (ek) { sahneCiz(this, ek); } };
  };
  var sahneCiz = function (ctx, ek) {
    var c = cur, se = $('[data-sahne]'), kp = $('[data-kpi]'); if (!se) return;
    se.innerHTML = c.E.sahne(ctx, ek || {}); if (kp) kp.innerHTML = c.E.kpi ? U.kpi(c.E.kpi(ctx, ek || {})) : '';
  };
  var gonder = function (cevap) {
    var c = cur, r = AXF.oturum.gonder(c.ot, c.akt, cevap);
    if (r.hata) { U.toast(r.hata); return r; }
    c.s = AXF.oturum.durum(c.ot);
    var ctx = baglamOlustur(); sahneCiz(ctx, { sonra: true, sonuc: r.sonuc });
    U.$$('[data-gorev] button, [data-gorev] input, [data-gorev] select').forEach(function (e) { e.disabled = true; });
    geriGoster(r, false);
    var li = D.querySelector('.adim [data-adim="' + c.akt + '"]'); if (li) { li.parentNode.classList.add('ok'); li.querySelector('i').textContent = '✓'; }
    return r;
  };
  var geriGoster = function (r, eski) {
    var c = cur, g = $('[data-geri]'); if (!g) return;
    var p = r.puan, gen = Math.round(AXF.oturum.genel(p) * 100), acik = AXF.oturum.acikGorevler(c.ot);
    g.innerHTML = '<div class="geri-k ' + (gen >= 85 ? 'iyi' : gen >= 60 ? 'orta' : 'zayif') + '"><div class="gk-ust"><b class="disp" data-gen>%0</b><span>' + (gen >= 85 ? 'Mesleki düzeyde' : gen >= 60 ? 'Gelişiyor' : 'Tekrar çalış') + '</span></div>' + U.olcut(p) +
      '<ul class="geri-l2">' + (r.geri || []).filter(Boolean).map(function (m) { var ok = /^✓/.test(m), no = /^✗/.test(m); return '<li class="' + (ok ? 'ok' : no ? 'no' : '') + '">' + X(m.replace(/^[✓✗]\s*/, '')) + '</li>'; }).join('') + '</ul>' +
      '<div class="dug">' + (c.ot.bitti ? '<button type="button" class="btn buyuk" data-sonuc>Değerlendirmeyi gör ' + U.ikon('ileri', 18) + '</button>' : acik.length ? '<button type="button" class="btn buyuk" data-sonraki="' + acik[0] + '">Sıradaki görev ' + U.ikon('ileri', 18) + '</button>' : '') + '<button type="button" class="btn g" data-acadia>' + U.ikon('acadia', 16) + ' Acadia\'ya sor</button></div></div>';
    U.akit(g.querySelector('[data-gen]'), gen, function (v) { return '%' + Math.round(v); });
    if (!eski) setTimeout(function () { try { g.scrollIntoView({ behavior: U.RM ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { } }, 60);
  };
  /* ---------- senaryo sonu: değerlendirme ---------- */
  var sonuc = function (ot, def) {
    var e = AXF.oturum.degerlendir(ot), dn = K.DUNYA[def.dunya], p = AXF.depo.oku().portfoy.filter(function (x) { return x.oturum === ot.id; })[0];
    cur = null;
    $('#ana').innerHTML = '<section class="sonuc" style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><a class="geri-l" href="#senaryo/' + def.id + '">' + U.ikon('geri', 16) + X(def.ad) + '</a>' +
      '<div class="sn-ust"><div><p class="eyb hand">senaryo tamamlandı</p><h1 class="disp">' + X(def.ad) + '</h1><p class="lead">Rapor portföyüne eklendi. Puan yalnız doğruluğu değil, süreci, gerekçeni ve risk farkındalığını da ölçer.</p></div><div class="buyuk-puan"><b class="disp" data-gen>%0</b><span>genel değerlendirme</span></div></div>' +
      '<div class="sn-izgara"><div class="kart"><h3>Ölçütler</h3>' + U.olcut(e.olcut) + '</div><div class="kart"><h3>Görevler</h3><ul class="gorev-p">' + e.gorev.map(function (g) { return '<li><span>' + X(g.ad) + '</span><b class="mono ' + (g.puan >= 85 ? 'yesil' : g.puan >= 60 ? '' : 'kirmizi') + '">%' + g.puan + '</b></li>'; }).join('') + '</ul></div>' +
      '<div class="kart"><h3>Beceriler</h3><ul class="gorev-p">' + Object.keys(e.gorev.reduce(function (a, g) { g.beceri.forEach(function (b) { a[b] = Math.max(a[b] || 0, g.puan); }); return a; }, {})).map(function (b) { return '<li><span>' + X(K.BECERI[b]) + '</span></li>'; }).join('') + '</ul><a class="mini-link" href="#kariyer">kariyer merkezinde gör →</a></div></div>' +
      '<div class="dug">' + (p ? '<a class="btn buyuk" href="#portfoy/' + p.id + '">' + U.ikon('kaynak', 18) + ' Raporu aç</a>' : '') + '<button type="button" class="btn g" data-baslat="' + def.id + '">Yeni verilerle tekrar oyna</button><a class="btn g" href="#ev">Ana sayfa</a></div></section>';
    U.akit($('[data-gen]'), e.genel, function (v) { return '%' + Math.round(v); });
  };
  D.addEventListener('click', function (e) {
    var b;
    if (!cur && !e.target.closest('[data-sonuc]')) return;
    if ((b = e.target.closest('[data-adim]')) && cur) { ac(cur.ot, b.getAttribute('data-adim')); try { W.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) { } return; }
    if ((b = e.target.closest('[data-sonraki]')) && cur) { ac(cur.ot, b.getAttribute('data-sonraki')); try { W.scrollTo({ top: 0, behavior: U.RM ? 'auto' : 'smooth' }); } catch (x) { } return; }
    if (e.target.closest('[data-sonuc]') && cur) { var o = cur.ot; sonuc(o, cur.def); try { W.scrollTo({ top: 0 }); } catch (x) { } }
  });
  AXF.ekran = AXF.ekran || {};
  AXF.oyna = { ac: function (ot) { ac(ot); }, kapat: function () { cur = null; }, simdiki: function () { return cur; } };
})(window);
