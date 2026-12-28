/* ==========================================================================
   tests/analiz-pls.js — Acadex Analiz · Acadex PLS, Faz 1–6 (20.12.2026)
   NEDEN VAR: PLS-SEM sonuçları (yol katsayısı, yük, ağırlık, R²) doğrudan tezlere girer; motor tarayıcıda ve bizim kodumuz.
   Referans: seminr (SmartPLS ile karşılaştırmalı doğrulanmış R paketi) kendi test beklentileri, tests/fixtures/pls-seminr/.
   Python plspm 0.5.7 referans olarak KULLANILMAZ: sonucu girdi ölçeğiyle değişiyor (sabit nokta değil), 19.12.2026'da denendi.
   A) Yayın: analiz/pls/index.html kaynaktan üretilmiş hâliyle birebir; io.js Stat ile ortak; yönlendirme; birleştirici yayına girmez
   B) Motor: mobi modeli yol ve faktör şemalarında (ağırlık, yol, puan), çapraz yükler; kurumsal itibar modeli (Mod B, eksik veri, faktör şeması)
   C) Model IR: sözdizimi gidiş-dönüş, denetim kuralları, yerleşim, derleme
   D) Köprüler: Stat → PLS (anahtar 'pls'), PLS → SEM (anahtar 'stat')
   E) Faz 2: güvenirlik, HTMT, f², tanımlayıcılar (seminr); SmartPLS 4 yayımlanmış çıktısı (Primer 3. baskı); bootstrap, BCa, etkiler, uyum, Q²
   G) Faz 3: PLSc, üst düzey yapı, PLSpredict LOOCV (seminr); düzenleyici etki, BIC, PLSpredict (SmartPLS 4 Primer); WPLS
   H) Faz 4: MGA (Henseler/parametrik/Welch/permütasyon), MICOM, IPMA, NCA, Cramér-von Mises, FIMIX, POS, kopula, CTA, GoF, PCA (formül + özellik + sentetik geri kazanım)
   I) Faz 5: regresyon ve lojistik (statsmodels), PROCESS (Acadex SEM modülü ortak, sem-process.json), GSCA (bağımsız sayısal en küçükleme), CB-SEM köprüsü
   J) Faz 6: güç (scipy/statsmodels, tests/fixtures/pls-guc.json), uyumun bootstrap testi, Word/Excel raporu (sem-rapor.js ortak), APA 7 metni, diyagram yayını
   K) Faz 7–8: PROCESS genel motoru (Özel model, 9–12, 16–19, 21, 74; tests/fixtures/sem-process-ozel-ref.py), grup başına bootstrap, GSCA_M (cSEM adımlarının numpy çevirisi), PLS-POS çoklu başlangıç, PROCESS 2/3/5/59, grup bazlı kestirim, CCA 8. adım, Türkiye araçları (analiz/ortak/tr-araclar.js)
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
t('A5 tanıtım sayfası (analiz/index.html) PLS\'i açık gösterir: kartta "Aç →" pls/ bağlantısı; Power Faz 6\'dan beri dört modül de açık ("yakında" kalmadı)', () => {
  const h = read('analiz/index.html'); assert.match(h, /<h4>Acadex PLS<\/h4>[^\n]*<a href="pls\/" class="btn btn-primary">Aç →<\/a>/); assert.match(h, /04 · Acadex PLS · beta/);
  assert.match(h, /SmartPLS kullanıcılarına tanıdık · şimdi açık/); assert.doesNotMatch(h, /Acadex PLS[^\n]*Yakında/); assert.match(h, /05 · Acadex Power · beta/); assert.doesNotMatch(h, /yakında/i);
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

/* --- G: Faz 3 — PLSc, üst düzey yapı, düzenleyici etki, BIC, PLSpredict/CVPAT, WPLS --- */
const mobiR = { yapilar: mobiM.yapilar, yollar: mobiM.yollar };
t('G1 PLSc (seminr test-consistent: mobi, faktör şeması): yollar, yükler, R², düzeltilmiş R² ve BIC 1e-6 içinde aynı', () => {
  const r = PLSM.kestir(mobiR, mobi, { sema: 'factor', tutarli: true }), P = csv('path_coef1.csv'), L = csv('loadings1.csv'), R = csv('rsquaredplsc.csv'), j = r.yapilar.indexOf('Satisfaction'); let m = 0;
  P.r.forEach((row) => row.slice(1).forEach((v, k) => { m = Math.max(m, Math.abs(r.yol[r.yapilar.indexOf(row[0])][r.yapilar.indexOf(P.h[k + 1])] - +v)); }));
  L.r.forEach((row) => { const x = r.satir.find((q) => q.gosterge === row[0]); m = Math.max(m, Math.abs(x.yuk - Math.max(...row.slice(1).map(Number)))); });
  m = Math.max(m, Math.abs(r.r2[j] - +R.r[0][1]), Math.abs(r.r2d[j] - +R.r[1][1]), Math.abs(r.bilgi[0].bic - +R.r[2][1]) / 100); assert.ok(m < 1e-6, m); assert.equal(r.tutarli, true); assert.deepEqual(r.uyari, []);
});
const it2 = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
t('G2 iki aşamalı üst düzey yapı (seminr test-hoc: Satisfaction = Image + Value): 2. aşama yolları, yükleri ve ağırlıkları 1e-6 içinde aynı; 1. aşama ayrıca raporlanır', () => {
  const m = { yapilar: [{ ad: 'Image', mod: 'A', gostergeler: it2('IMAG', 5) }, { ad: 'Expectation', mod: 'A', gostergeler: it2('CUEX', 3) }, { ad: 'Quality', mod: 'A', gostergeler: it2('PERQ', 7) }, { ad: 'Value', mod: 'A', gostergeler: it2('PERV', 2) }, { ad: 'Satisfaction', tur: 'ust', altlar: ['Image', 'Value'], mod: 'A', yontem: 'iki', gostergeler: [] }, { ad: 'Complaints', mod: 'A', gostergeler: ['CUSCO'] }, { ad: 'Loyalty', mod: 'A', gostergeler: it2('CUSL', 3) }],
    yollar: [['Expectation', 'Satisfaction'], ['Quality', 'Satisfaction'], ['Satisfaction', 'Complaints'], ['Satisfaction', 'Loyalty']] };
  const r = PLSM.kestir(m, mobi, {}), P = csv('hoc-paths.csv'), L = csv('hoc-loadings.csv'), W = csv('hoc-weights.csv'); let mx = 0;
  P.r.forEach((row) => row.slice(1).forEach((v, k) => { const i = r.yapilar.indexOf(row[0]), j = r.yapilar.indexOf(P.h[k + 1]); if (i >= 0 && j >= 0) mx = Math.max(mx, Math.abs(r.yol[i][j] - +v)); }));
  for (const [C, al] of [[L, 'yuk'], [W, 'agirlik']]) C.r.forEach((row) => row.slice(1).forEach((v, k) => { if (+v === 0) return; const yapi = C.h[k + 1], src = ['Image', 'Value'].includes(yapi) ? r.asama1.satir : r.satir, x = src.find((q) => q.gosterge === row[0] && q.yapi === yapi); assert.ok(x, row[0] + yapi); mx = Math.max(mx, Math.abs(x[al] - +v)); }));
  assert.ok(mx < 1e-6, mx); assert.ok(!r.yapilar.includes('Image'));
});
const SC = JSON.parse(JSON.stringify(crM)); SC.yapilar.push({ ad: 'SC', mod: 'A', gostergeler: it2('switch_', 4) }, { ad: 'CUSA×SC', tur: 'etkilesim', x: 'CUSA', m: 'SC', yontem: 'iki', gostergeler: [] }); SC.yollar.push(['SC', 'CUSL'], ['CUSA×SC', 'CUSL']);
const scR = PLSM.kestir(SC, cr, {});
t('G3 düzenleyici etki, iki aşamalı (SmartPLS 4 Primer Bölüm 7: SC × CUSA → CUSL): basit etki .467, etkileşim −.071 (yeniden standartlaştırılmadan), f² .014, SC için AVE .705 ve rho_A .858', () => {
  const ix = (a) => scR.yapilar.indexOf(a), j = ix('CUSL'); assert.ok(Math.abs(scR.yol[ix('CUSA')][j] - 0.467) <= 0.0006); assert.ok(Math.abs(scR.yol[ix('CUSA×SC')][j] - -0.071) <= 0.0006, scR.yol[ix('CUSA×SC')][j]);
  assert.ok(Math.abs(scR.fkare.find((f) => f.k === 'CUSA×SC').f2 - 0.014) <= 0.0006); assert.ok(Math.abs(scR.nit[ix('SC')].ave - 0.705) <= 0.0006 && Math.abs(scR.nit[ix('SC')].rhoA - 0.858) <= 0.0006); assert.ok(scR.etkOlcek['CUSA×SC'] > 1);
});
t('G4 düzenleyici etkide bootstrap (iki aşama her örnekte yeniden; B = 400): etkileşim anlamlı, güven aralığı SmartPLS\'in [−.134, −.010] aralığına .04 içinde', () => {
  const H = PLSM.hazirla(SC, cr, {}), K = PLSM.anahtar(scR).filter((k) => k.tur === 'yol' && k.k === 'CUSA×SC'), M = PLSM.bootParca(SC, H.X, H.gAd, {}, K, 11, 0, 400), O = PLSM.bootOzet(K, K.map((k) => PLSM.deger(scR, k)), M, 400, {})[0];
  assert.ok(O.p < 0.05 && Math.abs(O.alt - -0.134) < 0.04 && Math.abs(O.ust - -0.01) < 0.04, JSON.stringify([O.p, O.alt, O.ust]));
});
t('G5 BIC (SmartPLS 4 Primer Bölüm 6, model karşılaştırma; CUSL): Model 1 −261.602, Model 2 (sürücüler → CUSA) −261.603', () => {
  assert.ok(Math.abs(crTam.bilgi.find((b) => b.yapi === 'CUSL').bic - -261.602) < 0.0015);
  const m2 = JSON.parse(JSON.stringify(crM)); for (const a of ['QUAL', 'PERF', 'CSOR', 'ATTR']) m2.yollar.push([a, 'CUSA']); assert.ok(Math.abs(PLSM.kestir(m2, cr, { fkareYok: true }).bilgi.find((b) => b.yapi === 'CUSL').bic - -261.603) < 0.0015);
});
t('G6 PLSpredict LOOCV (seminr predict_pls_DA/EA): PLS ve LM, örneklem içi ve dışı RMSE/MAE (8 ölçü × 10 gösterge) 1e-6 içinde aynı', () => {
  for (const tk of ['DA', 'EA']) { const R = PLSM.plsPredict(crM, cr, {}, { teknik: tk, k: 'loo' }), C = csv('predict_pls_' + tk + '.csv'); let m = 0;
    C.h.forEach((g, c) => { const x = R.gosterge.find((q) => q.gosterge === g.trim()); [x.plsIc.rmse, x.plsIc.mae, x.pls.rmse, x.pls.mae, x.lmIc.rmse, x.lmIc.mae, x.lm.rmse, x.lm.mae].forEach((v, i) => (m = Math.max(m, Math.abs(v - +C.r[i][c])))); }); assert.ok(m < 1e-6, tk + ' ' + m); }
});
t('G7 PLSpredict 10 kat × 10 tekrar SmartPLS 4 ile (Primer Bölüm 6): CUSL göstergelerinde PLS RMSE .015, LM RMSE .02 içinde; Q²predict > 0; CVPAT PLS > IA anlamlı', () => {
  const R = PLSM.plsPredict(crM, cr, {}, { k: 10, tekrar: 10, tohum: 1 }), ref = { cusl_1: [1.3, 1.31], cusl_2: [1.523, 1.542], cusl_3: [1.531, 1.569] };
  for (const [g, [p, l]] of Object.entries(ref)) { const x = R.gosterge.find((q) => q.gosterge === g); assert.ok(Math.abs(x.pls.rmse - p) < 0.015 && Math.abs(x.lm.rmse - l) < 0.02 && x.q2 > 0, g); }
  assert.ok(R.cvpat.genel.ia.fark > 0 && R.cvpat.genel.ia.p < 0.001);
});
t('G8 çarpım göstergesi, dik ve karesel etki kestirilir; dik yaklaşımda ana etkiler ana etkiler modeline .02 içinde (etkileşim terimi göstergelerle ilişkisiz)', () => {
  const ana = JSON.parse(JSON.stringify(SC)); ana.yapilar = ana.yapilar.filter((y) => y.tur !== 'etkilesim'); ana.yollar = ana.yollar.filter(([a]) => a !== 'CUSA×SC'); const r0 = PLSM.kestir(ana, cr, { fkareYok: true });
  for (const y of ['carpim', 'dik']) { const m = JSON.parse(JSON.stringify(SC)); m.yapilar.find((q) => q.tur === 'etkilesim').yontem = y; const r = PLSM.kestir(m, cr, { fkareYok: true }), i = r.yapilar.indexOf('CUSA×SC'); assert.equal(r.blok[i].length, 4, y); assert.ok(r.yol[i][r.yapilar.indexOf('CUSL')] < 0, y);
    if (y === 'dik') for (const a of ['CUSA', 'SC', 'LIKE']) assert.ok(Math.abs(r.yol[r.yapilar.indexOf(a)][r.yapilar.indexOf('CUSL')] - r0.yol[r0.yapilar.indexOf(a)][r0.yapilar.indexOf('CUSL')]) < 0.02, a); }
  const q = { yapilar: [mobiM.yapilar[0], mobiM.yapilar[3], { ad: 'Image²', tur: 'etkilesim', x: 'Image', m: 'Image', yontem: 'iki', gostergeler: [] }], yollar: [['Image', 'Satisfaction'], ['Image²', 'Satisfaction']] }, rq = PLSM.kestir(q, mobi, {});
  assert.ok(isFinite(rq.yol[2][1]) && rq.r2[1] > 0);
});
t('G9 WPLS: tam sayı vaka ağırlıkları satırları o kadar çoğaltmakla aynı yolları, ağırlıkları ve yükleri verir (1e-9); ağırlık 1 iken ağırlıksız PLS ile aynı', () => {
  const w = mobi.cols[0].map((_, i) => 1 + (i % 3)), dup = { ad: mobi.ad, cols: mobi.cols.map((c) => c.flatMap((v, i) => new Array(w[i]).fill(v))) };
  const a = PLSM.kestir(mobiR, Object.assign({}, mobi, { agirlik: w }), { fkareYok: true }), b = PLSM.kestir(mobiR, dup, { fkareYok: true }), c = PLSM.kestir(mobiR, Object.assign({}, mobi, { agirlik: w.map(() => 1) }), { fkareYok: true }), d = PLSM.kestir(mobiR, mobi, { fkareYok: true });
  const fark = (x, y) => Math.max(...x.satir.map((s, i) => Math.max(Math.abs(s.yuk - y.satir[i].yuk), Math.abs(s.agirlik - y.satir[i].agirlik))), ...x.yollar.map((p, i) => Math.abs(p.b - y.yollar[i].b)));
  assert.ok(fark(a, b) < 1e-9, fark(a, b)); assert.ok(fark(c, d) < 1e-9); assert.equal(a.agirlikli, true);
  assert.throws(() => PLSM.kestir(mobiR, Object.assign({}, mobi, { agirlik: w.map((v, i) => (i ? v : -1)) }), {}), /negatif/);
});
t('G11 arayüz: Model menüsünde düzenleyici, karesel ve üst düzey yapı; Hesapla menüsünde PLSpredict/CVPAT ve BIC karşılaştırma; Ayarlarda PLSc ve WPLS; basit eğim grafiği', () => {
  const a = read(K + 'pls-app.js'), c = read(K + 'pls-cikti.js');
  for (const x of ["['Düzenleyici etki ekle…', () => etkDiyalog(false)]", "['Doğrusal olmayan (karesel) etki ekle…', () => etkDiyalog(true)]", "['Üst düzey yapı oluştur…', ustDiyalog]", "['PLSpredict / CVPAT…', tahminDiyalog]", "['Model karşılaştırmaya ekle (BIC)…', karsilastirEkle]", 'PLSc-SEM (tutarlı)', 'Vaka ağırlığı (WPLS)']) assert.ok(a.includes(x), x);
  for (const x of ['Basit eğim', 'CVPAT (Liengaard ve ark., 2021)', 'Akaike ağırlığı', 'Üst düzey yapı: 1. aşama ölçüm modeli', 'Kenny (2018)']) assert.ok(c.includes(x), x);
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

t('G10 IR: etkileşim/karesel/üst yapı sözdizimi gidiş-dönüş, yönergeler (@etkilesim, @ust), derleme ve denetim kuralları', () => {
  const s0 = 'A =~ a1 + a2\nB =~ b1 + b2\nS =~ s1 + s2\nY =~ y1 + y2\nH =~ A + B\n\nY ~ H + S + H:S + S:S\n\n@etkilesim H:S dik\n@ust H yinelenen';
  assert.equal(R(`PM.sozdizimi(PM.sozdizimiOku(${JSON.stringify(s0)}, null))`), s0);
  const m = R(`PM.derle(PM.sozdizimiOku(${JSON.stringify(s0)}, null))`), e = m.yapilar.find((y) => y.ad === 'H×S'), q = m.yapilar.find((y) => y.ad === 'S²'), u = m.yapilar.find((y) => y.ad === 'H');
  assert.deepEqual([e.tur, e.x, e.m, e.yontem, q.x, q.m, u.tur, u.yontem], ['etkilesim', 'H', 'S', 'dik', 'S', 'S', 'ust', 'yinelenen']); assert.deepEqual(JSON.parse(JSON.stringify(u.altlar)), ['A', 'B']);
  const d = R(`(() => { const ir = PM.sozdizimiOku('A =~ a1\\nM =~ m1\\nY =~ y1\\nY ~ A + M + A:M', null); ir.yollar = ir.yollar.filter((p) => PM.yapi(ir, p.k).ad !== 'M'); return PM.denetle(ir, null).map((x) => x.metin).join(' | '); })()`);
  assert.match(d, /A×M: M → Y ana etkisi yok/);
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

/* --- H: Faz 4 (heterojenlik, segmentasyon, IPMA/NCA, içsellik, doğrulama, PCA) ---
   Bu yöntemlerin SmartPLS'te yayımlanmış sayısal çıktısı elimizde yok (Primer 8. bölüm erişilemedi): testler formül (elle hesap),
   özellik (değişmezlik, simetri, sentetik veriden geri kazanım) ve belirlenimcilik üzerine. */
const cr2D = csv('corp_rep_data2.csv'), cr2 = { ad: cr2D.h, cols: cr2D.h.map((_, j) => cr2D.r.map((r) => (r[j] === '' || r[j] === 'NA' || +r[j] === -99 ? null : +r[j]))) };
const H2 = PLSM.hazirla(crM, cr2, {}), st2 = cr2.cols[cr2.ad.indexOf('servicetype')], grp2 = H2.satir.map((i) => st2[i] === 1), i1 = [], i2 = []; grp2.forEach((g, i) => (g ? i1 : i2).push(i));
const g1 = PLSM.grupKestir(crM, H2.X, H2.gAd, null, {}, i1), g2 = PLSM.grupKestir(crM, H2.X, H2.gAd, null, {}, i2), gH = PLSM.tamKestir(crM, H2.gAd, H2.X, null, {}, false);
const gK = PLSM.anahtar(gH).filter((k) => k.tur === 'yol'), gL = gK.length, gB = 300, gP = 200;
const gM1 = PLSM.bootParca(crM, PLSM.altKume(H2.X, i1), H2.gAd, {}, gK, 1, 0, gB), gM2 = PLSM.bootParca(crM, PLSM.altKume(H2.X, i2), H2.gAd, {}, gK, 2, 0, gB), gPM = PLSM.permParca(crM, H2.X, H2.gAd, {}, gK, grp2, 3, 0, gP);
const gS = gL + 3 * crM.yapilar.length, gOz = PLSM.mgaOzet(gK, g1, g2, i1.length, i2.length, gM1, gM2, gB, gB, { M: gPM, n: gP, L: gS });
t('H1 MGA: Henseler PLS-MGA p kaba kuvvet çift döngüyle aynı (seminr pls_mga_p); parametrik ve Welch t elle hesapla aynı; permütasyon iki yönlü', () => {
  const sut = (M, c) => Array.from({ length: gB }, (_, b) => M[b * gL + c]);
  gOz.forEach((o, c) => { const b1 = sut(gM1, c), b2 = sut(gM2, c), m1 = b1.reduce((a, v) => a + v, 0) / gB, m2 = b2.reduce((a, v) => a + v, 0) / gB; let s = 0; for (const x of b1) for (const y of b2) if (2 * m1 - x - 2 * m2 + y > 0) s++;
    assert.ok(Math.abs(o.pHtek - (1 - s / (gB * gB))) < 1e-12, 'Henseler ' + o.k);
    const n1 = i1.length, n2 = i2.length, df = n1 + n2 - 2, se = Math.sqrt(((n1 - 1) ** 2 / df) * o.se1 ** 2 + ((n2 - 1) ** 2 / df) * o.se2 ** 2) * Math.sqrt(1 / n1 + 1 / n2); assert.ok(Math.abs(o.tP - o.fark / se) < 1e-12);
    const w = Math.sqrt(((n1 - 1) / n1) * o.se1 ** 2 + ((n2 - 1) / n2) * o.se2 ** 2); assert.ok(Math.abs(o.tW - o.fark / w) < 1e-12); assert.ok(o.pPerm >= 0 && o.pPerm <= 1 && o.pH >= 0 && o.pH <= 1); });
  const L = gOz.find((o) => o.k === 'LIKE' && o.h === 'CUSA'); assert.ok(L.t1 > 0.5 && L.t2 < 0.32 && L.pPerm < 0.1 && L.pP < 0.1, 'LIKE→CUSA hizmet türüne göre ayrışır');
  /* parça bölünmesinden bağımsız: permütasyon tohumu örnek başına */ const p2 = PLSM.permParca(crM, H2.X, H2.gAd, {}, gK, grp2, 3, 50, 60); assert.deepEqual(Array.from(p2), Array.from(gPM.slice(50 * gS, 60 * gS)));
});
t('H2 MICOM: c ∈ [−1, 1], özdeş ağırlıkta 1; rastgele bölmede bileşimsel değişmezlik ve eşit ortalama/varyans; hizmet türü bölmesi raporlanır', () => {
  const mi = PLSM.micomOzet(crM, H2.X, H2.gAd, null, {}, grp2, g1, g2, gPM, gP, gL); assert.equal(mi.length, crM.yapilar.length);
  mi.forEach((x) => { assert.ok(x.c <= 1 + 1e-12 && x.c > 0.8 && x.c5 <= 1 && x.ortAlt < x.ortUst && x.varAlt < x.varUst, x.yapi); }); assert.ok(mi.filter((x) => x.bilesim).length >= 6);
  const rnd = PLSM.mulberry(42), rg = H2.satir.map(() => rnd() < 0.5), j1 = [], j2 = []; rg.forEach((g, i) => (g ? j1 : j2).push(i)); const a = PLSM.grupKestir(crM, H2.X, H2.gAd, null, {}, j1), b = PLSM.grupKestir(crM, H2.X, H2.gAd, null, {}, j2), PM = PLSM.permParca(crM, H2.X, H2.gAd, {}, gK, rg, 9, 0, 100);
  const m2 = PLSM.micomOzet(crM, H2.X, H2.gAd, null, {}, rg, a, b, PM, 100, gL); assert.ok(m2.filter((x) => x.bilesim).length >= 7 && m2.filter((x) => x.esitOrt && x.esitVar).length >= 6, 'rastgele bölme değişmez olmalı');
});
const ipM = { yapilar: crM.yapilar, yollar: crM.yollar }, ip = PLSM.ipmaHesap(ipM, cr, {}, { hedef: 'CUSL', genel: [1, 7] });
t('H3 IPMA: performans 0–100, gösterge önemi = göreli ağırlık × yapı önemi, göreli ağırlıklar toplamı 1; önem standartlaştırılmamış toplam etki (tek öncülde EKK eğimi)', () => {
  ip.yapi.forEach((y) => assert.ok(y.performans >= 0 && y.performans <= 100)); assert.ok(ip.hedefPerf > 0 && ip.hedefPerf < 100);
  ip.gosterge.forEach((g) => { const y = ip.yapi.find((q) => q.yapi === g.yapi); assert.ok(Math.abs(g.onem - g.agirlik * y.onem) < 1e-12); });
  ip.standartsiz.agirlik.forEach((y) => assert.ok(Math.abs(y.g.reduce((a, x) => a + x.w, 0) - 1) < 1e-12));
  const Cs = ip.yapi.find((y) => y.yapi === 'CUSA'), cs = ip.LV[ip.yapilar.indexOf('CUSA')], cl = ip.LV[ip.yapilar.indexOf('CUSL')], co = ip.LV[ip.yapilar.indexOf('COMP')], lk = ip.LV[ip.yapilar.indexOf('LIKE')];
  /* CUSL ← COMP, LIKE, CUSA: CUSA'nın doğrudan etkisi = toplam etki (sonrasında yol yok) = üç öncüllü EKK'deki katsayı */
  const N = cs.length, Xm = (n) => [1, co[n], lk[n], cs[n]], A = [0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => { let s = 0; for (let n = 0; n < N; n++) s += Xm(n)[a] * Xm(n)[b]; return s; })), y = [0, 1, 2, 3].map((a) => { let s = 0; for (let n = 0; n < N; n++) s += Xm(n)[a] * cl[n]; return s; });
  const gj = (M, v) => { const n = v.length, Q = M.map((r, i) => [...r, v[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(Q[k][i]) > Math.abs(Q[p][i])) p = k; [Q[i], Q[p]] = [Q[p], Q[i]]; for (let k = 0; k < n; k++) if (k !== i) { const f = Q[k][i] / Q[i][i]; for (let j = i; j <= n; j++) Q[k][j] -= f * Q[i][j]; } } return Q.map((r, i) => r[n] / r[i]); };
  assert.ok(Math.abs(gj(A, y)[3] - Cs.onem) < 1e-9, 'CUSA önemi');
  assert.ok(ip.uyari.some((u) => /QUAL/.test(u)), 'negatif ağırlık uyarısı (QUAL)');
});
t('H4 NCA: elle hesaplanan örnek (CE-FDH tavan alanı, d = C / S, darboğaz); CR-FDH d aralıkta; permütasyon p', () => {
  /* noktalar: (0,0) (1,2) (2,1) (3,3) (4,4); CE-FDH tepe (0,0) (1,2) (3,3) (4,4); kapsam 4×4 = 16; tavan üstü alan: [0,1)×(4−0) + [1,3)×(4−2) + [3,4)×(4−3) = 4 + 4 + 1 = 9 → d = .5625 */
  const x = [0, 1, 2, 3, 4], y = [0, 2, 1, 3, 4], N = PLSM.ncaHesap(x, y, { perm: 500 });
  assert.ok(Math.abs(N.d - 9 / 16) < 1e-12); assert.deepEqual(N.tepe, [[0, 0], [1, 2], [3, 3], [4, 4]]); assert.equal(N.dogruluk, 1);
  assert.deepEqual(N.darbogaz.filter((b) => [0, 50, 75, 100].includes(b.y) || b.y === 70 || b.y === 80).map((b) => [b.y, b.x]), [[0, null], [50, 25], [70, 75], [80, 100], [100, 100]]);
  const C = PLSM.ncaHesap(x, y, { perm: 0, tur: 'cr' }); assert.ok(C.d > 0 && C.d < 1 && C.p === null); assert.ok(N.p > 0 && N.p <= 1);
  const rnd = PLSM.mulberry(5), u = Array.from({ length: 200 }, () => rnd()), v = u.map((a) => a * rnd()); assert.ok(PLSM.ncaHesap(u, v, { perm: 300 }).p < 0.01, 'zorunlu koşul verisi');
});
t('H5 Cramér-von Mises: W² tanım formülüyle aynı, p nortest eşiklerinde; normal veri reddedilmez, düzgün dağılım reddedilir; tanımlayıcılarda', () => {
  const rnd = PLSM.mulberry(11), nrm = () => { let a = 0; while (!a) a = rnd(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rnd()); };
  const z = Array.from({ length: 400 }, nrm), u = Array.from({ length: 400 }, () => rnd()), cz = PLSM.cvm(z), cu = PLSM.cvm(u);
  const v = z.slice().sort((a, b) => a - b), n = v.length, m = v.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); let W = 1 / (12 * n); v.forEach((a, i) => (W += (PLSM.pnorm((a - m) / s) - (2 * (i + 1) - 1) / (2 * n)) ** 2));
  assert.ok(Math.abs(cz.W - W) < 1e-12); assert.ok(cz.p > 0.05, 'normal: ' + cz.p); assert.ok(cu.p < 0.01, 'düzgün: ' + cu.p); assert.ok(PLSM.cvm([1, 2, 3]).p === null);
  assert.ok(crTam.tanim.every((x) => x.cvm && 'p' in x.cvm));
});
t('H6 FIMIX-PLS ve PLS-POS: iki segmentli sentetik veriden segment sayısı (BIC, AIC3) ve zıt eğimler geri kazanılır; ölçütler formülle', () => {
  const rnd = PLSM.mulberry(7), nrm = () => { let a = 0; while (!a) a = rnd(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rnd()); }, N = 400, cols = {}, gs = []; ['x', 'y', 'z'].forEach((p) => [1, 2, 3].forEach((k) => (cols[p + k] = [])));
  for (let i = 0; i < N; i++) { const g = i < N / 2 ? 0 : 1; gs.push(g); const X = nrm(), Z = nrm(), Y = (g ? -0.3 : 0.8) * X + (g ? 0.6 : 0.1) * Z + nrm() * 0.5; [1, 2, 3].forEach((k) => { cols['x' + k].push(X * 0.85 + nrm() * 0.5); cols['y' + k].push(Y * 0.85 + nrm() * 0.5); cols['z' + k].push(Z * 0.85 + nrm() * 0.5); }); }
  const v = { ad: Object.keys(cols), cols: Object.values(cols) }, m = { yapilar: [{ ad: 'X', mod: 'A', gostergeler: ['x1', 'x2', 'x3'] }, { ad: 'Z', mod: 'A', gostergeler: ['z1', 'z2', 'z3'] }, { ad: 'Y', mod: 'A', gostergeler: ['y1', 'y2', 'y3'] }], yollar: [['X', 'Y'], ['Z', 'Y']] };
  const r = PLSM.kestir(m, v, {}), F = PLSM.fimix(r.puan, m, { K: 3, tekrar: 5 }), en = (o) => F.sonuc.reduce((a, b) => (b[o] < a[o] ? b : a)).K; assert.equal(en('BIC'), 2); assert.equal(en('AIC3'), 2);
  F.sonuc.forEach((s) => { assert.ok(Math.abs(s.BIC - (-2 * s.LL + Math.log(N) * s.np)) < 1e-9 && s.np === s.K - 1 + s.K * 2 + s.K); });
  const s2 = F.sonuc[1], eg = s2.seg.map((q) => q.yol[0].b).sort((a, b) => a - b); assert.ok(eg[0] < 0 && eg[1] > 0.5, 'zıt eğimler ' + eg); const d = s2.sinif.filter((c, i) => c === gs[i]).length / N; assert.ok(Math.max(d, 1 - d) > 0.65);
  const Q = PLSM.plsPos(m, v, {}, { K: 2, maxIter: 20, derinlik: 40, tohum: 3 }); assert.ok(Q.amac > Q.amacTek); const e2 = Q.seg.map((q) => q.yol[0].b).sort((a, b) => a - b); assert.ok(e2[0] < 0 && e2[1] > 0.5); const d2 = Q.sinif.filter((c, i) => c === gs[i]).length / N; assert.ok(Math.max(d2, 1 - d2) > 0.65); assert.ok(Q.seg.every((q) => q.n >= 30));
});
t('H7 Gauss kopula (terim düzeni, içsel öncülü yakalar), CTA-PLS (tetrad sayısı 2·C(k,4), yansıtıcı veri reddedilmez), GoF formülle', () => {
  const rnd = PLSM.mulberry(21), nrm = () => { let a = 0; while (!a) a = rnd(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rnd()); }, N = 600, e = [], X = [], Y = [];
  for (let i = 0; i < N; i++) { const ei = nrm(), x = Math.exp(0.8 * nrm()) + 0.7 * ei; e.push(ei); X.push(x); Y.push(0.5 * x + ei); }
  const sx = (a) => { const m = a.reduce((p, q) => p + q, 0) / a.length, s = Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); return a.map((q) => (q - m) / s); };
  const K1 = PLSM.kopula([sx(X), sx(Y)], [0], sx(Y), { B: 300 }); assert.equal(K1.length, 1); assert.deepEqual(K1[0].terim.map((q) => q.ad), ['yol', 'kopula']); assert.ok(K1[0].terim[1].p < 0.05, 'içsel öncül: kopula anlamlı');
  const T = PLSM.ctaHesap(crM, cr, {}, { B: 500 }), Q = T.find((x) => x.yapi === 'QUAL'), P = T.find((x) => x.yapi === 'PERF'); assert.equal(Q.tetrad.length, 2 * 70); assert.equal(P.tetrad.length, 2 * 5); assert.ok(T.every((x) => x.aB === 0.05 / x.tetrad.length));
  const rk = PLSM.mulberry(3), f = Array.from({ length: 500 }, () => { let a = 0; while (!a) a = rk(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rk()); }), gost = {}; ['a1', 'a2', 'a3', 'a4', 'a5'].forEach((g) => (gost[g] = f.map((q) => 0.8 * q + 0.6 * (rk() - 0.5) * 3.46)));
  const vR = { ad: [...Object.keys(gost), 'b1', 'b2'], cols: [...Object.values(gost), f.map(() => rk()), f.map(() => rk())] }, mR = { yapilar: [{ ad: 'A', mod: 'A', gostergeler: ['a1', 'a2', 'a3', 'a4', 'a5'] }, { ad: 'B', mod: 'A', gostergeler: ['b1', 'b2'] }], yollar: [['A', 'B']] };
  assert.ok(PLSM.ctaHesap(mR, vR, {}, { B: 500 })[0].yansitici, 'tek faktörlü veri yansıtıcı');
  let s = 0, n = 0; crTam.nit.forEach((x, j) => { if (crTam.modlar[j] === 'A' && crTam.blok[j].length > 1) { s += x.ave * crTam.blok[j].length; n += crTam.blok[j].length; } }); const r2 = crTam.r2.filter((v) => v !== null);
  assert.ok(Math.abs(PLSM.gof(crTam) - Math.sqrt((s / n) * (r2.reduce((a, b) => a + b, 0) / r2.length))) < 1e-12);
});
t('H8 PCA: özdeğerler toplamı = değişken sayısı, özvektörler dik; varimaks ortaklığı korur; ayrışan iki faktör geri kazanılır', () => {
  const ad = ['comp_1', 'comp_2', 'comp_3', 'like_1', 'like_2', 'like_3'], A = PLSM.pcaHesap(cr, ad, { k: 2 }), V = PLSM.pcaHesap(cr, ad, { k: 2, dondur: 'varimaks' });
  assert.ok(Math.abs(A.ozdeger.reduce((a, b) => a + b, 0) - 6) < 1e-9); const e = PLSM.ozvek([[2, 1, 0], [1, 2, 0], [0, 0, 5]]); assert.ok(Math.abs(e.deger[0] - 5) < 1e-12 && Math.abs(e.deger[1] - 3) < 1e-12 && Math.abs(e.deger[2] - 1) < 1e-12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const d = e.vek[i].reduce((a, v, k) => a + v * e.vek[j][k], 0); assert.ok(Math.abs(d - (i === j ? 1 : 0)) < 1e-10); }
  A.ortaklik.forEach((h, i) => assert.ok(Math.abs(h - V.ortaklik[i]) < 1e-9)); assert.equal(V.dondur, 'varimaks');
  const rk = PLSM.mulberry(8), nr = () => { let a = 0; while (!a) a = rk(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rk()); }, f1 = Array.from({ length: 400 }, nr), f2 = f1.map((q) => 0.3 * q + 0.95 * nr()), sv = { ad: ['p1', 'p2', 'p3', 'q1', 'q2', 'q3'], cols: [f1, f1, f1, f2, f2, f2].map((f) => f.map((q) => q + 0.5 * nr())) };
  const SV = PLSM.pcaHesap(sv, sv.ad, { dondur: 'varimaks' }); assert.equal(SV.k, 2, 'Kaiser: iki bileşen'); const bas = SV.yuk.map((r) => (Math.abs(r[0]) > Math.abs(r[1]) ? 0 : 1)); assert.ok(bas.slice(0, 3).every((b) => b === bas[0]) && bas.slice(3).every((b) => b === bas[3]) && bas[0] !== bas[3], 'iki faktör ayrışır');
});
t('H9 arayüz: Hesapla menüsünde MGA, FIMIX, POS, IPMA, kopula, CTA, PCA; ortak Worker yürütücüsü (perm, fn); kartlar (MGA, MICOM, IPMA haritası, cIPMA, CCA, standartlaştırılmamış, GoF); motor sürümü 4.0; bütün kaynaklar derlenir', () => {
  const app = read(K + 'pls-app.js'), ck = read(K + 'pls-cikti.js'), mt = read(K + 'pls-motor.js');
  for (const f of ['pls-app.js', 'pls-cikti.js', 'pls-motor.js', 'pls-model.js', 'pls-tuval.js']) new vm.Script(read(K + f), { filename: f }); /* sözdizimi: kaynak require edilmeyen dosyalar dahil derlenir */
  ['mgaDiyalog', 'fimixDiyalog', 'posDiyalog', 'ipmaDiyalog', 'kopulaDiyalog', 'ctaCalistir', 'pcaDiyalog'].forEach((f) => assert.match(app, new RegExp(`\\['[^']+', ${f}\\]`), f));
  assert.match(app, /d\.tur === "perm"/); assert.doesNotMatch(app, /revokeObjectURL\(url\)/, 'ortak Worker adresi iptal edilmemeli (bootstraptan sonra MGA/uyum testi açılmıyordu)'); assert.match(app, /w\.onerror = \(e\) => \{ if \(iptal\) return;/); assert.match(app, /M\[d\.fn\]\.apply/); assert.match(app, /function isler\(/);
  ["id: 'mga'", "id: 'micom'", "id: 'ipma'", "cIPMA: gereklilik koşulları", "id: 'cca'", "id: 'standartsiz'", 'GoF (Tenenhaus', 'function ipmaSvg', "id: 'fimix'", "id: 'pos'", "id: 'kopula'", "id: 'cta'", "id: 'pca'"].forEach((k) => assert.ok(ck.includes(k), k));
  assert.match(mt, /SURUM_MOTOR = 'pls-motor [4-9]\.0'/); assert.ok(!/smartpls/i.test(read('analiz/pls/index.html').replace(/SmartPLS kullanıcılarına[^<]*/g, '').match(/<title>[^<]*<\/title>/)[0]));
});

/* --- I: Faz 5 (regresyon, lojistik, PROCESS, GSCA, CB-SEM köprüsü) ---
   Referans: statsmodels 0.15 (tests/fixtures/pls-regresyon.json), Acadex SEM'in PROCESS referansı (tests/fixtures/sem-process.json,
   statsmodels/numpy/scipy), GSCA için bağımsız sayısal en küçükleme (tests/fixtures/pls-gsca.json, scipy BFGS). */
const PLSE = require(path.join(kok, K, 'pls-ek.js')), RF = JSON.parse(read('tests/fixtures/pls-regresyon.json'));
const fark = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
t('I1 doğrusal regresyon = statsmodels OLS (B, S.H., t, p, GA, R², düz. R², F, p, VIF, Durbin-Watson, β) ve HC3 (S.H., Wald F) 1e-9', () => {
  const R = PLSE.regresyon(cr2, RF.reg.y, RF.reg.xs, {}), H = PLSE.regresyon(cr2, RF.reg.y, RF.reg.xs, { hc3: true }), c = R.katsayi; assert.equal(R.n, RF.reg.n);
  assert.ok(fark(c.map((x) => x.b), RF.reg.b) < 1e-9 && fark(c.map((x) => x.se), RF.reg.se) < 1e-9 && fark(c.map((x) => x.t), RF.reg.t) < 1e-8 && fark(c.map((x) => x.p), RF.reg.p) < 1e-10);
  assert.ok(fark(c.map((x) => x.alt), RF.reg.ci.map((x) => x[0])) < 1e-9 && fark(c.map((x) => x.ust), RF.reg.ci.map((x) => x[1])) < 1e-9);
  assert.ok(Math.abs(R.R2 - RF.reg.R2) < 1e-12 && Math.abs(R.R2d - RF.reg.R2d) < 1e-12 && Math.abs(R.F - RF.reg.F) < 1e-9 && Math.abs(R.pF - RF.reg.pF) < 1e-15);
  assert.ok(fark(R.vif, RF.reg.vif) < 1e-9 && Math.abs(R.dw - RF.reg.dw) < 1e-12 && fark(c.slice(1).map((x) => x.beta), RF.reg.beta) < 1e-12);
  assert.ok(fark(H.katsayi.map((x) => x.se), RF.reg.seHC3) < 1e-9 && Math.abs(H.F - RF.reg.FHC3) < 1e-8);
  const B1 = PLSE.regresyon(cr2, RF.reg.y, RF.reg.xs, { B: 300, tohum: 4 }), B2 = PLSE.regresyon(cr2, RF.reg.y, RF.reg.xs, { B: 300, tohum: 4 }); assert.deepEqual(B1.katsayi.map((x) => x.bootAlt), B2.katsayi.map((x) => x.bootAlt)); assert.ok(B1.katsayi.every((x) => x.bootAlt < x.b && x.b < x.bootUst));
  assert.throws(() => PLSE.regresyon(cr2, 'cusa', ['cusa']), /bağımsızlar/);
});
t('I2 lojistik regresyon = statsmodels Logit (B, S.H., z, p, LL, LL₀, LR χ² ve p, McFadden, AIC, BIC, Exp(B) GA); Nagelkerke/Cox-Snell formülle; ayrışma uyarısı; iki değerli olmayan Y reddedilir', () => {
  const L = PLSE.lojistik(cr2, RF.loj.y, RF.loj.xs, {}), c = L.katsayi; assert.equal(L.n, RF.loj.n);
  assert.ok(fark(c.map((x) => x.b), RF.loj.b) < 1e-9 && fark(c.map((x) => x.se), RF.loj.se) < 1e-9 && fark(c.map((x) => x.z), RF.loj.z) < 1e-8 && fark(c.map((x) => x.p), RF.loj.p) < 1e-10);
  assert.ok(Math.abs(L.LL - RF.loj.LL) < 1e-9 && Math.abs(L.LL0 - RF.loj.LL0) < 1e-8 && Math.abs(L.LR - RF.loj.LR) < 1e-8 && Math.abs(L.pLR - RF.loj.pLR) < 1e-9 /* statsmodels LL₀'ı yinelemeyle kestirir (~1e-9); bizde kapalı biçim */ && Math.abs(L.mcfadden - RF.loj.mcfadden) < 1e-10 && Math.abs(L.aic - RF.loj.aic) < 1e-9 && Math.abs(L.bic - RF.loj.bic) < 1e-9);
  assert.ok(fark(c.map((x) => x.orAlt), RF.loj.orci.map((x) => x[0])) < 1e-8 && fark(c.map((x) => x.orUst), RF.loj.orci.map((x) => x[1])) < 1e-8);
  assert.ok(Math.abs(L.coxSnell - (1 - Math.exp((2 * (L.LL0 - L.LL)) / L.n))) < 1e-15 && Math.abs(L.nagelkerke - L.coxSnell / (1 - Math.exp((2 * L.LL0) / L.n))) < 1e-15);
  const S_ = L.sinif; assert.equal(S_.tp + S_.tn + S_.fp + S_.fn, L.n); assert.equal(L.hl.df, 8); assert.equal(L.hl.gruplar.reduce((a, g) => a + g.n, 0), L.n);
  assert.ok(PLSE.lojistik({ ad: ['y', 'x'], cols: [[0, 0, 0, 1, 1, 1], [1, 2, 3, 4, 5, 6]] }, 'y', ['x']).ayrisma); assert.throws(() => PLSE.lojistik(cr2, 'cusa', ['comp_1']), /iki değerli/);
  assert.ok(Math.abs(PLSE.pKi(3.841458820694124, 1) - 0.05) < 1e-12 && Math.abs(PLSE.pZIki(1.959963984540054) - 0.05) < 1e-12 && Math.abs(PLSE.ptIki(2.0, 10) - 0.07338803477074) < 1e-11);
});
t('I3 PROCESS: Acadex SEM\'in modülü (sem-process.js) PLS\'te ortak; PLS\'in t/F dağılımlarıyla sem-process.json referansı (9 model) 1e-8 tutar', () => {
  assert.ok(B.SIRA.includes('../../sem/kaynak/sem-process.js')); const cP = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp }; vm.createContext(cP);
  for (const f of ['../../stat/kaynak/io.js', 'pls-ek.js', '../../sem/kaynak/sem-process.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), cP, { filename: f });
  assert.ok(vm.runInContext('typeof SEMM.ptIki === "function" && typeof SEMM.pF === "function"', cP)); cP.CSV = read('tests/fixtures/sem-process.csv');
  const PV = vm.runInContext(`(() => { const { rows } = IO.parseCSV(CSV, ','); const d = IO.fromMatrix(rows, { delim: ',' }); return { ad: d.vars.map((v) => v.name), cols: d.cols }; })()`, cP), PF = JSON.parse(read('tests/fixtures/sem-process.json')); let en = 0;
  for (const [k, o] of Object.entries(PF)) { if (k === '_not') continue; cP.V = PV; cP.T = o.tanim; const s = vm.runInContext('PRC.calistir(V, T)', cP), r = o.ref; assert.equal(s.n, r.n);
    s.denklemler.forEach((d, j) => { const q = r.denklemler[j]; d.sat.forEach((x, i) => { en = Math.max(en, Math.abs(x.p - q.p[i]), Math.abs(x.ll - q.ll[i]), Math.abs(x.se - q.se[i])); }); en = Math.max(en, Math.abs(d.pF - q.pF)); });
    if (r.hedef) r.hedef.forEach((c, i) => { en = Math.max(en, Math.abs(s.hedef[i].ll - c.ll), Math.abs(s.hedef[i].ul - c.ul)); }); }
  assert.ok(en < 1e-8, 'en büyük fark ' + en);
});
t('I4 GSCA = bağımsız sayısal en küçükleme (scipy BFGS, 6 başlangıç): FIT 1e-9, yol/yük/ağırlık 1e-4; FIT_M/FIT_S/AFIT formülle; bootstrap belirlenimci; etkileşimli model reddedilir', () => {
  const GF = JSON.parse(read('tests/fixtures/pls-gsca.json')), G = PLSE.gsca(crM, cr, {}); assert.equal(G.N, GF.N); assert.ok(Math.abs(G.FIT - GF.FIT) < 1e-9, G.FIT + ' ' + GF.FIT); assert.ok(G.yakinsadi);
  G.anahtar.forEach((k) => { const y = crM.yapilar.find((q) => q.ad === k.h), ref = k.tur === 'yol' ? GF.yol[k.k + '>' + k.h] : (k.tur === 'yuk' ? GF.yuk : GF.agirlik)[k.h][y.gostergeler.indexOf(k.k)]; assert.ok(Math.abs(k.deger - ref) < 1e-4, `${k.tur} ${k.k} ${k.h}`); });
  assert.ok(G.FIT_M > 0 && G.FIT_M < 1 && G.FIT_S > 0 && G.FIT_S < 1 && G.AFIT < G.FIT && G.R2.length === 4);
  const b1 = PLSE.gsca(mobiM, mobi, { B: 40, tohum: 2 }), b2 = PLSE.gsca(mobiM, mobi, { B: 40, tohum: 2 }); assert.deepEqual(b1.anahtar.map((k) => k.se), b2.anahtar.map((k) => k.se)); assert.ok(b1.anahtar.every((k) => k.alt <= k.ust));
  assert.throws(() => PLSE.gsca(SC, cr, {}), /etkileşim/);
});
t('I5 CB-SEM köprüsü: PLS modeli lavaan biçimine (=~, ~), uyarılarla (biçimlendirici, tek gösterge, etkileşim); Acadex SEM sözdizimini okur ve aktarım kaydındaki modeli kurar', () => {
  const cb = PLSE.cbSozdizimi(crM); assert.match(cb.metin, /^QUAL =~ qual_1 \+ qual_2/m); assert.match(cb.metin, /^CUSL ~ COMP \+ LIKE \+ CUSA$/m); assert.ok(cb.uyari.some((u) => /QUAL: biçimlendirici/.test(u)) && cb.uyari.some((u) => /CUSA: tek göstergeli/.test(u)));
  const ce = PLSE.cbSozdizimi(SC); assert.ok(!/×/.test(ce.metin) && ce.uyari.some((u) => /etkileşim/.test(u)));
  const cs = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp, Float64Array }; vm.createContext(cs); for (const f of ['sem-motor.js', 'sem-model.js']) vm.runInContext(read('analiz/sem/kaynak/' + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), cs);
  cs.M = cb.metin; cs.A = cr.ad; const n = vm.runInContext('(() => { const ir = SM.sozdizimiOku(M, A); return [ir.dugumler.filter((d) => d.tur === "gizil").length, ir.baglar.filter((b) => b.tur === "yol").length]; })()', cs); assert.equal(n[0], 8); assert.ok(n[1] > 30);
  const sa = read('analiz/sem/kaynak/sem-app.js'), pa = read(K + 'pls-app.js'); assert.match(sa, /stat && stat\.vars && stat\.model\) \{ try \{ const ir = SM\.sozdizimiOku\(stat\.model/); assert.match(pa, /kaynak: 'pls', model: cb\.metin, uyari: cb\.uyari/); assert.match(pa, /location\.href = '\.\.\/sem\/\?veri=stat'/);
});
t('I6 arayüz: Hesapla menüsünde regresyon, lojistik, PROCESS, GSCA; Dosya menüsünde CB-SEM; ek kartlar PLS sonucu olmadan da çizilir; Worker EK_KAYNAK ile PRC/PLSE çalıştırır', () => {
  const app = read(K + 'pls-app.js'), ck = read(K + 'pls-cikti.js'), html = read('analiz/pls/index.html');
  ["['Doğrusal regresyon…', () => regDiyalog('regresyon')]", "['Lojistik regresyon…', () => regDiyalog('lojistik')]", "['PROCESS modelleri (Hayes)…', processDiyalog]", "['GSCA…', gscaDiyalog]", "cbsemGonder]"].forEach((k) => assert.ok(app.includes(k), k));
  assert.match(app, /EK = PC\.ekKartlar\(S\.ekler\); if \(!s && !EK\.length\)/); assert.match(app, /d\.mod === "PRC" \? PRC : d\.mod === "PLSE" \? PLSE : PLSM/); assert.match(app, /PLSM_KAYNAK \+ '\\n' \+ EK_KAYNAK/);
  ["id: 'regresyon'", "id: 'lojistik'", "id: 'gsca'", 'PRC.kart(E.process)', 'Hosmer-Lemeshow'].forEach((k) => assert.ok(ck.includes(k), k)); assert.match(html, /const EK_KAYNAK = "/);
});

/* --- J: Faz 6 (uyumun bootstrap testi, örneklem büyüklüğü/güç, rapor, diyagram yayını) --- */
const GF6 = JSON.parse(read('tests/fixtures/pls-guc.json')), cC = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp, Date }; vm.createContext(cC); vm.runInContext("const DL = (s, ...v) => String.raw({ raw: s.map((q) => q) }, ...v);", cC); /* çıktı dili şablonu: Türkçe metin aynen */
vm.runInContext(read(K + 'pls-cikti.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), cC, { filename: 'pls-cikti.js' });
t('J1 güç: merkezî olmayan F (λ = f²·N) scipy/statsmodels ile 1e-10; en az N 60 durumda birebir (f² = .15, k = 3, α = .05, güç .80 → 77); ters karekök (2,486 / β)²', () => {
  let en = 0; GF6.guc.forEach((r) => { en = Math.max(en, Math.abs(PLSE.gucF(r.f2, r.k, r.N, r.alfa) - r.guc), Math.abs(r.guc - r.sm)); }); assert.ok(en < 1e-10, 'güç farkı ' + en);
  GF6.enaz.forEach((r) => assert.equal(PLSE.orneklemF(r.f2, r.k, r.alfa, r.guc).N, r.N, JSON.stringify(r))); assert.equal(PLSE.orneklemF(0.15, 3, 0.05, 0.8).N, 77);
  const tk = PLSE.tersKarekok(0.2); assert.ok(Math.abs(tk.z - 2.4865) < 1e-3); assert.equal(tk.N, 155); assert.ok(PLSE.tersKarekok(0.2, 0.05, 0.8, true).N > tk.N); assert.throws(() => PLSE.tersKarekok(0));
  const mg = PLSE.modelGuc(crTam, 0.05, 0.8); assert.equal(mg.length, 4); mg.forEach((x) => { assert.ok(x.guc > 0 && x.guc <= 1 && Math.abs(x.f2 - x.r2 / (1 - x.r2)) < 1e-12); assert.ok(x.gereken <= crTam.N || x.guc < 0.8); });
});
t('J2 uyumun bootstrap testi: dönüştürülmüş verinin korelasyonu ima edilen matrise eşit (1e-10); doğru ortak faktör modeli PLSc ile reddedilmez, eksik yollu model reddedilir; parçadan bağımsız, belirlenimci', () => {
  const rnd = PLSM.mulberry(5), nr = () => { let a = 0; while (!a) a = rnd(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rnd()); }, N = 300, cs = {}; ['a', 'b', 'c'].forEach((p) => [1, 2, 3].forEach((k) => (cs[p + k] = [])));
  for (let i = 0; i < N; i++) { const A = nr(), Bq = 0.5 * A + Math.sqrt(0.75) * nr(), C = 0.5 * Bq + Math.sqrt(0.75) * nr(); [1, 2, 3].forEach((k) => { cs['a' + k].push(0.8 * A + 0.6 * nr()); cs['b' + k].push(0.8 * Bq + 0.6 * nr()); cs['c' + k].push(0.8 * C + 0.6 * nr()); }); }
  const v = { ad: Object.keys(cs), cols: Object.values(cs) }, Y3 = ['A', 'B', 'C'].map((a) => ({ ad: a, mod: 'A', gostergeler: [1, 2, 3].map((k) => a.toLowerCase() + k) })), dog = { yapilar: Y3, yollar: [['A', 'B'], ['B', 'C']] }, yan = { yapilar: Y3, yollar: [['A', 'C']] };
  const u1 = PLSM.uyumBoot(dog, v, { tutarli: true }, { B: 120, tohum: 3 }); let md = 0; u1.donusumKor.forEach((r, i) => r.forEach((x, j) => (md = Math.max(md, Math.abs(x - u1.Sg[i][j]))))); assert.ok(md < 1e-10);
  const o1 = PLSM.uyumBootOzet([u1]), o2 = PLSM.uyumBootOzet([PLSM.uyumBoot(yan, v, { tutarli: true }, { B: 120, tohum: 3 })]), g = (o, a) => o.olcut.find((x) => x.ad === a);
  assert.ok(g(o1, 'srmr').uyumlu95 && g(o1, 'duls').uyumlu95, 'doğru model'); assert.ok(!g(o2, 'srmr').uyumlu95 && !g(o2, 'duls').uyumlu95, 'yanlış model'); o1.olcut.forEach((x) => assert.ok(x.hi95 <= x.hi99));
  const p1 = PLSM.uyumBoot(dog, v, { tutarli: true }, { B: 120, bas: 0, bit: 50, tohum: 3 }), p2 = PLSM.uyumBoot(dog, v, { tutarli: true }, { B: 120, bas: 50, bit: 120, tohum: 3 }); assert.deepEqual(PLSM.uyumBootOzet([p1, p2]).olcut, o1.olcut);
  assert.throws(() => PLSM.uyumBoot(SC, cr, {}, { B: 5 }), /desteklen|Uyum/);
});
t('J3 rapor: Word ve Excel Acadex SEM\'in yazıcısıyla (sem-rapor.js ortak; oluşturan "Acadex PLS"); APA 7 sonuç metni yalnız hesaplanan sayılardan ve rapor başında; geçerli docx (zip)', () => {
  assert.ok(B.SIRA.includes('../../sem/kaynak/sem-rapor.js')); const cR = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp, Uint8Array, Uint32Array, TextEncoder, Date }; vm.createContext(cR);
  vm.runInContext(read('analiz/sem/kaynak/sem-rapor.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), cR); cR.P = [{ tur: 'baslik', metin: 'Acadex PLS raporu' }, { tur: 'tablo', baslik: 'Yol', bas: ['', 'β'], satirlar: [['A → B', '0.512']], not: '' }];
  const z = vm.runInContext('RAPOR.docx(P, { baslik: "Acadex PLS raporu", uygulama: "Acadex PLS" })', cR), txt = Buffer.from(z).toString('latin1'); assert.equal(txt.slice(0, 2), 'PK'); assert.match(txt, /<dc:creator>Acadex PLS<\/dc:creator>/); assert.match(txt, /word\/document\.xml/);
  const app = read(K + 'pls-app.js'), ck = read(K + 'pls-cikti.js'); assert.ok(app.includes("RAPOR.docx(P, { baslik: DIL.t('Acadex PLS raporu', 'Acadex PLS report'), zaman: new Date(), dil: DIL.dil, uygulama: 'Acadex PLS', markaMod: 'pls',")); assert.match(app, /MARKA\.xlsx\('pls', /); assert.match(app, /const apa = K\.find\(\(k\) => k\.id === 'apa'\)/);
  /* APA metni: kartın içindeki her sayı sonuçta var (uydurma sayı yok) */ cC.R = crTam; const apa = vm.runInContext("PC.kartlar({ r: R, model: null, zaman: new Date(), veriAd: 'x', ayar: {} }).find((k) => k.id === 'apa')", cC); assert.ok(apa, 'APA kartı');
  const say = (apa.govde.replace(/<[^>]+>/g, ' ').match(/-?\d*\.\d{3}/g) || []).map((x) => +x), havuz = [...crTam.yollar.map((y) => y.b), ...crTam.r2.filter((x) => x !== null), ...crTam.satir.map((x) => x.yuk), ...crTam.nit.flatMap((n) => [n.alfa, n.rhoC, n.ave]), ...crTam.htmt.flat().filter((x) => x !== null)];
  say.forEach((x) => assert.ok(havuz.some((h) => Math.abs(Math.abs(h) - Math.abs(x)) < 0.0006), 'kaynağı olmayan sayı ' + x)); assert.match(apa.govde, /Anlamlılık için bootstrap çalıştırın/);
});
t('J4 diyagram yayını: PNG 1–6× (4× ≈ 300 dpi), SVG, siyah-beyaz APA paleti, saydam zemin, model/sonuç kipi; tema geçici açığa alınır ve geri gelir; menüde Word/Excel', () => {
  const tv = read(K + 'pls-tuval.js'), app = read(K + 'pls-app.js'); assert.match(tv, /function svgMetni\(o = \{\}\)/); assert.match(tv, /APA_RENK = \{ ink: '#000000'/); assert.match(tv, /o\.saydam \? ''/);
  assert.match(app, /\[4, '4× \(≈ 300 dpi, baskı\)'\]/); assert.match(app, /if \(koyu\) d\.dataset\.theme = 'light'/); assert.match(app, /finally \{ if \(koyu\) d\.dataset\.theme = 'dark'; S\.mod = mod;/);
  ["['Diyagramı yayımla (PNG / SVG, 300 dpi, APA)…', diyagramDiyalog]", "['Word raporu (.docx, APA 7)', raporDocx]", "['Excel çalışma kitabı (.xlsx)', raporXlsx]", "['Örneklem büyüklüğü ve güç…', gucDiyalog]", "['Model uyumu: bootstrap testi…', uyumBootDiyalog]"].forEach((k) => assert.ok(app.includes(k), k)); assert.ok(!/\(Faz 6\)'/.test(app));
});

/* --- K: Faz 7 (20.12.2026): kalan maddeler (PLS-POS çoklu başlangıç, CCA 8. adım, grup bazlı kestirim, PROCESS 2/3/5/59, GSCA_M) ve Türkiye araçları --- */
t('K1 GSCA_M = cSEM calculateWeightsGSCAm adımlarının bağımsız numpy çevirisi (tests/fixtures/pls-gscam.json): yük, yol, ağırlık, eşsizlik 1e-6; yakınsar; bootstrap belirlenimci', () => {
  const satir = read('tests/fixtures/pls-gscam.csv').trim().split('\n'), ad = satir[0].split(','), cols = ad.map((_, j) => satir.slice(1).map((r) => +r.split(',')[j])), v = { ad, cols };
  const m = { yapilar: ['a', 'b', 'c'].map((p) => ({ ad: p.toUpperCase(), mod: 'A', gostergeler: [1, 2, 3, 4].map((i) => p + i) })), yollar: [['A', 'B'], ['B', 'C']] }, F = JSON.parse(read('tests/fixtures/pls-gscam.json')), G = PLSE.gscam(m, v, {});
  assert.equal(G.tur, 'gscam'); assert.ok(G.yakinsadi); let en = 0;
  G.anahtar.forEach((k) => { const y = m.yapilar.findIndex((q) => q.ad === k.h), gi = y * 4 + (m.yapilar[Math.max(y, 0)].gostergeler.indexOf(k.k)), ref = k.tur === 'yol' ? F.yol[k.h === 'B' ? 0 : 1] : k.tur === 'yuk' ? F.yuk[gi] : F.agirlik[gi]; en = Math.max(en, Math.abs(k.deger - ref)); });
  G.essizlik.forEach((e, i) => (en = Math.max(en, Math.abs(e.d - F.essizlik[i])))); assert.ok(en < 1e-6, 'en büyük fark ' + en);
  const b1 = PLSE.gscam(m, v, { B: 20, tohum: 4 }), b2 = PLSE.gscam(m, v, { B: 20, tohum: 4 }); assert.deepEqual(b1.anahtar.map((k) => k.se), b2.anahtar.map((k) => k.se)); assert.ok(b1.boot.gecerli >= 18);
  const ck = read(K + 'pls-cikti.js'), app = read(K + 'pls-app.js'); assert.match(ck, /G\.tur === 'gscam'/); assert.match(ck, /Hwang, Takane ve Jung \(2017\)/); assert.match(app, /fn: g\.y/);
});
t('K2 PLS-POS çoklu başlangıç: her başlangıç tohumlu ve ayrı, seçilen çözüm en yüksek amaçlı, tek başlangıç eskisiyle aynı; diyalogda başlangıç sayısı', () => {
  const rnd = PLSM.mulberry(11), nrm = () => { let a = 0; while (!a) a = rnd(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rnd()); }, N = 240, cols = {}; ['x', 'y'].forEach((p) => [1, 2, 3].forEach((k) => (cols[p + k] = [])));
  for (let i = 0; i < N; i++) { const X = nrm(), Y = (i < N / 2 ? 0.8 : -0.4) * X + nrm() * 0.5; [1, 2, 3].forEach((k) => { cols['x' + k].push(X * 0.85 + nrm() * 0.5); cols['y' + k].push(Y * 0.85 + nrm() * 0.5); }); }
  const v = { ad: Object.keys(cols), cols: Object.values(cols) }, m = { yapilar: [{ ad: 'X', mod: 'A', gostergeler: ['x1', 'x2', 'x3'] }, { ad: 'Y', mod: 'A', gostergeler: ['y1', 'y2', 'y3'] }], yollar: [['X', 'Y']] }, sec = { K: 2, maxIter: 10, derinlik: 20, tohum: 5 };
  const Q = PLSM.plsPos(m, v, {}, Object.assign({ tekrar: 4 }, sec)); assert.equal(Q.tekrar, 4); assert.equal(Q.amaclar.length, 4); assert.equal(Q.amac, Math.max(...Q.amaclar.filter(isFinite)));
  const tek = PLSM.plsPos(m, v, {}, Object.assign({ tekrar: 1 }, sec)), Q2 = PLSM.plsPos(m, v, {}, Object.assign({ tekrar: 4 }, sec)); assert.equal(tek.amaclar.length, 1); assert.ok(Q.amac >= tek.amac - 1e-12); assert.deepEqual(Q.sinif, Q2.sinif);
  assert.match(read(K + 'pls-app.js'), /tekrar: Rr/); assert.match(read(K + 'pls-cikti.js'), /başlangıç/);
});
t('K3 PROCESS Model 2, 3, 5, 59: sem-process.json referansı (statsmodels) I5 içinde koşar; PLS ve SEM diyaloglarında Z (ikinci düzenleyici) seçimi', () => {
  const PF = JSON.parse(read('tests/fixtures/sem-process.json')), md = new Set(Object.entries(PF).filter(([k]) => k !== '_not').map(([, o]) => o.tanim.model)); [2, 3, 5, 59].forEach((n) => assert.ok(md.has(n), 'referansta yok: Model ' + n));
  const prc = read('analiz/sem/kaynak/sem-process.js'); assert.match(prc, /IKI_W = \[2, 3\]/); assert.match(prc, /ILK = \[7, 8, 58, 59\]/);
  for (const f of [K + 'pls-app.js', 'analiz/sem/kaynak/sem-app.js']) { const a = read(f); assert.match(a, /data-prc-zsat/); assert.match(a, /if \(!PRC\.MODELLER\[yeni\.model\]\.Z && yeni\.model !== 0\) calis\.z = '';/); }
});
t('K4 grup bazlı kestirim ve CCA 8. adım: grup değişkeninin her değerinde ayrı PLS kestirimi ve kart; CCA öngörü geçerliği PLSpredict Q²predict ile', () => {
  const app = read(K + 'pls-app.js'), ck = read(K + 'pls-cikti.js'); assert.match(app, /function grupDiyalog\(\)/); assert.match(app, /\['Grup bazlı kestirim…', grupDiyalog\]/); assert.match(app, /S\.sonuc\.gruplar = \{/);
  assert.match(ck, /id: 'gruplar'/); assert.match(ck, /8\. Öngörü geçerliği \(Q²predict > 0\)/);
  const a = crMod('yol'); assert.ok(a.yapilar.length >= 2); /* grup başına kestirim motorun kendisi: alt kümede aynı kestir çağrısı */ const yari = { ad: cr.ad, cols: cr.cols.map((c) => c.slice(0, 200)) }, b = PLSM.kestir(crM, yari, {}); assert.equal(b.satirIx.length <= 200, true);
});
t('K6 PROCESS genel motoru (Özel model + 9–12, 16–19, 21, 74): bağımsız statsmodels referansıyla (sem-process-ozel.json) katsayı, S.H., koşullu doğrudan etki ve bootstrap GA 1e-10; numaralı 4–8, 14, 15, 58, 59 aynı tanımla birebir; arayüz kurucusu', () => {
  const cP = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp }; vm.createContext(cP);
  for (const f of ['../../stat/kaynak/io.js', 'pls-ek.js', '../../sem/kaynak/sem-process.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), cP, { filename: f });
  cP.CSV = read('tests/fixtures/sem-process.csv'); const V = vm.runInContext(`(() => { const { rows } = IO.parseCSV(CSV, ','); const d = IO.fromMatrix(rows, { delim: ',' }); return { ad: d.vars.map((v) => v.name), cols: d.cols }; })()`, cP); cP.V = V;
  const PF = JSON.parse(read('tests/fixtures/sem-process-ozel.json')); let en = 0, tip = new Set();
  for (const [k, o] of Object.entries(PF)) { if (k === '_not') continue; cP.T = o.tanim; const s = vm.runInContext('PRC.calistir(V, T)', cP), r = o.ref; assert.equal(s.n, r.n, k); assert.ok(s.ozel);
    r.denklemler.forEach((d, j) => { assert.equal(s.denklemler[j].sat.length, d.terim.length, k + ' terim'); d.terim.forEach((tm, i) => { const q = s.denklemler[j].sat.find((x) => x.ad === tm); assert.ok(q, k + ' ' + tm); en = Math.max(en, Math.abs(q.b - d.b[i]), Math.abs(q.se - d.se[i]), Math.abs(q.p - d.p[i])); }); });
    if (r.hedef) { assert.equal(s.hedef.length, r.hedef.length, k + ' hedef'); r.hedef.forEach((h, i) => { tip.add(s.hedef[i].tur); en = Math.max(en, Math.abs(h.v - s.hedef[i].v), Math.abs(h.ll - s.hedef[i].ll), Math.abs(h.ul - s.hedef[i].ul), Math.abs(h.bootSE - s.hedef[i].bootSE)); }); }
    if (r.kosullu) r.kosullu.forEach((q, i) => (en = Math.max(en, Math.abs(q.etki - s.kosullu[i].etki), Math.abs(q.se - s.kosullu[i].se), Math.abs(q.ll - s.kosullu[i].ll)))); if (r.dogrudan) en = Math.max(en, Math.abs(r.dogrudan.b - s.dogrudan.b), Math.abs(r.dogrudan.se - s.dogrudan.se));
    assert.match(vm.runInContext('PRC.kart(PRC.calistir(V, T)).govde', cP), /Yollar ve düzenleme/); }
  assert.ok(en < 1e-10, 'en büyük fark ' + en); assert.deepEqual([...tip].sort(), ['indeks', 'kindeks', 'kosullu']);
  /* aynı tanım numaralı modellerin bağımsız referansını (sem-process.json) da verir: genel motor eski motorla aynı */
  const ES = { 4: {}, 5: { c: 'W' }, 6: 'seri', 7: { a: 'W' }, 8: { a: 'W', c: 'W' }, 14: { b: 'W' }, 15: { b: 'W', c: 'W' }, 58: { a: 'W', b: 'W' }, 59: { a: 'W', b: 'W', c: 'W' } }, PN = JSON.parse(read('tests/fixtures/sem-process.json')); let en2 = 0, say = 0;
  for (const [k, o] of Object.entries(PN)) { if (k === '_not' || !(o.tanim.model in ES)) continue; const M = o.tanim.m, sp = ES[o.tanim.model]; say++;
    cP.T = Object.assign({}, o.tanim, { model: 0, yapi: sp === 'seri' ? { a: M.map(() => ''), b: M.map(() => ''), c: '', bag: M.flatMap((_, i) => M.map((__, j) => [i, j]).filter(([a, b]) => a < b)), d: {} } : { a: M.map(() => sp.a || ''), b: M.map(() => sp.b || ''), c: sp.c || '' } }); const s = vm.runInContext('PRC.calistir(V, T)', cP), srt = (x) => [...x].sort((a, b) => a - b);
    if (o.ref.hedef) { const a = srt(o.ref.hedef.map((h) => h.v)), b = srt(s.hedef.map((h) => h.v)), c = srt(o.ref.hedef.map((h) => h.ul)), d2 = srt(s.hedef.map((h) => h.ul)); assert.equal(a.length, b.length, k); a.forEach((v, i) => (en2 = Math.max(en2, Math.abs(v - b[i]), Math.abs(c[i] - d2[i])))); }
    if (o.ref.kosullu) o.ref.kosullu.forEach((q, i) => (en2 = Math.max(en2, Math.abs(q.etki - s.kosullu[i].etki), Math.abs(q.se - s.kosullu[i].se)))); }
  assert.ok(say >= 9 && en2 < 1e-9, `${say} model, fark ${en2}`);
  assert.throws(() => vm.runInContext("PRC.calistir(V, { model: 0, x: 'X', y: 'Y', m: ['M1'], w: 'W', yapi: { a: ['X'], b: [''], c: '' } })", cP), /yalnız M → Y/);
  assert.match(vm.runInContext("PRC.ozelArayuz({}, ['M1', 'M2'])", cP), /data-oz-bag="0-1"/); assert.equal(vm.runInContext("PRC.sekil(74, null, 1)", cP), 'M = b₀ + X · Y = b₀ + X + M + MX');
  for (const f of [K + 'pls-app.js', 'analiz/sem/kaynak/sem-app.js']) { const a = read(f); assert.match(a, /yeni\.yapi = PRC\.ozelOku\(dd, t\.m\)/); assert.match(a, /PRC\.ozelArayuz\(eski \|\| \{\}, t\.m\)/); }
});
t('K7 grup bazlı kestirimde her grupta bootstrap: MGA\'nın Worker işi (tur boot) grup alt kümesinde, özet PLSM.bootOzet; grup başına bootstrap = aynı alt kümede elle koşulan bootstrap', () => {
  const app = read(K + 'pls-app.js'), ck = read(K + 'pls-cikti.js'); assert.match(app, /async function grupBoot\(/); assert.match(app, /veri: \{ tur: 'boot', model, X: Xg, w: wg, gAd: H\.gAd, ayar: pa, K, tohum: tohum \+ 7919 \* gi/); assert.match(ck, /Grup başına bootstrap/);
  const H = PLSM.hazirla(crM, cr, {}), j = H.satir.map((_, i) => i).filter((i) => i % 2 === 0), rg = PLSM.grupKestir(crM, H.X, H.gAd, H.w, {}, j), Kk = PLSM.anahtar(rg).filter((k) => k.tur === 'yol'), Xg = PLSM.altKume(H.X, j), B = 60;
  const M = PLSM.bootParca(crM, Xg, H.gAd, {}, Kk, 3, 0, B), M2 = PLSM.bootParca(crM, Xg, H.gAd, {}, Kk, 3, 0, B); assert.deepEqual(Array.from(M), Array.from(M2)); const oz = PLSM.bootOzet(Kk, Kk.map((k) => PLSM.deger(rg, k)), M, B, { alfa: 0.05 });
  oz.forEach((o, c) => { const v = Array.from({ length: B }, (_, b) => M[b * Kk.length + c]).filter(isFinite), m = v.reduce((a, x) => a + x, 0) / v.length, sd = Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)); assert.ok(Math.abs(o.ss - sd) < 1e-12 && Math.abs(o.t - o.tam / sd) < 1e-9 && o.alt <= o.ust); });
});
t('K5 Türkiye araçları PLS\'te: Veri menüsü (anket, KVKK, evren, Harman + tam eşdoğrusallık VIF), Word biçimi, ✦ Açıkla (uygulama: pls), Türkçe rehber; tam VIF = 1/(1 − R²) bağımsız regresyonla', () => {
  const app = read(K + 'pls-app.js'), TRA = require(path.join(kok, 'analiz/ortak/tr-araclar.js')); assert.ok(B.SIRA.includes('../../ortak/tr-araclar.js'));
  ["TRA.anketDiyalog(traApi)", "TRA.kvkkDiyalog(traApi, 'Acadex PLS')", "TRA.evrenDiyalog(traApi)", "TRA.harmanDiyalog(traApi", "TRA.wordAyarDiyalog(traApi)", "TRA.tamVifHtml(TRA.tamVif(S.sonuc.r.puan, S.sonuc.r.yapilar))", "TRA.rehber('pls', k.id)"].forEach((k) => assert.ok(app.includes(k), k));
  const gov = app.slice(app.indexOf('function aiGovde'), app.indexOf('async function aiAcikla')); assert.match(gov, /uygulama: 'pls'/); assert.doesNotMatch(gov, /S\.veri|cols/); assert.deepEqual([...app.matchAll(/functions\.invoke\(([^,]+)/g)].map((m) => m[1]), ['AI.FN']);
  const fn = read('supabase/functions/analiz-acikla/index.ts'); assert.match(fn, /const pls = b\.uygulama === 'pls'/); assert.match(fn, /SISTEM\(dil, sem, pls\)/); assert.match(fn, /öğretmen, sınıf, ödev ya da birine iletme lafı etme/);
  const r = crMod('yol'), V = TRA.tamVif(r.puan, r.yapilar), N = r.puan[0].length;
  r.puan.forEach((y, j) => { const xs = r.puan.filter((_, i) => i !== j), X = Array.from({ length: N }, (_, n) => [1, ...xs.map((c) => c[n])]), p = X[0].length, XtX = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, row) => s + row[a] * row[b], 0))), Xty = Array.from({ length: p }, (_, a) => X.reduce((s, row, n) => s + row[a] * y[n], 0));
    const A = XtX.map((row, i) => [...row, Xty[i]]); for (let c = 0; c < p; c++) { let q = c; for (let i = c + 1; i < p; i++) if (Math.abs(A[i][c]) > Math.abs(A[q][c])) q = i; [A[c], A[q]] = [A[q], A[c]]; for (let i = 0; i < p; i++) if (i !== c) { const f = A[i][c] / A[c][c]; for (let k = c; k <= p; k++) A[i][k] -= f * A[c][k]; } }
    const b = A.map((row, i) => row[p] / row[i]), yh = X.map((row) => row.reduce((s, x, i) => s + x * b[i], 0)), m = y.reduce((s, x) => s + x, 0) / N, r2 = 1 - y.reduce((s, x, n) => s + (x - yh[n]) ** 2, 0) / y.reduce((s, x) => s + (x - m) ** 2, 0);
    assert.ok(Math.abs(V[j].vif - 1 / (1 - r2)) < 1e-8, `${V[j].yapi}: ${V[j].vif} ≠ ${1 / (1 - r2)}`); });
});

/* --- L: Acadex tasarımlı Word ve Excel (20.12.2026; analiz/ortak/marka.js, üç modül ortak) --- */
const zipAc = (u) => { const b = Buffer.from(u), out = {}; let p = 0; while (b.readUInt32LE(p) === 0x04034b50) { const yon = b.readUInt16LE(p + 6), boy = b.readUInt32LE(p + 18), ad = b.slice(p + 30, p + 30 + b.readUInt16LE(p + 26)).toString('utf8'); assert.equal(yon & 8, 0); const v = b.slice(p + 30 + ad.length, p + 30 + ad.length + boy); out[ad] = v; p += 30 + ad.length + boy; } return out; };
const xmlDenge = (s, ad) => { const ac = (s.match(/<([a-zA-Z][\w:.]*)(?:\s[^>]*)?(?<!\/)>/g) || []).filter((t) => !t.startsWith('<?')).length, kap = (s.match(/<\/[a-zA-Z][\w:.]*>/g) || []).length; assert.equal(ac, kap, ad + ': açılış/kapanış etiketi sayısı'); };
t('L1 Word: kapak (logo, rapor adı, veri, içindekiler), üst/alt bilgi (logo, modül rengi, Sayfa X / Y), ilk sayfa üst bilgisiz; gövde APA (Times New Roman) aynı; üç modülün rengi ayrı; markasız çağrı eskisiyle aynı', () => {
  const MARKA = require(path.join(kok, 'analiz/ortak/marka.js')); for (const b of [B]) assert.ok(b.SIRA.includes('../../ortak/marka.js'));
  const c = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, String, Error, RegExp, Uint8Array, Uint32Array, TextEncoder, Date, Buffer, MARKA, DataView }; vm.createContext(c);
  vm.runInContext(read('analiz/sem/kaynak/sem-rapor.js').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c);
  c.P = [{ tur: 'baslik', metin: 'Acadex PLS raporu' }, { tur: 'altbaslik', metin: 'Yol katsayıları' }, { tur: 'tablo', baslik: 'Yol', bas: ['', 'β'], satirlar: [['A → B', '0.512']], not: '' }];
  const z = zipAc(vm.runInContext('RAPOR.docx(P, { baslik: "Acadex PLS raporu", uygulama: "Acadex PLS", markaMod: "pls", veri: "Hizmet", n: 260 })', c)), belge = z['word/document.xml'].toString('utf8');
  ['word/acadexUst.xml', 'word/acadexAlt.xml', 'word/_rels/acadexUst.xml.rels', 'word/media/acadex-logo.png'].forEach((f) => assert.ok(z[f], f)); assert.equal(z['word/media/acadex-logo.png'].slice(1, 4).toString(), 'PNG');
  assert.match(belge, /<w:titlePg\/>/); assert.match(belge, /veri hiçbir sunucuya gönderilmedi.<\/w:t><\/w:r><w:r><w:br w:type="page"\/>/); assert.match(belge, /r:embed="rIdAcadexLogo"/); assert.match(belge, />Acadex Analiz</); assert.match(belge, />01   <\/w:t>.*?>Yol katsayıları</); assert.match(belge, /w:fill="4D7C0F"/); assert.match(belge, /Times New Roman|<w:tbl>/);
  assert.match(z['word/acadexAlt.xml'].toString(), /PAGE .*NUMPAGES/); assert.match(z['word/acadexUst.xml'].toString(), /w:color="4D7C0F"/); assert.match(z['word/_rels/document.xml.rels'].toString(), /Target="acadexUst\.xml"/); assert.match(z['[Content_Types].xml'].toString(), /acadexAlt\.xml/);
  Object.entries(z).filter(([a]) => /\.(xml|rels)$/.test(a)).forEach(([a, v]) => xmlDenge(v.toString('utf8'), a));
  assert.equal((belge.match(/>Acadex PLS raporu</g) || []).length, 2, 'başlık kapakta (başlık + bilgi satırı), gövdede yinelenmez');
  const yalin = zipAc(vm.runInContext('RAPOR.docx(P, { baslik: "x" })', c)); assert.ok(!yalin['word/acadexUst.xml']); assert.doesNotMatch(yalin['word/document.xml'].toString(), /titlePg/);
  assert.deepEqual(['stat', 'sem', 'pls'].map((m) => MARKA.MOD[m].renk), ['0E7490', '6D28D9', '4D7C0F']); ['stat', 'sem', 'pls'].forEach((m) => assert.match(MARKA.word(m, {}).dosyalar.find((f) => f.ad.endsWith('acadexUst.xml')).veri, new RegExp(MARKA.MOD[m].renk)));
  const st = read('analiz/stat/kaynak/data5.js'); assert.match(st, /MARKA\.word\('stat', /); assert.match(st, /<w:sectPr>\$\{MK\.bolum\}/); assert.match(st, /MARKA\.xlsx\('stat', /); assert.match(read('analiz/sem/kaynak/sem-app.js'), /markaMod: 'sem'/);
});
t('L2 Excel: Özet kapak (logo çizimi, bilgiler, sayfalara bağlantı) + her kart bir sayfa (marka bandı, modül şeridi, sabit başlık, A4 yatay sığdırma, sayfa numaralı alt bilgi); sayılar gösterilen ondalıkla sayı; birleştirmeler ve XML geçerli', () => {
  const MARKA = require(path.join(kok, 'analiz/ortak/marka.js')), sayfalar = [{ baslik: 'Yol katsayıları', parcalar: [{ tur: 'tablo', baslik: 'Yol katsayıları (β)', bas: [[{ v: 'Yol' }, { v: 'Bootstrap', cs: 3 }], ['', 'β', 't', 'p']], satirlar: [['HK → MM', '0.512', '8.41', '< .001'], ['GV → MM', '.214', '−3.10', '.002'], ['N', 260, '12', '[0.1, 0.3]']], not: 'p iki yönlü.' }, { tur: 'paragraf', metin: 'Metin.' }] }, { baslik: 'Yol katsayıları', parcalar: [] }, { baslik: "A/B: [x]'y?", parcalar: [{ tur: 'not', metin: 'n' }] }];
  const z = zipAc(MARKA.xlsx('pls', { baslik: 'Acadex PLS raporu', veri: 'Hizmet', n: 260 }, sayfalar)), wb = z['xl/workbook.xml'].toString();
  assert.deepEqual([...wb.matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1]), ['Özet', 'Yol katsayıları', 'Yol katsayıları 2', 'A B x &apos;y'.replace('&apos;', "'")]); assert.match(wb, /_xlnm\.Print_Titles/);
  Object.entries(z).filter(([a]) => /\.(xml|rels)$/.test(a)).forEach(([a, v]) => xmlDenge(v.toString('utf8'), a)); assert.ok(z['xl/media/acadex-logo.png'] && z['xl/drawings/drawing1.xml']);
  const oz = z['xl/worksheets/sheet1.xml'].toString(); assert.match(oz, /location="'Yol katsayıları'!A1"/); assert.match(oz, /<drawing r:id="rIdLogo"\/>/); assert.match(oz, />Hizmet</);
  const s2 = z['xl/worksheets/sheet2.xml'].toString(), cell = (ref) => (s2.match(new RegExp(`<c r="${ref}" s="(\\d+)"(?: t="inlineStr")?>(?:<v>([^<]*)</v>|<is><t[^>]*>([^<]*)</t></is>)`)) || []);
  assert.match(s2, /<pane ySplit="3"/); assert.match(s2, /tabColor rgb="FF4D7C0F"/); assert.match(s2, /orientation="landscape" fitToWidth="1"/); assert.match(s2, /&amp;P \/ &amp;N/); assert.match(s2, /<mergeCell ref="B6:D6"\/>/);
  assert.equal(cell('B8')[2], '0.512'); assert.equal(cell('C9')[2], '-3.1'); assert.equal(cell('B9')[2], '0.214'); assert.equal(cell('D8')[3], '&lt; .001'); assert.equal(cell('D10')[3], '[0.1, 0.3]'); assert.equal(cell('B10')[2], '260');
  const stil = z['xl/styles.xml'].toString(), xf = [...stil.matchAll(/<xf numFmtId="(\d+)"/g)].slice(1).map((m) => +m[1]), fmt = Object.fromEntries([...stil.matchAll(/<numFmt numFmtId="(\d+)" formatCode="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  assert.equal(fmt[xf[+cell('B8')[1]]], '0.000'); assert.equal(fmt[xf[+cell('C8')[1]]], '0.00'); assert.equal(xf[+cell('B10')[1]], 1);
  assert.deepEqual(MARKA.sayiCoz('0,25', ','), { v: 0.25, bicim: '0.00' }); assert.equal(MARKA.sayiCoz('12 (5%)'), null); assert.equal(MARKA.sayiCoz('—'), null);
});

/* --- F: SmartPLS yakınlığı --- */
t('F1 SmartPLS yakınlık ölçüsü: her "var" maddesinin kod kanıtı bulunur, eksikler bir faza bağlı', () => {
  const k = JSON.parse(read('tests/fixtures/pls-kapsam.json')); let tw = 0, kw = 0, n = 0, tam = 0;
  for (const o of k.ozellik) { assert.ok([1, 2, 3].includes(o.agirlik) && o.durum >= 0 && o.durum <= 1, o.ad);
    if (o.durum > 0) { assert.ok(o.kanit, 'kanıt yok: ' + o.ad); assert.match(read(o.kanit.dosya), new RegExp(o.kanit.desen), 'kanıt bulunamadı: ' + o.ad); if (o.durum === 1) assert.ok(o.faz <= k.guncel_faz, o.ad); }
    else assert.ok(o.faz > k.guncel_faz || o.faz === 0, 'faz geçti ama yok: ' + o.ad);
    tw += o.agirlik; kw += o.agirlik * o.durum; n++; tam += o.durum; }
  const yuzde = (100 * kw) / tw, sayi = (100 * tam) / n; console.log(`    SmartPLS yakınlığı (Faz ${k.guncel_faz}): kullanım ağırlıklı %${yuzde.toFixed(1)}, özellik sayısı %${sayi.toFixed(1)} (${n} madde)`);
  assert.ok(yuzde >= 100 - 1e-9);
});

console.log(`\n${gec} geçti, ${kal} kaldı`); if (kal) process.exit(1);
