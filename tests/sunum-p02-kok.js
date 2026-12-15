'use strict';
/* v1.0 Stable · Phase 02 KÖK NEDEN ÇÖZÜMÜ (13.12.2026). Girdi: P02 gerçek kabulünün kayıtlı GERÇEK Gemini yanıtları (tests/fixtures/sunum-p02-kok.json).
   Gemini/Groq/Tavily çağrısı YOK: yanıtlar yeniden oynatılır, arama sonuçları ve kaynak metinleri bu testte el yapımıdır (gerçek Tavily kaydı repoya girmez).
   A · hesap: adla yazılmış toplam (hsToplam → CALCULATION_MISMATCH); kaynakta üyelik + tanım varsa uygulama hesaplar (sabit değer yok), yoksa uydurmaz;
       yanlış calc reddedilir, bağımsız doğru adım kalır.
   B · gereksinim: bileşen envanteri 6'da kesilmez (ASPECTS + planlayıcı), ≤4 Tavily sorgusu, tablo satırının öznesi ilk hücre (K6).
   C · yanıt: tırnaksız anahtar onarımı (yalnız sözdizimi), hata ileti türü gerçek Response gövdesinden. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const SRV = process.env.ESKI_SRV ? fs.readFileSync(process.env.ESKI_SRV, 'utf8').replace(/\r\n/g, '\n') : readSource('supabase/functions/sunum-research/index.ts');
const ink = process.env.ESKI_INK ? fs.readFileSync(process.env.ESKI_INK, 'utf8').replace(/\r\n/g, '\n') : read('js/acadex-ink.js');
const FX = JSON.parse(read('tests/fixtures/sunum-p02-kok.json'));
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const kopya = (x) => JSON.parse(JSON.stringify(x));

const B96 = new Function(derle(cut(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const J = new Function(derle(cut(SRV, 'const jsonOnar = ', 'const yazimTamam')) + '; return { jsonCoz, jsonOnar };')();

/* istemci dilimi (sunum-benchmark-onarim ile aynı düzen) */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const GG = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return { chartVals };')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const govde = ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
  cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */');
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const K = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde + ';return { bvKur, hsKur, hsBulgu, yayinKarar };')(
  arr, ICERIK, titleOf, GG.chartVals, () => ({}), 960, 540, TEKNIK, () => ({ durum: 'passed', bulgu: [] }), () => null, () => 'k', {});
const deste = (satirlar, not, lang) => ({ lang: lang || 'en', kaynaklar: [], butunluk: K.bvKur(not), slides: [{ lay: 'cover', els: [] }, { lay: 'list', els: [{ id: 'e1', type: 'ul', text: satirlar.join('\n') }] }] });
const hs = (d) => { const b = []; K.hsBulgu(d, b); return b.filter((z) => z.code === 'CALCULATION_MISMATCH'); };
const NOT = FX.finance.istek.instructions, HAM = J.jsonCoz(FX.finance.yazim);

/* =============================== C · yanıt ve hata =============================== */
test('C1 gerçek Financial ham yazımı (tırnaksız `entity`) JSON.parse ile düşer, jsonCoz onarır: 12 asetat, değerler aynen', () => {
  assert.throws(() => JSON.parse(FX.finance.yazim), /double-quoted property name/);
  assert.ok(HAM && Array.isArray(HAM.slides), 'onarılmadı'); assert.equal(HAM.slides.length, 12);
  const s3 = HAM.slides[2]; assert.equal(s3.image.entity, ''); assert.deepEqual(s3.stats.map((x) => x.value), ['1.80', '1.10']);
  /* onarım yalnız tırnak ekledi: ayrıştırılan nesne, kaynak metindeki tırnaksız anahtar elle tırnaklanmış metnin ayrıştırmasıyla birebir */
  assert.deepEqual(HAM, JSON.parse(FX.finance.yazim.replace(/(\n\s*)entity:/g, '$1"entity":')));
});
test('C2 onarım yalnız sözdizimi: dize içi değişmez, değer konumundaki tanıtıcı, kesik yanıt ve tireli anahtar onarılmaz (uydurma yok)', () => {
  assert.deepEqual(J.jsonCoz('{a: 1, "b": {c: true, "d": "x: y, z: 2"}}'), { a: 1, b: { c: true, d: 'x: y, z: 2' } });
  assert.deepEqual(J.jsonCoz('{"q": "{k: v}", r: null}'), { q: '{k: v}', r: null });
  assert.equal(J.jsonCoz('{"x": tru}'), null);
  assert.equal(J.jsonCoz('{"a": 1, b: '), null);
  assert.equal(J.jsonCoz('{my-key: 1}'), null);
  assert.equal(J.jsonCoz('{"a": [1, 2], "b": "c"}').b, 'c');
});
test('C3 hata türü gerçek Response gövdesinden: write_failed → "yazım modeli…" (sunucu hatası değil); gövdesiz bağlam → genel tür (kabul düzeneği K7 bundandı)', async () => {
  const A = new Function(cut(ink, '  var AR_KOD = {', '  var hataTuru = function (e) {') + ';return arHata;')();
  const HATA = new Function(ink.match(/  var HATA_TR = \{[^\n]+/)[0] + ';return HATA_TR;')();
  const gercek = { name: 'FunctionsHttpError', context: new Response(JSON.stringify({ error: 'Acadia sunumu yazamadı', code: 'write_failed', yazim: 2 }), { status: 502 }) };
  const g = await A(gercek); assert.equal(g.hata, 'yazim'); assert.match(HATA[g.hata], /yazım modeli kullanılabilir bir sunum döndürmedi/); assert.doesNotMatch(HATA[g.hata], /sunucu hatası/);
  assert.equal(await A({ name: 'FunctionsHttpError', context: { status: 502 } }), null, 'düzenek taklidi gövde taşımıyordu');
  assert.match(SRV, /return J\(\{ error: "Acadia sunumu yazamadı", code: "write_failed"/);
});

/* =============================== A · hesap =============================== */
test('A1 özgün Financial: "beş girdinin toplamı $190,000" → CALCULATION_MISMATCH (toplam 200 000) ve yayın kapısı P1; gerçek asetat metniyle', () => {
  const L = HAM.slides[2].bullets; const d = deste(L, NOT); const b = hs(d);
  assert.equal(b.length, 1, JSON.stringify(b)); assert.match(b[0].why, /190[.,]000 yazılmış; adı geçen 5 girdinin toplamı 200[.,]000/);
  assert.ok(d.butunluk.girdi.length === 6 && d.butunluk.girdi.every((g) => g.a.every((r) => r.length <= 5)), 'künyede yalnız kök özeti');
  assert.ok(!JSON.stringify(d.butunluk.girdi).includes('investments'), 'not metni saklanmaz');
});
test('A2 doğru içerik kontrolü: aynı cümle $200,000 → bulgu yok; girdi listesi satırı (toplam sözcüğü yok) → yok', () => {
  assert.deepEqual(hs(deste(['Current assets: Sum of cash, short-term investments, receivables, inventory, and prepaid costs equals $200,000.'], NOT)), []);
  assert.deepEqual(hs(deste([HAM.slides[2].bullets[0]], NOT)), []);
});
test('A3 görülmemiş girdiler (TR, farklı adlar ve değerler): yanlış toplam bulunur, doğrusu geçer', () => {
  const n = 'Varsayımsal veriler: nakit = 15000 TL; alacaklar = 25000 TL; stoklar = 30000 TL; kısa vadeli borçlar = 50000 TL.';
  assert.equal(hs(deste(['Nakit, alacaklar ve stoklar toplamı 75.000 TL eder.'], n, 'tr')).length, 1);
  assert.deepEqual(hs(deste(['Nakit, alacaklar ve stoklar toplamı 70.000 TL eder.'], n, 'tr')), []);
});
test('A4 karşı örnekler: çıkarma dili (taban belirsiz), ikinci aday sayı, tek girdi → sınanmaz; reklam gideri toplamı aritmetikçe doğruysa bulgu değildir (üyelik sunucuda)', () => {
  const n = NOT.replace('current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $');
  assert.deepEqual(hs(deste(['Quick assets: Current assets excluding inventory ($70,000) and prepaid costs ($10,000) total $110,000.'], n)), []);
  assert.deepEqual(hs(deste(['The sum of cash and receivables is $100,000 in 2024 versus $95,000 earlier.'], n)), []);
  assert.deepEqual(hs(deste(['Total cash equals $45,000.'], n)), []);
  assert.deepEqual(hs(deste(['The sum of cash and advertising expense equals $70,000.'], n)), []);
});
const KAYNAK = [{ id: 1, title: 'Liquidity ratios', url: 'https://ornek.gov/oran', text: 'Formula: Current ratio = Current assets ÷ Current liabilities. Quick ratio = (Current assets - Inventory - Prepaid costs) / Current liabilities. Current assets include cash, short-term investments, receivables, inventory and prepaid costs.' }];
const ortak = (not, ham, srcs) => { const q = FX.finance.istek, bp = B96.hazirla(q.topic, not, 'en', q.slideCount, q.contentCount, srcs || KAYNAK, ''); return B96.isleOrtak(kopya(ham || HAM), bp, srcs || KAYNAK); };
const satir = (r, ad) => { for (const s of r.slides) for (const x of (s.table ? s.table.rows : [])) if (String(x[0]).startsWith(ad)) return x; return null; };
test('A5 calc yok: kaynak üyeliği ve tanımı verirse uygulama gerçek yazım asetatlarından hesaplar (cari 2, asit-test 1,2; değer kodda yok); farklı girdilerde 1,25 / 0,625', () => {
  let r = ortak(NOT); assert.deepEqual(r.iz.eksik, []); assert.equal(satir(r, 'Current ratio')[2], '2'); assert.equal(satir(r, 'Quick ratio')[2], '1.2'); assert.match(satir(r, 'Current assets')[0], /sum of the listed/); assert.equal(satir(r, 'Quick assets')[2], '$120,000');
  r = ortak(NOT.replace(/cash = 40000[^.]+100000 \$/, 'cash = 15000 $; short-term investments = 5000 $; receivables = 30000 $; inventory = 45000 $; prepaid costs = 5000 $; current liabilities = 80000 $'));
  assert.equal(satir(r, 'Current ratio')[2], '1.25'); assert.equal(satir(r, 'Quick ratio')[2], '0.625');
  assert.ok(!/\b(?:2\.0|1\.2)\b/.test(cut(SRV, 'const B96: any = (() => {', '/* #96 son */').replace(/[^\n]*(?:\/\*|\/\/)[^\n]*/g, '').match(/current ratio[^\n]{0,80}/gi)?.join(' ') || ''), 'sabit değer yok');
});
test('A6 alternatif geçerli tanım: asit-test esas tanımla 1,2 (hızlı varlıklar), yalnız stoku çıkaran alternatif AYRI satırda 1,3; üyelik kaynak cümlesine bağlı değil, sözleşmeden (v1.0 P02-MS)', () => {
  const alt = [{ ...KAYNAK[0], text: KAYNAK[0].text.replace(' - Prepaid costs', '') }];
  assert.equal(satir(ortak(NOT, null, alt), 'Quick ratio')[2], '1.2'); assert.equal(satir(ortak(NOT, null, alt), 'Quick ratio (only inventory excluded)')[2], '1.3');
  const gercekBenzeri = [{ id: 1, title: 'Financial ratios', url: 'https://ornek.gov/r', text: 'Formula: Current ratio = Current assets ÷ Current liabilities. Formula: Quick ratio = (Current assets – Inventory) ÷ Current liabilities. Current assets (including cash in the bank and accounts receivable) totalling $260,000.' }];
  const r = ortak(NOT, null, gercekBenzeri); assert.equal(satir(r, 'Current ratio')[2], '2', 'kaynak üyeliği sustuğunda da kullanıcı girdisi sözleşmeyle bağlanır'); assert.ok(!r.iz.eksik.some((e) => /Current ratio/i.test(e.olcu)), JSON.stringify(r.iz.eksik));
});
test('A7 karşı örnek (ilgisiz gider) ve eksik veri: toplam kurulmaz, 2,3 ya da başka uydurma sonuç yok', () => {
  let r = ortak(NOT.replace('current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $')); assert.equal(satir(r, 'Current ratio')[2], '2', 'reklam gideri cari varlığa girmez'); assert.equal(satir(r, 'Current assets')[2], '$200,000'); assert.match(JSON.stringify(r.slides), /Not used[^"]*advertising expense/);
  assert.ok(!JSON.stringify(r.slides).includes('2.3'));
  r = ortak(NOT.replace('current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $') + ' Current assets include cash but exclude inventory.'); assert.equal(satir(r, 'Current assets')[2], '$130,000', 'istekte dışlanan kalem düşer'); assert.equal(satir(r, 'Current ratio')[2], '1.3');
  r = ortak(NOT.replace('; current liabilities = 100000 $', '')); assert.equal(satir(r, 'Current ratio'), null); assert.ok(r.iz.eksik.length > 0);
});
test('A8 doğru calc korunur; yanlış calc (ters formül CL/CA) yalnız o adımda reddedilir, bağımsız doğru asit-test kalır', () => {
  const hc = kopya(HAM); hc.slides[2] = { title: 'Computing Current Ratio and Quick Ratio', kind: 'table', bullets: ['Current ratio = Current assets / Current liabilities [1]'], notes: '', src: [1],
    calc: { inputs: [['C', 'cash', 40000], ['STI', 'short-term investments', 20000], ['R', 'receivables', 60000], ['I', 'inventory', 70000], ['PC', 'prepaid costs', 10000], ['CL', 'current liabilities', 100000]].map(([k, label, v]) => ({ k, label, v, unit: '$' })),
      steps: [{ k: 'CA', label: 'Current assets', expr: 'C+STI+R+I+PC', unit: '$' }, { k: 'CR', label: 'Current ratio', expr: 'CA/CL', unit: '' }, { k: 'QR', label: 'Quick ratio', expr: '(CA-I-PC)/CL', unit: '' }], reading: '' } };
  let r = ortak(NOT, hc); assert.deepEqual(r.iz.red, []); assert.equal(satir(r, 'Current ratio')[2], '2'); assert.equal(satir(r, 'Quick ratio')[2], '1.2');
  const hw = kopya(hc); hw.slides[2].calc.steps[1].expr = 'CL/CA'; r = ortak(NOT, hw);
  assert.deepEqual(r.iz.red, ['kaynak_formul_tutarsiz']); assert.equal(satir(r, 'Quick ratio')[2], '1.2'); assert.equal(satir(r, 'Current ratio')[2], '—');
});

/* =============================== B · gereksinim =============================== */
const isle = async (konu, srvKod) => { const q = FX[konu].istek, iz = { tavily: [], yazim: null, arama: null };
  let x = derle(srvKod || SRV).replace(/^import [^\n]+\n/m, '');
  const metin = (t) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 9, candidatesTokenCount: 9 }, modelVersion: 'kayit' }), headers: { get: () => null } });
  const yok = { ok: false, status: 503, text: async () => '{}', json: async () => ({}), headers: { get: () => null } };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { const b = JSON.parse(init.body); iz.tavily.push(b.query); const n = iz.tavily.length; return { ok: true, status: 200, json: async () => ({ results: [0, 1, 2].map((i) => { const t = 'Belge ' + n + '-' + i + ' ' + 'abcdefghij'.slice(i, i + 4 + n) + '. ' + b.query + '. ' + q.instructions.replace(/\d+/g, '') + ' ' + q.topic;      /* aynı sayı imzası kaynakları kopya yapar (sameStory) */ return { url: 'https://ornek' + n + i + '.edu/yazi', title: 'Kaynak ' + n + '-' + i + ' ' + b.query.slice(0, 30), content: t, raw_content: t, score: 0.9 - i * 0.1 }; }) }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents.map((c) => c.parts.map((p) => p.text || '').join('')).join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/plan web research/i.test(sys)) { iz.arama = us; return metin(FX[konu].arama); } if (/SOURCES:/.test(us)) { iz.yazim = us; return metin(FX[konu].yazim); } return yok; }
    return yok; };
  const zincir = () => { const p = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? (a) => a({ data: null, error: null }) : k === 'maybeSingle' || k === 'single' ? async () => ({ data: null, error: null }) : () => p) }); return p; };
  const ENV = { SUPABASE_SERVICE_ROLE_KEY: 'yerel', GEMINI_API_KEY: 'k', TAVILY_API_KEY: 'k' };
  let h = null; new Function('createClient', 'Deno', 'fetch', x)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), { serve: (y) => { h = y; }, env: { get: (y) => ENV[y] || '' } }, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => {};
  try { const res = await h(new Request('http://y/', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify({ action: 'research', ...q, tone: 'academic', meaningCheck: false, expandNotes: false }) })); iz.st = res.status; iz.j = await res.json().catch(() => null); }
  finally { console.log = lg; console.warn = w; console.error = e; }
  return iz; };
const satirAl = (t, bas) => (String(t || '').split('\n').find((l) => l.startsWith(bas)) || '');
const BILESEN = (konu) => { const q = FX[konu].istek, v = B96.verilenAl(q.instructions); return B96.gereksinim(q.topic, v.kalan, q.language === 'tr' ? 'tr' : 'en', q.slideCount, () => q.contentCount).bilesen.map((b) => b.ad); };
const k5 = (t) => (String(t).toLocaleLowerCase('tr').match(/[\p{L}\p{N}]{2,}/gu) || []).map((w) => w.slice(0, 5));
test('B1 ML: 10 bileşenin hepsi planlayıcı isteminde, ASPECTS satırında ve en az bir Tavily sorgusunda; sorgu ≤ 4 (gerçek ML yanıtları yeniden oynatılır)', async () => {
  const BL = BILESEN('ml'); assert.equal(BL.length, 10, BL.join('; '));
  const iz = await isle('ml'); assert.equal(iz.st, 200); assert.ok(iz.tavily.length <= 4, iz.tavily.length);
  const asp = satirAl(iz.yazim, 'ASPECTS: '), gerekli = satirAl(iz.arama, 'REQUIRED COMPONENTS');
  BL.forEach((b) => { assert.ok(asp.includes(b), 'ASPECTS: ' + b); assert.ok(gerekli.includes(b), 'planlayıcı: ' + b);
    assert.ok(iz.tavily.some((q) => k5(b).every((r) => k5(q).includes(r) || k5(q).some((w) => w.startsWith(r)))), 'sorgu: ' + b + ' | ' + iz.tavily.join(' || ')); });
});
test('B2 Financial: 9 bileşenin hepsi ASPECTS satırında; sorgu ≤ 4; mutasyon (eski 6 sınırı) → ML\'de SVM/KNN/K-Means/YSA düşer', async () => {
  const BL = BILESEN('finance'), iz = await isle('finance'); assert.equal(iz.st, 200); assert.ok(iz.tavily.length <= 4);
  const asp = satirAl(iz.yazim, 'ASPECTS: '); BL.forEach((b) => assert.ok(asp.includes(b), 'ASPECTS: ' + b));
  const a = '.filter((a: string) => a.length > 2) : [];'; assert.equal(SRV.split(a).length, 2);
  const m = await isle('ml', SRV.split(a).join('.filter((a: string) => a.length > 2).slice(0, 6) : [];').replace('.slice(0, Math.max(6, G0bil.length))', '.slice(0, 6)'));
  assert.ok(!satirAl(m.yazim, 'ASPECTS: ').includes('SVM'), 'mutasyon yakalanmalı');
});
const Gml = () => { const q = FX.ml.istek, v = B96.verilenAl(q.instructions); return Object.assign(B96.gereksinim(q.topic, v.kalan, 'tr', q.slideCount, () => q.contentCount), { boyut: [] }); };      /* v1.0 P02-MS: bu testler yalnız BİLEŞEN kapsamını sınar; boyut kapsamı sunum-p02-mimari.js'te */
const tablo = (title, rows) => ({ title, kind: 'table', bullets: [], table: { rows } });
test('B3 K6: gerçek ML yazımındaki "Doğrusal Regresyon | Denetimli | …" satırı regresyonu kapsar (nitelik hücresindeki bileşen adı satırı geçersiz kılmaz)', () => {
  const S = J.jsonCoz(FX.ml.yazim).slides, E = B96.gerekEksik(Gml(), S, () => 'ok', []);
  assert.ok(!E.includes('doğrusal regresyon') && !E.includes('lojistik regresyon'), E.join('; '));
});
test('B4 özellik aktarımı yok: satır öznesi ilk hücre; nitelik hücresindeki bileşen kapsam almaz, iki bileşenli satır başlığı ve öznesiz satır kimseye yazılmaz', () => {
  const G = Gml(); const say = (rows) => B96.gerekEksik(G, [tablo('Karşılaştırma tablosu', rows)], () => 'ok', []);
  let E = say([['Random Forest', 'Karar ağaçları topluluğu', 'Yüksek doğruluk, aşırı öğrenmeye dayanıklı'], ['Random Forest', 'Paralel eğitim', 'Değişken önemini raporlar']]);
  assert.ok(!E.includes('Random Forest'), 'RF kapsandı'); assert.ok(E.includes('karar ağaçları'), 'karar ağaçlarına RF niteliği aktarıldı');
  E = say([['SVM ve KNN', 'Mesafe ve sınır temelli sınıflandırma', 'Ölçeklemeye duyarlı yöntemler'], ['SVM ve KNN', 'Küçük veri', 'Yüksek hesaplama']]);
  assert.ok(E.includes('SVM') && E.includes('KNN'));
  E = say([['Mimari', 'SVM ve KNN', 'Çok katmanlı ağ yapısı derin öğrenme'], ['Veri', 'SVM ve KNN', 'Büyük karmaşık veri gerektirir']]);
  assert.ok(E.includes('SVM') && E.includes('KNN'));
});
test('B5 başlık eşleşmesi kapsam değildir: başlığı "SVM" olan ama içeriği olmayan asetat SVM\'i kapsamaz (desteksiz)', () => {
  const E = B96.gerekEksik(Gml(), [{ title: 'SVM', kind: 'list', bullets: ['SVM', 'Destek'] }], () => 'ok', []);
  assert.ok(E.includes('SVM')); assert.ok(E.baslikli.includes('SVM'));
});

summary();
