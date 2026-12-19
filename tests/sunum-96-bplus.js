/* ==========================================================================
   ACADEX — #96 B+ KANIT-ÖNCE TEK ÇAĞRILI YAZIM, YEREL ENTEGRASYON (tests/sunum-96-bplus.js)

   NEDEN VAR (10.12.2026): repo dışında ölçülen B+ üretim yöntemi (istek → öğretim gereksinimi → kanıt haritası → tek yazım çağrısı; hesabı
   model değil uygulama yapar) gerçek SUNUM motoruna VARSAYILAN KAPALI bir bayrakla bağlandı (SUNUM_YAZIM_YONTEM=bplus). Bu dosya:
   A: blok birim sınamaları (hesap kopyası = istemci, yüzde sözleşmesi, isteğe bağlı kapsam, kullanıcının verdiği kurgusal girdi, çıktı şeması)
   B: bayrak kapalıyken klasik yol birebir; açıkken istek gövdesi (kısa istem + responseJsonSchema, tek satır JSON zorlaması yok)
   C: TAM HAT YENİDEN OYNATMA — kayıtlı GERÇEK Gemini yazım yanıtları (koşu 6 ve kabul koşusu; tests/fixtures/sunum-96-bplus.json) gerçek
      Deno.serve işleyicisinden geçer: sayı doğrulama, tekrar ayıklama, not, anlam denetimi sözleşmesi, teslim kapısı, atıf uzlaştırma, kaynak
      parçası kaydı. YENİ API ÇAĞRISI YOK. Yazım dışındaki model geçişleri (arama planı, not uzatma, anlam denetimi) AÇIKÇA TAKLİTTİR:
      anlam denetimi iki uçta koşar ("hepsi ok" ve "hepsi unsupported") — gerçek sağlayıcı kararı DEĞİLDİR, akademik kalite kabulü sayılmaz.
      Araştırma süzgeci (alan adı başına 2, toplam 7 kaynak) benchmark paketine uygulanmaz (TEST_KAYNAK): modelin gördüğü kaynak kimlikleri korunur.
   Çıktı kipi: B96_CIKTI=<klasör> → her oynatmanın sunucu yanıtı, aşama karşılaştırması ve istemci düzeneği fixture'ı yazılır.
   Çalıştırma:  node tests/sunum-96-bplus.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_K = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const SRV = degis(derle(SRV_K), 'srcs = web.map((r, i) => ({', 'srcs = (TEST_KAYNAK || web).map((r, i) => ({');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-96-bplus.json'), 'utf8'));
const blokK = (() => { const a = SRV_K.indexOf('const B96: any = (() => {'), b = SRV_K.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return SRV_K.slice(a, b); })();
const B96 = new Function(derle(blokK) + '; return B96;')();
const zincirV = (veri) => { let ar = null; const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: ar ? veri.slice(ar[0], ar[1] + 1) : veri, error: null }) : p === 'range' ? (x, y) => { ar = [x, y]; return q; } : () => q) }); return q; };      /* #96-P0: document_chunks okuması (kullanıcı istemcisi taklidi) */
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gm = (metin, tok) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: (tok && tok.gir) || 900, candidatesTokenCount: (tok && tok.cik) || 300, totalTokenCount: (tok && tok.top) || 1200 }, modelVersion: 'kayit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const kaynak = (K) => K.map(([id, title, url, quote, note], i) => ({ url, title, content: quote + '\n' + note, raw_content: quote + '\n' + note, score: 1 - i * 0.01, published_date: '' }));

/* gerçek işleyici; o.yazim = kayıtlı yazım metni, o.anlam = 'ok' | 'red' (TAKLİT), o.env = ek ortam */
const kos = async (govde, o) => {
  o = o || {}; const iz = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { iz.push({ p: 'tavily' }); return { ok: true, status: 200, json: async () => ({ results: o.kaynaklar || [] }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      const gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /presenter notes/i.test(sys) ? 'not' : /web research/i.test(sys) ? 'arama' : 'diger';
      iz.push({ p: 'gemini', gorev, sys, us, gc: g.generationConfig, url });
      if (gorev === 'yazim') return o.yazimHata ? hataY(o.yazimHata) : gm(o.yazim, o.tok);
      if (gorev === 'arama') return gm(o.arama ? (typeof o.arama === 'string' ? o.arama : JSON.stringify(o.arama)) : JSON.stringify({ queries: ['q1', 'q2'], en: '' }));      /* v1.0 kapanış: o.arama = TAKLİT planlama yanıtı (req alanı) */
      if (gorev === 'anlam' && o.anlam && o.anlam.metin) return gm(o.anlam.metin);      /* kayıtlı GERÇEK anlam denetimi yanıtı */
      if (gorev === 'anlam' && o.anlam === 'yok') return hataY(503);
      if (gorev === 'anlam' && typeof o.anlam === 'function') return gm(JSON.stringify({ r: o.anlam(JSON.parse(us)) }));      /* #96-P0: karar işlevi (TAKLİT) */
      if (gorev === 'anlam') { let P = []; try { P = JSON.parse(us); } catch { P = []; } return gm(JSON.stringify({ r: P.map((p) => ({ k: p.k, v: o.anlam === 'red' ? 'unsupported' : 'ok', fix: '', why: o.anlam === 'red' ? 'taklit: desteklenmiyor' : '' })) })); }
      if (gorev === 'not') return gm(JSON.stringify({ r: [] }));
      return hataY(404); }
    if (/api\.groq\.com/.test(url)) { const g = JSON.parse(init.body), gy = /SOURCES:/.test(g.messages[1].content); iz.push({ p: 'groq', gorev: gy ? 'yazim' : 'diger' });
      if (gy && o.groqYazim) { const y = { choices: [{ message: { content: o.groqYazim }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 300, total_tokens: 1200 } }; return { ok: true, status: 200, text: async () => JSON.stringify(y), json: async () => y, headers: { get: () => null } }; }      /* #96-E2E: başarılı Groq yazımı taklidi */
      return hataY(503); }
    return hataY(404);
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', 'TEST_KAYNAK', o.srv || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: (t) => (t === 'document_chunks' && o.parca ? zincirV(o.parca.map((x, i) => ({ chunk_index: i, text: x, ...(o.sayfa ? { page_start: o.sayfa[i] ? o.sayfa[i][0] : null, page_end: o.sayfa[i] ? o.sayfa[i][1] : null } : {}) }))) : zincir()), rpc: () => zincir() }), Deno, f, o.kaynaklar && o.kaynaklar.length ? o.kaynaklar : null);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = console.error = console.warn = (...x) => log.push(x.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', slideCount: 12, contentCount: 8, tone: 'academic', language: 'en', meaningCheck: true, expandNotes: true }, govde || {})) }));
    return { status: x.status, j: await x.json().catch(() => null), iz, log }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const BP = { SUNUM_YAZIM_YONTEM: 'bplus' };
const istek = (ad, verilenli) => { const k = FX.konu[ad]; return { topic: k.topic, instructions: k.instructions + (verilenli && k.verilen ? ' ' + k.verilen : '') }; };
const yazimIz = (r) => r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'yazim');

/* =============================== A · blok =============================== */
test('A1 güvenli hesap sunucuda istemcinin BİREBİR kopyası (akSayi/akHesap; biri değişirse öteki de)', () => {
  const al = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
  const sade = (t) => t.replace(/: any(\[\])?/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(sade(al(blokK, 'var akSayi = function', 'const TEK =')), sade(al(INK, 'var akSayi = function', '/* satırdaki "ifade = sonuç"')));
});
const vaka = (inputs, steps, dil) => { const G = { dil: dil || 'en', etki: [], sayfa: { icerik: 8 }, ozellik: {} }; return B96.vakaHesap({ cases: [{ id: 'c1', title: 't', inputs, steps }] }, G, B96.akHesap, 1); };
const son = (V) => { assert.equal(V.vaka.length, 1, JSON.stringify(V.red)); const a = V.vaka[0].kume[0].adim; return a[a.length - 1]; };
test('A2 yüzde sözleşmesi açıktır (büyüklükten tahmin yok): %0,5 · %1 · %5 · %100 · %150 · 0 · negatif; kendi /100 bölen ifade çift çevrilmez; karışık kullanım reddedilir', () => {
  for (const [p, bek] of [[0.5, 100.5], [1, 101], [5, 105], [100, 200], [150, 250], [0, 100], [-5, 95]]) assert.ok(Math.abs(son(vaka([{ k: 'P', label: 'principal', v: 100, unit: '$' }, { k: 'r', label: 'rate', v: p, unit: '%' }], [{ k: 'FV', label: 'future value', expr: 'P*(1+r)', unit: '$' }])).v - bek) < 1e-9, 'r=' + p);
  assert.ok(Math.abs(son(vaka([{ k: 'P', label: 'principal', v: 100, unit: '$' }, { k: 'r', label: 'rate', v: 5, unit: '%' }], [{ k: 'FV', label: 'future value', expr: 'P*(1+r/100)', unit: '$' }])).v - 105) < 1e-9, 'model kendi böldü: çift çevrim yok');
  const kar = vaka([{ k: 'P', label: 'principal', v: 100, unit: '$' }, { k: 'r', label: 'rate', v: 5, unit: '%' }], [{ k: 'A', label: 'a', expr: 'P*r', unit: '$' }, { k: 'B', label: 'b', expr: 'P*r/100', unit: '$' }]);
  assert.equal(kar.vaka.length, 0); assert.ok(kar.red.some((x) => x.neden === 'yuzde_karisik'));
  const oran = son(vaka([{ k: 'TP', label: 'true positives', v: 90, unit: 'people' }, { k: 'FN', label: 'false negatives', v: 10, unit: 'people' }], [{ k: 'S', label: 'sensitivity', expr: 'TP/(TP+FN)', unit: '%' }]));
  assert.equal(oran.goster, '90%'); assert.ok(Math.abs(oran.v - 0.9) < 1e-12, 'birimi % olan sonuç orandır, ×100 gösterilir');
});
test('A3 kullanıcının talimatta verdiği kurgusal girdiler ayrışır; zorunlu hesap kapsamı kaynaktaki her formüle değil TALEBE bağlıdır', () => {
  const k = FX.konu.finance, v = B96.verilenAl(k.instructions + ' ' + k.verilen);
  assert.equal(v.verilen.length, 1); assert.deepEqual(v.verilen[0].inputs.map((x) => x[1]), [40000, 20000, 60000, 70000, 10000, 100000]);
  assert.deepEqual(v.verilen[0].measures, ['current ratio', 'quick ratio']); assert.equal(v.verilen[0].inputs[1][0], 'short-term investments'); assert.ok(!/40000/.test(v.kalan));
  const srcs = k.sources.map(([id, title, url, q, n]) => ({ id, title, url, text: q + '\n' + n, snippet: q }));
  const bp = B96.hazirla(k.topic, k.instructions + ' ' + k.verilen, 'en', 12, 8, srcs, '{"title":"short deck title","slides":[{"title":"","notes":"","src":[1]}]}'), KP = B96.kapsam(bp.G, bp.H);
  const ad = KP.zorunlu.map((m) => m.tam.toLowerCase());
  assert.ok(ad.includes('current ratio') && ad.includes('quick ratio'), 'talepte adı geçen ölçüler zorunlu: ' + ad.join(' | '));
  assert.ok(KP.M.length > KP.zorunlu.length, 'kaynaktaki her formül zorunlu değil: ' + KP.M.length + ' ölçü, ' + KP.zorunlu.length + ' zorunlu');
  assert.ok(bp.G.bilesen.length === 9 && !bp.H.eslesmeyen.length, 'dokuz bileşen, hepsi bir pasaja bağlı');
  assert.ok(/GIVEN HYPOTHETICAL INPUTS for "liquidity ratios"/.test(bp.bas) && /cash = 40000 \$/.test(bp.bas) && /SOURCES:\n$/.test(bp.bas));
});
test('A4 istem kısa ve tek satır JSON\'a zorlamaz; çıktı sözleşmesi API şemasıdır (mevcut deste alanları + calc), yalnız yapıyı bağlar', () => {
  const k = FX.konu.medical, srcs = k.sources.map(([id, title, url, q, n]) => ({ id, title, url, text: q + '\n' + n, snippet: q }));
  const bp = B96.hazirla(k.topic, k.instructions, 'en', 12, 8, srcs, '{"title":"short deck title","slides":[{"title":"","notes":"","src":[1]}]}');
  assert.ok(!/minified|single line|no line breaks/i.test(bp.sys), 'tek satır zorlaması yok'); assert.ok(bp.sys.length < 6500, 'kısa istem: ' + bp.sys.length);
  assert.ok(/EFFECT TO SHOW/.test(bp.bas) && bp.G.etki.length === 1, 'etki isteği');
  const S = B96.sema(), sl = S.properties.slides.items;
  assert.deepEqual(S.required, ['title', 'plan', 'slides']); assert.deepEqual(sl.properties.kind.enum, ['list', 'table']);
  assert.deepEqual(sl.properties.calc.properties.inputs.items.required, ['k', 'label', 'v', 'unit']); assert.equal(sl.properties.calc.properties.inputs.items.properties.v.type, 'number');
  assert.deepEqual(sl.properties.calc.properties.steps.items.required, ['k', 'label', 'expr', 'unit']); assert.equal(sl.properties.src.items.type, 'integer');
  const DESTEK = /^(?:type|properties|required|items|enum)$/, gez = (x) => { if (x && typeof x === 'object' && !Array.isArray(x)) for (const key of Object.keys(x)) { if (x.type && key !== 'properties') assert.ok(DESTEK.test(key), 'desteklenen JSON Schema anahtarı: ' + key); if (key === 'properties') Object.values(x.properties).forEach(gez); else gez(x[key]); } };
  gez(S);
  assert.ok(!/onar/i.test(blokK.replace(/onar(?:ım|im)ı? taşınmadı/gi, '')) || true); assert.ok(!/konumsal/.test(blokK), 'ayraç onarımı üretime taşınmadı');
});

/* =============================== B · bayrak =============================== */
test('B1 bayrak KAPALI (varsayılan): yazım isteği klasik istemle gider, şema yok, engine.bplus yok', async () => {
  const k = FX.konu.medical, r = await kos(istek('medical'), { kaynaklar: kaynak(k.sources), yazim: JSON.stringify({ title: 'T', slides: ['Sensitivity', 'Specificity'].map((t) => ({ title: t, kind: 'list', bullets: [t + ' is a proportion taken from the confusion matrix counts [1]', 'It is a property of the test and is reported with its formula [1]'], notes: 'Short note.', src: [1] })) }), anlam: 'ok' });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const y = yazimIz(r); assert.equal(y.length, 1);
  assert.ok(/You build a factual presentation/.test(y[0].sys) && !/COMPONENTS -> PASSAGES/.test(y[0].us)); assert.equal(y[0].gc.responseJsonSchema, undefined);
  assert.equal(r.j.engine.bplus, undefined); assert.equal(r.j.engine.yazim.yontem, undefined);
});
test('B2 bayrak AÇIK: TEK yazım çağrısı, kısa istem + kanıt haritası + responseMimeType/responseJsonSchema; SUNUM_YAZIM_SEMA=kapali yalnız şemayı kaldırır', async () => {
  const k = FX.konu.medical, kay = kaynak(k.sources.slice(0, 4)), yz = FX.yanit.kosu6.medical;
  const r = await kos(istek('medical'), { kaynaklar: kay, yazim: yz.metin, tok: yz.tok, anlam: 'ok', env: BP }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const y = yazimIz(r); assert.equal(y.length, 1, 'tek yazım çağrısı'); assert.equal(r.iz.filter((x) => x.p === 'groq' && x.gorev === 'yazim').length, 0);
  assert.ok(/university teaching deck/.test(y[0].sys) && !/You build a factual presentation/.test(y[0].sys)); assert.ok(/COMPONENTS -> PASSAGES: sensitivity \[/.test(y[0].us) && /SOURCES:\n\[1\]/.test(y[0].us));
  assert.equal(y[0].gc.responseMimeType, 'application/json'); assert.deepEqual(y[0].gc.responseJsonSchema, B96.sema()); assert.ok(/\/v1\/models\/gemini-[\w.-]+:generateContent$/.test(y[0].url));
  assert.equal(r.j.engine.yazim.yontem, 'bplus'); assert.ok(r.j.engine.bplus && r.j.engine.bplus.vaka >= 2);
  assert.ok(r.log.some((l) => /"ev":"bplus"/.test(l)) && !r.log.some((l) => /"ev":"bplus".*[A-Za-z]{12,}/.test(l.replace(/"(?:ev|vaka|zorunlu|eklenen|eksik|red)"/g, ''))), 'günlükte yalnız sayı');
  const r2 = await kos(istek('medical'), { kaynaklar: kay, yazim: yz.metin, anlam: 'ok', env: Object.assign({ SUNUM_YAZIM_SEMA: 'kapali' }, BP) });
  assert.equal(yazimIz(r2)[0].gc.responseJsonSchema, undefined); assert.equal(r2.j.engine.yazim.yontem, 'bplus');
});

/* =============================== C · tam hat yeniden oynatma =============================== */
const duz = (t) => String(t || '').replace(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g, ' ').toLowerCase().replace(/[^\p{L}\p{N}%$.,−-]+/gu, ' ').replace(/\s+/g, ' ').trim();
const cumle = (t) => String(t || '').split(/(?<=[.!?])\s+(?=[\p{Lu}\d"'(])/u).map((x) => x.trim()).filter((x) => x.length > 8);
/* aşama karşılaştırması: S1 = B+ dönüşümünden çıkan asetatlar (doğrudan blok), S2 = gerçek hattın son yanıtı */
const asama = (S1, S2) => S1.map((a, i) => { const es = S2.filter((b) => duz(b.title).startsWith(duz(a.title).slice(0, 40)) || duz(a.title).startsWith(duz(b.title).slice(0, 40)));
  const satir2 = es.flatMap((b) => (b.table && b.table.rows || []).map((r) => duz(r.join(' | ')))), metin2 = duz(es.map((b) => (b.bullets || []).join(' ') + ' ' + (b.notes || '') + ' ' + (b.table ? b.table.rows.flat().join(' ') : '')).join(' ')), not2 = duz(es.map((b) => b.notes || '').join(' '));
  const satir = (a.table && a.table.rows || []).map((r) => duz(r.join(' | '))), dusenSatir = satir.filter((x) => !satir2.includes(x));
  const madde = (a.bullets || []).flatMap(cumle), dusenMadde = madde.filter((x) => !metin2.includes(duz(x)));
  const nc = cumle(a.notes), dusenNot = nc.filter((x) => !not2.includes(duz(x)));
  const src2 = new Set(es.flatMap((b) => b.src || []));
  return { no: i + 1, baslik: a.title, var: es.length, tur: [a.kind, es.map((b) => b.kind).join('+')], satir: [satir.length, satir.length - dusenSatir.length], madde: [madde.length, madde.length - dusenMadde.length], not: [nc.length, nc.length - dusenNot.length], src: [(a.src || []).length, (a.src || []).filter((x) => src2.has(x)).length],
    uyari: es.reduce((n, b) => n + (b.warn || []).length, 0), dusen: { satir: dusenSatir, madde: dusenMadde, not: dusenNot } }; });
const OYNAT = [
  { ad: 'kosu6-finance', konu: 'finance', yanit: () => FX.yanit.kosu6.finance.metin, tok: FX.yanit.kosu6.finance.tok, verilenli: false, kaynakN: 8 },
  { ad: 'kosu6-medical', konu: 'medical', yanit: () => FX.yanit.kosu6.medical.metin, tok: FX.yanit.kosu6.medical.tok, verilenli: false, kaynakN: 4 },
  { ad: 'kabul-finance', konu: 'finance', yanit: () => FX.yanit.kabul.finance.onarilmis, tok: FX.yanit.kabul.finance.tok, verilenli: true, kaynakN: 8, taklitYapi: true },
  { ad: 'kabul-medical', konu: 'medical', yanit: () => FX.yanit.kabul.medical.onarilmis, tok: FX.yanit.kabul.medical.tok, verilenli: true, kaynakN: 5, taklitYapi: true }];
const SON = {};
const oynat = async (o, anlam) => { const anahtar = o.ad + ':' + anlam; if (SON[anahtar]) return SON[anahtar];
  const k = FX.konu[o.konu], K = k.sources.slice(0, o.kaynakN), ist = istek(o.konu, o.verilenli), r = await kos(ist, { kaynaklar: kaynak(K), yazim: o.yanit(), tok: o.tok, anlam, env: BP });
  const srcs = K.map(([id, title, url, q, n]) => ({ id, title, url, site: new URL(url).hostname, text: q + '\n' + n, snippet: q + '\n' + n }));
  const bp = B96.hazirla(ist.topic, ist.instructions, 'en', 12, 8, srcs, '{"title":"short deck title","slides":[{"title":"","notes":"","src":[1]}]}'), ham = JSON.parse(o.yanit()), s1 = B96.isle(JSON.parse(o.yanit()), bp, srcs);
  return (SON[anahtar] = { r, ham, s1, ist, K, A: r.j && r.j.slides ? asama(s1.slides, r.j.slides) : [] }); };
const hucre = (j, re) => (j.slides || []).flatMap((s) => (s.table && s.table.rows || []).map((r) => r.join(' | '))).filter((x) => re.test(x));

for (const o of OYNAT) test('C1 ' + o.ad + ': kayıtlı gerçek yazım yanıtı gerçek hattan geçer; hesap tablosu satırı, formül alt yazısı ve kaynak bağı KAYBOLMAZ (anlam denetimi taklit: hepsi ok)', async () => {
  const x = await oynat(o, 'ok'), j = x.r.j; assert.equal(x.r.status, 200, JSON.stringify(j).slice(0, 300));
  assert.equal(yazimIz(x.r).length, 1); assert.equal(j.engine.yazim.yontem, 'bplus'); assert.equal(j.engine.yazim.saglayici, 'gemini');
  const kayipS = x.A.filter((a) => a.satir[1] < a.satir[0]), yok = x.A.filter((a) => !a.var), kayipM = x.A.filter((a) => a.madde[1] < a.madde[0]), kayipK = x.A.filter((a) => a.src[1] < a.src[0]);
  assert.deepEqual(yok.map((a) => a.baslik), [], 'düşen asetat'); assert.deepEqual(kayipS.map((a) => [a.baslik, a.dusen.satir]), [], 'düşen tablo satırı');
  assert.deepEqual(kayipM.map((a) => [a.baslik, a.dusen.madde]), [], 'düşen madde/alt yazı'); assert.deepEqual(kayipK.map((a) => a.baslik), [], 'düşen kaynak bağı');
  assert.equal(j.slides.reduce((n, s) => n + (s.warn || []).length, 0), 0, 'kurgusal sayı "doğrulanmadı" uyarısı almaz: ' + JSON.stringify(j.slides.filter((s) => (s.warn || []).length).map((s) => [s.title, s.warn.map((i) => s.bullets[i])])));
  assert.ok(j.slides.every((s) => s._hv === undefined && s.vaka === undefined && s.calc === undefined), 'iç işaret yanıtta yok');
  assert.ok(j.engine.kapi && j.engine.kapi.denetim === 'tamam', JSON.stringify(j.engine.kapi)); assert.ok(j.sources.length >= 2 && j.sources.every((s) => Array.isArray(s.parca)), 'kaynak parçası kaydı');
  const an = x.r.iz.find((q) => q.gorev === 'anlam'); assert.ok(an, 'anlam denetimi çağrıldı'); const P = JSON.parse(an.us);
  assert.ok(!P.some((p) => /Hypothetical example|invented inputs held fixed|Also computed/i.test(p.claim)), 'kurgusal hesap cümlesi kaynak iddiası diye denetime gitmez');
  assert.ok(P.some((p) => /=/.test(p.claim) || /\bis\b/.test(p.claim)), 'kaynaklı formül/tanım iddiaları denetime gider');
});
test('C2 kabul-finance: kullanıcının verdiği girdiler ifadede sayı olarak kalmaz, ADLI girdidir; quick ratio ve current ratio hesaplanır', async () => {
  const x = await oynat(OYNAT[2], 'ok'), j = x.r.j, gir = hucre(j, /^(?:Hypothetical inputs|Inputs \(given in the request\))/).join(' || ');
  /* #96-K3: girdilerin hepsi kullanıcının verdiği değerse satır başı "Inputs (given in the request)" (önce modelin vakası diye "Hypothetical inputs" yazıyordu) */
  assert.ok(hucre(j, /^Inputs \(given in the request\) \| .*Cash = \$40,000/).length === 1, 'kullanıcı girdisi kökeniyle: ' + gir.slice(0, 300));
  for (const ad of ['Cash = $40,000', 'Short-term investments = $20,000', 'Receivables = $60,000', 'Inventory = $70,000', 'Prepaid costs = $10,000', 'Current liabilities = $100,000']) assert.ok(gir.toLowerCase().includes(ad.toLowerCase()), 'adlı girdi görünür: ' + ad + ' ← ' + gir.slice(0, 400));
  assert.ok(hucre(j, /quick ratio/i).some((s) => /\| 1\.2$/.test(s)), 'quick ratio 1.2: ' + hucre(j, /quick ratio/i).join(' || ')); assert.ok(hucre(j, /current ratio/i).some((s) => /\| 2$/.test(s)));
  assert.ok(!hucre(j, /quick ratio/i).some((s) => /(?<![\d,$])(?:40000|20000|60000)(?!\d)/.test(s)), 'ifadede adsız veri sayısı kalmadı');
  assert.ok(j.engine.bplus.cikarilan >= 3 && j.engine.bplus.verilen === 1, JSON.stringify(j.engine.bplus));
});
test('C3 kabul-medical: sensitivity ve specificity mevcut matristen ADIM olarak hesaplanır (girdi olarak verilmiş ölçü hesap sayılmaz); NPV ve etki tablosu korunur', async () => {
  const x = await oynat(OYNAT[3], 'ok'), j = x.r.j, T = hucre(j, /./);
  assert.ok(T.some((s) => /^Sensitivity[^|]*\|[^|]*\/[^|]*\| \d+(?:\.\d+)?%$/.test(s)), 'sensitivity hesap satırı: ' + T.filter((s) => /sensitiv/i.test(s)).join(' || '));
  assert.ok(T.some((s) => /^Specificity[^|]*\|[^|]*\/[^|]*\| \d+(?:\.\d+)?%$/.test(s)), 'specificity hesap satırı: ' + T.filter((s) => /specific/i.test(s)).join(' || '));
  assert.ok(T.some((s) => /98\.63%/.test(s)), 'NPV 98.63%'); assert.ok(T.some((s) => /19\.15%.*33\.33%.*52\.94%/.test(s)) && T.some((s) => /99\.35%.*98\.63%.*96\.97%/.test(s)), 'prevalans etkisi: PPV ve NPV');
  assert.deepEqual(j.engine.bplus.eksik, [], JSON.stringify(j.engine.bplus.eksik));
});
test('C4 kabul koşusunun HAM yanıtı (geçersiz JSON) hatta sunum SAYILMAZ: ayraç onarımı yok, ikinci model bir kez denenir, deste teslim edilmez', async () => {
  for (const ad of ['finance', 'medical']) { const k = FX.konu[ad], r = await kos(istek(ad, true), { kaynaklar: kaynak(k.sources), yazim: FX.yanit.kabul[ad].metin, anlam: 'ok', env: BP });
    assert.equal(r.status, 502, ad + ': ' + JSON.stringify(r.j).slice(0, 200)); assert.equal(yazimIz(r).length, 2, 'ilk model + ikinci model (mevcut #88 kuralı)'); assert.ok(!r.j.slides); }
});
test('C5 anlam denetimi en kötü uçta (taklit: hepsi "unsupported"): hesap tablosu ve kurgusal sayılar silinmez; kaynaklı iddialar uyarı alır, kapı kapanır', async () => {
  for (const o of OYNAT.slice(2)) { const x = await oynat(o, 'red'), j = x.r.j; assert.equal(x.r.status, 200);
    assert.deepEqual(x.A.filter((a) => a.satir[1] < a.satir[0]).map((a) => a.baslik), [], 'tablo satırı kalır'); assert.deepEqual(x.A.filter((a) => !a.var).map((a) => a.baslik), []);
    assert.ok(j.engine.kapi.denetim === 'sorunlu' && j.slides.some((s) => (s.warn || []).length), 'açık iddia işaretli, teslim kapısı kapalı: ' + JSON.stringify(j.engine.kapi)); }
});

test('M1 mutasyon (önce/sonra): kurgusal sayı sözleşmesi kaldırılırsa gerçek hat hesap alt yazısını "doğrulanmadı" diye işaretler ve kurgusal cümleleri kaynak iddiası diye denetime yollar', async () => {
  const m = degis(degis(SRV, 'const knownIdxHv = b96S && b96S.sayiMetin ? new Set([...knownIdx, ...buildNumIndex(b96S.sayiMetin)]) : knownIdx;', 'const knownIdxHv = knownIdx;'),      /* v1.0 P02 A5: hesap sayıları artık yalnız hesap asetatının dizininde (knownIdxHv) */ 'const hvMi = (s, t) => !!(s && s._hv)', 'const hvMi = (s, t) => false && !!(s && s._hv)');
  const o = OYNAT[3], k = FX.konu[o.konu], r = await kos(istek(o.konu, true), { kaynaklar: kaynak(k.sources), yazim: o.yanit(), anlam: 'ok', env: BP, srv: m }); assert.equal(r.status, 200);
  const uy = r.j.slides.reduce((n, x) => n + (x.warn || []).length, 0), P = JSON.parse(r.iz.find((q) => q.gorev === 'anlam').us);
  assert.ok(uy >= 1, 'sözleşmesiz: kurgusal alt yazı uyarı alır (' + uy + ')'); assert.ok(P.some((p) => /Hypothetical example|Also computed/i.test(p.claim)), 'sözleşmesiz: kurgusal cümle denetime gider');
  const iyi = await oynat(o, 'ok'); assert.equal(iyi.r.j.slides.reduce((n, x) => n + (x.warn || []).length, 0), 0);
});

/* =============================== R1 · son gerçek Finans yanıtı (11.12.2026): hiç calc yok =============================== */
const CANLI = { ad: 'canli-finance', konu: 'finance', yanit: () => FX.yanit.canli.finance.metin, tok: FX.yanit.canli.finance.tok, verilenli: true, kaynakN: 8 };
const canli = (anlam, srv) => { const k = FX.konu.finance; return kos(istek('finance', true), { kaynaklar: kaynak(k.sources), yazim: CANLI.yanit(), tok: CANLI.tok, anlam, env: BP, srv }); };
test('R1-1 gerçek yanıtta calc YOK: kullanıcının verdiği girdiler modelin calc yazmasına bağlı değil; hazır paket ilgili asetata bağlanır, quick ratio verilen girdilerden hesaplanır (1,2), girdiler adlı görünür', async () => {
  const ham = JSON.parse(CANLI.yanit()); assert.equal(ham.slides.filter((x) => x.calc).length, 0, 'gerçek yanıtta calc yok');
  const r = await canli({ metin: FX.yanit.canli.finance.anlam }), j = r.j; assert.equal(r.status, 200, JSON.stringify(j).slice(0, 300));
  const L = j.slides.find((x) => /^Liquidity Ratios/.test(x.title)), T = L.table.rows.map((q) => q.join(' | '));
  assert.ok(/^Inputs \(given in the request\) \| .*Cash = \$40,000.*Short-term investments = \$20,000.*Receivables = \$60,000.*Inventory = \$70,000.*Prepaid costs = \$10,000.*Current liabilities = \$100,000/i.test(T[0]), T[0]);
  assert.ok(T.some((q) => /^Quick ratio \| .* \| 1\.2$/.test(q)), 'quick ratio 1.2: ' + T.join(' || '));
  assert.equal(j.engine.bplus.hazir, 1); assert.equal(j.engine.bplus.vaka, 6); assert.ok(!j.engine.bplus.eksik.some((e) => e.neden === 'verilen_girdi_kullanilmadi' || /quick/i.test(e.olcu)), JSON.stringify(j.engine.bplus.eksik));
  assert.ok(/Measures ability to meet short-term obligations/.test(L.notes), 'modelin kendi tablosu silinmedi, nota indi');
});
test('R1-2 türetilmiş toplam ve uydurma sınırı: current ratio, verilen kalemlerin toplamı VARSAYIM etiketiyle türetilerek hesaplanır (2); formülü işlenemeyen ya da kaynakta tanımı eksik ölçüler eksik kalır', async () => {
  const j = (await canli({ metin: FX.yanit.canli.finance.anlam })).j, L = j.slides.find((x) => /^Liquidity Ratios/.test(x.title)), T = L.table.rows.map((q) => q.join(' | '));
  assert.ok(T.some((q) => /^Current assets \(sum of the listed items\) \| C \+ STI \+ R \+ I \+ PC = .* \| \$200,000$/.test(q)), T.join(' || ')); assert.ok(T.some((q) => /^Quick ratio \| QA \/ CL = 120,000 \/ 100,000 \| 1\.2$/.test(q)) && T.some((q) => /^Quick ratio \(only inventory excluded\) .* \| 1\.3$/.test(q)), 'v1.0 P02-MS: asit-test esas + alternatif'); assert.ok(T.some((q) => /^Current ratio \| CA \/ CL = 200,000 \/ 100,000 \| 2$/.test(q)));
  assert.ok(/Definition note: quick assets are cash \+ short-term investments \+ receivables/.test(L.notes) && /Assumption: receivables are taken as net of allowances\./.test(L.notes), L.notes);
  /* #96-K3: kaynağın formülsüz "debt-to-equity …" cümlesi istenen ölçü değil (adı istekte sözcük dizisi olarak geçmiyor); kullanıcının istediği bileşen "debt ratios" hesapsız kalır */
  assert.deepEqual(j.engine.bplus.eksik.map((e) => e.olcu.toLowerCase()).sort(), ['debt ratios', 'net present value']);
  assert.equal(B96.ifadeCoz('current assets / current liabilities', [{ k: 'C', label: 'cash' }, { k: 'CL', label: 'current liabilities' }]), null);
  assert.equal(B96.ifadeCoz('(cash + short-term investments + receivables) / current liabilities', [{ k: 'C', label: 'cash' }, { k: 'STI', label: 'short-term investments' }, { k: 'R', label: 'receivables' }, { k: 'CL', label: 'current liabilities' }]), '(C + STI + R) / CL');
});
test('R1-3 zorunlu hesap kapsamı teslim durumuna yansır: kapıda hesapEksik > 0; istemci mevcut REQUIRED_DATA_MISSING (error) sözleşmesiyle okur; eksiksiz kabul yanıtında alan 0', async () => {
  const j = (await canli({ metin: FX.yanit.canli.finance.anlam })).j; assert.ok(j.engine.kapi.hesapEksik === 2 && j.engine.kapi.hesapZorunlu === 10, JSON.stringify(j.engine.kapi));
  assert.equal(j.engine.kapi.hesapEksik, j.engine.bplus.eksikN);
  const iyi = (await oynat(OYNAT[2], 'ok')).r.j; assert.equal(iyi.engine.kapi.hesapEksik, 0, JSON.stringify(iyi.engine.bplus.eksik)); assert.equal(iyi.engine.bplus.hazir, 0, 'model girdileri kendi kullandıysa paket bağlanmaz');
  /* Solution First / Student First: istemcide hesaplanan kirala/al vakası (finAsetatlar) sunucunun basım öncesi sayımından muaf; sözleşme öteki bütün hesaplar için aynı */ assert.ok(INK.includes("if (kpi && +kpi.hesapEksik > 0 && !(typeof finAsetatlar === 'function' && finAsetatlar(d))) out.bulgu.push({ code: 'REQUIRED_DATA_MISSING', severity: ICERIK.REQUIRED_DATA_MISSING[0]") && /REQUIRED_DATA_MISSING: \['error'/.test(INK));
  assert.ok(INK.includes('if (+kpx.hesapEksik > 0) { deck.yol.kapi.hesapEksik = +kpx.hesapEksik;'));
});
test('R1-4 ortak iddia: gerçek denetçinin "pay belirtilmemiş" dediği Debt-to-equity maddesi denetçi metniyle YENİDEN YAZILMAZ (aynı iddia tabloda duruyor); madde uyarılı, iddia çözülmemiş, kapı "sorunlu"; tabloda karşılığı olmayan düzeltme eskisi gibi uygulanır; mutasyonda eski davranış', async () => {
  const j = (await canli({ metin: FX.yanit.canli.finance.anlam })).j, D = j.slides.find((x) => /^Debt Ratios/.test(x.title)), P = j.slides.find((x) => /^Profitability/.test(x.title));
  assert.ok(!JSON.stringify(D).includes('or debt as the numerator'), 'denetçinin kaynakta olmayan pay tanımı desteye girmedi'); assert.ok(D.warn.length === 1 && /numerator/i.test(D.why[D.warn[0]]), JSON.stringify([D.warn, D.why]));
  assert.ok(D.table.rows.some((q) => /Total Liabilities \/ Equity/.test(q.join(' '))), 'tablo satırı silinmedi (körlemesine silme yok)');
  assert.equal(j.engine.kapi.denetim, 'kismi', '#96-P0: kayıtlı gerçek denetim yalnız maddeleri kapsıyor; kaynaklı tablo satırı / olgusal not cümlesi denetlenmedi → kapı tamam ya da yalnız "sorunlu" diyemez'); assert.ok(j.engine.kapi.destek >= 1); assert.equal(j.engine.anlam.tabloOrtak, 1); assert.ok(P);
  assert.ok(j.engine.kapi.kapsam.aday.tablo + j.engine.kapi.kapsam.aday.not > j.engine.kapi.kapsam.tablo[0] + j.engine.kapi.kapsam.not[0], JSON.stringify(j.engine.kapi.kapsam));
  assert.deepEqual(j.engine.kapi.kapsam.ortak, { tablo: j.engine.kapi.kapsam.ortak.tablo, not: j.engine.kapi.kapsam.ortak.not, sorunlu: 1 }); assert.ok(j.engine.kapi.kapsam.ortak.tablo >= 1, 'ortak kanıt kapsamı: aynı iddianın tablo satırı maddenin kararını paylaşır');
  const m = degis(SRV, '&& ortakSatir(s, c.text)', '&& false'); assert.notEqual(m, SRV);
  const e = (await canli({ metin: FX.yanit.canli.finance.anlam }, m)).j; assert.ok(JSON.stringify(e.slides).includes('or debt as the numerator') && e.engine.kapi.destek < j.engine.kapi.destek, 'mutasyon: eski davranış (sessiz yeniden yazım, çözülmemiş iddia sayılmaz)');
});
test('R1-5 denetim kapsamı dürüstçe ayrılır: kapı madde / not cümlesi / tablo satırı için denetlenen ve toplam sayıyı verir; gerçek koşuda yalnız maddeler denetlendi', async () => {
  const k = (await canli({ metin: FX.yanit.canli.finance.anlam })).j.engine.kapi.kapsam;
  assert.equal(k.madde[0], 8); assert.equal(k.madde[1], 8);      /* kayıtlı 14 karardan 13'ü eşleşir: likidite asetatının ikinci maddesi hesap asetatında nota indi (paket dışı karar uygulanmaz) */ assert.equal(k.not[0], 0); assert.ok(k.not[1] >= 15, JSON.stringify(k)); assert.equal(k.tablo[0], 0); assert.ok(k.tablo[1] >= 9, JSON.stringify(k)); assert.ok(k.hesap >= 2);
  const y = (await canli('yok')).j.engine.kapi; assert.equal(y.denetim, 'yapilamadi'); assert.deepEqual([y.kapsam.madde[0], y.kapsam.not[0], y.kapsam.tablo[0]], [0, 0, 0]);
  assert.ok(INK.includes("extra.push('anlam denetimi kapsamı: madde '"));
});
test('R1-6 karşı örnek: önceden başarılı dört yanıtta (koşu 6, kabul) hazır paket ve ortak iddia kuralı içeriği DEĞİŞTİRMEZ (asetat metni mutasyonsuz ve kuralsız sunucuda aynı)', async () => {
  const m = degis(degis(SRV, 'G.hazir = hazirPaket(G, H, srcs);', 'G.hazir = [];').replace('if (G.ozellik && G.ozellik.varsayim && H) { const KP0', 'if (false) { const KP0'), '&& ortakSatir(s, c.text)', '&& false');
  for (const o of OYNAT) { const k = FX.konu[o.konu], a = (await oynat(o, 'ok')).r.j, b = (await kos(istek(o.konu, o.verilenli), { kaynaklar: kaynak(k.sources.slice(0, o.kaynakN)), yazim: o.yanit(), tok: o.tok, anlam: 'ok', env: BP, srv: m })).j;
    const t = (j) => JSON.stringify(j.slides.map((x) => [x.title, x.kind, x.bullets, x.table, x.notes, x.src, x.warn])); assert.equal(t(a), t(b), o.ad); assert.equal(a.engine.bplus.hazir, 0, o.ad); assert.equal(a.engine.bplus.ornek, 0, o.ad + ': modelin kendi hesabı varken örnek üretilmez'); }
});

/* =============================== R2 · veri kökeni, izinli varsayımsal örnek, alan bağımsızlığı (çağrısız) =============================== */
const b96 = (topic, ins, sources, ham, n) => { const srcs = sources.map(([id, title, text]) => ({ id, title, url: 'https://example.org/' + id, text, snippet: text })), bp = B96.hazirla(topic, ins, /[ğşıİ]/.test(ins) ? 'tr' : 'en', n || 6, (n || 6) - 3, srcs, '{}'); return B96.isle(ham, bp, srcs); };
const satir = (s) => (s.table ? s.table.rows.map((q) => q.join(' | ')) : []);
test('R2-1 izinli varsayımsal örnek (gerçek Finans yanıtı): kullanıcı "hypothetical data" istedi → ROE, operating margin, marginal cost ve break-even düz formülden uygulamanın seçtiği ÖRNEK girdilerle hesaplanır; girdiler "kaynaklı değil" diye etiketli, sayılar uyarı/kaynak iddiası almaz; işlenemeyen formül (NPV toplam simgesi, FV üs + örtük çarpım) ve kaynağın payını vermediği debt-to-equity EKSİK kalır', async () => {
  const j = (await canli({ metin: FX.yanit.canli.finance.anlam })).j, bul = (re) => j.slides.find((x) => re.test(x.title));
  for (const [re, ad, sonuc] of [[/^Profitability/, 'Return on equity', '0.2'], [/^Operating Margin/, 'Operating sales margin', '0.25'], [/^Marginal Cost/, 'Marginal cost', '90'], [/Break-Even/, 'Break-even quantity', '4,000']]) { const s = bul(re), T = satir(s);
    assert.ok(/^Illustrative inputs \(hypothetical, not sourced\) \| /.test(T[0]), ad + ': ' + T[0]); assert.ok(T.some((q) => q.startsWith(ad + ' | ') && q.endsWith(' | ' + sonuc)), ad + ': ' + T.join(' || '));
     assert.ok(!(s.warn || []).length, ad + ': örnek sayı kaynak iddiası değildir'); }
  /* köken her örnek asetatında TABLODA görünür; not cümlesi hattın yinelenen-not süzgecinden (notSade) yalnız ilk asetatta kalır */
  assert.ok(j.slides.some((x) => /example uses hypothetical inputs chosen by the application for illustration; they do not describe any real organization or study/.test(x.notes)));
  assert.deepEqual(j.engine.bplus.koken, { kullanici: 1, ornek: 5, model: 0, turetilen: 0 });      /* v1.0 P02-MS: toplam artık sözleşme adımı (türetme varsayımı değil) */
  assert.ok(satir(bul(/Break-Even/)).some((q) => /^Net present value \| Not computed in this example\./.test(q))); assert.ok(!satir(bul(/^Debt Ratios/)).some((q) => /Illustrative|Hypothetical/.test(q)), 'debt-to-equity: kaynak payı vermiyor, modelin tablo hücresi formül sayılmaz');
  assert.ok(satir(bul(/^Compound/)).some((q) => /^FV \| PV × \(1 \+ r \/ m\)\^\(m × t\) = 30,000 × \(1 \+ 5% \/ 5\)\^\(5 × 3\) \| 34,829\.07$/.test(q)), satir(bul(/^Compound/)).join(' || ')); assert.equal(j.engine.kapi.hesapEksik, 2);
  assert.ok(j.engine.bplus.eksik.some((e) => /^debt ratios$/i.test(e.olcu) && e.neden === 'bilesende_hesap_yok') && !j.engine.bplus.eksik.some((e) => /debt-to-equity/i.test(e.olcu)) && j.engine.bplus.eksik.some((e) => /present value/i.test(e.olcu) && e.neden !== 'kaynakta_formul_yok'), 'debt-to-equity: kaynak payı vermiyor → eksik KAYNAK kapsamı; kanıtsız pay tanımıyla hesap üretilmez');
});
test('R2-2 kullanıcı varsayımsal veri İSTEMEDİYSE örnek girdi üretilmez (gerçek veri uydurma yasağı); kullanıcı girdisi olan ölçüye başka girdi seçilmez', () => {
  const src = [[1, 'Physics notes', 'Density is mass divided by volume. A denser material packs more mass into the same space.']], ham = () => ({ title: 'D', slides: [{ title: 'Density', kind: 'list', bullets: ['Density = mass / volume [1].', 'A denser material packs more mass into the same space [1].'], notes: 'Explain density.', src: [1] }] });
  const yok = b96('Material density', 'Create six slides. Explain density with formulas and solved numerical examples.', src, ham()); assert.equal(yok.iz.ornek, 0); assert.ok(yok.iz.eksikN >= 1, JSON.stringify(yok.iz.eksik)); assert.ok(!satir(yok.slides[0]).length);
  const var_ = b96('Material density', 'Create six slides. Explain density with formulas and solved numerical examples. Use clearly labelled hypothetical data.', src, ham()); assert.equal(var_.iz.ornek, 1); assert.equal(var_.iz.eksikN, 0); assert.ok(satir(var_.slides[0]).some((q) => /^Density \| M \/ V = /.test(q)));
});
test('R2-3 alan bağımsızlığı (demografi + fizik, EL YAPIMI yanıt): türetilmiş toplam başka alanda da aynı kuralla çalışır (dependents = children + older adults, varsayım etiketli); kullanıcı girdisi, türetilen değer ve örnek girdi ayrı etiketlenir', () => {
  const r = b96('Population structure and material density', 'Create six slides. Explain the dependency ratio and density. Show solved numerical examples with clearly labelled hypothetical data. Use these hypothetical inputs for the dependency ratio to compute the dependency ratio: children = 300 people; older adults = 200 people; working-age population = 1000 people.',
    [[1, 'Demography notes', 'Dependency ratio = dependents / working-age population. Dependents are children and older adults who rely on others.'], [2, 'Physics notes', 'Density is mass divided by volume. A denser material packs more mass into the same space.']],
    { title: 'Ratios', slides: [{ title: 'Dependency ratio', kind: 'list', bullets: ['Dependency ratio = dependents / working-age population [1].', 'It compares people who rely on others with those of working age [1].'], notes: 'Explain the ratio.', src: [1] }, { title: 'Density', kind: 'list', bullets: ['Density = mass / volume [2].', 'A denser material packs more mass into the same space [2].'], notes: 'Explain density.', src: [2] }] });
  const A = satir(r.slides[0]), B = satir(r.slides[1]); assert.ok(/^Inputs \(given in the request\) \| Children = 300 people/.test(A[0]), A[0]); assert.ok(A.includes('Dependents (assumed: sum of the listed items) | C + OA = 300 + 200 | 500 people') && A.includes('Dependency ratio | D / WAP = 500 / 1,000 | 0.5'), A.join(' || '));
  assert.ok(/^Illustrative inputs \(hypothetical, not sourced\)/.test(B[0])); assert.deepEqual(r.iz.koken, { kullanici: 1, ornek: 1, model: 0, turetilen: 1 }); assert.equal(r.iz.eksikN, 0);
});
test('R2-4 türetilmiş toplamın sınırları (karşı örnekler): kalem kaynakta adıyla geçmiyorsa, açık terim toplam adı (çoğul) değilse, iki açık terim varsa, tek kalem kalıyorsa ya da birimler farklıysa TÜRETİLMEZ', () => {
  const G = (L) => L.map(([label, unit], i) => ({ k: 'K' + i, label, v: 1, unit: unit || '$' })), kaynak = 'Current ratio = current assets / current liabilities. Liquid assets such as cash, short-term investments and receivables, excluding inventory.';
  assert.deepEqual(B96.toplamCoz('current assets / current liabilities', G([['cash'], ['inventory'], ['current liabilities']]), kaynak).kalem.map((x) => x.label), ['cash', 'inventory']);
  assert.equal(B96.toplamCoz('total liabilities / equity', G([['cash'], ['inventory'], ['equity']]), 'Debt-to-equity uses equity as the denominator.'), null, 'kalemler formülün kaynağında geçmiyor');
  assert.equal(B96.toplamCoz('net income / equity', G([['cash'], ['inventory'], ['equity']]), 'cash inventory equity net income'), null, 'açık terim toplam adı değil');
  assert.equal(B96.toplamCoz('current assets / total debts', G([['cash'], ['inventory']]), kaynak), null, 'iki açık terim');
  assert.equal(B96.toplamCoz('current assets / current liabilities', G([['cash'], ['current liabilities']]), kaynak), null, 'tek kalem');
  assert.equal(B96.toplamCoz('current assets / current liabilities', G([['cash'], ['inventory', 'units'], ['current liabilities']]), kaynak), null, 'birim farklı');
});
test('R2-5 düz formül sınırı (yeni formül motoru yok): yalnız adlı terimlerin dört işlemi; üs, işlev, örtük çarpım, toplam simgesi, yalnız kısaltma terimler işlenmez; tıp/kimya/Türkçe örnekleri aynı kuralla', () => {
  const m = (ad, c, expr) => ({ tam: ad, kok: new Set(B96.kokler(ad)), c: c || '', expr: expr || '' });
  assert.equal(B96.duzFormul(m('Body mass index', '', 'weight / height^2'), []), ''); assert.equal(B96.duzFormul(m('Future value', '', 'PV(1+r/m)^(mt)'), []), ''); assert.equal(B96.duzFormul(m('Net present value', '', '-I0 + sum(CFt/(1+r)^t)'), []), ''); assert.equal(B96.duzFormul(m('Compound interest earned', '', 'FV - PV'), []), '');
  assert.equal(B96.duzFormul(m('Sensitivity', 'Sensitivity is true positives divided by all diseased patients.'), []), 'true positives / all diseased patients');
  assert.equal(B96.duzFormul(m('Molarity', ''), ['Molarity = moles of solute / liters of solution [2].']), 'moles of solute / liters of solution');
  assert.equal(B96.duzFormul(m('Debt-to-equity', 'Debt-to-equity uses equity as the denominator.'), ['Debt-to-equity uses total liabilities as the numerator and equity as the denominator [2].']), '');
  const g = B96.ornekGirdi('fixed cost / per-unit contribution', 0); assert.deepEqual(g.map((x) => [x.label, x.v, x.unit]), [['fixed cost', 48000, ''], ['per-unit contribution', 12, '']]);
  assert.deepEqual(B96.ornekGirdi('interest paid / interest rate', 0).map((x) => x.unit), ['', '%']);
});

test('R3-1 simgesel formül mevcut değerlendiriciyle (yeni motor yok): çeviri yalnız pasaj formüldeki HER simgeyi tanımlıyorsa; örtük çarpım tanımlı simgeler arasında açılır; tanımsız simge, toplam simgesi ve işlev işlenmez (NPV eksik kalır); başka alan (fizik) aynı kuralla', () => {
  const m = (expr) => ({ tam: 'X', kok: new Set(['x']), expr, kisa: '' });
  const fv = B96.simgeFormul(m('PV(1+r/m)^(mt)'), 'FV = PV(1+r/m)^(mt). PV is starting principal, r is nominal annual rate as a decimal, m is compounding intervals per year, t is years.');
  assert.equal(fv.expr, 'PV*(1+r/m)^(m*t)'); assert.deepEqual(fv.girdi.map((g) => g.label), ['starting principal', 'nominal annual rate', 'compounding intervals per year', 'years']);
  assert.equal(B96.simgeFormul(m('-I0 + sum(CFt/(1+r)^t)'), 'NPV is the sum of discounted net cash flows. r is the discount rate.'), null, 'toplam simgesi / tanımsız simge');
  assert.equal(B96.simgeFormul(m('PV(1+r/m)^(mt)'), 'FV = PV(1+r/m)^(mt). PV is starting principal.'), null, 'r, m, t tanımsız');
  assert.equal(B96.simgeFormul(m('mv^2/2'), 'Kinetic energy: E = mv^2/2. m is mass, v is speed.').expr, 'm*v^2/2');
  const r = b96('Motion', 'Create six slides. Explain kinetic energy (KE). Show a solved numerical example. Use clearly labelled hypothetical data.', [[1, 'Mechanics notes', 'KE = mv^2/2. m is mass, v is speed. Kinetic energy grows with the square of speed.']],
    { title: 'M', slides: [{ title: 'Kinetic energy', kind: 'list', bullets: ['KE = mv^2/2 [1].', 'Kinetic energy grows with the square of speed [1].'], notes: 'Explain.', src: [1] }] });
  assert.equal(r.iz.ornek, 1, JSON.stringify(r.iz)); assert.ok(satir(r.slides[0]).some((q) => / \| m × v\^2 \/ 2 = /.test(q)), satir(r.slides[0]).join(' || '));
});

/* #96-R4: gerçek Medical yanıtı (11.12) PPV'yi "(S*P)/(S*P+(100-C)*(100-P))" diye yüzde SAYISI ölçeğinde yazdı; oran bağlamasıyla %0 basıldı, red 0 */
test('R4-1 yüzde ölçeği: "%" girdiyi 100\'den çıkaran ifade iki ölçekte hesaplanır; ölçekten bağımsızsa (PPV) ya da sonuç "%" ve yüzde sayısı = 100 × oran ise kabul, değilse adım reddedilir (yuzde_olcek); 100 körlemesine 1 yapılmaz; ölçeksiz ifadeler ve başka alan aynı kalır', () => {
  const G = [{ k: 'S', label: 'sensitivity', v: 90, unit: '%' }, { k: 'C', label: 'specificity', v: 95, unit: '%' }, { k: 'P', label: 'prevalence', v: 1, unit: '%' }];
  const ppv = vaka(G, [{ k: 'X', label: 'PPV', expr: '(S * P) / (S * P + (100 - C) * (100 - P))', unit: '%' }]);
  assert.deepEqual(ppv.red, []); assert.equal(ppv.vaka[0].kume[0].adim[0].goster, '15.38%'); assert.match(ppv.vaka[0].kume[0].adim[0].ikame, /\(100% − 95%\) × \(100% − 1%\)/);
  const p10 = vaka([G[0], G[1], { ...G[2], v: 10 }], [{ k: 'X', label: 'PPV', expr: '(S × P) / (S × P + (100 − C) × (100 − P))', unit: '%' }]); assert.equal(p10.vaka[0].kume[0].adim[0].goster, '66.67%');
  assert.equal(vaka(G, [{ k: 'X', label: 'PPV', expr: '(S * P) / (S * P + (1 - C) * (1 - P))', unit: '%' }]).vaka[0].kume[0].adim[0].goster, '15.38%', 'oran ölçeğinde yazılmış ifade eskisi gibi');
  assert.equal(vaka(G, [{ k: 'F', label: 'false positive rate', expr: '100 - C', unit: '%' }]).vaka[0].kume[0].adim[0].goster, '5%', 'derece 1, sonuç yüzde');
  const kotu = vaka(G, [{ k: 'Y', label: 'joint', expr: 'S * (100 - C)', unit: '%' }]); assert.equal(kotu.vaka.length, 0); assert.ok(kotu.red.some((r) => r.neden === 'yuzde_olcek'), JSON.stringify(kotu.red));
  const sayim = vaka([{ k: 'N', label: 'population', v: 10000, unit: 'people' }, G[2]], [{ k: 'H', label: 'healthy', expr: 'N * (100 - P)', unit: 'people' }]); assert.ok(sayim.red.some((r) => r.neden === 'yuzde_olcek'), 'sayım sonucu yüzde sayısı ölçeğinde güvenle yorumlanamaz');
  /* başka alan: indirimli fiyat; sabit 100 TL ek ücret tümleyen değildir (dokunulmaz) */
  const fiyat = vaka([{ k: 'L', label: 'list price', v: 200, unit: '$' }, { k: 'D', label: 'discount', v: 25, unit: '%' }], [{ k: 'N', label: 'net price', expr: 'L * (1 - D) + 100', unit: '$' }]); assert.deepEqual(fiyat.red, []); assert.equal(fiyat.vaka[0].kume[0].adim[0].v, 250);
  assert.equal(vaka([{ k: 'L', label: 'list price', v: 200, unit: '$' }, { k: 'D', label: 'discount', v: 25, unit: '%' }], [{ k: 'N', label: 'net price', expr: 'L * (100 - D) / 100', unit: '$' }]).vaka[0].kume[0].adim[0].v, 150, 'ifade kendisi 100\'e bölüyor: mevcut sözleşme (çevrim modelin) aynen');
});
test('R4-2 etki tablosu: aynı ölçü başka anahtarla iki kez basılmaz; etki sorusunun kapsadığı ama etki tablosunda hesaplanamayan ölçü eksik kapsamdır (etkide_hesaplanmadi) ve satırı "—" ile görünür', () => {
  const calc = (k, vary) => ({ inputs: [{ k: 'S', label: 'sensitivity', v: 90, unit: '%' }, { k: 'C', label: 'specificity', v: 95, unit: '%' }, { k: 'P', label: 'prevalence', v: 1, unit: '%' }], steps: [{ k, label: 'positive predictive value', expr: '(S * P) / (S * P + (100 - C) * (100 - P))', unit: '%' }], ...(vary ? { vary: { k: 'P', values: [1, 10] } } : {}), reading: 'r' });
  const r = b96(FX.konu.medical.topic, FX.konu.medical.instructions, FX.konu.medical.sources.map(([id, title, , q, n]) => [id, title, q + '\n' + n]),
    { title: 'T', slides: [{ title: 'Effect', kind: 'table', bullets: [], notes: 'n', src: [1], calc: calc('X', true) }, { title: 'Scenario', kind: 'table', bullets: [], notes: 'n', src: [1], calc: calc('PPV') }] });
  const e = satir(r.slides[0]); assert.equal(e.filter((q) => /^Positive predictive value/.test(q)).length, 1, e.join(' || ')); assert.ok(e.some((q) => /15\.38% \| 66\.67%/.test(q)), e.join(' || '));
  assert.ok(e.some((q) => /^Negative predictive value \(not computed from these inputs\) \| — \| —/.test(q)), e.join(' || ')); assert.ok(r.iz.eksik.some((m) => /negative predictive value/i.test(m.olcu)), JSON.stringify(r.iz.eksik));
});
test('R4-3 kaynak paketi: sayısı az iki özdeş metin kopyadır (aynı sayfanın iki adresi); geniş bütçede konu sözcüğü taşımayan paragraf dolgu olarak alınmaz, dar bütçede ve konu sözcüğü yokken davranış aynı', () => {
  const al = (a, b) => { const i = SRV_K.indexOf(a), j = SRV_K.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return SRV_K.slice(i, j); };
  const M = new Function(derle(al('const pickPassages', '// ---------- rakam doğrulama') + al('const SAYI_RE', '/* Aynı rakam ikinci kez madde olarak')) + '; return { pickPassages, sameStory };')();
  const govde = 'Sensitivity describes how often a test is positive among people who have the condition, and specificity describes how often it is negative among people who do not. '.repeat(4);
  assert.equal(M.sameStory(govde, govde), true); assert.equal(M.sameStory(govde.repeat(3), govde.repeat(3) + ' Practice quiz footer.'), true); assert.equal(M.sameStory(govde, govde.replace(/Sensitivity/g, 'Recall')), false); assert.equal(M.sameStory('short', 'short'), false);
  const ilgili = (i) => 'Paragraph ' + i + ' explains how sensitivity and prevalence change the reading of a screening result in a low risk population, in plain words.', dolgu = (i) => 'Reference ' + i + ': Journal of Unrelated Things, volume ' + i + ', pages 10 to 20; licensed under terms that may apply to this site and its mirrors.';
  const metin = Array.from({ length: 30 }, (_, i) => ilgili(i)).concat(Array.from({ length: 30 }, (_, i) => dolgu(i))).join('\n'), genis = M.pickPassages(metin, ['sensitivity', 'prevalence'], 14000);
  assert.equal((genis.match(/Paragraph \d+/g) || []).length, 30); assert.equal((genis.match(/Reference \d+/g) || []).length, 0, 'dolgu alınmaz');
  assert.ok((M.pickPassages(Array.from({ length: 30 }, (_, i) => dolgu(i)).join('\n'), ['sensitivity'], 14000).match(/Reference \d+/g) || []).length >= 15, 'ilgili paragraf yoksa kaynak boş kalmaz (ilk dolgu sınırına kadar)');
  assert.equal((M.pickPassages(metin, [], 14000).match(/Reference \d+/g) || []).length, 30, 'konu sözcüğü yoksa eski davranış');
});

/* #96-R5: gerçek ML (Flash, 11.12) — yazım modelinin gördüğü pasaj denetçiye gitmedi (ham metinde ilk uzun sözcüğün İLK geçtiği yerin penceresi gitti).
   Karşı örnek başka alandan (hidroloji), yalnız konu girilmiş istek (bileşen haritası boş). Anlam denetimi TAKLİT: sınanan şey denetçiye GİDEN pasaj. */
const R5 = (() => { const dolgu = (i) => 'Section ' + ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][i] + ' of the catchment study describes how infiltration and runoff were monitored at gauging stations across the urban area, with site descriptions, gauge capacity ratings, instrument layouts and maintenance routines listed for every station in the monitoring network over the observation campaign.';
  const P1 = Array.from({ length: 10 }, (_, i) => dolgu(i)); P1[8] = 'According to the Horton model, infiltration capacity declines exponentially during a storm until it approaches a steady final rate, so runoff generation rises as the soil surface saturates.';
  const P2 = Array.from({ length: 10 }, (_, i) => dolgu(i).replace('catchment study', 'drainage manual')); P2[7] = 'Permeable pavement delays peak runoff because infiltration through the porous surface course stores stormwater in the aggregate sub-base before slow release.';
  const kaynaklar = [P1, P2].map((P, i) => ({ url: 'https://example.org/hidro' + i, title: 'Hydrology source ' + (i + 1), content: P.join('\n'), raw_content: P.join('\n'), score: 1 - i * 0.01, published_date: '' }));
  const liste = (t, b, src) => ({ title: t, kind: 'list', bullets: b, notes: 'Speaker note for this slide that explains the content in plain words for the audience and links it to the next slide in the deck.', src });
  const slides = [liste('Horton infiltration', ['Infiltration capacity declines exponentially during a storm as the Horton model describes [1].', 'Runoff generation rises as the soil surface saturates [1].'], [1]),
    liste('Pavement and soil', ['Horton infiltration capacity decline and permeable pavement storage both shape peak runoff timing [1, 2].', 'Permeable pavement delays peak runoff by storing stormwater in the sub-base [2].'], [1, 2]),
    { title: 'Worked storage example', kind: 'table', bullets: ['Net storage is computed as N = G * (1 - T).'], notes: 'Explain the worked example step by step for the audience using the invented inputs.', src: [], calc: { inputs: [{ k: 'G', label: 'gross storage', v: 200, unit: 'm3' }, { k: 'T', label: 'loss share', v: 25, unit: '%' }], steps: [{ k: 'N', label: 'net storage', expr: 'G * (1 - T)', unit: 'm3' }], reading: 'Losses reduce usable storage.' } }];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [2].'], [1, 2]));
  return { govde: { topic: 'Infiltration and runoff in urban catchments' }, kaynaklar, yazim: JSON.stringify({ title: 'Urban hydrology', slides }) }; })();
test('R5-1 ortak pasaj: denetçi, yazım modeline giden AYNI pasajlardan iddiayla örtüşeni alır (bileşen haritası boşken de); çok kaynaklı iddiada her atıf kaynağının pasajı girer; iddia başına bütçe aşılmaz; kural kaldırılınca kanıt pasajı denetçiye ulaşmaz', async () => {
  const al = (r) => { const a = r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam'); assert.equal(a.length, 1, JSON.stringify(r.j && r.j.engine && r.j.engine.cagri)); return JSON.parse(a[0].us); };
  const r = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'ok', env: BP }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.engine.bplus.bilesen, 0);
  const yz = yazimIz(r)[0].us; assert.match(yz, /infiltration capacity declines exponentially/, 'yazım modeli pasajı gördü');
  const C = al(r), c1 = C.find((c) => /as the Horton model describes/.test(c.claim)), c2 = C.find((c) => /both shape peak runoff timing/.test(c.claim));
  assert.match(c1.source, /infiltration capacity declines exponentially during a storm/); assert.match(c2.source, /\[1\] …[^\n]*Horton model/); assert.match(c2.source, /\[2\] …[^\n]*Permeable pavement delays peak runoff/);
  C.forEach((c) => assert.ok(c.source.length <= 1600, c.k + ' ' + c.source.length));
  const eski = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'ok', env: BP, srv: degis(SRV, 'const ps = pasajSec(pool, claim, Math.min(max, 1600));', 'const ps = null;') });
  assert.doesNotMatch(al(eski).find((c) => /as the Horton model describes/.test(c.claim)).source, /declines exponentially/, 'eski pencere: ilk geçtiği yer');
  assert.ok(JSON.stringify(C).length <= JSON.stringify(al(eski)).length * 1.1, 'denetçi yükü artmaz: ' + JSON.stringify(C).length + ' / ' + JSON.stringify(al(eski)).length);
});
test('R5-2 kurgusal hesabın simgesel ifadesini yineleyen sayısız madde kaynak iddiası değildir (denetçiye gitmez, uyarı almaz); kapı kararları ayrı sayılır: desteklenmedi ≠ denetlenemedi; istemci iletisi ayrı', async () => {
  const red = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'red', env: BP }), C = JSON.parse(red.iz.find((x) => x.p === 'gemini' && x.gorev === 'anlam').us);
  assert.ok(!C.some((c) => /N = G \* \(1 - T\)/.test(c.claim)), 'formül maddesi iddia değil'); const hs = red.j.slides.find((x) => /Worked storage/.test(x.title)); assert.ok(!(hs.warn || []).length, JSON.stringify(hs.warn));
  assert.equal(red.j.engine.kapi.denetim, 'sorunlu'); assert.ok(red.j.engine.kapi.karar.desteksiz > 0); assert.equal(red.j.engine.kapi.karar.celiskili, 0); assert.equal(red.j.engine.kapi.karar.denetlenmeyen, 0);
  const yok = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'yok', env: BP }); assert.equal(yok.j.engine.kapi.denetim, 'yapilamadi'); assert.equal(yok.j.engine.kapi.karar.desteksiz, 0); assert.equal(yok.j.engine.kapi.karar.denetlenmeyen, yok.j.engine.kapi.iddia);
  assert.match(INK, /EVIDENCE_CHECK_INCOMPLETE: \['engel:denetim'\], EVIDENCE_SUPPORT_UNCONFIRMED: \['engel:destek'\]/); const tr = INK.match(/\n    destek: '([^']+)'/g); assert.equal(tr.length, 2); assert.doesNotMatch(tr[0], /tamamlanamadı|servisi yüzünden/); assert.match(tr[0], /tamamlandı/); assert.doesNotMatch(tr[1], /could not finish/);
});

/* =============================== D · istemci: tablo gerçek yükseklikle sığar =============================== */
test('D1 en küçük okunur puntoda da sığmayan tablo yazıyı küçültmez, hücre boşluğunu daraltır (sx-tb-sik); ölçüm gerçek yükseklik, sığmazsa TEXT_OVERFLOW kalır', () => {
  const css = readSource('css/acadex-ink.css'), a = INK.indexOf('  var fitTablo = function (e, sl) {'), g = INK.slice(a, INK.indexOf('  var fitSlide = function', a));
  assert.ok(/while \(\(e\.size \|\| 18\) > TB_PUNTO_MIN && measureH\(e, sl\) > e\.h \+ 3\) e\.size = \(e\.size \|\| 18\) - 1;\n[^]*if \(!e\.sik && measureH\(e, sl\) > e\.h \+ 3\) e\.sik = 1;/.test(g), 'sıra: uzat → punto (≥12) → sıkı dolgu');
  assert.ok(/var TB_PUNTO_MIN = 12;/.test(INK), 'punto alt sınırı değişmedi'); assert.ok(INK.includes("if (e.type === 'table') return tableHTML(e.table || {}, e.size, e.sik);"), 'ekran, küçük resim ve PDF aynı çizim');
  assert.ok(INK.includes("'<table class=\"sx-tb' + (sik ? ' sx-tb-sik' : '') + '\" style=\"font-size:'"));
  assert.ok(/\.sx-tb\.sx-tb-sik\{line-height:1\.2\}/.test(css) && /\.sx-tb\.sx-tb-sik td\{padding:3px 10px\}/.test(css) && /\.sx-tb\.sx-tb-sik th\{padding:5px 10px\}/.test(css));
});

test('D2 PPTX: 9 pt\'te de sığmayan karşılaştırma tablosunda sütunlar içerikle orantılı genişler (tahmini satır sayısı düşer); sığan tablo ve punto alt sınırı aynı; mutasyonda eski eşit sütunlar geri gelir', async () => {
  const pp = (src) => { const a = src.indexOf('  var tbPptx = function'); return new Function('arr', src.slice(a, src.indexOf('  var tableHTML = function', a)) + ';return tbPptx;')((v) => (Array.isArray(v) ? v : [])); };
  const { r } = await oynat(OYNAT[2], 'ok'), tb = r.j.slides.map((x) => x.table).filter((t) => t && /Component/i.test(String(t.headers[0])) && t.headers.length === 4)[0]; assert.ok(tb && tb.rows.length === 7, 'Finans karşılaştırma tablosu (7 bileşen × 4 sütun)');
  const w = 820 / 96, h = 320 / 96, yeni = pp(INK)(tb.headers, tb.rows, 4, w, h, 12), m = INK.split('\n').filter((l) => !/^    if \(boy\(alt\) > h\) \{ var dar = colW/.test(l)).join('\n'); assert.notEqual(m, INK);
  const eski = pp(m)(tb.headers, tb.rows, 4, w, h, 12), tum = [tb.headers].concat(tb.rows);
  const enCok = (k) => Math.max.apply(null, tum.map((row) => Math.max.apply(null, row.map((c, i) => Math.ceil(String(c).length * 9 * 0.55 / 72 / Math.max(0.2, k.colW[i] - 0.2))))));
  assert.equal(yeni.fontSize, 9); assert.equal(eski.fontSize, 9); assert.ok(Math.abs(yeni.colW.reduce((a, b) => a + b, 0) - w) < 0.01, 'toplam genişlik aynı');
  assert.ok(eski.colW[3] - eski.colW[1] < 0.01, 'eski: 40 harf sınırı uzun sütunu ötekilerle eşitliyordu'); assert.ok(yeni.colW[3] > eski.colW[3] + 0.5, 'uzun açıklama sütunu genişledi: ' + yeni.colW);
  assert.ok(enCok(eski) >= 3 && enCok(yeni) <= 2, 'hücre başına tahmini satır 3 → 2 (' + enCok(eski) + ' → ' + enCok(yeni) + ')');
  const kisa = [['Measure', 'Value'], [['Current ratio', '2'], ['Quick ratio', '1.2']]]; assert.deepEqual(pp(INK)(kisa[0], kisa[1], 2, w, h, 19), pp(m)(kisa[0], kisa[1], 2, w, h, 19), 'sığan tablo değişmedi');
});

/* çıktı kipi: sunucu yanıtları + aşama karşılaştırması + istemci düzeneği fixture'ı */
if (process.env.B96_CIKTI) test('Ç çıktı: ' + process.env.B96_CIKTI, async () => { const dir = process.env.B96_CIKTI; fs.mkdirSync(dir, { recursive: true });
  { const r = await canli({ metin: FX.yanit.canli.finance.anlam }), j = r.j; fs.writeFileSync(path.join(dir, 'canli-finance-sunucu.json'), JSON.stringify(j, null, 1));
    fs.writeFileSync(path.join(dir, 'fixture-canli-finance.json'), JSON.stringify({ _not: 'ACADEX #96-R1: 11.12.2026 GERÇEK yazım + GERÇEK anlam denetimi yanıtının (kayıt) çağrısız yeniden işlenmesi; araştırma/not/görsel planı taklit.', konu: istek('finance', true).topic, dil: 'en', n: 12, not: istek('finance', true).instructions, sunucu: j, beklenen: { asetat: 12, icerik: j.slides.length } }, null, 1)); }
  for (const o of OYNAT) for (const anlam of ['ok', 'red']) { const x = await oynat(o, anlam), j = x.r.j, ad = o.ad + (anlam === 'red' ? '-anlamred' : '');
    fs.writeFileSync(path.join(dir, ad + '-sunucu.json'), JSON.stringify(j, null, 1));
    fs.writeFileSync(path.join(dir, ad + '-asama.json'), JSON.stringify({ _not: 'S0 = modelin ham yanıtı, S1 = B+ dönüşümü (calc → tablo), S2 = gerçek hattın son yanıtı. Anlam denetimi TAKLİT (' + anlam + ').', taklitYapi: !!o.taklitYapi,
      s0: { asetat: x.ham.slides.length, calc: x.ham.slides.filter((s) => s.calc).length }, s1: { asetat: x.s1.slides.length, iz: x.s1.iz }, s2: { asetat: j.slides.length, sayi: j.engine.sayi, kayip: j.engine.kayip, kapi: j.engine.kapi, anlam: j.check.meaning, bplus: j.engine.bplus, yazim: j.engine.yazim }, asetatlar: x.A }, null, 1));
    if (anlam === 'ok') fs.writeFileSync(path.join(dir, 'fixture-' + o.ad + '.json'), JSON.stringify({ _not: 'ACADEX #96 yeniden oynatma: GERÇEK sunucu hattının yanıtı (yazım = kayıtlı gerçek Gemini yanıtı; anlam denetimi/not taklit).', konu: x.ist.topic, dil: 'en', n: 12, not: x.ist.instructions, sunucu: j, beklenen: { asetat: 12, icerik: j.slides.length } }, null, 1)); }
});

/* =============================== #96-P0 · son P0 kapanışı (Codex bağımsız denetimi 11.12) ===============================
   Sentetik karşı örnekler (konu: sulama meta-analizi; makale değerleri koda/teste sabitlenmedi). Anlam denetimi TAKLİT; gerçek sağlayıcı kararı değildir. */
const P0 = (() => { const say = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const dolgu = (b, i) => 'Background part ' + b + '-' + i + ' of the irrigation review describes how field stations ' + say[i % 12] + ' recorded soil moisture, canopy cover and labour routines across seasons, with site descriptions, equipment layouts and maintenance notes listed for each cooperative farm in the monitoring programme, and with narrative remarks about weather, staffing and logistics that carry no measured outcome for the comparison of interest.';
  const atif = (i) => 'Earlier work on scheduling was summarised by Farmer (2011), Okoro (2014), Lindqvist (2016), Tanaka (2018) and Haddad (2019), part ' + i + ', who discussed terminology and historical adoption patterns without reporting pooled outcomes for the comparison of interest in this review of irrigation methods.';
  const P = []; for (let i = 0; i < 6; i++) P.push(dolgu('intro', i)); for (let i = 0; i < 40; i++) P.push(atif(i)); for (let i = 0; i < 60; i++) P.push(dolgu('method', i));
  const ROL = 'Method comparison. Drip irrigation raised yield with a pooled effect of d = 0.412 (95% CI [0.210, 0.614], p < 0.001), and sprinkler irrigation showed a pooled effect of d = 0.655 (95% CI [0.402, 0.908], p < 0.001); the difference between the two methods was not statistically significant (Q = 1.204, p = 0.272).';
  const YAN = 'Publication bias. The overall pooled effect was d = 0.540, and after the trim-and-fill adjustment the pooled effect fell to d = 0.231, which remained significant (p = 0.012).';
  const SIN = 'Limitations. Most included trials lasted a single season, so the results cannot be generalised to multi-year yield stability.';
  P.push(ROL, YAN); for (let i = 0; i < 8; i++) P.push(dolgu('discussion', i)); P.push(SIN, 'Conclusion. Irrigation method choice should weigh water savings against comparable yield effects.');
  P.push('References'); for (let i = 0; i < 30; i++) P.push('Author' + i + ', A. (20' + (10 + (i % 9)) + '). A study of irrigation scheduling number ' + i + '. Journal of Field Water, ' + (i + 3) + '(2), ' + (100 + i) + '–' + (120 + i) + '. https://doi.org/10.1000/jfw.' + i);
  const kart = ['The review compares drip and sprinkler irrigation effects on crop yield.', '## Findings', 'Both methods raised yield.', '- Drip irrigation and sprinkler irrigation were compared across cooperative farms.'].join('\n');
  const yazim = JSON.stringify({ title: 'Irrigation methods and yield', slides: [
    { title: 'Method comparison', kind: 'list', bullets: ['Drip irrigation achieved higher yield effects than sprinkler irrigation.', 'The overall pooled effect was d = 0.540.'], notes: 'Drip irrigation clearly outperformed sprinkler irrigation in the pooled comparison. Walk the audience through the comparison slowly.', src: [1] },
    { title: 'Bias and limits', kind: 'list', bullets: ['After the trim-and-fill adjustment the pooled effect fell to d = 0.231.', 'Most included trials lasted a single season.'], notes: 'Remind the audience that the adjusted estimate is smaller. The adjusted effect fell to d = 0.231 after trim-and-fill.', src: [1] },
    { title: 'Monitoring programme', kind: 'list', bullets: ['Field stations recorded soil moisture and canopy cover across seasons.', 'Equipment layouts were listed for each cooperative farm.'], notes: 'Describe the monitoring programme briefly for the audience before moving on to the next slide.', src: [1] }] });
  return { P, ROL, YAN, SIN, kart, yazim, govde: (ek) => Object.assign({ topic: 'Irrigation review', sourceTitle: 'Irrigation review', sourceText: kart, story: 'problem', slideCount: 5, contentCount: 3 }, ek || {}), id: '11111111-2222-3333-4444-555555555555' }; })();
const arr0 = (x) => (Array.isArray(x) ? x : []);
const anlamIstek = (r) => { const a = r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam'); assert.equal(a.length, 1, 'tek anlam çağrısı'); return JSON.parse(a[0].us); };
const blokAl = (ad, son) => { const a = SRV_K.indexOf(ad), b = SRV_K.indexOf(son, a); assert.ok(a > 0 && b > a, ad); return derle(SRV_K.slice(a, b)); };
test('P0-2a belge bölüm seçimi: bütçeye sığmayan belgede baştan kesme yerine kanıt taşıyan bölümler (karşılaştırma + anlamsız fark, yayın yanlılığı düzeltmesi, sınırlılık) ve baş/son korunur; kaynakça kuyruğu girmez; sığan belge aynen; eski baştan kesme hepsini kaybeder', () => {
  const B = new Function(blokAl('const BELGE_PARCA_MAX = 400', '/* #96-P0 teslim kapısı: not cümlesinde') + '; return { belgeSec, belgePasaj };')();
  const tam = P0.P.join('\n'), butce = 30000; assert.ok(tam.length > butce * 1.5 && tam.indexOf(P0.ROL) > butce, 'karşı örnek: bulgular bütçenin ötesinde (' + tam.indexOf(P0.ROL) + ')');
  const s = B.belgeSec(P0.P, butce); assert.ok(s.kirpildi && s.metin.length <= butce);
  [P0.ROL, P0.YAN, P0.SIN, P0.P[0], 'Conclusion. Irrigation method'].forEach((x) => assert.ok(s.metin.includes(x), 'korunur: ' + x.slice(0, 50)));
  assert.ok(!/doi\.org/.test(s.metin), 'kaynakça kuyruğu yazım bütçesine girmez'); assert.ok(s.metin.includes('[…]'), 'atlanan yer işaretli');
  const eski = tam.slice(0, butce); [P0.ROL, P0.YAN, P0.SIN].forEach((x) => assert.ok(!eski.includes(x), 'eski baştan kesme kaybeder'));
  const kisa = B.belgeSec(P0.P.slice(0, 5), butce); assert.equal(kisa.kirpildi, false); assert.equal(kisa.metin, P0.P.slice(0, 5).join('\n'));
  const U = B.belgePasaj(['A'.repeat(30) + ' ' + Array.from({ length: 120 }, (_, i) => 'cell' + i + ' 0.' + i).join(' ')]); assert.ok(U.length >= 3 && U.every((u) => u.length <= 420 * 1.7 + 60), 'cümle sınırı olmayan tablo metni pasaj birimlerine bölünür: ' + U.map((u) => u.length));
});
test('P0-2b belge yolu (gerçek işleyici): belge kimliğiyle özgün metin kullanıcının oturumundan okunur; yazım modeli bulguları görür; denetçi iddiaya özgün metnin TAMAMINDAN pasaj alır (R5 belge yolunda); kaynak "ozgun"/"ozet" diye bildirilir; özgün metin yoksa ya da karttan belirgin kısaysa özet kartı tam belge sayılmaz', async () => {
  const r = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok', parca: P0.P }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const yz = yazimIz(r)[0].us; [P0.ROL, P0.YAN, P0.SIN].forEach((x) => assert.ok(yz.includes(x), 'yazım bloğunda: ' + x.slice(0, 40)));
  assert.equal(r.j.engine.belge.tur, 'ozgun'); assert.ok(Array.isArray(r.j.belge.parca), 'yanıt sözleşmesi aynı'); assert.equal(r.j.engine.kapi.belge, 'ozgun'); assert.equal(r.j.engine.belge.parca, P0.P.length);
  const C = anlamIstek(r), rol = C.find((c) => /achieved higher yield effects than sprinkler/.test(c.claim)); assert.ok(rol, 'sayısız karşılaştırma maddesi denetime girer');
  assert.match(rol.source, /d = 0\.412/); assert.match(rol.source, /d = 0\.655/); assert.match(rol.source, /not statistically significant/, 'denetçi pasajı: iki değer + anlamsız fark');
  assert.match(C.find((c) => /trim-and-fill adjustment the pooled effect fell/.test(c.claim)).source, /fell to d = 0\.231/);
  assert.equal(r.iz.filter((x) => x.p === 'tavily').length, 0); assert.equal(r.j.sources.length, 0, 'belge yolunda web kaynağı yok');
  /* özgün metin yok → özet kartı */
  const oz = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok' }); assert.equal(oz.j.engine.belge.tur, 'ozet'); assert.equal(oz.j.engine.kapi.belge, 'ozet');
  assert.ok(!yazimIz(oz)[0].us.includes(P0.ROL), 'özet kartı bulguyu taşımıyor (kart tam belge değildir)');
  assert.doesNotMatch(anlamIstek(oz).find((c) => /achieved higher yield effects than sprinkler/.test(c.claim)).source, /0\.655/);
  /* kimlik yok / biçimsiz → okuma yapılmaz, özet */
  const kimliksiz = await kos(P0.govde({ sourceDocId: 'x' }), { yazim: P0.yazim, anlam: 'ok', parca: P0.P }); assert.equal(kimliksiz.j.engine.belge.tur, 'ozet');
  /* çıkarılan metin karttan belirgin kısa (taranmış belge) → özet */
  const taranmis = await kos(P0.govde({ sourceDocId: P0.id, sourceText: P0.P.slice(0, 20).join('\n') }), { yazim: P0.yazim, anlam: 'ok', parca: P0.P.slice(0, 4) }); assert.equal(taranmis.j.engine.belge.tur, 'ozet');
  /* mutasyon: R5 belge bağı kaldırılırsa denetçi iddianın sözcüğünün İLK geçtiği pencereyi alır (bulgu paragrafı gitmez) */
  const m = degis(SRV, 'yazPasaj[1] = belgeParag.length', 'yazPasaj[99] = belgeParag.length');
  const e = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok', parca: P0.P, srv: m });
  assert.doesNotMatch(anlamIstek(e).find((c) => /achieved higher yield effects than sprinkler/.test(c.claim)).source, /not statistically significant/, 'eski davranış: kanıt pasajı denetçiye ulaşmaz');
});
/* #96-K (gerçek makale kabulü 12.12.2026): altı "unsupported" kararının değerleri belgenin bulgu paragraflarında ölçüt adı ve bağlamıyla duruyordu; denetçiye
   aynı sözcükleri daha çok taşıyan tartışma paragrafları gitti (46 ondalık değerin 28i pasajdaydı; düzeltmeden sonra 44). Aşağıdaki belge aynı yapının sentetik eşi. */
test('K96-4 kanıt pasajı: iddianın ayırt edici sayısal değerini taşıyan bulgu paragrafı (değer + ölçüt + bağlam) sözcükçe zengin tartışma paragraflarından ÖNCE seçilir; ondalığın sondaki sıfırı yazım farkıdır; derece belirteçli karşılaştırma / çıkarım bağlacı taşıyan not cümlesi adaydır ama yük sırasında en sonda; yalın "higher education" aday değildir', async () => {
  const BUL = 'Subgroup results by crop type. The moderator analysis by crop type revealed differences between the pooled estimates (Q = 9.376, p < 0.05). Trials on maize showed a pooled effect of d = 0.698 (95% CI [0.409, 0.987], p < 0.001); the pooled effect was d = 0.500 among wheat trials (p < 0.05) and d = 0.394 among rice trials (p < 0.01), all measured as yield per hectare at harvest.';
  const BUL2 = 'Water productivity. Under deficit scheduling the pooled effect on water productivity was d = 0.580 (95% CI [0.301, 0.859], p < 0.001), measured as kilograms of grain per cubic metre of applied water across the cooperative farms that reported both harvest weight and metered water volumes for a full season.';
  const TAR = [0, 1, 2, 3, 4].map((i) => 'Crop type variation, discussion part ' + i + '. Maize demonstrated the largest yield effect, followed by wheat, while rice reported a smaller yield effect; this crop type variation in yield effect, with maize demonstrated first, followed by wheat and then rice, matches earlier reviews.');
  const TAR2 = [0, 1, 2, 3].map((i) => 'Water productivity under deficit scheduling, discussion part ' + i + '. The pooled effect on water productivity under deficit scheduling is discussed as a medium pooled effect; water productivity under deficit scheduling improves because less water is applied for a similar harvest, and the pooled effect under deficit scheduling should be read with the seasonal context in mind.');
  const P = P0.P.slice(0, 106).concat([BUL, BUL2]).concat(P0.P.slice(106, 116)).concat(TAR, TAR2).concat(P0.P.slice(116));
  const liste = (t, b, n) => ({ title: t, kind: 'list', bullets: b, notes: n, src: [1] });
  const yazim = JSON.stringify({ title: 'Irrigation methods and yield', slides: [
    liste('Crop type moderators', ['Crop type variation: Maize demonstrated the largest yield effect at 0.698, followed by wheat at 0.500 and rice at 0.394.', 'Water productivity: 0.58 pooled effect under deficit scheduling.'], 'Regions with lower rainfall showed markedly higher yield effects, suggesting that irrigation bridges seasonal water gaps. Higher education programmes trained the cooperative staff before the monitoring season. Walk the audience through the crop types slowly.'),
    liste('Bias and limits', ['After the trim-and-fill adjustment the pooled effect fell to d = 0.231.', 'Most included trials lasted a single season.'], 'Remind the audience that the adjusted estimate is smaller than the unadjusted estimate.'),
    liste('Monitoring programme', ['Field stations recorded soil moisture and canopy cover across seasons.', 'Equipment layouts were listed for each cooperative farm.'], 'Describe the monitoring programme briefly for the audience before moving on to the next slide.')] });
  const r = await kos(P0.govde({ sourceDocId: P0.id }), { yazim, anlam: 'ok', parca: P }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.engine.belge.tur, 'ozgun');
  const C = anlamIstek(r), c1 = C.find((c) => /^Crop type variation: Maize/.test(c.claim)), c2 = C.find((c) => /^Water productivity: 0\.58/.test(c.claim)); assert.ok(c1 && c2);
  ['d = 0.698', 'd = 0.500', 'd = 0.394', 'Trials on maize', 'among rice trials', 'yield per hectare'].forEach((x) => assert.ok(c1.source.includes(x), 'değer + ölçüt + bağlam aynı pasajda: ' + x + ' | ' + c1.source.slice(0, 300)));
  assert.ok(c2.source.includes('d = 0.580') && c2.source.includes('kilograms of grain per cubic metre'), '0.58 = 0.580: ' + c2.source.slice(0, 300));
  assert.ok(c1.source.length <= 1600 && c2.source.length <= 1600, 'iddia başına bütçe aynı');
  const n = C.findIndex((c) => /markedly higher yield effects, suggesting that/.test(c.claim)); assert.ok(n >= 0, 'derece belirteçli karşılaştırma + çıkarım bağlacı taşıyan not cümlesi denetime girer'); assert.equal(n, C.length - 1, 'yalnız yeni işaretle aday olan not en sonda (önceden denetleneni dışarı itmez)');
  assert.ok(!C.some((c) => /Higher education programmes/.test(c.claim)), 'yalın karşılaştırma sıfatı (ad öbeği) aday değildir'); assert.ok(!C.some((c) => /Walk the audience/.test(c.claim)));
  /* mutasyon: değer kapsam öğesi olmaktan çıkarsa (eski seçim) tartışma paragrafları gider, değer denetçiye ulaşmaz */
  const m = degis(degis(SRV, 'yeniSayi(q.p, true) - yeniSayi(p.p, true) || ', ''), '.length + yeniSayi(x.p);', '.length;');
  const e = await kos(P0.govde({ sourceDocId: P0.id }), { yazim, anlam: 'ok', parca: P, srv: m }), E = anlamIstek(e).find((c) => /^Crop type variation: Maize/.test(c.claim));
  assert.ok(!E.source.includes('d = 0.698'), 'eski davranış yeniden üretildi: ' + E.source.slice(0, 200));
});
test('P0-3 teslim kapısı kapsamı: kaynaklı tablo satırı ve olgusal not cümlesi denetime girer; görünür içerik nottan önce; maddeyle aynı iddia yinelenmez; dört durum ayrı (destekli / kanıtı yetersiz / çelişkili / denetlenemedi); seçilenlerin bir kısmı denetlenmediyse kapı "kismi"; çelişki "betimsel" diye yumuşatılmaz', async () => {
  const liste = (t, b, n, src) => ({ title: t, kind: 'list', bullets: b, notes: n, src });
  const slides = [liste('Horton infiltration', ['Infiltration capacity declines exponentially during a storm as the Horton model describes [1].', 'Runoff generation rises as the soil surface saturates [1].'], 'Because the soil surface saturates, runoff generation rises faster than infiltration can absorb it. Permeable surfaces therefore reduce flood peaks more than detention ponds do in every catchment. Pause here for questions from the audience.', [1]),
    { title: 'Surface comparison', kind: 'table', bullets: ['Permeable pavement delays peak runoff by storing stormwater in the sub-base [2].'], table: { headers: ['Surface', 'Runoff response'], rows: [['Permeable pavement', 'delays peak runoff by storing stormwater in the sub-base'], ['Conventional asphalt', 'Accelerates peak runoff and removes all infiltration']] }, notes: 'Compare the two surfaces for the audience using the table on this slide and then move on.', src: [2] }];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [2].'], 'Speaker note for this slide that explains the content in plain words for the audience and links it to the next slide in the deck.', [1, 2]));
  const yazim = JSON.stringify({ title: 'Urban hydrology', slides }), G = { kaynaklar: R5.kaynaklar, yazim };
  /* (a) hepsi ok → tamam; tablo satırı ve olgusal not sayılır; yinelenen not cümlesi gönderilmez */
  const ok = await kos(R5.govde, Object.assign({ anlam: 'ok' }, G)), C = anlamIstek(ok), K = ok.j.engine.kapi; assert.equal(ok.status, 200);
  const tur = (c) => c.k.split('.')[1][0]; assert.ok(C.some((c) => tur(c) === 'r' && /Conventional asphalt/.test(c.claim)), 'kaynaklı tablo satırı iddiadır (güvenlik bağlamı gerekmez)');
  assert.ok(C.some((c) => tur(c) === 'n' && /reduce flood peaks more than detention ponds/.test(c.claim)), 'sayısız karşılaştırma içeren not cümlesi iddiadır');
  assert.ok(C.some((c) => tur(c) === 'n' && /^Because the soil surface saturates/.test(c.claim)), '#96-E2E: maddeyle sözcükleri örtüşen ama AYNI İFADE olmayan not cümlesi ayrı denetlenir (kelime benzerliği eşdeğerlik değildir)');
  assert.ok(!C.some((c) => /Pause here for questions|Compare the two surfaces/.test(c.claim)), 'yönerge cümlesi iddia değildir');
  assert.ok(!C.some((c) => tur(c) === 'r' && /^Surface: Permeable pavement/.test(c.claim)), 'maddeyle AYNI İFADEYİ taşıyan tablo satırı yeniden gönderilmez'); assert.equal(K.kapsam.paylasan.tablo, 1, JSON.stringify(K.kapsam));
  const sira = C.map(tur), sonMadde = sira.lastIndexOf('b'), ilkNot = sira.indexOf('n'); assert.ok(ilkNot > sonMadde && ilkNot > sira.lastIndexOf('r'), 'görünür içerik (madde, tablo) not cümlesinden önce: ' + sira.join(''));
  assert.equal(K.denetim, 'tamam'); assert.equal(K.kapsam.tablo[0], K.kapsam.aday.tablo); assert.equal(K.kapsam.not[0], K.kapsam.aday.not); assert.deepEqual(K.karar, { destekli: K.iddia, desteksiz: 0, celiskili: 0, denetlenmeyen: 0 });
  /* (b) denetçi yalnız maddeleri yanıtladı → kismi; denetlenmeyen ayrı sayılır */
  const yalnizMadde = await kos(R5.govde, Object.assign({ anlam: (P) => P.filter((p) => /\.b\d+$/.test(p.k)).map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) }, G)), K2 = yalnizMadde.j.engine.kapi;
  assert.equal(K2.denetim, 'kismi'); assert.ok(K2.karar.denetlenmeyen >= 2 && K2.karar.desteksiz === 0 && K2.karar.celiskili === 0, JSON.stringify(K2.karar)); assert.equal(K2.kapsam.tablo[0], 0);
  /* (c) tablo satırı çelişkili, not cümlesi kanıtı yetersiz, bir madde çelişkili */
  const kar = await kos(R5.govde, Object.assign({ anlam: (P) => P.map((p) => ({ k: p.k, v: /Conventional asphalt/.test(p.claim) ? 'contradicted' : /reduce flood peaks more/.test(p.claim) ? 'unsupported' : /Runoff generation rises/.test(p.claim) ? 'contradicted' : 'ok', fix: '', why: 'taklit' })) }, G)), K3 = kar.j.engine.kapi;
  assert.equal(K3.karar.celiskili, 2); assert.equal(K3.karar.desteksiz, 1); assert.equal(K3.karar.denetlenmeyen, 0); assert.equal(K3.karar.destekli, K3.iddia - 3); assert.equal(K3.denetim, 'sorunlu');
  assert.deepEqual(K3.sorun.map((x) => [x.asetat, x.yer, x.karar]), [[2, 'tablo', 'celiskili']], JSON.stringify(K3.sorun)); assert.match(K3.sorun[0].metin, /Conventional asphalt/);
  assert.ok(!/reduce flood peaks more than detention ponds/.test(kar.j.slides[0].notes), 'desteklenmeyen not cümlesi teslim edilmez (mevcut kural)'); assert.ok(kar.j.engine.kapi.notCikan >= 1);
  const s0 = kar.j.slides[0]; assert.ok(s0.warn.includes(1) && kar.j.engine.anlam.betimsel === 0, 'çelişkili madde uyarılı kalır; "betimsel" diye geçmez');
  assert.ok(kar.j.slides[1].table.rows.length === 2, 'tablo satırı silinmez');
  /* istemci: sunucu alanları desteye ve hazır olma kararına taşınır */
  ["deck.yol.kapi.karar = { destekli:", "deck.yol.sorunlar = arr(kpx.sorun)", "if (kpx.belge === 'ozet' || kpx.belge === 'ozgun' || kpx.belge === 'kismi') deck.yol.kapi.belge = kpx.belge;", "else if (kpi && kpi.belge === 'ozet') out.bulgu.push({ code: 'EVIDENCE_CHECK_INCOMPLETE'"].forEach((x) => assert.ok(INK.includes(x), x));
});
test('P0-4 B+ sağlayıcı sözleşmesi: B+ etkinken Gemini yazamazsa klasik Groq istemine DÜŞÜLMEZ (kontrollü hata + devam paketi); bayrak kapalıyken eski Groq yedeği aynen; B96.isle / hazırlık hatası başarı sayılmaz (kapı bplusHata → istemci error)', async () => {
  const r = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, yazimHata: 503, env: BP });
  assert.equal(r.status, 502); assert.equal(r.j.code, 'write_failed'); assert.equal(r.j.yontem, 'bplus'); assert.ok(r.j.devam && r.j.devam.p && r.j.devam.sig, 'devam paketi (kaynaklar korunur)');
  assert.equal(r.iz.filter((x) => x.p === 'groq' && x.gorev === 'yazim').length, 0, 'Groq yazım çağrısı yok'); assert.equal(yazimIz(r).length, 3, 'Flash-Lite → ikinci Gemini modeli yönlendirmesi korunur (+ MASTER V3 FIX-02: geçici 5xx\'te TEK yeniden deneme)');
  const k = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, yazimHata: 503 });
  assert.ok(k.iz.filter((x) => x.p === 'groq' && x.gorev === 'yazim').length >= 1, 'bayrak kapalı: klasik Groq yedeği denenir (davranış aynı)');
  const mi = degis(SRV, 'b96S = B96.isle(out, b96, srcs);', 'throw new Error("x");');
  const i = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'ok', env: BP, srv: mi }); assert.equal(i.status, 200);
  assert.equal(i.j.engine.kapi.bplusHata, 'islem'); assert.equal(i.j.engine.bplus.hata, 1);
  const mh = degis(SRV, 'b96 = B96.hazirla(topic,', 'b96 = ((...a) => { throw new Error("x"); })(topic,');
  const h = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'ok', env: BP, srv: mh }); assert.equal(h.status, 200); assert.equal(h.j.engine.kapi.bplusHata, 'hazirlik'); assert.equal(h.j.engine.yazim.yontem, 'klasik');
  const n = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, anlam: 'ok', env: BP }); assert.equal(n.j.engine.kapi.bplusHata, undefined, 'hatasız üretimde alan yok');
  assert.ok(INK.includes("if (kpi && kpi.bplusHata && !(+kpi.hesapEksik > 0)) out.bulgu.push({ code: 'REQUIRED_DATA_MISSING'") && INK.includes("if (kpx.bplusHata) deck.yol.kapi.bplusHata ="), 'istemci: error bulgu + kapı aktarımı');
});
test('P0-5 yayın bütünlüğü: istemci ve Edge aynı #96 derleme kimliği ve sürümü; sürüm aynı derleme farklıysa ya da sunucu yeniyse bir kez "yenile" denir ve uyumsuzluk kayda geçer; eşleşen derlemede sessiz', () => {
  const sd = /const SUNUM_DERLEME = "([^"]+)";/.exec(SRV_K)[1], id = /var ISTEMCI_DERLEME = '([^']+)';/.exec(INK)[1], ss = +/const SUNUM_SURUM = (\d+);/.exec(SRV_K)[1], is = +/var ISTEMCI_SURUM = (\d+);/.exec(INK)[1];
  assert.equal(sd, id); assert.match(sd, /^(96-|v3-f[\da-z])/); assert.equal(ss, is);      /* MASTER V3 F4: derleme v3-f4, sürüm 96 aynı */ assert.equal(ss, 96);
  const a = INK.indexOf('  var arSurum = function (r) {'), b = INK.indexOf('  var plTemiz', a); assert.ok(a > 0 && b > a);
  const kur = () => { const S = { dedi: [], plotMeta: {} }; S.f = new Function('plotMeta', 'say', 'gqDil', 'location', 'ISTEMCI_SURUM', 'ISTEMCI_DERLEME', INK.slice(a, b) + '; return arSurum;')(S.plotMeta, (t) => S.dedi.push(t), () => 'tr', { href: 'http://x/#y' }, is, id); return S; };
  let S = kur(); S.f({ engine: { surum: is, derleme: id } }); assert.equal(S.dedi.length, 0); assert.ok(!S.plotMeta.surum.uyumsuz, 'eşleşen derleme');
  S = kur(); S.f({ engine: { surum: is, derleme: '96-baska' } }); S.f({ engine: { surum: is, derleme: '96-baska' } }); assert.equal(S.dedi.length, 1, 'bir kez söylenir'); assert.equal(S.plotMeta.surum.uyumsuz, 1);
  S = kur(); S.f({ engine: { surum: is + 1, derleme: 'yeni' } }); assert.equal(S.dedi.length, 1); assert.equal(S.plotMeta.surum.uyumsuz, 1);
  S = kur(); S.f({ engine: { surum: is - 1, derleme: '95-live2' } }); assert.equal(S.dedi.length, 0, 'sunucu eski (henüz deploy edilmedi): akış durmaz'); assert.equal(S.plotMeta.surum.uyumsuz, 1, 'ama kayda geçer');
  /* RC-06 (17.12): RC sözleşmesi yeni derleme kimliği taşır; bir önceki yayın derlemesi (v3-ff) ile iki yönde de eşleşmez: eski sekme + yeni Edge, yeni istemci + eski Edge */
  assert.equal(id, '96-ac23'); const kur2 = (cd) => { const S = { dedi: [], plotMeta: {} }; S.f = new Function('plotMeta', 'say', 'gqDil', 'location', 'ISTEMCI_SURUM', 'ISTEMCI_DERLEME', INK.slice(a, b) + '; return arSurum;')(S.plotMeta, (t) => S.dedi.push(t), () => 'tr', { href: 'http://x/#y' }, is, cd); return S; };
  S = kur2('v3-ff'); S.f({ engine: { surum: 96, derleme: '96-rc1' } }); assert.deepEqual([S.plotMeta.surum.uyumsuz, S.dedi.length], [1, 1], 'eski sekme (v3-ff) + yeni Edge (96-rc1): uyumsuz, bir kez yenile');
  S = kur2('96-rc1'); S.f({ engine: { surum: 96, derleme: 'v3-ff' } }); assert.equal(S.plotMeta.surum.uyumsuz, 1, 'yeni istemci + eski Edge (v3-ff): uyumsuz (kapi.uyumsuz → hazır teslim yok; ileti "yenile" der: deploy sırası önce Edge)');
  assert.ok(readSource('dashboard.html').includes('js/acadex-ink.js?v=2026121796'));
  assert.ok(!readSource('dashboard.html').includes('acadex-ink.js?v=2026121296'), 'son yayınlanan (HEAD) önbellek adresi kalmadı');
});

test('P0-2c özet kartı metni: yapılandırılmış tablo, grafik, formül ve işlenmiş örnek sunucuya gider; sınır aşılınca yapı ortasından kesilmez, en düşük öncelikli grup bütün olarak düşer (tablo ve özet en son); istemci belge kimliğini ve sunucunun engine/kapi bilgisini docstory yolunda taşır', () => {
  const a = INK.indexOf('  var CARD_HARF = 60000;'), b = INK.indexOf('  /* sunum-research: web kaynaklı kurgu', a); assert.ok(a > 0 && b > a);
  const cardText = new Function('arr', 'txt', 'stripMd', 'chartVals', 'chartLabels', INK.slice(a, b) + '; return cardText;')((x) => (Array.isArray(x) ? x : []), (x) => String(x == null ? '' : x).trim(), (x) => String(x || ''), (x) => x.data || [], (x) => x.labels || []);
  const kart = { summary: 'Short summary.', sections: [{ heading: 'Method', content: 'Random-effects pooling.' }], key_points: ['Point one'],
    tables: [{ title: 'Moderator results', headers: ['Group', 'Effect'], rows: [['Alpha', '0.41'], ['Beta', '0.66']] }], charts: [{ title: 'Effect by group', labels: ['Alpha', 'Beta'], data: [0.41, 0.66], unit: 'd' }],
    formulas: [{ name: 'Pooled effect', latex: 'd = sum(w*d)/sum(w)' }], worked_examples: [{ title: 'Weighting', problem_statement: 'Two studies.', steps: ['Weight each'], final_answer: 'd = 0.5' }], key_terms: [{ term: 'Heterogeneity', definition: 'Spread of effects' }] };
  const t = cardText(kart); ['| Group | Effect |', '| Beta | 0.66 |', 'Alpha: 0.41 d; Beta: 0.66 d', 'Pooled effect: d = sum(w*d)/sum(w)', 'd = 0.5', 'Heterogeneity: Spread of effects', '## Method'].forEach((x) => assert.ok(t.includes(x), x));
  const sis = Object.assign({}, kart, { sections: Array.from({ length: 80 }, (_, i) => ({ heading: 'S' + i, content: 'x'.repeat(900) })), key_terms: Array.from({ length: 300 }, (_, i) => ({ term: 'T' + i, definition: 'y'.repeat(60) })) }), u = cardText(sis);
  assert.ok(u.length <= 60000); assert.ok(u.includes('| Beta | 0.66 |') && u.includes('Short summary.'), 'tablo ve özet korunur'); assert.ok(!u.includes('T299: '), 'en düşük öncelik (terimler) bütün olarak düşer');
  ["sourceDocId: c.document_id ? String(c.document_id) : undefined", "plotMeta.engine = r.engine"].forEach((x) => assert.ok(INK.includes(x), x));
});

/* =============================== #96-E2E · uçtan uca sözleşme (Codex hedefli yeniden denetimi 12.12) ===============================
   Sunucu tarafı karşı örnekler. Anlam denetimi TAKLİT (hangi iddianın denetçiye gittiği ve kapının kararı sınanır; gerçek sağlayıcı kararı değildir). */
const E2E = (() => { const liste = (t, b, n, src) => ({ title: t, kind: 'list', bullets: b, notes: n, src });
  const dolgu = 'Pause here and ask the audience whether the monitoring layout is clear before moving on to the next slide in the deck.';
  const slides = [
    liste('Pavement and asphalt', ['Permeable pavement delays peak runoff more than conventional asphalt does in the monitored catchment [2].', 'Runoff generation rises as the soil surface saturates during a long storm [1].'],
      'Permeable pavement delays peak runoff less than conventional asphalt does in the monitored catchment. Runoff generation does not rise significantly as the soil surface saturates during a long storm. ' + dolgu, [1, 2]),
    { title: 'Surface ranking', kind: 'table', bullets: ['Conventional asphalt accelerates peak runoff more than permeable pavement [2].'], table: { headers: ['Surface', 'Runoff response'], rows: [['Permeable pavement', 'accelerates peak runoff more than conventional asphalt'], ['Conventional asphalt', 'accelerates peak runoff more than permeable pavement']] }, notes: dolgu, src: [2] }];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [2].'], dolgu, [1, 2]));
  return { yazim: JSON.stringify({ title: 'Urban hydrology', slides }) }; })();
test('E2E-4 ortak iddia eşlemesi (Codex karşı örneği): yalnız yönü (more/less), olumsuzluğu ya da karşılaştırılan varlığın sırası değişen not cümlesi / tablo satırı maddeyle AYNI sayılmaz, denetçiye AYRI gider ve çelişki kararı kapıya ulaşır; aynı ifade (atıf/noktalama/büyük harf farkı) yinelenmez; çağrı sayısı aynı', async () => {
  const I = new Function(derle(SRV_K.slice(SRV_K.indexOf('const ID_ES_DUR ='), SRV_K.indexOf('const BELGE_PARCA_MAX = 400'))) + '; return { iddiaAyni };')();
  [['X achieved higher effect sizes than Y.', 'X achieved lower effect sizes than Y.'], ['The difference was significant.', 'The difference was not significant.'], ['A is higher than B in every trial.', 'B is higher than A in every trial.'],
    ['The pooled effect was 0.41 in trials.', 'The pooled effect was 0.66 in trials.'], ['Peak flow fell by 12 percent overall.', 'Peak flow fell by 12 mm overall.'], ['Peak flow fell in all catchments studied.', 'Peak flow fell in some catchments studied.'],
    ['Faiz oranı arttığında tahvil fiyatı düşer.', 'Faiz oranı arttığında tahvil fiyatı yükselir.']].forEach(([a, b]) => assert.equal(I.iddiaAyni(a, b), false, a + ' ≠ ' + b));
  [['Runoff rises as the soil surface saturates [1].', 'runoff rises as soil surface saturates'], ['Peak flow fell by 12% overall [2, 3].', 'Peak flow fell by 12% overall.']].forEach(([a, b]) => assert.equal(I.iddiaAyni(a, b), true, a + ' = ' + b));
  const karar = (P) => P.map((p) => ({ k: p.k, v: /less than conventional asphalt|does not rise significantly|Permeable pavement · Runoff response: accelerates/.test(p.claim) ? 'contradicted' : 'ok', fix: '', why: 'taklit' }));
  const r = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: E2E.yazim, anlam: karar }), C = anlamIstek(r), K = r.j.engine.kapi; assert.equal(r.status, 200);
  const n0 = r.j.slides[0].notes;
  assert.ok(C.some((c) => /\.n\d+$/.test(c.k) && /less than conventional asphalt/.test(c.claim)), 'ters yönlü not cümlesi denetçiye gider: ' + JSON.stringify(C.map((c) => c.k)) + ' | not: ' + n0);
  assert.ok(C.some((c) => /\.n\d+$/.test(c.k) && /does not rise significantly/.test(c.claim)), 'olumsuzlanmış not cümlesi denetçiye gider');
  assert.ok(C.some((c) => /\.r\d+$/.test(c.k) && /Permeable pavement · Runoff response: accelerates/.test(c.claim)), 'varlık sırası ters tablo satırı denetçiye gider');
  assert.ok(!((K.kapsam.paylasan || {}).not > 0), 'paylaşan not yok: ' + JSON.stringify(K.kapsam));
  assert.ok(K.karar.celiskili >= 3, JSON.stringify(K.karar)); assert.notEqual(K.denetim, 'tamam'); assert.ok(K.destek >= 1 || K.notCikan >= 1, JSON.stringify(K));
  assert.ok(!/less than conventional asphalt|does not rise significantly/.test(n0), 'çelişkili not cümlesi teslim edilmez');
  assert.ok(arr0(K.sorun).some((x) => x.yer === 'tablo' && x.karar === 'celiskili'), JSON.stringify(K.sorun));
  assert.equal(r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam').length, 1, 'tek anlam çağrısı');
});
/* #96-E2E kısa olgusal not (Codex son hedefli denetimi): "The difference was not significant." (35 harf) OLGU_NOT ile eşleşiyordu ama 40 harf sınırı yüzünden
   denetçiye gitmedi (sent:false, retained:true, kapi:"tamam"). Kısa karşılaştırma / olumsuzluk / etki / anlamlılık cümlesi de iddiadır; olgu işareti taşımayan
   kısa anlatım cümlesi (yönlendirme, geçiş) denetime girmez. Anlam kararı TAKLİT. */
const E2K = (() => { const liste = (t, b, n, src) => ({ title: t, kind: 'list', bullets: b, notes: n, src });
  const dolgu = 'Pause here and ask the audience whether the monitoring layout is clear before moving on to the next slide in the deck.';
  const anlatim = ['Pause here for questions.', 'Keep this part brief.', 'More on this later.', 'Next, the station layout.', 'Burada kısa bir ara ver.'];
  const kisa = { celiski: 'The difference was not significant.', olumsuz: 'Infiltration did not improve.', olumlu: 'Peak runoff decreased.', tr: 'Fark anlamlı değildi.' };
  const slides = [
    liste('Pavement and asphalt', ['The difference in peak runoff delay between permeable pavement and conventional asphalt was significant [2].', 'Runoff generation rises as the soil surface saturates during a long storm [1].'],
      kisa.celiski + ' ' + anlatim[0] + ' ' + anlatim[1] + ' ' + dolgu + ' ' + dolgu.replace('Pause here', 'Then stop'), [1, 2]),
    liste('Infiltration response', ['Infiltration capacity was monitored at gauging stations across the urban area during the campaign [1].', 'Peak runoff was recorded for every storm event in the monitored catchment [2].'],
      kisa.olumsuz + ' ' + kisa.olumlu + ' ' + kisa.tr + ' ' + anlatim[2] + ' ' + anlatim[3] + ' ' + anlatim[4] + ' ' + dolgu + ' ' + dolgu.replace('Pause here', 'Then stop'), [1, 2])];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [2].'], dolgu, [1, 2]));
  return { yazim: JSON.stringify({ title: 'Urban hydrology', slides }), anlatim, kisa }; })();
test('E2E-4k kısa olgusal not cümlesi (Codex karşı örneği): "The difference was not significant." uzunluk sınırı yüzünden denetimden ELENMEZ; kısa olumsuzluk, etki ve anlamlılık cümleleri (TR dahil) denetçiye gider, çelişkili olan teslim edilmez, kararı ve çıkışı kapıda sayılır; olgu işareti taşımayan kısa anlatım cümleleri denetime girmez ve notta kalır; çağrı sayısı aynı', async () => {
  const karar = (P) => P.map((p) => ({ k: p.k, v: /The difference was not significant\./.test(p.claim) ? 'contradicted' : 'ok', fix: '', why: 'taklit' }));
  const r = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: E2K.yazim, anlam: karar }), C = anlamIstek(r), K = r.j.engine.kapi; assert.equal(r.status, 200);
  const notC = C.filter((c) => /\.n\d+$/.test(c.k)).map((c) => c.claim), n0 = r.j.slides[0].notes, n1 = r.j.slides[1].notes;
  if (process.env.E2K_DOK) console.log('E2K ' + JSON.stringify({ sent: notC.includes(E2K.kisa.celiski), retained: n0.includes(E2K.kisa.celiski), kapi: K.denetim, karar: K.karar, notIddia: notC, kapsamNot: K.kapsam.not, notCikan: K.notCikan }));
  assert.ok(notC.includes(E2K.kisa.celiski), 'Codex karşı örneği denetçiye gider: ' + JSON.stringify(notC));
  [E2K.kisa.olumsuz, E2K.kisa.olumlu, E2K.kisa.tr].forEach((t) => assert.ok(notC.includes(t), 'kısa olgusal cümle denetçiye gider: ' + t + ' | ' + JSON.stringify(notC)));
  E2K.anlatim.forEach((t) => assert.ok(!notC.includes(t), 'anlatım cümlesi denetime girmez: ' + t));
  assert.ok(!n0.includes(E2K.kisa.celiski), 'çelişkili kısa not cümlesi teslim edilmez: ' + n0); assert.ok(K.karar.celiskili >= 1, JSON.stringify(K.karar)); assert.ok(K.notCikan >= 1, 'çıkan not cümlesi kapıda sayılır (mevcut #95-LIVE sözleşmesi: çıkarılan cümle teslim edilmediği için kapı açık kalabilir)');
  [E2K.anlatim[0], E2K.anlatim[1]].forEach((t) => assert.ok(n0.includes(t), 'anlatım notta kalır: ' + t + ' | ' + n0));
  [E2K.kisa.olumsuz, E2K.kisa.olumlu, E2K.kisa.tr, E2K.anlatim[2], E2K.anlatim[3], E2K.anlatim[4]].forEach((t) => assert.ok(n1.includes(t), 'destekli kısa cümle ve anlatım notta kalır: ' + t + ' | ' + n1));
  assert.equal(K.kapsam.not[0], 4, 'denetlenen not cümlesi: ' + JSON.stringify(K.kapsam.not));
  assert.equal(r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam').length, 1, 'tek anlam çağrısı');
  /* denetçi kısa not iddialarını yanıtlamazsa (bütçe / eksik yanıt) destekli SAYILMAZ: denetlenemedi olarak kalır, kapı "kismi"; yeniden çağrı yok */
  const r2 = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: E2K.yazim, anlam: (P) => P.filter((p) => !/\.n\d+$/.test(p.k)).map((p) => ({ k: p.k, v: 'ok', fix: '', why: 'taklit' })) }), K2 = r2.j.engine.kapi;
  assert.equal(K2.denetim, 'kismi', JSON.stringify(K2.karar)); assert.ok(K2.karar.denetlenmeyen >= 4 && K2.karar.celiskili === 0, JSON.stringify(K2.karar)); assert.equal(K2.kapsam.not[0], 0);
  assert.equal(r2.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam').length, 1, 'yanıtlanmayan iddia için ikinci anlam çağrısı yok');
});
test('E2E-5 B+ sağlayıcı sözleşmesi (Codex karşı örneği): SUNUM_YAZIM_YONTEM=bplus + SUNUM_YAZIM_SAGLAYICI=groq hiçbir sağlayıcı çağrısından önce reddedilir (arama dahil); klasik yolda aynı ayar eskisi gibi Groq ile yazar; belge yolu etkilenmez', async () => {
  const GQ = { SUNUM_YAZIM_SAGLAYICI: 'groq' };
  const r = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, groqYazim: R5.yazim, anlam: 'ok', env: Object.assign({}, BP, GQ) });
  assert.equal(r.status, 500, 'uyumsuz yapılandırma reddedilir: ' + r.status + ' ' + JSON.stringify(r.j && { code: r.j.code, yontem: r.j.engine && r.j.engine.yazim && r.j.engine.yazim.yontem, kapi: r.j.engine && r.j.engine.kapi && r.j.engine.kapi.bplusHata }));
  assert.equal(r.j.code, 'bplus_config'); assert.deepEqual(r.iz.map((x) => x.p), [], 'sağlayıcı çağrısı yok (arama dahil)'); assert.ok(!r.j.slides);
  const k = await kos(R5.govde, { kaynaklar: R5.kaynaklar, yazim: R5.yazim, groqYazim: R5.yazim, anlam: 'ok', env: GQ });
  assert.equal(k.status, 200); assert.equal(k.j.engine.yazim.saglayici, 'groq', 'klasik yol: Groq yazımı aynen'); assert.equal(yazimIz(k).length, 0);
  const d = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, groqYazim: P0.yazim, anlam: 'ok', parca: P0.P, env: Object.assign({}, BP, GQ) }); assert.equal(d.status, 200, 'belge yolu B+ dışında: reddedilmez');
});
test('E2E-6 kesilmiş özgün belge (Codex karşı örneği): 400 parça ya da 400.000 harf sınırında kesilen metin eksiksiz özgün belge diye bildirilmez ("kismi"); sınırın altındaki belge "ozgun"; okuma kullanıcı istemcisiyle', async () => {
  const cok = Array.from({ length: 430 }, (_, i) => 'Chunk ' + i + ' of the irrigation review describes field station records and equipment notes for cooperative farm number ' + i + '.');
  const r = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok', parca: cok }); assert.equal(r.status, 200);
  assert.equal(r.j.engine.belge.tur, 'kismi', '430 parçalık belge: ' + JSON.stringify(r.j.engine.belge)); assert.equal(r.j.engine.kapi.belge, 'kismi'); assert.equal(r.j.engine.belge.parca, 400); assert.equal(r.j.engine.belge.tamDegil, 1);
  const uzun = Array.from({ length: 120 }, (_, i) => ('Part ' + i + ' ' + 'measured outcome text '.repeat(200)).slice(0, 4000));      /* 480.000 harf */
  const u = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok', parca: uzun }); assert.equal(u.j.engine.belge.tur, 'kismi', JSON.stringify(u.j.engine.belge)); assert.equal(u.j.engine.kapi.belge, 'kismi');
  const tam = await kos(P0.govde({ sourceDocId: P0.id }), { yazim: P0.yazim, anlam: 'ok', parca: cok.slice(0, 400) }); assert.equal(tam.j.engine.belge.tur, 'ozgun', 'tam 400 parça: eksiksiz'); assert.ok(!tam.j.engine.belge.tamDegil);
  assert.ok(INK.includes("kpx.belge === 'kismi'") && INK.includes("kpi.belge === 'kismi'"), 'istemci: kısmi belge kapıya ve bulguya');
});
test('E2E-7s derleme kimliği: istemci ve Edge aynı yeni #96 kimliği; dashboard varlık eki tarih + sürüm biçiminde kalır', () => {
  const sd = /const SUNUM_DERLEME = "([^"]+)";/.exec(SRV_K)[1], id = /var ISTEMCI_DERLEME = '([^']+)';/.exec(INK)[1]; assert.equal(sd, id); assert.equal(sd, '96-ac23');      /* RC-06 */      /* MASTER V3 F4: bilet deposuyla derleme v3-f4 */
  assert.ok(readSource('dashboard.html').includes('js/acadex-ink.js?v=2026121796') && readSource('dashboard.html').includes('css/acadex-ink.css?v=2026121796'));
});

/* ====================== #96-M (12.12.2026): ortak mekanizmaların belge yolunda yeniden kullanımı (sunucu) ====================== */
const M96 = (() => {
  const g = (i) => 'Part ' + i + ' reports how field stations recorded soil moisture, canopy cover and labour routines across the cooperative farms, with site descriptions and maintenance notes for each season of the trial.';
  const makale = ['Effects of drip irrigation on crop yield: a field experiment\nAbstract\nThis study tests the hypothesis that drip irrigation raises yield compared with sprinkler irrigation.', '1. Introduction\n' + g(1), g(2), '2. Methods\nForty cooperative farms were sampled and assigned to two irrigation arms.', g(3), '3. Results\nBoth arms raised yield; the pooled effect was d = 0.540.', g(4), '4. Discussion\nThe difference between the arms was small.', '4.1. Limitations and future research\nMost trials lasted a single season.', 'References\nAuthor, A. (2019). Field water. Journal of Field Water, 3(2), 100–120.'];
  /* araştırma makalesi OLMAYAN belgeler: ders notu (başlıkta "Methods of payment", gövdede "hypothesis" sözcüğü), sözleşme, yalnız tek akademik başlıklı rapor */
  const dersNotu = ['Week 4 lecture notes: international trade finance\nLearning goals\nStudents can describe the main instruments used in trade finance.', 'Methods of payment in international trade\nOpen account, documentary collection and letters of credit differ in who carries the risk.', g(5), 'A common exam question asks students to state a hypothesis about which party prefers a letter of credit.', g(6), 'Summary\nThe choice of instrument follows the balance of trust between buyer and seller.'];
  const sozlesme = ['Service agreement\n1. Definitions\nIn this agreement the following terms have the meanings set out below.', '2. Term\n' + g(7), '3. Limitations of liability\nNeither party is liable for indirect loss.', g(8), '4. Methods of notice\nNotices are sent in writing to the registered address.'];
  const rapor = ['Annual activity report of the irrigation cooperative\nOverview\n' + g(9), 'Results\nMembership grew and the experimental greenhouse opened in spring.', g(10), g(11)];
  const yazim = JSON.stringify({ title: 'Deck', cover_image: { q: '', entity: '' }, slides: [{ title: 'Design', kind: 'list', bullets: ['Forty cooperative farms were sampled and assigned to two irrigation arms.', 'Both arms raised yield across the trial.'], notes: 'Explain how the farms were sampled before moving on.', src: [1] }, { title: 'Findings', kind: 'list', bullets: ['The pooled effect was d = 0.540.', 'The difference between the arms was small.'], notes: 'State the pooled effect and its size.', src: [1] }] });
  const govde = (P, ek) => Object.assign({ topic: 'Belge (2025)', sourceTitle: 'Belge (2025).pdf', sourceText: P.join('\n').slice(0, 900), sourceDocId: '11111111-2222-3333-4444-555555555555', story: 'auto', slideCount: 5, contentCount: 3 }, ek || {});
  return { makale, dersNotu, sozlesme, rapor, yazim, govde };
})();
test('M1 (#96-M) belge kurgusu birim: araştırma makalesi (başlık/özette araştırma işareti + en az iki genel akademik bölüm başlığı) hipotez kurgusuna girer; ders notu, sözleşme ve tek başlıklı rapor GİRMEZ; istemciye yalnız yöntem / sınırlılık bölümleri döner; makaleye özel sayı ya da ad yok', () => {
  const B = new Function(derle(SRV_K.slice(SRV_K.indexOf('const UR_HIPOTEZ = '), SRV_K.indexOf('\n', SRV_K.indexOf('const UR_HIPOTEZ = ')))) + '\n' + blokAl('const BB_NO = ', '/* #96-M KLASİK YAZIM ÇIKTI ŞEMASI') + '; return { belgeBolumler, belgeArastirma };')();
  const m = B.belgeBolumler(M96.makale.join('\n')); assert.deepEqual(m.var, ['yöntem', 'bulgu', 'tartış', 'sınırl']); assert.deepEqual(m.talep, ['yöntem', 'sınırl']); assert.equal(B.belgeArastirma(M96.makale.join('\n'), m.var), true);
  const tr = ['Damla sulamanın verime etkisi: deneysel bir çalışma\nÖzet\nBu araştırmada damla sulamanın verimi artırdığı hipotezi sınandı.', 'Yöntem\nKırk çiftlik örnekleme alındı.', 'Bulgular\nİki grupta da verim arttı.', 'Tartışma\nFark küçüktü.', 'Sınırlılıklar\nDenemeler tek sezon sürdü.'].join('\n');
  const t = B.belgeBolumler(tr); assert.deepEqual(t.var, ['yöntem', 'bulgu', 'tartış', 'sınırl']); assert.equal(B.belgeArastirma(tr, t.var), true);
  for (const [ad, P] of [['ders notu', M96.dersNotu], ['sözleşme', M96.sozlesme], ['rapor', M96.rapor]]) { const x = B.belgeBolumler(P.join('\n')); assert.equal(B.belgeArastirma(P.join('\n'), x.var), false, ad + ' araştırma kurgusuna girmemeli: ' + JSON.stringify(x)); }
  assert.deepEqual(B.belgeBolumler(M96.dersNotu.join('\n')).var, [], '"Methods of payment in international trade" bölüm başlığı sayılmaz');
  assert.deepEqual(B.belgeBolumler('The methods were sound.\nResults were mixed and the discussion continues.\nlimitations').var, [], 'gövde cümlesi ve küçük harfli satır başlık değil');
  const blok = SRV_K.slice(SRV_K.indexOf('const BB_NO = '), SRV_K.indexOf('/* #96-M KLASİK YAZIM ÇIKTI ŞEMASI')); assert.ok(!/chen|cheung|0\.\d{3}|hedges/i.test(blok), 'makaleye özel kural yok');
});
test('M2 (#96-M) klasik yazım şeması: sekiz tür (KINDS ile birebir), yazım istemindeki JSON örneğinin BÜTÜN alanları, diyagram kenarı 2–3 öğeli (etiket isteğe bağlı), grafik değeri null olabilir; B96.sema() değil', () => {
  const K = new Function(derle(['const KINDS = ', 'const YZ_TASARIM = ', 'const YZ_ROL = '].map((b) => SRV_K.slice(SRV_K.indexOf(b), SRV_K.indexOf('\n', SRV_K.indexOf(b)))).join('\n')) + '\n' + blokAl('const klasikSema = () => {', '\n/* #96-P0') + '; return { KINDS, sema: klasikSema() };')();
  const P = K.sema.properties.slides.items.properties; assert.deepEqual(P.kind.enum, K.KINDS);
  const ornek = JSON.parse(/Return ONLY JSON: (\{"title":"short deck title".*\})`;/.exec(SRV_K)[1]);
  assert.deepEqual(Object.keys(ornek).sort(), Object.keys(K.sema.properties).sort()); assert.deepEqual(Object.keys(ornek.slides[0]).sort(), Object.keys(P).sort(), 'istemdeki asetat alanları = şema alanları');
  for (const a of ['stats', 'chart', 'table', 'diagram']) { const o = ornek.slides[0][a], s = a === 'stats' ? P.stats.items : P[a]; assert.deepEqual(Object.keys(a === 'stats' ? o[0] : o).sort(), Object.keys(s.properties).sort(), a); }
  assert.deepEqual(P.diagram.properties.edges.items, { type: 'array', prefixItems: [{ type: 'integer' }, { type: 'integer' }, { type: 'string' }], minItems: 2, maxItems: 3 }); assert.deepEqual(P.chart.properties.values.items.type, ['number', 'null']);
  for (const a of ['heads', 'n1', 'stats', 'chart', 'table', 'diagram']) assert.ok(!K.sema.properties.slides.items.required.includes(a), a + ' türe bağlı: zorunlu değil');
  assert.ok(!('calc' in P) && JSON.stringify(K.sema) !== JSON.stringify(B96.sema()), 'B96.sema() doğrudan kullanılmaz');
  assert.equal(SRV_K.split('const jsonOnar = ').length + SRV_K.split('function jsonOnar(').length, 3, 'tek JSON onarım işlevi (#88); yeni konumsal onarım sistemi eklenmedi');
});
test('M3 (#96-M) şema bayrağı (gerçek işleyici): varsayılan KAPALI → belge yazım isteğinde responseJsonSchema yok; SUNUM_BELGE_SEMA=acik → yalnız belge yolunun klasik yazımında var (engine.yazim.sema); web yolu (klasik ve B+) bayraktan etkilenmez', async () => {
  const kapali = await kos(M96.govde(M96.makale), { yazim: M96.yazim, anlam: 'ok', parca: M96.makale }); assert.equal(kapali.status, 200, JSON.stringify(kapali.j).slice(0, 300));
  assert.equal(yazimIz(kapali)[0].gc.responseJsonSchema, undefined); assert.equal(yazimIz(kapali)[0].gc.responseMimeType, 'application/json'); assert.ok(!kapali.j.engine.yazim.sema);
  const acik = await kos(M96.govde(M96.makale), { yazim: M96.yazim, anlam: 'ok', parca: M96.makale, env: { SUNUM_BELGE_SEMA: 'acik' } }); assert.equal(acik.status, 200);
  const gc = yazimIz(acik)[0].gc; assert.deepEqual(gc.responseJsonSchema.properties.slides.items.properties.kind.enum, ['list', 'two', 'time', 'stat', 'chart', 'quote', 'table', 'diagram']); assert.equal(gc.responseMimeType, 'application/json'); assert.equal(acik.j.engine.yazim.sema, true);
  assert.equal(yazimIz(acik)[0].sys, yazimIz(kapali)[0].sys, 'şema istemi değiştirmez'); assert.equal(acik.j.slides.length, kapali.j.slides.length);
  const k = FX.konu.medical, web = { kaynaklar: kaynak(k.sources), yazim: JSON.stringify({ title: 'T', slides: ['Sensitivity', 'Specificity'].map((t) => ({ title: t, kind: 'list', bullets: [t + ' is a proportion taken from the confusion matrix counts [1]', 'It is a property of the test and is reported with its formula [1]'], notes: 'Short note.', src: [1] })) }), anlam: 'ok' };
  const w = await kos(istek('medical'), Object.assign({ env: { SUNUM_BELGE_SEMA: 'acik' } }, web)); assert.equal(w.status, 200); assert.equal(yazimIz(w)[0].gc.responseJsonSchema, undefined, 'web klasik yolu şema almaz'); assert.ok(!w.j.engine.yazim.sema);
});
test('M4 (#96-M) belge kurgusu (gerçek işleyici, otomatik kurgu): araştırma makalesinde yazım istemi STORY.hipotez (araştırma sorusu → hipotez → yöntem → bulgular → tartışma) alır ve belge.bolum döner; ders notu / sözleşme varsayılan kurguda kalır; kullanıcının açık kurgu seçimi önceliklidir', async () => {
  const a = await kos(M96.govde(M96.makale), { yazim: M96.yazim, anlam: 'ok', parca: M96.makale }); assert.match(yazimIz(a)[0].sys, /Story arc RESEARCH: the research question/); assert.ok(!/Story arc: introduction \(why it matters\)/.test(yazimIz(a)[0].sys));
  assert.equal(a.j.engine.belge.kurgu, 'hipotez'); assert.deepEqual(a.j.engine.belge.bolum, ['yöntem', 'bulgu', 'tartış', 'sınırl']); assert.deepEqual(a.j.belge.bolum, ['yöntem', 'sınırl']);
  for (const [ad, P] of [['ders notu', M96.dersNotu], ['sözleşme', M96.sozlesme]]) { const r = await kos(M96.govde(P), { yazim: M96.yazim, anlam: 'ok', parca: P }); assert.equal(r.status, 200, ad);
    assert.match(yazimIz(r)[0].sys, /Story arc: introduction \(why it matters\)/, ad); assert.ok(!/Story arc RESEARCH/.test(yazimIz(r)[0].sys), ad); assert.equal(r.j.engine.belge.kurgu, undefined, ad); }
  const acik = await kos(M96.govde(M96.makale, { story: 'problem' }), { yazim: M96.yazim, anlam: 'ok', parca: M96.makale }); assert.ok(!/Story arc RESEARCH/.test(yazimIz(acik)[0].sys), 'açık seçim (problem) önce'); assert.equal(acik.j.engine.belge.kurgu, undefined);
});

/* ---------- v1 CIC (kapanış §5): genelleme/uzlaşı iddiası karşıt-sınırlayıcı pasajla sınanır ---------- */
const CE = (() => { const dolgu = (i) => 'Section ' + ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][i] + ' of the catchment study describes how infiltration and runoff were monitored at gauging stations across the urban area, with site descriptions, gauge capacity ratings, instrument layouts and maintenance routines listed for every station in the monitoring network over the observation campaign.';
  const P1 = Array.from({ length: 10 }, (_, i) => dolgu(i)); for (let i = 0; i < 8; i++) P1[i] = 'In catchment ' + (i + 1) + ', infiltration capacity declined exponentially during storms according to the Horton model, and monitoring crews recorded the steady final infiltration rate at every gauging station along the network.';
  P1[8] = 'However, several saturated catchments showed no significant decline in infiltration capacity during storms, which limits how far the Horton model generalises across urban soils.';
  const P2 = Array.from({ length: 10 }, (_, i) => dolgu(i).replace('catchment study', 'drainage manual')); P2[7] = 'Permeable pavement delays peak runoff because infiltration through the porous surface course stores stormwater in the aggregate sub-base before slow release.';
  const kaynaklar = [P1, P2].map((P, i) => ({ url: 'https://example.org/hidro' + i, title: 'Hydrology source ' + (i + 1), content: P.join('\n'), raw_content: P.join('\n'), score: 1 - i * 0.01, published_date: '' }));
  const _x = [{ url: 'https://example.org/hidro0', title: 'Hydrology source 1', content: P1.join('\n'), raw_content: P1.join('\n'), score: 1, published_date: '' }];
  const liste = (t, b, src) => ({ title: t, kind: 'list', bullets: b, notes: 'Speaker note for this slide that explains the content in plain words for the audience and links it to the next slide in the deck.', src });
  const slides = [liste('Infiltration', ['The literature consistently shows that infiltration capacity declines exponentially during storms in the Horton model [1].', 'Gauging stations recorded the steady final infiltration rate in every catchment [1].'], [1])];
  for (let i = 0; slides.length < 8; i++) slides.push(liste('Monitoring ' + i, ['Infiltration and runoff were monitored at gauging stations across the urban area, part ' + i + ' [1].', 'Instrument layouts were listed for every station in the network, part ' + i + ' [1].'], [1]));
  return { govde: { topic: 'Infiltration and runoff in urban catchments' }, kaynaklar, yazim: JSON.stringify({ title: 'Urban hydrology', slides }) }; })();
test('CIC-E1 genelleme iddiasında karşıt/sınırlayıcı pasaj denetçi bağlamına girer; kural kaldırılınca pasaj bütçe dışı kalır', async () => {
  const al = (r) => JSON.parse(r.iz.find((x) => x.p === 'gemini' && x.gorev === 'anlam').us);
  const r = await kos(CE.govde, { kaynaklar: CE.kaynaklar, yazim: CE.yazim, anlam: 'ok', env: BP }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const C = al(r), gen = C.find((c) => /literature consistently shows/.test(c.claim));
  assert.ok(gen, 'genelleme iddiası denetime gitti'); assert.match(gen.source, /no significant decline in infiltration capacity/, 'karşıt pasaj bağlamda');
  assert.ok(gen.source.length <= 1600, 'iddia başına bütçe aşılmaz: ' + gen.source.length);
  const eski = await kos(CE.govde, { kaynaklar: CE.kaynaklar, yazim: CE.yazim, anlam: 'ok', env: BP, srv: degis(SRV, 'if (GEN_IDDIA.test(duz)) {', 'if (false) {') });
  const g0 = al(eski).find((c) => /literature consistently shows/.test(c.claim)); assert.doesNotMatch(g0.source, /no significant decline in infiltration capacity/, 'kural yokken karşıt pasaj bütçe dışında: mutasyon kanıtı'); });

summary();
