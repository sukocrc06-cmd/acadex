/* ==========================================================================
   ACADEX FİNANS · KARİYER KULESİ PANOSU (js/acadex-kule.js + css/acadex-kule.css), 06.12.2026
   Finans panelinin başındaki kule: banka (K1) → KOBİ ve mali müşavirlik (K2) → holding (K3).
   - izometrik kule: her katın pencereleri o kattaki mesailerin en iyi karnelerine göre yanar,
     asansör sıradaki mesainin katında durur
   - unvan (stajyer → CFO) ve XP çubuğu, kat yüzdeleri, "sıradaki mesai" düğmesi
   Veri: lab'ın yazdığı localStorage 'acadex.kule.v1' → ozet (labs/kule/kl-app.js, bu tarayıcıda).
   Lab açıkken 'progress' mesajı gelir; pano tazelenir. Düğmeler js/acadex-finans.js ile açılır (data-finans-open="kule…").
   ========================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('finans-view'); if (!sec) return;
  var hero = sec.querySelector('[data-kule-hero]'); if (!hero) return;
  var W = window, lsafe = function (fn, fb) { try { return fn(); } catch (e) { return fb; } };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nf = function (v) { return String(Math.round(v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var oku = function () { return lsafe(function () { var o = JSON.parse(localStorage.getItem('acadex.kule.v1') || 'null'); return o && o.ozet ? o.ozet : null; }, null); };

  /* ---------- izometrik çizim ---------- */
  var S = 20, OX = 230, OY = 250, C30 = Math.cos(Math.PI / 6);
  var iso = function (x, y, z) { return [OX + (x - y) * C30 * S, OY + (x + y) * 0.5 * S - z * S]; };
  var pts = function (L) { return L.map(function (p) { var q = iso(p[0], p[1], p[2]); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
  var ton = function (hex, f) { var n = parseInt(hex.slice(1), 16), c = function (v) { return Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))); }; return '#' + ((1 << 24) + (c((n >> 16) & 255) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1); };
  var kutu = function (x, y, z, w, d, h, r, sol, sag) {
    var st = ' stroke="#0D1838" stroke-width="1.3" stroke-linejoin="round"';
    return '<polygon points="' + pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]) + '" fill="' + (sol || ton(r, 0.88)) + '"' + st + '/>' +
      '<polygon points="' + pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]) + '" fill="' + (sag || ton(r, 0.72)) + '"' + st + '/>' +
      '<polygon points="' + pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]) + '" fill="' + r + '"' + st + '/>';
  };
  var pencere = function (x, y, z, w, d, h, yuz, nx, nz, renk) {
    var g = '';
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
      var a0 = (i + 0.2) / nx, a1 = (i + 0.8) / nx, b0 = z + (j + 0.24) / nz * h, b1 = z + (j + 0.76) / nz * h, P;
      P = yuz === 'sol' ? [[x + a0 * w, y + d, b0], [x + a1 * w, y + d, b0], [x + a1 * w, y + d, b1], [x + a0 * w, y + d, b1]] : [[x + w, y + a0 * d, b0], [x + w, y + a1 * d, b0], [x + w, y + a1 * d, b1], [x + w, y + a0 * d, b1]];
      g += '<polygon class="axk-pn" style="--i:' + (i + j * nx) + '" points="' + pts(P) + '" fill="' + renk(i, j) + '"/>';
    }
    return g;
  };
  var KAT = [['banka', 'BANKA', '#E9F1FA', '#2F6FB0', 3.1], ['kobi', 'KOBİ', '#F6E7CF', '#D9932B', 2.9], ['holding', 'HOLDİNG', '#3B2F63', '#BBA9EE', 3.3]];
  var kule = function (oz) {
    var W0 = 7, D0 = 6, z = 0.5, g = '';
    g += '<defs><linearGradient id="axk-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD9F2"/><stop offset="1" stop-color="#F4EFE6"/></linearGradient><linearGradient id="axk-cam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EAF4FF"/><stop offset="1" stop-color="#A6C9E8"/></linearGradient></defs>';
    g += '<rect width="460" height="440" fill="url(#axk-g)"/>';
    g += '<g class="axk-bulut"><ellipse cx="70" cy="60" rx="36" ry="11" fill="#fff" opacity=".85"/><ellipse cx="92" cy="54" rx="22" ry="10" fill="#fff" opacity=".85"/></g><g class="axk-bulut b2"><ellipse cx="390" cy="44" rx="40" ry="12" fill="#fff" opacity=".8"/></g>';
    g += '<g opacity=".5">' + [[14, 220, 38, 200], [58, 250, 30, 170], [380, 230, 40, 190], [424, 260, 30, 160]].map(function (b) { return '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="#9FB8D3"/>'; }).join('') + '</g>';
    g += '<polygon points="' + pts([[-2.5, -2.5, 0], [W0 + 2.5, -2.5, 0], [W0 + 2.5, D0 + 2.5, 0], [-2.5, D0 + 2.5, 0]]) + '" fill="#E6E1D6" stroke="#0D1838" stroke-width="1.3"/>';
    g += kutu(-0.3, -0.3, 0, W0 + 0.6, D0 + 0.6, z, '#CFC8BA');
    var zk = z, mesaiKat = oz && oz.mesai ? oz.mesai.id.split('.')[0] : 'banka', hedefZ = z;
    KAT.forEach(function (K) {
      var y = oz ? (oz.kat[K[0]] || 0) : 0, on = Math.round(y / 10), h = K[4], hol = K[0] === 'holding';
      if (K[0] === mesaiKat) hedefZ = zk;
      var isik = function (i, j) { var n = i + j * 5; return n < on ? (hol ? '#FFE59A' : '#FFF1B8') : (hol ? '#5B4E8E' : 'url(#axk-cam)'); };
      g += '<g class="axk-kat" data-finans-open="kule-' + K[0] + '" data-lm-skip role="button" tabindex="0" aria-label="' + esc(K[1]) + ' katını aç, %' + y + '">' +
        kutu(0, 0, zk, W0, D0, h, K[2], ton(K[2], hol ? 1.15 : 0.95), ton(K[2], hol ? 1.0 : 0.82)) +
        pencere(0, 0, zk + 0.3, W0, D0, h - 0.8, 'sol', 5, 2, isik) + pencere(0, 0, zk + 0.3, W0, D0, h - 0.8, 'sag', 4, 2, isik) +
        kutu(-0.12, -0.12, zk + h - 0.3, W0 + 0.24, D0 + 0.24, 0.3, K[3]) + '</g>';
      var t = iso(W0 * 0.5, D0, zk + h - 0.15);
      g += '<text class="axk-tab" transform="translate(' + t[0].toFixed(1) + ' ' + t[1].toFixed(1) + ') skewY(30)" x="0" y="4" text-anchor="middle" fill="' + (hol ? '#fff' : '#0D1838') + '">' + K[1] + '</text>';
      if (K[0] === 'banka') g += kutu(W0 * 0.4, D0 - 0.02, zk, 1.4, 0.45, 1.5, '#0D1838', null, null);
      zk += h;
    });
    var c = iso(3.2, 2.9, zk + 0.02), a = iso(W0 - 0.8, 0.8, zk), a2 = iso(W0 - 0.8, 0.8, zk + 2.6);
    g += '<polygon points="' + pts([[1.4, 1.2, zk + 0.01], [5, 1.2, zk + 0.01], [5, 4.6, zk + 0.01], [1.4, 4.6, zk + 0.01]]) + '" fill="#4A3D78"/><ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="28" ry="16" fill="none" stroke="#F2C230" stroke-width="2.2"/>';
    g += '<path d="M' + a[0] + ' ' + a[1] + 'L' + a2[0] + ' ' + a2[1] + '" stroke="#0D1838" stroke-width="2.2"/><circle class="axk-anten" cx="' + a2[0] + '" cy="' + a2[1] + '" r="3" fill="#C8553D"/>';
    var ax = W0 + 0.02, ay = D0 * 0.62;
    g += '<polygon points="' + pts([[ax, ay, 0.1], [ax, ay + 1.1, 0.1], [ax, ay + 1.1, zk], [ax, ay, zk]]) + '" fill="rgba(180,215,245,.45)" stroke="#0D1838" stroke-width="1.1"/>';
    var k1 = iso(ax, ay + 0.1, hedefZ + 1.3), k0 = iso(ax, ay + 0.1, z + 1.3);
    g += '<g transform="translate(' + k1[0].toFixed(1) + ' ' + k1[1].toFixed(1) + ')"><g class="axk-kabin" style="--y0:' + (k0[1] - k1[1]).toFixed(1) + 'px"><polygon points="0,0 18,-10.4 18,10.6 0,21" fill="#F2C230" stroke="#0D1838" stroke-width="1.2"/></g></g>';
    return '<svg viewBox="0 0 460 440" role="img" aria-label="Kariyer kulesi: banka, KOBİ ve holding katları">' + g + '</svg>';
  };

  var boya = function () {
    var oz = oku();
    var k = hero.querySelector('[data-axk-kule]'); if (k) k.innerHTML = kule(oz);
    var u = hero.querySelector('[data-axk-unvan]');
    if (u) {
      var xp = oz ? oz.xp : 0, ad = oz ? oz.unvan : 'Stajyer', sira = oz ? oz.sira : 1, nx = oz ? oz.sonraki : { ad: 'Yönetici adayı (MT)', xp: 250 }, alt = oz ? oz.alt || 0 : 0;
      var oran = nx ? Math.max(0, Math.min(1, (xp - alt) / Math.max(1, nx.xp - alt))) : 1;
      u.innerHTML = '<span class="axk-rozet" aria-hidden="true">' + sira + '</span><span class="axk-ub"><small>unvanın</small><b class="disp">' + esc(ad) + '</b><span class="axk-bar"><i style="width:' + (oran * 100).toFixed(1) + '%"></i></span><small class="mono">' + nf(xp) + ' XP' + (nx ? ' · ' + esc(nx.ad) + ' için ' + nf(nx.xp - xp) + ' XP' : ' · zirvedesin') + '</small></span>';
    }
    ['banka', 'kobi', 'holding'].forEach(function (kat) { var e = hero.querySelector('[data-axk-kat="' + kat + '"]'); if (e) { var y = oz ? oz.kat[kat] || 0 : 0; e.style.setProperty('--p', y); e.querySelector('[data-axk-y]').textContent = '%' + y; } });
    var m = hero.querySelector('[data-axk-mesai]');
    if (m) { var ms = oz && oz.mesai ? oz.mesai : { id: 'banka.gise', ad: 'Gişe ve kasa', kat: 'Banka şubesi' }; m.setAttribute('data-finans-open', 'kule-' + ms.id); m.querySelector('[data-axk-ma]').textContent = ms.ad; m.querySelector('[data-axk-mk]').textContent = ms.kat; }
  };
  boya();
  hero.addEventListener('keydown', function (e) { var g = e.target.closest && e.target.closest('g[data-finans-open]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  W.addEventListener('message', function (e) { var d = e.data; if (e.origin === location.origin && d && d.src === 'axlab' && d.lab === 'kule' && d.type === 'progress') { clearTimeout(boya.t); boya.t = setTimeout(boya, 200); } });
  W.addEventListener('storage', function (e) { if (e.key === 'acadex.kule.v1') boya(); });
  W.axKuleBoya = boya;
})();
