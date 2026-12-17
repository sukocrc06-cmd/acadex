/* ==========================================================================
   ACADEX — SUNUM GÖRÜNÜR İÇERİK · SENTETİK KÖKEN · KONUŞMACI NOTU TESTLERİ (tests/sunum-gorunur-icerik.js)

   NEDEN VAR (29.11.2026, #71-R2):
     Canlı C (Sentetik SaaS) destesinde
       C1 istenen LTV/CAC formülü yalnız konuşmacı notundaydı;
       C2 "kurgusal veri" uyarısı yalnız kaynakça notunun sonundaydı (kapakta, tabloda, grafikte yoktu);
       C3 notlar sentetik kohortu gerçek müşteri davranışı / telemetri / pazar yönü / risk azaltma kanıtı sayıyordu;
       C4 notlarda veride olmayan "60 günlük LTV", "meme formatı trendi", "genel gündem değişti" vardı;
       C5 240→360 gelir artışı ölçeklenebilirlik/kârlılık, LTV/CAC getiri kanıtı gibi anlatılıyordu.
     Not görünür sayılmaz. Bu dosya üç yolu sabitler:
       A  gerçek sunum-research Deno.serve işleyicisi (Groq TAKLİT): yeni istem kuralları, çağrı sayısı değişmedi
       B  istemci dilimleri: #68 + #69 + #71 + #71-R2 (gvFormul / gvYerlestir / gvBulgu), fixture canli-71r2-C
       C  uçtan uca Chrome: plan → üretim → formül + etiket görünür asetatta → QA → gerçek PptxGenJS (PPTX ZIP) → PDF
     Taklit model kalitesini KANITLAMAZ: gerçek modelin notlarda uydurma yapmayacağını göstermez; yalnız istemin kuralı
     taşıdığını, istemci yerleştirmesini ve QA'nın canlı C hatalarını yakaladığını ölçer.

   Çalıştırma:  node tests/sunum-gorunur-icerik.js
                PPTXGEN_BUNDLE=…/pptxgen.bundle.js → C2'de gerçek PPTX ZIP (yoksa ATLANDI); Chrome yoksa C ATLANDI
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFile, execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { readSource, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const LIVE = JSON.parse(read('tests/fixtures/canli-71r2-C.json'));
const FX = {}; ['A', 'B', 'C'].forEach((k) => { FX['K' + k] = JSON.parse(read('tests/fixtures/kanit-butunlugu-' + k + '.json')); FX['I' + k] = JSON.parse(read('tests/fixtures/icerik-butunlugu-' + k + '.json')); });

/* ---------- A: gerçek sunucu işleyicisi, Groq taklit ---------- */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };
const srvJs = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV_SRC = readSource('supabase/functions/sunum-research/index.ts'), SRV = srvJs(SRV_SRC);
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const isleyici = (f, js) => { let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (k) => (k === 'GROQ_API_KEY' ? 'test-anahtar' : k === 'SUNUM_GROQ_TPM' ? '30000' : '') } };      /* #88: Groq bütçesi çıktıyı da sayar (yayin-kapisi F0) */
  new Function('createClient', 'Deno', 'fetch', js || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f); return h; };
/* taklit Groq: yazar (SOURCES: taşıyan istek) verilen desteyi döner; not genişletme / anlam denetimi boş; her istek türü sayılır */
const sahte = (yazar) => { const f = async (url, init) => { f.url.push(String(url)); if (!/^https:\/\/api\.groq\.com\//.test(String(url))) { f.dis++; return { ok: false, status: 404, json: async () => null }; }
  const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content; let y = {};
  if (/fact checker/i.test(sys)) { f.anlam++; y = { r: [] }; } else if (/presenter notes/i.test(sys)) { f.not.push(sys); y = { r: [] }; } else if (/SOURCES:/.test(us)) { f.yazar.push(sys + '\n' + us); y = yazar; } else f.diger++;
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(y) } }] }) }; }; f.url = []; f.dis = 0; f.anlam = 0; f.not = []; f.yazar = []; f.diger = 0; return f; };
const istek = async (h, govde) => { const lg = console.log, w = console.warn; console.log = console.warn = () => {};
  try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); return { status: r.status, j: await r.json() }; } finally { console.log = lg; console.warn = w; } };

/* canlı C'nin taklit yazar yanıtı: formül yalnız notta, gelir grafiği, tam tablo, notlarda C3–C5 */
const DOC_C = 'SaaS şirketlerinde birim ekonomisi gelir, müşteri edinme maliyeti (CAC) ve müşteri yaşam boyu değeri (LTV) ile izlenir. LTV/CAC oranı LTV bölü CAC olarak hesaplanır. Bu belge yalnız kavramları açıklar.';
const YAZAR = { title: 'SaaS Girişimi Performans Analizi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'LTV/CAC Oranı Nasıl Hesaplanır?', kind: 'list', bullets: ['LTV/CAC oranı birim ekonomisinin tek bakışta özetidir', 'Oran Q1’den Q4’e yükseldi'], notes: 'Oranı nasıl hesapladığımızı burada sözle anlatıyorum. Formül: LTV/CAC = LTV ÷ CAC; Q4 için 1185 ÷ 250 = 4,74. Oran her çeyrek yükseldi.', src: [] },
  { title: 'Gelir çeyrek seyri', kind: 'chart', bullets: ['Gelir Q1’den Q4’e %50 arttı'], chart: { type: 'line', labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [240, 275, 310, 360], unit: 'bin USD' }, notes: 'Gelir Q1’de 240, Q4’te 360 bin USD; artış yüzde elli. Bu gelir artışı modelin ölçeklenebilir olduğunu kanıtlıyor. Sentetik kohort gerçek müşteri davranışını modelliyor.', src: [] },
  { title: 'Birim ekonomisi tablosu', kind: 'table', bullets: [], table: { headers: ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4'], rows: [['Gelir (bin USD)', '240', '275', '310', '360'], ['LTV (USD)', '900', '980', '1080', '1185'], ['CAC (USD)', '300', '276', '270', '250'], ['LTV/CAC', '3,00', '3,55', '4,00', '4,74']] }, notes: 'Tabloda dört çeyreğin gelir, LTV, CAC ve oran değerleri var. Bu sentetik veri setimiz platform telemetri verilerini doğruluyor ve pazarın yönünü belirliyor.', src: [] },
  { title: 'Oranın anlamı', kind: 'list', bullets: ['Oran Q4’te 4,74 oldu', 'CAC her çeyrek düştü'], notes: 'Oran Q4’te 4,74 oldu; bu yüzden yatırım getirisi kesin pozitiftir. 60 günlük LTV de aynı eğilimi gösteriyor. Örneğin meme formatı trendi gibi viral paylaşımlar genel gündemi değiştirdi.', src: [] },
] };
const govdeOf = (ek) => Object.assign({ topic: LIVE.konu, slideCount: 8, sourceText: DOC_C, sourceTitle: LIVE.konu, instructions: LIVE.not, language: 'tr', meaningCheck: false, expandNotes: false }, ek || {});
let URET = null;
const uret = async () => URET || (URET = await (async () => { const f = sahte(YAZAR), r = await istek(isleyici(f), govdeOf()); assert.equal(r.status, 200, JSON.stringify(r.j)); return { f, j: r.j }; })());

test('A1 (§5) istem: sentetik veri gerçek davranış/telemetri/pazar yönü değil; istenen formül görünür asetatta; notlarda uydurma örnek/süre/sayı, büyüme ⇒ ölçeklenebilirlik, LTV/CAC ⇒ getiri yasak', async () => {
  const U = await uret(), sys = U.f.yazar[0];
  assert.ok(sys.includes('USER INSTRUCTIONS:'), 'not yazara gider');
  [/never present that data as real customer behaviour, real telemetry, market direction or reduced real risk/, /If the instructions ask for a formula, write the formula and one worked example with the user's own values on a visible slide/, /never only in the notes/,
    /never invent an example, trend, duration or number that none of them gives/, /Growth alone is never proof of scalability or profitability/, /LTV\/CAC ratio alone is never proof of return on investment/, /240 → 360 = \+50%\) is fine/]
    .forEach((re) => assert.ok(re.test(sys), 'yazar isteminde: ' + re));
  assert.ok(!/1185 ÷ 250/.test(SRV_SRC.split('USER DATA:')[1].split('\n')[0]), 'istem örneği kullanıcının sayısını sabitlemez');
  const NS = SRV_SRC.split('You improve presenter notes')[1] || SRV_SRC.slice(SRV_SRC.indexOf('Use ONLY facts from the excerpts or the slide.'));
  assert.ok(/Never invent examples, trends or durations; fictional or synthetic figures are never described as real behaviour/.test(NS), 'not genişletme istemi (sysN) de aynı kuralı taşır');
});

test('A2 (§9 maliyet) yeni model/sağlayıcı/doğrulama çağrısı yok: yazar 1 istek, Groq dışı adres 0; not genişletme ve anlam denetimi açıkken istek sayısı önceki sürümle (HEAD) aynı', async () => {
  const U = await uret(); assert.equal(U.f.yazar.length, 1); assert.equal(U.f.dis, 0); assert.equal(U.f.diger, 0); assert.equal(AG, 0);
  assert.ok(U.f.url.every((u) => u === 'https://api.groq.com/openai/v1/chat/completions'));
  let eski = null; try { eski = execFileSync('git', ['show', 'HEAD:supabase/functions/sunum-research/index.ts'], { cwd: ROOT, maxBuffer: 64 << 20 }).toString().replace(/\r\n/g, '\n'); } catch (e) { eski = null; }
  if (!eski) { console.log('  ATLANDI  A2 karşılaştırma: git HEAD okunamadı — GEÇTİ sayılmadı.'); return; }
  const say = async (js) => { const f = sahte(YAZAR), r = await istek(isleyici(f, js), govdeOf({ expandNotes: true, meaningCheck: true })); assert.equal(r.status, 200); return f.url.length; };
  const [y, e] = [await say(SRV), await say(srvJs(eski))]; assert.equal(y, e, 'Groq istek sayısı: yeni ' + y + ', HEAD ' + e);
});

/* ---------- B: istemci dilimleri ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => (x == null ? '' : String(x).trim());
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const QA_ONERI = Function('return ' + cut(ink, '  var QA_ONERI = {', '\n  };\n').replace(/^ {2}var QA_ONERI = /, '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return { chartVals };')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0');
const BV = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const VG = cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */');
const GV = cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */');
let N = 0; const E = (type, x, y, w, h, o) => Object.assign({ id: 'gv' + (++N), type, x, y, w, h, text: '', size: 24, color: '#0D1838', align: 'left', bold: false }, o);
const kur = (bv) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', SA + bv + VG + GV + ';return { bvKur, bvBulgu, kbBulgu, vgBulgu, gvBulgu, gvYerlestir, gvFormul, gvFormulMetin };')(arr, ICERIK, titleOf, G.chartVals, E, 960, 540);
const K = kur(BV);
/* R2 öncesi #68/#69 (aynı kaynak, R2 satırları çıkarılmış): eski kod listesi bununla karşılaştırılır */
const BV0 = BV.replace(/\n {6}\/\* #71-R2: kullanıcı serisinin artışı[\s\S]*?\n {6}\}\);/, '').split('\n').filter((l) => !/\/\* #71-R2/.test(l)).join('\n');
assert.ok(BV0.length < BV.length - 400, 'R2 satırları çıkarıldı');
const K0 = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', SA + BV0 + VG + ';return { bvKur, bvBulgu, kbBulgu, vgBulgu };')(arr, ICERIK, titleOf, G.chartVals);

const qa = (d, k) => { const b = []; const M = k || K; M.bvBulgu(d, b); M.kbBulgu(d, b); M.vgBulgu(d, b); if (M.gvBulgu) M.gvBulgu(d, b); return b; };
const kod = (b) => b.map((z) => z.code + '@' + z.slide);
const live = (f) => { const d = kopya(LIVE.deste); d.butunluk = K.bvKur(LIVE.not); if (f) f(d); return d; };
const gv = (d) => d.slides.flatMap((s, i) => s.els.filter((e) => e.gv).map((e) => Object.assign({ asetat: i + 1 }, e)));
const gorunur = (s) => s.els.filter((e) => !e.muted && (e.type === 't' || e.type === 'h' || e.type === 'ul')).map((e) => e.text).join(' | ');
/* küçük sentetik deste: kapak + veri tablosu + içerik asetatı (not verilir) */
const NOT_S = LIVE.not;
const mini = (not, o) => { o = o || {}; const d = { title: 'Birim ekonomisi', slides: [
  { id: 'k', lay: 'cover', els: [E('h', 80, 150, 800, 150, { text: o.kapak || 'Birim ekonomisi' }), E('t', 80, 340, 800, 40, { text: 'İşletme', color: '#6A7593' })], notes: '' },
  { id: 't', lay: 'table', els: [E('h', 70, 46, 820, 74, { text: 'Birim ekonomisi tablosu' }), E('table', 70, 150, 820, 300, { table: { headers: ['Ölçüt', 'Q1', 'Q2', 'Q3', 'Q4'], rows: [['Gelir (bin USD)', '240', '275', '310', '360'], ['LTV (USD)', '900', '980', '1080', '1185'], ['CAC (USD)', '300', '276', '270', '250']] } })].concat(o.tabloEk || []), notes: o.tabloNot || '' },
  { id: 'i', lay: 'list', els: [E('h', 70, 46, 820, 74, { text: o.baslik || 'Çeyrek gelir seyri' }), E('t', 70, 160, 820, 100, { text: o.metin || 'Gelir Q1’de 240 bin USD, Q4’te 360 bin USD.' })], notes: not || '' },
  { id: 'r', lay: 'refs', els: [E('h', 70, 46, 820, 74, { text: 'Kaynakça' })], notes: o.refsNot || '' }], kaynaklar: o.kaynaklar || [] };
  d.butunluk = K.bvKur(o.talimat || NOT_S); return d; };
const iddia = (b, c, n) => b.filter((z) => z.code === c && (n == null || z.slide === n));

test('B1 (§8.1 · C1) formül yalnız notta → FORMULA_NOT_VISIBLE (error), gerekçe "yalnız konuşmacı notunda (asetat 4)"; formül hiç yoksa "hiçbir asetatta yok"; istek yoksa bulgu yok', () => {
  const d = live(); assert.deepEqual(d.butunluk.formul, ['ltv', 'cac']);
  const b = iddia(qa(d), 'FORMULA_NOT_VISIBLE'); assert.equal(b.length, 1); assert.equal(b[0].severity, 'error'); assert.equal(b[0].slide, 4); assert.match(b[0].why, /yalnız konuşmacı notunda \(asetat 4\)/);
  const d2 = live((x) => x.slides.forEach((s) => { s.notes = String(s.notes || '').replace(/Formülü söyle:[^.]*\./, ''); }));
  assert.match(iddia(qa(d2), 'FORMULA_NOT_VISIBLE')[0].why, /hiçbir asetatta yok/);
  const d3 = live((x) => { x.butunluk = K.bvKur(FX.KC.not); }); assert.equal(d3.butunluk.formul, undefined, '"hesapla" tek başına formül isteği değil');
  assert.equal(iddia(qa(d3), 'FORMULA_NOT_VISIBLE').length, 0);
  assert.deepEqual(K.gvFormul('LTV/CAC oranının formülünü göster', { seri: [{ ad: 'ltv' }, { ad: 'cac' }] }), ['ltv', 'cac']);
  assert.equal(K.gvFormul('Kar/zarar formülünü göster', { seri: [{ ad: 'ltv' }, { ad: 'cac' }] }), null, 'yalnız kullanıcının iki serisi');
});

test('B2 (§8.2 · §8.12) formül asetatta ve notta → PASS; yerleştirme "LTV/CAC = LTV ÷ CAC" + terimler + "Q4: 1185 ÷ 250 = 4,74" (yalnız kullanıcı değerleri); EN; ters formül notta → NOTES_FACT_CONFLICT', () => {
  const d = live(); const r = K.gvYerlestir(d.slides, d.butunluk, false);
  assert.equal(r.formul, 3, 'başlığı "LTV/CAC Oranı Nasıl Hesaplanır?" olan asetat');
  const f = gv(d).filter((e) => e.gv === 'formul'); assert.equal(f.length, 1);
  assert.equal(f[0].text, 'LTV/CAC = LTV ÷ CAC (LTV: müşteri yaşam boyu değeri; CAC: müşteri edinme maliyeti) · Q4: 1185 ÷ 250 = 4,74');
  assert.equal(Math.round(1185 / 250 * 100) / 100, 4.74);
  assert.ok(/Formül/.test(d.slides[3].notes), 'not olduğu gibi kalır');
  assert.equal(iddia(qa(d), 'FORMULA_NOT_VISIBLE').length, 0);
  assert.equal(K.gvFormulMetin(d.butunluk, true), 'LTV/CAC = LTV ÷ CAC (LTV: customer lifetime value; CAC: customer acquisition cost) · Q4: 1185 ÷ 250 = 4.74');
  /* el ile yazılmış doğru formül de sayılır; ikinci kez eklenmez */
  const d2 = live((x) => { x.slides[3].els[1].text = 'LTV/CAC = LTV ÷ CAC [1]'; }); assert.equal(iddia(qa(d2), 'FORMULA_NOT_VISIBLE').length, 0); assert.equal(K.gvYerlestir(d2.slides, d2.butunluk, false).formul, null);
  const r2 = K.gvYerlestir(d.slides, d.butunluk, false); assert.equal(r2.formul, null); assert.deepEqual(r2.etiket, []);
  const d3 = live((x) => { x.slides[3].els[1].text = 'LTV/CAC = LTV ÷ CAC'; x.slides[6].notes = 'Oranı CAC ÷ LTV diye hesaplıyoruz.'; });
  const c = iddia(qa(d3), 'NOTES_FACT_CONFLICT', 7); assert.equal(c.length, 1); assert.match(c[0].why, /ters \(CAC ÷ LTV\)/);
});

test('B3 (§8.3 · §8.4 · C2) etiket yalnız notta → kapak + tablo + grafik asetatı SYNTHETIC_LABEL_MISSING (warning, "yalnız konuşmacı notunda"); yerleştirmeden sonra hepsi görünür, uyarı yok', () => {
  const d = live(), b = iddia(qa(d), 'SYNTHETIC_LABEL_MISSING');
  assert.deepEqual(b.map((z) => z.slide), [1, 5, 6]); b.forEach((z) => { assert.equal(z.severity, 'warning'); assert.match(z.why, /yalnız konuşmacı notunda/); });
  const r = K.gvYerlestir(d.slides, d.butunluk, false); assert.deepEqual(r.etiket, [0, 4, 5]);
  assert.match(gorunur(d.slides[0]), /Sentetik veri senaryosu · gerçek şirket veya müşteri verisi değildir/);
  [4, 5].forEach((i) => assert.match(gorunur(d.slides[i]), /Sentetik veri · kullanıcı senaryosu/));
  assert.equal(iddia(qa(d), 'SYNTHETIC_LABEL_MISSING').length, 0);
  /* el ile yazılmış görünür etiket de sayılır; kullanıcı verisi taşımayan asetata etiket konmaz */
  const d2 = live((x) => { x.slides[0].els[2].text = 'Kurgusal veri · İşletme'; }); assert.ok(!iddia(qa(d2), 'SYNTHETIC_LABEL_MISSING').some((z) => z.slide === 1));
  assert.ok(!r.etiket.includes(2) && !r.etiket.includes(6), 'kavram ve yorum asetatlarına etiket yok');
  const en = live(); K.gvYerlestir(en.slides, en.butunluk, true); assert.match(gorunur(en.slides[0]), /Synthetic data scenario · not real company or customer data/);
});

test('B4 (§8.5) gerçek veri destesi etikete zorlanmaz: A/B fixture ve "kurgusal" demeyen talimat → etiket eklenmez, SYNTHETIC_LABEL_MISSING / NOTES_UNSUPPORTED_CLAIM yok; formül isteği yine görünür olur', () => {
  ['KA', 'KB', 'IA', 'IB'].forEach((k) => { const d = kopya(FX[k].deste); d.butunluk = K.bvKur(FX[k].not); const once = JSON.stringify(d.slides);
    const r = K.gvYerlestir(d.slides, d.butunluk, false); assert.deepEqual(r, { etiket: [], formul: null }, k); assert.equal(JSON.stringify(d.slides), once, k + ' deste değişmedi');
    assert.equal(qa(d).filter((z) => /SYNTHETIC_LABEL_MISSING|NOTES_UNSUPPORTED_CLAIM|FORMULA_NOT_VISIBLE|NOTES_REPEATED_BLOCK/.test(z.code)).length, 0, k); });
  const gercek = 'Yalnız Q1-Q4: gelir bin USD 240/275/310/360; CAC USD 300/276/270/250; LTV USD 900/980/1080/1185; LTV/CAC oranını hesapla, formülünü açıkla ve tabloyla göster.';
  const d = live((x) => { x.butunluk = K.bvKur(gercek); }); assert.equal(d.butunluk.sentetik, false);
  const r = K.gvYerlestir(d.slides, d.butunluk, false); assert.deepEqual(r.etiket, []); assert.equal(r.formul, 3);
  assert.ok(!gv(d).some((e) => e.gv === 'sentetik')); assert.equal(qa(d).filter((z) => /SYNTHETIC_LABEL_MISSING|NOTES_UNSUPPORTED_CLAIM/.test(z.code)).length, 0, 'not kuralları yalnız sentetik destede');
});

test('B5 (§8.6 · §8.7 · C3) sentetik veri gerçek davranış / telemetri / pazar yönü / risk kanıtı gibi → NOTES_UNSUPPORTED_CLAIM (warning); olumsuz ya da sınırlayan cümle bulgu vermez', () => {
  [['Sentetik kohort gerçek müşteri davranışını modelliyor ve riskleri azaltıyor.'], ['Bu sentetik veri setimiz platform telemetri verilerini doğruluyor.'], ['Sentetik kohort pazarın yönünü belirliyor.'],
    ['The synthetic cohort reflects real customer behaviour.']].forEach(([c]) => {
    const b = iddia(qa(mini(c)), 'NOTES_UNSUPPORTED_CLAIM', 3); assert.equal(b.length, 1, c); assert.equal(b[0].severity, 'warning'); assert.match(b[0].why, /gerçek dünya kanıtı/); });
  ['Sentetik veri gerçek müşteri davranışını kanıtlamaz.', 'Bu senaryo gerçek telemetri verisi değildir.', 'Sentetik kohort pazar yönünü belirlemez; yalnız hesaplamayı gösterir.', 'Bu kurgusal veri gerçek müşteri davranışını yansıtmaz.',
    'Senaryo, oranın nasıl hesaplandığını gösterir.', 'Gerçek müşteri verisiyle çalışırken bu tabloyu yeniden kurmak gerekir.']
    .forEach((c) => assert.equal(iddia(qa(mini(c)), 'NOTES_UNSUPPORTED_CLAIM').length, 0, c));
});

test('B6 (§8.8 · C4) veride, asetatta ve kaynak parçasında olmayan süre ("60 günlük LTV") → NOTES_UNSUPPORTED_CLAIM; kaynak parçasında ya da asetatta geçen süre bulgu değil', () => {
  const b = iddia(qa(mini('60 günlük LTV de aynı eğilimi gösteriyor.')), 'NOTES_UNSUPPORTED_CLAIM', 3); assert.equal(b.length, 1); assert.match(b[0].why, /“60 günlük”/);
  assert.equal(iddia(qa(mini('The 90-day retention curve looks the same.')), 'NOTES_UNSUPPORTED_CLAIM').length, 1, 'EN');
  const kay = [{ n: 1, baslik: 'Benchmark', parca: [{ metin: 'CAC geri ödemesinin 12 ay içinde olması hedeflenir.' }] }];
  assert.equal(iddia(qa(mini('CAC geri ödemesi 12 ay içinde hedeflenir.', { kaynaklar: kay })), 'NOTES_UNSUPPORTED_CLAIM').length, 0, 'kaynak parçasında');
  assert.equal(iddia(qa(mini('Bunu 3 ay boyunca izledik.', { metin: 'Gelir 3 ayda bir raporlanır: Q1 240, Q4 360 bin USD.' })), 'NOTES_UNSUPPORTED_CLAIM').length, 0, 'asetatta');
  assert.equal(iddia(qa(mini('Q4 LTV 1185 USD, CAC 250 USD.')), 'NOTES_UNSUPPORTED_CLAIM').length, 0, 'kullanıcı değerleri');
});

test('B7 (§8.9 · C4) konu dışı örnek ("meme formatı trendi", "genel gündem") → NOTES_UNSUPPORTED_CLAIM; veriyle/asetatla örnek ve "bu trendler" bulgu değil', () => {
  ['Örneğin meme formatı trendi gibi viral paylaşımlar genel gündemi değiştirdi.', 'For example, viral meme formats changed the public agenda overnight.'].forEach((c) => {
    const b = iddia(qa(mini(c)), 'NOTES_UNSUPPORTED_CLAIM', 3); assert.equal(b.length, 1, c); assert.match(b[0].why, /dayanağı olmayan örnek/); });
  ['Örneğin Q4’te LTV 1185 USD, CAC 250 USD oldu.', 'Örneğin gelir Q1’de 240 bin USD iken Q4’te 360 bin USD oldu.', 'Bu trendler birim ekonomisinin iyileştiğini gösterir.', 'Mesela tablodaki LTV satırına bakın.']
    .forEach((c) => assert.equal(iddia(qa(mini(c)), 'NOTES_UNSUPPORTED_CLAIM').length, 0, c));
});

test('B8 (§8.10 · §8.11 · C5) doğru +%50 hesap bulgu vermez; büyüme ⇒ ölçeklenebilirlik/kârlılık → CLAIM_SCOPE_TOO_BROAD (warning) asetatta ve notta; olumsuz/sınırlayan cümle bulgu vermez', () => {
  ['Gelir 240 bin USD’den 360 bin USD’ye, yani %50 arttı.', 'Gelir Q1’den Q4’e %50 arttı (240 → 360).'].forEach((c) => {
    const b = qa(mini(c, { metin: 'Gelir Q1’den Q4’e %50 arttı (240 → 360 bin USD).' })); assert.equal(b.filter((z) => /CLAIM_SCOPE_TOO_BROAD|NOTES_|CALCULATION_MISMATCH/.test(z.code)).length, 0, c + ' → ' + kod(b)); });
  assert.equal((360 - 240) / 240, 0.5);
  const n = iddia(qa(mini('Bu gelir artışı modelin ölçeklenebilir olduğunu kanıtlıyor.')), 'CLAIM_SCOPE_TOO_BROAD', 3); assert.equal(n.length, 1); assert.equal(n[0].severity, 'warning'); assert.match(n[0].why, /^not: “ölçeklenebil”/);
  const g = iddia(qa(mini('', { metin: 'Gelir %50 büyüdü; şirket artık kârlı.' })), 'CLAIM_SCOPE_TOO_BROAD', 3); assert.equal(g.length, 1); assert.ok(g[0].el, 'görünür öğe'); assert.match(g[0].why, /büyüme tek başına/);
  ['Gelir arttı, ancak bu tek başına ölçeklenebilirlik kanıtı değildir.', 'Revenue grew, but growth alone does not prove scalability.', 'Ölçeklenebilirlik için müşteri tutma verisi gerekir.', 'Maliyetler ölçeklenebilir bir altyapıyla düşük tutuluyor.']
    .forEach((c) => assert.equal(iddia(qa(mini(c)), 'CLAIM_SCOPE_TOO_BROAD').length, 0, c));
});

test('B9 (§8.13 · C5) LTV/CAC ⇒ getiri/kâr → CLAIM_SCOPE_TOO_BROAD (#69 kuralı, notta da); "LTV/CAC getiri kanıtı değildir" bulgu vermez', () => {
  const b = iddia(qa(mini('LTV/CAC 4,74 olduğu için yatırım getirisi kesin pozitiftir.')), 'CLAIM_SCOPE_TOO_BROAD', 3); assert.equal(b.length, 1); assert.match(b[0].why, /getiri ya da kârlılık kanıtı değildir/);
  assert.equal(iddia(qa(mini('LTV/CAC oranı tek başına yatırım getirisi kanıtı değildir.')), 'CLAIM_SCOPE_TOO_BROAD').length, 0);
});

test('B10 (§8.14) köken korunur: yerleştirme yalnız gv öğesi ekler (src/iddia/tablo/grafik verisi aynı, kaynak yok); kullanıcı değeri notta dış kaynağa atfedilirse NOTES_UNSUPPORTED_CLAIM', () => {
  const d = live(), z = (x) => JSON.stringify(x.slides.map((s) => ({ src: s.src, n: s.notes, e: s.els.filter((e) => !e.gv).map((e) => ({ id: e.id, t: e.text, tb: e.table, c: e.chart, i: e.iddia, x: e.x, y: e.y, w: e.w })) })));
  const once = z(d); K.gvYerlestir(d.slides, d.butunluk, false); assert.equal(z(d), once, 'öğe yeri, metni, verisi, kökeni ve not aynı (yalnız yükseklik kısalabilir)');
  gv(d).forEach((e) => { assert.equal(e.iddia, undefined); assert.ok(!/\[\d+\]/.test(e.text), 'etiket/formül atıf taşımaz'); });
  assert.equal(d.slides[4].els.find((e) => e.type === 'chart').chart.kaynak, 'kullanici');
  const b = iddia(qa(mini('Sektör raporuna göre gelir Q4’te 360 bin USD oldu.')), 'NOTES_UNSUPPORTED_CLAIM', 3); assert.equal(b.length, 1); assert.match(b[0].why, /dış kaynağa atfediliyor/);
  assert.equal(iddia(qa(mini('Gelir Q4’te 360 bin USD; bu kullanıcının verdiği değerdir, kaynak değildir.')), 'NOTES_UNSUPPORTED_CLAIM').length, 0);
});

test('B11 (§8.16) not asetatla çelişmez: aynı cümle iki notta → NOTES_REPEATED_BLOCK (info); #69 dönem çelişkisi notta yine NOTES_FACT_CONFLICT; doğru notlu destede not bulgusu yok', () => {
  const tek = 'Bu çeyrekte birim ekonomisi belirgin biçimde iyileşti ve maliyetler düştü.';
  const b = iddia(qa(mini(tek, { tabloNot: tek })), 'NOTES_REPEATED_BLOCK'); assert.equal(b.length, 1); assert.equal(b[0].severity, 'info'); assert.match(b[0].why, /2 asetatın notunda \(2, 3\)/);
  const c = qa(mini('Gelir Q2’de 360 bin USD ile zirve yaptı.')); assert.ok(c.some((z) => z.code === 'NOTES_FACT_CONFLICT' && z.slide === 3), kod(c).join(' '));
  const t = qa(mini('Gelir Q1’de 240 bin USD iken Q4’te 360 bin USD oldu; tabloda LTV ve CAC da var.', { tabloNot: 'Tabloda dört çeyreğin LTV ve CAC değerleri var.' }));
  assert.equal(t.filter((z) => /^NOTES_/.test(z.code)).length, 0, kod(t).join(' '));
});

test('B12 (§7 · C1–C5) canlı C fixture: bütün hatalar yakalanır (beklenen liste fixture içinde); yerleştirmeden sonra formül/etiket bulguları kalkar, not bulguları kalır (QA metne dokunmaz)', () => {
  const d = live(), b = qa(d), E0 = LIVE.beklenen;
  Object.keys(E0).forEach((c) => assert.deepEqual(iddia(b, c).map((z) => z.slide), E0[c], c + ': ' + kod(b).join(' ')));
  const n = (s) => iddia(b, 'NOTES_UNSUPPORTED_CLAIM', s)[0].why;
  assert.match(n(5), /gerçek dünya kanıtı/); assert.match(n(6), /telemetri/); assert.match(n(6), /pazarın yönünü/); assert.match(n(7), /60 günlük/); assert.match(n(7), /meme formatı trendi/);
  assert.match(iddia(b, 'CLAIM_SCOPE_TOO_BROAD', 5)[0].why, /ölçeklenebil/); assert.match(iddia(b, 'CLAIM_SCOPE_TOO_BROAD', 7)[0].why, /getiri/);
  assert.equal(b.filter((z) => z.severity === 'error').map((z) => z.code).join(), 'SECTION_DROPPED,FORMULA_NOT_VISIBLE', 'P0: #68 istenen kurgusal bölüm + formül (C2–C5 uyarı)');
  K.gvYerlestir(d.slides, d.butunluk, false); const s = qa(d);
  assert.equal(iddia(s, 'FORMULA_NOT_VISIBLE').length + iddia(s, 'SYNTHETIC_LABEL_MISSING').length + iddia(s, 'SECTION_DROPPED').length, 0, 'görünür etiket #68 kurgusal bölüm isteğini de karşılar');
  assert.deepEqual(iddia(s, 'NOTES_UNSUPPORTED_CLAIM').map((z) => z.slide), [5, 6, 7], 'not hataları yerleştirmeyle gizlenmez');
  assert.deepEqual(iddia(s, 'CLAIM_SCOPE_TOO_BROAD').map((z) => z.slide), [5, 7]);
});

test('B13 (§8.17) #68–#71 korunur: R2 öncesi kodla (aynı kaynak, R2 satırları çıkarılmış) 6 eski fixture\'ın #68/#69/#71 kod listesi birebir aynı; tek bilinçli ek icerik-C@5 büyüme ⇒ kârlılık uyarısı; yeni kodlar ayrı listede', () => {
  ['KA', 'KB', 'KC', 'IA', 'IB', 'IC'].forEach((k) => {
    const d = kopya(FX[k].deste); d.butunluk = K.bvKur(FX[k].not); const d0 = kopya(FX[k].deste); d0.butunluk = K0.bvKur(FX[k].not);
    const yeni = qa(d).filter((z) => !/FORMULA_NOT_VISIBLE|SYNTHETIC_LABEL_MISSING|NOTES_UNSUPPORTED_CLAIM|NOTES_REPEATED_BLOCK/.test(z.code)).map((z) => z.code + '@' + z.slide + ' ' + (z.why || ''));
    const ek = yeni.filter((x) => /büyüme tek başına/.test(x)); assert.deepEqual(ek.map((x) => x.split(' ')[0]), k === 'IC' ? ['CLAIM_SCOPE_TOO_BROAD@5'] : [], k + ' büyüme kuralı: ' + ek);
    assert.deepEqual(yeni.filter((x) => !/büyüme tek başına/.test(x)), qa(d0, K0).map((z) => z.code + '@' + z.slide + ' ' + (z.why || '')), k); });
  ['FORMULA_NOT_VISIBLE', 'SYNTHETIC_LABEL_MISSING', 'NOTES_UNSUPPORTED_CLAIM', 'NOTES_REPEATED_BLOCK'].forEach((c) => {
    assert.ok(ICERIK[c] && ICERIK[c][1] && ICERIK[c][2], c + ' TR/EN'); assert.ok(QA_ONERI[c] && QA_ONERI[c][0] && QA_ONERI[c][1], c + ' öneri TR/EN'); assert.ok(!/^(CHART|SLIDE|TABLE|PPTX|EXPORT)_/.test(c), 'T2 teknik önek yok'); });
  assert.deepEqual([ICERIK.FORMULA_NOT_VISIBLE[0], ICERIK.SYNTHETIC_LABEL_MISSING[0], ICERIK.NOTES_UNSUPPORTED_CLAIM[0], ICERIK.NOTES_REPEATED_BLOCK[0]], ['error', 'warning', 'warning', 'info']);
  assert.ok(/typeof gvBulgu === 'function' \? gvBulgu\(d, out\.bulgu\)/.test(ink), 'qaIcerik typeof korumalı'); assert.ok(/formul: arr\(bv0 && bv0\.formul\)/.test(ink), 'künyede formul');
  { const m = ink.match(/mode !== 'append' && plotMeta\.butunluk && typeof gvYerlestir === 'function'\) gvYerlestir\(made, plotMeta\.butunluk, ENn\);\n([\s\S]*?)\n {4}var fitted = 0;/);
    assert.ok(m, 'yerleştirme fitSlide\'dan önce, yalnız yeni basım');      /* #81-R1: arada yalnız yeni basımla sınırlı onarım (hzOnar/ykUydurOnar/ndOnar) olabilir */
    assert.ok(m[1].split('\n').every((l) => /^\s*\/\*.*\*\/\s*$/.test(l) || /^ {4}if \(mode !== 'append' && plotMeta\.butunluk && typeof hzOnar === 'function'\)/.test(l) || /^ {6}var oh = 0/.test(l)
      /* #93 §10: hesap vaadinin formül satırı da burada (gvYerlestir'den SONRA: aynı asetata iki formül konmaz; fitSlide'dan ÖNCE). Sabit gevşetilmedi: yalnız bu tek satır eklendi */
      || /^ {4}if \(typeof hfYerlestir === 'function'\) \{ try \{ plotMeta\.formul = hfYerlestir\(golgeCift, ENn, plotMeta\.sources\); \} catch \(ehf\) \{ plotMeta\.formul = null; \} \}$/.test(l)
      /* Solution First: kullanıcının kirala/al vakası (finUygula) da yalnız yeni basımda, fitSlide'dan ÖNCE; tek satır */
      || /^ {4}if \(mode !== 'append' && plotMeta\.butunluk && plotMeta\.butunluk\.fin && typeof finUygula === 'function'\) \{ var finDeste = \{ slides: made, butunluk: plotMeta\.butunluk, lang: ENn \? 'en' : 'tr' \}; finUygula\(finDeste, finAsetatlar\(finDeste\)\); \}$/.test(l)), 'arada yalnız yeni basım onarımı: ' + m[1]); }
});

test('B14 (§8.18 · yerleşim) QA desteyi değiştirmez (bütün B vakaları); yerleştirilen öğeler asetata sığar, başka içerik öğesiyle çakışmaz; yer yoksa eklenmez (QA söyler)', () => {
  [live(), mini('Sentetik kohort gerçek müşteri davranışını modelliyor.'), mini('60 günlük LTV'), kopya(FX.KC.deste)].forEach((d, i) => { if (!d.butunluk) d.butunluk = K.bvKur(FX.KC.not); const o = JSON.stringify(d); qa(d); assert.equal(JSON.stringify(d), o, 'vaka ' + i); });
  const d = live(); K.gvYerlestir(d.slides, d.butunluk, false);
  d.slides.forEach((s, i) => s.els.filter((e) => e.gv).forEach((g) => {
    assert.ok(g.x >= 0 && g.y >= 0 && g.x + g.w <= 960 && g.y + g.h <= 540, 'sığar ' + i);
    s.els.filter((e) => e !== g && e.type !== 'rect' && e.type !== 'mark').forEach((e) => assert.ok(e.y + e.h <= g.y || e.y >= g.y + g.h || e.x + e.w <= g.x || e.x >= g.x + g.w, 'asetat ' + (i + 1) + ' çakışma: ' + e.type + ' ' + [e.x, e.y, e.w, e.h] + ' / ' + g.gv)); }));
  const t = d.slides[5].els.find((e) => e.type === 'table'); assert.ok(t.h >= 340 * 0.6, 'tablo en çok %40 kısalır');
  /* altı dolu veri asetatı: küçük etiket başlığın üstündeki boş banda; altı ve üstü dolu: eklenmez, uyarı kalır (formül üst banda hiç gitmez) */
  const alt = live((x) => { x.slides[5].els.push(E('t', 70, 492, 820, 40, { text: 'Not: tablo kullanıcının verdiği değerlerden.' })); });
  assert.ok(K.gvYerlestir(alt.slides, alt.butunluk, false).etiket.includes(5)); const ue = alt.slides[5].els.find((e) => e.gv); assert.ok(ue.y >= 8 && ue.y + ue.h <= Math.min(...alt.slides[5].els.filter((e) => !e.gv).map((e) => e.y)), 'üst bant ' + [ue.y, ue.h]);
  const dolu = live((x) => { x.slides[5].els.push(E('t', 70, 492, 820, 40, { text: 'Not: tablo kullanıcının verdiği değerlerden.' }), E('t', 70, 6, 820, 34, { text: 'Bölüm 3' })); });
  const r = K.gvYerlestir(dolu.slides, dolu.butunluk, false); assert.ok(!r.etiket.includes(5)); assert.ok(iddia(qa(dolu), 'SYNTHETIC_LABEL_MISSING', 6).length === 1);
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
const unesc = (t) => String(t).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const asetatlar = (z) => { const P = xs(z, 'ppt/presentation.xml'), R = {}; xs(z, 'ppt/_rels/presentation.xml.rels').replace(/<Relationship ([^>]+?)\/?>/g, (m, a) => { R[(a.match(/Id="([^"]+)"/) || [])[1]] = (a.match(/Target="([^"]+)"/) || [])[1]; return m; });
  const ids = []; P.replace(/<p:sldId id="\d+" r:id="([^"]+)"\/>/g, (m, r) => { ids.push(r); return m; }); return ids.map((r) => path.posix.normalize(path.posix.join('ppt', R[r]))); };
const pMetin = (z, t) => unesc((xs(z, t).match(/<a:t>([^<]*)<\/a:t>/g) || []).map((x) => x.replace(/<\/?a:t>/g, '')).join(''));

const KANCA = '  window.__K = { qi: qaIcerik, exp: exportPptx };\n';
const govde = (F) => `
  window.currentUserProfile = { department: 'İşletme', full_name: 'Deneme Öğrenci' }; window.print = function () {};
  var K = window.__K, HATALAR = [], LOG = [], Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); }; window.__pptx = [];
  window.addEventListener('error', function (e) { HATALAR.push('hata: ' + String(e.message || e.error).slice(0, 200)); });
  var P0 = window.PptxGenJS; if (P0) P0.prototype.writeFile = function (o) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); };
  var F = ${JSON.stringify(F)};
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; LOG.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  var J = function (x) { return JSON.parse(JSON.stringify(x)); };
  await sakin();
  await window.axSunumPlot({ topic: F.konu, n: 8 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  var a = Qp('[data-pl-not]'); a.value = F.not; a.dispatchEvent(new Event('input', { bubbles: true })); await bekle(200);
  Qp('[data-pl-go]').click(); await bekle(1500); var ack = Qp('[data-pl-ack]'); if (ack) { ack.click(); await bekle(200); } Qp('[data-pl-ok]').click(); await bekle(4000); await dur(1500);
  var D = S.deck(); R.butunluk = J(D.butunluk || null);
  R.ed = D.slides.map(function (s) { return { lay: s.lay, gv: s.els.filter(function (e) { return e.gv; }).map(function (e) { return { gv: e.gv, text: e.text, kutu: [e.x, e.y, e.w, e.h] }; }),
    kutular: s.els.filter(function (e) { return !e.gv && e.type !== 'rect' && e.type !== 'mark' && !e.muted; }).map(function (e) { return [e.x, e.y, e.w, e.h, e.type]; }), notes: s.notes || '' }; });
  var once = JSON.stringify(D.slides), q = K.qi(D); R.qa = q.bulgu.map(function (z) { return z.severity[0] + ':' + z.code + '@' + z.slide; }); R.qaDokunmadi = JSON.stringify(D.slides) === once;
  if (window.PptxGenJS) { var n0 = window.__pptx.length; await K.exp(null); if (window.__pptx.length === n0) await K.exp(null); R.b64 = window.__pptx[window.__pptx.length - 1] || null; }
  d.querySelector('[data-pdf]').click(); await bekle(600); var pb = d.querySelector('[data-print]');
  R.pdf = pb ? Array.prototype.map.call(pb.children, function (p) { return p.textContent; }) : null;
  window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print');
  R.inv = LOG; R.hatalar = HATALAR;
`;
let CR = null;
const tarayici = async () => {
  if (CR) return CR;
  if (!CH || !CH.CHROME) return (CR = { atla: 'Chrome bulunamadı (CHROME_BIN)' });
  const U = await uret(), { W, sayfa, temizle } = CH.duzenek(), H = CH.yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try {
    let h = sayfa('ok', H.srv.address().port, 0, govde({ konu: LIVE.konu, not: LIVE.not, sunucu: U.j })); assert.equal(h.split('  window.__S = { set:').length, 2); h = h.replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
    if (BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    const dosya = path.join(W, 'gv-C.html'); fs.writeFileSync(dosya, h);
    CR = await new Promise((res, rej) => execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof-gv'), '--allow-file-access-from-files', '--virtual-time-budget=180000', '--dump-dom', pathToFileURL(dosya).href],
      { maxBuffer: 128 << 20, timeout: 420000 }, (e, out) => { if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
        res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }));
    if (CR.hata) throw new Error('sayfa hatası: ' + CR.hata);
  } finally { H.srv.close(); temizle(); }
  return CR;
};
const atla = (R, ad, pptx) => { if (R.atla) { console.log('  ATLANDI  ' + ad + ': ' + R.atla + ' — GEÇTİ sayılmadı.'); return true; } if (pptx && !BUNDLE) { console.log('  ATLANDI  ' + ad + ': PPTXGEN_BUNDLE yok — GEÇTİ sayılmadı.'); return true; } return false; };
const FORMUL = 'LTV/CAC = LTV ÷ CAC (LTV: müşteri yaşam boyu değeri; CAC: müşteri edinme maliyeti) · Q4: 1185 ÷ 250 = 4,74';

test('C1 (§3 · §4 · §8.18) Chrome üretim hattı: formül görünür asetatta (not değişmeden), kapak + grafik + tablo etiketli; FORMULA_NOT_VISIBLE / SYNTHETIC_LABEL_MISSING yok, not uyarıları var; QA içerik değiştirmez; tek araştırma isteği', async () => {
  const R = await tarayici(); if (atla(R, 'C1')) return;
  assert.deepEqual(R.hatalar, []); assert.equal(R.inv.filter((x) => x === 'sunum-research:research').length, 1, R.inv.join(' '));
  assert.deepEqual(R.butunluk.formul, ['ltv', 'cac']); assert.equal(R.butunluk.sentetik, true);
  const g = R.ed.flatMap((s, i) => s.gv.map((x) => Object.assign({ i }, x))), f = g.filter((x) => x.gv === 'formul');
  assert.equal(f.length, 1, JSON.stringify(g)); assert.equal(f[0].text, FORMUL); assert.ok(R.ed.some((s) => s.notes.includes('Formül: LTV/CAC = LTV ÷ CAC')), 'not yerinde (formül notta da kalır)');
  assert.ok(g.some((x) => x.gv === 'sentetik' && R.ed[x.i].lay === 'cover'), 'kapak etiketi');
  const veri = g.filter((x) => x.gv === 'sentetik' && R.ed[x.i].lay !== 'cover'); assert.ok(veri.length >= 2, 'grafik + tablo: ' + JSON.stringify(veri));
  g.forEach((x) => { const k = x.kutu; assert.ok(k[0] >= 0 && k[1] >= 0 && k[0] + k[2] <= 960 && k[1] + k[3] <= 540, 'sığar');
    R.ed[x.i].kutular.forEach((e) => assert.ok(e[1] + e[3] <= k[1] || e[1] >= k[1] + k[3] || e[0] + e[2] <= k[0] || e[0] >= k[0] + k[2], 'çakışma ' + e + ' / ' + x.gv)); });
  assert.ok(!R.qa.some((x) => /FORMULA_NOT_VISIBLE|SYNTHETIC_LABEL_MISSING/.test(x)), R.qa.join(' '));
  assert.ok(R.qa.some((x) => /NOTES_UNSUPPORTED_CLAIM/.test(x)) && R.qa.some((x) => /CLAIM_SCOPE_TOO_BROAD/.test(x)), 'not uyarıları yerleştirmeyle gizlenmez: ' + R.qa.join(' '));
  assert.ok(R.qaDokunmadi);
});

test('C2 (§8.15) PDF ve gerçek PPTX: formül satırı ve sentetik etiketler editördeki asetatlarda aynen; notlar PPTX notlarında kalır, görünür metne sızmaz', async () => {
  const R = await tarayici(); if (atla(R, 'C2', true)) return; assert.ok(R.b64, 'PPTX yazıldı'); assert.ok(R.pdf && R.pdf.length === R.ed.length, 'PDF sayfa = asetat');
  const z = unzip(Buffer.from(R.b64, 'base64')), A = asetatlar(z); assert.equal(A.length, R.ed.length);
  R.ed.forEach((s, i) => s.gv.forEach((x) => { assert.ok(pMetin(z, A[i]).includes(x.text), 'PPTX asetat ' + (i + 1) + ': ' + x.text); assert.ok(R.pdf[i].includes(x.text), 'PDF asetat ' + (i + 1) + ': ' + x.text); }));
  const fi = R.ed.findIndex((s) => s.gv.some((x) => x.gv === 'formul')); assert.ok(pMetin(z, A[fi]).includes(FORMUL));
  R.ed.forEach((s, i) => { if (/Formül:/.test(s.notes)) assert.ok(!pMetin(z, A[i]).includes('Formül:'), 'not metni görünür asetata girmez'); });
  const notlar = Object.keys(z).filter((k) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(k)).map((k) => pMetin(z, k)).join(' ');
  assert.ok(notlar.includes('1185 ÷ 250'), 'konuşmacı notu PPTX notlarında');
});

summary();
