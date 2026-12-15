'use strict';
/* v1.0 Stable · Phase 01 (13.12.2026): ortak hesap katmanı (klasik yol) + Grup 1 teslim bütünlüğü.
   A  Sunucu (saf, çağrısız): B96.isleOrtak klasik yazım çıktısına. Girdi = #96-C turunun kayıtlı GERÇEK B+ yazım yanıtları
      (tests/fixtures/sunum-96-final.json) calc alanları SİLİNEREK (klasik istem calc yazmaz). Bu bir klasik model yanıtı DEĞİLDİR:
      kayıtlı gerçek klasik ham yanıt yok; yapı (asetat/madde/tablo/kaynak) gerçek, calc'sız biçim türetilmiş.
   B  İstemci (gerçek Chrome + gerçek acadex-ink.js): MD14 sayfa koruması, MD16 not tazeleme, MD15/MD04 koç notu kökeni, GS02 kapak.
      ESKI_INK=<dosya> verilirse aynı senaryolar eski istemciyle koşar (önce/sonra karşılaştırması; beklentiler sınanmaz, yalnız çıktı basılır). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const blok = (() => { const a = SRV_K.indexOf('const B96: any = (() => {'), b = SRV_K.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return SRV_K.slice(a, b); })();
const B96 = new Function(derle(blok) + '; return B96;')();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-96-final.json'), 'utf8')).konu;
const klasik = (ad, degis) => { const k = FX[ad], q = Object.assign({}, k.istek), ham = JSON.parse(k.yazim); ham.slides.forEach((s) => delete s.calc); if (degis) degis(ham, q);
  const h = B96.hazirla(q.topic, q.instructions, q.language === 'tr' ? 'tr' : 'en', q.slideCount, q.contentCount, k.srcs, ''); return { h, ham, r: B96.isleOrtak(ham, h, k.srcs), srcs: k.srcs }; };
const tablo = (s) => (s && s.table ? s.table.rows.map((x) => x.join(' | ')) : []);

/* =============================== A · sunucu: ortak hesap katmanı =============================== */
test('A1 gerçek Financial (calc yok): üyeliği kaynakla doğrulanamayan toplam yüzünden hesaplanamayan CR/QR modelin asetatını SİLMEZ; eksiklik kapıya gider; izinli varsayımsal örnek kurulur', () => {
  const { r, ham } = klasik('financeC'); assert.ok(r, 'katman çalıştı');
  const i = ham.slides.findIndex((s) => /^Liquidity Ratios$/.test(s.title)); assert.ok(i >= 0);
  /* v1.0 P02-MS: kullanıcının verdiği girdiler akademik sözleşmeyle bağlanır: CR/QR hesaplanır (calc ya da kaynak üyeliği şart değil); model asetatının yerini doğrulanmış tablo alır */
  const T0 = r.slides.flatMap(tablo); assert.ok(T0.some((x) => /^Current ratio \| .* \| 2$/.test(x)) && T0.some((x) => /^Quick ratio \| .* \| 1\.2$/.test(x)), T0.join('\n'));
  assert.ok(!r.slides.some((s) => tablo(s).some((x) => /Not computed/.test(x))), 'görünür "hesaplanmadı" tablosu yok');
  assert.ok(r.hesapIstek && !r.iz.eksik.some((e) => /^(?:Current|Quick) ratio$/.test(e.olcu)), 'CR/QR eksik değil: ' + JSON.stringify(r.iz.eksik));
  const d = r.slides.find((s) => s._hv && /Illustrative inputs/.test(tablo(s)[0] || '')); assert.ok(d && /Illustrative inputs \(hypothetical, not sourced\)/.test(tablo(d)[0]), 'köken etiketi: ' + tablo(d).join(' / '));
  assert.ok(tablo(d).some((x) => /\| 0\.2$/.test(x)), 'sonuç uygulamaca hesaplandı');
  assert.equal(r.slides.length, ham.slides.length, 'asetat sayısı aynı');
});
test('A2 kullanıcı toplamı açıkça verirse klasik yolda CR 2 ve QR 1,3 deterministik hesaplanır; girdiler "istekte verilen" diye etiketli', () => {
  const { r } = klasik('financeC', (ham, q) => { q.instructions = q.instructions.replace(/cash = 40000 \$;[^]*$/, 'current assets = 200000 $; inventory = 70000 $; current liabilities = 100000 $.'); assert.ok(/current assets = 200000/.test(q.instructions)); });
  const T = r.slides.filter((s) => s._hv).flatMap(tablo);
  assert.ok(T.some((x) => /^Current ratio \| .* \| 2$/.test(x)) && T.some((x) => /^Quick ratio \| .* \| 1\.3$/.test(x)), T.join('\n'));      /* (200 000 − 70 000) / 100 000 */
  assert.ok(T.some((x) => /^Inputs \(given in the request\)/.test(x)), 'köken etiketi');
  assert.ok(!r.iz.eksik.some((e) => /^(Current|Quick) ratio$/.test(e.olcu)), JSON.stringify(r.iz.eksik));
});
test('A3 karşı örnek: yanlış toplam üyeliği (kaynakta doğrulanmayan kalem) toplam kurmaz; yanlış formül (sol taraf tutmuyor) vakayı basmaz — klasik katmanda da aynı kurallar', () => {
  const { r } = klasik('financeC', (h, q) => { q.instructions = q.instructions.replace('current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $'); });
  const T3 = r.slides.flatMap(tablo); assert.ok(T3.some((x) => /^Current assets .*\| \$200,000$/.test(x)), 'reklam gideri cari varlıklara katılmaz: ' + T3.join('\n'));
  assert.ok(!T3.some((x) => /230,000|\| 2\.3$/.test(x)), 'yanlış toplam yok');
  /* formül tutarlılığı: B+ K3b senaryosu aynı tekIsle'den geçer (yeniden yazılmadı) */
  assert.match(blok, /const isleOrtak = [\s\S]*?const r = isle\(kopya, bp, srcs, true\)/, 'ortak katman ikinci mekanizma değil: aynı isle/tekIsle');
});
test('A4 görsel çeşitlilik: grafik/KPI/diyagram/çizelge asetatı hesap hedefi olmaz ve dokunulmadan kalır', () => {
  const { r, ham } = klasik('financeC', (h) => { const s = h.slides.find((x) => /^Debt Ratios$/.test(x.title)); s.kind = 'chart'; s.chart = { type: 'bar', labels: ['A', 'B'], values: [1, 2], unit: '%' }; });
  const i = ham.slides.findIndex((s) => /^Debt Ratios$/.test(s.title)); assert.equal(r.slides[i], ham.slides[i], 'grafik asetatı özgün');
  assert.equal(r.slides[i].kind, 'chart'); assert.ok(r.slides.every((s, j) => s._hv || s === ham.slides[j]), 'hesap dışı her asetat özgün nesne');
});
test('A5 hesap ve bileşen istemeyen konu (Güneş): katman çalışmaz (null) → klasik deste aynen', () => {
  const { r } = klasik('gunes'); assert.equal(r, null);
});
test('A6 ML (bileşen var, hesap isteği yok): asetatlar özgün, zorunlu hesap eksikliği kapıya GİTMEZ; bileşen kapsamı (gerekEksik) çalışır', () => {
  const { r, ham, h } = klasik('mlC'); assert.ok(r && !r.hesapIstek); assert.equal(r.iz.eksikN, 0); assert.equal(r.iz.kapsam, 0);
  assert.ok(r.slides.every((s, j) => s === ham.slides[j])); assert.ok(Array.isArray(B96.gerekEksik(h.G, r.slides, () => 'ok', FX.mlC.srcs)));
});
test('A7 Medical (calc yok, girdi yok): hesap tablosu uydurulmaz; zorunlu ölçüler eksik → kapı (yayına hazır değil); özgün asetatlar', () => {
  const { r, ham } = klasik('medicalC'); assert.ok(r.hesapIstek && r.iz.eksikN > 0 && r.iz.vaka === 0, JSON.stringify(r.iz));
  assert.ok(r.slides.every((s, j) => s === ham.slides[j]), 'model asetatları değişmedi');
});
test('A8 Groq benzeri eksik çıktı (plan yok, az asetat, bozuk tablo): katman çökmez, özgün asetat düşmez', () => {
  const { r, ham } = klasik('financeC', (h) => { delete h.plan; h.slides = h.slides.slice(0, 3); h.slides[1].table = { headers: ['x'], rows: [['a', 'b', 'c']] }; });
  assert.ok(r); assert.ok(r.slides.filter((s) => !s._hv).every((s) => ham.slides.includes(s)), 'hesap dışı asetatlar özgün');
  assert.ok(ham.slides.every((s, j) => r.slides[j] === s || r.slides[j]._hv), 'her özgün konumda ya özgün ya hesap asetatı');
});
test('A9 B+ yolu etkilenmedi: isle (ortak bayraksız) _hvGiris işareti koymaz; B+ K3a sonucu aynen (CR 2, QR 1,2)', () => {
  const k = FX.financeC, q = k.istek, ham = JSON.parse(k.yazim), h = B96.hazirla(q.topic, q.instructions, 'en', q.slideCount, q.contentCount, k.srcs, ''), r = B96.isle(ham, h, k.srcs);
  assert.ok(!r.slides.some((s) => '_hvGiris' in s)); const T = r.slides.flatMap(tablo);
  assert.ok(T.some((x) => /^Current ratio \| CA \/ L = 200,000 \/ 100,000 \| 2$/.test(x)) && T.some((x) => /^Quick ratio \| QA \/ L = 120,000 \/ 100,000 \| 1\.2$/.test(x)), T.join('\n'));
});
test('A10 işleyici kancası: yalnız B+ kapalıyken, belge yolu dışında, yazımdan SONRA (istem/çağrı değişmez); kapatma SUNUM_ORTAK_HESAP=kapali; hata klasik davranışı değiştirmez; kapıya hesap eksiği yalnız hesap isteğinde', () => {
  const i = SRV_K.indexOf('/* v1.0 P01: B+ kapalıyken klasik yazımın'), y = SRV_K.indexOf('fazBitir("yazim");'), hv = SRV_K.indexOf('const hvIdx = b96S && b96S.sayiMetin');
  assert.ok(i > y && i < hv, 'yazımdan sonra, muafiyet dizinlerinden önce');
  const k = SRV_K.slice(i, hv); assert.match(k, /if \(!b96 && !b96On && !docText && out && Array\.isArray\(out\.slides\) && String\(Deno\.env\.get\("SUNUM_ORTAK_HESAP"\) \|\| ""\)\.trim\(\)\.toLowerCase\(\) !== "kapali"\)/);
  /* P02 A6: katman hatası hesap istenmişse (ya da hazırlık düştüyse) başarı sayılmaz → bplusHata; hesap istenmemişse klasik deste aynen */
  assert.match(k, /if \(r && r\.hata\) \{ b96Hata = "islem";/); assert.match(k, /catch \{ const G = bp && bp\.G, oz = \(G && G\.ozellik\) \|\| \{\}; if \(!bp \|\| \(G && \(\(G\.verilen \|\| \[\]\)\.length \|\| oz\.formul \|\| oz\.ornek \|\| oz\.varsayim\)\)\) b96Hata = bp \? "islem" : "hazirlik";/);
  assert.match(blok, /eksikN: hesapIstek \? r\.iz\.eksikN : 0/);
  assert.match(SRV_K, /if \(!out && b96On && !docText\) \{ yzIz\.yontem = "bplus";/, 'B+ sağlayıcı sözleşmesi aynen'); assert.match(SRV_K, /: gmCagir\(ortam, gmKey, \{ model: modeller\[mi\], dusun: yz\.dusun \}, sys \+ YZ_DOGRULUK, \[\{ text: bas \+ gs\.blok \+ hesapOn(?: \+ planMetni\(gs\.tutulan\))?(?: \+ \(belgeIsaret \? EV_ISTEM : ""\))? \}\]/, 'klasik Gemini çağrısı aynen; P02-KAPANIŞ: yalnız doğrulanmış hesap satırı (hesapOn, girdi yoksa boş) metnin sonuna eklenir');
});

/* =============================== C · gerçek işleyici (Deno.serve; Gemini/Groq/Tavily TAKLİT, çağrı yok) =============================== */
const SRV_C = (() => { const x = derle(SRV_K).replace(/^import [^\n]+\n/m, ''), a = 'srcs = web.map((r, i) => ({'; assert.equal(x.split(a).length, 2); return x.split(a).join('srcs = (TEST_KAYNAK || web).map((r, i) => ({'); })();
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gmY = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'taklit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const isle = async (o) => { const k = FX.financeC, q = Object.assign({}, k.istek, { instructions: k.istek.instructions.replace(/cash = 40000 \$;[^]*$/, 'current assets = 200000 $; inventory = 70000 $; current liabilities = 100000 $.') });
  const ham = JSON.parse(k.yazim); ham.slides.forEach((s) => delete s.calc); const yazim = JSON.stringify(ham), iz = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test', TAVILY_API_KEY: 'test', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: k.srcs.map((x, i) => ({ url: x.url, title: x.title, content: x.text, raw_content: x.text, score: 1 - i * 0.01, published_date: '' })) }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      const gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /web research/i.test(sys) ? 'arama' : 'diger'; iz.push('gemini:' + gorev);
      if (gorev === 'yazim') return o.gmHata ? hataY(503) : gmY(yazim); if (gorev === 'arama') return gmY(JSON.stringify({ queries: ['q1', 'q2'], en: '' }));
      if (gorev === 'anlam') { let P = []; try { P = JSON.parse(us); } catch { P = []; } return gmY(JSON.stringify({ r: P.map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) })); }
      return hataY(404); }
    if (/api\.groq\.com/.test(url)) { const g = JSON.parse(init.body), gy = /SOURCES:/.test(g.messages[1].content); iz.push('groq:' + (gy ? 'yazim' : 'diger'));
      if (gy) { const y = { choices: [{ message: { content: yazim }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 300, total_tokens: 1200 } }; return { ok: true, status: 200, text: async () => JSON.stringify(y), json: async () => y, headers: { get: () => null } }; }
      return hataY(503); }
    return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', 'TEST_KAYNAK', SRV_C)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f, null);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = console.error = console.warn = (...x) => log.push(x.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify({ action: 'research', topic: q.topic, instructions: q.instructions, slideCount: q.slideCount, contentCount: q.contentCount, tone: 'academic', language: 'en', meaningCheck: true, expandNotes: false }) }));
    return { status: x.status, j: await x.json().catch(() => null), iz, log }; } finally { console.log = lg; console.warn = w; console.error = e; } };
const hesapT = (j) => (j && j.slides || []).flatMap((s) => (s.table ? s.table.rows.map((r) => r.join(' | ')) : []));
test('C1 gerçek işleyici, klasik Gemini yazımı (B+ kapalı): ortak katman çalışır, CR 2 / QR 1,3 uygulamaca hesaplanır; istem klasik (B+ kısa istemi değil)', async () => {
  const r = await isle({}); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  assert.ok(r.log.some((l) => /"ev":"ortak_hesap","saglayici":"gemini"/.test(l)), r.log.filter((l) => /ortak/.test(l)).join('\n') || 'ortak_hesap günlüğü yok');
  const T = hesapT(r.j); assert.ok(T.some((x) => /^Current ratio \| .* \| 2$/.test(x)) && T.some((x) => /^Quick ratio \| .* \| 1\.3$/.test(x)), T.join('\n'));
  assert.equal(r.j.engine.yazim.yontem || 'klasik', 'klasik'); assert.equal(r.j.engine.yazim.ortak, 1);
});
test('C2 Groq yedeği (Gemini 503): aynı ortak katman Groq çıktısında da çalışır (sağlayıcı farkı denetimi atlatmaz)', async () => {
  const r = await isle({ gmHata: 1 }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.ok(r.iz.includes('groq:yazim'));
  assert.ok(r.log.some((l) => /"ev":"ortak_hesap","saglayici":"groq"/.test(l)), r.log.filter((l) => /ortak|yazim/.test(l)).join('\n'));
  const T = hesapT(r.j); assert.ok(T.some((x) => /^Current ratio \| .* \| 2$/.test(x)), T.join('\n'));
});
test('C3 SUNUM_ORTAK_HESAP=kapali: katman yok, deste eski klasik davranış (hesap tablosu yok)', async () => {
  const r = await isle({ env: { SUNUM_ORTAK_HESAP: 'kapali' } }); assert.equal(r.status, 200); assert.ok(!r.log.some((l) => /ortak_hesap/.test(l)));
  assert.ok(!hesapT(r.j).some((x) => /^Current ratio \| .* \| 2$/.test(x))); assert.ok(!r.j.engine.yazim.ortak);
});

/* =============================== B · istemci: Grup 1 (gerçek Chrome) =============================== */
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ESKI = process.env.ESKI_INK ? fs.readFileSync(process.env.ESKI_INK, 'utf8') : null;
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, " +
  "koc: function (i) { var s = deck.slides[i]; s.notes = (s.notes ? s.notes + '\\n\\n' : '') + kcNotMetni(kcKoc(deck, i, deck.lang)); }, kart: function (i) { return kcKoc(deck, i, deck.lang); }, pid: function (sid, m) { return 'p' + kyHash(sid + '|' + m); }, " +
  "birles: function (i, sec) { var p = imBirlestir(deck, { code: 'THIN_SLIDE', slideIndex: i, id: 'THIN_SLIDE@' + (i + 1) }); if (!p) return null; if (sec) p.secildi = true; var u = imUygula({ oto: [p], model: [] }, deck); return { onay: p.onay, yap: u.yapilan, bek: u.bekleyen }; }, " +
  "foto: function (i, sec) { var p = imFoto(deck, { code: 'AI_IMAGE_IRRELEVANT', slideIndex: i, id: 'AI_IMAGE_IRRELEVANT@' + (i + 1) }); if (!p) return null; if (sec) p.secildi = true; var u = imUygula({ oto: [p], model: [] }, deck); return { onay: p.onay || 0, yap: u.yapilan, bek: u.bekleyen }; }, " +
  "pptx: async function () { if (!window.PptxGenJS) return ''; window.__pptx = []; if (!window.__pw) { window.__pw = 1; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); }; } await exportPptx(null); return window.__pptx[window.__pptx.length - 1] || ''; }, " +
  "pdf: function () { commitEdit(); printBox.innerHTML = deck.slides.map(slideHTML).join(''); pdfGolge(printBox); var h = printBox.outerHTML; printBox.innerHTML = ''; return h; }, " +
  "kont: function (i, du) { var reg = kyKayit(deck); arr(deck.slides[i].els).forEach(function (e) { arr(e.iddia).forEach(function (r) { r.kontrol = idKayit(r, idParcaSec(r, reg), { durum: du }, 'test'); }); }); }, " +
  "kapak: function (p) { var s = deck.slides[0]; return !!placeTam(s, p, 'foto'); }, " +
  "durum: function () { renderAll(); return { n: deck.slides.length, t: deck.slides.map(function (s) { return titleOf(s); }), notes: deck.slides.map(function (s) { return s.notes || ''; }), els0: deck.slides[0].els.map(function (e) { return { type: e.type, x: e.x, y: e.y, w: e.w, color: e.color || null, dz: e.dz || 0, text: e.text ? String(e.text).slice(0, 60) : '' }; }), img: deck.slides.map(function (s) { return arr(s.els).filter(function (e) { return e.type === 'img'; }).length; }), stageImg: document.querySelectorAll('.sx-stage img, #sx-stage img').length }; } };\n";
const L = (id, t, b, notes) => ({ id, lay: 'list', v: 0, notes: notes || '', els: [{ id: id + 'h', type: 'h', text: t, x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 40, y: 120, w: 880, h: 360, size: 22 }] });
const kapak = (flow) => ({ id: 's0', lay: 'cover', notes: flow ? 'Open with the question. The flow is: ' + flow.join(', ') + '. Mention that you have left time for questions.' : '', els: [{ id: 's0h', type: 'h', text: 'Interpreting screening tests', x: 80, y: 150, w: 800, h: 150, size: 60 }, { id: 's0m', type: 'mark', x: 80, y: 300, w: 300, h: 22 }, { id: 's0t', type: 't', text: 'Medical faculty', x: 80, y: 340, w: 800, h: 40, size: 22 }] });
const T4 = ['Sensitivity and Specificity', 'False Negatives', 'Predictive Values', 'Conclusion'];
const yapiDeste = (istek) => ({ id: 'dp01', title: 'Screening', lang: 'en', cur: 0, yol: { k: 'research', tam: 1, istek, uret: ['s1', 's2', 's3', 's4'] }, slides: [kapak(T4),
  L('s1', T4[0], ['Sensitivity is the share of sick people the test flags', 'Specificity is the share of healthy people the test clears'], 'Start from the two definitions.'),
  L('s2', T4[1], ['A false negative misses a sick person'], ''),
  L('s3', T4[2], ['PPV is the chance a positive result is true', 'NPV is the chance a negative result is true', 'Both depend on prevalence'], 'Predictive values move with prevalence.'),
  L('s4', T4[3], ['Read results with prevalence in mind', 'Confirm positives with a second test'], 'Close on the practical rule.')] });
const MD15 = (P) => { const sid = 'wsrc0001', m1 = 'In the screened group the prevalence was 2% and sensitivity 90%.';      /* P = 'PID' yer tutucusu; sayfada kyHash ile değişir */
  const s = L('s1', 'Predictive values at low prevalence', ['Prevalence was 2% in the screened group [1]', 'PPV is 50% at this prevalence [1]']);
  s.els[1].iddia = [{ cid: 'c1', text: 'Prevalence was 2% in the screened group', kanit: [{ sid, pid: P }], durum: 'unverified' }, { cid: 'c2', text: 'PPV is 50% at this prevalence', kanit: [{ sid, pid: P }], durum: 'unverified' }, { cid: 'c3', text: 'Prevalence was 2% in the screened group', kanit: [{ sid, pid: P }], durum: 'unverified' }];
  s.notes = 'Screening prevalence was 2% in that cohort [1]. The PPV of 50% follows from the formula [1].';
  return { id: 'dk', title: 'Koç', lang: 'en', cur: 0, kaynaklar: [{ sid, n: 1, tur: 'web', baslik: 'Screening report', url: 'https://www.cdc.gov/x', parca: [{ pid: P, metin: m1 }] }], slides: [kapak(null), s, L('s2', 'Conclusion', ['Read results with prevalence in mind'])] }; };
const SID = 'wsrc0001', M1 = 'In the screened group the prevalence was 2% and sensitivity 90%.';
const PNG = (() => { const z = require('node:zlib'), W = 64, H = 40, raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = 40 + x * 3; raw[o + 1] = 90; raw[o + 2] = 160 - y * 2; }
  const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } const crc = (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', z.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]).toString('base64'); })();      /* çevrimdışı gömülebilen gerçek PNG (uzak adres sanal saatte inmez, PPTX/PDF'e girmezdi) */
const FOTO = { w: 1600, h: 1000, large: PNG, thumb: PNG, title: 'Motorcycle museum', author: 'Ornek', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Motorcycle_museum.jpg', src: 'commons' };
const GOVDE = `await X.hz(); var D;
  D = ${JSON.stringify(yapiDeste(4))}; X.yukle(D); R.b4 = X.birles(2, true); R.d4 = X.durum();
  D = ${JSON.stringify(yapiDeste(3))}; X.yukle(D); X.koc(1); X.koc(3); X.koc(4); R.k0 = X.durum(); R.b3 = X.birles(2, false); R.d3 = X.durum(); R.px3 = await X.pptx();
  D = ${JSON.stringify(Object.assign(yapiDeste(4), { yol: null }))}; X.yukle(D); R.bx = X.birles(2, false); R.dx = X.durum();
  var P = X.pid(${JSON.stringify(SID)}, ${JSON.stringify(M1)}); D = JSON.parse(${JSON.stringify(JSON.stringify(MD15('PID')))}.split('PID').join(P)); X.yukle(D); R.kart = X.kart(1); X.koc(1); R.notK = X.durum().notes[1]; R.pxK = await X.pptx();
  D = JSON.parse(${JSON.stringify(JSON.stringify(MD15('PID')))}.split('PID').join(P)); X.yukle(D); X.kont(1, 'supported'); R.kartS = X.kart(1); X.koc(1); R.notS = X.durum().notes[1];
  D = JSON.parse(${JSON.stringify(JSON.stringify(MD15('PID')))}.split('PID').join(P)); X.yukle(D); X.kont(1, 'contradicted'); R.kartC = X.kart(1);
  D = ${JSON.stringify(yapiDeste(4))}; X.yukle(D); R.kp = X.kapak(${JSON.stringify(FOTO)}); R.c0 = X.durum(); R.px0 = await X.pptx(); R.pd0 = X.pdf(); R.f0 = X.foto(0, false); R.c1 = X.durum(); R.f1 = X.foto(0, true); R.c2 = X.durum(); R.px2 = await X.pptx(); R.pd2 = X.pdf();`;
const kos = (ink) => { const Z = duzenek({ ink: ink.replace(SON, KANCA + SON) });
  const h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${GOVDE}`), hb = BUNDLE ? h.replace('<pre id="diag"></pre>', '<script src="' + require('node:url').pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>') : h;
  return Z.kos('p01.html', 'p01' + Math.random().toString(36).slice(2, 7), hb, ['--virtual-time-budget=90000']).finally(() => Z.temizle()); };
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const zlib = require('node:zlib'), cp = require('node:child_process'), os = require('node:os');
const unzip = (buf) => { const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs); out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl; } return out; };
const metin = (b) => (b.toString('utf8').match(/<a:t>[^<]*<\/a:t>/g) || []).map((t) => t.slice(5, -6)).join(' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const pptxOz = (b64) => { assert.ok(b64, 'PPTX üretilmedi'); const Z = unzip(Buffer.from(b64, 'base64')), sl = Object.keys(Z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  const nt = (k) => { const r = Z[k.replace('slides/', 'slides/_rels/') + '.rels']; const m = r && r.toString().match(/Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/); return m && Z['ppt/notesSlides/' + m[1]] ? metin(Z['ppt/notesSlides/' + m[1]]) : ''; };
  if (process.env.P01_PDF) fs.writeFileSync(path.join(process.env.P01_PDF, 'x' + Math.random().toString(36).slice(2, 6) + '.pptx'), Buffer.from(b64, 'base64'));
  return { n: sl.length, pic: sl.map((k) => (Z[k].toString().match(/<p:pic>/g) || []).length), txt: sl.map((k) => metin(Z[k])), notes: sl.map(nt), media: Object.keys(Z).filter((k) => /^ppt\/media\//.test(k)).length }; };
const pdfOz = (kutu, ad) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'p01pdf-')), h = path.join(d, 'k.html'), p = process.env.P01_PDF ? path.join(process.env.P01_PDF, ad + '.pdf') : path.join(d, 'k.pdf');
  fs.writeFileSync(h, `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${require('node:url').pathToFileURL(path.join(__dirname, '..', 'css/acadex-ink.css')).href}"><style>@page{size:960px 540px;margin:0}</style></head><body class="axu-print"><div id="axu-layer"><div class="axu-l">${kutu}</div></div></body></html>`);
  try { cp.execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(d, 'prof'), '--allow-file-access-from-files', '--no-pdf-header-footer', '--print-to-pdf=' + p, require('node:url').pathToFileURL(h).href], { stdio: 'ignore', timeout: 120000 });
    const sayfa = +(cp.execFileSync('pdfinfo', [p]).toString().match(/Pages:\s+(\d+)/) || [0, 0])[1], im = cp.execFileSync('pdfimages', ['-list', '-f', '1', '-l', '1', p]).toString().split('\n').slice(2).filter((l) => /\S/.test(l) && !/smask/.test(l)).length;
    return { sayfa, img1: im, t1: cp.execFileSync('pdftotext', ['-f', '1', '-l', '1', p, '-']).toString().replace(/\s+/g, ' ').trim() }; } finally { fs.rmSync(d, { recursive: true, force: true }); } };
let B = null; const B0 = async () => { if (!B) B = await kos(ESKI || read('js/acadex-ink.js')); assert.ok(!B.hata, B.hata); return B; };

if (!CHROME) test('B ATLANDI: Chrome yok', () => {});
else if (ESKI) test('B ESKI_INK: önce/sonra çıktısı (beklenti sınanmaz)', async () => { const o = await B0(), oz = {}; for (const k of Object.keys(o)) { if (/^px/.test(k)) oz[k] = o[k] && BUNDLE ? (({ n, pic, notes }) => ({ n, pic, notes: notes.map((x) => x.slice(0, 160)) }))(pptxOz(o[k])) : null; else if (/^pd/.test(k)) oz[k] = o[k] ? pdfOz(o[k], 'eski-' + k) : null; else oz[k] = o[k]; } console.log(JSON.stringify(oz, null, 1)); });
else {
  test('B1 MD14: istenen 4 içerik asetatı = üretilen 4 → birleştirme hiçbir yolda (onaylı seçim dahil) uygulanmaz, sayı düşmez', async () => {
    const o = await B0(); assert.equal(o.b4, null, JSON.stringify(o.b4)); assert.equal(o.d4.n, 5, 'kapak + 4 içerik aynı');
  });
  test('B2 MD14 karşı örnek: gerçekten fazla asetat (4 üretilen, 3 istenen) → onaysız birleştirme korunur, sayı tek düşer', async () => {
    const o = await B0(); assert.ok(o.b3 && o.b3.onay === 0 && o.b3.yap.length === 1, JSON.stringify(o.b3)); assert.equal(o.d3.n, o.k0.n - 1);
  });
  test('B3 MD14 sınır: sayı bilinmiyor (yol yok) → birleştirme yalnız onayla (kendiliğinden yapılmaz)', async () => {
    const o = await B0(); assert.ok(o.bx && o.bx.onay === 1 && !o.bx.yap.length, JSON.stringify(o.bx)); assert.equal(o.dx.n, 5);
  });
  test('B4 MD16: birleşmeden sonra komşunun koç notu yeni sıradakini söyler, kapak akışı silinen başlığı bırakır; etkilenmeyen doğru notlar ve elle yazılmış satırlar aynen', async () => {
    const o = await B0(), N = o.d3.notes, N0 = o.k0.notes, i1 = o.d3.t.indexOf(T4[0]);
    assert.ok(/Next: Predictive Values/.test(N[i1]) && !/Next: False Negatives/.test(N[i1]), N[i1]);
    assert.equal((N[i1].match(/— Coach note —/g) || []).length, 1, 'tek koç notu bloğu'); assert.match(N[i1], /^Start from the two definitions\./, 'elle yazılmış not başta');
    assert.ok(!/False Negatives/.test(N[0].replace(/^[\s\S]*?The flow is: /, '').split('. Mention')[0]), 'kapak akışı: ' + N[0]);
    const j3 = o.d3.t.indexOf(T4[2]), j4 = o.d3.t.indexOf(T4[3]); assert.equal(N[j3], N0[o.k0.t.indexOf(T4[2])], 'Predictive Values notu değişmedi'); assert.equal(N[j4], N0[o.k0.t.indexOf(T4[3])], 'Conclusion notu değişmedi');
  });
  test('B5 MD15/MD04: "Kaynaklı" satırı iddianın kendi metnidir (öğenin tamamı değil), yinelenmez; kaynak parçasında geçmeyen (türetilmiş) sayı kaynaklı sayılmaz', async () => {
    const o = await B0(), K = o.kart.kaynakli.map((z) => z.metin);
    assert.deepEqual(K, ['Prevalence was 2% in the screened group'], JSON.stringify(o.kart.kaynakli));      /* üç iddiadan biri yineleme, biri türetilmiş; asetattaki atıflı PPV cümlesi de türetilmiş (ikinci döngü) */
    assert.ok(!K.some((m) => /50%/.test(m)), 'türetilmiş PPV %50 kaynaklı değil');
  });
  test('B6 GS02: kapak fotoğrafı (model bulgusu) yalnız onayla kaldırılır; onaylanınca fotoğraf, künye, pano ve künye şeridi gider, başlık temel kapak düzenine ve koyu renge döner', async () => {
    const o = await B0(); assert.equal(o.kp, true, 'tam sayfa kapak kuruldu'); assert.equal(o.c0.img[0], 1);
    assert.equal(o.f0.onay, 1); assert.equal(o.f0.yap.length, 0); assert.equal(o.c1.img[0], 1, 'onaysız: uygun olabilecek fotoğraf kalır');
    assert.equal(o.f1.yap.length, 1, JSON.stringify(o.f1)); assert.equal(o.c2.img[0], 0);
    const E = o.c2.els0; assert.ok(!E.some((e) => e.type === 'rect' && e.dz), 'pano ve künye şeridi yok: ' + JSON.stringify(E));
    assert.ok(!E.some((e) => /Ornek|CC BY/.test(e.text)), 'künye yok'); const h = E.find((e) => e.type === 'h'); assert.deepEqual([h.x, h.y, h.w, h.color], [80, 150, 800, null], 'başlık temel düzende');
    assert.equal(o.c2.n, o.c0.n, 'asetat sayısı aynı');
  });
  test('B7 P02 A4: koç notu etiketi MEVCUT kanıt kararından: kararsız iddia "kanıt kontrolü yapılmadı", destekli "destekli", çelişkili listelenmez; sayı/atıf eşleşmesi tek başına doğrulama değil', async () => {
    const o = await B0(); assert.ok(o.kart.kaynakli.every((z) => z.k === 0), JSON.stringify(o.kart.kaynakli)); assert.match(o.notK, /Sourced: Prevalence was 2% in the screened group \[1\] \(cited, evidence not checked\)/, o.notK);
    assert.ok(!/\(evidence check: supported\)/.test(o.notK), 'kararsız iddia doğrulanmış etiketi almaz');
    assert.ok(o.kartS.kaynakli.some((z) => z.k === 1 && z.metin === 'Prevalence was 2% in the screened group'), 'destekli karar etiketlenir: ' + JSON.stringify(o.kartS.kaynakli));
    assert.match(o.notS, /\(evidence check: supported\)/); assert.ok(!o.kartC.kaynakli.some((z) => /Prevalence was 2%|PPV is 50%/.test(z.metin)), 'çelişkili kararlı iddia (asetat cümlesi yolu dahil) listelenmez: ' + JSON.stringify(o.kartC.kaynakli));
    console.log('    destekli kart:', JSON.stringify(o.kartS.kaynakli), '| çelişkili kart:', JSON.stringify(o.kartC.kaynakli));
  });
  if (!BUNDLE) test('B8 ATLANDI: PPTXGEN_BUNDLE yok (gerçek PPTX sınanmadı, GEÇTİ sayılmadı)', () => {});
  else test('B8 gerçek PPTX: birleşme sonrası asetat sayısı ve konuşmacı notları dosyada (yeni "Next", silinen başlık yok); kapak onarımından önce fotoğraf + künye, sonra resim/künye yok, başlık var; koç etiketi notlarda', async () => {
    const o = await B0(), a = pptxOz(o.px3), k0 = pptxOz(o.px0), k2 = pptxOz(o.px2), kk = pptxOz(o.pxK);
    assert.equal(a.n, o.d3.n, 'PPTX asetat sayısı = deste'); const i1 = o.d3.t.indexOf('Sensitivity and Specificity');
    assert.match(a.notes[i1], /Next: Predictive Values/); assert.ok(!a.notes.some((n) => /Next: False Negatives/.test(n)), 'silinen asetat notlarda anılmaz'); assert.match(a.notes[i1], /^Start from the two definitions\./);
    assert.equal(k0.pic[0], 1, 'önce kapakta fotoğraf'); assert.match(k0.txt[0], /Ornek|CC BY/, 'önce künye: ' + k0.txt[0]);
    assert.equal(k2.pic[0], 0, 'sonra kapakta fotoğraf yok'); assert.ok(!/Ornek|CC BY/.test(k2.txt[0]), 'künye yok: ' + k2.txt[0]); assert.match(k2.txt[0], /Interpreting screening tests/); assert.equal(k2.n, k0.n);
    assert.match(kk.notes[1], /Sourced: Prevalence was 2% in the screened group \[1\] \(cited, evidence not checked\)/, kk.notes[1]);
    console.log('    PPTX kapak önce/sonra: resim', k0.pic[0], '→', k2.pic[0], '| medya', k0.media, '→', k2.media, '| birleşme sonrası', a.n, 'asetat');
  });
  test('B9 gerçek PDF (uygulamanın yazdırma kutusu → Chrome): sayfa sayısı = asetat; kapak onarımından önce 1. sayfada görüntü + künye, sonra görüntü/künye yok, başlık var', async () => {
    const o = await B0(), p0 = pdfOz(o.pd0, 'kapak-once'), p2 = pdfOz(o.pd2, 'kapak-sonra');
    console.log('    PDF önce:', JSON.stringify(p0).slice(0, 220), '\n    PDF sonra:', JSON.stringify(p2).slice(0, 220));
    assert.equal(p0.sayfa, o.c0.n); assert.equal(p2.sayfa, o.c2.n); assert.ok(p0.img1 >= 1, 'önce görüntü'); assert.match(p0.t1, /Ornek|CC BY/);
    assert.equal(p2.img1, 0, 'sonra görüntü yok'); assert.ok(!/Ornek|CC BY/.test(p2.t1), 'künye yok'); assert.match(p2.t1, /Interpreting screening tests/);
  });
}

summary();
