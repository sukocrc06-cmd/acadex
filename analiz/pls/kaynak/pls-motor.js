/* ==========================================================================
   Acadex PLS · hesap motoru (pls-motor.js), Faz 1–6 · 19–20.12.2026 (Faz 3, 4, 6 blokları aşağıda başlıklarıyla)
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
  const SURUM_MOTOR = 'pls-motor 6.0';
  /* ---------- küçük doğrusal cebir ---------- */
  const sifir = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  function cozum(A, b) { /* A x = b, kısmi pivotlu Gauss; tekilse null */ const n = A.length, M = A.map((r, i) => [...r, b[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; if (Math.abs(M[p][k]) < 1e-12) return null; [M[k], M[p]] = [M[p], M[k]]; for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; if (!f) continue; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; } } const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; } return x; }
  function ters(A) { const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; if (Math.abs(M[p][k]) < 1e-12) return null; [M[k], M[p]] = [M[p], M[k]]; const d = M[k][k]; for (let j = 0; j < 2 * n; j++) M[k][j] /= d; for (let i = 0; i < n; i++) if (i !== k && M[i][k]) { const f = M[i][k]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; } } return M.map((r) => r.slice(n)); }
  const ort = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const sd = (x, m = ort(x)) => Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1));
  const kor = (a, b) => { const n = a.length, ma = ort(a), mb = ort(b); let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; } return sa > 0 && sb > 0 ? s / Math.sqrt(sa * sb) : 0; };
  const olc0 = (y, N) => { let s = 0; for (const v of y) s += v * v; s = Math.sqrt(s / (N - 1)); return s > 0 ? y.map((v) => v / s) : y.map(() => 0); };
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
    const gAd = hamGostergeler(model), ix = gAd.map((a) => veri.ad.indexOf(a)); ix.forEach((i, k) => { if (i < 0) throw new Error(`Veride olmayan gösterge: ${gAd[k]}`); });
    const ham = ix.map((i) => veri.cols[i].map((x) => (typeof x === 'number' && isFinite(x) ? x : null))), n0 = ham[0].length, eksikSay = ham.map((c) => c.filter((x) => x === null).length);
    let satir = Array.from({ length: n0 }, (_, i) => i), X; const yontem = ayar.eksik === 'liste' ? 'liste' : 'ortalama';
    if (yontem === 'liste') { satir = satir.filter((r) => ham.every((c) => c[r] !== null)); X = ham.map((c) => satir.map((r) => c[r])); }
    else X = ham.map((c) => { const v = c.filter((x) => x !== null), m = v.length ? ort(v) : 0; return c.map((x) => (x === null ? m : x)); });
    const N = X[0].length; if (N < 3) throw new Error('Analiz için yeterli vaka yok.');
    let w = null; if (veri.agirlik) { w = satir.map((r) => veri.agirlik[r]); if (w.some((v) => !(typeof v === 'number' && isFinite(v) && v >= 0))) throw new Error('Vaka ağırlığı sütununda eksik ya da negatif değer var (WPLS ağırlıkları sıfır ya da pozitif olmalı).'); if (!w.some((v) => v > 0)) throw new Error('Bütün vaka ağırlıkları sıfır.'); }
    const mu = X.map(ort), s = X.map((c, j) => sd(c, mu[j])), sabit = gAd.filter((_, j) => !(s[j] > 0)); if (sabit.length) throw new Error(`Varyansı sıfır olan gösterge: ${sabit.join(', ')}`);
    const Z = X.map((c, j) => c.map((v) => (v - mu[j]) / s[j]));
    /* gösterge tanımlayıcıları ham (doldurulmamış) veriden: seminr desc() ile aynı tanımlar (moment çarpıklığı; basıklık = m4/m2², fazlası −3) */
    const tanim = ham.map((c, j) => { const v = c.filter((x) => x !== null).sort((a, b) => a - b), n = v.length; if (!n) return { ad: gAd[j], n: 0, eksik: c.length }; const m = ort(v); let m2 = 0, m3 = 0, m4 = 0; v.forEach((x) => { const d = x - m; m2 += d * d; m3 += d * d * d; m4 += d * d * d * d; });
      const med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; return { ad: gAd[j], n, eksik: c.length - n, ort: m, medyan: med, min: v[0], max: v[n - 1], ss: n > 1 ? Math.sqrt(m2 / (n - 1)) : null, basik: m2 > 0 ? (n * m4) / (m2 * m2) - 3 : null, carpik: m2 > 0 ? (m3 / n) / Math.pow(m2 / n, 1.5) : null, cvm: cvm(v) }; });
    return { gAd, Z, X, N, w, satir, n0, eksikSay, eksikYontem: yontem, ort: mu, ss: s, tanim }; }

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
      const Wy = W.map((w, j) => { const b = blok[j]; if (b.length === 1) return [1]; let z = new Array(N).fill(0); let bos = true; for (let i = 0; i < J; i++) if (E[j][i]) { bos = false; const y = Yp[i], c = E[j][i]; for (let k = 0; k < N; k++) z[k] += c * y[k]; } if (bos) z = Yp[j]; z = olc0(z, N);
        const cxz = b.map((p) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * z[k]; return s / (N - 1); });
        const w2 = Y[j].mod === 'B' ? cozum(Rb[j], cxz) || cxz : cxz; return ol(j, w2); });
      fark = 0; Wy.forEach((w, j) => w.forEach((v, a) => { fark = Math.max(fark, Math.abs(v - W[j][a])); })); W = Wy; if (fark < olcut) { yak = true; it++; break; } }
    const Yp = W.map((w, j) => puan(j, w)), Ry = korMat(Yp), yol = sifir(J, J), r2 = new Array(J).fill(null), r2d = new Array(J).fill(null), icVif = {};
    for (let j = 0; j < J; j++) { const once = []; for (let i = 0; i < J; i++) if (D[i][j]) once.push(i); if (!once.length) continue; const Rxx = once.map((a) => once.map((b) => Ry[a][b])), r = regStd(Rxx, once.map((a) => Ry[a][j]), N); if (!r) throw new Error(`"${yAd[j]}" öncülleri tam çoklu doğrusal; yol katsayıları kestirilemiyor.`); once.forEach((a, k) => (yol[a][j] = r.b[k])); r2[j] = r.r2; r2d[j] = r.r2d; if (!hafif) { const v = vif(Rxx); once.forEach((a, k) => (icVif[yAd[a] + '→' + yAd[j]] = v[k])); } }
    const yuk = blok.map((b, j) => b.map((p) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * Yp[j][k]; return s / (N - 1); }));
    let nit = nitelik(Y, blok, Rb, W, yuk), Rk = Ry, rho = null, uyari = [];
    /* PLSc (Dijkstra ve Henseler, 2015; seminr PLSc ile aynı): yansıtıcı (Mod A, çok göstergeli, etkileşim değil) yapılar ortak faktör sayılır;
       yapı korelasyonları rho_A ile düzeltilir, yollar ve R² düzeltilmiş korelasyonlardan, yükler w·√rho_A / wᵀw. */
    if (ayar.tutarli) { rho = Y.map((y, j) => (y.mod === 'A' && !y.etk && !y.ustIki && blok[j].length > 1 ? nit[j].rhoA : 1)); const bad = rho.map((v, j) => [v, j]).filter(([v]) => !(v > 0)); if (bad.length) throw new Error(`PLSc uygulanamaz: ${bad.map(([v, j]) => `${yAd[j]} için rho_A = ${v.toFixed(3)}`).join(', ')} (pozitif değil).`);
      Rk = Ry.map((r, i) => r.map((v, k) => (i === k ? 1 : v / Math.sqrt(rho[i] * rho[k])))); for (let j = 0; j < J; j++) { const once = []; for (let i = 0; i < J; i++) if (D[i][j]) once.push(i); if (!once.length) continue; const Rxx = once.map((a) => once.map((b) => Rk[a][b])), r = regStd(Rxx, once.map((a) => Rk[a][j]), N); if (!r) throw new Error(`PLSc: "${yAd[j]}" öncüllerinin düzeltilmiş korelasyon matrisi tekil.`); once.forEach((a, k) => (yol[a][j] = r.b[k])); r2[j] = r.r2; r2d[j] = r.r2d; if (!hafif) { const v = vif(Rxx); once.forEach((a, k) => (icVif[yAd[a] + '→' + yAd[j]] = v[k])); } }
      blok.forEach((b, j) => { if (rho[j] !== 1 || (Y[j].mod === 'A' && b.length > 1 && !Y[j].etk && !Y[j].ustIki)) { const w = W[j], ww = w.reduce((s, v) => s + v * v, 0); yuk[j] = w.map((v) => (v * Math.sqrt(rho[j])) / ww); } });
      const nit2 = nitelik(Y, blok, Rb, W, yuk); nit = nit.map((n, j) => Object.assign({}, n, { rhoC: nit2[j].rhoC, ave: nit2[j].ave }));
      if (!hafif) { yAd.forEach((a, j) => { if (r2[j] !== null && (r2[j] < 0 || r2[j] > 1)) uyari.push(`R² aralık dışında (${a} = ${r2[j].toFixed(3)})`); if (yuk[j].some((v) => Math.abs(v) > 1)) uyari.push(`standart yük 1'den büyük (${a})`); }); for (let i = 0; i < J; i++) for (let k = 0; k < i; k++) if (Math.abs(Rk[i][k]) >= 1) uyari.push(`düzeltilmiş yapı korelasyonu |r| ≥ 1 (${yAd[k]}, ${yAd[i]})`); } }
    const htmt = htmtHesap(Z, N, blok), etki = etkiler(yol, J);
    const temel = { N, sema, iter: it, yakinsadi: yak, sonFark: fark, olcut, maxIter: maxIt, yapilar: yAd, modlar: Y.map((y) => y.mod), turler: Y.map((y) => (y.etk ? 'etkilesim' : y.ustIki || y.ustYin ? 'ust' : 'yapi')), gostergeler: gAd, W, yuk, yol, D, r2, r2d, Ry: Rk, RyHam: Ry, rho, tutarli: !!ayar.tutarli, uyari, nit, htmt: htmt.h, htmt2: htmt.h2, etki, puanHam: hafif ? null : Yp };
    if (hafif) return temel;
    const disVif = blok.map((b, j) => (b.length > 1 ? vif(Rb[j]) : [null]));
    const satir = []; Y.forEach((y, j) => blok[j].forEach((p, a) => satir.push({ yapi: y.ad, gosterge: gAd[p], yuk: yuk[j][a], agirlik: W[j][a], vif: disVif[j][a], mod: y.mod })));
    const yollar = model.yollar.map(([a, b]) => ({ k: a, h: b, b: yol[yi.get(a)][yi.get(b)], vif: icVif[a + '→' + b] }));
    const capraz = gAd.map((g, p) => Yp.map((y) => { let s = 0; for (let k = 0; k < N; k++) s += Z[p][k] * y[k]; return s / (N - 1); }));
    const fl = Rk.map((r, i) => r.map((v, k) => (i === k ? (nit[i].ave === null ? null : Math.sqrt(nit[i].ave)) : v)));
    /* bilgi ölçütleri (Sharma ve ark., 2019; SmartPLS): içsel yapı başına SSE = (1 − R²)(N − 1), k = öncül sayısı + 1; BIC = N·ln(SSE/N) + k·ln N, AIC = N·ln(SSE/N) + 2k */
    const bilgi = yAd.map((a, j) => { if (r2[j] === null) return null; let k = 1; for (let i = 0; i < J; i++) if (D[i][j]) k++; const L = N * Math.log(((1 - r2[j]) * (N - 1)) / N); return { yapi: a, bic: L + k * Math.log(N), aic: L + 2 * k, k }; }).filter(Boolean);
    return Object.assign(temel, { blok: blok.map((b) => b.map((p) => gAd[p])), blokIx: blok, satir, yollar, puan: Yp, capraz, fl, bilgi, uyum: uyum(Z, N, blok, Y, yuk, Rk, D, r2) }); }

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
    const Sd = kur(Ry), St = kur(Phi); return { doymus: olc(Sd), tahmin: olc(St), p, ix, Sd, St }; }
  function chol(A) { const n = A.length, L = sifir(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (s <= 1e-12) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; } return L; }
  const logdet = (L) => 2 * L.reduce((s, r, i) => s + Math.log(r[i]), 0);
  const carp = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  function ozdeger(A0) { /* simetrik Jacobi */ const n = A0.length, A = A0.map((r) => r.slice()); for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j]; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; } } } return A.map((r, i) => r[i]); }

  /* ---------- genişletilmiş model: düzenleyici (etkileşim) ve üst düzey yapılar ----------
     model.yapilar'da iki özel tür:
       { ad, tur: 'etkilesim', x, m, yontem: 'iki' | 'carpim' | 'dik' }   (x === m: karesel, doğrusal olmayan etki)
       { ad, tur: 'ust', altlar: [yapı adı], mod: 'A' | 'B', yontem: 'iki' | 'yinelenen' }
     Göstergeleri veride yoktur; tamKestir her çağrıda (bootstrap örneklerinde de) ham sütunlardan üretir.
     İki aşamalı üst düzey yapı (Becker ve ark., 2012; seminr two_stage): 1. aşamada üst yapının yolları alt yapılara açılır, alt yapı puanları
     2. aşamada üst yapının göstergesi olur. Yinelenen gösterge: üst yapı alt yapıların bütün göstergelerini taşır; yansıtıcıda üst → alt, biçimlendiricide alt → üst yolu eklenir.
     Etkileşim (Becker, Ringle ve Sarstedt, 2018): iki aşamalı (1. aşama ana etkiler modeli; puanların çarpımı tek gösterge), çarpım göstergesi
     (standartlaştırılmış göstergelerin bütün ikili çarpımları), dik (çarpımlar x ve m göstergelerine regresyonun artıkları). */
  const ozelMi = (y) => y.tur === 'etkilesim' || y.tur === 'ust';
  const wsd = (c, w) => { if (!w) return sd(c); const W = w.reduce((a, b) => a + b, 0), m = c.reduce((a, v, i) => a + w[i] * v, 0) / W; return Math.sqrt(c.reduce((a, v, i) => a + w[i] * (v - m) ** 2, 0) / W); };
  function hamGostergeler(model) { const g = new Set(); for (const y of model.yapilar) if (!ozelMi(y)) y.gostergeler.forEach((x) => g.add(x)); return [...g]; }
  const standart = (cols, w) => cols.map((c) => { if (!w) { const m = ort(c), s = sd(c, m); return c.map((v) => (s > 0 ? (v - m) / s : 0)); }
    const W = w.reduce((a, b) => a + b, 0), n = c.length, m = c.reduce((a, v, i) => a + w[i] * v, 0) / W, s2 = c.reduce((a, v, i) => a + w[i] * (v - m) ** 2, 0) / W, s = Math.sqrt(s2);
    return c.map((v, i) => (s > 0 ? Math.sqrt((w[i] * (n - 1)) / W) * ((v - m) / s) : 0)); });
  function ozelYok(model, ne) { if (model.yapilar.some(ozelMi)) throw new Error(`${ne} düzenleyici etkili ya da üst düzey yapılı modelde henüz yapılamıyor; bu yapıları çıkarıp deneyin.`); }
  function tamKestir(model, gAd, X, w, ayar, hafif) { let Y = model.yapilar.map((y) => Object.assign({}, y)), yol = model.yollar.map((p) => p.slice()), G = gAd.slice(), XX = X.slice(), asama1 = null; const N = X[0].length;
    const ekle = (ad, sut) => { let a = ad, i = 2; while (G.includes(a)) a = ad + '_' + i++; G.push(a); XX.push(sut); return a; };
    const yapiAd = new Set(Y.map((y) => y.ad));
    /* 1) üst düzey yapılar */
    const ustler = Y.filter((y) => y.tur === 'ust'); if (ustler.length) {
      for (const u of ustler) { if (!u.altlar || u.altlar.length < 2) throw new Error(`Üst düzey yapı "${u.ad}" en az iki alt yapı ister.`); u.altlar.forEach((a) => { if (!yapiAd.has(a)) throw new Error(`"${u.ad}" alt yapısı tanımlı değil: ${a}`); }); }
      const yin = ustler.filter((u) => u.yontem === 'yinelenen'), iki = ustler.filter((u) => u.yontem !== 'yinelenen');
      for (const u of yin) { const gg = new Set(); u.altlar.forEach((a) => Y.find((y) => y.ad === a).gostergeler.forEach((g) => gg.add(g))); Object.assign(u, { tur: undefined, ustYin: true, gostergeler: [...gg] }); u.altlar.forEach((a) => yol.push(u.mod === 'B' ? [a, u.ad] : [u.ad, a])); }
      if (iki.length) { const ikiAd = new Set(iki.map((u) => u.ad)); let y1 = [];
        for (const [k, h] of yol) { const ku = iki.find((u) => u.ad === k), hu = iki.find((u) => u.ad === h); if (Y.find((y) => y.ad === k).tur === 'etkilesim' || Y.find((y) => y.ad === h).tur === 'etkilesim') continue; const ks = ku ? ku.altlar : [k], hs = hu ? hu.altlar : [h]; ks.forEach((a) => hs.forEach((b) => { if (a !== b && !y1.some(([x, z]) => x === a && z === b)) y1.push([a, b]); })); }
        const m1 = { yapilar: Y.filter((y) => !ikiAd.has(y.ad) && y.tur !== 'etkilesim' && !y.ustIki), yollar: y1 }, Z1 = standart(XX, w), r1 = cekirdek(m1, G, Z1, N, ayar, hafif); asama1 = r1;
        const kullan = new Set(yol.flat()); for (const u of iki) { const sut = u.altlar.map((a) => { const j = r1.yapilar.indexOf(a), p = (r1.puan || puanlar(r1, m1, G, Z1))[j]; return ekle(a, p.slice()); }); Object.assign(u, { tur: undefined, ustIki: true, gostergeler: sut }); }
        const altSadece = new Set(iki.flatMap((u) => u.altlar).filter((a) => !kullan.has(a))); Y = Y.filter((y) => !altSadece.has(y.ad)); } }
    /* 2) etkileşimler */
    const etk = Y.filter((y) => y.tur === 'etkilesim'); if (etk.length) { const etkAd = new Set(etk.map((e) => e.ad)); let Zs = null, r1 = null, m1 = null;
      for (const e of etk) { const X1 = Y.find((y) => y.ad === e.x), M1 = Y.find((y) => y.ad === e.m); if (!X1 || !M1) throw new Error(`Etkileşim "${e.ad}": ${!X1 ? e.x : e.m} yapısı yok.`); if (X1.tur === 'etkilesim' || M1.tur === 'etkilesim') throw new Error('Etkileşimin etkileşimi desteklenmiyor.');
        const gix = (y) => y.gostergeler.map((g) => G.indexOf(g));
        if ((e.yontem || 'iki') === 'iki') { if (!r1) { m1 = { yapilar: Y.filter((y) => !etkAd.has(y.ad)), yollar: yol.filter(([a, b]) => !etkAd.has(a) && !etkAd.has(b)) }; Zs = standart(XX, w); r1 = cekirdek(m1, G, Zs, N, ayar, true); }
          const P = puanlar(r1, m1, G, Zs), px = P[m1.yapilar.findIndex((y) => y.ad === e.x)], pm = P[m1.yapilar.findIndex((y) => y.ad === e.m)];
          const pr = px.map((v, i) => v * pm[i]); Object.assign(e, { tur: undefined, etk: true, etkIki: true, olcek: wsd(pr, w), mod: 'A', gostergeler: [ekle('[' + e.ad + ']', pr)] }); }
        else { const Zg = standart(XX, w), xs = gix(X1), ms = gix(M1), cift = []; xs.forEach((a, i) => ms.forEach((b, k) => { if (e.x === e.m && k < i) return; cift.push([a, b]); }));
          let cols = cift.map(([a, b]) => Zg[a].map((v, i) => v * Zg[b][i]));
          if (e.yontem === 'dik') { const P = [...new Set([...xs, ...ms])], A = P.map((p) => Zg[p]); cols = cols.map((y) => { const k = A.length, XtX = A.map((u) => A.map((v) => u.reduce((s, x, i) => s + x * v[i], 0))), Xty = A.map((u) => u.reduce((s, x, i) => s + x * y[i], 0)), my = ort(y), b = cozum(XtX, Xty) || new Array(k).fill(0); return y.map((v, i) => v - my - A.reduce((s, u, j) => s + b[j] * u[i], 0)); }); }
          Object.assign(e, { tur: undefined, etk: true, mod: 'A', gostergeler: cift.map(([a, b], i) => ekle(G[a] + '×' + G[b], cols[i])) }); } } }
    const Z = standart(XX, w), r = cekirdek({ yapilar: Y, yollar: yol }, G, Z, N, ayar, hafif);
    /* SmartPLS 4 iki aşamalı etkileşimde etkileşim terimini yeniden standartlaştırmaz (basit eğim analizi ancak böyle anlamlı): β_etk = β_std / s.s.(X·M).
       Öteki katsayılar, R², f² değişmez (bir yordayıcının ölçeği yalnız kendi katsayısını etkiler). */
    const olc = Y.map((y) => (y.etkIki ? y.olcek : null)); if (olc.some((v) => v)) { const J = r.yapilar.length; olc.forEach((s, j) => { if (!s) return; for (let k = 0; k < J; k++) if (r.yol[j][k]) r.yol[j][k] /= s; }); r.etki = etkiler(r.yol, J); if (r.yollar) r.yollar.forEach((p) => { p.b = r.yol[r.yapilar.indexOf(p.k)][r.yapilar.indexOf(p.h)]; }); r.etkOlcek = Object.fromEntries(Y.filter((y) => y.etkIki).map((y) => [y.ad, y.olcek])); }
    if (!hafif) { if (asama1) r.asama1 = asama1; if (w) { const W = w.reduce((a, b) => a + b, 0), f = w.map((v) => Math.sqrt((v * (N - 1)) / W)); r.puan = r.puan.map((c) => c.map((v, i) => (f[i] > 0 ? v / f[i] : 0))); } }
    return r; }
  /* yapı puanları (hafif sonuçta saklanmaz): Z · w */
  function puanlar(r, model, G, Z) { return model.yapilar.map((y, j) => { const N = Z[0].length, v = new Array(N).fill(0); y.gostergeler.forEach((g, a) => { const z = Z[G.indexOf(g)], c = r.W[j][a]; for (let k = 0; k < N; k++) v[k] += c * z[k]; }); return v; }); }

  function kestir(model, veri, ayar = {}) { const t0 = Date.now(), H = hazirla(model, veri, ayar), r = tamKestir(model, H.gAd, H.X, H.w, ayar, false);
    r.fkare = ayar.fkareYok ? null : fkare(model, H, ayar, r);
    return Object.assign(r, { surum: SURUM_MOTOR, n0: H.n0, eksikYontem: H.eksikYontem, eksikSay: H.eksikSay, satirIx: H.satir, tanim: H.tanim, agirlikli: !!H.w, ms: Date.now() - t0 }); }

  /* ---------- f² (Cohen, 1988): (R²_dahil − R²_hariç) / (1 − R²_dahil); hariç model yeniden kestirilir (seminr fSquared, SmartPLS) ---------- */
  function fkare(model, H, ayar, r) { return model.yollar.map(([a, b]) => { const j = r.yapilar.indexOf(b), dahil = r.r2[j], kalan = model.yollar.filter(([x, y]) => !(x === a && y === b));
      let haric = 0; if (kalan.some(([, y]) => y === b)) { try { const r0 = tamKestir({ yapilar: model.yapilar, yollar: kalan }, H.gAd, H.X, H.w, ayar, true); haric = r0.r2[r0.yapilar.indexOf(b)]; } catch { return { k: a, h: b, f2: null }; } }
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
  /* örnekler [bas, bit) → Float64Array (bit − bas) × anahtar uzunluğu; kestirilemeyen örnek NaN satırı */
  function bootParca(model, X, gAd, ayar, K, tohum, bas, bit, ilerle, w) { const N = X[0].length, L = K.length, out = new Float64Array((bit - bas) * L);
    for (let b = bas; b < bit; b++) { const rnd = mulberry(tohumOf(tohum, b)), ix = Array.from({ length: N }, () => Math.floor(rnd() * N)), Xs = X.map((c) => ix.map((i) => c[i]));
      let r = null; try { if (Xs.every((c) => c.some((v) => v !== c[0]))) r = tamKestir(model, gAd, Xs, w ? ix.map((i) => w[i]) : null, ayar, true); } catch { r = null; }
      for (let k = 0; k < L; k++) out[(b - bas) * L + k] = r ? deger(r, K[k]) : NaN; if (ilerle && (b - bas) % 50 === 49) ilerle(b - bas + 1); }
    return out; }
  /* jackknife (BCa ivmesi için): i. vaka çıkarılır */
  function jackParca(model, X, gAd, ayar, K, bas, bit, w) { const N = X[0].length, L = K.length, out = new Float64Array((bit - bas) * L);
    for (let i = bas; i < bit; i++) { const Xs = X.map((c) => c.filter((_, k) => k !== i)); let r = null; try { r = tamKestir(model, gAd, Xs, w ? w.filter((_, k) => k !== i) : null, ayar, true); } catch { r = null; } for (let k = 0; k < L; k++) out[(i - bas) * L + k] = r ? deger(r, K[k]) : NaN; }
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
  function blindfold(model, veri, ayar = {}, D = 7) { ozelYok(model, 'Blindfolding'); if (ayar.tutarli) throw new Error('Blindfolding PLSc ile yapılamıyor (SmartPLS de yalnız PLS-SEM için verir).'); const H = hazirla(model, veri, ayar); if (H.w) throw new Error('Blindfolding ağırlıklı (WPLS) modelde yapılamıyor.'); const r0 = cekirdek(model, H.gAd, H.Z, H.N, ayar, true), J = r0.yapilar.length, N = H.N, out = [];
    for (let j = 0; j < J; j++) { if (r0.r2[j] === null) continue; const y = model.yapilar[j], gix = y.gostergeler.map((g) => H.gAd.indexOf(g)), Kn = gix.length; let sse = 0, sso = 0;
      for (let d = 0; d < D; d++) { const Z = H.Z.map((c) => c.slice()), cik = []; for (let i = 0; i < N; i++) for (let k = 0; k < Kn; k++) if ((i * Kn + k) % D === d) { cik.push([i, k]); Z[gix[k]][i] = 0; } if (!cik.length) continue;
        const ms = gix.map((g) => { const c = Z[g], m = ort(c), s = sd(c, m); return [m, s]; }), Zs = Z.map((c) => { const m = ort(c), s = sd(c, m); return c.map((v) => (s > 0 ? (v - m) / s : 0)); });
        let r; try { r = cekirdek(model, H.gAd, Zs, N, ayar, true); } catch { continue; } const once = []; for (let i = 0; i < J; i++) if (r.D[i][j]) once.push(i);
        const Yp = r.W.map((w, jj) => { const b = model.yapilar[jj].gostergeler.map((g) => H.gAd.indexOf(g)), v = new Array(N).fill(0); b.forEach((p, a) => { for (let n = 0; n < N; n++) v[n] += w[a] * Zs[p][n]; }); return v; });
        for (const [i, k] of cik) { const yh = once.reduce((s, a) => s + r.yol[a][j] * Yp[a][i], 0), zh = r.yuk[j][k] * yh, xh = ms[k][0] + ms[k][1] * zh, x = H.Z[gix[k]][i]; sse += (x - xh) ** 2; sso += x * x; } }
      out.push({ yapi: y.ad, sse, sso, q2: sso > 0 ? 1 - sse / sso : null, D }); }
    return out; }

  /* ---------- PLSpredict (Shmueli ve ark., 2016, 2019) ve CVPAT (Liengaard ve ark., 2021) ----------
     k katlı çapraz doğrulama (k = 'loo': birini dışarıda bırak), r tekrar. Her katta model eğitim verisinde kestirilir; test verisi eğitimin
     ortalama/S.S.'siyle standartlaştırılır; yapı puanları dış ağırlıklarla, içsel yapılar EA (en erken öncüller, SmartPLS) ya da DA (doğrudan
     öncüller) kuralıyla yol katsayılarından tahmin edilir; içsel gösterge tahmini = yük × tahmin edilen puan, eğitim ölçeğine geri çevrilir.
     LM kıyası: her içsel gösterge, EA'da dışsal yapıların, DA'da doğrudan öncüllerin bütün göstergelerine EKK (sabitli) regresyon.
     Tekrarlarda tahminler ortalanır (seminr predict_pls). Q²predict = 1 − Σ(y − ŷ)² / Σ(y − ȳ_eğitim)².
     CVPAT: gözlem başına kayıp = içsel göstergelerin kare hatalarının ortalaması; D_i = L_kıyas − L_PLS; t = ort(D) / (s.s.(D)/√N), sd = N − 1.
     seminr'in birini dışarıda bırak (LOOCV) beklentileriyle (predict_pls_DA/EA) aynı. */
  function plsPredict(model, veri, ayar = {}, sec = {}) { ozelYok(model, 'PLSpredict'); if (ayar.tutarli) throw new Error('PLSpredict bu sürümde PLSc ile yapılamıyor; PLS-SEM ile çalıştırın.');
    const H = hazirla(model, veri, ayar); if (H.w) throw new Error('PLSpredict ağırlıklı (WPLS) modelde yapılamıyor.'); const X = H.X, G = H.gAd, N = H.N, Y = model.yapilar, J = Y.length, yi = new Map(Y.map((y, i) => [y.ad, i]));
    const D = sifir(J, J); model.yollar.forEach(([a, b]) => (D[yi.get(a)][yi.get(b)] = 1)); const once = (j) => { const o = []; for (let i = 0; i < J; i++) if (D[i][j]) o.push(i); return o; };
    const endo = Y.map((_, j) => j).filter((j) => once(j).length), exo = Y.map((_, j) => j).filter((j) => !once(j).length); if (!endo.length) throw new Error('PLSpredict için en az bir içsel yapı gerekir.');
    const teknik = sec.teknik === 'DA' ? 'DA' : 'EA', loo = sec.k === 'loo', k = loo ? N : Math.max(2, Math.min(N, sec.k || 10)), tekrar = loo ? 1 : Math.max(1, sec.tekrar || 10), tohum = sec.tohum || 1;
    const hedef = endo.flatMap((j) => Y[j].gostergeler.map((g) => ({ g, j, p: G.indexOf(g) }))), T = hedef.length;
    const sira = []; const s = (j, z = 0) => { if (sira.includes(j) || z > 60) return; once(j).forEach((i) => s(i, z + 1)); sira.push(j); }; for (let j = 0; j < J; j++) s(j);
    const lmX = (j) => [...new Set((teknik === 'EA' ? exo : once(j)).flatMap((i) => Y[i].gostergeler.map((g) => G.indexOf(g))))];
    const top = () => Array.from({ length: T }, () => new Float64Array(N)), oPls = top(), oLm = top(), oNaif = top(), iPls = top(), iLm = top(), iSay = new Float64Array(N);
    for (let t = 0; t < tekrar; t++) { const rnd = mulberry(tohumOf(tohum, 100000 + t)), ord = Array.from({ length: N }, (_, i) => i); if (!loo) for (let i = N - 1; i > 0; i--) { const q = Math.floor(rnd() * (i + 1)); [ord[i], ord[q]] = [ord[q], ord[i]]; }
      const kat = new Int32Array(N); ord.forEach((row, pos) => (kat[row] = loo ? pos : Math.min(k - 1, Math.floor((pos * k) / N))));
      for (let f = 0; f < k; f++) { const te = [], tr = []; for (let i = 0; i < N; i++) (kat[i] === f ? te : tr).push(i); if (!te.length) continue;
        const Xtr = X.map((c) => tr.map((i) => c[i])), mu = Xtr.map(ort), sg = Xtr.map((c, p) => sd(c, mu[p])); if (sg.some((v) => !(v > 0))) throw new Error('Bir eğitim katında göstergenin varyansı sıfır; kat sayısını azaltın.');
        const Ztr = Xtr.map((c, p) => c.map((v) => (v - mu[p]) / sg[p])), r = cekirdek(model, G, Ztr, tr.length, ayar, true);
        const tahmin = (rows) => { const sk = Y.map((y, j) => rows.map((i) => y.gostergeler.reduce((a, g, q) => { const p = G.indexOf(g); return a + r.W[j][q] * ((X[p][i] - mu[p]) / sg[p]); }, 0)));
          const tk = sk.map((c) => c.slice()); if (teknik === 'EA') { for (const j of sira) if (once(j).length) tk[j] = rows.map((_, n) => once(j).reduce((a, i) => a + r.yol[i][j] * tk[i][n], 0)); } else for (const j of endo) tk[j] = rows.map((_, n) => once(j).reduce((a, i) => a + r.yol[i][j] * sk[i][n], 0));
          return hedef.map((h) => { const q = Y[h.j].gostergeler.indexOf(h.g); return rows.map((_, n) => mu[h.p] + sg[h.p] * r.yuk[h.j][q] * tk[h.j][n]); }); };
        const pT = tahmin(te), pI = tahmin(tr);
        /* LM */ const lm = new Map(); for (const j of endo) { const ps = lmX(j), A = (rows) => rows.map((i) => [1, ...ps.map((p) => X[p][i])]), At = A(tr), XtX = At[0].map((_, a) => At[0].map((_, b) => At.reduce((s2, row) => s2 + row[a] * row[b], 0)));
          Y[j].gostergeler.forEach((g) => { const p = G.indexOf(g), Xty = At[0].map((_, a) => At.reduce((s2, row, n) => s2 + row[a] * X[p][tr[n]], 0)), b = cozum(XtX, Xty) || At[0].map(() => 0), f2 = (rows) => A(rows).map((row) => row.reduce((s2, v, a) => s2 + v * b[a], 0)); lm.set(g, { te: f2(te), tr: f2(tr) }); }); }
        hedef.forEach((h, q) => { te.forEach((i, n) => { oPls[q][i] += pT[q][n] / tekrar; oLm[q][i] += lm.get(h.g).te[n] / tekrar; oNaif[q][i] += mu[h.p] / tekrar; }); tr.forEach((i, n) => { iPls[q][i] += pI[q][n]; iLm[q][i] += lm.get(h.g).tr[n]; }); });
        tr.forEach((i) => (iSay[i] += 1 / T * T)); } }
    const olc = (e) => ({ rmse: Math.sqrt(e.reduce((a, v) => a + v * v, 0) / e.length), mae: e.reduce((a, v) => a + Math.abs(v), 0) / e.length });
    const gosterge = hedef.map((h, q) => { const y = X[h.p], ePls = y.map((v, i) => v - oPls[q][i]), eLm = y.map((v, i) => v - oLm[q][i]), eN = y.map((v, i) => v - oNaif[q][i]), iP = y.map((v, i) => v - iPls[q][i] / iSay[i]), iL = y.map((v, i) => v - iLm[q][i] / iSay[i]);
      const sse = ePls.reduce((a, v) => a + v * v, 0), ssn = eN.reduce((a, v) => a + v * v, 0); return { gosterge: h.g, yapi: Y[h.j].ad, q2: 1 - sse / ssn, pls: olc(ePls), lm: olc(eLm), plsIc: olc(iP), lmIc: olc(iL), _e: { pls: ePls, lm: eLm, naif: eN } }; });
    /* CVPAT */ const testEt = (ids, kar) => { const Dv = Array.from({ length: N }, (_, i) => ids.reduce((a, q) => a + gosterge[q]._e[kar][i] ** 2 - gosterge[q]._e.pls[i] ** 2, 0) / ids.length), m = ort(Dv), s2 = sd(Dv, m), t = s2 > 0 ? m / (s2 / Math.sqrt(N)) : null; return { fark: m, t, p: t === null ? null : 2 * (1 - tCdf(Math.abs(t), N - 1)), pTek: t === null ? null : 1 - tCdf(t, N - 1) }; };
    const tumu = gosterge.map((_, q) => q), cvpat = { genel: { ia: testEt(tumu, 'naif'), lm: testEt(tumu, 'lm') }, yapi: endo.map((j) => { const ids = tumu.filter((q) => hedef[q].j === j); return { yapi: Y[j].ad, ia: testEt(ids, 'naif'), lm: testEt(ids, 'lm') }; }) };
    gosterge.forEach((x) => delete x._e); return { teknik, k: loo ? 'loo' : k, tekrar, tohum, N, gosterge, cvpat }; }


  /* ---------- uyumun bootstrap testi (Dijkstra ve Henseler, 2015; Bollen-Stine dönüşümü) ----------
     Veri Z* = Z·S^(−1/2)·Σ̂^(1/2) ile modelin ima ettiği korelasyona (Σ̂: doymus = Sd, kestirilen = St) taşınır; bu "model doğru" evreninde
     bootstrap örnekleri çekilir, her örnekte model yeniden kestirilir ve SRMR, d_ULS, d_G hesaplanır. HI95/HI99: dağılımın %95/%99'luk değeri.
     Özgün değer HI95'ten küçükse model veriyle uyumlu (5% düzeyinde) sayılır. */
  function simKok(A, us) { const e = ozvek(A); if (e.deger.some((v) => v <= 1e-10)) return null; const n = A.length; return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => e.vek.reduce((s, v, k) => s + v[i] * Math.pow(e.deger[k], us) * v[j], 0))); }
  function uyumBoot(model, veri, ayar = {}, sec = {}) { ozelYok(model, 'Uyum bootstrap testi'); const H = hazirla(model, veri, ayar), r0 = tamKestir(model, H.gAd, H.X, H.w, ayar, false), u = r0.uyum; if (!u) throw new Error('Uyum hesaplanamadı.');
    const tur = sec.tur === 'doymus' ? 'doymus' : 'tahmin', Sg = tur === 'doymus' ? u.Sd : u.St, ix = u.ix, N = H.N, Zs = standart(ix.map((g) => H.X[g])), S = korMat(Zs), Si = simKok(S, -0.5), Sk = simKok(Sg, 0.5);
    if (!Si || !Sk) throw new Error('Modelin ima ettiği korelasyon matrisi pozitif tanımlı değil; bootstrap uyum testi yapılamaz.');
    const T = carp(Si, Sk), Xt = H.X.map((c) => c.slice()); ix.forEach((g, a) => { const yeni = new Array(N); for (let n = 0; n < N; n++) { let v = 0; for (let k = 0; k < ix.length; k++) v += Zs[k][n] * T[k][a]; yeni[n] = v; } Xt[g] = yeni; });
    const B = sec.B || 1000, bas = sec.bas || 0, bit = sec.bit === undefined ? B : sec.bit, out = [];
    for (let b = bas; b < bit; b++) { const rnd = mulberry(tohumOf(sec.tohum || 1, 800000 + b)), sat = Array.from({ length: N }, () => Math.floor(rnd() * N)); let v = [NaN, NaN, NaN];
      try { const rb = tamKestir(model, H.gAd, Xt.map((c) => sat.map((i) => c[i])), H.w ? sat.map((i) => H.w[i]) : null, ayar, false), q = rb.uyum && rb.uyum[tur]; if (q) v = [q.srmr, q.duls, q.dg === null ? NaN : q.dg]; } catch { /* tekil örneklem */ }
      out.push(v); if (sec.ilerle && (b - bas) % 10 === 9) sec.ilerle(b - bas + 1); }
    return { tur, ozgun: u[tur], ornek: out, B, tohum: sec.tohum || 1, donusumKor: korMat(standart(ix.map((g) => Xt[g]))), Sg }; }
  function uyumBootOzet(parcalar) { const tum = parcalar.flatMap((p) => p.ornek), q = (k, pr) => { const v = tum.map((r) => r[k]).filter((x) => isFinite(x)).sort((a, b) => a - b); if (!v.length) return null; const h = (v.length - 1) * pr, lo = Math.floor(h); return lo + 1 < v.length ? v[lo] + (h - lo) * (v[lo + 1] - v[lo]) : v[lo]; };
    const o = parcalar[0].ozgun, ad = ['srmr', 'duls', 'dg']; return { tur: parcalar[0].tur, B: tum.length, gecerli: tum.filter((r) => isFinite(r[0])).length, olcut: ad.map((a, k) => ({ ad: a, ozgun: o[a], hi95: q(k, 0.95), hi99: q(k, 0.99), uyumlu95: o[a] !== null && q(k, 0.95) !== null ? o[a] <= q(k, 0.95) : null })) }; }
  /* =====================================================================
     FAZ 4 · heterojenlik, segmentasyon, IPMA/NCA, içsellik, doğrulama, PCA
     ===================================================================== */

  /* ---------- gruplar: grup başına kestirim ---------- */
  const altKume = (X, ix) => X.map((c) => ix.map((i) => c[i]));
  function grupKestir(model, X, gAd, w, ayar, ix) { return tamKestir(model, gAd, altKume(X, ix), w ? ix.map((i) => w[i]) : null, ayar, false); }

  /* ---------- çok gruplu analiz (MGA) ----------
     Bootstrap: her grup kendi içinde bootstrap edilir (bootParca, aynı istatistik anahtarı). Üç test (SmartPLS 4 ile aynı adlar):
       PLS-MGA (Henseler, Ringle ve Sinkovics, 2009; seminr pls_mga_p): p = 1 − (1/B²) Σ_i Σ_j Θ(2·ort₁ − θ₁ᵢ − 2·ort₂ + θ₂ⱼ), tek yönlü (G1 > G2); iki yönlü = 2·min(p, 1 − p).
       Parametrik (Keil ve ark., 2000): t = (θ₁ − θ₂) / [√(((n₁−1)²/(n₁+n₂−2))·se₁² + ((n₂−1)²/(n₁+n₂−2))·se₂²) · √(1/n₁ + 1/n₂)], sd = n₁ + n₂ − 2.
       Welch-Satterthwaite: t = (θ₁ − θ₂) / √(((n₁−1)/n₁)·se₁² + ((n₂−1)/n₂)·se₂²), sd = (…)² / (((n₁−1)/n₁²)·se₁⁴ + ((n₂−1)/n₂²)·se₂⁴) − 2.
     Permütasyon (Chin ve Dibbern, 2010): grup etiketleri karıştırılır, iki grup yeniden kestirilir; p = (#|fark*| ≥ |fark| + 1)/(P + 1) değil,
     SmartPLS gibi #|fark*| ≥ |fark| / P (iki yönlü). Aynı permütasyonlar MICOM'un 2. ve 3. adımında da kullanılır. */
  function mgaHenseler(b1, b2, m1, m2) { const s2 = Float64Array.from(b2).sort(), J1 = b1.length, J2 = s2.length, d = 2 * (m2 - m1); let say = 0;
    for (const x of b1) { const esik = x + d; let lo = 0, hi = J2; while (lo < hi) { const mid = (lo + hi) >> 1; if (s2[mid] > esik) hi = mid; else lo = mid + 1; } say += J2 - lo; }
    return 1 - say / (J1 * J2); }
  function mgaOzet(K, r1, r2, n1, n2, M1, M2, B1, B2, P) { const L = K.length, sut = (M, B, c) => { const v = []; for (let b = 0; b < B; b++) { const x = M[b * L + c]; if (isFinite(x)) v.push(x); } return v; };
    return K.map((k, c) => { const t1 = deger(r1, k), t2 = deger(r2, k), v1 = sut(M1, B1, c), v2 = sut(M2, B2, c), m1 = ort(v1), m2 = ort(v2), s1 = sd(v1, m1), s2 = sd(v2, m2), fark = t1 - t2;
      const pH = v1.length > 1 && v2.length > 1 ? mgaHenseler(v1, v2, m1, m2) : null, df = n1 + n2 - 2;
      const sp = Math.sqrt(((n1 - 1) ** 2 / df) * s1 * s1 + ((n2 - 1) ** 2 / df) * s2 * s2) * Math.sqrt(1 / n1 + 1 / n2), tP = sp > 0 ? fark / sp : null;
      const a = ((n1 - 1) / n1) * s1 * s1, b = ((n2 - 1) / n2) * s2 * s2, tW = a + b > 0 ? fark / Math.sqrt(a + b) : null, dfW = (a + b) ** 2 / (((n1 - 1) / (n1 * n1)) * s1 ** 4 + ((n2 - 1) / (n2 * n2)) * s2 ** 4) - 2;
      let pPerm = null; if (P) { const v = []; for (let p = 0; p < P.n; p++) { const x = P.M[p * P.L + c]; if (isFinite(x)) v.push(x); } if (v.length) pPerm = v.filter((x) => Math.abs(x) >= Math.abs(fark)).length / v.length; }
      return Object.assign({}, k, { t1, t2, fark, se1: s1, se2: s2, m1, m2, pHtek: pH, pH: pH === null ? null : 2 * Math.min(pH, 1 - pH), tP, pP: tP === null ? null : 2 * (1 - tCdf(Math.abs(tP), df)), tW, dfW, pW: tW === null ? null : 2 * (1 - tCdf(Math.abs(tW), Math.max(1, dfW))), pPerm }); }); }

  /* ---------- MICOM (Henseler, Ringle ve Sarstedt, 2016) ----------
     2. adım (bileşimsel değişmezlik): c = cor(Zₕ·w₁, Zₕ·w₂); Zₕ havuz verisinin standartlaştırılmışı, w₁ ve w₂ grup ağırlıkları. c'nin permütasyon dağılımının %5'lik
     değeri aşılıyorsa (p = P(c* ≤ c) > .05) değişmez. 3. adım: havuz modelinin ağırlıklarıyla bileşik puanlar; grup ortalama farkı ve log varyans oranı
     permütasyon %95 aralığının içindeyse eşit. Yalnız gösterge ölçümlü (özel olmayan) yapılar. */
  function micomKur(model, X, gAd, w, ayar) { const Zh = standart(X, w), r = tamKestir(model, gAd, X, w, ayar, true), Y = model.yapilar, ix = [];
    Y.forEach((y, j) => { if (!y.tur) ix.push(j); }); const puanH = ix.map((j) => { const N = X[0].length, v = new Array(N).fill(0); Y[j].gostergeler.forEach((g, a) => { const z = Zh[gAd.indexOf(g)]; for (let k = 0; k < N; k++) v[k] += r.W[j][a] * z[k]; }); return v; });
    return { Zh, ix, puanH }; }
  function micomC(model, gAd, Zh, ix, r1, r2) { return ix.map((j) => { const y = model.yapilar[j], N = Zh[0].length, p1 = new Array(N).fill(0), p2 = new Array(N).fill(0); y.gostergeler.forEach((g, a) => { const z = Zh[gAd.indexOf(g)]; for (let k = 0; k < N; k++) { p1[k] += r1.W[j][a] * z[k]; p2[k] += r2.W[j][a] * z[k]; } }); return kor(p1, p2); }); }
  function micomMV(puanH, g) { return puanH.map((v) => { const a = [], b = []; v.forEach((x, i) => (g[i] ? a : b).push(x)); const ma = ort(a), mb = ort(b), va = sd(a, ma) ** 2, vb = sd(b, mb) ** 2; return [ma - mb, Math.log(va) - Math.log(vb)]; }); }
  /* permütasyon parçası: her permütasyon için [K farkları (L), MICOM c (Jn), ortalama farkı (Jn), log varyans oranı (Jn)] */
  function permParca(model, X, gAd, ayar, K, grup, tohum, bas, bit, w, ilerle) { const N = X[0].length, L = K.length, mi = micomKur(model, X, gAd, w, ayar), Jn = mi.ix.length, S = L + 3 * Jn, out = new Float64Array((bit - bas) * S);
    for (let p = bas; p < bit; p++) { const rnd = mulberry(tohumOf(tohum, 700000 + p)), g = grup.slice(); for (let i = N - 1; i > 0; i--) { const q = Math.floor(rnd() * (i + 1)); [g[i], g[q]] = [g[q], g[i]]; }
      const i1 = [], i2 = []; g.forEach((v, i) => (v ? i1 : i2).push(i)); let r1 = null, r2 = null; try { r1 = tamKestir(model, gAd, altKume(X, i1), w ? i1.map((i) => w[i]) : null, ayar, true); r2 = tamKestir(model, gAd, altKume(X, i2), w ? i2.map((i) => w[i]) : null, ayar, true); } catch { r1 = r2 = null; }
      const o = (p - bas) * S; for (let k = 0; k < L; k++) out[o + k] = r1 && r2 ? deger(r1, K[k]) - deger(r2, K[k]) : NaN;
      const c = r1 && r2 ? micomC(model, gAd, mi.Zh, mi.ix, r1, r2) : mi.ix.map(() => NaN), mv = micomMV(mi.puanH, g); for (let j = 0; j < Jn; j++) { out[o + L + j] = c[j]; out[o + L + Jn + j] = mv[j][0]; out[o + L + 2 * Jn + j] = mv[j][1]; }
      if (ilerle && (p - bas) % 10 === 9) ilerle(p - bas + 1); }
    return out; }
  function micomOzet(model, X, gAd, w, ayar, grup, r1, r2, PM_, P, L) { const mi = micomKur(model, X, gAd, w, ayar), Jn = mi.ix.length, S = L + 3 * Jn, c0 = micomC(model, gAd, mi.Zh, mi.ix, r1, r2), mv0 = micomMV(mi.puanH, grup);
    const kol = (o) => { const v = []; for (let p = 0; p < P; p++) { const x = PM_[p * S + o]; if (isFinite(x)) v.push(x); } return v.sort((a, b) => a - b); }, q = (v, pr) => { const h = (v.length - 1) * pr, lo = Math.floor(h); return lo + 1 < v.length ? v[lo] + (h - lo) * (v[lo + 1] - v[lo]) : v[v.length - 1]; };
    return mi.ix.map((j, n) => { const cv = kol(L + n), md = kol(L + Jn + n), vr = kol(L + 2 * Jn + n), pC = cv.filter((x) => x <= c0[n]).length / cv.length;
      const pM = md.filter((x) => Math.abs(x) >= Math.abs(mv0[n][0])).length / md.length, pV = vr.filter((x) => Math.abs(x) >= Math.abs(mv0[n][1])).length / vr.length;
      return { yapi: model.yapilar[j].ad, c: c0[n], c5: q(cv, 0.05), pC, bilesim: pC > 0.05, ortFark: mv0[n][0], ortAlt: q(md, 0.025), ortUst: q(md, 0.975), pOrt: pM, varOran: mv0[n][1], varAlt: q(vr, 0.025), varUst: q(vr, 0.975), pVar: pV, esitOrt: pM > 0.05, esitVar: pV > 0.05 }; }); }

  /* ---------- IPMA (Ringle ve Sarstedt, 2016) ve standartlaştırılmamış sonuçlar ----------
     Göstergeler 0–100'e ölçeklenir: x' = (x − alt)/(üst − alt)·100 (alt/üst ölçeğin kuramsal uçları; verilmezse gözlenen). Standartlaştırılmamış ağırlık
     w/s.s.(x), yapı içinde toplamı 1 olacak biçimde normalleştirilir; yapı performansı = Σ w̃·x' ortalaması. Önem = standartlaştırılmamış toplam etki:
     yollar 0–100 yapı puanları üzerinde EKK (sabitli) ile kestirilir, toplam etki T = B + B² + …. Gösterge önemi = w̃ × yapının toplam etkisi.
     standartsiz: aynı hesap 0–100 yerine göstergelerin kendi ölçeğinde (ölçeklenmemiş). */
  function ipmaHesap(model, veri, ayar = {}, sec = {}) { ozelYok(model, 'IPMA'); const H = hazirla(model, veri, ayar), r = tamKestir(model, H.gAd, H.X, H.w, ayar, false), Y = model.yapilar, J = Y.length, N = H.N, yi = new Map(Y.map((y, j) => [y.ad, j]));
    const ol = sec.olcek || {}, uyari = []; const olc = H.gAd.map((g, p) => { const c = H.X[p], o = ol[g] || sec.genel; let a = o ? o[0] : Math.min(...c), b = o ? o[1] : Math.max(...c); if (!(b > a)) { a = Math.min(...c); b = a + 1; } return [a, b]; });
    const hesap = (yuz) => { const Xr = H.X.map((c, p) => (yuz ? c.map((v) => ((v - olc[p][0]) / (olc[p][1] - olc[p][0])) * 100) : c.slice()));
      const wt = Y.map((y, j) => { const s = y.gostergeler.map((g, a) => { const p = H.gAd.indexOf(g), m = ort(H.X[p]); return r.W[j][a] / (sd(H.X[p], m) || 1); }), top = s.reduce((x, v) => x + v, 0); if (s.some((v) => v < 0) && yuz) uyari.push(`${y.ad}: negatif gösterge ağırlığı var; IPMA'da performans yorumu bozulur (göstergelerin yönünü denetleyin)`); return s.map((v) => v / top); });
      const LV = Y.map((y, j) => { const v = new Array(N).fill(0); y.gostergeler.forEach((g, a) => { const c = Xr[H.gAd.indexOf(g)]; for (let k = 0; k < N; k++) v[k] += wt[j][a] * c[k]; }); return v; });
      const B = sifir(J, J); for (let j = 0; j < J; j++) { const o = []; model.yollar.forEach(([a, b]) => { if (yi.get(b) === j) o.push(yi.get(a)); }); if (!o.length) continue; const A = (n) => [1, ...o.map((i) => LV[i][n])], XtX = A(0).map((_, a) => A(0).map((_, b2) => { let s = 0; for (let n = 0; n < N; n++) { const v = A(n); s += v[a] * v[b2]; } return s; })), Xty = A(0).map((_, a) => { let s = 0; for (let n = 0; n < N; n++) s += A(n)[a] * LV[j][n]; return s; }), b = cozum(XtX, Xty); if (b) o.forEach((i, k) => (B[i][j] = b[k + 1])); }
      return { wt, LV, B, T: etkiler(B, J).T, perf: LV.map(ort), gperf: Xr.map(ort) }; };
    const P = hesap(true), U = hesap(false), hedef = sec.hedef ? yi.get(sec.hedef) : J - 1; if (hedef === undefined) throw new Error('IPMA hedef yapısı bulunamadı.');
    const yapi = Y.map((y, j) => ({ yapi: y.ad, onem: P.T[j][hedef], performans: P.perf[j] })).filter((x, j) => j !== hedef && P.T[j][hedef] !== 0);
    const gosterge = []; Y.forEach((y, j) => { if (j === hedef || !P.T[j][hedef]) return; y.gostergeler.forEach((g, a) => gosterge.push({ gosterge: g, yapi: y.ad, onem: P.wt[j][a] * P.T[j][hedef], performans: P.gperf[H.gAd.indexOf(g)], agirlik: P.wt[j][a] })); });
    return { hedef: Y[hedef].ad, hedefPerf: P.perf[hedef], yapi, gosterge, olcek: Object.fromEntries(H.gAd.map((g, p) => [g, olc[p]])), uyari: [...new Set(uyari)], LV: P.LV, yapilar: Y.map((y) => y.ad),
      standartsiz: { agirlik: Y.map((y, j) => ({ yapi: y.ad, g: y.gostergeler.map((g, a) => ({ gosterge: g, w: U.wt[j][a] })) })), yol: model.yollar.map(([a, b]) => ({ k: a, h: b, b: U.B[yi.get(a)][yi.get(b)] })), ortalama: Y.map((y, j) => ({ yapi: y.ad, ort: U.perf[j], ss: sd(U.LV[j]) })) } }; }

  /* ---------- NCA (Dul, 2016; Dul ve ark., 2020) ----------
     Tavan çizgisi CE-FDH (basamaklı, en yüksek y'nin x'e göre birikimli zarfı) ve CR-FDH (CE-FDH köşe noktalarına EKK doğrusu, kapsamla kırpılır).
     Kapsam S = (xmax − xmin)(ymax − ymin); tavan bölgesi C = tavanın üstündeki boş alan; etki büyüklüğü d = C / S.
     p: y permütasyonu (Dul ve ark., 2020; varsayılan 10.000). Darboğaz tablosu: y'nin %0…100 düzeyleri için gerekli en küçük x (%). */
  function ncaD(x, y, tur = 'ce') { const n = x.length, xa = Math.min(...x), xb = Math.max(...x), ya = Math.min(...y), yb = Math.max(...y), S = (xb - xa) * (yb - ya); if (!(S > 0)) return { d: 0, S: 0, C: 0, tepe: [] };
    const ord = Array.from({ length: n }, (_, i) => i).sort((a, b) => x[a] - x[b] || y[b] - y[a]); const tepe = []; let m = -Infinity; for (const i of ord) if (y[i] > m) { m = y[i]; tepe.push([x[i], y[i]]); }
    /* aynı x'te birden çok tepe olmasın */ const T = []; tepe.forEach((p) => { if (T.length && T[T.length - 1][0] === p[0]) T[T.length - 1] = p; else T.push(p); });
    let C = 0; if (tur === 'ce') { for (let k = 0; k < T.length; k++) { const x0 = T[k][0], x1 = k + 1 < T.length ? T[k + 1][0] : xb; C += (x1 - x0) * (yb - T[k][1]); } return { d: C / S, S, C, tepe: T }; }
    /* CR-FDH: köşe noktalarına doğru; alan sayısal (1000 dilim) */ const mx = ort(T.map((p) => p[0])), my = ort(T.map((p) => p[1])); let sxy = 0, sxx = 0; T.forEach(([a, b]) => { sxy += (a - mx) * (b - my); sxx += (a - mx) ** 2; }); const eg = sxx > 0 ? sxy / sxx : 0, kes = my - eg * mx;
    const ad = 1000; for (let k = 0; k < ad; k++) { const xx = xa + ((k + 0.5) / ad) * (xb - xa), c = Math.min(yb, Math.max(ya, kes + eg * xx)); C += ((xb - xa) / ad) * (yb - c); } return { d: C / S, S, C, tepe: T, egim: eg, kesisim: kes }; }
  function ncaHesap(x, y, sec = {}) { const tur = sec.tur || 'ce', d0 = ncaD(x, y, tur), P = sec.perm === undefined ? 10000 : sec.perm, rnd = mulberry(tohumOf(sec.tohum || 1, 900000)); let say = 0, yy = y.slice();
    for (let p = 0; p < P; p++) { for (let i = yy.length - 1; i > 0; i--) { const q = Math.floor(rnd() * (i + 1)); [yy[i], yy[q]] = [yy[q], yy[i]]; } if (ncaD(x, yy, tur).d >= d0.d - 1e-12) say++; }
    const xa = Math.min(...x), xb = Math.max(...x), ya = Math.min(...y), yb = Math.max(...y), T = d0.tepe;
    const darbo = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((yp) => { const yv = ya + (yp / 100) * (yb - ya); let xg; if (tur === 'ce') { const t = T.find((p) => p[1] >= yv - 1e-12); xg = t ? t[0] : xb; } else xg = d0.egim > 0 ? (yv - d0.kesisim) / d0.egim : xa; const xp = Math.max(0, Math.min(100, ((xg - xa) / (xb - xa || 1)) * 100)); return { y: yp, x: xp <= 1e-9 ? null : xp }; });
    const ust = (xx) => (tur === 'ce' ? (() => { let c = -Infinity; for (const p of T) if (p[0] <= xx) c = p[1]; return c; })() : d0.kesisim + d0.egim * xx), dogru = x.filter((v, i) => y[i] <= ust(v) + 1e-9).length / x.length;
    return { tur, d: d0.d, p: P ? (say + 1) / (P + 1) : null, perm: P, dogruluk: dogru, darbogaz: darbo, tepe: T, kapsam: d0.S }; }

  /* ---------- Gauss kopula (Park ve Gupta, 2012; Hult ve ark., 2018) ----------
     Hedef yapının denkleminde öncül X için kopula terimi c = Φ⁻¹(H(X)), H ampirik dağılım (sıra/(N+1)). Hedef puanı, öncüller ve kopula terim(ler)i ile EKK;
     terimin anlamlılığı (içsellik) yapı puanları üzerinde bootstrap (B) ile. Önce öncülün normal dağılmadığı denetlenir (Cramér-von Mises): normal ise kopula tanımlanamaz. */
  function kopula(puan, onc, hedefP, sec = {}) { const N = hedefP.length, ck = (x) => { const s = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), c = new Array(N); let i = 0; while (i < N) { let k = i; while (k + 1 < N && s[k + 1][0] === s[i][0]) k++; const rk = (i + k) / 2 + 1; for (let q = i; q <= k; q++) c[s[q][1]] = qnorm(rk / (N + 1)); i = k + 1; } return c; };
    const kombin = []; onc.forEach((_, i) => kombin.push([i])); if (onc.length > 1) kombin.push(onc.map((_, i) => i));
    const ols = (cols, y) => { const m = cols.length + 1, n0 = y.length, XtX = sifir(m, m), Xty = new Array(m).fill(0), row = new Array(m); row[0] = 1; for (let n = 0; n < n0; n++) { for (let a = 1; a < m; a++) row[a] = cols[a - 1][n]; for (let a = 0; a < m; a++) { Xty[a] += row[a] * y[n]; for (let b = a; b < m; b++) XtX[a][b] += row[a] * row[b]; } } for (let a = 0; a < m; a++) for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a]; return cozum(XtX, Xty); };
    const B = sec.B || 1000, rnd = mulberry(tohumOf(sec.tohum || 1, 950000));
    return kombin.map((kb) => { const cols = [...onc.map((i) => puan[i]), ...kb.map((i) => ck(puan[onc[i]]))], b0 = ols(cols, hedefP); if (!b0) return { kopula: kb, hata: 'tekil' };
      const bs = []; for (let b = 0; b < B; b++) { const ix = Array.from({ length: N }, () => Math.floor(rnd() * N)); /* kopula terimi her örnekte o örneğin ampirik dağılımından yeniden üretilir */
        const yen = [...onc.map((i) => ix.map((n) => puan[i][n])), ...kb.map((i) => ck(ix.map((n) => puan[onc[i]][n])))], y2 = ix.map((n) => hedefP[n]), bb = ols(yen, y2); if (bb) bs.push(bb); }
      const terim = cols.map((_, q) => { const v = bs.map((x) => x[q + 1]), m = ort(v), s = sd(v, m), t = s > 0 ? b0[q + 1] / s : null; return { ad: q < onc.length ? 'yol' : 'kopula', i: q < onc.length ? q : kb[q - onc.length], b: b0[q + 1], ss: s, t, p: t === null ? null : 2 * (1 - tCdf(Math.abs(t), v.length - 1)) }; });
      return { kopula: kb, terim }; }); }
  /* Cramér-von Mises normallik testi (parametreler kestirilmiş; Stephens 1986 düzeltmesi, nortest::cvm.test ile aynı p yaklaşımı) */
  function cvm(x) { const v = x.filter((a) => a !== null && isFinite(a)).sort((a, b) => a - b), n = v.length; if (n < 8) return { W: null, p: null }; const m = ort(v), s = sd(v, m); if (!(s > 0)) return { W: null, p: null };
    let W = 1 / (12 * n); v.forEach((a, i) => { W += (pnorm((a - m) / s) - (2 * i + 1) / (2 * n)) ** 2; }); const Wz = (1 + 0.5 / n) * W; let p;
    if (Wz > 1.1) p = 7.37e-10; /* nortest: daha küçük p hesaplanamaz */ else if (Wz < 0.0275) p = 1 - Math.exp(-13.953 + 775.5 * Wz - 12542.61 * Wz * Wz); else if (Wz < 0.051) p = 1 - Math.exp(-5.903 + 179.546 * Wz - 1515.29 * Wz * Wz); else if (Wz < 0.092) p = Math.exp(0.886 - 31.62 * Wz + 10.897 * Wz * Wz); else p = Math.exp(1.111 - 34.242 * Wz + 12.832 * Wz * Wz);
    return { W, p: Math.min(1, Math.max(0, p)) }; }

  /* ---------- CTA-PLS (Gudergan ve ark., 2008; Bollen ve Ting, 2000) ----------
     ≥ 4 göstergeli yansıtıcı blokta model kapsamlı kaybolan tetradlar τ = σ_gh·σ_ij − σ_gi·σ_hj (her dörtlü için ikisi; üçüncüsü bunlara bağımlı).
     Bootstrap güven aralığı (yanlılığı düzeltilmiş), Bonferroni düzeltmesi (α / tetrad sayısı). Aralıkların hepsi 0'ı içeriyorsa yansıtıcı model reddedilmez. */
  function ctaHesap(model, veri, ayar = {}, sec = {}) { ozelYok(model, 'CTA-PLS'); const H = hazirla(model, veri, ayar), N = H.N, B = sec.B || 5000, alfa = sec.alfa || 0.05, rnd = mulberry(tohumOf(sec.tohum || 1, 980000));
    return model.yapilar.filter((y) => y.gostergeler.length >= 4).map((y) => { const p = y.gostergeler.map((g) => H.gAd.indexOf(g)), k = p.length, tet = [];
      for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) for (let c = b + 1; c < k; c++) for (let d = c + 1; d < k; d++) { tet.push([a, b, c, d, 1]); tet.push([a, b, c, d, 2]); }
      const deg = (ix) => { const cols = p.map((q) => (ix ? ix.map((i) => H.X[q][i]) : H.X[q])), ms = cols.map((c) => ort(c)), cv = (u, v) => { let s = 0; for (let n = 0; n < cols[u].length; n++) s += (cols[u][n] - ms[u]) * (cols[v][n] - ms[v]); return s / (cols[u].length - 1); };
        return tet.map(([a, b, c, d, t]) => (t === 1 ? cv(a, b) * cv(c, d) - cv(a, c) * cv(b, d) : cv(a, b) * cv(c, d) - cv(a, d) * cv(b, c))); };
      const t0 = deg(null), M = tet.map(() => []); for (let s = 0; s < B; s++) { const ix = Array.from({ length: N }, () => Math.floor(rnd() * N)); deg(ix).forEach((v, i) => M[i].push(v)); }
      const aB = alfa / tet.length; const sonuc = tet.map((t, i) => { const v = M[i].sort((u, w) => u - w), n = v.length, z0 = qnorm(Math.min(1 - 1e-9, Math.max(1e-9, v.filter((x) => x < t0[i]).length / n))), q = (pr) => { const pp = pnorm(2 * z0 + qnorm(pr)), h = (n - 1) * pp, lo = Math.floor(h); return lo + 1 < n ? v[lo] + (h - lo) * (v[lo + 1] - v[lo]) : v[n - 1]; };
        const m = ort(v), s2 = sd(v, m), alt = q(aB / 2), ust = q(1 - aB / 2); return { ad: `${y.gostergeler[t[0]]},${y.gostergeler[t[1]]},${y.gostergeler[t[2]]},${y.gostergeler[t[3]]} (${t[4]})`, deger: t0[i], ort: m, ss: s2, t: s2 > 0 ? t0[i] / s2 : null, alt, ust, sifir: alt <= 0 && ust >= 0 }; });
      return { yapi: y.ad, tetrad: sonuc, yansitici: sonuc.every((s) => s.sifir), aB }; }); }

  /* ---------- PCA: korelasyon matrisinin özdeğerleri; isteğe bağlı varimaks döndürme (Kaiser normalleştirmeli) ---------- */
  function ozvek(A0) { const n = A0.length, A = A0.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sw = 0; sw < 100; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; } for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; } } }
    const ix = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]); return { deger: ix.map((i) => A[i][i]), vek: ix.map((i) => V.map((r) => r[i])) }; }
  function varimaks(L0) { const p = L0.length, m = L0[0].length; if (m < 2) return L0; const h = L0.map((r) => Math.sqrt(r.reduce((s, v) => s + v * v, 0)) || 1), L = L0.map((r, i) => r.map((v) => v / h[i]));
    for (let it = 0; it < 100; it++) { let deg = 0; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) { let A = 0, B = 0, C = 0, D = 0; for (let i = 0; i < p; i++) { const u = L[i][a] ** 2 - L[i][b] ** 2, v = 2 * L[i][a] * L[i][b]; A += u; B += v; C += u * u - v * v; D += 2 * u * v; }
        const fi = 0.25 * Math.atan2(D - (2 * A * B) / p, C - (A * A - B * B) / p); if (Math.abs(fi) < 1e-10) continue; deg = 1; const c = Math.cos(fi), s = Math.sin(fi); for (let i = 0; i < p; i++) { const x = L[i][a], y = L[i][b]; L[i][a] = c * x + s * y; L[i][b] = -s * x + c * y; } } if (!deg) break; }
    return L.map((r, i) => r.map((v) => v * h[i])); }
  function pcaHesap(veri, adlar, sec = {}) { const cols = adlar.map((a) => { const j = veri.ad.indexOf(a); if (j < 0) throw new Error(`PCA: "${a}" veride yok.`); return veri.cols[j]; }), satir = cols[0].map((_, i) => i).filter((i) => cols.every((c) => c[i] !== null && isFinite(c[i])));
    if (satir.length < adlar.length + 2) throw new Error('PCA için yeterli tam vaka yok.'); const Z = standart(cols.map((c) => satir.map((i) => c[i]))), R = korMat(Z), e = ozvek(R), p = adlar.length;
    const k = sec.k ? Math.min(p, sec.k) : Math.max(1, e.deger.filter((v) => v > 1).length); let L = adlar.map((_, i) => Array.from({ length: k }, (__, c) => { let v = e.vek[c][i] * Math.sqrt(Math.max(0, e.deger[c])); return v; }));
    /* işaret: her bileşende yük toplamı pozitif */ for (let c = 0; c < k; c++) { if (L.reduce((s, r) => s + r[c], 0) < 0) L.forEach((r) => (r[c] = -r[c])); }
    if (sec.dondur === 'varimaks' && k > 1) L = varimaks(L);
    return { adlar, N: satir.length, ozdeger: e.deger, aciklanan: e.deger.map((v) => v / p), k, yuk: L, ortaklik: L.map((r) => r.reduce((s, v) => s + v * v, 0)), dondur: sec.dondur === 'varimaks' && k > 1 ? 'varimaks' : 'yok' }; }

  /* ---------- GoF (Tenenhaus ve ark., 2005): √(ortalama ortaklık × ortalama R²); ortaklık çok göstergeli yansıtıcı bloklarda AVE, gösterge sayısıyla ağırlıklı ---------- */
  function gof(r) { let s = 0, n = 0; r.nit.forEach((x, j) => { if (r.modlar[j] === 'A' && !x.tek && r.turler[j] === 'yapi') { const k = r.blok[j].length; s += x.ave * k; n += k; } }); const r2 = r.r2.filter((v) => v !== null); return n && r2.length ? Math.sqrt((s / n) * ort(r2)) : null; }

  /* ---------- FIMIX-PLS (Hahn ve ark., 2002; Sarstedt ve ark., 2011) ----------
     Bütün örneklem modelinin yapı puanları üzerinde sonlu karışım regresyonu: her segment k, her içsel yapı j için η_j = B_kj·öncüller + ζ, ζ ~ N(0, ψ_kj).
     EM (azami yineleme, durma ölçütü), çok başlangıç (tekrar); en yüksek log olabilirlikli çözüm. Ölçütler (Sarstedt ve ark., 2011): AIC, AIC3, AIC4, BIC, CAIC, HQ, MDL5, EN.
     Parametre sayısı: (K − 1) + K·R + K·Q (R: yapısal yol, Q: içsel yapı). */
  function fimix(puan, model, sec = {}) { const Y = model.yapilar.map((y) => y.ad), yi = new Map(Y.map((a, j) => [a, j])), J = Y.length, endo = [], onc = {}; model.yollar.forEach(([a, b]) => { const j = yi.get(b); (onc[j] = onc[j] || []).push(yi.get(a)); });
    Object.keys(onc).forEach((j) => endo.push(+j)); const N = puan[0].length, Kmax = sec.K || 2, tekrar = sec.tekrar || 10, maxIt = sec.maxIter || 5000, olcut = sec.durdur || 1e-10, R = endo.reduce((s, j) => s + onc[j].length, 0), Q = endo.length;
    const fit = (P) => { /* P: N × K sonsal; ağırlıklı EKK */ const K = P[0].length, pi = Array.from({ length: K }, (_, k) => P.reduce((s, r) => s + r[k], 0) / N), B = [], psi = [];
      for (let k = 0; k < K; k++) { B.push({}); psi.push({}); for (const j of endo) { const o = onc[j], m = o.length, XtX = sifir(m, m), Xty = new Array(m).fill(0); for (let n = 0; n < N; n++) { const w = P[n][k]; for (let a = 0; a < m; a++) { Xty[a] += w * puan[o[a]][n] * puan[j][n]; for (let b = 0; b < m; b++) XtX[a][b] += w * puan[o[a]][n] * puan[o[b]][n]; } }
          const b = cozum(XtX, Xty) || new Array(m).fill(0); let ss = 0, ws = 0; for (let n = 0; n < N; n++) { const e = puan[j][n] - o.reduce((s, i, a) => s + b[a] * puan[i][n], 0); ss += P[n][k] * e * e; ws += P[n][k]; } B[k][j] = b; psi[k][j] = Math.max(ss / Math.max(ws, 1e-12), 1e-8); } }
      return { pi, B, psi }; };
    const lik = (th) => { const K = th.pi.length, f = Array.from({ length: N }, () => new Array(K).fill(0)); for (let n = 0; n < N; n++) for (let k = 0; k < K; k++) { let l = Math.log(Math.max(th.pi[k], 1e-300)); for (const j of endo) { const e = puan[j][n] - onc[j].reduce((s, i, a) => s + th.B[k][j][a] * puan[i][n], 0); l += -0.5 * Math.log(2 * Math.PI * th.psi[k][j]) - (e * e) / (2 * th.psi[k][j]); } f[n][k] = l; }
      let LL = 0; const P = f.map((r) => { const m = Math.max(...r), s = r.reduce((a, v) => a + Math.exp(v - m), 0); LL += m + Math.log(s); return r.map((v) => Math.exp(v - m) / s); }); return { LL, P }; };
    const sonuclar = []; for (let K = 1; K <= Kmax; K++) { let en = null; for (let t = 0; t < (K === 1 ? 1 : tekrar); t++) { const rnd = mulberry(tohumOf(sec.tohum || 1, 990000 + K * 100 + t)); let P = Array.from({ length: N }, () => { const r = Array.from({ length: K }, () => rnd() + 0.01), s = r.reduce((a, v) => a + v, 0); return r.map((v) => v / s); });
        let th = fit(P), L0 = -Infinity, it = 0; for (; it < maxIt; it++) { const l = lik(th); P = l.P; th = fit(P); if (Math.abs(l.LL - L0) < olcut * Math.max(1, Math.abs(l.LL))) { L0 = l.LL; break; } L0 = l.LL; }
        const l = lik(th); if (!en || l.LL > en.LL) en = { LL: l.LL, P: l.P, th, iter: it }; }
      const np = K - 1 + K * R + K * Q, LL = en.LL, ent = K > 1 ? 1 - en.P.reduce((s, r) => s + r.reduce((a, v) => a - (v > 0 ? v * Math.log(v) : 0), 0), 0) / (N * Math.log(K)) : null;
      const sinif = en.P.map((r) => r.indexOf(Math.max(...r))), boy = Array.from({ length: K }, (_, k) => sinif.filter((c) => c === k).length / N);
      const seg = Array.from({ length: K }, (_, k) => ({ oran: en.th.pi[k], atanan: boy[k], yol: endo.flatMap((j) => onc[j].map((i, a) => ({ k: Y[i], h: Y[j], b: en.th.B[k][j][a] }))), r2: endo.map((j) => { const w = en.P.map((r) => r[k]), W = w.reduce((a, v) => a + v, 0), my = puan[j].reduce((s, v, n) => s + w[n] * v, 0) / W, sst = puan[j].reduce((s, v, n) => s + w[n] * (v - my) ** 2, 0); return { yapi: Y[j], r2: sst > 0 ? 1 - (en.th.psi[k][j] * W) / sst : null }; }) }));
      sonuclar.push({ K, LL, np, AIC: -2 * LL + 2 * np, AIC3: -2 * LL + 3 * np, AIC4: -2 * LL + 4 * np, BIC: -2 * LL + Math.log(N) * np, CAIC: -2 * LL + (Math.log(N) + 1) * np, HQ: -2 * LL + 2 * np * Math.log(Math.log(N)), MDL5: -2 * LL + 5 * np * Math.log(N), EN: ent, iter: en.iter, seg, sinif }); }
    return { N, sonuc: sonuclar }; }

  /* ---------- PLS-POS (Becker ve ark., 2013) ----------
     Amaç: segmentlerdeki içsel yapıların R² toplamının segment büyüklüğüyle ağırlıklı ortalaması. Başlangıç rastgele bölme; her yinelemede gözlemler,
     kendi segmentindeki ve en iyi başka segmentteki hata kareleri farkına göre sıralanır; ilk "arama derinliği" kadar aday tek tek taşınır, iki segment
     modeli yeniden kestirilir; amaç büyürse taşıma kalır. Segment başına en az n gözlem (varsayılan: en büyük öncül sayısının 10 katı, en az 30). */
  /* çoklu başlangıç: tekrar sayısınca farklı rastgele bölmeden başlanır, amacı en büyük çözüm tutulur (yerel en iyiye takılmaya karşı) */
  function plsPos(model, veri, ayar = {}, sec = {}) { const R = Math.max(1, sec.tekrar || 10), il = sec.ilerle; let en = null; const amaclar = [];
    for (let r = 0; r < R; r++) { const q = plsPosTek(model, veri, ayar, Object.assign({}, sec, { tohum: tohumOf(sec.tohum || 1, 997000 + r), ilerle: il ? (i) => il(r * (sec.maxIter || 30) + i) : null })); amaclar.push(q.amac); if (!en || q.amac > en.amac) en = Object.assign(q, { baslangic: r + 1 }); }
    return Object.assign(en, { tekrar: R, amaclar, ayni: amaclar.filter((a) => Math.abs(a - en.amac) < 1e-9).length }); }
  function plsPosTek(model, veri, ayar = {}, sec = {}) { ozelYok(model, 'PLS-POS'); const H = hazirla(model, veri, ayar), N = H.N, K = sec.K || 2, derin = sec.derinlik || Math.min(N, 50), maxIt = sec.maxIter || 30, Y = model.yapilar, rnd = mulberry(tohumOf(sec.tohum || 1, 995000));
    const onc = Y.map((y) => model.yollar.filter(([, b]) => b === y.ad).length), enAz = sec.enAz || Math.max(30, 10 * Math.max(...onc));
    if (N < K * enAz) throw new Error(`PLS-POS için en az ${K * enAz} gözlem gerekir (${K} segment × ${enAz}).`);
    const kes = (ix) => { try { return tamKestir(model, H.gAd, altKume(H.X, ix), null, ayar, true); } catch { return null; } };
    const amac = (rs, nn) => rs.reduce((s, r, k) => s + (r ? (nn[k] / N) * r.r2.filter((v) => v !== null).reduce((a, v) => a + v, 0) : -1e9), 0);
    let seg = Array.from({ length: N }, (_, i) => i % K); for (let i = N - 1; i > 0; i--) { const q = Math.floor(rnd() * (i + 1)); [seg[i], seg[q]] = [seg[q], seg[i]]; }
    const ixOf = (s) => Array.from({ length: K }, (_, k) => s.map((v, i) => [v, i]).filter(([v]) => v === k).map(([, i]) => i));
    let IX = ixOf(seg), RS = IX.map(kes), A = amac(RS, IX.map((x) => x.length)), it = 0, tasima = 0;
    const hata = (k, i) => { const r = RS[k]; if (!r) return Infinity; const ix = IX[k], Xs = altKume(H.X, ix), mu = Xs.map(ort), sg = Xs.map((c, p) => sd(c, mu[p]) || 1), sk = Y.map((y, j) => y.gostergeler.reduce((s, g, a) => { const p = H.gAd.indexOf(g); return s + r.W[j][a] * ((H.X[p][i] - mu[p]) / sg[p]); }, 0));
      let e = 0; Y.forEach((_, j) => { if (!onc[j]) return; let yh = 0; for (let q = 0; q < Y.length; q++) if (r.yol[q][j]) yh += r.yol[q][j] * sk[q]; e += (sk[j] - yh) ** 2; }); return e; };
    for (; it < maxIt; it++) { const aday = []; for (let i = 0; i < N; i++) { const k0 = seg[i], e0 = hata(k0, i); let en = null; for (let k = 0; k < K; k++) if (k !== k0) { const e = hata(k, i); if (!en || e < en.e) en = { k, e }; } if (en && en.e < e0) aday.push({ i, k: en.k, kazanc: e0 - en.e }); }
      aday.sort((a, b) => b.kazanc - a.kazanc); let iyi = false;
      for (const c of aday.slice(0, derin)) { const k0 = seg[c.i]; if (IX[k0].length - 1 < enAz) continue; const s2 = seg.slice(); s2[c.i] = c.k; const IX2 = IX.map((x, k) => (k === k0 ? x.filter((i) => i !== c.i) : k === c.k ? [...x, c.i].sort((a, b) => a - b) : x)), RS2 = RS.slice(); RS2[k0] = kes(IX2[k0]); RS2[c.k] = kes(IX2[c.k]);
        const A2 = amac(RS2, IX2.map((x) => x.length)); if (A2 > A + 1e-12) { seg = s2; IX = IX2; RS = RS2; A = A2; iyi = true; tasima++; } }
      if (sec.ilerle) sec.ilerle(it + 1); if (!iyi) break; }
    const tam = kes(Array.from({ length: N }, (_, i) => i));
    return { K, N, amac: A, amacTek: tam ? amac([tam], [N]) : null, iter: it, tasima, seg: RS.map((r, k) => ({ n: IX[k].length, yol: r ? model.yollar.map(([a, b]) => ({ k: a, h: b, b: r.yol[r.yapilar.indexOf(a)][r.yapilar.indexOf(b)] })) : [], r2: r ? r.yapilar.map((a, j) => ({ yapi: a, r2: r.r2[j] })).filter((x) => x.r2 !== null) : [] })), sinif: seg }; }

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
  return { kestir, cekirdek, hazirla, korMat, regStd, vif, cozum, ters, kor, ort, sd, olcekle, nitelik, htmtHesap, etkiler, uyum, fkare, anahtar, deger, bootParca, jackParca, bootOzet, blindfold, plsPredict, tamKestir, hamGostergeler, uyumBoot, uyumBootOzet, simKok, grupKestir, mgaHenseler, mgaOzet, permParca, micomOzet, ipmaHesap, ncaD, ncaHesap, kopula, cvm, ctaHesap, pcaHesap, ozvek, varimaks, gof, fimix, plsPos, plsPosTek, standart, altKume, mulberry, tohumOf, tCdf, pnorm, qnorm, ozdeger, SURUM_MOTOR };
})();
if (typeof module !== 'undefined') module.exports = PLSM;
