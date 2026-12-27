/* ===== Acadex Stat — veri yardımcıları ve analiz tanımları (Faz 1) ===== */
const DS = {
  active: null, _cache: new Map(), _bypass: 0,
  ds: () => S.ds,
  N: () => S.ds ? (S.ds.cols[0] ? S.ds.cols[0].length : 0) : 0, // tüm vakalar
  n: () => DS.active && !DS._bypass ? DS.active.length : DS.N(), // etkin (filtreli/ağırlıklı) vakalar
  idx: name => S.ds.vars.findIndex(v => v.name === name),
  get(name) {
    const i = DS.idx(name); if (i < 0) return null; const v = S.ds.vars[i];
    if (!DS.active || DS._bypass) return { v, col: S.ds.cols[i], i };
    let col = DS._cache.get(i); if (!col) { const src = S.ds.cols[i]; col = DS.active.map(r => src[r]); DS._cache.set(i, col); }
    return { v, col, i };
  },
  setActive(a) { DS.active = a; DS._cache.clear(); },
  withAll(fn) { DS._bypass++; DS._cache.clear(); try { return fn(); } finally { DS._bypass--; DS._cache.clear(); } },
  isUserMiss(v, x) {
    if (x === null || x === undefined) return false;
    const m = v.missing; if (!m) return false;
    if (m.values && m.values.some(c => c === x || String(c) === String(x))) return true;
    return !!(m.range && typeof x === 'number' && x >= m.range[0] && x <= m.range[1]);
  },
  isMiss(v, x) { return x === null || x === undefined || (typeof x === 'number' && isNaN(x)) || DS.isUserMiss(v, x); },
  lab(v, x) { if (x === null || x === undefined) return '·'; const l = v.valueLabels && v.valueLabels[String(x)]; return l !== undefined ? l : (typeof x === 'number' ? fmtN(x, v.decimals) : x); },
  title: v => v.label ? v.label : v.name,
  cats(v, col, rows) { // geçerli kategoriler
    const m = new Map();
    for (const r of rows || col.keys()) { const x = col[r]; if (DS.isMiss(v, x)) continue; m.set(x, (m.get(x) || 0) + 1); }
    const keys = [...m.keys()].sort((a, b) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'tr'));
    return keys.map(k => ({ x: k, n: m.get(k), label: DS.lab(v, k) }));
  }
};
function fmtN(x, d = 3) {
  if (x === null || x === undefined || x === '' || (typeof x === 'number' && !isFinite(x))) return '';
  if (typeof x !== 'number') return String(x);
  return x.toFixed(d);
}
const fmtP = p => !isFinite(p) ? '' : p < .001 ? '<.001' : p.toFixed(3).replace(/^0/, '');
const apaP = p => p < .001 ? '<i>p</i> < .001' : '<i>p</i> = ' + p.toFixed(3).replace(/^0/, '');
const apaN = (x, d = 2) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d);
const apaR = (x, d = 2) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d).replace(/^0/, '');
const pct = (a, b) => b ? (100 * a / b).toFixed(1) : '';
const cell = (v, cls) => ({ v, cls });

/* ---------- analiz tanımları ---------- */
const AN = {};
const STAT_OPTS = [
  ['mean', 'Ortalama', true], ['se', 'Ortalamanın standart hatası', false], ['median', 'Medyan', true], ['mode', 'Mod', false],
  ['sd', 'Standart sapma', true], ['var', 'Varyans', false], ['min', 'Minimum', true], ['max', 'Maksimum', true], ['range', 'Aralık', false],
  ['sum', 'Toplam', false], ['quart', 'Çeyrekler (25, 50, 75)', false], ['skew', 'Çarpıklık', true], ['kurt', 'Basıklık', true]
];

AN.freq = {
  title: 'Frekanslar', group: 'Betimsel İstatistikler', icon: '▤', keys: 'frekans tablo yüzde sıklık frequencies',
  help: '<p><b>Ne zaman?</b> Bir değişkenin her değerinin kaç kez görüldüğünü ve yüzdesini görmek için. Demografik bilgiler (cinsiyet, sınıf, fakülte) için ilk adımdır.</p><p><b>Değişken türü:</b> Her tür; en anlamlısı nominal ve sıralı değişkenlerdir.</p><p><b>Okuma:</b> "Geçerli yüzde" eksik değerler çıkarıldıktan sonraki oranı verir; raporda genellikle bu kullanılır.</p>',
  fields: [{ key: 'vars', label: 'Değişkenler', multi: true, min: 1 }],
  opts: [{ g: 'Çıktı' }, { key: 'table', label: 'Frekans tablolarını göster', def: true }, { g: 'İstatistikler' },
    ...STAT_OPTS.map(([k, l, d]) => ({ key: 'st_' + k, label: l, def: k === 'skew' || k === 'kurt' ? false : d })),
    { g: 'Grafik' }, { key: 'chart', label: 'Grafik türü', type: 'select', def: 'none', choices: [['none', 'Yok'], ['bar', 'Çubuk grafik'], ['pie', 'Pasta grafik'], ['hist', 'Histogram (sayısal)']] }],
  run(sp) {
    const out = [], names = sp.f.vars; const o = sp.o;
    const items = names.map(DS.get).filter(Boolean);
    const stKeys = STAT_OPTS.filter(([k]) => o['st_' + k]);
    if (stKeys.length) {
      const head = [[{ v: '', cs: 2 }, ...items.map(it => ({ v: DS.title(it.v) }))]];
      const D = items.map(it => { const nums = it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x)); return { d: it.v.type === 'numeric' ? ST.describe(nums) : null, valid: it.col.filter(x => !DS.isMiss(it.v, x)), it }; });
      const rows = [[cell('N', 'rh'), cell('Geçerli', 'rh2'), ...D.map(x => x.valid.length)], [cell('', 'rh'), cell('Eksik', 'rh2'), ...D.map(x => x.it.col.length - x.valid.length)]];
      const multi = [];
      const g = (x, f) => x.d && x.d.n ? f(x.d) : '';
      for (const [k, l] of stKeys) {
        if (k === 'quart') { [[.25, '25'], [.5, '50'], [.75, '75']].forEach(([p, lab], j) => rows.push([cell(j ? '' : 'Yüzdelikler', 'rh'), cell(lab, 'rh2'), ...D.map(x => g(x, d => fmtN(d.pct(p))))])); continue; }
        const f = { mean: d => fmtN(d.mean), se: d => fmtN(d.se), median: d => fmtN(d.median), sd: d => fmtN(d.sd), var: d => fmtN(d.variance), min: d => fmtN(d.min), max: d => fmtN(d.max), range: d => fmtN(d.range), sum: d => fmtN(d.sum), skew: d => fmtN(d.skew), kurt: d => fmtN(d.kurt) }[k];
        if (k === 'mode') { rows.push([cell('Mod', 'rh'), cell('', 'rh2'), ...D.map((x, i) => { if (x.d && x.d.n) { if (x.d.multiMode) multi.push(i); return fmtN(x.d.mode) + (x.d.multiMode ? 'ᵃ' : ''); } const c = DS.cats(x.it.v, x.it.col); if (!c.length) return ''; const mx = c.reduce((a, b) => b.n > a.n ? b : a); return String(mx.label); })]); continue; }
        rows.push([cell(l, 'rh'), cell('', 'rh2'), ...D.map(x => g(x, f))]);
        if (k === 'skew') rows.push([cell('Çarpıklığın SH', 'rh'), cell('', 'rh2'), ...D.map(x => g(x, d => fmtN(d.seSkew)))]);
        if (k === 'kurt') rows.push([cell('Basıklığın SH', 'rh'), cell('', 'rh2'), ...D.map(x => g(x, d => fmtN(d.seKurt)))]);
      }
      out.push({ t: 'table', title: 'İstatistikler', head, rows, rh: 2, foot: multi.length ? ['a. Birden fazla mod vardır. En küçük değer gösterilmiştir.'] : [] });
    }
    if (o.table) items.forEach(it => {
      const { v, col } = it; const N = col.length; const cats = DS.cats(v, col); const valid = cats.reduce((a, c) => a + c.n, 0);
      if (cats.length > 200) { out.push({ t: 'note', text: DL`<b>${CH.esc(v.name)}</b> değişkeninde ${cats.length} farklı değer var; frekans tablosu gösterilmedi. Sürekli değişkenler için Betimsel veya Keşfet analizini kullanın.` }); return; }
      const rows = []; let cum = 0;
      cats.forEach((c, i) => { cum += c.n; rows.push([cell(i ? '' : 'Geçerli', 'rh'), cell(c.label, 'rh2'), c.n, pct(c.n, N), pct(c.n, valid), pct(cum, valid)]); });
      rows.push([cell('', 'rh'), cell('Toplam', 'rh'), valid, pct(valid, N), '100.0', '']);
      const um = new Map(); let sys = 0;
      col.forEach(x => { if (x === null || x === undefined) sys++; else if (DS.isUserMiss(v, x)) um.set(x, (um.get(x) || 0) + 1); });
      const miss = N - valid; const sepAt = rows.length;
      if (miss) {
        let first = true;
        [...um.entries()].sort((a, b) => a[0] - b[0]).forEach(([x, n]) => { rows.push([cell(first ? 'Eksik' : '', 'rh'), cell(DS.lab(v, x), 'rh2'), n, pct(n, N), '', '']); first = false; });
        if (sys) { rows.push([cell(first ? 'Eksik' : '', 'rh'), cell('Sistem', 'rh2'), sys, pct(sys, N), '', '']); }
        rows.push([cell('', 'rh'), cell('Toplam', 'rh'), miss, pct(miss, N), '', '']);
      }
      rows.push([cell('Genel toplam', 'rh'), cell('', 'rh'), N, '100.0', '', '']);
      out.push({ t: 'table', title: DS.title(v), sub: v.label ? v.name : '', head: [[{ v: '', cs: 2 }, 'Frekans', 'Yüzde', 'Geçerli yüzde', 'Birikimli yüzde']], rows, rh: 2, sep: [sepAt, rows.length - 1] });
      if (o.chart === 'bar') out.push({ t: 'chart', title: DS.title(v), svg: CH.bars(cats.map(c => c.label), cats.map(c => c.n), DS.title(v), 'Frekans', { showVals: x => x }) });
      if (o.chart === 'pie') out.push({ t: 'chart', title: DS.title(v), svg: CH.pie(cats.map(c => c.label), cats.map(c => c.n), DS.title(v)) });
      if (o.chart === 'hist' && v.type === 'numeric') out.push({ t: 'chart', title: DS.title(v), svg: CH.histogram(col.filter(x => typeof x === 'number' && !DS.isMiss(v, x)), DS.title(v)) });
      if (cats.length && cats.length <= 12) {
        const parts = cats.map(c => `${CH.esc(String(c.label))} (<i>n</i> = ${c.n}, %${pct(c.n, valid)})`);
        out.push({ t: 'apa', text: DL`Katılımcıların ${CH.esc(DS.title(v).toLocaleLowerCase('tr'))} dağılımı şöyledir: ${parts.join(', ')}.` + (miss ? DL` ${miss} katılımcıda bu bilgi eksiktir.` : '') });
      }
    });
    return out;
  }
};

AN.desc = {
  title: 'Betimsel İstatistikler', group: 'Betimsel İstatistikler', icon: '∑', keys: 'ortalama standart sapma descriptives betimsel',
  help: '<p><b>Ne zaman?</b> Sürekli (ölçek) değişkenlerin ortalama, standart sapma, en küçük ve en büyük değerlerini tek tabloda özetlemek için.</p><p><b>Değişken türü:</b> Sayısal (ölçek veya sıralı).</p><p><b>Okuma:</b> Çarpıklık ve basıklık ±1,5 aralığındaysa dağılım normale yakın kabul edilir (Tabachnick ve Fidell, 2013).</p>',
  fields: [{ key: 'vars', label: 'Değişkenler', multi: true, min: 1, numeric: true }],
  opts: [{ g: 'İstatistikler' }, ...STAT_OPTS.filter(([k]) => !['median', 'mode', 'quart'].includes(k)).map(([k, l, d]) => ({ key: 'st_' + k, label: l, def: d })), { g: 'Sıralama' }, { key: 'order', label: 'Sıra', type: 'select', def: 'list', choices: [['list', 'Değişken listesi'], ['asc', 'Artan ortalama'], ['desc', 'Azalan ortalama']] }],
  actions: [{ label: 'Standartlaştırılmış değerleri (Z) yeni değişken olarak kaydet', fn: sp => saveZ(sp.f.vars) }],
  run(sp) {
    const o = sp.o, items = sp.f.vars.map(DS.get).filter(x => x && x.v.type === 'numeric');
    if (!items.length) return [{ t: 'note', text: 'Bu analiz için sayısal değişken gerekir.' }];
    let D = items.map(it => ({ it, d: ST.describe(it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x))) }));
    if (o.order !== 'list') D.sort((a, b) => (a.d.mean - b.d.mean) * (o.order === 'asc' ? 1 : -1));
    const cols = [['N', d => d.n, 'n']];
    if (o.st_range) cols.push(['Aralık', d => fmtN(d.range)]); if (o.st_min) cols.push(['Minimum', d => fmtN(d.min)]); if (o.st_max) cols.push(['Maksimum', d => fmtN(d.max)]);
    if (o.st_sum) cols.push(['Toplam', d => fmtN(d.sum)]); if (o.st_mean) cols.push(['Ortalama', d => fmtN(d.mean)]); if (o.st_se) cols.push(['Ort. SH', d => fmtN(d.se)]);
    if (o.st_sd) cols.push(['Std. sapma', d => fmtN(d.sd)]); if (o.st_var) cols.push(['Varyans', d => fmtN(d.variance)]);
    if (o.st_skew) { cols.push(['Çarpıklık', d => fmtN(d.skew)]); cols.push(['SH', d => fmtN(d.seSkew)]); }
    if (o.st_kurt) { cols.push(['Basıklık', d => fmtN(d.kurt)]); cols.push(['SH', d => fmtN(d.seKurt)]); }
    const rows = D.map(x => [cell(DS.title(x.it.v), 'rh'), ...cols.map(c => x.d.n ? c[1](x.d) : '')]);
    const n = DS.n(); let lw = 0; for (let r = 0; r < n; r++) if (items.every(it => typeof it.col[r] === 'number' && !DS.isMiss(it.v, it.col[r]))) lw++;
    rows.push([cell('Geçerli N (liste bazında)', 'rh'), lw, ...cols.slice(1).map(() => '')]);
    const out = [{ t: 'table', title: 'Betimsel İstatistikler', head: [['', ...cols.map(c => c[0])]], rows, rh: 1, sep: [rows.length - 1] }];
    const flag = D.filter(x => x.d.n > 3 && (Math.abs(x.d.skew) > 1.5 || Math.abs(x.d.kurt) > 1.5));
    out.push({ t: 'apa', text: D.filter(x => x.d.n).map(x => DL`${CH.esc(DS.title(x.it.v))} (<i>M</i> = ${apaN(x.d.mean)}, <i>SS</i> = ${apaN(x.d.sd)})`).join('; ') + '.' + (o.st_skew && o.st_kurt ? (flag.length ? DL` Çarpıklık veya basıklık değeri ±1,5 aralığının dışında kalan değişken(ler): ${flag.map(x => CH.esc(x.it.v.name)).join(', ')}; bu değişkenlerde normallik varsayımını Keşfet analiziyle kontrol edin.` : ' Tüm değişkenlerin çarpıklık ve basıklık değerleri ±1,5 aralığındadır (Tabachnick ve Fidell, 2013).') : '') });
    return out;
  }
};

function groupRows(factor, rows) {
  if (!factor) return [{ label: null, rows }];
  const m = new Map();
  rows.forEach(r => { const x = factor.col[r]; if (!m.has(x)) m.set(x, []); m.get(x).push(r); });
  const keys = [...m.keys()].sort((a, b) => typeof a === 'number' ? a - b : String(a).localeCompare(String(b), 'tr'));
  return keys.map(k => ({ label: String(DS.lab(factor.v, k)), rows: m.get(k) }));
}

AN.explore = {
  title: 'Keşfet (Normallik)', group: 'Betimsel İstatistikler', icon: '◎', keys: 'keşfet explore normallik shapiro wilk kolmogorov smirnov kutu q-q çarpıklık',
  help: '<p><b>Ne zaman?</b> Parametrik testlerden (t-testi, ANOVA) önce verinin normal dağılıp dağılmadığını kontrol etmek ve uç değerleri bulmak için.</p><p><b>Değişken türü:</b> Bağımlı: sayısal. Faktör (isteğe bağlı): gruplar (ör. cinsiyet); normallik her grupta ayrı test edilir.</p><p><b>Okuma:</b> <i>p</i> > .05 ise normal dağılımdan anlamlı sapma yoktur. n < 50 için Shapiro-Wilk, daha büyük örneklemlerde çarpıklık-basıklık ve grafikler de dikkate alınır.</p>',
  fields: [{ key: 'dep', label: 'Bağımlı değişkenler', multi: true, min: 1, numeric: true }, { key: 'factor', label: 'Faktör (gruplama)', multi: false, min: 0, opt: true }],
  opts: [{ g: 'Çıktı' }, { key: 'stats', label: 'Betimsel istatistikler', def: true }, { key: 'pcts', label: 'Yüzdelikler', def: false }, { key: 'norm', label: 'Normallik testleri', def: true },
    { g: 'Grafikler' }, { key: 'hist', label: 'Histogram', def: true }, { key: 'qq', label: 'Normal Q-Q grafiği', def: true }, { key: 'box', label: 'Kutu grafiği', def: true }],
  run(sp) {
    const o = sp.o, deps = sp.f.dep.map(DS.get).filter(x => x && x.v.type === 'numeric'), factor = sp.f.factor && sp.f.factor[0] ? DS.get(sp.f.factor[0]) : null;
    if (!deps.length) return [{ t: 'note', text: 'Bağımlı değişken olarak sayısal bir değişken ekleyin.' }];
    const n = DS.n(), all = [...Array(n).keys()];
    const ok = r => deps.every(d => typeof d.col[r] === 'number' && !DS.isMiss(d.v, d.col[r])) && (!factor || !DS.isMiss(factor.v, factor.col[r]));
    const allFactorOk = all.filter(r => !factor || !DS.isMiss(factor.v, factor.col[r]));
    const valid = all.filter(ok); const groups = groupRows(factor, valid), allGroups = groupRows(factor, allFactorOk);
    const out = [];
    // vaka özeti
    const cpRows = [];
    deps.forEach(d => allGroups.forEach((g, gi) => { const v = groups.find(x => x.label === g.label); const nv = v ? v.rows.length : 0, nt = g.rows.length; cpRows.push([cell(gi ? '' : DS.title(d.v), 'rh'), ...(factor ? [cell(g.label, 'rh2')] : []), nv, pct(nv, nt) + '%', nt - nv, pct(nt - nv, nt) + '%', nt, '100.0%']); }));
    out.push({ t: 'table', title: 'Vaka İşleme Özeti', head: [[{ v: '', cs: factor ? 2 : 1 }, { v: 'Geçerli', cs: 2, cls: 'grp' }, { v: 'Eksik', cs: 2, cls: 'grp' }, { v: 'Toplam', cs: 2, cls: 'grp' }], [{ v: '', cs: factor ? 2 : 1 }, 'N', 'Yüzde', 'N', 'Yüzde', 'N', 'Yüzde']], rows: cpRows, rh: factor ? 2 : 1, foot: deps.length > 1 || factor ? ['Eksik değer içeren vakalar tüm değişkenler için liste bazında dışarıda bırakılmıştır.'] : [] });
    const R = deps.map(d => groups.map(g => ({ g, d, x: ST.describe(g.rows.map(r => d.col[r])) })));
    if (o.stats) {
      const rows = [], sep = [];
      R.forEach(rs => rs.forEach((z, gi) => {
        const x = z.x; if (!x.n) return; if (rows.length) sep.push(rows.length);
        const L = (a, b) => [cell(gi === 0 && !rows.some(r => r._d === z.d) ? DS.title(z.d.v) : '', 'rh'), ...(factor ? [cell(a ? z.g.label : '', 'rh2')] : []), cell(b, 'rh2')];
        const lines = [['Ortalama', x.mean, x.se], ['Ortalama için %95 GA — Alt sınır', x.ciLo, ''], ['Ortalama için %95 GA — Üst sınır', x.ciHi, ''], ['%5 kırpılmış ortalama', x.trim5, ''], ['Medyan', x.median, ''], ['Varyans', x.variance, ''], ['Std. sapma', x.sd, ''], ['Minimum', x.min, ''], ['Maksimum', x.max, ''], ['Aralık', x.range, ''], ['Çeyrekler açıklığı', x.iqr, ''], ['Çarpıklık', x.skew, x.seSkew], ['Basıklık', x.kurt, x.seKurt]];
        lines.forEach(([lab, v, se], li) => { const row = [...L(li === 0, lab), fmtN(v), se === '' ? '' : fmtN(se)]; if (li === 0 && gi === 0) row[0] = cell(DS.title(z.d.v), 'rh'); else row[0] = cell('', 'rh'); rows.push(row); });
      }));
      out.push({ t: 'table', title: 'Betimsel İstatistikler', head: [[{ v: '', cs: factor ? 3 : 2 }, 'İstatistik', 'Std. hata']], rows, rh: factor ? 3 : 2, sep });
    }
    if (o.pcts) {
      const ps = [5, 10, 25, 50, 75, 90, 95]; const rows = [];
      R.forEach(rs => rs.forEach((z, gi) => { if (!z.x.n) return; rows.push([cell(gi ? '' : DS.title(z.d.v), 'rh'), ...(factor ? [cell(z.g.label, 'rh2')] : []), cell('Ağırlıklı ortalama', 'rh2'), ...ps.map(p => fmtN(z.x.pct(p / 100)))]);
        const h = z.x.hinges; rows.push([cell('', 'rh'), ...(factor ? [cell('', 'rh2')] : []), cell('Tukey menteşeleri', 'rh2'), '', '', fmtN(h[0]), fmtN(h[1]), fmtN(h[2]), '', '']); }));
      out.push({ t: 'table', title: 'Yüzdelikler', head: [[{ v: '', cs: factor ? 3 : 2 }, ...ps.map(String)]], rows, rh: factor ? 3 : 2 });
    }
    if (o.norm) {
      const rows = [], texts = []; let lb = false;
      R.forEach(rs => rs.forEach((z, gi) => {
        const ks = ST.lilliefors(z.g.rows.map(r => z.d.col[r])), sw = ST.shapiroWilk(z.g.rows.map(r => z.d.col[r]));
        if (ks && ks.lowerBound) lb = true;
        rows.push([cell(gi ? '' : DS.title(z.d.v), 'rh'), ...(factor ? [cell(z.g.label, 'rh2')] : []), ks ? fmtN(ks.D) : '', ks ? ks.df : '', ks ? cell(fmtP(ks.p) + (ks.lowerBound ? '*' : ''), ks.p < .05 ? 'lb' : '') : '', sw ? fmtN(sw.W) : '', sw ? sw.df : '', sw ? cell(fmtP(sw.p), sw.p < .05 ? 'lb' : '') : '']);
        const who = CH.esc(DS.title(z.d.v)) + (factor ? DL` (${CH.esc(z.g.label)} grubu)` : '');
        const nn = z.x.n, useSW = nn < 50 && sw, t = useSW ? sw : ks;
        if (t) {
          const normal = t.p >= .05; const sk = z.x.skew, ku = z.x.kurt, skOk = Math.abs(sk) <= 1.5 && Math.abs(ku) <= 1.5;
          texts.push(DL`${who} için ${useSW ? DL`Shapiro-Wilk testi, <i>W</i>(${sw.df}) = ${apaR(sw.W, 3)}, ${apaP(sw.p)}` : DL`Kolmogorov-Smirnov testi (Lilliefors düzeltmeli), <i>D</i>(${ks.df}) = ${apaR(ks.D, 3)}, ${ks.lowerBound ? '<i>p</i> > .200' : apaP(ks.p)}`}; dağılım normal dağılımdan ${normal ? 'anlamlı düzeyde farklı değildir' : 'anlamlı düzeyde farklıdır'}. Çarpıklık = ${apaN(sk)}, basıklık = ${apaN(ku)}${skOk ? ' (±1,5 aralığında)' : ' (±1,5 aralığının dışında)'}.` + (!normal && skOk && nn >= 50 ? ' Büyük örneklemlerde normallik testleri küçük sapmalara karşı çok duyarlıdır; çarpıklık-basıklık değerleri ve grafikler birlikte değerlendirildiğinde dağılım normale yakın kabul edilebilir.' : ''));
        }
      }));
      out.push({ t: 'table', title: 'Normallik Testleri', head: [[{ v: '', cs: factor ? 2 : 1 }, { v: 'Kolmogorov-Smirnovᵃ', cs: 3, cls: 'grp' }, { v: 'Shapiro-Wilk', cs: 3, cls: 'grp' }], [{ v: '', cs: factor ? 2 : 1 }, 'İstatistik', 'sd', 'p', 'İstatistik', 'sd', 'p']], rows, rh: factor ? 2 : 1, foot: ['a. Lilliefors anlamlılık düzeltmesi', ...(lb ? ['* Gerçek anlamlılığın alt sınırıdır.'] : []), 'Shapiro-Wilk testi n = 3–5000 için hesaplanır.'] });
      if (texts.length) out.push({ t: 'apa', text: texts.join('<br><br>') });
    }
    deps.forEach(d => {
      const G = groups.map(g => ({ label: g.label, vals: g.rows.map(r => d.col[r]) }));
      if (o.hist) G.forEach(g => out.push({ t: 'chart', title: DL`Histogram — ${DS.title(d.v)}${factor ? ' · ' + g.label : ''}`, svg: CH.histogram(g.vals, DS.title(d.v)) }));
      if (o.qq) G.forEach(g => out.push({ t: 'chart', title: DL`Normal Q-Q — ${DS.title(d.v)}${factor ? ' · ' + g.label : ''}`, svg: CH.qq(g.vals, DS.title(d.v)) }));
      if (o.box) out.push({ t: 'chart', title: DL`Kutu grafiği — ${DS.title(d.v)}`, svg: CH.boxplot(G.map(g => ({ label: g.label || DS.title(d.v), sorted: ST.sortNum(g.vals) })), factor ? DS.title(factor.v) : '', DS.title(d.v)) });
    });
    return out;
  }
};

AN.crosstab = {
  title: 'Çapraz Tablolar (Ki-Kare)', group: 'Betimsel İstatistikler', icon: '⊞', keys: 'çapraz tablo ki kare chi square crosstabs bağımsızlık fisher cramer',
  help: '<p><b>Ne zaman?</b> İki kategorik değişken arasında ilişki olup olmadığını test etmek için (ör. cinsiyet × sigara kullanımı).</p><p><b>Değişken türü:</b> Satır ve sütun: nominal veya sıralı.</p><p><b>Varsayım:</b> Hücrelerin %20\'sinden fazlasında beklenen frekans 5\'ten küçük olmamalı; 2×2 tablolarda bu durumda Fisher\'in kesin testi raporlanır.</p><p><b>Okuma:</b> <i>p</i> < .05 ise değişkenler arasında anlamlı ilişki vardır; ilişkinin gücü için Cramér V kullanılır.</p>',
  fields: [{ key: 'row', label: 'Satır', multi: false, min: 1 }, { key: 'col', label: 'Sütun', multi: false, min: 1 }],
  opts: [{ g: 'Hücreler' }, { key: 'expected', label: 'Beklenen frekans', def: false }, { key: 'prow', label: 'Satır yüzdesi', def: true }, { key: 'pcol', label: 'Sütun yüzdesi', def: false }, { key: 'ptot', label: 'Toplam yüzdesi', def: false },
    { g: 'İstatistikler' }, { key: 'chi', label: 'Ki-kare testleri', def: true }, { key: 'meas', label: 'Phi ve Cramér V', def: true }, { g: 'Grafik' }, { key: 'chart', label: 'Kümelenmiş çubuk grafik', def: false }],
  run(sp) {
    const o = sp.o, A = DS.get(sp.f.row[0]), B = DS.get(sp.f.col[0]);
    if (!A || !B) return [{ t: 'note', text: 'Satır ve sütun değişkeni seçin.' }];
    if (A.i === B.i) return [{ t: 'note', text: 'Satır ve sütun için farklı değişkenler seçin.' }];
    const n = DS.n(), rows = []; for (let r = 0; r < n; r++) if (!DS.isMiss(A.v, A.col[r]) && !DS.isMiss(B.v, B.col[r])) rows.push(r);
    const ra = DS.cats(A.v, A.col, rows), cb = DS.cats(B.v, B.col, rows);
    if (ra.length < 2 || cb.length < 2) return [{ t: 'note', text: 'Her iki değişkende de en az iki kategori olmalı.' }];
    if (ra.length * cb.length > 400) return [{ t: 'note', text: 'Tablo çok büyük (400\'den fazla hücre). Sürekli değişkenler yerine kategorik değişkenler kullanın.' }];
    const ri = new Map(ra.map((c, i) => [c.x, i])), ci = new Map(cb.map((c, i) => [c.x, i]));
    const T = ra.map(() => cb.map(() => 0)); rows.forEach(r => T[ri.get(A.col[r])][ci.get(B.col[r])]++);
    const numCodes = A.v.type === 'numeric' && B.v.type === 'numeric';
    const X = ST.chiSquareTests(T, numCodes ? ra.map(c => c.x) : null, numCodes ? cb.map(c => c.x) : null);
    const out = [{ t: 'table', title: 'Vaka İşleme Özeti', head: [['', { v: 'Geçerli', cs: 2, cls: 'grp' }, { v: 'Eksik', cs: 2, cls: 'grp' }, { v: 'Toplam', cs: 2, cls: 'grp' }], ['', 'N', 'Yüzde', 'N', 'Yüzde', 'N', 'Yüzde']], rows: [[cell(`${DS.title(A.v)} × ${DS.title(B.v)}`, 'rh'), X.N, pct(X.N, n) + '%', n - X.N, pct(n - X.N, n) + '%', n, '100.0%']], rh: 1 }];
    // çapraz tablo
    const kinds = [['Sayı', (i, j) => T[i][j], i => X.rt[i], j => X.ct[j], X.N]];
    if (o.expected) kinds.push(['Beklenen', (i, j) => X.E[i][j].toFixed(1), i => X.rt[i].toFixed(1), j => X.ct[j].toFixed(1), X.N.toFixed(1)]);
    if (o.prow) kinds.push([DL`% (${DS.title(A.v)} içinde)`, (i, j) => pct(T[i][j], X.rt[i]) + '%', () => '100.0%', j => pct(X.ct[j], X.N) + '%', '100.0%']);
    if (o.pcol) kinds.push([DL`% (${DS.title(B.v)} içinde)`, (i, j) => pct(T[i][j], X.ct[j]) + '%', i => pct(X.rt[i], X.N) + '%', () => '100.0%', '100.0%']);
    if (o.ptot) kinds.push(['% (toplam)', (i, j) => pct(T[i][j], X.N) + '%', i => pct(X.rt[i], X.N) + '%', j => pct(X.ct[j], X.N) + '%', '100.0%']);
    const trows = [], sep = [];
    ra.forEach((c, i) => { if (i) sep.push(trows.length); kinds.forEach((k, ki) => trows.push([cell(ki ? '' : c.label, 'rh'), cell(k[0], 'rh2'), ...cb.map((_, j) => k[1](i, j)), k[2](i)])); });
    sep.push(trows.length); kinds.forEach((k, ki) => trows.push([cell(ki ? '' : 'Toplam', 'rh'), cell(k[0], 'rh2'), ...cb.map((_, j) => k[3](j)), k[4]]));
    out.push({ t: 'table', title: DL`${DS.title(A.v)} × ${DS.title(B.v)} Çapraz Tablosu`, head: [[{ v: '', cs: 2 }, { v: DS.title(B.v), cs: cb.length, cls: 'grp' }, ''], [{ v: '', cs: 2 }, ...cb.map(c => String(c.label)), 'Toplam']], rows: trows, rh: 2, sep });
    const is22 = ra.length === 2 && cb.length === 2, bad = X.below5 / X.cells > .2;
    if (o.chi) {
      const r = [[cell('Pearson Ki-Kare', 'rh'), fmtN(X.chi), X.df, cell(fmtP(X.pChi), X.pChi < .05 ? 'sig' : ''), '', '']];
      if (is22) r.push([cell('Süreklilik Düzeltmesiᵇ', 'rh'), fmtN(X.yates), 1, fmtP(X.pYates), '', '']);
      r.push([cell('Olabilirlik Oranı', 'rh'), fmtN(X.g2), X.df, fmtP(X.pG2), '', '']);
      if (is22) r.push([cell('Fisher\'in Kesin Testi', 'rh'), '', '', '', cell(fmtP(X.fisher2), X.fisher2 < .05 ? 'sig' : ''), fmtP(X.fisher1)]);
      if (X.lbl !== undefined) r.push([cell('Doğrusal-Doğrusal İlişki', 'rh'), fmtN(X.lbl), 1, fmtP(X.pLbl), '', '']);
      r.push([cell('Geçerli vaka sayısı', 'rh'), X.N, '', '', '', '']);
      out.push({ t: 'table', title: 'Ki-Kare Testleri', head: [['', 'Değer', 'sd', 'Asimp. p (2-yönlü)', 'Kesin p (2-yönlü)', 'Kesin p (1-yönlü)']], rows: r, rh: 1, sep: [r.length - 1],
        foot: [DL`a. ${X.below5} hücrenin (%${(100 * X.below5 / X.cells).toFixed(1)}) beklenen frekansı 5'ten küçüktür. En küçük beklenen frekans ${X.minE.toFixed(2)}'dir.`, ...(is22 ? ['b. Yalnızca 2×2 tablo için hesaplanmıştır.'] : [])] });
      if (bad) out.push({ t: 'note', text: is22 ? 'Hücrelerin %20\'sinden fazlasında beklenen frekans 5\'in altında. Pearson ki-kare yerine <b>Fisher\'in kesin testi</b> sonucunu raporlayın.' : 'Hücrelerin %20\'sinden fazlasında beklenen frekans 5\'in altında; ki-kare sonucu güvenilir olmayabilir. Seyrek kategorileri birleştirmeyi (Dönüştür → Yeniden kodla) düşünün.' });
    }
    if (o.meas) out.push({ t: 'table', title: 'Simetrik Ölçüler', head: [['', '', 'Değer', 'Yaklaşık p']], rows: [[cell('Nominal × Nominal', 'rh'), cell('Phi', 'rh2'), fmtN(X.phi), fmtP(X.pChi)], [cell('', 'rh'), cell('Cramér V', 'rh2'), fmtN(X.cramerV), fmtP(X.pChi)], [cell('', 'rh'), cell('Kontenjans katsayısı', 'rh2'), fmtN(X.contC), fmtP(X.pChi)], [cell('Geçerli vaka sayısı', 'rh'), cell('', 'rh2'), X.N, '']], rh: 2 });
    const useF = is22 && bad, sig = useF ? X.fisher2 < .05 : X.pChi < .05;
    out.push({ t: 'apa', text: DL`${CH.esc(DS.title(A.v))} ile ${CH.esc(DS.title(B.v))} arasındaki ilişki ${useF ? 'Fisher\'in kesin testiyle' : 'ki-kare bağımsızlık testiyle'} incelenmiştir. İki değişken arasında ${sig ? '' : 'istatistiksel olarak '}anlamlı bir ilişki ${sig ? 'bulunmuştur' : 'bulunmamıştır'}, ${useF ? DL`Fisher kesin <i>p</i> ${X.fisher2 < .001 ? '< .001' : '= ' + X.fisher2.toFixed(3).replace(/^0/, '')}` : `χ²(${X.df}, <i>N</i> = ${X.N}) = ${apaN(X.chi)}, ${apaP(X.pChi)}`}, Cramér <i>V</i> = ${apaR(X.cramerV)}.` });
    if (o.chart) out.push({ t: 'chart', title: 'Kümelenmiş çubuk grafik', svg: CH.groupedBars(ra.map(c => c.label), cb.map(c => c.label), T, DS.title(A.v), 'Sayı', DS.title(B.v)) });
    return out;
  }
};

AN.quality = {
  title: 'Veri Kalite Kontrolü', group: 'Veri', icon: '✓', keys: 'kalite eksik veri aykırı değer kontrol temizleme duplicate yinelenen',
  help: '<p><b>Ne zaman?</b> Analize başlamadan önce eksik değerleri, yinelenen kayıtları, değer etiketi dışında kalan kodları ve olası aykırı değerleri görmek için.</p><p>Değişken seçmezseniz tüm değişkenler kontrol edilir.</p>',
  fields: [{ key: 'vars', label: 'Değişkenler (boş = tümü)', multi: true, min: 0, opt: true }],
  opts: [{ key: 'z', label: 'Aykırı değer eşiği', type: 'select', def: '3', choices: [['2.5', '|z| > 2,5'], ['3', '|z| > 3'], ['3.29', '|z| > 3,29 (Tabachnick ve Fidell)']] }],
  run(sp) {
    const ds = S.ds, n = DS.n(), names = sp.f.vars && sp.f.vars.length ? sp.f.vars : ds.vars.map(v => v.name);
    const zc = parseFloat(sp.o.z); const items = names.map(DS.get).filter(Boolean); const rows = []; const issues = [];
    items.forEach(({ v, col }) => {
      let sys = 0, um = 0, out = 0, unl = 0; const set = new Set();
      col.forEach(x => { if (x === null || x === undefined) sys++; else if (DS.isUserMiss(v, x)) um++; else set.add(x); });
      const labels = Object.keys(v.valueLabels || {});
      if (labels.length && v.measure !== 'scale') set.forEach(x => { if (!(String(x) in v.valueLabels)) unl += col.filter(y => y === x).length; });
      if (v.type === 'numeric' && v.measure === 'scale') { const vals = col.filter(x => typeof x === 'number' && !DS.isMiss(v, x)); if (vals.length > 2) { const m = ST.mean(vals), s = Math.sqrt(ST.variance(vals)); if (s > 0) out = vals.filter(x => Math.abs((x - m) / s) > zc).length; } }
      const miss = sys + um;
      rows.push([cell(v.name, 'rh'), cell({ nominal: 'Nominal', ordinal: 'Sıralı', scale: 'Ölçek' }[v.measure] || '', 'rh2'), n - miss, cell(miss ? `${miss} (%${pct(miss, n)})` : '0', miss / n > .05 ? 'lb' : ''), set.size, unl ? cell(unl, 'lb') : '0', out ? cell(out, 'lb') : (v.measure === 'scale' ? '0' : '—')]);
      if (miss / n > .05) issues.push(DL`<b>${CH.esc(v.name)}</b>: eksik veri oranı %${pct(miss, n)} (> %5).`);
      if (set.size === 1) issues.push(DL`<b>${CH.esc(v.name)}</b>: tüm geçerli değerler aynı (sabit değişken).`);
      if (unl) issues.push(DL`<b>${CH.esc(v.name)}</b>: ${unl} hücrede değer etiketi tanımlanmamış bir kod var (olası veri girişi hatası).`);
      if (out) issues.push(DL`<b>${CH.esc(v.name)}</b>: ${out} olası aykırı değer (|z| > ${String(zc).replace('.', ',')}).`);
      if (v.type === 'string' && set.size > 0 && [...set].every(s => /^-?\d+([.,]\d+)?$/.test(s))) issues.push(DL`<b>${CH.esc(v.name)}</b>: metin olarak saklanmış ama değerlerin hepsi sayı. Değişken Görünümü'nde türünü "Sayısal" yapın.`);
    });
    const key = r => items.map(it => String(it.col[r])).join('\u0001'); const seen = new Map(); let dup = 0;
    for (let r = 0; r < n; r++) { const k = key(r); if (seen.has(k)) dup++; else seen.set(k, r); }
    if (dup) issues.push(DL`${dup} vaka, seçili değişkenlerde başka bir vakayla birebir aynı (yinelenen kayıt olabilir).`);
    let complete = 0; for (let r = 0; r < n; r++) if (items.every(it => !DS.isMiss(it.v, it.col[r]))) complete++;
    const outb = [{ t: 'table', title: 'Değişken Bazında Kalite Özeti', head: [['Değişken', 'Ölçüm', 'Geçerli', 'Eksik', 'Farklı değer', 'Etiket dışı', 'Aykırı']], rows, rh: 2, foot: ['Aykırı değerler yalnızca ölçek düzeyindeki değişkenler için z puanına göre hesaplanır.'] }];
    outb.push({ t: 'table', title: 'Veri Seti Özeti', head: [['', 'Değer']], rows: [[cell('Vaka sayısı', 'rh'), n], [cell('Değişken sayısı', 'rh'), items.length], [cell('Eksiksiz vaka', 'rh'), `${complete} (%${pct(complete, n)})`], [cell('Yinelenen vaka', 'rh'), dup]], rh: 1 });
    outb.push(issues.length ? { t: 'note', text: '<b>Kontrol edilmesi gerekenler</b><br>' + issues.join('<br>') } : { t: 'apa', text: 'Seçili değişkenlerde belirgin bir veri kalitesi sorunu bulunmadı.' });
    return outb;
  }
};

/* ---------- grafikler ---------- */
AN.c_hist = { title: 'Histogram', group: 'Grafikler', icon: '▥', keys: 'histogram dağılım grafik', chart: true,
  help: '<p>Sayısal bir değişkenin dağılımının şeklini gösterir. Normal eğri ile karşılaştırarak çarpıklığı gözle değerlendirebilirsiniz.</p>',
  fields: [{ key: 'x', label: 'Değişken', multi: false, min: 1, numeric: true }], opts: [{ key: 'normal', label: 'Normal eğriyi göster', def: true }],
  run(sp) { const a = DS.get(sp.f.x[0]); if (!a || a.v.type !== 'numeric') return [{ t: 'note', text: 'Sayısal bir değişken seçin.' }]; return [{ t: 'chart', title: 'Histogram — ' + DS.title(a.v), svg: CH.histogram(a.col.filter(x => typeof x === 'number' && !DS.isMiss(a.v, x)), DS.title(a.v), { normal: sp.o.normal }) }]; } };
AN.c_bar = { title: 'Çubuk Grafik', group: 'Grafikler', icon: '▦', keys: 'çubuk bar grafik ortalama hata çubuğu', chart: true,
  help: '<p>Kategori başına sayıyı ya da (Y değişkeni seçilirse) ortalamayı gösterir. Hata çubukları ortalamanın %95 güven aralığıdır.</p>',
  fields: [{ key: 'x', label: 'Kategori (X ekseni)', multi: false, min: 1 }, { key: 'y', label: 'Y: ortalaması alınacak değişken (isteğe bağlı)', multi: false, min: 0, opt: true, numeric: true }],
  opts: [{ key: 'err', label: 'Hata çubukları (%95 GA)', def: true }, { key: 'pctv', label: 'Sayı yerine yüzde göster', def: false }],
  run(sp) {
    const a = DS.get(sp.f.x[0]); if (!a) return []; const y = sp.f.y && sp.f.y[0] ? DS.get(sp.f.y[0]) : null; const n = DS.n();
    if (!y) { const c = DS.cats(a.v, a.col); if (c.length > 40) return [{ t: 'note', text: 'Çok fazla kategori var (40+).' }]; const tot = c.reduce((s, x) => s + x.n, 0); const vals = c.map(x => sp.o.pctv ? 100 * x.n / tot : x.n); return [{ t: 'chart', title: 'Çubuk grafik — ' + DS.title(a.v), svg: CH.bars(c.map(x => x.label), vals, DS.title(a.v), sp.o.pctv ? 'Yüzde' : 'Sayı', { showVals: v => sp.o.pctv ? v.toFixed(1) : v }) }]; }
    const rows = []; for (let r = 0; r < n; r++) if (!DS.isMiss(a.v, a.col[r]) && typeof y.col[r] === 'number' && !DS.isMiss(y.v, y.col[r])) rows.push(r);
    const g = groupRows(a, rows); const D = g.map(G => ST.describe(G.rows.map(r => y.col[r])));
    return [{ t: 'chart', title: DL`Ortalama ${DS.title(y.v)} — ${DS.title(a.v)}`, svg: CH.bars(g.map(G => G.label), D.map(d => d.mean), DS.title(a.v), 'Ortalama ' + DS.title(y.v), { err: sp.o.err ? D.map(d => [d.ciLo, d.ciHi]) : null, showVals: v => v.toFixed(2) }) },
      { t: 'table', title: 'Grafik verisi', head: [['', 'N', 'Ortalama', 'SS', '%95 GA alt', '%95 GA üst']], rows: g.map((G, i) => [cell(G.label, 'rh'), D[i].n, fmtN(D[i].mean), fmtN(D[i].sd), fmtN(D[i].ciLo), fmtN(D[i].ciHi)]), rh: 1 }];
  } };
AN.c_box = { title: 'Kutu Grafiği', group: 'Grafikler', icon: '⊟', keys: 'kutu box plot aykırı', chart: true,
  help: '<p>Medyan, çeyrekler ve aykırı değerleri gösterir. ○ = aykırı (1,5 ÇAA dışında), * = uç değer (3 ÇAA dışında).</p>',
  fields: [{ key: 'vars', label: 'Değişkenler', multi: true, min: 1, numeric: true }, { key: 'by', label: 'Gruplama (isteğe bağlı)', multi: false, min: 0, opt: true }], opts: [],
  run(sp) {
    const items = sp.f.vars.map(DS.get).filter(x => x && x.v.type === 'numeric'), by = sp.f.by && sp.f.by[0] ? DS.get(sp.f.by[0]) : null, n = DS.n();
    if (!by) return [{ t: 'chart', title: 'Kutu grafiği', svg: CH.boxplot(items.map(it => ({ label: it.v.name, sorted: ST.sortNum(it.col.filter(x => typeof x === 'number' && !DS.isMiss(it.v, x))) })), '', 'Değer') }];
    return items.map(it => { const rows = []; for (let r = 0; r < n; r++) if (!DS.isMiss(by.v, by.col[r]) && typeof it.col[r] === 'number' && !DS.isMiss(it.v, it.col[r])) rows.push(r);
      return { t: 'chart', title: DL`Kutu grafiği — ${DS.title(it.v)}`, svg: CH.boxplot(groupRows(by, rows).map(g => ({ label: g.label, sorted: ST.sortNum(g.rows.map(r => it.col[r])) })), DS.title(by.v), DS.title(it.v)) }; });
  } };
AN.c_scatter = { title: 'Saçılım Grafiği', group: 'Grafikler', icon: '⁘', keys: 'saçılım scatter dağılım ilişki korelasyon grafik', chart: true,
  help: '<p>İki sayısal değişken arasındaki ilişkinin yönünü ve biçimini gösterir. Uyum çizgisi doğrusal ilişkiyi ve R² değerini verir.</p>',
  fields: [{ key: 'x', label: 'X ekseni', multi: false, min: 1, numeric: true }, { key: 'y', label: 'Y ekseni', multi: false, min: 1, numeric: true }, { key: 'g', label: 'Renk grubu (isteğe bağlı)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'fit', label: 'Doğrusal uyum çizgisi', def: true }],
  run(sp) { const X = DS.get(sp.f.x[0]), Y = DS.get(sp.f.y[0]), G = sp.f.g && sp.f.g[0] ? DS.get(sp.f.g[0]) : null; if (!X || !Y) return [];
    const xs = [], ys = [], gs = []; for (let r = 0; r < DS.n(); r++) { const a = X.col[r], b = Y.col[r]; if (typeof a === 'number' && typeof b === 'number' && !DS.isMiss(X.v, a) && !DS.isMiss(Y.v, b) && (!G || !DS.isMiss(G.v, G.col[r]))) { xs.push(a); ys.push(b); if (G) gs.push(String(DS.lab(G.v, G.col[r]))); } }
    return [{ t: 'chart', title: `${DS.title(Y.v)} × ${DS.title(X.v)}`, svg: CH.scatter(xs, ys, DS.title(X.v), DS.title(Y.v), { fit: sp.o.fit, groups: G ? gs : null }) }]; } };
AN.c_pie = { title: 'Pasta Grafik', group: 'Grafikler', icon: '◔', keys: 'pasta pie oran grafik', chart: true,
  help: '<p>Az sayıda kategorinin toplama oranını gösterir. 6\'dan fazla kategori için çubuk grafik daha okunaklıdır.</p>',
  fields: [{ key: 'x', label: 'Kategori', multi: false, min: 1 }], opts: [],
  run(sp) { const a = DS.get(sp.f.x[0]); if (!a) return []; const c = DS.cats(a.v, a.col); if (c.length > 12) return [{ t: 'note', text: 'Pasta grafik için çok fazla kategori var.' }]; return [{ t: 'chart', title: 'Pasta grafik — ' + DS.title(a.v), svg: CH.pie(c.map(x => x.label), c.map(x => x.n), DS.title(a.v)) }]; } };

function saveZ(names) {
  let made = 0;
  names.map(DS.get).filter(x => x && x.v.type === 'numeric').forEach(({ v, col }) => {
    const vals = col.filter(x => typeof x === 'number' && !DS.isMiss(v, x)); if (vals.length < 2) return;
    const m = ST.mean(vals), s = Math.sqrt(ST.variance(vals));
    const z = col.map(x => typeof x === 'number' && !DS.isMiss(v, x) ? (x - m) / s : null);
    APP.addVar({ name: uniqueName('Z' + v.name), label: 'Z puanı: ' + DS.title(v), type: 'numeric', decimals: 5, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, z); made++;
  });
  APP.toast(made ? DL`${made} Z puanı değişkeni eklendi.` : 'Z puanı oluşturulamadı.');
}
function uniqueName(base) { let n = base, k = 2; const has = x => S.ds.vars.some(v => v.name.toLowerCase() === x.toLowerCase()); while (has(n)) n = base + '_' + k++; return n; }
