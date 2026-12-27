/* ==========================================================================
   Acadex Power · güç analizi motoru (pw-motor.js), Faz 1 · 20.12.2026
   Power Analysis'in (Faul ve ark., 2007, 2009) kullandığı dağılım temelli yaklaşım: her test bir güç işlevi
   guc(p) = P(H1 altında test istatistiği ret bölgesinde) olarak tanımlanır; beş analiz türü aynı işlevin çözümüdür:
     apriori    — en küçük N (iki grupta toplam N; n1 = ⌈N/(1+r)⌉, n2 = N − n1, r = n2/n1 tahsis oranı) öyle ki güç ≥ hedef
     posthoc    — verilen N ile güç
     duyarlilik — hedef güce ulaşan (en küçük, pozitif yönde) etki büyüklüğü
     olcut      — hedef güce ulaşan α (kritik değer)
     uzlasma    — β/α = q oranını sağlayan α (compromise; Erdfelder, 1984)
   Faz 1 testleri (18): t ailesi 11, χ² 3, z 4. Faz 2 (17): F ailesi — ANOVA (tek yönlü, özel etkiler), ANCOVA,
   tekrarlı ölçümler ANOVA (arası, içi, etkileşim; ε; üç etki büyüklüğü tanımı), Hotelling T² (1–2 grup), MANOVA (genel, özel),
   tekrarlı ölçümler MANOVA (arası, içi, etkileşim; Pillai V, O'Brien-Shieh), regresyon R² ve R² artışı, iki varyans, genel F. Bağımsız iki grup ve regresyon testleri Power Analysis kılavuzunun ve
   Faul ve ark. (2009) örneklerinin sayılarını birebir verir (tests/fixtures/power-ref.json).
   Wilcoxon testleri A.R.E. yöntemi: N yerine N·k ile t testi (k: ana dağılıma göre asimptotik göreli etkinlik;
   normal 3/π, lojistik π²/9, Laplace 3/2, en küçük A.R.E. 108/125).
   Bağımlı korelasyonlar Steiger (1980) Z₁* ve Z₂*: istatistik H0 altında ölçeklenir, H1 altında ortalama
   q√(N−3)/√(2−2c₀), SS √((2−2c₁)/(2−2c₀)) (c₀ H0'da, c₁ H1'de; Faul ve ark. 2009 örnekleri 1663 ve 408 ile birebir).
   DOM'suz; Node'da da çalışır.
   ========================================================================== */
const PW = (() => {
  'use strict';
  const D = DAG, SURUM = 'pw-motor 2.0';
  const ARE = { normal: 3 / Math.PI, lojistik: (Math.PI * Math.PI) / 9, laplace: 1.5, minare: 108 / 125 };
  const ARE_AD = { normal: { tr: 'Normal', en: 'Normal' }, lojistik: { tr: 'Lojistik', en: 'Logistic' }, laplace: { tr: 'Laplace', en: 'Laplace' }, minare: { tr: 'En küçük A.R.E.', en: 'min ARE' } };
  /* ---------------- ortak güç işlevleri ---------------- */
  function tGuc(delta, df, alfa, kuyruk) { if (!(df > 0)) return null;
    if (kuyruk === 2) { const c = D.qtUst(alfa / 2, df); return { guc: D.snt(c, df, delta) + D.pnt(-c, df, delta), kritik: [-c, c], dag: { tur: 't', df, ncp: delta, kritik: [-c, c] } }; }
    const c = D.qtUst(alfa, df); if (delta >= 0) return { guc: D.snt(c, df, delta), kritik: [c], dag: { tur: 't', df, ncp: delta, kritik: [c] } };
    return { guc: D.pnt(-c, df, delta), kritik: [-c], dag: { tur: 't', df, ncp: delta, kritik: [-c] } }; }
  function zGuc(m, s, alfa, kuyruk) { /* H0: N(0,1); H1: N(m, s²) */
    if (kuyruk === 2) { const c = D.qnorm(1 - alfa / 2); return { guc: D.snorm((c - m) / s) + D.pnorm((-c - m) / s), kritik: [-c, c], dag: { tur: 'z', m, s, kritik: [-c, c] } }; }
    const c = D.qnorm(1 - alfa); if (m >= 0) return { guc: D.snorm((c - m) / s), kritik: [c], dag: { tur: 'z', m, s, kritik: [c] } };
    return { guc: D.pnorm((-c - m) / s), kritik: [-c], dag: { tur: 'z', m, s, kritik: [-c] } }; }
  function fGuc(lam, df1, df2, alfa) { if (!(df1 > 0 && df2 > 0 && lam >= 0)) return null; const c = D.qfUst(alfa, df1, df2); return { guc: D.snf(c, df1, df2, lam), kritik: [c], dag: { tur: 'F', df1, df2, ncp: lam, kritik: [c] } }; }
  /* tekrarlı ölçümlerde etki büyüklüğü tanımı (Power Analysis Options): gpower = varsayılan (ρ ile, Faul ve ark. 2007),
     spss = SPSS'in kısmi η²'sinden gelen f (λ = f²·N·sd₁), cohen = Cohen (1988) (λ = f²·N·ε) */
  const RM_MOD = [['gpower', { tr: 'Power Analysis varsayılanı (ρ ile)', en: 'Power Analysis default (with ρ)' }], ['spss', { tr: "SPSS'teki gibi (kısmi η²'den)", en: 'As in SPSS' }], ['cohen', { tr: 'Cohen (1988) gibi', en: 'As in Cohen (1988)' }]];
  /* çok değişkenli genel doğrusal hipotez, Pillai V, O'Brien ve Shieh (1999): s = min(p, q), λ = N·s·f²(V), sd₁ = p·q, sd₂ = s(νe − p + s) */
  function pillai(f2V, N, p, q, ve, alfa) { const s = Math.min(p, q), df1 = p * q, df2 = s * (ve - p + s); return Object.assign(fGuc(N * s * f2V, df1, df2, alfa) || { guc: NaN, kritik: [] }, { ncp: N * s * f2V, df: [df1, df2], ek: { s } }); }
  function x2Guc(lam, df, alfa) { const c = D.qchisqUst(alfa, df); return { guc: D.snchisq(c, df, lam), kritik: [c], dag: { tur: 'x2', df, ncp: lam, kritik: [c] } }; }
  /* Steiger (1980) ψ: iki bağımlı korelasyonun kovaryans terimi; ab ile cd (ortak indeks yoksa) */
  const psi2 = (ab, cd, ac, ad, bc, bd) => 0.5 * ((ac - ab * bc) * (bd - bc * cd) + (ad - ac * cd) * (bc - ab * ac) + (ac - ad * cd) * (bd - ab * ad) + (ad - ab * bd) * (bc - bd * cd));
  /* ortak indeks a: r_ab ile r_ac, r_bc */
  const psi1 = (ab, ac, bc) => bc * (1 - ab * ab - ac * ac) - 0.5 * ab * ac * (1 - ab * ab - ac * ac - bc * bc);
  const atanh = (r) => 0.5 * Math.log((1 + r) / (1 - r));
  const ikiN = (N, oran) => { const n1 = Math.ceil(N / (1 + oran) - 1e-9); return { n1, n2: N - n1 }; };

  /* ---------------- test kataloğu ----------------
     girdi: { k, tr, en, min, max, adim, var (varsayılan), etki: true (duyarlılıkta çözülen), secenek: [[değer, {tr,en}]] }
     orn: 'N' (tek örneklem büyüklüğü) | 'iki' (n1, n2 + tahsis oranı) | null (genel testler: N yok) */
  const E = (k, tr, en, varsayilan, o = {}) => Object.assign({ k, tr, en, var: varsayilan }, o);
  const KUY = E('kuyruk', 'Kuyruk', 'Tails', 2, { secenek: [[1, { tr: 'Tek', en: 'One' }], [2, { tr: 'İki', en: 'Two' }]] });
  const TESTLER = [
    { id: 't_bagimsiz', aile: 't', ad: { tr: 'Ortalamalar: iki bağımsız grup farkı', en: 'Means: difference between two independent means (two groups)' }, orn: 'iki', etki: 'd', nMin: 2,
      girdi: [KUY, E('d', 'Etki büyüklüğü d', 'Effect size d', 0.5, { etki: true, min: -10, max: 10, adim: 0.01 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const { n1, n2 } = p, delta = p.d * Math.sqrt((n1 * n2) / (n1 + n2)); return Object.assign(tGuc(delta, n1 + n2 - 2, p.alfa, p.kuyruk), { ncp: delta, df: [n1 + n2 - 2] }); } },
    { id: 't_bag', aile: 't', ad: { tr: 'Ortalamalar: iki bağımlı ortalama farkı (eşleştirilmiş)', en: 'Means: difference between two dependent means (matched pairs)' }, orn: 'N', etki: 'dz', nMin: 2,
      girdi: [KUY, E('dz', 'Etki büyüklüğü dz', 'Effect size dz', 0.5, { etki: true, min: -10, max: 10, adim: 0.01 })],
      hesap: (p) => { const delta = p.dz * Math.sqrt(p.N); return Object.assign(tGuc(delta, p.N - 1, p.alfa, p.kuyruk), { ncp: delta, df: [p.N - 1] }); } },
    { id: 't_ort1', aile: 't', ad: { tr: 'Ortalama: sabitten fark (tek örneklem)', en: 'Means: difference from constant (one sample case)' }, orn: 'N', etki: 'd', nMin: 2,
      girdi: [KUY, E('d', 'Etki büyüklüğü d', 'Effect size d', 0.5, { etki: true, min: -10, max: 10, adim: 0.01 })],
      hesap: (p) => { const delta = p.d * Math.sqrt(p.N); return Object.assign(tGuc(delta, p.N - 1, p.alfa, p.kuyruk), { ncp: delta, df: [p.N - 1] }); } },
    { id: 't_nb', aile: 't', ad: { tr: 'Korelasyon: nokta çift serili model', en: 'Correlation: point biserial model' }, orn: 'N', etki: 'r', nMin: 3,
      girdi: [KUY, E('r', 'Etki büyüklüğü |ρ|', 'Effect size |ρ|', 0.3, { etki: true, min: -0.9999, max: 0.9999, adim: 0.01 })],
      hesap: (p) => { const delta = Math.sign(p.r) * Math.sqrt((p.r * p.r * p.N) / (1 - p.r * p.r)); return Object.assign(tGuc(delta, p.N - 2, p.alfa, p.kuyruk), { ncp: delta, df: [p.N - 2] }); } },
    { id: 't_egim1', aile: 't', ad: { tr: 'Doğrusal iki değişkenli regresyon: tek grup, eğim büyüklüğü', en: 'Linear bivariate regression: one group, size of slope' }, orn: 'N', etki: 'b', nMin: 3,
      girdi: [KUY, E('b', 'Eğim H1', 'Slope H1', 0.15, { etki: true, min: -1e6, max: 1e6, adim: 0.01 }), E('b0', 'Eğim H0', 'Slope H0', 0, { min: -1e6, max: 1e6, adim: 0.01 }), E('sx', 'σ (X)', 'Std dev σ_x', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('sy', 'σ (Y)', 'Std dev σ_y', 1, { min: 1e-9, max: 1e9, adim: 0.1 })],
      kisit: (p) => (Math.abs((p.b * p.sx) / p.sy) >= 1 ? { tr: '|b·σx/σy| < 1 olmalı (ρ = b·σx/σy).', en: '|b·σx/σy| must be < 1 (ρ = b·σx/σy).' } : null),
      etkiAralik: (p) => { const u = (p.sy / p.sx) * (1 - 1e-12); return [p.b0, u]; },
      hesap: (p) => { const rho = (p.b * p.sx) / p.sy, sig = p.sy * Math.sqrt(1 - rho * rho), delta = (Math.sqrt(p.N) * p.sx * (p.b - p.b0)) / sig; return Object.assign(tGuc(delta, p.N - 2, p.alfa, p.kuyruk), { ncp: delta, df: [p.N - 2], ek: { rho } }); } },
    { id: 't_egim2', aile: 't', ad: { tr: 'Doğrusal iki değişkenli regresyon: iki grup, eğimler arası fark', en: 'Linear bivariate regression: two groups, difference between slopes' }, orn: 'iki', etki: 'fark', nMin: 3,
      girdi: [KUY, E('fark', '|Δ eğim|', '|Δ slope|', 0.5, { etki: true, min: 1e-9, max: 1e6, adim: 0.01 }), E('s', 'Artık σ (ortak)', 'Std dev residual σ', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('sx1', 'σ (X), grup 1', 'Std dev σ_X1', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('sx2', 'σ (X), grup 2', 'Std dev σ_X2', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const { n1, n2 } = p, delta = p.fark / (p.s * Math.sqrt(1 / (n1 * p.sx1 * p.sx1) + 1 / (n2 * p.sx2 * p.sx2))); return Object.assign(tGuc(delta, n1 + n2 - 4, p.alfa, p.kuyruk), { ncp: delta, df: [n1 + n2 - 4] }); } },
    { id: 't_regk', aile: 't', ad: { tr: 'Çoklu doğrusal regresyon: sabit model, tek katsayı', en: 'Linear multiple regression: fixed model, single regression coefficient' }, orn: 'N', etki: 'f2', nMin: null,
      girdi: [KUY, E('f2', 'Etki büyüklüğü f²', 'Effect size f²', 0.15, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('p', 'Toplam yordayıcı sayısı', 'Number of predictors', 3, { min: 1, max: 1000, adim: 1, tam: true })],
      nAlt: (p) => p.p + 2,
      hesap: (p) => { const delta = Math.sqrt(p.f2 * p.N); return Object.assign(tGuc(delta, p.N - p.p - 1, p.alfa, p.kuyruk), { ncp: delta, df: [p.N - p.p - 1] }); } },
    ...[['w_ort1', 'Wilcoxon işaretli sıralar: sabitten fark (tek örneklem)', 'Wilcoxon signed-rank test: means, difference from constant (one sample case)', 'd'], ['w_bag', 'Wilcoxon işaretli sıralar: eşleştirilmiş çiftler', 'Wilcoxon signed-rank test: matched pairs', 'dz']].map(([id, tr, en, ek]) => ({ id, aile: 't', ad: { tr, en }, orn: 'N', etki: ek, nMin: 2, are: true,
      girdi: [KUY, E(ek, `Etki büyüklüğü ${ek}`, `Effect size ${ek}`, 0.5, { etki: true, min: -10, max: 10, adim: 0.01 }), E('ana', 'Ana dağılım', 'Parent distribution', 'lojistik', { secenek: Object.keys(ARE).map((a) => [a, ARE_AD[a]]) })],
      hesap: (p) => { const k = ARE[p.ana], Nk = p.N * k, delta = p[ek] * Math.sqrt(Nk); return Object.assign(tGuc(delta, Nk - 1, p.alfa, p.kuyruk), { ncp: delta, df: [Nk - 1], ek: { are: k } }); } })),
    { id: 'w_mwu', aile: 't', ad: { tr: 'Wilcoxon-Mann-Whitney: iki bağımsız grup', en: 'Wilcoxon-Mann-Whitney test (two groups)' }, orn: 'iki', etki: 'd', nMin: 2, are: true,
      girdi: [KUY, E('d', 'Etki büyüklüğü d', 'Effect size d', 0.5, { etki: true, min: -10, max: 10, adim: 0.01 }), E('ana', 'Ana dağılım', 'Parent distribution', 'lojistik', { secenek: Object.keys(ARE).map((a) => [a, ARE_AD[a]]) }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const k = ARE[p.ana], { n1, n2 } = p, delta = p.d * Math.sqrt((k * n1 * n2) / (n1 + n2)), df = (n1 + n2) * k - 2; return Object.assign(tGuc(delta, df, p.alfa, p.kuyruk), { ncp: delta, df: [df], ek: { are: k } }); } },
    { id: 't_genel', aile: 't', ad: { tr: 'Genel t testi', en: 'Generic t test' }, orn: null, etki: 'ncp', genel: true,
      girdi: [KUY, E('ncp', 'Merkezi olmama parametresi δ', 'Noncentrality parameter δ', 2, { etki: true, min: -1e3, max: 1e3, adim: 0.1 }), E('df', 'Serbestlik derecesi', 'Df', 20, { min: 0.01, max: 1e7, adim: 1 })],
      hesap: (p) => Object.assign(tGuc(p.ncp, p.df, p.alfa, p.kuyruk), { ncp: p.ncp, df: [p.df] }) },
    /* ---------------- F ailesi (Faz 2) ---------------- */
    { id: 'f_anova1', aile: 'F', ad: { tr: 'ANOVA: sabit etkiler, tek yönlü (omnibus)', en: 'ANOVA: Fixed effects, omnibus, one-way' }, orn: 'N', etki: 'f', nKat: (p) => p.k,   /* Power Analysis tek yönlü ANOVA'da toplam N'yi grup sayısının katına yuvarlar (eşit gruplar; kılavuz bölüm 10: 386 değil 390) */
      girdi: [E('f', 'Etki büyüklüğü f', 'Effect size f', 0.25, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('k', 'Grup sayısı', 'Number of groups', 3, { min: 2, max: 1e4, adim: 1, tam: true })],
      nAlt: (p) => p.k + 1, hesap: (p) => { const lam = p.f * p.f * p.N; return Object.assign(fGuc(lam, p.k - 1, p.N - p.k, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.k - 1, p.N - p.k] }); } },
    { id: 'f_anova_ozel', aile: 'F', ad: { tr: 'ANOVA: sabit etkiler; özel, ana etkiler ve etkileşimler', en: 'ANOVA: Fixed effects, special, main effects and interactions' }, orn: 'N', etki: 'f',
      girdi: [E('f', 'Etki büyüklüğü f', 'Effect size f', 0.25, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('df1', 'Pay serbestlik derecesi', 'Numerator df', 2, { min: 1, max: 1e5, adim: 1, tam: true }), E('k', 'Grup (hücre) sayısı', 'Number of groups', 6, { min: 2, max: 1e5, adim: 1, tam: true })],
      nAlt: (p) => p.k + 1, hesap: (p) => { const lam = p.f * p.f * p.N; return Object.assign(fGuc(lam, p.df1, p.N - p.k, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.df1, p.N - p.k] }); } },
    { id: 'f_ancova', aile: 'F', ad: { tr: 'ANCOVA: sabit etkiler; ana etkiler ve etkileşimler', en: 'ANCOVA: Fixed effects, main effects and interactions' }, orn: 'N', etki: 'f',
      girdi: [E('f', 'Etki büyüklüğü f', 'Effect size f', 0.25, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('df1', 'Pay serbestlik derecesi', 'Numerator df', 2, { min: 1, max: 1e5, adim: 1, tam: true }), E('k', 'Grup (hücre) sayısı', 'Number of groups', 3, { min: 2, max: 1e5, adim: 1, tam: true }), E('cov', 'Kovaryat sayısı', 'Number of covariates', 1, { min: 1, max: 1e3, adim: 1, tam: true })],
      nAlt: (p) => p.k + p.cov + 1, hesap: (p) => { const lam = p.f * p.f * p.N, df2 = p.N - p.k - p.cov; return Object.assign(fGuc(lam, p.df1, df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.df1, df2] }); } },
    ...[['f_rm_ara', 'Tekrarlı ölçümler ANOVA: gruplar arası etki', 'ANOVA: Repeated measures, between factors', 'ara'], ['f_rm_ic', 'Tekrarlı ölçümler ANOVA: grup içi (zaman) etkisi', 'ANOVA: Repeated measures, within factors', 'ic'], ['f_rm_etk', 'Tekrarlı ölçümler ANOVA: iç-arası etkileşim', 'ANOVA: Repeated measures, within-between interaction', 'etk']].map(([id, tr, en, tur]) => ({ id, aile: 'F', ad: { tr, en }, orn: 'N', etki: 'f', rm: tur,
      girdi: [E('f', 'Etki büyüklüğü f', 'Effect size f', 0.25, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('k', 'Grup sayısı', 'Number of groups', tur === 'ic' ? 1 : 2, { min: tur === 'ic' ? 1 : 2, max: 1e4, adim: 1, tam: true }), E('m', 'Ölçüm sayısı', 'Number of measurements', 3, { min: 2, max: 1e3, adim: 1, tam: true }), E('rho', 'Ölçümler arası korelasyon ρ', 'Corr among rep measures', 0.5, { min: -0.9999, max: 0.9999, adim: 0.05 }),
        ...(tur === 'ara' ? [] : [E('eps', 'Küresellik düzeltmesi ε', 'Nonsphericity correction ε', 1, { min: 0.0001, max: 1, adim: 0.05 })]), E('mod', 'Etki büyüklüğü tanımı', 'Effect size specification', 'gpower', { secenek: RM_MOD })],
      kisit: (p) => (p.eps !== undefined && p.eps < 1 / (p.m - 1) - 1e-12 ? { tr: `ε en az 1/(m − 1) = ${(1 / (p.m - 1)).toFixed(4)} olabilir.`, en: `ε must be at least 1/(m − 1) = ${(1 / (p.m - 1)).toFixed(4)}.` } : null),
      nAlt: (p) => p.k + 1,
      hesap: (p) => { const f2 = p.f * p.f, eps = p.eps === undefined ? 1 : p.eps; let lam, df1, df2;
        if (tur === 'ara') { df1 = p.k - 1; df2 = p.N - p.k; lam = p.mod === 'gpower' ? (f2 * p.N * p.m) / (1 + (p.m - 1) * p.rho) : f2 * p.N; }
        else { df1 = (tur === 'ic' ? 1 : p.k - 1) * (p.m - 1) * eps; df2 = (p.N - p.k) * (p.m - 1) * eps; lam = p.mod === 'gpower' ? (f2 * p.N * p.m * eps) / (1 - p.rho) : p.mod === 'spss' ? f2 * p.N * df1 : f2 * p.N * eps; }
        return Object.assign(fGuc(lam, df1, df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [df1, df2] }); } })),
    { id: 'f_hot1', aile: 'F', ad: { tr: 'Hotelling T²: tek grup ortalama vektörü', en: 'Hotelling T²: One group mean vector' }, orn: 'N', etki: 'D',
      girdi: [E('D', 'Etki büyüklüğü Δ (Mahalanobis)', 'Effect size Δ', 0.5, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('p', 'Yanıt değişkeni sayısı', 'Number of response variables', 2, { min: 1, max: 1e3, adim: 1, tam: true })],
      nAlt: (p) => p.p + 1, hesap: (p) => { const lam = p.D * p.D * p.N; return Object.assign(fGuc(lam, p.p, p.N - p.p, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.p, p.N - p.p] }); } },
    { id: 'f_hot2', aile: 'F', ad: { tr: 'Hotelling T²: iki grup ortalama vektörü', en: 'Hotelling T²: Two group mean vectors' }, orn: 'iki', etki: 'D', nMin: 2,
      girdi: [E('D', 'Etki büyüklüğü Δ (Mahalanobis)', 'Effect size Δ', 0.5, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('p', 'Yanıt değişkeni sayısı', 'Number of response variables', 2, { min: 1, max: 1e3, adim: 1, tam: true }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const { n1, n2 } = p, lam = (p.D * p.D * n1 * n2) / (n1 + n2), df2 = n1 + n2 - p.p - 1; return Object.assign(fGuc(lam, p.p, df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.p, df2] }); } },
    { id: 'f_manova', aile: 'F', ad: { tr: 'MANOVA: genel etkiler', en: 'MANOVA: Global effects' }, orn: 'N', etki: 'f2V', cok: true,
      girdi: [E('f2V', 'Etki büyüklüğü f²(V)', 'Effect size f²(V)', 0.0625, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('k', 'Grup sayısı', 'Number of groups', 3, { min: 2, max: 1e4, adim: 1, tam: true }), E('p', 'Yanıt değişkeni sayısı', 'Number of response variables', 2, { min: 1, max: 1e3, adim: 1, tam: true })],
      nAlt: (p) => p.k + p.p - Math.min(p.p, p.k - 1) + 1, hesap: (p) => pillai(p.f2V, p.N, p.p, p.k - 1, p.N - p.k, p.alfa) },
    { id: 'f_manova_ozel', aile: 'F', ad: { tr: 'MANOVA: özel etkiler ve etkileşimler', en: 'MANOVA: Special effects and interactions' }, orn: 'N', etki: 'f2V', cok: true,
      girdi: [E('f2V', 'Etki büyüklüğü f²(V)', 'Effect size f²(V)', 0.0625, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('k', 'Grup (hücre) sayısı', 'Number of groups', 6, { min: 2, max: 1e4, adim: 1, tam: true }), E('p', 'Yanıt değişkeni sayısı', 'Number of response variables', 2, { min: 1, max: 1e3, adim: 1, tam: true }), E('q', 'Etkinin serbestlik derecesi', 'Number of predictors (effect df)', 2, { min: 1, max: 1e3, adim: 1, tam: true })],
      nAlt: (p) => p.k + p.p - Math.min(p.p, p.q) + 1, hesap: (p) => pillai(p.f2V, p.N, p.p, p.q, p.N - p.k, p.alfa) },
    ...[['f_rmm_ara', 'Tekrarlı ölçümler MANOVA: gruplar arası etki', 'MANOVA: Repeated measures, between factors', 'ara'], ['f_rmm_ic', 'Tekrarlı ölçümler MANOVA: grup içi etki', 'MANOVA: Repeated measures, within factors', 'ic'], ['f_rmm_etk', 'Tekrarlı ölçümler MANOVA: iç-arası etkileşim', 'MANOVA: Repeated measures, within-between interaction', 'etk']].map(([id, tr, en, tur]) => ({ id, aile: 'F', ad: { tr, en }, orn: 'N', etki: 'f2V', cok: true,
      girdi: [E('f2V', 'Etki büyüklüğü f²(V)', 'Effect size f²(V)', 0.0625, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('k', 'Grup sayısı', 'Number of groups', tur === 'ic' ? 1 : 2, { min: tur === 'ic' ? 1 : 2, max: 1e4, adim: 1, tam: true }), E('m', 'Ölçüm sayısı', 'Number of measurements', 3, { min: 2, max: 1e3, adim: 1, tam: true })],
      /* ölçümler dönüştürülür: arası p = 1 (toplam puan), q = k − 1; içi p = m − 1, q = 1; etkileşim p = m − 1, q = k − 1 */
      nAlt: (p) => { const pp = tur === 'ara' ? 1 : p.m - 1, q = tur === 'ic' ? 1 : p.k - 1; return p.k + pp - Math.min(pp, q) + 1; },
      hesap: (p) => pillai(p.f2V, p.N, tur === 'ara' ? 1 : p.m - 1, tur === 'ic' ? 1 : p.k - 1, p.N - p.k, p.alfa) })),
    { id: 'f_r2', aile: 'F', ad: { tr: 'Çoklu doğrusal regresyon: sabit model, R² sıfırdan farkı', en: 'Linear multiple regression: Fixed model, R² deviation from zero' }, orn: 'N', etki: 'f2',
      girdi: [E('f2', 'Etki büyüklüğü f²', 'Effect size f²', 0.15, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('p', 'Yordayıcı sayısı', 'Number of predictors', 3, { min: 1, max: 1e3, adim: 1, tam: true })],
      nAlt: (p) => p.p + 2, hesap: (p) => { const lam = p.f2 * p.N, df2 = p.N - p.p - 1; return Object.assign(fGuc(lam, p.p, df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.p, df2] }); } },
    { id: 'f_r2artis', aile: 'F', ad: { tr: 'Çoklu doğrusal regresyon: sabit model, R² artışı', en: 'Linear multiple regression: Fixed model, R² increase' }, orn: 'N', etki: 'f2',
      girdi: [E('f2', 'Etki büyüklüğü f²', 'Effect size f²', 0.15, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('q', 'Sınanan yordayıcı sayısı', 'Number of tested predictors', 1, { min: 1, max: 1e3, adim: 1, tam: true }), E('p', 'Toplam yordayıcı sayısı', 'Total number of predictors', 3, { min: 1, max: 1e3, adim: 1, tam: true })],
      kisit: (p) => (p.q > p.p ? { tr: 'Sınanan yordayıcı sayısı toplamdan büyük olamaz.', en: 'Tested predictors cannot exceed total predictors.' } : null),
      nAlt: (p) => p.p + 2, hesap: (p) => { const lam = p.f2 * p.N, df2 = p.N - p.p - 1; return Object.assign(fGuc(lam, p.q, df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: lam, df: [p.q, df2] }); } },
    { id: 'f_var2', aile: 'F', ad: { tr: 'Varyanslar: iki varyansın eşitliği', en: 'Variance: Test of equality (two sample case)' }, orn: 'iki', etki: 'oranv', nMin: 2,
      girdi: [KUY, E('oranv', 'Varyans oranı σ₁²/σ₂²', 'Ratio var1/var0', 1.5, { etki: true, min: 1e-6, max: 1e6, adim: 0.05 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (Math.abs(p.oranv - 1) < 1e-3 ? { tr: 'Varyans oranı 1\'den farklı olmalı.', en: 'Variance ratio must differ from 1.' } : null),
      etkiAralik: (p) => (p.oranv < 1 ? [1e-9, 1] : [1, 1e6]),
      hesap: (p) => { const d1 = p.n2 - 1, d2 = p.n1 - 1, r = p.oranv;   /* Power Analysis: pay sd n₂ − 1 (kılavuz bölüm 15: oran 2'de 148 + 295) */ let guc, kritik;
        if (p.kuyruk === 2) { const lo = D.qfAlt(p.alfa / 2, d1, d2), hi = D.qfUst(p.alfa / 2, d1, d2); kritik = [lo, hi]; guc = D.pf(lo / r, d1, d2) + D.sf(hi / r, d1, d2); }
        else if (r > 1) { const hi = D.qfUst(p.alfa, d1, d2); kritik = [hi]; guc = D.sf(hi / r, d1, d2); } else { const lo = D.qfAlt(p.alfa, d1, d2); kritik = [lo]; guc = D.pf(lo / r, d1, d2); }
        return { guc, kritik, ncp: null, df: [d1, d2], dag: { tur: 'Folc', df1: d1, df2: d2, olcek: r, kritik } }; } },
    { id: 'f_genel', aile: 'F', ad: { tr: 'Genel F testi', en: 'Generic F test' }, orn: null, etki: 'ncp', genel: true,
      girdi: [E('ncp', 'Merkezi olmama parametresi λ', 'Noncentrality parameter λ', 10, { etki: true, min: 0, max: 1e5, adim: 0.5 }), E('df1', 'Pay serbestlik derecesi', 'Numerator df', 2, { min: 0.01, max: 1e6, adim: 1 }), E('df2', 'Payda serbestlik derecesi', 'Denominator df', 60, { min: 0.01, max: 1e7, adim: 1 })],
      hesap: (p) => Object.assign(fGuc(p.ncp, p.df1, p.df2, p.alfa) || { guc: NaN, kritik: [] }, { ncp: p.ncp, df: [p.df1, p.df2] }) },
    /* χ² */
    { id: 'k_uyum', aile: 'x2', ad: { tr: 'Uyum iyiliği testleri: olumsallık tabloları', en: 'Goodness-of-fit tests: contingency tables' }, orn: 'N', etki: 'w', nMin: 1,
      girdi: [E('w', 'Etki büyüklüğü w', 'Effect size w', 0.3, { etki: true, min: 1e-9, max: 100, adim: 0.01 }), E('sd', 'Serbestlik derecesi', 'Df', 1, { min: 1, max: 1e5, adim: 1, tam: true })],
      hesap: (p) => { const lam = p.w * p.w * p.N; return Object.assign(x2Guc(lam, p.sd, p.alfa), { ncp: lam, df: [p.sd] }); } },
    { id: 'k_var', aile: 'x2', ad: { tr: 'Varyans: sabitten fark (tek örneklem)', en: 'Variance: difference from constant (one sample case)' }, orn: 'N', etki: 'oranv', nMin: 2,
      girdi: [KUY, E('oranv', 'Varyans oranı σ²/σ₀²', 'Ratio var1/var0', 1.5, { etki: true, min: 1e-6, max: 1e6, adim: 0.05 })],
      kisit: (p) => (Math.abs(p.oranv - 1) < 1e-3 ? { tr: 'Varyans oranı 1\'den farklı olmalı.', en: 'Variance ratio must differ from 1.' } : null),
      etkiAralik: (p) => (p.oranv < 1 ? [1e-9, 1] : [1, 1e6]),
      hesap: (p) => { const df = p.N - 1, r = p.oranv; let guc, kritik;
        if (p.kuyruk === 2) { const lo = D.qchisqAlt(p.alfa / 2, df), hi = D.qchisqUst(p.alfa / 2, df); kritik = [lo, hi]; guc = D.pchisq(lo / r, df) + D.schisq(hi / r, df); }
        else if (r > 1) { const hi = D.qchisqUst(p.alfa, df); kritik = [hi]; guc = D.schisq(hi / r, df); } else { const lo = D.qchisqAlt(p.alfa, df); kritik = [lo]; guc = D.pchisq(lo / r, df); }
        return { guc, kritik, ncp: null, df: [df], dag: { tur: 'x2olc', df, olcek: r, kritik } }; } },
    { id: 'k_genel', aile: 'x2', ad: { tr: 'Genel χ² testi', en: 'Generic χ² test' }, orn: null, etki: 'ncp', genel: true,
      girdi: [E('ncp', 'Merkezi olmama parametresi λ', 'Noncentrality parameter λ', 10, { etki: true, min: 0, max: 1e5, adim: 0.5 }), E('df', 'Serbestlik derecesi', 'Df', 5, { min: 0.01, max: 1e6, adim: 1 })],
      hesap: (p) => Object.assign(x2Guc(p.ncp, p.df, p.alfa), { ncp: p.ncp, df: [p.df] }) },
    /* z */
    { id: 'z_r2', aile: 'z', ad: { tr: 'Korelasyon: iki bağımsız Pearson r farkı', en: 'Correlations: two independent Pearson r\'s' }, orn: 'iki', etki: 'q', nMin: 4,
      girdi: [KUY, E('q', 'Etki büyüklüğü q', 'Effect size q', 0.3, { etki: true, min: -20, max: 20, adim: 0.01 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const { n1, n2 } = p, m = p.q / Math.sqrt(1 / (n1 - 3) + 1 / (n2 - 3)); return Object.assign(zGuc(m, 1, p.alfa, p.kuyruk), { ncp: m, df: [] }); } },
    { id: 'z_rbag', aile: 'z', ad: { tr: 'Korelasyon: iki bağımlı Pearson r farkı (ortak indeks)', en: 'Correlations: two dependent Pearson r\'s (common index)' }, orn: 'N', etki: 'rac', nMin: 4,
      girdi: [KUY, E('rac', 'H1 korelasyonu ρ_ac', 'H1 corr ρ_ac', 0.4, { etki: true, min: -0.9999, max: 0.9999, adim: 0.01 }), E('rab', 'H0 korelasyonu ρ_ab', 'H0 corr ρ_ab', 0.2, { min: -0.9999, max: 0.9999, adim: 0.01 }), E('rbc', 'Korelasyon ρ_bc', 'Corr ρ_bc', 0.5, { min: -0.9999, max: 0.9999, adim: 0.01 })],
      kisit: (p) => { const d = 1 - p.rab ** 2 - p.rac ** 2 - p.rbc ** 2 + 2 * p.rab * p.rac * p.rbc; return d <= 0 ? { tr: 'Üç korelasyon birlikte olanaksız (korelasyon matrisi pozitif tanımlı değil).', en: 'The three correlations are not jointly possible (matrix not positive definite).' } : null; },
      etkiAralik: (p) => [p.rab, p.rab * p.rbc + Math.sqrt((1 - p.rab * p.rab) * (1 - p.rbc * p.rbc)) - 1e-9],   /* üst sınır: korelasyon matrisi pozitif tanımlı */
      hesap: (p) => { const c0 = psi1(p.rab, p.rab, p.rbc) / (1 - p.rab * p.rab) ** 2, c1 = psi1(p.rab, p.rac, p.rbc) / ((1 - p.rab * p.rab) * (1 - p.rac * p.rac)), q = atanh(p.rac) - atanh(p.rab), m = (q * Math.sqrt(p.N - 3)) / Math.sqrt(2 - 2 * c0), s = Math.sqrt((2 - 2 * c1) / (2 - 2 * c0));
        return Object.assign(zGuc(m, s, p.alfa, p.kuyruk), { ncp: m, df: [], ek: { q, s } }); } },
    { id: 'z_rbag0', aile: 'z', ad: { tr: 'Korelasyon: iki bağımlı Pearson r farkı (ortak indeks yok)', en: 'Correlations: two dependent Pearson r\'s (no common index)' }, orn: 'N', etki: 'rcd', nMin: 4,
      girdi: [KUY, E('rcd', 'H1 korelasyonu ρ_cd', 'H1 corr ρ_cd', 0.5, { etki: true, min: -0.9999, max: 0.9999, adim: 0.01 }), E('rab', 'H0 korelasyonu ρ_ab', 'H0 corr ρ_ab', 0.3, { min: -0.9999, max: 0.9999, adim: 0.01 }), E('rac', 'Korelasyon ρ_ac', 'Corr ρ_ac', 0.3, { min: -0.9999, max: 0.9999, adim: 0.01 }), E('rad', 'Korelasyon ρ_ad', 'Corr ρ_ad', 0.3, { min: -0.9999, max: 0.9999, adim: 0.01 }), E('rbc', 'Korelasyon ρ_bc', 'Corr ρ_bc', 0.3, { min: -0.9999, max: 0.9999, adim: 0.01 }), E('rbd', 'Korelasyon ρ_bd', 'Corr ρ_bd', 0.3, { min: -0.9999, max: 0.9999, adim: 0.01 })],
      etkiAralik: (p) => [p.rab, 0.9999],
      hesap: (p) => { const c0 = psi2(p.rab, p.rab, p.rac, p.rad, p.rbc, p.rbd) / (1 - p.rab * p.rab) ** 2, c1 = psi2(p.rab, p.rcd, p.rac, p.rad, p.rbc, p.rbd) / ((1 - p.rab * p.rab) * (1 - p.rcd * p.rcd)), q = atanh(p.rcd) - atanh(p.rab), m = (q * Math.sqrt(p.N - 3)) / Math.sqrt(2 - 2 * c0), s = Math.sqrt((2 - 2 * c1) / (2 - 2 * c0));
        if (!(2 - 2 * c0 > 0 && 2 - 2 * c1 > 0)) return null; return Object.assign(zGuc(m, s, p.alfa, p.kuyruk), { ncp: m, df: [], ek: { q, s } }); } },
    { id: 'z_genel', aile: 'z', ad: { tr: 'Genel z testi', en: 'Generic z test' }, orn: null, etki: 'm1', genel: true,
      girdi: [KUY, E('m1', 'H1 ortalaması', 'Mean H1', 2, { etki: true, min: -1e3, max: 1e3, adim: 0.1 }), E('s1', 'H1 standart sapması', 'SD H1', 1, { min: 1e-6, max: 1e3, adim: 0.1 })],
      hesap: (p) => Object.assign(zGuc(p.m1, p.s1, p.alfa, p.kuyruk), { ncp: p.m1, df: [] }) }
  ];
  const AILE = { t: { tr: 't testleri', en: 't tests' }, F: { tr: 'F testleri', en: 'F tests' }, x2: { tr: 'χ² testleri', en: 'χ² tests' }, z: { tr: 'z testleri', en: 'z tests' }, exact: { tr: 'Kesin testler', en: 'Exact tests' } };
  const TUR = { apriori: { tr: 'A priori: gerekli örneklem büyüklüğü', en: 'A priori: compute required sample size' }, posthoc: { tr: 'Post hoc: gerçekleşen güç', en: 'Post hoc: compute achieved power' }, duyarlilik: { tr: 'Duyarlılık: saptanabilir etki büyüklüğü', en: 'Sensitivity: compute required effect size' }, olcut: { tr: 'Ölçüt: gerekli α', en: 'Criterion: compute required α' }, uzlasma: { tr: 'Uzlaşma: β/α oranına göre α ve güç', en: 'Compromise: compute implied α & power' } };
  const testBul = (id) => TESTLER.find((t) => t.id === id);
  const turler = (T) => T.turlar || (T.genel ? ['posthoc', 'olcut', 'uzlasma'] : ['apriori', 'posthoc', 'duyarlilik', 'olcut', 'uzlasma']);

  /* ---------------- çözücü ---------------- */
  const KUCUK = 1e-12;
  function tamamla(T, p) { const q = Object.assign({}, p); for (const g of T.girdi) if (q[g.k] === undefined) q[g.k] = g.var; if (T.orn === 'iki' && q.N !== undefined && (q.n1 === undefined || q.n2 === undefined)) Object.assign(q, ikiN(q.N, q.oran)); if (T.orn === 'iki' && q.n1 !== undefined && q.n2 !== undefined) q.N = q.n1 + q.n2; return q; }
  function gucAl(T, p) { const r = T.hesap(p); return r && isFinite(r.guc) ? r : null; }
  const nAlt = (T, p) => (T.nAlt ? T.nAlt(p) : T.orn === 'iki' ? Math.max(2 * (T.nMin || 2), 4) : T.nMin || 2);
  /* β/α oranı: qBA (26.12.2026). Eski çağrılar 'q' yollar; korelasyon farkı, MANOVA özel ve R² artışında 'q' testin KENDİ girdisidir, orada qBA şart */
  const oranBA = (p) => (p.qBA !== undefined ? p.qBA : p.q);
  function denetle(T, p, tur) { for (const g of T.girdi) { const v = p[g.k]; if (g.secenek) continue; if (!(typeof v === 'number' && isFinite(v))) return { tr: `"${g.tr}" bir sayı olmalı.`, en: `"${g.en}" must be a number.` }; if ((g.min !== undefined && v < g.min) || (g.max !== undefined && v > g.max)) return { tr: `"${g.tr}" ${g.min} ile ${g.max} arasında olmalı.`, en: `"${g.en}" must be between ${g.min} and ${g.max}.` }; if (g.tam && !Number.isInteger(v)) return { tr: `"${g.tr}" tam sayı olmalı.`, en: `"${g.en}" must be an integer.` }; }
    if (tur !== 'olcut' && tur !== 'uzlasma' && !(p.alfa > 0 && p.alfa < 1)) return { tr: 'α 0 ile 1 arasında olmalı.', en: 'α must be between 0 and 1.' };
    if ((tur === 'apriori' || tur === 'duyarlilik' || tur === 'olcut') && !(p.hedef > 0 && p.hedef < 1)) return { tr: 'Hedef güç 0 ile 1 arasında olmalı.', en: 'Power must be between 0 and 1.' };
    if (tur === 'uzlasma' && !(oranBA(p) > 0)) return { tr: 'β/α oranı pozitif olmalı.', en: 'β/α ratio must be positive.' };
    if (tur !== 'duyarlilik' && T.kisit) { const k = T.kisit(p); if (k) return k; }
    if (tur !== 'duyarlilik' && T.etki && p[T.etki] === 0 && !T.genel) return { tr: 'Etki büyüklüğü 0 olamaz.', en: 'Effect size cannot be 0.' };
    if (T.orn && tur !== 'apriori') { if (T.orn === 'iki') { if (!(Number.isInteger(p.n1) && Number.isInteger(p.n2) && p.n1 >= (T.nMin || 2) && p.n2 >= (T.nMin || 2))) return { tr: `Grup büyüklükleri en az ${T.nMin || 2} olan tam sayılar olmalı.`, en: `Group sizes must be integers ≥ ${T.nMin || 2}.` }; }
      else if (!(Number.isInteger(p.N) && p.N >= nAlt(T, p))) return { tr: `Toplam örneklem en az ${nAlt(T, p)} olan bir tam sayı olmalı.`, en: `Total sample size must be an integer ≥ ${nAlt(T, p)}.` }; }
    return null; }
  function bolme(f, lo, hi, n = 200) { let flo = f(lo); for (let i = 0; i < n; i++) { const m = 0.5 * (lo + hi), fm = f(m); if ((fm > 0) === (flo > 0)) { lo = m; flo = fm; } else hi = m; if (Math.abs(hi - lo) <= 1e-13 * Math.max(1, Math.abs(m))) break; } return 0.5 * (lo + hi); }
  /* tek çağrıda analiz: tur ∈ TUR; p: girdiler + alfa, hedef (güç), q (β/α), N ya da n1/n2 */
  function analiz(id, tur, giris) { const T = testBul(id); if (!T) throw new Error('Bilinmeyen test: ' + id); if (!turler(T).includes(tur)) throw new Error('Bu test için analiz türü yok: ' + tur);
    let p = tamamla(T, giris); const h = denetle(T, p, tur); if (h) return { hata: h };
    let r;
    if (tur === 'posthoc') r = gucAl(T, p);
    else if (tur === 'apriori' && T.tarama) { /* kesikli testler: güç N'de tekdüze değil (testere dişi); Power Analysis gibi hedefi sağlayan EN KÜÇÜK N, baştan tarayarak.
         Pahalı testlerde (koşulsuz) tarama yaklaşık çözümün biraz altından başlar: T.taramaBas */
      const bas = Math.max(T.orn === 'iki' ? T.nMin || 2 : nAlt(T, p), T.taramaBas ? Math.floor(T.taramaBas(p)) : 0), ust = T.taramaUst || 20000; let bulundu = null;
      for (let n = bas; n <= ust; n++) { const q = Object.assign({}, p); if (T.orn === 'iki') Object.assign(q, { n1: n, n2: Math.max(T.nMin || 2, Math.ceil(p.oran * n - 1e-9)) }, { N: n + Math.max(T.nMin || 2, Math.ceil(p.oran * n - 1e-9)) }); else q.N = n; const g = gucAl(T, q); if (g && g.guc >= p.hedef) { bulundu = q; r = g; break; } }
      if (!bulundu) return { hata: { tr: `Gerekli örneklem ${T.orn === 'iki' ? 'grup başına ' : ''}${ust} sınırını aşıyor; etki büyüklüğünü ya da hedef gücü gözden geçirin.`, en: `Required sample size exceeds ${ust}${T.orn === 'iki' ? ' per group' : ''}.` } }; p = bulundu; }
    else if (tur === 'apriori') { const yap = (N) => { const q = Object.assign({}, p, { N }); if (T.orn === 'iki') Object.assign(q, ikiN(N, p.oran)); return q; }, tamam = (N) => { const q = yap(N); if (T.orn === 'iki' && (q.n1 < (T.nMin || 2) || q.n2 < (T.nMin || 2))) return false; const g = gucAl(T, q); return g && g.guc >= p.hedef; };
      if (T.orn === 'iki') { /* Power Analysis gibi: n1 gerçel sayı olarak çözülür (n2 = r·n1), sonra ikisi ayrı ayrı yukarı yuvarlanır */
        const g = (n1) => { const q = Object.assign({}, p, { n1, n2: p.oran * n1, N: n1 * (1 + p.oran) }); const r0 = T.hesap(q); return (r0 && isFinite(r0.guc) ? r0.guc : 0) - p.hedef; };
        let a = Math.max(T.nMin || 2, (T.nMin || 2) / p.oran) + 1e-9, b = Math.max(a * 2, 8); if (g(a) >= 0) b = a; else { while (g(b) < 0) { a = b; b *= 2; if (b > 2e8) return { hata: { tr: 'Gerekli örneklem 100 milyonu aşıyor; etki büyüklüğünü ya da hedef gücü gözden geçirin.', en: 'Required N exceeds 100 million; check effect size or power.' } }; } b = bolme(g, a, b); }
        const n1 = Math.max(T.nMin || 2, Math.ceil(b - 1e-9)), n2 = Math.max(T.nMin || 2, Math.ceil(p.oran * b - 1e-9)); p = Object.assign({}, p, { n1, n2, N: n1 + n2 }); r = gucAl(T, p);
        if (r && r.guc < p.hedef) { let k = 0; while (r && r.guc < p.hedef && k++ < 1000) { const m1 = p.n1 + 1; p = Object.assign({}, p, { n1: m1, n2: Math.ceil(p.oran * m1 - 1e-9) }); p.N = p.n1 + p.n2; r = gucAl(T, p); } } }
      else {
      let lo = nAlt(T, p) - 1, hi = Math.max(lo + 1, 4); while (!tamam(hi)) { lo = hi; hi *= 2; if (hi > 2e8) return { hata: { tr: 'Gerekli örneklem 100 milyonu aşıyor; etki büyüklüğünü ya da hedef gücü gözden geçirin.', en: 'Required N exceeds 100 million; check effect size or power.' } }; }
      while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (tamam(m)) hi = m; else lo = m; }
      /* güç N'de tekdüze değilse (kesirli df'li yaklaşımlar) aşağıya doğru tarama: Power Analysis gibi en küçük N */
      for (let N = hi - 1, say = 0; N > nAlt(T, p) - 1 && say < 50; N--, say++) if (tamam(N)) hi = N;
      if (T.nKat) { const k = T.nKat(p); hi = Math.ceil(hi / k) * k; }
      p = yap(hi); r = gucAl(T, p); } }
    else if (tur === 'duyarlilik') { const g = T.girdi.find((x) => x.k === T.etki); let [lo, hi] = T.etkiAralik ? T.etkiAralik(p) : [0, g.max];
      const f = (e) => { const q = Object.assign({}, p, { [T.etki]: e }); const gg = T.hesap(q); return (gg && isFinite(gg.guc) ? gg.guc : 0) - p.hedef; };
      if (T.etkiAralik && !(T.id === 'k_var' || T.id === 'f_var2')) { /* sınırlı etki aralığı: H0 değerinden etki yönünde 96 noktalı tarama, hedefi ilk aşan noktada ikiye bölme.
           Güç etki büyüklüğünde tekdüze olmayabilir (lojistik Wald testinde p → 1'de varyans patlar): tarama en küçük etkiyi bulur. */
        const [a0, b0] = T.etkiAralik(p), az = T.azalan && T.azalan(p), bas = az ? b0 : a0, son = az ? a0 : b0, adim = (son - bas) / 96; let onc = bas + (az ? -1 : 1) * Math.max(KUCUK, Math.abs(bas) * 1e-12), bulundu = null;
        if (f(onc) >= 0) return { hata: { tr: 'Hedef güç α düzeyinden küçük olduğu için etki büyüklüğü tanımsız.', en: 'Target power is below α; effect size undefined.' } };
        for (let i = 1; i <= 96; i++) { const x = i === 96 ? son - (az ? -1 : 1) * Math.max(KUCUK, Math.abs(son) * 1e-12) : bas + i * adim; if (f(x) >= 0) { bulundu = bolme(f, onc, x); break; } onc = x; }
        if (bulundu === null) return { hata: { tr: 'Bu örneklemle hedef güce ulaşan etki büyüklüğü bulunamadı.', en: 'No effect size reaches the target power with this sample size.' } };
        p = Object.assign({}, p, { [T.etki]: bulundu }); }
      else if (T.azalan && T.azalan(p)) { /* etki H0 değerinin altında: güç etki küçüldükçe artar */ const [a, b] = T.etkiAralik(p), lo2 = a + Math.max(KUCUK, Math.abs(a) * 1e-12), hi2 = b - Math.max(KUCUK, Math.abs(b) * 1e-12); if (f(lo2) < 0) return { hata: { tr: 'Bu örneklemle hedef güce ulaşan etki büyüklüğü bulunamadı.', en: 'No effect size reaches the target power with this sample size.' } }; if (f(hi2) >= 0) return { hata: { tr: 'Hedef güç α düzeyinden küçük olduğu için etki büyüklüğü tanımsız.', en: 'Target power is below α; effect size undefined.' } }; p = Object.assign({}, p, { [T.etki]: bolme(f, lo2, hi2) }); }
      else if ((T.id === 'k_var' || T.id === 'f_var2') && p.oranv < 1) { lo = 1e-9; hi = 1 - 1e-9; const e = bolme((x) => -f(x), lo, hi); p = Object.assign({}, p, { [T.etki]: e }); }
      else { lo = lo + Math.max(KUCUK, Math.abs(lo) * 1e-12); if (f(hi) < 0) { let h2 = hi; for (let i = 0; i < 60 && f(h2) < 0 && h2 < g.max; i++) h2 = Math.min(g.max, h2 === 0 ? 1 : h2 * 2); hi = h2; if (f(hi) < 0) return { hata: { tr: 'Bu örneklemle hedef güce ulaşan etki büyüklüğü bulunamadı.', en: 'No effect size reaches the target power with this sample size.' } }; }
        if (f(lo) >= 0) return { hata: { tr: 'Hedef güç α düzeyinden küçük olduğu için etki büyüklüğü tanımsız.', en: 'Target power is below α; effect size undefined.' } };
        const e = bolme(f, lo, hi); p = Object.assign({}, p, { [T.etki]: e }); }
      r = gucAl(T, p); }
    else if (tur === 'olcut') { const f = (a) => { const g = T.hesap(Object.assign({}, p, { alfa: a })); return (g ? g.guc : 0) - p.hedef; }; if (f(1 - 1e-9) < 0) return { hata: { tr: 'α 1\'e yaklaşsa bile hedef güce ulaşılamıyor.', en: 'Target power cannot be reached for any α.' } }; if (f(1e-12) > 0) { p.alfa = 1e-12; } else p.alfa = bolme(f, 1e-12, 1 - 1e-9); r = gucAl(T, p); }
    else if (tur === 'uzlasma') { const f = (a) => { const g = T.hesap(Object.assign({}, p, { alfa: a })); return (1 - (g ? g.guc : 0)) / a - oranBA(p); }; p.alfa = bolme(f, 1e-14, 1 - 1e-12); r = gucAl(T, p); }
    if (!r) return { hata: { tr: 'Bu girdilerle güç hesaplanamadı.', en: 'Power could not be computed with these inputs.' } };
    return Object.assign({ test: T.id, tur, girdi: p, alfa: p.alfa, beta: 1 - r.guc, N: p.N, n1: p.n1, n2: p.n2, etki: T.etki ? p[T.etki] : null, surum: SURUM }, r); }
  /* güç eğrisi: x ekseni N (ya da etki), her noktada güç */
  function egri(id, giris, eksen, xs) { const T = testBul(id), p0 = tamamla(T, giris); return xs.map((x) => { const p = Object.assign({}, p0); if (eksen === 'N') { p.N = x; if (T.orn === 'iki') Object.assign(p, ikiN(x, p.oran)); } else if (eksen === 'alfa') p.alfa = x; else p[eksen] = x; const r = T.hesap(p); return r && isFinite(r.guc) ? r.guc : null; }); }
  return { E, KUY, RM_MOD, fGuc, pillai, SURUM, TESTLER, AILE, TUR, ARE, ARE_AD, testBul, turler, analiz, egri, ikiN, tGuc, zGuc, x2Guc, psi1, psi2 };
})();
if (typeof module !== 'undefined') module.exports = PW;
