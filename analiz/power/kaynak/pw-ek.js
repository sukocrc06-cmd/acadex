/* ==========================================================================
   Acadex Power · Faz 4 araçları (pw-ek.js), 20.12.2026 — DOM'suz
   BELIRLE  etki büyüklüğü hesaplayıcıları (G*Power'daki "Determine" penceresinin karşılığı): etki anahtarına göre yöntemler;
            her yöntem { id, ad, girdi, hesap(g) → { deger, ek?, not? } }. Formüller Cohen (1988), Faul ve ark. (2007, 2009),
            Lakens (2013) ve Borenstein ve ark. (2009) ile aynı; testler bağımsız Python hesabına karşı (tests/fixtures/power-ref.json "belirle").
   XY       X-Y grafiği: y ∈ {güç, N, etki, α}, x ∈ {N, etki, α, hedef güç}, en çok 6 seri (bir parametrenin farklı değerleri).
   HESAP    dağılım hesap makinesi (G*Power "calculator" işlevleri): yoğunluk/olasılık, alt/üst kuyruk, ters.
   SECIM    tasarım temelli test seçimi: sonuç değişkeni × desen → önerilen test(ler).
   PROJE    .acxpow proje dosyası (JSON; sürüm, testler, girdiler, protokol, dil).
   ========================================================================== */
const PWEK = (() => {
  'use strict';
  const D = DAG;
  const sayilar = (s) => String(s ?? '').split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean).map((x) => +x.replace(',', '.'));
  const satirlar = (s) => String(s ?? '').split(/[;\n]+/).map((r) => r.trim()).filter(Boolean).map((r) => r.split(/[,\s]+/).filter(Boolean).map(Number));
  const E = (k, tr, en, v) => ({ k, tr, en, v }), M = (k, tr, en, v) => ({ k, tr, en, v, metin: true });
  const kok = (x) => Math.sqrt(x);
  const hata = (tr, en) => { const e = new Error(tr); e.en = en; throw e; };
  const pozitif = (v, ad) => { if (!(v > 0)) hata(`${ad} pozitif olmalı.`, `${ad} must be positive.`); return v; };
  const olasilik = (v, ad) => { if (!(v >= 0 && v <= 1)) hata(`${ad} 0 ile 1 arasında olmalı.`, `${ad} must be in [0, 1].`); return v; };
  /* ---------- etki büyüklüğü yöntemleri ---------- */
  const dYontem = [
    { id: 'ort', ad: { tr: 'İki grubun ortalaması ve standart sapması', en: 'Means and SDs of two groups' }, girdi: [E('m1', 'Ortalama, 1. grup', 'Mean group 1', 0), E('m2', 'Ortalama, 2. grup', 'Mean group 2', 1), E('s1', 'SS, 1. grup', 'SD group 1', 1), E('s2', 'SS, 2. grup', 'SD group 2', 1), E('n1', 'n₁ (isteğe bağlı)', 'n1 (optional)', 0), E('n2', 'n₂ (isteğe bağlı)', 'n2 (optional)', 0)],
      hesap: (g) => { pozitif(g.s1, 'SS'); pozitif(g.s2, 'SS'); const s = g.n1 > 1 && g.n2 > 1 ? kok(((g.n1 - 1) * g.s1 ** 2 + (g.n2 - 1) * g.s2 ** 2) / (g.n1 + g.n2 - 2)) : kok((g.s1 ** 2 + g.s2 ** 2) / 2); return { deger: Math.abs(g.m2 - g.m1) / s, ek: { sOrtak: s }, not: g.n1 > 1 && g.n2 > 1 ? { tr: 'Ortak SS, n ağırlıklı (Cohen d_s).', en: 'Pooled SD weighted by n (Cohen d_s).' } : { tr: 'Ortak SS = √((s₁² + s₂²)/2) (G*Power gibi).', en: 'Pooled SD = √((s1² + s2²)/2), as in G*Power.' } }; } },
    { id: 't', ad: { tr: 'Bağımsız t değeri ve grup büyüklükleri', en: 't statistic and group sizes' }, girdi: [E('t', 't', 't', 2.5), E('n1', 'n₁', 'n1', 30), E('n2', 'n₂', 'n2', 30)], hesap: (g) => ({ deger: Math.abs(g.t) * kok(1 / pozitif(g.n1, 'n₁') + 1 / pozitif(g.n2, 'n₂')) }) },
    { id: 'r', ad: { tr: 'Korelasyondan (r)', en: 'From a correlation r' }, girdi: [E('r', 'r', 'r', 0.3)], hesap: (g) => { if (!(Math.abs(g.r) < 1)) hata('|r| < 1 olmalı.', '|r| must be < 1.'); return { deger: Math.abs((2 * g.r) / kok(1 - g.r * g.r)) }; } },
    { id: 'or', ad: { tr: 'Odds oranından (lojistik dönüşüm)', en: 'From an odds ratio (logit method)' }, girdi: [E('or', 'Odds oranı', 'Odds ratio', 2)], hesap: (g) => ({ deger: Math.abs(Math.log(pozitif(g.or, 'OR')) * Math.sqrt(3)) / Math.PI, not: { tr: 'd = ln(OR)·√3/π (Borenstein ve ark., 2009).', en: 'd = ln(OR)·√3/π (Borenstein et al., 2009).' } }) },
    { id: 'eta', ad: { tr: 'İki grupta η²\'den', en: 'From η² (two groups)' }, girdi: [E('eta2', 'η²', 'η²', 0.06)], hesap: (g) => { if (!(g.eta2 > 0 && g.eta2 < 1)) hata('η² 0 ile 1 arasında olmalı.', 'η² must be in (0, 1).'); return { deger: 2 * kok(g.eta2 / (1 - g.eta2)) }; } }
  ];
  const BELIRLE = {
    d: dYontem,
    d1: [{ id: 'ort', ad: { tr: 'Ortalama, sabit ve standart sapma', en: 'Mean, constant and SD' }, girdi: [E('m', 'Ortalama (H1)', 'Mean H1', 1), E('m0', 'Sabit (H0)', 'Mean H0', 0), E('s', 'Standart sapma', 'SD', 2)], hesap: (g) => ({ deger: Math.abs(g.m - g.m0) / pozitif(g.s, 'SS') }) },
      { id: 't', ad: { tr: 'Tek örneklem t ve N', en: 'One-sample t and N' }, girdi: [E('t', 't', 't', 2.5), E('N', 'N', 'N', 30)], hesap: (g) => ({ deger: Math.abs(g.t) / kok(pozitif(g.N, 'N')) }) }],
    dz: [{ id: 'ort', ad: { tr: 'İki ölçümün ortalaması, SS\'si ve korelasyonu', en: 'Means, SDs and correlation of the two measures' }, girdi: [E('m1', 'Ortalama, 1. ölçüm', 'Mean group 1', 10), E('m2', 'Ortalama, 2. ölçüm', 'Mean group 2', 11), E('s1', 'SS, 1. ölçüm', 'SD group 1', 2), E('s2', 'SS, 2. ölçüm', 'SD group 2', 2), E('r', 'Ölçümler arası r', 'Correlation r', 0.5)],
        hesap: (g) => { const v = g.s1 ** 2 + g.s2 ** 2 - 2 * g.r * g.s1 * g.s2; if (!(v > 0)) hata('Fark puanlarının varyansı pozitif olmalı (r çok büyük).', 'Variance of differences must be positive.'); return { deger: Math.abs(g.m2 - g.m1) / kok(v), ek: { sFark: kok(v) } }; } },
      { id: 'fark', ad: { tr: 'Fark puanlarının ortalaması ve SS\'si', en: 'Mean and SD of difference scores' }, girdi: [E('md', 'Fark ortalaması', 'Mean of differences', 1), E('sd', 'Fark SS\'si', 'SD of differences', 2)], hesap: (g) => ({ deger: Math.abs(g.md) / pozitif(g.sd, 'SS') }) },
      { id: 't', ad: { tr: 'Bağımlı t ve N', en: 'Paired t and N' }, girdi: [E('t', 't', 't', 2.5), E('N', 'N', 'N', 30)], hesap: (g) => ({ deger: Math.abs(g.t) / kok(pozitif(g.N, 'N')) }) },
      { id: 'dav', ad: { tr: 'Cohen d (ortalama SS ile) ve r\'den', en: 'From d_av and r' }, girdi: [E('d', 'd', 'd', 0.5), E('r', 'r', 'r', 0.5)], hesap: (g) => { if (!(g.r < 1)) hata('r < 1 olmalı.', 'r must be < 1.'); return { deger: Math.abs(g.d) / kok(2 * (1 - g.r)), not: { tr: 'dz = d/√(2(1 − r)), eşit varyans varsayımıyla (Lakens, 2013).', en: 'dz = d/√(2(1 − r)), assuming equal variances (Lakens, 2013).' } }; } }],
    r: [{ id: 'd', ad: { tr: 'Cohen d ve grup büyüklüklerinden', en: 'From d and group sizes' }, girdi: [E('d', 'd', 'd', 0.5), E('n1', 'n₁', 'n1', 50), E('n2', 'n₂', 'n2', 50)], hesap: (g) => { const N = g.n1 + g.n2; return { deger: g.d / kok(g.d * g.d + (N * N) / (pozitif(g.n1, 'n₁') * pozitif(g.n2, 'n₂'))) }; } },
      { id: 'r2', ad: { tr: 'Belirleme katsayısından (r²)', en: 'From r²' }, girdi: [E('r2', 'r²', 'r²', 0.09)], hesap: (g) => ({ deger: kok(olasilik(g.r2, 'r²')) }) },
      { id: 't', ad: { tr: 't ve sd\'den', en: 'From t and df' }, girdi: [E('t', 't', 't', 2.5), E('sd', 'sd', 'df', 40)], hesap: (g) => ({ deger: Math.abs(g.t) / kok(g.t * g.t + pozitif(g.sd, 'sd')) }) }],
    f: [{ id: 'ort', ad: { tr: 'Grup ortalamaları ve ortak SS', en: 'Group means and common SD' }, girdi: [M('ort', 'Grup ortalamaları (virgülle)', 'Group means', '2, 3, 2, 5'), E('s', 'Grup içi ortak SS', 'SD within groups', 2), M('n', 'Grup büyüklükleri (isteğe bağlı)', 'Group sizes (optional)', '')],
        hesap: (g) => { const m = sayilar(g.ort), n = sayilar(g.n); if (m.length < 2) hata('En az iki ortalama girin.', 'Enter at least two means.'); const w = n.length === m.length ? n : m.map(() => 1), W = w.reduce((a, b) => a + b, 0), mu = m.reduce((a, x, i) => a + w[i] * x, 0) / W, sm = kok(m.reduce((a, x, i) => a + w[i] * (x - mu) ** 2, 0) / W); return { deger: sm / pozitif(g.s, 'SS'), ek: { sigmaM: sm, k: m.length } }; } },
      { id: 'eta', ad: { tr: 'η² ya da kısmi η²\'den', en: 'From (partial) η²' }, girdi: [E('eta2', 'η²', 'η²', 0.06)], hesap: (g) => { if (!(g.eta2 > 0 && g.eta2 < 1)) hata('η² 0 ile 1 arasında olmalı.', 'η² must be in (0, 1).'); return { deger: kok(g.eta2 / (1 - g.eta2)), not: { tr: 'f = √(η²/(1 − η²)). Tekrarlı ölçümlerde SPSS kısmi η²\'si kullanıyorsanız "SPSS\'teki gibi" tanımını seçin.', en: 'f = √(η²/(1 − η²)). With SPSS partial η² in repeated measures, choose "As in SPSS".' } }; } },
      { id: 'F', ad: { tr: 'F ve serbestlik derecelerinden', en: 'From F and df' }, girdi: [E('F', 'F', 'F', 4), E('df1', 'sd₁', 'df1', 2), E('df2', 'sd₂', 'df2', 60)], hesap: (g) => { const e = (g.F * g.df1) / (g.F * g.df1 + pozitif(g.df2, 'sd₂')); return { deger: kok(e / (1 - e)), ek: { eta2p: e } }; } }],
    f2: [{ id: 'R2', ad: { tr: 'R²\'den', en: 'From R²' }, girdi: [E('R2', 'R²', 'R²', 0.13)], hesap: (g) => { if (!(g.R2 >= 0 && g.R2 < 1)) hata('R² 0 ile 1 arasında olmalı.', 'R² must be in [0, 1).'); return { deger: g.R2 / (1 - g.R2) }; } },
      { id: 'artis', ad: { tr: 'R² artışından (tam ve indirgenmiş model)', en: 'From R² change' }, girdi: [E('R2t', 'Tam model R²', 'R² full', 0.3), E('R2i', 'İndirgenmiş model R²', 'R² reduced', 0.25)], hesap: (g) => { if (!(g.R2t < 1 && g.R2t > g.R2i)) hata('Tam model R² indirgenmişten büyük ve 1\'den küçük olmalı.', 'R² full must exceed R² reduced and be < 1.'); return { deger: (g.R2t - g.R2i) / (1 - g.R2t) }; } },
      { id: 'kismi', ad: { tr: 'Kısmi R²\'den', en: 'From partial R²' }, girdi: [E('pr2', 'Kısmi R²', 'Partial R²', 0.05)], hesap: (g) => { if (!(g.pr2 >= 0 && g.pr2 < 1)) hata('Kısmi R² 0 ile 1 arasında olmalı.', 'Partial R² must be in [0, 1).'); return { deger: g.pr2 / (1 - g.pr2) }; } },
      { id: 'F', ad: { tr: 'F ve serbestlik derecelerinden', en: 'From F and df' }, girdi: [E('F', 'F', 'F', 4), E('df1', 'sd₁', 'df1', 3), E('df2', 'sd₂', 'df2', 96)], hesap: (g) => ({ deger: (g.F * g.df1) / pozitif(g.df2, 'sd₂') }) }],
    w: [{ id: 'oran', ad: { tr: 'H0 ve H1 oranlarından (uyum iyiliği)', en: 'From H0 and H1 proportions' }, girdi: [M('p0', 'H0 oranları', 'Proportions H0', '0.25, 0.25, 0.25, 0.25'), M('p1', 'H1 oranları', 'Proportions H1', '0.4, 0.2, 0.2, 0.2')],
        hesap: (g) => { const a = sayilar(g.p0), b = sayilar(g.p1); if (a.length !== b.length || a.length < 2) hata('İki listede aynı sayıda (en az 2) oran olmalı.', 'Both lists must have the same length (≥ 2).'); const sa = a.reduce((x, y) => x + y, 0), sb = b.reduce((x, y) => x + y, 0); if (Math.abs(sa - 1) > 1e-6 || Math.abs(sb - 1) > 1e-6) hata('Oranların toplamı 1 olmalı.', 'Proportions must sum to 1.'); return { deger: kok(a.reduce((s, x, i) => s + (b[i] - x) ** 2 / pozitif(x, 'H0 oranı'), 0)), ek: { sd: a.length - 1 } }; } },
      { id: 'tablo', ad: { tr: 'Olumsallık tablosu olasılıklarından', en: 'From a contingency table of probabilities' }, girdi: [M('t', 'Hücre olasılıkları (satırlar ; ile)', 'Cell probabilities (rows separated by ;)', '0.3, 0.2; 0.1, 0.4')],
        hesap: (g) => { const T = satirlar(g.t), r = T.length, c = T[0] ? T[0].length : 0; if (r < 2 || c < 2 || T.some((x) => x.length !== c)) hata('En az 2 × 2, dikdörtgen bir tablo girin.', 'Enter a rectangular table of at least 2 × 2.'); const top = T.flat().reduce((a, b) => a + b, 0), P = T.map((x) => x.map((v) => v / top)), ri = P.map((x) => x.reduce((a, b) => a + b, 0)), cj = P[0].map((_, j) => P.reduce((a, x) => a + x[j], 0)); let s = 0; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) s += (P[i][j] - ri[i] * cj[j]) ** 2 / (ri[i] * cj[j]); return { deger: kok(s), ek: { sd: (r - 1) * (c - 1) }, not: { tr: `Serbestlik derecesi (r − 1)(c − 1) = ${(r - 1) * (c - 1)}.`, en: `df = (r − 1)(c − 1) = ${(r - 1) * (c - 1)}.` } }; } },
      { id: 'V', ad: { tr: 'Cramér V\'den', en: "From Cramér's V" }, girdi: [E('V', 'Cramér V', "Cramér's V", 0.2), E('r', 'Satır sayısı', 'Rows', 3), E('c', 'Sütun sayısı', 'Columns', 3)], hesap: (g) => ({ deger: g.V * kok(Math.min(g.r, g.c) - 1) }) },
      { id: 'x2', ad: { tr: 'χ² ve N\'den', en: 'From χ² and N' }, girdi: [E('x2', 'χ²', 'χ²', 10), E('N', 'N', 'N', 200)], hesap: (g) => ({ deger: kok(g.x2 / pozitif(g.N, 'N')) }) }],
    q: [{ id: 'r', ad: { tr: 'İki korelasyondan (Fisher z farkı)', en: 'From two correlations' }, girdi: [E('r1', 'r₁', 'r1', 0.5), E('r2', 'r₂', 'r2', 0.3)], hesap: (g) => { if (!(Math.abs(g.r1) < 1 && Math.abs(g.r2) < 1)) hata('|r| < 1 olmalı.', '|r| must be < 1.'); return { deger: Math.atanh(g.r1) - Math.atanh(g.r2) }; } }],
    f2V: [{ id: 'V', ad: { tr: 'Pillai V\'den', en: "From Pillai's V" }, girdi: [E('V', 'Pillai V', "Pillai's V", 0.18), E('s', 's = min(yanıt sayısı, etki sd)', 's = min(p, q)', 1)], hesap: (g) => { if (!(g.V > 0 && g.V < g.s)) hata('0 < V < s olmalı.', '0 < V < s required.'); return { deger: g.V / (g.s - g.V) }; } },
      { id: 'eta', ad: { tr: 'Çok değişkenli η²\'den', en: 'From multivariate η²' }, girdi: [E('eta2', 'η²(V) = V/s', 'η²(V)', 0.1)], hesap: (g) => { if (!(g.eta2 > 0 && g.eta2 < 1)) hata('η² 0 ile 1 arasında olmalı.', 'η² must be in (0, 1).'); return { deger: g.eta2 / (1 - g.eta2) }; } }],
    D: [{ id: 'mah', ad: { tr: 'Ortalama farkları ve kovaryans matrisinden (Mahalanobis)', en: 'From mean differences and covariance matrix' }, girdi: [M('m', 'Ortalama farkları (H1 − H0)', 'Mean differences', '1.88, 1.88'), M('S', 'Kovaryans matrisi (satırlar ; ile)', 'Covariance matrix (rows ;)', '56.79, 11.98; 11.98, 29.28')],
        hesap: (g) => { const m = sayilar(g.m), S = satirlar(g.S), p = m.length; if (S.length !== p || S.some((r) => r.length !== p)) hata('Kovaryans matrisi p × p olmalı.', 'Covariance matrix must be p × p.'); const A = S.map((r, i) => [...r, m[i]]); for (let i = 0; i < p; i++) { let b = i; for (let k = i + 1; k < p; k++) if (Math.abs(A[k][i]) > Math.abs(A[b][i])) b = k; [A[i], A[b]] = [A[b], A[i]]; if (Math.abs(A[i][i]) < 1e-12) hata('Kovaryans matrisi tekil.', 'Covariance matrix is singular.'); for (let k = 0; k < p; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j <= p; j++) A[k][j] -= f * A[i][j]; } } const x = A.map((r, i) => r[p] / r[i]), d2 = m.reduce((s, v, i) => s + v * x[i], 0); if (!(d2 > 0)) hata('Kovaryans matrisi pozitif tanımlı değil.', 'Covariance matrix is not positive definite.'); return { deger: kok(d2), ek: { D2: d2, p } }; } }],
    oranv: [{ id: 'ss', ad: { tr: 'İki standart sapmadan', en: 'From two SDs' }, girdi: [E('s1', 'SS (H1 / 1. grup)', 'SD 1', 1.2), E('s0', 'SS (H0 / 2. grup)', 'SD 0', 1)], hesap: (g) => ({ deger: (pozitif(g.s1, 'SS') / pozitif(g.s0, 'SS')) ** 2 }) }],
    g: [{ id: 'p', ad: { tr: 'Oranlardan', en: 'From proportions' }, girdi: [E('p', 'π (H1)', 'π H1', 0.65), E('p0', 'π₀ (H0)', 'π H0', 0.5)], hesap: (g) => ({ deger: olasilik(g.p, 'π') - olasilik(g.p0, 'π₀') }) }],
    OR: [{ id: 'p', ad: { tr: 'Uyumsuz hücre oranlarından (π₁₂, π₂₁)', en: 'From discordant proportions' }, girdi: [E('p12', 'π₁₂', 'p12', 0.08), E('p21', 'π₂₁', 'p21', 0.32)], hesap: (g) => ({ deger: olasilik(g.p12, 'π₁₂') / pozitif(olasilik(g.p21, 'π₂₁'), 'π₂₁'), ek: { piD: g.p12 + g.p21 }, ayarla: { piD: g.p12 + g.p21 } }) }],
    p2: [{ id: 'or', ad: { tr: 'p₁ ve odds oranından', en: 'From p1 and odds ratio' }, girdi: [E('p1', 'p₁', 'p1', 0.3), E('or', 'Odds oranı', 'Odds ratio', 2)], hesap: (g) => { const o = (pozitif(g.or, 'OR') * olasilik(g.p1, 'p₁')) / (1 - g.p1); return { deger: o / (1 + o), ayarla: { p1: g.p1 } }; } },
      { id: 'rr', ad: { tr: 'p₁ ve göreli riskten', en: 'From p1 and relative risk' }, girdi: [E('p1', 'p₁', 'p1', 0.3), E('rr', 'Göreli risk', 'Relative risk', 1.5)], hesap: (g) => { const v = olasilik(g.p1, 'p₁') * pozitif(g.rr, 'RR'); if (v >= 1) hata('p₁·RR 1\'den küçük olmalı.', 'p1·RR must be < 1.'); return { deger: v, ayarla: { p1: g.p1 } }; } }],
    p1: [{ id: 'or', ad: { tr: 'H0 olasılığı ve odds oranından', en: 'From H0 probability and odds ratio' }, girdi: [E('p0', 'Pr(Y=1) H0', 'Pr H0', 0.1), E('or', 'Odds oranı', 'Odds ratio', 1.5)], hesap: (g) => { const o = (pozitif(g.or, 'OR') * olasilik(g.p0, 'p₀')) / (1 - g.p0); return { deger: o / (1 + o), ayarla: { p0: g.p0 } }; } }],
    expb1: [{ id: 'oran', ad: { tr: 'İki olay hızından', en: 'From two event rates' }, girdi: [E('l1', 'Hız (X = 1)', 'Rate X=1', 1.1), E('l0', 'Hız (X = 0)', 'Rate X=0', 0.85)], hesap: (g) => ({ deger: pozitif(g.l1, 'hız') / pozitif(g.l0, 'hız'), ayarla: { expb0: g.l0 } }) }],
    rho2: [{ id: 'R2', ad: { tr: 'R²\'den', en: 'From R²' }, girdi: [E('R2', 'R²', 'R²', 0.1)], hesap: (g) => ({ deger: olasilik(g.R2, 'R²') }) }]
  };
  /* test → hangi hesaplayıcı (etki anahtarıyla aynı değilse) */
  const ESLE = { t_ort1: 'd1', w_ort1: 'd1', t_regk: 'f2', f_r2: 'f2', f_r2artis: 'f2', t_nb: 'r', e_r: 'r', z_tetra: 'r', k_var: 'oranv', f_var2: 'oranv', e_isaret: 'g', e_genel: null, z_lojistik: 'p1' };
  const hesaplayici = (T) => { const k = Object.prototype.hasOwnProperty.call(ESLE, T.id) ? ESLE[T.id] : T.etki; return k && BELIRLE[k] ? k : null; };
  function belirle(anahtar, yontem, g) { const Y = (BELIRLE[anahtar] || []).find((y) => y.id === yontem); if (!Y) throw new Error('Bilinmeyen yöntem'); const v = {}; for (const x of Y.girdi) v[x.k] = x.metin ? g[x.k] ?? x.v : +(g[x.k] ?? x.v); for (const x of Y.girdi) if (!x.metin && !Number.isFinite(v[x.k])) hata(`"${x.tr}" bir sayı olmalı.`, `"${x.en}" must be a number.`); const r = Y.hesap(v); if (!Number.isFinite(r.deger)) hata('Sonuç tanımsız.', 'Result undefined.'); return r; }

  /* ---------- X-Y grafiği ---------- */
  const Y_TUR = { guc: 'posthoc', N: 'apriori', etki: 'duyarlilik', alfa: 'olcut' };
  function xy(id, temel, o) { /* o: { y, x: {k, bas, son, adim}, seri: {k, degerler} } */ const T = PW.testBul(id), tur = Y_TUR[o.y]; if (!PW.turler(T).includes(tur)) throw new Error('Bu test için bu y ekseni yok');
    const xs = []; const n = Math.min(400, Math.max(2, Math.floor((o.x.son - o.x.bas) / o.x.adim + 1e-9) + 1)); for (let i = 0; i < n; i++) xs.push(+(o.x.bas + i * o.x.adim).toPrecision(12));
    const seriler = (o.seri && o.seri.k ? o.seri.degerler : [null]).slice(0, 6).map((sv) => { const ys = xs.map((x) => { const p = Object.assign({}, temel); if (o.x.k === 'N') { if (T.orn === 'iki') { const r = PW.ikiN(Math.round(x), p.oran || 1); p.n1 = r.n1; p.n2 = r.n2; } else p.N = Math.round(x); } else if (o.x.k === 'etki') p[T.etki] = x; else p[o.x.k] = x;
        if (sv !== null) { if (o.seri.k === 'etki') p[T.etki] = sv; else if (o.seri.k === 'N') { if (T.orn === 'iki') { const r = PW.ikiN(Math.round(sv), p.oran || 1); p.n1 = r.n1; p.n2 = r.n2; } else p.N = Math.round(sv); } else p[o.seri.k] = sv; }
        let r; try { r = PW.analiz(id, tur, p); } catch (e) { return null; } if (r.hata) return null; return o.y === 'guc' ? r.guc : o.y === 'N' ? r.N : o.y === 'etki' ? r.etki : r.alfa; });
      return { deger: sv, y: ys }; });
    return { x: xs, seriler, tur }; }

  /* ---------- dağılım hesap makinesi ---------- */
  const HESAP = {
    normal: { ad: 'Normal (z)', p: [], f: { cdf: (x) => D.pnorm(x), ust: (x) => D.snorm(x), pdf: (x) => D.dnorm(x), ters: (q) => D.qnorm(q) } },
    t: { ad: 't', p: ['sd'], f: { cdf: (x, a) => D.pt(x, a.sd), ust: (x, a) => D.st(x, a.sd), ters: (q, a) => D.qt(q, a.sd) } },
    nt: { ad: 'Merkezi olmayan t', p: ['sd', 'δ'], f: { cdf: (x, a) => D.pnt(x, a.sd, a['δ']), ust: (x, a) => D.snt(x, a.sd, a['δ']) } },
    x2: { ad: 'χ²', p: ['sd'], f: { cdf: (x, a) => D.pchisq(x, a.sd), ust: (x, a) => D.schisq(x, a.sd), ters: (q, a) => D.qchisqAlt(q, a.sd) } },
    nx2: { ad: 'Merkezi olmayan χ²', p: ['sd', 'λ'], f: { cdf: (x, a) => D.pnchisq(x, a.sd, a['λ']), ust: (x, a) => D.snchisq(x, a.sd, a['λ']) } },
    F: { ad: 'F', p: ['sd1', 'sd2'], f: { cdf: (x, a) => D.pf(x, a.sd1, a.sd2), ust: (x, a) => D.sf(x, a.sd1, a.sd2), ters: (q, a) => D.qfAlt(q, a.sd1, a.sd2) } },
    nF: { ad: 'Merkezi olmayan F', p: ['sd1', 'sd2', 'λ'], f: { cdf: (x, a) => D.pnf(x, a.sd1, a.sd2, a['λ']), ust: (x, a) => D.snf(x, a.sd1, a.sd2, a['λ']) } },
    binom: { ad: 'Binom', p: ['n', 'π'], f: { cdf: (x, a) => { const f = PW.kesin.binomPmf(a.n, a['π']); let s = 0; for (let i = 0; i <= Math.min(a.n, Math.floor(x)); i++) s += f[i]; return s; }, ust: (x, a) => { const f = PW.kesin.binomPmf(a.n, a['π']); let s = 0; for (let i = Math.max(0, Math.ceil(x)); i <= a.n; i++) s += f[i]; return s; }, pdf: (x, a) => (Number.isInteger(x) && x >= 0 && x <= a.n ? PW.kesin.binomPmf(a.n, a['π'])[x] : 0) } },
    r: { ad: 'Örneklem korelasyonu r (kesin)', p: ['ρ', 'N'], f: { cdf: (x, a) => PW.kesin.rCdf(x, a['ρ'], a.N), ters: (q, a) => PW.kesin.rTers(q, a['ρ'], a.N) } }
  };
  function hesapla(dag, islev, x, a) { const H = HESAP[dag]; if (!H || !H.f[islev]) throw new Error('Bu dağılımda bu işlev yok'); const v = H.f[islev](x, a); if (!Number.isFinite(v)) throw new Error('Tanımsız sonuç'); return v; }

  /* ---------- tasarım temelli test seçimi ---------- */
  const SONUC = { surekli: { tr: 'Sürekli (puan, ölçek toplamı)', en: 'Continuous' }, sira: { tr: 'Sıralı / normal dağılmayan', en: 'Ordinal / non-normal' }, ikili: { tr: 'İkili (evet/hayır, oran)', en: 'Binary (proportion)' }, kategori: { tr: 'Kategorik (3+ kategori, frekans)', en: 'Categorical (frequencies)' }, sayim: { tr: 'Sayım (olay sayısı)', en: 'Count' }, iliski: { tr: 'İki değişken arasındaki ilişki (korelasyon)', en: 'Association (correlation)' } };
  const DESEN = { tek: { tr: 'Tek grup, bir sabit değerle karşılaştırma', en: 'One group vs. a constant' }, iki: { tr: 'İki bağımsız grup', en: 'Two independent groups' }, bagimli: { tr: 'Aynı kişilerde iki ölçüm (ön-son test)', en: 'Two measures on the same people' }, cok: { tr: '3 ve daha fazla bağımsız grup / çok etkenli desen', en: '3+ groups / factorial' }, tekrar: { tr: 'Tekrarlı ölçüm (3+ ölçüm ya da karma desen)', en: 'Repeated measures (3+ or mixed)' }, yordama: { tr: 'Yordayıcılarla açıklama (regresyon)', en: 'Prediction (regression)' }, iki_r: { tr: 'İki korelasyonu karşılaştırma', en: 'Comparing two correlations' }, cokdeg: { tr: 'Birden çok bağımlı değişken birlikte', en: 'Several dependent variables' } };
  const ONERI = {
    'surekli|tek': ['t_ort1'], 'surekli|iki': ['t_bagimsiz'], 'surekli|bagimli': ['t_bag'], 'surekli|cok': ['f_anova1', 'f_anova_ozel', 'f_ancova'], 'surekli|tekrar': ['f_rm_ic', 'f_rm_etk', 'f_rm_ara'], 'surekli|yordama': ['f_r2', 'f_r2artis', 't_regk'], 'surekli|cokdeg': ['f_manova', 'f_hot2', 'f_rmm_ic'],
    'sira|tek': ['w_ort1'], 'sira|iki': ['w_mwu'], 'sira|bagimli': ['w_bag'], 'sira|cok': ['f_anova1'],
    'ikili|tek': ['e_binom', 'e_isaret'], 'ikili|iki': ['z_oran2', 'e_fisher', 'e_kosulsuz'], 'ikili|bagimli': ['e_mcnemar'], 'ikili|yordama': ['z_lojistik'], 'ikili|cok': ['k_uyum'],
    'kategori|tek': ['k_uyum'], 'kategori|iki': ['k_uyum'], 'kategori|cok': ['k_uyum'],
    'sayim|yordama': ['z_poisson'], 'sayim|iki': ['z_poisson'],
    'iliski|tek': ['e_r', 't_nb', 'z_tetra'], 'iliski|iki_r': ['z_r2', 'z_rbag', 'z_rbag0'], 'iliski|yordama': ['f_r2', 'e_regrast'], 'surekli|iki_r': ['z_r2', 'z_rbag']
  };
  const oner = (sonuc, desen) => ONERI[`${sonuc}|${desen}`] || [];

  /* ---------- proje dosyası ---------- */
  function projeYaz(S) { return JSON.stringify({ tur: 'acadex-power-proje', surum: 1, motor: PW.SURUM, zaman: new Date().toISOString(), test: S.test, analiz: S.tur, dil: S.dil, girdiler: S.giris, protokol: S.protokol }, null, 1); }
  function projeOku(metin) { let j; try { j = JSON.parse(metin); } catch (e) { hata('Dosya okunamadı (JSON değil).', 'File could not be read.'); } if (!j || j.tur !== 'acadex-power-proje') hata('Bu bir Acadex Power proje dosyası değil.', 'Not an Acadex Power project file.'); if (!PW.testBul(j.test)) hata('Projedeki test bu sürümde yok.', 'Unknown test in project.');
    const giris = {}; for (const [id, g] of Object.entries(j.girdiler || {})) if (PW.testBul(id) && g && typeof g === 'object') giris[id] = g;
    return { test: j.test, tur: PW.turler(PW.testBul(j.test)).includes(j.analiz) ? j.analiz : PW.turler(PW.testBul(j.test))[0], dil: j.dil === 'en' ? 'en' : 'tr', giris, protokol: Array.isArray(j.protokol) ? j.protokol.filter((x) => x && PW.testBul(x.test)).slice(-500) : [] }; }
  /* ---------- Faz 5: örneklem düzeltmeleri ve α düzeltmesi ---------- */
  /* desen etkisi (Kish, 1965) DE = 1 + (m − 1)·ICC; kayıp oranı q: N_toplanacak = ⌈N·DE/(1 − q)⌉ (iki grupta her grup ayrı) */
  function duzelt(r, o) { const q = Math.max(0, Math.min(0.95, +o.kayip || 0)), m = Math.max(1, +o.kume || 1), icc = Math.max(0, Math.min(1, +o.icc || 0)), DE = 1 + (m - 1) * icc, f = (n) => Math.ceil((n * DE) / (1 - q) - 1e-9);
    if (r.n1 !== undefined && r.n2 !== undefined) { const n1 = f(r.n1), n2 = f(r.n2); return { DE, q, n1, n2, N: n1 + n2, kume: m > 1 ? { m, icc, kumeSay: Math.ceil((n1 + n2) / m) } : null }; }
    const N = f(r.N); return { DE, q, N, kume: m > 1 ? { m, icc, kumeSay: Math.ceil(N / m) } : null }; }
  const ALFA_DUZ = { bonferroni: { tr: 'Bonferroni', en: 'Bonferroni' }, sidak: { tr: 'Šidák', en: 'Šidák' } };
  const alfaDuz = (alfa, k, y) => (!(k > 1) || !ALFA_DUZ[y] ? alfa : y === 'bonferroni' ? alfa / k : 1 - Math.pow(1 - alfa, 1 / k));
  /* ---------- Faz 5: etki büyüklüğü dönüştürücü (literatürdeki istatistikten) ----------
     iki grup ilişkileri: a = (n₁+n₂)²/(n₁n₂) (eşit gruplarda 4); r = d/√(d² + a); OR = exp(dπ/√3); η² = r²; f = √(η²/(1 − η²)); f² = f²;
     Hedges g = J·d, J = 1 − 3/(4·sd − 1) (sd = n₁ + n₂ − 2); Borenstein ve ark. (2009), Lakens (2013). */
  function donustur(kaynak, g) { const n1 = +g.n1 || 0, n2 = +g.n2 || 0, a = n1 > 0 && n2 > 0 ? (n1 + n2) ** 2 / (n1 * n2) : 4, df = n1 > 0 && n2 > 0 ? n1 + n2 - 2 : null; let d = null, eta2 = null, x = {};
    if (kaynak === 'd') d = +g.d; else if (kaynak === 'g') { if (!df) hata('Hedges g\'den d için grup büyüklükleri gerekir.', 'Group sizes are required.'); d = +g.g / (1 - 3 / (4 * df - 1)); }
    else if (kaynak === 't') { if (!(n1 > 0 && n2 > 0)) hata('t\'den d için iki grup büyüklüğü gerekir.', 'Both group sizes are required.'); d = Math.abs(+g.t) * Math.sqrt(1 / n1 + 1 / n2); }
    else if (kaynak === 'r') { if (!(Math.abs(g.r) < 1)) hata('|r| < 1 olmalı.', '|r| must be < 1.'); d = (Math.sqrt(a) * g.r) / Math.sqrt(1 - g.r * g.r); }
    else if (kaynak === 'or') d = (Math.log(pozitif(+g.or, 'OR')) * Math.sqrt(3)) / Math.PI;
    else if (kaynak === 'eta2' || kaynak === 'F') { if (kaynak === 'F') { eta2 = (g.F * g.df1) / (g.F * g.df1 + pozitif(+g.df2, 'sd₂')); x.F = { F: +g.F, df1: +g.df1, df2: +g.df2 }; } else eta2 = +g.eta2; if (!(eta2 > 0 && eta2 < 1)) hata('η² 0 ile 1 arasında olmalı.', 'η² must be in (0, 1).'); if ((kaynak === 'F' && +g.df1 === 1) || kaynak === 'eta2') { const r = Math.sqrt(eta2); d = (Math.sqrt(a) * r) / Math.sqrt(1 - eta2); } }
    else if (kaynak === 'chi2') { const w = Math.sqrt(+g.x2 / pozitif(+g.N, 'N')); x.w = w; if (+g.df === 1 || !g.df) { const r = w; d = (Math.sqrt(a) * r) / Math.sqrt(1 - r * r); } }
    else hata('Bilinmeyen kaynak', 'Unknown source');
    const o = { kaynak }; if (d !== null && Number.isFinite(d)) { const r = d / Math.sqrt(d * d + a); Object.assign(o, { d, r, OR: Math.exp((d * Math.PI) / Math.sqrt(3)), eta2: r * r, f: Math.abs(d) * Math.sqrt(1 / a), f2: (r * r) / (1 - r * r) }); if (df) o.g = d * (1 - 3 / (4 * df - 1)); }
    if (eta2 !== null) { o.eta2 = eta2; o.f = Math.sqrt(eta2 / (1 - eta2)); o.f2 = eta2 / (1 - eta2); } if (x.w !== undefined) o.w = x.w; return o; }
  /* Faz 6: diğer Acadex uygulamalarından aktarım. Adres: …/analiz/power/#aktar=<encodeURIComponent(JSON)>
     JSON: { v: 1, test, tur, g: { girdi anahtarı: değer, alfa, hedef, N | n1, n2 }, kaynak: 'Acadex Stat · …' }
     Yalnız testin kendi girdileri ve ortak alanlar kabul edilir; sayılar sonlu olmalı, seçenekler listede olmalı. Geçersizse null. */
  const AKTAR_ORTAK = ['alfa', 'hedef', 'N', 'n1', 'n2', 'kayip', 'kume', 'icc', 'aK'];
  function aktarimAdres(o, taban) { return (taban || '') + '#aktar=' + encodeURIComponent(JSON.stringify(Object.assign({ v: 1 }, o))); }
  function aktarimOku(hash) { const m = /^#?aktar=(.+)$/.exec(String(hash || '')); if (!m) return null; let j; try { j = JSON.parse(decodeURIComponent(m[1])); } catch (e) { return null; }
    if (!j || typeof j !== 'object' || j.v !== 1) return null; const T = PW.testBul(j.test); if (!T) return null; const turler = PW.turler(T), tur = turler.includes(j.tur) ? j.tur : turler[0], g = {};
    for (const [k, v] of Object.entries(j.g || {})) { const G = T.girdi.find((x) => x.k === k);
      if (G && G.secenek) { const s = G.secenek.find((x) => String(x[0]) === String(v)); if (s) g[k] = s[0]; continue; }
      if (k === 'aY') { if (v === 'yok' || ALFA_DUZ[v]) g[k] = v; continue; }
      if (!G && !AKTAR_ORTAK.includes(k)) continue; const n = +v; if (!Number.isFinite(n)) continue;
      if (['N', 'n1', 'n2'].includes(k)) { if (n >= (T.nMin || 2) && n <= 1e7) g[k] = Math.round(n); continue; }
      if ((k === 'alfa' || k === 'hedef') && !(n > 0 && n < 1)) continue; if (G && ((G.min !== undefined && n < G.min) || (G.max !== undefined && n > G.max))) continue; g[k] = n; }
    return { test: T.id, tur, g, kaynak: typeof j.kaynak === 'string' ? j.kaynak.slice(0, 160) : '' }; }
  return { aktarimOku, aktarimAdres, AKTAR_ORTAK, duzelt, alfaDuz, ALFA_DUZ, donustur, BELIRLE, ESLE, hesaplayici, belirle, xy, Y_TUR, HESAP, hesapla, SONUC, DESEN, ONERI, oner, projeYaz, projeOku };
})();
if (typeof module !== 'undefined') module.exports = PWEK;
