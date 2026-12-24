/* ==========================================================================
   tests/_ek-kos.js — AC-2/AC-3 düzeneği: GERÇEK sunum-research işleyicisi + PGlite'ta üç göç (20261215 → 20261219 → 20261220), sağlayıcılar taklit.
   tests/sunum-v3-faz4.js düzeneğinin (ESKİ göçle koşar) kopyası; fark: göç listesi MIGS parametresi, presentations satırı yardımcıları.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { readSource } = require('./_ts-extract.js');
const MIGS = ['20261215_sunum_ek_bilet.sql', '20261219_sunum_ek_fiziksel.sql', '20261220_sunum_ek_defter.sql'];
const B413 = require('./fixtures/benchmark-v1-413.json');
const { pgKur } = require('./_pglite-taban.js');
const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const INK = readSource('js/acadex-ink.js');
const EK_HAK = +(/const EK_HAK = (\d+)/.exec(SRV_K) || [])[1];

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222', U3 = '33333333-3333-4333-8333-333333333333', MISAFIR = '99999999-9999-4999-8999-999999999999';
const ORNEK_SATIR = 'EK_ORNEK = crypto.randomUUID().replace(/-/g, "").slice(0, 16);';
const derle = (src, id) => { assert.equal(src.split(ORNEK_SATIR).length, 2, 'EK_ORNEK satırı tek yerde');
  return ts.transpileModule(src.replace(ORNEK_SATIR, 'EK_ORNEK = ' + JSON.stringify(id) + ';'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, ''); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };

/* AC-5: isteğe bağlı site_settings (kapı anahtarları): { akilli_editor: { acik: true } } — verilmezse eski davranış (hep boş) */
const siteZincir = (M) => { let k = null; const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'eq' ? (c, v) => { if (c === 'key') k = v; return q; } : p === 'maybeSingle' || p === 'single' ? async () => ({ data: k && Object.prototype.hasOwnProperty.call(M, k) ? { value: M[k] } : null, error: null }) : () => q) }); return q; };

/* ---------------- sağlayıcı taklitleri (tests/sunum-84-motor.js ile aynı tarama konulu üretim: düşen plan öğesi p2, parçalar sunucudan) ---------------- */
const F21 = B413['21'];
const TX_TA = 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures. Low prevalence lowers the positive predictive value even when specificity is 95%. Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Screening programmes also need trained staff and follow-up capacity in every region.';
const SR_TA = [{ id: 1, title: 'CDC screening basics', url: 'https://www.cdc.gov/screening/basics', site: 'cdc.gov', date: '2024', text: TX_TA + ' ' + TX_TA.replace(/Screening/g, 'Population screening'), snippet: TX_TA },
  { id: 2, title: 'WHO screening programmes', url: 'https://www.who.int/screening', site: 'who.int', date: '2023', text: 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Organised screening programmes invite people at regular intervals.', snippet: 'Organised screening' }];
const Y_TA = { title: 'Medical screening', cover_image: { q: '', entity: '' }, slides: [
  { title: 'What screening does', kind: 'list', bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', 'Low prevalence lowers the positive predictive value even when specificity is 95% [1]'], notes: 'n', src: [1], role: 'definition' },
  { title: 'Limitations of screening tests', kind: 'list', bullets: [], notes: 'n', src: [1], role: 'critique' },
  { title: 'Organised programmes', kind: 'list', bullets: ['Organised screening programmes invite people at regular intervals [2]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: 'n', src: [2], role: 'evidence' }] };
const URET = () => Object.assign({}, F21.govde, { topic: 'Limitations of medical screening tests', instructions: '', language: 'en' });
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const TA_OK = JSON.stringify({ ok: true, bullets: ['False positives lead to unnecessary follow-up procedures [1]', 'Even with 95% specificity, low prevalence lowers PPV [1]'], notes: 'Explain why screening has limits even with good tests; the passages give two concrete limits.' });
const hs = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const idHashF = new Function(SRV_K.match(/const idHash = [^\n]+/)[0].replace(/: string/g, '').replace('const idHash =', 'return'))();
const IS = (metin) => ({ kod: 'LONG_BULLETS', neden: 'uzun', baslik: 'Başlık', hedefler: [{ element_id: 'e' + hs(metin) % 1000, hash: idHashF(metin), metin }], baglam: [], parcalar: [] });
const TO_IS = () => [IS('Bu madde aslında gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.')];
const TO_OK = (is) => JSON.stringify({ repairs: [{ issue_code: is[0].kod, proposal_type: 'wording_only', targets: [{ element_id: is[0].hedefler[0].element_id, expected_text_hash: is[0].hedefler[0].hash, replacement_text: 'Bu madde gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.' }], evidence: [], preserved_facts: [], added_facts: [], reason: 'kısa', limitations: [] }] });

/* ---------------- depo: PGlite üstünde gerçek işlevler (çağıranın kimliği oturumdan; PGlite rol değişimi eşzamanlı değil → sıralı) ---------------- */
const TIP = { p_sunum: 'uuid', p_sonuc: 'text', p_id: 'text', p_exp: 'bigint', p_kayit: 'jsonb', p_max: 'int', p_ms: 'int', p_op: 'text', p_iade: 'boolean' };
const cagir = async (q, ad, arg) => { const k = Object.keys(arg);
  const r = await q('select public.' + ad + '(' + k.map((x, i) => x + ' => $' + (i + 1) + '::' + TIP[x]).join(', ') + ') as r', k.map((x) => (x === 'p_kayit' ? JSON.stringify(arg[x]) : arg[x])));
  return r.hata ? { data: null, error: { code: r.hata } } : { data: r.rows[0].r, error: null }; };
let P = null;
const pg = async () => { if (P !== null) return P; P = (await pgKur(MIGS)) || false; if (P) await P.kok('insert into auth.users(id) values ($1), ($2), ($3), ($4)', [U1, U2, U3, MISAFIR]); return P; };
const atla = (ad) => console.log('  ATLANDI  ' + ad + ': PGlite yok — PGLITE_DIR ile @electric-sql/pglite bulunan node_modules yolunu verin. Bu test GEÇTİ sayılmadı.');
let kuyruk = Promise.resolve();
const pgRpc = (say) => (uid, ad, arg) => { say.rpc[ad] = (say.rpc[ad] || 0) + 1; if (!/^sunum_ek_/.test(ad)) return Promise.resolve({ data: null, error: null });
  const is = () => cagir(P.kim(uid, { misafir: uid === MISAFIR }), ad, arg); kuyruk = kuyruk.then(is, is); return kuyruk; };
const yokRpc = (say) => async (uid, ad) => { say.rpc[ad] = (say.rpc[ad] || 0) + 1; return { data: null, error: null }; };      /* düzeneklerin sahte istemcisi */
const hataRpc = (say) => async (uid, ad) => { say.rpc[ad] = (say.rpc[ad] || 0) + 1; return { data: null, error: { code: 'PGRST202', message: 'yok' } }; };      /* göç uygulanmamış */

/* ---------------- bir işlem örneği (EK_ORNEK = o.ornek): gerçek işleyici, kendi belleği, ortak depo ---------------- */
/* eşzamanlı istekler (C4, C-M) konsolu iç içe değiştirmesin: yakalama sayaçla açılır/kapanır; günlük satırı EN SON başlayan isteğe yazılır (yalnız "metin yok" denetimi için) */
const KAYIT = [], KON = { log: console.log, error: console.error, warn: console.warn }; let susN = 0;
const sus = (d) => { susN += d; if (susN === 1 && d > 0) { console.log = (...a) => (KAYIT.length ? KAYIT[KAYIT.length - 1] : []).push(a.join(' ')); console.error = () => {}; console.warn = () => {}; } if (susN === 0) { console.log = KON.log; console.error = KON.error; console.warn = KON.warn; } };
const sunucu = (o) => {
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000', SUPABASE_URL: 'http://db.yerel', SUPABASE_ANON_KEY: 'anon' }, o.env || {});
  const S = { faz: 'ana', say: { g: 0, q: 0, rpc: {} }, log: [] }, rpc = (o.depo || pgRpc)(S.say);
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: (o.sr || SR_TA).map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) return gm(JSON.stringify(o.yta || Y_TA));
      if (S.faz === 'once') return hataY(404);
      if (o.gercek) { S.say.g++; if (process.env.AC5_MODEL_KAYIT) return fetch(url, init).then((rs) => rs.text().then((tx) => { try { require('node:fs').appendFileSync(process.env.AC5_MODEL_KAYIT, JSON.stringify({ model: (url.match(/models\/([^:]+):/) || [])[1] || '', us, yanit: tx.slice(0, 6000) }) + '\n'); } catch (e) { /* kayıt isteğe bağlı */ } return new Response(tx, { status: rs.status, headers: rs.headers }); })); return fetch(url, init); }      /* AC-5 kapanış: AC5_MODEL_KAYIT=<dosya> ham model isteği/yanıtı (anahtar yok) */      /* AC-4A kabul: model destekli işlemlerde GERÇEK Gemini (üretim aşaması taklit kalır; anahtar ortamdan, hiçbir yere yazılmaz) */
      S.say.g++; return o.gemini ? o.gemini(us, sys) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) return gq(JSON.stringify(F21.arama));
    if (/SOURCES:/.test(us)) return gq(JSON.stringify(o.yta || Y_TA));
    if (S.faz === 'once') return gq('{}');
    if (o.gercek) { S.say.q++; return fetch(url, init); }
    S.say.q++; return o.groq ? o.groq(us, sys) : gq('{}'); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  const istemci = (u, k, opt) => { const uid = String((opt && opt.global && opt.global.headers && opt.global.headers.Authorization) || '').replace(/^Bearer /, '');
    return { auth: { getUser: async () => (uid ? { data: { user: { id: uid, is_anonymous: uid === MISAFIR } }, error: null } : { data: { user: null }, error: { message: 'yok' } }) }, from: (tab) => (tab === 'site_settings' && o.siteAyar ? siteZincir(o.siteAyar) : zincir()), rpc: (ad, arg) => rpc(uid, ad, arg) }; };
  new Function('createClient', 'Deno', 'fetch', derle(o.kaynak || SRV_K, o.ornek))(istemci, Deno, f);
  const bir = async (uid, g) => { sus(1); KAYIT.push(S.log);
    try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + uid }, body: JSON.stringify(g && /^(sohbet_duzenle|iddia_dogrula|kanit_ara|anlam_dogrula|final_qa)$/.test(String(g.action)) ? g : Object.assign({ meaningCheck: false, expandNotes: false }, g)) }));      /* AC-5: sohbet isteği katı alan listesi ister; araştırma varsayılanları eklenmez */
      let j = null; try { j = await x.json(); } catch (e) { j = null; } return { status: x.status, j }; } finally { KAYIT.splice(KAYIT.lastIndexOf(S.log), 1); sus(-1); } };
  const uret = async (uid) => { S.faz = 'once'; try { const r = await bir(uid, URET()); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.ok(r.j.engine && r.j.engine.ek, 'üretim bileti yok'); return r.j; } finally { S.faz = 'ana'; } };
  return { bir, uret, S };
};
const KAY = (j) => j.sources.filter((s) => s.parca && s.parca.length).map((s) => ({ n: s.id, baslik: s.title, parca: s.parca.map((p) => p.metin) }));
const TA = (j, ek) => { const dz = j.engine.sayi.dusen[0]; return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: 'en', plan: { id: dz.id, baslik: dz.baslik, amac: dz.amac }, komsu: ['Sensitivity and specificity'], butce: 2, kaynaklar: KAY(j) }, ek || {}); };
const TAY = (j, ek) => { const sl = j.slides.find((x) => x.title === 'What screening does'); assert.ok(sl && sl.plan && sl.plan.id, 'TAY: hedef asetat');
  return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: 'en', plan: { id: sl.plan.id, baslik: sl.title, amac: null, mod: 'yeniden' }, komsu: ['Organised programmes'], butce: 2, mevcut: sl.bullets, kaynaklar: KAY(j) }, ek || {}); };
const TOP = (j, ek) => Object.assign({ action: 'toplu_onar', v: 1, dil: 'tr', isler: TO_IS(), oto: 1, bilet: j.engine.ek, butce: 2 }, ek || {});
const bilgi = (j) => JSON.parse(j.engine.ek.p);
const satir = async (id) => (await P.kok('select user_id, kayit, harcanan, fiziksel, ops, akis_ms from public.sunum_ek_bilet where id = $1', [id]))[0] || null;
module.exports = { MIGS, U1, U2, U3, MISAFIR, SRV_K, INK, EK_HAK, F21, gm, gq, hataY, TA_OK, TO_IS, TO_OK, KAY, TA, TAY, TOP, bilgi, satir, sunucu, derle, degis, pg, atla, cagir, getP: () => P, pgRpc, hs };
