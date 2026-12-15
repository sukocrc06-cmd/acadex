/* v1.0 KAPANIŞ · Paket C: kanıt göstergesi bağlama güvenliği (evBul) + tablo satırı/not göstergeleri. Model yanıtı TAKLİT; kayıtlı gerçek yazım + gerçek belge parçaları. Gerçek Flash-Lite uyumu ÖLÇÜLMEDİ. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const srv = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'sunum-research', 'index.ts'), 'utf8').replace(/\r\n/g, '\n');
/* evBul: kaynaktan dilimlenip derlenir (kopya yok) */
const a = srv.indexOf('    const evTok = '), a2 = srv.indexOf('\n', a), b = srv.indexOf('    const evBul = '), b2 = srv.indexOf('\n    const evSatirNot', b);
const evKur = (havuz) => { const js = ts.transpileModule('function F(evHavuz: any[]) { const belgeIsaret: any = { gor: new Set() };\n' + srv.slice(a, a2 + 1) + '\n' + srv.slice(b, b2) + '\nreturn { evBul, evSig }; }', { compilerOptions: { target: 'ES2022' } }).outputText; return new Function(js + '; return F;')()(havuz); };
const tokOf = (t) => new Set((String(t).toLocaleLowerCase('tr').match(/[\p{L}\p{N}]{2,}/gu) || []).filter((w) => !/^(?:src|ref|kaynak|source)\d+$/.test(w)));
const sigOf = (t) => [...tokOf(t)].sort().join(' ');
const kur = (E) => evKur(E.map(([t, ids]) => ({ tok: tokOf(t), ids, sig: sigOf(t) })));
test('C1 aynı sözcük kümesi (içerik imzası) birebir bağlanır', () => { const E = kur([['Participants adjusted their estimates by 11 percent in the experiment', [3]], ['Participants adjusted their estimates by 17 percent in the experiment', [9]]]); assert.deepEqual(E.evBul('Participants adjusted their estimates by 17 percent in the experiment.'), [9]); });
test('C2 benzer ama FARKLI sayılı iddia yanlış göstergeye bağlanmaz (eski Jaccard bağlardı)', () => { const E = kur([['Participants adjusted their estimates by 11 percent in the first experiment with students', [3]]]); assert.deepEqual(E.evBul('Participants adjusted their estimates by 64 percent in the first experiment with students'), []); });
test('C3 aynı kümede iki yakın aday farklı gösterge taşıyorsa bağlanmaz (belirsiz → doğrulanamadı)', () => { const E = kur([['Hiring algorithms were used in the online sample experiment by participants', [3]], ['Hiring algorithms were used in the field sample experiment by participants', [9]]]); assert.deepEqual(E.evBul('Hiring algorithms were used in the sample experiment by participants'), []); });
test('C4 açık en iyi aday (≥ 0,1 önde) bağlanır; ilgisiz iddia bağlanmaz; kısa (<3 sözcük) bağlanmaz', () => { const E = kur([['Oversight increases acceptance of automated decisions among participants in Study 1', [4]], ['Interventions on large errors were rarer than on small errors in the second study', [8]]]); assert.deepEqual(E.evBul('Oversight increases acceptance of automated decisions among participants in Study 1 data'), [4]); assert.deepEqual(E.evBul('Quarterly revenue grew in northern markets'), []); assert.deepEqual(E.evBul('Oversight works'), []); });
test('C5 kaynak etiket artığı ("src1") sayı sayılmaz; metin etiketsiz olsa da bağlanır', () => { const E = kur([['Participants intervened in 60 percent of cases src1', [5]]]); assert.deepEqual(E.evBul('Participants intervened in 60 percent of cases'), [5]); });
/* tablo satırı / konuşmacı notu göstergeleri (gerçek işleyici) */
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const s0 = K.indexOf('const SRV_K = readSource'), s1 = K.indexOf('const BP = '), s2 = K.indexOf('const P0 = '), s3 = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(s0, s1) + '\n' + K.slice(s2, s3) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-zd-belge.json'), 'utf8'));
const kos = (yz) => H.kos({ topic: FX.topic, sourceTitle: 'Sele ve Chugunova (2024).pdf', sourceText: FX.sourceText, sourceDocId: H.P0.id, story: 'auto', slideCount: 12, contentCount: 9, language: 'tr' }, { yazim: typeof yz === 'string' ? yz : JSON.stringify(yz), parca: FX.parca, anlam: 'ok' });
const anlamIt = (r) => JSON.parse(r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam')[0].us);
test('C6 istem: tablo satırı ve not göstergeleri istenir (evT/evN), işaretçi başka alana sızmaz; ek maliyet ölçülür', async () => { const r = await kos(FX.yazim); const y = r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'); assert.ok(/"evT"/.test(y.us) && /"evN"/.test(y.us)); assert.ok(!/⟦p\d+⟧/.test(JSON.stringify(r.j.slides))); console.log('C6-MALIYET', JSON.stringify({ evIstemEkHarf: (y.us.match(/For a table slide also add[^`]*?Never write a marker in any other field\./) || [''])[0].length })); });
test('C7 not göstergesi (evN) denetçiye o pasajı taşır; göstergesiz not eski seçimde kalır; geçersiz/modelin görmediği kimlik atılır', async () => {
  const yz = JSON.parse(FX.yazim), r0 = await kos(yz), it0 = anlamIt(r0), nk = it0.find((c) => /\.n\d+$/.test(c.k)); assert.ok(nk, 'not iddiası var'); const si = +nk.k.split('.')[0];
  const y = r0.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim'), P = new Map(); for (const m of y.us.matchAll(/⟦p(\d+)⟧ ([^\n]*)/g)) P.set(+m[1], m[2]);
  const id = [...P.keys()].find((k) => P.get(k).length > 80 && !String(nk.source).includes(P.get(k).slice(0, 60))); assert.ok(id != null, 'seçimde olmayan pasaj'); yz.slides.forEach((s) => { delete s.evN; }); const sl = yz.slides.filter((s) => s.title)[0];
  /* slayt başlıklarıyla eşleşme: aynı sırada kalan asetat */ const hedef = yz.slides.find((s, i) => i === si) || yz.slides[0]; hedef.evN = 'p' + id; const r1 = await kos(yz), it1 = anlamIt(r1), nk1 = it1.find((c) => c.k === nk.k);
  console.log('C7', JSON.stringify({ k: nk.k, once: String(nk.source).length, sonra: nk1 && String(nk1.source).length, gosterge: r1.j.engine.kapi.kaynakGosterge }));
  assert.ok(r1.j.engine.kapi.kaynakGosterge.gecerli >= r0.j.engine.kapi.kaynakGosterge.gecerli + 1, 'evN sayıldı'); hedef.evN = 'p99999'; const r2 = await kos(yz); assert.ok(r2.j.engine.kapi.kaynakGosterge.gecersiz >= 1, 'geçersiz kimlik sayıldı');
});
summary();
