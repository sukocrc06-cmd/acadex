/* ===== Acadex Stat — Faz 3 analizleri: regresyon ve GLM ===== */
const RG = 'Regresyon', GL = 'Genel Doğrusal Model';
function factorInfo(it, rows) { const cats = DS.cats(it.v, it.col, rows); const map = new Map(cats.map((c, i) => [c.x, i])); return { name: it.v.name, title: DS.title(it.v), L: cats.length, labels: cats.map(c => String(c.label)), keys: cats.map(c => c.x), codes: rows.map(r => map.get(it.col[r])), it }; }
function indicator(f, refFirst) { // gösterge kodlaması
  const ref = refFirst ? 0 : f.L - 1, lv = [...Array(f.L).keys()].filter(l => l !== ref);
  return { cols: lv.map(l => f.codes.map(c => c === l ? 1 : 0)), names: lv.map(l => `${f.name}(${f.labels[l]})`), ref, lv };
}
const okRow = (it, r) => it.v.type === 'numeric' ? validNum(it, r) : !DS.isMiss(it.v, it.col[r]);
const transpose = cols => cols.length ? cols[0].map((_, i) => cols.map(c => c[i])) : [];
const sigC = (p, k = 'sig') => cell(fmtP(p), p < .05 ? k : '');

/* ---------- doğrusal regresyon ---------- */
AN.linreg = {
  title: 'Doğrusal Regresyon', group: RG, icon: 'ŷ', keys: 'doğrusal regresyon linear çoklu hiyerarşik adımsal stepwise yordayıcı beta vif',
  help: '<p><b>Ne zaman?</b> Bir sürekli bağımlı değişkeni bir veya daha fazla yordayıcıyla açıklamak/tahmin etmek için.</p><p><b>Hiyerarşik regresyon:</b> Yordayıcıları bloklara ayırın (ör. Blok 1: demografik, Blok 2: ölçek puanları); her bloğun açıkladığı ek varyans (ΔR²) raporlanır.</p><p><b>Varsayımlar:</b> Doğrusallık, artıkların normalliği, sabit varyans, bağımsız hatalar (Durbin-Watson ≈ 2), çoklu bağlantı yok (VIF < 10). Panel bunları kontrol eder.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişken', multi: false, min: 1, numeric: true }, { key: 'b1', label: 'Blok 1 — bağımsız değişkenler', multi: true, min: 1, numeric: true }, { key: 'b2', label: 'Blok 2 (isteğe bağlı, hiyerarşik)', multi: true, min: 0, opt: true, numeric: true }, { key: 'b3', label: 'Blok 3 (isteğe bağlı)', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'method', label: 'Yöntem', type: 'select', def: 'enter', choices: [['enter', 'Enter (tümünü birlikte gir)'], ['stepwise', 'Adımsal (stepwise; tüm bloklar birlikte)']] }, { g: 'İstatistikler' }, { key: 'ci', label: 'B için %95 güven aralıkları', def: true }, { key: 'desc', label: 'Betimsel istatistikler', def: false }, { key: 'pp', label: 'Kısmi ve yarı kısmi korelasyonlar', def: false }, { key: 'col', label: 'Çoklu bağlantı (tolerans, VIF)', def: true }, { key: 'diag', label: 'Artık tanıları (Durbin-Watson, aykırı vakalar)', def: true },
    { g: 'Grafikler' }, { key: 'plots', label: 'Artık histogramı, P-P ve ZPRED–ZRESID', def: true }],
  actions: [{ label: 'Tahmin, artık ve Cook değerlerini kaydet', fn: sp => saveRegression(sp) }],
  run(sp) {
    const o = sp.o, Y = DS.get(sp.f.dep[0]); if (!Y) return [];
    const blocks = [sp.f.b1, sp.f.b2 || [], sp.f.b3 || []].map(b => b.filter(n => n !== Y.v.name)).filter(b => b.length);
    const allNames = [...new Set(blocks.flat())], items = allNames.map(DS.get).filter(Boolean);
    if (!items.length) return [{ t: 'note', text: 'En az bir bağımsız değişken ekleyin.' }];
    const rows = allRows().filter(r => validNum(Y, r) && items.every(it => validNum(it, r)));
    if (rows.length < items.length + 3) return [{ t: 'note', text: 'Eksiksiz vaka sayısı model için yetersiz.' }];
    const y = rows.map(r => Y.col[r]), colOf = n => rows.map(r => DS.get(n).col[r]);
    let models = []; // [{names}]
    if (o.method && o.method !== 'enter') { const st = ST.secim ? ST.secim(y, transpose(allNames.map(colOf)), allNames, o.method) : ST.stepwise(y, transpose(allNames.map(colOf)), allNames); models = st.map(s => ({ names: s.vars.map(i => allNames[i]), add: s.add, remove: s.remove })); if (!models.length) return [{ t: 'note', text: 'Adımsal yöntemde hiçbir değişken giriş ölçütünü (p < .05) karşılamadı.' }]; }
    else { let acc = []; blocks.forEach(b => { acc = [...acc, ...b.filter(n => !acc.includes(n))]; models.push({ names: acc.slice(), add: b.join(', ') }); }); }
    const fits = models.map(m => ST.linreg(y, transpose(m.names.map(colOf)), m.names));
    if (fits.some(f => !f)) return [{ t: 'note', bad: true, text: 'Model tahmin edilemedi: yordayıcılar arasında tam doğrusal bağımlılık var (ör. bir değişken diğerlerinin toplamı).' }];
    const out = [], lab = n => DS.title(DS.get(n).v);
    if (o.desc) out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [['', 'Ortalama', 'Std. sapma', 'N']], rows: [Y.v.name, ...allNames].map(n => { const d = ST.describe(colOf(n)); return [cell(lab(n), 'rh'), fmtN(d.mean), fmtN(d.sd), d.n]; }), rh: 1 });
    out.push({ t: 'table', title: 'Girilen / Çıkarılan Değişkenler', head: [['Model', 'Girilen', 'Çıkarılan', 'Yöntem']], rows: models.map((m, i) => [cell(i + 1, 'rh'), m.add || '', m.remove || '', ({ stepwise: 'Adımsal (giriş p ≤ .05, çıkış p ≥ .10)', forward: 'İleri (giriş p ≤ .05)', backward: 'Geri (çıkış p ≥ .10)' })[o.method] || 'Enter']), rh: 1, foot: ['Bağımlı değişken: ' + DS.title(Y.v)] });
    const last = fits[fits.length - 1], ch = fits.map((f, i) => { const prev = i ? fits[i - 1] : { r2: 0, k: 0 }; const dr2 = f.r2 - prev.r2, q = f.k - prev.k; if (q < 0) { /* çıkarma adımı: SPSS gibi büyük modelin artığıyla */ const df1 = -q, df2 = prev.dfe, F = (-dr2 / df1) / ((1 - prev.r2) / df2); return { dr2, df1, df2, F, p: ST.pfUpper(F, df1, df2) }; } const df1 = q, df2 = f.dfe, F = df1 > 0 ? (dr2 / df1) / ((1 - f.r2) / df2) : NaN; return { dr2, df1, df2, F, p: df1 > 0 ? ST.pfUpper(F, df1, df2) : NaN }; });
    out.push({ t: 'table', title: 'Model Özeti', head: [[{ v: '', cs: 5 }, { v: 'Değişim istatistikleri', cs: 5, cls: 'grp' }, ...(o.diag ? [''] : [])], ['Model', 'R', 'R²', 'Düzeltilmiş R²', 'Tahminin SH', 'ΔR²', 'ΔF', 'sd1', 'sd2', 'p (ΔF)', ...(o.diag ? ['Durbin-Watson'] : [])]],
      rows: fits.map((f, i) => [cell(i + 1, 'rh'), fmtN(f.r), fmtN(f.r2), fmtN(f.adj), fmtN(f.see), fmtN(ch[i].dr2), fmtN(ch[i].F), ch[i].df1, ch[i].df2, sigC(ch[i].p), ...(o.diag ? [i === fits.length - 1 ? fmtN(f.dw) : ''] : [])]), rh: 1, foot: models.map((m, i) => `${i + 1}. model yordayıcıları: (Sabit), ${m.names.join(', ')}`) });
    out.push({ t: 'table', title: 'ANOVA', head: [['Model', '', 'Kareler toplamı', 'sd', 'Kareler ort.', 'F', 'p']], rows: fits.flatMap((f, i) => [[cell(i + 1, 'rh'), cell('Regresyon', 'rh2'), fmtN(f.ssr), f.k, fmtN(f.ssr / f.k), fmtN(f.F), sigC(f.pF)], [cell('', 'rh'), cell('Artık', 'rh2'), fmtN(f.sse), f.dfe, fmtN(f.mse), '', ''], [cell('', 'rh'), cell('Toplam', 'rh2'), fmtN(f.sst), f.n - 1, '', '', '']]), rh: 2, sep: fits.map((_, i) => i * 3).slice(1) });
    const hd = ['B', 'Std. hata', 'Beta', 't', 'p', ...(o.ci ? ['%95 GA alt', '%95 GA üst'] : []), ...(o.pp ? ['Sıfırıncı derece', 'Kısmi', 'Yarı kısmi'] : []), ...(o.col ? ['Tolerans', 'VIF'] : [])];
    const crow = (c, i, k) => [cell(k ? '' : i + 1, 'rh'), cell(c.name === '(Sabit)' ? '(Sabit)' : lab(c.name), 'rh2'), fmtN(c.b), fmtN(c.se), c.beta !== undefined ? fmtN(c.beta) : '', fmtN(c.t), sigC(c.p), ...(o.ci ? [fmtN(c.lo), fmtN(c.hi)] : []), ...(o.pp ? (c.beta !== undefined ? [fmtN(c.zero), fmtN(c.partial), fmtN(c.part)] : ['', '', '']) : []), ...(o.col ? (c.beta !== undefined ? [fmtN(c.tol), cell(fmtN(c.vif), c.vif > 10 ? 'lb' : '')] : ['', '']) : [])];
    const sep = []; const crows = []; fits.forEach((f, i) => { if (i) sep.push(crows.length); f.coefs.forEach((c, k) => crows.push(crow(c, i, k))); });
    out.push({ t: 'table', title: 'Katsayılar', head: [[{ v: '', cs: 2 }, { v: 'Standartlaştırılmamış', cs: 2, cls: 'grp' }, 'Standart.', { v: '', cs: hd.length - 3 }], ['Model', '', ...hd]], rows: crows, rh: 2, sep, foot: ['Bağımlı değişken: ' + DS.title(Y.v)] });
    // tanılar
    const warn = [];
    if (o.diag) {
      const cases = last.sres.map((v, i) => ({ i, v })).filter(x => Math.abs(x.v) > 3);
      if (cases.length) out.push({ t: 'table', title: 'Vaka Bazında Tanılar (|standart artık| > 3)', head: [['Vaka no', 'Standart artık', DS.title(Y.v), 'Tahmin', 'Artık']], rows: cases.slice(0, 30).map(x => [cell(rows[x.i] + 1, 'rh'), fmtN(x.v), fmtN(y[x.i]), fmtN(last.pred[x.i]), fmtN(last.res[x.i])]), rh: 1 });
      const st = (nm, a) => { const d = ST.describe(a); return [cell(nm, 'rh'), fmtN(d.min), fmtN(d.max), fmtN(d.mean), fmtN(d.sd), d.n]; };
      out.push({ t: 'table', title: 'Artık İstatistikleri', head: [['', 'Minimum', 'Maksimum', 'Ortalama', 'Std. sapma', 'N']], rows: [st('Tahmin edilen değer', last.pred), st('Artık', last.res), st('Std. tahmin', last.zpred), st('Std. artık', last.sres), st('Cook uzaklığı', last.cook), st('Merkezi kaldıraç', last.lev), st('Mahalanobis uzaklığı', last.mahal)], rh: 1 });
      if (last.dw < 1.5 || last.dw > 2.5) warn.push(`Durbin-Watson = ${last.dw.toFixed(2)}: hataların bağımsızlığı şüpheli (1,5–2,5 aralığı beklenir).`);
      if (Math.max(...last.cook) > 1) warn.push(`Cook uzaklığı 1'i aşan ${last.cook.filter(c => c > 1).length} etkili vaka var.`);
      if (cases.length > last.n * .05) warn.push(`Vakaların %${(100 * cases.length / last.n).toFixed(1)}'inde |standart artık| > 3.`);
      // Breusch-Pagan
      const e2 = last.res.map(v => v * v), bp = ST.linreg(e2, transpose(models[models.length - 1].names.map(colOf)), models[models.length - 1].names); if (bp) { const lm = last.n * bp.r2, pbp = ST.pchisqUpper(lm, last.k); out.push({ t: 'table', title: 'Varsayım Kontrolü', head: [['Varsayım', 'Test / ölçüt', 'Değer', 'Sonuç']], rows: [[cell('Hataların bağımsızlığı', 'rh'), 'Durbin-Watson (1,5–2,5)', fmtN(last.dw), cell(last.dw >= 1.5 && last.dw <= 2.5 ? '✓ Uygun' : '✕ Sorunlu', last.dw >= 1.5 && last.dw <= 2.5 ? '' : 'lb')], [cell('Sabit varyans', 'rh'), 'Breusch-Pagan χ²(' + last.k + ')', fmtN(lm) + ', p ' + fmtP(pbp), cell(pbp >= .05 ? '✓ Uygun' : '✕ Değişen varyans', pbp >= .05 ? '' : 'lb')], [cell('Artıkların normalliği', 'rh'), last.n < 50 ? 'Shapiro-Wilk' : 'Çarpıklık / basıklık ±1,5', (() => { const d = ST.describe(last.res); if (last.n < 50) { const sw = ST.shapiroWilk(last.res); return sw ? 'W = ' + fmtN(sw.W) + ', p ' + fmtP(sw.p) : ''; } return fmtN(d.skew) + ' / ' + fmtN(d.kurt); })(), (() => { const d = ST.describe(last.res); const ok = last.n < 50 ? (ST.shapiroWilk(last.res) || { p: 1 }).p >= .05 : Math.abs(d.skew) <= 1.5 && Math.abs(d.kurt) <= 1.5; return cell(ok ? '✓ Uygun' : '✕ Sorunlu', ok ? '' : 'lb'); })()], [cell('Çoklu bağlantı', 'rh'), 'En büyük VIF (< 10)', fmtN(Math.max(...last.coefs.slice(1).map(c => c.vif))), cell(Math.max(...last.coefs.slice(1).map(c => c.vif)) < 10 ? '✓ Uygun' : '✕ Sorunlu', Math.max(...last.coefs.slice(1).map(c => c.vif)) < 10 ? '' : 'lb')], [cell('Etkili gözlemler', 'rh'), 'En büyük Cook (< 1)', fmtN(Math.max(...last.cook)), cell(Math.max(...last.cook) < 1 ? '✓ Uygun' : '✕ Sorunlu', Math.max(...last.cook) < 1 ? '' : 'lb')]], rh: 1, foot: ['Breusch-Pagan testi SPSS menülerinde yoktur; varsayım danışmanı olarak eklenmiştir.'] }); if (pbp < .05) warn.push('Breusch-Pagan testi değişen varyansa işaret ediyor; standart hatalar yanlı olabilir.'); }
    }
    if (o.col && last.coefs.slice(1).some(c => c.vif > 10)) warn.push('VIF > 10 olan yordayıcılar var: ciddi çoklu bağlantı.');
    if (warn.length) out.push({ t: 'note', text: '<b>Varsayım uyarıları</b><br>' + warn.join('<br>') });
    // APA
    const sigP = last.coefs.slice(1).filter(c => c.p < .05);
    let apa = `${titleL(Y.v)} değişkenini yordamak için ${({ stepwise: 'adımsal', forward: 'ileri seçimli', backward: 'geri elemeli' })[o.method] || (fits.length > 1 ? 'hiyerarşik' : 'çoklu')} doğrusal regresyon analizi yapılmıştır. `;
    if (fits.length > 1 && (!o.method || o.method === 'enter')) apa += fits.map((f, i) => `${i + 1}. blok${i ? ` modele eklendiğinde açıklanan varyans anlamlı ${ch[i].p < .05 ? 'biçimde artmıştır' : 'düzeyde değişmemiştir'}, Δ<i>R</i>² = ${apaR(ch[i].dr2)}, Δ<i>F</i>(${ch[i].df1}, ${ch[i].df2}) = ${apaN(ch[i].F)}, ${apaP(ch[i].p)}` : `, <i>R</i>² = ${apaR(f.r2)}, <i>F</i>(${f.k}, ${f.dfe}) = ${apaN(f.F)}, ${apaP(f.pF)}`}`).join('; ') + '. ';
    apa += `Son model ${last.pF < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${last.k}, ${last.dfe}) = ${apaN(last.F)}, ${apaP(last.pF)}, <i>R</i>² = ${apaR(last.r2)}, düzeltilmiş <i>R</i>² = ${apaR(last.adj)}; model bağımlı değişkendeki varyansın yaklaşık yüzde ${(100 * last.r2).toFixed(1)} kadarını açıklamaktadır. `;
    apa += sigP.length ? sigP.map(c => `${CH.esc(lab(c.name))} (β = ${apaR(c.beta)}, <i>t</i> = ${apaN(c.t)}, ${apaP(c.p)})`).join(', ') + (sigP.length > 1 ? ' anlamlı yordayıcılardır.' : ' anlamlı bir yordayıcıdır.') : 'Hiçbir yordayıcı tek başına anlamlı değildir.';
    const ns = last.coefs.slice(1).filter(c => c.p >= .05); if (sigP.length && ns.length) apa += ` ${ns.map(c => CH.esc(lab(c.name))).join(', ')} anlamlı bir yordayıcı değildir.`;
    out.push({ t: 'apa', text: apa });
    if (o.plots) { out.push({ t: 'chart', title: 'Standartlaştırılmış artıkların histogramı', svg: CH.histogram(last.sres, 'Regresyon standart artığı') }); out.push({ t: 'chart', title: 'Standartlaştırılmış artıkların normal P-P grafiği', svg: CH.pp(last.sres, '') }); out.push({ t: 'chart', title: 'ZPRED – ZRESID saçılım grafiği', svg: CH.scatter(last.zpred, last.sres, 'Standartlaştırılmış tahmin', 'Standartlaştırılmış artık', {}) }); }
    return out;
  }
};
function saveRegression(sp) {
  const Y = DS.get(sp.f.dep[0]); const names = [...new Set([sp.f.b1, sp.f.b2 || [], sp.f.b3 || []].flat())]; const its = names.map(DS.get).filter(Boolean); if (!Y || !its.length) return;
  const rows = allRows().filter(r => validNum(Y, r) && its.every(it => validNum(it, r))); const f = ST.linreg(rows.map(r => Y.col[r]), rows.map(r => its.map(it => it.col[r])), names); if (!f) return;
  const put = (nm, lb, arr) => { const col = new Array(DS.n()).fill(null); rows.forEach((r, i) => col[r] = arr[i]); APP.addVar({ name: uniqueName(nm), label: lb, type: 'numeric', decimals: 4, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); };
  put('PRE', 'Tahmin edilen değer', f.pred); put('RES', 'Artık', f.res); put('ZRE', 'Standartlaştırılmış artık', f.sres); put('COO', 'Cook uzaklığı', f.cook);
  APP.toast('4 yeni değişken eklendi: PRE, RES, ZRE, COO.');
}

/* ---------- ikili lojistik regresyon ---------- */
AN.logit = {
  title: 'İkili Lojistik Regresyon', group: RG, icon: 'σ', keys: 'lojistik regresyon binary logistic odds oranı exp b nagelkerke hosmer',
  help: '<p><b>Ne zaman?</b> Bağımlı değişken iki kategoriliyse (ör. sigara içiyor mu: evet/hayır) yordayıcıların bu olasılığa etkisini incelemek için.</p><p><b>Okuma:</b> Exp(B) (odds oranı) > 1 ise yordayıcı arttıkça olayın odds\'u artar. Nagelkerke R² açıklanan varyansın yaklaşık göstergesidir; Hosmer-Lemeshow <i>p</i> > .05 iyi uyum demektir.</p><p><b>Kategorik yordayıcılar:</b> "Kategorik" alanına eklenen değişkenler gösterge kodlamasıyla girilir (referans: son kategori).</p>',
  fields: [{ key: 'dep', label: 'Bağımlı (iki kategorili)', multi: false, min: 1 }, { key: 'covs', label: 'Sürekli yordayıcılar (kovaryatlar)', multi: true, min: 0, opt: true, numeric: true }, { key: 'cats', label: 'Kategorik yordayıcılar', multi: true, min: 0, opt: true }],
  opts: [{ key: 'ref', label: 'Referans kategori', type: 'select', def: 'last', choices: [['last', 'Son'], ['first', 'İlk']] }, { key: 'cut', label: 'Sınıflama kesim noktası', type: 'text', def: '0.5' }, { key: 'hl', label: 'Hosmer-Lemeshow uyum iyiliği', def: true }, { key: 'ci', label: 'Exp(B) için %95 GA', def: true }],
  run(sp) {
    const o = sp.o, Y = DS.get(sp.f.dep[0]), covs = (sp.f.covs || []).map(DS.get).filter(Boolean), cats = (sp.f.cats || []).map(DS.get).filter(Boolean); if (!Y) return [];
    if (!covs.length && !cats.length) return [{ t: 'note', text: 'En az bir yordayıcı ekleyin.' }];
    const rows = allRows().filter(r => okRow(Y, r) && covs.every(it => validNum(it, r)) && cats.every(it => okRow(it, r)));
    const yc = DS.cats(Y.v, Y.col, rows); if (yc.length !== 2) return [{ t: 'note', text: `Bağımlı değişkende ${yc.length} kategori var; ikili lojistik regresyon için tam iki kategori gerekir (3+ kategori için Multinomial Lojistik).` }];
    const y = rows.map(r => Y.col[r] === yc[1].x ? 1 : 0);
    const F = cats.map(it => factorInfo(it, rows)), ind = F.map(f => indicator(f, o.ref === 'first'));
    const cols = [...covs.map(it => rows.map(r => it.col[r])), ...ind.flatMap(x => x.cols)], names = [...covs.map(it => it.v.name), ...ind.flatMap(x => x.names)];
    const m = ST.logit(y, transpose(cols), names); if (!m.cov) return [{ t: 'note', bad: true, text: 'Model tahmin edilemedi (tam ayrışma veya tekil matris). Seyrek kategorileri birleştirmeyi deneyin.' }];
    const out = [{ t: 'table', title: 'Vaka İşleme Özeti', head: [['', 'N', 'Yüzde']], rows: [[cell('Analize dahil edilen', 'rh'), rows.length, pct(rows.length, DS.n())], [cell('Eksik vakalar', 'rh'), DS.n() - rows.length, pct(DS.n() - rows.length, DS.n())], [cell('Toplam', 'rh'), DS.n(), '100.0']], rh: 1 },
      { t: 'table', title: 'Bağımlı Değişken Kodlaması', head: [['Özgün değer', 'İç değer']], rows: [[cell(yc[0].label, 'rh'), 0], [cell(yc[1].label, 'rh'), 1]], rh: 1, foot: [`Model "${yc[1].label}" olasılığını tahmin eder.`] }];
    if (F.length) out.push({ t: 'table', title: 'Kategorik Değişken Kodlamaları', head: [['', '', 'Frekans', ...ind[0] ? ['Parametre kodlaması →'] : []]], rows: F.flatMap((f, fi) => f.labels.map((l, li) => [cell(li ? '' : f.title, 'rh'), cell(l, 'rh2'), f.codes.filter(c => c === li).length, ind[fi].lv.map(x => x === li ? 1 : 0).join('  ')])), rh: 2 });
    out.push({ t: 'table', title: 'Model Katsayılarının Omnibus Testleri', head: [['', 'Ki-kare', 'sd', 'p']], rows: ['Adım', 'Blok', 'Model'].map(k => [cell(k, 'rh'), fmtN(m.chi), m.df, sigC(m.pChi)]), rh: 1 });
    out.push({ t: 'table', title: 'Model Özeti', head: [['−2 Log olabilirlik', 'Cox & Snell R²', 'Nagelkerke R²']], rows: [[fmtN(m.m2ll), fmtN(m.cs), fmtN(m.nag)]], rh: 0, foot: [m.conv ? `Parametre tahminleri ${m.iter}. yinelemede yakınsadı.` : 'Uyarı: en fazla yineleme sayısına ulaşıldı; çözüm yakınsamamış olabilir.'] });
    if (o.hl) { const hl = ST.hosmerLemeshow(y, m.prob); out.push({ t: 'table', title: 'Hosmer ve Lemeshow Testi', head: [['Ki-kare', 'sd', 'p']], rows: [[fmtN(hl.chi), hl.df, cell(fmtP(hl.p), hl.p < .05 ? 'lb' : '')]], rh: 0, foot: ['p > .05 modelin veriye iyi uyduğunu gösterir. Gruplama tahmin olasılıklarının ondalıklarına göre yapılmıştır.'] }); }
    const cut = parseNum(o.cut, .5); const pred = m.prob.map(p => p >= cut ? 1 : 0); const C = [[0, 0], [0, 0]]; y.forEach((v, i) => C[v][pred[i]]++);
    const acc = (C[0][0] + C[1][1]) / y.length;
    out.push({ t: 'table', title: 'Sınıflama Tablosu', head: [['Gözlenen', `Tahmin: ${yc[0].label}`, `Tahmin: ${yc[1].label}`, 'Doğru yüzde']], rows: [[cell(yc[0].label, 'rh'), C[0][0], C[0][1], pct(C[0][0], C[0][0] + C[0][1])], [cell(yc[1].label, 'rh'), C[1][0], C[1][1], pct(C[1][1], C[1][0] + C[1][1])], [cell('Genel yüzde', 'rh'), '', '', (100 * acc).toFixed(1)]], rh: 1, foot: [`Kesim noktası ${cut}. Yalnızca sabitli modelin doğruluğu: %${(100 * Math.max(...[0, 1].map(v => y.filter(z => z === v).length)) / y.length).toFixed(1)}.`] });
    const crow = c => [cell(c.name === '(Sabit)' ? 'Sabit' : c.name, 'rh'), fmtN(c.b), fmtN(c.se), fmtN(c.wald), 1, sigC(c.p), fmtN(c.or), ...(o.ci ? (c.name === '(Sabit)' ? ['', ''] : [fmtN(c.lo), fmtN(c.hi)]) : [])];
    const vrows = []; covs.forEach((it, i) => vrows.push(crow(m.coefs[i + 1])));
    let off = 1 + covs.length; F.forEach((f, fi) => { const idx = ind[fi].cols.map((_, k) => off + k); const wg = ST.waldGroup(m.b, m.cov, idx); vrows.push([cell(f.name, 'rh'), '', '', wg ? fmtN(wg.wald) : '', wg ? wg.df : '', wg ? sigC(wg.p) : '', '', ...(o.ci ? ['', ''] : [])]); idx.forEach(ix => vrows.push(crow(m.coefs[ix]))); off += idx.length; });
    vrows.push(crow(m.coefs[0]));
    out.push({ t: 'table', title: 'Denklemdeki Değişkenler', head: [['', 'B', 'S.H.', 'Wald', 'sd', 'p', 'Exp(B)', ...(o.ci ? ['%95 GA alt', '%95 GA üst'] : [])]], rows: vrows, rh: 1, foot: F.length ? [`Kategorik değişkenlerde referans: ${o.ref === 'first' ? 'ilk' : 'son'} kategori.`] : [] });
    if (m.sepWarn) out.push({ t: 'note', text: 'Bazı katsayıların standart hataları çok büyük: veride tam veya yarı tam ayrışma olabilir. Bu katsayıları yorumlamayın; kategorileri birleştirin.' });
    const sg = m.coefs.slice(1).filter(c => c.p < .05);
    out.push({ t: 'apa', text: `${titleL(Y.v)} (${CH.esc(yc[1].label)}) olasılığını yordamak için ikili lojistik regresyon analizi yapılmıştır. Model ${m.pChi < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, χ²(${m.df}, <i>N</i> = ${m.n}) = ${apaN(m.chi)}, ${apaP(m.pChi)}, Nagelkerke <i>R</i>² = ${apaR(m.nag)}, doğru sınıflama oranı yüzde ${(100 * acc).toFixed(1)} düzeyindedir. ` + (sg.length ? sg.map(c => `${CH.esc(c.name)} (<i>B</i> = ${apaN(c.b)}, Wald = ${apaN(c.wald)}, ${apaP(c.p)}, OR = ${apaN(c.or)}, %95 GA [${apaN(c.lo)}, ${apaN(c.hi)}])`).join('; ') + (sg.length > 1 ? ' anlamlı yordayıcılardır.' : ' anlamlı bir yordayıcıdır.') : 'Hiçbir yordayıcı anlamlı değildir.') });
    return out;
  }
};

/* ---------- multinomial lojistik ---------- */
function modelSetup(Y, fac, cov, rows, refFirst) { const F = fac.map(it => factorInfo(it, rows)), ind = F.map(f => indicator(f, refFirst)); return { F, ind, cols: [...cov.map(it => rows.map(r => it.col[r])), ...ind.flatMap(x => x.cols)], names: [...cov.map(it => it.v.name), ...ind.flatMap(x => x.names)], groups: [...cov.map(it => ({ name: it.v.name, n: 1 })), ...F.map((f, i) => ({ name: f.name, n: ind[i].cols.length }))] }; }
AN.mnlogit = {
  title: 'Multinomial Lojistik Regresyon', group: RG, icon: 'σₖ', keys: 'multinomial lojistik nominal bağımlı üç kategori',
  help: '<p><b>Ne zaman?</b> Bağımlı değişken üç veya daha fazla sırasız kategoriden oluşuyorsa (ör. tercih edilen fakülte). Her kategori referans kategoriyle karşılaştırılır.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı (nominal)', multi: false, min: 1 }, { key: 'fac', label: 'Faktörler (kategorik)', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Kovaryatlar (sürekli)', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'ref', label: 'Bağımlı değişkende referans', type: 'select', def: 'last', choices: [['last', 'Son kategori'], ['first', 'İlk kategori']] }, { key: 'lrt', label: 'Olabilirlik oranı testleri', def: true }],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]); const fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y) return []; if (!fac.length && !cov.length) return [{ t: 'note', text: 'En az bir faktör veya kovaryat ekleyin.' }];
    const rows = allRows().filter(r => okRow(Y, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))); let yc = DS.cats(Y.v, Y.col, rows); if (yc.length < 3) return [{ t: 'note', text: 'Bağımlı değişkende en az üç kategori olmalı (iki kategori için İkili Lojistik).' }];
    if (sp.o.ref === 'first') yc = [...yc.slice(1), yc[0]]; const ym = new Map(yc.map((c, i) => [c.x, i])), y = rows.map(r => ym.get(Y.col[r])), K = yc.length;
    const S = modelSetup(Y, fac, cov, rows, false), m = ST.mnlogit(y, K, transpose(S.cols), S.names);
    const out = [{ t: 'table', title: 'Vaka İşleme Özeti', head: [['', '', 'N', 'Marjinal yüzde']], rows: [...yc.map((c, i) => [cell(i ? '' : DS.title(Y.v), 'rh'), cell(c.label, 'rh2'), c.n, pct(c.n, rows.length)]), [cell('Geçerli', 'rh'), cell('', 'rh2'), rows.length, '100.0']], rh: 2 },
      { t: 'table', title: 'Model Uyum Bilgisi', head: [['Model', '−2 Log olabilirlik', 'Ki-kare', 'sd', 'p']], rows: [[cell('Yalnızca sabit', 'rh'), fmtN(-2 * m.ll0), '', '', ''], [cell('Son model', 'rh'), fmtN(-2 * m.ll), fmtN(m.chi), m.df, sigC(m.pChi)]], rh: 1 },
      { t: 'table', title: 'Sözde R²', head: [['', 'Değer']], rows: [[cell('Cox ve Snell', 'rh'), fmtN(m.cs)], [cell('Nagelkerke', 'rh'), fmtN(m.nag)], [cell('McFadden', 'rh'), fmtN(m.mcf)]], rh: 1 }];
    if (sp.o.lrt) { let off = 0; const lr = S.groups.map(g => { const keep = S.cols.map((_, j) => j).filter(j => j < off || j >= off + g.n); off += g.n; const red = ST.mnlogit(y, K, transpose(keep.map(j => S.cols[j])), keep.map(j => S.names[j])); const chi = 2 * (m.ll - red.ll), df = g.n * (K - 1); return [cell(g.name, 'rh'), fmtN(-2 * red.ll), fmtN(chi), df, sigC(ST.pchisqUpper(chi, df))]; }); out.push({ t: 'table', title: 'Olabilirlik Oranı Testleri', head: [['Etki', '−2LL (indirgenmiş model)', 'Ki-kare', 'sd', 'p']], rows: lr, rh: 1, foot: ['Ki-kare, son model ile bu etkinin çıkarıldığı model arasındaki −2LL farkıdır.'] }); }
    const pr = []; const sep = []; for (let k = 0; k < K - 1; k++) { if (k) sep.push(pr.length); m.coefs.filter(c => c.k === k).forEach((c, j) => pr.push([cell(j ? '' : yc[k].label, 'rh'), cell(c.name === '(Sabit)' ? 'Sabit' : c.name, 'rh2'), fmtN(c.b), fmtN(c.se), fmtN(c.wald), 1, sigC(c.p), c.name === '(Sabit)' ? '' : fmtN(c.or), c.name === '(Sabit)' ? '' : fmtN(c.lo), c.name === '(Sabit)' ? '' : fmtN(c.hi)])); }
    out.push({ t: 'table', title: 'Parametre Tahminleri', head: [[DS.title(Y.v) + 'ᵃ', '', 'B', 'S.H.', 'Wald', 'sd', 'p', 'Exp(B)', '%95 GA alt', '%95 GA üst']], rows: pr, rh: 2, sep, foot: [`a. Referans kategori: ${yc[K - 1].label}.` + (fac.length ? ' Faktörlerde son kategori referanstır.' : '')] });
    if (!m.conv) out.push({ t: 'note', text: 'Uyarı: model yakınsamamış olabilir; seyrek kategorileri birleştirin.' });
    out.push({ t: 'apa', text: `Multinomial lojistik regresyon modeli ${m.pChi < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, χ²(${m.df}, <i>N</i> = ${m.n}) = ${apaN(m.chi)}, ${apaP(m.pChi)}, Nagelkerke <i>R</i>² = ${apaR(m.nag)}. ${m.coefs.filter(c => c.name !== '(Sabit)' && c.p < .05).map(c => `"${CH.esc(yc[c.k].label)}" kategorisinde (referans: ${CH.esc(yc[K - 1].label)}) ${CH.esc(c.name)} anlamlıdır (<i>B</i> = ${apaN(c.b)}, OR = ${apaN(c.or)}, ${apaP(c.p)})`).join('; ') || 'Anlamlı parametre bulunmamıştır'}.` });
    return out;
  }
};

/* ---------- sıralı lojistik (PLUM) ---------- */
AN.ordreg = {
  title: 'Sıralı Lojistik Regresyon', group: RG, icon: '≤', keys: 'sıralı ordinal regresyon plum kümülatif logit eşik',
  help: '<p><b>Ne zaman?</b> Bağımlı değişken sıralı kategorilerden oluşuyorsa (ör. Likert yanıtı, eğitim düzeyi).</p><p><b>Okuma:</b> Konum (location) katsayısı pozitifse yordayıcı arttıkça daha yüksek kategoride olma olasılığı artar. Eşikler kategoriler arasındaki kesim noktalarıdır (SPSS PLUM parametrelemesi, logit bağlantı).</p>',
  fields: [{ key: 'dep', label: 'Bağımlı (sıralı)', multi: false, min: 1 }, { key: 'fac', label: 'Faktörler (kategorik)', multi: true, min: 0, opt: true }, { key: 'cov', label: 'Kovaryatlar (sürekli)', multi: true, min: 0, opt: true, numeric: true }], opts: [],
  run(sp) {
    const Y = DS.get(sp.f.dep[0]); const fac = (sp.f.fac || []).map(DS.get).filter(Boolean), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y) return []; if (!fac.length && !cov.length) return [{ t: 'note', text: 'En az bir faktör veya kovaryat ekleyin.' }];
    const rows = allRows().filter(r => okRow(Y, r) && cov.every(it => validNum(it, r)) && fac.every(it => okRow(it, r))); const yc = DS.cats(Y.v, Y.col, rows); if (yc.length < 3) return [{ t: 'note', text: 'Sıralı regresyon için bağımlı değişkende en az üç kategori olmalı.' }];
    const ym = new Map(yc.map((c, i) => [c.x, i])), y = rows.map(r => ym.get(Y.col[r])), S = modelSetup(Y, fac, cov, rows, false), m = ST.ordinal(y, yc.length, transpose(S.cols), S.names);
    const J = yc.length, pr = m.coefs.map((c, j) => [cell(j < J - 1 ? (j ? '' : 'Eşik') : (j === J - 1 ? 'Konum' : ''), 'rh'), cell(j < J - 1 ? `[${DS.title(Y.v)} = ${yc[j].label}]` : c.name, 'rh2'), fmtN(c.b), fmtN(c.se), fmtN(c.wald), 1, sigC(c.p), fmtN(c.lo), fmtN(c.hi)]);
    S.F.forEach(f => pr.push([cell('', 'rh'), cell(`${f.name}(${f.labels[f.L - 1]})`, 'rh2'), '0ᵃ', '', '', 0, '', '', '']));
    const out = [{ t: 'table', title: 'Model Uyum Bilgisi', head: [['Model', '−2 Log olabilirlik', 'Ki-kare', 'sd', 'p']], rows: [[cell('Yalnızca sabit', 'rh'), fmtN(m.m2ll0), '', '', ''], [cell('Son model', 'rh'), fmtN(m.m2ll), fmtN(m.chi), m.df, sigC(m.pChi)]], rh: 1, foot: ['Bağlantı fonksiyonu: logit.'] },
      { t: 'table', title: 'Sözde R²', head: [['', 'Değer']], rows: [[cell('Cox ve Snell', 'rh'), fmtN(m.cs)], [cell('Nagelkerke', 'rh'), fmtN(m.nag)], [cell('McFadden', 'rh'), fmtN(m.mcf)]], rh: 1 },
      { t: 'table', title: 'Parametre Tahminleri', head: [['', '', 'Tahmin', 'Std. hata', 'Wald', 'sd', 'p', '%95 GA alt', '%95 GA üst']], rows: pr, rh: 2, sep: [J - 1], foot: fac.length ? ['a. Bu parametre gereksiz olduğu için sıfıra ayarlanmıştır (referans kategori).'] : [] },
      { t: 'note', text: 'Paralel doğrular (orantılı odds) testi sonraki bir güncellemede eklenecek.' }];
    const sg = m.coefs.slice(J - 1).filter(c => c.p < .05);
    out.push({ t: 'apa', text: `Sıralı lojistik regresyon modeli ${m.pChi < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, χ²(${m.df}, <i>N</i> = ${m.n}) = ${apaN(m.chi)}, ${apaP(m.pChi)}, Nagelkerke <i>R</i>² = ${apaR(m.nag)}. ` + (sg.length ? sg.map(c => `${CH.esc(c.name)} arttıkça ${titleL(Y.v)} değişkeninde daha ${c.b > 0 ? 'yüksek' : 'düşük'} kategoride olma olasılığı artmaktadır (<i>B</i> = ${apaN(c.b)}, OR = ${apaN(Math.exp(c.b))}, ${apaP(c.p)})`).join('; ') + '.' : 'Anlamlı yordayıcı bulunmamıştır.') });
    return out;
  }
};

/* ---------- GLM tek değişkenli (faktöriyel ANOVA / ANCOVA) ---------- */
function glmPrep(depItems, facItems, covItems) {
  const rows = allRows().filter(r => depItems.every(it => validNum(it, r)) && facItems.every(it => okRow(it, r)) && covItems.every(it => validNum(it, r)));
  const F = facItems.map(it => Object.assign(factorInfo(it, rows), { name: DS.title(it.v) })), C = covItems.map(it => ({ name: DS.title(it.v), vals: rows.map(r => it.col[r]) }));
  return { rows, F, C, covMeans: Object.fromEntries(C.map(c => [c.name, ST.mean(c.vals)])) };
}
function cellsOf(F, rows) { const m = new Map(); rows.forEach((_, i) => { const k = F.map(f => f.codes[i]).join('|'); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); return m; }
function glmLevene(y, F) { const cells = cellsOf(F, y); const groups = [...cells.values()].map(ix => ix.map(i => y[i])).filter(g => g.length > 1); return groups.length > 1 ? ST.levene(groups) : null; }
function effTable(title, rows, dfe, mse) { return { t: 'table', title, head: [['Kaynak', 'Tip III KT', 'sd', 'Kareler ort.', 'F', 'p', 'Kısmi η²']], rows: rows.map(r => r.F !== undefined ? [cell(r.name, 'rh'), fmtN(r.ss), r.df, fmtN(r.ms), fmtN(r.F), sigC(r.p), fmtN(r.pe2)] : [cell(r.name, 'rh'), fmtN(r.ss), r.df, r.ms !== undefined ? fmtN(r.ms) : '', '', '', '']), rh: 1, sep: [rows.length - 3] }; }
AN.glmuni = {
  title: 'Faktöriyel ANOVA / ANCOVA', group: GL, icon: 'F×', keys: 'iki yönlü anova faktöriyel ortak değişken ancova glm univariate etkileşim kısmi eta tip iii',
  help: '<p><b>Ne zaman?</b> Bir sürekli bağımlı değişken üzerinde iki veya daha fazla faktörün ana etkilerini ve etkileşimini test etmek için (iki yönlü ANOVA). Kovaryat eklerseniz ANCOVA olur: kovaryatın etkisi kontrol edilerek düzeltilmiş ortalamalar karşılaştırılır.</p><p><b>Okuma:</b> SPSS gibi Tip III kareler toplamı kullanılır. Etkileşim anlamlıysa ana etkileri tek başına yorumlamayın; profil grafiğine bakın.</p><p><b>ANCOVA varsayımı:</b> Regresyon eğimlerinin homojenliği (faktör × kovaryat etkileşimi anlamsız olmalı).</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişken', multi: false, min: 1, numeric: true }, { key: 'fac', label: 'Sabit faktörler (en çok 3)', multi: true, min: 1 }, { key: 'cov', label: 'Kovaryatlar (ANCOVA, isteğe bağlı)', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ g: 'Çıktı' }, { key: 'desc', label: 'Betimsel istatistikler', def: true }, { key: 'lev', label: 'Levene homojenlik testi', def: true }, { key: 'emm', label: 'Tahmini marjinal ortalamalar', def: true }, { key: 'slopes', label: 'Regresyon eğimlerinin homojenliği (ANCOVA)', def: true }, { key: 'ph', label: 'Post hoc (3+ düzeyli faktörler)', type: 'select', def: 'none', choices: [['none', 'Yok'], ['tukey', 'Tukey HSD'], ['bonferroni', 'Bonferroni']] }, { key: 'plot', label: 'Profil grafiği', def: true }],
  run(sp) {
    const o = sp.o, Y = DS.get(sp.f.dep[0]), fac = sp.f.fac.map(DS.get).filter(Boolean).slice(0, 3), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (!Y || !fac.length) return [];
    const P = glmPrep([Y], fac, cov); const y = P.rows.map(r => Y.col[r]);
    if (P.F.some(f => f.L < 2)) return [{ t: 'note', text: 'Her faktörde en az iki düzey olmalı.' }];
    const cells = cellsOf(P.F, P.rows), expected = P.F.reduce((a, f) => a * f.L, 1); if (cells.size < expected) return [{ t: 'note', bad: true, text: `Bazı faktör kombinasyonlarında hiç gözlem yok (${expected} hücreden ${cells.size} dolu). Tam faktöriyel model kurulamaz; seyrek kategorileri birleştirin.` }];
    const g = ST.glm(y.map(v => [v]), P.F, P.C); if (g.error) return [{ t: 'note', bad: true, text: g.error }];
    const ut = ST.uniTable(g), out = [];
    out.push({ t: 'table', title: 'Gruplar Arası Faktörler', head: [['', 'Değer etiketi', 'N']], rows: P.F.flatMap(f => f.labels.map((l, i) => [cell(i ? '' : f.title, 'rh'), cell(l, 'rh2'), f.codes.filter(c => c === i).length])), rh: 2 });
    if (o.desc && P.F.length <= 2) { const D = []; const f1 = P.F[0], f2 = P.F[1]; const des = ix => ST.describe(ix.map(i => y[i])); (f2 ? f1.labels.flatMap((l1, a) => f2.labels.map((l2, b) => [l1, l2, [...Array(y.length).keys()].filter(i => f1.codes[i] === a && f2.codes[i] === b)])) : f1.labels.map((l1, a) => [l1, null, [...Array(y.length).keys()].filter(i => f1.codes[i] === a)])).forEach(([l1, l2, ix], k) => { const d = des(ix); D.push([cell(l1, 'rh'), ...(f2 ? [cell(l2, 'rh2')] : []), fmtN(d.mean), fmtN(d.sd), d.n]); }); const d = ST.describe(y); D.push([cell('Toplam', 'rh'), ...(f2 ? [cell('', 'rh2')] : []), fmtN(d.mean), fmtN(d.sd), d.n]); out.push({ t: 'table', title: 'Betimsel İstatistikler', sub: DS.title(Y.v), head: [[f1.title, ...(f2 ? [f2.title] : []), 'Ortalama', 'Std. sapma', 'N']], rows: D, rh: f2 ? 2 : 1, sep: [D.length - 1] }); }
    if (o.lev) { const L = glmLevene(y, P.F); if (L) out.push({ t: 'table', title: 'Levene Hata Varyanslarının Eşitliği Testi', head: [['F', 'sd1', 'sd2', 'p']], rows: [[fmtN(L.F), L.df1, L.df2, cell(fmtP(L.p), L.p < .05 ? 'lb' : '')]], rh: 0, foot: ['Bağımlı değişkenin hata varyansının gruplar arasında eşit olduğu sıfır hipotezini test eder.'] }); }
    out.push({ ...effTable('Gruplar Arası Etkilerin Testleri', ut.rows, g.dfe, ut.mse), sub: DS.title(Y.v), foot: [`R² = ${ut.r2.toFixed(3)} (Düzeltilmiş R² = ${ut.adjR2.toFixed(3)})`] });
    if (cov.length && o.slopes) { // faktör × kovaryat etkileşimi
      const X = g.D.X, extra = []; P.F.forEach((f, fi) => g.D.fcols[fi].forEach(fc => P.C.forEach(c => extra.push(Float64Array.from(fc, (v, i) => v * c.vals[i])))));
      const Xf = X.map((r, i) => Float64Array.from([...r, ...extra.map(e => e[i])])), fit = ST.ols(Xf, y.map(v => [v]));
      if (fit) { const dss = g.full.E[0][0] - fit.E[0][0], df1 = extra.length, Fv = (dss / df1) / (fit.E[0][0] / fit.dfe), p = ST.pfUpper(Fv, df1, fit.dfe); out.push({ t: 'table', title: 'Regresyon Eğimlerinin Homojenliği', head: [['Kaynak', 'KT', 'sd', 'F', 'p']], rows: [[cell('Faktör × kovaryat etkileşimleri', 'rh'), fmtN(dss), df1, fmtN(Fv), cell(fmtP(p), p < .05 ? 'lb' : '')]], rh: 1, foot: [p < .05 ? 'Eğimler homojen değil: ANCOVA varsayımı ihlal edilmiştir.' : 'Eğimler homojen: ANCOVA varsayımı karşılanmıştır.'] }); }
    }
    if (o.emm) P.F.forEach((f, fi) => { const E = f.labels.map((_, l) => ST.emm(g, [fi], [l], P.covMeans)); out.push({ t: 'table', title: `Tahmini Marjinal Ortalamalar — ${f.title}`, head: [[f.title, 'Ortalama', 'Std. hata', '%95 GA alt', '%95 GA üst']], rows: E.map((e, l) => [cell(f.labels[l], 'rh'), fmtN(e.est), fmtN(e.se), fmtN(e.lo), fmtN(e.hi)]), rh: 1, foot: cov.length ? [`Kovaryatlar şu değerlerde: ${P.C.map(c => `${c.name} = ${P.covMeans[c.name].toFixed(2)}`).join(', ')}.`] : [] }); });
    if (o.ph !== 'none') P.F.forEach((f, fi) => { if (f.L < 3) return; const grp = f.labels.map((_, l) => y.filter((_, i) => f.codes[i] === l)); const k = f.L; const tr = [];
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { if (i === j) continue; const d = ST.mean(grp[i]) - ST.mean(grp[j]), se = Math.sqrt(ut.mse * (1 / grp[i].length + 1 / grp[j].length)); let p; if (o.ph === 'tukey') p = 1 - ST.ptukey(Math.abs(d) / (se / Math.SQRT2), k, g.dfe); else p = Math.min(1, 2 * (1 - ST.pt(Math.abs(d / se), g.dfe)) * k * (k - 1) / 2); tr.push([cell(tr.length % (k - 1) ? '' : f.labels[i], 'rh'), cell(f.labels[j], 'rh2'), fmtN(d) + (p < .05 ? '*' : ''), fmtN(se), sigC(p)]); }
      out.push({ t: 'table', title: `Çoklu Karşılaştırmalar (${o.ph === 'tukey' ? 'Tukey HSD' : 'Bonferroni'}) — ${f.title}`, head: [['(I)', '(J)', 'Ort. farkı (I−J)', 'Std. hata', 'p']], rows: tr, rh: 2, foot: ['Gözlenen ortalamalara dayalıdır. Hata terimi: model kareler ortalaması (' + ut.mse.toFixed(3) + ').'] }); });
    if (o.plot) { const f1 = P.F[0], f2 = P.F[1]; const ser = f2 ? f2.labels.map((l2, b) => ({ name: l2, values: f1.labels.map((_, a) => ST.emm(g, [0, 1], [a, b], P.covMeans).est), err: f1.labels.map((_, a) => { const e = ST.emm(g, [0, 1], [a, b], P.covMeans); return [e.lo, e.hi]; }) })) : [{ name: DS.title(Y.v), values: f1.labels.map((_, a) => ST.emm(g, [0], [a], P.covMeans).est), err: f1.labels.map((_, a) => { const e = ST.emm(g, [0], [a], P.covMeans); return [e.lo, e.hi]; }) }];
      out.push({ t: 'chart', title: `Profil grafiği — tahmini marjinal ortalamalar (%95 GA)`, svg: CH.lines(f1.labels, ser, f1.title, DS.title(Y.v), f2 ? f2.title : '') }); }
    const eff = ut.rows.filter(r => r.F !== undefined && r.name !== 'Düzeltilmiş model' && r.name !== '(Sabit)');
    out.push({ t: 'apa', text: `${titleL(Y.v)} üzerinde ${P.F.map(f => CH.esc(f.title)).join(' ve ')} değişken${P.F.length > 1 ? 'lerinin' : 'inin'} etki${P.F.length > 1 ? 'leri' : 'si'} ${cov.length ? `${cov.map(c => titleL(c.v)).join(', ')} kontrol edilerek ${P.F.length > 1 ? 'faktöriyel ' : ''}ANCOVA` : `${P.F.length > 1 ? P.F.length + ' yönlü (faktöriyel) ' : 'tek yönlü '}ANOVA`} ile incelenmiştir. ` + eff.map(r => `${CH.esc(r.name)} etkisi ${r.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${r.df}, ${g.dfe}) = ${apaN(r.F)}, ${apaP(r.p)}, η²<sub>p</sub> = ${apaR(r.pe2)}`).join('; ') + '.' + (eff.some(r => r.name.includes('×') && r.p < .05) ? ' Etkileşim anlamlı olduğundan ana etkiler profil grafiğiyle birlikte yorumlanmalıdır.' : '') });
    return out;
  }
};

/* ---------- MANOVA ---------- */
AN.manova = {
  title: 'Çok Değişkenli GLM (MANOVA)', group: GL, icon: 'Λ', keys: 'manova mancova çok değişkenli wilks pillai box m',
  help: '<p><b>Ne zaman?</b> Birden fazla ilişkili bağımlı değişkeni (ör. bir ölçeğin alt boyutları) aynı anda gruplara göre karşılaştırmak için. Ayrı ayrı ANOVA yapmanın şişirdiği Tip I hatayı kontrol eder.</p><p><b>Okuma:</b> Önce çok değişkenli testlere (Wilks lambda veya Box\'s M anlamlıysa daha dayanıklı olan Pillai izi) bakın; anlamlıysa tek değişkenli testlerle hangi bağımlı değişkenlerde fark olduğunu inceleyin.</p>',
  fields: [{ key: 'deps', label: 'Bağımlı değişkenler (en az 2)', multi: true, min: 2, numeric: true }, { key: 'fac', label: 'Sabit faktörler (en çok 2)', multi: true, min: 1 }, { key: 'cov', label: 'Kovaryatlar (MANCOVA, isteğe bağlı)', multi: true, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'desc', label: 'Betimsel istatistikler', def: true }, { key: 'box', label: 'Box\'s M kovaryans eşitliği testi', def: true }, { key: 'lev', label: 'Levene testleri', def: true }, { key: 'uni', label: 'Tek değişkenli testler', def: true }],
  run(sp) {
    const o = sp.o, D = sp.f.deps.map(DS.get).filter(Boolean), fac = sp.f.fac.map(DS.get).filter(Boolean).slice(0, 2), cov = (sp.f.cov || []).map(DS.get).filter(Boolean); if (D.length < 2 || !fac.length) return [];
    const P = glmPrep(D, fac, cov), Y = P.rows.map(r => D.map(it => it.col[r])), cells = cellsOf(P.F, P.rows);
    if (cells.size < P.F.reduce((a, f) => a * f.L, 1)) return [{ t: 'note', bad: true, text: 'Boş hücre var; tam faktöriyel model kurulamaz.' }];
    const g = ST.glm(Y, P.F, P.C); if (g.error) return [{ t: 'note', bad: true, text: g.error }];
    const out = [];
    if (o.desc) { const rows = []; D.forEach((it, k) => { P.F[0].labels.forEach((l, a) => { const d = ST.describe(Y.filter((_, i) => P.F[0].codes[i] === a).map(r => r[k])); rows.push([cell(a ? '' : DS.title(it.v), 'rh'), cell(l, 'rh2'), fmtN(d.mean), fmtN(d.sd), d.n]); }); const d = ST.describe(Y.map(r => r[k])); rows.push([cell('', 'rh'), cell('Toplam', 'rh2'), fmtN(d.mean), fmtN(d.sd), d.n]); }); out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [['', P.F[0].title, 'Ortalama', 'Std. sapma', 'N']], rows, rh: 2 }); }
    if (o.box && !cov.length) { const grp = [...cells.values()].map(ix => ix.map(i => Y[i])); const B = grp.every(x => x.length > D.length) ? ST.boxM(grp) : null; out.push(B ? { t: 'table', title: 'Box\'s M Kovaryans Matrislerinin Eşitliği Testi', head: [['Box\'s M', 'F', 'sd1', 'sd2', 'p']], rows: [[fmtN(B.M), fmtN(B.F), B.df1, fmtN(B.df2, 0), cell(fmtP(B.p), B.p < .001 ? 'lb' : '')]], rh: 0, foot: ['Box\'s M çok duyarlıdır; genellikle p < .001 ihlal kabul edilir (Tabachnick ve Fidell, 2013). İhlal varsa Pillai izini raporlayın.'] } : { t: 'note', text: 'Box\'s M hesaplanamadı: bazı hücrelerde gözlem sayısı bağımlı değişken sayısından az.' }); }
    const mrows = [], sep = []; g.effects.filter(e => e.kind !== 'cov' || true).forEach((e, i) => { const T = ST.mvTests(e.H, g.full.E, e.df, g.dfe); if (!T) return; if (mrows.length) sep.push(mrows.length); T.forEach((t, k) => mrows.push([cell(k ? '' : e.name, 'rh'), cell(t.name, 'rh2'), fmtN(t.v), fmtN(t.F) + (t.upper ? 'ᵇ' : ''), fmtN(t.df1, 0), fmtN(t.df2, 1), sigC(t.p), fmtN(t.pe2)])); });
    out.push({ t: 'table', title: 'Çok Değişkenli Testler', head: [['Etki', '', 'Değer', 'F', 'Hipotez sd', 'Hata sd', 'p', 'Kısmi η²']], rows: mrows, rh: 2, sep, foot: ['b. Bu istatistik, anlamlılık düzeyinin alt sınırını veren F üzerinde bir üst sınırdır.'] });
    if (o.lev) out.push({ t: 'table', title: 'Levene Hata Varyanslarının Eşitliği Testi', head: [['', 'F', 'sd1', 'sd2', 'p']], rows: D.map((it, k) => { const L = glmLevene(Y.map(r => r[k]), P.F); return [cell(DS.title(it.v), 'rh'), fmtN(L.F), L.df1, L.df2, cell(fmtP(L.p), L.p < .05 ? 'lb' : '')]; }), rh: 1 });
    if (o.uni) { const rows = [], sep2 = []; g.effects.forEach(e => { if (rows.length) sep2.push(rows.length); D.forEach((it, k) => { const ss = e.H[k][k], ms = ss / e.df, mse = g.full.E[k][k] / g.dfe, F = ms / mse, p = ST.pfUpper(F, e.df, g.dfe); rows.push([cell(k ? '' : e.name, 'rh'), cell(DS.title(it.v), 'rh2'), fmtN(ss), e.df, fmtN(ms), fmtN(F), sigC(p), fmtN(ss / (ss + g.full.E[k][k]))]); }); }); sep2.push(rows.length); D.forEach((it, k) => rows.push([cell(k ? '' : 'Hata', 'rh'), cell(DS.title(it.v), 'rh2'), fmtN(g.full.E[k][k]), g.dfe, fmtN(g.full.E[k][k] / g.dfe), '', '', '']));
      out.push({ t: 'table', title: 'Gruplar Arası Etkilerin Testleri (tek değişkenli)', head: [['Kaynak', 'Bağımlı değişken', 'Tip III KT', 'sd', 'Kareler ort.', 'F', 'p', 'Kısmi η²']], rows, rh: 2, sep: sep2, foot: [`Bonferroni düzeltmesi önerisi: tek değişkenli testleri α = .05 / ${D.length} = ${(0.05 / D.length).toFixed(4)} düzeyinde değerlendirin.`] }); }
    const ap = g.effects.filter(e => e.kind !== 'int').map(e => { const T = ST.mvTests(e.H, g.full.E, e.df, g.dfe); const w = T[1], pi = T[0]; return `${CH.esc(e.name)} etkisi ${w.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, Wilks Λ = ${apaR(w.v, 3)}, <i>F</i>(${w.df1}, ${apaN(w.df2, 1)}) = ${apaN(w.F)}, ${apaP(w.p)}, η²<sub>p</sub> = ${apaR(w.pe2)} (Pillai izi = ${apaR(pi.v, 3)}, ${apaP(pi.p)})`; });
    out.push({ t: 'apa', text: `${D.map(it => titleL(it.v)).join(', ')} bağımlı değişkenleri üzerinde ${P.F.map(f => CH.esc(f.title)).join(' ve ')} değişken${P.F.length > 1 ? 'lerinin' : 'inin'} etkisi ${cov.length ? 'MANCOVA' : 'MANOVA'} ile incelenmiştir. ` + ap.join('; ') + '.' });
    return out;
  }
};

/* ---------- tekrarlı ölçümler ---------- */
AN.rmanova = {
  title: 'Tekrarlı Ölçümler ANOVA', group: GL, icon: 'R', keys: 'tekrarlı ölçümler repeated measures karma desen mixed within mauchly küresellik greenhouse geisser ön test son test izleme',
  help: '<p><b>Ne zaman?</b> Aynı kişilerden üç veya daha fazla zamanda/koşulda alınan ölçümleri karşılaştırmak için (ör. ön test – son test – izleme). Gruplar arası faktör eklerseniz karma desen (ör. deney × kontrol) olur.</p><p><b>Küresellik:</b> Mauchly testi anlamlıysa düzeltilmiş satır raporlanır: ε < .75 ise Greenhouse-Geisser, değilse Huynh-Feldt (Girden, 1992). Panel doğru satırı ✓ ile işaretler.</p>',
  fields: [{ key: 'ws', label: 'Ölçümler (sırayla: 1., 2., 3. …)', multi: true, min: 2, numeric: true }, { key: 'bf', label: 'Gruplar arası faktör (isteğe bağlı)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'fname', label: 'Gruplar içi faktörün adı', type: 'text', def: 'Zaman' }, { key: 'desc', label: 'Betimsel istatistikler', def: true }, { key: 'mv', label: 'Çok değişkenli testler', def: false }, { key: 'pw', label: 'İkili karşılaştırmalar (Bonferroni)', def: true }, { key: 'plot', label: 'Profil grafiği', def: true }],
  run(sp) {
    const o = sp.o, W = sp.f.ws.map(DS.get).filter(Boolean), B = sp.f.bf && sp.f.bf[0] ? DS.get(sp.f.bf[0]) : null; if (W.length < 2) return [];
    const fn = String(o.fname || 'Zaman').trim() || 'Zaman';
    const rows = allRows().filter(r => W.every(it => validNum(it, r)) && (!B || okRow(B, r))); if (rows.length < W.length + 2) return [{ t: 'note', text: 'Yeterli eksiksiz vaka yok.' }];
    const Ym = rows.map(r => W.map(it => it.col[r])), bfac = B ? Object.assign(factorInfo(B, rows), { name: DS.title(B.v) }) : null;
    const R = ST.rmAnova(Ym, bfac); if (R.error) return [{ t: 'note', bad: true, text: R.error }];
    const rename = s => s.replace('Ölçüm', fn);
    const out = [{ t: 'table', title: 'Gruplar İçi Faktörler', head: [[fn, 'Bağımlı değişken']], rows: W.map((it, i) => [cell(i + 1, 'rh'), DS.title(it.v)]), rh: 1 }];
    if (bfac) out.push({ t: 'table', title: 'Gruplar Arası Faktörler', head: [['', 'N']], rows: bfac.labels.map((l, i) => [cell(l, 'rh'), bfac.codes.filter(c => c === i).length]), rh: 1 });
    if (o.desc) { const tr = []; W.forEach((it, k) => { (bfac ? bfac.labels : [null]).forEach((l, a) => { const d = ST.describe(Ym.filter((_, i) => !bfac || bfac.codes[i] === a).map(r => r[k])); tr.push([cell(a ? '' : DS.title(it.v), 'rh'), ...(bfac ? [cell(l, 'rh2')] : []), fmtN(d.mean), fmtN(d.sd), d.n]); }); if (bfac) { const d = ST.describe(Ym.map(r => r[k])); tr.push([cell('', 'rh'), cell('Toplam', 'rh2'), fmtN(d.mean), fmtN(d.sd), d.n]); } }); out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [['', ...(bfac ? [DS.title(B.v)] : []), 'Ortalama', 'Std. sapma', 'N']], rows: tr, rh: bfac ? 2 : 1 }); }
    if (o.mv && R.within[0].mv) { const mr = []; R.within.forEach(w => w.mv.forEach((t, k) => mr.push([cell(k ? '' : rename(w.name), 'rh'), cell(t.name, 'rh2'), fmtN(t.v), fmtN(t.F), fmtN(t.df1, 0), fmtN(t.df2, 0), sigC(t.p), fmtN(t.pe2)]))); out.push({ t: 'table', title: 'Çok Değişkenli Testler', head: [['Etki', '', 'Değer', 'F', 'Hipotez sd', 'Hata sd', 'p', 'Kısmi η²']], rows: mr, rh: 2 }); }
    const sph = R.mauchly; let useRow = 0;
    if (sph) { useRow = sph.p < .05 ? (R.gg < .75 ? 1 : 2) : 0; out.push({ t: 'table', title: 'Mauchly Küresellik Testi', head: [[{ v: '', cs: 5 }, { v: 'Epsilon', cs: 3, cls: 'grp' }], ['Gruplar içi etki', 'Mauchly W', 'Yaklaşık ki-kare', 'sd', 'p', 'Greenhouse-Geisser', 'Huynh-Feldt', 'Alt sınır']], rows: [[cell(fn, 'rh'), fmtN(sph.W), fmtN(sph.chi), sph.df, cell(fmtP(sph.p), sph.p < .05 ? 'lb' : ''), fmtN(R.gg), fmtN(R.hf), fmtN(R.lb)]], rh: 1, foot: [sph.p < .05 ? `Küresellik varsayımı ihlal edildi; ε(GG) = ${R.gg.toFixed(3)} ${R.gg < .75 ? '< .75 olduğundan Greenhouse-Geisser' : '≥ .75 olduğundan Huynh-Feldt'} düzeltmesi raporlanmalı.` : 'Küresellik varsayımı karşılandı.'] }); }
    else out.push({ t: 'note', text: 'İki ölçüm olduğunda küresellik varsayımı her zaman karşılanır (Mauchly testi gerekmez).' });
    const wr = [], sep = []; R.within.forEach(w => { if (wr.length) sep.push(wr.length); w.rows.forEach((r, k) => wr.push([cell(k ? '' : rename(w.name), 'rh'), cell(r.lab + (k === useRow ? ' ✓' : ''), 'rh2'), fmtN(r.ss), fmtN(r.df, r.df % 1 ? 3 : 0), fmtN(r.ms), fmtN(r.F), sigC(r.p), fmtN(r.pe2)])); });
    sep.push(wr.length); R.err.forEach((r, k) => wr.push([cell(k ? '' : `Hata (${fn})`, 'rh'), cell(r.lab, 'rh2'), fmtN(r.ss), fmtN(r.df, r.df % 1 ? 3 : 0), fmtN(r.ms), '', '', '']));
    out.push({ t: 'table', title: 'Gruplar İçi Etkilerin Testleri', head: [['Kaynak', '', 'Tip III KT', 'sd', 'Kareler ort.', 'F', 'p', 'Kısmi η²']], rows: wr, rh: 2, sep, foot: ['✓ raporlanması önerilen satır.'] });
    out.push({ t: 'table', title: 'Gruplar Arası Etkilerin Testleri', head: [['Kaynak', 'Tip III KT', 'sd', 'Kareler ort.', 'F', 'p', 'Kısmi η²']], rows: R.between.rows.map(r => r.F !== undefined ? [cell(r.name, 'rh'), fmtN(r.ss), r.df, fmtN(r.ms), fmtN(r.F), sigC(r.p), fmtN(r.pe2)] : [cell(r.name, 'rh'), fmtN(r.ss), r.df, fmtN(r.ms), '', '', '']), rh: 1, foot: ['Dönüştürülmüş değişken: ortalama.'] });
    // ikili karşılaştırmalar (ağırlıksız marjinal ortalamalar, Bonferroni)
    const k = W.length, means = W.map((_, j) => { const gg = ST.glm(Ym.map(r => [r[j]]), bfac ? [bfac] : [], []); return ST.emm(gg, [], [], {}); });
    if (o.pw) { const pr = []; const m = k * (k - 1) / 2; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { if (i === j) continue; const gg = ST.glm(Ym.map(r => [r[i] - r[j]]), bfac ? [bfac] : [], []), e = ST.emm(gg, [], [], {}), t = e.est / e.se, p = Math.min(1, 2 * (1 - ST.pt(Math.abs(t), gg.dfe)) * m); pr.push([cell(j === (i ? 0 : 1) ? `${i + 1}` : '', 'rh'), cell(String(j + 1), 'rh2'), fmtN(e.est) + (p < .05 ? '*' : ''), fmtN(e.se), sigC(p)]); }
      out.push({ t: 'table', title: `İkili Karşılaştırmalar — ${fn}`, head: [[`(I) ${fn}`, `(J) ${fn}`, 'Ort. farkı (I−J)', 'Std. hata', 'p']], rows: pr, rh: 2, foot: ['Tahmini marjinal ortalamalara dayalıdır. Çoklu karşılaştırma düzeltmesi: Bonferroni. * .05 düzeyinde anlamlı.'] }); }
    if (o.plot) { const ser = bfac ? bfac.labels.map((l, a) => ({ name: l, values: W.map((_, j) => ST.mean(Ym.filter((_, i) => bfac.codes[i] === a).map(r => r[j]))) })) : [{ name: fn, values: means.map(e => e.est), err: means.map(e => [e.lo, e.hi]) }]; out.push({ t: 'chart', title: `Profil grafiği — ${fn}`, svg: CH.lines(W.map((it, i) => `${i + 1}. ${it.v.name}`), ser, fn, 'Ortalama', bfac ? DS.title(B.v) : '') }); }
    const w0 = R.within[0], r0 = w0.rows[useRow];
    let apa = `${W.map(it => titleL(it.v)).join(', ')} ölçümleri ${bfac ? `ve ${titleL(B.v)} grupları ` : ''}${bfac ? 'karma desen (' + bfac.L + '×' + k + ') ANOVA' : 'tekrarlı ölçümler ANOVA'} ile karşılaştırılmıştır. ` + (sph ? (sph.p < .05 ? `Mauchly testi küresellik varsayımının ihlal edildiğini gösterdiğinden (χ²(${sph.df}) = ${apaN(sph.chi)}, ${apaP(sph.p)}) ${useRow === 1 ? 'Greenhouse-Geisser' : 'Huynh-Feldt'} düzeltmesi uygulanmıştır (ε = ${apaR(useRow === 1 ? R.gg : R.hf, 3)}). ` : `Küresellik varsayımı karşılanmıştır (Mauchly <i>W</i> = ${apaR(sph.W, 3)}, ${apaP(sph.p)}). `) : '');
    apa += `${CH.esc(fn)} etkisi ${r0.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${apaN(r0.df, r0.df % 1 ? 2 : 0)}, ${apaN(R.err[useRow].df, R.err[useRow].df % 1 ? 2 : 0)}) = ${apaN(r0.F)}, ${apaP(r0.p)}, η²<sub>p</sub> = ${apaR(r0.pe2)}.`;
    if (bfac) { const w1 = R.within[1].rows[useRow], bt = R.between.rows.find(r => r.F !== undefined && r.name !== '(Sabit)'); apa += ` ${CH.esc(fn)} × ${titleL(B.v)} etkileşimi ${w1.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${apaN(w1.df, w1.df % 1 ? 2 : 0)}, ${apaN(R.err[useRow].df, R.err[useRow].df % 1 ? 2 : 0)}) = ${apaN(w1.F)}, ${apaP(w1.p)}, η²<sub>p</sub> = ${apaR(w1.pe2)}` + (bt ? `; ${titleL(B.v)} ana etkisi ${bt.p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>F</i>(${bt.df}, ${R.dfe}) = ${apaN(bt.F)}, ${apaP(bt.p)}, η²<sub>p</sub> = ${apaR(bt.pe2)}.` : '.'); }
    out.push({ t: 'apa', text: apa });
    return out;
  }
};
