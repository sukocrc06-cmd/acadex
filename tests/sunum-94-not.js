/* ==========================================================================
   ACADEX — #94 F-02: reddedilen konuşmacı notu geri gelmez; anlam denetimi sayımı dürüst (tests/sunum-94-not.js)  (08.12.2026)

   Gerçek sunucu istek yolu (supabase/functions/sunum-research, Deno.serve), Gemini/Groq/Tavily TAKLİT; ağ yok.
   F02-1 tek cümlelik not anlam denetiminde reddedilince yanıtta not BOŞ (önce `if (nt)` boş sonuçta reddedilen özgün notu bırakıyordu)
   F02-2 çok cümlelik notta yalnız reddedilen cümle düşer, öteki kalır
   F02-3 paket dışı / uydurma / yinelenen kimlik uygulanmaz; check.meaning.checked = paketteki yanıtlanan FARKLI kimlik sayısı
   F02-M mutasyonlar: eski satırlar geri gelirse F02-1 / F02-3 düşer
   Taklit model kalitesini kanıtlamaz; canlı Gemini/Groq çağrısı yapılmadı.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
let AG = 0;

const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const METIN = 'Rönesans 14. yüzyılda İtalya’da başladı ve 17. yüzyıla kadar sürdü. Floransa atölyeleri 1450 sonrasında 30 büyük sipariş aldı. Sanatçılar doğaya sadık tasvirler üretti.';
const KAYNAK = [{ url: 'https://www.sanat.gov.tr/ronesans', title: 'Rönesans sanatı', content: METIN, raw_content: METIN + ' Giotto yaşamdan çizimi yeniden başlattı.', score: 0.9, published_date: '2025-02-01' },
  { url: 'https://www.kultur.gov.tr/ronesans', title: 'Rönesans dönemleri', content: METIN, raw_content: METIN, score: 0.8, published_date: '2025-01-10' }];
const ARAMA = { queries: ['rönesans sanatı', 'rönesans dönemleri'], en: 'renaissance art' };
const KOTU = 'Floransa’da 1650 yılında 42 milyon kişi resim atölyelerinde çalıştı.';      /* kaynakta yok: sayı doğrulanmaz → reddedilir */
const IYI = 'Floransa atölyeleri 1450 sonrasında 30 büyük sipariş aldı.';
const YAZAR = { title: 'Rönesans Sanatı', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Rönesansın başlangıcı', kind: 'list', bullets: ['Rönesans 14. yüzyılda İtalya’da başladı.', 'Dönem 17. yüzyıla kadar sürdü.'], notes: KOTU, src: [1] },
  { title: 'Floransa atölyeleri', kind: 'list', bullets: ['Floransa atölyeleri 1450 sonrasında 30 büyük sipariş aldı.', 'Sanatçılar doğaya sadık tasvirler üretti.'], notes: IYI + ' ' + KOTU, src: [1] },
  { title: 'Giotto', kind: 'list', bullets: ['Giotto yaşamdan çizimi yeniden başlattı.', 'Sanatçılar doğaya sadık tasvirler üretti.'], notes: 'Giotto yaşamdan çizimi yeniden başlattı.', src: [2] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });

/* denetçi taklidi: her iddiaya karar; KOTU cümlesi "unsupported"; ek kipte: son kimlik yanıtsız, uydurma kimlik, İYİ cümleye yinelenen "mislabel" + düzeltme */
const denetci = (paket, ek) => { const r = paket.map((p) => ({ k: p.k, v: String(p.claim).includes('42 milyon') ? 'unsupported' : 'ok', why: 'taklit' }));
  if (ek === 'gecersiz') { r[0].v = 'belki'; return { r }; }      /* #95-R1 §9 (Codex): geçerli kimlik, geçersiz karar */
  if (ek) { const iyi = paket.find((p) => /\.n\d+$/.test(p.k) && p.claim === IYI); for (let i = paket.length - 1; i >= 0; i--) if (paket[i] !== iyi && !String(paket[i].claim).includes('42 milyon')) { r.splice(i, 1); break; }      /* #96-P0: paket sırası değişti (not cümleleri sonda); yanıtsız bırakılan kimlik reddedilecek cümle olmamalı */      /* bir paket kimliği yanıtsız kalır (yanıtlanan < gönderilen) */
    r.push({ k: '99.n0', v: 'unsupported', why: 'uydurma kimlik' }); if (iyi) r.push({ k: iyi.k, v: 'mislabel', fix: 'Floransa atölyeleri 30 sipariş aldı.', why: 'yinelenen kimlik' }); }
  return { r }; };

const sunucuKos = async (kaynak, ek) => {
  const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' };
  const P = { paket: null };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: KAYNAK }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sy = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/strict fact checker/i.test(sy)) { P.paket = JSON.parse(us); return gm(JSON.stringify(denetci(P.paket, ek))); }
      if (/SOURCES:/.test(us)) return gm(JSON.stringify(YAZAR));
      return /web research/i.test(sy) ? gm(JSON.stringify(ARAMA)) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) { AG++; return hataY(404); }
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/strict fact checker/i.test(sys)) { P.paket = JSON.parse(us); return gq(JSON.stringify(denetci(P.paket, ek))); }
    if (/web research/i.test(sys)) return gq(JSON.stringify(ARAMA)); if (!/SOURCES:/.test(us)) return gq('{}'); return gq(JSON.stringify(YAZAR));
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify({ action: 'research', topic: 'Rönesans dönemi sanatı', slideCount: 5, contentCount: 3, tone: 'academic', language: 'tr', meaningCheck: true, expandNotes: false }) }));
    return { status: x.status, j: await x.json(), P }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const bul = (S, t) => S.find((s) => s.title === t);

test('F02-1 tek cümlelik not anlam denetiminde reddedilirse yanıtta not boş: reddedilen metin hiçbir asetat notunda yok; reddedilmeyen not aynen kalır', async () => {
  const r = await sunucuKos(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.ok(r.P.paket, 'anlam denetimi çağrılmadı');
  assert.ok(r.P.paket.some((p) => String(p.claim).includes('42 milyon')), 'not cümlesi pakette');
  const S = r.j.slides, a = bul(S, 'Rönesansın başlangıcı'), g = bul(S, 'Giotto'); assert.ok(a && g, S.map((s) => s.title).join(' | '));
  assert.equal(a.notes, '', 'reddedilen tek cümlelik not geri gelmedi');
  assert.ok(S.every((s) => !String(s.notes || '').includes('42 milyon')), 'reddedilen cümle hiçbir notta yok');
  assert.equal(g.notes, 'Giotto yaşamdan çizimi yeniden başlattı.', 'sayısız/desteklenen not değişmez');
});
test('F02-2 çok cümlelik notta yalnız reddedilen cümle düşer, desteklenen cümle kalır', async () => {
  const r = await sunucuKos(); const b = bul(r.j.slides, 'Floransa atölyeleri'); assert.ok(b);
  assert.equal(b.notes, IYI); assert.ok(r.j.check.meaning.flagged >= 2, JSON.stringify(r.j.check.meaning));
});
test('F02-3 paket dışı (uydurma) ve yinelenen kimlik uygulanmaz; checked = yanıtlanan farklı paket kimliği; paketDisi sayılır', async () => {
  const r = await sunucuKos(null, true), M = r.j.check.meaning, b = bul(r.j.slides, 'Floransa atölyeleri');
  assert.equal(b.notes, IYI, 'yinelenen "mislabel" kimlik ilk "ok" kararını ezmedi'); assert.ok(r.P.paket.length >= 2, 'paket en az iki iddia');
  assert.equal(M.checked, r.P.paket.length - 1, 'yanıtlanan farklı paket kimliği (yanıtsız sayılmaz): ' + JSON.stringify(M)); assert.equal(M.gonderilen, r.P.paket.length); assert.equal(M.paketDisi, 1);
});
test('R1-F02-4 (#95-R1 Codex) geçerli kimlik + geçersiz karar ("belki"): denetlenmiş sayılmaz (checked = paket − 1), gecersizKarar sayılır, karar uygulanmaz', async () => {
  const r = await sunucuKos(null, 'gecersiz'), M = r.j.check.meaning; assert.equal(r.status, 200);
  assert.equal(M.checked, r.P.paket.length - 1, JSON.stringify(M)); assert.equal(M.gecersizKarar, 1); assert.equal(M.gonderilen, r.P.paket.length);
  const m = derle(degis(SRV_K, 'if (r?.v !== "ok" && r?.v !== "mislabel" && r?.v !== "unsupported" && r?.v !== "contradicted") { (meaning as any).gecersizKarar = ((meaning as any).gecersizKarar || 0) + 1; continue; }', ''));
  const r2 = await sunucuKos(m, 'gecersiz'); assert.equal(r2.j.check.meaning.checked, r2.P.paket.length, 'mutasyon: eski davranış geçersiz kararı denetlenmiş sayar');
});
test('F02-M mutasyon: (1) eski "if (nt)" satırı reddedilen tek cümlelik notu geri getirir; (2) eski kimlik eşleşmesi yinelenen kararı uygular, yanıtsız iddiayı denetlenmiş sayar', async () => {
  const m1 = derle(degis(SRV_K, 'if (nt) s.notes = nt; else if (s._ns.length) s.notes = "";', 'if (nt) s.notes = nt;'));
  const r1 = await sunucuKos(m1); assert.equal(bul(r1.j.slides, 'Rönesansın başlangıcı').notes, KOTU, 'eski davranış: reddedilen not geri geldi');
  const m2 = derle(degis(degis(SRV_K, 'if (!PK.has(k0) || GOR.has(k0)) {', 'if (false) {'), 'GOR.add(k0); meaning.checked = GOR.size;', 'meaning.checked = payload.length;'));
  const r2 = await sunucuKos(m2, true); assert.notEqual(bul(r2.j.slides, 'Floransa atölyeleri').notes, IYI, 'eski davranış: yinelenen kimliğin düzeltmesi uygulandı');
  assert.equal(r2.j.check.meaning.checked, r2.P.paket.length, 'eski davranış: yanıtsız iddia da denetlenmiş sayıldı');
});
test('F02-AG hiçbir istek taklit sunucular dışına çıkmadı', () => { assert.equal(AG, 0); });

/* ---------- #94-R1 §9: F-02 zinciri — gerçek sunucu yanıtı → istemci (plan penceresi + fromResearch + basım) → hesaba kayıt → başka cihazda (temiz profil)
   hesaptan açılış → gerçek PPTX not sayfaları. Sunucu yanıtı F02-1'in GERÇEK Deno.serve çıktısıdır (model taklit). Chrome ya da pptxgenjs yoksa ATLANDI. ---------- */
const fs = require('node:fs'), zlib = require('node:zlib'), path = require('node:path'), { pathToFileURL } = require('node:url');
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const unzip = (buf) => { const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs); out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl; } return out; };
const xmlMetin = (b) => (b.toString('utf8').match(/<a:t>[^<]*<\/a:t>/g) || []).map((t) => t.slice(5, -6)).join(' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const Z_KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n", Z_CAPA = '  window.__S = { set:';
const Z_GOVDE = async function (S, R, d, bekle, sakin, dur, TEMA, G) {
  window.currentUserProfile = { department: 'Tarih', full_name: 'Deneme' }; window.print = function () {}; var X = window.__X, Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(G.yanit)), error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') return Promise.resolve({ data: { photos: [], cands: [], sayim: {} }, error: null });
    if (b.action === 'critique') return Promise.resolve({ data: { version: 11, quality: { score: 80, issues: [], pass: true } } });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {}, error: null }); };
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); }; }
  var notlar = function () { return X.ic('deck.slides.map(function (s) { return [titleOf(s), s.notes || ""]; })'); };
  await sakin(); S.temaSec(TEMA); await sakin();
  if (G.adim === 'A') {
    await window.axSunumPlot({ topic: 'Rönesans dönemi sanatı', n: 5 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
    Qp('[data-pl-go]').click(); await bekle(1500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(300); var pr = Qp('[data-pl-print]'); if (X.ic('deck.slides.length') > 0 && pr && pr.offsetParent !== null) pr.click();
    await bekle(4000); await dur(3000); await bekle(4000); R.not = notlar(); S.saveNow(); await bekle(3500); await dur(1500); R.son = notlar();
  } else {
    await dur(4000); await bekle(2500); await dur(500); R.not = notlar(); R.n = X.ic('deck.slides.length');
    if (window.PptxGenJS) { var n0 = window.__pptx.length; try { await X.ic('exportPptx(null)'); if (window.__pptx.length === n0) await X.ic('exportPptx(null)'); } catch (e) { R.pptxHata = String(e && e.message || e); } R.pptx = window.__pptx.length > n0 ? window.__pptx[window.__pptx.length - 1] : null; }
  }
};
const zincirKos = async () => { const yanit = (await sunucuKos()).j, Z = duzenek({ ink: read('js/acadex-ink.js') }), H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); const T = { yanit };
  try { const port = H.srv.address().port;
    for (const adim of ['A', 'B']) { let h = Z.sayfa('ok', port, 0, 'await (' + Z_GOVDE.toString() + ')(S, R, d, bekle, sakin, dur, TEMA, ' + JSON.stringify({ adim, yanit }).replace(/</g, '\\u003c') + ');');
      assert.equal(h.split(Z_CAPA).length, 2, 'kanca yeri'); h = h.replace(Z_CAPA, () => Z_KANCA + Z_CAPA); if (BUNDLE && adim === 'B') h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
      T[adim] = await Z.kos('f02-' + adim + '.html', 'f02-' + adim, h, ['--window-size=1280,900', '--virtual-time-budget=240000']); if (T[adim].hata) throw new Error(T[adim].hata); }
    T.db = H.DB.presentation_slides.slice().sort((a, b) => a.order_index - b.order_index).map((r) => r.speaker_notes || '');
  } finally { H.srv.close(); Z.temizle(); } return T; };
if (!CHROME) console.log('  ATLANDI  F02-Z (gerçek Chrome zinciri): Chrome yok — CHROME_BIN ile yol verin. GEÇTİ sayılmadı.');
else test('F02-Z zincir: reddedilen not cümlesi istemcide, hesap kaydında, başka cihazda açılan destede ve gerçek PPTX not sayfalarında YOK; desteklenen notlar aynen taşınır', async () => {
  const T = await zincirKos(), yok = (x, yer) => assert.ok(!JSON.stringify(x).includes('42 milyon'), yer + ': reddedilen cümle geri geldi');
  yok(T.yanit, 'sunucu yanıtı'); yok(T.A.not, 'istemci (basım)'); yok(T.A.son, 'istemci (kayıttan sonra)'); yok(T.db, 'hesap kaydı'); yok(T.B.not, 'B cihazı');
  const bul2 = (L, t) => (L.find((x) => x[0] === t) || [])[1];
  assert.ok(T.db.length >= 3, 'kayıt satırları: ' + T.db.length); assert.equal(bul2(T.B.not, 'Giotto'), 'Giotto yaşamdan çizimi yeniden başlattı.'); assert.ok(T.B.not.some((x) => String(x[1]).includes(IYI)), 'desteklenen cümle taşındı (istemci 5 asetatlık istekte iki listeyi birleştirebilir; cümle birleşen asetatın notunda)');
  assert.deepEqual(T.B.not, T.A.son, 'A cihazının kaydettiği notlar B cihazında birebir');
  if (!BUNDLE) { console.log('  ATLANDI  F02-Z PPTX kısmı: pptxgenjs yok (PPTXGEN_BUNDLE). GEÇTİ sayılmadı.'); return; }
  assert.ok(T.B.pptx, 'PPTX üretilmedi: ' + (T.B.pptxHata || '')); const Zp = unzip(Buffer.from(T.B.pptx, 'base64')), ns = Object.keys(Zp).filter((k) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(k)).map((k) => xmlMetin(Zp[k]));
  assert.ok(ns.length >= T.B.n - 1, 'not sayfası sayısı: ' + ns.length); yok(ns, 'PPTX not sayfaları'); assert.ok(ns.some((t) => t.includes('Giotto yaşamdan çizimi yeniden başlattı.')), 'desteklenen not PPTX\'te');
});

summary();
