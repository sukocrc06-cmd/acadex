/* ==========================================================================
   ACADEX FİNANS 2.0 · ekran · Banka kredi başvurusu (finans/ui/ekran-kredi.js), 06.12.2026
   Sahne: izometrik şube masası + göreve göre canlı pano (gelir dağılımı, puan göstergesi, ödeme planı, damga).
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, U = AXF.ui, P = AXF.para, H = AXF.hesap, X = U.X, $ = U.$;
  var tl = U.tl, tl0 = U.tl0;
  var ofis = function (s, ek) {
    var S = U.ISO; S.s = 21; S.ox = 175; S.oy = 70;
    var g = U.duz(-2, -1.5, 0, 10, 8, '#EEF3F8', true) + '<polygon points="' + U.pts([[-2, -1.5, 0], [8, -1.5, 0], [8, -1.5, 4], [-2, -1.5, 4]]) + '" fill="#DCE6F2" stroke="#0D1838" stroke-width="1.3"/>';
    g += '<g transform="translate(118 22)"><rect width="150" height="22" rx="5" fill="#2F6FB0"/><text x="75" y="15" text-anchor="middle" class="svg-t" fill="#fff">MAVİ LİMAN BANK</text></g>';
    g += U.kutu(0.8, 1.2, 0, 4.2, 1.8, 1, '#C9A27A') + U.kutu(3.6, 1.4, 1, 1.1, 0.8, 0.9, '#24345C') + U.kisi(2.8, 0.2, '#0D1838', 'calis');
    var belge = s.belge.map(function (b, i) { return U.kutu(1.1 + i * 0.62, 1.7, 1, 0.5, 0.75, 0.04, b.duzeldi ? '#E3F4EA' : '#FFFDF8'); }).join('');
    g += belge + U.kisi(2.8, 4.2, '#C8553D', 'musteri gel');
    if (s.karar) { var p = U.iso(2.6, 2.2, 1.3); g += '<g class="damga" transform="translate(' + p[0] + ' ' + p[1] + ') rotate(-10)"><rect x="-52" y="-17" width="104" height="34" rx="6" fill="rgba(255,255,255,.7)" stroke="' + (s.karar.karar === 'red' ? '#C9483B' : '#2E8E5B') + '" stroke-width="3.5"/><text y="7" text-anchor="middle" class="svg-d" fill="' + (s.karar.karar === 'red' ? '#C9483B' : '#2E8E5B') + '">' + ({ onay: 'ONAY', sartli: 'ŞARTLI', red: 'RET' })[s.karar.karar] + '</text></g>'; }
    if (s.kullandirim) g += '<g class="para-yigin">' + U.kutu(6, 3.2, 0, 0.9, 0.6, 0.5, '#3E8E5B') + U.kutu(6.2, 3.3, 0.5, 0.9, 0.6, 0.4, '#3E8E5B') + '</g>';
    return g;
  };
  /* sağ pano: göreve göre */
  var pano = function (ctx, ek) {
    var s = ctx.s, Y = ctx.Y, akt = AXF.oyna.simdiki() ? AXF.oyna.simdiki().akt : 'kyc', x0 = 380, g = '<g transform="translate(' + x0 + ' 26)"><rect width="240" height="268" rx="14" fill="#fff" stroke="#0D1838" stroke-width="1.5"/>';
    if (akt === 'kyc') {
      g += '<text x="16" y="28" class="svg-b">Müşteri dosyası</text>' + s.belge.map(function (b, i) { return '<g transform="translate(16 ' + (44 + i * 52) + ')"><rect width="208" height="42" rx="8" fill="' + (b.duzeldi ? '#E3F4EA' : '#F6F8FB') + '" stroke="#CBD5E1"/><text x="12" y="18" class="svg-s">' + X(b.ad) + '</text><text x="12" y="33" class="svg-m">' + X(b.ayrinti.slice(0, 34)) + '</text></g>'; }).join('');
    } else if (akt === 'odeme') {
      var gel = s.musteri.gelir, hn = s.musteri.hane, yk = ek.sonra || s._tamam.odeme ? Y.mevcutYuk(s) : 0, sg = gel - hn - yk, hmax = 200;
      var bar = function (v, c, y, ad) { var hh = Math.max(2, v / gel * hmax); return '<rect class="gs" x="70" y="' + y + '" width="100" height="' + hh + '" fill="' + c + '" stroke="#0D1838"/><text x="178" y="' + (y + hh / 2 + 4) + '" class="svg-m">' + ad + '</text>'; };
      g += '<text x="16" y="28" class="svg-b">Aylık gelir nereye gidiyor?</text>' + bar(hn, '#9FB8D3', 44, 'hane gideri') + (yk ? bar(yk, '#C8553D', 44 + hn / gel * hmax, 'yükümlülük') + bar(Math.max(0, sg), '#3E8E5B', 44 + (hn + yk) / gel * hmax, 'serbest') : '<rect x="70" y="' + (44 + hn / gel * hmax) + '" width="100" height="' + ((gel - hn) / gel * hmax) + '" fill="#EEF2F8" stroke="#0D1838" stroke-dasharray="4 3"/><text x="120" y="' + (60 + hn / gel * hmax + 40) + '" text-anchor="middle" class="svg-b">?</text>') + '<text x="16" y="258" class="svg-m">net gelir ' + X(tl0(gel)) + '</text>';
    } else if (akt === 'risk') {
      var pk = s._tamam.risk || ek.sonra ? Y.puanKarti(s) : null, val = pk ? pk.toplam : (ek.onizle || 0), a = Math.PI * (1 - val / 100), cx = 120, cy = 150, r = 84;
      var yay = function (p0, p1, c) { var a0 = Math.PI * (1 - p0 / 100), a1 = Math.PI * (1 - p1 / 100); return '<path d="M' + (cx + r * Math.cos(a0)) + ' ' + (cy - r * Math.sin(a0)) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)) + ' ' + (cy - r * Math.sin(a1)) + '" stroke="' + c + '" stroke-width="18" fill="none"/>'; };
      g += '<text x="16" y="28" class="svg-b">Puan kartı</text>' + yay(0, 50, '#C9483B') + yay(50, 65, '#E0A526') + yay(65, 80, '#8BC28C') + yay(80, 100, '#2E8E5B');
      g += '<line class="ibre" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + (r - 14) * Math.cos(a)) + '" y2="' + (cy - (r - 14) * Math.sin(a)) + '" stroke="#0D1838" stroke-width="4" stroke-linecap="round"/><circle cx="' + cx + '" cy="' + cy + '" r="7" fill="#0D1838"/>';
      g += '<text x="' + cx + '" y="196" text-anchor="middle" class="svg-d">' + (pk ? pk.toplam + ' · ' + pk.sinif : val ? val + ' puan' : '—') + '</text><text x="24" y="236" class="svg-m">D &lt;50 · C 50–64 · B 65–79 · A ≥80</text>';
    } else if (akt === 'yapi' || akt === 'komite' || akt === 'kullandirim') {
      var y = ek.tutar != null ? { tutar: ek.tutar, vade: ek.vade } : s.yapi;
      if (y && y.tutar) {
        var pl = Y.plan(s, y.tutar, y.vade), n = pl.satirlar.length, bw = 200 / n;
        g += '<text x="16" y="28" class="svg-b">Ödeme planı · ' + y.vade + ' ay</text>' + pl.satirlar.map(function (r, i) { var hf = (r.faiz + r.vergi) / pl.taksit * 150, ha = r.anapara / pl.taksit * 150; return '<rect class="gs" style="--d:' + (i * 0.015) + 's" x="' + (20 + i * bw) + '" y="' + (200 - ha) + '" width="' + Math.max(1, bw - 1.5) + '" height="' + ha + '" fill="#2F6FB0"/><rect class="gs" style="--d:' + (i * 0.015) + 's" x="' + (20 + i * bw) + '" y="' + (200 - ha - hf) + '" width="' + Math.max(1, bw - 1.5) + '" height="' + hf + '" fill="#C8553D"/>'; }).join('') +
          '<text x="20" y="222" class="svg-m" fill="#C8553D">■ faiz + vergi</text><text x="120" y="222" class="svg-m" fill="#2F6FB0">■ anapara</text><text x="20" y="246" class="svg-s">taksit ' + X(tl(pl.taksit)) + '</text><text x="20" y="262" class="svg-m">toplam maliyet ' + X(tl0(pl.maliyet)) + '</text>';
      } else g += '<text x="16" y="28" class="svg-b">Ödeme planı</text><text x="120" y="140" text-anchor="middle" class="svg-m">' + (s.sinif && s.sinif.sinif === 'D' ? 'D sınıfı: yapı kurulmaz' : 'tutar ve vadeyi seç') + '</text>';
    }
    return g + '</g>';
  };
  var sahne = function (ctx, ek) { return '<svg viewBox="0 0 640 320" class="sahne-svg" role="img" aria-label="Banka şubesi ve kredi dosyası"><rect width="640" height="320" fill="#E8F0F9"/>' + ofis(ctx.s, ek) + pano(ctx, ek) + '</svg>'; };
  var kpi = function (ctx) {
    var s = ctx.s, L = [['Net gelir', tl0(s.musteri.gelir)], ['Talep', tl0(s.talep.tutar), '', s.talep.vade + ' ay']];
    if (s.sinif) L.push(['Risk sınıfı', s.sinif.sinif, s.sinif.sinif === 'D' ? 'kotu' : s.sinif.sinif === 'C' ? 'uyari' : 'iyi', s.sinif.toplam + ' puan']);
    if (s.yapi && s.yapi.tutar) L.push(['Taksit', tl0(ctx.Y.plan(s, s.yapi.tutar, s.yapi.vade).taksit), '', tl0(s.yapi.tutar)]);
    if (s.karar) L.push(['Karar', ({ onay: 'Onay', sartli: 'Şartlı', red: 'Ret' })[s.karar.karar], s.karar.karar === 'red' ? 'kotu' : 'iyi']);
    return L;
  };
  var secim = function (ad, L, cok) { return '<div class="secim" data-sec="' + ad + '"' + (cok ? ' data-cok' : '') + '>' + L.map(function (x) { return '<button type="button" data-v="' + X(x[0]) + '" aria-pressed="false">' + X(x[1]) + '</button>'; }).join('') + '</div>'; };
  var secilen = function (el, ad) { return U.$$('[data-sec="' + ad + '"] [aria-pressed="true"]', el).map(function (b) { return b.getAttribute('data-v'); }); };
  document.addEventListener('click', function (e) { var b = e.target.closest('.secim [data-v]'); if (!b || b.disabled) return; var g = b.parentNode; if (!g.hasAttribute('data-cok')) U.$$('[data-v]', g).forEach(function (x) { if (x !== b) x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); g.dispatchEvent(new Event('change', { bubbles: true })); });
  AXF.ekranYardim = { secim: secim, secilen: secilen };

  var gorev = {
    kyc: function (ctx) {
      var s = ctx.s, el = ctx.el;
      el.innerHTML = '<div class="musteri"><span class="avatar">' + X(s.musteri.ad.charAt(0)) + '</span><div><b>' + X(s.musteri.ad) + '</b><small>' + X(s.musteri.meslek + ' · ' + s.musteri.isyeri + ' · ' + s.musteri.yas + ' yaş') + '</small><p class="soz">“' + X(s.talep.amac) + ' için ' + tl0(s.talep.tutar) + ' kredi kullanmak istiyorum.”</p></div></div>' +
        '<p class="k">Belgeler · sorunlu olanı işaretle</p><div class="belgeler">' + s.belge.map(function (b) { return '<button type="button" class="belge-k" data-b="' + b.id + '" aria-pressed="false"><span class="bk-d">' + U.ikon('kaynak', 18) + '</span><span><b>' + X(b.ad) + '</b><small>' + X(b.ayrinti) + '</small></span><em>sorunlu</em></button>'; }).join('') + '</div>' +
        '<p class="k">Karar</p>' + secim('karar', [['devam', 'Belgeler tam: değerlendirmeye geç'], ['belge-iste', 'Eksik/güncel belge iste'], ['ret', 'Başvuruyu reddet']]) + '<div class="dug"><button type="button" class="btn" data-gonder>Kontrolü bitir</button></div>';
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (b && !b.disabled) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
      $('[data-gonder]', el).addEventListener('click', function () { var k = secilen(el, 'karar')[0]; if (!k) return U.toast('Bir karar seç.'); ctx.gonder({ isaret: U.$$('[data-b][aria-pressed="true"]', el).map(function (b) { return b.getAttribute('data-b'); }), karar: k }); });
    },
    odeme: function (ctx) {
      var s = ctx.s, el = ctx.el;
      el.innerHTML = '<table class="tab"><tr><td>Aylık net gelir</td><td class="mono">' + tl(s.musteri.gelir) + '</td></tr><tr><td>Beyan edilen hane gideri</td><td class="mono">' + tl(s.musteri.hane) + '</td></tr><tr><td>Kredi kartı limiti / borcu</td><td class="mono">' + tl0(s.yukum.kartLimit) + ' / ' + tl(s.yukum.kartBorc) + '</td></tr><tr><td>Taşıt kredisi aylık taksiti</td><td class="mono">' + tl(s.yukum.tasit) + '</td></tr></table>' +
        '<p class="politika">' + U.ikon('bilgi', 16) + 'Şube politikası: kart için aylık yükümlülük = kart borcunun %3\'ü.</p>' +
        alan('yuk', 'Mevcut aylık yükümlülük (₺)') + alan('serbest', 'Serbest gelir = gelir − hane gideri − yükümlülük (₺)') + alan('dti', 'Mevcut borç/gelir oranı (%)') + '<div class="dug"><button type="button" class="btn" data-gonder>Hesabı kaydet</button></div>';
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder({ yuk: P.oku(val(el, 'yuk')), serbest: P.oku(val(el, 'serbest')), dti: num(val(el, 'dti')) }); });
    },
    risk: function (ctx) {
      var s = ctx.s, el = ctx.el, KART = ctx.Y.KART, k = s.kkb;
      var ad = { gecikme: 'Gecikme geçmişi', kullanim: 'Kart limit kullanımı', sorgu: 'Son 6 ay kredi sorgusu', tecrube: 'Kredi geçmişi süresi', dti: 'Mevcut borç/gelir' };
      var dti0 = ctx.Y.mevcutYuk(s) / s.musteri.gelir;
      el.innerHTML = '<div class="kkb"><div class="kkb-bas"><b>Kredi bürosu raporu</b><span class="mono">sentetik</span></div><dl><dt>Gecikme (24 ay)</dt><dd>' + (k.gecikme === 0 ? 'Yok' : k.gecikme === 1 ? '1 kez, 30 gün altı' : '60+ gün gecikme kaydı') + '</dd><dt>Kart limit kullanımı</dt><dd class="mono">%' + Math.round(k.kullanim * 100) + '</dd><dt>Son 6 ayda sorgu</dt><dd class="mono">' + k.sorgu + '</dd><dt>En eski kredi hesabı</dt><dd class="mono">' + k.yil + ' yıl</dd><dt>Mevcut borç/gelir</dt><dd class="mono">%' + (dti0 * 100).toFixed(1) + '</dd></dl></div>' +
        '<p class="k">Puan kartı · her faktöre puan ver</p>' + Object.keys(KART).map(function (f) { return '<div class="pk"><b>' + ad[f] + '</b><div class="secim kucuk" data-sec="pk-' + f + '">' + KART[f].map(function (r) { return '<button type="button" data-v="' + r[1] + '" aria-pressed="false">' + X(r[2]) + ' · <b>' + r[1] + '</b></button>'; }).join('') + '</div></div>'; }).join('') +
        '<div class="pk-top">Toplam <b class="mono" data-top>0</b> puan</div><p class="k">Risk sınıfı</p>' + secim('sinif', [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']]) + '<div class="dug"><button type="button" class="btn" data-gonder>Sınıfı kaydet</button></div>';
      var hesapla = function () { var t = 0; Object.keys(KART).forEach(function (f) { var v = secilen(el, 'pk-' + f)[0]; t += v ? +v : 0; }); $('[data-top]', el).textContent = t; ctx.sahneYenile({ onizle: t }); return t; };
      el.addEventListener('change', hesapla);
      $('[data-gonder]', el).addEventListener('click', function () { var p = {}; Object.keys(KART).forEach(function (f) { p[f] = +(secilen(el, 'pk-' + f)[0] || -1); }); var sn = secilen(el, 'sinif')[0]; if (!sn) return U.toast('Risk sınıfını seç.'); ctx.gonder({ puan: p, sinif: sn }); });
    },
    yapi: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, sn = Y.sinir(s);
      if (sn.sinif === 'D') { el.innerHTML = '<div class="uyari-k">' + U.ikon('bilgi', 18) + '<p><b>D sınıfı.</b> Şube politikası bu risk sınıfına kredi yapılandırmaz. Yapı kurmadan komiteye ret önerisiyle gidersin.</p></div><div class="dug"><button type="button" class="btn" data-red>Yapı kurmadan komiteye geç</button><button type="button" class="btn g" data-zorla>Yine de yapı kurmayı dene</button></div>'; $('[data-red]', el).addEventListener('click', function () { ctx.gonder({ tutar: 0, vade: 0, red: true }); }); $('[data-zorla]', el).addEventListener('click', function () { ctx.gonder({ tutar: s.talep.tutar, vade: s.talep.vade }); }); return; }
      var maxT = s.talep.tutar, tut = Math.min(s.talep.tutar, sn.maxTutar), vade = s.talep.vade;
      el.innerHTML = '<p class="politika">' + U.ikon('bilgi', 16) + sn.sinif + ' sınıfı sınırları: en çok ' + tl0(sn.maxTutar) + ', vade ' + sn.minVade + '–' + sn.maxVade + ' ay · yeni taksitle borç/gelir ≤ %50 · faiz aylık %' + (s.politika.faizAylik * 100).toFixed(2).replace('.', ',') + ' + vergiler %30</p>' +
        '<label class="kaydir"><span>Tutar</span><input type="range" min="1000000" max="' + maxT + '" step="1000000" value="' + tut + '" data-t><output class="mono" data-to></output></label>' +
        '<p class="k">Vade (ay)</p><div class="secim" data-sec="vade">' + [6, 12, 18, 24, 30, 36].map(function (v) { return '<button type="button" data-v="' + v + '" aria-pressed="' + (v === vade) + '">' + v + '</button>'; }).join('') + '</div>' +
        '<div class="canli"><div><span>Aylık taksit</span><b class="mono" data-tk>—</b></div><div><span>Borç/gelir</span><b class="mono" data-dt>—</b></div><div><span>Toplam maliyet</span><b class="mono" data-mal>—</b></div></div><div class="olcer"><i data-ib></i><span style="left:50%">%50</span></div><p class="uygun" data-uy></p>' +
        '<div class="dug"><button type="button" class="btn" data-gonder>Yapıyı kaydet</button></div>';
      var guncelle = function () {
        tut = +$('[data-t]', el).value; vade = +(secilen(el, 'vade')[0] || vade);
        var pl = Y.plan(s, tut, vade), u = Y.yapiUygun(s, tut, vade), dti = (Y.mevcutYuk(s) + pl.taksit) / s.musteri.gelir;
        $('[data-to]', el).textContent = tl0(tut); $('[data-tk]', el).textContent = tl(pl.taksit); $('[data-dt]', el).textContent = '%' + (dti * 100).toFixed(1); $('[data-mal]', el).textContent = tl0(pl.maliyet);
        $('[data-ib]', el).style.left = Math.min(100, dti * 100) + '%'; $('.olcer', el).classList.toggle('asti', dti > 0.5);
        var uy = $('[data-uy]', el); uy.className = 'uygun ' + (u.ok ? 'ok' : 'no'); uy.textContent = u.ok ? 'Politika içinde.' : u.neden;
        ctx.sahneYenile({ tutar: tut, vade: vade });
      };
      el.addEventListener('input', guncelle); el.addEventListener('change', guncelle); guncelle();
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder({ tutar: tut, vade: vade }); });
    },
    komite: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, y = s.yapi, pl = y && y.tutar ? Y.plan(s, y.tutar, y.vade) : null;
      el.innerHTML = '<div class="komite"><b>Komite özeti</b><dl><dt>Risk sınıfı</dt><dd>' + (s.sinif ? s.sinif.sinif + ' (' + s.sinif.toplam + ')' : '—') + '</dd><dt>Önerilen yapı</dt><dd>' + (pl ? tl0(y.tutar) + ' · ' + y.vade + ' ay · taksit ' + tl0(pl.taksit) : 'yok') + '</dd><dt>Yeni borç/gelir</dt><dd>' + (pl ? '%' + ((Y.mevcutYuk(s) + pl.taksit) / s.musteri.gelir * 100).toFixed(1) : '—') + '</dd><dt>Tutar / gelir</dt><dd>' + (pl ? (y.tutar / s.musteri.gelir).toFixed(1).replace('.', ',') + ' kat (kefil sınırı 4 kat)' : '—') + '</dd></dl></div>' +
        '<p class="k">Karar</p>' + secim('karar', [['onay', 'Onay'], ['sartli', 'Şartlı onay'], ['red', 'Ret']]) +
        '<label class="anahtar"><input type="checkbox" data-kefil> Kefil iste</label>' +
        '<p class="k">Gerekçeler · uyanları seç</p>' + secim('gerekce', Object.keys(Y.GEREKCE).map(function (k) { return [k, Y.GEREKCE[k]]; }), true) + '<div class="dug"><button type="button" class="btn" data-gonder>Kararı komiteye yaz</button></div>';
      $('[data-gonder]', el).addEventListener('click', function () { var k = secilen(el, 'karar')[0]; if (!k) return U.toast('Kararı seç.'); ctx.gonder({ karar: k, kefil: $('[data-kefil]', el).checked, gerekce: secilen(el, 'gerekce') }); });
    },
    kullandirim: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y;
      if ((s.karar && s.karar.karar === 'red') || Y.beklenenKarar(s) === 'red') {
        el.innerHTML = '<p>Ret kararını müşteriye bildiriyorsun. Bildirimde neler olmalı?</p>' + secim('bil', [['neden', 'Kararın genel nedeni (ödeme gücü / kredi geçmişi)'], ['itiraz', 'Bilgi alma ve itiraz yolu'], ['tekrar', 'Ne zaman yeniden başvurabileceği'], ['skor-paylas', 'İç puan kartının bütün ayrıntısı'], ['baska', 'Başka bankaya yönlendirme']], true) + '<div class="dug"><button type="button" class="btn" data-gonder>Bildirimi gönder</button></div>';
        $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder({ bildirim: secilen(el, 'bil') }); }); return;
      }
      var bek = Y.beklenenFis(s);
      el.innerHTML = '<p>Kredi müşterinin vadesiz hesabına geçiyor; ' + (s.politika.masrafOran * 100).toFixed(1).replace('.', ',') + '% dosya masrafı kesiliyor. Her satıra bankanın hesabını seç.</p><div data-fis></div>';
      U.fis($('[data-fis]', el), bek.satirlar.map(function (x) { return x.b ? { b: x.b } : { a: x.a }; }), ['B10', 'B20', 'B30', 'B40', 'B50', 100, 102], function (satir) { ctx.gonder({ satirlar: satir }); });
    }
  };
  var alan = function (ad, et) { return '<label class="alan"><span>' + X(et) + '</span><input inputmode="decimal" data-a="' + ad + '" autocomplete="off"></label>'; };
  var val = function (el, ad) { var i = $('[data-a="' + ad + '"]', el); return i ? i.value : ''; };
  var num = function (s) { s = String(s || '').replace('%', '').trim(); if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); var v = Number(s); return isFinite(v) && s !== '' ? v : NaN; };
  AXF.ekranYardim.alan = alan; AXF.ekranYardim.val = val; AXF.ekranYardim.num = num;
  AXF.ekran['kredi-basvurusu'] = { sahne: sahne, kpi: kpi, gorev: gorev,
    ipucu: { kyc: 'Üç şeye bak: belge geçerlilik tarihi, belgenin güncelliği (gelir belgesi son 3 ay), beyan ile resmî kaydın uyumu.', odeme: 'Önce yükümlülüğü bul: kart borcu × %3 + diğer taksitler. Oran = yükümlülük / net gelir.', risk: 'Her faktör için rapordaki değeri puan kartındaki aralığa yerleştir; beş puanı topla.', yapi: 'Borç/gelir sınırı aşılıyorsa önce vadeyi uzat, yetmezse tutarı kıs. Müşterinin ihtiyacına en yakın uygun yapı en iyisidir.', komite: 'Karar, sınıf ve borç/gelirle tutarlı olmalı. C sınıfı ya da tutar gelirin 4 katını aşıyorsa kefil iste.', kullandirim: 'Banka için verilen kredi bir varlıktır (borç), müşterinin hesabına geçen para bankanın borcudur (alacak).' },
    sorular: { kyc: ['KYC neden önemli?', 'Hangi belge neden istenir?'], odeme: ['Serbest gelir neden önemli?'], risk: ['Puan kartı nasıl çalışır?'], yapi: ['Vade uzayınca maliyet neden artar?'], komite: ['Kefil ne zaman istenir?'], kullandirim: ['Banka açısından kredi neden aktiftir?'] },
    satirlar: function (ctx) { return [['Gelir', tl0(ctx.s.musteri.gelir)], ['Talep', tl0(ctx.s.talep.tutar) + ' / ' + ctx.s.talep.vade + ' ay']]; } };
})(window);
