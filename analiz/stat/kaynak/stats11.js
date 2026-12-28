/* ===== Acadex Stat — Faz 11 istatistik çekirdeği: meta-analiz (16.12.2026) =====
   Etki büyüklükleri: Hedges g (J = 1 − 3/(4N − 9); v = 1/n₁ + 1/n₂ + g²/(2N), metafor "LS"), Fisher z (v = 1/(n − 3)),
   log OR (sıfır gözede 0,5 eklenir; v = Σ1/hücre), hazır etki + SH.
   Modeller: sabit etkiler (ters varyans), rastgele etkiler (τ²: DerSimonian-Laird, Paule-Mandel, REML), Knapp-Hartung,
   öngörü aralığı (Higgins vd., 2009), Q / I² / H², Egger regresyon testi, Begg sıra korelasyonu, kırp-doldur (L₀),
   alt grup (Q_arası), meta-regresyon (REML ile kalan τ²), birini dışarıda bırak. Referans: tests (H) statsmodels. */
Object.assign(ST, (() => {
  'use strict';
  const { pnorm, pt, qt, qnorm, pchisqUpper, mean } = ST, sq = x => x * x, Z = 1.959963984540054;
  /* ---------- etki büyüklükleri ---------- */
  function esSMD(m1, s1, n1, m2, s2, n2) { const N = n1 + n2, sp = Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (N - 2)), J = 1 - 3 / (4 * N - 9), g = J * (m1 - m2) / sp; return { y: g, v: 1 / n1 + 1 / n2 + g * g / (2 * N), d: (m1 - m2) / sp }; }
  function esCor(r, n) { return { y: Math.atanh(Math.max(-.999999, Math.min(.999999, r))), v: 1 / (n - 3) }; }
  function esOR(a, b, c, d) { if ([a, b, c, d].some(x => x === 0)) { a += .5; b += .5; c += .5; d += .5; } return { y: Math.log(a * d / (b * c)), v: 1 / a + 1 / b + 1 / c + 1 / d }; }
  /* ---------- τ² kestiricileri ---------- */
  function fe(y, v) { const w = v.map(x => 1 / x), sw = w.reduce((a, b) => a + b, 0), mu = w.reduce((s, x, i) => s + x * y[i], 0) / sw, Q = w.reduce((s, x, i) => s + x * sq(y[i] - mu), 0); return { mu, se: Math.sqrt(1 / sw), Q, sw, w }; }
  function tauDL(y, v) { const f = fe(y, v), k = y.length, c = f.sw - f.w.reduce((s, x) => s + x * x, 0) / f.sw; return Math.max(0, (f.Q - (k - 1)) / c); }
  const Qt = (y, v, t2) => { const w = v.map(x => 1 / (x + t2)), sw = w.reduce((a, b) => a + b, 0), mu = w.reduce((s, x, i) => s + x * y[i], 0) / sw; return w.reduce((s, x, i) => s + x * sq(y[i] - mu), 0); };
  function tauPM(y, v) { const k = y.length; if (Qt(y, v, 0) <= k - 1) return 0; let lo = 0, hi = 1; while (Qt(y, v, hi) > k - 1 && hi < 1e8) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Qt(y, v, m) > k - 1) lo = m; else hi = m; } return (lo + hi) / 2; }
  /* REML (X tasarım matrisiyle; meta-regresyonda da kullanılır) */
  function remlLL(y, v, X, t2) { const w = v.map(x => 1 / (x + t2)), p = X[0].length, XtWX = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, x, i) => s + w[i] * x[a] * x[b], 0))), XtWy = Array.from({ length: p }, (_, a) => X.reduce((s, x, i) => s + w[i] * x[a] * y[i], 0)), Ai = LA.inv(XtWX); if (!Ai) return { ll: -Infinity };
    const b = Ai.map(r => r.reduce((s, v2, j) => s + v2 * XtWy[j], 0)), e = y.map((yy, i) => yy - X[i].reduce((s, x, j) => s + x * b[j], 0)), ll = -.5 * v.reduce((s, x) => s + Math.log(x + t2), 0) - .5 * Math.log(LA.det(XtWX)) - .5 * e.reduce((s, x, i) => s + w[i] * x * x, 0); return { ll, b, Ai, e, w }; }
  function tauREML(y, v, X) { X = X || y.map(() => [1]); const f = t => -remlLL(y, v, X, t).ll; let hi = Math.max(1, 10 * (Math.max(...y) - Math.min(...y)) ** 2); let a = 0, b = hi; const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a), fc = f(c), fd = f(d);
    for (let i = 0; i < 200; i++) { if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = f(c); } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = f(d); } } let t = (a + b) / 2; if (f(0) <= f(t)) t = 0;
    /* ince ayar: Fisher puanlaması */ for (let it = 0; it < 50 && t > 0; it++) { const r = remlLL(y, v, X, t), w = r.w, P = (i, j) => (i === j ? w[i] : 0) - w[i] * w[j] * X[i].reduce((s, x, a2) => s + x * r.Ai[a2].reduce((s2, z, b2) => s2 + z * X[j][b2], 0), 0);
      const k = y.length, Py = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => P(i, j)).reduce((s, x, j) => s + x * y[j], 0)); let trP = 0, trPP = 0; const PM = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => P(i, j))); for (let i = 0; i < k; i++) { trP += PM[i][i]; for (let j = 0; j < k; j++) trPP += PM[i][j] * PM[j][i]; }
      const yPPy = Py.reduce((s, x) => s + x * x, 0), step = (yPPy - trP) / trPP; const t2 = Math.max(0, t + step); if (Math.abs(t2 - t) < 1e-12) { t = t2; break; } t = t2; }
    return t; }
  /* ---------- ana model ---------- */
  function meta(y, v, opt = {}) {
    const k = y.length, yontem = opt.yontem || 'REML', f = fe(y, v), dfQ = k - 1;
    const t2 = yontem === 'FE' ? 0 : yontem === 'DL' ? tauDL(y, v) : yontem === 'PM' ? tauPM(y, v) : tauREML(y, v);
    const w = v.map(x => 1 / (x + t2)), sw = w.reduce((a, b) => a + b, 0), mu = w.reduce((s, x, i) => s + x * y[i], 0) / sw; let se = Math.sqrt(1 / sw), dist = 'z', df = Infinity;
    if (opt.kh && yontem !== 'FE' && k > 1) { const q = w.reduce((s, x, i) => s + x * sq(y[i] - mu), 0) / (k - 1); se = Math.sqrt(q / sw); dist = 't'; df = k - 1; }
    const crit = dist === 't' ? qt(.975, df) : Z, stat = mu / se, p = dist === 't' ? 2 * (1 - pt(Math.abs(stat), df)) : 2 * (1 - pnorm(Math.abs(stat)));
    const I2 = f.Q > dfQ ? (f.Q - dfQ) / f.Q : 0, H2 = dfQ > 0 ? f.Q / dfQ : NaN, pi = k > 2 && yontem !== 'FE' ? [mu - qt(.975, k - 2) * Math.sqrt(t2 + se * se), mu + qt(.975, k - 2) * Math.sqrt(t2 + se * se)] : null;
    const agirlik = w.map(x => 100 * x / sw);
    return { k, mu, se, lo: mu - crit * se, hi: mu + crit * se, stat, p, dist, df, t2, tau: Math.sqrt(t2), Q: f.Q, dfQ, pQ: pchisqUpper(f.Q, dfQ), I2, H2, pi, agirlik, yontem, fe: f };
  }
  /* ---------- yayın yanlılığı ---------- */
  function egger(y, v) { const k = y.length, se = v.map(Math.sqrt), Y = y.map((x, i) => x / se[i]), Xp = se.map(s => 1 / s), mx = mean(Xp), my = mean(Y), sxx = Xp.reduce((s, x) => s + sq(x - mx), 0), b1 = Xp.reduce((s, x, i) => s + (x - mx) * (Y[i] - my), 0) / sxx, b0 = my - b1 * mx;
    const rss = Y.reduce((s, yy, i) => s + sq(yy - b0 - b1 * Xp[i]), 0), s2 = rss / (k - 2), se0 = Math.sqrt(s2 * (1 / k + mx * mx / sxx)), t = b0 / se0; return { b0, se0, t, df: k - 2, p: 2 * (1 - pt(Math.abs(t), k - 2)), b1 }; }
  function begg(y, v) { const f = fe(y, v), vs = v.map(x => x - 1 / f.sw), ys = y.map((x, i) => (x - f.mu) / Math.sqrt(Math.max(1e-12, vs[i]))), r = ST.kendall(ys, v); return r; }
  function kirpDoldur(y, v, opt = {}) { const k = y.length, model = o => meta(o.y, o.v, opt), e0 = egger(y, v), sag = opt.taraf ? opt.taraf === 'sag' : e0.b0 > 0; /* sag: eksik çalışmalar solda → sağdan kırp */
    const yy = sag ? y.slice() : y.map(x => -x); let k0 = 0, mu = model({ y: yy, v }).mu;
    for (let it = 0; it < 50; it++) { const ord = yy.map((x, i) => i).sort((a, b) => yy[a] - yy[b]), kalan = ord.slice(0, k - k0), m = model({ y: kalan.map(i => yy[i]), v: kalan.map(i => v[i]) }).mu, e = yy.map(x => x - m), ra = e.map((x, i) => i).sort((a, b) => Math.abs(e[a]) - Math.abs(e[b])), rank = new Array(k); ra.forEach((i, r) => rank[i] = r + 1);
      const Tn = e.reduce((s, x, i) => s + (x > 0 ? rank[i] : 0), 0), L0 = (4 * Tn - k * (k + 1)) / (2 * k - 1), yeni = Math.max(0, Math.round(L0)); mu = m; if (yeni === k0) break; k0 = Math.min(yeni, k - 2); }
    const ord = yy.map((x, i) => i).sort((a, b) => yy[a] - yy[b]), kirp = ord.slice(k - k0), dy = kirp.map(i => 2 * mu - yy[i]), dv = kirp.map(i => v[i]), Y = [...yy, ...dy], V = [...v, ...dv], son = model({ y: Y, v: V });
    const ters = x => sag ? x : -x; return { k0, taraf: sag ? 'sol' : 'sağ', dolgu: dy.map(ters), dolguV: dv, mu: ters(son.mu), lo: sag ? son.lo : -son.hi, hi: sag ? son.hi : -son.lo, p: son.p }; }
  /* ---------- alt grup ve meta-regresyon ---------- */
  function altGrup(y, v, g, opt = {}) { const lv = [...new Set(g)], G = lv.map(l => { const ix = y.map((_, i) => i).filter(i => g[i] === l); return { l, n: ix.length, m: ix.length > 1 ? meta(ix.map(i => y[i]), ix.map(i => v[i]), opt) : { mu: y[ix[0]], se: Math.sqrt(v[ix[0]]), lo: y[ix[0]] - Z * Math.sqrt(v[ix[0]]), hi: y[ix[0]] + Z * Math.sqrt(v[ix[0]]), p: 2 * (1 - pnorm(Math.abs(y[ix[0]] / Math.sqrt(v[ix[0]])))), I2: 0, t2: 0, k: 1 } }; });
    const ww = G.map(x => 1 / sq(x.m.se)), sw = ww.reduce((a, b) => a + b, 0), mm = G.reduce((s, x, i) => s + ww[i] * x.m.mu, 0) / sw, Qb = G.reduce((s, x, i) => s + ww[i] * sq(x.m.mu - mm), 0); return { G, Qb, df: G.length - 1, p: pchisqUpper(Qb, G.length - 1) }; }
  /* karma etkiler meta-regresyonu. o.yontem: REML | DL | PM | FE ; o.kh: Knapp-Hartung (t ve F) */
  const mrQE = (y, v, X) => { const r = remlLL(y, v, X, 0); return r.Ai ? { r, Q: y.reduce((s, yy, i) => s + sq(yy - X[i].reduce((t, x, j) => t + x * r.b[j], 0)) / v[i], 0) } : null; };
  function mrTau(y, v, X, yontem) { const k = y.length, p = X[0].length; if (yontem === 'FE') return 0; if (yontem === 'REML') return tauREML(y, v, X); const { r, Q } = mrQE(y, v, X);
    if (yontem === 'DL') { const w = v.map(x => 1 / x); let iz = w.reduce((a, b) => a + b, 0); for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) iz -= r.Ai[a][b] * X.reduce((s, x, i) => s + w[i] * w[i] * x[a] * x[b], 0); return Math.max(0, (Q - (k - p)) / iz); }
    const f = t => mrQE(y, v.map(x => x + t), X).Q; if (f(0) <= k - p) return 0; let lo = 0, hi = 1; while (f(hi) > k - p && hi < 1e8) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) > k - p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function metaReg(y, v, Xm, ad, o = {}) { const X = Xm.map(r => [1, ...r]), p = X[0].length, k = y.length, yontem = o.yontem || 'REML', E = mrQE(y, v, X); if (!E) return null; const t2 = mrTau(y, v, X, yontem), r = remlLL(y, v, X, t2), t20 = mrTau(y, v, y.map(() => [1]), yontem), QE = E.Q, dfE = k - p, kh = !!o.kh && yontem !== 'FE';
    const s2 = kh ? y.reduce((s, yy, i) => s + sq(yy - X[i].reduce((t, x, j) => t + x * r.b[j], 0)) / (v[i] + t2), 0) / dfE : 1, V = r.Ai.map(q => Array.from(q, x => x * s2)), se = V.map((q, j) => Math.sqrt(q[j])), kr = kh ? qt(.975, dfE) : Z, pd = z => 2 * (1 - (kh ? pt(Math.abs(z), dfE) : pnorm(Math.abs(z))));
    const bs = r.b.slice(1), Vi = LA.inv(V.slice(1).map(row => row.slice(1))), QM = Vi ? bs.reduce((s, x, a) => s + x * Vi[a].reduce((t, z, c) => t + z * bs[c], 0), 0) : NaN;
    return { coefs: r.b.map((b, j) => ({ name: j ? ad[j - 1] : '(Kesişim)', b, se: se[j], z: b / se[j], p: pd(b / se[j]), lo: b - kr * se[j], hi: b + kr * se[j] })), t2, kh, QM: kh ? QM / (p - 1) : QM, dfM: p - 1, pM: kh ? ST.pfUpper(QM / (p - 1), p - 1, dfE) : pchisqUpper(QM, p - 1), QE, dfE, pE: pchisqUpper(QE, dfE), I2: QE > 0 ? Math.max(0, (QE - dfE) / QE) : 0, R2: t20 > 0 ? Math.max(0, (t20 - t2) / t20) : 0 }; }
  function birakBir(y, v, opt) { return y.map((_, i) => { const yy = y.filter((_, j) => j !== i), vv = v.filter((_, j) => j !== i); return meta(yy, vv, opt); }); }
  return { esSMD, esCor, esOR, meta, tauDL, tauPM, tauREML, egger, begg, kirpDoldur, altGrup, metaReg, birakBir };
})());
