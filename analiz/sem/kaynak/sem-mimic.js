/* ==========================================================================
   Acadex SEM · MIMIC modeli ve madde yanlılığı taraması (sem-mimic.js), 28.12.2026
   Hocaların el kitabı 10.1: gizil değişken kendi maddeleriyle ölçülür, gözlenen ortak değişkenlerle açıklanır.
   Tarama: her madde × ortak değişken için doğrudan etki tek tek serbest bırakılır; Δχ² (1 sd), b, SH, z ve düzeltilmiş p.
   İşaretleyici madde (yükü 1) taranmaz, yansız kabul edilir. Kestirim SEMM'in ML motoruyla. DOM'suz; test: tests/analiz-hoca.js
   ========================================================================== */
const MIMIC = (() => {
  'use strict';
  const soz = (giz, gost, kov, ek = []) => [`${giz} =~ ${gost.join(' + ')}`, `${giz} ~ ${kov.join(' + ')}`, ...ek.map(([m, x]) => `${m} ~ ${x}`)].join('\n');
  const kestir = (metin, V, lik) => { const m = SM.derle(SM.sozdizimiOku(metin, Object.keys(V))); return SEMM.kestir(m, SEMM.momentler(m.gozlenen.map((a) => V[m.veriAdi[a]])), { olabilirlik: lik }); };
  function duzelt(P, tur) { const m = P.length, s = P.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), o = new Array(m); let u = tur === 'holm' ? 0 : 1; if (tur === 'holm') s.forEach(([p, i], r) => { u = Math.max(u, (m - r) * p); o[i] = Math.min(1, u); }); else for (let r = m - 1; r >= 0; r--) { u = Math.min(u, m / (r + 1) * s[r][0]); o[s[r][1]] = u; } return o; }
  /* V: { ad: sütun } eksiksiz; gost[0] işaretleyici */
  function tara(V, giz, gost, kov, { lik = 'wishart', tur = 'holm' } = {}) {
    const t = kestir(soz(giz, gost, kov), V, lik), L = []; for (const m of gost.slice(1)) for (const x of kov) { let r = null; try { r = kestir(soz(giz, gost, kov, [[m, x]]), V, lik); } catch (e) { /* bu ek yolla kestirilemedi */ }
      const s = r && r.satir.find((q) => q.k === x && q.h === m || q.h === x && q.k === m), d = r ? Math.max(0, t.chi2 - r.chi2) : NaN; L.push({ m, x, b: s ? s.deger : NaN, se: s ? s.se : NaN, z: s ? s.z : NaN, std: s ? s.std : NaN, d, p: isFinite(d) ? Math.max(0, 1 - SEMM.pchisq(d, 1)) : NaN, chi2: r ? r.chi2 : NaN, df: r ? r.df : NaN }); }
    const pd = duzelt(L.map((q) => (isFinite(q.p) ? q.p : 1)), tur); L.forEach((q, i) => { q.pd = pd[i]; }); return { t, L, tur, giz, isaret: gost[0], gost, kov }; }
  const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), f = (x, d = 3) => (isFinite(x) ? x.toFixed(d) : '—'), fp = (p) => (!isFinite(p) ? '—' : p < 0.001 ? '&lt; .001' : p.toFixed(3).replace(/^0/, ''));
  const liste = (y, d) => y.map((q) => `${e(q.m)} (${e(q.x)}; <i>b</i> = ${f(q.b, 2)}, Δχ²(1) = ${f(q.d, 2)}, ${d} <i>p</i> ${q.pd < 0.001 ? '&lt; .001' : '= ' + fp(q.pd)})`).join('; ');
  function html(R, dil) { const en = dil === 'en', a = (t, i) => (en ? i : t), S = R.L.slice().sort((x, y) => x.p - y.p), y = S.filter((q) => isFinite(q.p) && q.pd < 0.05), u = R.t.uyum || {}, tur = R.tur === 'holm' ? 'Holm' : 'Benjamini-Hochberg';
    return `<div class="fn">${a('Temel MIMIC modeli', 'Baseline MIMIC model')}: χ²(${R.t.df}) = ${f(R.t.chi2)}, N = ${R.t.N}${isFinite(u.cfi) ? `, CFI = ${f(u.cfi)}` : ''}${isFinite(u.rmsea) ? `, RMSEA = ${f(u.rmsea)}` : ''}</div>
      <div class="blk-title">${a('Madde yanlılığı taraması (doğrudan etkiler)', 'Item bias scan (direct effects)')}</div><div class="tkay"><table class="ot"><thead><tr><th style="text-align:left">${a('Madde', 'Item')}</th><th style="text-align:left">${a('Ortak değişken', 'Covariate')}</th><th>b</th><th>${a('S.H.', 'S.E.')}</th><th>z</th><th>Std.</th><th>Δχ²</th><th>p</th><th>${a('Düzeltilmiş p', 'Adjusted p')}</th></tr></thead><tbody>${S.map((q) => `<tr><td class="rh">${e(q.m)}</td><td class="rh">${e(q.x)}</td><td>${f(q.b)}</td><td>${f(q.se)}</td><td>${f(q.z)}</td><td>${f(q.std)}</td><td>${f(q.d)}</td><td>${fp(q.p)}</td><td${q.pd < 0.05 && isFinite(q.p) ? ' class="sig"' : ''}>${isFinite(q.p) ? fp(q.pd) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="fn">${a(`Her satır, temel modele yalnız o doğrudan etkinin eklendiği ayrı bir modeldir; Δχ² 1 serbestlik derecelidir. Düzeltme: ${tur}, ${R.L.length} test. ${e(R.isaret)} maddesi yansız kabul edilmiş ve taranmamıştır.`, `Each row is a separate model adding only that direct effect to the baseline model; Δχ² has 1 degree of freedom. Adjustment: ${tur}, ${R.L.length} tests. Item ${e(R.isaret)} was assumed unbiased and was not scanned.`)}</div>
      <div class="apa"><span class="lbl">APA 7</span>${y.length ? a(`MIMIC modeliyle yapılan taramada, gizil düzeyi eşit olan kişilerde şu maddeler ortak değişkene göre farklı işlemektedir: ${liste(y, 'düzeltilmiş')}.`, `In the MIMIC scan, the following items functioned differently depending on the covariate for people at the same latent level: ${liste(y, 'adjusted')}.`) : a('MIMIC modeliyle taranan maddelerin hiçbirinde ortak değişkenlerden doğrudan etki saptanmamıştır.', 'In the MIMIC scan, no direct effect of the covariates was found on any item.')}</div>`; }
  return { soz, tara, html, duzelt };
})();
if (typeof module !== 'undefined') module.exports = MIMIC;
