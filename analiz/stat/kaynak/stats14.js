/* ===== Acadex Stat — Faz 14 istatistik çekirdeği: makine öğrenmesi (28.12.2026) =====
   ST.ml.olcutIki / olcutCok / olcutReg : başarım ölçütleri      kat : tohumlu (tabakalı) katlar
   enet, enetYol, enetCV : ridge, lasso, elastik ağ (amaç işlevi scikit-learn tanımı; λ seçimi en küçük hata ve 1 SH kuralı)
   agac : ikili ağaç (Gini / kareler toplamı)   orman : rastgele orman, torba dışı hata, permütasyon önemi   gbm : gradyan artırma
   shap : ağaçlar için kesin (girişimsel) SHAP; değişken = grup, kukla sütunlar tek değişken sayılır     nb, dbscan
   Sütun biçimi: C = [Float64Array …], G = sütunun değişken (grup) numarası.
   Referans: hocaların paketi (MO-*); scikit-learn, shap. tests/analiz-ml.js */
Object.assign(ST, { ml: (() => {
  'use strict';
  const { mean, sum } = ST, dizi = (n, f) => Array.from({ length: n }, (_, i) => f(i)), sig = (f) => 1 / (1 + Math.exp(-f)), kirp = (p) => Math.min(1 - 1e-15, Math.max(1e-15, p));
  const karis = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- ölçütler ---------- */
  function auc(y, p) { const ix = dizi(y.length, (i) => i).sort((a, b) => p[a] - p[b]); let R = 0, n1 = 0; for (let i = 0; i < ix.length;) { let j = i; while (j < ix.length && p[ix[j]] === p[ix[i]]) j++; for (let q = i; q < j; q++) if (y[ix[q]]) { R += (i + j + 1) / 2; n1++; } i = j; } const n0 = y.length - n1; return n1 && n0 ? (R - n1 * (n1 + 1) / 2) / (n1 * n0) : NaN; }
  function olcutIki(y, p, esik = .5) { let TP = 0, TN = 0, FP = 0, FN = 0, L = 0, B = 0; y.forEach((v, i) => { const h = p[i] >= esik; if (v) h ? TP++ : FN++; else h ? FP++ : TN++; const q = kirp(p[i]); L -= v ? Math.log(q) : Math.log(1 - q); B += (p[i] - v) ** 2; });
    const n = y.length, kes = TP / (TP + FP), duy = TP / (TP + FN), ozg = TN / (TN + FP), pay = Math.sqrt((TP + FP) * (TP + FN) * (TN + FP) * (TN + FN)); return { n, TP, TN, FP, FN, dog: (TP + TN) / n, kes, duy, ozg, f1: 2 * TP / (2 * TP + FP + FN), mcc: pay ? (TP * TN - FP * FN) / pay : NaN, den: (duy + ozg) / 2, ll: L / n, brier: B / n, auc: auc(y, p) }; }
  /* P: gözlem × sınıf olasılıkları */
  const enb = (r) => { let e = 0; for (let k = 1; k < r.length; k++) if (r[k] > r[e]) e = k; return e; };
  function olcutCok(y, P, K) { const h = P.map(enb), C = dizi(K, () => new Array(K).fill(0)); let L = 0; y.forEach((v, i) => { C[v][h[i]]++; L -= Math.log(kirp(P[i][v])); }); const ks = dizi(K, (k) => k), st = ks.map((k) => sum(C.map((r) => r[k]))), sr = C.map(sum), var2 = ks.filter((k) => sr[k]); return { n: y.length, h, C, dog: sum(ks.map((k) => C[k][k])) / y.length, den: mean(var2.map((k) => C[k][k] / sr[k])), f1: mean(ks.map((k) => (sr[k] + st[k] ? 2 * C[k][k] / (sr[k] + st[k]) : 0))), ll: L / y.length }; }
  function olcutReg(y, f) { const m = mean(y); let s = 0, a = 0, t = 0; y.forEach((v, i) => { const e = v - f[i]; s += e * e; a += Math.abs(e); t += (v - m) ** 2; }); return { n: y.length, rmse: Math.sqrt(s / y.length), mae: a / y.length, r2: 1 - s / t }; }

  /* ---------- katlar: sinif = true ise her sınıf katlara eşit dağıtılır ---------- */
  function kat(y, K, tohum, sinif) { const r = ST.rng(tohum), f = new Array(y.length); if (!sinif) karis(dizi(y.length, (i) => i), r).forEach((i, q) => { f[i] = q % K; }); else { let bas = 0; [...new Set(y)].sort((a, b) => a - b).forEach((c) => { const ix = karis(dizi(y.length, (i) => i).filter((i) => y[i] === c), r); ix.forEach((i, q) => { f[i] = (bas + q) % K; }); bas = (bas + ix.length) % K; }); } return f; }

  /* ---------- ridge, lasso, elastik ağ: 1/(2n) Σ(y − Xβ)² + λ[α Σ|β| + (1 − α)/2 Σβ²] ---------- */
  const olcek = (C, ix) => C.map((c) => { let m = 0; ix.forEach((i) => { m += c[i]; }); m /= ix.length; let s = 0; ix.forEach((i) => { s += (c[i] - m) ** 2; }); return { m, s: Math.sqrt(s / ix.length) }; });
  function hazir(C, y, ix) { const n = ix.length, O = olcek(C, ix), ym = mean(ix.map((i) => y[i])), Z = C.map((c, j) => Float64Array.from(ix, (i) => (O[j].s > 1e-12 ? (c[i] - O[j].m) / O[j].s : 0))), p = C.length, S = dizi(p, () => new Float64Array(p)), q = new Float64Array(p); for (let j = 0; j < p; j++) { for (let k = 0; k <= j; k++) { let s = 0; for (let i = 0; i < n; i++) s += Z[j][i] * Z[k][i]; S[j][k] = S[k][j] = s / n; } let s = 0; for (let i = 0; i < n; i++) s += Z[j][i] * (y[ix[i]] - ym); q[j] = s / n; } return { O, ym, S, q, p, n }; }
  function enet(H, lam, alf, b0, tol = 1e-10, enc = 20000) { const { S, q, p } = H, b = b0 ? Float64Array.from(b0) : new Float64Array(p), u = Float64Array.from(q); let tur = 0; for (let j = 0; j < p; j++) if (b[j]) for (let k = 0; k < p; k++) u[k] -= S[k][j] * b[j];
    for (; tur < enc;) { tur++; let en = 0; for (let j = 0; j < p; j++) { if (!(S[j][j] > 0)) continue; const z = u[j] + S[j][j] * b[j], y = Math.sign(z) * Math.max(Math.abs(z) - lam * alf, 0) / (S[j][j] + lam * (1 - alf)), d = y - b[j]; if (d) { for (let k = 0; k < p; k++) u[k] -= S[k][j] * d; b[j] = y; en = Math.max(en, Math.abs(d)); } } if (en < tol) break; } return { b, tur }; }
  const ozgun = (H, b) => { const w = Array.from(b, (v, j) => (H.O[j].s > 1e-12 ? v / H.O[j].s : 0)); return { w, c: H.ym - sum(w.map((v, j) => v * H.O[j].m)) }; };
  const lamMax = (H, alf) => Math.max(...H.q.map(Math.abs)) / Math.max(alf, 1e-3); /* ridge'de α yerine .001 */
  const izgara = (H, alf, m = 100) => { const a = lamMax(H, alf); return dizi(m, (i) => a * Math.pow(.001, i / (m - 1))); };
  const enetYol = (H, L, alf, tol = 1e-8) => { let b = null; return L.map((l) => (b = enet(H, l, alf, b, tol).b)); };
  const enetTahmin = (C, w, c, i) => { let s = c; for (let j = 0; j < w.length; j++) s += w[j] * C[j][i]; return s; };
  function enetCV(C, y, ix, alf, f, K) { const H = hazir(C, y, ix), L = izgara(H, alf), E = []; for (let k = 0; k < K; k++) { const eg = ix.filter((_, q) => f[q] !== k), si = ix.filter((_, q) => f[q] === k); if (!si.length) continue; const h = hazir(C, y, eg); E.push(enetYol(h, L, alf).map((b) => { const { w, c } = ozgun(h, b); return mean(si.map((i) => (y[i] - enetTahmin(C, w, c, i)) ** 2)); })); }
    const m = L.map((_, i) => mean(E.map((e) => e[i]))), sh = L.map((_, i) => Math.sqrt(sum(E.map((e) => (e[i] - m[i]) ** 2)) / (E.length - 1) / E.length)); let en = 0; m.forEach((v, i) => { if (v < m[en]) en = i; }); const bir = m.findIndex((v) => v <= m[en] + sh[en]); return { H, L, m, sh, en, bir }; }

  /* ---------- ağaç: düz diziler (f < 0 yaprak) ---------- */
  const sirala = (C) => C.map((c) => { const u = Float64Array.from(new Set(c)).sort(), h = new Map(); u.forEach((v, i) => h.set(v, i)); return { u, r: Int32Array.from(c, (v) => h.get(v)) }; });
  /* o: { derin, yaprak, mtry, r, G, K } ; K = 0 regresyon (y sayı), K ≥ 2 sınıflama (y kod) */
  function agac(R, y, ix, o) {
    const K = o.K || 0, yap = o.yaprak || 1, derin = o.derin || Infinity, nG = Math.max(...o.G) + 1, uye = dizi(nG, () => []); o.G.forEach((g, j) => uye[g].push(j)); const mt = Math.min(o.mtry || nG, nG), T = { f: [], t: [], l: [], r: [], v: [], n: [], k: [] }, mU = Math.max(...R.map((q) => q.u.length)), sy = new Int32Array(mU), tp = new Float64Array(K ? mU * K : mU), I = Int32Array.from(ix), ara = new Int32Array(I.length), sG = dizi(nG, (g) => g), an = new Float64Array(I.length), N1 = I.length + 1;
    const ekle = (a, b, d) => { const id = T.f.length, n = b - a; let top = 0, kare = 0, saf = true; const c = K ? new Float64Array(K) : null; for (let i = a; i < b; i++) { const v = y[I[i]]; if (K) c[v]++; else { top += v; kare += v * v; } if (v !== y[I[a]]) saf = false; }
      T.f.push(-1); T.t.push(0); T.l.push(-1); T.r.push(-1); T.n.push(n); T.k.push(0); T.v.push(K ? Array.from(c, (v) => v / n) : top / n); if (saf || d >= derin || n < 2 * yap || n < 2) return id; if (!K && kare / n - (top / n) ** 2 <= 1e-15 * Math.max(1, kare / n)) return id;
      let en = -Infinity, ef = -1, et = 0; if (o.r && mt < nG) karis(sG, o.r); let bakilan = 0;
      for (let q = 0; q < nG && (bakilan < mt || ef < 0); q++) { bakilan++; for (const j of uye[sG[q]]) {
        const { u, r } = R[j], hist = u.length <= 30 * n; let S0 = null, m = 0; if (hist) { sy.fill(0, 0, u.length); tp.fill(0, 0, K ? u.length * K : u.length); for (let i = a; i < b; i++) { const z = r[I[i]]; sy[z]++; if (K) tp[z * K + y[I[i]]]++; else tp[z] += y[I[i]]; } } else { for (let i = a; i < b; i++) an[i - a] = r[I[i]] * N1 + (i - a); S0 = an.subarray(0, n).sort(); }
        let nl = 0, sl = 0, onc = -1; const cl = K ? new Float64Array(K) : null; const dene = (z) => { if (onc >= 0 && nl >= yap && n - nl >= yap) { let g; if (K) { let x = 0, w = 0; for (let k = 0; k < K; k++) { x += cl[k] * cl[k]; w += (c[k] - cl[k]) ** 2; } g = x / nl + w / (n - nl); } else g = sl * sl / nl + (top - sl) ** 2 / (n - nl); if (g > en + 1e-12 * Math.abs(en === -Infinity ? 0 : en)) { en = g; ef = j; const e = (u[onc] + u[z]) / 2; et = e < u[z] ? e : u[onc]; } } };
        if (hist) for (let z = 0; z < u.length; z++) { if (!sy[z]) continue; dene(z); nl += sy[z]; if (K) for (let k = 0; k < K; k++) cl[k] += tp[z * K + k]; else sl += tp[z]; onc = z; }
        else while (m < n) { const z = Math.floor(S0[m] / N1); dene(z); while (m < n && Math.floor(S0[m] / N1) === z) { const v = y[I[a + (S0[m] - z * N1)]]; if (K) cl[v]++; else sl += v; nl++; m++; } onc = z; } } }
      if (ef < 0) return id; const { u, r } = R[ef]; let x = a, z = 0; for (let i = a; i < b; i++) { const w = I[i]; if (u[r[w]] <= et) I[x++] = w; else ara[z++] = w; } for (let i = 0; i < z; i++) I[x + i] = ara[i];
      T.f[id] = ef; T.t[id] = et; T.k[id] = en - (K ? sum(Array.from(c, (v) => v * v)) / n : top * top / n); T.l[id] = ekle(a, x, d + 1); T.r[id] = ekle(x, b, d + 1); return id; };
    ekle(0, I.length, 0); return T; }
  const yaprakNo = (T, C, i) => { let k = 0; while (T.f[k] >= 0) k = C[T.f[k]][i] <= T.t[k] ? T.l[k] : T.r[k]; return k; };

  /* ---------- rastgele orman: her ağaç bir oy (sınıflama) ya da yaprak ortalaması (regresyon) ---------- */
  function orman(C, y, o) {
    const n = y.length, K = o.K || 0, r = ST.rng(o.tohum ?? 1), R = sirala(C), nG = Math.max(...o.G) + 1, mtry = Math.min(nG, o.mtry || Math.max(1, Math.floor(K ? Math.sqrt(nG) : nG / 3))), T = [], oy = dizi(n, () => (K ? new Float64Array(K) : 0)), kac = new Int32Array(n), H = [], on = dizi(nG, () => []);
    for (let b = 0; b < o.agac; b++) { const ic = new Uint8Array(n), ix = o.torba === false ? dizi(n, (i) => i) : dizi(n, () => { const i = Math.floor(r() * n); ic[i] = 1; return i; }), A = agac(R, y, ix, { ...o, mtry, r }); if (K) A.v = A.v.map(enb); T.push(A); if (o.torba === false) continue;
      const dis = dizi(n, (i) => i).filter((i) => !ic[i]); if (!dis.length) continue; const pr = dis.map((i) => A.v[yaprakNo(A, C, i)]); dis.forEach((i, q) => { if (K) oy[i][pr[q]]++; else oy[i] += pr[q]; kac[i]++; });
      if (o.onem !== false) { const h0 = mean(dis.map((i, q) => (K ? (pr[q] === y[i] ? 0 : 1) : (y[i] - pr[q]) ** 2))), kul = new Set(A.f.filter((f) => f >= 0).map((f) => o.G[f])); for (let g = 0; g < nG; g++) { if (!kul.has(g)) { on[g].push(0); continue; } const pe = karis(dis.slice(), r); on[g].push(mean(dis.map((i, q) => { let k = 0; while (A.f[k] >= 0) k = C[A.f[k]][o.G[A.f[k]] === g ? pe[q] : i] <= A.t[k] ? A.l[k] : A.r[k]; return K ? (A.v[k] === y[i] ? 0 : 1) : (y[i] - A.v[k]) ** 2; })) - h0); } }
      if (o.iz !== false && (b < 20 || b % 5 === 4 || b === o.agac - 1)) { let s = 0, m = 0; for (let i = 0; i < n; i++) if (kac[i]) { m++; s += K ? (enb(oy[i]) === y[i] ? 0 : 1) : (y[i] - oy[i] / kac[i]) ** 2; } H.push([b + 1, s / m]); } }
    const oob = oy.map((v, i) => (kac[i] ? (K ? Array.from(v, (q) => q / kac[i]) : v / kac[i]) : null)); return { T, K, G: o.G, mtry, oob, iz: H, onem: on.map((v) => (v.length ? mean(v) : 0)), tahmin: (D, i) => { if (!K) return mean(T.map((A) => A.v[yaprakNo(A, D, i)])); const s = new Array(K).fill(0); T.forEach((A) => { s[A.v[yaprakNo(A, D, i)]] += 1 / T.length; }); return s; } }; }

  /* ---------- gradyan artırma: iki = lojistik kayıp (y 0/1), değilse kare kayıp ---------- */
  function gbm(C, y, o) {
    const n = y.length, M = o.agac || 100, nu = o.oran || .1, iki = !!o.iki, r = ST.rng(o.tohum ?? 1), eg = o.eg || dizi(n, (i) => i), R = o.R || sirala(C), yo = mean(eg.map((i) => y[i])), F0 = iki ? Math.log(yo / (1 - yo)) : yo, F = new Float64Array(n).fill(F0), T = [], iz = [], izS = [], nG = Math.max(...o.G) + 1, kaz = new Array(nG).fill(0), kayip = (ix) => mean(ix.map((i) => (iki ? -(y[i] ? Math.log(kirp(sig(F[i]))) : Math.log(1 - kirp(sig(F[i])))) : (y[i] - F[i]) ** 2))); let en = Infinity, enM = 0;
    const g = new Float64Array(n); for (let b = 0; b < M; b++) { const P = iki ? F.map(sig) : null; for (let i = 0; i < n; i++) g[i] = iki ? y[i] - P[i] : y[i] - F[i]; const ix = (o.alt || 1) < 1 ? karis(eg.slice(), r).slice(0, Math.max(2, Math.floor(o.alt * eg.length))) : eg, A = agac(R, g, ix, { derin: o.derin || 3, yaprak: o.yaprak || 1, G: o.G });
      if (iki) { const a = new Float64Array(A.f.length), d = new Float64Array(A.f.length); ix.forEach((i) => { const k = yaprakNo(A, C, i); a[k] += g[i]; d[k] += P[i] * (1 - P[i]); }); A.v = A.v.map((v, k) => (A.f[k] >= 0 ? v : d[k] > 1e-150 ? a[k] / d[k] : 0)); }
      A.f.forEach((f, k) => { if (f >= 0) kaz[o.G[f]] += A.k[k]; }); for (let i = 0; i < n; i++) F[i] += nu * A.v[yaprakNo(A, C, i)]; T.push(A); iz.push(kayip(eg)); if (o.si) { const h = kayip(o.si); izS.push(h); if (h < en) { en = h; enM = b + 1; } else if (o.erken && b + 1 - enM >= o.erken) break; } }
    const puan = (D, i) => { let s = F0; for (const A of T) s += nu * A.v[yaprakNo(A, D, i)]; return s; }, tk = sum(kaz) || 1; return { T, F0, nu, iki, G: o.G, iz, izS, enM, kazanc: kaz.map((v) => v / tk), puan, tahmin: (D, i) => (iki ? sig(puan(D, i)) : puan(D, i)) }; }

  /* ---------- SHAP: arka plan gözlemleri üzerinden kesin hesap. m: [{ T, a }] (kestirim = Σ a · yaprak), deg(T, k): yaprak değeri ---------- */
  function shap(m, G, deg, C, i, D, arka) { const nG = Math.max(...G) + 1, fi = new Float64Array(nG), du = new Uint8Array(nG), yo = new Int32Array(nG), fk = [1]; for (let k = 1; k <= Math.min(nG, 170); k++) fk.push(fk[k - 1] * k); let taban = 0;
    for (const { T, a } of m) { const V = T.f.map((f, k) => (f < 0 ? deg(T, k) * a / arka.length : 0)); for (const z of arka) { let na = 0, nb = 0, d = 0; const gez = (k) => { const f = T.f[k]; if (f < 0) { const v = V[k]; if (!na) taban += v; if (!d || !v) return; const w1 = na ? v * fk[na - 1] * fk[nb] / fk[d] : 0, w2 = nb ? v * fk[na] * fk[nb - 1] / fk[d] : 0; for (let q = 0; q < d; q++) fi[yo[q]] += du[yo[q]] === 1 ? w1 : -w2; return; }
      const x = C[f][i] <= T.t[k] ? T.l[k] : T.r[k], y = D[f][z] <= T.t[k] ? T.l[k] : T.r[k], g = G[f]; if (x === y) return gez(x); if (du[g]) return gez(du[g] === 1 ? x : y); yo[d++] = g; du[g] = 1; na++; gez(x); na--; du[g] = 2; nb++; gez(y); nb--; du[g] = 0; d--; }; gez(0); } } return { fi: Array.from(fi), taban }; }

  /* ---------- Gauss naive Bayes ---------- */
  function nb(C, y, K, ix = dizi(y.length, (i) => i)) { const v0 = olcek(C, ix), ek = 1e-9 * Math.max(...v0.map((q) => q.s * q.s)), S = dizi(K, (k) => { const u = ix.filter((i) => y[i] === k), O = olcek(C, u); return { oran: u.length / ix.length, m: O.map((q) => q.m), v: O.map((q) => q.s * q.s + ek) }; }); return { S, tahmin: (D, i) => { const l = S.map((s) => { let t = Math.log(s.oran); s.m.forEach((m, j) => { t -= .5 * (Math.log(2 * Math.PI * s.v[j]) + (D[j][i] - m) ** 2 / s.v[j]); }); return t; }), e = Math.max(...l), w = l.map((q) => Math.exp(q - e)), t = sum(w); return w.map((q) => q / t); } }; }

  /* ---------- DBSCAN (Z: standartlaştırılmış sütunlar); etiket −1 gürültü ---------- */
  function uzak(Z, n, i) { const d = new Float64Array(n); for (const c of Z) for (let q = 0; q < n; q++) d[q] += (c[q] - c[i]) ** 2; return d; }
  const kUzak = (Z, n, mp) => dizi(n, (i) => Math.sqrt(uzak(Z, n, i).sort()[Math.min(n, mp) - 1])).sort((a, b) => a - b); /* kendisi dâhil mp'inci nokta */
  const dirsek = (d) => { const n = d.length, a = d[0], b = d[n - 1]; let en = -1, k = n - 1; d.forEach((v, i) => { const f = a + (b - a) * i / (n - 1) - v; if (f > en) { en = f; k = i; } }); return d[k]; };
  function dbscan(Z, n, eps, mp) { const e2 = eps * eps, N = dizi(n, (i) => { const d = uzak(Z, n, i), a = []; for (let q = 0; q < n; q++) if (d[q] <= e2) a.push(q); return a; }), cek = N.map((a) => a.length >= mp), et = new Array(n).fill(-1); let k = 0; for (let i = 0; i < n; i++) { if (et[i] >= 0 || !cek[i]) continue; const yig = [i]; et[i] = k; while (yig.length) { const q = yig.pop(); if (!cek[q]) continue; for (const w of N[q]) if (et[w] < 0) { et[w] = k; yig.push(w); } } k++; } return { et, cek, k }; }
  return { auc, olcutIki, olcutCok, olcutReg, kat, karis, hazir, enet, enetYol, enetCV, enetTahmin, ozgun, lamMax, izgara, sirala, agac, yaprakNo, orman, gbm, shap, nb, kUzak, dirsek, dbscan, enb, sig };
})() });
