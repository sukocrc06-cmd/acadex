/* RELEASE BLOCKER FIX (21.12.2026) P1-01: ALTERNATİF MODEL ERİŞİM YOLU.
   Bağımsız denetim: yayın paketindeki eski acadex-sunum.html, generate-slide-content üzerinden ertelenen rewrite/regenerate/tone eylemlerine ve dört
   sunum-research kilidinin kapatmadığı yollara ulaşıyordu. Bu test GERÇEK kodu (sunucu işleyicisi TS→JS, eski sayfa işlevleri) ağsız çalıştırır; sağlayıcı bellek içi taklittir.
   Ölçülen: (A) sunucu açık izin listesi, (B) eski sayfa (ağ çağrısı, düğmeler, kayıtlı sunum işlevleri korunur), (C) depo geneli kullanım taraması
   (sunum dışı modüllerde generate-slide-content çağrısı YOK → gerileme yok; kararlı editör yalnız izinli eylemleri çağırır), (D) mutasyonlar (koruma kalkarsa test kırılır). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ts = require(path.join(ROOT, 'node_modules/typescript'));

const EDGE = read('supabase/functions/generate-slide-content/index.ts');
const PAGE = read('acadex-sunum.html');
const INK = read('js/acadex-ink.js');
const STABIL = ['enrich', 'shorten', 'notes', 'question'];
const KAPALI = ['rewrite', 'regenerate', 'tone', 'new_slide', 'notes_all'];

/* sunucu işleyicisini gerçek kaynaktan kur (oturum + sağlayıcı bellek içi taklit) */
function sunucu(kaynak) {
  let handler = null; const kayit = { saglayici: 0, getUser: 0 };
  const ctx = { serve: (f) => { handler = f; }, createClient: () => ({ auth: { getUser: async () => { kayit.getUser++; return { data: { user: { id: 'sentetik' } }, error: null }; } } }),
    Deno: { env: { get: (k) => ({ GROQ_API_KEY: 'SAHTE', SUPABASE_URL: 'https://x.invalid', SUPABASE_ANON_KEY: 'sahte' }[k]) } }, Response, Request, Headers, console: { error() {}, log() {}, warn() {} },
    fetch: async () => { kayit.saglayici++; return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ title: 'Başlık', content: '• bir\n• iki', question: 'Soru?', notes: 'Not metni.' }) } }] }), { status: 200 }); } };
  vm.runInNewContext(ts.transpileModule(kaynak.replace(/^import .*$/gm, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, ctx);
  const cagir = async (action, oturum) => { const n = kayit.saglayici, g = kayit.getUser; const r = await handler(new Request('https://x.invalid', { method: 'POST', headers: oturum === false ? {} : { Authorization: 'Bearer sentetik' }, body: JSON.stringify({ action, topic: 'Konu', slideTitle: 'Başlık', currentText: 'Metin 42 [1]' }) }));
    let govde = null; try { govde = await r.json(); } catch (e) {} return { status: r.status, govde, saglayici: kayit.saglayici - n, oturumSorgusu: kayit.getUser - g }; };
  return { cagir, handler: () => handler };
}

/* ---------------- A: sunucu ---------------- */
test('A1 izin listesi açık: kararlı dört eylem + ertelenen beş eylem = ALLOWED_ACTIONS (başka eylem yok, ikisi kesişmez)', () => {
  const al = (EDGE.match(/const ALLOWED_ACTIONS = \[([^\]]+)\]/) || [])[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, ''));
  const st = (EDGE.match(/const STABIL_EYLEMLER = \[([^\]]+)\]/) || [])[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, ''));
  const kd = (EDGE.match(/const KAPSAM_DISI_EYLEMLER = \[([^\]]+)\]/) || [])[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, ''));
  assert.deepEqual(st.slice().sort(), STABIL.slice().sort()); assert.deepEqual(kd.slice().sort(), KAPALI.slice().sort());
  assert.deepEqual(al.slice().sort(), st.concat(kd).sort(), 'her tanımlı eylem ya kararlı ya kapsam dışı');
  assert.equal(st.filter((x) => kd.includes(x)).length, 0); });
test('A2 kararlı eylemler (enrich/shorten/notes/question) çalışır: 200 + tek sağlayıcı çağrısı', async () => {
  const S = sunucu(EDGE);
  for (const a of STABIL) { const r = await S.cagir(a); assert.equal(r.status, 200, a); assert.equal(r.saglayici, 1, a + ' sağlayıcı çağrısı'); } });
test('A3 ertelenen beş eylem: 403 durum=kapali, SAĞLAYICI 0, oturum sorgusu 0 (anahtar/oturuma bakmadan kapanır)', async () => {
  const S = sunucu(EDGE);
  for (const a of KAPALI) { const r = await S.cagir(a); assert.equal(r.status, 403, a); assert.equal(r.govde.durum, 'kapali', a); assert.equal(r.govde.action, a); assert.equal(r.saglayici, 0, a + ' sağlayıcı'); assert.equal(r.oturumSorgusu, 0, a + ' oturum'); } });
test('A4 oturumsuz istek: kapalı eylem 403 (sağlayıcı yok), kararlı eylem 401; bilinmeyen eylem 400; OPTIONS 200', async () => {
  const S = sunucu(EDGE);
  assert.equal((await S.cagir('rewrite', false)).status, 403); assert.equal((await S.cagir('enrich', false)).status, 401); assert.equal((await S.cagir('bilinmeyen')).status, 400);
  const o = await S.handler()(new Request('https://x.invalid', { method: 'OPTIONS' })); assert.equal(o.status, 200); });

/* ---------------- B: eski sayfa ---------------- */
const kes = (a, b) => { const i = PAGE.indexOf(a); assert.ok(i >= 0, a); const j = PAGE.indexOf(b, i); assert.ok(j > i, b); return PAGE.slice(i, j); };
function sayfaCagri(sunucuYaniti) {
  const kayit = { fetch: [] };
  const ctx = { console, acadexSupabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'sentetik' } } }) } }, SUPABASE_URL: 'https://x.invalid', SUPABASE_ANON_KEY: 'sahte',
    fetch: async (url, opts) => { kayit.fetch.push(JSON.parse(opts.body).action); return sunucuYaniti ? sunucuYaniti(JSON.parse(opts.body).action) : new Response(JSON.stringify({ content: 'x' }), { status: 200 }); } };
  vm.runInNewContext(kes('    const KAPSAM_DISI_EYLEMLER', '    // ── AI Slayt Oluştur') + '\nthis.callSlideAI = callSlideAI;', ctx);
  return { ctx, kayit };
}
test('B1 eski sayfa callSlideAI: ertelenen beş eylem AĞA ÇIKMAZ ve dürüst hata verir; kararlı dört eylem çalışır', async () => {
  const { ctx, kayit } = sayfaCagri();
  for (const a of KAPALI) { await assert.rejects(() => ctx.callSlideAI(a, {}), /bu sürümde kapalı/, a); }
  assert.deepEqual(kayit.fetch, [], 'kapalı eylemler için hiç istek gitmedi');
  for (const a of STABIL) await ctx.callSlideAI(a, {});
  assert.deepEqual(kayit.fetch, STABIL, 'kararlı eylemler sunucuya gider'); });
test('B2 sunucu "kapali" derse (eski sekme/önbellek) iletiyi dürüstçe gösterir', async () => {
  const { ctx } = sayfaCagri(() => new Response(JSON.stringify({ error: 'x', durum: 'kapali' }), { status: 403 }));
  await assert.rejects(() => ctx.callSlideAI('enrich', {}), /bu sürümde kapalı/); });
test('B3 düğme bekçisi: ertelenen 8 düğme devre dışı; kayıtlı sunum / yerel düzenleme / kararlı AI düğmelerine DOKUNMAZ', () => {
  const blok = (PAGE.match(/<script id="kapsam-bekci">([\s\S]*?)<\/script>/) || [])[1]; assert.ok(blok, 'bekçi bloğu var');
  const d = {}; const id = (ad) => (d[ad] = d[ad] || { id: ad, disabled: false, attrs: {}, classes: new Set(), title: '', setAttribute(k, v) { this.attrs[k] = v; }, classList: { add: (c) => d[ad].classes.add(c) } });
  const kimler = ['btnTriggerAICode', 'btnRegenSlide', 'btnRewriteTopic', 'btnToneAcademic', 'btnToneCorporate', 'btnToneSummary', 'btnToneCreative', 'btnGenAllNotes', 'btnEnrichSlide', 'btnGenNotes', 'btnShortenText', 'btnAddQuestion', 'btnToBullets', 'btnBackToAcadex', 'btnSave', 'btnOpen', 'btnExport'];
  kimler.forEach(id); vm.runInNewContext(blok, { document: { getElementById: (x) => d[x] || null } });
  const kapali = Object.keys(d).filter((k) => d[k].disabled).sort();
  assert.deepEqual(kapali, ['btnGenAllNotes', 'btnRegenSlide', 'btnRewriteTopic', 'btnToneAcademic', 'btnToneCorporate', 'btnToneCreative', 'btnToneSummary', 'btnTriggerAICode']);
  kapali.forEach((k) => { assert.equal(d[k].attrs['data-kapsam'], 'kapali'); assert.match(d[k].title, /bu sürümde kapalı/); });
  ['btnEnrichSlide', 'btnGenNotes', 'btnShortenText', 'btnAddQuestion', 'btnToBullets', 'btnBackToAcadex', 'btnSave', 'btnOpen', 'btnExport'].forEach((k) => assert.equal(d[k].disabled, false, k + ' açık kalır')); });
test('B4 eski sayfa: kayıtlı sunum/yerel düzenleme kodu değişmedi; kararlı güncel editöre bağlantı ve kapsam notu var; ertelenen eylemlerin tüm çağrı noktaları sınıflı', () => {
  assert.match(PAGE, /id="kapsamNotu"[\s\S]*?href="dashboard\.html#acadexsunum"/, 'güncel editöre bağlantı');
  const cagrilar = [...PAGE.matchAll(/callSlideAI\('([a-z_]+)'/g)].map((m) => m[1]); const bilinmeyen = cagrilar.filter((a) => !STABIL.includes(a) && !KAPALI.includes(a)); assert.deepEqual(bilinmeyen, [], 'sınıflanmamış eylem');
  KAPALI.forEach((a) => assert.ok(cagrilar.includes(a), a + ' eski sayfada hâlâ var (kod silinmedi, kapalı)'));
  /* kayıtlı sunum açma/kaydetme işlevleri yerinde (yalnız AI koruması eklendi) */
  ['Sunum Hafızası', 'acadia_presentation_data', 'function setBtnBusy', 'function saveSlideState', 'btnBackToAcadex'].forEach((k) => assert.ok(PAGE.includes(k), k + ' yerinde'));
  /* P1-01 dışı işlevler: ilk üretim yolları (generate-presentation, director) dokunulmadan */
  assert.ok(PAGE.includes('/functions/v1/generate-presentation') && PAGE.includes('/functions/v1/acadia-presentation-director'), 'eski sayfanın ilk üretim çağrıları aynen'); });

/* ---------------- C: depo geneli kullanım ---------------- */
function gez(dizin, cikti) { for (const e of fs.readdirSync(dizin, { withFileTypes: true })) { if (['node_modules', 'dist', '.git', 'tests', 'supabase', 'tools', '.github'].includes(e.name)) continue; const p = path.join(dizin, e.name); if (e.isDirectory()) gez(p, cikti); else if (/\.(html|js|mjs|json|ts)$/.test(e.name) && fs.statSync(p).size < 6e6) cikti.push(p); } return cikti; }
test('C1 depo taraması (yayına giren dosyalar): generate-slide-content yalnız acadex-ink.js ve acadex-sunum.html tarafından çağrılır; başka Acadex modülü kullanmaz', () => {
  const dosyalar = gez(ROOT, []); const kullanan = dosyalar.filter((p) => /generate-slide-content/.test(fs.readFileSync(p, 'utf8'))).map((p) => path.relative(ROOT, p).split(path.sep).join('/')).sort();
  assert.deepEqual(kullanan, ['acadex-sunum.html', 'js/acadex-ink.js'], 'beklenmeyen kullanıcı: ' + kullanan); });
test('C2 kararlı editör generate-slide-content üzerinden YALNIZ izinli eylemleri çağırır (rewrite/regenerate/tone/new_slide/notes_all yok)', () => {
  const cagrilar = [...INK.matchAll(/fn\('generate-slide-content', \{ action: '([a-z_]+)'/g)].map((m) => m[1]); assert.ok(cagrilar.length >= 5, 'çağrılar bulundu: ' + cagrilar.length);
  const d = cagrilar.filter((a) => !STABIL.includes(a)); assert.deepEqual(d, [], 'izin dışı eylem: ' + d); assert.deepEqual([...new Set(cagrilar)].sort(), STABIL.slice().sort());
  /* dinamik adlandırılmış çağrı yok: kaynak 'generate-slide-content' dizesini yalnız fn() ilk argümanı/yorum olarak taşır */
  const ham = [...INK.matchAll(/generate-slide-content/g)].length, fnli = [...INK.matchAll(/fn\('generate-slide-content'/g)].length; assert.ok(ham - fnli <= 3, 'açıklama dışında başka başvuru yok (' + (ham - fnli) + ')'); });
test('C3 model kayıt testinin beklediği bütçe borcu satırı korunur (sunucu değişikliği Groq bütçe sözleşmesini bozmaz)', () => {
  assert.doesNotMatch(EDGE, /max_completion_tokens/, 'bu görev bütçe davranışını değiştirmedi (liste aynı)'); });

/* ---------------- D: mutasyonlar (koruma kalkarsa test kırılmalı) ---------------- */
test('D1 mutasyon: sunucuda kapsam kontrolü silinirse ertelenen eylemler yeniden 200 (test bunu yakalar)', async () => {
  const bozuk = EDGE.replace(/\n    if \(!STABIL_EYLEMLER\.includes\(action\)\) \{[\s\S]*?\n    \}\n/, '\n'); assert.notEqual(bozuk, EDGE, 'mutasyon uygulandı');
  const S = sunucu(bozuk); const r = await S.cagir('rewrite'); assert.equal(r.status, 200); assert.equal(r.saglayici, 1, 'koruma yokken sağlayıcıya gider (denetimin bulgusu)'); });
test('D2 mutasyon: eski sayfada callSlideAI koruması silinirse ertelenen eylem ağa çıkar', async () => {
  const bozuk = PAGE.replace("      if (KAPSAM_DISI_EYLEMLER.indexOf(action) >= 0) throw new Error(KAPSAM_DISI_IL);\n", ''); assert.notEqual(bozuk, PAGE);
  const kayit = { fetch: [] }, ctx = { console, acadexSupabase: { auth: { getSession: async () => ({ data: { session: { access_token: 's' } } }) } }, SUPABASE_URL: 'https://x.invalid', SUPABASE_ANON_KEY: 'k', fetch: async (u, o) => { kayit.fetch.push(JSON.parse(o.body).action); return new Response('{}', { status: 200 }); } };
  const i = bozuk.indexOf('    const KAPSAM_DISI_EYLEMLER'), j = bozuk.indexOf('    // ── AI Slayt Oluştur', i); vm.runInNewContext(bozuk.slice(i, j) + '\nthis.f = callSlideAI;', ctx); await ctx.f('rewrite', {}); assert.deepEqual(kayit.fetch, ['rewrite']); });

/* ---------------- E: uçtan uca kapsam tutarlılığı (istemci kapısı + iki sunucu kilidi ailesi) ---------------- */
test('E1 sunum-research dört kilidi kaynakta duruyor ve kendi eylemine bağlı (kapalı → durum "kapali"): SUNUM_TEK_ASETAT, SUNUM_TOPLU_ONARIM, site_settings icerik_onarim/akilli_editor; ilk üretim eylemi (research) bu kilitleri OKUMAZ', () => {
  const SR = read('supabase/functions/sunum-research/index.ts');
  assert.match(SR, /String\(o\.env\("SUNUM_TOPLU_ONARIM"\) \|\| ""\)\.trim\(\)\.toLowerCase\(\) === "kapali"\) return bos\("kapali"\)/);
  assert.match(SR, /String\(o\.env\("SUNUM_TEK_ASETAT"\) \|\| ""\)\.trim\(\)\.toLowerCase\(\) === "kapali"\) return bos\("kapali"\)/);
  assert.match(SR, /eq\("key", "icerik_onarim"\)/); assert.match(SR, /eq\("key", "akilli_editor"\)/);
  /* ilk üretim ("research") akışı bu dört kilidi okumaz: kilitler yalnız kendi işlevlerinin içinde (toplu_onar/asetat_uret/icerik_onar/sohbet_duzenle) */
  const toplam = (SR.match(/SUNUM_TOPLU_ONARIM/g) || []).length, tek = (SR.match(/SUNUM_TEK_ASETAT/g) || []).length; assert.ok(toplam <= 3 && tek <= 3, 'kilit yalnız tanım/yorum + tek okuma');
  assert.equal((SR.match(/eq\("key", "akilli_editor"\)/g) || []).length, 1); assert.equal((SR.match(/eq\("key", "icerik_onarim"\)/g) || []).length, 1); });
test('E2 kapsam tablosu: istemci + eski sayfa + sunucu için her modelli eylem SINIFLI (kararlı / ertelenen); ertelenenler her üç katmanda kapalı', () => {
  /* istemci kapısı: sunum-research dört eylemi */
  const kap = (INK.match(/var kapsamEylem = function \(a\) \{ return kapsamDisi\(\) && \/\^\(\?:([a-z_|]+)\)\$\/\.test/) || [])[1]; assert.ok(kap, 'istemci kapı regex'); assert.deepEqual(kap.split('|').sort(), ['asetat_uret', 'icerik_onar', 'sohbet_duzenle', 'toplu_onar']);
  /* eski sayfa + generate-slide-content: aynı ertelenen beş eylem iki yerde de listelenir */
  const sayfaKapali = (PAGE.match(/const KAPSAM_DISI_EYLEMLER = \[([^\]]+)\]/) || [])[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, '')).sort();
  const edgeKapali = (EDGE.match(/const KAPSAM_DISI_EYLEMLER = \[([^\]]+)\]/) || [])[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, '')).sort();
  assert.deepEqual(sayfaKapali, edgeKapali); assert.deepEqual(edgeKapali, KAPALI.slice().sort()); });

summary();
