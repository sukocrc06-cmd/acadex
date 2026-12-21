/* ==========================================================================
   ACADEX — #95-R4 B02: ORTAK HEDEFLİ EK ÇAĞRI BÜTÇESİ, UÇTAN UCA (tests/sunum-95r4-b02.js)

   Codex (final denetim B02-B): üretim başına hedefli ek sağlayıcı denemesi en çok 2 olmalıydı; imTekAsetat Gemini 1 + Groq 1 harcadıktan sonra
   imOtoBasla → imModel → 'toplu_onar' 1–2 deneme daha yapabiliyordu. Bu dosya gerçek Chrome'da gerçek istemciyi (imOtoBasla → imTekAsetat → imModel)
   yerel HTTP'de koşan GERÇEK sunum-research işleyicisine bağlar (Deno.serve taklidi, 84-motor/H7 ile aynı düzen); taklit olan yalnız sağlayıcılardır
   (Gemini/Groq/Tavily). Bilet gerçek bir araştırma üretiminden alınır (engine.ek, üretimin örnek içi kaydı). Sağlayıcı HTTP istekleri eylem başına
   sayılır (AsyncLocalStorage); ana yazım ve üretimin kendi çağrıları hedefli bütçeden AYRI raporlanır.
     RC §5 (17.12, BİLEREK değişen sözleşme): teslim öncesi otomatik akış hedefli model isteği HİÇ atmaz (tek asetat ve toplu onarım ertelenir; yerel onarımlar
     sürer). Tek asetat öğrencinin panel tıklamasıyla ("Eksik bölümü oluştur") gider; bütün doğrulamalar o yoldan sınanır.
     E1 otomatik akış: istek 0, hak 0; panel → Gemini 503 → Groq tek asetat = 1 hak (FIX-03); E3 biletli doğrudan istek: kalan 1 hakla gider, sonraki çağrısız "butce".
     E2 aynı, Gemini tek asetatı başarır (1 sağlayıcı denemesi).
     E-M mutasyon: eski teslim öncesi çağrılar (tek asetat + toplu onarım) geri gelirse E1'in "otomatik akışta istek yok" denetimi düşer.
   NE SINAMAZ: canlı Gemini/Groq; örnekler arası dağıtık sayaç (kapsam dışı). Chrome yoksa ATLANDI (geçti sayılmaz).
   ========================================================================== */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const http = require('node:http');
const { AsyncLocalStorage } = require('node:async_hooks');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const fs = require('node:fs'), zlib = require('node:zlib'), { pathToFileURL } = require('node:url');
const BUNDLE = [process.env.PPTXGEN_BUNDLE].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const BAYAT = read('tests/sunum-93-bayat.js'), cutB = (a, b) => { const i = BAYAT.indexOf(a), j = BAYAT.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim: ' + a); return BAYAT.slice(i, j); };
const unzip = new Function('zlib', 'assert', 'return (' + cutB('const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlib, assert);
const xmlMetin = new Function('return (' + cutB('const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();
const notXml = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return Object.keys(z).filter((k) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | '); };
const govXml = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | '); };

const SRV = ts.transpileModule(readSource('supabase/functions/sunum-research/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const B413 = require('./fixtures/benchmark-v1-413.json');
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }), json: async () => ({}), headers: { get: () => null } });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }), headers: { get: () => null } });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });

/* 84-motor R4 ile aynı tarama üretimi: düşen plan öğesi p2 "Limitations of screening tests" */
const TX = 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures. Low prevalence lowers the positive predictive value even when specificity is 95%. Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Screening programmes also need trained staff and follow-up capacity in every region.';
const SR = [{ id: 1, title: 'CDC screening basics', url: 'https://www.cdc.gov/screening/basics', site: 'cdc.gov', date: '2024', text: TX + ' ' + TX.replace(/Screening/g, 'Population screening'), snippet: TX },
  { id: 2, title: 'WHO screening programmes', url: 'https://www.who.int/screening', site: 'who.int', date: '2023', text: 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime. Organised screening programmes invite people at regular intervals.', snippet: 'Organised screening' }];
const YAZ = { title: 'Medical screening', cover_image: { q: '', entity: '' }, slides: [
  { title: 'What screening does', kind: 'list', bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', 'Low prevalence lowers the positive predictive value even when specificity is 95% [1]'], notes: 'n', src: [1], role: 'definition' },
  { title: 'Limitations of screening tests', kind: 'list', bullets: [], notes: 'n', src: [1], role: 'critique' },
  { title: 'Organised programmes', kind: 'list', bullets: ['Organised screening programmes invite people at regular intervals [2]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: 'n', src: [2], role: 'evidence' }] };
const URET = Object.assign({}, B413['21'].govde, { topic: 'Limitations of medical screening tests', instructions: '', language: 'en', meaningCheck: false, expandNotes: false });
const TA_OK = JSON.stringify({ ok: true, bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: 'Explain why screening has limits even when the tests themselves work well.' });
/* toplu onarım yanıtı: her işin hedef metnini kısaltır (yeni sayı yok) */
const TO_YANIT = (us) => { const j = JSON.parse(us); return JSON.stringify({ repairs: j.jobs.map((x) => ({ job: x.job, issue_code: x.issue.code, proposal_type: 'wording_only', targets: x.targets.map((t) => ({ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: t.text.replace(' aslında', '').replace(' ayrıntılı biçimde', '').replace(' ve hangi işlerin sonraya kaldığını', '') })), evidence: [], preserved_facts: [], added_facts: [], reason: 'kısa', limitations: [] })) }); };

const sunucuKur = (kip) => {
  const ALS = new AsyncLocalStorage(), say = {}, istek = [], log = [];
  const say1 = (k) => { const a = ALS.getStore() || '?'; say[a] = say[a] || {}; say[a][k] = (say[a][k] || 0) + 1; };
  const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' };
  const f = async (url, init) => { url = String(url); const a = ALS.getStore() || '?';
    if (/api\.tavily\.com/.test(url)) { say1('tavily'); return { ok: true, status: 200, json: async () => ({ results: SR.map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) }; }
    if (/generativelanguage/.test(url)) { say1('gemini'); const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join('');
      if (a === 'research') return /SOURCES:/.test(us) ? gm(JSON.stringify(YAZ)) : hataY(404);
      if (a === 'asetat_uret') return kip.tekGemini === 'ok' ? gm(kip.tekYanit || TA_OK) : hataY(503);
      if (a === 'toplu_onar') return gm(TO_YANIT(us));
      return hataY(404); }
    if (/api\.groq\.com/.test(url)) { say1('groq'); const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
      if (a === 'research') return /web research/i.test(sys) ? gq(JSON.stringify(B413['21'].arama)) : gq('{}');
      if (a === 'asetat_uret') return gq(TA_OK);
      if (a === 'toplu_onar') return gq(TO_YANIT(us));
      return gq('{}'); }
    say1('dis'); return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-capraz', is_anonymous: false } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const cagir = async (b) => { const lg = console.log, w = console.warn, e = console.error; console.log = (...x) => log.push(x.join(' ')); console.warn = console.log; console.error = console.log;
    try { const g = JSON.parse(b), a = String(g && g.action || '?'); istek.push({ action: a, oto: g && g.oto, butce: g && g.butce, bilet: !!(g && g.bilet) });
      const x = await ALS.run(a, () => h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: b }))); return { st: x.status, j: await x.json().catch(() => null) }; }
    finally { console.log = lg; console.warn = w; console.error = e; } };
  const srv = http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end();
    const r = await cagir(b); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(r)); }); });
  return { srv, say, istek, cagir, log };
};

/* deste: gerçek üretimin kaynakları (sunucunun döndürdüğü parça metni) + düşen plan öğesi + bilet; bir asetatta model işi (uzun madde), bir asetatta yerel onarım (taşma) */
const kyH = new Function(read('js/acadex-ink.js').match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const UZUN = 'Bu uzun madde aslında ekibin haftalık planlama toplantılarında hangi işlerin öncelikli olduğunu ve hangi işlerin sonraya kaldığını ayrıntılı biçimde anlatan bir açıklama cümlesidir ve bu yüzden asetatta tek başına çok yer kaplıyor';
/* ters: #95-R4H B02 meşru yeniden numaralama: baskı numarası (n) kanonik kimlikten (kid = sources[].id) farklı; kaynakça ve gövde atıfları baskı numarasıyla */
const desteKur = (j, ters) => { const bn = (id) => ters ? j.sources.length + 1 - id : id;
  const kaynaklar = j.sources.map((s) => { const sid = 'w' + kyH(s.url); return { sid, n: bn(s.id), kid: s.id, tur: 'web', url: s.url, baslik: s.title, site: s.site, tarih: s.date, erisim: '2026', apa: 'APA ' + s.id, ref: null, kalite: { guvenilir: true, sendika: null },
    parca: (s.parca || []).map((p) => ({ pid: 'p' + kyH(sid + '|' + p.metin), metin: p.metin, yer: null, tur: 'pasaj' })) }; });
  const L = (id, t, b, ek) => Object.assign({ id, lay: 'list', v: 0, notes: 'This slide explains ' + t.toLowerCase() + ' for the audience in plain words.', els: [H(id, t), Object.assign({ id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 })] }, ek || {});
  const S = [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Medical screening')] },
    { id: 'm0', lay: 'list', notes: 'Overview of the topics in this talk.', els: [H('m0', 'Giriş'), { id: 'm0u', type: 'ul', text: Array.from({ length: 9 }, (_, i) => 'Taşan madde ' + (i + 1) + ' biraz uzun bir satır olarak yazıldı').join('\n'), x: 40, y: 120, w: 420, h: 140, size: 28 }] },
    L('m1', 'Planlama', [UZUN, 'Kısa ikinci madde']),
    L('m2', 'Organised programmes', ['Organised screening programmes invite people at regular intervals [' + bn(2) + ']', 'Programmes need trained staff']),
    L('m3', 'Sensitivity defined', ['Sensitivity is the share of sick people who test positive', 'High sensitivity rules disease out when negative']),
    { id: 'kc', lay: 'refs', notes: '', els: [H('kc', 'References'), { id: 'kcu', type: 'ul', text: ters ? '[1] APA 2\n[2] APA 1' : '[1] APA 1\n[2] APA 2', x: 70, y: 150, w: 820, h: 340, size: 18 }] },
    { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }];
  return { id: 'd-b02', title: 'Medical screening', lang: 'en', cur: 0, kaynaklar, slides: S,
    yol: { k: 'research', tam: 1, istek: S.length + 1, uret: S.map((s) => String(s.id)), dusen: j.engine.sayi.dusen, ekBilet: j.engine.ek } };
};

const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = async (kip, ink) => {
  const S = sunucuKur(kip); await new Promise((r) => S.srv.listen(0, '127.0.0.1', r));
  try {
    const g = await S.cagir(JSON.stringify(Object.assign({ action: 'research' }, URET))); assert.equal(g.st, 200, JSON.stringify(g.j).slice(0, 200));
    assert.ok(g.j.engine.ek && g.j.engine.sayi.dusen.length, 'üretim bileti + düşen öğe'); const uretim = JSON.parse(JSON.stringify(S.say)); Object.keys(S.say).forEach((k) => delete S.say[k]); S.istek.length = 0;
    const D = desteKur(g.j, kip.ters), Z = duzenek({ ink: (ink || read('js/acadex-ink.js')).replace(SON, KANCA + SON) });
    let sayfaH = null;
    const govde = `var X = window.__X, port = ${S.srv.address().port};
      var xhr = function (body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
      window.supabaseClient.functions.invoke = function (name, opt) { if (name !== 'sunum-research') return Promise.resolve({ data: null, error: new Error('yok') }); var bd = (opt && opt.body) || {}; window.__inv.push({ a: bd.action, faz: window.__faz, oto: bd.oto || 0 }); return xhr(bd).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : { data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError', context: { status: r.st || 503 } }) }; }); };
      window.__inv = []; window.__faz = 'oto';
      await sakin(); X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(D))}) + '); renderAll(); 1'); await bekle(600);
      var o = {}; o.q0 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })'); o.plan = X.ic('(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); return { oto: P.oto.map(function (p) { return p.tur; }), model: P.model.map(function (p) { return p.x.code; }) }; })()');
      var is0 = X.ic('(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); var g = P.model[0] && Object.assign({}, P.model[0].I.govde); if (g) { delete g.action; delete g.v; delete g.dil; } return g || null; })()');
      X.ic('imOtoBasla(deck); 1'); for (var k = 0; k < 600 && X.ic('imOtoIs'); k++) await bekle(50); await bekle(400);
      /* RC §5: teslim öncesi akış hedefli model isteği atmaz (öğrenci hakkı harcanmaz); düşen bölüm ve model işi ertelenir */
      o.oto = { inv: window.__inv.filter(function (x) { return x.faz === 'oto'; }).map(function (x) { return x.a; }), ek: X.ic('deck.yol.ekCagri || 0'), ertele: X.ic('deck.yol.tekErtele || 0'), otoIs: X.ic('deck.yol.otoIs || null'), yap: X.ic('(imRapor.get(deck) || {}).yapilan || []'), n: X.ic('deck.slides.length') };
      /* öğrencinin yolu: panelde "Eksik bölümü oluştur" (gerçek tıklama → imTekAsetat → önizleme → [data-im-yo-uygula] → imBolumUygula) */
      window.__faz = 'elle'; X.ic('openAudit(); 1'); await bekle(300); var bE = document.querySelector('[data-im-ek="0"]'); o.dugme = bE ? bE.textContent : null;
      if (bE) { bE.click(); for (var k2 = 0; k2 < 160 && !document.querySelector('[data-im-ek-pv], [data-im-ek-red]'); k2++) await bekle(50); }
      var rdE = document.querySelector('[data-im-ek-red]'); o.elleRed = rdE ? rdE.getAttribute('data-im-ek-red') : null; var uE = document.querySelector('[data-im-ek-pv]') ? document.querySelector('[data-im-yo-uygula]') : null; if (uE) { uE.click(); await bekle(400); }
      o.elleMsg = X.ic('imS && imS.yo && imS.yo.r ? imS.yo.r.msg : null'); window.__faz = 'sonra';
      o.tekSl = X.ic('(function () { var s = deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; })[0]; return s ? { txt: arr(s.els).map(function (e) { return e.text || ""; }).join("\\\\n"), not: s.notes, src: s.src } : null; })()');
      o.pdf = X.ic('deck.slides.map(slideHTML).join(" ")').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
      o.n = X.ic('deck.slides.length'); o.yeni = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; }).length'); o.ek = X.ic('deck.yol.ekCagri || 0'); o.red = o.elleRed;
      o.yap = [].concat(X.ic('(imRapor.get(deck) || {}).yapilan || []'), o.elleMsg ? [o.elleMsg] : []); o.q1 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })');
      /* E3: istemci sayacı elle sıfırlanır (iade/manipülasyon) ve biletli istek doğrudan gönderilir (güncel istemci bunu otomatik akışta GÖNDERMEZ, RC §5): sunucu sayacı
         esastır. Öğrencinin tek işlemi 1 hak kullandı → ilk doğrudan istek kalan 1 hakla gider, ikincisi çağrısız "butce" */
      X.ic('deck.yol.ekCagri = 0; 1'); window.__is0 = is0; window.__faz = 'e3'; var e3i = 'fn("sunum-research", { action: "toplu_onar", v: 1, dil: "tr", oto: 1, bilet: deck.yol.ekBilet, butce: 2, isler: [window.__is0] }, 20000)';
      var g = await X.ic(e3i); o.e3 = { durum: g && g.durum, kalan: g && g.kalan }; var g2 = await X.ic(e3i); o.e3b = { durum: g2 && g2.durum, kalan: g2 && g2.kalan };
      /* #95-R4H B01: gerçek PPTX (konuşmacı notu XML dahil) + geri al / yinele: reddedilen not hiçbir adımda geri gelmez */
      if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (q) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return q && q.fileName; }); };
        try { await X.ic('exportPptx(null)'); } catch (e) { o.pptxHata = String(e && e.message || e); } o.pptx = window.__pptx[window.__pptx.length - 1] || null; }
      var notlar = function () { return X.ic('deck.slides.map(function (s) { return String(s.notes || ""); }).join(" | ")'); };
      o.notlar = [notlar()]; var adim = X.ic('undoS.length'); for (var u = 0; u < adim; u++) { X.ic('undo(); 1'); o.notlar.push(notlar()); } for (var v = 0; v < adim; v++) { X.ic('redo(); 1'); o.notlar.push(notlar()); }
      o.tekSl2 = X.ic('(function () { var s = deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; })[0]; return s ? { not: s.notes } : null; })()'); R.o = o;`;
    sayfaH = Z.sayfa('ok', 1, 0, govde); if (kip.pptx && BUNDLE) sayfaH = sayfaH.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    const r = await Z.kos('b02.html', 'b02' + Math.random().toString(36).slice(2, 7), sayfaH, ['--virtual-time-budget=180000']).finally(() => Z.temizle());
    assert.ok(!r.hata, r.hata); return { o: r.o, say: S.say, istek: S.istek, uretim };
  } finally { S.srv.close(); }
};
const hedefli = (say) => ['asetat_uret', 'toplu_onar'].reduce((t, a) => t + ((say[a] || {}).gemini || 0) + ((say[a] || {}).groq || 0), 0);

/* #95-R4H §1 taDogrula sınırı: sunucu sayısız olgusal notu sınamaz; istemci tek kapıdır. Veri akışı (kaynak metninden): asetat_uret yanıtı yalnız imTekAsetat
   okur; not yalnız imTekNot geçerse (notRed boş) döner; desteye yalnız imBolumUygula 'hazir' yoluyla yazılır; deste dışında yanıtı saklayan/tüketen yer yok.
   Kayıt (saveNow), paylaşım ve PPTX/PDF desteden okur → kapıdan geçmemiş not hiçbir yoldan çıkamaz. */
test('R4H2-AKIS asetat_uret notunun tek yolu: tek istek yeri, yanıt yalnız imTekAsetat\'ta, not imTekNot kapısından sonra, desteye yalnız imBolumUygula', () => {
  const ink = read('js/acadex-ink.js'), a = ink.indexOf('  var imTekAsetat = function'), b = ink.indexOf('  var imTekIddia = function'); assert.ok(a > 0 && b > a);
  assert.equal(ink.split("action: 'asetat_uret'").length, 2, 'tek istek yeri'); assert.equal(ink.split('imTekCagir || fn').length, 3, 'taşıma kancası iki yerde: asetat_uret isteği ve AC-2/AC-3 defter eylemleri (ekCagir: ek_onayla/ek_vazgec/ek_yenile/ek_bagla, sağlayıcı çağırmaz)'); assert.match(ink, /var ekCagir = function \(d, gv\) \{ return Promise\.resolve\(\)\.then\(function \(\) \{ return \(imTekCagir \|\| fn\)\('sunum-research', gv, IM_MS\); \}\); \};/);
  const dis = ink.slice(0, a) + ink.slice(b); assert.ok(!/\br\.slide\b|\bslide\.not\b|\.not_red\b/.test(dis), 'yanıt imTekAsetat dışında okunmuyor');
  const ic = ink.slice(a, b); assert.match(ic, /notRed = S\.not_red \? 'atif' : imTekNot\(not, N, kayN, B, K, dest\);/); assert.match(ic, /not: notRed \? '' : not, notRed: notRed \|\| null/);
  assert.equal((ic.match(/\bS\.not\b/g) || []).length, 2, 'S.not yalnız kapı satırında');
  /* ALE v2 (yuva sözleşmesi): v2 yanıtının tek okuma yeri imTek2'dir (aynı bölgede, imTekAsetat çağırır); modelin notu yine yalnız imTekNot kapısından geçerse döner */
  assert.match(ic, /var nr = V2\.not_red \? 'atif' : hedef \? null : imTekNot\(not, N, /);      /* REBUILD 01: yeni asetat yolunda not yine imTekNot'tan geçer; yeniden yazımda (hedef) dayanak sunucuda, hak düşmeden önce (ta2NotDayanak) */ assert.equal((ic.match(/\bV2\.not\b/g) || []).length, 2, 'V2.not yalnız kapı satırında'); assert.match(ic, /return \{ not: nr \? '' : not, red: nr \|\| null \};/);
  assert.match(ink, /y\.notes = is\.hazir && B\.not \? B\.not : is\.hazir \?/, 'desteye yazım yalnız kapıdan geçen B.not');
  assert.equal((ink.match(/hazir: h\b/g) || []).length, 1, 'hazir yalnız imTekAsetat sonucundan');
});

if (!CHROME) console.log('  ATLANDI  E1–E3 (gerçek Chrome yok). Bu testler GEÇTİ sayılmadı.');
else {
  /* MASTER V3 FIX-03 (BİLEREK değişen sözleşme): hak öğrenci İŞLEMİ başınadır. Tek asetatın Gemini 503 + Groq yedeği TEK hak harcar (eskiden 2: ardından otomatik
     onarım hiç gidemiyordu, canlı Faz 4 P1-4); otomatik toplu onarım ikinci hakla gider; E3 (istemci sayacı sıfırlanmış) sunucuda çağrısız "butce". Fiziksel ≤ 4. */
  const OTO_HEDEF = ['asetat_uret', 'toplu_onar', 'kanit_ara', 'icerik_onar', 'iddia_dogrula'];
  const otoBos = (o) => { assert.deepEqual(o.oto.inv.filter((a) => OTO_HEDEF.includes(a)), [], 'RC §5: teslim öncesi hedefli istek yok: ' + JSON.stringify(o.oto.inv));
    assert.deepEqual([o.oto.ek, o.oto.ertele], [0, 1], 'öğrenci hakkı harcanmadı, tek asetat ertelendi: ' + JSON.stringify(o.oto)); assert.ok(o.oto.otoIs && o.oto.otoIs.ertelenen >= 1 && o.oto.otoIs.cagri === 0, JSON.stringify(o.oto.otoIs));
    assert.ok(o.oto.yap.some((y) => /Asetat|Slide/.test(y)), 'yerel onarımlar teslim öncesi yapıldı: ' + JSON.stringify(o.oto.yap));
    assert.ok(o.dugme && /Limitations of screening tests/.test(o.dugme), 'panelde öğrencinin yolu: ' + o.dugme); };
  test('E1 RC §5 + FIX-03 uçtan uca: teslim öncesi akış istek atmaz, hak harcamaz (yerel onarımlar sürer); panelden tek asetat Gemini 503 → Groq = 1 hak; E3 biletli doğrudan istek kalan 1 hakla gider, sonraki çağrısız "butce"; fiziksel hedefli 3; ana üretim çağrıları ayrı', async () => {
    const r = await kos({ tekGemini: '503' }), o = r.o;
    assert.ok(o.plan.model.length >= 1, 'model işi var (eskiden otomatik toplu onarım adayı; şimdi ertelenir): ' + JSON.stringify(o.plan)); otoBos(o);
    assert.deepEqual([r.say.asetat_uret && r.say.asetat_uret.gemini, r.say.asetat_uret && r.say.asetat_uret.groq], [1, 1], 'tek asetat (panel): Gemini 503 + Groq');
    const tek = r.istek.filter((x) => x.action === 'asetat_uret'); assert.equal(tek.length, 1); assert.deepEqual([tek[0].bilet, tek[0].butce], [true, 2]);
    assert.equal(o.yeni, 1, 'düşen öğe eklendi'); assert.equal(o.ek, 1, 'öğrencinin tek işlemi = 1 hak');
    assert.equal(r.istek.filter((x) => x.action === 'toplu_onar').length, 2, 'yalnız E3\'ün iki doğrudan isteği (otomatik akış göndermedi): ' + JSON.stringify(r.istek));
    assert.ok(o.e3.durum && o.e3.durum !== 'butce' && o.e3.durum !== 'bilet', 'kalan 1 hak: ' + JSON.stringify(o.e3)); assert.deepEqual(o.e3b, { durum: 'butce', kalan: 0 }, 'E3: istemci sayacı sıfırlansa da sunucu tükenmiş bileti çağrısız reddeder');
    assert.equal(hedefli(r.say), 3, 'fiziksel hedefli deneme: tek asetat 2 + E3 1: ' + JSON.stringify(r.say));
    console.log('        ölçüm E1: üretim ' + JSON.stringify(r.uretim) + ' · otomatik ' + JSON.stringify(o.oto.inv) + ' · hedefli ' + JSON.stringify({ asetat_uret: r.say.asetat_uret, toplu_onar: r.say.toplu_onar || {} }));
  });
  test('E2 RC §5: teslim öncesi istek yok; panelden tek asetat Gemini başarılı (1 deneme, 1 hak); E3 kalan 1 hakla gider, sonraki "butce" → fiziksel toplam 2', async () => {
    const r = await kos({ tekGemini: 'ok' }), o = r.o; otoBos(o);
    assert.equal(o.yeni, 1); assert.equal(o.ek, 1); assert.deepEqual([(r.say.asetat_uret || {}).gemini, (r.say.asetat_uret || {}).groq || 0], [1, 0]);
    assert.ok(o.e3.durum && o.e3.durum !== 'butce', JSON.stringify(o.e3)); assert.deepEqual(o.e3b, { durum: 'butce', kalan: 0 });
    assert.equal(hedefli(r.say), 2, JSON.stringify(r.say));
    console.log('        ölçüm E2: üretim ' + JSON.stringify(r.uretim) + ' · hedefli ' + JSON.stringify({ asetat_uret: r.say.asetat_uret, toplu_onar: r.say.toplu_onar }));
  });
  /* #95-R4 B01-B uçtan uca: gerçek Edge taDogrula + istemci imTekAsetat. Çok atıflı maddede desteklemeyen [2] düşer; notta izinsiz [777] → sunucu notu düşürür
     (not_red), istemci deterministik notu yazar; geçerli atıflı ama ters yönlü not ("raised" ↔ kaynak "lowers") istemcide reddedilir. PDF (slideHTML) temiz. */
  const TA_KOTU = (not) => JSON.stringify({ ok: true, bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1, 2]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: not });
  test('E4 (B01-B) gerçek Edge + Chrome: çok atıflı maddede desteklemeyen atıf düşer; izinsiz atıflı not sunucuda, ters yönlü not istemcide düşer; deterministik not; PDF\'te yanlış atıf/not yok', async () => {
    let r = await kos({ tekGemini: 'ok', tekYanit: TA_KOTU('Low prevalence lowered the positive predictive value at 95% specificity [777].') }), s = r.o.tekSl;
    assert.ok(s, 'asetat eklendi'); assert.match(s.txt, /follow-up procedures \[1\]/, s.txt); assert.doesNotMatch(s.txt, /\[1, 2\]/);
    assert.doesNotMatch(s.not, /777|lowered/, 'izinsiz atıflı not kullanılmadı'); assert.match(s.not, /Written from the cited source passages/);
    assert.doesNotMatch(r.o.pdf, /777|\[1, 2\]/); assert.ok(r.o.yap.some((y) => /could not be verified|doğrulanamadı/.test(y) && /unsupported citation|desteklemeyen atıf/.test(y)), JSON.stringify(r.o.yap));
    r = await kos({ tekGemini: 'ok', tekYanit: TA_KOTU('Low prevalence raised the positive predictive value even when specificity is 95% [1].') }); s = r.o.tekSl;
    assert.ok(s); assert.doesNotMatch(s.not, /raised/, 'ters yönlü not kullanılmadı: ' + s.not); assert.doesNotMatch(r.o.pdf, /raised the positive/);
    r = await kos({ tekGemini: 'ok', tekYanit: TA_KOTU('Low prevalence lowers the positive predictive value even when specificity is 95% [1]. Ask the audience how they would explain this to a patient.') }); s = r.o.tekSl;
    assert.match(s.not, /^Low prevalence lowers the positive predictive value/, 'doğru not birebir kalır');
  });
  /* #95-R4H B01 (Codex yeniden denetimi): sayı, atıf ve yeni özel ad taşımayan olgusal not ("Screening prevents all unnecessary follow-up procedures.")
     R4'te hiç sınanmıyor, gerçek Edge → deste → PPTX konuşmacı notuna giriyordu (Codex PPTX notesSlide6). Kaynak ve gövde: yanlış pozitifler gereksiz
     takibe YOL AÇAR. Sayısız olgusal not da kaynak/gövde uyumundan geçer; reddedilen not deterministik nota döner, PPTX'e ve geri al/yinele adımlarına girmez. */
  const CODEX_NOT = 'Screening prevents all unnecessary follow-up procedures.';
  const notB01 = async (not, ink) => { const r = await kos({ tekGemini: 'ok', tekYanit: TA_KOTU(not), pptx: 1 }, ink); assert.ok(r.o.tekSl, 'asetat eklendi (' + not + '): ' + JSON.stringify(r.o.yap) + ' red=' + r.o.red); return r; };
  test('R4H-B01a Codex notu (değiştirilmeden) reddedilir: tek asetatın notu deterministik; gerçek PPTX notesSlide XML\'inde ve PDF\'te yok; geri al / yinele adımlarının hiçbirinde geri gelmez; neden söylenir', async () => {
    const r = await notB01(CODEX_NOT), s = r.o.tekSl;
    assert.notEqual(s.not, CODEX_NOT); assert.doesNotMatch(s.not, /prevents all/); assert.match(s.not, /Written from the cited source passages/, 'deterministik not: ' + s.not);
    assert.doesNotMatch(r.o.pdf, /prevents all/); assert.ok(r.o.notlar.length >= 3 && r.o.notlar.every((x) => !/prevents all/.test(x)), 'geri al/yinele: ' + r.o.notlar.length);
    assert.doesNotMatch(r.o.tekSl2.not, /prevents all/); assert.ok(r.o.yap.some((y) => /could not be verified|doğrulanamadı/.test(y)), JSON.stringify(r.o.yap));
    if (!BUNDLE) return console.log('  ATLANDI  R4H-B01a PPTX — PPTXGEN_BUNDLE yok (PDF denetlendi)');
    assert.ok(r.o.pptx, 'PPTX ' + (r.o.pptxHata || '')); const nx = notXml(r.o.pptx); assert.ok(nx.includes('Written from the cited source passages'), 'notesSlide deterministik not');
    assert.ok(!/prevents all/.test(nx) && !/prevents all/.test(govXml(r.o.pptx)), 'PPTX notesSlide XML Codex notunu taşımaz');
  });
  test('R4H-B01b aynı sözleşme: "fell by 20% [777]" hâlâ red; "that" yan cümlesindeki desteksiz iddia ve "that"siz yönergedeki genelleme red; destekli olgusal not ve iddiasız yönerge birebir kalır (PPTX notesSlide\'da)', async () => {
    /* bu düzenekte 20% kaynakta yok (sunucu bütün yanıtı not_sayi ile reddederdi); sayı kaynaktaki 95%, atıf izinsiz [777] */
    let r = await notB01('Positive predictive value fell by 95% after screening [777].'); assert.doesNotMatch(r.o.tekSl.not, /fell|777/); assert.match(r.o.tekSl.not, /Written from the cited source passages/);
    r = await notB01('Emphasize that screening removes the need for follow-up procedures.'); assert.doesNotMatch(r.o.tekSl.not, /removes the need/, 'that yan cümlesi: ' + r.o.tekSl.not);
    r = await notB01('Remind the audience screening prevents all unnecessary follow-up procedures.'); assert.doesNotMatch(r.o.tekSl.not, /prevents all/, 'thatsiz yönerge: ' + r.o.tekSl.not);
    const DOGRU = 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]. Ask the audience how they would explain this to a patient.';
    r = await notB01(DOGRU); assert.equal(r.o.tekSl.not, DOGRU, 'destekli olgusal not + iddiasız yönerge birebir');
    if (BUNDLE) assert.ok(notXml(r.o.pptx).includes('Ask the audience how they would explain this to a patient'), 'PPTX notesSlide doğru not');
    const YON = 'Pause here and invite questions before moving to the next slide.';
    r = await notB01(YON); assert.equal(r.o.tekSl.not, YON, 'iddiasız yönerge birebir');
  });
  test('R4H-B02 meşru yeniden numaralama (gerçek Edge + Chrome): baskı numarası kanonik kimlikten farklı (kid 1 → [2], kid 2 → [1]); istek kanonik kimlik taşır, sunucu kabul eder, yanıt atıfları baskı numarasına çevrilir; kaynak bağı doğru sid', async () => {
    const r = await kos({ tekGemini: 'ok', ters: 1 }), s = r.o.tekSl; assert.ok(s, 'asetat eklendi: ' + JSON.stringify(r.o.yap));
    assert.match(s.txt, /unnecessary follow-up procedures \[2\]/, 'kid 1 → baskı [2]: ' + s.txt); assert.match(s.txt, /patient lifetime \[1\]/, 'kid 2 → baskı [1]: ' + s.txt);
    assert.equal((r.say.asetat_uret || {}).gemini, 1, 'sağlayıcı çağrıldı (kimlik doğru)');
    const D = desteKur({ sources: [{ id: 1, url: 'https://www.cdc.gov/screening/basics' }, { id: 2, url: 'https://www.who.int/screening' }], engine: { sayi: { dusen: [] } } }, 1);
    assert.deepEqual(s.src.slice().sort(), D.kaynaklar.map((k) => k.sid).sort(), 'iki kaynağın sid bağı');
  });
  test('R4H-B01-M mutasyon: imTekNot\'taki sayısız iddia denetimi kaldırılırsa Codex notu PPTX konuşmacı notuna girer', async () => {
    const ink = read('js/acadex-ink.js'), k = "      if (v) { sorun = v; return; }\n"; assert.equal(ink.split(k).length, 2, 'mutasyon yeri');
    const r = await notB01(CODEX_NOT, ink.replace(k, '')); assert.equal(r.o.tekSl.not, CODEX_NOT, 'mutasyon ısırmadı');
    if (BUNDLE) assert.ok(notXml(r.o.pptx).includes('prevents all'), 'eski davranış: PPTX notesSlide');
  });
  /* #95-R4H §1 (bilinen açık): "that"siz yönerge biçimindeki olgusal iddia. Muafiyet yalnız bütün içerik sözcükleri konuşmacı yönlendirme sözcüğü olan
     yönergeye; içerik sözcüğü taşıyan yönerge tam kaynak/gövde denetiminden geçer. Hepsi gerçek Edge + Chrome + kayıt (deste) + gerçek PPTX notesSlide. */
  const YANLIS = [
    ['Remind them screening is cheap.', /screening is cheap/],
    ['Tell the audience overdiagnosis never happens in organised programmes.', /never happens/],
    ['Dinleyicilere tarama ucuzdur diye hatırlat.', /ucuzdur/],
    ['Screening prevents all unnecessary follow-up procedures.', /prevents all/],
    ['Emphasize that screening removes the need for follow-up procedures.', /removes the need/],
    ['Remind the audience screening prevents all unnecessary follow-up procedures.', /prevents all/],
    ['Positive predictive value fell by 95% after screening [777].', /fell by|777/]];
  const DOGRU2 = [
    'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2].',
    'Pause here and invite questions before moving to the next slide.',
    'Burada dinleyicilere soru sor.'];
  test('R4H2-B01 yönerge biçimli olgusal iddia: "Remind them screening is cheap.", başka "that"siz yanlış yönerge, Türkçe eşdeğer ve Codex\'in önceki yanlış notları reddedilir (deterministik not, kayıtta ve PPTX notesSlide XML\'inde yok); doğru olgusal not ve iddiasız yönergeler (EN/TR) birebir kalır', async () => {
    for (const [not, iz] of YANLIS) { const r = await notB01(not), s = r.o.tekSl;
      assert.doesNotMatch(s.not, iz, 'reddedilmedi: ' + not); assert.match(s.not, /Written from the cited source passages/, 'deterministik not: ' + not);
      assert.ok(r.o.notlar.every((x) => !iz.test(x)), 'kayıt/geri al/yinele: ' + not); assert.doesNotMatch(r.o.pdf, iz, 'PDF: ' + not);
      if (BUNDLE) { assert.ok(r.o.pptx, 'PPTX ' + (r.o.pptxHata || '')); assert.ok(!iz.test(notXml(r.o.pptx)) && !iz.test(govXml(r.o.pptx)), 'PPTX notesSlide: ' + not); } }
    for (const not of DOGRU2) { const r = await notB01(not); assert.equal(r.o.tekSl.not, not, 'korunmadı: ' + not);
      if (BUNDLE) assert.ok(notXml(r.o.pptx).includes(not.replace(/ \[2\]\.$/, '')), 'PPTX notesSlide doğru not: ' + not); }
  });
  test('R4H2-B01-M mutasyon: yönerge yalnız işaret denetimine döndürülünce (R4H kuralı) "Remind them screening is cheap." PPTX konuşmacı notuna girer', async () => {
    const ink = read('js/acadex-ink.js');
    const k1 = '    return { yon: s, kok: kok }; };', k2 = "imTekIddia(iddia.yon, kM, kB, false, ['genis', 'kesin', 'neden'], iddia.kok);";
    assert.equal(ink.split(k1).length, 2); assert.equal(ink.split(k2).length, 2);
    const m = ink.replace(k1, '    return { yon: s }; };').replace(k2, "imTekIddia(iddia.yon, kM, kB, true, ['genis', 'kesin', 'neden']);");
    const r = await notB01('Remind them screening is cheap.', m); assert.equal(r.o.tekSl.not, 'Remind them screening is cheap.', 'mutasyon ısırmadı');
    if (BUNDLE) assert.ok(notXml(r.o.pptx).includes('screening is cheap'), 'eski davranış: PPTX notesSlide');
  });
  test('E-M mutasyon (RC §5): eski teslim öncesi çağrılar geri gelirse (tek asetat + ertelenmeyen model işi) otomatik akış hedefli istek atar ve hak harcar: E1/E2\'nin "otomatik akışta istek yok" denetimi bunu yakalar', async () => {
    const ink = read('js/acadex-ink.js'), k1 = 'var tekP = Promise.resolve(null);', k2 = 'var ertele = P.model.slice(); P.model = [];';
    assert.equal(ink.split(k1).length, 2, 'mutasyon yeri 1'); assert.equal(ink.split(k2).length, 2, 'mutasyon yeri 2');
    const r = await kos({ tekGemini: '503' }, ink.replace(k1, 'var tekP = dz0 ? imTekAsetat(d, dz0) : Promise.resolve(null);').replace(k2, 'var ertele = [];'));
    assert.ok(r.o.oto.inv.some((a) => a === 'asetat_uret' || a === 'toplu_onar'), 'mutasyon ısırmadı: ' + JSON.stringify(r.o.oto));      /* AC-2: hak teslimde değil UYGULAMADA düşer; otomatik yolda uygulanan öneri onaylanır (ek > 0) */ assert.ok(r.o.oto.ek > 0, 'otomatik yolda uygulanan öneri onaylandı, hak düştü: ' + JSON.stringify(r.o.oto));
    assert.throws(() => otoBos(r.o), 'E1 denetimi eski davranışı yakalar');
  });
}
summary();
