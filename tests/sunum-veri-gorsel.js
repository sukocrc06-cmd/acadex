/* ==========================================================================
   ACADEX — SUNUM GRAFİK · TABLO · VERİ GÖRSELİ TESTLERİ (tests/sunum-veri-gorsel.js)

   NEDEN VAR (29.11.2026, #71 Phase 15):
     Canlı benchmark destelerinde (fixtures/kanit-butunlugu-*.json) C'nin Q1–Q4 tablosu sunucuda 4 sütuna kesilip Q4'ü
     kaybediyordu; kullanıcının verdiği değerler "doğrulanmadı" sayılıp grafik listeye iniyordu; boş değer bir önceki etikete
     kayıyor ya da 0 çiziliyordu; grafikte birim, açıklama, eksen başlığı yoktu; PPTX eksik değeri 0 yazıyordu.
     Bu dosya düzeltilen yolların davranışını sabitler:
       A  gerçek sunum-research Deno.serve işleyicisi (Groq TAKLİT; başka ağ yok)
       B  istemci dilimleri: grafik yardımcıları, chartSVG, tabloGrafik, #71 QA (vgIstek / vgBulgu), #68/#69 korunur
       C  uçtan uca Chrome: plan penceresi → üretim → editör → QA → gerçek PptxGenJS (PPTX ZIP) → PDF (yazdırma görünümü)
     Taklit model kalitesini KANITLAMAZ; yalnız sunucu/istemci kurallarını ve dışa aktarım eşliğini ölçer.
     "Bir grafik nesnesinin oluşması tek başına başarı sayılmaz": her grafikte değer, sıra, birim, boşluk ve köken sınanır.

   Çalıştırma:  node tests/sunum-veri-gorsel.js
                PPTXGEN_BUNDLE=…/pptxgen.bundle.js → C bölümünde gerçek PPTX ZIP (yoksa C2–C4 ATLANDI); Chrome yoksa C ATLANDI
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { readSource, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FX = {};
['A', 'B', 'C'].forEach((k) => { FX[k] = JSON.parse(read('tests/fixtures/kanit-butunlugu-' + k + '.json')); });
const GUN = Date.UTC(2026, 10, 29);

/* ---------- A: gerçek sunucu işleyicisi, Groq taklit ---------- */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };
const SRV_JS = ts.transpileModule(readSource('supabase/functions/sunum-research/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const SRV_TAM = SRV_JS.replace(/^import [^\n]+\n/m, '');
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const isleyici = (f) => { let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (k) => (k === 'GROQ_API_KEY' ? 'test-anahtar' : k === 'SUNUM_GROQ_TPM' ? '30000' : '') } };      /* #88: Groq bütçesi çıktıyı da sayar (yayin-kapisi F0) */
  new Function('createClient', 'Deno', 'fetch', SRV_TAM)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f); return h; };
/* taklit Groq: yazar (SOURCES: taşıyan istek) verilen desteyi döner; not genişletme ve anlam denetimi boş; Groq dışı adres sayılır */
const sahte = (yazar) => { const f = async (url, init) => { f.url.push(String(url)); if (!/^https:\/\/api\.groq\.com\//.test(String(url))) { f.dis++; return { ok: false, status: 404, json: async () => null }; }
  const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content; let y = {};
  if (/fact checker/i.test(sys)) { f.anlam.push(us); y = { r: [] }; } else if (/presenter notes/i.test(sys)) y = { r: [] }; else if (/SOURCES:/.test(us)) { f.yazar.push(us); y = yazar; } else f.diger++;
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(y) } }] }) }; }; f.url = []; f.dis = 0; f.anlam = []; f.yazar = []; f.diger = 0; return f; };
const istek = async (h, govde) => { const lg = console.log, w = console.warn; console.log = console.warn = () => {};
  try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); return { status: r.status, j: await r.json() }; } finally { console.log = lg; console.warn = w; } };

/* SENTETİK C: kullanıcı notu (benchmark C) + açık grafik isteği; belge yalnız kavram anlatır, sayı taşımaz */
const NOT_C = FX.C.not + ' Gelir grafiği ekle.';
const DOC_C = 'SaaS şirketlerinde birim ekonomisi gelir, müşteri edinme maliyeti (CAC) ve müşteri yaşam boyu değeri (LTV) ile izlenir. LTV/CAC oranı LTV bölü CAC olarak hesaplanır. Bu belge yalnız kavramları açıklar.';
const YAZAR_C = { title: 'Kurgusal SaaS birim ekonomisi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Gelir çeyrek seyri', kind: 'chart', bullets: ['Gelir her çeyrek arttı'], chart: { type: 'line', labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [240, 275, 310, 360], unit: 'bin USD' }, notes: 'Kurgusal gelir serisi.', src: [] },
  { title: 'Birim ekonomisi tablosu', kind: 'table', bullets: [], table: { headers: ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4'], rows: [['Gelir (bin USD)', '240', '275', '310', '360'], ['LTV (USD)', '900', '980', '1080', '1185'], ['CAC (USD)', '300', '276', '270', '250'], ['LTV/CAC', '3,00', '3,55', '4,00', '4,74']] }, notes: 'Kurgusal tablo.', src: [] },
  { title: 'Gelir serisi', kind: 'list', bullets: ['Gelir Q1: 240 bin USD', 'Gelir Q2: 275 bin USD', 'Gelir Q3: 310 bin USD', 'Gelir Q4: 360 bin USD'], notes: 'Seri.', src: [] },
  { title: 'Q4 ölçütleri', kind: 'list', bullets: ['Q4 gelir: 360 bin USD', 'Q4 LTV: 1185 USD', 'Q4 CAC: 250 USD'], notes: 'Q4.', src: [] },
  { title: 'Karışık birimler', kind: 'chart', bullets: [], chart: { type: 'bar', labels: ['Gelir (bin USD)', 'LTV (USD)', 'CAC (USD)'], values: [360, 1185, 250] }, notes: 'Karışık.', src: [] },
  { title: 'Tek değer', kind: 'chart', bullets: [], chart: { type: 'bar', labels: ['Q4'], values: [360] }, notes: 'Tek.', src: [] },
] };
/* B: belge 2022 ve 2024 güneş kurulu gücünü verir, 2023 için veri yok; 2015–2025 toplamı ve yakıt ikamesi varsayımı */
const DOC_B = 'Türkiye güneş kurulu gücü 2022 sonunda 10,9 GW, 2024 sonunda 19,8 GW oldu. 2023 için bu belgede veri yok. 2015–2025 döneminde güneş ve rüzgâr toplam üretimi 442,2 TWh; bu üretimin fosil yakıt yerine geçtiği varsayımıyla 354 Mt CO2 salımının önlendiği hesaplanır.';
const YAZAR_B = { title: 'Güneş ve rüzgâr', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Güneş kurulu gücü', kind: 'chart', bullets: ['2023 için veri yok'], chart: { type: 'bar', labels: ['2022', '2023', '2024'], values: [10.9, null, 19.8], unit: 'GW' }, notes: 'Kurulu güç.', src: [1] },
  { title: '2015–2025 toplamı', kind: 'list', bullets: ['2015–2025 toplam güneş ve rüzgâr üretimi 442,2 TWh', '354 Mt CO2 yakıt ikamesi varsayımıyla hesaplanır'], notes: 'Toplam.', src: [1] },
  { title: 'Uydurma yıllık seri', kind: 'chart', bullets: [], chart: { type: 'bar', labels: ['2015', '2016', '2017', '2018'], values: [41.7, 52.3, 63.8, 77.1], unit: 'TWh' }, notes: 'x', src: [1] },
] };
/* A: kaynakta %70 yalnız nüfus için geçer; model "sıcak ada %70 / soğuk ada %30" grafiği yazarsa */
const DOC_A = 'Kentsel ısı adası çalışmasında 2022 yaz ölçümünde kara yüzey sıcaklığı (LST) 46,66 °C bulundu; bu hava sıcaklığı değildir. İl nüfusunun %70\'i kentsel alanlarda yaşar.';
const YAZAR_A = { title: 'Kentsel ısı adası', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Sıcak ve soğuk ada payı', kind: 'chart', bullets: [], chart: { type: 'pie', labels: ['Sıcak ada', 'Soğuk ada'], values: [70, 30], unit: '%' }, notes: 'x', src: [1] },
  { title: 'Yüzey sıcaklığı', kind: 'list', bullets: ['2022 yazında kara yüzey sıcaklığı 46,66 °C ölçüldü'], notes: 'x', src: [1] },
] };
const govdeOf = (topic, doc, not, ek) => Object.assign({ topic, slideCount: 10, sourceText: doc, sourceTitle: topic, instructions: not, language: 'tr', meaningCheck: false, expandNotes: false }, ek || {});
const URET = {};
const uret = async (k, ek) => { const T = { A: ['Kentsel ısı adası', DOC_A, FX.A.not, YAZAR_A], B: ['Türkiye güneş ve rüzgâr', DOC_B, FX.B.not, YAZAR_B], C: ['Kurgusal SaaS birim ekonomisi', DOC_C, NOT_C, YAZAR_C] }[k];
  const f = sahte(T[3]), r = await istek(isleyici(f), govdeOf(T[0], T[1], T[2], ek)); assert.equal(r.status, 200, JSON.stringify(r.j)); return { f, j: r.j, konu: T[0], not: T[2] }; };
const sl = (j, t) => j.slides.find((s) => s.title === t);

test('A1 (1·4·10) C: açık istek + yeterli veri → gerçek grafik; Q1–Q4 tablo 5 sütun × 4 satır tam; kullanıcı verisi "kullanici", dış kaynak yok; tek Groq (yazar), başka ağ yok', async () => {
  const U = URET.C = await uret('C'), j = U.j;
  assert.equal(U.f.yazar.length, 1); assert.equal(U.f.dis, 0); assert.equal(U.f.diger, 0); assert.equal(AG, 0);
  assert.ok(U.f.url.every((u) => u === 'https://api.groq.com/openai/v1/chat/completions'), U.f.url.join(' '));
  assert.ok(U.f.yazar[0].includes('USER INSTRUCTIONS:') && U.f.yazar[0].includes('240/275/310/360'), 'not yazara USER INSTRUCTIONS olarak gider');
  const g = sl(j, 'Gelir çeyrek seyri'); assert.equal(g.kind, 'chart', JSON.stringify(g));
  assert.deepEqual(g.chart.values, [240, 275, 310, 360]); assert.deepEqual(g.chart.labels, ['Q1', 'Q2', 'Q3', 'Q4']); assert.equal(g.chart.unit, 'bin USD'); assert.equal(g.chart.kaynak, 'kullanici');
  assert.deepEqual(g.warn, [], 'kullanıcının verdiği değer "doğrulanmadı" sayılmaz (önce: grafik listeye iniyordu)');
  const t = sl(j, 'Birim ekonomisi tablosu'); assert.equal(t.kind, 'table');
  assert.deepEqual(t.table.headers, ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4'], 'önce: 4 sütun (Q4 kesiliyordu)');
  assert.deepEqual(t.table.rows.map((r) => r[0]), ['Gelir (bin USD)', 'LTV (USD)', 'CAC (USD)', 'LTV/CAC']); assert.deepEqual(t.table.rows[3], ['LTV/CAC', '3,00', '3,55', '4,00', '4,74']);
  assert.deepEqual(j.sources, [], 'sentetik veri dış kaynağa bağlanmaz'); j.slides.forEach((s) => assert.deepEqual(s.src || [], [], s.title));
});

test('A2 (6·8) C: madde serisi çeyrek etiketli grafiğe döner (ad "Gelir"); gelir/LTV/CAC karışık liste ve "(bin USD)"/"(USD)" etiketli grafik tek eksene konmaz; tek değer grafik değil', async () => {
  const j = (URET.C || (URET.C = await uret('C'))).j, s = sl(j, 'Gelir serisi');
  assert.equal(s.kind, 'chart'); assert.equal(s.chart.name, 'Gelir'); assert.deepEqual(s.chart.labels, ['Q1', 'Q2', 'Q3', 'Q4']); assert.deepEqual(s.chart.values, [240, 275, 310, 360]); assert.equal(s.chart.unit, 'bin USD');
  const q = sl(j, 'Q4 ölçütleri'); assert.equal(q.kind, 'list', 'gelir (bin USD) + LTV/CAC (USD) bir seri değildir'); assert.ok(!q.chart);
  const m = sl(j, 'Karışık birimler'); assert.equal(m.kind, 'list'); assert.deepEqual(m.bullets, ['Gelir: 360 bin USD', 'LTV: 1185 USD', 'CAC: 250 USD'], 'değerler maddeye birimleriyle iner');
  const t = sl(j, 'Tek değer'); assert.equal(t.kind, 'list', 'tek değerden grafik yok');
});

test('A3 (3·17) B: eksik yıl null kalır, etiketler kaymaz (önce: 19,8 2023\'e kayıyordu); belgeden gelen değer "kullanici" değil; atıf (src) korunur; uydurma yıllık seri grafik olmaz', async () => {
  const U = URET.B = await uret('B'), g = sl(U.j, 'Güneş kurulu gücü');
  assert.equal(g.kind, 'chart'); assert.deepEqual(g.chart.labels, ['2022', '2023', '2024']); assert.deepEqual(g.chart.values, [10.9, null, 19.8]); assert.ok(!g.chart.kaynak); assert.deepEqual(g.src, [1]);
  const u = sl(U.j, 'Uydurma yıllık seri'); assert.equal(u.kind, 'list', 'kaynakta olmayan 2015–2018 değerleri grafik olmaz'); assert.ok(u.warn.length >= 3, 'uydurma değerler uyarılı');
  const t = sl(U.j, '2015–2025 toplamı'); assert.ok(t.bullets.some((b) => /2015–2025 toplam .*442,2 TWh/.test(b)), 'toplam dönemiyle kalır');
});

test('A4 A: uydurulmuş %70/%30 bölüşüm grafik olmaz (%30 kaynakta yok); 46,66 °C yüzey ölçümü maddede ölçüm olarak kalır; harita/grafik üretilmez', async () => {
  const U = URET.A = await uret('A'), p = sl(U.j, 'Sıcak ve soğuk ada payı');
  assert.equal(p.kind, 'list', JSON.stringify(p)); assert.ok(p.warn.length >= 1, '%30 doğrulanmadı');
  assert.ok(!U.j.slides.some((s) => s.kind === 'chart'), 'A destesinde grafik yok');
  assert.ok(sl(U.j, 'Yüzey sıcaklığı').bullets.some((b) => /kara yüzey sıcaklığı 46,66 °C/.test(b)));
});

test('A5 anlam denetimi açıkken: kullanıcı-only grafik değerleri iddia diye gitmez; belgeden gelen grafik değerleri gider', async () => {
  const C = await uret('C', { meaningCheck: true }), B = await uret('B', { meaningCheck: true });
  const kodlar = (f) => [].concat(...f.anlam.map((u) => JSON.parse(u))).map((x) => String(x.k || ''));
  assert.ok(!kodlar(C.f).some((k) => /\.c\d+$/.test(k)), 'C: grafik iddiası yok: ' + kodlar(C.f).join(','));
  const kb = kodlar(B.f).filter((k) => /\.c\d+$/.test(k)); assert.equal(kb.length, 2, 'B: iki dolu değer (null iddia değil): ' + kb.join(','));
});

/* ---------- B: istemci dilimleri ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (x == null ? '' : String(x).trim());
const Xe = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_ONERI = Function('return ' + cut(ink, '  var QA_ONERI = {', '\n  };\n').replace(/^ {2}var QA_ONERI = /, '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return { chartNum, chartVals, chartSay, chartSeri, chartEl, chartYilBosluk, chartSatir, chartSVG, fmtN };')(arr, txt, Xe, (c) => c, '#2F6BFF');
const TG = new Function('arr', 'txt', cut(ink, '  var TG_DON', '  var duzenOlur') + ';return { tabloGrafik, tgSayi };')(arr, txt);
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const VG = cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const K = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', SA + BV + VG + ';return { bvKur, bvBulgu, kbKur, kbBulgu, kbKimlik, vgIstek, vgBulgu };')(arr, ICERIK, titleOf, G.chartVals);
const fx = (k, f) => { const d = kopya(FX[k].deste); d.updated = GUN; d.butunluk = K.bvKur(FX[k].not); if (f) f(d); return d; };
const bul = (fn, d) => { const b = []; const p0 = fn(d, b); return { p0, b, kod: (c, n) => b.filter((z) => z.code === c && (n === undefined || z.slide === n)), at: b.map((z) => z.severity[0] + ':' + z.code + '@' + z.slide) }; };
const mini = (els, not, ek) => Object.assign({ title: 't', lang: 'tr', updated: GUN, kaynaklar: [], butunluk: K.bvKur(not || ''), slides: [{ id: 's0', lay: 'cover', els: [{ id: 'h0', type: 'h', text: 'Kapak' }] }, { id: 's1', lay: 'chart', els: els }] }, ek || {});
const graf = (c, id) => ({ id: id || 'g', type: 'chart', x: 60, y: 120, w: 520, h: 330, chart: c });
const baslik = (t) => ({ id: 'h', type: 'h', text: t });

test('B1 (3·17) grafik yardımcıları: boş/null/metin değer null (0 değil); sayım yalnız dolu; chartEl birim/ad/köken/seri taşır', () => {
  assert.deepEqual(G.chartVals({ data: [10.9, null, '', '19,8', 'yok', 0] }), [10.9, null, null, 19.8, null, 0]);
  assert.equal(G.chartSay({ data: [1, null, 2] }), 2); assert.equal(G.chartSay({ data: [null, ''] }), 0);
  const e = G.chartEl({ type: 'line', labels: ['Q1', 'Q2'], data: [240, null], unit: 'bin USD', name: 'Gelir', kaynak: 'kullanici', series: [{ ad: 'LTV', birim: 'USD', data: [900, 980] }, { ad: 'CAC', birim: 'USD', data: [300, 276] }] });
  assert.deepEqual(e.data, [240, null]); assert.equal(e.unit, 'bin USD'); assert.equal(e.name, 'Gelir'); assert.equal(e.kaynak, 'kullanici'); assert.equal(e.series.length, 2);
  assert.deepEqual(G.chartYilBosluk(['2022', '2024']), [2023]); assert.deepEqual(G.chartYilBosluk(['Q1', 'Q2']), []);
});

test('B2 (3·16·17) chartSVG: eksik değer "— veri yok" (çubuk/nokta yok), birim eksen başlığında, atlanan yıl notu + kesik çizgi; uzun kategori iki satır, kesilmez', () => {
  const s = G.chartSVG({ type: 'bar', labels: ['2022', '2023', '2024'], data: [10.9, null, 19.8], unit: 'GW' }, 520, 330);
  assert.equal((s.match(/<text data-bos/g) || []).length, 1); assert.ok(/data-birim[^>]*>GW</.test(s)); assert.equal((s.match(/<rect /g) || []).length, 2, 'iki çubuk; null için çubuk yok');
  assert.ok(!/>0</.test(s.replace(/<line[^>]*\/><text[^>]*>[^<]*<\/text>/g, '')), 'değer etiketlerinde 0 yok');
  const y = G.chartSVG({ type: 'line', labels: ['2015', '2020', '2025'], data: [1, 2, 3] }, 520, 330);
  assert.ok(/data-not[^>]*>yalnız verisi olan yıllar</.test(y) && /stroke-dasharray/.test(y), 'ara yıllar uydurulmaz; boşluk söylenir');
  assert.ok(!/2016|2017|2018|2019/.test(y), '11 yıllık seri izlenimi yok');
  const u = G.chartSVG({ type: 'bar', labels: ['Kuzey Amerika ve Avrupa pazarı', 'Asya Pasifik bölgesi toplam'], data: [5, 7] }, 520, 330);
  const sp = (u.match(/<tspan[^>]*>([^<]*)<\/tspan>/g) || []).map((x) => x.replace(/<[^>]+>/g, ''));
  assert.equal(sp.length, 4); assert.ok(sp.every((x) => x.length <= 16), sp.join('|')); assert.ok(sp.join(' ').includes('Kuzey Amerika'));
});

test('B3 (6·8) çok seri: aynı birim birlikte + açıklama; farklı birim aynı eksene konmaz, "ayrı birim" diye söylenir', () => {
  const c = { type: 'line', labels: ['Q1', 'Q2', 'Q3', 'Q4'], data: [900, 980, 1080, 1185], unit: 'USD', series: [{ ad: 'LTV', birim: 'USD', data: [900, 980, 1080, 1185] }, { ad: 'CAC', birim: 'USD', data: [300, 276, 270, 250] }, { ad: 'Gelir', birim: 'bin USD', data: [240, 275, 310, 360] }] };
  const S = G.chartSeri(c); assert.deepEqual(S.ser.map((x) => x.ad), ['LTV', 'CAC']); assert.deepEqual(S.ayri, ['Gelir (bin USD)']);
  const s = G.chartSVG(c, 520, 330); assert.equal((s.match(/data-lejant/g) || []).length, 2); assert.ok(/ayrı birim: Gelir \(bin USD\)/.test(s)); assert.ok(!/>360</.test(s), 'gelir değerleri çizilmez');
});

test('B4 (4·6·7) tabloGrafik: C tablosundan yalnız aynı birimli seri; LTV/CAC (birimsiz oran) ve USD serileri gelirle aynı eksene konmaz; belirsiz "1.185" tahmin edilmez', () => {
  const t = YAZAR_C.slides[1].table, r = TG.tabloGrafik(t);
  assert.deepEqual(r.data.labels, ['Q1', 'Q2', 'Q3', 'Q4']); assert.equal(r.data.name, 'Gelir'); assert.equal(r.data.unit, 'bin USD'); assert.deepEqual(r.data.data, [240, 275, 310, 360]);
  assert.ok(!r.data.series, 'tek birimli tek seri'); assert.ok(/LTV \(USD\)/.test(r.not) && /CAC \(USD\)/.test(r.not) && /LTV\/CAC/.test(r.not), r.not);
  assert.equal(TG.tgSayi('1.185'), undefined); assert.equal(TG.tgSayi('1,185'), undefined); assert.equal(TG.tgSayi('4,74'), 4.74); assert.equal(TG.tgSayi('—'), null);
  const b = TG.tabloGrafik({ headers: ['Ölçüt', 'Q1', 'Q2'], rows: [['LTV (USD)', '1.185', '980']] }); assert.equal(b, null, 'belirsiz binlik ayırıcılı seri grafiğe çevrilmez');
  /* LTV/CAC = LTV ÷ CAC (tablodaki değerler doğru) */
  t.rows[3].slice(1).forEach((v, i) => assert.equal((+t.rows[1][i + 1] / +t.rows[2][i + 1]).toFixed(2), v.replace(',', '.')));
});

test('B5 vgIstek: grafik/tablo isteği; olumsuz cümle istek değil; "sistem"/"yapmak" yanlış olumsuzluk değil', () => {
  assert.deepEqual(K.vgIstek(NOT_C), ['tablo', 'grafik']);
  assert.deepEqual(K.vgIstek(FX.B.not), ['grafik']);
  assert.deepEqual(K.vgIstek('Grafik kullanma. Tablo istemiyorum.'), []);
  assert.deepEqual(K.vgIstek('No chart please; add a table'), ['tablo']);
  assert.deepEqual(K.vgIstek('Sistem verisini grafikle göster'), ['grafik']); assert.deepEqual(K.vgIstek('Tablo yapmak için veri ekle'), ['tablo']);
  assert.deepEqual(K.bvKur(NOT_C).gorselIstek, ['tablo', 'grafik'], 'künyeye yazılır');
});

test('B6 (2) istek yoksa grafik zorunlu değil: REQUESTED_VISUAL_MISSING yalnız açık istekte (uyarı)', () => {
  const d = mini([baslik('Gelir'), { id: 'u', type: 'ul', text: 'Gelir arttı' }], 'Kurgusal şirket; kısa anlat.');
  assert.equal(bul(K.vgBulgu, d).kod('REQUESTED_VISUAL_MISSING').length, 0);
  const r = bul(K.vgBulgu, mini([baslik('Gelir'), { id: 'u', type: 'ul', text: 'Gelir arttı' }], 'Gelir grafiği ekle; tabloyla göster.'));
  assert.equal(r.kod('REQUESTED_VISUAL_MISSING').length, 1, 'tek bulgu, iki görsel'); assert.ok(/grafik ve tablo|tablo ve grafik/.test(r.b[0].why), r.b[0].why); assert.ok(r.b.every((z) => z.severity === 'warning')); assert.equal(r.p0, 0);
  assert.equal(bul(K.vgBulgu, mini([baslik('Gelir'), graf({ type: 'line', labels: ['Q1', 'Q2'], data: [1, 2], unit: 'bin USD' })], 'Gelir grafiği ekle.')).kod('REQUESTED_VISUAL_MISSING').length, 0);
});

test('B6b #78 Q-19: karar matrisi ve adım adım süreç istenen görseldir; konu adı ("yetki matrisi") istek değil; dolu tablo / numaralı adımlar karşılar', () => {
  assert.deepEqual(K.vgIstek('Include risks, a decision matrix and next steps.'), ['matris']);
  assert.deepEqual(K.vgIstek('Karar matrisi oluştur; her ölçütü üç platform için yaz.'), ['matris']);
  assert.deepEqual(K.vgIstek('Adım adım süreç ve öz değerlendirme listesi olsun.'), ['surec']);
  assert.deepEqual(K.vgIstek('Show a step-by-step process and a comparison table'), ['tablo', 'surec']);
  assert.deepEqual(K.vgIstek('Yetki matrisinin güncel tutulması önemlidir. Süreç yönetimi anlat.'), [], 'konu adı ve "süreç" tek başına istek değil');
  assert.deepEqual(K.vgIstek('Karar matrisi kullanma.'), [], 'olumsuz cümle');
  const dk = (sl, not) => ({ title: 't', lang: 'tr', updated: GUN, kaynaklar: [], butunluk: K.bvKur(not), slides: [{ id: 's0', lay: 'cover', els: [{ id: 'h0', type: 'h', text: 'Kapak' }] }].concat(sl) });
  const ul = (t, o) => Object.assign({ id: 's' + t.length, lay: 'list', els: [baslik('Süreç'), { id: 'u', type: 'ul', text: t }] }, o || {});
  const tb = (h, r) => ({ id: 'st', lay: 'table', els: [baslik('Matris'), { id: 'tb', type: 'table', table: { headers: h, rows: r } }] });
  const N = 'Karar matrisi ve adım adım süreç olsun.', eks = (d) => (bul(K.vgBulgu, d).kod('REQUESTED_VISUAL_MISSING')[0] || {}).why || '';
  assert.match(eks(dk([ul('Hazırlık\nUygulama\nDeğerlendirme')], N)), /karar matrisi ve adım adım süreç/, 'ikisi de yok');
  assert.equal(eks(dk([ul('Adım 1: Gözlük tak\nAdım 2: Etiketi oku\nAdım 3: Atığı ayır'), tb(['Ölçüt', 'A', 'B'], [['Maliyet', 'Düşük', 'Yüksek'], ['Risk', 'Orta', 'Düşük']])], N)), '', 'numaralı adımlar + 3 sütunlu dolu tablo karşılar');
  assert.equal(eks(dk([ul('1. Gözlük tak\n2. Etiketi oku\n3) Atığı ayır'), tb(['Ölçüt', 'A', 'B'], [['Maliyet', 'Düşük', 'Yüksek'], ['Risk', 'Orta', 'Düşük']])], N)), '', '"1." / "3)" numaralandırma');
  assert.equal(eks(dk([ul('Hazırlık', { v: 8 }), tb(['Ölçüt', 'A', 'B'], [['Maliyet', 'Düşük', 'Yüksek'], ['Risk', 'Orta', 'Düşük']])], N)), '', 'sıralı düzen (list:8) süreçtir');
  assert.match(eks(dk([ul('Adım 1: a\nAdım 2: b\nAdım 3: c'), tb(['Ölçüt', 'A'], [['Maliyet', 'Düşük'], ['Risk', 'Orta']])], N)), /^talimatta karar matrisi istendi/, 'tek seçenekli tablo matris değil');
  assert.match(eks(dk([ul('Adım 1: a\n2023 verisi\nAdım 3: c'), tb(['Ölçüt', 'A', 'B'], [['Maliyet', 'Düşük', 'Yüksek'], ['Risk', 'Orta', 'Düşük']])], N)), /adım adım süreç/, 'adımlardan biri numarasız');
  assert.ok(bul(K.vgBulgu, dk([ul('a\nb\nc')], N)).b.every((z) => z.severity === 'warning'), 'yalnız uyarı');
  /* mutantlar: matris/süreç denetimi kaldırılırsa eksik görsel söylenmez */
  const VGm = VG.replace("(g === 'matris' && !matrisVar) || (g === 'surec' && !surecVar)", 'false'), Km = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', SA + BV + VGm + ';return { bvKur, vgBulgu };')(arr, ICERIK, titleOf, G.chartVals);
  assert.notEqual(VGm, VG); assert.equal(bul(Km.vgBulgu, dk([ul('a\nb\nc')], N)).kod('REQUESTED_VISUAL_MISSING').length, 0, 'mutant öldü');
  const VGn = VG.replace('return L.length >= 3 && L.every', 'return L.length >= 3 || L.every'), Kn = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', SA + BV + VGn + ';return { bvKur, vgBulgu };')(arr, ICERIK, titleOf, G.chartVals);
  assert.notEqual(VGn, VG); assert.doesNotMatch((bul(Kn.vgBulgu, dk([ul('Hazırlık\nUygulama\nDeğerlendirme')], 'Adım adım süreç olsun.')).kod('REQUESTED_VISUAL_MISSING')[0] || {}).why || '', /süreç/, 'mutant: numarasız liste süreç sayılır');
});

test('B7 (3·8·17) vgBulgu: "veri yok" denen dönem 0 çizilirse ZERO_FOR_MISSING; etiketlerde iki birim MIXED_UNIT_AXIS (hata); birimsiz grafik AXIS_UNIT_MISSING (uyarı)', () => {
  const z = bul(K.vgBulgu, mini([baslik('Güneş kurulu gücü (GW)'), graf({ type: 'bar', labels: ['2022', '2023', '2024'], data: [10.9, 0, 19.8], unit: 'GW' }), { id: 'u', type: 'ul', text: '2023 için veri yok' }]));
  assert.equal(z.kod('ZERO_FOR_MISSING').length, 1, z.at.join(' ')); assert.equal(z.kod('ZERO_FOR_MISSING')[0].severity, 'warning');
  const n = bul(K.vgBulgu, mini([baslik('Güneş kurulu gücü (GW)'), graf({ type: 'bar', labels: ['2022', '2023', '2024'], data: [10.9, null, 19.8], unit: 'GW' }), { id: 'u', type: 'ul', text: '2023 için veri yok' }]));
  assert.equal(n.b.length, 0, 'null doğru gösterim: ' + n.at.join(' '));
  const m = bul(K.vgBulgu, mini([baslik('Q4'), graf({ type: 'bar', labels: ['Gelir (bin USD)', 'LTV (USD)'], data: [360, 1185] })]));
  assert.equal(m.kod('MIXED_UNIT_AXIS')[0].severity, 'error'); assert.equal(m.p0, 1);
  const a = bul(K.vgBulgu, mini([baslik('Büyüme'), graf({ type: 'bar', labels: ['A', 'B'], data: [3, 4] })]));
  assert.equal(a.kod('AXIS_UNIT_MISSING').length, 1); assert.equal(a.kod('AXIS_UNIT_MISSING')[0].severity, 'warning');
  assert.equal(bul(K.vgBulgu, mini([baslik('Pay'), graf({ type: 'pie', labels: ['A', 'B'], data: [3, 4] })])).kod('AXIS_UNIT_MISSING').length, 0, 'pasta tek eksen değil');
});

test('B8 (9·10) USER_DATA_CITED yalnız gerçek (sentetik olmayan) destede, kullanıcı grafiğine atıf varsa; sentetik desteye uyarı yok, köken korunur', () => {
  const c = { type: 'line', labels: ['Q1', 'Q2'], data: [240, 275], unit: 'bin USD', kaynak: 'kullanici' };
  const r = bul(K.vgBulgu, mini([baslik('Gelir'), graf(c), { id: 'u', type: 'ul', text: 'Gelir arttı [1]' }], 'Gelir grafiği ekle: Q1 240, Q2 275.'));
  assert.equal(r.kod('USER_DATA_CITED').length, 1); assert.equal(r.kod('USER_DATA_CITED')[0].severity, 'warning');
  const s = bul(K.vgBulgu, mini([baslik('Gelir'), graf(c), { id: 'u', type: 'ul', text: 'Gelir arttı [1]' }], NOT_C));
  assert.equal(s.kod('USER_DATA_CITED').length, 0, 'sentetik destede #68 SYNTHETIC_CITED işi');
  assert.equal(bul(K.vgBulgu, mini([baslik('Gelir'), graf(c), { id: 'u', type: 'ul', text: 'Gelir arttı' }], 'Gelir grafiği ekle.')).kod('USER_DATA_CITED').length, 0, 'atıfsız: bulgu yok');
  const k = K.kbKimlik(fx('C')); assert.ok(k.length && k.every((x) => x.provenance !== 'source' || x.provenance === undefined), 'kurgusal: dış kaynak kökeni yok');
});

test('B9 (5·7·11·12·18) #68/#69 korunur: Q4 kaybı DATA_TABLE_INCOMPLETE (P0), toplam→yıllık CUMULATIVE_AS_ANNUAL, 2025 gerçekleşeni hedef → uyarı, 46,66 °C yüzey; #71 bunlara dokunmaz', () => {
  const c = bul(K.kbBulgu, fx('C')); const z = c.kod('DATA_TABLE_INCOMPLETE'); assert.equal(z.length, 1, c.at.join(' ')); assert.equal(z[0].severity, 'error'); assert.ok(/Q4/.test(z[0].why));
  const tam = bul(K.kbBulgu, fx('C', (d) => { const tb = d.slides[5].els.filter((e) => e.type === 'table')[0].table; tb.headers.push('Q4'); tb.rows[0].push('1185'); tb.rows[1].push('250'); tb.rows[2].push('4.74'); }));
  assert.equal(tam.kod('DATA_TABLE_INCOMPLETE').length, 0); assert.equal(tam.kod('CALCULATION_MISMATCH').length, 0, 'LTV/CAC doğru');
  const yan = bul(K.kbBulgu, fx('C', (d) => { const tb = d.slides[5].els.filter((e) => e.type === 'table')[0].table; tb.headers.push('Q4'); tb.rows[0].push('1185'); tb.rows[1].push('250'); tb.rows[2].push('5.10'); }));
  assert.ok(yan.kod('CALCULATION_MISMATCH').length >= 1, 'yanlış oran: ' + yan.at.join(' '));
  const IB = JSON.parse(read('tests/fixtures/icerik-butunlugu-B.json')), ib = kopya(IB.deste); ib.butunluk = K.bvKur(IB.not);
  const b = bul(K.bvBulgu, ib); assert.ok(b.kod('CUMULATIVE_AS_ANNUAL').length >= 1, b.at.join(' '));
  const b2 = bul(K.kbBulgu, fx('B')); assert.ok(b2.kod('UNSUPPORTED_NUMERIC_CLAIM').some((x) => /dönem geçti/.test(x.why)), b2.at.join(' '));
  const a = K.kbKimlik(fx('A')).filter((x) => /46,66/.test(String(x.value)) || x.value === 46.66); assert.ok(a.length && a.every((x) => x.measurement_scope === 'surface'), JSON.stringify(a));
  /* #71 kodları #68/#69 kodlarının yerini almaz; teknik önek yok (T2) */
  ['REQUESTED_VISUAL_MISSING', 'AXIS_UNIT_MISSING', 'MIXED_UNIT_AXIS', 'ZERO_FOR_MISSING', 'USER_DATA_CITED'].forEach((k) => { assert.ok(ICERIK[k] && QA_ONERI[k], k); assert.ok(!/^(?:DECK|SLIDE|PLACEHOLDER|EL|LAYOUT|CHART|TABLE|IMG|CREDIT|TEXT|FONT|REFS|FALLBACK|SNAPSHOT|EXPORT|PDF)_/.test(k)); });
  ['DATA_TABLE_INCOMPLETE', 'SERIES_PERIOD_MISSING', 'SERIES_VALUE_CHANGED', 'VISUAL_DATA_MISMATCH'].forEach((k) => assert.ok(ICERIK[k], k));
});

test('B10 QA içeriğe dokunmaz: vgBulgu/kbBulgu sonrası deste birebir aynı; benchmark destelerinde #71 yanlış pozitif yok', () => {
  ['A', 'B', 'C'].forEach((k) => { const d = fx(k), once = JSON.stringify(d); const r = bul(K.vgBulgu, d); K.kbBulgu(d, []); assert.equal(JSON.stringify(d), once, k);
    assert.equal(r.kod('ZERO_FOR_MISSING').length + r.kod('MIXED_UNIT_AXIS').length + r.kod('USER_DATA_CITED').length, 0, k + ': ' + r.at.join(' ')); });
  /* B fixture'ında istenen yıllık seri grafikle gösterilmiş (2022/2024 GW): istek karşılandı */
  assert.equal(bul(K.vgBulgu, fx('B')).kod('REQUESTED_VISUAL_MISSING').length, 0);
});

test('B11 kaynak sözleşmesi: sunucu TB_SUTUN 6 / TB_SATIR 8 = istemci TB_SATIR; PPTX boş hücre "gap" + eksen başlığı; null filtreyle atılmaz', () => {
  const srv = read('supabase/functions/sunum-research/index.ts');
  assert.match(srv, /const TB_SUTUN = 6, TB_SATIR = 8/); assert.match(ink, /var TB_SATIR = 8;/);
  assert.ok(!/chart\.values\.map\(Number\)\.filter/.test(srv), 'null değer filtreyle kaydırılmaz');
  assert.match(ink, /displayBlanksAs: 'gap'/); assert.match(ink, /valAxisTitle/);
  assert.match(ink, /p0 \+= typeof vgBulgu === 'function' \? vgBulgu\(d, out\.bulgu\) : 0;/);
});

/* ---------- D: #71-R1 çok serili grafikte her seri ayrı denetlenir ---------- */
const NOT4 = 'Yalnız Q1-Q4: gelir USD 240/275/310/360; gider USD 200/210/220/230; cac USD 300/276/270/250; ltv USD 900/980/1080/1185';
const S4 = [['Gelir', [240, 275, 310, 360]], ['Gider', [200, 210, 220, 230]], ['CAC', [300, 276, 270, 250]], ['LTV', [900, 980, 1080, 1185]]];
/* çok serili grafik: data = ilk seri (sunucu seriesOf / chartEl gibi); f ile seriler bozulur */
const cok = (ss, f, ek) => { const S = kopya(ss).map(([ad, d, b]) => ({ ad, birim: b || 'USD', data: d })); if (f) f(S);
  return graf(Object.assign({ type: 'bar', labels: ['Q1', 'Q2', 'Q3', 'Q4'], unit: 'USD', name: S[0].ad, data: S[0].data.slice(), series: S }, ek || {})); };
const tum = (d) => { const b = [], p0 = K.bvBulgu(d, b) + K.kbBulgu(d, b) + K.vgBulgu(d, b); return { p0, b, kod: (c) => b.filter((z) => z.code === c), at: b.map((z) => z.severity[0] + ':' + z.code + '@' + z.slide + ' ' + (z.why || '')) }; };
const dd = (el, not, ekEls, ek) => mini([baslik('Birim ekonomisi (USD)')].concat(ekEls || [], [el]), not || NOT4, ek);
const RV = ['SERIES_VALUE_CHANGED', 'DATA_TABLE_INCOMPLETE', 'METRIC_MISLABELED', 'UNIT_CHANGED', 'ZERO_FOR_MISSING', 'UNSUPPORTED_NUMERIC_CLAIM', 'VISUAL_DATA_MISMATCH', 'SYNTHETIC_CITED', 'USER_DATA_CITED', 'MIXED_UNIT_AXIS', 'AXIS_UNIT_MISSING'];
const temiz = (r, ad) => assert.deepEqual(r.b.filter((z) => RV.includes(z.code)).map((z) => z.code), [], ad + ': ' + r.at.join(' | '));

test('D1 (R1) tek serili grafik değişmedi: doğru seri bulgusuz; değer/dönem hatası eski iletiyle; benchmark destelerinde kod listesi aynı', () => {
  const tek = (data, lab) => mini([baslik('Gelir (USD)'), graf({ type: 'bar', labels: lab || ['Q1', 'Q2', 'Q3', 'Q4'], data })], NOT4);
  temiz(tum(tek([240, 275, 310, 360])), 'doğru');
  const v = tum(tek([240, 275, 999, 360])); assert.deepEqual(v.kod('SERIES_VALUE_CHANGED').map((z) => z.why), ['gelir Q3: grafikte 999, verilen 310']); assert.equal(v.p0, 1);
  const q = tum(tek([240, 275, null, 360])); assert.deepEqual(q.kod('DATA_TABLE_INCOMPLETE').map((z) => z.why), ['grafikte Q3 yok (GELIR)']);
  /* önceki sürümle (git HEAD, R1 öncesi) karşılaştırıldı: 6 fixture + 6 tek seri vakada bulgular birebir (rapor §4) */
  const L = { A: 'SECTION_DROPPED,UNSUPPORTED_NUMERIC_CLAIM,UNSUPPORTED_NUMERIC_CLAIM,CALCULATION_MISMATCH', B: 'SECTION_DROPPED,NOTES_FACT_CONFLICT,SERIES_PERIOD_MISSING,UNSUPPORTED_NUMERIC_CLAIM,SERIES_PERIOD_MISSING,UNSUPPORTED_NUMERIC_CLAIM,REQUESTED_SOURCE_MISSING', C: 'SECTION_DROPPED,DATA_TABLE_INCOMPLETE,CLAIM_SCOPE_TOO_BROAD' };
  ['A', 'B', 'C'].forEach((k) => assert.equal(tum(fx(k)).b.map((z) => z.code).join(','), L[k], k));
});

test('D2 (R1) iki seri: yalnız ikinci serinin değeri değişti → SERIES_VALUE_CHANGED (P0) ikinci seriyi adıyla söyler; ilk seri doğru diye geçmez', () => {
  const r = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data[1] = 215; })));
  const z = r.kod('SERIES_VALUE_CHANGED'); assert.equal(z.length, 1, r.at.join(' | ')); assert.equal(z[0].severity, 'error'); assert.equal(z[0].why, 'gider Q2: grafikte 215, verilen 210'); assert.ok(r.p0 >= 1);
  /* R1 öncesi: kbNoktalar yalnız c.data (ilk seri) okuyordu ve başlıktaki iki ad (gelir+gider değil) seriAd'ı boşaltıyordu → bulgu yoktu */
});

test('D3 (R1) ikinci seri dönem kaybeder (null ya da kısa veri) → DATA_TABLE_INCOMPLETE yalnız o seri için', () => {
  const a = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data[2] = null; })));
  assert.deepEqual(a.kod('DATA_TABLE_INCOMPLETE').map((z) => z.why), ['grafikte Q3 yok (GIDER)'], a.at.join(' | '));
  const b = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data = S[1].data.slice(0, 3); })));
  assert.deepEqual(b.kod('DATA_TABLE_INCOMPLETE').map((z) => z.why), ['grafikte Q4 yok (GIDER)'], b.at.join(' | '));
  assert.equal(b.kod('SERIES_VALUE_CHANGED').length, 0, 'kalan değerler doğru');
  /* eklenen dönem: talimatta Q4 yok, grafik uydurmuş → uyarı (belirsiz: seri Q2'den başlıyor olabilir) */
  const c = tum(dd(cok([['Gelir', [240, 275, 310, 360]], ['Gider', [200, 210, 220, 230]]]), 'Yalnız Q1-Q4: gelir USD 240/275/310/360; gider USD 200/210/220'));
  const u = c.kod('UNSUPPORTED_NUMERIC_CLAIM'); assert.equal(u.length, 1, c.at.join(' | ')); assert.equal(u[0].severity, 'warning'); assert.match(u[0].why, /^gider Q4: grafikte 230, talimatta bu dönem için değer yok/);
});

test('D4 (R1) ikinci seride null→0: verisi olmayan dönem 0 → ZERO_FOR_MISSING tek bulgu (#69 + #71 yinelenmez); verilen değer 0 olursa SERIES_VALUE_CHANGED', () => {
  const N3 = 'Yalnız Q1-Q4: gelir USD 240/275/310/360; gider USD 200/210/220';
  const a = tum(dd(cok([['Gelir', [240, 275, 310, 360]], ['Gider', [200, 210, 220, 0]]]), N3, [{ id: 't', type: 't', text: 'Q4 gider verisi yok.' }]));
  const z = a.kod('ZERO_FOR_MISSING'); assert.equal(z.length, 1, a.at.join(' | ')); assert.match(z[0].why, /gider Q4: grafikte 0/); assert.equal(z[0].severity, 'warning');
  /* yalnız #71 yolu (talimatta seri yok, metin "veri yok" diyor): ikinci seri de taranır, gerekçede serinin adı */
  const v = bul(K.vgBulgu, dd(cok([['Gelir', [240, 275, 310, 360]], ['Gider', [200, 210, 220, 0]]]), '', [{ id: 't', type: 't', text: 'Q4 gider verisi yok.' }]));
  assert.deepEqual(v.kod('ZERO_FOR_MISSING').map((x) => x.why), ['Gider Q4: grafikte 0, destede "veri yok"']);
  const b = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data[3] = 0; })));
  assert.deepEqual(b.kod('SERIES_VALUE_CHANGED').map((x) => x.why), ['gider Q4: grafikte 0, verilen 230'], b.at.join(' | '));
});

test('D5 (R1) ikinci seri yanlış birim → UNIT_CHANGED (P0); "bin" düşmüş ama değerler ×1000 ise bulgu yok; tanınmayan birim karşılaştırılmaz', () => {
  const a = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].birim = '%'; })));
  assert.deepEqual(a.kod('UNIT_CHANGED').map((z) => z.why), ['gider: grafikte “%”, verilen “USD”'], a.at.join(' | ')); assert.equal(a.kod('UNIT_CHANGED')[0].severity, 'error');
  const b = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].birim = 'bin USD'; }))); assert.equal(b.kod('UNIT_CHANGED').length, 1, '×1000 iddiası: ' + b.at.join(' | '));
  const NB = 'Yalnız Q1-Q4: gelir bin USD 240/275/310/360; gider bin USD 200/210/220/230';
  const c = tum(dd(cok([['Gelir', [240, 275, 310, 360], 'bin USD'], ['Gider', [200000, 210000, 220000, 230000], 'USD']], null, { unit: 'bin USD' }), NB));
  assert.equal(c.kod('UNIT_CHANGED').length + c.kod('SERIES_VALUE_CHANGED').length, 0, 'USD ×1000 = bin USD: ' + c.at.join(' | '));
  const d = tum(dd(cok([['Gelir', [240, 275, 310, 360], 'bin USD'], ['Gider', [200, 210, 220, 230], 'USD']], null, { unit: 'bin USD' }), NB));
  assert.deepEqual(d.kod('UNIT_CHANGED').map((z) => z.why), ['gider: grafikte “USD”, verilen “bin USD”'], d.at.join(' | '));
  const e = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].birim = 'adet'; }))); assert.equal(e.kod('UNIT_CHANGED').length, 0, 'tanınmayan birim → karşılaştırma yok');
});

test('D6 (R1) dört seri: her seri ayrı denetlenir (yalnız k. seri bozulunca bulgu yalnız onu söyler); karışan seri METRIC_MISLABELED; sırasız dönem uyarı', () => {
  const ad = ['gelir', 'gider', 'cac', 'ltv'];
  for (let k = 0; k < 4; k++) {
    const r = tum(dd(cok(S4, (S) => { S[k].data[k] += 7; if (k === 0) { /* data = ilk seri */ } })));
    const z = r.kod('SERIES_VALUE_CHANGED'); assert.equal(z.length, 1, k + ': ' + r.at.join(' | '));
    assert.ok(z[0].why.startsWith(ad[k] + ' Q' + (k + 1) + ':'), z[0].why); ad.filter((a, j) => j !== k).forEach((a) => assert.ok(!z[0].why.includes(a + ' Q'), a));
  }
  const hep = tum(dd(cok(S4, (S) => S.forEach((x, k) => { x.data[k] += 7; })))).kod('SERIES_VALUE_CHANGED');
  assert.equal(hep.length, 1, 'öğe başına kod bir kez'); assert.deepEqual(hep[0].why.split('; ').map((w) => w.split(' ')[0]), ad, hep[0].why);
  /* ilk seri c.data'dan da okunur: c.data bozuk, series[0] doğru → yine bulgu yok değil, seri verisi esas */
  const m = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data = S4[0][1].slice(); })));
  assert.deepEqual(m.kod('METRIC_MISLABELED').map((z) => z.why), ['grafikte “Gider” serisi gelir değerlerini taşıyor'], m.at.join(' | ')); assert.equal(m.kod('SERIES_VALUE_CHANGED').length, 0, 'karışma ayrı söylenir');
  const sir = (d) => cok(S4.slice(0, 2), (S) => S.forEach((x) => { x.data = [0, 2, 1, 3].map((j) => x.data[j]); }), { labels: ['Q1', 'Q3', 'Q2', 'Q4'] });
  const o = tum(dd(sir())); assert.equal(o.kod('SERIES_VALUE_CHANGED').length, 0, 'değerler dönemleriyle doğru'); assert.deepEqual(o.kod('VISUAL_DATA_MISMATCH').map((z) => [z.severity, z.why]), [['warning', 'grafik dönemleri sırasız: Q1, Q3, Q2, Q4']]);
  const p = tum(dd(cok(S4.slice(0, 2), null, { labels: ['Q1', 'Q3', 'Q2', 'Q4'] }))); assert.ok(p.kod('SERIES_VALUE_CHANGED').length === 1, 'konumla eşlenmiş değer dönemle tutmaz: ' + p.at.join(' | '));
});

test('D7 (R1) bütün seriler doğru → yanlış pozitif yok; kullanıcı serisi olmayan / adı tam tutmayan ("Hedef CAC") seri denetlenmez; köken: sentetik atıf, kullanıcı verisine atıf', () => {
  temiz(tum(dd(cok(S4.slice(0, 2)))), '2 seri');
  temiz(tum(dd(cok(S4))), '4 seri');
  temiz(tum(dd(cok([['Gelir (USD)', [240, 275, 310, 360]], ['Gider (USD)', [200, 210, 220, 230]]]))), 'adda birim parantezi');
  temiz(tum(dd(cok([['CAC', [300, 276, 270, 250]], ['Hedef CAC', [290, null, 260, 240]], ['Rakip LTV', [850, 900, 950, 1000]], ['LTV', [900, 980, 1080, 1185]]]))), 'kullanıcı dışı seriler');
  temiz(tum(dd(cok([['Türkiye', [3, 4, 5, 6]], ['AB', [2, 3, 4, 5]]], null, { labels: ['2022', '2020', '2024', '2021'], unit: '%' }), '')), 'talimatsız dış seri, sırasız yıllar');
  temiz(tum(dd(cok(S4.slice(0, 2), null, { labels: ['Kuzey', 'Güney', 'Doğu', 'Batı'] }))), 'dönemsiz kategoriler');
  /* sentetik deste: kullanıcı serisi grafiğin kendi kanıtıyla web kaynağına bağlı → SYNTHETIC_CITED (#68 kodu); kanıt yoksa yok */
  const NS = 'Şirket ve veri kurgusal. ' + NOT4, g = cok(S4.slice(0, 2)); g.iddia = [{ cid: 'c1', text: 'x', kanit: [{ sid: 'k1', pid: 'p1' }] }];
  assert.deepEqual(tum(dd(g, NS)).kod('SYNTHETIC_CITED').map((z) => z.why), ['kurgusal gelir serisi web kaynağına bağlı; kurgusal gider serisi web kaynağına bağlı']);
  temiz(tum(dd(cok(S4.slice(0, 2)), NS)), 'sentetik, kanıtsız');
  /* gerçek deste: bütün seriler birebir talimattan, grafik "kullanici" işaretsiz, asetatta atıf → USER_DATA_CITED uyarı (tek); işaretliyse #71 söyler, yinelenmez */
  const at = [{ id: 't', type: 't', text: 'Kaynak: sektör raporu [1].' }];
  const u1 = tum(dd(cok(S4.slice(0, 2)), null, at)); assert.deepEqual(u1.kod('USER_DATA_CITED').map((z) => z.severity), ['warning'], u1.at.join(' | '));
  const u2 = tum(dd(cok(S4.slice(0, 2), null, { kaynak: 'kullanici' }), null, at)); assert.equal(u2.kod('USER_DATA_CITED').length, 1, u2.at.join(' | '));
  const u3 = tum(dd(cok(S4.slice(0, 2), (S) => { S[1].data[0] = 205; }), null, at)); assert.equal(u3.kod('USER_DATA_CITED').length, 0, 'değeri değişen seri kullanıcı verisi sayılmaz');
});

test('D8 (R1) QA çok serili grafiğe/tabloya dokunmaz: bütün D vakalarında deste birebir aynı', () => {
  const V = [dd(cok(S4)), dd(cok(S4, (S) => { S[1].data[1] = 1; S[2].birim = '%'; S[3].data[3] = null; })), dd(cok(S4.slice(0, 2), (S) => { S[1].data = S4[0][1].slice(); })),
    dd(cok([['Gelir', [240, 275, 310, 360]], ['Gider', [200, 210, 220, 0]]]), 'Yalnız Q1-Q4: gelir USD 240/275/310/360; gider USD 200/210/220', [{ id: 't', type: 't', text: 'Q4 gider verisi yok.' }]),
    dd(cok(S4.slice(0, 2)), null, [{ id: 'tb', type: 'table', table: { headers: ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4'], rows: [['Gelir', '240', '275', '310', '360'], ['Gider', '200', '210', '220', '230']] } }])];
  V.forEach((d, i) => { const once = JSON.stringify(d); tum(d); assert.equal(JSON.stringify(d), once, 'vaka ' + i); });
});

test('D9 (R1) editör/PDF çizimi = QA\'nın denetlediği seriler: chartSVG ilk 4 seriyi çizer, kbSeriler de ilk 4\'ü; 5. seri ikisinde de yok; kaynak sözleşmesi', () => {
  const c = cok(S4.concat([['Fazla', [1, 2, 3, 4]]])).chart, s = G.chartSVG(c, 520, 330);
  assert.equal((s.match(/data-lejant/g) || []).length, 4); assert.ok(!/Fazla/.test(s));
  const r = tum(dd(cok(S4.concat([['Gelir', [1, 2, 3, 4]]])))); temiz(r, '5. seri (çizilmez) denetlenmez');
  assert.match(ink, /var kbSeriler = function \(c\)[^\n]*slice\(0, 4\)/); assert.match(ink, /var serP = CSp\.ser\.slice\(0, 4\)/); assert.match(ink, /SR = CS\.ser\.slice\(0, 4\)/);
  assert.ok(!/kbNoktalar\(e, bas\), S = seriAd\(bas\)/.test(ink), 'yalnız ilk seri yolu kalmadı');
});

/* ---------- C: uçtan uca Chrome + gerçek PptxGenJS ---------- */
let CH = null; try { CH = require('./_capraz-duzenek.js'); } catch (e) { CH = null; }
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(ROOT, 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const unzip = (buf) => {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs);
    out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl;
  }
  return out;
};
const xs = (z, k) => (z[k] ? z[k].toString('utf8') : '');
const rels = (x) => { const o = {}; x.replace(/<Relationship ([^>]+?)\/?>/g, (m, a) => { o[(a.match(/Id="([^"]+)"/) || [])[1]] = { t: (a.match(/Target="([^"]+)"/) || [])[1], tip: ((a.match(/Type="([^"]+)"/) || [])[1] || '').split('/').pop() }; return m; }); return o; };
const yol = (dosya, hedef) => (hedef.startsWith('/') ? hedef.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(dosya), hedef)));
const relsOf = (z, dosya) => rels(xs(z, path.posix.join(path.posix.dirname(dosya), '_rels', path.posix.basename(dosya) + '.rels')));
const unesc = (t) => String(t).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
/* <c:pt> olmayan dizin = boş hücre (null); ptCount kadar yer */
const ptler = (x) => { const n = +((x.match(/<c:ptCount val="(\d+)"/) || [])[1] || 0), o = Array(n).fill(null); x.replace(/<c:pt idx="(\d+)">\s*<c:v>([^<]*)<\/c:v>/g, (m, i, v) => { o[+i] = v === '' ? null : v; return m; }); return o; };
const EMU = 9525, SW = 9144000, SH = 5143500;
const asetatlar = (z) => { const P = xs(z, 'ppt/presentation.xml'), PR = relsOf(z, 'ppt/presentation.xml'), ids = []; P.replace(/<p:sldId id="\d+" r:id="([^"]+)"\/>/g, (m, r) => { ids.push(r); return m; }); return ids.map((r) => yol('ppt/presentation.xml', PR[r].t)); };
const pGrafik = (z, t) => { const x = xs(z, t), rr = relsOf(z, t);
  return x.split('<p:graphicFrame>').slice(1).map((b) => b.split('</p:graphicFrame>')[0]).filter((b) => /<c:chart /.test(b)).map((b) => {
    const r = (b.match(/<c:chart [^>]*r:id="([^"]+)"/) || [])[1], cp = rr[r] ? yol(t, rr[r].t) : '', cx = xs(z, cp), cr = cp ? relsOf(z, cp) : {}, emb = Object.values(cr).find((v) => /package/.test(v.tip));
    const xf = (b.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>/) || []).slice(1).map(Number), sers = cx.split('<c:ser>').slice(1).map((s) => s.split('</c:ser>')[0]);
    return { tur: (cx.match(/<c:(barChart|lineChart|pieChart|doughnutChart)>/) || [])[1] || '', bos: (cx.match(/<c:dispBlanksAs val="(\w+)"/) || [])[1] || '', eksen: unesc(((cx.match(/<c:valAx>[\s\S]*?<c:title>([\s\S]*?)<\/c:title>/) || [])[1] || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(),
      gomu: !!(emb && z[yol(cp, emb.t)]), xf, seri: sers.map((s) => ({ ad: unesc((s.match(/<c:tx>[\s\S]*?<c:v>([^<]*)<\/c:v>/) || [])[1] || ''), kat: ptler((s.match(/<c:cat>[\s\S]*?<\/c:cat>/) || [''])[0]).map((v) => (v == null ? v : unesc(v))), deger: ptler((s.match(/<c:val>[\s\S]*?<\/c:val>/) || [''])[0]).map((v) => (v == null ? null : Number(v))) })) }; }); };
const pTablo = (z, t) => xs(z, t).split('<a:tbl>').slice(1).map((b) => b.split('</a:tbl>')[0].split('<a:tr ').slice(1).map((r) => r.split(/<a:tc(?=[ >])/).slice(1).map((c) => unesc((c.match(/<a:t>([^<]*)<\/a:t>/g) || []).map((x) => x.replace(/<\/?a:t>/g, '')).join('')).trim())));
const pMetin = (z, t) => unesc((xs(z, t).match(/<a:t>([^<]*)<\/a:t>/g) || []).map((x) => x.replace(/<\/?a:t>/g, '')).join(' '));

const KANCA = '  window.__K = { qi: qaIcerik, exp: exportPptx, chartSVG: chartSVG };\n';
const govde = (U) => `
  window.currentUserProfile = { department: 'İşletme', full_name: 'Deneme Öğrenci' }; window.print = function () {};
  var K = window.__K, HATALAR = [], LOG = [], Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); }; window.__pptx = [];
  window.addEventListener('error', function (e) { HATALAR.push('hata: ' + String(e.message || e.error).slice(0, 200)); });
  var UY = []; var cw = console.warn; console.warn = function () { UY.push(Array.prototype.map.call(arguments, function (x) { return String(x && x.stack || x).slice(0, 300); }).join(' ')); return cw.apply(console, arguments); };
  var P0 = window.PptxGenJS; if (P0) P0.prototype.writeFile = function (o) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); };
  var F = ${JSON.stringify({ konu: U.konu, not: U.not, sunucu: U.j })};
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; LOG.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') { LOG.push('talimat:' + String(b.instructions || '').length); return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  var J = function (x) { return JSON.parse(JSON.stringify(x)); };
  await sakin();
  await window.axSunumPlot({ topic: F.konu, n: 10 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  var a = Qp('[data-pl-not]'); a.value = F.not; a.dispatchEvent(new Event('input', { bubbles: true })); await bekle(200);
  Qp('[data-pl-go]').click(); await bekle(1500); R.dlg1 = (d.querySelector('[data-plotdlg]') || {}).textContent; var ack = Qp('[data-pl-ack]'); R.ack = !!ack; if (ack) { ack.click(); await bekle(200); } Qp('[data-pl-ok]').click(); await bekle(4000); await dur(1500);
  var D = S.deck(); R.butunluk = J(D.butunluk || null);
  R.ed = D.slides.map(function (s, i) { var h = s.els.filter(function (e) { return e.type === 'h' && e.text; })[0];
    return { i: i, t: h ? h.text : '', src: J(s.src || []), metin: s.els.filter(function (e) { return (e.type === 't' || e.type === 'ul') && e.text && !e.muted; }).map(function (e) { return e.text; }).join(' | '),
      g: s.els.filter(function (e) { return e.type === 'chart' && !e.muted; }).map(function (e) { var svg = K.chartSVG(e.chart || {}, e.w, e.h); return { c: J(e.chart), kutu: [e.x, e.y, e.w, e.h], bos: (svg.match(/data-bos/g) || []).length, birim: /data-birim/.test(svg) }; }),
      tb: s.els.filter(function (e) { return e.type === 'table' && !e.muted; }).map(function (e) { return { t: J(e.table), kutu: [e.x, e.y, e.w, e.h] }; }) }; });
  var once = JSON.stringify(D.slides), q = K.qi(D); R.qa = { durum: q.durum, bulgu: q.bulgu.map(function (z) { return z.severity[0] + ':' + z.code + '@' + z.slide + (z.severity === 'error' ? ' ' + z.why : ''); }) }; R.qaDokunmadi = JSON.stringify(D.slides) === once;
  if (window.PptxGenJS) { var n0 = window.__pptx.length; await K.exp(null); if (window.__pptx.length === n0) await K.exp(null); R.b64 = window.__pptx[window.__pptx.length - 1] || null; }
  d.querySelector('[data-pdf]').click(); await bekle(600); var pb = d.querySelector('[data-print]');
  R.pdf = pb ? Array.prototype.map.call(pb.children, function (p) { return { metin: p.textContent, svg: Array.prototype.map.call(p.querySelectorAll('svg'), function (v) { return Array.prototype.map.call(v.querySelectorAll('text'), function (x) { return x.textContent; }); }),
    tablo: Array.prototype.map.call(p.querySelectorAll('table'), function (t) { return Array.prototype.map.call(t.rows, function (r) { return Array.prototype.map.call(r.cells, function (c) { return c.textContent.trim(); }); }); }) }; }) : null;
  window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print');
  R.inv = LOG; R.hatalar = HATALAR; R.uyari = UY;
`;
let CR = null;
const tarayici = async () => {
  if (CR) return CR;
  if (!CH || !CH.CHROME) return (CR = { atla: 'Chrome bulunamadı (CHROME_BIN)' });
  const { W, sayfa, temizle } = CH.duzenek();
  const kos = (dosya, icerik) => new Promise((res, rej) => { fs.writeFileSync(path.join(W, dosya), icerik);
    execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=180000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href],
      { maxBuffer: 128 << 20, timeout: 420000 }, (e, out) => { if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
        res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
  const bir = async (k) => { const H = CH.yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
    /* B web yolunda: belge kaynağı kaynakçaya girer (sunucu sourceText ile sources:[] döner; istemci web yolunda atfı sources'tan çözer) */
    const U = kopya(URET[k]); if (k === 'B') U.j.sources = [{ id: 1, title: 'Güneş ve rüzgâr raporu (sentetik test belgesi)', url: 'https://ornek.gov.tr/gunes-ruzgar-raporu.pdf', site: 'ornek.gov.tr', date: '2025', apa: 'ornek.gov.tr. (2025). Güneş ve rüzgâr raporu.', parca: [{ metin: DOC_B, rol: 'aday' }] }];
    try { let h = sayfa('ok', H.srv.address().port, 0, govde(U)); assert.equal(h.split('  window.__S = { set:').length, 2); h = h.replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
      if (BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
      const R = await kos('vg-' + k + '.html', h); if (R.hata) throw new Error(k + ' sayfa hatası: ' + R.hata); return R; } finally { H.srv.close(); } };
  try { const [C, B] = await Promise.all([bir('C'), bir('B')]); CR = { C, B }; } finally { temizle(); }
  if (process.env.VG_DEBUG) fs.writeFileSync(process.env.VG_DEBUG, JSON.stringify(CR, (k, v) => (k === 'b64' && v ? v.length : v), 1));
  return CR;
};
const atla = (R, ad, pptx) => { if (R.atla) { console.log('  ATLANDI  ' + ad + ': ' + R.atla + ' — GEÇTİ sayılmadı.'); return true; } if (pptx && !BUNDLE) { console.log('  ATLANDI  ' + ad + ': PPTXGEN_BUNDLE yok — GEÇTİ sayılmadı.'); return true; } return false; };
const edG = (R) => R.ed.flatMap((s) => s.g.map((g) => Object.assign({ asetat: s.i, t: s.t, src: s.src, metin: s.metin }, g)));
const edT = (R) => R.ed.flatMap((s) => s.tb.map((g) => Object.assign({ asetat: s.i, t: s.t }, g)));

test('C1 (1·4·6·10·18) Chrome üretim hattı: C destesinde çeyrek gelir grafiği (kullanıcı kökenli, birimli) + Q1–Q4 tam tablo; karışık birim grafiği yok; QA içerik değiştirmez; künyede istenen görsel', async () => {
  const R = (await tarayici()); if (atla(R, 'C1')) return; const C = R.C;
  assert.deepEqual(C.hatalar, []); assert.ok(C.inv.includes('sunum-research:research') && C.inv.some((x) => /^talimat:[1-9]/.test(x)), C.inv.join(' '));
  assert.deepEqual(C.butunluk.gorselIstek, ['tablo', 'grafik']); assert.equal(C.butunluk.sentetik, true);
  const g = edG(C); assert.ok(g.length >= 1, 'gerçek grafik');
  const gel = g.filter((x) => JSON.stringify(x.c.data) === '[240,275,310,360]'); assert.ok(gel.length >= 1, JSON.stringify(g.map((x) => x.c)));
  gel.forEach((x) => { assert.deepEqual(x.c.labels, ['Q1', 'Q2', 'Q3', 'Q4']); assert.equal(x.c.unit, 'bin USD'); assert.equal(x.c.kaynak, 'kullanici'); assert.ok(x.birim, 'eksende birim'); assert.deepEqual(x.src, []); });
  assert.ok(!g.some((x) => x.c.labels.some((l) => /\(USD\)/.test(l)) && x.c.labels.some((l) => /\(bin USD\)/.test(l))), 'iki birim tek eksende değil');
  const t = edT(C).find((x) => x.t.headers.length === 5); assert.ok(t, JSON.stringify(edT(C).map((x) => x.t.headers)));
  assert.deepEqual(t.t.headers, ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4']); assert.equal(t.t.rows.length, 4); assert.deepEqual(t.t.rows[3], ['LTV/CAC', '3,00', '3,55', '4,00', '4,74']);
  assert.ok(C.qaDokunmadi); assert.ok(!C.qa.bulgu.some((x) => /DATA_TABLE_INCOMPLETE|MIXED_UNIT_AXIS|ZERO_FOR_MISSING|USER_DATA_CITED|REQUESTED_VISUAL_MISSING|SYNTHETIC_CITED/.test(x)), C.qa.bulgu.join(' '));
  [].concat(g.map((x) => x.kutu), edT(C).map((x) => x.kutu)).forEach((k) => assert.ok(k[0] >= 0 && k[1] >= 0 && k[0] + k[2] <= 960 && k[1] + k[3] <= 540, 'asetata sığar: ' + k));
});

test('C2 (13·14·15·9) gerçek PPTX: yerli grafik (lineChart), düzenlenebilir seri/kategori/değer + gömülü çalışma kitabı, eksen başlığı birim; yerli tablo Q1–Q4; PDF = PPTX = editör', async () => {
  const R = (await tarayici()); if (atla(R, 'C2', true)) return; const C = R.C; assert.ok(C.b64, 'PPTX yazıldı');
  const z = unzip(Buffer.from(C.b64, 'base64')), A = asetatlar(z), ED = edG(C);
  const PG = A.flatMap((t, i) => pGrafik(z, t).map((g) => Object.assign({ i }, g)));
  assert.equal(PG.length, ED.length, 'editördeki her grafik PPTX\'te yerli grafik');
  ED.forEach((e) => { const p = PG.find((x) => x.i === e.asetat); assert.ok(p, 'asetat ' + e.asetat);
    assert.equal(p.tur, /line/.test(e.c.type) ? 'lineChart' : 'barChart'); assert.ok(p.gomu, 'düzenlenebilir veri (gömülü xlsx)');
    assert.deepEqual(p.seri[0].kat, e.c.labels); assert.deepEqual(p.seri[0].deger, e.c.data, 'PPTX = editör'); assert.ok(p.seri[0].ad.startsWith(e.c.name || e.t) && p.seri[0].ad.split(e.c.unit).length === 2, 'seri adı = ad/başlık + birim bir kez: ' + p.seri[0].ad);
    assert.equal(p.eksen, e.c.unit); assert.equal(p.bos, 'gap');
    assert.ok(p.xf[0] >= 0 && p.xf[1] >= 0 && p.xf[0] + p.xf[2] <= SW && p.xf[1] + p.xf[3] <= SH, 'grafik asetata sığar');
    /* PDF: aynı asetatın SVG'sindeki değer etiketleri editör değerleriyle aynı (TR ayırıcı: fmtN) */
    const pv = C.pdf[e.asetat].svg.flat(); e.c.data.forEach((v) => { if (v !== null) assert.ok(pv.includes(G.fmtN(v)), 'PDF ' + G.fmtN(v) + ' ∈ ' + pv.join(',')); });
    e.c.labels.forEach((l) => assert.ok(pv.join(' ').includes(l), 'PDF kategori ' + l)); });
  const ET = edT(C).find((x) => x.t.headers.length === 5), PT = pTablo(z, A[ET.asetat]);
  assert.equal(PT.length, 1, 'yerli tablo (a:tbl)'); assert.deepEqual(PT[0][0], ET.t.headers); assert.deepEqual(PT[0].slice(1), ET.t.rows, 'PPTX tablo = editör');
  assert.deepEqual(C.pdf[ET.asetat].tablo[0], [ET.t.headers].concat(ET.t.rows), 'PDF tablo = editör');
  /* #77 I-27: sütunlar içerikle orantılı (eşit değil), punto editörle aynı ya da en çok 2 pt küçük (≥9) */
  const tx = xs(z, A[ET.asetat]).split('<a:tbl>')[1].split('</a:tbl>')[0], gw = (tx.match(/<a:gridCol w="(\d+)"/g) || []).map((g) => +g.match(/\d+/)[0]), sz = (tx.match(/ sz="(\d+)"/g) || []).map((g) => +g.match(/\d+/)[0] / 100);
  assert.equal(gw.length, 5); assert.ok(new Set(gw).size > 1, 'eşit sütun değil: ' + gw);
  assert.ok(sz.length && sz.every((v) => v >= 9), 'punto ≥ 9: ' + sz);
});

test('C3 (3·17·9) B: eksik 2023 PPTX\'te boş hücre (0 değil) + "gap", PDF\'te "— veri yok"; belgeden gelen grafik atfı (src) korunur; toplam dönemiyle kalır', async () => {
  const R = (await tarayici()); if (atla(R, 'C3', true)) return; const B = R.B;
  assert.deepEqual(B.hatalar, []);
  const e = edG(B).find((x) => JSON.stringify(x.c.labels) === '["2022","2023","2024"]'); assert.ok(e, JSON.stringify(edG(B).map((x) => x.c)));
  assert.deepEqual(e.c.data, [10.9, null, 19.8]); assert.equal(e.bos, 1); assert.ok(!e.c.kaynak, 'belge verisi kullanıcı verisi değil'); assert.ok(e.src.length >= 1, 'atıf korunur');
  const z = unzip(Buffer.from(B.b64, 'base64')), A = asetatlar(z), p = pGrafik(z, A[e.asetat])[0];
  assert.deepEqual(p.seri[0].deger, [10.9, null, 19.8], 'PPTX: 2023 boş'); assert.equal(p.bos, 'gap'); assert.equal(p.eksen, 'GW');
  assert.ok(C3pdf(B, e.asetat).includes('— veri yok')); assert.ok(['10,9', '19,8'].every((v) => B.pdf[e.asetat].svg.flat().includes(v)), 'PDF değerleri TR ayırıcıyla: ' + C3pdf(B, e.asetat));
  assert.ok(R.B.ed.some((s) => /2015–2025 toplam .*442,2 TWh/.test(s.metin)), 'toplam yıllık değer gibi yazılmaz');
  assert.ok(!edG(B).some((x) => x.c.labels.includes('2016')), 'uydurma yıllık seri grafik olmadı');
  assert.ok(!B.qa.bulgu.some((x) => /ZERO_FOR_MISSING|MIXED_UNIT_AXIS|AXIS_UNIT_MISSING/.test(x)), B.qa.bulgu.join(' '));
});
const C3pdf = (R, i) => R.pdf[i].svg.flat().join(' | ');

test('C4 (16) PPTX tablo hücreleri ve kategoriler kesilmez; her tablo asetata sığar', async () => {
  const R = (await tarayici()); if (atla(R, 'C4', true)) return;
  ['C', 'B'].forEach((k) => { const X = R[k], z = unzip(Buffer.from(X.b64, 'base64')), A = asetatlar(z);
    edT(X).forEach((t) => { const p = pTablo(z, A[t.asetat])[0]; assert.ok(p, k + ' tablo ' + t.asetat); p.slice(1).forEach((r, i) => assert.deepEqual(r.slice(0, t.t.rows[i].length), t.t.rows[i]));
      assert.ok(t.kutu[0] + t.kutu[2] <= 960, 'genişlik'); });
    edG(X).forEach((g) => { const m = pMetin(z, A[g.asetat]); assert.ok(m.length > 0); }); });
});

(async () => { await new Promise((r) => setImmediate(r)); summary(); })();
