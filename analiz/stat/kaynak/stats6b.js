/* ===== Acadex Stat — Faz 6b: zaman serisi, makine öğrenmesi, eksik veri, ölçekleme, çeşitli ===== */
Object.assign(ST, (() => {
  'use strict';
  const { mean, variance, pnorm, pt, qt, pchisqUpper, rng } = ST;
  const sq = x => x * x;
  /* ---------- zaman serisi ---------- */
  function acf(x, K) { const n = x.length, m = mean(x), c0 = x.reduce((s, v) => s + sq(v - m), 0) / n; const r = []; for (let k = 1; k <= K; k++) { let s = 0; for (let t = k; t < n; t++) s += (x[t] - m) * (x[t - k] - m); r.push(s / n / c0); } return r; }
  function acfTable(x, K) { const n = x.length, r = acf(x, K); let q = 0; return r.map((v, i) => { const k = i + 1, se = Math.sqrt((1 + 2 * r.slice(0, i).reduce((s, a) => s + a * a, 0)) / n); q += n * (n + 2) * v * v / (n - k); return { k, r: v, se, q, p: pchisqUpper(q, k) }; }); }
  function pacf(x, K) { const r = acf(x, K), out = []; let phi = []; for (let k = 1; k <= K; k++) { let num = r[k - 1], den = 1; for (let j = 1; j < k; j++) { num -= phi[j - 1] * r[k - j - 1]; den -= phi[j - 1] * r[j - 1]; } const pkk = num / den; const nphi = phi.map((p, j) => p - pkk * phi[k - j - 2]); nphi.push(pkk); phi = nphi; out.push(pkk); } return out; }
  function nelderMead(f, x0, step = .1, iters = 2000) {
    const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] += step * (Math.abs(p[i]) > .1 ? p[i] : 1); S.push(p); } let F = S.map(f);
    for (let it = 0; it < iters; it++) { const ord = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = ord.map(i => S[i]); F = ord.map(i => F[i]); if (Math.abs(F[n] - F[0]) < 1e-12 * (Math.abs(F[0]) + 1e-12)) break;
      const c = Array.from({ length: n }, (_, j) => S.slice(0, n).reduce((s, p) => s + p[j], 0) / n), xr = c.map((v, j) => v + (v - S[n][j])), fr = f(xr);
      if (fr < F[0]) { const xe = c.map((v, j) => v + 2 * (v - S[n][j])), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
      else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
      else { const xc = c.map((v, j) => v + .5 * (S[n][j] - v)), fc = f(xc); if (fc < F[n]) { S[n] = xc; F[n] = fc; } else { for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + .5 * (v - S[0][j])); F[i] = f(S[i]); } } } }
    return { x: S[0], f: F[0] };
  }
  function expSmooth(y, type, period, h) { // 'simple' | 'holt' | 'winters' (toplamsal)
    const n = y.length, sse = P => { const r = run(P); return r ? r.sse : Infinity; };
    const run = P => { const [a, b = 0, g = 0] = P.map(v => 1 / (1 + Math.exp(-v))); let L = y[0], T = type === 'simple' ? 0 : (n > 1 ? y[1] - y[0] : 0), Sz = []; if (type === 'winters') { const m = period, mu = mean(y.slice(0, m)); for (let i = 0; i < m; i++) Sz.push(y[i] - mu); L = mu; T = n >= 2 * m ? (mean(y.slice(m, 2 * m)) - mu) / m : 0; }
      let s = 0; const fit = []; for (let t = 0; t < n; t++) { const seas = type === 'winters' ? Sz[t % period] : 0, f = L + (type === 'simple' ? 0 : T) + seas; fit.push(f); const e = y[t] - f; if (t > 0 || type !== 'simple') s += e * e; const Ln = a * (y[t] - seas) + (1 - a) * (L + (type === 'simple' ? 0 : T)); if (type !== 'simple') T = b * (Ln - L) + (1 - b) * T; if (type === 'winters') Sz[t % period] = g * (y[t] - Ln) + (1 - g) * seas; L = Ln; }
      const fc = []; for (let k = 1; k <= h; k++) fc.push(L + (type === 'simple' ? 0 : k * T) + (type === 'winters' ? Sz[(n + k - 1) % period] : 0)); return { sse: s, fit, fc, par: { alpha: a, gamma: b, delta: g } }; };
    const k = type === 'simple' ? 1 : type === 'holt' ? 2 : 3, opt = nelderMead(sse, new Array(k).fill(0), 1); const r = run(opt.x); const rmse = Math.sqrt(r.sse / n);
    return Object.assign(r, { rmse, fcLo: r.fc.map((f, i) => f - 1.96 * rmse * Math.sqrt(1 + i * (type === 'simple' ? sq(r.par.alpha) : .5))), fcHi: r.fc.map((f, i) => f + 1.96 * rmse * Math.sqrt(1 + i * (type === 'simple' ? sq(r.par.alpha) : .5))) });
  }
  function arima(y0, p, d, q, h = 6, constant = true) {
    let w = y0.slice(); for (let i = 0; i < d; i++) w = w.slice(1).map((v, t) => v - w[t]); const n = w.length;
    // koşullu kareler toplamı (ortalamadan sapma biçimi: (w-μ) = Σφ(w-μ) + e − Σθ e)
    const css = P => { const mu = constant ? P[0] : 0, ph = P.slice(constant ? 1 : 0, (constant ? 1 : 0) + p), th = P.slice((constant ? 1 : 0) + p); const e = new Array(n).fill(0); let s = 0; for (let t = 0; t < n; t++) { let v = w[t] - mu; for (let i = 0; i < p; i++) v -= ph[i] * (t - i - 1 >= 0 ? w[t - i - 1] - mu : 0); for (let j = 0; j < q; j++) v += th[j] * (t - j - 1 >= 0 ? e[t - j - 1] : 0); e[t] = v; if (t >= p) s += v * v; } return { s, e }; };
    const k = (constant ? 1 : 0) + p + q, x0 = [...(constant ? [mean(w)] : []), ...new Array(p + q).fill(.1)], opt = nelderMead(P => { const r = css(P); return isFinite(r.s) ? r.s : 1e300; }, x0, .2, 5000);
    const P = opt.x, R = css(P), m = n - p, s2 = R.s / (m - k + (constant ? 0 : 0));
    const H = Array.from({ length: k }, () => new Array(k).fill(0)), hh = P.map(v => 1e-4 * Math.max(1, Math.abs(v))), f = Q => css(Q).s;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const e = (a, b) => { const Q = P.slice(); Q[i] += a; Q[j] += b; return f(Q); }; H[i][j] = (e(hh[i], hh[j]) - e(hh[i], -hh[j]) - e(-hh[i], hh[j]) + e(-hh[i], -hh[j])) / (4 * hh[i] * hh[j]); }
    const Hi = LA.inv(H), se = P.map((_, i) => Hi ? Math.sqrt(Math.max(0, 2 * s2 * Hi[i][i])) : NaN), dfe = m - k;
    const names = [...(constant ? ['Sabit'] : []), ...Array.from({ length: p }, (_, i) => `AR(${i + 1})`), ...Array.from({ length: q }, (_, i) => `MA(${i + 1})`)];
    // öngörü (fark seviyesinde), sonra entegre et
    const mu = constant ? P[0] : 0, ph = P.slice(constant ? 1 : 0, (constant ? 1 : 0) + p), th = P.slice((constant ? 1 : 0) + p), wf = w.slice(), ef = R.e.slice();
    for (let s = 0; s < h; s++) { let v = mu; for (let i = 0; i < p; i++) v += ph[i] * (wf[wf.length - 1 - i] - mu); for (let j = 0; j < q; j++) v -= th[j] * (ef[ef.length - 1 - j] || 0); wf.push(v); ef.push(0); }
    let psi = [1]; for (let j = 1; j < h; j++) { let v = j <= q ? -th[j - 1] : 0; for (let i = 1; i <= Math.min(p, j); i++) v += ph[i - 1] * psi[j - i]; psi.push(v); }
    for (let i = 0; i < d; i++) { const cum = [psi[0]]; for (let j = 1; j < h; j++) cum.push(cum[j - 1] + psi[j]); psi = cum; }
    const levels = [y0]; for (let i = 0; i < d; i++) { const L = levels[i]; levels.push(L.slice(1).map((v, t) => v - L[t])); }
    let fc = wf.slice(n); for (let i = d - 1; i >= 0; i--) { let last = levels[i][levels[i].length - 1]; fc = fc.map(v => (last += v)); }
    const sd = Math.sqrt(s2), fse = psi.map((_, j) => sd * Math.sqrt(psi.slice(0, j + 1).reduce((s, v) => s + v * v, 0)));
    // uyum istatistikleri (özgün ölçekte)
    const fitted = []; for (let t = 0; t < y0.length; t++) fitted.push(t >= d + p ? y0[t] - (R.e[t - d] ?? 0) : null);
    const ok = y0.map((v, t) => fitted[t] !== null), yy = y0.filter((_, t) => ok[t]), ff = fitted.filter((_, t) => ok[t]), ym = mean(yy), sse = yy.reduce((s, v, i) => s + sq(v - ff[i]), 0), sst = yy.reduce((s, v) => s + sq(v - ym), 0);
    const wm = mean(w.slice(p)), sstw = w.slice(p).reduce((s, v) => s + sq(v - wm), 0);
    const lb = ST.acfTable(R.e.slice(p), Math.min(18, Math.floor(m / 4)));
    return { P, se, names, t: P.map((v, i) => v / se[i]), pv: P.map((v, i) => 2 * (1 - pt(Math.abs(v / se[i]), dfe))), s2, n: y0.length, m, k, resid: R.e, fc, fLo: fc.map((v, i) => v - 1.96 * fse[i]), fHi: fc.map((v, i) => v + 1.96 * fse[i]), fitted,
      r2: 1 - sse / sst, statR2: 1 - R.s / sstw, rmse: Math.sqrt(sse / yy.length), mae: mean(yy.map((v, i) => Math.abs(v - ff[i]))), mape: 100 * mean(yy.map((v, i) => Math.abs((v - ff[i]) / v)).filter(isFinite)), nbic: Math.log(sse / yy.length) + k * Math.log(yy.length) / yy.length, lb: lb[lb.length - 1] ? { q: lb[lb.length - 1].q, df: lb[lb.length - 1].k - p - q, p: pchisqUpper(lb[lb.length - 1].q, Math.max(1, lb[lb.length - 1].k - p - q)) } : null };
  }

  /* ---------- karar ağacı (CRT) ---------- */
  function crt(X, types, y, isCat, opt = {}) { // X: n×p (sayısal kodlar), types: 'num'|'cat'
    const maxD = opt.maxDepth ?? 5, minP = opt.minParent ?? 100, minC = opt.minChild ?? 50, K = isCat ? Math.max(...y) + 1 : 0, n = y.length, imp = new Array(X[0].length).fill(0);
    const stat = idx => { if (isCat) { const c = new Array(K).fill(0); idx.forEach(i => c[y[i]]++); const N = idx.length; return { c, imp: 1 - c.reduce((s, v) => s + sq(v / N), 0), pred: c.indexOf(Math.max(...c)), n: N }; } const v = idx.map(i => y[i]), m = mean(v); return { mean: m, imp: v.reduce((s, x) => s + sq(x - m), 0) / v.length, n: v.length, sd: v.length > 1 ? Math.sqrt(variance(v)) : 0 }; };
    let id = 0;
    const grow = (idx, depth) => { const node = { id: id++, idx, depth, ...stat(idx) }; if (depth >= maxD || idx.length < minP || node.imp < 1e-12) return node; let best = null;
      for (let j = 0; j < X[0].length; j++) { let cands = [];
        if (types[j] === 'num') { const vals = [...new Set(idx.map(i => X[i][j]))].sort((a, b) => a - b); for (let k = 0; k < vals.length - 1; k++) cands.push({ type: 'le', v: (vals[k] + vals[k + 1]) / 2 }); }
        else { const lv = [...new Set(idx.map(i => X[i][j]))]; if (lv.length < 2) continue; const key = l => { const s = idx.filter(i => X[i][j] === l); return isCat ? s.filter(i => y[i] === 0).length / s.length : mean(s.map(i => y[i])); }; const ord = lv.sort((a, b) => key(a) - key(b)); for (let k = 1; k < ord.length; k++) cands.push({ type: 'in', set: new Set(ord.slice(0, k)) }); }
        for (const c of cands) { const L = [], R = []; idx.forEach(i => (c.type === 'le' ? X[i][j] <= c.v : c.set.has(X[i][j])) ? L.push(i) : R.push(i)); if (L.length < minC || R.length < minC) continue; const sl = stat(L), sr = stat(R), gain = node.imp - (L.length * sl.imp + R.length * sr.imp) / idx.length; if (gain > 1e-12 && (!best || gain > best.gain)) best = { j, c, gain, L, R }; } }
      if (!best) return node; imp[best.j] += best.gain * idx.length / n; node.split = { j: best.j, ...best.c, gain: best.gain }; node.kids = [grow(best.L, depth + 1), grow(best.R, depth + 1)]; return node; };
    const root = grow([...Array(n).keys()], 0); const pred = new Array(n); const leaves = []; const walk = nd => { if (!nd.kids) { leaves.push(nd); nd.idx.forEach(i => pred[i] = isCat ? nd.pred : nd.mean); } else nd.kids.forEach(walk); }; walk(root);
    let risk, rse; if (isCat) { const err = pred.filter((p, i) => p !== y[i]).length; risk = err / n; rse = Math.sqrt(risk * (1 - risk) / n); } else { const e = y.map((v, i) => sq(v - pred[i])); risk = mean(e); rse = Math.sqrt(variance(e) / n); }
    const mi = Math.max(...imp) || 1; return { root, pred, leaves, risk, rse, importance: imp, normImp: imp.map(v => 100 * v / mi), nodes: id };
  }
  /* ---------- KNN ---------- */
  function knn(Xtr, ytr, Xte, k, isCat) { return Xte.map(x => { const d = Xtr.map((r, i) => [r.reduce((s, v, j) => s + sq(v - x[j]), 0), i]).sort((a, b) => a[0] - b[0]).slice(0, k); if (!isCat) return mean(d.map(e => ytr[e[1]])); const c = {}; d.forEach(e => c[ytr[e[1]]] = (c[ytr[e[1]]] || 0) + 1); let best = null; for (const kk in c) if (best === null || c[kk] > c[best] || (c[kk] === c[best] && +kk < +best)) best = kk; return +best; }); }
  /* ---------- çok katmanlı algılayıcı ---------- */
  function mlp(X, y, isCat, K, opt = {}) {
    const r = rng(opt.seed || 1), g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
    const n = X.length, p = X[0].length, H = opt.hidden || Math.max(2, Math.min(20, Math.round((p + (isCat ? K : 1)) / 2) + 1)), O = isCat ? K : 1, ep = opt.epochs || 400, lr = opt.lr || .01;
    let W1 = Array.from({ length: H }, () => Array.from({ length: p + 1 }, () => g() * Math.sqrt(1 / (p + 1)))), W2 = Array.from({ length: O }, () => Array.from({ length: H + 1 }, () => g() * Math.sqrt(1 / (H + 1))));
    const ym = isCat ? 0 : mean(y), ys = isCat ? 1 : (Math.sqrt(variance(y)) || 1);
    const fwd = x => { const h = W1.map(w => Math.tanh(w[0] + x.reduce((s, v, j) => s + v * w[j + 1], 0))); let o = W2.map(w => w[0] + h.reduce((s, v, j) => s + v * w[j + 1], 0)); if (isCat) { const mx = Math.max(...o), e = o.map(v => Math.exp(v - mx)), se = e.reduce((a, b) => a + b, 0); o = e.map(v => v / se); } return { h, o }; };
    const mW1 = W1.map(w => w.map(() => 0)), vW1 = W1.map(w => w.map(() => 0)), mW2 = W2.map(w => w.map(() => 0)), vW2 = W2.map(w => w.map(() => 0)); let tstep = 0; const loss = [];
    for (let e = 0; e < ep; e++) { const g1 = W1.map(w => w.map(() => 0)), g2 = W2.map(w => w.map(() => 0)); let L = 0;
      for (let i = 0; i < n; i++) { const { h, o } = fwd(X[i]); const t = isCat ? Array.from({ length: K }, (_, k) => k === y[i] ? 1 : 0) : [(y[i] - ym) / ys]; const dO = o.map((v, k) => v - t[k]); L += isCat ? -Math.log(Math.max(1e-12, o[y[i]])) : sq(dO[0]) / 2;
        dO.forEach((d, k) => { g2[k][0] += d; h.forEach((hv, j) => g2[k][j + 1] += d * hv); }); const dH = h.map((hv, j) => (1 - hv * hv) * dO.reduce((s, d, k) => s + d * W2[k][j + 1], 0)); dH.forEach((d, j) => { g1[j][0] += d; X[i].forEach((v, q) => g1[j][q + 1] += d * v); }); }
      tstep++; const upd = (W, G, M, V) => W.forEach((w, a) => w.forEach((_, b) => { const gr = G[a][b] / n + 1e-4 * W[a][b]; M[a][b] = .9 * M[a][b] + .1 * gr; V[a][b] = .999 * V[a][b] + .001 * gr * gr; W[a][b] -= lr * (M[a][b] / (1 - .9 ** tstep)) / (Math.sqrt(V[a][b] / (1 - .999 ** tstep)) + 1e-8); }));
      upd(W1, g1, mW1, vW1); upd(W2, g2, mW2, vW2); loss.push(L / n); }
    const predict = Xn => Xn.map(x => { const o = fwd(x).o; return isCat ? o.indexOf(Math.max(...o)) : o[0] * ys + ym; });
    return { predict, H, loss, W1, W2 };
  }
  /* ---------- eksik veri: EM ve Little MCAR ---------- */
  function emNormal(Y, iters = 200) { // Y: n×p, null = eksik
    const n = Y.length, p = Y[0].length; let mu = Array.from({ length: p }, (_, j) => mean(Y.map(r => r[j]).filter(v => v !== null))), S = LA.zeros(p, p);
    for (let j = 0; j < p; j++) { const v = Y.map(r => r[j]).filter(x => x !== null); S[j][j] = variance(v) || 1; }
    for (let it = 0; it < iters; it++) { const T1 = new Float64Array(p), T2 = LA.zeros(p, p);
      Y.forEach(r => { const o = [], m = []; r.forEach((v, j) => (v === null ? m : o).push(j)); const x = Float64Array.from(r, v => v ?? 0), C = LA.zeros(p, p);
        if (m.length) { if (o.length) { const Soo = o.map(a => o.map(b => S[a][b])), Si = LA.inv(Soo), Smo = m.map(a => o.map(b => S[a][b])), B = Smo.map(row => o.map((_, c) => row.reduce((s, v, k) => s + v * Si[k][c], 0))); m.forEach((a, ai) => { x[a] = mu[a] + o.reduce((s, b, bi) => s + B[ai][bi] * (r[b] - mu[b]), 0); }); m.forEach((a, ai) => m.forEach((b2, bi) => { C[a][b2] = S[a][b2] - o.reduce((s, c, ci) => s + B[ai][ci] * S[c][b2], 0); })); } else { m.forEach(a => x[a] = mu[a]); m.forEach(a => m.forEach(b2 => C[a][b2] = S[a][b2])); } }
        for (let a = 0; a < p; a++) { T1[a] += x[a]; for (let b = 0; b < p; b++) T2[a][b] += x[a] * x[b] + C[a][b]; } });
      const nmu = Array.from(T1, v => v / n), nS = T2.map((row, a) => row.map((v, b) => v / n - nmu[a] * nmu[b])); const dmax = Math.max(...nmu.map((v, j) => Math.abs(v - mu[j]))); mu = nmu; S = nS; if (dmax < 1e-8) break; }
    return { mu, S };
  }
  function littleMCAR(Y) {
    const n = Y.length, p = Y[0].length, { mu, S } = emNormal(Y), pats = new Map(); Y.forEach(r => { const k = r.map(v => v === null ? 0 : 1).join(''); if (!pats.has(k)) pats.set(k, []); pats.get(k).push(r); });
    let d2 = 0, df = 0; pats.forEach((rows, k) => { const o = [...k].map((c, j) => c === '1' ? j : -1).filter(j => j >= 0); if (!o.length) return; const nj = rows.length, ybar = o.map(j => mean(rows.map(r => r[j]))), Soo = o.map(a => o.map(b => S[a][b])), Si = LA.inv(Soo); if (!Si) return; const dv = ybar.map((v, i) => v - mu[o[i]]); let q = 0; for (let a = 0; a < o.length; a++) for (let b = 0; b < o.length; b++) q += dv[a] * Si[a][b] * dv[b]; d2 += nj * q; df += o.length; });
    df -= p; return { chi: d2, df, p: df > 0 ? pchisqUpper(d2, df) : NaN, mu, S, patterns: [...pats.entries()].map(([k, r]) => ({ k, n: r.length })).sort((a, b) => b.n - a.n) };
  }
  /* ---------- çoklu atama (FCS, doğrusal regresyon + posterior çekim) ---------- */
  function mice(Y, m = 5, iters = 10, seed = 1) {
    const r = rng(seed), g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }, n = Y.length, p = Y[0].length;
    const chi2 = k => { let s = 0; for (let i = 0; i < k; i++) s += sq(g()); return s; };
    const sets = [];
    for (let s = 0; s < m; s++) { const D = Y.map(row => row.map((v, j) => v !== null ? v : null)); const colMean = Array.from({ length: p }, (_, j) => mean(Y.map(rr => rr[j]).filter(v => v !== null)));
      D.forEach(row => row.forEach((v, j) => { if (v === null) row[j] = colMean[j] + g() * 0.01; }));
      for (let it = 0; it < iters; it++) for (let j = 0; j < p; j++) { const miss = Y.map((row, i) => row[j] === null ? i : -1).filter(i => i >= 0); if (!miss.length) continue; const obs = Y.map((row, i) => row[j] !== null ? i : -1).filter(i => i >= 0);
        const Xo = obs.map(i => Float64Array.from([1, ...D[i].filter((_, q) => q !== j)])), yo = obs.map(i => [D[i][j]]), f = ST.ols(Xo, yo); if (!f) continue; const k = Xo[0].length, dfe = obs.length - k, s2 = f.E[0][0] / chi2(dfe);
        const Lc = LA.chol(f.XtXi.map(rr => rr.map(v => v * s2))); const bs = f.B.map(rr => rr[0]), z = Array.from({ length: k }, g), bd = bs.map((v, a) => v + (Lc ? Lc[a].reduce((ss, l, c) => ss + l * z[c], 0) : 0));
        miss.forEach(i => { const x = [1, ...D[i].filter((_, q) => q !== j)]; D[i][j] = x.reduce((ss, v, a) => ss + v * bd[a], 0) + g() * Math.sqrt(s2); }); }
      sets.push(D); }
    return sets;
  }
  function rubin(ests, vars) { const m = ests.length, qb = mean(ests), ub = mean(vars), b = variance(ests), T = ub + (1 + 1 / m) * b, df = (m - 1) * sq(1 + ub / ((1 + 1 / m) * b)), fmi = (1 + 1 / m) * b / T; return { est: qb, se: Math.sqrt(T), df: isFinite(df) ? df : 1e6, fmi, t: qb / Math.sqrt(T) }; }
  /* ---------- uyum analizi ---------- */
  function correspondence(T) {
    const R = T.length, C = T[0].length, N = T.flat().reduce((a, b) => a + b, 0), r = T.map(row => row.reduce((a, b) => a + b, 0) / N), c = Array.from({ length: C }, (_, j) => T.reduce((s, row) => s + row[j], 0) / N);
    const Sm = T.map((row, i) => row.map((v, j) => (v / N - r[i] * c[j]) / Math.sqrt(r[i] * c[j]))), sv = LA.svdSmall(Sm); const K = Math.min(R, C) - 1, s = sv.s.slice(0, K), inertia = s.map(v => v * v), tot = inertia.reduce((a, b) => a + b, 0);
    const Vc = Array.from({ length: C }, (_, j) => s.map((_, k) => sv.V[j][k])), U = sv.U.map(row => Array.from(row).slice(0, K));
    const rowSc = U.map((u, i) => u.map((v, k) => v / Math.sqrt(r[i]) * Math.sqrt(s[k]))), colSc = Vc.map((v, j) => v.map((x, k) => x / Math.sqrt(c[j]) * Math.sqrt(s[k])));
    return { s, inertia, tot, chi: tot * N, df: (R - 1) * (C - 1), p: pchisqUpper(tot * N, (R - 1) * (C - 1)), prop: inertia.map(v => v / tot), rowMass: r, colMass: c, rowSc, colSc, N };
  }
  function cmds(D, k = 2) { const n = D.length, D2 = D.map(r => r.map(v => v * v)), rm = D2.map(r => mean(r)), gm = mean(rm); const B = D2.map((r, i) => r.map((v, j) => -.5 * (v - rm[i] - rm[j] + gm))); const e = LA.eigSym(B); const X = Array.from({ length: n }, (_, i) => e.vectors.slice(0, k).map((v, d) => v[i] * Math.sqrt(Math.max(e.values[d], 0))));
    let num = 0, den = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dij = Math.sqrt(X[i].reduce((s, v, d) => s + sq(v - X[j][d]), 0)); num += sq(D[i][j] - dij); den += sq(D[i][j]); } return { X, stress: Math.sqrt(num / den), eig: e.values.slice(0, Math.min(n, 6)) }; }
  /* ---------- çeşitli ---------- */
  function runsTest(x, cut) { const s = x.map(v => v < cut ? 0 : 1), n0 = s.filter(v => !v).length, n1 = s.length - n0, n = s.length; let R = 1; for (let i = 1; i < n; i++) if (s[i] !== s[i - 1]) R++; const mu = 2 * n0 * n1 / n + 1, v = 2 * n0 * n1 * (2 * n0 * n1 - n) / (n * n * (n - 1)); let z = (R - mu); if (n < 50) z = Math.abs(z) <= .5 ? 0 : z - Math.sign(z) * .5; z /= Math.sqrt(v); return { cut, n0, n1, n, R, z, p: 2 * (1 - pnorm(Math.abs(z))) }; }
  function mcExact(T, B = 10000, seed = 1) { const r = rng(seed), rows = [], cols = []; T.forEach((row, i) => row.forEach((v, j) => { for (let k = 0; k < v; k++) { rows.push(i); cols.push(j); } })); const obs = ST.chiSquareTests(T).chi; let ge = 0; const R = T.length, C = T[0].length;
    for (let b = 0; b < B; b++) { const cc = cols.slice(); for (let i = cc.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cc[i], cc[j]] = [cc[j], cc[i]]; } const M = Array.from({ length: R }, () => new Array(C).fill(0)); rows.forEach((ri, k) => M[ri][cc[k]]++); if (ST.chiSquareTests(M).chi >= obs - 1e-9) ge++; }
    const p = ge / B, se = Math.sqrt(p * (1 - p) / B); return { p, lo: Math.max(0, p - 2.576 * se), hi: Math.min(1, p + 2.576 * se), B }; }
  function ordinalGeneral(yIdx, J, Xp) { // kategoriye özgü β'lı genel model (paralel doğrular testi için)
    const n = yIdx.length, k = Xp[0].length, base = ST.ordinal(yIdx, J, Xp, Xp[0].map((_, i) => 'x' + i)); const P0 = []; for (let j = 0; j < J - 1; j++) { P0.push(base.par[j]); for (let q = 0; q < k; q++) P0.push(base.par[J - 1 + q]); }
    const sig = z => 1 / (1 + Math.exp(-z)); const nll = P => { let s = 0; for (let i = 0; i < n; i++) { const F = j => j < 0 ? 0 : j >= J - 1 ? 1 : sig(P[j * (k + 1)] - Xp[i].reduce((a, v, q) => a + v * P[j * (k + 1) + 1 + q], 0)); const pr = F(yIdx[i]) - F(yIdx[i] - 1); s -= Math.log(Math.max(pr, 1e-12)); } return s; };
    const o = nelderMead(nll, P0, .1, 20000); const chi = 2 * (-base.ll - o.f), df = k * (J - 2); return { m2llNull: -2 * base.ll, m2llGen: 2 * o.f, chi: Math.max(0, chi), df, p: pchisqUpper(Math.max(0, chi), df) };
  }
  return { acf, acfTable, pacf, nelderMead, expSmooth, arima, crt, knn, mlp, emNormal, littleMCAR, mice, rubin, correspondence, cmds, runsTest, mcExact, ordinalGeneral };
})());
