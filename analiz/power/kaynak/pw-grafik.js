/* ==========================================================================
   Acadex Power · grafikler (pw-grafik.js), Faz 1 · 20.12.2026
   SVG dizesi üretir (DOM'suz): (1) H0 ve H1 altında test istatistiğinin dağılımı, kritik değer(ler), α (kırmızı) ve β (mavi)
   alanları — G*Power'ın ana penceresindeki çizimin karşılığı; (2) güç eğrisi: güç ~ toplam örneklem (genel testlerde ~ δ/λ),
   hedef güç çizgisi ve hesaplanan nokta. Yoğunluklar dağılım işlevinin sayısal türevinden (merkezi olmayan t/χ² yoğunluğu ayrıca yazılmadı).
   ========================================================================== */
const GRAF = (() => {
  'use strict';
  const D = DAG, f = (v) => (+v).toFixed(1);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function yogunluklar(dag) { /* {x0, x1, h0(x), h1(x)} */
    const turev = (F) => (x) => { const h = 1e-4 * Math.max(1, Math.abs(x)); return Math.max(0, (F(x + h) - F(x - h)) / (2 * h)); };
    if (dag.tur === 't') { const s = 1, lo = Math.min(-4.5, dag.ncp - 4.5 * s), hi = Math.max(4.5, dag.ncp + 4.5 * s); return { x0: Math.max(lo, -60), x1: Math.min(hi, 60), h0: turev((x) => D.pt(x, dag.df)), h1: turev((x) => D.pnt(x, dag.df, dag.ncp)) }; }
    if (dag.tur === 'z') { const lo = Math.min(-4.2, dag.m - 4.2 * dag.s), hi = Math.max(4.2, dag.m + 4.2 * dag.s); return { x0: lo, x1: hi, h0: (x) => D.dnorm(x), h1: (x) => D.dnorm((x - dag.m) / dag.s) / dag.s }; }
    if (dag.tur === 'x2') { const sd1 = Math.sqrt(2 * (dag.df + 2 * dag.ncp)), hi = Math.max(dag.kritik[0] * 1.6, dag.df + dag.ncp + 4.5 * sd1); return { x0: dag.df < 2 ? hi * 0.012 : 0, x1: hi, h0: turev((x) => (x <= 0 ? 0 : D.pchisq(x, dag.df))), h1: turev((x) => (x <= 0 ? 0 : D.pnchisq(x, dag.df, dag.ncp))) }; }   /* sd < 2'de yoğunluk 0'da sonsuz: eksen çok az sağdan başlar */
    if (dag.tur === 'F') { const m1 = (dag.df2 > 2 ? dag.df2 / (dag.df2 - 2) : 3) * (1 + dag.ncp / dag.df1), hi = Math.min(1e4, Math.max(dag.kritik[0] * 2.4, m1 * 2.6)); return { x0: dag.df1 < 2 ? hi * 0.012 : 0, x1: hi, h0: turev((x) => (x <= 0 ? 0 : D.pf(x, dag.df1, dag.df2))), h1: turev((x) => (x <= 0 ? 0 : D.pnf(x, dag.df1, dag.df2, dag.ncp))) }; }
    if (dag.tur === 'Folc') { const r = dag.olcek, hi = Math.max(...dag.kritik, 1) * Math.max(2, r * 1.8); return { x0: 0, x1: hi, h0: turev((x) => (x <= 0 ? 0 : D.pf(x, dag.df1, dag.df2))), h1: turev((x) => (x <= 0 ? 0 : D.pf(x / r, dag.df1, dag.df2))) }; }
    if (dag.tur === 'x2olc') { const r = dag.olcek, hi = Math.max(...dag.kritik, dag.df) * Math.max(1.6, r * 1.5); return { x0: 0, x1: hi, h0: turev((x) => (x <= 0 ? 0 : D.pchisq(x, dag.df))), h1: turev((x) => (x <= 0 ? 0 : D.pchisq(x / r, dag.df))) }; }
    return null; }
  /* ret bölgesi: x kritik değerlerin dışında mı */
  const retMi = (dag, x) => { const k = dag.kritik; if (k.length === 2) return x <= k[0] || x >= k[1]; if (dag.tur === 'x2olc' || dag.tur === 'Folc') return dag.olcek > 1 ? x >= k[0] : x <= k[0]; return k[0] >= 0 ? x >= k[0] : x <= k[0]; };
  function dagilimSvg(dag, dil) { const Y = yogunluklar(dag); if (!Y) return ''; const G = 640, H = 230, sol = 16, sag = 16, ust = 18, alt = 34, n = 220;
    const xs = Array.from({ length: n + 1 }, (_, i) => Y.x0 + ((Y.x1 - Y.x0) * i) / n), y0 = xs.map(Y.h0), y1 = xs.map(Y.h1), uc = Y.x0 + (Y.x1 - Y.x0) * 0.04, ym = Math.max(...y1, ...y0.filter((_, i) => (/^x2/.test(dag.tur) && dag.df < 2) || (/^F/.test(dag.tur) && dag.df1 < 2) ? xs[i] > uc : true)) * 1.12 || 1;   /* χ²(1) yoğunluğu 0'da sonsuz: ölçek uçtan hesaplanır, eğri kırpılır */
    const px = (x) => sol + ((x - Y.x0) / (Y.x1 - Y.x0)) * (G - sol - sag), py = (y) => H - alt - (Math.min(y, ym) / ym) * (H - alt - ust);
    const yol = (ys) => xs.map((x, i) => `${i ? 'L' : 'M'}${f(px(x))},${f(py(ys[i]))}`).join('');
    const alan = (ys, kosul) => { let d = '', acik = false; xs.forEach((x, i) => { if (kosul(x)) { if (!acik) { d += `M${f(px(x))},${f(py(0))}`; acik = true; } d += `L${f(px(x))},${f(py(ys[i]))}`; } else if (acik) { d += `L${f(px(xs[i - 1]))},${f(py(0))}Z`; acik = false; } }); if (acik) d += `L${f(px(xs[n]))},${f(py(0))}Z`; return d; };
    const alfaA = alan(y0, (x) => retMi(dag, x)), betaA = alan(y1, (x) => !retMi(dag, x));
    const ad = dag.tur === 't' ? 't' : dag.tur === 'z' ? 'z' : dag.tur.startsWith('F') ? 'F' : 'χ²', en = dil === 'en';
    const kr = dag.kritik.filter((c) => c >= Y.x0 && c <= Y.x1).map((c) => `<line x1="${f(px(c))}" y1="${ust - 4}" x2="${f(px(c))}" y2="${H - alt}" stroke="var(--ink)" stroke-dasharray="4 3" stroke-width="1.2"/><text x="${f(px(c))}" y="${ust - 6}" text-anchor="middle" font-size="10" fill="var(--ink)">${en ? 'critical' : 'kritik'} ${ad} = ${c.toFixed(3)}</text>`).join('');
    const eks = []; const adim = (Y.x1 - Y.x0) / 8; for (let i = 0; i <= 8; i++) { const x = Y.x0 + i * adim; eks.push(`<text x="${f(px(x))}" y="${H - alt + 14}" text-anchor="middle" font-size="9.5" fill="var(--mute)">${Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1)}</text>`); }
    return `<svg viewBox="0 0 ${G} ${H}" role="img" aria-label="${en ? 'Distributions under H0 and H1' : 'H0 ve H1 altında dağılımlar'}"><path d="${betaA}" fill="var(--beta)" opacity=".28"/><path d="${alfaA}" fill="var(--alfa)" opacity=".38"/><path d="${yol(y0)}" fill="none" stroke="var(--alfa)" stroke-width="1.8"/><path d="${yol(y1)}" fill="none" stroke="var(--beta)" stroke-width="1.8"/><line x1="${sol}" y1="${H - alt}" x2="${G - sag}" y2="${H - alt}" stroke="var(--line2)"/>${eks.join('')}${kr}
      <g font-size="10.5" font-weight="700"><rect x="${G - 214}" y="${ust + 2}" width="10" height="10" fill="var(--alfa)" opacity=".7"/><text x="${G - 199}" y="${ust + 11}" fill="var(--ink)">H0 · α</text><rect x="${G - 140}" y="${ust + 2}" width="10" height="10" fill="var(--beta)" opacity=".6"/><text x="${G - 125}" y="${ust + 11}" fill="var(--ink)">H1 · β</text></g>
      <text x="${G / 2}" y="${H - 4}" text-anchor="middle" font-size="10" fill="var(--mute)">${en ? 'test statistic' : 'test istatistiği'} ${ad}</text></svg>`; }
  /* güç eğrisi */
  function egriSvg(r, dil) { const T = PW.testBul(r.test), en = dil === 'en', G = 640, H = 240, sol = 44, sag = 16, ust = 14, alt = 36; let xs, eksen, xEt, nokta;
    if (T.orn) { const n0 = Math.max(T.orn === 'iki' ? 8 : 4, (T.nAlt ? T.nAlt(r.girdi) : T.nMin || 2)), Nmax = Math.max(n0 + 10, Math.ceil(r.N * 2.2)); eksen = 'N'; xs = []; const say = 60; for (let i = 0; i <= say; i++) xs.push(Math.round(n0 + ((Nmax - n0) * i) / say)); xs = [...new Set(xs)]; xEt = en ? 'Total sample size N' : 'Toplam örneklem N'; nokta = r.N; }
    else { eksen = T.etki; const v = Math.abs(r.girdi[T.etki]) || 1, top = Math.max(v * 2.2, 1); xs = Array.from({ length: 61 }, (_, i) => (top * i) / 60); xEt = en ? `Noncentrality ${T.aile === 'x2' || T.aile === 'F' ? 'λ' : T.aile === 'z' ? 'm' : 'δ'}` : `Merkezi olmama ${T.aile === 'x2' || T.aile === 'F' ? 'λ' : T.aile === 'z' ? 'm' : 'δ'}`; nokta = Math.abs(r.girdi[T.etki]); }
    const giris = Object.assign({}, r.girdi, { alfa: r.alfa }), ys = PW.egri(r.test, giris, eksen, xs), x0 = xs[0], x1 = xs[xs.length - 1];
    const px = (x) => sol + ((x - x0) / (x1 - x0 || 1)) * (G - sol - sag), py = (y) => H - alt - y * (H - alt - ust);
    const d = xs.map((x, i) => (ys[i] === null ? '' : `${i ? 'L' : 'M'}${f(px(x))},${f(py(ys[i]))}`)).join('').replace(/^L/, 'M');
    const izgara = [0, 0.2, 0.4, 0.6, 0.8, 1].map((y) => `<line x1="${sol}" y1="${f(py(y))}" x2="${G - sag}" y2="${f(py(y))}" stroke="var(--line)"/><text x="${sol - 6}" y="${f(py(y) + 3)}" text-anchor="end" font-size="9.5" fill="var(--mute)">${y.toFixed(1)}</text>`).join('');
    const xt = Array.from({ length: 7 }, (_, i) => x0 + ((x1 - x0) * i) / 6).map((x) => `<text x="${f(px(x))}" y="${H - alt + 14}" text-anchor="middle" font-size="9.5" fill="var(--mute)">${eksen === 'N' ? Math.round(x) : x.toFixed(2)}</text>`).join('');
    const hedef = r.girdi.hedef && ['apriori', 'duyarlilik', 'olcut'].includes(r.tur) ? `<line x1="${sol}" y1="${f(py(r.girdi.hedef))}" x2="${G - sag}" y2="${f(py(r.girdi.hedef))}" stroke="var(--mod)" stroke-dasharray="5 4"/>` : '';
    const nk = nokta >= x0 && nokta <= x1 ? `<circle cx="${f(px(nokta))}" cy="${f(py(r.guc))}" r="5" fill="var(--mod)" stroke="var(--panel)" stroke-width="2"/><text x="${f(px(nokta) + 8)}" y="${f(py(r.guc) + 14)}" font-size="10.5" font-weight="700" fill="var(--ink)">${eksen === 'N' ? 'N' : ''}${eksen === 'N' ? ' = ' + nokta : ''} · ${en ? 'power' : 'güç'} ${r.guc.toFixed(3)}</text>` : '';
    return `<svg viewBox="0 0 ${G} ${H}" role="img" aria-label="${en ? 'Power curve' : 'Güç eğrisi'}">${izgara}${hedef}<path d="${d}" fill="none" stroke="var(--mod)" stroke-width="2.2"/>${nk}${xt}<text x="${(G + sol) / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--mute)">${esc(xEt)}</text><text x="12" y="${(H - alt + ust) / 2}" transform="rotate(-90 12 ${(H - alt + ust) / 2})" text-anchor="middle" font-size="10" fill="var(--mute)">${en ? 'Power (1 − β)' : 'Güç (1 − β)'}</text></svg>`; }
  return { dagilimSvg, egriSvg, yogunluklar, retMi };
})();
if (typeof module !== 'undefined') module.exports = GRAF;
