/* ===== Acadex Stat — Faz 9 istatistik çekirdeği (16.12.2026) =====
   Bayes faktörleri: JZS t (Rouder vd., 2009; r = √2/2), korelasyon (Ly vd., 2016; κ = 1),
     tek yönlü ANOVA (Rouder vd., 2012; r = 1/2), çapraz tablo (Gunel ve Dickey, 1974; ortak çok terimli, a = 1).
   GEE (Liang ve Zeger, 1986): normal/özdeş, binom/logit, Poisson/log; bağımsız, değiştirilebilir, AR(1);
     sağlam (sandviç) ve model tabanlı SH. Karma model: rastgele kesişim + rastgele eğim (REML; yapılandırılmamış/VC).
   ARIMA kesin en çok olabilirlik (Kalman süzgeci, durağan başlangıç; Monahan dönüşümü).
   İki aşamalı kümeleme (log-olabilirlik uzaklığı, BIC + uzaklık oranı; SPSS TwoStep algoritması).
   Optimal ölçekleme: CATREG ve CATPCA (değişen en küçük kareler; sayısal / sıralı / nominal).
   Karmaşık örneklem: Taylor doğrusallaştırması (tabaka + birincil örnekleme birimi, iadeli), DEFF.
   Referans: tests/analiz-stat.js (F) pingouin / statsmodels değerleri. */
Object.assign(ST, (() => {
  'use strict';
  const { lgamma, mean, variance, pnorm, pt, qt, pchisqUpper, pfUpper } = ST, sq = x => x * x, LN2PI = Math.log(2 * Math.PI);
  const lse = a => { const m = Math.max(...a); return m === -Infinity ? m : m + Math.log(a.reduce((s, v) => s + Math.exp(v - m), 0)); };
  /* ∫₀^∞ exp(f(g)) dg  →  log; u = ln g üzerinde yamuk kuralı (analitik integrantta üstel yakınsar) */
  function logInt(flog, lo = -32, hi = 32, n = 6000) { const h = (hi - lo) / n, v = []; for (let i = 0; i <= n; i++) { const u = lo + i * h, f = flog(Math.exp(u)) + u; v.push(isFinite(f) ? f + (i === 0 || i === n ? Math.log(.5) : 0) : -Infinity); } return lse(v) + Math.log(h); }
  const lIG = (g, r) => .5 * Math.log(r * r / 2) - lgamma(.5) - 1.5 * Math.log(g) - r * r / (2 * g); /* Ters-Gama(1/2, r²/2) */

  /* ---------- Bayes faktörleri ---------- */
  function bfT(t, n1, n2, r = Math.SQRT1_2) { const one = !n2, N = one ? n1 : n1 * n2 / (n1 + n2), df = one ? n1 - 1 : n1 + n2 - 2;
    const l1 = logInt(g => -.5 * Math.log(1 + N * g) - (df + 1) / 2 * Math.log(1 + t * t / ((1 + N * g) * df)) + lIG(g, r)), l0 = -(df + 1) / 2 * Math.log(1 + t * t / df); return Math.exp(l1 - l0); }
  /* 2F1(a,a;c;z) Euler dönüşümüyle: (1−z)^{c−2a} 2F1(c−a,c−a;c;z) */
  function log2F1aac(a, c, z) { const b = c - a; let s = 1, term = 1; for (let m = 0; m < 200000; m++) { term *= (b + m) * (b + m) / ((c + m) * (m + 1)) * z; s += term; if (Math.abs(term) < 1e-17 * Math.abs(s)) break; } return (c - 2 * a) * Math.log(1 - z) + Math.log(s); }
  function bfCor(r, n, k = 1) { if (n < 3 || !isFinite(r)) return NaN; const lbeta = 2 * lgamma(1 / k) - lgamma(2 / k);
    return Math.exp((1 - 2 / k) * Math.LN2 + .5 * Math.log(Math.PI) - lbeta + lgamma((n + 2 / k - 1) / 2) - lgamma((n + 2 / k) / 2) + log2F1aac((n - 1) / 2, (n + 2 / k) / 2, Math.min(r * r, 1 - 1e-15))); }
  /* tek yönlü ANOVA: etkiler dik zıtlıklar üzerinde θ ~ N(0, gσ²I), g ~ IG(1/2, r²/2) */
  function bfAnova(groups, r = .5) { const k = groups.length, y = groups.flat(), N = y.length, my = mean(y), yc = y.map(v => v - my), yy = yc.reduce((s, v) => s + v * v, 0);
    const Q = []; for (let j = 1; j < k; j++) { const c = new Array(k).fill(0); for (let i = 0; i < j; i++) c[i] = 1; c[j] = -j; const s = Math.sqrt(j * (j + 1)); Q.push(c.map(v => v / s)); } /* Helmert, dik birim */
    const Z = []; groups.forEach((g, gi) => g.forEach(() => Z.push(Q.map(q => q[gi])))); const zm = Q.map((_, j) => mean(Z.map(z => z[j]))); Z.forEach(z => z.forEach((v, j) => z[j] = v - zm[j]));
    const ZZ = Q.map((_, a) => Q.map((_, b) => Z.reduce((s, z) => s + z[a] * z[b], 0))), Zy = Q.map((_, a) => Z.reduce((s, z, i) => s + z[a] * yc[i], 0)), E = LA.eigSym(ZZ), lam = E.values, bb = lam.map((_, i) => sq(E.vectors[i].reduce((s, x, a) => s + x * Zy[a], 0)));
    const l1 = logInt(g => { let ld = 0, qf = 0; lam.forEach((l, i) => { ld += Math.log(1 + g * l); qf += bb[i] / (l + 1 / g); }); return -.5 * ld - (N - 1) / 2 * Math.log(Math.max(1e-300, 1 - qf / yy)) + lIG(g, r); }); return Math.exp(l1); }
  /* çapraz tablo: ortak çok terimli örnekleme, Dirichlet(a = 1) (Gunel ve Dickey, 1974) */
  function bfTablo(T, a = 1) { const I = T.length, J = T[0].length, lb = v => v.reduce((s, x) => s + lgamma(x), 0) - lgamma(v.reduce((s, x) => s + x, 0));
    const y = T.flat(), A = y.map(() => a), rs = T.map(r => r.reduce((s, v) => s + v, 0)), cs = T[0].map((_, j) => T.reduce((s, r) => s + r[j], 0)), ar = rs.map(() => J * a - (J - 1)), ac = cs.map(() => I * a - (I - 1));
    return Math.exp(lb(y.map((v, i) => v + A[i])) - lb(A) - (lb(rs.map((v, i) => v + ar[i])) - lb(ar) + lb(cs.map((v, j) => v + ac[j])) - lb(ac))); }
  /* Lee ve Wagenmakers (2013) sınıflaması (Jeffreys, 1961 uyarlaması) */
  function bfEtiket(bf) { const b = bf >= 1 ? bf : 1 / bf, h = bf >= 1 ? 'H₁' : 'H₀'; if (!isFinite(b)) return ''; if (b < 1.0001) return 'kanıt yok'; const d = b < 3 ? 'zayıf (anekdot düzeyi)' : b < 10 ? 'orta' : b < 30 ? 'güçlü' : b < 100 ? 'çok güçlü' : 'aşırı'; return `${h} lehine ${d} kanıt`; }

  /* ---------- GEE ---------- */
  const AILE = { gaussian: { v: m => 1, link: 'identity' }, binomial: { v: m => m * (1 - m), link: 'logit' }, poisson: { v: m => m, link: 'log' } };
  const BAG = { identity: { inv: e => e, d: e => 1 }, logit: { inv: e => 1 / (1 + Math.exp(-e)), d: e => { const p = 1 / (1 + Math.exp(-e)); return p * (1 - p); } }, log: { inv: e => Math.exp(e), d: e => Math.exp(e) } };
  function gee(y, X0, names0, grp, fam = 'gaussian', corr = 'exch', time = null) {
    const X = X0.map(r => [1, ...r]), names = ['(Kesişim)', ...names0], N = y.length, p = X[0].length, F = AILE[fam], L = BAG[F.link];
    const gm = new Map(); grp.forEach((g, i) => { if (!gm.has(g)) gm.set(g, []); gm.get(g).push(i); }); const G = [...gm.values()]; if (time) G.forEach(ix => ix.sort((a, b) => time[a] - time[b]));
    let b = new Array(p).fill(0); if (fam === 'gaussian') b[0] = mean(y); else if (fam === 'poisson') b[0] = Math.log(Math.max(1e-8, mean(y))); else b[0] = Math.log(mean(y) / (1 - mean(y)));
    let alpha = 0, scale = 1, it = 0, conv = false;
    const Rm = n => { const R = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : corr === 'exch' ? alpha : corr === 'ar1' ? Math.pow(alpha, Math.abs(i - j)) : 0)); return R; };
    const parca = () => G.map(ix => { const eta = ix.map(i => X[i].reduce((s, x, j) => s + x * b[j], 0)), mu = eta.map(L.inv), sd = mu.map(m => Math.sqrt(F.v(m))), D = ix.map((i, k) => X[i].map(x => x * L.d(eta[k]))); return { ix, mu, sd, D, res: ix.map((i, k) => y[i] - mu[k]) }; });
    const guncelle = P => { let ssr = 0, pr = 0, np = 0; P.forEach(c => { const r = c.res.map((v, k) => v / c.sd[k]); ssr += r.reduce((s, v) => s + v * v, 0);
        if (corr === 'exch') { const sr = r.reduce((s, v) => s + v, 0); pr += (sr * sr - r.reduce((s, v) => s + v * v, 0)) / 2; np += r.length * (r.length - 1) / 2; }
        else if (corr === 'ar1') { for (let k = 0; k + 1 < r.length; k++) pr += r[k] * r[k + 1]; np += r.length - 1; } });
      const sc = ssr / (N - p); scale = fam === 'gaussian' ? sc : 1; if (corr !== 'ind' && np > p) alpha = Math.max(-.99, Math.min(.99, pr / sc / (np - p))); };
    for (it = 0; it < 100; it++) { const P = parca(); guncelle(P); const B = Array.from({ length: p }, () => new Array(p).fill(0)), u = new Array(p).fill(0);
      P.forEach(c => { const n = c.ix.length, Ri = LA.inv(Rm(n)); if (!Ri) return; const Vi = Ri.map((row, a) => row.map((v, bb) => v / (c.sd[a] * c.sd[bb])));
        for (let a = 0; a < n; a++) for (let bb = 0; bb < n; bb++) { const w = Vi[a][bb]; if (!w) continue; for (let j = 0; j < p; j++) { u[j] += c.D[a][j] * w * c.res[bb]; for (let l = 0; l < p; l++) B[j][l] += c.D[a][j] * w * c.D[bb][l]; } } });
      const Bi = LA.inv(B); if (!Bi) return null; const step = Bi.map(row => row.reduce((s, v, j) => s + v * u[j], 0)); b = b.map((v, j) => v + step[j]); if (Math.max(...step.map(Math.abs)) < 1e-9) { conv = true; break; } }
    const P = parca(); guncelle(P); const B = Array.from({ length: p }, () => new Array(p).fill(0)), C = Array.from({ length: p }, () => new Array(p).fill(0));
    P.forEach(c => { const n = c.ix.length, Ri = LA.inv(Rm(n)), Vi = Ri.map((row, a) => row.map((v, bb) => v / (c.sd[a] * c.sd[bb]))), s = new Array(p).fill(0);
      for (let a = 0; a < n; a++) for (let bb = 0; bb < n; bb++) { const w = Vi[a][bb]; for (let j = 0; j < p; j++) { s[j] += c.D[a][j] * w * c.res[bb]; for (let l = 0; l < p; l++) B[j][l] += c.D[a][j] * w * c.D[bb][l]; } }
      for (let j = 0; j < p; j++) for (let l = 0; l < p; l++) C[j][l] += s[j] * s[l]; });
    const Bi = LA.inv(B), Vr = LA.mul(LA.mul(Bi, C), Bi), Vm = Bi.map(r => r.map(v => v * scale));
    const coefs = b.map((v, j) => { const seR = Math.sqrt(Vr[j][j]), seM = Math.sqrt(Vm[j][j]); return { name: names[j], b: v, seR, seM, chiR: sq(v / seR), pR: pchisqUpper(sq(v / seR), 1), chiM: sq(v / seM), pM: pchisqUpper(sq(v / seM), 1) }; });
    return { coefs, alpha, scale, conv, it, N, G: G.length, sizes: G.map(g => g.length), fam, link: F.link, corr, Vr, Vm, p };
  }

  /* ---------- karma model: rastgele kesişim + rastgele eğim (REML) ---------- */
  function mixedRS(y, X0, names0, grp, z, yapi = 'un') {
    const X = X0.map(r => [1, ...r]), names = ['(Kesişim)', ...names0], N = y.length, p = X[0].length, gm = new Map(); grp.forEach((g, i) => { if (!gm.has(g)) gm.set(g, []); gm.get(g).push(i); }); const G = [...gm.values()];
    const Zg = G.map(ix => ix.map(i => [1, z[i]])), Xg = G.map(ix => ix.map(i => X[i])), Yg = G.map(ix => ix.map(i => y[i]));
    const inv2 = M => { const d = M[0][0] * M[1][1] - M[0][1] * M[1][0]; return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]]; };
    /* Lam = D/σ²; V = I + Z Lam Z'; V⁻¹ = I − Z (I + Lam Z'Z)⁻¹ Lam Z' */
    const cozum = Lam => { let ldV = 0; const XVX = Array.from({ length: p }, () => new Array(p).fill(0)), XVy = new Array(p).fill(0), parts = [];
      for (let g = 0; g < G.length; g++) { const Z = Zg[g], Xi = Xg[g], yi = Yg[g], ZZ = [[0, 0], [0, 0]]; Z.forEach(r => { ZZ[0][0] += r[0] * r[0]; ZZ[0][1] += r[0] * r[1]; ZZ[1][1] += r[1] * r[1]; }); ZZ[1][0] = ZZ[0][1];
        const A = [[1 + Lam[0][0] * ZZ[0][0] + Lam[0][1] * ZZ[1][0], Lam[0][0] * ZZ[0][1] + Lam[0][1] * ZZ[1][1]], [Lam[1][0] * ZZ[0][0] + Lam[1][1] * ZZ[1][0], 1 + Lam[1][0] * ZZ[0][1] + Lam[1][1] * ZZ[1][1]]], dA = A[0][0] * A[1][1] - A[0][1] * A[1][0];
        if (!(dA > 0)) return null; ldV += Math.log(dA); const Ai = inv2(A), M = [[Ai[0][0] * Lam[0][0] + Ai[0][1] * Lam[1][0], Ai[0][0] * Lam[0][1] + Ai[0][1] * Lam[1][1]], [Ai[1][0] * Lam[0][0] + Ai[1][1] * Lam[1][0], Ai[1][0] * Lam[0][1] + Ai[1][1] * Lam[1][1]]];
        const Vmul = v => { const zt = [Z.reduce((s, r, k) => s + r[0] * v[k], 0), Z.reduce((s, r, k) => s + r[1] * v[k], 0)], m = [M[0][0] * zt[0] + M[0][1] * zt[1], M[1][0] * zt[0] + M[1][1] * zt[1]]; return v.map((x, k) => x - Z[k][0] * m[0] - Z[k][1] * m[1]); };
        const Vy = Vmul(yi), VX = Array.from({ length: p }, (_, j) => Vmul(Xi.map(r => r[j])));
        for (let j = 0; j < p; j++) { XVy[j] += VX[j].reduce((s, v, k) => s + v * yi[k], 0); for (let l = 0; l < p; l++) XVX[j][l] += VX[j].reduce((s, v, k) => s + v * Xi[k][l], 0); } parts.push({ Vmul }); }
      const XVXi = LA.inv(XVX); if (!XVXi) return null; const b = XVXi.map(r => r.reduce((s, v, j) => s + v * XVy[j], 0)); let Q = 0;
      G.forEach((_, g) => { const r = Yg[g].map((v, k) => v - Xg[g][k].reduce((s, x, j) => s + x * b[j], 0)); Q += parts[g].Vmul(r).reduce((s, v, k) => s + v * r[k], 0); });
      const ldX = Math.log(Math.max(1e-300, LA.det(XVX))); return { b, Q, ldV, ldX, XVXi }; };
    const lamOf = th => { const l11 = th[0], l21 = yapi === 'un' ? th[1] : 0, l22 = yapi === 'un' ? th[2] : th[1]; return [[l11 * l11, l11 * l21], [l11 * l21, l21 * l21 + l22 * l22]]; };
    const ml = th => { const s = cozum(lamOf(th)); if (!s) return 1e300; const s2 = s.Q / (N - p); return (N - p) * (1 + Math.log(2 * Math.PI * s2)) + s.ldV + s.ldX; };
    const th0 = yapi === 'un' ? [.5, 0, .3] : [.5, .3]; let opt = ST.nelderMead(ml, th0, .3, 6000); opt = ST.nelderMead(ml, opt.x, .05, 6000);
    const Lam = lamOf(opt.x), s = cozum(Lam), s2 = s.Q / (N - p), D = Lam.map(r => r.map(v => v * s2)), m2 = opt.f;
    /* kovaryans parametrelerinin SH'si: −2 log L_R'nin (σ², D) üzerinden sayısal Hessian'ı */
    const par = yapi === 'un' ? [s2, D[0][0], D[0][1], D[1][1]] : [s2, D[0][0], D[1][1]];
    const m2p = q => { const sg = q[0], Dm = yapi === 'un' ? [[q[1], q[2]], [q[2], q[3]]] : [[q[1], 0], [0, q[2]]]; if (sg <= 0) return 1e300; const r = cozum(Dm.map(row => row.map(v => v / sg))); if (!r) return 1e300; return (N - p) * Math.log(2 * Math.PI) + (N - p) * Math.log(sg) + r.ldV + r.ldX + r.Q / sg; };   /* 28.12.2026: p·log(σ²) iki kez düşülüyordu; varyans SH'leri düzeltildi */
    const k = par.length, H = Array.from({ length: k }, () => new Array(k).fill(0)), hh = par.map(v => 1e-4 * Math.max(Math.abs(v), 1e-3));
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const e = (a, c) => { const q = par.slice(); q[i] += a; q[j] += c; return m2p(q); }; H[i][j] = (e(hh[i], hh[j]) - e(hh[i], -hh[j]) - e(-hh[i], hh[j]) + e(-hh[i], -hh[j])) / (4 * hh[i] * hh[j]); }
    const Hi = LA.inv(H), seP = par.map((_, i) => Hi ? Math.sqrt(Math.max(0, 2 * Hi[i][i])) : NaN);
    const coefs = s.b.map((v, j) => { const se = Math.sqrt(s2 * s.XVXi[j][j]), zz = v / se; return { name: names[j], b: v, se, z: zz, p: 2 * (1 - pnorm(Math.abs(zz))), lo: v - 1.959963984540054 * se, hi: v + 1.959963984540054 * se }; });
    const npar = p + k; return { coefs, s2, D, seP, par, m2, aic: m2 + 2 * k, bic: m2 + k * Math.log(N - p), N, G: G.length, p, k, yapi,
      sat: () => ST.satter([s2, ...opt.x], q => { const r = cozum(lamOf(q.slice(1))); return r ? (N - p) * Math.log(2 * Math.PI * q[0]) + r.ldV + r.ldX + r.Q / q[0] : NaN; }, q => cozum(lamOf(q.slice(1))).XVXi.map(r => Array.from(r, v => v * q[0])), s.b) };
  }

  /* ---------- ARIMA: kesin en çok olabilirlik ---------- */
  const pacf2coef = u => { const k = u.length, r = u.map(Math.tanh), a = []; for (let i = 0; i < k; i++) { const prev = a.slice(); a[i] = r[i]; for (let j = 0; j < i; j++) a[j] = prev[j] - r[i] * prev[i - 1 - j]; } return a; };
  const coef2pacf = a0 => { let a = a0.slice(); const k = a.length, r = new Array(k); for (let i = k - 1; i >= 0; i--) { r[i] = a[i]; if (Math.abs(r[i]) >= 1) return null; const d = 1 - r[i] * r[i], b = []; for (let j = 0; j < i; j++) b[j] = (a[j] + r[i] * a[i - 1 - j]) / d; a = b; } return r.map(v => Math.atanh(Math.max(-.999999, Math.min(.999999, v)))); };
  function kalman(w, phi, th) { /* w: ortalamadan arındırılmış; th: + işaretli MA (e_t + θ e_{t−1}) */
    const p = phi.length, q = th.length, m = Math.max(p, q + 1), T = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (j === 0 && i < p ? phi[i] : 0) + (j === i + 1 ? 0 : 0)));
    for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) T[i][j] = 0; if (i < p) T[i][0] = phi[i]; if (i + 1 < m) T[i][i + 1] = 1; }
    const R = Array.from({ length: m }, (_, i) => i === 0 ? 1 : (i - 1 < q ? th[i - 1] : 0));
    /* durağan başlangıç: vec(P) = (I − T⊗T)⁻¹ vec(RR') */
    const mm = m * m, Aa = Array.from({ length: mm }, () => new Array(mm).fill(0)), bv = new Array(mm).fill(0);
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const r = i * m + j; Aa[r][r] += 1; bv[r] = R[i] * R[j]; for (let k = 0; k < m; k++) for (let l = 0; l < m; l++) Aa[r][k * m + l] -= T[i][k] * T[j][l]; }
    const Ai = LA.inv(Aa); if (!Ai) return null; const pv = Ai.map(row => row.reduce((s, v, j) => s + v * bv[j], 0)); let P = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => pv[i * m + j])), a = new Array(m).fill(0);
    let ss = 0, ldet = 0; const v = [], Fv = [];
    for (let t = 0; t < w.length; t++) { const F = P[0][0], e = w[t] - a[0]; if (!(F > 0)) return null; v.push(e); Fv.push(F); ss += e * e / F; ldet += Math.log(F);
      const K = P.map(r => r[0] / F), a2 = a.map((_, i) => a[i] + K[i] * e), P2 = P.map((r, i) => r.map((x, j) => x - K[i] * P[0][j]));
      a = T.map(row => row.reduce((s, x, j) => s + x * a2[j], 0)); const TP = T.map(row => P2[0].map((_, j) => row.reduce((s, x, k) => s + x * P2[k][j], 0)));
      P = TP.map((row, i) => T.map((r2, j) => row.reduce((s, x, k) => s + x * r2[k], 0) + R[i] * R[j])); }
    return { ss, ldet, v, F: Fv, n: w.length };
  }
  function arimaML(y0, p, d, q, h = 6, constant = true) {
    let w0 = y0.slice(); for (let i = 0; i < d; i++) w0 = w0.slice(1).map((v, t) => v - w0[t]); const n = w0.length, c = constant ? 1 : 0;
    const unpack = u => ({ mu: c ? u[0] : 0, phi: pacf2coef(u.slice(c, c + p)), th: pacf2coef(u.slice(c + p, c + p + q)) }); /* iç gösterim: SPSS θ (eksi) → + işaret için negatif */
    const nll = u => { const P = unpack(u), K = kalman(w0.map(v => v - P.mu), P.phi, P.th.map(x => -x)); if (!K) return 1e300; const s2 = K.ss / n; return n / 2 * (LN2PI + 1 + Math.log(s2)) + K.ldet / 2; };
    const css = ST.arima(y0, p, d, q, 1, constant); let u0 = [...(c ? [css.P[0]] : []), ...(coef2pacf(css.P.slice(c, c + p)) || new Array(p).fill(0)), ...(coef2pacf(css.P.slice(c + p)) || new Array(q).fill(0))];
    u0 = u0.map(v => isFinite(v) ? v : 0); let opt = ST.nelderMead(nll, u0, .1, 8000); opt = ST.nelderMead(nll, opt.x, .02, 8000);
    const U = unpack(opt.x), Pm = [...(c ? [U.mu] : []), ...U.phi, ...U.th], K = kalman(w0.map(v => v - U.mu), U.phi, U.th.map(x => -x)), s2 = K.ss / n, ll = -opt.f, k = Pm.length + 1;
    const f = P => { const mu = c ? P[0] : 0, ph = P.slice(c, c + p), th = P.slice(c + p); if (p && !coef2pacf(ph)) return 1e300; const KK = kalman(w0.map(v => v - mu), ph, th.map(x => -x)); if (!KK) return 1e300; return n / 2 * (LN2PI + 1 + Math.log(KK.ss / n)) + KK.ldet / 2; };
    const kk = Pm.length, H = Array.from({ length: kk }, () => new Array(kk).fill(0)), hh = Pm.map(v => 1e-4 * Math.max(1, Math.abs(v)));
    for (let i = 0; i < kk; i++) for (let j = 0; j < kk; j++) { const e = (a, b) => { const Q = Pm.slice(); Q[i] += a; Q[j] += b; return f(Q); }; H[i][j] = (e(hh[i], hh[j]) - e(hh[i], -hh[j]) - e(-hh[i], hh[j]) + e(-hh[i], -hh[j])) / (4 * hh[i] * hh[j]); }
    const Hi = LA.inv(H), se = Pm.map((_, i) => Hi ? Math.sqrt(Math.max(0, Hi[i][i])) : NaN);
    const names = [...(c ? ['Sabit'] : []), ...Array.from({ length: p }, (_, i) => `AR(${i + 1})`), ...Array.from({ length: q }, (_, i) => `MA(${i + 1})`)];
    /* öngörü: ψ ağırlıkları (SPSS θ gösterimi) ve fark alma geri dönüşü */
    const ph = U.phi, th = U.th, mu = U.mu, wf = w0.slice(), innov = K.v.slice(), ef = innov.slice();
    for (let s = 0; s < h; s++) { let v = mu; for (let i = 0; i < p; i++) v += ph[i] * (wf[wf.length - 1 - i] - mu); for (let j = 0; j < q; j++) v -= th[j] * (ef[ef.length - 1 - j] || 0); wf.push(v); ef.push(0); }
    let psi = [1]; for (let j = 1; j < h; j++) { let v = j <= q ? -th[j - 1] : 0; for (let i = 1; i <= Math.min(p, j); i++) v += ph[i - 1] * psi[j - i]; psi.push(v); }
    for (let i = 0; i < d; i++) { const cum = [psi[0]]; for (let j = 1; j < h; j++) cum.push(cum[j - 1] + psi[j]); psi = cum; }
    const levels = [y0]; for (let i = 0; i < d; i++) { const Lv = levels[i]; levels.push(Lv.slice(1).map((v, t) => v - Lv[t])); }
    let fc = wf.slice(n); for (let i = d - 1; i >= 0; i--) { let last = levels[i][levels[i].length - 1]; fc = fc.map(v => (last += v)); }
    const sd = Math.sqrt(s2), fse = psi.map((_, j) => sd * Math.sqrt(psi.slice(0, j + 1).reduce((s, v) => s + v * v, 0)));
    const fitted = y0.map((v, t) => t >= d ? v - innov[t - d] : null), ok = fitted.map(x => x !== null), yy = y0.filter((_, t) => ok[t]), ff = fitted.filter((_, t) => ok[t]), ym = mean(yy), sse = yy.reduce((s, v, i) => s + sq(v - ff[i]), 0), sst = yy.reduce((s, v) => s + sq(v - ym), 0);
    const wm = mean(w0), sstw = w0.reduce((s, v) => s + sq(v - wm), 0), lb = ST.acfTable(innov, Math.min(18, Math.floor(n / 4))), L = lb[lb.length - 1];
    return { P: Pm, se, names, t: Pm.map((v, i) => v / se[i]), pv: Pm.map((v, i) => 2 * (1 - pnorm(Math.abs(v / se[i])))), s2, ll, aic: -2 * ll + 2 * k, bic: -2 * ll + k * Math.log(n), n: y0.length, m: n, k: kk, resid: innov, fitted, fc, fLo: fc.map((v, i) => v - 1.959963984540054 * fse[i]), fHi: fc.map((v, i) => v + 1.959963984540054 * fse[i]),
      r2: 1 - sse / sst, statR2: 1 - innov.reduce((s, v) => s + v * v, 0) / sstw, rmse: Math.sqrt(sse / yy.length), mae: mean(yy.map((v, i) => Math.abs(v - ff[i]))), mape: 100 * mean(yy.map((v, i) => Math.abs((v - ff[i]) / v)).filter(isFinite)), nbic: Math.log(sse / yy.length) + kk * Math.log(yy.length) / yy.length, lb: L ? { q: L.q, df: L.k - p - q, p: pchisqUpper(L.q, Math.max(1, L.k - p - q)) } : null };
  }

  /* ---------- iki aşamalı kümeleme (SPSS TwoStep) ---------- */
  function twostep(C, Kt, opt = {}) { /* C: n × kA sürekli (standartlaştırılmış), Kt: n × kB kategorik kodlar (0..L−1), Ls: kategori sayıları */
    const n = (C.length || Kt.length), kA = C[0] ? C[0].length : 0, kB = Kt[0] ? Kt[0].length : 0, Ls = opt.Ls || [], Jmax = opt.Jmax || 15, maxSub = opt.maxSub || 200;
    const tv = Array.from({ length: kA }, (_, k) => { const v = C.map(r => r[k]); return variance(v); }); /* Δk = toplam varyans */
    const yeni = i => ({ n: 1, s: kA ? C[i].slice() : [], s2: kA ? C[i].map(x => x * x) : [], c: Ls.map((L, k) => { const a = new Array(L).fill(0); a[Kt[i][k]] = 1; return a; }), ix: [i] });
    const birles = (a, b) => ({ n: a.n + b.n, s: a.s.map((v, k) => v + b.s[k]), s2: a.s2.map((v, k) => v + b.s2[k]), c: a.c.map((arr, k) => arr.map((v, l) => v + b.c[k][l])), ix: a.ix.concat(b.ix) });
    const xi = c => { let t = 0; for (let k = 0; k < kA; k++) { const m = c.s[k] / c.n, v = Math.max(0, c.s2[k] / c.n - m * m); t += .5 * Math.log(tv[k] + v); } for (let k = 0; k < kB; k++) { let e = 0; c.c[k].forEach(x => { if (x) { const pp = x / c.n; e -= pp * Math.log(pp); } }); t += e; } return -c.n * t; };
    const dist = (a, b) => xi(a) + xi(b) - xi(birles(a, b));
    /* 1. ön kümeleme: lider algoritması, eşik büyütülerek en çok maxSub alt küme */
    let T = 0, subs; for (let pass = 0; pass < 40; pass++) { subs = []; for (let i = 0; i < n; i++) { const e = yeni(i); let best = -1, bd = Infinity; for (let s = 0; s < subs.length; s++) { const d = dist(subs[s], e); if (d < bd) { bd = d; best = s; } } if (best >= 0 && bd <= T) subs[best] = birles(subs[best], e); else subs.push(e); if (subs.length > maxSub) break; } if (subs.length <= maxSub) break; T = T ? T * 2 : .5; }
    /* 2. birleştirici hiyerarşik kümeleme */
    let cl = subs.slice(); const sols = {}, dmin = {}; const kayit = () => { sols[cl.length] = cl.slice(); };
    if (cl.length <= Jmax) kayit();
    while (cl.length > 1) { let bi = 0, bj = 1, bd = Infinity; for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { const d = dist(cl[i], cl[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
      dmin[cl.length] = bd; const m = birles(cl[bi], cl[bj]); cl = cl.filter((_, k) => k !== bi && k !== bj); cl.push(m); if (cl.length <= Jmax) kayit(); }
    const mJ = J => J * (2 * kA + Ls.reduce((s, L) => s + L - 1, 0)), J0 = Math.min(Jmax, Object.keys(sols).length ? Math.max(...Object.keys(sols).map(Number)) : 1);
    const R = []; for (let J = 1; J <= J0; J++) { const cs = sols[J]; if (!cs) continue; const bic = -2 * cs.reduce((s, c) => s + xi(c), 0) + mJ(J) * Math.log(n); R.push({ J, bic }); }
    R.forEach((r, i) => { r.dB = i < R.length - 1 ? r.bic - R[i + 1].bic : null; }); R.forEach(r => { r.r1 = R[0].dB ? (r.dB === null ? null : r.dB / R[0].dB) : null; r.r2 = dmin[r.J + 1] && dmin[r.J] ? dmin[r.J] / dmin[r.J + 1] : null; });
    let Jsec = 1; if (R[0] && R[0].dB > 0) { const ilk = R.find(r => r.r1 !== null && r.r1 < .04); const J1 = ilk ? ilk.J : R[R.length - 1].J; const aday = R.filter(r => r.J >= 2 && r.J <= J1 && r.r2).sort((a, b) => b.r2 - a.r2);
      if (aday.length === 1) Jsec = aday[0].J; else if (aday.length > 1) Jsec = aday[0].r2 / aday[1].r2 > 1.15 ? aday[0].J : Math.max(aday[0].J, aday[1].J); else Jsec = J1; }
    if (opt.J) Jsec = Math.min(opt.J, J0); const son = sols[Jsec] || [birles(...subs)], uye = new Array(n); son.forEach((c, k) => c.ix.forEach(i => uye[i] = k));
    return { R, J: Jsec, clusters: son, uye, nSub: subs.length, n };
  }

  /* ---------- optimal ölçekleme yardımcıları ---------- */
  function pav(v, w) { /* ağırlıklı monoton (artan) regresyon */ const b = []; v.forEach((x, i) => { b.push({ v: x, w: w[i], n: 1 }); while (b.length > 1 && b[b.length - 2].v > b[b.length - 1].v) { const q = b.pop(), r = b.pop(); b.push({ v: (r.v * r.w + q.v * q.w) / (r.w + q.w), w: r.w + q.w, n: r.n + q.n }); } }); return b.flatMap(x => new Array(x.n).fill(x.v)); }
  const standart = q => { const m = mean(q), s = Math.sqrt(q.reduce((a, v) => a + sq(v - m), 0) / q.length); return q.map(v => (v - m) / (s || 1)); };
  function nicel(codes, cats, hedef, duzey, yon = 1) { /* codes: vaka kategori indeksi; hedef: vaka hedef değeri */ const K = cats.length, s = new Array(K).fill(0), w = new Array(K).fill(0); codes.forEach((c, i) => { s[c] += hedef[i]; w[c]++; });
    let m = s.map((v, k) => w[k] ? v / w[k] : 0); if (duzey === 'ordinal') { m = pav(m.map(v => v * yon), w).map(v => v * yon); } const q = standart(codes.map(c => m[c])); return q; }
  function catreg(Yc, Ycats, ydz, Xc, Xcats, xdz) { /* *c: kategori indeksleri; cats: sıralı özgün değerler; dz: numeric|ordinal|nominal */
    const n = Yc.length, m = Xc.length, ilk = (codes, cats) => standart(codes.map(c => cats[c]));
    let qy = ilk(Yc, Ycats), Q = Xc.map((c, j) => ilk(c, Xcats[j])), b = new Array(m).fill(0), r2 = 0, it;
    const ols = () => { const XtX = Q.map(a => Q.map(c => a.reduce((s, v, i) => s + v * c[i], 0))), Xty = Q.map(a => a.reduce((s, v, i) => s + v * qy[i], 0)), Xi = LA.inv(XtX); return Xi ? Xi.map(r => r.reduce((s, v, j) => s + v * Xty[j], 0)) : b; };
    b = ols();
    for (it = 0; it < 500; it++) {
      for (let j = 0; j < m; j++) { if (xdz[j] === 'numeric') continue; const u = qy.map((v, i) => v - Q.reduce((s, q, k) => k === j ? s : s + b[k] * q[i], 0)); const sg = b[j] >= 0 ? 1 : -1; Q[j] = nicel(Xc[j], Xcats[j], u.map(v => v * sg), xdz[j]); b = ols(); }
      if (ydz !== 'numeric') { const pr = qy.map((_, i) => Q.reduce((s, q, k) => s + b[k] * q[i], 0)); qy = nicel(Yc, Ycats, pr, ydz); b = ols(); }
      const pr = qy.map((_, i) => Q.reduce((s, q, k) => s + b[k] * q[i], 0)), r2n = 1 - qy.reduce((s, v, i) => s + sq(v - pr[i]), 0) / n; if (Math.abs(r2n - r2) < 1e-9) { r2 = r2n; break; } r2 = r2n; }
    const rz = Q.map(q => q.reduce((s, v, i) => s + v * qy[i], 0) / n), Rxx = Q.map(a => Q.map(c => a.reduce((s, v, i) => s + v * c[i], 0) / n)), Ri = LA.inv(Rxx);
    const df = xdz.map((d, j) => d === 'numeric' ? 1 : new Set(Xc[j]).size - 1), dfr = df.reduce((s, v) => s + v, 0), dfe = n - 1 - dfr;
    const coefs = b.map((v, j) => { const seC = Ri ? Math.sqrt((1 - r2) * Ri[j][j] / dfe) : NaN, F = sq(v / seC);
      return { b: v, se: seC, F, df: df[j], p: pfUpper(F, df[j], dfe), r0: rz[j], imp: r2 > 0 ? v * rz[j] / r2 : NaN, tol: Ri ? 1 / Ri[j][j] : NaN }; });
    return { r2, adj: 1 - (1 - r2) * (n - 1) / dfe, F: (r2 / dfr) / ((1 - r2) / dfe), dfr, dfe, pF: pfUpper((r2 / dfr) / ((1 - r2) / dfe), dfr, dfe), coefs, qy, Q, it, n };
  }
  function catpca(Hc, cats, dz, ndim = 2) {
    const n = Hc[0].length, m = Hc.length; let Q = Hc.map((c, j) => standart(c.map(k => cats[j][k])));
    const kor = () => Q.map(a => Q.map(c => a.reduce((s, v, i) => s + v * c[i], 0) / n));
    let X; { const E = LA.eigSym(kor()); X = Array.from({ length: n }, (_, i) => Array.from({ length: ndim }, (_, d) => Q.reduce((s, q, j) => s + q[i] * E.vectors[d][j], 0) / Math.sqrt(Math.max(1e-12, E.values[d])))); }
    let fit = 0, it;
    for (it = 0; it < 1000; it++) {
      const A = Q.map(q => Array.from({ length: ndim }, (_, d) => X.reduce((s, x, i) => s + x[d] * q[i], 0) / n));
      Q = Q.map((q, j) => { if (dz[j] === 'numeric') return q; const a2 = A[j].reduce((s, v) => s + v * v, 0) || 1, t = X.map(x => x.reduce((s, v, d) => s + v * A[j][d], 0) / a2); return nicel(Hc[j], cats[j], t, dz[j]); });
      const A2 = Q.map(q => Array.from({ length: ndim }, (_, d) => X.reduce((s, x, i) => s + x[d] * q[i], 0) / n));
      let Xt = Array.from({ length: n }, (_, i) => Array.from({ length: ndim }, (_, d) => Q.reduce((s, q, j) => s + q[i] * A2[j][d], 0)));
      const cm = Array.from({ length: ndim }, (_, d) => mean(Xt.map(x => x[d]))); Xt = Xt.map(x => x.map((v, d) => v - cm[d]));
      const S = Array.from({ length: ndim }, (_, a) => Array.from({ length: ndim }, (_, b) => Xt.reduce((s, x) => s + x[a] * x[b], 0) / n)), E = LA.eigSym(S);
      const Sm = Array.from({ length: ndim }, (_, a) => Array.from({ length: ndim }, (_, b) => E.values.reduce((s, l, k) => s + E.vectors[k][a] * E.vectors[k][b] / Math.sqrt(Math.max(1e-12, l)), 0)));
      X = Xt.map(x => Array.from({ length: ndim }, (_, b) => x.reduce((s, v, a) => s + v * Sm[a][b], 0)));
      const f = A2.reduce((s, a) => s + a.reduce((t, v) => t + v * v, 0), 0); if (Math.abs(f - fit) < 1e-10) { fit = f; break; } fit = f; }
    const R = kor(), E = LA.eigSym(R), lam = E.values.slice(0, ndim), load = Q.map((_, j) => lam.map((l, d) => E.vectors[d][j] * Math.sqrt(Math.max(0, l))));
    for (let d = 0; d < ndim; d++) { const s = load.reduce((a, r) => a + r[d], 0) < 0 ? -1 : 1; load.forEach(r => r[d] *= s); }
    const alpha = lam.map(l => m > 1 ? m * (l - 1) / ((m - 1) * l) : NaN), skor = Array.from({ length: n }, (_, i) => lam.map((l, d) => load.reduce((s, r, j) => s + Q[j][i] * r[d], 0) / l));
    return { lam, alpha, load, Q, R, skor, it, m, n, toplam: E.values.reduce((s, v) => s + v, 0) };
  }

  /* ---------- karmaşık örneklem (Taylor doğrusallaştırması, iadeli ilk aşama) ---------- */
  function tasarimVar(Z, str, psu) { /* Z: n × k doğrusallaştırılmış değerler → k × k kovaryans */ const k = Z[0].length, H = new Map();
    Z.forEach((z, i) => { const h = str ? str[i] : 0, u = psu ? psu[i] : i; if (!H.has(h)) H.set(h, new Map()); const P = H.get(h); if (!P.has(u)) P.set(u, new Array(k).fill(0)); const t = P.get(u); z.forEach((v, j) => t[j] += v); });
    const V = Array.from({ length: k }, () => new Array(k).fill(0)); let nP = 0, nH = 0;
    H.forEach(P => { const T = [...P.values()], nh = T.length; nP += nh; nH++; if (nh < 2) return; const m = Array.from({ length: k }, (_, j) => T.reduce((s, t) => s + t[j], 0) / nh); T.forEach(t => { for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) V[a][b] += nh / (nh - 1) * (t[a] - m[a]) * (t[b] - m[b]); }); });
    return { V, df: nP - nH, nP, nH }; }
  function csOrt(y, w, str, psu, dom) { /* oran tahmincisi (ağırlıklı ortalama) ve toplam */ const n = y.length, D = dom || y.map(() => 1), W = w.reduce((s, v, i) => s + v * D[i], 0), Y = y.reduce((s, v, i) => s + w[i] * v * D[i], 0), m = Y / W;
    const T = tasarimVar(y.map((v, i) => [D[i] * w[i] * (v - m) / W, D[i] * w[i] * v]), str, psu), se = Math.sqrt(T.V[0][0]), seT = Math.sqrt(T.V[1][1]);
    const nd = D.reduce((s, v) => s + v, 0), yd = y.filter((_, i) => D[i]), wd = w.filter((_, i) => D[i]), s2 = wd.reduce((s, v, i) => s + v * sq(yd[i] - m), 0) / wd.reduce((s, v) => s + v, 0) * nd / Math.max(1, nd - 1), deff = sq(se) / (s2 / nd);
    const tq = qt(.975, Math.max(1, T.df)); return { m, se, lo: m - tq * se, hi: m + tq * se, tot: Y, seT, deff, n: nd, W, df: T.df, nP: T.nP, nH: T.nH }; }
  function csReg(y, X0, names0, w, str, psu) { const X = X0.map(r => [1, ...r]), names = ['(Kesişim)', ...names0], n = y.length, p = X[0].length;
    const XtWX = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, x, i) => s + w[i] * x[a] * x[b], 0))), XtWy = Array.from({ length: p }, (_, a) => X.reduce((s, x, i) => s + w[i] * x[a] * y[i], 0)), Ai = LA.inv(XtWX); if (!Ai) return null;
    const b = Ai.map(r => r.reduce((s, v, j) => s + v * XtWy[j], 0)), e = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * b[j], 0)), T = tasarimVar(X.map((x, i) => x.map(v => w[i] * v * e[i])), str, psu), V = LA.mul(LA.mul(Ai, T.V), Ai);
    const W = w.reduce((s, v) => s + v, 0), ym = y.reduce((s, v, i) => s + w[i] * v, 0) / W, sst = y.reduce((s, v, i) => s + w[i] * sq(v - ym), 0), sse = e.reduce((s, v, i) => s + w[i] * v * v, 0), df = Math.max(1, T.df);
    const coefs = b.map((v, j) => { const se = Math.sqrt(V[j][j]), t = v / se, tq = qt(.975, df); return { name: names[j], b: v, se, t, p: 2 * (1 - pt(Math.abs(t), df)), lo: v - tq * se, hi: v + tq * se }; });
    /* model Wald F (kesişim dışı, Korn-Graubard düzeltmesiz) */ const k = p - 1, Vs = V.slice(1).map(r => r.slice(1)), Vsi = LA.inv(Vs), bs = b.slice(1), W2 = Vsi ? bs.reduce((s, v, a) => s + v * Vsi[a].reduce((t, x, c) => t + x * bs[c], 0), 0) : NaN, Fm = W2 / k * (df - k + 1) / df;
    return { coefs, r2: 1 - sse / sst, F: Fm, df1: k, df2: df - k + 1, pF: pfUpper(Fm, k, df - k + 1), n, W, df, nP: T.nP, nH: T.nH, V }; }

  return { logInt, bfT, bfCor, bfAnova, bfTablo, bfEtiket, log2F1aac, gee, mixedRS, kalman, arimaML, pacf2coef, coef2pacf, twostep, pav, catreg, catpca, tasarimVar, csOrt, csReg };
})());
