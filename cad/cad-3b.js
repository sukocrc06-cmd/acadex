/* ===================== ACADEX CAD · 3B MAKET VE GEZİNTİ (12.12.2026) =====================
   Komut 3B (3D, GEZ, MAKET) ve üst çubuktaki "3B gez" düğmesi. Çizimdeki mimari nesneler kendiliğinden yükselir:
   · duvar (C.duvarAg: köşe birleşimleri temiz), kapı (kanat açık, sürme/çift), pencere (denizlik, kasa, cam),
     kolon (dikdörtgen/yuvarlak), merdiven (düz ve U), mahal (zemin kaplaması ada göre renk, tavan, ad + m² etiketi)
   · DUVAR katmanında yalnız çizgi varsa (eski şablonlar) çizgiler ince yüzey olarak yükselir
   Görüntüleyici bağımlılıksız WebGL2: maket (döndür/kaydır/yakınlaş), içeride yürü (WASD/oklar + sürükle; telefonda
   joystick; duvardan geçilmez, kapıdan geçilir), yükseklik kesiti, tavan aç/kapa, ölçek insanı, güneş-gölge
   (kuzey açısı, ay, saat; enlem 39°), kat yüksekliği, PNG. Hareket azaltmada kamera geçişleri anında.
   Örnek projeler (stüdyo daire, müstakil konut, mahalle kütüphanesi): Projeler penceresinde ve ?ornek=…&3b=1. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, I = (window.CKOM && window.CKOM.ic) || window.CKOM, D = document, W = window;
if (!C) return;
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var RM = function () { return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; };

/* ======================================================================
   1) GEOMETRİ: çizimden üçgenler (saf; tarayıcısız da çalışır)
   ====================================================================== */
var hex = function (h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; };
var RENK = {
  duvar: '#F1ECE3', betonarme: '#8E939B', tugla: '#C9785A', gazbeton: '#ECE8DF', alcipan: '#F7F6F2', beton: '#C9CBCF',
  kolon: '#D9DBDF', kapi: '#9C6B45', kasa: '#F4F2EC', cam: '#9FD3EA', denizlik: '#E2DCCD', merdiven: '#D8CBB4',
  zemin: '#E6DECD', parke: '#C9A273', seramik: '#DCE4E8', tas: '#E2DACB', hali: '#B9C7A6', tavan: '#FAF8F3', arazi: '#B7C9A0', taban: '#D9D3C6',
  insan: ['#2D5BD3', '#2A2E3C', '#E8B98F']
};
var zeminRengi = function (v) {
  var t = String((v.ad || '') + ' ' + (v.zemin || '')).toLocaleLowerCase('tr');
  if (/seramik|fayans|banyo|wc|tuvalet|duş|ıslak|lavabo/.test(t)) return RENK.seramik;
  if (/mutfak|kiler|çamaşır/.test(t)) return '#E9E1D2';
  if (/parke|ahşap|salon|oturma|yatak|oda|çalışma|okuma|çocuk|ofis/.test(t)) return RENK.parke;
  if (/hol|koridor|giriş|antre|lobi|merdiven|danışma|ödünç/.test(t)) return RENK.tas;
  if (/balkon|teras|bahçe/.test(t)) return '#CFC6B4';
  return RENK.zemin;
};
var malzRengi = function (m) { return RENK[m] || RENK.duvar; };

/* basit kulak kırpma (delik yok) */
var poliAlan = function (p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
var ucgenle = function (p) {
  var n = p.length; if (n < 3) return [];
  var idx = []; for (var i = 0; i < n; i++) idx.push(i);
  if (poliAlan(p) < 0) idx.reverse();
  var out = [], guv = 0;
  var icinde = function (a, b, c, q) { var d1 = (q[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (q[1] - b[1]), d2 = (q[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (q[1] - c[1]), d3 = (q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  while (idx.length > 3 && guv++ < 5000) {
    var bulundu = false;
    for (var j = 0; j < idx.length; j++) {
      var ia = idx[(j + idx.length - 1) % idx.length], ib = idx[j], ic = idx[(j + 1) % idx.length], a = p[ia], b = p[ib], c = p[ic];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-12) continue;
      var bos = true; for (var k = 0; k < idx.length; k++) { var ik = idx[k]; if (ik === ia || ik === ib || ik === ic) continue; if (icinde(a, b, c, p[ik])) { bos = false; break; } }
      if (!bos) continue;
      out.push([ia, ib, ic]); idx.splice(j, 1); bulundu = true; break;
    }
    if (!bulundu) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
};

var Insa = function () { this.t = { p: [], n: [], c: [] }; this.cam = { p: [], n: [], c: [] }; this.cizgi = []; this.carp = []; this.etiket = []; this.kutu = [Infinity, Infinity, -Infinity, -Infinity, 0]; };
Insa.prototype.genislet = function (x, z, y) { var k = this.kutu; if (x < k[0]) k[0] = x; if (z < k[1]) k[1] = z; if (x > k[2]) k[2] = x; if (z > k[3]) k[3] = z; if (y > k[4]) k[4] = y; };
Insa.prototype.yuz = function (hedef, P, nrm, renk) { /* P: dört köşe (dışbükey dörtgen) */
  var T = hedef === 'cam' ? this.cam : this.t, c = hex(renk), self = this;
  [[0, 1, 2], [0, 2, 3]].forEach(function (u) { u.forEach(function (i) { T.p.push(P[i][0], P[i][1], P[i][2]); T.n.push(nrm[0], nrm[1], nrm[2]); T.c.push(c[0], c[1], c[2]); self.genislet(P[i][0], P[i][2], P[i][1]); }); });
};
/* yönlü kutu: merkez (x, y, z), U plan yönü birim [ux, uz], boylar: l (U boyunca), h (yukarı), t (U'ya dik) */
Insa.prototype.kutu_ = function (cx, cy, cz, ux, uz, l, h, t, renk, o) {
  o = o || {}; var nx = -uz, nz = ux, a = l / 2, b = h / 2, e = t / 2;
  var V = function (su, sy, sn) { return [cx + ux * a * su + nx * e * sn, cy + b * sy, cz + uz * a * su + nz * e * sn]; };
  var p = [V(-1, -1, -1), V(1, -1, -1), V(1, 1, -1), V(-1, 1, -1), V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1)];
  var hd = o.cam ? 'cam' : 't';
  this.yuz(hd, [p[0], p[1], p[2], p[3]], [-nx, 0, -nz], renk); this.yuz(hd, [p[5], p[4], p[7], p[6]], [nx, 0, nz], renk);
  this.yuz(hd, [p[4], p[0], p[3], p[7]], [-ux, 0, -uz], renk); this.yuz(hd, [p[1], p[5], p[6], p[2]], [ux, 0, uz], renk);
  if (!o.ustYok) this.yuz(hd, [p[3], p[2], p[6], p[7]], [0, 1, 0], o.ust || renk);
  if (!o.altYok) this.yuz(hd, [p[4], p[5], p[1], p[0]], [0, -1, 0], renk);
  if (o.cizgi !== false) { var C_ = this.cizgi; (o.cizgi === 'ust' ? [[3, 2], [2, 6], [6, 7], [7, 3]] : [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]).forEach(function (k) { C_.push(p[k[0]], p[k[1]]); }); }
};
Insa.prototype.poli = function (P, y, renk, asagi, cizgi) { /* P: plan noktaları [x, z] (dünya) */
  var self = this, T = this.t, c = hex(renk), tri = ucgenle(P.map(function (q) { return [q[0], -q[1]]; }));
  tri.forEach(function (u) { (asagi ? [u[0], u[2], u[1]] : u).forEach(function (i) { T.p.push(P[i][0], y, P[i][1]); T.n.push(0, asagi ? -1 : 1, 0); T.c.push(c[0], c[1], c[2]); self.genislet(P[i][0], P[i][1], y); }); });
  if (cizgi) for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; this.cizgi.push([a[0], y + .002, a[1]], [b[0], y + .002, b[1]]); }
  return tri.length;
};

var VARS = { H: 2.8, kapiH: 2.1, parapet: .9, pencereUst: 2.2, tavan: true };
/* çizim → sahne. o: { H, kapiH, parapet, pencereUst } (metre) */
var mimariVar = function (d) { return (d.v || []).some(function (v) { return v.tip === 'duvar' || v.tip === 'kapi' || v.tip === 'pencere' || v.tip === 'mahal' || v.tip === 'kolon'; }); };
var insa = function (d, o) {
  if (!(o && o.mimari) && !mimariVar(d)) return insaCizgi(d, o);
  o = Object.assign({}, VARS, o || {});
  var M = function (v) { return C.birimCm(d, v) / 100; }, B = new Insa(), H = o.H;
  var w = function (q) { return [M(q[0]), -M(q[1])]; };            /* plan (x, y) → dünya (x, z) */
  var V = d.v || [], S = [];
  try { S = C.duvarAg(d) || []; } catch (e) { S = []; }
  /* açıklıklar: duvar parçası anahtarı → [{a, b, tip, o}] (çizim birimi, parça başından) */
  var ACK = {}, acikliklar = [];
  V.forEach(function (v) {
    if ((v.tip !== 'kapi' && v.tip !== 'pencere') || !v.duvar) return;
    var g = C.duvarNokta(d, v.duvar, v.s); if (!g || !g.q) return;
    var r = { a: g.t - (v.gen || 0) / 2, b: g.t + (v.gen || 0) / 2, tip: v.tip, v: v, g: g };
    (ACK[v.duvar + '#' + g.q.i] = ACK[v.duvar + '#' + g.q.i] || []).push(r); acikliklar.push(r);
  });
  var duvarSay = 0;
  S.forEach(function (q) {
    var key = q.v.id + '#' + q.i, L_ = (ACK[key] || []).slice().sort(function (x, y) { return x.a - y.a; });
    var e0 = q.e0 || 0, e1 = q.e1 || 0, t = 2 * M(q.h), renk = malzRengi(q.v.malz), ux = q.u[0], uz = -q.u[1];
    var parca = function (t0, t1, y0, y1) {
      if (t1 - t0 <= 1e-6 || y1 - y0 <= 1e-4) return;
      var m = (t0 + t1) / 2, c = [q.c0[0] + q.u[0] * m, q.c0[1] + q.u[1] * m], cw = w(c), l = M(t1 - t0);
      /* yüzler sıva beyazı, kesilen üst yüz malzeme rengi (maket ve kesitte duvar türü okunur) */
      B.kutu_(cw[0], (y0 + y1) / 2, cw[1], ux, uz, l, y1 - y0, t, RENK.duvar, { ust: renk, cizgi: 'ust' }); duvarSay++;
      if (y0 < 1.2) { var a = w([q.c0[0] + q.u[0] * t0, q.c0[1] + q.u[1] * t0]), b = w([q.c0[0] + q.u[0] * t1, q.c0[1] + q.u[1] * t1]); B.carp.push([a[0], a[1], b[0], b[1], t / 2]); }
    };
    var cur = -e0;
    L_.forEach(function (r) {
      var a = Math.max(cur, r.a), b = Math.min(q.l + e1, r.b); if (b <= a) return;
      parca(cur, a, 0, H);
      if (r.tip === 'kapi') parca(a, b, o.kapiH, H); else { parca(a, b, 0, o.parapet); parca(a, b, o.pencereUst, H); }
      cur = b;
    });
    parca(cur, q.l + e1, 0, H);
  });
  /* kapı kanatları ve pencereler */
  acikliklar.forEach(function (r) {
    var g = r.g, v = r.v, gen = M(v.gen || 0), h = M(g.h), ux = g.u[0], uz = -g.u[1], nx = g.n[0], nz = -g.n[1], mrk = w(g.p);
    if (r.tip === 'kapi') {
      var yon = v.yon || 1, Nx = nx * yon, Nz = nz * yon, kh = o.kapiH - .02;
      var yuz = [mrk[0] + Nx * h, mrk[1] + Nz * h];
      var kanat = function (menteSign, gw, aci) {
        var mx = yuz[0] + ux * menteSign * gen / 2, mz = yuz[1] + uz * menteSign * gen / 2, dx = -ux * menteSign, dz = -uz * menteSign;
        var ca = Math.cos(aci), sa = Math.sin(aci), ex = dx * ca + Nx * sa, ez = dz * ca + Nz * sa;
        B.kutu_(mx + ex * gw / 2, kh / 2, mz + ez * gw / 2, ex, ez, gw - .02, kh, .04, RENK.kapi);
      };
      if (v.tur === 'surgu') B.kutu_(mrk[0] + ux * gen * .2, kh / 2, mrk[1] + uz * gen * .2, ux, uz, gen * .6, kh, .04, RENK.kapi);
      else if (v.tur === 'cift') { kanat(-1, gen / 2, 1.15); kanat(1, gen / 2, 1.15); }
      else kanat(v.mt === 'sag' ? 1 : -1, gen, 1.2);
      /* kasa */
      [-1, 1].forEach(function (s) { B.kutu_(mrk[0] + ux * s * (gen / 2 - .025), o.kapiH / 2, mrk[1] + uz * s * (gen / 2 - .025), ux, uz, .05, o.kapiH, 2 * h + .02, RENK.kasa, { cizgi: false }); });
    } else {
      var y0 = o.parapet, y1 = o.pencereUst, ph = y1 - y0;
      B.kutu_(mrk[0], (y0 + y1) / 2, mrk[1], ux, uz, gen - .1, ph - .1, .02, RENK.cam, { cam: true, cizgi: false });
      B.kutu_(mrk[0], y0 + .015, mrk[1], ux, uz, gen + .06, .03, 2 * h + .08, RENK.denizlik);
      [[-1, 0], [1, 0]].forEach(function (s) { B.kutu_(mrk[0] + ux * s[0] * (gen / 2 - .03), (y0 + y1) / 2, mrk[1] + uz * s[0] * (gen / 2 - .03), ux, uz, .06, ph, .07, RENK.kasa, { cizgi: false }); });
      B.kutu_(mrk[0], y1 - .03, mrk[1], ux, uz, gen, .06, .07, RENK.kasa, { cizgi: false });
      if (v.tur === 'cift') B.kutu_(mrk[0], (y0 + y1) / 2, mrk[1], ux, uz, .05, ph, .07, RENK.kasa, { cizgi: false });
    }
  });
  /* DUVAR katmanında yalnız çizgi (şablonlar): ince yüzey */
  if (!S.length) V.forEach(function (v) {
    if (v.tip !== 'line' || String(v.k || '').toUpperCase() !== 'DUVAR') return;
    var a = w([v.x1, v.y1]), b = w([v.x2, v.y2]), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .01) return;
    B.kutu_((a[0] + b[0]) / 2, H / 2, (a[1] + b[1]) / 2, dx / l, dz / l, l, H, .03, RENK.duvar); B.carp.push([a[0], a[1], b[0], b[1], .03]); duvarSay++;
  });
  /* kolonlar */
  V.forEach(function (v) {
    if (v.tip !== 'kolon') return; var c = w([v.x, v.y]);
    if (v.yuv) { var r = M(v.b) / 2, n = 14; for (var i = 0; i < n; i++) { var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, p0 = [c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r], p1 = [c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r], mx = (a0 + a1) / 2;
        B.yuz('t', [[p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p1[0], H, p1[1]], [p0[0], H, p0[1]]], [Math.cos(mx), 0, Math.sin(mx)], RENK.kolon); B.carp.push([p0[0], p0[1], p1[0], p1[1], .01]); }
    } else { var a = (v.a || 0) * Math.PI / 180, ux = Math.cos(a), uz = -Math.sin(a), bx = M(v.b), by = M(v.h2 || v.b);
      B.kutu_(c[0], H / 2, c[1], ux, uz, bx, H, by, RENK.kolon);
      var nx = -uz, nz = ux, k4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (s) { return [c[0] + ux * s[0] * bx / 2 + nx * s[1] * by / 2, c[1] + uz * s[0] * bx / 2 + nz * s[1] * by / 2]; });
      for (var j = 0; j < 4; j++) B.carp.push([k4[j][0], k4[j][1], k4[(j + 1) % 4][0], k4[(j + 1) % 4][1], .01]); }
  });
  /* merdivenler */
  V.forEach(function (v) {
    if (v.tip !== 'merdiven') return;
    var a = (v.a || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], nn = [-u[1], u[0]], o0 = [v.x, v.y], n = Math.max(2, v.n | 0), g = v.g, Wd = v.gen, r = M(v.r || 17.5);
    var P = function (x, y) { return w([o0[0] + u[0] * x + nn[0] * y, o0[1] + u[1] * x + nn[1] * y]); };
    var ux = u[0], uz = -u[1];
    var basamak = function (x0, x1, y0, y1, kot) { var c = P((x0 + x1) / 2, (y0 + y1) / 2); B.kutu_(c[0], kot / 2, c[1], ux, uz, M(Math.abs(x1 - x0)), kot, M(Math.abs(y1 - y0)), RENK.merdiven); };
    if (v.tur === 'sarmal') { var sr = v.gen + (v.bos || 0) / 2, sa = (C.merdivenAci ? C.merdivenAci(v) : 300) * Math.PI / 180 / (n - 1) * (v.ters ? -1 : 1); for (var q = 0; q < n - 1; q++) { var qa = a + sa * (q + .5), qc = w([v.x + Math.cos(qa) * sr * .55, v.y + Math.sin(qa) * sr * .55]); B.kutu_(qc[0], r * (q + 1) - .03, qc[1], Math.cos(qa), -Math.sin(qa), M(sr * .85), .06, M(sr * .6 * Math.abs(sa)), RENK.merdiven); } return; }
    if (v.ters) nn = [-nn[0], -nn[1]];
    if (v.tur === 'l') { var l1 = Math.ceil((n - 2) / 2), l2 = n - 2 - l1; for (var e = 0; e < l1; e++) basamak(e * g, (e + 1) * g, 0, Wd, r * (e + 1)); basamak(l1 * g, l1 * g + Wd, 0, Wd, r * (l1 + 1)); for (e = 0; e < l2; e++) basamak(l1 * g, l1 * g + Wd, Wd + e * g, Wd + (e + 1) * g, r * (l1 + 2 + e)); return; }
    if (v.tur === 'u') {
      var n1 = Math.ceil((n - 1) / 2), n2 = (n - 1) - n1, bos = v.bos || 0, L1 = n1 * g;
      for (var i = 0; i < n1; i++) basamak(i * g, (i + 1) * g, 0, Wd, r * (i + 1));
      basamak(L1, L1 + Wd, 0, 2 * Wd + bos, r * (n1 + 1));
      for (var j = 0; j < n2; j++) basamak(L1 - (j + 1) * g, L1 - j * g, Wd + bos, 2 * Wd + bos, r * (n1 + 2 + j));
    } else for (var k = 0; k < n - 1; k++) basamak(k * g, (k + 1) * g, 0, Wd, r * (k + 1));
  });
  /* mahaller: zemin, tavan, etiket */
  var mahaller = V.filter(function (v) { return v.tip === 'mahal' && v.sinir && v.sinir.length >= 3; });
  mahaller.forEach(function (v) {
    var P = v.sinir.map(w); B.poli(P, .012, zeminRengi(v), false, true);
    var cx = 0, cz = 0; P.forEach(function (q) { cx += q[0]; cz += q[1]; }); cx /= P.length; cz /= P.length;
    var lx = v.x != null ? w([v.x, v.y]) : [cx, cz];
    B.etiket.push({ p: [lx[0], .05, lx[1]], ad: v.ad || v.no || 'Mahal', alan: C.mahalAlan ? C.mahalAlan(d, v) : null, tavan: P });
  });
  var k = B.kutu;
  if (!isFinite(k[0])) { k = B.kutu = [-5, -5, 5, 5, H]; }
  /* bina tabanı (mahal yoksa) ve arazi */
  if (!mahaller.length && duvarSay) B.poli([[k[0], k[1]], [k[2], k[1]], [k[2], k[3]], [k[0], k[3]]], .008, RENK.taban, false, false);
  return { d: d, B: B, H: H, mahal: mahaller.length, duvar: duvarSay, aciklik: acikliklar.length, kapi: acikliklar.filter(function (r) { return r.tip === 'kapi'; }) };
};

/* ======================================================================
   1b) ÇİZGİDEN 3B (13.12.2026): DXF/DWG'den gelen ya da çizgiyle çizilmiş planlar
   Çizimde DUVAR nesnesi yoksa plan çizgilerinden sahne kurulur:
   - Bölge: seçim varsa seçimin kutusu, yoksa EKRANDA görünen alan (çok paftalı DXF'te gezilecek plana yakınlaşıp 3B aç).
   - Bloklar açılır (iç içe), katman adına göre sınıf: duvar / kolon / kapı / pencere / mobilya / yok say / genel.
   - Ölçek: duvar yüzü çiftlerinin aralığından birim kestirilir (mm / cm / m / inç); duvar ≈ 8–45 cm olmalı.
   - Duvar: paralel çizgi çifti (5–65 cm, en yakın komşu, her yüz bir kez kullanılır) → kutu; ortak merkezli yay çifti →
     eğri duvar; ince tarama / ince kapalı çoklu çizgi (2·alan/çevre 5–70 cm) → prizma. Kolon: küçük kapalı biçim / daire.
   - Kapı katmanı: kanat (ince dikdörtgen) 2,10 m; pencere katmanı: parapet + lento + cam. Mobilya/mutfak ekipmanı: 0,75–0,9 m blok.
   - Boşluklar (çizgisiz kapı açıklıkları) zaten açık kalır; yürüyüşte duvarlardan geçilmez. Koordinatlar bölge merkezine taşınır.
   ====================================================================== */
var KATKAT = function (s) { return String(s || '').toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C').replace(/Â/g, 'A'); };
var SINIF = [
  ['duvar', /DUVAR|WALL|PERDE|BOLME|TUGLA|GAZBETON|BRICK|PARTITION|MASONRY|BETONARME|CONC|BETON|BIMS|YIGMA/],
  ['kolon', /KOLON|COLUMN|COLS|S-COL|PILLAR|PILON/],
  ['kapi', /KAPI|DOOR|GATE/],
  ['pencere', /PENCERE|WINDOW|WIN\b|GLAZ|CURTAIN|GIYDIRME|DOGRAMA|CEPHE ?CAM|\bCAM\b/],
  ['mobilya', /MOBILYA|FURN|ESYA|EQUIP|EQPM|EKIPMAN|MASA|TABLE|SANDALYE|CHAIR|KITC|MUTFAK|TEZGAH|DOLAP|SEAT|BANKO|VITRIN|ISLAK|SIHHI|SANIT|\bWC\b|LAVABO|PLUMB|DUS\b|KLOZET|PISUAR|BUZDOLAB|FIRIN|OCAK|DAVLUMBAZ/],
  ['yok', /DIM|OLCU|TEXT|YAZI|ANNO|\bNOT\b|NOTE|AKS|GRID|EKSEN|AXIS|CENTER|DEFPOINT|PLOT|PAFTA|ANTET|TITLE|VIEWPORT|VPORT|KOT|LEVEL|SYMB|SEMBOL|PEYZAJ|LAND|AGAC|TREE|BITKI|ZEMIN|FLOOR|KAPLAMA|TAVAN|CEIL|ASMA|PROJ|GIZLI|HIDDEN|KESIT|SECT|ELEV|GORUNUS|TARAMA|PATT|HATCH|MAHAL|ROOM|AREA|OTOPARK|PARK|ARAC|\bCAR\b|PEOPLE|INSAN|KOORD|COORD|NORTH|KUZEY|REVIZ|REV\b|BULUT|CLOUD|IZ\b|RAMPA OK|OK\b|ARROW|LEJANT|LEGEND/]
];
var sinifBul = function (kat, blok) {
  var a = KATKAT(kat), b = KATKAT(blok);
  for (var i = 0; i < SINIF.length; i++) if (SINIF[i][1].test(a)) return SINIF[i][0];
  if (b) for (var j = 0; j < SINIF.length - 1; j++) if (SINIF[j][1].test(b)) return SINIF[j][0];
  return 'genel';
};
/* bölgedeki yalın parçalar (bloklar açılmış): { seg: [{a,b,s}], yay: [], kapali: [{p,s,tip,blok}], tarama: [{loops,s}], blokKutu: [] } */
var cizgiTopla = function (d, bolge) {
  var R = { seg: [], yay: [], kapali: [], tarama: [], blok: [], katman: {} };
  var icinde = function (b) { return !bolge || !(b[2] < bolge[0] || b[0] > bolge[2] || b[3] < bolge[1] || b[1] > bolge[3]); };
  var kesikMi = function (q) { if (q.ct === 'kesik' || q.ct === 'eksen') return true; var L = C.katman(d, q.k); return !!(L && (L.tip === 'kesik' || L.tip === 'eksen')); };
  var gor = function (q) { var L = C.katman(d, q.k); return !L || L.gorunur !== false; };
  var al = function (q, s, blok) {
    if (s === 'yok' || kesikMi(q)) return;
    R.katman[q.k] = s;
    if (q.tip === 'line') R.seg.push({ a: [q.x1, q.y1], b: [q.x2, q.y2], s: s });
    else if (q.tip === 'pline' && q.p && q.p.length > 1) {
      C.G.kenar(q).forEach(function (e) { R.seg.push({ a: [e[0], e[1]], b: [e[2], e[3]], s: s, kp: q.kapali && q.p.length > 2 ? q : null }); });
      if (q.kapali && q.p.length > 2) R.kapali.push({ p: q.p, s: s, blok: blok });
    }
    else if (q.tip === 'arc') R.yay.push({ cx: q.cx, cy: q.cy, r: q.r, a1: q.a1, a2: q.a2, s: s });
    else if (q.tip === 'circle') { var P = []; for (var i = 0; i < 16; i++) { var t = i / 16 * Math.PI * 2; P.push([q.cx + q.r * Math.cos(t), q.cy + q.r * Math.sin(t)]); } R.kapali.push({ p: P, s: s, daire: true, blok: blok }); }
    else if (q.tip === 'hatch' && q.sinir) R.tarama.push({ loops: q.sinir, s: s });
  };
  (d.v || []).forEach(function (v) {
    if (!gor(v)) return; var b = null; try { b = C.G.kutu(v, d); } catch (e) { b = null; } if (!b || !icinde(b)) return;
    if (v.tip === 'insert') {
      var s0 = sinifBul(v.k, v.blok); if (s0 === 'yok') return; var pr = []; try { pr = C.acil(d, v) || []; } catch (e) { pr = []; }
      var n0 = R.kapali.length;
      pr.forEach(function (q) { if (q.tip === 'text' || q.tip === 'dolgu') return; var s = sinifBul(q.k, v.blok); if (s === 'genel' && s0 !== 'genel') s = s0; al(q, s, v.blok); });
      if (s0 === 'mobilya' && R.kapali.length === n0) R.blok.push({ b: b, blok: v.blok });
      return;
    }
    if (v.tip === 'text' || v.tip === 'mtext' || v.tip === 'dim' || v.tip === 'leader') return;
    al(v, sinifBul(v.k, ''), '');
  });
  return R;
};
/* parça yönü/ofset tablosu ve en yakın paralel komşu araması */
var parcaHazirla = function (S) {
  var NB = 720, kova = {};
  S.forEach(function (s, i) {
    var dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy); s.L = L; if (L <= 0) return;
    var ux = dx / L, uy = dy / L; if (uy < 0 || (uy === 0 && ux < 0)) { ux = -ux; uy = -uy; }
    s.u = [ux, uy]; s.n = [-uy, ux]; s.o = s.a[0] * s.n[0] + s.a[1] * s.n[1];
    var p0 = s.a[0] * ux + s.a[1] * uy, p1 = s.b[0] * ux + s.b[1] * uy; s.t0 = Math.min(p0, p1); s.t1 = Math.max(p0, p1);
    s.bin = Math.floor(Math.atan2(uy, ux) / Math.PI * NB) % NB; s.i = i; s.kul = [];
    (kova[s.bin] = kova[s.bin] || []).push(s);
  });
  Object.keys(kova).forEach(function (k) { kova[k].sort(function (a, b) { return a.o - b.o; }); });
  return { NB: NB, kova: kova };
};
/* s'ye göre c'nin ofseti ve aralığı (ters yönlü komşu çevrilir) */
var gore = function (s, c) { if (s.u[0] * c.u[0] + s.u[1] * c.u[1] >= 0) return { o: c.o, t0: c.t0, t1: c.t1 }; return { o: -c.o, t0: -c.t1, t1: -c.t0 }; };
var adaylar = function (T, s) { var out = []; [-1, 0, 1].forEach(function (k) { var L = T.kova[(s.bin + k + T.NB) % T.NB]; if (L) out = out.concat(L); }); return out; };
/* birim kestirimi: her parçanın en yakın örtüşen paralel komşusuna uzaklığı → duvar kalınlığına (8–45 cm) en çok uyan ölçek */
var olcekKestir = function (S, T, beyan) {
  var D_ = [];
  S.forEach(function (s) { if (!s.u || D_.length > 6000) return; var en = Infinity;
    adaylar(T, s).forEach(function (c) { if (c === s) return; var g = gore(s, c), dz = g.o - s.o; if (dz <= 1e-9 || dz >= en) return; var ov = Math.min(s.t1, g.t1) - Math.max(s.t0, g.t0); if (ov > Math.min(s.L, c.L) * .5) en = dz; });
    if (isFinite(en)) D_.push(en); });
  var aday = [beyan, .001, .01, 1].filter(function (x, i, a) { return x > 0 && a.indexOf(x) === i; }), en = null;
  aday.forEach(function (k) { var n = D_.filter(function (x) { return x * k >= .08 && x * k <= .45; }).length; if (!en || n > en.n * 1.25 || (k === beyan && n >= en.n * .8)) en = { k: k, n: n }; });
  return { k: en && en.n >= 3 ? en.k : beyan, ornek: D_.length, eslesen: en ? en.n : 0 };
};
var alanCevre = function (P) { var a = 0, c = 0; for (var i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; c += Math.hypot(q[0] - p[0], q[1] - p[1]); } return { a: Math.abs(a / 2), c: c, yon: a >= 0 ? 1 : -1 }; };
var kutuP = function (P) { var b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b; };
/* dikey prizma (dünya noktaları [x,z]) */
Insa.prototype.prizma = function (P, y0, y1, renk, o) {
  o = o || {}; if (P.length < 3) return; var ac = alanCevre(P), sg = ac.yon, self = this;
  for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1e-6) continue;
    var nx = dz / l * sg, nz = -dx / l * sg; self.yuz('t', [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [nx, 0, nz], renk);
    if (o.carp) self.carp.push([a[0], a[1], b[0], b[1], .01]); if (o.cizgi !== false) self.cizgi.push([a[0], y1, a[1]], [b[0], y1, b[1]]); }
  if (!o.ustYok) { try { this.poli(P, y1, o.ust || renk, false, false); } catch (e) { /* içbükey üçgenleme olmadı */ } }
};
var insaCizgi = function (d, o) {
  o = Object.assign({}, VARS, o || {});
  var B = new Insa(), H = o.H, R = cizgiTopla(d, o.bolge), beyan = (C.BIRIM[d.birim] || C.BIRIM.mm).k / 1000;
  var S = R.seg.filter(function (s) { return s.s !== 'mobilya'; }), T = parcaHazirla(S), ol = olcekKestir(S.filter(function (s) { return s.s === 'duvar' || s.s === 'genel' || s.s === 'kolon'; }), T, beyan), k = ol.k;
  var bb = o.bolge || (function () { var q = [Infinity, Infinity, -Infinity, -Infinity]; S.forEach(function (s) { [s.a, s.b].forEach(function (p) { q[0] = Math.min(q[0], p[0]); q[1] = Math.min(q[1], p[1]); q[2] = Math.max(q[2], p[0]); q[3] = Math.max(q[3], p[1]); }); }); return isFinite(q[0]) ? q : [0, 0, 0, 0]; })();
  var ox = (bb[0] + bb[2]) / 2, oy = (bb[1] + bb[3]) / 2;
  var w = function (q) { return [(q[0] - ox) * k, -(q[1] - oy) * k]; }, M = function (v) { return v * k; };
  var duvarVar = S.some(function (s) { return s.s === 'duvar'; }), sayac = { duvar: 0, kolon: 0, pencere: 0, kapi: 0, mobilya: 0, egri: 0 };
  var tMin = .05 / k, tMax = .65 / k, tMaxG = .45 / k, ovMin = .12 / k;
  var kutuDuvar = function (s, t0, t1, oMid, kal, y0, y1, renk, carp) {
    var m = (t0 + t1) / 2, c = [s.u[0] * m + s.n[0] * oMid, s.u[1] * m + s.n[1] * oMid], cw = w(c), l = M(t1 - t0), ux = s.u[0], uz = -s.u[1];
    B.kutu_(cw[0], (y0 + y1) / 2, cw[1], ux, uz, l, y1 - y0, M(kal), renk, { cizgi: 'ust' });
    if (carp) { var a = w([s.u[0] * t0 + s.n[0] * oMid, s.u[1] * t0 + s.n[1] * oMid]), b2 = w([s.u[0] * t1 + s.n[0] * oMid, s.u[1] * t1 + s.n[1] * oMid]); B.carp.push([a[0], a[1], b2[0], b2[1], M(kal) / 2]); }
  };
  var bosluk = function (s, a, b) { var iv = [[a, b]]; s.kul.forEach(function (r) { var y = []; iv.forEach(function (q) { if (r[1] <= q[0] || r[0] >= q[1]) { y.push(q); return; } if (r[0] > q[0]) y.push([q[0], r[0]]); if (r[1] < q[1]) y.push([r[1], q[1]]); }); iv = y; }); return iv; };
  /* ince kapalı biçimler (duvar dikdörtgenleri) prizma olur; kenarları eşleştirmeye girmez */
  var prizmaKp = [];
  R.kapali.forEach(function (c) {
    var ac = alanCevre(c.p), kb = kutuP(c.p), kal = 2 * ac.a / Math.max(ac.c, 1e-9), en = Math.max(kb[2] - kb[0], kb[3] - kb[1]) * k, boy = Math.min(kb[2] - kb[0], kb[3] - kb[1]) * k, P = c.p.map(w);
    if (c.s === 'mobilya') { if (en > 8 || en < .15) return; var h = /KITC|MUTFAK|TEZGAH|DOLAP|BUZDOLAB|FIRIN|OCAK|BANKO/.test(KATKAT(c.blok)) ? .9 : /WC|KLOZET|PISUAR|LAVABO|DUS/.test(KATKAT(c.blok)) ? .42 : .75; B.prizma(P, 0, h, '#B88A5E', { carp: true, cizgi: false }); sayac.mobilya++; return; }
    if (c.s === 'kapi') { if (kal * k <= .09 && en >= .5 && en <= 1.6) { B.prizma(P, 0, o.kapiH - .02, RENK.kapi, { cizgi: false }); sayac.kapi++; } return; }
    if ((c.s === 'kolon' || c.s === 'duvar' || c.s === 'genel') && en <= 1.6 && boy >= .15 && ac.a * k * k <= 2.5 && (c.s !== 'genel' || c.dolu)) { B.prizma(P, 0, H, RENK.kolon, { carp: true }); prizmaKp.push(c.p); sayac.kolon++; return; }
    if ((c.s === 'duvar' || c.s === 'kolon') && kal * k >= .05 && kal * k <= .7) { B.prizma(P, 0, H, RENK.duvar, { carp: true, ust: RENK.betonarme }); prizmaKp.push(c.p); sayac.duvar++; }
  });
  /* taramalar: ince → duvar kütlesi, küçük derli toplu → kolon; geniş (zemin) yok sayılır */
  R.tarama.forEach(function (t) {
    if (t.s === 'mobilya' || t.s === 'pencere' || t.s === 'kapi') return;
    t.loops.forEach(function (L) { if (!L || L.length < 3) return; var ac = alanCevre(L), kb = kutuP(L), kal = 2 * ac.a / Math.max(ac.c, 1e-9) * k, en = Math.max(kb[2] - kb[0], kb[3] - kb[1]) * k, P = L.map(w);
      if (en <= 1.6 && ac.a * k * k <= 2.5 && ac.a * k * k >= .02) { B.prizma(P, 0, H, RENK.kolon, { carp: true }); sayac.kolon++; return; }
      if (kal >= .05 && kal <= .7 && en > .3) { B.prizma(P, 0, H, RENK.duvar, { carp: true, ust: RENK.betonarme, ustYok: L.length > 400 }); sayac.duvar++; } });
  });
  /* duvar: paralel çizgi çiftleri (en yakın komşu, her yüz bir kez) */
  var duvarS = S.filter(function (s) { return s.u && (s.s === 'duvar' || s.s === 'kolon' || s.s === 'genel') && prizmaKp.indexOf(s.kp && s.kp.p) < 0 && s.L >= ovMin; }).sort(function (a, b) { return a.o - b.o; });
  duvarS.forEach(function (s) {
    var C_ = adaylar(T, s).filter(function (c) { return c !== s && c.u && (c.s === 'duvar' || c.s === 'kolon' || c.s === 'genel') && prizmaKp.indexOf(c.kp && c.kp.p) < 0; }).map(function (c) { var g = gore(s, c); return { c: c, o: g.o - s.o, t0: g.t0, t1: g.t1, ters: g.o !== c.o }; })
      .filter(function (x) { var genel = s.s === 'genel' && x.c.s === 'genel'; if (genel && duvarVar) return false; return x.o >= tMin && x.o <= (genel ? tMaxG : tMax); }).sort(function (a, b) { return a.o - b.o; });
    C_.forEach(function (x) {
      bosluk(s, Math.max(s.t0, x.t0), Math.min(s.t1, x.t1)).forEach(function (iv) {
        /* komşunun da bu aralığı boş olmalı (komşu koordinatında) */
        var a = x.ters ? -iv[1] : iv[0], b = x.ters ? -iv[0] : iv[1];
        bosluk(x.c, a, b).forEach(function (iv2) { var p0 = x.ters ? -iv2[1] : iv2[0], p1 = x.ters ? -iv2[0] : iv2[1]; if (p1 - p0 < ovMin) return;
          kutuDuvar(s, p0, p1, s.o + x.o / 2, x.o, 0, H, RENK.duvar, true); sayac.duvar++;
          s.kul.push([p0, p1]); x.c.kul.push([x.ters ? -p1 : p0, x.ters ? -p0 : p1]); });
      });
    });
  });
  /* eğri duvar: ortak merkezli yay çiftleri */
  var yaylar = R.yay.filter(function (y) { return y.s === 'duvar' || y.s === 'genel' || y.s === 'kolon'; });
  var aralik = function (y) { var a1 = ((y.a1 % 360) + 360) % 360, a2 = ((y.a2 % 360) + 360) % 360; if (a2 <= a1) a2 += 360; return [a1, a2]; };
  yaylar.forEach(function (y, i) { yaylar.slice(i + 1).forEach(function (z) {
    if (Math.hypot(y.cx - z.cx, y.cy - z.cy) > .02 / k) return; var dr = Math.abs(y.r - z.r); if (dr < tMin || dr > tMax) return;
    var A = aralik(y), Bz = aralik(z), a0 = Math.max(A[0], Bz[0]), a1 = Math.min(A[1], Bz[1]); if (a1 - a0 < 2) { a0 = Math.max(A[0], Bz[0] - 360); a1 = Math.min(A[1], Bz[1] - 360); if (a1 - a0 < 2) return; }
    var rm = (y.r + z.r) / 2, n = Math.max(2, Math.ceil((a1 - a0) / 6));
    for (var j = 0; j < n; j++) { var t0 = (a0 + (a1 - a0) * j / n) * Math.PI / 180, t1 = (a0 + (a1 - a0) * (j + 1) / n) * Math.PI / 180;
      var p = [y.cx + rm * Math.cos(t0), y.cy + rm * Math.sin(t0)], q = [y.cx + rm * Math.cos(t1), y.cy + rm * Math.sin(t1)], pw = w(p), qw = w(q), dx = qw[0] - pw[0], dz = qw[1] - pw[1], l = Math.hypot(dx, dz);
      B.kutu_((pw[0] + qw[0]) / 2, H / 2, (pw[1] + qw[1]) / 2, dx / l, dz / l, l + M(dr) * .3, H, M(dr), RENK.duvar, { cizgi: 'ust' }); B.carp.push([pw[0], pw[1], qw[0], qw[1], M(dr) / 2]); }
    sayac.egri++; sayac.duvar++;
  }); });
  /* pencere: pencere katmanındaki paralel çiftler → parapet + lento + cam */
  var pS = R.seg.filter(function (s) { return s.s === 'pencere'; }), pT = parcaHazirla(pS);
  pS.slice().sort(function (a, b) { return a.o - b.o; }).forEach(function (s) {
    if (!s.u) return;
    adaylar(pT, s).filter(function (c) { return c !== s && c.u; }).map(function (c) { var g = gore(s, c); return { c: c, o: g.o - s.o, t0: g.t0, t1: g.t1, ters: g.o !== c.o }; })
      .filter(function (x) { return x.o >= .01 / k && x.o <= .7 / k && Math.min(s.t1, x.t1) - Math.max(s.t0, x.t0) > .2 / k; }).sort(function (a, b) { return a.o - b.o; }).slice(0, 1).forEach(function (x) {
        bosluk(s, Math.max(s.t0, x.t0), Math.min(s.t1, x.t1)).forEach(function (iv) { if ((iv[1] - iv[0]) * k < .25) return;
          var om = s.o + x.o / 2, kal = Math.max(x.o, .1 / k);
          kutuDuvar(s, iv[0], iv[1], om, kal, 0, o.parapet, RENK.duvar, true); kutuDuvar(s, iv[0], iv[1], om, kal, o.pencereUst, H, RENK.duvar, false);
          var m = (iv[0] + iv[1]) / 2, c = w([s.u[0] * m + s.n[0] * om, s.u[1] * m + s.n[1] * om]);
          B.kutu_(c[0], (o.parapet + o.pencereUst) / 2, c[1], s.u[0], -s.u[1], M(iv[1] - iv[0]) - .04, o.pencereUst - o.parapet - .04, .02, RENK.cam, { cam: true, cizgi: false });
          s.kul.push(iv); sayac.pencere++; });
      });
  });
  /* blok kutusu olarak mobilya (kapalı biçimi olmayan bloklar) */
  R.blok.forEach(function (x) { var b = x.b, en = Math.max(b[2] - b[0], b[3] - b[1]) * k; if (en > 6 || en < .2) return; var P = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(w); B.prizma(P, 0, /KITC|MUTFAK|TEZGAH|DOLAP|BANKO/.test(KATKAT(x.blok)) ? .9 : .75, '#B88A5E', { carp: true, cizgi: false }); sayac.mobilya++; });
  var kb = B.kutu; if (!isFinite(kb[0])) kb = B.kutu = [-5, -5, 5, 5, H];
  if (sayac.duvar) B.poli([[kb[0], kb[1]], [kb[2], kb[1]], [kb[2], kb[3]], [kb[0], kb[3]]], .008, RENK.taban, false, false);
  /* yürüyüş başlangıcı: dört yönde de duvarla çevrili, duvarlara en uzak nokta (büyük salonun ortası) */
  var bas = null, cs = B.carp.length > 6000 ? B.carp.filter(function (x, i) { return i % Math.ceil(B.carp.length / 6000) === 0; }) : B.carp;
  if (sayac.duvar && cs.length) { var N = 24, en = -1;
    for (var gi = 1; gi < N; gi++) for (var gj = 1; gj < N; gj++) { var x = kb[0] + (kb[2] - kb[0]) * gi / N, z = kb[1] + (kb[3] - kb[1]) * gj / N, yon = [0, 0, 0, 0], md = Infinity;
      cs.forEach(function (c) { var ax = c[0], az = c[1], bx = c[2], bz = c[3], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0; md = Math.min(md, Math.hypot(x - ax - dx * t, z - az - dz * t) - c[4]);
        if ((az - z) * (bz - z) <= 0 && az !== bz) { var xi = ax + (z - az) / (bz - az) * dx; if (xi > x) yon[0] = 1; else yon[1] = 1; }
        if ((ax - x) * (bx - x) <= 0 && ax !== bx) { var zi = az + (x - ax) / (bx - ax) * dz; if (zi > z) yon[2] = 1; else yon[3] = 1; } });
      if (yon[0] && yon[1] && yon[2] && yon[3] && md > .45 && md > en) { en = md; bas = [x, z]; } } }
  var birimAd = { '0.001': 'mm', '0.01': 'cm', '1': 'm', '0.0254': 'inç' }[String(k)] || d.birim;
  return { d: d, B: B, H: H, mahal: 0, duvar: sayac.duvar, aciklik: sayac.pencere + sayac.kapi, kapi: [], baslangic: bas, cizgi: { sayac: sayac, birim: birimAd, olcekDegisti: Math.abs(k - beyan) > 1e-12, katman: R.katman, bolge: !!o.bolge } };
};

/* ======================================================================
   2) GÜNEŞ (basit güneş konumu; enlem 39°, saat yerel güneş saati)
   ====================================================================== */
var gunes = function (ay, saat, kuzey, enlem) {
  enlem = (enlem == null ? 39 : enlem) * Math.PI / 180;
  var gun = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344][Math.max(0, Math.min(11, (ay | 0) - 1))];
  var dek = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + gun) / 365), ha = (saat - 12) * 15 * Math.PI / 180;
  var sinY = Math.sin(enlem) * Math.sin(dek) + Math.cos(enlem) * Math.cos(dek) * Math.cos(ha), yuk = Math.asin(Math.max(-1, Math.min(1, sinY)));
  var az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(enlem) - Math.tan(dek) * Math.cos(enlem)); /* güneyden batıya */
  /* dünya: plan yukarı = kuzey (kuzey açısı kadar döner); güney = +z */
  var k = (kuzey || 0) * Math.PI / 180, yatay = Math.cos(yuk);
  var sx = -Math.sin(az) * yatay, sz = Math.cos(az) * yatay;          /* az=0 → güney (+z), batı → -x */
  var rx = sx * Math.cos(k) - sz * Math.sin(k), rz = sx * Math.sin(k) + sz * Math.cos(k);
  return { yon: [rx, Math.sin(yuk), rz], yukseklik: yuk * 180 / Math.PI, gece: yuk <= 0.02 };
};

/* ======================================================================
   3) WEBGL2 GÖRÜNTÜLEYİCİ
   ====================================================================== */
var m4 = {
  carp: function (a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  persp: function (fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  orto: function (l, r, b, t, n, f) { var o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  bak: function (e, c, up) {
    var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], zl = Math.hypot(z[0], z[1], z[2]) || 1; z = [z[0] / zl, z[1] / zl, z[2] / zl];
    var x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]], xl = Math.hypot(x[0], x[1], x[2]) || 1; x = [x[0] / xl, x[1] / xl, x[2] / xl];
    var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
  }
};
var VS = '#version 300 es\nin vec3 aP; in vec3 aN; in vec3 aC; uniform mat4 uVP; uniform mat4 uL; out vec3 vN; out vec3 vC; out vec3 vW; out vec4 vL;\nvoid main(){ vN=aN; vC=aC; vW=aP; vL=uL*vec4(aP,1.0); gl_Position=uVP*vec4(aP,1.0); }';
var FS = '#version 300 es\nprecision highp float; precision highp sampler2DShadow;\nin vec3 vN; in vec3 vC; in vec3 vW; in vec4 vL; uniform vec3 uLd; uniform float uGun; uniform float uKes; uniform float uAlfa; uniform sampler2DShadow uSh; uniform float uGolge; uniform vec3 uGoz; uniform float uIc; out vec4 o;\n' +
  'float golge(){ if(uGolge<0.5) return 1.0; vec3 p=vL.xyz/vL.w*0.5+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0; float s=0.0; float t=1.0/2048.0; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uSh, vec3(p.xy+vec2(float(i),float(j))*t, p.z-0.0015)); return s/9.0; }\n' +
  'void main(){ if(vW.y>uKes) discard; vec3 n=normalize(vN); if(uAlfa>0.99 && dot(n,uGoz-vW)<0.0){ o=vec4(0.30,0.32,0.36,1.0); return; } float hemi=mix(0.55+0.45*n.y, 0.8+0.2*n.y, uIc); float dif=max(dot(n,normalize(uLd)),0.0)*uGun*golge(); vec3 c=vC*(mix(0.42,0.5,uIc)*hemi+mix(0.18,0.36,uIc)+0.62*dif); float sis=clamp(length(vW-uGoz)/160.0,0.0,1.0); c=mix(c,vec3(0.86,0.9,0.95),sis*0.35); o=vec4(c,uAlfa); }';
var VS0 = '#version 300 es\nin vec3 aP; uniform mat4 uL; void main(){ gl_Position=uL*vec4(aP,1.0); }';
var FS0 = '#version 300 es\nprecision mediump float; out vec4 o; void main(){ o=vec4(1.0); }';
var VSL = '#version 300 es\nin vec3 aP; uniform mat4 uVP; out float vY; void main(){ vY=aP.y; gl_Position=uVP*vec4(aP,1.0); gl_Position.z-=0.0004*gl_Position.w; }';
var FSL = '#version 300 es\nprecision mediump float; in float vY; uniform float uKes; uniform float uA; out vec4 o; void main(){ if(vY>uKes) discard; o=vec4(0.16,0.18,0.22,uA); }';

var Goruntu = function (tuval) {
  var gl = tuval.getContext('webgl2', { antialias: true, preserveDrawingBuffer: false, alpha: false });
  if (!gl) throw new Error('webgl2');
  this.gl = gl; this.tuval = tuval;
  var der = function (src, tur) { var s = gl.createShader(tur); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  var prog = function (v, f) { var p = gl.createProgram(); gl.attachShader(p, der(v, gl.VERTEX_SHADER)); gl.attachShader(p, der(f, gl.FRAGMENT_SHADER)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  this.P = prog(VS, FS); this.P0 = prog(VS0, FS0); this.PL = prog(VSL, FSL);
  /* gölge haritası */
  this.SH = 2048; this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SH, this.SH);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  this.parcalar = {};
};
Goruntu.prototype.yukle = function (ad, T, cizgi) {
  var gl = this.gl, eski = this.parcalar[ad]; if (eski) eski.b.forEach(function (b) { gl.deleteBuffer(b); });
  var buf = function (a) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return b; };
  if (cizgi) { var p = []; T.forEach(function (q) { p.push(q[0], q[1], q[2]); }); this.parcalar[ad] = { n: T.length, b: [buf(p)], cizgi: true }; return; }
  this.parcalar[ad] = { n: T.p.length / 3, b: [buf(T.p), buf(T.n), buf(T.c)] };
};
Goruntu.prototype.bagla = function (pr, parca, sadeceP) {
  var gl = this.gl, ad = ['aP', 'aN', 'aC'];
  for (var i = 0; i < (sadeceP ? 1 : 3); i++) { var l = gl.getAttribLocation(pr, ad[i]); if (l < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, parca.b[i]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); }
};
/* s: { VP, L (ışık VP), ld, gun, kes, golge, goz, gok, ciz: [adlar], cam: [adlar], cizgi: ad } */
Goruntu.prototype.ciz = function (s) {
  var gl = this.gl, self = this, w = this.tuval.width, h = this.tuval.height;
  gl.enable(gl.DEPTH_TEST);
  if (s.golge) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SH, this.SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.P0);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.P0, 'uL'), false, s.L);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    s.ciz.forEach(function (a) { var p = self.parcalar[a]; if (!p || !p.n) return; self.bagla(self.P0, p, true); gl.drawArrays(gl.TRIANGLES, 0, p.n); });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, w, h); gl.clearColor(s.gok[0], s.gok[1], s.gok[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  var P = this.P; gl.useProgram(P);
  var u = function (n) { return gl.getUniformLocation(P, n); };
  gl.uniformMatrix4fv(u('uVP'), false, s.VP); gl.uniformMatrix4fv(u('uL'), false, s.L); gl.uniform3fv(u('uLd'), s.ld); gl.uniform1f(u('uGun'), s.gun); gl.uniform1f(u('uKes'), s.kes); gl.uniform1f(u('uGolge'), s.golge ? 1 : 0); gl.uniform3fv(u('uGoz'), s.goz); gl.uniform1f(u('uIc'), s.ic ? 1 : 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.uniform1i(u('uSh'), 0);
  gl.uniform1f(u('uAlfa'), 1); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
  s.ciz.forEach(function (a) { var p = self.parcalar[a]; if (!p || !p.n) return; self.bagla(P, p); gl.drawArrays(gl.TRIANGLES, 0, p.n); });
  gl.disable(gl.POLYGON_OFFSET_FILL);
  if (s.cizgi && this.parcalar[s.cizgi] && this.parcalar[s.cizgi].n) {
    var PL = this.PL; gl.useProgram(PL); gl.uniformMatrix4fv(gl.getUniformLocation(PL, 'uVP'), false, s.VP); gl.uniform1f(gl.getUniformLocation(PL, 'uKes'), s.kes); gl.uniform1f(gl.getUniformLocation(PL, 'uA'), s.cizgiA);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); this.bagla(PL, this.parcalar[s.cizgi], true); gl.drawArrays(gl.LINES, 0, this.parcalar[s.cizgi].n);
  }
  if (s.cam.length) {
    gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u('uAlfa'), .32);
    s.cam.forEach(function (a) { var p = self.parcalar[a]; if (!p || !p.n) return; self.bagla(P, p); gl.drawArrays(gl.TRIANGLES, 0, p.n); });
    gl.depthMask(true);
  }
  gl.disable(gl.BLEND);
};

/* ======================================================================
   4) PENCERE: maket / yürü, kesit, tavan, güneş, insan, etiketler, PNG
   ====================================================================== */
var DURUM = { mod: 'maket', tavan: false, insan: true, etiket: true, kes: 99, kuzey: 0, ay: 6, saat: 14, H: 2.8, golge: true };
try { Object.assign(DURUM, JSON.parse(localStorage.getItem('acadex.cad.3b') || '{}')); } catch (e) { /* yok */ }
var durumYaz = function () { try { localStorage.setItem('acadex.cad.3b', JSON.stringify({ tavan: DURUM.tavan, insan: DURUM.insan, etiket: DURUM.etiket, kuzey: DURUM.kuzey, ay: DURUM.ay, saat: DURUM.saat, H: DURUM.H, golge: DURUM.golge })); } catch (e) { /* yok */ } };
var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

var ac = null;
/* çarpışma: yürüyen kişi r = 0,22 m'lik daire; duvar parçaları (eksen + yarı kalınlık) dışına itilir */
var carpis = function (segs, x, z, r) {
  r = r == null ? .22 : r;
  segs.forEach(function (s) {
    var ax = s[0], az = s[1], bx = s[2], bz = s[3], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    var px = ax + dx * t, pz = az + dz * t, ux = x - px, uz = z - pz, l = Math.hypot(ux, uz), en = r + s[4];
    if (l < en && l > 1e-6) { x = px + ux / l * en; z = pz + uz / l * en; }
  });
  return [x, z];
};
/* adım adım yürü (küçük adımlarla duvarın içinden atlamadan) */
var yuruYol = function (segs, x, z, hx, hz, adim) {
  adim = adim || .05; var l = Math.hypot(hx - x, hz - z), n = Math.max(1, Math.ceil(l / adim));
  var dx = (hx - x) / n, dz = (hz - z) / n;
  for (var i = 0; i < n; i++) { var q = carpis(segs, x + dx, z + dz); q = carpis(segs, q[0], q[1]); x = q[0]; z = q[1]; }
  return [x, z];
};
var icindeMi = function (x, z, P) { var ic = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) ic = !ic; } return ic; };
var stil = function () { if (D.getElementById('c3-stil')) return; var e = D.createElement('style'); e.id = 'c3-stil'; e.textContent = ".c3{position:fixed;inset:0;z-index:4000;background:#C7D6E6;color:#1F2633;font:14px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;overflow:hidden;animation:c3g .28s ease-out}\n@keyframes c3g{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}\n@media (prefers-reduced-motion:reduce){.c3{animation:none}}\n.c3-t{position:absolute;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none;cursor:grab}\n.c3-t:active{cursor:grabbing}\n.c3.yuru .c3-t{cursor:crosshair}\n.c3-et{position:absolute;inset:0;pointer-events:none}\n.c3-et span{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.88);border:1px solid rgba(31,38,51,.12);border-radius:8px;padding:3px 8px;text-align:center;white-space:nowrap;box-shadow:0 2px 8px rgba(20,30,50,.12)}\n.c3-et span.c3-oda{left:50%;top:auto;bottom:22px;transform:translateX(-50%);padding:6px 14px;font-size:14px}.c3-et b{display:block;font-size:12px;font-weight:650}.c3-et small{display:block;font-size:11px;color:#5A6475}\n.c3-u{position:absolute;left:12px;right:12px;top:12px;display:flex;align-items:center;gap:12px;pointer-events:none}\n.c3-u>*{pointer-events:auto}\n.c3-ad{background:rgba(255,255,255,.9);backdrop-filter:blur(8px);border-radius:12px;padding:7px 12px;min-width:0;max-width:38vw;box-shadow:0 4px 18px rgba(20,30,50,.14)}\n.c3-ad b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.c3-ad small{display:block;color:#5A6475;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.c3-mod{margin:0 auto;display:flex;background:rgba(255,255,255,.9);backdrop-filter:blur(8px);border-radius:999px;padding:4px;box-shadow:0 4px 18px rgba(20,30,50,.14)}\n.c3-mod button{border:0;background:none;border-radius:999px;padding:8px 16px;font:inherit;font-weight:600;color:#3A4456;cursor:pointer}\n.c3-mod button[aria-pressed=true]{background:#2D5BD3;color:#fff}\n.c3-sag{display:flex;gap:6px}\n.c3-b{border:0;background:rgba(255,255,255,.9);backdrop-filter:blur(8px);border-radius:10px;padding:8px 12px;font:inherit;font-weight:600;color:#1F2633;cursor:pointer;box-shadow:0 4px 18px rgba(20,30,50,.14)}\n.c3-b:hover,.c3-mod button:hover{filter:brightness(.96)}\n.c3-b:focus-visible,.c3-mod button:focus-visible,.c3-p input:focus-visible{outline:2px solid #2D5BD3;outline-offset:2px}\n.c3-x{font-size:20px;line-height:1;padding:6px 12px}\n.c3-p{position:absolute;right:12px;top:70px;width:270px;max-height:calc(100% - 90px);overflow:auto;background:rgba(255,255,255,.93);backdrop-filter:blur(10px);border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px rgba(20,30,50,.18);transition:transform .25s,opacity .25s}\n.c3.panel-kapali .c3-p{transform:translateX(120%);opacity:0;pointer-events:none}\n.c3-p h4{margin:12px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#5A6475}\n.c3-s{display:block;margin:8px 0}.c3-s span{display:flex;justify-content:space-between;font-size:12.5px}.c3-s b{font-weight:650;color:#2D5BD3}\n.c3-s input{width:100%;accent-color:#2D5BD3}\n.c3-k{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;margin:8px 0;font-size:12.5px}.c3-k label{display:flex;gap:6px;align-items:center;cursor:pointer}\n.c3-gun,.c3-ip{margin:6px 0 0;font-size:11.5px;color:#5A6475}\n.c3-pusula{position:absolute;left:16px;bottom:16px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:0 4px 14px rgba(20,30,50,.16);display:grid;place-items:center}\n.c3-pusula i{font-style:normal;font-weight:800;color:#C2412D;display:block;transition:transform .2s}\n.c3-pusula i::before{content:'';display:block;width:0;height:0;margin:0 auto 1px;border:5px solid transparent;border-bottom:9px solid #C2412D;border-top:0}\n.c3-joy{position:absolute;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.7);display:none;pointer-events:none}\n.c3-joy.acik{display:block}.c3-joy i{position:absolute;left:32px;top:32px;width:36px;height:36px;border-radius:50%;background:rgba(45,91,211,.85)}\n.c3-uyari{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);max-width:min(560px,90vw);background:#1F2633;color:#fff;border-radius:12px;padding:10px 14px;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.25)}\n.c3-orn{margin:12px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(45,91,211,.07);display:flex;flex-wrap:wrap;gap:6px;align-items:center}.c3-orn b{width:100%;font-size:13px}\nbody.c3-acik{overflow:hidden}\n@media (max-width:760px){.c3-u{flex-wrap:wrap;gap:8px}.c3-ad{max-width:calc(100% - 140px);order:1}.c3-sag{order:2;margin-left:auto}.c3-mod{order:3;margin:0 auto}.c3-p{left:8px;right:8px;width:auto;top:auto;bottom:8px;max-height:44vh}.c3-pusula{top:120px;bottom:auto;left:auto;right:12px}.c3-b[data-c3-png]{display:none}}"; D.head.appendChild(e); };
/* ilk kapının dışarı bakan yüzü: kapı normalinin bina merkezinden uzaklaşan yönü */
var disari = function (sahne, cx, cz) {
  var r = sahne.kapi[0]; if (!r) return null;
  var d = sahne.d, M = function (v) { return C.birimCm(d, v) / 100; }, g = r.g, x = M(g.p[0]), z = -M(g.p[1]), nx = g.n[0], nz = -g.n[1];
  if ((x + nx - cx) * (x + nx - cx) + (z + nz - cz) * (z + nz - cz) < (x - nx - cx) * (x - nx - cx) + (z - nz - cz) * (z - nz - cz)) { nx = -nx; nz = -nz; }
  return { x: x, z: z, nx: nx, nz: nz, ux: g.u[0], uz: -g.u[1] };
};
/* yapı motoru (cad/yapi/) yüklüyse o açılır; WebGL2 yoksa ya da motor inmezse aşağıdaki sade görüntüleyici */
var uc3bAc = function (d) { if (C.yapi && C.yapi.ac) return C.yapi.ac(d, uc3bSade); return uc3bSade(d); };
var uc3bSade = function (d) {
  d = d || (U && U.d) || C.belge(); if (ac) ac.kapat(); stil();
  var kok = D.createElement('div'); kok.className = 'c3'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', '3B görünüm: ' + (d.ad || ''));
  kok.innerHTML = '<canvas class="c3-t" tabindex="0" aria-label="3B sahne"></canvas><div class="c3-et" aria-hidden="true"></div>' +
    '<header class="c3-u"><div class="c3-ad"><b>' + X(d.ad || 'Adsız çizim') + '</b><small data-c3-bilgi></small></div>' +
      '<div class="c3-mod" role="group" aria-label="Görünüm"><button type="button" data-c3-mod="maket">Maket</button><button type="button" data-c3-mod="yuru">İçeride gez</button></div>' +
      '<div class="c3-sag"><button type="button" class="c3-b" data-c3-png title="Görüntüyü PNG olarak indir">PNG</button><button type="button" class="c3-b" data-c3-panel aria-expanded="true">Ayarlar</button><button type="button" class="c3-b c3-x" data-c3-kapat aria-label="Kapat (Esc)">×</button></div></header>' +
    '<aside class="c3-p" data-c3-p>' +
      '<label class="c3-s"><span>Yükseklik kesiti <b data-c3-kesd>kapalı</b></span><input type="range" min="0.3" max="3.6" step="0.05" data-c3-kes></label>' +
      '<label class="c3-s"><span>Kat yüksekliği <b data-c3-hd></b></span><input type="range" min="2.4" max="4" step="0.05" data-c3-h></label>' +
      '<div class="c3-k"><label><input type="checkbox" data-c3-tavan> Tavan</label><label><input type="checkbox" data-c3-insan> Ölçek insanı</label><label><input type="checkbox" data-c3-etiket> Mahal adları</label><label><input type="checkbox" data-c3-golge> Gölge</label></div>' +
      '<h4>Güneş</h4>' +
      '<label class="c3-s"><span>Saat <b data-c3-saatd></b></span><input type="range" min="5" max="20" step="0.25" data-c3-saat></label>' +
      '<label class="c3-s"><span>Ay <b data-c3-ayd></b></span><input type="range" min="1" max="12" step="1" data-c3-ay></label>' +
      '<label class="c3-s"><span>Kuzey yönü <b data-c3-kuzd></b></span><input type="range" min="0" max="359" step="1" data-c3-kuz></label>' +
      '<p class="c3-gun" data-c3-gun></p><p class="c3-ip" data-c3-ip></p>' +
    '</aside>' +
    '<div class="c3-pusula" aria-hidden="true"><i data-c3-pus>K</i></div>' +
    '<div class="c3-joy" aria-hidden="true"><i></i></div><p class="c3-uyari" data-c3-uyari hidden></p>';
  D.body.appendChild(kok); D.body.classList.add('c3-acik');
  if (W.innerWidth <= 760) { kok.classList.add('panel-kapali'); kok.querySelector('[data-c3-panel]').setAttribute('aria-expanded', 'false'); }
  var $ = function (s) { return kok.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(kok.querySelectorAll(s)); };
  var tuval = $('.c3-t'), G_, S;
  try { G_ = new Goruntu(tuval); } catch (e) { $('[data-c3-uyari]').hidden = false; $('[data-c3-uyari]').textContent = 'Bu tarayıcı WebGL2 desteklemiyor; 3B görünüm açılamadı.'; }
  var kap = function () { cancelAnimationFrame(raf); W.removeEventListener('keydown', tus, true); W.removeEventListener('keyup', tusB, true); W.removeEventListener('resize', boyut); kok.remove(); D.body.classList.remove('c3-acik'); ac = null; };
  var raf = 0, sahne = null, kirli = true, cizildi = 0;
  /* çizgiden 3B: bölge = seçimin kutusu, yoksa ekranda görünen alan */
  var BOLGE = null;
  if (U && U.d === d && !mimariVar(d)) { var secL = (U.sec || []).map(function (id) { return C.bul(d, id); }).filter(Boolean); try { if (secL.length) BOLGE = C.G.kapsam(d, secL); else if (U.w && U.wx && U.wy) BOLGE = [U.wx(0), U.wy(U.h), U.wx(U.w), U.wy(0)]; } catch (e) { BOLGE = null; } }
  var kam = { tx: 0, ty: 1, tz: 0, yaw: -.7, pitch: .62, dist: 20 }, yuru = { x: 0, z: 0, yaw: 0, pitch: 0 }, hedef = null, tusa = {};
  var kur = function () {
    sahne = insa(d, { H: DURUM.H, bolge: BOLGE });
    var B = sahne.B, k = B.kutu, cx = (k[0] + k[2]) / 2, cz = (k[1] + k[3]) / 2, R = Math.max(6, Math.hypot(k[2] - k[0], k[3] - k[1]));
    /* arazi + ölçek insanı + tavanlar ayrı parçalar */
    var ara = new Insa(); ara.poli([[cx - R * 4, cz - R * 4], [cx + R * 4, cz - R * 4], [cx + R * 4, cz + R * 4], [cx - R * 4, cz + R * 4]], 0, RENK.arazi, false, false);
    var ins = new Insa(), ix = k[0] - .9, iz = k[3] + .9, dis = disari(sahne, cx, cz);
    if (dis) { ix = dis.x + dis.nx * 1.2 + dis.ux * .7; iz = dis.z + dis.nz * 1.2 + dis.uz * .7; }
    ins.kutu_(ix - .09, .45, iz, 1, 0, .14, .9, .16, RENK.insan[1], { cizgi: false }); ins.kutu_(ix + .09, .45, iz, 1, 0, .14, .9, .16, RENK.insan[1], { cizgi: false });
    ins.kutu_(ix, 1.2, iz, 1, 0, .42, .62, .24, RENK.insan[0], { cizgi: false }); ins.kutu_(ix, 1.63, iz, 1, 0, .2, .24, .22, RENK.insan[2], { cizgi: false });
    var tv = new Insa(); B.etiket.forEach(function (e) { tv.poli(e.tavan, sahne.H - .005, RENK.tavan, true, false); });
    if (!B.etiket.length && sahne.duvar) tv.poli([[k[0], k[1]], [k[2], k[1]], [k[2], k[3]], [k[0], k[3]]], sahne.H - .005, RENK.tavan, true, false);
    if (G_) { G_.yukle('ana', B.t); G_.yukle('cam', B.cam); G_.yukle('cizgi', B.cizgi, true); G_.yukle('ara', ara.t); G_.yukle('insan', ins.t); G_.yukle('tavan', tv.t); }
    var en = Math.max(.45, Math.min(1, (tuval.clientWidth || 1) / Math.max(1, tuval.clientHeight || 1))); kam.tx = cx; kam.tz = cz; kam.ty = 1; kam.dist = (R * 1.15 + 4) / en;
    /* yürüyüş başlangıcı: ilk kapının dışında, kapıya bakarak */
    if (dis) { yuru.x = dis.x + dis.nx * 1.6; yuru.z = dis.z + dis.nz * 1.6; yuru.yaw = Math.atan2(dis.nx, dis.nz); }
    else if (sahne.cizgi) { if (sahne.baslangic) { yuru.x = sahne.baslangic[0]; yuru.z = sahne.baslangic[1]; } else { yuru.x = cx; yuru.z = k[3] + 2.5; } yuru.yaw = 0; }
    else { yuru.x = cx; yuru.z = cz; yuru.yaw = 0; }
    yuru.pitch = 0;
    $('[data-c3-bilgi]').textContent = sahne.duvar ? sahne.duvar + ' duvar parçası · ' + sahne.aciklik + ' kapı/pencere · ' + sahne.mahal + ' mahal' : 'Çizimde yükseltilecek duvar yok';
    var uy = $('[data-c3-uyari]');
    if (sahne.cizgi) { var sy = sahne.cizgi.sayac;
      $('[data-c3-bilgi]').textContent = 'Plan çizgilerinden · ' + sy.duvar + ' duvar · ' + sy.kolon + ' kolon · ' + sy.pencere + ' pencere · ' + sy.mobilya + ' mobilya · birim ' + sahne.cizgi.birim;
      uy.hidden = false;
      uy.textContent = !sahne.duvar ? (sahne.cizgi.bolge ? 'Ekrandaki bölgede duvar çizgisi bulamadım. Gezmek istediğin plana yakınlaş (ya da planı seç), sonra 3B\'yi yeniden aç.' : 'Bu çizimde duvar çizgisi bulamadım.')
        : (sahne.cizgi.bolge ? 'Ekranda görünen plan yükseltildi (DXF/çizgi). Başka bir planı gezmek için ona yakınlaş ya da seç ve 3B\'yi yeniden aç.' : 'Plan çizgilerinden yükseltildi.') + (sahne.cizgi.olcekDegisti ? ' Çizim birimini duvar kalınlıklarından ' + sahne.cizgi.birim + ' olarak okudum.' : '');
      if (sahne.duvar) setTimeout(function () { uy.hidden = true; }, 9000);
    }
    else if (!sahne.duvar) { uy.hidden = false; uy.textContent = 'Bu çizimde DUVAR komutuyla çizilmiş duvar yok. Duvar, kapı, pencere, kolon, merdiven ve mahal çiz; ya da Projeler → örnek projelerden birini aç.'; }
    else if (!sahne.mahal) { uy.hidden = false; uy.textContent = 'İpucu: MAHAL komutuyla odaları adlandırırsan zemin kaplaması ve tavan da gelir.'; setTimeout(function () { uy.hidden = true; }, 6000); }
    else uy.hidden = true;
    kirli = true;
  };
  /* ---- denetimler ---- */
  var modYaz = function (m) {
    if (sahne && m === 'yuru' && DURUM.mod === 'maket' && !modYaz.ilk) { /* maketin baktığı yere in, aynı yöne bak */
      var q1 = carp(kam.tx, kam.tz); q1 = carp(q1[0], q1[1]); yuru.x = q1[0]; yuru.z = q1[1]; yuru.yaw = kam.yaw; yuru.pitch = 0; yHedef = null; }
    if (sahne && m === 'maket' && DURUM.mod === 'yuru' && !modYaz.ilk) { kam.tx = yuru.x; kam.tz = yuru.z; kam.yaw = yuru.yaw; kam.dist = Math.min(kam.dist, 30); kam.pitch = Math.max(kam.pitch, .7); hedef = null; }
    modYaz.ilk = false;
    DURUM.mod = m; $$('[data-c3-mod]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-c3-mod') === m)); });
    kok.classList.toggle('yuru', m === 'yuru');
    $('[data-c3-ip]').textContent = m === 'yuru' ? 'WASD / oklar: yürü · Shift: koş · sürükle: etrafına bak · çift tık: oraya yürü · M: maket · telefonda soldaki joystick' : 'Oklar / WASD: kaydır · Q/E: döndür · +/−: yakınlaş · sürükle: döndür · çift tık: oraya in ve içeride gez · M';
    if (m === 'yuru' && !DURUM._tavanElle) { $('[data-c3-tavan]').checked = true; DURUM.tavan = true; }
    if (m === 'maket' && !DURUM._tavanElle) { $('[data-c3-tavan]').checked = false; DURUM.tavan = false; }
    kirli = true; tuval.focus({ preventScroll: true });
  };
  var gunYaz = function () {
    var s = gunes(DURUM.ay, DURUM.saat, DURUM.kuzey), sa = Math.floor(DURUM.saat), dk = Math.round((DURUM.saat - sa) * 60);
    $('[data-c3-saatd]').textContent = ('0' + sa).slice(-2) + ':' + ('0' + dk).slice(-2); $('[data-c3-ayd]').textContent = AYLAR[DURUM.ay - 1]; $('[data-c3-kuzd]').textContent = DURUM.kuzey + '°';
    $('[data-c3-gun]').textContent = s.gece ? 'Güneş ufkun altında (enlem 39°).' : 'Güneş yüksekliği ' + Math.round(s.yukseklik) + '° · enlem 39° (Türkiye ortası)';
    $('[data-c3-pus]').style.transform = 'rotate(' + (-DURUM.kuzey) + 'deg)';
    kirli = true;
  };
  var kesYaz = function () { $('[data-c3-kesd]').textContent = DURUM.kes > 3.5 ? 'kapalı' : DURUM.kes.toFixed(2).replace('.', ',') + ' m'; kirli = true; };
  $('[data-c3-kes]').value = Math.min(3.6, DURUM.kes); $('[data-c3-kes]').oninput = function () { DURUM.kes = +this.value; if (DURUM.kes >= 3.55) DURUM.kes = 99; kesYaz(); };
  $('[data-c3-h]').value = DURUM.H; $('[data-c3-hd]').textContent = DURUM.H.toFixed(2).replace('.', ',') + ' m';
  $('[data-c3-h]').oninput = function () { DURUM.H = +this.value; $('[data-c3-hd]').textContent = DURUM.H.toFixed(2).replace('.', ',') + ' m'; };
  $('[data-c3-h]').onchange = function () { durumYaz(); var k = Object.assign({}, kam); kur(); Object.assign(kam, { yaw: k.yaw, pitch: k.pitch }); };
  [['tavan', 'tavan'], ['insan', 'insan'], ['etiket', 'etiket'], ['golge', 'golge']].forEach(function (x) { var e = $('[data-c3-' + x[0] + ']'); e.checked = !!DURUM[x[1]]; e.onchange = function () { DURUM[x[1]] = e.checked; if (x[0] === 'tavan') DURUM._tavanElle = true; durumYaz(); kirli = true; }; });
  [['saat', 'saat'], ['ay', 'ay'], ['kuz', 'kuzey']].forEach(function (x) { var e = $('[data-c3-' + x[0] + ']'); e.value = DURUM[x[1]]; e.oninput = function () { DURUM[x[1]] = +e.value; gunYaz(); }; e.onchange = durumYaz; });
  $$('[data-c3-mod]').forEach(function (b) { b.onclick = function () { modYaz(b.getAttribute('data-c3-mod')); }; });
  $('[data-c3-kapat]').onclick = kap;
  $('[data-c3-panel]').onclick = function () { var a = kok.classList.toggle('panel-kapali'); this.setAttribute('aria-expanded', String(!a)); };
  $('[data-c3-png]').onclick = function () { ciz(); try { var a = D.createElement('a'); a.download = String(d.ad || 'acadex-3b').replace(/[^\wçğıöşüÇĞİÖŞÜ .-]+/g, '') + ' 3B.png'; a.href = tuval.toDataURL('image/png'); a.click(); } catch (e) { /* yok */ } };
  /* fare / dokunma */
  var surukle = null, dok = {};
  tuval.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  tuval.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' && DURUM.mod === 'yuru' && e.clientX < W.innerWidth * .4 && e.clientY > W.innerHeight * .45) { joyBas(e); return; }
    tuval.setPointerCapture(e.pointerId); dok[e.pointerId] = [e.clientX, e.clientY];
    surukle = { x: e.clientX, y: e.clientY, kay: e.button === 2 || e.shiftKey };
  });
  tuval.addEventListener('pointermove', function (e) {
    if (joy && e.pointerId === joy.id) { joyHareket(e); return; }
    if (!surukle || !dok[e.pointerId]) return;
    var ids = Object.keys(dok);
    if (ids.length === 2) {
      var o = dok[ids[0]], p = dok[ids[1]], d0 = Math.hypot(o[0] - p[0], o[1] - p[1]); dok[e.pointerId] = [e.clientX, e.clientY];
      var o2 = dok[ids[0]], p2 = dok[ids[1]], d1 = Math.hypot(o2[0] - p2[0], o2[1] - p2[1]);
      if (DURUM.mod === 'maket' && d0 > 0) { kam.dist = Math.max(2, Math.min(400, kam.dist * d0 / d1)); kirli = true; }
      return;
    }
    var dx = e.clientX - surukle.x, dy = e.clientY - surukle.y; surukle.x = e.clientX; surukle.y = e.clientY; dok[e.pointerId] = [e.clientX, e.clientY];
    if (DURUM.mod === 'yuru') { yuru.yaw -= dx * .005; yuru.pitch = Math.max(-1.2, Math.min(1.2, yuru.pitch - dy * .005)); }
    else if (surukle.kay) { var s = kam.dist * .0018, cy = Math.cos(kam.yaw), sy = Math.sin(kam.yaw); kam.tx -= (dx * cy) * s + (dy * sy) * s; kam.tz -= (-dx * sy) * s + (dy * cy) * s; }
    else { kam.yaw -= dx * .006; kam.pitch = Math.max(.05, Math.min(1.5, kam.pitch + dy * .005)); }
    kirli = true;
  });
  /* çift tık: maketten tıklanan yere in; içeridesen oraya yürü */
  var zeminNoktasi = function (cx, cy) {
    var r = tuval.getBoundingClientRect(), x = (cx - r.left) / r.width * 2 - 1, y = 1 - (cy - r.top) / r.height * 2, asp = r.width / Math.max(1, r.height), goz, f, fov;
    if (DURUM.mod === 'yuru') { goz = [yuru.x, 1.6, yuru.z]; f = [-Math.sin(yuru.yaw) * Math.cos(yuru.pitch), Math.sin(yuru.pitch), -Math.cos(yuru.yaw) * Math.cos(yuru.pitch)]; fov = 1.15; }
    else { goz = [kam.tx + Math.sin(kam.yaw) * Math.cos(kam.pitch) * kam.dist, kam.ty + Math.sin(kam.pitch) * kam.dist, kam.tz + Math.cos(kam.yaw) * Math.cos(kam.pitch) * kam.dist]; var l = Math.hypot(kam.tx - goz[0], kam.ty - goz[1], kam.tz - goz[2]); f = [(kam.tx - goz[0]) / l, (kam.ty - goz[1]) / l, (kam.tz - goz[2]) / l]; fov = .8; }
    var rr = [-f[2], 0, f[0]], rl = Math.hypot(rr[0], rr[2]) || 1; rr = [rr[0] / rl, 0, rr[2] / rl];
    var up = [rr[1] * f[2] - rr[2] * f[1], rr[2] * f[0] - rr[0] * f[2], rr[0] * f[1] - rr[1] * f[0]], th = Math.tan(fov / 2);
    var dv = [0, 1, 2].map(function (i) { return f[i] + rr[i] * x * th * asp + up[i] * y * th; });
    if (dv[1] >= -1e-4) return null; var t = -goz[1] / dv[1]; return [goz[0] + dv[0] * t, goz[2] + dv[2] * t];
  };
  tuval.addEventListener('dblclick', function (e) {
    var p = zeminNoktasi(e.clientX, e.clientY); if (!p) return; e.preventDefault();
    if (DURUM.mod === 'yuru') { yHedef = p; kirli = true; return; }
    var q = carp(p[0], p[1]); q = carp(q[0], q[1]); kam.tx = q[0]; kam.tz = q[1]; modYaz.ilk = false; modYaz('yuru');
  });
  var birak = function (e) { if (joy && e.pointerId === joy.id) { joyBit(); return; } delete dok[e.pointerId]; if (!Object.keys(dok).length) surukle = null; };
  tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
  tuval.addEventListener('wheel', function (e) { e.preventDefault(); if (DURUM.mod === 'maket') { kam.dist = Math.max(2, Math.min(400, kam.dist * Math.exp(e.deltaY * .0012))); kirli = true; } }, { passive: false });
  /* telefonda joystick */
  var joy = null, jEl = $('.c3-joy'), jI = $('.c3-joy i');
  var joyBas = function (e) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; tuval.setPointerCapture(e.pointerId); jEl.style.left = (e.clientX - 50) + 'px'; jEl.style.top = (e.clientY - 50) + 'px'; jEl.classList.add('acik'); };
  var joyHareket = function (e) { var dx = e.clientX - joy.x, dy = e.clientY - joy.y, l = Math.hypot(dx, dy), m = Math.min(1, l / 46); if (l > 0) { dx = dx / l * m; dy = dy / l * m; } joy.dx = dx; joy.dy = dy; jI.style.transform = 'translate(' + (dx * 34) + 'px,' + (dy * 34) + 'px)'; };
  var joyBit = function () { joy = null; jEl.classList.remove('acik'); jI.style.transform = ''; };
  var tus = function (e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kap(); return; }
    e.stopPropagation();   /* açıkken CAD kısayolları ve komut satırı tuş almaz (varsayılan davranış: Tab, kaydırıcı okları sürer) */
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target || {}).tagName)) return;
    var k = e.key.toLowerCase();
    if (k === 'm' && !e.repeat) { modYaz(DURUM.mod === 'yuru' ? 'maket' : 'yuru'); return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'q', 'e', '+', '=', '-', 'pageup', 'pagedown'].indexOf(k) >= 0) { yHedef = null; tusa[k] = true; if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault(); kirli = true; }
  };
  var tusB = function (e) { e.stopPropagation(); tusa[e.key.toLowerCase()] = false; };
  W.addEventListener('keydown', tus, true); W.addEventListener('keyup', tusB, true);
  var carp = function (x, z) { return carpis(sahne ? sahne.B.carp : [], x, z); };
  var son = 0;
  var yHedef = null;
  var adim = function (dt) {
    if (DURUM.mod !== 'yuru') {
      /* maket: oklar/WASD kaydırır (bakılan yöne göre), Q/E döndürür, +/− yakınlaştırır */
      var il = (tusa.w || tusa.arrowup ? 1 : 0) - (tusa.s || tusa.arrowdown ? 1 : 0), ya = (tusa.d || tusa.arrowright ? 1 : 0) - (tusa.a || tusa.arrowleft ? 1 : 0), dn = (tusa.q ? 1 : 0) - (tusa.e ? 1 : 0), zm = (tusa['+'] || tusa['='] || tusa.pageup ? 1 : 0) - (tusa['-'] || tusa.pagedown ? 1 : 0);
      if (!il && !ya && !dn && !zm) return false;
      var hz = kam.dist * (tusa.shift ? 2.4 : .8) * dt, sy = Math.sin(kam.yaw), cy = Math.cos(kam.yaw);
      kam.tx += (-sy * il + cy * ya) * hz; kam.tz += (-cy * il - sy * ya) * hz; kam.yaw += dn * dt * 1.4;
      if (zm) kam.dist = Math.max(2, Math.min(400, kam.dist * Math.exp(-zm * dt * 1.6)));
      hedef = null; return true;
    }
    if (yHedef) { /* çift tıklanan yere yürü (duvardan geçmeden; takılırsa durur) */
      var hx = yHedef[0] - yuru.x, hz2 = yHedef[1] - yuru.z, L = Math.hypot(hx, hz2), st = Math.min(L, 4.5 * dt);
      if (L < .05) { yHedef = null; return true; }
      var q0 = yuruYol(sahne ? sahne.B.carp : [], yuru.x, yuru.z, yuru.x + hx / L * st, yuru.z + hz2 / L * st);
      if (Math.hypot(q0[0] - yuru.x, q0[1] - yuru.z) < st * .2) yHedef = null;
      yuru.x = q0[0]; yuru.z = q0[1]; var hy = Math.atan2(-hx, -hz2), dy = Math.atan2(Math.sin(hy - yuru.yaw), Math.cos(hy - yuru.yaw)); yuru.yaw += dy * Math.min(1, dt * 6); return true;
    }
    var ileri = (tusa.w || tusa.arrowup ? 1 : 0) - (tusa.s || tusa.arrowdown ? 1 : 0), yan = (tusa.d ? 1 : 0) - (tusa.a ? 1 : 0), don = (tusa.arrowleft || tusa.q ? 1 : 0) - (tusa.arrowright || tusa.e ? 1 : 0);
    if (joy) { ileri = -joy.dy; yan = joy.dx; }
    if (!ileri && !yan && !don) return false;
    yuru.yaw += don * dt * 1.8;
    var v = (tusa.shift ? 3.2 : 1.5) * dt, fx = -Math.sin(yuru.yaw), fz = -Math.cos(yuru.yaw), rx = Math.cos(yuru.yaw), rz = -Math.sin(yuru.yaw);
    var nx = yuru.x + (fx * ileri + rx * yan) * v, nz = yuru.z + (fz * ileri + rz * yan) * v, q = carp(nx, nz); q = carp(q[0], q[1]);
    yuru.x = q[0]; yuru.z = q[1]; return true;
  };
  var etiketEl = $('.c3-et');
  var ciz = function () {
    if (!G_ || !sahne) return;
    var dpr = Math.min(2, W.devicePixelRatio || 1), cw = Math.round(tuval.clientWidth * dpr), ch = Math.round(tuval.clientHeight * dpr);
    if (tuval.width !== cw || tuval.height !== ch) { tuval.width = cw; tuval.height = ch; }
    var asp = cw / Math.max(1, ch), goz, V_, P_;
    if (DURUM.mod === 'yuru') {
      goz = [yuru.x, 1.6, yuru.z]; var f = [-Math.sin(yuru.yaw) * Math.cos(yuru.pitch), Math.sin(yuru.pitch), -Math.cos(yuru.yaw) * Math.cos(yuru.pitch)];
      V_ = m4.bak(goz, [goz[0] + f[0], goz[1] + f[1], goz[2] + f[2]], [0, 1, 0]); P_ = m4.persp(1.15, asp, .05, 400);
    } else {
      goz = [kam.tx + Math.sin(kam.yaw) * Math.cos(kam.pitch) * kam.dist, kam.ty + Math.sin(kam.pitch) * kam.dist, kam.tz + Math.cos(kam.yaw) * Math.cos(kam.pitch) * kam.dist];
      V_ = m4.bak(goz, [kam.tx, kam.ty, kam.tz], [0, 1, 0]); P_ = m4.persp(.8, asp, .1, 1200);
    }
    var VP = m4.carp(P_, V_);
    var s = gunes(DURUM.ay, DURUM.saat, DURUM.kuzey), k = sahne.B.kutu, cx = (k[0] + k[2]) / 2, cz = (k[1] + k[3]) / 2, R = Math.max(6, Math.hypot(k[2] - k[0], k[3] - k[1])) * .75 + 3;
    var ld = s.gece ? [.3, .8, .4] : s.yon, LV = m4.bak([cx + ld[0] * R * 3, ld[1] * R * 3, cz + ld[2] * R * 3], [cx, 0, cz], Math.abs(ld[1]) > .98 ? [0, 0, 1] : [0, 1, 0]), LP = m4.orto(-R, R, -R, R, .1, R * 7), L_ = m4.carp(LP, LV);
    var gok = s.gece ? [.13, .16, .26] : s.yukseklik < 10 ? [.96, .78, .62] : [.78, .87, .96];
    var parcalar = ['ara', 'ana']; if (DURUM.insan) parcalar.push('insan'); if (DURUM.tavan) parcalar.push('tavan');
    G_.ciz({ VP: VP, L: L_, ld: ld, gun: s.gece ? .12 : Math.min(1, .35 + s.yukseklik / 50), kes: DURUM.kes, golge: DURUM.golge && !s.gece, goz: goz, gok: gok, ic: DURUM.mod === 'yuru', ciz: parcalar, cam: ['cam'], cizgi: DURUM.mod === 'maket' ? 'cizgi' : 'cizgi', cizgiA: DURUM.mod === 'maket' ? .32 : .14 });
    /* mahal etiketleri */
    var h = '';
    if (DURUM.mod === 'yuru') {
      var oda = null; sahne.B.etiket.forEach(function (e) { if (!oda && icindeMi(yuru.x, yuru.z, e.tavan)) oda = e; });
      etiketEl.innerHTML = DURUM.etiket && oda ? '<span class="c3-oda"><b>' + X(oda.ad) + '</b>' + (oda.alan != null ? '<small>' + X(C.alanMetin(oda.alan)) + '</small>' : '') + '</span>' : '';
      cizildi++; return;
    }
    if (DURUM.etiket) sahne.B.etiket.forEach(function (e) {
      var p = e.p, x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], ww = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      if (ww <= .1) return; var sx = (x / ww * .5 + .5) * tuval.clientWidth, sy = (1 - (y / ww * .5 + .5)) * tuval.clientHeight; if (sx < -50 || sy < -20 || sx > tuval.clientWidth + 50 || sy > tuval.clientHeight + 20) return;
      var uz = Math.hypot(p[0] - goz[0], p[2] - goz[2]); if (DURUM.mod === 'yuru' && uz > 9) return;
      h += '<span style="left:' + sx.toFixed(0) + 'px;top:' + sy.toFixed(0) + 'px;opacity:' + Math.max(.35, Math.min(1, 1.6 - uz / 30)).toFixed(2) + '"><b>' + X(e.ad) + '</b>' + (e.alan != null ? '<small>' + X(C.alanMetin(e.alan)) + '</small>' : '') + '</span>';
    });
    etiketEl.innerHTML = h; cizildi++;
  };
  var dongu = function (t) {
    raf = requestAnimationFrame(dongu);
    var dt = son ? Math.min(.05, (t - son) / 1000) : .016; son = t;
    if (adim(dt)) kirli = true;
    if (hedef) { var a = RM() ? 1 : Math.min(1, dt * 3); ['yaw', 'pitch', 'dist'].forEach(function (p) { kam[p] += (hedef[p] - kam[p]) * a; }); if (Math.abs(hedef.dist - kam.dist) < .01) hedef = null; kirli = true; }
    if (kirli) { kirli = false; ciz(); }
  };
  var boyut = function () { kirli = true; };
  W.addEventListener('resize', boyut);
  kur(); modYaz.ilk = true; modYaz(DURUM.mod === 'yuru' ? 'yuru' : 'maket'); gunYaz(); kesYaz();
  if (!RM()) { hedef = { yaw: kam.yaw, pitch: kam.pitch, dist: kam.dist }; kam.yaw -= .9; kam.dist *= 1.5; }
  raf = requestAnimationFrame(dongu);
  setTimeout(function () { tuval.focus({ preventScroll: true }); }, 30);
  ac = { kapat: kap, kok: kok, durum: function () { return { mod: DURUM.mod, kam: Object.assign({}, kam), yuru: Object.assign({}, yuru), sahne: sahne && { duvar: sahne.duvar, mahal: sahne.mahal, aciklik: sahne.aciklik, ucgen: sahne.B.t.p.length / 9, cam: sahne.B.cam.p.length / 9, carp: sahne.B.carp.length }, cizildi: cizildi }; }, tus: function (k, on) { tusa[k] = on; kirli = true; }, git: function (x, z, yaw, pitch) { var q = carp(x, z); yuru.x = q[0]; yuru.z = q[1]; if (yaw != null) yuru.yaw = yaw; if (pitch != null) yuru.pitch = pitch; kirli = true; }, kamera: function (o) { Object.assign(kam, o); hedef = null; kirli = true; }, ciz: ciz };
  return ac;
};

/* ======================================================================
   5) ÖRNEK PROJELER (mimari profil, birim cm)
   ====================================================================== */
var ORNEK = {
  studyo: { ad: 'Örnek proje: stüdyo daire (1+0, 46 m²)', ders: 'Mimari Proje I · örnek' },
  konut: { ad: 'Örnek proje: müstakil konut (3+1, 132 m²)', ders: 'Mimari Proje II · örnek' },
  kutuphane: { ad: 'Örnek proje: mahalle kütüphanesi (260 m²)', ders: 'Mimari Proje III · örnek' }
};
var ornekYap = function (tur) {
  var t = ORNEK[tur]; if (!t) return null;
  if (t.yap) return t.yap();                              /* katlı örnekler: cad/yapi/yapi-ornek.js */
  var d = C.yeniBelge({ ad: t.ad, profil: 'mimari', ders: t.ders, birim: 'cm' });
  var kat = function (ad) { return C.mimariKatman ? C.mimariKatman(d, ad) : ad; };
  var duvar = function (p, kal, kapali, malz) { return C.ekle(d, { tip: 'duvar', k: kat('DUVAR'), p: p, t: kal, hiza: 'o', kapali: !!kapali, malz: malz || 'tugla' }); };
  var uz = function (p, i) { var s = 0; for (var j = 0; j < i; j++) s += Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]); return s; };
  var kapi = function (w, pi, off, gen, yon, mt, tur) { var s = uz(w.p, pi) + off; return C.ekle(d, { tip: 'kapi', k: kat('KAPI'), duvar: w.id, s: s, gen: gen, yon: yon || 1, mt: mt || 'sol', tur: tur || 'tek' }); };
  var pencere = function (w, pi, off, gen, tur) { var s = uz(w.p, pi) + off; return C.ekle(d, { tip: 'pencere', k: kat('PENCERE'), duvar: w.id, s: s, gen: gen, tur: tur || 'cift' }); };
  var kolon = function (x, y, b) { C.ekle(d, { tip: 'kolon', k: kat('KOLON'), x: x, y: y, b: b || 30, h2: b || 30, a: 0 }); };
  var mahaller = [];
  var mahal = function (x, y, ad, zemin) { mahaller.push({ x: x, y: y, ad: ad, zemin: zemin }); };
  if (tur === 'studyo') {
    var dis = duvar([[0, 0], [820, 0], [820, 560], [0, 560]], 25, true);
    var b1 = duvar([[0, 330], [240, 330], [240, 560]], 10, false, 'alcipan');
    duvar([[240, 400], [420, 400]], 10, false, 'alcipan');
    kapi(dis, 3, 400, 95, 1, 'sol');                      /* giriş: batı duvarı, antreye */
    kapi(b1, 1, 120, 80, -1, 'sag');                      /* banyo dışa açılır */
    pencere(dis, 0, 520, 200); pencere(dis, 1, 220, 160); pencere(dis, 2, 170, 260); pencere(dis, 2, 560, 90, 'tek');
    mahal(110, 445, 'Banyo', 'Seramik'); mahal(560, 200, 'Yaşam ve uyku alanı', 'Laminat parke');
  } else if (tur === 'konut') {
    var D_ = duvar([[0, 0], [1400, 0], [1400, 950], [0, 950]], 25, true, 'gazbeton');
    var h1 = duvar([[0, 520], [1400, 520]], 15, false, 'gazbeton');
    duvar([[460, 0], [460, 520]], 15); duvar([[900, 0], [900, 520]], 15);
    var h2 = duvar([[0, 660], [640, 660]], 15, false, 'gazbeton');
    duvar([[260, 660], [260, 950]], 10, false, 'alcipan'); duvar([[640, 660], [640, 950]], 15);
    kapi(D_, 2, 500, 100, 1, 'sag');                      /* giriş: kuzey cephe, salona */
    kapi(h1, 0, 330, 90, -1, 'sol'); kapi(h1, 0, 560, 90, -1, 'sag'); kapi(h1, 0, 1000, 90, -1, 'sol');
    kapi(h2, 0, 130, 75, 1, 'sag'); kapi(h2, 0, 450, 90, 1, 'sol');
    kapi(D_, 1, 800, 180, 1, 'sol', 'surgu');             /* salon → bahçe */
    pencere(D_, 0, 230, 200); pencere(D_, 0, 680, 200); pencere(D_, 0, 1150, 200); pencere(D_, 1, 260, 160);
    pencere(D_, 2, 250, 240); pencere(D_, 2, 950, 140); pencere(D_, 2, 1270, 70, 'tek');
    pencere(D_, 3, 150, 70, 'tek'); pencere(D_, 3, 360, 70, 'tek'); pencere(D_, 3, 690, 160);
    [[0, 0], [460, 0], [900, 0], [1400, 0], [0, 520], [460, 520], [900, 520], [1400, 520], [0, 950], [640, 950], [1400, 950], [640, 660]].forEach(function (p) { kolon(p[0], p[1], 30); });
    C.ekle(d, { tip: 'merdiven', k: kat('MERDIVEN'), x: 700, y: 540, a: 0, gen: 100, n: 17, g: 28, r: 17.5, tur: 'duz', bos: 0 });
    mahal(230, 260, 'Yatak odası 1', 'Lamine parke'); mahal(680, 260, 'Yatak odası 2', 'Lamine parke'); mahal(1150, 260, 'Ebeveyn yatak odası', 'Lamine parke');
    mahal(130, 800, 'Banyo', 'Seramik'); mahal(450, 800, 'Mutfak', 'Seramik'); mahal(1000, 800, 'Salon ve hol', 'Lamine parke');
  } else {
    var K_ = duvar([[0, 0], [2000, 0], [2000, 1300], [0, 1300]], 30, true, 'betonarme');
    var k1 = duvar([[1450, 0], [1450, 1300]], 15, false, 'gazbeton');
    duvar([[1450, 500], [2000, 500]], 15, false, 'gazbeton'); duvar([[1450, 850], [2000, 850]], 10, false, 'alcipan');
    var k5 = duvar([[0, 800], [500, 800], [500, 1300]], 12, false, 'alcipan');
    kapi(K_, 0, 700, 200, -1, 'sol', 'cift');            /* ana giriş: güney, kaçış yönüne açılır */
    kapi(k1, 0, 250, 100, 1, 'sag'); kapi(k1, 0, 680, 90, 1, 'sol'); kapi(k1, 0, 1080, 90, 1, 'sag');
    kapi(k5, 0, 380, 120, -1, 'sol', 'cift');
    [150, 400, 1000, 1250, 1720].forEach(function (o) { pencere(K_, 0, o, 180); });
    pencere(K_, 1, 250, 160); pencere(K_, 2, 300, 120, 'tek'); pencere(K_, 2, 800, 300); pencere(K_, 2, 1300, 300); pencere(K_, 2, 1750, 300);
    pencere(K_, 3, 250, 300); pencere(K_, 3, 800, 260);
    for (var x = 500; x <= 1000; x += 500) for (var y = 400; y <= 900; y += 500) kolon(x, y, 40);
    C.ekle(d, { tip: 'merdiven', k: kat('MERDIVEN'), x: 1380, y: 700, a: 90, gen: 120, n: 20, g: 30, r: 16.5, tur: 'u', bos: 20 });
    mahal(900, 400, 'Okuma salonu', 'Meşe parke'); mahal(250, 1050, 'Çocuk bölümü', 'Kauçuk / halı'); mahal(1720, 250, 'Ödünç ve danışma', 'Granit'); mahal(1720, 680, 'Ofis', 'Laminat parke'); mahal(1720, 1080, 'WC (kadın / erkek / engelli)', 'Seramik');
  }
  /* çekirdekteki oda bulucu T birleşiminde duvarın çizim yönüne duyarlı: bulunamayan oda varsa açık duvarları
     ters çevirmeyi dene (kapı/pencere yeri, açılış yönü ve menteşe tarafı fiziksel olarak aynı kalır) */
  var bulunan = function () { return mahaller.filter(function (m) { return C.odaSinir && C.odaSinir(d, m.x, m.y); }).length; };
  var tersCevir = function (w) {
    var L = uz(w.p, w.p.length - 1); w.p.reverse();
    d.v.forEach(function (o) { if ((o.tip === 'kapi' || o.tip === 'pencere') && o.duvar === w.id) { o.s = L - o.s; if (o.tip === 'kapi') { o.yon = -(o.yon || 1); o.mt = o.mt === 'sag' ? 'sol' : 'sag'; } } });
    C.surum = (C.surum || 0) + 1;
  };
  var enIyi = bulunan();
  d.v.filter(function (v) { return v.tip === 'duvar' && !v.kapali; }).forEach(function (w) {
    if (enIyi >= mahaller.length) return;
    tersCevir(w); var n = bulunan(); if (n > enIyi) enIyi = n; else tersCevir(w);
  });
  mahaller.forEach(function (m, i) {
    var s = C.odaSinir ? C.odaSinir(d, m.x, m.y) : null; if (!s) return;
    C.ekle(d, { tip: 'mahal', k: kat('MAHAL'), x: m.x, y: m.y, sinir: s, no: 'Z' + String(i + 1).padStart(2, '0'), ad: m.ad, zemin: m.zemin, h: 14 });
  });
  d.aktif = 'DUVAR';
  return d;
};

/* ======================================================================
   6) BAĞLANTILAR: komut, üst çubuk düğmesi, Projeler penceresi, adres
   ====================================================================== */
if (I && I.tanimla) I.tanimla({ ad: '3B', tr: '3B maket ve gezinti', kisa: ['3D', 'GEZ', 'MAKET', 'ORBIT', 'WALK'], grup: 'mimari', aciklama: 'Duvar, kapı, pencere, kolon, merdiven ve mahalleri yükseltir (DXF/DWG gibi çizgi planlarda ekranda görünen ya da seçili planın duvar çizgilerini, kolon, pencere ve mobilyalarını): maket görünümü, içeride yürüyerek gezinti, yükseklik kesiti, tavan, ölçek insanı ve güneş-gölge çalışması.', satir: '3B', adimlar: ['Maket ya da İçeride gez', 'Kesit, güneş ve tavanı ayarla'], basla: function (c) { c.bitir(); uc3bAc(); } });
var dugme = function () {
  var r = D.querySelector('.cd-ust-r'); if (!r || r.querySelector('[data-c3-ac]')) return;
  var b = D.createElement('button'); b.type = 'button'; b.className = 'cd-tb c3-ac'; b.setAttribute('data-c3-ac', ''); b.title = '3B maket ve gezinti (3B)';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;vertical-align:-3px;margin-right:5px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>3B gez';
  b.onclick = function () { uc3bAc(); };
  var p = r.querySelector('[data-is="pafta"]'); r.insertBefore(b, p || r.firstChild);
};
dugme();
var eskiProjeler = A && A.projeler;
if (eskiProjeler) A.projeler = function () {
  var r = eskiProjeler.apply(this, arguments);
  try {
    stil();
    var ref = D.querySelector('#cd-modal [data-ornek="flans"]'), sat = ref && ref.parentNode;
    if (sat && !sat.querySelector('[data-c3-ornek]')) {
      var k = D.createElement('div'); k.className = 'c3-orn'; k.innerHTML = '<b>Örnek projeler · 3B gezilebilir</b>' + Object.keys(ORNEK).map(function (t) { return '<button type="button" class="cd-btn" data-c3-ornek="' + t + '">' + X(ORNEK[t].ad.replace('Örnek proje: ', '')) + '</button>'; }).join('');
      sat.parentNode.insertBefore(k, sat.nextSibling);
      Array.prototype.forEach.call(k.querySelectorAll('[data-c3-ornek]'), function (b) { b.onclick = function () { var d = ornekYap(b.getAttribute('data-c3-ornek')); if (!d) return; C.projeYeni(d); A.kapat(); A.belgeAc(d); setTimeout(function () { uc3bAc(d); }, 120); }; });
    }
  } catch (e) { /* yok */ }
  return r;
};
/* ?ornek=konut&3b=1 (Atölye vitrini) */
try {
  var q = new URLSearchParams(location.search), o = q.get('ornek');
  if (o && A && A.belgeAc) setTimeout(function () { if (!ORNEK[o]) return; var d = ornekYap(o); C.projeYeni(d); A.belgeAc(d); if (q.get('3b')) setTimeout(function () { uc3bAc(d); }, 200); }, 400);
  else if (q.get('3b')) setTimeout(function () { uc3bAc(); }, 600);
} catch (e) { /* yok */ }

C.uc3b = { ic: { parcaHazirla: parcaHazirla, adaylar: adaylar, gore: gore, olcekKestir: olcekKestir }, insa: insa, insaCizgi: insaCizgi, sinifBul: sinifBul, ucgenle: ucgenle, gunes: gunes, carpis: carpis, yuruYol: yuruYol, disari: disari, ornekYap: ornekYap, ORNEK: ORNEK, ac: uc3bSade, gez: uc3bAc, zeminRengi: zeminRengi, durum: function () { return ac && ac.durum(); }, acik: function () { return ac; } };
if (A) A.uc3bAc = uc3bAc;
})();
