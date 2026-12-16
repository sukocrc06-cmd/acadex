/* ===== Acadex Stat — Faz 10 istatistik çekirdeği (16.12.2026) =====
   Doğrulayıcı faktör analizi (ML; gizil değişken varyansı 1, Fisher puanlaması, beklenen bilgi matrisiyle SH;
   χ² = (N−1)·F_min, AMOS gibi yansız S), uyum indeksleri (CFI, TLI, IFI, GFI, AGFI, RMSEA + %90 GA, SRMR, AIC),
   değişiklik indeksleri (Lagrange çarpanı), CR / AVE / HTMT; Lawshe KGO (Ayre ve Scally, 2014 kesin binom ölçütü),
   Davis / I-KGİ; madde analizi (%27 alt–üst grup). Referans: tests/analiz-stat.js (G) semopy değerleri. */
Object.assign(ST, (() => {
  'use strict';
  const { pchisqUpper, pnorm, lgamma } = ST, sq = x => x * x;
  const ldet = M => { const L = LA.chol(M); if (!L) return NaN; let s = 0; for (let i = 0; i < M.length; i++) s += 2 * Math.log(L[i][i]); return s; };
  /* model: { p, F: [[madde indeksleri] faktör başına], egik: true, hk: [[i,j], ...] hata kovaryansları } */
  function cfa(S, N, model) {
    const p = S.length, K = model.F.length, egik = model.egik !== false, hk = model.hk || [];
    const par = []; model.F.forEach((its, k) => its.forEach(i => par.push({ t: 'l', i, k }))); for (let i = 0; i < p; i++) par.push({ t: 'e', i }); if (egik) for (let a = 0; a < K; a++) for (let b = a + 1; b < K; b++) par.push({ t: 'f', a, b }); hk.forEach(([i, j]) => par.push({ t: 'c', i, j }));
    const q = par.length, df = p * (p + 1) / 2 - q, ldS = ldet(S);
    let th = par.map(x => x.t === 'l' ? .7 * Math.sqrt(S[x.i][x.i]) : x.t === 'e' ? .5 * S[x.i][x.i] : 0);
    const kur = t => { const L = Array.from({ length: p }, () => new Array(K).fill(0)), Ph = Array.from({ length: K }, (_, a) => Array.from({ length: K }, (_, b) => a === b ? 1 : 0)), Th = Array.from({ length: p }, () => new Array(p).fill(0));
      par.forEach((x, n) => { if (x.t === 'l') L[x.i][x.k] = t[n]; else if (x.t === 'e') Th[x.i][x.i] = t[n]; else if (x.t === 'f') Ph[x.a][x.b] = Ph[x.b][x.a] = t[n]; else Th[x.i][x.j] = Th[x.j][x.i] = t[n]; });
      const LP = L.map(r => Array.from({ length: K }, (_, b) => r.reduce((s, v, a) => s + v * Ph[a][b], 0))), Sg = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => LP[i].reduce((s, v, k) => s + v * L[j][k], 0) + Th[i][j]));
      return { L, Ph, Th, LP, Sg }; };
    const Fml = Sg => { const ld = ldet(Sg); if (!isFinite(ld)) return Infinity; const Si = LA.inv(Sg); let tr = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) tr += S[i][j] * Si[j][i]; return ld + tr - ldS - p; };
    /* dΣ_n = u w' + w u' biçiminde (u, w) vektör çiftleri */
    const ek = i => { const e = new Array(p).fill(0); e[i] = 1; return e; };
    const turev = (M, n) => { const x = par[n]; if (x.t === 'l') return [ek(x.i), M.LP.map(r => r[x.k])]; if (x.t === 'e') return [ek(x.i), ek(x.i).map(v => v / 2)]; if (x.t === 'f') return [M.L.map(r => r[x.a]), M.L.map(r => r[x.b])]; return [ek(x.i), ek(x.j)]; };
    const bilgi = (M, Si, liste) => { const UV = liste.map(n => turev(M, n)), mv = v => Si.map(r => r.reduce((s, a, j) => s + a * v[j], 0)), MU = UV.map(([u]) => mv(u)), MW = UV.map(([, w]) => mv(w)), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
      return liste.map((_, a) => liste.map((_, b) => dot(UV[a][1], MU[b]) * dot(UV[b][1], MU[a]) + dot(UV[a][1], MW[b]) * dot(UV[b][0], MU[a]))); };
    const egim = (M, Si, liste) => { const G = Si.map(r => r.slice()), D = M.Sg.map((r, i) => r.map((v, j) => v - S[i][j])), SiD = Si.map(r => D[0].map((_, j) => r.reduce((s, v, k) => s + v * D[k][j], 0))); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) G[i][j] = SiD[i].reduce((s, v, k) => s + v * Si[k][j], 0);
      return liste.map(n => { const [u, w] = turev(M, n); let s = 0; for (let i = 0; i < p; i++) { if (!u[i]) continue; for (let j = 0; j < p; j++) s += u[i] * G[i][j] * w[j]; } return 2 * s; }); };
    const hep = par.map((_, n) => n); let M = kur(th), F = Fml(M.Sg), it, conv = false;
    for (it = 0; it < 300; it++) { const Si = LA.inv(M.Sg); if (!Si) break; const I = bilgi(M, Si, hep), g = egim(M, Si, hep), Ii = LA.inv(I); if (!Ii) break; const step = Ii.map(r => -r.reduce((s, v, j) => s + v * g[j], 0) / 2);
      let a = 1, t2, M2, F2; for (let h = 0; h < 30; h++) { t2 = th.map((v, n) => v + a * step[n]); M2 = kur(t2); F2 = Fml(M2.Sg); if (F2 <= F + 1e-14) break; a /= 2; }
      if (!(F2 <= F + 1e-14)) break; const dF = F - F2; th = t2; M = M2; F = F2; if (Math.max(...step.map(Math.abs)) * a < 1e-9 || dF < 1e-15) { conv = true; break; } }
    const Si = LA.inv(M.Sg), I = bilgi(M, Si, hep), Ii = LA.inv(I), se = th.map((_, n) => Ii ? Math.sqrt(Math.max(0, Ii[n][n] / (N - 1))) : NaN);
    /* standartlaştırılmış çözüm */
    const sdM = M.Sg.map((r, i) => Math.sqrt(r[i])), std = par.map((x, n) => x.t === 'l' ? th[n] / sdM[x.i] : x.t === 'e' ? th[n] / sq(sdM[x.i]) : x.t === 'f' ? th[n] : th[n] / (sdM[x.i] * sdM[x.j]));
    /* uyum */
    const chi = (N - 1) * F, dfB = p * (p - 1) / 2, chiB = (N - 1) * (S.reduce((s, r, i) => s + Math.log(r[i]), 0) - ldS), pc = df > 0 ? pchisqUpper(chi, df) : NaN;
    const cfi = 1 - Math.max(chi - df, 0) / Math.max(chiB - dfB, chi - df, 1e-12), tli = ((chiB / dfB) - (chi / df)) / ((chiB / dfB) - 1), ifi = (chiB - chi) / (chiB - df);
    const SiS = Si.map(r => S[0].map((_, j) => r.reduce((s, v, k) => s + v * S[k][j], 0))); let t1 = 0, t2 = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { const a = SiS[i][j] - (i === j ? 1 : 0); t1 += a * SiS[j][i] - (i === j ? 0 : 0); }
    { let x = 0, y = 0; const A = SiS.map((r, i) => r.map((v, j) => v - (i === j ? 1 : 0))); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { x += A[i][j] * A[j][i]; y += SiS[i][j] * SiS[j][i]; } t1 = x; t2 = y; }
    const gfi = 1 - t1 / t2, agfi = 1 - (p * (p + 1) / (2 * df)) * (1 - gfi), rmsea = df > 0 ? Math.sqrt(Math.max(chi - df, 0) / (df * (N - 1))) : 0;
    let srmr = 0; for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) srmr += sq((S[i][j] - M.Sg[i][j]) / Math.sqrt(S[i][i] * S[j][j])); srmr = Math.sqrt(srmr / (p * (p + 1) / 2));
    const ci = df > 0 ? rmseaGA(chi, df, N) : [0, 0], pclose = df > 0 ? 1 - pnchisq(chi, df, .0025 * df * (N - 1)) : NaN;
    /* değişiklik indeksleri: çapraz yükler ve hata kovaryansları */
    const MI = []; if (model.mi !== false && Ii) { const aday = []; for (let i = 0; i < p; i++) for (let k = 0; k < K; k++) if (!par.some(x => x.t === 'l' && x.i === i && x.k === k)) aday.push({ t: 'l', i, k }); for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) if (!par.some(x => x.t === 'c' && ((x.i === i && x.j === j) || (x.i === j && x.j === i)))) aday.push({ t: 'c', i, j });
      const tum = par.concat(aday), q0 = par.length; const parY = par; /* geçici genişletme */ par.push(...aday); const liste = aday.map((_, n) => q0 + n), Ic = bilgi(M, Si, liste.length ? liste : []), gc = egim(M, Si, liste);
      const UVc = liste.map(n => turev(M, n)), UVf = hep.map(n => turev(M, n)), mv = v => Si.map(r => r.reduce((s, a, j) => s + a * v[j], 0)), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), MUf = UVf.map(([u]) => mv(u)), MWf = UVf.map(([, w]) => mv(w));
      liste.forEach((n, c) => { const [u, w] = UVc[c], Mu = mv(u), Mw = mv(w), Icf = hep.map((_, b) => dot(w, MUf[b]) * dot(UVf[b][1], Mu) + dot(w, MWf[b]) * dot(UVf[b][0], Mu)), v = Ic[c][c] - Icf.reduce((s, x, a) => s + x * Ii[a].reduce((t, y, b) => t + y * Icf[b], 0), 0);
        if (v > 1e-10) MI.push({ ...par[n], mi: (N - 1) * sq(gc[c]) / (4 * v), epc: -gc[c] / (2 * v) }); });
      par.length = q0; void parY; void tum; }
    MI.sort((a, b) => b.mi - a.mi);
    /* yapı geçerliği: CR, AVE, faktör korelasyonları */
    const fak = model.F.map((its, k) => { const ls = par.map((x, n) => x.t === 'l' && x.k === k ? std[n] : null).filter(v => v !== null), es = its.map(i => 1 - sq(std[par.findIndex(x => x.t === 'l' && x.i === i && x.k === k)])), sl = ls.reduce((s, v) => s + v, 0);
      return { k, cr: sq(sl) / (sq(sl) + es.reduce((s, v) => s + v, 0)), ave: ls.reduce((s, v) => s + v * v, 0) / ls.length, n: its.length }; });
    return { par, th, se, std, M, F, chi, df, p: pc, chiB, dfB, cfi, tli, ifi, gfi, agfi, rmsea, rmseaLo: ci[0], rmseaHi: ci[1], pclose, srmr, aic: chi + 2 * q, bic: chi + q * Math.log(N), q, N, conv, it, MI, fak, K };
  }
  /* merkezi olmayan χ² dağılım fonksiyonu (Poisson karışımı) */
  function pnchisq(x, df, lam) { if (lam <= 0) return 1 - pchisqUpper(x, df); const h = lam / 2, j0 = Math.floor(h); let s = 0; const w = j => Math.exp(-h + j * Math.log(h) - lgamma(j + 1));
    for (let j = j0; j < j0 + 2000; j++) { const t = w(j) * (1 - pchisqUpper(x, df + 2 * j)); s += t; if (t < 1e-14 && j > j0 + 10) break; } for (let j = j0 - 1; j >= 0; j--) { const t = w(j) * (1 - pchisqUpper(x, df + 2 * j)); s += t; if (t < 1e-14) break; } return s; }
  function rmseaGA(chi, df, N) { const kok = (hedef) => { if (pnchisq(chi, df, 0) < hedef) return 0; let lo = 0, hi = Math.max(10, chi * 4); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (pnchisq(chi, df, m) > hedef) lo = m; else hi = m; } return (lo + hi) / 2; };
    return [Math.sqrt(kok(.95) / (df * (N - 1))), Math.sqrt(kok(.05) / (df * (N - 1)))]; }
  /* HTMT (Henseler vd., 2015): mutlak madde korelasyonları */
  function htmt(R, F) { const K = F.length, ort = (a, b) => { let s = 0, n = 0; F[a].forEach(i => F[b].forEach(j => { if (a === b && j <= i) return; s += Math.abs(R[i][j]); n++; })); return n ? s / n : NaN; };
    return Array.from({ length: K }, (_, a) => Array.from({ length: K }, (_, b) => a === b ? 1 : ort(a, b) / Math.sqrt(ort(a, a) * ort(b, b)))); }
  /* Lawshe KGO; kritik değer: Binom(N, .5) için P(X ≥ k) ≤ .05 olan en küçük k (Ayre ve Scally, 2014) */
  function kgoKritik(N, a = .05) { let P = 0; const pr = k => Math.exp(lgamma(N + 1) - lgamma(k + 1) - lgamma(N - k + 1) - N * Math.LN2); for (let k = N; k >= 0; k--) { P += pr(k); if (P > a) { const kk = k + 1; return { k: kk, kgo: (kk - N / 2) / (N / 2) }; } } return { k: 0, kgo: -1 }; }
  function kgo(R) { /* R: madde × uzman, 1 = gerekli */ return R.map(r => { const n = r.length, ne = r.filter(x => x === 1).length; return { n, ne, kgo: (ne - n / 2) / (n / 2) }; }); }
  return { cfa, pnchisq, rmseaGA, htmt, kgoKritik, kgo, ldet };
})());
