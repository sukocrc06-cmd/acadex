/* ==========================================================================
   ACADINGO · YDS · karne (assets/yd-karne.js), 16.12.2026
   Puan eğrisi (bütün denemeler, hedef çizgisi), 10 tip isabet radarı, en zayıf üç tip,
   haftalık plan (kalan güne göre: zayıf tip ağırlıklı), çalışma takvimi (son 28 gün ısı haritası).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;

  function gecmisTum(st) { var l = []; Object.keys(st.deneme || {}).forEach(function (id) { (st.deneme[id].gecmis || []).forEach(function (g) { l.push({ id: id, t: g.t, puan: g.puan, d: g.d }); }); }); return l.sort(function (a, b) { return a.t - b.t; }); }

  function egri(l, hedef) {
    if (!l.length) return '<p class="yk-bos">Henüz deneme yok. İlk denemenden sonra eğri burada çizilir.</p>';
    var w = 560, h = 200, x = function (i) { return l.length === 1 ? w / 2 : 30 + i * (w - 60) / (l.length - 1); }, y = function (p) { return h - 20 - p / 100 * (h - 40); };
    var yol = l.map(function (g, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(g.puan).toFixed(1); }).join(' ');
    var izg = [0, 25, 50, 75, 100].map(function (p) { return '<line x1="20" x2="' + (w - 10) + '" y1="' + y(p) + '" y2="' + y(p) + '" class="iz"/><text x="4" y="' + (y(p) + 4) + '">' + p + '</text>'; }).join('');
    return '<svg class="yr-egri" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Deneme puanları: ' + l.map(function (g) { return YD.puanYaz(g.puan); }).join(', ') + '">' + izg +
      (hedef ? '<line x1="20" x2="' + (w - 10) + '" y1="' + y(hedef) + '" y2="' + y(hedef) + '" class="hedef"/><text x="' + (w - 12) + '" y="' + (y(hedef) - 6) + '" text-anchor="end" class="hedef-y">hedef ' + hedef + '</text>' : '') +
      '<path d="' + yol + '" class="cizgi" pathLength="1"/>' + l.map(function (g, i) { return '<circle cx="' + x(i) + '" cy="' + y(g.puan) + '" r="5"/><text x="' + x(i) + '" y="' + (y(g.puan) - 10) + '" text-anchor="middle" class="deg">' + YD.puanYaz(g.puan) + '</text>'; }).join('') + '</svg>';
  }
  function radar(is) {
    var n = YD.SIRA.length, R = 110, c = 140, nokta = function (i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
    var ag = [.25, .5, .75, 1].map(function (k) { return '<polygon class="ag" points="' + YD.SIRA.map(function (_, i) { return nokta(i, R * k).join(','); }).join(' ') + '"/>'; }).join('');
    var alan = YD.SIRA.map(function (t, i) { var o = is[t].oran; return nokta(i, R * (o == null ? 0 : o)).map(function (v) { return v.toFixed(1); }).join(','); }).join(' ');
    var et = YD.SIRA.map(function (t, i) { var p = nokta(i, R + 18); return '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle" style="fill:' + YD.TIP[t].renk + '">' + esc(YD.TIP[t].kisa) + '</text>'; }).join('');
    return '<svg class="yr-radar" viewBox="0 0 280 280" role="img" aria-label="Soru tipi isabetleri">' + ag + '<polygon class="alan" points="' + alan + '"/>' + et + '</svg>';
  }
  /* haftalık plan (saf): 7 gün, zayıf tipler önce; kalan gün azsa deneme ağırlığı artar */
  function haftalik(st, simdi) {
    var is = YD.tipIsabet(st), kalan = YD.kalanGun(st.hedef.tarih, simdi);
    var sira = YD.SIRA.slice().sort(function (a, b) { var oa = is[a].n ? is[a].oran : -1, ob = is[b].n ? is[b].oran : -1; return oa - ob; });
    var gun = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], yakin = kalan != null && kalan <= 21;
    return gun.map(function (g, i) {
      var is_ = [];
      if (i === 6 || (yakin && i === 3)) is_.push({ git: 'deneme', ad: 'Tam deneme' });
      else { is_.push({ git: 'lab/' + sira[i % 3], ad: YD.TIP[sira[i % 3]].ad + ' lab' }); is_.push({ git: 'lab/' + sira[3 + (i % 4)], ad: YD.TIP[sira[3 + (i % 4)]].ad + ' lab' }); }
      is_.push(i % 2 ? { git: 'kelime/tekrar', ad: 'Kelime tekrarı' } : { git: 'dilbilgisi', ad: 'Dil bilgisi durağı' });
      return { gun: g, is: is_ };
    });
  }
  YD.haftalik = haftalik;

  YD.sayfa.karne = function (kok) {
    var st = YD.durum(), l = gecmisTum(st), th = YD.tahmin(st), is = th.isabet;
    var zayif = YD.SIRA.filter(function (t) { return is[t].n; }).sort(function (a, b) { return is[a].oran - is[b].oran; }).slice(0, 3);
    var takvim = '', bugun = new Date();
    for (var i = 27; i >= 0; i--) { var d = new Date(bugun); d.setDate(d.getDate() - i); var n = st.gunluk[YD.gunAnahtar(d)] || 0; takvim += '<i class="s' + (n ? n < 10 ? 1 : n < 30 ? 2 : 3 : 0) + '" title="' + YD.gunAnahtar(d) + ': ' + n + ' soru"></i>'; }
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap"><span class="etiket">karne</span><h1 class="disp">Nerede duruyorsun, <span class="yd-alt">nereye gidiyorsun?</span></h1></div></section>' +
      '<section class="wrap yr-izgara">' +
        '<div class="kagit yr-k yr-egri-k" data-gir="dus"><span class="etiket">deneme puanların</span>' + egri(l, st.hedef.puan) + '</div>' +
        '<div class="kagit yr-k" data-gir="dus" style="--d:.06s"><span class="etiket">tip isabeti</span>' + radar(is) +
          (zayif.length ? '<p class="yr-zayif">En zayıf: ' + zayif.map(function (t) { return '<a href="#lab/' + t + '" style="--t:' + YD.TIP[t].renk + '">' + esc(YD.TIP[t].ad) + ' %' + Math.round(is[t].oran * 100) + '</a>'; }).join(' ') + '</p>' : '<p class="yk-bos">Laboratuvarda soru çözdükçe radar dolar.</p>') + '</div>' +
        '<div class="kagit yr-k" data-gir="yukari"><span class="etiket">son 28 gün · seri ' + YD.seri(st) + ' gün</span><div class="yr-takvim">' + takvim + '</div></div>' +
        '<div class="kagit yr-k yr-plan" data-gir="yukari" style="--d:.06s"><span class="etiket">bu haftanın planı</span><ol>' + haftalik(st).map(function (g) { return '<li><b>' + g.gun + '</b>' + g.is.map(function (x) { return '<a href="#' + x.git + '">' + esc(x.ad) + '</a>'; }).join('') + '</li>'; }).join('') + '</ol></div>' +
      '</section>';
  };
})();
