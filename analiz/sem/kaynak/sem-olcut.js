/* ==========================================================================
   Acadex SEM · uyum ölçütleri ve kaynakları (sem-olcut.js), Faz 7 · 19.12.2026
   - Her uyum indeksi için literatürdeki eşikler, kaynağıyla yan yana: Hu ve Bentler (1999), Schermelleh-Engel ve ark. (2003),
     klasik ölçütler (Browne ve Cudeck, 1993; MacCallum, Browne ve Sugawara, 1996; Bentler ve Bonett, 1980).
   - Seçilen kaynağa göre tezdeki "model uyumu … ölçütlerine göre değerlendirildi" paragrafı (Türkçe + İngilizce) ve kaynakça.
   - İlke (sem-cikti.js ile aynı): ölçütler yol gösterir, karar vermez. Paragraf "kaynağa göre … aralığındadır" der; modeli
     kabul/ret etmez. Kline (2016) uyarısı her paragrafta yer alır. Burada yeni hesap yok: değerler motorun uyum nesnesinden.
   DOM'suz; Node'da da çalışır (testler vm ile yükler).
   ========================================================================== */
const OLC = (() => {
  'use strict';
  const KAYNAK = {
    hb: { tr: 'Hu ve Bentler', en: 'Hu and Bentler', yil: 1999, tam: 'Hu, L., & Bentler, P. M. (1999). Cutoff criteria for fit indexes in covariance structure analysis: Conventional criteria versus new alternatives. Structural Equation Modeling: A Multidisciplinary Journal, 6(1), 1–55. https://doi.org/10.1080/10705519909540118' },
    se: { tr: 'Schermelleh-Engel ve ark.', en: 'Schermelleh-Engel et al.', yil: 2003, tam: 'Schermelleh-Engel, K., Moosbrugger, H., & Müller, H. (2003). Evaluating the fit of structural equation models: Tests of significance and descriptive goodness-of-fit measures. Methods of Psychological Research Online, 8(2), 23–74.' },
    bc: { tr: 'Browne ve Cudeck', en: 'Browne and Cudeck', yil: 1993, tam: 'Browne, M. W., & Cudeck, R. (1993). Alternative ways of assessing model fit. In K. A. Bollen & J. S. Long (Eds.), Testing structural equation models (pp. 136–162). Sage.' },
    mbs: { tr: 'MacCallum, Browne ve Sugawara', en: 'MacCallum, Browne, and Sugawara', yil: 1996, tam: 'MacCallum, R. C., Browne, M. W., & Sugawara, H. M. (1996). Power analysis and determination of sample size for covariance structure modeling. Psychological Methods, 1(2), 130–149. https://doi.org/10.1037/1082-989X.1.2.130' },
    bb: { tr: 'Bentler ve Bonett', en: 'Bentler and Bonett', yil: 1980, tam: 'Bentler, P. M., & Bonett, D. G. (1980). Significance tests and goodness of fit in the analysis of covariance structures. Psychological Bulletin, 88(3), 588–606. https://doi.org/10.1037/0033-2909.88.3.588' },
    kl: { tr: 'Kline', en: 'Kline', yil: 2016, tam: 'Kline, R. B. (2016). Principles and practice of structural equation modeling (4th ed.). Guilford Press.' }
  };
  /* ölçüt: { y: 'b' (büyük iyi) | 'k' (küçük iyi), iyi, kabul?, orta?, k: kaynak } — orta yalnız RMSEA .08–.10 (MacCallum ve ark.) */
  const SETLER = {
    hb: { ad: { tr: 'Hu ve Bentler (1999)', en: 'Hu and Bentler (1999)' }, kaynak: ['hb'],
      o: { cfi: { y: 'b', iyi: 0.95, k: 'hb' }, tli: { y: 'b', iyi: 0.95, k: 'hb' }, rmsea: { y: 'k', iyi: 0.06, k: 'hb' }, srmr: { y: 'k', iyi: 0.08, k: 'hb' } } },
    se: { ad: { tr: 'Schermelleh-Engel ve ark. (2003)', en: 'Schermelleh-Engel et al. (2003)' }, kaynak: ['se'],
      o: { cmindf: { y: 'k', iyi: 2, kabul: 3, k: 'se' }, rmsea: { y: 'k', iyi: 0.05, kabul: 0.08, k: 'se' }, srmr: { y: 'k', iyi: 0.05, kabul: 0.1, k: 'se' }, nfi: { y: 'b', iyi: 0.95, kabul: 0.9, k: 'se' }, tli: { y: 'b', iyi: 0.97, kabul: 0.95, k: 'se' }, cfi: { y: 'b', iyi: 0.97, kabul: 0.95, k: 'se' }, gfi: { y: 'b', iyi: 0.95, kabul: 0.9, k: 'se' }, agfi: { y: 'b', iyi: 0.9, kabul: 0.85, k: 'se' } } },
    kl: { ad: { tr: 'Klasik ölçütler (Browne ve Cudeck, 1993; MacCallum ve ark., 1996; Bentler ve Bonett, 1980)', en: 'Conventional criteria (Browne & Cudeck, 1993; MacCallum et al., 1996; Bentler & Bonett, 1980)' }, kaynak: ['bc', 'mbs', 'bb'],
      o: { rmsea: { y: 'k', iyi: 0.05, kabul: 0.08, orta: 0.1, k: 'bc' }, nfi: { y: 'b', kabul: 0.9, k: 'bb' }, tli: { y: 'b', kabul: 0.9, k: 'bb' } } }
  };
  const SIRA = ['cmindf', 'cfi', 'tli', 'nfi', 'gfi', 'agfi', 'rmsea', 'srmr'];
  const AD = { cmindf: { tr: 'χ²/sd', en: 'χ²/df' }, cfi: { tr: 'CFI', en: 'CFI' }, tli: { tr: 'TLI', en: 'TLI' }, nfi: { tr: 'NFI', en: 'NFI' }, gfi: { tr: 'GFI', en: 'GFI' }, agfi: { tr: 'AGFI', en: 'AGFI' }, rmsea: { tr: 'RMSEA', en: 'RMSEA' }, srmr: { tr: 'SRMR', en: 'SRMR' } };
  const DURUM = { iyi: { tr: 'iyi uyum', en: 'good fit' }, kabul: { tr: 'kabul edilebilir uyum', en: 'acceptable fit' }, orta: { tr: 'vasat uyum', en: 'mediocre fit' }, disi: { tr: 'ölçütün dışında', en: 'outside the criterion' } };
  const KISA = { iyi: { tr: 'iyi', en: 'good' }, kabul: { tr: 'kabul edilebilir', en: 'acceptable' }, orta: { tr: 'vasat', en: 'mediocre' }, disi: { tr: 'ölçüt dışı', en: 'outside' } };
  const SINIF = { iyi: 'ok', kabul: 'zayif', orta: 'zayif', disi: 'kotu' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* APA: sıfırsız ondalık yalnız 1'i aşamayan indekslerde (χ²/sd değil) */
  const sayi = (k, v) => (v === null || v === undefined || !isFinite(v) ? '—' : k === 'cmindf' ? v.toFixed(2) : v.toFixed(3).replace(/^(-?)0\./, '$1.'));
  const esikYaz = (k, v) => (k === 'cmindf' ? String(v) : v.toFixed(2).replace(/^0\./, '.'));

  function durum(c, v) {
    if (v === null || v === undefined || !isFinite(v)) return null;
    const ge = (e) => (c.y === 'b' ? v >= e - 1e-12 : v <= e + 1e-12);
    if (c.iyi !== undefined && ge(c.iyi)) return 'iyi';
    if (c.kabul !== undefined && ge(c.kabul)) return 'kabul';
    if (c.orta !== undefined && ge(c.orta)) return 'orta';
    return 'disi';
  }
  /* ölçüt metni: "≥ .95" | "≤ .05 iyi · ≤ .08 kabul" */
  function olcutMetni(k, c, dil) {
    const op = c.y === 'b' ? '≥' : '≤', p = [];
    if (c.iyi !== undefined) p.push(`${op} ${esikYaz(k, c.iyi)}${c.kabul !== undefined ? (dil === 'en' ? ' good' : ' iyi') : ''}`);
    if (c.kabul !== undefined) p.push(`${op} ${esikYaz(k, c.kabul)} ${dil === 'en' ? 'acceptable' : 'kabul'}`);
    if (c.orta !== undefined) p.push(`${op} ${esikYaz(k, c.orta)} ${dil === 'en' ? 'mediocre' : 'vasat'}`);
    return p.join(' · ');
  }
  /* bir kaynak setine göre değerlendirme: [{k, deger, durum, olcut}] (değeri olmayan indeks atlanır) */
  function degerlendir(u, set) {
    const S = SETLER[set] || SETLER.hb;
    return SIRA.filter((k) => S.o[k] && u && u[k] !== null && u[k] !== undefined && isFinite(u[k])).map((k) => ({ k, deger: u[k], durum: durum(S.o[k], u[k]), olcut: S.o[k] }));
  }
  const atif = (k, dil) => `${KAYNAK[k][dil === 'en' ? 'en' : 'tr']}, ${KAYNAK[k].yil}`;
  /* tez paragrafı (yalnız sayılar ve kaynağın eşikleri; karar cümlesi yok) */
  function paragraf(u, set, dil) {
    const S = SETLER[set] || SETLER.hb, D = degerlendir(u, set); if (!D.length) return '';
    const en = dil === 'en', ad = (k) => AD[k][en ? 'en' : 'tr'], olc = D.map((x) => `${ad(x.k)} ${olcutMetni(x.k, x.olcut, dil)}`).join('; ');
    const grup = {}; D.forEach((x) => (grup[x.durum] = grup[x.durum] || []).push(`${ad(x.k)} (${sayi(x.k, x.deger)})`));
    const liste = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (en ? ' and ' : ' ve ') + a[a.length - 1]);
    const sira = ['iyi', 'kabul', 'orta', 'disi'].filter((d) => grup[d]);
    const chi = u.chi2 !== null && u.chi2 !== undefined && u.p !== null && u.p !== undefined ? `χ²(${u.df}) = ${u.chi2.toFixed(2)}, ${u.p < 0.001 ? '*p* < .001' : `*p* = ${u.p.toFixed(3).replace(/^0\./, '.')}`}` : '';
    const rCI = u.rmseaLo !== null && u.rmseaLo !== undefined && D.some((x) => x.k === 'rmsea') ? (en ? ` The 90% confidence interval of RMSEA was [${sayi('rmsea', u.rmseaLo)}, ${sayi('rmsea', u.rmseaHi)}].` : ` RMSEA'nın %90 güven aralığı [${sayi('rmsea', u.rmseaLo)}, ${sayi('rmsea', u.rmseaHi)}] olarak bulunmuştur.`) : '';
    const KL_ATIF = { tr: 'Browne ve Cudeck, 1993; MacCallum ve ark., 1996; Bentler ve Bonett, 1980', en: 'Browne & Cudeck, 1993; MacCallum et al., 1996; Bentler & Bonett, 1980' };
    const IYELIK = { hb: "Hu ve Bentler'in (1999)", se: "Schermelleh-Engel ve ark.'nın (2003)" };
    if (en) {
      const kim = set === 'kl' ? `conventional criteria (${KL_ATIF.en})` : `the criteria proposed by ${S.ad.en}`;
      return `Model fit was evaluated with ${kim}: ${olc}.${chi ? ` The chi-square test was ${chi}.` : ''} According to these criteria, ${sira.map((d) => `${liste(grup[d])} ${grup[d].length > 1 ? 'were' : 'was'} ${d === 'disi' ? 'outside the recommended range' : `in the range of ${DURUM[d].en}`}`).join('; ')}.${rCI} Kline (2016) recommends that fit indices be considered together with the chi-square test and the residuals rather than as stand-alone decision rules.`;
    }
    const kim = set === 'kl' ? `klasik ölçütlere (${KL_ATIF.tr}) göre` : `${IYELIK[set]} önerdiği ölçütlere göre`;
    return `Model uyumu ${kim} değerlendirilmiştir: ${olc}.${chi ? ` Ki-kare testi sonucu ${chi} olarak bulunmuştur.` : ''} Bu ölçütlere göre ${sira.map((d) => `${liste(grup[d])} ${d === 'disi' ? 'önerilen aralığın dışında' : DURUM[d].tr + ' aralığında'}`).join('; ')}dır.${rCI} Kline (2016), uyum indekslerinin tek başına karar ölçütü olarak değil, ki-kare testi ve artıklarla birlikte değerlendirilmesini önermektedir.`;
  }
  /* 27.12.2026 kaynakça biçimi: APA 7 · MLA 9 · ISO 690 (ortak/kaynakca.js); modül yoksa APA cümlesi olduğu gibi */
  const KB = typeof KAYNAKCA !== 'undefined' ? KAYNAKCA : null;
  const kyn = (set, dil) => (KB ? KB.liste(kaynakca(set), { dil, egik: ['\u0001', '\u0002'] }).map((m) => esc(m).replace(/\u0001/g, '<i>').replace(/\u0002/g, '</i>')) : kaynakca(set).map(esc)).join('<br>');
  const atf = (m) => (KB ? KB.atif(m, Object.values(KAYNAK).map((k) => k.tam)) : m);
  function kaynakca(set) { const S = SETLER[set] || SETLER.hb; return [...new Set([...S.kaynak, 'kl'])].map((k) => KAYNAK[k].tam).sort((a, b) => a.localeCompare(b, 'en')); }

  /* kart: üç kaynak yan yana + seçilen kaynağa göre paragraf (TR ve EN; sem-dil.js görünmeyen dili çıkarır) */
  function kart(u, ayar) {
    if (!u || !(u.df > 0) || u.cfi === null || u.cfi === undefined) return null;
    const set = (ayar && SETLER[ayar.olcut]) ? ayar.olcut : 'hb', ks = ['hb', 'se', 'kl'];
    const satirlar = SIRA.filter((k) => u[k] !== null && u[k] !== undefined && isFinite(u[k]) && ks.some((s) => SETLER[s].o[k]));
    const T = {
      tr: { bas: 'Uyum indeksleri ve literatürdeki ölçütler', ind: 'İndeks', deg: 'Değer', kl: 'Klasik ölçütler', not: 'Klasik ölçütler: RMSEA ≤ .05 yakın uyum, ≤ .08 makul uyum (Browne ve Cudeck, 1993), .08–.10 vasat (MacCallum ve ark., 1996); NFI ve TLI ≥ .90 (Bentler ve Bonett, 1980). χ²/sd için Schermelleh-Engel ve ark. (2003). Renkler her kaynağın kendi eşiğine göredir; tek ve evrensel bir eşik yoktur (Kline, 2016).' },
      en: { bas: 'Fit indices and criteria in the literature', ind: 'Index', deg: 'Value', kl: 'Conventional criteria', not: 'Conventional criteria: RMSEA ≤ .05 close fit, ≤ .08 reasonable fit (Browne & Cudeck, 1993), .08–.10 mediocre (MacCallum et al., 1996); NFI and TLI ≥ .90 (Bentler & Bonett, 1980). χ²/df: Schermelleh-Engel et al. (2003). Colours follow each source\'s own cut-off; there is no single universal threshold (Kline, 2016).' } };
    const hucre = (k, s, dil) => { const c = SETLER[s].o[k]; if (!c) return '<td style="color:var(--faint)">—</td>'; const d = durum(c, u[k]); return `<td class="olc-h ${d ? SINIF[d] : ''}">${d ? `<b>${KISA[d][dil]}</b> ` : ''}<small>${olcutMetni(k, c, dil)}</small></td>`; };
    const tabloYap = (dil) => `<div data-dil="${dil}"${dil === 'en' ? ' hidden' : ''}><div class="blk-title">${T[dil].bas}</div><div style="overflow-x:auto"><table class="ot"><thead><tr><th style="text-align:left">${T[dil].ind}</th><th>${T[dil].deg}</th>${ks.map((s) => `<th style="text-align:left">${esc(s === 'kl' ? T[dil].kl : SETLER[s].ad[dil])}</th>`).join('')}</tr></thead><tbody>${satirlar.map((k) => `<tr><td class="rh">${AD[k][dil]}${k === 'tli' ? ' (NNFI)' : ''}</td><td>${sayi(k, u[k])}</td>${ks.map((s) => hucre(k, s, dil)).join('')}</tr>`).join('')}</tbody></table></div><div class="fn">${T[dil].not}</div></div>`;
    const tablo = tabloYap('tr') + tabloYap('en');
    const secim = `<div class="olc-sec"><label>Paragrafta esas alınan kaynak <select data-olcut-set>${ks.map((s) => `<option value="${s}"${s === set ? ' selected' : ''}>${esc(SETLER[s].ad.tr)}</option>`).join('')}</select></label>${KB ? ` <label>Kaynakça biçimi <select data-kaynakca-sec>${Object.entries(KB.BICIM).map(([k, v]) => `<option value="${k}"${k === KB.bicim() ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}</div>`;
    const md = (t) => esc(t).replace(/\*([^*]+)\*/g, '<i>$1</i>');
    const par = `<div class="apa" data-dil="tr"><span class="lbl">Tez paragrafı · taslak</span>${md(atf(paragraf(u, set, 'tr')))}</div><div class="apa" data-dil="en" hidden><span class="lbl">Thesis paragraph · draft</span>${md(atf(paragraf(u, set, 'en')))}</div>`;
    const kc = `<div class="fn olc-kc" data-dil="tr"><b>Kaynakça</b><br>${kyn(set, 'tr')}</div><div class="fn olc-kc" data-dil="en" hidden><b>${KB && KB.bicim() === 'mla' ? 'Works Cited' : 'References'}</b><br>${kyn(set, 'en')}</div>`;
    return { id: 'olcut', baslik: 'Uyum ölçütleri ve kaynakları', tag: 'Acadex ek modülü', govde: secim + tablo + par + kc };
  }
  return { KAYNAK, SETLER, SIRA, durum, degerlendir, paragraf, kaynakca, kart, olcutMetni };
})();
if (typeof module !== 'undefined') module.exports = OLC;
