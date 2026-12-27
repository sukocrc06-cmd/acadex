/* ==========================================================================
   Acadex Power · Acadex ekleri (pw-sem.js), Faz 5 · 20.12.2026 — Power Analysis'te olmayan testler; PW.TESTLER'e eklenir. DOM'suz.
   sem_rmsea   SEM uyum testi gücü (MacCallum, Browne ve Sugawara, 1996): λ = (N − 1)·sd·ε²; yakın uyum (H0 ε ≤ ε₀, üst kuyruk),
               yakın olmayan uyum (H0 ε ≥ ε₀, alt kuyruk), tam uyum (ε₀ = 0). MacCallum ve ark. Tablo 4 değerleriyle sınanır.
   sem_fark    iç içe iki modelin farkı (MacCallum, Browne ve Cai, 2006): λ = (N − 1)(sd_A ε_A² − sd_B ε_B²), sd_A − sd_B serbestlik.
   mc_aracilik basit aracılık (X → M → Y, PROCESS Model 4) için Monte Carlo güç (Schoemann ve ark., 2017; Fritz ve MacKinnon, 2007):
               standartlaştırılmış a, b, c′ ile çok değişkenli normal veri, her tekrarda iki EKK regresyonu; ölçüt ortak anlamlılık,
               Sobel z ya da Monte Carlo güven aralığı. mulberry32 + Box-Muller, aynı tohum → aynı sonuç; güç ± Monte Carlo S.H.
   pls_kok     PLS-SEM en küçük örneklem, ters karekök yöntemi (Kock ve Hadaya, 2018): N > ((z₁₋α + z₁₋β)/|p_min|)²; tek yönlü α .05,
               güç .80'de 2,486²/p² (p_min = .197 → 160).
   t_tost2/t_tost1  eşdeğerlik (TOST) gücü (Schuirmann, 1987; Lakens, 2017), KESİN: d̂ ~ N(δ, k), s² ~ χ²_sd/sd üzerinden tek boyutlu tümlev
               P(Δ_alt + t_c·s√k ≤ d̂ ≤ Δ_üst − t_c·s√k).
   ========================================================================== */
(() => {
  'use strict';
  const D = DAG, { E, KUY } = PW;
  PW.AILE.sem = { tr: 'SEM, aracılık, PLS ve eşdeğerlik (Acadex ekleri)', en: 'SEM, mediation, PLS and equivalence (Acadex add-ons)' };
  /* merkezi olmayan χ² ters işlevleri */
  const qncUst = (a, df, lam) => { if (lam <= 0) return D.qchisqUst(a, df); let lo = 0, hi = Math.max(1, df + lam); while (D.snchisq(hi, df, lam) > a) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (D.snchisq(m, df, lam) > a) lo = m; else hi = m; if (hi - lo < 1e-12 * hi) break; } return (lo + hi) / 2; };
  const qncAlt = (a, df, lam) => { let lo = 0, hi = Math.max(1, df + lam); while (D.pnchisq(hi, df, lam) < a) hi *= 2; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (D.pnchisq(m, df, lam) < a) lo = m; else hi = m; if (hi - lo < 1e-12 * hi) break; } return (lo + hi) / 2; };
  function rmseaGuc(N, df, e0, ea, alfa) { const n = N - 1, l0 = n * df * e0 * e0, la = n * df * ea * ea;
    if (ea > e0) { const c = qncUst(alfa, df, l0); return { guc: D.snchisq(c, df, la), kritik: [c], ncp: la, df: [df], dag: { tur: 'x2nc', df, ncp0: l0, ncp: la, kritik: [c], ust: true }, ek: { l0 } }; }
    const c = qncAlt(alfa, df, l0); return { guc: D.pnchisq(c, df, la), kritik: [c], ncp: la, df: [df], dag: { tur: 'x2nc', df, ncp0: l0, ncp: la, kritik: [c], ust: false }, ek: { l0 } }; }
  /* ---------- Monte Carlo aracılık ---------- */
  const uretec = (t) => { let a = t >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  const normalUret = (u) => { let yedek = null; return () => { if (yedek !== null) { const v = yedek; yedek = null; return v; } let a = 0; while (a <= 1e-300) a = u(); const b = u(), r = Math.sqrt(-2 * Math.log(a)); yedek = r * Math.sin(2 * Math.PI * b); return r * Math.cos(2 * Math.PI * b); }; };
  function aracilikMC(p, ilerle) { const N = p.N, R = Math.round(p.R), a = p.a, b = p.b, c = p.c, ve = 1 - a * a, vy = 1 - (c * c + b * b + 2 * a * b * c), alfa = p.alfa;
    if (!(ve > 0 && vy > 0)) return null; const z = normalUret(uretec(p.tohum)), tc1 = D.qtUst(alfa / 2, N - 2), tc2 = D.qtUst(alfa / 2, N - 3), zc = D.qnorm(1 - alfa / 2), X = new Float64Array(N), M = new Float64Array(N), Y = new Float64Array(N);
    let anl = 0; const B = Math.round(p.B || 1000);
    for (let r = 0; r < R; r++) { let sx = 0, sm = 0, sy = 0; for (let i = 0; i < N; i++) { const x = z(), m = a * x + Math.sqrt(ve) * z(), y = c * x + b * m + Math.sqrt(vy) * z(); X[i] = x; M[i] = m; Y[i] = y; sx += x; sm += m; sy += y; }
      const mx = sx / N, mm = sm / N, my = sy / N; let xx = 0, mmq = 0, xm = 0, xy = 0, my2 = 0, yy = 0; for (let i = 0; i < N; i++) { const dx = X[i] - mx, dm = M[i] - mm, dy = Y[i] - my; xx += dx * dx; mmq += dm * dm; xm += dx * dm; xy += dx * dy; my2 += dm * dy; yy += dy * dy; }
      /* M ~ X */ const ah = xm / xx, sseM = mmq - ah * xm, seA = Math.sqrt(sseM / (N - 2) / xx);
      /* Y ~ X + M */ const det = xx * mmq - xm * xm, cH = (mmq * xy - xm * my2) / det, bH = (xx * my2 - xm * xy) / det, sseY = yy - cH * xy - bH * my2, s2 = sseY / (N - 3), seB = Math.sqrt((s2 * xx) / det);
      let ok;
      if (p.yontem === 'ortak') ok = Math.abs(ah / seA) > tc1 && Math.abs(bH / seB) > tc2;
      else if (p.yontem === 'sobel') ok = Math.abs((ah * bH) / Math.sqrt(ah * ah * seB * seB + bH * bH * seA * seA)) > zc;
      else { /* Monte Carlo GA (Preacher ve Selig, 2012): a* ~ N(â, se_a²), b* ~ N(b̂, se_b²) */ const v = new Float64Array(B); for (let k = 0; k < B; k++) v[k] = (ah + seA * z()) * (bH + seB * z()); v.sort(); const lo = v[Math.max(0, Math.floor(B * alfa / 2))], hi = v[Math.min(B - 1, Math.ceil(B * (1 - alfa / 2)) - 1)]; ok = lo > 0 || hi < 0; }
      if (ok) anl++; if (ilerle && r % 200 === 0) ilerle(r, R); }
    const g = anl / R; return { guc: g, kritik: [], ncp: null, df: [], dag: null, ek: { mcSe: Math.sqrt((g * (1 - g)) / R), R, ab: a * b } }; }
  /* ---------- TOST (kesin) ---------- */
  function tostGuc(delta, alt, ust, k, df, alfa) { /* standartlaştırılmış: d̂ ~ N(delta, k), s ~ √(χ²_df/df) */ const tc = D.qtUst(alfa, df), sk = Math.sqrt(k);
    const f = (s) => { const u = ust - tc * s * sk, l = alt + tc * s * sk; if (u <= l) return 0; return D.pnorm((u - delta) / sk) - D.pnorm((l - delta) / sk); };
    /* s'nin yoğunluğu: s = √(W/df), W ~ χ²_df → g(s) = 2 s df · χ²pdf(df s²) */ const lgp = (w) => (df / 2 - 1) * Math.log(w) - w / 2 - (df / 2) * Math.LN2 - D.lgam(df / 2), dens = (s) => (s <= 0 ? 0 : Math.exp(lgp(df * s * s)) * 2 * s * df);
    const smax = Math.min((ust - alt) / (2 * tc * sk), 1 + 12 / Math.sqrt(2 * df) + 2); if (!(smax > 0)) return { guc: 0, tc };
    /* bileşik Simpson, 2000 parça */ const n = 2000, h = smax / n; let top = 0; for (let i = 0; i <= n; i++) { const s = i * h, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; top += w * f(s) * dens(s); } return { guc: Math.min(1, Math.max(0, (top * h) / 3)), tc }; }
  const YENI = [
    { id: 'sem_rmsea', aile: 'sem', ad: { tr: 'SEM: RMSEA ile model uyumu testinin gücü (MacCallum ve ark., 1996)', en: 'SEM: power of RMSEA-based tests of model fit' }, orn: 'N', etki: 'ea', nMin: 3, turlar: ['apriori', 'posthoc', 'duyarlilik', 'olcut', 'uzlasma'], ist: 'χ²',
      girdi: [E('ea', 'H1 RMSEA (ε_a)', 'RMSEA H1', 0.08, { etki: true, min: 0, max: 1, adim: 0.01 }), E('e0', 'H0 RMSEA (ε₀)', 'RMSEA H0', 0.05, { min: 0, max: 1, adim: 0.01 }), E('df', 'Modelin serbestlik derecesi', 'Model df', 40, { min: 1, max: 1e5, adim: 1, tam: true })],
      kisit: (p) => (Math.abs(p.ea - p.e0) < 1e-6 ? { tr: 'ε_a ve ε₀ farklı olmalı (yakın uyum: ε_a > ε₀; yakın olmayan uyum: ε_a < ε₀; tam uyum: ε₀ = 0).', en: 'ε_a and ε0 must differ.' } : null),
      etkiAralik: (p) => (p.ea < p.e0 ? [0, p.e0] : [p.e0, 0.5]), azalan: (p) => p.ea < p.e0,
      hesap: (p) => rmseaGuc(p.N, p.df, p.e0, p.ea, p.alfa) },
    { id: 'sem_fark', aile: 'sem', ad: { tr: 'SEM: iç içe iki modelin karşılaştırılması (χ² farkı; MacCallum, Browne ve Cai, 2006)', en: 'SEM: comparison of nested models (χ² difference)' }, orn: 'N', etki: 'eA', nMin: 3, ist: 'χ²',
      girdi: [E('eA', 'Kısıtlı model RMSEA (ε_A)', 'RMSEA model A', 0.06, { etki: true, min: 0, max: 1, adim: 0.01 }), E('eB', 'Serbest model RMSEA (ε_B)', 'RMSEA model B', 0.04, { min: 0, max: 1, adim: 0.01 }), E('dfA', 'Kısıtlı model sd (A)', 'df model A', 22, { min: 1, max: 1e5, adim: 1, tam: true }), E('dfB', 'Serbest model sd (B)', 'df model B', 20, { min: 0, max: 1e5, adim: 1, tam: true })],
      kisit: (p) => (p.dfA <= p.dfB ? { tr: 'Kısıtlı modelin (A) sd\'si serbest modelinkinden (B) büyük olmalı.', en: 'df A must exceed df B.' } : p.dfA * p.eA * p.eA <= p.dfB * p.eB * p.eB ? { tr: 'sd_A·ε_A² > sd_B·ε_B² olmalı (kısıtlı model daha kötü uymalı).', en: 'df_A·ε_A² must exceed df_B·ε_B².' } : null),
      etkiAralik: (p) => [Math.sqrt((p.dfB * p.eB * p.eB) / p.dfA), 0.5],
      hesap: (p) => { const dfd = p.dfA - p.dfB, lam = (p.N - 1) * (p.dfA * p.eA * p.eA - p.dfB * p.eB * p.eB); return Object.assign(PW.x2Guc(lam, dfd, p.alfa), { ncp: lam, df: [dfd] }); } },
    { id: 'mc_aracilik', aile: 'sem', ad: { tr: 'Aracılık (X → M → Y; PROCESS Model 4): Monte Carlo güç', en: 'Mediation (X → M → Y): Monte Carlo power' }, orn: 'N', etki: 'a', nMin: 10, turlar: ['apriori', 'posthoc'], tarama: false, mc: true,
      girdi: [E('a', 'a yolu (X → M, standartlaştırılmış)', 'Path a (std)', 0.39, { etki: true, min: -0.95, max: 0.95, adim: 0.01 }), E('b', 'b yolu (M → Y, X kontrollü)', 'Path b (std)', 0.39, { min: -0.95, max: 0.95, adim: 0.01 }), E('c', 'c′ doğrudan etki', "Direct effect c′", 0, { min: -0.95, max: 0.95, adim: 0.01 }),
        E('yontem', 'Dolaylı etki testi', 'Test of indirect effect', 'ortak', { secenek: [['ortak', { tr: 'Ortak anlamlılık (a ve b)', en: 'Joint significance' }], ['mcci', { tr: 'Monte Carlo güven aralığı', en: 'Monte Carlo CI' }], ['sobel', { tr: 'Sobel z', en: 'Sobel z' }]] }), E('R', 'Benzetim tekrarı', 'Replications', 2000, { min: 200, max: 20000, adim: 100, tam: true }), E('tohum', 'Tohum', 'Seed', 1, { min: 1, max: 2 ** 31, adim: 1, tam: true })],
      kisit: (p) => (1 - p.a * p.a <= 0 || 1 - (p.c * p.c + p.b * p.b + 2 * p.a * p.b * p.c) <= 0 ? { tr: 'Bu a, b, c′ değerleri standartlaştırılmış bir modelde olanaksız (Y\'nin artık varyansı ≤ 0).', en: 'These standardized paths are not jointly possible.' } : null),
      hesap: (p) => aracilikMC(p), egriNokta: 10 },
    { id: 'pls_kok', aile: 'sem', ad: { tr: 'PLS-SEM en küçük örneklem: ters karekök yöntemi (Kock ve Hadaya, 2018)', en: 'PLS-SEM minimum sample size: inverse square root method' }, orn: 'N', etki: 'pmin', nMin: 3,
      girdi: [E('kuyruk', 'Kuyruk', 'Tails', 1, { secenek: [[1, { tr: 'Tek (Kock ve Hadaya)', en: 'One' }], [2, { tr: 'İki', en: 'Two' }]] }), E('pmin', 'En küçük anlamlı yol katsayısı |p_min|', 'Minimum path coefficient |p_min|', 0.2, { etki: true, min: 1e-6, max: 0.99, adim: 0.01 })],
      etkiAralik: () => [0, 0.99], hesap: (p) => Object.assign(PW.zGuc(Math.abs(p.pmin) * Math.sqrt(p.N), 1, p.alfa, p.kuyruk), { ncp: Math.abs(p.pmin) * Math.sqrt(p.N), df: [] }) },
    { id: 't_tost2', aile: 'sem', ad: { tr: 'Eşdeğerlik (TOST): iki bağımsız ortalama', en: 'Equivalence (TOST): two independent means' }, orn: 'iki', etki: 'sinir', nMin: 2, turlar: ['apriori', 'posthoc', 'duyarlilik'], ist: 't',
      girdi: [E('sinir', 'Eşdeğerlik sınırı ±Δ (d birimi)', 'Equivalence bound ±Δ (d)', 0.5, { etki: true, min: 1e-6, max: 10, adim: 0.05 }), E('d', 'Gerçek fark (d; çoğunlukla 0)', 'True difference d', 0, { min: -10, max: 10, adim: 0.05 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (Math.abs(p.d) >= p.sinir ? { tr: 'Gerçek fark eşdeğerlik sınırlarının içinde olmalı (|d| < Δ).', en: 'True difference must lie within the bounds.' } : null),
      etkiAralik: (p) => [Math.abs(p.d), 10],
      hesap: (p) => { const k = 1 / p.n1 + 1 / p.n2, df = p.n1 + p.n2 - 2, r = tostGuc(p.d, -p.sinir, p.sinir, k, df, p.alfa); return { guc: r.guc, kritik: [r.tc], ncp: null, df: [df], dag: null }; } },
    { id: 't_tost1', aile: 'sem', ad: { tr: 'Eşdeğerlik (TOST): eşleştirilmiş / tek örneklem', en: 'Equivalence (TOST): paired / one sample' }, orn: 'N', etki: 'sinir', nMin: 3, turlar: ['apriori', 'posthoc', 'duyarlilik'], ist: 't',
      girdi: [E('sinir', 'Eşdeğerlik sınırı ±Δ (dz birimi)', 'Equivalence bound ±Δ (dz)', 0.5, { etki: true, min: 1e-6, max: 10, adim: 0.05 }), E('d', 'Gerçek fark (dz; çoğunlukla 0)', 'True difference dz', 0, { min: -10, max: 10, adim: 0.05 })],
      kisit: (p) => (Math.abs(p.d) >= p.sinir ? { tr: 'Gerçek fark eşdeğerlik sınırlarının içinde olmalı (|dz| < Δ).', en: 'True difference must lie within the bounds.' } : null),
      etkiAralik: (p) => [Math.abs(p.d), 10],
      hesap: (p) => { const r = tostGuc(p.d, -p.sinir, p.sinir, 1 / p.N, p.N - 1, p.alfa); return { guc: r.guc, kritik: [r.tc], ncp: null, df: [p.N - 1], dag: null }; } }
  ];
  PW.TESTLER.push(...YENI);
  Object.assign(PW, { sem: { rmseaGuc, qncUst, qncAlt, aracilikMC, tostGuc, uretec } });
})();
