/* ==========================================================================
   ACADEX — HEDEFLİ DİYAGRAM VE ACADIA ONARIMI (tests/sunum-hedefli-sema.js)

   NEDEN VAR (17.12.2026): Student First canlı pilotunda mimari destesinin şemasında modelin geçerli 6 düğümünden ikisi (API Gateway, Event Store)
   çizimde hiçbir oka bağlanmadan boşta kaldı; neden söylenmiyordu, Acadia önerisi yoktu. Kenar kararı yalnız "iki uç aynı cümlede geçiyor mu"
   sözcük ölçütüyleydi. Finans destesinde formüldeki sabit "1" doğrulanmamış SAYI sayıldı, boş "Result" hücreleri ve kaynakça için Acadia işi yoktu.
     HS-01  kenar kararı sunucunun BAĞLAMSAL anlam denetiminden (g.kanit): ok → çizilir (aynı cümle şart değil); yok/celiskili → çizilmez (aynı cümlede
            geçse de); süreç/döngü yapısı kararı aşmaz. Karar yoksa sözcük ölçütü yedektir ve neden 'dogrulanmadi' (desteksiz denmez).
     HS-02  bağı kalmayan bileşen kesikli çizilir ve açıklama satırı nedenini söyler (TR/EN); ilişki uydurulmaz.
     HS-03  Mermaid: etiket zemini opak, uzun kenar etiketi iki satır (oklarla çakışma/kırpılma).
     HS-04  Acadia şema yeniden kurma (imSemaKur): denetimde desteklenen kenar geri gelir, desteksiz/çelişkili bileşen çıkar; doğrulanamayan kalır.
     HS-05  formül sabiti (0/1/2) sayı iddiası değil; gerçek değer taşıyan satır sayı kalır.
     HS-06  boş Result hücresi yalnız aynı satırdan (kopya ya da güvenli hesap); harf/karışık birim → hiçbir şey.
     HS-07  kaynakça yalnız destenin kaynak kaydından; kaynak yoksa iş yok; zaten varsa iş yok.
     HS-09  Student First: denetim açıklaması asetat yüzeyine yazılmaz (dgNot konmaz, çıkarılan bileşen nota yazılmaz); kullanıcının istediği bileşen
            (not/konu kök özeti) şemadan çıkarılmaz, iş kısmi kalır.
     HS-08  sunucu: diyagram kenarı anlam denetiminde iddia; engine.anlam.saglayici yanıtı GERÇEKTEN verenden (Gemini 503 → Groq ise "groq").
   NE SINAMAZ: saf Node (ağ/model/Chrome yok). Gerçek editör ve PDF/PPTX kanıtı rapordaki yeniden oynatmadadır.
   Çalıştırma:  node tests/sunum-hedefli-sema.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); return src.replace(a, () => b); };

/* sözcük kökü taklidi: küçük harf, ≥3 harf; eşleşme ilk 5 harf (gerçek idKokler/kokEs'in yerine; burada sınanan karar mantığıdır) */
const STUB = `var arr = function (a) { return Array.isArray(a) ? a : []; };
  var idKokler = function (t) { return String(t || '').toLowerCase().split(/[^a-zçğıöşü0-9]+/).filter(function (w) { return w.length >= 3; }); };
  var kokEs = function (a, b) { return a.slice(0, 5) === b.slice(0, 5); };
  var deck = { lang: 'en' }; var onDil = function (d) { return d && d.lang === 'en' ? 1 : 0; };
  `;
const SUREC_SATIR = cut(ink, '  var SUREC = ', '\n') + '\n';
const dgKur = (src) => new Function(STUB + SUREC_SATIR + cut(src, '  var DG_DONGU', '  var dgZincir') + cut(src, '  var dgIliski = function', '  /* diyagram şeritlerinin SVG') +
  cut(src, '  var imSemaKur = function', '  /* ağ (yalnız onaylı') + '; return { dgIliski: dgIliski, dgKod: dgKod, dgEtiket: dgEtiket, dgKopuk: dgKopuk, dgNotMetin: dgNotMetin, imSemaKur: imSemaKur };')();
const G = dgKur(ink);
const N6 = ['API Gateway', 'Producers', 'Message Broker', 'Topics and Queues', 'Event Store', 'Consumers'];
const E6 = [[0, 1, 'routes request'], [1, 2, 'publishes event'], [2, 3, 'organizes streams'], [3, 5, 'delivers message'], [2, 4, 'persists log']];
const B6 = ['Producers publish events to the message broker.', 'The message broker organizes streams into topics and queues.', 'Topics and queues deliver each message to consumers.'];
const T6 = 'Core Components Interacting Within the Event-Driven Architecture';

test('HS-01a karar yokken sözcük ölçütü yedektir: aynı cümlede geçmeyen iki kenar düşer, neden "dogrulanmadi" (desteksiz denmez)', () => {
  const r = G.dgIliski({ nodes: N6, edges: E6 }, T6, B6, '', []);
  assert.equal(r.tur, 'kismi'); assert.equal(r.E.length, 3);
  assert.deepEqual(r.D.map((z) => [z.a, z.b, z.neden]), [[0, 1, 'dogrulanmadi'], [2, 4, 'dogrulanmadi']]);
});
test('HS-01b sunucu kararı bağlamsal: ok olan kenar aynı cümlede geçmese de çizilir; yok olan aynı cümlede geçse de çizilmez', () => {
  const r = G.dgIliski({ nodes: N6, edges: E6, kanit: { 0: 'yok', 4: 'ok', 1: 'ok', 2: 'ok', 3: 'ok' } }, T6, B6, '', []);
  assert.deepEqual(r.E.map((e) => e[0] + '>' + e[1]), ['1>2', '2>3', '3>5', '2>4']);
  assert.deepEqual(r.D, [{ a: 0, b: 1, l: 'routes request', neden: 'kanit' }]);
  const r2 = G.dgIliski({ nodes: N6, edges: E6, kanit: { 1: 'celiskili' } }, T6, B6, '', []);
  assert.ok(r2.D.some((z) => z.a === 1 && z.b === 2 && z.neden === 'celiskili'), 'aynı cümlede geçen ama çelişkili kenar düşer');
});
test('HS-01c süreç/döngü başlığı kenarın "çelişkili" kararını aşmaz (döngü başlıklı 5 düğüm)', () => {
  const N = ['Order Placed', 'Payment', 'Inventory', 'Shipping', 'Order Status Update'], E = [[0, 1, 'a'], [1, 2, 'b'], [2, 3, 'c'], [3, 4, 'd'], [4, 0, 'e']];
  const r = G.dgIliski({ nodes: N, edges: E, kanit: { 4: 'celiskili' } }, 'Order Fulfillment Loop', [], '', []);
  assert.equal(r.E.length, 4); assert.equal(r.D[0].neden, 'celiskili');
  assert.equal(G.dgIliski({ nodes: N, edges: E }, 'Order Fulfillment Loop', [], '', []).tur, 'dongu', 'karar yoksa D01 aynen');
  const M = dgKur(degis(ink, "return yapi('dongu');", "return { tur: 'dongu', E: E, dusen: 0 };"));
  assert.equal(M.dgIliski({ nodes: N, edges: E, kanit: { 4: 'celiskili' } }, 'Order Fulfillment Loop', [], '', []).E.length, 5, 'mutasyon: döngü kararı aşarsa çelişkili ok çizilir');
});
test('HS-01d mutasyon: sunucu kararı okunmazsa ok kenar düşer, yok kenar çizilir', () => {
  const M = dgKur(degis(ink, "if (v === 'ok') return true; if (v === 'yok' || v === 'celiskili')", "if (false) return true; if (false)"));
  const r = M.dgIliski({ nodes: N6, edges: E6, kanit: { 0: 'yok', 4: 'ok', 1: 'ok', 2: 'ok', 3: 'ok' } }, T6, B6, '', []);
  assert.ok(!r.E.some((e) => e[0] === 2 && e[1] === 4), 'karar okunmayınca ok kenar sözcük ölçütüyle düşer');
});

test('HS-02 kopan bileşen kesikli; açıklama nedeni söyler (TR/EN); bağı kalan bileşen kesikli değil', () => {
  const r = G.dgIliski({ nodes: N6, edges: E6 }, T6, B6, '', []), K = G.dgKopuk(6, r.E, r.D);
  assert.deepEqual(K, [0, 4]);
  const kod = G.dgKod({ nodes: N6, edges: r.E, kesik: K });
  assert.match(kod, /classDef dgk stroke-dasharray/); assert.match(kod, /class n0,n4 dgk/);
  assert.match(G.dgNotMetin(N6, r.D, K, true), /^Dashed components \(API Gateway, Event Store\): their links could not be checked against the sources/);
  assert.match(G.dgNotMetin(N6, [{ a: 0, b: 1, neden: 'kanit' }], [0], false), /^Kesikli bileşenler \(API Gateway\)/);
  assert.match(G.dgNotMetin(N6, [{ a: 0, b: 1, neden: 'celiskili' }], [0], true), /conflict with/);
  assert.deepEqual(G.dgKopuk(6, [[0, 2], [2, 4]], [{ a: 0, b: 1 }]), [1], 'yalnız gerçekten bağı kalmayan uç');
  const M = dgKur(degis(ink, "(KS.length ? '\\n  classDef dgk", "(false ? '\\n  classDef dgk"));
  assert.doesNotMatch(M.dgKod({ nodes: N6, edges: r.E, kesik: K }), /dgk/, 'mutasyon: kesikli çerçeve kalkar');
});

test('HS-03 Mermaid: opak etiket zemini, uzun etiket iki satır (sözcük bölünmez), kısa etiket aynen', () => {
  const init = cut(ink, '  var MMD_INIT = ', '\n');
  assert.match(init, /edgeLabelBackground/); assert.match(init, /\.edgeLabel rect\{opacity:1 !important;fill:#ffffff !important\}/);
  assert.equal(G.dgEtiket('organizes streams'), 'organizes<br/>streams');
  assert.equal(G.dgEtiket('persists log'), 'persists log');
  assert.equal(G.dgEtiket('supercalifragilistic'), 'supercalifragilistic');
  assert.match(G.dgKod({ nodes: N6, edges: [[1, 2, 'publishes event']] }), /n1 -->\|publishes<br\/>event\| n2/);
  assert.match(cut(ink, '  var dgHazirla', '\n  var '), /mmdOlcek/, 'yön seçimi ölçekle');
});

test('HS-04 imSemaKur: desteklenen kenar geri gelir, desteksiz bileşen çıkar ve adıyla söylenir, doğrulanamayan kenar kesikli kalır', () => {
  const r = G.dgIliski({ nodes: N6, edges: E6 }, T6, B6, '', []);
  const e = { dgKod: { nodes: N6, edges: r.E, yon: 'LR' } };
  const y = G.imSemaKur(e, [{ a: 0, b: 1, l: 'routes request', neden: 'kanit', karar: 'yok' }, { a: 2, b: 4, l: 'persists log', neden: 'dogrulanmadi', karar: 'ok' }]);
  assert.deepEqual(y.nodes, ['Producers', 'Message Broker', 'Topics and Queues', 'Event Store', 'Consumers']);
  assert.deepEqual(y.cikan, ['API Gateway']); assert.equal(y.geri, 1); assert.deepEqual(y.dusen, []); assert.equal(y.not, '');
  assert.ok(y.edges.some((q) => q[0] === 1 && q[1] === 3 && q[2] === 'persists log'), 'Message Broker → Event Store yeniden numaralı');
  const y2 = G.imSemaKur(e, [{ a: 0, b: 1, l: 'routes request', neden: 'dogrulanmadi', karar: null }, { a: 2, b: 4, l: 'persists log', neden: 'dogrulanmadi', karar: null }]);
  assert.equal(y2.nodes.length, 6, 'doğrulanamayan bileşen silinmez'); assert.deepEqual(y2.kesik, [0, 4]); assert.match(y2.not, /could not be checked/);
});

const UY = new Function(cut(ink, '  var UY_SIRA', '\n') + cut(ink, '  var uyTemiz = function', '\n') + cut(ink, '  var UY_FORMUL', '  /* #90 §9') + '; return uySayili;');
test('HS-05 formül sabiti sayı iddiası değil; gerçek değerli satır sayı kalır', () => {
  const f = UY(ink);
  assert.equal(f('PV = C × [1 − (1+r)⁻ⁿ] ÷ r for payments at year-end'), false);
  assert.equal(f('NPV = Σ CF / (1+r)^t'), false);
  assert.equal(f('Lease: 4 × 24,000 EUR, PV = 81,293 EUR at 7%'), true);
  assert.equal(f('PV = 24,000 EUR × [1 − (1 + 0.07)^−4] / 0.07'), true, 'gerçek değer kalır');
  assert.equal(f('Growth rose from 1% to 2% in 2021'), true, 'formül olmayan satırdaki 1 sayıdır');
  const M = new Function(cut(ink, '  var UY_SIRA', '\n') + cut(ink, '  var uyTemiz = function', '\n') + degis(cut(ink, '  var UY_FORMUL', '  /* #90 §9'), 'var t = uyFormulSabit(uyTemiz(l)', 'var t = (uyTemiz(l)') + '; return uySayili;')();
  assert.equal(M('PV = C × [1 − (1+r)⁻ⁿ] ÷ r for payments at year-end'), true, 'mutasyon: sabit yine sayı sayılır');
});

const HC = (src) => new Function('var arr = function (a) { return Array.isArray(a) ? a : []; };' + cut(src, '  var akSayi = function', '  var akDegerler = function') + cut(src, '  var HC_BAS', '  var imHucre = function') + '; return { hcTuret: hcTuret, HC_BAS: HC_BAS };')();
test('HS-06 boş sonuç hücresi yalnız aynı satırdan: kopya, güvenli hesap; harf ve karışık birim → yok', () => {
  const H = HC(ink);
  assert.deepEqual(H.hcTuret('PV = 85,000 EUR', true), { v: '85,000 EUR', tur: 'kopya' });
  assert.deepEqual(H.hcTuret('85,000.00 EUR', true), { v: '85,000.00 EUR', tur: 'kopya' });
  assert.deepEqual(H.hcTuret('24,000.00 EUR × 3.3872', true), { v: '81,292.80 EUR', tur: 'hesap' });
  assert.equal(H.hcTuret('Lease paid at the end of each year; taxes excluded', true), null);
  assert.equal(H.hcTuret('PV of lease = C × [1 − (1 + r)^−n] / r', true), null, 'simgeli formül hesaplanmaz');
  assert.equal(H.hcTuret('100 USD + 50 EUR', true), null, 'karışık birim');
  assert.equal(H.hcTuret('', true), null);
  assert.ok(H.HC_BAS.test('Result') && H.HC_BAS.test('Sonuç') && !H.HC_BAS.test('Working') && !H.HC_BAS.test('Score') && !H.HC_BAS.test('Valuation'), 'yalnız sonuç sütunu (Türkçe ç dahil)');
  const M = HC(degis(ink, "if (b.length <= 1 && !/\\p{L}/u.test(", "if (!/\\p{L}/u.test("));
  assert.ok(M.hcTuret('100 USD + 50 EUR', true), 'mutasyon: birim denetimi kalkınca karışık birim toplanır');
});

test('HS-07 kaynakça yalnız deck.kaynaklar; kaynak yoksa ya da kaynakça varsa iş yok; HEP onaylı; not doğrulama iddia etmez', () => {
  const blok = cut(ink, '  var imKaynakca = function', '  var imIsFark = function');
  const K = new Function('kyHash', 'onDil', 'pqT', 'arr', 'newSlide', 'refsSatir', 'yaziFit', blok + '; return { imKaynakca: imKaynakca, uyg: imKaynakcaUygula };')(
    (s) => String(s).length + ':' + String(s).slice(0, 40), (d) => d.lang === 'en' ? 1 : 0, (a, b) => b, (a) => Array.isArray(a) ? a : [],
    (k, t, b) => ({ lay: k, t, b, els: [] }), (K) => K.map((k, i) => '[' + (i + 1) + '] ' + (k.apa || k.url)), () => 0);
  const d = { lang: 'en', butunluk: { sentetik: true }, kaynaklar: [{ sid: 'w1', apa: 'A. (n.d.). X. https://a.org/x', url: 'https://a.org/x' }, { sid: 'w2', url: 'javascript:alert(1)' }], slides: [{ lay: 'cover' }, { lay: 'list' }, { lay: 'end' }] };
  const p = K.imKaynakca(d, { code: 'REFS_MISSING' });
  assert.equal(p.onay, 1); assert.equal(p.K.length, 1, 'yalnız http(s) adresli kayıt');
  assert.ok(K.uyg(d, p)); assert.equal(d.slides[2].lay, 'refs'); assert.equal(d.slides[3].lay, 'end', 'kapanıştan önce');
  assert.match(d.slides[2].notes, /does not verify individual figures/); assert.match(d.slides[2].notes, /fictional inputs/);
  assert.equal(K.imKaynakca(d, {}), null, 'kaynakça varken iş yok');
  assert.equal(K.imKaynakca({ lang: 'en', kaynaklar: [], slides: [{ lay: 'list' }] }, {}), null, 'kaynak yoksa iş yok (uydurma kaynak yok)');
  const d2 = { lang: 'tr', kaynaklar: d.kaynaklar, slides: [{ lay: 'list' }] }, p2 = K.imKaynakca(d2, {}); d2.kaynaklar = [{ sid: 'w9', url: 'https://b.org' }];
  assert.equal(K.uyg(d2, p2), false, 'kayıt değiştiyse bayat iş uygulanmaz');
});

test('HS-08a sunucu: diyagram kenarı anlam denetiminde iddia; karar s.diagram.kanit[kenar] (ok | yok | celiskili)', () => {
  assert.match(SRV, /const SEMA_KURAL = 'A CLAIM starting "Diagram relation"/);
  assert.match(SRV, /if \(tur === "e"\) \{ const D = s && s\.diagram; if \(D\) \(D\.kanit = D\.kanit \|\| \{\}\)\[c\.bi\] = r\.v === "ok" \? "ok" : celis \? "celiskili" : "yok";/);
});
test('HS-08b sunucu: engine.anlam.saglayici yanıtı veren sağlayıcıdan; yanıt yoksa null (bağlam kipinden türetilmez)', () => {
  const yd = cut(SRV, '    const yardim = async (gorev: string', '    const n = Math.max(3');
  assert.match(yd, /if \(g\.ok\) return Object\.assign\(g, \{ saglayici: "groq" \}\);/);
  assert.equal((yd.match(/saglayici: "gemini", model: mdl/g) || []).length, 2, 'iki Gemini dönüşü de işaretli');
  assert.match(SRV, /if \(gv\.ok && \(gv as any\)\.saglayici\) \(meaning as any\)\.yanitlayan = \(gv as any\)\.saglayici;/);
  assert.match(SRV, /anlam: \{ saglayici: \(meaning as any\)\.atlandi \|\| !\(meaning as any\)\.yanitlayan \? null : \(meaning as any\)\.yanitlayan, \.\.\.meaning \}/);
  assert.doesNotMatch(SRV, /anlam: \{ saglayici: [^}]*genisBaglam \? "gemini"/, 'eski etiket (genisBaglam → "gemini") kalmadı');
  const Y = new Function('const geminiYok = async () => ({ ok: false }); ' +
    'return async function (gv) { const meaning = {}; if (gv.ok && gv.saglayici) meaning.yanitlayan = gv.saglayici; return meaning.atlandi || !meaning.yanitlayan ? null : meaning.yanitlayan; };')();
  return Promise.all([Y({ ok: true, saglayici: 'groq' }), Y({ ok: false })]).then(([a, b]) => { assert.equal(a, 'groq'); assert.equal(b, null); });
});
test('HS-08c sağlayıcı zinciri değişmedi: Gemini Flash-Lite birincil, Groq 120B yedek, yeni sağlayıcı yok', () => {
  assert.match(SRV, /const ID_MODEL = "openai\/gpt-oss-120b"/);
  assert.ok(!/openrouter|api\.openai\.com|ollama|anthropic\.com/i.test(SRV), 'yeni sağlayıcı yok');
});

const BVK = cut(ink, '  var BV_DOLGU', '\n') + cut(ink, '  var bvKokAl = function', '\n') + cut(ink, '  var bvKat = function', '\n') + cut(ink, '  var bvK = function', '\n');
test('HS-09a istenen bileşen (not kök özetinde) şemadan çıkarılmaz, kısmi kalır; istenmeyen bileşen çıkar', () => {
  const ist = new Function(STUB + BVK + cut(ink, '  var imIstenen = function', '  var imSemaKur = function') + '; return imIstenen;')();
  const d = { butunluk: { notKok: ['show', 'compo', 'produ', 'messa', 'broke', 'topic', 'queue', 'consu', 'even', 'stor', 'api', 'gatew', 'flow', 'diagr'] } };
  assert.equal(ist(d, 'API Gateway'), true); assert.equal(ist(d, 'Event Store'), true); assert.equal(ist(d, 'Order Status Update'), false); assert.equal(ist({}, 'API Gateway'), true, 'RC-05: kayıtta istek bilgisi yoksa (eski deste) bileşen istenmiş sayılır, çıkarılmaz');
  const eskiK = { butunluk: { istekBolum: [{ ad: 'API Gateway and Event Store', kok: ['api', 'gatew'], zor: [] }] } };
  assert.equal(ist(eskiK, 'API Gateway'), true, 'RC-05 Codex: yalnız istekBolum olan eski kayıt'); assert.equal(ist(eskiK, 'Event Store'), true); assert.equal(ist(eskiK, 'Order Status Update'), false, 'istenmeyen bileşen yine çıkabilir');
  const r = G.dgIliski({ nodes: N6, edges: E6 }, T6, B6, '', []), e = { dgKod: { nodes: N6, edges: r.E, yon: 'LR' } };
  const y = G.imSemaKur(e, [{ a: 0, b: 1, l: 'routes request', neden: 'kanit', karar: 'yok' }, { a: 2, b: 4, l: 'persists log', neden: 'dogrulanmadi', karar: 'ok' }], (n) => ist(d, n));
  assert.deepEqual(y.cikan, []); assert.deepEqual(y.korunan, ['API Gateway']); assert.equal(y.nodes.length, 6, 'kapsam korunur');
  assert.equal(y.dusen.length, 1, 'bulgu kalır → tam onarım sayılmaz'); assert.deepEqual(y.kesik, [0]);
  assert.deepEqual(G.imSemaKur(e, [{ a: 0, b: 1, l: 'x', neden: 'kanit', karar: 'yok' }]).cikan, ['API Gateway'], 'denetleyici verilmezse eski kural');
});
test('HS-09b denetim açıklaması asetat yüzeyinde değil: fromResearch dgNot koymaz, imSemaUygula nota yazmaz; Acadia satırı adıyla söyler', () => {
  assert.doesNotMatch(ink, /s\.data\.dgNot = dgNotMetin\(/);
  const u = cut(ink, '  var imSemaUygula = function', '  /* ================= HEDEFLİ ONARIM (17.12) · hesaplanabilir');
  assert.doesNotMatch(u, /sz\.notes =/);
  assert.match(cut(ink, '  var imSemaHazirla', '  var imSemaSatir'), /isteğinde geçen bileşen kaldırılmaz \(kapsam korunur\)/);
  assert.match(cut(ink, 'var NK = (bvKat(', '\n'), /b\.notKok = NK/);
});

summary();
