/* ==========================================================================
   ACADEX FİNANS 2.0 · ekran · İthalat maliyeti (finans/ui/ekran-ithalat.js), 06.12.2026
   Sahne: sadeleştirilmiş harita, dört tedarikçinin rotası ve hareket eden gemi; göreve göre
   gümrük kıymeti şelalesi, birim maliyet karşılaştırması ve ödeme yöntemi risk terazisi.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, U = AXF.ui, P = AXF.para, X = U.X, $ = U.$, EY = AXF.ekranYardim;
  var tl = U.tl, tl0 = U.tl0, dv = function (cent, para) { return P.bicim(cent, { birim: para === 'USD' ? '$' : '€' }); };
  var KISA = { ihracat: 'İhracat gümr.', navlun: 'Navlun', sigorta: 'Sigorta', ithalat: 'Varış gümr. + vergi', ic: 'TR iç taşıma' };
  var LIMAN = { Hamburg: [205, 62], Genova: [222, 108], Ningbo: [560, 128], Mersin: [318, 132], Stuttgart: [214, 82], 'İstanbul': [300, 112] };
  var ROTA = { A: 'M214 82 L205 62 C150 70 120 120 150 150 C190 170 260 150 318 132', B: 'M560 128 C520 160 470 200 420 205 C380 200 352 175 340 150 L318 132', C: 'M222 108 C250 128 285 135 318 132', D: 'M205 62 C150 70 120 120 150 150 C190 170 260 150 318 132 L300 112' };
  var harita = function (s, sec) {
    var g = '<rect width="640" height="230" fill="#CFE4F5"/>';
    g += '<path d="M150 20 L280 18 L300 60 L265 100 L240 96 L230 120 L200 118 L180 140 L140 132 L130 90 Z" fill="#F4EFE4" stroke="#9FB8D3"/>';   /* Avrupa */
    g += '<path d="M290 105 L350 100 L370 120 L340 140 L300 138 Z" fill="#FFE7B8" stroke="#D9932B" stroke-width="1.5"/><text x="322" y="124" text-anchor="middle" class="svg-m">Türkiye</text>';
    g += '<path d="M150 160 L330 150 L360 230 L140 230 Z" fill="#EFE6D3" stroke="#9FB8D3"/><path d="M360 40 L620 30 L630 150 L560 150 L520 190 L430 200 L380 150 L360 100 Z" fill="#F4EFE4" stroke="#9FB8D3"/>';
    s.teklif.forEach(function (t) { var on = sec === t.id; g += '<path class="rota' + (on ? ' on' : '') + '" d="' + ROTA[t.id] + '" fill="none" stroke="' + (on ? '#D9932B' : '#7FA3C8') + '" stroke-width="' + (on ? 3.4 : 2) + '" stroke-dasharray="' + (on ? '0' : '6 5') + '"/>'; });
    var gemi = ROTA[sec || 'B'];
    g += '<g class="gemi"><path d="M-9 -3 H9 L6 4 H-6 Z" fill="#0D1838"/><rect x="-5" y="-9" width="6" height="6" fill="#C8553D"/><animateMotion dur="' + (U.RM ? '0.01s' : '7s') + '" repeatCount="' + (U.RM ? '1' : 'indefinite') + '" path="' + gemi + '" rotate="auto"/></g>';
    s.teklif.forEach(function (t) { var p = LIMAN[t.liman] || LIMAN.Hamburg; g += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><circle r="5" fill="#fff" stroke="#0D1838" stroke-width="1.5"/><text x="8" y="-6" class="svg-s">' + t.id + ' · ' + X(t.liman) + '</text></g>'; });
    g += '<g transform="translate(318 132)"><circle r="6" fill="#D9932B" stroke="#0D1838" stroke-width="1.5"/></g>';
    return g;
  };
  var pano = function (ctx, ek) {
    var s = ctx.s, Y = ctx.Y, akt = AXF.oyna.simdiki() ? AXF.oyna.simdiki().akt : 'inco', g = '<g transform="translate(0 236)"><rect width="640" height="174" fill="#fff"/>';
    if (akt === 'kiymet' && (s._tamam.kiymet || ek.sonra)) {
      var k = Y.kiymet(s, s.teklif.filter(function (t) { return t.id === 'B'; })[0]), L = [['CIF', k.cifTL, '#2F6FB0'], ['GV', k.gv, '#C8553D'], ['İGV', k.igv, '#B84A6B'], ['KDV', k.kdv, '#9FB8D3']], mx = k.kdvMatrah + k.kdv, x = 40, top = 0;
      L.forEach(function (r, i) { var w = r[1] / mx * 520, y = 30 + i * 32; g += '<rect class="gs" x="' + (x + top / mx * 520) + '" y="' + y + '" width="' + Math.max(2, w) + '" height="22" fill="' + r[2] + '" stroke="#0D1838"/><text x="' + (x + top / mx * 520 + w + 6) + '" y="' + (y + 16) + '" class="svg-m">' + r[0] + ' ' + X(tl0(r[1])) + '</text>'; top += r[1]; });
      g += '<text x="40" y="20" class="svg-b">Gümrük kıymetinden ödenen vergilere</text>';
    } else if (akt === 'secim' || akt === 'odeme' || akt === 'kayit' || (akt === 'kiymet' && false)) {
      var M = s.teklif.map(function (t) { return { t: t, m: Y.maliyet(s, t) }; }), mx2 = Math.max.apply(null, M.map(function (x) { return x.m.birim; })), goster = s._tamam.secim || ek.sonra;
      g += '<text x="20" y="22" class="svg-b">Depoya teslim birim maliyet (KDV hariç)' + (goster ? '' : ' · seçimden sonra açılır') + '</text>';
      M.forEach(function (x, i) { var w = goster ? x.m.birim / mx2 * 360 : 40 + i * 10, y = 34 + i * 33, uy = x.t.sure <= s.ihtiyacGun; g += '<text x="20" y="' + (y + 16) + '" class="svg-s">' + x.t.id + ' ' + x.t.inco + '</text><rect class="gs" x="90" y="' + y + '" width="' + w + '" height="22" rx="4" fill="' + (s.secim === x.t.id ? '#D9932B' : uy ? '#7FA3C8' : '#E3C4C0') + '"/><text x="' + (98 + w) + '" y="' + (y + 16) + '" class="svg-m">' + (goster ? X(tl(x.m.birim)) : '?') + ' · ' + x.t.sure + ' gün' + (uy ? '' : ' ✗ süre') + '</text>'; });
    } else {
      g += '<text x="20" y="24" class="svg-b">' + X(s.firma) + ' · ' + X(s.urun) + ' · ' + s.adet + ' adet</text><text x="20" y="48" class="svg-m">Müşteri teslimi en geç ' + s.ihtiyacGun + ' gün · kurgusal kurlar USD ' + s.kur.USD.toFixed(2).replace('.', ',') + ' · EUR ' + s.kur.EUR.toFixed(2).replace('.', ',') + '</text>' +
        s.teklif.map(function (t, i) { return '<g transform="translate(' + (20 + i * 152) + ' 64)"><rect width="140" height="96" rx="10" fill="#F6F8FB" stroke="#CBD5E1"/><text x="10" y="22" class="svg-b">' + t.id + ' · ' + X(t.ulke) + '</text><text x="10" y="42" class="svg-s">' + t.inco + ' ' + X(t.yer) + '</text><text x="10" y="62" class="svg-m">' + X(dv(t.birim, t.para)) + '/adet</text><text x="10" y="80" class="svg-m">' + t.sure + ' gün · ' + (t.mense === 'AB' ? 'AB menşei' : 'Çin menşei') + '</text></g>'; }).join('');
    }
    return g + '</g>';
  };
  var sahne = function (ctx, ek) { return '<svg viewBox="0 0 640 410" class="sahne-svg" role="img" aria-label="Tedarikçi rotaları ve maliyet panosu">' + harita(ctx.s, ctx.s.secim || ek.secim) + pano(ctx, ek) + '</svg>'; };
  var kpi = function (ctx) {
    var s = ctx.s, Y = ctx.Y, L = [['Sipariş', s.adet + ' adet'], ['Teslim sınırı', s.ihtiyacGun + ' gün']];
    if (s.secim) { var m = Y.maliyet(s, s.teklif.filter(function (t) { return t.id === s.secim; })[0]); L.push(['Seçilen', s.secim, 'iyi'], ['Birim maliyet', tl0(m.birim)], ['İndirilecek KDV', tl0(m.kdv)]); }
    if (s.odeme) L.push(['Ödeme', ctx.Y.ODEME[s.odeme.yontem], s.odeme.yontem === 'pesin' ? 'kotu' : 'iyi']);
    return L;
  };
  var gorev = {
    inco: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y;
      el.innerHTML = '<div class="tablo-kay"><table class="tab inco"><tr><th>Teklif</th>' + Y.KALEM.map(function (k) { return '<th title="' + X(k[1]) + '">' + X(KISA[k[0]]) + '</th>'; }).join('') + '</tr>' +
        s.teklif.map(function (t) { return '<tr><td><b>' + t.id + ' · ' + t.inco + '</b><small>' + X(t.yer) + '</small></td>' + Y.KALEM.map(function (k) { return '<td><label class="cb"><input type="checkbox" data-al="' + t.id + '" value="' + k[0] + '"><span></span></label></td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' +
        '<p class="politika">' + U.ikon('bilgi', 16) + 'İşaretle: bu masrafı <b>sen (alıcı)</b> mı ödüyorsun? Sütunlar: ' + Y.KALEM.map(function (k) { return X(k[1]); }).join(' · ') + '.</p>' +
        '<p class="k">Risk sana nerede geçiyor?</p>' + s.teklif.map(function (t) { return '<div class="pk"><b>' + t.id + ' · ' + t.inco + '</b><div class="secim kucuk" data-sec="r-' + t.id + '">' + Y.RISK.map(function (r) { return '<button type="button" data-v="' + r[0] + '" aria-pressed="false">' + X(r[1]) + '</button>'; }).join('') + '</div></div>'; }).join('') +
        '<div class="dug"><button type="button" class="btn" data-gonder>Sorumlulukları kaydet</button></div>';
      $('[data-gonder]', el).addEventListener('click', function () { var al = {}, rk = {}; s.teklif.forEach(function (t) { al[t.id] = U.$$('[data-al="' + t.id + '"]:checked', el).map(function (c) { return c.value; }); rk[t.id] = EY.secilen(el, 'r-' + t.id)[0] || null; }); ctx.gonder({ alici: al, risk: rk }); });
    },
    kiymet: function (ctx) {
      var s = ctx.s, el = ctx.el, t = s.teklif.filter(function (x) { return x.id === 'B'; })[0];
      el.innerHTML = '<table class="tab"><tr><td>Teklif B · FOB Ningbo</td><td class="mono">' + dv(t.birim, 'USD') + ' × ' + s.adet + ' adet</td></tr><tr><td>Navlun (alıcı öder)</td><td class="mono">' + dv(t.masraf.navlun, 'USD') + '</td></tr><tr><td>Sigorta</td><td class="mono">mal bedelinin %0,3\'ü</td></tr><tr><td>Kur (TCMB döviz satış, kurgusal)</td><td class="mono">' + s.kur.USD.toFixed(2).replace('.', ',') + ' ₺</td></tr><tr><td>Gümrük vergisi / İlave GV (Çin menşei, kurgusal)</td><td class="mono">%2,7 / %10</td></tr><tr><td>KDV</td><td class="mono">%20</td></tr></table>' +
        '<p class="politika">' + U.ikon('bilgi', 16) + 'Vergiler gümrük kıymetine (CIF, ₺) uygulanır. KDV matrahı = kıymet + gümrük vergisi + ilave gümrük vergisi (sadeleştirilmiş).</p>' +
        EY.alan('cifTL', 'Gümrük kıymeti (CIF, ₺)') + EY.alan('gv', 'Gümrük vergisi (₺)') + EY.alan('igv', 'İlave gümrük vergisi (₺)') + EY.alan('kdvMatrah', 'KDV matrahı (₺)') + EY.alan('kdv', 'KDV (₺)') + '<div class="dug"><button type="button" class="btn" data-gonder>Beyannameyi hesapla</button></div>';
      $('[data-gonder]', el).addEventListener('click', function () { var c = {}; ['cifTL', 'gv', 'igv', 'kdvMatrah', 'kdv'].forEach(function (k) { c[k] = P.oku(EY.val(el, k)); }); ctx.gonder(c); });
    },
    secim: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y;
      var satir = function (t) { var k = Y.kiymet(s, t), ad = function (cent) { return tl0(Y.tlOf(s, cent, t.para)); };
        var L = [['Mal bedeli', ad(Y.malBedeli(s, t))]]; if (k.ihr) L.push(['İhracat gümrükleme + yükleme', ad(k.ihr)]); if (k.nav) L.push(['Navlun', ad(k.nav)]); if (k.sig) L.push(['Sigorta', ad(k.sig)]);
        L.push(['Varış gümrüklemesi', tl0(s.tr.gumrukleme)]); if (k.gv) L.push(['Gümrük vergisi', tl0(k.gv)]); if (k.igv) L.push(['İlave gümrük vergisi', tl0(k.igv)]); L.push(['Türkiye içi taşıma (limandan depoya)', tl0(s.tr.icNakliye)]);
        return '<div class="teklif-k"><div class="tk-bas"><b>' + t.id + ' · ' + X(t.ulke) + ' · ' + t.inco + ' ' + X(t.yer) + '</b><span class="mono">' + t.sure + ' gün</span></div><ul>' + L.map(function (x) { return '<li><span>' + X(x[0]) + '</span><b class="mono">' + x[1] + '</b></li>'; }).join('') + '</ul></div>'; };
      el.innerHTML = '<p>Her teklif için olası masraflar listelendi. Teslim şekline göre <b>senin ödediklerini</b> topla, ' + s.adet + '\'e böl. KDV indirilebilir, maliyete girmez.</p>' + s.teklif.map(satir).join('') +
        '<p class="k">Seçimin</p>' + EY.secim('t', s.teklif.map(function (t) { return [t.id, t.id + ' · ' + t.ulke]; })) + EY.alan('birim', 'Seçtiğin teklifin depoya teslim birim maliyeti (₺)') + '<div class="dug"><button type="button" class="btn" data-gonder>Tedarikçiyi seç</button></div>';
      el.addEventListener('change', function () { ctx.sahneYenile({ secim: EY.secilen(el, 't')[0] }); });
      $('[data-gonder]', el).addEventListener('click', function () { var t = EY.secilen(el, 't')[0]; if (!t) return U.toast('Bir teklif seç.'); ctx.gonder({ secim: t, birim: P.oku(EY.val(el, 'birim')) }); });
    },
    odeme: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, t = s.teklif.filter(function (x) { return x.id === s.secim; })[0];
      el.innerHTML = '<div class="olay-k">' + U.ikon('bilgi', 22) + '<div><b>' + X(t.ulke) + ' · teklif ' + t.id + '</b><p>' + (t.iliski === 'eski' ? 'Bu tedarikçiyle 8 yıldır sorunsuz çalışıyorsunuz.' : 'Bu tedarikçiyle ilk kez çalışacaksınız; sipariş büyük.') + ' Ödeme 60 gün sonra ' + (t.para === 'USD' ? 'dolar' : 'euro') + ' ile yapılacak.</p></div></div>' +
        '<p class="k">Ödeme yöntemi</p>' + EY.secim('y', Object.keys(Y.ODEME).map(function (k) { return [k, Y.ODEME[k]]; })) +
        '<div class="terazi" data-tz><span>alıcı riski</span><i><b></b></i><span>satıcı riski</span></div>' +
        '<label class="anahtar"><input type="checkbox" data-fw> Ödeme tutarı için 60 günlük forward döviz alımı yap</label><div class="dug"><button type="button" class="btn" data-gonder>Ödeme planını onayla</button></div>';
      var RISK = { pesin: 8, mal: 92, vesaik: 62, akreditif: 50 };
      el.addEventListener('change', function () { var y = EY.secilen(el, 'y')[0]; var b = $('[data-tz] b', el); b.style.left = (y ? RISK[y] : 50) + '%'; });
      $('[data-gonder]', el).addEventListener('click', function () { var y = EY.secilen(el, 'y')[0]; if (!y) return U.toast('Ödeme yöntemini seç.'); ctx.gonder({ yontem: y, forward: $('[data-fw]', el).checked }); });
    },
    kayit: function (ctx) {
      var bek = ctx.Y.beklenenFis(ctx.s);
      ctx.el.innerHTML = '<p>Mal depoya girdi. Satıcıya borç mal bedeli kadar; vergiler ve masraflar bankadan ödendi. Hesapları seç.</p><div data-fis></div>';
      U.fis($('[data-fis]', ctx.el), bek.satirlar.map(function (x) { return x.b ? { b: x.b } : { a: x.a }; }), [102, 153, 159, 191, 253, 320, 360, 391, 770], function (sat) { ctx.gonder({ satirlar: sat }); });
    }
  };
  AXF.ekran['ithalat-maliyeti'] = { sahne: sahne, kpi: kpi, gorev: gorev,
    ipucu: { inco: 'E grubu (EXW) her şeyi alıcıya bırakır; F grubu (FOB) ana taşımayı alıcıya; C grubu (CIF) navlun ve sigortayı satıcıya ama riski yüklemede alıcıya; D grubu (DAP) varışa kadar her şeyi satıcıya.', kiymet: 'Önce dolar cinsinden CIF\'i bul (FOB + navlun + sigorta), sonra kura çarp. Vergiler bu ₺ tutarına uygulanır.', secim: 'Teslim şekline göre yalnız senin ödediğin satırları topla. Süresi 40 günü aşan teklif, ucuz olsa da elenir.', odeme: 'Güven arttıkça alıcı lehine yöntemler (mal mukabili) mümkün olur; yeni tedarikçide akreditif iki tarafı korur.', kayit: 'Malın maliyetine giren her şey 153\'e; indirilecek KDV 191\'e; satıcıya borç 320\'ye.' },
    sorular: { inco: ['CIF\'te risk neden yüklemede geçer?'], kiymet: ['A.TR belgesi ne işe yarar?'], secim: ['KDV neden maliyete girmez?'], odeme: ['Akreditif nasıl çalışır?', 'Forward ne zaman yapılır?'], kayit: ['159 hesabı ne zaman kullanılır?'] },
    satirlar: function (ctx) { return [['Ürün', ctx.s.urun], ['Adet', String(ctx.s.adet)]]; } };
})(window);
