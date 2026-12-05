/* ==========================================================================
   ACADEX DENTİS LAB · voksel diş motoru (labs/dentis/dn-voksel.js), 04.12.2026
   three.js'siz, saf JS (Node testlerinde de çalışır). Gerçek bir diş ağından (Z-Anatomy alt birinci molar)
   voksel diş kurar, katmanları ayırır (mine, dentin, pulpa, çürük), freze/ekskavatör/kompozit/ışık/eğe/
   gütaperka işlemlerini uygular, yüzeyi "surface nets" ile çıkarır ve tedaviyi ölçer.
   Malzeme kodları: 0 boş · 1 mine · 2 dentin · 3 pulpa · 4 çürük · 5 kompozit (sertleşmemiş) · 6 kompozit (sertleşmiş) · 7 gütaperka
   Bütün uzunluklar milimetre; dişin ekseni +y (oklüzal yukarı).
   ========================================================================== */
(function (kok) {
  'use strict';
  var BOS = 0, MINE = 1, DENTIN = 2, PULPA = 3, CURUK = 4, KOMP = 5, KOMP_S = 6, GUTA = 7;
  var RENK = { 1: [0.93, 0.91, 0.84], 2: [0.95, 0.88, 0.70],   /* sRGB tonu: kesilmiş dentin açık sarı (çürükle karışmasın) */ 3: [0.82, 0.25, 0.32], 4: [0.40, 0.27, 0.16], 5: [0.98, 0.95, 0.80], 6: [0.95, 0.91, 0.82], 7: [0.93, 0.50, 0.30] };
  /* freze direnci: büyük = zor kesilir (aeratör / mikromotor için çarpan) */
  var SERT = { 1: 3.2, 2: 1.4, 3: 0.6, 4: 0.45, 5: 0.5, 6: 1.6, 7: 0.8 };

  var b64u16 = function (s) {
    var bin = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary');
    var u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Uint16Array(u8.buffer);
  };
  /* AXDENTIS_AGIZ parçası → { P: Float32Array (mm), I: Uint32Array } (merkez dahil değil) */
  var parcaAc = function (p) {
    var v = b64u16(p.v), I16 = b64u16(p.i), n = v.length / 3, P = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) for (var k = 0; k < 3; k++) P[i * 3 + k] = (p.mn[k] + v[i * 3 + k] / 65535 * p.ex[k]) * 1000;
    return { P: P, I: Uint32Array.from(I16) };
  };

  /* ---------- vokselleştirme: üç eksende ışın paritesi, en az ikisi "içeride" derse içeride ---------- */
  var vokselle = function (P, I, h, ayna) {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], n = P.length / 3, i, k;
    for (i = 0; i < n; i++) for (k = 0; k < 3; k++) { var x = P[i * 3 + k] * (k === 0 && ayna ? -1 : 1); if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; }
    var pad = 3, nx = Math.ceil((mx[0] - mn[0]) / h) + pad * 2, ny = Math.ceil((mx[1] - mn[1]) / h) + pad * 2, nz = Math.ceil((mx[2] - mn[2]) / h) + pad * 2;
    var o = [mn[0] - pad * h, mn[1] - pad * h, mn[2] - pad * h];
    var T = I.length / 3;
    var pv = function (j) { return [P[j * 3] * (ayna ? -1 : 1), P[j * 3 + 1], P[j * 3 + 2]]; };
    /* ağ birden çok kapalı kabuktan (kron + kökler) oluşabilir ve kabuklar iç içe geçer: parite kabuk kabuk alınır, sonuç birleşim */
    var ana = new Int32Array(n).map(function (_, j) { return j; });
    var bul = function (j) { while (ana[j] !== j) { ana[j] = ana[ana[j]]; j = ana[j]; } return j; };
    for (i = 0; i < T; i++) { var r0 = bul(I[i * 3]); ana[bul(I[i * 3 + 1])] = r0; ana[bul(I[i * 3 + 2])] = r0; }
    var kabuk = {}; for (i = 0; i < T; i++) { var kk = bul(I[i * 3]); (kabuk[kk] = kabuk[kk] || []).push([pv(I[i * 3]), pv(I[i * 3 + 1]), pv(I[i * 3 + 2])]); }
    var ic = new Uint8Array(nx * ny * nz), tri, oy;
    /* eksen a boyunca ışın: diğer iki eksen (b,c) ızgarasında üçgen kesişimleri */
    var eksen = function (a) {
      var b = (a + 1) % 3, c = (a + 2) % 3, N = [nx, ny, nz], nb = N[b], nc = N[c], na = N[a];
      var kova = {}; tri.forEach(function (t, ti) {
        var b0 = Math.floor((Math.min(t[0][b], t[1][b], t[2][b]) - o[b]) / h), b1 = Math.ceil((Math.max(t[0][b], t[1][b], t[2][b]) - o[b]) / h);
        var c0 = Math.floor((Math.min(t[0][c], t[1][c], t[2][c]) - o[c]) / h), c1 = Math.ceil((Math.max(t[0][c], t[1][c], t[2][c]) - o[c]) / h);
        for (var u = b0; u <= b1; u++) for (var w = c0; w <= c1; w++) { var key = u * 4096 + w; (kova[key] = kova[key] || []).push(ti); }
      });
      for (var u = 0; u < nb; u++) for (var w = 0; w < nc; w++) {
        var pb = o[b] + (u + 0.5) * h, pc = o[c] + (w + 0.5) * h, L = kova[u * 4096 + w]; if (!L) continue;
        var hit = [];
        L.forEach(function (ti) {
          var t = tri[ti], x0 = t[0][b], y0 = t[0][c], x1 = t[1][b], y1 = t[1][c], x2 = t[2][b], y2 = t[2][c];
          var d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(d) < 1e-12) return;
          var l0 = ((y1 - y2) * (pb - x2) + (x2 - x1) * (pc - y2)) / d, l1 = ((y2 - y0) * (pb - x2) + (x0 - x2) * (pc - y2)) / d, l2 = 1 - l0 - l1;
          if (l0 < 0 || l1 < 0 || l2 < 0) return;
          hit.push(l0 * t[0][a] + l1 * t[1][a] + l2 * t[2][a]);
        });
        if (hit.length < 2) continue;
        hit.sort(function (p, q) { return p - q; });
        for (var s = 0; s + 1 < hit.length; s += 2) {
          var a0 = Math.ceil((hit[s] - o[a]) / h - 0.5), a1 = Math.floor((hit[s + 1] - o[a]) / h - 0.5);
          for (var t2 = Math.max(0, a0); t2 <= Math.min(na - 1, a1); t2++) { var q = [0, 0, 0]; q[a] = t2; q[b] = u; q[c] = w; oy[q[0] + nx * (q[1] + ny * q[2])]++; }
        }
      }
    };
    Object.keys(kabuk).forEach(function (kk) { tri = kabuk[kk]; if (tri.length < 4) return; oy = new Uint8Array(nx * ny * nz); eksen(0); eksen(1); eksen(2); for (var j = 0; j < ic.length; j++) if (oy[j] >= 2) ic[j] = 1; });
    return { nx: nx, ny: ny, nz: nz, h: h, o: o, ic: ic, mn: mn, mx: mx };
  };

  /* dışarıdan uzaklık (voksel adımı, 6-komşu BFS) */
  var uzaklik = function (G, ic) {
    var nx = G.nx, ny = G.ny, nz = G.nz, N = nx * ny * nz, d = new Float32Array(N), q = new Int32Array(N), bas = 0, son = 0, i;
    for (i = 0; i < N; i++) { if (ic[i]) d[i] = 1e9; else { d[i] = 0; q[son++] = i; } }
    var kom = [1, -1, nx, -nx, nx * ny, -nx * ny];
    while (bas < son) { var c = q[bas++]; for (var k = 0; k < 6; k++) { var j = c + kom[k]; if (j < 0 || j >= N) continue; if (d[j] > d[c] + 1) { d[j] = d[c] + 1; q[son++] = j; } } }
    return d;
  };

  /* ---------- diş kur: s = { curuk: 'okluzal'|'okluzal-distal'|'okluzal-mezial'|'bukkal'|'yok', derin: 0..1, pulpaya: bool, h, kron (mm), ters (üst diş) } ---------- */
  var disKur = function (parca, s) {
    s = s || {}; var h = s.h || 0.3, A = parcaAc(parca);
    if (s.ters) { var Pt = Float32Array.from(A.P); for (var ti = 1; ti < Pt.length; ti += 3) Pt[ti] = -Pt[ti]; A = { P: Pt, I: A.I }; }   /* üst diş: y çevrilir, kron yukarıda kurulur (çağıran geri çevirir) */
    var G = vokselle(A.P, A.I, h, !!s.ayna);
    var N = G.nx * G.ny * G.nz, d = uzaklik(G, G.ic), mat = new Uint8Array(N), dens = new Float32Array(N), orij = new Uint8Array(N);
    var top = G.mx[1], cej = top - (s.kron || 7.2), i, x, y, z;
    var yy = function (j) { return G.o[1] + (Math.floor(j / G.nx) % G.ny + 0.5) * h; };
    for (i = 0; i < N; i++) {
      if (!G.ic[i]) continue;
      var py = yy(i), mm = d[i] * h;
      var esik = py > cej + 0.5 ? 3.3 : 2.6 + (py - (cej - 2.5)) / 3 * 0.7;
      var pulpa = py >= cej - 2.5 && mm >= esik && py < top - 4.2;
      var mineKal = py > top - 3.5 ? 1.7 : 1.25;
      mat[i] = pulpa ? PULPA : (py > cej && mm <= mineKal) ? MINE : DENTIN;
      dens[i] = 1; orij[i] = 1;
    }
    /* kök kanalları: her yatay dilimde kesitin her parçası (kök) için uzaklık sırtı = kanal (≈1 mm çap, apekse 0,5 mm kala biter) */
    var nx = G.nx, ny = G.ny, nz = G.nz, et = new Int32Array(nx * nz);
    for (y = 0; y < ny; y++) {
      var py2 = G.o[1] + (y + 0.5) * h; if (py2 >= cej - 2.5) continue;
      et.fill(-1); var parcalar = [];
      for (z = 0; z < nz; z++) for (x = 0; x < nx; x++) {
        var j0 = x + nx * (y + ny * z); if (!G.ic[j0] || et[x + nx * z] >= 0) continue;
        var yig = [[x, z]], uye = [], mxd = 0, c = parcalar.length; et[x + nx * z] = c;
        while (yig.length) { var q = yig.pop(), jj = q[0] + nx * (y + ny * q[1]); uye.push(jj); if (d[jj] > mxd) mxd = d[jj];
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) { var a2 = q[0] + dd[0], b2 = q[1] + dd[1]; if (a2 < 0 || b2 < 0 || a2 >= nx || b2 >= nz) return; if (et[a2 + nx * b2] >= 0 || !G.ic[a2 + nx * (y + ny * b2)]) return; et[a2 + nx * b2] = c; yig.push([a2, b2]); }); }
        parcalar.push({ uye: uye, mxd: mxd });
      }
      parcalar.forEach(function (pc) { var es = Math.max(0.85 / h, pc.mxd - 0.5 / h); if (pc.mxd * h < 1.1) return; pc.uye.forEach(function (jj) { if (d[jj] >= es) mat[jj] = PULPA; }); });
    }
    var D = { nx: G.nx, ny: G.ny, nz: G.nz, h: h, o: G.o, mn: G.mn, mx: G.mx, mat: mat, dens: dens, orij: orij, uz: d, cej: cej, top: top, s: s, olay: {} };
    D.pd = pulpaUzak(D); D.kap = new Uint8Array(N);
    if (s.curuk && s.curuk !== 'yok') curukEkle(D, s);
    D.ilk = sayim(D);
    D.kanallar = kanalBul(D);
    return D;
  };
  var idx = function (D, x, y, z) { return x + D.nx * (y + D.ny * z); };
  var merkez = function (D, i) { var x = i % D.nx, y = Math.floor(i / D.nx) % D.ny, z = Math.floor(i / (D.nx * D.ny)); return [D.o[0] + (x + 0.5) * D.h, D.o[1] + (y + 0.5) * D.h, D.o[2] + (z + 0.5) * D.h]; };

  /* pulpaya uzaklık (mm cinsinden adım, 6-komşu BFS): çürük güvenlik payı ve frezde "pulpaya yaklaşıyorsun" uyarısı */
  var pulpaUzak = function (D) {
    var N = D.mat.length, d = new Float32Array(N).fill(1e9), q = new Int32Array(N), bas = 0, son = 0, kom = [1, -1, D.nx, -D.nx, D.nx * D.ny, -D.nx * D.ny];
    for (var i = 0; i < N; i++) if (D.mat[i] === PULPA) { d[i] = 0; q[son++] = i; }
    while (bas < son) { var c = q[bas++]; for (var k = 0; k < 6; k++) { var j = c + kom[k]; if (j < 0 || j >= N || !D.orij[j]) continue; if (d[j] > d[c] + 1) { d[j] = d[c] + 1; q[son++] = j; } } }
    return d;
  };
  /* çürük türleri (mezial +z, distal -z: Z-Anatomy'de dişler ark boyunca z ekseninde dizili; bukkal: 36'da +x, aynalı 46'da -x)
     okluzal · okluzal-distal · okluzal-mezial · bukkal. Biçim: dar giriş, mine-dentin sınırında yayılan "gizli" çürük. */
  var curukEkle = function (D, s) {
    var cx = (D.mn[0] + D.mx[0]) / 2, cz = (D.mn[2] + D.mx[2]) / 2, derin = s.derin == null ? 0.55 : s.derin, top = D.top, tur = s.curuk || 'okluzal';
    var E = [], bx = s.ayna ? D.mn[0] : D.mx[0], bsg = s.ayna ? 1 : -1;
    if (tur !== 'bukkal') {
      E.push([cx, top - 0.2, cz, 1.3 + derin * 0.8, 1.0 + derin * 3.4, 1.8]);              /* fissürden inen koni */
      E.push([cx, top - 1.9, cz, 2.0 + derin * 1.4, 0.9 + derin * 0.8, 2.2 + derin * 1.0]);  /* mine-dentin sınırında yayılım */
    }
    if (tur === 'okluzal-distal' || tur === 'okluzal-mezial') {
      var zk = tur === 'okluzal-distal' ? D.mn[2] + 0.9 : D.mx[2] - 0.9;
      E.push([cx, top - 2.4, zk, 2.3, 2.0 + derin * 1.6, 1.7]);
      E.push([cx, top - 1.6, (zk + cz) / 2, 1.6, 1.2, 2.6]);
    }
    if (tur === 'bukkal') { E.push([bx + bsg * 0.6, D.cej + 2.1, cz, 1.1 + derin * 1.3, 1.5, 2.1]); }
    if (s.pulpaya) { var py = 1e9; for (var i = 0; i < D.mat.length; i++) if (D.mat[i] === PULPA) { var p = merkez(D, i); if (Math.abs(p[0] - cx) < 2 && Math.abs(p[2] - cz) < 2 && p[1] > D.cej) py = Math.min(py, top - p[1]); } if (isFinite(py)) E.push([cx, top - py * 0.6, cz, 1.6, py * 0.62, 1.6]); }
    for (i = 0; i < D.mat.length; i++) {
      if (!D.orij[i] || D.mat[i] === PULPA) continue;
      if (!s.pulpaya && D.pd[i] * D.h < 0.9) continue;
      var q = merkez(D, i), dalga = 0.1 * Math.sin(q[0] * 3.1 + q[2]) * Math.cos(q[2] * 2.7);
      for (var e = 0; e < E.length; e++) { var a = E[e], u = Math.pow((q[0] - a[0]) / a[3], 2) + Math.pow((q[1] - a[1]) / a[4], 2) + Math.pow((q[2] - a[2]) / a[5], 2); if (u + dalga < 1) { D.mat[i] = CURUK; break; } }
    }
  };

  /* kanallar: kron altındaki pulpanın bağlı bileşenleri (her kök bir kanal), dilim ortalamasıyla merkez çizgisi */
  var kanalBul = function (D) {
    var N = D.mat.length, et = new Int32Array(N).fill(-1), L = [], kom = [1, -1, D.nx, -D.nx, D.nx * D.ny, -D.nx * D.ny], esik = D.cej - 4.2;
    for (var i = 0; i < N; i++) {
      if (D.mat[i] !== PULPA || et[i] >= 0 || merkez(D, i)[1] > esik) continue;
      var q = [i], bas = 0, c = L.length, uye = []; et[i] = c;
      while (bas < q.length) { var a = q[bas++]; uye.push(a); for (var k = 0; k < 6; k++) { var j = a + kom[k]; if (j >= 0 && j < N && et[j] < 0 && D.mat[j] === PULPA && merkez(D, j)[1] <= esik) { et[j] = c; q.push(j); } } }
      if (uye.length < 8) continue;
      var dil = {}; uye.forEach(function (u) { var p = merkez(D, u), k2 = Math.round(p[1] / D.h); (dil[k2] = dil[k2] || [0, 0, 0, 0]); dil[k2][0] += p[0]; dil[k2][1] += p[1]; dil[k2][2] += p[2]; dil[k2][3]++; });
      var yol = Object.keys(dil).map(Number).sort(function (a2, b2) { return b2 - a2; }).map(function (k3) { var v = dil[k3]; return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; });
      L.push({ yol: yol, uye: uye, apeks: yol[yol.length - 1], agiz: yol[0], boy: yol.length * D.h });
    }
    return L;
  };

  var sayim = function (D) {
    var c = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
    for (var i = 0; i < D.mat.length; i++) if (D.mat[i] && D.dens[i] > 0.5) c[D.mat[i]]++;
    return c;
  };

  /* ---------- aletler ---------- */
  /* frez: p (mm) merkezli r yarıçaplı küre; tur: 'aerator' | 'mikromotor' | 'ekskavator'; dt saniye. Dönüş: kaldırılan malzemeler */
  var kes = function (D, p, r, tur, dt) {
    var h = D.h, rr = Math.ceil(r / h) + 1, cx = Math.round((p[0] - D.o[0]) / h - 0.5), cy = Math.round((p[1] - D.o[1]) / h - 0.5), cz = Math.round((p[2] - D.o[2]) / h - 0.5);
    var hiz = tur === 'aerator' ? 6.5 : tur === 'mikromotor' ? 3.4 : 2.6, cikan = {}, degisti = false;
    for (var z = cz - rr; z <= cz + rr; z++) for (var y = cy - rr; y <= cy + rr; y++) for (var x = cx - rr; x <= cx + rr; x++) {
      if (x < 1 || y < 1 || z < 1 || x >= D.nx - 1 || y >= D.ny - 1 || z >= D.nz - 1) continue;
      var i = idx(D, x, y, z), m = D.mat[i]; if (!m || D.dens[i] <= 0) continue;
      if (tur === 'ekskavator' && m !== CURUK && m !== KOMP) continue;   /* ekskavatör yalnız yumuşak dokuyu alır */
      var q = [D.o[0] + (x + 0.5) * h, D.o[1] + (y + 0.5) * h, D.o[2] + (z + 0.5) * h], dd = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      if (dd > r) continue;
      var sert = SERT[m] * (tur === 'mikromotor' && m === MINE ? 2.2 : 1) * (tur === 'aerator' && m === CURUK ? 1.4 : 1);
      var once = D.dens[i];
      D.dens[i] = Math.max(0, once - hiz * dt * (1 - dd / r * 0.7) / sert);
      if (once > 0.5 && D.dens[i] <= 0.5) { cikan[m] = (cikan[m] || 0) + 1; if (m === PULPA) D.olay.pulpa = (D.olay.pulpa || 0) + 1; if (!D.orij[i] && m !== KOMP) D.olay.dis = 1; }
      if (D.dens[i] <= 0) D.mat[i] = BOS;
      degisti = true;
    }
    return degisti ? cikan : null;
  };
  /* kompozit: boşalmış (orijinal diş zarfı içindeki) voksellere ekler; zarfın dışına taşamaz */
  var ekle = function (D, p, r, malz, dt) {
    var h = D.h, rr = Math.ceil(r / h) + 1, cx = Math.round((p[0] - D.o[0]) / h - 0.5), cy = Math.round((p[1] - D.o[1]) / h - 0.5), cz = Math.round((p[2] - D.o[2]) / h - 0.5), n = 0;
    malz = malz || KOMP;
    for (var z = cz - rr; z <= cz + rr; z++) for (var y = cy - rr; y <= cy + rr; y++) for (var x = cx - rr; x <= cx + rr; x++) {
      if (x < 1 || y < 1 || z < 1 || x >= D.nx - 1 || y >= D.ny - 1 || z >= D.nz - 1) continue;
      var i = idx(D, x, y, z); if (!D.orij[i] || (D.mat[i] && D.dens[i] >= 1)) continue;
      if (D.mat[i] && D.mat[i] !== malz) continue;
      var q = [D.o[0] + (x + 0.5) * h, D.o[1] + (y + 0.5) * h, D.o[2] + (z + 0.5) * h], dd = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      if (dd > r) continue;
      D.mat[i] = malz; var once = D.dens[i]; D.dens[i] = Math.min(1, once + 5 * dt * (1 - dd / r * 0.6)); if (once <= 0.5 && D.dens[i] > 0.5) n++;
    }
    return n;
  };
  /* ışık: p çevresindeki sertleşmemiş kompoziti sertleştirir (derinlik sınırı 2 mm: kalın tabaka alt kısmı sertleşmez) */
  var isikla = function (D, p, r) {
    var n = 0, kalin = 0;
    for (var i = 0; i < D.mat.length; i++) {
      if (D.mat[i] !== KOMP || D.dens[i] <= 0.5) continue;
      var q = merkez(D, i); if (Math.hypot(q[0] - p[0], q[2] - p[2]) > r) continue;
      /* yüzeyden derinlik: üstte kaç dolu voksel var */
      var x = i % D.nx, y = Math.floor(i / D.nx) % D.ny, z = Math.floor(i / (D.nx * D.ny)), ust = 0;
      for (var yy = y + 1; yy < D.ny; yy++) { var j = idx(D, x, yy, z); if (D.mat[j] === KOMP && D.dens[j] > 0.5) ust++; else break; }
      if (ust * D.h <= 2.0) { D.mat[i] = KOMP_S; n++; } else kalin++;
    }
    if (kalin) D.olay.kalinTabaka = (D.olay.kalinTabaka || 0) + kalin;
    return { sertlesen: n, kalin: kalin };
  };
  /* cila: yüzeydeki sertleşmiş kompozit yoğunluğunu yumuşat (pürüz) */
  var cilala = function (D) { var n = 0; for (var i = 0; i < D.mat.length; i++) if (D.mat[i] === KOMP_S && D.dens[i] > 0.5 && D.dens[i] < 1) { D.dens[i] = 1; n++; } return n; };

  /* eğe: kanal k'yi uzunluk L (mm, ağızdan) kadar şekillendirir; dönüş: apekse kalan mm (negatif = taşma) */
  var ege = function (D, k, L, cap) {
    var K = D.kanallar[k]; if (!K) return null;
    var r = (cap || 0.25) + 0.15, adim = Math.min(K.yol.length - 1, Math.round(L / D.h));
    for (var s = 0; s <= adim; s++) {
      var p = K.yol[s];
      for (var i = 0; i < K.uye.length; i++) { var u = K.uye[i]; if (D.mat[u] !== PULPA) continue; var q = merkez(D, u); if (Math.abs(q[1] - p[1]) < D.h * 0.6 && Math.hypot(q[0] - p[0], q[2] - p[2]) <= r + D.h) { D.mat[u] = BOS; D.dens[u] = 0; } }
    }
    var kalan = K.boy - L; if (kalan < -0.2) D.olay.tasma = Math.max(D.olay.tasma || 0, -kalan);
    return kalan;
  };
  /* gütaperka: şekillendirilmiş kanalı (boşalmış pulpa vokselleri) doldurur; dönüş: doluluk oranı */
  var gutaperka = function (D, k) {
    var K = D.kanallar[k]; if (!K) return 0; var n = 0, top = 0;
    K.uye.forEach(function (u) { top++; if (D.mat[u] === BOS) { D.mat[u] = GUTA; D.dens[u] = 1; } if (D.mat[u] === GUTA) n++; });
    return top ? n / top : 0;
  };

  /* ---------- ölçüm ---------- */
  var olc = function (D) {
    var c = sayim(D), I = D.ilk, curukKalan = I[4] ? c[4] / I[4] : 0;
    var saglamGiden = (I[1] - c[1]) + (I[2] - c[2]);
    var oran = I[4] ? saglamGiden / I[4] : saglamGiden / 400;
    var bosluk = 0; for (var i = 0; i < D.mat.length; i++) if (D.orij[i] && (!D.mat[i] || D.dens[i] <= 0.5) && D.mat[i] !== PULPA) { var q = merkez(D, i); if (q[1] > D.cej - 1) bosluk++; }
    return { curukKalan: curukKalan, saglamGiden: saglamGiden, saglamOran: oran, pulpa: D.olay.pulpa || 0, kompozit: c[5] + c[6], sertlesmemis: c[5], bosluk: bosluk, kalinTabaka: D.olay.kalinTabaka || 0, tasma: D.olay.tasma || 0, sayim: c };
  };
  /* kanal girişi: kron pulpa odasının tavanı kaldırıldı mı (pulpa odası voksellerinin boşluğa komşuluğu) */
  var tavanAcik = function (D) {
    var N = D.mat.length, oda = 0, acik = 0, kom = [D.nx * D.ny, -D.nx * D.ny, 1, -1, D.nx, -D.nx];
    for (var i = 0; i < N; i++) {
      if (D.mat[i] !== PULPA && !(D.orij[i] && D.mat[i] === BOS && D.uz[i] * D.h >= 2.8)) continue;
      var q = merkez(D, i); if (q[1] < D.cej - 1.5) continue; oda++;
      var y = Math.floor(i / D.nx) % D.ny, x = i % D.nx, z = Math.floor(i / (D.nx * D.ny)), ok = true;
      for (var yy = y + 1; yy < D.ny; yy++) { var j = idx(D, x, yy, z); if (D.mat[j] && D.mat[j] !== PULPA && D.dens[j] > 0.5) { ok = false; break; } }
      if (ok) acik++;
    }
    return oda ? acik / oda : 0;
  };

  /* ---------- yüzey: surface nets (iso 0.5), köşe rengi malzemeden, normal yoğunluk eğiminden ---------- */
  var yuzey = function (D, opt) {
    opt = opt || {};
    var nx = D.nx, ny = D.ny, nz = D.nz, h = D.h, o = D.o, dens = D.dens, mat = D.mat, iso = 0.5;
    var gor = opt.goster;   /* isteğe bağlı: yalnız bu malzemeler (ör. röntgen görünümünde pulpa/kanal) */
    var val = function (x, y, z) { if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return 0; var i = x + nx * (y + ny * z); if (gor && !gor[mat[i]]) return 0; return dens[i]; };
    var cell = new Int32Array(nx * ny * nz).fill(-1), P = [], C = [], Nn = [], idxs = [];
    var renk = opt.renk || RENK, boya = opt.boya || {};
    for (var z = 0; z < nz - 1; z++) for (var y = 0; y < ny - 1; y++) for (var x = 0; x < nx - 1; x++) {
      var mask = 0, v = [], k;
      for (k = 0; k < 8; k++) { var dx = k & 1, dy = (k >> 1) & 1, dz = (k >> 2) & 1, f = val(x + dx, y + dy, z + dz); v.push(f); if (f > iso) mask |= 1 << k; }
      if (mask === 0 || mask === 255) continue;
      var sx = 0, sy = 0, sz = 0, cnt = 0;
      for (k = 0; k < 12; k++) {
        var e = EDGE[k], a = e[0], b = e[1]; if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
        var t = (iso - v[a]) / (v[b] - v[a]);
        sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); sz += ((a >> 2) & 1) + t * (((b >> 2) & 1) - ((a >> 2) & 1)); cnt++;
      }
      var ci = x + nx * (y + ny * z); cell[ci] = P.length / 3;
      var px = x + sx / cnt, py = y + sy / cnt, pz = z + sz / cnt;
      P.push(o[0] + (px + 0.5) * h, o[1] + (py + 0.5) * h, o[2] + (pz + 0.5) * h);
      /* normal: yoğunluk eğimi (dışa doğru) */
      var gx = val(x, y, z) + val(x, y + 1, z) + val(x, y, z + 1) + val(x, y + 1, z + 1) - val(x + 1, y, z) - val(x + 1, y + 1, z) - val(x + 1, y, z + 1) - val(x + 1, y + 1, z + 1);
      var gy = val(x, y, z) + val(x + 1, y, z) + val(x, y, z + 1) + val(x + 1, y, z + 1) - val(x, y + 1, z) - val(x + 1, y + 1, z) - val(x, y + 1, z + 1) - val(x + 1, y + 1, z + 1);
      var gz = val(x, y, z) + val(x + 1, y, z) + val(x, y + 1, z) + val(x + 1, y + 1, z) - val(x, y, z + 1) - val(x + 1, y, z + 1) - val(x, y + 1, z + 1) - val(x + 1, y + 1, z + 1);
      var gl = Math.hypot(gx, gy, gz) || 1; Nn.push(gx / gl, gy / gl, gz / gl);
      /* renk: en yoğun köşenin malzemesi */
      var best = -1, bm = 2, bj = -1;
      for (k = 0; k < 8; k++) { var xx = x + (k & 1), yy2 = y + ((k >> 1) & 1), zz = z + ((k >> 2) & 1), j = xx + nx * (yy2 + ny * zz); if (mat[j] && dens[j] > best) { best = dens[j]; bm = mat[j]; bj = j; } }
      var rc = boya[bm] || renk[bm] || renk[2], kp = D.kap && bj >= 0 ? D.kap[bj] : 0;
      if (kp === 1) rc = [rc[0] * 0.35 + 0.08, rc[1] * 0.35 + 0.32, rc[2] * 0.35 + 0.62];          /* asit jeli: mavi */
      else if (kp === 2) rc = [Math.min(1, rc[0] * 0.92 + 0.12), Math.min(1, rc[1] * 0.92 + 0.12), Math.min(1, rc[2] * 0.85 + 0.14)];   /* pürüzlendirilmiş mine: tebeşirimsi */
      else if (kp === 3) rc = [rc[0] * 0.9 + 0.08, rc[1] * 0.88 + 0.06, rc[2] * 0.7];                 /* bond: kehribar parlak */
      C.push(rc[0], rc[1], rc[2]);
    }
    /* yüzler: işaret değiştiren her ızgara kenarı için dört hücreden dörtgen */
    var quad = function (a, b, c, d, ters) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (ters) idxs.push(a, c, b, a, d, c); else idxs.push(a, b, c, a, c, d); };
    for (z = 1; z < nz - 1; z++) for (y = 1; y < ny - 1; y++) for (x = 1; x < nx - 1; x++) {
      var c0 = val(x, y, z) > iso;
      var ix = x + nx * (y + ny * z);
      if (c0 !== (val(x + 1, y, z) > iso)) quad(cell[ix - nx - nx * ny], cell[ix - nx * ny], cell[ix], cell[ix - nx], !c0);
      if (c0 !== (val(x, y + 1, z) > iso)) quad(cell[ix - 1 - nx * ny], cell[ix - 1], cell[ix], cell[ix - nx * ny], !c0);
      if (c0 !== (val(x, y, z + 1) > iso)) quad(cell[ix - 1 - nx], cell[ix - nx], cell[ix], cell[ix - 1], !c0);
    }
    /* Taubin yumuşatma: voksel basamaklarını giderir, hacmi korur */
    var Pf = new Float32Array(P), nv = Pf.length / 3, tur = opt.yumusat == null ? 3 : opt.yumusat;
    if (tur > 0 && nv) {
      var bas = new Int32Array(nv + 1), deg = new Int32Array(nv), t2;
      for (t2 = 0; t2 < idxs.length; t2 += 3) { deg[idxs[t2]] += 2; deg[idxs[t2 + 1]] += 2; deg[idxs[t2 + 2]] += 2; }
      for (t2 = 0; t2 < nv; t2++) bas[t2 + 1] = bas[t2] + deg[t2];
      var kom = new Int32Array(bas[nv]), dol = new Int32Array(nv);
      var ekle = function (a, b) { kom[bas[a] + dol[a]++] = b; };
      for (t2 = 0; t2 < idxs.length; t2 += 3) { var A = idxs[t2], B = idxs[t2 + 1], Cc = idxs[t2 + 2]; ekle(A, B); ekle(A, Cc); ekle(B, A); ekle(B, Cc); ekle(Cc, A); ekle(Cc, B); }
      var Q = new Float32Array(Pf.length);
      var adim = function (f) { for (var v = 0; v < nv; v++) { var m = dol[v]; if (!m) { Q[v * 3] = Pf[v * 3]; Q[v * 3 + 1] = Pf[v * 3 + 1]; Q[v * 3 + 2] = Pf[v * 3 + 2]; continue; } var sx = 0, sy = 0, sz = 0; for (var k2 = bas[v]; k2 < bas[v] + m; k2++) { var u = kom[k2]; sx += Pf[u * 3]; sy += Pf[u * 3 + 1]; sz += Pf[u * 3 + 2]; } Q[v * 3] = Pf[v * 3] + f * (sx / m - Pf[v * 3]); Q[v * 3 + 1] = Pf[v * 3 + 1] + f * (sy / m - Pf[v * 3 + 1]); Q[v * 3 + 2] = Pf[v * 3 + 2] + f * (sz / m - Pf[v * 3 + 2]); } var t3 = Pf; Pf = Q; Q = t3; };
      for (var it = 0; it < tur; it++) { adim(0.55); adim(-0.58); }
    }
    return { P: Pf, N: new Float32Array(Nn), C: new Float32Array(C), I: new Uint32Array(idxs) };
  };
  var EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

  /* kaplama: p çevresindeki açıkta yüzey vokselleri (boşluğa komşu) işaretlenir; 1 asit, 2 pürüzlü (yıkanmış), 3 bond. Dönüş: yeni işaret sayısı */
  var kapla = function (D, p, r, deger, yalnizKavite) {
    var h = D.h, rr = Math.ceil(r / h) + 1, cx = Math.round((p[0] - D.o[0]) / h - 0.5), cy = Math.round((p[1] - D.o[1]) / h - 0.5), cz = Math.round((p[2] - D.o[2]) / h - 0.5), n = 0, kom = [1, -1, D.nx, -D.nx, D.nx * D.ny, -D.nx * D.ny];
    for (var z = cz - rr; z <= cz + rr; z++) for (var y = cy - rr; y <= cy + rr; y++) for (var x = cx - rr; x <= cx + rr; x++) {
      if (x < 1 || y < 1 || z < 1 || x >= D.nx - 1 || y >= D.ny - 1 || z >= D.nz - 1) continue;
      var i = idx(D, x, y, z); if (!D.mat[i] || D.dens[i] <= 0.5 || D.kap[i] === deger) continue;
      var q = [D.o[0] + (x + 0.5) * h, D.o[1] + (y + 0.5) * h, D.o[2] + (z + 0.5) * h]; if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > r) continue;
      var acik = false; for (var k = 0; k < 6; k++) { var j = i + kom[k]; if (D.orij[j] && (!D.mat[j] || D.dens[j] <= 0.5)) { acik = true; break; } }
      if (!acik && yalnizKavite) continue;
      D.kap[i] = deger; n++;
    }
    return n;
  };
  var kaplaSay = function (D, deger) { var n = 0; for (var i = 0; i < D.kap.length; i++) if (D.kap[i] === deger) n++; return n; };
  var kaplaDegis = function (D, eski, yeni) { for (var i = 0; i < D.kap.length; i++) if (D.kap[i] === eski) D.kap[i] = yeni; };
  /* kavite duvarı: kesilmiş orijinal diş zarfına komşu dolu voksel sayısı (asit/bond kapsaması paydası) */
  var kaviteDuvar = function (D) { var n = 0, kom = [1, -1, D.nx, -D.nx, D.nx * D.ny, -D.nx * D.ny]; for (var i = 0; i < D.mat.length; i++) { if (!D.mat[i] || D.dens[i] <= 0.5) continue; for (var k = 0; k < 6; k++) { var j = i + kom[k]; if (D.orij[j] && (!D.mat[j] || D.dens[j] <= 0.5)) { n++; break; } } } return n; };
  var pulpaYakin = function (D, p) { var x = Math.round((p[0] - D.o[0]) / D.h - 0.5), y = Math.round((p[1] - D.o[1]) / D.h - 0.5), z = Math.round((p[2] - D.o[2]) / D.h - 0.5); if (x < 0 || y < 0 || z < 0 || x >= D.nx || y >= D.ny || z >= D.nz) return 99; var v = D.pd[idx(D, x, y, z)]; return v > 1e8 ? 99 : v * D.h; };

  var api = { BOS: BOS, MINE: MINE, DENTIN: DENTIN, PULPA: PULPA, CURUK: CURUK, KOMP: KOMP, KOMP_S: KOMP_S, GUTA: GUTA, RENK: RENK, SERT: SERT, parcaAc: parcaAc, vokselle: vokselle, disKur: disKur, kes: kes, ekle: ekle, isikla: isikla, cilala: cilala, ege: ege, gutaperka: gutaperka, olc: olc, tavanAcik: tavanAcik, yuzey: yuzey, sayim: sayim, merkez: merkez, kapla: kapla, kaplaSay: kaplaSay, kaplaDegis: kaplaDegis, kaviteDuvar: kaviteDuvar, pulpaYakin: pulpaYakin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.DNVOX = api;
})(typeof window !== 'undefined' ? window : this);
