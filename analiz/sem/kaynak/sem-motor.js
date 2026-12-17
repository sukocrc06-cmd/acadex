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
  const sifir = (r, c) => Array.from({ length: r }, () => new Float64Array(c));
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
    let it = 0, yak = false, Hs = null, g = null;
    for (; it < (ayar.maxIter || 500); it++) {
      const D = turevler(H, cur.O), W = cur.W, Rm = sifir(p, p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Rm[i][j] = cur.O.Sg[i][j] - Sm[i][j];
      const M = carp(carp(W, Rm), W); g = D.map((Dk) => { let s = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) s += M[i][j] * Dk[j][i]; return s; });
      const WD = D.map((Dk) => carp(W, Dk)); Hs = sifir(q, q); for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) Hs[a][b] = Hs[b][a] = iz(WD[a], WD[b]);
      const Hi = ters(Hs); if (!Hi) { uyari.push({ kod: 'tanimsiz', metin: 'Model tanımlanamıyor: bilgi matrisi tekil. Her gizil değişkenin ölçeği (bir yükü 1 ya da varyansı 1) sabitlenmiş mi, gösterge sayısı yeterli mi kontrol edin.' }); break; }
      const d = new Float64Array(q); for (let a = 0; a < q; a++) { let s = 0; for (let b = 0; b < q; b++) s -= Hi[a][b] * g[b]; d[a] = s; }
      const gmax = Math.max(0, ...g.map(Math.abs)), dmax = Math.max(0, ...Array.from(d, Math.abs));
      if (gmax < 1e-10 || dmax < 1e-11) { yak = true; break; }
      let adim = 1, yeni = null, tn = null;
      for (let h = 0; h < 40; h++) { tn = t.map((v, k) => v + adim * d[k]); yeni = amac(H, tn, Sm, ldS); if (yeni && yeni.F <= cur.F + 1e-14) break; adim /= 2; yeni = null; }
      if (!yeni) { yak = Math.abs(gmax) < 1e-6; if (!yak) uyari.push({ kod: 'yakinsama', metin: 'En iyileme ilerleyemedi; çözüm yerel olabilir. Başlangıç değerlerini ya da modeli gözden geçirin.' }); break; }
      const dF = cur.F - yeni.F; t = tn; cur = yeni; if (dF < 1e-15 && dmax * adim < 1e-9) { yak = true; it++; break; }
    }
    if (it >= (ayar.maxIter || 500)) uyari.push({ kod: 'yakinsama', metin: `En iyileme ${it} yinelemede yakınsamadı.` });
    /* son noktada bilgi matrisi (yeniden) */
    const D = turevler(H, cur.O), W = cur.W, WD = D.map((Dk) => carp(W, Dk)); Hs = sifir(q, q); for (let a = 0; a < q; a++) for (let b = 0; b <= a; b++) Hs[a][b] = Hs[b][a] = iz(WD[a], WD[b]);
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
  function etkiler(r) { const { O, model } = r._ic, H = r.H, ix = H.ad.map((a, k) => k).filter((k) => !(model.hata && model.hata[H.ad[k]])), sd = O.C.map((row, i) => Math.sqrt(Math.max(row[i], 0)));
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

  return { kestir, momentler, hazirla, degisiklik, artiklar, etkiler, puanAgirlik, normallik, gecerlilik, pchisq, pnchisq, qchisq, pIki, ic: { chol, cholTers, ters, carp, ozdeger, lamBul } };
})();
if (typeof module !== 'undefined') module.exports = SEMM;
