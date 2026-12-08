/* ==========================================================================
   ACADEX — #95-R3-FINAL §4: PPTX YERLİ GRAFİĞİN GÖMÜLÜ ÇALIŞMA KİTABI (tests/sunum-95r3f-pptx-kitap.js)

   NEDEN VAR (08.12.2026): R3 ML asetat 9'daki yerli çubuk grafik Keynote'ta boş çiziliyordu. Gerçek R3 PPTX'iyle ayıklandı:
   - grafik XML'i değiştirilince (fazla axId, çok düzeyli kategori, göreli ilişki) ve Keynote'un KENDİ grafik XML'i nakledilince de boş;
   - yalnız gömülü xlsx değişince çizildi → kök neden çalışma kitabı: pptxgenjs 3.12.0 genel dalı tablo aralığını ref="A1:B5'" yazıyor
     (fazladan tırnak). Yalnız o tırnak silinince Keynote grafiği çizdi (önbellek değerleriyle, düzenlenebilir).
   Düzeltme js/acadex-ink.js → pptxKitapOnar (exportPresentation kancası). Bu dosya onu GERÇEK pptxgenjs 3.12.0 ile sınar.

   SENTETİK VERİ: grafik sayıları uydurma test verisidir.
   GERÇEK KÜTÜPHANE: PPTXGEN_BUNDLE (…/pptxgenjs/dist/pptxgen.bundle.js); paket kökü ve aynı node_modules'taki jszip kullanılır.
   Yoksa K bölümü ATLANDI (GEÇTİ sayılmaz). Keynote görüntüsü bu dosyada değil, raporda (ACADEX_95_R3_FINAL_RAPOR.md §4).
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { makeRunner } = require('./_ts-extract.js');
const { read } = require('./_capraz-duzenek.js');

const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const A = '  /* #95-R3-FINAL §4 (KÖK NEDEN', B = '  var pptxLib = function';
const dilim = (src) => { const i = src.indexOf(A), j = src.indexOf(B, i); assert.ok(i >= 0 && j > i, 'pptxKitapOnar dilimi'); return src.slice(i, j); };
const kur = (src, win) => new Function('window', 'console', dilim(src) + ';return pptxKitapOnar;')(win, { warn: () => {} });

const BUNDLE = process.env.PPTXGEN_BUNDLE || path.join(__dirname, '..', 'node_modules', 'pptxgenjs', 'dist', 'pptxgen.bundle.js');
const KOK = path.resolve(path.dirname(BUNDLE), '..'), NM = path.resolve(KOK, '..');
const VAR = fs.existsSync(path.join(KOK, 'package.json')) && fs.existsSync(path.join(NM, 'jszip'));
const PG = VAR ? require(KOK) : null, JSZip = VAR ? require(path.join(NM, 'jszip')) : null;

/* tek desteye beş grafik türü: dördü pptxgenjs'in genel dalından (kusurlu), dağılım ayrı daldan (kusursuz, değişmemeli) */
const deste = (P) => { const p = new P(); p.layout = 'LAYOUT_16x9';
  const d = [{ name: 'Accuracy (%)', labels: ['LR', 'SVM', 'RF', 'kNN'], values: [95.1, 97.2, 96, 93.4] }];
  p.addSlide().addChart(p.ChartType.bar, d, { x: 1, y: 1, w: 6, h: 3, showValue: true, valAxisTitle: '%', showValAxisTitle: true });
  p.addSlide().addChart(p.ChartType.line, [{ name: 'Rate', labels: ['2021', '2022', '2023'], values: [3, 4.5, 4] }, { name: 'Target', labels: ['2021', '2022', '2023'], values: [3.5, 4, 4.2] }], { x: 1, y: 1, w: 6, h: 3 });
  p.addSlide().addChart(p.ChartType.pie, [{ name: 'Share', labels: ['A', 'B', 'C'], values: [50, 30, 20] }], { x: 1, y: 1, w: 4, h: 3 });
  p.addSlide().addChart(p.ChartType.doughnut, [{ name: 'Ring', labels: ['', ''], values: [62, 38] }], { x: 1, y: 1, w: 3, h: 3 });
  p.addSlide().addChart(p.ChartType.scatter, [{ name: 'X', values: [1, 2, 3] }, { name: 'Y', values: [2, 4, 5] }], { x: 1, y: 1, w: 6, h: 3 });
  return p; };
const ac = async (buf) => { const z = await JSZip.loadAsync(buf), o = {};
  for (const n of Object.keys(z.files).filter((x) => !z.files[x].dir)) {
    if (/^ppt\/embeddings\/.+\.xlsx$/.test(n)) { const k = await JSZip.loadAsync(await z.file(n).async('nodebuffer')); o[n] = {};
      for (const m of Object.keys(k.files).filter((x) => !k.files[x].dir)) o[n][m] = await k.file(m).async('string'); }
    else o[n] = await z.file(n).async('string'); }
  return o; };
const tablolar = (o) => Object.keys(o).filter((n) => /xlsx$/.test(n)).flatMap((n) => Object.keys(o[n]).filter((m) => /^xl\/tables\//.test(m)).map((m) => o[n][m]));
const atla = (ad, f) => test(ad, VAR ? f : () => { console.log('  ATLANDI  ' + ad.split(' ')[0] + ': PPTXGEN_BUNDLE / jszip yok'); return { atla: true }; });

atla('K1 gerçek pptxgenjs 3.12.0: bar/çizgi/pasta/halka kitabında aralık ref="…\'" (kusurlu); kanca yalnız o tırnağı siler; grafik XML’i, slaytlar, sayfa verisi bayt bayt aynı; dağılım kitabı hiç değişmez', async () => {
  const P = PG.default || PG; assert.match(fs.readFileSync(path.join(KOK, 'package.json'), 'utf8'), /"version": "3\.12\.0"/);
  const p = deste(P), once = await ac(await p.write({ outputType: 'nodebuffer' }));      /* aynı örnek: pptxgenjs grafik numarası küresel sayaçtır */
  const T0 = tablolar(once); assert.equal(T0.length, 5); assert.equal(T0.filter((x) => /\sref="[A-Z]+\d+:[A-Z]+\d+'"/.test(x)).length, 4, 'kusur dört genel-dal grafiğinde (bu sınama kusur düzelirse haber verir)');
  const kanca = kur(ink, { JSZip }); assert.equal(kanca(p), 1);
  const sonra = await ac(await p.write({ outputType: 'nodebuffer' }));
  assert.equal(p.__kitapOnar.onarilan, 4); assert.ok(!p.__kitapOnar.hata);
  assert.deepEqual(Object.keys(sonra).sort(), Object.keys(once).sort(), 'parça listesi aynı');
  for (const n of Object.keys(once)) {
    if (typeof once[n] === 'string') { if (!/docProps\/(core|app)\.xml$/.test(n)) assert.equal(sonra[n], once[n], 'değişmemeli: ' + n); continue; }
    for (const m of Object.keys(once[n])) {
      if (/^xl\/tables\//.test(m)) { const a = once[n][m], b = sonra[n][m]; assert.equal(b, a.replace(/(\sref="[A-Z]+\d+:[A-Z]+\d+)'"/, '$1"'), n + ' ' + m); assert.ok(a.length - b.length <= 1); }
      else if (!/docProps\//.test(m)) assert.equal(sonra[n][m], once[n][m], 'kitabın öteki parçası aynı: ' + n + ' ' + m); } }
  assert.equal(tablolar(sonra).filter((x) => /'"/.test(x)).length, 0, 'onarımdan sonra tırnak yok');
  assert.ok(Object.keys(sonra).filter((n) => /^ppt\/charts\/chart\d+\.xml$/.test(n)).length === 5, 'grafikler yerli kalır (resme çevrilmez)');
});
atla('K2 çıktı türleri: base64 (testlerin writeFile kancası), arraybuffer, nodebuffer — hepsi onarılmış dosya; özgün sıkıştırma kuralı korunur', async () => {
  const P = PG.default || PG;
  for (const tip of ['base64', 'arraybuffer', 'nodebuffer']) { const p = deste(P); kur(ink, { JSZip })(p);
    let c = await p.write({ outputType: tip }); if (tip === 'base64') c = Buffer.from(c, 'base64');
    assert.equal(tablolar(await ac(c)).filter((x) => /'"/.test(x)).length, 0, tip); }
});
atla('K3 güvenlik: JSZip yoksa kanca kurulmaz (özgün yol); onarım hata verirse özgün çıktı yazılır (dosya kaybolmaz); kanca iki kez kurulmaz', async () => {
  const P = PG.default || PG; let p = deste(P); assert.equal(kur(ink, {})(p), 0); assert.ok(!p.__kitapOnar);
  p = deste(P); const bozuk = { loadAsync: () => Promise.reject(new Error('bozuk')) }; kur(ink, { JSZip: bozuk })(p);
  const o = await ac(await p.write({ outputType: 'nodebuffer' })); assert.equal(p.__kitapOnar.hata, 1); assert.equal(Object.keys(o).filter((n) => /^ppt\/charts\/chart\d+\.xml$/.test(n)).length, 5, 'özgün çıktı');
  p = deste(P); const k = kur(ink, { JSZip }); assert.equal(k(p), 1); assert.equal(k(p), 0, 'ikinci kurulum yok');
});
test('K4 bağlantı: exportPptx örneği oluşturur oluşturmaz kancayı kurar; yerli addChart dalı aynen (grafik resme çevrilmez)', () => {
  assert.ok(ink.includes("var P = await pptxLib(), pp = new P(); pptxKitapOnar(pp); pp.layout = 'LAYOUT_16x9';"));
  assert.ok(/sl\.addChart\(ct, /.test(ink) || /sl\.addChart\(/.test(ink));
});
atla('K5 mutasyon: tırnak düzeltmesi kaldırılırsa K1 kusuru geri gelir (test ısırıyor)', async () => {
  const P = PG.default || PG, m = ink.replace("var y = x.replace(PX_REF, '$1\"');", 'var y = x;'); assert.notEqual(m, ink);
  const p = deste(P); kur(m, { JSZip })(p); const o = await ac(await p.write({ outputType: 'nodebuffer' }));
  assert.equal(tablolar(o).filter((x) => /'"/.test(x)).length, 4);
});

summary();
