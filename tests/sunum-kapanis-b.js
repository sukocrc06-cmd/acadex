/* v1.0 KAPANIŞ · Paket B: istenen çıktıların (tablo, 2×2, grafik, hesap, not, kaynakça) izlenebilirliği; veri yoksa uydurma yok. Taklit sağlayıcı; ağ yok. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const src = (t, u) => ({ url: u, title: t, content: t + ' studies compare exposure and disease. Risk is the proportion who develop disease; the odds ratio compares odds.', raw_content: t + ' studies compare exposure and disease. Risk is the proportion who develop disease; the odds ratio compares odds. Cohort studies follow exposed and unexposed groups.', score: 0.9, published_date: '' });
const NT = 'Speaker note for the audience: explain the idea, give one example from the sources and connect to the next slide without adding new claims here.';
const sl = (o) => Object.assign({ title: 'Slide', kind: 'list', bullets: ['Cohort studies follow exposed and unexposed groups.', 'The odds ratio compares odds.'], notes: NT, src: [1] }, o);
const yz = (...x) => JSON.stringify({ title: 'T', slides: [sl({ title: 'Cohort design' }), sl({ title: 'Risk and odds' }), ...x, sl({ title: 'Summary' })] });
const kos = (ins, yazim, extra = {}) => H.kos(Object.assign({ topic: 'Study designs', instructions: ins, story: 'auto', slideCount: 7, contentCount: 5, tone: 'academic', language: 'en' }, extra), { yazim, anlam: 'ok', kaynaklar: [src('Cohort studies', 'https://a.example/c'), src('Odds ratio', 'https://b.example/o')] });
const INS = 'In a hypothetical cohort assume 800 exposed people of whom 120 developed disease, and 1200 unexposed people of whom 90 developed disease. Build a four-cell 2×2 table with these data. Add a suitable chart, a comparison table, speaker notes and references.';
const durum = (r) => Object.fromEntries((r.j.engine.kapi.cikti || []).map((x) => [x.tur, x]));
test('B1 istenen çıktılar yazılmadıysa AÇIK durum: veri talimatta varsa "eksik" (neden belirtilir), kaynakça/not durumu ayrı', async () => {
  const r = await kos(INS, yz()); assert.equal(r.status, 200); const D = durum(r); console.log('B1', JSON.stringify(r.j.engine.kapi.cikti));
  assert.equal(D.tablo2x2.durum, 'eksik'); assert.equal(D.tablo2x2.neden, 'veri_talimatta_var_asetata_yazilmadi'); assert.equal(D.grafik.durum, 'eksik'); assert.equal(D.tablo.durum, 'eksik'); assert.ok(D.konusmaci_notu.durum === 'karsilandi', 'notlar yazıldı');
});
test('B2 istenen çıktılar yazıldıysa karşılandı + asetat numarası; 2×2 yalnız gerçek 2×2 tabloyu sayar', async () => {
  const t2 = sl({ title: 'Two by two', kind: 'table', bullets: [], table: { headers: ['', 'Disease', 'No disease'], rows: [['Exposed', '120', '680'], ['Unexposed', '90', '1110']] } }), ch = sl({ title: 'Risk by group', kind: 'chart', bullets: [], chart: { type: 'bar', labels: ['Exposed', 'Unexposed'], values: [800, 1200], unit: 'people' } }), kt = sl({ title: 'Comparison', kind: 'table', bullets: [], table: { headers: ['Design', 'Strength', 'Limit'], rows: [['Cohort', 'Incidence', 'Cost'], ['Case-control', 'Rare disease', 'Recall bias'], ['Cross-sectional', 'Fast', 'No sequence']] } });
  const r = await kos(INS, yz(t2, ch, kt)); const D = durum(r); console.log('B2', JSON.stringify(r.j.engine.kapi.cikti)); assert.equal(D.tablo2x2.durum, 'karsilandi'); assert.ok(D.tablo2x2.asetat.length === 1); assert.equal(D.grafik.durum, 'karsilandi'); assert.equal(D.tablo.durum, 'karsilandi');
  const r2 = await kos(INS, yz(kt)); assert.notEqual(durum(r2).tablo2x2.durum, 'karsilandi', '3×2 karşılaştırma tablosu 2×2 sayılmaz');
});
test('B3 veri yoksa grafik UYDURULMAZ: sayı içermeyen talimatta istenen grafik "veri_yok" olarak açık kalır', async () => {
  const r = await kos('Compare cohort and case-control designs and add a chart of their prevalence.', yz()); const D = durum(r); console.log('B3', JSON.stringify(D.grafik)); assert.equal(D.grafik.durum, 'veri_yok'); assert.equal(D.grafik.neden, 'veri_yok_uydurulmadi'); assert.ok(!r.j.slides.some((s) => s.chart && s.chart.values && s.chart.values.length));
});
test('B4 çıktı istenmediyse alan yok; birden çok gereksinim aynı asetatı paylaşabilir (plan metni "one slide each" demez)', async () => {
  const r = await kos('Explain the cohort design.', yz()); assert.ok(!r.j.engine.kapi.cikti, 'istenmeyen çıktı için kayıt yok');
  const r2 = await H.kos({ topic: 'Study designs', instructions: 'Explain cohort studies, case-control studies and cross-sectional studies. For each explain advantages and limitations.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' }, { yazim: yz(), anlam: 'ok', kaynaklar: [src('Cohort studies', 'https://a.example/c'), src('Odds ratio', 'https://b.example/o')] }); const y = r2.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'); const m = y.us.match(/REQUIREMENT PLAN[^\n]*\n/);
  assert.ok(m && !/one slide each/.test(m[0]) && /may share a slide/.test(m[0]));
});
summary();
