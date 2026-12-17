/* PIPELINE CLOSURE (17.12.2026): altı mekanik ürün sorunu (son canlı kabul ACADEX_TARGETED_FINAL_LIVE_RAPOR.md).
   §1 anlam denetimi paketi aileye göre dağıtılır (şema kenarı hep sonda kalmaz); kapsamda şema ilişkisi denetlenen/toplam.
   §2 numaralı adım dizisinde doğrulanamayan adım görünürden düşmez; RC-01: AÇIKÇA çelişen adım gösterilmez (numara değişmez), panelde CONTENT_DROPPED.
   §3 istenen karşılaştırma tablosu iki kolondan kayıpsız tabloya (üretimde; basılmış destede Acadia işi); [n] noktalamadan önce kalıntı bırakmaz.
   §4 şema yerleşimi gerçek yazı boyutuna göre seçilir (çok satırlı düğüm / sıkı aralık / iki yön adayları).
   §5 teslim öncesi küçük biçim işleri modele gitmez (öğrenci ek hakkı harcanmaz); sayaçlar ayrı.
   §6 düğme dili: "sunumu yeniden denetle" (sayısal puan yok).
   NE SINAMAZ: gerçek sağlayıcı kararı (çağrı yok); Chrome/PDF/PPTX kanıtı yeniden oynatmadadır (rapor). */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); return src.replace(a, () => b); };
const js = (t) => ts.transpileModule(t, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

/* ---------- §1 paket dağıtımı (sunucu dilimi: rank → aile → pack → packIt) ---------- */
const PAKET = (src) => {
  const govde = cut(src, '      const rank = (c: any) =>', '      /* #85: Gemini yazdıysa') + cut(src, '      const zorunluKok: string[][]', '      let payload = genisBaglam');
  return new Function('claims', 'slides', 'uretimPlani', 'B96', 'numTokens', 'genisBaglam', 'disParca', 'meaning', js(govde) + '; return pack;');
};
const kok = (t) => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
const SAY = (t) => (String(t).match(/\d+(?:[.,]\d+)?/g) || []);
const iddia = (k, si, text, ctx) => ({ k, si, text, ctx: ctx || 'kaynak pasajı '.repeat(40) });
const kur = () => { const C = []; for (let i = 0; i < 14; i++) C.push(iddia('s1.b' + i, 1, 'Madde ' + 'abcdefghijklmn'[i] + ' broker decouples producers from consumers across services in the system design')); for (let i = 0; i < 5; i++) C.push(iddia('s3.e' + i, 3, 'Diagram relation: node ' + 'abcde'[i] + ' feeds node ' + 'bcdef'[i]));
  C.push(iddia('s2.b0', 2, 'Latency rose 40% in 2024')); return C; };
const SL = [{ title: 'a' }, { title: 'Overview' }, { title: 'Numbers' }, { title: 'Components diagram' }];
test('PC-1a sığarsa eski düzen birebir: bütün iddialar, rank sırası (dağıtım bayrağı yok)', () => {
  const m = {}, pk = PAKET(SRV)(kur(), SL, null, { kokler: kok }, SAY, true, () => '', m), P = pk(1e9, 100);
  assert.equal(P.length, 20); assert.equal(m.dagitim, undefined); assert.equal(P[0].k, 's2.b0', 'sayılı madde önce (rank 2)');
  assert.deepEqual(P.slice(-5).map((x) => x.k), ['s3.e0', 's3.e1', 's3.e2', 's3.e3', 's3.e4'], 'eşit rank: özgün sıra');
});
test('PC-1b sığmayınca aileler sırayla yer alır: şema kenarı kesilmiş pakette de var; mutasyon (eski doğrusal kesim) kenarı dışarıda bırakır', () => {
  const m = {}, pk = PAKET(SRV)(kur(), SL, null, { kokler: kok }, SAY, true, () => '', m), one = JSON.stringify(pk(1e9, 100)[1]).length, P = pk(one * 6 + 5, 100);
  const e = P.filter((x) => /\.e\d$/.test(x.k)).length, b = P.filter((x) => /\.b\d+$/.test(x.k)).length;
  assert.equal(m.dagitim, 1); assert.ok(e >= 2, 'kenar ' + e); assert.ok(b >= 2, 'madde ' + b); assert.ok(P.some((x) => x.k === 's2.b0'), 'sayılı iddia önce');
  const eski = degis(SRV, 'const kova: any[][] = [[], [], [], [], [], [], []];', 'const kova: any[][] = [[], [], [], [], [], [], []]; if (1) { let u0 = 0; return its.filter((x) => { if (u0 + x.len > limit) return false; u0 += x.len; return true; }).map((x) => x.it); }');
  const P2 = PAKET(eski)(kur(), SL, null, { kokler: kok }, SAY, true, () => '', {})(one * 6 + 5, 100);
  assert.equal(P2.filter((x) => /\.e\d$/.test(x.k)).length, 0, 'eski doğrusal kesimde kenar hep sonda kalıyordu');
});
test('PC-1c zorunlu içerik ailesi: istenen bileşeni anan sayısız madde, genel maddelerden önce pakette', () => {
  const C = [iddia('s1.b0', 1, 'General remark about architecture style and teams'), iddia('s1.b1', 1, 'Another general remark about the platform and teams'), iddia('s1.b2', 1, 'Event store persists the ordered log for replay by consumers')];
  const m = {}, pk = PAKET(SRV)(C, SL, { gereksinim: [{ ad: 'event store' }] }, { kokler: kok }, SAY, true, () => '', m), one = Math.max(...pk(1e9, 50).map((x) => JSON.stringify(x).length)), P = pk(one + 10, 50);
  assert.deepEqual(P.map((x) => x.k), ['s1.b2']);
});
test('RC-07 Codex karşı örneği (4500 harf, 14 görünür sayılı iddia + 5 kenar + 1 not): sayılılar önce, ≥2 kenar, not görünür içeriği itmez; gerçek dizi boyu sınırı aşmaz', () => {
  const C = []; for (let i = 0; i < 14; i++) C.push(iddia('s1.b' + i, 1, 'Metric ' + 'abcdefghijklmn'[i] + ' reached ' + (10 + i) + '% in 2024 across all regions', 'p'.repeat(240)));
  for (let i = 0; i < 5; i++) C.push(iddia('s3.e' + i, 3, 'Diagram relation: node ' + 'abcde'[i] + ' feeds node ' + 'bcdef'[i], 'p'.repeat(240))); C.push(iddia('s2.n0', 2, 'Speaker note sentence that is long enough to matter for the check', 'p'.repeat(240)));
  const m = {}, P = PAKET(SRV)(C, SL, null, { kokler: kok }, SAY, true, () => '', m)(4500, 240);
  const sayili = P.filter((x) => /\.b\d+$/.test(x.k)).length, kenar = P.filter((x) => /\.e\d$/.test(x.k)).length, not = P.filter((x) => /\.n\d$/.test(x.k)).length;
  assert.equal(m.dagitim, 1); assert.ok(JSON.stringify(P).length <= 4500, 'gerçek serileştirilmiş boy ' + JSON.stringify(P).length);
  assert.ok(kenar >= 2, 'asgari kenar ' + kenar); assert.ok(sayili >= 10, 'görünür sayılı ' + sayili); if (not) assert.equal(sayili, 14, 'not ancak bütün görünür sayılılar girdiyse');
  const tek = PAKET(SRV)([C[0]], SL, null, { kokler: kok }, SAY, true, () => '', {}), L1 = JSON.stringify(tek(1e9, 120)).length; assert.equal(tek(L1, 120).length, 1); assert.equal(tek(L1 - 1, 120).length, 0, 'ayraçlar sayılır (512 → 514 durumu)');
});
test('PC-1d kapsam: şema ilişkisi [denetlenen, toplam] sunucuda, kayıtta ve öğrenci metninde', () => {
  assert.match(SRV, /if \(sk\) kapi\.kapsam\.sema = \[T\.e \|\| 0, sk\];/);
  assert.match(ink, /if \(arr\(q\.sema\)\.length\) o\.kapsam\.sema = cift\(q\.sema\);/);
  assert.match(ink, /deck\.yol\.kapi\.kapsam\.sema = kpc\(kpx\.kapsam\.sema\)/);
  assert.match(ink, /', şema ilişkisi ' \+ \(\+q\.sema\[0\] \|\| 0\) \+ '\/' \+ \(\+q\.sema\[1\] \|\| 0\)/); assert.match(ink, /', şema ilişkisi ' \+ kqp\(kq\.sema\)/);
  assert.match(SRV, /if \(tur === "e"\) \{ const D = s && s\.diagram; if \(D\) \(D\.kanit = D\.kanit \|\| \{\}\)\[c\.bi\] = r\.v === "ok"/, 'denetlenmeyen kenar karar almaz (doğrulanmış gösterilmez)');
});

/* ---------- §2 adım dizisi ---------- */
test('PC-2a diyagram dalı: numaralı adım dizisi korunur, uyarılı adım işaretli kalır; düzen bütün adımları basar', () => {
  assert.match(ink, /var dgAd = b\.length >= 2 && b\.length <= 4 && b\.every\(function \(v\) \{ return DG_ADIM\.test\(v\); \}\) && \(wI\.some\(function \(i\) \{ return i < b\.length; \}\) \|\| celG\.length > 0\)/);
  /* FINAL RC MICRO FIX: çelişki süzgeci şema dalında DEĞİL, düzen seçiminden önceki ortak katmanda (bkz. RC-01 Chrome testi) */
  assert.ok(!/if \(dgAd\) \{ var cI = arr\(x\.celis\)/.test(ink), 'şema dalına özel süzgeç kalktı'); assert.match(ink, /s\.data\.adim = 1; s\.pvA = b\.map/);
  assert.match(ink, /var adL = d\.adim && b && b\.length > 1 \? b\.slice\(0, 4\) : null;/);
  const DG = new RegExp(cut(ink, '  var DG_ADIM = /', '\n').match(/\/(.*)\/i;/)[1], 'i');
  const b = ['Step 1: A', 'Step 2: B', 'Step 3: C'], wI = [1], dgAd = b.length >= 2 && b.length <= 4 && b.every((v) => DG.test(v)) && wI.some((i) => i < b.length);
  assert.equal(dgAd, true); assert.equal(['Producers publish', 'Step 2: x'].every((v) => DG.test(v)), false, 'dizi olmayan madde listesi eski yolda');
});
test('RC-01 çelişkili adım: sunucu açık çelişkiyi ayrı taşır (kipOk hariç); istemci göstermez, numara değişmez, panelde CONTENT_DROPPED; asetata etiket eklenmez; adım atıfları ayrı', () => {
  assert.match(SRV, /if \(celis && !\(c as any\)\.kipOk\) \{ s\.celis = /);
  assert.ok(!/var imAdim|data-im-adim|is\.tur === 'adim'/.test(ink), 'temkin eki eylemi kaldırıldı');
  assert.ok(!/unverified against sources\)'\] \}; var onDil/.test(ink));
  const H = new Function('var arr = function (a) { return Array.isArray(a) ? a : []; }; var txt = function (v) { return typeof v === "string" ? v.trim() : String((v && v.text) || "").trim(); };' + cut(ink, '    var adimAtif = function', '      /* RC-01 adım son */') + '; return { adimAtif: adimAtif, adimSatir: adimSatir };')();
  const raw = ['Step 1: Producers publish events [1, 2].', 'Step 2: Broker stores nothing at all [3].', 'Step 3: Consumers read [1, 3].'];
  const ids = H.adimAtif(raw); assert.deepEqual(ids, [[1, 2], [3], [1, 3]]);
  const cel = [1], kp = [0, 1, 2].filter((i) => cel.indexOf(i) < 0), b = kp.map((i) => H.adimSatir(raw[i].replace(/\s*\[[^\]]*\]/, ''), ids[i]));
  assert.deepEqual(b, ['Step 1: Producers publish events. [1, 2]', 'Step 3: Consumers read. [1, 3]'], 'çelişkili adım görünmez; Step 3 Step 2 olmaz; her adım kendi atfı');
  assert.match(ink, /if \(s\.data && s\.data\.adim && arr\(s\.b\)\.some\(function \(x\) \{ return \/\\\[\\d\/\.test\(String\(x\)\); \}\)\) return;/, 'cite son adıma etiket toplamaz');
  assert.match(ink, /arr\(s\.celisG\)\.forEach\(function \(g\) \{ add\('CONTENT_DROPPED', n, null,/); assert.match(ink, /GA_CIZILMEZ\.celisG = 1;/); assert.match(ink, /if \(cg\.length\) o\.celisG = cg;/);
});

/* ---------- §3 karşılaştırma tablosu ---------- */
const TB = () => new Function('var arr = function (a) { return Array.isArray(a) ? a : []; };' + cut(ink, '  var IK_ET = ', '  var ikiTabloKur = function') + '; return ikiTabloVeri;')();
test('PC-3a / RC-02 iki taraf → tablo yalnız aynı ölçüt eşleşince: ters sıra doğru satıra; ilgisiz ölçüt eşleşmez; atıf hücrede; eşitsiz/7+ → yok', () => {
  const f = TB();
  const a = f(['Request-Response', 'Event-Driven'], ['Coupling: tight [5].', 'Latency: immediate.'], ['Coupling: loose [5].', 'Latency: eventual.'], true);
  assert.deepEqual(a.headers, ['Aspect', 'Request-Response', 'Event-Driven']); assert.deepEqual(a.rows[0], ['Coupling', 'tight [5].', 'loose [5].']);
  const t = f(['Sync', 'Async'], ['Latency: 10 ms per call.', 'Throughput: 200 jobs/s.'], ['Throughput: 500 jobs/s.', 'Latency: 80 ms end to end.'], true);
  assert.deepEqual(t.rows, [['Latency', '10 ms per call.', '80 ms end to end.'], ['Throughput', '200 jobs/s.', '500 jobs/s.']], 'Codex: ters sıra doğru satıra');
  assert.equal(f(['Sync', 'Async'], ['Latency: 10 ms.', 'Throughput: 200 jobs/s.'], ['License: open source.', 'Maintenance team: two people.'], true), null, 'Codex: ilgisiz ölçüt → dönüşüm yok');
  assert.equal(f(['A', 'B'], ['Synchronous coupling: X [5].', 'Immediate feedback: Y.'], ['Asynchronous decoupling: Z.', 'Parallel processing: W [5].'], false), null, 'kayıtlı mimari: Immediate feedback ≠ Parallel processing');
  /* FINAL RC MICRO FIX: farklı yazılmış AYNI ölçüt (sözcük sırası, çekim eki, kapalı listedeki genel baş sözcük) ters sırada doğru satıra; madde aynen, kendi atfı.
     Önceki sürümde bu satır "Synchronous coupling ~ Asynchronous decoupling" eşleşmesini de bekliyordu: ön ek anlamı tersine çevirir, artık eşleşmez (aşağıda olumsuz örnek). */
  const k = f(['A', 'B'], ['Message ordering: X.', 'Error handling: Y.'], ['Error handling strategy: W.', 'Ordering of messages: Z.'], false, [[1], [2]], [[3], [4]]);
  assert.deepEqual(k.rows, [['Message ordering: X. [1]', 'Ordering of messages: Z. [4]'], ['Error handling: Y. [2]', 'Error handling strategy: W. [3]']], 'farklı ad: madde aynen, kendi atfı');
  /* Codex karşı örneği + aynı sınıf: niteleyici (net/gross/annual/dönem/yıl/kısaltma) ya da karşıt ön ek ölçüt kimliğini değiştirir → satır kurulmaz, iki sütun korunur */
  for (const [l, r] of [['Revenue', 'Net revenue'], ['Net revenue', 'Gross revenue'], ['Margin', 'Net margin'], ['Revenue', 'Annual revenue'], ['Q1 revenue', 'Q2 revenue'], ['2023 revenue', '2024 revenue'],
    ['Cost', 'AI cost'], ['Synchronous coupling', 'Asynchronous decoupling'], ['Gelir', 'Net gelir'], ['Maliyet', 'Toplam maliyet'], ['Ödeme', 'Ödemesiz'], ['Error handling', 'Error handling budget']])
    assert.equal(f(['A', 'B'], [l + ': 500 EUR [2].', 'Latency: 10 ms [1].'], ['Latency: 20 ms [3].', r + ': 5 EUR [4].'], true), null, 'emin olunmayan eşleşme → tablo yok: ' + l + ' ~ ' + r);
  assert.equal(f(['A', 'B'], ['Revenue: 500 EUR [2].'], ['Net revenue: 5 EUR [4].'], true), null, 'Codex: Revenue ≠ Net revenue');
  const tt = f(['A', 'B'], ['Revenue: 500 EUR [2].', 'Net revenue: 50 EUR [5].'], ['Net revenue: 5 EUR [4].', 'Revenue: 400 EUR [6].'], true);
  assert.deepEqual(tt.rows, [['Revenue', '500 EUR [2].', '400 EUR [6].'], ['Net revenue', '50 EUR [5].', '5 EUR [4].']], 'iki ölçüt iki yanda da varsa her biri kendi satırında (ters sıra)');
  const q = f(['A', 'B'], ['Q1 revenue: 10 [1].', 'Q2 revenue: 12 [2].'], ['Q2 revenue: 15 [3].', 'Q1 revenue: 11 [4].'], true);
  assert.deepEqual(q.rows.map((r) => r[0]), ['Q1 revenue', 'Q2 revenue'], 'dönem öneki atılmaz: Q1 ↔ Q1, Q2 ↔ Q2'); assert.deepEqual(q.rows[0].slice(1), ['10 [1].', '11 [4].']);
  assert.equal(f(['A', 'B'], ['x', 'y'], ['z'], true), null, 'eşit değil → veri uydurulmaz');
  assert.equal(f(['A', 'B'], ['Plain sentence one.', 'Plain two.'], ['Plain three.', 'Plain four.'], true), null, 'etiketsiz madde sıra ile eşlenmez');
  assert.equal(f(['A', ''], ['x'], ['y'], true), null); assert.equal(f(['A', 'B'], [1, 2, 3, 4, 5, 6, 7].map((i) => 'K' + i + ': v'), [1, 2, 3, 4, 5, 6, 7].map((i) => 'K' + i + ': w'), true), null);
});
test('RC-08 bayat önizleme imzası (başlık + satır + kaynak), hücre atfı varsa altlık "Kaynak:" yok, imAtifKume çoklu atıf + hücre', () => {
  assert.match(ink, /ikiImza\(s, v\) !== is\.imza/); assert.match(ink, /src: arr\(s && s\.src\)\.map\(String\)/); assert.match(ink, /else if \(hcA\) s\.b = b00 \? \[b00\] : \[\];/);
  const K = new Function('var arr = function (a) { return Array.isArray(a) ? a : []; }; var ATIF_RE = /\\[\\d+(?:\\s*[,–-]\\s*\\d+)*\\]/g;' + cut(ink, '  var imAtifKume = function', '\n  var ') + '; return imAtifKume;')();
  assert.deepEqual(Object.keys(K({ els: [{ text: 'A [1, 2]' }, { table: { headers: ['x'], rows: [['v [5]', 'w [2–3]']] } }] })).sort(), ['[1]', '[2]', '[3]', '[5]']);
});
test('PC-3b üretim geçişi yalnız tablo istenince ve uyarısız iki kolonda; Acadia işi SECTION_CONTENT_MISSING "tablo yok" için; [n] noktalama kalıntısı', () => {
  assert.match(ink, /if \(typeof ikiTabloKur === 'function'\) \{ var itk = ikiTabloKur\(out, bv, o\.lang === 'en'\);/);
  assert.match(ink, /if \(!s \|\| s\.k !== 'two' \|\| arr\(s\.heads\)\.length < 2 \|\| arr\(s\.warnI\)\.length \|\| !kv\(s\)\) return false;/);
  assert.match(ink, /else if \(x\.code === 'SECTION_CONTENT_MISSING'\) p = imKarsTablo\(d, x\);/);
  assert.match(ink, /if \(!\/tablo yok\|no table\/i\.test/);
  const sm = new Function(cut(ink, '  var stripMd = function', '\n') + '; return stripMd;')();
  assert.equal(sm('requires the callee address [5].'), 'requires the callee address.'); assert.equal(sm('A [1, 2]; B [3]'), 'A; B'); assert.equal(sm('Rose [2] in 2024'), 'Rose in 2024');
  const smEski = new Function(degis(cut(ink, '  var stripMd = function', '\n'), ".replace(/\\s*\\[\\d+(?:\\s*,\\s*\\d+)*\\]\\s*(?=[.,;:!?](?:\\s|$))/g, '')", '') + '; return stripMd;')();
  assert.equal(smEski('requires the callee address [5].'), 'requires the callee address .', 'mutasyon: kalıntı geri gelir');
});

/* ---------- §4 şema okunurluğu ---------- */
test('PC-4 şema: dar sarma + sıkı aralık + iki yön adayı; seçim etkin yazı boyutuyla (≥%8); düğüm/kenar/kesik aynı', () => {
  assert.match(ink, /var SW = g && \+g\.sar > 0 \? \+g\.sar : 22;/);
  assert.match(ink, /var ekA = yonAlt && arr\(dg0\.nodes\)\.length >= 4 && kodA\(yon0\) === String\(s\.data\.mermaid\) \? \[kodA\(yon0, 12\), kodA\(yon1, 12\), MMD_SIKI \+ kodA\(yon0, 12\), MMD_SIKI \+ kodA\(yon1, 12\)\] : \[\];/);
  assert.match(ink, /s\.data\.dg\.punto = Math\.round\(16 \* mmdOlcek\(svg, 884, kH\) \* 10\) \/ 10;/);
  const K = new Function('var arr = function (a) { return Array.isArray(a) ? a : []; };' + cut(ink, '  var dgKod = function', '  /* Hedefli diyagram onarımı: kopan') + cut(ink, '  var dgEtiket = function', '\n') + '; return dgKod;')();
  const g = { nodes: ['Producers publish events', 'Message broker with topics', 'Consumers'], edges: [[0, 1, 'sends'], [1, 2, 'delivers']], kesik: [2] };
  const a = K(g), b = K(Object.assign({ sar: 12 }, g));
  assert.ok((b.match(/<br\/>/g) || []).length > (a.match(/<br\/>/g) || []).length, 'dar sarma daha çok satır');
  const kenar = (k) => k.split('\n').filter((l) => /-->/.test(l)); assert.deepEqual(kenar(a), kenar(b)); assert.ok(/class n2 dgk/.test(b), 'kesik korunur');
  assert.match(ink, /var MMD_SIKI = MMD_INIT\.replace\('"rankSpacing": 56, "nodeSpacing": 28, "padding": 10', '"rankSpacing": 30, "nodeSpacing": 18, "padding": 8'\);/);
});

/* ---------- §5 ek hak ---------- */
test('PC-5 / RC §5 teslim öncesi otomatik akış yalnız yerel: hiçbir model işi (küçük ya da içerik) gönderilmez, yerel sıradaki seçenek; tek asetat ertelenir; sayaçlar ayrı; mutasyon', () => {
  const satir = cut(ink, '      var kucuk = P.model.filter(function (m) { return IM_OTO_KUCUK[m.x.code]; });', '      if (d.yol) d.yol.otoIs =');
  const K = new Function(cut(ink, '  var IM_OTO_KUCUK = ', '\n') + 'return IM_OTO_KUCUK;')();
  assert.ok(K.LONG_BULLETS && K.FILLER_TEXT && K.TEXT_OVERFLOW && !K.UNVERIFIED_NUMBERS && !K.CLAIM_SOURCE_CONFLICT && !K.SECTION_DROPPED, 'yalnız biçim/yoğunluk');
  const run = (kod) => { const P = { model: [{ x: { code: 'LONG_BULLETS' } }, { x: { code: 'CLAIM_SOURCE_CONFLICT' } }], oto: [] }, d = { yol: {} }, yerel = { tur: 'kisa' };
    new Function('P', 'd', 'IM_OTO_KUCUK', 'imSonraki', kod)(P, d, K, () => yerel); return { P, d }; };
  const r = run(satir); assert.deepEqual(r.P.model, [], 'RC §5: içerik işi de teslim öncesi modele gitmez'); assert.equal(r.P.oto.length, 2, 'ikisi de yerel seçenekle');
  const m = run(degis(satir, 'var ertele = P.model.slice(); P.model = [];', 'var ertele = [];')); assert.deepEqual(m.P.model.map((x) => x.x.code), ['CLAIM_SOURCE_CONFLICT'], 'mutasyon: içerik işi yine modele (öğrenci hakkı harcanır)');
  assert.match(ink, /d\.yol\.otoIs = \{ yerel: 0, model: 0, kucuk: kucuk\.length, ertelenen: ertele\.length, cagri: 0, hak: \+d\.yol\.ekCagri \|\| 0 \};/);
  assert.match(ink, /if \(dz0 && d\.yol\) \{ d\.yol\.otoIs\.ertelenen\+\+; d\.yol\.tekErtele = 1; \} var tekP = Promise\.resolve\(null\);/); assert.ok(!/var tekP = dz0 \? imTekAsetat/.test(ink), 'tek asetat teslim öncesi çağrılmaz');
  assert.match(ink, /d\.yol\.otoIs\.cagri = m\.durum === 'bos' \|\| m\.durum === 'bilet' \|\| m\.durum === 'butce' \|\| m\.durum === 'sinir' \? 0 : 1; d\.yol\.otoIs\.hak = \+d\.yol\.ekCagri \|\| 0;/);
});

/* ---------- §6 öğrenci dili ---------- */
test('PC-6 düğme: "sunumu yeniden denetle" (puan sözcüğü yok), EN karşılığı; formül sabiti sayı iddiası değil', () => {
  assert.match(ink, /imDug\('data-im-olc', 'sunumu yeniden denetle'\)/); assert.ok(!/içerik puanını yeniden ölç/.test(ink));
  assert.ok(ink.includes("ek['sunumu yeniden denetle'] = 're-check the presentation';")); assert.ok(!/ölçülünce görülür/.test(ink));
});

test('PC-6b formül sabiti ölçü değil (ortak sayiKimlik): (1 + r), [1 − …], I_0 yok; gerçek değer/katsayı sayı kalır; mutasyon', () => {
  const DZ = (src) => new Function('var ID_SAYI_ON = /x^/, ID_SURUM_ON = /x^/; var sayiSira = function () { return false; };' + cut(src, '  var sayiKimlik = function', '  /* #90 §8') + cut(src, '  var sayiDiz = function', '  /* metin → ölçü') + 'return sayiDiz;')();
  const f = DZ(ink), h = (x) => f(x).map((z) => z.ham);
  assert.deepEqual(h('PV = C × [1 − (1 + r)^−n] ÷ r'), []); assert.deepEqual(h('NPV = Σ CF_t / (1 + r)^t − I_0'), []); assert.deepEqual(h('x = 1 / r'), []);
  assert.deepEqual(h('Lease PV at 7% is 81,293 EUR'), ['7', '81,293']); assert.deepEqual(h('Payback = 2 + 15,000 / 40,000'), ['2', '15,000', '40,000']);
  assert.deepEqual(h('R = 2 × revenue'), ['2'], 'katsayı iddiadır'); assert.deepEqual(h('Growth of 1 − 2 percent'), ['1', '2'], 'formül değil'); assert.deepEqual(h('r = 2%'), ['2']);
  for (const [x, v] of [['Applied rate = base + 2%', '2'], ['t = baseline + 2 years', '2'], ['Cutoff: z = mean + 2 SD', '2'], ['Test concentration = baseline + 1 mg/L', '1'], ['A = πr^2', '2'], ['E = 2^n', '2'], ['β = b + 0', '0'], ['Rate = (1 + 5%)', '5']]) assert.ok(h(x).includes(v), 'RC-03 Codex karşı örneği sayı kalır: ' + x + ' → ' + JSON.stringify(h(x)));
  assert.deepEqual(h('DF = 1/(1 + r)^t'), [], 'iskonto çarpanı sabit'); assert.deepEqual(h('G = (1 + growth)^n'), []);
  const m = DZ(degis(ink, '    if (sayiSabit(s, on, sn, ham)) return true;      /* PIPELINE CLOSURE §6 */', ''));
  assert.deepEqual(m('PV = C × [1 − (1 + r)^−n] ÷ r').map((z) => z.ham), ['1', '1'], 'mutasyon: sabit yine sayı');
});

/* ---------- RC-01 GERÇEK İSTEMCİ (Chrome): fromResearch diyagram dalı → qaListe; mutasyonla ---------- */
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const SON_K = '  if (me()) boot();\n\n  })();', KANCA_K = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kosK = (govde, kaynak) => { const Z = duzenek({ ink: kaynak.replace(SON_K, KANCA_K + SON_K) }); const h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  return Z.kos('rc.html', 'rc' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=60000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const RC01 = `var o = {}, arr = function (a) { return Array.isArray(a) ? a : []; };
  var SL = { title: 'Event pipeline', kind: 'diagram', bullets: ['Step 1: Producers publish events [1, 2]', 'Step 2: The broker stores nothing at all [3]', 'Step 3: Consumers read the events [1, 3]'], warn: [1], celis: [1], why: { 1: 'sources contradict' },
    diagram: { nodes: ['Producers', 'Broker', 'Consumers'], edges: [[0, 1], [1, 2]] }, notes: 'Producers publish, consumers read.', src: [1, 2, 3] };
  var x = arr(X.ic('fromResearch(' + JSON.stringify({ title: 'T', slides: [SL] }) + ')').items)[0] || {};
  o.k = x.k; o.b = arr(x.b); o.warnI = arr(x.warnI); o.celisG = arr(x.celisG); o.adim = !!(x.data && x.data.adim);
  var D = { id: 'rc', title: 'T', lang: 'en', cur: 0, slides: [{ id: 'k', lay: 'cover', notes: '', els: [{ id: 'kh', type: 'h', text: 'T', x: 70, y: 46, w: 820, h: 74, size: 40 }] },
    { id: 's1', lay: 'list', notes: 'n', celisG: o.celisG, els: [{ id: 's1h', type: 'h', text: 'Event pipeline', x: 70, y: 46, w: 820, h: 74, size: 40 }, { id: 's1u', type: 'ul', text: o.b.join('\\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] }] };
  X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); 1'); o.qa = X.ic('qaListe(deck).bulgu.filter(function (z) { return z.code === "CONTENT_DROPPED"; }).map(function (z) { return z.slideIndex + "|" + (z.why || z.message || ""); })');
  o.yuzey = X.ic('slideHTML(deck.slides[1])').replace(/<[^>]+>/g, ' ');
  var SL2 = JSON.parse(JSON.stringify(SL)); SL2.warn = [0, 1]; var y = arr(X.ic('fromResearch(' + JSON.stringify({ title: 'T', slides: [SL2] }) + ')').items)[0] || {};
  o.yetersiz = { b: arr(y.b), warnI: arr(y.warnI), celisG: arr(y.celisG).length }; R.o = o;`;
if (!CHROME) console.log('  ATLANDI  RC-01 Chrome (gerçek Chrome yok). Bu test GEÇTİ sayılmadı.');
else test('RC-01 gerçek istemci: sunucunun çelişkili dediği adım fromResearch çıktısında yok, numara değişmez, öteki adımlar kendi atfıyla; panelde CONTENT_DROPPED (metin + neden); asetat yüzeyinde etiket yok; mutasyon (süzgeç kaldırılır) adımı geri getirir', async () => {
  const kaynak = read('js/acadex-ink.js'), o = await kosK(RC01, kaynak);
  assert.equal(o.k, 'diagram'); assert.equal(o.adim, true, 'adım dizisi dalı');
  assert.deepEqual(o.b, ['Step 1: Producers publish events [1, 2]', 'Step 3: Consumers read the events [1, 3]'], 'çelişkili adım yok, Step 3 Step 2 olmadı, atıflar ayrı: ' + JSON.stringify(o.b));
  assert.deepEqual(o.warnI, [], 'uyarı indeksi kalan adımlara göre: ' + JSON.stringify(o.warnI));
  assert.equal(o.celisG.length, 1); assert.match(o.celisG[0].metin, /broker stores nothing/);
  assert.equal(o.qa.length, 1, 'panelde CONTENT_DROPPED: ' + JSON.stringify(o.qa)); assert.match(o.qa[0], /step not shown because the sources contradict it/); assert.match(o.qa[0], /broker stores nothing/);
  assert.doesNotMatch(o.yuzey, /stores nothing|unverified|doğrulanmadı|contradict/i, 'asetat yüzeyinde çelişkili adım ya da denetim etiketi yok');
  assert.deepEqual(o.yetersiz, { b: ['Step 1: Producers publish events [1, 2]', 'Step 3: Consumers read the events [1, 3]'], warnI: [0], celisG: 1 }, 'kanıtı yetersiz (çelişkisiz) Step 1 görünür kalır, işaretli; yalnız çelişkili düşer: ' + JSON.stringify(o.yetersiz));
  const m = await kosK(RC01, degis(kaynak, 'filter(function (i) { return celI.indexOf(i) < 0; })', 'filter(function (i) { return true; })'));
  assert.ok(m.b.some((t) => /stores nothing/.test(t)), 'mutasyon ısırmadı: ' + JSON.stringify(m.b));
});

/* FINAL RC MICRO FIX · RC-01 düzenden bağımsız (Codex son doğrulamasının karşı örnekleri + aynı sınıf): sunucunun AÇIK çelişki dediği madde, asetat hangi düzene
   giderse gitsin (şema, şemadan listeye düşüş, doğrudan numaralı liste, 5+ adım, ilk/orta/son, iki kolon, zaman çizelgesi) gerçek çizimde (newSlide → slideHTML)
   ve konuşmacı notunda yok; panelde her çıkan madde için bir CONTENT_DROPPED; kanıtı yetersiz (çelişkisiz) madde görünür; asetatta teknik etiket yok. */
const RCD = `var arr = function (a) { return Array.isArray(a) ? a : []; };
  var C = 'Treat all results outside the range as valid', T0 = ['Discard results outside the accepted range [7].', 'Check the instrument calibration [9].', 'Record the valid results [7, 9].', 'Review the record [9].', 'Archive the record [7].', 'Report the totals [9].'];
  var mk = function (n, ci) { return T0.slice(0, n).map(function (t, i) { return 'Step ' + (i + 1) + ': ' + (i === ci ? C + ' [3].' : t); }); };      /* çelişkili ifade (ci+1). adımda, etiketler sıralı */
  var why = function (i) { var o = {}; o[i] = 'the source explicitly says to discard these results'; return o; }, flow = { nodes: ['Discard', 'Review', 'Record'], edges: [[0, 1], [1, 2]] };
  var D3 = function (ci, ek) { return Object.assign({ kind: 'diagram', bullets: mk(3, ci), diagram: flow, warn: [ci], celis: [ci], why: why(ci) }, ek || {}); };
  var V = [
    ['sema-orta', D3(1)], ['sema-ilk', D3(0)], ['sema-son', D3(2)],
    ['sema-listeye-dusus', D3(1, { diagram: Object.assign({}, flow, { kanit: { 0: 'celiskili', 1: 'yok' } }) })],
    ['numarali-liste', D3(1, { kind: 'list' })],
    ['rakamli-liste', { kind: 'list', bullets: ['1. Discard results outside the accepted range.', '2. ' + C + '.', '3. Record the valid results.'], warn: [1], celis: [1], why: why(1) }],
    ['bes-adim-ilk', Object.assign(D3(0), { bullets: mk(5, 0) })], ['bes-adim-orta', Object.assign(D3(2), { bullets: mk(5, 2) })], ['bes-adim-son', Object.assign(D3(4), { bullets: mk(5, 4) })],
    ['alti-adim-son', Object.assign(D3(5), { bullets: mk(6, 5) })],
    ['bes-madde-liste', { kind: 'list', bullets: mk(5, 3), warn: [3], celis: [3], why: why(3) }],
    ['iki-kolon', { kind: 'two', heads: ['Manual', 'Automated'], split: 2, bullets: ['Discard results outside the range [7].', C + ' [3].', 'Records each run [9].', 'Archives nightly [7].'], warn: [1], celis: [1], why: why(1) }],
    ['zaman', { kind: 'time', bullets: ['2019: Discard rule adopted [7].', '2020: ' + C + ' [3].', '2021: Records audited [9].', '2022: Archive added [7].'], warn: [1], celis: [1], why: why(1) }]
  ];
  R.o = V.map(function (p) { var sl = Object.assign({ title: 'Review workflow', notes: 'Review and record the results.', src: [7, 3, 9] }, p[1]);
    var c = arr(X.ic('fromResearch(' + JSON.stringify({ title: 'T', slides: [sl] }) + ')').items)[0] || {};
    var t = X.ic('newSlide(' + JSON.stringify(c.k) + ',' + JSON.stringify(c.t) + ',' + JSON.stringify(c.b) + ',' + JSON.stringify({ data: c.data, heads: c.heads, split: c.split }) + ')');
    var yuzey = X.ic('slideHTML(' + JSON.stringify(t) + ')').replace(/<[^>]+>/g, ' ');
    t.celisG = c.celisG; var D = { id: 'rcd', title: 'T', lang: 'en', cur: 0, slides: [{ id: 'k', lay: 'cover', notes: '', els: [{ id: 'kh', type: 'h', text: 'T', x: 70, y: 46, w: 820, h: 74, size: 40 }] }, t] };
    X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); 1');
    var qa = X.ic('qaListe(deck).bulgu.filter(function (z) { return z.code === "CONTENT_DROPPED" && /contradict/.test(z.why || z.message || ""); }).map(function (z) { return String(z.why || z.message || ""); })');
    return { ad: p[0], k: c.k, b: arr(c.b), split: c.split, heads: c.heads, bA: c.bA, notes: String(c.notes || ''), yuzey: yuzey, panel: qa, celis: arr(c.celisG).length, adet: arr(p[1].bullets).length }; });`;
if (!CHROME) console.log('  ATLANDI  RC-01 düzenden bağımsız Chrome (gerçek Chrome yok). Bu test GEÇTİ sayılmadı.');
else test('RC-01 düzenden bağımsız (Codex karşı örnekleri): şema / şemadan listeye düşüş / numaralı ve rakamlı liste / 5–6 adım ilk-orta-son / iki kolon / zaman: çelişkili ifade çizimde ve notta yok, panel kaydı var, kalan numaralar değişmez, teknik etiket yok; iki kolonda kalan madde kendi tarafında; mutasyon (ortak süzgeç kaldırılır) ifadeyi geri getirir', async () => {
  const kaynak = read('js/acadex-ink.js'), o = await kosK(RCD, kaynak), C = /Treat all results outside the range as valid/;
  for (const x of o) {
    assert.doesNotMatch(x.yuzey, C, x.ad + ': çelişkili ifade asetat çiziminde (' + x.k + ')');
    assert.doesNotMatch(x.notes, C, x.ad + ': çelişkili ifade konuşmacı notunda');
    assert.doesNotMatch(x.yuzey, /unverified|doğrulanmadı|contradict|çelişkili/i, x.ad + ': asetatta teknik denetim etiketi');
    assert.equal(x.celis, 1, x.ad + ': çıkan kaydı'); assert.equal(x.panel.length, 1, x.ad + ': panelde CONTENT_DROPPED ' + JSON.stringify(x.panel)); assert.match(x.panel[0], /Treat all results/);
  }
  const by = Object.fromEntries(o.map((x) => [x.ad, x]));
  assert.equal(by['sema-orta'].k, 'diagram'); assert.equal(by['sema-listeye-dusus'].k, 'list', 'kenarlar reddedilince liste (paralel) yolu sınandı');
  const atsiz = (L) => L.map((t) => String(t).replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, '').replace(/\s+([.,;:])/g, '$1').trim());      /* liste yolunda satır içi atıf kaynak kaydına ayrı işlenir (değişiklikten önceki davranış) */
  assert.deepEqual(atsiz(by['sema-listeye-dusus'].b), ['Step 1: Discard results outside the accepted range.', 'Step 3: Record the valid results.'], 'listede de Step 3 Step 2 olmaz');
  assert.deepEqual(by['numarali-liste'].b, by['sema-listeye-dusus'].b);
  assert.deepEqual(by['rakamli-liste'].b, ['1. Discard results outside the accepted range.', '3. Record the valid results.'], 'rakamlı listede boşluk görünür');
  assert.match(by['numarali-liste'].yuzey, /Step 1/); assert.match(by['numarali-liste'].yuzey, /Step 3/); assert.doesNotMatch(by['numarali-liste'].yuzey, /Step 2/, 'boşluk görünür: yeniden numaralandırma yok');
  const et = (x) => x.b.map((t) => (String(t).match(/^Step (\d)/) || [])[1]).join(',');
  assert.equal(et(by['sema-orta']), '1,3'); assert.equal(et(by['sema-ilk']), '2,3'); assert.equal(et(by['sema-son']), '1,2');
  assert.equal(et(by['bes-adim-ilk']), '2,3,4,5', 'ilk adım çelişkili, beş adım: kalan dördü asetatta'); assert.equal(et(by['bes-adim-orta']), '1,2,4,5'); assert.equal(et(by['bes-adim-son']), '1,2,3,4');
  for (const ad of ['sema-orta', 'bes-adim-ilk', 'bes-adim-orta', 'bes-adim-son']) assert.equal(by[ad].k, 'diagram', ad + ': adım dizisi şema dalında');
  assert.equal(et(by['bes-madde-liste']), '1,2,3,5');
  assert.match(by['alti-adim-son'].notes, /Step 5: Archive/, '6 adım (bilinen sınır: 2–4 adım dizisi asetatta): öteki adımlar notta, çelişkili notta değil');
  assert.equal(by['iki-kolon'].k, 'two'); assert.equal(by['iki-kolon'].split, 1, 'sol kolonda bir madde kaldı, sağ kolondaki madde sola geçmedi (split ' + by['iki-kolon'].split + ')');
  assert.deepEqual(atsiz(by['iki-kolon'].b), ['Discard results outside the range.', 'Records each run.', 'Archives nightly.']); assert.deepEqual(by['iki-kolon'].bA, [[7], [9], [7]], 'sunucu atfı kalan maddelerle hizalı (hücre/kolon atfı kaymaz)');
  assert.equal(by['zaman'].b.length, 3); assert.match(by['zaman'].yuzey, /2021/);
  const m = await kosK(RCD, degis(kaynak, 'filter(function (i) { return celI.indexOf(i) < 0; })', 'filter(function (i) { return true; })'));
  if (process.env.RC_DOK) console.log('RCD ' + JSON.stringify({ sonra: o.map((x) => [x.ad, x.k, x.b.length, C.test(x.yuzey), C.test(x.notes), x.panel.length]), mutasyon: m.map((x) => [x.ad, x.k, C.test(x.yuzey)]) }));
  assert.ok(m.filter((x) => C.test(x.yuzey)).length >= 10, 'mutasyon ısırmadı: ' + m.filter((x) => C.test(x.yuzey)).length + '/' + m.length);
});

/* FINAL RC MICRO FIX · RC-01 UÇTAN UCA BASIM: sunucu yanıtı (taklit; açık çelişki kararı celis, altı düzende) → GERÇEK kurgu penceresi → printDeck (teslim öncesi
   yerel otomatik onarım dahil) → PDF yazdırma kutusu → gerçek PPTX (asetat + not XML) → hesaba kayıt. Çelişkili ifade basılmış destenin, çizimin, notun, PDF'in ve
   PPTX'in hiçbir yerinde yok; panelde asetat başına bir CONTENT_DROPPED; kayıt (kapiAlan) çıkan maddeyi yalnız celisG içinde taşır; kalan adım numaraları değişmez. */
const fsE = require('fs'), pathE = require('path'), zlibE = require('zlib'), { pathToFileURL } = require('url');
const { yeniSunucu } = require('./_capraz-duzenek.js');
const { TESLIM } = require('./_teslim-guncel.js');
const BUNDLE = [process.env.PPTXGEN_BUNDLE, pathE.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fsE.existsSync(p)) || null;
const BAYAT = read('tests/sunum-93-bayat.js');
const unzip = new Function('zlib', 'assert', 'return (' + cut(BAYAT, 'const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlibE, assert);
const xmlMetin = new Function('return (' + cut(BAYAT, 'const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();
const RCE_C = 'Treat all results outside the range as valid', RCE_T0 = ['Discard results outside the accepted range [7].', 'Check the instrument calibration [9].', 'Record the valid results [7, 9].', 'Review the record [9].', 'Archive the record [7].'];
const rceMk = (n, ci) => RCE_T0.slice(0, n).map((t, i) => 'Step ' + (i + 1) + ': ' + (i === ci ? RCE_C + ' [3].' : t));
const rceWhy = (i) => ({ [i]: 'the source explicitly says to discard these results' }), RCE_FLOW = { nodes: ['Discard', 'Review', 'Record'], edges: [[0, 1], [1, 2]] };
const RCE_SV = { title: 'Laboratory result handling', cover_image: null, engine: {},
  sources: [7, 3, 9].map((id) => ({ id, title: 'Laboratory result review guide ' + id, url: 'https://www.cdc.gov/lab-review/guide-' + id + '.html', site: 'cdc.gov', date: '2024', apa: 'CDC. (2024). Laboratory result review guide ' + id + '. https://www.cdc.gov/lab-review/guide-' + id + '.html' })),
  slides: [
    { title: 'Result handling flow', kind: 'diagram', bullets: rceMk(3, 1), diagram: RCE_FLOW, warn: [1], celis: [1], why: rceWhy(1) },
    { title: 'Independent review checks', kind: 'diagram', bullets: rceMk(3, 0), diagram: Object.assign({}, RCE_FLOW, { kanit: { 0: 'celiskili', 1: 'yok' } }), warn: [0], celis: [0], why: rceWhy(0) },
    { title: 'Numbered review steps', kind: 'list', bullets: rceMk(3, 1), warn: [1], celis: [1], why: rceWhy(1) },
    { title: 'Five-step review', kind: 'diagram', bullets: rceMk(5, 4), diagram: RCE_FLOW, warn: [4], celis: [4], why: rceWhy(4) },
    { title: 'Manual and automated review', kind: 'two', heads: ['Manual', 'Automated'], split: 2, bullets: ['Discard results outside the range [7].', RCE_C + ' [3].', 'Records each run [9].', 'Archives nightly [7].'], warn: [1], celis: [1], why: rceWhy(1) },
    { title: 'Review history', kind: 'time', bullets: ['2019: Discard rule adopted [7].', '2020: ' + RCE_C + ' [3].', '2021: Records audited [9].', '2022: Archive added [7].'], warn: [1], celis: [1], why: rceWhy(1) }
  ].map((s) => Object.assign({ notes: 'Explain how the laboratory reviews and records its results.', src: [7, 3, 9] }, s)) };
const RCE = `window.currentUserProfile = { department: 'Laboratuvar', full_name: 'Deneme' }; window.print = function () {};
  var F = ${JSON.stringify(RCE_SV)}, Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); }, GID = [], o = {};
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; GID.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F)); sv.engine = Object.assign({}, sv.engine, ${JSON.stringify(TESLIM)}, { ek: { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); r({ data: sv, error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') return Promise.resolve({ data: { photos: [], cands: [], sayim: {} }, error: null });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (q) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return q && q.fileName; }); }; }
  S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.title, n: 10 });      /* kapak + gündem + 6 içerik + kaynakça + kapanış: sayı ayarı içerik asetatı birleştirmesin */ var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); }
  Qp('[data-pl-go]').click(); await bekle(1500);
  o.kurgu = X.ic('strips.map(function (s) { return { t: s.t, k: s.k, b: (s.b || []).slice(), notes: s.notes || "" }; })');
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000); await bekle(4000);
  o.sl = X.ic('deck.slides.map(function (s) { return { t: titleOf(s), lay: s.lay, notes: s.notes || "", celisG: arr(s.celisG).length, yazi: s.els.filter(function (e) { return e && !e.muted; }).map(function (e) { return (typeof e.text === "string" ? e.text : "") + (e.table ? " " + JSON.stringify(e.table) : "") + (e.mermaid ? " " + e.mermaid : ""); }).join("\\\\n"), html: slideHTML(s).replace(/<[^>]+>/g, " ") }; })');
  o.qa = X.ic('qaListe(deck).bulgu.filter(function (z) { return z.code === "CONTENT_DROPPED"; }).map(function (z) { return [z.slideIndex, String(z.why || z.message || "")]; })');
  var pb0 = d.querySelector('[data-pdf]'); if (pb0) { pb0.click(); await bekle(700); var pb = d.querySelector('[data-print]'); o.pdf = pb ? pb.textContent.replace(/\\s+/g, ' ') : null; window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await bekle(100); }
  if (window.PptxGenJS) { var n0 = window.__pptx.length; try { await X.ic('exportPptx(null)'); if (window.__pptx.length === n0) await X.ic('exportPptx(null)'); } catch (e) { o.pptxHata = String(e && e.message || e); } o.pptx = window.__pptx.length > n0 ? window.__pptx[window.__pptx.length - 1] : null; }
  X.ic('saveNow(); 1'); await bekle(6000); await dur(2000);
  o.gid = GID; R.o = o;`;
const kosE = (kaynak) => { const Z = duzenek({ ink: kaynak.replace(SON_K, KANCA_K + SON_K) }), H = yeniSunucu({ senkron: true });
  return new Promise((r) => H.srv.listen(0, '127.0.0.1', r)).then(() => { let h = Z.sayfa('ok', H.srv.address().port, 0, `await sakin(); var X = window.__X, arr = function (a) { return Array.isArray(a) ? a : []; }; ${RCE}`);
    if (BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    return Z.kos('rce.html', 'rce' + Math.random().toString(36).slice(2, 7), h, ['--window-size=1280,900', '--virtual-time-budget=300000']); })
    .then((r) => { assert.ok(!r.hata, r.hata); const o = r.o; o.db = H.DB.presentation_slides.map((x) => x.content); return o; }).finally(() => { H.srv.close(); Z.temizle(); }); };
const arr0 = (a) => (Array.isArray(a) ? a : []);
const rcePptx = (b64) => { const z = unzip(Buffer.from(b64, 'base64')), al = (re) => Object.keys(z).filter((k) => re.test(k)).map((k) => xmlMetin(z[k])).join('\n');
  return { asetat: al(/^ppt\/slides\/slide\d+\.xml$/), not: al(/^ppt\/notesSlides\/notesSlide\d+\.xml$/) }; };
if (!CHROME) console.log('  ATLANDI  RC-01 uçtan uca basım Chrome (gerçek Chrome yok). Bu test GEÇTİ sayılmadı.');
else test('RC-01 uçtan uca basım: araştırma yanıtı → kurgu → printDeck → PDF yazdırma kutusu → gerçek PPTX → hesap kaydı; altı düzende (şema, şemadan listeye düşüş, numaralı liste, 5 adım, iki kolon, zaman) çelişkili ifade hiçbir çıktıda yok, panelde asetat başına CONTENT_DROPPED, kayıtta yalnız celisG içinde; kalan adım numaraları değişmez; asetat yüzeyinde teknik etiket yok; mutasyon (ortak süzgeç kaldırılır) ifadeyi basılmış çıktıya geri getirir', async () => {
  const kaynak = read('js/acadex-ink.js'), C = new RegExp(RCE_C), o = await kosE(kaynak), BAS = RCE_SV.slides.map((s) => s.title);
  const sl = BAS.map((t) => o.sl.find((s) => s.t === t)); sl.forEach((s, i) => assert.ok(s, 'basılmış destede asetat yok: ' + BAS[i] + ' · ' + JSON.stringify(o.sl.map((x) => x.t))));
  assert.ok(o.kurgu.every((s) => !C.test(arr0(s.b).join(' ') + s.notes)), 'kurgu ekranında çelişkili ifade');
  for (const s of o.sl) { assert.doesNotMatch(s.yazi + '\n' + s.html, C, s.t + ': basılmış asetatta'); assert.doesNotMatch(s.notes, C, s.t + ': konuşmacı notunda'); assert.doesNotMatch(s.yazi + s.html, /unverified|doğrulanmadı|contradict|çelişkili/i, s.t + ': asetat yüzeyinde teknik etiket'); }
  sl.forEach((s) => assert.equal(s.celisG, 1, s.t + ': çıkan kaydı (celisG)'));
  const pan = o.qa.filter((q) => /contradict/.test(q[1])); assert.equal(pan.length, 6, 'panelde asetat başına bir CONTENT_DROPPED: ' + JSON.stringify(o.qa)); assert.equal(new Set(pan.map((q) => q[0])).size, 6); assert.ok(pan.every((q) => C.test(q[1])), 'panel satırı çıkan ifadeyi adıyla söyler');
  assert.ok(o.pdf && o.pdf.length > 200, 'PDF yazdırma kutusu dolu'); assert.doesNotMatch(o.pdf, C, 'PDF yazdırma kutusunda'); assert.doesNotMatch(o.pdf, /unverified|contradict/i, 'PDF\'te teknik etiket');
  if (!BUNDLE) console.log('  ATLANDI  RC-01 uçtan uca PPTX kısmı (pptxgenjs paketi yok; PDF ve deste denetlendi)');
  else { assert.ok(o.pptx, 'PPTX üretilmedi: ' + (o.pptxHata || '')); const p = rcePptx(o.pptx); assert.ok(p.asetat.length > 200, 'PPTX asetat metni'); assert.doesNotMatch(p.asetat, C, 'PPTX asetat XML\'inde'); assert.doesNotMatch(p.not, C, 'PPTX not XML\'inde'); assert.doesNotMatch(p.asetat, /unverified|contradict/i, 'PPTX asetatında teknik etiket'); }
  const say = (s, re) => (s.yazi.match(re) || []).length;
  assert.ok(/Step 1/.test(sl[2].yazi) && /Step 3/.test(sl[2].yazi) && !/Step 2/.test(sl[2].yazi), 'numaralı liste: boşluk görünür, yeniden numaralandırma yok: ' + sl[2].yazi);
  assert.ok(/Step 1/.test(sl[0].yazi) && /Step 3/.test(sl[0].yazi) && !/Step 2/.test(sl[0].yazi + sl[0].notes), 'şema (Mermaid yoksa süreç listesi yedeği): Step 3 etiketi korunur, boşluk görünür: ' + JSON.stringify([sl[0].lay, sl[0].yazi]));
  assert.ok(['Discard results outside the accepted range', 'Check the instrument calibration', 'Record the valid results', 'Review the record'].every((x) => sl[3].yazi.includes(x)) && !/Step 5|Archive/.test(sl[3].yazi + sl[3].notes), '5 adım: kalan dört adım basılı, çelişkili beşinci yok (ardışık 1–4 etiketi liste numarasına sadeleşebilir: bilgi kaybı yok): ' + JSON.stringify([sl[3].lay, sl[3].yazi]));
  assert.ok(/Records each run/.test(sl[4].yazi) && /Archives nightly/.test(sl[4].yazi) && /Discard results outside the range/.test(sl[4].yazi), 'iki kolon: kalan üç madde basılı');
  assert.ok(/2019/.test(sl[5].yazi) && /2021/.test(sl[5].yazi) && /2022/.test(sl[5].yazi) && !/2020/.test(sl[5].yazi), 'zaman: kalan üç olay, çelişkili 2020 yok');
  assert.equal(say(sl[1], /Step 1/g), 0, 'şemadan listeye düşüş: çelişkili Step 1 yok');
  assert.ok(o.db.length > 0, 'hesaba kayıt yazılmadı'); const dbJ = JSON.stringify(o.db.map((c) => Object.assign({}, c, { celisG: undefined })));
  assert.doesNotMatch(dbJ, C, 'kayıtta çelişkili ifade yalnız celisG içinde olmalı'); assert.equal(o.db.reduce((n, c) => n + arr0(c.celisG).length, 0), 6, 'kayıtta altı celisG (Acadia paneli yeniden yüklenince de)');
  assert.ok(!o.gid.some((g) => /toplu_onar|asetat_uret|iddia_dogrula|kanit_ara/.test(g)), 'teslim öncesi model işi yok (RC §5): ' + JSON.stringify(o.gid));
  if (process.env.RC_DOK) console.log('RCE ' + JSON.stringify({ asetat: o.sl.map((s) => [s.t, s.lay, s.celisG]), panel: pan.length, pdf: o.pdf.length, pptx: !!o.pptx, db: o.db.length, gid: o.gid }));
  const m = await kosE(degis(kaynak, 'filter(function (i) { return celI.indexOf(i) < 0; })', 'filter(function (i) { return true; })'));
  const mGor = m.sl.filter((s) => C.test(s.yazi + '\n' + s.html + '\n' + s.notes)).length;
  if (process.env.RC_DOK) console.log('RCE mutasyon ' + JSON.stringify({ asetat: mGor, pdf: C.test(m.pdf || ''), pptx: m.pptx ? C.test(rcePptx(m.pptx).asetat + rcePptx(m.pptx).not) : null }));
  assert.ok(mGor >= 4 && C.test(m.pdf || ''), 'mutasyon ısırmadı: ' + mGor + ' asetat, PDF ' + C.test(m.pdf || ''));
});

summary();
