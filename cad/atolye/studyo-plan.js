/* ===================== PROJE STÜDYOSU · PLANDAN YAPIYA (studyo-plan.js), 26.12.2026 =====================
   Öğrencinin plan şemasını (5. evre dikdörtgenleri) gerçek kat planına çevirir: ölçekli duvar, kapı, pencere, giriş, merdiven, dolaşım.
   Saf hesap (DOM yok; Node'da koşar). studyo-geo.js'ten SONRA yüklenir. Aynı sonucu dört yer kullanır: 3B maket (cephe ve giriş),
   kat planı çizimi ve proje dosyası (studyo-dosya.js), Acadex CAD belgesi (cad/cad-studyo.js).
   Yöntem: oda kenarları, dış duvarlar ve merdiven kutusundan ızgara kurulur; her hücre bir odaya, dolaşıma ya da dışarıya aittir;
   iki farklı komşunun arası duvardır. Böylece çakışan oda, çift duvar ve açık köşe oluşmaz. Ölçüler metre, x doğu, y güney. */
(function (W) {
'use strict';
var G = W.STGEO || (typeof require === 'function' ? require('./studyo-geo.js') : null), P = W.STPLAN = {};
P.DIS = .25; P.IC = .12;                                          /* duvar kalınlıkları */
var YV = { G: [0, 1], K: [0, -1], D: [1, 0], B: [-1, 0] };
P.yonu = function (k) { return k.nx > 0 ? 'D' : k.nx < 0 ? 'B' : k.ny > 0 ? 'G' : 'K'; };
/* iklime göre hazır cephe: 8. evre yapılmadıysa bunlar kullanılır */
P.HAZIR = { sk: { m: 'tas_kum', cam: { G: .24, K: .2, D: .16, B: .14 } }, sn: { m: 'siva_beyaz', cam: { G: .42, K: .4, D: .26, B: .18 } }, il: { m: 'siva_krem', cam: { G: .46, K: .28, D: .32, B: .22 } }, ka: { m: 'tugla', cam: { G: .46, K: .16, D: .26, B: .22 } }, so: { m: 'ahsap_cephe', cam: { G: .5, K: .1, D: .22, B: .18 } } };
P.cephe = function (p) {
  var c = (p.ev && p.ev.cephe) || {}, h = P.HAZIR[p.iklim] || P.HAZIR.il, cam = {}, kir = {};
  'GKDB'.split('').forEach(function (y) { cam[y] = c.cam && c.cam[y] != null ? c.cam[y] : h.cam[y]; kir[y] = (c.kir && c.kir[y]) || 'yok'; });
  return { m: c.m || h.m, cam: cam, kir: kir, pen: c.pen || 'kare', cati: p.ozelCati ? 'duz' : c.cati || 'duz' }; /* özel çatılı projede (studyo-parca.js) beşik/kırma kurulmaz */
};
var bl = function (p) { return (p.ev && p.ev.kutle && p.ev.kutle.B) || []; };
P.katSayisi = function (p) { return bl(p).reduce(function (m, b) { return Math.max(m, b.kat); }, 0); };

/* ---------------- dış hat: kenarları kapalı çevrelere bağla ---------------- */
var YK = function (a, b) { return Math.abs(a - b) < 1e-3; };
P.cevreler = function (K) {
  var kal = K.slice(), S = [];
  while (kal.length) {
    var k = kal.shift(), Z = [k], bas = [k.x0, k.y0];
    for (var g = 0; g < 400 && !(YK(k.x1, bas[0]) && YK(k.y1, bas[1])); g++) {
      var A = kal.filter(function (q) { return YK(q.x0, k.x1) && YK(q.y0, k.y1); }); if (!A.length) break;
      /* iki köşenin değdiği noktada aynı kütlede kal: iç açıya dönen kenarı seç */
      var o = k, q = A.length < 2 ? A[0] : A.sort(function (x, y) { var d = function (z) { return (o.x1 - o.x0) * (z.y1 - z.y0) - (o.y1 - o.y0) * (z.x1 - z.x0) > 0 ? 1 : -1; }; var yon = o.nx * (o.y1 - o.y0) - o.ny * (o.x1 - o.x0) > 0 ? 1 : -1; return (d(y) - d(x)) * -yon; })[0];
      kal.splice(kal.indexOf(q), 1); Z.push(q); k = q;
    }
    S.push(Z);
  }
  return S;
};
/* çevreyi içeri (t > 0) ötele → köşe noktaları */
P.otele = function (Z, t) { return Z.map(function (k, i) { var o = Z[(i + Z.length - 1) % Z.length], ay = YK(o.nx, k.nx) && YK(o.ny, k.ny); return [k.x0 - (k.nx + (ay ? 0 : o.nx)) * t, k.y0 - (k.ny + (ay ? 0 : o.ny)) * t]; }); };
P.alan = function (Q) { var s = 0; for (var i = 0; i < Q.length; i++) { var a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };

/* ---------------- merdiven: bütün katlarda aynı yerde, önce boş alanda ---------------- */
var CEKIRDEK = /merdiven|çekirde/i, U_ = [[1, 0], [-1, 0], [0, 1], [0, -1]];
var kesisim = function (a, b) { var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), d = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y); return w > 0 && d > 0 ? w * d : 0; };
P.merdiven = function (p, kh, n, a) {
  var B = bl(p), N = P.katSayisi(p); if (N < 2) return null;
  var R = ((p.ev.plan && p.ev.plan.R) || []), ic = G.dortgen(G.izgara(B, N - 1)), n1 = Math.ceil((n - 1) / 2), GEN = 1.2, BOS = .1, boy = n1 * a / 100 + GEN, en = 2 * GEN + BOS, SAH = 1.15, en_ = null;
  var gir = P.giris(p), kapi = gir && [gir.x - gir.nx * 1.2, gir.y - gir.ny * 1.2];
  U_.forEach(function (u) {
    var w = u[0] ? boy + SAH : en, d = u[0] ? en : boy + SAH;
    ic.forEach(function (q) {
      var x0 = q.x + P.DIS, x1 = q.x + q.w - P.DIS - w, y0 = q.y + P.DIS, y1 = q.y + q.d - P.DIS - d; if (x1 < x0 - .01 || y1 < y0 - .01) return;
      for (var i = 0, nx = Math.max(1, Math.ceil((x1 - x0) / .5)); i <= nx; i++) for (var j = 0, ny = Math.max(1, Math.ceil((y1 - y0) / .5)); j <= ny; j++) {
        var k = { x: x0 + (x1 - x0) * i / nx, y: y0 + (y1 - y0) * j / ny, w: w, d: d }, ceza = 0, oy = {};
        R.forEach(function (r, z) { if (!r) return; var s = kesisim(k, r); if (s < .05) return; if (CEKIRDEK.test(p.prog[z].ad)) { ceza -= s * .4; return; } var gr = p.prog[z].z === 'giris'; ceza += s * (gr ? .7 : 1) + (gr ? .5 : 2); oy[z] = s; });
        if (kapi && kapi[0] > k.x - .8 && kapi[0] < k.x + w + .8 && kapi[1] > k.y - .8 && kapi[1] < k.y + d + .8) ceza += 30;
        ceza += (Math.min(k.x - x0, x1 - k.x) + Math.min(k.y - y0, y1 - k.y)) * .06;            /* duvara yaslı */
        if (!en_ || ceza < en_.ceza - 1e-6) en_ = { ceza: ceza, x: k.x, y: k.y, w: w, d: d, u: u, oy: oy };
      }
    });
  });
  if (!en_) return { yok: true };
  /* kutunun u yönündeki ilk SAH metresi sahanlık önü; kollar ondan sonra. e: yan yön (birinci kol e = 0 tarafında) */
  var m = en_, uu = m.u; m.gen = GEN; m.bos = BOS; m.n = n; m.a = a / 100; m.n1 = n1; m.boy = boy; m.en = en; m.kh = kh;
  m.p = [uu[0] < 0 ? m.x + m.w - SAH : uu[0] > 0 ? m.x + SAH : m.x, uu[1] < 0 ? m.y + m.d - SAH : uu[1] > 0 ? m.y + SAH : m.y]; m.e = uu[0] ? [0, 1] : [1, 0];
  m.oyulan = Object.keys(m.oy).filter(function (z) { return m.oy[z] > .6; }).map(function (z) { return { i: +z, m2: m.oy[z] }; });
  return m;
};

/* ---------------- giriş: yol cephesinde, mümkünse giriş mekânının önünde ---------------- */
P.giris = function (p) {
  var B = bl(p); if (!B.length) return null;
  var K = G.kenar(G.izgara(B, 0)), g = G.giris(K, p.arsa.yol); if (!g) return null;
  var R = ((p.ev.plan && p.ev.plan.R) || []), i = g.i, c = g.c, en = null, n = YV[p.arsa.yol];
  if (p.ev.plan) K.forEach(function (k, z) {
    if (k.nx !== n[0] || k.ny !== n[1] || k.L < 2.6) return;
    for (var s = 1.3; s <= k.L - 1.3 + 1e-6; s += .25) {
      var x = k.x0 + (k.x1 - k.x0) * s / k.L - k.nx * .9, y = k.y0 + (k.y1 - k.y0) * s / k.L - k.ny * .9, puan = 1.5, ic = 0;
      R.forEach(function (r, j) { if (!r || r.f !== 0) return; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.d) { ic = 1; puan = p.prog[j].z === 'giris' ? 6 : p.prog[j].z === 'ortak' ? .8 : -3; var u = k.nx ? Math.min(y - r.y, r.y + r.d - y) : Math.min(x - r.x, r.x + r.w - x); puan += u < 1 ? -2 : Math.min(u, 3) * .2; } });
      puan += Math.min(s, k.L - s) * .04 + (k.x0 * n[0] + k.y0 * n[1]) * .02; if (!en || puan > en.p + 1e-9) en = { p: puan, i: z, c: s };
    }
  });
  if (en) { i = en.i; c = en.c; } var q = K[i];
  return { i: i, c: c, k: q, x: q.x0 + (q.x1 - q.x0) * c / q.L, y: q.y0 + (q.y1 - q.y0) * c / q.L, nx: q.nx, ny: q.ny, gen: 1.8 };
};

/* ---------------- cephe: her katın dış duvarları ve pencereleri ----------------
   bol(kenar): iç duvarların bu kenara değdiği yerler (metre) ; islak(kenar, s): o noktanın arkası ıslak hacim mi */
P.duvarlar = function (p, f, kh, bol, islak) {
  var c = P.cephe(p), K = G.kenar(G.izgara(bl(p), f)), gi = f ? null : P.giris(p);
  return K.map(function (k, i) {
    var kp = gi && gi.i === i ? gi.c : null, L = G.pencere(k.L, kh, c.cam[P.yonu(k)], kp, c.pen), S = [], b = bol ? bol(k) : [];
    L.forEach(function (w) { var parca = [[w.a, w.b]]; b.forEach(function (s) { var Y = []; parca.forEach(function (q) { if (s <= q[0] - .16 || s >= q[1] + .16) Y.push(q); else { Y.push([q[0], s - .16]); Y.push([s + .16, q[1]]); } }); parca = Y; }); parca.forEach(function (q) { if (q[1] - q[0] < .5) return; var o = { a: q[0], b: q[1], y0: w.y0, y1: w.y1 }; if (islak && islak(k, (q[0] + q[1]) / 2)) { var m = (o.a + o.b) / 2, g = Math.min(1, o.b - o.a) / 2; o.a = m - g; o.b = m + g; o.y0 = Math.min(1.55, kh - 1.1); o.y1 = Math.max(o.y0 + .5, Math.min(o.y1, kh - .45)); o.islak = 1; } S.push(o); }); });
    return Object.assign({ pen: S, kapi: kp, yon: P.yonu(k) }, k);
  });
};

/* ---------------- çatı: eğimli çatı, üstünde daha yüksek blok olmayan blokların her birine kurulur ---------------- */
P.catilar = function (p, kh) {
  var tip = P.cephe(p).cati, B = bl(p); if (tip !== 'besik' && tip !== 'kirma') return [];
  return B.filter(function (b) { return !B.some(function (q) { return q !== b && q.kat > b.kat && kesisim(b, q) > .05; }); }).map(function (b) { var kis = Math.min(b.w, b.d); return { x: b.x, y: b.y, w: b.w, d: b.d, z: b.kat * kh, h: Math.min(4, kis / 2 * .42), tip: tip, boyuna: b.w >= b.d ? 'x' : 'y', sac: .5, kat: b.kat }; });
};
/* (x, y) noktasının üstünde, f. kat bittiğinde eğimli çatı var mı */
P.egikMi = function (L, x, y, f) { return L.some(function (c) { return c.kat === f + 1 && x > c.x - .01 && x < c.x + c.w + .01 && y > c.y - .01 && y < c.y + c.d + .01; }); };

/* ---------------- kat planları ---------------- */
P.kur = function (p, o) {
  o = o || {}; var B = bl(p), N = P.katSayisi(p); if (!B.length) return null;
  var ks = p.ev.kesit || {}, kh = o.kh || ks.kh || 3.2, n = ks.n || Math.round(kh / .17), a = ks.a || 28, R0 = (p.ev.plan && p.ev.plan.R) || [], uy = [], mer = P.merdiven(p, kh, n, a), K = [], gi = P.giris(p);
  var ad = function (i) { return p.prog[i].ad; }, isl = function (i) { return i >= 0 && p.prog[i].f.indexOf('i') >= 0; };
  if (mer && mer.yok) { uy.push('Merdiven için yer yok: bütün katlarda üst üste gelen en az 3 × 6 m’lik bir alan gerekiyor.'); mer = null; }
  if (mer && mer.oyulan.length) uy.push('Merdiven için boşluk kalmamıştı; ' + mer.oyulan.map(function (q) { return ad(q.i); }).join(', ') + ' mekânından yer alındı. Planda yaklaşık ' + (mer.w).toFixed(1).replace('.', ',') + ' × ' + (mer.d).toFixed(1).replace('.', ',') + ' m boş bırakırsan mekânların tam kalır.');
  R0.forEach(function (r, i) { if (!r) uy.push(ad(i) + ' plana yerleştirilmemiş.'); });
  for (var f = 0; f < N; f++) {
    var g = G.izgara(B, f), T = { f: f, ad: f ? f + '. kat' : 'Zemin kat' };
    /* oda kenarlarını dış duvara ve birbirine oturt */
    var Xs = g.xs.slice(), Ys = g.ys.slice(), tut = function (L, v) { var e = null; L.forEach(function (q) { if (Math.abs(q - v) <= .6 && (e == null || Math.abs(q - v) < Math.abs(e - v))) e = q; }); return e == null ? v : e; };
    if (mer) { Xs.push(mer.x, mer.x + mer.w); Ys.push(mer.y, mer.y + mer.d); }
    var R = []; R0.map(function (r, i) { return r && r.f === f ? { i: i, x: r.x, y: r.y, w: r.w, d: r.d } : null; }).filter(Boolean).sort(function (u, v) { return v.w * v.d - u.w * u.d; }).forEach(function (r) {
      var x0 = tut(Xs, r.x), x1 = tut(Xs, r.x + r.w), y0 = tut(Ys, r.y), y1 = tut(Ys, r.y + r.d); if (x1 - x0 < 1.2) { x0 = r.x; x1 = r.x + r.w; } if (y1 - y0 < 1.2) { y0 = r.y; y1 = r.y + r.d; }
      Xs.push(x0, x1); Ys.push(y0, y1); R.push({ i: r.i, x: x0, y: y0, w: x1 - x0, d: y1 - y0, m2: p.prog[r.i].m });
    });
    R.sort(function (u, v) { return u.w * u.d - v.w * v.d; });
    var say = function (L) { return L.map(function (v) { return Math.round(v * 1e3) / 1e3; }).sort(function (u, v) { return u - v; }).filter(function (v, i, A) { return !i || v - A[i - 1] > .004; }); }, xs = say(Xs), ys = say(Ys), nx = xs.length - 1, ny = ys.length - 1, E = [], i, j;
    /* −2 dışarı, −1 dolaşım, ≥0 oda */
    for (i = 0; i < nx; i++) { E.push([]); for (j = 0; j < ny; j++) { var cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2, v = -2; if (G.dolu(g, cx, cy)) { v = -1; if (!(mer && cx > mer.x && cx < mer.x + mer.w && cy > mer.y && cy < mer.y + mer.d)) for (var q = 0; q < R.length; q++) { var r = R[q]; if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.d) { v = r.i; break; } } } E[i].push(v); } }
    var al = function (i, j) { return i >= 0 && j >= 0 && i < nx && j < ny ? E[i][j] : -2; }, merde = function (i, j) { var x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; return mer && x > mer.x && x < mer.x + mer.w && y > mer.y && y < mer.y + mer.d; };
    /* geçilemeyecek kadar dar dolaşım parçasını en uzun komşusuna kat */
    for (var tur = 0; tur < 6; tur++) {
      var deg = false; for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) { if (E[i][j] !== -1 || merde(i, j)) continue;
        var uz = function (di, dj) { var s = di ? xs[i + 1] - xs[i] : ys[j + 1] - ys[j], k; for (k = 1; al(i + di * k, j + dj * k) === -1; k++) s += di ? xs[i + k + 1] - xs[i + k] : ys[j + k + 1] - ys[j + k]; for (k = 1; al(i - di * k, j - dj * k) === -1; k++) s += di ? xs[i - k + 1] - xs[i - k] : ys[j - k + 1] - ys[j - k]; return s; };
        var ex = uz(1, 0), ey = uz(0, 1); if (Math.min(ex, ey) >= .95) continue; var ad4 = ex < ey ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]], en = -1, enL = 0;
        ad4.concat([[1, 0], [-1, 0], [0, 1], [0, -1]]).forEach(function (d, z) { var w = al(i + d[0], j + d[1]); if (w < 0) return; var l = (d[0] ? ys[j + 1] - ys[j] : xs[i + 1] - xs[i]) + (z < 2 ? 100 : 0); if (l > enL) { enL = l; en = w; } }); if (en >= 0) { E[i][j] = en; deg = true; } }
      if (!deg) break;
    }
    /* bölgeler: bitişik aynı hücreler (bölünen oda parçaları ayrı bölge) */
    var Z = [], ZN = []; for (i = 0; i < nx; i++) Z.push(new Array(ny).fill(-1));
    /* iki hücre arasındaki geçiş, sınır boyunca en az 90 cm açıksa aynı bölgedir (dar aralıktan geçilmez) */
    var gecer = function (i, j, d) { var u = i + d[0], w = j + d[1], e = E[i][j], di = d[0] ? 0 : 1, dj = d[0] ? 1 : 0, L = d[0] ? ys : xs, t0 = d[0] ? j : i, s = L[t0 + 1] - L[t0], k; for (k = 1; al(i + di * k, j + dj * k) === e && al(u + di * k, w + dj * k) === e; k++) s += L[t0 + k + 1] - L[t0 + k]; for (k = 1; al(i - di * k, j - dj * k) === e && al(u - di * k, w - dj * k) === e; k++) s += L[t0 - k + 1] - L[t0 - k]; return s >= .9; };
    for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) { if (E[i][j] === -2 || Z[i][j] >= 0) continue; var no = ZN.length, st = [[i, j]], b = { no: no, e: E[i][j], m2: 0, mer: false, H: [] }; Z[i][j] = no; while (st.length) { var c = st.pop(); b.H.push(c); b.m2 += (xs[c[0] + 1] - xs[c[0]]) * (ys[c[1] + 1] - ys[c[1]]); if (merde(c[0], c[1])) b.mer = true; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var u = c[0] + d[0], w = c[1] + d[1]; if (al(u, w) === b.e && Z[u][w] < 0 && gecer(c[0], c[1], d)) { Z[u][w] = no; st.push([u, w]); } }); } ZN.push(b); }
    var zo = function (i, j) { return i >= 0 && j >= 0 && i < nx && j < ny ? Z[i][j] : -1; }, acikMi = function (u, w) { var x = ZN[u].e, y = ZN[w].e; var gr = function (e) { return e >= 0 && p.prog[e].z === 'giris'; }; return (x === -1 && gr(y)) || (y === -1 && gr(x)) || (gr(x) && gr(y)) || (x >= 0 && CEKIRDEK.test(ad(x)) && y === -1) || (y >= 0 && CEKIRDEK.test(ad(y)) && x === -1); };
    /* iç duvarlar ve ortak kenarlar */
    var IC = [], OR = {}, gez = function (dik) {
      var m = dik ? nx : ny, k = dik ? ny : nx; for (var s = 1; s < m; s++) { var bas = -1; for (var t = 0; t <= k; t++) {
        var A = t < k ? (dik ? zo(s - 1, t) : zo(t, s - 1)) : -1, C = t < k ? (dik ? zo(s, t) : zo(t, s)) : -1, dv = A >= 0 && C >= 0 && A !== C, L = dik ? ys : xs, sb = dik ? xs[s] : ys[s];
        if (dv) { var an = Math.min(A, C) + '-' + Math.max(A, C), O = OR[an] = OR[an] || { a: Math.min(A, C), b: Math.max(A, C), S: [] }, so = O.S[O.S.length - 1]; if (so && so.dik === dik && YK(so.sb, sb) && YK(so.s1, L[t])) so.s1 = L[t + 1]; else O.S.push({ dik: dik, sb: sb, s0: L[t], s1: L[t + 1] }); }
        var duv = dv && !acikMi(A, C); if (duv && bas < 0) bas = t; if (!duv && bas >= 0) { IC.push({ dik: dik, sb: sb, s0: L[bas], s1: L[t] }); bas = -1; }
      } }
    }; gez(true); gez(false);
    /* dolaşım ağacı: girişten (üst katta merdivenden) her bölgeye en ucuz geçiş */
    var kok = -1; if (!f && gi) { for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) if (gi.x - gi.nx * .4 >= xs[i] && gi.x - gi.nx * .4 <= xs[i + 1] && gi.y - gi.ny * .4 >= ys[j] && gi.y - gi.ny * .4 <= ys[j + 1] && Z[i][j] >= 0) kok = Z[i][j]; }
    if (kok < 0) ZN.forEach(function (b) { if (b.mer) kok = b.no; }); if (kok < 0) ZN.forEach(function (b) { if (kok < 0 || b.m2 > ZN[kok].m2) kok = b.no; });
    var gor = {}, KP = [], bedel = function (no) { var e = ZN[no].e; return e < 0 ? 1 : { giris: 1, ortak: 3, servis: 5, ozel: 6 }[p.prog[e].z] + (isl(e) ? 4 : 0); }, sirali = [[kok, 0]], uzk = {}; uzk[kok] = 0; gor[kok] = 1;
    var seg = function (O) { return O.S.slice().sort(function (u, w) { return (w.s1 - w.s0) - (u.s1 - u.s0); })[0]; };
    for (;;) {
      var sec = null; Object.keys(OR).forEach(function (an) { var O = OR[an], ia = gor[O.a], ib = gor[O.b]; if (!!ia === !!ib) return; var ic_ = ia ? O.a : O.b, di = ia ? O.b : O.a, s = seg(O), ack = acikMi(O.a, O.b); if (s.s1 - s.s0 < (ack ? .8 : 1.05)) return; var u = ack ? uzk[ic_] : uzk[ic_] + bedel(ic_); if (!sec || u < sec.u) sec = { u: u, di: di, ic: ic_, s: s, ack: ack }; });
      if (!sec) break; gor[sec.di] = 1; uzk[sec.di] = sec.u; ZN[sec.ic].dal = 1; if (sec.ack) continue;
      var e2 = ZN[sec.di].e, l = sec.s.s1 - sec.s.s0, gen = e2 >= 0 && p.prog[e2].m >= 60 && l >= 2.4 ? 1.6 : isl(e2) ? .8 : .9; gen = Math.min(gen, l - .2);
      /* yer: köşeye yakın, kolondan uzak */
      var KL = p.ev.aks ? G.kolon(B, f, p.ev.aks.nx, p.ev.aks.ny) : [], ad_ = [gen / 2 + .25, l - gen / 2 - .25, l / 2, l / 3, l * 2 / 3].filter(function (z) { return z >= gen / 2 + .1 && z <= l - gen / 2 - .1; }), yer = null; if (!ad_.length) ad_ = [l / 2];
      ad_.forEach(function (z) { var x = sec.s.dik ? sec.s.sb : sec.s.s0 + z, y = sec.s.dik ? sec.s.s0 + z : sec.s.sb, ck = 0; KL.forEach(function (k) { if (Math.hypot(k[0] - x, k[1] - y) < gen / 2 + .3) ck += 5; }); KP.forEach(function (k) { if (Math.hypot(k.x - x, k.y - y) < (k.gen + gen) / 2 + .15) ck += 5; }); if (!yer || ck < yer.c) yer = { c: ck, x: x, y: y }; });
     
      /* kanat odaya açılır: hangi yanda sec.di var */
      var eps = .05, ta = sec.s.dik ? [yer.x + eps, yer.y] : [yer.x, yer.y + eps], bu = -1; for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) if (ta[0] >= xs[i] && ta[0] < xs[i + 1] && ta[1] >= ys[j] && ta[1] < ys[j + 1]) bu = Z[i][j]; var yo = bu === sec.di ? 1 : -1;
      KP.push({ x: yer.x, y: yer.y, dik: sec.s.dik, gen: gen, yon: sec.s.dik ? [yo, 0] : [0, yo], cift: gen > 1.3, oda: e2 });
    }
    /* odalar */
    T.oda = []; ZN.forEach(function (b) {
      var D = []; for (i = 0; i < nx; i++) { D.push([]); for (j = 0; j < ny; j++) D[i].push(Z[i][j] === b.no); } var CV = P.cevreler(G.kenar({ xs: xs, ys: ys, D: D })), en = CV.map(function (z) { return P.otele(z, P.IC / 2 + .01); }).sort(function (u, w) { return P.alan(w) - P.alan(u); })[0], bh = G.dortgen({ xs: xs, ys: ys, D: D }).sort(function (u, w) { return Math.min(w.w, w.d) * 3 + w.w * w.d * .1 - Math.min(u.w, u.d) * 3 - u.w * u.d * .1; })[0];
      b.ad = b.e >= 0 ? ad(b.e) : b.mer && b.m2 < 26 ? 'Merdiven holü' : b.no !== kok && !b.dal && !b.mer ? 'Boş alan' : b.m2 < 5 ? 'Geçiş' : f ? 'Kat holü' : 'Hol ve dolaşım'; b.ulas = !!gor[b.no]; T.oda.push({ i: b.e, ad: b.ad, z: b.e >= 0 ? p.prog[b.e].z : 'dolasim', m2: b.m2, p: en, c: [bh.x + bh.w / 2, bh.y + bh.d / 2], b: bh, ulas: b.ulas, mer: b.mer });
      if (b.ad === 'Boş alan' && b.m2 > 3) uy.push(T.ad + ': ' + Math.round(b.m2) + ' m² alan hiçbir mekâna ait değil ve dolaşıma katılmıyor.');
      if (!b.ulas && b.m2 > 2) uy.push(T.ad + ': ' + b.ad + ' için kapı açılamadı; dolaşıma ya da başka bir mekâna en az 1 m bitişik olmalı.');
    });
    R.forEach(function (r) { var q = T.oda.filter(function (z) { return z.i === r.i; }), t = q.reduce(function (s, z) { return s + z.m2; }, 0); if (t < .5) uy.push(T.ad + ': ' + ad(r.i) + ' başka mekânların altında kaldı.'); });
    /* duvar uçlarını dış duvarın içine çek */
    var DK = G.kenar(g), ucta = function (x, y, dik) { return DK.some(function (k) { return dik ? k.ny && YK(k.y0, y) && x > k.x0 - 1e-3 && x < k.x1 + 1e-3 || k.ny && YK(k.y0, y) && x > k.x1 - 1e-3 && x < k.x0 + 1e-3 : k.nx && YK(k.x0, x) && y > Math.min(k.y0, k.y1) - 1e-3 && y < Math.max(k.y0, k.y1) + 1e-3; }); };
    T.ic = IC.map(function (s) { var a0 = s.dik ? [s.sb, s.s0] : [s.s0, s.sb], b0 = s.dik ? [s.sb, s.s1] : [s.s1, s.sb], h = P.DIS / 2; if (ucta(a0[0], a0[1], s.dik)) { if (s.dik) a0[1] += h; else a0[0] += h; } if (ucta(b0[0], b0[1], s.dik)) { if (s.dik) b0[1] -= h; else b0[0] -= h; } return { a: a0, b: b0, dik: s.dik }; }).filter(function (s) { return Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > .15; });
    /* pencereler iç duvara çarpmasın, ıslak hacimde yüksek ve dar olsun */
    var bol = function (k) { var S = []; IC.forEach(function (s) { [s.s0, s.s1].forEach(function (u) { var x = s.dik ? s.sb : u, y = s.dik ? u : s.sb; if ((k.nx ? !s.dik && YK(k.x0, x) : s.dik && YK(k.y0, y))) { var t = k.nx ? (y - k.y0) / ((k.y1 - k.y0) || 1) : (x - k.x0) / ((k.x1 - k.x0) || 1); if (t > 1e-3 && t < 1 - 1e-3) S.push(t * k.L); } }); }); return S; };
    var islk = function (k, s) { var x = k.x0 + (k.x1 - k.x0) * s / k.L - k.nx * .3, y = k.y0 + (k.y1 - k.y0) * s / k.L - k.ny * .3; for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) if (x >= xs[i] && x < xs[i + 1] && y >= ys[j] && y < ys[j + 1]) return isl(E[i][j]); return false; };
    T.dis = P.duvarlar(p, f, kh, bol, islk); T.cevre = P.cevreler(T.dis); T.kapi = KP; T.kolon = p.ev.aks ? G.kolon(B, f, p.ev.aks.nx, p.ev.aks.ny) : []; T.m2 = G.dortgen(g).reduce(function (s, r) { return s + r.w * r.d; }, 0); T.giris = f ? null : gi; T.merdiven = mer && f < N - 1 ? mer : null; T.bosluk = mer && f ? mer : null; K.push(T);
  }
  return { katlar: K, merdiven: mer, giris: gi, kh: kh, n: n, a: a, uyari: uy.filter(function (x, i, A) { return A.indexOf(x) === i; }) };
};
if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : {});
