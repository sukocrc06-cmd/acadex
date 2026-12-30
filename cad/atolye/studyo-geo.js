/* ===================== PROJE STÜDYOSU · 3B GEOMETRİ HESABI (studyo-geo.js), 26.12.2026 =====================
   Saf hesap: DOM ve three.js yok, tests/atolye-studyo-3b.js Node'da koşar. Ölçüler metre; x doğuya, y güneye (arsa planıyla aynı).
   Kütle blokları üst üste binebilir: her kat, blok kenarlarından kurulan ızgarada BİRLEŞİM olarak okunur; döşeme, duvar ve çatı bu birleşimden çıkar
   (çakışan yüz, iç duvar ve titreyen yüzey oluşmaz). */
(function (W) {
'use strict';
var G = W.STGEO = {};
var yuv = function (v) { return Math.round(v * 1e4) / 1e4; };
var tekil = function (L) { return L.map(yuv).sort(function (a, b) { return a - b; }).filter(function (v, i, A) { return !i || v - A[i - 1] > 1e-3; }); };

/* f. katta dolu hücreler */
G.izgara = function (B, f) {
  var L = B.filter(function (b) { return b.kat > f && b.w > 0 && b.d > 0; }), xs = [], ys = [];
  L.forEach(function (b) { xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.d); }); xs = tekil(xs); ys = tekil(ys);
  var D = []; for (var i = 0; i < xs.length - 1; i++) { D.push([]); for (var j = 0; j < ys.length - 1; j++) { var cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; D[i].push(L.some(function (b) { return cx > b.x && cx < b.x + b.w && cy > b.y && cy < b.y + b.d; })); } }
  return { xs: xs, ys: ys, D: D };
};
/* noktayı içeren hücre dolu mu (ızgara çizgisi üstündeki nokta bir sonraki hücreye sayılır) */
G.dolu = function (g, x, y) { for (var i = 0; i < g.xs.length - 1; i++) if (x >= g.xs[i] && x < g.xs[i + 1]) for (var j = 0; j < g.ys.length - 1; j++) if (y >= g.ys[j] && y < g.ys[j + 1]) return g.D[i][j]; return false; };
/* dolu hücreleri az sayıda dikdörtgene topla; haric: bu ızgarada da dolu olan yerler çıkarılır (çatı = bu kat − üst kat) */
G.dortgen = function (g, haric) {
  var S = [], xs = g.xs, ys = g.ys, D = g.D;
  if (haric && haric.xs.length) { xs = tekil(xs.concat(haric.xs)); ys = tekil(ys.concat(haric.ys)); }
  for (var j = 0; j < ys.length - 1; j++) { var bas = -1;
    for (var i = 0; i <= xs.length - 1; i++) {
      var v = false; if (i < xs.length - 1) { if (haric && haric.xs.length) { var cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; v = G.dolu(g, cx, cy) && !G.dolu(haric, cx, cy); } else v = D[i][j]; }
      if (v && bas < 0) bas = i; if (!v && bas >= 0) { S.push({ x: xs[bas], y: ys[j], w: xs[i] - xs[bas], d: ys[j + 1] - ys[j] }); bas = -1; }
    } }
  for (var a = 0; a < S.length; a++) for (var b = a + 1; b < S.length; b++) if (Math.abs(S[a].x - S[b].x) < 1e-3 && Math.abs(S[a].w - S[b].w) < 1e-3 && Math.abs(S[a].y + S[a].d - S[b].y) < 1e-3) { S[a].d += S[b].d; S.splice(b, 1); b = a; }
  return S;
};
/* dış duvarlar: dolu ile boş hücre arasındaki sınır, dışa bakan yön (nx, ny) ile; dışarıdan bakınca soldan sağa */
G.kenar = function (g) {
  var K = [], nx = g.xs.length - 1, ny = g.ys.length - 1, al = function (i, j) { return i >= 0 && j >= 0 && i < nx && j < ny && g.D[i][j]; }, i, j, bas;
  var ekle = function (x0, y0, x1, y1, a, b) { K.push({ x0: x0, y0: y0, x1: x1, y1: y1, nx: a, ny: b, L: Math.hypot(x1 - x0, y1 - y0) }); };
  for (i = 0; i <= nx; i++) [1, -1].forEach(function (yon) { bas = -1; for (j = 0; j <= ny; j++) { var v = j < ny && (yon > 0 ? al(i - 1, j) && !al(i, j) : al(i, j) && !al(i - 1, j)); if (v && bas < 0) bas = j; if (!v && bas >= 0) { if (yon > 0) ekle(g.xs[i], g.ys[j], g.xs[i], g.ys[bas], 1, 0); else ekle(g.xs[i], g.ys[bas], g.xs[i], g.ys[j], -1, 0); bas = -1; } } });
  for (j = 0; j <= ny; j++) [1, -1].forEach(function (yon) { bas = -1; for (i = 0; i <= nx; i++) { var v = i < nx && (yon > 0 ? al(i, j - 1) && !al(i, j) : al(i, j) && !al(i, j - 1)); if (v && bas < 0) bas = i; if (!v && bas >= 0) { if (yon > 0) ekle(g.xs[bas], g.ys[j], g.xs[i], g.ys[j], 0, 1); else ekle(g.xs[i], g.ys[j], g.xs[bas], g.ys[j], 0, -1); bas = -1; } } });
  return K;
};
/* bir duvardaki pencereler: oran = cephenin cam payı (0–1). [{a, b, y0, y1}] duvar boyunca metre */
G.pencere = function (L, kh, oran, kapi, bicim) {
  var S = [], pay = .55, net = L - 2 * pay; if (net < .9 || oran < .02) return S;
  /* şerit: tek kesintisiz bant; cam payı bandın yüksekliğini belirler. Kapının iki yanı boş kalır */
  if (bicim === 'serit') { var h = Math.max(.6, Math.min(kh - .75, oran * L * kh / net)), a0 = Math.max(.3, Math.min(.9, kh - .45 - h)); return (kapi == null ? [[pay, L - pay]] : [[pay, kapi - 1.35], [kapi + 1.35, L - pay]]).filter(function (q) { return q[1] - q[0] > .6; }).map(function (q) { return { a: q[0], b: q[1], y0: a0, y1: a0 + h }; }); }
  /* düşey: döşemeden tavana dar pencereler; cam payı sayılarını belirler */
  if (bicim === 'dusey') { var y2 = .15, y3 = kh - .5, g = .8, ad = Math.max(1, Math.min(Math.floor(net / (g + .45)), Math.round(oran * L * kh / (g * (y3 - y2))))), ar = net / ad; for (var q = 0; q < ad; q++) { var o = pay + ar * (q + .5); if (kapi != null && Math.abs(o - kapi) < g / 2 + 1.35) continue; S.push({ a: o - g / 2, b: o + g / 2, y0: y2, y1: y3 }); } return S; }
  var y0 = oran > .45 ? .35 : .9, y1 = Math.max(y0 + .9, Math.min(kh - .45, Math.max(2.35, kh * .8))), n = Math.max(1, Math.round(net / 2.9)), m = net / n, gen = Math.min(m - .35, Math.max(.7, m * oran * kh / (y1 - y0)));
  for (var i = 0; i < n; i++) { var c = pay + m * (i + .5); if (kapi != null && Math.abs(c - kapi) < gen / 2 + 1.35) continue; S.push({ a: c - gen / 2, b: c + gen / 2, y0: y0, y1: y1 }); }
  return S;
};
/* giriş kapısı: yola bakan, yola en yakın ve en uzun zemin kat duvarı → {i, c} */
G.giris = function (K, yol) {
  var n = { G: [0, 1], K: [0, -1], D: [1, 0], B: [-1, 0] }[yol], en = -1, puan = -1e9;
  K.forEach(function (k, i) { if (k.nx !== n[0] || k.ny !== n[1] || k.L < 2.6) return; var p = (k.x0 * n[0] + k.y0 * n[1]) * 2 + Math.min(k.L, 14); if (p > puan) { puan = p; en = i; } });
  if (en < 0) K.forEach(function (k, i) { if (k.L > 2.6 && (en < 0 || k.L > K[en].L)) en = i; });
  return en < 0 ? null : { i: en, c: K[en].L / 2 };
};
/* aks kolonları (studyo.js aks evresiyle aynı düzen) */
G.kolon = function (B, f, nx, ny) {
  var x0 = Math.min.apply(null, B.map(function (b) { return b.x; })), y0 = Math.min.apply(null, B.map(function (b) { return b.y; })), w = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })) - x0, d = Math.max.apply(null, B.map(function (b) { return b.y + b.d; })) - y0, S = [];
  for (var i = 0; i <= nx; i++) for (var j = 0; j <= ny; j++) { var x = x0 + i * w / nx, y = y0 + j * d / ny, b = B.filter(function (q) { return q.kat > f && x >= q.x - .01 && x <= q.x + q.w + .01 && y >= q.y - .01 && y <= q.y + q.d + .01; })[0]; if (b) S.push([Math.max(b.x + .2, Math.min(b.x + b.w - .2, x)), Math.max(b.y + .2, Math.min(b.y + b.d - .2, y))]); }
  return S;
};
/* güneş: yaklaşık (gerçek güneş saati; ay = 1–12, ayın 21'i). yön birim vektörü: x doğu, y yukarı, z güney */
G.ENLEM = { 'Diyarbakır': 37.9, 'Şanlıurfa': 37.2, 'Mardin': 37.3, 'Antalya': 36.9, 'Mersin': 36.8, 'Adana': 37, 'İstanbul': 41, 'İzmir': 38.4, 'Bursa': 40.2, 'Trabzon': 41, 'Ankara': 39.9, 'Konya': 37.9, 'Eskişehir': 39.8, 'Erzurum': 39.9, 'Kars': 40.6, 'Sivas': 39.7 };
G.gunes = function (enlem, ay, saat) {
  var r = Math.PI / 180, n = Math.round((ay - 1) * 30.4 + 21), de = 23.45 * r * Math.sin(2 * Math.PI * (284 + n) / 365), H = (saat - 12) * 15 * r, f = enlem * r;
  var s = Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.cos(H), dogu = -Math.cos(de) * Math.sin(H), kuzey = Math.cos(f) * Math.sin(de) - Math.sin(f) * Math.cos(de) * Math.cos(H);
  var h0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(f) * Math.tan(de)))) / r / 15;
  return { yon: [dogu, s, -kuzey], yukseklik: Math.asin(Math.max(-1, Math.min(1, s))) / r, dogus: 12 - h0, batis: 12 + h0 };
};
/* 3B çek-it: yuz 'D'|'B'|'G'|'K' yan yüz, 'U' üst; deger = yüzün yeni yeri (m) ya da kat sayısı. Karşı yüz yerinde kalır, arsadan çıkılmaz */
G.cek = function (b, yuz, deger, arsa) {
  var s = function (v) { return Math.round(v * 2) / 2; }, o = { x: b.x, y: b.y, w: b.w, d: b.d, kat: b.kat }, u;
  if (yuz === 'U') o.kat = Math.max(1, Math.min(6, Math.round(deger)));
  if (yuz === 'D') o.w = Math.max(3, Math.min(arsa.G, s(deger)) - b.x);
  if (yuz === 'G') o.d = Math.max(3, Math.min(arsa.D, s(deger)) - b.y);
  if (yuz === 'B') { u = b.x + b.w; o.x = Math.min(u - 3, Math.max(0, s(deger))); o.w = u - o.x; }
  if (yuz === 'K') { u = b.y + b.d; o.y = Math.min(u - 3, Math.max(0, s(deger))); o.d = u - o.y; }
  return o;
};
/* sınırı (x0,y0,x1,y1) ve Hmax'ı aşan parçalar: kırmızı gösterilecek kutular {x, y, w, d, z0, z1} */
G.asan = function (b, kh, dg, hmax) {
  var S = [], h = b.kat * kh, x1 = b.x + b.w, y1 = b.y + b.d, e = 1e-3, xa = Math.max(b.x, Math.min(x1, dg[0])), xb = Math.min(x1, Math.max(b.x, dg[2]));
  if (b.x < dg[0] - e) S.push({ x: b.x, y: b.y, w: xa - b.x, d: b.d, z0: 0, z1: h });
  if (x1 > dg[2] + e) S.push({ x: xb, y: b.y, w: x1 - xb, d: b.d, z0: 0, z1: h });
  if (xb > xa + e) {
    if (b.y < dg[1] - e) S.push({ x: xa, y: b.y, w: xb - xa, d: Math.min(y1, dg[1]) - b.y, z0: 0, z1: h });
    if (y1 > dg[3] + e) { var q = Math.max(b.y, dg[3]); S.push({ x: xa, y: q, w: xb - xa, d: y1 - q, z0: 0, z1: h }); }
    if (h > hmax + e) { var ya = Math.max(b.y, dg[1]), yb = Math.min(y1, dg[3]); if (yb > ya + e) S.push({ x: xa, y: ya, w: xb - xa, d: yb - ya, z0: hmax, z1: h }); }
  }
  return S;
};
/* ---------------- çevre: komşu yapılar ----------------
   Projenin kimliğinden üretilir (her açılışta aynı): yol ve manzara tarafı boş kalır. [{x, y, w, d, h, yon}] */
G.komsu = function (p) {
  if (/^(kiyi|yamac|orman|dag|kir|kazi)$/.test(p.arsa.yer || '')) return []; /* kır, kıyı ve orman arsalarında komşu yapı yok */
  var a = p.arsa, h = 7, S = [], hm = (p.imar && p.imar.hmax) || 9; String(p.id || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); h = h || 1;
  var r = function () { h = h * 48271 % 2147483647; return h / 2147483647; };
  ['K', 'D', 'G', 'B'].forEach(function (y) {
    if (y === a.yol || y === a.yol2 || y === a.manzara) return; var yat = y === 'K' || y === 'G', L = yat ? a.G : a.D, t = r() * 3;
    while (t < L - 5) { var w = Math.min(L - t, 7 + r() * 6), d = 6.5 + r() * 2.5, kat = Math.max(1, Math.min(Math.round(hm / 3), 1 + Math.floor(r() * Math.max(1, hm / 3)))), o = 6.5 + r() * .8, b = { w: yat ? w : d, d: yat ? d : w, h: kat * 3, yon: y }; b.x = yat ? t : y === 'D' ? a.G + o : -o - d; b.y = yat ? (y === 'G' ? a.D + o : -o - d) : t; S.push(b); t += w + 3 + r() * 3; }
  });
  return S;
};
/* ---------------- güneş haritası ----------------
   Ayın 21'inde açık havada her yüzeyin doğrudan güneş aldığı saat. Bloklar ve komşular gölge verir; yansıma ve bulut hesaba katılmaz.
   q: nokta [x, yukarı, y], n: yüzeyin dış yönü (aynı sırada) */
G.gunesSaat = function (q, n, K, yonler, adim) {
  var s = 0; for (var i = 0; i < yonler.length; i++) { var u = yonler[i]; if (u[0] * n[0] + u[1] * n[1] + u[2] * n[2] <= .02) continue; var ac = true;
    for (var j = 0; j < K.length && ac; j++) { var k = K[j], t0 = 0, t1 = 1e9, A = [k.x, 0, k.y], B = [k.x + k.w, k.h, k.y + k.d]; for (var e = 0; e < 3; e++) { var o = q[e] + n[e] * .03; if (Math.abs(u[e]) < 1e-9) { if (o < A[e] || o > B[e]) { t0 = 1; t1 = 0; } } else { var a = (A[e] - o) / u[e], b = (B[e] - o) / u[e]; if (a > b) { var c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; } } if (t1 > t0 + 1e-4) ac = false; }
    if (ac) s += adim; }
  return s;
};
G.gunesHarita = function (p, B, kh, ay, o) {
  o = o || {}; var en = G.ENLEM[p.sehir] || 39, g = G.gunes(en, ay, 12), ad = o.adim || .5, Y = [], K = B.map(function (b) { return { x: b.x, y: b.y, w: b.w, d: b.d, h: b.kat * kh }; }).concat(o.komsusuz ? [] : G.komsu(p)), S = [], bo = o.boy || 1.25, N = B.reduce(function (m, b) { return Math.max(m, b.kat); }, 0), a = p.arsa;
  for (var t = Math.ceil(g.dogus / ad) * ad + ad / 2; t < g.batis; t += ad) { var u = G.gunes(en, ay, t); if (u.yukseklik > 1) Y.push(u.yon); }
  var ekle = function (tur, yon, m, n, w, h, dik) { S.push({ tur: tur, yon: yon, m: m, n: n, w: w, h: h, dik: dik, saat: G.gunesSaat(m, n, K, Y, ad) }); };
  var zg = G.izgara(B, 0), nx = Math.max(1, Math.round(a.G / bo)), ny = Math.max(1, Math.round(a.D / bo)), i, j, f;
  for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) { var x = (i + .5) * a.G / nx, y = (j + .5) * a.D / ny; if (!G.dolu(zg, x, y)) ekle('zemin', '', [x, 0, y], [0, 1, 0], a.G / nx, a.D / ny); }
  for (f = 0; f < N; f++) {
    var gz = G.izgara(B, f);
    G.kenar(gz).forEach(function (k) { var c = Math.max(1, Math.round(k.L / bo)), r = Math.max(1, Math.round(kh / 1.6)); for (var i = 0; i < c; i++) for (var j = 0; j < r; j++) { var s = (i + .5) / c; ekle('duvar', k.nx > 0 ? 'D' : k.nx < 0 ? 'B' : k.ny > 0 ? 'G' : 'K', [k.x0 + (k.x1 - k.x0) * s, (f + (j + .5) / r) * kh, k.y0 + (k.y1 - k.y0) * s], [k.nx, 0, k.ny], k.L / c, kh / r, [(k.x1 - k.x0) / k.L, (k.y1 - k.y0) / k.L]); } });
    G.dortgen(gz, f + 1 < N ? G.izgara(B, f + 1) : null).forEach(function (q) { var c = Math.max(1, Math.round(q.w / bo)), r = Math.max(1, Math.round(q.d / bo)); for (var i = 0; i < c; i++) for (var j = 0; j < r; j++) ekle('cati', '', [q.x + (i + .5) * q.w / c, (f + 1) * kh, q.y + (j + .5) * q.d / r], [0, 1, 0], q.w / c, q.d / r); });
  }
  var ort = function (F) { var t = 0, m = 0; S.forEach(function (q) { if (F(q)) { var A = q.w * q.h; t += A * q.saat; m += A; } }); return m ? t / m : 0; };
  return { yuzey: S, gun: Y.length * ad, bahce: ort(function (q) { return q.tur === 'zemin'; }), cati: ort(function (q) { return q.tur === 'cati'; }), yon: { G: ort(function (q) { return q.yon === 'G'; }), K: ort(function (q) { return q.yon === 'K'; }), D: ort(function (q) { return q.yon === 'D'; }), B: ort(function (q) { return q.yon === 'B'; }) } };
};
/* bir kütle seçeneğinin sayıları (alternatif karşılaştırma) */
G.ozet = function (B, kh) {
  var N = B.reduce(function (m, b) { return Math.max(m, b.kat); }, 0), t = 0, ins = 0, dv = { G: 0, K: 0, D: 0, B: 0 }, f; for (f = 0; f < N; f++) { var g = G.izgara(B, f), m2 = G.dortgen(g).reduce(function (s, q) { return s + q.w * q.d; }, 0); if (!f) t = m2; ins += m2; G.kenar(g).forEach(function (k) { dv[k.nx > 0 ? 'D' : k.nx < 0 ? 'B' : k.ny > 0 ? 'G' : 'K'] += k.L * kh; }); }
  var D = dv.G + dv.K + dv.D + dv.B; return { taban: t, insaat: ins, kat: N, duvar: dv, kabuk: D + t, hacim: ins * kh, kompakt: ins ? (D + t) / (ins * kh) : 0 };
};
if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : {});
