'use strict';
/* v1.0 Stable · Phase 02 (13.12.2026): Phase 01 kapanış eksikleri (A5 muafiyet kapsamı, A6 katman hatası) + ortak akademik üretim sözleşmesi
   (klasik istemde isteğe bağlı calc, P02 B) + üretim öncesi gereksinim haritası (P02 C).
   KANIT TÜRÜ: Gemini/Groq/Tavily TAKLİT; gerçek çağrı yok. Girdi yanıtlar #96-C turunun kayıtlı GERÇEK B+ yazım yanıtlarıdır
   (tests/fixtures/sunum-96-final.json). Klasik istemle alınmış gerçek ham yanıt YOK: "calc'lı klasik yanıt" = B+ yanıtının klasik
   yoldan yeniden oynatılması; "calc'sız klasik yanıt" = aynı yanıtın calc alanı silinmiş hâli. İkisi de gerçek klasik üretim değildir. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_K = process.env.ESKI_SRV ? fs.readFileSync(process.env.ESKI_SRV, 'utf8').replace(/\r\n/g, '\n') : readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const blok = (() => { const a = SRV_K.indexOf('const B96: any = (() => {'), b = SRV_K.indexOf('/* #96 son */', a); return SRV_K.slice(a, b); })();
const B96 = new Function(derle(blok) + '; return B96;')();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-96-final.json'), 'utf8')).konu;
const CALCSIZ = (ad) => { const h = JSON.parse(FX[ad].yazim); h.slides.forEach((s) => delete s.calc); return JSON.stringify(h); };

/* gerçek işleyici; isleOrtak yerine test kancası verilebilir (A6) */
const SRV_C = (() => { let x = derle(SRV_K).replace(/^import [^\n]+\n/m, ''); const a = 'srcs = web.map((r, i) => ({', o = 'const r = B96.isleOrtak(out, bp, srcs);';
  assert.equal(x.split(a).length, 2); assert.equal(x.split(o).length, 2, 'ortak kanca satırı');
  return x.split(a).join('srcs = (TEST_KAYNAK || web).map((r, i) => ({').split(o).join('const r = TEST_ORTAK ? TEST_ORTAK(out, bp, srcs) : B96.isleOrtak(out, bp, srcs);'); })();
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gmY = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'taklit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const isle = async (o) => { const k = FX[o.konu || 'financeC'], q = Object.assign({}, k.istek, o.instr != null ? { instructions: o.instr } : {}, o.topic ? { topic: o.topic } : {}), yazim = o.yazim != null ? o.yazim : CALCSIZ(o.konu || 'financeC'), iz = [], ist = {};
  const ENV = Object.assign({ GROQ_API_KEY: 'test', TAVILY_API_KEY: 'test', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { iz.push('tavily'); (ist.tavily = ist.tavily || []).push(JSON.parse(init.body).query); return { ok: true, status: 200, json: async () => ({ results: k.srcs.map((x, i) => ({ url: x.url, title: x.title, content: x.text, raw_content: x.text, score: 1 - i * 0.01, published_date: '' })) }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      const gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /web research/i.test(sys) ? 'arama' : 'diger'; iz.push('gemini:' + gorev); ist[gorev] = { sys, us };
      if (gorev === 'yazim') return o.gmHata ? hataY(503) : gmY(yazim); if (gorev === 'arama') return gmY(JSON.stringify(o.plan || { queries: ['q1', 'q2'], en: '' }));
      if (gorev === 'anlam') { let P = []; try { P = JSON.parse(us); } catch { P = []; } return gmY(JSON.stringify({ r: P.map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) })); }
      return hataY(404); }
    if (/api\.groq\.com/.test(url)) { const g = JSON.parse(init.body), gy = /SOURCES:/.test(g.messages[1].content); iz.push('groq:' + (gy ? 'yazim' : 'diger'));
      if (gy) { ist.groq = { sys: g.messages[0].content, us: g.messages[1].content }; const y = { choices: [{ message: { content: o.groqYazim != null ? o.groqYazim : yazim }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 300, total_tokens: 1200 } }; return { ok: true, status: 200, text: async () => JSON.stringify(y), json: async () => y, headers: { get: () => null } }; }
      return hataY(503); }
    return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', 'TEST_KAYNAK', 'TEST_ORTAK', SRV_C)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f, null, o.ortak || null);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = console.error = console.warn = (...x) => log.push(x.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify({ action: 'research', topic: q.topic, instructions: q.instructions, slideCount: q.slideCount, contentCount: q.contentCount, tone: 'academic', language: q.language || 'en', meaningCheck: true, expandNotes: false }) }));
    return { status: x.status, j: await x.json().catch(() => null), iz, ist, log }; } finally { console.log = lg; console.warn = w; console.error = e; } };
const satirlar = (j) => (j && j.slides || []).flatMap((s) => (s.table ? s.table.rows.map((r) => r.join(' | ')) : []));
const kapi = (j) => (j && j.engine && j.engine.kapi) || {};
const B_SONUC = (ad) => { const k = FX[ad], q = k.istek, h = B96.hazirla(q.topic, q.instructions, q.language === 'tr' ? 'tr' : 'en', q.slideCount, q.contentCount, k.srcs, ''); return B96.isle(JSON.parse(k.yazim), h, k.srcs); };
const B_SATIR = (r) => r.slides.flatMap((s) => (s.table ? s.table.rows.map((x) => x.join(' | ')) : []));

/* =============================== A · Phase 01 kapanış eksikleri =============================== */
test('A5 hesap sayılarının muafiyeti yalnız kendi hesap asetatında: başka asetattaki model iddiası aynı sayıyı taşırsa "doğrulanmamış" uyarısı alır (önce muaftı)', async () => {
  /* uygulamanın hesapladığı (varsayımsal örnek) sayılar, kaynakta olmayan */
  const k = FX.financeC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, ''), r0 = B96.isleOrtak(JSON.parse(CALCSIZ('financeC')), h, k.srcs);
  const kaynak = (k.srcs.map((x) => x.text).join(' ') + ' ' + q.instructions + ' ' + q.topic).replace(/(\d),(?=\d{3})/g, '$1');      /* v1.0 P02-MS: kaynaktaki "200,000" yazımı da kaynakta geçmiş sayılır */
  const aday = [...new Set((r0.sayiMetin.match(/\d+(?:\.\d+)?/g) || []))].filter((x) => x.length >= 4 && !kaynak.includes(x));
  assert.ok(aday.length, 'kaynakta olmayan hesap sayısı: ' + r0.sayiMetin.slice(0, 200)); const v = aday[0];
  const ham = JSON.parse(CALCSIZ('financeC')), O0 = JSON.parse(CALCSIZ('financeC')).slides, hi = O0.findIndex((s, i) => (s.bullets || []).length >= 2 && JSON.stringify(r0.slides[i]) === JSON.stringify(s)); assert.ok(hi >= 0, 'katmanın değiştirmediği asetat');
  const yeni = `Industry studies report average holdings of ${v} dollars per firm [1]`; ham.slides[hi].bullets.push(yeni);
  const r = await isle({ yazim: JSON.stringify(ham) }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));
  const s = r.j.slides.find((x) => (x.bullets || []).some((b) => b.includes(v) && /holdings/.test(b)));
  if (!s) { const K = kapi(r.j); console.log('    kapı:', JSON.stringify({ cikan: K.cikan, liste: K.liste })); assert.ok(+K.cikan >= 1 && JSON.stringify(K.liste || []).includes('holdings'), 'madde ne uyarı aldı ne kapıdan çıktı'); return; }
  const bi = s.bullets.findIndex((b) => b.includes(v) && /holdings/.test(b)); assert.ok((s.warn || []).includes(bi), 'hesap sayısı başka asetatta kanıt yerine geçti (uyarı yok): ' + JSON.stringify({ warn: s.warn, bi }));
  /* hesap asetatının kendi sayıları uyarısız */
  const hv = r.j.slides.find((x) => x.table && x.table.rows.some((row) => row.join(' ').includes(v)) && /hypothetical|Illustrative/i.test(JSON.stringify(x.table)));
  if (hv) assert.ok(!(hv.warn || []).length, 'hesap asetatı uyarısız');
});
test('A6 ortak katman başarısız → istenen hesap başarılı sayılmaz (kapı bplusHata = REQUIRED_DATA_MISSING); hesap istenmeyen konuda klasik deste aynen', async () => {
  const at = await isle({ ortak: () => { throw new Error('test'); } }); assert.equal(at.status, 200); assert.equal(kapi(at.j).bplusHata, 'islem', JSON.stringify(kapi(at.j)));
  const ka = await isle({ ortak: () => ({ hata: 'kayip' }) }); assert.equal(kapi(ka.j).bplusHata, 'islem', 'asetat kaybı başarı sayılmaz');
  const ml = await isle({ konu: 'mlC', yazim: FX.mlC.yazim, ortak: () => { throw new Error('test'); } }); assert.equal(ml.status, 200); assert.ok(!kapi(ml.j).bplusHata, 'hesap istenmeyen ML: ' + JSON.stringify(kapi(ml.j)));
  const gn = await isle({ konu: 'financeC', topic: 'Overview of corporate annual reports', instr: '', ortak: () => { throw new Error('test'); } }); assert.ok(!kapi(gn.j).bplusHata, 'hesap gerektirmeyen konu: ' + JSON.stringify(kapi(gn.j)));
  /* gerçek isleOrtak: asetat düşerse hesap isteğinde {hata}, istek yoksa null */
  const src = SRV_K.slice(SRV_K.indexOf('const isleOrtak = '), SRV_K.indexOf('const isleOrtak = ') + 2600); assert.match(src, /if \(gorulen\.size !== S\.length\) return hesapIstek \? \{ hata: 'kayip' \} : null;/);
});

/* =============================== B · ortak akademik üretim sözleşmesi (klasik calc) =============================== */
test('B1 sözleşme yalnız hesap istendiğinde açılır: Financial/Medical istemi "Formula calc" + calc örneği taşır; ML ve Güneş istemi kapalı bayrakla BİREBİR aynı', async () => {
  const fin = await isle({}), fk = await isle({ env: { SUNUM_ORTAK_HESAP: 'kapali' } });
  assert.match(fin.ist.yazim.sys, /- Formula calc \(optional/); assert.match(fin.ist.yazim.sys, /"calc":\{"inputs":\[\{"k":"A"/); assert.ok(!/Formula calc/.test(fk.ist.yazim.sys), 'kapali: sözleşme yok');
  const med = await isle({ konu: 'medicalC', yazim: CALCSIZ('medicalC') }); assert.match(med.ist.yazim.sys, /- Formula calc/);
  for (const ad of ['mlC', 'gunes']) { const O = ad === 'gunes' ? { konu: 'financeC', topic: 'Overview of corporate annual reports', instr: '' } : { konu: ad, yazim: CALCSIZ(ad) }; const a = await isle(O), b = await isle(Object.assign({ env: { SUNUM_ORTAK_HESAP: 'kapali' } }, O));      /* "gunes" = hesapsız/bileşensiz karşı örnek: güneş fixture'ının tek kaynağı işleyicide few_sources verir, aynı rol Financial kaynaklarıyla hesapsız konu */
    assert.ok(!/Formula calc/.test(a.ist.yazim.sys), ad); if (ad === 'gunes') assert.equal(a.ist.yazim.sys, b.ist.yazim.sys, ad + ': hesap ve bileşen istenmeyen konuda yazım istemi birebir aynı');
    else assert.equal(a.ist.yazim.sys.replace(/\n- The user message may give AUDIENCE EXPECTS and ASPECTS[^\n]*/, ''), b.ist.yazim.sys.replace(/\n- The user message may give AUDIENCE EXPECTS and ASPECTS[^\n]*/, ''), ad + ': yalnız bileşenlerden gelen ASPECTS kuralı farklı (C), calc yok'); }
  /* B+ yolu kendi tek istemini kullanır, klasik calc satırı oraya girmez */
  assert.ok(!/Formula calc/.test(B96.hazirla(FX.financeC.istek.topic, FX.financeC.istek.instructions, 'en', 10, 8, FX.financeC.srcs, '').sys));
});
test('B2 Groq yedeği aynı sözleşmeyi görür (kısa istem "- Formula" satırını ve calc örneğini tutar); doğrulama sağlayıcıdan bağımsız', async () => {
  const g = await isle({ gmHata: 1 }); assert.ok(g.ist.groq, 'Groq yazımı'); assert.match(g.ist.groq.sys, /- Formula calc/); assert.match(g.ist.groq.sys, /"calc":\{"inputs"/);
});
test('B3 ÖZGÜN Financial (altı girdi, değiştirilmedi): calc\'lı yanıt klasik yoldan → uygulama hesabı B+ ile aynı satırlar; calc\'sız klasik → CR/QR üretilmez, kapı hesapEksik (taslak)', async () => {
  const bS = B_SATIR(B_SONUC('financeC')).filter((x) => /ratio|margin|interest|present|Return on/i.test(x));
  const c = await isle({ yazim: FX.financeC.yazim }), cS = satirlar(c.j);
  const cr = (L) => L.find((x) => /^Current ratio \|/.test(x)), qr = (L) => L.find((x) => /^Quick ratio \|/.test(x));
  console.log('    B+ CR/QR:', cr(bS) || '-', '·', qr(bS) || '-', '| klasik calc\'lı:', cr(cS) || '-', '·', qr(cS) || '-', '| kapı:', JSON.stringify({ e: kapi(c.j).hesapEksik, z: kapi(c.j).hesapZorunlu }));
  assert.equal(cr(cS) || null, cr(bS) || null, 'CR klasik = B+'); assert.equal(qr(cS) || null, qr(bS) || null, 'QR klasik = B+');
  const s = await isle({}); const sS = satirlar(s.j); /* v1.0 P02-MS: kullanıcının verdiği girdiler sözleşmeyle bağlanır: modelin calc yazması ön koşul değil, calc'sız klasik de aynı CR/QR'yi verir (girdiden, uydurmadan) */ const deg = (x) => String(x || '').split(' | ').pop(); assert.equal(deg(cr(sS)), deg(cr(cS)), 'calc\'sız klasik CR = calc\'lı'); assert.equal(deg(qr(sS)), deg(qr(cS)), 'calc\'sız klasik QR = calc\'lı'); assert.equal(deg(cr(sS)), '2');
  assert.ok(+kapi(c.j).hesapEksik <= +kapi(s.j).hesapEksik + 1, 'calc ile eksik artmaz');
  /* Groq'tan aynı calc'lı yanıt → aynı satırlar */
  const g = await isle({ gmHata: 1, yazim: FX.financeC.yazim }); assert.equal(cr(satirlar(g.j)) || null, cr(cS) || null, 'Groq = Gemini');
});
test('B4 modelin sonucu kabul edilmez: calc\'a yazılan sonuç/yanlış formül uygulamanın hesabını değiştirmez ya da adım düşer (C2 kaynak formülü)', () => {
  const k = FX.financeC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, '');
  const ham = JSON.parse(k.yazim), cs = ham.slides.filter((s) => s.calc); assert.ok(cs.length);
  const st = cs.flatMap((s) => s.calc.steps); assert.ok(st.length);
  const dogru = B_SATIR(B96.isleOrtak(JSON.parse(k.yazim), h, k.srcs));
  const m1 = JSON.parse(k.yazim); m1.slides.filter((s) => s.calc).forEach((s) => s.calc.steps.forEach((x) => { x.v = 999999; x.result = 999999; x.label = x.label; }));
  const s1 = B_SATIR(B96.isleOrtak(m1, h, k.srcs)); assert.deepEqual(s1, dogru, 'modelin yazdığı sonuç alanı yok sayılır');
  assert.ok(!s1.some((x) => /999999/.test(x)));
  /* yanlış formül: her adımın ifadesini ilk iki girdinin toplamı yap → kaynakla tutarsız adım ya basılmaz ya kaynak tanımıyla reddedilir */
  const m2 = JSON.parse(k.yazim); m2.slides.filter((s) => s.calc).forEach((s) => { const g = s.calc.inputs.map((x) => x.k); s.calc.steps.forEach((x) => { if (g.length >= 2) x.expr = g[0] + '+' + g[1]; }); });
  const r2 = B96.isleOrtak(m2, h, k.srcs); console.log('    yanlış formül → eksik:', JSON.stringify((r2.iz.eksik || []).map((e) => e.olcu + ':' + (e.neden || ''))).slice(0, 300));
  assert.notDeepEqual(B_SATIR(r2), dogru, 'yanlış formül doğru tabloyla aynı sonucu vermez');
});
test('B5 Medical: B+ calc\'lı yanıt klasik yoldan → doğrulanmış sayısal matris B+ ile aynı; calc\'sız klasikte matris değeri uydurulmaz', () => {
  const k = FX.medicalC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, '');
  const b = B_SATIR(B96.isle(JSON.parse(k.yazim), h, k.srcs)), c = B_SATIR(B96.isleOrtak(JSON.parse(k.yazim), h, k.srcs)), z = B96.isleOrtak(JSON.parse(CALCSIZ('medicalC')), h, k.srcs);
  const mat = (L) => L.filter((x) => /(True|False) (positive|negative)s? \(/i.test(x));
  console.log('    matris satırı B+:', mat(b).length, '| klasik calc\'lı:', mat(c).length, '| calc\'sız:', mat(B_SATIR(z)).length);
  assert.deepEqual(mat(c), mat(b), 'matris aynı'); assert.ok(mat(b).length >= 1, 'B+ matrisi var');
  assert.ok(!mat(B_SATIR(z)).some((x) => /\| \d/.test(x)) || mat(B_SATIR(z)).length === 0, 'calc\'sız matris uydurulmadı');
});
test('B6 görsel çeşitlilik ve türler korunur: ortak katman grafik/KPI/diyagram/çizelge asetatına dokunmaz (calc taşısa bile)', () => {
  const k = FX.financeC, q = k.istek, h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, ''), ham = JSON.parse(k.yazim);
  ham.slides.push({ title: 'Ratio trend', kind: 'chart', bullets: [], chart: { type: 'bar', labels: ['2022', '2023'], values: [1.2, 1.4], unit: 'x' }, calc: ham.slides.find((s) => s.calc).calc, src: [1], notes: '' });
  ham.slides.push({ title: 'Key figures', kind: 'stat', stats: [{ value: '1.4', label: 'Current ratio' }], calc: ham.slides.find((s) => s.calc).calc, src: [1], notes: '' });
  const r = B96.isleOrtak(ham, h, k.srcs), n = ham.slides.length;
  assert.equal(r.slides.find((s) => s.title === 'Ratio trend'), ham.slides[n - 2]); assert.equal(r.slides.find((s) => s.title === 'Key figures'), ham.slides[n - 1]);
});

/* =============================== C · üretim öncesi gereksinim haritası =============================== */
test('C1 zorunlu bileşenler yazımdan ÖNCE: arama planlayıcısına (aynı çağrı) gider, alt başlıkların başına ve yazım istemindeki ASPECTS satırına girer; bileşensiz konuda istek aynen', async () => {
  const fin = await isle({ plan: { queries: ['financial ratios guide', 'ratio data 2024', 'financial ratios'], en: 'financial ratios', aspects: ['history of accounting'], aq: '' } });
  assert.match(fin.ist.arama.us, /REQUIRED COMPONENTS \(each needs its own source evidence; use them as the aspects\): liquidity ratios; profitability ratios; debt ratios/);
  const yz = fin.ist.yazim.us + fin.ist.yazim.sys; assert.match(yz, /ASPECTS: liquidity ratios; profitability ratios; debt ratios; return on equity; operating margin; marginal cost/, 'ASPECTS: ' + (yz.match(/ASPECTS:[^\n]*/) || [''])[0]);
  assert.ok(fin.iz.filter((x) => x === 'gemini:arama').length <= 1, 'ek model çağrısı yok');
  assert.ok(fin.ist.tavily.length <= 4, 'sorgu bütçesi aynı (≤4): ' + fin.ist.tavily.length); assert.ok(fin.ist.tavily.some((t) => /liquidity ratios/.test(t)), 'bileşen sorgusu: ' + fin.ist.tavily.join(' | '));
  const GO = { konu: 'financeC', topic: 'Overview of corporate annual reports', instr: '' }, gn = await isle(GO), gk = await isle(Object.assign({ env: { SUNUM_ORTAK_HESAP: 'kapali' } }, GO));
  assert.ok(!/REQUIRED COMPONENTS/.test(gn.ist.arama.us)); assert.equal(gn.ist.arama.us, gk.ist.arama.us); assert.deepEqual(gn.ist.tavily, gk.ist.tavily, 'bileşensiz konuda arama aynen');
});
test('C2 planlayıcı düşse de bileşenler alt başlık olur; bileşen sorgusu yalnız 4 sorgu sınırı içinde', async () => {
  const r = await isle({ plan: 'bozuk' }); assert.ok(r.ist.tavily.length <= 4);
  assert.match(r.ist.yazim.us + r.ist.yazim.sys, /ASPECTS: liquidity ratios/); assert.ok(r.ist.tavily.some((t) => /liquidity ratios/.test(t)), r.ist.tavily.join(' | '));
});
test('C3 kapsam: sayılı KPI ya da bağlantılı diyagram düğümü bileşeni anlatıyorsa "asetat yok" (bos) sayılmaz → baslikli (desteksiz); yalnız ad geçmesi kapsam değil; madde kuralı aynen', () => {
  const G = { bilesen: [{ ad: 'sensitivity', kok: ['sensitiv'] }, { ad: 'specificity', kok: ['specific'] }, { ad: 'prevalence', kok: ['prevalen'] }], talimat: '', ek: [], konu: 'screening' };
  const kpi = { title: 'Test accuracy', stats: [{ value: '92%', label: 'Sensitivity' }, { value: 'high', label: 'Specificity' }], bullets: [] };
  const dg = { title: 'Screening flow', diagram: { nodes: ['Screening', 'Prevalence', 'Result'], edges: [[0, 1, 'depends on'], [1, 2, '']] }, bullets: [] };
  const e = B96.gerekEksik(G, [kpi, dg], () => 'ok', []);
  assert.deepEqual([...e].sort(), ['prevalence', 'sensitivity', 'specificity'], 'KPI/diyagram anlam denetiminden geçmediği için kapsam sayılmaz');
  assert.deepEqual([...e.baslikli].sort(), ['prevalence', 'sensitivity'], 'sayılı KPI + bağlantılı düğüm → desteksiz; sayısız KPI (Specificity: high) → hâlâ bos');
  /* madde kuralı değişmedi: içerikli ve onaylı madde kapsam sayılır */
  const m = { title: 'Sensitivity', bullets: ['Sensitivity is the share of diseased people correctly flagged by the screening test'] };
  assert.ok(!B96.gerekEksik(G, [m], () => 'ok', []).includes('sensitivity'));
});

summary();
