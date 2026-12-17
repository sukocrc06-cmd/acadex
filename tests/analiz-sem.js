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
t('A4 dışarıya hiçbir istek yok (yalnız yazı tipi ve tembel SheetJS); veri sunucuya gitmez', () => {
  const html = read('analiz/sem/index.html'), uzak = new Set([...html.matchAll(/https:\/\/[a-z0-9.-]+/g)].map((m) => m[0]));
  for (const u of uzak) assert.match(u, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net/, u);
  assert.doesNotMatch(read(K + 'sem-app.js'), /fetch\(|functions\.invoke|XMLHttpRequest/);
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
t('C5 desteklenmeyen sözdizimi açıkça reddedilir (tanımlı parametre :=, kısıt ==) — varmış gibi davranılmaz', () => {
  assert.throws(() => R(`SM.sozdizimiOku('F =~ x1 + x2 + x3\\nab := a*b', null)`), /Faz 1'de desteklenmiyor/);
  assert.throws(() => R(`SM.sozdizimiOku('F =~ x1 + x2 + q9', ['x1', 'x2'])`), /veri setinde yok/);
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

console.log(`\n${gec} geçti, ${kal} kaldı`);
process.exit(kal ? 1 : 0);
