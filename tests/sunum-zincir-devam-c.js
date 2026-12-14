/* #ZD Paket C: belge denetiminde iddia → pasaj seçimi. Kayıtlı GERÇEK yazım yanıtı + gerçek belge parçaları (makale CC BY); model yanıtı TAKLİT (yalnız gönderilen istek ölçülür). */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-zd-belge.json'), 'utf8'));
const kos = (o) => H.kos({ topic: FX.topic, sourceTitle: 'Sele ve Chugunova (2024).pdf', sourceText: FX.sourceText, sourceDocId: H.P0.id, story: 'auto', slideCount: 12, contentCount: 9, language: 'tr' }, Object.assign({ yazim: FX.yazim, parca: FX.parca }, o));
const ol = async () => { const r = await kos({ anlam: 'ok' }); const g = r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam'); assert.equal(g.length, 1); return { r, it: JSON.parse(g[0].us) }; };
test('C1 ölçüm: kanıt ifadesi iddianın denetim pasajında mı (önce/sonra)', async () => {
  const { it } = await ol(); let var_ = 0, yok = [], top = 0;
  for (const [k, ifade] of Object.entries(FX.kanit)) { const x = it.find((y) => y.k === k); if (!x) continue; top++; if (x.source.toLowerCase().includes(ifade.toLowerCase())) var_++; else yok.push(k); }
  console.log('PASAJ-OLCUM kanıt pasajı seçilen: ' + var_ + '/' + top + ' ; eksik: ' + yok.join(','));
  if (process.env.ZD_BEKLE) assert.ok(var_ >= +process.env.ZD_BEKLE, var_ + ' < ' + process.env.ZD_BEKLE);
});
test('C2 kayıtlı GERÇEK anlam yanıtı uygulanınca: kanıtı seçilemeyen iddialar desteksiz/çelişkili sayılmaz', async () => {
  const r = await kos({ anlam: { metin: FX.anlam } }); assert.equal(r.status, 200);
  const e = r.j.engine, m = e.meaning || r.j.meaning || {}; const kk = e.kapi || {};
  console.log('ANLAM-OLCUM', JSON.stringify({ karar: kk.karar, kapsam: kk.kapsam && { aday: kk.kapsam.aday, denetlenen: kk.kapsam.denetlenen }, denetim: kk.denetim, }));
  /* önce (#ZD-C yok): desteksiz 17, çelişkili 4, denetlenmeyen 0, denetim "sorunlu" (aynı kayıtlı yanıt, ölçüldü 14.12) */
  assert.ok(kk.karar.desteksiz <= 8 && kk.karar.celiskili <= 2, 'desteksiz/çelişkili azaldı'); assert.ok(kk.karar.denetlenmeyen >= 10, 'kanıtı seçilemeyen denetlenmedi sayıldı'); assert.equal(kk.denetim, 'kismi'); assert.equal(kk.karar.destekli, 10, 'v1.0 C2: kanıt görülmeden verilen 4 olumlu karar artık destek sayılmaz (14→10); doğru kararlar korundu');
});
summary();
