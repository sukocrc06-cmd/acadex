/* ==========================================================================
   Acadex PLS · ek yöntemler (pls-ek.js), Faz 5–6 · 20.12.2026
   SmartPLS 4'ün PLS-SEM dışındaki modüllerinin karşılığı (ürün adında SmartPLS geçmez):
   - Doğrusal regresyon (EKK; klasik ya da HC3 S.H.; standartlaştırılmış β, VIF; isteğe bağlı yüzdelik bootstrap)
   - İkili lojistik regresyon (Newton-Raphson / IRLS; Wald, olasılık oranı, LR χ², Cox-Snell, Nagelkerke, McFadden,
     Hosmer-Lemeshow, sınıflandırma tablosu; ayrışma uyarısı)
   - GSCA (Hwang ve Takane, 2004; alternatif en küçük kareler): ağırlık, yük, yol, FIT, AFIT, FIT_M, FIT_S; bootstrap
   - PROCESS modelleri Acadex SEM'in sem-process.js'inden (PRC) ortak kullanılır; burada yalnız onun istediği
     t/F dağılımları SEMM adıyla sağlanır (PLS sayfasında SEM motoru yok).
   DOM'suz; Node'da da çalışır. Doğrulama: tests/fixtures/pls-regresyon.json (statsmodels 0.15).
   ========================================================================== */
const PLSE = (() => {
  'use strict';
  /* ---------- dağılımlar ---------- */
  function lgamma(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + Math.log((2.5066282746310005 * s) / x); }
  function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - (qab * x) / qap; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) { const m2 = 2 * m; let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return h; }
  /* düzenlenmiş eksik beta I_x(a, b) */
  function betai(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b; }
  const ptIki = (t, nu) => (!isFinite(t) ? 0 : betai(nu / 2, 0.5, nu / (nu + t * t)));
  const pF = (f, d1, d2) => (!(f > 0) ? 1 : betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * f)));
  /* düzenlenmiş üst eksik gama Q(a, x) → χ² üst kuyruk */
  function gammaQ(a, x) { if (x <= 0) return 1; if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let n = 0; n < 500; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break; } return 1 - s * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; }
  const pKi = (x, df) => gammaQ(df / 2, x / 2);
  const pZIki = (z) => 2 * (1 - pnorm2(Math.abs(z)));
  function pnorm2(z) { /* erfc ile yüksek doğruluk */ return 0.5 * erfc(-z / Math.SQRT2); }
  function erfc(x) { /* erfc(x) = Q(1/2, x²) */ return x >= 0 ? gammaQ(0.5, x * x) : 2 - gammaQ(0.5, x * x); }
  function qt(p, nu) { let lo = 0, hi = 1e3; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (ptIki(m, nu) > 2 * (1 - p)) lo = m; else hi = m; } return (lo + hi) / 2; }
  const qz = (p) => { let lo = -10, hi = 10; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (pnorm2(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
  /* ---------- matris ---------- */
  function ters(A) { const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
      for (let r = 0; r < n; r++) if (r !== c && M[r][c]) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; } } return M.map((r) => r.slice(n)); }
  const ort = (v) => v.reduce((s, x) => s + x, 0) / v.length, ss = (v) => { const m = ort(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)); };
  const uretec = (tohum) => { let a = tohum >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const yuzdelik = (v, q) => { const s = [...v].sort((a, b) => a - b), h = (s.length - 1) * q, l = Math.floor(h); return s[l] + (h - l) * ((s[Math.min(l + 1, s.length - 1)]) - s[l]); };
  /* ---------- veri: liste bazında tam vaka ---------- */
  function sutunlar(veri, adlar) { const ix = adlar.map((a) => { const j = veri.ad.indexOf(a); if (j < 0) throw new Error(`"${a}" veride yok.`); return j; }), N = veri.cols[0].length, sat = [];
    for (let i = 0; i < N; i++) if (ix.every((j) => { const v = veri.cols[j][i]; return v !== null && v !== undefined && isFinite(v); })) sat.push(i);
    return { sat, C: ix.map((j) => sat.map((i) => +veri.cols[j][i])) }; }
  /* EKK: X satırları (sabit dahil) */
  function ekk(X, y, hc3) { const n = X.length, k = X[0].length, XtX = Array.from({ length: k }, () => new Array(k).fill(0)), Xty = new Array(k).fill(0);
    for (let i = 0; i < n; i++) { const x = X[i]; for (let a = 0; a < k; a++) { Xty[a] += x[a] * y[i]; for (let b = a; b < k; b++) XtX[a][b] += x[a] * x[b]; } } for (let a = 0; a < k; a++) for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a];
    const I = ters(XtX); if (!I) return null; const b = I.map((r) => r.reduce((s, v, j) => s + v * Xty[j], 0)), e = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * b[j], 0)), sse = e.reduce((s, v) => s + v * v, 0), my = ort(y), sst = y.reduce((s, v) => s + (v - my) ** 2, 0), df2 = n - k, mse = sse / df2;
    let V; if (!hc3) V = I.map((r) => r.map((v) => v * mse)); else { const M = Array.from({ length: k }, () => new Array(k).fill(0)); for (let i = 0; i < n; i++) { const x = X[i], hx = I.map((r) => r.reduce((s, v, j) => s + v * x[j], 0)), h = x.reduce((s, v, j) => s + v * hx[j], 0), w = (e[i] / (1 - h)) ** 2; for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) M[a][c] += w * x[a] * x[c]; } V = I.map((r) => M[0].map((_, c) => r.reduce((s, v, j) => s + v * (M[j].reduce((t, m, q) => t + m * I[q][c], 0)), 0))); }
    return { b, V, se: V.map((r, i) => Math.sqrt(Math.max(r[i], 0))), e, sse, sst, R2: 1 - sse / sst, df2, mse, n, k }; }

  /* ---------- doğrusal regresyon ---------- */
  function regresyon(veri, y, xs, o = {}) { if (!xs.length) throw new Error('En az bir bağımsız değişken seçin.'); if (xs.includes(y)) throw new Error('Bağımlı değişken bağımsızlar arasında olamaz.');
    const { sat, C } = sutunlar(veri, [y, ...xs]), n = sat.length, k = xs.length + 1; if (n <= k + 1) throw new Error(`Tam vaka sayısı (${n}) yetersiz.`);
    const Y = C[0], X = sat.map((_, i) => [1, ...xs.map((_, j) => C[j + 1][i])]), f = ekk(X, Y, !!o.hc3); if (!f) throw new Error('Bağımsız değişkenler arasında tam doğrusal bağımlılık var (tekil matris).');
    const guven = o.guven || 0.95, tk = qt(1 - (1 - guven) / 2, f.df2), sy = ss(Y), sx = xs.map((_, j) => ss(C[j + 1]));
    const katsayi = ['(Sabit)', ...xs].map((ad, i) => { const t = f.b[i] / f.se[i]; return { ad, b: f.b[i], se: f.se[i], t, p: ptIki(t, f.df2), alt: f.b[i] - tk * f.se[i], ust: f.b[i] + tk * f.se[i], beta: i ? (f.b[i] * sx[i - 1]) / sy : null }; });
    /* model F: klasikte (SSR/q)/MSE; HC3'te Wald */ const q = xs.length; let F; if (!o.hc3) F = ((f.sst - f.sse) / q) / f.mse; else { const idx = xs.map((_, j) => j + 1), Vs = ters(idx.map((a) => idx.map((c) => f.V[a][c]))), bb = idx.map((a) => f.b[a]); F = Vs ? bb.reduce((s, v, a) => s + v * Vs[a].reduce((t, w, c) => t + w * bb[c], 0), 0) / q : NaN; }
    const vif = xs.map((_, j) => { if (xs.length < 2) return 1; const yy = C[j + 1], XX = sat.map((_, i) => [1, ...xs.map((__, m) => C[m + 1][i]).filter((__, m) => m !== j)]), g = ekk(XX, yy, false); return g ? 1 / Math.max(1e-12, 1 - g.R2) : Infinity; });
    let dw = 0; for (let i = 1; i < n; i++) dw += (f.e[i] - f.e[i - 1]) ** 2; dw /= f.sse;
    const sonuc = { tur: 'regresyon', y, xs, n, eksik: veri.cols[0].length - n, R2: f.R2, R2d: 1 - ((1 - f.R2) * (n - 1)) / f.df2, R: Math.sqrt(Math.max(f.R2, 0)), F, df1: q, df2: f.df2, pF: pF(F, q, f.df2), see: Math.sqrt(f.mse), dw, katsayi, vif, hc3: !!o.hc3, guven,
      aic: n * Math.log(f.sse / n) + 2 * k, bic: n * Math.log(f.sse / n) + Math.log(n) * k };
    if (o.B > 0) { const rnd = uretec(o.tohum || 1), M = []; for (let b = 0; b < o.B; b++) { const ix = Array.from({ length: n }, () => Math.floor(rnd() * n)), g = ekk(ix.map((i) => X[i]), ix.map((i) => Y[i]), false); if (g) M.push(g.b); if (o.ilerle && b % 100 === 99) o.ilerle(b + 1, o.B); }
      sonuc.boot = { B: o.B, gecerli: M.length, tohum: o.tohum || 1 }; katsayi.forEach((c, i) => { const v = M.map((r) => r[i]); c.bootSE = ss(v); c.bootAlt = yuzdelik(v, (1 - guven) / 2); c.bootUst = yuzdelik(v, 1 - (1 - guven) / 2); }); }
    return sonuc; }

  /* ---------- ikili lojistik regresyon ---------- */
  function lojistik(veri, y, xs, o = {}) { if (!xs.length) throw new Error('En az bir bağımsız değişken seçin.'); const { sat, C } = sutunlar(veri, [y, ...xs]), n = sat.length, k = xs.length + 1;
    const deg = [...new Set(C[0])].sort((a, b) => a - b); if (deg.length !== 2) throw new Error(`Bağımlı değişken iki değerli olmalı ("${y}" ${deg.length} farklı değer alıyor).`);
    const Y = C[0].map((v) => (v === deg[1] ? 1 : 0)), X = sat.map((_, i) => [1, ...xs.map((_, j) => C[j + 1][i])]);
    const uydur = (X, Y) => { const n_ = X.length; let b = new Array(k).fill(0), H = null, it = 0, LL = -Infinity, ayrisma = false;
      for (; it < 100; it++) { const p = X.map((x) => 1 / (1 + Math.exp(-x.reduce((s, v, j) => s + v * b[j], 0)))), g = new Array(k).fill(0), M = Array.from({ length: k }, () => new Array(k).fill(0));
        for (let i = 0; i < n_; i++) { const w = p[i] * (1 - p[i]), r = Y[i] - p[i]; for (let a = 0; a < k; a++) { g[a] += X[i][a] * r; for (let c = a; c < k; c++) M[a][c] += w * X[i][a] * X[i][c]; } } for (let a = 0; a < k; a++) for (let c = 0; c < a; c++) M[a][c] = M[c][a];
        H = ters(M); if (!H) { ayrisma = true; break; } const d = H.map((r) => r.reduce((s, v, j) => s + v * g[j], 0)); b = b.map((v, j) => v + d[j]); if (Math.max(...d.map(Math.abs)) < 1e-10) { it++; break; } if (Math.max(...b.map(Math.abs)) > 30) { ayrisma = true; break; } }
      const p = X.map((x) => 1 / (1 + Math.exp(-x.reduce((s, v, j) => s + v * b[j], 0)))); LL = Y.reduce((s, v, i) => s + (v ? Math.log(Math.max(p[i], 1e-300)) : Math.log(Math.max(1 - p[i], 1e-300))), 0);
      if (H) { const M = Array.from({ length: k }, () => new Array(k).fill(0)); for (let i = 0; i < n_; i++) { const w = p[i] * (1 - p[i]); for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) M[a][c] += w * X[i][a] * X[i][c]; } H = ters(M) || H; }
      return { b, H, LL, p, it, ayrisma }; };
    const f = uydur(X, Y); if (!f.H) throw new Error('Model kestirilemedi (tekil bilgi matrisi; tam ayrışma ya da doğrusal bağımlılık).');
    const n1 = Y.reduce((s, v) => s + v, 0), p0 = n1 / n, LL0 = n1 * Math.log(p0) + (n - n1) * Math.log(1 - p0), guven = o.guven || 0.95, zk = qz(1 - (1 - guven) / 2);
    const katsayi = ['(Sabit)', ...xs].map((ad, i) => { const se = Math.sqrt(f.H[i][i]), z = f.b[i] / se; return { ad, b: f.b[i], se, wald: z * z, z, p: pZIki(z), or: Math.exp(f.b[i]), orAlt: Math.exp(f.b[i] - zk * se), orUst: Math.exp(f.b[i] + zk * se) }; });
    const LR = 2 * (f.LL - LL0), cs = 1 - Math.exp((2 * (LL0 - f.LL)) / n), ng = cs / (1 - Math.exp((2 * LL0) / n));
    const kes = o.kesim || 0.5; let tp = 0, tn = 0, fp = 0, fn = 0; f.p.forEach((p, i) => { const t = p >= kes ? 1 : 0; if (t && Y[i]) tp++; else if (t) fp++; else if (Y[i]) fn++; else tn++; });
    /* Hosmer-Lemeshow: tahmine göre sıralı 10 eşit grup (artıkla) */ const sira = f.p.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), G = Math.min(10, Math.floor(n / 5)); let hl = 0; const hlT = [];
    for (let gi = 0; gi < G; gi++) { const a = Math.floor((gi * n) / G), z = Math.floor(((gi + 1) * n) / G), grp = sira.slice(a, z), O1 = grp.reduce((s, [, i]) => s + Y[i], 0), E1 = grp.reduce((s, [p]) => s + p, 0), m = grp.length; hl += (O1 - E1) ** 2 / Math.max(E1, 1e-12) + (m - O1 - (m - E1)) ** 2 / Math.max(m - E1, 1e-12); hlT.push({ n: m, O1, E1 }); }
    const sonuc = { tur: 'lojistik', y, xs, deg, n, n1, eksik: veri.cols[0].length - n, iter: f.it, ayrisma: f.ayrisma, katsayi, LL: f.LL, LL0, m2LL: -2 * f.LL, m2LL0: -2 * LL0, LR, dfLR: xs.length, pLR: pKi(LR, xs.length), coxSnell: cs, nagelkerke: ng, mcfadden: 1 - f.LL / LL0, aic: -2 * f.LL + 2 * k, bic: -2 * f.LL + Math.log(n) * k,
      sinif: { kes, tp, tn, fp, fn, dogru: (tp + tn) / n, duyarlilik: tp / Math.max(1, tp + fn), ozgulluk: tn / Math.max(1, tn + fp) }, hl: { chi2: hl, df: G - 2, p: pKi(hl, G - 2), gruplar: hlT }, guven };
    if (o.B > 0) { const rnd = uretec(o.tohum || 1), M = []; for (let b = 0; b < o.B; b++) { const ix = Array.from({ length: n }, () => Math.floor(rnd() * n)), g = uydur(ix.map((i) => X[i]), ix.map((i) => Y[i])); if (g.H && !g.ayrisma) M.push(g.b); if (o.ilerle && b % 50 === 49) o.ilerle(b + 1, o.B); }
      sonuc.boot = { B: o.B, gecerli: M.length, tohum: o.tohum || 1 }; katsayi.forEach((c, i) => { const v = M.map((r) => r[i]); c.bootSE = ss(v); c.bootAlt = yuzdelik(v, (1 - guven) / 2); c.bootUst = yuzdelik(v, 1 - (1 - guven) / 2); }); }
    return sonuc; }

  /* ---------- GSCA (Hwang ve Takane, 2004) ----------
     Ölçüt: f = Σ_yansıtıcı gösterge ||z_k − γ_j c_k||² + Σ_içsel yapı ||γ_h − Σ b γ_j||², γ_j = Z_j w_j, γ′γ = N.
     ALS: (1) Γ verilince yükler c = γ′z/N, yollar EKK; (2) her blok için f γ_j'de ikinci derece: a‖γ‖² − 2γ′t → w_j = (Z_j′Z_j)⁻¹Z_j′t / a, sonra γ_j birim varyansa ölçeklenir.
     Biçimlendirici göstergelerin yükü yoktur (ölçüm ölçütüne girmez). FIT = 1 − f / SS(ZV); AFIT = 1 − (1 − FIT)·d₀/d₁, d₀ = N·T, d₁ = d₀ − serbest parametre. */
  function gscaCekirdek(model, Z, gAd, o = {}) { const Y = model.yapilar, J = Y.length, N = Z[0].length, yi = new Map(Y.map((y, j) => [y.ad, j])), maxIt = o.maxIter || 500, tol = o.tol || 1e-9;
    const blk = Y.map((y) => y.gostergeler.map((g) => { const p = gAd.indexOf(g); if (p < 0) throw new Error(`GSCA: "${g}" yok.`); return p; })), refl = Y.map((y) => y.mod !== 'B'), onc = Y.map(() => []), sonr = Y.map(() => []);
    model.yollar.forEach(([a, b]) => { onc[yi.get(b)].push(yi.get(a)); sonr[yi.get(a)].push(yi.get(b)); });
    const ZtZi = blk.map((p) => ters(p.map((a) => p.map((c) => Z[a].reduce((s, v, n) => s + v * Z[c][n], 0)))));
    if (ZtZi.some((x) => !x)) throw new Error('GSCA: bir blokta göstergeler tam doğrusal bağımlı.');
    const olc = (g) => { const s = Math.sqrt(g.reduce((t, v) => t + v * v, 0) / N) || 1; return g.map((v) => v / s); };
    let W = blk.map((p) => p.map(() => 1)), G = blk.map((p, j) => olc(Array.from({ length: N }, (_, n) => p.reduce((s, a, k) => s + W[j][k] * Z[a][n], 0))));
    let C = [], B = Y.map(() => new Array(J).fill(0)), f0 = Infinity, f = 0, it = 0;
    const katsay = () => { C = blk.map((p, j) => p.map((a) => Z[a].reduce((s, v, n) => s + v * G[j][n], 0) / N)); B = Y.map(() => new Array(J).fill(0));
      for (let h = 0; h < J; h++) { const o_ = onc[h]; if (!o_.length) continue; const M = o_.map((a) => o_.map((c) => G[a].reduce((s, v, n) => s + v * G[c][n], 0))), r = o_.map((a) => G[a].reduce((s, v, n) => s + v * G[h][n], 0)), I = ters(M); if (!I) throw new Error('GSCA: yapısal modelde tekillik.'); o_.forEach((a, k) => (B[a][h] = I[k].reduce((s, v, q) => s + v * r[q], 0))); } };
    const olcut = () => { let fm = 0, fs = 0; for (let j = 0; j < J; j++) { if (refl[j]) blk[j].forEach((a, k) => { for (let n = 0; n < N; n++) fm += (Z[a][n] - C[j][k] * G[j][n]) ** 2; }); if (onc[j].length) for (let n = 0; n < N; n++) { let e = G[j][n]; for (const a of onc[j]) e -= B[a][j] * G[a][n]; fs += e * e; } } return [fm, fs]; };
    for (; it < maxIt; it++) { katsay();
      for (let j = 0; j < J; j++) { let a = 0; const t = new Array(N).fill(0);
        if (refl[j]) blk[j].forEach((p, k) => { a += C[j][k] ** 2; for (let n = 0; n < N; n++) t[n] += C[j][k] * Z[p][n]; });
        if (onc[j].length) { a += 1; for (let n = 0; n < N; n++) { let r = 0; for (const q of onc[j]) r += B[q][j] * G[q][n]; t[n] += r; } }
        for (const h of sonr[j]) { const bjh = B[j][h]; a += bjh * bjh; for (let n = 0; n < N; n++) { let s = G[h][n]; for (const q of onc[h]) if (q !== j) s -= B[q][h] * G[q][n]; t[n] += bjh * s; } }
        if (a < 1e-12) continue; const zt = blk[j].map((p) => Z[p].reduce((s, v, n) => s + v * t[n], 0)); W[j] = ZtZi[j].map((r) => r.reduce((s, v, q) => s + v * zt[q], 0) / a);
        G[j] = Array.from({ length: N }, (_, n) => blk[j].reduce((s, p, k) => s + W[j][k] * Z[p][n], 0)); const sc = Math.sqrt(G[j].reduce((s, v) => s + v * v, 0) / N) || 1; W[j] = W[j].map((v) => v / sc); G[j] = G[j].map((v) => v / sc);
        katsay(); }
      const [fm, fs] = olcut(); f = fm + fs; if (Math.abs(f0 - f) < tol * Math.max(1, f)) { it++; break; } f0 = f; }
    /* işaret: blokta yük (yansıtıcı) ya da ağırlık toplamı pozitif */ for (let j = 0; j < J; j++) { const sgn = (refl[j] ? blk[j].map((a) => Z[a].reduce((s, v, n) => s + v * G[j][n], 0)) : W[j]).reduce((s, v) => s + v, 0); if (sgn < 0) { W[j] = W[j].map((v) => -v); G[j] = G[j].map((v) => -v); } }
    katsay(); const [fm, fs] = olcut(); f = fm + fs;
    let SSm = 0, SSs = 0, Tm = 0, Ts = 0; for (let j = 0; j < J; j++) { if (refl[j]) { SSm += blk[j].length * N; Tm += blk[j].length; } if (onc[j].length) { SSs += N; Ts++; } }
    const FIT = 1 - f / (SSm + SSs), npar = blk.reduce((s, p) => s + p.length, 0) + Tm + model.yollar.length, d0 = N * (Tm + Ts), AFIT = 1 - (1 - FIT) * (d0 / (d0 - npar));
    const R2 = Y.map((_, h) => { if (!onc[h].length) return null; let e = 0; for (let n = 0; n < N; n++) { let r = G[h][n]; for (const q of onc[h]) r -= B[q][h] * G[q][n]; e += r * r; } return 1 - e / N; });
    return { W, C, B, G, FIT, AFIT, FIT_M: SSm ? 1 - fm / SSm : null, FIT_S: SSs ? 1 - fs / SSs : null, R2, iter: it, yakinsadi: it < maxIt, npar, refl, yapilar: Y.map((y) => y.ad) }; }
  function gscaAnahtar(model) { const K = []; model.yollar.forEach(([a, b]) => K.push({ tur: 'yol', k: a, h: b })); model.yapilar.forEach((y) => y.gostergeler.forEach((g) => { K.push({ tur: 'agirlik', k: g, h: y.ad }); if (y.mod !== 'B') K.push({ tur: 'yuk', k: g, h: y.ad }); })); return K; }
  function gscaDeger(r, model, k) { const yi = (a) => r.yapilar.indexOf(a); if (k.tur === 'yol') return r.B[yi(k.k)][yi(k.h)]; const j = yi(k.h), i = model.yapilar[j].gostergeler.indexOf(k.k); return k.tur === 'agirlik' ? r.W[j][i] : r.C[j][i]; }
  function standartla(cols) { return cols.map((c) => { const m = ort(c), s = Math.sqrt(c.reduce((t, v) => t + (v - m) ** 2, 0) / c.length) || 1; return c.map((v) => (v - m) / s); }); }
  function gsca(model, veri, o = {}) { if (model.yapilar.some((y) => y.tur)) throw new Error('GSCA etkileşim ve üst düzey yapıları desteklemiyor; bu yapıları modelden çıkarın.');
    const gAd = [...new Set(model.yapilar.flatMap((y) => y.gostergeler))], { sat, C } = sutunlar(veri, gAd), N = sat.length; if (N < 10) throw new Error('GSCA için yeterli tam vaka yok.');
    const r = gscaCekirdek(model, standartla(C), gAd, o), K = gscaAnahtar(model), d0 = K.map((k) => gscaDeger(r, model, k));
    const sonuc = { tur: 'gsca', N, eksik: veri.cols[0].length - N, FIT: r.FIT, AFIT: r.AFIT, FIT_M: r.FIT_M, FIT_S: r.FIT_S, iter: r.iter, yakinsadi: r.yakinsadi, R2: r.yapilar.map((a, j) => ({ yapi: a, r2: r.R2[j] })).filter((x) => x.r2 !== null), anahtar: K.map((k, i) => Object.assign({}, k, { deger: d0[i] })) };
    if (o.B > 0) { const rnd = uretec(o.tohum || 1), M = []; for (let b = 0; b < o.B; b++) { const ix = Array.from({ length: N }, () => Math.floor(rnd() * N)); try { const rb = gscaCekirdek(model, standartla(C.map((c) => ix.map((i) => c[i]))), gAd, o); M.push(K.map((k) => gscaDeger(rb, model, k))); } catch { /* tekil örneklem atlanır */ } if (o.ilerle && b % 20 === 19) o.ilerle(b + 1, o.B); }
      const guven = o.guven || 0.95; sonuc.boot = { B: o.B, gecerli: M.length, tohum: o.tohum || 1, guven }; sonuc.anahtar.forEach((k, i) => { const v = M.map((r_) => r_[i]); k.ort = ort(v); k.se = ss(v); k.t = k.se > 0 ? k.deger / k.se : null; k.p = k.t === null ? null : ptIki(k.t, v.length - 1); k.alt = yuzdelik(v, (1 - guven) / 2); k.ust = yuzdelik(v, 1 - (1 - guven) / 2); }); }
    return sonuc; }


  /* ---------- GSCA_M (Hwang, Takane ve Jung, 2017): eşsizlik terimli GSCA, ortak faktör modelinde ölçüm hatasını ayırır ----------
     Z = ΓC + UD (+ yapısal Γ = ΓB). Algoritma cSEM'in calculateWeightsGSCAm uygulamasının (makale eki) yolunu izler:
     Z sütunları birim uzunluk; U = (Z D − P_Γ Z D)'nin kutupsal çarpanı (U′U = I, Γ′U = 0), D = köşegen(U′Z);
     X = Z − UD; ağırlık deseni WW = C′(CC′ + (I − B)(I − B)′)⁻¹, blokta normlanır; B ve C Γ'den EKK. Yalnız yansıtıcı (Mod A) bloklar. */
  function simTersKok(A) { const n = A.length, M = A.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += M[i][j] ** 2; if (off < 1e-24) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(M[p][q]) < 1e-300) continue; const th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } } }
    return V.map((r, i) => V.map((r2, j) => r.reduce((s, v, k) => s + v * (M[k][k] > 1e-12 ? 1 / Math.sqrt(M[k][k]) : 0) * r2[k], 0))); }
  /* simetrik özdeğer ayrışımı (Jacobi): vek[k] = k. özvektör */
  function PLSM_OZVEK(A0) { const n = A0.length, A = A0.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-26) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } } }
    return { deger: A.map((r, i) => r[i]), vek: A.map((_, k) => V.map((r) => r[k])) }; }
  /* tAB(A, B) = AᵀB satır düzenli N×a ve N×b için hızlı döngüyle (GSCA_M'de bootstrap süresinin çoğu buradaydı) */
  const tAB = (A, B) => { const a = A[0].length, b = B[0].length, R = Array.from({ length: a }, () => new Float64Array(b)); for (let n = 0; n < A.length; n++) { const x = A[n], y = B[n]; for (let i = 0; i < a; i++) { const v = x[i]; if (v === 0) continue; const r = R[i]; for (let j = 0; j < b; j++) r[j] += v * y[j]; } } return R.map((r) => Array.from(r)); };
  const mT = (A) => A[0].map((_, j) => A.map((r) => r[j])), mC = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  function gscamCekirdek(model, Zc, gAd, o = {}) { const Y = model.yapilar, P = Y.length, N = Zc[0].length; if (Y.some((y) => y.mod === 'B')) throw new Error('GSCA_M yalnız yansıtıcı (Mod A) bloklarla çalışır; biçimlendirici blok var.');
    const yi = new Map(Y.map((y, j) => [y.ad, j])), ind = [...new Set(Y.flatMap((y) => y.gostergeler))], J = ind.length, blk = Y.map((y) => y.gostergeler.map((g) => ind.indexOf(g))), ait = new Array(J); blk.forEach((b, p) => b.forEach((k) => (ait[k] = p)));
    const s0 = Math.sqrt(N - 1), Z = Array.from({ length: N }, (_, n) => ind.map((g) => Zc[gAd.indexOf(g)][n] / s0)), Bp = Y.map(() => new Array(P).fill(0)); model.yollar.forEach(([a, b]) => (Bp[yi.get(a)][yi.get(b)] = 1));
    let B = Bp.map((r) => r.slice()), C = Y.map((_, p) => ind.map((_, k) => (ait[k] === p ? 1 : 0))), W = ind.map((_, k) => Y.map((_, p) => (ait[k] === p ? 1 : 0)));
    let G = mC(Z, W), D = new Array(J).fill(1), U;
    /* U: (I − P_Γ)ZD'nin kutupsal çarpanı (Procrustes: U′U = I, Γ′U = 0). İlk adımda Γ ⊂ uzay(Z) olduğundan matris rank kaybeder;
       sıfır tekil değerli yönler Γ'ya ve öteki sütunlara dik, belirlenimci (tohumlu) birim vektörlerle tamamlanır (cSEM'in eski QR yolu ile aynı çözüm kümesi). */
    const rnd = uretec(o.tohum || 20171), dik = (v, taban) => { for (const q of taban) { const d = v.reduce((s, x, n) => s + x * q[n], 0); for (let n = 0; n < v.length; n++) v[n] -= d * q[n]; } const nr = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); return nr > 1e-12 ? v.map((x) => x / nr) : null; };
    const benzersiz = () => { const Q = []; for (let p = 0; p < P; p++) { const q = dik(G.map((r) => r[p]), Q); if (q) Q.push(q); }
      const ZD = Z.map((r) => r.map((v, k) => v * D[k])), M3 = ZD.map((r) => r.slice()); for (const q of Q) { const d = new Array(J).fill(0); for (let n = 0; n < N; n++) { const z = ZD[n], x = q[n]; for (let k = 0; k < J; k++) d[k] += x * z[k]; } for (let n = 0; n < N; n++) { const m = M3[n], x = q[n]; for (let k = 0; k < J; k++) m[k] -= d[k] * x; } }
      const e = PLSM_OZVEK(tAB(M3, M3)), mx = Math.max(...e.deger), uu = new Array(J), iyi = [];
      e.vek.forEach((v, k) => { if (e.deger[k] > 1e-10 * mx) { const s0 = Math.sqrt(e.deger[k]); uu[k] = M3.map((r) => r.reduce((t, x, a) => t + x * v[a], 0) / s0); iyi.push(uu[k]); } });
      e.vek.forEach((v, k) => { if (!uu[k]) { let w = null; while (!w) w = dik(Array.from({ length: N }, () => rnd() - 0.5), [...Q, ...iyi]); uu[k] = w; iyi.push(w); } });
      U = Array.from({ length: N }, (_, n) => { const r = new Array(J).fill(0); for (let k = 0; k < J; k++) { const u = uu[k][n], v = e.vek[k]; for (let a = 0; a < J; a++) r[a] += u * v[a]; } return r; }); D = new Array(J).fill(0); for (let n = 0; n < N; n++) for (let k = 0; k < J; k++) D[k] += U[n][k] * Z[n][k]; };
    benzersiz(); let it = 0, est0 = null; const maxIt = o.maxIter || 1000, tol = o.tol || 1e-9;
    for (; it < maxIt; it++) { const X = Z.map((r, n) => r.map((v, k) => v - U[n][k] * D[k])), IB = Y.map((_, i) => Y.map((__, j) => (i === j ? 1 : 0) - B[i][j])), Mx = mC(C, mT(C)).map((r, i) => r.map((v, j) => v + mC(IB, mT(IB))[i][j])), WW = mC(mT(C), ters(Mx) || Mx);
      for (let p = 0; p < P; p++) { const b = blk[p]; let w = b.map((k) => WW[k][p]); const g = Array.from({ length: N }, (_, n) => b.reduce((s, k, a) => s + X[n][k] * w[a], 0)); let nr = Math.sqrt(g.reduce((s, v) => s + v * v, 0)); if (b.length === 1) { w = [1]; nr = Math.sqrt(X.reduce((s, r) => s + r[b[0]] ** 2, 0)); } b.forEach((k, a) => (W[k] = Y.map((_, q) => (q === p ? w[a] / nr : 0)))); for (let n = 0; n < N; n++) G[n][p] = (b.length === 1 ? X[n][b[0]] : g[n]) / nr; }
      const V = tAB(G, G); for (let h = 0; h < P; h++) { const oo = []; for (let i = 0; i < P; i++) if (Bp[i][h]) oo.push(i); if (!oo.length) continue; const bb = cozum(oo.map((a) => oo.map((c) => V[a][c])), oo.map((a) => V[a][h])) || oo.map(() => 0); oo.forEach((a, q) => (B[a][h] = bb[q])); }
      const GX = tAB(G, X); C = Y.map((_, p) => ind.map((_, k) => (ait[k] === p ? GX[p][k] / V[p][p] : 0)));
      benzersiz(); const est = [...C.flat().filter((v, i) => v !== 0), ...B.flat().filter((_, i) => Bp.flat()[i])]; if (est0 && est.reduce((s, v, i) => s + Math.abs(v - est0[i]), 0) < tol) { it++; break; } est0 = est; }
    const R2 = Y.map((_, h) => { const oo = Y.map((__, i) => i).filter((i) => Bp[i][h]); if (!oo.length) return null; let e = 0; for (let n = 0; n < N; n++) { let r = G[n][h]; for (const i of oo) r -= B[i][h] * G[n][i]; e += r * r; } return 1 - e; });
    /* ağırlıklar raporda standart göstergelerden kurulan bileşik birim varyanslı olacak biçimde ölçeklenir (cSEM scaleWeights) */
    const Wr = blk.map((b, p) => { const w = b.map((k) => W[k][p]); let v = 0; b.forEach((k, a) => b.forEach((q, c) => { let r = 0; for (let n = 0; n < N; n++) r += Z[n][k] * Z[n][q]; v += w[a] * w[c] * r; })); return w.map((x) => x / Math.sqrt(v)); });
    return { C: C.map((r, p) => blk[p].map((k) => r[k])), B, W: Wr, D, R2, iter: it, yakinsadi: it < maxIt, yapilar: Y.map((y) => y.ad), refl: Y.map(() => true) }; }
  const cozum = (A, b) => { const I = ters(A); return I ? I.map((r) => r.reduce((s, v, j) => s + v * b[j], 0)) : null; };
  function gscam(model, veri, o = {}) { if (model.yapilar.some((y) => y.tur)) throw new Error('GSCA_M etkileşim ve üst düzey yapıları desteklemiyor.'); const gAd = [...new Set(model.yapilar.flatMap((y) => y.gostergeler))], { sat, C } = sutunlar(veri, gAd), N = sat.length; if (N < 10) throw new Error('GSCA_M için yeterli tam vaka yok.');
    const st = (cols) => cols.map((c) => { const m = ort(c), s = ss(c) || 1; return c.map((v) => (v - m) / s); }), r = gscamCekirdek(model, st(C), gAd, o), K = gscaAnahtar(model), deg = (rr, k) => gscaDeger(rr, model, k), d0 = K.map((k) => deg(r, k));
    const sonuc = { tur: 'gscam', N, eksik: veri.cols[0].length - N, iter: r.iter, yakinsadi: r.yakinsadi, R2: r.yapilar.map((a, j) => ({ yapi: a, r2: r.R2[j] })).filter((x) => x.r2 !== null), anahtar: K.map((k, i) => Object.assign({}, k, { deger: d0[i] })), essizlik: gAd.map((g, k) => ({ gosterge: g, d: r.D[k] })) };
    if (o.B > 0) { const rnd = uretec(o.tohum || 1), M = []; for (let b = 0; b < o.B; b++) { const ix = Array.from({ length: N }, () => Math.floor(rnd() * N)); try { const rb = gscamCekirdek(model, st(C.map((c) => ix.map((i) => c[i]))), gAd, o); M.push(K.map((k) => deg(rb, k))); } catch { /* tekil */ } if (o.ilerle && b % 10 === 9) o.ilerle(b + 1, o.B); }
      const guven = o.guven || 0.95; sonuc.boot = { B: o.B, gecerli: M.length, tohum: o.tohum || 1, guven }; sonuc.anahtar.forEach((k, i) => { const v = M.map((x) => x[i]); k.ort = ort(v); k.se = ss(v); k.t = k.se > 0 ? k.deger / k.se : null; k.p = k.t === null ? null : ptIki(k.t, v.length - 1); k.alt = yuzdelik(v, (1 - guven) / 2); k.ust = yuzdelik(v, 1 - (1 - guven) / 2); }); }
    return sonuc; }
  /* ---------- örneklem büyüklüğü ve güç (Faz 6) ----------
     F testi (Cohen, 1988; Power Analysis "R² sıfırdan sapma"): λ = f²·N, sd₁ = k, sd₂ = N − k − 1; güç = 1 − F'(F_kritik; sd₁, sd₂, λ).
     Merkezî olmayan F dağılımı Poisson ağırlıklı eksik beta toplamıyla. Ters karekök yöntemi (Kock ve Hadaya, 2018):
     N_min = ((z₁₋α + z_güç) / |β_min|)², α tek yönlü (yazarların önerisi: %5 tek yönlü, güç .80 → 2,486² / β²). */
  function ncFcdf(x, d1, d2, lam) { if (x <= 0) return 0; const y = (d1 * x) / (d1 * x + d2), h = lam / 2; if (h < 1e-12) return betai(d1 / 2, d2 / 2, y);
    const m = Math.floor(h), lw = (j) => -h + j * Math.log(h) - lgamma(j + 1); let s = 0;
    for (let j = m; j < m + 2000; j++) { const w = Math.exp(lw(j)); s += w * betai(d1 / 2 + j, d2 / 2, y); if (w < 1e-16 && j > m + 10) break; }
    for (let j = m - 1; j >= 0; j--) { const w = Math.exp(lw(j)); s += w * betai(d1 / 2 + j, d2 / 2, y); if (w < 1e-16) break; } return Math.min(1, s); }
  function fKritik(alfa, d1, d2) { let lo = 0, hi = 1; while (pF(hi, d1, d2) > alfa) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (pF(m, d1, d2) > alfa) lo = m; else hi = m; } return (lo + hi) / 2; }
  function gucF(f2, k, N, alfa = 0.05) { const d2 = N - k - 1; if (d2 < 1) return 0; const fc = fKritik(alfa, k, d2); return 1 - ncFcdf(fc, k, d2, f2 * N); }
  function orneklemF(f2, k, alfa = 0.05, guc = 0.8) { if (!(f2 > 0)) throw new Error('Etki büyüklüğü (f²) pozitif olmalı.'); let N = k + 2; while (gucF(f2, k, N, alfa) < guc) { N++; if (N > 1e6) throw new Error('Örneklem büyüklüğü bulunamadı (etki çok küçük).'); } return { N, guc: gucF(f2, k, N, alfa) }; }
  function tersKarekok(bmin, alfa = 0.05, guc = 0.8, iki = false) { const b = Math.abs(bmin); if (!(b > 0 && b < 1)) throw new Error('En küçük yol katsayısı 0 ile 1 arasında olmalı.'); const z = qz(1 - (iki ? alfa / 2 : alfa)) + qz(guc); return { N: Math.ceil((z / b) ** 2), z }; }
  /* modelin içsel yapıları için elde edilen güç ve gereken N (gözlenen R² ile f² = R²/(1 − R²)) */
  function modelGuc(r, alfa = 0.05, guc = 0.8) { return r.yapilar.map((a, j) => { if (r.r2[j] === null) return null; const k = r.yapilar.filter((_, i) => r.D[i][j]).length, f2 = r.r2[j] / (1 - r.r2[j]); let ng = null; try { ng = orneklemF(f2, k, alfa, guc).N; } catch { ng = null; } return { yapi: a, k, r2: r.r2[j], f2, guc: gucF(f2, k, r.N, alfa), gereken: ng }; }).filter(Boolean); }
  /* ---------- CB-SEM köprüsü: PLS modelinden Acadex SEM (lavaan biçimi) sözdizimi ---------- */
  function cbSozdizimi(model) { const uyari = [], s = [], ozel = new Set(model.yapilar.filter((y) => y.tur === 'etkilesim').map((y) => y.ad));
    model.yapilar.forEach((y) => { if (y.tur === 'etkilesim') { uyari.push(`${y.ad}: etkileşim terimi CB-SEM'e aktarılmadı (Acadex SEM'de gizil etkileşim yok); ilgili yollar çıkarıldı.`); return; }
      if (y.tur === 'ust') { s.push(`${y.ad} =~ ${y.altlar.join(' + ')}`); if (y.mod === 'B') uyari.push(`${y.ad}: biçimlendirici üst düzey yapı CB-SEM'de yansıtıcı ikinci düzey faktör olarak yazıldı.`); return; }
      if (y.gostergeler.length === 1) uyari.push(`${y.ad}: tek göstergeli yapı; CB-SEM'de ölçüm hatası 0 kabul edilir (yük 1).`);
      if (y.mod === 'B') uyari.push(`${y.ad}: biçimlendirici (Mod B) blok CB-SEM'de yansıtıcı faktör olarak yazıldı; biçimlendirici ölçüm ortak faktör modeline uymaz, sonucu dikkatle yorumlayın.`);
      s.push(`${y.ad} =~ ${y.gostergeler.join(' + ')}`); });
    const hed = new Map(); model.yollar.forEach(([a, b]) => { if (ozel.has(a) || ozel.has(b)) return; if (!hed.has(b)) hed.set(b, []); hed.get(b).push(a); });
    for (const [h, o] of hed) s.push(`${h} ~ ${o.join(' + ')}`);
    return { metin: s.join('\n'), uyari }; }

  return { ncFcdf, fKritik, gucF, orneklemF, tersKarekok, modelGuc, betai, ptIki, pF, pKi, pZIki, qt, qz, regresyon, lojistik, gsca, gscaCekirdek, gscam, gscamCekirdek, gscaAnahtar, standartla, cbSozdizimi, ekk, ters };
})();
if (typeof globalThis !== 'undefined' && !globalThis.SEMM) globalThis.SEMM = { ptIki: PLSE.ptIki, pF: PLSE.pF };
if (typeof module !== 'undefined') module.exports = PLSE;
