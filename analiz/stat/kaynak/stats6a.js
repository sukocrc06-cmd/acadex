/* ===== Acadex Stat — Faz 6a: güç, sağkalım, GLM, karma, eğri, 2SLS, WLS, NLR ===== */
Object.assign(ST, (() => {
  'use strict';
  const { lgamma, ibeta, pnorm, qnorm, pt, qt, pchisqUpper, pfUpper, mean, variance } = ST;
  const sq = x => x * x, LOG_SQRT_PI = 0.5723649429247001;

  /* ---------- merkezi olmayan dağılımlar (AS 243) ---------- */
  function pnct(t, df, d) {
    if (t < 0) return 1 - pnct(-t, df, -d);
    const x = t * t / (t * t + df); let tnc = 0;
    if (x > 0) {
      const lam = d * d; let p = 0.5 * Math.exp(-0.5 * lam), q = Math.sqrt(2 / Math.PI) * p * d, s = 0.5 - p, a = 0.5; const b = 0.5 * df;
      const rxb = Math.pow(1 - x, b), alb = LOG_SQRT_PI + lgamma(b) - lgamma(0.5 + b); let xodd = ibeta(x, a, b), godd = 2 * rxb * Math.exp(a * Math.log(x) - alb), xeven = 1 - rxb, geven = b * x * rxb;
      tnc = p * xodd + q * xeven;
      for (let en = 1; en < 2000; en++) { a += 1; xodd -= godd; xeven -= geven; godd *= x * (a + b - 1) / a; geven *= x * (a + b - 0.5) / (a + 0.5); p *= lam / (2 * en); q *= lam / (2 * en + 1); s -= p; tnc += p * xodd + q * xeven; if (2 * s * (xodd - godd) < 1e-14) break; }
    }
    return Math.min(1, Math.max(0, tnc + pnorm(-d)));
  }
  function pncf(f, d1, d2, lam) { // P(F ≤ f)
    if (f <= 0) return 0; const x = d1 * f / (d1 * f + d2), h = lam / 2; const j0 = Math.floor(h); let s = 0;
    const term = j => Math.exp(-h + j * Math.log(Math.max(h, 1e-300)) - lgamma(j + 1)) * ibeta(x, d1 / 2 + j, d2 / 2);
    for (let j = j0; j < j0 + 5000; j++) { const t = term(j); s += t; if (t < 1e-15 && j > j0 + 5) break; }
    for (let j = j0 - 1; j >= 0; j--) { const t = term(j); s += t; if (t < 1e-15) break; }
    return Math.min(1, s);
  }
  /* ---------- güç analizi ---------- */
  const power = {
    tInd(d, n1, n2, a = .05, tails = 2) { const df = n1 + n2 - 2, ncp = d * Math.sqrt(n1 * n2 / (n1 + n2)); return tails === 2 ? 1 - pnct(qt(1 - a / 2, df), df, ncp) + pnct(-qt(1 - a / 2, df), df, ncp) : 1 - pnct(qt(1 - a, df), df, ncp); },
    tOne(d, n, a = .05, tails = 2) { const df = n - 1, ncp = d * Math.sqrt(n); return tails === 2 ? 1 - pnct(qt(1 - a / 2, df), df, ncp) + pnct(-qt(1 - a / 2, df), df, ncp) : 1 - pnct(qt(1 - a, df), df, ncp); },
    anova(f, k, N, a = .05) { const d1 = k - 1, d2 = N - k; if (d2 < 1) return NaN; const fc = qF(1 - a, d1, d2); return 1 - pncf(fc, d1, d2, f * f * N); },
    corr(r, n, a = .05, tails = 2) { const z = Math.atanh(Math.abs(r)) * Math.sqrt(n - 3), zc = qnorm(1 - a / tails); return tails === 2 ? pnorm(z - zc) + pnorm(-z - zc) : pnorm(z - zc); },
    prop2(p1, p2, n1, n2, a = .05, tails = 2) { const h = 2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2)), z = Math.abs(h) * Math.sqrt(n1 * n2 / (n1 + n2)), zc = qnorm(1 - a / tails); return tails === 2 ? pnorm(z - zc) + pnorm(-z - zc) : pnorm(z - zc); }
  };
  function qF(p, d1, d2) { let lo = 0, hi = 1; while (1 - pfUpper(hi, d1, d2) < p) hi *= 2; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (1 - pfUpper(m, d1, d2) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function solveN(fn, target, lo = 2, hi = 1e6) { if (fn(hi) < target) return null; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (fn(m) >= target) hi = m; else lo = m; } return hi; }

  /* ---------- Kaplan-Meier ve log-rank ---------- */
  function km(t, e) { // e: 1 olay, 0 sansür
    const ord = t.map((v, i) => i).sort((a, b) => t[a] - t[b] || e[b] - e[a]); let atRisk = t.length, S = 1, gw = 0, cum = 0; const rows = [], steps = [];
    for (let i = 0; i < ord.length;) { const tm = t[ord[i]]; let d = 0, c = 0; while (i < ord.length && t[ord[i]] === tm) { if (e[ord[i]]) d++; else c++; i++; }
      if (d) { S *= 1 - d / atRisk; if (atRisk > d) gw += d / (atRisk * (atRisk - d)); cum += d; steps.push({ t: tm, S }); }
      rows.push({ t: tm, d, c, n: atRisk, S, se: S * Math.sqrt(gw), cum }); atRisk -= d + c; }
    // ortalama (son gözleme kadar alan) ve medyan
    let area = 0, prevT = 0, prevS = 1; steps.forEach(s => { area += prevS * (s.t - prevT); prevT = s.t; prevS = s.S; }); const tmax = Math.max(...t); area += prevS * (tmax - prevT);
    let med = null; for (const r of rows) if (r.d && r.S <= .5) { med = r.t; break; }
    return { rows, steps, mean: area, median: med, n: t.length, events: e.reduce((a, b) => a + b, 0) };
  }
  function survTests(t, e, g, G) { // log-rank, Breslow, Tarone-Ware
    const times = [...new Set(t.filter((_, i) => e[i]))].sort((a, b) => a - b);
    const res = {}; [['logrank', () => 1], ['breslow', n => n], ['tarone', n => Math.sqrt(n)]].forEach(([nm, wf]) => {
      const O = new Array(G).fill(0), E = new Array(G).fill(0), V = Array.from({ length: G }, () => new Array(G).fill(0));
      times.forEach(tm => { const n = new Array(G).fill(0), d = new Array(G).fill(0); t.forEach((v, i) => { if (v >= tm) n[g[i]]++; if (v === tm && e[i]) d[g[i]]++; }); const N = n.reduce((a, b) => a + b, 0), D = d.reduce((a, b) => a + b, 0); if (N < 2) return; const w = wf(N);
        for (let a = 0; a < G; a++) { O[a] += w * d[a]; E[a] += w * D * n[a] / N; for (let b = 0; b < G; b++) V[a][b] += w * w * D * (N - D) / (N - 1) * (n[a] / N) * ((a === b ? 1 : 0) - n[b] / N); } });
      const k = G - 1, u = O.slice(0, k).map((o, a) => o - E[a]), Vr = V.slice(0, k).map(r => r.slice(0, k)), Vi = LA.inv(Vr); let chi = 0; if (Vi) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) chi += u[a] * Vi[a][b] * u[b];
      res[nm] = { chi, df: k, p: pchisqUpper(chi, k) }; });
    return res;
  }
  /* ---------- Cox (Breslow bağları) ---------- */
  function cox(t, e, X, names) {
    const n = t.length, p = X[0].length; let b = new Float64Array(p); const ord = [...Array(n).keys()].sort((a, c) => t[c] - t[a]); // azalan zaman
    const evalLL = bb => { const eta = X.map(x => x.reduce((s, v, j) => s + v * bb[j], 0)), r = eta.map(Math.exp); let ll = 0; const g = new Float64Array(p), H = LA.zeros(p, p);
      let S0 = 0; const S1 = new Float64Array(p), S2 = LA.zeros(p, p); let i = 0;
      while (i < n) { const tm = t[ord[i]]; const grp = []; while (i < n && t[ord[i]] === tm) { const k = ord[i]; S0 += r[k]; for (let a = 0; a < p; a++) { S1[a] += r[k] * X[k][a]; for (let c = 0; c < p; c++) S2[a][c] += r[k] * X[k][a] * X[k][c]; } grp.push(k); i++; }
        grp.forEach(k => { if (!e[k]) return; ll += eta[k] - Math.log(S0); for (let a = 0; a < p; a++) { g[a] += X[k][a] - S1[a] / S0; for (let c = 0; c < p; c++) H[a][c] += S2[a][c] / S0 - S1[a] * S1[c] / (S0 * S0); } }); }
      return { ll, g, H }; };
    let cur = evalLL(b); const ll0 = cur.ll; let conv = false;
    for (let it = 0; it < 30; it++) { const Hi = LA.inv(cur.H); if (!Hi) break; const st = Hi.map(r => r.reduce((s, v, j) => s + v * cur.g[j], 0)); let tt = 1, nb, nc; for (let h = 0; h < 20; h++) { nb = b.map((v, j) => v + tt * st[j]); nc = evalLL(nb); if (nc.ll >= cur.ll - 1e-10) break; tt /= 2; } const d = nc.ll - cur.ll; b = Float64Array.from(nb); cur = nc; if (Math.abs(d) < 1e-10) { conv = true; break; } }
    const cov = LA.inv(cur.H), z = 1.959963984540054;
    return { ll: cur.ll, ll0, chi: 2 * (cur.ll - ll0), df: p, p: pchisqUpper(2 * (cur.ll - ll0), p), conv, cov, coefs: Array.from(b, (v, j) => { const se = Math.sqrt(cov[j][j]), w = sq(v / se); return { name: names[j], b: v, se, wald: w, p: pchisqUpper(w, 1), hr: Math.exp(v), lo: Math.exp(v - z * se), hi: Math.exp(v + z * se) }; }) };
  }

  /* ---------- genelleştirilmiş doğrusal model ---------- */
  const LINK = { identity: { f: m => m, inv: x => x, d: () => 1 }, log: { f: Math.log, inv: Math.exp, d: m => 1 / m }, logit: { f: m => Math.log(m / (1 - m)), inv: x => 1 / (1 + Math.exp(-x)), d: m => 1 / (m * (1 - m)) }, probit: { f: m => qnorm(m), inv: x => pnorm(x), d: m => { const z = qnorm(m); return 1 / (Math.exp(-z * z / 2) / 2.5066282746310002); } }, cloglog: { f: m => Math.log(-Math.log(1 - m)), inv: x => 1 - Math.exp(-Math.exp(x)), d: m => 1 / ((m - 1) * Math.log(1 - m)) }, inverse: { f: m => 1 / m, inv: x => 1 / x, d: m => -1 / (m * m) } };
  const FAM = {
    normal: { V: () => 1, dev: (y, m) => sq(y - m), ll: (y, m, phi) => -0.5 * (Math.log(2 * Math.PI * phi) + sq(y - m) / phi), scale: true },
    poisson: { V: m => m, dev: (y, m) => 2 * ((y > 0 ? y * Math.log(y / m) : 0) - (y - m)), ll: (y, m) => y * Math.log(m) - m - lgamma(y + 1), scale: false },
    binomial: { V: m => m * (1 - m), dev: (y, m) => -2 * (y ? Math.log(m) : Math.log(1 - m)), ll: (y, m) => y ? Math.log(m) : Math.log(1 - m), scale: false },
    gamma: { V: m => m * m, dev: (y, m) => -2 * (Math.log(y / m) - (y - m) / m), ll: (y, m, phi) => { const k = 1 / phi; return k * Math.log(k * y / m) - k * y / m - Math.log(y) - lgamma(k); }, scale: true },
    negbin: { V: m => m + m * m, dev: (y, m) => 2 * ((y > 0 ? y * Math.log(y / m) : 0) - (y + 1) * Math.log((1 + y) / (1 + m))), ll: (y, m) => lgamma(y + 1) - lgamma(y + 1) - lgamma(1) + y * Math.log(m / (1 + m)) - Math.log(1 + m), scale: false }
  };
  function glmFit(y, Xp, names, family, link) {
    const F = FAM[family], L = LINK[link], n = y.length, X = Xp.map(r => Float64Array.from([1, ...r])), p = X[0].length; const ym = mean(y);
    let mu = y.map(v => family === 'binomial' ? (v + .5) / 2 : family === 'poisson' || family === 'negbin' ? v + .1 : Math.max(v, 1e-8) || ym), eta = mu.map(L.f), b, XtWXi, devOld = Infinity, conv = false;
    for (let it = 0; it < 100; it++) { const z = [], w = []; for (let i = 0; i < n; i++) { const g = L.d(mu[i]); z.push(eta[i] + (y[i] - mu[i]) * g); w.push(1 / (F.V(mu[i]) * g * g)); }
      const A = LA.zeros(p, p), c = new Float64Array(p); for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) { c[a] += w[i] * X[i][a] * z[i]; for (let q = 0; q < p; q++) A[a][q] += w[i] * X[i][a] * X[i][q]; }
      XtWXi = LA.inv(A); if (!XtWXi) return null; b = XtWXi.map(r => r.reduce((s, v, j) => s + v * c[j], 0)); eta = X.map(x => x.reduce((s, v, j) => s + v * b[j], 0)); mu = eta.map(L.inv);
      const dev = y.reduce((s, v, i) => s + F.dev(v, mu[i]), 0); if (Math.abs(dev - devOld) < 1e-10 * (Math.abs(dev) + 1e-6)) { conv = true; break; } devOld = dev; }
    const dev = y.reduce((s, v, i) => s + F.dev(v, mu[i]), 0), pear = y.reduce((s, v, i) => s + sq(v - mu[i]) / F.V(mu[i]), 0), dfr = n - p, phi = F.scale ? pear / dfr : 1;
    const ll = y.reduce((s, v, i) => s + F.ll(v, mu[i], family === 'normal' ? dev / n : phi), 0), z = 1.959963984540054;
    const coefs = b.map((v, j) => { const se = Math.sqrt(XtWXi[j][j] * phi), w = sq(v / se); return { name: j ? names[j - 1] : '(Sabit)', b: v, se, lo: v - z * se, hi: v + z * se, wald: w, p: pchisqUpper(w, 1), eb: Math.exp(v) }; });
    return { b, mu, dev, pear, dfr, phi, ll, aic: -2 * ll + 2 * (p + (F.scale ? 1 : 0)), bic: -2 * ll + Math.log(n) * (p + (F.scale ? 1 : 0)), coefs, conv, n, p };
  }

  /* ---------- karma model: rastgele kesişim (REML) ---------- */
  function mixedRI(y, Xp, names, grp) {
    const n = y.length, X = Xp.map(r => Float64Array.from([1, ...r])), p = X[0].length, G = [...new Set(grp)], idx = G.map(g => grp.map((v, i) => v === g ? i : -1).filter(i => i >= 0));
    const fit = gam => { // V = I + gam*J (blok); σ² ölçeği dışarıda
      const A = LA.zeros(p, p), c = new Float64Array(p); let logdet = 0;
      idx.forEach(ix => { const m = ix.length, k = gam / (1 + gam * m); logdet += Math.log(1 + gam * m); const sx = new Float64Array(p); let sy = 0; ix.forEach(i => { sy += y[i]; for (let a = 0; a < p; a++) sx[a] += X[i][a]; });
        ix.forEach(i => { for (let a = 0; a < p; a++) { c[a] += X[i][a] * y[i]; for (let q = 0; q < p; q++) A[a][q] += X[i][a] * X[i][q]; } }); for (let a = 0; a < p; a++) { c[a] -= k * sx[a] * sy; for (let q = 0; q < p; q++) A[a][q] -= k * sx[a] * sx[q]; } });
      const Ai = LA.inv(A); if (!Ai) return null; const b = Ai.map(r => r.reduce((s, v, j) => s + v * c[j], 0)); let rVr = 0;
      idx.forEach(ix => { const m = ix.length, k = gam / (1 + gam * m); let sr = 0, ss = 0; ix.forEach(i => { const r = y[i] - X[i].reduce((s, v, j) => s + v * b[j], 0); sr += r; ss += r * r; }); rVr += ss - k * sr * sr; });
      const s2 = rVr / (n - p), ldA = Math.log(LA.det(A)); const reml = -0.5 * ((n - p) * Math.log(2 * Math.PI * s2) + logdet + ldA + (n - p)); return { b, s2, Ai, reml, gam };
    };
    // log(γ) üzerinde altın oran araması
    let lo = -12, hi = 8; const f = lg => { const r = fit(Math.exp(lg)); return r ? r.reml : -Infinity; }; let a = lo, bb = hi, gr = (Math.sqrt(5) - 1) / 2, c1 = bb - gr * (bb - a), c2 = a + gr * (bb - a), f1 = f(c1), f2 = f(c2);
    for (let i = 0; i < 120; i++) { if (f1 > f2) { bb = c2; c2 = c1; f2 = f1; c1 = bb - gr * (bb - a); f1 = f(c1); } else { a = c1; c1 = c2; f1 = f2; c2 = a + gr * (bb - a); f2 = f(c2); } }
    let best = fit(Math.exp((a + bb) / 2)); const f0 = fit(0); if (f0 && f0.reml > best.reml) best = f0;
    const s2e = best.s2, s2u = best.gam * best.s2, z = 1.959963984540054;
    // varyans bileşenleri SE (sayısal Hessian, (σe², σu²) ölçeğinde)
    const remlAt = (se2, su2) => { if (se2 <= 0 || su2 < 0) return -Infinity; const r = fit(su2 / se2); if (!r) return -Infinity; const logdetV = n * Math.log(se2) + idx.reduce((s, ix) => s + Math.log(1 + su2 / se2 * ix.length), 0); let rVr = 0; idx.forEach(ix => { const m = ix.length, k = (su2 / se2) / (1 + su2 / se2 * m); let sr = 0, ss = 0; ix.forEach(i => { const rr = y[i] - X[i].reduce((s, v, j) => s + v * r.b[j], 0); sr += rr; ss += rr * rr; }); rVr += (ss - k * sr * sr) / se2; }); return -0.5 * (logdetV + Math.log(LA.det(LA.inv(r.Ai))) - p * Math.log(se2) + rVr + (n - p) * Math.log(2 * Math.PI)); };
    const th = [s2e, Math.max(s2u, 1e-8)], hh = th.map(v => Math.max(1e-6, v * 1e-4)), Hm = [[0, 0], [0, 0]];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const e = (di, dj) => { const t = th.slice(); t[i] += di; t[j] += dj; return remlAt(t[0], t[1]); }; Hm[i][j] = (e(hh[i], hh[j]) - e(hh[i], -hh[j]) - e(-hh[i], hh[j]) + e(-hh[i], -hh[j])) / (4 * hh[i] * hh[j]); }
    const Ci = LA.inv(Hm.map(r => r.map(v => -v)));
    const coefs = best.b.map((v, j) => { const se = Math.sqrt(best.Ai[j][j] * s2e), zz = v / se; return { name: j ? names[j - 1] : '(Sabit)', b: v, se, z: zz, p: 2 * (1 - pnorm(Math.abs(zz))), lo: v - z * se, hi: v + z * se }; });
    const m2 = -2 * best.reml, k = p + 2;
    return { coefs, s2e, s2u, seE: Ci ? Math.sqrt(Math.max(0, Ci[0][0])) : NaN, seU: Ci ? Math.sqrt(Math.max(0, Ci[1][1])) : NaN, icc: s2u / (s2u + s2e), m2, aic: m2 + 4, bic: m2 + 2 * Math.log(n - p), G: G.length, n, p,
      /* 28.12.2026 Satterthwaite: parametreler (σ², θ), σu² = θ²σ² (stats12.js) */
      sat: () => ST.satter([s2e, Math.sqrt(best.gam)], q => -2 * remlAt(q[0], q[1] * q[1] * q[0]), q => fit(q[1] * q[1]).Ai.map(r => Array.from(r, v => v * q[0])), best.b) };
  }

  /* ---------- eğri tahmini ---------- */
  const CURVES = {
    linear: { nm: 'Doğrusal', eq: 'b0 + b1·x', tx: x => [x], ty: y => y, back: c => c },
    log: { nm: 'Logaritmik', eq: 'b0 + b1·ln(x)', ok: x => x > 0, tx: x => [Math.log(x)], ty: y => y, back: c => c },
    inverse: { nm: 'Ters', eq: 'b0 + b1/x', ok: x => x !== 0, tx: x => [1 / x], ty: y => y, back: c => c },
    quad: { nm: 'Karesel', eq: 'b0 + b1·x + b2·x²', tx: x => [x, x * x], ty: y => y, back: c => c },
    cubic: { nm: 'Kübik', eq: 'b0 + b1·x + b2·x² + b3·x³', tx: x => [x, x * x, x * x * x], ty: y => y, back: c => c },
    power: { nm: 'Üssel (power)', eq: 'b0·x^b1', ok: (x, y) => x > 0 && y > 0, tx: x => [Math.log(x)], ty: Math.log, back: c => [Math.exp(c[0]), c[1]] },
    compound: { nm: 'Bileşik', eq: 'b0·b1^x', ok: (x, y) => y > 0, tx: x => [x], ty: Math.log, back: c => [Math.exp(c[0]), Math.exp(c[1])] },
    S: { nm: 'S', eq: 'e^(b0 + b1/x)', ok: (x, y) => x !== 0 && y > 0, tx: x => [1 / x], ty: Math.log, back: c => c },
    growth: { nm: 'Büyüme', eq: 'e^(b0 + b1·x)', ok: (x, y) => y > 0, tx: x => [x], ty: Math.log, back: c => c },
    exp: { nm: 'Üstel', eq: 'b0·e^(b1·x)', ok: (x, y) => y > 0, tx: x => [x], ty: Math.log, back: c => [Math.exp(c[0]), c[1]] }
  };
  const curvePred = (key, b, x) => ({ linear: () => b[0] + b[1] * x, log: () => b[0] + b[1] * Math.log(x), inverse: () => b[0] + b[1] / x, quad: () => b[0] + b[1] * x + b[2] * x * x, cubic: () => b[0] + b[1] * x + b[2] * x * x + b[3] * x ** 3, power: () => b[0] * Math.pow(x, b[1]), compound: () => b[0] * Math.pow(b[1], x), S: () => Math.exp(b[0] + b[1] / x), growth: () => Math.exp(b[0] + b[1] * x), exp: () => b[0] * Math.exp(b[1] * x) })[key]();
  function curveFit(key, x, y) {
    const C = CURVES[key], ok = x.map((v, i) => !C.ok || C.ok(v, y[i])); const xs = x.filter((_, i) => ok[i]), ys = y.filter((_, i) => ok[i]); if (xs.length < 4) return null;
    const m = ST.linreg(ys.map(C.ty), xs.map(C.tx), C.tx(1).map((_, j) => 'b' + (j + 1))); if (!m) return null;
    return { key, nm: C.nm, eq: C.eq, r2: m.r2, F: m.F, df1: m.k, df2: m.dfe, p: m.pF, b: C.back(m.coefs.map(c => c.b)), n: xs.length, excluded: x.length - xs.length };
  }

  /* ---------- 2SLS ---------- */
  function tsls(y, X, Z, names) { // X: açıklayıcılar (iç+dış), Z: araçlar (dışsallar dahil)
    const n = y.length, Xc = X.map(r => Float64Array.from([1, ...r])), Zc = Z.map(r => Float64Array.from([1, ...r]));
    const ZtZi = LA.inv(LA.crossp(Zc, Zc)); if (!ZtZi) return null; const Pz = LA.mul(LA.mul(Zc, ZtZi), LA.T(Zc)); const Xh = LA.mul(Pz, Xc);
    const A = LA.inv(LA.crossp(Xh, Xc)); if (!A) return null; const b = LA.mul(A, LA.crossp(Xh, y.map(v => [v]))).map(r => r[0]);
    const res = y.map((v, i) => v - Xc[i].reduce((s, x, j) => s + x * b[j], 0)), p = Xc[0].length, dfe = n - p, sse = res.reduce((s, v) => s + v * v, 0), mse = sse / dfe, XhXhi = LA.inv(LA.crossp(Xh, Xh));
    const ym = mean(y), sst = y.reduce((s, v) => s + sq(v - ym), 0), r2 = 1 - sse / sst;
    const fit = Xh.map(r => r.reduce((s, x, j) => s + x * b[j], 0)), ssr = fit.reduce((s, v) => s + sq(v - mean(fit)), 0);
    return { b, r2, adj: 1 - (1 - r2) * (n - 1) / dfe, see: Math.sqrt(mse), sse, sst, ssr, dfe, k: p - 1, n, coefs: b.map((v, j) => { const se = Math.sqrt(XhXhi[j][j] * mse), t = v / se; return { name: j ? names[j - 1] : '(Sabit)', b: v, se, t, p: 2 * (1 - pt(Math.abs(t), dfe)) }; }) };
  }
  /* ---------- ağırlıklı tahmin (WLS, güç araması) ---------- */
  function wlsFit(y, Xp, w, names) {
    const n = y.length, X = Xp.map(r => Float64Array.from([1, ...r])), p = X[0].length, sw = w.map(Math.sqrt);
    const Xw = X.map((r, i) => r.map(v => v * sw[i])), yw = y.map((v, i) => [v * sw[i]]), f = ST.ols(Xw, yw); if (!f) return null;
    const sse = f.E[0][0], dfe = n - p, mse = sse / dfe, s2ml = sse / n; const ll = -0.5 * (n * Math.log(2 * Math.PI * s2ml) - w.reduce((s, v) => s + Math.log(v), 0) + n);
    const ybw = y.reduce((s, v, i) => s + w[i] * v, 0) / w.reduce((a, b) => a + b, 0), sst = y.reduce((s, v, i) => s + w[i] * sq(v - ybw), 0), r2 = 1 - sse / sst, k = p - 1, F = ((sst - sse) / k) / mse;
    return { ll, r2, adj: 1 - (1 - r2) * (n - 1) / dfe, see: Math.sqrt(mse), F, df1: k, df2: dfe, pF: pfUpper(F, k, dfe), sse, sst, coefs: f.B.map((r, j) => { const se = Math.sqrt(f.XtXi[j][j] * mse), t = r[0] / se; return { name: j ? names[j - 1] : '(Sabit)', b: r[0], se, t, p: 2 * (1 - pt(Math.abs(t), dfe)) }; }) };
  }
  /* ---------- doğrusal olmayan regresyon (Levenberg-Marquardt) ---------- */
  function nlr(fn, P0, n, y) { // fn(params, i) → tahmin
    let P = P0.slice(), k = P.length, lam = 1e-3, hist = []; const res = Q => y.map((v, i) => v - fn(Q, i)), ss = r => r.reduce((s, v) => s + v * v, 0);
    let r = res(P), S = ss(r); hist.push({ it: 0, S, P: P.slice() });
    const jac = Q => { const J = Array.from({ length: n }, () => new Float64Array(k)); Q.forEach((q, j) => { const h = 1e-6 * Math.max(1, Math.abs(q)); const Qp = Q.slice(); Qp[j] += h; const Qm = Q.slice(); Qm[j] -= h; for (let i = 0; i < n; i++) J[i][j] = (fn(Qp, i) - fn(Qm, i)) / (2 * h); }); return J; };
    for (let it = 1; it <= 200; it++) { const J = jac(P), JtJ = LA.crossp(J, J), g = LA.crossp(J, r.map(v => [v])).map(x => x[0]); let improved = false;
      for (let tr = 0; tr < 20; tr++) { const A = JtJ.map((row, a) => row.map((v, b) => a === b ? v * (1 + lam) : v)), Ai = LA.inv(A); if (!Ai) { lam *= 10; continue; } const d = Ai.map(row => row.reduce((s, v, j) => s + v * g[j], 0)), Pn = P.map((v, j) => v + d[j]), rn = res(Pn), Sn = ss(rn); if (isFinite(Sn) && Sn < S) { const rel = (S - Sn) / S; P = Pn; r = rn; S = Sn; lam = Math.max(lam / 10, 1e-12); improved = true; hist.push({ it, S, P: P.slice() }); if (rel < 1e-10) it = 999; break; } lam *= 10; }
      if (!improved) break; }
    const J = jac(P), C = LA.inv(LA.crossp(J, J)), dfe = n - k, mse = S / dfe, tc = qt(.975, dfe), ym = mean(y), sst = y.reduce((s, v) => s + sq(v - ym), 0), unc = y.reduce((s, v) => s + v * v, 0);
    const se = P.map((_, j) => C ? Math.sqrt(C[j][j] * mse) : NaN), corr = C ? C.map((row, a) => row.map((v, b) => v / Math.sqrt(C[a][a] * C[b][b]))) : null;
    return { P, se, lo: P.map((v, j) => v - tc * se[j]), hi: P.map((v, j) => v + tc * se[j]), S, dfe, mse, r2: 1 - S / sst, sst, unc, hist, corr, fit: y.map((_, i) => fn(P, i)) };
  }
  return { pnct, pncf, power, qF, solveN, km, survTests, cox, glmFit, LINK, mixedRI, CURVES, curveFit, curvePred, tsls, wlsFit, nlr };
})());
