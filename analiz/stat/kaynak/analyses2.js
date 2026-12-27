/* ===== Acadex Stat — Faz 2 analizleri ===== */
const numVals = (it, rows) => rows.map(r => it.col[r]);
const validNum = (it, r) => typeof it.col[r] === 'number' && !DS.isMiss(it.v, it.col[r]);
const allRows = () => [...Array(DS.n()).keys()];
const effTxt = (lab, v) => DL`${lab === 'd' ? '' : ''}${ST.effLabel[lab](v)} düzeyde`;
const sigWord = p => p < .05;
const titleL = v => CH.esc(DS.title(v));
function parseNum(s, def) { const n = Number(String(s ?? '').replace(',', '.')); return isFinite(n) && String(s ?? '').trim() !== '' ? n : def; }
// iki grup tanımı
function twoGroups(g, o) {
  const cats = DS.cats(g.v, g.col);
  if (String(o.g1 ?? '').trim() !== '' && String(o.g2 ?? '').trim() !== '') {
    const pick = s => { const n = parseNum(s, null); return g.v.type === 'numeric' ? n : String(s).trim(); };
    const a = pick(o.g1), b = pick(o.g2); return { a, b, la: DS.lab(g.v, a), lb: DS.lab(g.v, b) };
  }
  if (cats.length === 2) return { a: cats[0].x, b: cats[1].x, la: cats[0].label, lb: cats[1].label };
  return { err: DL`Gruplama değişkeninde ${cats.length} kategori var. Karşılaştırılacak iki grubun kodlarını "Grup 1" ve "Grup 2" kutularına yazın (ör. 1 ve 2) ya da 3+ grup için Tek Yönlü ANOVA kullanın.` };
}
// varsayım danışmanı
function normalityRows(label, vals) {
  const n = vals.length, sw = n >= 3 && n <= 5000 ? ST.shapiroWilk(vals) : null, d = ST.describe(vals);
  return { label, n, sw, skew: d.skew, kurt: d.kurt, ok: n >= 50 ? (Math.abs(d.skew) <= 1.5 && Math.abs(d.kurt) <= 1.5) : (sw ? sw.p >= .05 : true) };
}
function assumptionBlock(rows, lev) {
  const tr = rows.map(r => [cell(r.label, 'rh'), r.n, r.sw ? fmtN(r.sw.W) : '', r.sw ? cell(fmtP(r.sw.p), r.sw.p < .05 ? 'lb' : '') : '', fmtN(r.skew), fmtN(r.kurt), cell(r.ok ? '✓ Uygun' : '✕ Sorunlu', r.ok ? '' : 'lb')]);
  const out = [{ t: 'table', title: 'Varsayım Kontrolü — Normallik', head: [['Grup / değişken', 'n', 'Shapiro-Wilk W', 'p', 'Çarpıklık', 'Basıklık', 'Karar']], rows: tr, rh: 1, foot: ['Karar: n < 50 için Shapiro-Wilk p ≥ .05; n ≥ 50 için çarpıklık ve basıklık ±1,5 aralığında (Tabachnick ve Fidell, 2013).'] }];
  if (lev) out.push({ t: 'table', title: 'Varyansların Homojenliği (Levene)', head: [['Ölçüt', 'Levene F', 'sd1', 'sd2', 'p']], rows: lev.map(([l, x]) => [cell(l, 'rh'), fmtN(x.F), x.df1, fmtN(x.df2, 0), cell(fmtP(x.p), x.p < .05 ? 'lb' : '')]), rh: 1 });
  return out;
}

/* ---------- Ortalamalar (Means) ---------- */
AN.means = {
  title: 'Ortalamalar', group: 'Ortalamaları Karşılaştır', icon: 'x̄', keys: 'means ortalama grup karşılaştır eta',
  help: '<p><b>Ne zaman?</b> Bir veya daha fazla sürekli değişkenin ortalamasını gruplara göre (ör. fakülteye göre not ortalaması) tek tabloda görmek için.</p><p><b>Değişken türü:</b> Bağımlı: sayısal. Bağımsız: kategorik.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişkenler', multi: true, min: 1, numeric: true }, { key: 'ind', label: 'Bağımsız (gruplama)', multi: false, min: 1 }],
  opts: [{ g: 'Hücre istatistikleri' }, { key: 'median', label: 'Medyan', def: false }, { key: 'se', label: 'Ortalamanın standart hatası', def: false }, { key: 'minmax', label: 'Minimum ve maksimum', def: false }, { g: 'Birinci katman istatistikleri' }, { key: 'anova', label: 'ANOVA tablosu ve eta', def: false }],
  run(sp) {
    const o = sp.o, deps = sp.f.dep.map(DS.get).filter(x => x && x.v.type === 'numeric'), g = DS.get(sp.f.ind[0]); if (!deps.length || !g) return [];
    const out = [];
    deps.forEach(dv => {
      const rows = allRows().filter(r => validNum(dv, r) && !DS.isMiss(g.v, g.col[r])); const grs = groupRows(g, rows);
      const cols = [['Ortalama', d => fmtN(d.mean)], ['N', d => d.n], ['Std. sapma', d => fmtN(d.sd)]];
      if (o.median) cols.push(['Medyan', d => fmtN(d.median)]); if (o.se) cols.push(['Ort. SH', d => fmtN(d.se)]); if (o.minmax) { cols.push(['Minimum', d => fmtN(d.min)]); cols.push(['Maksimum', d => fmtN(d.max)]); }
      const D = grs.map(G => ST.describe(G.rows.map(r => dv.col[r]))), T = ST.describe(rows.map(r => dv.col[r]));
      const tr = grs.map((G, i) => [cell(G.label, 'rh'), ...cols.map(c => c[1](D[i]))]); tr.push([cell('Toplam', 'rh'), ...cols.map(c => c[1](T))]);
      out.push({ t: 'table', title: DL`${DS.title(dv.v)} — ${DS.title(g.v)} grubuna göre`, head: [[DS.title(g.v), ...cols.map(c => c[0])]], rows: tr, rh: 1, sep: [tr.length - 1] });
      if (o.anova && grs.length > 1) {
        const a = ST.anova1(grs.map(G => G.rows.map(r => dv.col[r])));
        out.push({ t: 'table', title: 'ANOVA Tablosu', head: [['', 'Kareler toplamı', 'sd', 'Kareler ort.', 'F', 'p']], rows: [[cell('Gruplar arası', 'rh'), fmtN(a.ssb), a.dfb, fmtN(a.msb), fmtN(a.F), cell(fmtP(a.p), a.p < .05 ? 'sig' : '')], [cell('Gruplar içi', 'rh'), fmtN(a.ssw), a.dfw, fmtN(a.msw), '', ''], [cell('Toplam', 'rh'), fmtN(a.sst), a.dfb + a.dfw, '', '', '']], rh: 1 });
        out.push({ t: 'table', title: 'İlişki Ölçüleri', head: [['', 'Eta', 'Eta kare']], rows: [[cell(`${DS.title(dv.v)} × ${DS.title(g.v)}`, 'rh'), fmtN(Math.sqrt(a.eta2)), fmtN(a.eta2)]], rh: 1 });
      }
    });
    return out;
  }
};

/* ---------- Tek örneklem t ---------- */
AN.t1 = {
  title: 'Tek Örneklem t-Testi', group: 'Ortalamaları Karşılaştır', icon: 't₁', keys: 'tek örneklem t testi one sample sabit değer',
  help: '<p><b>Ne zaman?</b> Bir grubun ortalamasını bilinen bir değerle karşılaştırmak için (ör. öğrencilerin memnuniyet ortalaması ölçeğin orta noktası olan 3\'ten farklı mı?).</p><p><b>Varsayım:</b> Değişken yaklaşık normal dağılmalı (n ≥ 30 ise test dayanıklıdır).</p><p><b>Okuma:</b> <i>p</i> < .05 ise ortalama test değerinden anlamlı biçimde farklıdır; Cohen <i>d</i> farkın büyüklüğünü verir.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }],
  opts: [{ key: 'mu', label: 'Test değeri', type: 'text', def: '0' }, { key: 'assump', label: 'Varsayım kontrolü (normallik)', def: true }],
  run(sp) {
    const mu = parseNum(sp.o.mu, NaN); if (!isFinite(mu)) return [{ t: 'note', text: 'Geçerli bir test değeri girin.' }];
    const its = sp.f.vars.map(DS.get).filter(x => x && x.v.type === 'numeric'), R = its.map(it => ({ it, r: ST.ttestOne(allRows().filter(r => validNum(it, r)).map(r => it.col[r]), mu) })).filter(x => x.r.n > 1);
    const out = [{ t: 'table', title: 'Tek Örneklem İstatistikleri', head: [['', 'N', 'Ortalama', 'Std. sapma', 'Ort. SH']], rows: R.map(x => [cell(DS.title(x.it.v), 'rh'), x.r.n, fmtN(x.r.m), fmtN(x.r.sd), fmtN(x.r.se)]), rh: 1 },
      { t: 'table', title: DL`Tek Örneklem Testi (test değeri = ${mu})`, head: [['', 't', 'sd', 'p (2-yönlü)', 'Ort. farkı', '%95 GA alt', '%95 GA üst', 'Cohen d']], rows: R.map(x => [cell(DS.title(x.it.v), 'rh'), fmtN(x.r.t), x.r.df, cell(fmtP(x.r.p), x.r.p < .05 ? 'sig' : ''), fmtN(x.r.md), fmtN(x.r.lo), fmtN(x.r.hi), fmtN(x.r.d)]), rh: 1 }];
    if (sp.o.assump) out.push(...assumptionBlock(R.map(x => normalityRows(x.it.v.name, allRows().filter(r => validNum(x.it, r)).map(r => x.it.col[r])))));
    out.push({ t: 'apa', text: R.map(x => DL`${titleL(x.it.v)} ortalaması (<i>M</i> = ${apaN(x.r.m)}, <i>SS</i> = ${apaN(x.r.sd)}) test değeri ${mu} ile karşılaştırıldığında ${sigWord(x.r.p) ? 'anlamlı düzeyde ' + (x.r.md > 0 ? 'yüksektir' : 'düşüktür') : 'anlamlı bir fark bulunmamıştır'}, <i>t</i>(${x.r.df}) = ${apaN(x.r.t)}, ${apaP(x.r.p)}, <i>d</i> = ${apaN(x.r.d)} (${ST.effLabel.d(x.r.d)} etki).`).join('<br><br>') });
    return out;
  }
};

/* ---------- Bağımsız örneklem t ---------- */
AN.tind = {
  title: 'Bağımsız Örneklem t-Testi', group: 'Ortalamaları Karşılaştır', icon: 't₂', keys: 'bağımsız örneklem t testi iki grup independent levene welch cohen',
  help: '<p><b>Ne zaman?</b> İki bağımsız grubun (ör. kadın-erkek) ortalamalarını karşılaştırmak için.</p><p><b>Değişken türü:</b> Test: sayısal. Gruplama: iki kategorili değişken (daha fazla kategori varsa iki kodu yazın).</p><p><b>Varsayımlar:</b> Her grupta normallik ve varyans homojenliği. Levene <i>p</i> < .05 ise "Varyanslar eşit değil" (Welch) satırını okuyun — panel bunu sizin için seçer.</p><p><b>Normal değilse:</b> Mann-Whitney U testine geçin.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }],
  opts: [{ g: 'Grupları tanımla (isteğe bağlı)' }, { key: 'g1', label: 'Grup 1 kodu', type: 'text', def: '' }, { key: 'g2', label: 'Grup 2 kodu', type: 'text', def: '' }, { g: 'Seçenekler' }, { key: 'assump', label: 'Varsayım kontrolü', def: true }, { key: 'eff', label: 'Etki büyüklükleri', def: true }, { key: 'chart', label: 'Ortalama grafiği (%95 GA)', def: false }],
  run(sp) {
    const g = DS.get(sp.f.g[0]); if (!g) return []; const gd = twoGroups(g, sp.o); if (gd.err) return [{ t: 'note', text: gd.err }];
    const its = sp.f.vars.map(DS.get).filter(x => x && x.v.type === 'numeric'); const out = [], R = [];
    its.forEach(it => { const rows = allRows().filter(r => validNum(it, r)); const A = rows.filter(r => g.col[r] === gd.a).map(r => it.col[r]), B = rows.filter(r => g.col[r] === gd.b).map(r => it.col[r]); if (A.length > 1 && B.length > 1) R.push({ it, A, B, r: ST.ttestInd(A, B) }); });
    if (!R.length) return [{ t: 'note', text: 'Her iki grupta da en az iki geçerli gözlem olmalı. Grup kodlarını kontrol edin.' }];
    out.push({ t: 'table', title: 'Grup İstatistikleri', head: [['', DS.title(g.v), 'N', 'Ortalama', 'Std. sapma', 'Ort. SH']], rows: R.flatMap(x => [[cell(DS.title(x.it.v), 'rh'), cell(gd.la, 'rh2'), x.r.n1, fmtN(x.r.m1), fmtN(x.r.sd1), fmtN(x.r.sd1 / Math.sqrt(x.r.n1))], [cell('', 'rh'), cell(gd.lb, 'rh2'), x.r.n2, fmtN(x.r.m2), fmtN(x.r.sd2), fmtN(x.r.sd2 / Math.sqrt(x.r.n2))]]), rh: 2 });
    const tr = [], sep = [];
    R.forEach(x => { const L = x.r.levene, eqOk = L.p >= .05; if (tr.length) sep.push(tr.length);
      tr.push([cell(DS.title(x.it.v), 'rh'), cell('Varyanslar eşit' + (eqOk ? ' ✓' : ''), 'rh2'), fmtN(L.F), cell(fmtP(L.p), L.p < .05 ? 'lb' : ''), fmtN(x.r.pooled.t), x.r.pooled.df, cell(fmtP(x.r.pooled.p), x.r.pooled.p < .05 && eqOk ? 'sig' : ''), fmtN(x.r.d), fmtN(x.r.pooled.se), fmtN(x.r.pooled.lo), fmtN(x.r.pooled.hi)]);
      tr.push([cell('', 'rh'), cell('Varyanslar eşit değil' + (eqOk ? '' : ' ✓'), 'rh2'), '', '', fmtN(x.r.welch.t), fmtN(x.r.welch.df), cell(fmtP(x.r.welch.p), x.r.welch.p < .05 && !eqOk ? 'sig' : ''), fmtN(x.r.d), fmtN(x.r.welch.se), fmtN(x.r.welch.lo), fmtN(x.r.welch.hi)]); });
    out.push({ t: 'table', title: 'Bağımsız Örneklem Testi', head: [[{ v: '', cs: 2 }, { v: 'Levene testi', cs: 2, cls: 'grp' }, { v: 'Ortalamaların eşitliği için t-testi', cs: 7, cls: 'grp' }], [{ v: '', cs: 2 }, 'F', 'p', 't', 'sd', 'p (2-yönlü)', 'Ort. farkı', 'Farkın SH', '%95 GA alt', '%95 GA üst']], rows: tr, rh: 2, sep, foot: ['✓ işareti, Levene testine göre raporlanması gereken satırı gösterir.'] });
    if (sp.o.eff) out.push({ t: 'table', title: 'Etki Büyüklükleri', head: [['', 'Ölçü', 'Değer', '%95 GA alt', '%95 GA üst', 'Yorum']], rows: R.flatMap(x => [[cell(DS.title(x.it.v), 'rh'), cell('Cohen d', 'rh2'), fmtN(x.r.cohenD), fmtN(x.r.dLo), fmtN(x.r.dHi), ST.effLabel.d(x.r.cohenD)], [cell('', 'rh'), cell('Hedges g', 'rh2'), fmtN(x.r.hedgesG), '', '', ST.effLabel.d(x.r.hedgesG)], [cell('', 'rh'), cell('Glass Δ', 'rh2'), fmtN(x.r.glass), '', '', '']]), rh: 2, foot: ['Cohen d için havuzlanmış standart sapma kullanılmıştır. GA yaklaşık (Hedges ve Olkin). Yorum: .20 küçük, .50 orta, .80 büyük (Cohen, 1988).'] });
    if (sp.o.assump) R.forEach(x => out.push(...assumptionBlock([normalityRows(`${x.it.v.name} · ${gd.la}`, x.A), normalityRows(`${x.it.v.name} · ${gd.lb}`, x.B)], null)));
    const notes = R.filter(x => { const small = Math.min(x.r.n1, x.r.n2) < 30; const nA = normalityRows('', x.A), nB = normalityRows('', x.B); return small && (!nA.ok || !nB.ok); });
    if (notes.length) out.push({ t: 'note', text: DL`<b>Varsayım uyarısı:</b> ${notes.map(x => CH.esc(x.it.v.name)).join(', ')} için gruplardan en az birinde normallik sağlanmıyor ve örneklem küçük. Sonucu <b>Mann-Whitney U</b> testiyle doğrulamanız önerilir.` });
    out.push({ t: 'apa', text: R.map(x => { const eq = x.r.levene.p >= .05, T = eq ? x.r.pooled : x.r.welch; return (eq ? '' : DL`Varyansların homojenliği varsayımı karşılanmadığından (Levene <i>F</i>(1, ${x.r.levene.df2}) = ${apaN(x.r.levene.F)}, ${apaP(x.r.levene.p)}) Welch düzeltmeli <i>t</i> testi sonuçları raporlanmıştır. `) +
      DL`${titleL(x.it.v)} puanları bakımından ${CH.esc(gd.la)} (<i>M</i> = ${apaN(x.r.m1)}, <i>SS</i> = ${apaN(x.r.sd1)}) ve ${CH.esc(gd.lb)} (<i>M</i> = ${apaN(x.r.m2)}, <i>SS</i> = ${apaN(x.r.sd2)}) grupları arasında ${sigWord(T.p) ? 'anlamlı bir fark bulunmuştur' : 'anlamlı bir fark bulunmamıştır'}, <i>t</i>(${eq ? T.df : apaN(T.df)}) = ${apaN(T.t)}, ${apaP(T.p)}, <i>d</i> = ${apaN(x.r.cohenD)}` + (sigWord(T.p) ? DL`; fark ${ST.effLabel.d(x.r.cohenD)} etki büyüklüğündedir.` : '.'); }).join('<br><br>') });
    if (sp.o.chart) R.forEach(x => { const a = ST.describe(x.A), b = ST.describe(x.B); out.push({ t: 'chart', title: DL`Ortalama ${DS.title(x.it.v)} (%95 GA)`, svg: CH.bars([gd.la, gd.lb], [a.mean, b.mean], DS.title(g.v), 'Ortalama', { err: [[a.ciLo, a.ciHi], [b.ciLo, b.ciHi]], showVals: v => v.toFixed(2) }) }); });
    return out;
  }
};

/* ---------- Eşleştirilmiş t ---------- */
AN.tpair = {
  title: 'Eşleştirilmiş Örneklem t-Testi', group: 'Ortalamaları Karşılaştır', icon: 't₃', keys: 'eşleştirilmiş bağımlı örneklem paired ön test son test t testi',
  help: '<p><b>Ne zaman?</b> Aynı kişilerin iki ölçümünü karşılaştırmak için (ör. ön test – son test).</p><p><b>Kullanım:</b> "1. ölçüm" ve "2. ölçüm" alanlarına değişkenleri aynı sırayla ekleyin; her sıradaki çift ayrı test edilir.</p><p><b>Varsayım:</b> Fark puanları normal dağılmalı. Normal değilse Wilcoxon işaretli sıralar testine geçin.</p>',
  fields: [{ key: 'a', label: '1. ölçüm (ör. ön test)', multi: true, min: 1, numeric: true }, { key: 'b', label: '2. ölçüm (ör. son test)', multi: true, min: 1, numeric: true }],
  opts: [{ key: 'assump', label: 'Varsayım kontrolü (fark puanlarının normalliği)', def: true }],
  run(sp) {
    const k = Math.min(sp.f.a.length, sp.f.b.length); if (sp.f.a.length !== sp.f.b.length) return [{ t: 'note', text: 'İki alana eşit sayıda değişken ekleyin; çiftler sırayla eşleştirilir.' }];
    const R = []; for (let i = 0; i < k; i++) { const A = DS.get(sp.f.a[i]), B = DS.get(sp.f.b[i]); if (!A || !B) continue; const rows = allRows().filter(r => validNum(A, r) && validNum(B, r)); if (rows.length > 1) R.push({ A, B, rows, r: ST.ttestPaired(rows.map(r => A.col[r]), rows.map(r => B.col[r])) }); }
    if (!R.length) return [{ t: 'note', text: 'Eşleşen geçerli gözlem bulunamadı.' }];
    const nm = x => `${x.A.v.name} – ${x.B.v.name}`;
    const out = [{ t: 'table', title: 'Eşleştirilmiş Örneklem İstatistikleri', head: [['', '', 'Ortalama', 'N', 'Std. sapma', 'Ort. SH']], rows: R.flatMap((x, i) => [[cell('Çift ' + (i + 1), 'rh'), cell(DS.title(x.A.v), 'rh2'), fmtN(x.r.m1), x.r.n, fmtN(x.r.sd1), fmtN(x.r.sd1 / Math.sqrt(x.r.n))], [cell('', 'rh'), cell(DS.title(x.B.v), 'rh2'), fmtN(x.r.m2), x.r.n, fmtN(x.r.sd2), fmtN(x.r.sd2 / Math.sqrt(x.r.n))]]), rh: 2 },
      { t: 'table', title: 'Eşleştirilmiş Örneklem Korelasyonları', head: [['', '', 'N', 'Korelasyon', 'p']], rows: R.map((x, i) => [cell('Çift ' + (i + 1), 'rh'), cell(nm(x), 'rh2'), x.r.n, fmtN(x.r.r), fmtP(x.r.pr)]), rh: 2 },
      { t: 'table', title: 'Eşleştirilmiş Örneklem Testi', head: [[{ v: '', cs: 2 }, { v: 'Eşleştirilmiş farklar', cs: 5, cls: 'grp' }, '', '', '', ''], [{ v: '', cs: 2 }, 'Ortalama', 'Std. sapma', 'Ort. SH', '%95 GA alt', '%95 GA üst', 't', 'sd', 'p (2-yönlü)', 'Cohen dz']], rows: R.map((x, i) => [cell('Çift ' + (i + 1), 'rh'), cell(nm(x), 'rh2'), fmtN(x.r.md), fmtN(x.r.sd), fmtN(x.r.se), fmtN(x.r.lo), fmtN(x.r.hi), fmtN(x.r.t), x.r.df, cell(fmtP(x.r.p), x.r.p < .05 ? 'sig' : ''), fmtN(x.r.dz)]), rh: 2, foot: ['Fark = 1. ölçüm − 2. ölçüm. Cohen dz = fark ortalaması / farkların standart sapması.'] }];
    if (sp.o.assump) out.push(...assumptionBlock(R.map(x => normalityRows(DL`Fark: ${nm(x)}`, x.rows.map(r => x.A.col[r] - x.B.col[r])))));
    out.push({ t: 'apa', text: R.map(x => DL`${titleL(x.A.v)} (<i>M</i> = ${apaN(x.r.m1)}, <i>SS</i> = ${apaN(x.r.sd1)}) ile ${titleL(x.B.v)} (<i>M</i> = ${apaN(x.r.m2)}, <i>SS</i> = ${apaN(x.r.sd2)}) puanları arasında ${sigWord(x.r.p) ? 'anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'}, <i>t</i>(${x.r.df}) = ${apaN(x.r.t)}, ${apaP(x.r.p)}, <i>d<sub>z</sub></i> = ${apaN(x.r.dz)}${sigWord(x.r.p) ? DL` (${ST.effLabel.d(x.r.dz)} etki)` : ''}.`).join('<br><br>') });
    return out;
  }
};

/* ---------- Tek yönlü ANOVA ---------- */
AN.anova = {
  title: 'Tek Yönlü ANOVA', group: 'Ortalamaları Karşılaştır', icon: 'F', keys: 'anova tek yönlü varyans analizi post hoc tukey games howell bonferroni welch brown forsythe',
  help: '<p><b>Ne zaman?</b> Üç veya daha fazla bağımsız grubun ortalamalarını karşılaştırmak için (ör. dört fakültenin not ortalamaları).</p><p><b>Varsayımlar:</b> Her grupta normallik ve varyans homojenliği. Levene <i>p</i> < .05 ise Welch ANOVA ve Games-Howell sonuçlarını raporlayın — panel öneriyi yapar.</p><p><b>Post hoc:</b> ANOVA anlamlıysa hangi grupların farklı olduğunu gösterir. Varyanslar eşitse Tukey, değilse Games-Howell.</p><p><b>Normal değilse:</b> Kruskal-Wallis testine geçin.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişkenler', multi: true, min: 1, numeric: true }, { key: 'f', label: 'Faktör (gruplar)', multi: false, min: 1 }],
  opts: [{ g: 'İstatistikler' }, { key: 'desc', label: 'Betimsel istatistikler', def: true }, { key: 'homog', label: 'Varyans homojenliği (Levene)', def: true }, { key: 'robust', label: 'Welch ve Brown-Forsythe', def: true }, { key: 'eff', label: 'Etki büyüklükleri (η², ω²)', def: true }, { key: 'assump', label: 'Normallik kontrolü (gruplara göre)', def: false },
    { g: 'Post hoc' }, { key: 'ph', label: 'Yöntem', type: 'select', def: 'auto', choices: [['auto', 'Otomatik (Levene\'e göre Tukey / Games-Howell)'], ['tukey', 'Tukey HSD'], ['bonferroni', 'Bonferroni'], ['gh', 'Games-Howell'], ['none', 'Yok']] }, { key: 'chart', label: 'Ortalama grafiği (%95 GA)', def: false }],
  run(sp) {
    const o = sp.o, f = DS.get(sp.f.f[0]); const deps = sp.f.dep.map(DS.get).filter(x => x && x.v.type === 'numeric'); if (!f || !deps.length) return [];
    const out = [], apa = [];
    deps.forEach(dv => {
      const rows = allRows().filter(r => validNum(dv, r) && !DS.isMiss(f.v, f.col[r])); const grs = groupRows(f, rows).filter(G => G.rows.length > 0);
      if (grs.length < 2) { out.push({ t: 'note', text: DL`${CH.esc(dv.v.name)}: en az iki grup gerekir.` }); return; }
      if (grs.some(G => G.rows.length < 2)) { out.push({ t: 'note', text: DL`${CH.esc(dv.v.name)}: her grupta en az iki gözlem olmalı (${grs.filter(G => G.rows.length < 2).map(G => CH.esc(G.label)).join(', ')} grubunda yetersiz).` }); return; }
      if (grs.length > 30) { out.push({ t: 'note', text: 'Faktörde 30\'dan fazla grup var; sürekli bir değişken mi seçildi?' }); return; }
      const X = grs.map(G => G.rows.map(r => dv.col[r])), a = ST.anova1(X), lev = ST.levene(X), levm = ST.levene(X, 'median'), D = X.map(ST.describe), T = ST.describe(X.flat());
      const T_ = DS.title(dv.v);
      if (o.desc) { const tr = grs.map((G, i) => [cell(G.label, 'rh'), D[i].n, fmtN(D[i].mean), fmtN(D[i].sd), fmtN(D[i].se), fmtN(D[i].ciLo), fmtN(D[i].ciHi), fmtN(D[i].min), fmtN(D[i].max)]); tr.push([cell('Toplam', 'rh'), T.n, fmtN(T.mean), fmtN(T.sd), fmtN(T.se), fmtN(T.ciLo), fmtN(T.ciHi), fmtN(T.min), fmtN(T.max)]);
        out.push({ t: 'table', title: DL`Betimsel İstatistikler — ${T_}`, head: [['', 'N', 'Ortalama', 'Std. sapma', 'Std. hata', '%95 GA alt', '%95 GA üst', 'Min.', 'Maks.']], rows: tr, rh: 1, sep: [tr.length - 1] }); }
      if (o.homog) out.push({ t: 'table', title: 'Varyansların Homojenliği Testi', head: [['', 'Levene F', 'sd1', 'sd2', 'p']], rows: [[cell('Ortalamaya göre', 'rh'), fmtN(lev.F), lev.df1, lev.df2, cell(fmtP(lev.p), lev.p < .05 ? 'lb' : '')], [cell('Medyana göre', 'rh'), fmtN(levm.F), levm.df1, levm.df2, cell(fmtP(levm.p), levm.p < .05 ? 'lb' : '')]], rh: 1 });
      out.push({ t: 'table', title: DL`ANOVA — ${T_}`, head: [['', 'Kareler toplamı', 'sd', 'Kareler ort.', 'F', 'p']], rows: [[cell('Gruplar arası', 'rh'), fmtN(a.ssb), a.dfb, fmtN(a.msb), fmtN(a.F), cell(fmtP(a.p), a.p < .05 ? 'sig' : '')], [cell('Gruplar içi', 'rh'), fmtN(a.ssw), a.dfw, fmtN(a.msw), '', ''], [cell('Toplam', 'rh'), fmtN(a.sst), a.dfb + a.dfw, '', '', '']], rh: 1 });
      const W = ST.welchAnova(X), BF = ST.brownForsythe(X);
      if (o.robust) out.push({ t: 'table', title: 'Ortalamaların Eşitliği İçin Dayanıklı Testler', head: [['', 'İstatistik', 'sd1', 'sd2', 'p']], rows: [[cell('Welch', 'rh'), fmtN(W.F), W.df1, fmtN(W.df2), cell(fmtP(W.p), W.p < .05 ? 'sig' : '')], [cell('Brown-Forsythe', 'rh'), fmtN(BF.F), BF.df1, fmtN(BF.df2), cell(fmtP(BF.p), BF.p < .05 ? 'sig' : '')]], rh: 1, foot: ['Asimptotik F dağılımı.'] });
      if (o.eff) out.push({ t: 'table', title: 'ANOVA Etki Büyüklükleri', head: [['', 'Değer', 'Yorum']], rows: [[cell('Eta kare (η²)', 'rh'), fmtN(a.eta2), ST.effLabel.eta(a.eta2)], [cell('Epsilon kare (ε²)', 'rh'), fmtN(a.eps2), ''], [cell('Omega kare (ω²)', 'rh'), fmtN(a.omega2), ST.effLabel.eta(Math.max(0, a.omega2))]], rh: 1, foot: ['Yorum: .01 küçük, .06 orta, .14 büyük (Cohen, 1988).'] });
      if (o.assump) out.push(...assumptionBlock(grs.map((G, i) => normalityRows(`${dv.v.name} · ${G.label}`, X[i]))));
      const unequal = lev.p < .05; let ph = o.ph === 'auto' ? (unequal ? 'gh' : 'tukey') : o.ph; let sigPairs = [];
      if (ph !== 'none' && grs.length > 2) {
        const P = ST.postHoc(X, ph), name = { tukey: 'Tukey HSD', bonferroni: 'Bonferroni', gh: 'Games-Howell' }[ph] || (ST.PH_AD && ST.PH_AD[ph]);
        const tr = []; const sep = []; grs.forEach((G, i) => { if (i) sep.push(tr.length); P.filter(x => x.i === i).forEach((x, k) => { tr.push([cell(k ? '' : G.label, 'rh'), cell(grs[x.j].label, 'rh2'), fmtN(x.d) + (x.p < .05 ? '*' : ''), fmtN(x.se), cell(fmtP(x.p), x.p < .05 ? 'sig' : ''), fmtN(x.lo), fmtN(x.hi)]); if (x.p < .05 && x.i < x.j) sigPairs.push(x); }); });
        out.push({ t: 'table', title: DL`Çoklu Karşılaştırmalar — ${name}`, sub: T_, head: [['(I) ' + DS.title(f.v), '(J) ' + DS.title(f.v), 'Ort. farkı (I−J)', 'Std. hata', 'p', '%95 GA alt', '%95 GA üst']], rows: tr, rh: 2, sep, foot: ['* Ortalama farkı .05 düzeyinde anlamlıdır.' + (o.ph === 'auto' ? DL` Levene ${unequal ? 'anlamlı olduğundan (varyanslar eşit değil) Games-Howell' : 'anlamlı olmadığından Tukey HSD'} seçildi.` : '')] });
      }
      const useW = unequal, F_ = useW ? W : a, sig = F_.p < .05;
      apa.push((useW ? DL`Varyansların homojenliği varsayımı karşılanmadığından (Levene <i>F</i>(${lev.df1}, ${lev.df2}) = ${apaN(lev.F)}, ${apaP(lev.p)}) Welch ANOVA sonucu raporlanmıştır. ` : '') +
        DL`${titleL(dv.v)} puanlarının ${titleL(f.v)} değişkenine göre farklılaşıp farklılaşmadığı tek yönlü ANOVA ile incelenmiştir. Gruplar arasında ${sig ? 'anlamlı bir fark bulunmuştur' : 'anlamlı bir fark bulunmamıştır'}, <i>F</i>(${F_.df1 ?? a.dfb}, ${useW ? apaN(W.df2) : a.dfw}) = ${apaN(F_.F)}, ${apaP(F_.p)}, η² = ${apaR(a.eta2)}${sig ? DL` (${ST.effLabel.eta(a.eta2)} etki)` : ''}.` +
        (sig && sigPairs.length ? DL` Post hoc karşılaştırmalara göre ${sigPairs.map(x => DL`${CH.esc(grs[x.i].label)} (<i>M</i> = ${apaN(D[x.i].mean)}) ile ${CH.esc(grs[x.j].label)} (<i>M</i> = ${apaN(D[x.j].mean)})`).join('; ')} grupları arasındaki farklar anlamlıdır.` : sig && grs.length > 2 ? ' Post hoc testlerde ikili gruplar arasında anlamlı fark saptanmamıştır.' : ''));
      if (o.chart) out.push({ t: 'chart', title: DL`Ortalama ${T_} (%95 GA)`, svg: CH.bars(grs.map(G => G.label), D.map(d => d.mean), DS.title(f.v), 'Ortalama ' + T_, { err: D.map(d => [d.ciLo, d.ciHi]), showVals: v => v.toFixed(2) }) });
      const smallNonNormal = grs.some((G, i) => G.rows.length < 30 && !normalityRows('', X[i]).ok);
      if (smallNonNormal) out.push({ t: 'note', text: DL`<b>Varsayım uyarısı (${CH.esc(dv.v.name)}):</b> En az bir grupta n < 30 ve normallik sağlanmıyor. Sonucu <b>Kruskal-Wallis</b> testiyle doğrulamanız önerilir.` });
    });
    if (apa.length) out.push({ t: 'apa', text: apa.join('<br><br>') });
    return out;
  }
};

/* ---------- Korelasyon ---------- */
AN.corr = {
  title: 'İki Değişkenli Korelasyon', group: 'Korelasyon', icon: 'r', keys: 'korelasyon pearson spearman kendall ilişki matris bivariate',
  help: '<p><b>Ne zaman?</b> İki veya daha fazla sürekli değişken arasındaki doğrusal ilişkinin yönünü ve gücünü görmek için.</p><p><b>Hangi katsayı?</b> İki değişken de normal ve ölçek düzeyindeyse Pearson; sıralı veya normal olmayan veride Spearman; küçük örneklem ve çok sayıda eşit değer varsa Kendall tau-b.</p><p><b>Okuma:</b> |r| .10 küçük, .30 orta, .50 büyük ilişki (Cohen, 1988). Korelasyon nedensellik göstermez.</p>',
  fields: [{ key: 'vars', label: 'Değişkenler (en az 2)', multi: true, min: 2, numeric: true }],
  opts: [{ g: 'Katsayılar' }, { key: 'pearson', label: 'Pearson', def: true }, { key: 'spearman', label: 'Spearman', def: false }, { key: 'kendall', label: 'Kendall tau-b', def: false }, { g: 'Seçenekler' }, { key: 'miss', label: 'Eksik değerler', type: 'select', def: 'pair', choices: [['pair', 'İkili hariç tutma (pairwise)'], ['list', 'Liste bazında hariç tutma (listwise)']] }, { key: 'desc', label: 'Ortalama ve standart sapma', def: false }, { key: 'apaTable', label: 'Kompakt APA tablosu (alt üçgen)', def: true }],
  run(sp) {
    const o = sp.o, its = sp.f.vars.map(DS.get).filter(x => x && x.v.type === 'numeric'); if (its.length < 2) return [{ t: 'note', text: 'En az iki sayısal değişken ekleyin.' }];
    const lw = allRows().filter(r => its.every(it => validNum(it, r)));
    const pairRows = (a, b) => o.miss === 'list' ? lw : allRows().filter(r => validNum(a, r) && validNum(b, r));
    const out = [];
    if (o.desc) out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [['', 'Ortalama', 'Std. sapma', 'N']], rows: its.map(it => { const rr = o.miss === 'list' ? lw : allRows().filter(r => validNum(it, r)); const d = ST.describe(rr.map(r => it.col[r])); return [cell(DS.title(it.v), 'rh'), fmtN(d.mean), fmtN(d.sd), d.n]; }), rh: 1 });
    const kinds = [['pearson', 'Pearson Korelasyonları', ST.pearson, 'r'], ['spearman', 'Spearman Sıra Korelasyonları', ST.spearman, 'rho'], ['kendall', 'Kendall tau-b Korelasyonları', ST.kendall, 'τ']].filter(k => o[k[0]]);
    const apa = [];
    kinds.forEach(([key, title, fn, sym], ki) => {
      const M = its.map(a => its.map(b => { if (a === b) return null; const rr = pairRows(a, b); return rr.length > 2 ? fn(rr.map(r => a.col[r]), rr.map(r => b.col[r])) : null; }));
      const star = x => x && x.p < .01 ? '**' : x && x.p < .05 ? '*' : '';
      const tr = [], sep = [];
      its.forEach((a, i) => { if (i) sep.push(tr.length); const nn = its.map((b, j) => i === j ? (o.miss === 'list' ? lw : allRows().filter(r => validNum(a, r))).length : M[i][j] ? M[i][j].n : '');
        tr.push([cell(DS.title(a.v), 'rh'), cell('Katsayı', 'rh2'), ...its.map((b, j) => i === j ? '1' : M[i][j] ? cell(fmtN(M[i][j].r) + star(M[i][j]), M[i][j].p < .05 ? 'sig' : '') : '')]);
        tr.push([cell('', 'rh'), cell('p (2-yönlü)', 'rh2'), ...its.map((b, j) => i === j ? '' : M[i][j] ? fmtP(M[i][j].p) : '')]);
        tr.push([cell('', 'rh'), cell('N', 'rh2'), ...nn]); });
      out.push({ t: 'table', title, head: [[{ v: '', cs: 2 }, ...its.map(it => it.v.name)]], rows: tr, rh: 2, sep, foot: ['** Korelasyon .01 düzeyinde anlamlıdır (2-yönlü).', '* Korelasyon .05 düzeyinde anlamlıdır (2-yönlü).'] });
      if (o.apaTable && its.length > 2) out.push({ t: 'table', title: DL`APA Korelasyon Tablosu (${sym})`, head: [['Değişken', ...its.map((_, j) => String(j + 1))]], rows: its.map((a, i) => [cell(`${i + 1}. ${DS.title(a.v)}`, 'rh'), ...its.map((b, j) => j < i ? (M[i][j] ? apaR(M[i][j].r) + star(M[i][j]) : '') : j === i ? '—' : '')]), rh: 1, foot: ['* p < .05. ** p < .01.'] });
      if (ki === 0) for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) { const x = M[i][j]; if (!x) continue; apa.push(DL`${titleL(its[i].v)} ile ${titleL(its[j].v)} arasında ${x.p < .05 ? DL`${x.r > 0 ? 'pozitif' : 'negatif'} yönde ${ST.effLabel.r(x.r)} düzeyde anlamlı bir ilişki vardır` : 'anlamlı bir ilişki yoktur'}, <i>${sym === 'r' ? 'r' : sym === 'rho' ? 'r<sub>s</sub>' : 'τ<sub>b</sub>'}</i>${sym === 'τ' ? '' : `(${x.n - 2})`} = ${apaR(x.r)}, ${apaP(x.p)}.`); }
    });
    if (!kinds.length) return [{ t: 'note', text: 'En az bir korelasyon katsayısı seçin.' }];
    if (apa.length && apa.length <= 15) out.push({ t: 'apa', text: apa.join(' ') });
    return out;
  }
};
AN.pcorr = {
  title: 'Kısmi Korelasyon', group: 'Korelasyon', icon: 'r·', keys: 'kısmi korelasyon partial kontrol değişkeni',
  help: '<p><b>Ne zaman?</b> İki değişken arasındaki ilişkiyi, bir veya daha fazla üçüncü değişkenin etkisini sabit tutarak (kontrol ederek) incelemek için.</p><p><b>Örnek:</b> Çalışma süresi ile not ortalaması arasındaki ilişki, stres düzeyi kontrol edildiğinde değişiyor mu?</p>',
  fields: [{ key: 'vars', label: 'Değişkenler', multi: true, min: 2, numeric: true }, { key: 'ctrl', label: 'Kontrol değişkenleri', multi: true, min: 1, numeric: true }],
  opts: [{ key: 'zero', label: 'Sıfırıncı derece korelasyonları da göster', def: true }],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), cs = sp.f.ctrl.map(DS.get).filter(Boolean), all = [...its, ...cs];
    const rows = allRows().filter(r => all.every(it => validNum(it, r))); if (rows.length < cs.length + 4) return [{ t: 'note', text: 'Yeterli eksiksiz gözlem yok.' }];
    const col = it => rows.map(r => it.col[r]); const out = [], tr = [], sep = []; const ctl = cs.map(c => DS.title(c.v)).join(', ');
    its.forEach((a, i) => { if (i) sep.push(tr.length); const P = its.map((b, j) => i === j ? null : ST.partialCorr(col(a), col(b), cs.map(col)));
      tr.push([cell(DS.title(a.v), 'rh'), cell('Korelasyon', 'rh2'), ...P.map(x => x ? cell(fmtN(x.r), x.p < .05 ? 'sig' : '') : '1')]); tr.push([cell('', 'rh'), cell('p (2-yönlü)', 'rh2'), ...P.map(x => x ? fmtP(x.p) : '')]); tr.push([cell('', 'rh'), cell('sd', 'rh2'), ...P.map(x => x ? x.df : '0')]); });
    if (sp.o.zero) { const t0 = []; its.forEach((a, i) => { t0.push([cell(DS.title(a.v), 'rh'), ...its.map((b, j) => i === j ? '1' : fmtN(ST.pearson(col(a), col(b)).r))]); }); out.push({ t: 'table', title: 'Sıfırıncı Derece (Kontrolsüz) Korelasyonlar', head: [['', ...its.map(x => x.v.name)]], rows: t0, rh: 1 }); }
    out.push({ t: 'table', title: DL`Kısmi Korelasyonlar (kontrol: ${ctl})`, head: [[{ v: '', cs: 2 }, ...its.map(x => x.v.name)]], rows: tr, rh: 2, sep });
    const apa = []; for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) { const x = ST.partialCorr(col(its[i]), col(its[j]), cs.map(col)), z = ST.pearson(col(its[i]), col(its[j])); apa.push(DL`${CH.esc(ctl)} kontrol edildiğinde ${titleL(its[i].v)} ile ${titleL(its[j].v)} arasındaki ilişki <i>r</i>(${z.n - 2}) = ${apaR(z.r)} düzeyinden <i>r</i><sub>kısmi</sub>(${x.df}) = ${apaR(x.r)}, ${apaP(x.p)} düzeyine ${Math.abs(x.r) < Math.abs(z.r) ? 'gerilemiştir' : 'yükselmiştir'}.`); }
    out.push({ t: 'apa', text: apa.join(' ') }); return out;
  }
};

/* ---------- Parametrik olmayan testler ---------- */
const NP = 'Parametrik Olmayan Testler';
AN.mw = {
  title: 'Mann-Whitney U', group: NP, icon: 'U', keys: 'mann whitney u parametrik olmayan iki bağımsız grup nonparametric',
  help: '<p><b>Ne zaman?</b> Bağımsız örneklem t-testinin parametrik olmayan karşılığı: iki bağımsız grubu sıralar üzerinden karşılaştırır. Normallik sağlanmadığında veya veri sıralı olduğunda kullanılır.</p><p><b>Raporlama:</b> Ortalama sıralar, U, z, p ve etki büyüklüğü r = |z|/√N.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }],
  opts: [{ g: 'Grupları tanımla (isteğe bağlı)' }, { key: 'g1', label: 'Grup 1 kodu', type: 'text', def: '' }, { key: 'g2', label: 'Grup 2 kodu', type: 'text', def: '' }, { key: 'med', label: 'Gruplara göre medyanları göster', def: true }],
  run(sp) {
    const g = DS.get(sp.f.g[0]); if (!g) return []; const gd = twoGroups(g, sp.o); if (gd.err) return [{ t: 'note', text: gd.err }];
    const R = sp.f.vars.map(DS.get).filter(Boolean).map(it => { const rows = allRows().filter(r => validNum(it, r)); const A = rows.filter(r => g.col[r] === gd.a).map(r => it.col[r]), B = rows.filter(r => g.col[r] === gd.b).map(r => it.col[r]); return A.length && B.length ? { it, A, B, r: ST.mannWhitney(A, B) } : null; }).filter(Boolean);
    if (!R.length) return [{ t: 'note', text: 'Gruplarda geçerli gözlem bulunamadı.' }];
    return [{ t: 'table', title: 'Sıralar', head: [['', DS.title(g.v), 'N', 'Sıra ortalaması', 'Sıra toplamı', ...(sp.o.med ? ['Medyan'] : [])]], rows: R.flatMap(x => [[cell(DS.title(x.it.v), 'rh'), cell(gd.la, 'rh2'), x.r.n1, fmtN(x.r.meanR1, 2), fmtN(x.r.R1, 2), ...(sp.o.med ? [fmtN(ST.median(x.A))] : [])], [cell('', 'rh'), cell(gd.lb, 'rh2'), x.r.n2, fmtN(x.r.meanR2, 2), fmtN(x.r.R2, 2), ...(sp.o.med ? [fmtN(ST.median(x.B))] : [])]]), rh: 2 },
      { t: 'table', title: 'Test İstatistikleri', head: [['', 'Mann-Whitney U', 'Wilcoxon W', 'z', 'Asimp. p (2-yönlü)', 'Kesin p', 'Etki r']], rows: R.map(x => [cell(DS.title(x.it.v), 'rh'), fmtN(x.r.U), fmtN(x.r.W), fmtN(x.r.z), cell(fmtP(x.r.p), x.r.p < .05 ? 'sig' : ''), x.r.exact !== null ? fmtP(x.r.exact) : '', fmtN(x.r.r)]), rh: 1, foot: ['z bağlı sıra düzeltmesiyle hesaplanmıştır. Kesin p, bağlı değer yoksa ve N ≤ 60 ise verilir. r = |z| / √N.'] },
      { t: 'apa', text: R.map(x => DL`Mann-Whitney U testi sonuçlarına göre ${titleL(x.it.v)} puanları ${CH.esc(gd.la)} (<i>Mdn</i> = ${apaN(ST.median(x.A))}, sıra ort. = ${apaN(x.r.meanR1)}) ve ${CH.esc(gd.lb)} (<i>Mdn</i> = ${apaN(ST.median(x.B))}, sıra ort. = ${apaN(x.r.meanR2)}) grupları arasında ${sigWord(x.r.p) ? 'anlamlı düzeyde farklılaşmaktadır' : 'anlamlı düzeyde farklılaşmamaktadır'}, <i>U</i> = ${apaN(x.r.U, 1)}, <i>z</i> = ${apaN(x.r.z)}, ${apaP(x.r.p)}, <i>r</i> = ${apaR(x.r.r)}.`).join('<br><br>') }];
  }
};
AN.wil = {
  title: 'Wilcoxon İşaretli Sıralar', group: NP, icon: 'W', keys: 'wilcoxon işaretli sıralar eşleştirilmiş bağımlı parametrik olmayan',
  help: '<p><b>Ne zaman?</b> Eşleştirilmiş t-testinin parametrik olmayan karşılığı: aynı kişilerin iki ölçümünü sıralar üzerinden karşılaştırır.</p><p><b>Kullanım:</b> İki alana değişkenleri aynı sırayla ekleyin.</p>',
  fields: [{ key: 'a', label: '1. ölçüm', multi: true, min: 1, numeric: true }, { key: 'b', label: '2. ölçüm', multi: true, min: 1, numeric: true }], opts: [],
  run(sp) {
    if (sp.f.a.length !== sp.f.b.length) return [{ t: 'note', text: 'İki alana eşit sayıda değişken ekleyin.' }];
    const R = sp.f.a.map((n, i) => { const A = DS.get(n), B = DS.get(sp.f.b[i]); const rows = allRows().filter(r => validNum(A, r) && validNum(B, r)); const r = ST.wilcoxon(rows.map(r => A.col[r]), rows.map(r => B.col[r])); return r ? { A, B, r, a: rows.map(r => A.col[r]), b: rows.map(r => B.col[r]) } : null; }).filter(Boolean);
    if (!R.length) return [{ t: 'note', text: 'Farkı sıfırdan farklı eşleşen gözlem yok.' }];
    const nm = x => `${x.B.v.name} – ${x.A.v.name}`;
    return [{ t: 'table', title: 'Sıralar', head: [['', '', 'N', 'Sıra ortalaması', 'Sıra toplamı']], rows: R.flatMap(x => [[cell(nm(x), 'rh'), cell('Negatif sıralar', 'rh2'), x.r.nNeg, fmtN(x.r.meanNeg, 2), fmtN(x.r.Wn, 2)], [cell('', 'rh'), cell('Pozitif sıralar', 'rh2'), x.r.nPos, fmtN(x.r.meanPos, 2), fmtN(x.r.Wp, 2)], [cell('', 'rh'), cell('Eşitler', 'rh2'), x.r.ties, '', ''], [cell('', 'rh'), cell('Toplam', 'rh2'), x.r.nNeg + x.r.nPos + x.r.ties, '', '']]), rh: 2, foot: [`Negatif: 2. ölçüm < 1. ölçüm; pozitif: 2. ölçüm > 1. ölçüm.`] },
      { t: 'table', title: 'Test İstatistikleri', head: [['', 'z', 'Asimp. p (2-yönlü)', 'Etki r']], rows: R.map(x => [cell(nm(x), 'rh'), fmtN(x.r.z) + (x.r.Wp < x.r.Wn ? 'ᵃ' : 'ᵇ'), cell(fmtP(x.r.p), x.r.p < .05 ? 'sig' : ''), fmtN(x.r.r)]), rh: 1, foot: ['a. Pozitif sıralara dayalı. b. Negatif sıralara dayalı. r = |z| / √N.'] },
      { t: 'apa', text: R.map(x => DL`Wilcoxon işaretli sıralar testi sonuçlarına göre ${titleL(x.A.v)} (<i>Mdn</i> = ${apaN(ST.median(x.a))}) ile ${titleL(x.B.v)} (<i>Mdn</i> = ${apaN(ST.median(x.b))}) arasında ${sigWord(x.r.p) ? 'anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'}, <i>z</i> = ${apaN(x.r.z)}, ${apaP(x.r.p)}, <i>r</i> = ${apaR(x.r.r)}.`).join('<br><br>') }];
  }
};
AN.kw = {
  title: 'Kruskal-Wallis H', group: NP, icon: 'H', keys: 'kruskal wallis üç grup parametrik olmayan anova dunn',
  help: '<p><b>Ne zaman?</b> Tek yönlü ANOVA\'nın parametrik olmayan karşılığı: üç veya daha fazla bağımsız grubu sıralar üzerinden karşılaştırır.</p><p><b>İkili karşılaştırmalar:</b> Anlamlıysa Dunn testi (Bonferroni düzeltmeli) hangi grupların farklı olduğunu gösterir.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }, { key: 'g', label: 'Gruplama değişkeni', multi: false, min: 1 }], opts: [{ key: 'pairs', label: 'İkili karşılaştırmalar (Dunn-Bonferroni)', def: true }],
  run(sp) {
    const g = DS.get(sp.f.g[0]); if (!g) return []; const out = [], apa = [];
    sp.f.vars.map(DS.get).filter(Boolean).forEach(it => {
      const rows = allRows().filter(r => validNum(it, r) && !DS.isMiss(g.v, g.col[r])), grs = groupRows(g, rows); if (grs.length < 2) return;
      const X = grs.map(G => G.rows.map(r => it.col[r])), r = ST.kruskal(X);
      out.push({ t: 'table', title: DL`Sıralar — ${DS.title(it.v)}`, head: [[DS.title(g.v), 'N', 'Sıra ortalaması', 'Medyan']], rows: [...grs.map((G, i) => [cell(G.label, 'rh'), X[i].length, fmtN(r.meanRanks[i], 2), fmtN(ST.median(X[i]))]), [cell('Toplam', 'rh'), r.N, '', '']], rh: 1, sep: [grs.length] });
      out.push({ t: 'table', title: 'Test İstatistikleri', head: [['', 'Kruskal-Wallis H', 'sd', 'Asimp. p', 'η²(H)']], rows: [[cell(DS.title(it.v), 'rh'), fmtN(r.H), r.df, cell(fmtP(r.p), r.p < .05 ? 'sig' : ''), fmtN(Math.max(0, r.eta2H))]], rh: 1, foot: ['Bağlı sıra düzeltmesi uygulanmıştır. η²(H) = (H − k + 1) / (N − k).'] });
      let sp_ = [];
      if (sp.o.pairs && grs.length > 2) { out.push({ t: 'table', title: 'İkili Karşılaştırmalar (Dunn)', head: [['Örnek 1 – Örnek 2', 'Test ist.', 'Std. hata', 'z', 'p', 'Düzeltilmiş p']], rows: r.pairs.map(x => [cell(`${grs[x.i].label} – ${grs[x.j].label}`, 'rh'), fmtN(x.diff), fmtN(x.se), fmtN(x.z), fmtP(x.p), cell(fmtP(x.padj), x.padj < .05 ? 'sig' : '')]), rh: 1, foot: ['Anlamlılık değerleri çoklu test için Bonferroni düzeltmesiyle ayarlanmıştır.'] }); sp_ = r.pairs.filter(x => x.padj < .05); }
      apa.push(DL`Kruskal-Wallis H testi sonuçlarına göre ${titleL(it.v)} puanları ${titleL(g.v)} gruplarına göre ${sigWord(r.p) ? 'anlamlı düzeyde farklılaşmaktadır' : 'anlamlı düzeyde farklılaşmamaktadır'}, <i>H</i>(${r.df}) = ${apaN(r.H)}, ${apaP(r.p)}, η²<sub>H</sub> = ${apaR(Math.max(0, r.eta2H))}.` + (sp_.length ? DL` Dunn-Bonferroni testine göre ${sp_.map(x => DL`${CH.esc(grs[x.i].label)} ile ${CH.esc(grs[x.j].label)}`).join('; ')} arasındaki farklar anlamlıdır.` : ''));
    });
    if (apa.length) out.push({ t: 'apa', text: apa.join('<br><br>') }); return out;
  }
};
AN.fried = {
  title: 'Friedman', group: NP, icon: 'χ²ᵣ', keys: 'friedman tekrarlı ölçüm üç ölçüm parametrik olmayan kendall w',
  help: '<p><b>Ne zaman?</b> Aynı kişilerin üç veya daha fazla ölçümünü sıralar üzerinden karşılaştırmak için (tekrarlı ölçümler ANOVA\'nın parametrik olmayan karşılığı).</p>',
  fields: [{ key: 'vars', label: 'Ölçümler (en az 2)', multi: true, min: 2, numeric: true }], opts: [],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), rows = allRows().filter(r => its.every(it => validNum(it, r))); if (rows.length < 2) return [{ t: 'note', text: 'Yeterli eksiksiz gözlem yok.' }];
    const C = its.map(it => rows.map(r => it.col[r])), r = ST.friedman(C);
    return [{ t: 'table', title: 'Sıralar', head: [['', 'Sıra ortalaması', 'Medyan']], rows: its.map((it, i) => [cell(DS.title(it.v), 'rh'), fmtN(r.meanRanks[i], 2), fmtN(ST.median(C[i]))]), rh: 1 },
      { t: 'table', title: 'Test İstatistikleri', head: [['N', 'Ki-kare', 'sd', 'Asimp. p', 'Kendall W']], rows: [[r.n, fmtN(r.Q), r.df, cell(fmtP(r.p), r.p < .05 ? 'sig' : ''), fmtN(r.W)]], rh: 0 },
      { t: 'apa', text: DL`Friedman testi sonuçlarına göre ölçümler arasında ${sigWord(r.p) ? 'anlamlı bir fark bulunmuştur' : 'anlamlı bir fark bulunmamıştır'}, χ²(${r.df}, <i>N</i> = ${r.n}) = ${apaN(r.Q)}, ${apaP(r.p)}, Kendall <i>W</i> = ${apaR(r.W)}.` }];
  }
};
AN.gof = {
  title: 'Ki-Kare Uyum İyiliği', group: NP, icon: 'χ²', keys: 'ki kare uyum iyiliği goodness of fit tek değişken eşit dağılım',
  help: '<p><b>Ne zaman?</b> Tek bir kategorik değişkenin gözlenen dağılımının beklenen dağılımdan (varsayılan: tüm kategoriler eşit) farklı olup olmadığını test etmek için.</p><p><b>Özel oranlar:</b> Beklenen oranları virgülle yazın (ör. 0.5, 0.3, 0.2) — kategori sırasıyla.</p>',
  fields: [{ key: 'x', label: 'Test değişkeni', multi: false, min: 1 }], opts: [{ key: 'exp', label: 'Beklenen oranlar (boş = eşit)', type: 'text', def: '' }],
  run(sp) {
    const it = DS.get(sp.f.x[0]); if (!it) return []; const c = DS.cats(it.v, it.col); if (c.length < 2) return [{ t: 'note', text: 'En az iki kategori olmalı.' }];
    let P = c.map(() => 1 / c.length); if (String(sp.o.exp || '').trim()) { const v = String(sp.o.exp).split(/[;,\s]+/).filter(Boolean).map(x => parseNum(x, NaN)); if (v.length !== c.length || v.some(x => !(x > 0))) return [{ t: 'note', text: DL`${c.length} kategori için ${c.length} pozitif oran girin.` }]; const s = ST.sum(v); P = v.map(x => x / s); }
    const r = ST.chiGOF(c.map(x => x.n), P); const low = r.E.filter(e => e < 5).length;
    return [{ t: 'table', title: DS.title(it.v), head: [['', 'Gözlenen N', 'Beklenen N', 'Artık']], rows: [...c.map((x, i) => [cell(x.label, 'rh'), x.n, fmtN(r.E[i], 1), fmtN(x.n - r.E[i], 1)]), [cell('Toplam', 'rh'), r.N, '', '']], rh: 1, sep: [c.length] },
      { t: 'table', title: 'Test İstatistikleri', head: [['', 'Ki-kare', 'sd', 'Asimp. p']], rows: [[cell(DS.title(it.v), 'rh'), fmtN(r.chi), r.df, cell(fmtP(r.p), r.p < .05 ? 'sig' : '')]], rh: 1, foot: [DL`${low} hücrenin (%${(100 * low / c.length).toFixed(1)}) beklenen frekansı 5'ten küçüktür. En küçük beklenen frekans ${Math.min(...r.E).toFixed(1)}.`] },
      { t: 'apa', text: DL`${titleL(it.v)} dağılımı beklenen dağılımdan ${sigWord(r.p) ? 'anlamlı düzeyde farklıdır' : 'anlamlı düzeyde farklı değildir'}, χ²(${r.df}, <i>N</i> = ${r.N}) = ${apaN(r.chi)}, ${apaP(r.p)}.` }];
  }
};
AN.binom = {
  title: 'Binom Testi', group: NP, icon: 'B', keys: 'binom binomial oran testi iki kategori',
  help: '<p><b>Ne zaman?</b> İki kategorili bir değişkende (ör. evet/hayır) gözlenen oranın belirli bir orandan (varsayılan .50) farklı olup olmadığını test etmek için. Sayısal değişkenlerde kesme noktası girerek iki grup oluşturabilirsiniz.</p>',
  fields: [{ key: 'x', label: 'Test değişkeni', multi: false, min: 1 }], opts: [{ key: 'p0', label: 'Test oranı', type: 'text', def: '0.5' }, { key: 'cut', label: 'Kesme noktası (sayısal, isteğe bağlı)', type: 'text', def: '' }],
  run(sp) {
    const it = DS.get(sp.f.x[0]); if (!it) return []; const p0 = parseNum(sp.o.p0, NaN); if (!(p0 > 0 && p0 < 1)) return [{ t: 'note', text: 'Test oranı 0 ile 1 arasında olmalı.' }];
    let g1, g2, l1, l2; const cut = parseNum(sp.o.cut, null);
    if (cut !== null && it.v.type === 'numeric') { const v = it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)); g1 = v.filter(x => x <= cut).length; g2 = v.length - g1; l1 = `≤ ${cut}`; l2 = `> ${cut}`; }
    else { const c = DS.cats(it.v, it.col); if (c.length !== 2) return [{ t: 'note', text: DL`Değişkende ${c.length} kategori var; binom testi için tam iki kategori gerekir veya sayısal değişkenlerde bir kesme noktası girin.` }]; g1 = c[0].n; g2 = c[1].n; l1 = c[0].label; l2 = c[1].label; }
    const n = g1 + g2, r = ST.binom(g1, n, p0), useTwo = Math.abs(p0 - .5) < 1e-9, p = useTwo ? r.two : (g1 / n <= p0 ? r.le : r.ge);
    return [{ t: 'table', title: 'Binom Testi', head: [['', 'Kategori', 'N', 'Gözlenen oran', 'Test oranı', useTwo ? 'Kesin p (2-yönlü)' : 'Kesin p (1-yönlü)']], rows: [[cell(DS.title(it.v), 'rh'), cell('Grup 1: ' + l1, 'rh2'), g1, fmtN(g1 / n, 2), fmtN(p0, 2), cell(fmtP(p), p < .05 ? 'sig' : '')], [cell('', 'rh'), cell('Grup 2: ' + l2, 'rh2'), g2, fmtN(g2 / n, 2), '', ''], [cell('', 'rh'), cell('Toplam', 'rh2'), n, '1.00', '', '']], rh: 2 },
      { t: 'apa', text: DL`${CH.esc(String(l1))} oranı (${(g1 / n).toFixed(2).replace(/^0/, '')}) test oranı ${String(p0).replace(/^0/, '')} değerinden ${sigWord(p) ? 'anlamlı düzeyde farklıdır' : 'anlamlı düzeyde farklı değildir'}, kesin binom ${apaP(p)}${useTwo ? '' : ' (tek yönlü)'}.` }];
  }
};
AN.ks1 = {
  title: 'Tek Örneklem Kolmogorov-Smirnov', group: NP, icon: 'D', keys: 'kolmogorov smirnov tek örneklem normallik lilliefors',
  help: '<p><b>Ne zaman?</b> Sayısal bir değişkenin normal dağılıma uyup uymadığını test etmek için. Ortalama ve standart sapma veriden tahmin edildiği için Lilliefors düzeltmesi uygulanır. Daha kapsamlı inceleme için Keşfet analizini kullanın.</p>',
  fields: [{ key: 'vars', label: 'Test değişkenleri', multi: true, min: 1, numeric: true }], opts: [],
  run(sp) {
    const R = sp.f.vars.map(DS.get).filter(Boolean).map(it => { const v = it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)), d = ST.describe(v), ks = ST.lilliefors(v); return ks ? { it, d, ks } : null; }).filter(Boolean);
    return [{ t: 'table', title: 'Tek Örneklem Kolmogorov-Smirnov Testi', head: [['', 'N', 'Ortalama', 'Std. sapma', 'Test istatistiği (D)', 'p (Lilliefors)']], rows: R.map(x => [cell(DS.title(x.it.v), 'rh'), x.d.n, fmtN(x.d.mean), fmtN(x.d.sd), fmtN(x.ks.D), cell(fmtP(x.ks.p) + (x.ks.lowerBound ? '*' : ''), x.ks.p < .05 ? 'lb' : '')]), rh: 1, foot: ['Test dağılımı: normal. Parametreler veriden tahmin edilmiştir (Lilliefors düzeltmesi).', '* Gerçek anlamlılığın alt sınırıdır.'] }];
  }
};
AN.mcn = {
  title: 'McNemar', group: NP, icon: 'M', keys: 'mcnemar iki ilişkili ikili oran önce sonra evet hayır',
  help: '<p><b>Ne zaman?</b> Aynı kişilerde iki kategorili bir yanıtın (ör. evet/hayır) iki ölçüm arasında değişip değişmediğini test etmek için (önce–sonra).</p>',
  fields: [{ key: 'a', label: '1. ölçüm (ikili)', multi: false, min: 1 }, { key: 'b', label: '2. ölçüm (ikili)', multi: false, min: 1 }], opts: [],
  run(sp) {
    const A = DS.get(sp.f.a[0]), B = DS.get(sp.f.b[0]); if (!A || !B) return []; const rows = allRows().filter(r => !DS.isMiss(A.v, A.col[r]) && !DS.isMiss(B.v, B.col[r]));
    const ca = DS.cats(A.v, A.col, rows), cb = DS.cats(B.v, B.col, rows); const keys = [...new Set([...ca.map(c => c.x), ...cb.map(c => c.x)])].sort((x, y) => x - y);
    if (keys.length !== 2) return [{ t: 'note', text: 'İki ölçüm de aynı iki kategoriyi (ör. 0/1) kullanmalı.' }];
    const T = [[0, 0], [0, 0]]; rows.forEach(r => T[keys.indexOf(A.col[r])][keys.indexOf(B.col[r])]++); const m = ST.mcnemar(T[0][1], T[1][0]); const L = k => DS.lab(A.v, k);
    return [{ t: 'table', title: `${DS.title(A.v)} × ${DS.title(B.v)}`, head: [['', ...keys.map(k => String(DS.lab(B.v, k)))]], rows: keys.map((k, i) => [cell(String(L(k)), 'rh'), T[i][0], T[i][1]]), rh: 1 },
      { t: 'table', title: 'Test İstatistikleri', head: [['', 'N', 'Kesin p (2-yönlü)']], rows: [[cell('McNemar testi', 'rh'), rows.length, cell(fmtP(m.exact), m.exact < .05 ? 'sig' : '')]], rh: 1, foot: ['Binom dağılımı kullanılmıştır (uyumsuz çiftler: ' + (m.b + m.c) + ').'] },
      { t: 'apa', text: DL`McNemar testi sonuçlarına göre iki ölçüm arasındaki değişim ${sigWord(m.exact) ? 'anlamlıdır' : 'anlamlı değildir'}, kesin ${apaP(m.exact)} (uyumsuz çift sayısı = ${m.b + m.c}).` }];
  }
};
AN.cochq = {
  title: 'Cochran Q', group: NP, icon: 'Q', keys: 'cochran q ikili tekrarlı ölçüm k ilişkili',
  help: '<p><b>Ne zaman?</b> Aynı kişilerde üç veya daha fazla ikili (0/1) ölçüm arasında oran farkı olup olmadığını test etmek için.</p>',
  fields: [{ key: 'vars', label: 'İkili ölçümler (0/1)', multi: true, min: 2, numeric: true }], opts: [],
  run(sp) {
    const its = sp.f.vars.map(DS.get).filter(Boolean), rows = allRows().filter(r => its.every(it => validNum(it, r))); const vals = new Set(rows.flatMap(r => its.map(it => it.col[r])));
    if ([...vals].some(v => v !== 0 && v !== 1)) return [{ t: 'note', text: 'Tüm değişkenler 0 ve 1 olarak kodlanmış olmalı.' }];
    const r = ST.cochranQ(rows.map(rr => its.map(it => it.col[rr])));
    return [{ t: 'table', title: 'Frekanslar', head: [['', '0', '1']], rows: its.map((it, i) => [cell(DS.title(it.v), 'rh'), rows.length - r.C[i], r.C[i]]), rh: 1 },
      { t: 'table', title: 'Test İstatistikleri', head: [['N', 'Cochran Q', 'sd', 'Asimp. p']], rows: [[rows.length, fmtN(r.Q), r.df, cell(fmtP(r.p), r.p < .05 ? 'sig' : '')]], rh: 0 },
      { t: 'apa', text: DL`Cochran Q testine göre ölçümler arasında oranlar bakımından ${sigWord(r.p) ? 'anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'}, <i>Q</i>(${r.df}) = ${apaN(r.Q)}, ${apaP(r.p)}.` }];
  }
};
