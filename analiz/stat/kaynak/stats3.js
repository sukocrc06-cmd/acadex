/* ===== Acadex Stat — Faz 3: doğrusal cebir ve model motoru ===== */
const LA = (() => {
  'use strict';
  const zeros = (r, c) => Array.from({ length: r }, () => new Float64Array(c));
  const T = A => { const r = A.length, c = A[0].length, B = zeros(c, r); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) B[j][i] = A[i][j]; return B; };
  const mul = (A, B) => { const r = A.length, k = B.length, c = B[0].length, C = zeros(r, c); for (let i = 0; i < r; i++) { const Ai = A[i], Ci = C[i]; for (let t = 0; t < k; t++) { const a = Ai[t]; if (a === 0) continue; const Bt = B[t]; for (let j = 0; j < c; j++) Ci[j] += a * Bt[j]; } } return C; };
  const crossp = (A, B) => { const n = A.length, p = A[0].length, q = B[0].length, C = zeros(p, q); for (let i = 0; i < n; i++) { const a = A[i], b = B[i]; for (let j = 0; j < p; j++) { const aj = a[j]; if (aj === 0) continue; const Cj = C[j]; for (let k = 0; k < q; k++) Cj[k] += aj * b[k]; } } return C; }; // A'B
  function inv(M) { // Gauss-Jordan, kısmi pivot; tekilse null
    const n = M.length, A = M.map((r, i) => { const x = new Float64Array(2 * n); for (let j = 0; j < n; j++) x[j] = r[j]; x[n + i] = 1; return x; });
    const scale = Math.max(...M.map((r, i) => Math.abs(r[i])), 1e-300);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-11 * scale) return null; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; for (let j = 0; j < 2 * n; j++) A[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; } }
    return A.map(r => r.slice(n));
  }
  function det(M) { const n = M.length, A = M.map(r => Float64Array.from(r)); let d = 1; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (A[p][c] === 0) return 0; if (p !== c) { [A[c], A[p]] = [A[p], A[c]]; d = -d; } d *= A[c][c]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let j = c; j < n; j++) A[r][j] -= f * A[c][j]; } } return d; }
  function chol(M) { const n = M.length, L = zeros(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = M[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (s <= 0) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; } return L; }
  function eigSym(M) { // Jacobi; özdeğerler azalan
    const n = M.length, A = M.map(r => Float64Array.from(r)), V = zeros(n, n); for (let i = 0; i < n; i++) V[i][i] = 1;
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]); const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)); const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
    return { values: idx.map(i => A[i][i]), vectors: idx.map(i => V.map(r => r[i])) };
  }
  // genelleştirilmiş: E^-1 H özdeğerleri (E pozitif tanımlı)
  function eigGen(H, E) { const L = chol(E); if (!L) return null; const Li = inv(L); return eigSym(mul(mul(Li, H), T(Li))).values.map(v => Math.max(0, v)); }
  const trace = M => M.reduce((a, r, i) => a + r[i], 0);
  return { zeros, T, mul, crossp, inv, det, chol, eigSym, eigGen, trace };
})();

Object.assign(ST, (() => {
  'use strict';
  const { pt, qt, pnorm, pchisqUpper, pfUpper } = ST;
  const sq = x => x * x;

  /* ---------- OLS (çoklu Y) ---------- */
  function ols(X, Y) { // X: n×p, Y: n×q
    const XtX = LA.crossp(X, X), XtXi = LA.inv(XtX); if (!XtXi) return null;
    const B = LA.mul(XtXi, LA.crossp(X, Y)), n = X.length, q = Y[0].length;
    const E = LA.zeros(q, q); const fit = LA.mul(X, B);
    for (let i = 0; i < n; i++) for (let a = 0; a < q; a++) { const ra = Y[i][a] - fit[i][a]; for (let b = 0; b < q; b++) E[a][b] += ra * (Y[i][b] - fit[i][b]); }
    return { B, XtXi, E, fit, dfe: n - X[0].length };
  }
  const dropCols = (X, cols) => { const keep = X[0].map((_, j) => j).filter(j => !cols.includes(j)); return X.map(r => Float64Array.from(keep, j => r[j])); };

  /* ---------- tasarım (etki kodlaması, tam faktöriyel) ---------- */
  function design(n, factors, covs) { // factors: [{name, codes: Array(n) seviye indeksi, L}], covs: [{name, vals}]
    const cols = [Float64Array.from({ length: n }, () => 1)], terms = [{ name: '(Sabit)', cols: [0], kind: 'int' }];
    const fcols = factors.map(f => { const cc = []; for (let l = 0; l < f.L - 1; l++) cc.push(Float64Array.from(f.codes, c => c === l ? 1 : c === f.L - 1 ? -1 : 0)); return cc; });
    const F = factors.length;
    const masks = [...Array((1 << F) - 1).keys()].map(m => m + 1).sort((a, b) => popc(a) - popc(b) || a - b);
    for (const mask of masks) {
      const members = factors.map((_, i) => i).filter(i => mask & (1 << i));
      let prods = [Float64Array.from({ length: n }, () => 1)];
      for (const i of members) { const nxt = []; for (const p of prods) for (const c of fcols[i]) nxt.push(Float64Array.from(p, (v, r) => v * c[r])); prods = nxt; }
      const idx = prods.map(p => { cols.push(p); return cols.length - 1; });
      terms.push({ name: members.map(i => factors[i].name).join(' × '), cols: idx, kind: 'factor', members });
    }
    covs.forEach(c => { cols.push(Float64Array.from(c.vals)); terms.push({ name: c.name, cols: [cols.length - 1], kind: 'cov' }); });
    const X = Array.from({ length: n }, (_, i) => Float64Array.from(cols, c => c[i]));
    return { X, terms, p: cols.length, fcols };
  }
  const popc = m => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };

  /* ---------- GLM (tek / çok değişkenli), Tip III ---------- */
  function glm(Y, factors, covs) { // Y: n×q
    const n = Y.length, q = Y[0].length, D = design(n, factors, covs), full = ols(D.X, Y);
    if (!full) return { error: 'Model tekil (boş hücre veya doğrusal bağımlı yordayıcı olabilir).' };
    const Tu0 = LA.crossp(Y, Y);
    const effects = D.terms.map(t => { let Ered; if (t.cols.length === D.p) Ered = Tu0; else { const red = ols(dropCols(D.X, t.cols), Y); Ered = red ? red.E : null; } const H = Ered ? Ered.map((r, a) => r.map((v, b) => v - full.E[a][b])) : null; return { ...t, df: t.cols.length, H }; });
    // düzeltilmiş model & toplam
    const ym = Array.from({ length: q }, (_, a) => Y.reduce((s, r) => s + r[a], 0) / n);
    const Tc = LA.zeros(q, q); Y.forEach(r => { for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) Tc[a][b] += (r[a] - ym[a]) * (r[b] - ym[b]); });
    const Tu = LA.zeros(q, q); Y.forEach(r => { for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) Tu[a][b] += r[a] * r[b]; });
    const model = Tc.map((r, a) => r.map((v, b) => v - full.E[a][b]));
    return { D, full, effects, Tc, Tu, model, n, q, dfModel: D.p - 1, dfe: full.dfe, factorsL: factors.map(f => f.L) };
  }
  function uniTable(g, k = 0) { // k. bağımlı değişken için ANOVA tablosu
    const mse = g.full.E[k][k] / g.dfe, row = (name, ss, df) => { const ms = ss / df, F = ms / mse; return { name, ss, df, ms, F, p: pfUpper(F, df, g.dfe), pe2: ss / (ss + g.full.E[k][k]) }; };
    const rows = [row('Düzeltilmiş model', g.model[k][k], g.dfModel)]; g.effects.forEach(e => rows.push(row(e.name, e.H[k][k], e.df)));
    rows.push({ name: 'Hata', ss: g.full.E[k][k], df: g.dfe, ms: mse }); rows.push({ name: 'Toplam', ss: g.Tu[k][k], df: g.n }); rows.push({ name: 'Düzeltilmiş toplam', ss: g.Tc[k][k], df: g.n - 1 });
    return { rows, mse, r2: g.model[k][k] / g.Tc[k][k], adjR2: 1 - (g.full.E[k][k] / g.dfe) / (g.Tc[k][k] / (g.n - 1)) };
  }
  // Tahmini marjinal ortalamalar: seviye kombinasyonu → L vektörü
  function emm(g, which, levels, covMeans, k = 0) { // which: faktör indeksleri, levels: aynı uzunlukta seviye indeksleri
    const D = g.D, L = new Float64Array(D.p); L[0] = 1;
    const code = (fi, lev) => { const Lf = g.factorsL[fi]; return Array.from({ length: Lf - 1 }, (_, l) => lev === l ? 1 : lev === Lf - 1 ? -1 : 0); };
    D.terms.forEach(t => {
      if (t.kind === 'cov') { L[t.cols[0]] = covMeans[t.name]; return; }
      if (t.kind !== 'factor') return; if (!t.members.every(i => which.includes(i))) return;
      let prods = [1]; for (const i of t.members) { const c = code(i, levels[which.indexOf(i)]); const nx = []; for (const p of prods) for (const v of c) nx.push(p * v); prods = nx; }
      t.cols.forEach((ci, j) => L[ci] = prods[j]);
    });
    const est = L.reduce((s, v, j) => s + v * g.full.B[j][k], 0); let v = 0; for (let a = 0; a < D.p; a++) for (let b = 0; b < D.p; b++) v += L[a] * g.full.XtXi[a][b] * L[b];
    const se = Math.sqrt(v * g.full.E[k][k] / g.dfe), tc = qt(.975, g.dfe); return { est, se, lo: est - tc * se, hi: est + tc * se, L };
  }
  function contrastL(g, L1, L2, k = 0) { const L = L1.map((v, j) => v - L2[j]); const d = L.reduce((s, v, j) => s + v * g.full.B[j][k], 0); let v = 0; for (let a = 0; a < L.length; a++) for (let b = 0; b < L.length; b++) v += L[a] * g.full.XtXi[a][b] * L[b]; const se = Math.sqrt(v * g.full.E[k][k] / g.dfe), t = d / se; return { d, se, t, p: 2 * (1 - pt(Math.abs(t), g.dfe)) }; }

  /* ---------- çok değişkenli testler ---------- */
  function mvTests(H, E, dfh, dfe) {
    const p = H.length, ev = LA.eigGen(H, E); if (!ev) return null;
    const s = Math.min(p, dfh), m = (Math.abs(p - dfh) - 1) / 2, nn = (dfe - p - 1) / 2;
    const pillai = ev.reduce((a, l) => a + l / (1 + l), 0), wilks = ev.reduce((a, l) => a / (1 + l), 1), hot = ev.reduce((a, l) => a + l, 0), roy = ev[0] || 0;
    const out = [];
    { const df1 = s * (2 * m + s + 1), df2 = s * (2 * nn + s + 1), F = (2 * nn + s + 1) / (2 * m + s + 1) * pillai / (s - pillai); out.push({ name: 'Pillai izi', v: pillai, F, df1, df2, p: pfUpper(F, df1, df2), pe2: pillai / s }); }
    { const r = dfe - (p - dfh + 1) / 2, u = (p * dfh - 2) / 4, t = (p * p + dfh * dfh - 5) > 0 ? Math.sqrt((p * p * dfh * dfh - 4) / (p * p + dfh * dfh - 5)) : 1; const df1 = p * dfh, df2 = r * t - 2 * u, lw = Math.pow(wilks, 1 / t), F = (1 - lw) / lw * df2 / df1; out.push({ name: 'Wilks lambda', v: wilks, F, df1, df2, p: pfUpper(F, df1, df2), pe2: 1 - lw }); }
    { const df1 = s * (2 * m + s + 1), df2 = 2 * (s * nn + 1), F = df2 * hot / (s * s * (2 * m + s + 1)); out.push({ name: 'Hotelling izi', v: hot, F, df1, df2, p: pfUpper(F, df1, df2), pe2: (hot / s) / (1 + hot / s) }); }
    { const df1 = Math.max(p, dfh), df2 = dfe - df1 + dfh, F = roy * df2 / df1; out.push({ name: 'Roy en büyük kök', v: roy, F, df1, df2, p: pfUpper(F, df1, df2), pe2: roy / (1 + roy), upper: true }); }
    return out;
  }
  function boxM(groups) { // groups: [n_i × p] matrisler
    const g = groups.length, p = groups[0][0].length, N = groups.reduce((a, x) => a + x.length, 0);
    const covs = groups.map(G => { const n = G.length, m = Array.from({ length: p }, (_, a) => G.reduce((s, r) => s + r[a], 0) / n), S = LA.zeros(p, p); G.forEach(r => { for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) S[a][b] += (r[a] - m[a]) * (r[b] - m[b]); }); return S.map(row => row.map(v => v / (n - 1))); });
    const Sp = LA.zeros(p, p); groups.forEach((G, i) => { for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) Sp[a][b] += (G.length - 1) * covs[i][a][b] / (N - g); });
    const ld = M => Math.log(LA.det(M)); if (covs.some(S => !(LA.det(S) > 0))) return null;
    const M = (N - g) * ld(Sp) - groups.reduce((a, G, i) => a + (G.length - 1) * ld(covs[i]), 0);
    const sumInv = groups.reduce((a, G) => a + 1 / (G.length - 1), 0), c1 = (sumInv - 1 / (N - g)) * (2 * p * p + 3 * p - 1) / (6 * (p + 1) * (g - 1));
    const c2 = (groups.reduce((a, G) => a + 1 / sq(G.length - 1), 0) - 1 / sq(N - g)) * (p - 1) * (p + 2) / (6 * (g - 1));
    const df1 = p * (p + 1) * (g - 1) / 2; let F, df2;
    if (c2 - c1 * c1 > 0) { df2 = (df1 + 2) / (c2 - c1 * c1); const b = df1 / (1 - c1 - df1 / df2); F = M / b; } else { df2 = (df1 + 2) / (c1 * c1 - c2); const b = df2 / (1 - c1 + 2 / df2); F = df2 * M / (df1 * (b - M)); }
    return { M, F, df1, df2, p: pfUpper(F, df1, df2), chi: M * (1 - c1), pchi: pchisqUpper(M * (1 - c1), df1) };
  }

  /* ---------- tekrarlı ölçümler ---------- */
  function polyContrasts(k) { // ortonormal polinom karşıtlıkları (k × k-1)
    const x = Array.from({ length: k }, (_, i) => i + 1); let basis = [x.map(() => 1)];
    for (let d = 1; d < k; d++) { let v = x.map(t => Math.pow(t, d)); for (const b of basis) { const pr = v.reduce((s, vi, i) => s + vi * b[i], 0) / b.reduce((s, bi) => s + bi * bi, 0); v = v.map((vi, i) => vi - pr * b[i]); } basis.push(v); }
    return basis.slice(1).map(b => { const nrm = Math.sqrt(b.reduce((s, v) => s + v * v, 0)); return b.map(v => v / nrm); });
  }
  function rmAnova(Ymat, between) { // Ymat: n × k; between: {name, codes, L} veya null
    const n = Ymat.length, k = Ymat[0].length, C = polyContrasts(k); // (k-1) × k
    const Z = Ymat.map(r => Float64Array.from(C, c => c.reduce((s, cv, j) => s + cv * r[j], 0)));
    const Mv = Ymat.map(r => Float64Array.of(r.reduce((a, b) => a + b, 0) / Math.sqrt(k)));
    const facs = between ? [between] : [];
    const gw = glm(Z, facs, []), gb = glm(Mv, facs, []); if (gw.error || gb.error) return { error: gw.error || gb.error };
    const p = k - 1, E = gw.full.E, dfe = gw.dfe, trE = LA.trace(E), S = E.map(r => r.map(v => v / dfe));
    // Mauchly
    let mauchly = null; if (p > 1) { const W = LA.det(S) / Math.pow(LA.trace(S) / p, p); const f = 1 - (2 * p * p + p + 2) / (6 * p * dfe); const chi = -f * dfe * Math.log(W), df = p * (p + 1) / 2 - 1; mauchly = { W, chi, df, p: pchisqUpper(chi, df) }; }
    const gg = p > 1 ? sq(LA.trace(S)) / (p * S.reduce((a, r) => a + r.reduce((b, v) => b + v * v, 0), 0)) : 1;
    const gN = between ? between.L : 1, hf = p > 1 ? Math.min(1, (n * p * gg - 2) / (p * (dfe - p * gg))) : 1, lb = 1 / p;
    const within = gw.effects.filter(e => e.kind !== 'cov').map(e => { const name = e.kind === 'int' ? 'Ölçüm' : `Ölçüm × ${e.name}`; const ss = LA.trace(e.H), df = e.df * p; const rows = [['Küresellik varsayıldı', 1], ['Greenhouse-Geisser', gg], ['Huynh-Feldt', hf], ['Alt sınır', lb]].map(([lab, eps]) => { const d1 = df * eps, d2 = dfe * p * eps, F = (ss / df) / (trE / (dfe * p)); return { lab, eps, ss, df: d1, ms: ss / d1, F, p: pfUpper(F, d1, d2), pe2: ss / (ss + trE), d2 }; }); return { name, rows, mv: mvTests(e.H, E, e.df, dfe), dfh: e.df }; });
    const err = [['Küresellik varsayıldı', 1], ['Greenhouse-Geisser', gg], ['Huynh-Feldt', hf], ['Alt sınır', lb]].map(([lab, eps]) => ({ lab, ss: trE, df: dfe * p * eps, ms: trE / (dfe * p * eps) }));
    const bt = uniTable(gb); const btw = { rows: bt.rows.filter(r => r.name !== 'Düzeltilmiş model' && r.name !== 'Toplam' && r.name !== 'Düzeltilmiş toplam'), mse: bt.mse };
    return { k, n, mauchly, gg, hf, lb, within, err, between: btw, dfe };
  }

  /* ---------- doğrusal regresyon ---------- */
  function linreg(y, Xp, names) { // Xp: n × k (sabitsiz)
    const n = y.length, k = Xp[0] ? Xp[0].length : 0, X = Xp.map(r => Float64Array.from([1, ...r])), Y = y.map(v => [v]);
    const f = ols(X, Y); if (!f) return null;
    const ym = y.reduce((a, b) => a + b, 0) / n, sst = y.reduce((a, v) => a + sq(v - ym), 0), sse = f.E[0][0], ssr = sst - sse, dfe = n - k - 1, mse = sse / dfe;
    const r2 = ssr / sst, adj = 1 - (1 - r2) * (n - 1) / dfe, F = k ? (ssr / k) / mse : NaN;
    const sdy = Math.sqrt(sst / (n - 1)), sdx = Array.from({ length: k }, (_, j) => { const m = Xp.reduce((a, r) => a + r[j], 0) / n; return Math.sqrt(Xp.reduce((a, r) => a + sq(r[j] - m), 0) / (n - 1)); });
    const tc = qt(.975, dfe);
    let vif = []; if (k > 1) { const R = Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) => ST.pearson(Xp.map(r => r[a]), Xp.map(r => r[b])).r)); const Ri = LA.inv(R); vif = Ri ? Ri.map((r, i) => r[i]) : Array(k).fill(NaN); } else vif = [1];
    const coefs = f.B.map((b, j) => { const se = Math.sqrt(f.XtXi[j][j] * mse), t = b[0] / se; const o = { name: j ? names[j - 1] : '(Sabit)', b: b[0], se, t, p: 2 * (1 - pt(Math.abs(t), dfe)), lo: b[0] - tc * se, hi: b[0] + tc * se };
      if (j) { o.beta = b[0] * sdx[j - 1] / sdy; o.zero = ST.pearson(Xp.map(r => r[j - 1]), y).r; o.partial = t / Math.sqrt(t * t + dfe); o.part = t * Math.sqrt((1 - r2) / dfe); o.vif = vif[j - 1]; o.tol = 1 / vif[j - 1]; } return o; });
    // tanılar
    const res = y.map((v, i) => v - f.fit[i][0]); let dwN = 0; for (let i = 1; i < n; i++) dwN += sq(res[i] - res[i - 1]);
    const h = X.map(r => { let s = 0; for (let a = 0; a < r.length; a++) for (let b = 0; b < r.length; b++) s += r[a] * f.XtXi[a][b] * r[b]; return s; });
    const cook = res.map((e, i) => sq(e) / ((k + 1) * mse) * h[i] / sq(1 - h[i])), sres = res.map(e => e / Math.sqrt(mse)), stud = res.map((e, i) => e / Math.sqrt(mse * (1 - h[i])));
    const pred = f.fit.map(r => r[0]), pm = ym, psd = Math.sqrt(pred.reduce((a, v) => a + sq(v - pm), 0) / (n - 1));
    return { n, k, r: Math.sqrt(r2), r2, adj, see: Math.sqrt(mse), sst, ssr, sse, dfe, mse, F, pF: k ? pfUpper(F, k, dfe) : NaN, coefs, dw: dwN / sse, res, pred, zpred: pred.map(v => psd > 0 ? (v - pm) / psd : 0), sres, stud, cook, lev: h.map(v => v - 1 / n), mahal: h.map(v => (n - 1) * (v - 1 / n)) };
  }
  function stepwise(y, Xall, names, pin = .05, pout = .10) {
    let cur = [], steps = [], guard = 0;
    while (guard++ < 50) {
      let best = null; for (let j = 0; j < names.length; j++) { if (cur.includes(j)) continue; const m = linreg(y, Xall.map(r => [...cur, j].map(c => r[c])), [...cur, j].map(c => names[c])); if (!m) continue; const c = m.coefs[m.coefs.length - 1]; if (c.p < pin && (!best || c.p < best.p)) best = { j, p: c.p }; }
      if (!best) break; cur.push(best.j); steps.push({ add: names[best.j], vars: cur.slice() });
      const m = linreg(y, Xall.map(r => cur.map(c => r[c])), cur.map(c => names[c])); const worst = m.coefs.slice(1).map((c, i) => ({ i, p: c.p })).sort((a, b) => b.p - a.p)[0];
      if (worst && worst.p > pout && cur.length > 1) { const rem = cur.splice(worst.i, 1)[0]; steps.push({ remove: names[rem], vars: cur.slice() }); }
    }
    return steps;
  }

  /* ---------- lojistik regresyon (ikili) ---------- */
  const sigm = z => z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
  function logit(y, Xp, names) { // y 0/1
    const n = y.length, X = Xp.map(r => Float64Array.from([1, ...r])), p = X[0].length; let b = new Float64Array(p); const ybar = y.reduce((a, v) => a + v, 0) / n; b[0] = Math.log(ybar / (1 - ybar));
    let ll = -Infinity, iter = 0, conv = false, cov;
    const LL = bb => { let s = 0; for (let i = 0; i < n; i++) { const z = X[i].reduce((a, v, j) => a + v * bb[j], 0); s += y[i] ? -Math.log1p(Math.exp(-z)) : -Math.log1p(Math.exp(z)); } return s; };
    ll = LL(b);
    for (iter = 1; iter <= 25; iter++) {
      const g = new Float64Array(p), Hm = LA.zeros(p, p);
      for (let i = 0; i < n; i++) { const z = X[i].reduce((a, v, j) => a + v * b[j], 0), mu = sigm(z), w = mu * (1 - mu), r = y[i] - mu; for (let a = 0; a < p; a++) { g[a] += X[i][a] * r; for (let c = 0; c < p; c++) Hm[a][c] += w * X[i][a] * X[i][c]; } }
      const Hi = LA.inv(Hm); if (!Hi) break; cov = Hi; let step = Hi.map(r => r.reduce((a, v, j) => a + v * g[j], 0)), t = 1, nb, nll;
      for (let h = 0; h < 20; h++) { nb = b.map((v, j) => v + t * step[j]); nll = LL(nb); if (nll >= ll - 1e-12) break; t /= 2; }
      const d = nll - ll; b = Float64Array.from(nb); ll = nll; if (Math.abs(d) < 1e-10 * (Math.abs(ll) + 1)) { conv = true; break; }
    }
    { const Hm = LA.zeros(p, p); for (let i = 0; i < n; i++) { const mu = sigm(X[i].reduce((a, v, j) => a + v * b[j], 0)), w = mu * (1 - mu); for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) Hm[a][c] += w * X[i][a] * X[i][c]; } cov = LA.inv(Hm); }
    const ll0 = n * (ybar * Math.log(ybar) + (1 - ybar) * Math.log(1 - ybar)), chi = 2 * (ll - ll0), df = p - 1;
    const cs = 1 - Math.exp(2 * (ll0 - ll) / n), nag = cs / (1 - Math.exp(2 * ll0 / n));
    const coefs = Array.from(b, (bj, j) => { const se = cov ? Math.sqrt(cov[j][j]) : NaN, w = sq(bj / se); return { name: j ? names[j - 1] : '(Sabit)', b: bj, se, wald: w, df: 1, p: pchisqUpper(w, 1), or: Math.exp(bj), lo: Math.exp(bj - 1.959963984540054 * se), hi: Math.exp(bj + 1.959963984540054 * se) }; });
    const prob = X.map(r => sigm(r.reduce((a, v, j) => a + v * b[j], 0)));
    return { n, b, cov, ll, ll0, m2ll: -2 * ll, chi, df, pChi: pchisqUpper(chi, df), cs, nag, coefs, prob, conv, iter, sepWarn: coefs.some(c => c.se > 100 || Math.abs(c.b) > 15) };
  }
  function waldGroup(b, cov, idx) { const bb = idx.map(i => b[i]), V = idx.map(i => idx.map(j => cov[i][j])), Vi = LA.inv(V); if (!Vi) return null; let w = 0; for (let a = 0; a < idx.length; a++) for (let c = 0; c < idx.length; c++) w += bb[a] * Vi[a][c] * bb[c]; return { wald: w, df: idx.length, p: pchisqUpper(w, idx.length) }; }
  function hosmerLemeshow(y, prob, g = 10) {
    const o = prob.map((p, i) => [p, y[i]]).sort((a, b) => a[0] - b[0]), n = o.length, groups = []; let i = 0;
    for (let k = 1; k <= g && i < n; k++) { let end = Math.round(k * n / g); while (end < n && end > 0 && o[end][0] === o[end - 1][0]) end++; if (k === g) end = n; if (end <= i) continue; groups.push(o.slice(i, end)); i = end; }
    let chi = 0; const rows = groups.map(G => { const ob1 = G.reduce((a, r) => a + r[1], 0), ex1 = G.reduce((a, r) => a + r[0], 0), nn = G.length; chi += sq(ob1 - ex1) / ex1 + sq((nn - ob1) - (nn - ex1)) / (nn - ex1); return { n: nn, o1: ob1, e1: ex1, o0: nn - ob1, e0: nn - ex1 }; });
    const df = groups.length - 2; return { chi, df, p: pchisqUpper(chi, df), rows };
  }

  /* ---------- multinomial lojistik ---------- */
  function mnlogit(yIdx, K, Xp, names) { // yIdx 0..K-1, referans = K-1
    const n = yIdx.length, X = Xp.map(r => Float64Array.from([1, ...r])), p = X[0].length, P = (K - 1) * p; let b = new Float64Array(P);
    const probs = bb => X.map(x => { const e = [0]; const z = []; for (let k = 0; k < K - 1; k++) z.push(x.reduce((a, v, j) => a + v * bb[k * p + j], 0)); const mx = Math.max(0, ...z); const ez = z.map(v => Math.exp(v - mx)), den = ez.reduce((a, v) => a + v, 0) + Math.exp(-mx); return [...ez.map(v => v / den), Math.exp(-mx) / den]; });
    const LL = bb => probs(bb).reduce((a, pr, i) => a + Math.log(Math.max(1e-300, pr[yIdx[i]])), 0);
    let ll = LL(b), conv = false, Hi;
    for (let it = 0; it < 50; it++) {
      const pr = probs(b), g = new Float64Array(P), Hm = LA.zeros(P, P);
      for (let i = 0; i < n; i++) for (let k = 0; k < K - 1; k++) { const r = (yIdx[i] === k ? 1 : 0) - pr[i][k]; for (let a = 0; a < p; a++) { g[k * p + a] += r * X[i][a]; for (let l = 0; l < K - 1; l++) { const w = pr[i][k] * ((k === l ? 1 : 0) - pr[i][l]); for (let c = 0; c < p; c++) Hm[k * p + a][l * p + c] += w * X[i][a] * X[i][c]; } } }
      Hi = LA.inv(Hm); if (!Hi) break; const step = Hi.map(r => r.reduce((a, v, j) => a + v * g[j], 0)); let t = 1, nb, nll;
      for (let h = 0; h < 20; h++) { nb = b.map((v, j) => v + t * step[j]); nll = LL(nb); if (nll >= ll - 1e-12) break; t /= 2; }
      const d = nll - ll; b = Float64Array.from(nb); ll = nll; if (Math.abs(d) < 1e-10 * (Math.abs(ll) + 1)) { conv = true; break; }
    }
    { const pr = probs(b), Hm = LA.zeros(P, P); for (let i = 0; i < n; i++) for (let k = 0; k < K - 1; k++) for (let a = 0; a < p; a++) for (let l = 0; l < K - 1; l++) { const w = pr[i][k] * ((k === l ? 1 : 0) - pr[i][l]); for (let c = 0; c < p; c++) Hm[k * p + a][l * p + c] += w * X[i][a] * X[i][c]; } Hi = LA.inv(Hm); }
    const cnt = new Array(K).fill(0); yIdx.forEach(v => cnt[v]++); const ll0 = cnt.reduce((a, c) => a + (c ? c * Math.log(c / n) : 0), 0);
    const coefs = []; for (let k = 0; k < K - 1; k++) for (let j = 0; j < p; j++) { const ix = k * p + j, bj = b[ix], se = Hi ? Math.sqrt(Hi[ix][ix]) : NaN, w = sq(bj / se); coefs.push({ k, name: j ? names[j - 1] : '(Sabit)', b: bj, se, wald: w, p: pchisqUpper(w, 1), or: Math.exp(bj), lo: Math.exp(bj - 1.96 * se), hi: Math.exp(bj + 1.96 * se) }); }
    const chi = 2 * (ll - ll0), df = P - (K - 1); const cs = 1 - Math.exp(2 * (ll0 - ll) / n);
    return { n, K, p, b, ll, ll0, chi, df, pChi: pchisqUpper(chi, df), cs, nag: cs / (1 - Math.exp(2 * ll0 / n)), mcf: 1 - ll / ll0, coefs, conv, probs: probs(b) };
  }

  /* ---------- sıralı lojistik (kümülatif logit, SPSS PLUM parametrelemesi) ---------- */
  function ordinal(yIdx, J, Xp, names) {
    const n = yIdx.length, k = Xp[0] ? Xp[0].length : 0, P = J - 1 + k; const cnt = new Array(J).fill(0); yIdx.forEach(v => cnt[v]++);
    const th0 = []; let cum = 0; for (let j = 0; j < J - 1; j++) { cum += cnt[j] / n; th0.push(Math.log(cum / (1 - cum))); }
    let par = Float64Array.from([...th0, ...new Array(k).fill(0)]);
    const LL = pp => { let s = 0; for (let i = 0; i < n; i++) { for (let j = 1; j < J - 1; j++) if (pp[j] <= pp[j - 1]) return -Infinity; const eta = Xp[i].reduce((a, v, j) => a + v * pp[J - 1 + j], 0), y = yIdx[i]; const up = y < J - 1 ? sigm(pp[y] - eta) : 1, lo = y > 0 ? sigm(pp[y - 1] - eta) : 0; s += Math.log(Math.max(1e-300, up - lo)); } return s; };
    const grad = pp => { const g = new Float64Array(P); for (let i = 0; i < n; i++) { const eta = Xp[i].reduce((a, v, j) => a + v * pp[J - 1 + j], 0), y = yIdx[i]; const Fu = y < J - 1 ? sigm(pp[y] - eta) : 1, Fl = y > 0 ? sigm(pp[y - 1] - eta) : 0, fu = y < J - 1 ? Fu * (1 - Fu) : 0, fl = y > 0 ? Fl * (1 - Fl) : 0, pr = Math.max(1e-300, Fu - Fl); if (y < J - 1) g[y] += fu / pr; if (y > 0) g[y - 1] -= fl / pr; for (let j = 0; j < k; j++) g[J - 1 + j] += -(fu - fl) / pr * Xp[i][j]; } return g; };
    const hess = pp => { const h = 1e-5, Hm = LA.zeros(P, P); for (let a = 0; a < P; a++) { const p1 = Float64Array.from(pp), p2 = Float64Array.from(pp); p1[a] += h; p2[a] -= h; const g1 = grad(p1), g2 = grad(p2); for (let c = 0; c < P; c++) Hm[a][c] = (g1[c] - g2[c]) / (2 * h); } for (let a = 0; a < P; a++) for (let c = a + 1; c < P; c++) { const m = (Hm[a][c] + Hm[c][a]) / 2; Hm[a][c] = Hm[c][a] = m; } return Hm; };
    let ll = LL(par), conv = false;
    for (let it = 0; it < 60; it++) { const g = grad(par), Hm = hess(par).map(r => r.map(v => -v)); const Hi = LA.inv(Hm); if (!Hi) break; const step = Hi.map(r => r.reduce((a, v, j) => a + v * g[j], 0)); let t = 1, np, nll; for (let h = 0; h < 30; h++) { np = par.map((v, j) => v + t * step[j]); nll = LL(np); if (nll >= ll - 1e-12) break; t /= 2; } const d = nll - ll; par = Float64Array.from(np); ll = nll; if (Math.abs(d) < 1e-11 * (Math.abs(ll) + 1)) { conv = true; break; } }
    const cov = LA.inv(hess(par).map(r => r.map(v => -v)));
    const ll0 = cnt.reduce((a, c) => a + (c ? c * Math.log(c / n) : 0), 0), chi = 2 * (ll - ll0), cs = 1 - Math.exp(2 * (ll0 - ll) / n);
    const z = 1.959963984540054, coefs = Array.from(par, (v, j) => { const se = cov ? Math.sqrt(cov[j][j]) : NaN, w = sq(v / se); return { name: j < J - 1 ? null : names[j - (J - 1)], th: j < J - 1 ? j : null, b: v, se, wald: w, p: pchisqUpper(w, 1), lo: v - z * se, hi: v + z * se }; });
    return { n, J, k, par, ll, ll0, chi, df: k, pChi: pchisqUpper(chi, k), cs, nag: cs / (1 - Math.exp(2 * ll0 / n)), mcf: 1 - ll / ll0, coefs, conv, m2ll: -2 * ll, m2ll0: -2 * ll0 };
  }
  return { ols, design, glm, uniTable, emm, contrastL, mvTests, boxM, polyContrasts, rmAnova, linreg, stepwise, logit, waldGroup, hosmerLemeshow, mnlogit, ordinal, sigm };
})());
