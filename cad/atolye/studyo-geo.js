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
G.pencere = function (L, kh, oran, kapi) {
  var S = [], pay = .55, net = L - 2 * pay; if (net < .9) return S;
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
if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : {});
