/* ==========================================================================
   tests/analiz-hoca.js — hocaların test paketi ve R karşılaştırmaları (28.12.2026)
   NEDEN VAR: hocalar 65 örnekli bir test paketi verdi (acadex_test_paketi: her klasörde beklenen.json + csv).
   Kural: bir yöntemin sonucu paketle (ya da R / Python referansıyla) tutmadan yayına alınmaz.
   A) Paket örnekleri: tests/fixtures/hoca/<KİMLİK>/ ; karşılığı yazılmış her örnek TEST tablosunda.
   B) R lmerTest: Satterthwaite sd, t, F (rastgele kesişim, eğim, sınırda varyans, sleepstudy), pROC DeLong, p.adjust;
      Python krippendorff. Girdi ve değerler: tests/fixtures/stat-hoca-ref.json
   C) Arama: pencere içindeki seçenekler bulunur.
   Çalıştır:  node tests/analiz-hoca.js
   Tam paketle:  node tests/analiz-hoca.js "C:\\...\\acadex_test_paketi"   (karşılığı henüz yazılmamış örnekleri de listeler)
   YENİ YÖNTEM EKLERKEN: örneğin klasörünü tests/fixtures/hoca/ altına kopyala, TEST tablosuna satır yaz.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const kok = path.join(__dirname, '..'), paket = process.argv[2] || path.join(__dirname, 'fixtures', 'hoca');
const oku = (p) => fs.readFileSync(path.join(kok, 'analiz', p), 'utf8').replace(/\r\n/g, '\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
let gec = 0, kal = 0; const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };

const c = vm.createContext({ console }); for (const f of ['stats', 'stats2', 'stats3', 'stats4', 'stats6a', 'stats6b', 'stats7', 'stats9', 'stats10', 'stats11', 'stats12']) vm.runInContext(oku(`stat/kaynak/${f}.js`), c); const ST = vm.runInContext('ST', c);
const s = vm.createContext({ console }); for (const f of ['stat/kaynak/io.js', 'sem/kaynak/ornek-veri.js', 'sem/kaynak/sem-motor.js', 'sem/kaynak/sem-model.js']) vm.runInContext(oku(f), s);
const csv = (k, f = 'veri.csv') => { const [h, ...r] = fs.readFileSync(path.join(paket, k, f), 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')); return { sat: r.map((x) => x.map(Number)), ...Object.fromEntries(h.map((a, i) => [a, r.map((x) => +x[i])])) }; };
/* paketteki değerler 6 anlamlı basamaklıdır; tolerans buna göre */
const yakin = (ad, a, b, tol = 2e-5) => { if (Array.isArray(b)) return b.forEach((x, i) => yakin(`${ad}[${i}]`, a[i], x, tol)); const f = Math.abs(a - b) / Math.max(Math.abs(b), 1e-4); assert.ok(f <= tol, `${ad}: bulunan ${a}, beklenen ${b} (göreli fark ${f.toExponential(1)})`); };
const ga = (u) => [u.lo, u.hi];

const TEST = {
  'KL-DELONG': (b) => { const D = csv('KL-DELONG'), g = (k, h) => D[k].filter((_, i) => D.hasta[i] === h), r = ST.delong([g('belirtec1', 1), g('belirtec2', 1)], [g('belirtec1', 0), g('belirtec2', 0)]); yakin('EAA', r.auc, [b.EAA_1, b.EAA_2]); yakin('se', [Math.sqrt(r.S[0][0]), Math.sqrt(r.S[1][1])], [b.se_1, b.se_2]); yakin('kovaryans', r.S[0][1], b.kovaryans); yakin('z', r.cift[0].z, b.z); yakin('p', r.cift[0].p, b.p); },
  'KL-TANI': (b) => { const r = ST.tani(45, 5, 10, 90); yakin('duyarlılık', r.duy.v, b.duyarlilik); yakin('Wilson', ga(r.duy), b.duyarlilik_Wilson_GA); yakin('özgüllük', r.ozg.v, b.ozgulluk); yakin('Wilson', ga(r.ozg), b.ozgulluk_Wilson_GA); yakin('oranlar', [r.ppd.v, r.npd.v, r.lrA.v, r.lrE.v, r.dogru.v, r.J, r.or.v], [b.PPD, b.NPD, b.LR_arti, b.LR_eksi, b.dogruluk, b.Youden_J, b.tanisal_odds_orani]); },
  'KL-UYUM': (b) => { const M = csv('KL-UYUM').sat, f = ST.fleiss(M); yakin('Fleiss', [f.k, f.Po, f.Pe], [b.Fleiss_kappa, b.gozlenen_uyum, b.beklenen_uyum]); yakin('Krippendorff', ST.kripp(M).a, b.Krippendorff_alfa); yakin('Aiken', M.slice(0, 5).map((v) => ST.aiken(v, 1, 3).V), b.Aiken_V_ilk5_madde); },
  'EK-COKLU': (b) => { const r = ST.pDuzelt([.001, .008, .039, .041, .042, .06, .074, .205, .212, .216]); yakin('Bonferroni', r.bonf, b.bonferroni); yakin('Holm', r.holm, b.holm); yakin('BH', r.bh, b.benjamini_hochberg); },
  'AN-ORT': (b) => { const D = csv('AN-ORT'), r = ST.csOrt(D.y, D.agirlik, D.tabaka.map(String), D.tabaka.map((x, i) => x + '|' + D.obb[i]), D.y.map(() => 1)); yakin('ortalama', r.m, b.agirlikli_ortalama); yakin('SH', r.se, b.standart_hata); yakin('GA', ga(r), b.GA_95); yakin('deff', r.deff, b.deff); assert.equal(r.df, b.tasarim_sd); },
  'DG-METAREG': (b) => { const D = csv('DG-METAREG'), r = ST.metaReg(D.etki, D.varyans, D.moderator.map((x) => [x]), ['mod']), m = ST.meta(D.etki, D.varyans, { yontem: 'DL' }); yakin('b', r.coefs.map((x) => x.b), b.katsayilar_REML, 1e-4); yakin('SH', r.coefs.map((x) => x.se), b.se_REML, 1e-4); yakin('τ²', r.t2, b.tau2_REML, 1e-3); yakin('Q', [r.QE, m.Q, m.t2], [b.Q_E, b.Q_moderatorsuz, b.tau2_moderatorsuz_DL]); },
  'GR-MIMIC': (b) => { s.T = csv('GR-MIMIC'); delete s.T.sat; const kos = (ek) => { s.soz = 'eta =~ y1 + y2 + y3 + y4\neta ~ grup + x2' + ek; return vm.runInContext("(() => { const ir = SM.sozdizimiOku(soz, Object.keys(T)), m = SM.derle(ir); return SEMM.kestir(m, SEMM.momentler(m.gozlenen.map((a) => T[m.veriAdi[a]])), { olabilirlik: 'wishart' }); })()", s); }, a = kos(''), d = kos('\ny4 ~ grup'); yakin('M0 χ²', a.chi2, b.ki_kare, 1e-4); assert.equal(a.df, b.sd); yakin('M1 χ²', d.chi2, b.M1_ki_kare, 1e-4); assert.equal(d.df, b.M1_sd); yakin('χ² farkı', a.chi2 - d.chi2, b.fark_ki_kare, 1e-4); },
};
const klasor = fs.readdirSync(paket, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(paket, d.name, 'beklenen.json'))).map((d) => d.name);
for (const k of klasor) if (TEST[k]) { const j = JSON.parse(fs.readFileSync(path.join(paket, k, 'beklenen.json'), 'utf8')); t(`A ${k}  ${j.baslik}`, () => TEST[k](j.beklenen)); }
t('A yazılmış her örneğin girdisi pakette var', () => assert.deepEqual(Object.keys(TEST).filter((k) => !klasor.includes(k)), []));

const REF = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'stat-hoca-ref.json'), 'utf8'));
for (const [k, d] of Object.entries(REF.karma)) t(`B karma model ${k}: R lmerTest ile aynı b, SH, Satterthwaite sd, t, p${d.F ? ' ve F' : ''}`, () => {
  const X = d.y.map((_, i) => [...(d.x ? [d.x[i]] : []), ...(d.f ? [+(d.f[i] === 'a'), +(d.f[i] === 'b')] : [])]), ad = X[0].map((_, i) => 'v' + i), rs = typeof d.rs === 'string' ? d.rs : k === 'sleep' ? 'un' : null;
  const m = rs ? ST.mixedRS(d.y, X, ad, d.g, d.x, rs) : ST.mixedRI(d.y, X, ad, d.g), S = m.sat();
  ST.satterKatsayi(m.coefs, S).forEach((q, i) => { yakin('b', q.b, d.coef[i][0], 1e-4); yakin('SH', q.se, d.coef[i][1], 1e-4); yakin('sd', q.df, d.coef[i][2], 1e-4); yakin('t', q.t, d.coef[i][3], 1e-4); assert.ok(Math.abs(q.p - d.coef[i][4]) < 5e-6, `p ${q.p} / ${d.coef[i][4]}`); });
  if (d.F) { const F = S.F([2, 3]); yakin('F', [F.df1, F.df2, F.F, F.p], d.F.slice(2, 6), 1e-4); } if (d.seP) yakin('varyans SH', m.seP, d.seP, 1e-3); });
t('B dengeli tasarımda sabit terimin serbestlik derecesi = grup sayısı − 1 (hocaların özellik testi)', () => { const d = REF.karma.bos; yakin('sd', ST.mixedRI(d.y, d.y.map(() => []), [], d.g).sat().df[0], new Set(d.g).size - 1, 1e-5); });
t('B DeLong = pROC roc.test; güven aralığı dahil', () => { const D = csv('KL-DELONG'), g = (k, h) => D[k].filter((_, i) => D.hasta[i] === h), r = ST.delong([g('belirtec1', 1), g('belirtec2', 1)], [g('belirtec1', 0), g('belirtec2', 0)]).cift[0]; yakin('z', r.z, REF.delong.z, 1e-8); yakin('p', r.p, REF.delong.p, 1e-8); yakin('GA', ga(r), REF.delong.ci, 1e-8); });
t('B ANOVA çoklu karşılaştırması: Holm ve Benjamini-Hochberg = R pairwise.t.test', () => { for (const m of ['holm', 'bh']) { const P = ST.postHoc(REF.ph.X, m), al = (i, j) => P.find((x) => x.i === i && x.j === j).p; yakin(m, [al(0, 1), al(0, 2), al(1, 2)], REF.ph[m], 1e-8); assert.equal(al(0, 1), al(1, 0)); } });
t('B Krippendorff alfa, eksik puanlı veri, dört ölçüm düzeyi = Python krippendorff', () => { const U = REF.kripp.M.map((r) => r.filter((x) => x !== null)); for (const [l, a] of Object.entries(REF.kripp.a)) yakin(l, ST.kripp(U, l).a, a, 1e-8); });
t('B Aiken V kesin olasılığı: 5 uzman, 5 kategori, V = .80 → p = .040 (Aiken, 1985 tablosu)', () => { const r = ST.aiken([5, 5, 4, 4, 3], 1, 5); yakin('V', r.V, .8); assert.equal(r.p.toFixed(3), '0.040'); });

t('C arama pencere içindeki seçenekleri bulur; ad eşleşmesi önce gelir', () => {
  const app = oku('stat/kaynak/app.js'), i = app.indexOf('const icAra'), j = app.indexOf('function palette()'), n = app.match(/^const norm = .*$/m)[0], P = new Function(`${n}\n${app.slice(i, j)}\nreturn { icAra, paletSuz };`)();
  const A = { l: 'Meta-Analiz', g: 'Meta', k: 'etki', ic: P.icAra({ fields: [{ label: 'Moderatörler (meta-regresyon)' }], opts: [{ g: 'Model' }, { label: 'Yöntem', choices: [['r', 'REML']] }] }) }, B = { l: 'REML raporu', g: 'Rapor', k: '', ic: [] };
  assert.equal(P.paletSuz([A, B], 'regresyon')[0].b, 'Moderatörler (meta-regresyon)'); assert.deepEqual(P.paletSuz([A, B], 'reml').map((x) => x.it.l), ['REML raporu', 'Meta-Analiz']); assert.equal(P.paletSuz([A, B], 'yok').length, 0); assert.equal(P.paletSuz([A, B], '').length, 2); });

const kalan = klasor.filter((k) => !TEST[k]); if (kalan.length) console.log(`\n  Pakette olup programda karşılığı henüz yazılmamış ${kalan.length} örnek: ${kalan.join(', ')}`);
console.log(`\n${gec} geçti, ${kal} kaldı`); process.exit(kal ? 1 : 0);
