/* ===== Acadex Stat — Faz 7 arayüz (16.12.2026) =====
   GERI   geri al / yinele (veri anlık görüntüsü, 300 bin hücreye kadar; Ctrl+Z / Ctrl+Y)
   SPSS   SPSS söz dizimi çevirmeni: FREQUENCIES, DESCRIPTIVES, EXAMINE, CROSSTABS, T-TEST, ONEWAY, CORRELATIONS,
          NONPAR CORR, PARTIAL CORR, REGRESSION, LOGISTIC REGRESSION, NOMREG, PLUM, RELIABILITY, FACTOR, NPAR TESTS,
          UNIANOVA, GLM, MEANS, KM, COXREG, ROC, SURVIVAL, QUICK CLUSTER, DISCRIMINANT, GRAPH; veri: COMPUTE, IF, RECODE,
          SELECT IF, FILTER, USE ALL, SPLIT FILE, WEIGHT, SORT CASES, VARIABLE LABELS, VALUE LABELS, MISSING VALUES,
          VARIABLE LEVEL, FORMATS, RENAME VARIABLES, DELETE VARIABLES. Komutlar data5.js runScript içinde sırayla koşar.
   EK     tablo düzenleme (satır↔sütun, ondalık, başlık, gizle), grafik düzenleyici (başlık, eksen adları, palet,
          boyut, yazı, kılavuz), çıktı ağacı, değişken türü süzgeci, tarih değişkenleri, gecikme/öncül/fark,
          yinelenen vakalar, rastgele örneklem, değişken kümeleri. Hepsi app.js'teki kancalardan çağrılır. */

/* ---------- geri al / yinele ---------- */
const GERI = {
  yigin: [], ileri: [], son: null, sinir: 30, kilit: 0, SINIR_HUCRE: 300000,
  boyut() { return S.ds ? S.ds.cols.length * DS.N() : 0; },
  anlik() { const d = S.ds; return JSON.stringify({ vars: d.vars, cols: d.cols, filter: d.filter || null, split: d.split || null, weight: d.weight || null, sets: d.sets || null, useSet: d.useSet || null }); },
  basla() { this.yigin = []; this.ileri = []; this.son = S.ds && this.boyut() <= this.SINIR_HUCRE ? this.anlik() : null; },
  kaydet() { if (!S.ds || this.kilit) return; if (this.boyut() > this.SINIR_HUCRE) { this.son = null; this.yigin = []; this.ileri = []; return; } const y = this.anlik(); if (this.son && y !== this.son) { this.yigin.push(this.son); if (this.yigin.length > this.sinir) this.yigin.shift(); this.ileri = []; } this.son = y; },
  uygula(j) { const o = JSON.parse(j); Object.assign(S.ds, o); this.son = j; this.kilit++; try { changed(); } finally { this.kilit--; } renderAll(); },
  geri() { if (!S.ds) return; if (this.boyut() > this.SINIR_HUCRE) return APP.toast('Veri çok büyük (300 bin hücre üstü); geri alma kapalı. Önemli adımlardan önce projeyi kaydedin.', 4500); if (!this.yigin.length) return APP.toast('Geri alınacak işlem yok.'); this.ileri.push(this.son); this.uygula(this.yigin.pop()); APP.toast('Son veri işlemi geri alındı.'); },
  yinele() { if (!this.ileri.length) return APP.toast('Yinelenecek işlem yok.'); this.yigin.push(this.son); this.uygula(this.ileri.pop()); APP.toast('İşlem yinelendi.'); }
};

/* ---------- SPSS söz dizimi ---------- */
const SPSS = {
  bekleyen: {}, say: 0,
  KOMUT: ['FREQUENCIES', 'DESCRIPTIVES', 'EXAMINE', 'CROSSTABS', 'T-TEST', 'ONEWAY', 'CORRELATIONS', 'NONPAR CORR', 'PARTIAL CORR', 'REGRESSION', 'LOGISTIC REGRESSION', 'NOMREG', 'PLUM', 'RELIABILITY', 'FACTOR', 'NPAR TESTS', 'UNIANOVA', 'GLM', 'MEANS', 'KM', 'COXREG', 'ROC', 'SURVIVAL', 'QUICK CLUSTER', 'DISCRIMINANT', 'GRAPH', 'RECODE', 'SELECT IF', 'USE ALL', 'SPLIT FILE', 'SORT CASES', 'VARIABLE LABELS', 'VALUE LABELS', 'ADD VALUE LABELS', 'MISSING VALUES', 'VARIABLE LEVEL', 'FORMATS', 'RENAME VARIABLES', 'DELETE VARIABLES', 'IF', 'EXECUTE', 'DATASET', 'GET', 'SAVE', 'OUTPUT', 'SET', 'TITLE', 'COMMENT', 'COMPUTE', 'FILTER', 'WEIGHT'],
  mi(text) { return /^\s*(FREQUENCIES|DESCRIPTIVES|EXAMINE|CROSSTABS|T-TEST|ONEWAY|CORRELATIONS|NONPAR\s+CORR|PARTIAL\s+CORR|REGRESSION|LOGISTIC\s+REGRESSION|NOMREG|PLUM|RELIABILITY|FACTOR|NPAR\s+TESTS|UNIANOVA|GLM|MEANS|KM|COXREG|ROC|SURVIVAL|QUICK\s+CLUSTER|DISCRIMINANT|GRAPH|RECODE|SELECT\s+IF|USE\s+ALL|SPLIT\s+FILE|SORT\s+CASES|VARIABLE\s+LABELS|VALUE\s+LABELS|ADD\s+VALUE\s+LABELS|MISSING\s+VALUES|VARIABLE\s+LEVEL|FORMATS|RENAME\s+VARIABLES|DELETE\s+VARIABLES|IF\s*\(|EXECUTE|DATASET|GET\s+FILE)\b/im.test(text); },
  /* SPSS deyimlerini ayır: satır sonundaki nokta deyimi bitirir */
  deyimler(text) {
    const out = []; let cur = [];
    text.replace(/\r/g, '').split('\n').forEach(raw => { const l = raw.replace(/\s+$/, ''); if (!cur.length && (/^\s*\*/.test(l) || /^\s*COMMENT\b/i.test(l))) { if (!/\.\s*$/.test(l)) cur = ['*']; return; } if (cur[0] === '*') { if (/\.\s*$/.test(l)) cur = []; return; } if (!l.trim()) { if (cur.length) { out.push(cur.join(' ')); cur = []; } return; } cur.push(l.trim()); if (/\.$/.test(l)) { out.push(cur.join(' ').replace(/\.$/, '')); cur = []; } });
    if (cur.length && cur[0] !== '*') out.push(cur.join(' ').replace(/\.$/, ''));
    return out.map(s => s.trim()).filter(Boolean);
  },
  /* değişken listesi: TO ve ALL açılır, adlar veri setindeki yazımla döner */
  liste(s) {
    const t = String(s || '').replace(/[,]/g, ' ').split(/\s+/).filter(Boolean), out = [], ad = n => { const v = S.ds.vars.find(x => x.name.toLowerCase() === n.toLowerCase()); return v ? v.name : null; };
    for (let i = 0; i < t.length; i++) {
      if (/^ALL$/i.test(t[i])) { S.ds.vars.forEach(v => out.push(v.name)); continue; }
      if (/^TO$/i.test(t[i]) && out.length && t[i + 1]) { const a = DS.idx(out[out.length - 1]), b = DS.idx(ad(t[i + 1]) || ''); if (a >= 0 && b >= a) { for (let k = a + 1; k <= b; k++) out.push(S.ds.vars[k].name); i++; continue; } }
      const n = ad(t[i]); if (n) out.push(n); else if (!/^\(/.test(t[i])) throw new Error('Değişken yok: ' + t[i]);
    }
    return [...new Set(out)];
  },
  alt(st) { const p = st.split('/'); let bas = p.shift(); const sub = {}; const b0 = bas.trim().match(/^([A-Z][A-Z0-9-]*)\s*=\s*([\s\S]*)$/i); if (b0) { p.unshift(bas.trim()); bas = ''; } p.forEach(x => { const m = x.trim().match(/^([A-Z][A-Z0-9-]*)\s*(?:=\s*)?([\s\S]*)$/i); if (m) { const k = m[1].toUpperCase(); sub[k] = (sub[k] ? sub[k] + ' / ' : '') + m[2].trim(); } }); return { bas: bas.trim(), sub }; },
  ifade(e) { return String(e).replace(/([\p{L}_][\p{L}\p{N}_.]*)\s+TO\s+([\p{L}_][\p{L}\p{N}_.]*)/giu, (m, x, y) => this.liste(x + ' TO ' + y).join(', ')).replace(/\bEQ\b/gi, '=').replace(/\bNE\b/gi, '<>').replace(/\bLT\b/gi, '<').replace(/\bLE\b/gi, '<=').replace(/\bGT\b/gi, '>').replace(/\bGE\b/gi, '>=').replace(/~=/g, '<>'); },
  kod(s) { const n = Number(String(s).replace(/['"]/g, '').trim()); return isFinite(n) && String(s).trim() !== '' ? n : String(s).replace(/^['"]|['"]$/g, ''); },
  grp(s) { const m = String(s).match(/^\s*([\p{L}_][\p{L}\p{N}_.]*)\s*(?:\(([^)]*)\))?/u); if (!m) throw new Error('Grup değişkeni okunamadı: ' + s); const g = this.liste(m[1])[0]; const k = (m[2] || '').split(/[\s,]+/).filter(Boolean); return { g, k }; },
  cmd(aid, f, o) { const p = [aid.toUpperCase()]; Object.entries(f).forEach(([k, v]) => { if (v && v.length) p.push(`${k}=(${v.join(' ')})`); }); Object.entries(o || {}).forEach(([k, v]) => { if (v !== undefined && v !== null) p.push(`${k}=${typeof v === 'boolean' ? (v ? 1 : 0) : /^[\p{L}\p{N}_.-]+$/u.test(String(v)) ? v : JSON.stringify(String(v))}`); }); return p.join(' ') + '.'; },
  islem(fn, ad) { const id = 'k' + (++this.say); this.bekleyen[id] = { fn, ad }; return `SPSSDO ${id}.`; },
  /* bir SPSS deyimini iç komutlara çevir */
  tek(st) {
    const U = st.toUpperCase(), basla = w => new RegExp('^' + w.replace(/ /g, '\\s+') + '\\b', 'i').test(st), sonrasi = w => st.replace(new RegExp('^' + w.replace(/ /g, '\\s+') + '\\b', 'i'), '').trim();
    const L = s => this.liste(s), out = [];
    if (/^(EXECUTE|DATASET|GET|SAVE|OUTPUT|SET|TITLE|PRESERVE|RESTORE|CACHE|SHOW|DISPLAY|NEW FILE)\b/i.test(st)) return { atla: true };
    if (basla('FREQUENCIES')) { const { sub } = this.alt(sonrasi('FREQUENCIES')); const o = {}; if (sub.STATISTICS) { const M = { MEAN: 'mean', SEMEAN: 'se', MEDIAN: 'median', MODE: 'mode', STDDEV: 'sd', VARIANCE: 'var', MINIMUM: 'min', MAXIMUM: 'max', RANGE: 'range', SUM: 'sum', QUARTILES: 'quart', SKEWNESS: 'skew', KURTOSIS: 'kurt' }; const want = sub.STATISTICS.toUpperCase().split(/\s+/); Object.entries(M).forEach(([k, v]) => o['st_' + v] = want.includes(k) || want.includes('ALL')); } if (sub.BARCHART !== undefined) o.chart = 'bar'; if (sub.PIECHART !== undefined) o.chart = 'pie'; if (sub.HISTOGRAM !== undefined) o.chart = 'hist'; if (/NOTABLE/i.test(sub.FORMAT || '')) o.table = false; return [this.cmd('freq', { vars: L(sub.VARIABLES || this.alt(sonrasi('FREQUENCIES')).bas) }, o)]; }
    if (basla('DESCRIPTIVES')) { const { bas, sub } = this.alt(sonrasi('DESCRIPTIVES')); return [this.cmd('desc', { vars: L((sub.VARIABLES || bas).replace(/^VARIABLES\s*=?/i, '')) }, {})]; }
    if (basla('EXAMINE')) { const { sub } = this.alt(sonrasi('EXAMINE')); const v = (sub.VARIABLES || '').split(/\s+BY\s+/i); return [this.cmd('explore', { dep: L(v[0]), factor: v[1] ? L(v[1]).slice(0, 1) : [] }, {})]; }
    if (basla('CROSSTABS')) { const { sub } = this.alt(sonrasi('CROSSTABS')); const tb = (sub.TABLES || '').split(/\s+BY\s+/i); if (tb.length < 2) throw new Error('CROSSTABS /TABLES=a BY b biçiminde olmalı.'); const S2 = (sub.STATISTICS || 'CHISQ').toUpperCase(), C = (sub.CELLS || 'COUNT ROW').toUpperCase();
      const o = { chi: /CHISQ/.test(S2), meas: /PHI|CC|LAMBDA/.test(S2), kappa: /KAPPA/.test(S2), risk: /RISK/.test(S2), mcn: /MCNEMAR/.test(S2), cmh: /CMH/.test(S2), expected: /EXPECTED/.test(C), prow: /ROW/.test(C), pcol: /COLUMN/.test(C), ptot: /TOTAL/.test(C) };
      L(tb[0]).forEach(r => L(tb[1]).forEach(c => out.push(this.cmd('crosstab', { row: [r], col: [c], layer: tb[2] ? L(tb[2]).slice(0, 1) : [] }, o)))); return out; }
    if (basla('T-TEST')) { const r = sonrasi('T-TEST'), { bas, sub } = this.alt(r); const all = Object.assign({}, sub); const b0 = bas.match(/^(GROUPS|PAIRS|TESTVAL)\s*=?\s*([\s\S]*)$/i); if (b0) all[b0[1].toUpperCase()] = b0[2];
      if (all.GROUPS) { const g = this.grp(all.GROUPS); return [this.cmd('tind', { vars: L(all.VARIABLES), g: [g.g] }, { g1: g.k[0] !== undefined ? g.k[0] : null, g2: g.k[1] !== undefined ? g.k[1] : null })]; }
      if (all.PAIRS) { const p = all.PAIRS.replace(/\(PAIRED\)/i, ''), w = p.split(/\s+WITH\s+/i); const A = L(w[0]), B = w[1] ? L(w[1]) : A.slice(1); return [this.cmd('tpair', { a: w[1] ? A : A.slice(0, 1), b: B }, {})]; }
      if (all.TESTVAL !== undefined) { return [this.cmd('t1', { vars: L(all.VARIABLES) }, { mu: all.TESTVAL.trim() })]; } throw new Error('T-TEST için GROUPS, PAIRS ya da TESTVAL gerekir.'); }
    if (basla('ONEWAY')) { const { bas, sub } = this.alt(sonrasi('ONEWAY')); const p = bas.split(/\s+BY\s+/i); const o = {}; const ph = (sub.POSTHOC || '').toUpperCase(); const M = [['GH', 'gh'], ['TUKEY', 'tukey'], ['BONFERRONI', 'bonferroni'], ['LSD', 'lsd'], ['SIDAK', 'sidak'], ['SCHEFFE', 'scheffe'], ['DUNNETT', 'dunnett']].find(([k]) => new RegExp('\\b' + k + '\\b').test(ph)); o.ph = M ? M[1] : ph ? 'auto' : 'none'; if (/DUNNETT\s*\(\s*1\s*\)/.test(ph)) o.ctrl = 'first'; return [this.cmd('anova', { dep: L(p[0]), f: L(p[1]).slice(0, 1) }, o)]; }
    if (basla('NONPAR CORR')) { const { sub } = this.alt(sonrasi('NONPAR CORR')); const pr = (sub.PRINT || 'SPEARMAN').toUpperCase(); return [this.cmd('corr', { vars: L((sub.VARIABLES || '').replace(/\s+WITH\s+/i, ' ')) }, { pearson: false, spearman: /SPEARMAN|BOTH/.test(pr), kendall: /KENDALL|BOTH/.test(pr) })]; }
    if (basla('PARTIAL CORR')) { const { sub } = this.alt(sonrasi('PARTIAL CORR')); const p = (sub.VARIABLES || '').split(/\s+BY\s+/i); return [this.cmd('pcorr', { vars: L(p[0]), ctrl: L(p[1] || '') }, {})]; }
    if (basla('CORRELATIONS')) { const { bas, sub } = this.alt(sonrasi('CORRELATIONS')); return [this.cmd('corr', { vars: L((sub.VARIABLES || bas.replace(/^VARIABLES\s*=?/i, '')).replace(/\s+WITH\s+/i, ' ')) }, {})]; }
    if (basla('LOGISTIC REGRESSION')) { const r = sonrasi('LOGISTIC REGRESSION').replace(/^VARIABLES\s*=?/i, ''), { bas, sub } = this.alt(r); const meth = []; st.split('/').forEach(x => { const m = x.trim().match(/^METHOD\s*=?\s*\w+\s+([\s\S]*)$/i); if (m) meth.push(m[1]); }); const w = bas.split(/\s+WITH\s+/i); if (w[1]) meth.push(w[1]); const all = L(meth.join(' ')), cats = sub.CATEGORICAL ? L(sub.CATEGORICAL) : []; return [this.cmd('logit', { dep: L(w[0]).slice(0, 1), covs: all.filter(x => !cats.includes(x)), cats }, {})]; }
    if (basla('REGRESSION')) { const blocks = [], dep = []; let method = 'enter'; st.split('/').forEach(x => { const m = x.trim().match(/^DEPENDENT\s*=?\s*([\s\S]*)$/i); if (m) dep.push(...L(m[1])); const k = x.trim().match(/^METHOD\s*=?\s*(ENTER|STEPWISE|FORWARD|BACKWARD|REMOVE)\s*([\s\S]*)$/i); if (k) { const mm = k[1].toLowerCase(); if (mm !== 'enter' && mm !== 'remove') method = mm; if (k[2].trim()) blocks.push(L(k[2])); } }); if (!dep.length || !blocks.length) throw new Error('REGRESSION için /DEPENDENT ve /METHOD gerekir.');
      const f = { dep: dep.slice(0, 1) }; if (method !== 'enter') f.b1 = [...new Set(blocks.flat())]; else blocks.slice(0, 3).forEach((b, i) => f['b' + (i + 1)] = b); return [this.cmd('linreg', f, method !== 'enter' ? { method } : {})]; }
    if (basla('NOMREG') || basla('PLUM')) { const aid = basla('NOMREG') ? 'mnlogit' : 'ordreg', { bas } = this.alt(sonrasi(basla('NOMREG') ? 'NOMREG' : 'PLUM')); const w = bas.split(/\s+WITH\s+/i), b = w[0].split(/\s+BY\s+/i); return [this.cmd(aid, { dep: L(b[0]).slice(0, 1), fac: b[1] ? L(b[1]) : [], cov: w[1] ? L(w[1]) : [] }, {})]; }
    if (basla('RELIABILITY')) { const { sub } = this.alt(sonrasi('RELIABILITY')); const o = {}; if (sub.ICC) { const m = sub.ICC.toUpperCase(); o.icc = true; o.iccM = /ONEWAY/.test(m) ? 'oneway' : /RANDOM/.test(m) ? 'random' : 'mixed'; o.iccT = /ABSOLUTE/.test(m) ? 'absolute' : 'consistency'; } return [this.cmd('reliab', { items: L(sub.VARIABLES) }, o)]; }
    if (basla('FACTOR')) { const { sub } = this.alt(sonrasi('FACTOR')); const o = {}; const ex = (sub.EXTRACTION || '').toUpperCase(), ro = (sub.ROTATION || '').toUpperCase(), cr = (sub.CRITERIA || '').toUpperCase(); if (/PAF|PA2|PA1/.test(ex)) o.method = 'paf'; if (/VARIMAX/.test(ro)) o.rot = 'varimax'; else if (/PROMAX/.test(ro)) o.rot = 'promax'; else if (/OBLIMIN/.test(ro)) o.rot = 'oblimin'; else if (/NOROTATE/.test(ro)) o.rot = 'none'; const nf = cr.match(/FACTORS\s*\(\s*(\d+)\s*\)/); if (nf) o.nfix = nf[1]; return [this.cmd('efa', { vars: L(sub.VARIABLES) }, o)]; }
    if (basla('NPAR TESTS')) { const { sub } = this.alt(sonrasi('NPAR TESTS'));
      const ikiGrup = (aid, s) => { const p = s.split(/\s+BY\s+/i), g = this.grp(p[1]); return this.cmd(aid, { vars: L(p[0]), g: [g.g] }, aid === 'kw' || aid === 'medtest' || aid === 'jt' ? {} : { g1: g.k[0] !== undefined ? g.k[0] : null, g2: g.k[1] !== undefined ? g.k[1] : null }); };
      const esli = (aid, s) => { const w = s.replace(/\(PAIRED\)/i, '').split(/\s+WITH\s+/i); const A = L(w[0]), B = w[1] ? L(w[1]) : A.slice(1); return this.cmd(aid, { a: w[1] ? A : A.slice(0, 1), b: B }, {}); };
      Object.entries(sub).forEach(([k, v]) => { const val = v.replace(/^\(([^)]*)\)\s*=?\s*/, ''), arg = (v.match(/^\(([^)]*)\)/) || [])[1];
        if (k === 'M-W') out.push(ikiGrup('mw', val)); else if (k === 'K-W') out.push(ikiGrup('kw', val)); else if (k === 'MEDIAN') out.push(ikiGrup('medtest', val)); else if (k === 'J-T') out.push(ikiGrup('jt', val)); else if (k === 'MOSES') out.push(ikiGrup('moses', val));
        else if (k === 'K-S' && /\sBY\s/i.test(val)) out.push(ikiGrup('ks2', val)); else if (k === 'K-S') out.push(this.cmd('ks1', { vars: L(val) }, {}));
        else if (k === 'WILCOXON') out.push(esli('wil', val)); else if (k === 'SIGN') out.push(esli('sign', val)); else if (k === 'MCNEMAR') { const w = val.replace(/\(PAIRED\)/i, '').split(/\s+WITH\s+/i); out.push(this.cmd('mcn', { a: L(w[0]).slice(0, 1), b: L(w[1] || '').slice(0, 1) }, {})); }
        else if (k === 'FRIEDMAN') out.push(this.cmd('fried', { vars: L(val) }, {})); else if (k === 'COCHRAN') out.push(this.cmd('cochq', { vars: L(val) }, {}));
        else if (k === 'CHISQUARE') out.push(this.cmd('gof', { x: L(val).slice(0, 1) }, {})); else if (k === 'BINOMIAL') out.push(this.cmd('binom', { x: L(val).slice(0, 1) }, arg ? { p0: arg } : {})); else if (k === 'RUNS') out.push(this.cmd('runs', { vars: L(val) }, {}));
        else if (!['MISSING', 'STATISTICS', 'METHOD', 'EXPECTED', 'CRITERIA', 'OPTIONS'].includes(k)) throw new Error('NPAR TESTS /' + k + ' desteklenmiyor.'); });
      return out; }
    if (basla('UNIANOVA')) { const { bas, sub } = this.alt(sonrasi('UNIANOVA')); const w = bas.split(/\s+WITH\s+/i), b = w[0].split(/\s+BY\s+/i); const o = {}; if (sub.POSTHOC) o.ph = /TUKEY/i.test(sub.POSTHOC) ? 'tukey' : 'bonferroni'; return [this.cmd('glmuni', { dep: L(b[0]).slice(0, 1), fac: b[1] ? L(b[1]) : [], cov: w[1] ? L(w[1]) : [] }, o)]; }
    if (basla('GLM')) { const { bas, sub } = this.alt(sonrasi('GLM')); const w = bas.split(/\s+WITH\s+/i), b = w[0].split(/\s+BY\s+/i), deps = L(b[0]);
      if (sub.WSFACTOR) { const parts = sub.WSFACTOR.replace(/\b(Polynomial|Simple|Repeated|Deviation|Difference|Helmert)\b/gi, '').trim().split(/\s+/); const fs = []; for (let i = 0; i + 1 < parts.length; i += 2) fs.push([parts[i], +parts[i + 1]]);
        if (fs.length >= 2) return [this.cmd('rm2', { ws: deps }, { an: fs[0][0], al: String(fs[0][1]), bn: fs[1][0] })]; return [this.cmd('rmanova', { ws: deps, bf: b[1] ? L(b[1]).slice(0, 1) : [] }, { fname: fs[0] ? fs[0][0] : 'zaman' })]; }
      if (deps.length > 1) return [this.cmd('manova', { deps, fac: b[1] ? L(b[1]) : [], cov: w[1] ? L(w[1]) : [] }, {})]; return [this.cmd('glmuni', { dep: deps, fac: b[1] ? L(b[1]) : [], cov: w[1] ? L(w[1]) : [] }, {})]; }
    if (basla('MEANS')) { const { bas, sub } = this.alt(sonrasi('MEANS')); const t = (sub.TABLES || bas.replace(/^TABLES\s*=?/i, '')).split(/\s+BY\s+/i); return [this.cmd('means', { dep: L(t[0]), ind: L(t[1] || '').slice(0, 1) }, {})]; }
    if (basla('KM')) { const { bas, sub } = this.alt(sonrasi('KM')); const b = bas.split(/\s+BY\s+/i), s = this.grp(sub.STATUS || ''); return [this.cmd('km', { time: L(b[0]).slice(0, 1), status: [s.g], g: b[1] ? L(b[1]).slice(0, 1) : [] }, { ev: s.k[0] || '1' })]; }
    if (basla('COXREG')) { const { bas, sub } = this.alt(sonrasi('COXREG')); const s = this.grp(sub.STATUS || ''); const m = (st.match(/\/METHOD\s*=?\s*\w+\s+([^/]*)/i) || [])[1] || ''; const cats = sub.CATEGORICAL ? L(sub.CATEGORICAL) : [], all = m ? L(m) : []; return [this.cmd('cox', { time: L(bas).slice(0, 1), status: [s.g], cov: all.filter(x => !cats.includes(x)), cat: cats }, { ev: s.k[0] || '1' })]; }
    if (basla('ROC')) { const { bas } = this.alt(sonrasi('ROC')); const b = bas.split(/\s+BY\s+/i), g = this.grp(b[1] || ''); return [this.cmd('roc', { test: L(b[0]), state: [g.g] }, { posv: g.k[0] || '1' })]; }
    if (basla('SURVIVAL')) { const { sub } = this.alt(sonrasi('SURVIVAL')); const t = (sub.TABLES || '').split(/\s+BY\s+/i), s = this.grp(sub.STATUS || ''), iv = (sub.INTERVALS || '').match(/THRU\s+([\d.]+)\s+BY\s+([\d.]+)/i); return [this.cmd('lifetab', { time: L(t[0]).slice(0, 1), status: [s.g], g: t[1] ? L(t[1]).slice(0, 1) : [] }, { ev: s.k[0] || '1', w: iv ? iv[2] : '', max: iv ? iv[1] : '' })]; }
    if (basla('QUICK CLUSTER')) { const { bas, sub } = this.alt(sonrasi('QUICK CLUSTER')); const k = ((sub.CRITERIA || '').match(/CLUSTER\s*\(\s*(\d+)/i) || [])[1]; return [this.cmd('kmeans', { vars: L(bas || sub.VARIABLES || '') }, k ? { k } : {})]; }
    if (basla('DISCRIMINANT')) { const { sub } = this.alt(sonrasi('DISCRIMINANT')); const g = this.grp(sub.GROUPS || ''); return [this.cmd('discrim', { grp: [g.g], vars: L(sub.VARIABLES) }, {})]; }
    if (basla('GRAPH')) { const { sub } = this.alt(sonrasi('GRAPH')); Object.entries(sub).forEach(([k, v]) => { const val = v.replace(/^\([^)]*\)\s*=?\s*/, '');
        if (k === 'HISTOGRAM') out.push(this.cmd('c_hist', { x: L(val).slice(0, 1) }, {})); else if (k === 'BAR') { const m = val.match(/^(?:COUNT|MEAN\(([^)]*)\))\s+BY\s+(\S+)/i); if (m) out.push(this.cmd('c_bar', { x: L(m[2]).slice(0, 1), y: m[1] ? L(m[1]).slice(0, 1) : [] }, {})); }
        else if (k === 'SCATTERPLOT') { const w = val.split(/\s+WITH\s+/i); out.push(this.cmd('c_scatter', { x: L(w[0]).slice(0, 1), y: L(w[1] || '').slice(0, 1) }, {})); } else if (k === 'PIE') { const m = val.match(/BY\s+(\S+)/i); if (m) out.push(this.cmd('c_pie', { x: L(m[1]).slice(0, 1) }, {})); } else if (k === 'ERRORBAR') { const m = val.match(/^(\S+)\s+BY\s+(\S+)/i); if (m) out.push(this.cmd('c_err', { x: L(m[2]).slice(0, 1), y: L(m[1]).slice(0, 1) }, {})); } });
      return out; }
    /* ---- veri komutları ---- */
    if (basla('COMPUTE')) return [`COMPUTE ${this.ifade(sonrasi('COMPUTE'))}.`];
    if (basla('SELECT IF')) { const e = this.ifade(sonrasi('SELECT IF').replace(/^\(([\s\S]*)\)$/, '$1')); return [`FILTER BY ${e}.`, { not: 'SELECT IF vakaları silmez; burada süzgeç olarak uygulandı (FILTER OFF ile geri alınır).' }]; }
    if (basla('USE ALL')) return ['FILTER OFF.'];
    if (basla('FILTER')) { const r = sonrasi('FILTER').replace(/^BY\s+/i, ''); if (/^OFF$/i.test(r)) return ['FILTER OFF.']; return [/^[\p{L}_][\p{L}\p{N}_.]*$/u.test(r) ? `FILTER BY ${this.liste(r)[0]} <> 0.` : `FILTER BY ${this.ifade(r)}.`]; }
    if (basla('SPLIT FILE')) { const r = sonrasi('SPLIT FILE').replace(/^(LAYERED|SEPARATE)\s+/i, ''); return [/^OFF$/i.test(r) ? 'SPLIT OFF.' : `SPLIT BY ${L(r.replace(/^BY\s+/i, ''))[0]}.`]; }
    if (basla('WEIGHT')) { const r = sonrasi('WEIGHT'); return [/^OFF$/i.test(r) ? 'WEIGHT OFF.' : `WEIGHT BY ${L(r.replace(/^BY\s+/i, ''))[0]}.`]; }
    if (basla('SORT CASES')) { const m = sonrasi('SORT CASES').replace(/^BY\s+/i, '').match(/^(\S+)\s*(?:\((A|D)\))?/i); return [`SORT ${L(m[1])[0]} ${m[2] && /D/i.test(m[2]) ? 'D' : 'A'}.`]; }
    if (basla('VARIABLE LABELS')) { const r = sonrasi('VARIABLE LABELS'); return [this.islem(() => { r.split('/').forEach(p => { const m = p.trim().match(/^(\S+)\s+(['"])([\s\S]*)\2$/); if (m) { const v = DS.get(L(m[1])[0]); if (v) v.v.label = m[3]; } }); }, 'VARIABLE LABELS')]; }
    if (basla('VALUE LABELS') || basla('ADD VALUE LABELS')) { const ekle = basla('ADD VALUE LABELS'), r = sonrasi(ekle ? 'ADD VALUE LABELS' : 'VALUE LABELS'); return [this.islem(() => { r.split('/').forEach(p => { const m = p.trim().match(/^([^'"]+?)\s+((?:[^'"\s]+\s+(['"])[^'"]*\3\s*)+)$/); if (!m) return; const vars = L(m[1].replace(/\s+TO\s+/gi, ' TO ')), pairs = [...m[2].matchAll(/([^'"\s]+)\s+(['"])([^'"]*)\2/g)]; vars.forEach(n => { const v = DS.get(n).v; if (!ekle) v.valueLabels = {}; pairs.forEach(q => { v.valueLabels[String(SPSS.kod(q[1]))] = q[3]; }); }); }); }, 'VALUE LABELS')]; }
    if (basla('MISSING VALUES')) { const r = sonrasi('MISSING VALUES'); return [this.islem(() => { [...r.matchAll(/([^()]+?)\s*\(([^)]*)\)/g)].forEach(m => { const vars = L(m[1].replace(/^\//, '')), a = m[2].trim(); vars.forEach(n => { const v = DS.get(n).v; if (!a) { v.missing = { values: [], range: null }; return; } const th = a.match(/^(LO|LOWEST|[-\d.]+)\s+THRU\s+(HI|HIGHEST|[-\d.]+)(?:\s*,?\s*([-\d.]+))?$/i); if (th) v.missing = { values: th[3] ? [+th[3]] : [], range: [/^LO/i.test(th[1]) ? -1e300 : +th[1], /^HI/i.test(th[2]) ? 1e300 : +th[2]] }; else v.missing = { values: a.split(/[\s,]+/).map(x => SPSS.kod(x)), range: null }; }); }); }, 'MISSING VALUES')]; }
    if (basla('VARIABLE LEVEL')) { const r = sonrasi('VARIABLE LEVEL'); return [this.islem(() => { [...r.matchAll(/([^()]+?)\s*\((SCALE|ORDINAL|NOMINAL)\)/gi)].forEach(m => L(m[1].replace(/^\//, '')).forEach(n => { const v = DS.get(n).v; v.measure = m[2].toLowerCase(); })); }, 'VARIABLE LEVEL')]; }
    if (basla('FORMATS')) { const r = sonrasi('FORMATS'); return [this.islem(() => { [...r.matchAll(/([^()]+?)\s*\(\s*[A-Z]+(\d+)(?:\.(\d+))?\s*\)/gi)].forEach(m => L(m[1].replace(/^\//, '')).forEach(n => { const v = DS.get(n).v; if (v.type === 'numeric') v.decimals = +(m[3] || 0); })); }, 'FORMATS')]; }
    if (basla('RENAME VARIABLES')) { const r = sonrasi('RENAME VARIABLES'); return [this.islem(() => { [...r.matchAll(/\(?\s*(\S+)\s*=\s*(\S+?)\s*\)?(?=\s|$)/g)].forEach(m => { const i = DS.idx(L(m[1])[0]); if (i >= 0) { const old = S.ds.vars[i].name; S.ds.vars[i].name = m[2]; S.outputs.forEach(o => Object.keys(o.sp.f).forEach(f => o.sp.f[f] = o.sp.f[f].map(x => x === old ? m[2] : x))); } }); }, 'RENAME VARIABLES')]; }
    if (basla('DELETE VARIABLES')) { const r = sonrasi('DELETE VARIABLES'); return [this.islem(() => { L(r).forEach(n => { const i = DS.idx(n); if (i >= 0) { S.ds.vars.splice(i, 1); S.ds.cols.splice(i, 1); } }); }, 'DELETE VARIABLES')]; }
    if (basla('RECODE')) { const r = sonrasi('RECODE'); return [this.islem(() => SPSS.recode(r), 'RECODE')]; }
    if (/^IF\s*\(/i.test(st)) { const m = st.match(/^IF\s*\(([\s\S]+)\)\s*([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*([\s\S]+)$/iu); if (!m) throw new Error('IF (koşul) değişken = ifade biçiminde olmalı.'); return [this.islem(() => SPSS.kosullu(m[2], this.ifade(m[1]), this.ifade(m[3])), 'IF')]; }
    throw new Error('Desteklenmeyen SPSS komutu: ' + st.split(/\s+/).slice(0, 2).join(' '));
  },
  recode(r) {
    const into = r.split(/\s+INTO\s+/i), hedef = into[1] ? into[1].trim().split(/\s+/) : null, body = into[0], kaynak = [], kurallar = [];
    const parts = body.split('/'); parts.forEach(p => { const m = p.trim().match(/^([^(]+)([\s\S]*)$/); if (!m) return; const vs = this.liste(m[1]); const ks = [...m[2].matchAll(/\(([^)]*)\)/g)].map(x => x[1]); vs.forEach(v => { kaynak.push(v); kurallar.push(ks); }); });
    kaynak.forEach((n, k) => { const it = DS.get(n), rules = kurallar[k].map(x => { const [old, nw] = x.split('='); return { old: old.trim(), nw: nw === undefined ? null : nw.trim() }; });
      const yeni = /^SYSMIS$/i, cv = s => yeni.test(s) ? null : /^COPY$/i.test(s) ? 'COPY' : SPSS.kod(s);
      const col = it.col.map(x => { const sys = x === null || x === undefined; for (const R of rules) { let hit = false; const t = R.old.trim();
        if (/^ELSE$/i.test(t)) hit = true; else if (/^SYSMIS$/i.test(t)) hit = sys; else if (/^MISSING$/i.test(t)) hit = sys || DS.isUserMiss(it.v, x); else if (/THRU/i.test(t)) { const [a, b] = t.split(/\s+THRU\s+/i); const lo = /^LO/i.test(a) ? -Infinity : +a, hi = /^HI/i.test(b) ? Infinity : +b; hit = !sys && typeof x === 'number' && x >= lo && x <= hi; } else hit = t.split(/[\s,]+/).some(v => !sys && SPSS.kod(v) === x);
        if (hit) { const n2 = cv(R.nw); return n2 === 'COPY' ? x : n2; } } return hedef ? null : x; });
      if (hedef && hedef[k]) { const ex = DS.get(hedef[k]); if (ex) S.ds.cols[ex.i] = col; else APP.addVar({ name: hedef[k], label: '', type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); } else S.ds.cols[it.i] = col; });
  },
  kosullu(ad, kosul, ifd) {
    const kc = compileExpr(kosul), ec = compileExpr(ifd), N = DS.N(), ex = DS.get(ad), col = ex ? S.ds.cols[ex.i].slice() : new Array(N).fill(null);
    for (let r = 0; r < N; r++) { const k = kc.f(r); if (isFinite(k) && k) { const v = ec.f(r); col[r] = isFinite(v) ? v : null; } }
    if (ex) S.ds.cols[ex.i] = col; else APP.addVar({ name: ad, label: '', type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col);
  },
  /* metni iç komut satırlarına çevir: SPSS deyimleri çalışma anında (önceki adımlar uygulanmışken) çözülür */
  cevir(text) {
    if (!FN.SYSMIS) { FN.SYSMIS = a => isNaN(a[0]) ? 1 : 0; FN.MISSING = a => isNaN(a[0]) ? 1 : 0; FN.VALUE = a => a[0]; }
    return this.deyimler(text).map(st => {
      const w = st.split(/\s+/)[0];
      if (AN[w.toLowerCase()] && /=\(/.test(st)) return st + '.';                    /* zaten Acadex biçiminde */
      if (/^(SPLIT\s+(BY|OFF)|WEIGHT\s+OFF|SORT\s+(?!CASES)\S+(\s+[AD])?$)/i.test(st)) return st + '.';
      const id = 'k' + (++this.say); this.bekleyen[id] = { st }; return `SPSSDO ${id}.`;
    }).join('\n');
  },
  /* runScript içinden: bir SPSSDO kaydını çalıştır; üretilen iç satırları ve notları döndürür */
  yurut(id) {
    const k = this.bekleyen[id]; if (!k) throw new Error('Komut kaydı bulunamadı.'); delete this.bekleyen[id];
    if (k.fn) { DS.withAll(k.fn); DS._cache.clear(); logCmd(`* ${k.ad} uygulandı.`); return { satir: [], not: [] }; }
    const r = DS.withAll(() => this.tek(k.st)); if (r && r.atla) return { atla: true, ad: k.st.split(/\s+/).slice(0, 2).join(' ') };
    return { satir: r.filter(x => typeof x === 'string'), not: r.filter(x => typeof x !== 'string').map(x => x.not), ad: k.st.split(/\s+/).slice(0, 2).join(' ') };
  }
};

/* ---------- çıktı düzenleme ---------- */
const PALETLER = { varsayilan: null, mavi: ['#08306b', '#2171b5', '#6baed6', '#9ecae1', '#c6dbef', '#4292c6', '#084594', '#deebf7'], gri: ['#111111', '#555555', '#888888', '#aaaaaa', '#cccccc', '#333333', '#777777', '#999999'], canli: ['#e63946', '#2a9d8f', '#f4a261', '#264653', '#e9c46a', '#8338ec', '#06d6a0', '#ef476f'], okabe: ['#0072B2', '#E69F00', '#009E73', '#D55E00', '#CC79A7', '#56B4E9', '#F0E442', '#000000'] };
const EK = {
  dz(o, k) { o.dz = o.dz || {}; return (o.dz[k] = o.dz[k] || {}); },
  /* blok kopyası: kullanıcı düzenlemeleri uygulanmış */
  duzen(o, b, k) {
    const d = o.dz && o.dz[k]; if (!d) return b; const c = Object.assign({}, b);
    if (d.gizli) c.gizli = true; if (d.bas) c.title = d.bas;
    if (b.t === 'table') { if (d.cev) { const t = EK.cevir(c); if (t) Object.assign(c, t); } if (d.ond !== undefined && d.ond !== null) { const f = x => typeof x === 'string' && /^-?\d+\.\d+$/.test(x) ? Number(x).toFixed(d.ond) : typeof x === 'number' && !Number.isInteger(x) ? x.toFixed(d.ond) : x; const fc = cl => cl && typeof cl === 'object' ? Object.assign({}, cl, { v: f(cl.v) }) : f(cl); c.rows = c.rows.map(r => r.map(fc)); } }
    if (b.t === 'chart') { c.svg = EK.svgDuzen(b.svg, d); if (d.boy) c.boy = d.boy; }
    return c;
  },
  cevirilebilir(b) { return b.head && b.head.length === 1 && !b.head[0].some(x => x && typeof x === 'object' && x.cs > 1) && b.rows.every(r => r.length === b.head[0].length); },
  cevir(b) { if (!EK.cevirilebilir(b)) return null; const M = [b.head[0], ...b.rows], R = M[0].map((_, j) => M.map(r => r[j])); const v = x => x && typeof x === 'object' ? x.v : x; return { head: [R[0].map(x => ({ v: v(x) }))], rows: R.slice(1).map(r => r.map((x, i) => i === 0 ? cell(v(x), 'rh') : (x && typeof x === 'object' ? { v: x.v, cls: x.cls === 'rh' || x.cls === 'rh2' ? '' : x.cls } : x))), rh: 1, sep: [] }; },
  ondalik(b) { let m = 0; b.rows.forEach(r => r.forEach(x => { const s = String(x && typeof x === 'object' ? x.v : x); const q = s.match(/^-?\d+\.(\d+)$/); if (q) m = Math.max(m, q[1].length); })); return m || 3; },
  svgDuzen(svg, d) {
    if (!d || (!d.pal && !d.font && d.izgara !== false && !d.xt && !d.yt)) return svg;
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'), root = doc.documentElement; if (root.nodeName !== 'svg') return svg;
    const cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue('--acc').trim().toLowerCase(), line = cs.getPropertyValue('--line').trim().toLowerCase();
    const seri = ['#0e7490', '#be185d', '#4d7c0f', '#b45309', '#6d28d9', '#c2410c', '#047857', '#9d174d', '#4de8ff', '#ff5ca8', '#b6ff5c', '#ffc24d', '#a78bfa', '#fb923c', '#34d399', '#f472b6'];
    const P = PALETLER[d.pal]; if (P) root.querySelectorAll('[fill],[stroke]').forEach(el => ['fill', 'stroke'].forEach(a => { const v = (el.getAttribute(a) || '').toLowerCase(); let i = seri.indexOf(v); if (i >= 8) i -= 8; if (v && v === acc) i = 0; if (i >= 0) el.setAttribute(a, P[i % P.length]); }));
    if (d.font) root.querySelectorAll('[font-size]').forEach(el => el.setAttribute('font-size', (parseFloat(el.getAttribute('font-size')) * d.font).toFixed(1))), root.setAttribute('font-size', (11 * d.font).toFixed(1));
    if (d.izgara === false) root.querySelectorAll('line').forEach(el => { if ((el.getAttribute('stroke') || '').toLowerCase() === line && el.getAttribute('y1') === el.getAttribute('y2')) el.remove(); });
    const ax = [...root.querySelectorAll('text[font-weight="600"]')]; if (d.xt && ax[0]) ax[0].textContent = d.xt; if (d.yt && ax[1]) ax[1].textContent = d.yt;
    return new XMLSerializer().serializeToString(root);
  },
  /* tablo ve grafik araç çubukları */
  tabloAraclari(o, b, k) { const d = (o.dz && o.dz[k]) || {}; return `<span class="pv-ar" data-pvk="${k}"><button data-pv="cev" title="Satır ↔ sütun çevir" ${EK.cevirilebilir(b) ? '' : 'disabled'} class="${d.cev ? 'on' : ''}">⇄</button><button data-pv="ond-" title="Ondalık azalt">.0−</button><button data-pv="ond+" title="Ondalık artır">.0+</button><button data-pv="bas" title="Başlığı düzenle">✎</button><button data-pv="gizle" title="Gizle (çıktı ağacından geri açılır)">◌</button>${o.dz && o.dz[k] && Object.keys(o.dz[k]).length ? '<button data-pv="sifir" title="Özgün hâline döndür">↺</button>' : ''}</span>`; },
  grafikAraclari(k) { return `<span class="pv-ar" data-pvk="${k}"><button data-pv="grafik" title="Grafiği düzenle">✎ Düzenle</button><button data-pv="gizle" title="Gizle">◌</button></span>`; },
  bagla(o, el) {
    el.querySelectorAll('[data-pv]').forEach(btn => btn.onclick = e => { e.stopPropagation(); const k = +btn.closest('[data-pvk]').dataset.pvk, a = btn.dataset.pv, d = EK.dz(o, k), b = o.blocks[k];
      if (a === 'cev') d.cev = !d.cev; else if (a === 'ond+' || a === 'ond-') { const cur = d.ond ?? EK.ondalik(b); d.ond = Math.max(0, Math.min(6, cur + (a === 'ond+' ? 1 : -1))); }
      else if (a === 'gizle') d.gizli = true; else if (a === 'sifir') delete o.dz[k];
      else if (a === 'bas') { const t = btn.closest('.blk-wrap').querySelector('.blk-title'); t.contentEditable = 'true'; t.focus(); const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); t.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); t.blur(); } }; t.onblur = () => { d.bas = t.textContent.trim() || undefined; persist(); paintCard(o); EK.agac(); }; return; }
      else if (a === 'grafik') return EK.grafikDlg(o, k);
      persist(); paintCard(o); EK.agac(); });
  },
  grafikDlg(o, k) {
    const d = EK.dz(o, k), b = o.blocks[k], doc = new DOMParser().parseFromString(b.svg, 'image/svg+xml'), ax = [...doc.querySelectorAll('text[font-weight="600"]')].map(x => x.textContent);
    const s = dialog('Grafiği düzenle', `<label class="f">Başlık<input type="text" id="gb" value="${esc(d.bas || b.title || '')}"></label><div class="row2"><label class="f">X ekseni adı<input type="text" id="gx" value="${esc(d.xt || ax[0] || '')}"></label><label class="f">Y ekseni adı<input type="text" id="gy" value="${esc(d.yt || ax[1] || '')}"></label></div>
      <div class="row2"><label class="f">Renk paleti<select id="gp">${[['varsayilan', 'Acadex (varsayılan)'], ['mavi', 'Mavi tonları'], ['gri', 'Gri (siyah-beyaz baskı)'], ['canli', 'Canlı'], ['okabe', 'Renk körü dostu (Okabe-Ito)']].map(([v, l]) => `<option value="${v}" ${(d.pal || 'varsayilan') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Boyut<select id="gs">${[[100, 'Tam genişlik'], [80, '%80'], [65, '%65'], [50, '%50']].map(([v, l]) => `<option value="${v}" ${(d.boy || 100) == v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="row2"><label class="f">Yazı boyutu<select id="gf">${[[1, 'Normal'], [1.2, 'Büyük'], [1.4, 'Çok büyük'], [.9, 'Küçük']].map(([v, l]) => `<option value="${v}" ${(d.font || 1) == v ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="chk" style="align-self:end"><input type="checkbox" id="gi" ${d.izgara === false ? '' : 'checked'}>Yatay kılavuz çizgileri</label></div>
      <div class="help">Düzenlemeler bu çıktıya kaydedilir; Word ve PNG dışa aktarımı da düzenlenmiş grafiği kullanır.</div>`, s => {
      const bs = $('#gb', s).value.trim(), xt = $('#gx', s).value.trim(), yt = $('#gy', s).value.trim();
      Object.assign(d, { bas: bs && bs !== b.title ? bs : undefined, xt: xt && xt !== ax[0] ? xt : undefined, yt: yt && yt !== ax[1] ? yt : undefined, pal: $('#gp', s).value === 'varsayilan' ? undefined : $('#gp', s).value, boy: +$('#gs', s).value === 100 ? undefined : +$('#gs', s).value, font: +$('#gf', s).value === 1 ? undefined : +$('#gf', s).value, izgara: $('#gi', s).checked ? undefined : false });
      Object.keys(d).forEach(x => d[x] === undefined && delete d[x]); persist(); setTimeout(() => { paintCard(o); EK.agac(); }, 0);
    }, 'Uygula');
  },
  /* çıktı ağacı */
  agac() {
    const nav = $('.otree'); if (!nav) return;
    nav.innerHTML = `<div class="ot-h">Çıktı ağacı <span>${S.outputs.length}</span></div>` + S.outputs.map((o, i) => { const def = AN[o.aid]; return `<div class="ot-o ${S.active === o.id ? 'on' : ''}"><button class="ot-a" data-ot="${o.id}">${i + 1}. ${esc(DIL.cevir(def.title, true))}</button><div class="ot-b">${(o.blocks || []).map((b, k) => { const c = EK.duzen(o, b, k); if (!['table', 'chart', 'apa'].includes(b.t)) return ''; const ad = b.t === 'apa' ? 'APA metni' : c.title || (b.t === 'chart' ? 'Grafik' : 'Tablo'); return `<div class="ot-k ${c.gizli ? 'gizli' : ''}"><button data-ot="${o.id}" data-otk="${k}" title="${esc(ad)}">${b.t === 'table' ? '▦' : b.t === 'chart' ? '∿' : '¶'} ${esc(ad)}</button><button class="ot-g" data-otg="${o.id}:${k}" title="${c.gizli ? 'Göster' : 'Gizle'}">${c.gizli ? '◌' : '●'}</button></div>`; }).join('')}</div></div>`; }).join('');
    nav.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { const card = $(`.card[data-id="${b.dataset.ot}"]`); if (!card) return; const k = b.dataset.otk; const t = k !== undefined ? card.querySelector(`[data-blk="${k}"]`) : card; (t || card).scrollIntoView({ behavior: 'smooth', block: 'start' }); if (t) { t.classList.add('vurgu'); setTimeout(() => t.classList.remove('vurgu'), 1200); } });
    nav.querySelectorAll('[data-otg]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.otg.split(':'), o = S.outputs.find(x => x.id === id); if (!o) return; const d = EK.dz(o, +k); d.gizli = !d.gizli; if (!d.gizli) delete d.gizli; persist(); paintCard(o); EK.agac(); });
  },
  /* değişken listesi süzgeci (analiz çekmecesi) */
  vfiltre: 'all',
  vUygun(v) { const f = EK.vfiltre, set = S.ds.useSet && S.ds.sets && S.ds.sets[S.ds.useSet]; if (set && !set.includes(v.name)) return false; return f === 'all' || (f === 'string' ? v.type === 'string' : v.type !== 'string' && v.measure === f); },
  vCipler() { return `<div class="vfil">${[['all', 'Tümü'], ['scale', 'Ölçek'], ['ordinal', 'Sıralı'], ['nominal', 'Nominal'], ['string', 'Metin']].map(([k, l]) => `<button data-vf="${k}" class="${EK.vfiltre === k ? 'on' : ''}">${l}</button>`).join('')}</div>`; },
  /* ---------- tarih ---------- */
  GUN: 864e5,
  tarihYaz(x) { if (typeof x !== 'number' || !isFinite(x)) return ''; const d = new Date(Math.round(x) * EK.GUN); return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`; },
  tarihOku(s) { s = String(s).trim(); let m; if ((m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/))) return Date.UTC(+m[3], +m[2] - 1, +m[1]) / EK.GUN; if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / EK.GUN; return null; },
  tarihCevir(i) { const v = S.ds.vars[i], col = S.ds.cols[i]; let bos = 0; const nc = col.map(x => { if (x === null || x === undefined || x === '') return null; if (typeof x === 'number') return x > 20000 && x < 80000 && v.fmt !== 'tarih' ? x - 25569 : x; const t = EK.tarihOku(x); if (t === null) bos++; return t; }); return { nc, bos }; }
};

/* ---------- veri araçları (menü diyalogları) ---------- */
function dlgTarih() {
  const s = dialog('Tarih ve saat sihirbazı', `<div class="help">Tarihler gün sayısı olarak saklanır ve gg.aa.yyyy biçiminde gösterilir. Değişkenler görünümünde türü "Tarih" seçerek de dönüştürebilirsiniz.</div>
    <label class="f">İşlem<select id="ti"><option value="cevir">Metin / Excel sayısından tarih değişkeni oluştur</option><option value="fark">İki tarih arasındaki farkı hesapla</option><option value="parca">Tarihten parça çıkar (yıl, ay, gün, haftanın günü)</option></select></label>
    <div class="row2"><label class="f">Kaynak (tarih 1)<select id="t1">${S.ds.vars.map(v => `<option>${esc(v.name)}</option>`).join('')}</select></label><label class="f">Tarih 2 (fark için)<select id="t2">${S.ds.vars.map(v => `<option>${esc(v.name)}</option>`).join('')}</select></label></div>
    <div class="row2"><label class="f">Birim / parça<select id="tb"><option value="gun">Gün</option><option value="hafta">Hafta</option><option value="ay">Ay (tam)</option><option value="yil">Yıl (tam)</option><option value="yilp">Yıl (parça: yıl)</option><option value="ayp">Ay (parça: 1–12)</option><option value="gunp">Gün (parça: 1–31)</option><option value="hg">Haftanın günü (1=Pazartesi)</option></select></label><label class="f">Yeni değişken adı<input type="text" id="tn" placeholder="ör. yas_gun"></label></div>`, s => {
    const op = $('#ti', s).value, A = DS.get($('#t1', s).value), nm = $('#tn', s).value.trim() || uniqueName(op === 'cevir' ? 'TARIH' : 'TFARK'); if (DS.get(nm)) return 'Bu adda bir değişken var.';
    const N = DS.N(), a = A.v.fmt === 'tarih' ? A.col : EK.tarihCevir(A.i).nc;
    if (op === 'cevir') { APP.addVar({ name: nm, label: 'Tarih: ' + DS.title(A.v), type: 'numeric', fmt: 'tarih', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, a.slice()); logCmd(`* ${nm} tarih değişkeni ${A.v.name}'den oluşturuldu.`); return; }
    const B = DS.get($('#t2', s).value), b = B.v.fmt === 'tarih' ? B.col : EK.tarihCevir(B.i).nc, u = $('#tb', s).value, col = new Array(N).fill(null);
    const ay = (x, y) => { const p = new Date(x * EK.GUN), q = new Date(y * EK.GUN); let m = (q.getUTCFullYear() - p.getUTCFullYear()) * 12 + q.getUTCMonth() - p.getUTCMonth(); if (q.getUTCDate() < p.getUTCDate()) m--; return m; };
    for (let r = 0; r < N; r++) { const x = a[r], y = b[r]; if (typeof x !== 'number') continue; const d = new Date(x * EK.GUN);
      if (op === 'parca') col[r] = u === 'yilp' ? d.getUTCFullYear() : u === 'ayp' ? d.getUTCMonth() + 1 : u === 'gunp' ? d.getUTCDate() : u === 'hg' ? (d.getUTCDay() + 6) % 7 + 1 : null;
      else if (typeof y === 'number') col[r] = u === 'gun' ? y - x : u === 'hafta' ? Math.floor((y - x) / 7) : u === 'ay' ? ay(x, y) : u === 'yil' ? Math.floor(ay(x, y) / 12) : null; }
    if (op === 'parca' && !['yilp', 'ayp', 'gunp', 'hg'].includes(u)) return 'Parça için yıl/ay/gün/haftanın günü seçin.';
    if (op === 'fark' && !['gun', 'hafta', 'ay', 'yil'].includes(u)) return 'Fark için gün/hafta/ay/yıl seçin.';
    APP.addVar({ name: nm, label: op === 'fark' ? `${DS.title(B.v)} − ${DS.title(A.v)} (${u})` : `${DS.title(A.v)} (${u})`, type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); logCmd(`* ${nm} tarih sihirbazıyla oluşturuldu.`);
  }, 'Oluştur', true);
}
function dlgZamanSerisi() {
  const s = dialog('Zaman serisi oluştur (gecikme / öncül / fark)', `<div class="help">Vaka sırası zaman sırası kabul edilir. İlk/son k vaka eksik kalır.</div>
    <div class="row2"><label class="f">Değişken<select id="zv">${S.ds.vars.filter(v => v.type === 'numeric').map(v => `<option>${esc(v.name)}</option>`).join('')}</select></label><label class="f">İşlev<select id="zf"><option value="lag">Gecikme (LAG)</option><option value="lead">Öncül (LEAD)</option><option value="dif">Fark (DIFF)</option><option value="sdif">Mevsimsel fark (SDIFF)</option><option value="csum">Birikimli toplam (CSUM)</option></select></label></div>
    <div class="row2"><label class="f">Sıra / dönem (k)<input type="text" id="zk" value="1"></label><label class="f">Yeni değişken adı<input type="text" id="zn" placeholder="boş = otomatik"></label></div>`, s => {
    const V = DS.get($('#zv', s).value), f = $('#zf', s).value, k = Math.max(1, parseInt($('#zk', s).value) || 1), nm = $('#zn', s).value.trim() || uniqueName(V.v.name + '_' + f + k); if (DS.get(nm)) return 'Bu adda bir değişken var.';
    const c = V.col.map(x => typeof x === 'number' && !DS.isMiss(V.v, x) ? x : null), N = c.length, col = new Array(N).fill(null); let acc = 0;
    for (let r = 0; r < N; r++) { if (f === 'lag') col[r] = r >= k ? c[r - k] : null; else if (f === 'lead') col[r] = r + k < N ? c[r + k] : null; else if (f === 'dif' || f === 'sdif') col[r] = r >= k && c[r] !== null && c[r - k] !== null ? +(c[r] - c[r - k]).toFixed(10) : null; else { if (c[r] !== null) acc += c[r]; col[r] = c[r] === null ? null : acc; } }
    APP.addVar({ name: nm, label: `${f.toUpperCase()}(${V.v.name}, ${k})`, type: 'numeric', decimals: V.v.decimals, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); logCmd(`* CREATE ${nm} = ${f.toUpperCase()}(${V.v.name}, ${k}).`);
  }, 'Oluştur');
}
function dlgYinelenen() {
  const s = dialog('Yinelenen vakaları bul', `<div class="help">Seçilen anahtar değişkenlerde aynı değerlere sahip vakalar yinelenen sayılır. Her grubun birincil vakası 1, diğerleri 0 olarak işaretlenir.</div>
    <div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute)">Eşleşme anahtarı</div>${varChecklist(() => true)}
    <div class="row2"><label class="f">Birincil vaka<select id="yb"><option value="son">Her grubun son vakası</option><option value="ilk">Her grubun ilk vakası</option></select></label><label class="chk" style="align-self:end"><input type="checkbox" id="yf">Yinelenenleri süz (yalnız birincil vakalar)</label></div>`, s => {
    const keys = checked(s); if (!keys.length) return 'En az bir anahtar değişken seçin.'; const its = keys.map(DS.get), N = DS.N(), grp = new Map();
    for (let r = 0; r < N; r++) { const k = JSON.stringify(its.map(it => it.col[r] ?? null)); if (!grp.has(k)) grp.set(k, []); grp.get(k).push(r); }
    const bir = new Array(N).fill(0), say = new Array(N).fill(1), son = $('#yb', s).value === 'son'; let dup = 0;
    grp.forEach(rs => { bir[son ? rs[rs.length - 1] : rs[0]] = 1; rs.forEach((r, i) => say[r] = i + 1); dup += rs.length - 1; });
    APP.addVar({ name: uniqueName('BIRINCIL'), label: 'Birincil vaka göstergesi', type: 'numeric', decimals: 0, measure: 'nominal', valueLabels: { 0: 'Yinelenen', 1: 'Birincil' }, missing: { values: [], range: null } }, bir);
    APP.addVar({ name: uniqueName('YINELEME_SIRA'), label: 'Eşleşen vakalar içindeki sıra', type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, say);
    if ($('#yf', s).checked) S.ds.filter = { type: 'mask', mask: bir.map(Boolean), expr: 'birincil vakalar' }; logCmd(`* Yinelenen vakalar (${keys.join(' ')}): ${dup} yineleme.`); APP.toast(`${dup} yinelenen vaka bulundu; ${grp.size} benzersiz grup.`, 4000);
  }, 'Bul', true);
}
function dlgRastgele() {
  const s = dialog('Rastgele vaka örneklemi seç', `<div class="help">Seçilmeyen vakalar süzülür (silinmez); Veri → Vakaları seç ile geri açılır. Tohum sabit olduğundan aynı seçim tekrar üretilebilir.</div>
    <label class="chk"><input type="radio" name="rt" value="yuzde" checked>Yaklaşık yüzde: <input type="text" id="ry" value="50" style="width:70px"> %</label>
    <label class="chk"><input type="radio" name="rt" value="tam">Tam olarak <input type="text" id="rn" value="100" style="width:70px"> vaka, ilk <input type="text" id="rf" value="${DS.N()}" style="width:80px"> vakadan</label>
    <label class="f">Rastgele tohum<input type="text" id="rs" value="2000000"></label>`, s => {
    const N = DS.N(), r = ST.rng(parseInt($('#rs', s).value) || 2000000), mask = new Array(N).fill(false), tip = $('input[name=rt]:checked', s).value;
    if (tip === 'yuzde') { const p = Math.max(0, Math.min(100, parseFloat($('#ry', s).value) || 0)) / 100; for (let i = 0; i < N; i++) mask[i] = r() < p; }
    else { const F = Math.min(N, parseInt($('#rf', s).value) || N), n = Math.min(F, parseInt($('#rn', s).value) || 0), idx = [...Array(F).keys()]; for (let i = F - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } idx.slice(0, n).forEach(i => mask[i] = true); }
    S.ds.filter = { type: 'mask', mask, expr: 'rastgele örneklem' }; logCmd(`* Rastgele örneklem: ${mask.filter(Boolean).length}/${N} vaka.`); APP.toast(`${mask.filter(Boolean).length} vaka seçildi.`);
  }, 'Seç');
}
function dlgKumeler() {
  const sets = S.ds.sets || {}, ad = Object.keys(sets);
  const s = dialog('Değişken kümeleri', `<div class="help">Küme etkinken analiz çekmecesindeki değişken listesi ve Değişkenler görünümü yalnız kümedeki değişkenleri gösterir. Büyük veri setlerinde (yüzlerce madde) işinizi kolaylaştırır.</div>
    <div class="row2"><label class="f">Küme adı<input type="text" id="ka" placeholder="ör. memnuniyet_olcegi"></label><label class="f">Etkin küme<select id="ke"><option value="">Tüm değişkenler</option>${ad.map(a => `<option ${S.ds.useSet === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label></div>
    <div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute)">Kümeye girecek değişkenler (ad yazıp seçin; boş bırakırsanız yalnız etkin küme değişir)</div>${varChecklist(() => true)}
    ${ad.length ? `<div class="help">Tanımlı kümeler: ${ad.map(a => `<b>${esc(a)}</b> (${sets[a].length})`).join(', ')}</div>` : ''}`, s => {
    const n = $('#ka', s).value.trim(), ch = checked(s); S.ds.sets = S.ds.sets || {};
    if (n) { if (!ch.length) { delete S.ds.sets[n]; if (S.ds.useSet === n) S.ds.useSet = null; } else S.ds.sets[n] = ch; }
    const e = $('#ke', s).value; S.ds.useSet = n && ch.length ? n : e || null; changed(); APP.toast(S.ds.useSet ? `"${esc(S.ds.useSet)}" kümesi etkin.` : 'Tüm değişkenler gösteriliyor.');
  }, 'Kaydet', true);
}

/* Ctrl+Z / Ctrl+Y: metin kutusu dışında veri işlemini geri al / yinele */
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || !S.ds) return; const t = e.target, yazi = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); if (yazi) return;
  const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); GERI.geri(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); GERI.yinele(); }
});

/* ===== Faz 10: SPSS söz dizimi genişletmeleri =====
   Blok komutları çeviri öncesi açılır: DO IF / ELSE IF / ELSE / END IF (içinde COMPUTE ve IF), LOOP #i = a TO b [BY c] / END LOOP,
   DO REPEAT a = … / b = … / END REPEAT, VECTOR (var olan değişken listesi ya da v(n) yeni değişkenler).
   Yeni tekil komutlar: NUMERIC, STRING, COUNT, AGGREGATE (MODE=ADDVARIABLES ya da etkin veriyi değiştir), VARSTOCASES, CASESTOVARS.
   MATCH FILES / ADD FILES tarayıcıda dosya yolu açamadığı için menüye yönlendirilir. */
Object.assign(SPSS, {
  vek: {},
  hata: m => 'ACXHATA ' + m,
  sayiIfade(e) { const t = String(e).replace(/\s+/g, ''); if (!/^[\d+\-*/().]+$/.test(t)) return NaN; try { return Function('"use strict";return (' + t + ')')(); } catch { return NaN; } },
  vekCoz(st) { return st.replace(/([\p{L}_][\p{L}\p{N}_.]*)\s*\(\s*([^()]+?)\s*\)/gu, (m, ad, ix) => { const v = this.vek[ad.toLowerCase()]; if (!v) return m; const k = this.sayiIfade(ix); if (!(k >= 1 && k <= v.length)) throw new Error(`VECTOR ${ad}: geçersiz indeks ${ix}`); return v[k - 1]; }); },
  vektorTanim(govde) { const ekle = []; govde.split('/').map(x => x.trim()).filter(Boolean).forEach(p => {
      let m = p.match(/^([\p{L}_][\p{L}\p{N}_.]*)\s*\(\s*(\d+)\s*(?:,\s*([A-Z]\d+(?:\.\d+)?))?\s*\)$/iu); if (m) { const ad = m[1], n = +m[2], adlar = Array.from({ length: n }, (_, i) => ad + (i + 1)); this.vek[ad.toLowerCase()] = adlar; const yok = adlar.filter(x => !DS.get(x)); if (yok.length) ekle.push(`NUMERIC ${yok.join(' ')}`); return; }
      m = p.match(/^([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*([\s\S]+)$/u); if (!m) throw new Error('VECTOR biçimi: VECTOR v = a TO e  ya da  VECTOR v(5)');
      let adlar; try { adlar = this.liste(m[2]); } catch (e) { const t = m[2].match(/^([\p{L}_][\p{L}_.]*?)(\d+)\s+TO\s+\1(\d+)$/iu); if (!t) throw e; adlar = []; for (let i = +t[2]; i <= +t[3]; i++) adlar.push(t[1] + i); }
      this.vek[m[1].toLowerCase()] = adlar; }); return ekle; },
  /* bloklu deyim listesini düz listeye aç */
  genislet(L) {
    const out = [], esle = (st, re) => re.test(st);
    const topla = (i, acRe, kapRe) => { let d = 0; const body = []; for (; i < L.length; i++) { const st = L[i]; if (esle(st, acRe)) d++; if (esle(st, kapRe)) { if (!d) return { body, i }; d--; } body.push(st); } throw new Error('Kapanmamış blok: ' + kapRe.source.replace(/\\s\+|\^|\\b/g, ' ').trim()); };
    const isle = (st, kos) => { st = this.vekCoz(st); if (!kos) return st; let m;
      if ((m = st.match(/^COMPUTE\s+([\s\S]+?)\s*=\s*([\s\S]+)$/i))) return `IF (${kos}) ${m[1]} = ${m[2]}`;
      if ((m = st.match(/^IF\s*\(([\s\S]+)\)\s*([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*([\s\S]+)$/iu))) return `IF ((${kos}) AND (${m[1]})) ${m[2]} = ${m[3]}`;
      return this.hata('DO IF bloğunda yalnız COMPUTE ve IF desteklenir: ' + st.split(/\s+/).slice(0, 2).join(' ')); };
    const ac = (liste, kos) => { const L0 = L; L = liste; const sonuc = []; for (let i = 0; i < L.length; i++) { const st = L[i];
        if (/^VECTOR\b/i.test(st)) { sonuc.push(...this.vektorTanim(st.replace(/^VECTOR\s+/i, ''))); continue; }
        if (/^LOOP\b/i.test(st)) { const m = st.match(/^LOOP\s+(#[\p{L}\p{N}_]+)\s*=\s*(\S+)\s+TO\s+(\S+)(?:\s+BY\s+(\S+))?\s*$/iu); const b = topla(i + 1, /^LOOP\b/i, /^END\s+LOOP\b/i); i = b.i; if (!m) { sonuc.push(this.hata('LOOP biçimi: LOOP #i = 1 TO 5')); continue; }
          const a = this.sayiIfade(m[2]), z = this.sayiIfade(m[3]), by = m[4] ? this.sayiIfade(m[4]) : 1; if (![a, z, by].every(isFinite) || !by || Math.abs((z - a) / by) > 10000) { sonuc.push(this.hata('LOOP sınırları sayı olmalı (en çok 10 000 adım)')); continue; }
          for (let k = a; by > 0 ? k <= z : k >= z; k += by) sonuc.push(...ac(b.body.map(x => x.replace(new RegExp(m[1].replace('#', '#') + '(?![\\p{L}\\p{N}_])', 'giu'), String(k))), kos)); continue; }
        if (/^DO\s+REPEAT\b/i.test(st)) { const b = topla(i + 1, /^DO\s+REPEAT\b/i, /^END\s+REPEAT\b/i); i = b.i; const tan = st.replace(/^DO\s+REPEAT\s+/i, '').split('/').map(x => x.trim()).filter(Boolean).map(p => { const m = p.match(/^([\p{L}_#][\p{L}\p{N}_.]*)\s*=\s*([\s\S]+)$/u); if (!m) throw new Error('DO REPEAT biçimi: DO REPEAT x = a b c / y = 1 2 3');
            const ham = m[2].trim(), sayi = ham.match(/^(-?\d+)\s+TO\s+(-?\d+)$/i); let deg; if (sayi) { deg = []; for (let k = +sayi[1]; k <= +sayi[2]; k++) deg.push(String(k)); } else if (/^[\d\s.-]+$/.test(ham)) deg = ham.split(/\s+/); else { try { deg = this.liste(ham); } catch { deg = ham.split(/[\s,]+/).filter(x => !/^TO$/i.test(x)); } } return { ad: m[1], deg }; });
          const n = tan[0].deg.length; if (tan.some(t => t.deg.length !== n)) { sonuc.push(this.hata('DO REPEAT listelerinin uzunlukları eşit olmalı')); continue; }
          for (let k = 0; k < n; k++) sonuc.push(...ac(b.body.map(x => tan.reduce((s, t) => s.replace(new RegExp('(?<![\\p{L}\\p{N}_.])' + t.ad.replace(/[.#]/g, '\\$&') + '(?![\\p{L}\\p{N}_.])', 'giu'), t.deg[k]), x)), kos)); continue; }
        if (/^DO\s+IF\b/i.test(st)) { const dallar = [{ kos: st.replace(/^DO\s+IF\s*/i, ''), body: [] }]; let d = 0, j = i + 1;
          for (; j < L.length; j++) { const s2 = L[j]; if (/^DO\s+IF\b/i.test(s2)) d++; if (/^END\s+IF\b/i.test(s2)) { if (!d) break; d--; }
            if (!d && /^ELSE\s+IF\b/i.test(s2)) { dallar.push({ kos: s2.replace(/^ELSE\s+IF\s*/i, ''), body: [] }); continue; } if (!d && /^ELSE$/i.test(s2)) { dallar.push({ kos: null, body: [] }); continue; } dallar[dallar.length - 1].body.push(s2); }
          if (j >= L.length) throw new Error('DO IF bloğu END IF ile kapanmamış'); i = j; const onceki = [];
          dallar.forEach(dl => { const parca = [...onceki.map(c => `NOT (${c})`), ...(dl.kos !== null ? [`(${dl.kos})`] : [])], k2 = [kos ? `(${kos})` : '', ...parca].filter(Boolean).join(' AND '); sonuc.push(...ac(dl.body, this.ifade(k2))); if (dl.kos !== null) onceki.push(dl.kos); }); continue; }
        if (/^(END\s+(IF|LOOP|REPEAT)|ELSE(\s+IF\b.*)?)$/i.test(st)) { sonuc.push(this.hata('Eşleşmeyen ' + st)); continue; }
        try { sonuc.push(isle(st, kos)); } catch (e) { sonuc.push(this.hata(e.message)); } }
      L = L0; return sonuc; };
    this.vek = {}; return ac(L, null);
  },
  cevir(text) {
    if (!FN.SYSMIS) { FN.SYSMIS = a => isNaN(a[0]) ? 1 : 0; FN.MISSING = a => isNaN(a[0]) ? 1 : 0; FN.VALUE = a => a[0]; }
    let L; try { L = this.genislet(this.deyimler(text)); } catch (e) { L = [this.hata(e.message)]; }
    return L.map(st => { const w = st.split(/\s+/)[0];
      if (AN[w.toLowerCase()] && /=\(/.test(st)) return st + '.';
      if (/^(SPLIT\s+(BY|OFF)|WEIGHT\s+OFF|SORT\s+(?!CASES)\S+(\s+[AD])?$)/i.test(st)) return st + '.';
      const id = 'k' + (++this.say); this.bekleyen[id] = { st }; return `SPSSDO ${id}.`; }).join('\n');
  }
});
SPSS.mi = (mi0 => text => mi0(text) || /^\s*(DO\s+IF|DO\s+REPEAT|LOOP|VECTOR|COUNT|AGGREGATE|VARSTOCASES|CASESTOVARS|NUMERIC|STRING|MATCH\s+FILES|ADD\s+FILES)\b/im.test(text))(SPSS.mi.bind(SPSS));
SPSS.tek = (tek0 => function (st) {
  const basla = w => new RegExp('^' + w.replace(/ /g, '\\s+') + '\\b', 'i').test(st), sonrasi = w => st.replace(new RegExp('^' + w.replace(/ /g, '\\s+') + '\\b', 'i'), '').trim(), L = s => this.liste(s);
  if (/^ACXHATA /.test(st)) throw new Error(st.slice(8));
  if (basla('MATCH FILES') || basla('ADD FILES')) throw new Error(`${st.split(/\s+/).slice(0, 2).join(' ')}: tarayıcı başka bir dosyayı yoldan açamaz; Veri → Dosya birleştir menüsünü kullanın.`);
  if (basla('NUMERIC') || basla('STRING')) { const num = basla('NUMERIC'), r = sonrasi(num ? 'NUMERIC' : 'STRING'); return [this.islem(() => { r.replace(/\([^)]*\)/g, ' ').split(/[\s/]+/).filter(Boolean).forEach(n => { if (!/^[\p{L}][\p{L}\p{N}_.]*$/u.test(n)) throw new Error('Geçersiz ad: ' + n); if (!DS.get(n)) APP.addVar({ name: n, label: '', type: num ? 'numeric' : 'string', decimals: num ? 2 : 0, measure: num ? 'scale' : 'nominal', valueLabels: {}, missing: { values: [], range: null } }, new Array(DS.N()).fill(null)); }); }, num ? 'NUMERIC' : 'STRING')]; }
  if (basla('COUNT')) { const r = sonrasi('COUNT'); return [this.islem(() => { r.split('/').map(x => x.trim()).filter(Boolean).forEach(p => { const m = p.match(/^([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*([\s\S]+)$/u); if (!m) throw new Error('COUNT biçimi: COUNT n = v1 v2 (1 2)');
      const gruplar = [...m[2].matchAll(/([^()]+)\(([^)]*)\)/g)].map(g => ({ vars: L(g[1]), deg: g[2].trim() })), N = DS.N(), col = new Array(N).fill(0);
      gruplar.forEach(g => { const testler = g.deg.replace(/\s+THRU\s+/gi, '…').split(/[\s,]+/).filter(Boolean); g.vars.forEach(n => { const it = DS.get(n); for (let r = 0; r < N; r++) { const x = it.col[r], sys = x === null || x === undefined; if (testler.some(t => /^SYSMIS$/i.test(t) ? sys : /^MISSING$/i.test(t) ? (sys || DS.isUserMiss(it.v, x)) : t.includes('…') ? (() => { const [a, b] = t.split('…'), lo = /^LO/i.test(a) ? -Infinity : +a, hi = /^HI/i.test(b) ? Infinity : +b; return !sys && typeof x === 'number' && x >= lo && x <= hi; })() : !sys && SPSS.kod(t) === x)) col[r]++; } }); });
      const ex = DS.get(m[1]); if (ex) S.ds.cols[ex.i] = col; else APP.addVar({ name: m[1], label: 'COUNT', type: 'numeric', decimals: 0, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); }); }, 'COUNT')]; }
  if (basla('AGGREGATE')) { const { sub } = this.alt(sonrasi('AGGREGATE')), parts = sonrasi('AGGREGATE').split('/').map(x => x.trim()).filter(Boolean); return [this.islem(() => {
      const ekle = /ADDVARIABLES/i.test(parts.find(p => /^OUTFILE/i.test(p)) || '') || /MODE\s*=\s*ADDVARIABLES/i.test(sonrasi('AGGREGATE')), br = L((sub.BREAK || '').trim()); if (!br.length) throw new Error('AGGREGATE /BREAK= gerekli');
      const fonk = parts.filter(p => !/^(OUTFILE|BREAK|PRESORTED|DOCUMENT|MISSING)\b/i.test(p)).map(p => { const m = p.match(/^([\p{L}_][\p{L}\p{N}_.\s]*?)\s*=\s*([A-Z]+)\s*(?:\(\s*([^)]*)\))?$/iu); if (!m) throw new Error('AGGREGATE fonksiyonu okunamadı: ' + p); return { hedef: m[1].trim().split(/\s+/), f: m[2].toUpperCase(), kaynak: m[3] ? L(m[3]) : [] }; });
      const B = br.map(n => DS.get(n)), N = DS.N(), g = new Map(); for (let r = 0; r < N; r++) { const k = JSON.stringify(B.map(b => b.col[r])); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
      const F = { MEAN: a => a.length ? ST.mean(a) : null, SUM: a => ST.sum(a), SD: a => a.length > 1 ? Math.sqrt(ST.variance(a)) : null, MIN: a => a.length ? Math.min(...a) : null, MAX: a => a.length ? Math.max(...a) : null, MEDIAN: a => a.length ? ST.median(a) : null, FIRST: a => a.length ? a[0] : null, LAST: a => a.length ? a[a.length - 1] : null, N: a => a.length, NU: (a, rs) => rs.length, NMISS: (a, rs) => rs.length - a.length };
      const sonuc = fonk.flatMap(fn => { if (!F[fn.f]) throw new Error('Desteklenmeyen AGGREGATE fonksiyonu: ' + fn.f); const ks = fn.kaynak.length ? fn.kaynak : [null]; return fn.hedef.map((h, k) => ({ h, f: fn.f, it: ks[k] ? DS.get(ks[k]) : null })); });
      const deger = (s, rs) => { const a = s.it ? rs.map(r => s.it.col[r]).filter(x => typeof x === 'number' && !DS.isMiss(s.it.v, x)) : rs; return F[s.f](a, rs); };
      if (ekle) sonuc.forEach(s => { const col = new Array(N).fill(null); g.forEach(rs => { const v = deger(s, rs); rs.forEach(r => col[r] = v); }); const ex = DS.get(s.h); if (ex) S.ds.cols[ex.i] = col; else APP.addVar({ name: s.h, label: `${s.f}${s.it ? '(' + s.it.v.name + ')' : ''} / ${br.join(' ')}`, type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); });
      else { const gr = [...g.values()], vars = [...B.map(b => Object.assign({}, b.v)), ...sonuc.map(s => ({ name: s.h, label: `${s.f}${s.it ? '(' + s.it.v.name + ')' : ''}`, type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }))], cols = [...B.map(b => gr.map(rs => b.col[rs[0]])), ...sonuc.map(s => gr.map(rs => deger(s, rs)))];
        S.ds = Object.assign({}, S.ds, { vars, cols, filter: null, split: null, weight: null, name: (S.ds.name || 'veri').replace(/\.[^.]+$/, '') + '_toplu' }); DS.setActive(null); DS._cache.clear(); } }, 'AGGREGATE')]; }
  if (basla('VARSTOCASES')) { const parts = sonrasi('VARSTOCASES').split('/').map(x => x.trim()).filter(Boolean); return [this.islem(() => {
      const mk = parts.filter(p => /^MAKE\b/i.test(p)).map(p => { const m = p.match(/^MAKE\s+([\p{L}_][\p{L}\p{N}_.]*)\s+FROM\s+([\s\S]+)$/iu); if (!m) throw new Error('VARSTOCASES /MAKE y FROM a b c'); return { ad: m[1], kay: L(m[2]) }; }); if (!mk.length) throw new Error('VARSTOCASES için en az bir /MAKE gerekir');
      const n = mk[0].kay.length; if (mk.some(m => m.kay.length !== n)) throw new Error('MAKE listelerinin uzunluğu eşit olmalı'); const ixP = parts.find(p => /^INDEX\b/i.test(p)), ix = ixP ? ixP.replace(/^INDEX\s*=?\s*/i, '').split(/[\s(]/)[0] : 'indeks1', keepP = parts.find(p => /^KEEP\b/i.test(p)), nullKeep = parts.some(p => /^NULL\s*=?\s*KEEP/i.test(p));
      const kul = new Set(mk.flatMap(m => m.kay)), ds = S.ds, keep = keepP ? L(keepP.replace(/^KEEP\s*=?\s*/i, '')).map(n => DS.idx(n)) : ds.vars.map((v, i) => i).filter(i => !kul.has(ds.vars[i].name)), N = DS.N();
      const vars = [...keep.map(i => ds.vars[i]), { name: ix, label: 'Dizin', type: 'numeric', decimals: 0, measure: 'ordinal', valueLabels: {}, missing: { values: [], range: null } }, ...mk.map(m => Object.assign({}, DS.get(m.kay[0]).v, { name: m.ad, label: m.ad }))], cols = vars.map(() => []);
      for (let r = 0; r < N; r++) for (let k = 0; k < n; k++) { const vals = mk.map(m => ds.cols[DS.idx(m.kay[k])][r]); if (!nullKeep && vals.every(v => v === null || v === undefined)) continue; let c = 0; keep.forEach(i => cols[c++].push(ds.cols[i][r])); cols[c++].push(k + 1); vals.forEach(v => cols[c++].push(v ?? null)); }
      S.ds = Object.assign({}, ds, { vars, cols, filter: null, split: null, weight: null, name: (ds.name || 'veri').replace(/\.[^.]+$/, '') + '_uzun' }); DS.setActive(null); DS._cache.clear(); }, 'VARSTOCASES')]; }
  if (basla('CASESTOVARS')) { const { sub } = this.alt(sonrasi('CASESTOVARS')); return [this.islem(() => { const id = DS.get(L(sub.ID || '')[0] || ''), ix = DS.get(L(sub.INDEX || '')[0] || ''); if (!id || !ix || id.i === ix.i) throw new Error('CASESTOVARS /ID=kimlik /INDEX=dizin gerekli');
      const ds = S.ds, ids = [...new Set(id.col.filter(v => v !== null))], lv = [...new Set(ix.col.filter(v => v !== null))].sort((a, b) => typeof a === 'number' ? a - b : String(a).localeCompare(String(b), 'tr')), other = ds.vars.map((v, i) => i).filter(i => i !== id.i && i !== ix.i), pos = new Map(); id.col.forEach((v, r) => { if (v !== null) pos.set(JSON.stringify([v, ix.col[r]]), r); });
      const vars = [ds.vars[id.i]], cols = [ids.slice()]; other.forEach(i => lv.forEach(l => { vars.push(Object.assign({}, ds.vars[i], { name: `${ds.vars[i].name}.${l}`, label: `${DS.title(ds.vars[i])} (${DS.lab(ix.v, l)})` })); cols.push(ids.map(k => { const r = pos.get(JSON.stringify([k, l])); return r === undefined ? null : ds.cols[i][r]; })); }));
      S.ds = Object.assign({}, ds, { vars, cols, filter: null, split: null, weight: null, name: (ds.name || 'veri').replace(/\.[^.]+$/, '') + '_genis' }); DS.setActive(null); DS._cache.clear(); }, 'CASESTOVARS')]; }
  return tek0.call(this, st);
})(SPSS.tek);
