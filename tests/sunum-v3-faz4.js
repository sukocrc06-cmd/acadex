/* ==========================================================================
   ACADEX — MASTER V3 FAZ 4: PAYLAŞILAN EK BİLET DEPOSU (tests/sunum-v3-faz4.js)

   NEDEN VAR (15.12.2026, canlı kabul hazırlığı): #95-R4 ek çağrı biletinin kaydı (plan öğeleri + sunucunun parçaları) ve sayacı (EK_HAK 2) edge
   işçisinin belleğindeydi ve bilet onu veren işçiye bağlıydı (EK_ORNEK). Supabase işçisi en çok 150/400 sn yaşar; canlıda "Asetatı yeniden oluştur",
   "Eksik bölümü oluştur" ve otomatik toplu onarım birkaç dakika sonra "bilet/ornek" ile reddediliyordu (günlük 15.12 13:28 UTC). Yerel düzenekler tek
   süreç olduğu için bunu hiç göstermedi. Kayıt artık sunum_ek_bilet deposunda (20261215_sunum_ek_bilet.sql), çağrılar kullanıcının KENDİ oturumuyla
   (ayrıcalıklı istemci yok: sunum-plan-golge P12), kayıt sunucunun HMAC imzasını taşır, sayaç ve kilit depoda atomik. Depo yoksa eski bellek yolu birebir.
   A  kaynak sözleşmesi (göç güvenliği, işlev adları/parametreleri sunucuyla aynı, tavan 2 = EK_HAK; istemci ekBiletDurum)
   B  gerçek Postgres (PGlite) işlev davranışı: sahiplik, misafir/anon, atomik sayaç, süreli kilit, temizlik, hesap silinince satırlar
   C  gerçek sunum-research işleyicisi, İKİ ayrı işlem örneği (farklı EK_ORNEK = yeniden başlatma / başka işçi) + aynı PGlite deposu
   Gemini/Groq/Tavily taklittir; canlı Supabase ya da model çağrısı yok. PGlite yoksa B ve C ATLANDI (geçti sayılmaz).
   Çalıştırma: PGLITE_DIR=<@electric-sql/pglite bulunan node_modules> node tests/sunum-v3-faz4.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { pgKur } = require('./_pglite-taban.js');
const B413 = require('./fixtures/benchmark-v1-413.json');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const INK = readSource('js/acadex-ink.js');
const MIG = '20261215_sunum_ek_bilet.sql';
const SQL = readSource('supabase/migrations/' + MIG);
const SQL_KOD = SQL.replace(/--[^\n]*/g, '');
const SQL20_KOD = readSource('supabase/migrations/20261220_sunum_ek_defter.sql').replace(/--[^\n]*/g, '');      /* AC-2/AC-3: deftere dayalı yeni RPC'ler; bu dosyadaki depo düzeneği ESKİ göçle (20261215) koşar = geri uyum kanıtı, yeni sözleşme tests/acadia-ac2-ac3.js'te */
const EK_HAK = +(/const EK_HAK = (\d+)/.exec(SRV_K) || [])[1];

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222', U3 = '33333333-3333-4333-8333-333333333333', MISAFIR = '99999999-9999-4999-8999-999999999999';
const ORNEK_SATIR = 'EK_ORNEK = crypto.randomUUID().replace(/-/g, "").slice(0, 16);';
const derle = (src, id) => { assert.equal(src.split(ORNEK_SATIR).length, 2, 'EK_ORNEK satırı tek yerde');
  return ts.transpileModule(src.replace(ORNEK_SATIR, 'EK_ORNEK = ' + JSON.stringify(id) + ';'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, ''); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };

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
const pg = async () => { if (P !== null) return P; P = (await pgKur([MIG])) || false; if (P) await P.kok('insert into auth.users(id) values ($1), ($2), ($3), ($4)', [U1, U2, U3, MISAFIR]); return P; };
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
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: SR_TA.map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) return gm(JSON.stringify(Y_TA));
      if (S.faz === 'once') return hataY(404);
      S.say.g++; return o.gemini ? o.gemini(us, sys) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) return gq(JSON.stringify(F21.arama));
    if (/SOURCES:/.test(us)) return gq(JSON.stringify(Y_TA));
    if (S.faz === 'once') return gq('{}');
    S.say.q++; return o.groq ? o.groq(us, sys) : gq('{}'); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  const istemci = (u, k, opt) => { const uid = String((opt && opt.global && opt.global.headers && opt.global.headers.Authorization) || '').replace(/^Bearer /, '');
    return { auth: { getUser: async () => (uid ? { data: { user: { id: uid, is_anonymous: uid === MISAFIR } }, error: null } : { data: { user: null }, error: { message: 'yok' } }) }, from: () => zincir(), rpc: (ad, arg) => rpc(uid, ad, arg) }; };
  new Function('createClient', 'Deno', 'fetch', derle(o.kaynak || SRV_K, o.ornek))(istemci, Deno, f);
  const bir = async (uid, g) => { sus(1); KAYIT.push(S.log);
    try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + uid }, body: JSON.stringify(Object.assign({ meaningCheck: false, expandNotes: false }, g)) }));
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

/* ---------------- A: kaynak sözleşmesi ---------------- */
test('A1 göç güvenliği: RLS açık, politika yok, tabloya doğrudan yetki yok, anon/public işlev çalıştıramaz; her işlev security definer + search_path; çağıran auth.uid(), misafir hariç; tavan 2 = EK_HAK', () => {
  assert.match(SQL_KOD, /alter table public\.sunum_ek_bilet enable row level security;/);
  assert.ok(!/create policy/i.test(SQL_KOD), 'politika yok'); assert.ok(!/grant[^;]*on table/i.test(SQL_KOD), 'tabloya doğrudan yetki yok');
  assert.match(SQL_KOD, /revoke all on table public\.sunum_ek_bilet from public, anon, authenticated;/);
  assert.ok(!/\bservice_role\b/.test(SQL_KOD), 'service_role yetkisi/istemcisi yok');
  assert.ok(!/grant execute[^;]*\bto\s+(anon|public)\b/i.test(SQL_KOD), 'anon/public çalıştıramaz');
  const fn = [...SQL_KOD.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)\s*returns[^$]*?\$\$/g)];
  assert.equal(fn.length, 9, fn.map((m) => m[1]).join(','));      /* MASTER V3 FIX-03: + sunum_ek_ayir, sunum_ek_cagri, sunum_ek_sonuc */
  fn.forEach((m) => assert.match(m[0], /security definer set search_path = public as \$\$/, m[1]));
  ['sunum_ek_kaydet', 'sunum_ek_al', 'sunum_ek_harca', 'sunum_ek_ayir', 'sunum_ek_cagri', 'sunum_ek_sonuc', 'sunum_ek_kilit', 'sunum_ek_birak'].forEach((ad) => { assert.match(SQL_KOD, new RegExp('revoke all on function public\\.' + ad + '\\([^)]*\\) from public, anon;')); assert.match(SQL_KOD, new RegExp('grant execute on function public\\.' + ad + '\\([^)]*\\) to authenticated;')); });
  assert.match(SQL_KOD, /revoke all on function public\.sunum_ek_kim\(\) from public, anon, authenticated;/); assert.match(SQL_KOD, /is_anonymous/);
  assert.equal((SQL_KOD.match(/public\.sunum_ek_kim\(\)/g) || []).length >= 5, true, 'her işlev çağıranı sunum_ek_kim ile bulur');
  assert.ok(!/p_uid/.test(SQL_KOD), 'kullanıcı kimliği parametreyle alınmaz');
  assert.equal(EK_HAK, 2); assert.match(SQL_KOD, /harcanan <= 2\)/); assert.match(SQL_KOD, /least\(greatest\(coalesce\(p_max, 0\), 0\), 2\)/);
});
test('A2 sunucu ↔ göç: ekRpc ile çağrılan işlev adları ve parametre adları göçtekiyle birebir; ayrıcalıklı istemci yok (createClient tek, anon + kullanıcı oturumu); depo yalnız o.depo / ekBilet(…, ekDepoSec(sb))', () => {
  const kod = SRV_K.replace(/\/\*[\s\S]*?\*\//g, '');
  const cag = [...kod.matchAll(/ekRpcR?\([^,]+, "(\w+)", \{([^\n]*?)\}\)/g)].map((m) => [m[1], [...m[2].matchAll(/\b(p_\w+):/g)].map((x) => x[1]).sort()]);
  const sql = Object.fromEntries([...(SQL_KOD + SQL20_KOD).matchAll(/create or replace function public\.(\w+)\(([^)]*)\)/g)].map((m) => [m[1], m[2].split(',').map((x) => x.trim().split(/\s+/)[0]).filter(Boolean).sort()]));
  assert.deepEqual([...new Set(cag.map((x) => x[0]))].sort(), ['sunum_ek_al', 'sunum_ek_ayir', 'sunum_ek_bagla', 'sunum_ek_birak', 'sunum_ek_bitir', 'sunum_ek_cagri', 'sunum_ek_harca', 'sunum_ek_kaydet', 'sunum_ek_kilit', 'sunum_ek_sonuc', 'sunum_ek_yenile']);      /* MASTER V3 FIX-03: harca yalnız eski taslak yedeği; AC-2/AC-3: bitir/bagla/yenile 20261220'de; onayla/vazgec adı koşullu (aşağıda) */
  cag.forEach(([ad, k]) => assert.deepEqual(k, sql[ad], ad));
  assert.match(kod, /kip === "onayla" \? "sunum_ek_onayla" : "sunum_ek_vazgec", \{ p_id: b\.id, p_op: op \}/); assert.deepEqual(sql.sunum_ek_onayla, ['p_id', 'p_op']); assert.deepEqual(sql.sunum_ek_vazgec, ['p_id', 'p_op']);
  assert.deepEqual((kod.match(/createClient\([^\n]*/g) || []).length, 1); assert.match(kod, /ekBilet\(gizli, u\.user\.id, Date\.now\(\), ekK, ekDepoSec\(sb\)\)/);
  assert.equal((kod.match(/depo: ekDepoSec\(sb\)/g) || []).length, 3, 'asetat_uret + toplu_onar + defter eylemleri (AC-3)');
  assert.match(kod, /const ekDepoSec = \(sb: any\) => \(String\(Deno\.env\.get\("SUNUM_EK_DEPO"\) \|\| ""\)\.trim\(\)\.toLowerCase\(\) === "kapali" \? null : sb \|\| null\);/);
  assert.match(kod, /if \(x\.o !== EK_ORNEK && x\.o !== "db"\) return \{ red: "ornek" as const \};/);
});
test('A3 istemci: süresi dolmuş bilet "sure", farklı derlemeli sunucu destesi "surum" (yeniden oluştur / eksik bölüm / tek asetat açılmaz, istek gitmez); TR/EN iletisi var; derleme istemci = sunucu', () => {
  const b = INK.slice(INK.indexOf('  var ekBiletDurum = function'), INK.indexOf('  var ekHakAl = function'));
  const f = vm.runInNewContext(b + '; ekBiletDurum');
  const bil = (exp) => ({ p: JSON.stringify({ v: 1, uid: 'u', id: 'a1b2c3d4e5f60718', exp, n: 2, o: 'db' }), sig: '0'.repeat(64) });
  assert.equal(f(null), 'bilet'); assert.equal(f({}), 'bilet');
  assert.equal(f({ ekBilet: bil(Date.now() - 1) }), 'sure'); assert.equal(f({ ekBilet: bil(Date.now() + 60000) }), '');
  assert.equal(f({ ekBilet: bil(Date.now() + 60000), kapi: { uyumsuz: 1 } }), 'surum'); assert.equal(f({ ekBilet: bil(Date.now() + 60000), kapi: { eksik: 1 } }), 'surum');
  assert.equal(f({ ekBilet: { p: '{"v":1,"taklit":1}', sig: 'x' } }), '', 'okunamayan/taklit bilet: karar sunucunun');
  assert.match(INK, /    if \(!y\) return 'bilet'; var ebd = ekDurumD\(d\); if \(ebd\) return ebd;/);      /* AC-3: eksik/süresi dolmuş bilet yalnız yenilenemeyen (kayıtsız ya da misafir) destede engel; 'surum' her zaman */
  assert.match(INK, /var ebd = ekBiletDurum\(y\); if \(ebd\) return Promise\.resolve\(\{ red: ebd \}\);/);
  assert.match(INK, /if \(!y \|\| ekDurumD\(d\) \|\| IM_EK_CAGRI/);
  { const g = INK.slice(INK.indexOf('  var ekYenilenebilir = function'), INK.indexOf('  var ekHazir = function')), isU = (x) => /^[0-9a-f]{8}-/.test(x);
    const dd = vm.runInNewContext(b + '\n' + g + '; ekDurumD', { isUuid: isU, ekGecD: () => ({}) });
    assert.equal(dd({ yol: { k: 'research', ekBilet: bil(Date.now() - 1) }, dbId: null }), 'sure', 'kayıtsız deste (sunum kimliği yok): yenilenemez'); assert.equal(dd({ yol: { k: 'research', ekBilet: bil(Date.now() - 1) }, dbId: '11111111-1111-4111-8111-111111111111' }), '', 'kayıtlı deste: kullanımda yenilenir');
    assert.equal(dd({ yol: { k: 'research' }, dbId: '11111111-1111-4111-8111-111111111111' }), '', 'bilet hiç yok (başka tarayıcı): yenilenir'); assert.equal(dd({ yol: { k: 'research', kapi: { uyumsuz: 1 }, ekBilet: bil(Date.now() + 5e4) }, dbId: '11111111-1111-4111-8111-111111111111' }), 'surum', 'sürüm uyuşmazlığı yenilemeyle düzelmez');
    assert.equal(dd({ yol: { k: 'local' }, dbId: '11111111-1111-4111-8111-111111111111' }), 'bilet', 'araştırma yolu dışındaki deste'); }
  assert.match(INK, / sure: 'Ek yapay zekâ işlemlerinin süresi doldu/); assert.match(INK, / surum: 'Sunum, uygulamanın bu sürümünden farklı/);
  assert.match(INK, / sure: 'The time window for extra AI actions has ended/); assert.match(INK, / surum: 'The presentation was generated by a different server version/);
  assert.equal(/var ISTEMCI_DERLEME = '([^']+)';/.exec(INK)[1], /const SUNUM_DERLEME = "([^"]+)";/.exec(SRV_K)[1]);
});

/* ---------------- B: gerçek Postgres (PGlite) ---------------- */
const IMZ = { j: '{"rev":1,"dusen":[],"uret":[],"parca":[]}', s: 'a'.repeat(64) };
const id16 = (n) => (n.toString(16).padStart(16, '0'));
test('B1 kayıt ve okuma: sahip yazar/okur; aynı kimlik ikinci kez yazılmaz; biçim dışı (kimlik, bitiş, {j,s}) red; başka kullanıcı ve misafir okuyamaz/yazamaz; anon çalıştıramaz; tabloya doğrudan erişim yok', async () => {
  if (!(await pg())) return atla('B1'); const q1 = P.kim(U1), q2 = P.kim(U2), qm = P.kim(MISAFIR, { misafir: true }), qa = P.kim(U1, { anon: true }), t = Date.now() + 3600000;
  assert.deepEqual((await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(1), p_exp: t, p_kayit: IMZ })).data, true);
  assert.deepEqual((await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(1), p_exp: t, p_kayit: { j: '{}', s: 'b'.repeat(64) } })).data, false, 'aynı kimliğin üstüne yazılmaz');
  assert.equal((await satir(id16(1))).kayit.s, 'a'.repeat(64));
  for (const [id, exp, k] of [['XYZ', t, IMZ], [id16(2), Date.now() - 5, IMZ], [id16(2), Date.now() + 7 * 3600000, IMZ], [id16(2), t, { j: 1, s: 'a'.repeat(64) }], [id16(2), t, { j: '{}', s: 'kisa' }]]) assert.equal((await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: exp, p_kayit: k })).data, false, id + ' ' + exp);
  assert.equal((await cagir(qm, 'sunum_ek_kaydet', { p_id: id16(3), p_exp: t, p_kayit: IMZ })).data, false, 'misafir yazamaz');
  assert.equal((await cagir(qa, 'sunum_ek_kaydet', { p_id: id16(3), p_exp: t, p_kayit: IMZ })).error.code, '42501', 'anon çalıştıramaz');
  const al = (await cagir(q1, 'sunum_ek_al', { p_id: id16(1) })).data; assert.deepEqual([al.harcanan, al.kayit.j], [0, IMZ.j]);
  assert.equal((await cagir(q2, 'sunum_ek_al', { p_id: id16(1) })).data, null, 'başka kullanıcı okuyamaz'); assert.equal((await cagir(qm, 'sunum_ek_al', { p_id: id16(1) })).data, null, 'misafir okuyamaz');
  for (const s of ['select * from public.sunum_ek_bilet', "insert into public.sunum_ek_bilet(id, user_id, exp_ms, kayit) values ('" + id16(9) + "', '" + U1 + "', 1, '{}')", 'update public.sunum_ek_bilet set harcanan = 0', 'delete from public.sunum_ek_bilet', 'select public.sunum_ek_kim()'])
    assert.equal((await q1(s)).hata, '42501', s);
});
test('B2 sayaç ATOMİK ve tavanlı: 1, 2, sonra null (p_max 9 da 2\'yi geçemez); başka kullanıcı harcayamaz; geri açan işlev yok; süresi geçmiş satır okunmaz/harcanmaz', async () => {
  if (!(await pg())) return atla('B2'); const q1 = P.kim(U1), q2 = P.kim(U2), t = Date.now() + 3600000;
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(20), p_exp: t, p_kayit: IMZ });
  const h = async (q, m) => (await cagir(q, 'sunum_ek_harca', { p_id: id16(20), p_max: m })).data;
  assert.deepEqual([await h(q2, 2), await h(q1, 2), await h(q1, 9), await h(q1, 9), await h(q1, 2)], [null, 1, 2, null, null]);
  assert.equal((await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(20), p_exp: t, p_kayit: IMZ })).data, false, 'yeniden kayıt sayacı sıfırlamaz'); assert.equal((await satir(id16(20))).harcanan, 2);
  await P.kok("insert into public.sunum_ek_bilet(id, user_id, exp_ms, kayit) values ($1, $2, $3, '{}')", [id16(21), U1, Date.now() - 10]);
  assert.deepEqual([(await cagir(q1, 'sunum_ek_al', { p_id: id16(21) })).data, (await cagir(q1, 'sunum_ek_harca', { p_id: id16(21), p_max: 2 })).data, (await cagir(q1, 'sunum_ek_kilit', { p_id: id16(21), p_ms: 5000 })).data], [null, null, null]);
});
/* MASTER V3 FIX-03 (T26): ayır → fiziksel çağrı → bir kez sonuçlandır. İade yalnız sunucunun ayırdığı, sonuçlanmamış işleme; fiziksel sayaç iade edilmez. */
test('B5 FIX-03 işlem sözleşmesi: ayır atomik (5 eşzamanlı istekten 2), aynı işlem kimliği ikinci kez ayrılamaz, biçim dışı kimlik red; çağrı yalnız ayrılmış ve sonuçlanmamış işleme; çift iade yok; başka kullanıcı/misafir hiçbirini yapamaz, anon çalıştıramaz; fiziksel tavan 4 (iade açmaz); bilet başına 16 işlem; sunum_ek_al işlem kimliği vermez', async () => {
  if (!(await pg())) return atla('B5'); const q1 = P.kim(U1), q2 = P.kim(U2), qm = P.kim(MISAFIR, { misafir: true }), qa = P.kim(U1, { anon: true }), t = Date.now() + 3600000;
  const op = (n) => n.toString(16).padStart(16, '0'), ay = async (q, id, o, m = 2) => (await cagir(q, 'sunum_ek_ayir', { p_id: id, p_max: m, p_op: o })).data;
  const cg = async (q, id, o) => (await cagir(q, 'sunum_ek_cagri', { p_id: id, p_op: o })).data, sn = async (q, id, o, i) => (await cagir(q, 'sunum_ek_sonuc', { p_id: id, p_op: o, p_iade: i })).data;
  const A = id16(4000); await cagir(q1, 'sunum_ek_kaydet', { p_id: A, p_exp: t, p_kayit: IMZ });
  assert.deepEqual([await ay(q2, A, op(1)), await ay(qm, A, op(1)), await ay(q1, A, 'xyz'), await ay(q1, A, op(1), 9)], [null, null, null, 1], 'başka kullanıcı / misafir / biçim dışı red; p_max 9 tavanı açmaz');
  assert.equal((await cagir(qa, 'sunum_ek_ayir', { p_id: A, p_max: 2, p_op: op(2) })).error.code, '42501', 'anon çalıştıramaz');
  assert.equal((await cagir(qa, 'sunum_ek_sonuc', { p_id: A, p_op: op(1), p_iade: true })).error.code, '42501');
  assert.equal(await ay(q1, A, op(1)), null, 'aynı işlem kimliği ikinci kez ayrılamaz (yeniden oynatma)');
  assert.deepEqual([await cg(q2, A, op(1)), await cg(q1, A, op(9)), await cg(q1, A, op(1)), await cg(q1, A, op(1))], [null, null, 1, 2], 'çağrı yalnız sahibin ayrılmış işlemine');
  assert.deepEqual([await sn(q2, A, op(1), true), await sn(qm, A, op(1), true), await sn(q1, A, op(1), true), await sn(q1, A, op(1), true), await sn(q1, A, op(1), false)], [null, null, true, null, null], 'iade bir kez; sonuçlanan işlem yeniden sonuçlanmaz');
  let r = await satir(A); assert.deepEqual([r.harcanan, r.fiziksel, r.ops[op(1)]], [0, 2, 'i'], 'hak geri, fiziksel kaldı');
  assert.equal(await cg(q1, A, op(1)), null, 'sonuçlanmış işlem çağrı yapamaz');
  const al = (await cagir(q1, 'sunum_ek_al', { p_id: A })).data; assert.deepEqual(Object.keys(al).sort(), ['fiziksel', 'harcanan', 'kayit'], 'işlem kimlikleri okunmaz');
  /* fiziksel tavan: iki iade işlemi 4 çağrıyı doldurdu → hak 2 kalsa da ayırma yok */
  assert.deepEqual([await ay(q1, A, op(3)), await cg(q1, A, op(3)), await cg(q1, A, op(3)), await cg(q1, A, op(3)), await sn(q1, A, op(3), true), await ay(q1, A, op(4))], [1, 3, 4, null, true, null]);
  r = await satir(A); assert.deepEqual([r.harcanan, r.fiziksel], [0, 4]);
  /* eşzamanlı: 5 farklı işlem aynı anda → tam 2 hak; kesinleşen hak geri gelmez */
  const B = id16(4001); await cagir(q1, 'sunum_ek_kaydet', { p_id: B, p_exp: t, p_kayit: IMZ });
  const E = await Promise.all([10, 11, 12, 13, 14].map((n) => ay(q1, B, op(n)))); assert.deepEqual(E.filter((x) => x != null).sort(), [1, 2], JSON.stringify(E));
  const ok = [10, 11, 12, 13, 14].filter((n, i) => E[i] != null); assert.equal(await sn(q1, B, op(ok[0]), false), true); assert.equal(await sn(q1, B, op(ok[0]), true), null, 'kesinleşmiş işlem iade edilmez');
  assert.equal((await satir(B)).harcanan, 2);
  /* işlem sayısı sınırı: çağrısız iade edilen işlemler ops alanını sınırsız büyütemez */
  const C = id16(4002); await cagir(q1, 'sunum_ek_kaydet', { p_id: C, p_exp: t, p_kayit: IMZ }); let n16 = 0;
  for (let k = 0; k < 18; k++) { if ((await ay(q1, C, op(100 + k))) != null) { n16++; await sn(q1, C, op(100 + k), true); } }
  assert.equal(n16, 16); assert.equal(Object.keys((await satir(C)).ops).length, 16);
  /* eski sayaç (eski sunucu sürümü) yeni sütunlarla birlikte çalışır, tavan ortak */
  const D = id16(4003); await cagir(q1, 'sunum_ek_kaydet', { p_id: D, p_exp: t, p_kayit: IMZ });
  assert.deepEqual([(await cagir(q1, 'sunum_ek_harca', { p_id: D, p_max: 2 })).data, await ay(q1, D, op(200)), await ay(q1, D, op(201))], [1, 2, null]);
});
test('B3 kilit: ilk alan alır, ikinci null; başka kullanıcı alamaz/bırakamaz; bırakınca yeniden alınır; süresi geçen (ölü işçi) kilit kendiliğinden düşer; süre en çok 300 sn', async () => {
  if (!(await pg())) return atla('B3'); const q1 = P.kim(U1), q2 = P.kim(U2), t = Date.now() + 3600000;
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(30), p_exp: t, p_kayit: IMZ });
  const k = async (q, ms) => (await cagir(q, 'sunum_ek_kilit', { p_id: id16(30), p_ms: ms || 150000 })).data;
  assert.deepEqual([await k(q1), await k(q1), await k(q2)], [true, null, null]);
  assert.equal((await cagir(q2, 'sunum_ek_birak', { p_id: id16(30) })).data, null, 'başkası bırakamaz'); assert.equal(await k(q1), null);
  assert.equal((await cagir(q1, 'sunum_ek_birak', { p_id: id16(30) })).data, true); assert.equal(await k(q1, 99999999), true);
  const a = (await satir(id16(30))).akis_ms; assert.ok(Number(a) - Date.now() <= 300000 + 2000, 'süre üst sınırı 300 sn: ' + (Number(a) - Date.now()));
  await P.kok('update public.sunum_ek_bilet set akis_ms = $2 where id = $1', [id16(30), Date.now() - 1]); assert.equal(await k(q1), true, 'ölü işçinin kilidi düştü');
});
test('B4 temizlik ve sınır: süresi bir saatten fazla geçmiş satırlar yeni kayıtta silinir; kullanıcı başına en yeni 40 satır; aşırı büyük kayıt (64 KB) yazılmaz; hesap silinince satırlar da silinir', async () => {
  if (!(await pg())) return atla('B4'); const q3 = P.kim(U3), t = Date.now() + 3600000;
  await P.kok("insert into public.sunum_ek_bilet(id, user_id, exp_ms, kayit) values ($1, $2, $3, '{}')", [id16(40), U3, Date.now() - 2 * 3600000]);
  for (let i = 0; i < 41; i++) assert.equal((await cagir(q3, 'sunum_ek_kaydet', { p_id: id16(100 + i), p_exp: t, p_kayit: IMZ })).data, true);
  assert.equal((await P.kok('select count(*)::int n from public.sunum_ek_bilet where user_id = $1', [U3]))[0].n, 40); assert.equal(await satir(id16(40)), null, 'eski satır silindi'); assert.ok(await satir(id16(140)), 'en yeni duruyor');
  const iri = await cagir(q3, 'sunum_ek_kaydet', { p_id: id16(200), p_exp: t, p_kayit: { j: 'x'.repeat(70000), s: 'a'.repeat(64) } }); assert.ok(iri.error || iri.data !== true, 'büyük kayıt yazılmaz');
  await P.kok('delete from auth.users where id = $1', [U3]); assert.equal((await P.kok('select count(*)::int n from public.sunum_ek_bilet where user_id = $1', [U3]))[0].n, 0);
  await P.kok('insert into auth.users(id) values ($1)', [U3]);
});

/* ---------------- C: iki işlem örneği + ortak depo ---------------- */
test('C1 depo onay verince bilet o:"db" taşır; satırda sahip, imzalı kayıt ({j,s}: rev, dusen, uret, parca) ve harcanan 0; depo yok / hata / SUNUM_EK_DEPO=kapali → örneğe bağlı bellek bileti (eski davranış)', async () => {
  if (!(await pg())) return atla('C1');
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1' }), j = await A.uret(U1), b = bilgi(j); assert.equal(b.o, 'db');
  const s = await satir(b.id); assert.equal(s.user_id, U1); assert.equal(s.harcanan, 0); assert.match(s.kayit.s, /^[0-9a-f]{64}$/);
  const k = JSON.parse(s.kayit.j); assert.deepEqual(Object.keys(k).sort(), ['dusen', 'istek', 'parca', 'rev', 'uret']);      /* ALE P0-02'den beri kayıt istek metninin özetini de taşır (bu görev öncesi de kırıktı) */ assert.ok(k.dusen.length >= 1 && k.uret.length >= 1 && k.parca.length >= 1); assert.ok(k.parca.every((x) => Array.isArray(x) && x.length === 4 && /^[0-9a-f]{64}$/.test(x[0])));
  for (const [ad, o] of [['yok', { depo: yokRpc }], ['hata', { depo: hataRpc }], ['kapali', { env: { SUNUM_EK_DEPO: 'kapali' } }]]) {
    const X = sunucu(Object.assign({ ornek: 'b2b2b2b2b2b2b2b2' }, o)), jx = await X.uret(U1); assert.equal(bilgi(jx).o, 'b2b2b2b2b2b2b2b2', ad);
    if (ad === 'kapali') assert.equal(X.S.say.rpc.sunum_ek_kaydet, undefined, 'kapalıyken depoya yazma denemesi yok'); }
});
test('C2 örnekler arası: A\'nın verdiği depo biletiyle B (başka EK_ORNEK: yeniden başlatma/başka işçi) tek asetat + yeniden oluşturma tamam, üçüncüsü "butce"; bellek bileti B\'de eskisi gibi "ornek"; günlükte metin yok, depo=1', async () => {
  if (!(await pg())) return atla('C2');
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1' }), j = await A.uret(U1), B = sunucu({ ornek: 'c3c3c3c3c3c3c3c3', gemini: () => gm(TA_OK) });
  const r1 = await B.bir(U1, TA(j)); assert.deepEqual([r1.j.durum, r1.j.slide && r1.j.slide.id, r1.j.kalan], ['tamam', 'p2', 1], JSON.stringify(r1.j));
  const r2 = await B.bir(U1, TAY(j)); assert.deepEqual([r2.j.durum, r2.j.mod, r2.j.kalan], ['tamam', 'yeniden', 0], JSON.stringify(r2.j));
  const r3 = await B.bir(U1, TA(j)); assert.deepEqual([r3.j.durum, B.S.say.g], ['butce', 2]); assert.equal((await satir(bilgi(j).id)).harcanan, 2);
  assert.ok(B.S.log.some((l) => /"asetat_uret"/.test(l) && /"depo":1/.test(l))); assert.ok(!B.S.log.some((l) => /unnecessary follow-up|false positives/i.test(l)), 'günlükte metin yok');
  const M = sunucu({ ornek: 'd4d4d4d4d4d4d4d4', depo: yokRpc }), jm = await M.uret(U1), C = sunucu({ ornek: 'e5e5e5e5e5e5e5e5', gemini: () => gm(TA_OK) });
  const rm = await C.bir(U1, TA(jm)); assert.deepEqual([rm.j.durum, rm.j.neden, C.S.say.g], ['bilet', 'ornek', 0], 'bellek bileti başka örnekte çağrısız red');
});
/* MASTER V3 FIX-03 (sözleşme değişikliği, BİLEREK): eskiden her sağlayıcı DENEMESİ bir hak yakıyordu (Gemini 503 + Groq = 2 hak, canlı Faz 4 P1-4). Artık hak ÖĞRENCİ
   İŞLEMİ başınadır: işlemin Gemini + Groq denemeleri aynı işlem kimliğinde, fiziksel sayaçtan (tavan 4, iade edilmez); bütün denemeler kesin işlenmemiş kodla
   dönerse hak iade edilir. Örnekler arası ortak sayaç ve tavanlar aynı depoda. */
test('C3 ortak sayaç (örnek fark etmez, FIX-03): A\'da Gemini 503 + Groq = TEK hak (fiziksel 2) → B\'de otomatik toplu onarım ikinci hakla tamam, üçüncüsü "butce"; ters sıra da aynı; hepsi 503 → hak iade, fiziksel tavan 4 sonra çağrısız', async () => {
  if (!(await pg())) return atla('C3'); const is = TO_IS();
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', gemini: () => hataY(503), groq: () => gq(TA_OK) }), B = sunucu({ ornek: 'f6f6f6f6f6f6f6f6', gemini: () => gm(TO_OK(is)), groq: () => gq(TO_OK(is)) });
  let j = await A.uret(U1); const a = await A.bir(U1, TA(j)); assert.deepEqual([a.j.durum, a.j.saglayici, a.j.deneme.length, a.j.kalan, a.j.hak], ['tamam', 'groq', 2, 1, 'harcandi'], JSON.stringify(a.j));
  let r = await satir(bilgi(j).id); assert.deepEqual([r.harcanan, r.fiziksel], [1, 2], 'bir işlem = bir hak, iki fiziksel çağrı');
  const b = await B.bir(U1, TOP(j)); assert.deepEqual([b.j.durum, b.j.kalan, B.S.say.g + B.S.say.q], ['tamam', 0, 1], JSON.stringify(b.j));
  const b3 = await B.bir(U1, TOP(j)); assert.deepEqual([b3.j.durum, B.S.say.g + B.S.say.q], ['butce', 1], 'iki hak bitti: çağrı yok');
  r = await satir(bilgi(j).id); assert.deepEqual([r.harcanan, r.fiziksel], [2, 3]);
  A.S.say.g = A.S.say.q = 0; B.S.say.g = B.S.say.q = 0; j = await A.uret(U1);
  const b2 = await B.bir(U1, TOP(j)); assert.deepEqual([b2.j.durum, b2.j.kalan, B.S.say.g], ['tamam', 1, 1], JSON.stringify(b2.j));
  const a2 = await A.bir(U1, TA(j)); assert.deepEqual([a2.j.durum, a2.j.deneme.length, a2.j.kalan, A.S.say.g, A.S.say.q], ['tamam', 2, 0, 1, 1], 'ters sıra: ikinci işlemin Gemini 503\'ü yedeği aynı hakla dener'); assert.equal((await satir(bilgi(j).id)).harcanan, 2);
  /* hepsi 503: iki işlem de iade, fiziksel 4'e ulaşınca hak kalsa da çağrı yok (iade sınırsız çağrı açmaz) */
  const C = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', gemini: () => hataY(503), groq: () => hataY(503) }); j = await C.uret(U1);
  const c1 = await C.bir(U1, TA(j)), c2 = await C.bir(U1, TA(j)), c3 = await C.bir(U1, TA(j));
  assert.deepEqual([c1.j.durum, c1.j.hak, c1.j.kalan, c2.j.durum, c2.j.hak, c2.j.kalan, c3.j.durum], ['hata', 'iade', 2, 'hata', 'iade', 0, 'butce'], JSON.stringify([c1.j, c2.j, c3.j].map((x) => [x.durum, x.hak, x.kalan])));
  assert.equal(C.S.say.g + C.S.say.q, 4, 'fiziksel tavan 4'); r = await satir(bilgi(j).id); assert.deepEqual([r.harcanan, r.fiziksel, Object.values(r.ops).sort()], [0, 4, ['i', 'i']]);
});
test('C4 kilit örnekler arası: aynı bilet iki örnekte eşzamanlı → biri "suruyor" (çağrısız), toplam tek model çağrısı; ölü işçinin kilidi varken "suruyor", süresi geçince geçer; istek bitince kilit bırakılır', async () => {
  if (!(await pg())) return atla('C4');
  const yavas = () => new Promise((ok) => setTimeout(() => ok(gm(TA_OK)), 80));
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', gemini: yavas }), B = sunucu({ ornek: 'a7a7a7a7a7a7a7a7', gemini: yavas });
  const j = await A.uret(U1), R = await Promise.all([A.bir(U1, TA(j)), B.bir(U1, TA(j))]);
  assert.deepEqual(R.map((x) => x.j.durum).sort(), ['suruyor', 'tamam'], JSON.stringify(R.map((x) => x.j))); assert.equal(A.S.say.g + B.S.say.g, 1);
  assert.equal((await satir(bilgi(j).id)).akis_ms, null, 'istek bitince kilit bırakıldı');
  await P.kok('update public.sunum_ek_bilet set akis_ms = $2 where id = $1', [bilgi(j).id, Date.now() + 100000]);
  const d = await B.bir(U1, TA(j)); assert.deepEqual([d.j.durum, B.S.say.g + A.S.say.g], ['suruyor', 1], 'ölü işçinin kilidi');
  await P.kok('update public.sunum_ek_bilet set akis_ms = $2 where id = $1', [bilgi(j).id, Date.now() - 1]);
  const e = await B.bir(U1, TA(j)); assert.deepEqual([e.j.durum, e.j.kalan], ['tamam', 0], JSON.stringify(e.j));
});
test('C5 imza ve sahiplik: depodaki kaydın metni ya da imzası değişirse çağrısız "kayit"; başka kullanıcı A\'nın biletini kullanamaz; kullanıcı kendi satırının üstüne yazamaz', async () => {
  if (!(await pg())) return atla('C5');
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1' }), B = sunucu({ ornek: 'b8b8b8b8b8b8b8b8', gemini: () => gm(TA_OK) });
  const j = await A.uret(U1), id = bilgi(j).id;
  await P.kok("update public.sunum_ek_bilet set kayit = jsonb_set(kayit, '{j}', to_jsonb(replace(kayit->>'j', 'Limitations', 'Benefits'))) where id = $1", [id]);
  let r = await B.bir(U1, TA(j)); assert.deepEqual([r.j.durum, r.j.neden, B.S.say.g], ['bilet', 'kayit', 0], 'değiştirilmiş kayıt metni');
  const j2 = await A.uret(U1), id2 = bilgi(j2).id; await P.kok("update public.sunum_ek_bilet set kayit = jsonb_set(kayit, '{s}', to_jsonb(repeat('0', 64))) where id = $1", [id2]);
  r = await B.bir(U1, TA(j2)); assert.deepEqual([r.j.durum, r.j.neden, B.S.say.g], ['bilet', 'kayit', 0], 'değiştirilmiş imza');
  const j3 = await A.uret(U1); r = await B.bir(U2, TA(j3)); assert.deepEqual([r.j.durum, B.S.say.g], ['bilet', 0], 'başka kullanıcı');
  const once = (await satir(bilgi(j3).id)).kayit; assert.equal((await cagir(P.kim(U1), 'sunum_ek_kaydet', { p_id: bilgi(j3).id, p_exp: Date.now() + 3600000, p_kayit: IMZ })).data, false); assert.deepEqual((await satir(bilgi(j3).id)).kayit, once);
  r = await B.bir(U1, TA(j3)); assert.equal(r.j.durum, 'tamam', 'özgün kayıt sağlam: geçer');
});
test('C6 depo bileti + depo okunamıyor (göç geri alındı / hata / kapalı) → çağrısız "kayit": bellek yoluna düşülmez (sayaç kaçmaz)', async () => {
  if (!(await pg())) return atla('C6');
  const A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1' }), j = await A.uret(U1);
  for (const o of [{ depo: hataRpc }, { depo: yokRpc }, { env: { SUNUM_EK_DEPO: 'kapali' } }]) { const X = sunucu(Object.assign({ ornek: 'a1a1a1a1a1a1a1a1', gemini: () => gm(TA_OK) }, o));
    const r = await X.bir(U1, TA(j)), t = await X.bir(U1, TOP(j)); assert.deepEqual([r.j.durum, r.j.neden, t.j.durum, t.j.neden, X.S.say.g], ['bilet', 'kayit', 'bilet', 'kayit', 0], JSON.stringify(o)); }
});
test('C7 bellek yolu birebir (depo yok): aynı örnekte tek asetat + toplu onarım ortak sayaç 2, üçüncüsü "butce"; günlükte depo alanı yok', async () => {
  const is = TO_IS(), A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', depo: yokRpc, gemini: (us, sys) => (/repairs/.test(sys) ? gm(TO_OK(is)) : gm(TA_OK)) }), j = await A.uret(U1);
  assert.equal(bilgi(j).o, 'a1a1a1a1a1a1a1a1');
  const R = [await A.bir(U1, TA(j)), await A.bir(U1, TOP(j)), await A.bir(U1, TOP(j))]; assert.deepEqual(R.map((x) => x.j.durum), ['tamam', 'tamam', 'butce'], JSON.stringify(R.map((x) => x.j))); assert.equal(A.S.say.g, 2);
  assert.ok(!A.S.log.some((l) => /"depo":/.test(l)));
});
test('C-M mutasyon: depo sayacı atlanırsa (ekHarcaA hep true) örnekler arası hak aşılır; imza denetimi kaldırılırsa değiştirilmiş kayıt kabul edilir; kilit atlanırsa eşzamanlı iki model çağrısı', async () => {
  if (!(await pg())) return atla('C-M');
  /* MASTER V3 FIX-03: depo iki kat: hak (sunum_ek_ayir) ve fiziksel çağrı (sunum_ek_cagri, yalnız ayrılmış işleme). Yalnız ayırma atlanırsa çağrı katı yine durdurur
     (ikinci savunma); ikisi birden atlanırsa hak aşılır (sayaç ısırıyor). */
  const SAY = '  const a = await ekRpcR(o.depo, "sunum_ek_ayir", { p_id: b.id, p_max: EK_HAK, p_op: op.id });', CAG = '  const n = await ekRpc(o.depo, "sunum_ek_cagri", { p_id: b.id, p_op: op.id }); if (typeof n === "number" && n >= 1) { op.f++; return true; } return false; };';
  const m0 = degis(SRV_K, SAY, '  const a = { data: 1, eksik: false };'), A0 = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', kaynak: m0, gemini: () => gm(TA_OK) }), B0 = sunucu({ ornek: 'b9b9b9b9b9b9b9b9', kaynak: m0, gemini: () => gm(TA_OK) });
  const j0 = await A0.uret(U1); await A0.bir(U1, TA(j0)); await B0.bir(U1, TAY(j0)); await A0.bir(U1, TA(j0)); assert.equal(A0.S.say.g + B0.S.say.g, 0, 'yalnız ayırma atlanınca depo ayrılmamış işleme çağrı vermez');
  const m1 = degis(m0, CAG, '  op.f++; return true; };'), A = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', kaynak: m1, gemini: () => gm(TA_OK) }), B = sunucu({ ornek: 'b9b9b9b9b9b9b9b9', kaynak: m1, gemini: () => gm(TA_OK) });
  const j = await A.uret(U1); await A.bir(U1, TA(j)); await B.bir(U1, TAY(j)); await A.bir(U1, TA(j)); assert.ok(A.S.say.g + B.S.say.g > 2, 'mutasyon ısırmadı (sayaç): ' + (A.S.say.g + B.S.say.g));
  const IMZA = '  if (!(await crypto.subtle.verify("HMAC", b.anah, sig, new TextEncoder().encode(ekKayitIz(b.id, uid, b.kx || b.exp, k.j))))) return null;';
  const m2 = degis(SRV_K, IMZA, ''), C = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', kaynak: m2 }), D = sunucu({ ornek: 'bababababababab0', kaynak: m2, gemini: () => gm(TA_OK) });
  const j2 = await C.uret(U1); await P.kok("update public.sunum_ek_bilet set kayit = jsonb_set(kayit, '{s}', to_jsonb(repeat('0', 64))) where id = $1", [bilgi(j2).id]);
  assert.equal((await D.bir(U1, TA(j2))).j.durum, 'tamam', 'mutasyon ısırmadı (imza)');
  const KIL = '  return (await ekRpc(o.depo, "sunum_ek_kilit", { p_id: b.id, p_ms: EK_KILIT_MS })) === true; };';
  const yavas = () => new Promise((ok) => setTimeout(() => ok(gm(TA_OK)), 80)), m3 = degis(SRV_K, KIL, '  return true; };');
  const E = sunucu({ ornek: 'a1a1a1a1a1a1a1a1', kaynak: m3, gemini: yavas }), F = sunucu({ ornek: 'cbcbcbcbcbcbcbc0', kaynak: m3, gemini: yavas });
  const j3 = await E.uret(U1); await Promise.all([E.bir(U1, TA(j3)), F.bir(U1, TA(j3))]); assert.equal(E.S.say.g + F.S.say.g, 2, 'mutasyon ısırmadı (kilit)');
});

summary();
