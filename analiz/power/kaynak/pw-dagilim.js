/* ==========================================================================
   Acadex Power · olasılık dağılımları (pw-dagilim.js), Faz 1 · 20.12.2026
   Merkezi ve merkezi olmayan t, χ², F; normal. Güç analizinin bütün sayısal temeli burada; DOM'suz, bağımlılıksız
   (Node testleri vm ile yükler). Doğruluk hedefi: göreli 1e-10 (scipy.stats ile tests/fixtures/power-ref.json karşılaştırması).
   - Tamamlanmamış beta: Lentz sürekli kesri (Numerical Recipes betacf), simetri ile hızlı yakınsayan yan.
   - Tamamlanmamış gama: seri (x < a+1) ya da sürekli kesir.
   - Normal: Φ tamamlanmamış gamadan (Φ(x) = ½·Q(½, x²/2), kuyrukta kayıpsız); Φ⁻¹ Acklam + iki Halley adımı.
   - Merkezi olmayan t: Lenth (1989, AS 243) Poisson karışımı; terimler kipten (j = ⌊δ²/2⌋) iki yöne toplanır, büyük δ'da taşma yok.
   - Merkezi olmayan χ² ve F: Poisson(λ/2) karışımı, yine kipten iki yöne.
   - Ters işlevler (q*): üst kuyruk olasılığı için ikiye bölme + sekant; kuyrukta göreli doğruluk korunur.
   ========================================================================== */
const DAG = (() => {
  'use strict';
  const LN_SQRT_2PI = 0.9189385332046728, EPS = 1e-15;
  /* ln Γ(x) — Lanczos (g = 7, n = 9), x > 0 */
  const LC = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgam(x) { if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x); x -= 1; let a = LC[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += LC[i] / (x + i); return LN_SQRT_2PI + (x + 0.5) * Math.log(t) - t + Math.log(a); }
  /* düzenlenmiş tamamlanmamış beta I_x(a, b) */
  function betacf(a, b, x) { const FP = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - (qab * x) / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= 3000; m++) { const m2 = 2 * m; let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-16) break; } return h; }
  function lbetaOn(a, b, x) { return lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log1p(-x); }
  function betai(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lbetaOn(a, b, x)); return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b; }
  /* 1 − I_x(a, b) = I_{1−x}(b, a), kuyrukta kayıpsız */
  function betaiUst(a, b, x) { if (x <= 0) return 1; if (x >= 1) return 0; return betai(b, a, 1 - x); }
  /* düzenlenmiş tamamlanmamış gama P(a, x), Q(a, x) */
  function gser(a, x) { let ap = a, s = 1 / a, d = s; for (let n = 1; n < 10000; n++) { ap += 1; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * EPS) break; } return s * Math.exp(-x + a * Math.log(x) - lgam(a)); }
  function gcf(a, x) { const FP = 1e-300; let b = x + 1 - a, c = 1 / FP, d = 1 / b, h = d; for (let i = 1; i < 10000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < FP) d = FP; c = b + an / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; } return Math.exp(-x + a * Math.log(x) - lgam(a)) * h; }
  const gamP = (a, x) => (x <= 0 ? 0 : x < a + 1 ? gser(a, x) : 1 - gcf(a, x));
  const gamQ = (a, x) => (x <= 0 ? 1 : x < a + 1 ? 1 - gser(a, x) : gcf(a, x));
  /* normal */
  const pnorm = (x) => (x >= 0 ? 1 - 0.5 * gamQ(0.5, (x * x) / 2) : 0.5 * gamQ(0.5, (x * x) / 2));
  const snorm = (x) => pnorm(-x);
  const dnorm = (x) => Math.exp(-0.5 * x * x - LN_SQRT_2PI);
  function qnorm(p) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239], b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1], c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    let x; const pl = 0.02425; if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p <= 1 - pl) { const q = p - 0.5, r = q * q; x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    for (let i = 0; i < 2; i++) { const e = (p < 0.5 ? pnorm(x) - p : -(snorm(x) - (1 - p))), u = e / dnorm(x); x = x - u / (1 + (x * u) / 2); } return x; }
  /* merkezi t */
  function pt(t, v) { if (!isFinite(v)) return pnorm(t); const x = v / (v + t * t), u = 0.5 * betai(v / 2, 0.5, x); return t >= 0 ? 1 - u : u; }
  function st(t, v) { return pt(-t, v); }
  /* merkezi olmayan t: P(T ≤ t; ν, δ) — Lenth (1989) */
  function pnt(t, v, delta) { if (!delta) return pt(t, v); if (!isFinite(v)) return pnorm(t - delta);
    if (t < 0) return 1 - pntPoz(-t, v, -delta); return pntPoz(t, v, delta); }
  function pntPoz(t, v, delta) { /* t ≥ 0 */ const x = (t * t) / (t * t + v), lam = (delta * delta) / 2, b = v / 2; let toplam = 0;
    if (x > 0) { const k = Math.max(0, Math.floor(lam)), terim = (j) => { const lp = -lam + j * Math.log(lam || 1e-300) - lgam(j + 1), lq = -lam + j * Math.log(lam || 1e-300) - lgam(j + 1.5); const p = lam === 0 ? (j === 0 ? 1 : 0) : Math.exp(lp), q = lam === 0 ? (j === 0 ? 1 / Math.exp(lgam(1.5)) : 0) : Math.exp(lq); return p * betai(j + 0.5, b, x) + (delta / Math.SQRT2) * q * betai(j + 1, b, x); };
      for (let j = k; j < k + 100000; j++) { const s = terim(j); toplam += s; if (j > k + 5 && Math.abs(s) < 1e-17 * Math.max(1e-300, Math.abs(toplam))) break; if (j > k + 5 && Math.abs(s) < 1e-300) break; }
      for (let j = k - 1; j >= 0; j--) { const s = terim(j); toplam += s; if (Math.abs(s) < 1e-17 * Math.max(1e-300, Math.abs(toplam))) break; } }
    const r = pnorm(-delta) + 0.5 * toplam; return Math.min(1, Math.max(0, r)); }
  const snt = (t, v, delta) => (t >= 0 ? 1 - pntPoz(t, v, delta) : pntPoz(-t, v, -delta));   /* P(T > t) */
  /* χ² */
  const pchisq = (x, v) => gamP(v / 2, x / 2), schisq = (x, v) => gamQ(v / 2, x / 2);
  function poisKarisim(lam, f) { /* Σ_j Pois(j; lam) f(j), kipten iki yöne */ if (lam <= 0) return f(0); const k = Math.floor(lam), w = (j) => Math.exp(-lam + j * Math.log(lam) - lgam(j + 1)); let s = 0;
    for (let j = k; j < k + 100000; j++) { const t = w(j) * f(j); s += t; if (j > k + 5 && w(j) < 1e-18) break; } for (let j = k - 1; j >= 0; j--) { const ww = w(j); s += ww * f(j); if (ww < 1e-18) break; } return s; }
  const pnchisq = (x, v, lam) => (x <= 0 ? 0 : Math.min(1, poisKarisim(lam / 2, (j) => pchisq(x, v + 2 * j))));
  const snchisq = (x, v, lam) => (x <= 0 ? 1 : Math.min(1, poisKarisim(lam / 2, (j) => schisq(x, v + 2 * j))));
  /* F */
  const pf = (x, d1, d2) => (x <= 0 ? 0 : betai(d1 / 2, d2 / 2, (d1 * x) / (d1 * x + d2))), sf = (x, d1, d2) => (x <= 0 ? 1 : betaiUst(d1 / 2, d2 / 2, (d1 * x) / (d1 * x + d2)));
  const snf = (x, d1, d2, lam) => (x <= 0 ? 1 : Math.min(1, poisKarisim(lam / 2, (j) => betaiUst(d1 / 2 + j, d2 / 2, (d1 * x) / (d1 * x + d2)))));
  const pnf = (x, d1, d2, lam) => 1 - snf(x, d1, d2, lam);
  /* ters: üst kuyruk olasılığı a için x (s azalan) */
  function tersUst(s, a, lo, hi) { let flo = s(lo) - a, fhi = s(hi) - a; let n = 0; while (fhi > 0 && n++ < 200) { lo = hi; flo = fhi; hi *= 2; fhi = s(hi) - a; }
    for (let i = 0; i < 300; i++) { const m = 0.5 * (lo + hi), fm = s(m) - a; if (fm > 0) lo = m; else hi = m; if (hi - lo <= 1e-15 * Math.max(1, Math.abs(m))) break; } return 0.5 * (lo + hi); }
  function qt(p, v) { /* alt kuyruk p */ if (p === 0.5) return 0; if (!isFinite(v)) return qnorm(p); if (p < 0.5) return -qt(1 - p, v); const a = 1 - p; let lo = 0, hi = Math.max(1, Math.abs(qnorm(p)) * 2); return tersUst((x) => st(x, v), a, lo, hi); }
  const qtUst = (a, v) => (a > 0.5 ? -qtUst(1 - a, v) : tersUst((x) => st(x, v), a, 0, Math.max(1, -qnorm(a) * 2)));
  const qchisqUst = (a, v) => tersUst((x) => schisq(x, v), a, 0, Math.max(1, v + 10 * Math.sqrt(2 * v)));
  const qchisqAlt = (a, v) => tersUst((x) => -pchisq(x, v), -a, 0, Math.max(1, v + 10 * Math.sqrt(2 * v)));
  const qfUst = (a, d1, d2) => tersUst((x) => sf(x, d1, d2), a, 0, 10);
  const qfAlt = (a, d1, d2) => tersUst((x) => -pf(x, d1, d2), -a, 0, 10);
  return { lgam, betai, betaiUst, gamP, gamQ, pnorm, snorm, dnorm, qnorm, pt, st, qt, qtUst, pnt, snt, pchisq, schisq, pnchisq, snchisq, qchisqUst, qchisqAlt, pf, sf, pnf, snf, qfUst, qfAlt, poisKarisim };
})();
if (typeof module !== 'undefined') module.exports = DAG;
