/* ===== Acadex Stat — Faz 6 analizleri ===== */
const G6 = { surv: 'Sağkalım', glz: 'Genelleştirilmiş ve Karma Modeller', fc: 'Tahminleme (Zaman Serisi)', ml: 'Sınıflama', miss: 'Eksik Değerler', sc: 'Ölçekleme', pw: 'Güç Analizi', tab: 'Tablolar', reg: 'Regresyon', np: 'Parametrik Olmayan Testler', gr: 'Grafikler', desc: 'Betimsel İstatistikler' };
const nums = (it, rows) => rows.map(r => it.col[r]);
const effTag = (v, kind) => ST.effLabel[kind] ? ST.effLabel[kind](v) : '';
function partition(n, pct, seed) { const r = ST.rng(seed); const idx = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const k = Math.round(n * (100 - pct) / 100); return { tr: idx.slice(0, k).sort((a, b) => a - b), te: idx.slice(k).sort((a, b) => a - b) }; }
function designMatrix(fac, cov, rows) { const S = modelSetup(null, fac, cov, rows, false); return { X: rows.map((_, i) => S.cols.map(c => c[i])), names: S.names, S }; }
function stdCols(cols) { return cols.map(c => { const m = ST.mean(c), s = Math.sqrt(ST.variance(c)) || 1; return c.map(v => (v - m) / s); }); }
function confTable(title, labels, obs, pred) { const K = labels.length, C = labels.map(() => labels.map(() => 0)); obs.forEach((o, i) => C[o][pred[i]]++); const acc = obs.filter((o, i) => o === pred[i]).length / obs.length; return { t: 'table', title, head: [['Gözlenen', ...labels.map(l => 'Tahmin: ' + l), 'Doğru %']], rows: [...C.map((r, i) => [cell(labels[i], 'rh'), ...r, pct(r[i], r.reduce((a, b) => a + b, 0))]), [cell('Genel %', 'rh'), ...labels.map((_, j) => pct(C.reduce((s, r) => s + r[j], 0), obs.length)), (100 * acc).toFixed(1)]], rh: 1, acc }; }

/* ---------- güç analizi ---------- */
AN.power = {
  title: 'Güç Analizi', group: G6.pw, icon: '1−β', keys: 'güç analizi power örneklem büyüklüğü sample size etki büyüklüğü power analysis',
  help: '<p><b>Ne zaman?</b> Çalışmaya başlamadan önce gerekli örneklem büyüklüğünü (a priori) ya da mevcut örneklemle ulaşılan gücü (post hoc) hesaplamak için.</p><p><b>Etki büyüklüğü:</b> t-testleri için Cohen d (.2 küçük, .5 orta, .8 büyük); ANOVA için Cohen f (.10, .25, .40); korelasyon için r (.1, .3, .5); oranlar için iki grubun beklenen oranları.</p><p>Bu hesaplama veriye ihtiyaç duymaz.</p>',
  fields: [], noData: true,
  opts: [{ key: 'test', label: 'Test', type: 'select', def: 'tind', choices: [['tind', 'Bağımsız örneklem t-testi'], ['tpair', 'Eşleştirilmiş / tek örneklem t-testi'], ['anova', 'Tek yönlü ANOVA'], ['corr', 'Korelasyon (Pearson r)'], ['prop', 'İki oranın karşılaştırılması']] }, { key: 'mode', label: 'Hesaplanacak', type: 'select', def: 'n', choices: [['n', 'Gerekli örneklem büyüklüğü (a priori)'], ['power', 'Güç (post hoc)']] },
    { key: 'es', label: 'Etki büyüklüğü (d, f veya r)', type: 'text', def: '0.5' }, { key: 'p1', label: 'Oran 1 (yalnızca oran testi)', type: 'text', def: '0.5' }, { key: 'p2', label: 'Oran 2 (yalnızca oran testi)', type: 'text', def: '0.3' }, { key: 'alpha', label: 'α', type: 'text', def: '0.05' }, { key: 'pw', label: 'Hedef güç (1 − β)', type: 'text', def: '0.80' }, { key: 'n', label: 'Örneklem (grup başına; ANOVA\'da toplam)', type: 'text', def: '64' }, { key: 'k', label: 'Grup sayısı (ANOVA)', type: 'text', def: '3' }, { key: 'tails', label: 'Yön', type: 'select', def: '2', choices: [['2', 'Çift yönlü'], ['1', 'Tek yönlü']] }],
  run(sp) {
    const o = sp.o, a = parseNum(o.alpha, .05), tg = parseNum(o.pw, .8), es = parseNum(o.es, .5), tails = +o.tails, k = parseInt(o.k) || 3, p1 = parseNum(o.p1, .5), p2 = parseNum(o.p2, .3);
    const fn = { tind: n => ST.power.tInd(es, n, n, a, tails), tpair: n => ST.power.tOne(es, n, a, tails), anova: n => ST.power.anova(es, k, n, a), corr: n => ST.power.corr(es, n, a, tails), prop: n => ST.power.prop2(p1, p2, n, n, a, tails) }[o.test];
    const lbl = { tind: 'Bağımsız örneklem t-testi', tpair: 'Eşleştirilmiş / tek örneklem t-testi', anova: DL`Tek yönlü ANOVA (${k} grup)`, corr: 'Korelasyon', prop: 'İki oranın karşılaştırılması' }[o.test];
    const esTxt = o.test === 'prop' ? DL`p₁ = ${p1}, p₂ = ${p2} (Cohen h = ${(2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2))).toFixed(3)})` : `${{ tind: 'd', tpair: 'd', anova: 'f', corr: 'r' }[o.test]} = ${es}`;
    const minN = o.test === 'anova' ? k + 1 : o.test === 'corr' ? 4 : 2; let n, pw, tot;
    if (o.mode === 'n') { n = ST.solveN(fn, tg, minN); if (!n) return [{ t: 'note', text: 'Bu etki büyüklüğüyle hedef güce ulaşılamıyor.' }]; pw = fn(n); } else { n = parseInt(o.n); if (!(n >= minN)) return [{ t: 'note', text: 'Geçerli bir örneklem büyüklüğü girin.' }]; pw = fn(n); }
    tot = o.test === 'tind' || o.test === 'prop' ? 2 * n : n;
    const curveN = Array.from({ length: 24 }, (_, i) => Math.max(minN, Math.round(minN + (Math.max(n * 2, minN + 20) - minN) * i / 23))), cv = [...new Set(curveN)];
    return [{ t: 'table', title: 'Güç Analizi', head: [['', 'Değer']], rows: [[cell('Test', 'rh'), lbl], [cell('Etki büyüklüğü', 'rh'), esTxt], [cell('α', 'rh'), a + (tails === 1 ? ' (tek yönlü)' : ' (çift yönlü)')], [cell(o.mode === 'n' ? 'Gerekli örneklem' : 'Örneklem', 'rh'), cell(o.test === 'tind' || o.test === 'prop' ? DL`${n} / grup (toplam ${tot})` : `${n}`, 'sig')], [cell('Güç (1 − β)', 'rh'), cell(fmtN(pw, 4), pw >= .8 ? 'sig' : 'lb')]], rh: 1, foot: [o.test === 'corr' ? 'Korelasyon gücü Fisher z yaklaşımıyla hesaplanmıştır.' : o.test === 'prop' ? 'Oran gücü Cohen h (arksinüs dönüşümü) yaklaşımıyla hesaplanmıştır.' : 'Merkezi olmayan t / F dağılımlarıyla kesin hesap.'] },
      { t: 'chart', title: 'Güç eğrisi', svg: CH.lines(cv.map(String), [{ name: 'Güç', values: cv.map(fn) }], o.test === 'tind' || o.test === 'prop' ? 'Grup başına n' : 'n', 'Güç (1 − β)', '') },
      { t: 'apa', text: o.mode === 'n' ? DL`${CH.esc(lbl)} için ${esTxt.replace(/</g, '&lt;')} etki büyüklüğünü α = ${a} düzeyinde ${tg} güçle saptayabilmek için ${o.test === 'tind' || o.test === 'prop' ? DL`her grupta en az ${n} (toplam ${tot})` : DL`en az ${n}`} katılımcı gerekmektedir (gerçekleşen güç = ${apaR(pw, 3)}).` : DL`${n} katılımcıyla ${CH.esc(lbl)} için ${esTxt.replace(/</g, '&lt;')} etkisini α = ${a} düzeyinde saptama gücü ${apaR(pw, 3)} olarak hesaplanmıştır${pw < .8 ? '; bu değer önerilen .80 düzeyinin altındadır' : ''}.` }];
  }
};

/* ---------- sağkalım ---------- */
function survPrep(sp) { const T = DS.get(sp.f.time[0]), E = DS.get(sp.f.status[0]); if (!T || !E) return null; const ev = parseNum(sp.o.ev, 1); const rows = allRows().filter(r => validNum(T, r) && validNum(E, r) && T.col[r] >= 0); return { T, E, rows, t: rows.map(r => T.col[r]), e: rows.map(r => E.col[r] === ev ? 1 : 0), ev }; }
AN.km = {
  title: 'Kaplan-Meier Sağkalım', group: G6.surv, icon: 'S(t)', keys: 'kaplan meier sağkalım survival log rank breslow tarone ware olay süresi medyan',
  help: '<p><b>Ne zaman?</b> Bir olayın (ör. iyileşme, okulu bırakma) gerçekleşmesine kadar geçen sürenin dağılımını incelemek ve grupları karşılaştırmak için. Olayı yaşamadan izlemesi biten vakalar "sansürlü" sayılır.</p><p><b>Testler:</b> Log-rank geç dönem farklarına, Breslow erken dönem farklarına daha duyarlıdır.</p>',
  fields: [{ key: 'time', label: 'Süre değişkeni', multi: false, min: 1, numeric: true }, { key: 'status', label: 'Durum (olay) değişkeni', multi: false, min: 1, numeric: true }, { key: 'g', label: 'Faktör (gruplar, isteğe bağlı)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'ev', label: 'Olayı gösteren kod', type: 'text', def: '1' }, { key: 'table', label: 'Sağkalım tablosu', def: false }, { key: 'plot', label: 'Sağkalım eğrisi', def: true }],
  run(sp) {
    const P = survPrep(sp); if (!P) return []; if (!P.e.some(v => v)) return [{ t: 'note', text: DL`Durum değişkeninde olay kodu (${P.ev}) bulunamadı.` }];
    const G_ = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null; const rows = G_ ? P.rows.filter(r => okRow(G_, r)) : P.rows; const f = G_ ? factorInfo(G_, rows) : { L: 1, labels: ['Tümü'], codes: rows.map(() => 0) };
    const t = rows.map(r => P.T.col[r]), e = rows.map(r => P.E.col[r] === P.ev ? 1 : 0), out = []; const K = f.labels.map((_, g) => ST.km(t.filter((_, i) => f.codes[i] === g), e.filter((_, i) => f.codes[i] === g)));
    out.push({ t: 'table', title: 'Vaka İşleme Özeti', head: [['', 'Toplam N', 'Olay sayısı', { v: 'Sansürlü', cs: 2, cls: 'grp' }], ['', '', '', 'N', 'Yüzde']], rows: [...K.map((k, g) => [cell(f.labels[g], 'rh'), k.n, k.events, k.n - k.events, pct(k.n - k.events, k.n) + '%']), ...(G_ ? [[cell('Genel', 'rh'), t.length, e.reduce((a, b) => a + b, 0), t.length - e.reduce((a, b) => a + b, 0), pct(t.length - e.reduce((a, b) => a + b, 0), t.length) + '%']] : [])], rh: 1 });
    if (sp.o.table) K.forEach((k, g) => out.push({ t: 'table', title: DL`Sağkalım Tablosu${G_ ? ' — ' + f.labels[g] : ''}`, head: [['Süre', 'Olay', 'Sansürlü', 'Risk altındaki N', 'Birikimli sağkalım', 'Std. hata']], rows: k.rows.slice(0, 60).map(r => [cell(fmtN(r.t, 2), 'rh'), r.d, r.c, r.n, r.d ? fmtN(r.S) : '', r.d ? fmtN(r.se) : '']), rh: 1, foot: k.rows.length > 60 ? ['İlk 60 zaman noktası gösterilmiştir.'] : [] }));
    out.push({ t: 'table', title: 'Sağkalım Süresi Ortalaması ve Medyanı', head: [['', 'Ortalamaᵃ', 'Medyan']], rows: K.map((k, g) => [cell(f.labels[g], 'rh'), fmtN(k.mean, 2), k.median === null ? 'ulaşılmadı' : fmtN(k.median, 2)]), rh: 1, foot: ['a. Sansürlü en uzun süreyle sınırlandırılmıştır.'] });
    let T_ = null; if (G_ && f.L > 1) { T_ = ST.survTests(t, e, f.codes, f.L); out.push({ t: 'table', title: 'Genel Karşılaştırmalar', head: [['', 'Ki-kare', 'sd', 'p']], rows: [['Log-rank (Mantel-Cox)', 'logrank'], ['Breslow (Genelleştirilmiş Wilcoxon)', 'breslow'], ['Tarone-Ware', 'tarone']].map(([l, k]) => [cell(l, 'rh'), fmtN(T_[k].chi), T_[k].df, sigC(T_[k].p)]), rh: 1, foot: [DL`${f.title} düzeylerinde sağkalım dağılımlarının eşitliği testi.`] }); }
    if (sp.o.plot) out.push({ t: 'chart', title: 'Sağkalım fonksiyonu', svg: CH.steps(K.map((k, g) => ({ name: f.labels[g], pts: k.steps, cens: k.rows.filter(r => r.c).map(r => ({ t: r.t, S: r.S })) })), DS.title(P.T.v), 'Birikimli sağkalım') });
    out.push({ t: 'apa', text: DL`Kaplan-Meier analizine göre ${K.map((k, g) => DL`${G_ ? CH.esc(f.labels[g]) + ' grubunda ' : ''}medyan sağkalım süresi ${k.median === null ? 'gözlem süresi içinde ulaşılmamıştır' : apaN(k.median)}`).join('; ')}.` + (T_ ? DL` Gruplar arasında sağkalım dağılımları bakımından ${T_.logrank.p < .05 ? 'anlamlı fark vardır' : 'anlamlı fark yoktur'}, log-rank χ²(${T_.logrank.df}) = ${apaN(T_.logrank.chi)}, ${apaP(T_.logrank.p)}.` : '') });
    return out;
  }
};
AN.cox = {
  title: 'Cox Regresyonu', group: G6.surv, icon: 'h(t)', keys: 'cox regresyon orantılı riskler hazard ratio sağkalım',
  help: '<p><b>Ne zaman?</b> Olaya kadar geçen süreyi birden çok yordayıcıyla açıklamak için. Exp(B) risk oranıdır (hazard ratio): 1\'den büyükse olay riski artar.</p><p>Bağlar Breslow yöntemiyle ele alınır (SPSS varsayılanı).</p>',
  fields: [{ key: 'time', label: 'Süre', multi: false, min: 1, numeric: true }, { key: 'status', label: 'Durum (olay)', multi: false, min: 1, numeric: true }, { key: 'cov', label: 'Sürekli kovaryatlar', multi: true, min: 0, opt: true, numeric: true }, { key: 'cat', label: 'Kategorik kovaryatlar', multi: true, min: 0, opt: true }],
  opts: [{ key: 'ev', label: 'Olayı gösteren kod', type: 'text', def: '1' }],
  run(sp) {
    const P = survPrep(sp); if (!P) return []; const cov = (sp.f.cov || []).map(DS.get).filter(Boolean), cat = (sp.f.cat || []).map(DS.get).filter(Boolean); if (!cov.length && !cat.length) return [{ t: 'note', text: 'En az bir kovaryat ekleyin.' }];
    const rows = P.rows.filter(r => cov.every(it => validNum(it, r)) && cat.every(it => okRow(it, r))); const D = designMatrix(cat, cov, rows); const t = rows.map(r => P.T.col[r]), e = rows.map(r => P.E.col[r] === P.ev ? 1 : 0);
    const m = ST.cox(t, e, D.X, D.names);
    return [{ t: 'table', title: 'Model Katsayılarının Omnibus Testleri', head: [['−2 Log olabilirlik', 'Ki-kare', 'sd', 'p']], rows: [[fmtN(-2 * m.ll), fmtN(m.chi), m.df, sigC(m.p)]], rh: 0, foot: [DL`Başlangıç −2LL = ${(-2 * m.ll0).toFixed(3)}. Olay sayısı = ${e.reduce((a, b) => a + b, 0)}, N = ${t.length}.`] },
      { t: 'table', title: 'Denklemdeki Değişkenler', head: [['', 'B', 'SH', 'Wald', 'sd', 'p', 'Exp(B)', '%95 GA alt', '%95 GA üst']], rows: m.coefs.map(c => [cell(c.name, 'rh'), fmtN(c.b), fmtN(c.se), fmtN(c.wald), 1, sigC(c.p), fmtN(c.hr), fmtN(c.lo), fmtN(c.hi)]), rh: 1, foot: cat.length ? ['Kategorik kovaryatlarda son kategori referanstır.'] : [] },
      { t: 'apa', text: DL`Cox orantılı riskler modeli ${m.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, χ²(${m.df}) = ${apaN(m.chi)}, ${apaP(m.p)}. ` + (m.coefs.filter(c => c.p < .05).map(c => DL`${CH.esc(c.name)} için risk oranı HR = ${apaN(c.hr)} (%95 GA [${apaN(c.lo)}, ${apaN(c.hi)}], ${apaP(c.p)})`).join('; ') || 'Anlamlı yordayıcı bulunmamıştır') + '.' }];
  }
};

/* ---------- genelleştirilmiş doğrusal model ---------- */
AN.genlin = {
  title: 'Genelleştirilmiş Doğrusal Model', group: G6.glz, icon: 'g(μ)', keys: 'genelleştirilmiş doğrusal model glm genlin poisson sayım gamma negatif binom probit bağlantı',
  help: '<p><b>Ne zaman?</b> Bağımlı değişken normal dağılmıyorsa: sayım verisi (Poisson, negatif binom), pozitif çarpık sürekli veri (Gamma), ikili veri (Binom – logit/probit).</p><p><b>Okuma:</b> Log bağlantıda Exp(B) oran (rate/çarpan) etkisidir. Sapma/sd oranı 1\'den çok büyükse aşırı yayılım vardır (Poisson yerine negatif binom).</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişken', multi: false, min: 1, numeric: true }, { key: 'fac', label: 'Faktörler', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Kovaryatlar', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'fam', label: 'Dağılım ve bağlantı', type: 'select', def: 'poisson|log', choices: [['normal|identity', 'Normal — özdeşlik'], ['poisson|log', 'Poisson — log'], ['negbin|log', 'Negatif binom (k = 1) — log'], ['gamma|log', 'Gamma — log'], ['gamma|inverse', 'Gamma — ters'], ['binomial|logit', 'Binom — logit'], ['binomial|probit', 'Binom — probit'], ['binomial|cloglog', 'Binom — tamamlayıcı log-log']] }],
  run(sp) {
    const [fam, link] = sp.o.fam.split('|'), Y = DS.get(sp.f.dep[0]), fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y) return [];
    let rows = allRows().filter(r => validNum(Y, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))); let y = nums(Y, rows);
    if (fam === 'binomial') { const u = [...new Set(y)].sort((a, b) => a - b); if (u.length !== 2) return [{ t: 'note', text: 'Binom dağılımı için bağımlı değişken iki değerli olmalı.' }]; y = y.map(v => v === u[1] ? 1 : 0); }
    if ((fam === 'poisson' || fam === 'negbin') && y.some(v => v < 0 || !Number.isInteger(v))) return [{ t: 'note', text: 'Poisson / negatif binom için bağımlı değişken negatif olmayan tam sayı (sayım) olmalı.' }];
    if (fam === 'gamma' && y.some(v => v <= 0)) return [{ t: 'note', text: 'Gamma dağılımı için bağımlı değişken pozitif olmalı.' }];
    const D = designMatrix(fac, cov, rows), m = ST.glmFit(y, D.X, D.names, fam, link), m0 = ST.glmFit(y, rows.map(() => []), [], fam, link); if (!m) return [{ t: 'note', bad: true, text: 'Model tahmin edilemedi (tekil tasarım veya yakınsama sorunu).' }];
    const lr = 2 * (m.ll - m0.ll), df = m.p - 1, famT = { normal: 'Normal', poisson: 'Poisson', negbin: 'Negatif binom (k = 1)', gamma: 'Gamma', binomial: 'Binom' }[fam], logL = link === 'log' || link === 'logit';
    return [{ t: 'table', title: 'Model Bilgisi', head: [['', '']], rows: [[cell('Bağımlı değişken', 'rh'), DS.title(Y.v)], [cell('Olasılık dağılımı', 'rh'), famT], [cell('Bağlantı fonksiyonu', 'rh'), link], [cell('N', 'rh'), m.n]], rh: 1 },
      { t: 'table', title: 'Uyum İyiliği', head: [['', 'Değer', 'sd', 'Değer/sd']], rows: [[cell('Sapma (deviance)', 'rh'), fmtN(m.dev), m.dfr, cell(fmtN(m.dev / m.dfr), (fam === 'poisson') && m.dev / m.dfr > 1.5 ? 'lb' : '')], [cell('Pearson ki-kare', 'rh'), fmtN(m.pear), m.dfr, fmtN(m.pear / m.dfr)], [cell('Log olabilirlik', 'rh'), fmtN(m.ll), '', ''], [cell('AIC', 'rh'), fmtN(m.aic), '', ''], [cell('BIC', 'rh'), fmtN(m.bic), '', '']], rh: 1, foot: fam === 'poisson' && m.dev / m.dfr > 1.5 ? ['Sapma/sd > 1,5: aşırı yayılım olabilir; negatif binom dağılımını deneyin.'] : [] },
      { t: 'table', title: 'Omnibus Testi', head: [['Olabilirlik oranı ki-kare', 'sd', 'p']], rows: [[fmtN(lr), df, sigC(ST.pchisqUpper(lr, df))]], rh: 0, foot: ['Model, yalnızca sabitli modelle karşılaştırılmıştır.'] },
      { t: 'table', title: 'Parametre Tahminleri', head: [['Parametre', 'B', 'SH', '%95 Wald GA alt', '%95 Wald GA üst', 'Wald χ²', 'sd', 'p', ...(logL ? ['Exp(B)'] : [])]], rows: m.coefs.map(c => [cell(c.name, 'rh'), fmtN(c.b), fmtN(c.se), fmtN(c.lo), fmtN(c.hi), fmtN(c.wald), 1, sigC(c.p), ...(logL ? [fmtN(c.eb)] : [])]), rh: 1, foot: [(m.phi !== 1 ? DL`Ölçek parametresi Pearson ki-kare/sd ile tahmin edilmiştir (${m.phi.toFixed(4)}). ` : '') + (fac.length ? 'Faktörlerde son kategori referanstır.' : '')] },
      { t: 'apa', text: DL`${famT} dağılımlı ve ${link} bağlantılı genelleştirilmiş doğrusal model ${ST.pchisqUpper(lr, df) < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, LR χ²(${df}) = ${apaN(lr)}, ${apaP(ST.pchisqUpper(lr, df))}. ` + (m.coefs.slice(1).filter(c => c.p < .05).map(c => `${CH.esc(c.name)} (<i>B</i> = ${apaN(c.b)}${logL ? DL`, Exp(<i>B</i>) = ${apaN(c.eb)}` : ''}, ${apaP(c.p)})`).join('; ') || 'Anlamlı yordayıcı bulunmamıştır') + '.' }];
  }
};
/* 28.12.2026 sabit etki testleri: Satterthwaite t / F (varsayılan) ya da Wald z. Dönen: { coefs, blok, ist(c) } */
const KARMA_TEST = { key: 'test', label: 'Sabit etki testleri', type: 'select', def: 'satt', choices: [['satt', 'Satterthwaite serbestlik derecesi (t ve F)'], ['wald', 'Wald z (eski sürümlerdeki yöntem)']] };
function sabitEtkiler(m, sp, groups) {
  const S = sp.o.test === 'wald' ? null : m.sat(), st = !!S, coefs = st ? ST.satterKatsayi(m.coefs, S) : m.coefs, sdY = v => isFinite(v) && v < 1e6 ? fmtN(v) : '∞';
  const foot = [st ? 'Serbestlik dereceleri Satterthwaite yöntemiyle hesaplanmıştır (R lmerTest ve SPSS ile aynı yaklaşım). Acadex Stat 2.0 ve önceki sürümler Wald z kullanıyordu; eski çıktılardaki p değerleri bu nedenle farklı olabilir.' : 'Testler Wald z istatistiğine dayalıdır; grup sayısı azsa p değerleri olduğundan küçük çıkar.'];
  if (st && S.tekil) foot.push('Bir varyans parametresi sıfır sınırında kestirildi; serbestlik derecesi hesabına katılmadı.');
  const blok = [{ t: 'table', title: 'Sabit Etkilerin Tahminleri', head: [['Parametre', 'Tahmin', 'SH', ...(st ? ['sd', 't'] : ['z']), 'p', '%95 GA alt', '%95 GA üst']], rows: coefs.map(c => [cell(c.name, 'rh'), fmtN(c.b), fmtN(c.se), ...(st ? [sdY(c.df), fmtN(c.t)] : [fmtN(c.z)]), sigC(c.p), fmtN(c.lo), fmtN(c.hi)]), rh: 1, foot }];
  if (st && groups.some(g => g.n > 1)) { let off = 1; const R = groups.map(g => { const ix = Array.from({ length: g.n }, (_, i) => off + i); off += g.n; return { g, F: S.F(ix) }; }).filter(x => x.F);
    if (R.length) blok.unshift({ t: 'table', title: 'Sabit Etkilerin Testleri (Tip III)', head: [['Etki', 'sd1', 'sd2', 'F', 'p']], rows: R.map(x => [cell(x.g.name, 'rh'), x.F.df1, sdY(x.F.df2), fmtN(x.F.F), sigC(x.F.p)]), rh: 1 }); }
  if (sp.o.test !== 'wald' && !st) blok.push({ t: 'note', text: 'Satterthwaite serbestlik derecesi bu modelde hesaplanamadı; Wald z sonuçları verildi.' });
  return { coefs, blok, ist: c => st ? `<i>t</i>(${isFinite(c.df) && c.df < 1e6 ? apaN(c.df, 1) : '∞'}) = ${apaN(c.t)}` : `<i>z</i> = ${apaN(c.z)}` };
}
AN.mixed = {
  title: 'Karma Doğrusal Model (rastgele kesişim)', group: G6.glz, icon: 'u₀', keys: 'karma model mixed çok düzeyli multilevel hiyerarşik doğrusal rastgele etki icc sınıf okul',
  help: '<p><b>Ne zaman?</b> Gözlemler gruplar içinde iç içe geçmişse (öğrenciler sınıflarda, ölçümler kişilerde). Grup farklılıkları rastgele kesişim olarak modellenir; ICC, varyansın ne kadarının gruplar arasında olduğunu gösterir.</p><p>Tahmin yöntemi REML (SPSS varsayılanı). Sabit etkiler Satterthwaite serbestlik dereceli t ve F testiyle sınanır; isterseniz Wald z seçilebilir.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişken', multi: false, min: 1, numeric: true }, { key: 'grp', label: 'Gruplama (denekler / kümeler)', multi: false, min: 1 }, { key: 'fac', label: 'Sabit faktörler', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Sabit kovaryatlar', multi: true, min: 0, opt: true, numeric: true }], opts: [KARMA_TEST],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]), Gv = DS.get(sp.f.grp[0]), fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y || !Gv) return [];
    const rows = allRows().filter(r => validNum(Y, r) && okRow(Gv, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))); const D = designMatrix(fac, cov, rows), g = rows.map(r => String(Gv.col[r]));
    if (new Set(g).size < 3) return [{ t: 'note', text: 'En az 3 grup gerekir.' }];
    const m = ST.mixedRI(nums(Y, rows), D.X, D.names, g), E = sabitEtkiler(m, sp, D.S.groups), z = E.coefs;
    return [{ t: 'table', title: 'Model Boyutu', head: [['', 'Düzey sayısı', 'Parametre sayısı']], rows: [[cell('Sabit etkiler', 'rh'), '', m.p], [cell(DL`Rastgele kesişim (${Gv.v.name})`, 'rh'), m.G, 1], [cell('Artık', 'rh'), '', 1], [cell('Toplam N', 'rh'), m.n, m.p + 2]], rh: 1 },
      { t: 'table', title: 'Bilgi Ölçütleri', head: [['', 'Değer']], rows: [[cell('−2 Kısıtlı log olabilirlik', 'rh'), fmtN(m.m2)], [cell('Akaike (AIC)', 'rh'), fmtN(m.aic)], [cell('Schwarz (BIC)', 'rh'), fmtN(m.bic)]], rh: 1 },
      ...E.blok,
      { t: 'table', title: 'Kovaryans Parametrelerinin Tahminleri', head: [['Parametre', 'Tahmin', 'SH', 'Wald Z', 'p']], rows: [[cell('Artık', 'rh'), fmtN(m.s2e), fmtN(m.seE), fmtN(m.s2e / m.seE), fmtP(2 * (1 - ST.pnorm(m.s2e / m.seE)))], [cell(DL`Kesişim varyansı [${Gv.v.name}]`, 'rh'), fmtN(m.s2u), fmtN(m.seU), fmtN(m.s2u / m.seU), fmtP(2 * (1 - ST.pnorm(m.s2u / m.seU)))], [cell('ICC', 'rh'), cell(fmtN(m.icc), 'sig'), '', '', '']], rh: 1, foot: ['ICC = kesişim varyansı / (kesişim varyansı + artık varyans).'] },
      { t: 'apa', text: DL`${titleL(Y.v)} için ${titleL(Gv.v)} düzeyinde rastgele kesişimli karma doğrusal model REML ile tahmin edilmiştir (<i>N</i> = ${m.n}, ${m.G} grup). Sınıf içi korelasyon ICC = ${apaR(m.icc)}; toplam varyansın yüzde ${(100 * m.icc).toFixed(1)} kadarı gruplar arasındadır. ` + (z.slice(1).filter(c => c.p < .05).map(c => DL`${CH.esc(c.name)} (<i>b</i> = ${apaN(c.b)}, <i>SH</i> = ${apaN(c.se)}, ${E.ist(c)}, ${apaP(c.p)})`).join('; ') || 'Sabit etkilerden hiçbiri anlamlı değildir') + '.' }];
  }
};

/* ---------- ek regresyonlar ---------- */
AN.curve = {
  title: 'Eğri Tahmini', group: G6.reg, icon: '⌒', keys: 'eğri tahmini curve estimation doğrusal logaritmik karesel kübik üstel büyüme power',
  help: '<p><b>Ne zaman?</b> İki değişken arasındaki ilişkinin doğrusal mı yoksa eğrisel (logaritmik, karesel, üstel vb.) mi olduğunu karşılaştırmak için. R² değerleri ve grafik birlikte değerlendirilir.</p>',
  fields: [{ key: 'y', label: 'Bağımlı', multi: false, min: 1, numeric: true }, { key: 'x', label: 'Bağımsız', multi: false, min: 1, numeric: true }],
  opts: [{ g: 'Modeller' }, ...Object.entries(ST.CURVES).map(([k, c]) => ({ key: 'm_' + k, label: `${c.nm} (${c.eq})`, def: ['linear', 'log', 'quad', 'exp'].includes(k) }))],
  run(sp) {
    const Y = DS.get(sp.f.y[0]), X = DS.get(sp.f.x[0]); if (!Y || !X) return []; const rows = allRows().filter(r => validNum(Y, r) && validNum(X, r)), x = nums(X, rows), y = nums(Y, rows);
    const F = Object.keys(ST.CURVES).filter(k => sp.o['m_' + k]).map(k => ST.curveFit(k, x, y)).filter(Boolean); if (!F.length) return [{ t: 'note', text: 'En az bir model seçin.' }];
    const best = F.reduce((a, b) => b.r2 > a.r2 ? b : a);
    return [{ t: 'table', title: 'Model Özeti ve Parametre Tahminleri', head: [['Denklem', 'R²', 'F', 'sd1', 'sd2', 'p', 'b0', 'b1', 'b2', 'b3']], rows: F.map(f => [cell(`${f.nm}`, 'rh'), cell(fmtN(f.r2), f === best ? 'sig' : ''), fmtN(f.F), f.df1, f.df2, fmtP(f.p), ...[0, 1, 2, 3].map(i => f.b[i] !== undefined ? fmtN(f.b[i], 4) : '')]), rh: 1, foot: [DL`Bağımlı: ${DS.title(Y.v)}; bağımsız: ${DS.title(X.v)}. Logaritmik dönüşüm gerektiren modellerde R² dönüştürülmüş ölçektedir (SPSS gibi).`, ...F.filter(f => f.excluded).map(f => DL`${f.nm}: ${f.excluded} vaka (pozitif olmayan değer) dışarıda bırakıldı.`)] },
      { t: 'chart', title: 'Gözlenen değerler ve modeller', svg: CH.curves(x, y, F.map(f => ({ name: f.nm, f: xx => ST.curvePred(f.key, f.b, xx) })), DS.title(X.v), DS.title(Y.v)) },
      { t: 'apa', text: DL`${titleL(X.v)} ile ${titleL(Y.v)} arasındaki ilişkiyi en iyi açıklayan model ${CH.esc(best.nm.toLocaleLowerCase('tr'))} modeldir, <i>R</i>² = ${apaR(best.r2)}, <i>F</i>(${best.df1}, ${best.df2}) = ${apaN(best.F)}, ${apaP(best.p)}.` }];
  }
};
AN.tsls = {
  title: 'İki Aşamalı En Küçük Kareler (2SLS)', group: G6.reg, icon: '2S', keys: '2sls iki aşamalı en küçük kareler araç değişken instrumental içsellik',
  help: '<p><b>Ne zaman?</b> Bir açıklayıcı değişken hata terimiyle ilişkiliyse (içsellik) ve onunla ilişkili ama hataya etkisi olmayan araç değişkenler varsa. Dışsal açıklayıcılar araçlar listesine de eklenmelidir.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı', multi: false, min: 1, numeric: true }, { key: 'exp', label: 'Açıklayıcılar (içsel + dışsal)', multi: true, min: 1, numeric: true }, { key: 'ins', label: 'Araç değişkenler (dışsallar dahil)', multi: true, min: 1, numeric: true }], opts: [],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]), E = sp.f.exp.map(DS.get).filter(Boolean), I = sp.f.ins.map(DS.get).filter(Boolean); if (!Y) return []; if (I.length < E.length) return [{ t: 'note', text: 'Araç sayısı açıklayıcı sayısından az olamaz (model tanımlanamaz).' }];
    const rows = allRows().filter(r => [Y, ...E, ...I].every(it => validNum(it, r))), m = ST.tsls(nums(Y, rows), rows.map(r => E.map(it => it.col[r])), rows.map(r => I.map(it => it.col[r])), E.map(it => it.v.name)); if (!m) return [{ t: 'note', bad: true, text: 'Model tahmin edilemedi (tekil matris).' }];
    return [{ t: 'table', title: 'Model Özeti', head: [['R', 'R²', 'Düzeltilmiş R²', 'Tahminin SH']], rows: [[fmtN(Math.sqrt(Math.max(0, m.r2))), fmtN(m.r2), fmtN(m.adj), fmtN(m.see)]], rh: 0 },
      { t: 'table', title: 'Katsayılar', head: [['', 'B', 'SH', 't', 'p']], rows: m.coefs.map(c => [cell(c.name, 'rh'), fmtN(c.b), fmtN(c.se), fmtN(c.t), sigC(c.p)]), rh: 1, foot: [DL`Araçlar: ${I.map(i => i.v.name).join(', ')}. N = ${m.n}.`] }];
  }
};
AN.wls = {
  title: 'Ağırlık Tahmini (WLS)', group: G6.reg, icon: 'w', keys: 'ağırlıklı en küçük kareler wls ağırlık tahmini değişen varyans heteroskedastisite',
  help: '<p><b>Ne zaman?</b> Artıkların varyansı bir değişkenle orantılı olarak artıyorsa (değişen varyans). Ağırlık = 1 / (değişken^güç); en yüksek log olabilirliği veren güç seçilir (SPSS Weight Estimation).</p>',
  fields: [{ key: 'dep', label: 'Bağımlı', multi: false, min: 1, numeric: true }, { key: 'ind', label: 'Bağımsızlar', multi: true, min: 1, numeric: true }, { key: 'w', label: 'Ağırlık kaynağı değişken (pozitif)', multi: false, min: 1, numeric: true }],
  opts: [{ key: 'pw', label: 'Güç aralığı (başlangıç, bitiş, adım)', type: 'text', def: '-2, 2, 0.5' }],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]), Xs = sp.f.ind.map(DS.get).filter(Boolean), Wv = DS.get(sp.f.w[0]); if (!Y || !Wv) return [];
    const rows = allRows().filter(r => [Y, ...Xs, Wv].every(it => validNum(it, r)) && Wv.col[r] > 0); const [a, b, s] = String(sp.o.pw).split(/[,;\s]+/).map(Number); if (!(s > 0) || b < a) return [{ t: 'note', text: 'Güç aralığını "başlangıç, bitiş, adım" olarak girin.' }];
    const y = nums(Y, rows), X = rows.map(r => Xs.map(it => it.col[r])), wsrc = nums(Wv, rows), L = []; for (let p = a; p <= b + 1e-9; p += s) { const m = ST.wlsFit(y, X, wsrc.map(v => 1 / Math.pow(v, p)), Xs.map(i => i.v.name)); if (m) L.push({ p: +p.toFixed(4), m }); }
    const best = L.reduce((q, r) => r.m.ll > q.m.ll ? r : q), m = best.m;
    return [{ t: 'table', title: 'Log Olabilirlik Değerleri', head: [['Güç', 'Log olabilirlik']], rows: L.map(l => [cell(l.p, 'rh'), cell(fmtN(l.m.ll), l === best ? 'sig' : '')]), rh: 1, foot: [DL`En iyi güç: ${best.p} (ağırlık = 1 / ${Wv.v.name}^${best.p}).`] },
      { t: 'table', title: 'Model Özeti', head: [['R²', 'Düzeltilmiş R²', 'Tahminin SH', 'F', 'sd1', 'sd2', 'p']], rows: [[fmtN(m.r2), fmtN(m.adj), fmtN(m.see), fmtN(m.F), m.df1, m.df2, sigC(m.pF)]], rh: 0 },
      { t: 'table', title: 'Katsayılar (WLS)', head: [['', 'B', 'SH', 't', 'p']], rows: m.coefs.map(c => [cell(c.name, 'rh'), fmtN(c.b), fmtN(c.se), fmtN(c.t), sigC(c.p)]), rh: 1 }];
  }
};
AN.nlr = {
  title: 'Doğrusal Olmayan Regresyon', group: G6.reg, icon: 'f(θ)', keys: 'doğrusal olmayan regresyon nonlinear nlr parametre üstel lojistik büyüme eğrisi',
  help: '<p><b>Ne zaman?</b> Kuramsal bir modelin (ör. öğrenme eğrisi <span class="mono">a*EXP(-b*zaman)+c</span>) parametrelerini veriden tahmin etmek için.</p><p><b>Kullanım:</b> Model ifadesinde değişken adlarını ve parametre adlarını kullanın; parametrelerin başlangıç değerlerini "a=1, b=0.5" biçiminde verin. Levenberg-Marquardt algoritmasıyla çözülür.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı', multi: false, min: 1, numeric: true }],
  opts: [{ key: 'expr', label: 'Model ifadesi', type: 'text', def: 'a + b * x' }, { key: 'par', label: 'Parametreler ve başlangıç değerleri', type: 'text', def: 'a=1, b=1' }],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]); if (!Y) return []; const pars = String(sp.o.par).split(',').map(s => s.split('=').map(x => x.trim())).filter(p => p[0]); if (!pars.length) return [{ t: 'note', text: 'Parametreleri "a=1, b=0.5" biçiminde girin.' }];
    let c; try { c = DS.withAll(() => compileExpr(sp.o.expr, pars.map(p => p[0]))); } catch (e) { return [{ t: 'note', bad: !/Değişken bulunamadı/.test(e.message), text: 'Model ifadesi hatalı: ' + CH.esc(e.message) + (/Değişken bulunamadı/.test(e.message) ? '. İfadede veri setinizdeki bağımsız değişkenin adını kullanın (ör. <span class="mono">a + b * yas</span>) ve parametrelerin başlangıç değerlerini yazın.' : '') }]; }
    const rows = allRows().filter(r => validNum(Y, r)); const full = DS.active ? rows.map(r => DS.active[r]) : rows, y = nums(Y, rows);
    const fn = (P, i) => { P.forEach((v, j) => c.P[j] = v); return c.f(full[i]); }; const P0 = pars.map(p => parseNum(p[1], 1));
    if (!isFinite(fn(P0, 0))) return [{ t: 'note', text: 'Başlangıç değerlerinde model hesaplanamıyor (ör. log(0)); farklı değerler deneyin.' }];
    const valid = y.map((_, i) => isFinite(fn(P0, i))); const yi = y.filter((_, i) => valid[i]), map = y.map((_, i) => i).filter(i => valid[i]);
    const R = ST.nlr((P, i) => fn(P, map[i]), P0, yi.length, yi); const nm = pars.map(p => p[0]);
    return [{ t: 'table', title: 'Yineleme Geçmişi', head: [['Yineleme', 'Artık KT', ...nm]], rows: R.hist.slice(0, 30).map(h => [cell(h.it, 'rh'), fmtN(h.S, 6), ...h.P.map(v => fmtN(v, 6))]), rh: 1, foot: [DL`Göreli KT değişimi 1e-10'un altına düştüğünde durduruldu. ${R.hist.length - 1} başarılı adım.`] },
      { t: 'table', title: 'Parametre Tahminleri', head: [['Parametre', 'Tahmin', 'Std. hata', '%95 GA alt', '%95 GA üst']], rows: R.P.map((v, j) => [cell(nm[j], 'rh'), fmtN(v, 6), fmtN(R.se[j], 6), fmtN(R.lo[j], 6), fmtN(R.hi[j], 6)]), rh: 1 },
      { t: 'table', title: 'ANOVA', head: [['Kaynak', 'Kareler toplamı', 'sd', 'Kareler ort.']], rows: [[cell('Regresyon', 'rh'), fmtN(R.unc - R.S), nm.length, fmtN((R.unc - R.S) / nm.length)], [cell('Artık', 'rh'), fmtN(R.S), R.dfe, fmtN(R.mse)], [cell('Düzeltilmemiş toplam', 'rh'), fmtN(R.unc), yi.length, ''], [cell('Düzeltilmiş toplam', 'rh'), fmtN(R.sst), yi.length - 1, '']], rh: 1, foot: [DL`R² = 1 − (Artık KT) / (Düzeltilmiş KT) = ${R.r2.toFixed(4)}`] },
      ...(R.corr && nm.length > 1 ? [{ t: 'table', title: 'Parametre Tahminlerinin Korelasyonları', head: [['', ...nm]], rows: R.corr.map((r, i) => [cell(nm[i], 'rh'), ...Array.from(r, v => fmtN(v))]), rh: 1 }] : [])];
  }
};

/* ---------- zaman serisi ---------- */
const tsVals = it => { const v = allRows().map(r => it.col[r]); if (v.some(x => typeof x !== 'number' || DS.isMiss(it.v, x))) return null; return v; };
AN.tsacf = {
  title: 'Otokorelasyonlar (ACF / PACF)', group: G6.fc, icon: 'ρₖ', keys: 'otokorelasyon acf pacf kısmi zaman serisi ljung box',
  help: '<p><b>Ne zaman?</b> Bir zaman serisinin kendi geçmiş değerleriyle ilişkisini görmek, ARIMA model derecelerine (p, q) karar vermek ve artıkların beyaz gürültü olup olmadığını test etmek için. Vakalar zaman sırasına göre dizilmiş olmalıdır.</p>',
  fields: [{ key: 'v', label: 'Seri', multi: false, min: 1, numeric: true }], opts: [{ key: 'lags', label: 'En fazla gecikme', type: 'text', def: '16' }, { key: 'diff', label: 'Fark alma', type: 'select', def: '0', choices: [['0', 'Yok'], ['1', '1. fark'], ['2', '2. fark']] }],
  run(sp) {
    const it = DS.get(sp.f.v[0]); if (!it) return []; let x = tsVals(it); if (!x) return [{ t: 'note', text: 'Zaman serisinde eksik değer olmamalı (önce eksikleri doldurun).' }]; for (let i = 0; i < +sp.o.diff; i++) x = x.slice(1).map((v, t) => v - x[t]);
    const K = Math.min(parseInt(sp.o.lags) || 16, Math.floor(x.length / 2)), A = ST.acfTable(x, K), Pc = ST.pacf(x, K), se = 1 / Math.sqrt(x.length);
    return [{ t: 'table', title: 'Otokorelasyonlar', head: [['Gecikme', 'Otokorelasyon', 'Std. hataᵃ', 'Box-Ljung Q', 'sd', 'p', 'Kısmi otokorelasyon']], rows: A.map((r, i) => [cell(r.k, 'rh'), cell(fmtN(r.r), Math.abs(r.r) > 1.96 * r.se ? 'sig' : ''), fmtN(r.se), fmtN(r.q), r.k, fmtP(r.p), cell(fmtN(Pc[i]), Math.abs(Pc[i]) > 1.96 * se ? 'sig' : '')]), rh: 1, foot: ['a. Bartlett yaklaşımı (önceki otokorelasyonlar sıfırdan farklı varsayımıyla).', DL`Seri: ${it.v.name}${+sp.o.diff ? DL`, ${sp.o.diff}. fark` : ''}; n = ${x.length}.`] },
      { t: 'chart', title: 'ACF', svg: CH.acfbars(A.map(r => r.r), A.map(r => r.se), 'Otokorelasyon') }, { t: 'chart', title: 'PACF', svg: CH.acfbars(Pc, Pc.map(() => se), 'Kısmi otokorelasyon') }];
  }
};
AN.expsm = {
  title: 'Üstel Düzeltme', group: G6.fc, icon: 'ES', keys: 'üstel düzeltme exponential smoothing holt winters öngörü tahmin',
  help: '<p><b>Ne zaman?</b> Gelecek dönemleri öngörmek için. Basit: trend ve mevsimsellik yok; Holt: doğrusal trend; Winters: trend + toplamsal mevsimsellik (dönem uzunluğu gerekir). Parametreler hata kareler toplamını en küçükleyecek şekilde seçilir.</p>',
  fields: [{ key: 'v', label: 'Seri', multi: false, min: 1, numeric: true }], opts: [{ key: 'type', label: 'Model', type: 'select', def: 'simple', choices: [['simple', 'Basit'], ['holt', 'Holt doğrusal trend'], ['winters', 'Winters toplamsal']] }, { key: 'per', label: 'Mevsim dönemi (Winters)', type: 'text', def: '12' }, { key: 'h', label: 'Öngörü dönemi sayısı', type: 'text', def: '6' }],
  run(sp) {
    const it = DS.get(sp.f.v[0]); if (!it) return []; const y = tsVals(it); if (!y) return [{ t: 'note', text: 'Seride eksik değer olmamalı.' }]; const per = parseInt(sp.o.per) || 12, h = parseInt(sp.o.h) || 6;
    if (sp.o.type === 'winters' && y.length < 2 * per) return [{ t: 'note', text: 'Winters modeli için en az iki tam mevsim dönemi gerekir.' }];
    const r = ST.expSmooth(y, sp.o.type, per, h), nm = { simple: 'Basit', holt: 'Holt', winters: 'Winters toplamsal' }[sp.o.type];
    return [{ t: 'table', title: 'Model Parametreleri', head: [['Parametre', 'Tahmin']], rows: [[cell('Alfa (düzey)', 'rh'), fmtN(r.par.alpha, 4)], ...(sp.o.type !== 'simple' ? [[cell('Gama (trend)', 'rh'), fmtN(r.par.gamma, 4)]] : []), ...(sp.o.type === 'winters' ? [[cell('Delta (mevsim)', 'rh'), fmtN(r.par.delta, 4)]] : [])], rh: 1, foot: [DL`${nm} üstel düzeltme; parametreler SSE'yi en küçükleyecek biçimde seçildi.`] },
      { t: 'table', title: 'Uyum ve Öngörüler', head: [['', 'Değer']], rows: [[cell('RMSE', 'rh'), fmtN(r.rmse)], [cell('SSE', 'rh'), fmtN(r.sse)], ...r.fc.map((f, i) => [cell(DL`Öngörü t+${i + 1}`, 'rh'), `${fmtN(f)}  [${fmtN(r.fcLo[i])}, ${fmtN(r.fcHi[i])}]`])], rh: 1, foot: ['Öngörü aralıkları yaklaşık %95 aralıklardır.'] },
      { t: 'chart', title: DL`${DS.title(it.v)} — gözlenen, uyum ve öngörü`, svg: CH.tsplot(y, r.fit, r.fc, r.fcLo, r.fcHi, DS.title(it.v)) }];
  }
};
AN.arima = {
  title: 'ARIMA', group: G6.fc, icon: 'φθ', keys: 'arima ar ma box jenkins zaman serisi öngörü durağanlık',
  help: '<p><b>Ne zaman?</b> Box-Jenkins yaklaşımıyla bir zaman serisini modellemek ve öngörmek için. p: otoregresif derece, d: fark alma sayısı, q: hareketli ortalama derecesi. Önce ACF/PACF grafiklerine bakın.</p><p>Tahmin koşullu kareler toplamıyla yapılır; MA katsayıları SPSS gösterimindedir (θ işaretli).</p>',
  fields: [{ key: 'v', label: 'Seri', multi: false, min: 1, numeric: true }], opts: [{ key: 'p', label: 'p (AR)', type: 'text', def: '1' }, { key: 'd', label: 'd (fark)', type: 'text', def: '0' }, { key: 'q', label: 'q (MA)', type: 'text', def: '0' }, { key: 'c', label: 'Sabit terimi dahil et', def: true }, { key: 'h', label: 'Öngörü dönemi', type: 'text', def: '6' }],
  run(sp) {
    const it = DS.get(sp.f.v[0]); if (!it) return []; const y = tsVals(it); if (!y) return [{ t: 'note', text: 'Seride eksik değer olmamalı.' }]; const p = Math.min(5, parseInt(sp.o.p) || 0), d = Math.min(2, parseInt(sp.o.d) || 0), q = Math.min(5, parseInt(sp.o.q) || 0), h = parseInt(sp.o.h) || 6;
    if (y.length < p + q + d + 10) return [{ t: 'note', text: 'Bu model için seri çok kısa.' }];
    const r = ST.arima(y, p, d, q, h, sp.o.c), mn = DL`ARIMA(${p},${d},${q})`;
    return [{ t: 'table', title: 'Model İstatistikleri', head: [['Model', 'Durağan R²', 'R²', 'RMSE', 'MAPE', 'MAE', 'Normalleştirilmiş BIC', 'Ljung-Box Q', 'sd', 'p']], rows: [[cell(mn, 'rh'), fmtN(r.statR2), fmtN(r.r2), fmtN(r.rmse), fmtN(r.mape), fmtN(r.mae), fmtN(r.nbic), r.lb ? fmtN(r.lb.q) : '', r.lb ? r.lb.df : '', r.lb ? cell(fmtP(r.lb.p), r.lb.p < .05 ? 'lb' : '') : '']], rh: 1, foot: ['Ljung-Box p > .05: artıklarda kalan otokorelasyon yok (model yeterli).'] },
      { t: 'table', title: 'ARIMA Model Parametreleri', head: [['', 'Tahmin', 'SH', 't', 'p']], rows: r.names.map((nm, i) => [cell(nm, 'rh'), fmtN(r.P[i], 4), fmtN(r.se[i], 4), fmtN(r.t[i]), sigC(r.pv[i])]), rh: 1, foot: [sp.o.c ? 'Sabit, farkı alınmış serinin ortalamasıdır.' : ''] },
      { t: 'table', title: 'Öngörüler', head: [['Dönem', 'Öngörü', 'AGS (%95)', 'ÜGS (%95)']], rows: r.fc.map((f, i) => [cell(`t+${i + 1}`, 'rh'), fmtN(f), fmtN(r.fLo[i]), fmtN(r.fHi[i])]), rh: 1 },
      { t: 'chart', title: `${DS.title(it.v)} — ${mn}`, svg: CH.tsplot(y, r.fitted, r.fc, r.fLo, r.fHi, DS.title(it.v)) }, { t: 'chart', title: 'Artıkların ACF\'si', svg: CH.acfbars(ST.acf(r.resid.slice(p), Math.min(16, Math.floor(r.m / 3))), new Array(Math.min(16, Math.floor(r.m / 3))).fill(1 / Math.sqrt(r.m)), 'Artık ACF') }];
  }
};

/* ---------- makine öğrenmesi ---------- */
function mlPrep(sp) { const Y = DS.get(sp.f.dep[0]), fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y || (!fac.length && !cov.length)) return null;
  const rows = allRows().filter(r => okRow(Y, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))); const isCat = Y.v.measure !== 'scale' || Y.v.type === 'string'; let y, labels; if (isCat) { const f = factorInfo(Y, rows); y = f.codes; labels = f.labels; } else y = nums(Y, rows); return { Y, fac, cov, rows, isCat, y, labels }; }
AN.tree = {
  title: 'Karar Ağacı (CRT)', group: G6.ml, icon: '⑂', keys: 'karar ağacı decision tree crt cart sınıflandırma regresyon ağacı gini',
  help: '<p><b>Ne zaman?</b> Bir sonucu (kategorik veya sürekli) en iyi ayıran kuralları, anlaşılır bir ağaç biçiminde bulmak için. CRT her adımda ikili bölme yapar (Gini / en küçük kareler).</p><p>Varsayılanlar SPSS\'tekiyle aynıdır: en çok derinlik 5, ana düğüm ≥ 100, çocuk düğüm ≥ 50 vaka.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı (hedef)', multi: false, min: 1 }, { key: 'fac', label: 'Kategorik yordayıcılar', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Sürekli yordayıcılar', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'depth', label: 'En çok derinlik', type: 'text', def: '5' }, { key: 'minP', label: 'En az ana düğüm', type: 'text', def: '100' }, { key: 'minC', label: 'En az çocuk düğüm', type: 'text', def: '50' }],
  run(sp) {
    const M = mlPrep(sp); if (!M) return [{ t: 'note', text: 'Bağımlı değişken ve en az bir yordayıcı ekleyin.' }]; const its = [...M.fac, ...M.cov], types = [...M.fac.map(() => 'cat'), ...M.cov.map(() => 'num')];
    const X = M.rows.map(r => its.map((it, j) => types[j] === 'cat' ? String(it.col[r]) : it.col[r])); const T = ST.crt(X, types, M.y, M.isCat, { maxDepth: parseInt(sp.o.depth) || 5, minParent: parseInt(sp.o.minP) || 100, minChild: parseInt(sp.o.minC) || 50 });
    const edge = (n, i) => { const s = n.split, it = its[s.j]; if (s.type === 'le') return `${it.v.name} ${i ? '>' : '≤'} ${+s.v.toFixed(3)}`; const lv = [...s.set].map(v => DS.lab(it.v, it.v.type === 'numeric' ? +v : v)); return i ? `${it.v.name} ∉ {${lv.join(', ')}}` : `${it.v.name} ∈ {${lv.join(', ')}}`; };
    const body = n => M.isCat ? [DL`Tahmin: ${M.labels[n.pred]}`, ...n.c.slice(0, 2).map((v, k) => `${M.labels[k]}: %${pct(v, n.n)}`)] : [DL`Ort. = ${n.mean.toFixed(3)}`, DL`SS = ${n.sd.toFixed(3)}`];
    const out = [{ t: 'table', title: 'Model Özeti', head: [['', 'Değer']], rows: [[cell('Büyütme yöntemi', 'rh'), 'CRT'], [cell('Bağımlı değişken', 'rh'), DS.title(M.Y.v)], [cell('Düğüm sayısı', 'rh'), T.nodes], [cell('Uç düğüm sayısı', 'rh'), T.leaves.length], [cell('Derinlik', 'rh'), Math.max(...T.leaves.map(l => l.depth))], [cell('N', 'rh'), M.rows.length]], rh: 1 },
      { t: 'chart', wide: true, title: 'Ağaç diyagramı', svg: CH.tree(T.root, { edge, body }) },
      { t: 'table', title: 'Risk', head: [['Tahmin', 'SH']], rows: [[fmtN(T.risk), fmtN(T.rse)]], rh: 0, foot: [M.isCat ? 'Yanlış sınıflama oranı (yeniden yerine koyma).' : 'Ortalama hata karesi.'] }];
    if (M.isCat) out.push(confTable('Sınıflama', M.labels, M.y, T.pred));
    out.push({ t: 'table', title: 'Bağımsız Değişken Önemi', head: [['', 'Önem', 'Normalleştirilmiş önem']], rows: its.map((it, j) => ({ it, v: T.importance[j], nv: T.normImp[j] })).sort((a, b) => b.v - a.v).map(r => [cell(DS.title(r.it.v), 'rh'), fmtN(r.v, 4), r.nv.toFixed(1) + '%']), rh: 1 });
    return out;
  }
};
AN.knn = {
  title: 'En Yakın Komşu (KNN)', group: G6.ml, icon: 'k·', keys: 'en yakın komşu knn k nearest neighbor sınıflandırma',
  help: '<p><b>Ne zaman?</b> Bir vakayı, yordayıcılarda kendisine en benzeyen k vakanın sınıfına göre tahmin etmek için. Yordayıcılar otomatik standartlaştırılır; veri eğitim ve test kümelerine ayrılır.</p>',
  fields: [{ key: 'dep', label: 'Hedef', multi: false, min: 1 }, { key: 'cov', label: 'Yordayıcılar (sürekli)', multi: true, min: 1, numeric: true }],
  opts: [{ key: 'k', label: 'k (komşu sayısı)', type: 'text', def: '3' }, { key: 'hold', label: 'Test kümesi yüzdesi', type: 'text', def: '30' }, { key: 'seed', label: 'Tohum', type: 'text', def: '20261216' }],
  run(sp) {
    const M = mlPrep(sp); if (!M) return []; const k = parseInt(sp.o.k) || 3, Z = stdCols(M.cov.map(it => nums(it, M.rows))), X = M.rows.map((_, i) => Z.map(c => c[i])), Pt = partition(X.length, parseFloat(sp.o.hold) || 30, parseInt(sp.o.seed) || 1);
    const pr = ST.knn(Pt.tr.map(i => X[i]), Pt.tr.map(i => M.y[i]), Pt.te.map(i => X[i]), k, M.isCat), out = [{ t: 'table', title: 'Bölümleme', head: [['', 'N', '%']], rows: [[cell('Eğitim', 'rh'), Pt.tr.length, pct(Pt.tr.length, X.length)], [cell('Test', 'rh'), Pt.te.length, pct(Pt.te.length, X.length)]], rh: 1, foot: [DL`k = ${k}; Öklid uzaklığı; yordayıcılar z puanına dönüştürüldü.`] }];
    if (M.isCat) { const ct = confTable('Sınıflama (test kümesi)', M.labels, Pt.te.map(i => M.y[i]), pr); out.push(ct); out.push({ t: 'apa', text: DL`k = ${k} en yakın komşu modeli test kümesindeki vakaların yüzde ${(100 * ct.acc).toFixed(1)} kadarını doğru sınıflandırmıştır.` }); }
    else { const e = Pt.te.map((i, q) => (M.y[i] - pr[q]) ** 2); out.push({ t: 'table', title: 'Test Kümesi Hatası', head: [['RMSE']], rows: [[fmtN(Math.sqrt(ST.mean(e)))]], rh: 0 }); }
    return out;
  }
};
AN.mlp = {
  title: 'Yapay Sinir Ağı (Çok Katmanlı Algılayıcı)', group: G6.ml, icon: '⊛', keys: 'yapay sinir ağı neural network mlp çok katmanlı algılayıcı derin öğrenme sınıflandırma',
  help: '<p><b>Ne zaman?</b> Yordayıcılar ile hedef arasındaki doğrusal olmayan ilişkileri öğrenerek tahmin yapmak için. Tek gizli katmanlı ağ (tanh), sınıflamada softmax çıkış; veri eğitim/test olarak ayrılır, sonuç tohumla tekrarlanabilir.</p><p>Değişken önemi permütasyon yöntemiyle (test hatasındaki artış) hesaplanır.</p>',
  fields: [{ key: 'dep', label: 'Hedef', multi: false, min: 1 }, { key: 'fac', label: 'Faktörler', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Kovaryatlar', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'hid', label: 'Gizli birim sayısı (boş = otomatik)', type: 'text', def: '' }, { key: 'ep', label: 'Eğitim turu (epoch)', type: 'text', def: '300' }, { key: 'hold', label: 'Test kümesi yüzdesi', type: 'text', def: '30' }, { key: 'seed', label: 'Tohum', type: 'text', def: '20261216' }],
  run(sp) {
    const M = mlPrep(sp); if (!M) return [{ t: 'note', text: 'Hedef ve en az bir yordayıcı ekleyin.' }]; if (M.rows.length > 5000) return [{ t: 'note', text: 'Tarayıcıda eğitim için en çok 5000 vaka desteklenir.' }];
    const Fc = M.fac.map(it => indicator(factorInfo(it, M.rows), false)), Zc = stdCols(M.cov.map(it => nums(it, M.rows))), cols = [...Zc, ...Fc.flatMap(f => f.cols)], names = [...M.cov.map(i => i.v.name), ...Fc.flatMap(f => f.names)], X = M.rows.map((_, i) => cols.map(c => c[i])), Pt = partition(X.length, parseFloat(sp.o.hold) || 30, parseInt(sp.o.seed) || 1), K = M.isCat ? M.labels.length : 1;
    const net = ST.mlp(Pt.tr.map(i => X[i]), Pt.tr.map(i => M.y[i]), M.isCat, K, { seed: parseInt(sp.o.seed) || 1, epochs: Math.min(2000, parseInt(sp.o.ep) || 300), hidden: parseInt(sp.o.hid) || undefined });
    const Xte = Pt.te.map(i => X[i]), yte = Pt.te.map(i => M.y[i]), Xtr = Pt.tr.map(i => X[i]), ytr = Pt.tr.map(i => M.y[i]), err = (Xs, ys) => { const p = net.predict(Xs); return M.isCat ? p.filter((v, i) => v !== ys[i]).length / ys.length : Math.sqrt(ST.mean(p.map((v, i) => (v - ys[i]) ** 2))); };
    const eTr = err(Xtr, ytr), eTe = err(Xte, yte), r = ST.rng(7); const groups = [...M.cov.map((it, i) => ({ nm: DS.title(it.v), idx: [i] })), ...Fc.map((f, k) => ({ nm: DS.title(M.fac[k].v), idx: f.cols.map((_, q) => M.cov.length + Fc.slice(0, k).reduce((s, g) => s + g.cols.length, 0) + q) }))];
    const imp = groups.map(g => { const perm = Xte.map(x => x.slice()); const ord = Xte.map((_, i) => i).sort(() => r() - .5); perm.forEach((x, i) => g.idx.forEach(j => x[j] = Xte[ord[i]][j])); return Math.max(0, err(perm, yte) - eTe); }), mi = Math.max(...imp) || 1;
    const out = [{ t: 'table', title: 'Ağ Bilgisi', head: [['', 'Değer']], rows: [[cell('Girdi birimleri', 'rh'), cols.length], [cell('Gizli katman', 'rh'), DL`1 katman, ${net.H} birim (tanh)`], [cell('Çıkış', 'rh'), M.isCat ? DL`${K} birim (softmax, çapraz entropi)` : '1 birim (özdeşlik, kareler toplamı)'], [cell('Eğitim / test', 'rh'), `${Pt.tr.length} / ${Pt.te.length}`], [cell('Optimizasyon', 'rh'), DL`Adam, ${net.loss.length} tur, tohum ${sp.o.seed}`]], rh: 1 },
      { t: 'table', title: 'Model Özeti', head: [['', M.isCat ? 'Yanlış tahmin %' : 'RMSE']], rows: [[cell('Eğitim', 'rh'), M.isCat ? (100 * eTr).toFixed(1) + '%' : fmtN(eTr)], [cell('Test', 'rh'), M.isCat ? (100 * eTe).toFixed(1) + '%' : fmtN(eTe)]], rh: 1, foot: [DL`Son eğitim kaybı: ${net.loss[net.loss.length - 1].toFixed(4)}.`] }];
    if (M.isCat) out.push(confTable('Sınıflama (test kümesi)', M.labels, yte, net.predict(Xte)));
    out.push({ t: 'table', title: 'Bağımsız Değişken Önemi', head: [['', 'Önem', 'Normalleştirilmiş']], rows: groups.map((g, i) => ({ g, v: imp[i] })).sort((a, b) => b.v - a.v).map(o => [cell(o.g.nm, 'rh'), fmtN(o.v, 4), (100 * o.v / mi).toFixed(1) + '%']), rh: 1, foot: ['Permütasyon önemi: değişken karıştırıldığında test hatasındaki artış.'] });
    out.push({ t: 'chart', title: 'Eğitim kaybı', svg: CH.lines(net.loss.filter((_, i) => i % Math.ceil(net.loss.length / 40) === 0).map((_, i) => String(i * Math.ceil(net.loss.length / 40))), [{ name: 'Kayıp', values: net.loss.filter((_, i) => i % Math.ceil(net.loss.length / 40) === 0) }], 'Tur', 'Kayıp', '') });
    return out;
  }
};
AN.autoclus = {
  title: 'Otomatik Küme Sayısı (iki aşamalı benzeri)', group: G6.ml, icon: '◎?', keys: 'iki aşamalı twostep küme sayısı bic otomatik kümeleme',
  help: '<p><b>Ne zaman?</b> Küme sayısını veriye bırakmak için. 1–15 küme için k-ortalamalar çözümleri bulunur, Schwarz Bayes Ölçütü (BIC) ve BIC değişim oranlarıyla en uygun sayı önerilir. SPSS TwoStep\'in log-olabilirlik uzaklığı yerine Öklid uzaklığı kullanılır; yalnızca sürekli değişkenler.</p>',
  fields: [{ key: 'vars', label: 'Sürekli değişkenler', multi: true, min: 1, numeric: true }], opts: [{ key: 'kmax', label: 'En çok küme', type: 'text', def: '10' }],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), D = clusterData(its, true), n = D.P.length, p = its.length, K = Math.min(15, parseInt(sp.o.kmax) || 10); if (n < 20) return [{ t: 'note', text: 'En az 20 vaka gerekir.' }];
    const R = []; for (let k = 1; k <= K; k++) { const r = k === 1 ? { wss: D.P.reduce((s, x) => s + x.reduce((a, v) => a + v * v, 0), 0), sizes: [n] } : ST.kmeans(D.P, k); R.push({ k, wss: r.wss, bic: n * Math.log(r.wss / n) + k * p * Math.log(n), sizes: r.sizes }); }
    R.forEach((r, i) => { r.dB = i ? r.bic - R[i - 1].bic : null; r.ratio = i > 1 ? r.dB / R[1].dB : null; r.dist = i < R.length - 1 ? (R[i].wss - (R[i + 1] ? R[i + 1].wss : 0)) : null; });
    for (let i = 1; i < R.length - 1; i++) R[i].dr = (R[i - 1].wss - R[i].wss) / Math.max(1e-12, R[i].wss - R[i + 1].wss);
    let best = R.slice(1, -1).filter(r => r.ratio === null || r.ratio > .04).reduce((a, b) => (b.dr || 0) > (a.dr || 0) ? b : a, R[1]);
    return [{ t: 'table', title: 'Otomatik Kümeleme', head: [['Küme sayısı', 'BIC', 'BIC değişimi', 'BIC değişim oranı', 'Uzaklık ölçüleri oranı']], rows: R.map(r => [cell(r.k, 'rh'), fmtN(r.bic), r.dB === null ? '' : fmtN(r.dB), r.ratio === null ? '' : fmtN(r.ratio), cell(r.dr ? fmtN(r.dr) : '', r === best ? 'sig' : '')]), rh: 1, foot: [DL`Önerilen küme sayısı: ${best.k} (en büyük uzaklık ölçüleri oranı). Değişkenler standartlaştırıldı.`] },
      { t: 'table', title: DL`Küme Büyüklükleri (${best.k} küme)`, head: [['', 'N', '%']], rows: best.sizes.map((s, i) => [cell(DL`Küme ${i + 1}`, 'rh'), s, pct(s, n)]), rh: 1, foot: ['Kalıcı üyelik için K-ortalamalar kümelemeyi bu küme sayısıyla çalıştırıp üyeliği kaydedin.'] }];
  }
};

/* ---------- eksik değerler ---------- */
AN.mva = {
  title: 'Eksik Değer Analizi', group: G6.miss, icon: '∅', keys: 'eksik değer analizi missing value little mcar örüntü em',
  help: '<p><b>Ne zaman?</b> Eksik verinin miktarını ve örüntüsünü görmek, eksikliğin tamamen rastgele (MCAR) olup olmadığını Little testiyle sınamak için. <i>p</i> > .05 ise MCAR varsayımı reddedilmez.</p>',
  fields: [{ key: 'vars', label: 'Sürekli değişkenler', multi: true, min: 2, numeric: true }], opts: [],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), n = DS.n(), Y = allRows().map(r => its.map(it => validNum(it, r) ? it.col[r] : null));
    const out = [{ t: 'table', title: 'Tek Değişkenli İstatistikler', head: [['', 'N', 'Ortalama', 'Std. sapma', { v: 'Eksik', cs: 2, cls: 'grp' }], ['', '', '', '', 'Sayı', 'Yüzde']], rows: its.map((it, j) => { const v = Y.map(r => r[j]).filter(x => x !== null), d = ST.describe(v); return [cell(DS.title(it.v), 'rh'), d.n, fmtN(d.mean), fmtN(d.sd), n - d.n, pct(n - d.n, n)]; }), rh: 1 }];
    if (Y.every(r => r.every(v => v !== null))) { out.push({ t: 'apa', text: 'Seçilen değişkenlerde eksik değer bulunmamaktadır.' }); return out; }
    const L = ST.littleMCAR(Y.filter(r => r.some(v => v !== null)));
    out.push({ t: 'table', title: 'Eksik Değer Örüntüleri (en sık 15)', head: [['Örüntü', 'Vaka sayısı', '%', ...its.map(it => it.v.name)]], rows: L.patterns.slice(0, 15).map((p, i) => [cell(i + 1, 'rh'), p.n, pct(p.n, n), ...[...p.k].map(c => c === '1' ? '' : cell('X', 'lb'))]), rh: 1, foot: ['X: eksik.'] });
    out.push({ t: 'table', title: 'EM Ortalamaları', head: [['', ...its.map(it => it.v.name)]], rows: [[cell('Ortalama', 'rh'), ...L.mu.map(v => fmtN(v))]], rh: 1, foot: [DL`Little MCAR testi: χ² = ${L.chi.toFixed(3)}, sd = ${L.df}, p = ${fmtP(L.p)}`] });
    out.push({ t: 'apa', text: DL`Little'ın MCAR testi ${L.p < .05 ? 'anlamlıdır; eksik verinin tamamen rastgele dağıldığı varsayımı reddedilmiştir' : 'anlamlı değildir; eksik verinin tamamen rastgele dağıldığı (MCAR) varsayılabilir'}, χ²(${L.df}) = ${apaN(L.chi)}, ${apaP(L.p)}.` });
    return out;
  }
};
AN.mi = {
  title: 'Çoklu Atama ve Havuzlanmış Regresyon', group: G6.miss, icon: 'm×', keys: 'çoklu atama multiple imputation mice fcs rubin havuzlama eksik veri',
  help: '<p><b>Ne zaman?</b> Eksik veriyi tek bir değerle doldurmak yerine belirsizliği yansıtan <i>m</i> tamamlanmış veri seti üretmek ve analiz sonuçlarını Rubin kurallarıyla birleştirmek için.</p><p>Yöntem: koşullu eşitlikler (FCS), doğrusal regresyon + parametre belirsizliği. Havuzlanmış doğrusal regresyon için bağımlı ve yordayıcıları seçin.</p>',
  fields: [{ key: 'vars', label: 'Atama modeline girecek sürekli değişkenler', multi: true, min: 2, numeric: true }, { key: 'dep', label: 'Havuzlanmış regresyon: bağımlı (isteğe bağlı)', multi: false, min: 0, opt: true, numeric: true }, { key: 'ind', label: 'Havuzlanmış regresyon: yordayıcılar', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'm', label: 'Atama sayısı (m)', type: 'text', def: '5' }, { key: 'it', label: 'Yineleme', type: 'text', def: '10' }, { key: 'seed', label: 'Tohum', type: 'text', def: '20261216' }],
  actions: [{ label: 'Atanmış veri setlerini indir (.csv, Imputation_ sütunlu)', fn: sp => { const its = sp.f.vars.map(DS.get).filter(Boolean), rows = allRows(), Y = rows.map(r => its.map(it => validNum(it, r) ? it.col[r] : null)), sets = ST.mice(Y, parseInt(sp.o.m) || 5, parseInt(sp.o.it) || 10, parseInt(sp.o.seed) || 1); const lines = ['Imputation_,vaka,' + its.map(i => i.v.name).join(',')]; Y.forEach((r, i) => lines.push(`0,${i + 1},` + r.map(v => v ?? '').join(','))); sets.forEach((s, k) => s.forEach((r, i) => lines.push(`${k + 1},${i + 1},` + r.map(v => +v.toFixed(6)).join(',')))); download('atanmis_veri.csv', '﻿' + lines.join('\n'), 'text/csv'); APP.toast('Atanmış veri setleri indirildi.'); } }],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), m = Math.min(50, parseInt(sp.o.m) || 5), rows = allRows(), Y = rows.map(r => its.map(it => validNum(it, r) ? it.col[r] : null));
    const miss = its.map((_, j) => Y.filter(r => r[j] === null).length); if (!miss.some(v => v)) return [{ t: 'note', text: 'Seçilen değişkenlerde eksik değer yok.' }];
    if (Y.some(r => r.every(v => v === null))) return [{ t: 'note', text: 'Bazı vakalarda tüm değişkenler eksik; bu vakaları filtreleyin.' }];
    const sets = ST.mice(Y, m, parseInt(sp.o.it) || 10, parseInt(sp.o.seed) || 1), out = [];
    out.push({ t: 'table', title: 'Atama Özeti', head: [['Değişken', 'Eksik N', 'Eksik %', 'Gözlenen ort.', 'Havuzlanmış ort.', 'Havuzlanmış SH']], rows: its.map((it, j) => { const obs = Y.map(r => r[j]).filter(v => v !== null), est = sets.map(s => ST.mean(s.map(r => r[j]))), vr = sets.map(s => ST.variance(s.map(r => r[j])) / s.length), R = ST.rubin(est, vr); return [cell(DS.title(it.v), 'rh'), miss[j], pct(miss[j], rows.length), fmtN(ST.mean(obs)), fmtN(R.est), fmtN(R.se)]; }), rh: 1, foot: [DL`${m} atama, ${sp.o.it} yineleme, tohum ${sp.o.seed}. Yöntem: FCS (doğrusal regresyon, posterior parametre çekimi).`] });
    const D = sp.f.dep && sp.f.dep[0], I = (sp.f.ind || []).filter(n => n !== D);
    if (D && I.length) { const jd = its.findIndex(i => i.v.name === D), ji = I.map(n => its.findIndex(i => i.v.name === n)); if (jd < 0 || ji.some(j => j < 0)) out.push({ t: 'note', text: 'Havuzlanmış regresyondaki değişkenler atama modelinde de yer almalı.' });
      else { const fits = sets.map(s => ST.linreg(s.map(r => r[jd]), s.map(r => ji.map(j => r[j])), I)); const pooled = fits[0].coefs.map((_, c) => ST.rubin(fits.map(f => f.coefs[c].b), fits.map(f => f.coefs[c].se ** 2)));
        out.push({ t: 'table', title: DL`Havuzlanmış Doğrusal Regresyon — ${D}`, head: [['', 'B', 'SH', 't', 'sd', 'p', 'Eksik bilgi oranı']], rows: pooled.map((r, c) => [cell(fits[0].coefs[c].name, 'rh'), fmtN(r.est), fmtN(r.se), fmtN(r.t), fmtN(r.df, 1), sigC(2 * (1 - ST.pt(Math.abs(r.t), r.df))), fmtN(r.fmi)]), rh: 1, foot: ['Rubin (1987) kurallarıyla birleştirilmiştir; serbestlik derecesi Rubin formülüyle.'] }); } }
    return out;
  }
};

/* ---------- ölçekleme ---------- */
AN.corresp = {
  title: 'Uyum Analizi', group: G6.sc, icon: '⊕', keys: 'uyum analizi correspondence analysis çapraz tablo harita boyut',
  help: '<p><b>Ne zaman?</b> İki kategorik değişkenin kategorileri arasındaki ilişkiyi iki boyutlu bir harita üzerinde görmek için (ör. fakülte × tercih edilen kariyer). Haritada yakın noktalar benzer profillere sahiptir.</p>',
  fields: [{ key: 'row', label: 'Satır değişkeni', multi: false, min: 1 }, { key: 'col', label: 'Sütun değişkeni', multi: false, min: 1 }], opts: [],
  run(sp) {
    const A = DS.get(sp.f.row[0]), B = DS.get(sp.f.col[0]); if (!A || !B) return []; const rows = allRows().filter(r => okRow(A, r) && okRow(B, r)), ra = factorInfo(A, rows), cb = factorInfo(B, rows); if (ra.L < 3 && cb.L < 3) return [{ t: 'note', text: 'En az bir değişkende 3 veya daha fazla kategori olmalı.' }];
    const T = ra.labels.map(() => cb.labels.map(() => 0)); ra.codes.forEach((c, i) => T[c][cb.codes[i]]++); const C = ST.correspondence(T), K = C.s.length; let cum = 0;
    return [{ t: 'table', title: 'Özet', head: [['Boyut', 'Tekil değer', 'Atalet', 'Ki-kare', 'p', 'Açıklanan atalet', 'Birikimli']], rows: [...C.s.map((s, k) => { cum += C.prop[k]; return [cell(k + 1, 'rh'), fmtN(s), fmtN(C.inertia[k]), '', '', fmtN(C.prop[k]), fmtN(cum)]; }), [cell('Toplam', 'rh'), '', fmtN(C.tot), fmtN(C.chi), sigC(C.p), '1.000', '1.000']], rh: 1, sep: [K] },
      { t: 'table', title: 'Satır Noktalarına Genel Bakış', head: [[DS.title(A.v), 'Kütle', 'Boyut 1', ...(K > 1 ? ['Boyut 2'] : [])]], rows: ra.labels.map((l, i) => [cell(l, 'rh'), fmtN(C.rowMass[i]), fmtN(C.rowSc[i][0]), ...(K > 1 ? [fmtN(C.rowSc[i][1])] : [])]), rh: 1, foot: ['Simetrik normalleştirme.'] },
      { t: 'table', title: 'Sütun Noktalarına Genel Bakış', head: [[DS.title(B.v), 'Kütle', 'Boyut 1', ...(K > 1 ? ['Boyut 2'] : [])]], rows: cb.labels.map((l, j) => [cell(l, 'rh'), fmtN(C.colMass[j]), fmtN(C.colSc[j][0]), ...(K > 1 ? [fmtN(C.colSc[j][1])] : [])]), rh: 1 },
      ...(K > 1 ? [{ t: 'chart', title: 'Satır ve sütun noktaları (simetrik normalleştirme)', svg: CH.labeled([...ra.labels.map((l, i) => ({ x: C.rowSc[i][0], y: C.rowSc[i][1], label: l, g: 0 })), ...cb.labels.map((l, j) => ({ x: C.colSc[j][0], y: C.colSc[j][1], label: l, g: 1 }))], 'Boyut 1', 'Boyut 2') }] : []),
      { t: 'apa', text: DL`${titleL(A.v)} ile ${titleL(B.v)} arasındaki ilişki uyum analiziyle incelenmiştir; değişkenler ${C.p < .05 ? 'ilişkilidir' : 'ilişkili değildir'}, χ²(${C.df}) = ${apaN(C.chi)}, ${apaP(C.p)}. İlk ${Math.min(2, K)} boyut toplam ataletin yüzde ${(100 * C.prop.slice(0, 2).reduce((a, b) => a + b, 0)).toFixed(1)} kadarını açıklamaktadır.` }];
  }
};
AN.mds = {
  title: 'Çok Boyutlu Ölçekleme (klasik)', group: G6.sc, icon: '⋰', keys: 'çok boyutlu ölçekleme mds multidimensional scaling algı haritası uzaklık',
  help: '<p><b>Ne zaman?</b> Değişkenler (veya vakalar) arasındaki benzerlikleri iki boyutlu bir haritada göstermek için. Klasik (Torgerson) ölçekleme kullanılır; Kruskal stres değeri uyumu gösterir (< .10 iyi, < .20 kabul edilebilir).</p>',
  fields: [{ key: 'vars', label: 'Değişkenler (en az 3)', multi: true, min: 3, numeric: true }, { key: 'lab', label: 'Vaka etiketi (vaka modunda)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'mode', label: 'Uzaklıklar', type: 'select', def: 'vars', choices: [['vars', 'Değişkenler arasında (1 − r)'], ['cases', 'Vakalar arasında (Öklid, z puanları; ≤ 150 vaka)']] }],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), rows = listwise(its); let D, labels;
    if (sp.o.mode === 'vars') { const R = ST.corrMat(its.map(it => nums(it, rows))); D = R.map(r => r.map(v => Math.sqrt(Math.max(0, 2 * (1 - v))))); labels = its.map(it => it.v.name); }
    else { if (rows.length > 150) return [{ t: 'note', text: 'Vaka modunda en çok 150 vaka desteklenir; filtre kullanın.' }]; const Z = stdCols(its.map(it => nums(it, rows))), P = rows.map((_, i) => Z.map(c => c[i])); D = P.map(a => P.map(b => Math.sqrt(a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0)))); const L = sp.f.lab && sp.f.lab[0] ? DS.get(sp.f.lab[0]) : null; labels = rows.map(r => L ? DS.lab(L.v, L.col[r]) : r + 1); }
    const R = ST.cmds(D, 2);
    return [{ t: 'table', title: 'Uyum', head: [['Kruskal stres-1', 'İlk özdeğerler']], rows: [[cell(fmtN(R.stress), R.stress < .1 ? 'sig' : R.stress > .2 ? 'lb' : ''), R.eig.map(v => v.toFixed(3)).join(', ')]], rh: 0 },
      { t: 'table', title: 'Uyarıcı Koordinatları', head: [['', 'Boyut 1', 'Boyut 2']], rows: labels.slice(0, 60).map((l, i) => [cell(l, 'rh'), fmtN(R.X[i][0]), fmtN(R.X[i][1])]), rh: 1 },
      { t: 'chart', title: 'İki boyutlu yapılandırma', svg: CH.labeled(R.X.map((x, i) => ({ x: x[0], y: x[1], label: labels.length <= 60 ? labels[i] : undefined, g: 0 })), 'Boyut 1', 'Boyut 2') }];
  }
};
AN.dist = {
  title: 'Uzaklıklar (yakınlık matrisi)', group: G6.sc, icon: 'dᵢⱼ', keys: 'uzaklık yakınlık proximity distance öklid benzerlik matris',
  help: '<p>Değişkenler ya da vakalar arasındaki uzaklık/benzerlik matrisini hesaplar (Öklid, kare Öklid, Pearson korelasyonu, kosinüs).</p>',
  fields: [{ key: 'vars', label: 'Değişkenler', multi: true, min: 2, numeric: true }],
  opts: [{ key: 'between', label: 'Arasında', type: 'select', def: 'vars', choices: [['vars', 'Değişkenler'], ['cases', 'Vakalar (≤ 40)']] }, { key: 'm', label: 'Ölçü', type: 'select', def: 'euc', choices: [['euc', 'Öklid uzaklığı'], ['sq', 'Kare Öklid'], ['r', 'Pearson korelasyonu (benzerlik)'], ['cos', 'Kosinüs (benzerlik)']] }, { key: 'z', label: 'Önce z puanına dönüştür', def: false }],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), rows = listwise(its); let cols = its.map(it => nums(it, rows)); if (sp.o.z) cols = stdCols(cols); let items, labels;
    if (sp.o.between === 'vars') { items = cols; labels = its.map(i => i.v.name); } else { if (rows.length > 40) return [{ t: 'note', text: 'Vakalar arası matris en çok 40 vaka için gösterilir; filtre kullanın.' }]; items = rows.map((_, i) => cols.map(c => c[i])); labels = rows.map(r => 'Vaka ' + (r + 1)); }
    const f = { euc: (a, b) => Math.sqrt(a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0)), sq: (a, b) => a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0), r: (a, b) => ST.pearson(a, b).r, cos: (a, b) => a.reduce((s, v, j) => s + v * b[j], 0) / Math.sqrt(a.reduce((s, v) => s + v * v, 0) * b.reduce((s, v) => s + v * v, 0)) }[sp.o.m];
    return [{ t: 'table', title: 'Yakınlık Matrisi', head: [['', ...labels]], rows: items.map((a, i) => [cell(labels[i], 'rh'), ...items.map(b => fmtN(f(a, b)))]), rh: 1, foot: [{ euc: 'Öklid uzaklığı', sq: 'Kare Öklid uzaklığı', r: 'Pearson korelasyonu', cos: 'Kosinüs benzerliği' }[sp.o.m] + (sp.o.z ? ' (z puanları).' : '.')] }];
  }
};

/* ---------- çeşitli testler ve tablolar ---------- */
AN.runs = {
  title: 'Runs (Akış) Testi', group: G6.np, icon: 'R', keys: 'runs akış testi rastgelelik dizi',
  help: '<p><b>Ne zaman?</b> Bir değişkenin değerlerinin sıralamasının rastgele olup olmadığını test etmek için. Değerler kesme noktasına göre iki gruba ayrılır ve ardışık grup sayısı incelenir.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }], opts: [{ key: 'cut', label: 'Kesme noktası', type: 'select', def: 'median', choices: [['median', 'Medyan'], ['mean', 'Ortalama'], ['mode', 'Mod']] }],
  run(sp) { const R = sp.f.vars.map(DS.get).filter(Boolean).map(it => { const x = allRows().filter(r => validNum(it, r)).map(r => it.col[r]), d = ST.describe(x); return { it, r: ST.runsTest(x, sp.o.cut === 'mean' ? d.mean : sp.o.cut === 'mode' ? d.mode : d.median) }; });
    return [{ t: 'table', title: 'Runs Testi', head: [['', 'Test değeri', 'Vakalar < test değeri', 'Vakalar ≥ test değeri', 'Toplam', 'Akış sayısı', 'z', 'p']], rows: R.map(x => [cell(DS.title(x.it.v), 'rh'), fmtN(x.r.cut), x.r.n0, x.r.n1, x.r.n, x.r.R, fmtN(x.r.z), sigC(x.r.p)]), rh: 1, foot: ['N < 50 olduğunda süreklilik düzeltmesi uygulanır.'] }]; }
};
AN.ratio = {
  title: 'Oran İstatistikleri', group: G6.desc, icon: 'a/b', keys: 'oran istatistikleri ratio statistics cod prd değerleme',
  help: '<p>İki sayısal değişkenin oranının (pay/payda) betimsel istatistiklerini verir: ortalama, medyan, ağırlıklı ortalama, dağılım katsayısı (COD) ve fiyat ilişkili farklılık (PRD).</p>',
  fields: [{ key: 'num', label: 'Pay', multi: false, min: 1, numeric: true }, { key: 'den', label: 'Payda', multi: false, min: 1, numeric: true }, { key: 'g', label: 'Grup (isteğe bağlı)', multi: false, min: 0, opt: true }], opts: [],
  run(sp) { const N_ = DS.get(sp.f.num[0]), D_ = DS.get(sp.f.den[0]), G_ = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null; const rows = allRows().filter(r => validNum(N_, r) && validNum(D_, r) && D_.col[r] !== 0 && (!G_ || okRow(G_, r)));
    const grs = groupRows(G_, rows), stat = rr => { const a = nums(N_, rr), b = nums(D_, rr), q = a.map((v, i) => v / b[i]), d = ST.describe(q), wm = ST.sum(a) / ST.sum(b), cod = 100 * ST.mean(q.map(v => Math.abs(v - d.median))) / d.median; return [fmtN(d.mean), fmtN(d.median), fmtN(wm), fmtN(d.min), fmtN(d.max), fmtN(d.sd), fmtN(cod, 2), fmtN(d.mean / wm), d.n]; };
    return [{ t: 'table', title: DL`Oran İstatistikleri: ${N_.v.name} / ${D_.v.name}`, head: [['Grup', 'Ortalama', 'Medyan', 'Ağırlıklı ort.', 'Min.', 'Maks.', 'Std. sapma', 'COD (%)', 'PRD', 'N']], rows: [...(G_ ? grs.map(g => [cell(g.label, 'rh'), ...stat(g.rows)]) : []), [cell('Genel', 'rh'), ...stat(rows)]], rh: 1 }]; }
};
AN.mrset = {
  title: 'Çoklu Yanıt Analizi', group: G6.tab, icon: '☑', keys: 'çoklu yanıt multiple response birden fazla seçenek işaretleme set ikili',
  help: '<p><b>Ne zaman?</b> "Birden fazla seçeneği işaretleyebilirsiniz" türündeki soruları analiz etmek için. Her seçenek ayrı bir ikili değişken olarak kodlanmışsa (ör. 1 = işaretlendi) yanıt ve vaka yüzdelerini verir.</p>',
  fields: [{ key: 'vars', label: 'Set değişkenleri (her seçenek)', multi: true, min: 2 }, { key: 'g', label: 'Çapraz tablo için grup (isteğe bağlı)', multi: false, min: 0, opt: true }], opts: [{ key: 'val', label: 'Sayılan değer', type: 'text', def: '1' }, { key: 'name', label: 'Set adı', type: 'text', def: 'Çoklu yanıt seti' }],
  run(sp) { const its = sp.f.vars.map(DS.get).filter(Boolean), val = parseNum(sp.o.val, sp.o.val), hit = (it, r) => it.col[r] === val || String(it.col[r]) === String(sp.o.val), rows = allRows(), cases = rows.filter(r => its.some(it => hit(it, r))), cnt = its.map(it => rows.filter(r => hit(it, r)).length), tot = cnt.reduce((a, b) => a + b, 0);
    const out = [{ t: 'table', title: DL`${sp.o.name} — Frekanslar`, head: [['', { v: 'Yanıtlar', cs: 2, cls: 'grp' }, 'Vakaların yüzdesi'], ['', 'N', 'Yüzde', '']], rows: [...its.map((it, j) => [cell(DS.title(it.v), 'rh'), cnt[j], pct(cnt[j], tot) + '%', pct(cnt[j], cases.length) + '%']), [cell('Toplam', 'rh'), tot, '100.0%', pct(tot, cases.length) + '%']], rh: 1, sep: [its.length], foot: [DL`Geçerli vaka (en az bir seçenek işaretleyen): ${cases.length}. Sayılan değer: ${sp.o.val}.`] }];
    const G_ = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null; if (G_) { const grs = groupRows(G_, cases.filter(r => okRow(G_, r))); out.push({ t: 'table', title: `${sp.o.name} × ${DS.title(G_.v)}`, head: [['', ...grs.map(g => g.label), 'Toplam']], rows: [...its.map(it => [cell(DS.title(it.v), 'rh'), ...grs.map(g => { const k = g.rows.filter(r => hit(it, r)).length; return `${k} (%${pct(k, g.rows.length)})`; }), rows.filter(r => hit(it, r)).length]), [cell('Vaka sayısı', 'rh'), ...grs.map(g => g.rows.length), cases.length]], rh: 1, foot: ['Yüzdeler grup içindeki vakalara göredir.'] }); }
    return out; }
};
AN.ctables = {
  title: 'Özel Tablolar', group: G6.tab, icon: '▦+', keys: 'özel tablolar custom tables rapor tablosu demografik tablo çok katmanlı',
  help: '<p><b>Ne zaman?</b> Tezlerdeki "Katılımcıların demografik özellikleri" gibi birden çok değişkeni tek bir rapor tablosunda göstermek için. Kategorik satırlarda sayı ve yüzde, sürekli satırlarda ortalama ve standart sapma verilir; isteğe bağlı bir sütun değişkenine göre ayrılır.</p>',
  fields: [{ key: 'rows', label: 'Satırlar (kategorik veya sürekli)', multi: true, min: 1 }, { key: 'col', label: 'Sütun değişkeni (isteğe bağlı)', multi: false, min: 0, opt: true }], opts: [{ key: 'pctType', label: 'Yüzde', type: 'select', def: 'col', choices: [['col', 'Sütun yüzdesi'], ['row', 'Satır yüzdesi'], ['tot', 'Toplam yüzdesi']] }, { key: 'scale', label: 'Sürekli değişkenler', type: 'select', def: 'msd', choices: [['msd', 'Ort. (SS)'], ['med', 'Medyan [ÇAA]']] }],
  run(sp) {
    const R = sp.f.rows.map(DS.get).filter(Boolean), C = sp.f.col && sp.f.col[0] ? DS.get(sp.f.col[0]) : null, base = allRows().filter(r => !C || okRow(C, r)), grs = C ? groupRows(C, base) : [{ label: 'Toplam', rows: base }], cols = C ? [...grs, { label: 'Toplam', rows: base }] : grs; const rowsOut = [], sep = [];
    R.forEach(it => { if (rowsOut.length) sep.push(rowsOut.length); const scale = it.v.type === 'numeric' && it.v.measure === 'scale';
      if (scale) rowsOut.push([cell(DS.title(it.v), 'rh'), cell(sp.o.scale === 'msd' ? 'Ort. (SS)' : 'Medyan [ÇAA]', 'rh2'), ...cols.map(g => { const v = g.rows.filter(r => validNum(it, r)).map(r => it.col[r]), d = ST.describe(v); return d.n ? (sp.o.scale === 'msd' ? `${d.mean.toFixed(2)} (${d.sd.toFixed(2)})` : `${d.median.toFixed(2)} [${d.iqr.toFixed(2)}]`) : ''; })]);
      else { const cats = DS.cats(it.v, it.col, base); cats.forEach((c, k) => rowsOut.push([cell(k ? '' : DS.title(it.v), 'rh'), cell(c.label, 'rh2'), ...cols.map(g => { const n = g.rows.filter(r => it.col[r] === c.x).length, den = sp.o.pctType === 'col' ? g.rows.filter(r => !DS.isMiss(it.v, it.col[r])).length : sp.o.pctType === 'row' ? c.n : base.length; return `${n} (%${pct(n, den)})`; })])); } });
    return [{ t: 'table', title: C ? DL`Özel Tablo — ${DS.title(C.v)} sütunlarına göre` : 'Özel Tablo', head: [['', '', ...cols.map(g => `${g.label} (n = ${g.rows.length})`)]], rows: rowsOut, rh: 2, sep, foot: [DL`Kategorik satırlar: n (${{ col: 'sütun', row: 'satır', tot: 'toplam' }[sp.o.pctType]} yüzdesi).`] }];
  }
};
AN.turf = {
  title: 'TURF Analizi', group: G6.tab, icon: '∪', keys: 'turf erişim frekans reach seçenek kombinasyon pazarlama',
  help: '<p><b>Ne zaman?</b> Bir dizi seçenekten (ör. ürün, ders, etkinlik) hangi kombinasyonun en çok kişiye ulaştığını bulmak için. "Erişim", kombinasyondaki seçeneklerden en az birini beğenenlerin oranıdır.</p>',
  fields: [{ key: 'vars', label: 'Seçenek değişkenleri', multi: true, min: 2 }], opts: [{ key: 'val', label: 'Olumlu yanıt değeri', type: 'text', def: '1' }, { key: 'max', label: 'En büyük grup boyutu (≤ 4)', type: 'text', def: '3' }],
  run(sp) { const its = sp.f.vars.map(DS.get).filter(Boolean).slice(0, 25), rows = allRows(), hit = its.map(it => rows.map(r => it.col[r] === parseNum(sp.o.val, sp.o.val) || String(it.col[r]) === String(sp.o.val))), n = rows.length, K = Math.min(4, parseInt(sp.o.max) || 3), out = [];
    for (let k = 1; k <= K; k++) { const combos = []; const rec = (s, a) => { if (a.length === k) { combos.push(a.slice()); return; } for (let i = s; i < its.length; i++) { a.push(i); rec(i + 1, a); a.pop(); } }; rec(0, []); if (combos.length > 20000) break;
      const res = combos.map(c => { let reach = 0, freq = 0; for (let r = 0; r < n; r++) { const h = c.reduce((s, j) => s + (hit[j][r] ? 1 : 0), 0); if (h) reach++; freq += h; } return { c, reach, freq }; }).sort((a, b) => b.reach - a.reach || b.freq - a.freq).slice(0, 5);
      out.push({ t: 'table', title: DL`${k} seçenekli en iyi kombinasyonlar`, head: [['Sıra', 'Seçenekler', 'Erişim', 'Erişim %', 'Frekans']], rows: res.map((r, i) => [cell(i + 1, 'rh'), r.c.map(j => its[j].v.name).join(' + '), r.reach, pct(r.reach, n), r.freq]), rh: 1 }); }
    return out; }
};

/* ---------- ek grafikler ---------- */
AN.c_line = { title: 'Çizgi Grafik', group: G6.gr, icon: '⟋', keys: 'çizgi grafik line ortalama zaman', chart: true, help: '<p>Kategori başına ortalamayı çizgiyle gösterir; ikinci bir gruplama değişkeni ayrı çizgiler oluşturur (ör. zaman × grup).</p>',
  fields: [{ key: 'x', label: 'X ekseni (kategori)', multi: false, min: 1 }, { key: 'y', label: 'Y (ortalaması alınacak)', multi: false, min: 1, numeric: true }, { key: 'g', label: 'Ayrı çizgiler (isteğe bağlı)', multi: false, min: 0, opt: true }], opts: [{ key: 'ci', label: '%95 GA hata çubukları', def: true }],
  run(sp) { const X = DS.get(sp.f.x[0]), Y = DS.get(sp.f.y[0]), G_ = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null; const rows = allRows().filter(r => okRow(X, r) && validNum(Y, r) && (!G_ || okRow(G_, r))), xs = groupRows(X, rows), gs = G_ ? groupRows(G_, rows) : [{ label: DS.title(Y.v), rows }];
    const ser = gs.map(g => { const D = xs.map(x => ST.describe(x.rows.filter(r => g.rows.includes(r)).map(r => Y.col[r]))); return { name: g.label, values: D.map(d => d.n ? d.mean : NaN), err: sp.o.ci ? D.map(d => d.n > 1 ? [d.ciLo, d.ciHi] : [NaN, NaN]) : null }; });
    return [{ t: 'chart', title: DL`Ortalama ${DS.title(Y.v)} — ${DS.title(X.v)}`, svg: CH.lines(xs.map(x => x.label), ser, DS.title(X.v), 'Ortalama ' + DS.title(Y.v), G_ ? DS.title(G_.v) : '') }]; } };
AN.c_err = { title: 'Hata Çubuğu Grafiği', group: G6.gr, icon: '⊥', keys: 'hata çubuğu error bar güven aralığı standart hata', chart: true, help: '<p>Grupların ortalamasını ve belirsizliğini (%95 GA, ±1 SH veya ±1 SS) gösterir.</p>',
  fields: [{ key: 'x', label: 'Gruplar', multi: false, min: 1 }, { key: 'y', label: 'Değişken', multi: false, min: 1, numeric: true }], opts: [{ key: 'type', label: 'Çubuklar', type: 'select', def: 'ci', choices: [['ci', '%95 güven aralığı'], ['se', '±1 standart hata'], ['sd', '±1 standart sapma']] }],
  run(sp) { const X = DS.get(sp.f.x[0]), Y = DS.get(sp.f.y[0]); const rows = allRows().filter(r => okRow(X, r) && validNum(Y, r)), xs = groupRows(X, rows), D = xs.map(x => ST.describe(x.rows.map(r => Y.col[r]))), w = d => sp.o.type === 'ci' ? [d.ciLo, d.ciHi] : sp.o.type === 'se' ? [d.mean - d.se, d.mean + d.se] : [d.mean - d.sd, d.mean + d.sd];
    return [{ t: 'chart', title: `${DS.title(Y.v)} — ${{ ci: '%95 GA', se: '±1 SH', sd: '±1 SS' }[sp.o.type]}`, svg: CH.lines(xs.map(x => x.label), [{ name: DS.title(Y.v), values: D.map(d => d.mean), err: D.map(w) }], DS.title(X.v), DS.title(Y.v), '') }]; } };
AN.c_stack = { title: 'Yığılmış Çubuk (%)', group: G6.gr, icon: '▤%', keys: 'yığılmış çubuk stacked bar yüzde dağılım', chart: true, help: '<p>Her kategoride ikinci değişkenin yüzde dağılımını gösterir (ör. fakültelere göre sigara kullanım oranı).</p>',
  fields: [{ key: 'x', label: 'X ekseni', multi: false, min: 1 }, { key: 'g', label: 'Yığın (renk)', multi: false, min: 1 }], opts: [],
  run(sp) { const X = DS.get(sp.f.x[0]), G_ = DS.get(sp.f.g[0]); const rows = allRows().filter(r => okRow(X, r) && okRow(G_, r)), xs = groupRows(X, rows), gc = DS.cats(G_.v, G_.col, rows); return [{ t: 'chart', title: DL`${DS.title(G_.v)} — ${DS.title(X.v)} içinde %`, svg: CH.stacked(xs.map(x => x.label), gc.map(c => c.label), xs.map(x => gc.map(c => x.rows.filter(r => G_.col[r] === c.x).length)), DS.title(X.v), DS.title(G_.v)) }]; } };
AN.c_spm = { title: 'Saçılım Matrisi', group: G6.gr, icon: '⁙', keys: 'saçılım matrisi scatter matrix ikili ilişkiler', chart: true, help: '<p>Birden çok sayısal değişkenin tüm ikili ilişkilerini tek bakışta gösterir (en çok 6 değişken).</p>',
  fields: [{ key: 'vars', label: 'Değişkenler (2–6)', multi: true, min: 2, numeric: true }], opts: [],
  run(sp) { const its = sp.f.vars.map(DS.get).filter(Boolean).slice(0, 6), rows = allRows(); return [{ t: 'chart', title: 'Saçılım matrisi', svg: CH.spm(its.map(it => rows.map(r => validNum(it, r) ? it.col[r] : null)), its.map(it => it.v.name)) }]; } };

/* ---------- mevcut analizlere eklentiler ---------- */
(() => {
  const ct = AN.crosstab, run0 = ct.run; ct.opts.push({ key: 'mc', label: 'Monte Carlo kesin p (10.000 örneklem)', def: false });
  ct.run = sp => { const out = run0(sp); if (!sp.o.mc) return out; const A = DS.get(sp.f.row[0]), B = DS.get(sp.f.col[0]); if (!A || !B) return out; const rows = allRows().filter(r => !DS.isMiss(A.v, A.col[r]) && !DS.isMiss(B.v, B.col[r])), fa = factorInfo(A, rows), fb = factorInfo(B, rows); const T = fa.labels.map(() => fb.labels.map(() => 0)); fa.codes.forEach((c, i) => T[c][fb.codes[i]]++); if (fa.L < 2 || fb.L < 2) return out;
    const r = ST.mcExact(T, 10000, 20261216); const i = out.findIndex(b => b.title === 'Ki-Kare Testleri'); out.splice(i + 1, 0, { t: 'table', title: 'Monte Carlo Kesin Test', head: [['', 'p (2-yönlü)', '%99 GA alt', '%99 GA üst']], rows: [[cell('Pearson ki-kare (Monte Carlo)', 'rh'), sigC(r.p), fmtN(r.lo), fmtN(r.hi)]], rh: 1, foot: [DL`${r.B} örnekleme dayalı; başlangıç tohumu 20261216. Küçük beklenen frekanslarda asimptotik p yerine raporlanabilir.`] }); return out; };
  const od = AN.ordreg, run1 = od.run; od.opts.push({ key: 'par', label: 'Paralel doğrular testi', def: true });
  od.run = sp => { let out = run1(sp); out = out.filter(b => !(b.t === 'note' && /Paralel doğrular/.test(b.text))); if (!sp.o.par) return out; const Y = DS.get(sp.f.dep[0]), fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y) return out;
    const rows = allRows().filter(r => okRow(Y, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))), yc = DS.cats(Y.v, Y.col, rows); if (yc.length < 3) return out; const ym = new Map(yc.map((c, i) => [c.x, i])), S = modelSetup(Y, fac, cov, rows, false);
    const g = ST.ordinalGeneral(rows.map(r => ym.get(Y.col[r])), yc.length, transpose(S.cols)); const i = out.findIndex(b => b.title === 'Parametre Tahminleri');
    out.splice(i + 1, 0, { t: 'table', title: 'Paralel Doğrular Testi', head: [['Model', '−2 Log olabilirlik', 'Ki-kare', 'sd', 'p']], rows: [[cell('Sıfır hipotezi', 'rh'), fmtN(g.m2llNull), '', '', ''], [cell('Genel', 'rh'), fmtN(g.m2llGen), fmtN(g.chi), g.df, cell(fmtP(g.p), g.p < .05 ? 'lb' : '')]], rh: 1, foot: ['Sıfır hipotezi: konum parametreleri (eğim katsayıları) yanıt kategorileri boyunca aynıdır. p < .05 ise orantılı odds varsayımı ihlal edilmiştir.'] }); return out; };
})();

/* ---------- yeniden yapılandırma (veri aracı) ---------- */
function dlgRestructure() {
  dialog('Veriyi yeniden yapılandır', `<div class="help"><b>Değişkenlerden vakalara (geniş → uzun):</b> ön test/son test gibi tekrarlı ölçüm sütunlarını tek sütunda alt alta toplar (karma model ve çizgi grafik için). <b>Vakalardan değişkenlere (uzun → geniş):</b> tersini yapar. Etkin veri seti değiştirilir; önce projeyi kaydetmeniz önerilir.</div>
    <div class="opts">${radio('mode', [['w2l', 'Değişkenlerden vakalara (geniş → uzun)'], ['l2w', 'Vakalardan değişkenlere (uzun → geniş)']], 'w2l')}</div>
    <div id="w2l"><div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute)">Bir araya toplanacak değişkenler (sırayla)</div>${varChecklist(v => v.type === 'numeric')}<div class="row2"><label class="f">Yeni değer değişkeni adı<input type="text" id="vn" value="deger"></label><label class="f">Dizin değişkeni adı<input type="text" id="in" value="zaman"></label></div></div>
    <div id="l2w" class="hidden"><div class="row2"><label class="f">Kimlik (vaka) değişkeni${varSelect('id', () => true)}</label><label class="f">Dizin değişkeni${varSelect('ix', () => true)}</label></div></div>`, s => {
    const mode = $('input[name=mode]:checked', s).value, ds = S.ds, N = DS.N();
    if (mode === 'w2l') { const names = checked(s); if (names.length < 2) return 'En az iki değişken seçin.'; const vn = $('#vn', s).value.trim(), inn = $('#in', s).value.trim(); if (!vn || !inn) return 'Adları girin.'; const idx = names.map(DS.idx), keep = ds.vars.map((_, i) => i).filter(i => !idx.includes(i));
      const vars = [{ name: 'vaka_no', label: 'Özgün vaka numarası', type: 'numeric', decimals: 0, measure: 'nominal', valueLabels: {}, missing: { values: [], range: null } }, ...keep.map(i => ds.vars[i]), { name: inn, label: 'Ölçüm sırası', type: 'numeric', decimals: 0, measure: 'ordinal', valueLabels: Object.fromEntries(names.map((n, k) => [String(k + 1), n])), missing: { values: [], range: null } }, { name: vn, label: names.join(', '), type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }];
      const cols = vars.map(() => []); for (let r = 0; r < N; r++) idx.forEach((ci, k) => { let c = 0; cols[c++].push(r + 1); keep.forEach(i => cols[c++].push(ds.cols[i][r])); cols[c++].push(k + 1); cols[c].push(ds.cols[ci][r]); });
      S.ds = Object.assign({}, ds, { vars, cols, filter: null, split: null, weight: null, name: ds.name.replace(/\.[^.]+$/, '') + '_uzun' }); logCmd(`* VARSTOCASES /MAKE ${vn} FROM ${names.join(' ')} /INDEX=${inn} menüden uygulandı.`); }
    else { const id = DS.get($('#id', s).value), ix = DS.get($('#ix', s).value); if (!id || !ix || id.i === ix.i) return 'Farklı kimlik ve dizin değişkenleri seçin.'; const ids = [...new Set(id.col.filter(v => v !== null))], lv = [...new Set(ix.col.filter(v => v !== null))].sort((a, b) => a - b), other = ds.vars.map((_, i) => i).filter(i => i !== id.i && i !== ix.i);
      const vars = [ds.vars[id.i]], cols = [ids.slice()]; other.forEach(i => lv.forEach(l => { vars.push(Object.assign({}, ds.vars[i], { name: `${ds.vars[i].name}.${l}`, label: `${DS.title(ds.vars[i])} (${DS.lab(ix.v, l)})` })); cols.push(ids.map(k => { const r = id.col.findIndex((v, rr) => v === k && ix.col[rr] === l); return r < 0 ? null : ds.cols[i][r]; })); }));
      S.ds = Object.assign({}, ds, { vars, cols, filter: null, split: null, weight: null, name: ds.name.replace(/\.[^.]+$/, '') + '_genis' }); logCmd(`* CASESTOVARS /ID=${id.v.name} /INDEX=${ix.v.name} menüden uygulandı.`); }
    S.outputs = []; S.view = 'data'; DS.setActive(null); APP.toast(`Veri yeniden yapılandırıldı: ${DS.N()} vaka × ${S.ds.vars.length} değişken.`);
  }, 'Uygula', true);
  setTimeout(() => $$('input[name=mode]').forEach(r => r.onchange = () => { $('#w2l').classList.toggle('hidden', r.value !== 'w2l' || !r.checked); $('#l2w').classList.toggle('hidden', r.value !== 'l2w' || !r.checked); }), 0);
}
