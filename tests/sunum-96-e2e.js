'use strict';
/* =============================================================================
   #96-E2E — UÇTAN UCA SÖZLEŞME (Codex hedefli yeniden denetimi, 12.12.2026)

   Tek tek doğru çalışan işlevler ürün kabulü değildir; burada ZİNCİR sınanır:
     üretim → hesap kaydı → sayfayı kapat → TEMİZ tarayıcı profilinde hesaptan aç → PDF / PPTX.

   Düzenek (hepsi yerel, gerçek sağlayıcı çağrısı YOK):
     • gerçek Chrome (başsız) + gerçek istemci dilimi (js/acadex-ink.js) — tests/_capraz-duzenek.js
     • sahte Supabase (presentation_save_atomic, study_cards) — aynı düzenek
     • GERÇEK sunum-research işleyicisi yerel HTTP'de; yalnız sağlayıcılar (Gemini/Groq/Tavily) ve document_chunks okuması taklit
     • yönetmen (acadia-presentation-director) yanıtı TAKLİT: gerçek yanıt biçimi (presentation + quality, engine/kapi YOK); içerik puanı (critique) TAKLİT
   Taklit yazım/anlam denetimi model kalitesini kanıtlamaz; sınanan şey teslim sözleşmesinin yollar arasında korunmasıdır.

   Senaryolar:
     S1  varsayılan (otomatik kurgu) belge üretimi denetimli sunum-research belge yolundan geçer
     S2  hazır olmayan deste hesaba kaydedilir, temiz profilde açılınca hazır OLMAZ; kayıtta yalnız kod/sayı
     S3  PDF ve PPTX taslak/inceleme durumunu söyler (ileti + dosya adı), kayıttan açılınca da
     S5  B+ sağlayıcı sözleşmesi (konu yolu): uyumsuz Groq ayarı çağrısız reddedilir; B+ hesap katmanı hatası kayıt ve yeniden açılıştan sonra da teslim engeli
     S6  kesilmiş özgün belge (okuma sınırı) "kismi" → hazır teslim yok
     S7  derleme bütünlüğü: kapısız eski Edge, farklı derlemeli Edge, farklı derlemeli istemci → hazır teslim yok
     P1  olumlu karşı örnek: tam belge + tamamlanan denetim + eşleşen derleme → kapı engel üretmez, taslak eki yok

   ESKI_INK / ESKI_SRV: düzeltme öncesi davranışı yeniden üretmek için eski dosya yolları (normal koşuda tanımsız);
   E2E_DOK=<klasör> her profilin ham sonucunu yazar. PPTX için PPTXGEN_BUNDLE gerekir (yoksa PPTX kısmı ATLANDI).
   ============================================================================= */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { read, CHROME, yeniSunucu, duzenek } = require('./_capraz-duzenek.js');
const { test, summary } = makeRunner();

const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;      /* v1.0 P02: devDependency pptxgenjs 3.12.0 (CDN ile aynı sürüm) */
const eskiOku = (ad) => (process.env[ad] ? fs.readFileSync(process.env[ad], 'utf8').replace(/\r\n/g, '\n') : null);
const ESKI = !!(process.env.ESKI_INK || process.env.ESKI_SRV);
const SRV_KAYNAK = eskiOku('ESKI_SRV') || readSource('supabase/functions/sunum-research/index.ts');
const INK_KAYNAK = eskiOku('ESKI_INK') || read('js/acadex-ink.js');
const derle = (k) => ts.transpileModule(k, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const degis = (k, a, b) => { assert.equal(k.split(a).length, 2, 'kaynakta tek eşleşme: ' + a); return k.replace(a, () => b); };
const bosluk = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/* ---------------- sentetik belge (özet kartı = belgenin kendisi; metin uydurulmaz) ---------------- */
const BELGE = [
  ['Study area', 'The monitored catchment covers 42 square kilometres on the northern edge of the city.', 'Two thirds of its surface was sealed by roads and roofs when the survey began.', 'Field teams mapped every drain inlet before the first storm season.', 'The mapping records were stored with the municipal drainage office.'],
  ['Rainfall record', 'Rain gauges logged 61 storms across the three monitored seasons.', 'The longest storm lasted nineteen hours and filled the retention basin twice.', 'Short convective storms produced the sharpest peaks in the record.', 'Gauge readings were checked against the airport station each month.'],
  ['Permeable pavement trial', 'Permeable pavement was laid on 14 residential streets in the second season.', 'Peak runoff on those streets arrived later than on the paired asphalt streets.', 'Maintenance crews vacuumed the pavement joints twice a year.', 'Residents reported fewer flooded driveways after the trial began.'],
  ['Green roofs', 'Green roofs were installed on 9 public buildings beside the main channel.', 'The planted roofs held back the first millimetres of rain in summer storms.', 'Irrigation was needed only during the driest weeks of the trial.', 'Roof membranes were inspected after each winter.'],
  ['Retention basin', 'The retention basin stores 30000 cubic metres before the spillway opens.', 'Its outlet was narrowed so that stored water drains over two days.', 'Sediment was removed from the basin floor once in the study period.', 'Water quality samples were taken at the outlet after large storms.'],
  ['Sewer overflows', 'Combined sewer overflows were counted at 5 outfalls along the river.', 'Overflow events became shorter after the basin outlet was narrowed.', 'Operators logged every overflow with its start and end time.', 'The river authority received the overflow log each quarter.'],
  ['Costs', 'The programme cost 12 million euros over the three seasons.', 'Pavement works took the largest share of the budget.', 'Maintenance costs were reported separately from construction costs.', 'The city council reviewed the spending after each season.'],
  ['Limits of the study', 'The record covers only three seasons and one catchment.', 'No storm in the record exceeded the design storm of the basin.', 'Groundwater levels were not monitored during the trial.', 'The authors recommend repeating the survey in a second catchment.'],
];
const PARAG = BELGE.map((p) => p.slice(1).join(' '));
const KART = 'kart-e2e-01', BELGE_ID = '5f0c1a2e-7b3d-4e6f-8a9b-0c1d2e3f4a5b', DOSYA = 'urban-runoff-survey.pdf';
const dolgu = (n) => Array.from({ length: n }, (_, i) => 'Appendix record ' + (i + 1) + ' lists the inspection date, the crew code and the inlet label for one drain in the catchment register.');

const KONU = (() => { const dol = (i, ad) => 'Section ' + ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][i] + ' of the ' + ad + ' describes how infiltration and runoff were monitored at gauging stations across the urban area, with site descriptions, gauge capacity ratings, instrument layouts and maintenance routines listed for every station in the monitoring network over the observation campaign.';
  const P1 = Array.from({ length: 10 }, (_, i) => dol(i, 'catchment study')); P1[8] = 'According to the Horton model, infiltration capacity declines exponentially during a storm until it approaches a steady final rate, so runoff generation rises as the soil surface saturates.';
  const P2 = Array.from({ length: 10 }, (_, i) => dol(i, 'drainage manual')); P2[7] = 'Permeable pavement delays peak runoff because infiltration through the porous surface course stores stormwater in the aggregate sub-base before slow release.';
  const kaynaklar = [P1, P2].map((P, i) => ({ url: 'https://example.org/hidro' + i, title: 'Hydrology source ' + (i + 1), content: P.join('\n'), raw_content: P.join('\n'), score: 1 - i * 0.01, published_date: '' }));
  const liste = (t, b, src) => ({ title: t, kind: 'list', bullets: b, notes: 'Speaker note for this slide that explains the content in plain words for the audience and links it to the next slide in the deck.', src });
  const slides = [liste('Horton infiltration', ['Infiltration capacity declines exponentially during a storm as the Horton model describes [1].', 'Runoff generation rises as the soil surface saturates [1].'], [1]),
    liste('Pavement and soil', ['Permeable pavement delays peak runoff by storing stormwater in the sub-base [2].', 'Infiltration through the porous surface course stores stormwater before slow release [2].'], [2]),
    { title: 'Worked storage example', kind: 'table', bullets: ['Net storage is computed as N = G * (1 - T).'], notes: 'Explain the worked example step by step for the audience using the invented inputs.', src: [], calc: { inputs: [{ k: 'G', label: 'gross storage', v: 200, unit: 'm3' }, { k: 'T', label: 'loss share', v: 25, unit: '%' }], steps: [{ k: 'N', label: 'net storage', expr: 'G * (1 - T)', unit: 'm3' }], reading: 'Losses reduce usable storage.' } }];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [2].'], [1, 2]));
  return { konu: 'Infiltration and runoff in urban catchments', kaynaklar, yazim: JSON.stringify({ title: 'Urban hydrology', slides }) }; })();
const BP = { SUNUM_YAZIM_YONTEM: 'bplus' };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const zincirV = (veri) => { let ar = null; const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: ar ? veri.slice(ar[0], ar[1] + 1) : veri, error: null }) : p === 'range' ? (x, y) => { ar = [x, y]; return q; } : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
/* yazım modeli taklidi: bütün cümleler SOURCES bloğunun kendisinden (belgede birebir) */
const yazar = (us, nc) => { const t = bosluk(us.slice(us.indexOf('SOURCES:'))), eksik = [];
  const slides = BELGE.slice(0, Math.max(3, Math.min(nc || 6, BELGE.length))).map((p) => { p.slice(1).forEach((c) => { if (t.indexOf(c) < 0) eksik.push(c.slice(0, 40)); });
    return { title: p[0], kind: 'list', bullets: [p[1] + ' [1]', p[2] + ' [1]'], notes: p[3] + ' ' + p[4], src: [1] }; });
  return eksik.length ? { hata: 'SOURCES bloğunda yok: ' + eksik.join(' | ') } : { title: 'Urban runoff survey', cover_image: { q: '', entity: '' }, slides };
};
/* o.anlam: 'yok' (sağlayıcı 503) | 'ok'; o.parca: document_chunks; o.kapiSil: kapısız eski Edge; o.srv: işleyici kaynağı */
const sunucuKur = (o) => {
  const say = { tavily: 0, gYaz: 0, gAnlam: 0, gDiger: 0, groq: 0 }, istek = [], yanit = []; let nc = 6;
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return o.kaynaklar ? { ok: true, status: 200, json: async () => ({ results: o.kaynaklar }) } : hataY(500); }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us) && o.konuYazim) { say.gYaz++; return gm(o.konuYazim); }
      if (/web research/i.test(sys) && o.kaynaklar) { say.gDiger++; return gm(JSON.stringify({ queries: ['q1', 'q2'], en: '' })); }
      if (/SOURCES:/.test(us)) { say.gYaz++; const y = yazar(us, nc); if (y.hata) { say.yazHata = y.hata; return gm('{"title":'); } return gm(JSON.stringify(y)); }
      if (/strict fact checker/i.test(sys)) { say.gAnlam++; if (o.anlam !== 'ok') return hataY(503); let P = []; try { P = JSON.parse(us); } catch (e) { P = []; } return gm(JSON.stringify({ r: P.map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) })); }
      say.gDiger++; return hataY(503); }
    if (/api\.groq\.com/.test(url)) { say.groq++; const g = JSON.parse(init.body);
      if (o.konuYazim && o.groqYazar && /SOURCES:/.test(g.messages[1].content)) { say.groqYaz = (say.groqYaz || 0) + 1; const y = { choices: [{ message: { content: o.konuYazim }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 300, total_tokens: 1200 } }; return { ok: true, status: 200, text: async () => JSON.stringify(y), json: async () => y, headers: { get: () => null } }; }      /* Groq yazımı başarılı (uyumsuz yapılandırma karşı örneği) */
      return hataY(503); }
    return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.srv)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-capraz', is_anonymous: false } }, error: null }) },
    from: (t) => (t === 'document_chunks' && o.parca ? zincirV(o.parca.map((x, i) => ({ chunk_index: i, text: x }))) : zincir()), rpc: () => zincir() }), Deno, f);
  const srv = http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end();
    let govde = null; try { govde = JSON.parse(b); } catch (e) { govde = null; }
    if (govde && govde.action === 'research') { istek.push(govde); nc = +govde.contentCount || nc; }
    const lg = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => {};
    let st = 500, j = null; try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: b })); st = x.status; j = await x.json().catch(() => null); }
    finally { console.log = lg; console.warn = w; console.error = e; }
    if (govde && govde.action === 'research' && !(j && j.engine)) yanit.push({ st, code: j && j.code || null });
    if (govde && govde.action === 'research' && j && j.engine) { yanit.push({ st, kapi: j.engine.kapi || null, belge: j.engine.belge || null, surum: j.engine.surum, derleme: j.engine.derleme, yazim: j.engine.yazim && { saglayici: j.engine.yazim.saglayici, yontem: j.engine.yazim.yontem } });
      if (o.kapiSil) { delete j.engine.kapi; delete j.engine.derleme; } }      /* teslim kapısından önceki Edge: yanıtta kapı ve derleme kimliği yok */
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); }); });
  return { srv, say, istek, yanit };
};

/* yönetmen yanıtı TAKLİT (gerçek biçim: version/presentation/quality; engine ve kapı yok). Metin belgeden. */
const YONETMEN = { version: 11, run_id: 'r-e2e', source: { type: 'study_card', id: KART, title: DOSYA }, quality: { score: 88, issues: [], pass: true },
  presentation: { title: 'Urban runoff survey', slides: BELGE.slice(0, 6).map((p) => ({ title: p[0], content: { text: p[1] + ' ' + p[2] }, speaker_notes: p[3] + ' ' + p[4] })) } };

const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n", CAPA = '  window.__S = { set:';
const ORTAK_GOVDE = function (S, d, bekle, G, R) {
  var X = window.__X, GID = R.gid = [];
  window.currentUserProfile = { department: 'İnşaat Mühendisliği', full_name: 'Deneme' }; document.title = 'Acadex'; window.print = function () { R._pdfBaslik = document.title; };
  var xhr = function (port, body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
  var hata = function (st) { var e = new Error('Edge Function returned a non-2xx status code'); e.name = 'FunctionsHttpError'; e.context = { status: st }; return Promise.resolve({ data: null, error: e }); };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; GID.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && G.port) return xhr(G.port, b).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : hata(r.st || 503); });
    if (name === 'acadia-presentation-director' && b.action === 'critique') return Promise.resolve({ data: { version: 11, quality: { score: 84, issues: [], pass: true } }, error: null });      /* içerik puanı TAKLİT: yayın kapısı 'denetlenmedi'de kalmasın */
    if (name === 'acadia-presentation-director' && b.action === 'generate' && G.yonetmen) return Promise.resolve({ data: JSON.parse(JSON.stringify(G.yonetmen)), error: null });
    return hata(503); };
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: o && o.fileName, boy: b.length }); return o && o.fileName; }); }; }
  var toast = function () { var t = d.querySelector('[data-toast-t]'); return t ? t.textContent : ''; };
  return {
    durum: function () { return JSON.parse(X.ic('JSON.stringify({ via: typeof plotMeta === "object" && plotMeta ? plotMeta.via || null : null, surum: typeof plotMeta === "object" && plotMeta ? plotMeta.surum || null : null, n: deck.slides.length, dbId: deck.dbId || null, yol: deck.yol ? { k: deck.yol.k, yedek: deck.yol.yedek } : null, kapi: deck.yol && deck.yol.kapi || null, yayin: (function () { var y = yayinKarar(deck, teknikTazeSonuc(deck) || teknikQA(deck, "deste")); return { durum: y.durum, p0: y.kod.p0, p1: y.kod.p1 }; })(), bulgu: qaListe(deck).bulgu.filter(function (x) { return /^(EVIDENCE_|REQUIRED_DATA_MISSING)/.test(x.code); }).map(function (x) { return [x.code, arr(x.why).join(" ")]; }), not: deck.slides.map(function (s) { return s.notes || ""; }).join(" ").length })')); },
    cikti: async function () { var o = {}; R._pdfBaslik = null; var b = d.querySelector('[data-pdf]'); b.click(); await bekle(700);
      var pb = d.querySelector('[data-print]'); o.pdfSayfa = pb ? pb.children.length : 0; o.pdfIleti = toast(); o.pdfBaslik = R._pdfBaslik;
      window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await bekle(100); o.baslikSonra = document.title;
      if (window.PptxGenJS) { try { await X.ic('exportPptx(null)'); if (!window.__pptx.length) { o.pptxOnUyari = toast(); await X.ic('exportPptx(null)'); } } catch (e) { o.pptxHata = String(e && e.message || e); }
        var son = window.__pptx[window.__pptx.length - 1] || null; o.pptxAd = son && son.ad; o.pptxBoy = son && son.boy; o.pptxIleti = toast(); }
      return o; }
  };
};
/* A: üret → (hesaba kaydet) → PDF / PPTX */
const GOVDE_A = async function (S, d, bekle, sakin, dur, G, R, ORT) {
  var K = ORT(S, d, bekle, G, R), X = window.__X, Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  await sakin();
  if (G.konu) { await window.axSunumPlot({ topic: G.konu, n: 10 }); await bekle(400); var wk = Qp('[data-pl-web]'); if (wk) wk.checked = true; }
  else { await window.axSunumPlot({ cardId: G.kart, n: 8 }); await bekle(400); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = false; }
  var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); }
  var sy = Qp('[data-pl-story]'); R.kurguVarsayilan = sy ? sy.value : null;
  if (G.kurgu && sy) { sy.value = G.kurgu; sy.dispatchEvent(new Event('change', { bubbles: true })); }      /* G.kurgu yoksa seçiciye DOKUNULMAZ: varsayılan (otomatik) */
  R.kaynak = (d.querySelector('[data-plotdlg] input[name=pl-src]:checked') || {}).value;
  Qp('[data-pl-go]').click(); await bekle(2500);
  /* #96-M: belge yazımı başarısızsa kendiliğinden yedek deste YOK; hata ekranında iki seçenek. G.taslak verilirse kullanıcı gibi "özet kartından taslak" tıklanır. */
  var tb = Qp('[data-pl-taslak]'); if (tb && tb.offsetParent !== null) { R.hataEkrani = { metin: ((Qp('[data-plhelp]') || {}).textContent || '').replace(/\s+/g, ' ').trim(), dugme: [].map.call(d.querySelectorAll('[data-plotdlg] .sx-pl-act button'), function (b) { return b.offsetParent !== null ? b.textContent.trim() : null; }).filter(Boolean), deste: X.ic('deck.slides.length'), gid: R.gid.slice() }; if (G.taslak) { tb.click(); await bekle(2500); } }
  var ok = Qp('[data-pl-ok]'); if (ok && ok.offsetParent !== null) { R.kurguMetni = ((d.querySelector('[data-plotdlg]') || {}).textContent || '').replace(/\s+/g, ' '); ok.click(); } await bekle(300);
  var pr = Qp('[data-pl-print]'); if (X.ic('deck.slides.length') > 0 && pr && pr.offsetParent !== null) pr.click();
  await bekle(4000); await sakin();
  var IZ = 'JSON.stringify([imOtoIs ? 1 : 0, fqKos ? 1 : 0, typeof fqIsVar === "function" && fqIsVar(deck) ? 1 : 0, kaliteBusy ? 1 : 0, undoS.length])';
  for (var k = 0, once = null; k < 60; k++) { var a = X.ic(IZ); if (a === once && /^\[0,0,0,0,\d+\]$/.test(a)) break; once = a; await bekle(2500); }
  R.bildirim = (d.querySelector('[data-toast-t]') || {}).textContent || ''; R.pencere = ((d.querySelector('[data-plotdlg]') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 2000);
  if (!(X.ic('deck.slides.length') > 0)) { R.durum = { n: 0 }; return; }      /* deste basılmadı (üretim reddedildi) */
  R.durum = K.durum();
  if (G.kaydet) { S.dirty(); await bekle(800); S.saveNow(); await bekle(3500); await dur(1500); R.kayit = K.durum(); }
  R.cikti = await K.cikti();
};
/* B: temiz profil — deste hesaptan açılır; üretim yok */
const GOVDE_B = async function (S, d, bekle, sakin, dur, G, R, ORT) {
  var K = ORT(S, d, bekle, G, R);
  var yerel = 0; for (var i = 0; i < localStorage.length; i++) if (/\.d\./.test(localStorage.key(i)) && /"kapi"|"dbId":"/.test(localStorage.getItem(localStorage.key(i)) || '')) yerel++;      /* açılıştan ÖNCE: bu profilde hesap destesinin yerel kopyası yok */
  await dur(4000); await bekle(2500); await dur(500);
  R.durum = K.durum(); R.cikti = await K.cikti(); R.yerel = yerel;
};

const kur = async (v) => {
const srvD = v.degis ? degis(derle(v.srv || SRV_KAYNAK), v.degis[0], v.degis[1]) : derle(v.srv || SRV_KAYNAK);
  const Z = duzenek({ ink: v.ink || INK_KAYNAK }), H = yeniSunucu({ senkron: true }), S = sunucuKur({ anlam: v.anlam, parca: v.parca, kapiSil: v.kapiSil, srv: srvD, env: v.env, kaynaklar: v.kaynaklar, konuYazim: v.konuYazim, groqYazar: v.groqYazar });
  await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); await new Promise((r) => S.srv.listen(0, '127.0.0.1', r));
  H.DB.study_cards = [{ id: KART, user_id: 'u-capraz', created_at: '2026-12-10T10:00:00Z', document_id: BELGE_ID, course_tag: 'CE 402', summary: '', documents: { file_name: DOSYA },
    sections: BELGE.map((p) => ({ heading: p[0], content: p.slice(1).join(' ') })), key_points: [], key_terms: [] }];
  const sayfa = (govde, G) => { let h = Z.sayfa('ok', H.srv.address().port, 0, 'await (' + govde.toString() + ')(S, d, bekle, sakin, dur, ' + JSON.stringify(G) + ', R, ' + ORTAK_GOVDE.toString() + ');');
    assert.equal(h.split(CAPA).length, 2, 'kanca yeri'); h = h.replace(CAPA, () => KANCA + CAPA);
    if (BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); return h; };
  const dok = (ad, R) => { if (process.env.E2E_DOK) fs.writeFileSync(path.join(process.env.E2E_DOK, ad + '.json'), JSON.stringify({ R, say: S.say, yanit: S.yanit, istek: S.istek.map((q) => ({ story: q.story, sourceDocId: q.sourceDocId, harf: String(q.sourceText || '').length })) }, null, 1)); };
  return { Z, H, S, port: S.srv.address().port,
    A: async (G) => { const R = await Z.kos(v.ad + '-A.html', v.ad + '-A', sayfa(GOVDE_A, Object.assign({ port: S.srv.address().port, kart: KART, yonetmen: YONETMEN }, G)), ['--window-size=1280,900', '--virtual-time-budget=400000']); dok(v.ad + '-A', R); return R; },
    B: async () => { const R = await Z.kos(v.ad + '-B.html', v.ad + '-B', sayfa(GOVDE_B, { port: 0, kart: KART }), ['--window-size=1280,900', '--virtual-time-budget=120000']); dok(v.ad + '-B', R); return R; },
    kapat: () => { H.srv.close(); S.srv.close(); Z.temizle(); } };
};
const SONUC = {};
const kos = (ad, f) => SONUC[ad] || (SONUC[ad] = f());
const taslakMi = (c) => /TASLAK|DRAFT/.test(String(c.pdfIleti)) && /TASLAK|DRAFT/.test(String(c.pdfBaslik));
const hazirDegil = (y) => y.durum === 'needs_review' || y.durum === 'not_ready';
const kanitBulgu = (D) => D.bulgu.filter((x) => x[0] === 'EVIDENCE_CHECK_INCOMPLETE');

/* V1: varsayılan otomatik kurgu, denetim sağlayıcısı düşük (503) → hazır olmayan deste; kayıt; temiz profil */
const v1 = () => kos('v1', async () => { const D = await kur({ ad: 'oto', anlam: 'yok', parca: PARAG }); try { const A = await D.A({ kaydet: 1 });
  const db = JSON.parse(JSON.stringify({ p: D.H.DB.presentations, s: D.H.DB.presentation_slides })); const B = await D.B(); return { A, B, db, S: D.S }; } finally { D.kapat(); } });
/* V2 (yalnız eski davranışın yeniden üretimi): açık kurguyla eski istemci belge yoluna girer → kapı var; kayıt → temiz profil */
const v2 = () => kos('v2', async () => { const D = await kur({ ad: 'kurgu', anlam: 'yok', parca: PARAG }); try { const A = await D.A({ kaydet: 1, kurgu: 'problem' });
  const db = JSON.parse(JSON.stringify({ p: D.H.DB.presentations, s: D.H.DB.presentation_slides })); const B = await D.B(); return { A, B, db, S: D.S }; } finally { D.kapat(); } });
/* V5: konu yolu, B+ etkin, hesap katmanı (B96.isle) hata veriyor → kapı bplusHata; kayıt; temiz profil */
const v5 = () => kos('v5', async () => { const D = await kur({ ad: 'bplus', anlam: 'ok', env: BP, kaynaklar: KONU.kaynaklar, konuYazim: KONU.yazim, degis: ['b96S = B96.isle(out, b96, srcs);', 'throw new Error("x");'] }); try { const A = await D.A({ kaydet: 1, konu: KONU.konu });
  const db = JSON.parse(JSON.stringify({ p: D.H.DB.presentations, s: D.H.DB.presentation_slides })); const B = await D.B(); return { A, B, db, S: D.S }; } finally { D.kapat(); } });
const tek = (ad, v, G) => kos(ad, async () => { const D = await kur(Object.assign({ ad }, v)); try { return { A: await D.A(G || {}), S: D.S }; } finally { D.kapat(); } });

if (!CHROME) {
  console.log('  ATLANDI  S1–S7, P1 (başsız Chrome): Chrome bulunamadı — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
  summary();
} else (async () => {
  if (!BUNDLE) console.log('  ATLANDI  PPTX kısmı (S3, P1): PPTXGEN_BUNDLE yok — PPTX dosya adı/iletisi sınanmadı, GEÇTİ sayılmadı.');

  if (ESKI) {
    /* DÜZELTME ÖNCESİ DAVRANIŞIN KAYDI (ESKI_INK / ESKI_SRV): sonuç yazdırılır, kabul testi koşmaz */
    const o = await v1(), k = await v2();
    console.log('ONCE S1 varsayılan otomatik belge: çağrılar=' + JSON.stringify(o.A.gid.filter((x) => /research:research|director:generate/.test(x))) + ' yol=' + JSON.stringify(o.A.durum.yol) + ' kapi=' + JSON.stringify(o.A.durum.kapi) + ' yayin=' + o.A.durum.yayin.durum + ' kanıt bulgusu=' + JSON.stringify(o.A.durum.bulgu));
    console.log('ONCE S1 temiz profil: kapi=' + JSON.stringify(o.B.durum.kapi) + ' yayin=' + o.B.durum.yayin.durum + ' pdf=' + JSON.stringify([o.B.cikti.pdfBaslik, o.B.cikti.pdfIleti]) + ' pptx=' + JSON.stringify([o.B.cikti.pptxAd, o.B.cikti.pptxIleti]));
    console.log('ONCE S2 açık kurgu, üretim: via=' + k.A.durum.via + ' kapi.denetim=' + (k.A.durum.kapi && k.A.durum.kapi.denetim) + ' yayin=' + k.A.durum.yayin.durum + ' p1=' + JSON.stringify(k.A.durum.yayin.p1) + ' bulgu=' + JSON.stringify(k.A.durum.bulgu));
    console.log('ONCE S2 kayıt: content.teslim=' + JSON.stringify((k.db.s[0] || {}).content && k.db.s[0].content.teslim || null) + ' quality_report.yol=' + JSON.stringify((k.db.p[0] || {}).quality_report && k.db.p[0].quality_report.yol || null));
    console.log('ONCE S2 temiz profil: dbId=' + !!k.B.durum.dbId + ' kapi=' + JSON.stringify(k.B.durum.kapi) + ' yayin=' + k.B.durum.yayin.durum + ' p1=' + JSON.stringify(k.B.durum.yayin.p1) + ' bulgu=' + JSON.stringify(k.B.durum.bulgu));
    console.log('ONCE S3 çıktı (üretim): pdf=' + JSON.stringify([k.A.cikti.pdfBaslik, k.A.cikti.pdfIleti]) + ' pptx=' + JSON.stringify([k.A.cikti.pptxAd, k.A.cikti.pptxIleti]));
    console.log('ONCE S3 çıktı (temiz profil): pdf=' + JSON.stringify([k.B.cikti.pdfBaslik, k.B.cikti.pdfIleti]) + ' pptx=' + JSON.stringify([k.B.cikti.pptxAd, k.B.cikti.pptxIleti]));
    const kes = await tek('kesik', { anlam: 'ok', parca: PARAG.concat(dolgu(425)) }, { kurgu: 'problem' });
    console.log('ONCE S6 kesilmiş belge (433 parça): sunucu belge=' + JSON.stringify(kes.S.yanit[0] && kes.S.yanit[0].belge) + ' kapi.belge=' + (kes.A.durum.kapi && kes.A.durum.kapi.belge) + ' denetim=' + (kes.A.durum.kapi && kes.A.durum.kapi.denetim) + ' yayin=' + kes.A.durum.yayin.durum + ' kanıt bulgusu=' + JSON.stringify(kes.A.durum.bulgu));
    const ks = await tek('kapisiz', { anlam: 'ok', parca: PARAG, kapiSil: 1 }, { kurgu: 'problem' });
    console.log('ONCE S7 kapısız eski Edge: kapi=' + JSON.stringify(ks.A.durum.kapi) + ' yayin=' + ks.A.durum.yayin.durum + ' kanıt bulgusu=' + JSON.stringify(ks.A.durum.bulgu));
    const dv = await tek('derleme', { anlam: 'ok', parca: PARAG, srv: SRV_KAYNAK.replace(/const SUNUM_DERLEME = "[^"]+";/, 'const SUNUM_DERLEME = "96-baska";') }, { kurgu: 'problem' });
    console.log('ONCE S7 farklı derlemeli Edge: surum=' + JSON.stringify(dv.A.durum.surum) + ' kapi.uyumsuz=' + (dv.A.durum.kapi && dv.A.durum.kapi.uyumsuz) + ' yayin=' + dv.A.durum.yayin.durum + ' kanıt bulgusu=' + JSON.stringify(dv.A.durum.bulgu) + ' bildirim=' + JSON.stringify(dv.A.bildirim));
    const gq = await tek('bplus-groq', { anlam: 'ok', env: Object.assign({ SUNUM_YAZIM_SAGLAYICI: 'groq' }, BP), kaynaklar: KONU.kaynaklar, konuYazim: KONU.yazim, groqYazar: 1 }, { konu: KONU.konu });
    console.log('ONCE S5 B+ ile Groq ayarı: yanıt=' + JSON.stringify(gq.S.yanit[0]).slice(0, 400) + ' sağlayıcı çağrıları=' + JSON.stringify(gq.S.say) + ' deste asetat=' + gq.A.durum.n + ' yayin=' + (gq.A.durum.yayin && gq.A.durum.yayin.durum) + ' kapi.bplusHata=' + (gq.A.durum.kapi && gq.A.durum.kapi.bplusHata));
    const bp = await v5();
    console.log('ONCE S5 B+ hesap hatası, üretim: kapi.bplusHata=' + (bp.A.durum.kapi && bp.A.durum.kapi.bplusHata) + ' yayin=' + bp.A.durum.yayin.durum + ' p0=' + JSON.stringify(bp.A.durum.yayin.p0) + ' | temiz profil: kapi=' + JSON.stringify(bp.B.durum.kapi) + ' yayin=' + bp.B.durum.yayin.durum + ' p0=' + JSON.stringify(bp.B.durum.yayin.p0) + ' pdf=' + JSON.stringify(bp.B.cikti.pdfBaslik));
    summary(); return;
  }

  test('S1 varsayılan otomatik belge üretimi: kurgu seçicisine dokunulmadan üretim denetimli sunum-research belge yolundan geçer (yönetmen çağrılmaz); özgün belge kullanıcı istemcisiyle okunur; denetim yapılamayınca kapı bunu taşır ve deste hazır sayılmaz', async () => {
    const { A, S } = await v1(); assert.ok(!A.hata, A.hata); assert.equal(A.kaynak, 'doc'); assert.equal(A.kurguVarsayilan, 'auto', 'varsayılan kurgu');
    assert.deepEqual(A.gid.filter((x) => /research:research|director:generate/.test(x)), ['sunum-research:research'], 'çağrılar: ' + A.gid.join(' '));
    assert.equal(S.istek.length, 1); assert.equal(S.istek[0].story, 'auto'); assert.equal(S.istek[0].sourceDocId, BELGE_ID); assert.ok(!S.say.yazHata, S.say.yazHata); assert.equal(S.say.gYaz, 1); assert.equal(S.say.tavily, 0, 'web araması yok');
    assert.equal(S.yanit[0].belge.tur, 'ozgun'); assert.equal(S.yanit[0].kapi.denetim, 'yapilamadi');
    const D = A.durum; assert.equal(D.via, 'docstory'); assert.deepEqual(D.yol, { k: 'docstory', yedek: 0 }); assert.ok(D.n >= 6, 'asetat ' + D.n);
    assert.equal(D.kapi.denetim, 'yapilamadi'); assert.ok(D.kapi.iddia > 0, JSON.stringify(D.kapi)); assert.equal(D.kapi.belge, 'ozgun'); assert.ok(!D.kapi.uyumsuz && !D.kapi.eksik, 'derleme eşleşiyor: ' + JSON.stringify(D.surum));
    assert.equal(kanitBulgu(D).length, 1, JSON.stringify(D.bulgu)); assert.ok(hazirDegil(D.yayin), JSON.stringify(D.yayin)); assert.ok(D.yayin.p1.includes('EVIDENCE_CHECK_INCOMPLETE'));
  });

  test('S1a (#96-M) belge yazımı başarısız olunca kendiliğinden özet kartı sunumu OLUŞMAZ: hata ekranında iki seçenek (tekrar dene / özet kartından taslak oluştur), yönetmen çağrılmaz, deste boş kalır', async () => {
    const r = await kos('yedek-yok', async () => { const D = await kur({ ad: 'yedek-yok', anlam: 'yok', parca: PARAG }); try { return { A: await D.A({ port: 0 }) }; } finally { D.kapat(); } });
    assert.ok(!r.A.hata, r.A.hata); assert.deepEqual(r.A.gid.filter((x) => /research:research|director:generate/.test(x)), ['sunum-research:research'], 'yönetmen kendiliğinden çağrılmaz');
    assert.equal(r.A.durum.n, 0, 'deste oluşmadı'); const h = r.A.hataEkrani; assert.ok(h, 'hata ekranı'); assert.equal(h.deste, 0); assert.deepEqual(h.dugme, ['tekrar dene', 'özet kartından taslak oluştur']);
    assert.match(h.metin, /Belgeden sunum şu an yazılamadı/); assert.match(h.metin, /kendiliğinden yeniden denenmeyecek/); assert.match(h.metin, /kanıt denetimi yapılmaz ve dosya TASLAK olarak iner/);
  });

  test('S1b (#96-M) kullanıcı "özet kartından taslak" seçerse: yönetmenle yazılan destede kanıt denetimi yapılmadığı kurgu ekranında ve teslim kapısında görünür (hazır değil), dosya adı TASLAK', async () => {
    /* sunum-research yok (port kapalı) → hata ekranı → kullanıcı seçimi → yönetmen; yönetmen yanıtı kapı taşımaz */
    const r = await kos('yonetmen', async () => { const D = await kur({ ad: 'yonetmen', anlam: 'yok', parca: PARAG }); try { return { A: await D.A({ port: 0, taslak: 1 }) }; } finally { D.kapat(); } });
    const D = r.A.durum; assert.ok(!r.A.hata, r.A.hata); assert.deepEqual(r.A.gid.filter((x) => /research:research|director:generate/.test(x)), ['sunum-research:research', 'acadia-presentation-director:generate']);
    assert.ok(r.A.hataEkrani && r.A.hataEkrani.deste === 0, 'seçimden önce deste yok'); assert.match(r.A.kurguMetni || '', /özet kartından taslak \(senin seçiminle\): kanıt denetimi yapılmadı/); assert.match(String(r.A.cikti && r.A.cikti.pdfBaslik), /\(DRAFT - (?:needs review|not ready)\)$/);      /* MASTER V3 FIX-09 (BİLEREK değişen sözleşme, canlı Faz 4): dosya adı eki DESTENİN dilinde (İngilizce deste → DRAFT); ileti arayüz dilinde kalır */
    assert.equal(D.yol.k, 'director'); assert.equal(D.yol.yedek, 1); assert.equal(D.kapi.denetim, 'yapilamadi'); assert.equal(D.kapi.belge, 'ozet'); assert.equal(kanitBulgu(D).length, 1); assert.ok(hazirDegil(D.yayin), JSON.stringify(D.yayin));
  });

  test('S2 teslim kararının kalıcılığı: hazır olmayan deste hesaba kaydedilir; temiz profilde hesaptan açılınca kapı ve hazır-değil kararı aynıdır; kayıtta yalnız kod/sayı (not, pasaj, sorunlu satır metni yok); SQL/RPC değişmedi', async () => {
    const { A, B, db } = await v1(); assert.ok(!B.hata, B.hata);
    assert.equal(db.p.length, 1, 'hesapta tek deste'); assert.ok(A.kayit.dbId, 'hesaba kaydedildi');
    const t = db.s.filter((r) => r.content && r.content.teslim).map((r) => r.content.teslim); assert.equal(t.length, 1, 'teslim özeti ilk asetatta'); assert.equal(db.s.sort((a, b) => a.order_index - b.order_index)[0].content.teslim.v, 1);
    assert.deepEqual(Object.keys(t[0]).sort(), ['istek', 'k', 'kapi', 'kaynak', 'tam', 'uret', 'v', 'yedek']); assert.deepEqual(t[0].kapi, A.kayit.kapi, 'kayıttaki kapı = bellekteki');
    /* yalnız kod/sayı/kimlik: belgenin ya da notların hiçbir cümlesi kayıt özetinde yok */
    const j = JSON.stringify(t[0]); BELGE.forEach((p) => p.slice(1).forEach((c) => assert.ok(j.indexOf(c.slice(0, 24)) < 0, 'belge metni teslim özetinde: ' + c.slice(0, 24)))); assert.ok(!/sorun|cikanlar|metin|why|ekBilet|sig/.test(j), j);
    Object.values(t[0].kapi).forEach((x) => assert.ok(typeof x === 'number' || typeof x === 'object' || /^[a-z]{1,12}$/.test(x), 'kapı alanı kod/sayı: ' + JSON.stringify(x)));
    const qr = db.p[0].quality_report; if (qr) assert.ok(!/"kapi"|"sorunlar"|"cikanlar"/.test(JSON.stringify(qr)), 'kalite raporuna kapı/sorun metni taşınmaz');
    /* temiz profil: yerel kopya yok, deste hesaptan */
    assert.equal(B.yerel, 0, 'temiz profilde açılıştan önce yerel kopya yok'); assert.equal(B.durum.dbId, A.kayit.dbId); assert.equal(B.durum.n, A.durum.n); assert.deepEqual(B.gid.filter((x) => /research:research|director/.test(x)), [], 'yeniden üretim yok');
    assert.deepEqual(B.durum.kapi, A.kayit.kapi, 'kapı hesaptan geri geldi'); assert.equal(B.durum.yol.k, 'docstory');
    assert.equal(kanitBulgu(B.durum).length, 1, JSON.stringify(B.durum.bulgu)); assert.deepEqual(kanitBulgu(B.durum), kanitBulgu(A.kayit), 'bulgu ve gerekçesi aynı');
    assert.ok(hazirDegil(B.durum.yayin), 'yeniden açılınca hazır olmaz: ' + JSON.stringify(B.durum.yayin)); assert.ok(B.durum.yayin.p1.includes('EVIDENCE_CHECK_INCOMPLETE'));
    assert.ok(B.durum.not > 100, 'konuşmacı notları destenin kendi kaydında durur (teslim özetinde değil)');
  });

  test('S3 PDF ve PPTX teslim durumu: hazır olmayan deste indirilebilir ama taslak olduğu iletide ve dosya adında söylenir; üretimden hemen sonra ve hesaptan yeniden açılınca aynı; yazdırma bitince sayfa başlığı geri gelir', async () => {
    const { A, B } = await v1();
    [['üretim', A], ['temiz profil', B]].forEach(([ad, r]) => { const c = r.cikti;
      assert.ok(c.pdfSayfa === r.durum.n, ad + ': PDF sayfa sayısı ' + c.pdfSayfa); assert.match(c.pdfIleti, /TASLAK/, ad + ' PDF iletisi: ' + c.pdfIleti); assert.match(c.pdfIleti, /inceleme gerektiriyor|yayına hazır değil/);
      assert.match(c.pdfBaslik, /^Urban runoff survey.* \(DRAFT - (needs review|not ready)\)$/, ad + ' PDF adı: ' + c.pdfBaslik);      /* FIX-09: ek destenin dilinde (EN) */ assert.equal(c.baslikSonra, 'Acadex', ad + ': başlık geri geldi');
      if (BUNDLE) { assert.ok(!c.pptxHata, c.pptxHata); assert.match(String(c.pptxAd), /\(DRAFT - (needs review|not ready)\)\.pptx$/, ad + ' PPTX adı: ' + c.pptxAd); assert.ok(c.pptxBoy > 1000, 'gerçek PPTX yazıldı'); assert.match(c.pptxIleti, /TASLAK/, ad + ' PPTX iletisi: ' + c.pptxIleti); } });
    assert.equal(A.cikti.pdfBaslik, B.cikti.pdfBaslik, 'iki oturumda aynı durum');
  });

  test('S5 B+ sağlayıcı sözleşmesi (konu yolu, gerçek tarayıcı): (a) B+ ile SUNUM_YAZIM_SAGLAYICI=groq hiçbir sağlayıcı çağrısı yapılmadan reddedilir, deste basılmaz, kaynaksız yedeğe düşülmez; (b) B+ hesap katmanı hatası üretimde, hesap kaydında ve temiz profilde yeniden açılışta teslim engelidir (hazır değil), PDF/PPTX taslak', async () => {
    const g = await tek('bplus-groq', { anlam: 'ok', env: Object.assign({ SUNUM_YAZIM_SAGLAYICI: 'groq' }, BP), kaynaklar: KONU.kaynaklar, konuYazim: KONU.yazim, groqYazar: 1 }, { konu: KONU.konu });
    assert.ok(!g.A.hata, g.A.hata); assert.deepEqual(g.S.yanit, [{ st: 500, code: 'bplus_config' }], JSON.stringify(g.S.yanit).slice(0, 300));
    assert.deepEqual([g.S.say.tavily, g.S.say.gYaz, g.S.say.gAnlam, g.S.say.gDiger, g.S.say.groq], [0, 0, 0, 0, 0], 'sağlayıcı çağrısı yok: ' + JSON.stringify(g.S.say));
    assert.equal(g.A.durum.n, 0, 'deste basılmadı'); assert.deepEqual(g.A.gid.filter((x) => /director:generate|generate-presentation/.test(x)), [], 'kaynaksız yedek yok: ' + g.A.gid.join(' '));
    const { A, B, db, S } = await v5(); assert.ok(!A.hata, A.hata); assert.ok(!B.hata, B.hata);
    assert.equal(S.yanit[0].st, 200); assert.equal(S.yanit[0].kapi.bplusHata, 'islem'); assert.equal(S.say.groqYaz || 0, 0, 'Groq yazımı yok');
    assert.equal(A.durum.via, 'research'); assert.equal(A.durum.kapi.bplusHata, 'islem'); assert.equal(A.durum.yayin.durum, 'not_ready', JSON.stringify(A.durum.yayin)); assert.ok(A.durum.yayin.p0.includes('REQUIRED_DATA_MISSING'));
    const t = db.s.filter((r) => r.content && r.content.teslim).map((r) => r.content.teslim); assert.equal(t.length, 1); assert.equal(t[0].kapi.bplusHata, 'islem');
    assert.equal(B.yerel, 0); assert.equal(B.durum.dbId, A.kayit.dbId); assert.equal(B.durum.kapi.bplusHata, 'islem', JSON.stringify(B.durum.kapi)); assert.equal(B.durum.yayin.durum, 'not_ready', JSON.stringify(B.durum.yayin)); assert.ok(B.durum.yayin.p0.includes('REQUIRED_DATA_MISSING'));
    [A, B].forEach((r) => { assert.match(r.cikti.pdfBaslik, /\(DRAFT - not ready\)$/, r.cikti.pdfBaslik);      /* FIX-09: EN deste */ assert.match(r.cikti.pdfIleti, /yayına hazır değil/); if (BUNDLE) assert.match(String(r.cikti.pptxAd), /\(DRAFT - not ready\)\.pptx$/, String(r.cikti.pptxAd)); });
  });

  test('S6 kesilmiş özgün belge: okuma sınırını (400 parça) aşan belge "kismi" bildirilir; denetim tamamlansa da kapı hazır teslim vermez ve nedeni söyler', async () => {
    const { A, S } = await tek('kesik', { anlam: 'ok', parca: PARAG.concat(dolgu(425)) });
    assert.ok(!A.hata, A.hata); assert.equal(S.yanit[0].belge.tur, 'kismi', JSON.stringify(S.yanit[0].belge)); assert.equal(S.yanit[0].belge.tamDegil, 1); assert.equal(S.yanit[0].belge.parca, 400);
    const D = A.durum; assert.equal(D.kapi.belge, 'kismi'); assert.notEqual(D.kapi.denetim, 'yapilamadi');
    const b = kanitBulgu(D); assert.equal(b.length, 1, JSON.stringify(D.bulgu)); assert.match(b[0][1], /okuma sınırından uzun/); assert.ok(hazirDegil(D.yayin), JSON.stringify(D.yayin));
    assert.ok(taslakMi(A.cikti), JSON.stringify(A.cikti));
  });

  test('S7 derleme bütünlüğü: (a) kapı ve derleme kimliği göndermeyen eski Edge, (b) derleme kimliği farklı Edge, (c) derleme kimliği farklı (eski sekme) istemci → teslim kapısı "eksik"/"uyumsuz", hazır teslim yok', async () => {
    const a = await tek('kapisiz', { anlam: 'ok', parca: PARAG, kapiSil: 1 });
    assert.ok(!a.A.hata, a.A.hata); assert.ok(a.S.yanit[0].kapi, 'gerçek işleyici kapı üretti; yanıttan çıkarıldı (eski Edge taklidi)');
    let D = a.A.durum; assert.equal(D.kapi.eksik, 1, JSON.stringify(D.kapi)); assert.equal(D.kapi.uyumsuz, 1); assert.equal(D.kapi.denetim, 'yapilamadi');
    assert.match(kanitBulgu(D)[0][1], /teslim kapısı bilgisi göndermedi/); assert.ok(hazirDegil(D.yayin)); assert.ok(taslakMi(a.A.cikti));
    const b = await tek('derleme', { anlam: 'ok', parca: PARAG, srv: degis(SRV_KAYNAK, 'const SUNUM_DERLEME = "' + /const SUNUM_DERLEME = "([^"]+)";/.exec(SRV_KAYNAK)[1] + '";', 'const SUNUM_DERLEME = "96-baska";') });
    D = b.A.durum; assert.equal(b.S.yanit[0].derleme, '96-baska'); assert.equal(D.kapi.uyumsuz, 1, JSON.stringify(D.kapi)); assert.ok(!D.kapi.eksik);
    assert.match(kanitBulgu(D)[0][1], /derlemesi eşleşmiyor/); assert.ok(hazirDegil(D.yayin));
    const c = await tek('sekme', { anlam: 'ok', parca: PARAG, ink: degis(INK_KAYNAK, "var ISTEMCI_DERLEME = '" + /var ISTEMCI_DERLEME = '([^']+)';/.exec(INK_KAYNAK)[1] + "';", "var ISTEMCI_DERLEME = '96-onceki';") });
    D = c.A.durum; assert.equal(D.kapi.uyumsuz, 1, JSON.stringify(D.kapi)); assert.match(kanitBulgu(D)[0][1], /derlemesi eşleşmiyor/); assert.ok(hazirDegil(D.yayin));
  });

  test('P1 olumlu karşı örnek: tam özgün belge + tamamlanan denetim + eşleşen derleme → teslim kapısı engel üretmez (kanıt bulgusu yok), kapı kayda yine girer; dosya adına taslak eki yalnız yayın kapısı hazır değilse eklenir', async () => {
    const { A, S } = await tek('hazir', { anlam: 'ok', parca: PARAG }, { kaydet: 1 });
    assert.ok(!A.hata, A.hata); const D = A.durum; assert.equal(D.via, 'docstory'); assert.equal(S.yanit[0].belge.tur, 'ozgun');
    assert.equal(D.kapi.denetim, 'tamam', JSON.stringify(D.kapi)); assert.equal(D.kapi.belge, 'ozgun'); assert.ok(!D.kapi.uyumsuz && !D.kapi.eksik); assert.deepEqual(D.bulgu, [], 'kapıdan bulgu yok');
    assert.ok(!D.yayin.p1.includes('EVIDENCE_CHECK_INCOMPLETE') && !D.yayin.p0.includes('REQUIRED_DATA_MISSING'));
    const hz = !hazirDegil(D.yayin); assert.equal(taslakMi(A.cikti), !hz, 'taslak eki = yayın kapısı kararı (' + D.yayin.durum + ' ' + JSON.stringify(D.yayin.p1) + '): ' + JSON.stringify(A.cikti));
    if (hz) { assert.equal(A.cikti.pdfBaslik, 'Acadex', 'hazır destede PDF başlığına dokunulmaz'); if (BUNDLE) assert.equal(A.cikti.pptxAd, 'Urban runoff survey.pptx'); }
  });

  summary();
})().catch((e) => { console.error(e); process.exit(1); });
