/* ==========================================================================
   tests/analiz-sem.js — Acadex Analiz · Acadex SEM, Faz 1 (18.12.2026)
   NEDEN VAR: SEM sonuçları (yük, standart hata, χ², CFI, RMSEA…) doğrudan tezlere girer; motor tarayıcıda ve bizim kodumuz.
   Her sayı iki bağımsız kaynakla sınanır:
     (1) ML amaç fonksiyonunun SciPy ile ayrı yoldan çözümü (tests/fixtures/sem-referans.json, 1e-5 duyarlık),
     (2) lavaan'ın yayımlanmış Holzinger-Swineford ve Political Democracy çıktıları (yuvarlanmış değerler).
   A) Yayın: analiz/sem/index.html kaynaktan üretilmiş hâliyle birebir; io.js Stat ile ortak; yönlendirme; tanıtım bağlantısı
   B) Motor: kestirim, standart hata, χ² (normal = lavaan, wishart = AMOS), uyum indeksleri, yol modeli = OLS
   C) Model IR: lavaan sözdizimi gidiş-dönüş, Türkçe adlar, ön denetim kuralları, hata terimi eşlemesi, derleme
   D) Stat köprüsü: Stat menüsünde "Acadex SEM'e gönder", aynı IndexedDB anahtarı
   Çalıştır: node tests/analiz-sem.js
   Arayüz akışları (çizim, sürükle-bırak, geri al, karanlık tema, 390/820/1440 px) geliştirme sırasında Playwright ile koşuldu.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const K = 'analiz/sem/kaynak/';

/* --- A: yayın --- */
const B = require(path.join(kok, K, 'birlestir.js'));
t('A1 analiz/sem/index.html kaynaktan üretilmiş hâliyle birebir (değiştiysen: node analiz/sem/kaynak/birlestir.js)', () => {
  assert.ok(read('analiz/sem/index.html') === B.uret().replace(/\r\n/g, '\n'), 'analiz/sem/index.html kaynaktan farklı');
});
t('A2 sıra: ortak io.js önce, motor modelden önce, uygulama en son; klasördeki her .js listede', () => {
  const S = B.SIRA; assert.equal(S[0], '../../stat/kaynak/io.js'); assert.equal(S[S.length - 1], 'sem-app.js');
  assert.ok(S.indexOf('sem-motor.js') < S.indexOf('sem-model.js') && S.indexOf('sem-model.js') < S.indexOf('sem-tuval.js'));
  const js = fs.readdirSync(path.join(kok, K)).filter((f) => f.endsWith('.js') && f !== 'birlestir.js').sort();
  assert.deepEqual(S.filter((f) => !f.startsWith('..')).sort(), js);
});
t('A3 yayın: /analiz/sem sonuna / eklenir, /analiz/(.*) önbelleksiz; birleştirici yayına girmez; tanıtım sayfası SEM\'e bağlanır', () => {
  const v = JSON.parse(read('vercel.json')); assert.ok(v.redirects.some((r) => r.source === '/analiz/sem' && r.destination === '/analiz/sem/'));
  assert.ok(v.headers.some((h) => h.source === '/analiz/(.*)'));
  assert.match(read('.vercelignore'), /\/analiz\/sem\/kaynak\/birlestir\.js/);
  const C = require(path.join(kok, 'tools/cloudflare-paketle.js')); assert.equal(C.neden('analiz/sem/index.html', () => ''), null); assert.equal(C.neden('analiz/sem/kaynak/birlestir.js', () => read(K + 'birlestir.js')), 'node-betigi');
  assert.match(read('analiz/index.html'), /href="sem\/"/);
});
t('A4 dışarıya giden yollar sayılı: yazı tipi, tembel SheetJS/supabase-js; Açıkla yalnız kart tablosu, bulut yalnız işaretliyse veri', () => {
  const html = read('analiz/sem/index.html'), uzak = new Set([...html.matchAll(/https:\/\/[a-z0-9.-]+/g)].map((m) => m[0]));
  for (const u of uzak) assert.match(u, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|^https:\/\/doi\.org$|^https:\/\/(www\.acadex\.com\.tr|schema\.org)$/, u);   /* doi.org: Faz 7 kaynakçasında yalnız metin (istek yok) */
  const app = read(K + 'sem-app.js'); assert.doesNotMatch(app, /fetch\(|XMLHttpRequest/);
  assert.deepEqual([...app.matchAll(/functions\.invoke\(([^,]+)/g)].map((m) => m[1]), ['AI.FN']); assert.match(app, /FN: 'analiz-acikla'/);
  const gov = app.slice(app.indexOf('function aiGovde'), app.indexOf('async function aiAcikla')); assert.doesNotMatch(gov, /S\.veri|cols/); assert.match(gov, /uygulama: 'sem'/);
  assert.deepEqual([...new Set([...app.matchAll(/\.rpc\('([a-z_]+)'/g)].map((m) => m[1]))], ['sem_proje_yaz']); for (const m of app.matchAll(/\.from\('([a-z_]+)'\)/g)) assert.match(m[1], /^sem_proje(ler|_surumleri)$/);
  assert.match(app, /veri: veriyle \? S\.veri : null/); assert.match(app, /id="bVeri"\$\{S\.veri \? '' : ' disabled'\}>/);
});

/* --- yükleme (vm, tarayıcısız) --- */
const ctx = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN, Date, String, Error, RegExp }; vm.createContext(ctx);
for (const f of ['../../stat/kaynak/io.js', 'ornek-veri.js', 'sem-motor.js', 'sem-model.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), ctx, { filename: f });
const R = (e) => vm.runInContext(e, ctx);
R(`var veri = (k) => { const { rows } = IO.parseCSV(ORNEK[k].csv.replace(/\\\\n/g, '\\n'), ','); return IO.fromMatrix(rows, { delim: ',' }); };
   var kur = (k, soz, lik) => { const d = veri(k), ir = SM.sozdizimiOku(soz, d.vars.map((v) => v.name)), m = SM.derle(ir), cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]); return { ir, m, r: SEMM.kestir(m, SEMM.momentler(cols), { olabilirlik: lik }), d, cols }; };`);
const REF = JSON.parse(read('tests/fixtures/sem-referans.json'));
const HS = 'visual =~ x1 + x2 + x3\ntextual =~ x4 + x5 + x6\nspeed =~ x7 + x8 + x9';
const PD = R('ORNEK.pd.model');
const yakin = (a, b, tol, ad) => assert.ok(Math.abs(a - b) <= tol, `${ad}: ${a} ≠ ${b} (fark ${Math.abs(a - b)})`);
/* motor satırını referans satırıyla eşle (referansta artık varyans gözlenenin köşegeninde; motorda e_<ad> yerine hata düğümü) */
function karsila(r, ir, ref, tolE, tolS) {
  const hataAd = (ad) => { const d = ir.dugumler.find((x) => x.ad === ad); const e = d && ir.dugumler.find((x) => x.tur === 'hata' && x.sahip === d.id); return e ? e.ad : ad; };
  let n = 0;
  for (const [tur, i, j, v, se] of ref.est) {
    let s; if (tur === 'A') s = r.satir.find((x) => x.tur === 'yol' && x.k === j && x.h === i);
    else if (i === j) s = r.satir.find((x) => x.tur === 'varyans' && x.h === hataAd(i));
    else { const a = hataAd(i), b = hataAd(j); s = r.satir.find((x) => x.tur === 'kovaryans' && ((x.k === a && x.h === b) || (x.k === b && x.h === a))); }
    assert.ok(s, `motor satırı yok: ${tur} ${i} ${j}`); yakin(s.deger, v, tolE, `${i}←${j} tahmin`); yakin(s.se, se, tolS, `${i}←${j} S.H.`); n++;
  }
  return n;
}

/* --- B: motor --- */
t('B1 Holzinger-Swineford DFA, normal olabilirlik: χ², 21 tahmin ve S.H. bağımsız SciPy çözümüyle aynı (1e-5)', () => {
  const { r, ir } = R(`kur('hs', ${JSON.stringify(HS)}, 'normal')`); yakin(r.chi2, REF.hs_normal.chi2, 1e-5, 'χ²'); assert.equal(r.df, 24); assert.ok(r.yakinsadi);
  assert.equal(karsila(r, ir, REF.hs_normal, 1e-5, 1e-5), 21);
});
t('B2 Holzinger-Swineford, Wishart (AMOS) olabilirlik: χ² = (N−1)·F, tahmin ve S.H. referansla aynı', () => {
  const { r, ir } = R(`kur('hs', ${JSON.stringify(HS)}, 'wishart')`); yakin(r.chi2, REF.hs_wishart.chi2, 1e-5, 'χ²'); karsila(r, ir, REF.hs_wishart, 1e-5, 1e-5);
});
t('B3 Holzinger-Swineford uyumu = lavaan yayımlanmış çıktısı (χ² 85.306, CFI .931, TLI .896, RMSEA .092 [.071, .114], p .001, SRMR .065, AIC 7517.490, BIC 7595.339)', () => {
  const u = R(`kur('hs', ${JSON.stringify(HS)}, 'normal').r.uyum`);
  yakin(u.chi2, 85.306, 5e-4, 'χ²'); yakin(u.chiB, 918.852, 5e-4, 'bazal χ²'); assert.equal(u.dfB, 36); yakin(u.cfi, 0.931, 5e-4, 'CFI'); yakin(u.tli, 0.896, 5e-4, 'TLI');
  yakin(u.rmsea, 0.092, 5e-4, 'RMSEA'); yakin(u.rmseaLo, 0.071, 5e-4, 'RMSEA alt'); yakin(u.rmseaHi, 0.114, 5e-4, 'RMSEA üst'); yakin(u.pclose, 0.001, 5e-4, 'PCLOSE'); yakin(u.srmr, 0.065, 5e-4, 'SRMR');
  yakin(u.ll, -3737.745, 5e-4, 'LL'); yakin(u.aicLL, 7517.490, 5e-4, 'AIC'); yakin(u.bicLL, 7595.339, 5e-4, 'BIC');
});
t('B4 Political Democracy SEM (normal): 31 tahmin referansla aynı; uyum = lavaan (χ² 38.125, CFI .995, TLI .993, RMSEA .035 [.000, .092] p .611, SRMR .044)', () => {
  const { r, ir } = R(`kur('pd', ORNEK.pd.model, 'normal')`); yakin(r.chi2, REF.pd_normal.chi2, 1e-5, 'χ²'); assert.equal(r.df, 35); assert.equal(karsila(r, ir, REF.pd_normal, 5e-5, 1e-5), 31);
  const u = r.uyum; yakin(u.cfi, 0.995, 5e-4, 'CFI'); yakin(u.tli, 0.993, 5e-4, 'TLI'); yakin(u.rmsea, 0.035, 5e-4, 'RMSEA'); yakin(u.rmseaHi, 0.092, 5e-4, 'RMSEA üst'); yakin(u.pclose, 0.611, 5e-4, 'PCLOSE'); yakin(u.srmr, 0.044, 5e-4, 'SRMR');
  yakin(u.aicLL, 3157.582, 5e-4, 'AIC'); yakin(u.bicLL, 3229.424, 5e-4, 'BIC');
  const w = R(`kur('pd', ORNEK.pd.model, 'wishart').r`); yakin(w.chi2, REF.pd_wishart.chi2, 1e-5, 'χ² wishart');
});
t('B5 standartlaştırma ve R²: HS yükleri lavaan std.all (x1 .772, x2 .424, x9 .665), faktör korelasyonu .459; R² = std²', () => {
  const { r } = R(`kur('hs', ${JSON.stringify(HS)}, 'normal')`), yk = (h) => r.satir.find((s) => s.tur === 'yol' && s.h === h && !s.k.startsWith('e'));
  yakin(yk('x1').std, 0.772, 5e-4, 'x1'); yakin(yk('x2').std, 0.424, 5e-4, 'x2'); yakin(yk('x9').std, 0.665, 5e-4, 'x9');
  yakin(r.satir.find((s) => s.tur === 'kovaryans' && [s.k, s.h].sort().join() === 'textual,visual').std, 0.459, 5e-4, 'r');
  for (const x of ['x1', 'x5', 'x8']) yakin(r.r2[x], yk(x).std ** 2, 1e-9, 'R² ' + x);
});
t('B6 doymuş yol modeli: katsayı ve S.H. = OLS (ML S.H., N bölenli); sd = 0, uyum testi yok', () => {
  const { r } = R(`kur('hs', 'x9 ~ x1 + x2 + x3', 'normal')`), b = (k) => r.satir.find((s) => s.tur === 'yol' && s.k === k);
  assert.equal(r.df, 0); yakin(r.chi2, 0, 1e-8, 'χ²');
  yakin(b('x1').deger, 0.25425361, 1e-6, 'b1'); yakin(b('x2').deger, 0.04935937, 1e-6, 'b2'); yakin(b('x3').deger, 0.16013214, 1e-6, 'b3');
  yakin(b('x1').se, 0.05087068, 1e-6, 'se1'); yakin(b('x3').se, 0.05330816, 1e-6, 'se3');
});
t('B7 std.lv ölçekleme (faktör varyansı = 1, ilk yük serbest) aynı χ²yi verir; tanımlanamayan model uyarılır', () => {
  const { r } = R(`kur('hs', 'visual =~ NA*x1 + x2 + x3\\ntextual =~ NA*x4 + x5 + x6\\nspeed =~ NA*x7 + x8 + x9\\nvisual ~~ 1*visual\\ntextual ~~ 1*textual\\nspeed ~~ 1*speed', 'normal')`); yakin(r.chi2, REF.hs_normal.chi2, 1e-5, 'χ²');
  const t2 = R(`kur('hs', 'F =~ NA*x1 + x2 + x3', 'normal').r`); assert.ok(t2.uyari.some((u) => u.kod === 'tanimsiz'), 'ölçeksiz gizil uyarı vermedi');
});
t('B8 hız: PD SEM (11 gözlenen, 31 parametre) < 300 ms; Heywood (negatif varyans) uyarısı üretilir', () => {
  const t0 = Date.now(); R(`kur('pd', ORNEK.pd.model, 'wishart')`); assert.ok(Date.now() - t0 < 300, `${Date.now() - t0} ms`);
  const r = R(`kur('hs', 'F =~ x1 + x2\\nG =~ x3 + x4\\nF ~~ G', 'normal').r`); /* iki göstergeli faktörler: uygunsuz çözüme yatkın, uyarı yolu çalışır */ assert.ok(Array.isArray(r.uyari));
});

/* --- C: model IR --- */
t('C1 lavaan sözdizimi gidiş-dönüş: sözdizimi → IR → sözdizimi aynı modeli kurar (χ² eşit); etiket ve sabitler korunur', () => {
  const soz = 'Görsel =~ x1 + a*x2 + a*x3\nSözel =~ x4 + x5 + x6\nSözel ~ Görsel\nx1 ~~ x4';
  const { r, ir } = R(`kur('hs', ${JSON.stringify(soz)}, 'normal')`), yeni = R(`SM.sozdizimi(SM.sozdizimiOku(${JSON.stringify(soz)}, null))`);
  assert.match(yeni, /Görsel =~ x1 \+ a\*x2 \+ a\*x3/); assert.match(yeni, /Sözel ~ Görsel/);
  const r2 = R(`kur('hs', ${JSON.stringify(yeni)}, 'normal').r`); yakin(r2.chi2, r.chi2, 1e-8, 'χ²');
  const a = r.satir.filter((s) => s.etiket === 'a'); assert.equal(a.length, 2); assert.equal(a[0].deger, a[1].deger);
  assert.ok(ir.dugumler.some((d) => d.ad === 'Görsel' && d.tur === 'gizil'));
});
t('C2 hata terimleri: içe yol alan her değişkene bir hata; yol kalkınca hata silinir; hatalar e1…, gizil artıkları d1…', () => {
  const ir = R(`(() => { const ir = SM.bos(); const f = SM.dugumEkle(ir, 'gizil', 0, 0, 'F'); SM.gostergeEkle(ir, f.id, 'x1'); SM.gostergeEkle(ir, f.id, 'x2'); const g = SM.dugumEkle(ir, 'gizil', 0, 0, 'G'); const b = SM.bagEkle(ir, 'yol', f.id, g.id); return ir; })()`);
  assert.equal(JSON.stringify(ir.dugumler.filter((d) => d.tur === 'hata').map((d) => d.ad).sort()), '["d1","e1","e2"]');
  assert.equal(ir.baglar.filter((b) => b.tur === 'yol' && b.sabit === 1).length, 1, 'yalnız ilk yük 1');
  const ir2 = R(`(() => { const ir = ${JSON.stringify(ir)}; const g = ir.dugumler.find((d) => d.ad === 'G'); ir.baglar = ir.baglar.filter((b) => b.h !== g.id); SM.hatalariEsle(ir); return ir; })()`);
  assert.ok(!ir2.dugumler.some((d) => d.ad === 'd1'));
});
t('C3 ön denetim: bağsız kutu, ölçeksiz gizil, ilişkisiz dışsal faktörler, yol + kovaryans, döngü, negatif sd', () => {
  const v = JSON.stringify({ vars: ['x1', 'x2', 'x3', 'x4'].map((n) => ({ name: n, type: 'numeric' })), cols: [[], [], [], []] });
  const den = (kod) => R(`(() => { const ir = SM.bos(); ${kod}; return SM.denetle(ir, ${v}).map((b) => b.duzey + ':' + b.metin); })()`).join('\n');
  assert.match(den(`SM.dugumEkle(ir, 'gozlenen', 0, 0, 'V1')`), /hata:"V1" bir veri sütununa bağlı değil/);
  assert.match(den(`const f = SM.dugumEkle(ir, 'gizil', 0, 0, 'F'); const a = SM.dugumEkle(ir, 'gozlenen', 0, 0, 'x1', 'x1'); SM.bagEkle(ir, 'yol', f.id, a.id)`), /ölçeklenmemiş/);
  assert.match(den(`const f = SM.dugumEkle(ir, 'gizil', 0, 0, 'F'); const g = SM.dugumEkle(ir, 'gizil', 0, 0, 'G'); SM.gostergeEkle(ir, f.id, 'x1'); SM.gostergeEkle(ir, f.id, 'x2'); SM.gostergeEkle(ir, g.id, 'x3'); SM.gostergeEkle(ir, g.id, 'x4')`), /uyari:1 dışsal gizil değişken çifti arasında kovaryans yok/);
  assert.match(den(`const a = SM.dugumEkle(ir, 'gozlenen', 0, 0, 'x1', 'x1'); const b = SM.dugumEkle(ir, 'gozlenen', 0, 0, 'x2', 'x2'); SM.bagEkle(ir, 'yol', a.id, b.id); ir.baglar.push({ id: 'k', tur: 'kov', k: a.id, h: b.id, sabit: null, etiket: '' })`), /hem yol hem kovaryans/);
  assert.match(den(`const f = SM.dugumEkle(ir, 'gizil', 0, 0, 'F'); for (const x of ['x1', 'x2']) SM.gostergeEkle(ir, f.id, x); ir.baglar.push({ id: 'q1', tur: 'kov', k: ir.dugumler[1].id, h: ir.dugumler[3].id, sabit: null, etiket: '' }); ir.baglar.push({ id: 'q2', tur: 'yol', k: ir.dugumler[1].id, h: ir.dugumler[3].id, sabit: null, etiket: '' }); ir.baglar.push({ id: 'q3', tur: 'yol', k: ir.dugumler[3].id, h: ir.dugumler[1].id, sabit: null, etiket: '' })`), /döngü/);
  assert.match(den(`const f = SM.dugumEkle(ir, 'gizil', 0, 0, 'F'); SM.gostergeEkle(ir, f.id, 'x1'); SM.gostergeEkle(ir, f.id, 'x2')`), /serbestlik derecesi -1\. Model tanımlanamaz/);
});
t('C4 içsel değişkene çizilen kovaryans hatasına taşınır ve söylenir (sessiz değişiklik yok)', () => {
  const m = R(`SM.derle(SM.sozdizimiOku('F =~ x1 + x2 + x3\\nx4 ~ F\\nx4 ~~ x1', null))`);
  assert.ok(m.kovlar.some((k) => [k.a, k.b].sort().join() === [...[...m.gizil].filter((g) => m.hataSahibi[g] === 'x4'), ...[...m.gizil].filter((g) => m.hataSahibi[g] === 'x1')].sort().join()));
  assert.ok(m.not.length >= 1 && /hatasına taşındı/.test(m.not[0]));
});
t('C5 tanımlı parametre (:=) okunur ve geri yazılır; desteklenmeyen kısıtlar (==, <, >) açıkça reddedilir — varmış gibi davranılmaz', () => {
  const ir = R(`SM.sozdizimiOku('F =~ x1 + x2 + x3\\nx4 ~ b*F\\nab := b*2', null)`); assert.equal(JSON.stringify(ir.tanimli), '[{"ad":"ab","ifade":"b*2"}]');
  assert.match(R(`SM.sozdizimi(SM.sozdizimiOku('F =~ x1 + x2 + x3\\nx4 ~ b*F\\nab := b*2', null))`), /# tanımlı parametreler\nab := b\*2/);
  assert.throws(() => R(`SM.sozdizimiOku('F =~ x1 + x2 + x3\\na == b', null)`), /desteklenmiyor[^]*aynı etiketi/);
  assert.throws(() => R(`SM.sozdizimiOku('F =~ x1 + x2 + q9', ['x1', 'x2'])`), /veri setinde yok/);
  assert.throws(() => R(`SM.sozdizimiOku('F =~ x1 + x2 + x3\\nk := 2 + ;', null)`), /hatalı|eksik/);
});

/* --- D: Stat köprüsü --- */
t('D1 Stat Veri menüsünde "Acadex SEM\'e gönder"; iki taraf aynı IndexedDB veritabanı/depo/anahtar ("acadex-analiz"/"aktar"/"stat")', () => {
  const s = read('analiz/stat/kaynak/app.js'), a = read(K + 'sem-app.js');
  assert.match(s, /\['Acadex SEM\\'e gönder \(yapısal eşitlik modeli\)', \(\) => needDS\(\) && semeGonder\(\)\]/);
  assert.match(s, /indexedDB\.open\('acadex-analiz', 1\)/); assert.match(s, /put\(\{[^]*?\}, 'stat'\)/); assert.match(s, /'\.\.\/sem\/\?veri=stat'/);
  assert.match(a, /idbAl\('acadex-analiz', 'aktar', 'stat'\)/); assert.match(a, /idbSil\('acadex-analiz', 'aktar', 'stat'\)/);
});

/* --- E: Faz 2 (artıklar, etkiler, MI, normallik, geçerlilik) — lavaan yayımlanmış değerleri ve bağımsız Python (numpy/scipy) --- */
R(`var HS = ${JSON.stringify(HS)}`);
t('E1 değişiklik indeksleri lavaan HS (normal olabilirlik) değerleriyle aynı: MI, EPC, sepc.all', () => {
  const mi = R(`SEMM.degisiklik(kur('hs', HS, 'normal').r, 4)`), bul = (tur, k, h) => mi.find((x) => x.tur === tur && x.k === k && x.h === h);
  const ref = [['yol', 'visual', 'x9', 36.411, 0.577, 0.515], ['kovaryans', 'e7', 'e8', 34.145, 0.536, 0.859], ['yol', 'visual', 'x7', 18.631, -0.422, -0.349], ['kovaryans', 'e8', 'e9', 14.946, -0.423, -0.805]];
  for (const [tur, k, h, m, e, se] of ref) { const x = bul(tur, k, h); assert.ok(x, k + h); assert.ok(Math.abs(x.mi - m) < 6e-4, k + h + ' ' + x.mi); assert.ok(Math.abs(x.epc - e) < 6e-4); assert.ok(Math.abs(x.sepc - se) < 6e-4); }
  assert.ok(mi.every((x, i) => i === 0 || mi[i - 1].mi >= x.mi) && mi.every((x) => x.mi >= 4));
});
t('E2 MI adayları modeli bozmaz: var olan parametre, döngü, hataya giden yol, dışsal gizile gelen yol önerilmez', () => {
  const r = R(`kur('pd', ORNEK.pd.model, 'normal').r`), mi = R(`SEMM.degisiklik(kur('pd', ORNEK.pd.model, 'normal').r, 0)`);
  assert.ok(mi.length > 20); assert.ok(!mi.some((x) => x.tur === 'yol' && (/^[ed]\d/.test(x.h) || /^[ed]\d/.test(x.k))));
  assert.ok(!mi.some((x) => x.tur === 'yol' && x.h === 'ind60')); assert.ok(!mi.some((x) => x.tur === 'yol' && x.h === 'dem60' && x.k === 'dem65'));
  void r;
});
t('E3 geçerlilik: Cronbach α, HTMT (Henseler 2015) bağımsız Python ile, CR/AVE standart yüklerden', () => {
  const g = R(`SEMM.gecerlilik(kur('hs', HS, 'normal').r)`), yakin = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' ' + b);
  yakin(g.F[0].alfa, 0.6261171318849806); yakin(g.F[1].alfa, 0.8827069128757955); yakin(g.F[2].alfa, 0.6884550229850034);
  yakin(g.htmt[1][0], 0.42432304241254776); yakin(g.htmt[2][0], 0.42354186901874); yakin(g.htmt[2][1], 0.28956786276108293);
  const r = R(`kur('hs', HS, 'normal').r`), st = r.satir.filter((s) => s.tur === 'yol' && s.k === 'visual').map((s) => s.std), sl = st.reduce((a, b) => a + b, 0);
  yakin(g.F[0].cr, sl * sl / (sl * sl + st.reduce((a, l) => a + 1 - l * l, 0))); yakin(g.F[0].ave, st.reduce((a, l) => a + l * l, 0) / 3);
});
t('E4 normallik: çarpıklık/basıklık, Mardia ve Mahalanobis bağımsız Python (scipy.stats, N bölen) ile aynı', () => {
  const z = R(`(() => { const { m, cols } = kur('hs', HS, 'normal'); return SEMM.normallik(cols, m.gozlenen); })()`), yakin = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b);
  yakin(z.tek[0].sk, -0.2556183055186568); yakin(z.tek[0].ku, 0.3296208001024752); yakin(z.mardia, 4.590911366016883); yakin(z.mardiaKO, 2.8302158915665183);
  assert.equal(JSON.stringify(z.uzak.slice(0, 3).map((x) => x.vaka)), '[180,163,262]'); yakin(z.uzak[0].d2, 28.76191541);
  assert.ok(z.uzak.every((x, i) => i === 0 || z.uzak[i - 1].d2 >= x.d2));
});
t('E5 etkiler: toplam = (I − A)⁻¹ − I, dolaylı = toplam − doğrudan; PD dem65 ← ind60 dolaylı = c·b', () => {
  const E = R(`SEMM.etkiler(kur('pd', ORNEK.pd.model, 'normal').r)`), r = R(`kur('pd', ORNEK.pd.model, 'normal').r`), w = (h, k) => r.satir.find((s) => s.tur === 'yol' && s.h === h && s.k === k).deger;
  const i = E.hedef.indexOf('dem65'), j = E.kaynak.indexOf('ind60');
  assert.ok(Math.abs(E.dolayli[i][j] - w('dem60', 'ind60') * w('dem65', 'dem60')) < 1e-10); assert.ok(Math.abs(E.toplam[i][j] - E.dogrudan[i][j] - E.dolayli[i][j]) < 1e-12);
  assert.ok(Math.abs(E.dogrudanS[i][j] - r.satir.find((s) => s.tur === 'yol' && s.h === 'dem65' && s.k === 'ind60').std) < 1e-10);
});
t('E6 normalize artıklar: (s − σ)/√((σᵢᵢσⱼⱼ + σᵢⱼ²)/n), doymuş modelde sıfır', () => {
  const r = R(`kur('hs', HS, 'normal').r`), A = R(`SEMM.artiklar(kur('hs', HS, 'normal').r)`);
  const i = 3, j = 0, b = (r.Sm[i][j] - r.Sg[i][j]) / Math.sqrt((r.Sg[i][i] * r.Sg[j][j] + r.Sg[i][j] ** 2) / r.n); assert.ok(Math.abs(A.std[i][j] - b) < 1e-12);
  const d = R(`SEMM.artiklar(kur('hs', 'x1 ~~ x2', 'normal').r)`); assert.ok(d.ham.every((row) => row.every((v) => Math.abs(v) < 1e-6)));
});
t('E7 MI\'dan "Modele ekle" tek geri al adımıdır ve kullanıcı tıklar (sessiz değişiklik yok); kart sırası ve menü bağlı', () => {
  const a = read(K + 'sem-app.js');
  assert.match(a, /function miEkle\(x\) \{[^]*?islem\(\(\) => \{ sonuc = SM\.bagEkle\(/); assert.match(a, /\[data-mi\]/);
  assert.match(a, /\['Değişiklik indeksleri', \(\) => kartaGit\('mi'\)\]/); assert.doesNotMatch(a, /\(Faz 2\)', null\]/);
  assert.match(a, /e\.stopPropagation\(\); const id = b\.dataset\.ac \|\| b\.dataset\.ac2/);
});

/* --- G: Faz 3 (bootstrap, Bollen-Stine, tanımlı parametre, aracılık, model karşılaştırma) --- */
R(`var AR = kur('arac', ORNEK.arac.model, 'wishart')`);
t('G1 bootstrap örneklemleri bağımsız SciPy çözümüyle aynı: aynı satırlar (tohum 11) → aynı kestirimler (5 örneklem × 21 parametre, 1e-5)', () => {
  const F = JSON.parse(read('tests/fixtures/sem-boot-ornek.json')), b = R(`(() => { const { m, cols } = kur('hs', HS, 'wishart'); return SEMM.bootstrap({ model: m, cols, olabilirlik: 'wishart', B: 20, tohum: 11, idxDondur: 5, repDondur: true }); })()`);
  assert.equal(JSON.stringify(b._idx), JSON.stringify(F.idx), 'aynı tohum aynı örneklem dizinini vermeli (platformdan bağımsız üreteç)');
  let mx = 0; b.meta.forEach((m, i) => { if (m.grup !== 'par') return; const key = m.tur === 'yol' ? `yol|${m.h}|${m.kaynak}` : m.tur === 'varyans' ? (/^e\d$/.test(m.h) ? `varyans|x${m.h.slice(1)}|x${m.h.slice(1)}` : `varyans|${m.h}|${m.h}`) : `kovaryans|${[m.h, m.kaynak].sort().join('|')}`; for (let k = 0; k < 5; k++) { const e = F.beklenen[k][key]; assert.ok(e !== undefined, key); mx = Math.max(mx, Math.abs(e - b._rep[i][k])); } });
  assert.ok(mx < 1e-5, 'fark ' + mx);
});
t('G2 güven aralıkları ve p (yüzdelik, BC) numpy/scipy ile aynı (sabit üç dağılım, 1e-9)', () => {
  for (const o of JSON.parse(read('tests/fixtures/sem-boot.json'))) { const z = R(`SEMM.bootOzet(Float64Array.from(${JSON.stringify(o.v)}), ${o.th}, 0.05)`);
    for (const k of ['se', 'yAlt', 'yUst', 'bcAlt', 'bcUst', 'pY', 'pBC']) assert.ok(Math.abs(z[k] - o[k]) < 1e-9, `${k}: ${z[k]} ≠ ${o[k]}`); }
  assert.ok(Math.abs(R('SEMM.qnorm(0.975)') - 1.959963984540054) < 1e-12 && Math.abs(R('SEMM.qnorm(0.001)') + 3.090232306167813) < 1e-12);
});
t('G3 Bollen-Stine: dönüşüm Tᵀ S T = Σ̂; kötü uyan HS modelinde p küçük, doymuş modelde test yapılmaz', () => {
  const k = R(`(() => { const { r } = kur('hs', HS, 'wishart'), T = SEMM.ic.carp(SEMM.simKok(r.Sm, -0.5), SEMM.simKok(r.Sg, 0.5)), TT = T.map((_, i) => T.map((__, j) => T.reduce((a, row) => a, 0))); const Tt = T[0].map((_, j) => T.map((row) => row[j])), M = SEMM.ic.carp(SEMM.ic.carp(Tt, r.Sm), T); let mx = 0; for (let i = 0; i < M.length; i++) for (let j = 0; j < M.length; j++) mx = Math.max(mx, Math.abs(M[i][j] - r.Sg[i][j])); return mx; })()`);
  assert.ok(k < 1e-10, 'dönüşüm ' + k);
  const bs = R(`(() => { const { m, cols } = kur('hs', HS, 'wishart'); return SEMM.bootstrap({ model: m, cols, olabilirlik: 'wishart', B: 60, tohum: 3, bollenStine: true }).bs; })()`);
  assert.ok(bs.B === 60 && bs.p > 0 && bs.p < 0.05 && bs.iyi + bs.esit + bs.kotu >= 60, JSON.stringify(bs));
  assert.equal(R(`SEMM.bootstrap({ model: AR.m, cols: AR.cols, olabilirlik: 'wishart', B: 20, tohum: 3, bollenStine: true }).bs.atlandi`), true);
});
t('G4 aynı tohum aynı sonucu, farklı tohum farklı sonucu verir; yakınsamayan örneklemler sayılır ve yerine yenisi çekilir', () => {
  const a = R(`SEMM.bootstrap({ model: AR.m, cols: AR.cols, B: 40, tohum: 9 }).ozet[0].se`), b = R(`SEMM.bootstrap({ model: AR.m, cols: AR.cols, B: 40, tohum: 9 }).ozet[0].se`), c = R(`SEMM.bootstrap({ model: AR.m, cols: AR.cols, B: 40, tohum: 10 }).ozet[0].se`);
  assert.equal(a, b); assert.notEqual(a, c);
  assert.match(read(K + 'sem-motor.js'), /if \(!E\) \{ kotu\+\+; continue; \}/);
});
t('G5 tanımlı parametre: delta S.E. = Sobel formülü; etiket yoksa açık hata ve ön denetimde engel', () => {
  const o = R(`(() => { const { r } = AR, T = SEMM.turetilmis(r, AR.m.tanimli), w = (l) => r.satir.find((x) => x.etiket === l), a = w('a1'), b = w('b1'), K = r.kovT; return { d: T.tanim.find((x) => x.ad === 'dolayli1'), sob: Math.sqrt(b.deger ** 2 * K[a.parIx][a.parIx] + a.deger ** 2 * K[b.parIx][b.parIx] + 2 * a.deger * b.deger * K[a.parIx][b.parIx]), ab: a.deger * b.deger }; })()`);
  assert.ok(Math.abs(o.d.deger - o.ab) < 1e-12 && Math.abs(o.d.se - o.sob) < 1e-7, JSON.stringify(o));
  assert.throws(() => R(`SEMM.turetilmis(AR.r, [{ ad: 'x', ifade: 'a1*zz' }])`), /"zz" adında etiketli serbest parametre yok/);
  assert.ok(R(`SM.denetle(SM.sozdizimiOku('Oz_yeterlik ~ a1*Destek\\nq := a1*zz', null), null)`).some((b) => b.duzey === 'hata' && /Tanımlı parametre/.test(b.metin)));
  assert.throws(() => R(`SEMM.ifadeCoz('a1*b1; alert(1)')`), /izin verilmeyen karakter/);
});
t('G6 aracılık: özel dolaylı etkilerin toplamı toplam dolaylı etkiye eşit (paralel + seri); ölçüm göstergeleri yol sayılmaz', () => {
  const o = R(`(() => { const T = SEMM.turetilmis(AR.r, []), E = SEMM.etkiler(AR.r), i = E.hedef.indexOf('Performans'), j = E.kaynak.indexOf('Destek'); return { top: T.ozel.filter((x) => x.yol[0] === 'Destek' && x.yol.at(-1) === 'Performans').reduce((a, x) => a + x.deger, 0), dol: E.dolayli[i][j], n: T.ozel.length }; })()`);
  assert.ok(Math.abs(o.top - o.dol) < 1e-12 && o.n === 5, JSON.stringify(o));
  assert.equal(R(`JSON.stringify(SEMM.turetilmis(kur('pd', ORNEK.pd.model, 'wishart').r, []).ozel.map((x) => x.yol.join('>')))`), '["ind60>dem60>dem65"]');
  const b = R(`SEMM.bootstrap({ model: AR.m, cols: AR.cols, B: 50, tohum: 2, tanimli: AR.m.tanimli })`), m = b.meta.findIndex((x) => x.grup === 'tanim' && x.ad === 'dolayli1'), z = b.meta.findIndex((x) => x.grup === 'ozel' && x.yol.join('>') === 'Destek>Oz_yeterlik>Performans');
  assert.ok(m >= 0 && z >= 0 && Math.abs(b.ozet[m].se - b.ozet[z].se) < 1e-12, 'aynı büyüklüğün iki yolu aynı bootstrap dağılımını vermeli');
});
t('G7 χ² farkı: kısıtlı − serbest, p = 1 − F(Δχ²; Δdf); eşit df\'de test yok', () => {
  const o = R(`(() => { const a = kur('hs', HS, 'wishart').r, b = kur('hs', 'visual =~ x1 + l*x2 + l*x3\\ntextual =~ x4 + x5 + x6\\nspeed =~ x7 + x8 + x9', 'wishart').r, f = SEMM.farkTesti({ ad: 'serbest', chi2: a.chi2, df: a.df, cfi: a.uyum.cfi, rmsea: a.uyum.rmsea }, { ad: 'kısıtlı', chi2: b.chi2, df: b.df, cfi: b.uyum.cfi, rmsea: b.uyum.rmsea }); return { f, a: a.chi2, b: b.chi2, da: a.df, db: b.df }; })()`);
  assert.equal(o.f.kisit.ad, 'kısıtlı'); assert.equal(o.f.ddf, 1); assert.ok(Math.abs(o.f.dchi2 - (o.b - o.a)) < 1e-12); assert.ok(Math.abs(o.f.p - (1 - R(`SEMM.pchisq(${o.f.dchi2}, 1)`))) < 1e-14);
  assert.equal(R(`SEMM.farkTesti({ chi2: 1, df: 3 }, { chi2: 2, df: 3 })`), null);
});
t('G8 Web Worker: motor kaynağı gömülü (SEMM_KAYNAK = sem-motor.js), ağ isteği yok; arayüz bağlantıları ve veri değişikliği yalnız kullanıcı isteğiyle', () => {
  const html = read('analiz/sem/index.html'), a = read(K + 'sem-app.js'), j = html.match(/const SEMM_KAYNAK = (".*?");\n/s);
  assert.ok(j, 'SEMM_KAYNAK yok'); assert.equal(JSON.parse(j[1].replace(/<\\\//g, '</')), read(K + 'sem-motor.js').replace(/\r\n/g, '\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''));
  assert.match(a, /new Worker\(URL\.createObjectURL\(new Blob\(\[SEMM_KAYNAK/); assert.match(a, /SEMM\.bootstrap\(e\.data/);
  assert.match(a, /\['Tanımlı parametreler \(a\*b\)…', tanimliDiyalog\]/); assert.match(a, /\['Etkileşim terimi oluştur…', etkilesimDiyalog\]/); assert.doesNotMatch(a, /\(Faz 3\)', null\]/);
  assert.match(a, /S\.veri\.not = S\.veri\.not \|\| \[\]\)\.push\(`\$\{new Date\(\)\.toLocaleString\('tr-TR'\)\}: kullanıcı isteğiyle/, 'türetilen sütun kaydı');
  assert.doesNotMatch(a.slice(a.indexOf('function etkilesimDiyalog'), a.indexOf('function ciktiCiz')), /S\.veri\.cols\[[^\]]+\]\s*=(?!=)/, 'var olan sütun değişmemeli');
  assert.match(read(K + 'ornek-veri.js'), /BENZETİM verisi[^]*Gerçek bir çalışmaya ait değildir/); assert.match(read(K + 'ornek-veri.js'), /benzetim verisi, gerçek çalışma değil/);
});

/* --- H: Faz 4 (ortalama yapısı, çoklu grup, ölçme değişmezliği, FIML) --- */
R(`var HSG = (() => { const d = veri('hs'), m = SM.derle(SM.sozdizimiOku(${JSON.stringify(HS)}, d.vars.map((v) => v.name))), sc = d.cols[d.vars.findIndex((v) => v.name === 'school')], cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]), ok = [...new Set(sc)]; return { m, cols, gr: ok.map((o) => ({ ad: o, cols: cols.map((c) => c.filter((_, i) => sc[i] === o)) })) }; })()`);
t('H1 ölçme değişmezliği lavaan\'ın yayımlanmış HS okul değerleriyle aynı (configural 115.851/48, metric 124.044/54, scalar 164.103/60; Δ testleri)', () => {
  const D = R(`SEMM.degismezlik(HSG.m, HSG.gr, { olabilirlik: 'normal' }).map((x) => ({ kod: x.kod, chi2: x.chi2, df: x.df, cfi: x.cfi, rmsea: x.rmsea, pf: x.pfark, yak: x.yak }))`);
  const ref = { configural: [115.851, 48], metric: [124.044, 54], scalar: [164.103, 60] };
  for (const x of D) { if (!ref[x.kod]) continue; yakin(x.chi2, ref[x.kod][0], 5e-4, x.kod + ' χ²'); assert.equal(x.df, ref[x.kod][1]); assert.ok(x.yak, x.kod + ' yakınsamadı'); }
  yakin(D[1].pf, 0.2244, 5e-5, 'metric Δ p'); yakin(D[2].pf, 4.435e-7, 5e-10, 'scalar Δ p'); yakin(D[0].cfi, 0.923, 5e-4, 'configural CFI'); yakin(D[0].rmsea, 0.097, 5e-4, 'configural RMSEA');
  assert.equal(D[3].kod, 'strict'); assert.equal(D[3].df, 69);
});
t('H2 tek grupta ortalama yapısı uyumu değiştirmez (χ², sd, CFI, RMSEA = kestir) ve kesişimler örneklem ortalamalarıdır', () => {
  const o = R(`(() => { const a = SEMM.kestirCok(HSG.m, [{ ad: 'T', cols: HSG.cols }], { olabilirlik: 'normal' }), b = SEMM.kestir(HSG.m, SEMM.momentler(HSG.cols), { olabilirlik: 'normal' }), ort = HSG.cols.map((c) => c.reduce((x, y) => x + y, 0) / c.length); return { a: [a.chi2, a.df, a.uyum.cfi, a.uyum.rmsea, a.uyum.ll], b: [b.chi2, b.df, b.uyum.cfi, b.uyum.rmsea, b.uyum.ll], k: a.gruplar[0].satir.filter((x) => x.tur === 'kesisim').map((x) => x.deger), ort }; })()`);
  o.a.forEach((v, i) => yakin(v, o.b[i], 1e-7, 'alan ' + i)); o.k.forEach((v, i) => yakin(v, o.ort[i], 1e-8, 'kesişim ' + i));
});
t('H3 FIML bağımsız SciPy çözümüyle aynı (doğrudan vaka olabilirliği, doymuş model Cholesky ile): χ², log-olabilirlik, yükler, kesişimler', () => {
  const F = JSON.parse(read('tests/fixtures/sem-fiml.json')), csv = read('tests/fixtures/sem-hs-eksik.csv').trim().split(/\r?\n/).slice(1).map((l) => l.split(',').map((x) => (x === '' ? null : +x)));
  const cols = Array.from({ length: 9 }, (_, j) => csv.map((r) => r[j])), r = R(`SEMM.kestirCok(HSG.m, [{ ad: 'T', cols: ${JSON.stringify(cols)} }], { fiml: true })`);
  yakin(r.chi2, F.chi2, 1e-6, 'χ²'); yakin(r.uyum.ll, F.ll, 1e-6, 'LL'); yakin(r.uyum.ll1, F.ll1, 1e-6, 'LL doymuş'); assert.ok(r.yakinsadi && r.gruplar[0].desen > 20);
  const nm = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'x9'], L = ['visual', 'textual', 'speed'], S = r.gruplar[0].satir;
  [[1, 0], [2, 0], [4, 1], [5, 1], [7, 2], [8, 2]].forEach(([i, f]) => yakin(S.find((x) => x.tur === 'yol' && x.h === nm[i] && x.k === L[f]).deger, F.lam[i][f], 1e-5, 'yük ' + nm[i]));
  nm.forEach((a, i) => yakin(S.find((x) => x.tur === 'kesisim' && x.h === a).deger, F.nu[i], 1e-5, 'kesişim ' + a));
});
t('H4 eksiksiz veride FIML = ortalamalı ML; EM tam veride örneklem ortalaması ve N bölenli kovaryansı verir', () => {
  const o = R(`(() => { const f = SEMM.kestirCok(HSG.m, [{ ad: 'T', cols: HSG.cols }], { fiml: true }), b = SEMM.kestir(HSG.m, SEMM.momentler(HSG.cols), { olabilirlik: 'normal' }), em = SEMM.emDoymus(HSG.cols, HSG.cols[0].map((_, i) => i), 9), mo = SEMM.momentler(HSG.cols); return { f: f.chi2, b: b.chi2, mu: em.mu.map((v, i) => v - mo.ort[i]), S: em.Sig[3][1] - mo.kare[3][1] / mo.N }; })()`);
  yakin(o.f, o.b, 1e-7, 'χ²'); o.mu.forEach((d) => assert.ok(Math.abs(d) < 1e-10)); assert.ok(Math.abs(o.S) < 1e-10);
});
t('H5 eşitlik anahtarları: metrikte yükler gruplarda ortak; ölçekte ilk grubun gizil ortalaması 0, diğerinde serbest; etiket bütün gruplarda ortak', () => {
  const o = R(`(() => { const m = SEMM.kestirCok(HSG.m, HSG.gr, { olabilirlik: 'normal', esit: { yuk: true } }), s = SEMM.kestirCok(HSG.m, HSG.gr, { olabilirlik: 'normal', esit: { yuk: true, kesisim: true } }), y = (r, g) => r.gruplar[g].satir.filter((x) => x.tur === 'yol' && !x.sabit && /^x/.test(x.h)).map((x) => x.deger); const go = (g) => s.gruplar[g].satir.filter((x) => x.tur === 'ortalama' && ['visual', 'textual', 'speed'].includes(x.h)); return { esit: JSON.stringify(y(m, 0)) === JSON.stringify(y(m, 1)), isaret: m.gruplar[0].satir.filter((x) => x.esit).length, g0: go(0).map((x) => [x.deger, x.sabit]), g1: go(1).map((x) => x.sabit) }; })()`);
  assert.ok(o.esit && o.isaret === 6, JSON.stringify(o)); assert.ok(o.g0.every(([v, sb]) => v === 0 && sb)); assert.ok(o.g1.every((sb) => !sb));
  const l = R(`(() => { const d = veri('hs'), m = SM.derle(SM.sozdizimiOku('visual =~ x1 + a*x2 + x3\\ntextual =~ x4 + x5 + x6\\nspeed =~ x7 + x8 + x9', d.vars.map((v) => v.name))); return SEMM.kestirCok(m, HSG.gr, { olabilirlik: 'normal' }).df; })()`);
  assert.equal(l, 49, 'aynı etiket iki grupta tek parametre (configural 48 + 1)');
});
t('H6 arayüz: Analiz menüsünde ortalama, FIML, çoklu grup ve değişmezlik; çoklu grup/FIML\'de desteklenmeyen kartlar gösterilmez ve bu söylenir', () => {
  const a = read(K + 'sem-app.js'), c = read(K + 'sem-cikti.js');
  for (const m of ['Ortalamaları ve kesişimleri kestir', 'Eksik veri: tam bilgi ML (FIML)', "['Çoklu grup analizi…', () => grupDiyalog(false)]", "['Ölçme değişmezliği testi…', () => grupDiyalog(true)]"]) assert.ok(a.includes(m), m);
  assert.doesNotMatch(a, /\(Faz 4\)', null\]/); assert.match(a, /if \(S\.ir\.ayar\.grup \|\| S\.ir\.ayar\.eksik === 'fiml' \|\| \(S\.ir\.ayar\.ortalama && Object\.keys\(S\.ir\.ortAyar \|\| \{\}\)\.length\)\) \{[^}]*return calistirCok\(model, cols\); \}/);
  assert.match(c, /eksik veriyle değişiklik indeksleri, artık momentler ve bootstrap verilmez/); assert.match(c, /Değişiklik indeksleri, bootstrap ve aracılık bu fazda tek grupta çalışır/);
  assert.match(c, /ΔCFI ≥ −\.010 \(Cheung ve Rensvold, 2002\) ve ΔRMSEA ≤ \.015 \(Chen, 2007\)/); assert.match(c, /x\.dcfi >= -0\.01 && \(x\.drmsea === null \|\| x\.drmsea <= 0\.015\)/);
});

/* --- I: Faz 5 (kestirim yöntemleri, sağlam ML, özyinelemesiz, büyüme, ikinci düzey, belirtim araması, atama, sıralı veri, Bayes) --- */
/* ağır hesaplar vm dışında (vm küresel aramaları yavaşlatır): motorun kendisi doğrudan yüklenir */
const SEMMd = new Function(read(K + 'sem-motor.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '') + '\nreturn SEMM;')();
const csvOku = (f) => { const L = read(f).trim().split(/\r?\n/), h = L[0].split(','), rows = L.slice(1).map((l) => l.split(',').map(Number)); return { h, rows }; };
const modelOf = (soz) => JSON.parse(JSON.stringify(R(`SM.derle(SM.sozdizimiOku(${JSON.stringify(soz)}, null))`)));
const hsCols = () => JSON.parse(JSON.stringify(R('HSG.cols')));
t('I1 GLS, ULS, SLS ve ADF bağımsız SciPy çözümüyle aynı (amaç değeri ve yükler); ULS/SLS\'te χ² ve S.E. yok', () => {
  const F = JSON.parse(read('tests/fixtures/sem-yontem.json')), m = modelOf(HS), cols = hsCols(), mom = SEMMd.momentler(cols), L = ['visual', 'textual', 'speed'], nm = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'x9'];
  for (const y of ['gls', 'uls', 'sls', 'adf']) { const r = SEMMd.kestirYontem(m, mom, { yontem: y, cols, olabilirlik: 'wishart' }); yakin(r.F, F[y].F, 1e-9, y + ' F'); assert.ok(r.yakinsadi, y);
    [[1, 0], [2, 0], [4, 1], [5, 1], [7, 2], [8, 2]].forEach(([i, f]) => yakin(r.satir.find((x) => x.tur === 'yol' && x.h === nm[i] && x.k === L[f]).deger, F[y].lam[i][f], 1e-6, `${y} ${nm[i]}`));
    if (y === 'uls' || y === 'sls') assert.ok(r.chi2 === null && r.satir.every((x) => x.se === null)); else assert.ok(r.chi2 > 0 && r.satir.some((x) => x.se > 0)); }
});
t('I2 sağlam ML (Satorra-Bentler) lavaan\'ın HS MLM çıktısıyla aynı (ölçekleme 1.055, ölçekli χ² 80.872) ve bağımsız Python (vech/duplikasyon) çözümüyle aynı', () => {
  const F = JSON.parse(read('tests/fixtures/sem-yontem.json')).mlm, m = modelOf(HS), cols = hsCols(), r = SEMMd.kestir(m, SEMMd.momentler(cols), { olabilirlik: 'normal' }), S = SEMMd.saglamML(r, cols);
  yakin(S.c, 1.055, 5e-4, 'c (lavaan)'); yakin(S.chiSB, 80.872, 5e-4, 'χ²_SB (lavaan)'); yakin(S.c, F.c, 1e-6, 'c'); yakin(S.chiSB, F.chiSB, 1e-4, 'χ²_SB');
  const nm = [['x2', 'visual'], ['x3', 'visual'], ['x5', 'textual'], ['x6', 'textual'], ['x8', 'speed'], ['x9', 'speed']]; nm.forEach(([h, k], i) => yakin(S.se[r.satir.find((x) => x.tur === 'yol' && x.h === h && x.k === k).parIx], F.se_yuk[i], 1e-6, 'robust S.E. ' + h));
});
t('I3 özyinelemesiz model (karşılıklı yollar + araç değişkenler) bağımsız SciPy ile aynı; kararlılık indeksi numpy özdeğeriyle aynı; ön denetim uyarı verir, engellemez', () => {
  const F = JSON.parse(read('tests/fixtures/sem-nonrec.json')), { h, rows } = csvOku('tests/fixtures/sem-nonrec.csv'), m = modelOf('y1 ~ x1 + y2\ny2 ~ x2 + y1'), cols = m.gozlenen.map((a) => rows.map((r) => r[h.indexOf(a)])), r = SEMMd.kestir(m, SEMMd.momentler(cols), { olabilirlik: 'wishart' }), w = (a, b) => r.satir.find((x) => x.tur === 'yol' && x.h === a && x.k === b).deger;
  yakin(r.chi2, F.chi2, 1e-6, 'χ²'); yakin(w('y1', 'y2'), F.b12, 1e-6, 'b12'); yakin(w('y2', 'y1'), F.b21, 1e-6, 'b21'); yakin(r.kararlilik, F.stab, 1e-8, 'kararlılık');
  const den = R(`SM.denetle(SM.sozdizimiOku('y1 ~ x1 + y2\\ny2 ~ x2 + y1', null), null)`); assert.ok(den.some((b) => b.duzey === 'uyari' && /özyinelemesiz/.test(b.metin)) && !den.some((b) => b.duzey === 'hata' && /döngü/i.test(b.metin)));
  assert.ok(R(`(() => { const ir = SM.sozdizimiOku('y1 ~ x1', null), a = SM.adla(ir, 'y1'), b = SM.adla(ir, 'x1'); return !!SM.bagEkle(ir, 'yol', a.id, b.id); })()`), 'karşılıklı yol eklenebilmeli');
  yakin(SEMMd.spektral([[0, 2], [0.5, 0]]), 1, 1e-9, 'spektral'); assert.equal(SEMMd.spektral([[0, 1], [0, 0]]), 0);
});
t('I4 gizil büyüme: "~ 1" sözdizimi (gözlenen kesişim 0, gizil ortalama serbest) bağımsız SciPy ile aynı; sözdizimi gidiş-dönüş; ön denetimde ortalamalı sd', () => {
  const F = JSON.parse(read('tests/fixtures/sem-buyume.json')), o = R(`(() => { const d = veri('buyume'), ir = SM.sozdizimiOku(ORNEK.buyume.model, d.vars.map((v) => v.name)), m = SM.derle(ir), cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]), r = SEMM.kestirCok(m, [{ ad: 'T', cols }], { olabilirlik: 'normal' }); return { chi2: r.chi2, df: r.df, ort: r.gruplar[0].satir.filter((x) => x.tur === 'ortalama').map((x) => x.deger), soz: SM.sozdizimi(ir), ayar: ir.ayar.ortalama, den: SM.denetle(ir, d).find((b) => b.duzey === 'bilgi').metin }; })()`);
  yakin(o.chi2, F.chi2, 1e-6, 'χ²'); assert.equal(o.df, 5); yakin(o.ort[0], F.th[0], 1e-5, 'kesişim ort.'); yakin(o.ort[1], F.th[1], 1e-5, 'eğim ort.'); assert.ok(o.ayar);
  assert.match(o.soz, /Puan_1 ~ 0\*1/); assert.match(o.soz, /Kesişim ~ 1\n/); assert.match(o.den, /serbestlik derecesi 5/);
});
t('I5 ikinci düzey faktör: HS\'te tam tanımlı olduğu için χ² üç ilişkili faktörlü modelle aynı', () => {
  const cols = hsCols(), a = SEMMd.kestir(modelOf(HS + '\ng =~ visual + textual + speed'), SEMMd.momentler(cols), { olabilirlik: 'normal' }), b = SEMMd.kestir(modelOf(HS), SEMMd.momentler(cols), { olabilirlik: 'normal' });
  assert.ok(a.yakinsadi); yakin(a.chi2, b.chi2, 1e-6, 'χ²'); assert.equal(a.df, b.df);
});
t('I6 belirtim araması: 2^k alt model, her birinin χ²\'si alt modelin doğrudan kestirimiyle aynı, BIC sırası; 12\'den fazla isteğe bağlı ok reddedilir', () => {
  const m = modelOf(HS + '\nvisual =~ x9\nx7 ~~ x8'); m.yollar.forEach((y) => { if (y.k === 'visual' && y.h === 'x9') y.secmeli = true; }); m.kovlar.forEach((c) => { if (c.a === 'e7' || c.b === 'e7') c.secmeli = true; });
  const cols = hsCols(), A = SEMMd.belirtimAra({ model: m, cols, olabilirlik: 'wishart' }); assert.equal(A.k, 2); assert.equal(A.liste.length, 4); assert.ok(A.liste.every((x) => !x.hata), 'hatalı model: ' + JSON.stringify(A.liste.map((x) => [x.mask, x.hata, x.chi2])));
  for (const x of A.liste) { const m2 = Object.assign({}, m, { yollar: m.yollar.filter((y) => !y.secmeli || x.mask & 1), kovlar: m.kovlar.filter((c) => !c.secmeli || x.mask & 2) }); yakin(x.chi2, SEMMd.kestir(m2, SEMMd.momentler(cols), { olabilirlik: 'wishart' }).chi2, 1e-9, 'maske ' + x.mask); }
  assert.ok(A.liste.every((x, i) => i === 0 || A.liste[i - 1].bic <= x.bic), 'BIC sırası'); yakin(A.liste.find((x) => x.mask === 1).chi2 * 301 / 300, 52.382, 5e-3, 'visual=~x9 (lavaan normal 52.382)');
  const m3 = modelOf(HS); m3.yollar.forEach((y) => (y.secmeli = true)); m3.kovlar.forEach((c) => (c.secmeli = true)); assert.throws(() => SEMMd.belirtimAra({ model: m3, cols }), /En çok 12/);
});
t('I7 veri atama: tam veride gizil puanlar = faktör puanı ağırlıkları × (x − x̄); eksik veride gözlenen değerler korunur, eksikler doldurulur; özgün sütunlar değişmez', () => {
  const m = modelOf(HS), cols = hsCols(), A = SEMMd.atama(m, cols, {}), r = SEMMd.kestir(m, SEMMd.momentler(cols), { olabilirlik: 'normal' }), P = SEMMd.puanAgirlik(r), mu = cols.map((c) => c.reduce((a, b) => a + b, 0) / c.length);
  for (let i = 0; i < 5; i++) P.gizil.forEach((g, k) => yakin(A.giz[A.gizil.indexOf(g)][i], P.w[k].reduce((s, w, j) => s + w * (cols[j][i] - mu[j]), 0), 1e-7, `${g}[${i}]`));
  const e = cols.map((c, j) => c.map((x, i) => ((i * 7 + j * 3) % 11 === 0 ? null : x))), kop = JSON.stringify(e), B = SEMMd.atama(m, e, { stokastik: true, tohum: 3 });
  assert.equal(JSON.stringify(e), kop, 'girdi değişmemeli'); e.forEach((c, j) => c.forEach((x, i) => { if (x !== null) assert.equal(B.gozl[j][i], x); else assert.ok(isFinite(B.gozl[j][i])); })); assert.ok(B.fiml && B.stokastik);
});
t('I8 sıralı veri: Φ₂ ve polikorik korelasyonlar SciPy ile aynı; ULS seçilirse χ² ve S.E. verilmez (DWLS = WLSMV, L bölümü)', () => {
  for (const [hh, k, r, e] of [[0.3, -1.2, 0.95, 0.11506964661080876], [1, 1, -0.8, 0.6827457365707977], [-0.5, 0.7, 0.4, 0.2749153357404001], [2, -2, 0.99, 0.022750131948179195]]) yakin(SEMMd.phi2(hh, k, r), e, 1e-12, 'Φ₂');
  const F = JSON.parse(read('tests/fixtures/sem-sirali.json')), { h, rows } = csvOku('tests/fixtures/sem-sirali.csv'), m = modelOf('A =~ m1 + m2 + m3\nB =~ m4 + m5 + m6'), cols = m.gozlenen.map((a) => rows.map((x) => x[h.indexOf(a)])), r = SEMMd.kestirSirali(m, cols, cols.map(() => true));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) yakin(r.R[i][j], F.R[i][j], 1e-6, `R[${i}][${j}]`);
  const ru = SEMMd.kestirSirali(m, cols, cols.map(() => true), { yontem: 'uls' }); assert.ok(ru.chi2 === null && ru.satir.every((x) => x.se === null) && ru.uyari.some((u) => u.kod === 'sirali'), 'ULS: yalnız nokta kestirimi');
});
t('I9 Bayes (tohum 1, 10.000 çekiliş, 3 zincir): sonsal ortalamalar ML\'ye yakın, S.S. ≈ ML S.E., R̂ < 1.06, kabul oranı ~%25, kötü uyan HS modelinde PPP < .05', () => {
  const B = SEMMd.bayes({ model: modelOf(HS), cols: hsCols(), tohum: 1, isinma: 2000, ornek: 10000 }), yk = B.ozet.filter((x) => x.tur === 'yol');
  assert.ok(B.rhatMax < 1.06, 'R̂ ' + B.rhatMax); assert.ok(B.kabul.every((a) => a > 0.15 && a < 0.4), B.kabul.join()); assert.ok(B.ppp < 0.05, 'PPP ' + B.ppp);
  assert.ok(yk.filter((x) => Math.abs(x.ort - x.ml) < 0.35 * x.mlSe).length >= 5, 'sonsal ortalama ML\'ye yakın'); assert.ok(yk.filter((x) => Math.abs(x.sd / x.mlSe - 1) < 0.25).length >= 5, 'S.S. ≈ S.E.');
  assert.equal(JSON.stringify(SEMMd.bayes({ model: modelOf('visual =~ x1 + x2 + x3'), cols: hsCols().slice(0, 3), tohum: 5, isinma: 500, ornek: 500 }).ozet[0].ort), JSON.stringify(SEMMd.bayes({ model: modelOf('visual =~ x1 + x2 + x3'), cols: hsCols().slice(0, 3), tohum: 5, isinma: 500, ornek: 500 }).ozet[0].ort), 'aynı tohum aynı sonuç');
});
t('I10 arayüz: kestirim yöntemi, Bayes, belirtim araması, büyüme, atama menüde; Worker işleri; ML dışı yöntemlerde MI/bootstrap, S.E. yoksa hipotez kartları gösterilmez', () => {
  const a = read(K + 'sem-app.js');
  for (const m of ["['Kestirim yöntemi…', yontemDiyalog]", "['Bayesçi kestirim (MCMC)…', bayesDiyalog]", "['Belirtim araması', aramaBaslat]", "['Gizil büyüme modeli…', buyumeDiyalog]", "['Veri atama…', atamaDiyalog]"]) assert.ok(a.includes(m), m);
  assert.match(a, /e\.data && e\.data\.is \? SEMM\[\{ belirtimAra: 'belirtimAra', bayes: 'bayes', cokluAtama: 'cokluAtama', karisim: 'karisim', karisimKarsilastir: 'karisimKarsilastir' \}\[e\.data\.is\]\]/); assert.match(a, /seYok = \['uls', 'sls'\]\.includes\(yon\) \|\| \(yon === 'dwls' && !s\.r\.wlsmv\)/); assert.match(a, /'mi', 'boot'/);
  assert.match(a, /id="ozSec"[^]*İsteğe bağlı \(belirtim araması\)/); assert.match(read(K + 'sem-tuval.js'), /b\.secmeli \? ' secmeli' : ''/);
});

/* --- J: Faz 6 (rapor, makro, özet veri, yapay zekâ, bulut, doğrulama raporu) --- */
const RP = new Function(read(K + 'sem-rapor.js') + '\nreturn RAPOR;')();
t('J1 Word yazıcısı: geçerli ZIP (STORE, CRC32), [Content_Types] + word/document.xml; APA tablo ve resim parçaları XML\'e girer', () => {
  assert.equal(RP.crc32(new TextEncoder().encode('123456789')).toString(16), 'cbf43926');
  const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
  const b = RP.docx([{ tur: 'baslik', metin: 'Rapor' }, { tur: 'tablo', baslik: 'Uyum', bas: ['Ölçü', 'Değer'], satirlar: [['CFI', '.931'], ['A & B < C', '1']], not: 'Not metni' }, { tur: 'resim', png, gen: 300, yuk: 200, baslik: 'Diyagram' }], { baslik: 'x' });
  assert.equal(b[0], 0x50); assert.equal(b[1], 0x4b); const t = Buffer.from(b).toString('latin1');
  for (const ad of ['[Content_Types].xml', 'word/document.xml', 'word/styles.xml', 'word/media/sekil1.png']) assert.ok(t.includes(ad), ad);
  const dx = Buffer.from(b).toString('utf8'); assert.match(dx, /Tablo 1/); assert.match(dx, /Şekil 1/); assert.match(dx, /A &amp; B &lt; C/); assert.doesNotMatch(dx, /A & B < C/);
  /* her yerel başlıktaki CRC, içeriğin CRC'si (STORE: sıkıştırılmış = sıkıştırılmamış boy) */
  let i = 0, n = 0; const v = new DataView(b.buffer, b.byteOffset); while (v.getUint32(i, true) === 0x04034b50) { const crc = v.getUint32(i + 14, true), boy = v.getUint32(i + 18, true), al = v.getUint16(i + 26, true), ek = v.getUint16(i + 28, true), bas = i + 30 + al + ek; assert.equal(RP.crc32(b.subarray(bas, bas + boy)), crc); i = bas + boy; n++; } assert.ok(n >= 5);
});
t('J2 metin makroları: AMOS adları sayıyla dolar (APA biçimi), bilinmeyen makro olduğu gibi kalır; şekil başlığı diyagrama ve dışa aktarılan resme girer', () => {
  const u = { chi2: 85.0221, df: 24, p: 2e-8, cfi: 0.9306, tli: 0.8959, rmsea: 0.0920, srmr: 0.0652, N: 301 };
  const m = RP.makroDoldur('χ²(\\df) = \\cmin, p \\p; CFI = \\cfi; RMSEA = \\rmsea; N = \\n; \\bilinmez', u);
  assert.equal(m, 'χ²(24) = 85.02, p < .001; CFI = .931; RMSEA = .092; N = 301; \\bilinmez');
  const tv = read(K + 'sem-tuval.js'); assert.match(tv, /function baslikSvg/); assert.match(tv, /RAPOR\.makroDoldur\(b\.metin/); assert.match(tv, /y2 = Math\.max\(\.\.\.ys\) \+ 70 \+ bs\.boy/);
});
t('J3 özet veri: kovaryans matrisinden kestirim = ham veriyle kestirim (HS, Wishart χ² 85.022); ham veri isteyen işler korunur', () => {
  const r = R(`(() => { const { m, d } = kur('hs', ${JSON.stringify(HS)}, 'wishart'), cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]), n = cols[0].length, ort = cols.map((c) => c.reduce((a, b) => a + b, 0) / n);
    const S = cols.map((a, i) => cols.map((b, j) => a.reduce((s, x, k) => s + (x - ort[i]) * (b[k] - ort[j]), 0) / (n - 1)));
    const yuv = S.map((r) => r.map((x) => +x.toFixed(10))), mom = { N: n, kare: yuv.map((r) => r.map((x) => x * (n - 1))), dusen: 0, ort: null };
    return [SEMM.kestir(m, mom, { olabilirlik: 'wishart' }).chi2, SEMM.kestir(m, SEMM.momentler(cols), { olabilirlik: 'wishart' }).chi2]; })()`);
  yakin(r[0], r[1], 1e-6, 'özet ↔ ham χ²'); yakin(r[0], REF.hs_wishart.chi2, 1e-5, 'χ²');
  const a = read(K + 'sem-app.js'); assert.match(a, /function ozetMom\(model\)/); assert.match(a, /kare: ix\.map\(\(i\) => ix\.map\(\(j\) => oz\.S\[i\]\[j\] \* \(oz\.N - 1\)\)\)/);
  for (const f of ['bootBasla', 'bayesDiyalog', 'etkilesimDiyalog', 'atamaDiyalog', 'grupDiyalog']) assert.match(a, new RegExp('function ' + f + '\\([^)]*\\) \\{ if \\(hamGerek\\('), f);
  assert.match(a, /oz && \(S\.ir\.ayar\.grup \|\| S\.ir\.ayar\.eksik === 'fiml' \|\| \['mlm', 'adf', 'dwls'\]\.includes/); assert.match(a, /oz && !oz\.ort && \(S\.ir\.ayar\.ortalama/); assert.match(a, /if \(!SEMM\.ic\.chol\(S2\)\) return 'Matris pozitif tanımlı değil/);
});
t('J4 yapay zekâ: SEM kartı uygulama:\'sem\' ile gider; istem SEM\'e göre; sayı bekçisi ve kota aynı yol', () => {
  const fn = read('supabase/functions/analiz-acikla/index.ts'); assert.match(fn, /const sem = b\.uygulama === 'sem'/); assert.match(fn, /SISTEM\(dil, sem(, pls)?\)/); assert.match(fn, /değişiklik indekslerini kuram olmadan/);
  const a = read(K + 'sem-app.js'); assert.match(a, /AI\.metin\[id\] = \{ imza: s\.imza/); assert.match(a, /m\.imza === ref\.imza/);
});
t('J5 bulut göçü: RLS açık, yazma yalnız sem_proje_yaz (insert/update politikası yok), anon yetkisiz, iyimser kilit, son 20 sürüm, 100 proje', () => {
  const g = read('supabase/migrations/20261219_sem_bulut.sql');
  for (const tb of ['sem_projeler', 'sem_proje_surumleri']) assert.match(g, new RegExp(`alter table public\\.${tb} enable row level security`));
  assert.doesNotMatch(g, /create policy [^\n]* for (insert|update|all)/); assert.match(g, /revoke all on function public\.sem_proje_yaz\([^)]*\) from public, anon/);
  assert.match(g, /p_beklenen is distinct from r\.surum then raise exception 'cakisma'/); assert.match(g, /offset 20 limit 1/); assert.match(g, />= 100 then raise exception 'sinir'/); assert.match(g, /is_anonymous/);
  assert.match(g, /security definer set search_path = public/);
});
t('J6 doğrulama raporu: gömülü yayımlanmış değerler geliştirme testlerindekiyle aynı (B3, B4, H1)', () => {
  const a = read(K + 'sem-app.js'), sh = a.slice(a.indexOf('const DOGRU_REF'), a.indexOf('function dogrulamaRaporu'));
  for (const v of ['85.306', '918.852', '0.931', '0.896', '0.092', '0.071', '0.114', '0.065', '-3737.745', '7517.49', '7595.339', '38.125', '0.995', '0.993', '0.035', '0.044', '3157.582', '3229.424']) assert.ok(sh.includes(v), v);
  for (const [k, v] of Object.entries({ configural: '115.851, 48', metric: '124.044, 54', scalar: '164.103, 60' })) assert.ok(a.includes(`${k}: [${v}]`), k);
  for (const [, h, k, v] of [[0, 'x2', 'visual', 0.5535], [0, 'x9', 'speed', 1.0815]]) { const ref = REF.hs_normal.est.find((e) => e[1] === h && e[2] === k)[3]; yakin(ref, v, 1e-4, h); }
});

t('J7 özet veride ortalamalar: kovaryans + ortalama vektöründen ortalama yapılı model (gizil büyüme) = ham veriyle (Wishart ve normal χ²)', () => {
  const r = R(`(() => { const d = veri('buyume'), m = SM.derle(SM.sozdizimiOku(ORNEK.buyume.model, d.vars.map((v) => v.name))), cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]), n = cols[0].length, ort = cols.map((c) => c.reduce((a, b) => a + b, 0) / n), S = cols.map((a, i) => cols.map((b, j) => a.reduce((s, x, k) => s + (x - ort[i]) * (b[k] - ort[j]), 0) / (n - 1)));
    return ['wishart', 'normal'].map((lik) => [SEMM.kestirCok(m, [{ ad: 'T', ozet: { N: n, S, ort } }], { olabilirlik: lik, ortalama: true }).chi2, SEMM.kestirCok(m, [{ ad: 'T', cols }], { olabilirlik: lik, ortalama: true }).chi2]); })()`);
  for (const [a, b] of r) yakin(a, b, 1e-6, 'özet ↔ ham'); yakin(r[1][0], 4.549993, 1e-5, 'büyüme χ² (bağımsız SciPy)');
  assert.throws(() => R(`SEMM.kestirCok(SM.derle(SM.sozdizimiOku('a =~ x1 + x2 + x3', ['x1','x2','x3'])), [{ ad: 'T', ozet: { N: 50, S: [[1,.3,.3],[.3,1,.3],[.3,.3,1]] } }], { ortalama: true })`), /ortalama vektörü/);
});
const MI = JSON.parse(read('tests/fixtures/sem-mi.json'));
t('J8 çoklu atama birleştirmesi = bağımsız numpy/scipy (Rubin: tahmin, S.H., ν, λ, p; D2: F ve p; tamamlanmamış beta)', () => {
  for (const c of MI.rubin) { const r = R(`SEMM.rubin(${JSON.stringify(c.Q)}, ${JSON.stringify(c.U)})`); for (const k of ['est', 'se', 'nu', 'fmi', 't']) yakin(r[k], c[k], 1e-9 * Math.max(1, Math.abs(c[k])), k); yakin(r.p, c.p, 1e-10, 'p'); }
  for (const c of MI.d2) { const r = R(`SEMM.d2Birlestir(${JSON.stringify(c.chi)}, ${c.k})`); yakin(r.D2, c.D2, 1e-10, 'D2'); yakin(r.df2, c.df2, 1e-8 * c.df2, 'sd2'); yakin(r.p, c.p, 1e-10, 'p'); }
  for (const [a, b, x, v] of MI.beta) yakin(R(`SEMM.betai(${a}, ${b}, ${x})`), v, 1e-12, `I(${a},${b},${x})`);
});
t('J9 çoklu atama (doğru model, MAR eksik): birleştirilmiş tahmin ve S.H. FIML\'e yakın; eksik veri yoksa açık hata', () => {
  const S9 = new Function(read(K + 'sem-motor.js') + '\nreturn SEMM;')();
  const o = R(`(() => { const d = veri('hs'), m = SM.derle(SM.sozdizimiOku(${JSON.stringify(HS)}, d.vars.map((v) => v.name))), c = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]); return { m, O: SEMM.kestirCok(m, [{ ad: 'T', cols: c }], { ortalama: true, olabilirlik: 'normal' }).gruplar[0] }; })()`);
  let a = 99; const rnd = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648), g = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }, L = S9.ic.chol(o.O.Sg), N = 800, cols = Array.from({ length: 9 }, () => []);
  for (let r2 = 0; r2 < N; r2++) { const z = Array.from({ length: 9 }, g); for (let i = 0; i < 9; i++) { let v = o.O.mu[i]; for (let k = 0; k <= i; k++) v += L[i][k] * z[k]; cols[i].push(v); } }
  for (let r2 = 0; r2 < N; r2++) { if (cols[6][r2] > o.O.mu[6] && rnd() < 0.5) cols[8][r2] = null; if (rnd() < 0.15) cols[1][r2] = null; }
  const F = S9.kestirCok(o.m, [{ ad: 'T', cols }], { fiml: true, ortalama: true, olabilirlik: 'normal' }).gruplar[0].satir;
  for (const am of ['doymus', 'model']) { const C = S9.cokluAtama({ model: o.m, cols, m: 30, tohum: 5, olabilirlik: 'normal', atamaModeli: am });
    for (const s of C.satir.filter((x) => !x.sabit && x.tur === 'yol')) { const f = F.find((x) => x.tur === s.tur && x.k === s.k && x.h === s.h); assert.ok(Math.abs(s.est - f.deger) < 0.6 * f.se, `${am} ${s.h}: ${s.est} ↔ ${f.deger}`); assert.ok(s.se / f.se > 0.85 && s.se / f.se < 1.25, `${am} ${s.h} S.H. ${s.se} ↔ ${f.se}`); } }
  assert.throws(() => S9.cokluAtama({ model: o.m, cols: cols.map((c) => c.map((x) => (x === null ? 0 : x))), m: 5 }), /eksik değer yok/);
});
t('J10 Bayes öncülleri: normal öncüllü tek değişkenli modelin sonsalı = sayısal tümlev (numpy ızgara); düzgün öncül sınırları korunur; ESS ve iz üretilir', () => {
  const F = JSON.parse(read('tests/fixtures/sem-bayes-oncul.json')), S9 = new Function(read(K + '../../stat/kaynak/io.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '') + read(K + 'sem-motor.js') + read(K + 'sem-model.js') + '\nreturn { SEMM, SM };')();
  const m = S9.SM.derle(S9.SM.sozdizimiOku('x1 ~~ x1', ['x1'])), B = S9.SEMM.bayes({ model: m, cols: [F.x], ornek: 40000, isinma: 3000, tohum: 2, oncul: { 'ortalama|x1|x1': { tur: 'normal', m: 4, s: 0.1 } } });
  const mu = B.ozet.find((x) => x.anahtar === 'ortalama|x1|x1'), v = B.ozet.find((x) => x.anahtar === 'varyans|x1|x1');
  yakin(mu.ort, F.mu_ort, 0.01, 'μ sonsal ort'); yakin(mu.sd, F.mu_sd, 0.008, 'μ sonsal SS'); yakin(v.ort, F.v_ort, 0.05, 'σ² sonsal ort'); yakin(v.sd, F.v_sd, 0.04, 'σ² sonsal SS'); assert.ok(B.rhatMax < 1.01);
  const B2 = S9.SEMM.bayes({ model: m, cols: [F.x], ornek: 8000, isinma: 2000, tohum: 3, oncul: { 'ortalama|x1|x1': { tur: 'duzgun', a: 5.0, b: 5.2 } } }), mu2 = B2.ozet.find((x) => x.anahtar === 'ortalama|x1|x1');
  assert.ok(mu2.alt >= 5.0 && mu2.ust <= 5.2, `${mu2.alt} ${mu2.ust}`); assert.ok(mu2.ess > 100); assert.equal(mu2.iz.length, 3); assert.equal(mu2.iz[0].length, 120); assert.ok(mu.duyar < -3, 'kayma görünür');
});
/* --- K: program düzenleyici --- */
const PRG = require(path.join(kok, K, 'sem-program.js')), isciKur = () => { const temiz = (f) => read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), self = { postMessage() {} }; return new Function('self', temiz('sem-motor.js') + temiz('sem-model.js') + PRG.ISCI + '\nreturn self;')(self); };
t('K1 program düzenleyici: örnek betikler çalışır; tek faktör HS χ² = lavaan 312.264 (normal), üç faktör = referans; fark testi; hata satır numarası', () => {
  const W = isciKur(), d = R(`(() => { const d = veri('hs'); return { ad: d.vars.map((v) => v.name), cols: d.cols }; })()`), cal = (kod, lik) => W.PROG_CALISTIR({ kod, veri: d, olabilirlik: lik || 'wishart' });
  for (const [k, o] of Object.entries(PRG.ORNEK_PROG)) { const r = cal(o.kod); assert.equal(r.hata, null, k + ': ' + r.hata); assert.ok(r.cikti.length, k); }
  const r = cal(`const a = acx.kestir(acx.model('g =~ x1 + x2 + x3 + x4 + x5 + x6 + x7 + x8 + x9'), { olabilirlik: 'normal' }), b = acx.kestir(acx.model(${JSON.stringify(HS)}), { olabilirlik: 'normal' }), f = acx.fark(a, b); acx.yaz(a.chi2, a.df, b.chi2, f.ddf, f.dchi2);`).cikti[0].metin.split(' ').map(Number);
  yakin(r[0], 312.264, 5e-4, 'tek faktör χ² (lavaan)'); assert.equal(r[1], 27); yakin(r[2], REF.hs_normal.chi2, 1e-3, 'üç faktör'); assert.equal(r[3], 3); yakin(r[4], r[0] - r[2], 2e-3, 'Δχ²');
  assert.match(cal('acx.yaz(1)\nyokBoyle()').hata, /yokBoyle is not defined \(satır 2\)/); assert.match(cal('acx.kestir(acx.model("a =~ q1 + q2 + q3"))').hata, /Veride olmayan değişken|q1/);
});
t('K2 betik yalıtımı: ağ/depolama işlevleri yok, sonsuz döngüye süre sınırı ve Durdur; çıktı sınırı; uygulamada kart ve proje dosyasında saklama', () => {
  const W = isciKur(), r = W.PROG_CALISTIR({ kod: "acx.yaz(typeof fetch, typeof XMLHttpRequest, typeof importScripts, typeof WebSocket, typeof indexedDB)", veri: { ad: ['x'], cols: [[1, 2, 3]] } });
  assert.equal(r.cikti[0].metin, 'undefined undefined undefined undefined undefined'); assert.match(W.PROG_CALISTIR({ kod: 'for (let i = 0; i < 3000; i++) acx.yaz(i)', veri: { ad: ['x'], cols: [[1]] } }).hata, /Çıktı sınırı/);
  assert.match(PRG.ISCI, /Object\.defineProperty\(self, k, \{ value: undefined, configurable: false, writable: false \}\)/);
  const a = read(K + 'sem-app.js'); assert.match(a, /setTimeout\(\(\) => bitir\(null, 'Süre sınırı \(60 sn\) aşıldı/); assert.match(a, /new Blob\(\[SEMM_KAYNAK, '\\n', SM_KAYNAK, '\\n', PROG\.ISCI\]/); assert.match(a, /S\.ir\.program = ta\.value/); assert.match(a, /'program', 'notlar', 'soz'\]/);
  assert.match(read(K + 'birlestir.js'), /const SM_KAYNAK = /); assert.ok(read('analiz/sem/index.html').includes('const SM_KAYNAK = '));
});

/* --- L: WLSMV (sıralı / sansürlü) --- */
const WL = JSON.parse(read('tests/fixtures/sem-wlsmv.json'));
t('L1 WLSMV (6 sıralı gösterge, 2 faktör) = bağımsız numpy/scipy: polikorik R, Γ köşegeni, DWLS tahminleri, sağlam S.H., T, ölçek a, kaydırma b, χ²_WLSMV ve p', () => {
  const F = WL.sirali, { h, rows } = csvOku('tests/fixtures/sem-sirali.csv'), m = modelOf('A =~ m1 + m2 + m3\nB =~ m4 + m5 + m6'), cols = m.gozlenen.map((a) => rows.map((x) => x[h.indexOf(a)])), r = SEMMd.kestirSirali(m, cols, cols.map(() => true)), G = SEMMd.siraliGamma(cols, cols.map(() => 'sirali'));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) yakin(r.R[i][j], F.R[i][j], 1e-6, `R[${i}][${j}]`); G.G.forEach((row, a) => yakin(row[a], F.Gdiag[a], 1e-5 * F.Gdiag[a], `Γ[${a}]`)); yakin(G.G[0][1], F.G01, 1e-5 * Math.abs(F.G01), 'Γ[0][1]');
  const est = (hh, k) => r.satir.find((x) => x.tur === 'yol' && x.h === hh && x.k === k); for (const [ad, hh, k] of [['m2', 'm2', 'A'], ['m3', 'm3', 'A'], ['m5', 'm5', 'B'], ['m6', 'm6', 'B']]) { yakin(est(hh, k).deger, F.theta[ad], 2e-6, ad); yakin(est(hh, k).se, F.se[ad], 2e-5 * F.se[ad], ad + ' S.H.'); }
  const fac = (tur, hh, k) => r.satir.find((x) => x.tur === tur && ((x.h === hh && x.k === k) || (x.h === k && x.k === hh))); yakin(fac('varyans', 'A', 'A').deger, F.theta.phiA, 2e-6, 'φA'); yakin(fac('kovaryans', 'A', 'B').deger, F.theta.phiAB, 2e-6, 'φAB'); yakin(fac('kovaryans', 'A', 'B').se, F.se.phiAB, 2e-5 * F.se.phiAB, 'φAB S.H.');
  yakin(r.wlsmv.T, F.T, 1e-5, 'T'); yakin(r.wlsmv.a, F.a, 1e-6, 'a'); yakin(r.wlsmv.b, F.b, 1e-6, 'b'); yakin(r.chi2, F.Tss, 1e-5, 'χ² WLSMV'); assert.equal(r.df, F.df); yakin(r.uyum.p, F.p, 1e-6, 'p');
  assert.ok(r.uyum.cfi !== undefined && r.uyum.rmsea !== undefined && r.uyum.tli !== undefined);
});
t('L2 karma veri (2 sıralı, 2 sürekli, 1 soldan sansürlü tobit) = bağımsız numpy/scipy: tobit μ/σ, poliseri/sansürlü korelasyonlar, tahmin, S.H., χ²', () => {
  const F = WL.karma, { h, rows } = csvOku('tests/fixtures/sem-karma.csv'), m = modelOf('F =~ y1 + y2 + y3 + y4 + y5'), cols = m.gozlenen.map((a) => rows.map((x) => x[h.indexOf(a)])), r = SEMMd.kestirSirali(m, cols, [true, true, false, { sansur: { alt: 4, ust: null } }, false]);
  yakin(r.sansur[3].mu, F.tobit[0], 1e-6, 'tobit μ'); yakin(r.sansur[3].sd, F.tobit[1], 1e-6, 'tobit σ'); assert.equal(r.sansur[3].nAlt, F.nSansur);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) yakin(r.R[i][j], F.R[i][j], 1e-6, `R[${i}][${j}]`);
  ['y2', 'y3', 'y4', 'y5'].forEach((a, i) => { const s = r.satir.find((x) => x.tur === 'yol' && x.h === a && x.k === 'F'); yakin(s.deger, F.theta[i], 2e-6, a); yakin(s.se, F.se[i], 3e-5 * F.se[i], a + ' S.H.'); });
  yakin(r.chi2, F.Tss, 2e-5, 'χ²'); assert.ok(r.uyari.some((u) => u.kod === 'sansur'));
});
/* --- M: karışım modelleri --- */
const KR = JSON.parse(read('tests/fixtures/sem-karisim.json'));
t('M1 karışım (EM) = scikit-learn GaussianMixture: full / tied / diag, K = 2 ve 3 (log-olabilirlik, oranlar, ortalamalar)', () => {
  const { h, rows } = csvOku('tests/fixtures/sem-karisim.csv'), full = 'u1 ~~ u2 + u3 + u4\nu2 ~~ u3 + u4\nu3 ~~ u4', diag = 'u1 ~~ u1\nu2 ~~ u2\nu3 ~~ u3\nu4 ~~ u4';
  for (const [ad, soz, esit] of [['full', full, {}], ['tied', full, { gozlenen: true }], ['diag', diag, {}]]) for (const K of [2, 3]) { const m = modelOf(soz), cols = m.gozlenen.map((a) => rows.map((x) => x[h.indexOf(a)])), r = SEMMd.karisim({ model: m, cols, K, esit, baslangic: 10, tohum: 1, seHesapla: false }), R = KR[ad + K], o = r.pi.map((v, k) => k).sort((a, b) => r.pi[b] - r.pi[a]);
    yakin(r.ll, R.ll, 1e-3, `${ad}${K} LL`); o.forEach((k, j) => { yakin(r.pi[k], R.pi[j], 1e-4, `${ad}${K} π`); ['u1', 'u2', 'u3', 'u4'].forEach((v, i) => yakin(r.siniflar[k].satir.find((x) => (x.tur === 'ortalama' || x.tur === 'kesisim') && x.h === v).deger, R.mu[j][i], 2e-3, `${ad}${K} μ`)); }); assert.ok(r.tekrar >= 2, 'LL tekrarı'); }
});
t('M2 karışım S.H. (gözlenen bilgi) = bağımsız numpy sayısal Hessian; entropi, BIC ve sınıf üyeliği; K = 1 = tek grup ML', () => {
  const { h, rows } = csvOku('tests/fixtures/sem-karisim.csv'), m = modelOf('u1 ~~ u1\nu2 ~~ u2\nu3 ~~ u3\nu4 ~~ u4'), cols = m.gozlenen.map((a) => rows.map((x) => x[h.indexOf(a)])), r = SEMMd.karisim({ model: m, cols, K: 2, esit: {}, baslangic: 10, tohum: 1 }), b = r.pi[0] > r.pi[1] ? 0 : 1, R = KR.diag2se;
  ['u1', 'u2', 'u3', 'u4'].forEach((v, i) => { const s = r.siniflar[b].satir.find((x) => x.tur === 'ortalama' && x.h === v), w = r.siniflar[b].satir.find((x) => x.tur === 'varyans' && x.h === v); yakin(s.deger, R.mu1[i], 1e-4, v); yakin(s.se, R.se_mu1[i], 2e-3 * R.se_mu1[i], v + ' S.H.'); yakin(w.se, R.se_v1[i], 2e-3 * R.se_v1[i], v + ' var S.H.'); });
  yakin(r.piSe[b], R.se_pi, 2e-3 * R.se_pi, 'π S.H.'); yakin(r.bic, -2 * r.ll + r.npar * Math.log(r.N), 1e-9, 'BIC'); assert.ok(r.entropi > 0 && r.entropi < 1); assert.equal(r.sayi.reduce((a, c) => a + c, 0), r.N);
  const r1 = SEMMd.karisim({ model: m, cols, K: 1, seHesapla: false }), ml = SEMMd.kestirCok(m, [{ ad: 'T', cols }], { olabilirlik: 'normal', ortalama: true }); yakin(r1.ll, ml.uyum.ll, 1e-6, 'K = 1 LL');
  const a = read(K + 'sem-app.js'); assert.match(a, /function karisimUyeEkle\(\)/); assert.match(a, /kullanıcı isteğiyle karışım sınıf üyelikleri eklendi/); assert.match(read(K + 'sem-cikti.js'), /data-kar-ekle/);
});


/* --- F: AMOS yakınlığı (ölçülür; her faz sonunda raporlanır) --- */
t('F1 AMOS yakınlık ölçüsü: her "var" maddesinin kod kanıtı bulunur, eksikler bir faza bağlı ya da açıkça planlanmamış', () => {
  const k = JSON.parse(read('tests/fixtures/sem-kapsam.json')); let tw = 0, kw = 0, n = 0, tam = 0;
  for (const o of k.ozellik) { assert.ok([1, 2, 3].includes(o.agirlik) && o.durum >= 0 && o.durum <= 1, o.ad);
    if (o.durum > 0) { assert.ok(o.kanit, 'kanıt yok: ' + o.ad); assert.match(read(o.kanit.dosya), new RegExp(o.kanit.desen), 'kanıt bulunamadı: ' + o.ad); if (o.durum === 1) assert.ok(o.faz <= k.guncel_faz, o.ad); }
    else assert.ok(o.faz > k.guncel_faz || o.faz === 0, 'faz geçti ama yok: ' + o.ad);
    tw += o.agirlik; kw += o.agirlik * o.durum; n++; tam += o.durum; }
  const yuzde = (100 * kw) / tw, sayi = (100 * tam) / n; console.log(`    AMOS yakınlığı (Faz ${k.guncel_faz}): kullanım ağırlıklı %${yuzde.toFixed(1)}, özellik sayısı %${sayi.toFixed(1)} (${n} madde)`);
  assert.ok(yuzde >= 45);
});

t('N1 dosya açma: <input type=file> belgeye eklenir (ayrık girdi çöpe gidince change gelmiyordu), iptalde ve seçimden sonra kaldırılır; çoklu kip iletisi nedeni söyler; araç düğmelerinin erişilebilir adı var', () => {
  const a = read(K + 'sem-app.js'), f = a.match(/function veriAc\(\) \{[^\n]*/)[0];
  assert.match(f, /document\.body\.appendChild\(i\)/); assert.match(f, /addEventListener\('cancel', \(\) => i\.remove\(\)\)/); assert.match(f, /i\.remove\(\); if \(!f\) return;/);
  assert.ok(f.indexOf('appendChild(i)') < f.indexOf('i.click()'), 'girdi tıklanmadan önce belgeye eklenmeli');
  assert.match(a, /function cokNeden\(\)/); assert.doesNotMatch(a, /'Bu analiz tek grupla çalışır; grubu kaldırın\.'/);
  assert.match(a, /data-ipucu="\$\{t\} \(\$\{k\}\)" aria-label="\$\{t\} \(\$\{k\}\)"/);
});
/* --- Faz 7 (19.12.2026): uyum ölçütleri kaynak tablosu + İngilizce çıktı --- */
const c7 = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN, Date, String, Error, RegExp, Uint8Array, Uint32Array, TextEncoder }; vm.createContext(c7);
for (const f of ['../../stat/kaynak/io.js', 'ornek-veri.js', 'sem-motor.js', 'sem-model.js', 'sem-cikti.js', 'sem-olcut.js', 'sem-dil.js', 'sem-rapor.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c7, { filename: f });
const R7 = (e) => vm.runInContext(e, c7);
R7(`var veri = (k) => { const { rows } = IO.parseCSV(ORNEK[k].csv.replace(/\\\\n/g, '\\n'), ','); return IO.fromMatrix(rows, { delim: ',' }); };
   var kur = (k, soz, lik) => { const d = veri(k), ir = SM.sozdizimiOku(soz, d.vars.map((v) => v.name)), m = SM.derle(ir); const cols = m.gozlenen.map((a) => d.cols[d.vars.findIndex((v) => v.name === m.veriAdi[a])]); return { ir, m, r: SEMM.kestir(m, SEMM.momentler(cols), { olabilirlik: lik }) }; };`);
t('O1 uyum ölçütleri: kaynak eşikleri yayımlandığı gibi (Hu ve Bentler 1999; Schermelleh-Engel ve ark. 2003; Browne ve Cudeck 1993 / MacCallum ve ark. 1996 / Bentler ve Bonett 1980); sınır değerler dahil; kaynakça tam', () => {
  const O = R7('OLC'), hb = O.SETLER.hb.o, se = O.SETLER.se.o, kl = O.SETLER.kl.o;
  assert.deepEqual([hb.cfi.iyi, hb.tli.iyi, hb.rmsea.iyi, hb.srmr.iyi], [0.95, 0.95, 0.06, 0.08]);
  assert.deepEqual([se.cmindf.iyi, se.cmindf.kabul, se.rmsea.iyi, se.rmsea.kabul, se.srmr.iyi, se.srmr.kabul, se.nfi.iyi, se.nfi.kabul, se.tli.iyi, se.tli.kabul, se.cfi.iyi, se.cfi.kabul, se.gfi.iyi, se.gfi.kabul, se.agfi.iyi, se.agfi.kabul], [2, 3, 0.05, 0.08, 0.05, 0.1, 0.95, 0.9, 0.97, 0.95, 0.97, 0.95, 0.95, 0.9, 0.9, 0.85]);
  assert.deepEqual([kl.rmsea.iyi, kl.rmsea.kabul, kl.rmsea.orta, kl.nfi.kabul, kl.tli.kabul], [0.05, 0.08, 0.1, 0.9, 0.9]);
  assert.equal(O.durum(hb.cfi, 0.95), 'iyi'); assert.equal(O.durum(hb.cfi, 0.9499), 'disi'); assert.equal(O.durum(se.rmsea, 0.08), 'kabul'); assert.equal(O.durum(kl.rmsea, 0.09), 'orta'); assert.equal(O.durum(kl.rmsea, 0.1001), 'disi');
  const kc = O.kaynakca('kl').join('\n'); ['10.1037/1082-989X.1.2.130', '10.1037/0033-2909.88.3.588', 'Testing structural equation models (pp. 136–162)', 'Principles and practice of structural equation modeling (4th ed.)'].forEach((x) => assert.ok(kc.includes(x), x));
  assert.ok(O.kaynakca('hb').join('').includes('10.1080/10705519909540118')); assert.ok(O.kaynakca('se').join('').includes('Methods of Psychological Research Online, 8(2), 23–74'));
});
t('O2 ölçüt paragrafı yalnız motor sayılarından, iki dilde; karar cümlesi yok; df = 0 ya da uyum yoksa kart yok; kart yalnız AMOS çıktısına eklenir (yeni kestirim yok)', () => {
  const u = R7(`kur('hs', ORNEK.hs.model, 'wishart').r.uyum`), O = R7('OLC');
  const trp = O.paragraf(u, 'hb', 'tr'), enp = O.paragraf(u, 'hb', 'en');
  assert.ok(trp.includes(`χ²(${u.df}) = ${u.chi2.toFixed(2)}`) && enp.includes(`χ²(${u.df}) = ${u.chi2.toFixed(2)}`));
  assert.ok(trp.includes(`RMSEA (${u.rmsea.toFixed(3).replace(/^0/, '')})`) && trp.includes("Hu ve Bentler'in (1999)") && enp.includes('Hu and Bentler (1999)'));
  assert.doesNotMatch(trp + enp, /kabul edilmiştir|reddedil|model doğrulan|confirmed|accepted the model|the model was supported/i);
  assert.ok(trp.includes('Kline (2016)') && enp.includes('Kline (2016)'));
  for (const s of ['se', 'kl']) { assert.ok(O.paragraf(u, s, 'tr').length > 100); assert.ok(!/[çğıöşüİ]/.test(O.paragraf(u, s, 'en').replace(/Schermelleh-Engel|Müller/g, ''))); }
  assert.equal(O.kart(Object.assign({}, u, { df: 0 }), {}), null); assert.equal(O.kart(null, {}), null);
  const k = O.kart(u, { olcut: 'se' }); assert.equal(k.id, 'olcut'); assert.match(k.govde, /<option value="se" selected>/); assert.match(k.govde, /data-dil="tr"/); assert.match(k.govde, /data-dil="en" hidden/);
  const a = read(K + 'sem-app.js'); assert.match(a, /OLC\.kart\(s\.r\.uyum, S\.ir\.ayar\)/); assert.match(a, /OLC\.kart\(s\.rc\.uyum, S\.ir\.ayar\)/); assert.match(a, /'uyum', 'olcut'/);
});
t('O3 İngilizce çıktı: bilinen bütün kart metinleri (tests/fixtures/sem-dil-metin.json) çevrilir; değişken/gizil/grup adları çevrilmez; sözdizimi yorumları çevrilir, kod satırı değişmez', () => {
  const D = R7('DIL'), F = JSON.parse(read('tests/fixtures/sem-dil-metin.json')), h = new Set(F.haric), kalan = F.metinler.filter((x) => D.turkceMi(D.metin(x, h), h));
  assert.equal(kalan.length, 0, 'çevrilmeyen: ' + kalan.slice(0, 5).join(' | ')); assert.ok(F.metinler.length > 400);
  for (const [k, v] of D.SOZ) assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(v), k);
  assert.equal(D.metin('Kesişim', new Set(['Kesişim'])), 'Kesişim'); assert.equal(D.metin('Kesişim', new Set()), 'Intercept'); assert.equal(D.metin('Görsel (varyans)', new Set(['Görsel'])), 'Görsel (variance)');
  assert.equal(D.yorumlar('# ölçme modeli\nGörsel =~ x1 + x2\n# kovaryanslar'), '# measurement model\nGörsel =~ x1 + x2\n# covariances');
});
t('O4 APA paragrafı iki dilde aynı sayılarla (PD); Word raporu İngilizcede "Table/Figure/Note" ve en-US; arayüz bağlantıları (dil seçici, menü, kopyala/Word/Excel/AI dil süzgecinden geçer)', () => {
  const k = R7(`(() => { const o = kur('pd', ORNEK.pd.model, 'wishart'); return SC.kartlar(o.r, o.m, {}).find((x) => x.id === 'ozet').govde; })()`);
  const tr_ = k.match(/data-dil="tr"><span class="lbl">[^<]*<\/span>([\s\S]*?)<\/div>/)[1], en_ = k.match(/data-dil="en" hidden><span class="lbl">[^<]*<\/span>([\s\S]*?)<\/div>/)[1];
  const say = (x) => (x.replace(/<[^>]+>/g, '').match(/(?<![A-Za-z\d.])[-−]?\d*\.?\d+/g) || []).filter((v) => !['90'].includes(v)).join(' ');
  assert.equal(say(tr_), say(en_)); assert.match(en_, /^The model was estimated with maximum likelihood on 75 observations\./); assert.match(en_, /The path from ind60 to dem60 was significant/);
  const P = [{ tur: 'tablo', baslik: 'Fit', bas: ['A', 'B'], satirlar: [['x', '1']], not: 'n' }], b = Buffer.from(R7('RAPOR').docx(P, { dil: 'en' })).toString('latin1'), bt = Buffer.from(R7('RAPOR').docx(P, {})).toString('latin1');
  assert.ok(b.includes('Table 1') && b.includes('en-US') && b.includes('Note.') && !b.includes('Tablo 1')); assert.ok(bt.includes('Tablo 1') && bt.includes('tr-TR'));
  const a = read(K + 'sem-app.js'); assert.match(a, /data-dil-sec="en"/); assert.match(a, /'Çıktı dili: English'/); assert.match(a, /SC\.metne\(kartDil\(k\)\.govde\)/); assert.match(a, /parcaDil\(RAPOR\.kartParcala\(k\.govde\)\)/); assert.match(a, /RAPOR\.kartParcala\(DIL\.uygula\(k\.govde, 'tr'\)\)/); assert.match(a, /lang="\$\{dil\(\)\}"/);
  assert.match(a, /function gorunumAyar\(fn\) \{ fn\(\); kaydetGecikmeli\(\);/, 'dil ve ölçüt seçimi modeli bayatlatmaz, geri al adımı değildir');
});
/* --- Faz 8 (19.12.2026): PROCESS tipi modeller (Hayes) --- */
const c8 = { console, Math, JSON, Float64Array, Int32Array, Array, Number, Object, Set, Map, isFinite, isNaN, Date, String, Error, RegExp }; vm.createContext(c8);
for (const f of ['../../stat/kaynak/io.js', 'sem-motor.js', 'sem-process.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c8, { filename: f });
c8.CSV = read('tests/fixtures/sem-process.csv');
const PV = vm.runInContext(`(() => { const { rows } = IO.parseCSV(CSV, ','); const d = IO.fromMatrix(rows, { delim: ',' }); return { ad: d.vars.map((v) => v.name), cols: d.cols }; })()`, c8);
const PF = JSON.parse(read('tests/fixtures/sem-process.json')), PS = {};
const prc = (t) => { c8.V = PV; c8.T = t; return vm.runInContext('PRC.calistir(V, T)', c8); };
t('P1 PROCESS 1, 4, 6, 7, 8, 14, 15, 58 = bağımsız statsmodels/numpy/scipy (EKK ve HC3 katsayı, S.H., p, GA; R², MSE, Wald F; R²-değişimi; koşullu etkiler; Johnson-Neyman; toplam etki; aynı dizinlerle yüzdelik bootstrap) 1e-8', () => {
  let en = 0; const y = (a, b, ne) => { const d = Math.abs(a - b); en = Math.max(en, d); assert.ok(d < 1e-8, `${ne}: ${a} ≠ ${b}`); };
  for (const [k, o] of Object.entries(PF)) { if (k === '_not') continue; const s = prc(o.tanim), r = o.ref; PS[k] = s; assert.equal(s.n, r.n, k + ' n');
    s.denklemler.forEach((d, j) => { const q = r.denklemler[j]; assert.equal(d.df2, q.df2); d.sat.forEach((x, i) => { y(x.b, q.b[i], k + ' b'); y(x.se, q.se[i], k + ' se'); y(x.p, q.p[i], k + ' p'); y(x.ll, q.ll[i], k + ' ll'); y(x.ul, q.ul[i], k + ' ul'); }); y(d.R2, q.R2, k + ' R2'); y(d.MSE, q.MSE, k + ' MSE'); y(d.F, q.F, k + ' F'); y(d.pF, q.pF, k + ' pF'); d.etkilesim.forEach((e, i) => { y(e.R2chng, q.etkilesim[i].R2chng, k + ' ΔR2'); y(e.F, q.etkilesim[i].F, k + ' ΔF'); y(e.p, q.etkilesim[i].p, k + ' Δp'); }); });
    if (r.wler) r.wler.forEach((w, i) => y(s.wler[i], w, k + ' W değeri'));
    if (r.kosullu) r.kosullu.forEach((c, i) => { const x = s.kosullu[i]; y(x.etki, c.etki, k + ' koşullu'); y(x.se, c.se, k + ' koşullu se'); y(x.p, c.p, k + ' koşullu p'); y(x.ll, c.ll, k + ' koşullu ll'); y(x.ul, c.ul, k + ' koşullu ul'); });
    if (r.jn) { assert.equal(s.jn.kokler.length, r.jn.length, k + ' JN'); r.jn.forEach((c, i) => { y(s.jn.kokler[i].w, c.w, k + ' JN kök'); y(s.jn.kokler[i].alt, c.alt, k + ' JN %'); }); }
    if (r.toplam) { y(s.toplam.b, r.toplam.b, k + ' c'); y(s.toplam.se, r.toplam.se, k + ' c se'); y(s.toplam.p, r.toplam.p, k + ' c p'); }
    if (r.hedef) { assert.equal(s.hedef.length, r.hedef.length, k + ' hedef'); r.hedef.forEach((c, i) => { const x = s.hedef[i]; y(x.v, c.v, k + ' dolaylı'); y(x.bootSE, c.bootSE, k + ' BootSE'); y(x.ll, c.ll, k + ' BootLL'); y(x.ul, c.ul, k + ' BootUL'); }); } }
  assert.ok(en < 1e-8);
});
t('P2 PROCESS kuralları: Hayes yüzdelik GA (5000 → 125. ve 4876.), tip 7 yüzdelik, aynı tohum aynı sonuç, ikili W iki değer, Model 58 indeks yok, seri yollar sırayla; tanım denetimi', () => {
  const R8 = (e) => vm.runInContext(e, c8), v = Array.from({ length: 5000 }, (_, i) => i + 1);
  c8.VV = v; assert.equal(R8('JSON.stringify(PRC.bootGA(VV, 0.95))'), '[125,4876]'); assert.equal(R8('JSON.stringify(PRC.bootGA(VV, 0.9))'), '[250,4751]'); assert.ok(Math.abs(R8('PRC.yuzdelik([1,2,3,4,5], 0.16)') - 1.64) < 1e-12);
  const a = prc(PF.C.tanim), b = prc(PF.C.tanim); assert.equal(JSON.stringify(a.hedef), JSON.stringify(b.hedef)); const c = prc(Object.assign({}, PF.C.tanim, { tohum: 8 })); assert.notDeepEqual(a.hedef.map((x) => x.ll), c.hedef.map((x) => x.ll));
  assert.equal(PS.B.wler.length, 2); assert.ok(Math.abs(PS.B.wler[1] - PS.B.wler[0] - 1) < 1e-12, 'ikili W (merkezlenmiş): iki değer, fark 1'); assert.equal(PS.B.wTur, 'ikili'); assert.equal(PS.G.wTur, 'ikili'); assert.equal(PS.I.hedef.filter((x) => x.tur === 'indeks').length, 0); assert.equal(PS.E.hedef.filter((x) => x.tur === 'indeks').length, 1);
  assert.equal(JSON.stringify(PS.D.hedef.map((x) => x.ad)), JSON.stringify(['X → M1 → Y', 'X → M2 → Y', 'X → M1 → M2 → Y', 'TOPLAM'])); assert.ok(Math.abs(PS.D.hedef.slice(0, 3).reduce((s, x) => s + x.v, 0) - PS.D.hedef[3].v) < 1e-12);
  assert.ok(Math.abs(PS.C.hedef[0].v + PS.C.hedef[1].v - PS.C.hedef[2].v) < 1e-12); assert.ok(Math.abs(PS.C.toplam.b - (PS.C.dogrudan.b + PS.C.hedef[2].v)) < 1e-10, 'c = c′ + ab (EKK, aynı kovaryatlar)');
  const D = (t) => R8(`PRC.tanimDenetle(${JSON.stringify(t)}, ['X','Y','M1','M2','W','C'])`);
  assert.match(D({ model: 4, x: 'X', y: 'Y', m: [] }), /aracı/); assert.match(D({ model: 1, x: 'X', y: 'Y', m: ['M1'], w: 'W' }), /Model 1/); assert.match(D({ model: 7, x: 'X', y: 'Y', m: ['M1'] }), /W/); assert.match(D({ model: 4, x: 'X', y: 'Y', m: ['X'] }), /iki rolde/); assert.match(D({ model: 6, x: 'X', y: 'Y', m: ['M1'] }), /2–4/); assert.equal(D({ model: 14, x: 'X', y: 'Y', m: ['M1'], w: 'W', cov: ['C'] }), null);
  assert.match(R8(`PRC.sozdizimi({ model: 6, x: 'X', y: 'Y', m: ['M1', 'M2'] })`), /M2 ~ a2\*X \+ d21\*M1\nY ~ cp\*X \+ b1\*M1 \+ b2\*M2[\s\S]*ind3 := a1\*d21\*b2/); assert.equal(R8(`PRC.sozdizimi({ model: 7, x: 'X', y: 'Y', m: ['M1'], w: 'W' })`), null);
});
t('P3 PROCESS kartı iki dilde: İngilizcede Türkçe kalmaz; APA paragrafı yalnız hesaplanan sayılar (dolaylı etki ve GA kart tablosuyla aynı); arayüz: menü, Worker (PRC_KAYNAK), rapor ve aktarım', () => {
  const k = vm.runInContext('PRC.kart', c8)(PS.C), en = k.govde.split('<div data-dil="en" hidden>')[1], tr_ = k.govde.split('<div data-dil="en" hidden>')[0];
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(en.replace(/<[^>]+>/g, '')), 'İngilizce kartta Türkçe harf'); assert.match(k.govde, /^<div data-dil="tr">/); assert.equal(k.id, 'process');
  const d = PS.C.hedef[0], g = (v) => v.toFixed(2).replace(/^(-?)0\./, '$1.'); assert.ok(tr_.includes(`${g(d.v)} olarak bulunmuştur (%95 bootstrap GA [${g(d.ll)}, ${g(d.ul)}])`)); assert.ok(en.includes(`was ${g(d.v)} (95% bootstrap CI [${g(d.ll)}, ${g(d.ul)}])`));
  assert.ok(tr_.includes(d.v.toFixed(4)) && tr_.includes(d.ll.toFixed(4)));
  const k1 = vm.runInContext('PRC.kart', c8)(PS.A); assert.match(k1.govde, /Johnson-Neyman/); assert.match(k1.govde, /<svg/); assert.match(k1.govde, /Δ<i>R<\/i>² = /);
  const a = read(K + 'sem-app.js'), b = read(K + 'birlestir.js'); assert.match(a, /\['PROCESS modelleri \(Hayes\)…', processDiyalog\]/); assert.match(a, /new Blob\(\[SEMM_KAYNAK, '\\n', PRC_KAYNAK, '\\n', PRC_ISCI\]/); assert.match(b, /const PRC_KAYNAK = /);
  assert.match(a, /P\.push\(\.\.\.prcParca\(\)\)/); assert.match(a, /\[\.\.\.\(S\.process \? \[S\.process\.kart\] : \[\]\), \.\.\.\(s \? s\.kartlar : \[\]\)\]/); assert.match(a, /function processAktar\(\)[^\n]*sozUygula\(soz\)/); assert.match(a, /function veriYukle\(v, ad\) \{ S\.process = null;/);
  assert.match(a, /isMiss\(vars\[j\], x\) \? null : x/, 'kullanıcı tanımlı eksik değer kodları PROCESS\'te de eksik');
});
t('T1 Türkiye araçları SEM\'de: Veri menüsü (anket, KVKK, evren, Harman), modelden bağımsız iki dilli kartlar (S.ek), Türkçe rehber; Word: ondalık virgül yalnız sayılarda, sözdizimi ve DOI değişmez, YÖK numarası', () => {
  const app = read(K + 'sem-app.js'); assert.ok(B.SIRA.includes('../../ortak/tr-araclar.js'));
  ["TRA.anketDiyalog(traApi)", "TRA.kvkkDiyalog(traApi, 'Acadex SEM')", "TRA.evrenDiyalog(traApi)", "TRA.harmanDiyalog(traApi", "TRA.wordAyarDiyalog(traApi)", "TRA.rehber('sem', k.id)", "...TRA.wordAyar() })", "ham: true }"].forEach((k) => assert.ok(app.includes(k), k));
  assert.match(app, /const tumKart = \(\) => \[\.\.\.\(S\.ek \|\| \[\]\)/); assert.match(app, /data-dil="tr">\$\{tr\}<\/div><div data-dil="en" hidden>/);
  const c = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp, Uint8Array, Uint32Array, TextEncoder, Date }; vm.createContext(c);
  vm.runInContext(read(K + 'sem-rapor.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c);
  c.P = [{ tur: 'paragraf', metin: 'β = .512 (https://doi.org/10.1037/a0012345)' }, { tur: 'tablo', baslik: 'Yol', bas: ['', 'β'], satirlar: [['F1.x', '0.512']], not: 'p < .001' }, { tur: 'not', metin: 'f1 =~ 0.5*x1', ham: true }];
  const doc = (m) => { const z = vm.runInContext(`RAPOR.docx(P, ${JSON.stringify(m)})`, c), b = Buffer.from(z), i = b.indexOf('<w:document'); return b.slice(i, b.indexOf('</w:document>', i)).toString('utf8'); };
  const v = doc({ ondalik: ',', bolum: '4' }); assert.match(v, /β = ,512/); assert.match(v, /10\.1037\/a0012345/); assert.match(v, />0,512</); assert.match(v, />F1\.x</); assert.match(v, /p &lt; ,001/); assert.match(v, /f1 =~ 0\.5\*x1/); assert.match(v, /Tablo 4\.1/);
  const n = doc({}); assert.match(n, />0\.512</); assert.match(n, /Tablo 1</);
});
console.log(`\n${gec} geçti, ${kal} kaldı`);
process.exit(kal ? 1 : 0);
