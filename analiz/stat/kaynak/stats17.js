/* ===== Acadex Stat — Faz 17 istatistik çekirdeği: destek vektör makinesi (28.12.2026) =====
   ST.ml.svm    : C-SVC (iki sınıf) ve ε-SVR; eniyilemeyi LIBSVM yapar (libsvm.js), kestirim burada destek vektörlerinden hesaplanır
   ST.ml.svmCok : çok sınıf — sınıf çiftleri ve oylama (LIBSVM'in kendi yolu)
   ST.ml.platt  : karar değerinden olasılık (Platt, 1999; Lin, Lin ve Weng, 2007)
   ST.ml.svmSec : C ve γ için çapraz doğrulamalı ızgara        ST.ml.svmKur: ölçekleme + seçim + model + olasılık
   Referans: scikit-learn SVC / SVR (LIBSVM). tests/analiz-hoca-ek.js */
Object.assign(ST.ml, (() => {
  'use strict';
  const ML = ST.ml, dizi = (n, f) => Array.from({ length: n }, (_, i) => f(i)); let F = null;
  const kur = () => { if (F) return F; const L = LIBSVM(), w = (a, r, p) => L.cwrap(a, r, p); return (F = { L, dugum: w('create_svm_nodes', 'number', ['number', 'number']), ekle: w('add_instance', null, ['number', 'array', 'number', 'number', 'number']), egit: w('libsvm_train_problem', 'number', ['number', 'string']), sayi: w('svm_get_nr_sv', 'number', ['number']), yer: w('svm_get_sv_indices', null, ['number', 'number']), yaz: w('serialize_model', 'number', ['number']), bosM: w('svm_free_model', null, ['number']), bosP: w('free_problem', null, ['number']) }); };
  const cekirdek = (o) => (o.cek === 'dog' ? (a, b) => { let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * b[j]; return s; } : (a, b) => { let s = 0; for (let j = 0; j < a.length; j++) s += (a[j] - b[j]) ** 2; return Math.exp(-o.gam * s); });
  /* X: satırlar; y: 0/1 (sınıflama) ya da sayı (reg). o: { cek: 'rbf' | 'dog', C, gam, eps, tol, reg } → f(x) karar değeri / kestirim */
  function svm(X, y, o) {
    const f = kur(), n = X.length, p = X[0].length, P = f.dugum(n, p); X.forEach((r, i) => f.ekle(P, new Uint8Array(Float64Array.from(r).buffer), p, o.reg ? y[i] : y[i] ? 1 : -1, i));
    const M = f.egit(P, `-s ${o.reg ? 3 : 0} -t ${o.cek === 'dog' ? 0 : 2} -c ${o.C} -g ${o.gam || 1} -p ${o.eps ?? .1} -e ${o.tol ?? .001} -m 200 -q 1`), m = f.sayi(M), a = f.L._malloc(4 * m + 4); f.yer(M, a); const ix = Array.from(f.L.HEAP32.subarray(a >> 2, (a >> 2) + m), (v) => v - 1); f.L._free(a);
    const c = f.yaz(M), S = f.L.Pointer_stringify(c); f.L._free(c); f.bosM(M); f.bosP(P); const ts = !o.reg && +/label (-?\d)/.exec(S)[1] < 0 ? -1 : 1, kat = S.slice(S.indexOf('\nSV') + 3).split('\n').filter((s) => s.trim()).map((s) => ts * parseFloat(s)), k = cekirdek(o), sv = ix.map((i) => X[i]);
    let ro = ts * +/rho (\S+)/.exec(S)[1]; const top = (x) => { let s = 0; for (let i = 0; i < m; i++) s += kat[i] * k(sv[i], x); return s; }, ser = ix.map((_, q) => q).filter((q) => Math.abs(kat[q]) < o.C * (1 - 1e-12)); /* eşik metinde 6 basamak; serbest destek vektörlerinden tam değeri */
    if (ser.length) { let s = 0; ser.forEach((q) => { const i = ix[q]; s += top(X[i]) - (o.reg ? y[i] - Math.sign(kat[q]) * (o.eps ?? .1) : y[i] ? 1 : -1); }); ro = s / ser.length; }
    return { n, sv: m, ix, kat, ro, f: (x) => top(x) - ro };
  }
  function svmCok(X, y, K, o) { const C = [], us = new Set(); for (let a = 0; a < K; a++) for (let b = a + 1; b < K; b++) { const ix = dizi(X.length, (i) => i).filter((i) => y[i] === a || y[i] === b), m = svm(ix.map((i) => X[i]), ix.map((i) => (y[i] === a ? 1 : 0)), o); m.ix.forEach((i) => us.add(ix[i])); C.push([a, b, m]); } return { sv: us.size, n: X.length, oy: (x) => { const s = new Array(K).fill(0); C.forEach(([a, b, m]) => { s[m.f(x) > 0 ? a : b]++; }); return s; } }; }
  /* P(y = 1 | f) = 1 / (1 + exp(A f + B)); hedefler sınıf büyüklüğüne göre yumuşatılır, Newton + geri izleme */
  function platt(f, y) {
    const n1 = y.filter(Boolean).length, n0 = y.length - n1, hi = (n1 + 1) / (n1 + 2), lo = 1 / (n0 + 2), t = y.map((v) => (v ? hi : lo)); let A = 0, B = Math.log((n0 + 1) / (n1 + 1)); const kay = (a, b) => { let s = 0; for (let i = 0; i < f.length; i++) { const z = f[i] * a + b; s += z >= 0 ? t[i] * z + Math.log1p(Math.exp(-z)) : (t[i] - 1) * z + Math.log1p(Math.exp(z)); } return s; }; let L = kay(A, B);
    for (let it = 0; it < 100; it++) { let h1 = 1e-12, h2 = 1e-12, h3 = 0, g1 = 0, g2 = 0; for (let i = 0; i < f.length; i++) { const p = ML.sig(-(f[i] * A + B)), w = p * (1 - p), d = t[i] - p; h1 += f[i] * f[i] * w; h2 += w; h3 += f[i] * w; g1 += f[i] * d; g2 += d; } if (Math.abs(g1) < 1e-9 && Math.abs(g2) < 1e-9) break; const D = h1 * h2 - h3 * h3, dA = -(h2 * g1 - h3 * g2) / D, dB = -(h1 * g2 - h3 * g1) / D, e = g1 * dA + g2 * dB; let s = 1, ok = false; while (s >= 1e-10) { const q = kay(A + s * dA, B + s * dB); if (q < L + 1e-4 * s * e || q <= L) { A += s * dA; B += s * dB; L = q; ok = true; break; } s /= 2; } if (!ok) break; }
    return { A, B, p: (v) => ML.sig(-(v * A + B)) };
  }
  const egri = (X, y, K, o) => (K > 2 ? svmCok(X, y, K, o) : svm(X, y, { ...o, reg: !K }));
  /* katların görmediği satırlardaki karar değerleri */
  function disKat(X, y, K, o, f, k) { const D = new Array(X.length); for (let q = 0; q < k; q++) { const eg = dizi(X.length, (i) => i).filter((i) => f[i] !== q), m = egri(eg.map((i) => X[i]), eg.map((i) => y[i]), K, o); X.forEach((x, i) => { if (f[i] === q) D[i] = K > 2 ? m.oy(x) : m.f(x); }); } return D; }
  const puan = (y, D, K, f, k) => { let s = 0; for (let q = 0; q < k; q++) { const I = dizi(y.length, (i) => i).filter((i) => f[i] === q), a = I.map((i) => y[i]), d = I.map((i) => D[i]); s += !K ? -ST.mean(a.map((v, j) => (v - d[j]) ** 2)) : K === 2 ? ML.auc(a, d) : a.filter((v, j) => ML.enb(d[j]) === v).length / a.length; } return s / k; };
  /* en iyi puan; eşitlikte küçük C, küçük γ (daha düz sınır) */
  function svmSec(X, y, K, o, izg, f, k) { let en = null; const L = []; izg.C.forEach((C) => izg.g.forEach((gam) => { const D = disKat(X, y, K, { ...o, C, gam }, f, k), p = puan(y, D, K, f, k); L.push({ C, gam, p }); if (!en || p > en.p + 1e-12) en = { C, gam, p, D }; })); return { ...en, L }; }
  /* S: sütunlar, ix: eğitim satırları. K: 0 sürekli, 2, 3+ . o: { cek, sec, C, gam, eps, tohum, enc } ; hedef sürekliyse o da standartlaştırılır */
  function svmKur(S, y, K, ix, o) {
    const O = S.map((c) => { const v = ix.map((i) => c[i]), m = ST.mean(v), s = Math.sqrt(v.reduce((t, q) => t + (q - m) ** 2, 0) / v.length); return [m, s > 1e-12 ? s : 0]; }), sat = (D, i) => O.map(([m, s], j) => (s ? (D[j][i] - m) / s : 0)), yh = ix.map((i) => y[i]), ym = K ? 0 : ST.mean(yh), ys = K ? 1 : Math.sqrt(yh.reduce((t, q) => t + (q - ym) ** 2, 0) / yh.length) || 1, X = ix.map((i) => sat(S, i)), Y = K ? yh : yh.map((v) => (v - ym) / ys), g0 = 1 / S.length, enc = o.enc || (K ? 500 : 300), k = 3;
    let C = o.C, gam = o.gam || g0, sec = null, al = dizi(X.length, (i) => i); if ((o.sec || K === 2) && al.length > enc) al = ML.karis(al, ST.rng(o.tohum)).slice(0, enc).sort((a, b) => a - b);
    const Xa = al.map((i) => X[i]), Ya = al.map((i) => Y[i]), f = o.sec || K === 2 ? ML.kat(Ya, k, o.tohum, !!K) : null, t = { cek: o.cek, eps: o.eps }; if (o.sec) { sec = svmSec(Xa, Ya, K, t, { C: K ? [.1, 1, 10, 100] : [.1, 1, 10], g: o.cek === 'dog' ? [1] : [.1, .3, 1, 3].map((q) => q * g0) }, f, k); C = sec.C; gam = sec.gam; }
    const m = egri(X, Y, K, { ...t, C, gam }), pl = K === 2 ? platt(sec ? sec.D : disKat(Xa, Ya, 2, { ...t, C, gam }, f, k), Ya) : null; return { C, gam, sec, m, sv: m.sv, al: al.length, karar: (D, i) => m.f(sat(D, i)), tahmin: (D, i) => { const x = sat(D, i); return K > 2 ? m.oy(x).map((v) => v / (K * (K - 1) / 2)) : K ? pl.p(m.f(x)) : ym + ys * m.f(x); } };
  }
  return { svm, svmCok, platt, svmSec, svmKur };
})());
