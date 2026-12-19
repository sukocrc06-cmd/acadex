/* ==========================================================================
   Acadex PLS · hesap motoru (pls-motor.js), Faz 1 · 19.12.2026
   DOM'suz; tarayıcıda, Web Worker'da ve Node'da (testler) aynı kod koşar.
   PLS yol modeli (Wold, 1982; Lohmöller, 1989):
     1. Göstergeler ortalama 0, S.S. 1 (N − 1 bölen) yapılır; eksik değer ya ortalamayla doldurulur ya da vaka silinir.
     2. Dış ağırlıklar 1 ile başlar. Yineleme:
        dış vekil   Y_j = X_j w_j (ölçeklenir: S.S. 1)
        iç ağırlık  e_ji: yol şeması (öncül: Y_j'nin öncüllerine çoklu regresyon katsayısı; ardıl: korelasyon),
                    merkez şeması (komşulukta korelasyonun işareti), faktör şeması (komşulukta korelasyon)
        iç vekil    Z_j = Σ_i e_ji Y_i (ölçeklenir)
        Mod A (yansıtıcı)     w_j = cov(X_j, Z_j)          Mod B (biçimlendirici)  w_j = (X_jᵀX_j)⁻¹ X_jᵀ Z_j
        durma: max |w_yeni − w_eski| < ölçüt (SmartPLS varsayılanı 10⁻⁷), en çok 300 yineleme.
     3. Yapı puanları Y_j; yol katsayıları her içsel yapı için öncüllerine standart regresyon (EKK); yük = cor(x, Y_j).
   Tek göstergeli yapı: ağırlık = yük = 1. Ağırlıklar, yapı puanı S.S. 1 olacak biçimde ölçeklenir (SmartPLS, plspm).
   Test: node tests/analiz-pls.js (Python plspm 0.5.7 ile bağımsız karşılaştırma)
   ========================================================================== */
const PLSM = (() => {
  'use strict';
  const SURUM_MOTOR = 'pls-motor 1.0';
  /* ---------- küçük doğrusal cebir ---------- */
  const sifir = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  function cozum(A, b) { /* A x = b, kısmi pivotlu Gauss; tekilse null */ const n = A.length, M = A.map((r, i) => [...r, b[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; if (Math.abs(M[p][k]) < 1e-12) return null; [M[k], M[p]] = [M[p], M[k]]; for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; if (!f) continue; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; } } const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; } return x; }
  function ters(A) { const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; if (Math.abs(M[p][k]) < 1e-12) return null; [M[k], M[p]] = [M[p], M[k]]; const d = M[k][k]; for (let j = 0; j < 2 * n; j++) M[k][j] /= d; for (let i = 0; i < n; i++) if (i !== k && M[i][k]) { const f = M[i][k]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; } } return M.map((r) => r.slice(n)); }
  const ort = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const sd = (x, m = ort(x)) => Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1));
  const kor = (a, b) => { const n = a.length, ma = ort(a), mb = ort(b); let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; } return sa > 0 && sb > 0 ? s / Math.sqrt(sa * sb) : 0; };
  const olcekle = (y) => { const m = ort(y), s = sd(y, m); return s > 0 ? y.map((v) => (v - m) / s) : y.map(() => 0); };
  /* korelasyon matrisi R (p × p), standart sütunlardan */
  function korMat(Z) { const p = Z.length, n = Z[0].length, R = sifir(p, p); for (let i = 0; i < p; i++) { R[i][i] = 1; for (let j = 0; j < i; j++) { let s = 0; const a = Z[i], b = Z[j]; for (let k = 0; k < n; k++) s += a[k] * b[k]; R[i][j] = R[j][i] = s / (n - 1); } } return R; }
  /* standartlaştırılmış regresyon: y'nin xs üzerindeki katsayıları, R², düzeltilmiş R² */
  function regStd(Rxx, rxy, n) { const b = cozum(Rxx, rxy); if (!b) return null; const r2 = b.reduce((s, v, i) => s + v * rxy[i], 0), k = b.length; return { b, r2, r2d: 1 - ((1 - r2) * (n - 1)) / (n - k - 1) }; }
  /* VIF'ler: korelasyon matrisinin tersinin köşegeni */
  function vif(R) { if (R.length < 2) return R.map(() => 1); const T = ters(R); return T ? T.map((r, i) => r[i]) : R.map(() => Infinity); }

  /* ---------- veri hazırlığı ----------
     model: { yapilar: [{ ad, mod: 'A' | 'B', gostergeler: [veri sütun adı] }], yollar: [[kaynak, hedef]] }  (adlar yapı adı)
     veri: { ad: [sütun adları], cols: [[sayı | null]] }  ayar.eksik: 'ortalama' (SmartPLS varsayılanı) | 'liste' */
  function hazirla(model, veri, ayar = {}) {
    const gAd = [...new Set(model.yapilar.flatMap((y) => y.gostergeler))], ix = gAd.map((a) => veri.ad.indexOf(a)); ix.forEach((i, k) => { if (i < 0) throw new Error(`Veride olmayan gösterge: ${gAd[k]}`); });
    const ham = ix.map((i) => veri.cols[i].map((x) => (typeof x === 'number' && isFinite(x) ? x : null))), n0 = ham[0].length, eksikSay = ham.map((c) => c.filter((x) => x === null).length);
    let satir = Array.from({ length: n0 }, (_, i) => i), X; const yontem = ayar.eksik === 'liste' ? 'liste' : 'ortalama';
    if (yontem === 'liste') { satir = satir.filter((r) => ham.every((c) => c[r] !== null)); X = ham.map((c) => satir.map((r) => c[r])); }
    else X = ham.map((c) => { const v = c.filter((x) => x !== null), m = v.length ? ort(v) : 0; return c.map((x) => (x === null ? m : x)); });
    const N = X[0].length; if (N < 3) throw new Error('Analiz için yeterli vaka yok.');
    const mu = X.map(ort), s = X.map((c, j) => sd(c, mu[j])), sabit = gAd.filter((_, j) => !(s[j] > 0)); if (sabit.length) throw new Error(`Varyansı sıfır olan gösterge: ${sabit.join(', ')}`);
    const Z = X.map((c, j) => c.map((v) => (v - mu[j]) / s[j]));
    return { gAd, Z, N, satir, n0, eksikSay, eksikYontem: yontem, ort: mu, ss: s }; }

  /* ---------- PLS algoritması ---------- */
  function kestir(model, veri, ayar = {}) {
    const t0 = Date.now(), H = hazirla(model, veri, ayar), { gAd, Z, N } = H, Y = model.yapilar, J = Y.length, yAd = Y.map((y) => y.ad), yi = new Map(yAd.map((a, i) => [a, i]));
    const blok = Y.map((y) => y.gostergeler.map((g) => gAd.indexOf(g))); blok.forEach((b, j) => { if (!b.length) throw new Error(`"${yAd[j]}" yapısının göstergesi yok.`); });
    const D = sifir(J, J); /* D[i][j] = 1: i → j */ for (const [a, b] of model.yollar) { const i = yi.get(a), j = yi.get(b); if (i === undefined || j === undefined) throw new Error(`Yol bilinmeyen yapıya: ${a} → ${b}`); D[i][j] = 1; }
    const sema = ['path', 'centroid', 'factor'].includes(ayar.sema) ? ayar.sema : 'path', maxIt = ayar.maxIter || 300, olcut = ayar.durdur || 1e-7;
    const Rb = blok.map((b) => b.map((p) => b.map((q) => { if (p === q) return 1; let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * Z[q][k]; return s / (N - 1); })));
    const puan = (j, w) => { const b = blok[j], y = new Array(N).fill(0); b.forEach((p, a) => { const z = Z[p], c = w[a]; for (let k = 0; k < N; k++) y[k] += c * z[k]; }); return y; };
    const ol = (j, w) => { /* ağırlığı yapı puanı S.S. 1 olacak biçimde ölçekle: var(Xw) = wᵀ R w */ let v = 0; const R = Rb[j]; for (let a = 0; a < w.length; a++) for (let b = 0; b < w.length; b++) v += w[a] * w[b] * R[a][b]; const k = v > 0 ? 1 / Math.sqrt(v) : 1; return w.map((x) => x * k); };
    let W = blok.map((b, j) => ol(j, b.map(() => 1))), it = 0, yak = false, fark = Infinity;
    for (; it < maxIt; it++) {
      const Yp = W.map((w, j) => puan(j, w)), Ry = korMat(Yp), E = sifir(J, J);
      for (let j = 0; j < J; j++) {
        if (sema === 'path') { const once = [], sonra = []; for (let i = 0; i < J; i++) { if (D[i][j]) once.push(i); if (D[j][i]) sonra.push(i); }
          if (once.length) { const r = regStd(once.map((a) => once.map((b) => Ry[a][b])), once.map((a) => Ry[a][j]), N); if (r) once.forEach((a, k) => (E[j][a] = r.b[k])); }
          sonra.forEach((a) => (E[j][a] = Ry[j][a])); }
        else for (let i = 0; i < J; i++) if (i !== j && (D[i][j] || D[j][i])) E[j][i] = sema === 'centroid' ? Math.sign(Ry[i][j]) : Ry[i][j]; }
      const Wy = W.map((w, j) => { const b = blok[j]; if (b.length === 1) return [1]; let z = new Array(N).fill(0); let bos = true; for (let i = 0; i < J; i++) if (E[j][i]) { bos = false; const y = Yp[i], c = E[j][i]; for (let k = 0; k < N; k++) z[k] += c * y[k]; } if (bos) z = Yp[j]; z = olcekle(z);
        const cxz = b.map((p) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * z[k]; return s / (N - 1); });
        const w2 = Y[j].mod === 'B' ? cozum(Rb[j], cxz) || cxz : cxz; return ol(j, w2); });
      fark = 0; Wy.forEach((w, j) => w.forEach((v, a) => { fark = Math.max(fark, Math.abs(v - W[j][a])); })); W = Wy; if (fark < olcut) { yak = true; it++; break; } }
    /* sonuçlar */
    const Yp = W.map((w, j) => puan(j, w)), Ry = korMat(Yp), yol = sifir(J, J), r2 = new Array(J).fill(null), r2d = new Array(J).fill(null), icVif = {};
    for (let j = 0; j < J; j++) { const once = []; for (let i = 0; i < J; i++) if (D[i][j]) once.push(i); if (!once.length) continue; const Rxx = once.map((a) => once.map((b) => Ry[a][b])), r = regStd(Rxx, once.map((a) => Ry[a][j]), N); if (!r) throw new Error(`"${yAd[j]}" öncülleri tam çoklu doğrusal; yol katsayıları kestirilemiyor.`); once.forEach((a, k) => (yol[a][j] = r.b[k])); r2[j] = r.r2; r2d[j] = r.r2d; const v = vif(Rxx); once.forEach((a, k) => (icVif[yAd[a] + '→' + yAd[j]] = v[k])); }
    const yuk = blok.map((b, j) => b.map((p) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * Yp[j][k]; return s / (N - 1); }));
    const disVif = blok.map((b, j) => (b.length > 1 ? vif(Rb[j]) : [null]));
    const satir = []; Y.forEach((y, j) => blok[j].forEach((p, a) => satir.push({ yapi: y.ad, gosterge: gAd[p], yuk: yuk[j][a], agirlik: W[j][a], vif: disVif[j][a], mod: y.mod })));
    const yollar = model.yollar.map(([a, b]) => ({ k: a, h: b, b: yol[yi.get(a)][yi.get(b)], vif: icVif[a + '→' + b] }));
    /* çapraz yükler: her gösterge × her yapı (Faz 2 tablosu için hazır) */
    const capraz = gAd.map((g, p) => Yp.map((y) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * y[k]; return s / (N - 1); }));
    return { surum: SURUM_MOTOR, N, n0: H.n0, eksikYontem: H.eksikYontem, eksikSay: H.eksikSay, satirIx: H.satir, sema, iter: it, yakinsadi: yak, sonFark: fark, olcut, maxIter: maxIt, yapilar: yAd, modlar: Y.map((y) => y.mod), gostergeler: gAd, blok: blok.map((b) => b.map((p) => gAd[p])), W, yuk, yol, D, r2, r2d, satir, yollar, Ry, puan: Yp, capraz, ms: Date.now() - t0 }; }

  return { kestir, hazirla, korMat, regStd, vif, cozum, ters, kor, ort, sd, olcekle, SURUM_MOTOR };
})();
if (typeof module !== 'undefined') module.exports = PLSM;
