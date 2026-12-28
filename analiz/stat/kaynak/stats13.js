/* ===== Acadex Stat — Faz 13 istatistik çekirdeği: hoca incelemesi, 2. tur (28.12.2026) =====
   blandAltman, passingBablok, deming, linCCC : iki ölçüm yönteminin uyumu
   tost        : eşdeğerlik (Welch ve eşleştirilmiş)         egilim : eğilim skoru eşleştirme + ters olasılık ağırlığı
   cif, fineGray : yarışan riskler                            weibull: hızlandırılmış başarısızlık süresi
   altGrupEtki : alt grup etkileri + etkileşim testi          chow   : regresyonun gruplar arasında karşılaştırılması
   korBagimsiz, williams : korelasyon karşılaştırma           permTest, yuen, did, dif
   Referans: hocaların paketi; R survival, cmprsk, MatchIt, epiR, psych; Python SciPy, statsmodels. tests/analiz-hoca.js */
Object.assign(ST, (() => {
  'use strict';
  const { pnorm, pt, qt, pchisqUpper, pfUpper, mean, variance, sum } = ST, Z = 1.959963984540054, sq = x => x * x;
  const kov = (x, y) => { const a = mean(x), b = mean(y); return x.reduce((s, v, i) => s + (v - a) * (y[i] - b), 0) / (x.length - 1); };
  const ort2 = v => { const s = Array.from(v).sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const iki = (t, df) => 2 * (1 - pt(Math.abs(t), df));

  /* ---------- ölçüm yöntemi uyumu ---------- */
  function blandAltman(a, b, gd = .95) { /* gd: üç güven aralığının düzeyi */
    const d = a.map((v, i) => v - b[i]), m = a.map((v, i) => (v + b[i]) / 2), n = d.length, y = mean(d), s = Math.sqrt(variance(d)), t = qt((1 + gd) / 2, n - 1), e1 = t * s / Math.sqrt(n), e2 = t * Math.sqrt(3 * s * s / n), alt = y - 1.96 * s, ust = y + 1.96 * s;
    const g = variance(m) > 0 ? ST.linreg(d, m.map(v => [v]), ['m']) : null;
    return { n, d, m, yan: y, sd: s, alt, ust, yanGA: [y - e1, y + e1], altGA: [alt - e2, alt + e2], ustGA: [ust - e2, ust + e2], egim: g ? g.coefs[1].b : NaN, egimP: g ? g.coefs[1].p : NaN, t: y / (s / Math.sqrt(n)), p: iki(y / (s / Math.sqrt(n)), n - 1) };
  }
  function passingBablok(x, y) {
    const n = x.length, S = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = x[j] - x[i], dy = y[j] - y[i]; if (!dx && !dy) continue; const s = dx ? dy / dx : dy > 0 ? Infinity : -Infinity; if (s !== -1) S.push(s); }
    S.sort((a, b) => a - b); const N = S.length, K = S.filter(s => s < -1).length, al = i => S[Math.max(0, Math.min(N - 1, i + K - 1))], b = N % 2 ? al((N + 1) / 2) : (al(N / 2) + al(N / 2 + 1)) / 2, kes = q => ort2(y.map((v, i) => v - q * x[i]));
    const C = Z * Math.sqrt(n * (n - 1) * (2 * n + 5) / 18), M1 = Math.round((N - C) / 2), M2 = N - M1 + 1, lo = al(M1), hi = al(M2); return { n, N, K, b, a: kes(b), C, M1, M2, bGA: [lo, hi], aGA: [kes(hi), kes(lo)] };
  }
  /* Passing ve Bablok (1983) doğrusallık testi: puanlar doğru boyunca sıralanır, artı / eksi puanların birikimli toplamı; H = max|cusum| / √(L + 1), L: doğrunun altındaki nokta sayısı; p: Kolmogorov dağılımı */
  function pbCusum(x, y, a, b) { const e = y.map((v, i) => v - a - b * x[i]), k = 1e-10 * Math.max(...y.map(Math.abs), 1), l = e.filter(v => v > k).length, L = e.filter(v => v < -k).length; if (!l || !L || !(b > 0)) return null; const ix = x.map((_, i) => i).sort((p, q) => (y[p] + x[p] / b) - (y[q] + x[q] / b)); let c = 0, mx = 0; const iz = ix.map(i => { c += e[i] > k ? Math.sqrt(L / l) : e[i] < -k ? -Math.sqrt(l / L) : 0; mx = Math.max(mx, Math.abs(c)); return c; }), H = mx / Math.sqrt(L + 1); let p = 0; if (H < .2) p = 1; else for (let j = 1; j < 200; j++) { const t = 2 * (j % 2 ? 1 : -1) * Math.exp(-2 * j * j * H * H); p += t; if (Math.abs(t) < 1e-16) break; } return { l, L, mx, H, p: Math.min(1, Math.max(0, p)), iz }; }
  function deming(x, y, delta = 1) {
    const f = (X, Y) => { const a = variance(X), b = variance(Y), c = kov(X, Y), u = b - delta * a, s = (u + Math.sqrt(u * u + 4 * delta * c * c)) / (2 * c); return [s, mean(Y) - s * mean(X)]; };
    const n = x.length, [b, a] = f(x, y), J = x.map((_, i) => f(x.filter((_, j) => j !== i), y.filter((_, j) => j !== i))), se = k => { const v = J.map(r => r[k]), m = mean(v); return Math.sqrt((n - 1) / n * sum(v.map(q => sq(q - m)))); }, sb = se(0), sa = se(1), t = qt(.975, n - 2);
    return { n, b, a, sb, sa, bGA: [b - t * sb, b + t * sb], aGA: [a - t * sa, a + t * sa] };
  }
  function linCCC(x, y) { /* güven aralığı: Lin (1989, 2000 düzeltmesi) Fisher z yaklaşımı */
    const n = x.length, f = (n - 1) / n, vx = variance(x) * f, vy = variance(y) * f, c = kov(x, y) * f, mx = mean(x), my = mean(y), r = c / Math.sqrt(vx * vy), rc = 2 * c / (vx + vy + sq(mx - my)), Cb = rc / r;
    const u = (mx - my) / Math.pow(vx * vy, .25), r2 = r * r, k = rc, se = Math.sqrt(((1 - r2) * k * k * (1 - k * k) / r2 + 2 * k ** 3 * (1 - k) * u * u / r - .5 * k ** 4 * u ** 4 / r2) / (n - 2)), z = Math.atanh(k), sz = se / (1 - k * k); return { n, rc, r, Cb, se, lo: Math.tanh(z - Z * sz), hi: Math.tanh(z + Z * sz) };
  }

  /* ---------- eşdeğerlik ---------- */
  function tostOzet(d, se, df, lo, hi, alfa) { const ta = (d - lo) / se, tu = (d - hi) / se, pa = 1 - pt(ta, df), pu = pt(tu, df), t = qt(1 - alfa, df); return { d, se, df, ta, tu, pa, pu, p: Math.max(pa, pu), ga: [d - t * se, d + t * se], t0: d / se, p0: iki(d / se, df) }; }
  function tostWelch(a, b, lo, hi, alfa = .05) { const v1 = variance(a) / a.length, v2 = variance(b) / b.length; return tostOzet(mean(a) - mean(b), Math.sqrt(v1 + v2), sq(v1 + v2) / (v1 * v1 / (a.length - 1) + v2 * v2 / (b.length - 1)), lo, hi, alfa); }
  function tostEsli(a, b, lo, hi, alfa = .05) { const d = a.map((v, i) => v - b[i]); return tostOzet(mean(d), Math.sqrt(variance(d) / d.length), d.length - 1, lo, hi, alfa); }

  /* ---------- eğilim skoru ---------- */
  const smd = (x, T) => { const a = x.filter((_, i) => T[i]), b = x.filter((_, i) => !T[i]), s = Math.sqrt((variance(a) + variance(b)) / 2); return s > 0 ? (mean(a) - mean(b)) / s : 0; };
  function egilim(T, X, y, kat = .2, oran = 1) { /* oran: tedavi kişisi başına en çok kontrol; kontroller tur tur dağıtılır */
    const m = ST.logit(T, X, X[0].map((_, j) => 'x' + j)), e = m.prob, l = X.map(r => m.b[0] + r.reduce((s, v, j) => s + v * m.b[j + 1], 0)), kal = kat > 0 ? kat * Math.sqrt(variance(l)) : Infinity;
    const ted = T.map((_, i) => i).filter(i => T[i]).sort((a, b) => e[b] - e[a] || a - b), bos = new Set(T.map((_, i) => i).filter(i => !T[i])), kume = new Map();
    for (let tur = 0; tur < oran; tur++) ted.forEach(i => { if (tur && (!kume.has(i) || kume.get(i).length < tur)) return; let en = -1, u = Infinity; bos.forEach(j => { const d = Math.abs(l[i] - l[j]); if (d < u) { u = d; en = j; } }); if (en >= 0 && u <= kal) { if (!tur) kume.set(i, []); kume.get(i).push(en); bos.delete(en); } }); const cift = [...kume].map(([i, J]) => [i, J[0]]);
    const sut = X[0].map((_, j) => X.map(r => r[j])), once = sut.map(x => smd(x, T)), kk = [...kume].flatMap(([, J]) => J.map(j => [j, 1 / J.length])), W1 = kume.size, W2 = sum(kk.map(q => q[1] * q[1])), sonra = kume.size > 1 ? sut.map(x => { const a = [...kume.keys()].map(i => x[i]), mb = sum(kk.map(([j, q]) => q * x[j])) / W1, vb = sum(kk.map(([j, q]) => q * sq(x[j] - mb))) / (W1 - W2 / W1), s = Math.sqrt((variance(a) + vb) / 2); return s > 0 ? (mean(a) - mb) / s : 0; }) : sut.map(() => NaN);
    /* ağırlıklı denge: payda eşleştirmeden önceki standart sapma */
    const w = e.map((p, i) => T[i] ? 1 / p : 1 / (1 - p)), wo = (x, g) => { let a = 0, b = 0; x.forEach((v, i) => { if (T[i] === g) { a += w[i] * v; b += w[i]; } }); return a / b; }, agir = sut.map(x => { const s = Math.sqrt((variance(x.filter((_, i) => T[i])) + variance(x.filter((_, i) => !T[i]))) / 2); return s > 0 ? (wo(x, 1) - wo(x, 0)) / s : 0; });
    const r = { m, e, l, kal, cift, kume: [...kume], eslK: kk.length, ted: ted.length, kont: T.length - ted.length, once, sonra, agir, w, uc: e.filter(p => p < .01 || p > .99).length };
    if (y) { const d = [...kume].map(([i, J]) => y[i] - mean(J.map(j => y[j]))), n = d.length; if (n > 1) { const a = mean(d), se = Math.sqrt(variance(d) / n), q = qt(.975, n - 1); r.att = { v: a, se, df: n - 1, t: a / se, p: iki(a / se, n - 1), lo: a - q * se, hi: a + q * se }; } r.ate = wo(y, 1) - wo(y, 0); }
    return r;
  }
  function ateBoot(T, X, y, B, seed) { const r = ST.rng(seed), n = T.length, v = []; for (let b = 0; b < B; b++) { const ix = Array.from({ length: n }, () => Math.floor(r() * n)), t = ix.map(i => T[i]), s = sum(t); if (s < 2 || s > n - 2) continue; const m = ST.logit(t, ix.map(i => X[i]), X[0].map((_, j) => 'x' + j)); if (!m.conv) continue; let a = 0, b1 = 0, c = 0, d = 0; ix.forEach((i, k) => { if (t[k]) { a += y[i] / m.prob[k]; b1 += 1 / m.prob[k]; } else { c += y[i] / (1 - m.prob[k]); d += 1 / (1 - m.prob[k]); } }); v.push(a / b1 - c / d); } v.sort((a, b) => a - b); return v.length < B / 2 ? null : { se: Math.sqrt(variance(v)), lo: v[Math.round(.025 * (v.length - 1))], hi: v[Math.round(.975 * (v.length - 1))], B: v.length }; }

  /* ---------- yarışan riskler ---------- */
  function cif(t, ev) { // ev: 0 sansür, 1 ilgilenilen, 2+ yarışan
    const z = [...new Set(t.filter((_, i) => ev[i]))].sort((a, b) => a - b), R = []; let S = 1, F = 0;
    z.forEach(tk => { let n = 0, d = 0, d1 = 0; t.forEach((v, i) => { if (v >= tk) { n++; if (v === tk && ev[i]) { d++; if (ev[i] === 1) d1++; } } }); const S0 = S; F += S0 * d1 / n; S *= 1 - d / n; R.push({ t: tk, n, d, d1, S0, S, F }); });
    /* Aalen türü varyans (delta yöntemi) */
    R.forEach((r, k) => { let v = 0; for (let j = 0; j <= k; j++) { const q = R[j], f = r.F - q.F; if (q.n > q.d) v += f * f * q.d / (q.n * (q.n - q.d)); v += sq(q.S0) * q.d1 * (q.n - q.d1) / q.n ** 3 - 2 * f * q.S0 * q.d1 / sq(q.n); } r.se = Math.sqrt(Math.max(0, v)); });
    return { rows: R, n: t.length, n1: ev.filter(x => x === 1).length, n2: ev.filter(x => x > 1).length };
  }
  /* Gray (1988): K grubun kümülatif insidans eğrilerinin eşitliği (ρ = 0). Skor: gruptaki olay sayısı − beklenen; beklenen, R = n(1 − F₁)/S ağırlıklı.
     Varyans: F₁'in etki işlevi, ortak F₁ kestirimiyle; aynı andaki olaylar için sonlu örneklem düzeltmesi. Referans: R cmprsk (cuminc) */
  function gray(t, ev, g, K) {
    const z = [...new Set(t.filter((_, i) => ev[i]))].sort((a, b) => a - b), S = new Array(K).fill(1), F = new Array(K).fill(0), m = K - 1, U = new Array(m).fill(0), V = LA.zeros(m, m), R = []; let F0 = 0;
    z.forEach(tk => { const Y = new Array(K).fill(0), d1 = Y.slice(), d2 = Y.slice(); t.forEach((x, i) => { if (x >= tk) { Y[g[i]]++; if (x === tk && ev[i]) (ev[i] === 1 ? d1 : d2)[g[i]]++; } }); const S0 = S.slice(), h = Y.map((y, k) => (y ? y / S0[k] : 0)), r = h.map((q, k) => q * (1 - F[k])), rT = sum(r), hT = sum(h), D = sum(d1), dF = D / hT, G0 = 1 - F0;
      for (let k = 0; k < m; k++) if (Y[k]) U[k] += d1[k] - (rT > 0 ? r[k] * D / rT : 0); for (let k = 0; k < K; k++) if (Y[k]) { F[k] += S0[k] * d1[k] / Y[k]; S[k] *= 1 - (d1[k] + d2[k]) / Y[k]; } F0 += dF; R.push({ Y, d2, S0, S1: S.slice(), h, hT, D, dF, G0, G1: 1 - F0 }); });
    const dk = (r, k, q) => (r.Y[k] && r.Y[q] ? r.h[k] * ((k === q ? 1 : 0) - r.h[q] / r.hT) : 0);
    for (let q = 0; q < K; q++) { const c = U.map((_, k) => { let s = 0; return R.map(r => (s += dk(r, k, q) * r.dF / r.G0)); });
      R.forEach((r, j) => { if (!r.Y[q]) return; const f = r.S1[q] > 1e-12 ? r.G1 / r.S1[q] : 0, e = c.map(x => x[x.length - 1] - x[j]), a = e.map((x, k) => dk(r, k, q) + (1 - f) * x), b = e.map(x => f * x), w1 = r.dF * (r.D > 1 ? 1 - (r.D - 1) / (r.hT * r.S0[q] - 1) : 1) / r.h[q], w2 = r.S0[q] * r.d2[q] / r.Y[q] * (r.d2[q] > 1 ? 1 - (r.d2[q] - 1) / (r.Y[q] - 1) : 1) / r.h[q]; for (let x = 0; x < m; x++) for (let y = 0; y < m; y++) V[x][y] += a[x] * a[y] * w1 + b[x] * b[y] * w2; }); }
    const Vi = LA.inv(V); if (!Vi) return null; let X = 0; for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) X += U[a] * Vi[a][b] * U[b]; return isFinite(X) && X >= 0 ? { chi: X, df: m, p: pchisqUpper(X, m), U } : null;
  }
  /* Fine ve Gray (1999): alt dağılım tehlikesi. Yarışan olay yaşayanlar risk kümesinde G(t−)/G(X−) ağırlığıyla kalır;
     G: sansür dağılımının Kaplan-Meier kestirimi (aynı anda olay ve sansür varsa olay önce). Bağlar Breslow; sağlam (sandviç) SH. */
  function fineGray(t, ev, X, ad) {
    const n = t.length, p = X[0].length, cz = [...new Set(t.filter((_, i) => !ev[i]))].sort((a, b) => a - b); let g = 1; const Gs = cz.map(c => { let r = 0, d = 0; t.forEach((v, i) => { if (v > c || v === c && !ev[i]) { r++; if (v === c) d++; } }); return (g *= 1 - d / r); });
    const G = s => { let k = -1; while (k + 1 < cz.length && cz[k + 1] < s) k++; return k < 0 ? 1 : Gs[k]; }, z = [...new Set(t.filter((_, i) => ev[i] === 1))].sort((a, b) => a - b), Gz = z.map(G), Gx = t.map(G);
    const ag = (i, k) => t[i] >= z[k] ? 1 : ev[i] > 1 ? Gz[k] / Gx[i] : 0, d = z.map(s => t.filter((v, i) => v === s && ev[i] === 1).length);
    let b = new Array(p).fill(0), Hi, ll = 0, ll0 = null, conv = false, E = [], S0 = [];
    const adim = B => { const eta = X.map(r => Math.exp(r.reduce((s, v, j) => s + v * B[j], 0))), U = new Array(p).fill(0), H = LA.zeros(p, p); let L = 0; E = []; S0 = [];
      z.forEach((s, k) => { let a = 0; const s1 = new Array(p).fill(0), s2 = LA.zeros(p, p); for (let i = 0; i < n; i++) { const w = ag(i, k) * eta[i]; if (!w) continue; a += w; for (let q = 0; q < p; q++) { s1[q] += w * X[i][q]; for (let u = 0; u <= q; u++) s2[q][u] += w * X[i][q] * X[i][u]; } }
        const m = s1.map(v => v / a); E.push(m); S0.push(a); L -= d[k] * Math.log(a); for (let q = 0; q < p; q++) { U[q] -= d[k] * m[q]; for (let u = 0; u <= q; u++) { const v = d[k] * (s2[q][u] / a - m[q] * m[u]); H[q][u] += v; if (u !== q) H[u][q] += v; } } });
      for (let i = 0; i < n; i++) if (ev[i] === 1) { L += Math.log(eta[i]); for (let q = 0; q < p; q++) U[q] += X[i][q]; } return { U, H, L, eta }; };
    let s = adim(b); ll0 = s.L; for (let it = 0; it < 40; it++) { Hi = LA.inv(s.H); if (!Hi) return null; const st = Hi.map(r => r.reduce((a, v, j) => a + v * s.U[j], 0)); let k = 1, nb, ns; for (let h = 0; h < 25; h++) { nb = b.map((v, j) => v + k * st[j]); ns = adim(nb); if (ns.L >= s.L - 1e-10) break; k /= 2; } const f = Math.max(...st.map(Math.abs)) * k; b = nb; s = ns; if (f < 1e-9) { conv = true; break; } }
    Hi = LA.inv(s.H); if (!Hi) return null; ll = s.L; const M = LA.zeros(p, p);
    for (let i = 0; i < n; i++) { const r = new Array(p).fill(0); z.forEach((q, k) => { if (ev[i] === 1 && t[i] === q) for (let j = 0; j < p; j++) r[j] += X[i][j] - E[k][j]; const w = ag(i, k); if (w) for (let j = 0; j < p; j++) r[j] -= w * s.eta[i] * d[k] / S0[k] * (X[i][j] - E[k][j]); }); for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) M[a][c] += r[a] * r[c]; }
    const V = LA.mul(LA.mul(Hi, M), Hi), coefs = b.map((v, j) => { const se = Math.sqrt(V[j][j]), q = v / se; return { name: ad[j], b: v, se, z: q, p: 2 * (1 - pnorm(Math.abs(q))), hr: Math.exp(v), lo: Math.exp(v - Z * se), hi: Math.exp(v + Z * se) }; }), Vi = LA.inv(V); let W = 0; if (Vi) for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) W += b[a] * Vi[a][c] * b[c];
    return { coefs, V, ll, ll0, conv, wald: Vi ? W : NaN, df: p, p: Vi ? pchisqUpper(W, p) : NaN };
  }

  /* ---------- Weibull hızlandırılmış başarısızlık süresi ---------- */
  function weibull(t, e, X0, ad) {
    const n = t.length, X = X0.map(r => [1, ...r]), p = X[0].length, L = t.map(Math.log), f0 = p > 1 ? ST.linreg(L, X0, ad) : null; let th = f0 ? f0.coefs.map(c => c.b) : [mean(L)]; const s0 = Math.sqrt(f0 ? f0.mse : variance(L)) || 1; th.push(Math.log(s0 * .78)); th[0] += .45 * s0;
    const deg = q => { const ls = q[p], s = Math.exp(ls), g = new Array(p + 1).fill(0), H = LA.zeros(p + 1, p + 1); let l = 0; for (let i = 0; i < n; i++) { const z = (L[i] - X[i].reduce((a, v, j) => a + v * q[j], 0)) / s, ez = Math.exp(z), u = e[i] - ez; l += (e[i] ? z - ls - L[i] : 0) - ez; for (let a = 0; a < p; a++) { g[a] -= X[i][a] * u / s; for (let c = 0; c <= a; c++) H[a][c] += X[i][a] * X[i][c] * ez / (s * s); H[p][a] += X[i][a] * (z * ez - u) / s; } g[p] -= z * u + (e[i] ? 1 : 0); H[p][p] += z * z * ez - z * u; } for (let a = 0; a <= p; a++) for (let c = 0; c < a; c++) H[c][a] = H[a][c]; return { l, g, H }; };
    let s = deg(th), conv = false; for (let it = 0; it < 100; it++) { let Hi = LA.chol(s.H) ? LA.inv(s.H) : null; if (!Hi) { const mx = Math.max(...s.H.map((r, i) => Math.abs(r[i]))); Hi = LA.inv(s.H.map((r, i) => Array.from(r, (v, j) => v + (i === j ? mx : 0)))); } if (!Hi) return null; const st = Hi.map(r => r.reduce((a, v, j) => a + v * s.g[j], 0)); let k = 1, nt, ns; for (let h = 0; h < 40; h++) { nt = th.map((v, j) => v + k * st[j]); ns = deg(nt); if (isFinite(ns.l) && ns.l >= s.l - 1e-10) break; k /= 2; } const f = Math.max(...st.map(Math.abs)) * k; th = nt; s = ns; if (f < 1e-9) { conv = true; break; } }
    const V = LA.inv(s.H); if (!V || !isFinite(s.l)) return null; const sg = Math.exp(th[p]), coefs = th.slice(0, p).map((b, j) => { const se = Math.sqrt(V[j][j]), z = b / se; return { name: j ? ad[j - 1] : '(Sabit)', b, se, z, p: 2 * (1 - pnorm(Math.abs(z))), tr: Math.exp(b), lo: Math.exp(b - Z * se), hi: Math.exp(b + Z * se), hr: Math.exp(-b / sg) }; });
    const r = { coefs, sg, seLs: Math.sqrt(V[p][p]), bicim: 1 / sg, ll: s.l, aic: -2 * s.l + 2 * (p + 1), conv, n, olay: sum(e), medyan: x => Math.exp([1, ...x].reduce((a, v, j) => a + v * th[j], 0)) * Math.pow(Math.LN2, sg) }; if (p > 1) { const q = weibull(t, e, X0.map(() => []), []); if (q) { r.chi = 2 * (s.l - q.ll); r.df = p - 1; r.pChi = pchisqUpper(r.chi, r.df); } } return r;
  }

  /* ---------- alt grup etkileri ---------- */
  function altGrupEtki(y, T, G, K, X, tip, olay) { // G: 0…K−1 kod; X: ortak değişkenler; tip: 'surekli' | 'ikili' | 'sag' (y süre, olay 0/1: Cox)
    const D = i => Array.from({ length: K - 1 }, (_, k) => G[i] === k + 1 ? 1 : 0), tam = y.map((_, i) => [T[i], ...D(i), ...D(i).map(v => v * T[i]), ...X[i]]), ind = y.map((_, i) => [T[i], ...D(i), ...X[i]]), ad = r => r[0].map((_, j) => 'v' + j), say = k => { const ix = G.map((_, i) => i).filter(i => G[i] === k); return { n: ix.length, n1: ix.filter(i => T[i]).length }; };
    const sec = k => { const c = new Array(1 + tam[0].length).fill(0); c[1] = 1; if (k) c[1 + K - 1 + k] = 1; return c; }, bil = (b, V, c) => { let v = 0, s = 0; c.forEach((x, i) => { v += x * b[i]; if (x) c.forEach((q, j) => { s += x * q * V[i][j]; }); }); return [v, Math.sqrt(s)]; };
    if (tip === 'sag') { const a = ST.cox(y, olay, tam, ad(tam)), r = ST.cox(y, olay, ind, ad(ind)); if (!a.cov || !r.cov || !a.conv) return null; const chi = 2 * (a.ll - r.ll), g = r.coefs[0]; return { et: Array.from({ length: K }, (_, k) => { const [v, se] = bil(a.coefs.map(c => c.b), a.cov, sec(k).slice(1)); return Object.assign(say(k), { olay: sum(olay.filter((_, i) => G[i] === k)), v, se, lo: v - Z * se, hi: v + Z * se }); }), chi, df1: K - 1, p: pchisqUpper(chi, K - 1), genel: { v: g.b, se: g.se, lo: g.b - Z * g.se, hi: g.b + Z * g.se } }; }
    if (tip === 'ikili') { const a = ST.logit(y, tam, ad(tam)), r = ST.logit(y, ind, ad(ind)); if (!a.cov || !r.cov) return null; const chi = 2 * (a.ll - r.ll), g = r.coefs[1]; return { et: Array.from({ length: K }, (_, k) => { const [v, se] = bil(Array.from(a.b), a.cov, sec(k)); return Object.assign(say(k), { v, se, lo: v - Z * se, hi: v + Z * se }); }), chi, df1: K - 1, p: pchisqUpper(chi, K - 1), genel: { v: g.b, se: g.se, lo: g.b - Z * g.se, hi: g.b + Z * g.se }, ayr: a.sepWarn }; }
    const a = ST.linreg(y, tam, ad(tam)), r = ST.linreg(y, ind, ad(ind)); if (!a || !r) return null; const XX = tam.map(v => Float64Array.from([1, ...v])), V = LA.inv(LA.crossp(XX, XX)); if (!V) return null; const b = a.coefs.map(c => c.b), F = (r.sse - a.sse) / (K - 1) / a.mse, q = qt(.975, a.dfe), g = r.coefs[1];
    return { et: Array.from({ length: K }, (_, k) => { const [v, s] = bil(b, V, sec(k)), se = s * Math.sqrt(a.mse); return Object.assign(say(k), { v, se, lo: v - q * se, hi: v + q * se }); }), F, df1: K - 1, df2: a.dfe, p: pfUpper(F, K - 1, a.dfe), genel: { v: g.b, se: g.se, lo: g.lo, hi: g.hi } };
  }

  /* ---------- regresyonun gruplar arasında karşılaştırılması ---------- */
  function chow(y, X, g, K, ad) {
    const n = y.length, k = X[0].length + 1, al = q => y.map((_, i) => i).filter(i => g[i] === q), M = Array.from({ length: K }, (_, q) => { const ix = al(q); return ix.length > k ? ST.linreg(ix.map(i => y[i]), ix.map(i => X[i]), ad) : null; }); if (M.some(m => !m || !isFinite(m.coefs[k - 1].se))) return null;
    const h = ST.linreg(y, X, ad), D = i => Array.from({ length: K - 1 }, (_, q) => g[i] === q + 1 ? 1 : 0), s = ST.linreg(y, X.map((r, i) => [...D(i), ...r]), [...Array(K - 1).fill('g'), ...ad]), S = sum(M.map(m => m.sse)), df2 = n - K * k, ms = S / df2, tst = (kt, df1) => { const F = (kt - S) / df1 / ms; return { F, df1, df2, p: pfUpper(F, df1, df2) }; };
    const r = { M, h, kt: h.sse, ktS: s.sse, chow: tst(h.sse, (K - 1) * k), egim: tst(s.sse, (K - 1) * (k - 1)), oran: Math.max(...M.map(m => m.mse)) / Math.min(...M.map(m => m.mse)) };
    if (K === 2) r.fark = M[0].coefs.map((c, j) => { const d = M[1].coefs[j], f = d.b - c.b, se = Math.sqrt(ms * (sq(c.se) / M[0].mse + sq(d.se) / M[1].mse)), z = f / Math.sqrt(sq(c.se) + sq(d.se)); return { name: c.name, f, se, t: f / se, p: iki(f / se, df2), z, pz: 2 * (1 - pnorm(Math.abs(z))) }; }); return r;
  }

  /* ---------- korelasyon karşılaştırma ---------- */
  function korBagimsiz(L) { // [{r, n}]
    const z = L.map(q => Math.atanh(q.r)), w = L.map(q => q.n - 3), zo = sum(z.map((v, i) => v * w[i])) / sum(w), chi = sum(z.map((v, i) => w[i] * sq(v - zo))), ga = L.map((q, i) => [Math.tanh(z[i] - Z / Math.sqrt(w[i])), Math.tanh(z[i] + Z / Math.sqrt(w[i]))]), cift = [];
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const q = (z[a] - z[b]) / Math.sqrt(1 / w[a] + 1 / w[b]), f = L[a].r - L[b].r; cift.push({ a, b, f, z: q, p: 2 * (1 - pnorm(Math.abs(q))), lo: f - Math.sqrt(sq(L[a].r - ga[a][0]) + sq(ga[b][1] - L[b].r)), hi: f + Math.sqrt(sq(ga[a][1] - L[a].r) + sq(L[b].r - ga[b][0])) }); }
    return { z, ga, chi, df: L.length - 1, p: pchisqUpper(chi, L.length - 1), ortak: Math.tanh(zo), cift };
  }
  function williams(a, b, c, n) { const R = 1 - a * a - b * b - c * c + 2 * a * b * c, m = (a + b) / 2, t = (a - b) * Math.sqrt((n - 1) * (1 + c) / (2 * (n - 1) / (n - 3) * R + m * m * (1 - c) ** 3)); return { t, df: n - 3, p: iki(t, n - 3), R }; }

  /* ---------- permütasyon ve Yuen ---------- */
  function permTest(a, b, B = 9999, seed = 1) {
    const h = a.concat(b), n1 = a.length, n = h.length, top = sum(h), n2 = n - n1, ist = s => s / n1 - (top - s) / n2, g = ist(sum(a)), esik = Math.abs(g) - 1e-12 * Math.max(1, Math.abs(g)); let C = 1; const k = Math.min(n1, n2); for (let i = 1; i <= k && C <= 1e9; i++) C = C * (n - k + i) / i; C = Math.round(C);
    if (C <= 100000) { let say = 0; const git = (i, kal, s) => { if (!kal) { if (Math.abs(ist(s)) >= esik) say++; return; } for (let j = i; j <= n - kal; j++) git(j + 1, kal - 1, s + h[j]); }; git(0, n1, 0); return { g, N: C, say, p: say / C, kesin: true }; }
    const r = ST.rng(seed), v = h.slice(); let say = 0; for (let q = 0; q < B; q++) { let s = 0; for (let i = 0; i < n1; i++) { const j = i + Math.floor(r() * (n - i)), t = v[i]; v[i] = v[j]; v[j] = t; s += v[i]; } if (Math.abs(ist(s)) >= esik) say++; } return { g, N: B, say, p: (say + 1) / (B + 1), kesin: false };
  }
  function yuen(a, b, gam = .2) { const f = x => { const s = x.slice().sort((p, q) => p - q), n = s.length, g = Math.floor(gam * n), h = n - 2 * g, m = mean(s.slice(g, n - g)), w = s.map((v, i) => i < g ? s[g] : i >= n - g ? s[n - g - 1] : v), sw = variance(w); return { m, h, g, n, sw: Math.sqrt(sw), d: (n - 1) * sw / (h * (h - 1)) }; }, A = f(a), C = f(b), se = Math.sqrt(A.d + C.d), t = (A.m - C.m) / se, df = sq(A.d + C.d) / (A.d * A.d / (A.h - 1) + C.d * C.d / (C.h - 1)), q = qt(.975, df); return { A, B: C, f: A.m - C.m, se, t, df, p: iki(t, df), lo: A.m - C.m - q * se, hi: A.m - C.m + q * se }; }

  /* ---------- fark-farklar ---------- */
  function ekkKume(y, X0, kume) { /* EKK; kume verilirse kümelenmiş SH (CR1), sd = küme − 1 */
    const n = y.length, X = X0.map(r => Float64Array.from([1, ...r])), p = X[0].length, Ai = LA.inv(LA.crossp(X, X)); if (!Ai) return null; const Xy = new Array(p).fill(0); X.forEach((r, i) => r.forEach((v, j) => { Xy[j] += v * y[i]; })); const b = Ai.map(r => r.reduce((s, v, j) => s + v * Xy[j], 0)), e = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * b[j], 0)); let V, df;
    if (kume) { const M = new Map(); X.forEach((r, i) => { let u = M.get(kume[i]); if (!u) M.set(kume[i], u = new Array(p).fill(0)); r.forEach((v, j) => { u[j] += v * e[i]; }); }); const G = M.size, C = LA.zeros(p, p); M.forEach(u => { for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) C[a][c] += u[a] * u[c]; }); const k = G / (G - 1) * (n - 1) / (n - p); V = LA.mul(LA.mul(Ai, C), Ai).map(r => Array.from(r, v => v * k)); df = G - 1; }
    else { df = n - p; const s = sum(e.map(sq)) / df; V = Ai.map(r => Array.from(r, v => v * s)); } const q = qt(.975, df);
    return { b, V, df, n, coefs: b.map((v, j) => { const se = Math.sqrt(V[j][j]), t = v / se; return { b: v, se, t, p: iki(t, df), lo: v - q * se, hi: v + q * se }; }), wald: ix => { const Vi = LA.inv(ix.map(i => ix.map(j => V[i][j]))); if (!Vi) return null; let w = 0; ix.forEach((i, a) => ix.forEach((j, c) => { w += b[i] * Vi[a][c] * b[j]; })); return { F: w / ix.length, df1: ix.length, df2: df, p: pfUpper(w / ix.length, ix.length, df) }; } };
  }
  function did(y, G, S, X, kume) { return ekkKume(y, y.map((_, i) => [G[i], S[i], G[i] * S[i], ...X[i]]), kume); }
  function didOlay(y, G, don, ilk, X, kume) { /* olay çalışması: müdahaleden hemen önceki dönem karşılaştırma dönemi */
    const D = [...new Set(don)].sort((a, b) => a - b), on = D.filter(d => d < ilk), ref = on[on.length - 1], L = D.filter(d => d !== ref), m = ekkKume(y, y.map((_, i) => [G[i], ...L.map(d => don[i] === d ? 1 : 0), ...L.map(d => don[i] === d ? G[i] : 0), ...X[i]]), kume); if (!m) return null; const ix = d => 2 + L.length + L.indexOf(d), once = L.filter(d => d < ilk);
    return { D, ref, kat: D.map(d => Object.assign({ d }, d === ref ? { b: 0, se: NaN, lo: 0, hi: 0, p: NaN } : m.coefs[ix(d)])), once, paralel: once.length ? m.wald(once.map(ix)) : null };
  }

  /* ---------- değişen madde işlevi ---------- */
  function difMH(T) { // T: katman başına [[ref doğru, ref yanlış], [odak doğru, odak yanlış]]
    T = T.filter(t => t[0][0] + t[0][1] + t[1][0] + t[1][1] > 1); let a = 0, b = 0, O = 0, E = 0, V = 0, PR = 0, PS = 0, QS = 0; T.forEach(([[A, B], [C, D]]) => { const N = A + B + C + D, R = A * D / N, S = B * C / N, P = (A + D) / N, Q = (B + C) / N; a += R; b += S; O += A; E += (A + B) * (A + C) / N; V += (A + B) * (C + D) * (A + C) * (B + D) / (N * N * (N - 1)); PR += P * R; PS += P * S + Q * R; QS += Q * S; });
    const al = a / b, chi = V > 0 ? sq(Math.max(0, Math.abs(O - E) - .5)) / V : NaN, dl = -2.35 * Math.log(al), se = 2.35 * Math.sqrt(PR / (2 * a * a) + PS / (2 * a * b) + QS / (2 * b * b)), p = pchisqUpper(chi, 1), buy = Math.abs(dl), snf = buy < 1 ? 'A' : buy >= 1.5 ? 'C' : 'B';
    return { al, chi, p, dl, se, snf, ets: buy < 1 || p >= .05 ? 'A' : buy >= 1.5 && (buy - 1) / se > 1.6448536269514722 ? 'C' : 'B', K: T.length };
  }
  function difLoj(u, puan, g) { const f = X => ST.logit(u, X, X[0].map((_, i) => 'v' + i)), a = f(puan.map(p => [p])), b = f(puan.map((p, i) => [p, g[i]])), c = f(puan.map((p, i) => [p, g[i], p * g[i]])), x1 = Math.max(0, 2 * (b.ll - a.ll)), x2 = Math.max(0, 2 * (c.ll - b.ll)); return { x1, p1: pchisqUpper(x1, 1), x2, p2: pchisqUpper(x2, 1), r1: b.nag - a.nag, r2: c.nag - b.nag, b: b.coefs[2].b }; }
  return { blandAltman, passingBablok, pbCusum, deming, linCCC, tostWelch, tostEsli, egilim, ateBoot, cif, gray, fineGray, weibull, altGrupEtki, chow, korBagimsiz, williams, permTest, yuen, did, didOlay, ekkKume, difMH, difLoj };
})());
