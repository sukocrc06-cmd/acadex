/* ==========================================================================
   Acadex PLS · hesap motoru (pls-motor.js), Faz 1–2 · 19.12.2026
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
   Faz 2: güvenirlik (α, rho_A, rho_C, AVE), Fornell-Larcker, HTMT/HTMT2, toplam/dolaylı etkiler, f², model uyumu, bootstrap (yüzdelik, BCa), blindfolding Q².
   Test: node tests/analiz-pls.js (seminr test beklentileriyle karşılaştırma)
   ========================================================================== */
const PLSM = (() => {
  'use strict';
  const SURUM_MOTOR = 'pls-motor 2.0';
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
    /* gösterge tanımlayıcıları ham (doldurulmamış) veriden: seminr desc() ile aynı tanımlar (moment çarpıklığı; basıklık = m4/m2², fazlası −3) */
    const tanim = ham.map((c, j) => { const v = c.filter((x) => x !== null).sort((a, b) => a - b), n = v.length; if (!n) return { ad: gAd[j], n: 0, eksik: c.length }; const m = ort(v); let m2 = 0, m3 = 0, m4 = 0; v.forEach((x) => { const d = x - m; m2 += d * d; m3 += d * d * d; m4 += d * d * d * d; });
      const med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; return { ad: gAd[j], n, eksik: c.length - n, ort: m, medyan: med, min: v[0], max: v[n - 1], ss: n > 1 ? Math.sqrt(m2 / (n - 1)) : null, basik: m2 > 0 ? (n * m4) / (m2 * m2) - 3 : null, carpik: m2 > 0 ? (m3 / n) / Math.pow(m2 / n, 1.5) : null }; });
    return { gAd, Z, X, N, satir, n0, eksikSay, eksikYontem: yontem, ort: mu, ss: s, tanim }; }

  /* ---------- PLS algoritması (standart sütunlar Z üzerinde) ----------
     hafif = true: bootstrap/jackknife örneği; yalnız istatistik vektörü için gerekenler (VIF, çapraz yük, puan, uyum yok). */
  function cekirdek(model, gAd, Z, N, ayar, hafif) {
    const Y = model.yapilar, J = Y.length, yAd = Y.map((y) => y.ad), yi = new Map(yAd.map((a, i) => [a, i]));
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
    const Yp = W.map((w, j) => puan(j, w)), Ry = korMat(Yp), yol = sifir(J, J), r2 = new Array(J).fill(null), r2d = new Array(J).fill(null), icVif = {};
    for (let j = 0; j < J; j++) { const once = []; for (let i = 0; i < J; i++) if (D[i][j]) once.push(i); if (!once.length) continue; const Rxx = once.map((a) => once.map((b) => Ry[a][b])), r = regStd(Rxx, once.map((a) => Ry[a][j]), N); if (!r) throw new Error(`"${yAd[j]}" öncülleri tam çoklu doğrusal; yol katsayıları kestirilemiyor.`); once.forEach((a, k) => (yol[a][j] = r.b[k])); r2[j] = r.r2; r2d[j] = r.r2d; if (!hafif) { const v = vif(Rxx); once.forEach((a, k) => (icVif[yAd[a] + '→' + yAd[j]] = v[k])); } }
    const yuk = blok.map((b, j) => b.map((p) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * Yp[j][k]; return s / (N - 1); }));
    const nit = nitelik(Y, blok, Rb, W, yuk), htmt = htmtHesap(Z, N, blok), etki = etkiler(yol, J);
    const temel = { N, sema, iter: it, yakinsadi: yak, sonFark: fark, olcut, maxIter: maxIt, yapilar: yAd, modlar: Y.map((y) => y.mod), gostergeler: gAd, W, yuk, yol, D, r2, r2d, Ry, nit, htmt: htmt.h, htmt2: htmt.h2, etki };
    if (hafif) return temel;
    const disVif = blok.map((b, j) => (b.length > 1 ? vif(Rb[j]) : [null]));
    const satir = []; Y.forEach((y, j) => blok[j].forEach((p, a) => satir.push({ yapi: y.ad, gosterge: gAd[p], yuk: yuk[j][a], agirlik: W[j][a], vif: disVif[j][a], mod: y.mod })));
    const yollar = model.yollar.map(([a, b]) => ({ k: a, h: b, b: yol[yi.get(a)][yi.get(b)], vif: icVif[a + '→' + b] }));
    const capraz = gAd.map((g, p) => Yp.map((y) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * y[k]; return s / (N - 1); }));
    const fl = Ry.map((r, i) => r.map((v, k) => (i === k ? (nit[i].ave === null ? null : Math.sqrt(nit[i].ave)) : v)));
    return Object.assign(temel, { blok: blok.map((b) => b.map((p) => gAd[p])), blokIx: blok, satir, yollar, puan: Yp, capraz, fl, uyum: uyum(Z, N, blok, Y, yuk, Ry, D, r2) }); }

  /* ---------- güvenirlik: α, rho_A, rho_C, AVE (seminr compute_metrics / evaluate_reliability ile aynı tanımlar) ----------
     α standartlaştırılmış göstergelerle (korelasyon matrisi); rho_A Dijkstra ve Henseler (2015); rho_C ve AVE yüklerden.
     Tek göstergeli yapı: hepsi 1. Biçimlendirici yapıda bu ölçütler yorumlanmaz (uygulama "—" gösterir). */
  function nitelik(Y, blok, Rb, W, yuk) { return blok.map((b, j) => { const k = b.length, mod = Y[j].mod; if (k === 1) return { alfa: 1, rhoA: 1, rhoC: 1, ave: 1, tek: true, mod };
      const R = Rb[j]; let top = 0; for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) top += R[a][c]; const alfa = (k / (k - 1)) * (1 - k / top);
      const w = W[j]; let ww = 0, wsw = 0, waw = 0; for (let a = 0; a < k; a++) { ww += w[a] * w[a]; for (let c = 0; c < k; c++) if (a !== c) { wsw += w[a] * R[a][c] * w[c]; waw += w[a] * w[a] * w[c] * w[c]; } }
      const rhoA = mod === 'B' ? 1 : ww * ww * (wsw / waw); const l = yuk[j], sl = l.reduce((s, v) => s + v, 0), sl2 = l.reduce((s, v) => s + v * v, 0);
      return { alfa, rhoA, rhoC: (sl * sl) / (sl * sl + (k - sl2)), ave: sl2 / k, tek: false, mod }; }); }

  /* ---------- HTMT (Henseler, Ringle ve Sarstedt, 2015; mutlak korelasyonlar, seminr ile aynı) ve HTMT2 (Roemer ve ark., 2021; geometrik ortalama) ---------- */
  function htmtHesap(Z, N, blok) { const J = blok.length, c = (p, q) => { let s = 0; const a = Z[p], b = Z[q]; for (let k = 0; k < N; k++) s += a[k] * b[k]; return s / (N - 1); };
    const ic = blok.map((b) => { if (b.length < 2) return null; let s = 0, l = 0, n = 0; for (let a = 0; a < b.length; a++) for (let d = a + 1; d < b.length; d++) { const r = Math.abs(c(b[a], b[d])); s += r; l += Math.log(Math.max(r, 1e-300)); n++; } return { ort: s / n, geo: Math.exp(l / n) }; });
    const h = sifir(J, J), h2 = sifir(J, J); for (let i = 0; i < J; i++) for (let j = i + 1; j < J; j++) { let s = 0, l = 0, n = 0; for (const p of blok[i]) for (const q of blok[j]) { const r = Math.abs(c(p, q)); s += r; l += Math.log(Math.max(r, 1e-300)); n++; }
      const mi = ic[i] ? ic[i].ort : 1, mj = ic[j] ? ic[j].ort : 1, gi = ic[i] ? ic[i].geo : 1, gj = ic[j] ? ic[j].geo : 1;
      h[i][j] = h[j][i] = s / n / Math.sqrt(mi * mj); h2[i][j] = h2[j][i] = Math.exp(l / n) / Math.sqrt(gi * gj); }
    return { h, h2 }; }

  /* ---------- etkiler: toplam T = B + B² + … (özyinelemeli modelde sonlu), dolaylı = T − B, belirli dolaylı yollar ---------- */
  function etkiler(B, J) { const T = B.map((r) => r.slice()); let P = B.map((r) => r.slice()); for (let k = 2; k <= J; k++) { const Q = sifir(J, J); for (let i = 0; i < J; i++) for (let l = 0; l < J; l++) if (P[i][l]) for (let j = 0; j < J; j++) Q[i][j] += P[i][l] * B[l][j]; P = Q; let bos = true; for (let i = 0; i < J; i++) for (let j = 0; j < J; j++) if (Q[i][j]) { bos = false; T[i][j] += Q[i][j]; } if (bos) break; }
    const dolayli = T.map((r, i) => r.map((v, j) => v - B[i][j])), ozel = [];
    const git = (yol) => { const u = yol[yol.length - 1]; for (let j = 0; j < J; j++) if (B[u][j] && !yol.includes(j)) { const y2 = [...yol, j]; if (y2.length >= 3) ozel.push({ yol: y2, deger: y2.slice(1).reduce((s, v, k) => s * B[y2[k]][v], 1) }); git(y2); } };
    for (let i = 0; i < J; i++) git([i]); return { T, dolayli, ozel }; }

  /* ---------- model uyumu (Henseler ve ark., 2014; SmartPLS'in iki koşusu: doymuş ve kestirilen model) ----------
     Model kapsamlı gösterge korelasyonu Σ: köşegen 1; aynı blokta yansıtıcı λ_p λ_q, biçimlendiricide gözlenen r_pq; farklı bloklarda λ_p Φ_jk λ_q.
     Doymuş model: Φ = yapı puanlarının korelasyonu. Kestirilen model: Φ yapısal modelden (dışsallar arası gözlenen, içsel hata varyansı 1 − R², hatalar ilişkisiz).
     SRMR = √(Σ_{i≤j}(s − σ)² / (p(p+1)/2)), d_ULS = ½‖S − Σ‖², d_G = ½ Σ ln²(özdeğer(S⁻¹Σ)), χ² = (N − 1)·F_ML, NFI = 1 − χ²/χ²₀ (χ²₀: Σ = I). */
  function uyum(Z, N, blok, Y, yuk, Ry, D, r2) { const ix = [...new Set(blok.flat())], p = ix.length, pos = new Map(ix.map((g, i) => [g, i])), S = korMat(ix.map((g) => Z[g])), J = blok.length, bl = new Array(p), lam = new Array(p);
    blok.forEach((b, j) => b.forEach((g, a) => { if (bl[pos.get(g)] === undefined) { bl[pos.get(g)] = j; lam[pos.get(g)] = yuk[j][a]; } }));
    const kur = (Phi) => S.map((r, a) => r.map((s, c) => { if (a === c) return 1; const j = bl[a], k = bl[c]; if (j === k) return Y[j].mod === 'B' ? s : lam[a] * lam[c]; return lam[a] * Phi[j][k] * lam[c]; }));
    /* kestirilen modelde yapı korelasyonları: topolojik sırayla */
    const Phi = sifir(J, J), sira = [], gor = new Set(); const z = (j) => { if (gor.has(j)) return; gor.add(j); for (let i = 0; i < J; i++) if (D[i][j]) z(i); sira.push(j); }; for (let j = 0; j < J; j++) z(j);
    const once = (j) => { const o = []; for (let i = 0; i < J; i++) if (D[i][j]) o.push(i); return o; }, yol = (i, j) => { const o = once(j), Rxx = o.map((a) => o.map((b) => Ry[a][b])), b = cozum(Rxx, o.map((a) => Ry[a][j])) || o.map(() => 0); return o.indexOf(i) < 0 ? 0 : b[o.indexOf(i)]; };
    const B = sifir(J, J); for (let j = 0; j < J; j++) for (const i of once(j)) B[i][j] = yol(i, j);
    for (let a = 0; a < sira.length; a++) { const j = sira[a], oj = once(j); Phi[j][j] = 1; for (let c = 0; c < a; c++) { const k = sira[c]; let v; if (!oj.length) v = once(k).length ? null : Ry[j][k]; else v = oj.reduce((s, i) => s + B[i][j] * Phi[i][k], 0); if (v === null) { const ok = once(k); v = ok.reduce((s, i) => s + B[i][k] * Phi[i][j], 0); } Phi[j][k] = Phi[k][j] = v; } }
    const olc = (Sg) => { let ss = 0, n = 0, du = 0; for (let a = 0; a < p; a++) for (let c = 0; c <= a; c++) { const d = S[a][c] - Sg[a][c]; ss += d * d; n++; if (a !== c) du += d * d; }
      const L = chol(S), Ls = chol(Sg); let dg = null, chi2 = null; if (L && Ls) { const Li = ters(L), M = carp(carp(Li, Sg), Li.map((r, i) => r.map((_, j) => Li[j][i]))), e = ozdeger(M); dg = 0.5 * e.reduce((s, v) => s + Math.log(v) ** 2, 0);
        const SgI = ters(Sg); let tr = 0; for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) tr += S[a][c] * SgI[c][a]; const F = logdet(Ls) + tr - logdet(L) - p; chi2 = (N - 1) * F; }
      const F0 = L ? -logdet(L) : null, nfi = chi2 !== null && F0 > 0 ? 1 - chi2 / ((N - 1) * F0) : null; return { srmr: Math.sqrt(ss / n), duls: du, dg, chi2, nfi }; };
    return { doymus: olc(kur(Ry)), tahmin: olc(kur(Phi)), p }; }
  function chol(A) { const n = A.length, L = sifir(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (s <= 1e-12) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; } return L; }
  const logdet = (L) => 2 * L.reduce((s, r, i) => s + Math.log(r[i]), 0);
  const carp = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  function ozdeger(A0) { /* simetrik Jacobi */ const n = A0.length, A = A0.map((r) => r.slice()); for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j]; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; } } } return A.map((r, i) => r[i]); }

  function kestir(model, veri, ayar = {}) { const t0 = Date.now(), H = hazirla(model, veri, ayar), r = cekirdek(model, H.gAd, H.Z, H.N, ayar, false);
    r.fkare = ayar.fkareYok ? null : fkare(model, H, ayar, r);
    return Object.assign(r, { surum: SURUM_MOTOR, n0: H.n0, eksikYontem: H.eksikYontem, eksikSay: H.eksikSay, satirIx: H.satir, tanim: H.tanim, ms: Date.now() - t0 }); }

  /* ---------- f² (Cohen, 1988): (R²_dahil − R²_hariç) / (1 − R²_dahil); hariç model yeniden kestirilir (seminr fSquared, SmartPLS) ---------- */
  function fkare(model, H, ayar, r) { return model.yollar.map(([a, b]) => { const j = r.yapilar.indexOf(b), dahil = r.r2[j], kalan = model.yollar.filter(([x, y]) => !(x === a && y === b));
      let haric = 0; if (kalan.some(([, y]) => y === b)) { try { const r0 = cekirdek({ yapilar: model.yapilar, yollar: kalan }, H.gAd, H.Z, H.N, ayar, true); haric = r0.r2[j]; } catch { return { k: a, h: b, f2: null }; } }
      return { k: a, h: b, f2: (dahil - haric) / (1 - dahil) }; }); }

  /* ---------- bootstrap ----------
     SmartPLS'teki gibi: eksik değerler önce bütün veride doldurulur (ortalama) ya da vakalar silinir; sonra vakalar yerine koyarak çekilir,
     her örnek yeniden standartlaştırılır ve model yeniden kestirilir. İşaret düzeltmesi yok (SmartPLS 4 varsayılanı "işaret değişimi yok").
     Her örneğin tohumu (tohum, örnek no) ikilisinden türetilir: kaç Worker'a bölünürse bölünsün sonuç aynı. Rastgele sayı: mulberry32. */
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const tohumOf = (t, b) => { let h = (t * 2654435761) ^ (b * 1597334677); h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  /* istatistik anahtarı (tam örnek sonucundan): bootstrap'ta her örnek aynı sırada bir sayı dizisi üretir */
  function anahtar(r) { const K = [], J = r.yapilar.length, ad = r.yapilar;
    r.yollar.forEach((y) => K.push({ tur: 'yol', k: y.k, h: y.h, i: ad.indexOf(y.k), j: ad.indexOf(y.h) }));
    for (let i = 0; i < J; i++) for (let j = 0; j < J; j++) if (i !== j && r.etki.T[i][j] !== 0) { K.push({ tur: 'toplam', k: ad[i], h: ad[j], i, j }); if (r.etki.dolayli[i][j] !== 0) K.push({ tur: 'dolayli', k: ad[i], h: ad[j], i, j }); }
    r.etki.ozel.forEach((o) => K.push({ tur: 'ozel', yol: o.yol.map((x) => ad[x]), ix: o.yol }));
    r.blokIx.forEach((b, j) => b.forEach((p, a) => { K.push({ tur: 'yuk', k: r.gostergeler[p], h: ad[j], j, a }); K.push({ tur: 'agirlik', k: r.gostergeler[p], h: ad[j], j, a }); }));
    r.r2.forEach((v, j) => { if (v !== null) { K.push({ tur: 'r2', h: ad[j], j }); K.push({ tur: 'r2d', h: ad[j], j }); } });
    for (let i = 0; i < J; i++) for (let j = i + 1; j < J; j++) { K.push({ tur: 'htmt', k: ad[i], h: ad[j], i, j }); K.push({ tur: 'htmt2', k: ad[i], h: ad[j], i, j }); }
    for (let j = 0; j < J; j++) if (!r.nit[j].tek) for (const n of ['alfa', 'rhoA', 'rhoC', 'ave']) K.push({ tur: n, h: ad[j], j });
    return K; }
  const deger = (r, k) => { switch (k.tur) { case 'yol': return r.yol[k.i][k.j]; case 'toplam': return r.etki.T[k.i][k.j]; case 'dolayli': return r.etki.dolayli[k.i][k.j]; case 'ozel': return k.ix.slice(1).reduce((s, v, n) => s * r.yol[k.ix[n]][v], 1);
    case 'yuk': return r.yuk[k.j][k.a]; case 'agirlik': return r.W[k.j][k.a]; case 'r2': return r.r2[k.j]; case 'r2d': return r.r2d[k.j]; case 'htmt': return r.htmt[k.i][k.j]; case 'htmt2': return r.htmt2[k.i][k.j]; default: return r.nit[k.j][k.tur]; } };
  const standart = (cols) => cols.map((c) => { const m = ort(c), s = sd(c, m); return c.map((v) => (s > 0 ? (v - m) / s : 0)); });
  /* örnekler [bas, bit) → Float64Array (bit − bas) × anahtar uzunluğu; kestirilemeyen örnek NaN satırı */
  function bootParca(model, X, gAd, ayar, K, tohum, bas, bit, ilerle) { const N = X[0].length, L = K.length, out = new Float64Array((bit - bas) * L);
    for (let b = bas; b < bit; b++) { const rnd = mulberry(tohumOf(tohum, b)), ix = Array.from({ length: N }, () => Math.floor(rnd() * N)), Zs = standart(X.map((c) => ix.map((i) => c[i])));
      let r = null; try { if (Zs.every((c) => c.some((v) => v !== 0))) r = cekirdek(model, gAd, Zs, N, ayar, true); } catch { r = null; }
      for (let k = 0; k < L; k++) out[(b - bas) * L + k] = r ? deger(r, K[k]) : NaN; if (ilerle && (b - bas) % 50 === 49) ilerle(b - bas + 1); }
    return out; }
  /* jackknife (BCa ivmesi için): i. vaka çıkarılır */
  function jackParca(model, X, gAd, ayar, K, bas, bit) { const N = X[0].length, L = K.length, out = new Float64Array((bit - bas) * L);
    for (let i = bas; i < bit; i++) { const Zs = standart(X.map((c) => c.filter((_, k) => k !== i))); let r = null; try { r = cekirdek(model, gAd, Zs, N - 1, ayar, true); } catch { r = null; } for (let k = 0; k < L; k++) out[(i - bas) * L + k] = r ? deger(r, K[k]) : NaN; }
    return out; }
  /* özet: ortalama, S.S., t, p (iki yönlü, t dağılımı, sd = B − 1), yüzdelik ya da BCa güven aralığı */
  function bootOzet(K, tam, M, B, ayar = {}) { const L = K.length, alfa = ayar.alfa || 0.05, tek = ayar.yon === 'tek', jack = ayar.jack || null, Nj = jack ? jack.length / L : 0;
    return K.map((k, c) => { const v = []; for (let b = 0; b < B; b++) { const x = M[b * L + c]; if (isFinite(x)) v.push(x); } const n = v.length, th = tam[c]; if (n < 2) return Object.assign({}, k, { tam: th, n });
      const m = ort(v), s = sd(v, m), t = s > 0 ? th / s : null, df = n - 1, p = t === null ? null : tek ? 1 - tCdf(Math.abs(t), df) : 2 * (1 - tCdf(Math.abs(t), df)); v.sort((a, b) => a - b);
      const q = (pr) => { const h = (n - 1) * pr, lo = Math.floor(h); return lo + 1 < n ? v[lo] + (h - lo) * (v[lo + 1] - v[lo]) : v[n - 1]; };
      const a1 = tek ? alfa : alfa / 2; let alt = q(a1), ust = q(1 - a1), bca = null;
      if (jack) { const jv = []; for (let i = 0; i < Nj; i++) { const x = jack[i * L + c]; if (isFinite(x)) jv.push(x); } const jm = ort(jv); let s2 = 0, s3 = 0; jv.forEach((x) => { const d = jm - x; s2 += d * d; s3 += d * d * d; }); const acc = s2 > 0 ? s3 / (6 * Math.pow(s2, 1.5)) : 0;
        const az = v.filter((x) => x < th).length + 0.5 * v.filter((x) => x === th).length, z0 = qnorm(Math.min(1 - 1e-9, Math.max(1e-9, az / n))); const adj = (pa) => { const z = qnorm(pa); return pnorm(z0 + (z0 + z) / (1 - acc * (z0 + z))); };
        bca = { alt: q(adj(a1)), ust: q(adj(1 - a1)), z0, a: acc }; }
      return Object.assign({}, k, { tam: th, n, ort: m, ss: s, t, p, alt, ust, sapma: m - th, bca }); }); }

  /* ---------- blindfolding Q² (Stone-Geisser; çapraz doğrulanmış artıklık, SmartPLS'in varsayılanı) ----------
     Her içsel yapı için: göstergelerinin veri noktaları satır satır sayılır, (i·K + k) mod D = d olanlar d. turda çıkarılır ve
     ortalamayla doldurulur (standart ölçekte 0), model yeniden kestirilir; çıkarılan nokta x̂ = λ_k · Σ β Y_öncül ile tahmin edilir.
     Q² = 1 − SSE / SSO (SSO: çıkarılan noktaların ortalamadan sapma kareleri). Tahminler ilk standart ölçeğe çevrilerek karşılaştırılır. */
  function blindfold(model, veri, ayar = {}, D = 7) { const H = hazirla(model, veri, ayar), r0 = cekirdek(model, H.gAd, H.Z, H.N, ayar, true), J = r0.yapilar.length, N = H.N, out = [];
    for (let j = 0; j < J; j++) { if (r0.r2[j] === null) continue; const y = model.yapilar[j], gix = y.gostergeler.map((g) => H.gAd.indexOf(g)), Kn = gix.length; let sse = 0, sso = 0;
      for (let d = 0; d < D; d++) { const Z = H.Z.map((c) => c.slice()), cik = []; for (let i = 0; i < N; i++) for (let k = 0; k < Kn; k++) if ((i * Kn + k) % D === d) { cik.push([i, k]); Z[gix[k]][i] = 0; } if (!cik.length) continue;
        const ms = gix.map((g) => { const c = Z[g], m = ort(c), s = sd(c, m); return [m, s]; }), Zs = Z.map((c) => { const m = ort(c), s = sd(c, m); return c.map((v) => (s > 0 ? (v - m) / s : 0)); });
        let r; try { r = cekirdek(model, H.gAd, Zs, N, ayar, true); } catch { continue; } const once = []; for (let i = 0; i < J; i++) if (r.D[i][j]) once.push(i);
        const Yp = r.W.map((w, jj) => { const b = model.yapilar[jj].gostergeler.map((g) => H.gAd.indexOf(g)), v = new Array(N).fill(0); b.forEach((p, a) => { for (let n = 0; n < N; n++) v[n] += w[a] * Zs[p][n]; }); return v; });
        for (const [i, k] of cik) { const yh = once.reduce((s, a) => s + r.yol[a][j] * Yp[a][i], 0), zh = r.yuk[j][k] * yh, xh = ms[k][0] + ms[k][1] * zh, x = H.Z[gix[k]][i]; sse += (x - xh) ** 2; sso += x * x; } }
      out.push({ yapi: y.ad, sse, sso, q2: sso > 0 ? 1 - sse / sso : null, D }); }
    return out; }

  /* ---------- dağılımlar ---------- */
  const pnorm = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  function erf(x) { /* Abramowitz-Stegun 7.1.26 (|hata| < 1.5e-7) */ const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); }
  function qnorm(p) { /* Acklam, ~1e-9 */ const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) return -qnorm(1 - p); const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  function lgamma(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - (qab * x) / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d; for (let m = 1; m <= 300; m++) { const m2 = 2 * m; let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-16) break; } return h; }
  function ibeta(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b; }
  const tCdf = (t, df) => { const x = df / (df + t * t), p = 0.5 * ibeta(df / 2, 0.5, x); return t >= 0 ? 1 - p : p; };
  return { kestir, cekirdek, hazirla, korMat, regStd, vif, cozum, ters, kor, ort, sd, olcekle, nitelik, htmtHesap, etkiler, uyum, fkare, anahtar, deger, bootParca, jackParca, bootOzet, blindfold, mulberry, tohumOf, tCdf, pnorm, qnorm, ozdeger, SURUM_MOTOR };
})();
if (typeof module !== 'undefined') module.exports = PLSM;
