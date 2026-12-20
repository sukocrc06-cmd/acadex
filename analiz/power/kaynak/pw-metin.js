/* ==========================================================================
   Acadex Power · metin (pw-metin.js), Faz 1 · 20.12.2026
   Sonuç → G*Power düzeninde girdi/çıktı tablosu (protokol) ve APA 7 paragrafı (Türkçe / İngilizce).
   Sayılar yalnız motorun sonucundan; metin taslaktır. Post hoc güçte yorum uyarısı (Hoenig ve Heisey, 2001) her zaman eklenir.
   İşaret: *italik* (Word yazıcısı ve ekran aynı işareti kullanır). DOM'suz.
   ========================================================================== */
const METIN = (() => {
  'use strict';
  const ETKI = { f: 'f', f2V: 'f²(V)', D: 'Δ', d: 'd', dz: 'dz', r: '|ρ|', b: 'b', fark: '|Δb|', f2: 'f²', w: 'w', oranv: 'σ²/σ₀²', q: 'q', rac: 'ρ_ac', rcd: 'ρ_cd', m1: 'μ₁' };
  const etkiAd = (T) => (T.etki === 'ncp' ? (T.aile === 'x2' || T.aile === 'F' ? 'λ' : 'δ') : ETKI[T.etki] || T.etki);
  const KISA = {
    t_bagimsiz: ['bağımsız örneklemler t testi', 'independent-samples t test'], t_bag: ['bağımlı örneklemler t testi', 'paired-samples t test'], t_ort1: ['tek örneklem t testi', 'one-sample t test'],
    t_nb: ['nokta çift serili korelasyon testi', 'point-biserial correlation test'], t_egim1: ['regresyon eğiminin sabitten farkı testi', 'test of a regression slope against a constant'], t_egim2: ['iki grubun regresyon eğimleri arasındaki fark testi', 'test of the difference between two regression slopes'],
    t_regk: ['çoklu regresyonda tek katsayı testi', 'test of a single coefficient in multiple regression'], w_ort1: ['tek örneklem Wilcoxon işaretli sıralar testi', 'one-sample Wilcoxon signed-rank test'], w_bag: ['eşleştirilmiş Wilcoxon işaretli sıralar testi', 'matched-pairs Wilcoxon signed-rank test'],
    w_mwu: ['Mann-Whitney U testi', 'Wilcoxon-Mann-Whitney test'], t_genel: ['genel t testi', 'generic t test'], k_uyum: ['χ² uyum iyiliği / olumsallık tablosu testi', 'χ² goodness-of-fit / contingency table test'], k_var: ['varyansın sabitten farkı χ² testi', 'χ² test of a variance against a constant'],
    k_genel: ['genel χ² testi', 'generic χ² test'], z_r2: ['iki bağımsız korelasyonun farkı z testi', 'z test of two independent correlations'], z_rbag: ['ortak indeksli iki bağımlı korelasyonun farkı testi', 'test of two dependent correlations with a common index'],
    z_rbag0: ['ortak indeksi olmayan iki bağımlı korelasyonun farkı testi', 'test of two dependent correlations without a common index'], z_genel: ['genel z testi', 'generic z test'],
    f_anova1: ['tek yönlü varyans analizi (ANOVA)', 'one-way analysis of variance (ANOVA)'], f_anova_ozel: ['varyans analizinde ana etki / etkileşim F testi', 'F test of a main effect or interaction in ANOVA'], f_ancova: ['kovaryans analizi (ANCOVA)', 'analysis of covariance (ANCOVA)'],
    f_rm_ara: ['tekrarlı ölçümler ANOVA gruplar arası etkisi', 'between-subjects effect in repeated-measures ANOVA'], f_rm_ic: ['tekrarlı ölçümler ANOVA grup içi etkisi', 'within-subjects effect in repeated-measures ANOVA'], f_rm_etk: ['tekrarlı ölçümler ANOVA iç-arası etkileşimi', 'within-between interaction in repeated-measures ANOVA'],
    f_hot1: ['tek grup Hotelling T² testi', 'one-sample Hotelling T² test'], f_hot2: ['iki grup Hotelling T² testi', 'two-sample Hotelling T² test'], f_manova: ['MANOVA genel etkisi (Pillai V)', 'MANOVA global effect (Pillai V)'], f_manova_ozel: ['MANOVA özel etkisi (Pillai V)', 'MANOVA special effect (Pillai V)'],
    f_rmm_ara: ['tekrarlı ölçümler MANOVA gruplar arası etkisi', 'between-subjects effect in repeated-measures MANOVA'], f_rmm_ic: ['tekrarlı ölçümler MANOVA grup içi etkisi', 'within-subjects effect in repeated-measures MANOVA'], f_rmm_etk: ['tekrarlı ölçümler MANOVA iç-arası etkileşimi', 'within-between interaction in repeated-measures MANOVA'],
    f_r2: ['çoklu regresyonda R² testi', 'test of R² in multiple regression'], f_r2artis: ['çoklu regresyonda R² artışı testi', 'test of the R² increase in multiple regression'], f_var2: ['iki varyansın eşitliği F testi', 'F test of the equality of two variances'], f_genel: ['genel F testi', 'generic F test'] };
  /* *italik* işareti; "G*Power" adı işaret sayılmaz */
  const GP = '\u0001';
  const html = (m, esc) => esc(m.replace(/G\*Power/g, GP)).replace(/\*([^*]+)\*/g, '<i>$1</i>').split(GP).join('G*Power');
  const duz = (m) => m.replace(/G\*Power/g, GP).replace(/\*([^*]+)\*/g, '$1').split(GP).join('G*Power');
  const sinirli = new Set(['r', 'rac', 'rcd', 'q']);
  const s2 = (v, d = 2) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d) : '—');
  const apa = (v, d = 3) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d).replace(/^(-?)0\./, '$1.') : '—');
  const etkiYaz = (T, v) => (sinirli.has(T.etki) ? apa(v, Math.abs(v) < 0.1 ? 3 : 2) : s2(v, Math.abs(v) < 0.1 ? 3 : 2));
  const alfaYaz = (a) => { if (!(a > 0)) return '—'; if (a < 0.001) return a.toExponential(2); for (const d of [2, 3, 4]) if (Math.abs(+a.toFixed(d) - a) < 1e-12) return apa(a, d); return apa(a, a < 0.01 ? 4 : 3); };
  const KAYNAK = {
    cohen: 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum Associates.',
    faul: 'Faul, F., Erdfelder, E., Lang, A.-G., & Buchner, A. (2007). G*Power 3: A flexible statistical power analysis program for the social, behavioral, and biomedical sciences. Behavior Research Methods, 39(2), 175–191. https://doi.org/10.3758/BF03193146',
    faul09: 'Faul, F., Erdfelder, E., Buchner, A., & Lang, A.-G. (2009). Statistical power analyses using G*Power 3.1: Tests for correlation and regression analyses. Behavior Research Methods, 41(4), 1149–1160. https://doi.org/10.3758/BRM.41.4.1149',
    hoenig: 'Hoenig, J. M., & Heisey, D. M. (2001). The abuse of power: The pervasive fallacy of power calculations for data analysis. The American Statistician, 55(1), 19–24. https://doi.org/10.1198/000313001300339897',
    steiger: 'Steiger, J. H. (1980). Tests for comparing elements of a correlation matrix. Psychological Bulletin, 87(2), 245–251. https://doi.org/10.1037/0033-2909.87.2.245',
    lehmann: 'Lehmann, E. L. (1975). Nonparametrics: Statistical methods based on ranks. Holden-Day.',
    erdfelder: 'Erdfelder, E. (1984). Zur Bedeutung und Kontrolle des beta-Fehlers bei der inferenzstatistischen Prüfung log-linearer Modelle. Zeitschrift für Sozialpsychologie, 15(1), 18–32.'
  };
  const L = {
    tr: { girdi: 'Girdi', cikti: 'Çıktı', tur: 'Analiz', kuyruk: 'Kuyruk', tek: 'tek', iki: 'iki', alfa: 'α hata olasılığı', hedef: 'Hedef güç (1 − β)', q: 'β/α oranı', N: 'Toplam örneklem', n1: 'Örneklem 1. grup', n2: 'Örneklem 2. grup', guc: 'Güç (1 − β)', guc2: 'Gerçekleşen güç', ncp: 'Merkezi olmama parametresi', kritik: 'Kritik değer', df: 'Serbestlik derecesi', beta: 'β hata olasılığı', etki: 'Etki büyüklüğü', ana: 'Ana dağılım', are: 'A.R.E.', H1sd: 'H1 altında SS' },
    en: { girdi: 'Input', cikti: 'Output', tur: 'Analysis', kuyruk: 'Tail(s)', tek: 'one', iki: 'two', alfa: 'α err prob', hedef: 'Power (1 − β err prob)', q: 'β/α ratio', N: 'Total sample size', n1: 'Sample size group 1', n2: 'Sample size group 2', guc: 'Power (1 − β)', guc2: 'Actual power', ncp: 'Noncentrality parameter', kritik: 'Critical value', df: 'Df', beta: 'β err prob', etki: 'Effect size', ana: 'Parent distribution', are: 'A.R.E.', H1sd: 'SD under H1' }
  };
  const ist = (T) => ({ t: 't', x2: 'χ²', z: 'z', F: 'F' }[T.aile]);
  /* G*Power protokolü düzeninde iki tablo */
  function protokol(r, dil) { const T = PW.testBul(r.test), K = L[dil], p = r.girdi, gir = [], cik = [], ek = (a, b) => gir.push([a, b]);
    if (p.kuyruk) ek(K.kuyruk, p.kuyruk === 2 ? K.iki : K.tek);
    for (const g of T.girdi) { if (g.k === 'kuyruk' || g.k === 'oran' && false) continue; if (g.k === T.etki && r.tur === 'duyarlilik') continue; const v = p[g.k]; ek(g[dil], g.secenek ? (g.secenek.find((s) => s[0] === v) || [, { [dil]: String(v) }])[1][dil] : g.k === T.etki ? etkiYaz(T, v) : String(+v.toFixed(6))); }
    if (r.tur !== 'olcut' && r.tur !== 'uzlasma') ek(K.alfa, alfaYaz(p.alfa)); if (['apriori', 'duyarlilik', 'olcut'].includes(r.tur)) ek(K.hedef, apa(p.hedef, 2)); if (r.tur === 'uzlasma') ek(K.q, String(p.q));
    if (r.tur !== 'apriori' && T.orn) { if (T.orn === 'iki') { ek(K.n1, String(r.n1)); ek(K.n2, String(r.n2)); } else ek(K.N, String(r.N)); }
    if (r.tur === 'duyarlilik') cik.push([`${K.etki} ${etkiAd(T)}`, etkiYaz(T, r.etki)]);
    if (r.tur === 'olcut' || r.tur === 'uzlasma') cik.push([K.alfa, alfaYaz(r.alfa)]);
    if (r.ncp !== null && r.ncp !== undefined) cik.push([`${K.ncp} ${T.aile === 'x2' || T.aile === 'F' ? 'λ' : T.aile === 'z' ? 'm' : 'δ'}`, (+r.ncp).toFixed(6)]);
    if (r.ek && r.ek.s !== undefined && Math.abs(r.ek.s - 1) > 1e-12) cik.push([K.H1sd, r.ek.s.toFixed(6)]);
    cik.push([`${K.kritik} ${ist(T)}`, r.kritik.map((c) => c.toFixed(6)).join(' / ')]);
    if (r.df && r.df.length) cik.push([K.df, r.df.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4))).join(', ')]);
    if (T.orn === 'iki' && r.tur === 'apriori') { cik.push([K.n1, String(r.n1)], [K.n2, String(r.n2)]); }
    if (T.orn && r.tur === 'apriori') cik.push([K.N, String(r.N)]);
    if (r.tur === 'uzlasma') cik.push([K.beta, alfaYaz(r.beta)]);
    cik.push([r.tur === 'apriori' ? K.guc2 : K.guc, r.guc.toFixed(6)]);
    return { girdi: gir, cikti: cik }; }

  /* APA 7 paragrafı */
  function paragraf(r, dil) { const T = PW.testBul(r.test), p = r.girdi, en = dil === 'en', ea = `*${etkiAd(T)}*`, e = etkiYaz(T, r.etki), a = alfaYaz(r.alfa), kuy = p.kuyruk ? (en ? (p.kuyruk === 2 ? 'two-tailed' : 'one-tailed') : p.kuyruk === 2 ? 'iki yönlü' : 'tek yönlü') : '';
    const test = KISA[T.id] ? KISA[T.id][en ? 1 : 0] : T.ad[dil], g = apa(r.guc), hedef = apa(p.hedef, 2), nYaz = T.orn === 'iki' ? (en ? `*N* = ${r.N} (*n*₁ = ${r.n1}, *n*₂ = ${r.n2})` : `*N* = ${r.N} (*n*₁ = ${r.n1}, *n*₂ = ${r.n2})`) : `*N* = ${r.N}`;
    const nYaz2 = T.genel ? (r.df && r.df.length ? (en ? `df = ${+r.df[0].toFixed(4)}` : `sd = ${+r.df[0].toFixed(4)}`) : (en ? `SD under H1 = ${p.s1}` : `H1 altında SS = ${p.s1}`)) : nYaz;
    const yon = en ? 'using the noncentral-distribution approach also implemented in G*Power (Faul et al., 2007)' : "G*Power'da da kullanılan merkezi olmayan dağılımlar yaklaşımıyla (Faul ve ark., 2007)";
    const ekBilgi = T.are ? (en ? ` Power of the rank test was approximated with the asymptotic relative efficiency method (A.R.E. = ${PW.ARE[p.ana].toFixed(3)}, ${PW.ARE_AD[p.ana].en.toLowerCase()} parent distribution; Lehmann, 1975).` : ` Sıra testinin gücü asimptotik göreli etkinlik yöntemiyle yaklaşık olarak hesaplanmıştır (A.R.E. = ${PW.ARE[p.ana].toFixed(3).replace('.', ',')}, ${PW.ARE_AD[p.ana].tr.toLowerCase()} ana dağılım; Lehmann, 1975).`) : '';
    const rmMod = { gpower: { tr: "G*Power'ın varsayılan tanımı", en: 'the G*Power default specification' }, spss: { tr: "SPSS'teki kısmi η²'ye karşılık gelen tanım", en: 'the specification corresponding to partial η² in SPSS' }, cohen: { tr: 'Cohen (1988) tanımı', en: 'the Cohen (1988) specification' } };
    const rmBilgi = T.rm ? (en ? ` The design had ${p.k} group${p.k > 1 ? 's' : ''} and ${p.m} measurements${p.mod === 'gpower' ? `, with an assumed correlation among repeated measures of ρ = ${apa(p.rho, 2)}` : ''}${p.eps !== undefined && T.rm !== 'ara' ? ` and nonsphericity correction ε = ${s2(p.eps)}` : ''}; the effect size followed ${rmMod[p.mod].en}.` : ` Desen ${p.k} grup ve ${p.m} ölçümden oluşmakta${p.mod === 'gpower' ? `, ölçümler arası korelasyon ρ = ${apa(p.rho, 2)}` : ''}${p.eps !== undefined && T.rm !== 'ara' ? `, küresellik düzeltmesi ε = ${s2(p.eps)}` : ''} alınmıştır; etki büyüklüğü için ${rmMod[p.mod].tr} kullanılmıştır.`) : '';
    const cokBilgi = T.cok ? (en ? ' Power was computed for Pillai\'s V with the O\'Brien and Shieh approach (Faul et al., 2007).' : " Güç, Pillai V istatistiği için O'Brien ve Shieh yaklaşımıyla hesaplanmıştır (Faul ve ark., 2007).") : '';
    const steiger = T.id === 'z_rbag' || T.id === 'z_rbag0' ? (en ? ' The test statistic is Steiger\'s (1980) Z.' : ' Test istatistiği Steiger\'in (1980) Z istatistiğidir.') : '';
    let m;
    if (r.tur === 'apriori') m = en ? `An a priori power analysis was conducted for the ${test} ${yon}. With an effect size of ${ea} = ${e}, α = ${a}${kuy ? ` (${kuy})` : ''}, and a target power of ${hedef}, the required sample size was ${nYaz2}; the actual power with this sample is ${g}.`
      : `Gerekli örneklem büyüklüğü, ${test} için ${yon} a priori güç analiziyle belirlenmiştir. Etki büyüklüğü ${ea} = ${e}, α = ${a}${kuy ? ` (${kuy})` : ''} ve hedef güç ${hedef} alındığında gerekli örneklem ${nYaz2} olarak bulunmuştur; bu örneklemle gerçekleşen güç ${g}'dir.`;
    else if (r.tur === 'posthoc') m = en ? `A post hoc power analysis for the ${test} ${yon} showed that, with ${nYaz2}, ${ea} = ${e}, and α = ${a}${kuy ? ` (${kuy})` : ''}, the power was ${g}.`
      : `${test.charAt(0).toUpperCase() + test.slice(1)} için ${yon} yapılan post hoc güç analizine göre ${nYaz2}, ${ea} = ${e} ve α = ${a}${kuy ? ` (${kuy})` : ''} ile testin gücü ${g}'dir.`;
    else if (r.tur === 'duyarlilik') m = en ? `A sensitivity power analysis for the ${test} ${yon} showed that, with ${nYaz2}, α = ${a}${kuy ? ` (${kuy})` : ''}, and power of ${hedef}, the smallest detectable effect size was ${ea} = ${e}.`
      : `${test.charAt(0).toUpperCase() + test.slice(1)} için ${yon} yapılan duyarlılık analizine göre ${nYaz2}, α = ${a}${kuy ? ` (${kuy})` : ''} ve ${hedef} güçle saptanabilecek en küçük etki büyüklüğü ${ea} = ${e}'dir.`;
    else if (r.tur === 'olcut') m = en ? `A criterion power analysis for the ${test} ${yon} showed that, with ${nYaz2}, ${ea} = ${e}, and power of ${hedef}, the required significance level was α = ${a}.`
      : `${test.charAt(0).toUpperCase() + test.slice(1)} için ${yon} yapılan ölçüt analizine göre ${nYaz2}, ${ea} = ${e} ve ${hedef} güç için gereken anlamlılık düzeyi α = ${a}'tür.`;
    else m = en ? `A compromise power analysis for the ${test} ${yon} (β/α = ${p.q}; Erdfelder, 1984) with ${nYaz2} and ${ea} = ${e} yielded α = ${a} and power of ${g}.`
      : `${test.charAt(0).toUpperCase() + test.slice(1)} için ${yon} yapılan uzlaşma analizinde (β/α = ${p.q}; Erdfelder, 1984) ${nYaz2} ve ${ea} = ${e} ile α = ${a}, güç ${g} bulunmuştur.`;
    return (m + ekBilgi + rmBilgi + cokBilgi + steiger).replace(/\s+/g, ' ').trim(); }
  function uyarilar(r, dil) { const T = PW.testBul(r.test), en = dil === 'en', u = [];
    if (r.tur === 'posthoc') u.push(en ? 'Post hoc power computed from the observed effect size is a transformation of the p value and should not be used to interpret a nonsignificant result (Hoenig & Heisey, 2001). Report it, if at all, for an effect size chosen a priori.' : 'Gözlenen etki büyüklüğüyle hesaplanan post hoc güç p değerinin bir dönüşümüdür; anlamsız bir sonucu yorumlamak için kullanılmamalıdır (Hoenig ve Heisey, 2001). Raporlanacaksa önceden belirlenmiş bir etki büyüklüğüyle verilmelidir.');
    if (T.are) u.push(en ? 'The A.R.E. method is an asymptotic approximation; with small samples the actual power of the rank test may differ.' : 'A.R.E. yöntemi asimptotik bir yaklaşımdır; küçük örneklemlerde sıra testinin gerçek gücü farklı olabilir.');
    if (r.tur === 'apriori' && T.orn === 'iki' && r.girdi.oran !== 1) u.push(en ? 'Group sizes are rounded up separately (n₂ = ⌈r·n₁⌉), as in G*Power; the actual ratio may differ slightly from the requested one.' : 'Grup büyüklükleri G*Power gibi ayrı ayrı yukarı yuvarlanır (n₂ = ⌈r·n₁⌉); gerçekleşen oran istenen orandan biraz farklı olabilir.');
    if (T.rm) u.push(en ? 'Repeated-measures effect sizes are defined differently across software: with the G*Power default, f does not contain the correlation ρ (it is entered separately); a partial η² reported by SPSS already contains it, so select "As in SPSS" when f is derived from SPSS output. The same f can imply very different sample sizes under the three specifications.' : 'Tekrarlı ölçümlerde etki büyüklüğünün tanımı yazılıma göre değişir: G*Power varsayılanında f ölçümler arası korelasyonu (ρ) içermez, ρ ayrıca girilir; SPSS\'in verdiği kısmi η² ise ρ\'yu zaten içerir. f değerini SPSS çıktısındaki kısmi η²\'den hesapladıysanız "SPSS\'teki gibi" seçeneğini kullanın. Aynı f üç tanımda çok farklı örneklem gerektirebilir.');
    if (T.rm && T.rm !== 'ara' && r.girdi.eps < 1) u.push(en ? 'ε < 1 lowers both degrees of freedom and (G*Power default) the noncentrality; use a lower-bound or expected Greenhouse-Geisser ε from prior data.' : 'ε < 1 hem serbestlik derecelerini hem (G*Power varsayılanında) merkezi olmama parametresini düşürür; önceki verilerden beklenen Greenhouse-Geisser ε değerini kullanın.');
    return u; }
  function kaynaklar(r) { const T = PW.testBul(r.test), k = ['cohen', 'faul']; if (T.id.startsWith('z_rbag') || T.id === 't_egim1' || T.id === 't_egim2' || T.id === 't_regk') k.push('faul09'); if (T.are) k.push('lehmann'); if (T.id.startsWith('z_rbag')) k.push('steiger'); if (r.tur === 'posthoc') k.push('hoenig'); if (r.tur === 'uzlasma') k.push('erdfelder'); return k.map((x) => KAYNAK[x]).sort((a, b) => a.localeCompare(b, 'en')); }
  return { html, duz, KISA, protokol, paragraf, uyarilar, kaynaklar, etkiAd, etkiYaz, alfaYaz, apa, KAYNAK, L };
})();
if (typeof module !== 'undefined') module.exports = METIN;
