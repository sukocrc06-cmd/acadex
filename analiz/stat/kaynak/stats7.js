/* ===== Acadex Stat — Faz 7 istatistik çekirdeği (16.12.2026) =====
   ROC (AUC, DeLong SH, sıfır hipotezi SH'si), Cohen kappa (ASE1/ASE0), risk tahmini (OR, RR),
   Cochran-Mantel-Haenszel + Breslow-Day (Tarone), ICC (McGraw & Wong 1996), yaşam tablosu (aktüeryal),
   ek post hoc (LSD, Šidák, Scheffé, Dunnett), ileri/geri seçim, iki iç faktörlü tekrarlı ölçüm,
   bootstrap (yüzdelik + BCa), medyan testi, işaret testi, Jonckheere-Terpstra, iki örneklem K-S, Moses,
   klasik mevsimsel ayrıştırma. Referans: tests/analiz-stat.js (E) SciPy/statsmodels/pingouin değerleri. */
Object.assign(ST, (() => {
  'use strict';
  const { pnorm, qnorm, pt, qt, pchisqUpper, pfUpper, mean, variance, sum, lgamma } = ST;
  const sq = x => x * x;
  const lchoose = (n, k) => k < 0 || k > n ? -Infinity : lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);

  /* ---------- ROC ---------- */
  function roc(pos, neg) { // pos: pozitif sınıfın test değerleri, neg: negatif; büyük değer = pozitif
    const m = pos.length, n = neg.length; if (!m || !n) return null;
    const V10 = new Float64Array(m), V01 = new Float64Array(n);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const s = pos[i] > neg[j] ? 1 : pos[i] === neg[j] ? .5 : 0; V10[i] += s; V01[j] += s; }
    let A = 0; for (let i = 0; i < m; i++) { V10[i] /= n; A += V10[i]; } A /= m; for (let j = 0; j < n; j++) V01[j] /= m;
    const s10 = variance(Array.from(V10)), s01 = variance(Array.from(V01)), se = Math.sqrt(s10 / m + s01 / n);
    const se0 = Math.sqrt((m + n + 1) / (12 * m * n)), z = (A - .5) / se0, p = 2 * (1 - pnorm(Math.abs(z)));
    const all = [...new Set(pos.concat(neg))].sort((a, b) => a - b), cuts = [all[0] - 1];
    for (let i = 0; i + 1 < all.length; i++) cuts.push((all[i] + all[i + 1]) / 2); cuts.push(all[all.length - 1] + 1);
    const pts = cuts.map(c => ({ c, sens: pos.filter(x => x >= c).length / m, fpr: neg.filter(x => x >= c).length / n }));
    let best = pts[0]; pts.forEach(q => { if (q.sens - q.fpr > best.sens - best.fpr) best = q; });
    return { auc: A, se, se0, z, p, lo: A - 1.959963984540054 * se, hi: A + 1.959963984540054 * se, pts, best, m, n };
  }

  /* ---------- Cohen kappa ---------- */
  function kappa(T) { // kare tablo
    const k = T.length, N = sum(T.map(r => sum(r))); if (!N || T.some(r => r.length !== k)) return null;
    const P = T.map(r => r.map(x => x / N)), pr = P.map(r => sum(r)), pc = P[0].map((_, j) => sum(P.map(r => r[j])));
    const po = sum(P.map((r, i) => r[i])), pe = sum(pr.map((x, i) => x * pc[i])); if (pe >= 1) return null;
    const K = (po - pe) / (1 - pe);
    let a = 0, b = 0; for (let i = 0; i < k; i++) { a += P[i][i] * sq(1 - (pr[i] + pc[i]) * (1 - K)); for (let j = 0; j < k; j++) if (i !== j) b += P[i][j] * sq(pc[i] + pr[j]); }
    const ase1 = Math.sqrt(Math.max(0, a + sq(1 - K) * b - sq(K - pe * (1 - K))) / N) / (1 - pe);
    const ase0 = Math.sqrt(Math.max(0, pe + pe * pe - sum(pr.map((x, i) => x * pc[i] * (x + pc[i]))))) / ((1 - pe) * Math.sqrt(N));
    const z = K / ase0; return { k: K, ase1, ase0, z, p: 2 * (1 - pnorm(Math.abs(z))), po, pe, N };
  }

  /* ---------- risk tahmini (2×2) ---------- */
  function risk(T) {
    const [[a, b], [c, d]] = T, z = 1.959963984540054, out = {};
    if (a && b && c && d) { const or = a * d / (b * c), s = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d); out.or = { v: or, lo: Math.exp(Math.log(or) - z * s), hi: Math.exp(Math.log(or) + z * s) }; }
    const rr = (x, y, u, w) => { if (!x || !u) return null; const v = (x / (x + y)) / (u / (u + w)), s = Math.sqrt(y / (x * (x + y)) + w / (u * (u + w))); return { v, lo: Math.exp(Math.log(v) - z * s), hi: Math.exp(Math.log(v) + z * s) }; };
    out.rr1 = rr(a, b, c, d); out.rr2 = rr(b, a, d, c); out.N = a + b + c + d; return out;
  }

  /* ---------- Cochran-Mantel-Haenszel (2×2×K) ---------- */
  function cmh(tabs) { // tabs: [[[a,b],[c,d]], ...]
    const L = tabs.filter(t => sum(t.flat()) > 1); if (!L.length) return null;
    let sA = 0, sE = 0, sV = 0, R = 0, Sn = 0, Pr = 0, PSQR = 0, Qs = 0;
    L.forEach(t => { const [[a, b], [c, d]] = t, n = a + b + c + d, r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
      sA += a; sE += r1 * c1 / n; sV += r1 * r2 * c1 * c2 / (n * n * (n - 1));
      const Rk = a * d / n, Sk = b * c / n, Pk = (a + d) / n, Qk = (b + c) / n; R += Rk; Sn += Sk; Pr += Pk * Rk; PSQR += Pk * Sk + Qk * Rk; Qs += Qk * Sk; });
    const vCoch = L.reduce((s, t) => { const [[a, b], [c, d]] = t, n = a + b + c + d; return s + (a + b) * (c + d) * (a + c) * (b + d) / (n * n * n); }, 0);
    const cochran = sq(sA - sE) / vCoch, mh = sq(Math.abs(sA - sE) - .5) / sV;
    const or = R / Sn, varLog = Pr / (2 * R * R) + PSQR / (2 * R * Sn) + Qs / (2 * Sn * Sn), se = Math.sqrt(varLog), z = 1.959963984540054;
    // Breslow-Day: her katmanda ortak OR altında beklenen a
    let bd = 0, tar = 0, tarV = 0, bdOk = true;
    L.forEach(t => { const [[a, b], [c, d]] = t, r1 = a + b, r2 = c + d, c1 = a + c, lo = Math.max(0, c1 - r2), hi = Math.min(r1, c1);
      // (A)(r2-c1+A) = or (r1-A)(c1-A) çöz
      const qa = 1 - or, qb = r2 - c1 + or * (r1 + c1), qc = -or * r1 * c1; let A;
      if (Math.abs(qa) < 1e-12) A = -qc / qb; else { const disc = Math.sqrt(qb * qb - 4 * qa * qc); const r1_ = (-qb + disc) / (2 * qa), r2_ = (-qb - disc) / (2 * qa); A = r1_ >= lo - 1e-9 && r1_ <= hi + 1e-9 ? r1_ : r2_; }
      const B = r1 - A, C = c1 - A, D = r2 - C, v = 1 / (1 / A + 1 / B + 1 / C + 1 / D); if (!(v > 0)) { bdOk = false; return; }
      bd += sq(a - A) / v; tar += a - A; tarV += v; });
    const bdTar = bdOk ? bd - sq(tar) / tarV : NaN, dfBD = L.length - 1;
    return { K: L.length, cochran, pCochran: pchisqUpper(cochran, 1), mh, pMH: pchisqUpper(mh, 1), or, lnOr: Math.log(or), seLn: se, lo: Math.exp(Math.log(or) - z * se), hi: Math.exp(Math.log(or) + z * se), pOr: 2 * (1 - pnorm(Math.abs(Math.log(or) / se))),
      bd: bdOk ? bd : NaN, pBD: bdOk && dfBD > 0 ? pchisqUpper(bd, dfBD) : NaN, bdTar, pBDTar: bdOk && dfBD > 0 ? pchisqUpper(bdTar, dfBD) : NaN, dfBD };
  }

  /* ---------- ICC (McGraw & Wong 1996; SPSS RELIABILITY /ICC) ---------- */
  function icc(M, model = 'mixed', type = 'consistency', alpha = .05, test = 0) { // M: n × k tam satırlar
    const n = M.length, k = M[0].length, g = mean(M.flat()), rm = M.map(r => mean(r)), cm = M[0].map((_, j) => mean(M.map(r => r[j])));
    const SSR = k * sum(rm.map(x => sq(x - g))), SSC = n * sum(cm.map(x => sq(x - g))), SST = sum(M.flat().map(x => sq(x - g))), SSW = SST - SSR, SSE = SST - SSR - SSC;
    const MSR = SSR / (n - 1), MSC = SSC / (k - 1), MSW = SSW / (n * (k - 1)), MSE = SSE / ((n - 1) * (k - 1));
    const qF = ST.qF, u = 1 - alpha / 2, res = {};
    const conv = (FL, FU) => ({ s: [(FL - 1) / (FL + k - 1), (FU - 1) / (FU + k - 1)], a: [1 - 1 / FL, 1 - 1 / FU] });
    if (model === 'oneway') {
      const F0 = MSR / MSW, d1 = n - 1, d2 = n * (k - 1), FL = F0 / qF(u, d1, d2), FU = F0 * qF(u, d2, d1), c = conv(FL, FU);
      res.single = { v: (MSR - MSW) / (MSR + (k - 1) * MSW), ci: c.s }; res.avg = { v: (MSR - MSW) / MSR, ci: c.a };
      const Fs = MSR / MSW * (1 - test) / (1 + (k - 1) * test), Fa = MSR / MSW * (1 - test);
      res.single.F = Fs; res.single.df1 = d1; res.single.df2 = d2; res.single.p = pfUpper(Fs, d1, d2); res.avg.F = Fa; res.avg.df1 = d1; res.avg.df2 = d2; res.avg.p = pfUpper(Fa, d1, d2);
    } else if (type === 'consistency') {
      const F0 = MSR / MSE, d1 = n - 1, d2 = (n - 1) * (k - 1), FL = F0 / qF(u, d1, d2), FU = F0 * qF(u, d2, d1), c = conv(FL, FU);
      res.single = { v: (MSR - MSE) / (MSR + (k - 1) * MSE), ci: c.s, F: F0, df1: d1, df2: d2, p: pfUpper(F0, d1, d2) };
      res.avg = { v: (MSR - MSE) / MSR, ci: c.a, F: F0, df1: d1, df2: d2, p: pfUpper(F0, d1, d2) };
    } else { // mutlak uyum, iki yönlü
      const rho = (MSR - MSE) / (MSR + (k - 1) * MSE + k * (MSC - MSE) / n);
      const a = k * rho / (n * (1 - rho)), b = 1 + k * rho * (n - 1) / (n * (1 - rho)), v = sq(a * MSC + b * MSE) / (sq(a * MSC) / (k - 1) + sq(b * MSE) / ((n - 1) * (k - 1)));
      const Fs = qF(u, n - 1, v), Fu = qF(u, v, n - 1);
      const lo = n * (MSR - Fs * MSE) / (Fs * (k * MSC + (k * n - k - n) * MSE) + n * MSR), hi = n * (Fu * MSR - MSE) / (k * MSC + (k * n - k - n) * MSE + n * Fu * MSR);
      const F0 = MSR / MSE, d1 = n - 1, d2 = (n - 1) * (k - 1);
      res.single = { v: rho, ci: [lo, hi], F: F0, df1: d1, df2: d2, p: pfUpper(F0, d1, d2) };
      res.avg = { v: (MSR - MSE) / (MSR + (MSC - MSE) / n), ci: [lo * k / (1 + lo * (k - 1)), hi * k / (1 + hi * (k - 1))], F: F0, df1: d1, df2: d2, p: pfUpper(F0, d1, d2) };
    }
    return Object.assign(res, { n, k, MSR, MSC, MSW, MSE });
  }

  /* ---------- yaşam tablosu (aktüeryal) ---------- */
  function lifeTable(time, event, width, maxT) {
    const n0 = time.length, top = maxT || Math.max(...time), K = Math.max(1, Math.ceil((top + 1e-12) / width)), rows = [];
    let entering = n0, S = 1, varSum = 0, med = null;
    for (let i = 0; i < K && entering > 0; i++) {
      const a = i * width, b = (i + 1) * width, last = i === K - 1;
      const inI = time.map((t, j) => j).filter(j => time[j] >= a && (last ? time[j] <= b : time[j] < b));
      const d = inI.filter(j => event[j]).length, w = inI.length - d, exp = entering - w / 2, q = exp > 0 ? d / exp : 0, p = 1 - q;
      const Sstart = S; S = S * p; if (exp > 0 && p > 0) varSum += q / (exp * p);
      const se = S * Math.sqrt(varSum), dens = (Sstart - S) / width, hz = exp - d / 2 > 0 ? d / (width * (exp - d / 2)) : 0;
      if (med === null && S <= .5 && Sstart > .5) med = a + width * (Sstart - .5) / (Sstart - S);
      rows.push({ a, entering, w, exp, d, q, p, S, se, dens, hz }); entering -= inI.length;
    }
    return { rows, median: med };
  }

  /* ---------- ek post hoc ---------- */
  function cDunnett(b, nu) { // iki yönlü: P(max|T_i| ≤ c) için
    const sig = b.map(x => Math.sqrt(1 - x * x)), Y = 80, ys = [], wy = [];
    for (let i = 0; i <= Y; i++) { const y = -7 + 14 * i / Y; ys.push(y); wy.push((i === 0 || i === Y ? 1 : i % 2 ? 4 : 2) * (14 / Y) / 3 * Math.exp(-y * y / 2) / Math.sqrt(2 * Math.PI)); }
    const inner = cs => { let P = 0; for (let i = 0; i <= Y; i++) { let pr = 1; for (let j = 0; j < b.length; j++) pr *= pnorm((cs - b[j] * ys[i]) / sig[j]) - pnorm((-cs - b[j] * ys[i]) / sig[j]); P += wy[i] * pr; } return P; };
    if (!isFinite(nu) || nu > 2000) return c => inner(c);
    // s = chi_nu / sqrt(nu) yoğunluğu üzerinde Gauss-Laguerre yerine sıkı Simpson
    const S = 120, lo = Math.max(1e-4, 1 - 6 / Math.sqrt(2 * nu)), hi = 1 + 7 / Math.sqrt(2 * nu), h = (hi - lo) / S, ss = [], ws = [];
    const lf = (nu / 2) * Math.log(nu / 2) - lgamma(nu / 2) + Math.log(2);
    for (let i = 0; i <= S; i++) { const s = lo + h * i; ss.push(s); ws.push((i === 0 || i === S ? 1 : i % 2 ? 4 : 2) * h / 3 * Math.exp(lf + (nu - 1) * Math.log(s) - nu * s * s / 2)); }
    const tot = ws.reduce((a, v) => a + v, 0);
    return c => { let P = 0; for (let i = 0; i <= S; i++) P += ws[i] * inner(c * ss[i]); return P / tot; };
  }
  function postHoc2(groups, method, alpha = .05, ctrl = 'last') {
    const k = groups.length, n = groups.map(g => g.length), m = groups.map(mean), a = ST.anova1(groups), out = [], mPairs = k * (k - 1) / 2;
    if (method === 'dunnett') {
      const c0 = ctrl === 'first' ? 0 : k - 1, others = [...Array(k).keys()].filter(i => i !== c0), b = others.map(i => Math.sqrt(n[i] / (n[i] + n[c0]))), P = cDunnett(b, a.dfw);
      let lo = 0, hi = 10; for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (P(mid) < 1 - alpha) lo = mid; else hi = mid; } const crit = (lo + hi) / 2;
      others.forEach(i => { const d = m[i] - m[c0], se = Math.sqrt(a.msw * (1 / n[i] + 1 / n[c0])), t = Math.abs(d / se); out.push({ i, j: c0, d, se, p: Math.max(0, Math.min(1, 1 - P(t))), lo: d - crit * se, hi: d + crit * se }); });
      return out;
    }
    const scheffeC = method === 'scheffe' ? Math.sqrt((k - 1) * ST.qF(1 - alpha, k - 1, a.dfw)) : 0;
    const tLSD = qt(1 - alpha / 2, a.dfw), tSid = qt(1 - (1 - Math.pow(1 - alpha, 1 / mPairs)) / 2, a.dfw);
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { if (i === j) continue;
      const d = m[i] - m[j], se = Math.sqrt(a.msw * (1 / n[i] + 1 / n[j])), t = d / se, pl = 2 * (1 - pt(Math.abs(t), a.dfw)); let p, c;
      if (method === 'lsd') { p = pl; c = tLSD; } else if (method === 'sidak') { p = 1 - Math.pow(1 - pl, mPairs); c = tSid; } else { p = pfUpper(t * t / (k - 1), k - 1, a.dfw); c = scheffeC; }
      out.push({ i, j, d, se, p: Math.max(0, Math.min(1, p)), lo: d - c * se, hi: d + c * se }); }
    return out;
  }
  const PH_AD = { lsd: 'LSD', sidak: 'Šidák', scheffe: 'Scheffé', dunnett: 'Dunnett (iki yönlü)' };
  const _ph = ST.postHoc;
  function postHoc(groups, method, alpha, ctrl) { return PH_AD[method] ? postHoc2(groups, method, alpha, ctrl || ST._phCtrl || 'last') : _ph(groups, method, alpha); }

  /* ---------- ileri / geri seçim (doğrusal regresyon) ---------- */
  function secim(y, Xall, names, mode, pin = .05, pout = .10) {
    if (mode === 'stepwise') return ST.stepwise(y, Xall, names, pin, pout);
    const fit = cols => ST.linreg(y, Xall.map(r => cols.map(c => r[c])), cols.map(c => names[c]));
    const steps = []; let cur;
    if (mode === 'forward') { cur = []; for (let g = 0; g < names.length; g++) { let best = null; for (let j = 0; j < names.length; j++) { if (cur.includes(j)) continue; const m = fit([...cur, j]); if (!m) continue; const c = m.coefs[m.coefs.length - 1]; if (c.p < pin && (!best || c.p < best.p)) best = { j, p: c.p }; } if (!best) break; cur.push(best.j); steps.push({ add: names[best.j], vars: cur.slice() }); } }
    else { cur = names.map((_, j) => j); steps.push({ add: names.join(', '), vars: cur.slice() }); for (let g = 0; g < names.length; g++) { const m = fit(cur); if (!m) break; const w = m.coefs.slice(1).map((c, i) => ({ i, p: c.p })).sort((p, q) => q.p - p.p)[0]; if (!w || w.p < pout || cur.length <= 1) break; const rem = cur.splice(w.i, 1)[0]; steps.push({ remove: names[rem], vars: cur.slice() }); } }
    return steps;
  }

  /* ---------- iki iç faktörlü tekrarlı ölçüm ---------- */
  function polyOrtho(L) { // ortonormal polinom karşıtlıkları (L-1) × L
    const x = [...Array(L).keys()].map(i => i - (L - 1) / 2), P = [x.map(() => 1)];
    for (let d = 1; d < L; d++) { let v = x.map(t => Math.pow(t, d)); P.forEach(q => { const c = sum(v.map((a, i) => a * q[i])) / sum(q.map(a => a * a)); v = v.map((a, i) => a - c * q[i]); }); P.push(v); }
    return P.slice(1).map(v => { const s = Math.sqrt(sum(v.map(a => a * a))); return v.map(a => a / s); });
  }
  function kron(A, B) { const R = []; A.forEach(a => B.forEach(b => { const r = []; a.forEach(x => b.forEach(y => r.push(x * y))); R.push(r); })); return R; }
  function rm2(Y, a, b) { // Y: n × (a·b), sıra: A1B1, A1B2, …
    const n = Y.length, one = L => [new Array(L).fill(1 / Math.sqrt(L))], CA = kron(polyOrtho(a), one(b)), CB = kron(one(a), polyOrtho(b)), CAB = kron(polyOrtho(a), polyOrtho(b));
    const effect = (C, ad) => {
      const Z = Y.map(r => C.map(c => sum(c.map((w, j) => w * r[j])))), df = C.length, zm = C.map((_, q) => mean(Z.map(r => r[q])));
      const Sm = C.map((_, p) => C.map((__, q) => sum(Z.map(r => (r[p] - zm[p]) * (r[q] - zm[q]))) / (n - 1)));
      const SS = n * sum(zm.map(x => x * x)), SSe = (n - 1) * sum(Sm.map((r, i) => r[i])), tr = sum(Sm.map((r, i) => r[i])), tr2 = sum(Sm.map(r => sum(r.map(x => x * x))));
      const gg = df > 1 ? Math.min(1, tr * tr / (df * tr2)) : 1, hf = df > 1 ? Math.min(1, (n * df * gg - 2) / (df * (n - 1 - df * gg))) : 1, lb = 1 / df;
      const F = (SS / df) / (SSe / (df * (n - 1)));
      let mau = null; if (df > 1) { const det = LA.det ? LA.det(Sm) : null; if (det !== null && det > 0) { const W = det / Math.pow(tr / df, df), f = 1 - (2 * df * df + df + 2) / (6 * df * (n - 1)), chi = -(n - 1) * f * Math.log(W), dfm = df * (df + 1) / 2 - 1; mau = { W, chi, df: dfm, p: pchisqUpper(chi, dfm) }; } }
      const row = e => ({ e, df: df * e, dfe: df * (n - 1) * e, p: pfUpper(F, df * e, df * (n - 1) * e) });
      return { ad, SS, SSe, df, dfe: df * (n - 1), F, eta: SS / (SS + SSe), gg, hf, lb, mau, kos: { sph: row(1), gg: row(gg), hf: row(hf), lb: row(lb) } };
    };
    return [effect(CA, 'A'), effect(CB, 'B'), effect(CAB, 'A×B')];
  }

  /* ---------- bootstrap ---------- */
  function bootstrap(n, stat, B = 1000, seed = 2000000, jack = true) { // stat(idx) → sayı ya da dizi
    const r = ST.rng(seed), th = [].concat(stat([...Array(n).keys()])), K = th.length, dist = th.map(() => []);
    for (let b = 0; b < B; b++) { const idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = Math.floor(r() * n); const v = [].concat(stat(idx)); v.forEach((x, j) => { if (isFinite(x)) dist[j].push(x); }); }
    let J = null; if (jack && n <= 3000) { J = th.map(() => []); for (let i = 0; i < n; i++) { const idx = []; for (let j = 0; j < n; j++) if (j !== i) idx.push(j); [].concat(stat(idx)).forEach((x, j) => J[j].push(x)); } }
    return th.map((t, j) => { const d = dist[j].sort((a, b) => a - b), Bv = d.length, m = mean(d), sd = Math.sqrt(variance(d)), q = p => d[Math.min(Bv - 1, Math.max(0, Math.round(p * (Bv - 1))))];
      let bca = null; if (J) { const z0 = qnorm(Math.max(1e-6, Math.min(1 - 1e-6, (d.filter(x => x < t).length + .5 * d.filter(x => x === t).length) / Bv))), jm = mean(J[j]), num = sum(J[j].map(x => Math.pow(jm - x, 3))), den = 6 * Math.pow(sum(J[j].map(x => sq(jm - x))), 1.5), acc = den ? num / den : 0;
        const adj = z => pnorm(z0 + (z0 + z) / (1 - acc * (z0 + z))); bca = [q(adj(-1.959963984540054)), q(adj(1.959963984540054))]; }
      return { t, bias: m - t, se: sd, lo: q(.025), hi: q(.975), bca, B: Bv }; });
  }

  /* ---------- parametrik olmayan ek testler ---------- */
  function medianTest(groups) {
    const all = Array.from(ST.sortNum(groups.flat())), med = ST.median(all), up = groups.map(g => g.filter(x => x > med).length), dn = groups.map((g, i) => g.length - up[i]);
    const T = [up, dn], X = ST.chiSquareTests(T.map(r => r.slice()), null, null);
    return { med, up, dn, N: all.length, chi: X.chi, df: X.df, p: X.pChi, yates: groups.length === 2 ? X.yates : null, pYates: groups.length === 2 ? X.pYates : null, fisher: groups.length === 2 ? X.fisher2 : null };
  }
  function signTest(a, b) {
    let pos = 0, neg = 0, tie = 0; a.forEach((x, i) => { const d = b[i] - x; if (d > 0) pos++; else if (d < 0) neg++; else tie++; });
    const n = pos + neg, k = Math.min(pos, neg); let pEx = null, z = null, p;
    if (n <= 25) { let s = 0; for (let i = 0; i <= k; i++) s += Math.exp(lchoose(n, i) - n * Math.LN2); pEx = Math.min(1, 2 * s); p = pEx; }
    else { z = (Math.max(pos, neg) - .5 - n / 2) / (.5 * Math.sqrt(n)); z = -Math.abs(z); p = 2 * pnorm(z); }
    return { pos, neg, tie, n, z, pEx, p };
  }
  function jonckheere(groups) {
    const k = groups.length, n = groups.map(g => g.length), N = sum(n); let J = 0;
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) for (const x of groups[i]) for (const y of groups[j]) J += y > x ? 1 : y === x ? .5 : 0;
    const all = groups.flat(), cnt = new Map(); all.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1)); const t = [...cnt.values()];
    const EJ = (N * N - sum(n.map(x => x * x))) / 4;
    const V = (N * (N - 1) * (2 * N + 5) - sum(n.map(x => x * (x - 1) * (2 * x + 5))) - sum(t.map(x => x * (x - 1) * (2 * x + 5)))) / 72
      + sum(n.map(x => x * (x - 1) * (x - 2))) * sum(t.map(x => x * (x - 1) * (x - 2))) / (36 * N * (N - 1) * (N - 2))
      + sum(n.map(x => x * (x - 1))) * sum(t.map(x => x * (x - 1))) / (8 * N * (N - 1));
    const sd = Math.sqrt(V), z = (J - EJ) / sd; return { J, EJ, sd, z, p: 2 * (1 - pnorm(Math.abs(z))), N, k };
  }
  function ksKolmogorovP(Z) { if (Z < .27) return 1; let s = 0; for (let k = 1; k <= 100; k++) { const t = 2 * Math.pow(-1, k - 1) * Math.exp(-2 * k * k * Z * Z); s += t; if (Math.abs(t) < 1e-12) break; } return Math.max(0, Math.min(1, s)); }
  function ks2(a, b) {
    const x = Array.from(ST.sortNum(a)), y = Array.from(ST.sortNum(b)), n1 = x.length, n2 = y.length, all = x.concat(y).sort((p, q) => p - q); let dPos = 0, dNeg = 0, i = 0, j = 0;
    for (const v of [...new Set(all)]) { while (i < n1 && x[i] <= v) i++; while (j < n2 && y[j] <= v) j++; const d = i / n1 - j / n2; if (d > dPos) dPos = d; if (d < dNeg) dNeg = d; }
    const D = Math.max(dPos, -dNeg), Z = D * Math.sqrt(n1 * n2 / (n1 + n2)); return { D, dPos, dNeg, Z, p: ksKolmogorovP(Z), n1, n2 };
  }
  function moses(ctrl, exp, trimPct = .05) {
    const m = ctrl.length, nE = exp.length, N = m + nE, r = ST.ranks(ctrl.concat(exp)), cr = r.slice(0, m).sort((a, b) => a - b);
    const prob = (s, h) => { const mm = m - 2 * h; if (mm < 2) return NaN; let tot = 0; for (let i = 0; i <= s - mm; i++) tot += Math.exp(lchoose(i + mm - 2, i) + lchoose(nE + 2 * h + 1 - i, nE - i) - lchoose(N, m)); return Math.min(1, tot); };
    const span = Math.round(cr[m - 1] - cr[0] + 1), h = Math.floor(trimPct * m), tr = cr.slice(h, m - h), tspan = Math.round(tr[tr.length - 1] - tr[0] + 1);
    return { span, p: prob(span, 0), h, tspan, pT: prob(tspan, h), m, nE };
  }

  /* ---------- klasik mevsimsel ayrıştırma (SPSS SEASON) ---------- */
  function seasonal(y, p, carp = true, endpoints = true) {
    const n = y.length, ma = new Array(n).fill(null);
    if (p % 2 === 0 && endpoints) { for (let t = p / 2; t < n - p / 2; t++) { let s = .5 * y[t - p / 2] + .5 * y[t + p / 2]; for (let j = t - p / 2 + 1; j < t + p / 2; j++) s += y[j]; ma[t] = s / p; } }
    else { const hh = Math.floor(p / 2); for (let t = hh; t < n - hh; t++) { let s = 0; for (let j = t - hh; j <= t + hh - (p % 2 ? 0 : 1); j++) s += y[j]; ma[t] = s / p; } }
    const ratio = y.map((v, t) => ma[t] === null ? null : carp ? v / ma[t] : v - ma[t]);
    const raw = [...Array(p).keys()].map(s => { const v = ratio.filter((r, t) => r !== null && t % p === s); return v.length ? mean(v) : (carp ? 1 : 0); });
    const adj = carp ? raw.map(v => v * p / sum(raw)) : raw.map(v => v - mean(raw));
    const saf = y.map((_, t) => adj[t % p]), sas = y.map((v, t) => carp ? v / saf[t] : v - saf[t]);
    const stc = sas.map((_, t) => { const lo = Math.max(0, t - 1), hi = Math.min(n - 1, t + 1); return mean(sas.slice(lo, hi + 1)); });
    const err = sas.map((v, t) => carp ? v / stc[t] : v - stc[t]);
    return { ma, ratio, factors: adj, saf, sas, stc, err };
  }

  return { roc, kappa, risk, cmh, icc, lifeTable, postHoc, postHoc2, PH_AD, cDunnett, secim, polyOrtho, rm2, bootstrap, medianTest, signTest, jonckheere, ks2, ksKolmogorovP, moses, seasonal };
})());
