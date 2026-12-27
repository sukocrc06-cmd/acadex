/* ===== Acadex Stat — Faz 7 analizleri (16.12.2026) =====
   Yeni: ROC eğrisi, yaşam tablosu, ICC, iki iç faktörlü tekrarlı ölçüm, bootstrap, medyan testi, işaret testi,
   Jonckheere-Terpstra, iki örneklem K-S, Moses, mevsimsel ayrıştırma.
   Eklenen seçenekler: çapraz tabloda katman + Kappa / risk / McNemar / CMH; güvenirlikte ICC; ANOVA'da LSD, Šidák,
   Scheffé, Dunnett; regresyonda ileri/geri seçim. Eksik APA cümleleri ve küçük düzeltmeler en altta. */
const G7 = { np: 'Parametrik Olmayan Testler', sc: 'Ölçek ve Boyut İndirgeme', cl: 'Sınıflama', surv: 'Sağkalım', fc: 'Tahminleme (Zaman Serisi)', glm: 'Genel Doğrusal Model', bs: 'Bootstrap' };
const fmtCI = (a, b, d = 3) => `[${fmtN(a, d)}, ${fmtN(b, d)}]`;
const rowsOk = its => allRows().filter(r => its.every(it => validNum(it, r)));

/* ---------- ROC eğrisi çizimi ---------- */
function rocSvg(curves) {
  const cs = getComputedStyle(document.documentElement), g = k => cs.getPropertyValue(k).trim(), dark = document.documentElement.dataset.theme === 'dark';
  const P = { panel: g('--panel') || '#fff', mute: g('--mute') || '#667', line: g('--line') || '#ddd', ink: g('--ink') || '#111', series: dark ? ['#4de8ff', '#ff5ca8', '#b6ff5c', '#ffc24d'] : ['#0e7490', '#be185d', '#4d7c0f', '#b45309'] };
  const W = 600, H = 420, L = 62, R = 150, T = 24, B = 58, sx = v => L + v * (W - L - R), sy = v => H - B - v * (H - T - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif" font-size="11"><rect width="${W}" height="${H}" fill="${P.panel}"/>`;
  [0, .2, .4, .6, .8, 1].forEach(t => { s += `<line x1="${sx(0)}" x2="${sx(1)}" y1="${sy(t)}" y2="${sy(t)}" stroke="${P.line}"/><text x="${L - 8}" y="${sy(t) + 4}" text-anchor="end" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">${t.toFixed(1)}</text><text x="${sx(t)}" y="${H - B + 18}" text-anchor="middle" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">${t.toFixed(1)}</text>`; });
  s += `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(1)}" y2="${sy(1)}" stroke="${P.mute}" stroke-dasharray="5 4"/>`;
  curves.forEach((c, k) => { const pts = c.pts.slice().sort((a, b) => a.fpr - b.fpr || a.sens - b.sens); s += `<path d="${pts.map((q, i) => (i ? 'L' : 'M') + sx(q.fpr).toFixed(1) + ',' + sy(q.sens).toFixed(1)).join('')}" fill="none" stroke="${P.series[k % 4]}" stroke-width="2.2"/>`;
    s += `<line x1="${W - R + 14}" x2="${W - R + 34}" y1="${T + 12 + k * 18}" y2="${T + 12 + k * 18}" stroke="${P.series[k % 4]}" stroke-width="3"/><text x="${W - R + 40}" y="${T + 16 + k * 18}" fill="${P.ink}">${CH.esc(c.name)}</text>`; });
  s += DL`<text x="${W - R + 14}" y="${T + 16 + curves.length * 18}" fill="${P.mute}">- - kaynak çizgisi</text>`;
  return s + DL`<text x="${L + (W - L - R) / 2}" y="${H - 14}" text-anchor="middle" fill="${P.mute}" font-size="12" font-weight="600">1 − Özgüllük</text><text transform="translate(16 ${T + (H - T - B) / 2}) rotate(-90)" text-anchor="middle" fill="${P.mute}" font-size="12" font-weight="600">Duyarlılık</text></svg>`;
}

AN.roc = {
  title: 'ROC Eğrisi', group: G7.cl, icon: '⌒', keys: 'roc eğrisi auc eğri altındaki alan duyarlılık özgüllük kesim noktası youden tanı testi sensitivity specificity',
  help: '<p><b>Ne zaman?</b> Bir ölçümün (ör. tarama testi puanı) ikili bir durumu (hasta / sağlıklı) ne kadar iyi ayırt ettiğini görmek ve en iyi kesim noktasını bulmak için.</p><p><b>Okuma:</b> AUC .5 = şans, .7–.8 kabul edilebilir, .8–.9 mükemmel, > .9 olağanüstü (Hosmer ve Lemeshow). En iyi kesim noktası Youden indeksine (duyarlılık + özgüllük − 1) göre önerilir.</p><p><b>Not:</b> Varsayılan olarak büyük test değeri pozitif durumu gösterir; tersiyse seçeneği değiştirin.</p>',
  fields: [{ key: 'test', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'state', label: 'Durum değişkeni', multi: false, min: 1 }],
  opts: [{ key: 'posv', label: 'Pozitif durumun kodu', type: 'text', def: '1' }, { key: 'dir', label: 'Pozitif durum için', type: 'select', def: 'big', choices: [['big', 'Büyük test değeri'], ['small', 'Küçük test değeri']] }, { key: 'coord', label: 'Eğrinin koordinat noktaları', def: false }, { key: 'plot', label: 'ROC eğrisi grafiği', def: true }],
  run(sp) {
    const o = sp.o, St = DS.get(sp.f.state[0]), tests = sp.f.test.map(DS.get).filter(Boolean); if (!St || !tests.length) return [];
    const pv = St.v.type === 'numeric' ? parseNum(o.posv, 1) : String(o.posv).trim(), rows = allRows().filter(r => !DS.isMiss(St.v, St.col[r]) && tests.every(t => validNum(t, r)));
    const isPos = r => St.col[r] === pv, np = rows.filter(isPos).length, nn = rows.length - np;
    if (!np || !nn) return [{ t: 'note', text: DL`Durum değişkeninde pozitif kod (${CH.esc(String(o.posv))}) ve en az bir başka değer olmalı.` }];
    const sgn = o.dir === 'small' ? -1 : 1, out = [{ t: 'table', title: 'Vaka İşleme Özeti', head: [[DS.title(St.v), 'Geçerli N (listwise)']], rows: [[cell(DL`Pozitifᵃ (${DS.lab(St.v, pv)})`, 'rh'), np], [cell('Negatif', 'rh'), nn]], rh: 1, foot: ['a. Pozitif gerçek durum: ' + DS.lab(St.v, pv) + '. Büyük test değeri ' + (sgn > 0 ? 'pozitif' : 'negatif') + ' durumu gösterir.'] }];
    const R = tests.map(t => { const pos = [], neg = []; rows.forEach(r => (isPos(r) ? pos : neg).push(sgn * t.col[r])); return { t, r: ST.roc(pos, neg) }; });
    out.push({ t: 'table', title: 'Eğri Altındaki Alan', head: [['Test değişkeni', 'Alan', 'Std. hataᵃ', 'Asimp. pᵇ', '%95 GA alt', '%95 GA üst']], rows: R.map(x => [cell(DS.title(x.t.v), 'rh'), fmtN(x.r.auc), fmtN(x.r.se), cell(fmtP(x.r.p), x.r.p < .05 ? 'sig' : ''), fmtN(Math.max(0, x.r.lo)), fmtN(Math.min(1, x.r.hi))]), rh: 1, foot: ['a. Parametrik olmayan varsayım altında (DeLong).', 'b. Sıfır hipotezi: gerçek alan = 0,5.'] });
    out.push({ t: 'table', title: 'Önerilen Kesim Noktası (Youden)', head: [['Test değişkeni', 'Kesim (≥)', 'Duyarlılık', 'Özgüllük', 'Youden J']], rows: R.map(x => [cell(DS.title(x.t.v), 'rh'), fmtN(sgn * x.r.best.c), fmtN(x.r.best.sens), fmtN(1 - x.r.best.fpr), fmtN(x.r.best.sens - x.r.best.fpr)]), rh: 1, foot: sgn < 0 ? ['Küçük değer pozitif olduğundan kesim "≤" olarak okunur.'] : [] });
    if (o.coord) R.forEach(x => out.push({ t: 'table', title: 'Eğrinin Koordinatları — ' + DS.title(x.t.v), head: [['Pozitif sayılır: ' + (sgn > 0 ? '≥' : '≤'), 'Duyarlılık', '1 − Özgüllük']], rows: x.r.pts.map(q => [cell(fmtN(sgn * q.c), 'rh'), fmtN(q.sens), fmtN(q.fpr)]), rh: 1 }));
    if (o.plot) out.push({ t: 'chart', title: 'ROC Eğrisi', svg: rocSvg(R.map(x => ({ name: x.t.v.name, pts: x.r.pts }))) });
    const lab = a => a >= .9 ? 'olağanüstü' : a >= .8 ? 'mükemmel' : a >= .7 ? 'kabul edilebilir' : 'zayıf';
    out.push({ t: 'apa', text: R.map(x => DL`${titleL(x.t.v)} değişkeninin ${titleL(St.v)} durumunu ayırt etme gücü ROC analiziyle incelenmiştir. Eğri altındaki alan ${apaR(x.r.auc, 3)} olarak bulunmuştur (%95 GA [${apaR(Math.max(0, x.r.lo), 3)}, ${apaR(Math.min(1, x.r.hi), 3)}], ${apaP(x.r.p)}); bu değer ${lab(x.r.auc)} düzeyde bir ayırt ediciliğe işaret eder. Youden indeksine göre en uygun kesim noktası ${apaN(sgn * x.r.best.c)} olup bu noktada duyarlılık %${(100 * x.r.best.sens).toFixed(1)}, özgüllük %${(100 * (1 - x.r.best.fpr)).toFixed(1)}'dir.`).join('<br><br>') });
    return out;
  }
};

AN.lifetab = {
  title: 'Yaşam Tablosu', group: G7.surv, icon: 'ℓₓ', keys: 'yaşam tablosu life table aktüeryal aralık sağkalım hazard',
  help: '<p><b>Ne zaman?</b> Sağkalım süresi aralıklarla (ör. 0–6 ay, 6–12 ay) gruplandığında ya da çok sayıda vaka olduğunda, her aralıktaki olay oranını ve birikimli sağkalımı görmek için.</p><p><b>Okuma:</b> "Aralık sonunda birikimli sağkalım" Kaplan-Meier eğrisinin aralıklı karşılığıdır; tehlike oranı o aralıkta birim zamandaki olay hızıdır.</p>',
  fields: [{ key: 'time', label: 'Süre değişkeni', multi: false, min: 1, numeric: true }, { key: 'status', label: 'Durum (olay) değişkeni', multi: false, min: 1, numeric: true }, { key: 'g', label: 'Faktör (isteğe bağlı)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'ev', label: 'Olayı gösteren kod', type: 'text', def: '1' }, { key: 'w', label: 'Aralık genişliği', type: 'text', def: '' }, { key: 'max', label: 'Üst sınır (boş = en büyük süre)', type: 'text', def: '' }],
  run(sp) {
    const P = survPrep(sp); if (!P) return []; if (!P.t.length) return [{ t: 'note', text: 'Geçerli süre verisi yok.' }];
    const G = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null, mx = Math.max(...P.t), w = parseNum(sp.o.w, null) || (CH && Math.max(1, +(mx / 8).toPrecision(1))), top = parseNum(sp.o.max, mx);
    const groups = G ? groupRows(G, P.rows.filter(r => !DS.isMiss(G.v, G.col[r]))) : [{ label: null, rows: P.rows }], idx = new Map(P.rows.map((r, i) => [r, i])), out = [], med = [];
    groups.forEach(gr => {
      const t = gr.rows.map(r => P.t[idx.get(r)]), e = gr.rows.map(r => P.e[idx.get(r)]), L = ST.lifeTable(t, e, w, top);
      out.push({ t: 'table', title: 'Yaşam Tablosu' + (gr.label ? ' — ' + DS.title(G.v) + ' = ' + gr.label : ''), head: [['Aralık başı', 'Girenler', 'Çekilenler', 'Riske maruz', 'Olay', 'Olay oranı', 'Sağkalım oranı', 'Birikimli sağkalım', 'SH', 'Olasılık yoğunluğu', 'Tehlike oranı']],
        rows: L.rows.map(x => [cell(fmtN(x.a, 2), 'rh'), x.entering, x.w, fmtN(x.exp, 1), x.d, fmtN(x.q, 2), fmtN(x.p, 2), fmtN(x.S, 2), fmtN(x.se, 2), fmtN(x.dens, 3), fmtN(x.hz, 3)]), rh: 1, foot: [DL`Aralık genişliği ${fmtN(w, 2)}. Riske maruz = girenler − çekilenler / 2.`] });
      med.push([gr.label || 'Genel', L.median]);
    });
    out.push({ t: 'table', title: 'Medyan Sağkalım Süresi', head: [['', 'Medyan']], rows: med.map(([l, m]) => [cell(l, 'rh'), m === null ? '> son aralık' : fmtN(m, 2)]), rh: 1 });
    out.push({ t: 'apa', text: DL`${titleL(P.T.v)} süresi için aralık genişliği ${apaN(w)} olan aktüeryal yaşam tablosu oluşturulmuştur. ` + med.map(([l, m]) => DL`${G ? CH.esc(l) + ' grubunda ' : ''}medyan sağkalım süresi ${m === null ? 'gözlem süresi içinde ulaşılmamıştır' : apaN(m)}`).join('; ') + '.' });
    return out;
  }
};

/* ---------- ICC ---------- */
const ICC_OPTS = [{ key: 'iccM', label: 'Model', type: 'select', def: 'mixed', choices: [['mixed', 'İki yönlü karma'], ['random', 'İki yönlü rastgele'], ['oneway', 'Tek yönlü rastgele']] }, { key: 'iccT', label: 'Tür', type: 'select', def: 'consistency', choices: [['consistency', 'Tutarlılık'], ['absolute', 'Mutlak uyum']] }, { key: 'iccV', label: 'Test değeri', type: 'text', def: '0' }];
function iccBlocks(its, o) {
  const rows = rowsOk(its); if (rows.length < 3) return [{ t: 'note', text: 'ICC için en az 3 tam vaka gerekir.' }];
  const M = rows.map(r => its.map(it => it.col[r])), m = o.iccM || 'mixed', ty = m === 'oneway' ? 'consistency' : o.iccT || 'consistency', R = ST.icc(M, m, ty, .05, parseNum(o.iccV, 0));
  const row = (l, x) => [cell(l, 'rh'), fmtN(x.v), fmtN(x.ci[0]), fmtN(x.ci[1]), fmtN(x.F), x.df1, x.df2, cell(fmtP(x.p), x.p < .05 ? 'sig' : '')];
  const ad = { mixed: 'İki yönlü karma etkiler modeli', random: 'İki yönlü rastgele etkiler modeli', oneway: 'Tek yönlü rastgele etkiler modeli' }[m], ta = ty === 'absolute' ? 'mutlak uyum' : 'tutarlılık';
  const yor = v => v < .5 ? 'zayıf' : v < .75 ? 'orta' : v < .9 ? 'iyi' : 'mükemmel';
  return [{ t: 'table', title: 'Sınıf İçi Korelasyon Katsayısı', head: [['', 'ICC', '%95 GA alt', '%95 GA üst', 'F', 'sd1', 'sd2', 'p']], rows: [row('Tek ölçüm', R.single), row('Ortalama ölçüm', R.avg)], rh: 1, foot: [DL`${ad}; ${ta} tanımı. N = ${R.n}, ${R.k} ölçüm/değerlendirici.${m === 'mixed' ? ' Karma modelde kişi etkisi rastgele, ölçüm etkisi sabittir.' : ''}`] },
    { t: 'apa', text: DL`${its.length} ölçüm arasındaki uyum sınıf içi korelasyon katsayısı ile incelenmiştir (${ad.toLocaleLowerCase('tr')}, ${ta}). Tek ölçüm için ICC = ${apaR(R.single.v)} (%95 GA [${apaR(R.single.ci[0])}, ${apaR(R.single.ci[1])}]), ortalama ölçüm için ICC = ${apaR(R.avg.v)} (%95 GA [${apaR(R.avg.ci[0])}, ${apaR(R.avg.ci[1])}]), <i>F</i>(${R.single.df1}, ${R.single.df2}) = ${apaN(R.single.F)}, ${apaP(R.single.p)}. Koo ve Li (2016) ölçütlerine göre tek ölçüm güvenirliği ${yor(R.single.v)} düzeydedir.` }];
}
AN.icc = {
  title: 'Sınıf İçi Korelasyon (ICC)', group: G7.sc, icon: 'ρ', keys: 'icc sınıf içi korelasyon intraclass değerlendiriciler arası uyum güvenirlik test tekrar test',
  help: '<p><b>Ne zaman?</b> Birden çok değerlendiricinin (ya da aynı ölçümün tekrarlarının) sürekli puanlarda ne kadar uyumlu olduğunu görmek için: gözlemciler arası güvenirlik, test-tekrar test.</p><p><b>Model seçimi:</b> Değerlendiriciler daha geniş bir havuzdan seçildiyse <i>iki yönlü rastgele</i>, yalnız bu değerlendiriciler ilgileniyorsa <i>iki yönlü karma</i>. Puanların birebir aynı olması gerekiyorsa <i>mutlak uyum</i>, sıralamanın tutması yetiyorsa <i>tutarlılık</i>.</p><p><b>Okuma (Koo ve Li, 2016):</b> < .50 zayıf, .50–.75 orta, .75–.90 iyi, > .90 mükemmel.</p>',
  fields: [{ key: 'items', label: 'Ölçümler / değerlendiriciler (en az 2)', multi: true, min: 2, numeric: true }],
  opts: ICC_OPTS,
  run(sp) { const its = sp.f.items.map(DS.get).filter(Boolean); return its.length < 2 ? [] : iccBlocks(its, sp.o); }
};

/* ---------- iki iç faktörlü tekrarlı ölçüm ---------- */
AN.rm2 = {
  title: 'Tekrarlı Ölçümler (iki iç faktör)', group: G7.glm, icon: 'A×B', keys: 'tekrarlı ölçümler iki faktör içi denek within subjects 2x3 karma desen etkileşim greenhouse geisser huynh feldt mauchly',
  help: '<p><b>Ne zaman?</b> Aynı kişiler iki iç faktörün her birleşiminde ölçüldüğünde (ör. 2 koşul × 3 zaman).</p><p><b>Sıra önemli:</b> Ölçümleri A faktörünün her düzeyi içinde B düzeyleri gelecek biçimde girin: A1B1, A1B2, A1B3, A2B1, A2B2, A2B3.</p><p><b>Küresellik:</b> Mauchly p < .05 ise Greenhouse-Geisser düzeltilmiş satırı raporlayın.</p>',
  fields: [{ key: 'ws', label: 'Ölçümler (A1B1, A1B2, … sırasıyla)', multi: true, min: 4, numeric: true }],
  opts: [{ key: 'an', label: 'A faktörünün adı', type: 'text', def: 'A' }, { key: 'al', label: 'A düzey sayısı', type: 'text', def: '2' }, { key: 'bn', label: 'B faktörünün adı', type: 'text', def: 'B' }, { key: 'desc', label: 'Betimsel istatistikler', def: true }, { key: 'plot', label: 'Profil grafiği', def: true }],
  run(sp) {
    const o = sp.o, its = sp.f.ws.map(DS.get).filter(Boolean), a = Math.round(parseNum(o.al, 2)), K = its.length;
    if (a < 2 || K % a || K / a < 2) return [{ t: 'note', text: DL`${K} ölçüm ${a} düzeyli A faktörüne eşit bölünemiyor. A ve B en az ikişer düzeyli olmalı (ör. 2 × 3 = 6 ölçüm).` }];
    const b = K / a, rows = rowsOk(its); if (rows.length < 3) return [{ t: 'note', text: 'En az 3 tam vaka gerekir.' }];
    const Y = rows.map(r => its.map(it => it.col[r])), E = ST.rm2(Y, a, b), An = String(o.an || 'A'), Bn = String(o.bn || 'B'), nm = { A: An, B: Bn, 'A×B': An + ' × ' + Bn }, out = [];
    out.push({ t: 'table', title: 'İç Denek Faktörleri', head: [[An, Bn, 'Bağımlı değişken']], rows: its.map((it, i) => [cell(String(Math.floor(i / b) + 1), 'rh'), String(i % b + 1), it.v.name]), rh: 1 });
    if (o.desc) out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [['', 'Ortalama', 'Std. sapma', 'N']], rows: its.map((it, i) => { const d = ST.describe(Y.map(r => r[i])); return [cell(DS.title(it.v), 'rh'), fmtN(d.mean), fmtN(d.sd), d.n]; }), rh: 1 });
    const mau = E.filter(e => e.df > 1).map(e => [cell(nm[e.ad], 'rh'), fmtN(e.mau ? e.mau.W : NaN), fmtN(e.mau ? e.mau.chi : NaN), e.mau ? e.mau.df : '', cell(e.mau ? fmtP(e.mau.p) : '', e.mau && e.mau.p < .05 ? 'lb' : ''), fmtN(e.gg), fmtN(e.hf), fmtN(e.lb)]);
    if (mau.length) out.push({ t: 'table', title: 'Mauchly Küresellik Testi', head: [['İç denek etkisi', 'Mauchly W', 'Yaklaşık χ²', 'sd', 'p', 'Greenhouse-Geisser ε', 'Huynh-Feldt ε', 'Alt sınır ε']], rows: mau, rh: 1, foot: ['İki düzeyli etkilerde küresellik sorunu yoktur (ε = 1).'] });
    const tr = [], sep = [];
    E.forEach(e => { if (tr.length) sep.push(tr.length); [['Küresellik varsayıldı', 'sph'], ['Greenhouse-Geisser', 'gg'], ['Huynh-Feldt', 'hf'], ['Alt sınır', 'lb']].forEach(([l, k], i) => { const c = e.kos[k]; tr.push([cell(i ? '' : nm[e.ad], 'rh'), cell(l, 'rh2'), fmtN(e.SS), fmtN(c.df, 3), fmtN(e.SS / c.df), fmtN(e.F), cell(fmtP(c.p), c.p < .05 ? 'sig' : ''), i ? '' : fmtN(e.eta)]); });
      [['Küresellik varsayıldı', 'sph'], ['Greenhouse-Geisser', 'gg'], ['Huynh-Feldt', 'hf'], ['Alt sınır', 'lb']].forEach(([l, k], i) => { const c = e.kos[k]; tr.push([cell(i ? '' : 'Hata (' + nm[e.ad] + ')', 'rh'), cell(l, 'rh2'), fmtN(e.SSe), fmtN(c.dfe, 3), fmtN(e.SSe / c.dfe), '', '', '']); }); });
    out.push({ t: 'table', title: 'İç Denek Etkilerinin Testleri', head: [['Kaynak', '', 'Tip III KT', 'sd', 'Kareler ort.', 'F', 'p', 'Kısmi η²']], rows: tr, rh: 2, sep });
    if (o.plot) { const ms = [...Array(a).keys()].map(i => [...Array(b).keys()].map(j => ST.mean(Y.map(r => r[i * b + j])))); out.push({ t: 'chart', title: 'Profil grafiği', svg: CH.lines([...Array(b).keys()].map(j => Bn + ' ' + (j + 1)), ms.map((v, i) => ({ name: An + ' ' + (i + 1), values: v })), Bn, 'Tahmini marjinal ortalama', An) }); }
    const use = e => e.df > 1 && e.mau && e.mau.p < .05 ? e.kos.gg : e.kos.sph;
    out.push({ t: 'apa', text: DL`${An} (${a} düzey) ve ${Bn} (${b} düzey) iç denek faktörlerinin etkileri iki faktörlü tekrarlı ölçümler ANOVA ile incelenmiştir (<i>N</i> = ${rows.length}). ` + E.map(e => { const c = use(e); return `${nm[e.ad]} ${e.ad === 'A×B' ? 'etkileşimi' : 'ana etkisi'} ${c.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${apaN(c.df, c.df % 1 ? 2 : 0)}, ${apaN(c.dfe, c.dfe % 1 ? 2 : 0)}) = ${apaN(e.F)}, ${apaP(c.p)}, η<sub>p</sub>² = ${apaR(e.eta)}${c !== e.kos.sph ? ' (Greenhouse-Geisser düzeltmesi)' : ''}`; }).join('; ') + '.' });
    return out;
  }
};

/* ---------- bootstrap ---------- */
AN.boot = {
  title: 'Bootstrap Güven Aralıkları', group: G7.bs, icon: '↻', keys: 'bootstrap yeniden örnekleme güven aralığı bca yüzdelik resampling',
  help: '<p><b>Ne zaman?</b> Dağılım varsayımlarına güvenilemediğinde ya da örneklem küçük olduğunda istatistiğin (ortalama, medyan, fark, korelasyon, regresyon katsayısı) güven aralığını veriden yeniden örnekleyerek kestirmek için.</p><p><b>Okuma:</b> %95 GA sıfırı (fark/korelasyon/katsayı için) içermiyorsa etki .05 düzeyinde anlamlıdır. BCa aralığı yanlılığı ve çarpıklığı düzelttiği için tercih edilir.</p><p><b>Tekrarlanabilirlik:</b> Rastgele tohum sabittir (2000000); aynı veri aynı sonucu verir.</p>',
  fields: [{ key: 'y', label: 'Değişken (Y)', multi: false, min: 1, numeric: true }, { key: 'x', label: 'Grup ya da X / yordayıcılar', multi: true, min: 0, opt: true }],
  opts: [{ key: 'stat', label: 'İstatistik', type: 'select', def: 'mean', choices: [['mean', 'Ortalama, medyan, standart sapma (Y)'], ['diff', 'İki grubun ortalama farkı (X = grup)'], ['corr', 'Pearson korelasyonu (Y ile X)'], ['reg', 'Regresyon katsayıları (Y ← X)']] }, { key: 'B', label: 'Örneklem sayısı', type: 'select', def: '1000', choices: [['1000', '1000'], ['2000', '2000'], ['5000', '5000']] }, { key: 'g1', label: 'Grup 1 kodu (fark için, isteğe bağlı)', type: 'text', def: '' }, { key: 'g2', label: 'Grup 2 kodu', type: 'text', def: '' }],
  run(sp) {
    const o = sp.o, Y = DS.get(sp.f.y[0]), X = (sp.f.x || []).map(DS.get).filter(Boolean), B = +o.B || 1000; if (!Y) return [];
    let lab = [], stat, n, info = '';
    if (o.stat === 'mean') { const v = allRows().filter(r => validNum(Y, r)).map(r => Y.col[r]); n = v.length; lab = ['Ortalama', 'Medyan', 'Standart sapma']; stat = idx => { const s = idx.map(i => v[i]); const so = Array.from(ST.sortNum(s)); return [ST.mean(s), ST.median(so), Math.sqrt(ST.variance(s))]; }; info = DS.title(Y.v); }
    else if (o.stat === 'diff') { if (!X[0]) return [{ t: 'note', text: 'Grup değişkenini X alanına ekleyin.' }]; const G = X[0], tg = twoGroups(G, o); if (tg.err) return [{ t: 'note', text: tg.err }]; const rows = allRows().filter(r => validNum(Y, r) && (G.col[r] === tg.a || G.col[r] === tg.b)); n = rows.length; const y = rows.map(r => Y.col[r]), g = rows.map(r => G.col[r] === tg.a);
      lab = [DL`Ortalama farkı (${tg.la} − ${tg.lb})`]; stat = idx => { let s1 = 0, n1 = 0, s2 = 0, n2 = 0; idx.forEach(i => { if (g[i]) { s1 += y[i]; n1++; } else { s2 += y[i]; n2++; } }); return n1 && n2 ? s1 / n1 - s2 / n2 : NaN; }; info = `${DS.title(Y.v)} · ${DS.title(G.v)}`; }
    else if (o.stat === 'corr') { if (!X.length) return [{ t: 'note', text: 'X alanına en az bir sayısal değişken ekleyin.' }]; const rows = rowsOk([Y, ...X]); n = rows.length; lab = X.map(x => `r(${Y.v.name}, ${x.v.name})`); const y = rows.map(r => Y.col[r]), xs = X.map(x => rows.map(r => x.col[r])); stat = idx => xs.map(x => ST.pearson(idx.map(i => y[i]), idx.map(i => x[i])).r); info = DS.title(Y.v); }
    else { if (!X.length) return [{ t: 'note', text: 'X alanına yordayıcıları ekleyin.' }]; const rows = rowsOk([Y, ...X]); n = rows.length; const y = rows.map(r => Y.col[r]), xs = rows.map(r => X.map(x => x.col[r])), nm = X.map(x => x.v.name); lab = ['(Sabit)', ...nm]; stat = idx => { const m = ST.linreg(idx.map(i => y[i]), idx.map(i => xs[i]), nm); return m ? m.coefs.map(c => c.b) : lab.map(() => NaN); }; info = DS.title(Y.v); }
    if (n < 5) return [{ t: 'note', text: 'Bootstrap için en az 5 geçerli vaka gerekir.' }];
    const R = ST.bootstrap(n, stat, B, 2000000, n <= 1500);
    const out = [{ t: 'table', title: 'Bootstrap Sonuçları — ' + info, head: [['', { v: '', cs: 1 }, { v: 'Bootstrapᵃ', cs: 5, cls: 'grp' }], ['', 'İstatistik', 'Yanlılık', 'Std. hata', '%95 GA alt (yüzdelik)', '%95 GA üst', 'BCa %95 GA']], rows: R.map((r, i) => [cell(lab[i], 'rh'), fmtN(r.t), fmtN(r.bias), fmtN(r.se), fmtN(r.lo), fmtN(r.hi), r.bca ? fmtCI(r.bca[0], r.bca[1]) : '—']), rh: 1, foot: [DL`a. ${B} bootstrap örneklemi (geçerli ${R[0].B}), N = ${n}, tohum 2000000.${n > 1500 ? ' BCa için jackknife n > 1500 olduğundan atlandı.' : ''}`] }];
    out.push({ t: 'apa', text: R.map((r, i) => { const ci = r.bca || [r.lo, r.hi], zero = o.stat !== 'mean' && (ci[0] > 0 || ci[1] < 0); return DL`${CH.esc(lab[i])} için ${B} örneklemli bootstrap ${r.bca ? 'BCa' : 'yüzdelik'} %95 güven aralığı [${apaN(ci[0], 3)}, ${apaN(ci[1], 3)}] bulunmuştur (gözlenen değer ${apaN(r.t, 3)})${o.stat !== 'mean' ? DL`; aralık sıfırı ${zero ? 'içermediğinden etki anlamlıdır' : 'içerdiğinden etki anlamlı değildir'}` : ''}.`; }).join(' ') });
    return out;
  }
};

/* ---------- parametrik olmayan ek testler ---------- */
const npGroups = (sp, need) => { const Y = DS.get(sp.f.vars[0]), G = DS.get(sp.f.g[0]); if (!Y || !G) return null; const rows = allRows().filter(r => validNum(Y, r) && !DS.isMiss(G.v, G.col[r])); return { Y, G, grs: groupRows(G, rows).filter(x => x.rows.length), rows }; };
AN.medtest = {
  title: 'Medyan Testi (k bağımsız örneklem)', group: G7.np, icon: 'M̃', keys: 'medyan testi median test bağımsız gruplar k örneklem',
  help: '<p><b>Ne zaman?</b> İki ya da daha fazla bağımsız grubun aynı medyana sahip popülasyonlardan gelip gelmediğini test etmek için. Kruskal-Wallis\'ten daha kaba ama aykırı değerlere dayanıklıdır.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }], opts: [],
  run(sp) {
    const out = [], apa = []; sp.f.vars.forEach(v => { const X = npGroups({ f: { vars: [v], g: sp.f.g } }); if (!X || X.grs.length < 2) return; const R = ST.medianTest(X.grs.map(g => g.rows.map(r => X.Y.col[r])));
      out.push({ t: 'table', title: 'Frekanslar — ' + DS.title(X.Y.v), head: [['', ...X.grs.map(g => g.label)]], rows: [[cell('> Medyan', 'rh'), ...R.up], [cell('≤ Medyan', 'rh'), ...R.dn]], rh: 1 });
      const tr = [[cell('N', 'rh'), R.N], [cell('Medyan', 'rh'), fmtN(R.med)], [cell('Ki-kare', 'rh'), fmtN(R.chi)], [cell('sd', 'rh'), R.df], [cell('Asimp. p', 'rh'), cell(fmtP(R.p), R.p < .05 ? 'sig' : '')]];
      if (R.yates !== null) tr.push([cell('Yates düzeltmeli ki-kare', 'rh'), fmtN(R.yates)], [cell('Yates p', 'rh'), fmtP(R.pYates)], [cell('Fisher kesin p', 'rh'), fmtP(R.fisher)]);
      out.push({ t: 'table', title: 'Test İstatistikleri — ' + DS.title(X.Y.v), head: [['', DS.title(X.Y.v)]], rows: tr, rh: 1 });
      const pp = R.yates !== null ? R.pYates : R.p; apa.push(DL`${titleL(X.Y.v)} medyanlarının ${titleL(X.G.v)} gruplarına göre farklılaşıp farklılaşmadığı medyan testiyle incelenmiştir (genel medyan = ${apaN(R.med)}). Gruplar arasında ${pp < .05 ? 'anlamlı bir fark bulunmuştur' : 'anlamlı bir fark bulunmamıştır'}, χ²(${R.df}, <i>N</i> = ${R.N}) = ${apaN(R.yates !== null ? R.yates : R.chi)}, ${apaP(pp)}.`); });
    if (apa.length) out.push({ t: 'apa', text: apa.join('<br><br>') }); return out;
  }
};
AN.sign = {
  title: 'İşaret Testi (2 ilişkili ölçüm)', group: G7.np, icon: '±', keys: 'işaret testi sign test eşleştirilmiş ilişkili iki ölçüm',
  help: '<p><b>Ne zaman?</b> Aynı kişilerin iki ölçümü arasında artış/azalış yönünü test etmek için; Wilcoxon\'dan daha az varsayım ister (yalnız farkın işaretine bakar). n ≤ 25 için kesin binom olasılığı verilir.</p>',
  fields: [{ key: 'a', label: '1. ölçüm', multi: true, min: 1, numeric: true }, { key: 'b', label: '2. ölçüm', multi: true, min: 1, numeric: true }], opts: [],
  run(sp) {
    const A = sp.f.a.map(DS.get).filter(Boolean), Bv = sp.f.b.map(DS.get).filter(Boolean), K = Math.min(A.length, Bv.length); if (!K) return [];
    const fr = [], ts = [], apa = [];
    for (let i = 0; i < K; i++) { const rows = rowsOk([A[i], Bv[i]]), R = ST.signTest(rows.map(r => A[i].col[r]), rows.map(r => Bv[i].col[r])), nm = `${Bv[i].v.name} – ${A[i].v.name}`;
      fr.push([cell(nm, 'rh'), cell('Negatif farklar', 'rh2'), R.neg], [cell('', 'rh'), cell('Pozitif farklar', 'rh2'), R.pos], [cell('', 'rh'), cell('Eşitlikler', 'rh2'), R.tie], [cell('', 'rh'), cell('Toplam', 'rh2'), R.n + R.tie]);
      ts.push([cell(nm, 'rh'), R.z === null ? '' : fmtN(R.z), cell(fmtP(R.p), R.p < .05 ? 'sig' : ''), R.pEx === null ? 'normal yaklaşım' : 'kesin binom']);
      apa.push(DL`${titleL(A[i].v)} ve ${titleL(Bv[i].v)} ölçümleri işaret testiyle karşılaştırılmıştır: ${R.pos} kişide artış, ${R.neg} kişide azalış, ${R.tie} kişide eşitlik görülmüştür. Fark ${R.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}${R.z === null ? '' : `, <i>z</i> = ${apaN(R.z)}`}, ${apaP(R.p)}${R.pEx === null ? '' : ' (kesin binom)'}.`); }
    return [{ t: 'table', title: 'Frekanslar', head: [['', '', 'N']], rows: fr, rh: 2 }, { t: 'table', title: 'Test İstatistikleri', head: [['', 'Z', 'p (2-yönlü)', 'Yöntem']], rows: ts, rh: 1 }, { t: 'apa', text: apa.join(' ') }];
  }
};
AN.jt = {
  title: 'Jonckheere-Terpstra', group: G7.np, icon: 'J', keys: 'jonckheere terpstra sıralı alternatif trend k bağımsız grup doz',
  help: '<p><b>Ne zaman?</b> Bağımsız gruplar doğal bir sırada (ör. doz düzeyi, sınıf) olduğunda ve değerlerin bu sırayla arttığını/azaldığını test etmek istediğinizde. Kruskal-Wallis\'ten daha güçlüdür çünkü sıralı alternatifi kullanır.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni (sıralı)', multi: false, min: 1 }], opts: [],
  run(sp) {
    const rows = [], apa = []; let G;
    sp.f.vars.forEach(v => { const X = npGroups({ f: { vars: [v], g: sp.f.g } }); if (!X || X.grs.length < 2) return; G = X.G; const R = ST.jonckheere(X.grs.map(g => g.rows.map(r => X.Y.col[r])));
      rows.push([cell(DS.title(X.Y.v), 'rh'), X.grs.length, R.N, fmtN(R.J, 1), fmtN(R.EJ, 1), fmtN(R.sd), fmtN(R.z), cell(fmtP(R.p), R.p < .05 ? 'sig' : '')]);
      apa.push(DL`${titleL(X.Y.v)} puanlarının ${titleL(X.G.v)} düzeyleri boyunca sıralı bir eğilim gösterip göstermediği Jonckheere-Terpstra testiyle incelenmiştir. ${R.p < .05 ? DL`Anlamlı bir ${R.z > 0 ? 'artış' : 'azalış'} eğilimi bulunmuştur` : 'Anlamlı bir eğilim bulunmamıştır'}, <i>J</i> = ${apaN(R.J, 1)}, <i>z</i> = ${apaN(R.z)}, ${apaP(R.p)}.`); });
    return rows.length ? [{ t: 'table', title: 'Jonckheere-Terpstra Testi', head: [['', 'Grup sayısı', 'N', 'Gözlenen J', 'Ortalama J', 'J std. sapma', 'Std. J', 'Asimp. p (2-yönlü)']], rows, rh: 1, foot: ['Gruplar ' + (G ? DS.title(G.v) : '') + ' kodlarının artan sırasıyla alınmıştır; eşitlikler için düzeltilmiş varyans.'] }, { t: 'apa', text: apa.join('<br><br>') }] : [];
  }
};
const twoInd = sp => { const X = npGroups(sp); if (!X) return null; const tg = twoGroups(X.G, sp.o); if (tg.err) return { err: tg.err }; const a = X.rows.filter(r => X.G.col[r] === tg.a).map(r => X.Y.col[r]), b = X.rows.filter(r => X.G.col[r] === tg.b).map(r => X.Y.col[r]); return { ...X, tg, a, b }; };
AN.ks2 = {
  title: 'İki Örneklem Kolmogorov-Smirnov', group: G7.np, icon: 'D', keys: 'kolmogorov smirnov iki örneklem dağılım farkı bağımsız',
  help: '<p><b>Ne zaman?</b> İki bağımsız grubun yalnız konumunda değil, dağılımlarının biçiminde (yayılım, çarpıklık) de fark olup olmadığını test etmek için.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }],
  opts: [{ g: 'Grupları tanımla (isteğe bağlı)' }, { key: 'g1', label: 'Grup 1', type: 'text', def: '' }, { key: 'g2', label: 'Grup 2', type: 'text', def: '' }],
  run(sp) {
    const rows = [], apa = []; let note = null;
    sp.f.vars.forEach(v => { const X = twoInd({ f: { vars: [v], g: sp.f.g }, o: sp.o }); if (!X) return; if (X.err) { note = X.err; return; } const R = ST.ks2(X.a, X.b);
      rows.push([cell(DS.title(X.Y.v), 'rh'), `${R.n1} / ${R.n2}`, fmtN(R.D), fmtN(R.dPos), fmtN(R.dNeg), fmtN(R.Z), cell(fmtP(R.p), R.p < .05 ? 'sig' : '')]);
      apa.push(DL`${titleL(X.Y.v)} dağılımının ${CH.esc(X.tg.la)} ve ${CH.esc(X.tg.lb)} gruplarında farklılaşıp farklılaşmadığı iki örneklem Kolmogorov-Smirnov testiyle incelenmiştir. Dağılımlar arasında ${R.p < .05 ? 'anlamlı bir fark bulunmuştur' : 'anlamlı bir fark bulunmamıştır'}, <i>D</i> = ${apaR(R.D)}, <i>Z</i> = ${apaN(R.Z)}, ${apaP(R.p)}.`); });
    if (note) return [{ t: 'note', text: note }];
    return rows.length ? [{ t: 'table', title: 'İki Örneklem Kolmogorov-Smirnov Testi', head: [['', 'n₁ / n₂', 'En uç fark (mutlak)', 'Pozitif', 'Negatif', 'Kolmogorov-Smirnov Z', 'Asimp. p (2-yönlü)']], rows, rh: 1 }, { t: 'apa', text: apa.join('<br><br>') }] : [];
  }
};
AN.moses = {
  title: 'Moses Aşırı Tepkiler', group: G7.np, icon: '⟷', keys: 'moses aşırı tepkiler extreme reactions kontrol grubu yayılım',
  help: '<p><b>Ne zaman?</b> Deney koşulunun bazı kişileri bir yönde, bazılarını öbür yönde etkilediği (aşırı tepki) durumlarda; kontrol grubunun yayılımı (span) ile karşılaştırma yapar. Grup 1 kontrol grubudur.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }],
  opts: [{ g: 'Grupları tanımla (Grup 1 = kontrol)' }, { key: 'g1', label: 'Grup 1 (kontrol)', type: 'text', def: '' }, { key: 'g2', label: 'Grup 2 (deney)', type: 'text', def: '' }, { key: 'trim', label: 'Her uçtan atılacak oran', type: 'text', def: '0.05' }],
  run(sp) {
    const rows = [], apa = []; let note = null;
    sp.f.vars.forEach(v => { const X = twoInd({ f: { vars: [v], g: sp.f.g }, o: sp.o }); if (!X) return; if (X.err) { note = X.err; return; } const R = ST.moses(X.a, X.b, parseNum(sp.o.trim, .05));
      rows.push([cell(DS.title(X.Y.v), 'rh'), cell('Gözlenen kontrol yayılımı', 'rh2'), R.span, cell(fmtP(R.p), R.p < .05 ? 'sig' : '')], [cell('', 'rh'), cell('Kırpılmış kontrol yayılımı', 'rh2'), R.tspan, fmtP(R.pT)], [cell('', 'rh'), cell('Her uçtan atılan aykırı', 'rh2'), R.h, '']);
      apa.push(DL`${titleL(X.Y.v)} için Moses aşırı tepkiler testinde kontrol grubu (${CH.esc(X.tg.la)}) yayılımı ${R.span} bulunmuştur, ${apaP(R.p)} (tek yönlü); kırpılmış yayılım ${R.tspan}, ${apaP(R.pT)}.`); });
    if (note) return [{ t: 'note', text: note }];
    return rows.length ? [{ t: 'table', title: 'Moses Testi', head: [['', '', 'Değer', 'Kesin p (1-yönlü)']], rows, rh: 2 }, { t: 'apa', text: apa.join('<br><br>') }] : [];
  }
};

/* ---------- mevsimsel ayrıştırma ---------- */
AN.seasdec = {
  title: 'Mevsimsel Ayrıştırma', group: G7.fc, icon: '∿', keys: 'mevsimsel ayrıştırma seasonal decomposition mevsim faktörü düzeltilmiş seri trend',
  help: '<p><b>Ne zaman?</b> Aylık/çeyreklik serilerde mevsim etkisini ayırmak ve mevsimsellikten arındırılmış seriyi görmek için (SPSS SEASON).</p><p><b>Model:</b> Mevsim dalgası serinin düzeyiyle büyüyorsa çarpımsal, sabit genlikliyse toplamsal.</p>',
  fields: [{ key: 'v', label: 'Seri', multi: false, min: 1, numeric: true }],
  opts: [{ key: 'p', label: 'Dönem (ör. 12 aylık, 4 çeyreklik)', type: 'text', def: '12' }, { key: 'model', label: 'Model', type: 'select', def: 'mul', choices: [['mul', 'Çarpımsal'], ['add', 'Toplamsal']] }, { key: 'ep', label: 'Uç noktaları 0,5 ağırlıkla', def: true }],
  actions: [{ label: 'Bileşenleri yeni değişken olarak kaydet (ERR, SAS, SAF, STC)', fn: sp => { const V = DS.get(sp.f.v[0]); if (!V) return; const y = tsVals(V); if (!y) return APP.toast('Seride eksik değer var.'); const p = Math.round(parseNum(sp.o.p, 12)), R = ST.seasonal(y, p, sp.o.model !== 'add', sp.o.ep); [['ERR', 'Hata bileşeni', R.err], ['SAS', 'Mevsimsellikten arındırılmış seri', R.sas], ['SAF', 'Mevsim faktörü', R.saf], ['STC', 'Düzeltilmiş trend-döngü', R.stc]].forEach(([k, l, arr]) => APP.addVar({ name: uniqueName(k + '_' + V.v.name), label: l + ': ' + DS.title(V.v), type: 'numeric', decimals: 3, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, arr)); APP.toast('4 bileşen değişkeni eklendi.'); } }],
  run(sp) {
    const V = DS.get(sp.f.v[0]); if (!V) return []; const y = tsVals(V); if (!y) return [{ t: 'note', text: 'Seride eksik değer olmamalı.' }];
    const p = Math.round(parseNum(sp.o.p, 12)); if (p < 2 || y.length < 2 * p) return [{ t: 'note', text: DL`Dönem ${p} için en az ${2 * p} gözlem gerekir.` }];
    const carp = sp.o.model !== 'add'; if (carp && y.some(v => v <= 0)) return [{ t: 'note', text: 'Çarpımsal model pozitif değerler ister; toplamsal modeli seçin.' }];
    const R = ST.seasonal(y, p, carp, sp.o.ep);
    return [{ t: 'table', title: 'Mevsim Faktörleri — ' + DS.title(V.v), head: [['Dönem', carp ? 'Mevsim faktörü (%)' : 'Mevsim faktörü']], rows: R.factors.map((f, i) => [cell(String(i + 1), 'rh'), carp ? fmtN(100 * f, 1) : fmtN(f)]), rh: 1, foot: [DL`${carp ? 'Çarpımsal' : 'Toplamsal'} model, dönem ${p}, ${sp.o.ep ? 'uç noktalar 0,5 ağırlıklı' : 'eşit ağırlıklı'} hareketli ortalama.`] },
      { t: 'chart', title: 'Gözlenen ve mevsimsellikten arındırılmış seri', svg: CH.tsplot(y, R.sas, [], [], [], DS.title(V.v)) },
      { t: 'apa', text: DL`${titleL(V.v)} serisi (${y.length} gözlem) dönem ${p} ile ${carp ? 'çarpımsal' : 'toplamsal'} klasik mevsimsel ayrıştırmaya tabi tutulmuştur. En yüksek mevsim faktörü ${R.factors.indexOf(Math.max(...R.factors)) + 1}. dönemde (${carp ? '%' + (100 * Math.max(...R.factors)).toFixed(1) : apaN(Math.max(...R.factors))}), en düşük faktör ${R.factors.indexOf(Math.min(...R.factors)) + 1}. dönemde (${carp ? '%' + (100 * Math.min(...R.factors)).toFixed(1) : apaN(Math.min(...R.factors))}) görülmüştür.` }];
  }
};

/* =================== var olan analizlere eklenenler =================== */
/* ANOVA: LSD, Šidák, Scheffé, Dunnett (kontrol grubu seçimiyle) */
(() => { const ph = AN.anova.opts.find(x => x.key === 'ph'); ph.choices.splice(ph.choices.length - 1, 0, ['lsd', 'LSD'], ['sidak', 'Šidák'], ['scheffe', 'Scheffé'], ['dunnett', 'Dunnett (kontrol grubuna karşı)']);
  AN.anova.opts.splice(AN.anova.opts.indexOf(ph) + 1, 0, { key: 'ctrl', label: 'Dunnett kontrol grubu', type: 'select', def: 'last', choices: [['last', 'Son kategori'], ['first', 'İlk kategori']] });
  const run = AN.anova.run; AN.anova.run = function (sp) { ST._phCtrl = sp.o.ctrl || 'last'; try { return run.call(this, sp); } finally { ST._phCtrl = null; } };
  AN.anova.keys += ' lsd sidak scheffe dunnett kontrol'; })();

/* Regresyon: ileri / geri seçim */
(() => { const m = AN.linreg.opts.find(x => x.key === 'method'); m.choices.push(['forward', 'İleri seçim (forward)'], ['backward', 'Geri eleme (backward)']); AN.linreg.keys += ' ileri geri forward backward eleme'; })();

/* Çapraz tablo: katman + Kappa / risk / McNemar / CMH */
(() => { const C = AN.crosstab; C.fields.push({ key: 'layer', label: 'Katman (isteğe bağlı)', multi: false, min: 0, opt: true });
  const gi = C.opts.findIndex(x => x.g === 'Grafik'); C.opts.splice(gi, 0, { key: 'kappa', label: 'Cohen kappa (aynı kategoriler)', def: false }, { key: 'risk', label: 'Risk (odds oranı, göreli risk; 2×2)', def: false }, { key: 'mcn', label: 'McNemar (2×2, ilişkili)', def: false }, { key: 'cmh', label: 'Cochran ve Mantel-Haenszel (katmanlı 2×2)', def: false });
  C.keys += ' kappa uyum risk odds oranı göreli risk mantel haenszel cochran katman layer breslow day';
  const run = C.run; C.run = function (sp) {
    const L = sp.f.layer && sp.f.layer[0] ? DS.get(sp.f.layer[0]) : null, A = DS.get(sp.f.row[0]), B = DS.get(sp.f.col[0]); if (!A || !B) return run.call(this, sp);
    const o = sp.o, out = [];
    const build = rows => { const ra = DS.cats(A.v, A.col, rows), cb = DS.cats(B.v, B.col, rows), ri = new Map(ra.map((c, i) => [c.x, i])), ci = new Map(cb.map((c, i) => [c.x, i])), T = ra.map(() => cb.map(() => 0)); rows.forEach(r => T[ri.get(A.col[r])][ci.get(B.col[r])]++); return { ra, cb, T }; };
    const valid = r => !DS.isMiss(A.v, A.col[r]) && !DS.isMiss(B.v, B.col[r]);
    if (L) { const rows = allRows().filter(r => valid(r) && !DS.isMiss(L.v, L.col[r])); groupRows(L, rows).forEach(g => { const sub = Object.assign({}, sp, { f: Object.assign({}, sp.f, { layer: [] }) }); const save = DS.active; DS.setActive(save ? g.rows.map(i => save[i]) : g.rows); try { out.push({ t: 'split', text: `${DS.title(L.v)} = ${g.label}  (n = ${g.rows.length})` }, ...C.run(sub)); } finally { DS.setActive(save); } }); }
    else out.push(...run.call(this, sp));
    const rows = allRows().filter(valid), X = build(rows), is22 = X.ra.length === 2 && X.cb.length === 2;
    if (!L && o.kappa) { const same = X.ra.length === X.cb.length && X.ra.every((c, i) => c.x === X.cb[i].x); const K = same ? ST.kappa(X.T) : null; out.push(K ? { t: 'table', title: 'Simetrik Ölçüler — Uyum', head: [['', 'Değer', 'Asimp. std. hataᵃ', 'Yaklaşık Tᵇ', 'Yaklaşık p']], rows: [[cell('Uyum ölçüsü: Kappa', 'rh'), fmtN(K.k), fmtN(K.ase1), fmtN(K.z), cell(fmtP(K.p), K.p < .05 ? 'sig' : '')], [cell('Geçerli vaka sayısı', 'rh'), K.N, '', '', '']], rh: 1, foot: ['a. Sıfır hipotezi varsayılmadan.', 'b. Sıfır hipotezi altındaki asimptotik standart hata kullanılarak.'] } : { t: 'note', text: 'Kappa için satır ve sütun değişkeni aynı kategorilere sahip olmalı (kare tablo).' });
      if (K) out.push({ t: 'apa', text: DL`${titleL(A.v)} ile ${titleL(B.v)} arasındaki uyum Cohen kappa katsayısıyla incelenmiştir, κ = ${apaR(K.k)}, ${apaP(K.p)}. Landis ve Koch (1977) ölçütlerine göre bu değer ${K.k < .2 ? 'zayıf' : K.k < .4 ? 'düşük-orta' : K.k < .6 ? 'orta' : K.k < .8 ? 'iyi' : 'çok iyi'} düzeyde uyuma karşılık gelir.` }); }
    if (!L && o.risk) { if (!is22) out.push({ t: 'note', text: 'Risk tahmini yalnız 2×2 tablolar için hesaplanır.' }); else { const R = ST.risk(X.T), rr = []; if (R.or) rr.push([cell(DL`Odds oranı: ${DS.title(A.v)} (${X.ra[0].label} / ${X.ra[1].label})`, 'rh'), fmtN(R.or.v), fmtN(R.or.lo), fmtN(R.or.hi)]); [[R.rr1, X.cb[0]], [R.rr2, X.cb[1]]].forEach(([x, c]) => { if (x) rr.push([cell(DL`Kohort ${DS.title(B.v)} = ${c.label} için`, 'rh'), fmtN(x.v), fmtN(x.lo), fmtN(x.hi)]); }); rr.push([cell('Geçerli vaka sayısı', 'rh'), R.N, '', '']);
      out.push({ t: 'table', title: 'Risk Tahmini', head: [['', 'Değer', '%95 GA alt', '%95 GA üst']], rows: rr, rh: 1 }); if (R.or) out.push({ t: 'apa', text: DL`${CH.esc(X.ra[0].label)} grubunda ${titleL(B.v)} için "${CH.esc(X.cb[0].label)}" yanıtının odds değeri ${CH.esc(X.ra[1].label)} grubuna göre ${apaN(R.or.v)} kat bulunmuştur (OR = ${apaN(R.or.v)}, %95 GA [${apaN(R.or.lo)}, ${apaN(R.or.hi)}]).` }); } }
    if (!L && o.mcn) { if (!is22) out.push({ t: 'note', text: 'Çapraz tablodaki McNemar testi 2×2 tablo ister.' }); else { const b = X.T[0][1], c = X.T[1][0], n = b + c; let s = 0; for (let i = 0; i <= Math.min(b, c); i++) s += Math.exp(ST.lgamma(n + 1) - ST.lgamma(i + 1) - ST.lgamma(n - i + 1) - n * Math.LN2); const p = Math.min(1, 2 * s); out.push({ t: 'table', title: 'McNemar Testi', head: [['', 'Değer', 'Kesin p (2-yönlü)']], rows: [[cell('McNemar testi (binom)', 'rh'), n, cell(fmtP(p), p < .05 ? 'sig' : '')]], rh: 1, foot: ['Uyumsuz hücreler: ' + b + ' ve ' + c + '.'] }); } }
    if (L && o.cmh) { const lr = allRows().filter(r => valid(r) && !DS.isMiss(L.v, L.col[r])), all = build(lr); if (all.ra.length !== 2 || all.cb.length !== 2) out.push({ t: 'note', text: 'Cochran-Mantel-Haenszel istatistikleri katman başına 2×2 tablo ister.' });
      else { const tabs = groupRows(L, lr).map(g => { const t = [[0, 0], [0, 0]]; g.rows.forEach(r => t[A.col[r] === all.ra[0].x ? 0 : 1][B.col[r] === all.cb[0].x ? 0 : 1]++); return t; }), R = ST.cmh(tabs);
        if (R) out.push({ t: 'table', title: 'Odds Oranlarının Homojenlik Testleri', head: [['', 'Ki-kare', 'sd', 'Asimp. p']], rows: [[cell('Breslow-Day', 'rh'), fmtN(R.bd), R.dfBD, fmtP(R.pBD)], [cell('Tarone', 'rh'), fmtN(R.bdTar), R.dfBD, fmtP(R.pBDTar)]], rh: 1 },
          { t: 'table', title: 'Koşullu Bağımsızlık Testleri', head: [['', 'Ki-kare', 'sd', 'Asimp. p']], rows: [[cell('Cochran', 'rh'), fmtN(R.cochran), 1, cell(fmtP(R.pCochran), R.pCochran < .05 ? 'sig' : '')], [cell('Mantel-Haenszel', 'rh'), fmtN(R.mh), 1, cell(fmtP(R.pMH), R.pMH < .05 ? 'sig' : '')]], rh: 1, foot: ['Mantel-Haenszel süreklilik düzeltmelidir.'] },
          { t: 'table', title: 'Mantel-Haenszel Ortak Odds Oranı Tahmini', head: [['', 'Değer']], rows: [[cell('Tahmin', 'rh'), fmtN(R.or)], [cell('ln(tahmin)', 'rh'), fmtN(R.lnOr)], [cell('ln(tahmin) std. hatası', 'rh'), fmtN(R.seLn)], [cell('Asimp. p', 'rh'), fmtP(R.pOr)], [cell('%95 GA alt (ortak OR)', 'rh'), fmtN(R.lo)], [cell('%95 GA üst (ortak OR)', 'rh'), fmtN(R.hi)]], rh: 1 },
          { t: 'apa', text: DL`${titleL(L.v)} katmanları kontrol edildiğinde ${titleL(A.v)} ile ${titleL(B.v)} arasındaki ilişki ${R.pMH < .05 ? 'anlamlı kalmıştır' : 'anlamlı değildir'}, Mantel-Haenszel χ²(1) = ${apaN(R.mh)}, ${apaP(R.pMH)}; ortak odds oranı ${apaN(R.or)} (%95 GA [${apaN(R.lo)}, ${apaN(R.hi)}]). Odds oranlarının katmanlar arasında homojen olduğu ${R.pBD < .05 ? 'varsayımı reddedilmiştir' : 'varsayımı korunmuştur'} (Breslow-Day χ²(${R.dfBD}) = ${apaN(R.bd)}, ${apaP(R.pBD)}).` }); } }
    return out;
  }; })();

/* Güvenirlik: ICC seçeneği */
(() => { const R = AN.reliab; R.opts.push({ g: 'Sınıf içi korelasyon' }, { key: 'icc', label: 'ICC (sınıf içi korelasyon) hesapla', def: false }, ...ICC_OPTS); R.keys += ' icc sınıf içi korelasyon'; const run = R.run; R.run = function (sp) { const out = run.call(this, sp); if (sp.o.icc) { const its = sp.f.items.map(DS.get).filter(Boolean); if (its.length >= 2) out.push(...iccBlocks(its, sp.o)); } return out; }; })();

/* Cochran Q: tek değişkenle NaN yerine açıklama */
(() => { const run = AN.cochq.run; AN.cochq.run = function (sp) { return (sp.f.vars || []).length < 2 ? [{ t: 'note', text: 'Cochran Q için en az iki ikili ölçüm seçin.' }] : run.call(this, sp); }; })();

/* 2SLS: negatif R² açıklaması */
(() => { const run = AN.tsls.run; AN.tsls.run = function (sp) { const out = run.call(this, sp), ms = out.find(b => b.t === 'table' && /Model Özeti/.test(b.title)); if (ms && ms.rows[0] && parseFloat(ms.rows[0][1]) < 0) { ms.rows[0][0] = ''; out.splice(out.indexOf(ms) + 1, 0, { t: 'note', text: 'İki aşamalı EKK\'de R² yapısal denklemin artıklarından hesaplandığı için negatif çıkabilir; bu, modelin uyumu hakkında yorumlanmamalıdır. Araç değişkenin içsel değişkenle ilişkisi zayıfsa (zayıf araç) katsayılar güvenilmez olur.' }); } return out; }; })();

/* ---------- eksik APA cümleleri: tablolardan üretilir ---------- */
function apaEkle(aid, fn) { const d = AN[aid]; if (!d) return; const run = d.run; d.run = function (sp) { const out = run.call(this, sp); try { if (!out.some(b => b.t === 'apa') && out.some(b => b.t === 'table')) { const t = fn(out, sp); if (t) out.push({ t: 'apa', text: t }); } } catch (e) { /* APA üretilemedi: çıktı yine gösterilir */ } return out; }; }
const tabBul = (out, re) => out.find(b => b.t === 'table' && re.test(b.title));
const cv = c => c && typeof c === 'object' ? c.v : c;
apaEkle('means', (out, sp) => out.filter(b => b.t === 'table' && / grubuna göre$/.test(b.title || '')).map(t => { const r = t.rows.filter(x => cv(x[0]) !== 'Toplam'); const tot = t.rows.find(x => cv(x[0]) === 'Toplam'); return DL`${CH.esc(t.title.split(' — ')[0])} ortalamaları gruplara göre şöyledir: ${r.map(x => DL`${CH.esc(cv(x[0]))} (<i>M</i> = ${cv(x[1])}, <i>SD</i> = ${cv(x[3])}, <i>n</i> = ${cv(x[2])})`).join(', ')}${tot ? DL`; genel ortalama <i>M</i> = ${cv(tot[1])}` : ''}.`; }).join('<br>'));
apaEkle('ks1', out => { const t = tabBul(out, /Kolmogorov/); return t.rows.map(x => DL`${CH.esc(cv(x[0]))} puanlarının normal dağılıma uyumu Kolmogorov-Smirnov (Lilliefors düzeltmeli) testiyle incelenmiştir, <i>D</i>(${cv(x[1])}) = ${cv(x[4])}, <i>p</i> ${String(cv(x[5])).startsWith('<') ? '< .001' : '= ' + String(cv(x[5])).replace('*', '')}${/\*/.test(String(cv(x[5]))) ? ' (alt sınır)' : ''}; dağılım ${parseFloat(String(cv(x[5])).replace(/[^\d.]/g, '')) < .05 ? 'normallikten anlamlı biçimde sapmaktadır' : 'normal kabul edilebilir'}.`).join(' '); });
apaEkle('runs', out => { const t = tabBul(out, /Runs/); return t.rows.map(x => DL`${CH.esc(cv(x[0]))} değerlerinin rastgele sıralanıp sıralanmadığı runs testiyle incelenmiştir (test değeri ${cv(x[1])}, ${cv(x[5])} akış); diziliş ${parseFloat(String(cv(x[7])).replace('<', '')) < .05 ? 'rastgele değildir' : 'rastgele kabul edilebilir'}, <i>z</i> = ${cv(x[6])}, <i>p</i> ${String(cv(x[7])).startsWith('<') ? '< .001' : '= ' + cv(x[7])}.`).join(' '); });
apaEkle('wls', (out, sp) => { const m = tabBul(out, /Model Özeti/), k = tabBul(out, /Katsayılar/); const r = m.rows[0]; return DL`Ağırlıklı en küçük kareler regresyonunda (ağırlık kaynağı ${CH.esc(sp.f.w[0])}) model ${parseFloat(String(cv(r[6])).replace('<', '')) < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>R</i>² = ${String(cv(r[0])).replace(/^0/, '')}, <i>F</i>(${cv(r[4])}, ${cv(r[5])}) = ${cv(r[3])}, <i>p</i> ${String(cv(r[6])).startsWith('<') ? '< .001' : '= ' + cv(r[6])}. ` + k.rows.filter(x => cv(x[0]) !== '(Sabit)').map(x => DL`${CH.esc(cv(x[0]))} için <i>B</i> = ${cv(x[1])}, <i>t</i> = ${cv(x[3])}, <i>p</i> ${String(cv(x[4])).startsWith('<') ? '< .001' : '= ' + cv(x[4])}`).join('; ') + '.'; });
apaEkle('tsls', (out, sp) => { const k = tabBul(out, /Katsayılar/); return DL`İki aşamalı en küçük kareler yöntemiyle (araç değişkenler: ${sp.f.ins.map(CH.esc).join(', ')}) ${CH.esc(sp.f.dep[0])} için tahmin yapılmıştır. ` + k.rows.filter(x => cv(x[0]) !== '(Sabit)').map(x => DL`${CH.esc(cv(x[0]))}: <i>B</i> = ${cv(x[1])}, <i>SE</i> = ${cv(x[2])}, <i>p</i> ${String(cv(x[4])).startsWith('<') ? '< .001' : '= ' + cv(x[4])}`).join('; ') + '.'; });
apaEkle('tree', out => { const m = tabBul(out, /Model Özeti/), s = tabBul(out, /Sınıflama/), im = tabBul(out, /Önem/); const g = s && s.rows[s.rows.length - 1]; return DL`Sınıflama ve regresyon ağacı (CRT) ${cv(m.rows[2][1])} düğüm ve ${cv(m.rows[3][1])} uç düğümle oluşmuştur${g ? DL`; genel doğru sınıflama oranı %${cv(g[g.length - 1])}` : ''}. ${im && im.rows.length ? DL`En önemli yordayıcı ${CH.esc(cv(im.rows[0][0]))} olmuştur.` : ''}`; });
apaEkle('mlp', out => { const m = tabBul(out, /Model Özeti/), s = tabBul(out, /Sınıflama/); const g = s && s.rows[s.rows.length - 1]; return DL`Çok katmanlı algılayıcı ağında eğitim kümesinde yanlış tahmin oranı ${cv(m.rows[0][1])}, test kümesinde ${cv(m.rows[1][1])} bulunmuştur${g ? DL`; test kümesinde genel doğru sınıflama %${cv(g[g.length - 1])}` : ''}. Ağ rastgele başlatıldığı için sonuçlar başka bir tohumla az farklılık gösterebilir.`; });
apaEkle('mi', out => { const t = out.filter(b => b.t === 'table')[0]; const r = out.find(b => b.t === 'table' && /Havuzlanmış/.test(b.title)); return DL`Eksik değerler zincirleme denklemlerle çoklu atama (MICE) yöntemiyle doldurulmuştur; ${t.rows.filter(x => +cv(x[1]) > 0).map(x => DL`${CH.esc(cv(x[0]))} (%${cv(x[2])} eksik)`).join(', ') || 'eksik değer yoktur'}. ${r ? 'Havuzlanmış regresyon sonuçları Rubin kurallarıyla birleştirilmiştir: ' + r.rows.filter(x => cv(x[0]) !== '(Sabit)').map(x => DL`${CH.esc(cv(x[0]))} için <i>B</i> = ${cv(x[1])}, <i>p</i> ${String(cv(x[5])).startsWith('<') ? '< .001' : '= ' + cv(x[5])}`).join('; ') + '.' : ''}`; });
apaEkle('ratio', out => { const t = out.filter(b => b.t === 'table')[0]; const g = t.rows.find(x => cv(x[0]) === 'Genel') || t.rows[0]; return DL`${CH.esc(t.title.replace('Oran İstatistikleri: ', ''))} oranının medyanı ${cv(g[2])}, ortalaması ${cv(g[1])} bulunmuştur; dağılım katsayısı (COD) %${cv(g[7])}, fiyatla ilişkili fark (PRD) ${cv(g[8])}'dir (<i>N</i> = ${cv(g[9])}).`; });
apaEkle('ctables', out => { const t = out.filter(b => b.t === 'table')[0]; return DL`${CH.esc(t.title.replace('Özel Tablo — ', ''))} için değişkenlerin dağılımı özel tabloda sunulmuştur; kategorik değişkenler sayı ve sütun yüzdesi, sürekli değişkenler ortalama (standart sapma) ile verilmiştir.`; });
apaEkle('autoclus', out => { const s = out.find(b => b.t === 'table' && /Küme Büyüklükleri/.test(b.title)); return s ? DL`BIC ölçütüne dayalı otomatik küme sayısı belirleme sonucunda ${s.rows.length} kümeli çözüm seçilmiştir; küme büyüklükleri ${s.rows.map(x => `${CH.esc(cv(x[0]))} <i>n</i> = ${cv(x[1])} (%${cv(x[2])})`).join(', ')}.` : ''; });
apaEkle('mrset', out => { const t = out.filter(b => b.t === 'table')[0]; const tot = t.rows.find(x => cv(x[0]) === 'Toplam'); return DL`Çoklu yanıt setinde en sık işaretlenen seçenekler: ${t.rows.filter(x => cv(x[0]) !== 'Toplam').sort((a, b) => +cv(b[1]) - +cv(a[1])).slice(0, 3).map(x => DL`${CH.esc(cv(x[0]))} (${cv(x[1])} yanıt, vakaların ${cv(x[3])})`).join(', ')}${tot ? DL`; toplam ${cv(tot[1])} yanıt` : ''}.`; });
apaEkle('turf', out => { const ts = out.filter(b => b.t === 'table' && b.rows.length); const t = ts[ts.length - 1]; return t ? DL`TURF analizinde ${CH.esc(t.title.split(' ')[0])} seçenekli en iyi kombinasyon "${CH.esc(cv(t.rows[0][1]))}" olup katılımcıların %${cv(t.rows[0][3])}'üne erişmektedir.` : ''; });
apaEkle('dist', (out, sp) => DL`${sp.f.vars.length} değişken arasındaki uzaklıklar yakınlık matrisinde sunulmuştur.`);
apaEkle('mds', out => { const u = out.find(b => b.t === 'table' && /Uyum/.test(b.title)); return u ? DL`Klasik çok boyutlu ölçekleme ile iki boyutlu çözüm elde edilmiştir; Kruskal stres-1 değeri ${cv(u.rows[0][0])} olup ${parseFloat(cv(u.rows[0][0])) < .1 ? 'iyi' : parseFloat(cv(u.rows[0][0])) < .2 ? 'kabul edilebilir' : 'zayıf'} bir uyuma işaret eder.` : ''; });

/* Sıralı / multinomial: bağımlı değişkende çok fazla kategori (ör. sürekli GANO) modeli kilitler; SPSS gibi uyar */
['ordreg', 'mnlogit'].forEach(aid => { const d = AN[aid], r0 = d.run; d.run = sp => { const Y = DS.get((sp.f.dep || [])[0]); if (Y) { const k = DS.cats(Y.v, Y.col, allRows()).length; if (k > 15) return [{ t: 'note', text: DL`<b>${esc(DS.title(Y.v))}</b> değişkeninde ${k} farklı değer var. ${aid === 'ordreg' ? 'Sıralı' : 'Multinomial'} lojistik regresyon en fazla 15 kategorili bağımlı değişkenle çalıştırılır; sürekli bir sonuç için Doğrusal regresyonu kullanın ya da değişkeni Dönüştür → Görsel gruplama ile kategorilere ayırın.` }]; } return r0(sp); }; });
