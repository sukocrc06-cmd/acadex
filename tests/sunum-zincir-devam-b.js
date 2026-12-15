/* #ZD Paket B + A3: ortak gereksinim sözleşmesi (kararlı kimlik, boyut, durum) sunucudan istemciye ve son QA isteğine. Kayıtlı GERÇEK ML yazım/anlam yanıtı + gerçek Tavily sonuçları; Gemini yanıtı taklit değil kayıt. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, SRV_K, INK };')(require, assert, fs, path, ts, readSource, __dirname);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-zd-ml.json'), 'utf8'));
const calis = () => H.kos({ topic: FX.topic, instructions: FX.instructions, story: 'auto', slideCount: 15, contentCount: 11, tone: 'academic', language: 'tr' }, { yazim: FX.yazim, anlam: { metin: FX.anlam }, kaynaklar: FX.kaynaklar, env: {} });
test('B1 sunucu: her istenen bileşen için kararlı kimlik, boyut, durum; düşen plan öğeleri aynı kimliği taşır', async () => {
  const r = await calis(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); const kp = r.j.engine.kapi, G = kp.gereksinim; if (!G) console.log('ORTAK', JSON.stringify(r.j.engine.ortak).slice(0, 300), (r.log || []).filter((x) => /gerek/.test(x)).slice(0, 4).join(' ## ').slice(0, 600)); if (!G) console.log('KAPI', JSON.stringify(kp).slice(0, 500), 'ENGINE', Object.keys(r.j.engine).join());
  assert.ok(Array.isArray(G) && G.length >= 5, 'gereksinim listesi'); assert.equal(new Set(G.map((x) => x.rid)).size, G.length, 'kimlikler tekil'); assert.ok(G.every((x) => /^g:[a-z0-9-]+$/.test(x.rid) && ['karsilandi', 'eksik', 'desteksiz'].includes(x.durum)));
  assert.equal(G.length, kp.gerekIstenen); assert.equal(G.filter((x) => x.durum !== 'karsilandi').length, kp.gerekEksik);
  const dus = (r.j.engine.sayi.dusen || []).filter((x) => x.gerek); dus.forEach((x) => assert.ok(G.some((g) => g.rid === x.rid), 'düşen öğenin kimliği listede'));
  const r2 = await calis(); assert.deepEqual(r2.j.engine.kapi.gereksinim.map((x) => x.rid), G.map((x) => x.rid), 'kimlik çalıştırmalar arasında kararlı');
  console.log('GEREKSINIM-OLCUM', JSON.stringify(G.map((x) => [x.rid, x.boyut.length, x.durum, x.eksikBoyut.length])));
});
test('A3 istemci: son QA isteği bileşen başına boyutları ve uygulama durumunu taşır; hiçbir bileşen sessizce düşmez', () => {
  const kes = (bas, son) => { const x = H.INK.indexOf(bas), y = H.INK.indexOf(son, x); assert.ok(x > 0 && y > x, bas); return H.INK.slice(x, y); };
  const kod = kes('    var ZB = { avantaj:', "    if (G.length > 8 ||");
  const F = new Function('arr', 'G', 'd', 'kesik', kod + '\nreturn G;');
  const B4 = ['avantaj', 'dezavantaj', 'performans', 'kullanim'], mk = (ad, durum, eks) => ({ rid: 'g:' + ad.toLowerCase().replace(/\W+/g, '-'), ad, boyut: B4, durum, eksikBoyut: eks || [] });
  const ad = ['Denetimli', 'Denetimsiz öğrenme', 'Doğrusal regresyon', 'Lojistik regresyon', 'Karar ağaçları', 'Random Forest', 'SVM', 'KNN', 'K-Means', 'Yapay sinir ağları'];
  const d = { yol: { gereksinim: ad.map((x, i) => (i < 8 ? mk(x, 'desteksiz', B4) : mk(x, 'eksik', B4))).concat([{ rid: 'g:x', ad: 'X', boyut: [], durum: 'karsilandi', eksikBoyut: [] }]) } }, kesik = [];
  const G = F((x) => (Array.isArray(x) ? x : []), ['requested visual: table'], d, kesik); const hepsi = G.join('|');
  ad.forEach((x) => assert.ok(hepsi.includes('"' + x + '"') || hepsi.includes('"' + x.slice(0, 30) + '"'), x + ' satırlarda'));
  assert.ok(/codes: adv=advantages/.test(hepsi) && /need adv,dis,perf,use \| app:desteksiz missing adv,dis,perf,use/.test(hepsi)); assert.ok(hepsi.includes('requested visual: table'), 'eski satır korunur');
  assert.ok(G.slice(0, 8).every((l) => l.length <= 190), 'satır sınırı'); assert.equal(kesik.length, 0, 'kesik yok: ' + kesik.join());
  console.log('QA-NIYET-SATIR', G.length, JSON.stringify(G).length + ' karakter');
});
test('A3 sunucu: son QA istemi adın geçmesinin boyutu karşılamadığını ve app: durumunu söyler', () => { assert.ok(/does NOT cover them/.test(H.SRV_K) && /never \\"covered\\"/.test(H.SRV_K)); });
test('G farklı alan ve dil (mühendislik, İngilizce): kapsanmayan bileşen kimlikle eksik; açık kısıt yalnız bağlı bileşene; konuya özel kural yok', async () => {
  const txt = (m) => m + ' is a numerical method for partial differential equations. Its advantages include flexibility and accuracy; its limitations include cost and mesh sensitivity; typical applications include structures, fluids and heat transfer. Performance depends on mesh quality and solver choice.';
  const src = (t, u) => ({ url: u, title: t, content: txt(t), raw_content: txt(t), score: 0.9, published_date: '' });
  const y = JSON.stringify({ title: 'Numerical methods compared', slides: [
    { title: 'Finite element method', kind: 'list', bullets: ['The finite element method offers flexibility and accuracy.', 'Its limitations include cost and mesh sensitivity.'], notes: 'Explain the finite element method briefly for the audience, then connect it to the next slide with one example from the sources.', src: [1] },
    { title: 'Finite volume method', kind: 'list', bullets: ['The finite volume method is applied to fluids and heat transfer.', 'Performance depends on mesh quality and solver choice.'], notes: 'Explain the finite volume method briefly for the audience and compare it with the previous slide using one detail from the sources.', src: [2] },
    { title: 'Summary', kind: 'list', bullets: ['Methods differ in cost and mesh sensitivity.', 'Applications include structures and fluids.'], notes: 'Summarise the comparison in a few spoken sentences and end with a takeaway for the audience about choosing a method.', src: [1] }] });
  const run = () => H.kos({ topic: 'Numerical methods for engineering', instructions: 'Examine the finite element method, the finite volume method and the finite difference method. For each method explain advantages, limitations, performance and use cases.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' }, { yazim: y, anlam: 'ok', kaynaklar: [src('Finite element method', 'https://a.example/fe'), src('Finite volume method', 'https://b.example/fv'), src('Finite difference method', 'https://c.example/fd')] });
  const r = await run(); assert.equal(r.status, 200); const G = r.j.engine.kapi.gereksinim; console.log('GENEL-OLCUM', JSON.stringify((G || []).map((x) => [x.rid, x.boyut, x.durum, x.eksikBoyut])));
  assert.ok(Array.isArray(G) && G.length === 3, 'üç bileşen'); const fd = G.find((x) => /difference/.test(x.rid)); assert.ok(fd && fd.durum !== 'karsilandi', 'işlenmeyen bileşen kimlikle eksik');
  assert.ok(G.every((x) => x.boyut.includes('avantaj') && x.boyut.includes('kullanim')), 'her bileşen istenen boyutlarla'); assert.ok(G.every((x) => /^g:[a-z0-9-]+$/.test(x.rid)));
});
summary();
