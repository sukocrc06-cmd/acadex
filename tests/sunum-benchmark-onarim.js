/* ==========================================================================
   ACADEX — BENCHMARK V1 ONARIMI: BÜTÇE · KÖKEN · HESAP · PAYDA · TARİH · BÖLÜM (tests/sunum-benchmark-onarim.js)

   NEDEN VAR (30.11.2026, #73 Phase 17A):
     V1 benchmark (29.11, 25 deste) kök nedenleri:
       - 05/21/25: Groq 413 → 413. Harf bütçesi Türkçe token yoğunluğunu görmüyordu, istem 15,6 bin harfe büyümüştü, 413'te yalnız
         blok küçülüyordu, kaynak metninde Markdown/adres çöpü vardı, kaynaklar öncelik olmadan eşit pay alıyordu, elenen hiç söylenmiyordu
       - 11/16: talimattaki düz yazı sayıları ve dönem sütunu olmayan varlık tablosu bvKur'a girmiyordu → kullanıcı verisi [n]'e bağlandı,
         16'da "1.450 adet (40.000 × %2,9)" (= 1.160) ve "Mağaza C %21,5 daha yüksek" (tablodan %20,8) geçti
       - 18: kaynakta "araç başına 9,36 kW", destede paydasız; 22: atıf künyesindeki "(Trout, 2005, s.27)" eserin yılı diye "(2005)"
       - 14: "tedavi önerisi verme" öneri bölümü isteği sayıldı; 03/22 kurgusal muafiyet seri ister; 18 "vs" karşılaştırma sayılmadı
       - 03: ayrılan kaynakça basılmayınca sayım şeridi eşleşmedi → yol.tam 0 → SLIDE_COUNT_UNDER sustu
     Bölümler (§8):
       1  bütçe / 413 (gerçek sunum-research Deno.serve; Groq/Tavily TAKLİT, fixture benchmark-v1-413)
       2  atıf yakınlığı      3  köken (kullanıcı · türetilmiş · dış · sentetik)      4  % / gelir hesapları
       5  payda / birim       6  tarih / kaynak      7  bölüm ve sayfa sayısı + yayın kapısı
       M  mutasyonlar: bütçe, elenen süzgeci, köken, yakınlık, hesap, payda, bölüm koruması, sayım düzeltmesi
     Fixture tests/fixtures/benchmark-v1-qa.json: benchmark paketindeki ek/deste.json + Acadia notu (kimlikler maskeli; orijinal paket
     değiştirilmedi). Taklit Groq sayacı canlı Groq değildir: harf/3,15 ≈ o200k × 1,24 (bu üç istekte ölçüldü). Canlı Groq çağrılmaz.

   Çalıştırma:  node tests/sunum-benchmark-onarim.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const srv = read('supabase/functions/sunum-research/index.ts');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const BM = JSON.parse(read('tests/fixtures/benchmark-v1-qa.json'));
const B413 = JSON.parse(read('tests/fixtures/benchmark-v1-413.json'));

/* ---------- istemci dilimi: #68 BV + #69 KB + #71 VG + #71-R2 GV + #72 YK + #73 HS ---------- */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return { chartVals };')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const PARCA = {
  SA: cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0'),
  BV: cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */'),
  VG: cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */'),
  GV: cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */'),
  YK: cut(ink, '  var YK_P1 = {', '  var ykBtn = null;'),
  HS: cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */'),
};
const ATIF = ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0];
const QK = cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n';
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const FNS = ['bvBulgu', 'kbBulgu', 'vgBulgu', 'gvBulgu', 'ykAtif', 'ykOlcu', 'ykTurev', 'hsBulgu', 'hsOlcuKimlik', 'ykBelirsiz', 'ykYasak', 'ykSoz', 'hsButce'];      /* qaIcerik sırası */
/* mut: [[eski, yeni], …] — dilimde birebir bir kez geçmeli (mutasyon gerçekten uygulanır) */
const kur = (mut) => {
  let govde = ATIF + '\n' + QK + PARCA.SA + PARCA.BV + PARCA.VG + PARCA.GV + PARCA.YK + PARCA.HS;
  (mut || []).forEach(([a, b]) => { assert.equal(govde.split(a).length, 2, 'mutasyon yeri: ' + a.slice(0, 60)); govde = govde.split(a).join(b); });
  let K = null;
  const denetle = (d) => { const b = []; FNS.forEach((f) => K[f](d, b)); return b; };
  K = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde +
    ';return { saTalep, bvKur, bvBulgu, kbBulgu, kbKimlik, vgBulgu, gvBulgu, ykAtif, ykOlcu, ykTurev, ykBelirsiz, ykYasak, ykSoz, ykSayi, yayinKarar, hsKur, hsBulgu, hsOlcuKimlik, hsButce, hsIfade, hsGoreli, hsTabloKur };')(
    arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, (d) => ({ durum: 'passed', bulgu: denetle(d) }), () => null, () => 'k', {});
  K.denetle = denetle;
  K.hazirla = (nn, not) => { const F = BM[nn]; const d = kopya(F.deste); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(not == null ? F.not : not)); return d; };
  K.kodlar = (nn) => K.denetle(K.hazirla(nn)).map((z) => z.code + '@' + z.slide);
  return K;
};
const K = kur();
const var_ = (L, k) => L.includes(k);

/* =============================== 1 · BÜTÇE / 413 (sunucu) =============================== */
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV_KAYNAK = readSource('supabase/functions/sunum-research/index.ts');
const SRV = derle(SRV_KAYNAK);
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
/* #88: Groq TPM max_completion_tokens'ı da sayar; taklit 413'ü girdi sınırına (LIMIT) göre verir, iletide çıktı payını ekler (83-uretim ile aynı) */
const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', SUNUM_GROQ_TPM: '15000' };
const YAZAR = { title: 'x', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Kimlik güvenliği', kind: 'list', bullets: ['Çok faktörlü doğrulama hesap ele geçirmeyi azaltır.'], notes: 'n', src: [1] },
  { title: 'Yedekleme', kind: 'list', bullets: ['Yedekler çevrimdışı tutulur.'], notes: 'n', src: [6] }] };      /* [6] bütçe dışı kalınca kanıt sayılmamalı */
/* #83: taklit sayaç canlı Groq ölçümüne göre harf/2,85 (14.11: 23,6 bin harf → Requested 8282); önce harf/3,15 idi ve canlıdan düşük sayıyordu */
const GROQ_HARF = 2.85;
/* taklit Groq: dakikalık sınır LIMIT, sayaç harf/GROQ_HARF; yan[i] verilirse i. yazım isteğinin yanıtı odur */
const kos = async (k, LIMIT, yan, kaynak) => {
  const F = B413[k], yaz = [], say = { tavily: 0, plan: 0, diger: 0 };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return { ok: true, status: 200, json: async () => ({ results: F.srcs.filter((s) => !/wikipedia/.test(s.site)).map((s) => ({ url: s.url, title: s.title, content: s.snippet || s.text.slice(0, 1400), raw_content: s.text, score: 0.8, published_date: s.date })) }) }; }
    if (!/api\.groq\.com/.test(url)) return { ok: false, status: 404, json: async () => null, headers: { get: () => null } };
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.plan++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ queries: F.arama.queries.slice(1), en: F.arama.topicEn, wiki: '', wiki_en: '', ask: F.arama.ask, aspects: F.arama.aspects }) } }] }) }; }
    if (!/SOURCES:/.test(us)) { say.diger++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{}' } }] }) }; }
    const blok = us.slice(us.indexOf('SOURCES:\n') + 9), tok = Math.ceil((sys.length + us.length) / GROQ_HARF);
    yaz.push({ tok, model: g.model, govde: sys + '\u0000' + us, blok, ids: [...blok.matchAll(/^\[(\d+)\] /gm)].map((m) => +m[1]) });
    if (yan && yan[yaz.length - 1]) return yan[yaz.length - 1];
    if (tok > LIMIT) return { ok: false, status: 413, json: async () => ({ error: { message: `Request too large for model \`${g.model}\` on tokens per minute (TPM): Limit ${LIMIT + (g.max_completion_tokens || 0)}, Requested ${tok + (g.max_completion_tokens || 0)}, please reduce your message size and try again.`, code: 'rate_limit_exceeded' } }), headers: { get: () => null } };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(YAZAR) } }] }) };
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(Object.assign({}, F.govde, { meaningCheck: false, expandNotes: false })) }));
    return { status: x.status, j: await x.json(), yaz, say }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const KAYIT = [];      /* rapor tablosu: senaryo → yazım sayısı, token, tutulan/elenen */
const kayit = (ad, r) => KAYIT.push(ad + ': HTTP ' + r.status + (r.j.code ? ' ' + r.j.code : '') + ' · yazım ' + r.yaz.length + ' · token ' + r.yaz.map((y) => y.tok).join(' → ') + ' · blok ' + r.yaz.map((y) => y.blok.length).join(' → ') + (r.j.engine && r.j.engine.butce ? ' · tutulan ' + r.j.engine.butce.tutulan.join(',') + ' · elenen ' + r.j.engine.butce.elenen.map((x) => x.id + '/' + x.neden).join(',') : ''));

/* #83: canlı birimle (harf/2,85) 15,9 bin harflik sabit istem 8000'in ~%70'i; 7 kaynağın hepsi artık sığmaz. Doğru davranış: tek yazım, Groq sayısı ≤ hedef,
   elenen yalnız bütçe gerekçesiyle ve kimlikleriyle, önemli (kurumsal/akademik) kaynak önemsizden önce kalır. */
test('1.1 sınır 8000: 05/21/25 tek yazımda sığar — ilk istek Groq biriminde hedef altında, elenen yalnız bütçeden, kimlikler korunur', async () => {
  for (const k of ['05', '21', '25']) {
    const r = await kos(k, 8000); kayit(k + ' @8000', r);
    assert.equal(r.status, 200, k + ' ' + JSON.stringify(r.j).slice(0, 160)); assert.equal(r.yaz.length, 1, k + ': tek yazım');
    assert.ok(r.yaz[0].tok <= 8000, k + ' token ' + r.yaz[0].tok);
    const b = r.j.engine.butce; assert.equal(b.yazim, 1); assert.ok(r.yaz[0].tok <= 7400, k + ' Groq birimi ' + r.yaz[0].tok);
    assert.ok(b.tutulan.length >= 4, k + ' tutulan ' + b.tutulan); assert.ok(b.elenen.every((x) => x.neden === 'butce' || x.neden === 'kopya'), JSON.stringify(b.elenen));
    assert.deepEqual([...b.tutulan, ...b.elenen.map((x) => x.id)].sort((p, q) => p - q), [1, 2, 3, 4, 5, 6, 7], 'hiçbir kaynak kimliği kaybolmaz');
    assert.ok(!b.elenen.some((x) => x.oncelik === 'yuksek') || b.elenen.every((x) => x.oncelik === 'yuksek'), 'önemli kaynak, önemsizler dururken elenmez');
    assert.ok(b.tok <= b.hedef && b.hedef === 7400 && b.tpm === 8000, JSON.stringify(b));
    assert.deepEqual(r.yaz[0].ids, b.tutulan, 'kimlikler kaynak sırasıyla, yeniden numaralanmaz');
  }
});
test('1.2 kaynak metni temizlenir: blokta adres, Markdown görsel/bağlantı ve başlık işareti yok; künye (id, başlık, site) korunur', async () => {
  const r = await kos('21', 8000); const b = r.yaz[0].blok;
  assert.ok(!/https?:\/\//.test(b), 'adres'); assert.ok(!/!\[|\]\((?:https?:|\/)/.test(b), 'Markdown'); assert.ok(!/^#{1,6} /m.test(b), 'başlık');
  const bas = b.split('\n').filter((l) => /^\[\d+\] /.test(l)); const tut = r.j.engine.butce.tutulan; assert.equal(bas.length, tut.length);
  bas.forEach((l) => assert.ok(B413['21'].srcs.some((s) => !/wikipedia/.test(s.site) && l.includes(' ' + s.title.split(' | ')[0]) && l.includes('(' + s.site)), 'künye: ' + l.slice(0, 80)));      /* #83: tutulan her başlık satırı gerçek kaynağın adı + sitesi */      /* sunucu başlıktaki " | Site adı" ekini atar */
});
test('1.3 sınır 7200 (#83: canlı birimde 7000 sabit istemin kendisine yetmez; hedef 7400 > 7200 → 413): 413 → ikinci (küçük, farklı) yazım; elenen kaynak gerekçe + öncelikle döner, kaynakçaya ve asetat src\'sine girmez', async () => {
  for (const k of ['05', '21', '25']) {
    const r = await kos(k, 7200); kayit(k + ' @7200', r);
    assert.equal(r.status, 200, k); assert.equal(r.yaz.length, 2, k);
    assert.notEqual(r.yaz[0].govde, r.yaz[1].govde, 'aynı yük yeniden gönderilmez'); assert.ok(r.yaz[1].blok.length < r.yaz[0].blok.length && r.yaz[1].tok <= 7200, k + ' ' + r.yaz.map((y) => y.tok).join('→'));
    assert.ok(r.yaz.every((y) => y.model === 'openai/gpt-oss-120b'), 'model değişmez');
    const b = r.j.engine.butce, el = b.elenen.map((x) => x.id);
    assert.ok(el.length >= 1 && b.elenen.every((x) => x.neden === 'butce' && /^(yuksek|normal)$/.test(x.oncelik) && x.title && x.site), JSON.stringify(b.elenen));
    assert.deepEqual(r.yaz[1].ids, b.tutulan, 'ikinci istekte yalnız tutulanlar'); assert.deepEqual([...b.tutulan, ...el].sort((p, q) => p - q), [1, 2, 3, 4, 5, 6, 7], 'hiçbiri kaybolmaz');
    r.j.sources.forEach((s) => assert.ok(b.tutulan.includes(s.id), 'kaynakçada elenen: ' + s.id));
    r.j.slides.forEach((s) => s.src.forEach((n) => assert.ok(!el.includes(n), 'asetat elenen kaynağa bağlı: ' + n)));
    const t0 = (await kos(k, 8000)).say.tavily; assert.ok(t0 >= 1); assert.equal(r.say.tavily, t0, 'yeniden araştırma yok'); assert.equal(r.say.plan, 1);
  }
});
test('1.4 sığmazsa açık hata (#83: sabit istem ≈5,8 bin Groq birimi): sınır 6300 → 413 too_large + devam paketi, tek yazım (boşa ikinci istek yok); 429 → tek yazım, ek çağrı yok', async () => {
  for (const k of ['05', '21', '25']) {
    const r = await kos(k, 6300); kayit(k + ' @6300', r);
    assert.equal(r.status, 413); assert.equal(r.j.code, 'too_large'); assert.equal(r.yaz.length, 1, k); assert.ok(r.j.devam && r.j.devam.sig); assert.ok(!r.j.slides);
    assert.ok(/sığmıyor|küçültülemiyor|sınırından büyük/.test(r.j.error || r.j.mesaj || JSON.stringify(r.j)), 'açık ileti');
  }
  const q = await kos('21', 8000, [{ ok: false, status: 429, json: async () => ({ error: { message: 'rate', code: 'x' } }), headers: { get: (h) => (/retry-after/i.test(h) ? '9' : null) } }]); kayit('21 429', q);
  assert.equal(q.status, 429); assert.equal(q.j.code, 'rate_limited'); assert.equal(q.yaz.length, 1); assert.equal(q.say.tavily, (await kos('21', 8000)).say.tavily);
});
test('1.5 sayım künyesi: engine.sayi = { istenen: contentCount, uretilen }; istem "tam nc öğe, istenen bölüm önce, dolgu yok" der', async () => {
  const r = await kos('05', 8000), sy = r.j.engine.sayi;
  /* #83 (E): künye neden eksik kaldığını da söyler: model kaç yazdı, kaçı doğrulamada boşaldı, kaçı komşuya taşındı */
  assert.deepEqual(sy, { istenen: B413['05'].govde.contentCount, uretilen: r.j.slides.length, model: sy.model, bos: sy.bos, birlesen: sy.birlesen, dusen: sy.dusen });      /* #95-R1 §6: düşen plan öğesi kaydı */
  assert.ok(Array.isArray(sy.dusen) && sy.dusen.filter((d) => !d.gerek).length === sy.bos + sy.birlesen, 'her düşen asetat adıyla kayıtlı');      /* v1.0 P01: ortak katman eksik istek bileşenini de (gerek: 1, #96-FINAL sözleşmesi) aynı listeye yazar; plan asetatı sayımına girmez */
  assert.ok(sy.dusen.filter((d) => d.gerek).every((d) => d.id === null && /^(bos|desteksiz)$/.test(d.neden)), 'gerek kaydı biçimi');
  assert.equal(sy.model - sy.bos - sy.birlesen, sy.uretilen, 'sayım tutarlı: model − boş − taşınan = üretilen');
  assert.match(srv, /Write \$\{nc\} content slides \(cover and closing are added separately\): exactly \$\{nc\} items in "slides"\. Every section the USER INSTRUCTIONS ask for gets its own slide before any optional one; never a filler slide to reach the count\./);
  assert.equal((srv.match(/groq\(/g) || []).length, 10, 'Groq çağrı yeri sayısı artmadı (#86: dört küçük iş tek yzMetin() yerinde; #85: arama planı + not + anlam denetimi tek yardim() çağrı yerinde; çağrı sayısı artmadı, azaldı)'); assert.equal((srv.match(/api\.tavily\.com/g) || []).length, 1);
});
test('1.6 istemci: elenen kaynak deck.butunluk.elenen (yalnız ad/site/neden/öncelik) → SOURCE_BUDGET_DROPPED bilgi; öncelikli önce; kapıyı düşürmez', () => {
  assert.match(ink, /var elenen0 = arr\(bt0 && bt0\.elenen\)\.slice\(0, 12\)\.map\(function \(x\) \{ return \{ title: String\(x && x\.title \|\| ''\)\.slice\(0, 160\), site: String\(x && x\.site \|\| ''\)\.slice\(0, 80\), neden:/);
  assert.match(ink, /if \(bv0 \|\| sy0\.istek \|\| elenen0\.length\) deck\.butunluk =/);
  assert.equal(ICERIK.SOURCE_BUDGET_DROPPED[0], 'info'); assert.ok(!/^(DECK|SLIDE|EL|CHART|TABLE|TEXT|REFS|EXPORT)_/.test('SOURCE_BUDGET_DROPPED'));
  const d = { slides: [{ lay: 'list', els: [] }], butunluk: { elenen: [{ title: 'A raporu', site: 'a.org', neden: 'butce', oncelik: 'normal' }, { title: 'TÜİK bülteni', site: 'tuik.gov.tr', neden: 'butce', oncelik: 'yuksek' }] } };
  const b = []; K.hsButce(d, b); assert.equal(b.length, 1); assert.equal(b[0].code, 'SOURCE_BUDGET_DROPPED'); assert.equal(b[0].severity, 'info');
  assert.ok(b[0].why.indexOf('TÜİK') < b[0].why.indexOf('A raporu') && /öncelikli/.test(b[0].why), b[0].why);
  const b2 = []; K.hsButce({ slides: [], butunluk: { elenen: [] } }, b2); assert.equal(b2.length, 0);      /* kapı etkisi 7.5'te */
  assert.match(ink, /kaynak istek bütçesine sığmadı, kullanılmadı \(denetim listesinde\)/); assert.match(read('js/i18n-en.js'), /"kaynak istek bütçesine sığmadı, kullanılmadı \(denetim listesinde\)": /);
});

/* =============================== 2 · ATIF YAKINLIĞI =============================== */
const asetat = (metin, ek) => Object.assign({ lang: 'tr', kaynaklar: [], slides: [{ lay: 'cover', els: [] }, { lay: 'list', els: [{ id: 'e1', type: 't', text: metin }] }] }, ek || {});
const hs = (d, kk) => { const b = []; (kk || K).hsBulgu(d, b); return b; };
test('2.1 atıf kendi yan cümlesine bağlanır: kullanıcı hesabı [n] ile aynı yan cümlede → bulgu; ";" sonrası başka yan cümlede → yok', () => {
  const B = { butunluk: { sentetik: true, deger: [3600, 5100] } };
  assert.deepEqual(hs(asetat('Tamamlanma %70,6 (3.600/5.100) [1]', B)).map((z) => z.code + '@' + z.slide), ['SYNTHETIC_CITED@2']);
  assert.deepEqual(hs(asetat('Tamamlanma %70,6 (3.600/5.100); sektörde benzer oranlar raporlanır [1]', B)), []);
  const U = { butunluk: { sentetik: false, deger: [3600, 5100] } };
  assert.deepEqual(hs(asetat('Tamamlanma %70,6 (3.600/5.100) [1]', U)).map((z) => z.code), ['USER_DATA_CITED']);
});
test('2.2 16 asetat 7: "1.000 TL …; gerçek mağazalarda … [1]" atıf ikinci yan cümleye bağlı → bulgu yok (yakınlık kuralı); 4 ve 5 var', () => {
  const L = K.kodlar('16'); assert.ok(!L.some((k) => /_CITED@7$/.test(k)), L.join(' ')); assert.ok(var_(L, 'SYNTHETIC_CITED@4') && var_(L, 'SYNTHETIC_CITED@5'), L.join(' '));
});
test('2.3 her blok taranır: tablo hücresi, grafik başlığı/açıklaması ve not cümlesi', () => {
  const B = { butunluk: { sentetik: true, deger: [3600, 5100] } };
  const tb = asetat('', B); tb.slides[1].els = [{ id: 't1', type: 'table', table: { headers: ['Ölçü', 'Değer'], rows: [['Tamamlanma', '%70,6 (3.600/5.100) [1]']] } }];
  assert.equal(hs(tb)[0].el, 't1');
  const ch = asetat('', B); ch.slides[1].els = [{ id: 'c1', type: 'chart', chart: { type: 'bar', labels: ['a'], data: [1], title: 'Tamamlanma %70,6 (3.600/5.100) [1]' } }];
  assert.equal(hs(ch)[0].el, 'c1');
  const nt = asetat('Tamamlanma yüksek.', B); nt.slides[1].notes = 'Oran %70,6 (3.600/5.100) [1]. Sonra devam.'; assert.match(hs(nt)[0].why, /\(not\)/);
});

/* =============================== 3 · KÖKEN =============================== */
test('3.1 11: talimattaki düz yazı sayıları deger\'e girer (seri/donem değil) → SYNTHETIC_CITED@5 "hesap 3.600/5.100"', () => {
  const d = K.hazirla('11'); assert.ok(arr(d.butunluk.deger).includes(3600) && arr(d.butunluk.deger).includes(5100), JSON.stringify(d.butunluk.deger));
  const b = K.denetle(d).filter((z) => z.slide === 5 && z.code === 'SYNTHETIC_CITED'); assert.equal(b.length, 1); assert.match(b[0].why, /hesap 3\.600\/5\.100 kullanıcı verisinden/);
});
test('3.2 16: dönem sütunu olmayan varlık tablosu tablo\'ya girer; "A/B/C" dönem sayılmaz (seri/donem boş kalır)', () => {
  const d = K.hazirla('16'), t = d.butunluk.tablo; assert.ok(t && t.r.length >= 3 && t.sut.length >= 3, JSON.stringify(t));
  assert.deepEqual(t.r.map((r) => r.e).slice(0, 3), ['a', 'b', 'c']);
  arr(d.butunluk.seri).forEach((s) => arr(s.donem).forEach((x) => assert.ok(!/^[a-c]$/i.test(x), 'varlık etiketi dönem: ' + x)));
  assert.equal(K.hsTabloKur('| Yıl | Gelir |\n|---|---|\n| 2023 | 10 |\n| 2024 | 12 |'), null, 'dönem tablosu vtTablo\'nun');
});
test('3.3 veri kimliği kökeni: kullanıcı (user_provided) · türetilmiş (derived) · dış (external) · sentetik (synthetic) ayrı', () => {
  const sl = (t) => [{ lay: 'cover', els: [] }, { lay: 'list', els: [{ id: 'e1', type: 't', text: t }] }];
  const kim = (t, B, kay) => K.kbKimlik({ lang: 'tr', slides: sl(t), butunluk: B, kaynaklar: kay || [] }).map((x) => x.provenance);
  assert.ok(kim('Kayıt 3.600 kişi', { deger: [3600] }).every((p) => p === 'user_provided'));
  assert.ok(kim('Kayıt 3.600 kişi', { deger: [3600], sentetik: true }).every((p) => p === 'synthetic'));
  assert.ok(kim('Pazar 42 milyar dolar [1]', {}, [{ n: 1, sid: 's1' }]).every((p) => p === 'external'));
  const d = K.hazirla('11'); const k5 = K.kbKimlik(d).filter((x) => x.slide === 5); assert.ok(k5.length && k5.every((x) => x.provenance === 'synthetic'), JSON.stringify(k5.map((x) => x.provenance)));
  assert.match(ink, /: B && bvTurev\(z\.c, B\) \? \(B\.sentetik \? 'synthetic' : 'derived'\)/);
});
test('3.4 yöntem atfı veri atfı değildir: "LTV/CAC = LTV ÷ CAC [2]" bulgu vermez; 01 LTV/CAC getiri iddiası CLAIM_SCOPE_TOO_BROAD kalır, #73 yeni bulgu eklemez', () => {
  assert.deepEqual(hs(asetat('Formül: LTV/CAC = LTV ÷ CAC [2]', { butunluk: { sentetik: true, deger: [1185, 250] } })), []);
  const d = K.hazirla('01'), b = K.denetle(d);
  const yeni = []; K.hsBulgu(d, yeni); K.hsOlcuKimlik(d, yeni); assert.deepEqual(yeni, [], 'hs 01 için sessiz');
  assert.ok(b.some((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD' && /getiri|kârlılık/.test(z.why)), b.map((z) => z.code).join(' '));
});

/* =============================== 4 · % / GELİR HESAPLARI =============================== */
test('4.1 açık ifade, tolerans = gösterilen son basamağın bir birimi (TR binlik/ondalık)', () => {
  const t = (s) => K.hsIfade(s, false).map((x) => x.dogru);
  assert.deepEqual(t('1.160 adet (40.000 × %2,9)'), [true]); assert.deepEqual(t('1.450 adet (40.000 × %2,9)'), [false]);
  assert.deepEqual(t('%70,6 (3.600/5.100)'), [true]); assert.deepEqual(t('%70,4 (3.600/5.100)'), [false], '0,2 > 0,1');
  assert.deepEqual(t('%71 (3.600/5.100)'), [true], 'tam sayı: ±1'); assert.deepEqual(t('%73 (3.600/5.100)'), [false]);
  assert.deepEqual(t('8.500 / 62.000 = %13,7'), [true]); assert.deepEqual(K.hsIfade('1,160 units (40,000 × 2.9%)', true).map((x) => x.dogru), [true], 'EN');
  assert.deepEqual(t('Hedef 2026 (Q4)'), [], 'ifade değil');
});
test('4.2 16: CALCULATION_MISMATCH@3 (1.450 ≠ 40.000 × %2,9 = 1.160) ve @5 (Mağaza C %21,5; tablodan C/A gelir farkı %20,8)', () => {
  const b = K.denetle(K.hazirla('16')).filter((z) => z.code === 'CALCULATION_MISMATCH');
  assert.deepEqual(b.map((z) => z.slide), [3, 5]); assert.equal(b[0].severity, 'warning');
  assert.match(b[0].why, /1\.450 yazılmış; 40\.000 × %2,9 = 1\.160/); assert.match(b[1].why, /%21,5 yazılmış; tablodan C\/A \(.*×.*\) farkı %20,8/);
});
test('4.3 göreli iddia: pp/puan sayılmaz; doğru oran bulgu vermez', () => {
  const tb = K.hsTabloKur('| Mağaza | Gelir |\n|---|---|\n| A | 100 |\n| B | 125 |');
  assert.equal(K.hsGoreli('Mağaza B %25 daha yüksek gelir', tb, false).dogru, true); assert.equal(K.hsGoreli('Mağaza B %30 daha yüksek gelir', tb, false).dogru, false);
  assert.equal(K.hsGoreli('Mağaza B 25 puan daha yüksek', tb, false), null);
});
test('4.4 yanlış pozitif yok: 01, 03, 11 hesap bulgusu vermez', () => {
  ['01', '03', '11'].forEach((nn) => assert.ok(!K.kodlar(nn).some((k) => /^CALCULATION_MISMATCH/.test(k)), nn + ' ' + K.kodlar(nn).join(' ')));
});

/* =============================== 5 · PAYDA / BİRİM =============================== */
const kaynakli = (gorunur, parca) => ({ lang: 'tr', slides: [{ lay: 'cover', els: [] }, { lay: 'list', els: [{ id: 'e1', type: 't', text: gorunur }] }], kaynaklar: [{ n: 1, sid: 's1', parca: [{ pid: 'p1', metin: parca }] }] });
const olcu = (d) => { const b = []; K.hsOlcuKimlik(d, b); return b.map((z) => z.code); };
test('5.1 18: kaynakta "araç başına düşen 9,36 kW", destede paydasız → METRIC_SOURCE_MISMATCH@4 (uyarı, P1)', () => {
  const b = K.denetle(K.hazirla('18')).filter((z) => z.code === 'METRIC_SOURCE_MISMATCH'); assert.deepEqual(b.map((z) => z.slide), [4]);
  assert.match(b[0].why, /9,36 kW — kaynakta “araç başına/); assert.equal(b[0].severity, 'warning');
});
test('5.2 payda: yazıda payda varsa yok; zaman paydası (saat/yıl başına) payda değil; birim farklıysa yok', () => {
  const P = 'Türkiye’de araç başına düşen şarj gücü 9,36 kW düzeyindedir.';
  assert.deepEqual(olcu(kaynakli('Şarj gücü 9,36 kW', P)), ['METRIC_SOURCE_MISMATCH']);
  assert.deepEqual(olcu(kaynakli('Araç başına 9,36 kW şarj gücü', P)), []);
  assert.deepEqual(olcu(kaynakli('Şarj gücü 9,36 kW', 'Saat başına 9,36 kW üretilir.')), []);
  assert.deepEqual(olcu(kaynakli('Şarj gücü 9,36 kWh', P)), []);
  assert.deepEqual(olcu(kaynakli('Power is 9.36 kW', 'Charging power per vehicle is 9.36 kW.')).length <= 1, true);
});

/* =============================== 6 · TARİH / KAYNAK =============================== */
test('6.1 22: atıf künyesindeki yıl eser yılı diye yazılmış → PERIOD_CHANGED@3 (P0); gerekçe yeni yıl önermez', () => {
  const d = K.hazirla('22'), b = K.denetle(d).filter((z) => z.code === 'PERIOD_CHANGED' && z.slide === 3);
  assert.equal(b.length, 1); assert.equal(b[0].severity, 'error'); assert.match(b[0].why, /yalnız atıf künyesinde .*eserin yayın yılı değil — doğrula/);
  const yillar = (b[0].why.match(/\b(?:1[89]|20)\d{2}\b/g) || []); assert.ok(yillar.every((y) => y === '2005'), 'uydurma yıl: ' + yillar);
});
test('6.2 yıl kaynakta künye dışında da geçiyorsa (gerçek yayın yılı) bulgu yok; künyesiz kaynakta yok', () => {
  const g = '“Differentiation: An Old Idea” (2005) eseri';
  assert.deepEqual(olcu(kaynakli(g, 'Konumlandırma önemlidir (Trout, 2005, s.27).')), ['PERIOD_CHANGED']);
  assert.deepEqual(olcu(kaynakli(g, 'Trout 2005 yılında “Differentiation” kitabını yayımladı (Trout, 2005, s.27).')), []);
  assert.deepEqual(olcu(kaynakli(g, 'Konumlandırma önemlidir.')), []);
});
test('6.3 QA içeriğe dokunmaz: bütün denetimden sonra deste birebir aynı (11/16/18/22)', () => {
  ['11', '16', '18', '22'].forEach((nn) => { const d = K.hazirla(nn), o = kopya(d); K.denetle(d); assert.deepEqual(d, o, nn); });
});

/* =============================== 7 · BÖLÜM · SAYFA SAYISI · KAPI =============================== */
test('7.1 saTalep: yasak yan cümlesi istek değil; "karar verme süreci" istek kalır; EN don\'t/never', () => {
  assert.ok(!K.saTalep('Tedavi önerisi verme.').includes('öneri')); assert.ok(K.saTalep('Sonunda öneriler olsun.').includes('öneri'));
  assert.ok(!K.saTalep('Grafik kullanma, tabloyla göster').includes('grafik')); assert.ok(K.saTalep('Grafik kullanma, tabloyla göster').includes('tablo'));
  assert.ok(K.saTalep('Karar verme sürecinde yöntem anlatılsın').includes('yöntem'));
  assert.ok(!K.saTalep("Don't add recommendations.").includes('öneri')); assert.ok(!K.saTalep('Hipotez yazma').includes('hipotez'));
});
test('7.2 SECTION_DROPPED: 14 (yasak) ve 03/18 (kurgusal muafiyeti, "vs" karşılaştırması) yok; 09 doğru pozitif kalır (P0)', () => {
  ['03', '14', '18', '22'].forEach((nn) => assert.ok(!K.kodlar(nn).some((k) => /^SECTION_DROPPED/.test(k)), nn + ' ' + K.kodlar(nn).join(' ')));
  const b9 = K.denetle(K.hazirla('09')).filter((z) => z.code === 'SECTION_DROPPED'); assert.ok(b9.length && b9.every((z) => z.severity === 'error'), JSON.stringify(b9));
  assert.ok(b9.some((z) => /öneri/.test(z.why)), b9.map((z) => z.why).join(' | '));
});
/* sayım düzeltmesi: istemcinin ayırdığı kaynakça basılmazsa şerit sayısı gerçeğe uyar */
const SAYIM = ink.split('\n').find((l) => l.includes('/* #73: kaynakça için ayrılan yer boş kaldıysa'));
const sayimUygula = (pm, out, satir) => { new Function('plotMeta', 'out', (satir || SAYIM).replace(/\/\*[\s\S]*\*\/\s*$/, ''))(pm, out); return pm.sayi.serit === out.length ? 1 : 0; };
test('7.3 03: ayrılan kaynakça boş kalınca sayi.serit = basılan şerit → yol.tam 1, ykSayi istenen 10 / üretilen 6 söyler; kapı needs_review', () => {
  assert.ok(SAYIM && /sy3\.serit = out\.length; sy3\.toplam = out\.length \+ \(plotMeta\.gundem \|\| 0\); sy3\.eksik = Math\.max\(0, sy3\.istek - sy3\.toplam\)/.test(SAYIM));
  assert.match(ink, /tam: plotMeta\.sayi && plotMeta\.sayi\.serit === strips\.length \? 1 : 0/);
  const pm = { gundem: 0, sayi: { istek: 10, toplam: 7, serit: 7, eksik: 3 } }, out = new Array(6).fill({});
  assert.equal(sayimUygula(pm, out), 1); assert.deepEqual([pm.sayi.serit, pm.sayi.toplam, pm.sayi.eksik], [6, 6, 4]);
  const d = K.hazirla('03'); d.yol = Object.assign({}, d.yol, { tam: 1 }); assert.deepEqual(K.ykSayi(d), { istek: 10, uret: 6 });
  assert.equal(K.yayinKarar(d, { issues: [{ code: 'SLIDE_COUNT_UNDER', severity: 'warning' }] }).durum, 'needs_review');
  const pm2 = { gundem: 1, sayi: { istek: 10, toplam: 10, serit: 9, eksik: 0 } }; sayimUygula(pm2, new Array(9).fill({})); assert.deepEqual(pm2.sayi, { istek: 10, toplam: 10, serit: 9, eksik: 0 }, 'eşleşiyorsa dokunmaz');
});
test('7.4 08/16/19: 10 istenip 9 üretildi → ykSayi söyler (tam 1); SLIDE_COUNT_UNDER P1 → en iyi durumda needs_review', () => {
  ['08', '16', '19'].forEach((nn) => { const d = K.hazirla(nn); assert.equal(d.yol.tam, 1); assert.deepEqual(K.ykSayi(d), { istek: 10, uret: 9 }, nn);
    assert.equal(K.yayinKarar({ slides: d.slides, quality: { score: 100 } }, { issues: [{ code: 'SLIDE_COUNT_UNDER', severity: 'warning' }] }).durum === 'ready', false, nn); });
});
test('7.5 §7 kapı: P0 → not_ready (puan 100 olsa da), P1 → needs_review, yalnız bilgi → ready_warn; rozet "yayına hazır değil" der', () => {
  const ic = (bulgu) => { const k2 = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ATIF + '\n' + QK + PARCA.SA + PARCA.BV + PARCA.VG + PARCA.GV + PARCA.YK + ';return { yayinKarar };')(
    arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({ durum: 'passed', bulgu }), () => null, () => 'k', {});
    return k2.yayinKarar({ slides: [{ lay: 'list', els: [] }], quality: { score: 100, pass: true } }, { issues: [] }).durum; };
  assert.equal(ic([{ code: 'PERIOD_CHANGED', severity: 'error', slide: 3 }]), 'not_ready'); assert.equal(ic([{ code: 'METRIC_SOURCE_MISMATCH', severity: 'warning', slide: 4 }]), 'needs_review');
  assert.equal(ic([{ code: 'SOURCE_BUDGET_DROPPED', severity: 'info', slide: null }]), 'ready_warn'); assert.equal(ic([]), 'ready');
  assert.match(ink, /metin: p0 \? 'yayına hazır değil · ' \+ yk\.p0 \+ ' kritik bulgu' : ad \+ Math\.round\(et\.score\) \+ '\/100'/);      /* #77 Q-16: P0'da puan başlıkta yok (davranış testi sunum-veri-sozlesme S1–S3); #78 E: ad = 'kalite ' | 'puan ' (kanıt tam değilse) */
  assert.match(ink, /var ad = kn && kn\.toplam && kn\.durum !== 'tamam' \? 'puan ' : 'kalite ';/);
  ['CALCULATION_MISMATCH', 'METRIC_SOURCE_MISMATCH', 'USER_DATA_CITED'].forEach((c) => assert.equal(ICERIK[c][0], 'warning', c));
  ['SYNTHETIC_CITED', 'PERIOD_CHANGED', 'SECTION_DROPPED'].forEach((c) => assert.equal(ICERIK[c][0], 'error', c));
});

/* =============================== M · MUTASYONLAR =============================== */
test('M1 bütçe kaldırılırsa (GQ_TOK_HEDEF sınırsız) 05 ilk yazımı 8000\'i aşar ve 413 → ikinci yazım; asıl kod tek yazım', async () => {
  const m = derle(SRV_KAYNAK.replace('GQ_TOK_HEDEF = 7400', 'GQ_TOK_HEDEF = 99999')); assert.notEqual(m, SRV);
  const r = await kos('05', 8000, null, m); kayit('05 @8000 bütçesiz (mutasyon)', r); assert.ok(r.yaz[0].tok > 8000 && r.yaz.length === 2, r.yaz.map((y) => y.tok).join('→'));
});
test('M2 elenen süzgeci kaldırılırsa bütçe dışı [6] asetatta ve kaynakçada kalır; asıl kod düşürür', async () => {
  /* #80 L-18: 21'de [6] sciencedirect (konuya değen akademik kaynak) artık korunur; taklit yazıcı hep [6]'ya bağlar → 6'nın elendiği 05 (kobitek) */
  const m = derle(SRV_KAYNAK.replace('if (!docText) srcs = srcs.filter((s) => sec.tutulan.includes(s.id));', '')); const r = await kos('05', 7200, null, m);
  assert.ok(r.j.engine.butce.elenen.some((x) => x.id === 6) && r.j.slides.some((s) => s.src.includes(6)), 'mutasyon yakalanmalı');
  const a = await kos('05', 7200); assert.ok(a.j.engine.butce.elenen.some((x) => x.id === 6) && !a.j.slides.some((s) => s.src.includes(6)));
});
test('M3 köken kaybı (hsKur bvKur\'a bağlanmaz) → 11 SYNTHETIC_CITED@5 ve 16 CALCULATION_MISMATCH@5 kaybolur', () => {
  const m = kur([['if (typeof hsKur === \'function\') b = hsKur(t, b);', '']]);
  assert.ok(!var_(m.kodlar('11'), 'SYNTHETIC_CITED@5') && var_(K.kodlar('11'), 'SYNTHETIC_CITED@5'));
  assert.ok(!var_(m.kodlar('16'), 'CALCULATION_MISMATCH@5') && var_(K.kodlar('16'), 'CALCULATION_MISMATCH@5'));
});
test('M4 yakınlık kaldırılırsa (bütün satır tek parça) 16 asetat 7 yanlış pozitif verir', () => {
  const m = kur([['bvAtifParca(r.t).forEach(function (p) {', '[r.t].forEach(function (p) {']]);
  assert.ok(m.kodlar('16').some((k) => /_CITED@7$/.test(k)), m.kodlar('16').join(' ')); assert.ok(!K.kodlar('16').some((k) => /_CITED@7$/.test(k)));
});
test('M5 hesap denetimi kapatılırsa (hsIfade boş) 16 CALCULATION_MISMATCH@3 kaybolur', () => {
  const m = kur([['    var s = bvM(t), out = [], m, N = HS_N;', '    return [];      var s = bvM(t), out = [], m, N = HS_N;']]);
  assert.ok(!var_(m.kodlar('16'), 'CALCULATION_MISMATCH@3') && var_(K.kodlar('16'), 'CALCULATION_MISMATCH@3'));
});
test('M6 payda atlanırsa (HS_PAYDA hiç eşleşmez) 18 METRIC_SOURCE_MISMATCH@4 kaybolur', () => {
  const m = kur([['  var HS_PAYDA = /', '  var HS_PAYDA = /(?!)/u, HS_PAYDA_M = /']]);
  assert.ok(!var_(m.kodlar('18'), 'METRIC_SOURCE_MISMATCH@4') && var_(K.kodlar('18'), 'METRIC_SOURCE_MISMATCH@4'));
});
test('M7 bölüm koruması kaldırılırsa (SA_YASAK hiç eşleşmez) 14 SECTION_DROPPED geri gelir; "vs" kuralı kaldırılırsa 18 SECTION_DROPPED', () => {
  const m = kur([['  var SA_YASAK = /', '  var SA_YASAK = /(?!)/u, SA_YASAK_M = /']]); assert.ok(m.kodlar('14').some((k) => /^SECTION_DROPPED/.test(k)), m.kodlar('14').join(' '));
  const v = kur([["if (grp[0] === 'karşılaştır' && /(?:^|[^\\p{L}])(?:vs\\.?|versus)(?=\\s)/u.test(ys)) return false;", '']]); assert.ok(v.kodlar('18').some((k) => /^(?:SECTION_DROPPED|REQUIRED_DIMENSION_MISSING)/.test(k)), v.kodlar('18').join(' '));      /* SECTION COVERAGE: fiil biçimli "karşılaştır" bir görevdir, bölüm adı değil: koruma kalkınca görünür karşılaştırma yokluğu artık P0 SECTION_DROPPED değil uyarı (REQUIRED_DIMENSION_MISSING) olarak döner; mutasyon yine davranışı değiştirir */
});
test('M8 sayım düzeltmesi kaldırılırsa 03 yol.tam 0 kalır (SLIDE_COUNT_UNDER susar)', () => {
  const pm = { gundem: 0, sayi: { istek: 10, toplam: 7, serit: 7, eksik: 3 } }; assert.equal(sayimUygula(pm, new Array(6).fill({}), ';'), 0);
});
test('M9 künye yılı kuralı kapatılırsa (HS_ESER eşleşmez) 22 PERIOD_CHANGED@3 kaybolur', () => {
  const m = kur([['  var HS_ESER = /', '  var HS_ESER = /(?!)/u, HS_ESER_M = /']]);
  assert.ok(!var_(m.kodlar('22'), 'PERIOD_CHANGED@3') && var_(K.kodlar('22'), 'PERIOD_CHANGED@3'));
});

/* =============================== R · FIXTURE ÖZETİ (rapor için) =============================== */
test('R1 fixture kodları ve kapı: 09/11/22 not_ready; 03 ready; yazım tablosu yazdırılır', () => {
  const ozet = {};
  ['01', '03', '08', '09', '11', '14', '16', '18', '19', '22'].forEach((nn) => {
    const k2 = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
      'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ATIF + '\n' + QK + PARCA.SA + PARCA.BV + PARCA.VG + PARCA.GV + PARCA.YK + ';return { yayinKarar };')(
      arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, (d) => ({ durum: 'passed', bulgu: K.denetle(d) }), () => null, () => 'k', {});
    const d = K.hazirla(nn); ozet[nn] = { kod: K.kodlar(nn), kapi: k2.yayinKarar(d, { issues: [] }).durum };
  });
  ['09', '11', '22'].forEach((nn) => assert.equal(ozet[nn].kapi, 'not_ready', nn)); assert.equal(ozet['03'].kapi, 'ready');
  if (process.env.RAPOR) { Object.keys(ozet).forEach((nn) => console.log('   ' + nn + ' ' + ozet[nn].kapi + ' · ' + (ozet[nn].kod.join(' ') || '—'))); }
});

test('R2 çağrı tablosu (RAPOR=1 ile yazdırılır)', async () => { assert.ok(KAYIT.length >= 10); if (process.env.RAPOR) KAYIT.forEach((x) => console.log('   ' + x)); });

summary();
