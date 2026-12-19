/* ==========================================================================
   tests/analiz-pls.js — Acadex Analiz · Acadex PLS, Faz 1–2 (19.12.2026)
   NEDEN VAR: PLS-SEM sonuçları (yol katsayısı, yük, ağırlık, R²) doğrudan tezlere girer; motor tarayıcıda ve bizim kodumuz.
   Referans: seminr (SmartPLS ile karşılaştırmalı doğrulanmış R paketi) kendi test beklentileri, tests/fixtures/pls-seminr/.
   Python plspm 0.5.7 referans olarak KULLANILMAZ: sonucu girdi ölçeğiyle değişiyor (sabit nokta değil), 19.12.2026'da denendi.
   A) Yayın: analiz/pls/index.html kaynaktan üretilmiş hâliyle birebir; io.js Stat ile ortak; yönlendirme; birleştirici yayına girmez
   B) Motor: mobi modeli yol ve faktör şemalarında (ağırlık, yol, puan), çapraz yükler; kurumsal itibar modeli (Mod B, eksik veri, faktör şeması)
   C) Model IR: sözdizimi gidiş-dönüş, denetim kuralları, yerleşim, derleme
   D) Köprüler: Stat → PLS (anahtar 'pls'), PLS → SEM (anahtar 'stat')
   E) Faz 2: güvenirlik, HTMT, f², tanımlayıcılar (seminr); SmartPLS 4 yayımlanmış çıktısı (Primer 3. baskı); bootstrap, BCa, etkiler, uyum, Q²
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
t('A5 tanıtım sayfası (analiz/index.html) PLS\'i açık gösterir: kartta "Aç →" pls/ bağlantısı, "yakında" yalnız Power\'da kalır', () => {
  const h = read('analiz/index.html'); assert.match(h, /<h4>Acadex PLS<\/h4>[^\n]*<a href="pls\/" class="btn btn-primary">Aç →<\/a>/); assert.match(h, /04 · Acadex PLS · beta/);
  assert.match(h, /SmartPLS kullanıcılarına tanıdık · şimdi açık/); assert.doesNotMatch(h, /Acadex PLS[^\n]*Yakında/); assert.match(h, /05 · Acadex Power · yakında/);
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

/* --- E: Faz 2 — ölçüm kalitesi, etkiler, bootstrap, uyum, Q² --- */
const crMod = (sema, durdur) => PLSM.kestir(crM, cr, { sema, durdur });
t('E1 güvenirlik (seminr reliability.csv, mobi): Cronbach α, rho_C, AVE, rho_A 1e-6 içinde aynı', () => {
  const r = PLSM.kestir(mobiM, mobi, { sema: 'path' }), C = csv('reliability.csv'); let m = 0;
  C.r.forEach((row) => { const n = r.nit[r.yapilar.indexOf(row[0])]; [n.alfa, n.rhoC, n.ave, n.rhoA].forEach((v, k) => (m = Math.max(m, Math.abs(v - +row[k + 1])))); }); assert.ok(m < 1e-6, m);
});
t('E2 HTMT (seminr htmt.csv, mobi) 1e-6 içinde aynı; HTMT2 ≤ HTMT değil ama aynı mertebede; Fornell-Larcker köşegeni √AVE', () => {
  const r = PLSM.kestir(mobiM, mobi, { sema: 'path' }), C = csv('htmt.csv'); let m = 0;
  C.r.forEach((row) => row.slice(1).forEach((v, k) => { if (v !== 'NA') { const i = r.yapilar.indexOf(row[0]), j = r.yapilar.indexOf(C.h[k + 1]); m = Math.max(m, Math.abs(r.htmt[i][j] - +v)); } })); assert.ok(m < 1e-6, m);
  r.yapilar.forEach((_, i) => { assert.ok(Math.abs(r.fl[i][i] - Math.sqrt(r.nit[i].ave)) < 1e-12); for (let j = 0; j < i; j++) assert.ok(Math.abs(r.htmt2[i][j] - r.htmt[i][j]) < 0.1); });
});
t('E3 R², düzeltilmiş R² ve f² (seminr rsquared1 / fsquared1: Image → Satisfaction, yol yeniden kestirilerek) aynı', () => {
  const r = PLSM.kestir(mobiM, mobi, {}), j = r.yapilar.indexOf('Satisfaction'), R2 = csv('rsquared1.csv'), F2 = csv('fsquared1.csv');
  assert.ok(Math.abs(r.r2[j] - +R2.r[0][1]) < 1e-9 && Math.abs(r.r2d[j] - +R2.r[1][1]) < 1e-9); assert.ok(Math.abs(r.fkare.find((f) => f.k === 'Image').f2 - +F2.r[0][1]) < 1e-8);
});
t('E4 gösterge tanımlayıcıları (seminr item_stats.csv): N, eksik, ortalama, medyan, en küçük/büyük, S.S., basıklık (fazla = seminr − 3), çarpıklık', () => {
  const r = PLSM.kestir(mobiM, mobi, {}), C = csv('item_stats.csv'); let m = 0;
  C.r.forEach((row) => { const d = r.tanim.find((x) => x.ad === row[0]); [d.eksik, d.ort, d.medyan, d.min, d.max, d.ss, d.basik + 3, d.carpik].forEach((v, k) => (m = Math.max(m, Math.abs(v - +row[k + 2])))); }); assert.ok(m < 1e-9, m);
});
/* SmartPLS 4'ün yayımlanmış çıktısı: Hair, Hult, Ringle ve Sarstedt (2022) A Primer on PLS-SEM, 3. baskı, Bölüm 6 vaka çalışması
   (smartpls.com/primer-book-case-studies/primer_3e_chap6_case_new.pdf): genişletilmiş kurumsal itibar modeli, yol şeması, varsayılan ayarlar. */
const SP = { r2: { COMP: 0.631, CUSL: 0.562, LIKE: 0.558, CUSA: 0.292 }, f2: { 'LIKE>CUSA': 0.159, 'LIKE>CUSL': 0.138, 'COMP>CUSA': 0.018, 'COMP>CUSL': 0.0 },
  yol: { 'ATTR>COMP': [0.086, 1.579, -0.016, 0.195], 'ATTR>LIKE': [0.167, 2.666, 0.044, 0.292], 'COMP>CUSA': [0.146, 2.173, 0.012, 0.279], 'COMP>CUSL': [0.006, 0.103, -0.1, 0.114], 'CSOR>COMP': [0.059, 1.086, -0.048, 0.164], 'CSOR>LIKE': [0.178, 3.2, 0.067, 0.284], 'CUSA>CUSL': [0.505, 11.96, 0.42, 0.584], 'LIKE>CUSA': [0.436, 7.381, 0.316, 0.545], 'LIKE>CUSL': [0.344, 6.207, 0.236, 0.451], 'PERF>COMP': [0.295, 4.457, 0.162, 0.418], 'PERF>LIKE': [0.117, 1.684, -0.022, 0.252], 'QUAL>COMP': [0.43, 6.4, 0.299, 0.558], 'QUAL>LIKE': [0.38, 5.834, 0.246, 0.5] },
  dolayli: { 'ATTR>CUSA': 0.086, 'ATTR>CUSL': 0.101, 'COMP>CUSL': 0.074, 'CSOR>CUSA': 0.086, 'CSOR>CUSL': 0.105, 'LIKE>CUSL': 0.22, 'PERF>CUSA': 0.094, 'PERF>CUSL': 0.089, 'QUAL>CUSA': 0.228, 'QUAL>CUSL': 0.248 } };
const crTam = crMod('path');
t('E5 SmartPLS 4 yayımlanmış çıktısı (Primer 3. baskı, Bölüm 6): R², 13 yol, f², qual_6 ağırlığı ve 10 dolaylı etki üç basamakta aynı', () => {
  const r = crTam, ad = r.yapilar, ix = (a) => ad.indexOf(a);
  for (const [a, v] of Object.entries(SP.r2)) assert.ok(Math.abs(r.r2[ix(a)] - v) <= 0.0006, a);
  for (const [k, v] of Object.entries(SP.yol)) { const [a, b] = k.split('>'); assert.ok(Math.abs(r.yol[ix(a)][ix(b)] - v[0]) <= 0.0006, k); }
  for (const [k, v] of Object.entries(SP.f2)) { const [a, b] = k.split('>'); assert.ok(Math.abs(r.fkare.find((f) => f.k === a && f.h === b).f2 - v) <= 0.0006, k); }
  assert.ok(Math.abs(r.satir.find((q) => q.gosterge === 'qual_6').agirlik - 0.398) <= 0.0006);
  for (const [k, v] of Object.entries(SP.dolayli)) { const [a, b] = k.split('>'); assert.ok(Math.abs(r.etki.dolayli[ix(a)][ix(b)] - v) <= 0.001, k + ' ' + r.etki.dolayli[ix(a)][ix(b)]); }
});
const crH = PLSM.hazirla(crM, cr, {}), crK = PLSM.anahtar(crTam), crTamV = crK.map((k) => PLSM.deger(crTam, k));
const crBoot = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, crK, 7, 0, 1000), crOz = PLSM.bootOzet(crK, crTamV, crBoot, 1000, {});
t('E6 bootstrap SmartPLS 4 ile (B = 1000, yüzdelik): 13 yolda t değeri %10, güven aralığı uçları .035 içinde, .05 düzeyinde anlamlılık kararları aynı', () => {
  for (const o of crOz.filter((x) => x.tur === 'yol')) { const R = SP.yol[o.k + '>' + o.h]; assert.ok(Math.abs(o.t - R[1]) / R[1] < 0.1 || Math.abs(o.t - R[1]) < 0.06, o.k + o.h + ' t ' + o.t);
    assert.ok(Math.abs(o.alt - R[2]) < 0.035 && Math.abs(o.ust - R[3]) < 0.035, o.k + o.h + ' GA'); assert.equal(o.p < 0.05, R[2] > 0 || R[3] < 0, o.k + o.h + ' karar'); }
});
t('E7 bootstrap seminr ile (kurumsal itibar, faktör şeması, eksik veri, stopCriterion 1; seminr B = 200): ortalama .03, S.S. oranı [.8, 1.25] içinde', () => {
  const r = crMod('factor', 1e-1), K = PLSM.anahtar(r).filter((k) => k.tur === 'yol'), M = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'factor', durdur: 1e-1 }, K, 3, 0, 600), O = PLSM.bootOzet(K, K.map((k) => PLSM.deger(r, k)), M, 600, {}), C = csv('missing_cases_paths.csv');
  C.r.forEach((row) => { const [k, h] = row[0].split('->').map((x) => x.trim()), o = O.find((x) => x.k === k && x.h === h); assert.ok(Math.abs(o.ort - +row[2]) < 0.03, row[0]); const q = o.ss / +row[3]; assert.ok(q > 0.8 && q < 1.25, row[0] + ' ' + q); });
});
t('E8 bootstrap yeniden üretilebilir: aynı tohum aynı sonuç; iş parçalara bölünse de (Worker sayısı) birebir aynı; farklı tohum farklı', () => {
  const K = crK.slice(0, 20), a = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 5, 0, 40), b1 = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 5, 0, 17), b2 = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 5, 17, 40);
  assert.deepEqual([...a], [...b1, ...b2]); const c = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 6, 0, 40); assert.notDeepEqual([...a], [...c]);
});
t('E9 BCa: z0 ve ivme jackknife ile; simetrik/yansız durumda yüzdelik aralığa yakın; tek yönlü test iki yönlünün yarısı p verir', () => {
  const K = crK.filter((k) => k.tur === 'yol').slice(0, 3), M = PLSM.bootParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 9, 0, 400), J = PLSM.jackParca(crM, crH.X, crH.gAd, { sema: 'path' }, K, 0, crH.N);
  const tam = K.map((k) => PLSM.deger(crTam, k)), O = PLSM.bootOzet(K, tam, M, 400, { jack: J }), O1 = PLSM.bootOzet(K, tam, M, 400, { yon: 'tek' });
  O.forEach((o, i) => { assert.ok(o.bca && Math.abs(o.bca.a) < 0.2 && Math.abs(o.bca.alt - o.alt) < 0.05, o.k); assert.ok(Math.abs(O1[i].p - o.p / 2) < 1e-12); });
  assert.ok(Math.abs(PLSM.qnorm(0.975) - 1.959963985) < 1e-8 && Math.abs(PLSM.pnorm(1.959963985) - 0.975) < 2e-7 && Math.abs(PLSM.tCdf(2.0, 10) - 0.963305) < 1e-5);
});
t('E10 etkiler: toplam = doğrudan + dolaylı; belirli dolaylı yollar çarpım ve toplamları toplam dolaylıya eşit', () => {
  const r = crTam, J = r.yapilar.length; for (let i = 0; i < J; i++) for (let j = 0; j < J; j++) { const oz = r.etki.ozel.filter((o) => o.yol[0] === i && o.yol[o.yol.length - 1] === j).reduce((s, o) => s + o.deger, 0); assert.ok(Math.abs(oz - r.etki.dolayli[i][j]) < 1e-12); }
  assert.equal(r.etki.ozel.length, 26); /* 4 sürücü × (COMP|LIKE) × (→ CUSA, → CUSL, → CUSA → CUSL) = 24, + COMP/LIKE → CUSA → CUSL */
});
t('E11 model uyumu: yapısal modeli doymuş modelde ikisi aynı; kısıtlı modelde kestirilen SRMR ≥ doymuş; değerler sonlu ve NFI (0,1)', () => {
  const m = PLSM.kestir(mobiM, mobi, {}).uyum; assert.ok(Math.abs(m.doymus.srmr - m.tahmin.srmr) < 1e-12);
  const u = crTam.uyum; assert.ok(u.tahmin.srmr >= u.doymus.srmr && u.doymus.srmr > 0 && u.doymus.srmr < 0.2); for (const x of [u.doymus, u.tahmin]) assert.ok(isFinite(x.duls) && isFinite(x.dg) && x.chi2 > 0 && x.nfi > 0 && x.nfi < 1);
});
t('E12 blindfolding Q²: yalnız içsel yapılar; 0 < Q² < R² + .05; aynı D aynı sonuç; D değişince değişir', () => {
  const a = PLSM.blindfold(crM, cr, {}, 7), b = PLSM.blindfold(crM, cr, {}, 7), c = PLSM.blindfold(crM, cr, {}, 9); assert.deepEqual(a.map((x) => x.yapi), ['COMP', 'LIKE', 'CUSA', 'CUSL']); assert.deepEqual(a, b);
  a.forEach((x) => { const r2 = crTam.r2[crTam.yapilar.indexOf(x.yapi)]; assert.ok(x.q2 > 0 && x.q2 < r2 + 0.05, x.yapi + ' ' + x.q2); }); assert.notDeepEqual(a.map((x) => x.q2), c.map((x) => x.q2));
});
t('E13 arayüz: Bootstrap ve Blindfolding menüde (Ctrl+B), Worker motoru PLSM_KAYNAK ile kurar, iptal edilebilir; aracılık türü Zhao ve ark. (2010) sınıflaması', () => {
  const a = read(K + 'pls-app.js'), c = read(K + 'pls-cikti.js');
  assert.match(a, /\['Bootstrap…', bootDiyalog, 'Ctrl\+B'\]/); assert.match(a, /\['Blindfolding \(Q²\)…', q2Diyalog\]/); assert.match(a, /new Blob\(\[PLSM_KAYNAK \+/); assert.match(a, /w\.terminate\(\)/);
  for (const x of ['tamamlayıcı (kısmi) aracılık', 'rekabetçi (kısmi) aracılık', 'yalnız dolaylı (tam) aracılık', 'yalnız doğrudan: aracılık yok']) assert.ok(c.includes(x), x);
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
  assert.ok(yuzde >= 58);
});

console.log(`\n${gec} geçti, ${kal} kaldı`); if (kal) process.exit(1);
