/* ==========================================================================
   FORMULO · finans sahneleri (formulo/assets/formulo-sahne-ek.js), 01.01.2027
   "Acadia anlatsın" tahtasının şekilleri. formulo-sahne.js'ten sonra yüklenir, SAHNE'ye ekler.
   Her sahnenin sağ kenarında sonuç çubuğu var: kaydırıcı oynayınca şekil de değişir.
   ========================================================================== */
(function (W) {
  'use strict';
  var FS = W.FORMULO_SAHNE, FO = W.FORMULO; if (!FS) return;
  var S = FS.SAHNE;
  function L(tr, en) { return W.FORMULO_APP && W.FORMULO_APP.dil() === 'en' ? en : tr; }
  function $a(s, a) { return s.querySelector('[data-a="' + a + '"]'); }
  function set(el, o) { if (el) for (var k in o) el.setAttribute(k, typeof o[k] === 'number' ? o[k].toFixed(1) : o[k]); }
  function yz(x, y, t, h, k) { return '<text x="' + x + '" y="' + y + '"' + (h ? ' text-anchor="' + h + '"' : '') + (k ? ' class="' + k + '"' : '') + '>' + t + '</text>'; }
  function cz(d, k, a) { return '<path class="' + (k || 'fs-cizgi') + '"' + (a ? ' data-a="' + a + '"' : '') + (k === 'fs-ok' ? ' marker-end="url(#fsUc)"' : '') + ' d="' + d + '"/>'; }
  function kutu(x, y, w, h, t, a) { return '<g' + (a ? ' data-a="' + a + '"' : '') + '><rect class="fs-cizgi" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>' + (t ? yz(x + w / 2, y + h / 2 + 4, t, 'middle') : '') + '</g>'; }
  function top(x, y, a, r, k) { return '<circle class="fs-top' + (k || '') + '" cx="' + x + '" cy="' + y + '" r="' + (r || 5) + '"' + (a ? ' data-a="' + a + '"' : '') + '/>'; }
  function dolu(d, a) { return '<path class="fs-dik fs-dik-on" d="' + d + '"' + (a ? ' data-a="' + a + '"' : '') + ' opacity=".55"/>'; }
  function eksen(x, y) { return cz('M34 14V170H284', 'fs-zemin') + yz(20, 24, x ? y : 'P', 'middle') + yz(264, 186, x || 'Q', 'end'); }
  function egri(fn, a, b, k, ad) { var d = '', n = 50; for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + fn(x).toFixed(1); } return cz(d, k, ad); }
  function dal(t, T) { var u = (t % T) / T; return u < .5 ? 2 * u : 2 - 2 * u; }   /* 0→1→0 */
  function yum(u) { return u * u * (3 - 2 * u); }
  function Z(x) { return Math.max(0, Math.min(1, x)); }
  function ekle(ad, soz, ciz, an) {
    S[ad] = { soz: soz,
      ciz: function (v, f) {
        var h = ciz(v, f), r, r0;
        if (f && f.o && f.v) {
          var d = {}; Object.keys(f.v).forEach(function (k) { d[k] = f.v[k].val; }); r = f.o.f(v); r0 = f.o.f(d);
          if (isFinite(r)) { var o = Z(Math.abs(r) / (Math.abs(r) + Math.abs(r0 || 1))), b = 140 * o;
            h += '<g data-r="sonuc"><rect class="fs-cizgi fs-kesik" x="298" y="24" width="12" height="140" rx="2"/><rect class="fs-dik fs-dik-on" x="299" y="' + (164 - b).toFixed(1) + '" width="10" height="' + b.toFixed(1) + '"/>' + yz(318, 182, FO.os(f.o.s).replace(/<span[^>]*>(.)<\/span>/g, '$1').replace(/<sub>/g, '<tspan font-size="9">').replace(/<\/sub>/g, '</tspan>'), 'end') + '</g>'; }
        }
        return h;
      }, an: an };
  }
  ekle('katman', ['Parçalar üst üste konuyor; toplam, katmanların yüksekliği kadar.', 'The parts stack up; the total is the height of the layers.'],
    function () { return cz('M60 172H260', 'fs-zemin') + [0, 1, 2, 3].map(function (i) { return '<rect class="fs-dik' + (i === 3 ? ' fs-dik-on' : '') + '" data-a="k' + i + '" x="110" y="172" width="96" height="0"/>'; }).join('') + cz('M216 172V40', 'fs-ok', 'o') + yz(226, 110, L('toplam', 'total')); },
    function (s, v, t) { var H = [44, 34, 28, 26], y = 172; for (var i = 0; i < 4; i++) { var h = H[i] * yum(Z(t % 7 - i * .7)); y -= h; set($a(s, 'k' + i), { y: y, height: h }); } set($a(s, 'o'), { d: 'M216 172V' + Math.min(170, y).toFixed(1) }); });
  ekle('terazi', ['İki taraf tartılıyor. Hangi kefe ağırsa sonuç o yana kayar.', 'The two sides are weighed. The result tips toward the heavier pan.'],
    function () { return cz('M156 40V160M126 166H186', 'fs-cizgi') + top(156, 38, '', 5) + '<g data-a="k">' + cz('M76 52H236') + '</g><g data-a="l">' + cz('M76 52L52 110M76 52L100 110M46 110H106C102 132 50 132 46 110Z') + '</g><g data-a="r">' + cz('M236 52L212 110M236 52L260 110M206 110H266C262 132 210 132 206 110Z') + '</g>'; },
    function (s, v, t) { var g = s.querySelector('[data-r="sonuc"] .fs-dik'), o = g ? +g.getAttribute('height') / 140 : .5, a = ((o - .5) * 24 + 5 * Math.sin(t * 1.4) * Math.exp(-(t % 6) * .5)), y = 80 * Math.sin(a * Math.PI / 180); set($a(s, 'k'), { transform: 'rotate(' + a.toFixed(2) + ' 156 52)' }); set($a(s, 'l'), { transform: 'translate(0 ' + (-y).toFixed(1) + ')' }); set($a(s, 'r'), { transform: 'translate(0 ' + y.toFixed(1) + ')' }); });
  ekle('bilanco', ['Solda varlıklar, sağda onların nasıl alındığı: borç ve özkaynak. İki sütun hep eşit boyda.', 'Assets on the left; on the right, how they were paid for: debt and equity. Both columns are always equal.'],
    function () { return '<rect class="fs-dik" x="60" y="40" width="84" height="130"/>' + yz(102, 108, L('varlık', 'assets'), 'middle') + '<rect class="fs-dik fs-dik-on" data-a="b" x="166" y="40" width="84" height="70"/><rect class="fs-dik" data-a="o" x="166" y="110" width="84" height="60"/>' + cz('M60 40H144V170H60ZM166 40H250V170H166Z') + yz(208, 30, L('borç + özkaynak', 'debt + equity'), 'middle'); },
    function (s, v, t) { var h = 70 + 30 * Math.sin(t * .8); set($a(s, 'b'), { height: h }); set($a(s, 'o'), { y: 40 + h, height: 130 - h }); });
  ekle('pay', ['Bütün bir pasta; dilimin büyüklüğü oranı gösterir.', 'A whole pie; the slice shows the ratio.'],
    function () { return '<circle class="fs-cizgi" cx="150" cy="98" r="72"/>' + dolu('M150 98Z', 'd') + yz(150, 190, L('bütün = %100', 'whole = 100%'), 'middle'); },
    function (s, v, t) { var g = s.querySelector('[data-r="sonuc"] .fs-dik'), o = g ? +g.getAttribute('height') / 140 : .4, a = 2 * Math.PI * Math.max(.02, o * .9) * yum(Z(t % 7)), x = 150 + 72 * Math.sin(a), y = 98 - 72 * Math.cos(a); set($a(s, 'd'), { d: 'M150 98L150 26A72 72 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Z' }); });
  ekle('zaman', ['Zaman çizgisindeki ödemeler bugüne taşınıyor. Uzaktaki ödeme yolda daha çok küçülüyor.', 'Payments on the timeline are brought back to today. The farther ones shrink more on the way.'],
    function () { var h = cz('M24 150H286', 'fs-ok'); for (var i = 0; i < 5; i++) { var x = 40 + i * 58; h += cz('M' + x + ' 144V156', 'fs-ar') + yz(x, 172, i ? i : L('bugün', 'today'), 'middle') + (i ? '<rect class="fs-dik" x="' + (x - 8) + '" y="90" width="16" height="54"/>' : '') + (i ? '<rect class="fs-dik fs-dik-on" data-a="p' + i + '" x="' + (x - 8) + '" y="90" width="16" height="54"/>' : ''); } return h; },
    function (s, v, t) { var y = 144; for (var i = 1; i < 5; i++) { var u = yum(Z((t % 8) - i * .9)), x0 = 32 + i * 58, h = 54 * (1 - u * (1 - Math.pow(.82, i))), x = x0 + (32 - x0) * u; var yy = u >= 1 ? y - h * .5 : 144 - h - 40 * Math.sin(Math.PI * u); if (u >= 1) y -= h * .5; set($a(s, 'p' + i), { x: x, y: yy, height: u >= 1 ? h * .5 : h }); } });
  ekle('katla', ['Her dönem bir öncekinin üstüne ekleniyor; çubuklar giderek hızlanarak büyüyor.', 'Each period builds on the last, so the bars grow faster and faster.'],
    function () { var h = cz('M24 172H286', 'fs-zemin'); for (var i = 0; i < 9; i++) h += '<rect class="fs-dik' + (i === 8 ? ' fs-dik-on' : '') + '" data-a="b' + i + '" x="' + (30 + i * 28) + '" y="172" width="20" height="0"/>'; return h; },
    function (s, v, t, f) { for (var i = 0; i < 9; i++) { var u = yum(Z(t % 8 - i * .45)), hh = 26 * Math.pow(1.22, i) * u; set($a(s, 'b' + i), { y: 172 - hh, height: hh }); } });
  ekle('akim', ['Girenler soldan geliyor, işleniyor, çıkan sağa aktarılıyor.', 'Inputs arrive on the left, are processed, and flow out on the right.'],
    function () { return kutu(20, 40, 60, 36, L('girdi', 'input')) + kutu(20, 124, 60, 36, L('girdi', 'input')) + kutu(122, 78, 66, 46, L('işlem', 'process')) + kutu(230, 82, 56, 38, L('çıktı', 'output')) + cz('M80 58L122 92M80 142L122 110M188 101H230', 'fs-ok') + [0, 1, 2].map(function (i) { return top(0, 0, 'n' + i, 5); }).join(''); },
    function (s, v, t) { [[80, 58, 122, 92], [80, 142, 122, 110], [188, 101, 230, 101]].forEach(function (p, i) { var u = (t * .6 + (i === 2 ? .5 : 0)) % 1; set($a(s, 'n' + i), { cx: p[0] + (p[2] - p[0]) * u, cy: p[1] + (p[3] - p[1]) * u }); }); });
  ekle('dongu', ['Para mala, mal satışa, satış yeniden paraya dönüyor. Tur ne kadar hızlıysa o kadar iyi.', 'Cash turns into goods, goods into sales, sales back into cash. The faster the loop, the better.'],
    function () { return '<circle class="fs-cizgi fs-kesik" cx="156" cy="98" r="62"/>' + [[156, 36, L('nakit', 'cash')], [210, 130, L('mal', 'goods')], [102, 130, L('alacak', 'credit')]].map(function (p) { return '<rect class="fs-cizgi" fill="#123a2e" x="' + (p[0] - 28) + '" y="' + (p[1] - 13) + '" width="56" height="26" rx="5" style="fill:#123a2e"/>' + yz(p[0], p[1] + 4, p[2], 'middle'); }).join('') + top(156, 36, 'n', 7); },
    function (s, v, t) { var a = t * 1.3 - Math.PI / 2; set($a(s, 'n'), { cx: 156 + 62 * Math.cos(a), cy: 98 + 62 * Math.sin(a) }); });
  ekle('asinma', ['Makinenin defter değeri her yıl biraz daha iniyor; düşen parça o yılın gideri.', 'The machine’s book value falls a little each year; the piece that drops is that year’s expense.'],
    function () { return eksen(L('yıl', 'year'), 'TL') + [0, 1, 2, 3, 4].map(function (i) { return '<rect class="fs-dik" data-a="b' + i + '" x="' + (44 + i * 48) + '" y="40" width="36" height="130"/><rect class="fs-dik fs-dik-on" data-a="g' + i + '" x="' + (44 + i * 48) + '" y="40" width="36" height="0"/>'; }).join(''); },
    function (s, v, t) { for (var i = 0; i < 5; i++) { var a = 130 - 24 * i, u = yum(Z(t % 7 - i * .8)); set($a(s, 'b' + i), { y: 170 - a + 24, height: a - 24 }); set($a(s, 'g' + i), { y: 170 - a, height: 24 * u }); } });
  ekle('basabas', ['Gelir doğrusu maliyet doğrusunu yakalayana kadar zarar, sonra kâr.', 'Losses until revenue catches up with cost, then profit.'],
    function () { return eksen('Q', 'TL') + dolu('M34 120L150 97L34 170Z') + cz('M34 120L280 71') + cz('M34 170L280 15') + yz(276, 88, L('maliyet', 'cost'), 'end') + yz(250, 22, L('gelir', 'revenue'), 'end') + cz('M34 120H280', 'fs-ar fs-kesik') + yz(276, 132, L('sabit', 'fixed'), 'end') + top(150, 97, 'n', 6) + cz('M150 97V170', 'fs-ar fs-kesik', 'iz') + yz(90, 130, L('zarar', 'loss'), 'middle') + yz(226, 66, L('kâr', 'profit'), 'middle'); },
    function (s, v, t) { var x = 34 + 240 * dal(t, 7); set($a(s, 'iz'), { d: 'M' + x.toFixed(1) + ' ' + (170 - (x - 34) * .63).toFixed(1) + 'V170' }); });
  ekle('agac', ['Kareden karar çıkar, yuvarlakta şans konuşur. Her dal olasılığıyla çarpılıp toplanır.', 'You decide at the square; chance decides at the circle. Each branch is weighted by its probability.'],
    function () { return kutu(24, 86, 24, 24, '') + '<circle class="fs-cizgi" cx="130" cy="98" r="13"/>' + cz('M48 98H117M142 92L238 44M142 104L238 152', 'fs-ok') + yz(184, 58, 'p', 'middle') + yz(184, 146, '1 − p', 'middle') + kutu(240, 28, 46, 30, '+') + kutu(240, 138, 46, 30, '−') + top(48, 98, 'n', 6); },
    function (s, v, t) { var n = Math.floor(t / 2.6) % 2, u = (t % 2.6) / 2.2, x, y; if (u < .45) { x = 48 + 82 * u / .45; y = 98; } else { var w = Z((u - .45) / .55); x = 130 + 108 * w; y = 98 + (n ? 54 : -54) * w; } set($a(s, 'n'), { cx: x, cy: y }); });
  ekle('sacilim', ['Doğru, noktalara dikey uzaklıkların karelerini en küçük yapacak şekilde yerleşiyor.', 'The line settles where the squared vertical distances to the points are smallest.'],
    function () { return eksen('x', 'y') + NK.map(function (p, i) { return '<line class="fs-ar fs-kesik" data-a="h' + i + '" x1="' + p[0] + '" x2="' + p[0] + '" y1="' + p[1] + '" y2="' + p[1] + '"/>' + top(p[0], p[1], '', 4); }).join('') + cz('M40 150L276 44', 'fs-cizgi', 'e'); },
    function (s, v, t) { var k = Math.exp(-(t % 7) * .8) * Math.cos((t % 7) * 2.4), m = -.449 + .5 * k, b = 169.6 - 60 * k, y = function (x) { return b + m * x; }; set($a(s, 'e'), { d: 'M40 ' + y(40).toFixed(1) + 'L276 ' + y(276).toFixed(1) }); NK.forEach(function (p, i) { set($a(s, 'h' + i), { y2: y(p[0]) }); }); });
  ekle('sinir', ['Yatay eksen risk, dikey eksen getiri. İki varlık karışınca eğri sola bükülür: aynı getiriye daha az risk.', 'Risk runs across, return runs up. Mixing two assets bends the curve left: less risk for the same return.'],
    function () { return eksen('σ', 'E(r)') + cz((function () { var h = ''; for (var i = 0; i <= 40; i++) { var w = i / 40, y = 150 - 100 * w, x = 34 + Math.sqrt(Math.pow(100 * (1 - w), 2) + Math.pow(210 * w, 2)); h += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return h; })()) + top(134, 150, 'n', 6) + yz(140, 166, 'A') + yz(252, 50, 'B'); },
    function (s, v, t) { var w = dal(t, 7); set($a(s, 'n'), { cx: 34 + Math.sqrt(Math.pow(100 * (1 - w), 2) + Math.pow(210 * w, 2)), cy: 150 - 100 * w }); });
  ekle('nufus', ['Her nokta bir kişi. Renkli olanların bütüne oranı aradığımız sayı.', 'Each dot is a person. The coloured share of the whole is the number we want.'],
    function () { var h = ''; for (var i = 0; i < 50; i++) h += '<circle class="fs-top" data-a="p' + i + '" cx="' + (36 + (i % 10) * 26) + '" cy="' + (34 + Math.floor(i / 10) * 30) + '" r="7" opacity=".25"/>'; return h; },
    function (s, v, t) { var g = s.querySelector('[data-r="sonuc"] .fs-dik'), o = g ? +g.getAttribute('height') / 140 : .4, n = Math.round(50 * o * yum(Z((t % 7) / 2.5))); if (s.__n === n) return; s.__n = n; for (var i = 0; i < 50; i++) set($a(s, 'p' + i), { opacity: i < n ? '1' : '.25' }); });
  ekle('testere', ['Depo bir anda doluyor, her gün azalıyor, sipariş gelince yeniden doluyor. Ortalaması yarısı.', 'Stock fills at once, runs down daily and refills when an order arrives. The average is half.'],
    function () { return eksen(L('zaman', 'time'), 'Q') + cz('M34 50L96 160V50L158 160V50L220 160V50L282 160') + cz('M34 105H284', 'fs-ar fs-kesik') + yz(280, 100, L('ortalama', 'average'), 'end') + top(34, 50, 'n', 6); },
    function (s, v, t) { var u = (t * .35) % 1, x = 34 + 248 * u, w = (u * 4) % 1; set($a(s, 'n'), { cx: x, cy: 50 + 110 * w }); });
  ekle('getiri', ['Yatay eksen vade, dikey eksen faiz. Beklenti değişince eğri döner.', 'Maturity runs across, yield runs up. When expectations change, the curve tilts.'],
    function () { return eksen(L('vade', 'maturity'), L('faiz', 'yield')) + cz('M44 120C100 80 180 70 276 66', 'fs-cizgi', 'e') + top(276, 66, 'n', 5); },
    function (s, v, t) { var k = Math.cos(t * .7), y = 96 - 42 * k, b = 96 + 30 * k; set($a(s, 'e'), { d: 'M44 ' + b.toFixed(1) + 'C100 ' + (96 - 20 * k).toFixed(1) + ' 180 ' + (y + 6).toFixed(1) + ' 276 ' + y.toFixed(1) }); set($a(s, 'n'), { cy: y }); });
  ekle('tepe', ['Değer önce artıyor, tepeye varıyor, sonra düşüyor. Tepede teğet yatay: eğim sıfır.', 'The value rises, peaks, then falls. At the top the tangent is flat: slope zero.'],
    function () { return eksen(' ', '') + egri(function (x) { return 166 - 130 * (1 - Math.pow((x - 160) / 122, 2)); }, 38, 282) + cz('M130 36H190', 'fs-ar', 'tg') + top(160, 36, 'n', 6); },
    function (s, v, t) { var x = 160 + 100 * Math.cos(t * .8), y = 166 - 130 * (1 - Math.pow((x - 160) / 122, 2)), m = 260 * (x - 160) / 122 / 122; set($a(s, 'n'), { cx: x, cy: y }); set($a(s, 'tg'), { d: 'M' + (x - 26).toFixed(1) + ' ' + (y - 26 * m).toFixed(1) + 'L' + (x + 26).toFixed(1) + ' ' + (y + 26 * m).toFixed(1) }); });
  ekle('zamanseri', ['Seri zamanla dalgalanıyor; düz çizgi ortalamayı, sarı nokta bugünü gösteriyor.', 'The series fluctuates over time; the straight line is its mean and the dot is today.'],
    function () { return eksen('t', 'y') + cz('M34 92H284', 'fs-ar fs-kesik') + cz('M34 92', 'fs-cizgi', 'e') + top(34, 92, 'n', 5); },
    function (s, v, t) { var n = Math.max(0, Math.min(60, (t % 8) * 10)), d2 = '', x, y; for (var i = 0; i <= n; i++) { x = 34 + 250 * i / 60; y = 92 - 26 * Math.sin(i * .42) - 14 * Math.sin(i * 1.3 + 1); d2 += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } set($a(s, 'e'), { d: d2 || 'M34 92' }); set($a(s, 'n'), { cx: x, cy: y }); });
  ekle('sigmoid', ['Olasılık 0 ile 1 arasında kalıyor; ortada hızlı, uçlarda yavaş değişiyor.', 'Probability stays between 0 and 1: fast in the middle, slow at the ends.'],
    function () { return eksen('x', 'P') + cz('M34 30H284M34 160H284', 'fs-ar fs-kesik') + egri(function (x) { return 160 - 130 / (1 + Math.exp(-(x - 160) / 22)); }, 36, 284) + yz(28, 34, '1', 'end') + yz(28, 164, '0', 'end') + top(160, 95, 'n', 6); },
    function (s, v, t) { var x = 160 + 110 * Math.sin(t * .8); set($a(s, 'n'), { cx: x, cy: 160 - 130 / (1 + Math.exp(-(x - 160) / 22)) }); });
  ekle('opsiyon', ['Fiyat kullanım fiyatını geçene kadar zarar yalnızca prim; geçince kazanç artıyor.', 'Until the price passes the strike you lose only the premium; beyond it the gain grows.'],
    function () { return cz('M34 110H284', 'fs-zemin') + cz('M40 14V184', 'fs-zemin') + cz('M40 140H150L270 20') + cz('M150 110V150', 'fs-ar fs-kesik') + yz(150, 166, 'K', 'middle') + yz(282, 126, 'S', 'end') + top(150, 140, 'n', 6) + yz(70, 156, L('prim', 'premium')); },
    function (s, v, t) { var x = 156 + 104 * Math.sin(t * .8); set($a(s, 'n'), { cx: x, cy: x < 150 ? 140 : 140 - (x - 150) }); });
  var NK = [[50, 140], [76, 128], [98, 138], [120, 108], [142, 116], [166, 88], [190, 96], [214, 62], [240, 70], [264, 44]];
  ekle('npvegri', ['İskonto oranı arttıkça NPV düşüyor. Eğrinin sıfırı kestiği yer IRR.', 'As the discount rate rises, NPV falls. Where the curve crosses zero is the IRR.'],
    function () { return cz('M34 14V176M34 110H284', 'fs-zemin') + yz(30, 26, 'NPV', 'end') + yz(284, 126, 'r', 'end') + egri(function (x) { return 150 - 11000 / (x + 50); }, 40, 280) + cz('M40 110V28', 'fs-ar fs-kesik', 'iz') + top(40, 28, 'n', 6) + top(225, 110, '', 5) + yz(225, 100, 'IRR', 'middle'); },
    function (s, v, t) { var x = 44 + 232 * dal(t, 9), y = 150 - 11000 / (x + 50); set($a(s, 'n'), { cx: x, cy: y }); set($a(s, 'iz'), { d: 'M' + x.toFixed(1) + ' 110V' + y.toFixed(1) }); });
  ekle('sml', ['Yatay eksen beta, dikey eksen gereken getiri. Beta arttıkça risk primi aynı eğimle büyür.', 'Beta runs across, required return runs up. The risk premium grows with beta at a constant slope.'],
    function () { return eksen('β', 'r') + cz('M34 130L280 36') + cz('M34 130H280', 'fs-ar fs-kesik') + yz(276, 146, L('risksiz faiz', 'risk-free rate'), 'end') + cz('M34 130V130', 'fs-ok', 'p') + top(34, 130, 'n', 6) + yz(156, 74, L('piyasa', 'market'), 'end') + top(157, 83, '', 4); },
    function (s, v, t) { var x = 44 + 226 * dal(t, 7), y = 130 - (x - 34) * 94 / 246; set($a(s, 'n'), { cx: x, cy: y }); set($a(s, 'p'), { d: 'M' + x.toFixed(1) + ' 130V' + Math.min(128, y + 9).toFixed(1) }); });
  ekle('cesit', ['Hisse sayısı arttıkça risk düşüyor ama sıfıra inmiyor. Kalan, herkesi vuran ortak risk.', 'Risk falls as stocks are added, but not to zero. What is left is common risk.'],
    function () { return eksen('n', 'SD') + egri(function (x) { return 128 - 100 / Math.sqrt(1 + (x - 40) / 9); }, 40, 284) + cz('M34 128H284', 'fs-ar fs-kesik') + yz(280, 146, L('ortak risk', 'common risk'), 'end') + top(40, 28, 'n', 6); },
    function (s, v, t) { var x = 40 + 240 * yum(Z((t % 7) / 5)); set($a(s, 'n'), { cx: x, cy: 128 - 100 / Math.sqrt(1 + (x - 40) / 9) }); });
  ekle('pasta', ['Şirket bir pasta. Borç ile özkaynağın payı değişiyor, pastanın büyüklüğü aynı kalıyor.', 'The firm is a pie. The split between debt and equity changes; the size of the pie does not.'],
    function () { return '<circle class="fs-cizgi" cx="150" cy="96" r="70"/>' + dolu('M150 96Z', 'd') + yz(238, 40, L('borç', 'debt')) + yz(64, 150, L('özkaynak', 'equity'), 'end') + yz(150, 186, L('toplam değer sabit', 'total value fixed'), 'middle'); },
    function (s, v, t) { var a = 2 * Math.PI * (.15 + .5 * dal(t, 8)), x = 150 + 70 * Math.sin(a), y = 96 - 70 * Math.cos(a); set($a(s, 'd'), { d: 'M150 96L150 26A70 70 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Z' }); });
  ekle('basamak', ['Ucuz kaynak bitince sıradaki daha pahalı. Sermaye maliyeti basamak basamak yükseliyor.', 'When cheap funds run out, the next source costs more. The cost of capital climbs in steps.'],
    function () { return eksen(L('yeni sermaye', 'new capital'), 'WACC') + cz('M34 132H124V92H204V52H284') + cz('M124 132V170M204 92V170', 'fs-ar fs-kesik') + top(34, 132, 'n', 6); },
    function (s, v, t) { var x = 34 + 246 * yum(Z((t % 8) / 6.5)); set($a(s, 'n'), { cx: x, cy: x < 124 ? 132 : x < 204 ? 92 : 52 }); });
  ekle('ret', ['İki kuyruktaki taralı alan ret bölgesi. İstatistik oraya düşerse sıfır hipotezi reddedilir.', 'The shaded tails are the rejection region. If the statistic lands there, the null is rejected.'],
    function () { var g = function (x) { return 166 - 130 * Math.exp(-Math.pow((x - 159) / 46, 2) / 2); }, k = function (a, b) { var s = 'M' + a + ' 166'; for (var x = a; x <= b; x += 4) s += 'L' + x + ' ' + g(x).toFixed(1); return s + 'L' + b + ' 166Z'; }; return cz('M30 166H290', 'fs-zemin') + dolu(k(30, 70)) + dolu(k(248, 288)) + egri(g, 30, 288) + yz(159, 184, '0', 'middle') + yz(48, 142, L('ret', 'reject'), 'middle') + yz(272, 142, L('ret', 'reject'), 'middle') + cz('M159 166V40', 'fs-ar fs-kesik') + top(159, 166, 'n', 6); },
    function (s, v, t) { set($a(s, 'n'), { cx: 159 + 112 * Math.sin(t * .7) }); });
  ekle('yelpaze', ['Noktalar sağa doğru yelpaze gibi açılıyor: hata varyansı sabit değil, büyüyor.', 'The points fan out to the right: the error variance is not constant, it grows.'],
    function () { var h = eksen('X', 'Y') + cz('M40 140L280 60') + cz('M40 138L280 14M40 142L280 108', 'fs-ar fs-kesik'), e = [.4, -.7, .6, -.3, .9, -.8, .2, -.9, .8, -.5, .95, -.85, .3, -.4]; e.forEach(function (_, i) { h += top(48 + i * 17, 100, 'p' + i, 4); }); return h; },
    function (s, v, t) { var e = [.4, -.7, .6, -.3, .9, -.8, .2, -.9, .8, -.5, .95, -.85, .3, -.4], u = yum(Z((t % 7) / 3)); e.forEach(function (q, i) { var x = 48 + i * 17; set($a(s, 'p' + i), { cy: 140 - (x - 40) / 3 - q * (2 + (x - 40) * .18) * u }); }); });
  ekle('gecikme', ['İlk etki en büyük; sonraki dönemlerde küçülerek sürüyor. Çubukların toplamı uzun dönem etkisi.', 'The first effect is largest; later ones fade. The bars add up to the long-run effect.'],
    function () { var h = cz('M30 168H288', 'fs-zemin') + yz(284, 184, L('dönem', 'period'), 'end'); for (var i = 0; i < 8; i++) h += '<rect class="fs-dik' + (i ? '' : ' fs-dik-on') + '" data-a="b' + i + '" x="' + (38 + i * 30) + '" y="168" width="20" height="0"/>'; return h; },
    function (s, v, t) { for (var i = 0; i < 8; i++) { var hh = 130 * Math.pow(.66, i) * yum(Z(t % 8 - i * .5)); set($a(s, 'b' + i), { y: 168 - hh, height: hh }); } });
  ekle('doygun', ['Eğri önce hızlı, sonra yavaş değişiyor: aynı artışın etkisi giderek küçülüyor.', 'The curve changes fast at first, then slowly: the same increase matters less and less.'],
    function () { return eksen('X', 'Y') + egri(function (x) { return 166 - 27 * Math.log(1 + (x - 34) / 3); }, 34, 284) + top(34, 166, 'n', 6) + cz('M34 166', 'fs-ar fs-kesik', 'iz'); },
    function (s, v, t) { var x = 40 + 238 * dal(t, 9), y = 166 - 27 * Math.log(1 + (x - 34) / 3); set($a(s, 'n'), { cx: x, cy: y }); set($a(s, 'iz'), { d: 'M34 ' + y.toFixed(1) + 'H' + x.toFixed(1) + 'V170' }); });
  ekle('did', ['Kesikli çizgi, uygulama olmasaydı gidilecek yol. Aradaki fark uygulamanın etkisi.', 'The dashed line is the path without the treatment. The gap is the treatment effect.'],
    function () { return eksen(L('zaman', 'time'), 'Y') + cz('M50 150L260 116') + cz('M50 110L155 93L260 30') + cz('M155 93L260 76', 'fs-ar fs-kesik') + cz('M155 20V170', 'fs-ar fs-kesik') + yz(54, 164, L('karşılaştırma', 'control')) + yz(54, 90, L('uygulanan', 'treated')) + cz('M268 76V34', 'fs-ok', 'o') + yz(262, 64, L('etki', 'effect'), 'end'); },
    function (s, v, t) { set($a(s, 'o'), { d: 'M268 76V' + (76 - 42 * yum(Z((t % 5) / 2))).toFixed(1) }); });
  ekle('arac', ['Araç yalnız X üzerinden Y’ye ulaşır. Gizli etken hem X’i hem Y’yi oynatır ama araca dokunmaz.', 'The instrument reaches Y only through X. The hidden factor moves both X and Y but does not touch the instrument.'],
    function () { return kutu(18, 110, 56, 36, 'Z') + kutu(118, 110, 56, 36, 'X') + kutu(222, 110, 56, 36, 'Y') + yz(46, 164, L('araç', 'instrument'), 'middle') + '<circle class="fs-cizgi fs-kesik" cx="198" cy="40" r="20"/>' + yz(198, 45, 'u', 'middle') + yz(226, 30, L('gizli etken', 'hidden factor')) + cz('M76 128H114M176 128H218', 'fs-ok') + cz('M184 55L152 106M212 55L244 106', 'fs-ar fs-kesik') + top(76, 128, 'n', 5); },
    function (s, v, t) { var u = (t * .4) % 1; set($a(s, 'n'), { cx: 76 + 142 * u, cy: 128 }); });
  ekle('marj', ['Borç sabit, hissenin değeri oynuyor. Aradaki pay senin; çizgiye inerse aracı kurum seni arar.', 'The loan is fixed while the shares move. The gap is yours; if it falls to the line the broker calls.'],
    function () { return cz('M50 168H270', 'fs-zemin') + '<rect class="fs-dik" data-a="b" x="90" y="98" width="110" height="70"/>' + '<rect class="fs-dik fs-dik-on" data-a="o" x="90" y="40" width="110" height="58"/>' + yz(145, 138, L('borç', 'loan'), 'middle') + cz('M60 72H240', 'fs-ar fs-kesik') + yz(292, 66, L('çağrı', 'call'), 'end') + yz(60, 30, L('senin payın', 'your equity')); },
    function (s, v, t) { var h = 30 + 30 * Math.cos(t * .8); set($a(s, 'o'), { y: 98 - h, height: h }); });
  ekle('fayda', ['Her eğri aynı memnuniyeti verir. En iyi seçim, doğrunun en yüksek eğriye değdiği nokta.', 'Every curve gives equal satisfaction. The best choice is where the line touches the highest curve.'],
    function () { var e = function (k) { return egri(function (x) { return 136 - k - Math.pow((x - 34) / 250, 2) * 190; }, 34, k ? 230 : 284, k === 24.7 ? 'fs-cizgi' : 'fs-ar fs-kesik'); }; return eksen('σ', 'E(r)') + cz('M34 136L280 40') + egri(function (x) { return 123.5 - Math.pow((x - 34) / 250, 2) * 190; }, 34, 200) + egri(function (x) { return 140 - Math.pow((x - 34) / 250, 2) * 190; }, 34, 230, 'fs-ar fs-kesik') + egri(function (x) { return 104 - Math.pow((x - 34) / 250, 2) * 190; }, 34, 170, 'fs-ar fs-kesik') + top(98, 111, 'n', 6); },
    function (s, v, t) { set($a(s, 'n'), { r: 5.5 + 2 * dal(t, 2.4) }); });
  ekle('tahterevalli', ['Ağırlıklar ödemelerin bugünkü değeri. Tahterevallinin dengede durduğu nokta durasyon.', 'The weights are present values of payments. The point where the seesaw balances is the duration.'],
    function () { var h = '<g data-a="k">' + cz('M34 120H286'); [18, 15, 13, 11, 52].forEach(function (y, i) { h += '<rect class="fs-dik' + (i === 4 ? ' fs-dik-on' : '') + '" x="' + (46 + i * 52) + '" y="' + (120 - y) + '" width="26" height="' + y + '"/>' + yz(59 + i * 52, 136, i + 1, 'middle'); }); return h + '</g>' + cz('M204 122L188 160H220Z') + yz(204, 178, 'D', 'middle'); },
    function (s, v, t) { set($a(s, 'k'), { transform: 'rotate(' + (3.5 * Math.sin(t * 1.5) * Math.exp(-(t % 7) * .5)).toFixed(2) + ' 204 120)' }); });
  ekle('opsiyon2', ['Fiyat kullanım fiyatının altına indikçe kazanç büyüyor; üstünde kalırsa yalnız prim gidiyor.', 'The gain grows as the price falls below the strike; above it only the premium is lost.'],
    function () { return cz('M34 110H284', 'fs-zemin') + cz('M40 14V184', 'fs-zemin') + cz('M44 30L150 140H280') + cz('M150 110V150', 'fs-ar fs-kesik') + yz(150, 166, 'K', 'middle') + yz(282, 126, 'S', 'end') + top(150, 140, 'n', 6) + yz(214, 156, L('prim', 'premium')); },
    function (s, v, t) { var x = 160 + 104 * Math.sin(t * .8); set($a(s, 'n'), { cx: x, cy: x > 150 ? 140 : 140 - (150 - x) * 110 / 106 }); });
})(window);
