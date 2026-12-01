/* ===================== MİNİ CAD MOTORU · CAD Akademi alıştırma tuvali (01.12.2026) =====================
   Tarayıcıda gerçek komut satırlı küçük bir CAD: öğrenci komutu yazar (Acadex CAD adları ve kısayolları), nokta verir
   (mutlak x,y · göreli @dx,dy · kutupsal @uzunluk<açı · doğrudan mesafe), tıklar, seçer; çizim oluşur, görev kontrol edilir.
   Birim santimetre; ondalık ayırıcı nokta (12.5). Y ekseni yukarı. Komutlar async; Esc iptal, Enter bitir/tekrarla.
   Varlıklar: L çizgi · P çoklu çizgi · C daire · A yay · T yazı · D ölçü · H tarama · B blok örneği.
   Dışa açılan: ATL.MC = { olustur(kap, ayar), KOMUT, G (geometri), K (kontrol yardımcıları) } */
(function () {
'use strict';
var A = window.ATL, U = A.U, X = A.X;

U.css(`
.mc{display:grid;grid-template-rows:auto 1fr auto auto;border-radius:16px;overflow:hidden;background:#0F1724;border:1px solid #2C4D7A;box-shadow:0 16px 40px rgba(14,33,64,.3);color:#C9D6E8;font:13px var(--mono)}
.mc-ust{display:flex;flex-wrap:wrap;gap:4px;padding:7px 10px;background:#141E2E;border-bottom:1px solid #22324A;align-items:center}
.mc-ust button{font:600 11px var(--mono);padding:5px 9px;border-radius:7px;background:#1E2C40;color:#9FC2FF;border:1px solid #2C4D7A}
.mc-ust button:hover{border-color:#41D98C;color:#41D98C}
.mc-ust .sag{margin-left:auto;display:flex;gap:4px}
.mc-ust .sag button{color:#E8EEF7}
.mc-or{position:relative;display:grid;grid-template-columns:1fr 150px;min-height:0}
.mc-svg{display:block;width:100%;height:auto;min-height:340px;background:#0F1724;cursor:none;touch-action:none}
.mc-kat{border-left:1px solid #22324A;background:#121B29;padding:8px;display:flex;flex-direction:column;gap:4px;overflow:auto;max-height:520px}
.mc-kat b{font-size:10.5px;letter-spacing:.06em;color:#5E7DA8;margin-bottom:2px}
.mc-kat button{display:flex;gap:6px;align-items:center;text-align:left;font:600 11.5px var(--mono);padding:5px 7px;border-radius:7px;background:transparent;color:#C9D6E8;border:1px solid transparent}
.mc-kat button.on{border-color:#41D98C;background:rgba(65,217,140,.08);color:#fff}
.mc-kat i{width:10px;height:10px;border-radius:3px;flex:none}
.mc-log{padding:6px 12px;background:#0B111B;border-top:1px solid #22324A;color:#8FA6C4;font-size:12px;line-height:1.5;max-height:92px;overflow:auto;white-space:pre-wrap}
.mc-log .h{color:#FF8A7A}.mc-log .o{color:#41D98C}.mc-log .k{color:#E8EEF7}
.mc-alt{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#0B111B;border-top:1px solid #22324A;flex-wrap:wrap}
.mc-ist{color:#41D98C;font-weight:700;white-space:nowrap;max-width:46%;overflow:hidden;text-overflow:ellipsis}
.mc-in{flex:1;min-width:140px;background:#141E2E;border:1px solid #2C4D7A;border-radius:8px;color:#fff;font:600 14px var(--mono);padding:7px 10px;outline:none;text-transform:uppercase}
.mc-in:focus{border-color:#41D98C}
.mc-mod{display:flex;gap:4px}
.mc-mod button{font:700 10.5px var(--mono);padding:5px 7px;border-radius:6px;border:1px solid #2C4D7A;background:#141E2E;color:#5E7DA8}
.mc-mod button.on{color:#41D98C;border-color:#41D98C}
.mc-koor{color:#5E7DA8;font-size:11.5px;min-width:130px;text-align:right}
@media (max-width:700px){.mc-or{grid-template-columns:1fr}.mc-kat{display:none}}
`);

var RENK = { 'beyaz': '#E8EEF7', 'kırmızı': '#FF6B5F', 'sarı': '#F2C26B', 'yeşil': '#41D98C', 'camgöbeği': '#5AD1E6', 'mavi': '#6E9BFF', 'mor': '#C08CFF', 'gri': '#8A97AA', 'turuncu': '#FF9F43' };
var norm = function (s) { return String(s == null ? '' : s).trim().toLocaleUpperCase('tr').replace(/\s+/g, '').replace(/Ç/g, 'C').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/İ/g, 'I'); };
var f1 = function (v) { return String(Math.round(v * 10) / 10).replace('.', ','); };

/* ---------------- geometri ---------------- */
var G = {
  d: function (p, q) { return Math.hypot(q[0] - p[0], q[1] - p[1]); },
  ara: function (p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; },
  kesis: function (a, b, c, d, son) { var r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; var t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; if (!son && (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9)) return null; return { p: [a[0] + r[0] * t, a[1] + r[1] * t], t: t, u: u }; },
  dDaire: function (a, b, c, r) { var dx = b[0] - a[0], dy = b[1] - a[1], fx = a[0] - c[0], fy = a[1] - c[1], A2 = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - r * r, D = B * B - 4 * A2 * C; if (D < 0 || !A2) return []; var s = Math.sqrt(D); return [(-B - s) / (2 * A2), (-B + s) / (2 * A2)]; },
  alan: function (P) { var s = 0; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; },
  cevre: function (P, k) { var s = 0; for (var i = 0; i < (k ? P.length : P.length - 1); i++) s += G.d(P[i], P[(i + 1) % P.length]); return s; },
  icinde: function (p, P) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; },
  projT: function (p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; return l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; },
  segUzak: function (p, a, b) { var t = Math.max(0, Math.min(1, G.projT(p, a, b))); return G.d(p, G.ara(a, b, t)); },
  don: function (p, c, aci) { var r = aci * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; },
  ayna: function (p, a, b) { var q = G.ara(a, b, G.projT(p, a, b)); return [2 * q[0] - p[0], 2 * q[1] - p[1]]; },
  aci: function (c, p) { return Math.atan2(p[1] - c[1], p[0] - c[0]) * 180 / Math.PI; },
  aciIc: function (a, a1, a2) { var n = function (x) { return ((x % 360) + 360) % 360; }; a = n(a); a1 = n(a1); a2 = n(a2); return a1 <= a2 ? a >= a1 - 1e-6 && a <= a2 + 1e-6 : a >= a1 - 1e-6 || a <= a2 + 1e-6; },
  ofset: function (P, d, kp) {
    var n = P.length, m = kp ? n : n - 1, seg = [], out = [];
    for (var i = 0; i < m; i++) { var a = P[i], b = P[(i + 1) % n], l = G.d(a, b) || 1, nx = -(b[1] - a[1]) / l * d, ny = (b[0] - a[0]) / l * d; seg.push([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]]); }
    if (kp) { for (i = 0; i < m; i++) { var s1 = seg[(i - 1 + m) % m], s2 = seg[i], k = G.kesis(s1[0], s1[1], s2[0], s2[1], true); out.push(k ? k.p : s2[0]); } }
    else { out.push(seg[0][0]); for (i = 1; i < m; i++) { var k2 = G.kesis(seg[i - 1][0], seg[i - 1][1], seg[i][0], seg[i][1], true); out.push(k2 ? k2.p : seg[i][0]); } out.push(seg[m - 1][1]); }
    return out;
  },
  cember3: function (a, b, c) { var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-9) return null; var a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2 = c[0] * c[0] + c[1] * c[1]; var x = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d, y = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d; return { c: [x, y], r: G.d([x, y], a) }; }
};
var kopya = function (o) { return JSON.parse(JSON.stringify(o)); };
/* nokta dönüşümü: f nokta, rf yarıçap/boy, af açı, ters (ayna) */
var esle = function (e, f, rf, af, ters) {
  var n = kopya(e);
  ['a', 'b', 'c', 'q'].forEach(function (k) { if (n[k]) n[k] = f(n[k]); });
  if (n.t === 'P' || n.t === 'H') n.p = e.p.map(f); else if (n.p) n.p = f(n.p);
  if ((n.t === 'C' || n.t === 'A') && rf) n.r = rf(e.r);
  if (n.t === 'T' && rf) n.h = rf(e.h);
  if (n.t === 'A' && af) { var a1 = af(e.a1), a2 = af(e.a2); if (ters) { n.a1 = a2; n.a2 = a1; } else { n.a1 = a1; n.a2 = a2; } }
  if (n.t === 'T' && af && !ters) n.rot = af(e.rot || 0);
  if (n.t === 'B') { if (rf) n.s = rf(e.s); if (af) n.rot = ters ? 2 * af(0) - (e.rot || 0) : af(e.rot || 0); }
  return n;
};
/* blok örneğini aç */
var blokAc = function (e, BL) { var d = BL[e.ad]; if (!d) return []; return d.E.map(function (x) { return esle(x, function (p) { var q = G.don([p[0] * e.s, p[1] * e.s], [0, 0], e.rot || 0); return [q[0] + e.p[0], q[1] + e.p[1]]; }, function (r) { return r * e.s; }, function (a) { return a + (e.rot || 0); }); }).map(function (x) { x.k = x.k === '0' ? e.k : x.k; return x; }); };
var duz = function (E, BL) { var o = []; E.forEach(function (e) { if (e.t === 'B') blokAc(e, BL).forEach(function (x) { o.push(x); }); else o.push(e); }); return o; };
var segler = function (e) {
  if (e.t === 'L') return [[e.a, e.b]];
  if (e.t === 'P') { var s = []; for (var i = 0; i < e.p.length - 1; i++) s.push([e.p[i], e.p[i + 1]]); if (e.kp) s.push([e.p[e.p.length - 1], e.p[0]]); return s; }
  return [];
};

/* ---------------- komut tablosu ---------------- */
var KOMUT = {};
var tanim = function (ad, kisa, tr, f) { KOMUT[ad] = { ad: ad, kisa: kisa, tr: tr, f: f }; };
var komutBul = function (s) { s = norm(s); if (!s) return null; for (var k in KOMUT) { if (norm(k) === s || KOMUT[k].kisa.some(function (q) { return norm(q) === s; })) return k; } return null; };
var IPTAL = { iptal: true };

/* ---------------- motor ---------------- */
var olustur = function (kap, ayar) {
  ayar = ayar || {};
  var W = 900, H = 520;
  var S = { E: [], BL: {}, KT: [{ ad: '0', renk: 'beyaz' }], akt: '0', V: null, sec: [], gecmis: [], ileri: [], ortho: false, osnap: true, izgara: true, son: null, imlec: [0, 0], ham: [0, 0], yak: null, bekle: null, calisan: null, sonKomut: null, ofs: 20, fr: 0, cm: 10 };
  kap.innerHTML = '<div class="mc"><div class="mc-ust"></div><div class="mc-or"><svg class="mc-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet"></svg><div class="mc-kat"></div></div><div class="mc-log" aria-live="polite"></div><div class="mc-alt"><span class="mc-ist">Komut:</span><input class="mc-in" autocomplete="off" spellcheck="false" aria-label="komut satırı"><span class="mc-mod"><button type="button" data-md="ortho" title="F8">ORTHO</button><button type="button" data-md="osnap" title="F3">YAKALA</button><button type="button" data-md="izgara" title="F7">IZGARA</button></span><span class="mc-koor"></span></div></div>';
  var $ = function (s) { return kap.querySelector(s); }, svg = $('.mc-svg'), inp = $('.mc-in'), log = $('.mc-log'), ist = $('.mc-ist');
  var api = { S: S };

  /* görünüm */
  var gorAyar = function (x0, y0, x1, y1) { var w = Math.max(10, x1 - x0), h = Math.max(10, y1 - y0); x0 -= w * .06; x1 += w * .06; y0 -= h * .06; y1 += h * .06; w = x1 - x0; h = y1 - y0; var s = Math.min(W / w, H / h); S.V = { s: s, x0: (x0 + x1) / 2 - W / s / 2, y1: (y0 + y1) / 2 + H / s / 2 }; };
  var sx = function (x) { return (x - S.V.x0) * S.V.s; }, sy = function (y) { return (S.V.y1 - y) * S.V.s; };
  var dunya = function (px, py) { return [S.V.x0 + px / S.V.s, S.V.y1 - py / S.V.s]; };
  var sinir = function (L) { var xs = [], ys = []; L.forEach(function (e) { var ek = function (p) { xs.push(p[0]); ys.push(p[1]); }; if (e.a) ek(e.a); if (e.b) ek(e.b); if (e.q) ek(e.q); if (e.c) { ek([e.c[0] - e.r, e.c[1] - e.r]); ek([e.c[0] + e.r, e.c[1] + e.r]); } if (e.p) { if (typeof e.p[0] === 'number') ek(e.p); else e.p.forEach(ek); } }); if (!xs.length) return null; return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; };
  var hepsiniGor = function () { var b = sinir(duz(S.E, S.BL)); if (!b) b = ayar.alan || [0, 0, 1000, 600]; gorAyar(b[0], b[1], b[2], b[3]); ciz(); };
  api.hepsiniGor = hepsiniGor;

  /* katman */
  var katman = function (ad) { return S.KT.filter(function (k) { return k.ad === ad; })[0]; };
  var katmanEnsure = function (ad, renk) { if (!katman(ad)) S.KT.push({ ad: ad, renk: renk || 'beyaz' }); return ad; };
  var renkOf = function (e) { var k = katman(e.k); return RENK[(k && k.renk) || 'beyaz'] || '#E8EEF7'; };
  api.katman = katmanEnsure;
  var katCiz = function () { $('.mc-kat').innerHTML = '<b>KATMANLAR</b>' + S.KT.map(function (k) { return '<button type="button" data-kt="' + X(k.ad) + '" class="' + (k.ad === S.akt ? 'on' : '') + '"><i style="background:' + (RENK[k.renk] || '#E8EEF7') + '"></i>' + X(k.ad) + '</button>'; }).join('') + '<b style="margin-top:8px">ETKİN: ' + X(S.akt) + '</b>'; Array.prototype.forEach.call(kap.querySelectorAll('[data-kt]'), function (b) { b.onclick = function () { S.akt = b.getAttribute('data-kt'); yaz('Etkin katman: ' + S.akt, 'o'); katCiz(); inp.focus(); }; }); };

  /* log */
  var yaz = function (t, c) { var d = document.createElement('div'); if (c) d.className = c; d.textContent = t; log.appendChild(d); while (log.children.length > 60) log.removeChild(log.firstChild); log.scrollTop = log.scrollHeight; };
  api.yaz = yaz;

  /* çizim */
  var DESEN = '<defs><pattern id="mcp-tugla" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="currentColor" stroke-width=".9"/></pattern><pattern id="mcp-beton" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="currentColor"/><path d="M7 10l2-4 2 4z" fill="none" stroke="currentColor" stroke-width=".7"/></pattern><pattern id="mcp-yalitim" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 5q3.5-6 7 0t7 0" fill="none" stroke="currentColor" stroke-width=".8"/></pattern><pattern id="mcp-toprak" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 10l4-4 3 3 4-6 3 3" fill="none" stroke="currentColor" stroke-width=".7"/></pattern><pattern id="mcp-cam" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L10 0" stroke="currentColor" stroke-width=".5"/></pattern><pattern id="mcp-seramik" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="currentColor" stroke-width=".7"/></pattern><pattern id="mcp-ahsap" width="16" height="6" patternUnits="userSpaceOnUse"><path d="M0 3q8-3 16 0" fill="none" stroke="currentColor" stroke-width=".7"/></pattern></defs>';
  var varlik = function (e, ek) {
    var c = renkOf(e), sec = ek && ek.sec, st = 'stroke="' + c + '" stroke-width="' + (sec ? 2.4 : (e.w || 1.4)) + '" fill="none"' + (sec ? ' stroke-dasharray="6 4"' : '') + (e.k === 'AKS' && !sec ? ' stroke-dasharray="14 4 2 4"' : '');
    var pt = function (p) { return sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1); };
    if (e.t === 'L') return '<line x1="' + sx(e.a[0]).toFixed(1) + '" y1="' + sy(e.a[1]).toFixed(1) + '" x2="' + sx(e.b[0]).toFixed(1) + '" y2="' + sy(e.b[1]).toFixed(1) + '" ' + st + '/>';
    if (e.t === 'P') return '<' + (e.kp ? 'polygon' : 'polyline') + ' points="' + e.p.map(pt).join(' ') + '" ' + st + '/>';
    if (e.t === 'C') return '<circle cx="' + sx(e.c[0]).toFixed(1) + '" cy="' + sy(e.c[1]).toFixed(1) + '" r="' + (e.r * S.V.s).toFixed(1) + '" ' + st + '/>';
    if (e.t === 'A') { var a1 = e.a1 * Math.PI / 180, a2 = e.a2 * Math.PI / 180, p1 = [e.c[0] + e.r * Math.cos(a1), e.c[1] + e.r * Math.sin(a1)], p2 = [e.c[0] + e.r * Math.cos(a2), e.c[1] + e.r * Math.sin(a2)], sw = ((e.a2 - e.a1) % 360 + 360) % 360, R = (e.r * S.V.s).toFixed(1); return '<path d="M' + pt(p1) + ' A' + R + ' ' + R + ' 0 ' + (sw > 180 ? 1 : 0) + ' 0 ' + pt(p2) + '" ' + st + '/>'; }
    if (e.t === 'T') { var hh = Math.max(7, e.h * S.V.s); return '<text x="' + sx(e.p[0]).toFixed(1) + '" y="' + sy(e.p[1]).toFixed(1) + '" font-size="' + hh.toFixed(1) + '" fill="' + c + '" font-family="JetBrains Mono,monospace"' + (e.rot ? ' transform="rotate(' + (-e.rot) + ' ' + sx(e.p[0]).toFixed(1) + ' ' + sy(e.p[1]).toFixed(1) + ')"' : '') + (sec ? ' text-decoration="underline"' : '') + '>' + X(e.s) + '</text>'; }
    if (e.t === 'H') return '<polygon points="' + e.p.map(pt).join(' ') + '" style="color:' + c + '" fill="' + (e.d === 'dolu' ? c : 'url(#mcp-' + e.d + ')') + '" fill-opacity="' + (e.d === 'dolu' ? .85 : 1) + '" stroke="none"/>';
    if (e.t === 'D') { var g = olcuGeo(e), h = '<g stroke="' + c + '" stroke-width="1" fill="none"' + (sec ? ' stroke-dasharray="4 3"' : '') + '>'; g.cz.forEach(function (s) { h += '<line x1="' + sx(s[0][0]).toFixed(1) + '" y1="' + sy(s[0][1]).toFixed(1) + '" x2="' + sx(s[1][0]).toFixed(1) + '" y2="' + sy(s[1][1]).toFixed(1) + '"/>'; }); var tp = [sx(g.t[0]), sy(g.t[1])]; return h + '</g><text x="' + tp[0].toFixed(1) + '" y="' + (tp[1] - 4).toFixed(1) + '" text-anchor="middle" font-size="11" fill="' + c + '" font-family="JetBrains Mono,monospace" transform="rotate(' + (-g.r).toFixed(1) + ' ' + tp[0].toFixed(1) + ' ' + tp[1].toFixed(1) + ')">' + f1(g.v) + '</text>'; }
    if (e.t === 'B') return blokAc(e, S.BL).map(function (x) { return varlik(x, ek); }).join('');
    return '';
  };
  var olcuGeo = function (e) {
    var a = e.a, b = e.b, q = e.q, cz = [], v, d1, d2, r = 0;
    if (e.y === 'x') { d1 = [a[0], q[1]]; d2 = [b[0], q[1]]; v = Math.abs(b[0] - a[0]); }
    else if (e.y === 'y') { d1 = [q[0], a[1]]; d2 = [q[0], b[1]]; v = Math.abs(b[1] - a[1]); r = 90; }
    else { var l = G.d(a, b) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, o = (q[0] - a[0]) * nx + (q[1] - a[1]) * ny; d1 = [a[0] + nx * o, a[1] + ny * o]; d2 = [b[0] + nx * o, b[1] + ny * o]; v = l; r = G.aci(a, b); if (r > 90) r -= 180; if (r < -90) r += 180; }
    cz.push([a, d1], [b, d2], [d1, d2]);
    var t = 4 / S.V.s, ux = (d2[0] - d1[0]) / (G.d(d1, d2) || 1), uy = (d2[1] - d1[1]) / (G.d(d1, d2) || 1);
    [d1, d2].forEach(function (p) { cz.push([[p[0] - (ux + uy) * t, p[1] - (uy - ux) * t], [p[0] + (ux + uy) * t, p[1] + (uy - ux) * t]]); });
    return { cz: cz, v: v, t: G.ara(d1, d2, .5), r: r };
  };
  api.olcuDeger = function (e) { return olcuGeo(e).v; };
  var izgaraAdim = function () { var px = 24 / S.V.s, k = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]; for (var i = 0; i < k.length; i++) if (k[i] >= px) return k[i]; return 10000; };
  var ciz = function () {
    if (!S.V) hepsiniGor();
    var h = DESEN + '<rect width="' + W + '" height="' + H + '" fill="#0F1724"/>';
    if (S.izgara) { var st = izgaraAdim(), x0 = Math.floor(S.V.x0 / st) * st, x1 = S.V.x0 + W / S.V.s, y0 = S.V.y1 - H / S.V.s, y1 = S.V.y1; h += '<g stroke="#1A2638" stroke-width="1">'; for (var x = x0; x <= x1; x += st) h += '<line x1="' + sx(x).toFixed(1) + '" y1="0" x2="' + sx(x).toFixed(1) + '" y2="' + H + '"/>'; for (var y = Math.floor(y0 / st) * st; y <= y1; y += st) h += '<line x1="0" y1="' + sy(y).toFixed(1) + '" x2="' + W + '" y2="' + sy(y).toFixed(1) + '"/>'; h += '</g>'; }
    h += '<g stroke-width="1.2"><line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + (sx(0) + 40) + '" y2="' + sy(0) + '" stroke="#FF6B5F"/><line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(0) + '" y2="' + (sy(0) - 40) + '" stroke="#41D98C"/></g><text x="' + (sx(0) + 44) + '" y="' + (sy(0) + 4) + '" font-size="10" fill="#FF6B5F">X</text><text x="' + (sx(0) - 3) + '" y="' + (sy(0) - 44) + '" font-size="10" fill="#41D98C">Y</text>';
    var hs = S.E.filter(function (e) { return e.t === 'H'; }), ot = S.E.filter(function (e) { return e.t !== 'H'; });
    hs.concat(ot).forEach(function (e) { h += varlik(e, { sec: S.sec.indexOf(S.E.indexOf(e)) >= 0 }); });
    if (S.onizle) h += '<g opacity=".7">' + S.onizle.map(function (e) { return varlik(e, {}); }).join('') + '</g>';
    if (S.ghost) h += '<g opacity=".55" stroke-dasharray="5 4">' + S.ghost.map(function (e) { return varlik(e, {}); }).join('') + '</g>';
    var b = S.bekle, im = [sx(S.imlec[0]), sy(S.imlec[1])];
    if (b && b.o.nokta && b.o.son) h += '<line x1="' + sx(b.o.son[0]) + '" y1="' + sy(b.o.son[1]) + '" x2="' + im[0] + '" y2="' + im[1] + '" stroke="#41D98C" stroke-width="1" stroke-dasharray="4 3"/>';
    if (S.yak) { var yp = [sx(S.yak.p[0]), sy(S.yak.p[1])]; h += '<g stroke="#F2C26B" stroke-width="2" fill="none">' + (S.yak.t === 'uç' ? '<rect x="' + (yp[0] - 6) + '" y="' + (yp[1] - 6) + '" width="12" height="12"/>' : S.yak.t === 'orta' ? '<path d="M' + yp[0] + ' ' + (yp[1] - 7) + 'l7 12h-14z"/>' : S.yak.t === 'merkez' ? '<circle cx="' + yp[0] + '" cy="' + yp[1] + '" r="6"/>' : '<path d="M' + (yp[0] - 6) + ' ' + (yp[1] - 6) + 'l12 12M' + (yp[0] + 6) + ' ' + (yp[1] - 6) + 'l-12 12"/>') + '</g><text x="' + (yp[0] + 10) + '" y="' + (yp[1] - 10) + '" font-size="10" fill="#F2C26B">' + S.yak.t + '</text>'; }
    var kare = b && (b.o.sec || b.o.nesne) && !b.o.nokta;
    h += '<g stroke="#E8EEF7" stroke-width="1" pointer-events="none">' + (kare ? '<rect x="' + (im[0] - 6) + '" y="' + (im[1] - 6) + '" width="12" height="12" fill="none"/>' : '<line x1="' + (im[0] - 26) + '" y1="' + im[1] + '" x2="' + (im[0] + 26) + '" y2="' + im[1] + '"/><line x1="' + im[0] + '" y1="' + (im[1] - 26) + '" x2="' + im[0] + '" y2="' + (im[1] + 26) + '"/><rect x="' + (im[0] - 3) + '" y="' + (im[1] - 3) + '" width="6" height="6" fill="none"/>') + '</g>';
    svg.innerHTML = h;
    $('.mc-koor').textContent = 'X ' + f1(S.imlec[0]) + '  Y ' + f1(S.imlec[1]);
    Array.prototype.forEach.call(kap.querySelectorAll('[data-md]'), function (bt) { bt.classList.toggle('on', !!S[bt.getAttribute('data-md')]); });
  };
  api.ciz = ciz;

  /* yakalama */
  var yakNoktalar = function () {
    var o = [], L = duz(S.E, S.BL);
    L.forEach(function (e) {
      if (e.t === 'L') o.push([e.a, 'uç'], [e.b, 'uç'], [G.ara(e.a, e.b, .5), 'orta']);
      if (e.t === 'P') { e.p.forEach(function (p) { o.push([p, 'uç']); }); segler(e).forEach(function (s) { o.push([G.ara(s[0], s[1], .5), 'orta']); }); }
      if (e.t === 'C') { o.push([e.c, 'merkez']); [0, 90, 180, 270].forEach(function (a) { o.push([[e.c[0] + e.r * Math.cos(a * Math.PI / 180), e.c[1] + e.r * Math.sin(a * Math.PI / 180)], 'çeyrek']); }); }
      if (e.t === 'A') { o.push([e.c, 'merkez']); [e.a1, e.a2].forEach(function (a) { o.push([[e.c[0] + e.r * Math.cos(a * Math.PI / 180), e.c[1] + e.r * Math.sin(a * Math.PI / 180)], 'uç']); }); }
      if (e.t === 'T') o.push([e.p, 'uç']);
    });
    return o;
  };
  var yakala = function (w) {
    var tol = 10 / S.V.s, en = null, ed = tol;
    yakNoktalar().forEach(function (q) { var d = G.d(w, q[0]); if (d < ed) { ed = d; en = { p: q[0], t: q[1] }; } });
    if (!en) { var sg = []; duz(S.E, S.BL).forEach(function (e) { segler(e).forEach(function (s) { if (G.segUzak(w, s[0], s[1]) < tol * 3) sg.push(s); }); }); for (var i = 0; i < sg.length; i++) for (var j = i + 1; j < sg.length; j++) { var k = G.kesis(sg[i][0], sg[i][1], sg[j][0], sg[j][1]); if (k && G.d(w, k.p) < ed) { ed = G.d(w, k.p); en = { p: k.p, t: 'kesişim' }; } } }
    return en;
  };
  var imlecGuncel = function (px, py) {
    var w = dunya(px, py); S.ham = w; S.yak = null; var b = S.bekle;
    if (b && b.o.nokta && S.osnap) { var y = yakala(w); if (y) { S.yak = y; w = y.p.slice(); } }
    if (!S.yak && S.izgara && b && b.o.nokta) { var st = izgaraAdim() / 2; w = [Math.round(w[0] / st) * st, Math.round(w[1] / st) * st]; }
    if (!S.yak && b && b.o.nokta && b.o.son && S.ortho) { var dx = w[0] - b.o.son[0], dy = w[1] - b.o.son[1]; w = Math.abs(dx) > Math.abs(dy) ? [w[0], b.o.son[1]] : [b.o.son[0], w[1]]; }
    S.imlec = w;
    if (b && b.o.onizle) { try { S.ghost = b.o.onizle(w); } catch (e) { S.ghost = null; } } else S.ghost = null;
  };

  /* isabet */
  var uzak = function (e, p) {
    if (e.t === 'L') return G.segUzak(p, e.a, e.b);
    if (e.t === 'P') return Math.min.apply(null, segler(e).map(function (s) { return G.segUzak(p, s[0], s[1]); }));
    if (e.t === 'C') return Math.abs(G.d(e.c, p) - e.r);
    if (e.t === 'A') return G.aciIc(G.aci(e.c, p), e.a1, e.a2) ? Math.abs(G.d(e.c, p) - e.r) : 1e9;
    if (e.t === 'T') return Math.min(G.d(e.p, p), Math.abs(p[1] - e.p[1] - e.h / 2) + Math.max(0, p[0] - e.p[0] - e.s.length * e.h * .6));
    if (e.t === 'H') return G.icinde(p, e.p) ? 0 : 1e9;
    if (e.t === 'D') { var g = olcuGeo(e); return Math.min.apply(null, g.cz.map(function (s) { return G.segUzak(p, s[0], s[1]); })); }
    if (e.t === 'B') return Math.min.apply(null, blokAc(e, S.BL).map(function (x) { return uzak(x, p); }).concat([1e9]));
    return 1e9;
  };
  /* en yakın nesne; eşitlikte sonra çizilen ve aks dışındaki kazanır (aks üstündeki kolon seçilebilsin) */
  var isabet = function (p) { var tol = 8 / S.V.s, en = -1, ed = tol; S.E.forEach(function (e, i) { var d = uzak(e, p) + (e.k === 'AKS' ? .5 / S.V.s : 0); if (d <= ed) { ed = d; en = i; } }); return en; };

  /* giriş protokolü */
  var iste = function (msg, o) {
    return new Promise(function (res, rej) {
      S.bekle = { msg: msg, o: o || {}, res: res, rej: rej };
      ist.textContent = msg + ':'; ciz();
    });
  };
  var noktaCoz = function (s, son) {
    s = String(s).replace(/\s/g, '').replace(/;/g, ','); var rel = s.charAt(0) === '@'; if (rel) s = s.slice(1); var b = rel ? (son || [0, 0]) : [0, 0], m;
    if ((m = /^(-?\d*\.?\d+)<(-?\d*\.?\d+)$/.exec(s))) { var d = +m[1], a = +m[2] * Math.PI / 180; return [b[0] + d * Math.cos(a), b[1] + d * Math.sin(a)]; }
    if ((m = /^(-?\d*\.?\d+),(-?\d*\.?\d+)$/.exec(s))) return [b[0] + +m[1], b[1] + +m[2]];
    if (!rel && (m = /^(\d*\.?\d+)$/.exec(s)) && son) { var dx = S.imlec[0] - son[0], dy = S.imlec[1] - son[1], l = Math.hypot(dx, dy); if (l < 1e-9) { dx = 1; dy = 0; l = 1; } if (S.ortho) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; l = Math.hypot(dx, dy); } return [son[0] + dx / l * +m[1], son[1] + dy / l * +m[1]]; }
    return null;
  };
  var gir = function (v) {
    v = String(v == null ? '' : v).trim();
    var b = S.bekle;
    if (!b) {
      if (!v) { if (S.sonKomut) { yaz('» ' + S.sonKomut, 'k'); baslat(S.sonKomut); } return; }
      var ad = komutBul(v); if (ad) { yaz('» ' + v.toLocaleUpperCase('tr') + (norm(v) !== ad ? ' (' + ad + ')' : ''), 'k'); baslat(ad); } else yaz('Bilinmeyen komut: ' + v + '. Örnek: LINE, CIRCLE, RECT, OFFSET…', 'h'); return;
    }
    var o = b.o, nv = norm(v);
    yaz('  ' + b.msg + ': ' + (v || '↵'));
    if (!v) { if (o.sec) { var L = S.sec.slice(); S.bekle = null; b.res(L.length ? { tip: 'secim', L: L } : null); return; } S.bekle = null; b.res(o.vars != null ? { tip: o.sayi ? 'sayi' : 'metin', v: o.vars, vars: true } : null); return; }
    if (o.kelime && o.kelime.map(norm).indexOf(nv) >= 0) { S.bekle = null; b.res({ tip: 'kelime', v: nv }); return; }
    if (o.sec && (nv === 'H' || nv === 'HEPSI' || nv === 'ALL')) { S.sec = S.E.map(function (e, i) { return i; }); yaz('  ' + S.sec.length + ' nesne seçildi'); ciz(); return; }
    if (o.sec && (nv === 'S' || nv === 'SON' || nv === 'L')) { if (S.E.length) S.sec = [S.E.length - 1]; ciz(); return; }
    if (o.sayi && /^-?\d*\.?\d+$/.test(v)) { S.bekle = null; b.res({ tip: 'sayi', v: +v }); return; }
    if (o.nokta) { var p = noktaCoz(v, o.son); if (p) { S.bekle = null; b.res({ tip: 'nokta', p: p }); return; } }
    if (o.metin) { S.bekle = null; b.res({ tip: 'metin', v: v }); return; }
    yaz('  Geçersiz giriş. ' + (o.sec ? 'Nesnelere tıkla; H hepsi, S son nesne, Enter seçimi bitirir.' : o.nesne ? 'Nesneye tıkla ya da Enter ile bitir.' : o.nokta ?'Nokta için x,y · @dx,dy · @uzunluk<açı yaz ya da tıkla.' : o.sayi ? 'Bir sayı yaz (ondalık için nokta).' : ''), 'h');
  };
  api.gir = gir;
  var iptal = function () { if (S.bekle) { var b = S.bekle; S.bekle = null; b.rej(IPTAL); } S.sec = []; S.ghost = null; ist.textContent = 'Komut:'; ciz(); };

  /* komut bağlamı */
  var kayit = function () { S.gecmis.push(kopya({ E: S.E, BL: S.BL, KT: S.KT })); if (S.gecmis.length > 80) S.gecmis.shift(); };
  var ctx = {
    S: S, G: G, yaz: yaz, ciz: ciz,
    ekle: function (e) { e.k = e.k || S.akt; S.E.push(e); ciz(); return e; },
    katman: katmanEnsure,
    iste: function (m, o) { return iste(m, o).then(function (r) { return r; }); },
    nokta: function (m, o) { o = Object.assign({ nokta: true }, o || {}); return iste(m, o).then(function (r) { if (!r) return null; if (r.tip === 'kelime') return r.v; if (r.tip === 'nokta') { S.son = r.p; return r.p; } return r; }); },
    sayi: function (m, vars, o) { return iste(m + (vars != null ? ' <' + vars + '>' : ''), Object.assign({ sayi: true, vars: vars }, o || {})).then(function (r) { if (!r) return null; if (r.tip === 'nokta') return r; if (r.tip === 'kelime') return r.v; return r.v; }); },
    metin: function (m, vars, o) { return iste(m + (vars != null ? ' <' + vars + '>' : ''), Object.assign({ metin: true, vars: vars }, o || {})).then(function (r) { return r ? r.v : null; }); },
    sec: function (m) { if (S.sec.length) { var L = S.sec.slice(); yaz('  ' + L.length + ' nesne önceden seçili'); return Promise.resolve(L); } return iste((m || 'Nesneleri seç') + ' [H hepsi, Enter bitir]', { sec: true }).then(function (r) { return r ? r.L : null; }); },
    nesne: function (m, o) { return iste(m, Object.assign({ nesne: true }, o || {})).then(function (r) { if (!r) return null; if (r.tip === 'kelime') return r.v; return r; }); },
    temizSec: function () { S.sec = []; ciz(); },
    katCizF: function () { katCiz(); },
    hepsiniGor: function () { hepsiniGor(); }
  };
  var baslat = function (ad) {
    if (S.calisan) return;
    var K = KOMUT[ad]; S.sonKomut = ad; kayit(); S.ileri = [];
    S.calisan = ad;
    Promise.resolve().then(function () { return K.f(ctx); }).catch(function (e) { if (e !== IPTAL) { yaz('Hata: ' + (e && e.message || e), 'h'); console.error(e); } else yaz('*İptal*'); }).then(function () { S.calisan = null; S.bekle = null; S.ghost = null; S.onizle = null; S.sec = []; ist.textContent = 'Komut:'; katCiz(); ciz(); if (api.degisti) api.degisti(); });
  };
  api.baslat = baslat;
  api.geriAl = function () { if (S.calisan) return; var g = S.gecmis.pop(); if (!g) { yaz('Geri alınacak bir şey yok.', 'h'); return; } S.E = g.E; S.BL = g.BL; S.KT = g.KT; katCiz(); ciz(); yaz('Geri alındı.', 'o'); if (api.degisti) api.degisti(); };
  ctx.geriAl = api.geriAl;

  /* olaylar */
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || (e.key === ' ' && !(S.bekle && S.bekle.o.metin))) { e.preventDefault(); var v = inp.value; inp.value = ''; gir(v); }
    else if (e.key === 'Escape') { e.preventDefault(); inp.value = ''; iptal(); }
    else if (e.key === 'F8') { e.preventDefault(); S.ortho = !S.ortho; yaz('ORTHO ' + (S.ortho ? 'açık' : 'kapalı')); ciz(); }
    else if (e.key === 'F3') { e.preventDefault(); S.osnap = !S.osnap; yaz('Nesne yakalama ' + (S.osnap ? 'açık' : 'kapalı')); ciz(); }
    else if (e.key === 'F7') { e.preventDefault(); S.izgara = !S.izgara; ciz(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); api.geriAl(); }
  });
  var pan = null;
  svg.addEventListener('pointermove', function (e) { var p = U.nokta(svg, e); if (pan) { S.V.x0 = pan.x0 - (p[0] - pan.p[0]) / S.V.s; S.V.y1 = pan.y1 + (p[1] - pan.p[1]) / S.V.s; } imlecGuncel(p[0], p[1]); ciz(); });
  svg.addEventListener('pointerdown', function (e) {
    var p = U.nokta(svg, e);
    if (e.button === 1 || e.button === 2) { e.preventDefault(); pan = { p: p, x0: S.V.x0, y1: S.V.y1 }; svg.setPointerCapture(e.pointerId); return; }
    imlecGuncel(p[0], p[1]); var b = S.bekle, w = S.imlec;
    if (b && b.o.nokta) { yaz('  ' + b.msg + ': ' + f1(w[0]) + ',' + f1(w[1])); S.bekle = null; S.son = w; b.res({ tip: 'nokta', p: w.slice() }); }
    else if (b && b.o.nesne) { var i = isabet(S.ham); if (i >= 0) { S.bekle = null; b.res({ tip: 'nesne', i: i, p: S.ham.slice() }); } }
    else { var j = isabet(S.ham); if (j >= 0) { var k = S.sec.indexOf(j); if (k >= 0) S.sec.splice(k, 1); else S.sec.push(j); if (b && b.o.sec) yaz('  seçili: ' + S.sec.length); } else if (!b) S.sec = []; ciz(); }
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (x) { } }, 0);
  });
  svg.addEventListener('pointerup', function () { pan = null; });
  svg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  svg.addEventListener('wheel', function (e) { e.preventDefault(); var p = U.nokta(svg, e), w = dunya(p[0], p[1]), f = e.deltaY < 0 ? 1.18 : 1 / 1.18; S.V.s *= f; S.V.x0 = w[0] - p[0] / S.V.s; S.V.y1 = w[1] + p[1] / S.V.s; imlecGuncel(p[0], p[1]); ciz(); }, { passive: false });
  svg.addEventListener('pointerleave', function () { S.yak = null; });
  Array.prototype.forEach.call(kap.querySelectorAll('[data-md]'), function (bt) { bt.onclick = function () { var m = bt.getAttribute('data-md'); S[m] = !S[m]; ciz(); inp.focus(); }; });

  /* araç çubuğu */
  api.arac = function (L) { $('.mc-ust').innerHTML = (L || []).map(function (k) { return '<button type="button" data-ak="' + X(k) + '">' + X(k) + '</button>'; }).join('') + '<span class="sag"><button type="button" data-ak2="geri" title="Ctrl+Z">↶ Geri al</button><button type="button" data-ak2="zoom" title="ZOOM E">⤢ Sığdır</button><button type="button" data-ak2="esc">Esc</button></span>'; Array.prototype.forEach.call(kap.querySelectorAll('[data-ak]'), function (b) { b.onclick = function () { if (S.bekle) iptal(); var ad = komutBul(b.getAttribute('data-ak')); if (ad) { yaz('» ' + ad, 'k'); baslat(ad); } inp.focus(); }; }); kap.querySelector('[data-ak2="geri"]').onclick = api.geriAl; kap.querySelector('[data-ak2="zoom"]').onclick = hepsiniGor; kap.querySelector('[data-ak2="esc"]').onclick = iptal; };

  /* yükle / sıfırla */
  api.yukle = function (o) {
    o = o || {}; iptal();
    S.E = kopya(o.E || []); S.BL = kopya(o.BL || {}); S.KT = kopya(o.KT || [{ ad: '0', renk: 'beyaz' }]); if (!S.KT.some(function (k) { return k.ad === '0'; })) S.KT.unshift({ ad: '0', renk: 'beyaz' });
    S.akt = o.akt || S.KT[0].ad; S.gecmis = []; S.son = null; S.sonKomut = null; S.ortho = !!o.ortho;
    var al = o.alan || ayar.alan; if (al) gorAyar(al[0], al[1], al[2], al[3]); else hepsiniGor();
    katCiz(); ciz(); log.innerHTML = '';
  };
  api.E = function () { return duz(S.E, S.BL); };
  api.ham = function () { return S.E; };
  /* tıklama benzetimi (dünya koordinatı) */
  api.tikla = function (w) {
    S.ham = w.slice(); S.imlec = w.slice(); var b = S.bekle;
    if (b && b.o.nokta) { yaz('  ' + b.msg + ': (tık) ' + f1(w[0]) + ',' + f1(w[1])); S.bekle = null; S.son = w; b.res({ tip: 'nokta', p: w.slice() }); }
    else if (b && b.o.nesne) { var i = isabet(w); if (i >= 0) { yaz('  ' + b.msg + ': (tık)'); S.bekle = null; b.res({ tip: 'nesne', i: i, p: w.slice() }); } }
    else { var j = isabet(w); if (j >= 0 && S.sec.indexOf(j) < 0) S.sec.push(j); }
    ciz();
  };
  /* demo: girişleri sırayla yaz; "#x,y" bir tıklamadır */
  api.oynat = function (L, hiz) {
    var dur = false, i = 0; hiz = hiz || 1;
    var adim = function () {
      if (dur || !kap.isConnected) return; if (i >= L.length) { if (api.demoBitti) api.demoBitti(); return; }
      var t = String(L[i++]), j = 0;
      if (t.charAt(0) === '#') { var q = t.slice(1).split(',').map(Number); inp.value = '(tık ' + t.slice(1) + ')'; setTimeout(function () { if (dur) return; inp.value = ''; api.tikla(q); setTimeout(adim, 520 / hiz); }, 380 / hiz); return; }
      var harf = setInterval(function () { if (dur || !kap.isConnected) { clearInterval(harf); return; } j++; inp.value = t.slice(0, j); if (j >= t.length) { clearInterval(harf); setTimeout(function () { if (dur) return; inp.value = ''; gir(t); setTimeout(adim, 520 / hiz); }, 260 / hiz); } }, A.RM ? 1 : 45 / hiz);
      if (!t.length) { clearInterval(harf); inp.value = ''; gir(''); setTimeout(adim, 520 / hiz); }
    };
    adim();
    return function () { dur = true; };
  };
  api.odak = function () { try { inp.focus({ preventScroll: true }); } catch (e) { } };
  gorAyar.apply(null, ayar.alan || [0, 0, 1000, 600]); katCiz(); ciz();
  return api;
};

/* ======================= KOMUTLAR ======================= */
var hazir = function (k, L) { return L.map(function (i) { return k.S.E[i]; }); };
var degistir = function (k, L, f) { L.forEach(function (i) { k.S.E[i] = f(k.S.E[i]); }); k.ciz(); };
var cizgiAl = function (k, r) {
  var e = k.S.E[r.i]; if (!e) return -1;
  if (e.t === 'L') return r.i;
  if (e.t === 'P') { var sg = segler(e), en = 0, ed = 1e9; sg.forEach(function (s, j) { var d = G.segUzak(r.p, s[0], s[1]); if (d < ed) { ed = d; en = j; } }); var yeni = sg.map(function (s) { return { t: 'L', a: s[0].slice(), b: s[1].slice(), k: e.k }; }); k.S.E.splice.apply(k.S.E, [r.i, 1].concat(yeni)); return r.i + en; }
  return -1;
};

tanim('LINE', ['L', 'ÇİZGİ', 'CIZGI'], 'Çizgi', async function (k) {
  var p0 = await k.nokta('İlk nokta'); if (!p0) return; var ilk = p0, n = 0;
  for (;;) { var p = await k.nokta('Sonraki nokta [K kapat]', { son: p0, kelime: ['K', 'C'] }); if (!p) return; if (p === 'K' || p === 'C') { if (n >= 2) k.ekle({ t: 'L', a: p0, b: ilk }); return; } k.ekle({ t: 'L', a: p0, b: p }); p0 = p; n++; }
});
tanim('PLINE', ['PL', 'ÇOKLUÇİZGİ'], 'Çoklu çizgi', async function (k) {
  var p0 = await k.nokta('İlk nokta'); if (!p0) return; var e = { t: 'P', p: [p0], kp: false }; k.S.onizle = [e];
  for (;;) { var p = await k.nokta('Sonraki nokta [K kapat]', { son: e.p[e.p.length - 1], kelime: ['K', 'C'] }); if (!p) break; if (p === 'K' || p === 'C') { e.kp = true; break; } e.p.push(p); k.ciz(); }
  k.S.onizle = null; if (e.p.length > 1) k.ekle(e);
});
tanim('RECT', ['REC', 'REK', 'DİKDÖRTGEN', 'DIKDORTGEN'], 'Dikdörtgen', async function (k) {
  var a = await k.nokta('İlk köşe'); if (!a) return; var on = function (b) { return [{ t: 'P', p: [a, [b[0], a[1]], b, [a[0], b[1]]], kp: true }]; };
  var b = await k.nokta('Karşı köşe (ör. @600,400)', { son: a, onizle: on }); if (!b) return; k.ekle(on(b)[0]);
});
tanim('CIRCLE', ['C', 'DAİRE', 'DAIRE', 'ÇEMBER'], 'Daire', async function (k) {
  var c = await k.nokta('Merkez'); if (!c) return;
  var r = await k.sayi('Yarıçap [Ç çap]', null, { nokta: true, son: c, kelime: ['Ç', 'C', 'D'], onizle: function (w) { return [{ t: 'C', c: c, r: G.d(c, w) }]; } }); if (r == null) return;
  if (r === 'C' || r === 'D') { var d = await k.sayi('Çap'); if (d == null || typeof d !== 'number') return; r = d / 2; }
  if (r.tip === 'nokta') r = G.d(c, r.p); k.ekle({ t: 'C', c: c, r: r });
});
tanim('ARC', ['A', 'YAY'], 'Yay (3 nokta)', async function (k) {
  var p1 = await k.nokta('Başlangıç noktası'); if (!p1) return; var p2 = await k.nokta('İkinci nokta (yay üstünde)', { son: p1 }); if (!p2) return; var p3 = await k.nokta('Bitiş noktası', { son: p2 }); if (!p3) return;
  var cr = G.cember3(p1, p2, p3); if (!cr) { k.yaz('Noktalar aynı doğru üstünde; yay çizilemez.', 'h'); return; }
  var a1 = G.aci(cr.c, p1), a2 = G.aci(cr.c, p3), am = G.aci(cr.c, p2); if (!G.aciIc(am, a1, a2)) { var t = a1; a1 = a2; a2 = t; }
  k.ekle({ t: 'A', c: cr.c, r: cr.r, a1: a1, a2: a2 });
});
tanim('POLYGON', ['POL', 'ÇOKGEN', 'COKGEN'], 'Çokgen', async function (k) {
  var n = await k.sayi('Kenar sayısı', 6); if (typeof n !== 'number' || n < 3) return; var c = await k.nokta('Merkez'); if (!c) return;
  var r = await k.sayi('Çevrel yarıçap', null, { nokta: true, son: c }); if (r == null) return; var a0 = 90; if (r.tip === 'nokta') { a0 = G.aci(c, r.p); r = G.d(c, r.p); }
  var p = []; for (var i = 0; i < n; i++) { var a = (a0 + i * 360 / n) * Math.PI / 180; p.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } k.ekle({ t: 'P', p: p, kp: true });
});
tanim('ERASE', ['E', 'SİL', 'SIL', 'DEL'], 'Sil', async function (k) { var L = await k.sec(); if (!L) return; L.sort(function (a, b) { return b - a; }).forEach(function (i) { k.S.E.splice(i, 1); }); k.yaz(L.length + ' nesne silindi.', 'o'); });
tanim('U', ['UNDO', 'GERİAL', 'GERIAL'], 'Geri al', async function (k) { k.S.gecmis.pop(); setTimeout(k.geriAl, 0); });
var tasiF = function (dx, dy) { return function (e) { return esle(e, function (p) { return [p[0] + dx, p[1] + dy]; }); }; };
tanim('MOVE', ['M', 'TAŞI', 'TASI'], 'Taşı', async function (k) {
  var L = await k.sec(); if (!L) return; var b = await k.nokta('Taban noktası'); if (!b) return; var E0 = hazir(k, L);
  var p = await k.nokta('İkinci nokta (ör. @300,0)', { son: b, onizle: function (w) { return E0.map(tasiF(w[0] - b[0], w[1] - b[1])); } }); if (!p) return; degistir(k, L, tasiF(p[0] - b[0], p[1] - b[1]));
});
tanim('COPY', ['CO', 'CP', 'KOPYALA'], 'Kopyala', async function (k) {
  var L = await k.sec(); if (!L) return; var b = await k.nokta('Taban noktası'); if (!b) return; var E0 = hazir(k, L);
  for (;;) { var p = await k.nokta('İkinci nokta [Enter bitir]', { son: b, onizle: function (w) { return E0.map(tasiF(w[0] - b[0], w[1] - b[1])); } }); if (!p) return; E0.map(tasiF(p[0] - b[0], p[1] - b[1])).forEach(function (e) { k.S.E.push(e); }); k.ciz(); }
});
var donF = function (c, a) { return function (e) { return esle(e, function (p) { return G.don(p, c, a); }, null, function (x) { return x + a; }); }; };
tanim('ROTATE', ['RO', 'DÖNDÜR', 'DONDUR'], 'Döndür', async function (k) {
  var L = await k.sec(); if (!L) return; var c = await k.nokta('Taban noktası'); if (!c) return; var E0 = hazir(k, L);
  var a = await k.sayi('Dönme açısı (derece, saat yönü tersi +)', null, { nokta: true, son: c, onizle: function (w) { return E0.map(donF(c, G.aci(c, w))); } }); if (a == null) return; if (a.tip === 'nokta') a = G.aci(c, a.p); degistir(k, L, donF(c, a));
});
tanim('SCALE', ['SC', 'ÖLÇEKLE', 'OLCEKLE'], 'Ölçekle', async function (k) {
  var L = await k.sec(); if (!L) return; var c = await k.nokta('Taban noktası'); if (!c) return; var f = await k.sayi('Ölçek çarpanı'); if (typeof f !== 'number' || f <= 0) return;
  degistir(k, L, function (e) { return esle(e, function (p) { return [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]; }, function (r) { return r * f; }); });
});
tanim('MIRROR', ['MI', 'AYNALA'], 'Aynala', async function (k) {
  var L = await k.sec(); if (!L) return; var a = await k.nokta('Ayna çizgisinin ilk noktası'); if (!a) return; var b = await k.nokta('İkinci nokta', { son: a }); if (!b) return;
  var sil = await k.metin('Kaynak nesneler silinsin mi? [E/H]', 'H'); var phi = G.aci(a, b);
  var f = function (e) { return esle(e, function (p) { return G.ayna(p, a, b); }, null, function (x) { return 2 * phi - x; }, true); };
  var yeni = hazir(k, L).map(f); if (norm(sil) === 'E') degistir(k, L, f); else { yeni.forEach(function (e) { k.S.E.push(e); }); k.ciz(); }
});
tanim('OFFSET', ['O', 'ÖTELE', 'OTELE'], 'Ötele', async function (k) {
  var d = await k.sayi('Öteleme mesafesi', k.S.ofs); if (typeof d !== 'number') return; k.S.ofs = d;
  for (;;) {
    var r = await k.nesne('Ötelenecek nesneyi seç [Enter bitir]'); if (!r || r.tip !== 'nesne') return; var e = k.S.E[r.i];
    var s = await k.nokta('Hangi taraf? Tıkla'); if (!s) return; var n;
    if (e.t === 'L') { var l = G.d(e.a, e.b), nx = -(e.b[1] - e.a[1]) / l, ny = (e.b[0] - e.a[0]) / l, sg = ((s[0] - e.a[0]) * nx + (s[1] - e.a[1]) * ny) > 0 ? 1 : -1; n = { t: 'L', a: [e.a[0] + nx * d * sg, e.a[1] + ny * d * sg], b: [e.b[0] + nx * d * sg, e.b[1] + ny * d * sg], k: e.k }; }
    else if (e.t === 'C' || e.t === 'A') { var ic = G.d(e.c, s) < e.r; n = kopya(e); n.r = e.r + (ic ? -d : d); if (n.r <= 0) { k.yaz('Yarıçap sıfırın altına iner.', 'h'); continue; } }
    else if (e.t === 'P') { var sgn; if (e.kp) { var icm = G.icinde(s, e.p), ccw = G.alan(e.p) > 0; sgn = (icm === ccw) ? 1 : -1; } else { var s0 = segler(e).reduce(function (m, q) { return G.segUzak(s, q[0], q[1]) < G.segUzak(s, m[0], m[1]) ? q : m; }); sgn = ((s0[1][0] - s0[0][0]) * (s[1] - s0[0][1]) - (s0[1][1] - s0[0][1]) * (s[0] - s0[0][0])) > 0 ? 1 : -1; } n = { t: 'P', p: G.ofset(e.p, d * sgn, e.kp), kp: e.kp, k: e.k }; }
    else { k.yaz('Bu nesne ötelenemez (çizgi, çoklu çizgi, daire ya da yay seç).', 'h'); continue; }
    k.S.E.push(n); k.ciz();
  }
});
var kesimler = function (k, ex, a, b) { var t = []; duz(k.S.E, k.S.BL).forEach(function (e, i) { if (i === ex) return; segler(e).forEach(function (s) { var q = G.kesis(a, b, s[0], s[1]); if (q) t.push(q.t); }); if (e.t === 'C' || e.t === 'A') G.dDaire(a, b, e.c, e.r).forEach(function (u) { if (u >= -1e-9 && u <= 1 + 1e-9) { var pp = G.ara(a, b, u); if (e.t === 'C' || G.aciIc(G.aci(e.c, pp), e.a1, e.a2)) t.push(u); } }); }); return t; };
tanim('TRIM', ['TR', 'BUDA'], 'Buda', async function (k) {
  for (;;) {
    var r = await k.nesne('Budanacak parçaya tıkla [Enter bitir]'); if (!r || r.tip !== 'nesne') return; var i = cizgiAl(k, r); if (i < 0) { k.yaz('Yalnız çizgi ve çoklu çizgi budanabilir.', 'h'); continue; }
    var e = k.S.E[i], tq = G.projT(r.p, e.a, e.b), T = kesimler(k, i, e.a, e.b).filter(function (t) { return t > 1e-6 && t < 1 - 1e-6; });
    if (!T.length) { k.yaz('Kesişen sınır yok; parça budanamaz (SİL kullan).', 'h'); continue; }
    var alt = Math.max.apply(null, T.filter(function (t) { return t < tq; }).concat([0])), ust = Math.min.apply(null, T.filter(function (t) { return t > tq; }).concat([1]));
    var yeni = []; if (alt > 1e-6) yeni.push({ t: 'L', a: e.a, b: G.ara(e.a, e.b, alt), k: e.k }); if (ust < 1 - 1e-6) yeni.push({ t: 'L', a: G.ara(e.a, e.b, ust), b: e.b, k: e.k });
    k.S.E.splice.apply(k.S.E, [i, 1].concat(yeni)); k.ciz();
  }
});
tanim('EXTEND', ['EX', 'UZAT'], 'Uzat', async function (k) {
  for (;;) {
    var r = await k.nesne('Uzatılacak çizginin ucuna yakın tıkla [Enter bitir]'); if (!r || r.tip !== 'nesne') return; var i = cizgiAl(k, r); if (i < 0) continue; var e = k.S.E[i];
    var bUc = G.d(r.p, e.b) < G.d(r.p, e.a), A0 = bUc ? e.a : e.b, B0 = bUc ? e.b : e.a, l = G.d(A0, B0), far = G.ara(A0, B0, 1 + 100000 / Math.max(1, l));
    var T = kesimler(k, i, A0, far).map(function (t) { return t * G.d(A0, far) / l; }).filter(function (t) { return t > 1 + 1e-6; });
    if (!T.length) { k.yaz('Bu yönde uzatılacak sınır yok.', 'h'); continue; }
    var p = G.ara(A0, B0, Math.min.apply(null, T)); if (bUc) e.b = p; else e.a = p; k.ciz();
  }
});
var koseGeo = function (k, r1, r2) {
  var i1 = cizgiAl(k, r1); if (i1 < 0) return null; var i2 = cizgiAl(k, { i: r2.i + (k.S.E.length - 0) * 0, p: r2.p }); return { i1: i1, i2: i2 };
};
var ikiCizgi = async function (k, msg, opt) {
  var r1; for (;;) { r1 = await k.nesne('İlk çizgi' + msg, { kelime: opt.kelime }); if (!r1) return null; if (r1.tip === 'nesne') break; await opt.ayar(r1); }
  var ia = cizgiAl(k, r1); if (ia < 0) { k.yaz('Çizgi seç.', 'h'); return null; } var e1 = k.S.E[ia], p1 = r1.p;
  var r2 = await k.nesne('İkinci çizgi'); if (!r2 || r2.tip !== 'nesne') return null; var n0 = k.S.E.length, ib = cizgiAl(k, r2); if (ib < 0) { k.yaz('Çizgi seç.', 'h'); return null; }
  ia = k.S.E.indexOf(e1); var e2 = k.S.E[ib];
  var X0 = G.kesis(e1.a, e1.b, e2.a, e2.b, true); if (!X0) { k.yaz('Çizgiler paralel.', 'h'); return null; }
  var tut = function (e, p) { var tx = G.projT(X0.p, e.a, e.b), tp = G.projT(p, e.a, e.b); return tp < tx ? { uz: e.a, ucB: true } : { uz: e.b, ucB: false }; };
  return { e1: e1, e2: e2, X: X0.p, t1: tut(e1, p1), t2: tut(e2, r2.p) };
};
tanim('FILLET', ['F', 'YUVARLA', 'RADYUS'], 'Köşe birleştir / yuvarla', async function (k) {
  var R = k.S.fr; k.yaz('Yarıçap = ' + R);
  var g = await ikiCizgi(k, ' [Y yarıçap]', { kelime: ['Y', 'R'], ayar: async function () { var v = await k.sayi('Yuvarlama yarıçapı', R); if (typeof v === 'number') { R = v; k.S.fr = v; } } }); if (!g) return;
  var kur = function (e, t, p) { if (t.ucB) e.b = p; else e.a = p; };
  if (R <= 0) { kur(g.e1, g.t1, g.X); kur(g.e2, g.t2, g.X); k.ciz(); return; }
  var u1 = [g.t1.uz[0] - g.X[0], g.t1.uz[1] - g.X[1]], u2 = [g.t2.uz[0] - g.X[0], g.t2.uz[1] - g.X[1]], l1 = Math.hypot(u1[0], u1[1]), l2 = Math.hypot(u2[0], u2[1]); u1 = [u1[0] / l1, u1[1] / l1]; u2 = [u2[0] / l2, u2[1] / l2];
  var th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))), dd = R / Math.tan(th / 2); if (dd > l1 || dd > l2) { k.yaz('Yarıçap bu çizgiler için çok büyük.', 'h'); return; }
  var T1 = [g.X[0] + u1[0] * dd, g.X[1] + u1[1] * dd], T2 = [g.X[0] + u2[0] * dd, g.X[1] + u2[1] * dd], bs = [u1[0] + u2[0], u1[1] + u2[1]], bl = Math.hypot(bs[0], bs[1]), hc = R / Math.sin(th / 2), C = [g.X[0] + bs[0] / bl * hc, g.X[1] + bs[1] / bl * hc];
  kur(g.e1, g.t1, T1); kur(g.e2, g.t2, T2); var a1 = G.aci(C, T1), a2 = G.aci(C, T2); if (((a2 - a1) % 360 + 360) % 360 > 180) { var t = a1; a1 = a2; a2 = t; }
  k.ekle({ t: 'A', c: C, r: R, a1: a1, a2: a2, k: g.e1.k });
});
tanim('CHAMFER', ['CHA', 'PAH'], 'Pah kır', async function (k) {
  var D = k.S.cm; k.yaz('Pah mesafesi = ' + D);
  var g = await ikiCizgi(k, ' [M mesafe]', { kelime: ['M', 'D'], ayar: async function () { var v = await k.sayi('Pah mesafesi', D); if (typeof v === 'number') { D = v; k.S.cm = v; } } }); if (!g) return;
  var nok = function (t) { var u = [t.uz[0] - g.X[0], t.uz[1] - g.X[1]], l = Math.hypot(u[0], u[1]); return [g.X[0] + u[0] / l * D, g.X[1] + u[1] / l * D]; };
  var P1 = nok(g.t1), P2 = nok(g.t2); if (g.t1.ucB) g.e1.b = P1; else g.e1.a = P1; if (g.t2.ucB) g.e2.b = P2; else g.e2.a = P2; k.ekle({ t: 'L', a: P1, b: P2, k: g.e1.k });
});
tanim('ARRAYRECT', ['AR', 'DİZİ', 'DIZI', 'ARRAY'], 'Dikdörtgen dizi', async function (k) {
  var L = await k.sec(); if (!L) return; var sr = await k.sayi('Satır sayısı', 1), st = await k.sayi('Sütun sayısı', 3); if (typeof sr !== 'number' || typeof st !== 'number') return;
  var dy = sr > 1 ? await k.sayi('Satır aralığı (Y)', 100) : 0, dx = st > 1 ? await k.sayi('Sütun aralığı (X)', 100) : 0; var E0 = hazir(k, L);
  for (var i = 0; i < sr; i++) for (var j = 0; j < st; j++) { if (!i && !j) continue; E0.map(tasiF(j * dx, i * dy)).forEach(function (e) { k.S.E.push(e); }); } k.ciz();
});
tanim('ARRAYPOLAR', ['AP', 'DAİRESELDİZİ', 'KUTUPSAL'], 'Dairesel dizi', async function (k) {
  var L = await k.sec(); if (!L) return; var c = await k.nokta('Dizi merkezi'); if (!c) return; var n = await k.sayi('Toplam adet', 6), ac = await k.sayi('Doldurulacak açı', 360); if (typeof n !== 'number') return;
  var E0 = hazir(k, L), adim = ac >= 360 ? 360 / n : ac / Math.max(1, n - 1); for (var i = 1; i < n; i++) E0.map(donF(c, adim * i)).forEach(function (e) { k.S.E.push(e); }); k.ciz();
});
tanim('STRETCH', ['S', 'ESNET', 'UZATKISALT'], 'Esnet', async function (k) {
  var a = await k.nokta('Kesişen pencerenin ilk köşesi'); if (!a) return; var b = await k.nokta('Karşı köşe', { son: a }); if (!b) return;
  var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), ic = function (p) { return p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1; };
  var t = await k.nokta('Taban noktası'); if (!t) return; var s = await k.nokta('İkinci nokta', { son: t }); if (!s) return; var dx = s[0] - t[0], dy = s[1] - t[1], m = function (p) { return ic(p) ? [p[0] + dx, p[1] + dy] : p; };
  var n = 0; k.S.E = k.S.E.map(function (e) { if (e.t === 'L' && (ic(e.a) || ic(e.b))) { n++; return Object.assign({}, e, { a: m(e.a), b: m(e.b) }); } if ((e.t === 'P' || e.t === 'H') && e.p.some(ic)) { n++; return Object.assign({}, e, { p: e.p.map(m) }); } if (e.t === 'D' && (ic(e.a) || ic(e.b))) { n++; return Object.assign({}, e, { a: m(e.a), b: m(e.b), q: ic(e.q) ? m(e.q) : e.q }); } if ((e.c && ic(e.c)) || (e.t === 'T' && ic(e.p)) || (e.t === 'B' && ic(e.p))) { n++; return tasiF(dx, dy)(e); } return e; });
  k.yaz(n + ' nesne esnetildi.', 'o'); k.ciz();
});
tanim('BREAK', ['BR', 'KIR'], 'Kır', async function (k) {
  var r = await k.nesne('Kırılacak çizgi'); if (!r || r.tip !== 'nesne') return; var i = cizgiAl(k, r); if (i < 0) return; var e = k.S.E[i];
  var p1 = await k.nokta('İlk kırma noktası'); if (!p1) return; var p2 = await k.nokta('İkinci kırma noktası'); if (!p2) return;
  var t1 = Math.max(0, Math.min(1, G.projT(p1, e.a, e.b))), t2 = Math.max(0, Math.min(1, G.projT(p2, e.a, e.b))), lo = Math.min(t1, t2), hi = Math.max(t1, t2), y = [];
  if (lo > 1e-6) y.push({ t: 'L', a: e.a, b: G.ara(e.a, e.b, lo), k: e.k }); if (hi < 1 - 1e-6) y.push({ t: 'L', a: G.ara(e.a, e.b, hi), b: e.b, k: e.k }); k.S.E.splice.apply(k.S.E, [i, 1].concat(y)); k.ciz();
});
tanim('EXPLODE', ['X', 'PATLAT'], 'Patlat', async function (k) {
  var L = await k.sec(); if (!L) return; var y = []; L.sort(function (a, b) { return b - a; }).forEach(function (i) { var e = k.S.E[i]; var p = e.t === 'P' ? segler(e).map(function (s) { return { t: 'L', a: s[0], b: s[1], k: e.k }; }) : e.t === 'B' ? blokAc(e, k.S.BL) : [e]; k.S.E.splice.apply(k.S.E, [i, 1].concat(p)); }); k.ciz(); k.yaz('Patlatıldı.', 'o');
});
tanim('TEXT', ['T', 'DT', 'YAZI'], 'Yazı', async function (k) {
  var p = await k.nokta('Başlangıç noktası'); if (!p) return; var h = await k.sayi('Yazı yüksekliği', k.S.yh || 25); if (typeof h !== 'number') return; k.S.yh = h; var s = await k.metin('Metin'); if (!s) return; k.ekle({ t: 'T', p: p, h: h, s: s });
});
var olcuKomut = function (hiza) {
  return async function (k) {
    var a = await k.nokta('İlk uzatma çizgisi başlangıcı'); if (!a) return; var b = await k.nokta('İkinci nokta', { son: a }); if (!b) return;
    var tip = function (q) { if (hiza) return 'h'; var e = .5, inX = q[0] >= Math.min(a[0], b[0]) - e && q[0] <= Math.max(a[0], b[0]) + e, inY = q[1] >= Math.min(a[1], b[1]) - e && q[1] <= Math.max(a[1], b[1]) + e; if (inX && !inY) return 'x'; if (inY && !inX) return 'y'; return Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 'x' : 'y'; };
    var q = await k.nokta('Ölçü çizgisinin yeri', { onizle: function (w) { return [{ t: 'D', a: a, b: b, q: w, y: tip(w), k: k.S.akt }]; } }); if (!q) return;
    var y = tip(q); k.ekle({ t: 'D', a: a, b: b, q: q, y: y });
    if (hiza) return;
    for (;;) { var c = await k.nokta('Zincir: sonraki nokta [Enter bitir]', { son: b }); if (!c) return; k.ekle({ t: 'D', a: b, b: c, q: q, y: y }); b = c; }
  };
};
tanim('DIMLIN', ['DLI', 'DIM', 'ÖLÇÜ', 'OLCU'], 'Doğrusal ölçü (zincir)', olcuKomut(false));
tanim('DIMALI', ['DAL', 'HİZALI'], 'Hizalı ölçü', olcuKomut(true));
tanim('AREA', ['AA', 'ALAN'], 'Alan ölç', async function (k) {
  var r = await k.nokta('İlk köşe [N nesne]', { kelime: ['N', 'O'] }); if (!r) return; var P = [];
  if (r === 'N' || r === 'O') { var n = await k.nesne('Kapalı nesne seç'); if (!n || n.tip !== 'nesne') return; var e = k.S.E[n.i]; if (e.t === 'C') { k.yaz('Alan = ' + f1(Math.PI * e.r * e.r / 10000) + ' m² · Çevre = ' + f1(2 * Math.PI * e.r / 100) + ' m', 'o'); k.S.sonAlan = Math.PI * e.r * e.r; return; } if (!(e.t === 'P' && e.kp)) { k.yaz('Kapalı çoklu çizgi ya da daire seç.', 'h'); return; } P = e.p; }
  else { P = [r]; for (;;) { var p = await k.nokta('Sonraki köşe [Enter hesapla]', { son: P[P.length - 1] }); if (!p) break; P.push(p); } }
  if (P.length < 3) return; var a = Math.abs(G.alan(P)); k.S.sonAlan = a; k.yaz('Alan = ' + f1(a / 10000) + ' m² · Çevre = ' + f1(G.cevre(P, true) / 100) + ' m', 'o');
});
tanim('DIST', ['DI', 'MESAFE'], 'Mesafe ölç', async function (k) { var a = await k.nokta('İlk nokta'); if (!a) return; var b = await k.nokta('İkinci nokta', { son: a }); if (!b) return; k.yaz('Mesafe = ' + f1(G.d(a, b)) + ' · ΔX = ' + f1(b[0] - a[0]) + ' · ΔY = ' + f1(b[1] - a[1]) + ' · açı = ' + f1(G.aci(a, b)) + '°', 'o'); });
tanim('ID', ['NOKTA'], 'Nokta koordinatı', async function (k) { var a = await k.nokta('Nokta'); if (!a) return; k.yaz('X = ' + f1(a[0]) + '  Y = ' + f1(a[1]), 'o'); });
tanim('LIST', ['LI', 'LİSTE', 'LISTE'], 'Nesne bilgisi', async function (k) { var L = await k.sec(); if (!L) return; hazir(k, L).forEach(function (e) { var ad = { L: 'Çizgi', P: 'Çoklu çizgi', C: 'Daire', A: 'Yay', T: 'Yazı', D: 'Ölçü', H: 'Tarama', B: 'Blok' }[e.t]; var b = e.t === 'L' ? ' uzunluk ' + f1(G.d(e.a, e.b)) : e.t === 'C' ? ' r=' + f1(e.r) + ' alan ' + f1(Math.PI * e.r * e.r / 10000) + ' m²' : e.t === 'P' ? ' ' + e.p.length + ' köşe' + (e.kp ? ', alan ' + f1(Math.abs(G.alan(e.p)) / 10000) + ' m²' : '') : e.t === 'B' ? ' ' + e.ad : ''; k.yaz(ad + ' · katman ' + e.k + b, 'o'); }); });
var kapaliBul = function (k, p) { var en = null, ea = 1e18; k.S.E.forEach(function (e) { if (e.t === 'P' && e.kp && G.icinde(p, e.p)) { var a = Math.abs(G.alan(e.p)); if (a < ea) { ea = a; en = e.p; } } if (e.t === 'C' && G.d(e.c, p) < e.r) { var a2 = Math.PI * e.r * e.r; if (a2 < ea) { ea = a2; en = []; for (var i = 0; i < 48; i++) en.push([e.c[0] + e.r * Math.cos(i * Math.PI / 24), e.c[1] + e.r * Math.sin(i * Math.PI / 24)]); } } }); return en; };
tanim('HATCH', ['H', 'BH', 'TARA', 'TARAMA'], 'Tarama', async function (k) {
  var d = norm(await k.metin('Desen [TUGLA/BETON/YALITIM/TOPRAK/CAM/SERAMIK/AHSAP/DOLU]', k.S.desen || 'TUGLA')).toLowerCase(); d = { tugla: 'tugla', beton: 'beton', yalitim: 'yalitim', toprak: 'toprak', cam: 'cam', seramik: 'seramik', ahsap: 'ahsap', dolu: 'dolu', solid: 'dolu' }[d] || 'tugla'; k.S.desen = d.toUpperCase();
  for (;;) { var p = await k.nokta('Kapalı alanın içine tıkla [Enter bitir]'); if (!p) return; var P = kapaliBul(k, p); if (!P) { k.yaz('Kapalı sınır bulunamadı. Sınır çoklu çizgi (PLINE, RECT) ya da daire olmalı.', 'h'); continue; } k.ekle({ t: 'H', p: P.map(function (q) { return q.slice(); }), d: d }); }
});
tanim('BLOCK', ['B', 'BLOK', 'BMAKE'], 'Blok oluştur', async function (k) {
  var ad = await k.metin('Blok adı'); if (!ad) return; ad = ad.toLocaleUpperCase('tr'); var b = await k.nokta('Taban (ekleme) noktası'); if (!b) return; var L = await k.sec(); if (!L) return;
  k.S.BL[ad] = { E: hazir(k, L).map(tasiF(-b[0], -b[1])) }; L.sort(function (x, y) { return y - x; }).forEach(function (i) { k.S.E.splice(i, 1); }); k.S.E.push({ t: 'B', ad: ad, p: b, s: 1, rot: 0, k: k.S.akt }); k.ciz(); k.yaz('Blok ' + ad + ' oluşturuldu (' + L.length + ' nesne).', 'o');
});
tanim('INSERT', ['I', 'EKLE', 'BLOKEKLE'], 'Blok ekle', async function (k) {
  var ads = Object.keys(k.S.BL); if (!ads.length) { k.yaz('Önce BLOCK ile blok oluştur.', 'h'); return; } k.yaz('Bloklar: ' + ads.join(', '));
  var ad = await k.metin('Blok adı', ads[ads.length - 1]); if (!ad) return; ad = ad.toLocaleUpperCase('tr'); if (!k.S.BL[ad]) { k.yaz('Böyle bir blok yok.', 'h'); return; }
  for (;;) { var p = await k.nokta('Ekleme noktası [Enter bitir]', { onizle: function (w) { return blokAc({ t: 'B', ad: ad, p: w, s: 1, rot: 0, k: k.S.akt }, k.S.BL); } }); if (!p) return; var s = await k.sayi('Ölçek', 1), r = await k.sayi('Döndürme açısı', 0); k.ekle({ t: 'B', ad: ad, p: p, s: typeof s === 'number' ? s : 1, rot: typeof r === 'number' ? r : 0 }); }
});
tanim('LAYER', ['LA', 'KATMAN'], 'Katman', async function (k) {
  var ad = await k.metin('Katman adı (yoksa oluşturulur ve etkin olur)'); if (!ad) return; ad = ad.toLocaleUpperCase('tr').replace(/\s+/g, '-');
  if (!k.S.KT.some(function (x) { return x.ad === ad; })) { var r = (await k.metin('Renk [beyaz/kırmızı/sarı/yeşil/camgöbeği/mavi/mor/gri/turuncu]', 'beyaz') || 'beyaz').toLocaleLowerCase('tr'); if (!RENK[r]) r = 'beyaz'; k.S.KT.push({ ad: ad, renk: r }); k.yaz('Katman ' + ad + ' (' + r + ') oluşturuldu.', 'o'); }
  k.S.akt = ad; k.yaz('Etkin katman: ' + ad, 'o'); k.katCizF();
});
tanim('MATCHPROP', ['MA', 'EŞLE', 'ESLE'], 'Özellik eşle', async function (k) { var r = await k.nesne('Kaynak nesne'); if (!r || r.tip !== 'nesne') return; var src = k.S.E[r.i]; k.S.sec = []; var L = await k.iste('Hedef nesneleri seç [Enter bitir]', { sec: true }); if (!L) return; L.L.forEach(function (i) { k.S.E[i].k = src.k; }); k.yaz(L.L.length + ' nesne ' + src.k + ' katmanına alındı.', 'o'); });
tanim('CHLAYER', ['KATMANADEGIS', 'KD'], 'Katmanını değiştir', async function (k) { var L = await k.sec(); if (!L) return; var ad = (await k.metin('Hedef katman', k.S.akt) || '').toLocaleUpperCase('tr'); if (!k.S.KT.some(function (x) { return x.ad === ad; })) { k.yaz('Böyle bir katman yok.', 'h'); return; } L.forEach(function (i) { k.S.E[i].k = ad; }); k.yaz(L.length + ' nesne ' + ad + ' katmanına taşındı.', 'o'); });
tanim('ZOOM', ['Z', 'YAKINLAŞ'], 'Yakınlaştır', async function (k) { k.S.gecmis.pop(); k.yaz('Tüm çizim ekrana sığdırıldı. Fare tekerleğiyle yakınlaş, sağ tuşla kaydır.'); k.hepsiniGor && k.hepsiniGor(); });
tanim('ORTHO', ['DİK', 'DIK'], 'Dik çizim', async function (k) { k.S.gecmis.pop(); k.S.ortho = !k.S.ortho; k.yaz('ORTHO ' + (k.S.ortho ? 'açık' : 'kapalı'), 'o'); });
tanim('OSNAP', ['OS', 'YAKALA'], 'Nesne yakalama', async function (k) { k.S.gecmis.pop(); k.S.osnap = !k.S.osnap; k.yaz('Nesne yakalama ' + (k.S.osnap ? 'açık' : 'kapalı'), 'o'); });
/* ---------------- mimari komutlar ---------------- */
tanim('DUVAR', ['WALL', 'DV', 'DU'], 'Duvar', async function (k) {
  var t = await k.sayi('Duvar kalınlığı', k.S.dk || 20); if (typeof t !== 'number') return; k.S.dk = t; k.katman('DUVAR', 'beyaz');
  var p0 = await k.nokta('Duvar ekseni: ilk nokta'); if (!p0) return; var P = [p0], kp = false;
  var on = function (L, kap) { if (L.length < 2) return []; return [{ t: 'P', p: G.ofset(L, t / 2, kap), kp: kap, k: 'DUVAR' }, { t: 'P', p: G.ofset(L, -t / 2, kap), kp: kap, k: 'DUVAR' }]; };
  for (;;) { var p = await k.nokta('Sonraki nokta [K kapat]', { son: P[P.length - 1], kelime: ['K', 'C'], onizle: function (w) { return on(P.concat([w]), false); } }); if (!p) break; if (p === 'K' || p === 'C') { kp = true; break; } P.push(p); }
  if (P.length < 2) return; on(P, kp).forEach(function (e) { k.ekle(e); });
  if (!kp) { var a = G.ofset(P, t / 2, false), b = G.ofset(P, -t / 2, false); k.ekle({ t: 'L', a: a[0], b: b[0], k: 'DUVAR' }); k.ekle({ t: 'L', a: a[a.length - 1], b: b[b.length - 1], k: 'DUVAR' }); }
});
tanim('AKS', ['GRID', 'AKSLAR'], 'Aks sistemi', async function (k) {
  var o = await k.nokta('Başlangıç noktası <0,0>'); o = o || [0, 0]; k.katman('AKS', 'kırmızı');
  var xs = (await k.metin('X yönü aks aralıkları (boşlukla, ör. 400 400 350)') || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(function (v) { return v > 0; });
  var ys = (await k.metin('Y yönü aks aralıkları') || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(function (v) { return v > 0; });
  var X0 = [0], Y0 = [0]; xs.forEach(function (v) { X0.push(X0[X0.length - 1] + v); }); ys.forEach(function (v) { Y0.push(Y0[Y0.length - 1] + v); });
  var W2 = X0[X0.length - 1], H2 = Y0[Y0.length - 1], u = 120;
  X0.forEach(function (x, i) { k.ekle({ t: 'L', a: [o[0] + x, o[1] - u], b: [o[0] + x, o[1] + H2 + u], k: 'AKS' }); k.ekle({ t: 'C', c: [o[0] + x, o[1] + H2 + u + 30], r: 30, k: 'AKS' }); k.ekle({ t: 'T', p: [o[0] + x - 9, o[1] + H2 + u + 20], h: 26, s: String(i + 1), k: 'AKS' }); });
  Y0.forEach(function (y, i) { k.ekle({ t: 'L', a: [o[0] - u, o[1] + y], b: [o[0] + W2 + u, o[1] + y], k: 'AKS' }); k.ekle({ t: 'C', c: [o[0] - u - 30, o[1] + y], r: 30, k: 'AKS' }); k.ekle({ t: 'T', p: [o[0] - u - 39, o[1] + y - 10], h: 26, s: 'ABCDEFGHIJKLMN'[i], k: 'AKS' }); });
  k.yaz((X0.length) + ' × ' + (Y0.length) + ' aks çizildi.', 'o');
});
tanim('KOLON', ['COLUMN', 'KL'], 'Kolon', async function (k) {
  var b = (await k.metin('Kolon boyutu (genişlik x derinlik)', '30x30') || '30x30').toLowerCase().split(/[x×*]/).map(Number), w = b[0] || 30, d = b[1] || w; k.katman('KOLON', 'turuncu');
  for (;;) { var p = await k.nokta('Kolon merkezi [Enter bitir]'); if (!p) return; var P = [[p[0] - w / 2, p[1] - d / 2], [p[0] + w / 2, p[1] - d / 2], [p[0] + w / 2, p[1] + d / 2], [p[0] - w / 2, p[1] + d / 2]]; k.ekle({ t: 'H', p: P, d: 'dolu', k: 'KOLON' }); k.ekle({ t: 'P', p: P, kp: true, k: 'KOLON' }); }
});
tanim('KAPI', ['DOOR', 'KP'], 'Kapı', async function (k) {
  k.katman('KAPI-PENCERE', 'sarı');
  var m = await k.nokta('Menteşe noktası'); if (!m) return; var u = await k.nokta('Kapalı kanadın ucu (genişlik)', { son: m }); if (!u) return; var w = G.d(m, u);
  var s = await k.nokta('Açılış tarafı (tıkla)', { onizle: function (q) { return kapiGeo(m, u, q, w); } }); if (!s) return; kapiGeo(m, u, s, w).forEach(function (e) { k.ekle(e); }); k.yaz('Kapı ' + f1(w) + ' cm.', 'o');
});
var kapiGeo = function (m, u, s, w) { var dx = (u[0] - m[0]) / w, dy = (u[1] - m[1]) / w, nx = -dy, ny = dx; if ((s[0] - m[0]) * nx + (s[1] - m[1]) * ny < 0) { nx = -nx; ny = -ny; } var a = [m[0] + nx * w, m[1] + ny * w], a1 = G.aci(m, u), a2 = G.aci(m, a); if (((a2 - a1) % 360 + 360) % 360 > 180) { var t = a1; a1 = a2; a2 = t; } return [{ t: 'L', a: m, b: a, k: 'KAPI-PENCERE' }, { t: 'A', c: m, r: w, a1: a1, a2: a2, k: 'KAPI-PENCERE' }]; };
tanim('PENCERE', ['WINDOW', 'PN'], 'Pencere', async function (k) {
  k.katman('KAPI-PENCERE', 'sarı'); var a = await k.nokta('Duvar ekseninde pencere başlangıcı'); if (!a) return; var b = await k.nokta('Pencere sonu', { son: a }); if (!b) return; var t = await k.sayi('Duvar kalınlığı', k.S.dk || 20); if (typeof t !== 'number') return;
  [t / 2, 4, -4, -t / 2].forEach(function (o) { var P = G.ofset([a, b], o, false); k.ekle({ t: 'L', a: P[0], b: P[1], k: 'KAPI-PENCERE' }); }); var p1 = G.ofset([a, b], t / 2, false), p2 = G.ofset([a, b], -t / 2, false); k.ekle({ t: 'L', a: p1[0], b: p2[0], k: 'KAPI-PENCERE' }); k.ekle({ t: 'L', a: p1[1], b: p2[1], k: 'KAPI-PENCERE' });
});
tanim('MERDIVEN', ['STAIR', 'MRD', 'MERDİVEN'], 'Merdiven', async function (k) {
  k.katman('MERDIVEN', 'camgöbeği'); var p = await k.nokta('Merdiven başlangıcı (ilk rıht, sol köşe)'); if (!p) return; var y = await k.nokta('Çıkış yönü (tıkla ya da @100<0)', { son: p }); if (!y) return;
  var wd = await k.sayi('Merdiven genişliği', 120), n = await k.sayi('Rıht sayısı', 18), a = await k.sayi('Basamak genişliği', 28); if (typeof wd !== 'number' || typeof n !== 'number' || typeof a !== 'number') return;
  var ang = G.aci(p, y), L = (n - 1) * a, f = function (x, yy) { return G.don([p[0] + x, p[1] + yy], p, ang); };
  k.ekle({ t: 'P', p: [f(0, 0), f(L, 0), f(L, -wd), f(0, -wd)], kp: true, k: 'MERDIVEN' }); for (var i = 1; i < n - 1; i++) k.ekle({ t: 'L', a: f(i * a, 0), b: f(i * a, -wd), k: 'MERDIVEN' });
  k.ekle({ t: 'L', a: f(a / 2, -wd / 2), b: f(L - a / 2, -wd / 2), k: 'MERDIVEN' }); k.ekle({ t: 'L', a: f(L - a / 2, -wd / 2), b: f(L - a * 1.3, -wd / 2 + a * .4), k: 'MERDIVEN' }); k.ekle({ t: 'L', a: f(L - a / 2, -wd / 2), b: f(L - a * 1.3, -wd / 2 - a * .4), k: 'MERDIVEN' });
  k.yaz('Merdiven: ' + n + ' rıht, kol boyu ' + f1(L) + ' cm.', 'o');
});
tanim('KOT', ['LEVEL', 'KT'], 'Kot işareti', async function (k) {
  for (;;) { var p = await k.nokta('Kot noktası [Enter bitir]'); if (!p) return; var v = await k.metin('Kot değeri', '±0.00'); if (v == null) return; k.ekle({ t: 'P', p: [p, [p[0] - 12, p[1] + 18], [p[0] + 12, p[1] + 18]], kp: true }); k.ekle({ t: 'T', p: [p[0] + 18, p[1] + 4], h: 18, s: v.replace('.', ',') }); }
});
tanim('MAHAL', ['ROOM', 'ODA', 'MH'], 'Mahal etiketi', async function (k) {
  for (;;) { var p = await k.nokta('Mahallin içine tıkla [Enter bitir]'); if (!p) return; var P = kapaliBul(k, p); if (!P) { k.yaz('Kapalı sınır bulunamadı (sınır çoklu çizgi olmalı).', 'h'); continue; } var ad = await k.metin('Mahal adı', 'ODA'); if (!ad) return; var a = Math.abs(G.alan(P)) / 10000; k.ekle({ t: 'T', p: p, h: 22, s: ad }); k.ekle({ t: 'T', p: [p[0], p[1] - 32], h: 18, s: f1(a) + ' m²' }); }
});

/* ======================= KONTROL YARDIMCILARI ======================= */
var K = {
  tol: 2,
  seg: function (E) { var o = []; E.forEach(function (e) { segler(e).forEach(function (s) { o.push(s); }); }); return o; },
  esit: function (p, q, t) { return G.d(p, q) <= (t == null ? K.tol : t); },
  /* a–b doğru parçası çizilmiş mi? (çizgi ya da çoklu çizgi kenarı; parçalı çizim de kabul) */
  cizgi: function (E, a, b, t) { t = t == null ? K.tol : t; var S = K.seg(E); if (S.some(function (s) { return (K.esit(s[0], a, t) && K.esit(s[1], b, t)) || (K.esit(s[0], b, t) && K.esit(s[1], a, t)); })) return true; var L = G.d(a, b), kap = 0, dd = function (p) { return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / (L || 1); }; S.forEach(function (s) { if (dd(s[0]) <= t && dd(s[1]) <= t) { var t0 = G.projT(s[0], a, b), t1 = G.projT(s[1], a, b), lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(1, Math.max(t0, t1)); if (hi > lo) kap += (hi - lo) * L; } }); return kap >= L - Math.min(t * 2, L * .1); },
  daire: function (E, c, r, t) { t = t == null ? K.tol : t; return E.some(function (e) { return e.t === 'C' && K.esit(e.c, c, t) && Math.abs(e.r - r) <= t; }); },
  yay: function (E, c, r, t) { t = t == null ? K.tol : t; return E.some(function (e) { return e.t === 'A' && K.esit(e.c, c, t) && Math.abs(e.r - r) <= t; }); },
  dik: function (E, x0, y0, x1, y1, t) { return [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]].every(function (s) { return K.cizgi(E, s[0], s[1], t); }); },
  kapali: function (E) { return E.filter(function (e) { return e.t === 'P' && e.kp; }); },
  say: function (E, t, k) { return E.filter(function (e) { return (!t || e.t === t) && (!k || e.k === k); }).length; },
  katmanVar: function (S, ad, renk) { return S.KT.some(function (k) { return k.ad === ad && (!renk || k.renk === renk); }); },
  metin: function (E, s) { s = norm(s); return E.some(function (e) { return e.t === 'T' && norm(e.s).indexOf(s) >= 0; }); },
  olcu: function (E, v, t, MC) { t = t == null ? 1 : t; return E.some(function (e) { return e.t === 'D' && Math.abs(MC.olcuDeger(e) - v) <= t; }); },
  olcuSay: function (E) { return E.filter(function (e) { return e.t === 'D'; }).length; },
  tarama: function (E, d) { return E.some(function (e) { return e.t === 'H' && (!d || e.d === d); }); },
  sinir: function (E) { var xs = [], ys = []; K.seg(E).forEach(function (s) { xs.push(s[0][0], s[1][0]); ys.push(s[0][1], s[1][1]); }); E.forEach(function (e) { if (e.c) { xs.push(e.c[0] - e.r, e.c[0] + e.r); ys.push(e.c[1] - e.r, e.c[1] + e.r); } }); return xs.length ? [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)] : null; },
  uzunluk: function (E, k) { return K.seg(E.filter(function (e) { return !k || e.k === k; })).reduce(function (s, q) { return s + G.d(q[0], q[1]); }, 0); },
  /* ölçüt listesi → puan */
  puan: function (L) { var t = 0, p = 0; L.forEach(function (x) { var w = x[2] || 1; t += w; if (x[0]) p += w; }); return { puan: t ? Math.round(p / t * 100) : 0, notlar: L.map(function (x) { return [!!x[0], x[1]]; }) }; }
};

A.MC = { olustur: olustur, KOMUT: KOMUT, G: G, K: K, norm: norm, RENK: RENK, komutBul: komutBul };
})();
