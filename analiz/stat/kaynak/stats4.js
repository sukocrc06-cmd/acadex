/* ===== Acadex Stat — Faz 4: ölçek, faktör, aracı/düzenleyici, sınıflama ===== */
LA.eigGenV = (H, E) => { const L = LA.chol(E); if (!L) return null; const Li = LA.inv(L), e = LA.eigSym(LA.mul(LA.mul(Li, H), LA.T(Li))), LiT = LA.T(Li); return { values: e.values, vectors: e.vectors.map(y => LiT.map(r => r.reduce((s, v, j) => s + v * y[j], 0))) }; };
LA.svdSmall = B => { const k = B[0].length, e = LA.eigSym(LA.mul(LA.T(B), B)); const V = LA.zeros(k, k), s = e.values.map(v => Math.sqrt(Math.max(v, 0))); e.vectors.forEach((v, j) => v.forEach((x, i) => V[i][j] = x)); const U = B.map(r => Float64Array.from(s, (sj, j) => sj > 1e-14 ? r.reduce((a, x, i) => a + x * V[i][j], 0) / sj : 0)); return { U, s, V }; };

Object.assign(ST, (() => {
  'use strict';
  const { mean, variance, pearson, pt, qt, pchisqUpper, pfUpper } = ST;
  const sq = x => x * x;
  const corrMat = cols => cols.map((a, i) => cols.map((b, j) => i === j ? 1 : pearson(a, b).r));
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const gaussR = r => () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

  /* ---------- güvenirlik ---------- */
  function reliability(cols) { // cols: k dizi (eksiksiz)
    const k = cols.length, n = cols[0].length, tot = cols[0].map((_, i) => cols.reduce((s, c) => s + c[i], 0));
    const vi = cols.map(variance), vt = variance(tot), alpha = k / (k - 1) * (1 - vi.reduce((a, b) => a + b, 0) / vt);
    const R = corrMat(cols); let rs = 0, rmin = Infinity, rmax = -Infinity; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { rs += R[i][j]; rmin = Math.min(rmin, R[i][j]); rmax = Math.max(rmax, R[i][j]); }
    const rbar = rs / (k * (k - 1) / 2), stdAlpha = k * rbar / (1 + (k - 1) * rbar), Ri = LA.inv(R);
    const items = cols.map((c, j) => { const rest = tot.map((t, i) => t - c[i]); const others = cols.filter((_, m) => m !== j); const vo = others.map(variance), vr = variance(rest); return { mean: mean(c), sd: Math.sqrt(vi[j]), meanDel: mean(rest), varDel: vr, rit: pearson(c, rest).r, smc: Ri ? 1 - 1 / Ri[j][j] : NaN, alphaDel: k > 2 ? (k - 1) / (k - 2) * (1 - vo.reduce((a, b) => a + b, 0) / vr) : NaN }; });
    // iki yarı
    const h = Math.ceil(k / 2), A = cols[0].map((_, i) => cols.slice(0, h).reduce((s, c) => s + c[i], 0)), B = cols[0].map((_, i) => cols.slice(h).reduce((s, c) => s + c[i], 0));
    const ra = pearson(A, B).r, a1 = h > 1 ? h / (h - 1) * (1 - cols.slice(0, h).map(variance).reduce((a, b) => a + b, 0) / variance(A)) : NaN, a2 = k - h > 1 ? (k - h) / (k - h - 1) * (1 - cols.slice(h).map(variance).reduce((a, b) => a + b, 0) / variance(B)) : NaN;
    const k1 = h, k2 = k - h;
    return { k, n, alpha, stdAlpha, rbar, rmin, rmax, items, totMean: mean(tot), totVar: vt, totSd: Math.sqrt(vt), split: { h, r: ra, sbEqual: 2 * ra / (1 + ra), sbUnequal: spearmanBrownUnequal(ra, k1, k2), guttman: 2 * (1 - (variance(A) + variance(B)) / vt), a1, a2 }, R };
  }
  function spearmanBrownUnequal(r, k1, k2) { // SPSS: eşit olmayan uzunluk Spearman-Brown
    const n1 = k1 / (k1 + k2), n2 = k2 / (k1 + k2);
    return (Math.sqrt(Math.pow(r, 4) + 4 * r * r * (1 - r * r) * n1 * n2) - r * r) / (2 * (1 - r * r) * n1 * n2);
  }

  /* ---------- faktör analizi ---------- */
  function kmoBartlett(R, n) {
    const p = R.length, Ri = LA.inv(R); if (!Ri) return null; let r2 = 0, p2 = 0; const msa = [];
    const P = Ri.map((row, i) => row.map((v, j) => -v / Math.sqrt(Ri[i][i] * Ri[j][j])));
    for (let i = 0; i < p; i++) { let ri = 0, pi = 0; for (let j = 0; j < p; j++) if (i !== j) { ri += sq(R[i][j]); pi += sq(P[i][j]); } msa.push(ri / (ri + pi)); r2 += ri; p2 += pi; }
    const det = LA.det(R), chi = -(n - 1 - (2 * p + 5) / 6) * Math.log(det), df = p * (p - 1) / 2;
    return { kmo: r2 / (r2 + p2), msa, chi, df, p: pchisqUpper(chi, df), det, anti: P };
  }
  const reflect = L => { const k = L[0].length; for (let j = 0; j < k; j++) { const s = L.reduce((a, r) => a + r[j], 0); if (s < 0) L.forEach(r => r[j] = -r[j]); } return L; };
  function extract(R, k, method, maxIter = 25) {
    const p = R.length, eig0 = LA.eigSym(R); let h2 = method === 'pca' ? new Array(p).fill(1) : (() => { const Ri = LA.inv(R); return Ri ? Ri.map((r, i) => 1 - 1 / r[i]) : new Array(p).fill(.5); })(); const init = h2.slice();
    let L, iter = 0, conv = true;
    const load = Rr => { const e = LA.eigSym(Rr); return R.map((_, i) => Float64Array.from({ length: k }, (_, j) => e.vectors[j][i] * Math.sqrt(Math.max(e.values[j], 0)))); };
    if (method === 'pca') L = load(R);
    else { conv = false; for (iter = 1; iter <= maxIter; iter++) { const Rr = R.map((r, i) => r.map((v, j) => i === j ? h2[i] : v)); L = load(Rr); const nh = L.map(r => r.reduce((a, v) => a + v * v, 0)); const d = Math.max(...nh.map((v, i) => Math.abs(v - h2[i]))); h2 = nh; if (d < .001) { conv = true; break; } } if (h2.some(v => v > 1)) conv = 'heywood'; }
    L = reflect(L); return { L, init, h2: L.map(r => r.reduce((a, v) => a + v * v, 0)), eig: eig0.values, iter, conv };
  }
  const kaiserNorm = L => { const h = L.map(r => Math.sqrt(r.reduce((a, v) => a + v * v, 0)) || 1); return { N: L.map((r, i) => r.map(v => v / h[i])), h }; };
  function varimax(L0, normalize = true, eps = 1e-5) {
    const p = L0.length, k = L0[0].length; if (k < 2) return { L: L0.map(r => Float64Array.from(r)), T: [[1]] }; const { N, h } = normalize ? kaiserNorm(L0) : { N: L0, h: L0.map(() => 1) };
    let T = LA.zeros(k, k); for (let i = 0; i < k; i++) T[i][i] = 1; let d = 0;
    for (let it = 0; it < 1000; it++) { const z = LA.mul(N, T), cs = Array.from({ length: k }, (_, j) => z.reduce((a, r) => a + r[j] * r[j], 0)); const Z = z.map(r => r.map((v, j) => v * v * v - v * cs[j] / p)); const B = LA.mul(LA.T(N), Z), sv = LA.svdSmall(B); T = LA.mul(sv.U, LA.T(sv.V)); const dp = d; d = sv.s.reduce((a, b) => a + b, 0); if (d < dp * (1 + eps)) break; }
    const Lr = LA.mul(N, T).map((r, i) => r.map(v => v * h[i])); return { L: Lr, T };
  }
  function promax(L0, kappa = 4) {
    const k = L0[0].length; if (k < 2) return { P: L0, Phi: [[1]] };
    const vm = varimax(L0, true), X = vm.L; const { N, h } = kaiserNorm(X);
    const Q = N.map(r => r.map(v => v * Math.pow(Math.abs(v), kappa - 1)));
    let U = LA.mul(LA.inv(LA.crossp(N, N)), LA.crossp(N, Q)); const d = LA.inv(LA.crossp(U, U)).map((r, i) => r[i]); U = U.map(r => r.map((v, j) => v * Math.sqrt(d[j])));
    const P = LA.mul(N, U).map((r, i) => r.map(v => v * h[i])), Ui = LA.inv(U), Phi = LA.mul(Ui, LA.T(Ui));
    return { P, Phi };
  }
  function oblimin(L0, gamma = 0, normalize = true) {
    const p = L0.length, k = L0[0].length; if (k < 2) return { P: L0, Phi: [[1]] }; const { N: A, h } = normalize ? kaiserNorm(L0) : { N: L0, h: L0.map(() => 1) };
    const vgQ = L => { const L2 = L.map(r => r.map(v => v * v)); const Nm = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => i === j ? 0 : 1)); let X = LA.mul(L2, Nm); if (gamma) { const cm = Array.from({ length: k }, (_, j) => L2.reduce((a, r) => a + r[j], 0) / p); X = X.map(r => r.map((v, j) => v - gamma * Nm[j].reduce((a, n, m) => a + n * cm[m], 0))); } let f = 0; L2.forEach((r, i) => r.forEach((v, j) => f += v * X[i][j])); return { f: f / 4, G: L.map((r, i) => r.map((v, j) => v * X[i][j])) }; };
    let T = LA.zeros(k, k); for (let i = 0; i < k; i++) T[i][i] = 1; let al = 1, Ti = LA.inv(T), L = LA.mul(A, LA.T(Ti)), q = vgQ(L), f = q.f;
    let G = LA.T(LA.mul(LA.mul(LA.T(L), q.G), Ti)).map(r => r.map(v => -v));
    for (let it = 0; it < 1000; it++) {
      const cs = Array.from({ length: k }, (_, j) => T.reduce((a, r, i) => a + r[j] * G[i][j], 0)); const Gp = G.map((r, i) => r.map((v, j) => v - T[i][j] * cs[j]));
      const s = Math.sqrt(Gp.reduce((a, r) => a + r.reduce((b, v) => b + v * v, 0), 0)); if (s < 1e-6) break; al *= 2; let Tt, ft, Lt, qt_;
      for (let i = 0; i <= 10; i++) { const X = T.map((r, a) => r.map((v, b) => v - al * Gp[a][b])); const v = Array.from({ length: k }, (_, j) => 1 / Math.sqrt(X.reduce((a, r) => a + r[j] * r[j], 0))); Tt = X.map(r => r.map((x, j) => x * v[j])); Ti = LA.inv(Tt); Lt = LA.mul(A, LA.T(Ti)); qt_ = vgQ(Lt); ft = qt_.f; if (ft < f - .5 * s * s * al) break; al /= 2; }
      T = Tt; f = ft; L = Lt; q = qt_; G = LA.T(LA.mul(LA.mul(LA.T(L), q.G), Ti)).map(r => r.map(v => -v));
    }
    return { P: L.map((r, i) => r.map(v => v * h[i])), Phi: LA.mul(LA.T(T), T) };
  }
  function parallelAnalysis(n, p, reps = 100, seed = 1) {
    const r = rng(seed), g = gaussR(r), E = Array.from({ length: p }, () => []);
    for (let t = 0; t < reps; t++) { const cols = Array.from({ length: p }, () => Array.from({ length: n }, g)); LA.eigSym(corrMat(cols)).values.forEach((v, i) => E[i].push(v)); }
    return E.map(a => { const s = Float64Array.from(a).sort(); return { mean: mean(a), p95: s[Math.min(s.length - 1, Math.floor(.95 * s.length))] }; });
  }

  /* ---------- PROCESS: aracı (model 4) ve düzenleyici (model 1) ---------- */
  function olsFit(y, cols) { const X = y.map((_, i) => Float64Array.from([1, ...cols.map(c => c[i])])); const f = ST.ols(X, y.map(v => [v])); if (!f) return null; const n = y.length, k = cols.length, ym = mean(y), sst = y.reduce((a, v) => a + sq(v - ym), 0), sse = f.E[0][0], dfe = n - k - 1, mse = sse / dfe, r2 = 1 - sse / sst, F = ((sst - sse) / k) / mse, tc = qt(.975, dfe);
    return { b: f.B.map(r => r[0]), V: f.XtXi.map(r => r.map(v => v * mse)), se: f.XtXi.map((r, i) => Math.sqrt(r[i] * mse)), r2, F, df1: k, df2: dfe, p: pfUpper(F, k, dfe), mse, tc, n }; }
  const coefRows = (f, names) => f.b.map((b, j) => { const t = b / f.se[j]; return { name: j ? names[j - 1] : 'sabit', b, se: f.se[j], t, p: 2 * (1 - pt(Math.abs(t), f.df2)), lo: b - f.tc * f.se[j], hi: b + f.tc * f.se[j] }; });
  function solveB(y, cols) { // hızlı OLS katsayıları (bootstrap için)
    const p = cols.length + 1, n = y.length, A = LA.zeros(p, p), c = new Float64Array(p);
    for (let i = 0; i < n; i++) { const x = [1, ...cols.map(cc => cc[i])]; for (let a = 0; a < p; a++) { c[a] += x[a] * y[i]; for (let b = a; b < p; b++) A[a][b] += x[a] * x[b]; } }
    for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) A[a][b] = A[b][a]; const Ai = LA.inv(A); return Ai ? Ai.map(r => r.reduce((s, v, j) => s + v * c[j], 0)) : null;
  }
  function mediation(x, ms, y, covs, opts = {}) { // ms: aracı dizileri (paralel)
    const B = opts.boot || 5000, seed = opts.seed || 1, n = y.length, mn = ms.length;
    const fa = ms.map(m => olsFit(m, [x, ...covs])), fy = olsFit(y, [x, ...ms, ...covs]), ft = olsFit(y, [x, ...covs]);
    const a = fa.map(f => f.b[1]), b = ms.map((_, j) => fy.b[2 + j]), ind = a.map((v, j) => v * b[j]), tot = ind.reduce((s, v) => s + v, 0);
    const r = rng(seed), boots = Array.from({ length: mn + 1 }, () => new Float64Array(B)); let ok = 0;
    for (let t = 0; t < B; t++) { const idx = Array.from({ length: n }, () => Math.floor(r() * n)); const X = idx.map(i => x[i]), Ms = ms.map(m => idx.map(i => m[i])), Y = idx.map(i => y[i]), Cs = covs.map(c => idx.map(i => c[i]));
      const by = solveB(Y, [X, ...Ms, ...Cs]); if (!by) continue; let s = 0; for (let j = 0; j < mn; j++) { const ba = solveB(Ms[j], [X, ...Cs]); if (!ba) continue; const e = ba[1] * by[2 + j]; boots[j][ok] = e; s += e; } boots[mn][ok] = s; ok++; }
    const ci = arr => { const s = Float64Array.from(arr.subarray(0, ok)).sort(); return { se: Math.sqrt(variance(Array.from(s))), lo: s[Math.floor(.025 * ok)], hi: s[Math.min(ok - 1, Math.ceil(.975 * ok) - 1)] }; };
    const sdx = Math.sqrt(variance(x)), sdy = Math.sqrt(variance(y));
    const sobel = a.map((av, j) => { const sa = fa[j].se[1], sb = fy.se[2 + j], z = av * b[j] / Math.sqrt(b[j] * b[j] * sa * sa + av * av * sb * sb); return { z, p: 2 * (1 - ST.pnorm(Math.abs(z))) }; });
    return { fa, fy, ft, a, b, ind, tot, direct: fy.b[1], total: ft.b[1], boot: [...ind.map((_, j) => ci(boots[j])), ci(boots[mn])], B: ok, seed, std: [...ind, tot].map(v => v * sdx / sdy), sobel };
  }
  function moderation(x, w, y, covs, opts = {}) {
    const cen = opts.center; const mx = mean(x), mw = mean(w); const X = cen ? x.map(v => v - mx) : x, W = cen ? w.map(v => v - mw) : w, XW = X.map((v, i) => v * W[i]);
    const f = olsFit(y, [X, W, XW, ...covs]), f0 = olsFit(y, [X, W, ...covs]); const dr2 = f.r2 - f0.r2, Fch = dr2 / ((1 - f.r2) / f.df2), pch = pfUpper(Fch, 1, f.df2);
    const uw = [...new Set(w)]; let probe;
    if (uw.length === 2) probe = uw.sort((a, b) => a - b); else if (opts.probe === 'sd') { const s = Math.sqrt(variance(w)); probe = [mw - s, mw, mw + s]; } else { const s = Float64Array.from(w).sort(); probe = [.16, .5, .84].map(p => ST.pctH(s, p)); }
    const cond = probe.map(wv => { const wc = cen ? wv - mw : wv, e = f.b[1] + f.b[3] * wc, se = Math.sqrt(f.V[1][1] + 2 * wc * f.V[1][3] + wc * wc * f.V[3][3]), t = e / se; return { w: wv, e, se, t, p: 2 * (1 - pt(Math.abs(t), f.df2)), lo: e - f.tc * se, hi: e + f.tc * se }; });
    // Johnson-Neyman
    const t2 = f.tc * f.tc, A = sq(f.b[3]) - t2 * f.V[3][3], Bq = 2 * (f.b[1] * f.b[3] - t2 * f.V[1][3]), C = sq(f.b[1]) - t2 * f.V[1][1], disc = Bq * Bq - 4 * A * C;
    let jn = []; if (disc >= 0 && Math.abs(A) > 1e-14) jn = [(-Bq - Math.sqrt(disc)) / (2 * A), (-Bq + Math.sqrt(disc)) / (2 * A)].map(v => cen ? v + mw : v).sort((a, b) => a - b);
    const wmin = Math.min(...w), wmax = Math.max(...w); jn = jn.filter(v => v >= wmin && v <= wmax);
    return { f, dr2, Fch, pch, cond, jn, mx, mw, center: cen, range: [wmin, wmax] };
  }

  /* ---------- kümeleme ---------- */
  function kmeans(P, k, maxIter = 100) { // P: n × p
    const n = P.length, p = P[0].length, d2 = (a, b) => { let s = 0; for (let j = 0; j < p; j++) s += sq(a[j] - b[j]); return s; };
    const m = Array.from({ length: p }, (_, j) => mean(P.map(r => r[j]))); let first = 0, bd = -1; P.forEach((r, i) => { const d = d2(r, m); if (d > bd) { bd = d; first = i; } });
    const C = [Float64Array.from(P[first])]; while (C.length < k) { let bi = 0, bv = -1; P.forEach((r, i) => { const d = Math.min(...C.map(c => d2(r, c))); if (d > bv) { bv = d; bi = i; } }); C.push(Float64Array.from(P[bi])); }
    const init = C.map(c => Array.from(c)), hist = []; let lab = new Array(n).fill(-1), it;
    for (it = 1; it <= maxIter; it++) { const nl = P.map(r => { let b = 0, bv = Infinity; C.forEach((c, j) => { const d = d2(r, c); if (d < bv) { bv = d; b = j; } }); return b; }); const changed = nl.some((v, i) => v !== lab[i]); lab = nl;
      const nc = Array.from({ length: k }, () => new Float64Array(p)), cnt = new Array(k).fill(0); P.forEach((r, i) => { cnt[lab[i]]++; r.forEach((v, j) => nc[lab[i]][j] += v); }); const ch = nc.map((c, j) => { if (!cnt[j]) return 0; c.forEach((v, q) => c[q] = v / cnt[j]); return Math.sqrt(d2(c, C[j])); }); nc.forEach((c, j) => { if (cnt[j]) C[j] = c; }); hist.push(ch); if (!changed && it > 1) break; }
    const sizes = new Array(k).fill(0); lab.forEach(l => sizes[l]++);
    const anova = Array.from({ length: p }, (_, j) => { const groups = Array.from({ length: k }, (_, c) => P.filter((_, i) => lab[i] === c).map(r => r[j])).filter(g => g.length); return groups.length > 1 && groups.every(g => g.length > 1) ? ST.anova1(groups) : null; });
    const dist = C.map(a => C.map(b => Math.sqrt(d2(a, b)))), wss = P.reduce((s, r, i) => s + d2(r, C[lab[i]]), 0);
    return { init, centers: C.map(c => Array.from(c)), lab, sizes, hist, iter: it, anova, dist, wss, dmin: P.map((r, i) => Math.sqrt(d2(r, C[lab[i]]))) };
  }
  function hclust(P, method = 'ward') { // kare Öklid, Lance-Williams
    const n = P.length; const D = Array.from({ length: n }, (_, i) => new Float64Array(n)); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let s = 0; for (let q = 0; q < P[0].length; q++) s += sq(P[i][q] - P[j][q]); D[i][j] = D[j][i] = s; }
    const size = new Array(n).fill(1), active = new Array(n).fill(true), id = [...Array(n).keys()], firstStage = new Array(n).fill(0), steps = [];
    for (let st = 1; st < n; st++) {
      let bi = -1, bj = -1, bv = Infinity; for (let i = 0; i < n; i++) if (active[i]) for (let j = i + 1; j < n; j++) if (active[j] && D[i][j] < bv) { bv = D[i][j]; bi = i; bj = j; }
      steps.push({ a: bi, b: bj, coef: method === 'ward' ? bv / 2 : bv, sa: firstStage[bi], sb: firstStage[bj], na: size[bi], nb: size[bj] });
      for (let k = 0; k < n; k++) { if (!active[k] || k === bi || k === bj) continue; const ni = size[bi], nj = size[bj], nk = size[k]; let v;
        if (method === 'ward') v = ((ni + nk) * D[bi][k] + (nj + nk) * D[bj][k] - nk * D[bi][bj]) / (ni + nj + nk);
        else if (method === 'average') v = (ni * D[bi][k] + nj * D[bj][k]) / (ni + nj); else if (method === 'complete') v = Math.max(D[bi][k], D[bj][k]); else v = Math.min(D[bi][k], D[bj][k]);
        D[bi][k] = D[k][bi] = v; }
      size[bi] += size[bj]; active[bj] = false; firstStage[bi] = st;
    }
    // Ward için SPSS katsayısı: birikimli hata kareler toplamı
    if (method === 'ward') { let c = 0; steps.forEach(s => { c += s.coef; s.coef = c; }); }
    steps.forEach((s, i) => { s.next = steps.findIndex((t, j) => j > i && (t.a === s.a || t.b === s.a)) + 1; });
    return steps;
  }
  function cutTree(steps, n, k) { const par = [...Array(n).keys()], f = x => par[x] === x ? x : (par[x] = f(par[x])); steps.slice(0, n - k).forEach(s => { par[f(s.b)] = f(s.a); }); const roots = [], lab = []; for (let i = 0; i < n; i++) { const r = f(i); let j = roots.indexOf(r); if (j < 0) { roots.push(r); j = roots.length - 1; } lab.push(j); } return lab; }

  /* ---------- diskriminant ---------- */
  function discriminant(P, g, G) { // P: n×p, g: grup indeksleri 0..G-1
    const n = P.length, p = P[0].length, gm = Array.from({ length: G }, (_, c) => { const rows = P.filter((_, i) => g[i] === c); return { n: rows.length, m: Array.from({ length: p }, (_, j) => mean(rows.map(r => r[j]))) }; }), tm = Array.from({ length: p }, (_, j) => mean(P.map(r => r[j])));
    const W = LA.zeros(p, p), T = LA.zeros(p, p); P.forEach((r, i) => { const m = gm[g[i]].m; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { W[a][b] += (r[a] - m[a]) * (r[b] - m[b]); T[a][b] += (r[a] - tm[a]) * (r[b] - tm[b]); } });
    const Bm = T.map((r, a) => r.map((v, b) => v - W[a][b])), dfw = n - G, e = LA.eigGenV(Bm, W); if (!e) return null;
    const q = Math.min(G - 1, p), vals = e.values.slice(0, q), vecs = e.vectors.slice(0, q).map(v => { const s = Math.sqrt(v.reduce((a, x, i) => a + x * v.reduce((b, y, j) => b + W[i][j] / dfw * y, 0), 0)); return v.map(x => x / s); });
    const sumL = vals.reduce((a, b) => a + b, 0); const consts = vecs.map(v => -v.reduce((a, x, j) => a + x * tm[j], 0));
    const scores = P.map(r => vecs.map((v, f) => v.reduce((a, x, j) => a + x * r[j], 0) + consts[f]));
    const wilks = vals.map((_, k) => { const L = vals.slice(k).reduce((a, l) => a / (1 + l), 1); const chi = -(n - 1 - (p + G) / 2) * Math.log(L), df = (p - k) * (G - k - 1); return { L, chi, df, p: pchisqUpper(chi, df) }; });
    const Sw = W.map(r => r.map(v => v / dfw)), stdC = vecs.map(v => v.map((x, j) => x * Math.sqrt(Sw[j][j])));
    const structure = Array.from({ length: p }, (_, j) => vecs.map(v => { const num = v.reduce((a, x, i) => a + x * Sw[i][j], 0); return num / Math.sqrt(Sw[j][j]); })); // birim varyanslı fonksiyonlar
    const cent = gm.map(G_ => vecs.map((v, f) => v.reduce((a, x, j) => a + x * G_.m[j], 0) + consts[f]));
    const pred = scores.map(s => { let b = 0, bv = Infinity; cent.forEach((c, k) => { const d = c.reduce((a, v, f) => a + sq(v - s[f]), 0); if (d < bv) { bv = d; b = k; } }); return b; });
    const uni = Array.from({ length: p }, (_, j) => { const L = W[j][j] / T[j][j], F = ((T[j][j] - W[j][j]) / (G - 1)) / (W[j][j] / dfw); return { L, F, df1: G - 1, df2: dfw, p: pfUpper(F, G - 1, dfw) }; });
    return { vals, pct: vals.map(v => 100 * v / sumL), canon: vals.map(v => Math.sqrt(v / (1 + v))), vecs, consts, stdC, structure, cent, wilks, pred, uni, gm, scores };
  }
  return { reliability, corrMat, kmoBartlett, extract, varimax, promax, oblimin, parallelAnalysis, olsFit, coefRows, mediation, moderation, kmeans, hclust, cutTree, discriminant, rng, spearmanBrownUnequal };
})());
