/* ==========================================================================
   ACADEX — #84 SUNUM MOTORU: GEMINI YAZIM · TASARIM İPUCU · ACADIA İYİLEŞTİRME MERKEZİ (tests/sunum-84-motor.js)

   NEDEN VAR (04.12.2026, #84):
   S  Yazım artık Gemini birincil (aiModel("yazim"), PLAN_MODEL), Groq 120b yedek (#83 bütçesiyle, bir kez). SUNUM_YAZIM_SAGLAYICI=groq
      eski yola döner; SUNUM_YAZIM_YEDEK=kapali yedeği kapatır. Yedekte kaynak ve kullanıcı notu korunur. engine.yazim ölçümü taşır.
   T  'toplu_onar': kalan anlamsal onarımlar TEK çağrıda; her öneri #53 onDogrula'dan tek tek geçer (yeni sayı → yalnız o düşer).
   C  İstemci: İyileştirme Merkezi (imPlan/imModel/imUygula/imBolum). Tek undo adımı; kullanıcının dokunduğu destede otomatik
      uygulama yok; model önerisi istemcide yeniden sınanır; ilgisiz fotoğraf künyesiyle kalkar; teknik ayrıntı katlanır.
   Gemini/Groq/Tavily taklittir; canlı model çağrılmaz. Taklit, canlı üretim kalitesini kanıtlamaz.
   Çalıştırma: node tests/sunum-84-motor.js   (Chrome yoksa C bölümü ATLANDI — geçti sayılmaz)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const B413 = require('./fixtures/benchmark-v1-413.json');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const F21 = B413['21'];
const YAZAR = { title: 'x', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Identity security', kind: 'list', bullets: ['Multi-factor authentication: reduces account takeover.'], notes: 'n', src: [1], design: 'icons', role: 'mechanism' },
  { title: 'Backups', kind: 'list', bullets: ['Backups are kept offline.'], notes: 'n', src: [2], design: 'hologram', role: 'nonsense' }] };
const gm = (metin, finish) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: finish || 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });

/* sunucu: Tavily + Groq + Gemini taklidi. o.gemini(us, sys) → yanıt; yoksa yazım için YAZAR */
const kos = async (govde, o) => {
  o = o || {}; const say = { gYaz: 0, gDiger: 0, qYaz: 0, qPlan: 0 }, gonder = [], uyari = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});      /* #88: Groq bütçesi çıktıyı da sayar; ücretsiz 8000 TPM'de yazım isteği gitmez (yayin-kapisi F0) */
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: F21.srcs.map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) { say.gYaz++; const model = (url.match(/models\/([^:]+):/) || [])[1]; gonder.push({ p: 'gemini', us, sys, model }); return o.gemini ? o.gemini(us, sys, model) : gm(JSON.stringify(o.yazar || YAZAR)); }
      say.gDiger++; return o.geminiDiger ? o.geminiDiger(us, sys) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.qPlan++; return gq(JSON.stringify(F21.arama)); }
    if (!/SOURCES:/.test(us)) return o.groqDiger ? o.groqDiger(us, sys) : gq('{}');
    say.qYaz++; gonder.push({ p: 'groq', us, sys, cikis: g.max_completion_tokens || 0 }); return o.groq ? o.groq(us, sys) : gq(JSON.stringify(o.yazar || YAZAR));
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok', is_anonymous: !!o.anonim } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = (...a) => log.push(a.join(' ')); console.error = () => {}; console.warn = (...a) => uyari.push(a.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(Object.assign({ meaningCheck: false, expandNotes: false }, govde)) }));
    return { status: x.status, j: await x.json(), say, gonder, uyari, log }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const G = (ek) => Object.assign({}, F21.govde, ek || {});
const NOT = 'Kurul için yaz; maliyet ve risk bölümü olsun.';

/* ---------------- S: yazım sağlayıcısı ---------------- */
test('S1 Gemini başarılı: tek Gemini yazım çağrısı, Groq yazımı yok; engine.yazim sağlayıcı/model/ölçüm taşır', async () => {
  const r = await kos(G({ instructions: NOT }));
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.say.gYaz, 1); assert.equal(r.say.qYaz, 0);
  const z = r.j.engine.yazim; assert.equal(z.saglayici, 'gemini'); assert.equal(z.yedek, false); assert.ok(z.model && /^gemini-/.test(z.model)); assert.ok(z.deneme.length >= 1);
  assert.ok(r.log.some((l) => /"ai_cagri"/.test(l) && /"gorev":"yazim"/.test(l)), 'ölçüm satırı (sağlayıcı/model/token/ms)');
});
test('S8 (#84-R1) ilk Gemini modeli 503 → aynı kaynak bloğuyla ikinci Gemini modeli bir kez, Groq yok; ikisi de 503 → Groq bir kez; bozuk JSON (#88) ikinci modeli bir kez dener', async () => {
  let r = await kos(G({ instructions: NOT }), { gemini: (us, sys, m) => (/lite/.test(m) ? hataY(503) : gm(JSON.stringify(YAZAR))) });
  assert.equal(r.say.gYaz, 2); assert.equal(r.say.qYaz, 0); assert.equal(r.j.engine.yazim.saglayici, 'gemini'); assert.ok(!/lite/.test(r.j.engine.yazim.model), r.j.engine.yazim.model);
  assert.equal(r.gonder[0].us, r.gonder[1].us, 'aynı kaynak bloğu');
  r = await kos(G({ instructions: NOT }), { gemini: () => hataY(503) }); assert.equal(r.say.gYaz, 2); assert.equal(r.say.qYaz, 1);
  /* #88: okunamayan JSON (canlı: finish STOP, json 0) artık ikinci Gemini modelini BİR KEZ dener; Groq yedeği ücretsiz 8000 TPM'e sığmadığından
     tek çalışan kurtarma budur. İkisi de bozuksa Groq bir kez; aynı başarısız istek yinelenmez. */
  r = await kos(G({ instructions: NOT }), { gemini: () => gm('{"title":') }); assert.equal(r.say.gYaz, 2, 'okunamayan yanıt ikinci modeli bir kez dener'); assert.equal(r.say.qYaz, 1);
  r = await kos(G({ instructions: NOT }), { gemini: (us, sys, m) => (/lite/.test(m) ? gm('{"title":') : gm(JSON.stringify(YAZAR))) }); assert.equal(r.say.gYaz, 2); assert.equal(r.say.qYaz, 0, 'ikinci model okunur yazdıysa Groq yok'); assert.equal(r.j.engine.yazim.saglayici, 'gemini');
  r = await kos(G({ instructions: NOT }), { gemini: () => gm('```json\n{"title":"x","slides":[{"title":"A","kind":"list","bullets":["satır\nkırık"],"notes":"n",},{"title":"B","kind":"list","bullets":["b"],"notes":"n"}]}\n```') }); assert.equal(r.say.gYaz, 1, 'onarılabilir JSON (çit, ham satır sonu, sondaki virgül) ilk yanıtta okunur'); assert.equal(r.say.qYaz, 0);
  r = await kos(G(), { env: { SUNUM_YAZIM_IKINCI_MODEL: 'yok' }, gemini: () => hataY(503) }); assert.equal(r.say.gYaz, 1);
});
test('S9 (#84-R1 → #85) cümle olan tek madde birleştirilmez ve SAHTE ALINTI olmaz (tek ifade asetatı, sayfa sayısı düşmez); kısa tek madde yine komşuya taşınır', async () => {
  const Y = JSON.parse(JSON.stringify(YAZAR)); Y.slides.push({ title: 'Ana ders', kind: 'list', bullets: ['Teslimat hızı, müşterinin markaya güvenini belirleyen en görünür deneyimdir.'], notes: 'n', src: [1] }, { title: 'Kısa', kind: 'list', bullets: ['Hız önemli'], notes: 'n', src: [1] }, { title: 'Son', kind: 'list', bullets: ['Birinci sonuç maddesi burada.', 'İkinci sonuç maddesi burada.'], notes: 'n', src: [1] });
  const r = await kos(G(), { yazar: Y }); const t = r.j.slides.map((x) => x.title + ':' + x.kind);
  assert.ok(t.includes('Ana ders:list') && !t.some((x) => /:quote$/.test(x)), t.join(' | ')); assert.ok(r.j.engine.kayip.tekMadde >= 1); assert.ok(!t.some((x) => /^Kısa:/.test(x)), t.join(' | ')); assert.equal(r.j.engine.sayi.birlesen, 2, 'Kısa + YAZAR\'ın kısa Backups maddesi');
});
test('S2 Gemini 503 / zaman / bozuk JSON / 429 → tam olarak bir Groq yazımı; kaynak blok kimlikleri ve kullanıcı notu korunur', async () => {
  for (const [ad, y] of [['503', () => hataY(503)], ['bozuk', () => gm('{"title":')], ['kesik', () => gm('{"slides":[', 'MAX_TOKENS')], ['429', () => hataY(429)]]) {
    const r = await kos(G({ instructions: NOT }), { gemini: y });
    assert.equal(r.status, 200, ad + ' ' + JSON.stringify(r.j).slice(0, 160)); assert.equal(r.say.gYaz, /^(503|429|bozuk|kesik)$/.test(ad) ? 2 : 1, ad + ' (yoğunlukta ve #88 okunamayan JSON\'da ikinci Gemini modeli, S8)'); assert.equal(r.say.qYaz, 1, ad + ' tek Groq yedeği');
    assert.equal(r.j.engine.yazim.saglayici, 'groq', ad); assert.equal(r.j.engine.yazim.yedek, true, ad); assert.ok(r.j.engine.yazim.neden, ad);
    const gq0 = r.gonder.find((x) => x.p === 'groq'); assert.ok(gq0.sys.includes('maliyet ve risk') || gq0.us.includes('maliyet ve risk'), ad + ' kullanıcı notu yedekte');
    assert.ok(/\[1\] /.test(gq0.us), ad + ' kaynak bloğu yedekte');
  }
});
test('S2b (#88-T §1) iki Gemini modeli de 503 + ücretsiz Groq 8000 TPM: yedek İŞLEVSEL — kısa istemle tek Groq yazımı, girdi + çıktı ≤ %95 × 8000; kullanıcı notu, kaynak kimlikleri ve doğruluk kuralları korunur', async () => {
  const r = await kos(G({ instructions: NOT }), { gemini: () => hataY(503), env: { SUNUM_GROQ_TPM: '' } });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.say.gYaz, 2, 'iki Gemini modeli'); assert.equal(r.say.qYaz, 1, 'tek Groq yazımı (sonsuz deneme yok)');
  const q = r.gonder.find((x) => x.p === 'groq'), tah = Math.ceil((q.sys.length + q.us.length) / 2.85) + q.cikis;
  assert.ok(tah <= 7600, 'tahmini istek ' + tah); assert.match(q.sys, /COMPACT MODE/); assert.match(q.sys, /Every fact, number, date and name must come from the sources/);
  assert.ok(q.sys.includes('maliyet ve risk') || q.us.includes('maliyet ve risk'), 'kullanıcı notu'); assert.ok(/\[1\] /.test(q.us), 'kaynak kimlikleri');
  assert.equal(r.j.engine.yazim.saglayici, 'groq'); assert.equal(r.j.engine.yazim.kisa, true); assert.ok(r.j.slides.length >= 2);
});
test('S3 SUNUM_YAZIM_SAGLAYICI=groq: Gemini yazımı hiç çağrılmaz (eski yol); anahtar yoksa da Groq', async () => {
  let r = await kos(G(), { env: { SUNUM_YAZIM_SAGLAYICI: 'groq' } }); assert.equal(r.say.gYaz, 0); assert.equal(r.say.qYaz, 1); assert.equal(r.j.engine.yazim.ayar, 'groq');
  r = await kos(G(), { env: { GEMINI_API_KEY: '' } }); assert.equal(r.say.gYaz, 0); assert.equal(r.say.qYaz, 1); assert.equal(r.j.engine.yazim.neden, 'gemini_anahtar_yok');
});
test('S4 SUNUM_YAZIM_YEDEK=kapali + Gemini hatası → 502 write_failed, Groq yazımı yok (denetimsiz yedek yok)', async () => {
  const r = await kos(G(), { env: { SUNUM_YAZIM_YEDEK: 'kapali' }, gemini: () => hataY(500) });
  assert.equal(r.status, 502); assert.equal(r.j.code, 'write_failed'); assert.equal(r.say.qYaz, 0); assert.equal(r.say.gYaz, 2, 'iki Gemini modeli, sonra dur');
});
test('S5 tasarım/rol önerisi yalnız izinli değerlerle geçer; bilinmeyen değer boş kalır', async () => {
  const r = await kos(G()); const sl = r.j.slides.filter((s) => s.title === 'Identity security' || s.title === 'Backups');
  assert.equal(sl.length, 2, JSON.stringify(r.j.slides.map((s) => s.title)));
  assert.equal(sl[0].tasarim, 'icons'); assert.equal(sl[0].rol, 'mechanism'); assert.equal(sl[1].tasarim || '', ''); assert.equal(sl[1].rol || '', '');
});
test('S6 istem: USER DATA satırı yalnız notta rakam varsa; STYLE yalnız profil amacı varsa; DESIGN/ROLE satırları var', async () => {
  let r = await kos(G({ instructions: NOT })); let s = r.gonder[0].sys; assert.ok(!/- USER DATA:/.test(s)); assert.ok(/- DESIGN:/.test(s) || /DESIGN/.test(s)); assert.ok(/ROLE/.test(s));
  r = await kos(G({ instructions: 'Gelir 2023 yılında 120 bin TL oldu.' })); s = r.gonder[0].sys; assert.ok(/- USER DATA:/.test(s));
});
test('S7 mutasyon: yazım sağlayıcısı seçimi kırılırsa (hep groq) S1 yakalar', async () => {
  const m = derle(degis(SRV_K, 'saglayici: sg === "groq" ? "groq" : "gemini"', 'saglayici: "groq"'));
  const r = await kos(G(), { kaynak: m }); assert.equal(r.say.gYaz, 0, 'mutasyon etkisiz'); assert.notEqual(r.j.engine.yazim.saglayici, 'gemini');
});

/* ---------------- T: toplu onarım ---------------- */
const hs = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const srvHash = (() => { const m = SRV_K.match(/const idHash = [^\n]+/); return m ? m[0] : null; })();
const idHashF = srvHash ? new Function(srvHash.replace(/: string/g, '').replace('const idHash =', 'return') )() : null;
const IS = (metin, kod) => ({ kod: kod || 'LONG_BULLETS', neden: 'uzun', baslik: 'Başlık', hedefler: [{ element_id: 'e' + hs(metin) % 1000, hash: idHashF(metin), metin }], baglam: [], parcalar: [] });
const ONR = (is, yeni) => ({ issue_code: is.kod, proposal_type: 'wording_only', targets: [{ element_id: is.hedefler[0].element_id, expected_text_hash: is.hedefler[0].hash, replacement_text: yeni }], evidence: [], preserved_facts: [], added_facts: [], reason: 'kısa', limitations: [] });
test('T1 toplu_onar: tek Gemini çağrısı; geçerli öneri kabul, yeni sayı ekleyen öneri yalnız kendisi düşer', async () => {
  assert.ok(idHashF, 'idHash bulunamadı');
  const a = IS('Bu madde aslında gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.'), b = IS('Ekip süreci haftalık toplantılarla izler.');
  const r = await kos({ action: 'toplu_onar', v: 1, dil: 'tr', isler: [a, b] }, { geminiDiger: (us, sys) => { assert.ok(/repairs/.test(sys)); return gm(JSON.stringify({ repairs: [ONR(a, 'Bu madde gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.'), ONR(b, 'Ekip süreci haftalık 3 toplantıyla izler.')] })); } });
  assert.equal(r.status, 200); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(r.say.gDiger, 1); assert.equal(r.j.saglayici, 'gemini');
  assert.ok(r.j.oneriler[0].oneri); assert.equal(r.j.oneriler[1].hata, 'sayi');
  assert.ok(r.log.some((l) => /"toplu_onar"/.test(l) && !/açıklama cümlesi/.test(l)), 'günlükte metin yok');
});
test('T2 Gemini hatası → Groq bir kez; ikisi de hata → durum hata, yeniden deneme yok; kapı kapalıysa çağrı yok; misafir 403', async () => {
  const a = IS('Bu madde aslında uzun bir cümledir.');
  let gs = 0, qs = 0;
  let r = await kos({ action: 'toplu_onar', v: 1, isler: [a] }, { geminiDiger: () => { gs++; return hataY(503); }, groqDiger: () => { qs++; return gq(JSON.stringify({ repairs: [ONR(a, 'Bu madde uzun bir cümledir.')] })); } });
  assert.equal(r.j.durum, 'tamam'); assert.equal(r.j.saglayici, 'groq'); assert.equal(gs, 1); assert.equal(qs, 1);
  gs = qs = 0; r = await kos({ action: 'toplu_onar', v: 1, isler: [a] }, { geminiDiger: () => { gs++; return hataY(503); }, groqDiger: () => { qs++; return hataY(500); } });
  assert.equal(r.j.durum, 'hata'); assert.equal(gs + qs, 2);
  gs = 0; r = await kos({ action: 'toplu_onar', v: 1, isler: [a] }, { env: { SUNUM_TOPLU_ONARIM: 'kapali' }, geminiDiger: () => { gs++; return hataY(503); } });
  assert.equal(r.j.durum, 'kapali'); assert.equal(gs, 0);
  r = await kos({ action: 'toplu_onar', v: 1, isler: [a] }, { anonim: true }); assert.equal(r.status, 403);
  r = await kos({ action: 'toplu_onar', v: 1, isler: Array.from({ length: 9 }, () => a) }); assert.equal(r.j.durum, 'gecersiz', '≤8 iş');
});

/* ---------------- C: istemci (gerçek Chrome) ---------------- */
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, " +
  "plan: function () { var P = imPlan(deck, qaListe(deck).bulgu, false); return { oto: P.oto.map(function (p) { return p.tur + ':' + p.x.code; }), model: P.model.map(function (p) { return p.x.code; }), elle: P.elle.length }; }, " +
  "toplu: function (cev) { var P = imPlan(deck, qaListe(deck).bulgu, false); return imModel(P, deck, function (n, g) { window.__giden = g; return Promise.resolve(cev(g)); }).then(function (m) { var u = imUygula(P, deck); return { m: m.durum, red: P.model.map(function (x) { return x.red || null; }), yap: u.yapilan, atl: u.atlanan, undo: undoS.length, b: !!u.before, coz: u.cozulmedi }; }); }, " +
  "foto: function (i) { var x = { code: 'AI_IMAGE_IRRELEVANT', slideIndex: i, id: 'f' }; var p = imFoto(deck, x); if (!p) return null; var u = imUygula({ oto: [p], model: [] }, deck); return { yap: u.yapilan, els: deck.slides[i].els.map(function (e) { return e.type; }) }; }, " +
  "durum: function () { return { j: JSON.stringify(deck.slides), undo: undoS.length, tasma: qaListe(deck).bulgu.filter(function (x) { return x.code === 'TEXT_OVERFLOW'; }).length }; }, geri: function () { undo(); }, push: function () { push(); }, " +
  "ritim: function (S) { var n = ritimKur(S); return { n: n, k: S.map(function (x) { return x.k; }) }; }, oto: function () { imOtoBasla(deck); }, rapor: function () { var r = imRapor.get(deck); return r ? r.yapilan : []; }, ac: function () { openAudit(); var g = document.querySelector('[data-im]'); return { im: !!g, adv: !!document.querySelector('details.im-adv'), advAcik: !!document.querySelector('details.im-adv[open]'), hepsi: !!document.querySelector('[data-im-hepsi]'), elle: document.querySelectorAll('[data-im-elle]').length, aile: [].map.call(document.querySelectorAll('[data-im-aile]'), function (x) { return x.getAttribute('data-im-aile'); }) }; } };\n";
const UZUN = 'Bu uzun madde aslında ekibin haftalık planlama toplantılarında hangi işlerin öncelikli olduğunu ve hangi işlerin sonraya kaldığını ayrıntılı biçimde anlatan bir açıklama cümlesidir ve bu yüzden asetatta tek başına çok yer kaplıyor';      /* #92 §8: 18 sözcükten uzun ama RAHAT sığan madde (≤28 sözcük, yazı küçülmemiş) artık bulgu değil; düzenek gerçek paragraf (32 sözcük) taşır: iyi öneri 24 sözcüğe (rahat) indirir, yarım öneri 29'da bırakır (sorun sürer → geri) */
const deste = () => ({ id: 'd84', title: 'Deneme', lang: 'tr', cur: 0, slides: [
  { id: 's0', lay: 'list', notes: '', els: [{ id: 'h0', type: 'h', text: 'Giriş', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u0', type: 'ul', text: Array.from({ length: 9 }, (_, i) => 'Taşan madde ' + (i + 1) + ' biraz uzun bir satır olarak yazıldı').join('\n'), x: 40, y: 120, w: 420, h: 140, size: 28 }] },
  { id: 's1', lay: 'list', notes: '', els: [{ id: 'h1', type: 'h', text: 'Planlama', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u1', type: 'ul', text: UZUN + '\nKısa ikinci madde', x: 40, y: 120, w: 880, h: 360, size: 20 }] },
  { id: 's2', lay: 'list', notes: '', els: [{ id: 'h2', type: 'h', text: 'Ofis', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u2', type: 'ul', text: 'Ofis düzeni', x: 40, y: 120, w: 400, h: 200, size: 20 },
    { id: 'i2', type: 'img', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', x: 500, y: 120, w: 400, h: 300, creditId: 'c2' }, { id: 'c2', type: 't', text: 'Foto: X', x: 500, y: 430, w: 400, h: 20, size: 10 }] }] });
const ac = (src, govde) => { const Z = duzenek({ ink: src.replace(SON, KANCA + SON) });
  return Z.kos('im84.html', 'im84' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; X.yukle(${JSON.stringify(deste())}); await X.hz(); await bekle(500); ${govde}`), ['--virtual-time-budget=60000']).finally(() => Z.temizle()); };
const CEV_IYI = `function (g) { return { durum: 'tamam', saglayici: 'gemini', oneriler: g.isler.map(function (j, i) { var t = j.hedefler[0]; return { i: i, oneri: { issue_code: j.kod, proposal_type: 'wording_only', targets: [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: t.metin.replace(' aslında', '').replace(' ayrıntılı biçimde', '').replace(' ve hangi işlerin sonraya kaldığını', '') }], evidence: [], preserved_facts: [], added_facts: [], reason: 'kısa', limitations: [] } }; }) }; }`;
const CEV_SAYI = CEV_IYI.replace(".replace(' ayrıntılı biçimde', '')", ".replace(' ayrıntılı biçimde', ' 3 kez')");

if (!CHROME) console.log('  ATLANDI  C1–C6 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 plan: taşma → deterministik (boyut), uzun madde → model işi; tümü tek undo adımıyla uygulanır, geri al birebir eski deste', async () => {
    const r = await ac(ink, `var d0 = X.durum(); R.p = X.plan(); R.t = await X.toplu(${CEV_IYI}); R.d1 = X.durum(); X.geri(); R.d2 = X.durum(); R.d0 = d0; R.giden = window.__giden;`);
    const o = r.o || r; assert.ok(o.p, JSON.stringify(r).slice(0, 300));
    assert.ok(o.p.oto.includes('boyut:TEXT_OVERFLOW'), JSON.stringify(o.p)); assert.ok(o.p.model.includes('LONG_BULLETS'), JSON.stringify(o.p));
    assert.equal(o.t.m, 'tamam'); assert.ok(o.t.yap.length >= 2, JSON.stringify(o.t)); assert.equal(o.t.undo, o.d0.undo + 1, 'tek undo adımı');
    assert.equal(o.d1.tasma, 0); assert.ok(!o.d1.j.includes(' aslında '), 'model önerisi uygulandı');
    assert.equal(o.d2.j, o.d0.j, 'geri al birebir'); assert.equal(o.giden.action, 'toplu_onar'); assert.ok(o.giden.isler.length <= 8);
  });
  test('C1b #87 hedefi çözmeyen öneri geri alınır: madde hâlâ 18 sözcükten uzunsa LONG_BULLETS aynı asetatta kalır → iş geri, "çözüldü" sayılmaz', async () => {
    const CEV_YARIM = CEV_IYI.replace(".replace(' ve hangi işlerin sonraya kaldığını', '')", '');
    const r = await ac(ink, `R.t = await X.toplu(${CEV_YARIM}); R.d = X.durum();`); const o = r.o || r;
    assert.ok(o.t.coz >= 1, JSON.stringify(o.t)); assert.ok(o.d.j.includes(' aslında '), 'çözmeyen öneri geri alındı');
  });
  test('C2 model önerisi yeni sayı eklerse istemci denetimi düşürür (sunucu kaçırsa bile); deterministik onarım yine yapılır', async () => {
    const r = await ac(ink, `R.t = await X.toplu(${CEV_SAYI}); R.d = X.durum();`); const o = r.o || r;
    assert.ok(o.t.red.some((x) => x), JSON.stringify(o.t)); assert.ok(!o.d.j.includes(' 3 kez'), 'sayı eklenmedi'); assert.equal(o.d.tasma, 0);
  });
  test('C3 ilgisiz fotoğraf künyesiyle birlikte kalkar; künyesiz/çok fotoğraflı asetatta iş üretilmez', async () => {
    const r = await ac(ink, `R.f = X.foto(2); R.g = X.foto(1);`); const o = r.o || r;
    assert.ok(o.f && o.f.yap.length === 1, JSON.stringify(o)); assert.deepEqual(o.f.els, ['h', 'ul']); assert.equal(o.g, null);
  });
  test('C4 otomatik: dokunulmamış yeni destede uygulanır (rapor tutulur); kullanıcı düzenlediyse hiçbir şey otomatik uygulanmaz', async () => {
    let r = await ac(ink, `X.oto(); await bekle(3000); R.rap = X.rapor(); R.d = X.durum();`); let o = r.o || r;
    assert.ok(o.rap.length >= 1, JSON.stringify(o).slice(0, 200)); assert.equal(o.d.tasma, 0);
    r = await ac(ink, `var j0 = X.durum().j; X.oto(); X.push(); await bekle(3000); R.rap = X.rapor(); R.ayni = X.durum().j === j0;`); o = r.o || r;
    assert.deepEqual(o.rap, []); assert.equal(o.ayni, true);
  });
  test('C5 panel: İyileştirme Merkezi üstte, aile satırları birleşik, teknik ayrıntı katlı; düzeltilemeyen satır açıkça "otomatik düzeltme yok" der', async () => {
    const r = await ac(ink, `R.a = X.ac();`); const o = r.o || r;
    assert.ok(o.a.im && o.a.adv && !o.a.advAcik && o.a.hepsi, JSON.stringify(o.a)); assert.ok(o.a.aile.includes('tasma'), JSON.stringify(o.a.aile));
    assert.equal(new Set(o.a.aile).size, o.a.aile.length, 'aile yinelenmez');
  });
  test('C7 (#84-R1 → #85) kurgu ritmi: üç ardışık listeden içeriği uyan biri kendiliğinden döner; tırnaksız tek cümle ALINTI OLMAZ (sahte alıntı yok); uymayan içerik liste kalır', async () => {
    const L = (t, b) => ({ t, k: 'list', b });
    const S1 = [{ t: 'K', k: 'cover', b: [] }, L('a', ['Birinci madde metni', 'İkinci madde metni', 'Üçüncü madde metni']), L('b', ['“Teslimat hızı, müşterinin markaya güvenini belirleyen en görünür deneyimdir.” — Ayşe Kaya']), L('c', ['Bir', 'İki', 'Üç']), L('d', ['Dört', 'Beş', 'Altı']), { t: 'Son', k: 'end', b: [] }];
    const S3 = [L('a', ['x madde', 'y madde']), L('b', ['Teslimat hızı, müşterinin markaya güvenini belirleyen en görünür deneyimdir.']), L('c', ['q madde', 'r madde'])];
    const S2 = [L('a', ['x madde', 'y madde']), L('b', ['z madde', 'w madde']), L('c', ['q madde', 'r madde'])];
    const r = await ac(ink, `R.a = X.ritim(${JSON.stringify(S1)}); R.b = X.ritim(${JSON.stringify(S2)}); R.c = X.ritim(${JSON.stringify(S3)});`); const o = r.o || r;
    assert.equal(o.a.n, 1, JSON.stringify(o.a)); assert.equal(o.a.k[2], 'quote'); assert.equal(o.b.n, 0); assert.deepEqual(o.b.k, ['list', 'list', 'list']);
    assert.ok(o.c.k.indexOf('quote') < 0, 'tırnaksız tek cümle alıntıya çevrilmez: ' + JSON.stringify(o.c));
  });
  test('C6 mutasyon: tek undo adımı kırılırsa (sığdırma kendi adımını bırakır) C1 yakalar', async () => {
    const m = degis(degis(ink, '    undoS.length = Math.min(undoS.length, n0);\n', ''), ' if (undoS[undoS.length - 1] === r.before) undoS.pop();', '');
    const r = await ac(m, `var d0 = X.durum(); R.t = await X.toplu(${CEV_IYI}); R.d0 = d0;`); const o = r.o || r;
    assert.notEqual(o.t.undo, o.d0.undo + 1, 'mutasyon etkisiz');
  });
}
summary();
