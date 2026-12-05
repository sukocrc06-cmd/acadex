/* ==========================================================================
   ACADEX — #74-R5 İŞLEVSEL YZ ENTEGRASYONU (tests/sunum-r5-fonksiyonel.js)

   NEDEN VAR (30.11.2026, #74-R5 Phase 18):
     R4 denetimi Gemini'nin bağlı ama etkisiz olduğunu gösterdi: son QA'ya grafik değeri, tablo hücresi, [n] atfı, köken ve niyet
     gitmiyordu; plan yalnız gölge telemetriydi. Bu dosya R5'te eklenen yolların DAVRANIŞINI sınar (kaynak metni eşleşmesi değil):
       P  üretim planı (R5-03): gerçek sunum-research Deno.serve yolu; Gemini/Groq/Tavily TAKLİT. Plan Groq yazım girdisine ulaşır,
          başarısızlık yazımı durdurmaz, asetat sayısı korunur, sayılı plan reddedilir, gölge kipiyle çift çağrı yok.
       K  kapalı sistemler (R5-06): iddia_dogrulama / icerik_onarim / akilli_editor kapı matrisi gerçek Deno.serve yolunda (site_settings
          TAKLİT, canlı satır yazılmaz), kapı bağımsızlığı, 401/403 (iddia_dogrula misafir 403 R5-06 ile eklendi), mutasyon.
     Fixture tests/fixtures/r5-*.json (yeni konular, sentetik kaynak); eski fixture'lar değiştirilmedi.
     Taklit yanıtlar model kalitesini kanıtlamaz; canlı çağrı yok.

   Çalıştırma:  node tests/sunum-r5-fonksiyonel.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();

/* =============================== P · ÜRETİM PLANI (sunucu) =============================== */
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV_KAYNAK = readSource('supabase/functions/sunum-research/index.ts');
const SRV = derle(SRV_KAYNAK);
const RP = JSON.parse(read('tests/fixtures/r5-plan.json'));
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const ENV0 = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_YAZIM_SAGLAYICI: 'groq', SUNUM_MOTOR: 'hibrit', SUNUM_GROQ_TPM: '30000' };      /* #88: Groq bütçesi çıktıyı da sayar (yayin-kapisi F0) */      /* #86: Gemini çağrı sayımı yalnız PLAN'ı ölçsün; Gemini motoru (arama planı vb.) 86-stabil A5 / 85-cekirdek A1'de */      /* #84: bu dosya PLAN aşamasını sınar; yazıcı eski Groq yoluna sabit (Gemini yazımı tests/sunum-84-motor.js) */
const YAZAR = (n) => ({ title: 'x', cover_image: { q: '', entity: '' }, slides: Array.from({ length: n }, (_, i) => ({ title: 'Bölüm ' + 'ABCDEFGH'[i], kind: 'list', bullets: ['Depo bakımı düzenli yapılır.', 'Süzgeç temizliği gerekir.'], notes: 'n', src: [1] })) });
const planJson = (n, ek) => JSON.stringify(Object.assign({ v: 1, tur: 'kurumsal', amac: 'ikna', kitle: 'belediye meclisi',
  sira: Array.from({ length: n }, (_, i) => ({ bolum: ['Neden şimdi', 'Toplama ve depolama', 'Maliyet ve risk', 'Bakım düzeni', 'Karar ve adımlar', 'Ek', 'Ek2'][i] || 'Bölüm', tur: i === 2 ? 'table' : 'list', arastir: i < 3 })),
  kacin: ['ikinci genel bakış'] }, ek || {}));
const gmYanit = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 410, candidatesTokenCount: 220, thoughtsTokenCount: 30, totalTokenCount: 660 }, modelVersion: 'gemini-3.5-flash-lite' }) });
/* gm(gövde) → Gemini taklit yanıtı (ya da fırlatır); env ek ortam değişkenleri */
const kos = async (gm, env, kaynak) => {
  const ENV = Object.assign({}, ENV0, env || {}), yaz = [], gem = [], loglar = [], say = { tavily: 0, arastir: 0, gemini: 0, diger: 0 };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return { ok: true, status: 200, json: async () => ({ results: RP.srcs.map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) }; }
    if (/generativelanguage/.test(url)) { say.gemini++; const g = JSON.parse(init.body); gem.push({ url, govde: g, baslik: init.headers }); return gm(g, init); }
    if (!/api\.groq\.com/.test(url)) return { ok: false, status: 404, json: async () => null, text: async () => '', headers: { get: () => null } };
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.arastir++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ queries: RP.arama.queries, en: RP.arama.topicEn, wiki: '', wiki_en: '', ask: RP.arama.ask, aspects: RP.arama.aspects }) } }] }) }; }
    if (!/SOURCES:/.test(us)) { say.diger++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{}' } }] }) }; }
    yaz.push({ sys, us, model: g.model });
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(YAZAR(RP.govde.contentCount)) } }] }) };
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = (...a) => loglar.push(a.join(' ')); console.warn = console.error = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(Object.assign({}, RP.govde, { meaningCheck: false, expandNotes: false })) }));
    return { status: x.status, j: await x.json(), yaz, gem, say, loglar, planLog: loglar.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && x.ev === 'plan') }; }
  finally { console.log = lg; console.warn = w; console.error = e; }
};
const NC = RP.govde.contentCount;
const icerikAsetat = (j) => (j.slides || []).length;

test('P1 uretim: tek Gemini çağrısı; plan satırı Groq YAZIM girdisinde, USER INSTRUCTIONS\'tan SONRA; sayım ve asetat sayısı aynı', async () => {
  const kapali = await kos(() => { throw new Error('çağrılmamalı'); }, {});
  const r = await kos(() => gmYanit(planJson(NC)), { SUNUM_PLAN_MODU: 'uretim' });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.say.gemini, 1, 'deste başına tek plan çağrısı'); assert.equal(r.yaz.length, 1);
  const us = r.yaz[0].us, iU = us.indexOf('USER INSTRUCTIONS:'), iP = us.indexOf('PLAN ADVICE (advisory only;');
  assert.ok(iU >= 0 && iP > iU, 'plan notun ardından'); assert.ok(iP < us.indexOf('SOURCES:'), 'plan kaynaklardan önce, kaynak bloğuna karışmaz');
  assert.ok(us.includes('1) Neden şimdi [list, research]') && us.includes('3) Maliyet ve risk [table, research]') && us.includes('avoid: ikinci genel bakış'), us.slice(iP, iP + 400));
  assert.ok(us.includes('the exact slide count always win'), 'üstünlük cümlesi');
  assert.equal(kapali.yaz[0].us.includes('PLAN ADVICE'), false, 'kapalıyken plan yok');
  assert.equal(kapali.yaz[0].sys, r.yaz[0].sys, 'sistem istemi (kaynak sözleşmesi) plan yüzünden değişmez');
  assert.equal(kapali.yaz[0].us.replace(/\nPLAN ADVICE[^\n]*/, ''), r.yaz[0].us.replace(/\nPLAN ADVICE[^\n]*/, ''), 'plan dışında yazım girdisi birebir aynı');
  assert.equal(icerikAsetat(r.j), icerikAsetat(kapali.j), 'asetat sayısı plana göre değişmez');
  assert.equal(r.yaz[0].model, 'openai/gpt-oss-120b', 'yazım Groq\'ta kalır');
  const p = r.j.engine.plan; assert.equal(p.mod, 'uretim'); assert.equal(p.durum, 'tamam'); assert.equal(p.enjekte, true); assert.equal(p.sira, NC); assert.equal(p.model, 'gemini-3.5-flash-lite');
  assert.equal(p.surum, 'gemini-3.5-flash-lite'); assert.deepEqual(p.tok, { gir: 410, cik: 220, dusun: 30, top: 660 }); assert.equal(p.satir, undefined, 'plan metni yanıtta yok');
  assert.equal(kapali.j.engine.plan, undefined, 'kapalıyken engine.plan yok');
});
test('P2 Gemini girdisi: kullanıcının sayıları korunur (#75), kaynak metni/adres/kimlik yok; model kilitli, x-goog-api-key başlığı, düşünme düzeyi low', async () => {
  const r = await kos(() => gmYanit(planJson(NC)), { SUNUM_PLAN_MODU: 'uretim', SUNUM_AI_PLAN_MODEL: 'gemini-9-pro' });
  const g = r.gem[0], girdi = JSON.parse(g.govde.contents[0].parts[0].text);
  assert.ok(/\/v1\/models\/gemini-3\.5-flash-lite:generateContent$/.test(g.url), g.url); assert.equal(g.baslik['x-goog-api-key'], 'test-gemini'); assert.ok(!/key=/.test(g.url), 'anahtar adreste değil');
  assert.equal(g.govde.generationConfig.thinkingConfig.thinkingLevel, 'low');
  assert.equal(girdi.n, NC); assert.equal(girdi.amac, 'ikna'); assert.equal(girdi.kitle, 'yonetici'); assert.equal(girdi.dil, 'tr');
  const duz = JSON.stringify(girdi).replace(/"n":\d+/, '');
  /* #75: R5'te rakam maskesi "3 yıllık" ve "2025"i planda kaybettiriyordu; kullanıcının kendi metni birebir gider */
  assert.ok(girdi.not.includes('3 yıllık') && girdi.not.includes('2025 yağış') && !girdi.not.includes('#'), girdi.not);
  assert.ok(girdi.konu.includes('Ölçekli') && girdi.not.includes('Tedavi önerisi'), 'Türkçe harf girdide korunur');
  RP.srcs.forEach((s) => { assert.ok(!duz.includes(s.text.slice(0, 40)) && !duz.includes(s.url), 'kaynak gitti: ' + s.id); });
  assert.ok(!/u-ok|test-anahtar|test-gizli|Bearer/.test(JSON.stringify(g.govde)), 'kimlik/anahtar istemde');
  assert.equal(r.j.engine.plan.durum, 'tamam'); assert.equal(r.planLog[0].uyusmaz, true, 'çelişen model adı reddedildi ve bildirildi');
});
const BASARISIZ = [
  ['429 kota', () => ({ ok: false, status: 429, text: async () => '{"error":{}}' }), 'kota', null],
  ['503 sunucu', () => ({ ok: false, status: 503, text: async () => '' }), 'sunucu', null],
  ['401 yetki', () => ({ ok: false, status: 401, text: async () => '' }), 'yetki', null],
  ['zaman aşımı', () => { const e = new Error('abort'); e.name = 'AbortError'; throw e; }, 'zaman', null],
  ['ağ hatası', () => { throw new TypeError('fetch failed'); }, 'ag', null],
  ['bozuk JSON', () => gmYanit('{"v":1, sira:'), 'gecersiz', 'json'],
  ['eksik sıra (n-1)', () => gmYanit(planJson(NC - 1)), 'gecersiz', 'sayim'],
  ['fazla sıra (n+1)', () => gmYanit(planJson(NC + 1)), 'gecersiz', 'sayim'],
  ['bölümde sayı', () => gmYanit(planJson(NC).replace('Maliyet ve risk', 'Maliyet %40 düşer')), 'gecersiz', 'sayi'],
  ['kaçınmada yıl', () => gmYanit(planJson(NC, { kacin: ['2025 verisini yineleme'] })), 'gecersiz', 'sayi'],
  ['kitlede sayı', () => gmYanit(planJson(NC, { kitle: '12 meclis üyesi' })), 'gecersiz', 'sayi'],
  ['şema dışı tür', () => gmYanit(planJson(NC).replace('"tur":"table"', '"tur":"infographic"')), 'gecersiz', 'sira'],
  ['v2 zarfı', () => gmYanit(planJson(NC, { v: 2 })), 'gecersiz', 'sema'],
  ['güvenlik engeli', () => ({ ok: true, status: 200, text: async () => JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }) }), 'engel', null],
];
test('P3 başarısızlık yazımı DURDURMAZ: 429/5xx/401/zaman/ağ/bozuk/sayım/sayı/şema/engel → 200, plan yok, tek Gemini çağrısı, yeniden deneme yok', async () => {
  const kapali = await kos(() => { throw new Error('x'); }, {});
  for (const [ad, gm, durum, neden] of BASARISIZ) {
    const r = await kos(gm, { SUNUM_PLAN_MODU: 'uretim' });
    assert.equal(r.status, 200, ad); assert.equal(r.say.gemini, 1, ad + ': tek deneme'); assert.equal(r.yaz.length, 1, ad);
    assert.equal(r.yaz[0].us.includes('PLAN ADVICE'), false, ad + ': plan enjekte edildi');
    assert.equal(r.yaz[0].us, kapali.yaz[0].us, ad + ': yazım girdisi deterministik yolla birebir');
    assert.equal(icerikAsetat(r.j), icerikAsetat(kapali.j), ad + ': asetat sayısı');
    assert.equal(r.j.engine.plan.durum, durum, ad); assert.equal(r.j.engine.plan.enjekte, false, ad); assert.equal(r.j.engine.plan.neden, neden, ad);
    assert.equal(r.j.engine.plan.sayiTur, { 'bölümde sayı': 'yuzde', 'kaçınmada yıl': 'kacin', 'kitlede sayı': 'kitle' }[ad] || null, ad + ': #79 L-31 sayı türü kodu');
    assert.equal(r.planLog.length, 1, ad + ': tek günlük satırı'); assert.equal(r.planLog[0].yeniden_deneme, 0);
  }
});
test('P4 kapalı/anahtarsız/gölge: Gemini çağrısı yok (gölge planı yazım yolunda çalışmaz → çift ücret yok)', async () => {
  for (const [ad, env, durum] of [['mod yok', {}, undefined], ['golge', { SUNUM_PLAN_MODU: 'golge' }, undefined], ['bilinmeyen', { SUNUM_PLAN_MODU: 'acik' }, undefined], ['anahtar yok', { SUNUM_PLAN_MODU: 'uretim', GEMINI_API_KEY: '' }, 'anahtar']]) {
    const r = await kos(() => { throw new Error('çağrılmamalı: ' + ad); }, env);
    assert.equal(r.status, 200, ad); assert.equal(r.say.gemini, 0, ad); assert.equal(r.yaz[0].us.includes('PLAN ADVICE'), false, ad);
    assert.equal(r.j.engine.plan ? r.j.engine.plan.durum : undefined, durum, ad);
  }
});
test('P5 günlük satırı içeriksiz: konu, not, bölüm adı, kaynak, anahtar yok; yalnız sayı/kod', async () => {
  const r = await kos(() => gmYanit(planJson(NC)), { SUNUM_PLAN_MODU: 'uretim' });
  assert.equal(r.planLog.length, 1); const L = r.planLog[0], s = JSON.stringify(L);
  assert.deepEqual(Object.keys(L).sort(), ['cik', 'durum', 'dusun', 'enjekte', 'ev', 'gir', 'mod', 'model', 'ms', 'n', 'neden', 'sayi_tur', 'harf_tur', 'sira', 'surum', 'uyusmaz', 'yeniden_deneme', 'kacin_atilan'].sort());
  assert.equal(L.sayi_tur, null, '#79 L-31: başarılı planda tür kodu yok');
  for (const yasak of ['Yağmur', 'yağmur', 'meclis', 'Neden şimdi', 'Maliyet', 'test-gemini', 'ornek-su', 'Tedavi']) assert.ok(!s.includes(yasak), 'günlükte: ' + yasak);
  assert.equal(L.gir, 410); assert.equal(L.cik, 220); assert.equal(L.enjekte, true);
});
test('P6 kesici açık: çağrı yok, yazım sürer', async () => {
  const S = SRV_KAYNAK.replace('if (await o.devreAcik()) return fin("devre");', 'if (true) return fin("devre");');
  assert.notEqual(S, SRV_KAYNAK);
  const r = await kos(() => { throw new Error('çağrılmamalı'); }, { SUNUM_PLAN_MODU: 'uretim' }, derle(S));
  assert.equal(r.status, 200); assert.equal(r.say.gemini, 0); assert.equal(r.j.engine.plan.durum, 'devre');
});
test('P7 mutasyon: sayı reddi kaldırılırsa sayılı plan enjekte olur (test yakalar); sayım reddi kaldırılırsa eksik plan girer', async () => {
  const M1 = SRV_KAYNAK.replace(/  if \(sira\.some\(\(x\) => \/\\d\/\.test\(x\.bolum\.replace[^\n]+neden: "sayi", sayiTur: [^\n]+\n/, '');
  assert.notEqual(M1, SRV_KAYNAK, 'mutasyon uygulanmadı');
  const r1 = await kos(() => gmYanit(planJson(NC).replace('Maliyet ve risk', 'Maliyet %40 düşer')), { SUNUM_PLAN_MODU: 'uretim' }, derle(M1));
  assert.ok(r1.yaz[0].us.includes('%40'), 'mutasyon sayılı planı içeri aldı (koruma testinin anlamlı olduğunun kanıtı)');
  const M2 = SRV_KAYNAK.replace('if (j.sira.length !== nc) return { plan: null, neden: "sayim" };', '');
  assert.notEqual(M2, SRV_KAYNAK);
  const r2 = await kos(() => gmYanit(planJson(NC - 1)), { SUNUM_PLAN_MODU: 'uretim' }, derle(M2));
  assert.equal(r2.j.engine.plan.enjekte, true, 'mutasyonda eksik plan girdi');
});
test('P8 kaynak sözleşmesi: üretim planı aramayı, kaynakları ve Groq çağrı yerlerini değiştirmez; devam paketinde çağrılmaz', async () => {
  const kapali = await kos(() => { throw new Error('x'); }, {}), r = await kos(() => gmYanit(planJson(NC)), { SUNUM_PLAN_MODU: 'uretim' });
  assert.equal(r.say.tavily, kapali.say.tavily); assert.equal(r.say.arastir, kapali.say.arastir);
  assert.deepEqual(r.j.sources.map((s) => s.id), kapali.j.sources.map((s) => s.id));
  assert.ok(/const up = dv \? \{ satir: "", ozet: null, log: null \} : await uretimPlan\(/.test(SRV_KAYNAK), 'devam paketinde plan çağrısı atlanmalı');
  assert.equal((SRV_KAYNAK.match(/await uretimPlan\(/g) || []).length, 1, 'tek çağrı yeri');
});

/* =============================== P9–P12 · #75 PLAN SADAKATİ (R5 canlı plan: 2025/3 yıl kayboldu, uydurma "avoid", ASCII) =============================== */
const planOz = (ek, sira) => JSON.stringify(Object.assign({ v: 1, tur: 'kurumsal', amac: 'ikna', kitle: 'belediye meclisi üyeleri', sira: sira || [
  { bolum: 'Kuraklık riski ve 2025 yağış verisi', tur: 'chart', arastir: true }, { bolum: 'Toplama ve depolama düzeni', tur: 'list', arastir: true },
  { bolum: 'Maliyet ve risk', tur: 'table', arastir: true }, { bolum: '3 yıllık uygulama takvimi', tur: 'time', arastir: false }, { bolum: 'Meclis kararı için öneri', tur: 'list', arastir: false }],
  kacin: ['ikinci genel bakış', 'tedavi önerisi', 'geçmiş yıllar', 'harici finansman'] }, ek || {}));
test('P9 kullanıcının yılı ve süresi planda kalır; girdide olmayan / hesaplanmış sayı planı düşürür', async () => {
  const r = await kos(() => gmYanit(planOz()), { SUNUM_PLAN_MODU: 'uretim' });
  const us = r.yaz[0].us, iP = us.indexOf('PLAN ADVICE'), satir = us.slice(iP, us.indexOf('\n', iP + 1) < 0 ? undefined : us.indexOf('\n', iP + 1));
  assert.equal(r.j.engine.plan.durum, 'tamam', JSON.stringify(r.j.engine.plan)); assert.ok(satir.includes('2025 yağış verisi') && satir.includes('3 yıllık uygulama takvimi'), satir);
  assert.ok(satir.includes("copied from the user's own topic or note"), 'üstünlük cümlesi sayıların kaynağını söyler');
  for (const [ad, b] of [['uydurma yıl', 'Kuraklık riski ve 2026 yağış verisi'], ['uydurma yüzde', 'Maliyet %40 düşer'], ['hesaplanmış', '2028 bitiş hedefi'], ['ondalık', '3,5 yıllık takvim']]) {
    const sira = JSON.parse(planOz()).sira; sira[0].bolum = b;
    const x = await kos(() => gmYanit(planOz({}, sira)), { SUNUM_PLAN_MODU: 'uretim' });
    assert.equal(x.j.engine.plan.neden, 'sayi', ad); assert.equal(x.yaz[0].us.includes('PLAN ADVICE'), false, ad);
  }
});
test('P10 kaçın: yalnız tekrar uyarısı ve kullanıcının kendi yasağı kalır; uydurma kısıt atılır, plan düşmez; sayı sayılır', async () => {
  const r = await kos(() => gmYanit(planOz()), { SUNUM_PLAN_MODU: 'uretim' });
  const us = r.yaz[0].us, av = us.slice(us.indexOf('; avoid: '), us.indexOf('\n', us.indexOf('; avoid: ')) >>> 0);
  assert.ok(av.includes('ikinci genel bakış') && av.includes('tedavi önerisi'), av);
  assert.ok(!av.includes('geçmiş yıllar') && !av.includes('harici finansman'), 'uydurma yasak yazıma gitti: ' + av);
  assert.equal(r.j.engine.plan.kacinAtilan, 2); assert.equal(r.planLog[0].kacin_atilan, 2);
  /* kullanıcı "2025 verisini kullan" dedi: planın "geçmiş yıllar"ı bununla çelişiyordu (R5 canlı); EN yasak cümlesi de tanınır */
  const en = await kos(() => gmYanit(planOz({ kacin: ['medical advice', 'jargon heavy slides'] })), { SUNUM_PLAN_MODU: 'uretim' }, null);
  assert.equal(en.j.engine.plan.kacinAtilan, 2, 'not TR iken EN uydurma kısıt da atılır');
});
test('P11 Türkçe harf: ASCII\'ye katlanmış TR plan reddedilir (harf); doğru harfli plan ve EN deste etkilenmez', async () => {
  const katla = (t) => t.replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' })[c]);
  const r = await kos(() => gmYanit(katla(planOz())), { SUNUM_PLAN_MODU: 'uretim' });
  assert.equal(r.j.engine.plan.neden, 'harf'); assert.equal(r.yaz[0].us.includes('PLAN ADVICE'), false);
  assert.equal(r.j.engine.plan.harfTur, 'ascii_tr', '#81 L-31: red türü günlükte (metin yok)');
  const iyi = await kos(() => gmYanit(planOz()), { SUNUM_PLAN_MODU: 'uretim' }); assert.equal(iyi.j.engine.plan.durum, 'tamam');
});
test('P12 mutasyon: kaçın süzgeci ya da harf denetimi kaldırılırsa P10/P11 düşer', async () => {
  const M1 = SRV_KAYNAK.replace('plan.kacin = kacinHam.filter((x: string) => upKacinUygun(x, yasak));', 'plan.kacin = kacinHam;'); assert.notEqual(M1, SRV_KAYNAK);
  const r1 = await kos(() => gmYanit(planOz()), { SUNUM_PLAN_MODU: 'uretim' }, derle(M1)); assert.ok(r1.yaz[0].us.includes('geçmiş yıllar'), 'mutasyon yakalanmalı');
  const M2 = SRV_KAYNAK.replace('&& !UP_TR_HARF.test(metin)) return { plan: null, neden: "harf", harfTur:', '&& false) return { plan: null, neden: "harf", harfTur:'); assert.notEqual(M2, SRV_KAYNAK);
  const r2 = await kos(() => gmYanit(planOz().replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/ğ/g, 'g')), { SUNUM_PLAN_MODU: 'uretim' }, derle(M2));
  assert.equal(r2.j.engine.plan.durum, 'tamam', 'mutasyonda katlanmış plan girer');
});

/* =============================== K · KAPALI SİSTEMLER (R5-06; gerçek Deno.serve, site_settings TAKLİT) =============================== */
/* Canlıda iddia_dogrulama / icerik_onarim / akilli_editor satırı yok (R4). Burada canlı satır yazılmaz; kapı değerleri yalnız taklit
   createClient içindedir. Kapı doğrulamadan ÖNCE sınanır: kapalı → "kapali", açık + bozuk gövde → "gecersiz" (rota doğru anahtarı okudu). */
const KAPI = { iddia_dogrula: 'iddia_dogrulama', icerik_onar: 'icerik_onarim', sohbet_duzenle: 'akilli_editor' };
const kapiKos = async (action, ayar, tok, kaynak) => {
  const grq = []; let okunan = [];
  const f = async (url) => { grq.push(String(url)); return { ok: false, status: 500, text: async () => '', json: async () => null, headers: { get: () => null } }; };
  const kul = { ok: { id: 'u-ok' }, anon: { id: 'u-anon', is_anonymous: true } };
  const cc = (u, k, op) => { const t = String((op && op.global && op.global.headers && op.global.headers.Authorization) || '').replace('Bearer ', '');
    return { auth: { getUser: async () => ({ data: { user: kul[t] || kul[tok] || null }, error: null }) }, rpc: () => zincir(),
      from: (tb) => { const q = { select: () => q, eq: (a, v) => { q.v = v; return q; }, maybeSingle: async () => { if (tb === 'site_settings') okunan.push(q.v);
        if (tb === 'site_settings' && ayar === 'HATA' && q.v in ayarlar0) return { data: null, error: { message: 'okuma' } };
        return { data: tb === 'site_settings' && ayar && typeof ayar === 'object' && q.v in ayar ? ayar[q.v] : null, error: null }; } }; return q; } }; };
  const ayarlar0 = { iddia_dogrulama: 1, icerik_onarim: 1, akilli_editor: 1 };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV0[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(cc, Deno, f);
  const lg = console.log, w = console.warn, e = console.error, loglar = []; console.log = (...a) => loglar.push(a.join(' ')); console.warn = console.error = () => {};
  try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: JSON.stringify({ action, v: 1, dil: 'tr' }) }));
    return { status: r.status, j: await r.json(), groq: grq.length, okunan, loglar }; }
  finally { console.log = lg; console.warn = w; console.error = e; }
};
const ileri = new Date(Date.now() + 864e5).toISOString(), geri = new Date(Date.now() - 864e5).toISOString();
test('K1 R5-06 kapı matrisi (3 özellik × yok/null/bozuk/kapalı/"true" dizgesi/okuma hatası/süresi geçmiş → kapali; {acik:true} ve süresi gelecekteki → kapıdan geçer); hiçbirinde Groq yok', async () => {
  for (const [action, key] of Object.entries(KAPI)) {
    for (const v of [undefined, { value: null }, { value: 'evet' }, { value: [] }, { value: { acik: false } }, { value: { acik: 'true' } }, { value: { acik: 1 } }, { value: { acik: true, until: geri } }, 'HATA']) {
      const r = await kapiKos(action, v === 'HATA' ? 'HATA' : v === undefined ? {} : { [key]: v }, 'ok');
      assert.equal(r.status, 200); assert.equal(r.j.durum, 'kapali', action + ' ' + JSON.stringify(v)); assert.equal(r.groq, 0); assert.ok(r.okunan.includes(key), action + ' kendi anahtarını okur');
    }
    for (const v of [{ value: { acik: true } }, { value: { acik: true, until: ileri } }]) {
      const r = await kapiKos(action, { [key]: v }, 'ok'); assert.equal(r.j.durum, 'gecersiz', action + ' açık kapıdan geçer, bozuk gövde reddedilir'); assert.equal(r.groq, 0, 'bozuk gövdede Groq yok');
    }
  }
});
test('K2 R5-06 kapılar bağımsız: biri açıkken öteki ikisi kapalı kalır; final_qa kapısızdır (yalnız GEMINI anahtarı + kesici)', async () => {
  for (const [action, key] of Object.entries(KAPI)) for (const [, acik] of Object.entries(KAPI).filter(([a]) => a !== action)) {
    const r = await kapiKos(action, { [acik]: { value: { acik: true } } }, 'ok'); assert.equal(r.j.durum, 'kapali', action + ' ← ' + acik + ' açık'); assert.ok(!r.okunan.includes(acik) || r.okunan.includes(key));
  }
});
test('K3 R5-06 yetki: oturumsuz 401, misafir (anonim) 403 — üç özellikte de, kapı AÇIKKEN bile; site_settings okunmaz, Groq yok', async () => {
  for (const [action, key] of Object.entries(KAPI)) {
    const ac = { [key]: { value: { acik: true } } };
    let r = await kapiKos(action, ac, null); assert.equal(r.status, 401, action); assert.equal(r.groq, 0);
    r = await kapiKos(action, ac, 'anon'); assert.equal(r.status, 403, action + ' misafir'); assert.match(r.j.error, /Misafir/); assert.equal(r.groq, 0); assert.ok(!r.okunan.includes(key), 'misafirde kapı bile okunmaz');
  }
});
test('K4 R5-06 mutasyon: iddia_dogrula misafir kontrolü kaldırılırsa misafir kapıya ulaşır (K3 bunu yakalar)', async () => {
  const MUT = SRV_KAYNAK.replace(/\n {6}if \(\(u\.user as any\)\.is_anonymous\) return J\(\{ error: "Misafir girişi kanıt kontrolünü[^\n]*/, ''); assert.notEqual(MUT, SRV_KAYNAK, 'mutasyon uygulanmadı');
  const r = await kapiKos('iddia_dogrula', { iddia_dogrulama: { value: { acik: true } } }, 'anon', derle(MUT)); assert.equal(r.status, 200); assert.equal(r.j.durum, 'gecersiz', 'mutasyonda misafir kapıdan geçti');
});
test('K5 R5-06 LIVE-70-06 korunur: istemcide kapalı durum görünür, "yeniden sor" ağsız; model çipi yalnız sdKapali sıfırlar', () => {
  const ink = read('js/acadex-ink.js'); assert.match(ink, /data-sh-modelkontrol/); assert.match(ink, /data-sh-model\b/);
  assert.match(read('tests/sunum-sohbet-editor.js'), /LIVE-70-06/, 'R3-03 testleri yerinde');
});

summary();
