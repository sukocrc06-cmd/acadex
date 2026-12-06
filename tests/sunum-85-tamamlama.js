/* ==========================================================================
   ACADEX — #85-T SON TAMAMLAMA (tests/sunum-85-tamamlama.js)

   NEDEN VAR (04.12.2026, #85 son tamamlama): #85 çekirdeğinden sonra şunlar açık kalmıştı:
   - taşan tablo satırı / 7. olay / 7. madde konuşmacı notuna gidiyor, ekrandan kayboluyordu;
   - eşit değerli grafik sayının büyüklüğüne bakılarak atılıyordu (%1-%1-%1 geçerli veri);
   - kullanıcı "4 hata" istediğinde başlık üçe iniyordu (isteği karşılamaz);
   - istenen grafik/tablo/süreç/KPI gerçek içerik varken bile kurulmuyordu;
   - Acadia bölme, birleştirme, eksik bölüm, görsel ekleme, not ve kontrast için eylem bilmiyordu;
   - eksik kanıt için hedefli araştırma yoktu.
   Taklit model ve taklit arama yalnız entegrasyon kanıtıdır; gerçek model/arama kalitesini kanıtlamaz.
   A: gerçek Deno.serve + Gemini/Groq/Tavily taklidi · B: istemci saf parça · C: gerçek Chrome (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-85-tamamlama.js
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

const YIL = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
const BOL = ['Marmara', 'Ege', 'Akdeniz', 'İç Anadolu', 'Karadeniz', 'Doğu Anadolu', 'Güneydoğu', 'Trakya', 'Batı Karadeniz', 'Orta Anadolu', 'Kuzey Ege', 'Güney Marmara'];
const KAYNAK = [
  { url: 'https://www.enerji.gov.tr/gunes', title: 'Güneş enerjisi kurulu gücü', content: 'Türkiye güneş kurulu gücü 2024 sonunda 20 398 MW oldu.',
    raw_content: 'Türkiye güneş kurulu gücü 2024 sonunda 20 398 MW oldu. ' + YIL.map((y, i) => `${y} yılında ${1000 + i * 111} MW`).join(', ') + '. ' +
      'Kapasite faktörü %18, sistem kaybı %14, panel ömrü 25 yıl, geri ödeme 7 yıl, lisanssız pay %17,5, ithal panel payı %40 olarak verildi. Faiz üç dönem boyunca %1 düzeyinde kaldı. ' +
      'Kurulumda yapılan yaygın hatalar arasında yanlış eğim, gölgelenme ve kablo kesitinin küçük seçilmesi sayılır.', score: 0.9, published_date: '2025-02-01' },
  { url: 'https://www.epdk.gov.tr/rapor', title: 'Lisanssız üretim raporu', content: 'Bölge tablosu.',
    raw_content: 'Bölgeler: ' + BOL.join(', ') + '. Göstergeler K1-K8 için var ve yok olarak verildi.', score: 0.8, published_date: '2025-01-10' }];
const YENI = { url: 'https://www.gunder.org.tr/verim', title: 'Panel verimi', content: 'Modern panellerde panel verimi %23 seviyesindedir.', raw_content: 'Ölçümler gösteriyor ki modern panellerde panel verimi %23 seviyesindedir ve sıcaklıkla düşer.', score: 0.7, published_date: '2025-03-01' };
const ARAMA = { queries: ['güneş enerjisi kurulu güç Türkiye', 'lisanssız güneş üretimi'], en: 'solar capacity Turkey' };
const tablo = { headers: ['Bölge', 'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8'], rows: BOL.map((b) => [b, 'var', 'yok', 'var', 'yok', 'var', 'yok', 'var', 'yok']) };
const YAZAR = { title: 'Güneş enerjisi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Bölgeler', kind: 'table', bullets: ['Bölge karşılaştırması'], table: tablo, notes: 'n', src: [2] },
  { title: 'Gelişim', kind: 'time', bullets: YIL.map((y, i) => `${y}: ${1000 + i * 111} MW`), notes: 'n', src: [1] },
  { title: 'Göstergeler', kind: 'stat', stats: [['%18', 'kapasite faktörü'], ['%14', 'sistem kaybı'], ['25 yıl', 'panel ömrü'], ['7 yıl', 'geri ödeme'], ['%17,5', 'lisanssız pay'], ['%40', 'ithal panel payı']].map(([value, label]) => ({ value, label })), bullets: [], notes: 'n', src: [1] },
  { title: 'Riskler', kind: 'list', bullets: ['Gölgelenme üretimi düşürür.', 'Yanlış eğim verimi azaltır.', 'Kablo kesiti küçük seçilirse kayıp artar.', 'Toz panel yüzeyini kaplar.', 'Sıcaklık panel verimini düşürür.', 'Bakım ihmal edilirse arıza artar.', 'Sigorta eksikliği riski büyütür.'], notes: 'n', src: [1] },
  { title: 'Faiz düzeyi', kind: 'chart', bullets: ['Faiz üç dönem boyunca aynı kaldı.'], chart: { type: 'bar', labels: ['D1', 'D2', 'D3'], values: [1, 1, 1], unit: '%' }, notes: 'n', src: [1] },
  { title: 'Kilometre taşları', kind: 'chart', bullets: ['Üç dönüm noktası.'], chart: { type: 'bar', labels: ['2009', '2015', '2026'], values: [1, 1, 1], unit: 'milestone' }, notes: 'n', src: [1] },
  { title: 'Kurulumda 4 yaygın hata', kind: 'list', bullets: ['Yanlış eğim seçilir.', 'Gölgelenme hesaba katılmaz.', 'Kablo kesiti küçük seçilir.'], notes: 'n', src: [1] },
  { title: 'Verim', kind: 'list', bullets: ['Panel verimi %23 seviyesindedir.', 'Verim sıcaklıkla düşer.'], notes: 'n', src: [1] }] };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const kos = async (govde, o) => {
  o = o || {}; const say = { gYaz: 0, hedefli: 0, tavily: 0, sorgu: [] };
  const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' };
  const denetci = (us) => { say.hedefli++; const L = JSON.parse(us); return JSON.stringify({ r: L.map((x) => ({ k: x.k, v: o.hedefliRet ? 'unsupported' : 'ok' })) }); };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { say.tavily++; const q = JSON.parse(init.body).query; say.sorgu.push(q); return { ok: true, status: 200, json: async () => ({ results: /Panel verimi/.test(q) ? [YENI] : KAYNAK }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sy = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/SOURCES:/.test(us)) { say.gYaz++; return gm(JSON.stringify(o.yazar || YAZAR)); }
      if (/SOURCE EXCERPT only/.test(sy)) return gm(denetci(us));
      return /web research/i.test(sy) ? gm(JSON.stringify(ARAMA)) : hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    if (/web research/i.test(sys)) return gq(JSON.stringify(ARAMA));
    if (/SOURCE EXCERPT only/.test(sys)) return gq(denetci(us));
    return gq('{}');
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', topic: 'Türkiye güneş enerjisi', slideCount: 12, contentCount: 10, tone: 'academic', language: 'tr', meaningCheck: false, expandNotes: false }, govde || {})) }));
    return { status: x.status, j: await x.json(), say }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const bul = (j, t) => j.slides.find((s) => s.title === t);

/* =============================== A · sunucu =============================== */
let A1 = null;
/* #86: devam asetatı sayfa bütçesine bağlandı (modelin yazdığı 8 asetat + 5 devam = istenen 13 içerik); bütçesiz durum tests/sunum-86-stabil.js A1 */
test('A1 kayıpsız devam: 12×9 tablo, 8 olay, 7 madde, 6 KPI ekrandan düşmez, "(devam)" asetatına geçer; nota "Tablonun devamı" yazılmaz', async () => {
  const r = await kos({ slideCount: 15, contentCount: 13 }); A1 = r.j; assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const S = r.j.slides;
  const tb = bul(r.j, 'Bölgeler'), td = S.filter((s) => s.title === 'Bölgeler (devam)'); assert.equal(tb.kind, 'table'); assert.equal(tb.table.rows.length, 8);
  const hepSatir = [tb].concat(td).filter((s) => s.table.headers[1] === 'K1').reduce((a, s) => a.concat(s.table.rows.map((x) => x[0])), []); assert.deepEqual(hepSatir, BOL, 'bütün bölgeler görünür tabloda');
  assert.ok(td.some((s) => s.table.headers.join() === 'Bölge,K6,K7,K8' && s.table.rows.length === 8), 'taşan sütunlar ilk sütunla devam tablosunda: ' + JSON.stringify(td.map((s) => s.table.headers)));
  assert.ok(!S.some((s) => /Tablonun devamı/.test(s.notes || '')), 'tablo nota taşınmaz');
  const g = bul(r.j, 'Gelişim'), gd = bul(r.j, 'Gelişim (devam)'); assert.equal(g.kind, 'time'); assert.ok(gd && gd.kind === 'time', 'olaylar ikinci çizelgede'); assert.equal(g.bullets.length + gd.bullets.length, 8); assert.equal(g.bullets.length, 4, 'dengeli bölme (6+2 değil)');
  const rk = bul(r.j, 'Riskler'), rd = bul(r.j, 'Riskler (devam)'); assert.equal(rk.bullets.length + rd.bullets.length, 7); assert.ok(!/Sigorta/.test(rk.notes), 'fazla madde nota değil asetata');
  const st = bul(r.j, 'Göstergeler'), sd = bul(r.j, 'Göstergeler (devam)'); assert.equal(st.stats.length, 4); assert.ok(sd && sd.kind === 'stat' && sd.stats.length === 2, 'KPI 5–6 devam kartında');
  assert.ok(r.j.engine.kayip.devam >= 5, JSON.stringify(r.j.engine.kayip)); assert.equal(r.j.engine.kayip.tablo, 0); assert.equal(r.j.engine.kayip.madde, 0);
  assert.ok(td.every((s) => /^p\d+b\d$/.test(s.plan.id) && s.plan.devam === 1), 'devam asetatının kalıcı plan kimliği');
});
test('A2 eşit değerli grafik büyüklüğe göre atılmaz: %1-%1-%1 grafik kalır; "1 milestone" sayım dökümü veri değildir', async () => {
  if (!A1) A1 = (await kos({ slideCount: 15, contentCount: 13 })).j;
  const f = bul(A1, 'Faiz düzeyi'); assert.equal(f.kind, 'chart', 'ölçülü eşit değer (%) grafik kalır'); assert.deepEqual(f.chart.values, [1, 1, 1]);
  const k = bul(A1, 'Kilometre taşları'); assert.ok(!k || k.kind !== 'chart', 'sayım dökümü grafik değil');
});
test('A3 kullanıcı "4 yaygın hata" istediyse başlık üçe inmez; eksik sayılır (vaat), istenmediyse eski davranış (3)', async () => {
  assert.match(bul(A1, 'Kurulumda 3 yaygın hata') ? 'Kurulumda 3 yaygın hata' : '', /3/, 'istenmeyen vaat düzelir');
  const r = await kos({ instructions: 'Kurulumda yapılan 4 yaygın hatayı ayrı ayrı anlat.' }); const h = r.j.slides.find((s) => /yaygın hata/.test(s.title));
  assert.equal(h.title, 'Kurulumda 4 yaygın hata'); assert.deepEqual(h.vaat, { istenen: 4, var: 3 }); assert.equal(r.j.engine.kayip.vaatEksik, 1); assert.equal(r.j.engine.kayip.baslikSayi, 0);
});
test('A4 hedefli araştırma: kaynakta olmayan sayılı madde için tek sığ arama + tek denetim; denetçi doğrularsa yeni kaynak eklenir, uyarı kalkar; madde değişmez', async () => {
  const k0 = (await kos()).j.slides.find((s) => s.title === 'Verim'); assert.deepEqual(k0.warn, [0], 'önce uyarılı');
  const r = await kos({ hedefliArama: true }), v = r.j.slides.find((s) => s.title === 'Verim'), H = r.j.engine.hedefli;
  assert.deepEqual(H, { aday: 1, arama: 1, yeni: 1, dogrulanan: 1, atlandi: '' }); assert.equal(r.say.hedefli, 1, 'tek denetim çağrısı');
  assert.ok(r.say.sorgu.some((q) => /Panel verimi %23/.test(q)), 'sorgu konu + madde'); assert.deepEqual(v.warn, []); assert.equal(v.bullets[0], 'Panel verimi %23 seviyesindedir.');
  const yeni = r.j.sources.find((s) => /gunder\.org\.tr/.test(s.url)); assert.ok(yeni, 'yeni kaynak kaynakçada'); assert.ok(v.src.includes(yeni.id), 'madde yeni kaynağa bağlandı');
});
test('A5 hedefli araştırma dürüst: denetçi desteklemezse hiçbir şey değişmez; istemci istemediyse (eski istemci, taklit testler) arama yapılmaz', async () => {
  const r = await kos({ hedefliArama: true }, { hedefliRet: true }), v = r.j.slides.find((s) => s.title === 'Verim');
  assert.deepEqual(v.warn, [0]); assert.ok(!r.j.sources.some((s) => /gunder/.test(s.url))); assert.equal(r.j.engine.hedefli.dogrulanan, 0);
  const r0 = await kos(); assert.equal(r0.j.engine.hedefli.aday, 0); assert.equal(r0.say.hedefli, 0); assert.ok(!r0.say.sorgu.some((q) => /Panel verimi/.test(q)));
});
test('A6 mutasyon: devam asetatı kaldırılırsa (eski nota taşıma) A1 yakalar', async () => {
  const m = derle(degis(SRV_K, '    const slides = devamAc(slides0, lang, kayip, Math.max(0, nc - dolu0));'      /* #92: bütçe boşalan asetatı saymaz (dolu0); mutasyonun hedef satırı aynı çağrı */
   , '    const slides = slides0.map((x: any) => { delete x.devam; return x; });'));
  const r = await kos({ slideCount: 15, contentCount: 13 }, { kaynak: m }); assert.ok(!bul(r.j, 'Bölgeler (devam)') && !bul(r.j, 'Riskler (devam)'), 'mutasyon etkisiz');
});

/* =============================== B · istemci saf parça =============================== */
const ink = read('js/acadex-ink.js');
const dilim = (a, b) => { const i = ink.indexOf(a), j = ink.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim: ' + a); return ink.slice(i, j); };
test('B1 istenen görsel algısı: KPI isteği tanınır; olumsuz cümle istek değildir', () => {
  const vgIstek = new Function(dilim('  var VG_RET = ', '  var VG_ADIM = ') + '; return vgIstek;')();
  assert.deepEqual(vgIstek('Temel göstergeleri KPI kartı olarak göster. Adım adım süreç de olsun.').sort(), ['kpi', 'surec']);
  assert.deepEqual(vgIstek('Show key metrics and a table.').sort(), ['kpi', 'tablo']); assert.deepEqual(vgIstek('KPI kullanma.'), []);
});

/* =============================== C · gerçek Chrome =============================== */
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, bv: function (t) { return bvKur(t); }, " +
  "ritim: function (S, en) { var n = ritimKur(S, en); return { n: n, k: S.map(function (x) { return x.k; }), S: S }; }, " +
  "tm: function (out, B, n) { var pm = { lang: 'tr' }; var y = tmTamamla(out, B, pm, false); if (n) sayiAyarla(out, n, pm, 0, ''); return { y: y, out: out.map(function (s) { return { t: s.t, k: s.k, n: arr(s.b).length, vz: s.vz || 0, d: s.data ? Object.keys(s.data).sort().join(',') : '', b0: s.data && s.data.b0 ? s.data.b0.length : 0, nd: s.data && s.data.dg ? s.data.dg.nodes.join('|') : '', notes: s.notes || '' }; }), sayi: pm.sayi || null }; }, " +
  "plan: function () { var P = imPlan(deck, qaListe(deck).bulgu, false); window.__P = P; return { oto: P.oto.map(function (p) { return p.tur + (p.onay ? '*' : ''); }), elle: P.elle.map(function (x) { return x.code; }) }; }, " +
  "uygula: function (sec) { var P = window.__P; P.oto.forEach(function (p) { if (sec && p.onay) p.secildi = true; }); var u = imUygula(P, deck); return { yap: u.yapilan, bek: u.bekleyen, geri: u.geriAlinan, undo: undoS.length }; }, " +
  "durum: function () { return { j: JSON.stringify(deck.slides), n: deck.slides.length, undo: undoS.length, lay: deck.slides.map(function (s) { return s.lay + ':' + (s.v || 0) + ':' + arr(s.els).map(function (e) { return e.type; }).filter(function (t) { return /^(chart|table|mmd)$/.test(t); }).join('+'); }), kod: qaListe(deck).bulgu.map(function (x) { return x.code + '@' + (x.slideIndex == null ? '-' : x.slideIndex + 1); }), sd: qaListe(deck).bulgu.filter(function (x) { return x.code === 'SECTION_DROPPED'; }).map(function (x) { return arr(x.why).join(' '); }) }; }, geri: function () { undo(); }, bt: function (s) { return s ? titleOf(s) : ''; } };\n";
const L = (id, t, b, ek) => Object.assign({ id, lay: 'list', v: 0, notes: '', els: [{ id: id + 'h', type: 'h', text: t, x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 40, y: 120, w: 880, h: 360, size: 22 }] }, ek || {});
const ac = (govde, ink2) => { const Z = duzenek({ ink: (ink2 || ink).replace(SON, KANCA + SON) });
  return Z.kos('c85t.html', 'c85t' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`), ['--virtual-time-budget=60000']).finally(() => Z.temizle()); };
const SR = (t, k, b, ek) => Object.assign({ t, k, b, notes: '', src: [1], pv: [], warnI: [] }, ek || {});
const SERIT = [SR('Kapak', 'cover', []), SR('Bölge tablosu', 'table', [], { data: { headers: ['Bölge', '2023 (MW)', '2024 (MW)'], rows: [['Ege', '120', '150'], ['Marmara', '200', '260'], ['Akdeniz', '90', '140']] } }),
  SR('Kavramlar', 'list', ['Kapasite faktörü: üretimin teorik üst sınıra oranı', 'Sistem kaybı: invertör ve kablodaki kayıp', 'Geri ödeme: yatırımın kendini karşılama süresi']),
  SR('Kurulum süreci', 'list', ['Saha etüdü', 'Proje onayı', 'Montaj', 'Şebeke bağlantısı']),
  SR('Öne çıkan sayılar', 'list', ['Kurulu güç 20 398 MW', 'Lisanssız pay %17,5']),
  SR('Doğrulanmamış', 'list', ['Toplam 900 MW', 'Ek 40 MW', 'Kalan 10 MW'], { warnI: [0] }), SR('Bitiş', 'end', [])];
if (!CHROME) console.log('  ATLANDI  C1–C3 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 üretimde istenen görsel gerçek içerikten: tablo → yanına grafik, "Ad: açıklama" → tablo, süreç → diyagram, sayılar → KPI; uyarılı liste dönüşmez; eksik sayfa tablonun grafiğiyle dolar', async () => {
    const r = await ac(`R.a = X.tm(${JSON.stringify(SERIT)}, { gorselIstek: ['grafik', 'tablo', 'surec', 'kpi'] }); R.b = X.tm(${JSON.stringify(SERIT)}, { gorselIstek: [] }, 9); R.c = X.tm(${JSON.stringify([SERIT[0], SERIT[5], SERIT[6]])}, { gorselIstek: ['grafik'] }); R.d = X.tm(${JSON.stringify(SERIT.filter((s) => s.k !== 'table'))}, { gorselIstek: ['tablo'] });`);
    const o = r.o || r; assert.ok(o.a, JSON.stringify(r).slice(0, 300)); const A = o.a.out;
    /* destede tablo zaten var: tablo isteği karşılanmış, yeni tablo kurulmaz (gereksiz dönüşüm yok) */
    assert.deepEqual(o.a.y.map((x) => x.tur), ['grafik', 'surec', 'kpi'], JSON.stringify(o.a.y));
    const i = A.findIndex((s) => s.t === 'Bölge tablosu'); assert.equal(A[i].k, 'table', 'tablo kalır'); assert.equal(A[i + 1].k, 'chart', 'aynı verinin grafiği tablonun ardında'); assert.ok(/Grafik tablodan çizildi/.test(A[i + 1].notes));
    assert.equal(A.find((s) => s.t === 'Kavramlar').k, 'list'); assert.equal(o.d.out.find((s) => s.t === 'Kavramlar').k, 'table', 'tablo yokken "Ad: açıklama" listesi tabloya'); const sr = A.find((s) => s.t === 'Kurulum süreci'); assert.equal(sr.k, 'diagram'); assert.equal(sr.nd, 'Saha etüdü|Proje onayı|Montaj|Şebeke bağlantısı'); assert.equal(sr.b0, 4, 'çizilemezse özgün maddeler');
    assert.equal(A.find((s) => s.t === 'Öne çıkan sayılar').k, 'stat'); assert.equal(A.find((s) => s.t === 'Doğrulanmamış').k, 'list', 'uyarılı (doğrulanmamış) madde grafiğe dönmez');
    assert.equal(o.b.y.length, 0); assert.deepEqual(o.b.sayi.grafikEk, ['Bölge tablosu'], 'eksik sayfa: tablonun grafiği eklendi'); assert.equal(o.b.out.length, 8);
    assert.equal(o.c.y.length, 0, 'aday yoksa uydurma yok'); assert.equal(o.c.out.length, 3);
  });
  const ESIK = 'Bu asetatta panel verimi, sıcaklık etkisi ve bakım düzeni konuşulur ve ayrıntıları sırasıyla anlatılır.';
  const deste = (B) => ({ id: 'd85t', title: 'Deneme', lang: 'tr', cur: 0, butunluk: B, yol: { k: 'research', tam: 1, istek: 9, uret: ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 'sr'] },
    kaynaklar: [{ sid: 'wabc123', n: 1, tur: 'web', baslik: 'Rapor', url: 'https://www.ornek.gov.tr/r', parca: [{ pid: 'p1', metin: 'Çalışmanın sınırlılıkları arasında örneklemin yalnız üç ili kapsaması vardır. Ölçümler yaz aylarında yapıldı. Sınırlılıklar nedeniyle sonuçlar bütün ülkeye genellenemez.' }] }],
    slides: [
      { id: 's0', lay: 'cover', notes: '', els: [{ id: 's0h', type: 'h', text: 'Güneş enerjisi', x: 40, y: 200, w: 880, h: 80, size: 44 }] },
      L('s1', 'Kavramlar', ['Kapasite faktörü: üretimin teorik üst sınıra oranı', 'Sistem kaybı: invertör ve kablodaki kayıp', 'Geri ödeme: yatırımın kendini karşılama süresi']),
      L('s2', 'Kurulum süreci', ['Saha etüdü yapılır', 'Proje onaylanır', 'Montaj tamamlanır', 'Şebekeye bağlanır']),
      L('s3', 'Verim', ['Panel verimi yüksek sıcaklıkta belirgin biçimde düşer', 'Düzenli bakım panel verimini uzun süre korur', 'Biriken toz panel yüzeyinde kaybı ciddi artırır'],
        { notes: 'Panel verimi yüksek sıcaklıkta belirgin biçimde düşer. Düzenli bakım panel verimini uzun süre korur. Biriken toz panel yüzeyinde kaybı ciddi artırır.' }),
      L('s4', 'Riskler', ['Gölgelenme üretimi düşürür', 'Yanlış eğim verimi azaltır', 'Kablo kesiti kaybı artırır', 'Toz yüzeyi kaplar', 'Sıcaklık verimi düşürür', 'Bakım ihmali arıza getirir']),
      L('s5', 'Not', ['Tek kısa madde']),
      L('s6', 'Sonuç', ['Güneş yatırımı uzun vadede kazandırır', 'Bakım planı şarttır']),
      (() => { const z = L('s7', 'Özet', ['Verim, bakım ve doğru kurulumla korunur', 'Kayıplar ölçülerek azaltılır']); z.els[1].color = '#D5DCE8'; return z; })(),
      { id: 'sr', lay: 'refs', notes: '', els: [{ id: 'rh', type: 'h', text: 'Kaynaklar', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'rt', type: 't', text: '[1] Rapor. 2024.', x: 40, y: 120, w: 880, h: 300, size: 16 }] }] });
  const C2 = `var B = X.bv('Adım adım süreç ve tablo istiyorum. Sınırlılıkları da ekle.'); X.yukle(Object.assign(${JSON.stringify(deste(null))}, { butunluk: B })); await X.hz(); await bekle(400);
    R.B = B; R.d0 = X.durum(); R.p = X.plan(); R.dk = X.durum(); R.u = X.uygula(false); R.d1 = X.durum(); R.p1 = X.plan(); R.u1 = X.uygula(true); R.d2 = X.durum(); X.geri(); R.d3 = X.durum(); X.geri(); R.d4 = X.durum();`;
  let C2o = null;
  test('C4 (#88-T) kurgu ritmi içerikten (canlı Medical 7/8 liste): sunucu planı olan (gerekçesiz) üçlü listede bir şerit içeriğine uyan düzene geçer; sunucunun bilinçli kararı (plan.neden) korunur — karşılaştırılabilir sayılı "Ad: açıklama" → tablo, adım → süreç diyagramı; sayı/terim kaybolmaz; uyarılı ve sayısız tanım listesi zorlanmaz; TR = EN', async () => {
    const P = { id: 'p3', amac: 'x', tur: 'list' }, M = (t, b, ek) => Object.assign({ t, k: 'list', b, notes: '', src: [1], pv: [], warnI: [], plan: Object.assign({}, P) }, ek || {});
    const MED = [M('Introduction to Medical Screening', ['Core definition: a screening test is undertaken by someone feeling well', 'Primary goal: identifying conditions before symptoms appear', 'Case finding: testing smaller groups based on risk factors']),
      M('Cancer Screening Guidelines', ['Mammography: every two years for women ages 50 to 74', 'Cervical screening: begin at age 21 and end at age 65', 'Lung cancer CT: adults ages 50 to 80 at high risk', 'Colorectal: adults ages 45 to 75']),
      M('Cardiovascular Screening', ['Heart disease risk: assessments manage blood pressure and cholesterol', 'Calcium scoring: recommended with major risk factors', 'Silent killers: hypertension rarely shows symptoms']),
      M('Metabolic Panels', ['Biometric assessment: BMI, waist circumference and blood pressure', 'Organ function tests: liver and kidney baseline', 'Annual wellness: detects diabetes and cholesterol'])];
    const TR = [M('Tarama nedir', ['Tanım: belirtisiz kişide erken saptama', 'Amaç: belirti çıkmadan tanı', 'Vaka bulma: risk grubunda test']), M('Tarama süreci', ['Adım 1: risk değerlendirmesi', 'Adım 2: test seçimi', 'Adım 3: sonuç bildirimi', 'Adım 4: izlem']), M('Riskler', ['Aşırı tanı: zararsız bulgu', 'Aşırı tedavi: gereksiz işlem', 'Kaygı: yanlış pozitif sonucu'])];
    const UY = [M('a', ['Ad: 12 yaş', 'Be: 30 yaş', 'Ce: 45 yaş'], { warnI: [0] }), M('b', ['Tanım: x', 'Amaç: y', 'Vaka: z']), M('c', ['Ka: 15 yaş', 'Lo: 20 yaş', 'Me: 25 yaş'], { plan: { id: 'p9', tur: 'list', neden: 'aralik' } })];
    /* kanit-butunlugu G1 karşı örneği: aynı yüzdeyi hem cümlede hem "Ad: değer" etiketinde taşıyan liste grafiğe/KPI'ya çevrilmez (yinelenen veri, cümle bağlamı kaybı) */
    const ADA = [M('Yöntem', ['Uydu: geniş alan', 'İstasyon: sürekli ölçüm', 'Model: senaryo']), M('Mekânsal dağılım', ['Landsat verileriyle oluşturulan haritalar, orta ve kuzey kesimde sıcak adalar (%70) yoğunlaşmıştır.', 'Güney kesimde ise soğuk adalar (%30) belirginleşmiştir.', 'Sıcak Ada: %70', 'Soğuk Ada: %30']), M('Sınırlılık', ['Bulut: ölçümü sınırlar', 'İstasyon: az sayıda', 'Genelleme: kente özgü'])];
    const r = await ac(`R.a = X.ritim(${JSON.stringify(MED)}, true); R.b = X.ritim(${JSON.stringify(TR)}, false); R.c = X.ritim(${JSON.stringify(UY)}, false); R.d = X.ritim(${JSON.stringify(ADA)}, false);`); const o = r.o || r; assert.ok(o.a, JSON.stringify(r).slice(0, 300));
    assert.equal(o.a.n, 1, JSON.stringify(o.a.k)); assert.equal(o.a.k[1], 'table', 'sayılı karşılaştırma tabloya: ' + JSON.stringify(o.a.k));
    const tb = o.a.S[1]; assert.deepEqual(tb.data.headers, ['Item', 'Detail']); assert.equal(tb.data.rows.length, 4); assert.ok(tb.data.rows.some((x) => x[0] === 'Mammography' && /50 to 74/.test(x[1])), 'terim ve sayı korunur');
    assert.equal(tb.plan.neden, 'ritim'); assert.equal(tb.plan.tur, 'table');
    assert.equal(o.b.n, 1); assert.equal(o.b.k[1], 'diagram', 'adımlar süreç diyagramına: ' + JSON.stringify(o.b.k));
    assert.equal(o.c.n, 0, 'uyarılı, sayısız ve sunucunun bilinçli liste kararı zorlanmaz: ' + JSON.stringify(o.c.k));
    assert.ok(o.d.k[1] !== 'chart' && o.d.k[1] !== 'stat', 'yinelenen yüzdeli cümle listesi grafiğe/KPI\'ya çevrilmez: ' + JSON.stringify(o.d.k));
  });
  test('C2 Acadia eylem aileleri: istenen tablo + süreç asetattaki içerikten, yoğun asetat bölünür (eksik sayım), kontrast düzelir; koç notu ve eksik bölüm (kaynak parçasından) yalnız onayla; her adım tek geri al', async () => {
    const r = await ac(C2); const o = C2o = r.o || r; assert.ok(o.p, JSON.stringify(r).slice(0, 400));
    assert.ok(o.B.gorselIstek.includes('tablo') && o.B.gorselIstek.includes('surec'), JSON.stringify(o.B));
    assert.ok(o.d0.kod.some((k) => /^REQUESTED_VISUAL_MISSING/.test(k)), o.d0.kod.join(',')); assert.equal(o.dk.j, o.d0.j, 'plan kuru: deste değişmez');
    assert.ok(o.p.oto.includes('gorsel') && o.p.oto.includes('bol') && o.p.oto.includes('notkoc*') && !o.p.oto.some((x) => /^bolum/.test(x)) && o.p.elle.includes('SECTION_DROPPED'), JSON.stringify(o.p));      /* #87: eksik bölüm kaynak pasajı kopyalanarak doldurulmaz, elle kalır */
    assert.equal(o.u.bek, 1, 'koç notu onaysız uygulanmaz'); assert.equal(o.u.geri, 0); assert.equal(o.u.undo, o.d0.undo + 1, 'tek geri al adımı');
    assert.ok(!o.d1.kod.some((k) => /^REQUESTED_VISUAL_MISSING/.test(k)), 'istenen görsel artık destede: ' + o.d1.kod.join(','));
    const s1 = JSON.parse(o.d1.j); assert.ok(s1[1].els.some((e) => e.type === 'table'), 'Kavramlar tabloya döndü'); assert.equal(s1[2].v, 12, 'süreç numaralı akış');
    assert.ok(s1.some((s) => /Riskler \(devam\)/.test(JSON.stringify(s.els))), 'yoğun asetat bölündü'); assert.ok(!o.d1.kod.includes('SLIDE_COUNT_UNDER@-'), o.d1.kod.join(','));
    assert.ok(!/Koç notu/.test(s1[3].notes) && o.d1.kod.includes('NOTES_ECHO@4'), 'koç notu seçilmeden yazılmaz');
    assert.ok(o.d0.kod.includes('LOW_CONTRAST@8') && o.p.oto.includes('gorunum'), 'düşük kontrast bulundu ve eylemi var'); assert.ok(!o.d1.kod.some((k) => /^LOW_CONTRAST/.test(k)), 'kontrast düzeldi: ' + o.d1.kod.join(',') + ' yap: ' + JSON.stringify(o.u));
    const s2 = JSON.parse(o.d2.j); assert.ok(/Koç notu/.test(s2[3].notes), 'seçilince yineleyen not koç notu oldu'); assert.ok(o.d0.kod.includes('NOTES_ECHO@4') && !o.d2.kod.includes('NOTES_ECHO@4'));
    assert.ok(!s2.some((s) => /örneklemin yalnız üç ili kapsaması vardır/.test(JSON.stringify(s.els))), '#87: kaynak pasajı asetat metnine kopyalanmaz'); assert.ok(o.d2.kod.some((k) => /^SECTION_DROPPED/.test(k)), 'eksik bölüm elle kalır');
    assert.equal(o.d3.j, o.d1.j, 'ikinci geri al yalnız koç notunu'); assert.equal(o.d4.j, o.d0.j, 'ilk geri al hepsini döndürür');
  });
  test('C3 mutasyon: görsel eylemi kaldırılırsa REQUESTED_VISUAL_MISSING elle kalır (C2 yakalar)', async () => {
    const m = degis(ink, "        else if (x.code === 'REQUESTED_VISUAL_MISSING') p = imGorsel(d, x);      /* #85-T */\n", '');
    const r = await ac(`var B = X.bv('Adım adım süreç ve tablo istiyorum.'); X.yukle(Object.assign(${JSON.stringify(deste(null))}, { butunluk: B })); await X.hz(); await bekle(400); R.p = X.plan();`, m);
    const o = r.o || r; assert.ok(o.p && !o.p.oto.includes('gorsel') && o.p.elle.includes('REQUESTED_VISUAL_MISSING'), JSON.stringify(o.p));
  });
}
test('D1 otomatik akış: web araştırması hedefli aramayı açar; kanıt kontrolü ve ayrı görsel denetim yalnız düğmeyle (otomatik akışta tek çok kipli çağrı: son QA)', () => {
  assert.match(ink, /sure: AR_SURE - 5000, hedefliArama: true \}/);
  /* #85-T'de denendi, geri alındı: otomatik #50 kontrolü desteye zaman damgalı kontrol yazar ve kaydı tetikler (teknik-qa T8–T11);
     görsel düğmesini son QA'ya "dahil" diye yutmak kullanıcının açık isteğini çalıştırmıyordu (gorsel-qa V18) */
  assert.ok(!/idOtomatik|gqBirlesik/.test(ink));
  assert.match(ink, /if \(t\.hasAttribute\('data-gq-run'\)\) \{ gorselQA\(\); return; \}/);
});
summary();
