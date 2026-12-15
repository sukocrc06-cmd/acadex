/* ==========================================================================
   ACADEX — v1.0 DOĞRULAMA VE ONARIM SÖZLEŞMESİ (tests/sunum-dogrulama-sozlesmesi.js)
   KANIT TÜRÜ: yerel. Gerçek Deno.serve işleyicisi + taklit sağlayıcı/Tavily (taklit model yalnız entegrasyon kanıtıdır, gerçek sağlayıcı kalitesini kanıtlamaz);
   saf işlevler işleyici kaynağından dilimlenir. Gerçek Gemini/Tavily çağrısı YOK. Gerçek akademik başarı kanıtı DEĞİLDİR.
   Çalıştırma:  node tests/sunum-dogrulama-sozlesmesi.js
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

/* ---- sentetik Rönesans kaynakları ---- */
const KAYNAK = [
  { url: 'https://www.worldhistory.org/trans/tr/1-10/ronesans/', title: 'Rönesans<sup>[1]</sup> — Dünya Tarihi ⭐', content: 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelir.',
    raw_content: 'Rönesans terimi İtalyanca rinascimento sözcüğünden gelir ve yeniden doğuş anlamına gelir. Rönesans 14. yüzyılda İtalya’da başlayıp 16. yüzyıla kadar Avrupa’ya yayılan kültürel canlanmadır. ' +
      'Floransa’da Medici ailesi sanatçıları destekledi. Ressamlar doğrusal perspektifi resimde sistemli biçimde kullandı.', score: 0.9, published_date: '2024-03-01' },
  { url: 'https://www.britannica.com/biography/Jan-van-Eyck', title: 'Jan van Eyck &amp; Flaman resmi', content: 'Jan van Eyck yağlı boya tekniğini geliştiren Flaman ressamdır.',
    raw_content: 'Kuzey Rönesans sanatının öncülerinden Jan van Eyck yağlı boya tekniğini geliştiren Flaman ressamdır. Gent Sunağı 1432 yılında tamamlandı. Flaman ustalar ayrıntılı ışık ve doku işçiliğiyle tanındı. Rönesans sanatının gelişimi kuzeyde bu atölyelerle hız kazandı.', score: 0.8, published_date: '2023-05-10' },
  { url: 'https://www.metmuseum.org/toah/hd/renaissance', title: 'Rönesans sanatının gelişimi', content: 'Rönesans sanatının gelişimi erken, yüksek ve geç dönem diye üçe ayrılır.',
    raw_content: 'Rönesans sanatının gelişimi erken, yüksek ve geç dönem diye üçe ayrılır. Erken Rönesans Floransa atölyelerinde biçimlendi. Yüksek Rönesans Roma’da Papalık himayesiyle zirveye ulaştı. Geç dönemde Maniyerizm ortaya çıktı.', score: 0.85, published_date: '2022-01-15' }];
const ARAMA = { queries: ['Rönesans sanatı dönemleri', 'Flaman Rönesansı'], en: 'Renaissance art periods' };
const MUTLAK = 'Rönesans sanatı Orta Çağ sanatını tamamen ortadan kaldırdı [1]', SAYI = 'Rönesans ressamları perspektifi ilk kez 1250 yılında kullandı [1]';
const YAZAR = { title: 'Rönesans Sanatı', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Rönesansın kökeni', kind: 'list', bullets: ['Rönesans terimi İtalyanca rinascimento sözcüğünden gelir [1]', 'Floransa’da Medici ailesi sanatçıları destekledi [1]', SAYI, MUTLAK], notes: 'Kısa not.', src: [1] },
  { title: 'Flaman resmi', kind: 'list', bullets: ['Jan van Eyck yağlı boya tekniğini geliştirdi [2]', 'Gent Sunağı 1432 yılında tamamlandı [2]'], notes: 'Kısa not.', src: [2] },
  { title: 'Perspektif', kind: 'list', bullets: ['Ressamlar doğrusal perspektifi resimde sistemli biçimde kullandı [1]', 'Flaman ustalar ayrıntılı ışık ve doku işçiliğiyle tanındı [2]'], notes: 'Kısa not.', src: [1, 2] }] };
const gm = (metin, fin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: fin || 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }] }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
/* anlam denetimi taklidi: mutlak madde desteklenmiyor, sayılı (1250) madde desteklenmiyor, ötekiler ok */
const anlamYanit = (us) => { let P = []; try { P = JSON.parse(us); } catch { P = []; }
  return JSON.stringify({ r: P.map((p) => ({ k: p.k, v: /tamamen ortadan kaldırdı|1250/.test(p.claim) ? 'unsupported' : 'ok', fix: '', why: 'kaynakta bu anlamda yok' })) }); };

const kos = async (govde, o) => {
  o = o || {}; const iz = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini', SUNUM_GROQ_TPM: '30000' }, o.env || {});
  const ac = new AbortController();
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { iz.push({ p: 'tavily' }); return { ok: true, status: 200, json: async () => ({ results: o.kaynaklar || KAYNAK }) }; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      const model = (url.match(/models\/([^:]+):/) || [])[1] || '?', gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /presenter notes/i.test(sys) ? 'not' : /web research/i.test(sys) ? 'arama' : 'diger';
      iz.push({ p: 'gemini', model, gorev, iptal: ac.signal.aborted });
      if (gorev === 'yazim') { if (o.iptalYazimda) ac.abort(); if (o.gemYazim) return o.gemYazim(model); return gm(JSON.stringify(YAZAR)); }
      if (gorev === 'arama') return gm(JSON.stringify(ARAMA));
      if (gorev === 'anlam' && o.anlamSys) o.anlamSys(sys, us);
      if (gorev === 'anlam') return o.anlam503 ? hataY(503) : gm(o.anlamYaniti ? o.anlamYaniti(us) : anlamYanit(us), o.anlamFinish);
      if (gorev === 'not') return gm(JSON.stringify({ r: [] }));
      return hataY(404); }
    if (!/api\.groq\.com/.test(url)) return hataY(404);
    const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content;
    const gorev = /SOURCES:/.test(us) ? 'yazim' : /strict fact checker/i.test(sys) ? 'anlam' : /presenter notes/i.test(sys) ? 'not' : /web research/i.test(sys) ? 'arama' : 'diger';
    iz.push({ p: 'groq', model: g.model, gorev, iptal: ac.signal.aborted });
    if (gorev === 'arama') return gq(JSON.stringify(ARAMA));
    if (gorev === 'yazim') return o.groqYazim ? o.groqYazim() : gq(JSON.stringify(YAZAR));
    if (gorev === 'anlam') return o.anlam503 ? hataY(503) : gq(o.anlamYaniti ? o.anlamYaniti(us) : anlamYanit(us));
    if (gorev === 'not') return gq(JSON.stringify({ r: [] }));
    return gq('{}');
  };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = console.error = console.warn = (...x) => log.push(x.join(' '));
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' },
      body: JSON.stringify(Object.assign({ action: 'research', topic: 'Rönesans sanatının gelişimi', slideCount: 6, contentCount: 3, tone: 'academic', language: 'tr', meaningCheck: true, expandNotes: true }, govde || {})) }));
    return { status: x.status, j: await x.json().catch(() => null), iz, log }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const maddeler = (j) => (j && j.slides || []).flatMap((s) => s.bullets || []);
const gemYanlis = (iz) => iz.filter((x) => x.p === 'gemini' && !/^gemini-[\w.-]+$/.test(x.model));

/* =============================== C · kesilen anlam yanıtı (gerçek işleyici) =============================== */
const kesikYanit = (us, on) => { let P = []; try { P = JSON.parse(us); } catch { P = []; } const r = P.slice(0, on).map((p) => ({ k: p.k, v: 'ok', fix: '', why: 'kaynakta var' }));
  return '{"r":[' + r.map((x) => JSON.stringify(x)).join(',') + ',{"k":"' + (P[on] ? P[on].k : 'x') + '","v":"ok","why":"ke'; };
test('C1 kesilen (MAX_TOKENS) anlam yanıtı gerçek işleyicide: tamamlanan kararlar işlenir, kalan iddialar DENETLENMEDİ kalır (destekli sayılmaz), kapı "kısmi"', async () => {
  const r = await kos({}, { anlamYaniti: (us) => kesikYanit(us, 2), anlamFinish: 'MAX_TOKENS' }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));
  const k = r.j.engine.kapi; assert.ok(k.iddia > 2, 'en az 3 iddia: ' + JSON.stringify(k)); assert.equal(k.denetlenen, 2, JSON.stringify(k)); assert.equal(k.denetim, 'kismi', JSON.stringify(k));
  assert.ok(r.log.some((l) => /"kesik":1/.test(l)), 'kesik çağrı günlüğü');
});
test('C2 aynı yanıt bütün kayıtları tamamsa (STOP) yine tam denetim; kesik + hiç tamamlanmış kayıt yok → davranış eski gibi (denetim yapılamadı), destekli sayılmaz', async () => {
  const t = await kos(); assert.equal(t.j.engine.kapi.denetlenen, t.j.engine.kapi.iddia);
  const r = await kos({}, { anlamYaniti: () => '{"r":[{"k":"s1.b0","v":"o', anlamFinish: 'MAX_TOKENS' }); const k = r.j.engine.kapi; assert.equal(k.denetlenen, 0); assert.notEqual(k.denetim, 'tamam');
});
test('C3 kesik yanıttaki geçersiz/bilinmeyen/yinelenen kayıt destek sayılmaz: yalnız gönderilmiş kimlik + geçerli karar bir kez sayılır', async () => {
  const r = await kos({}, { anlamFinish: 'MAX_TOKENS', anlamYaniti: (us) => { const P = JSON.parse(us); const a = P[0].k, b = P[1].k;
    return '{"r":[{"k":"' + a + '","v":"ok"},{"k":"' + a + '","v":"unsupported"},{"k":"uydurma.b9","v":"ok"},{"k":"' + b + '","v":"belki"},{"k":"' + P[2].k + '","v":"ok","why":"ke'; } });
  const k = r.j.engine.kapi; assert.equal(k.denetlenen, 1, 'yalnız ilk geçerli kayıt: ' + JSON.stringify(k)); assert.equal(k.denetim, 'kismi');
});
test('C4 jsonDiziAnahtar: sahibi anahtarın yinelenmesi onarılır; farklı anahtar (headers/src) onarılmaz ve veri başka alana aktarılmaz; geçerli JSON aynı; gerçek belge yanıtı hâlâ okunur', () => {
  const S = readSource('supabase/functions/sunum-research/index.ts'), J = new Function(derle(S.slice(S.indexOf('const jsonOnar = '), S.indexOf('const yazimTamam'))) + ';return {jsonCoz}')();
  assert.deepEqual(J.jsonCoz('{"rows":[["a",1],"rows":[["b",2]]]}'), { rows: [['a', 1], ['b', 2]] });
  assert.equal(J.jsonCoz('{"rows":[["a",1],"headers":[["b",2]]]}'), null);
  assert.equal(J.jsonCoz('{"slides":[{"src":[1],"bullets":["x"],"title":"t","table":{"rows":[["a"],"headers":[["b"]]]}}]}'), null);
  assert.deepEqual(J.jsonCoz('{"rows":[["a",1],["b",2]],"headers":["x"]}'), { rows: [['a', 1], ['b', 2]], headers: ['x'] });
  assert.deepEqual(J.jsonCoz('{"a":{"rows":[["a"],"rows":[["b"]]]},"b":{"rows":[["c"]]}}'), { a: { rows: [['a'], ['b']] }, b: { rows: [['c']] } });
  const f = require('node:path').join(process.env.HOME, 'Documents/acadex-bplus-96/genel-kabul/ham/46-research-yazim.response.json');
  if (require('node:fs').existsSync(f)) { const o = J.jsonCoz(JSON.parse(require('node:fs').readFileSync(f, 'utf8')).candidates[0].content.parts.map((p) => p.text || '').join('')); assert.equal(o.slides.length, 9); }
});
/* =============================== A · bileşene bağlı boyut =============================== */
const SRVK = readSource('supabase/functions/sunum-research/index.ts');
const B96 = new Function(derle(SRVK.slice(SRVK.indexOf('const B96: any = (() => {'), SRVK.indexOf('/* #96 son */'))) + '; return B96;')();
const gr = (talimat, dil) => { const v = B96.verilenAl(talimat); return B96.gereksinim('x', v.kalan, dil || 'en', 12, () => 8); };
const sl = (title, ...b) => ({ title, kind: 'list', bullets: b, src: [1] });
test('A1 karşı örnek (TR + EN): "yalnız güneş ve rüzgârın avantajı" hidroelektrik için avantaj şartı doğurmaz; genel kapsam herkese bağlanır', () => {
  let g = gr('Güneş, rüzgâr ve hidroelektrik enerjisini açıkla. Yalnız güneş ve rüzgâr enerjisinin avantajlarını karşılaştır.', 'tr');
  assert.deepEqual(g.boyutBilesen, { 'Güneş': ['avantaj'], 'rüzgâr': ['avantaj'], 'hidroelektrik enerjisi': [] });      /* v1.0 akademik: bileşen adı hâl ekinden arındırıldı (…enerjisini → …enerjisi) */
  g = gr('Explain solar, wind and hydroelectric power. Compare the advantages of solar and wind only.');
  assert.deepEqual(g.boyutBilesen, { solar: ['avantaj'], wind: ['avantaj'], 'hydroelectric power': [] });
  g = gr('Explain solar, wind and hydroelectric power. Cover their advantages and limitations.'); assert.deepEqual(Object.values(g.boyutBilesen).map((x) => x.join()), ['avantaj,dezavantaj', 'avantaj,dezavantaj', 'avantaj,dezavantaj']);
  g = gr('Sözleşme, haksız fiil ve sebepsiz zenginleşmeyi açıkla. Bunların sınırlamalarını değerlendir.', 'tr'); assert.ok(Object.values(g.boyutBilesen).every((x) => x.join() === 'dezavantaj'));
  g = gr('Explain mitosis, meiosis and binary fission. For each process cover applications. Compare the limitations of mitosis and meiosis.');
  assert.deepEqual(Object.fromEntries(Object.entries(g.boyutBilesen).map(([k, v]) => [k, v.slice().sort().join()])), { mitosis: 'dezavantaj,kullanim', meiosis: 'dezavantaj,kullanim', 'binary fission': 'kullanim' });
});
test('A2 uçtan uca (gerekEksik): avantajı yazılmış güneş+rüzgâr tamam; hidroelektrik için avantaj aranmaz; boyut dışlanan bileşende avantaj eksikliği eksik sayılmaz, hedef bileşende sayılır', () => {
  const g = gr('Explain solar, wind and hydroelectric power. Compare the advantages of solar and wind only.');
  const slides = [sl('Solar power', 'Solar panels convert sunlight into electricity with no fuel cost and low emissions [1]', 'A major advantage of solar power is the falling module price and modular installation [1]'),
    sl('Wind power', 'Wind turbines convert kinetic energy of moving air into electricity at high capacity factors [1]', 'The main advantage of wind power is low operating cost once the turbine is built [1]'),
    sl('Hydroelectric power', 'Hydroelectric power dams convert the potential energy of stored water into electricity through turbines [1]', 'Reservoirs also regulate river flow and store water for irrigation seasons [1]')];
  const e = B96.gerekEksik(g, slides, () => 'ok', [{ id: 1, text: 'Solar wind hydroelectric power sources.' }]);
  assert.deepEqual([...e], [], 'hiçbiri eksik değil: ' + JSON.stringify([...e]));
  const slides2 = slides.slice(); slides2[0] = sl('Solar power', 'Solar panels convert sunlight into electricity with no fuel cost and low emissions [1]', 'Photovoltaic cells are made of semiconductor layers that release electrons [1]');
  const e2 = B96.gerekEksik(g, slides2, () => 'ok', [{ id: 1, text: 'x' }]); assert.deepEqual([...e2], ['solar'], 'solar için avantaj gerçekten eksik'); assert.deepEqual(e2.boyut.get('solar'), ['avantaj']); assert.ok(!e2.boyut.has('hydroelectric power'));
});

/* =============================== B · hesap: aritmetik, formül, yüzde, kök =============================== */
const kopya = (x) => JSON.parse(JSON.stringify(x));
const tut = (not, bullets, srcs) => { const bp = B96.hazirla('x', not, 'en', 14, 10, srcs, ''); return B96.isleOrtak(kopya({ title: 'x', plan: [], slides: [{ title: 'Screening metrics', kind: 'list', src: [1], bullets }] }), bp, srcs).iz; };
const SRC_P = [{ id: 1, title: 'Diagnostic accuracy', text: 'PPV = TP / (TP + FP). NPV = TN / (TN + FN).' }];
const NOT_P = 'Screening test with TP = 540, FP = 970, TN = 18,430 and FN = 60 for PPV and NPV. Compute PPV with a worked example.';
const nedenler = (iz) => iz.eksik.map((x) => x.neden + ':' + x.olcu).sort();
test('B1 aritmetik doğru ama FORMÜL yanlış (PPV yerine FP/(TP+FP)): doğru sayılmaz, ayrı nedenle eksik; doğru formül kapsanır ve anlam "formul" olarak işaretlenir', () => {
  const yan = tut(NOT_P, ['PPV: 970 / (540 + 970) = 64.2%'], SRC_P); assert.ok(nedenler(yan).includes('gorunur_formul_uyusmuyor:PPV'), JSON.stringify(yan.eksik));
  const dog = tut(NOT_P, ['PPV: 540 / (540 + 970) = 35.8%'], SRC_P); assert.ok(!nedenler(dog).some((x) => /:PPV$/.test(x)), JSON.stringify(dog.eksik));
  const g = dog.gorunur.find((x) => x.olcu === 'PPV'); assert.equal(g.anlam, 'formul'); assert.equal(g.kok, 'kullanici');
});
test('B2 aynı ölçü için doğru ve yanlış iki çözülmüş örnek: doğru olan yanlışı GİZLEMEZ (eksik, gorunur_hesap_yanlis)', () => {
  const iz = tut(NOT_P, ['PPV: 540 / (540 + 970) = 35.8%', 'Worked PPV check: 540 / (540 + 970) = 55.8%'], SRC_P); assert.ok(nedenler(iz).includes('gorunur_hesap_yanlis:PPV'), JSON.stringify(iz.eksik));
});
test('B3 yüzde işareti yok: sonucun 100 katı doğru sayılmaz; "%" ya da "percent" varsa sayılır', () => {
  const SRC = [{ id: 1, title: 'Liquidity', text: 'Debt ratio = total debt / total assets.' }]; const NOT = 'Compute the debt ratio with a worked example.';
  const k = (b) => nedenler(tut(NOT, [b], SRC)).filter((x) => /Debt ratio/.test(x));
  assert.ok(k('Debt ratio: 50 / 200 = 25').length > 0, 'işaretsiz 25 = 0,25 × 100 kabul edilmemeli'); assert.equal(k('Debt ratio: 50 / 200 = 0.25').length, 0); assert.equal(k('Debt ratio: 50 / 200 = 25%').length, 0); assert.equal(k('Debt ratio: 50 / 200 = 25 percent').length, 0);
});
test('B4 kullanıcı girdisi verilmişken girdiye dayanmayan örnek kullanıcı hesabı sayılmaz (varsayımsal örnek istenmedikçe); istendiyse kök "ornek" olarak kapsanır; kullanıcı sayılarından kurulan hesap "kullanici"', () => {
  const SRC = [{ id: 1, title: 'Margins', text: 'Gross margin = gross profit / revenue.' }], B = ['Gross margin: 200 / 500 = 40%'], T = 'For the shop to compute the gross margin: revenue = 100; cost = 60; units = 5.';
  const iz1 = tut(T, B, SRC); assert.ok(nedenler(iz1).includes('gorunur_hesap_kullanici_degil:Gross margin'), JSON.stringify(iz1.eksik));
  const iz2 = tut(T + ' Also give a hypothetical example.', B, SRC); const g = iz2.gorunur.find((x) => /margin/i.test(x.olcu)); assert.equal(g.kok, 'ornek', JSON.stringify(iz2.gorunur));
  const iz3 = tut(T, ['Gross margin: (100 - 60) / 100 = 40%'], SRC); const g3 = (iz3.gorunur || []).find((x) => /margin/i.test(x.olcu)); assert.ok(!g3 || g3.kok === 'kullanici', JSON.stringify(iz3));
});
test('B5 formül kaynakta ayrıştırılamıyorsa yalnız ARİTMETİK doğrulanmış işaretlenir (anlam doğrulanmış gibi gösterilmez); kullanıcı girdisi yoksa kök "bilinmiyor"', () => {
  const SRC = [{ id: 1, title: 'Ratio', text: 'Debt ratio = total debt / total assets. Debt ratio is useful.' }];
  const iz = tut('Compute the debt ratio with a worked example.', ['Debt ratio: 50 / 200 = 25%'], SRC); const g = iz.gorunur.find((x) => /debt ratio/i.test(x.olcu)); assert.equal(g.anlam, 'aritmetik'); assert.equal(g.kok, 'bilinmiyor');
});

/* =============================== E · kaynak bağlamı =============================== */
test('E1 anlam isteği bağlam taşır (slayt başlığı, tablo sütun başlıkları, konu) ve bağlam kuralları + "rel" alanı istemde; kaynak kalitesi ≠ iddia desteği kuralı istemde', async () => {
  let sys = '', P = null; await kos({}, { anlamSys: (s, u) => { sys = s; try { P = JSON.parse(u); } catch { P = null; } } });
  assert.ok(/RELEVANCE/.test(sys) && /"rel":"on\|off"/.test(sys) && /SAME column\/axis/.test(sys) && /do not lower a verdict because the source looks weak/.test(sys) && /Rönesans sanatının gelişimi/.test(sys), sys.slice(-900));
  assert.ok(Array.isArray(P) && P.length > 0 && P.every((x) => typeof x.slide === 'string' && x.slide.length > 0), JSON.stringify(P && P[0]));
});
test('E2 destekli ama KONU DIŞI olgu ("rel":"off") yanlış ya da kanıtsız sayılmaz: silinmez, uyarılı kalır (mislabel yolu), kapı "sorunlu"; rel olmayan ok yanıtı aynen destekli', async () => {
  const bas = await kos(); assert.equal(bas.j.engine.kapi.denetim, 'sorunlu', 'taban: sayılı/mutlak iki açık iddia zaten sorunlu'); const ref = maddeler(bas.j).length;
  const r = await kos({}, { anlamYaniti: (us) => { const P = JSON.parse(us); return JSON.stringify({ r: P.map((p, i) => ({ k: p.k, v: 'ok', rel: i === 0 ? 'off' : 'on', fix: '', why: i === 0 ? 'konu dışı istatistik' : '' })) }); } });
  assert.equal(r.status, 200); const k = r.j.engine.kapi; assert.equal(k.denetim, 'sorunlu', JSON.stringify(k)); assert.equal(maddeler(r.j).length, ref, 'hiçbir madde silinmedi');
  assert.ok(r.j.slides.some((s) => (s.warn || []).length > 0), 'konu dışı iddia uyarılı'); assert.equal(k.karar.desteksiz, 0, 'doğrulanamayan (unsupported) sayılmadı: ' + JSON.stringify(k.karar)); assert.ok(k.karar.celiskili >= 1);
  const ok2 = await kos({}, { anlamYaniti: (us) => JSON.stringify({ r: JSON.parse(us).map((p) => ({ k: p.k, v: 'ok', fix: '', why: '' })) }) }); assert.equal(ok2.j.engine.kapi.denetim, 'tamam');
});
test('E3 "rel":"off" yalnız ok kararını etkiler: unsupported + rel off, desteksiz kalır (konu dışı etiketi kanıtsızlığı örtmez); Groq (dar bağlam) yolunda alan/istem yok', async () => {
  const r = await kos({}, { anlamYaniti: (us) => JSON.stringify({ r: JSON.parse(us).map((p) => ({ k: p.k, v: 'unsupported', rel: 'off', fix: '', why: 'kaynakta yok' })) }) });
  assert.ok(r.j.engine.kapi.karar.desteksiz > 0, JSON.stringify(r.j.engine.kapi.karar));
  let sys = ''; await kos({}, { env: { GEMINI_API_KEY: '' }, anlamSys: (s) => { sys = s; } }); assert.ok(!/RELEVANCE/.test(sys));
});

/* =============================== D · zorunlu akademik eksik sessiz kalmaz =============================== */
const INK = readSource('js/acadex-ink.js');
test('D1 öncelik sınıfları: yalnız zorunlu akademik kodlar (güvenlik, istenen veri/bölüm/sayfa, hesap, atıf) "akademik açık" sayılır; biçim kodları ve info sayılmaz', () => {
  const L = new Function('arr', INK.slice(INK.indexOf('  var IM_AKADEMIK = '), INK.indexOf('  var imAkademikNot')) + INK.slice(INK.indexOf('  var imAkademikNot'), INK.indexOf('  var imOtoBasla = ')) + '; return { imAkademikAcik, imAkademikNot };')((x) => (Array.isArray(x) ? x : []));
  const b = (code, severity) => ({ code, severity: severity || 'warning' });
  assert.equal(L.imAkademikAcik([b('LONG_BULLETS'), b('TEXT_OVERFLOW'), b('REQUIRED_DATA_MISSING', 'error'), b('SECTION_DROPPED'), b('CALCULATION_MISMATCH'), b('CITATION_MISMATCH', 'info'), b('SAFETY_VALUE_CONFLICT', 'error'), b('SLIDE_COUNT_UNDER')]), 5);
  assert.equal(L.imAkademikAcik([b('LONG_BULLETS'), b('LOW_CONTRAST')]), 0); assert.equal(L.imAkademikAcik(null), 0);
  assert.match(L.imAkademikNot(3, false), /3 zorunlu akademik eksik açık.*biçim düzeltmesi bunları kapatmaz/); assert.match(L.imAkademikNot(2, true), /2 mandatory academic gap\(s\) remain open/); assert.equal(L.imAkademikNot(0, false), '');
});
test('D2 otomatik akış sözleşmesi: onay isteyen iş hâlâ otomatik uygulanmaz (süzgeç aynen), biçim işi sonrası açık akademik eksik rapora yazılır; hiçbir iş yapılmadıysa yeni kutu çıkmaz', () => {
  const i = INK.indexOf('  var imOtoBasla = '), seg = INK.slice(i, INK.indexOf('  var imSonQa = ', i));
  assert.ok(/P\.oto = P\.oto\.filter\(function \(p\) \{ return !p\.onay && p\.tur !== 'notbos'; \}\)/.test(seg), 'onay süzgeci değişmedi');
  assert.ok(/imAkademikAcik\(qaListe\(d\)\.bulgu\)/.test(seg) && !/imKaydet\(d, \{ yapilan: \[\] \}/.test(seg) && /iyileştirme yaptı\.' \+ akT/.test(seg));
});
summary();
