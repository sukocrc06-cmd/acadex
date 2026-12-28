/* ===== Acadex Stat — Faz 12 istatistik çekirdeği: hoca incelemesi, 1. tur (28.12.2026) =====
   satter    : REML karma modelde Satterthwaite serbestlik derecesi (tek katsayı t, çok katsayı F; Fai ve Cornelius, 1996)
   delong    : aynı kişilerde ölçülen iki ROC eğrisinin karşılaştırılması (DeLong vd., 1988)
   wilson, tani : tanı testi ölçütleri; oranlarda Wilson, LR ve odds oranında logaritmik güven aralığı
   fleiss, kripp, aiken : çok puanlayıcılı uyum ve kapsam geçerliği
   pDuzelt   : Bonferroni, Holm, Benjamini-Hochberg
   Referans: R lmerTest 3.1-3, pROC 1.18.5, Python krippendorff, statsmodels; tests/analiz-hoca.js */
Object.assign(ST, (() => {
  'use strict';
  const { pnorm, pt, qt, pfUpper, variance, mean } = ST, Z = 1.959963984540054, sq = x => x * x;

  /* par: [σ², göreli Cholesky öğeleri θ…]; m2(par) = −2 kısıtlı log olabilirlik; C(par) = sabit etkilerin kovaryans matrisi.
     θ = 0 sınırında sapma işlevi θ'ya göre çifttir: gradyan sıfırdır, tekil yön özdeğerle ayıklanır. */
  function satter(par, m2, C, b) {
    const k = par.length, tm = Math.max(...par.slice(1).map(Math.abs), 1e-3), h0 = par.map((v, i) => 1e-3 * (i ? Math.max(Math.abs(v), .1 * tm) : v));
    const kay = d => par.map((v, i) => v + (d[i] || 0)), Hh = c => { const h = h0.map(x => x * c), H = LA.zeros(k, k), f0 = m2(par);
      for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { let v; if (i === j) v = (m2(kay({ [i]: h[i] })) - 2 * f0 + m2(kay({ [i]: -h[i] }))) / sq(h[i]);
        else v = (m2(kay({ [i]: h[i], [j]: h[j] })) - m2(kay({ [i]: h[i], [j]: -h[j] })) - m2(kay({ [i]: -h[i], [j]: h[j] })) + m2(kay({ [i]: -h[i], [j]: -h[j] }))) / (4 * h[i] * h[j]);
        H[i][j] = H[j][i] = v; } return H; };
    const H1 = Hh(1), H2 = Hh(2), sc = par.map((v, i) => i ? tm : v), Hs = H1.map((r, i) => Array.from(r, (v, j) => ((4 * v - H2[i][j]) / 3) * sc[i] * sc[j])); if (Hs.some(r => r.some(v => !isFinite(v)))) return null;
    const ez = LA.eigSym(Hs), mx = ez.values[0]; if (!(mx > 0)) return null;
    const A = Array.from({ length: k }, () => new Array(k).fill(0)); let tekil = 0;
    ez.values.forEach((l, q) => { if (!(l > 1e-5 * mx)) { tekil++; return; } for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) A[i][j] += 2 * ez.vectors[q][i] * ez.vectors[q][j] / l * sc[i] * sc[j]; });
    const C0 = C(par), dC = par.map((_, i) => { const t = c => { const h = h0[i] * c, u = C(kay({ [i]: h })), d = C(kay({ [i]: -h })); return u.map((r, a) => Array.from(r, (v, z) => (v - d[a][z]) / (2 * h))); }, t1 = t(1), t2 = t(2); return t1.map((r, a) => r.map((v, z) => (4 * v - t2[a][z]) / 3)); });
    const kare = (M, l) => { let s = 0; for (let i = 0; i < l.length; i++) if (l[i]) for (let j = 0; j < l.length; j++) if (l[j]) s += l[i] * M[i][j] * l[j]; return s; };
    const nu = l => { const f = kare(C0, l), g = dC.map(M => kare(M, l)); let v = 0; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) v += g[i] * A[i][j] * g[j]; return v > 0 ? 2 * f * f / v : Infinity; };
    const p = b.length, birim = j => Array.from({ length: p }, (_, i) => i === j ? 1 : 0);
    const F = ix => { const q = ix.length, ol = Math.max(...ix.map(i => C0[i][i])), e = LA.eigSym(ix.map(i => ix.map(j => C0[i][j] / ol))), vs = []; let T = 0; if (!(e.values[q - 1] > 1e-12 * e.values[0])) return null;
      for (let m = 0; m < q; m++) { const l = new Array(p).fill(0); ix.forEach((i, a) => { l[i] = e.vectors[m][a]; }); const lb = l.reduce((s, x, i) => s + x * b[i], 0); T += lb * lb / (e.values[m] * ol); vs.push(nu(l)); }
      let df; if (q === 1) df = vs[0]; else if (vs.every(v => Math.abs(v - vs[0]) < 1e-8 * vs[0])) df = vs[0]; else if (vs.some(v => v <= 2)) df = 2; else { const E = vs.reduce((s, v) => s + (isFinite(v) ? v / (v - 2) : 1), 0); df = E > q ? 2 * E / (E - q) : Infinity; }
      const Fv = T / q; return { F: Fv, df1: q, df2: df, p: pfUpper(Fv, q, Math.min(df, 1e7)) }; };
    return { df: b.map((_, j) => nu(birim(j))), F, tekil };
  }
  const satterKatsayi = (coefs, S) => coefs.map((c, j) => { const df = Math.min(S.df[j], 1e7), t = c.b / c.se, q = qt(.975, df); return Object.assign({}, c, { df: S.df[j], t, p: 2 * (1 - pt(Math.abs(t), df)), lo: c.b - q * c.se, hi: c.b + q * c.se }); });

  /* ---------- ROC eğrilerinin karşılaştırılması ---------- */
  function delong(pos, neg) { // pos[t][i], neg[t][j]: aynı kişilerin t. testteki değerleri (sıra her testte aynı)
    const T = pos.length, m = pos[0].length, n = neg[0].length, V10 = [], V01 = [], A = [];
    for (let t = 0; t < T; t++) { const a = new Array(m).fill(0), c = new Array(n).fill(0); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const s = pos[t][i] > neg[t][j] ? 1 : pos[t][i] === neg[t][j] ? .5 : 0; a[i] += s; c[j] += s; } V10.push(a.map(x => x / n)); V01.push(c.map(x => x / m)); A.push(mean(V10[t])); }
    const kov = (x, y) => { const a = mean(x), c = mean(y); return x.reduce((s, v, i) => s + (v - a) * (y[i] - c), 0) / (x.length - 1); };
    const S = A.map((_, a) => A.map((_, c) => kov(V10[a], V10[c]) / m + kov(V01[a], V01[c]) / n)), cift = [];
    for (let a = 0; a < T; a++) for (let c = a + 1; c < T; c++) { const d = A[a] - A[c], v = S[a][a] + S[c][c] - 2 * S[a][c], se = Math.sqrt(Math.max(0, v)), z = se > 1e-12 ? d / se : NaN; cift.push({ a, c, d, se, z, p: 2 * (1 - pnorm(Math.abs(z))), lo: d - Z * se, hi: d + Z * se }); }
    return { auc: A, S, cift };
  }

  /* ---------- tanı testi ölçütleri ---------- */
  const wilson = (k, n) => { if (!(n > 0)) return { v: NaN, lo: NaN, hi: NaN }; const p = k / n, z2 = Z * Z, o = p + z2 / (2 * n), y = Z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)), d = 1 + z2 / n; return { v: p, lo: Math.max(0, (o - y) / d), hi: Math.min(1, (o + y) / d) }; };
  function tani(DP, YN, YP, DN, pi) {
    const H = DP + YN, S = DN + YP, n = H + S, duy = wilson(DP, H), ozg = wilson(DN, S), u = (v, se) => ({ v, lo: isFinite(se) ? v * Math.exp(-Z * se) : NaN, hi: isFinite(se) ? v * Math.exp(Z * se) : NaN }), yok = { v: NaN, lo: NaN, hi: NaN };
    const r = { n, H, S, duy, ozg, ppd: wilson(DP, DP + YP), npd: wilson(DN, DN + YN), dogru: wilson(DP + DN, n), J: duy.v + ozg.v - 1, sik: H / n,
      lrA: YP > 0 && H > 0 ? u(duy.v / (1 - ozg.v), Math.sqrt(1 / DP - 1 / H + 1 / YP - 1 / S)) : yok, lrE: DN > 0 && H > 0 ? u((1 - duy.v) / ozg.v, Math.sqrt(1 / YN - 1 / H + 1 / DN - 1 / S)) : yok,
      or: DP && YN && YP && DN ? u(DP * DN / (YP * YN), Math.sqrt(1 / DP + 1 / YN + 1 / YP + 1 / DN)) : yok };
    if (pi > 0 && pi < 1) { r.pi = pi; r.ppdPi = duy.v * pi / (duy.v * pi + (1 - ozg.v) * (1 - pi)); r.npdPi = ozg.v * (1 - pi) / ((1 - duy.v) * pi + ozg.v * (1 - pi)); }
    return r;
  }

  /* ---------- çok puanlayıcılı uyum ---------- */
  function fleiss(M) { // M: birim × puanlayıcı, eksiksiz
    const N = M.length, k = M[0].length, kat = [...new Set(M.flat())], ni = M.map(r => kat.map(c => r.filter(x => x === c).length)), Pi = ni.map(r => (r.reduce((s, v) => s + v * v, 0) - k) / (k * (k - 1)));
    const Po = mean(Pi), pj = kat.map((_, j) => ni.reduce((s, r) => s + r[j], 0) / (N * k)), Pe = pj.reduce((s, v) => s + v * v, 0), pq = pj.map(v => v * (1 - v)), top = pq.reduce((a, c) => a + c, 0);
    const K = (Po - Pe) / (1 - Pe), se0 = Math.sqrt(2 * (top * top - pj.reduce((s, v) => s + v * (1 - v) * (1 - 2 * v), 0)) / (N * k * (k - 1))) / top, z = K / se0;
    const sej = Math.sqrt(2 / (N * k * (k - 1))), kj = kat.map((c, j) => { const v = 1 - ni.reduce((s, r) => s + r[j] * (k - r[j]), 0) / (N * k * (k - 1) * pq[j]); return { c, oran: pj[j], k: v, z: v / sej, p: 2 * (1 - pnorm(Math.abs(v / sej))) }; });
    return { k: K, Po, Pe, se0, z, p: 2 * (1 - pnorm(Math.abs(z))), kat: kj, N, r: k };
  }
  function kripp(U, duzey = 'nominal') { // U: birim başına geçerli puanlar dizisi (eksikler çıkarılmış)
    const B = U.filter(u => u.length > 1); if (!B.length) return null; const kat = [...new Set(B.flat())]; if (duzey !== 'nominal') kat.sort((a, b) => a - b); const q = kat.length, ix = new Map(kat.map((c, i) => [c, i])), o = Array.from({ length: q }, () => new Float64Array(q));
    B.forEach(u => { const f = new Map(); u.forEach(x => f.set(ix.get(x), (f.get(ix.get(x)) || 0) + 1)); f.forEach((a, i) => f.forEach((b, j) => { o[i][j] += (i === j ? a * (a - 1) : a * b) / (u.length - 1); })); });
    const nc = o.map(r => r.reduce((a, b) => a + b, 0)), n = nc.reduce((a, b) => a + b, 0), kum = []; nc.reduce((s, v, i) => (kum[i] = s + v), 0);
    const d2 = (i, j) => i === j ? 0 : duzey === 'nominal' ? 1 : duzey === 'ordinal' ? sq(kum[Math.max(i, j)] - (Math.min(i, j) ? kum[Math.min(i, j) - 1] : 0) - (nc[i] + nc[j]) / 2) : duzey === 'ratio' ? (kat[i] + kat[j] ? sq((kat[i] - kat[j]) / (kat[i] + kat[j])) : 0) : sq(kat[i] - kat[j]);
    let Do = 0, De = 0; for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) if (i !== j) { const d = d2(i, j); Do += o[i][j] * d; De += nc[i] * nc[j] * d; } Do /= n; De /= n * (n - 1);
    return { a: De > 0 ? 1 - Do / De : NaN, Do, De, n, birim: B.length, q };
  }
  function krippBoot(U, duzey, B, seed) { const r = ST.rng(seed), D = U.filter(u => u.length > 1), n = D.length, a = []; for (let b = 0; b < B; b++) { const x = kripp(Array.from({ length: n }, () => D[Math.floor(r() * n)]), duzey); if (x && isFinite(x.a)) a.push(x.a); } a.sort((x, y) => x - y); return a.length < B / 2 ? null : { lo: a[Math.round(.025 * (a.length - 1))], hi: a[Math.round(.975 * (a.length - 1))], B: a.length }; }

  /* ---------- Aiken V ---------- */
  function aiken(v, lo, hi) { // v: bir maddeye verilen puanlar; güven aralığı: Penfield ve Giacobbi (2004); p: eş olasılıklı puanlamada kesin üst kuyruk (Aiken, 1985)
    const k = v.length, c = Math.round(hi - lo) + 1, S = v.reduce((s, x) => s + (x - lo), 0), m = k * (c - 1), V = S / m, z2 = Z * Z, kk = Z * Math.sqrt(4 * m * V * (1 - V) + z2), alt = (2 * m * V + z2 - kk) / (2 * (m + z2)), ust = (2 * m * V + z2 + kk) / (2 * (m + z2));
    let f = [1]; for (let i = 0; i < k; i++) { const g = new Array(f.length + c - 1).fill(0); f.forEach((p, a) => { for (let j = 0; j < c; j++) g[a + j] += p / c; }); f = g; }
    return { V, lo: Math.max(0, alt), hi: Math.min(1, ust), p: Math.min(1, f.slice(Math.round(S)).reduce((a, b) => a + b, 0)), k, c };
  }

  /* ---------- p değeri düzeltmeleri ---------- */
  function pDuzelt(P) {
    const m = P.length, s = P.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), holm = new Array(m), bh = new Array(m); let u = 0;
    s.forEach(([p, i], r) => { u = Math.max(u, (m - r) * p); holm[i] = Math.min(1, u); }); u = 1; for (let r = m - 1; r >= 0; r--) { u = Math.min(u, m / (r + 1) * s[r][0]); bh[s[r][1]] = u; }
    return { bonf: P.map(p => Math.min(1, m * p)), holm, bh, m };
  }
  /* tek yönlü ANOVA çoklu karşılaştırmaları: LSD p'lerine Holm / BH */
  Object.assign(ST.PH_AD, { holm: 'Holm', bh: 'Benjamini-Hochberg' }); const _ph2 = ST.postHoc;
  function postHoc(groups, method, alpha, ctrl) { if (method !== 'holm' && method !== 'bh') return _ph2(groups, method, alpha, ctrl);
    const L = _ph2(groups, 'lsd', alpha), tek = L.filter(x => x.i < x.j), d = pDuzelt(tek.map(x => x.p))[method], m = new Map(tek.map((x, q) => [x.i + '|' + x.j, d[q]])); return L.map(x => Object.assign({}, x, { p: m.get(Math.min(x.i, x.j) + '|' + Math.max(x.i, x.j)) })); }
  return { satter, satterKatsayi, delong, wilson, tani, fleiss, kripp, krippBoot, aiken, pDuzelt, postHoc };
})());
