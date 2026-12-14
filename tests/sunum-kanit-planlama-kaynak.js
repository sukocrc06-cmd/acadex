/* v1.0 C3: kaynak niteliği ile pasaj desteği AYRI ölçülür (kayıtlı gerçek ML Tavily sonuçları; model yanıtları TAKLİT). Ağ yok. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const ts = require('typescript'); const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-zd-ml.json'), 'utf8'));
const AKAD = /(?:\.edu(?:\.|\/)|\.ac\.[a-z]{2}\b|arxiv\.org|doi\.org|sciencedirect\.com|springer\.com|nature\.com|ieee\.org|acm\.org|jmlr\.org|nih\.gov|pubmed|researchgate\.net|mit\.edu|stanford\.edu|wikipedia\.org\/wiki)/i;
test('C3 kaynak niteliği ≠ pasaj desteği: ham havuz → seçilen → kullanılan (kayıtlı gerçek Tavily sonuçları)', async () => {
  const r = await H.kos({ topic: FX.topic, instructions: FX.instructions, story: 'auto', slideCount: 14, contentCount: 11, tone: 'academic', language: 'tr' }, { yazim: FX.yazim, kaynaklar: FX.kaynaklar, anlam: 'ok' }); assert.equal(r.status, 200);
  const havuz = FX.kaynaklar, akadHavuz = havuz.filter((x) => AKAD.test(x.url || '')); const e = r.j.engine, tut = (e.butce && e.butce.tutulan) || [], elen = (e.butce && e.butce.elenen) || [];
  const src = r.j.sources || [], kullanilan = new Set(r.j.slides.flatMap((s) => s.src || [])), akadSrc = src.filter((x) => AKAD.test(x.url || ''));
  const m = { havuz: havuz.length, akademikHavuz: akadHavuz.length, tutulan: tut.length || src.length, elenen: elen.length, sunulanKaynak: src.length, akademikSunulan: akadSrc.length, slaytta_kullanilan: kullanilan.size, akademik_kullanilan: akadSrc.filter((x) => kullanilan.has(x.id || x.n)).length };
  m.durum = { akademik_bulundu: akadHavuz.length > 0, akademik_bulundu_secilmedi: Math.max(0, akadHavuz.length - akadSrc.length), secildi_kullanilmadi: Math.max(0, src.length - kullanilan.size), yetersiz: akadHavuz.length === 0 };
  console.log('KAYNAK-OLCUM', JSON.stringify(m)); console.log('ELENEN', JSON.stringify(elen.slice(0, 12).map((x) => [x.id, x.neden, x.oncelik]))); console.log('AKADEMIK-HAVUZ', JSON.stringify(akadHavuz.map((x) => (x.url || '').slice(0, 70))));
  assert.ok(m.havuz >= 10); fs.writeFileSync(path.join(process.env.KANIT_DIR || '/tmp', 'kaynak-olcum.json'), JSON.stringify(m, null, 1));
});
summary();
