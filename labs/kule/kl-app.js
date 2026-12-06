/* ==========================================================================
   ACADEX FİNANS · KARİYER KULESİ · çekirdek (labs/kule/kl-app.js), 06.12.2026
   Üç katlı kule: Banka (zemin) → KOBİ ve mali müşavirlik (orta) → Holding (tepe).
   Görünümler (#hash): kule · <kat> · <kat>/<görev>
   Görevler kendini KL.gorev(kat, {k, ad, ...}) ile kaydeder (kl-banka.js, kl-kobi.js, kl-holding.js).
   İzometrik çizim (KL.iso), uçan belge/para animasyonu (KL.uc), karne + XP + unvan,
   bölüme göre önerilen yol ve Acadex köprüsü (?hub=1, postMessage 'axlab').
   Kayıt: localStorage 'acadex.kule.v1' (bu tarayıcıda; ağ isteği yok). Bütün kişi, şirket ve oranlar kurgusaldır.
   ========================================================================== */
(function () {
  'use strict';
  var D = document, W = window;
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RM = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var KEY = 'acadex.kule.v1';
  var lsafe = function (fn, fb) { try { return fn(); } catch (e) { return fb; } };
  var oku = function () { return lsafe(function () { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.g ? o : { g: {}, bolum: null, ilk: Date.now() }; }, { g: {}, bolum: null }); };
  /* özet: Acadex Finans paneli (js/acadex-kule.js) kulenin pencerelerini ve sıradaki mesaiyi buradan okur */
  var ozetle = function (o) {
    if (!KL.GOREV || !KL.GOREV.banka.length) return;
    var xp = xpHesap(o), U = unvanOf(xp), nx = sonraki(o), g = gorevBul(nx);
    o.ozet = { xp: xp, unvan: U.u.ad, sira: UNVAN.indexOf(U.u) + 1, sonraki: U.n ? { ad: U.n.ad, xp: U.n.xp } : null, alt: U.u.xp,
      kat: { banka: Math.round(katYuzde(o, 'banka')), kobi: Math.round(katYuzde(o, 'kobi')), holding: Math.round(katYuzde(o, 'holding')) },
      mesai: g ? { id: nx, ad: g.ad, kat: KATLAR[nx.split('.')[0]].ad } : null, at: Date.now() };
  };
  var yaz = function (o) { lsafe(function () { ozetle(o); localStorage.setItem(KEY, JSON.stringify(o)); }); post({ type: 'progress' }); };

  /* ---------------- sayı biçimi ---------------- */
  var nf = function (v, n) {
    if (v == null || !isFinite(v)) return '—';
    n = n == null ? 0 : n;
    var s = Math.abs(v).toFixed(n).split('.'), i = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 && Number(Math.abs(v).toFixed(n)) !== 0 ? '−' : '') + i + (s[1] ? ',' + s[1] : '');
  };
  var tl = function (v, n) { return nf(v, n) + ' ₺'; };
  var yuzde = function (v, n) { return v == null || !isFinite(v) ? '—' : '%' + nf(v * 100, n == null ? 1 : n); };
  var sayi = function (s) {
    if (typeof s === 'number') return s;
    s = String(s == null ? '' : s).trim().replace(/\s|TL|₺|%/g, '');
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var v = parseFloat(s.replace('−', '-')); return isFinite(v) ? v : NaN;
  };
  var yakin = function (a, b, tol) { return isFinite(a) && Math.abs(a - b) <= Math.max(tol == null ? 0.01 : tol, Math.abs(b) * 0.005); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var tam = function (a, b) { return Math.floor(rnd(a, b + 1)); };
  var sec = function (L) { return L[Math.floor(Math.random() * L.length)]; };
  var karistir = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var yuvarla = function (v, adim) { return Math.round(v / adim) * adim; };
  var toast = function (t) { var el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2600); };
  var live = function (t) { var el = $('#live'); if (el) el.textContent = t; };

  /* ---------------- izometrik çizim ----------------
     Dünya: x sağa-öne, y sola-öne, z yukarı (birim). Ekran: iso(x,y,z) → [sx, sy]. */
  var ISO = { s: 22, ox: 0, oy: 0 };
  var C30 = Math.cos(Math.PI / 6), S30 = 0.5;
  var iso = function (x, y, z, s) { s = s || ISO.s; return [ISO.ox + (x - y) * C30 * s, ISO.oy + (x + y) * S30 * s - (z || 0) * s]; };
  var pts = function (L, s) { return L.map(function (p) { var q = iso(p[0], p[1], p[2], s); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
  var koyu = function (hex, f) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; f = f == null ? 0.8 : f; var c = function (v) { return Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))); }; return '#' + ((1 << 24) + (c(r) << 16) + (c(g) << 8) + c(b)).toString(16).slice(1); };
  /* kutu: (x,y,z) köşe, w (x yönü), d (y yönü), h; renk tek ton: üst açık, sol orta, sağ koyu */
  var kutu = function (x, y, z, w, d, h, renk, o) {
    o = o || {}; var s = o.s, st = o.cizgi === false ? '' : ' stroke="' + (o.st || '#0D1838') + '" stroke-width="' + (o.sw || 1.4) + '" stroke-linejoin="round"';
    var ust = [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]];
    var sol = [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]];
    var sag = [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]];
    return '<g' + (o.cls ? ' class="' + o.cls + '"' : '') + (o.data ? ' ' + o.data : '') + '>' +
      '<polygon points="' + pts(sol, s) + '" fill="' + (o.sol || koyu(renk, 0.86)) + '"' + st + '/>' +
      '<polygon points="' + pts(sag, s) + '" fill="' + (o.sag || koyu(renk, 0.7)) + '"' + st + '/>' +
      '<polygon points="' + pts(ust, s) + '" fill="' + (o.ust || renk) + '"' + st + '/>' + (o.ek || '') + '</g>';
  };
  /* yüz üstüne pencere ızgarası: yüz = 'sol' (y+d yüzü, x boyunca) ya da 'sag' (x+w yüzü, y boyunca) */
  var pencere = function (x, y, z, w, d, h, yuz, nx, nz, renk, o) {
    o = o || {}; var g = '', s = o.s, px = 0.18, pz = 0.22;
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
      var a0 = (i + px) / nx, a1 = (i + 1 - px) / nx, b0 = z + (j + pz) / nz * h, b1 = z + (j + 1 - pz) / nz * h, P;
      if (yuz === 'sol') P = [[x + a0 * w, y + d, b0], [x + a1 * w, y + d, b0], [x + a1 * w, y + d, b1], [x + a0 * w, y + d, b1]];
      else P = [[x + w, y + a0 * d, b0], [x + w, y + a1 * d, b0], [x + w, y + a1 * d, b1], [x + w, y + a0 * d, b1]];
      var c = typeof renk === 'function' ? renk(i, j) : renk;
      g += '<polygon class="pn" style="--i:' + (i + j * nx) + '" points="' + pts(P, s) + '" fill="' + c + '"/>';
    }
    return g;
  };
  /* düz döşeme / kâğıt (z yüksekliğinde paralelkenar) */
  var duz = function (x, y, z, w, d, renk, o) { o = o || {}; return '<polygon' + (o.cls ? ' class="' + o.cls + '"' : '') + ' points="' + pts([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], o.s) + '" fill="' + renk + '"' + (o.st ? ' stroke="' + o.st + '" stroke-width="' + (o.sw || 1) + '"' : '') + '/>'; };
  /* silindir (para istifi, kişi gövdesi): taban merkezi (x,y,z), yarıçap r (birim), yükseklik h */
  var silindir = function (x, y, z, r, h, renk, o) {
    o = o || {}; var s = o.s || ISO.s, a = iso(x, y, z, s), b = iso(x, y, z + h, s), rx = r * s * C30 * 1.15, ry = rx * 0.58;
    return '<g' + (o.cls ? ' class="' + o.cls + '"' : '') + '><path d="M' + (a[0] - rx) + ' ' + a[1] + 'V' + b[1] + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (a[0] + rx) + ' ' + b[1] + 'V' + a[1] + 'A' + rx + ' ' + ry + ' 0 0 1 ' + (a[0] - rx) + ' ' + a[1] + 'Z" fill="' + koyu(renk, 0.78) + '" stroke="#0D1838" stroke-width="1.2"/>' +
      '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="' + rx + '" ry="' + ry + '" fill="' + renk + '" stroke="#0D1838" stroke-width="1.2"/></g>';
  };
  /* izometrik insan: (x,y) zemin, renk ceket, yön */
  var insan = function (x, y, renk, o) {
    o = o || {}; var s = o.s || ISO.s, p = iso(x, y, 0, s), k = s / 22;
    return '<g class="ins' + (o.cls ? ' ' + o.cls : '') + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(' + k.toFixed(3) + ')"' + (o.data ? ' ' + o.data : '') + '>' +
      '<ellipse cx="0" cy="0" rx="9" ry="4" fill="rgba(13,24,56,.18)"/>' +
      '<path d="M-6 -2V-22Q-6 -30 0 -30Q6 -30 6 -22V-2Z" fill="' + renk + '" stroke="#0D1838" stroke-width="1.5"/>' +
      '<circle cx="0" cy="-37" r="6.5" fill="' + (o.ten || '#F2C9A8') + '" stroke="#0D1838" stroke-width="1.5"/>' +
      (o.sac !== false ? '<path d="M-6.5 -38Q-6 -45 0 -44.5Q6 -45 6.5 -38Q3 -41 -6.5 -38Z" fill="' + (o.sacR || '#3A2A20') + '"/>' : '') + (o.ek || '') + '</g>';
  };

  /* ---------------- uçan nesne: kaynaktan hedefe (DOM, ekran koordinatı) ---------------- */
  var uc = function (kaynak, hedef, html, o) {
    o = o || {};
    return new Promise(function (bitti) {
      var a = kaynak.getBoundingClientRect ? kaynak.getBoundingClientRect() : kaynak, b = hedef.getBoundingClientRect ? hedef.getBoundingClientRect() : hedef;
      if (RM || !a || !b) { bitti(); return; }
      var el = D.createElement('div'); el.className = 'ucan ' + (o.cls || ''); el.innerHTML = html; D.body.appendChild(el);
      var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, t0 = performance.now(), sure = o.sure || 650, tepe = o.tepe == null ? -80 : o.tepe;
      var adim = function (t) {
        var u = Math.min(1, (t - t0) / sure), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        var x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e + tepe * 4 * u * (1 - u);
        el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) rotate(' + ((o.don || 0) * u) + 'deg) scale(' + (1 - 0.25 * u) + ')';
        if (u < 1) requestAnimationFrame(adim); else { el.remove(); bitti(); }
      };
      requestAnimationFrame(adim);
    });
  };
  /* sayı akışı */
  var akit = function (el, to, fmt) {
    if (!el) return; fmt = fmt || nf; var from = Number(el.getAttribute('data-v') || 0); el.setAttribute('data-v', to);
    if (RM || !isFinite(from) || !isFinite(to)) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), d = 520;
    var step = function (t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  var bekle = function (ms) { return new Promise(function (r) { setTimeout(r, RM ? 0 : ms); }); };

  /* ---------------- maskot: Hesi (hesap makinesi), Acadex Finans'ın tanıdık yüzü ---------------- */
  var hesi = function (sz, ekran) {
    return '<svg class="hesi" width="' + (sz || 56) + '" height="' + (sz || 56) + '" viewBox="0 0 64 64" aria-hidden="true">' +
      '<rect x="12" y="4" width="40" height="56" rx="8" fill="#B5D4F4" stroke="#0D1838" stroke-width="2.6"/>' +
      '<rect x="17" y="9" width="30" height="13" rx="2.5" fill="#0D2440"/><text x="44" y="19.5" font-family="JetBrains Mono,monospace" font-size="8.5" fill="#7FE0C2" text-anchor="end">' + X(ekran || '₺') + '</text>' +
      '<g class="eye"><circle cx="25" cy="30" r="2.6" fill="#0D1838"/><circle cx="39" cy="30" r="2.6" fill="#0D1838"/></g>' +
      '<path d="M26 37 Q32 41 38 37" stroke="#0D1838" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<g fill="#2F6FB0"><rect x="18" y="44" width="7" height="5" rx="1.5"/><rect x="28.5" y="44" width="7" height="5" rx="1.5"/><rect x="39" y="44" width="7" height="5" rx="1.5" fill="#C8553D"/>' +
      '<rect x="18" y="51" width="7" height="5" rx="1.5"/><rect x="28.5" y="51" width="7" height="5" rx="1.5"/><rect x="39" y="51" width="7" height="5" rx="1.5" fill="#E0A526"/></g>' +
      '<path d="M8 22 Q2 30 10 34" stroke="#0D1838" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<path class="arm" d="M52 34 l7 -6" stroke="#0D1838" stroke-width="2.6" stroke-linecap="round"/><circle class="arm" cx="59.5" cy="27.5" r="2.6" fill="#B5D4F4" stroke="#0D1838" stroke-width="2"/></svg>';
  };

  /* ---------------- kariyer: unvanlar ve bölümler ---------------- */
  var UNVAN = [
    { xp: 0, ad: 'Stajyer', k: 'stj' }, { xp: 250, ad: 'Yönetici adayı (MT)', k: 'mt' }, { xp: 700, ad: 'Uzman yardımcısı', k: 'uy' },
    { xp: 1250, ad: 'Uzman', k: 'uz' }, { xp: 1950, ad: 'Müdür', k: 'md' }, { xp: 2750, ad: 'Direktör', k: 'dr' }, { xp: 3450, ad: 'CFO', k: 'cfo' }
  ];
  var BOLUM = {
    bankacilik: { ad: 'Bankacılık ve Finans', yol: ['banka.gise', 'banka.bireysel', 'banka.kobi', 'banka.hazine', 'banka.teftis', 'holding.kur'] },
    iktisat: { ad: 'İktisat', yol: ['banka.hazine', 'banka.bireysel', 'kobi.nakit', 'holding.sermaye', 'holding.kur', 'banka.kobi'] },
    isletme: { ad: 'İşletme', yol: ['kobi.maliyet', 'kobi.nakit', 'banka.kobi', 'holding.sermaye', 'holding.yk', 'kobi.fatura'] },
    muhasebe: { ad: 'Muhasebe ve Finansman', yol: ['kobi.fatura', 'kobi.kdv', 'kobi.bordro', 'holding.konsol', 'holding.grup', 'banka.kobi'] },
    maliye: { ad: 'Maliye', yol: ['kobi.kdv', 'kobi.bordro', 'kobi.fatura', 'banka.teftis', 'holding.yk', 'banka.hazine'] },
    uti: { ad: 'Uluslararası Ticaret ve İşletmecilik', yol: ['holding.kur', 'banka.gise', 'kobi.nakit', 'banka.kobi', 'holding.sermaye', 'kobi.maliyet'] },
    diger: { ad: 'Diğer bölümler', yol: ['banka.gise', 'kobi.fatura', 'banka.bireysel', 'kobi.nakit', 'holding.grup', 'holding.yk'] }
  };
  var KATLAR = {
    banka: { ad: 'Banka şubesi', kisa: 'Banka', renk: '#2F6FB0', acik: '#DCEBF8', z: 0, alt: 'gişeden genel müdürlüğe: kasa, kredi, hazine, teftiş' },
    kobi: { ad: 'KOBİ ve mali müşavirlik', kisa: 'KOBİ', renk: '#D9932B', acik: '#FBEFD9', z: 1, alt: 'fatura, defter, beyanname, maaş günü, maliyet' },
    holding: { ad: 'Holding finans koordinatörlüğü', kisa: 'Holding', renk: '#6B4FB3', acik: '#ECE6F8', z: 2, alt: 'grup şeması, konsolidasyon, sermaye, kur riski, yönetim kurulu' }
  };
  var GOREV = { banka: [], kobi: [], holding: [] };
  var gorevBul = function (id) { var p = String(id).split('.'); return (GOREV[p[0]] || []).filter(function (g) { return g.k === p[1]; })[0] || null; };
  var xpHesap = function (o) {
    var t = 0; Object.keys(o.g).forEach(function (id) { var g = gorevBul(id), r = o.g[id]; if (g && r && r.best != null) t += Math.round(r.best * (g.xp || 1) * 2); }); return t;
  };
  var unvanOf = function (xp) { var u = UNVAN[0], n = null; UNVAN.forEach(function (x, i) { if (xp >= x.xp) { u = x; n = UNVAN[i + 1] || null; } }); return { u: u, n: n }; };
  var katYuzde = function (o, kat) { var L = GOREV[kat]; if (!L.length) return 0; return L.reduce(function (a, g) { var r = o.g[kat + '.' + g.k]; return a + (r && r.best != null ? r.best : 0); }, 0) / L.length; };

  /* ---------------- karne ---------------- */
  var karneHtml = function (p, title, items, note) {
    var c = p >= 85 ? 'var(--ok)' : p >= 60 ? 'var(--warn)' : 'var(--bad)';
    var lbl = p >= 85 ? 'ONAYLANDI' : p >= 60 ? 'GELİŞİYOR' : 'TEKRAR';
    return '<div class="karne"><div class="stamp" style="color:' + c + '"><b>%' + Math.round(p) + '</b><small>' + lbl + '</small></div>' +
      '<h3>' + X(title) + '</h3><ul>' + (items || []).map(function (it) { return '<li class="' + (it[0] ? 'ok' : 'no') + '">' + it[1] + '</li>'; }).join('') + '</ul>' +
      (note ? '<p class="not">' + note + '</p>' : '') + '</div>';
  };

  /* ================= GÖRÜNÜMLER ================= */
  var KL = W.KL = W.KL || {};
  var gorunum = null, aktif = null, aktifKat = null;
  var ana = function () { return $('#ana'); };

  /* ---------- kule: büyük izometrik bina ---------- */
  var KULE = { w: 7, d: 6, kat: [3.4, 3.2, 3.6], taban: 0.6 };
  var kuleSvg = function (o, secili) {
    var s = 29, g = '', W0 = KULE.w, D0 = KULE.d, z = KULE.taban, en = 640, boy = 700;
    ISO.ox = en / 2 - 4; ISO.oy = 356;
    var arka = '<defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD9F2"/><stop offset=".65" stop-color="#EAF3FB"/><stop offset="1" stop-color="#F7F2EA"/></linearGradient>' +
      '<linearGradient id="cam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9F4FF"/><stop offset="1" stop-color="#9CC3E6"/></linearGradient></defs>' +
      '<rect width="' + en + '" height="' + boy + '" fill="url(#gk)"/>' +
      '<g class="bulut b1"><ellipse cx="90" cy="90" rx="46" ry="14" fill="#fff" opacity=".85"/><ellipse cx="118" cy="82" rx="28" ry="12" fill="#fff" opacity=".85"/></g>' +
      '<g class="bulut b2"><ellipse cx="520" cy="60" rx="54" ry="15" fill="#fff" opacity=".8"/><ellipse cx="490" cy="52" rx="26" ry="11" fill="#fff" opacity=".8"/></g>';
    /* arka şehir silueti */
    var sil = '<g class="sehir" opacity=".55">';
    [[20, 300, 50, 220], [74, 330, 40, 190], [118, 280, 56, 240], [470, 310, 46, 210], [520, 270, 60, 250], [584, 320, 44, 200]].forEach(function (b) { sil += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="#9FB8D3"/>'; for (var i = 0; i < 6; i++) sil += '<rect x="' + (b[0] + 8) + '" y="' + (b[1] + 14 + i * 26) + '" width="' + (b[2] - 16) + '" height="6" fill="#C9DAEC"/>'; });
    sil += '</g>';
    /* zemin plaza */
    var zem = duz(-3, -3, 0, W0 + 6, D0 + 6, '#E6E1D6', { s: s, st: '#0D1838', sw: 1.4 }) + duz(-3, D0 + 1.2, 0.01, W0 + 6, 1.1, '#D3CEC2', { s: s });
    for (var i = -2; i < W0 + 3; i += 2) zem += duz(i, -2.6, 0.02, 1.2, 0.5, '#CFC9BB', { s: s });
    /* ağaçlar ve yürüyen insanlar */
    var agac = function (x, y) { var p = iso(x, y, 0, s); return '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><rect x="-2" y="-16" width="4" height="16" fill="#6B4A2E"/><circle cx="0" cy="-26" r="13" fill="#5FA36E" stroke="#0D1838" stroke-width="1.3"/><circle cx="-5" cy="-30" r="5" fill="#7DBF89"/></g>'; };
    zem += agac(-2.2, 1) + agac(-2.2, 4.4) + agac(W0 + 1.6, -2.2) + agac(2.5, -2.4);
    var kisiler = '<g class="yaya">' + insan(-1.2, 2.4, '#C8553D', { s: s, cls: 'y1' }) + insan(W0 + 1, 3, '#1F8A7A', { s: s, cls: 'y2' }) + insan(3.6, D0 + 1.8, '#6B4FB3', { s: s, cls: 'y3' }) + '</g>';
    /* katlar */
    var bina = '', zk = z;
    bina += kutu(-0.3, -0.3, 0, W0 + 0.6, D0 + 0.6, z, '#CFC8BA', { s: s });
    ['banka', 'kobi', 'holding'].forEach(function (k, i) {
      var K = KATLAR[k], h = KULE.kat[i], yp = katYuzde(o, k), on = Math.round(yp / 100 * 10);
      var duvar = k === 'banka' ? '#E9F1FA' : k === 'kobi' ? '#F6E7CF' : '#3B2F63', pr = k === 'holding' ? '#BBA9EE' : K.renk;
      var isik = function (ii, jj) { var n = ii + jj * 5; return n < on ? (k === 'holding' ? '#FFE59A' : '#FFF1B8') : (k === 'holding' ? '#5B4E8E' : 'url(#cam)'); };
      bina += '<g class="kat kat-' + k + (secili === k ? ' sec' : '') + '" data-kat="' + k + '" tabindex="0" role="button" aria-label="' + X(K.ad) + ' katı, %' + Math.round(yp) + '">' +
        kutu(0, 0, zk, W0, D0, h, duvar, { s: s, sol: koyu(duvar, k === 'holding' ? 1.15 : 0.95), sag: koyu(duvar, k === 'holding' ? 1.0 : 0.82) }) +
        pencere(0, 0, zk + 0.35, W0, D0, h - 0.9, 'sol', 5, 2, isik, { s: s }) + pencere(0, 0, zk + 0.35, W0, D0, h - 0.9, 'sag', 4, 2, isik, { s: s }) +
        kutu(-0.12, -0.12, zk + h - 0.32, W0 + 0.24, D0 + 0.24, 0.32, pr, { s: s }) +
        '</g>';
      /* kat tabelası */
      var tp = iso(W0 * 0.5, D0, zk + h - 0.16, s);
      bina += '<g class="tabela" transform="translate(' + tp[0] + ' ' + tp[1] + ') skewY(30)"><text x="0" y="5" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="12" fill="' + (k === 'holding' ? '#fff' : '#0D1838') + '">' + X(K.kisa.toUpperCase()) + '</text></g>';
      /* süs: banka girişi, KOBİ tenteleri, holding helipad */
      if (k === 'banka') {
        bina += kutu(W0 * 0.38, D0 - 0.02, zk, 1.6, 0.5, 1.7, '#0D1838', { s: s, ust: '#24345C' }) + duz(W0 * 0.38 + 0.15, D0 + 0.5, zk + 0.02, 1.3, 0.8, '#C8553D', { s: s });
        var atm = iso(W0, D0 * 0.25, zk + 0.5, s); bina += '<g transform="translate(' + atm[0] + ' ' + atm[1] + ') skewY(-30)"><rect x="2" y="-18" width="16" height="22" rx="2" fill="#2F6FB0" stroke="#0D1838" stroke-width="1.2"/><rect x="5" y="-14" width="10" height="6" fill="#7FE0C2"/></g>';
      }
      if (k === 'kobi') for (var t = 0; t < 4; t++) bina += '<polygon points="' + pts([[0.35 + t * 1.7, D0, zk + 1.45], [1.55 + t * 1.7, D0, zk + 1.45], [1.55 + t * 1.7, D0 + 0.6, zk + 1.1], [0.35 + t * 1.7, D0 + 0.6, zk + 1.1]], s) + '" fill="' + (t % 2 ? '#C8553D' : '#E0A526') + '" stroke="#0D1838" stroke-width="1.2"/>';
      zk += h;
    });
    /* çatı: anten, bayrak, helipad */
    var cat = duz(1.4, 1.2, zk + 0.01, 3.6, 3.4, '#4A3D78', { s: s }) + '<g>' + (function () { var c = iso(3.2, 2.9, zk + 0.02, s); return '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="34" ry="19" fill="none" stroke="#F2C230" stroke-width="2.5"/><text x="' + (c[0] - 5) + '" y="' + (c[1] + 5) + '" font-family="Bricolage Grotesque" font-weight="800" font-size="14" fill="#F2C230">H</text>'; })() + '</g>';
    var an = iso(W0 - 0.8, 0.8, zk, s), an2 = iso(W0 - 0.8, 0.8, zk + 3, s);
    cat += '<path d="M' + an[0] + ' ' + an[1] + 'L' + an2[0] + ' ' + an2[1] + '" stroke="#0D1838" stroke-width="2.5"/><circle class="anten" cx="' + an2[0] + '" cy="' + an2[1] + '" r="3.5" fill="#C8553D"/>';
    /* asansör: cam kuyu ve kabin (oyuncunun bulunduğu kat) */
    var ax = W0 + 0.02, ay = D0 * 0.62, top = z + KULE.kat[0] + KULE.kat[1] + KULE.kat[2];
    var kuyu = '<polygon points="' + pts([[ax, ay, 0.1], [ax, ay + 1.2, 0.1], [ax, ay + 1.2, top], [ax, ay, top]], s) + '" fill="rgba(180,215,245,.45)" stroke="#0D1838" stroke-width="1.2"/>';
    var hedefZ = z + (secili === 'kobi' ? KULE.kat[0] : secili === 'holding' ? KULE.kat[0] + KULE.kat[1] : 0) + 0.3;
    var kab = iso(ax, ay + 0.1, hedefZ + 1.2, s), kab0 = iso(ax, ay + 0.1, z + 1.5, s);
    var kabin = '<g class="asansor" style="--y0:' + (kab0[1] - kab[1]).toFixed(1) + 'px" transform="translate(' + kab[0].toFixed(1) + ' ' + kab[1].toFixed(1) + ')"><g class="kab"><polygon points="0,0 22,-12.7 22,13 0,25.7" fill="#F2C230" stroke="#0D1838" stroke-width="1.3"/>' + '<circle cx="11" cy="4" r="3.2" fill="#0D1838"/></g></g>';
    g = arka + sil + zem + bina + cat + kuyu + kabin + kisiler;
    return '<svg class="kule-svg" viewBox="0 0 ' + en + ' ' + boy + '" role="img" aria-label="Kariyer kulesi: banka, KOBİ ve holding katları">' + g + '</svg>';
  };

  var unvanKart = function (o) {
    var xp = xpHesap(o), U = unvanOf(xp), oran = U.n ? (xp - U.u.xp) / (U.n.xp - U.u.xp) : 1;
    return '<div class="unvan"><div class="un-rozet un-' + U.u.k + '" aria-hidden="true">' + (UNVAN.indexOf(U.u) + 1) + '</div><div class="un-b"><small>unvanın</small><b class="disp">' + X(U.u.ad) + '</b>' +
      '<div class="un-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(oran * 100) + '"><i style="width:' + (oran * 100).toFixed(1) + '%"></i></div>' +
      '<small class="mono">' + nf(xp) + ' XP' + (U.n ? ' · ' + X(U.n.ad) + ' için ' + nf(U.n.xp - xp) + ' XP' : ' · zirvedesin') + '</small></div></div>';
  };
  var sonraki = function (o) {
    var yol = (BOLUM[o.bolum] || BOLUM.diger).yol;
    for (var i = 0; i < yol.length; i++) { var r = o.g[yol[i]]; if (!r || r.best == null || r.best < 85) return yol[i]; }
    var hepsi = []; Object.keys(GOREV).forEach(function (k) { GOREV[k].forEach(function (g) { hepsi.push(k + '.' + g.k); }); });
    for (var j = 0; j < hepsi.length; j++) { var q = o.g[hepsi[j]]; if (!q || q.best == null || q.best < 85) return hepsi[j]; }
    return hepsi[0];
  };
  var cizKule = function () {
    var o = oku(), nx = sonraki(o), g = gorevBul(nx), kat = nx.split('.')[0];
    var bol = Object.keys(BOLUM).map(function (k) { return '<option value="' + k + '"' + (o.bolum === k ? ' selected' : '') + '>' + X(BOLUM[k].ad) + '</option>'; }).join('');
    var katList = ['holding', 'kobi', 'banka'].map(function (k) {
      var K = KATLAR[k], yp = katYuzde(o, k), n = GOREV[k].filter(function (gg) { var r = o.g[k + '.' + gg.k]; return r && r.best >= 85; }).length;
      return '<button type="button" class="kat-btn" data-git="' + k + '" style="--kc:' + K.renk + ';--ka:' + K.acik + '"><span class="kb-no mono">' + ({ banka: 'K1', kobi: 'K2', holding: 'K3' })[k] + '</span><span class="kb-t"><b class="disp">' + X(K.ad) + '</b><small>' + X(K.alt) + '</small></span><span class="kb-p"><i style="--p:' + yp.toFixed(0) + '"></i><small class="mono">' + n + '/' + GOREV[k].length + '</small></span></button>';
    }).join('');
    ana().innerHTML = '<section class="v-kule">' +
      '<div class="kule-sahne" data-kule>' + kuleSvg(o, aktifKat || kat) + '</div>' +
      '<div class="kule-yan">' +
      '<p class="eyb hand">kariyer kulesi</p><h1 class="disp">Stajyer olarak gir, CFO olarak çık.</h1>' +
      '<p class="lead">Gerçek bir bankanın, bir KOBİ\'nin ve bir holdingin günlük işleri. Her masada kısa bir mesai: müşteri gelir, fatura düşer, kur oynar; kararını verirsin, sonucu anında görürsün.</p>' +
      unvanKart(o) +
      '<label class="bolum"><span>Bölümün</span><select data-bolum><option value="">seç: yolunu ona göre çizelim</option>' + bol + '</select></label>' +
      (g ? '<button type="button" class="mesai" data-git="' + nx + '"><span class="ms-ust hand">sıradaki mesai</span><b class="disp">' + X(g.ad) + '</b><small>' + X(KATLAR[kat].ad) + ' · ' + X(g.sure || '~6 dk') + (g.sinav ? ' · ' + X(g.sinav.join(', ')) : '') + '</small><span class="ms-ok" aria-hidden="true">→</span></button>' : '') +
      '<div class="katlar">' + katList + '</div>' +
      '<p class="kule-not">Bütün kişi, şirket, kur ve oranlar eğitim için kurgusaldır; mevzuat oranları sadeleştirilmiştir.</p>' +
      '</div></section>';
  };

  /* ---------- kat: izometrik ofis ---------- */
  var ofisSvg = function (kat, o) {
    var K = KATLAR[kat], L = GOREV[kat], s = 36, en = 760, boy = 500, g = '';
    ISO.ox = en / 2 + 6; ISO.oy = 92;
    var zem = kat === 'banka' ? '#EEF3F8' : kat === 'kobi' ? '#F7EEDF' : '#ECE8F4';
    g += '<rect width="' + en + '" height="' + boy + '" fill="' + K.acik + '"/>';
    /* zemin ve iki duvar (şehir manzaralı pencere) */
    g += duz(0, 0, 0, 10, 8, zem, { s: s, st: '#0D1838', sw: 1.5 });
    for (var i = 0; i < 10; i++) for (var j = 0; j < 8; j++) if ((i + j) % 2) g += duz(i, j, 0.005, 1, 1, koyu(zem, 0.97), { s: s });
    g += '<polygon points="' + pts([[0, 0, 0], [10, 0, 0], [10, 0, 4], [0, 0, 4]], s) + '" fill="' + koyu(zem, 0.93) + '" stroke="#0D1838" stroke-width="1.5"/>';
    g += '<polygon points="' + pts([[0, 0, 0], [0, 8, 0], [0, 8, 4], [0, 0, 4]], s) + '" fill="' + koyu(zem, 0.86) + '" stroke="#0D1838" stroke-width="1.5"/>';
    for (var w = 0; w < 4; w++) { g += '<polygon points="' + pts([[0.6 + w * 2.3, 0, 1.3], [2.4 + w * 2.3, 0, 1.3], [2.4 + w * 2.3, 0, 3.4], [0.6 + w * 2.3, 0, 3.4]], s) + '" fill="#CFE3F5" stroke="#0D1838" stroke-width="1.2"/>'; var a = iso(0.9 + w * 2.3, 0, 1.4, s); g += '<rect x="' + (a[0] + 6) + '" y="' + (a[1] - 30) + '" width="10" height="26" fill="#9FB8D3" transform="skewY(30) translate(0 ' + (-(a[0] + 6) * 0.577) + ')"/>'; }
    var wt = iso(0, 7.6, 3.35, s); g += '<text x="0" y="0" transform="translate(' + wt[0].toFixed(1) + ' ' + wt[1].toFixed(1) + ') skewY(-30)" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="19" fill="' + K.renk + '">' + X(K.kisa.toLocaleUpperCase('tr')) + ' · ' + X(({ banka: 'MAVİ LİMAN BANK', kobi: 'ATÖLYE VE MÜŞAVİRLİK', holding: 'MAVİ LİMAN HOLDİNG' })[kat]) + '</text>';
    /* masalar: görev başına bir istasyon; derinliğe göre çizilir, etiketler en üst katmanda */
    var yer = [[1.2, 1.0], [6.6, 1.0], [0.6, 4.6], [3.6, 6.0], [7.2, 4.6]], masalar = [], etiket = '';
    L.forEach(function (gv, i) { masalar.push({ gv: gv, i: i, p: yer[i] || [2 + i, 6] }); });
    masalar.sort(function (a, b) { return (a.p[0] + a.p[1]) - (b.p[0] + b.p[1]); });
    masalar.forEach(function (m) {
      var gv = m.gv, p = m.p, r = o.g[kat + '.' + gv.k], best = r && r.best != null ? r.best : null;
      var cizim = gv.masa ? gv.masa(p[0], p[1], s) : kutu(p[0], p[1], 0, 2, 1.1, 0.8, '#B98B5B', { s: s });
      var et = iso(p[0] + 1, p[1] + 0.5, 2.4, s), w = Math.max(96, gv.ad.length * 7.4 + 24);
      g += '<g class="masa" data-git="' + kat + '.' + gv.k + '" tabindex="0" role="button" aria-label="' + X(gv.ad) + (best != null ? ', en iyi %' + best : '') + '">' + cizim +
        insan(p[0] + 1.1, p[1] + 1.8, ['#2F6FB0', '#C8553D', '#1F8A7A', '#6B4FB3', '#E0A526'][m.i % 5], { s: s, cls: 'calisan' }) + '</g>';
      etiket += '<g class="etk" data-git="' + kat + '.' + gv.k + '" transform="translate(' + et[0].toFixed(1) + ' ' + et[1].toFixed(1) + ')"><rect x="' + (-w / 2) + '" y="-30" width="' + w + '" height="' + (best != null ? 40 : 28) + '" rx="9" fill="#fff" stroke="#0D1838" stroke-width="1.4"/><text x="0" y="-11" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-weight="700" font-size="12.5" fill="#0D1838">' + X(gv.ad) + '</text>' +
        (best != null ? '<text x="0" y="5" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10.5" fill="' + (best >= 85 ? '#2E8E5B' : '#B9821F') + '">en iyi %' + best + (best >= 85 ? ' ✓' : '') + '</text>' : '') + '<path d="M-6 ' + (best != null ? 10 : -2) + 'L0 ' + (best != null ? 17 : 5) + 'L6 ' + (best != null ? 10 : -2) + 'Z" fill="#fff" stroke="#0D1838" stroke-width="1.2"/></g>';
    });
    g += '<g class="etiketler-k">' + etiket + '</g>';
    return '<svg class="ofis-svg" viewBox="0 0 ' + en + ' ' + boy + '" role="img" aria-label="' + X(K.ad) + ' ofisi">' + g + '</svg>';
  };
  var cizKat = function (kat) {
    var K = KATLAR[kat], o = oku(), L = GOREV[kat];
    ana().innerHTML = '<section class="v-kat" style="--kc:' + K.renk + ';--ka:' + K.acik + '">' +
      '<div class="kat-bas"><div><p class="eyb hand">' + ({ banka: 'kat 1', kobi: 'kat 2', holding: 'kat 3' })[kat] + '</p><h1 class="disp">' + X(K.ad) + '</h1><p class="lead">' + X(K.alt) + '</p></div>' + unvanKart(o) + '</div>' +
      '<div class="ofis" data-ofis>' + ofisSvg(kat, o) + '</div>' +
      '<ol class="gorevler">' + L.map(function (g, i) {
        var r = o.g[kat + '.' + g.k], b = r && r.best != null ? r.best : null;
        return '<li><button type="button" data-git="' + kat + '.' + g.k + '"><span class="gn mono">' + (i + 1) + '</span><span class="gt"><b>' + X(g.ad) + '</b><small>' + X(g.kisa) + '</small><span class="etiketler">' + (g.sinav || []).map(function (t) { return '<i>' + X(t) + '</i>'; }).join('') + '<i class="sure">' + X(g.sure || '~6 dk') + '</i></span></span><span class="gb' + (b != null && b >= 85 ? ' ok' : '') + '">' + (b != null ? '%' + b : 'yeni') + '</span></button></li>';
      }).join('') + '</ol></section>';
  };

  /* ---------- görev ---------- */
  var cizGorev = function (id) {
    var g = gorevBul(id), kat = id.split('.')[0], K = KATLAR[kat]; if (!g) { git('kule'); return; }
    ana().innerHTML = '<section class="v-gorev" style="--kc:' + K.renk + ';--ka:' + K.acik + '">' +
      '<div class="gv-bas"><button type="button" class="geri" data-git="' + kat + '">← ' + X(K.kisa) + ' katı</button><div><p class="eyb hand">' + X(K.ad) + '</p><h1 class="disp">' + X(g.ad) + '</h1></div>' +
      '<div class="gv-tag">' + (g.sinav || []).map(function (t) { return '<i>' + X(t) + '</i>'; }).join('') + '</div></div>' +
      '<div class="gv-grid"><div class="sahne" data-sahne aria-live="off"></div><div class="calisma" data-calisma></div></div>' +
      '<div class="gv-hesi" data-hesi>' + hesi(56, g.ekran || '₺') + '<p data-hesi-t>' + (g.giris || X(g.kisa)) + '</p></div>' +
      '</section>';
    var api = {
      sahne: $('[data-sahne]'), el: $('[data-calisma]'), kat: kat, id: id,
      hesi: function (t, ekran) { var p = $('[data-hesi-t]'); if (p) p.innerHTML = t; if (ekran) { var tx = $('[data-hesi] text'); if (tx) tx.textContent = ekran; } var h = $('[data-hesi]'); if (h) { h.classList.remove('soz'); void h.offsetWidth; h.classList.add('soz'); } },
      bitir: function (p, baslik, items, note) { if (!aktif || aktif.api !== api) return null; return bitir(id, p, baslik, items, note); },   /* görevden çıkılmışsa geç kalan zamanlayıcı karne açmaz */
      yeniden: function () { cizGorev(id); }
    };
    aktif = { id: id, g: g, api: api, c: null };
    try { aktif.c = g.kur(api) || {}; } catch (e) { api.el.innerHTML = '<p class="hata">Görev açılamadı: ' + X(e.message) + '</p>'; if (W.console) console.error(e); }
    bridgeSend();
  };
  /* karne + XP uçuşu + unvan atlama */
  var bitir = function (id, p, baslik, items, note) {
    p = Math.max(0, Math.min(100, Math.round(p)));
    var o = oku(), xp0 = xpHesap(o), u0 = unvanOf(xp0).u, r = o.g[id] || (o.g[id] = { best: null, n: 0 });
    r.n++; r.last = p; r.at = Date.now(); r.best = Math.max(r.best == null ? 0 : r.best, p); o.son = id; yaz(o);
    var xp1 = xpHesap(o), u1 = unvanOf(xp1).u, kazan = xp1 - xp0;
    var kap = D.createElement('div'); kap.className = 'karne-kat'; kap.setAttribute('role', 'dialog'); kap.setAttribute('aria-label', 'Mesai karnesi');
    kap.innerHTML = '<div class="karne-kut">' + karneHtml(p, baslik, items, note) +
      '<div class="xp-satir"><span class="xp-coin" aria-hidden="true">XP</span><b data-xp>+0</b><small>' + (kazan > 0 ? 'bu masadaki en iyi sonucun yükseldi' : 'en iyi sonucun aynı kaldı; daha yükseğe çıkınca XP gelir') + '</small></div>' +
      (u1 !== u0 ? '<div class="terfi"><b class="disp">Terfi!</b> Artık <b>' + X(u1.ad) + '</b> unvanındasın.</div>' : '') +
      '<div class="karne-dug"><button type="button" class="btn g" data-k-tekrar>Bu mesaiyi tekrar et</button><button type="button" class="btn" data-k-sonra>Sıradaki mesai →</button><button type="button" class="btn g" data-k-kat>Kata dön</button></div></div>';
    D.body.appendChild(kap);
    akit(kap.querySelector('[data-xp]'), Math.max(0, kazan), function (v) { return '+' + nf(v) + ' XP'; });
    var tu = $('.un-rozet'); if (tu && kazan > 0) uc(kap.querySelector('.xp-coin'), tu, '<span class="xp-coin">XP</span>', { sure: 900 });
    if (u1 !== u0) toast('Terfi: ' + u1.ad);
    var kapat = function () { kap.remove(); };
    kap.querySelector('[data-k-tekrar]').addEventListener('click', function () { kapat(); cizGorev(id); });
    kap.querySelector('[data-k-kat]').addEventListener('click', function () { kapat(); git(id.split('.')[0]); });
    kap.querySelector('[data-k-sonra]').addEventListener('click', function () { kapat(); var n = sonraki(oku()); git(n === id ? id.split('.')[0] : n); });
    kap.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });
    setTimeout(function () { var b = kap.querySelector('[data-k-sonra]'); if (b) b.focus(); }, 60);
    live('Mesai bitti: yüzde ' + p);
    return p;
  };

  /* ---------- yönlendirme ---------- */
  var git = function (h) { if (('#' + h) === location.hash) yonlen(); else location.hash = h; };
  var yonlen = function () {
    var h = (location.hash || '#kule').slice(1) || 'kule';
    if (aktif && aktif.c && aktif.c.yok) lsafe(function () { aktif.c.yok(); });
    aktif = null; $$('.karne-kat').forEach(function (k) { k.remove(); });
    if (KATLAR[h]) { gorunum = 'kat'; aktifKat = h; cizKat(h); }
    else if (gorevBul(h)) { gorunum = 'gorev'; aktifKat = h.split('.')[0]; cizGorev(h); }
    else { gorunum = 'kule'; cizKule(); }
    kirinti(h); bridgeSend(); try { W.scrollTo({ top: 0 }); } catch (e) { }
  };
  var kirinti = function (h) {
    var el = $('#kirinti'); if (!el) return;
    var p = h.split('.'), s = '<a href="#kule">Kule</a>';
    if (KATLAR[p[0]]) s += '<span>›</span><a href="#' + p[0] + '">' + X(KATLAR[p[0]].kisa) + '</a>';
    if (p[1] && gorevBul(h)) s += '<span>›</span><b>' + X(gorevBul(h).ad) + '</b>';
    el.innerHTML = s;
    var o = oku(), U = unvanOf(xpHesap(o)).u, t = $('#ust-unvan'); if (t) t.innerHTML = '<span class="un-mini">' + (UNVAN.indexOf(U) + 1) + '</span>' + X(U.ad) + ' · <span class="mono">' + nf(xpHesap(o)) + ' XP</span>';
  };
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-git]'); if (!b || b.closest('.karne-kat')) return;
    e.preventDefault(); git(b.getAttribute('data-git'));
  });
  D.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-git],g[data-kat]')) { e.preventDefault(); git(e.target.getAttribute('data-git') || e.target.getAttribute('data-kat')); }
  });
  D.addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('.kule-svg [data-kat]'); if (k) git(k.getAttribute('data-kat')); });
  D.addEventListener('change', function (e) { if (e.target.matches('[data-bolum]')) { var o = oku(); o.bolum = e.target.value || null; yaz(o); cizKule(); toast(o.bolum ? BOLUM[o.bolum].ad + ' yolu çizildi' : 'Genel yol'); } });
  W.addEventListener('hashchange', yonlen);

  /* ---------------- Acadex köprüsü ---------------- */
  var EMB = W.parent !== W && /(?:\?|&)hub=1(?:&|$)/.test(location.search), ORG = location.origin;
  var post = function (m) { if (!EMB) return; m.src = 'axlab'; m.lab = 'kule'; try { W.parent.postMessage(m, ORG); } catch (e) { } };
  var ctx = function () {
    var h = (location.hash || '#kule').slice(1), g = gorevBul(h), o = { type: 'ctx', mode: h, spot: false, sel: null, chips: [] };
    var c = aktif && aktif.c && aktif.c.ctx ? lsafe(function () { return aktif.c.ctx(); }, null) : null;
    o.sel = { key: 'kule.' + h, title: g ? g.ad : KATLAR[h] ? KATLAR[h].ad : 'Kariyer kulesi', la: 'Acadex Finans', rows: (c && c.rows) || [], about: 'öğrenci Acadex Finans kariyer kulesinde ' + (g ? KATLAR[h.split('.')[0]].ad + ' katında "' + g.ad + '" mesaisinde' : KATLAR[h] ? KATLAR[h].ad + ' katında' : 'kule görünümünde') + (c && c.about ? '; ' + c.about : '') + '. Cevabı söyleme, düşündür.' };
    o.chips = (g && g.sorular) || ['Bu katta ne öğreniyorum?', 'Hangi sınava hazırlar?'];
    return o;
  };
  var bridgeSend = function () { if (!EMB) return; clearTimeout(bridgeSend.t); bridgeSend.t = setTimeout(function () { post(ctx()); }, 60); };
  if (EMB) {
    D.documentElement.classList.add('kl-embed');
    W.addEventListener('message', function (e) {
      if (e.origin !== ORG || e.source !== W.parent) return;
      var d = e.data; if (!d || d.src !== 'axhost') return;
      if (d.type === 'hello') { bridgeSend(); return; }
      if (d.type === 'tab') { git(d.tab === 'kule' || !d.tab ? 'kule' : d.tab); return; }
      if (d.type === 'ask') post({ type: 'reply', id: d.id, miss: true });
    });
  }

  /* ---------------- dışa açılan çekirdek ---------------- */
  KL.core = { $: $, $$: $$, X: X, RM: RM, nf: nf, tl: tl, yuzde: yuzde, sayi: sayi, yakin: yakin, rnd: rnd, tam: tam, sec: sec, karistir: karistir, yuvarla: yuvarla, toast: toast, live: live, iso: iso, pts: pts, kutu: kutu, pencere: pencere, duz: duz, silindir: silindir, insan: insan, koyu: koyu, ISO: ISO, uc: uc, akit: akit, bekle: bekle, hesi: hesi, karneHtml: karneHtml, oku: oku, git: git, bridgeSend: bridgeSend };
  KL.UNVAN = UNVAN; KL.BOLUM = BOLUM; KL.KATLAR = KATLAR; KL.GOREV = GOREV; KL.xpHesap = xpHesap; KL.unvanOf = unvanOf; KL.sonraki = sonraki; KL.gorevBul = gorevBul;
  KL.gorev = function (kat, g) { GOREV[kat].push(g); };
  KL.calc = KL.calc || {};   /* saf hesaplar (tests/finans-kule.js sınar) */
  KL.start = function () {
    var o0 = oku(); if (!o0.ozet) yaz(o0);
    var q = new URLSearchParams(location.search).get('tab');
    if (q && q !== 'kule' && !location.hash) location.hash = q;
    yonlen();
  };
})();
