/* ===== Acadex Stat — istatistik çekirdeği (Faz 1) ===== */
const ST = (() => {
  'use strict';
  const LN_SQRT_2PI = 0.9189385332046728;

  // ---------- özel fonksiyonlar ----------
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1; let a = LG[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return LN_SQRT_2PI + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function gser(a, x) {
    let sum = 1 / a, del = sum, ap = a;
    for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
    return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  }
  function gcf(a, x) {
    const FPMIN = 1e-300; let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }
  const gammp = (a, x) => x <= 0 ? 0 : (x < a + 1 ? gser(a, x) : 1 - gcf(a, x));
  const gammq = (a, x) => x <= 0 ? 1 : (x < a + 1 ? 1 - gser(a, x) : gcf(a, x));
  function betacf(a, b, x) {
    const FPMIN = 1e-300; const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= 3000; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }

  // ---------- dağılımlar ----------
  function pnorm(z) { // standart normal CDF
    if (!isFinite(z)) return z > 0 ? 1 : 0;
    const p = 0.5 * gammq(0.5, z * z / 2); // = 0.5*erfc(|z|/√2)
    return z > 0 ? 1 - p : p;
  }
  const A = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
    B = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
    C = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
    D = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  function qnorm(p) {
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const pl = 0.02425; let q, r, x;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); x = (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1); }
    else if (p <= 1 - pl) { q = p - 0.5; r = q * q; x = (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q / (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1); }
    else { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1); }
    for (let k = 0; k < 2; k++) { const e = pnorm(x) - p; const u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x = x - u / (1 + x * u / 2); }
    return x;
  }
  function pt(t, df) { // t CDF
    if (!isFinite(t)) return t > 0 ? 1 : 0;
    const x = df / (df + t * t); const tail = 0.5 * ibeta(x, df / 2, 0.5);
    return t > 0 ? 1 - tail : tail;
  }
  function qt(p, df) {
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    let x = qnorm(p);
    for (let i = 0; i < 100; i++) {
      const f = pt(x, df) - p; const dens = Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - (df + 1) / 2 * Math.log(1 + x * x / df));
      const step = f / dens; x -= step; if (Math.abs(step) < 1e-13 * Math.max(1, Math.abs(x))) break;
    }
    return x;
  }
  const pchisqUpper = (x, df) => x <= 0 ? 1 : gammq(df / 2, x / 2);
  const pfUpper = (f, d1, d2) => f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
  const lfact = n => lgamma(n + 1);

  // ---------- yardımcılar ----------
  const sortNum = a => Float64Array.from(a).sort();
  const sum = a => { let s = 0; for (const v of a) s += v; return s; };
  const mean = a => sum(a) / a.length;
  function variance(a) { const n = a.length; if (n < 2) return NaN; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return s / (n - 1); }
  function moments(a) {
    const n = a.length, m = mean(a); let m2 = 0, m3 = 0, m4 = 0;
    for (const v of a) { const d = v - m; m2 += d * d; m3 += d * d * d; m4 += d * d * d * d; }
    const v = m2 / (n - 1), sd = Math.sqrt(v);
    // SPSS (G1, G2)
    const skew = n > 2 && m2 > 0 ? n * m3 / ((n - 1) * (n - 2) * sd ** 3) : NaN;
    const kurt = n > 3 && m2 > 0 ? (n * (n + 1) * m4 - 3 * m2 * m2 * (n - 1)) / ((n - 1) * (n - 2) * (n - 3) * v * v) : NaN;
    const seSkew = n > 2 ? Math.sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3))) : NaN;
    const seKurt = n > 3 ? 2 * seSkew * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5))) : NaN;
    return { n, mean: m, variance: v, sd, se: sd / Math.sqrt(n), skew, seSkew, kurt, seKurt };
  }
  // SPSS HAVERAGE yüzdelik (sıralı dizi)
  function pctH(s, p) {
    const n = s.length; const w = (n + 1) * p; const k = Math.floor(w), f = w - k;
    if (k < 1) return s[0]; if (k >= n) return s[n - 1];
    return (1 - f) * s[k - 1] + f * s[k];
  }
  // Tukey menteşeleri (SPSS kutu grafiği / Explore)
  function tukeyHinges(s) {
    const n = s.length; const d = Math.floor((n + 3) / 2) / 2; // menteşe derinliği
    const at = depth => { const k = Math.floor(depth); return depth === k ? s[k - 1] : (s[k - 1] + s[k]) / 2; };
    return [at(d), pctH(s, .5), (() => { const k = Math.floor(d); return d === k ? s[n - k] : (s[n - k] + s[n - k - 1]) / 2; })()];
  }
  function median(s) { const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  function trimmedMean5(s) {
    const n = s.length, tc = 0.05 * n; const k1 = Math.ceil(tc), k2 = Math.floor(n - tc);
    if (n < 3) return mean(s);
    let t = (k1 - tc) * s[k1 - 1];
    for (let i = k1 + 1; i <= k2; i++) t += s[i - 1];
    if (k2 < n) t += (n - tc - k2) * s[k2];
    return t / (n - 2 * tc);
  }
  function modeOf(s) {
    let best = s[0], bc = 0, cur = s[0], c = 0, multi = false;
    for (let i = 0; i <= s.length; i++) {
      if (i < s.length && s[i] === cur) { c++; continue; }
      if (c > bc) { bc = c; best = cur; multi = false; } else if (c === bc) multi = true;
      cur = s[i]; c = 1;
    }
    return { mode: best, multi };
  }

  // ---------- normallik ----------
  function shapiroWilk(x) {
    const s = sortNum(x), n = s.length; if (n < 3 || n > 5000) return null;
    if (s[n - 1] - s[0] < 1e-19) return null;
    const m = new Float64Array(n); let ssm = 0;
    for (let i = 0; i < n; i++) { m[i] = qnorm((i + 1 - 0.375) / (n + 0.25)); ssm += m[i] * m[i]; }
    const a = new Float64Array(n);
    if (n === 3) { a[0] = -Math.SQRT1_2; a[2] = Math.SQRT1_2; }
    else {
      const u = 1 / Math.sqrt(n), rs = Math.sqrt(ssm);
      const poly = (c) => c.reduce((acc, ci, i) => acc + ci * u ** i, 0);
      const an = m[n - 1] / rs + poly([0, 0.221157, -0.147981, -2.071190, 4.434685, -2.706056]);
      let phi, start;
      if (n > 5) {
        const an1 = m[n - 2] / rs + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633]);
        phi = (ssm - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * an ** 2 - 2 * an1 ** 2);
        a[n - 1] = an; a[0] = -an; a[n - 2] = an1; a[1] = -an1; start = 2;
      } else {
        phi = (ssm - 2 * m[n - 1] ** 2) / (1 - 2 * an ** 2); a[n - 1] = an; a[0] = -an; start = 1;
      }
      const sp = Math.sqrt(phi);
      for (let i = start; i < n - start; i++) a[i] = m[i] / sp;
    }
    const mu = mean(s); let num = 0, ss = 0;
    for (let i = 0; i < n; i++) { num += a[i] * s[i]; ss += (s[i] - mu) ** 2; }
    let W = num * num / ss; if (W > 1) W = 1;
    let p;
    if (n === 3) { p = Math.max(0, 6 / Math.PI * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75)))); }
    else if (n <= 11) {
      const g = -2.273 + 0.459 * n;
      const mm = 0.5440 - 0.39978 * n + 0.025054 * n * n - 6.714e-4 * n ** 3;
      const sd = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n * n - 0.0020322 * n ** 3);
      const inner = g - Math.log1p(-W);
      p = inner <= 0 ? 0 : 1 - pnorm((-Math.log(inner) - mm) / sd);
    } else {
      const ln = Math.log(n);
      const mm = -1.5861 - 0.31082 * ln - 0.083751 * ln * ln + 0.0038915 * ln ** 3;
      const sd = Math.exp(-0.4803 - 0.082676 * ln + 0.0030302 * ln * ln);
      p = 1 - pnorm((Math.log1p(-W) - mm) / sd);
    }
    return { W, df: n, p };
  }
  // Kolmogorov-Smirnov, Lilliefors düzeltmesi (Dallal-Wilkinson yaklaşımı; SPSS gibi .200 alt sınır)
  function lilliefors(x) {
    const s = sortNum(x), n = s.length; if (n < 5) return null;
    const mu = mean(s), sd = Math.sqrt(variance(s)); if (!(sd > 0)) return null;
    let D = 0;
    for (let i = 0; i < n; i++) { const F = pnorm((s[i] - mu) / sd); D = Math.max(D, (i + 1) / n - F, F - i / n); }
    let nn = n, Dd = D; if (n > 100) { Dd = D * Math.pow(n / 100, 0.49); nn = 100; }
    let p = Math.exp(-7.01256 * Dd * Dd * (nn + 2.78019) + 2.99587 * Dd * Math.sqrt(nn + 2.78019) - 0.122119 + 0.974598 / Math.sqrt(nn) + 1.67997 / nn);
    let lowerBound = false; if (p > 0.2 || !isFinite(p)) { p = 0.2; lowerBound = true; }
    return { D, df: n, p, lowerBound };
  }

  // ---------- çapraz tablo testleri ----------
  function chiSquareTests(table, rowCodes, colCodes) {
    const R = table.length, Cc = table[0].length;
    const rt = table.map(r => sum(r)), ct = Array.from({ length: Cc }, (_, j) => sum(table.map(r => r[j]))), N = sum(rt);
    let chi = 0, g2 = 0, below5 = 0, minE = Infinity;
    const E = table.map((r, i) => r.map((_, j) => rt[i] * ct[j] / N));
    for (let i = 0; i < R; i++) for (let j = 0; j < Cc; j++) {
      const e = E[i][j], o = table[i][j];
      if (e > 0) { chi += (o - e) ** 2 / e; if (o > 0) g2 += 2 * o * Math.log(o / e); }
      if (e < 5) below5++; minE = Math.min(minE, e);
    }
    const df = (R - 1) * (Cc - 1);
    const out = { N, df, chi, pChi: pchisqUpper(chi, df), g2, pG2: pchisqUpper(g2, df), E, below5, cells: R * Cc, minE, rt, ct };
    // doğrusal-doğrusal ilişki
    if (rowCodes && colCodes) {
      let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j < Cc; j++) {
        const w = table[i][j], x = rowCodes[i], y = colCodes[j];
        sx += w * x; sy += w * y; sxx += w * x * x; syy += w * y * y; sxy += w * x * y;
      }
      const cov = sxy - sx * sy / N, vx = sxx - sx * sx / N, vy = syy - sy * sy / N;
      if (vx > 0 && vy > 0) { const r = cov / Math.sqrt(vx * vy); out.lbl = (N - 1) * r * r; out.pLbl = pchisqUpper(out.lbl, 1); }
    }
    if (R === 2 && Cc === 2) {
      const [[a, b], [c, d]] = table;
      const yates = N * Math.max(0, Math.abs(a * d - b * c) - N / 2) ** 2 / (rt[0] * rt[1] * ct[0] * ct[1]);
      out.yates = yates; out.pYates = pchisqUpper(yates, 1);
      // Fisher
      const r1 = a + b, c1 = a + c, lo = Math.max(0, r1 + c1 - N), hi = Math.min(r1, c1);
      const lp = k => lfact(r1) + lfact(N - r1) + lfact(c1) + lfact(N - c1) - lfact(N) - lfact(k) - lfact(r1 - k) - lfact(c1 - k) - lfact(N - r1 - c1 + k);
      const pObs = Math.exp(lp(a)); let two = 0, left = 0, right = 0;
      for (let k = lo; k <= hi; k++) { const pk = Math.exp(lp(k)); if (pk <= pObs * (1 + 1e-7)) two += pk; if (k <= a) left += pk; if (k >= a) right += pk; }
      out.fisher2 = Math.min(1, two); out.fisher1 = Math.min(1, Math.min(left, right));
      out.phi = (a * d - b * c) / Math.sqrt(rt[0] * rt[1] * ct[0] * ct[1]);
    } else out.phi = Math.sqrt(chi / N);
    out.cramerV = Math.sqrt(chi / (N * (Math.min(R, Cc) - 1)));
    out.contC = Math.sqrt(chi / (chi + N));
    return out;
  }

  // ---------- betimsel paket ----------
  function describe(values) {
    const n = values.length; if (!n) return { n: 0 };
    const s = sortNum(values), mo = moments(s), md = modeOf(s);
    const tq = qt(0.975, n - 1);
    return Object.assign(mo, {
      sum: sum(s), min: s[0], max: s[n - 1], range: s[n - 1] - s[0], median: pctH(s, .5),
      mode: md.mode, multiMode: md.multi, p25: pctH(s, .25), p75: pctH(s, .75), iqr: pctH(s, .75) - pctH(s, .25),
      trim5: trimmedMean5(s), ciLo: n > 1 ? mo.mean - tq * mo.se : NaN, ciHi: n > 1 ? mo.mean + tq * mo.se : NaN,
      hinges: tukeyHinges(s), sorted: s,
      pct: p => pctH(s, p)
    });
  }

  return { lgamma, gammp, gammq, ibeta, pnorm, qnorm, pt, qt, pchisqUpper, pfUpper, mean, variance, moments, pctH, tukeyHinges, median, trimmedMean5, modeOf, shapiroWilk, lilliefors, chiSquareTests, describe, sortNum, sum };
})();
if (typeof module !== 'undefined') module.exports = ST;
