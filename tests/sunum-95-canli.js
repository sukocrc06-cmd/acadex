/* ==========================================================================
   ACADEX — #95-LIVE CANLI ÜRETİM KURTARMA (tests/sunum-95-canli.js)

   NEDEN VAR (08.12.2026, canlı Rönesans + güneş):
   - yazım Groq'a düşünce not görevi Gemini uç noktasına "openai/gpt-oss-120b" model adıyla gitti (http_404, beş üretimde),
   - istemci bağlantıyı bırakmış koşular sunucuda yazım + not + anlam çağrılarıyla sürdü,
   - anlam denetimi 503 verdiği hâlde deste doğrulanmış gibi teslim edildi; denetimin "desteklenmiyor" dediği maddeler yalnız işaretlendi,
   - yanlış atıflı satır ([2, 4, 5, 6]) PDF/PPTX'e aynen girdi, kaynakça başlığında <sup> ve emoji vardı,
   - istemci zaman aşımı yalnız söze bağlıydı: fetch açık kalıyordu.
   A: gerçek Deno.serve + Gemini/Groq/Tavily taklidi (taklit model yalnız entegrasyon kanıtıdır, gerçek sağlayıcı kalitesini kanıtlamaz)
   M: mutasyon (düzeltme geri alınınca ilgili test düşmeli)
   C: gerçek Chrome (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-95-canli.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };

/* ---- sentetik Rönesans kaynakları ---- */
const KAYNAK = [
  { url: 'https://www.worldhistory.org/trans/tr/1-10/ronesans/', title: 'Rönesans<sup>[1]</sup> — Dünya Tarihi ⭐', content: 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelir.',
    raw_content: 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelir ve yeniden doğuş anlamına gelir. Rönesans 14. yüzyılda İtalya’da başlayıp 16. yüzyıla kadar Avrupa’ya yayılan kültürel canlanmadır. ' +
      'Floransa’da Medici ailesi sanatçıları destekledi. Ressamlar doğrusal perspektifi resimde sistemli biçimde kullandı.', score: 0.9, published_date: '2024-03-01' },
  { url: 'https://www.britannica.com/biography/Jan-van-Eyck', title: 'Jan van Eyck &amp; Flaman resmi', content: 'Jan van Eyck yağlı boya tekniğini geliştiren Flaman ressamdır.',
    raw_content: 'Kuzey Rönesans sanatının öncülerinden Jan van Eyck yağlı boya tekniğini geliştiren Flaman ressamdır. Gent Sunağı 1432 yılında tamamlandı. Flaman ustalar ayrıntılı ışık ve doku işçiliğiyle tanındı. Rönesans sanatının gelişimi kuzeyde bu atölyelerle hız kazandı.', score: 0.8, published_date: '2023-05-10' },
  { url: 'https://www.metmuseum.org/toah/hd/renaissance', title: 'Rönesans sanatının gelişimi', content: 'Rönesans sanatının gelişimi erken, yüksek ve geç dönem diye üçe ayrılır.',
    raw_content: 'Rönesans sanatının gelişimi erken, yüksek ve geç dönem diye üçe ayrılır. Erken Rönesans Floransa atölyelerinde biçimlendi. Yüksek Rönesans Roma’da Papalık himayesiyle zirveye ulaştı. Geç dönemde Maniyerizm ortaya çıktı.', score: 0.85, published_date: '2022-01-15' }];
const ARAMA = { queries: ['Rönesans sanatı dönemleri', 'Flaman Rönesansı'], en: 'Renaissance art periods' };
const MUTLAK = 'Rönesans sanatı Orta Çağ sanatını tamamen ortadan kaldırdı [1]', SAYI = 'Rönesans ressamları perspektifi ilk kez 1250 yılında kullandı [1]';
const YAZAR = { title: 'Rönesans Sanatı', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Rönesansın kökeni', kind: 'list', bullets: ['Rönesans terimi İtalyanca rinascimento sözcüğünden gelir [1]', 'Floransa’da Medici ailesi sanatçıları destekledi [1]', SAYI, MUTLAK], notes: 'Kısa not.', src: [1] },
  { title: 'Flaman resmi', kind: 'list', bullets: ['Jan van Eyck yağlı boya tekniğini geliştirdi [2]', 'Gent Sunağı 1432 yılında tamamlandı [2]'], notes: 'Kısa not.', src: [2] },
  { title: 'Perspektif', kind: 'list', bullets: ['Ressamlar doğrusal perspektifi resimde sistemli biçimde kullandı [1]', 'Flaman ustalar ayrıntılı ışık ve doku işçiliğiyle tanındı [2]'], notes: 'Kısa not.', src: [1, 2] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
/* anlam denetimi taklidi: mutlak madde desteklenmiyor, sayılı (1250) madde desteklenmiyor, ötekiler ok */
const anlamYanit = (us) => { let P = []; try { P = JSON.parse(us); } catch { P = []; }
  return JSON.stringify({ r: P.map((p) => ({ k: p.k, v: /tamamen ortadan kaldırdı|1250/.test(p.claim) ? 'unsupported' : 'ok', fix: '', why: 'kaynakta bu anlamda yok' })) }); };

const kos = async (govde, o) => {
  o = o || {}; const iz = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const ac = new AbortController();
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { iz.push({ p: 'tavily' }); return { ok: true, status: 200, json: async () => ({ results: o.kaynaklar || KAYNAK }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      const model = (url.match(/models\/([^:]+):/) || [])[1] || '?', gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /presenter notes/i.test(sys) ? 'not' : /web research/i.test(sys) ? 'arama' : 'diger';
      iz.push({ p: 'gemini', model, gorev, iptal: ac.signal.aborted });
      if (gorev === 'yazim') { if (o.iptalYazimda) ac.abort(); if (o.gemYazim) return o.gemYazim(model); return gm(JSON.stringify(YAZAR)); }
      if (gorev === 'arama') return gm(JSON.stringify(ARAMA));
      if (gorev === 'anlam') return o.anlam503 ? hataY(503) : gm(o.anlamYaniti ? o.anlamYaniti(us) : anlamYanit(us));
      if (gorev === 'not') { if (o.ilkNot503 && !o._not503) { o._not503 = 1; return hataY(503); } return gm(JSON.stringify({ r: [] })); }      /* MASTER V3 FIX-02: ilk not çağrısı geçici hata → ikinci deneme yazım modeliyle */
      return hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    const gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /presenter notes/i.test(sys) ? 'not' : /web research/i.test(sys) ? 'arama' : 'diger';
    iz.push({ p: 'groq', model: g.model, gorev, iptal: ac.signal.aborted });
    if (gorev === 'arama') return gq(JSON.stringify(ARAMA));
    if (gorev === 'yazim') return o.groqYazim ? o.groqYazim() : gq(JSON.stringify(YAZAR));
    if (gorev === 'anlam') return o.anlam503 ? hataY(503) : gq(o.anlamYaniti ? o.anlamYaniti(us) : anlamYanit(us));
    if (gorev === 'not') return gq(JSON.stringify({ r: [] }));
    return gq('{}');
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = console.error = console.warn = (...x) => log.push(x.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', topic: 'Rönesans sanatının gelişimi', slideCount: 6, contentCount: 3, tone: 'academic', language: 'tr', meaningCheck: true, expandNotes: true }, govde || {})) }));
    return { status: x.status, j: await x.json().catch(() => null), iz, log }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const maddeler = (j) => (j && j.slides || []).flatMap((s) => s.bullets || []);
const gemYanlis = (iz) => iz.filter((x) => x.p === 'gemini' && !/^gemini-[\w.-]+$/.test(x.model));

/* =============================== A · sunucu =============================== */
test('A1 senaryo A (Gemini sağlam): anlam denetimi tamam ama açıkta kalan iki iddia korunur ve P1 yayın kapısı kurulur; desteklenenler kalır', async () => {
  const r = await kos(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const M = maddeler(r.j), k = r.j.engine.kapi;
  assert.ok(k && k.denetim === 'sorunlu', 'tamamlanan kontrolde açık iddia teslimi bloke eder: ' + JSON.stringify(k));
  assert.ok(M.some((b) => /tamamen ortadan kaldırdı/.test(b)), 'denetçi yargısı kullanıcı metnini silmez');
  assert.ok(M.some((b) => /1250/.test(b)), 'kanıt yokluğu içerik yokluğu olarak kabul edilmez');
  assert.equal(k.cikan, 0, 'sunucu içerik silmedi'); assert.ok(k.liste.length === 0);
  assert.ok(M.some((b) => /rinascimento/.test(b)) && M.some((b) => /Medici/.test(b)) && M.some((b) => /Gent Sunağı 1432/.test(b)), 'desteklenen maddeler kaldı: ' + JSON.stringify(M));
  assert.ok(r.j.slides.some((s) => (s.warn || []).length > 0), 'açık bulgular işaretli kalır');
  assert.ok(r.log.some((l) => /"ev":"teslim_kapisi"/.test(l)) && !r.log.some((l) => /teslim_kapisi.*(rinascimento|Medici|tamamen)/.test(l)), 'günlükte yalnız sayı');
  assert.equal(gemYanlis(r.iz).length, 0);
  const s1 = r.j.sources.find((s) => /worldhistory/.test(s.url)), s2 = r.j.sources.find((s) => /britannica/.test(s.url));
  assert.ok(s1 && !/<|⭐/.test(s1.title + s1.apa) && /^Rönesans — Dünya Tarihi$/.test(s1.title), 'başlık temiz: ' + JSON.stringify(r.j.sources.map((s) => [s.url, s.title])));
  assert.ok(s2 && /Jan van Eyck & Flaman resmi/.test(s2.apa), 'karakter varlığı çözüldü, sözcük eklenmedi: ' + (s2 && s2.apa));
});

let B = null;
test('A2 senaryo B (Flash-Lite 503 + Flash zaman aşımı + Groq yazım): Gemini uç noktasına gemini-* dışında hiçbir model gitmez; not ve anlam gemini-* ile ya da Groq ile', async () => {
  const r = await kos({}, { gemYazim: (m) => (/lite/.test(m) ? hataY(503) : (() => { const e = new Error('zaman'); e.name = 'AbortError'; throw e; })()) });
  B = r; assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  assert.ok(r.iz.some((x) => x.p === 'groq' && x.gorev === 'yazim'), 'yazım Groq\'a düştü');
  assert.deepEqual(gemYanlis(r.iz), [], 'Gemini uç noktasına yanlış model: ' + JSON.stringify(gemYanlis(r.iz)));
  const not = r.iz.filter((x) => x.gorev === 'not'); assert.ok(not.length >= 1, 'not görevi çalıştı: ' + JSON.stringify(r.iz));
  assert.ok(!r.log.some((l) => /http_404/.test(l)), '404 yok');
  assert.ok(r.j.engine.kapi && r.j.engine.kapi.denetim === 'sorunlu', 'Groq yazımında da aynı yayın kapısı: ' + JSON.stringify(r.j.engine.kapi));
  assert.ok(maddeler(r.j).some((b) => /tamamen ortadan kaldırdı/.test(b)) && maddeler(r.j).some((b) => /1250/.test(b)), 'Groq yolunda da içerik silinmez');
});

test('A1b kaynakta tam destekli Güneş ölçüsü modelce reddedilse bile silinmez; açık destek durumu yayın kapısını kapatır', async () => {
  const claim = 'A 2.1 m² photovoltaic module has a rated output of 675 Wp [1].';
  const source = { url: 'https://example.org/panel', title: 'Module specification', content: 'A 2.1 m² photovoltaic module has a rated output of 675 Wp.', raw_content: 'A 2.1 m² photovoltaic module has a rated output of 675 Wp.', score: 0.99, published_date: '2025-01-01' };
  const source2 = { url: 'https://example.org/pv-guide', title: 'Photovoltaic module guide', content: 'Photovoltaic modules convert sunlight into direct current.', raw_content: 'Photovoltaic modules convert sunlight into direct current.', score: 0.8, published_date: '2024-01-01' };
  const author = { title: 'Solar module', slides: [
    { title: 'Module dimensions and rating', kind: 'list', bullets: [claim], notes: '', src: [1] },
    { title: 'How the rating is specified', kind: 'list', bullets: ['The nameplate states the module area and rated output.'], notes: '', src: [1] },
    { title: 'Interpreting the specification', kind: 'list', bullets: ['Rated output describes the module specification, not annual energy production.'], notes: '', src: [1] }
  ] };
  const reject = (us) => { const P = JSON.parse(us); return JSON.stringify({ r: P.map((p) => ({ k: p.k, v: 'unsupported', fix: '', why: 'model rejection' })) }); };
  const r = await kos({}, { kaynaklar: [source, source2], gemYazim: () => gm(JSON.stringify(author)), anlamYaniti: reject });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.ok(maddeler(r.j).some((x) => /2[.,]1 m²/.test(x) && x.includes('675 Wp')), 'doğru içerik silinmedi: ' + JSON.stringify(maddeler(r.j)));
  assert.equal(r.j.engine.kapi.cikan, 0);
  assert.equal(r.j.engine.kapi.denetim, 'sorunlu');
  assert.ok(r.j.slides.some((s) => (s.warn || []).length), 'ret uyarısı korunuyor');
});

test('A3 anlam denetimi 503 (iki sağlayıcı): kapı "yapilamadi"; hiçbir madde körlemesine silinmez (sayılı/kaynaksız dahil: denetim koşmadı); deste doğrulanmamış diye işaretlenir (istemci C1)', async () => {
  const r = await kos({}, { anlam503: true }); assert.equal(r.status, 200);
  const k = r.j.engine.kapi, M = maddeler(r.j);
  assert.equal(k.denetim, 'yapilamadi', JSON.stringify(k));
  assert.ok(M.some((b) => /tamamen ortadan kaldırdı/.test(b)), 'sağlayıcı arızası kanıt yokluğu değildir: sayısız madde kalır (istemci doğrulanmamış der)');
  assert.ok(M.some((b) => /1250/.test(b)) && k.cikan === 0, 'denetim koşmadıysa sayı kuralı da silmez (#93 §K7 / C-A08: kanıtsız sayı onayla çıkar): ' + JSON.stringify(k));
  const s1 = r.j.slides.find((s) => s.title === 'Rönesansın kökeni'), i = s1.bullets.findIndex((b) => /1250/.test(b)); assert.ok(s1.warn.includes(i), 'sayı uyarılı kalır');
});

test('A4 senaryo C (iki sağlayıcı da yazamıyor): denetimli hata, deste yok, asılı kalmaz', async () => {
  const t0 = Date.now(); const r = await kos({}, { gemYazim: () => hataY(503), groqYazim: () => hataY(503) });
  assert.ok(r.status >= 400 && r.j && !r.j.slides, 'denetimli hata: ' + r.status + ' ' + JSON.stringify(r.j).slice(0, 200));
  assert.ok(Date.now() - t0 < 20000, 'hızlı biter');
  assert.deepEqual(gemYanlis(r.iz), []);
});

test('A5 istemci bağlantıyı kapattı (yazım sırasında): sonrasında yeni sağlayıcı çağrısı (not/anlam) başlamaz, günlükte istemci_iptal', async () => {
  const r = await kos({}, { iptalYazimda: true });
  const sonra = r.iz.filter((x) => x.iptal && x.gorev !== 'yazim');
  assert.deepEqual(sonra, [], 'iptalden sonra çağrı: ' + JSON.stringify(sonra));
  assert.ok(r.log.some((l) => /istemci_iptal/.test(l)), 'iptal günlüğe yazıldı');
});

test('A6 gmCagir bekçisi: gemini-* olmayan model adıyla istek hiç atılmaz (durum "model", yeniden deneme yok)', async () => {
  const js = SRV.match(/async function gmCagir[\s\S]*?\n}\n/)[0]; let n = 0;
  const g = new Function('PLAN_UC', 'aiDurum', 'PLAN_GERI_MS', 'kisaDusun', js + '; return gmCagir;')('https://generativelanguage.googleapis.com/v1/models', {}, 0, () => null);
  const r = await g({ fetch: async () => { n++; return hataY(404); }, simdi: Date.now, env: () => '' }, 'k', { model: 'openai/gpt-oss-120b', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 });
  assert.equal(n, 0); assert.equal(r.durum, 'model'); assert.equal(r.hata, 'model_saglayici');
});

/* FINAL-LIVE A4 (16.12.2026): çelişki YALNIZ deterministik kip denetiminden geliyorsa (denetçi "ok" dedi) bağlam belirsizdir: madde silinmez ve notta aynı cümle
   silinmez; uyarılı kalır ve kapının sorun listesinde "celiskili" görünür (gerçek çelişki gizlenmez, otomatik silme gerekçesi de olmaz). */
const arr0 = (x) => (Array.isArray(x) ? x : []), KIP_M = 'Floransa’da dini olmayan konuların resmedilmesi yasaktı [1]', KIP_KAY = KAYNAK.map((k) => Object.assign({}, k, { raw_content: k.raw_content + ' Floransa’da dini olmayan konuların resmedilmesine izin verildi.' }));      /* kaynak sırası sunucuda yeniden dizilir: cümle her kaynakta */
const kipKos = (kaynak) => kos({}, { kaynaklar: KIP_KAY, kaynak, anlamYaniti: (us) => { let P = []; try { P = JSON.parse(us); } catch { P = []; } return JSON.stringify({ r: P.map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) }); },
  gemYazim: () => gm(JSON.stringify(Object.assign({}, YAZAR, { slides: [Object.assign({}, YAZAR.slides[0], { bullets: ['Rönesans terimi İtalyanca rinascimento sözcüğünden gelir [1]', KIP_M], notes: 'Floransa’da dini olmayan konuların resmedilmesi yasaktı. Medici ailesi sanatçıları destekledi.' })].concat(YAZAR.slides.slice(1)) }))) });
test('A7 FINAL-LIVE A4: denetçi "ok" + deterministik kip çelişkisi → madde ve aynı not cümlesi SİLİNMEZ; madde uyarılı, kapı sorunlu, sorun listesinde "celiskili"; mutasyon: koruma kaldırılırsa not cümlesi silinir', async () => {
  const r = await kipKos(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const s = r.j.slides.find((x) => (x.bullets || []).some((b) => /resmedilmesi yasaktı/.test(b))); assert.ok(s, 'madde kaldı: ' + JSON.stringify(maddeler(r.j)));
  const bi = s.bullets.findIndex((b) => /resmedilmesi yasaktı/.test(b)); assert.ok((s.warn || []).includes(bi), 'uyarılı: ' + JSON.stringify(s.warn));
  assert.match(String(s.notes || ''), /resmedilmesi yasaktı/, 'not cümlesi korunur');
  const k = r.j.engine.kapi; assert.equal(k.denetim, 'sorunlu', JSON.stringify(k)); assert.ok(k.karar && k.karar.celiskili >= 1, 'çelişki sayıldı: ' + JSON.stringify(k.karar)); assert.ok(arr0(k.sorun).some((z) => z.karar === 'celiskili' && /resmedilmesi yasaktı/.test(z.metin)), 'sorun listesi: ' + JSON.stringify(k.sorun));
  const M = await kipKos(derle(degis(SRV_K, ' && !(c as any).kipOk && typeof genisBaglam !== "undefined"', ' && typeof genisBaglam !== "undefined"')));
  const s2 = M.j.slides.find((x) => (x.bullets || []).some((b) => /resmedilmesi yasaktı/.test(b))); assert.ok(s2 && !/resmedilmesi yasaktı/.test(String(s2.notes || '')), 'mutasyon: not cümlesi silinir (eski davranış)');
});

/* FINAL-LIVE A2 (gerçek finans2 anlam yanıtı 47: "8% … ignored" → "6% … included"): denetçinin düzeltmesi yeni rakam ya da dışarıda bırakma ↔ dahil etme kutbu getiriyorsa uygulanmaz; madde uyarılı kalır */
const FIX_M = 'İskonto oranı %8 alındı ve vergiler yok sayıldı [1]';
const fixKos = (kaynak) => kos({}, { kaynak, anlamYaniti: (us) => { let P = []; try { P = JSON.parse(us); } catch { P = []; } return JSON.stringify({ r: P.map((p) => (/İskonto oranı/.test(p.claim) ? { k: p.k, v: 'mislabel', fix: 'İskonto oranı %6 alındı ve vergiler dahil edildi.', why: 'kaynakta %6' } : { k: p.k, v: 'ok', fix: '', why: '' })) }); },
  gemYazim: () => gm(JSON.stringify(Object.assign({}, YAZAR, { slides: [Object.assign({}, YAZAR.slides[0], { bullets: ['Rönesans terimi İtalyanca rinascimento sözcüğünden gelir [1]', FIX_M] })].concat(YAZAR.slides.slice(1)) }))) });
test('A8 FINAL-LIVE A2: kullanıcı vakasını kaynak örneğiyle değiştiren denetçi düzeltmesi (tek haneli oran + kutup) uygulanmaz, madde özgün ve uyarılı kalır; mutasyon: bekçi kapatılırsa madde yanlış metne döner', async () => {
  const r = await fixKos(); const M = maddeler(r.j); assert.ok(M.some((b) => /%8 alındı ve vergiler yok sayıldı/.test(b)), JSON.stringify(M)); assert.ok(!M.some((b) => /%6|dahil edildi/.test(b)));
  const s = r.j.slides.find((x) => (x.bullets || []).some((b) => /İskonto/.test(b))); assert.ok((s.warn || []).includes(s.bullets.findIndex((b) => /İskonto/.test(b))), 'uyarılı');
  const X = await fixKos(derle(degis(SRV_K, 'const E = new Set(R(eski)); if (R(fix).some((x) => !E.has(x))) return false; return FIX_HARIC.test(eski) === FIX_HARIC.test(fix); };', 'return true; };')));
  assert.ok(maddeler(X.j).some((b) => /%6 alındı ve vergiler dahil edildi/.test(b)), 'mutasyon: canlıdaki kusur geri gelir');
});

/* =============================== M · mutasyon =============================== */
test('M1 RC1 geri alınırsa (çağrı yeri + yardim + gmCagir bekçisi) A2 senaryosunda Gemini uç noktasına gpt-oss gider — test bunu yakalar', async () => {
  let K = degis(SRV_K, 'genisBaglam ? "gemini" : "groq", yzIz.saglayici === "gemini" ? yzIz.model || "" : "")', 'genisBaglam ? "gemini" : "groq", yzIz.model || "")');
  K = degis(K, 'const gmm = /^gemini-/.test(gmModel) ? gmModel : aiModel(', 'const gmm = gmModel || aiModel(');
  K = degis(K, 'if (!/^gemini-[\\w.-]+$/.test(String(m.model || ""))) { s.durum = "model"; s.hata = "model_saglayici"; return s; }', '');
  /* MASTER V3 FIX-02: not/anlam önce plan modeline (lite) gider; yazım modeli (burada Groq yazdığı için gpt-oss) yalnız geçici hatadan sonraki ikinci denemede kullanılır.
     RC1 korumaları kaldırılınca yanlış model o denemede Gemini'ye gider: ilk not çağrısı 503 verdirilir. */
  const r = await kos({}, { kaynak: derle(K), ilkNot503: 1, gemYazim: (m) => (/lite/.test(m) ? hataY(503) : hataY(503)) });
  assert.ok(gemYanlis(r.iz).some((x) => /gpt-oss/.test(x.model)), 'mutasyon yakalandı: ' + JSON.stringify(r.iz.filter((x) => x.p === 'gemini')));
  const r0 = await kos({}, { ilkNot503: 1, gemYazim: (m) => (/lite/.test(m) ? hataY(503) : hataY(503)) });
  assert.deepEqual(gemYanlis(r0.iz), [], 'asıl kodda aynı senaryoda Gemini uç noktasına yalnız gemini-*');
  assert.ok(r0.iz.filter((x) => x.p === 'gemini' && x.gorev === 'not').length === 2, 'not: plan modeli 503 → TEK yeniden deneme: ' + JSON.stringify(r0.iz.filter((x) => x.gorev === 'not')));
});

test('M2 açık kanıt durumu kapısı kaldırılırsa çıktı sorunlu görünmez — A1 bunu yakalar', async () => {
  let K = degis(SRV_K, '    if ((meaning as any).tamam && meaning.checked >= claims.length && meaning.unresolved > 0) kapi.denetim = "sorunlu";\n', '    if (false) {}\n');
  K = degis(K, 'destek: meaning.unresolved,', 'destek: 0,');
  const r = await kos({}, { kaynak: derle(K) });
  assert.notEqual(r.j.engine.kapi.denetim, 'sorunlu', 'mutasyon kapı durumunu düşürdü');
  assert.equal(r.j.engine.kapi.destek, 0, 'mutasyon kapı kanıt sayacını düşürdü');
});

test('M3 istemci iptali kalan()\'a bağlı değilse iptalden sonra çağrı sürer — A5 bunu yakalar', async () => {
  const K = degis(SRV_K, 'if (req.signal?.aborted) {', 'if (false) {');
  const r = await kos({}, { kaynak: derle(K), iptalYazimda: true });
  assert.ok(r.iz.some((x) => x.iptal && x.gorev !== 'yazim'), 'mutasyonda iptalden sonra çağrı var');
});

/* =============================== C · Chrome =============================== */
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const UL = (id, t) => ({ id: id + 'u', type: 'ul', text: t, x: 70, y: 150, w: 820, h: 300, size: 22 });
/* sid/pid kanonik biçimde (#49: sid = w + kyHash(adres), pid = p + kyHash(sid|metin); kkKullan pid'i yeniden sınar) */
const kyH = new Function(read('js/acadex-ink.js').match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const SID = (url) => 'w' + kyH(url);
const KY = (n, sid0, url, metin, sid = SID(url)) => ({ sid, n, kid: n, tur: 'web', url, baslik: 'K' + n, site: 'k' + n + '.org', tarih: '2024', erisim: '2026', apa: 'APA ' + n, ref: null, kalite: { guvenilir: null }, parca: [{ pid: 'p' + kyH(sid + '|' + metin), metin, yer: null, tur: 'pasaj' }] });
const RON = 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelerek 14. ve 16. yüzyıllar arasındaki kültürel canlanmayı tanımlar. [2, 4, 5, 6]';
const deste = (dest4, kapi) => ({ id: 'd-canli', title: 'Rönesans', lang: 'tr', cur: 0, slides: [
  { id: 'k', lay: 'cover', notes: '', els: [H('k', 'Rönesans')] },
  { id: 'a1', lay: 'list', notes: 'Bu asetat Rönesansın adını ve dönemini anlatır.', src: ['https://k2.org/eyck', 'https://k4.org/ronesans', 'https://k5.org/kasik', 'https://k6.org/floransa'].map(SID), els: [H('a1', 'Rönesansın kökeni'), UL('a1', RON + '\nFloransa’da Medici ailesi sanatçıları destekledi. [4]')] },
  { id: 'kc', lay: 'refs', notes: '', els: [H('kc', 'Kaynakça'), UL('kc', '[2] APA 2\n[4] APA 4\n[5] APA 5\n[6] APA 6')] },
  { id: 'son', lay: 'end', notes: '', els: [H('son', 'Teşekkürler')] }],
  kaynaklar: [KY(2, 'w2', 'https://k2.org/eyck', 'Jan van Eyck yağlı boya tekniğini geliştiren Flaman ressamdır ve Gent Sunağı onun eseridir.'),
    KY(4, 'w4', 'https://k4.org/ronesans', dest4),
    KY(5, 'w5', 'https://k5.org/kasik', 'Gümüş kaşık koleksiyonları müzelerde sergilenir ve cilalı yüzeyleriyle dikkat çeker.'),
    KY(6, 'w6', 'https://k6.org/floransa', 'Floransa’da Medici ailesi sanatçıları destekledi ve kentin 14. yüzyıldan 16. yüzyıla süren kültürel canlanması bu himayeyle güçlendi.')],
  yol: Object.assign({ k: 'research', tam: 1, istek: 4, uret: ['k', 'a1', 'kc', 'son'] }, kapi ? { kapi } : {}) });

if (!CHROME) console.log('  ATLANDI  C1–C3 (gerçek Chrome yok). Bu testler GEÇTİ sayılmadı.');
else {
  const kosC = async (govde) => {
    const Z = duzenek({ ink: read('js/acadex-ink.js').replace(SON, KANCA + SON) });
    const r = await Z.kos('canli.html', 'cn' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, 'var X = window.__X; await sakin();\n' + govde), ['--virtual-time-budget=60000']).finally(() => Z.temizle());
    assert.ok(!r.hata, r.hata); return r.o;
  };
  test('C1 teslim kapısı istemcide: eksik kontrol ve çözülmemiş destek ayrı P1 bulgusudur; ikisi de yayına hazır sayılmaz', async () => {
    const o = await kosC(`var o = {}; [null, 'tamam', 'yapilamadi', 'kismi', 'atlandi', 'sorunlu'].forEach(function (dn) {
        X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(deste('Rönesans 14. yüzyılda İtalya’da başlayıp 16. yüzyıla kadar süren kültürel canlanmadır; terim İtalyanca rinascimento sözcüğünden gelir.')))}) + '); 1');
        if (dn) X.ic('deck.yol.kapi = { denetim: "' + dn + '", iddia: 20, denetlenen: 9, destek: ' + (dn === 'kismi' ? 1 : 0) + ', cikan: 0, notCikan: 0, bos: 0 }; 1');
        o[dn || 'yok'] = { kod: X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })'), yayin: X.ic('(function () { var k = yayinKarar(deck, qaListe(deck), { pass: true, score: 90 }); return k && (k.durum || k.karar || k); })()') }; });
      R.o = o;`);
    ['yapilamadi', 'kismi', 'atlandi'].forEach((dn) => { assert.ok(o[dn].kod.includes('EVIDENCE_CHECK_INCOMPLETE'), dn + ': ' + JSON.stringify(o[dn])); assert.ok(!/^ready/.test(String(o[dn].yayin)), dn + ' yayın: ' + JSON.stringify(o[dn].yayin)); });
    assert.ok(o.sorunlu.kod.includes('EVIDENCE_SUPPORT_UNCONFIRMED') && !/^ready/.test(String(o.sorunlu.yayin)), 'tam denetimde açık iddia ayrı P1: ' + JSON.stringify(o.sorunlu));
    assert.ok(o.kismi.kod.includes('EVIDENCE_SUPPORT_UNCONFIRMED'), 'kısmi kontrolde doğrulanmayan bulunan iddia ayrıca P1 kalır: ' + JSON.stringify(o.kismi));
    ['yok', 'tamam'].forEach((dn) => assert.ok(!o[dn].kod.includes('EVIDENCE_CHECK_INCOMPLETE'), dn));
  });
  /* C2: otomatik satır silme DENENDİ ve GERİ ALINDI. CITATION_MISMATCH tanımı gereği sayı başka bir ilgili kaynakta geçer (ykAtifFazla); onKaynakDestek'in
     "destek yok" demesi kanıt yokluğu değil (91-motor güneş fixture'ında [3]/[4] "2,1 m² … 675 Wp"yi birebir veriyordu, satır yine de silindi).
     Sözleşme: tam destek → atıf onaysız taşınır; kısmi → onaylı öneri; yoksa P1 bulgu + yayın "inceleme gerekli" (doğrulanmış gibi sunulmaz, silinmez). */
  test('C2 Rönesans [2, 4, 5, 6]: tam destekte iddia kalır ve atıf yalnız destekleyen kaynaklara taşınır; destek bulunamazsa satır silinmez, bulgu P1 kalır ve yayın kapısı "hazır" demez', async () => {
    const run = (dest4) => kosC(`X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(deste(dest4)))}) + '); renderAll(); 1');
      var o = {}; o.q0 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code + "@" + (x.slideIndex + 1); })');
      X.ic('imBas = { d: deck, n: undoS.length, top: undoS[undoS.length - 1] }; 1');
      o.ok = X.ic('imKanitSonraIc(deck)');
      o.txt = X.ic('deck.slides[1].els[1].text'); o.q1 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })');
      o.yayin = X.ic('(function () { var k = yayinKarar(deck, qaListe(deck), { pass: true, score: 90 }); return k && (k.durum || k.karar || k); })()');
      o.pdf = X.ic('deck.slides.map(slideHTML).join(" ")').replace(/<[^>]+>/g, ' ');
      var n = X.ic('undoS.length'); X.ic('undo(); 1'); o.geri = X.ic('deck.slides[1].els[1].text'); o.n = n; R.o = o;`);
    const d4 = 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelerek 14. ve 16. yüzyıllar arasındaki kültürel canlanmayı tanımlar.';
    const a = await run(d4);      /* [4] satırı tam destekliyor → atıf yalnız [4]'e (onaysız atifduz), iddia kalır */
    assert.ok(a.q0.includes('CITATION_MISMATCH@2'), 'canlı bulgu yeniden üretildi: ' + JSON.stringify(a.q0));
    const s0 = a.txt.split('\n')[0]; assert.ok(/rinascimento/.test(s0) && /\[4(, 6)?\]\s*$/.test(s0) && !/\[2|, 5|\[5/.test(s0), 'iddia kaldı, atıf yalnız destekleyen kaynaklarda: ' + a.txt);
    assert.ok(!a.q1.includes('CITATION_MISMATCH'), 'bulgu çözüldü: ' + JSON.stringify(a.q1));
    /* kısmi destek ([4] yalnız "gelir" diyor, "tanımlar" yok): satır kalır, bulgu P1 kalır, yayın kapısı hazır değil (silinmez, doğrulanmış gibi de sunulmaz) */
    const c = await run('Rönesans terimi İtalyanca rinascimento sözcüğünden gelir ve 14. ve 16. yüzyıllar arasındaki kültürel canlanmayı tanımlar.');
    assert.ok(/rinascimento/.test(c.txt) && c.q1.includes('CITATION_MISMATCH') && !/^ready/.test(String(c.yayin)), 'kısmi destekte satır kalır, bulgu sürer, hazır değil: ' + JSON.stringify(c));
    const b = await run('Barok mimarisi 17. yüzyılda Roma’da gelişti ve kubbeli kiliselerle tanındı.');
    assert.ok(/rinascimento/.test(b.txt) && b.q1.includes('CITATION_MISMATCH') && !/^ready/.test(String(b.yayin)), 'destek yok: satır silinmez, P1 kalır, hazır değil: ' + JSON.stringify(b));
  });
  test('C3 istemci yaşam döngüsü: fn zaman aşımında altta yatan isteği iptal eder (signal), dış iptal (yeni üretim/pencere) isteği "iptal" diye bitirir', async () => {
    const o = await kosC(`var o = {}, sinyaller = [];
      window.supabaseClient.functions.invoke = function (name, opt) { sinyaller.push(opt.signal); return new Promise(function (res, rej) { opt.signal.addEventListener('abort', function () { rej(new Error('AbortError')); }); }); };
      try { await X.ic('fn("sunum-research", { action: "research" }, 300)'); } catch (e) { o.e1 = String(e.message); } o.a1 = sinyaller[0] && sinyaller[0].aborted;
      var ac = new AbortController(); var p = X.ic('fn')('sunum-research', { action: 'research' }, 60000, ac); setTimeout(function () { ac.abort(); }, 50);
      try { await p; } catch (e) { o.e2 = String(e.message); } o.a2 = sinyaller[1] && sinyaller[1].aborted;
      X.ic('window.__ac = new AbortController(); arIptal = window.__ac; plot.showModal(); plot.close(); plot.dispatchEvent(new Event("close")); 1'); await bekle(100); o.kapat = X.ic('window.__ac.signal.aborted && arIptal === null');      /* sanal saatte dialog close olayı yayılmaz: elle (#69/#95-R1 düzenek kuralı) */ R.o = o;`);
    assert.equal(o.e1, 'zaman aşımı'); assert.equal(o.a1, true, 'zaman aşımında fetch iptal edildi');
    assert.equal(o.e2, 'iptal'); assert.equal(o.a2, true);
    assert.equal(o.kapat, true, 'kurgu penceresi kapanınca süren araştırma isteği iptal edilir');
  });
}

summary();
