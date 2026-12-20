/* ==========================================================================
   Acadex Stat · yeni yöntem çekirdekleri (karar.js), 20.12.2026 — DOM'suz, saf hesap (Node testleri vm ile yükler)
   KARAR.ckkv : çok kriterli karar verme — ağırlık (Entropi, CRITIC, AHP), sıralama (TOPSIS, VIKOR, MOORA), DEMATEL
   KARAR.irt  : Madde Tepki Kuramı — Rasch (a = 1), 1PL (ortak a), 2PL, Aşamalı Tepki Modeli (GRM); MML-EM, EAP, infit/outfit
   KARAR.qca  : fsQCA — doğrudan kalibrasyon, gereklilik, doğruluk tablosu, Quine–McCluskey (karmaşık / yalın / ara çözüm)
   KARAR.nitel: nitel kodlama — kod sıklığı, tema-kod tablosu, eş oluşum, kodlayıcılar arası uyum (Cohen κ, Miles-Huberman), kelime sıklığı
   KARAR.biblio: bibliyometri — WoS düz metin / Scopus CSV okuma, yıllık üretim, Lotka, Bradford, h-indeks, ortak yazarlık / anahtar kelime ağı
   Arayüz: ek13.js. Doğrulama: tests/analiz-stat.js (Y bölümü) + tests/fixtures/stat-karar-ref.py (bağımsız Python hesabı).
   ========================================================================== */
const KARAR = (() => {
  'use strict';
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const sira = (v, artan) => { const ix = v.map((_, i) => i).sort((a, b) => (artan ? v[a] - v[b] : v[b] - v[a])); const r = new Array(v.length); let i = 0; while (i < ix.length) { let j = i; while (j + 1 < ix.length && Math.abs(v[ix[j + 1]] - v[ix[i]]) < 1e-12) j++; for (let k = i; k <= j; k++) r[ix[k]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  const spearman = (a, b) => { const ra = sira(a, true), rb = sira(b, true), n = a.length, ma = sum(ra) / n, mb = sum(rb) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (ra[i] - ma) * (rb[i] - mb); saa += (ra[i] - ma) ** 2; sbb += (rb[i] - mb) ** 2; } return sab / Math.sqrt(saa * sbb); };
  function ters(A) { const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-14) throw new Error('Matris tekil (tersi alınamıyor).'); [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; } }
    return M.map((r) => r.slice(n)); }
  const carp = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  /* "1/3", "0,5", 3 → sayı */
  const kesir = (x) => { if (typeof x === 'number') return x; const s = String(x ?? '').trim().replace(',', '.'); const m = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/); return m ? +m[1] / +m[2] : s === '' ? NaN : +s; };

  /* ======================= ÇKKV ======================= */
  /* X: m × n (seçenek × ölçüt), yon: n öğe (+1 fayda, −1 maliyet) */
  function entropi(X) { const m = X.length, n = X[0].length, k = 1 / Math.log(m), e = [], d = [];
    for (let j = 0; j < n; j++) { const col = X.map((r) => r[j]); if (col.some((v) => v < 0)) throw new Error('Entropi yöntemi negatif değer kabul etmez (ölçüt ' + (j + 1) + ').'); const s = sum(col); if (!(s > 0)) throw new Error('Entropi: ölçüt ' + (j + 1) + ' sütun toplamı 0.'); let h = 0; col.forEach((v) => { const p = v / s; if (p > 0) h += p * Math.log(p); }); e.push(-k * h); d.push(1 + k * h); }
    const D = sum(d); return { w: d.map((v) => v / D), e, d }; }
  function critic(X, yon) { const m = X.length, n = X[0].length, N = X.map((r) => r.slice());
    for (let j = 0; j < n; j++) { const col = X.map((r) => r[j]), mx = Math.max(...col), mn = Math.min(...col), r = mx - mn || 1; for (let i = 0; i < m; i++) N[i][j] = yon[j] > 0 ? (X[i][j] - mn) / r : (mx - X[i][j]) / r; }
    const ort = [], sd = []; for (let j = 0; j < n; j++) { const c = N.map((r) => r[j]), mu = sum(c) / m; ort.push(mu); sd.push(Math.sqrt(sum(c.map((v) => (v - mu) ** 2)) / (m - 1))); }
    const R = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => { if (a === b) return 1; let s = 0; for (let i = 0; i < m; i++) s += (N[i][a] - ort[a]) * (N[i][b] - ort[b]); return s / ((m - 1) * sd[a] * sd[b] || NaN); }));
    const C = sd.map((s, j) => s * sum(R[j].map((r) => 1 - (isFinite(r) ? r : 0)))), T = sum(C); return { w: C.map((c) => c / T), sd, C, R, N }; }
  function topsis(X, w, yon) { const m = X.length, n = X[0].length, V = X.map((r) => r.slice());
    for (let j = 0; j < n; j++) { const q = Math.sqrt(sum(X.map((r) => r[j] ** 2))) || 1; for (let i = 0; i < m; i++) V[i][j] = (w[j] * X[i][j]) / q; }
    const art = [], eks = []; for (let j = 0; j < n; j++) { const c = V.map((r) => r[j]); art.push(yon[j] > 0 ? Math.max(...c) : Math.min(...c)); eks.push(yon[j] > 0 ? Math.min(...c) : Math.max(...c)); }
    const Sp = V.map((r) => Math.sqrt(sum(r.map((v, j) => (v - art[j]) ** 2)))), Sm = V.map((r) => Math.sqrt(sum(r.map((v, j) => (v - eks[j]) ** 2)))), C = Sp.map((s, i) => Sm[i] / (s + Sm[i]));
    return { V, art, eks, Sp, Sm, C, sira: sira(C, false) }; }
  function vikor(X, w, yon, v = 0.5) { const m = X.length, n = X[0].length, en = [], ek = [];
    for (let j = 0; j < n; j++) { const c = X.map((r) => r[j]); en.push(yon[j] > 0 ? Math.max(...c) : Math.min(...c)); ek.push(yon[j] > 0 ? Math.min(...c) : Math.max(...c)); }
    const terim = X.map((r) => r.map((x, j) => (en[j] === ek[j] ? 0 : (w[j] * (en[j] - x)) / (en[j] - ek[j])))), S = terim.map(sum), R = terim.map((t) => Math.max(...t));
    const s0 = Math.min(...S), s1 = Math.max(...S), r0 = Math.min(...R), r1 = Math.max(...R), Q = S.map((s, i) => v * (s1 === s0 ? 0 : (s - s0) / (s1 - s0)) + (1 - v) * (r1 === r0 ? 0 : (R[i] - r0) / (r1 - r0)));
    const sq = sira(Q, true), ix = Q.map((_, i) => i).sort((a, b) => Q[a] - Q[b]), DQ = 1 / (m - 1), a1 = ix[0], a2 = ix[1];
    const k1 = m < 2 ? true : Q[a2] - Q[a1] >= DQ - 1e-12, k2 = S[a1] <= Math.min(...S) + 1e-12 || R[a1] <= Math.min(...R) + 1e-12;
    let uzlasma = [a1]; if (!k1) { uzlasma = ix.filter((i) => Q[i] - Q[a1] < DQ - 1e-12); } else if (!k2) uzlasma = [a1, a2];
    return { S, R, Q, sira: sq, sS: sira(S, true), sR: sira(R, true), DQ, k1, k2, uzlasma, v }; }
  function moora(X, w, yon) { const m = X.length, n = X[0].length, Y = new Array(m).fill(0);
    for (let j = 0; j < n; j++) { const q = Math.sqrt(sum(X.map((r) => r[j] ** 2))) || 1; for (let i = 0; i < m; i++) Y[i] += (yon[j] * w[j] * X[i][j]) / q; }
    return { Y, sira: sira(Y, false) }; }
  const RI = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49, 1.51, 1.48, 1.56, 1.57, 1.59];
  /* AHP: A k×k karşılaştırma matrisi; özvektör (kuvvet yöntemi) */
  function ahpTek(A) { const k = A.length; let w = new Array(k).fill(1 / k);
    for (let it = 0; it < 1000; it++) { const y = A.map((r) => sum(r.map((v, j) => v * w[j]))), s = sum(y), yn = y.map((v) => v / s); const fark = Math.max(...yn.map((v, i) => Math.abs(v - w[i]))); w = yn; if (fark < 1e-13) break; }
    const Aw = A.map((r) => sum(r.map((v, j) => v * w[j]))), lmax = sum(Aw.map((v, i) => v / w[i])) / k, CI = k > 2 ? (lmax - k) / (k - 1) : 0, ri = RI[k] ?? 1.59, CR = k > 2 ? CI / ri : 0;
    const terslik = []; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (Math.abs(A[i][j] * A[j][i] - 1) > 0.02) terslik.push([i, j]);
    return { w, lmax, CI, RI: ri, CR, terslik }; }
  /* birden çok uzman: elemanların geometrik ortalaması (Aczél ve Saaty, 1983) */
  function ahp(mats) { const k = mats[0].length, G = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => Math.exp(sum(mats.map((M) => Math.log(M[i][j]))) / mats.length)));
    return { birlesik: ahpTek(G), G, uzman: mats.map(ahpTek) }; }
  function dematel(mats) { const n = mats[0].length, X = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => sum(mats.map((M) => M[i][j])) / mats.length));
    const s = Math.max(...X.map(sum), ...X[0].map((_, j) => sum(X.map((r) => r[j])))); if (!(s > 0)) throw new Error('Doğrudan etki matrisi boş.');
    const N = X.map((r) => r.map((v) => v / s)), IN = N.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v)), T = carp(N, ters(IN));
    const D = T.map(sum), R = T[0].map((_, j) => sum(T.map((r) => r[j]))), alfa = sum(T.map(sum)) / (n * n);
    return { X, N, T, D, R, DR: D.map((d, i) => d + R[i]), DmR: D.map((d, i) => d - R[i]), alfa, s, w: (() => { const p = D.map((d, i) => Math.sqrt((d + R[i]) ** 2 + (d - R[i]) ** 2)), t = sum(p); return p.map((v) => v / t); })() }; }
  /* kare blokları satırlardan: rows m × k, m = uzman × k */
  function bloklar(rows, k) { if (!rows.length || rows.length % k) throw new Error(`Satır sayısı (${rows.length}) ölçüt sayısının (${k}) katı değil: her uzman için ${k} satırlık kare matris girin.`); const out = []; for (let b = 0; b < rows.length; b += k) out.push(rows.slice(b, b + k)); return out; }

  /* ======================= IRT ======================= */
  /* Gauss–Hermite yerine eşit aralıklı ızgara (−6…6, 61 nokta) üzerinde N(0,1) ağırlıkları: MML için yaygın ve yeterli (Bock ve Aitkin, 1981) */
  const IZ = (() => { const q = [], w = []; for (let i = 0; i < 61; i++) { const t = -6 + (12 * i) / 60; q.push(t); w.push(Math.exp(-t * t / 2)); } const s = sum(w); return { q, w: w.map((v) => v / s) }; })();
  const lg = (z) => 1 / (1 + Math.exp(-z));
  /* kategori olasılıkları: GRM, a ve b[0..K-2] artan */
  function grmP(a, b, t) { const K = b.length + 1, ps = [1, ...b.map((bk) => lg(a * (t - bk))), 0], P = []; for (let k = 0; k < K; k++) P.push(Math.max(ps[k] - ps[k + 1], 1e-300)); return P; }
  /* veri: n × J, her madde 0..K_j−1 tam sayı ya da null; model: 'rasch' | '1pl' | '2pl' | 'grm' */
  function irt(Y, model = '2pl', ops = {}) { const n = Y.length, J = Y[0].length, K = Array.from({ length: J }, (_, j) => Math.max(...Y.map((r) => (r[j] == null ? 0 : r[j]))) + 1), Q = IZ.q.length;
    if (K.some((k) => k < 2)) throw new Error('Her maddede en az iki yanıt kategorisi olmalı.');
    if (model !== 'grm' && K.some((k) => k > 2)) throw new Error('Bu model yalnız iki kategorili (0/1) maddeler içindir; çok kategorili maddeler için Aşamalı Tepki Modeli (GRM) seçin.');
    let a = new Array(J).fill(1), b = K.map((k, j) => { const ort = Y.reduce((s, r) => s + (r[j] ?? 0), 0) / n; return Array.from({ length: k - 1 }, (_, m) => (m - (k - 2) / 2) * 0.8 - (k === 2 ? Math.log(ort / (1 - ort + 1e-9) + 1e-9) : 0)); });
    const lli = (j, aj, bj, r) => { let s = 0; for (let q = 0; q < Q; q++) { const P = grmP(aj, bj, IZ.q[q]); for (let k = 0; k < K[j]; k++) if (r[q][k]) s += r[q][k] * Math.log(P[k]); } return s; };
    let post, iter = 0, ll = -Infinity, yak = false;
    for (iter = 1; iter <= (ops.maks || 500); iter++) {
      /* E adımı */
      post = Y.map((y) => { const L = IZ.w.slice(); for (let q = 0; q < Q; q++) { for (let j = 0; j < J; j++) if (y[j] != null) L[q] *= grmP(a[j], b[j], IZ.q[q])[y[j]]; } const s = sum(L); return { L: L.map((v) => v / s), m: s }; });
      const llYeni = sum(post.map((p) => Math.log(p.m)));
      const r = Array.from({ length: J }, (_, j) => Array.from({ length: Q }, () => new Array(K[j]).fill(0)));
      Y.forEach((y, i) => { for (let j = 0; j < J; j++) if (y[j] != null) for (let q = 0; q < Q; q++) r[j][q][y[j]] += post[i].L[q]; });
      /* M adımı: madde başına Newton (sayısal türev); 1PL'de ortak a ayrıca */
      let fark = 0;
      for (let j = 0; j < J; j++) { const serbestA = model === '2pl' || model === 'grm', x0 = serbestA ? [a[j], ...b[j]] : b[j].slice();
        const f = (x) => { const aj = serbestA ? x[0] : a[j], bj = serbestA ? x.slice(1) : x; for (let k = 1; k < bj.length; k++) if (bj[k] <= bj[k - 1]) return -1e300; if (aj <= 0.01) return -1e300; return lli(j, aj, bj, r[j]); };
        const x = newton(f, x0); fark = Math.max(fark, ...x.map((v, k) => Math.abs(v - x0[k]))); if (serbestA) { a[j] = x[0]; b[j] = x.slice(1); } else b[j] = x; }
      if (model === '1pl') { const f = (x) => (x[0] <= 0.01 ? -1e300 : sum(b.map((bj, j) => lli(j, x[0], bj, r[j])))), x = newton(f, [a[0]]); fark = Math.max(fark, Math.abs(x[0] - a[0])); a = a.map(() => x[0]); }
      if (Math.abs(llYeni - ll) < 1e-7 && fark < 1e-5) { ll = llYeni; yak = true; break; } ll = llYeni; }
    /* EAP ve son E adımı */
    post = Y.map((y) => { const L = IZ.w.slice(); for (let q = 0; q < Q; q++) for (let j = 0; j < J; j++) if (y[j] != null) L[q] *= grmP(a[j], b[j], IZ.q[q])[y[j]]; const s = sum(L); return { L: L.map((v) => v / s), m: s }; });
    ll = sum(post.map((p) => Math.log(p.m)));
    const teta = post.map((p) => sum(p.L.map((v, q) => v * IZ.q[q]))), psd = post.map((p, i) => Math.sqrt(sum(p.L.map((v, q) => v * (IZ.q[q] - teta[i]) ** 2))));
    const mt = sum(teta) / n, vt = sum(teta.map((t) => (t - mt) ** 2)) / (n - 1), ep = sum(psd.map((s) => s * s)) / n, guv = vt / (vt + ep);
    /* uyum: EAP θ ile infit / outfit MNSQ */
    const uyum = Array.from({ length: J }, (_, j) => { let o = 0, nu = 0, pay = 0, payda = 0; Y.forEach((y, i) => { if (y[j] == null) return; const P = grmP(a[j], b[j], teta[i]), E = sum(P.map((p, k) => k * p)), W = sum(P.map((p, k) => (k - E) ** 2 * p)); o += (y[j] - E) ** 2 / W; nu++; pay += (y[j] - E) ** 2; payda += W; }); return { outfit: o / nu, infit: pay / payda, n: nu }; });
    const np = model === 'rasch' ? sum(K.map((k) => k - 1)) : model === '1pl' ? sum(K.map((k) => k - 1)) + 1 : sum(K.map((k) => k)); const AIC = -2 * ll + 2 * np, BIC = -2 * ll + np * Math.log(n);
    return { model, a, b, K, teta, psd, guv, ll, AIC, BIC, np, iter, yak, uyum, n, J, bilgi: (t) => a.map((aj, j) => maddeBilgi(aj, b[j], t)) }; }
  function maddeBilgi(a, b, t) { const ps = [1, ...b.map((bk) => lg(a * (t - bk))), 0], d = ps.map((p) => a * p * (1 - p)); let I = 0; for (let k = 0; k < ps.length - 1; k++) { const P = Math.max(ps[k] - ps[k + 1], 1e-300), dP = d[k] - d[k + 1]; I += (dP * dP) / P; } return I; }
  /* çok boyutlu Newton–Raphson (merkezî fark türevleri, adım yarılama) */
  function newton(f, x0) { let x = x0.slice(), fx = f(x); const p = x.length, h = 1e-4;
    for (let it = 0; it < 30; it++) { const g = new Array(p), H = Array.from({ length: p }, () => new Array(p));
      for (let i = 0; i < p; i++) { const xp = x.slice(), xm = x.slice(); xp[i] += h; xm[i] -= h; const fp = f(xp), fm = f(xm); g[i] = (fp - fm) / (2 * h); H[i][i] = (fp - 2 * fx + fm) / (h * h); }
      for (let i = 0; i < p; i++) for (let k = i + 1; k < p; k++) { const a = x.slice(), b2 = x.slice(), c = x.slice(), d = x.slice(); a[i] += h; a[k] += h; b2[i] += h; b2[k] -= h; c[i] -= h; c[k] += h; d[i] -= h; d[k] -= h; H[i][k] = H[k][i] = (f(a) - f(b2) - f(c) + f(d)) / (4 * h * h); }
      let adim; try { adim = ters(H.map((r) => r.map((v) => -v))).map((r) => sum(r.map((v, k) => v * g[k]))); } catch (e) { adim = g.map((v) => v * 0.01); }
      if (adim.some((v) => !isFinite(v))) adim = g.map((v) => v * 0.01);
      let s = 1, xn, fn; for (let k = 0; k < 20; k++) { xn = x.map((v, i) => v + s * adim[i]); fn = f(xn); if (fn >= fx) break; s /= 2; }
      if (!(fn >= fx)) break; const deg = Math.max(...xn.map((v, i) => Math.abs(v - x[i]))); x = xn; fx = fn; if (deg < 1e-8) break; }
    return x; }

  /* ======================= fsQCA ======================= */
  /* doğrudan kalibrasyon (Ragin, 2008): tam dışı → log-odds −3, geçiş → 0, tam içi → +3 */
  function kalibre(x, dis, gec, ici) { if (x == null || !isFinite(x)) return null; const ters2 = ici < dis, d = ters2 ? -1 : 1; const lo = d * (x - gec) >= 0 ? (3 * (x - gec)) / (ici - gec) : (-3 * (gec - x)) / (gec - dis); return Math.exp(lo) / (1 + Math.exp(lo)); }
  const mn = (a, b) => (a < b ? a : b);
  function gereklilik(X, Y) { const sy = sum(Y), sx = sum(X), si = sum(X.map((x, i) => mn(x, Y[i]))); return { tutarlilik: si / sy, kapsama: si / sx, ron: sum(X.map((x) => 1 - x)) / sum(X.map((x, i) => 1 - mn(x, Y[i]))) }; }
  function yeterlilik(T, Y) { const st = sum(T), si = sum(T.map((t, i) => mn(t, Y[i]))), sy = sum(Y), sni = sum(T.map((t, i) => mn(t, mn(Y[i], 1 - Y[i])))); return { tutarlilik: si / st, kapsama: si / sy, pri: (si - sni) / (st - sni) }; }
  /* koşul matrisi C: n × k üyelik; satır (0/1 dizgesi) üyeliği */
  const satirUye = (c, kod) => c.reduce((m, x, j) => mn(m, kod[j] === '1' ? x : 1 - x), 1);
  function dogruluk(C, Y, ops = {}) { const n = C.length, k = C[0].length, frek = ops.frek ?? 1, tut = ops.tut ?? 0.8, pri = ops.pri ?? 0, satirlar = [];
    for (let r = 0; r < 2 ** k; r++) { const kod = r.toString(2).padStart(k, '0'), M = C.map((c) => satirUye(c, kod)), vakalar = M.map((m, i) => (m > 0.5 ? i : -1)).filter((i) => i >= 0), y = yeterlilik(M, Y);
      satirlar.push({ kod, n: vakalar.length, vakalar, tut: y.tutarlilik, pri: y.pri, sonuc: vakalar.length >= frek ? (y.tutarlilik >= tut - 1e-12 && y.pri >= pri - 1e-12 ? 1 : 0) : null }); }
    return satirlar; }
  /* Quine–McCluskey: terimler '0','1','-' dizgeleri */
  function asalCikar(birler, umursanmaz) { let grup = [...new Set([...birler, ...umursanmaz])], asal = new Set();
    while (grup.length) { const kul = new Set(), yeni = new Set(); for (let i = 0; i < grup.length; i++) for (let j = i + 1; j < grup.length; j++) { const a = grup[i], b = grup[j]; let fark = -1, say = 0; for (let t = 0; t < a.length; t++) if (a[t] !== b[t]) { say++; fark = t; if (say > 1) break; } if (say === 1 && a[fark] !== '-' && b[fark] !== '-') { yeni.add(a.slice(0, fark) + '-' + a.slice(fark + 1)); kul.add(a); kul.add(b); } }
      grup.forEach((g) => { if (!kul.has(g)) asal.add(g); }); grup = [...yeni]; }
    return [...asal]; }
  const kapsar = (terim, kod) => [...terim].every((c, i) => c === '-' || c === kod[i]);
  /* asal içerenler tablosu: en az terimli bütün kapsamalar (Petrick, sınırlı arama) */
  function kapsamaSec(asallar, birler) { const ilgili = asallar.filter((p) => birler.some((m) => kapsar(p, m))); if (!birler.length) return [[]];
    const zorunlu = new Set(); birler.forEach((m) => { const c = ilgili.filter((p) => kapsar(p, m)); if (c.length === 1) zorunlu.add(c[0]); });
    const kalan = birler.filter((m) => ![...zorunlu].some((p) => kapsar(p, m))), aday = ilgili.filter((p) => !zorunlu.has(p) && kalan.some((m) => kapsar(p, m)));
    if (!kalan.length) return [[...zorunlu]];
    const literal = (p) => [...p].filter((c) => c !== '-').length;
    for (let boy = 1; boy <= Math.min(aday.length, 8); boy++) { const sonuc = []; const gez = (bas, sec) => { if (sec.length === boy) { if (kalan.every((m) => sec.some((p) => kapsar(p, m)))) sonuc.push(sec.slice()); return; } for (let i = bas; i < aday.length; i++) { sec.push(aday[i]); gez(i + 1, sec); sec.pop(); } }; gez(0, []);
      if (sonuc.length) { const enAz = Math.min(...sonuc.map((s) => sum(s.map(literal)))); return sonuc.filter((s) => sum(s.map(literal)) === enAz).slice(0, 8).map((s) => [...zorunlu, ...s]); } }
    return [[...zorunlu, ...aday]]; }
  function terimUye(C, t) { return C.map((c) => [...t].reduce((m, ch, j) => (ch === '-' ? m : mn(m, ch === '1' ? c[j] : 1 - c[j])), 1)); }
  function cozumOlc(C, Y, terimler) { const uyeler = terimler.map((t) => terimUye(C, t)), cozum = C.map((_, i) => Math.max(0, ...uyeler.map((u) => u[i]))), sy = sum(Y), cy = sum(cozum.map((v, i) => mn(v, Y[i])));
    return { terimler: terimler.map((t, k) => { const y = yeterlilik(uyeler[k], Y), digeri = C.map((_, i) => Math.max(0, ...uyeler.filter((_, m) => m !== k).map((u) => u[i]))); return { t, tut: y.tutarlilik, kap: y.kapsama, tek: (cy - sum(digeri.map((v, i) => mn(v, Y[i])))) / sy, vakalar: uyeler[k].map((u, i) => (u > 0.5 && Y[i] > 0.5 ? i : -1)).filter((i) => i >= 0) }; }), tut: cy / sum(cozum), kap: cy / sy }; }
  /* ara çözüm (Ragin ve Sonnett, 2005): karmaşık terim ∪ onu kapsayan yalın asaldan; beklentiye ters düşen literaller atılır */
  function araCozum(karmasik, yalin, beklenti) { const sonuc = new Set();
    karmasik.forEach((c) => { const ustler = yalin.filter((p) => kapsarTerim(p, c)); (ustler.length ? ustler : [c]).forEach((p) => { let t = ''; for (let j = 0; j < c.length; j++) { const l = c[j], e = beklenti[j]; t += l === '-' ? '-' : p[j] !== '-' ? l : e === '1' || e === '0' ? (l === e ? l : '-') : l; } sonuc.add(t); }); });
    const L = [...sonuc]; return L.filter((t) => !L.some((u) => u !== t && kapsarTerim(u, t))); }
  const kapsarTerim = (ust, alt) => [...ust].every((c, i) => c === '-' || c === alt[i]);
  function fsqca(C, Y, adlar, ops = {}) { const TT = dogruluk(C, Y, ops), birler = TT.filter((r) => r.sonuc === 1).map((r) => r.kod), sifir = TT.filter((r) => r.sonuc === 0).map((r) => r.kod), kalan = TT.filter((r) => r.sonuc === null).map((r) => r.kod);
    if (!birler.length) return { TT, birler, sifir, kalan, bos: true };
    const kA = asalCikar(birler, []), yA = asalCikar(birler, kalan).filter((p) => !sifir.some((z) => kapsar(p, z)));
    const kSec = kapsamaSec(kA, birler), ySec = kapsamaSec(yA, birler); const bek = ops.beklenti || adlar.map(() => '-');
    const ara = kSec.map((k) => { const a = araCozum(k, ySec[0], bek); return kapsamaSec(a, birler)[0]; });
    const olc = (L) => L.map((terimler) => Object.assign(cozumOlc(C, Y, terimler), { yazi: terimler.map((t) => yaz(t, adlar)).join(' + ') }));
    return { TT, birler, sifir, kalan, karmasik: olc(kSec), yalin: olc(ySec), ara: olc(ara), yaz: (t) => yaz(t, adlar) }; }
  const yaz = (t, adlar) => [...t].map((c, j) => (c === '-' ? null : c === '1' ? adlar[j] : '~' + adlar[j])).filter(Boolean).join('*') || '1';

  /* ======================= Nitel ======================= */
  const DUR = new Set('ve veya ile ama fakat ancak çünkü ki de da bu şu o bir iki için gibi kadar daha çok en ne mi mı mu mü ise ya yani hem her hiç bazı biz siz onlar ben sen olan olarak oldu olduğu olur olması var yok değil diye göre sonra önce şey şekilde kendi bunu şunu onu bunun onun ayrıca sadece yalnız tüm bütün the and or of to in a an is are for on with that this it as be by'.split(' '));
  const kodlar = (s, ayr = /[;|\n]/) => String(s ?? '').split(ayr).map((x) => x.trim()).filter(Boolean);
  const tema = (kod, ayr = ':') => { const i = kod.indexOf(ayr); return i > 0 ? [kod.slice(0, i).trim(), kod.slice(i + ayr.length).trim()] : ['(Temasız)', kod]; };
  function kodSiklik(K1, kisi) { const m = new Map(); K1.forEach((ks, i) => [...new Set(ks)].forEach((k) => { if (!m.has(k)) m.set(k, { n: 0, kisi: new Set() }); const o = m.get(k); o.n++; if (kisi) o.kisi.add(kisi[i]); })); return [...m.entries()].map(([k, o]) => ({ kod: k, n: o.n, kisi: o.kisi.size })).sort((a, b) => b.n - a.n || a.kod.localeCompare(b.kod, 'tr')); }
  function esOlusum(K1, liste) { const ix = new Map(liste.map((k, i) => [k, i])), M = liste.map(() => new Array(liste.length).fill(0)); K1.forEach((ks) => { const u = [...new Set(ks)].filter((k) => ix.has(k)); u.forEach((a) => u.forEach((b) => { M[ix.get(a)][ix.get(b)]++; })); }); return M; }
  function uyum(K1, K2) { const liste = [...new Set([...K1.flat(), ...K2.flat()])].sort((a, b) => a.localeCompare(b, 'tr')), n = K1.length;
    const kod = liste.map((k) => { let a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < n; i++) { const x = K1[i].includes(k), y = K2[i].includes(k); if (x && y) a++; else if (x) b++; else if (y) c++; else d++; } const po = (a + d) / n, pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n); return { kod: k, a, b, c, d, po, kappa: pe === 1 ? (po === 1 ? 1 : 0) : (po - pe) / (1 - pe) }; });
    let uz = 0, ay = 0; for (let i = 0; i < n; i++) { const s1 = new Set(K1[i]), s2 = new Set(K2[i]); s1.forEach((k) => (s2.has(k) ? uz++ : ay++)); s2.forEach((k) => { if (!s1.has(k)) ay++; }); }
    return { kod, mh: uz + ay ? uz / (uz + ay) : 1, uzlasma: uz, ayrilik: ay, ortKappa: kod.length ? sum(kod.map((x) => x.kappa)) / kod.length : NaN }; }
  const kucuk = (s) => String(s).toLocaleLowerCase('tr');
  function kelimeler(metin, ops = {}) { const min = ops.min ?? 3, dur = ops.dur || DUR; return kucuk(metin).replace(/[^\p{L}\p{N}\s'’-]/gu, ' ').split(/\s+/).map((w) => w.replace(/^['’-]+|['’-]+$/g, '').replace(/['’].*$/, '')).filter((w) => w.length >= min && !dur.has(w) && !/^\d+$/.test(w)); }
  function kelimeSiklik(metinler, ops = {}) { const m = new Map(), bi = new Map(); metinler.forEach((t) => { const w = kelimeler(t, ops); w.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); for (let i = 0; i + 1 < w.length; i++) { const k = w[i] + ' ' + w[i + 1]; bi.set(k, (bi.get(k) || 0) + 1); } }); const s = (M) => [...M.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')); return { tek: s(m), cift: s(bi).filter((x) => x[1] > 1), toplam: sum([...m.values()]) }; }

  /* ======================= Bibliyometri ======================= */
  const ULKE = { 'peoples r china': 'China', 'pr china': 'China', 'usa': 'USA', 'united states': 'USA', 'england': 'United Kingdom', 'scotland': 'United Kingdom', 'wales': 'United Kingdom', 'north ireland': 'United Kingdom', 'u arab emirates': 'United Arab Emirates', 'turkey': 'Türkiye', 'turkiye': 'Türkiye', 'türkiye': 'Türkiye', 'south korea': 'South Korea', 'republic of korea': 'South Korea', 'russian federation': 'Russia' };
  function ulkeAl(adres) { let s = String(adres || '').replace(/\[[^\]]*\]/g, '').trim().replace(/\.$/, ''); const parca = s.split(',').map((x) => x.trim()).filter(Boolean); if (!parca.length) return null; let u = parca[parca.length - 1]; if (/\bUSA$/i.test(u) || /^[A-Z]{2} \d{5}/.test(u)) return 'USA'; u = u.replace(/^\d+\s*/, ''); const k = u.toLowerCase(); return ULKE[k] || u.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\b(Of|And)\b/g, (c) => c.toLowerCase()); }
  /* WoS düz metin (FN/VR … ER) */
  function wos(metin) { const kayit = []; let o = null, son = null; String(metin).replace(/\r/g, '').split('\n').forEach((sat) => { if (/^ER\b/.test(sat)) { if (o) kayit.push(o); o = null; return; } const m = sat.match(/^([A-Z][A-Z0-9]) (.*)$/); if (m) { if (m[1] === 'PT') o = {}; if (!o) return; son = m[1]; (o[son] = o[son] || []).push(m[2]); } else if (o && son && /^ {3}/.test(sat)) o[son].push(sat.trim()); });
    return kayit.map((r) => { const j = (t, ay = '; ') => (r[t] || []).join(ay); const adres = (r.C1 || []).map((a) => a.replace(/^\[[^\]]*\]\s*/, ''));
      return { yazar: (r.AU || []).map((x) => x.trim()), baslik: j('TI', ' '), kaynak: j('SO', ' '), yil: +(r.PY || [''])[0] || null, anahtar: kodlar(j('DE', ' '), /;/), ek: kodlar(j('ID', ' '), /;/), atif: +((r.TC || r.Z9 || ['0'])[0]) || 0, doi: j('DI', ''), tur: j('DT', ''), ulke: [...new Set(adres.map(ulkeAl).filter(Boolean))] }; }); }
  /* Scopus CSV (satır dizisi, ilk satır başlık) */
  function scopus(satirlar) { const H = satirlar[0].map((h) => String(h).replace(/^\uFEFF/, '').trim().toLowerCase()), s = (r, ad) => { const i = H.indexOf(ad); return i >= 0 ? String(r[i] ?? '').trim() : ''; };
    if (!H.includes('title') || !H.includes('year')) throw new Error('Scopus CSV başlıkları bulunamadı (Title, Year).');
    return satirlar.slice(1).filter((r) => r.length > 1 && s(r, 'title')).map((r) => { const au = s(r, 'authors'); const yazar = au.includes(';') ? au.split(';').map((x) => x.trim()).filter(Boolean) : au.split(/\.,\s+/).map((x, i, a) => (i < a.length - 1 ? x + '.' : x).trim()).filter(Boolean);
      return { yazar: yazar.filter((x) => !/^\[No author/i.test(x)), baslik: s(r, 'title'), kaynak: s(r, 'source title'), yil: +s(r, 'year') || null, anahtar: kodlar(s(r, 'author keywords'), /;/), ek: kodlar(s(r, 'index keywords'), /;/), atif: +s(r, 'cited by') || 0, doi: s(r, 'doi'), tur: s(r, 'document type'), ulke: [...new Set(s(r, 'affiliations').split(';').map(ulkeAl).filter(Boolean))] }; }); }
  const say = (dizi) => { const m = new Map(); dizi.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'tr')); };
  function hIndeks(atiflar) { const s = atiflar.slice().sort((a, b) => b - a); let h = 0; while (h < s.length && s[h] >= h + 1) h++; let g = 0, t = 0; for (let i = 0; i < s.length; i++) { t += s[i]; if (t >= (i + 1) ** 2) g = i + 1; } return { h, g }; }
  /* Lotka: yazar başına yayın sayısı dağılımı; Bradford: kaynakları üç eşit makale bölgesine ayırma */
  function lotka(yazarlar) { const n = say(yazarlar.flat()).map((x) => x[1]), d = say(n).sort((a, b) => a[0] - b[0]), y1 = (d.find((x) => x[0] === 1) || [1, 0])[1]; return d.map(([k, f]) => ({ yayin: k, yazar: f, oran: f / n.length, beklenen: y1 / (k * k) })); }
  function bradford(kaynaklar) { const s = say(kaynaklar.filter(Boolean)), T = sum(s.map((x) => x[1])); let t = 0; return s.map(([ad, f], i) => { const once = t; t += f; return { ad, f, sira: i + 1, bolge: once < T / 3 - 1e-9 ? 1 : once < (2 * T) / 3 - 1e-9 ? 2 : 3 }; }); }
  function esAg(kayitAlan, ust = 30, esik = 1) { const top = say(kayitAlan.flat()).slice(0, ust).map((x) => x[0]), ix = new Map(top.map((k, i) => [k, i])), M = new Map();
    kayitAlan.forEach((L) => { const u = [...new Set(L)].filter((k) => ix.has(k)); for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { const a = ix.get(u[i]), b = ix.get(u[j]), k = a < b ? a + ',' + b : b + ',' + a; M.set(k, (M.get(k) || 0) + 1); } });
    const kenar = [...M.entries()].filter((e) => e[1] >= esik).map(([k, w]) => { const [a, b] = k.split(',').map(Number); return { a, b, w }; }), freq = new Map(say(kayitAlan.flat())); return { dugum: top.map((k) => ({ ad: k, n: freq.get(k) })), kenar }; }
  /* kuvvete dayalı yerleşim (Fruchterman–Reingold, tohumlu: her çizimde aynı) */
  function yerlesim(ag, W = 640, H = 420) { const n = ag.dugum.length; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); const P = ag.dugum.map((_, i) => ({ x: W / 2 + (W / 3) * Math.cos((2 * Math.PI * i) / n) + rnd() * 10, y: H / 2 + (H / 3) * Math.sin((2 * Math.PI * i) / n) + rnd() * 10 })), k = Math.sqrt((W * H) / Math.max(n, 1)) * 0.6;
    for (let it = 0; it < 250; it++) { const t = 30 * (1 - it / 250) + 1, D = P.map(() => ({ x: 0, y: 0 })); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d = Math.max(Math.hypot(dx, dy), 0.1), f = (k * k) / d; D[i].x += (dx / d) * f; D[i].y += (dy / d) * f; D[j].x -= (dx / d) * f; D[j].y -= (dy / d) * f; }
      ag.kenar.forEach(({ a, b, w }) => { const dx = P[a].x - P[b].x, dy = P[a].y - P[b].y, d = Math.max(Math.hypot(dx, dy), 0.1), f = ((d * d) / k) * Math.min(1 + Math.log(w), 3); D[a].x -= (dx / d) * f; D[a].y -= (dy / d) * f; D[b].x += (dx / d) * f; D[b].y += (dy / d) * f; });
      P.forEach((p, i) => { const d = Math.max(Math.hypot(D[i].x, D[i].y), 0.1); p.x += (D[i].x / d) * Math.min(d, t); p.y += (D[i].y / d) * Math.min(d, t); p.x = Math.min(W - 40, Math.max(40, p.x)); p.y = Math.min(H - 20, Math.max(20, p.y)); }); }
    return P; }

  return { sum, sira, spearman, ters, kesir, ckkv: { entropi, critic, topsis, vikor, moora, ahp, ahpTek, dematel, bloklar, RI }, irt: { irt, grmP, maddeBilgi, IZ }, qca: { kalibre, gereklilik, yeterlilik, dogruluk, asalCikar, kapsamaSec, araCozum, cozumOlc, fsqca, yaz }, nitel: { kodlar, tema, kodSiklik, esOlusum, uyum, kelimeler, kelimeSiklik, DUR }, biblio: { wos, scopus, ulkeAl, say, hIndeks, lotka, bradford, esAg, yerlesim } };
})();
if (typeof module !== 'undefined') module.exports = KARAR;
