/* ==========================================================================
   ACADEX — #86 CANLI STABİLİZASYON (tests/sunum-86-stabil.js)

   NEDEN VAR (05.12.2026): #85 canlıya alındı, 6 gerçek deste üretildi (istenen 12 sayfa):
   - sayfa sayısı 13–17'ye çıktı: fazla asetatların hepsi notsuz "(devam)/(cont.)" asetatıydı. Kök: plan penceresinin akış
     kontrolü 4 uzun maddeyi (560+ harf) "kalabalık" sayıp sayfa bütçesine bakmadan "ikiye böl" önerdi (yol.tam = 0, plan
     elle değişti); sunucunun devam asetatı da bütçeye bakmıyordu (istemci fazlayı başka içerik asetatı atarak kesiyordu);
   - "Tümünü iyileştir" 12 bulguda 0 hazır, 0 onay: yoğunluk, not uyumsuzluğu, görsel göndermesi, atıf uyuşmazlığı ve sayfa
     fazlası hiçbir eyleme bağlı değildi;
   - Medical Screening: künyede "one slide on common misunderstandings" → ad "one slide", "one visual diagram" başlıkta
     aranıyordu; gerçek diyagram ve gerçek asetat varken SECTION_CONTENT_MISSING;
   - Türkiye güneş destesine "Turkey" sorgusundan hindi fotoğrafı geldi; ipucusuz asetat "başlık + konu" ile aranıyordu;
   - Gemini anlam denetimi 503 → Groq yedeği Gemini boyutlu istemle 413 (anlam denetimi boşa düştü).
   Taklit model/arama yalnız entegrasyon kanıtıdır; gerçek model kalitesini kanıtlamaz. Fixture metinleri canlı Medical
   Screening destesinden (04.12.2026) kısaltılarak alındı.
   A: gerçek Deno.serve + taklit · B: sunucu saf parça · C: gerçek Chrome (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-86-stabil.js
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

const BOL = ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu', 'Trakya', 'Batı Karadeniz', 'Orta Anadolu', 'Kuzey Ege', 'Güney Marmara'];
const KAYNAK = [{ url: 'https://www.enerji.gov.tr/gunes', title: 'Güneş enerjisi kurulu gücü', content: 'Kurulu güç.', raw_content: 'Türkiye güneş kurulu gücü 20 398 MW oldu. Kapasite faktörü %18, sistem kaybı %14, panel ömrü 25 yıl, geri ödeme 7 yıl, lisanssız pay %17,5, ithal panel payı %40. Gölgelenme, yanlış eğim, toz, sıcaklık, bakım ve sigorta riskleri sayılır.', score: 0.9, published_date: '2025-02-17' },
  { url: 'https://www.epdk.gov.tr/rapor', title: 'Lisanssız üretim raporu', content: 'Bölgeler.', raw_content: 'Bölgeler: ' + BOL.join(', ') + '. Göstergeler var ve yok olarak verildi.', score: 0.8, published_date: '2025-01-10' }];
const YAZAR = { title: 'Güneş enerjisi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Bölgeler', kind: 'table', bullets: ['Bölge karşılaştırması'], table: { headers: ['Bölge', 'K1', 'K2'], rows: BOL.map((b) => [b, 'var', 'yok']) }, notes: 'Bölgeler.', src: [2] },
  { title: 'Göstergeler', kind: 'stat', stats: [['%18', 'kapasite faktörü'], ['%14', 'sistem kaybı'], ['25 yıl', 'panel ömrü'], ['7 yıl', 'geri ödeme'], ['%17,5', 'lisanssız pay'], ['%40', 'ithal panel payı']].map(([value, label]) => ({ value, label })), bullets: [], notes: 'Göstergeler.', src: [1] },
  { title: 'Riskler', kind: 'list', bullets: ['Gölgelenme üretimi düşürür.', 'Yanlış eğim verimi azaltır.', 'Toz panel yüzeyini kaplar.', 'Sıcaklık panel verimini düşürür.', 'Bakım ihmal edilirse arıza artar.', 'Sigorta eksikliği riski büyütür.', 'Kablo kesiti küçük seçilirse kayıp artar.'], notes: 'Riskler.', src: [1] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const kos = async (govde, o) => {
  o = o || {}; const say = { gSys: [], groq: [], gemini503: 0 };
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});      /* #88: Groq bütçesi çıktıyı da sayar (yayin-kapisi F0) */
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: KAYNAK }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sy = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) { say.gSys.push(sy); return gm(JSON.stringify(YAZAR)); }
      say.gDiger = (say.gDiger || []).concat([/web research/i.test(sy) ? 'arama' : /For each presentation slide, choose the image/.test(sy) ? 'ipucu' : 'diger']);
      if (o.gemini503 && (o.gemini503 === 'hepsi' || !/web research/i.test(sy))) { say.gemini503++; return hataY(503); }
      if (/For each presentation slide, choose the image/.test(sy)) { say.ipSys = sy; return gm(JSON.stringify(o.ipucuR || { r: [{ i: 0, q: 'solar panel field', entity: '' }] })); }
      return /web research/i.test(sy) ? gm(JSON.stringify({ queries: ['güneş enerjisi Türkiye'], en: 'solar capacity Turkey' })) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body); say.groq.push(g.messages[0].content.slice(0, 60));
    if (/web research/i.test(g.messages[0].content)) return gq(JSON.stringify({ queries: ['güneş enerjisi Türkiye'], en: 'solar capacity Turkey' }));
    if (/For each presentation slide, choose the image/.test(g.messages[0].content)) return gq(JSON.stringify({ r: [{ i: 0, q: 'solar panel field', entity: '' }] }));
    return gq('{}');
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, gun = []; console.log = console.error = console.warn = (x) => gun.push(String(x));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', topic: 'Türkiye güneş enerjisi', slideCount: 5, contentCount: 3, tone: 'academic', language: 'tr', meaningCheck: false, expandNotes: false }, govde || {})) }));
    return { status: x.status, j: await x.json(), say, gun }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const bul = (j, t) => j.slides.find((s) => s.title === t);

/* =============================== A · sunucu =============================== */
test('A1 sayfa bütçesi yoksa "(devam)" asetatı açılmaz: model 3 asetat yazdı, 3 istendi → 3 asetat; taşan satır/KPI/madde silinmez, nota yazılır ve sayılır', async () => {
  const r = await kos(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const S = r.j.slides;
  assert.equal(S.filter((s) => /\(devam\)$/.test(s.title)).length, 0, 'bütçe yokken devam asetatı: ' + S.map((s) => s.title).join(' | '));
  assert.equal(S.length, 3, 'sayfa sayısı istenen içerik sayısında');
  const tb = bul(r.j, 'Bölgeler'); assert.equal(tb.table.rows.length, 8); assert.match(tb.notes, /Tablonun devamı: .*Batı Karadeniz.*Güney Marmara/, 'taşan satırlar notta');
  assert.match(bul(r.j, 'Göstergeler').notes, /Ek göstergeler: .*lisanssız pay %17,5.*ithal panel payı %40/);
  const rk = bul(r.j, 'Riskler'); assert.ok(rk.bullets.length <= 6); assert.match(rk.notes, /Ayrıntı: .*kayıp artar/, 'taşan madde notta');
  const k = r.j.engine.kayip; assert.equal(k.devam, 0); assert.equal(k.devamNota, 3, JSON.stringify(k));
});
test('A2 kısmi bütçe önceliği: önce tablo, sonra KPI, en son madde devamı (yer 2 → tablo + KPI devam, madde nota)', async () => {
  const r = await kos({ contentCount: 5, slideCount: 7 }), S = r.j.slides;
  assert.ok(bul(r.j, 'Bölgeler (devam)'), 'tablo devamı'); assert.ok(bul(r.j, 'Göstergeler (devam)'), 'KPI devamı'); assert.ok(!bul(r.j, 'Riskler (devam)'), 'madde devamı bütçe dışı');
  assert.equal(S.length, 5); assert.equal(r.j.engine.kayip.devam, 2); assert.equal(r.j.engine.kayip.devamNota, 1);
});
test('A3 genel doğruluk kuralları yalnız Gemini yazımına eklenir (Groq yedeğinin sabit istemi büyümez)', async () => {
  const r = await kos(); assert.ok(r.say.gSys.length >= 1); const sy = r.say.gSys[0];
  assert.match(sy, /ACCURACY \(every slide\):/); assert.match(sy, /never the current year/); assert.match(sy, /\(numerator\) ÷ \(denominator\)/);
  assert.match(SRV_K, /const gs: KbSecim[\s\S]{0,2000}gmCagir\(ortam, gmKey, \{ model: modeller\[mi\], dusun: yz\.dusun \}, sys \+ YZ_DOGRULUK,/);
  const gi = SRV_K.indexOf('let g = await groq(gKey!, "openai/gpt-oss-120b", sysG, bas + srcBlock(blok, tokB)'); assert.ok(gi > 0, 'Groq yazım çağrısı bulunamadı'); assert.ok(!/YZ_DOGRULUK/.test(SRV_K.slice(gi, gi + 200)), 'Groq yazımına eklenmemeli');
});
test('A4 yardım işi: Gemini başarısızsa Groq yedeği sığmayacak istemi göndermez (canlı 413), nedeni atlananlara yazılır', () => {
  assert.match(SRV_K, /if \(p === "groq" && gKey && gqGroq\(sistem \+ user\) \+ maxTok > GQ_TPM\) \{ cagri\.atlanan\.push\(gorev \+ ":groq_boyut"\);/);
  const i = SRV_K.indexOf('groq_boyut'), j = SRV_K.indexOf('if (p === "groq" && gKey) { cagri.groq++;'); assert.ok(i > 0 && j > i, 'boyut denetimi Groq çağrısından önce');
});

test('A5 üretim motoru: varsayılan gemini → arama planı ve görsel ipucu önce Gemini, Groq çağrılmaz; SUNUM_MOTOR=hibrit → #85 yolu (Groq önce)', async () => {
  const g = await kos(); assert.equal(g.j.engine.motor, 'gemini'); assert.ok(g.say.gDiger.includes('arama'), 'arama planı Gemini'); assert.ok(!g.say.groq.some((x) => /web research/i.test(x)), 'Groq arama planı çağrılmadı: ' + g.say.groq.join(' | '));
  const h = await kos({}, { env: { SUNUM_MOTOR: 'hibrit' } }); assert.equal(h.j.engine.motor, 'hibrit'); assert.ok(h.say.groq.some((x) => /web research/i.test(x)), 'hibrit: arama planı Groq');
  const ill = { action: 'illustrate', topic: 'Güneş', language: 'tr', slides: [{ i: 0, title: 'Panel', text: 'Panel alanı', q: '', entity: '' }] };
  const gi = await kos(ill); assert.ok(gi.say.gDiger.includes('ipucu') && !gi.say.groq.some((x) => /choose the image/.test(x)), 'görsel ipucu Gemini');
  const hi = await kos(ill, { env: { SUNUM_MOTOR: 'hibrit' } }); assert.ok(!(hi.say.gDiger || []).includes('ipucu') && hi.say.groq.some((x) => /choose the image/.test(x)), 'hibrit: görsel ipucu Groq');
  const gy = await kos(ill, { gemini503: 'hepsi' }); assert.ok(gy.say.gDiger.includes('ipucu') && gy.say.groq.some((x) => /choose the image/.test(x)), 'Gemini 503 → Groq yedeği bir kez');
});
test('A6 kanıt/onarım/sohbet Groq gövdesi Gemini motorunda önce Gemini (motorFetch); koşuda iki Gemini 5xx sonrası küçük işler Groq; Gemini çağrı tavanı', () => {
  ['icerikOnar', 'sohbetDuzenle', 'iddiaIsle'].forEach((f) => assert.match(SRV_K, new RegExp('await ' + f + '\\(body, u\\.user\\.id, \\{ env: \\(k\\) => Deno\\.env\\.get\\(k\\), fetch: motorFetch\\(fetch, "'), f));
  assert.match(SRV_K, /cagri\.gemini < GM_KOSU_MAX && gmHata < 2\)/); /* MASTER V3 FIX-02 (BİLEREK): görev içi yeniden deneme eklendi; kesici yine yalnız 5xx/zaman aşımını sayar ama GÖREV başına bir kez (gHataSay), yoksa
     tek görevin iki denemesi koşunun iki hakkını tüketip anlam denetimini Gemini'siz bırakıyordu (davranış: tests/sunum-v3-final.js T06b, mutasyonlu) */
  assert.match(SRV_K, /if \(\(r\.durum === "sunucu" \|\| r\.durum === "zaman"\) && !gHataSay\) \{ gmHata\+\+; gHataSay = true; \}/);
  assert.match(SRV_K, /const motorModu = [^\n]*=== "hibrit" \? "hibrit" : "gemini"/);
  assert.match(SRV_K, /if \(r\.durum === "sunucu" \|\| r\.durum === "zaman" \|\| r\.durum === "kota"\) dus = 1;/, 'motorFetch: işlem içinde bir Gemini düşüşünden sonra Gemini yeniden beklenmez');
  assert.ok([['gf', 'bos_asetat'], ['gn', 'not_yaz']].every(([v, g]) => SRV_K.includes('if (!' + v + '.ok && gk && motorModu((k) => Deno.env.get(k)) === "hibrit") ' + v + ' = await groq(gk, gqYetki("' + g + '", "openai/gpt-oss-20b")')), 'Gemini motorunda Groq 20b ikinci yedeği yok');      /* FINAL AF-06: ikinci yedek yalnız hibrit motorda ve gqYetki ile 120B */
});
test('A7 istem: kaynak eksikliği yalnız kritik asetatın notunda (madde değil); başlık/açılış/rol kuralları tek yerde; koç sabit fakülte varsaymaz', () => {
  const i = SRV_K.indexOf('const sys = `You build a factual presentation'), sys = SRV_K.slice(i, SRV_K.indexOf('Return ONLY JSON: {"title"', i));
  assert.ok(!/say so on the critical slide|name the uncovered ones on the critical slide\)/.test(sys), 'eski çelişki: eksikliği kritik asetatta söyle'); assert.match(sys, /in the notes of the critical slide/);
  ['max 9 words', 'exactly 3 takeaway bullets', 'ROLE (field "role")', 'Never put a source name in parentheses', 'Fewer than 45 words'].forEach((t) => assert.equal(sys.split(t).length, 2, 'tek geçmeli: ' + t));
  assert.match(sys, /except clearly labelled user data or hypothetical inputs/, 'kaynak/kullanıcı girdisi ve varsayımsal sayı ayrımı');
  assert.ok(!/const sysC = `[^`]*Business Faculty/.test(SRV_K)); assert.match(SRV_K, /presentation coach for \$\{kimC\}/);
});

test('A8 #87 görsel planlayıcı: ipucusuz asetat planlayıcıya gider; "öğretici fotoğraf yok" (boş ipucu) aranmaz, kör "başlık + konu" yok; planlayıcıya ulaşılamazsa eski yedek; kısa işte düşünme minimal, MAX_TOKENS başarı değil', async () => {
  const ill = { action: 'illustrate', topic: 'Rönesans sanatı', language: 'tr', slides: [{ i: 1, title: 'Atina Okulu', text: 'Raffaello freski', q: '', entity: '' }, { i: 4, title: 'PPV hesabı', text: 'PPV = TP ÷ (TP + FP)', q: '', entity: '' }] };
  const r = await kos(ill, { ipucuR: { r: [{ i: 1, q: '', entity: 'The School of Athens' }, { i: 4, q: '', entity: '' }] } });
  const ev = r.gun.map((x) => { try { return JSON.parse(x); } catch (e) { return null; } }).filter((x) => x && x.ev === 'gorsel')[0];
  assert.ok(ev, 'gorsel günlüğü'); assert.equal(ev.istenen, 1, 'yalnız eser asetatı aranır: ' + JSON.stringify(ev)); assert.equal(ev.fotoYok, 1); assert.equal(ev.plan, 'planlayici');
  assert.match(r.say.ipSys, /artwork/); assert.match(r.say.ipSys, /return q "" and entity ""/);
  const y = await kos(ill, { gemini503: 'hepsi', env: { GROQ_API_KEY: '' } }), ev2 = y.gun.map((x) => { try { return JSON.parse(x); } catch (e) { return null; } }).filter((x) => x && x.ev === 'gorsel')[0];
  assert.equal(ev2.plan, 'yedek'); assert.equal(ev2.istenen, 2, 'planlayıcı yoksa eski yedek');
  assert.match(SRV_K, /const aiTamam = \(s: AiSonuc\) => s\.durum === "tamam" && s\.finish !== "MAX_TOKENS";/);
  assert.match(SRV_K, /kesik: s\.finish === "MAX_TOKENS" \? 1 : 0, json:/);
  assert.match(SRV_K, /\? "minimal" : "low"/); assert.match(SRV_K, /dusun: gorev === "anlam" \? "low" : kisaDusun\((?:gmm|mdl)/);
  assert.match(SRV_K, /ymKotu\(modeller\[0\], Date\.now\(\)\)\) \{ modeller = \[modeller\[1\], modeller\[0\]\];/, 'sağlıksız birincil yazım modeli ikinci sıraya');
  assert.match(SRV_K, /yardim\("arama_plan", [^\n]*"openai\/gpt-oss-20b", 1200, 15000\)/, 'Groq arama planı JSON kesilmesin');
});

/* =============================== B · sunucu saf parça (görsel) =============================== */
const SRVJ = SRV;
const dilimJ = (a, b) => { const i = SRVJ.indexOf(a), j = SRVJ.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim ' + a); return SRVJ.slice(i, j); };
const gorselModul = (kaynak) => { const K = kaynak || SRVJ, d = (a, b) => { const i = K.indexOf(a), j = K.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim ' + a); return K.slice(i, j); };
  return new Function(d('const ADAY_K = 5;', 'async function resolveImages') + d('const GORSEL_BOS = ', 'const aspHit = ') + '; return { gorselSkor, gorselUyar, gorselSorgu, gorselKok };')(); };
test('B1 çok anlamlı yer adı: "Turkey" kökü tek başına eşleşme değildir; sorgu somut özneyle aranır; yalnız yer adı içeren sorgu değişmez', () => {
  const G = gorselModul();
  assert.equal(G.gorselSorgu('Turkey solar power plant'), 'solar power plant'); assert.equal(G.gorselSorgu('Turkey'), 'Turkey'); assert.equal(G.gorselSorgu('Chile copper mine'), 'copper mine');
  assert.equal(G.gorselUyar(G.gorselKok('Turkey solar panels'), 'a turkey standing in the grass'), false, 'hindi fotoğrafı kabul edildi');
  assert.equal(G.gorselUyar(G.gorselKok('Turkey solar panels'), 'solar panels on a field'), true);
  assert.equal(G.gorselSkor('Turkey solar', { alt: 'brown turkey bird on a farm' }, 'stok'), 0);
  assert.ok(G.gorselSkor('Istanbul Bosphorus bridge', { alt: 'bridge over the Bosphorus' }, 'stok') > 0, 'yer adı olmayan özel ad etkilenmez');
  assert.ok(dilimJ('const ekle = (i', 'const wiki = ').includes('sayim.elenen++'), 'görsel sayımı');
});
test('B2 mutasyon: yer adı süzgeci kaldırılırsa B1 yakalar', () => {
  const G = gorselModul(derle(degis(SRV_K, 'const gorselOzne = (qk: string[]): string[] => { const o = qk.filter((k) => !yerMi(k)); return o.length ? o : qk; };', 'const gorselOzne = (qk: string[]): string[] => qk;')));
  assert.equal(G.gorselUyar(G.gorselKok('Turkey solar panels'), 'a turkey standing in the grass'), true, 'mutasyon etkisiz');
});

/* =============================== C · gerçek Chrome =============================== */
const ink = read('js/acadex-ink.js');
test('A9 (#88-T §5) görselli asetat metni: uzun TEK CÜMLELİ madde güvenli yan cümle sınırından kısalır (TR = EN), kuyruk nota; sayı/olumsuzluk/koşul/kapsam daraltan kuyruk kesilmez; kısaltma klasik liste dönüşümünden ÖNCE denenir', () => {
  const i = ink.indexOf('  /* #88-T §5: "Terim'), j = ink.indexOf('  /* #86: plan penceresinin', i); assert.ok(i > 0 && j > i);
  const tzKisa = new Function(ink.slice(i, j) + ';return tzKisa;')();
  const EN = 'Universal population-based screening involves testing all individuals in a specified category, such as children entering school or newly arriving refugees.';
  const k1 = tzKisa(['Short line.', EN]); assert.ok(k1, 'EN tek cümle kısalır');
  assert.equal(k1.b[1], 'Universal population-based screening involves testing all individuals in a specified category.'); /* #93 §5 (bilinçli beklenti değişikliği): nota giden parça okunur bir cümle olmalı. "such as …" bağımlı kuyruktur, tek başına cümle değil (canlı v92 Medical 4:
     "Detail: Sensitivity definition: representing the true positive rate…"); bağımlı kuyrukta nota maddenin TAMAMI yazılır. Ekrandaki kısaltma (k1.b[1]) aynı. */
  assert.equal(k1.ek[0], EN);
  const TRc = 'Rönesans döneminde Floransa sanatın ve bilimin merkezi oldu; Medici ailesinin himayesi altında ressamlar, heykeltıraşlar ve mimarlar kenti dönüştürdü.';
  const k2 = tzKisa([TRc]); assert.equal(k2.b[0], 'Rönesans döneminde Floransa sanatın ve bilimin merkezi oldu.'); assert.match(k2.ek[0], /^Medici ailesinin himayesi/);
  const DAR = 'Low-dose CT screening is recommended for adults with a heavy smoking history, but only if they currently smoke or have quit within the past years.';
  assert.equal(tzKisa([DAR]), null, 'kapsam daraltan kuyruk (but only if) kesilmez');
  assert.equal(tzKisa(['Overdiagnosis is the detection of a condition that would not cause symptoms; it does not mean the test was wrong or useless in practice.']), null, 'olumsuz kuyruk kesilmez');
  assert.equal(tzKisa(['Autopsy studies of elderly men who died of other causes found asymptomatic prostate cancer, in between 14 and 77 percent of cases across studies.']), null, 'sayılı kuyruk kesilmez');
  assert.equal(tzKisa(['Kavram: kısa açıklama.']), null, 'kısa liste değişmez');
  const ill = ink.slice(ink.indexOf('    made.forEach(function (sl, i) {\n      var fs = yuvaFormlari'), ink.indexOf('    var sonIc = -1;'));
  assert.ok(ill.indexOf('imKisaDene(deck, sl, true)') > 0 && ill.indexOf('imKisaDene(deck, sl, true)') < ill.indexOf("imTurDene(sl, { k: 'list' })"), 'önce metin kısalır, düzen korunur');
  assert.doesNotMatch(ill, /ihtiyac\(sl\) >= 3 && typeof imKisaDene/, 'kısaltma yalnız ad ipuçlu asetatla sınırlı değil');
});
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__Y = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, " +
  "qa: function () { return qaListe(deck).bulgu.map(function (x) { return x.code + '@' + (x.slideIndex == null ? '-' : x.slideIndex + 1) + '|' + x.why.join(' '); }); }, " +
  "plan: function (L) { var P = imPlan(deck, L || qaListe(deck).bulgu, false); window.__P = P; return { oto: P.oto.map(function (p) { return p.tur + (p.onay ? '*' : ''); }), elle: P.elle.map(function (x) { return x.code; }), top: P.top }; }, " +
  "uygula: function (sec) { var P = window.__P; P.oto.forEach(function (p) { if (sec && p.onay) p.secildi = true; }); var u = imUygula(P, deck); return { yap: u.yapilan, bek: u.bekleyen, geri: u.geriAlinan, undo: undoS.length }; }, " +
  "durum: function () { return { n: deck.slides.length, undo: undoS.length, j: JSON.stringify(deck.slides), notes: deck.slides.map(function (s) { return s.notes || ''; }), txt: deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.text || ''; }).join('\\n'); }) }; }, " +
  "geri: function () { undo(); return deck.slides.length; }, pj: function (L, t) { return chartProj(L, t); }, kpi: function (x) { var k = syKpi(x); return k ? k.value : null; }, tz: function (S) { var n = tzDenge(S); return { n: n, tz: S.map(function (x) { return x.tz || ''; }) }; }, ppv: function (D) { var b = []; bgBulgu(D, b); return b.filter(function (z) { return z.code === 'CALCULATION_MISMATCH'; }).map(function (z) { return z.slide + '|' + z.why; }); }, bicim: function (y, e, p) { return onBicimKotu(y, e, p); }, svg: function (c) { return chartSVG(c, 600, 300); }, gp: function (S) { return gorselPolitika(S); }, sk: function (S) { S.forEach(function (x) { smartKind(x); }); return S.map(function (x) { return x.k; }); }, gps: function (S) { return gpSeritProfil(S); }, " +
  "akis: function (S, ist) { strips = S; plotMeta.istek = ist; plotHazir = true; return flowIssues().map(function (it) { return { fix: it.fix || '', btn: it.btn || '', msg: it.msg }; }); }, " +
  "akisFix: function (S, ist, fx) { strips = S; plotMeta.istek = ist; plotHazir = true; var L = flowIssues().filter(function (it) { return it.fix === fx; }); try { flowFix(L[0]); } catch (e) {} return strips.map(function (s) { return { t: s.t, b: s.b, notes: s.notes || '' }; }); } };\n";
const ac = (govde) => { const Z = duzenek({ ink: ink.replace(SON, KANCA + SON) });
  return Z.kos('c86.html', 'c86' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); var Y = window.__Y; ${govde.replace(/return o;\s*$/, 'R.o = o;')}`), ['--virtual-time-budget=60000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 42 });
const T = (id, t, ek) => Object.assign({ id, type: 't', text: t, x: 70, y: 160, w: 820, h: 300, size: 22 }, ek || {});
const L = (id, t, b, ek) => Object.assign({ id, lay: 'list', v: 0, notes: 'Not ' + id + ' içeriği anlatır ve dinleyiciye bağlamı verir.', els: [H(id, t), { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] }, ek || {});
/* canlı Medical Screening (04.12.2026) künyesi: ayrıştırıcının kaydettiği biçimiyle */
const MED_B = { istekBolum: [{ ad: 'one worked example', kok: ['one', 'worke', 'examp'], zor: [], bulgu: 0, nicel: 0 }, { ad: 'one visual diagram', kok: ['one', 'visua', 'diagr'], zor: [], bulgu: 0, nicel: 0 },
  { ad: 'one slide', kok: ['one', 'slid'], zor: ['common misunderstandings'], bulgu: 0, nicel: 0 }], konuKok: ['inter', 'medic', 'scree', 'resul', 'preva', 'sensi', 'speci', 'fals', 'posit'] };
const MED = (o) => { o = o || {}; const S = [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Interpreting Medical Screening Results')] },
  L('s1', 'Sensitivity and Specificity Remain Fixed Test Characteristics', ['Sensitivity measures the proportion of people with a disease who test positive on the screening test.', 'Specificity measures the proportion of people without a disease who test negative on the screening test.'])];
  if (!o.diyagramYok) S.push({ id: 'dg', lay: 'diagram', notes: 'This diagram illustrates how a screening test divides a population into four categories.', els: [H('dg', 'Population Breakdown Splits Into Four Test Outcomes'), { id: 'dgm', type: 'mmd', code: 'flowchart LR\n  n0["Total Population"] --> n1["Disease Positive"]', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>', x: 110, y: 140, w: 740, h: 316, size: 24, text: '' }, T('dgt', 'Population split: Screening a defined population separates individuals into disease and non-disease groups facing binary test results.', { y: 462, h: 50, size: 18 })] });
  S.push({ id: 'we', lay: 'table', notes: 'Applying the worked example data shows that among twenty-seven positive results only nine are true positives.', els: [H('we', 'Worked Example Calculates Positive Predictive Value Directly'), { id: 'wet', type: 'table', table: { headers: ['Metric Component', 'Count', 'Proportion'], rows: [['True Positives', '9', '33.3 percent'], ['False Positives', '18', '66.7 percent'], ['Total Positive Tests', '27', '100 percent']] }, x: 70, y: 150, w: 820, h: 320, size: 23, text: '' }] });
  if (!o.yanlisYok) S.push(L('mu', 'Common Misunderstandings Plague Diagnostic Result Interpretation', ['A common error is assuming sensitivity equals the probability that a positive test means disease presence.', 'Clinicians frequently fail to account for disease prevalence when interpreting screening test results in primary care.']));
  S.push({ id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] });
  return { id: 'dm', title: 'Interpreting Medical Screening Results', lang: 'en', cur: 0, slides: S, butunluk: Object.assign({}, MED_B) }; };

if (!CHROME) console.log('  ATLANDI  C1–C4 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 istenen bölüm gerçek nesne ve konuyla eşleşir (canlı Medical künyesi): diyagram + "common misunderstandings" asetatı varken SECTION_CONTENT_MISSING yok; gerçekten yoksa var', async () => {
    const r = await ac(`var o = {}; Y.yukle(${JSON.stringify(MED())}); o.tam = Y.qa(); Y.yukle(${JSON.stringify(MED({ diyagramYok: 1 }))}); o.dy = Y.qa(); Y.yukle(${JSON.stringify(MED({ yanlisYok: 1 }))}); o.yy = Y.qa(); return o;`);
    const scm = (L) => L.filter((x) => /^SECTION_CONTENT_MISSING/.test(x));
    assert.deepEqual(scm(r.tam), [], 'yanlış pozitif: ' + scm(r.tam).join(' / '));
    assert.ok(scm(r.dy).some((x) => /one visual diagram.*diyagram yok/.test(x)), 'diyagram yokken: ' + scm(r.dy).join(' / '));
    assert.ok(scm(r.yy).some((x) => /common misunderstandings/.test(x)), 'asetat yokken: ' + scm(r.yy).join(' / '));
  });
  const UZUN = ['Concept definition: Urban heat islands occur when dense urban areas are warmer than surrounding rural regions; built surfaces absorb and re-emit the heat of the day.',
    'Population scale: Cities hold most of the population of the world; exposure to heat therefore concerns a very large and growing share of residents in every region.',
    'Surface materials: Asphalt and concrete store heat during the day; they release it slowly after sunset and keep the neighbourhood warm long into the evening hours.',
    'Vegetation loss: Removing trees reduces shade and evaporative cooling; streets lacking canopy become hotter than the leafy suburbs around them during summer afternoons.'];
  test('C2 plan penceresi: 4 uzun madde sayfa sayısını artırmaz — "kısalt, ayrıntı nota" önerilir (sayfa aynı, ayrıntı notta); bölme yalnız 7+ madde ve bütçe varsa, aşılacaksa düğme sonucu söyler', async () => {
    const S = (b) => [{ t: 'Kapak', k: 'cover', b: [] }, { t: 'Urban heat', k: 'list', b, notes: 'n' }, { t: 'B', k: 'list', b: ['a b c', 'd e f'] }, { t: 'Son', k: 'end', b: [] }];
    const yedi = ['Bir madde burada yazıyor', 'İki madde burada yazıyor', 'Üç madde burada yazıyor', 'Dört madde burada yazıyor', 'Beş madde burada yazıyor', 'Altı madde burada yazıyor', 'Yedi madde burada yazıyor'];
    const r = await ac(`var o = {}; o.uzun = Y.akis(${JSON.stringify(S(UZUN))}, 4); o.uzunFix = Y.akisFix(${JSON.stringify(S(UZUN))}, 4, 'kisa'); o.yediDolu = Y.akis(${JSON.stringify(S(yedi))}, 4); o.yediYer = Y.akis(${JSON.stringify(S(yedi))}, 6); return o;`);
    const k = r.uzun.find((x) => /kalabalık/.test(x.msg)); assert.ok(k, JSON.stringify(r.uzun)); assert.equal(k.fix, 'kisa', 'uzun 4 madde bölünmemeli: ' + JSON.stringify(k));
    const u = r.uzunFix.find((x) => x.t === 'Urban heat'); assert.equal(r.uzunFix.length, 4, 'şerit sayısı aynı'); assert.equal(u.b.length, 4);
    assert.ok(u.b.every((b) => b.length <= 112), JSON.stringify(u.b)); assert.match(u.notes, /^n (?:Ayrıntı|Detail): Concept definition: built surfaces absorb/, u.notes); assert.match(u.notes, /Vegetation loss: streets lacking canopy/);
    const d = r.yediDolu.find((x) => /kalabalık/.test(x.msg)); assert.match(d.btn, /^yine de böl \(5 sayfa\)$/); assert.match(d.msg, /istediğin 4 sayfayı 5 yapar/);
    const y = r.yediYer.find((x) => /kalabalık/.test(x.msg)); assert.equal(y.fix, 'split'); assert.equal(y.btn, 'ikiye böl (5 sayfa)');
    /* #95 C: istenen sayının altındaki taslak akış kontrolünde "eksik" der (düğme yok, dolgu yok); sayı tamsa demez */
    const e6 = r.yediYer.find((x) => /^Taslak eksik/.test(x.msg)); assert.ok(e6, JSON.stringify(r.yediYer)); assert.match(e6.msg, /istediğin 6 sayfanın 4 tanesi hazır \(2 eksik\)/); assert.equal(e6.fix, '');
    assert.ok(!r.yediDolu.some((x) => /^Taslak eksik/.test(x.msg)) && !r.uzun.some((x) => /^Taslak eksik/.test(x.msg)), 'sayı tamken eksik denmez');
  });
  test('C3 Acadia gerçek bulgulara bağlanır: yoğun "Terim: açıklama" → kısalt+not, olmayan grafiğe gönderme → yeniden ifade, yanlış atıf → kanıtlı numara (onay), boş not → koç notu; uygula → yeniden denetim, tek geri al', async () => {
    /* #93 §K5 (bilinçli davranış değişikliği, beklenti güncellendi): atıf artık yalnız sayının geçtiği kaynağa taşınmaz; hedef kaynak satırı #50 ölçüsüyle
       (idKarar + bağlam) desteklemeli. Düzenekte kaynak kaydı HİÇ yoktu (kaynaklar: []), yani taşıma çıplak sayı eşleşmesiydi; öyle bir bulgu artık "elle"dir.
       Düzeneğe gerçek kayıt eklendi: [1] ve [3] satırı aynı bağlamla veriyor (iki aday → iş yine ONAY ister; tek ve tam örtüşen aday olsaydı onaysızdı,
       bkz. tests/sunum-93-kanit.js A07), [2] başka bir konudan söz ediyor. Önceki beklenti: ekle ['1'], sonuç "night [1].". */
    const kyH = new Function(ink.match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
    const kyn = (n, m) => { const sid = 'w' + kyH('https://ornek.org/' + n); return { sid, n, tur: 'web', url: 'https://ornek.org/' + n, baslik: 'Source ' + n, site: 'ornek.org', tarih: '2024', erisim: '2026', apa: 'APA ' + n, ref: null, kalite: { guvenilir: null, sendika: null }, parca: [{ pid: 'p' + kyH(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' }] }; };
    const D = { id: 'da', title: 'Urban Heat Islands', lang: 'en', cur: 0, kaynaklar: [kyn(1, 'Cities stay about 2 to 5 degrees warmer at night.'), kyn(2, 'Tree cover lowers surface temperature during summer afternoons.'), kyn(3, 'Cities stay about 2 to 5 degrees warmer at night.')], slides: [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Urban Heat Islands')] },
      L('a1', 'Causes of urban heat', UZUN.slice(0, 3).map((x, i) => i === 0 ? x + ' [1]' : x)),
      L('a2', 'Prevalence and predictive value', ['Positive predictive value rises with prevalence.', 'In low-prevalence screening most positives are false.'], { notes: 'This chart demonstrates how predictive value scales with prevalence.' }),
      L('a3', 'Night-time heat', ['Cities stay about 2 to 5 degrees warmer at night [2].'], { notes: '' }),
      { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }] };
    const X = (code, i, el, fix) => ({ id: code + '@' + (i + 1), code, severity: 'warning', slideIndex: i, els: el ? [el] : [], why: [], sources: ['content'], fix: fix || null });
    const Lb = [X('LONG_BULLETS', 1, 'a1u'), X('VISUAL_REFERENCE_MISSING', 2, null), X('CITATION_MISMATCH', 3, 'a3u', { sat: 'Cities stay about 2 to 5 degrees warmer at night [2].', cik: ['2'], ekle: ['1', '3'] })];
    const r = await ac(`var o = {}; Y.yukle(${JSON.stringify(D)}); await Y.hz(); await bekle(400); var u0 = Y.durum().undo; o.p = Y.plan(${JSON.stringify(Lb)}); o.u1 = Y.uygula(false); o.d1 = Y.durum(); o.p2 = Y.plan(${JSON.stringify(Lb.slice(2))}); o.u2 = Y.uygula(true); o.d2 = Y.durum(); o.u0 = u0; Y.geri(); o.d3 = Y.durum(); return o;`);
    assert.deepEqual(r.p.elle, [], 'bağlanmayan bulgu: ' + r.p.elle.join(','));
    /* #95-R1 §5: iki aday da satırı TAM destekliyor → iş artık onaysız (sunum-93-kanit A02b/A07 ile aynı karar); önce "iki aday → onay" */
    ['kisa', 'gorref', 'atifduz'].forEach((t) => assert.ok(r.p.oto.includes(t), t + ' yok: ' + r.p.oto.join(',')));
    assert.ok(r.p.oto.some((t) => /^notbos/.test(t)), 'boş not işi yok: ' + r.p.oto.join(','));
    assert.equal(r.u1.bek, 0, 'tam destekli atıf düzeltmesi onay beklemez');      /* ilk koşuda bulgu sentetik olduğundan gerçek QA onu yeniden üretmez (imUygula baskaCozdu); asıl uygulama p2/u2'de sınanır */ assert.equal(r.d1.n, 5, 'sayfa sayısı değişmez');
    assert.match(r.d1.txt[1], /^Causes of urban heat\nConcept definition: Urban heat islands occur when dense urban areas are warmer than surrounding rural regions \[1\]\n/, 'kısa madde atıfını korur: ' + r.d1.txt[1]);
    assert.match(r.d1.notes[1], /Detail: Concept definition: built surfaces absorb and re-emit the heat of the day\./);
    assert.match(r.d1.notes[2], /^This slide demonstrates how predictive value scales/); assert.ok(r.d1.notes[3].length > 20, 'boş nota koç notu');
    assert.ok(r.u1.yap.length >= 3 && r.u1.undo === r.u0 + 1, 'tek geri al adımı: ' + JSON.stringify(r.u1));
    assert.match(r.d2.txt[3], /night \[1, 3\]\./, 'atıf satırı destekleyen kaynaklara'); assert.equal(r.d3.j, r.d1.j, 'geri al yalnız son adımı geri alır');
  });
  test('C5 dinamik görsel politikası: veri ağırlıklı deste az fotoğraf (yalnız varlık), görsel ağırlıklı deste daha çok; sayısal asetat fotoğraf adayı değil; şerit ölçüsü aynı', async () => {
    const im = (q, e) => ({ q: q || '', entity: e || '' });
    const veri = [{ lay: 'cover', els: [H('k', 'K')] }].concat([0, 1, 2, 3, 4].map((i) => i < 3 ? { lay: 'list', imgq: im('chart'), els: [H('v' + i, 'V'), { id: 'c' + i, type: 'chart', chart: { labels: ['a'], values: [1] } }] } : L('v' + i, 'Metin', ['Gelir 2023 yılında 12, 2024 yılında 15 ve 2025 yılında 18 oldu.'], { imgq: im('money') })));
    const gorsel = [{ lay: 'cover', els: [H('k', 'K')] }].concat([0, 1, 2, 3, 4].map((i) => L('g' + i, 'Antik kent', ['Tapınak sütunları mermerden yapıldı.', 'Agora kentin merkeziydi.'], { imgq: im('ancient temple columns') })));
    const dengeli = [{ lay: 'cover', els: [H('k', 'K')] }].concat([0, 1, 2, 3, 4].map((i) => L('d' + i, 'Konu', ['Kısa bir açıklama.'], i < 2 ? { imgq: im('office desk') } : {})));
    const serit = [{ k: 'cover', t: 'K', b: [] }, { k: 'list', t: 'A', b: ['Gelir 12, 15, 18 milyon'] }, { k: 'stat', t: 'B', b: ['%12 pay'] }, { k: 'list', t: 'C', b: ['Açıklama'] }, { k: 'end', t: 'Son', b: [] }];
    const r = await ac(`var o = {}; o.v = Y.gp(${JSON.stringify(veri)}); o.g = Y.gp(${JSON.stringify(gorsel)}); o.d = Y.gp(${JSON.stringify(dengeli)}); o.s = Y.gps(${JSON.stringify(serit)}); return o;`);
    assert.equal(r.v.profil, 'veri'); assert.equal(r.v.butce, 1); assert.equal(r.g.profil, 'gorsel'); assert.equal(r.g.butce, 3); assert.equal(r.g.ust, 12); assert.equal(r.d.profil, 'dengeli'); assert.equal(r.d.butce, 2);
    assert.ok(r.g.butce > r.d.butce && r.d.butce > r.v.butce, 'profil sırası'); assert.equal(r.s.profil, 'veri');
    assert.match(ink, /x\.ihtiyac < 2 && \(pol\.profil === 'veri' \|\| gpSayisal\(x\.sl\)\)/, '#87: yalnız ipucusuz asetat elenir (veri profilinde ya da ölçüm yüklüyse); ipuçlu sayısal asetat aday kalır');
  });
  test('C6 tek karar: sunucu türü gerekçeyle değiştirdiyse (plan.neden) istemci smartKind yeniden KPI/zaman yapmaz; gerekçesiz liste yine dönüşür', async () => {
    const b = ['%12 pay — Ana pazar', '%30 artış — Yeni ürün', '%8 düşüş — Eski ürün'];
    const r = await ac(`var o = Y.sk(${JSON.stringify([{ t: 'A', k: 'list', b: b, plan: { id: 'p1', tur: 'list', neden: 'aralik' } }, { t: 'B', k: 'list', b: b, plan: { id: 'p2', tur: 'list' } }])}); return o;`);
    assert.deepEqual(r, ['list', 'stat']);
  });
  test('C7 #87 görsel/tasarım/hesap: Rönesans yılları ölçüm değil (profil veri değil); yıl ve küçük olay sayısı KPI değil; hedef/tahmin kesikli çizilir; kart önerisi dengelenir; PPV senaryosu tutarsızsa uyarı; kaynak pasajı/Markdown önerisi reddedilir', async () => {
    const im = (q, e) => ({ q: q || '', entity: e || '' });
    const ron = [{ lay: 'cover', els: [H('k', 'Rönesans')] }].concat(['1452–1519 yılları arasında Leonardo Floransa ve Milano’da çalıştı.', '1503’te Mona Lisa, 1495’te Son Akşam Yemeği başladı.', 'Medici ailesi 15. yüzyılda 3 sanatçıyı destekledi.', '1508–1512 Sistina tavanı Michelangelo tarafından boyandı.'].map((t, i) => L('r' + i, 'Eser ' + i, [t, 'Perspektif ve ışık yeni bir dil kurdu.'], i < 2 ? { imgq: im('', 'Mona Lisa') } : {})));
    const r = await ac(`var o = {}; o.gp = Y.gp(${JSON.stringify(ron)}); o.k = [Y.kpi('1452 yılında doğdu'), Y.kpi('3 eser — Floransa'), Y.kpi('20 398 MW kurulu güç'), Y.kpi('%17,5 pay')];
      o.pj = Y.pj(['2022', '2023', '2024', '2035 hedefi'], 'Kurulu güç ve 2035 hedefi'); o.pj2 = Y.pj(['2030', '2035'], 'hedef'); o.svg = Y.svg({ type: 'bar', labels: ['2023', '2035 hedefi'], data: [12, 120], proj: [1] });
      var S = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return { t: 'A' + i, k: 'list', b: ['x'], tz: 'cards', img: i === 6 ? { q: 'fresco', entity: '' } : null }; }); o.tz = Y.tz(S);
      var D = { lang: 'tr', slides: [{ id: 'p', lay: 'list', els: [{ id: 'ph', type: 'h', text: 'PPV prevalansa bağlı' }, { id: 'pu', type: 'ul', text: 'Prevalans %1 iken PPV %31\\nPrevalans %5 iken PPV %70\\nPrevalans %15 iken PPV %77' }] }, { id: 'q', lay: 'list', els: [{ id: 'qh', type: 'h', text: 'Tutarlı' }, { id: 'qu', type: 'ul', text: 'Prevalans %1 iken PPV %31\\nPrevalans %5 iken PPV %70' }] }] };
      o.ppv = Y.ppv(D); var P = 'The positive predictive value depends strongly on the prevalence of the condition in the tested population and on the specificity of the test used.';
      o.b = [Y.bicim('**Yeni** metin', 'eski metin', []), Y.bicim('rapor.pdf dosyasına göre artış', 'eski', []), Y.bicim('Değer: ' + P, 'Kısa eski madde metni burada', [{ metin: P }]), Y.bicim('PPV prevalansla artar.', 'PPV prevalansa bağlıdır.', [{ metin: P }])]; return o;`);
    assert.notEqual(r.gp.profil, 'veri', 'Rönesans yılları veri profili yapmıyor: ' + JSON.stringify(r.gp)); assert.ok(r.gp.butce >= 2);
    assert.deepEqual(r.k, [null, null, '20 398 MW', '%17,5']);
    assert.deepEqual(r.pj, [3]); assert.deepEqual(r.pj2, [], 'hepsi hedefse ayrılacak gerçekleşen yok'); assert.match(r.svg, /data-proj/); assert.match(r.svg, /kesikli: hedef \/ tahmin/);
    assert.equal(r.tz.n, 6); assert.equal(r.tz.tz.filter((x) => x === 'cards').length, 2); assert.equal(r.tz.tz[6], 'list', 'fotoğraf ipuçlu asetat önce klasik listeye (eser incelemesi)');
    assert.equal(r.ppv.length, 1); assert.match(r.ppv[0], /^1\|PPV değerleri tek teste ait değil.*≈%88,[67]/);
    assert.deepEqual(r.b, [true, true, true, false]);
  });
  test('C4 sayfa fazlası: SLIDE_COUNT_OVER (sayı biliniyor) → "(devam)" asetatı ana asetatına geri birleşir (sayılar, atıflar korunur), onaysız', async () => {
    const D = { id: 'dv', title: 'D', lang: 'en', cur: 0, slides: [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'D')] }, L('m', 'Measurement Methods', ['Remote sensing maps land surface temperature [3].', 'Weather stations record air temperature.']),
      L('mc', 'Measurement Methods (cont.)', ['Urban areas are about 1 to 7°F warmer by day [3].'], { notes: '' }), { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }],
      yol: { k: 'research', tam: 1, istek: 3, uret: ['k', 'm', 'mc', 'son'], kaynak: 1 } };
    const r = await ac(`var o = {}; Y.yukle(${JSON.stringify(D)}); await Y.hz(); await bekle(400); o.qa = Y.qa(); o.p = Y.plan(); o.u = Y.uygula(false); o.d = Y.durum(); return o;`);
    assert.ok(r.qa.some((x) => /^SLIDE_COUNT_OVER/.test(x)), r.qa.join(' / ')); assert.ok(r.p.oto.includes('devam'), JSON.stringify(r.p) + ' / ' + r.qa.join(' / '));
    assert.equal(r.d.n, 3); assert.match(r.d.txt[1], /Remote sensing[\s\S]*1 to 7°F warmer by day \[3\]/); assert.ok(!r.d.txt.some((t) => /\(cont\.\)/.test(t)));
  });
}
summary();
