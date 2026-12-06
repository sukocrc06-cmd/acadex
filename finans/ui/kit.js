/* ==========================================================================
   ACADEX FİNANS 2.0 · UI kiti (finans/ui/kit.js), 06.12.2026
   Arayüz yalnız etkileşim ve sunum yapar; hesap motorda. Ortak parçalar:
   kaçış, ikonlar, KPI, çizgi/sütun grafiği (SVG), adım çizgisi, ölçüt çubukları, sayı akışı,
   uçan nesne, izometrik çizim, toast, yevmiye fişi kurucu (fis).
   window.AXF.ui = { ... }
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {}, D = document, P = AXF.para;
  var RM = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var tl = function (k, o) { return P.bicim(k, o); }, tl0 = function (k) { return P.bicim(k, { ondalik: 0 }); };

  /* ---------- ikonlar (çizgi, 24px) ---------- */
  var IK = {
    ev: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', dunya: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>', rota: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    portfoy: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5h6v2M3.5 12.5h17"/>', kitap: '<path d="M4 5.5A2 2 0 0 1 6 4h13v14H6a2 2 0 0 0-2 2z"/><path d="M4 20V5.5M8 8h7"/>',
    acadia: '<path d="M12 3.5 14.4 9l5.6.6-4.2 3.8 1.2 5.6L12 16.2 7 19l1.2-5.6L4 9.6 9.6 9z"/>', banka: '<path d="M3.5 9 12 4l8.5 5M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3.5 20h17"/>',
    sirket: '<path d="M4 20V9l5 3V9l5 3V5h6v15z"/><path d="M8 16h1M12 16h1M16 16h1"/>', holding: '<path d="M6 20V4h8v16M14 9h4v11M9 8h2M9 12h2M9 16h2"/><path d="M3.5 20h17"/>',
    ok: '<path d="M5 12.5 10 17l9-10"/>', geri: '<path d="M15 5 8 12l7 7"/>', ileri: '<path d="M9 5l7 7-7 7"/>', kapat: '<path d="M6 6l12 12M18 6 6 18"/>', indir: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    saat: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>', kaynak: '<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M9 10h6M9 14h6M9 18h4"/>', bilgi: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  var ikon = function (k, sz) { return '<svg class="ik" viewBox="0 0 24 24" width="' + (sz || 20) + '" height="' + (sz || 20) + '" aria-hidden="true">' + (IK[k] || '') + '</svg>'; };

  /* ---------- KPI ---------- */
  var kpi = function (L) { return '<div class="kpi">' + L.map(function (k) { return '<div class="kpi-k ' + (k[2] || '') + '"><span>' + X(k[0]) + '</span><b class="mono">' + k[1] + '</b>' + (k[3] ? '<small>' + X(k[3]) + '</small>' : '') + '</div>'; }).join('') + '</div>'; };
  /* ---------- çizgi/sütun grafik ----------
     o: { w, h, seri:[{ v:[...], renk, ad, alan }], sutun:[{ v, renk, ad }], cizgiY:[{ y, renk, ad }], x:[etiket], yfmt } */
  var grafik = function (o) {
    var w = o.w || 560, h = o.h || 220, L = 58, R = 12, T = 14, B = 26, vals = [];
    (o.seri || []).forEach(function (s) { vals = vals.concat(s.v); }); (o.sutun || []).forEach(function (s) { vals.push(s.v, 0); }); (o.cizgiY || []).forEach(function (c) { vals.push(c.y); });
    var mn = Math.min.apply(null, vals.concat([0])), mx = Math.max.apply(null, vals.concat([1]));
    var pay = (mx - mn) * 0.08 || 1; mn -= pay; mx += pay;
    var n = Math.max(1, (o.seri && o.seri[0] ? o.seri[0].v.length : (o.sutun || []).length)), xs = function (i) { return L + (n === 1 ? (w - L - R) / 2 : i / (n - 1) * (w - L - R)); }, ys = function (v) { return T + (1 - (v - mn) / (mx - mn)) * (h - T - B); };
    var yfmt = o.yfmt || function (v) { return P.bicim(Math.round(v), { ondalik: 0, birim: false }); };
    var g = '<svg class="grafik" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + X(o.al || 'grafik') + '">';
    for (var i = 0; i <= 4; i++) { var v = mn + (mx - mn) * i / 4, y = ys(v); g += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + y + '" y2="' + y + '" class="gr"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="gt">' + X(yfmt(v)) + '</text>'; }
    if (mn < 0 && mx > 0) g += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + ys(0) + '" y2="' + ys(0) + '" class="g0"/>';
    (o.x || []).forEach(function (t, i) { if (t !== '') g += '<text x="' + (o.sutun ? L + (i + 0.5) * (w - L - R) / o.x.length : xs(i)) + '" y="' + (h - 8) + '" text-anchor="middle" class="gt">' + X(t) + '</text>'; });
    (o.sutun || []).forEach(function (s, i) { var bw = (w - L - R) / o.sutun.length * 0.62, x = L + (i + 0.5) * (w - L - R) / o.sutun.length - bw / 2, y0 = ys(0), y1 = ys(s.v); g += '<rect class="gs" style="--d:' + (i * 0.05) + 's" x="' + x + '" y="' + Math.min(y0, y1) + '" width="' + bw + '" height="' + Math.max(1, Math.abs(y1 - y0)) + '" rx="3" fill="' + (s.renk || '#2F6FB0') + '"><title>' + X(s.ad || '') + '</title></rect>'; });
    (o.cizgiY || []).forEach(function (c) { var y = ys(c.y); g += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + y + '" y2="' + y + '" stroke="' + c.renk + '" stroke-dasharray="6 5" stroke-width="1.6"/><text x="' + (w - R - 4) + '" y="' + (y - 5) + '" text-anchor="end" class="gt" fill="' + c.renk + '">' + X(c.ad) + '</text>'; });
    (o.seri || []).forEach(function (s) {
      var d = s.v.map(function (v, i) { return (i ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(v).toFixed(1); }).join('');
      if (s.alan) g += '<path d="' + d + 'L' + xs(s.v.length - 1) + ' ' + ys(Math.max(mn, 0)) + 'L' + xs(0) + ' ' + ys(Math.max(mn, 0)) + 'Z" fill="' + s.renk + '" opacity=".12"/>';
      g += '<path class="gc" pathLength="1" d="' + d + '" fill="none" stroke="' + s.renk + '" stroke-width="' + (s.kalin || 2.6) + '" stroke-linejoin="round"' + (s.kesik ? ' stroke-dasharray="5 5"' : '') + '/>';
      (s.nokta || []).forEach(function (q) { g += '<circle cx="' + xs(q[0]) + '" cy="' + ys(s.v[q[0]]) + '" r="5" fill="' + (q[1] || s.renk) + '" stroke="#fff" stroke-width="2"/>'; });
    });
    return g + '</svg>';
  };
  /* ---------- ölçüt çubukları: doğruluk, süreç, gerekçe, risk ---------- */
  var OLCUT = [['dogruluk', 'Doğruluk'], ['surec', 'Süreç'], ['gerekce', 'Gerekçe'], ['risk', 'Risk farkındalığı']];
  var olcut = function (p) { return '<div class="olcut">' + OLCUT.map(function (o) { var v = Math.round((p[o[0]] || 0) * 100); return '<div><span>' + o[1] + '</span><i><b style="width:' + v + '%"></b></i><em class="mono">%' + v + '</em></div>'; }).join('') + '</div>'; };
  var adimlar = function (L, akt, tamam) { return '<ol class="adim">' + L.map(function (a, i) { var c = tamam[a.id] ? 'ok' : a.id === akt ? 'on' : a.kilit ? 'kilit' : ''; return '<li class="' + c + '"><button type="button" data-adim="' + a.id + '"' + (a.kilit && !tamam[a.id] ? ' disabled' : '') + '><i>' + (tamam[a.id] ? '✓' : i + 1) + '</i><span>' + X(a.ad) + '</span></button></li>'; }).join('') + '</ol>'; };
  /* ---------- hareket ---------- */
  var akit = function (el, to, fmt) { if (!el) return; fmt = fmt || function (v) { return String(Math.round(v)); }; var from = Number(el.getAttribute('data-v') || 0); el.setAttribute('data-v', to); if (RM) { el.textContent = fmt(to); return; } var t0 = performance.now(), d = 600; var st = function (t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); };
  var uc = function (a, b, html, sure) {
    return new Promise(function (bitti) {
      var r1 = a && a.getBoundingClientRect(), r2 = b && b.getBoundingClientRect(); if (RM || !r1 || !r2) { bitti(); return; }
      var e = D.createElement('div'); e.className = 'ucan'; e.innerHTML = html; D.body.appendChild(e);
      var x0 = r1.left + r1.width / 2, y0 = r1.top + r1.height / 2, x1 = r2.left + r2.width / 2, y1 = r2.top + r2.height / 2, t0 = performance.now(); sure = sure || 650;
      var st = function (t) { var u = Math.min(1, (t - t0) / sure), k = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; e.style.transform = 'translate(' + (x0 + (x1 - x0) * k) + 'px,' + (y0 + (y1 - y0) * k - 70 * 4 * u * (1 - u)) + 'px) translate(-50%,-50%)'; if (u < 1) requestAnimationFrame(st); else { e.remove(); bitti(); } };
      requestAnimationFrame(st);
    });
  };
  var toast = function (t) { var e = $('#toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2600); };
  /* ---------- izometrik ---------- */
  var ISO = { s: 22, ox: 0, oy: 0 }, C30 = Math.cos(Math.PI / 6);
  var iso = function (x, y, z) { return [ISO.ox + (x - y) * C30 * ISO.s, ISO.oy + (x + y) * 0.5 * ISO.s - (z || 0) * ISO.s]; };
  var pts = function (L) { return L.map(function (p) { var q = iso(p[0], p[1], p[2]); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
  var ton = function (hex, f) { var n = parseInt(hex.slice(1), 16), c = function (v) { return Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))); }; return '#' + ((1 << 24) + (c((n >> 16) & 255) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1); };
  var kutu = function (x, y, z, w, d, h, r, o) {
    o = o || {}; var st = ' stroke="#0D1838" stroke-width="' + (o.sw || 1.3) + '" stroke-linejoin="round"';
    return '<g' + (o.cls ? ' class="' + o.cls + '"' : '') + '><polygon points="' + pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]) + '" fill="' + (o.sol || ton(r, 0.88)) + '"' + st + '/>' +
      '<polygon points="' + pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]) + '" fill="' + (o.sag || ton(r, 0.72)) + '"' + st + '/>' +
      '<polygon points="' + pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]) + '" fill="' + r + '"' + st + '/>' + (o.ek || '') + '</g>';
  };
  var duz = function (x, y, z, w, d, r, st) { return '<polygon points="' + pts([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]]) + '" fill="' + r + '"' + (st ? ' stroke="#0D1838" stroke-width="1.3"' : '') + '/>'; };
  var kisi = function (x, y, renk, cls) { var p = iso(x, y, 0), k = ISO.s / 22; return '<g class="kisi ' + (cls || '') + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(' + k.toFixed(3) + ')"><ellipse rx="9" ry="4" fill="rgba(13,24,56,.18)"/><path d="M-6 -2V-22Q-6 -30 0 -30Q6 -30 6 -22V-2Z" fill="' + renk + '" stroke="#0D1838" stroke-width="1.5"/><circle cy="-37" r="6.5" fill="#F2C9A8" stroke="#0D1838" stroke-width="1.5"/><path d="M-6.5 -38Q-6 -45 0 -44.5Q6 -45 6.5 -38Q3 -41 -6.5 -38Z" fill="#3A2A20"/></g>'; };

  /* ---------- yevmiye fişi kurucu ----------
     satirlar: [{ b|a: kuruş }] (tutar ve yön verilir, hesabı öğrenci seçer); hesaplar: [kod...]; tamam(cevapSatirlar) */
  var fis = function (kap, satirlar, hesaplar, tamam) {
    var M = AXF.muhasebe, at = satirlar.map(function () { return null; }), sec = 0;
    var ciz = function () {
      kap.innerHTML = '<div class="fis"><div class="fis-bas"><span>Hesap</span><span>Borç</span><span>Alacak</span></div>' + satirlar.map(function (s, i) { return '<button type="button" class="fis-s' + (s.a ? ' al' : '') + (i === sec ? ' sec' : '') + '" data-fs="' + i + '"><span>' + (at[i] ? '<b class="mono">' + at[i] + '</b> ' + X(M.ad(at[i])) : '<em>hesap seç</em>') + '</span><span class="mono">' + (s.b ? tl(s.b, { birim: false }) : '') + '</span><span class="mono">' + (s.a ? tl(s.a, { birim: false }) : '') + '</span></button>'; }).join('') +
        '<div class="fis-top"><span>Toplam</span><span class="mono">' + tl(satirlar.reduce(function (a, s) { return a + (s.b || 0); }, 0), { birim: false }) + '</span><span class="mono">' + tl(satirlar.reduce(function (a, s) { return a + (s.a || 0); }, 0), { birim: false }) + '</span></div></div>' +
        '<div class="hesaplar">' + hesaplar.map(function (h) { return '<button type="button" class="hk" data-hk="' + h + '"><b class="mono">' + X(h) + '</b>' + X(M.ad(h)) + '</button>'; }).join('') + '</div>' +
        '<div class="dug"><button type="button" class="btn" data-fis-ok' + (at.indexOf(null) >= 0 ? ' disabled' : '') + '>Fişi kaydet</button></div>';
    };
    ciz();
    kap.addEventListener('click', function (e) {
      var r = e.target.closest('[data-fs]'), h = e.target.closest('[data-hk]');
      if (r) { sec = +r.getAttribute('data-fs'); ciz(); return; }
      if (h && sec != null) { var kod = h.getAttribute('data-hk'); at[sec] = /^\d+$/.test(kod) ? +kod : kod; var hedef = $('[data-fs="' + sec + '"]', kap); uc(h, hedef, '<span class="ucan-k mono">' + X(kod) + '</span>', 380); var n = at.indexOf(null); sec = n >= 0 ? n : sec; ciz(); return; }
      if (e.target.closest('[data-fis-ok]')) tamam(satirlar.map(function (s, i) { var o = { h: at[i] }; if (s.b) o.b = s.b; else o.a = s.a; return o; }));
    });
  };

  AXF.ui = { X: X, $: $, $$: $$, tl: tl, tl0: tl0, RM: RM, ikon: ikon, kpi: kpi, grafik: grafik, olcut: olcut, OLCUT: OLCUT, adimlar: adimlar, akit: akit, uc: uc, toast: toast, ISO: ISO, iso: iso, pts: pts, ton: ton, kutu: kutu, duz: duz, kisi: kisi, fis: fis };
})(window);
