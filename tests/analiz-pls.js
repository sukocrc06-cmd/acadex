/* ==========================================================================
   tests/analiz-pls.js — Acadex Analiz · Acadex PLS, Faz 1 (19.12.2026)
   NEDEN VAR: PLS-SEM sonuçları (yol katsayısı, yük, ağırlık, R²) doğrudan tezlere girer; motor tarayıcıda ve bizim kodumuz.
   Referans: seminr (SmartPLS ile karşılaştırmalı doğrulanmış R paketi) kendi test beklentileri, tests/fixtures/pls-seminr/.
   Python plspm 0.5.7 referans olarak KULLANILMAZ: sonucu girdi ölçeğiyle değişiyor (sabit nokta değil), 19.12.2026'da denendi.
   A) Yayın: analiz/pls/index.html kaynaktan üretilmiş hâliyle birebir; io.js Stat ile ortak; yönlendirme; birleştirici yayına girmez
   B) Motor: mobi modeli yol ve faktör şemalarında (ağırlık, yol, puan), çapraz yükler; kurumsal itibar modeli (Mod B, eksik veri, faktör şeması)
   C) Model IR: sözdizimi gidiş-dönüş, denetim kuralları, yerleşim, derleme
   D) Köprüler: Stat → PLS (anahtar 'pls'), PLS → SEM (anahtar 'stat')
   F) SmartPLS yakınlığı: tests/fixtures/pls-kapsam.json (ölçülür, her faz sonunda raporlanır)
   Çalıştır: node tests/analiz-pls.js
   Arayüz akışları (sürükle-bırak çoklu seçim, yol çizme, geri al, cihaz kaydı, puanı veriye ekleme, karanlık tema) Playwright ile koşuldu.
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
const K = 'analiz/pls/kaynak/', FX = 'tests/fixtures/pls-seminr/';

/* --- A: yayın --- */
const B = require(path.join(kok, K, 'birlestir.js'));
t('A1 analiz/pls/index.html kaynaktan üretilmiş hâliyle birebir (değiştiysen: node analiz/pls/kaynak/birlestir.js)', () => {
  assert.ok(read('analiz/pls/index.html') === B.uret().replace(/\r\n/g, '\n'), 'analiz/pls/index.html kaynaktan farklı');
});
t('A2 sıra: ortak io.js önce, motor modelden önce, uygulama en son; klasördeki her .js listede; motor Worker için dize olarak da gömülü', () => {
  const S = B.SIRA; assert.equal(S[0], '../../stat/kaynak/io.js'); assert.equal(S[S.length - 1], 'pls-app.js');
  assert.ok(S.indexOf('pls-motor.js') < S.indexOf('pls-model.js') && S.indexOf('pls-model.js') < S.indexOf('pls-tuval.js'));
  const js = fs.readdirSync(path.join(kok, K)).filter((f) => f.endsWith('.js') && f !== 'birlestir.js').sort();
  assert.deepEqual(S.filter((f) => !f.startsWith('..')).sort(), js);
  assert.match(read('analiz/pls/index.html'), /const PLSM_KAYNAK = "/);
});
t('A3 yayın: /analiz/pls sonuna / eklenir, /analiz/(.*) önbelleksiz; birleştirici yayına girmez; marka ve gizlilik metni', () => {
  const v = JSON.parse(read('vercel.json')); assert.ok(v.redirects.some((r) => r.source === '/analiz/pls' && r.destination === '/analiz/pls/'));
  assert.ok(v.headers.some((h) => h.source === '/analiz/(.*)'));
  assert.match(read('.vercelignore'), /\/analiz\/pls\/kaynak\/birlestir\.js/);
  const C = require(path.join(kok, 'tools/cloudflare-paketle.js')); assert.equal(C.neden('analiz/pls/index.html', () => ''), null); assert.equal(C.neden('analiz/pls/kaynak/birlestir.js', () => read(K + 'birlestir.js')), 'node-betigi');
  const s = read(K + 'sayfa.html'); assert.match(s, /<title>Acadex PLS · PLS-SEM<\/title>/); assert.match(s, /Veriniz cihazınızdan çıkmaz/);
  assert.match(read(K + 'pls-app.js'), /SmartPLS GmbH'nin tescilli markasıdır; Acadex PLS bağımsız bir üründür/);
});
t('A4 örnek veriler benzetim olarak etiketli; seminr/kitap verisi uygulamaya gömülmez (yalnız testte)', () => {
  const o = read(K + 'ornek-veri.js'); assert.match(o, /BENZETİM verisidir/); assert.doesNotMatch(o, /IMAG1|qual_1|cusl_1/);
  for (const k of ['tam', 'hizmet']) assert.match(o, new RegExp(`"${k}": \\{"baslik"`));
});

/* --- B: motor (seminr test beklentileri) --- */
const PLSM = require(path.join(kok, K, 'pls-motor.js'));
const csv = (f) => { const t_ = read(FX + f).trim().split('\n').map((l) => l.split(',').map((x) => x.replace(/"/g, ''))); return { h: t_[0], r: t_.slice(1) }; };
const mobiD = csv('mobi.csv'), mobi = { ad: mobiD.h, cols: mobiD.h.map((_, j) => mobiD.r.map((r) => +r[j])) };
const mobiM = { yapilar: [{ ad: 'Image', mod: 'A', gostergeler: ['IMAG1', 'IMAG2', 'IMAG3', 'IMAG4', 'IMAG5'] }, { ad: 'Expectation', mod: 'A', gostergeler: ['CUEX1', 'CUEX2', 'CUEX3'] }, { ad: 'Value', mod: 'A', gostergeler: ['PERV1', 'PERV2'] }, { ad: 'Satisfaction', mod: 'A', gostergeler: ['CUSA1', 'CUSA2', 'CUSA3'] }], yollar: [['Image', 'Satisfaction'], ['Expectation', 'Satisfaction'], ['Value', 'Satisfaction']] };
function karsilastir(r, on, puanDosya) { const C = csv(on + 'coefficients.csv'), W = csv(on + 'weights.csv'), S = csv(puanDosya); let mw = 0, mp = 0, ms = 0;
  W.r.forEach((row) => row.slice(1).forEach((v) => { if (+v !== 0) { const x = r.satir.find((q) => q.gosterge === row[0]); mw = Math.max(mw, Math.abs(x.agirlik - +v)); } }));
  r.yollar.forEach((y) => { const row = C.r.find((q) => q[0] === y.k); mp = Math.max(mp, Math.abs(y.b - +row[C.h.indexOf(y.h)])); });
  S.r.forEach((row, i) => row.slice(1).forEach((v, k) => { const j = r.yapilar.indexOf(S.h[k + 1]); if (j >= 0) ms = Math.max(ms, Math.abs(r.puan[j][i] - +v)); }));
  return { mw, mp, ms }; }
t('B1 mobi, yol şeması (seminr test-inner_weighting): ağırlık, yol ve yapı puanları 1e-8 içinde aynı', () => {
  const r = PLSM.kestir(mobiM, mobi, { sema: 'path', durdur: 1e-12 }), d = karsilastir(r, 'inner_weights_', 'inner_weights_constructscores.csv');
  assert.ok(r.yakinsadi); assert.ok(d.mw < 1e-8 && d.mp < 1e-8 && d.ms < 1e-7, JSON.stringify(d));
});
t('B2 mobi, faktör şeması (seminr factorial_*): ağırlık, yol ve puanlar 1e-8 içinde aynı', () => {
  const r = PLSM.kestir(mobiM, mobi, { sema: 'factor', durdur: 1e-12 }), d = karsilastir(r, 'factorial_', 'factorial_scores.csv');
  assert.ok(d.mw < 1e-8 && d.mp < 1e-8 && d.ms < 1e-7, JSON.stringify(d));
});
t('B3 mobi çapraz yükleri (seminr test-summary cross_loadings, varsayılan ölçüt) 1e-5 içinde aynı', () => {
  const r = PLSM.kestir(mobiM, mobi, { sema: 'path' }), C = csv('cross_loadings.csv'); let m = 0;
  C.r.forEach((row) => { const i = r.gostergeler.indexOf(row[0]); row.slice(1).forEach((v, k) => { const j = r.yapilar.indexOf(C.h[k + 1]); m = Math.max(m, Math.abs(r.capraz[i][j] - +v)); }); });
  assert.ok(m < 1e-5, m);
});
const it_ = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
const crD = csv('corp_rep_data.csv'), cr = { ad: crD.h, cols: crD.h.map((_, j) => crD.r.map((r) => (r[j] === '' || +r[j] === -99 ? null : +r[j]))) };
const crM = { yapilar: [{ ad: 'QUAL', mod: 'B', gostergeler: it_('qual_', 8) }, { ad: 'PERF', mod: 'B', gostergeler: it_('perf_', 5) }, { ad: 'CSOR', mod: 'B', gostergeler: it_('csor_', 5) }, { ad: 'ATTR', mod: 'B', gostergeler: it_('attr_', 3) }, { ad: 'COMP', mod: 'A', gostergeler: it_('comp_', 3) }, { ad: 'LIKE', mod: 'A', gostergeler: it_('like_', 3) }, { ad: 'CUSA', mod: 'A', gostergeler: ['cusa'] }, { ad: 'CUSL', mod: 'A', gostergeler: it_('cusl_', 3) }], yollar: [] };
for (const a of ['QUAL', 'PERF', 'CSOR', 'ATTR']) for (const b of ['COMP', 'LIKE']) crM.yollar.push([a, b]); for (const a of ['COMP', 'LIKE']) for (const b of ['CUSA', 'CUSL']) crM.yollar.push([a, b]); crM.yollar.push(['CUSA', 'CUSL']);
t('B4 kurumsal itibar (seminr test-bootstrap): Mod B + tek göstergeli yapı + eksik veri (-99, ortalama) + faktör şeması + stopCriterion 1 → 13 yol birebir (1e-9)', () => {
  const r = PLSM.kestir(crM, cr, { sema: 'factor', durdur: 1e-1 }), C = csv('missing_cases_paths.csv'); let m = 0, n = 0;
  C.r.forEach((row) => { const [k, h] = row[0].split('->').map((x) => x.trim()); const y = r.yollar.find((q) => q.k === k && q.h === h); assert.ok(y, row[0]); m = Math.max(m, Math.abs(y.b - +row[1])); n++; });
  assert.equal(n, 13); assert.ok(m < 1e-9, m); assert.ok(r.eksikSay.reduce((a, b) => a + b, 0) > 0); assert.equal(r.eksikYontem, 'ortalama'); assert.equal(r.N, 344);
});
t('B5 iç özdeşlikler: yükler = cor(gösterge, puan); puanlar birim varyanslı; R² = Σβ·r; VIF = 1/(1−R²) tek yordayıcıda 1', () => {
  const r = PLSM.kestir(mobiM, mobi, {}); const j = r.yapilar.indexOf('Satisfaction');
  const v = r.puan[j].reduce((s, x) => s + x * x, 0) / (r.N - 1); assert.ok(Math.abs(v - 1) < 1e-10);
  const r2 = r.yollar.filter((y) => y.h === 'Satisfaction').reduce((s, y) => s + y.b * r.Ry[r.yapilar.indexOf(y.k)][j], 0); assert.ok(Math.abs(r2 - r.r2[j]) < 1e-10);
  const x = r.satir.find((q) => q.gosterge === 'CUSA1'); assert.ok(Math.abs(x.yuk - r.capraz[r.gostergeler.indexOf('CUSA1')][j]) < 1e-12);
  assert.ok(r.r2d[j] < r.r2[j]); assert.equal(r.r2[r.yapilar.indexOf('Image')], null);
});
t('B6 liste boyu silme; sıfır varyans ve eksik gösterge anlaşılır hata verir; yakınsamama raporlanır', () => {
  const r = PLSM.kestir(crM, cr, { sema: 'path', eksik: 'liste' }); assert.ok(r.N < 344 && r.satirIx.length === r.N);
  const sabit = { ad: ['a', 'b', 'c'], cols: [[1, 2, 3, 4], [1, 1, 1, 1], [2, 1, 4, 3]] };
  assert.throws(() => PLSM.kestir({ yapilar: [{ ad: 'X', mod: 'A', gostergeler: ['a', 'b'] }, { ad: 'Y', mod: 'A', gostergeler: ['c'] }], yollar: [['X', 'Y']] }, sabit, {}), /Varyansı sıfır/);
  assert.throws(() => PLSM.kestir({ yapilar: [{ ad: 'X', mod: 'A', gostergeler: ['q'] }], yollar: [] }, sabit, {}), /Veride olmayan gösterge: q/);
  const z = PLSM.kestir(crM, cr, { sema: 'path', maxIter: 1, durdur: 1e-12 }); assert.equal(z.yakinsadi, false);
});

/* --- C: model IR (tarayıcısız) --- */
const c = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp }; vm.createContext(c);
vm.runInContext(read(K + 'pls-model.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c, { filename: 'pls-model.js' });
const R = (e) => vm.runInContext(e, c);
t('C1 sözdizimi gidiş-dönüş: =~ yansıtıcı, <~ biçimlendirici, ~ yollar; Türkçe adlar', () => {
  const s = 'SE <~ SE1 + SE2\nKullanım =~ KK1 + KK2 + KK3\nNI =~ NI1\n\nKullanım ~ SE\nNI ~ SE + Kullanım';
  const g = R(`PM.sozdizimi(PM.sozdizimiOku(${JSON.stringify(s)}, null))`); assert.equal(g, s);
  const m = R(`PM.derle(PM.sozdizimiOku(${JSON.stringify(s)}, null))`); assert.equal(m.yapilar[0].mod, 'B'); assert.deepEqual(JSON.parse(JSON.stringify(m.yollar)), [['SE', 'Kullanım'], ['SE', 'NI'], ['Kullanım', 'NI']]);
});
t('C2 sözdizimi hataları: tanımsız yapı, veride olmayan gösterge, anlaşılmayan satır, çift tanım, döngüsel karşılıklı yol', () => {
  assert.throws(() => R(`PM.sozdizimiOku('Y ~ X', null)`), /tanımlı değil/);
  assert.throws(() => R(`PM.sozdizimiOku('X =~ a + q', ['a'])`), /"q" veride yok/);
  assert.throws(() => R(`PM.sozdizimiOku('X := a', null)`), /anlaşılmadı/);
  assert.throws(() => R(`PM.sozdizimiOku('X =~ a\\nX <~ b', null)`), /hem =~ hem <~/);
  assert.throws(() => R(`PM.sozdizimiOku('X =~ a\\nY =~ b\\nY ~ X\\nX ~ Y', null)`), /Ters yönde yol/);
});
t('C3 denetim: göstergesiz yapı, sayısal olmayan/eksik gösterge, ortak gösterge, döngü, bağsız yapı', () => {
  const veri = JSON.stringify({ vars: [{ name: 'a', type: 'numeric' }, { name: 'b', type: 'numeric' }, { name: 's', type: 'string' }] });
  const d = R(`(() => { const ir = PM.sozdizimiOku('X =~ a + b\\nY =~ a + s + q\\nZ =~ b', null); PM.yapiEkle(ir, 'Bos', 0, 0); const y = (a) => PM.adla(ir, a).id; ir.yollar.push({ id: 'p1', k: y('X'), h: y('Y') }, { id: 'p2', k: y('Y'), h: y('Z') }, { id: 'p3', k: y('Z'), h: y('X') }); return PM.denetle(ir, ${veri}); })()`);
  const m = d.map((x) => x.duzey + ':' + x.metin).join('\n');
  assert.match(m, /hata:Bos: göstergesi yok/); assert.match(m, /hata:Y: "s" sayısal değil/); assert.match(m, /hata:Y: "q" göstergesi açık veride yok/); assert.match(m, /uyari:"a" birden çok yapıda/); assert.match(m, /hata:Döngü var/); assert.match(m, /uyari:Bos: yapısal modele bağlı değil/);
});
t('C4 yerleşim: katmanlar soldan sağa; katman atlayan yol varsa tek yapılı katmanlar zikzak (yol aradaki yapının üstünden geçmez)', () => {
  const p = R(`(() => { const ir = PM.sozdizimiOku('A =~ a\\nB =~ b\\nC =~ c\\nB ~ A\\nC ~ A + B', null); return ir.yapilar.map((y) => [y.ad, y.x, y.y]); })()`);
  const [a, b, cc] = p; assert.ok(a[1] < b[1] && b[1] < cc[1]); assert.equal(a[2], cc[2]); assert.notEqual(a[2], b[2]);
  assert.equal(R(`(() => { const ir = PM.sozdizimiOku('A =~ a\\nB =~ b\\nB ~ A', null); return PM.yonu(ir, ir.yapilar[0]) + PM.yonu(ir, ir.yapilar[1]); })()`), 'solsag');
});
t('C5 örnek modeller sözdiziminden kurulur ve veride bütün göstergeler var (hata yok)', () => {
  vm.runInContext(read(K + 'ornek-veri.js'), c); vm.runInContext(read('analiz/stat/kaynak/io.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c);
  for (const k of ['tam', 'hizmet']) { const d = R(`(() => { const { rows } = IO.parseCSV(ORNEK.${k}.csv, ','), v = IO.fromMatrix(rows, { delim: ',' }); const ir = PM.sozdizimiOku(ORNEK.${k}.model, v.vars.map((x) => x.name)); return PM.denetle(ir, v).filter((x) => x.duzey === 'hata').length; })()`); assert.equal(d, 0, k); }
});

/* --- D: köprüler --- */
t('D1 Stat Veri menüsünde "Acadex PLS\'e gönder" (anahtar "pls"); PLS ?veri=stat ile okur ve siler; PLS → SEM aynı "stat" anahtarıyla', () => {
  const s = read('analiz/stat/kaynak/app.js'), a = read(K + 'pls-app.js');
  assert.match(s, /\['Acadex PLS\\'e gönder \(PLS-SEM\)', \(\) => needDS\(\) && plseGonder\(\)\]/); assert.match(s, /put\(\{[^]*?\}, 'pls'\)/); assert.match(s, /'\.\.\/pls\/\?veri=stat'/);
  assert.match(a, /idbAl\('acadex-analiz', 'aktar', 'pls'\)/); assert.match(a, /idbSil\('acadex-analiz', 'aktar', 'pls'\)/);
  assert.match(a, /idbYaz\('acadex-analiz', 'aktar', 'stat',[^]*?'\.\.\/sem\/\?veri=stat'/);
  assert.match(read('analiz/stat/index.html'), /function plseGonder\(\)/);
});
t('D2 veri yalnız kullanıcı tıklamasıyla değişir: puanlar yeni değişken olarak eklenir (adı PLS_, etiketli), var olan sütuna yazılmaz', () => {
  const a = read(K + 'pls-app.js'), f = a.match(/function puanEkle\(\) \{[^\n]*\n[^\n]*\n[^\n]*/)[0];
  assert.match(f, /'PLS_' \+ a/); assert.match(f, /v\.vars\.push/); assert.match(f, /yapı puanı \(PLS/); assert.match(read(K + 'pls-cikti.js'), /data-puan-ekle/);
});

/* --- F: SmartPLS yakınlığı --- */
t('F1 SmartPLS yakınlık ölçüsü: her "var" maddesinin kod kanıtı bulunur, eksikler bir faza bağlı', () => {
  const k = JSON.parse(read('tests/fixtures/pls-kapsam.json')); let tw = 0, kw = 0, n = 0, tam = 0;
  for (const o of k.ozellik) { assert.ok([1, 2, 3].includes(o.agirlik) && o.durum >= 0 && o.durum <= 1, o.ad);
    if (o.durum > 0) { assert.ok(o.kanit, 'kanıt yok: ' + o.ad); assert.match(read(o.kanit.dosya), new RegExp(o.kanit.desen), 'kanıt bulunamadı: ' + o.ad); if (o.durum === 1) assert.ok(o.faz <= k.guncel_faz, o.ad); }
    else assert.ok(o.faz > k.guncel_faz || o.faz === 0, 'faz geçti ama yok: ' + o.ad);
    tw += o.agirlik; kw += o.agirlik * o.durum; n++; tam += o.durum; }
  const yuzde = (100 * kw) / tw, sayi = (100 * tam) / n; console.log(`    SmartPLS yakınlığı (Faz ${k.guncel_faz}): kullanım ağırlıklı %${yuzde.toFixed(1)}, özellik sayısı %${sayi.toFixed(1)} (${n} madde)`);
  assert.ok(yuzde >= 30);
});

console.log(`\n${gec} geçti, ${kal} kaldı`); if (kal) process.exit(1);
