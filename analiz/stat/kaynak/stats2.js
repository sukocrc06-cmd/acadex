/* ===== Acadex Stat — Faz 2 istatistik çekirdeği ===== */
Object.assign(ST, (() => {
  'use strict';
  const { lgamma, pt, qt, pnorm, pchisqUpper, pfUpper, mean, variance, sum } = ST;
  // hızlı ve hassas normal CDF (Hart 1968 / West) — iç döngüler için
  function cnd(x) {
    const a = Math.abs(x); let c;
    if (a > 37) c = 0; else {
      const e = Math.exp(-a * a / 2);
      if (a < 7.07106781186547) {
        let b = 3.52624965998911E-02 * a + 0.700383064443688; b = b * a + 6.37396220353165; b = b * a + 33.912866078383; b = b * a + 112.079291497871; b = b * a + 221.213596169931; b = b * a + 220.206867912376; c = e * b;
        b = 8.83883476483184E-02 * a + 1.75566716318264; b = b * a + 16.064177579207; b = b * a + 86.7807322029461; b = b * a + 296.564248779674; b = b * a + 637.333633378831; b = b * a + 793.826512519948; b = b * a + 440.413735824752; c = c / b;
      } else { let b = a + 0.65; b = a + 4 / b; b = a + 3 / b; b = a + 2 / b; b = a + 1 / b; c = e / b / 2.506628274631; }
    }
    return x > 0 ? 1 - c : c;
  }
  const phi = z => Math.exp(-z * z / 2) / 2.5066282746310002;
  // Gauss-Legendre 64 nokta
  const GL = (() => { const n = 64, x = [], w = []; for (let i = 1; i <= n; i++) { let z = Math.cos(Math.PI * (i - .25) / (n + .5)), pp; for (let it = 0; it < 100; it++) { let p1 = 1, p2 = 0; for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j; } pp = n * (z * p1 - p2) / (z * z - 1); const z1 = z; z = z1 - p1 / pp; if (Math.abs(z - z1) < 1e-15) break; } x.push(z); w.push(2 / ((1 - z * z) * pp * pp)); } return { x, w }; })();
  const integ = (f, a, b, parts = 4) => { let s = 0; const hh = (b - a) / parts; for (let p = 0; p < parts; p++) { const lo = a + p * hh, c = lo + hh / 2, r = hh / 2; for (let i = 0; i < GL.x.length; i++) s += GL.w[i] * f(c + r * GL.x[i]); } return s * hh / 2; };
  // Studentize edilmiş aralık dağılımı
  function prange(w, k) { if (w <= 0) return 0; return k * integ(z => phi(z) * Math.pow(Math.max(0, cnd(z) - cnd(z - w)), k - 1), -8.5, 8.5, 3); }
  function ptukey(q, k, df) {
    if (q <= 0) return 0; if (!isFinite(df) || df > 25000) return prange(q, k);
    const lc = (df / 2) * Math.log(df) - lgamma(df / 2) - (df / 2 - 1) * Math.log(2);
    const dens = s => s <= 0 ? 0 : Math.exp(lc + (df - 1) * Math.log(s) - df * s * s / 2);
    const z = 8, wh = c => Math.max(0, df * Math.pow(1 - 2 / (9 * df) + c * Math.sqrt(2 / (9 * df)), 3));
    const lo = Math.sqrt(wh(-z) / df), hi = Math.sqrt(wh(z) / df);
    return Math.min(1, integ(s => dens(s) * prange(q * s, k), lo, hi, df < 10 ? 6 : 3));
  }
  const qcache = new Map();
  function qtukey(p, k, df) {
    const key = p + '|' + k + '|' + df.toFixed(6); if (qcache.has(key)) return qcache.get(key);
    // sekant yöntemi (iyi başlangıç: normal yaklaşık)
    let x0 = Math.max(1, Math.SQRT2 * ST.qnorm(1 - (1 - p) / (k * (k - 1))) * (1 + 1 / (2 * df))), x1 = x0 + .3, f0 = ptukey(x0, k, df) - p, f1 = ptukey(x1, k, df) - p;
    for (let i = 0; i < 30 && Math.abs(f1) > 1e-11; i++) { const x2 = Math.max(.05, x1 - f1 * (x1 - x0) / (f1 - f0)); x0 = x1; f0 = f1; x1 = x2; f1 = ptukey(x1, k, df) - p; }
    qcache.set(key, x1); return x1;
  }

  const ss = a => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return s; };
  const median = a => { const s = Float64Array.from(a).sort(), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  function anova1(groups) { // groups: dizi dizisi
    const k = groups.length, N = groups.reduce((a, g) => a + g.length, 0), all = groups.flat(), gm = mean(all);
    const ssb = groups.reduce((a, g) => a + g.length * (mean(g) - gm) ** 2, 0), ssw = groups.reduce((a, g) => a + ss(g), 0), sst = ssb + ssw;
    const dfb = k - 1, dfw = N - k, msb = ssb / dfb, msw = ssw / dfw, F = msb / msw;
    return { k, N, ssb, ssw, sst, dfb, dfw, msb, msw, F, p: pfUpper(F, dfb, dfw), eta2: ssb / sst, omega2: (ssb - dfb * msw) / (sst + msw), eps2: (ssb - dfb * msw) / sst };
  }
  function levene(groups, center = 'mean') {
    const z = groups.map(g => { const c = center === 'mean' ? mean(g) : median(g); return g.map(v => Math.abs(v - c)); });
    const a = anova1(z); return { F: a.F, df1: a.dfb, df2: a.dfw, p: a.p };
  }
  function welchAnova(groups) {
    const k = groups.length, n = groups.map(g => g.length), m = groups.map(mean), v = groups.map(variance), w = n.map((ni, i) => ni / v[i]), W = sum(w);
    const ms = sum(w.map((wi, i) => wi * m[i])) / W, A = sum(w.map((wi, i) => wi * (m[i] - ms) ** 2)) / (k - 1);
    const lam = sum(w.map((wi, i) => (1 - wi / W) ** 2 / (n[i] - 1))), B = 1 + 2 * (k - 2) / (k * k - 1) * lam;
    const F = A / B, df1 = k - 1, df2 = (k * k - 1) / (3 * lam); return { F, df1, df2, p: pfUpper(F, df1, df2) };
  }
  function brownForsythe(groups) {
    const N = groups.reduce((a, g) => a + g.length, 0), gm = mean(groups.flat()), n = groups.map(g => g.length), m = groups.map(mean), v = groups.map(variance);
    const num = sum(n.map((ni, i) => ni * (m[i] - gm) ** 2)), den = sum(n.map((ni, i) => (1 - ni / N) * v[i]));
    const c = n.map((ni, i) => (1 - ni / N) * v[i] / den), df2 = 1 / sum(c.map((ci, i) => ci * ci / (n[i] - 1)));
    const F = num / den, df1 = groups.length - 1; return { F, df1, df2, p: pfUpper(F, df1, df2) };
  }
  function postHoc(groups, method, alpha = .05) {
    const k = groups.length, n = groups.map(g => g.length), m = groups.map(mean), v = groups.map(variance), a = anova1(groups), out = [];
    const pairs = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i !== j) pairs.push([i, j]);
    const nPairs = k * (k - 1) / 2; let qc = null;
    if (method === 'tukey') qc = qtukey(1 - alpha, k, a.dfw);
    for (const [i, j] of pairs) {
      const d = m[i] - m[j]; let se, p, lo, hi;
      if (method === 'tukey') { se = Math.sqrt(a.msw * (1 / n[i] + 1 / n[j])); p = 1 - ptukey(Math.abs(d) / (se / Math.SQRT2), k, a.dfw); const h = qc * se / Math.SQRT2; lo = d - h; hi = d + h; }
      else if (method === 'bonferroni') { se = Math.sqrt(a.msw * (1 / n[i] + 1 / n[j])); const t = d / se; p = Math.min(1, 2 * (1 - pt(Math.abs(t), a.dfw)) * nPairs); const tc = qt(1 - alpha / (2 * nPairs), a.dfw); lo = d - tc * se; hi = d + tc * se; }
      else { // games-howell
        const vi = v[i] / n[i], vj = v[j] / n[j]; se = Math.sqrt(vi + vj); const df = (vi + vj) ** 2 / (vi * vi / (n[i] - 1) + vj * vj / (n[j] - 1));
        p = 1 - ptukey(Math.abs(d) / (se / Math.SQRT2), k, df); const h = qtukey(1 - alpha, k, df) * se / Math.SQRT2; lo = d - h; hi = d + h;
      }
      out.push({ i, j, d, se, p: Math.max(0, Math.min(1, p)), lo, hi });
    }
    return out;
  }
  function hedgesJ(df) { return Math.exp(lgamma(df / 2) - 0.5 * Math.log(df / 2) - lgamma((df - 1) / 2)); }
  function ttestInd(a, b) {
    const n1 = a.length, n2 = b.length, m1 = mean(a), m2 = mean(b), v1 = variance(a), v2 = variance(b), d = m1 - m2;
    const df = n1 + n2 - 2, sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / df, se = Math.sqrt(sp2 * (1 / n1 + 1 / n2)), t = d / se;
    const sew = Math.sqrt(v1 / n1 + v2 / n2), dfw = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1)), tw = d / sew;
    const tc = qt(.975, df), tcw = qt(.975, dfw), cd = d / Math.sqrt(sp2), g = cd * hedgesJ(df);
    const sed = Math.sqrt((n1 + n2) / (n1 * n2) + cd * cd / (2 * (n1 + n2)));
    return { n1, n2, m1, m2, sd1: Math.sqrt(v1), sd2: Math.sqrt(v2), d, pooled: { t, df, p: 2 * (1 - pt(Math.abs(t), df)), se, lo: d - tc * se, hi: d + tc * se },
      welch: { t: tw, df: dfw, p: 2 * (1 - pt(Math.abs(tw), dfw)), se: sew, lo: d - tcw * sew, hi: d + tcw * sew }, cohenD: cd, hedgesG: g, dLo: cd - 1.96 * sed, dHi: cd + 1.96 * sed, glass: d / Math.sqrt(v2), levene: levene([a, b]) };
  }
  function ttestPaired(a, b) {
    const n = a.length, dif = a.map((x, i) => x - b[i]), md = mean(dif), sd = Math.sqrt(variance(dif)), se = sd / Math.sqrt(n), t = md / se, df = n - 1, tc = qt(.975, df);
    const r = pearson(a, b);
    return { n, m1: mean(a), m2: mean(b), sd1: Math.sqrt(variance(a)), sd2: Math.sqrt(variance(b)), md, sd, se, t, df, p: 2 * (1 - pt(Math.abs(t), df)), lo: md - tc * se, hi: md + tc * se, dz: md / sd, r: r.r, pr: r.p };
  }
  function ttestOne(a, mu) { const n = a.length, m = mean(a), sd = Math.sqrt(variance(a)), se = sd / Math.sqrt(n), t = (m - mu) / se, df = n - 1, tc = qt(.975, df); return { n, m, sd, se, t, df, p: 2 * (1 - pt(Math.abs(t), df)), md: m - mu, lo: m - mu - tc * se, hi: m - mu + tc * se, d: (m - mu) / sd }; }

  // ---- korelasyon ----
  function pearson(x, y) { const n = x.length, mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; } const r = sxy / Math.sqrt(sxx * syy); const df = n - 2, t = r * Math.sqrt(df / Math.max(1e-300, 1 - r * r)); return { r, n, df, p: n > 2 ? (Math.abs(r) >= 1 ? 0 : 2 * (1 - pt(Math.abs(t), df))) : NaN }; }
  function ranks(a) { const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(a.length); const ties = []; for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; if (j > i) ties.push(j - i + 1); i = j + 1; } r.ties = ties; return r; }
  function spearman(x, y) { const p = pearson(ranks(x), ranks(y)); return p; }
  function kendall(x, y) {
    const n = x.length; let S = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = Math.sign(x[i] - x[j]), b = Math.sign(y[i] - y[j]); S += a * b; }
    const tx = ranks(x).ties, ty = ranks(y).ties, n0 = n * (n - 1) / 2, n1 = sum(tx.map(t => t * (t - 1) / 2)), n2 = sum(ty.map(t => t * (t - 1) / 2));
    const tau = S / Math.sqrt((n0 - n1) * (n0 - n2));
    const v0 = n * (n - 1) * (2 * n + 5), vt = sum(tx.map(t => t * (t - 1) * (2 * t + 5))), vu = sum(ty.map(t => t * (t - 1) * (2 * t + 5)));
    const v1 = sum(tx.map(t => t * (t - 1))) * sum(ty.map(t => t * (t - 1))), v2 = sum(tx.map(t => t * (t - 1) * (t - 2))) * sum(ty.map(t => t * (t - 1) * (t - 2)));
    const varS = (v0 - vt - vu) / 18 + v1 / (2 * n * (n - 1)) + v2 / (9 * n * (n - 1) * (n - 2));
    const z = S / Math.sqrt(varS); return { r: tau, n, z, p: 2 * (1 - pnorm(Math.abs(z))) };
  }
  function invert(M) { const n = M.length, A = M.map((r, i) => [...r, ...M.map((_, j) => i === j ? 1 : 0)]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; if (Math.abs(d) < 1e-14) return null; for (let j = 0; j < 2 * n; j++) A[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; } } return A.map(r => r.slice(n)); }
  function partialCorr(x, y, Z) { // Z: kontrol değişkenleri dizisi
    const cols = [x, y, ...Z], k = cols.length, R = cols.map(a => cols.map(b => pearson(a, b).r)); const P = invert(R); if (!P) return null;
    const r = -P[0][1] / Math.sqrt(P[0][0] * P[1][1]), n = x.length, df = n - 2 - Z.length, t = r * Math.sqrt(df / (1 - r * r));
    return { r, df, p: 2 * (1 - pt(Math.abs(t), df)) };
  }

  // ---- parametrik olmayan ----
  function tieCorr(ties, N) { return sum(ties.map(t => t ** 3 - t)); }
  function mannWhitney(a, b) {
    const n1 = a.length, n2 = b.length, N = n1 + n2, r = ranks([...a, ...b]); const R1 = sum(r.slice(0, n1)), R2 = sum(r.slice(n1));
    const U1 = R1 - n1 * (n1 + 1) / 2, U = Math.min(U1, n1 * n2 - U1), T = tieCorr(r.ties);
    const sd = Math.sqrt(n1 * n2 / 12 * ((N + 1) - T / (N * (N - 1)))), z = (U - n1 * n2 / 2) / sd;
    let exact = null;
    if (!r.ties.length && N <= 60) { // kesin dağılım
      const maxU = n1 * n2, f = Array.from({ length: n1 + 1 }, () => Array.from({ length: n2 + 1 }, () => null));
      const cnt = (i, j) => { if (f[i][j]) return f[i][j]; let res; if (i === 0 || j === 0) { res = new Float64Array(i * j + 1); res[0] = 1; } else { const A = cnt(i - 1, j), B = cnt(i, j - 1); res = new Float64Array(i * j + 1); for (let u = 0; u < A.length; u++) res[u + j] += A[u]; for (let u = 0; u < B.length; u++) res[u] += B[u]; } return f[i][j] = res; };
      const dist = cnt(n1, n2), tot = dist.reduce((x, y) => x + y, 0); let lo = 0; for (let u = 0; u <= Math.floor(U + 1e-9); u++) lo += dist[u]; exact = Math.min(1, 2 * lo / tot);
    }
    const meanR1 = R1 / n1, meanR2 = R2 / n2;
    return { n1, n2, U, W: U === U1 ? R1 : R2, R1, R2, meanR1, meanR2, z, p: 2 * (1 - pnorm(Math.abs(z))), exact, r: Math.abs(z) / Math.sqrt(N) };
  }
  function wilcoxon(a, b) {
    const d = a.map((x, i) => b[i] - x).filter(v => v !== 0), n = d.length; if (!n) return null; const r = ranks(d.map(Math.abs));
    let Wp = 0, Wn = 0, np = 0, nn = 0; d.forEach((v, i) => { if (v > 0) { Wp += r[i]; np++; } else { Wn += r[i]; nn++; } });
    const T = tieCorr(r.ties), sd = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - T / 48), z = (Math.min(Wp, Wn) - n * (n + 1) / 4) / sd;
    return { n, nNeg: nn, nPos: np, ties: a.length - n, Wp, Wn, meanNeg: nn ? Wn / nn : 0, meanPos: np ? Wp / np : 0, z, p: 2 * (1 - pnorm(Math.abs(z))), r: Math.abs(z) / Math.sqrt(a.length) };
  }
  function kruskal(groups) {
    const all = groups.flat(), N = all.length, k = groups.length, r = ranks(all); let off = 0, H = 0; const mr = [];
    groups.forEach(g => { const R = sum(r.slice(off, off + g.length)); off += g.length; mr.push(R / g.length); H += R * R / g.length; });
    H = 12 / (N * (N + 1)) * H - 3 * (N + 1); const C = 1 - tieCorr(r.ties) / (N ** 3 - N); H /= C; const df = k - 1;
    // Dunn ikili karşılaştırma (Bonferroni)
    const s2 = (N * (N + 1) / 12 - tieCorr(r.ties) / (12 * (N - 1))), pairs = [], m = k * (k - 1) / 2;
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const se = Math.sqrt(s2 * (1 / groups[i].length + 1 / groups[j].length)), z = (mr[i] - mr[j]) / se, p = 2 * (1 - pnorm(Math.abs(z))); pairs.push({ i, j, diff: mr[i] - mr[j], se, z, p, padj: Math.min(1, p * m) }); }
    return { H, df, p: pchisqUpper(H, df), N, meanRanks: mr, eta2H: (H - k + 1) / (N - k), eps2: H / ((N * N - 1) / (N + 1)), pairs };
  }
  function friedman(cols) { // cols: k dizi, aynı uzunluk n
    const k = cols.length, n = cols[0].length, R = new Array(k).fill(0); let T = 0;
    for (let i = 0; i < n; i++) { const rr = ranks(cols.map(c => c[i])); rr.forEach((v, j) => R[j] += v); T += tieCorr(rr.ties); }
    let Q = 12 / (n * k * (k + 1)) * sum(R.map(x => x * x)) - 3 * n * (k + 1); Q /= 1 - T / (n * k * (k * k - 1));
    return { Q, df: k - 1, p: pchisqUpper(Q, k - 1), n, meanRanks: R.map(x => x / n), W: Q / (n * (k - 1)) };
  }
  function chiGOF(obs, expP) { const N = sum(obs), E = expP.map(p => p * N); let chi = 0; obs.forEach((o, i) => chi += (o - E[i]) ** 2 / E[i]); const df = obs.length - 1; return { chi, df, p: pchisqUpper(chi, df), E, N }; }
  const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
  function binom(k, n, p0) {
    const pmf = i => Math.exp(lchoose(n, i) + i * Math.log(p0) + (n - i) * Math.log(1 - p0));
    let le = 0, ge = 0; for (let i = 0; i <= n; i++) { const v = pmf(i); if (i <= k) le += v; if (i >= k) ge += v; }
    return { le: Math.min(1, le), ge: Math.min(1, ge), two: Math.min(1, 2 * Math.min(le, ge)) };
  }
  function mcnemar(b, c) { const n = b + c; const ex = n ? binom(Math.min(b, c), n, .5).two : 1; const chi = n ? (Math.abs(b - c) - 1) ** 2 / n : 0; return { b, c, exact: ex, chi, p: pchisqUpper(chi, 1) }; }
  function cochranQ(rows) { // rows: n x k ikili (0/1)
    const k = rows[0].length, C = new Array(k).fill(0); let Rs = 0, R2 = 0; rows.forEach(r => { const s = sum(r); Rs += s; R2 += s * s; r.forEach((v, j) => C[j] += v); });
    const N = Rs, Q = (k - 1) * (k * sum(C.map(c => c * c)) - N * N) / (k * N - R2); return { Q, df: k - 1, p: pchisqUpper(Q, k - 1), C };
  }
  const label = { d: v => { v = Math.abs(v); return v < .2 ? 'önemsiz' : v < .5 ? 'küçük' : v < .8 ? 'orta' : 'büyük'; }, eta: v => v < .01 ? 'önemsiz' : v < .06 ? 'küçük' : v < .14 ? 'orta' : 'büyük', r: v => { v = Math.abs(v); return v < .1 ? 'önemsiz' : v < .3 ? 'küçük' : v < .5 ? 'orta' : 'büyük'; } };
  return { cnd, ptukey, qtukey, anova1, levene, welchAnova, brownForsythe, postHoc, ttestInd, ttestPaired, ttestOne, pearson, spearman, kendall, partialCorr, ranks, mannWhitney, wilcoxon, kruskal, friedman, chiGOF, binom, mcnemar, cochranQ, median, effLabel: label, invert };
})());
