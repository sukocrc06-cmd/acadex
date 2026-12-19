/* ==========================================================================
   ACADEX — #83 CANLI ÜRETİM GÜVENİLİRLİĞİ (tests/sunum-83-uretim.js)

   NEDEN VAR (04.12.2026, #83):
   A  413 kök nedeni. Canlı günlük (04.12, v81): 6 üretim denemesinde Groq ilk yazımı ~50 ms'de 413 ile reddetti, ikinci istek
      hiç gitmedi ("groq 120b 413" tek satır → too_large). Aynı devam paketi (aynı yük) önce 413, sonra 200 aldı.
      Ölçüm (yerel, o200k): gqTok gerçek tokenizer'dan %16–19 yüksek, ama Groq'un 413'te saydığı ondan da yüksek ve harfle orantılı
      (14.11 tek canlı ölçüm: ≈23,6 bin harf → Requested 8282 = harf/2,85). gpt-oss-120b'de Groq istem önbelleği otomatik ve
      önbellekteki token TPM'e sayılmaz: sınırdaki istek önbellek sıcakken geçer, soğukken 413 alır (aynı yük 413 → 200).
      Sabit istem 15,9 bin harf ≈ 5,8 bin Groq birimi (8000'in %73'ü). Bütçe artık Groq biriminde ve önbelleğe güvenmez.
   Taklit Groq sayacı harf/2,85 (canlı ölçüm); canlı Groq çağrılmaz. Taklit, gerçek üretim başarısını kanıtlamaz.
   Çalıştırma: node tests/sunum-83-uretim.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const B413 = require('./fixtures/benchmark-v1-413.json');

const SRV_KAYNAK = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_KAYNAK);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
/* #88: Groq TPM denetimi max_completion_tokens'ı da sayar (canlı 05.12: 21001 harf → Requested 12295 ≈ 5300 girdi + 7000 çıktı). Taklit 413'ü yine
   GİRDİ sınırına göre verir (LIMIT), iletideki Limit/Requested'a çıktı payını ekler; sunucu gqKucult payı iki yandan düşer. Sunucu 15000 TPM bilir
   (ücretsiz 8000'de çıktıyla yazım sığmaz → hiç gönderilmez, yayin-kapisi F0). */
const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', SUNUM_GROQ_TPM: '15000' };
const GROQ_HARF = 2.85;
const YAZAR = { title: 'x', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Identity security', kind: 'list', bullets: ['Multi-factor authentication reduces account takeover.'], notes: 'n', src: [1] },
  { title: 'Backups', kind: 'list', bullets: ['Backups are kept offline.'], notes: 'n', src: [2] }] };

/* İngilizce kaynak: uzun sözcük, sözcük başına az token → gqTok düşük, harf yüksek (canlı EN destelerin durumu) */
const EN_PAR = 'The library moved its print books, study rooms and search tools to a new online system over three years. Staff said users found books more easily and the team spent less time on paper forms. Costs rose in the first year and fell after that. ';
const enSrcs = (n, harf) => Array.from({ length: n }, (_, i) => ({ id: i + 1, site: ['jisc.ac.uk', 'ala.org', 'oecd.org', 'educause.edu', 'unesco.org', 'arl.org', 'cni.org'][i % 7], url: 'https://' + ['jisc.ac.uk', 'ala.org', 'oecd.org', 'educause.edu', 'unesco.org', 'arl.org', 'cni.org'][i % 7] + '/report' + i, title: 'Digital transformation report ' + (i + 1), date: '2025-01-01', text: (EN_PAR + 'Library ' + (i + 1) + ' measured repository usage. ').repeat(Math.ceil(harf / EN_PAR.length)).slice(0, harf), snippet: EN_PAR }));

const kos = async ({ govde, srcs, arama }, LIMIT, kaynak, yan) => {
  const yaz = [], say = { tavily: 0, plan: 0 }, uyari = [];
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return { ok: true, status: 200, json: async () => ({ results: srcs.map((s) => ({ url: s.url, title: s.title, content: s.snippet, raw_content: s.text, score: 0.8, published_date: s.date })) }) }; }
    if (!/api\.groq\.com/.test(url)) return { ok: false, status: 404, json: async () => null, headers: { get: () => null } };
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.plan++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(arama) } }] }) }; }
    if (!/SOURCES:/.test(us)) return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{}' } }] }) };
    const blok = us.slice(us.indexOf('SOURCES:\n') + 9), tok = Math.ceil((sys.length + us.length) / GROQ_HARF);
    yaz.push({ tok, us, blok, ids: [...blok.matchAll(/^\[(\d+)\] /gm)].map((m) => +m[1]) });
    if (yan && yan[yaz.length - 1]) return yan[yaz.length - 1];
    if (tok > LIMIT) return { ok: false, status: 413, json: async () => ({ error: { message: `Request too large for model \`${g.model}\` in organization \`org_gizli\` service tier \`on_demand\` on tokens per minute (TPM): Limit ${LIMIT + (g.max_completion_tokens || 0)}, Requested ${tok + (g.max_completion_tokens || 0)}, please reduce your message size and try again.`, code: 'rate_limit_exceeded' } }), headers: { get: () => null } };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(YAZAR) } }] }) };
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = () => {}; console.warn = (...a) => uyari.push(a.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(Object.assign({}, govde, { meaningCheck: false, expandNotes: false })) }));
    return { status: x.status, j: await x.json(), yaz, say, uyari }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const F21 = B413['21'];
const EN = (notHarf, srcHarf, n) => ({ govde: Object.assign({}, F21.govde, { topic: 'Digital transformation of a university library', language: 'en', instructions: ('Explain the digital transformation to the library board, with costs, risks and a roadmap. ').repeat(20).slice(0, notHarf) }),
  srcs: enSrcs(n || 7, srcHarf || 9000), arama: Object.assign({}, F21.arama, { queries: ['digital library transformation', 'library repository statistics'], en: 'digital library transformation' }) });
const TR = (notHarf) => ({ govde: Object.assign({}, F21.govde, { instructions: (F21.govde.instructions + ' ').repeat(4).slice(0, notHarf) }), srcs: F21.srcs.filter((s) => !/wikipedia/.test(s.site)), arama: Object.assign({}, F21.arama, { queries: F21.arama.queries.slice(1) }) });
/* eski davranış (v81): bütçe gqTok ile 6800, ikinci isteğin alt sınırı GQ_BLOK_ALT */
const ESKI = () => derle(degis(degis(degis(SRV_KAYNAK,
  'const gqGroq = (s: string): number => Math.max(gqTok(s), Math.ceil(String(s || "").length / GQ_HARF_TOK));', 'const gqGroq = (s: string): number => gqTok(s);'),
  'GQ_TOK_HEDEF = 7400', 'GQ_TOK_HEDEF = 6800'), 'ok2 = yeni.harf >= GQ_IKINCI_ALT', 'ok2 = yeni.harf >= GQ_BLOK_ALT'));

/* =============================== A · 413 =============================== */
test('A1 canlı yeniden üretim: EN kaynak + 600 harflik not, sınır 8000 — eski kodun ilk isteği 8000\'i aşar (413); yeni kod tek yazımda 200', async () => {
  const eski = await kos(EN(600), 8000, ESKI());
  /* eski kod: ilk istek Groq biriminde > 8000 → 413 (canlıdaki ilk hata). Canlıda ikinci istek de gitmedi (Groq oranı taklitten yüksekti);
     taklit tam oranı bilemez, burada yalnız ilk isteğin sınırı aştığı yeniden üretilir */
  assert.ok(eski.yaz[0].tok > 8000, 'eski kod ilk istekte sınırı aşmalı: ' + eski.yaz.map((y) => y.tok).join('→'));
  const r = await kos(EN(600), 8000);
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.yaz.length, 1); assert.ok(r.yaz[0].tok <= 7400, 'Groq birimi ' + r.yaz[0].tok);
  const b = r.j.engine.butce; assert.ok(b.tutulan.length >= 3, 'tutulan ' + b.tutulan);
  assert.deepEqual([...b.tutulan, ...b.elenen.map((x) => x.id)].sort((p, q) => p - q), Array.from({ length: b.kaynak }, (_, i) => i + 1), 'kimlik kaybı yok');
});
test('A2 TR/EN × kısa/uzun not × kısa/uzun kaynak: ilk istek hep ≤ 7400 Groq birimi; not istemde kesilmeden; kaynak başlığı + sitesi blokta', async () => {
  const durum = [];
  for (const [ad, F] of [['TR kısa', TR(80)], ['TR uzun', TR(1000)], ['EN kısa/kısa', EN(80, 2500, 4)], ['EN uzun/uzun', EN(1000, 20000, 7)]]) {
    const r = await kos(F, 8000); durum.push(ad + ' ' + r.status + ' ' + r.yaz.map((y) => y.tok).join('→'));
    assert.equal(r.status, 200, ad + ' ' + JSON.stringify(r.j).slice(0, 160)); assert.equal(r.yaz.length, 1, ad);
    assert.ok(r.yaz[0].tok <= 7400, ad + ' ' + r.yaz[0].tok);
    assert.ok(r.yaz[0].us.includes(F.govde.instructions.trim().slice(-40)), ad + ': kullanıcı notu kesilmiş');
    r.yaz[0].blok.split('\n').filter((l) => /^\[\d+\] /.test(l)).forEach((l) => assert.ok(F.srcs.some((s) => l.includes(s.title.split(' | ')[0]) && l.includes('(' + s.site)), ad + ' künye ' + l.slice(0, 60)));
  }
  if (process.env.RAPOR) console.log('        ' + durum.join('\n        '));
});
test('A3 büyük PDF parçası (24 bin harf, EN): belge yolu da Groq biriminde ≤ 7400, tek yazım', async () => {
  const F = EN(200); F.govde = Object.assign({}, F.govde, { sourceText: enSrcs(1, 60000)[0].text, sourceTitle: 'Annual library report' });
  const r = await kos(F, 8000); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.yaz.length, 1); assert.ok(r.yaz[0].tok <= 7400, '' + r.yaz[0].tok); assert.equal(r.say.tavily, 0);
  const m = await kos(F, 8000, ESKI()); assert.ok(m.yaz[0].tok > 8000 && m.yaz.length === 2, 'eski kod belge yolunda ilk istekte 413 alır: ' + m.yaz.map((y) => y.tok));
});
test('A4 sınır: 413 olursa Groq\'un Limit/Requested sayısıyla aynı birimde küçülür, en çok 2 yazım, aynı yük yinelenmez, araştırma yinelenmez', async () => {
  const L = (await kos(EN(600), 8000)).yaz[0].tok - 100, r = await kos(EN(600), L);      /* ilk istek sınırın hemen üstünde */
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.yaz.length, 2); assert.ok(r.yaz[1].tok <= L && r.yaz[1].blok.length < r.yaz[0].blok.length);
  assert.equal(r.say.tavily, (await kos(EN(600), 8000)).say.tavily, 'Tavily yinelenmez');
  const k = await kos(EN(600), 6300); assert.equal(k.status, 413); assert.equal(k.j.code, 'too_large'); assert.ok(k.yaz.length <= 2); assert.equal(k.j.yazim, k.yaz.length, 'yanıt gerçek yazım sayısını taşır'); assert.ok(k.j.devam && k.j.devam.sig, 'bulunan kaynaklar devam paketinde');
});
test('A5 413 günlüğü yalnız sayı: limit, istenen, tahmin, harf — kurum adı / ileti / gövde yok', async () => {
  const L = (await kos(EN(600), 8000)).yaz[0].tok - 100, r = await kos(EN(600), L); const l = r.uyari.find((x) => /gq413/.test(x)); assert.ok(l, r.uyari.join('|'));
  const o = JSON.parse(l); assert.ok(o.limit > L && o.limit - L <= 7000, 'Groq iletisindeki Limit (girdi + çıktı payı, #88): ' + o.limit); assert.ok(o.istenen > L && o.tahmin > 0 && o.harf > 0); assert.ok(!/org_|organization|Request too large/.test(l));
});
test('A6 devam (tekrar dene): imzalı paketle yalnız yazım; Tavily ve planlayıcı çağrılmaz, kaynaklar aynı', async () => {
  const ilk = await kos(EN(600), 6300); assert.ok(ilk.j.devam);
  const F = EN(600); F.govde = Object.assign({}, F.govde, { devam: ilk.j.devam });
  const r = await kos(F, 8000); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.say.tavily, 0); assert.equal(r.say.plan, 0); assert.equal(r.yaz.length, 1);
});
test('A7 istemci iletisi gerçek yazım sayısını söyler: 0 → "model çağrılmadı", 1 → "ikinci istek gönderilmedi", 2 → "bir kez küçültüp denedi"', () => {
  const ink = readSource('js/acadex-ink.js');
  assert.ok(ink.includes("yazim: +b.yazim >= 0 ? +b.yazim : null"));
  assert.ok(ink.includes("HATA_TR[o.hata === 'boyut' && (o.yazim === 0 || o.yazim === 1) ? 'boyut' + o.yazim : o.hata]"));
  const m = ink.match(/var HATA_TR = (\{[^\n]*\});/); const H = new Function('return ' + m[1])();
  assert.match(H.boyut0, /model çağrılmadı/); assert.match(H.boyut1, /ikinci istek gönderilmedi/); assert.match(H.boyut, /bir kez küçültüp denedi/);
});


/* =============================== C · GRAFİK (sunucu) =============================== */
const sdil = (a, b) => { const i = SRV_KAYNAK.indexOf(a); assert.ok(i >= 0, a.slice(0, 40)); return SRV_KAYNAK.slice(i, SRV_KAYNAK.indexOf(b, i + a.length)); };
const SR = new Function(derle(sdil('const flatChart = ', '\n/* "two": maddeler') ) + ';return { seriesOf, pastaOk, flatChart };')();
test('C1 kategori serisi: aynı birimli, doğrulanmış ≥3 kategori değeri sütun grafiğe döner (zaman: false); zaman serisi çizgi (zaman: true)', () => {
  const k = SR.seriesOf(['İstanbul: %12', 'Ankara: %9', 'İzmir: %7']); assert.deepEqual(k, { labels: ['İstanbul', 'Ankara', 'İzmir'], values: [12, 9, 7], unit: '%', zaman: false });
  assert.equal(SR.seriesOf(['2021: 1.250 MW', '2022: 1.900 MW', '2023: 2.400 MW']).zaman, true);
  assert.equal(SR.seriesOf(['North America: 42 GW', 'Europe: 35 GW', 'Asia: 61 GW']).zaman, false);
});
test('C2 karşı örnek: karışık birim, yorum cümlesi, sayılı kategori adı, iki değer → seri yok (sayı uydurulmaz)', () => {
  assert.equal(SR.seriesOf(['İstanbul: %12', 'Ankara: 9 gün', 'İzmir: %7']), null);
  assert.equal(SR.seriesOf(['Teslim süresi kısaldıkça memnuniyet %10 artar', 'İade oranı %7-9 düzeyinde', 'NPS ortalaması 40']), null);
  assert.equal(SR.seriesOf(['Model 3: 12 GW', 'Model 5: 9 GW', 'Model 7: 7 GW']), null, 'sayı taşıyan kategori adı');
  assert.equal(SR.seriesOf(['İstanbul: %12', 'Ankara: %9']), null);
});
test('C3 pasta yalnız bütünün parçaları: % ve toplam 100 ± 2; bağımsız yüzdeler (%34, %41, %8) sütun kalır', () => {
  assert.equal(SR.pastaOk({ type: 'pie', labels: ['a', 'b', 'c'], values: [50, 30, 20], unit: '%' }), true);
  assert.equal(SR.pastaOk({ type: 'pie', labels: ['a', 'b', 'c'], values: [34, 41, 8], unit: '%' }), false);
  assert.equal(SR.pastaOk({ type: 'pie', labels: ['a', 'b'], values: [600, 400], unit: 'TL' }), false, 'birim % değil');
  assert.equal(SR.pastaOk({ type: 'pie', labels: ['a', 'b', 'c'], values: [50, null, 50], unit: '%' }), false, 'eksik dilim');
  assert.ok(SRV_KAYNAK.includes('if (chart && chart.type === "pie" && !pastaOk(chart)) chart.type = "bar";'));
  assert.ok(SRV_KAYNAK.includes('k = "chart"; chart = { type: zaman ? "line" : "bar", ...sv }'));
});
test('C4 mutasyon: kategori dalı kaldırılırsa (eski: yalnız yıl/çeyrek) C1 kategori serisi listede kalır', () => {
  const m = sdil('const flatChart = ', '\n/* "two": maddeler').replace('if (!rows.every(Boolean)) return null;', 'if (!rows.every((m) => m && (/\\b(?:19|20)\\d{2}\\b/.test(m[1]) || CEY.test(m[1])))) return null;');
  const M = new Function(derle(m) + ';return { seriesOf };')(); assert.equal(M.seriesOf(['İstanbul: %12', 'Ankara: %9', 'İzmir: %7']), null);
});

/* =============================== F · GÖRSEL (sunucu) =============================== */
const GF = new Function(derle(sdil('const GENEL_EKRAN = ', 'const celiski = ')) + ';return { konuDisiEkran };')();
test('F1 tıbbi tarama destesine analitik pano fotoğrafı konmaz; SaaS destesinde aynı fotoğraf uygundur; sıradan konu fotoğrafı etkilenmez', () => {
  assert.equal(GF.konuDisiEkran('graphs of performance analytics on a laptop screen', 'Interpreting Medical Screening Results Positive Predictive Value'), true);
  assert.equal(GF.konuDisiEkran('graphs of performance analytics on a laptop screen', 'Benchmarking SaaS Growth Performance'), false);
  assert.equal(GF.konuDisiEkran('doctor holding a blood sample tube', 'Interpreting Medical Screening Results'), false);
  assert.equal(GF.konuDisiEkran('dashboard on a monitor', 'Kentsel ısı adası ölçümü'), true);
  assert.equal(GF.konuDisiEkran('dashboard on a monitor', 'Yapay zekâ destekli çalışma araçları'), false, 'yapay zekâ konusu dijitaldir');
  assert.ok(SRV_KAYNAK.includes('konuNow = [topic, h.t || ""].join(" ");'), 'konu modelin sorgusundan değil kullanıcının konusundan + başlıktan');
});

/* =============================== D3/D5 · stripMd (istemci) =============================== */
const ink = readSource('js/acadex-ink.js');
const stripMd = (() => { const i = ink.indexOf('  var stripMd = function (t) {'); return new Function(ink.slice(i, ink.indexOf('\n', i)) + ';return stripMd;')(); })();
test('D3/D5 kıyas işareti ve koşullu olasılık çizgisi korunur; Markdown işareti temizlenir (canlı SaaS / tıbbi tarama)', () => {
  assert.equal(stripMd('Healthy: NRR > 100%, payback ≤ 12 months'), 'Healthy: NRR > 100%, payback ≤ 12 months');
  assert.equal(stripMd('Unhealthy: Payback > 12 months [2]'), 'Unhealthy: Payback > 12 months');
  assert.equal(stripMd('Sensitivity = P(T+ | D+)'), 'Sensitivity = P(T+ | D+)');
  assert.equal(stripMd('Yüksek iade (>10%)'), 'Yüksek iade (>10%)');
  assert.equal(stripMd('## **Kalın** ve *eğik*'), 'Kalın ve eğik');
  assert.equal(stripMd('> alıntı'), 'alıntı'); assert.equal(stripMd('`kod`'), 'kod');
  const eski = new Function(ink.slice(ink.indexOf('  var stripMd = function (t) {'), ink.indexOf('\n', ink.indexOf('  var stripMd = function (t) {'))).replace(/\.replace\(\/\^\\s\*#\{1,6\}[\s\S]*?join\(' · '\); \}\)/, ".replace(/[#*_`>|]/g, '')") + ';return stripMd;')();
  assert.equal(eski('Healthy: NRR > 100%'), 'Healthy: NRR 100%', 'mutasyon (eski süzgeç) canlı hatayı yeniden üretir');
});

/* =============================== D · KAYNAK BAĞLAMI (istemci QA) =============================== */
const cutI = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); return ink.slice(i, ink.indexOf(b, i + a.length)); };
const ICERIK = Function('return ' + cutI('  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const BG = cutI('  /* ===================== #83 (D) KAYNAK BAĞLAMI', '  /* #83 son */');
const bgYap = (blk) => new Function('arr', 'ICERIK', 'kyKayit', cutI('  var bvM = function', '\n') + cutI('  var bvEtiket = function', '\n') + cutI('  var bvSatirlar = function (s) {', '  var BV_KOD = ') + blk + ';return bgBulgu;')(
  (x) => (Array.isArray(x) ? x : []), ICERIK, (d) => { const r = {}; (d.kaynaklar || []).forEach((k) => { r[k.sid] = k; }); return r; });
const BGF = bgYap(BG);
let eid = 0;
const asetat = (bas, satir, ek = {}) => Object.assign({ id: 'a' + (++eid), lay: 'list', notes: ek.not || '', src: ek.src || [], els: [{ id: 'h' + eid, type: 'h', text: bas }].concat(ek.sutun ? ek.sutun.map(([h, L], j) => [{ id: 'sh' + eid + j, type: 't', text: h }, { id: 'su' + eid + j, type: 'ul', text: L.join('\n') }]).flat() : [{ id: 'u' + eid, type: 'ul', text: satir.join('\n') }]) });
const dst = (lang, S, kaynaklar) => ({ lang, kaynaklar: kaynaklar || [], slides: [{ id: 'k', lay: 'cover', els: [] }].concat(S) });
const bg = (d, F = BGF) => { const b = []; const p = F(d, b); return { p, k: b.map((z) => z.code + '@' + z.slide), b }; };
test('D1 lojistik (canlı): beklenti ↔ şirket oranı "uyum" diye; %7-9 sorunlu paket iade oranı diye; NPS yüzde memnuniyet diye → bulgu', () => {
  const r = bg(dst('tr', [
    asetat('Teslimat Süresi Beklentileri ve Şirket Gerçekleşmeleri (%)', ['Müşteri beklentisi %61, şirket performansı %23; büyük bir uyumsuzluk var.', 'Şirketin %73 oranındaki 2-3 gün garantisi, müşterilerin %33 beklentisiyle uyumlu.']),
    asetat('2025’te Teslimat Sorunları', ['%7-9 — Hasar, kayıp veya yanlış ürün nedeniyle sorun yaşayan paket']),
    asetat('Ana Çıkarımlar', ['Zamanında teslimat oranı %86’ya ulaşınca iade oranı %7-9 seviyesinde sabitlenir.', 'Müşteri memnuniyeti %66 (NPS ortalaması).'])]));
  assert.ok(r.k.includes('CLAIM_SCOPE_TOO_BROAD@2'), r.k); assert.ok(r.k.includes('METRIC_SOURCE_MISMATCH@4'), r.k); assert.ok(!r.k.some((k) => k.endsWith('@3')), 'sorunlu paket asetatının kendisi doğru: ' + r.k);
  const t = bg(dst('tr', [asetat('Tanımlar', ['Teslim süresi: siparişten teslimata geçen gün sayısı.', 'İade oranı: geri dönen paketlerin toplam gönderime oranı (%4).', 'NPS: tavsiye edenler ile kötüleyenler arasındaki fark, −100…+100 puan.'])]));
  assert.deepEqual(t.k, [], 'karşı örnek: doğru tanımlar bulgu vermez');
});
test('D2 yapay zekâ ve öğrenme (canlı): örneklem büyüklüğü davranış/etki sayısı gibi; İK / iç denetim kaynağı öğrenci kanıtı gibi → bulgu', () => {
  const r = bg(dst('tr', [
    asetat('Zaman Tasarrufu ve Performans: Sayısal Gösterge', ['ABD’de 1,000 öğrenci, AI’ı hızlı cevaplar için tercih ettiğini belirtti (AI is changing how students learn).', 'Sakarya Üniversitesi’nde 407 öğrenci AI araçlarını kullandıklarını bildirdi.']),
    asetat('Etik Riskler', ['Veri gizliliği: AI araçları öğrenci verilerini toplarken kişisel bilgiler risk altında (İNSAN KAYNAKLARI GÖZÜNDEN YAPAY ZEKÂ KAVRAMI).'])]));
  assert.ok(r.k.includes('CLAIM_SCOPE_TOO_BROAD@2'), r.k); assert.ok(r.k.includes('METRIC_SOURCE_MISMATCH@3'), r.k);
  const t = bg(dst('tr', [asetat('Örneklem', ['1.000 öğrencinin %62’si AI araçlarını haftada en az bir kez kullandığını bildirdi.', 'Katılımcıların çoğu hızlı cevap için kullandığını belirtti.'])]));
  assert.deepEqual(t.k, [], 'karşı örnek: oranla ya da "çoğu" ile yazılmış örneklem doğru: ' + t.k);
  const k = bg(dst('tr', [Object.assign(asetat('Öğrenciler ve yapay zekâ', ['Öğrenciler araçları her gün kullanıyor.']), { src: ['s1'] })], [{ sid: 's1', title: 'Dijitalleşme ve İç Denetimde Yapay Zekâ' }]));
  assert.ok(k.k.includes('METRIC_SOURCE_MISMATCH@2'), 'asetatın bütün kaynakları başka nüfus: ' + k.k);
});
test('D3 SaaS (canlı): yüksek LTV ⇒ yüksek NRR → bulgu; LTV/NRR ayrı metrik diyen cümle sessiz', () => {
  assert.ok(bg(dst('en', [asetat('Lifetime Value (LTV) and Ratio', ['High LTV supports longer payback periods and higher NRR.'])])).k.includes('CLAIM_SCOPE_TOO_BROAD@2'));
  assert.deepEqual(bg(dst('en', [asetat('Metrics', ['LTV and NRR are separate metrics; a high LTV does not mean a high NRR.'])])).k, []);
});
test('D4 kentsel ısı adası (canlı): sabit yer istasyonu "uzaktan algılama" sütununda → bulgu; yerinde ölçüm sütununda sessiz', () => {
  const r = bg(dst('en', [asetat('Measurement Approaches: Indirect vs Direct', [], { sutun: [['Indirect (Remote Sensing)', ['Satellite thermal imagery creates surface temperature maps.', 'Ground stations record hourly air temperature at fixed points.']], ['Direct (In-situ)', ['Mobile traverses measure temperature gradients along streets.', 'Fixed stations provide continuous time series.']]] })]));
  assert.deepEqual(r.k, ['METRIC_SOURCE_MISMATCH@2']); assert.equal(r.b[0].el, 'su' + eid + '0', 'yalnız uzaktan algılama sütunu');
});
test('D5 tıbbi tarama (canlı): P(T+D+) çizgisiz ya da duyarlılık = P(D+|T+) → METRIC_MISLABELED (error); doğru tanım ve "yanlış pozitif azınlık" genellemesi', () => {
  const r = bg(dst('en', [asetat('Core Concepts', ['Sensitivity: probability a diseased person tests positive (Pr{T+D+}).']), asetat('Definitions', ['Sensitivity = P(D+ | T+)']),
    asetat('Screening Outcomes: Low vs. High Prevalence', ['High Prevalence: False positives become a minority, PPV rises.'])]));
  assert.deepEqual(r.k, ['METRIC_MISLABELED@2', 'METRIC_MISLABELED@3', 'CLAIM_SCOPE_TOO_BROAD@4']); assert.equal(r.p, 2, 'iki error (P0)');
  assert.deepEqual(bg(dst('en', [asetat('Core Concepts', ['Sensitivity = P(T+ | D+)', 'Specificity = P(T− | D−)', 'PPV = P(D+ | T+) = 90 / 1,080 ≈ 8.33%'])])).k, [], 'doğru tanımlar ve PPV sessiz');
});
test('D6 not: kopyalanmış konuşmacı notu → NOTES_REPEATED_BLOCK; farklı notlar sessiz; notlar da denetlenir', () => {
  const N = 'This slide explains how prevalence changes the positive predictive value of a screening test and why rare diseases produce many false positives in practice.';
  const r = bg(dst('en', [asetat('A', ['One point.'], { not: N }), asetat('B', ['Other point.'], { not: N }), asetat('C', ['Third.'], { not: 'High LTV supports higher NRR in our view.' })]));
  assert.ok(r.k.includes('NOTES_REPEATED_BLOCK@3'), r.k); assert.ok(r.k.includes('CLAIM_SCOPE_TOO_BROAD@4'), 'not satırı da denetlenir: ' + r.k);
});
test('D7 mutasyon: kurallar kapatılırsa (örneklem, koşullu olasılık, iade) canlı vakalar sessizleşir', () => {
  const M = bgYap(BG.replace("if (om && bgSay(om[1]) >= 30", "if (false && om").replace('if (BG_OLASI.test(t)) {', 'if (false) {').replace("if (v.some(function (x) { return sorunDeger.indexOf(x) >= 0; }))", 'if (false)'));
  const d = dst('tr', [asetat('Sayısal', ['ABD’de 1,000 öğrenci, AI’ı hızlı cevaplar için tercih ettiğini belirtti.', 'Sensitivity: (Pr{T+D+}).']), asetat('Sorun', ['%7-9 — hasarlı paket']), asetat('Sonuç', ['İade oranı %7-9 seviyesinde.'])]);
  assert.ok(bg(d).k.length >= 3); assert.deepEqual(bg(d, M).k, []);
  assert.ok(ink.includes("p0 += ykV && typeof bgBulgu === 'function' ? bgBulgu(d, out.bulgu) : 0;"), 'qaIcerik kancası');
});

/* =============================== E · SAYFA SAYISI =============================== */
test('E1 sunucu sayım künyesi: model sayısı, doğrulamada boşalan ve komşuya taşınan ayrı sayılır; istemci eksik iletisi nedenini söyler (dolgu yok)', async () => {
  const yaz = { title: 'x', cover_image: { q: '', entity: '' }, slides: [
    { title: 'A', kind: 'list', bullets: ['Birinci madde açıklayıcı bir cümledir.', 'İkinci madde de açıklayıcıdır.', 'Üçüncü madde.'], notes: 'n', src: [1] },
    { title: 'B', kind: 'list', bullets: ['Tek madde komşuya taşınır.'], notes: 'n', src: [1] },
    { title: 'D', kind: 'list', bullets: ['Dördüncü asetatın birinci maddesi.', 'Dördüncü asetatın ikinci maddesi.'], notes: 'n', src: [1] },
    { title: 'C', kind: 'table', table: { headers: ['x'], rows: [] }, bullets: [], notes: 'n', src: [1] }] };
  const r = await kos(TR(80), 8000, null, [{ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(yaz) } }] }), headers: { get: () => null } }]);
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); const sy = r.j.engine.sayi;
  const iz = JSON.stringify(sy) + JSON.stringify(r.j.slides.map((x) => [x.title, x.kind, (x.bullets || []).length]));
  assert.equal(sy.model, 4, iz); assert.equal(sy.bos, 1, iz); assert.equal(sy.birlesen, 1, iz); assert.equal(sy.uretilen, 2, iz);
  /* #95-R1 §6: düşen plan maddeleri adıyla künyede (yalnız kimlik/başlık/amaç/neden; içerik yok) */
  assert.deepEqual(sy.dusen.map((o) => [o.baslik, o.neden, /^p\d+$/.test(o.id)]), [['C', 'bos', true], ['B', 'birlesen', true]], iz); assert.ok(sy.dusen.every((o) => Object.keys(o).every((k) => ['id', 'baslik', 'amac', 'neden', 'hedef'].includes(k))));
  const SN = new Function(cutI('  var sayiNeden = function (es) {', '  var icerikKapasite') + ';return sayiNeden;')();
  assert.equal(SN({ istenen: 8, uretilen: 7, model: 7, bos: 0, birlesen: 0 }), '; yazım modeli 8 yerine 7 içerik asetatı yazdı');
  assert.equal(SN({ istenen: 8, uretilen: 6, model: 8, bos: 1, birlesen: 1 }), '; 1 asetat kaynakla doğrulanınca boş kaldı, 1 tek maddelik asetat komşusuna taşındı');
  assert.equal(SN(null), '');
  assert.ok(ink.includes("' eksik; boş asetatla doldurulmadı' + sayiNeden(en0 && en0.sayi) + ')'"));
});

/* =============================== B · DÜZEN SEÇİMİ (gerçek Chrome) =============================== */
/* Node düzeneği (sunum-duzen-zekasi ile aynı dilimler): gerçek vSec/DZ/VARY, ölçüm yok (O 0) */
const DZN = (() => {
  const ILK = "var deck = { lang: 'tr' };" + ink.match(/  var ilkBuyuk = function[^\n]+/)[0] + '\n';
  let id = 0; const E = (type, x, y, w, h, o) => Object.assign({ id: ++id, type, x, y, w, h, text: '', size: 24 }, o);
  const head = (t) => [E('h', 70, 46, 820, 74, { text: t, size: 42 }), E('mark', 70, 118, 190, 16, {})], A = (x) => (Array.isArray(x) ? x : []);
  const statsOf = (bb) => (bb || []).map((x) => { const m = String(x).split(' — '); return m.length > 1 ? { value: m[0], label: m[1] } : null; }).filter(Boolean);
  const { VARY, VSIRA, LAILE } = new Function('E', 'head', 'statsOf', 'NAVY', 'BLUE', 'SOFT', 'statBoy', 'arr', 'txt', ILK + cutI("var TINT = ['#DCE6FF'", '/* ---------- özetten taşınan zenginlik') + ';return { VARY, VSIRA, LAILE };')(E, head, statsOf, '#0D1838', '#2F6BFF', '#6A7593', (ss, o) => o[3], A, (x) => String(x == null ? '' : x).trim());
  const LAY = {}; ['list', 'time', 'stat', 'two', 'quote', 'chart', 'table', 'cover', 'end', 'refs'].forEach((k) => { LAY[k] = { f: (t, bb) => head(t).concat([E('ul', 90, 160, 780, 340, { text: A(bb).join('\n') })]) }; });
  const RET = ";var bas=function(s,kind){kind=vTur(kind);var cx={heads:s.heads,split:s.split,data:s.data};cx.v=s.vz&&kind==='list'?s.vz:vSec(s,kind);cx.zorla=!!s.vz;cx.aile=vSay.aile||'';cx.tek=vSay.tek;cx.yedek=s.vz&&kind==='list'?null:vSay.yedek;vSay.yedek=null;var sl=newSlide(kind,String(s.t).trim(),s.b,cx);DZ.duzelt(kind,sl.v||0,!!(s.vz&&kind==='list'));if(kind==='list')vSay.aile=LAILE[sl.v||0]||'';return{kind:kind,v:sl.v||0,tani:vSay.tani};};return{bas:bas,DZ:DZ};";
  return (src) => { const c = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i + a.length)); };
    return new Function('VSIRA', 'VARY', 'LAILE', 'arr', 'LAY', 'uid', c('var vSay = {}, vSec', "if (mode === 'append') push(); else pushUretim(); var made = strips.map")      /* çapa güncellendi (18.12 P0-01 üretim adımı: push() → pushUretim()); dilim aynı yerde biter */ + c('  var newSlide = function (kind, t, b, c) {', '  /* ---------- rendering ---------- */') + RET)(VSIRA, VARY, LAILE, A, LAY, () => ++id); };
})();
const SIRA = 'sc.sort(function (x, y) { return y.U - x.U || y.O - x.O || y.P - x.P || y.R - x.R || y.ng - x.ng || y.ny - x.ny || y.nl - x.nl || y.nv - x.nv || y.ng2 - x.ng2 || y.bal - x.bal || y.W - x.W || y.h - x.h; });';
const KIRSIZ = (src) => { assert.equal(src.split(SIRA).length, 2, 'sıralama satırı değişti'); return src.replace(SIRA, 'sc.sort(function (x, y) { return y.U - x.U || y.O - x.O || y.P - x.P || y.R - x.R || y.h - x.h; });'); };
const BEKCISIZ = (src) => src.replace('if (sc.length && son2.length === 2 && son2[0] === son2[1]', 'if (false && sc.length && son2.length === 2 && son2[0] === son2[1]');
const RISK = [['Riskler', ['Veri gizliliği ihlali', 'Algoritmik önyargı', 'Aşırı bağımlılık']], ['Tedarik riskleri', ['Tek tedarikçiye bağımlılık', 'Kur dalgalanması', 'Gecikmeli teslim']], ['Hukuki riskler', ['Sözleşme cezası', 'Lisans ihlali', 'Veri koruma cezası']], ['İtibar riskleri', ['Hizmet kesintisi', 'Yanlış bilgi', 'Geç yanıt']]];
const dzSeri = (src, B) => { const run = DZN(src), G = (r) => { const g = run.DZ.gorunum(r.kind, r.v); return run.DZ.tablolar.GRUP_G[g] || g; };
  return B.map((x) => run.bas({ k: 'list', t: x[0], b: x[1], son: false }, 'list')).map((r) => ({ v: r.v, g: G(r), uclu: !!(r.tani && r.tani.neden === 'uclu-onlendi') })); };
const ucluVar = (S) => S.some((x, i) => i >= 2 && x.g === S[i - 1].g && x.g === S[i - 2].g);
test('B1 üçlü tekrar bekçisi: kart-satır/kart-bento/kart-kolon TEK görsel grup; eşitlik kırıcıları olmasa bile üçüncü kart asetatı başka gruptan uygun adaya (U ≥ 0,75, taşmasız, okunur, yazı küçülmez) geçer; mutasyon (bekçisiz) üçlüyü geri getirir', () => {
  assert.ok(ink.includes("var GRUP_G = { 'kart-kolon': 'kart', 'kart-satir': 'kart', 'kart-izgara': 'kart', 'kart-bento': 'kart' };"));
  assert.ok(ink.includes('x.U >= 0.75 && x.U >= sc[0].U - 0.25 && x.O === 0 && x.R === 1 && x.P >= sc[0].P'));
  const m = dzSeri(BEKCISIZ(KIRSIZ(ink)), RISK), a = dzSeri(KIRSIZ(ink), RISK);
  assert.ok(ucluVar(m), 'mutasyon üçlü üretmeli: ' + m.map((x) => x.v + '=' + x.g).join(' '));
  assert.ok(!ucluVar(a), 'bekçi üçlüyü önlemeli: ' + a.map((x) => x.v + '=' + x.g).join(' ')); assert.equal(a[2].uclu, true, 'tanı nedeni uclu-onlendi');
  assert.ok(new Set(m.slice(0, 3).map((x) => x.v)).size >= 2, 'mutasyondaki üçlü farklı adlı kart çeşitlerinden oluşur (bento = kart)');
});
test('B1b gerçek sıralamada (kırıcılarla) 6 canlı-benzeri süreç/risk destesi bekçiyle ve bekçisiz AYNI basılır (bekçi yalnız güvenlik ağı; deterministik); elle seçilen çeşit seçiciye gitmez', () => {
  const ADIM = [['Veri toplama adımları', ['Adım 1: Kaynakları belirle', 'Adım 2: Örneklemi seç', 'Adım 3: Anketi uygula']], ['Analysis steps', ['Step 1: Clean the data', 'Step 2: Fit the model', 'Step 3: Test the result']], ['Raporlama adımları', ['Adım 1: Taslağı yaz', 'Adım 2: Geri bildirim al', 'Adım 3: Yayımla']], ['Follow-up steps', ['Step 1: Measure impact', 'Step 2: Record lessons', 'Step 3: Update the plan']]];
  [RISK, ADIM].forEach((B) => { const a = dzSeri(ink, B), m = dzSeri(BEKCISIZ(ink), B), b = dzSeri(ink, B);
    assert.deepEqual(a.map((x) => x.v), m.map((x) => x.v)); assert.deepEqual(a, b, 'aynı girdi aynı sonuç'); assert.ok(!ucluVar(a), a.map((x) => x.g).join(' ')); });
  assert.ok(ink.includes("cx.v = s.vz && kind === 'list' ? s.vz : vSec(s, kind, kind === 'list' && !tmSirali(arr(s.b)));"), 'elle seçim seçiciye gitmez');
});
const { CHROME, duzenek } = require('./_capraz-duzenek.js');
if (!CHROME) console.log('  ATLANDI  B2–B3 (gerçek Chrome): Chrome yok. Bu testler GEÇTİ sayılmadı.');
else {
  const SON = '  if (me()) boot();\n\n  })();';
  const KANCA = "  window.__X = { bas: function (S, lang) { strips = S.map(function (x) { return Object.assign({ id: uid() }, x); }); plotMeta = { lang: lang }; printDeck('replace'); " +
    "return deck.slides.map(function (s) { var t = 0; s.els.forEach(function (e) { if ((e.type === 'ul' || e.type === 't') && e.text && !e.muted && overflows(e, s)) t++; }); return { lay: s.lay, v: s.v || 0, tasma: t, metin: s.els.filter(function (e) { return e.type === 'ul' || e.type === 't' || e.type === 'h'; }).map(function (e) { return e.text; }).join('\\n') }; }); } };\n";
  const kos2 = (src, decks, lang) => { const Z = duzenek({ ink: src.replace(SON, KANCA + SON) });
    return Z.kos('dz83.html', 'dz83' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); R.o = []; for (const D of ${JSON.stringify(decks)}) R.o.push(window.__X.bas(D, ${JSON.stringify(lang)})); await bekle(300);`), ['--virtual-time-budget=60000']).finally(() => Z.temizle()); };
  const GRUP = { 'list:1': 'kart', 'list:12': 'kart', 'list:5': 'kart', 'list:4': 'kart', 'list:11': 'kart', 'list:3': 'tek-kutu', 'list:6': 'tek-kutu', 'list:0': 'metin', 'list:2': 'metin', 'list:9': 'bolunmus', 'list:7': 'metin-kolon', 'list:8': 'metin-kolon', 'list:10': 'yapisal' };
  const W = { tr: ['müşteri', 'hizmet', 'kalite', 'süre', 'ekip', 'sistem', 'veri', 'plan', 'bütçe', 'hedef', 'ölçüm', 'rapor', 'kanal', 'ürün', 'destek', 'eğitim'], en: ['customer', 'service', 'quality', 'time', 'team', 'system', 'data', 'plan', 'budget', 'target', 'metric', 'report', 'channel', 'product', 'support', 'training'] };
  const uret = (lang, n, seed) => { let x = seed; const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; const c = (k) => Array.from({ length: k }, () => W[lang][Math.floor(r() * 16)]).join(' ');
    return Array.from({ length: n }, (_, d) => [{ k: 'cover', t: 'D' + d, b: [] }].concat(Array.from({ length: 5 }, () => ({ k: 'list', t: c(3), b: Array.from({ length: 3 + Math.floor(r() * 3) }, () => c(5 + Math.floor(r() * 9))) })), [{ k: 'end', t: lang === 'en' ? 'Thank you' : 'Teşekkürler', b: [] }])); };
  test('B2 TR 6 + EN 6 liste ağırlıklı deste (gerçek ölçüm): içerik asetatlarında üç ardışık aynı görsel grup yok, taşma yok, başlık/madde kaybı yok; aynı girdi aynı sonuç', async () => {
    for (const lang of ['tr', 'en']) {
      const D = uret(lang, 6, lang === 'tr' ? 11 : 29), a = await kos2(ink, D, lang), b = await kos2(ink, D, lang);
      assert.ok(Array.isArray(a.o), JSON.stringify(a).slice(0, 200)); assert.deepEqual(a.o.map((x) => x.map((y) => y.lay + ':' + y.v)), b.o.map((x) => x.map((y) => y.lay + ':' + y.v)), 'deterministik');
      a.o.forEach((sl, i) => { const g = sl.filter((y) => y.lay === 'list').map((y) => GRUP[y.lay + ':' + y.v] || y.lay + ':' + y.v);
        g.forEach((x, j) => { if (j >= 2 && x !== 'yapisal') assert.ok(!(x === g[j - 1] && x === g[j - 2]), lang + ' deste ' + i + ': ' + g.join(' ')); });
        assert.equal(sl.reduce((t, y) => t + y.tasma, 0), 0, lang + ' deste ' + i + ' taşma');
        D[i].filter((s) => s.k === 'list').forEach((s) => { const m = sl.map((y) => y.metin).join('\n'); s.b.forEach((bb) => assert.ok(m.toLocaleLowerCase(lang).includes(bb.slice(1, 25).toLocaleLowerCase(lang)), 'madde kaybı: ' + bb)); }); });
    }
  });
  test('B3 elle seçilen çeşit (vz) bekçiden geçmez: üç asetat elle aynı kart çeşidine kilitlenirse aynen basılır', async () => {
    const D = [[{ k: 'cover', t: 'Kilit', b: [] }].concat([1, 2, 3].map((i) => ({ k: 'list', vz: 1, t: 'Kart başlığı ' + i, b: ['Kısa madde bir', 'Kısa madde iki', 'Kısa madde üç'] })), [{ k: 'end', t: 'Son', b: [] }])];
    const r = await kos2(ink, D, 'tr'); assert.deepEqual(r.o[0].filter((y) => y.lay === 'list').map((y) => y.v), [1, 1, 1]);
  });
}

module.exports = { kos, EN, TR };
if (require.main === module) summary();
