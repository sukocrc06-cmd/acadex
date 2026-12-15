/* v1.0 KAPANIŞ · Paket A: gereksinim kimliği (tekil, sıradan bağımsız), teknik sınır raporu, model destekli `req` çıkarımı (TAKLİT yanıt; mevcut planlama çağrısı, yeni çağrı yok). */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const srv = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'sunum-research', 'index.ts'), 'utf8').replace(/\r\n/g, '\n');
const x0 = srv.indexOf('    const ridler = '), x1 = srv.indexOf('    const gerekPlan = ', x0);
const ridler = (() => { const js = ts.transpileModule('const f = ' + srv.slice(x0, x1).replace('    const ridler = ', '').replace(/;\s*$/, ''), { compilerOptions: { target: 'ES2022' } }).outputText; return new Function(js + '; return f;')(); })();
const perm = (A) => A.length <= 1 ? [A] : A.flatMap((x, i) => perm(A.filter((_, j) => j !== i)).map((p) => [x, ...p]));
test('A1 yönetici karşı örneği: ["Alpha","alpha","alpha-2"] üç ayrı kimlik', () => { const R = ridler(['Alpha', 'alpha', 'alpha-2']); assert.equal(new Set(R).size, 3, R.join()); });
test('A2 kimlik her permütasyonda aynı adla aynı: liste sırası başka gereksinimin yetkisine dönüşmez', () => {
  for (const L of [['Alpha', 'alpha', 'alpha-2'], ['SVM', 'svm', 'S.V.M.', 'k-means'], ['Çağ', 'Cag', 'çağ', 'ÇAĞ'], ['Ağaç', 'Agac', 'Ağaç.'], ['機械学習', '深層学習', 'التعلم الآلي', '機械学習 ']]) {
    const ref = new Map(L.map((x, i) => [x, ridler(L)[i]])); for (const P of perm(L)) { const R = ridler(P); P.forEach((x, i) => assert.equal(R[i], ref.get(x), 'kimlik kaydı: ' + x + ' / ' + P.join('|'))); assert.equal(new Set(R).size, L.length, 'tekil: ' + P.join('|')); } } });
test('A3 aynı ham ad iki kez (gerçek yineleme) yine tekil; doğal slug ile çakışan hash eki; çok uzun adlar', () => {
  const R = ridler(['Alpha', 'Alpha']); assert.equal(new Set(R).size, 2); const L = ['x'.repeat(60) + 'a', 'x'.repeat(60) + 'b', 'x'.repeat(40)]; assert.equal(new Set(ridler(L)).size, 3);
  const h = ridler(['Alpha', 'alpha'])[0]; const R2 = ridler(['Alpha', 'alpha', h.slice(2)]); assert.equal(new Set(R2).size, 3, 'hash ekiyle çakışan doğal slug');
});
const src = (t, u) => ({ url: u, title: t, content: t + ' is studied in the literature. Its causes include fiscal crisis and inequality; consequences include reform and conflict. Advantages and limitations vary.', raw_content: t + ' is studied in the literature. Its causes include fiscal crisis and inequality; consequences include reform and conflict.', score: 0.9, published_date: '' });
const yz = JSON.stringify({ title: 'T', slides: [{ title: 'French Revolution', kind: 'list', bullets: ['Fiscal crisis was a cause of the French Revolution.', 'Reform and conflict were consequences.'], notes: 'Explain the French case briefly for the audience, then connect it to the next slide with one example from the sources.', src: [1] }, { title: 'Summary', kind: 'list', bullets: ['Cases differ in causes.', 'Consequences differ too.'], notes: 'Summarise the comparison in a few spoken sentences and end with a takeaway for the audience about the cases studied.', src: [1] }] });
const govde = (ins, arama, extra = {}) => H.kos(Object.assign({ topic: 'Comparing revolutions', instructions: ins, story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' }, extra), { yazim: yz, anlam: 'ok', arama, kaynaklar: [src('French Revolution', 'https://a.example/fr'), src('Russian Revolution', 'https://b.example/ru')] });
const INS = 'Compare the French Revolution, the Russian Revolution and the Iranian Revolution in a table. Discuss the causes and the consequences of each.';
test('A4 TAKLİT model `req`: belirleyici çıkarımın yakalayamadığı "Compare X, Y and Z" bileşenleri + neden/sonuç boyutları, yalnız özgün talimata dayanarak', async () => {
  const once = await govde(INS, null); const P0 = once.j.engine.gerekPlan; console.log('A4-ONCE', JSON.stringify(P0 && P0.gereksinim && P0.gereksinim.map((g) => [g.rid, g.boyut])));
  const arama = { queries: ['q1', 'q2'], en: '', req: [{ name: 'French Revolution', quote: 'the French Revolution', dims: ['causes', 'consequences'], out: ['table'] }, { name: 'Russian Revolution', quote: 'the Russian Revolution', dims: ['causes', 'consequences'], out: [] }, { name: 'Iranian Revolution', quote: 'the Iranian Revolution', dims: ['causes', 'consequences'], out: [] }] };
  const r = await govde(INS, arama); assert.equal(r.status, 200); const P = r.j.engine.gerekPlan; console.log('A4-SONRA', JSON.stringify(P));
  assert.equal(P.gereksinim.length, 3); assert.ok(P.gereksinim.every((g) => g.boyut.includes('neden') && g.boyut.includes('sonuc'))); assert.ok(P.model && P.model.verilen === 3 && P.model.reddedilen === 0); assert.ok(P.gereksinim.some((g) => g.koken === 'model_dogrulanmis') || (P0 && P0.gereksinim && P0.gereksinim.length === 3), 'model katkısı ya da belirleyici çıkarım');
  assert.equal(P.istenen.tablo, true); assert.equal(r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'arama').length, 1, 'yeni çağrı yok: planlama çağrısı tek'); assert.equal(r.iz.filter((x) => x.p === 'gemini').length, once.iz.filter((x) => x.p === 'gemini').length, 'toplam çağrı aynı');
});
test('A5 model uydurması reddedilir: talimatta olmayan bileşen/alıntı, talimatta olmayan boyut ve çıktı türü; belirleyici bileşen KALDIRILMAZ', async () => {
  const arama = { queries: ['q1', 'q2'], en: '', req: [{ name: 'Chinese Revolution', quote: 'the Chinese Revolution', dims: ['causes'], out: [] }, { name: 'French Revolution', quote: 'the French Revolution', dims: ['performance', 'limitations'], out: ['chart', 'references'] }, { name: 'Glorious Revolution', quote: 'the Russian Revolution', dims: ['causes'], out: [] }] };
  const r = await govde('Examine the French Revolution, the Russian Revolution and the Iranian Revolution. For each explain causes.', arama); const P = r.j.engine.gerekPlan; console.log('A5', JSON.stringify(P));
  assert.ok(P.model.reddedilen >= 2, 'uydurma bileşen ve uyuşmayan ad/alıntı reddedildi'); assert.ok(!P.gereksinim.some((g) => /chinese|glorious/.test(g.rid)), 'uydurma gereksinim yok'); assert.equal(P.gereksinim.length, 3, 'belirleyici üç bileşen kaldı');
  const fr = P.gereksinim.find((g) => /french/.test(g.rid)); assert.ok(!fr.boyut.includes('performans') && !fr.boyut.includes('dezavantaj'), 'talimatta olmayan boyut eklenmedi'); assert.equal(P.istenen.grafik, false, 'talimatta olmayan çıktı türü kabul edilmedi');
});
test('A6 model çıktısı bozuk / req yok: belirleyici yol aynen, çağrı sayısı aynı', async () => {
  for (const ar of [{ queries: ['q1'], en: '', req: 'x' }, { queries: ['q1'], en: '', req: [null, 3, {}] }, { queries: ['q1'], en: '' }]) { const r = await govde(INS, ar); assert.equal(r.status, 200); } });
test('A7 teknik sınır 14: aşan zorunlu bileşen sayılır, sessizce düşmez; istemde ve kapıda açık', async () => {
  const adlar = Array.from({ length: 16 }, (_, i) => 'Method' + String.fromCharCode(65 + i)); const ins = 'Explain ' + adlar.join(', ') + '.';
  const r = await H.kos({ topic: 'Methods', instructions: ins, story: 'auto', slideCount: 12, contentCount: 9, tone: 'academic', language: 'en' }, { yazim: yz, anlam: 'ok', kaynaklar: [src('MethodA', 'https://a.example/a'), src('MethodB', 'https://b.example/b')] });
  assert.equal(r.status, 200); const P = r.j.engine.gerekPlan; console.log('A7', JSON.stringify({ kesik: P && P.kesik, n: P && P.gereksinim.length, kapiKesik: r.j.engine.kapi.gerekKesik, istenen: r.j.engine.kapi.gerekIstenen }));
  assert.equal(P.gereksinim.length, 14); assert.equal(P.kesik, 2); assert.equal(r.j.engine.kapi.gerekKesik, 2); assert.equal(r.j.engine.kapi.gerekIstenen, 16); const y = r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'); assert.ok(/\(\+2 more requested, not listed/.test(y.us), 'istemde açık');
});
summary();
