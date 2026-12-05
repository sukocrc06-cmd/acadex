/* ==========================================================================
   ACADEX — #85 SUNUM ÇEKİRDEĞİ (tests/sunum-85-cekirdek.js)

   NEDEN VAR (04.12.2026, #85): canlı destelerde içerik dönüştürmede kayboluyordu.
   - tek KPI siliniyordu (3 sayı şartı),
   - 6 olaylı zaman çizelgesi 4'te kesiliyordu,
   - 10,10,10 grafiği "düz" sayılıp atılıyordu,
   - "20 398 MW" 20 ve 398 diye bölünüyordu,
   - "%?" yer tutucusu ekrana çıkıyordu,
   - başlık "4 hata" deyip 3 madde gösteriyordu,
   - istenen diyagram fotoğrafa ya da listeye dönüyordu.
   Acadia 5/5 öneriyi simetrik sözcük sayımıyla reddediyordu; düzen tekrarı, not tekrarı ve sahipsiz atıf için gerçek bir eylem yoktu.
   Bu dosya davranışı sınar. Taklit model yalnız entegrasyon kanıtıdır, gerçek model kalitesini kanıtlamaz.
   A: gerçek Deno.serve + Gemini/Groq/Tavily taklidi · B: istemci saf parçaları (Node) · C: gerçek Chrome (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-85-cekirdek.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };

/* ---- sentetik kaynaklar: her sayı kaynakta yazıldığı biçimde geçer ---- */
const KAYNAK = [
  { url: 'https://www.enerji.gov.tr/gunes', title: 'Güneş enerjisi kurulu gücü', content: 'Türkiye güneş kurulu gücü 2024 sonunda 20 398 MW oldu.',
    raw_content: 'Türkiye güneş kurulu gücü 2024 sonunda 20 398 MW oldu. Kurulu güç 2019 yılında 5 995 MW, 2020 yılında 6 667 MW, 2021 yılında 7 816 MW, 2022 yılında 9 425 MW, 2023 yılında 12 425 MW idi. ' +
      'Üç bölgede yeni lisans payı sırasıyla 10, 10 ve 10 olarak açıklandı. Güneş ışığı panelde elektriğe dönüşür, invertör akımı çevirir ve elektrik şebekeye verilir. ' +
      'Kurulumda yapılan dört yaygın hata arasında yanlış eğim, gölgelenme ve kablo kesitinin küçük seçilmesi sayılır.', score: 0.9, published_date: '2025-02-01' },
  { url: 'https://www.epdk.gov.tr/rapor', title: 'Lisanssız üretim raporu', content: 'Lisanssız üretim payı %17,5 oldu.',
    raw_content: 'Lisanssız üretim payı %17,5 oldu. Rapor bölgeleri Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu, Güneydoğu ve Trakya olarak sayar.', score: 0.8, published_date: '2025-01-10' }];
const ARAMA = { queries: ['güneş enerjisi kurulu güç Türkiye', 'lisanssız güneş üretimi'], en: 'solar capacity Turkey' };
const YAZAR = { title: 'Güneş enerjisi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Kurulu güç', kind: 'stat', stats: [{ value: '20 398 MW', label: 'güneş kurulu gücü (2024)' }], bullets: [], notes: 'Kurulu güç 2024 sonunda yirmi bin megavatı aştı.', src: [1] },
  { title: 'Gelişim', kind: 'time', bullets: ['2019: 5 995 MW', '2020: 6 667 MW', '2021: 7 816 MW', '2022: 9 425 MW', '2023: 12 425 MW', '2024: 20 398 MW'], notes: 'n', src: [1] },
  { title: 'Bölgesel lisans payı', kind: 'chart', bullets: ['Üç bölgede pay eşit.', 'Bölgeler aynı düzeyde.'], chart: { type: 'bar', labels: ['A', 'B', 'C'], values: [10, 10, 10], unit: 'pay' }, notes: 'n', src: [1] },
  { title: 'Bölgeler', kind: 'table', bullets: ['Bölgeler'], table: { headers: ['Bölge', 'K1', 'K2', 'K3', 'K4', 'K5'], rows: ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu', 'Trakya'].map((b) => [b, 'var', 'var', 'yok', 'var', 'yok']) }, notes: 'n', src: [2] },
  { title: 'Lisanssız pay', kind: 'list', bullets: ['Lisanssız üretim payı %17,5 oldu.', 'Gelecek yıl payı %? olacak.', 'Bölgeler arasında fark sürüyor.'], notes: 'n', src: [2] },
  { title: 'Akış', kind: 'diagram', bullets: ['Elektrik güneşten şebekeye dört adımda gelir.'], diagram: { nodes: ['Güneş ışığı', 'Panel', 'İnvertör', 'Şebeke'], edges: [[0, 1, ''], [1, 2, ''], [2, 3, '']], dir: 'LR' }, notes: 'n', src: [1] },
  { title: 'Kurulumda 4 yaygın hata', kind: 'list', bullets: ['Yanlış eğim seçilir.', 'Gölgelenme hesaba katılmaz.', 'Kablo kesiti küçük seçilir.'], notes: 'n', src: [1] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const kos = async (govde, o) => {
  o = o || {}; const say = { gYaz: 0, gDiger: 0, qYaz: 0, qDiger: 0, tavily: 0 };
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' }, o.env || {});
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return { ok: true, status: 200, json: async () => ({ results: KAYNAK }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join('');
      if (/SOURCES:/.test(us)) { say.gYaz++; return o.gemini ? o.gemini(us) : gm(JSON.stringify(o.yazar || YAZAR)); }
      say.gDiger++; return /web research/i.test((g.systemInstruction && g.systemInstruction.parts[0].text) || '') ? gm(JSON.stringify(ARAMA)) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) { say.qDiger++; return gq(JSON.stringify(ARAMA)); }
    if (!/SOURCES:/.test(us)) { say.qDiger++; return gq('{}'); }
    say.qYaz++; return gq(JSON.stringify(o.yazar || YAZAR));
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', topic: 'Türkiye güneş enerjisi', slideCount: 9, contentCount: 7, tone: 'academic', language: 'tr', meaningCheck: false, expandNotes: false }, govde || {})) }));
    return { status: x.status, j: await x.json(), say }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const bul = (j, t) => j.slides.find((s) => s.title.indexOf(t) === 0);

/* =============================== A · sunucu =============================== */
let A1 = null;
test('A1 kayıpsız dönüşüm: tek KPI, 6 olay, 10-10-10 grafiği, 8×6 tablo, diyagram korunur; "%?" veri yok olur; başlıktaki sayı madde sayısına iner; plan kaydı ve ölçüm döner', async () => {
  const r = await kos(); A1 = r.j; assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const st = bul(r.j, 'Kurulu güç'); assert.ok(st && st.kind === 'stat', 'tek KPI asetatı kaldı: ' + JSON.stringify(st)); assert.equal(st.stats.length, 1); assert.equal(st.stats[0].value, '20 398 MW');
  const tm = bul(r.j, 'Gelişim'); assert.equal(tm.kind, 'time'); assert.equal(tm.bullets.length, 6, '6 olay 6 kalır');
  const ch = bul(r.j, 'Bölgesel'); assert.ok(ch && ch.kind === 'chart' && ch.chart && ch.chart.values.length === 3, 'eşit değerli geçerli grafik atılmaz: ' + JSON.stringify(ch && ch.kind));
  const tb = bul(r.j, 'Bölgeler'); assert.equal(tb.kind, 'table'); assert.ok(tb.table.rows.length >= 6 && tb.table.headers.length === 6, tb.table.rows.length + 'x' + tb.table.headers.length);
  const ls = bul(r.j, 'Lisanssız'); assert.ok(!ls.bullets.some((b) => /%\s?\?/.test(b)), 'yer tutucu ekrana çıkmaz'); assert.ok(ls.bullets.some((b) => /veri yok/.test(b))); assert.ok(r.j.engine.kayip.yerTutucu >= 1);
  const dg = bul(r.j, 'Akış'); assert.equal(dg.kind, 'diagram'); assert.deepEqual(dg.diagram.nodes, ['Güneş ışığı', 'Panel', 'İnvertör', 'Şebeke']);
  const hata = r.j.slides.find((s) => /yaygın hata/.test(s.title)); assert.ok(/^Kurulumda 3 yaygın hata/.test(hata.title), hata.title); assert.ok(r.j.engine.kayip.baslikSayi >= 1);
  assert.ok(r.j.slides.every((s) => s.plan && /^p\d+$/.test(s.plan.id) && s.plan.tur === s.kind), 'her asetatın plan kaydı: kalıcı id + son tür');
  assert.equal(r.j.engine.surum, +(SRV_K.match(/const SUNUM_SURUM = (\d+);/) || [])[1]);      /* #86: sürüm tek yerden (B3 el sıkışması) */ assert.ok(r.j.engine.zaman.toplam >= 0 && r.j.engine.zaman.butce >= 60000); assert.equal(r.j.engine.cagri.gemini, r.j.engine.motor === 'gemini' ? 2 : 1, '#86: Gemini motorunda arama planı + yazım'); assert.equal(r.say.qYaz, 0, 'Gemini yazdıysa Groq yazımı yok');
});
test('A2 Groq anahtarı yokken Gemini yolu çalışır (yazım + arama planı Gemini, hiç Groq çağrısı yok)', async () => {
  const r = await kos({}, { env: { GROQ_API_KEY: '' } }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));
  assert.equal(r.say.qYaz + r.say.qDiger, 0); assert.equal(r.say.gYaz, 1); assert.equal(r.j.engine.yazim.saglayici, 'gemini');
});
test('A3 iki anahtar da yoksa açık hata (no_key), model çağrısı yok', async () => {
  const r = await kos({}, { env: { GROQ_API_KEY: '', GEMINI_API_KEY: '' } }); assert.equal(r.status, 500); assert.equal(r.j.code, 'no_key'); assert.equal(r.say.gYaz + r.say.qYaz, 0);
});
test('A4 süre bütçesi: istemcinin söylediği süre (sure) sınırlanır; yanıt toplam süreyi ve bütçeyi bildirir; kısa bütçede yeni çağrı başlatılmaz', async () => {
  let r = await kos({ sure: 999999 }); assert.ok(r.j.engine.zaman.butce <= 138000, 'üst sınır'); r = await kos({ sure: 1 }); assert.equal(r.j.engine.zaman.butce, 60000, 'alt sınır');
  const yavas = () => new Promise((ok) => setTimeout(() => ok(gm(JSON.stringify(YAZAR))), 50));
  r = await kos({ sure: 60000 }, { gemini: yavas }); assert.equal(r.status, 200); assert.ok(r.j.engine.zaman.toplam < 60000);
});
test('A5 mutasyon: eski flatChart (eşit değerli her grafik düz, birime bakmadan) geri gelirse 10-10-10 grafiği düşer — A1 bunu yakalar', async () => {
  const m = derle(degis(SRV_K, 'new Set(vals).size === 1 &&\n  /^(?:|adet', 'new Set(vals).size === 1 || /^(?:|adet'));
  const r = await kos({}, { kaynak: m }); const ch = bul(r.j, 'Bölgesel'); assert.ok(!ch || ch.kind !== 'chart', 'mutasyon etkisiz');
});

/* =============================== B · istemci saf parçalar =============================== */
const ink = read('js/acadex-ink.js');
const dilim = (a, b) => { const i = ink.indexOf(a), j = ink.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim: ' + a); return ink.slice(i, j); };
test('B1 KPI ayrıştırıcı: boşluk/nokta/virgül binlik, yüzde, kat, oran, para; aralık ve iki birimli madde KPI olmaz', () => {
  const syKpi = new Function(dilim('  var SY_SAYI = ', '  var smartKind = function') + '; return syKpi;')();
  const T = [['20 398 MW kurulu güç — 2024', '20 398 MW'], ['2024 sonunda kurulu güç 116 587 MW', '116 587 MW'], ['%17,5 pay', '%17,5'], ['17.5% share in 2023', '17.5%'], ['7/24 destek', '7/24'],
    ['LTV/CAC oranı 7.2x', '7.2x'], ['12.000 TL maaş', '12.000 TL'], ['20.398 MW kurulu güç', '20.398 MW'], ['20,398 MW installed', '20,398 MW']];
  T.forEach(([x, v]) => { const k = syKpi(x); assert.ok(k, x); assert.equal(k.value, v, x); assert.ok(k.label.length > 0, x); });
  assert.equal(syKpi('%1-2 enflasyon'), null); assert.equal(syKpi('3 adımda 40% ve 50%'), null);
  /* #88 canlı güneş 6. asetatı: "%15 – %17 — İnce Film" maddesi "%15" KPI + "%17 — İnce Film Verimliliği" etiketi basılıyordu (aralığın ikinci ucu etikete kaydı).
     statsOf aralığı tek değer olarak taşır; tek değerli madde değişmez. */
  const statsOf = new Function('arr', dilim('  var statsOf = function', '  var LAY = {') + '; return statsOf;')((x) => (Array.isArray(x) ? x : []));
  assert.deepEqual(statsOf(['%15 – %17 — İnce Film Verimliliği', '%18 - %18,6 — Poly Kristal', '%20,4 — PERC Mono', '39 - 42 USD cent/Wp — Türkiye panel fiyatı']).map((z) => z.value + '|' + z.label),
    ['%15–%17|İnce Film Verimliliği', '%18–%18,6|Poly Kristal', '%20,4|PERC Mono', '39–42|USD cent/Wp — Türkiye panel fiyatı']);
  assert.ok(!statsOf(['%15 — %17 İnce Film', '%18 — %18,6 Poly']).some((z) => /^%1[78]/.test(z.label)), 'aralığın ucu etikete kaymaz');
});
test('B2 diyagram kodu yapılandırılmış düğümlerden kurulur: model kodu çalıştırılmaz, etiketteki özel karakterler atılır, kenarsız zincir sıralı bağlanır', () => {
  const f = new Function('arr', dilim('  var plTemiz = function', '  /* diyagram şeritlerinin SVG') + '; return dgKod;')((x) => (Array.isArray(x) ? x : []));
  const k = f({ nodes: ['Güneş ışığı', 'Panel"]; click x', 'Şebeke'], edges: [[0, 1, 'dönüşür'], [1, 2, '']], yon: 'LR' });
  assert.match(k, /^flowchart LR\n/); assert.ok(k.includes('n0["Güneş ışığı"]')); assert.equal(k.split('\n')[2], '  n1["Panel click x"]', 'tırnak/köşeli ayraç/; atılır: etiket metin kalır, komut olmaz'); assert.ok(k.includes('n0 -->|dönüşür| n1'));
  assert.ok(f({ nodes: ['A', 'B', 'C'] }).includes('n1 --> n2')); assert.equal(f({ nodes: ['Tek'] }), '');
});
test('B3 sürüm el sıkışması: istemci ISTEMCI_SURUM = sunucu SUNUM_SURUM; dashboard betik adresi sürümlü', () => {
  const a = +(ink.match(/var ISTEMCI_SURUM = (\d+);/) || [])[1], b = +(SRV_K.match(/const SUNUM_SURUM = (\d+);/) || [])[1];
  assert.ok(a && a === b, a + ' ≠ ' + b); assert.match(read('dashboard.html'), /js\/acadex-ink\.js\?v=\d{10,}"/);
  /* #86: önbellek etiketi sürümle biter (sürüm artıp etiket unutulursa düşer); JS ve CSS aynı etiketi taşır */
  const h = read('dashboard.html'), vj = (h.match(/js\/acadex-ink\.js\?v=(\d+)"/) || [])[1], vc = (h.match(/css\/acadex-ink\.css\?v=(\d+)"/) || [])[1];
  assert.ok(vj && vj.endsWith(String(a)), 'betik etiketi ' + vj + ' sürüm ' + a + ' ile bitmiyor'); assert.equal(vc, vj, 'CSS etiketi JS ile aynı değil');
});

/* =============================== C · gerçek Chrome =============================== */
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, " +
  "fr: function (j) { var r = fromResearch(j), oz = function () { return r.items.map(function (s) { return { k: s.k, n: arr(s.b).length, st: s.data && s.data.stats ? s.data.stats.length : 0, mmd: !!(s.data && s.data.mermaid), svg: !!(s.data && s.data.svg), plan: s.plan ? s.plan.id : null }; }); }, once = oz(); return dgHazirla(r.items).then(function () { return { once: once, sonra: oz() }; }); }, " +
  "lay: function (k, t, b, c) { return LAY[k].f(t, b, c).map(function (e) { return e.type + ':' + (e.text || ''); }); }, " +
  "plan: function () { var P = imPlan(deck, qaListe(deck).bulgu, false); window.__P = P; return { oto: P.oto.map(function (p) { return p.tur + (p.onay ? '*' : ''); }), elle: P.elle.map(function (x) { return x.code; }) }; }, " +
  "uygula: function (sec) { var P = window.__P; P.oto.forEach(function (p) { if (sec && p.onay) p.secildi = true; }); var u = imUygula(P, deck); return { yap: u.yapilan, bek: u.bekleyen, geri: u.geriAlinan, undo: undoS.length }; }, " +
  "durum: function () { return { j: JSON.stringify(deck.slides), undo: undoS.length, kod: qaListe(deck).bulgu.map(function (x) { return x.code + '@' + (x.slideIndex + 1); }) }; }, geri: function () { undo(); } };\n";
const L = (id, t, b, v, notes) => ({ id, lay: 'list', v: v || 0, notes: notes || '', els: [{ id: id + 'h', type: 'h', text: t, x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 40, y: 120, w: 880, h: 360, size: 22 }] });
const NOT = 'Bu bölümde enerji dönüşümünün temel adımlarını, panel verimini, invertör kayıplarını, şebeke bağlantısını ve bakım planını sırasıyla anlatıyorum.';
const deste = () => ({ id: 'd85', title: 'Deneme', lang: 'tr', cur: 0, slides: [
  L('s1', 'Birinci konu', ['Birinci madde kısa', 'İkinci madde kısa', 'Üçüncü madde kısa']),
  L('s2', 'İkinci konu', ['Dördüncü madde kısa', 'Beşinci madde kısa', 'Altıncı madde kısa'], 0, NOT + ' Ek bir cümle.'),
  L('s3', 'Üçüncü konu', ['Yedinci madde kısa', 'Sekizinci madde kısa', 'Dokuzuncu madde kısa [7]'], 0, NOT + ' Başka bir ek.'),
  { id: 'sr', lay: 'refs', notes: '', els: [{ id: 'rh', type: 'h', text: 'Kaynaklar', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'rt', type: 't', text: '[1] Kaynak bir. 2024.', x: 40, y: 120, w: 880, h: 300, size: 16 }] }] });
const ac = (govde) => { const Z = duzenek({ ink: ink.replace(SON, KANCA + SON) });
  return Z.kos('c85.html', 'c85' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; X.yukle(${JSON.stringify(deste())}); await X.hz(); await bekle(400); ${govde}`), ['--virtual-time-budget=60000']).finally(() => Z.temizle()); };
if (!CHROME) console.log('  ATLANDI  C1–C3 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 istemci sözleşmesi: sunucu yanıtı şeride kayıpsız iner (tek KPI, 6 olay, diyagram Mermaid nesnesi, plan kimliği); tek KPI tek büyük değerle, 6 olay 6 noktayla basılır', async () => {
    if (!A1) A1 = (await kos()).j;
    const r = await ac(`R.s = await X.fr(${JSON.stringify(A1)}); R.l1 = X.lay('stat', 'Kurulu güç', ['20 398 MW — güneş kurulu gücü'], { data: { stats: [{ value: '20 398 MW', label: 'güneş kurulu gücü' }] } }); R.l6 = X.lay('time', 'Gelişim', ['2019: a', '2020: b', '2021: c', '2022: d', '2023: e', '2024: f'], {});`);
    const o = r.o || r; assert.ok(o.s, JSON.stringify(r).slice(0, 300));
    const S = o.s.once, k = S.map((x) => x.k); assert.ok(k.includes('stat') && k.includes('time') && k.includes('diagram') && k.includes('chart') && k.includes('table'), k.join(','));
    assert.equal(S.find((x) => x.k === 'stat').st, 1); assert.equal(S.find((x) => x.k === 'time').n, 6); assert.ok(S.find((x) => x.k === 'diagram').mmd); assert.ok(S.every((x) => x.plan));
    /* çizim: Mermaid yüklenirse SVG'li diyagram; yüklenemezse (çevrimdışı düzenek) düğümler numaralı süreç listesine iner — boş çerçeve ya da kayıp yok */
    const i = k.indexOf('diagram'), d1 = o.s.sonra[i]; assert.ok((d1.k === 'diagram' && d1.svg) || (d1.k === 'list' && d1.n === 4), JSON.stringify(d1));
    assert.equal(o.l1.filter((x) => x === 'h:20 398 MW').length, 1); assert.ok(!o.l1.some((x) => x === 'h:—'), 'boş "—" kutusu yok');
    assert.equal(o.l6.filter((x) => /^ellipse:/.test(x)).length, 6); assert.ok(o.l6.some((x) => x === 't:2024: f'), 'altıncı olay basıldı');
  });
  test('C2 Acadia iyileştirme: düzen tekrarı, not tekrarı yerelde düzelir (tek geri al); sahipsiz atıf onay bekler, seçilince çıkar; kaynakçadaki numara kalır', async () => {
    const r = await ac(`R.dA = X.durum(); R.p = X.plan(); R.d0 = X.durum(); R.u = X.uygula(false); R.d1 = X.durum(); X.geri(); R.d2 = X.durum(); R.p2 = X.plan(); R.u2 = X.uygula(true); R.d3 = X.durum();`);
    const o = r.o || r; assert.ok(o.p, JSON.stringify(r).slice(0, 300));
    assert.ok(o.p.oto.includes('duzen') && o.p.oto.includes('not') && o.p.oto.includes('atif*'), JSON.stringify(o.p)); assert.equal(o.d0.j, o.dA.j, 'plan (kuru deneme) desteyi değiştirmez');
    assert.equal(o.u.bek, 1, 'atıf onaysız uygulanmaz'); assert.ok(o.u.yap.length >= 2, JSON.stringify(o.u)); assert.equal(o.u.undo, o.d0.undo + 1, 'tek geri al adımı');
    const s1 = JSON.parse(o.d1.j); assert.ok(s1[2].v !== 0, 'üçüncü liste başka çeşide geçti'); assert.ok(s1[2].notes.indexOf(NOT) < 0 && s1[1].notes.indexOf(NOT) === 0, 'tekrar yalnız sonraki nottan çıktı');
    assert.ok(!o.d1.kod.includes('REPEATED_LAYOUT@3'), o.d1.kod.join(','));
    assert.equal(o.d2.j, o.d0.j, 'geri al her şeyi döndürür');
    const s3 = JSON.parse(o.d3.j); assert.ok(!/\[7\]/.test(JSON.stringify(s3[2].els)), 'sahipsiz [7] çıktı'); assert.ok(/\[1\] Kaynak bir/.test(JSON.stringify(s3[3].els)), 'kaynakça değişmedi');
  });
  test('C3 mutasyon: düzen eylemi kaldırılırsa (REPEATED_LAYOUT elle kalır) C2 yakalar', async () => {
    const m = degis(ink, "        else if (x.code === 'REPEATED_LAYOUT') p = imDuzen(d, x);\n", '');
    const Z = duzenek({ ink: m.replace(SON, KANCA + SON) });
    const r = await Z.kos('c85m.html', 'c85m', Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; X.yukle(${JSON.stringify(deste())}); await X.hz(); await bekle(400); R.p = X.plan();`), ['--virtual-time-budget=60000']).finally(() => Z.temizle());
    const o = r.o || r; assert.ok(o.p && !o.p.oto.includes('duzen') && o.p.elle.includes('REPEATED_LAYOUT'), JSON.stringify(o.p));
  });
}
summary();
