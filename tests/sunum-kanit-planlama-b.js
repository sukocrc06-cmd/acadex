/* v1.0 Kanıt odaklı planlama · B/D: yazım öncesi gereksinim kaydı, çakışmasız kimlik, plan → yazım istemi → kapsam denetimi aynı kimliklerle. Taklit sağlayıcı; ağ yok. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const srv = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'sunum-research', 'index.ts'), 'utf8').replace(/\r\n/g, '\n');
const x0 = srv.indexOf('    const ridler = '), x1 = srv.indexOf('    const gerekPlan = ', x0); assert.ok(x0 > 0 && x1 > x0);
const ridler2 = (() => { const js = ts.transpileModule('const f = ' + srv.slice(x0, x1).replace('    const ridler = ', '').replace(/;\s*$/, ''), { compilerOptions: { target: 'ES2022' } }).outputText; return new Function(js + '; return f;')(); })();
test('B1 kimlik çakışması: harf büyüklüğü, noktalama, 40 harf kesilmesi ve Latin olmayan adlar ayrı kimlik alır; aynı girdi aynı kimlik', () => {
  const R = ridler2(['SVM', 'svm', 'S.V.M.', 'Finite element method', 'Finite-element method']); assert.equal(new Set(R).size, 5); assert.deepEqual(R, ridler2(['SVM', 'svm', 'S.V.M.', 'Finite element method', 'Finite-element method']));
  const uzun = 'Comparison of the finite element method with the finite volume method in structural analysis'; const U = ridler2([uzun + ' A', uzun + ' B']); assert.equal(new Set(U).size, 2, 'kesilen uzun adlar'); assert.ok(U.every((x) => x.length <= 56));
  const N = ridler2(['機械学習', '深層学習', 'التعلم الآلي', 'Ağaçlar', 'Ağaçlar']); assert.equal(new Set(N).size, 5, 'Latin olmayan adlar çakışmaz: ' + N.join()); assert.ok(N.every((x) => /^g:[a-z0-9-]+$/.test(x)));
});
const src = (t, u, m) => ({ url: u, title: t, content: m(t), raw_content: m(t), score: 0.9, published_date: '' });
const govde = (m) => m + ' is a numerical method for partial differential equations. Its advantages include flexibility and accuracy; its limitations include cost and mesh sensitivity; typical applications include structures, fluids and heat transfer. Performance depends on mesh quality and solver choice.';
const yz = JSON.stringify({ title: 'Numerical methods compared', slides: [
  { title: 'Finite element method', kind: 'list', bullets: ['The finite element method offers flexibility and accuracy.', 'Its limitations include cost and mesh sensitivity.'], notes: 'Explain the finite element method briefly for the audience, then connect it to the next slide with one example from the sources.', src: [1] },
  { title: 'Finite volume method', kind: 'list', bullets: ['The finite volume method is applied to fluids and heat transfer.', 'Performance depends on mesh quality and solver choice.'], notes: 'Explain the finite volume method briefly for the audience and compare it with the previous slide using one detail from the sources.', src: [2] },
  { title: 'Summary', kind: 'list', bullets: ['Methods differ in cost and mesh sensitivity.', 'Applications include structures and fluids.'], notes: 'Summarise the comparison in a few spoken sentences and end with a takeaway for the audience about choosing a method.', src: [1] }] });
const kos = (extra = {}, kay) => H.kos(Object.assign({ topic: 'Numerical methods for engineering', instructions: 'Examine the finite element method, the finite volume method and the finite difference method. For each method explain advantages, limitations, performance and use cases. Include a comparison table.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' }, extra), { yazim: yz, anlam: 'ok', kaynaklar: kay || [src('Finite element method', 'https://a.example/fe', govde), src('Finite volume method', 'https://b.example/fv', govde)] });
test('D1 yazım ÖNCESİ plan: gereksinim başına kimlik, kullanıcı ifadesi, boyutlar, açık kısıt, kaynak adayı; kaynağı olmayan SİLİNMEZ', async () => {
  const r = await kos(); assert.equal(r.status, 200); const P = r.j.engine.gerekPlan; assert.ok(P && P.gereksinim.length === 3, 'üç bileşen planda'); console.log('PLAN', JSON.stringify(P).slice(0, 900));
  P.gereksinim.forEach((g) => { assert.ok(/^g:/.test(g.rid) && g.ifade && g.zorunlu === 1 && g.aciKisit === 1 && g.boyut.length >= 3); });
  assert.equal(P.istenen.tablo, true); const fd = P.gereksinim.find((g) => /difference/.test(g.rid)); assert.equal(fd.durum, 'kaynak_yetersiz', 'kaynağı olmayan bileşen kaynak_yetersiz olarak taşınır'); assert.ok(P.gereksinim.filter((g) => g.durum === 'planlandi').length >= 1);
});
test('D2 aynı kimlikler yazımdan sonra: kapi.gereksinim rid = plan rid; asetat dayanağı ve kaynak adayı taşınır', async () => {
  const r = await kos(); const P = r.j.engine.gerekPlan.gereksinim, G = r.j.engine.kapi.gereksinim; assert.deepEqual(G.map((g) => g.rid), P.map((g) => g.rid), 'rid kümesi ve sırası aynı');
  const fem = G.find((g) => /element/.test(g.rid)); assert.ok(fem.asetat >= 1 && fem.asetatDayanak === 'baslik' && fem.kaynak && fem.ifade); const fd = G.find((g) => /difference/.test(g.rid)); assert.ok(fd.durum !== 'karsilandi' && fd.asetat === null, 'işlenmeyen bileşen eksik, asetatı yok');
});
test('D3 plan modelin istemine kısa satır olarak girer (Gemini, ≥2 bileşen); kaynaksız bileşen "[no source]"; boyut, kimlik ve görülen kaynak', async () => {
  const r = await kos(); const y = r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'); const m = y.us.match(/REQUIREMENT PLAN[^\n]*\n/); assert.ok(m, 'plan satırı'); console.log('PLAN-SATIR', m[0].length, m[0].trim());
  /* v1.0 klasik sözleşme (15.12): boyutlar numaralı ("1 avantaj; 2 dezavantaj …"), model cov kimliğini "g:slug.n" diye geri verebilir */
  assert.ok(/g:finite-element-method "[^"]*" 1 [^|\[]*; 2 [^|\[]*\[\d/.test(m[0]) && /g:finite-difference-method "[^"]*" 1 [^|\[]*\[no source\]/.test(m[0])); assert.ok(m[0].length < 700, 'kısa');
  assert.ok(/COVERAGE FIELD/.test(y.us) && /"cov":\[/.test(y.us), 'cov alanı tarifi tek yazım isteminde'); assert.ok(!r.iz.some((x) => x.gorev === 'cov'), 'yeni çağrı yolu yok');
});
test('D4 plan çıkarılamazsa (tek bileşen / liste yok) eksiksiz kapsam iddiası yok: plan boş, istem satırı yok', async () => {
  const r = await H.kos({ topic: 'Numerical methods for engineering', instructions: 'Make it concise.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' }, { yazim: yz, anlam: 'ok', kaynaklar: [src('Finite element method', 'https://a.example/fe', govde), src('Finite volume method', 'https://b.example/fv', govde)] }); assert.equal(r.status, 200);
  const y = r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'); assert.ok(!/REQUIREMENT PLAN/.test(y.us)); const P = r.j.engine.gerekPlan; assert.ok(!P || P.gereksinim.length === 0, 'çıkarılamayan gereksinim uydurulmaz');
});
test('D5 tarih / sosyal bilim / Türkçe: genel ifade yapısı, konuya özel kural yok (bileşen listesi + her biri için boyut)', async () => {
  const tr = await H.kos({ topic: 'Devrimlerin karşılaştırılması', instructions: 'Fransız Devrimi, Rus Devrimi ve İran Devrimi konularını açıkla. Her devrim için nedenlerini ve sonuçlarını anlat.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'tr' }, { yazim: yz, anlam: 'ok', kaynaklar: [src('Fransız Devrimi', 'https://a.example/fr', govde), src('Rus Devrimi', 'https://b.example/ru', govde)] });
  assert.equal(tr.status, 200); const P = tr.j.engine.gerekPlan; console.log('PLAN-TR', JSON.stringify(P && P.gereksinim && P.gereksinim.map((g) => [g.rid, g.boyut, g.durum]))); assert.ok(P && P.gereksinim.length === 3); assert.equal(new Set(P.gereksinim.map((g) => g.rid)).size, 3);
});
summary();
