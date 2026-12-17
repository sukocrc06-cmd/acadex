/* ==========================================================================
   Acadex SEM · hesap motoru (sem-motor.js), Faz 1 · 18.12.2026
   Kovaryans yapısı ML kestirimi, RAM gösterimi:  v = A v + u,  Cov(u) = S,  Σ(θ) = F (I−A)⁻¹ S (I−A)⁻ᵀ Fᵀ
   - Gözlenenler değişken listesinin başında (F = [I 0]); A[i][j] ≠ 0  ⇔  j → i yolu.
   - Hata terimleri açık gizil değişkendir (hata → sahip yolu 1'e sabit), AMOS'taki gibi.
   - En iyileme: Fisher puanlaması (beklenen Hessian) + adım yarılama; aynı etiketli parametreler eşittir.
   - Olabilirlik: 'wishart' (AMOS: S n−1 ile, χ² = (N−1)·F) ya da 'normal' (lavaan varsayılanı: S N ile, χ² = N·F).
   - Standart hata: Cov(θ̂) = (2/n)·H⁻¹, H_kl = tr(Σ⁻¹ Δk Σ⁻¹ Δl)  (beklenen bilgi).
   Doğrulama: tests/analiz-sem.js — bağımsız SciPy çözümü + lavaan'ın yayımlanmış Holzinger-Swineford / Political Democracy değerleri.
   DOM'a dokunmaz; Node'da da çalışır (testler vm ile yükler).
   ========================================================================== */
const SEMM = (() => {
  'use strict';
  /* ---------- küçük doğrusal cebir (yoğun, Float64) ---------- */
  /* satırlar düz dizi: küçük matrislerde V8'de Float64Array'den çok daha hızlı ayrılır (bootstrap binlerce kez çağırır) */
  const sifir = (r, c) => { const M = new Array(r); for (let i = 0; i < r; i++) { const x = new Array(c); for (let j = 0; j < c; j++) x[j] = 0; M[i] = x; } return M; };
  const birim = (n) => { const M = sifir(n, n); for (let i = 0; i < n; i++) M[i][i] = 1; return M; };
  const carp = (A, B) => { const n = A.length, k = B.length, m = B[0].length, C = sifir(n, m); for (let i = 0; i < n; i++) { const Ai = A[i], Ci = C[i]; for (let t = 0; t < k; t++) { const a = Ai[t]; if (a === 0) continue; const Bt = B[t]; for (let j = 0; j < m; j++) Ci[j] += a * Bt[j]; } } return C; };
  const devrik = (A) => { const n = A.length, m = A[0].length, T = sifir(m, n); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) T[j][i] = A[i][j]; return T; };
  /* Cholesky; pozitif tanımlı değilse null */
  const chol = (A) => { const n = A.length, L = sifir(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 1e-14)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; } return L; };
  const cholTers = (L) => { const n = L.length, Li = sifir(n, n); for (let i = 0; i < n; i++) { Li[i][i] = 1 / L[i][i]; for (let j = 0; j < i; j++) { let s = 0; for (let k = j; k < i; k++) s -= L[i][k] * Li[k][j]; Li[i][j] = s / L[i][i]; } } const R = sifir(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = 0; for (let k = i; k < n; k++) s += Li[k][i] * Li[k][j]; R[i][j] = R[j][i] = s; } return R; };
  const logdetL = (L) => { let s = 0; for (let i = 0; i < L.length; i++) s += Math.log(L[i][i]); return 2 * s; };
  /* genel ters (kısmi pivotlu Gauss-Jordan); tekilse null */
  const ters = (A) => { const n = A.length, M = A.map((r) => Float64Array.from(r)), I = birim(n); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-13) return null; [M[c], M[p]] = [M[p], M[c]]; [I[c], I[p]] = [I[p], I[c]]; const d = M[c][c]; for (let j = 0; j < n; j++) { M[c][j] /= d; I[c][j] /= d; } for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < n; j++) { M[r][j] -= f * M[c][j]; I[r][j] -= f * I[c][j]; } } } return I; };
  /* simetrik matris özdeğerleri (Jacobi) — tanımlanabilirlik denetimi için */
  const ozdeger = (A) => { const n = A.length, M = A.map((r) => Float64Array.from(r)); for (let sw = 0; sw < 80; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += M[i][j] * M[i][j]; if (off < 1e-22) break; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(M[p][q]) < 1e-300) continue; const th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; } } } return Array.from({ length: n }, (_, i) => M[i][i]).sort((a, b) => a - b); };

  /* ---------- dağılımlar ---------- */
  const lgam = (x) => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
  const gamP = (a, x) => { if (x <= 0) return 0; if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let n = 0; n < 2000; n++) { d *= x / ++ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-16) break; } return s * Math.exp(-x + a * Math.log(x) - lgam(a)); } let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d; for (let i = 1; i < 2000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break; } return 1 - Math.exp(-x + a * Math.log(x) - lgam(a)) * h; };
  const pchisq = (x, df) => gamP(df / 2, x / 2);
  /* merkezi olmayan ki-kare dağılım fonksiyonu (Poisson karışımı, kip çevresinden iki yöne) */
  const pnchisq = (x, df, lam) => { if (lam <= 0) return pchisq(x, df); const h = lam / 2, k0 = Math.floor(h), w = (k) => Math.exp(-h + k * Math.log(h) - lgam(k + 1)); let s = 0; for (let k = k0; k < k0 + 100000; k++) { const t = w(k); s += t * pchisq(x, df + 2 * k); if (t < 1e-14 && k > k0 + 5) break; } for (let k = k0 - 1; k >= 0; k--) { const t = w(k); s += t * pchisq(x, df + 2 * k); if (t < 1e-14) break; } return Math.min(1, Math.max(0, s)); };
  const pnorm = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989422804014327 * Math.exp(-z * z / 2); let p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); if (Math.abs(z) > 6) { /* uç kuyruk: Mills oranı */ const az = Math.abs(z); p = d / az * (1 - 1 / (az * az) + 3 / Math.pow(az, 4)); } return z > 0 ? 1 - p : p; };
  /* çift yönlü normal p: erfc ile yüksek doğruluk */
  const erfc = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
  const pIki = (z) => Math.min(1, erfc(Math.abs(z) / Math.SQRT2));
  const qchisq = (p, df) => { let lo = 0, hi = Math.max(10, df * 10 + 100); while (pchisq(hi, df) < p) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (pchisq(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
  /* pnchisq(x, df, λ) = hedef olacak λ (λ'ya göre azalan) */
  const lamBul = (x, df, hedef) => { if (pnchisq(x, df, 0) < hedef) return 0; let lo = 0, hi = Math.max(1, x); while (pnchisq(x, df, hi) > hedef) hi *= 2; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (pnchisq(x, df, m) > hedef) lo = m; else hi = m; if (hi - lo < 1e-10 * Math.max(1, hi)) break; } return (lo + hi) / 2; };

  /* ---------- örneklem momentleri (liste bazında silme) ---------- */
  const momentler = (cols) => { const p = cols.length, n0 = p ? cols[0].length : 0, ok = []; for (let r = 0; r < n0; r++) if (cols.every((c) => typeof c[r] === 'number' && isFinite(c[r]))) ok.push(r); const N = ok.length, ort = cols.map((c) => ok.reduce((s, r) => s + c[r], 0) / (N || 1)), K = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) { let s = 0; for (const r of ok) s += (cols[i][r] - ort[i]) * (cols[j][r] - ort[j]); K[i][j] = K[j][i] = s; } return { N, dusen: n0 - N, ort, kare: K }; };

  /* ---------- model → parametreler ----------
     model = { gozlenen:[ad…] (veri sırası), gizil:[ad…] (hatalar dahil), yollar:[{k, h, sabit?, etiket?}], kovlar:[{a, b, sabit?, etiket?}],
               varyans:{ad: sabit} (dışsal değişkenin varyansını sabitlemek için, ör. faktör varyansı = 1) }
     Dışsal (içeri yol almayan) her değişkenin varyansı serbesttir (varyans[ad] verilmediyse); içsel değişkenin varyansı hatasından gelir. */
  function hazirla(model) {
    const ad = [...model.gozlenen, ...model.gizil], p = model.gozlenen.length, m = ad.length, ix = new Map(ad.map((a, i) => [a, i]));
    if (ix.size !== m) throw new Error('Aynı adı taşıyan iki değişken var.');
    const ic = new Set(model.yollar.map((y) => y.h)), girdi = [], par = [], etk = new Map();
    const ekle = (tur, i, j, y) => { if (y.sabit !== undefined && y.sabit !== null && y.sabit !== '') { girdi.push({ tur, i, j, sabit: +y.sabit }); return; } let k; if (y.etiket && etk.has(y.etiket)) k = etk.get(y.etiket); else { k = par.length; par.push({ tur, i, j, etiket: y.etiket || '', yer: [] }); if (y.etiket) etk.set(y.etiket, k); } par[k].yer.push({ tur, i, j }); girdi.push({ tur, i, j, k }); };
    for (const y of model.yollar) { if (!ix.has(y.k) || !ix.has(y.h)) throw new Error(`Yol için değişken bulunamadı: ${y.k} → ${y.h}`); if (y.k === y.h) throw new Error(`Değişken kendine yol veremez: ${y.k}`); ekle('A', ix.get(y.h), ix.get(y.k), y); }
    for (const a of ad) if (!ic.has(a)) ekle('S', ix.get(a), ix.get(a), { sabit: model.varyans && model.varyans[a] !== undefined ? model.varyans[a] : undefined, etiket: model.etiketVar && model.etiketVar[a] });
    for (const c of model.kovlar || []) { if (!ix.has(c.a) || !ix.has(c.b)) throw new Error(`Kovaryans için değişken bulunamadı: ${c.a} ↔ ${c.b}`); const i = ix.get(c.a), j = ix.get(c.b); if (i === j) continue; ekle('S', Math.max(i, j), Math.min(i, j), c); }
    /* döngüsel (özyinelemeli) model uyarısı: (I−A) tersinir olmalı; Faz 1 özyinelemesiz modeller için */
    return { ad, p, m, ix, ic, girdi, par };
  }
  function matrisler(H, t) { const A = sifir(H.m, H.m), S = sifir(H.m, H.m); for (const g of H.girdi) { const v = g.k === undefined ? g.sabit : t[g.k]; if (g.tur === 'A') A[g.i][g.j] = v; else { S[g.i][g.j] = v; S[g.j][g.i] = v; } } return { A, S }; }
  function ortuk(H, t) { const { A, S } = matrisler(H, t), IA = birim(H.m); for (let i = 0; i < H.m; i++) for (let j = 0; j < H.m; j++) IA[i][j] -= A[i][j]; const B = ters(IA); if (!B) return null; const C = carp(carp(B, S), devrik(B)); const Sg = sifir(H.p, H.p); for (let i = 0; i < H.p; i++) for (let j = 0; j < H.p; j++) Sg[i][j] = C[i][j]; return { A, S, B, C, Sg }; }
  /* her parametre için ∂Σ/∂θ (p×p) */
  function turevler(H, O) { const p = H.p, G = O.B.slice(0, p), Hc = O.C.slice(0, p); return H.par.map((pr) => { const D = sifir(p, p); for (const y of pr.yer) { const gi = (k) => { const v = new Float64Array(p); for (let r = 0; r < p; r++) v[r] = G[r][k]; return v; }; if (y.tur === 'A') { const g = gi(y.i), h = new Float64Array(p); for (let r = 0; r < p; r++) h[r] = Hc[r][y.j]; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) D[a][b] += g[a] * h[b] + h[a] * g[b]; } else { const gI = gi(y.i), gJ = gi(y.j); for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) D[a][b] += y.i === y.j ? gI[a] * gI[b] : gI[a] * gJ[b] + gJ[a] * gI[b]; } } return D; }); }
  const iz = (X, Y) => { let s = 0; const n = X.length; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += X[i][j] * Y[j][i]; return s; };
  function amac(H, t, Sm, ldS) { const O = ortuk(H, t); if (!O) return null; const L = chol(O.Sg); if (!L) return null; const W = cholTers(L); let tr = 0; for (let i = 0; i < H.p; i++) for (let j = 0; j < H.p; j++) tr += Sm[i][j] * W[j][i]; return { F: logdetL(L) + tr - ldS - H.p, O, W }; }

  /* başlangıç değerleri: işaretçi göstergeye göre kaba yük, varyansların yarısı artık */
  function baslangic(H, Sm, model) {
    const t = new Float64Array(H.par.length), vr = (i) => (i < H.p ? Sm[i][i] : null), yuk = new Map();
    /* gizil değişkenin ölçek göstergesi: 1'e sabit ilk gözlenen çocuk */
    const cocuk = new Map(); for (const y of model.yollar) { const k = H.ix.get(y.k), h = H.ix.get(y.h); if (k >= H.p && h < H.p) { if (!cocuk.has(k)) cocuk.set(k, []); cocuk.get(k).push({ h, sabit: y.sabit }); } }
    const fiVar = new Map(); for (const [k, ls] of cocuk) { const mk = ls.find((c) => c.sabit !== undefined && c.sabit !== null && c.sabit !== '') || ls[0]; const fv = model.varyans && model.varyans[H.ad[k]] !== undefined ? +model.varyans[H.ad[k]] : 0.5 * vr(mk.h) * (mk.sabit ? 1 / (mk.sabit * mk.sabit) : 1); fiVar.set(k, { fv, mk: mk.h, lm: +mk.sabit || Math.sqrt(0.5 * vr(mk.h) / (fv || 1)) }); }
    H.par.forEach((pr, k) => { const { tur, i, j } = pr; if (tur === 'A') { if (i < H.p && fiVar.has(j)) { const f = fiVar.get(j); t[k] = model.varyans && model.varyans[H.ad[j]] !== undefined ? Math.sqrt(0.5 * vr(i)) : Sm[i][f.mk] / (f.lm * f.fv || 1); if (!isFinite(t[k]) || Math.abs(t[k]) > 50) t[k] = 1; } else t[k] = model.hata && model.hata[H.ad[j]] ? 1 : 0; }
      else if (i === j) { const sahip = model.hataSahibi && model.hataSahibi[H.ad[i]]; if (sahip !== undefined) { const si = H.ix.get(sahip); t[k] = si < H.p ? 0.5 * vr(si) : 0.5 * (fiVar.has(si) ? fiVar.get(si).fv : 1); } else if (i < H.p) t[k] = vr(i); else t[k] = fiVar.has(i) ? fiVar.get(i).fv : 1; if (!(t[k] > 0)) t[k] = 0.5; }
      else t[k] = i < H.p && j < H.p ? Sm[i][j] : 0; });
    return t;
  }

  /* ---------- kestirim ---------- */
  /* Fisher puanlaması + adım yarılama (kestir ve bootstrap ortak); t, cur başlangıç noktası */
  function enIyile(H, Sm, ldS, t, cur, maxIter, tol) {
    const q = H.par.length, p = H.p, uyari = [];
    let it = 0, yak = false, Hs = null, g = null;
    for (; it < maxIter; it++) {
      const D = turevler(H, cur.O), W = cur.W, Rm = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Rm[i][j] = cur.O.Sg[i][j] - Sm[i][j];
      const M = carp(carp(W, Rm), W); g = D.map((Dk) => { let s = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) s += M[i][j] * Dk[j][i]; return s; });
      const WD = D.map((Dk) => carp(W, Dk)); Hs = sifir(q, q); for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) Hs[a][b] = Hs[b][a] = iz(WD[a], WD[b]);
      const Hi = ters(Hs); if (!Hi) { uyari.push({ kod: 'tanimsiz', metin: 'Model tanımlanamıyor: bilgi matrisi tekil. Her gizil değişkenin ölçeği (bir yükü 1 ya da varyansı 1) sabitlenmiş mi, gösterge sayısı yeterli mi kontrol edin.' }); break; }
      const d = new Float64Array(q); for (let a = 0; a < q; a++) { let s = 0; for (let b = 0; b < q; b++) s -= Hi[a][b] * g[b]; d[a] = s; }
      const gmax = Math.max(0, ...g.map(Math.abs)), dmax = Math.max(0, ...Array.from(d, Math.abs));
      if (gmax < 1e-10 || dmax < 1e-11 || (tol && dmax < tol * (1 + Math.max(...Array.from(t, Math.abs))))) { yak = true; break; }
      let adim = 1, yeni = null, tn = null;
      for (let h = 0; h < 40; h++) { tn = t.map((v, k) => v + adim * d[k]); yeni = amac(H, tn, Sm, ldS); if (yeni && yeni.F <= cur.F + 1e-14) break; adim /= 2; yeni = null; }
      if (!yeni) { yak = Math.abs(gmax) < 1e-6; if (!yak) uyari.push({ kod: 'yakinsama', metin: 'En iyileme ilerleyemedi; çözüm yerel olabilir. Başlangıç değerlerini ya da modeli gözden geçirin.' }); break; }
      const dF = cur.F - yeni.F; t = tn; cur = yeni; if (dF < 1e-15 && dmax * adim < 1e-9) { yak = true; it++; break; }
    }
    if (it >= maxIter) uyari.push({ kod: 'yakinsama', metin: `En iyileme ${it} yinelemede yakınsamadı.` });
    return { t, cur, yak, it, uyari };
  }
  function kestir(model, mom, ayar = {}) {
    const lik = ayar.olabilirlik === 'normal' ? 'normal' : 'wishart', N = mom.N, n = lik === 'normal' ? N : N - 1;
    const H = hazirla(model); const q = H.par.length, p = H.p, pstar = p * (p + 1) / 2, df = pstar - q;
    const uyari = [];
    if (N < 2) throw new Error('Kestirim için en az 2 tam vaka gerekir.');
    const Sm = mom.kare.map((r) => Float64Array.from(r, (v) => v / n)), LS = chol(Sm);
    if (!LS) throw new Error('Örneklem kovaryans matrisi pozitif tanımlı değil (değişkenlerden biri sabit ya da başkalarının doğrusal birleşimi).');
    const ldS = logdetL(LS);
    let t = ayar.baslangic ? Float64Array.from(ayar.baslangic) : baslangic(H, Sm, model), cur = amac(H, t, Sm, ldS);
    if (!cur) { for (let k = 0; k < q; k++) if (H.par[k].tur === 'A' && H.par[k].i !== H.par[k].j) t[k] *= 0.1; cur = amac(H, t, Sm, ldS); }
    if (!cur) throw new Error('Başlangıç değerlerinde örtük kovaryans matrisi hesaplanamadı (model döngüsel ya da tanımsız olabilir).');
    const E = enIyile(H, Sm, ldS, t, cur, ayar.maxIter || 500); t = E.t; cur = E.cur; const yak = E.yak, it = E.it; uyari.push(...E.uyari);
    /* son noktada bilgi matrisi (yeniden) */
    const D = turevler(H, cur.O), W = cur.W, WD = D.map((Dk) => carp(W, Dk)), Hs = sifir(q, q); for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) Hs[a][b] = Hs[b][a] = iz(WD[a], WD[b]);
    const Hi = ters(Hs), ev = q ? ozdeger(Hs) : [];
    if (q && (!Hi || ev[0] / Math.max(1e-300, ev[ev.length - 1]) < 1e-11)) { if (!uyari.some((u) => u.kod === 'tanimsiz')) uyari.push({ kod: 'tanimsiz', metin: 'Model tanımlanamıyor ya da neredeyse tanımlanamıyor (bilgi matrisi tekile yakın). Standart hatalar güvenilir değil.' }); }
    const kovT = Hi ? Hi.map((r) => r.map((v) => (2 / n) * v)) : null;
    const F = cur.F, chi2 = n * F, O = cur.O;
    /* parametre tablosu */
    const Cd = O.C.map((r, i) => r[i]), adOf = (i) => H.ad[i];
    const stdA = (i, j, v) => v * Math.sqrt(Math.max(Cd[j], 0)) / Math.sqrt(Math.max(Cd[i], 1e-300));
    const stdS = (i, j, v) => (i === j ? (Cd[i] > 0 ? v / Cd[i] : NaN) : v / Math.sqrt(Math.max(Cd[i] * Cd[j], 1e-300)));
    const satir = [];
    for (const gi of H.girdi) { const v = gi.k === undefined ? gi.sabit : t[gi.k], se = gi.k !== undefined && kovT ? Math.sqrt(Math.max(kovT[gi.k][gi.k], 0)) : null, z = se ? v / se : null;
      const tur = gi.tur === 'A' ? 'yol' : gi.i === gi.j ? 'varyans' : 'kovaryans';
      satir.push({ tur, k: gi.tur === 'A' ? adOf(gi.j) : adOf(gi.j), h: adOf(gi.i), deger: v, se, z, p: z === null ? null : pIki(z), sabit: gi.k === undefined, etiket: gi.k !== undefined ? H.par[gi.k].etiket : '', parIx: gi.k, std: gi.tur === 'A' ? stdA(gi.i, gi.j, v) : stdS(gi.i, gi.j, v) }); }
    /* R²: içsel değişken için 1 − (hata katkısı)/varyans */
    const r2 = {}; for (const a of H.ic) { const i = H.ix.get(a); let art = 0; for (const gi of H.girdi) if (gi.tur === 'A' && gi.i === i && model.hata && model.hata[adOf(gi.j)]) { const lam = gi.k === undefined ? gi.sabit : t[gi.k]; art += lam * lam * (O.S[gi.j][gi.j]); } r2[a] = Cd[i] > 0 ? 1 - art / Cd[i] : NaN; }
    /* uygunsuz çözüm (Heywood) */
    for (const s of satir) if (s.tur === 'varyans' && !s.sabit && s.deger < 0) uyari.push({ kod: 'heywood', metin: `${s.h} için negatif varyans (${s.deger.toFixed(3)}): uygunsuz çözüm (Heywood durumu). Sonuçları yorumlamadan önce modeli gözden geçirin.` });
    for (const a of Object.keys(r2)) if (r2[a] > 1.0000001) uyari.push({ kod: 'heywood', metin: `${a} için R² > 1: uygunsuz çözüm.` });
    if (df < 0) uyari.push({ kod: 'df', metin: `Serbestlik derecesi negatif (${df}): model tanımlanamaz. Serbest parametre sayısını azaltın.` });
    return { H, t, F, chi2, df, q, p, pstar, N, n, lik, yakinsadi: yak, iter: it, satir, r2, Sg: O.Sg, Sm, C: O.C, uyari, kovT, uyum: uyum(chi2, df, q, p, Sm, O.Sg, cur.W, N, n, ldS, lik, mom), _ic: { O, W, WD, Hi, model } };
  }

  /* ---------- uyum indeksleri (AMOS düzeni) ---------- */
  function uyum(chi2, df, q, p, Sm, Sg, W, N, n, ldS, lik, mom) {
    const pstar = p * (p + 1) / 2;
    /* bağımsızlık modeli: köşegen Σ = köşegen S */
    let ldD = 0; for (let i = 0; i < p; i++) ldD += Math.log(Sm[i][i]); const chiB = n * (ldD - ldS), dfB = pstar - p;
    const pv = df > 0 ? 1 - pchisq(chi2, df) : null;
    const nfi = 1 - chi2 / chiB, rfi = df > 0 ? 1 - (chi2 / df) / (chiB / dfB) : null, ifi = (chiB - chi2) / (chiB - df), tli = df > 0 ? ((chiB / dfB) - (chi2 / df)) / ((chiB / dfB) - 1) : null;
    const cfi = 1 - Math.max(chi2 - df, 0) / Math.max(chi2 - df, chiB - dfB, 0 || 1e-300);
    const rmsea = df > 0 ? Math.sqrt(Math.max((chi2 - df) / (df * n), 0)) : null;
    let rLo = null, rHi = null, pclose = null; if (df > 0) { const lL = lamBul(chi2, df, 0.95), lH = lamBul(chi2, df, 0.05); rLo = Math.sqrt(lL / (n * df)); rHi = Math.sqrt(lH / (n * df)); pclose = 1 - pnchisq(chi2, df, 0.05 * 0.05 * n * df); }
    /* RMR, SRMR (Bentler: (s−σ)/√(s_ii s_jj), köşegen dahil), GFI/AGFI/PGFI (ML) */
    let rmr = 0, srmr = 0; for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) { const d = Sm[i][j] - Sg[i][j]; rmr += d * d; srmr += d * d / (Sm[i][i] * Sm[j][j]); } rmr = Math.sqrt(rmr / pstar); srmr = Math.sqrt(srmr / pstar);
    const WS = carp(W, Sm), E = WS.map((r, i) => r.map((v, j) => v - (i === j ? 1 : 0))), a = iz(E, E), b = iz(WS, WS);
    const gfi = 1 - a / b, agfi = df > 0 ? 1 - (pstar / df) * (1 - gfi) : null, pgfi = (df / pstar) * gfi;
    /* bilgi ölçütleri: AMOS (χ² + 2q) ve olabilirlik tabanlı (lavaan) */
    const SN = Sm.map((r) => r.map((v) => (v * n) / N)), LSN = chol(SN); const ldSN = logdetL(LSN); let trSW = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) trSW += SN[i][j] * W[j][i];
    const LSg = chol(Sg), ldSg = LSg ? logdetL(LSg) : NaN;
    const ll = -N / 2 * (p * Math.log(2 * Math.PI) + ldSg + trSW), ll1 = -N / 2 * (p * Math.log(2 * Math.PI) + ldSN + p);
    const hoelter = (al) => (df > 0 && chi2 > 0 ? Math.floor(n * qchisq(1 - al, df) / chi2 + 1) : null);
    return { chi2, df, p: pv, cmindf: df > 0 ? chi2 / df : null, chiB, dfB, nfi, rfi, ifi, tli, cfi, rmsea, rmseaLo: rLo, rmseaHi: rHi, pclose, rmr, srmr, gfi, agfi, pgfi,
      pratio: df / dfB, pnfi: (df / dfB) * nfi, pcfi: (df / dfB) * cfi, ncp: Math.max(chi2 - df, 0), aic: chi2 + 2 * q, ecvi: (chi2 + 2 * q) / n, ll, ll1, aicLL: -2 * ll + 2 * q, bicLL: -2 * ll + q * Math.log(N), hoelter05: hoelter(0.05), hoelter01: hoelter(0.01), q, N, n, lik };
  }


  /* ====================== Faz 2 · AMOS çıktısının geri kalanı (18.12.2026) ======================
     Hepsi kestirim sonucundan (r) türetilir; yeni kestirim yapmaz. Formüller dosya başındaki RAM gösterimine dayanır. */
  const vekGI = (O, p, k) => { const v = new Float64Array(p); for (let a = 0; a < p; a++) v[a] = O.B[a][k]; return v; };
  /* tek bir (eklenecek) parametrenin ∂Σ/∂θ'sı: A(i←j) ya da S(i,j) */
  function deltaTek(O, p, tur, i, j) { const D = sifir(p, p), g = vekGI(O, p, i); if (tur === 'A') { const h = new Float64Array(p); for (let a = 0; a < p; a++) h[a] = O.C[a][j]; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) D[a][b] = g[a] * h[b] + h[a] * g[b]; } else { const gj = vekGI(O, p, j); for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) D[a][b] = i === j ? g[a] * g[b] : g[a] * gj[b] + gj[a] * g[b]; } return D; }
  /* Değişiklik indeksleri (Sörbom): MI = (n/2)·g²/(H_jj − H_jf H_ff⁻¹ H_fj), EPC = −g/(…). Adaylar: tanımlı olmayan
     kovaryanslar (dışsal değişkenler/hatalar arasında) ve yük/yol (döngü oluşturmayan, hataya gitmeyen). esik altı atılır. */
  function degisiklik(r, esik = 4) {
    const { O, W, WD, Hi, model } = r._ic, H = r.H, p = H.p, m = H.m; if (!Hi) return [];
    const Rm = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Rm[i][j] = O.Sg[i][j] - r.Sm[i][j];
    const M = carp(carp(W, Rm), W), Cd = O.C.map((row, i) => row[i]);
    const var_ = new Set(H.girdi.map((g) => g.tur + ':' + g.i + ':' + g.j)), hata = (k) => !!(model.hata && model.hata[H.ad[k]]), dissal = (k) => !H.ic.has(H.ad[k]);
    const cocuk = Array.from({ length: m }, () => []); for (const g of H.girdi) if (g.tur === 'A') cocuk[g.j].push(g.i);
    const ulasir = (a, b) => { const z = new Set([a]), q = [a]; while (q.length) { const u = q.shift(); if (u === b) return true; for (const v of cocuk[u]) if (!z.has(v)) { z.add(v); q.push(v); } } return false; };
    const aday = [];
    for (let i = 0; i < m; i++) for (let j = 0; j < i; j++) if (dissal(i) && dissal(j) && !var_.has('S:' + i + ':' + j) && !var_.has('S:' + j + ':' + i)) aday.push({ tur: 'S', i, j });
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { if (i === j || hata(i) || hata(j) || var_.has('A:' + i + ':' + j) || var_.has('A:' + j + ':' + i)) continue; if (dissal(i) && i >= p) continue; /* dışsal giziller yordanmaz */ if (ulasir(i, j)) continue; /* döngü */ if (i >= p && j < p && !H.ic.has(H.ad[i])) continue; aday.push({ tur: 'A', i, j }); }
    const q = Hi.length, out = [];
    for (const a of aday) { const D = deltaTek(O, p, a.tur, a.i, a.j); let g = 0; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) g += M[x][y] * D[y][x];
      const WDj = carp(W, D), hjj = iz(WDj, WDj), hjf = new Float64Array(q); for (let f = 0; f < q; f++) hjf[f] = iz(WDj, WD[f]); let qf = 0; for (let a1 = 0; a1 < q; a1++) { let s = 0; for (let b1 = 0; b1 < q; b1++) s += Hi[a1][b1] * hjf[b1]; qf += hjf[a1] * s; }
      const sch = hjj - qf; if (!(sch > 1e-10)) continue; const mi = (r.n / 2) * g * g / sch, epc = -g / sch; if (!(mi >= esik)) continue;
      const sepc = a.tur === 'A' ? epc * Math.sqrt(Cd[a.j]) / Math.sqrt(Cd[a.i]) : epc / Math.sqrt(Cd[a.i] * Cd[a.j]);
      out.push({ tur: a.tur === 'A' ? 'yol' : 'kovaryans', h: H.ad[a.i], k: H.ad[a.j], mi, epc, sepc }); }
    return out.sort((x, y) => y.mi - x.mi);
  }
  /* artık momentler: ham (S − Σ) ve normalize artık (Jöreskog-Sörbom): (s−σ)/√((σii σjj + σij²)/n) */
  function artiklar(r) { const p = r.p, S = r.Sm, G = r.Sg, ham = sifir(p, p), std = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { ham[i][j] = S[i][j] - G[i][j]; std[i][j] = ham[i][j] / Math.sqrt((G[i][i] * G[j][j] + G[i][j] * G[i][j]) / r.n); } return { ham, std }; }
  /* doğrudan / dolaylı / toplam etkiler (hata terimleri hariç): T = (I−A)⁻¹ − I, dolaylı = T − A; standart: × sd(kaynak)/sd(hedef) */
  function etkiler(r) { return etkiMat(r.H, r._ic.model, r._ic.O); }
  function etkiMat(H, model, O) { const ix = H.ad.map((a, k) => k).filter((k) => !(model.hata && model.hata[H.ad[k]])), sd = O.C.map((row, i) => Math.sqrt(Math.max(row[i], 0)));
    const T = (i, j) => O.B[i][j] - (i === j ? 1 : 0), A = (i, j) => O.A[i][j]; const hedef = ix.filter((i) => H.ic.has(H.ad[i])), kaynak = ix.filter((j) => hedef.some((i) => i !== j && Math.abs(T(i, j)) > 1e-12));
    const mat = (f, s) => hedef.map((i) => kaynak.map((j) => { const v = i === j ? 0 : f(i, j) * (s ? sd[j] / sd[i] : 1); return Math.abs(v) < 1e-12 ? 0 : v; }));
    return { hedef: hedef.map((i) => H.ad[i]), kaynak: kaynak.map((j) => H.ad[j]), toplam: mat(T), dogrudan: mat(A), dolayli: mat((i, j) => T(i, j) - A(i, j)), toplamS: mat(T, 1), dogrudanS: mat(A, 1), dolayliS: mat((i, j) => T(i, j) - A(i, j), 1) }; }
  /* faktör puanı ağırlıkları (regresyon yöntemi): W = Cov(gizil, gözlenen)·Σ⁻¹ */
  function puanAgirlik(r) { const { O, W, model } = r._ic, H = r.H, p = H.p, lat = []; for (let k = p; k < H.m; k++) if (!(model.hata && model.hata[H.ad[k]])) lat.push(k); return { gizil: lat.map((k) => H.ad[k]), gozlenen: H.ad.slice(0, p), w: lat.map((k) => { const row = new Float64Array(p); for (let j = 0; j < p; j++) { let s = 0; for (let a = 0; a < p; a++) s += O.C[k][a] * W[a][j]; row[j] = s; } return row; }) }; }
  /* normallik (AMOS "Assessment of normality"): çarpıklık/basıklık N bölenli momentlerle, K.O. = değer/√(6/N), /√(24/N);
     Mardia çok değişkenli basıklık b2p − p(p+2), K.O. = …/√(8p(p+2)/N); Mahalanobis d² (N bölenli kovaryans), p1 = P(χ²p > d²),
     p2 = en büyük k'ıncı değerin bu kadar büyük olma olasılığı = P(Binom(N, p1) ≥ k) */
  function normallik(cols, adlar) { const p = cols.length, n0 = p ? cols[0].length : 0, ok = []; for (let r = 0; r < n0; r++) if (cols.every((c) => typeof c[r] === 'number' && isFinite(c[r]))) ok.push(r); const N = ok.length; if (N < 3) return null;
    const tek = cols.map((c, j) => { const x = ok.map((r) => c[r]), mu = x.reduce((a, b) => a + b, 0) / N; let m2 = 0, m3 = 0, m4 = 0; for (const v of x) { const d = v - mu; m2 += d * d; m3 += d * d * d; m4 += d * d * d * d; } m2 /= N; m3 /= N; m4 /= N; const sk = m3 / Math.pow(m2, 1.5), ku = m4 / (m2 * m2) - 3; return { ad: adlar[j], min: Math.min(...x), max: Math.max(...x), sk, skKO: sk / Math.sqrt(6 / N), ku, kuKO: ku / Math.sqrt(24 / N), mu }; });
    const K = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) { let s = 0; for (const r of ok) s += (cols[i][r] - tek[i].mu) * (cols[j][r] - tek[j].mu); K[i][j] = K[j][i] = s / N; }
    const L = chol(K); if (!L) return { tek, N, mardia: null, uzak: [] }; const Ki = cholTers(L), d2 = ok.map((r) => { const z = cols.map((c, j) => c[r] - tek[j].mu); let s = 0; for (let a = 0; a < p; a++) { let t = 0; for (let b = 0; b < p; b++) t += Ki[a][b] * z[b]; s += z[a] * t; } return { r, d2: s }; });
    const b2p = d2.reduce((a, x) => a + x.d2 * x.d2, 0) / N, mardia = b2p - p * (p + 2), mardiaKO = mardia / Math.sqrt(8 * p * (p + 2) / N);
    const sira = d2.slice().sort((a, b) => b.d2 - a.d2).slice(0, 100), lfak = (k) => lgam(k + 1), binomUst = (n, k, q) => { if (q <= 0) return 0; if (q >= 1) return 1; let s = 0; for (let j = k; j <= n; j++) { const l = lfak(n) - lfak(j) - lfak(n - j) + j * Math.log(q) + (n - j) * Math.log(1 - q); s += Math.exp(l); if (j > k + 50 && Math.exp(l) < 1e-16) break; } return Math.min(1, s); };
    const uzak = sira.map((x, k) => { const p1 = 1 - pchisq(x.d2, p); return { vaka: x.r + 1, d2: x.d2, p1, p2: binomUst(N, k + 1, p1) }; });
    return { tek, N, mardia, mardiaKO, uzak };
  }
  /* ölçme geçerliliği (AMOS çekirdeğinde yok; Acadex ek modülü): CR, AVE, α, √AVE ile Fornell-Larcker, HTMT (Henseler, Ringle ve Sarstedt, 2015).
     Yalnız tek faktöre yüklenen, gözlenen göstergeli giziller; çapraz yükte not düşülür. */
  function gecerlilik(r) { const { O, model } = r._ic, H = r.H, p = H.p, Cd = O.C.map((row, i) => row[i]), sd = Cd.map((v) => Math.sqrt(Math.max(v, 0))), Sm = r.Sm, sdS = Sm.map((row, i) => Math.sqrt(row[i])), cor = (a, b) => Sm[a][b] / (sdS[a] * sdS[b]);
    const yukler = new Map(); for (const g of H.girdi) if (g.tur === 'A' && g.i < p && g.j >= p && !(model.hata && model.hata[H.ad[g.j]])) { if (!yukler.has(g.j)) yukler.set(g.j, []); const v = g.k === undefined ? g.sabit : r.t[g.k]; yukler.get(g.j).push({ i: g.i, std: v * sd[g.j] / sd[g.i] }); }
    const ebeveyn = new Map(); for (const [j, ls] of yukler) for (const l of ls) ebeveyn.set(l.i, (ebeveyn.get(l.i) || 0) + 1);
    const F = [...yukler.entries()].filter(([, ls]) => ls.length >= 2).map(([j, ls]) => { const sl = ls.reduce((a, l) => a + l.std, 0), se = ls.reduce((a, l) => a + (1 - l.std * l.std), 0), k = ls.length, ix = ls.map((l) => l.i); let vt = 0, vs = 0; for (const a of ix) { vs += Sm[a][a]; for (const b of ix) vt += Sm[a][b]; }
      return { j, ad: H.ad[j], k, cr: (sl * sl) / (sl * sl + se), ave: ls.reduce((a, l) => a + l.std * l.std, 0) / k, alfa: (k / (k - 1)) * (1 - vs / vt), capraz: ls.some((l) => ebeveyn.get(l.i) > 1), ix }; });
    const kor = F.map((a) => F.map((b) => (a === b ? 1 : O.C[a.j][b.j] / (sd[a.j] * sd[b.j]))));
    const ort = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length, mono = (f) => { const v = []; for (let a = 0; a < f.ix.length; a++) for (let b = a + 1; b < f.ix.length; b++) v.push(cor(f.ix[a], f.ix[b])); return ort(v); };
    const htmt = F.map((a) => F.map((b) => { if (a === b) return null; const h = []; for (const x of a.ix) for (const y of b.ix) h.push(cor(x, y)); return ort(h) / Math.sqrt(mono(a) * mono(b)); }));
    return { F: F.map(({ ix, j, ...x }) => x), kor, htmt }; }

  /* ====================== Faz 3 · bootstrap, aracılık, tanımlı parametreler, model karşılaştırma (18.12.2026) ====================== */
  /* standart normal dağılım: Φ(z) = ½(1 ± P(½, z²/2)); erfc yaklaşımı (~1e-7) güven aralığı uçları için yeterince kesin değil */
  const Phi = (z) => (z < 0 ? 0.5 * (1 - gamP(0.5, (z * z) / 2)) : 0.5 * (1 + gamP(0.5, (z * z) / 2)));
  /* standart normal ters dağılım (Acklam; bir Halley adımıyla makine kesinliğine yakın) */
  function qnorm(p) { if (p <= 0) return -Infinity; if (p >= 1) return Infinity; const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], pl = 0.02425;
    let q, r, x; if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } else if (p <= 1 - pl) { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); } else { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const e = Phi(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); return x - u / (1 + x * u / 2); }
  /* tohumlu üreteç (mulberry32): aynı tohum → aynı bootstrap örneklemleri */
  const uretec = (tohum) => { let a = tohum >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* simetrik özayrışım (Jacobi, özvektörlerle) ve simetrik kök A^(±1/2) */
  function ozAyrisim(A) { const n = A.length, M = A.map((r) => Float64Array.from(r)), V = birim(n); for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += M[i][j] * M[i][j]; if (off < 1e-26) break; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(M[p][q]) < 1e-300) continue; const th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } } } return { d: Array.from({ length: n }, (_, i) => M[i][i]), V }; }
  function simKok(A, us) { const { d, V } = ozAyrisim(A), n = A.length, R = sifir(n, n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < n; k++) s += V[i][k] * Math.pow(Math.max(d[k], 1e-300), us) * V[j][k]; R[i][j] = s; } return R; }

  /* --- tanımlı parametre ifadeleri: etiketler, sayılar, + − * / ^ ( ); eval yok, kendi ayrıştırıcı --- */
  function ifadeCoz(metin) {
    const s = String(metin), tok = []; let i = 0;
    while (i < s.length) { const c = s[i]; if (/\s/.test(c)) { i++; continue; } if (/[0-9.]/.test(c)) { const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i)); if (!m) throw new Error(`Sayı okunamadı: "${s.slice(i, i + 8)}"`); tok.push({ t: 'n', v: +m[0] }); i += m[0].length; continue; } const m = /^[\p{L}_][\p{L}\p{N}_.]*/u.exec(s.slice(i)); if (m) { tok.push({ t: 'a', v: m[0] }); i += m[0].length; continue; } if ('+-*/^()'.includes(c)) { tok.push({ t: c }); i++; continue; } throw new Error(`İfadede izin verilmeyen karakter: "${c}". Yalnız etiketler, sayılar ve + − * / ^ ( ) kullanılabilir.`); }
    let k = 0; const bak = () => tok[k], al = (t) => { if (!tok[k] || tok[k].t !== t) throw new Error(`İfade eksik ya da hatalı: "${s}"`); return tok[k++]; };
    const birincil = () => { const x = bak(); if (!x) throw new Error(`İfade eksik: "${s}"`); if (x.t === 'n') { k++; return { n: x.v }; } if (x.t === 'a') { k++; return { a: x.v }; } if (x.t === '(') { k++; const e = topla(); al(')'); return e; } if (x.t === '-') { k++; return { op: 'neg', x: us() }; } if (x.t === '+') { k++; return us(); } throw new Error(`İfade hatalı: "${s}"`); };
    const us = () => { const b = birincil(); if (bak() && bak().t === '^') { k++; return { op: '^', x: b, y: us() }; } return b; };
    const carpim = () => { let e = us(); while (bak() && (bak().t === '*' || bak().t === '/')) { const o = tok[k++].t; e = { op: o, x: e, y: us() }; } return e; };
    const topla = () => { let e = carpim(); while (bak() && (bak().t === '+' || bak().t === '-')) { const o = tok[k++].t; e = { op: o, x: e, y: carpim() }; } return e; };
    const e = topla(); if (k !== tok.length) throw new Error(`İfade hatalı: "${s}"`); return e;
  }
  const ifadeAdlar = (e, out = new Set()) => { if (e.a !== undefined) out.add(e.a); if (e.x) ifadeAdlar(e.x, out); if (e.y) ifadeAdlar(e.y, out); return out; };
  const ifadeDeger = (e, env) => { if (e.n !== undefined) return e.n; if (e.a !== undefined) return env(e.a); const x = ifadeDeger(e.x, env); if (e.op === 'neg') return -x; const y = ifadeDeger(e.y, env); return e.op === '+' ? x + y : e.op === '-' ? x - y : e.op === '*' ? x * y : e.op === '/' ? x / y : Math.pow(x, y); };
  /* tanımlı listeyi doğrula: ad benzersiz, ifadedeki her ad serbest bir parametrenin etiketi ya da önceki tanımlı ad */
  function tanimliKur(H, tanimli) {
    const etk = new Map(); H.par.forEach((pr, k) => { if (pr.etiket) etk.set(pr.etiket, k); }); const out = [], adlar = new Set();
    for (const d of tanimli || []) { if (!d || !d.ad) continue; if (etk.has(d.ad) || adlar.has(d.ad)) throw new Error(`Tanımlı parametre adı "${d.ad}" zaten kullanılıyor.`); const ast = ifadeCoz(d.ifade); for (const a of ifadeAdlar(ast)) if (!etk.has(a) && !adlar.has(a)) throw new Error(`"${d.ad} := ${d.ifade}": "${a}" adında etiketli serbest parametre yok. Önce yolu ya da kovaryansı bu etiketle adlandırın.`); out.push({ ad: d.ad, ifade: d.ifade, ast }); adlar.add(d.ad); }
    const deger = (t) => { const v = new Map(); for (const d of out) v.set(d.ad, ifadeDeger(d.ast, (a) => (v.has(a) ? v.get(a) : t[etk.get(a)]))); return out.map((d) => v.get(d.ad)); };
    return { liste: out, deger };
  }
  /* özel dolaylı yollar: X → M1 (→ M2 …) → Y; ölçüm göstergelerine giden yollar ve hata terimleri hariç, en çok 6 adım, 300 yol */
  function ozelYollar(H, model) {
    const hata = (a) => !!(model.hata && model.hata[a]), gizilSet = new Set(model.gizil), cikan = new Set(model.yollar.map((y) => y.k));
    const gosterge = (a) => !gizilSet.has(a) && !cikan.has(a) && model.yollar.some((y) => y.h === a && gizilSet.has(y.k) && !hata(y.k));
    const kenar = new Map(); for (const y of model.yollar) { if (hata(y.k) || gosterge(y.h)) continue; if (!kenar.has(y.k)) kenar.set(y.k, []); kenar.get(y.k).push(y.h); }
    const out = [], dfs = (yol) => { if (out.length >= 300 || yol.length > 7) return; const son = yol[yol.length - 1]; for (const h of kenar.get(son) || []) { if (yol.includes(h)) continue; const y2 = [...yol, h]; if (y2.length >= 3) out.push(y2); dfs(y2); } };
    for (const a of kenar.keys()) dfs([a]);
    return out.map((ad) => ({ ad, ix: ad.map((a) => H.ix.get(a)) }));
  }
  const yolCarpim = (A, ix) => { let v = 1; for (let k = 1; k < ix.length; k++) v *= A[ix[k]][ix[k - 1]]; return v; };
  /* bootstrap'ta izlenen bütün büyüklükler: serbest parametreler, standart kestirimler, etkiler, özel dolaylı etkiler, tanımlı parametreler */
  function istatistikKur(H, model, tanimli, O0) {
    const meta = [], hata = (a) => !!(model.hata && model.hata[a]);
    H.par.forEach((pr, k) => { const g = H.girdi.find((x) => x.k === k); meta.push({ grup: 'par', k, tur: g.tur === 'A' ? 'yol' : g.i === g.j ? 'varyans' : 'kovaryans', h: H.ad[g.i], kaynak: H.ad[g.j], etiket: pr.etiket }); });
    const stdIx = []; H.girdi.forEach((g, gi) => { if (g.tur === 'A' ? !hata(H.ad[g.j]) : g.i !== g.j) { stdIx.push(gi); meta.push({ grup: 'std', gi, tur: g.tur === 'A' ? 'yol' : 'kovaryans', h: H.ad[g.i], kaynak: H.ad[g.j] }); } });
    const E0 = etkiMat(H, model, O0), cift = []; E0.hedef.forEach((h, i) => E0.kaynak.forEach((k, j) => { if (Math.abs(E0.toplam[i][j]) > 1e-12 || Math.abs(E0.dolayli[i][j]) > 1e-12) cift.push([i, j]); }));
    for (const [tur, S] of [['toplam', ''], ['dogrudan', ''], ['dolayli', ''], ['toplam', 'S'], ['dogrudan', 'S'], ['dolayli', 'S']]) for (const [i, j] of cift) meta.push({ grup: 'etki' + S, tur, h: E0.hedef[i], kaynak: E0.kaynak[j], i, j });
    const oz = ozelYollar(H, model); for (const y of oz) meta.push({ grup: 'ozel', yol: y.ad }); for (const y of oz) meta.push({ grup: 'ozelS', yol: y.ad });
    const tk = tanimliKur(H, tanimli); for (const d of tk.liste) meta.push({ grup: 'tanim', ad: d.ad, ifade: d.ifade });
    const f = (t, O) => { const v = new Float64Array(meta.length); let n = 0; for (let k = 0; k < H.par.length; k++) v[n++] = t[k]; const Cd = O.C.map((r, i) => r[i]);
      for (const gi of stdIx) { const g = H.girdi[gi], x = g.k === undefined ? g.sabit : t[g.k]; v[n++] = g.tur === 'A' ? x * Math.sqrt(Math.max(Cd[g.j], 0)) / Math.sqrt(Math.max(Cd[g.i], 1e-300)) : x / Math.sqrt(Math.max(Cd[g.i] * Cd[g.j], 1e-300)); }
      const E = etkiMat(H, model, O); for (const key of ['toplam', 'dogrudan', 'dolayli', 'toplamS', 'dogrudanS', 'dolayliS']) for (const [i, j] of cift) { const ii = E.hedef.indexOf(E0.hedef[i]), jj = E.kaynak.indexOf(E0.kaynak[j]); v[n++] = ii < 0 || jj < 0 ? 0 : E[key][ii][jj]; }
      for (const y of oz) v[n++] = yolCarpim(O.A, y.ix); for (const y of oz) v[n++] = yolCarpim(O.A, y.ix) * Math.sqrt(Math.max(Cd[y.ix[0]], 0)) / Math.sqrt(Math.max(Cd[y.ix[y.ix.length - 1]], 1e-300));
      const tv = tk.deger(t); for (const x of tv) v[n++] = x; return v; };
    return { meta, f, tk, oz };
  }
  /* delta yöntemi: ∇f ᵀ Cov(θ̂) ∇f (sayısal merkezî türev) — bootstrap yapılmadan önceki yaklaşık S.E. (Sobel'in genellemesi) */
  function deltaSE(r, fn) { if (!r.kovT) return null; const q = r.t.length, g = new Float64Array(q); for (let k = 0; k < q; k++) { const h = 1e-6 * Math.max(1, Math.abs(r.t[k])), a = Float64Array.from(r.t), b = Float64Array.from(r.t); a[k] += h; b[k] -= h; g[k] = (fn(a) - fn(b)) / (2 * h); } let s = 0; for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) s += g[i] * r.kovT[i][j] * g[j]; return Math.sqrt(Math.max(s, 0)); }
  /* bootstrap yapılmadan: tanımlı parametreler ve özel dolaylı etkiler için nokta kestirimi + delta S.E. */
  function turetilmis(r, tanimli) { const H = r.H, model = r._ic.model, tk = tanimliKur(H, tanimli), oz = ozelYollar(H, model), Ad = (t) => matrisler(H, t).A, Cd = r.C.map((row, i) => row[i]);
    const z = (v, se) => (se ? v / se : null), tv = tk.deger(r.t);
    return { tanim: tk.liste.map((d, i) => { const se = deltaSE(r, (t) => tk.deger(t)[i]); return { ad: d.ad, ifade: d.ifade, deger: tv[i], se, z: z(tv[i], se), p: se ? pIki(tv[i] / se) : null }; }),
      ozel: oz.map((y) => { const v = yolCarpim(r._ic.O.A, y.ix), se = deltaSE(r, (t) => yolCarpim(Ad(t), y.ix)); return { yol: y.ad, deger: v, std: v * Math.sqrt(Cd[y.ix[0]]) / Math.sqrt(Cd[y.ix[y.ix.length - 1]]), se, z: z(v, se), p: se ? pIki(v / se) : null }; }) }; }
  /* parametre kestirimlerinin kovaryans/korelasyonları ve farklar için kritik oranlar (AMOS: Covariances of Estimates, Critical Ratios for Differences) */
  function kestirimKov(r) { const K = r.kovT; if (!K) return null; const q = K.length, kor = K.map((row, i) => row.map((v, j) => v / Math.sqrt(K[i][i] * K[j][j]))), fark = sifir(q, q); for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) { const vr = K[i][i] + K[j][j] - 2 * K[i][j]; fark[i][j] = i === j ? 0 : (r.t[i] - r.t[j]) / Math.sqrt(Math.max(vr, 1e-300)); } return { kov: K, kor, fark }; }

  /* bootstrap için hızlı en iyileme: BFGS (ters Hessian başlangıcı = Fisher bilgisinin tersi; bilgi matrisi yalnız başta ve yön bozulursa
     yeniden). Kötü uyumlu modelde Fisher puanlaması doğrusal (yavaş) yakınsar; BFGS süperdoğrusaldır. Yalnız bootstrap kullanır. */
  function egim(H, Sm, cur) { const p = H.p, D = turevler(H, cur.O), W = cur.W, Rm = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Rm[i][j] = cur.O.Sg[i][j] - Sm[i][j]; const M = carp(carp(W, Rm), W); return { D, g: Float64Array.from(D, (Dk) => { let s = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) s += M[i][j] * Dk[j][i]; return s; }) }; }
  function fisherTers(H, cur, D) { const q = H.par.length, WD = D.map((Dk) => carp(cur.W, Dk)), Hs = sifir(q, q); for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) Hs[a][b] = Hs[b][a] = iz(WD[a], WD[b]); return ters(Hs); }
  function enIyileHizli(H, Sm, ldS, t, cur, maxIter, tol) {
    const q = H.par.length; let { D, g } = egim(H, Sm, cur), Hv = fisherTers(H, cur, D); if (!Hv) return { yak: false };
    for (let it = 0; it < maxIter; it++) {
      let d = new Float64Array(q), gd = 0; for (let a = 0; a < q; a++) { let s2 = 0; for (let b = 0; b < q; b++) s2 -= Hv[a][b] * g[b]; d[a] = s2; gd += g[a] * s2; }
      if (!(gd < 0)) { Hv = fisherTers(H, cur, D); if (!Hv) return { yak: false }; gd = 0; for (let a = 0; a < q; a++) { let s2 = 0; for (let b = 0; b < q; b++) s2 -= Hv[a][b] * g[b]; d[a] = s2; gd += g[a] * s2; } if (!(gd < 0)) return { t, cur, yak: Math.max(...Array.from(g, Math.abs)) < 1e-8, it }; }
      const tmax = 1 + Math.max(...Array.from(t, Math.abs)), dmax = Math.max(...Array.from(d, Math.abs)); if (dmax < tol * tmax) return { t, cur, yak: true, it };
      let adim = 1, yeni = null, tn = null; for (let h = 0; h < 40; h++) { tn = t.map((v, k) => v + adim * d[k]); yeni = amac(H, tn, Sm, ldS); if (yeni && yeni.F <= cur.F + 1e-4 * adim * gd) break; adim /= 2; yeni = null; }
      if (!yeni) return { t, cur, yak: dmax < 1e-5 * tmax, it };
      const e2 = egim(H, Sm, yeni), sv = tn.map((v, k) => v - t[k]), yv = e2.g.map((v, k) => v - g[k]); let sy = 0; for (let k = 0; k < q; k++) sy += sv[k] * yv[k];
      if (sy > 1e-14) { const Hy = new Float64Array(q); for (let a = 0; a < q; a++) { let s2 = 0; for (let b = 0; b < q; b++) s2 += Hv[a][b] * yv[b]; Hy[a] = s2; } let yHy = 0; for (let k = 0; k < q; k++) yHy += yv[k] * Hy[k]; const c1 = (sy + yHy) / (sy * sy); for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) Hv[a][b] += c1 * sv[a] * sv[b] - (Hy[a] * sv[b] + sv[a] * Hy[b]) / sy; }
      t = tn; cur = yeni; g = e2.g; D = e2.D; if (adim * dmax < tol * tmax) return { t, cur, yak: true, it: it + 1 };
    }
    return { t, cur, yak: false, it: maxIter };
  }
  /* bootstrap dağılımından özet: S.E., yüzdelik ve BC güven aralığı, iki yönlü p (yüzdelik ve BC) */
  function bootOzet(v, th, alfa) { const Bk = v.length, zA = qnorm(1 - alfa / 2), q7 = (s, pr) => { const h = (s.length - 1) * pr, lo = Math.floor(h), hi = Math.ceil(h); return s[lo] + (h - lo) * (s[hi] - s[lo]); }; const s = Float64Array.from(v).sort(), ort = v.reduce((a, b) => a + b, 0) / Bk; let ss = 0; for (const x of v) ss += (x - ort) * (x - ort); const se = Math.sqrt(ss / (Bk - 1));
      if (!(se > 1e-12 * Math.max(1, Math.abs(th)))) return { est: th, ort, yanlilik: ort - th, se: 0, sabit: true };
      let az = 0, es = 0; for (const x of v) { if (x < th) az++; else if (x === th) es++; } const z0 = qnorm(Math.min(1 - 0.5 / Bk, Math.max(0.5 / Bk, (az + 0.5 * es) / Bk)));
      const bc = (z) => Math.min(1, Math.max(0, Phi(2 * z0 + z))), lim = 0.5 / Bk;
      let sifirAlt = 0; for (const x of v) if (x <= 0) sifirAlt++; const q0 = Math.min(1 - lim, Math.max(lim, sifirAlt / Bk)), sinir = sifirAlt === 0 || sifirAlt === Bk;
      const pYap = (z0v) => { const tail = Phi(qnorm(q0) - 2 * z0v); return Math.min(1, 2 * Math.min(tail, 1 - tail)); };
      return { est: th, ort, yanlilik: ort - th, se, yAlt: q7(s, alfa / 2), yUst: q7(s, 1 - alfa / 2), bcAlt: q7(s, bc(-zA)), bcUst: q7(s, bc(zA)), pY: pYap(0), pBC: pYap(z0), sinir, z0, B: Bk }; }
  /* --- bootstrap ----------------------------------------------------------------------------------------------
     girdi = { model, cols (model.gozlenen sırasında), olabilirlik, B, tohum, guven (.90/.95/.99), bollenStine, tanimli }
     Liste bazında tam vakalardan iadeli örneklem; her örneklemde ML yeniden (başlangıç = özgün kestirim). Yakınsamayan ya da
     tekil örneklem atılır ve yerine yenisi çekilir (AMOS gibi), sayısı raporlanır.
     Güven aralığı: yüzdelik (doğrusal ara değer) ve yanlılığı düzeltilmiş (BC; z0 = Φ⁻¹(#θ* < θ̂ / B)). p: 0'ı dışarıda bırakan en
     küçük α (iki yönlü; AMOS'un "Two Tailed Significance" tanımı). Bollen-Stine: veri Ŷ = Yc S^(−1/2) Σ̂^(1/2) ile modele uydurulur,
     p = (χ²* ≥ χ² olan örneklem + 1)/(B + 1). */
  function bootstrap(g, ilerle) {
    const t0 = Date.now(), lik = g.olabilirlik === 'normal' ? 'normal' : 'wishart', B = Math.max(10, Math.min(100000, g.B | 0 || 1000)), alfa = 1 - (g.guven || 0.95);
    const r = kestir(g.model, momentler(g.cols), { olabilirlik: lik }); if (!r.kovT) throw new Error('Özgün model tanımlanamadığı için bootstrap yapılamaz.');
    const H = r.H, p = H.p, ok = []; const n0 = g.cols[0].length; for (let i = 0; i < n0; i++) if (g.cols.every((c) => typeof c[i] === 'number' && isFinite(c[i]))) ok.push(i);
    const N = ok.length, n = lik === 'normal' ? N : N - 1, X = ok.map((i) => Float64Array.from(g.cols, (c) => c[i]));
    const ist = istatistikKur(H, g.model, g.tanimli, r._ic.O), est = ist.f(r.t, r._ic.O), M = est.length;
    const tekOrneklem = (veri, idx) => { const ort = new Float64Array(p); for (const i of idx) for (let a = 0; a < p; a++) ort[a] += veri[i][a]; for (let a = 0; a < p; a++) ort[a] /= N; const Sm = sifir(p, p); for (const i of idx) { const x = veri[i]; for (let a = 0; a < p; a++) { const da = x[a] - ort[a]; for (let b = 0; b <= a; b++) Sm[a][b] += da * (x[b] - ort[b]); } } for (let a = 0; a < p; a++) for (let b = 0; b <= a; b++) Sm[b][a] = Sm[a][b] = Sm[a][b] / n; const L = chol(Sm); if (!L) return null; const ldS = logdetL(L), cur = amac(H, Float64Array.from(r.t), Sm, ldS); if (!cur) return null; const E = enIyileHizli(H, Sm, ldS, Float64Array.from(r.t), cur, 300, 1e-7); if (!E.yak) return null; return E; };
    const dongu = (veri, istenen, isle, faz) => { const rnd = uretec((g.tohum >>> 0) + (faz === 'bs' ? 7919 : 0)), idx = new Int32Array(N); let tamam = 0, kotu = 0; while (tamam < istenen && kotu <= istenen + 50) { for (let i = 0; i < N; i++) idx[i] = Math.floor(rnd() * N); const E = tekOrneklem(veri, idx); if (!E) { kotu++; continue; } if (g.idxDondur && faz === 'ana' && tamam < g.idxDondur) (g._idx = g._idx || []).push(Array.from(idx)); isle(E, tamam); tamam++; if (ilerle && tamam % 25 === 0) ilerle(faz, tamam, istenen); } return { tamam, kotu }; };
    const rep = Array.from({ length: M }, () => new Float64Array(B));
    const ana = dongu(X, B, (E, b) => { const v = ist.f(E.t, E.cur.O); for (let m = 0; m < M; m++) rep[m][b] = v[m]; }, 'ana');
    const Bk = ana.tamam; if (Bk < 10) throw new Error('Bootstrap örneklemlerinin çoğu yakınsamadı; model bu veriyle kararsız.');
    const ozet = Array.from(est, (th, m) => bootOzet(rep[m].subarray(0, Bk), th, alfa));
    let bs = null;
    if (g.bollenStine && r.df <= 0) bs = { atlandi: true };
    else if (g.bollenStine) { const ort = new Float64Array(p); for (const x of X) for (let a = 0; a < p; a++) ort[a] += x[a] / N; const T = carp(simKok(r.Sm, -0.5), simKok(r.Sg, 0.5)), Y = X.map((x) => { const z = new Float64Array(p); for (let b = 0; b < p; b++) { let s2 = 0; for (let a = 0; a < p; a++) s2 += (x[a] - ort[a]) * T[a][b]; z[b] = s2; } return z; });
      let iyi = 0, esit = 0, kotu = 0; const say = dongu(Y, B, (E) => { const c = n * E.cur.F; if (c < r.chi2 - 1e-9) iyi++; else if (c > r.chi2 + 1e-9) kotu++; else esit++; }, 'bs'); kotu += say.kotu;
      bs = { iyi, esit, kotu, B: say.tamam, basarisiz: say.kotu, p: (kotu + esit + 1) / (say.tamam + say.kotu + 1) }; }
    return { meta: ist.meta, ozet, B: Bk, istenen: B, basarisiz: ana.kotu, tohum: g.tohum >>> 0, guven: 1 - alfa, lik, N, chi2: r.chi2, bs, ms: Date.now() - t0, _rep: g.repDondur ? rep : undefined, _idx: g._idx };
  }
  /* iç içe modeller için χ² farkı (kullanıcı modelleri seçer; iç içelik doğrulanamaz, aynı veri/N/olabilirlik zorunlu) */
  function farkTesti(a, b) { if (a.df === b.df) return null; const [kisit, serbest] = a.df > b.df ? [a, b] : [b, a], d = kisit.chi2 - serbest.chi2, ddf = kisit.df - serbest.df; return { kisit, serbest, dchi2: d, ddf, p: d >= 0 ? 1 - pchisq(d, ddf) : null, dcfi: kisit.cfi - serbest.cfi, drmsea: kisit.rmsea - serbest.rmsea }; }

  /* ====================== Faz 4 · ortalama yapısı, çoklu grup, değişmezlik, FIML (18.12.2026) ======================
     Tek olabilirlik, gruplar × eksik veri desenleri ("parça") üzerinden toplanır:
       amaç = Σ_parça n_k [ log|Σ_o| + tr(Σ_o⁻¹ (S_k + r rᵀ)) ],  r = ȳ_k − μ_o,  Σ = F B S Bᵀ Fᵀ,  μ = F B m  (B = (I − A)⁻¹)
     Tam veride her grup tek parçadır; FIML'de (tam bilgi ML) her eksik veri deseni ayrı parçadır ve yalnız gözlenen alt kümeyi kullanır.
     χ² = amaç − doymuş amaç (tam veride n(log|S| + p); FIML'de EM ile kestirilen kısıtsız μ, Σ). Beklenen bilgi:
       H_kl = Σ n_k [ tr(W ∂Σ_k W ∂Σ_l) + 2 ∂μ_kᵀ W ∂μ_l ],  Cov(θ̂) = 2 H⁻¹ (tek grupta kestir'in (2/n)·H⁻¹'i ile aynı).
     Eşitlik: aynı anahtar = aynı parametre. Kullanıcı etiketi bütün gruplarda ortaktır (lavaan gibi); değişmezlik düzeyleri
     yük ('Y'), kesişim ('K'), artık varyans ('R') anahtarlarını gruplar arasında paylaştırır. Gizil ortalamalar: kesişimler eşitse
     ilk grupta 0, diğerlerinde serbest; değilse hepsinde 0 (tanımlama). */
  function parcalar(cols, satirlar, n0, lik) {
    const p = cols.length, map = new Map();
    for (const r of satirlar) { const o = []; for (let j = 0; j < p; j++) { const x = cols[j][r]; if (typeof x === 'number' && isFinite(x)) o.push(j); } if (!o.length) continue; const k = o.join(','); if (!map.has(k)) map.set(k, { o, rows: [] }); map.get(k).rows.push(r); }
    const out = []; for (const { o, rows } of map.values()) { const n = rows.length, q = o.length, yb = new Array(q).fill(0); for (const r of rows) for (let a = 0; a < q; a++) yb[a] += cols[o[a]][r] / n; const S = sifir(q, q); for (const r of rows) for (let a = 0; a < q; a++) { const da = cols[o[a]][r] - yb[a]; for (let b = 0; b <= a; b++) S[a][b] += da * (cols[o[b]][r] - yb[b]); } for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) S[b][a] = S[a][b] = S[a][b] / (lik === 'wishart' ? Math.max(n - 1, 1) : n); out.push({ o, n: lik === 'wishart' ? n - 1 : n, N: n, yb, S }); }
    return out;
  }
  const altMat = (M, o) => o.map((i) => o.map((j) => M[i][j]));
  /* EM: kısıtsız μ, Σ (eksik veride doymuş model) */
  function emDoymus(cols, satirlar, p) {
    let mu = new Array(p).fill(0), Sig = birim(p); { const c = new Array(p).fill(0); for (let j = 0; j < p; j++) { let s = 0, s2 = 0; for (const r of satirlar) { const x = cols[j][r]; if (typeof x === 'number' && isFinite(x)) { s += x; s2 += x * x; c[j]++; } } mu[j] = s / (c[j] || 1); Sig[j][j] = Math.max(s2 / (c[j] || 1) - mu[j] * mu[j], 1e-6); } }
    let ll0 = -Infinity, N = 0; const rows = satirlar.filter((r) => cols.some((c) => typeof c[r] === 'number' && isFinite(c[r])));
    for (let it = 0; it < 5000; it++) { const T1 = new Array(p).fill(0), T2 = sifir(p, p); let ll = 0; N = rows.length;
      for (const r of rows) { const o = [], m = []; for (let j = 0; j < p; j++) (typeof cols[j][r] === 'number' && isFinite(cols[j][r]) ? o : m).push(j); const Soo = altMat(Sig, o), L = chol(Soo); if (!L) return null; const Wi = cholTers(L), d = o.map((j) => cols[j][r] - mu[j]); let qf = 0; for (let a = 0; a < o.length; a++) { let s = 0; for (let b = 0; b < o.length; b++) s += Wi[a][b] * d[b]; qf += d[a] * s; } ll += logdetL(L) + qf;
        const x = mu.slice(), Wd = o.map((_, a) => d.reduce((s, v, b) => s + Wi[a][b] * v, 0)); for (const j of o) x[j] = cols[j][r]; for (const i of m) { let s = 0; for (let a = 0; a < o.length; a++) s += Sig[i][o[a]] * Wd[a]; x[i] = mu[i] + s; }
        for (let i = 0; i < p; i++) T1[i] += x[i]; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) T2[i][j] += x[i] * x[j];
        if (m.length) { for (const i of m) for (const j of m) { let s = 0; for (let a = 0; a < o.length; a++) for (let b = 0; b < o.length; b++) s += Sig[i][o[a]] * Wi[a][b] * Sig[o[b]][j]; T2[i][j] += Sig[i][j] - s; } } }
      mu = T1.map((v) => v / N); Sig = T2.map((row, i) => row.map((v, j) => v / N - mu[i] * mu[j]));
      if (Math.abs(ll - ll0) < 1e-12 * Math.max(1, Math.abs(ll))) break; ll0 = ll; }
    return { mu, Sig, N };
  }
  /* parametre yuvaları: her grup için A/S girdileri ve ortalama (m) girdileri → parametre ya da sabit */
  function cokKur(model, G, a) {
    const H = hazirla(model), p = H.p, m = H.m, hata = (i) => !!(model.hata && model.hata[H.ad[i]]), ic = (i) => H.ic.has(H.ad[i]);
    const anah = new Map(), par = [], yer = (key, bilgi) => { if (!anah.has(key)) { anah.set(key, par.length); par.push(Object.assign({ key, yer: [] }, bilgi)); } return anah.get(key); };
    const esit = a.esit || {}, ort = a.ortalama !== false, gruplar = [];
    for (let g = 0; g < G; g++) { const sA = H.girdi.map((gi, n) => { if (gi.k === undefined) return { sabit: gi.sabit }; const pr = H.par[gi.k];
        let key = `g${g}:${gi.tur}${gi.i}:${gi.j}`; if (pr.etiket) key = 'L:' + pr.etiket; else if (esit.yuk && gi.tur === 'A' && gi.i < p && gi.j >= p && !hata(gi.j)) key = `Y:${gi.i}:${gi.j}`; else if (esit.artik && gi.tur === 'S' && gi.i === gi.j && hata(gi.i) && H.ix.get(model.hataSahibi[H.ad[gi.i]]) < p) key = `R:${gi.i}`; else if (esit.yapisal && gi.tur === 'S' && gi.i >= p && gi.j >= p && !hata(gi.i) && !hata(gi.j)) key = `Z:${gi.i}:${gi.j}`;
        const k = yer(key, { tur: gi.tur, i: gi.i, j: gi.j, etiket: pr.etiket || '' }); par[k].yer.push({ g, tur: gi.tur, i: gi.i, j: gi.j }); return { k }; });
      const sM = []; if (ort) for (let v = 0; v < m; v++) { if (hata(v)) { sM.push({ sabit: 0 }); continue; } if (v >= p) { /* gizil ortalama (dışsal) ya da kesişim (içsel) */ const serbest = (esit.kesisim || a.gizilOrtalama) && g > 0; if (!serbest) { sM.push({ sabit: 0 }); continue; } } const key = v < p && esit.kesisim && ic(v) ? `K:${v}` : `g${g}:M${v}`, k = yer(key, { tur: 'M', i: v, j: v, etiket: '' }); par[k].yer.push({ g, tur: 'M', i: v }); sM.push({ k }); }
      gruplar.push({ sA, sM }); }
    return { H, p, m, par, gruplar, ort };
  }
  function cokMatris(K, t, g) { const { H, m } = K, A = sifir(m, m), S = sifir(m, m), mv = new Array(m).fill(0), Gr = K.gruplar[g]; H.girdi.forEach((gi, n) => { const s = Gr.sA[n], v = s.k === undefined ? s.sabit : t[s.k]; if (gi.tur === 'A') A[gi.i][gi.j] = v; else { S[gi.i][gi.j] = v; S[gi.j][gi.i] = v; } }); Gr.sM.forEach((s, v) => { mv[v] = s.k === undefined ? s.sabit : t[s.k]; });
    const IA = birim(m); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) IA[i][j] -= A[i][j]; const B = ters(IA); if (!B) return null; const C = carp(carp(B, S), devrik(B)), nu = B.map((row) => row.reduce((s, x, j) => s + x * mv[j], 0)); return { A, S, B, C, nu, mv, Sg: C.slice(0, K.p).map((r) => r.slice(0, K.p)), mu: nu.slice(0, K.p) }; }
  /* amaç ve (istenirse) eğim + beklenen bilgi */
  function cokAmac(K, t, veri, turev) {
    const q = K.par.length, g0 = new Array(q).fill(0), Hs = turev ? sifir(q, q) : null, O = []; let F = 0;
    for (let g = 0; g < veri.length; g++) { const o = cokMatris(K, t, g); if (!o) return null; O.push(o); let D = null, Dm = null;
      if (turev) { const p = K.p, Bp = o.B.slice(0, p), col = (M, k) => M.map((r) => r[k]); D = new Array(q).fill(null); Dm = new Array(q).fill(null);
        const dS = (k) => D[k] || (D[k] = sifir(p, p)), dM = (k) => Dm[k] || (Dm[k] = new Array(p).fill(0));
        K.par.forEach((pr, k) => { for (const y of pr.yer) { if (y.g !== g) continue; if (y.tur === 'A') { const gi = col(Bp, y.i), h = o.C.slice(0, p).map((r) => r[y.j]), X = dS(k), M2 = dM(k); for (let a = 0; a < p; a++) { M2[a] += gi[a] * o.nu[y.j]; for (let b = 0; b < p; b++) X[a][b] += gi[a] * h[b] + h[a] * gi[b]; } } else if (y.tur === 'S') { const gI = col(Bp, y.i), gJ = col(Bp, y.j), X = dS(k); for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) X[a][b] += y.i === y.j ? gI[a] * gI[b] : gI[a] * gJ[b] + gJ[a] * gI[b]; } else { const gi = col(Bp, y.i), M2 = dM(k); for (let a = 0; a < p; a++) M2[a] += gi[a]; } } }); }
      for (const pc of veri[g]) { const Sgo = altMat(o.Sg, pc.o), L = chol(Sgo); if (!L) return null; const W = cholTers(L), r = pc.o.map((j, a) => pc.yb[a] - o.mu[j]), n = pc.n, z = pc.o.length; let tr = 0, qf = 0; const Wr = W.map((row) => row.reduce((s, v, b) => s + v * r[b], 0)); for (let a = 0; a < z; a++) { qf += r[a] * Wr[a]; for (let b = 0; b < z; b++) tr += pc.S[a][b] * W[b][a]; } F += n * (logdetL(L) + tr + qf);
        if (!turev) continue; const T = pc.S.map((row, a) => row.map((v, b) => v + r[a] * r[b])), M = carp(carp(W, Sgo.map((row, a) => row.map((v, b) => v - T[a][b]))), W), ks = [], WDs = [], dms = [];
        for (let k = 0; k < q; k++) { if (!D[k] && !Dm[k]) continue; const Dk = D[k] ? altMat(D[k], pc.o) : null, dmk = Dm[k] ? pc.o.map((j) => Dm[k][j]) : null; let gk = 0; if (Dk) for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) gk += M[a][b] * Dk[b][a]; if (dmk) for (let a = 0; a < z; a++) gk -= 2 * Wr[a] * dmk[a]; g0[k] += n * gk; ks.push(k); WDs.push(Dk ? carp(W, Dk) : null); dms.push(dmk ? dmk.map((_, a) => dmk.reduce((s, v, b) => s + W[a][b] * v, 0)) : null); dms[dms.length - 1] = dms[dms.length - 1] && { Wd: dms[dms.length - 1], d: dmk }; }
        for (let x = 0; x < ks.length; x++) for (let y = 0; y <= x; y++) { let h = 0; if (WDs[x] && WDs[y]) h += iz(WDs[x], WDs[y]); if (dms[x] && dms[y]) { let s = 0; for (let a = 0; a < z; a++) s += dms[x].d[a] * dms[y].Wd[a]; h += 2 * s; } Hs[ks[x]][ks[y]] += n * h; if (x !== y) Hs[ks[y]][ks[x]] += n * h; } } }
    return { F, O, g: g0, Hs };
  }
  /* gruplar: [{ ad, cols (model.gozlenen sırasında; null = eksik) }]; a: { olabilirlik, fiml, esit:{yuk,kesisim,artik,yapisal}, ortalama } */
  function kestirCok(model, gruplarV, a = {}) {
    const fiml = !!a.fiml, lik = fiml ? 'normal' : a.olabilirlik === 'normal' ? 'normal' : 'wishart', K = cokKur(model, gruplarV.length, a), p = K.p, q = K.par.length, uyari = [];
    if (!K.ort && fiml) throw new Error('FIML ortalama yapısı ister.');
    const veri = [], sat = [], bilgi = [];
    for (const gr of gruplarV) { const n0 = gr.cols[0].length, hepsi = Array.from({ length: n0 }, (_, i) => i), tam = hepsi.filter((r) => gr.cols.every((c) => typeof c[r] === 'number' && isFinite(c[r]))), satirlar = fiml ? hepsi : tam, ps = parcalar(gr.cols, satirlar, n0, lik);
      if (!ps.length) throw new Error(`"${gr.ad}" grubunda kullanılabilir vaka yok.`); veri.push(ps); const N = ps.reduce((s, x) => s + x.N, 0); if (!fiml && N <= p) throw new Error(`"${gr.ad}" grubunda tam vaka sayısı (${N}) değişken sayısından (${p}) az.`);
      let Ssat, musat; if (fiml && ps.length > 1) { const em = emDoymus(gr.cols, satirlar, p); if (!em) throw new Error(`"${gr.ad}" grubunda doymuş model (EM) kestirilemedi.`); Ssat = em.Sig; musat = em.mu; } else { Ssat = ps[0].S.map((r) => r.slice()); musat = ps[0].yb.slice(); if (fiml) { Ssat = ps[0].S; } }
      let doy = 0; for (const pc of ps) { const So = altMat(Ssat, pc.o), L = chol(So); if (!L) throw new Error(`"${gr.ad}" grubunda örneklem kovaryans matrisi pozitif tanımlı değil.`); const W = cholTers(L), r = pc.o.map((j, x) => pc.yb[x] - musat[j]); let tr = 0, qf = 0; for (let x = 0; x < pc.o.length; x++) for (let y = 0; y < pc.o.length; y++) { tr += pc.S[x][y] * W[y][x]; qf += r[x] * W[x][y] * r[y]; } doy += pc.n * (logdetL(L) + tr + qf); }
      sat.push(doy); bilgi.push({ ad: gr.ad, N, dusen: n0 - N, desen: ps.length, Ssat, musat, eksik: fiml ? gr.cols.map((c) => satirlar.filter((r) => !(typeof c[r] === 'number' && isFinite(c[r]))).length) : null }); }
    /* başlangıç: birleşik kovaryansla tek grup başlangıcı, ortalamalar grup ortalaması */
    const Sh = sifir(p, p); let nh = 0; bilgi.forEach((b) => { for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Sh[i][j] += b.Ssat[i][j] * b.N; nh += b.N; }); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Sh[i][j] /= nh;
    const t0 = baslangic(K.H, Sh, model); let t = new Array(q).fill(0);
    K.par.forEach((pr, k) => { const y = pr.yer[0]; if (y.tur === 'M') t[k] = y.i < p ? bilgi[y.g].musat[y.i] : 0; else { const gi = K.H.girdi.findIndex((x) => x.tur === y.tur && x.i === y.i && x.j === y.j); t[k] = gi >= 0 && K.H.girdi[gi].k !== undefined ? t0[K.H.girdi[gi].k] : 0.1; } });
    let cur = cokAmac(K, t, veri, true); if (!cur) throw new Error('Başlangıç değerlerinde örtük kovaryans matrisi hesaplanamadı.');
    let it = 0, yak = false, Hi = null;
    for (; it < (a.maxIter || 500); it++) { Hi = ters(cur.Hs); if (!Hi) { uyari.push({ kod: 'tanimsiz', metin: 'Model tanımlanamıyor: bilgi matrisi tekil. Gruplarda gizil değişken ölçekleri ve ortalama kısıtları yeterli mi kontrol edin.' }); break; }
      const d = new Array(q).fill(0); for (let x = 0; x < q; x++) { let s = 0; for (let y = 0; y < q; y++) s -= Hi[x][y] * cur.g[y]; d[x] = s; } const dmax = Math.max(0, ...d.map(Math.abs)), gmax = Math.max(0, ...cur.g.map(Math.abs));
      if (gmax < 1e-9 || dmax < 1e-10 * (1 + Math.max(...t.map(Math.abs)))) { yak = true; break; }
      let adim = 1, yeni = null, tn = null; for (let h = 0; h < 40; h++) { tn = t.map((v, k) => v + adim * d[k]); yeni = cokAmac(K, tn, veri, false); if (yeni && yeni.F <= cur.F + 1e-12 * Math.max(1, Math.abs(cur.F))) break; yeni = null; adim /= 2; }
      if (!yeni) { yak = gmax < 1e-5; if (!yak) uyari.push({ kod: 'yakinsama', metin: 'En iyileme ilerleyemedi; çözüm yerel olabilir.' }); break; }
      const dF = cur.F - yeni.F; t = tn; cur = cokAmac(K, t, veri, true); if (dF < 1e-13 * Math.max(1, Math.abs(cur.F)) && dmax * adim < 1e-9) { yak = true; it++; break; } }
    cur = cokAmac(K, t, veri, true); Hi = ters(cur.Hs); if (!Hi && !uyari.some((u) => u.kod === 'tanimsiz')) uyari.push({ kod: 'tanimsiz', metin: 'Bilgi matrisi tekil: standart hatalar hesaplanamadı.' });
    const kovT = Hi ? Hi.map((r) => r.map((v) => 2 * v)) : null, satT = sat.reduce((x, y) => x + y, 0), chi2 = Math.max(0, cur.F - satT), G = gruplarV.length;
    const mom = G * (p * (p + 1) / 2 + (K.ort ? p : 0)), df = mom - q, Ntop = bilgi.reduce((s, b) => s + b.N, 0);
    /* grup çıktıları: kestir ile aynı biçimde satırlar (+ kesişim/ortalama satırları) */
    const se = (k) => (kovT ? Math.sqrt(Math.max(kovT[k][k], 0)) : null), paylasilan = new Set(K.par.map((pr, k) => (new Set(pr.yer.map((y) => y.g)).size > 1 ? k : -1)).filter((k) => k >= 0));
    const grupSonuc = bilgi.map((b, g) => { const o = cur.O[g], Cd = o.C.map((r, i) => r[i]), ad = K.H.ad, satir = [];
      K.H.girdi.forEach((gi, n) => { const s = K.gruplar[g].sA[n], v = s.k === undefined ? s.sabit : t[s.k], e = s.k === undefined ? null : se(s.k), z = e ? v / e : null, tur = gi.tur === 'A' ? 'yol' : gi.i === gi.j ? 'varyans' : 'kovaryans', std = gi.tur === 'A' ? (v * Math.sqrt(Math.max(Cd[gi.j], 0))) / Math.sqrt(Math.max(Cd[gi.i], 1e-300)) : gi.i === gi.j ? (Cd[gi.i] > 0 ? v / Cd[gi.i] : NaN) : v / Math.sqrt(Math.max(Cd[gi.i] * Cd[gi.j], 1e-300));
        satir.push({ tur, k: ad[gi.j], h: ad[gi.i], deger: v, se: e, z, p: z === null ? null : pIki(z), sabit: s.k === undefined, etiket: s.k !== undefined ? K.par[s.k].etiket : '', parIx: s.k, std, esit: s.k !== undefined && paylasilan.has(s.k) }); });
      if (K.ort) K.gruplar[g].sM.forEach((s, v) => { if (model.hata && model.hata[ad[v]]) return; const val = s.k === undefined ? s.sabit : t[s.k], e = s.k === undefined ? null : se(s.k), z = e ? val / e : null; satir.push({ tur: K.H.ic.has(ad[v]) ? 'kesisim' : 'ortalama', h: ad[v], k: ad[v], deger: val, se: e, z, p: z === null ? null : pIki(z), sabit: s.k === undefined, parIx: s.k, esit: s.k !== undefined && paylasilan.has(s.k), etiket: '' }); });
      const r2 = {}; for (const an of K.H.ic) { const i = K.H.ix.get(an); let art = 0; for (const gi of K.H.girdi) if (gi.tur === 'A' && gi.i === i && model.hata && model.hata[ad[gi.j]]) { const n = K.H.girdi.indexOf(gi), s = K.gruplar[g].sA[n], lam = s.k === undefined ? s.sabit : t[s.k]; art += lam * lam * o.S[gi.j][gi.j]; } r2[an] = Cd[i] > 0 ? 1 - art / Cd[i] : NaN; }
      for (const s of satir) if (s.tur === 'varyans' && !s.sabit && s.deger < 0) uyari.push({ kod: 'heywood', metin: `${b.ad}: ${s.h} için negatif varyans (${s.deger.toFixed(3)}), uygunsuz çözüm.` });
      let sr = 0; for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) { const dd = b.Ssat[i][j] - o.Sg[i][j]; sr += (dd * dd) / (b.Ssat[i][i] * b.Ssat[j][j]); }
      return { ad: b.ad, N: b.N, dusen: b.dusen, desen: b.desen, eksik: b.eksik, satir, r2, Sg: o.Sg, mu: o.mu, Sm: b.Ssat, ybar: b.musat, C: o.C, srmr: Math.sqrt(sr / (p * (p + 1) / 2)) }; });
    /* bağımsızlık (temel) modeli: ortalamalar ve varyanslar serbest, kovaryanslar 0; tam veride kapalı biçim, FIML'de kestirilir */
    let chiB = 0; if (!fiml || veri.every((v) => v.length === 1)) { bilgi.forEach((b, g) => { let ld = 0; for (let i = 0; i < p; i++) ld += Math.log(b.Ssat[i][i]); chiB += veri[g][0].n * (ld - logdetL(chol(b.Ssat))); }); }
    else if (!a._temel) { const bm = { gozlenen: model.gozlenen, gizil: [], yollar: [], kovlar: [], hata: {}, hataSahibi: {}, varyans: {} }; chiB = kestirCok(bm, gruplarV, { fiml: true, ortalama: true, _temel: true }).chi2; }
    const dfB = mom - G * (K.ort ? 2 * p : p), pv = df > 0 ? 1 - pchisq(chi2, df) : null, cfi = 1 - Math.max(chi2 - df, 0) / Math.max(chi2 - df, chiB - dfB, 1e-300), tli = df > 0 ? (chiB / dfB - chi2 / df) / (chiB / dfB - 1) : null;
    const nR = veri.reduce((s, v) => s + v.reduce((x, pc) => x + pc.n, 0), 0), rm = (c) => Math.sqrt(Math.max(c / (df * nR), 0)) * Math.sqrt(G);
    let rLo = null, rHi = null, pclose = null; if (df > 0) { rLo = rm(lamBul(chi2, df, 0.95)); rHi = rm(lamBul(chi2, df, 0.05)); pclose = 1 - pnchisq(chi2, df, (0.05 * 0.05 * df * nR) / G); }
    /* log-olabilirlik (normal kuram, sabitler dahil) */
    const ll = lik === 'normal' ? -0.5 * veri.reduce((s, v) => s + v.reduce((x, pc) => x + pc.N * pc.o.length * Math.log(2 * Math.PI), 0), 0) - 0.5 * cur.F : null, ll1 = lik === 'normal' ? ll + 0.5 * chi2 : null;
    const srmr = grupSonuc.reduce((s, x) => s + x.srmr * x.N, 0) / Ntop;
    const uyum = { chi2, df, p: pv, cmindf: df > 0 ? chi2 / df : null, chiB, dfB, nfi: 1 - chi2 / chiB, rfi: df > 0 ? 1 - chi2 / df / (chiB / dfB) : null, ifi: (chiB - chi2) / (chiB - df), tli, cfi, rmsea: df > 0 ? rm(chi2 - df) : null, rmseaLo: rLo, rmseaHi: rHi, pclose, srmr, pratio: df / dfB, pnfi: (df / dfB) * (1 - chi2 / chiB), pcfi: (df / dfB) * cfi, ncp: Math.max(chi2 - df, 0), aic: chi2 + 2 * q, ecvi: (chi2 + 2 * q) / nR, ll, ll1, aicLL: ll === null ? null : -2 * ll + 2 * q, bicLL: ll === null ? null : -2 * ll + q * Math.log(Ntop), hoelter05: df > 0 && chi2 > 0 ? Math.floor((nR * qchisq(0.95, df)) / chi2 + 1) : null, hoelter01: df > 0 && chi2 > 0 ? Math.floor((nR * qchisq(0.99, df)) / chi2 + 1) : null, q, N: Ntop, n: nR, lik, G, mom };
    if (df < 0) uyari.push({ kod: 'df', metin: `Serbestlik derecesi negatif (${df}): model tanımlanamaz.` });
    return { cok: true, G, gruplar: grupSonuc, t, q, df, chi2, F: cur.F, mom, p, N: Ntop, n: nR, lik, fiml, ortalama: K.ort, yakinsadi: yak, iter: it, uyari, kovT, uyum, par: K.par.map((pr) => ({ key: pr.key, tur: pr.tur, etiket: pr.etiket, gruplar: [...new Set(pr.yer.map((y) => y.g))] })), _K: K };
  }
  /* ölçme değişmezliği: configural → metric → scalar → strict, art arda iç içe modeller; Δχ², ΔCFI (Cheung ve Rensvold, 2002), ΔRMSEA (Chen, 2007) */
  function degismezlik(model, gruplarV, a = {}) { const D = [['configural', 'Biçimsel', {}, 'aynı yapı'], ['metric', 'Metrik', { yuk: true }, 'yükler eşit'], ['scalar', 'Ölçek', { yuk: true, kesisim: true }, '+ kesişimler'], ['strict', 'Katı', { yuk: true, kesisim: true, artik: true }, '+ artık varyanslar']], out = [];
    for (const [kod, ad, esit, acik] of D) { let r; try { r = kestirCok(model, gruplarV, Object.assign({}, a, { esit, ortalama: true })); } catch (e) { out.push({ kod, ad, hata: e.message }); continue; } const u = r.uyum, onc = out.length && !out[out.length - 1].hata ? out[out.length - 1] : null, f = onc ? farkTesti({ chi2: onc.chi2, df: onc.df, cfi: onc.cfi, rmsea: onc.rmsea }, { chi2: u.chi2, df: u.df, cfi: u.cfi, rmsea: u.rmsea }) : null;
      out.push({ kod, ad, acik, chi2: u.chi2, df: u.df, p: u.p, cfi: u.cfi, tli: u.tli, rmsea: u.rmsea, srmr: u.srmr, aic: u.aic, bic: u.bicLL, yak: r.yakinsadi, uyari: r.uyari, dchi2: f ? f.dchi2 : null, ddf: f ? f.ddf : null, pfark: f ? f.p : null, dcfi: f ? u.cfi - onc.cfi : null, drmsea: f ? u.rmsea - onc.rmsea : null, sonuc: r }); }
    return out; }

  return { kestirCok, degismezlik, emDoymus, kestir, momentler, hazirla, bootstrap, bootOzet, turetilmis, kestirimKov, farkTesti, tanimliKur, ifadeCoz, ozelYollar, qnorm, simKok, degisiklik, artiklar, etkiler, puanAgirlik, normallik, gecerlilik, pchisq, pnchisq, qchisq, pIki, ic: { chol, cholTers, ters, carp, ozdeger, lamBul } };
})();
if (typeof module !== 'undefined') module.exports = SEMM;
