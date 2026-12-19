/* STUDENT FIRST P1-04 — sunum-84-motor.js'in gerçek-işleyici düzeneğinin (kos) birebir kopyası; yalnız dışa aktarılır. Sağlayıcılar taklit; canlı çağrı yok. */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { readSource } = require('./_ts-extract.js');
const B413 = require('./fixtures/benchmark-v1-413.json');
const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
/* #95-R3-FINAL §5: edge örneğinin kimliği (EK_ORNEK) her açılışta rastgele; düzenekte bir kos = bir örnek, kimliği o.ornek (varsayılan ORNEK).
   Değiştirilen yalnız rastgelelik kaynağıdır (saat taklidi gibi); karşılaştırma kuralı gerçek koddur. */
const ORNEK = 'a0a0a0a0a0a0a0a0', ORNEK_SATIR = 'EK_ORNEK = crypto.randomUUID().replace(/-/g, "").slice(0, 16);';
const ornekli = (src, id) => { assert.equal(src.split(ORNEK_SATIR).length, 2, 'EK_ORNEK satırı tek yerde'); return src.replace(ORNEK_SATIR, 'EK_ORNEK = ' + JSON.stringify(id || ORNEK) + ';'); };
const derle = (src, id) => ts.transpileModule(ornekli(src, id), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const F21 = B413['21'];
const YAZAR = { title: 'x', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Identity security', kind: 'list', bullets: ['Multi-factor authentication: reduces account takeover.'], notes: 'n', src: [1], design: 'icons', role: 'mechanism' },
  { title: 'Backups', kind: 'list', bullets: ['Backups are kept offline.'], notes: 'n', src: [2], design: 'hologram', role: 'nonsense' }] };
/* #95-R4 B02-A: biletin kaydını veren tarama konulu üretim (düşen plan öğesi p2 "Limitations of screening tests"; parçalar sunucudan) */
const TX_TA = 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures. Low prevalence lowers the positive predictive value even when specificity is 95%. Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Screening programmes also need trained staff and follow-up capacity in every region.';
const SR_TA = [{ id: 1, title: 'CDC screening basics', url: 'https://www.cdc.gov/screening/basics', site: 'cdc.gov', date: '2024', text: TX_TA + ' ' + TX_TA.replace(/Screening/g, 'Population screening'), snippet: TX_TA },
  { id: 2, title: 'WHO screening programmes', url: 'https://www.who.int/screening', site: 'who.int', date: '2023', text: 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Organised screening programmes invite people at regular intervals.', snippet: 'Organised screening' }];
const Y_TA = { title: 'Medical screening', cover_image: { q: '', entity: '' }, slides: [
  { title: 'What screening does', kind: 'list', bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', 'Low prevalence lowers the positive predictive value even when specificity is 95% [1]'], notes: 'n', src: [1], role: 'definition' },
  { title: 'Limitations of screening tests', kind: 'list', bullets: [], notes: 'n', src: [1], role: 'critique' },
  { title: 'Organised programmes', kind: 'list', bullets: ['Organised screening programmes invite people at regular intervals [2]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: 'n', src: [2], role: 'evidence' }] };
const URET = (ek) => Object.assign({}, B413['21'].govde, { topic: 'Limitations of medical screening tests', instructions: '', language: 'en' }, ek || {});
const gm = (metin, finish) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: finish || 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });

/* sunucu: Tavily + Groq + Gemini taklidi. o.gemini(us, sys) → yanıt; yoksa yazım için YAZAR */
const kos = async (govde, o) => {
  o = o || {}; const say = { gYaz: 0, gDiger: 0, qYaz: 0, qPlan: 0 }, gonder = [], uyari = []; let faz = 'ana';
  /* #95-R4 B02-A: asetat_uret bileti gerçek üretimin örnek içi kaydına bağlı. TA gövdesi (işaretli işlev) varsa ve o.once verilmemişse aynı örnekte önce
     tarama konulu gerçek bir üretim (URET) koşar; o sırada testin sağlayıcı taklitleri ve sayaçları kullanılmaz (önceden yetkili ana çağrılar ayrı sayılır). */
  const taVar = [].concat(govde).some((g) => typeof g === 'function' && g.__ta);
  if (o.once === undefined && taVar) o = Object.assign({ once: URET(), yazar: Y_TA, srcs: SR_TA }, o);
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});      /* #88: Groq bütçesi çıktıyı da sayar; ücretsiz 8000 TPM'de yazım isteği gitmez (yayin-kapisi F0) */
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: (o.srcs || F21.srcs).map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) { say.gYaz++; const model = (url.match(/models\/([^:]+):/) || [])[1]; gonder.push({ p: 'gemini', us, sys, model }); return o.gemini ? o.gemini(us, sys, model) : gm(JSON.stringify(o.yazar || YAZAR)); }
      if (faz === 'once') return hataY(404);
      say.gDiger++; return o.geminiDiger ? o.geminiDiger(us, sys, (url.match(/models\/([^:]+):/) || [])[1]) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.qPlan++; return gq(JSON.stringify(F21.arama)); }
    if (!/SOURCES:/.test(us)) return faz === 'once' ? gq('{}') : o.groqDiger ? o.groqDiger(us, sys) : gq('{}');
    say.qYaz++; gonder.push({ p: 'groq', us, sys, cikis: g.max_completion_tokens || 0 }); return o.groq ? o.groq(us, sys) : gq(JSON.stringify(o.yazar || YAZAR));
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || (o.ornek ? derle(SRV_K, o.ornek) : SRV))(() => ({ auth: { getUser: async () => (o.oturumsuz ? { data: { user: null }, error: { message: 'yok' } } : { data: { user: { id: o.uid || 'u-ok', is_anonymous: !!o.anonim } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = (...a) => log.push(a.join(' ')); console.error = () => {}; console.warn = (...a) => uyari.push(a.join(' '));
  /* #95-R3 §7: govde dizi ise aynı işlem örneğinde (bellek içi sayaç/kilit ortak) sırayla, o.esZaman ise eşzamanlı; ham dize gövde bozuk istek içindir */
  const bir = async (g) => { g = await g;      /* AC-1: gövde işlevi söz (Promise) döndürebilir (örnek içi ekBilet gibi eşzamansız hazırlık); düz gövde aynen */
    const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: typeof g === 'string' ? g : JSON.stringify(Object.assign({ meaningCheck: false, expandNotes: false }, g)) }));
    let j = null; try { j = await x.json(); } catch (er) { j = null; } return { status: x.status, j }; };
  const coz = (g, R, ON) => { while (typeof g === 'function') g = g(R, ON); return g; };
  try { let ON = null; if (o.once) { faz = 'once'; ON = []; for (const g of [].concat(o.once)) ON.push(await bir(g)); faz = 'ana'; Object.keys(say).forEach((k) => { say[k] = 0; }); gonder.length = 0; }
    if (Array.isArray(govde)) { const R = o.esZaman ? await Promise.all(govde.map((g) => bir(coz(g, [], ON)))) : []; if (!o.esZaman) for (const g of govde) R.push(await bir(coz(g, R, ON))); return { R, ON, say, gonder, uyari, log }; }
    const x = await bir(coz(govde, [], ON)); return Object.assign(x, { ON, say, gonder, uyari, log }); } finally { console.log = lg; console.warn = w; console.error = e; }
};
module.exports = { kos, G: (ek) => Object.assign({}, F21.govde, ek || {}), gm, gq, hataY, F21, YAZAR, SRV_K, derle };
