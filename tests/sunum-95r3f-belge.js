/* ==========================================================================
   ACADEX — #95-R3-FINAL §2 (H7): KONTROLLÜ GERÇEK BELGE YÜKLEME TESTİ (tests/sunum-95r3f-belge.js)

   Bu bir v94 yeniden oynatması DEĞİLDİR: v94'teki makalenin özgün PDF'i elimizde yok. Bunun yerine içeriği bilinen gerçek bir araştırma
   PDF'i (meta-analiz, Chen & Cheung 2025, Educational Research Review 49) uygulamanın gerçek yolundan geçirilir:

   A  ÇIKARMA (gerçek): summarize-document/index.ts'nin kendi çıkarma işlevleri (extractPdfPagesWithEquations, mapSymbolPua,
      detectAndFormatPdfTables ve geçişli yardımcıları) kaynaktan dilimlenir, Deno + npm:unpdf (üretimle aynı belirteç) ile PDF baytları
      üzerinde koşar; sıra ve "taranmış/başarısız" eşiği işleyicidekiyle aynı. Bozuk PDF güvenli biçimde reddedilir (SCANNED_PDF → 400,
      kart oluşmaz). Belge kimliği = dosyanın sha256'sı (summary_cache anahtarı); kart kimliği ondan türetilir.
   B  ÖZET KARTI: summarize-document'in Gemini özeti TAKLİT edilir ve taklit ÖZDEŞLİKTİR: kartın bölümleri çıkarılan sayfa metnidir
      (metin enjekte edilmez; üretimde bölümler modelin özetidir, bu fark rapora yazılır).
   C  SUNUM (gerçek istemci + gerçek sunucu kodu): gerçek Chrome'da acadex-ink.js "belgeden" yolu (o.src='doc', kurgu seçili) kartı
      study_cards'tan okur, cardText ile sunum-research isteğini kurar; istek BİREBİR, yerel bir HTTP sunucusunda koşan GERÇEK
      sunum-research işleyicisine gider (Deno.serve taklidi, 84-motor ile aynı düzen). Yalnız sağlayıcılar taklittir: yazım modeli
      kendisine gönderilen SOURCES bloğundan cümle SEÇER (bulamazsa yazmaz); kanıtı belge parçası sunucunun parcaKur'u üretir.
      Web kapalı: Tavily/arama çağrısı yok, kaynakça yalnız belge. Sonra istemcinin kendi PDF (yazdırma kutusu) ve PPTX aktarımı.
   K  KARŞI ÖRNEK: makale "e.g., g+ = 0.533 in Sun & Zhou, 2024" diye ÖRNEK bir çalışmayı anar; kendi bulgusu g+ = 0.804. Model örnek
      çalışmanın değerini "Findings" asetatına ana sonuç diye yazarsa istemci CLAIM_SCOPE_TOO_BROAD der; doğru yazımda demez.
   G  GÜNLÜK: sunucu günlüğünde belge metninden 80 harflik hiçbir pencere geçmez; summarize-document çıkarılan metni günlüğe yazmaz.

   Ortam (yoksa ilgili bölüm ATLANDI — geçti sayılmaz):
     H7_DENO_DIR  unpdf önbelleği olan DENO_DIR (deno --cached-only ile koşar; test ağdan paket indirmez)
     H7_PDF       makale yolu (varsayılan ~/Downloads/kaynakçalar/Chen ve Cheung (2025).pdf; PDF repoya girmez)
     H7_CIKTI     verilirse yazdırma kutusu (pdf-kutu.json) + PPTX bu klasöre yazılır
     PPTXGEN_BUNDLE gerçek PPTX için
   Canlı model/OCR/arama çağrısı yok. Taklit model, canlı üretim kalitesini kanıtlamaz.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http'), crypto = require('node:crypto'), zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');
const { AsyncLocalStorage } = require('node:async_hooks');
const { pathToFileURL } = require('node:url');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, yeniSunucu, duzenek } = require('./_capraz-duzenek.js');

const EV = os.homedir();
const DENO = [process.env.H7_DENO, path.join(EV, '.deno/bin/deno')].filter(Boolean).find((p) => fs.existsSync(p)) || (() => { const r = spawnSync('which', ['deno']); return r.status === 0 ? String(r.stdout).trim() : null; })();
const DENO_DIR = process.env.H7_DENO_DIR || null;
const PDF = process.env.H7_PDF || path.join(EV, 'Downloads/kaynakçalar/Chen ve Cheung (2025).pdf');
const BUNDLE = [process.env.PPTXGEN_BUNDLE].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const UNPDF = DENO_DIR && fs.existsSync(path.join(DENO_DIR, 'npm/registry.npmjs.org/unpdf'));
const ORTAM = !!(DENO && UNPDF && fs.existsSync(PDF));
const atla = (ne) => console.log('  ATLANDI  ' + ne + ' — ortam: ' + (!DENO ? 'deno yok' : !UNPDF ? 'H7_DENO_DIR (unpdf önbelleği) yok' : !fs.existsSync(PDF) ? 'H7_PDF yok' : 'Chrome yok'));
const bosluk = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/* ---------------- A: gerçek çıkarma (summarize-document dilimi + Deno + unpdf) ---------------- */
const SD = 'supabase/functions/summarize-document/index.ts';
const cikariciKur = (dir) => {
  const js = ts.transpileModule(readSource(SD), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const ust = new Set(); for (const m of js.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm)) ust.add(m[1] || m[2]);
  const al = new Map(), kuyruk = ['extractPdfPagesWithEquations', 'mapSymbolPua', 'detectAndFormatPdfTables'];
  while (kuyruk.length) { const n = kuyruk.shift(); if (al.has(n)) continue; const s = sliceDeclaration(js, n); al.set(n, s);
    for (const id of new Set(s.match(/[A-Za-z_$][\w$]*/g))) if (id !== n && ust.has(id) && !al.has(id) && !['extractText', 'getDocumentProxy'].includes(id)) kuyruk.push(id); }
  /* işleyicideki sıra (index.ts "application/pdf" dalı): getDocumentProxy → extractPdfPagesWithEquations (hata → extractText + mapSymbolPua)
     → "--- SAYFA N ---" işaretleri → detectAndFormatPdfTables → textLen < 200 || textLen < fileSize/500 ise taranmış/başarısız (OCR anahtarı
     yerelde yok → SCANNED_PDF). Çıktı yalnız stdout'a (JSON); dosyaya ya da günlüğe metin yazılmaz. */
  fs.writeFileSync(path.join(dir, 'cikar.mjs'), 'import { extractText, getDocumentProxy } from "npm:unpdf";\n' + [...al.values()].reverse().join('\n\n') + `
const bytes = await Deno.readFile(Deno.args[0]); const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map((b) => b.toString(16).padStart(2, "0")).join(""); let out;
try { const pdf = await getDocumentProxy(new Uint8Array(bytes)); let pages, yol = "denklem";
  try { pages = (await extractPdfPagesWithEquations(pdf)).pages; } catch (_) { yol = "duz"; pages = (await extractText(pdf, { mergePages: false })).text.map(mapSymbolPua); }
  const metin = detectAndFormatPdfTables(pages.map((p, i) => "--- SAYFA " + (i + 1) + " ---\\n" + p).join("\\n\\n")), n = metin.trim().length, ok = !(n < 200 || n < bytes.length / 500);
  out = ok ? { ok, yol, hash, sayfa: pages, harf: n, metin } : { ok, hata: "SCANNED_PDF", hash, harf: n };
} catch (e) { out = { ok: false, hata: "SCANNED_PDF", hash, ad: String(e && e.name || "Error") }; }
console.log(JSON.stringify(out));
`);
  return [...al.keys()];
};
let CIK = null;
const cikar = (dosya) => { if (!CIK) { CIK = fs.mkdtempSync(path.join(os.tmpdir(), 'acadex-h7-')); cikariciKur(CIK); }
  const r = spawnSync(DENO, ['run', '--cached-only', '--no-lock', '--no-config', '--allow-read', path.join(CIK, 'cikar.mjs'), dosya], { env: Object.assign({}, process.env, { DENO_DIR, NO_COLOR: '1' }), encoding: 'utf8', maxBuffer: 64 << 20, timeout: 240000 });
  const son = String(r.stdout || '').trim().split('\n').pop(); assert.ok(son && son[0] === '{', 'çıkarıcı çıktı vermedi: ' + String(r.stderr || '').slice(-300)); return JSON.parse(son); };
let BELGE = null;
const belge = () => BELGE || (BELGE = cikar(PDF));

test('A0 çıkarıcı summarize-document kaynağından dilimlenir (kopya yok): üç giriş işlevi + yardımcılar; işleyici sırası ve eşik kaynakta aynı', () => {
  const src = readSource(SD), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acadex-h7a-'));
  try { const ad = cikariciKur(dir); assert.ok(ad.length >= 10 && ad.includes('rebuildPageText') && ad.includes('SYMBOL_PUA'), ad.join(' ')); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  assert.ok(/import \{ extractText, getDocumentProxy \} from "npm:unpdf"/.test(src), 'kaynak');
  assert.ok(/const pdf = await getDocumentProxy\(fileBytes\)[\s\S]{0,1200}const res = await extractPdfPagesWithEquations\(pdf\)[\s\S]{0,900}const \{ text \} = await extractText\(pdf, \{ mergePages: false \}\)\s*pdfPages = text\.map\(mapSymbolPua\)/.test(src), 'kaynak');
  assert.ok(/pdfPages\.map\(\(pageText, idx\) => `--- SAYFA \$\{idx \+ 1\} ---\\n\$\{pageText\}`\)\.join\('\\n\\n'\)\s*extractedText = detectAndFormatPdfTables\(pdfTextWithPageMarkers\)/.test(src), 'kaynak');
  assert.ok(/if \(textLen < 200 \|\| textLen < \(fileSize \/ 500\)\) \{\s*isScannedOrFailed = true/.test(src), 'kaynak');
  /* bozuk/taranmış + OCR anahtarı yok → SCANNED_PDF → belge 'failed', 400, kart oluşmaz */
  assert.ok(/console\.warn\("OCR_SPACE_API_KEY not configured\. Falling back to scanned error\."\)\s*throw new Error\("SCANNED_PDF"\)/.test(src), 'kaynak');
  assert.ok(/catch \(extractionError: any\) \{\s*console\.error\("Text extraction failed: ", extractionError\)\s*await markFailed\(serviceClient, documentId\)[\s\S]{0,1500}status: 400/.test(src), 'SCANNED_PDF → failed + 400');
});

test('A1 gerçek PDF gerçek çıkarma: sayfa sayısı pdfinfo ile aynı; makalenin kendi bulgusu (g+ = 0.804) ve örnek çalışma (e.g., g+ = 0.533) metinde; belge kimliği sha256', () => {
  if (!ORTAM) return atla('A1');
  const b = belge(); assert.equal(b.ok, true, JSON.stringify(Object.assign({}, b, { metin: undefined, sayfa: undefined })));
  const pi = spawnSync('pdfinfo', [PDF], { encoding: 'utf8' }); if (pi.status === 0) assert.equal(b.sayfa.length, +(/Pages:\s+(\d+)/.exec(pi.stdout) || [])[1], 'sayfa sayısı');
  assert.equal(b.hash, crypto.createHash('sha256').update(fs.readFileSync(PDF)).digest('hex'), 'belge kimliği = dosyanın sha256 (summary_cache anahtarı)');
  const t = bosluk(b.metin); assert.ok(b.harf > 50000, 'metin uzunluğu ' + b.harf);
  assert.match(t, /the overall effect size of Gen-AI on students['’] learning outcomes was large \(g\+ = 0\.804/, 'kendi bulgusu');
  assert.match(t, /Different effectiveness is reported \(e\.g\., g\+ = 0\.533 in Sun & Zhou, 2024/, 'örnek çalışma');
  assert.ok(t.indexOf('Different effectiveness is reported') < 60000 && t.indexOf('overall effect size of Gen-AI on students') < 60000, 'ikisi de istemcinin cardText sınırı (60 bin) içinde');
});

test('A2 bozuk belge güvenli reddedilir: kesik PDF, %PDF başlıklı rastgele bayt, boş dosya → ok:false, SCANNED_PDF; çıktıda metin/yığın yok', () => {
  if (!ORTAM) return atla('A2');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acadex-h7b-'));
  try { const ham = fs.readFileSync(PDF), D = { kesik: ham.subarray(0, 1500), rastgele: Buffer.concat([Buffer.from('%PDF-1.7\n'), crypto.randomBytes(6000)]), bos: Buffer.alloc(0) };
    for (const [ad, buf] of Object.entries(D)) { const f = path.join(dir, ad + '.pdf'); fs.writeFileSync(f, buf); const r = cikar(f);
      assert.equal(r.ok, false, ad); assert.equal(r.hata, 'SCANNED_PDF', ad); assert.ok(!('metin' in r) && !/at |\n/.test(JSON.stringify(r)), ad + ': ' + JSON.stringify(r)); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('G1 summarize-document çıkarılan metni günlüğe yazmaz: çıkarma bölümündeki console.* satırlarında metin değişkeni yalnız .length ile', () => {
  const src = readSource(SD), i0 = src.indexOf('if (mimeType === "text/plain") {'), i1 = src.indexOf('// Validate extracted text content', i0); assert.ok(i0 > 0 && i1 > i0);
  const satir = src.slice(i0, i1).split('\n').filter((l) => /console\.(log|warn|error|info)\(/.test(l));
  assert.ok(satir.length >= 5, 'günlük satırları bulundu');
  satir.forEach((l) => { const kalan = l.replace(/(extractedText|ocrText|text|pageText|pdfPages|ocr\.text|ocrOnbellek\.text)(\?)?\.(trim\(\)\.)?length/g, ''); assert.ok(!/\$\{(extractedText|ocrText|pdfPages|pageText)\b|,\s*(extractedText|ocrText|pdfPages)\s*\)/.test(kalan), l.trim()); });
});

/* ---------------- B/C: gerçek sunum-research işleyicisi + gerçek Chrome istemcisi ---------------- */
/* ESKI_SRV / ESKI_INK: yalnız eski (R4) davranışın yeniden üretimi için dosya yolu; normal koşuda tanımsız */
const eskiOku = (ad) => process.env[ad] ? fs.readFileSync(process.env[ad], 'utf8').replace(/\r\n/g, '\n') : null;
const SRV = ts.transpileModule(eskiOku('ESKI_SRV') || readSource('supabase/functions/sunum-research/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
/* cümle: SOURCES bloğunda (boşluk normalleştirilmiş) çapayı içeren cümle; büyük harfle başlayan sonraki cümleye kadar */
const cumle = (t, re) => { const m = re.exec(t); if (!m) return null; let a = m.index, b = m.index;
  while (a > 0 && !/[.!?] $/.test(t.slice(a - 2, a))) a--; while (b < t.length && !(/[.!?]/.test(t[b]) && / [A-Z0-9]/.test(t.slice(b + 1, b + 3)) && !/(?:e\.g|i\.e|vs|et al)$/.test(t.slice(Math.max(0, b - 5), b)))) b++;
  return t.slice(a, b + 1).trim(); };
/* yazım modeli taklidi: bütün metin SOURCES bloğundan seçilir; yalnız "karisik" kipte Findings maddesi örnek çalışmanın sayısını ana sonuç
   diye yeniden yazar (karşı örneğin canlandırdığı model hatası; sayı belgeden okunur, sabit değildir) */
const CODEX_BULGU = 'The overall effect size of Gen-AI on students’ learning outcomes was large (g+ = 0.804), estimated with a random effects model.';
/* #95-R4H §2: makalenin 0.804'ten sonraki cümlesindeki ayrıntı (etki büyüklüklerinin dağılımı heterojen); REPEAT_AYRINTI sözlüğünde terimi YOK */
const CODEX2_BULGU = 'The overall 0.804 effect came from a highly dispersed distribution of effect sizes across this collection of studies.';
const yazar = (us, kip, nc) => { const t = bosluk(us.slice(us.indexOf('SOURCES:')));
  /* #95-R4 B03: Scope girdisi R3F'deki İLK (başarısız) hâline geri kondu: makalenin özet cümlesi 0.804 sonucunu zaten söyler; Findings aynı sonucu
     p değeriyle verir. R3F bu cümleyi değiştirerek dropEchoes kaybından kaçınmıştı; artık değiştirilmez. */
  const C = { kapsam: cumle(t, /comprehensively synthesized 57 studies/), bulgu: cumle(t, /the overall effect size of Gen-AI on students/), ornek: cumle(t, /Different effectiveness is reported \(e\.g\./),
    yontem: cumle(t, /a random effects model was chosen/), yanlilik: cumle(t, /the trim-and-fill method/), duyarlilik: cumle(t, /sensitivity analysis was conducted/) };
  const eksik = Object.keys(C).filter((k) => !C[k]); if (eksik.length) return { hata: 'SOURCES bloğunda yok: ' + eksik.join(',') };
  const orn = (/g\+ = (\d\.\d+)/.exec(C.ornek) || [])[1];
  /* #95-R4H B03 (Codex): Findings iki madde: 0.804 sonucu rastgele etkiler modeliyle (sayı Scope'ta görüldü, yeni p değeri YOK) + sayısız özgün yöntem
     maddesi (bağımsız kodlama; belgenin kendi cümlesi). Eski üretim sırasında (dropRepeats → dropEchoes) ilk madde siliniyordu. Girdi bu testte sabittir. */
  const kod = cumle(t, /Coding procedures were implemented/);
  if ((kip === 'codex' || kip === 'codex2') && !kod) return { hata: 'SOURCES bloğunda yok: kodlama' };
  const S = [['Scope of the meta-analysis', C.kapsam, C.yontem], ['Findings', kip === 'karisik' ? 'Generative AI raised university students’ learning outcomes with an overall effect of g+ = ' + orn + ' [1]' : kip === 'codex' ? [CODEX_BULGU, kod] : kip === 'codex2' ? [CODEX2_BULGU, kod] : C.bulgu, C.duyarlilik],
    ['Earlier studies differ', C.ornek, C.kapsam], ['Method', C.yontem, C.bulgu], ['Publication bias check', C.yanlilik, C.duyarlilik], ['Sensitivity analysis', C.duyarlilik, C.yanlilik]];
  return { title: 'Generative AI and university learning outcomes', cover_image: { q: '', entity: '' },
    slides: Array.from({ length: Math.max(3, Math.min(nc || 6, 6)) }, (_, i) => ({ title: S[i][0], kind: 'list', bullets: [].concat(S[i][1]), notes: S[i][2], src: [1] })) };
};
const sunucuKur = (kip) => {
  const say = { tavily: 0, gYaz: 0, gDiger: 0, groq: 0, dis: [] }, log = [], istek = [], yanit = [], ALS = new AsyncLocalStorage(); let nc = 6;
  const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return hataY(500); }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join('');
      if (/SOURCES:/.test(us)) { say.gYaz++; const y = yazar(us, kip, nc); if (y.hata) { say.yazHata = y.hata; return gm('{"title":'); } return gm(JSON.stringify(y)); }
      say.gDiger++; return hataY(503); }
    if (/api\.groq\.com/.test(url)) { say.groq++; return hataY(503); }
    say.dis.push((ALS.getStore() || '?') + ' ' + url.replace(/^(https?:\/\/[^/?#]+).*$/, '$1')); return hataY(404); };      /* hangi eylemin (research/illustrate…) dışarı çıktığı */
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-capraz', is_anonymous: false } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const srv = http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end();
    let govde = null; try { govde = JSON.parse(b); } catch (e) { govde = null; }
    if (govde && govde.action === 'research') { istek.push(govde); nc = +govde.contentCount || nc; }
    const lg = console.log, w = console.warn, e = console.error; console.log = (...a) => log.push(a.join(' ')); console.warn = (...a) => log.push(a.join(' ')); console.error = (...a) => log.push(a.join(' '));
    let st = 500, j = null; try { const x = await ALS.run(String(govde && govde.action || '?'), () => h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: b }))); st = x.status; j = await x.json().catch(() => null); }
    finally { console.log = lg; console.warn = w; console.error = e; }
    if (govde && govde.action === 'research') yanit.push({ st, engine: j && j.engine, slides: j && Array.isArray(j.slides) ? j.slides.map((s) => ({ title: s.title, kind: s.kind, plan: s.plan })) : null, belge: j && j.belge ? (j.belge.parca || []).length : null });
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); }); });
  return { srv, say, log, istek, yanit };
};

const BAYAT = read('tests/sunum-93-bayat.js');
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = s.indexOf(b, i + a.length); assert.ok(j > i); return s.slice(i, j); };
const unzip = new Function('zlib', 'assert', 'return (' + cut(BAYAT, 'const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlib, assert);
const xmlMetin = new Function('return (' + cut(BAYAT, 'const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();

const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n", CAPA = '  window.__S = { set:';
const GOVDE = async function (S, d, bekle, sakin, G, R) {
  window.currentUserProfile = { department: 'Eğitim Bilimleri', full_name: 'Deneme' }; window.print = function () {};
  var X = window.__X, Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); }, GID = R.gid = [];
  var xhr = function (port, body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
  var http = function (st) { var e = new Error('Edge Function returned a non-2xx status code'); e.name = 'FunctionsHttpError'; e.context = { status: st }; return Promise.resolve({ data: null, error: e }); };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; GID.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research') return xhr(G.port, b).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : http(r.st || 503); });
    return http(503); };      /* başka işlev (puanlama, yönetmen) yok: sahte puan ya da yedek içerik üretilmez */
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); }; }
  await sakin();
  await window.axSunumPlot({ cardId: G.kart, n: 8 }); await bekle(400);
  var wb = Qp('[data-pl-web]'); if (wb) wb.checked = false;
  var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); }
  var sy = Qp('[data-pl-story]'); sy.value = 'problem'; sy.dispatchEvent(new Event('change', { bubbles: true }));
  R.kaynak = (d.querySelector('[data-plotdlg] input[name=pl-src]:checked') || {}).value; R.secili = (Qp('[data-pl-doc]') || {}).value;
  Qp('[data-pl-go]').click(); await bekle(2500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(300);
  var pr = Qp('[data-pl-print]'); if (X.ic('deck.slides.length') > 0 && pr && pr.offsetParent !== null) pr.click();
  await bekle(4000); await sakin();
  var IZ = 'JSON.stringify([imOtoIs ? 1 : 0, fqKos ? 1 : 0, typeof fqIsVar === "function" && fqIsVar(deck) ? 1 : 0, kaliteBusy ? 1 : 0, undoS.length])';
  for (var k = 0, once = null; k < 80; k++) { var a = X.ic(IZ); if (a === once && /^\[0,0,0,0,\d+\]$/.test(a)) break; once = a; await bekle(2500); }
  R.deste = X.ic('JSON.stringify({ title: deck.title, lang: deck.lang, n: deck.slides.length, sl: deck.slides.map(function (s) { return { lay: s.lay, plan: s.plan && s.plan.id || null, src: arr(s.src), txt: arr(s.els).filter(function (e) { return (e.type === "t" || e.type === "ul" || e.type === "h") && e.text && !e.muted; }).map(function (e) { return e.text; }), not: s.notes || "" }; }), kaynaklar: arr(deck.kaynaklar).map(function (k) { return { sid: k.sid, tur: k.tur, ref: k.ref, baslik: k.baslik, url: k.url || "", parca: arr(k.parca).map(function (p) { return p.metin; }) }; }), yol: plotMeta && plotMeta.yol, via: plotMeta && plotMeta.via, kapi: deck.yol && deck.yol.kapi || null, yayin: typeof yayinKarar === "function" ? yayinKarar(deck).durum : null })');
  R.bulgu = X.ic('JSON.stringify(qaListe(deck).bulgu.map(function (x) { return [x.code, x.slideIndex == null ? null : x.slideIndex + 1, arr(x.why).join(" ")]; }))');
  var b = d.querySelector('[data-pdf]'); if (b) { b.click(); await bekle(700); var pb = d.querySelector('[data-print]');
    if (pb) { R.pdf = [].slice.call(pb.children).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }); R.pdfHtml = { css: [].map.call(d.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n'), html: pb.outerHTML }; }
    window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await bekle(100); }
  if (window.PptxGenJS) { try { await X.ic('exportPptx(null)'); } catch (e) { R.pptxHata = String(e && e.message || e); } R.pptx = window.__pptx[window.__pptx.length - 1] || null; }
};

const kos = async (kip, b) => {
  const Z = duzenek({ ink: eskiOku('ESKI_INK') || read('js/acadex-ink.js') }), H = yeniSunucu({ senkron: true }), S = sunucuKur(kip);
  await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); await new Promise((r) => S.srv.listen(0, '127.0.0.1', r));
  const kart = 'kart-' + b.hash.slice(0, 12), ad = path.basename(PDF);
  /* özet kartı: summarize-document'in özet modeli ÖZDEŞLİK taklidi — bölümler çıkarılan sayfaların kendisi (metin uydurulmaz) */
  H.DB.study_cards = [{ id: kart, user_id: 'u-capraz', created_at: '2026-12-08T10:00:00Z', document_id: b.hash, course_tag: 'EDU 501', summary: '', documents: { file_name: ad },
    sections: b.sayfa.map((p, i) => ({ heading: 'Page ' + (i + 1), content: p })), key_points: [], key_terms: [] }];
  try {
    let h = Z.sayfa('ok', H.srv.address().port, 0, 'await (' + GOVDE.toString() + ')(S, d, bekle, sakin, ' + JSON.stringify({ port: S.srv.address().port, kart }) + ', R);');
    assert.equal(h.split(CAPA).length, 2, 'kanca yeri'); h = h.replace(CAPA, () => KANCA + CAPA);
    if (BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    const R = await Z.kos('h7-' + kip + '.html', 'h7' + kip, h, ['--window-size=1280,900', '--virtual-time-budget=400000']);
    if (process.env.H7_DOK) fs.writeFileSync(path.join(process.env.H7_DOK, 'h7-' + kip + '.json'), JSON.stringify({ deste: JSON.parse(R.deste || 'null'), bulgu: JSON.parse(R.bulgu || 'null'), gid: R.gid, say: S.say, nc: S.istek.map((q) => q.contentCount), yanit: S.yanit }, null, 1));      /* teşhis dökümü (belge metni değil, deste) */
    return { R, say: S.say, log: S.log, istek: S.istek, kart, ad, S };
  } finally { H.srv.close(); S.srv.close(); Z.temizle(); }
};
const SONUC = {};
const uc = (kip) => SONUC[kip] || (SONUC[kip] = kos(kip, belge()));

test('C1 uçtan uca (doğru yazım): belgeden yolu → gerçek sunum-research işleyicisi → kaynaklı içerik; web kapalı, arama yok, kaynakça yalnız belge; PDF ve PPTX', async () => {
  if (!ORTAM || !CHROME) return atla('C1');
  const b = belge(), { R, say, istek, kart, ad, S } = await uc('sadik'); assert.ok(!R.hata, R.hata);
  /* istek: gerçek istemcinin kurduğu gövde; kaynak metin kartın (yani çıkarılan sayfaların) metni */
  assert.equal(R.kaynak, 'doc'); assert.equal(R.secili, kart); assert.equal(istek.length, 1, 'tek araştırma isteği: ' + R.gid.join(' '));
  const q = istek[0]; assert.equal(q.action, 'research'); assert.equal(q.story, 'problem'); assert.ok(q.sourceText.length > 50000 && q.sourceText.length <= 60000, 'cardText ' + q.sourceText.length);
  assert.ok(bosluk(b.metin).indexOf(bosluk(q.sourceText.split('\n').filter((l) => !/^## /.test(l)).slice(0, 3).join('\n')).slice(0, 200)) >= 0, 'gönderilen metin çıkarılan metnin kendisi');
  assert.ok(!q.hedefliArama, 'hedefli web araması gönderilmez');
  assert.equal(say.tavily, 0, 'web araması yok'); assert.equal(say.gYaz, 1, 'tek yazım çağrısı'); assert.ok(!say.yazHata, say.yazHata); /* araştırma isteği hiçbir dış adrese çıkmaz; fotoğraf araması (illustrate / kapak 'images', web seçeneğinden bağımsız ayrı özellik) yalnız görsel arşivine
     gider ve taklitte boş döner. İkisi ayrı raporlanır. */
  assert.deepEqual(say.dis.filter((x) => !/^(illustrate|images) /.test(x)), [], 'araştırma dışarı çıkmaz: ' + say.dis.join(' '));
  say.dis.forEach((x) => assert.match(x, /^(illustrate|images) https:\/\/(commons\.wikimedia\.org|[a-z]+\.wikipedia\.org|api\.wikimedia\.org)$/, 'görsel arşivi dışı: ' + x));
  R.foto = say.dis.length;
  const D = JSON.parse(R.deste); assert.equal(D.via, 'docstory', JSON.stringify(D.yol)); assert.equal(D.lang, 'en');
  /* kaynak kaydı: tek kaynak, belge, kart kimliğine bağlı; parçalar belgenin birebir metni (sunucu parcaKur) */
  assert.equal(D.kaynaklar.length, 1, JSON.stringify(D.kaynaklar.map((k) => [k.tur, k.baslik])));
  const K = D.kaynaklar[0]; assert.equal(K.tur, 'belge'); assert.equal(K.ref, kart); assert.equal(K.url, ''); assert.ok(K.parca.length >= 2, 'parça ' + K.parca.length);
  const tb = bosluk(b.metin); K.parca.forEach((p) => assert.ok(tb.indexOf(bosluk(p)) >= 0, 'parça belgede birebir: ' + p.slice(0, 80)));
  /* içerik asetatları belgeden; Findings makalenin KENDİ bulgusunu taşır */
  const ic = D.sl.filter((s) => s.src.length); assert.ok(ic.length >= 4, 'kaynaklı asetat ' + ic.length); ic.forEach((s) => assert.deepEqual(s.src, [K.sid], 'asetat kaynağı yalnız belge'));
  const f = D.sl.find((s) => /^Findings/.test(s.txt[0] || '')); assert.ok(f && /0\.804/.test(f.txt.join(' ')), 'Findings 0.804');
  /* #95-R4 B03: özgün plan öğesi (p2) korunur; sunucu hiçbir asetatı "boş" diye düşürmez; destekli ayrıntı (p değeri) Findings'te kalır */
  assert.equal(f.plan, 'p2', 'Findings plan kimliği'); assert.match(f.txt.join(' '), /p < 0\.000/, 'destekli ayrıntı');
  const sy = S.yanit[0].engine.sayi; assert.equal(sy.bos, 0, JSON.stringify(sy)); assert.deepEqual(sy.dusen, []); assert.equal(sy.uretilen, sy.istenen);
  assert.ok(!D.sl.some((s) => s.src.length && s !== f && /0\.533/.test(s.txt.join(' ')) && /^Findings/.test(s.txt[0] || '')), '0.533 ana bulguya dönüşmez');
  const kod = JSON.parse(R.bulgu); assert.ok(!kod.some((x) => x[0] === 'CLAIM_SCOPE_TOO_BROAD' && /example study|örnek çalışma/.test(x[2])), JSON.stringify(kod));
  /* #96-P0 (Codex P0-b): belgeden yolu sunucunun teslim kapısını desteye taşır. Bu düzenekte anlam denetimi yapılamıyor (sağlayıcı 503) ve özgün belge metni
     okunamıyor (taklit veritabanı boş) → kapı "yapilamadi" + kaynak "ozet"; hazır olma kararı bunu kaybetmez. Eski istemcide (ESKI_INK) kapı desteye hiç ulaşmıyordu. */
  if (!process.env.ESKI_INK && !process.env.ESKI_SRV) { assert.equal(q.sourceDocId, b.hash, 'belge kimliği istekte'); assert.equal(S.yanit[0].engine.kapi.denetim, 'yapilamadi'); assert.equal(S.yanit[0].engine.belge.tur, 'ozet');
    assert.ok(D.kapi && D.kapi.denetim === 'yapilamadi' && D.kapi.belge === 'ozet', 'kapı destede: ' + JSON.stringify(D.kapi)); assert.ok(kod.some((x) => x[0] === 'EVIDENCE_CHECK_INCOMPLETE'), 'bulgu: ' + JSON.stringify(kod.map((x) => x[0])));
    assert.ok(D.yayin !== 'ready' && D.yayin !== 'ready_warn', 'denetlenmemiş belge destesi hazır sayılmaz: ' + D.yayin); }
  /* belge destesinde kaynakça ASETATI yok (tasarım: sunucu belge yolunda sources: [] döner, kaynakça yalnız web/wiki kaynağından kurulur;
     belge kaynak kaydında tur 'belge' + parçalarıyla durur). Dış adres de yok. Bu R3-FINAL'de değiştirilmedi (yeni özellik yasak). */
  assert.ok(!D.sl.some((s) => s.lay === 'refs'), 'belge destesinde kaynakça asetatı yok');
  assert.equal(D.n, 8, 'istenen 8 sayfa: ' + D.sl.map((s) => s.lay).join(','));
  /* PDF (yazdırma kutusu) ve PPTX: bulgu metni çıktıda, adres yok */
  assert.ok(R.pdf && R.pdf.length === D.n, 'PDF sayfa = asetat'); const pt = R.pdf.join(' | ');
  assert.ok(/0\.804/.test(pt) && /Findings/.test(pt), 'PDF Findings bölümü + bulgu'); assert.ok(!/https?:\/\//.test(pt), 'PDF dış adres taşımaz');
  if (process.env.H7_CIKTI) { fs.mkdirSync(process.env.H7_CIKTI, { recursive: true }); fs.writeFileSync(path.join(process.env.H7_CIKTI, 'h7-pdf-kutu.json'), JSON.stringify([Object.assign({ i: 0 }, R.pdfHtml)])); }
  if (!BUNDLE) return console.log('  ATLANDI  C1 PPTX — PPTXGEN_BUNDLE yok');
  assert.ok(R.pptx, 'PPTX üretildi ' + (R.pptxHata || '')); const z = unzip(Buffer.from(R.pptx, 'base64')), sl = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
  assert.equal(sl.length, D.n, 'PPTX asetat sayısı'); const px = sl.map((k) => xmlMetin(z[k])).join(' | '); assert.ok(/0\.804/.test(px) && /Findings/.test(px), 'PPTX Findings bölümü + bulgu');
  if (process.env.H7_CIKTI) fs.writeFileSync(path.join(process.env.H7_CIKTI, 'h7-belge.pptx'), Buffer.from(R.pptx, 'base64'));
});

test('C1c #95-R4H B03 Codex: Findings = [0.804 + rastgele etkiler modeli, sayısız bağımsız kodlama yöntemi]; gerçek işleyicide üretim sırası (dropRepeats → dropEchoes → boş/birleştirme) ikisini de korur; plan p2, sayım tam; PDF ve PPTX\'te ikisi de; 0.533 ana bulgu değil', async () => {
  if (!ORTAM || !CHROME) return atla('C1c');
  const { R, S, say } = await uc('codex'); assert.ok(!R.hata, R.hata); assert.ok(!say.yazHata, say.yazHata); assert.equal(say.gYaz, 1, 'tek yazım çağrısı');
  const sv = S.yanit[0].slides.find((s) => /^Findings/.test(s.title)); assert.ok(sv, 'sunucu yanıtında Findings: ' + JSON.stringify(S.yanit[0].slides));
  const D = JSON.parse(R.deste), f = D.sl.find((s) => /^Findings/.test(s.txt[0] || '')); assert.ok(f, 'Findings asetatı');
  const ft = f.txt.join(' '); assert.match(ft, /0\.804/, 'ana bulgu'); assert.match(ft, /random effects model/, 'özgün yöntem ilişkisi'); assert.match(ft, /Coding procedures were implemented/, 'bağımsız kodlama maddesi');
  assert.equal(f.plan, 'p2'); const sy = S.yanit[0].engine.sayi; assert.equal(sy.bos, 0, JSON.stringify(sy)); assert.deepEqual(sy.dusen, []); assert.equal(sy.uretilen, sy.istenen);
  const sc = D.sl.find((s) => /^Scope/.test(s.txt[0] || '')); assert.ok(sc && /comprehensively synthesized 57 studies/.test(sc.txt.join(' ')), 'Scope kendi görevinde (özet)');
  assert.ok(!/0\.533/.test(ft), '0.533 Findings\'te yok');
  const pt = R.pdf.join(' | '); assert.ok(/random effects model/.test(pt) && /Coding procedures were implemented/.test(pt) && /0\.804/.test(pt), 'PDF Findings ayrıntısı');
  if (!BUNDLE) return console.log('  ATLANDI  C1c PPTX — PPTXGEN_BUNDLE yok');
  const z = unzip(Buffer.from(R.pptx, 'base64')), px = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | ');
  assert.ok(/random effects model/.test(px) && /Coding procedures were implemented/.test(px) && /0\.804/.test(px), 'PPTX Findings ayrıntısı');
});

test('C1d #95-R4H §2 sözlük dışı özgün ayrıntı: Findings = [0.804 + dağılım/heterojenlik ayrıntısı (sözlükte terim yok, makalede sayının yanında), sayısız kodlama]; gerçek işleyici üretim sırasında ikisi de kalır; plan p2, sayım tam; PDF ve PPTX\'te ikisi de', async () => {
  if (!ORTAM || !CHROME) return atla('C1d');
  const { R, S, say } = await uc('codex2'); assert.ok(!R.hata, R.hata); assert.ok(!say.yazHata, say.yazHata);
  const D = JSON.parse(R.deste), f = D.sl.find((s) => /^Findings/.test(s.txt[0] || '')); assert.ok(f, 'Findings asetatı');
  const ft = f.txt.join(' '); assert.match(ft, /highly dispersed distribution of effect sizes/, 'özgün ayrıntı: ' + ft); assert.match(ft, /Coding procedures were implemented/, 'kodlama maddesi');
  assert.equal(f.plan, 'p2'); const sy = S.yanit[0].engine.sayi; assert.equal(sy.bos, 0, JSON.stringify(sy)); assert.deepEqual(sy.dusen, []); assert.equal(sy.uretilen, sy.istenen);
  const pt = R.pdf.join(' | '); assert.ok(/highly dispersed distribution/.test(pt) && /Coding procedures were implemented/.test(pt), 'PDF Findings ayrıntısı');
  if (!BUNDLE) return console.log('  ATLANDI  C1d PPTX — PPTXGEN_BUNDLE yok');
  const z = unzip(Buffer.from(R.pptx, 'base64')), px = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | ');
  assert.ok(/highly dispersed distribution/.test(px) && /Coding procedures were implemented/.test(px), 'PPTX Findings ayrıntısı');
});

test('K1 karşı örnek: model örnek çalışmanın değerini (g+ = 0.533) "Findings"e ana sonuç diye yazarsa → CLAIM_SCOPE_TOO_BROAD (Findings asetatında); aynı cümle arka plan asetatında serbest', async () => {
  if (!ORTAM || !CHROME) return atla('K1');
  const { R } = await uc('karisik'); assert.ok(!R.hata, R.hata);
  const D = JSON.parse(R.deste), kod = JSON.parse(R.bulgu), fi = D.sl.findIndex((s) => /^Findings/.test(s.txt[0] || '')), ei = D.sl.findIndex((s) => /^Earlier studies/.test(s.txt[0] || ''));
  assert.ok(fi > 0 && /0\.533/.test(D.sl[fi].txt.join(' ')), 'Findings asetatı örnek değeri taşıyor');
  const k = kod.filter((x) => x[0] === 'CLAIM_SCOPE_TOO_BROAD' && /example study|örnek çalışma/.test(x[2]));
  assert.deepEqual(k.map((x) => x[1]), [fi + 1], JSON.stringify(kod));
  assert.ok(ei > 0 && !k.some((x) => x[1] === ei + 1), 'arka plan asetatı bulgu almaz');
  /* doğru yazımda aynı bulgu yok (C1) — iki koşunun tek farkı Findings maddesi */
  const S = JSON.parse((await uc('sadik')).R.bulgu); assert.ok(!S.some((x) => x[0] === 'CLAIM_SCOPE_TOO_BROAD' && /example study|örnek çalışma/.test(x[2])));
});

test('G2 sunucu günlüğü belge metnini taşımaz: 80 harflik hiçbir belge penceresi günlükte yok; günlük satırları kısa', async () => {
  if (!ORTAM || !CHROME) return atla('G2');
  const b = belge(), { log } = await uc('sadik'), L = log.join('\n'), t = bosluk(b.metin); assert.ok(log.length > 0, 'günlük var');
  for (let i = 0; i + 80 < Math.min(t.length, 60000); i += 97) { const w = t.slice(i, i + 80); assert.ok(L.indexOf(w) < 0, 'günlükte belge metni: ' + w); }
  const uzun = log.filter((l) => l.length > 2000); assert.deepEqual(uzun.map((l) => l.slice(0, 120)), [], 'uzun günlük satırı');
});

summary();
