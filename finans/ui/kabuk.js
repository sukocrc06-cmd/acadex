/* ==========================================================================
   ACADEX FİNANS 2.0 · kabuk (finans/ui/kabuk.js), 06.12.2026
   Gezinme ve ekranlar: #ev · #dunyalar · #dunya/<id> · #uzman · #kariyer · #portfoy · #portfoy/<id>
   · #akademik · #senaryo/<id> · #oturum/<id> (oynatıcı: finans/ui/oyna.js). Acadia paneli ve köprüsü.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, U = AXF.ui, K = AXF.katalog, X = U.X, $ = U.$, $$ = U.$$, D = document;
  var ana = function () { return $('#ana'); };
  var dunyaIkon = { banka: 'banka', sirket: 'sirket', holding: 'holding' };

  /* ---------- izometrik dünya çizimleri ---------- */
  var dunyaSvg = function (id, buyuk) {
    var S = U.ISO; S.s = buyuk ? 19 : 14; S.ox = buyuk ? 160 : 120; S.oy = buyuk ? 112 : 84;
    var w = buyuk ? 320 : 240, h = buyuk ? 262 : 196, g = '<svg viewBox="0 0 ' + w + ' ' + h + '" class="dsvg" aria-hidden="true">';
    g += U.duz(-1.5, -1.5, 0, 9, 8, id === 'banka' ? '#D9E7F5' : id === 'sirket' ? '#F5E6CC' : '#E4DCF4', true);
    if (id === 'banka') {
      g += U.kutu(0, 0, 0, 6, 4.4, 0.5, '#CFC8BA') + U.kutu(0.3, 0.3, 0.5, 5.4, 3.8, 3, '#EAF2FA');
      for (var i = 0; i < 5; i++) g += U.kutu(0.55 + i * 1.18, 4.0, 0.5, 0.35, 0.3, 3, '#FFFFFF');
      g += '<polygon points="' + U.pts([[0, 0, 3.5], [6, 0, 3.5], [6, 4.4, 3.5], [0, 4.4, 3.5]]) + '" fill="#2F6FB0" stroke="#0D1838" stroke-width="1.3"/>' + '<polygon points="' + U.pts([[0, 4.4, 3.5], [6, 4.4, 3.5], [3, 4.4, 5]]) + '" fill="#24589A" stroke="#0D1838" stroke-width="1.3"/>';
      g += U.kisi(7, 5.5, '#C8553D', 'y1') + U.kisi(2.2, 6.4, '#1F8A7A', 'y2');
    } else if (id === 'sirket') {
      g += U.kutu(0, 0, 0, 4.2, 4, 2.6, '#F3E3C8') + U.kutu(4.2, 0.5, 0, 2.6, 3.5, 1.6, '#E6CFA6') + U.kutu(0.5, 0.5, 2.6, 0.7, 0.7, 1.6, '#8C6E4E');
      for (var j = 0; j < 3; j++) g += '<polygon points="' + U.pts([[0.3 + j * 1.3, 4, 1.7], [1.3 + j * 1.3, 4, 1.7], [1.3 + j * 1.3, 4.5, 1.4], [0.3 + j * 1.3, 4.5, 1.4]]) + '" fill="' + (j % 2 ? '#C8553D' : '#E0A526') + '" stroke="#0D1838" stroke-width="1.1"/>';
      for (var k = 0; k < 3; k++) g += U.kutu(5 + (k % 2) * 0.9, 4.6 + Math.floor(k / 2) * 0.9, 0, 0.7, 0.7, 0.6, '#C9A27A');
      g += '<g class="duman"><circle cx="' + U.iso(0.85, 0.85, 4.6)[0] + '" cy="' + U.iso(0.85, 0.85, 4.6)[1] + '" r="6" fill="#fff" opacity=".8"/></g>' + U.kisi(7.2, 6, '#2F6FB0', 'y1');
    } else {
      g += U.kutu(0.5, 0.5, 0, 3.6, 3.4, 6.6, '#3B2F63', { sol: '#4A3D78', sag: '#2C2350' });
      for (var f = 0; f < 6; f++) g += '<polygon class="pn" style="--i:' + f + '" points="' + U.pts([[0.8, 3.9, 0.6 + f], [3.8, 3.9, 0.6 + f], [3.8, 3.9, 1.2 + f], [0.8, 3.9, 1.2 + f]]) + '" fill="' + (f % 2 ? '#FFE59A' : '#7E6DB8') + '"/>';
      g += U.kutu(4.6, 1.2, 0, 2.2, 2.2, 2.6, '#BBA9EE') + U.kutu(0.1, 4.6, 0, 2, 1.8, 1.8, '#9A86D6');
      var a = U.iso(2.3, 2.2, 6.6), a2 = U.iso(2.3, 2.2, 8.4); g += '<path d="M' + a[0] + ' ' + a[1] + 'L' + a2[0] + ' ' + a2[1] + '" stroke="#0D1838" stroke-width="2"/><circle class="anten" cx="' + a2[0] + '" cy="' + a2[1] + '" r="3" fill="#C8553D"/>';
    }
    return g + '</svg>';
  };

  /* ---------- yardımcılar ---------- */
  var profil = function () { return AXF.depo.profil(); };
  var rolOf = function () { var p = profil(); return p.rota && K.ROL[p.rota] ? p.rota : null; };
  var aktifSenaryolar = function () { return AXF.senaryo.hepsi(); };
  var oneriSenaryo = function () {
    var r = rolOf(), L = aktifSenaryolar(), d = AXF.depo.oku(), bitmis = {};
    d.portfoy.forEach(function (p) { bitmis[p.senaryo] = Math.max(bitmis[p.senaryo] || 0, p.puan); });
    var sirali = L.slice().sort(function (a, b) { var ra = r && a.roller.indexOf(r) >= 0 ? 0 : 1, rb = r && b.roller.indexOf(r) >= 0 ? 0 : 1; return ra - rb || (bitmis[a.id] || 0) - (bitmis[b.id] || 0); });
    return sirali[0];
  };
  var devamEden = function () { var d = AXF.depo.oku(), o = d.son && d.oturumlar[d.son]; return o && !o.bitti && AXF.senaryo.bul(o.senaryo, o.surum) ? o : null; };
  var beceriSeviye = function (en) { return en >= 85 ? ['İleri', 'ileri'] : en >= 60 ? ['Orta', 'orta'] : en > 0 ? ['Başlangıç', 'bas'] : ['Henüz yok', 'yok']; };
  var saatSelam = function () { var h = new Date().getHours(); return h < 6 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; };

  /* ================= EKRANLAR ================= */
  var ev = function () {
    var p = profil(), r = rolOf(), on = oneriSenaryo(), dv = devamEden(), d = AXF.depo.oku();
    var hedef = dv ? AXF.senaryo.bul(dv.senaryo, dv.surum) : on, dvDurum = dv ? AXF.oturum.durum(dv) : null, dvN = dv ? Object.keys(dvDurum._tamam).length : 0;
    var rolB = r ? K.ROL[r].beceri : [], kaz = rolB.filter(function (b) { return d.beceri[b] && d.beceri[b].en >= 60; }).length;
    var h = '<section class="ev">';
    h += '<div class="ev-bas"><div><p class="eyb hand">' + X(saatSelam()) + (p.ad ? ', ' + X(p.ad) : '') + '</p><h1 class="disp">Bugün hangi işi yapıyoruz?</h1><p class="lead">Önce yap, sonra anla. Her görevde kararını verirsin, motor sonucu hesaplar, Acadia nedenini anlatır.</p></div>' +
      (r ? '<div class="rol-cip">' + U.ikon('rota') + '<span><small>kariyer rotan</small><b>' + X(K.ROL[r].ad) + '</b></span><a href="#kariyer" class="mini-link">değiştir</a></div>' : '') + '</div>';
    if (!r) h += '<div class="kart karsila"><h2 class="disp">Hangi bölümdesin?</h2><p>Sana uygun kariyer rotasını ve ilk görevini önerelim. Diğer dünyalar yine açık kalır.</p><div class="cipler" data-bolum-sec>' + Object.keys(K.BOLUM).map(function (b) { return '<button type="button" data-bolum="' + b + '">' + X(K.BOLUM[b][0]) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="ev-ana"><a class="ilk-gorev" href="#' + (dv ? 'oturum/' + dv.id : 'senaryo/' + hedef.id) + '" style="--dc:' + K.DUNYA[hedef.dunya].renk + ';--da:' + K.DUNYA[hedef.dunya].acik + '">' +
      '<div class="ig-sol"><span class="eyb hand">' + (dv ? 'kaldığın yerden' : 'ilk görevin · 5 dakikada başla') + '</span><b class="disp">' + X(hedef.ad) + '</b><p>' + X(hedef.kisa) + '</p>' +
      '<div class="ig-alt"><span class="cip-k">' + U.ikon(dunyaIkon[hedef.dunya], 16) + X(K.DUNYA[hedef.dunya].ad) + '</span><span class="cip-k">' + U.ikon('saat', 16) + X(hedef.sure) + '</span>' + (dv ? '<span class="cip-k">' + dvN + '/' + hedef.gorevler.length + ' görev</span>' : '') + '</div>' +
      '<span class="btn buyuk">' + (dv ? 'Devam et' : 'Göreve başla') + ' ' + U.ikon('ileri', 18) + '</span></div><div class="ig-sag">' + dunyaSvg(hedef.dunya, true) + '</div></a>' +
      '<div class="ozet-kart"><h3>İlerlemen</h3><div class="ozet-sayi"><div><b class="mono" data-akit="' + d.portfoy.length + '">0</b><span>tamamlanan senaryo</span></div><div><b class="mono" data-akit="' + Object.keys(d.beceri).length + '">0</b><span>kazanılan beceri</span></div><div><b class="mono">' + (d.portfoy[0] ? '%' + d.portfoy[0].puan : '—') + '</b><span>son değerlendirme</span></div></div>' +
      (r ? '<div class="rota-bar"><span>' + X(K.ROL[r].ad) + ' rotası</span><i><b style="width:' + (rolB.length ? kaz / rolB.length * 100 : 0) + '%"></b></i><small class="mono">' + kaz + '/' + rolB.length + ' beceri</small></div>' : '') +
      '<a class="mini-link" href="#portfoy">portföyü aç →</a></div></div>';
    h += '<h2 class="bolum-bas disp">İş dünyaları</h2><div class="dunya-kartlar">' + Object.keys(K.DUNYA).map(function (k) { var dn = K.DUNYA[k], akt = dn.lab.filter(function (l) { return l[3]; }).length; return '<a class="dunya-kart" href="#dunya/' + k + '" style="--dc:' + dn.renk + ';--da:' + dn.acik + '">' + dunyaSvg(k) + '<b class="disp">' + X(dn.ad) + '</b><small>' + dn.lab.length + ' laboratuvar · ' + akt + ' oynanabilir senaryo</small></a>'; }).join('') + '</div>';
    h += '<h2 class="bolum-bas disp">Önerilen görevler</h2><div class="liste">' + aktifSenaryolar().map(function (s) { return senaryoSatir(s, d); }).join('') + '</div>';
    h += '</section>';
    ana().innerHTML = h;
    $$('[data-akit]').forEach(function (e) { U.akit(e, +e.getAttribute('data-akit')); });
  };
  var senaryoSatir = function (s, d) {
    var en = d.portfoy.filter(function (p) { return p.senaryo === s.id; }).reduce(function (a, p) { return Math.max(a, p.puan); }, -1), dn = K.DUNYA[s.dunya];
    return '<a class="sat" href="#senaryo/' + s.id + '" style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><span class="sat-ik">' + U.ikon(dunyaIkon[s.dunya]) + '</span><span class="sat-t"><b>' + X(s.ad) + '</b><small>' + X(dn.ad) + ' · ' + X(s.sure) + ' · ' + s.gorevler.length + ' görev · ' + X(s.sinav.join(', ')) + '</small></span><span class="sat-p' + (en >= 85 ? ' ok' : '') + '">' + (en >= 0 ? '%' + en : 'yeni') + '</span></a>';
  };
  var dunyalar = function () {
    var h = '<section><p class="eyb hand">üç iş dünyası</p><h1 class="disp">Nerede çalışmak istersin?</h1><p class="lead">Bölümüne göre bir rota önerilir ama kapılar açık: bankada başlayıp holdingde bitirebilirsin.</p><div class="dunya-buyuk">' +
      Object.keys(K.DUNYA).map(function (k, i) { var dn = K.DUNYA[k]; return '<a class="db" href="#dunya/' + k + '" style="--dc:' + dn.renk + ';--da:' + dn.acik + ';--i:' + i + '">' + dunyaSvg(k, true) + '<div><b class="disp">' + X(dn.ad) + '</b><p>' + X(dn.kisa) + '</p><span class="mini-link">' + dn.lab.length + ' laboratuvar →</span></div></a>'; }).join('') + '</div></section>';
    ana().innerHTML = h;
  };
  var dunya = function (id) {
    var dn = K.DUNYA[id]; if (!dn) return git('dunyalar');
    var h = '<section style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><a class="geri-l" href="#dunyalar">' + U.ikon('geri', 16) + 'Dünyalar</a><div class="dunya-bas"><div><p class="eyb hand">iş dünyası</p><h1 class="disp">' + X(dn.ad) + '</h1><p class="lead">' + X(dn.kisa) + '</p></div>' + dunyaSvg(id, true) + '</div><div class="lab-izgara">' +
      dn.lab.map(function (l, i) { var s = l[3] && AXF.senaryo.bul(l[3]); return s ? '<a class="lab-k akt" href="#senaryo/' + s.id + '" style="--i:' + i + '"><span class="lab-d">oynanabilir</span><b>' + X(l[1]) + '</b><small>' + X(l[2]) + '</small><span class="lab-s">' + U.ikon('lab', 16) + X(s.ad) + ' · ' + X(s.sure) + '</span></a>' : '<div class="lab-k" style="--i:' + i + '"><span class="lab-d yakin">yakında</span><b>' + X(l[1]) + '</b><small>' + X(l[2]) + '</small></div>'; }).join('') + '</div></section>';
    ana().innerHTML = h;
  };
  var uzman = function () {
    ana().innerHTML = '<section><p class="eyb hand">uzmanlık laboratuvarları</p><h1 class="disp">Bölümlerin kesiştiği alanlar</h1><p class="lead">Üç dünyaya bağlanan uzmanlık laboratuvarları sırayla açılacak.</p><div class="lab-izgara">' +
      K.UZMAN.map(function (u, i) { var dn = K.DUNYA[u[3]]; return '<div class="lab-k" style="--dc:' + dn.renk + ';--da:' + dn.acik + ';--i:' + i + '"><span class="lab-d yakin">yakında</span><b>' + X(u[1]) + '</b><small>' + X(u[2]) + '</small><span class="lab-s">' + U.ikon(dunyaIkon[u[3]], 16) + X(dn.ad) + '\'na bağlı</span></div>'; }).join('') + '</div></section>';
  };
  var kariyer = function () {
    var r = rolOf(), d = AXF.depo.oku();
    var h = '<section><p class="eyb hand">kariyer merkezi</p><h1 class="disp">Hangi işi yapabildiğini gör</h1><p class="lead">Rotalar konu listesi değil, meslekteki iş becerileridir. Senaryolarda doğruluk, süreç, gerekçe ve risk farkındalığın birlikte ölçülür.</p>';
    h += '<div class="kart"><p class="k">Bölümün</p><div class="cipler" data-bolum-sec>' + Object.keys(K.BOLUM).map(function (b) { return '<button type="button" data-bolum="' + b + '" aria-pressed="' + (profil().bolum === b) + '">' + X(K.BOLUM[b][0]) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="rol-izgara">' + Object.keys(K.ROL).map(function (k) {
      var R = K.ROL[k], dn = K.DUNYA[R.dunya], kaz = R.beceri.filter(function (b) { return d.beceri[b] && d.beceri[b].en >= 60; }).length;
      return '<div class="rol-k' + (k === r ? ' sec' : '') + '" style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><div class="rk-bas"><span>' + U.ikon(dunyaIkon[R.dunya]) + '</span><b class="disp">' + X(R.ad) + '</b>' + (k === r ? '<em>rotan</em>' : '<button type="button" class="mini-btn" data-rota="' + k + '">rota yap</button>') + '</div>' +
        '<ul class="beceri">' + R.beceri.map(function (b) { var en = d.beceri[b] ? d.beceri[b].en : 0, sv = beceriSeviye(en); return '<li class="bv-' + sv[1] + '"><span>' + X(K.BECERI[b]) + '</span><em>' + sv[0] + '</em><i><b style="width:' + en + '%"></b></i></li>'; }).join('') + '</ul>' +
        '<small class="mono">' + kaz + '/' + R.beceri.length + ' beceri orta seviye ve üstü</small><div class="rk-sen">' + aktifSenaryolar().filter(function (s) { return s.roller.indexOf(k) >= 0; }).map(function (s) { return '<a href="#senaryo/' + s.id + '">' + X(s.ad) + '</a>'; }).join('') + '</div></div>';
    }).join('') + '</div></section>';
    ana().innerHTML = h;
  };
  var portfoy = function (id) {
    var d = AXF.depo.oku();
    if (id) {
      var p = d.portfoy.filter(function (x) { return x.id === id; })[0]; if (!p) return git('portfoy');
      ana().innerHTML = '<section><a class="geri-l" href="#portfoy">' + U.ikon('geri', 16) + 'Portföy</a>' + raporHtml(p) + '<div class="dug"><button type="button" class="btn" data-indir="' + p.id + '">' + U.ikon('indir', 18) + ' Raporu indir</button><button type="button" class="btn g" data-yazdir>Yazdır / PDF</button><a class="btn g" href="#senaryo/' + p.senaryo + '">Senaryoyu yeniden oyna</a></div></section>';
      return;
    }
    ana().innerHTML = '<section><p class="eyb hand">portföyüm</p><h1 class="disp">Yaptığın işler</h1><p class="lead">Her senaryo bitince raporu buraya düşer. Raporlarda kişisel veri yok; indirip CV\'ne ya da mülakat dosyana ekleyebilirsin.</p>' +
      (d.portfoy.length ? '<div class="liste">' + d.portfoy.map(function (p) { var dn = K.DUNYA[p.dunya]; return '<a class="sat" href="#portfoy/' + p.id + '" style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><span class="sat-ik">' + U.ikon('kaynak') + '</span><span class="sat-t"><b>' + X(p.baslik) + '</b><small>' + X(dn.ad) + ' · ' + new Date(p.tarih).toLocaleDateString('tr-TR') + ' · sürüm ' + X(p.surum) + ' · ' + X(p.rapor.ozet || '') + '</small></span><span class="sat-p' + (p.puan >= 85 ? ' ok' : '') + '">%' + p.puan + '</span></a>'; }).join('') + '</div>' : '<div class="kart bos"><p>Henüz rapor yok. İlk senaryonu bitirince burada görünecek.</p><a class="btn" href="#ev">İlk göreve git</a></div>') + '</section>';
  };
  var raporHtml = function (p) {
    return '<article class="rapor"><header><span class="eyb hand">Acadex Finans · rapor</span><h1 class="disp">' + X(p.baslik) + '</h1><p class="mono">' + new Date(p.tarih).toLocaleString('tr-TR') + ' · senaryo ' + X(p.senaryo) + ' ' + X(p.surum) + '</p><div class="r-puan"><b class="disp">%' + p.puan + '</b><span>' + X(p.rapor.ozet || '') + '</span></div></header>' + U.olcut(p.olcut) +
      p.rapor.bolumler.map(function (b) { return '<section><h2>' + X(b.b) + '</h2><dl>' + b.s.map(function (r) { return '<dt>' + X(r[0]) + '</dt><dd>' + X(r[1]) + '</dd>'; }).join('') + '</dl></section>'; }).join('') +
      '<footer>Sentetik veriyle hazırlanmış eğitim simülasyonu raporudur; gerçek bir işlem ya da kişi içermez.</footer></article>';
  };
  var indir = function (id) {
    var p = AXF.depo.oku().portfoy.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var css = 'body{font-family:system-ui,sans-serif;max-width:760px;margin:30px auto;color:#0D1838;padding:0 16px}h1{margin:.2em 0}.olcut div{display:grid;grid-template-columns:150px 1fr 50px;gap:8px;align-items:center;margin:4px 0}.olcut i{height:8px;background:#E8EEF5;border-radius:8px;overflow:hidden}.olcut b{display:block;height:100%;background:#2F6FB0}dl{display:grid;grid-template-columns:1fr 1.2fr;gap:4px 16px}dt{color:#46506A}dd{margin:0;font-weight:600}section{border-top:1px solid #E3E9F0;padding-top:8px;margin-top:14px}footer{margin-top:24px;font-size:12px;color:#6A7593}.eyb{color:#2F6FB0}.r-puan b{font-size:36px}';
    var html = '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>' + X(p.baslik) + '</title><style>' + css + '</style></head><body>' + raporHtml(p) + '</body></html>';
    var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = p.baslik.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '-').toLowerCase() + '.html'; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  var akademik = function () {
    ana().innerHTML = '<section><p class="eyb hand">akademik finans</p><h1 class="disp">Konuyu ders gibi çalış</h1><p class="lead">Simülasyonda takıldığın kavramın anlatımı ve alıştırmaları. Ana deneyimin önüne geçmez; ihtiyaç olunca buradasın.</p><div class="lab-izgara">' +
      K.AKADEMIK.map(function (a, i) { return '<a class="lab-k akt" style="--dc:#1E5B8C;--da:#E3EEF8;--i:' + i + '" href="' + X(a[2]) + '" target="_blank" rel="noopener"><span class="lab-d">ders atölyesi</span><b>' + X(a[0]) + '</b><small>' + X(a[1]) + '</small><span class="lab-s">' + U.ikon('kitap', 16) + 'yeni sekmede aç</span></a>'; }).join('') + '</div></section>';
  };
  var senaryo = function (id) {
    var s = AXF.senaryo.bul(id); if (!s) return git('ev');
    var dn = K.DUNYA[s.dunya], d = AXF.depo.oku(), acik = Object.keys(d.oturumlar).map(function (k) { return d.oturumlar[k]; }).filter(function (o) { return o.senaryo === id && !o.bitti; }).sort(function (a, b) { return b.basladi - a.basladi; })[0];
    ana().innerHTML = '<section class="sen-giris" style="--dc:' + dn.renk + ';--da:' + dn.acik + '"><a class="geri-l" href="#dunya/' + s.dunya + '">' + U.ikon('geri', 16) + X(dn.ad) + '</a>' +
      '<div class="sg-ust"><div><p class="eyb hand">senaryo · ' + X(s.seviye) + '</p><h1 class="disp">' + X(s.ad) + '</h1><p class="lead">' + X(s.kisa) + '</p><div class="ig-alt"><span class="cip-k">' + U.ikon('saat', 16) + X(s.sure) + '</span><span class="cip-k">' + s.gorevler.length + ' görev</span>' + s.sinav.map(function (t) { return '<span class="cip-k">' + X(t) + '</span>'; }).join('') + '</div>' +
      '<div class="dug">' + (acik ? '<a class="btn buyuk" href="#oturum/' + acik.id + '">Kaldığın yerden devam ' + U.ikon('ileri', 18) + '</a><button type="button" class="btn g" data-baslat="' + id + '">Baştan başla</button>' : '<button type="button" class="btn buyuk" data-baslat="' + id + '">Senaryoyu başlat ' + U.ikon('ileri', 18) + '</button>') + '</div></div>' + dunyaSvg(s.dunya, true) + '</div>' +
      '<div class="sg-alt"><div class="kart"><h3>Görevler</h3><ol class="gorev-l">' + s.gorevler.map(function (g) { return '<li><b>' + X(g.ad) + '</b><small>' + X(g.kisa) + '</small><span>' + (g.beceri || []).map(function (b) { return '<i>' + X(K.BECERI[b]) + '</i>'; }).join('') + '</span></li>'; }).join('') + '</ol></div>' +
      '<div class="kart"><h3>Bu senaryo kimin için?</h3><p>' + s.roller.map(function (r) { return X(K.ROL[r].ad); }).join(', ') + '</p><h3>Kaynak ve geçerlilik</h3><ul class="kaynak">' + s.kaynaklar.map(function (k) { return '<li><b>' + X(k.kurum) + '</b> · ' + X(k.konu) + ' <small>son kontrol: ' + X(k.kontrol) + '</small></li>'; }).join('') + '</ul><p class="not">' + U.ikon('bilgi', 16) + X(s.not) + ' Sürüm ' + X(s.surum) + '.</p></div></div></section>';
  };

  /* ---------- Acadia paneli (mevcut Acadia'ya bağlam köprüsü) ---------- */
  var MENTOR = { banka: 'Kredi mentoru', sirket: 'Finans analisti', holding: 'CFO mentoru' };
  var acadiaAc = function () {
    var p = $('#acadia'); p.hidden = false; requestAnimationFrame(function () { p.classList.add('on'); });
    var c = AXF.baglam ? AXF.baglam() : null;
    $('#acadia-ic').innerHTML = '<p class="k">Mentor</p><b class="disp">' + X(c && c.mentor || 'Finans eğitmeni') + '</b><p class="ac-bag">' + X(c && c.ozet || 'Finans ana sayfasındasın.') + '</p>' +
      (c && c.ipucu ? '<div class="ipucu"><b>İpucu</b><p>' + c.ipucu + '</p></div>' : '') +
      '<div class="cipler">' + ((c && c.sorular) || ['Bu dünyada ne öğreniyorum?', 'Bölümüme göre nereden başlamalıyım?']).map(function (q) { return '<button type="button" data-sor="' + X(q) + '">' + X(q) + '</button>'; }).join('') + '</div>' +
      '<p class="ac-not">' + (EMB ? 'Sorun Acadex\'teki Acadia\'ya ekrandaki güvenli özetle gider. Cevabı söylemez, düşünme yolunu kurar.' : 'Bu önizlemede Acadia bağlı değil; panele entegre edilince sorular Acadex\'in Acadia\'sına gider.') + '</p>';
  };
  var acadiaKapa = function () { var p = $('#acadia'); p.classList.remove('on'); setTimeout(function () { p.hidden = true; }, 250); };
  var EMB = W.parent !== W && /(?:\?|&)hub=1(?:&|$)/.test(location.search), ORG = location.origin;
  var post = function (m) { if (!EMB) return; m.src = 'axlab'; m.lab = 'finans2'; try { W.parent.postMessage(m, ORG); } catch (e) { } };
  var kopruGonder = function () { if (!EMB) return; var c = AXF.baglam ? AXF.baglam() : null; post({ type: 'ctx', mode: location.hash.slice(1), spot: false, sel: { key: 'finans2.' + location.hash.slice(1), title: (c && c.baslik) || 'Acadex Finans', la: 'Acadex Finans', rows: (c && c.satirlar) || [], about: (c && c.ozet || 'öğrenci Acadex Finans ana sayfasında') + '. Hesap sonuçları motordan gelir; sen yalnız açıklarsın, cevabı söylemezsin.' }, chips: (c && c.sorular) || [] }); };
  AXF.kopru = { post: post, gonder: kopruGonder, EMB: EMB };
  if (EMB) { D.documentElement.classList.add('f2-embed'); W.addEventListener('message', function (e) { if (e.origin !== ORG || e.source !== W.parent) return; var d = e.data; if (!d || d.src !== 'axhost') return; if (d.type === 'hello') kopruGonder(); if (d.type === 'tab' && d.tab) git(d.tab); if (d.type === 'ask') post({ type: 'reply', id: d.id, miss: true }); }); }

  /* ---------- yönlendirme ---------- */
  var git = function (h) { if (location.hash === '#' + h) yonlen(); else location.hash = h; };
  var NAV = ['ev', 'dunyalar', 'uzman', 'kariyer', 'portfoy', 'akademik'];
  var yonlen = function () {
    var h = (location.hash || '#ev').slice(1) || 'ev', p = h.split('/');
    AXF.baglam = null; if (AXF.oyna && AXF.oyna.kapat) AXF.oyna.kapat();
    var navK = p[0] === 'dunya' || p[0] === 'senaryo' || p[0] === 'oturum' ? 'dunyalar' : NAV.indexOf(p[0]) >= 0 ? p[0] : 'ev';
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === navK); a.setAttribute('aria-current', a.getAttribute('data-nav') === navK ? 'page' : 'false'); });
    if (p[0] === 'dunyalar') dunyalar(); else if (p[0] === 'dunya') dunya(p[1]); else if (p[0] === 'uzman') uzman(); else if (p[0] === 'kariyer') kariyer();
    else if (p[0] === 'portfoy') portfoy(p[1]); else if (p[0] === 'akademik') akademik(); else if (p[0] === 'senaryo') senaryo(p[1]);
    else if (p[0] === 'oturum') { var o = AXF.depo.oturum(p[1]); if (o && AXF.oyna) AXF.oyna.ac(o); else git('ev'); }
    else ev();
    try { W.scrollTo({ top: 0 }); } catch (e) { }
    ana().focus({ preventScroll: true }); kopruGonder();
  };
  D.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-bolum]'))) { var k = b.getAttribute('data-bolum'); AXF.depo.profil({ bolum: k, rota: K.BOLUM[k][1] }); U.toast(K.BOLUM[k][0] + ' → ' + K.ROL[K.BOLUM[k][1]].ad + ' rotası'); yonlen(); return; }
    if ((b = e.target.closest('[data-rota]'))) { AXF.depo.profil({ rota: b.getAttribute('data-rota') }); U.toast('Rota: ' + K.ROL[b.getAttribute('data-rota')].ad); yonlen(); return; }
    if ((b = e.target.closest('[data-baslat]'))) { var o = AXF.oturum.baslat(b.getAttribute('data-baslat')); git('oturum/' + o.id); return; }
    if ((b = e.target.closest('[data-indir]'))) { indir(b.getAttribute('data-indir')); return; }
    if (e.target.closest('[data-yazdir]')) { W.print(); return; }
    if (e.target.closest('[data-acadia]')) { acadiaAc(); return; }
    if (e.target.closest('[data-acadia-kapa]')) { acadiaKapa(); return; }
    if ((b = e.target.closest('[data-sor]'))) { if (EMB) { post({ type: 'ask-user', q: b.getAttribute('data-sor') }); U.toast('Acadia\'ya iletildi'); } else U.toast('Önizlemede Acadia bağlı değil'); return; }
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#acadia').hidden) acadiaKapa(); });
  W.addEventListener('hashchange', yonlen);
  AXF.kabuk = { git: git, yonlen: yonlen, dunyaSvg: dunyaSvg, MENTOR: MENTOR, raporHtml: raporHtml, baslat: function () { yonlen(); } };
})(window);
