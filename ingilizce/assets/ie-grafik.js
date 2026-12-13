/* ==========================================================================
   ACADINGO · IELTS · Task 1 grafik çizici (assets/ie-grafik.js), 12.12.2026
   IE.grafik.ciz(el, veri, {mini}) → { vurgula(v), temizle() }
   Türler: cizgi, sutun, pasta, tablo, surec, harita. Hepsi SVG/HTML; animasyon CSS'te
   (.ig-* sınıfları; "oyna" sınıfı çizimi başlatır). vurgula(v) model cevap cümlesinin
   işaret ettiği parçayı öne çıkarır: { seri }, { nokta:[s,i] }, { seri, aralik:[a,b] },
   { kategori }, { dilim }, { satir }, { sutun }, { adim }, { oge }.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, IE = W.IE; if (!IE) return;
  var esc = IE.esc;
  var RENK = ['#2C7A4B', '#C93B2B', '#0F8582', '#E3A80F', '#7B4BA8'];
  function dizi(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }

  function eksen(max) { var adim = [1, 2, 5, 10, 20, 25, 50, 100], hedef = max / 5, a = adim.filter(function (x) { return x >= hedef; })[0] || 100; return { adim: a, ust: Math.ceil(max / a) * a }; }

  function cizgiSutun(el, v, mini, tur) {
    var g = v.grafik, Wd = 560, H = 320, sol = 52, sag = 16, ust = 18, alt = 46;
    var max = Math.max.apply(null, g.seriler.reduce(function (a, s) { return a.concat(s.d); }, [])), e = eksen(max * 1.05);
    var x = function (i) { return tur === 'cizgi' ? sol + (Wd - sol - sag) * (g.x.length > 1 ? i / (g.x.length - 1) : .5) : sol + (Wd - sol - sag) * (i + .5) / g.x.length; };
    var y = function (val) { return ust + (H - ust - alt) * (1 - val / e.ust); };
    var s = '<svg class="ig-svg" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="' + esc(g.baslik) + '">';
    for (var t = 0; t <= e.ust; t += e.adim) s += '<line class="ig-iz" x1="' + sol + '" x2="' + (Wd - sag) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' + (mini ? '' : '<text class="ig-yt" x="' + (sol - 8) + '" y="' + (y(t) + 4) + '">' + t + '</text>');
    s += '<line class="ig-ek" x1="' + sol + '" x2="' + (Wd - sag) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>';
    if (!mini) g.x.forEach(function (l, i) { s += '<text class="ig-xt" data-k="' + i + '" x="' + x(i) + '" y="' + (H - alt + 20) + '">' + esc(l) + '</text>'; });
    if (!mini) s += '<text class="ig-birim" x="12" y="' + (H / 2) + '" transform="rotate(-90 12 ' + (H / 2) + ')">' + esc(g.birim) + '</text>';
    if (tur === 'cizgi') {
      g.seriler.forEach(function (sr, k) {
        var d = sr.d.map(function (val, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(val).toFixed(1); }).join(' ');
        s += '<g class="ig-seri" data-s="' + k + '" style="--c:' + RENK[k] + ';--k:' + k + '"><path class="ig-cz" d="' + d + '" pathLength="1"/>' +
          sr.d.map(function (val, i) { return '<circle class="ig-nk" data-i="' + i + '" cx="' + x(i) + '" cy="' + y(val) + '" r="' + (mini ? 5 : 5.5) + '" style="--i:' + i + '"/>' + (mini ? '' : '<text class="ig-dg" data-i="' + i + '" x="' + x(i) + '" y="' + (y(val) - 11) + '">' + val + '</text>'); }).join('') +
          '<path class="ig-ar" d=""/></g>';
      });
    } else {
      var n = g.seriler.length, grupW = (Wd - sol - sag) / g.x.length * .72, bw = grupW / n;
      g.seriler.forEach(function (sr, k) {
        s += '<g class="ig-seri" data-s="' + k + '" style="--c:' + RENK[k] + ';--k:' + k + '">' + sr.d.map(function (val, i) {
          var bx = x(i) - grupW / 2 + k * bw;
          return '<rect class="ig-bar" data-i="' + i + '" x="' + (bx + 1).toFixed(1) + '" y="' + y(val).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + (y(0) - y(val)).toFixed(1) + '" style="--i:' + i + '"/>' + (mini ? '' : '<text class="ig-dg" data-i="' + i + '" x="' + (bx + bw / 2) + '" y="' + (y(val) - 6) + '">' + val + '</text>');
        }).join('') + '</g>';
      });
    }
    s += '</svg>';
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + s + (mini ? '' : lejant(g.seriler.map(function (x) { return x.ad; })));
    return {
      vurgula: function (vv) {
        var sv = el.querySelector('svg'); temizle(el);
        if (!vv) return;
        var sNo = vv.seri != null ? dizi(vv.seri) : vv.nokta ? [vv.nokta[0]] : [];
        if (vv.kategori != null) { sv.classList.add('ig-odak'); dizi(vv.kategori).forEach(function (i) { el.querySelectorAll('[data-i="' + i + '"],.ig-xt[data-k="' + i + '"]').forEach(function (z) { z.classList.add('on'); }); }); return; }
        if (!sNo.length) return;
        sv.classList.add('ig-odak'); sNo.forEach(function (k) { var gg = sv.querySelector('[data-s="' + k + '"]'); if (gg) gg.classList.add('on'); });
        if (vv.nokta) { var nk = sv.querySelector('[data-s="' + vv.nokta[0] + '"] [data-i="' + vv.nokta[1] + '"]'); if (nk) nk.classList.add('parla'); }
        if (vv.aralik && tur === 'cizgi') {
          var sr = g.seriler[sNo[0]], a = vv.aralik[0], b = vv.aralik[1];
          var d = ''; for (var i = a; i <= b; i++) d += (i === a ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(sr.d[i]).toFixed(1);
          var ar = sv.querySelector('[data-s="' + sNo[0] + '"] .ig-ar'); ar.setAttribute('d', d); ar.classList.add('on');
        }
      }
    };
  }

  function lejant(adlar) { return '<div class="ig-lej">' + adlar.map(function (a, k) { return '<span style="--c:' + RENK[k] + '"><i></i>' + esc(a) + '</span>'; }).join('') + '</div>'; }

  function pasta(el, v, mini) {
    var g = v.grafik, R = 70, C = 2 * Math.PI * R;
    var s = '<div class="ig-pastalar">' + g.x.map(function (yil, p) {
      var top = 0, h = '<figure class="ig-pasta"><svg viewBox="-100 -100 200 200" class="ig-svg">';
      g.seriler.forEach(function (sr, k) {
        var pay = sr.d[p] / 100, bas = top; top += pay;
        h += '<circle class="ig-dl" data-dl="' + k + '" r="' + R + '" style="--c:' + RENK[k] + ';--pay:' + (pay * C).toFixed(2) + ';--bas:' + (-bas * C).toFixed(2) + ';--C:' + C.toFixed(2) + ';--k:' + k + '"/>';
        if (!mini) { var orta = (bas + pay / 2) * 2 * Math.PI - Math.PI / 2; h += '<text class="ig-yz" data-dl="' + k + '" x="' + (Math.cos(orta) * (R + 0)).toFixed(1) + '" y="' + (Math.sin(orta) * (R + 0) + 4).toFixed(1) + '">' + sr.d[p] + '%</text>'; }
      });
      return h + '</svg>' + (mini ? '' : '<figcaption>' + esc(yil) + '</figcaption>') + '</figure>';
    }).join('') + '</div>';
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + s + (mini ? '' : lejant(g.seriler.map(function (x) { return x.ad; })));
    return { vurgula: function (vv) { temizle(el); if (!vv || vv.dilim == null) return; el.classList.add('ig-odak'); dizi(vv.dilim).forEach(function (k) { el.querySelectorAll('[data-dl="' + k + '"]').forEach(function (z) { z.classList.add('on'); }); el.querySelectorAll('.ig-lej span')[k].classList.add('on'); }); } };
  }

  function tablo(el, v, mini) {
    var g = v.grafik;
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + '<div class="ig-tablo-k"><table class="ig-tablo"><thead><tr><th></th>' + g.sutunlar.map(function (c, j) { return '<th data-c="' + j + '">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      g.satirlar.map(function (r, i) { return '<tr data-r="' + i + '"><th>' + esc(r) + '</th>' + g.d[i].map(function (val, j) { return '<td data-c="' + j + '" style="--i:' + (i * 4 + j) + '">' + val + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return { vurgula: function (vv) { temizle(el); if (!vv) return; var t = el.querySelector('table'); if (vv.satir != null) { t.classList.add('ig-odak'); dizi(vv.satir).forEach(function (i) { var tr = t.querySelector('tr[data-r="' + i + '"]'); if (tr) tr.classList.add('on'); }); } if (vv.sutun != null) { t.classList.add('ig-odak'); dizi(vv.sutun).forEach(function (j) { t.querySelectorAll('[data-c="' + j + '"]').forEach(function (z) { z.classList.add('on'); }); }); } } };
  }

  var IKON = { kutu: '♻️', kamyon: '🚚', renk: '🎨', su: '💧', kirma: '🔨', ates: '🔥', kalip: '🏭', sise: '🍾', zeytin: '🫒', karis: '🌀', ayir: '⚗️', tank: '🛢️' };
  function surec(el, v, mini) {
    var g = v.grafik, n = g.adimlar.length, R = 150, cx = 280, cy = 190;
    var s = '<svg class="ig-svg ig-surec" viewBox="0 0 560 380">';
    /* döngü: çember; doğrusal: iki sıra yılan (soldan sağa, sonra sağdan sola) */
    var yarim = Math.ceil(n / 2);
    var pt = g.dongu ? g.adimlar.map(function (_, i) { var a = -Math.PI / 2 + i / n * 2 * Math.PI; return [cx + Math.cos(a) * R * 1.45, cy + Math.sin(a) * R]; })
      : g.adimlar.map(function (_, i) { var ust = i < yarim, j = ust ? i : n - 1 - i, adim = 440 / Math.max(1, yarim - 1); return [60 + j * adim, ust ? 110 : 280]; });
    pt.forEach(function (p, i) {
      var q = pt[(i + 1) % n]; if (!g.dongu && i === n - 1) return;
      var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, k = 34;
      s += '<path class="ig-ok" data-a="' + i + '" d="M' + (p[0] + ux * k).toFixed(1) + ' ' + (p[1] + uy * k).toFixed(1) + ' L' + (q[0] - ux * k).toFixed(1) + ' ' + (q[1] - uy * k).toFixed(1) + '" pathLength="1" style="--i:' + i + '" marker-end="url(#ig-uc)"/>';
    });
    s += '<defs><marker id="ig-uc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="currentColor"/></marker></defs>';
    g.adimlar.forEach(function (a, i) {
      var p = pt[i];
      s += '<g class="ig-adim" data-a="' + i + '" style="--i:' + i + ';transform-origin:' + p[0] + 'px ' + p[1] + 'px"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="28"/><text class="ig-ik" x="' + p[0] + '" y="' + (p[1] + 8) + '">' + (IKON[a.ikon] || '•') + '</text>' +
        '<text class="ig-sn" x="' + (p[0] + 21) + '" y="' + (p[1] - 18) + '">' + (i + 1) + '</text>' +
        (mini ? '' : '<text class="ig-ad" x="' + p[0] + '" y="' + (p[1] + (p[1] > cy ? 46 : -36)) + '">' + esc(a.ad) + '</text>') + '</g>';
    });
    s += '</svg>';
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + s + (mini ? '' : '<ol class="ig-adimlar">' + g.adimlar.map(function (a, i) { return '<li data-a="' + i + '"><b>' + esc(a.ad) + '</b> ' + esc(a.alt) + '</li>'; }).join('') + '</ol>');
    return { vurgula: function (vv) { temizle(el); if (!vv || vv.adim == null) return; el.classList.add('ig-odak'); dizi(vv.adim).forEach(function (i) { el.querySelectorAll('[data-a="' + i + '"]').forEach(function (z) { z.classList.add('on'); }); }); } };
  }

  /* harita: öğelerin yerleri bu çizicide (veri yalnız var/yok ve değişim söyler) */
  var YER = {
    nehir: function () { return '<path class="hm-nehir" d="M0 150 C80 130 140 175 220 158 S360 130 420 152"/>'; },
    tarla: function () { return '<g class="hm-tarla"><rect x="24" y="22" width="170" height="92" rx="6"/><path d="M34 40 H184 M34 58 H184 M34 76 H184 M34 94 H184"/></g>'; },
    konut: function () { var h = '<g class="hm-konut">'; for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) h += '<rect x="' + (30 + i * 41) + '" y="' + (28 + j * 44) + '" width="32" height="30" rx="3"/><path d="M' + (28 + i * 41) + ' ' + (30 + j * 44) + ' l18 -12 l18 12"/>'; return h + '</g>'; },
    yol: function (d) { return '<path class="hm-yol' + (d ? ' genis' : '') + '" d="M0 205 H420"/>'; },
    kopru: function () { return '<g class="hm-kopru"><path d="M232 128 V180"/><path d="M226 128 V180 M238 128 V180"/></g>'; },
    yolkopru: function () { return '<g class="hm-yolkopru"><rect x="222" y="112" width="26" height="92" rx="3"/></g>'; },
    dukkan: function () { return '<g class="hm-dukkan"><rect x="70" y="228" width="34" height="28" rx="3"/></g>'; },
    market: function () { return '<g class="hm-market"><rect x="50" y="224" width="86" height="40" rx="4"/><rect class="otopark" x="50" y="270" width="86" height="26" rx="3"/></g>'; },
    okul: function (d) { return '<g class="hm-okul"><rect x="200" y="228" width="' + (d ? 84 : 54) + '" height="40" rx="4"/></g>'; },
    orman: function () { var h = '<g class="hm-orman">'; [[340, 40], [372, 60], [352, 86], [384, 98], [330, 104], [362, 30], [392, 72]].forEach(function (p) { h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15"/>'; }); return h + '</g>'; },
    park: function () { return '<g class="hm-park"><rect x="298" y="228" width="80" height="54" rx="10"/><circle cx="318" cy="250" r="7"/><circle cx="352" cy="262" r="7"/></g>'; }
  };
  function harita(el, v, mini) {
    var g = v.grafik;
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + '<div class="ig-haritalar">' + g.x.map(function (yil, p) {
      return '<figure class="ig-harita"><svg viewBox="0 0 420 300" class="ig-svg"><rect class="hm-zemin" width="420" height="300" rx="10"/>' +
        g.ogeler.map(function (o) { if (!o.d[p]) return ''; return '<g class="hm-oge" data-o="' + o.id + '" style="--i:' + g.ogeler.indexOf(o) + '">' + YER[o.tip](p === 1 && o.degisim) + '</g>'; }).join('') +
        (mini ? '' : '<g class="hm-yon"><text x="400" y="22">N</text><path d="M400 26 V44"/></g>') +
        '</svg>' + (mini ? '' : '<figcaption>' + esc(yil) + '</figcaption>') + '</figure>';
    }).join('') + '</div>' + (mini ? '' : '<div class="ig-lej hm-lej">' + g.ogeler.map(function (o) { return '<span data-o="' + o.id + '"><i class="hm-i hm-' + o.tip + '"></i>' + esc(o.ad) + (o.degisim ? ' <em>(' + esc(o.degisim) + ')</em>' : '') + '</span>'; }).join('') + '</div>');
    return { vurgula: function (vv) { temizle(el); if (!vv || vv.oge == null) return; el.classList.add('ig-odak'); dizi(vv.oge).forEach(function (id) { el.querySelectorAll('[data-o="' + id + '"]').forEach(function (z) { z.classList.add('on'); }); }); } };
  }

  /* karma: iki grafik alt alta; vurgu {parca, ...} ilgili grafiğe gider */
  function karma(el, v, mini) {
    var g = v.grafik;
    el.innerHTML = (mini ? '' : '<b class="ig-baslik">' + esc(g.baslik) + '</b>') + '<div class="ig-karma">' + g.parcalar.map(function (_, i) { return '<div class="ig-kp" data-kp="' + i + '"></div>'; }).join('') + '</div>';
    var alt = g.parcalar.map(function (p, i) { var k = el.querySelector('[data-kp="' + i + '"]'); k.classList.add('ig', 'ig-' + p.tur); return cizgiSutun(k, { tur: p.tur, grafik: p }, mini, p.tur); });
    return { vurgula: function (vv) {
      el.querySelectorAll('.ig-kp').forEach(function (k) { temizle(k); k.classList.remove('ig-kon', 'ig-ksoluk'); });
      if (!vv || vv.parca == null) return;
      var x = {}; Object.keys(vv).forEach(function (k) { if (k !== 'parca') x[k] = vv[k]; });
      el.querySelectorAll('.ig-kp').forEach(function (k, i) { k.classList.add(i === vv.parca ? 'ig-kon' : 'ig-ksoluk'); });
      alt[vv.parca].vurgula(Object.keys(x).length ? x : null);
    } };
  }

  function temizle(el) {
    el.classList.remove('ig-odak'); el.querySelectorAll('.ig-odak').forEach(function (z) { z.classList.remove('ig-odak'); });
    el.querySelectorAll('.on,.parla').forEach(function (z) { z.classList.remove('on', 'parla'); });
  }

  function ciz(el, v, op) {
    op = op || {}; el.classList.add('ig', 'ig-' + v.tur); if (op.mini) el.classList.add('ig-mini');
    var f = v.tur === 'cizgi' || v.tur === 'sutun' ? function (a, b, c) { return cizgiSutun(a, b, c, v.tur); } : v.tur === 'pasta' ? pasta : v.tur === 'tablo' ? tablo : v.tur === 'surec' ? surec : v.tur === 'karma' ? karma : harita;
    var api = f(el, v, op.mini);
    el.classList.remove('oyna'); void el.offsetWidth; el.classList.add('oyna');
    api.temizle = function () { temizle(el); };
    api.oyna = function () { el.classList.remove('oyna'); void el.offsetWidth; el.classList.add('oyna'); };
    return api;
  }

  IE.grafik = { ciz: ciz, eksen: eksen, RENK: RENK };
})();
