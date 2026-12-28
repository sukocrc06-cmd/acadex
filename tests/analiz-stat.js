/* ==========================================================================
   tests/analiz-stat.js — Acadex Analiz · Acadex Stat (16.12.2026)
   NEDEN VAR: acadex.com.tr/analiz yayına girdi. Acadex Stat tek dosyadır (analiz/stat/index.html) ve
   analiz/stat/kaynak/*.js'ten birlestir.js ile üretilir; elle düzenlenirse kaynak ile yayın ayrışır.
   Hesaplar tarayıcıda yapılır; yanlış bir p değeri öğrencinin tezine girer. Yapay zekâ açıklaması
   tabloda olmayan sayı yazarsa o cümle sunucuda atılmalı.
   A) Yayın: üretilen dosya kaynakla birebir, yükleme sırası, yönlendirme/başlık/Cloudflare izin listesi,
      dashboard menüsü, tanıtım sayfasının bağlantıları, ham veri sunucuya gitmez
   B) Hesap doğruluğu: çekirdek istatistikler SciPy 1.x referans değerleriyle (vm, tarayıcısız)
   C) Supabase: göç kapı satırı + ön koşul, edge function kuralları (oturum, misafir, kapı, kota, boy)
   D) Sayı bekçisi: edge function'daki saf işlevler dilimlenip koşar (typescript yoksa ATLANDI)
   F) Faz 9: Bayes faktörleri (pingouin), GEE / karma model rastgele eğim / ARIMA kesin ML (statsmodels),
      karmaşık örneklem regresyonu (statsmodels küme-sağlam × G/(G−1)), CATPCA/CATREG sayısal = PCA/OLS; girdiler tests/fixtures/analiz-stat-faz9.json
   G) Faz 10: DFA (semopy; F_min, standart yükler, faktör korelasyonu, χ² ve CFI/TLI N ölçeğinde), Lawshe kritik KGO
      (Ayre ve Scally, 2014 tablosu), söz dizimi blokları ve .sav tarih biçimi kancaları
   H) Faz 11: meta-analiz (statsmodels / SciPy REML), pivot / grafik oluşturucu / kart notu / seçili dışa aktarım / atıf kancaları
   E) Faz 7 (SPSS kapsamı): ROC, kappa, CMH/Breslow-Day, ICC, işaret, iki örneklem K-S, Dunnett = SciPy/statsmodels;
      SPSS söz dizimi çevirmeni ve arayüz kancaları yerinde
   Çalıştır: node tests/analiz-stat.js
   Not: geniş arayüz testleri (40 analiz, 3 ekran boyu, NaN taraması) geliştirme sırasında Playwright ile koşuldu;
   bu dosya Windows/macOS'ta bağımlılıksız koşan çekirdektir.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0, atla = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const K = 'analiz/stat/kaynak/';

/* --- A: yayın --- */
const B = require(path.join(kok, K, 'birlestir.js'));
t('A1 analiz/stat/index.html kaynaktan üretilmiş hâliyle birebir (elle düzenlenmemiş; değiştiysen: node analiz/stat/kaynak/birlestir.js)', () => {
  assert.ok(read('analiz/stat/index.html') === B.uret().replace(/\r\n/g, '\n'), 'analiz/stat/index.html kaynaktan farklı');
});
t('A2 yükleme sırası: istatistik çekirdeği önce, app.js en son; klasördeki her .js listede', () => {
  const S = B.SIRA; assert.equal(S[0], 'stats.js'); assert.equal(S[S.length - 1], 'app.js');
  assert.ok(S.indexOf('stats3.js') < S.indexOf('stats4.js') && S.indexOf('stats4.js') < S.indexOf('stats6a.js') && S.indexOf('stats6a.js') < S.indexOf('stats6b.js'));
  assert.ok(S.indexOf('analyses.js') < S.indexOf('analyses6.js') && S.indexOf('data5.js') < S.indexOf('analyses6.js'));
  const js = fs.readdirSync(path.join(kok, K)).filter((f) => f.endsWith('.js') && f !== 'birlestir.js').sort();
  assert.deepEqual(S.filter((f) => !f.startsWith('..')).sort(), js); assert.ok(S.indexOf('../../ortak/tr-araclar.js') < S.indexOf('ek12.js'));
});
t('A3 vercel.json: /analiz ve /analiz/stat sonuna / eklenir, /analiz/* önbelleksiz', () => {
  const v = JSON.parse(read('vercel.json'));
  for (const s of ['/analiz', '/analiz/stat']) assert.ok(v.redirects.some((r) => r.source === s && r.destination === s + '/'), s);
  assert.ok(v.headers.some((h) => h.source === '/analiz/(.*)' && h.headers.some((x) => /no-cache/.test(x.value))));
});
t('A4 Cloudflare: analiz izin listesinde, uygulama yayına girer, Node birleştiricisi girmez; _headers önbelleksiz', () => {
  const C = require(path.join(kok, 'tools/cloudflare-paketle.js'));
  assert.ok(C.KOK_KLASOR.has('analiz'));
  assert.equal(C.neden('analiz/index.html', () => read('analiz/index.html')), null);
  assert.equal(C.neden('analiz/stat/index.html', () => ''), null);
  assert.equal(C.neden('analiz/stat/kaynak/birlestir.js', () => read(K + 'birlestir.js')), 'node-betigi');
  assert.match(read('_headers'), /\/analiz\/\*\n {2}Cache-Control: no-cache/);
  assert.match(read('.vercelignore'), /\/analiz\/stat\/kaynak\/birlestir\.js/);
});
t('A5 dashboard menüsünde Acadex Analiz (side-analiz → analiz/), paket kataloğunda yok (kilitsiz)', () => {
  assert.match(read('dashboard.html'), /<li class="sidebar-item" id="side-analiz"><a href="analiz\/"/);
  assert.doesNotMatch(read('js/acadex-paketler.js'), /side-analiz/);
});
t('A6 tanıtım sayfası Stat\'a bağlanır, boş "#" bağlantı kalmaz; uygulamanın logosu tanıtıma döner', () => {
  const h = read('analiz/index.html');
  assert.ok((h.match(/href="stat\/"/g) || []).length >= 3); assert.doesNotMatch(h, /href="#"/);
  assert.match(read(K + 'sayfa.html'), /<a class="brand" href="\.\.\/"/);
});
t('A7 tarayıcı uygulaması: ham veri sunucuya gitmez (yalnız tablolar + APA), CDN yalnız yazı tipi/SheetJS/supabase-js', () => {
  const d = read(K + 'data5.js'), p = d.slice(d.indexOf('function aiPayload'), d.indexOf('const AI_HATA'));
  assert.match(p, /tablolar:/); assert.match(p, /apa:/); assert.doesNotMatch(p, /S\.ds|\.cols|DS\.get/);
  assert.match(d, /functions\.invoke\(AI\.FN/); assert.match(d, /FN: 'analiz-acikla'/); assert.match(d, /aiYukle\('\/js\/supabase-config\.js'\)/);
  const html = read('analiz/stat/index.html'), uzak = [...html.matchAll(/https:\/\/[a-z0-9.-]+/g)].map((m) => m[0]);
  /* acadex.com.tr yalnız metin olarak geçer (Faz 8 kaynakça girdisi ve paket BENIOKU'su); yükleme değildir */
  for (const u of new Set(uzak)) assert.match(u, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|^https:\/\/(www\.)?acadex\.com\.tr$|^https:\/\/schema\.org$|^https:\/\/doi\.org$/, u); /* doi.org: ISO 690 / MLA kaynakça metni (ortak/kaynakca.js); www. ve schema.org: arama başlığı (tools/analiz-tanit.js), yükleme değil */
  assert.doesNotMatch(html, /(src|href)=["'`]https:\/\/acadex\.com\.tr/);
});

/* --- B: hesap doğruluğu (SciPy referansları, 16.12.2026) --- */
const ctx = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['stats.js', 'stats2.js', 'stats3.js', 'stats4.js', 'stats6a.js', 'stats6b.js', 'stats7.js', 'stats9.js', 'stats10.js', 'stats11.js']) vm.runInContext(read(K + f).replace("if (typeof module !== 'undefined') module.exports = ST;", ''), ctx, { filename: f });
const R = (e) => vm.runInContext(e, ctx);
const yakin = (a, b, tol, ad) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${ad}: ${a} ≠ ${b}`);
ctx.a = [12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8, 13.3, 12.2, 15.6]; ctx.b = [10.4, 11.9, 12.8, 10.1, 11.2, 13.0, 10.8, 11.5, 12.1, 10.9, 11.7];
ctx.g = [[4.2, 5.1, 3.9, 4.8, 5.5], [6.1, 5.8, 6.9, 7.2, 6.5], [5.0, 4.6, 5.9, 5.3, 4.9]];
t('B1 bağımsız t (Student + Welch) = scipy.stats.ttest_ind', () => {
  const r = R('ST.ttestInd(a,b)');
  yakin(r.pooled.t, 4.143816631442372, 1e-9, 't'); yakin(r.pooled.p, 0.0005517033045521348, 1e-7, 'p');
  yakin(r.welch.t, 4.067177313597743, 1e-9, 'welch t'); yakin(r.welch.p, 0.0009378361797122902, 1e-7, 'welch p');
});
t('B2 Pearson / Spearman = scipy.stats.pearsonr / spearmanr', () => {
  const r = R('ST.pearson([1,2,3,4,5,6,7,8,9,10],[2.1,3.9,6.2,7.8,10.1,12.2,13.8,16.1,18.3,19.7])');
  yakin(r.r, 0.9994332791110785, 1e-12, 'r'); yakin(r.p, 4.5098236631226265e-13, 1e-3, 'p');
  const s = R('ST.spearman([1,2,3,4,5,6,7,8,9,10],[3,1,4,2,6,5,8,7,10,9])');
  yakin(s.r, 0.9030303030303028, 1e-12, 'rho'); yakin(s.p, 0.0003436121977632824, 1e-6, 'p');
});
t('B3 ki-kare (düzeltmesiz) = scipy.stats.chi2_contingency(correction=False)', () => {
  const r = R('ST.chiSquareTests([[20,15,5],[10,25,15]])'); yakin(r.chi, 9.843750000000002, 1e-12, 'χ²'); yakin(r.pChi, 0.007285457798938984, 1e-9, 'p'); assert.equal(r.df, 2);
});
t('B4 tek yönlü ANOVA ve Kruskal-Wallis = scipy f_oneway / kruskal', () => {
  const r = R('ST.anova1(g)'); yakin(r.F, 13.301107754279954, 1e-10, 'F'); yakin(r.p, 0.0009024311761462166, 1e-8, 'p');
  const k = R('ST.kruskal(g)'); yakin(k.H, 9.14, 1e-12, 'H'); yakin(k.p, 0.010357959717613692, 1e-9, 'p');
});
t('B5 Shapiro-Wilk (Royston) ve Mann-Whitney (asimptotik, bağ düzeltmeli) = scipy', () => {
  const w = R('ST.shapiroWilk(a.concat(b))'); yakin(w.W, 0.956404298931291, 1e-9, 'W'); yakin(w.p, 0.4468617228737885, 1e-6, 'p');
  const m = R('ST.mannWhitney(a,b)'); assert.equal(m.U, 10.5); yakin(m.p, 0.001720806623909595, 1e-8, 'p');
});
t('B6 dağılım fonksiyonları: t, χ², F kuyrukları ve normal ters = scipy', () => {
  yakin(2 * (1 - R('ST.pt(2.1,15)')), 0.053055256152042776, 1e-9, 'pt'); yakin(R('ST.pchisqUpper(7.3,3)'), 0.06292623645904312, 1e-9, 'χ²');
  yakin(R('ST.pfUpper(3.4,2,27)'), 0.04819870417887412, 1e-9, 'F'); yakin(R('ST.qnorm(.975)'), 1.959963984540054, 1e-9, 'z');
});
t('B7 güç analizi: d = .5, α = .05 çift yönlü, %80 güç → grup başına 64 (Power Analysis ile aynı)', () => {
  const n = R('ST.solveN(n => ST.power.tInd(.5, n, n, .05, 2), .8, 2)'); assert.equal(n, 64);
  yakin(R('ST.power.tInd(.5,64,64,.05,2)'), 0.8014596, 1e-5, 'güç');
});

/* --- E: Faz 7 — SPSS kapsamı (referans: scipy 1.x / statsmodels 0.14, 16.12.2026) --- */
t('E1 ROC AUC = Mann-Whitney U/(n1·n2); Cohen kappa + ASE1/ASE0 = statsmodels cohens_kappa', () => {
  yakin(R('ST.roc([7.1,6.4,8.2,5.9,7.7,6.8,9.0,5.5,7.3,6.1],[5.2,6.0,4.8,5.7,6.6,4.9,5.4,6.2,5.0,7.0,5.8]).auc'), 0.8545454545454545, 1e-12, 'AUC');
  const k = R('ST.kappa([[20,5,2],[4,15,6],[1,3,18]])'); yakin(k.k, 0.574712643678161, 1e-12, 'κ'); yakin(k.ase1, 0.07814648514985925, 1e-9, 'ASE1'); yakin(k.ase0, 0.08188833523016167, 1e-9, 'ASE0');
});
t('E2 Mantel-Haenszel ortak OR + %95 GA, MH χ² (düzeltmeli), Breslow-Day = statsmodels StratifiedTable', () => {
  const r = R('ST.cmh([[[12,8],[6,14]],[[9,11],[5,15]],[[15,5],[10,10]]])');
  yakin(r.or, 2.96078431372549, 1e-10, 'OR'); yakin(r.lo, 1.374910683016406, 1e-8, 'alt'); yakin(r.hi, 6.3758641638966145, 1e-8, 'üst');
  yakin(r.mh, 6.734801762114538, 1e-9, 'MH'); yakin(r.pMH, 0.009454973875033357, 1e-8, 'p'); yakin(r.bd, 0.13820906551612427, 1e-6, 'BD'); yakin(r.pBD, 0.9332291219652585, 1e-6, 'p BD');
});
t('E3 ICC (McGraw-Wong): tek yönlü, iki yönlü rastgele mutlak, karma tutarlılık tek/ortalama', () => {
  ctx.M = [[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8], [7, 1, 2, 6], [10, 5, 6, 9], [6, 2, 4, 7]];
  yakin(R("ST.icc(M,'mixed','consistency').single.v"), 0.7148407148407154, 1e-12, 'ICC(3,1)'); yakin(R("ST.icc(M,'mixed','consistency').avg.v"), 0.9093155423770697, 1e-12, 'ICC(3,k)');
  yakin(R("ST.icc(M,'random','absolute').single.v"), 0.2897637795275592, 1e-12, 'ICC(2,1)'); yakin(R("ST.icc(M,'oneway').single.v"), 0.16574176840547553, 1e-12, 'ICC(1)');
});
t('E4 işaret testi (kesin binom), iki örneklem K-S (Kolmogorov asimptotik), Dunnett (ilk grup kontrol) = scipy', () => {
  const s = R('ST.signTest([5,7,6,8,4,9,7,6,8,5,7,6],[6,7,8,9,5,8,9,7,9,6,8,8])'); assert.equal(s.pos + s.neg, 11); yakin(s.pEx, 0.01171875, 1e-12, 'p kesin');
  const k = R('ST.ks2([1.2,2.3,2.9,3.1,4.0,4.4,5.2,6.1],[2.0,3.5,3.8,4.6,5.5,6.0,6.6,7.1,7.9])'); yakin(k.D, 0.4305555555555556, 1e-12, 'D'); yakin(k.p, 0.4122401689915279, 1e-6, 'p');
  const d = R("ST.postHoc(g,'dunnett',.05,'first')"); const p = (i) => d.find((x) => (x.i === 0 && x.j === i) || (x.j === 0 && x.i === i)).p;
  yakin(p(1), 0.00060125, 2e-3, 'Dunnett 1'); yakin(p(2), 0.40104142, 2e-3, 'Dunnett 2');
});
t('E5 arayüz: SPSS söz dizimi çevirmeni runScript içinde, geri al kancası changed() içinde, çıktı düzenlemeleri dışa aktarımda', () => {
  const ek = read(K + 'ek7.js'), d5 = read(K + 'data5.js'), app = read(K + 'app.js');
  for (const k of ['FREQUENCIES', 'CROSSTABS', 'T-TEST', 'ONEWAY', 'REGRESSION', 'NPAR TESTS', 'RELIABILITY', 'GLM', 'RECODE', 'VALUE LABELS', 'SELECT IF']) assert.ok(ek.includes("basla('" + k + "')"), k);
  assert.match(d5, /SPSS\.mi\(text\)/); assert.match(d5, /SPSS\.yurut\(/); assert.match(app, /GERI\.kaydet\(\); persist\(\)/); assert.match(app, /GERI\.basla\(\)/);
  assert.match(d5, /EK\.duzen\(o, b0, k\); if \(b\.gizli\) continue;/); assert.match(app, /dz: o\.dz/);
});
t('E6 dosya seçici: girdi belgeye eklenir (şablon içeriğindeki girdi "Dosya seç" penceresini açmıyordu); h() düğümü belgeye alır', () => {
  const app = read(K + 'app.js'), d5 = read(K + 'data5.js');
  assert.match(app, /return document\.adoptNode\(t\.content\.firstElementChild\)/); assert.match(app, /function dosyaSec\(accept, cb\) \{[^\n]*document\.body\.appendChild\(i\)/);
  for (const [ad, s] of [['app.js', app], ['data5.js', d5]]) assert.doesNotMatch(s, /h\(['`"]<input type="file"/, ad);
});

t('E7 Faz 8: denetçi runOut içinde, kartta ve Rapor menüsünde; bulgular/yöntem/paket bağlı; kaynakçada atıf yapılan her eser var; Türkçe ek', () => {
  const ek = read(K + 'ek8.js'), app = read(K + 'app.js');
  assert.match(app, /o\.denet = DENET\.calistir\(o\)/); assert.match(app, /\$\{DENET\.html\(o\)\}/); for (const f of ['dlgBulgular', 'dlgYontem', 'dlgDenetim', 'reproPaket']) assert.ok(app.includes(f + '()'), f);
  for (const a of ['tind', 'anova', 'corr', 'linreg', 'logit', 'crosstab', 'reliab', 'efa']) assert.match(ek, new RegExp('DK\\.' + a + ' = '), a);
  const atif = [...ek.matchAll(/cite\(([^)]*)\)/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().replace(/'/g, ''))), kay = ek.slice(ek.indexOf('const KAYNAK'));
  for (const k of new Set(atif)) assert.ok(new RegExp('(\\n  |get )' + k + '\\b').test(kay), 'kaynakçada yok: ' + k);
  const c = {}; vm.createContext(c); vm.runInContext(ek.slice(ek.indexOf('  ek(no) {'), ek.indexOf('  p: v =>')).replace('  ek(no) {', 'this.ek = function (no) {').replace(/\},\s*$/, '};'), c);
  assert.equal(c.ek('4.1'), "4.1'de"); assert.equal(c.ek('3'), "3'te"); assert.equal(c.ek('4.6'), "4.6'da"); assert.equal(c.ek('40'), "40'ta"); assert.equal(c.ek('4.10'), "4.10'da");
});

/* --- F: Faz 9 (girdi ve referanslar tests/fixtures/analiz-stat-faz9.json) --- */
const F9 = JSON.parse(fs.readFileSync(path.join(kok, 'tests/fixtures/analiz-stat-faz9.json'), 'utf8')); ctx.F9 = F9;
const dizi = (a, b, tol, ad) => a.forEach((v, i) => yakin(v, b[i], tol, `${ad}[${i}]`));
t('F1 Bayes faktörü: JZS t (bağımsız, tek örneklem), Ly korelasyonu (4 durum, 10²⁰\'ye kadar), ANOVA k = 2 ≡ t (r = 1/2 ↔ √2/2) = pingouin', () => {
  yakin(R('ST.bfT(F9.bft.t, 25, 22)'), 4.161493240055369, 1e-7, 'BF t (yüksek doğruluk)'); yakin(R('ST.bfT(F9.bft.t, 25, 22)'), F9.bft.bf, 1e-4, 'BF t (pingouin)'); yakin(R('ST.bfT(F9.bft1.t, 18)'), F9.bft1.bf, 1e-4, 'BF t1');
  F9.bfr.forEach((x, i) => yakin(R(`ST.bfCor(F9.bfr[${i}].r, F9.bfr[${i}].n)`), x.bf, 1e-8, 'BF r ' + x.r)); yakin(R('ST.bfAnova([F9.bft.a, F9.bft.b], .5)'), R('ST.bfT(F9.bft.t, 25, 22)'), 1e-6, 'BF ANOVA k=2');
  assert.ok(R('ST.bfTablo([[30,10],[10,30]])') > 100 && R('ST.bfTablo([[20,20],[20,20]])') < 1, 'çapraz tablo BF yönü');
});
t('F2 GEE: normal/binom/Poisson × bağımsız/değiştirilebilir; katsayı, sağlam ve model tabanlı SH, α = statsmodels', () => {
  for (const [fam, col] of [['gaussian', 'yg'], ['binomial', 'yb'], ['poisson', 'yp']]) for (const cs of ['ind', 'exch']) { const r = R(`ST.gee(F9.gee.${col}, F9.gee.x.map(v=>[v]), ['x'], F9.gee.g, '${fam}', '${cs}')`), ref = F9.gee.ref[fam + '_' + cs];
    dizi(r.coefs.map((c) => c.b), ref.b, 1e-6, fam + cs + ' b'); dizi(r.coefs.map((c) => c.seR), ref.se, 1e-5, fam + cs + ' seR'); dizi(r.coefs.map((c) => c.seM), ref.seN, 1e-5, fam + cs + ' seM'); if (cs === 'exch') yakin(r.alpha, ref.alpha, 1e-6, 'α'); }
});
t('F3 karma model rastgele kesişim + eğim (REML; yapılandırılmamış ve VC) = statsmodels MixedLM', () => {
  let m = R("ST.mixedRS(F9.mix.y, F9.mix.x.map(v=>[v]), ['x'], F9.mix.g, F9.mix.x, 'un')"); dizi(m.coefs.map((c) => c.b), F9.mix.fe, 1e-5, 'β'); dizi(m.coefs.map((c) => c.se), F9.mix.bse.slice(0, 2), 1e-3, 'SH');
  dizi([m.D[0][0], m.D[0][1], m.D[1][1], m.s2], [F9.mix.cov[0][0], F9.mix.cov[0][1], F9.mix.cov[1][1], F9.mix.scale], 1e-3, 'D, σ²');
  m = R("ST.mixedRS(F9.mix.y, F9.mix.x.map(v=>[v]), ['x'], F9.mix.g, F9.mix.x, 'vc')"); dizi(m.coefs.map((c) => c.b), F9.mixvc.fe, 1e-5, 'β vc'); dizi([m.D[0][0], m.D[1][1], m.s2], [F9.mixvc.cov[0][0], F9.mixvc.cov[1][1], F9.mixvc.scale], 1e-3, 'vc');
});
t('F4 ARIMA kesin ML: (2,0,1) sabitli ve (1,1,1) sabitsiz; log olabilirlik, katsayılar (MA SPSS işaretli), öngörü = statsmodels', () => {
  let a = R('ST.arimaML(F9.arima.y, 2, 0, 1, 3, true)'); yakin(a.ll, F9.arima.llf, 1e-8, 'll'); dizi(a.P, [F9.arima.p[0], F9.arima.p[1], F9.arima.p[2], -F9.arima.p[3]], 1e-4, 'φθ');
  a = R('ST.arimaML(F9.arima.y2, 1, 1, 1, 3, false)'); yakin(a.ll, F9.arima.llf2, 1e-8, 'll2'); dizi(a.P, [F9.arima.p2[0], -F9.arima.p2[1]], 1e-4, 'φθ2'); dizi(a.fc, F9.arima.fc2, 1e-4, 'öngörü');
});
t('F5 karmaşık örneklem: ağırlıklı oran ortalaması SH (Taylor) ve regresyon SH = küme-sağlam × √(G/(G−1)); CATPCA/CATREG sayısal = PCA/OLS', () => {
  const m = R('ST.csOrt(F9.gee.yg, F9.cs.w, null, F9.gee.g)'); yakin(m.m, F9.csm.m, 1e-12, 'ort'); yakin(m.se, F9.csm.se, 1e-10, 'SH');
  const r = R("ST.csReg(F9.gee.yg, F9.gee.x.map(v=>[v]), ['x'], F9.cs.w, null, F9.gee.g)"); dizi(r.coefs.map((c) => c.b), F9.cs.b, 1e-9, 'B'); dizi(r.coefs.map((c) => c.se), F9.cs.se.map((v) => v * Math.sqrt(15 / 14)), 1e-8, 'SH');
  ctx.Hc = F9.pca.H[0].map((_, j) => { const c = [...new Set(F9.pca.H.map((r) => r[j]))].sort((x, y) => x - y); return F9.pca.H.map((r) => c.indexOf(r[j])); }); ctx.Kc = F9.pca.H[0].map((_, j) => [...new Set(F9.pca.H.map((r) => r[j]))].sort((x, y) => x - y));
  dizi(R("ST.catpca(Hc, Kc, ['numeric','numeric','numeric','numeric','numeric'], 2).lam"), F9.pca.ev.slice(0, 2), 1e-8, 'λ');
  const c = R("ST.catreg(Hc[0], Kc[0], 'numeric', Hc.slice(1), Kc.slice(1), ['numeric','numeric','numeric','numeric'])"); dizi(c.coefs.map((x) => x.b), F9.catreg.beta, 1e-8, 'β'); yakin(c.r2, F9.catreg.r2, 1e-9, 'R²');
  const o = R("ST.catreg(Hc[0], Kc[0], 'ordinal', Hc.slice(1), Kc.slice(1), ['ordinal','ordinal','nominal','ordinal'])"); assert.ok(o.r2 >= c.r2 - 1e-9, 'optimal ölçekleme R² sayısaldan küçük olamaz');
});

/* --- G: Faz 10 --- */
t('G1 DFA (2 faktör, 8 madde; hata kovaryanslı model): F_min ≤ semopy, standart yükler ve faktör korelasyonu, χ²/CFI/TLI (N ölçeğinde) = semopy', () => {
  const X = F9.cfa.X, N = X.length, p = X[0].length, m = X[0].map((_, j) => X.reduce((s, r) => s + r[j], 0) / N); ctx.S10 = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, r) => s + (r[a] - m[a]) * (r[b] - m[b]), 0) / (N - 1))); ctx.N10 = N;
  const c = R('ST.cfa(S10, N10, { F: [[0,1,2,3],[4,5,6,7]] })'); assert.ok(c.conv, 'yakınsama'); assert.ok(c.F <= F9.cfa.fun + 1e-9, `F ${c.F} > semopy ${F9.cfa.fun}`); yakin(c.F, F9.cfa.fun, 1e-4, 'F');
  dizi(c.std.slice(0, 8), F9.cfa.stdl, 2e-3, 'β'); yakin(c.std[16], F9.cfa.fcor, 1e-3, 'φ'); assert.equal(c.df, 19);
  const chiN = N * c.F, chiBN = c.chiB / (N - 1) * N; yakin(chiN, F9.cfa.chi2, 1e-4, 'χ²'); yakin(chiBN, F9.cfa.chi2b, 1e-6, 'χ² taban');
  yakin(1 - Math.max(chiN - c.df, 0) / Math.max(chiBN - c.dfB, chiN - c.df), F9.cfa.cfi, 1e-5, 'CFI'); yakin(((chiBN / c.dfB) - (chiN / c.df)) / ((chiBN / c.dfB) - 1), F9.cfa.tli, 1e-5, 'TLI');
  const c2 = R('ST.cfa(S10, N10, { F: [[0,1,2,3],[4,5,6,7]], hk: [[5,6]] })'); assert.ok(c2.F <= F9.cfa.fun2 + 1e-9, 'F2'); dizi(c2.std.slice(0, 8), F9.cfa.stdl2, 2e-3, 'β2');
  const mi = c.MI.find((x) => x.t === 'c' && x.i === 5 && x.j === 6); assert.ok(mi && mi.mi > 3.84 && Math.abs(mi.mi - (N - 1) * (c.F - c2.F)) < 2, 'MI ≈ Δχ²');
});
t('G2 Lawshe kritik KGO (tek yönlü α = .05, kesin binom) = Ayre ve Scally (2014) tablosu; KGO formülü', () => {
  for (const [n, v] of [[5, 1], [7, 1], [8, .75], [9, .778], [10, .8], [11, .636], [12, .667], [15, .6], [20, .5], [30, .333], [40, .3]]) yakin(R(`ST.kgoKritik(${n}).kgo`), v, 1.5e-3, 'N=' + n);
  yakin(R('ST.kgo([[1,1,1,2,1,3,1,1,1,1]])[0].kgo'), .6, 1e-12, 'KGO');
});
t('G3 söz dizimi blokları (DO IF, LOOP, DO REPEAT, VECTOR) ve yeni komutlar (COUNT, AGGREGATE, VARSTOCASES, CASESTOVARS) çeviride; .sav tarih biçimi okunur ve DATE11 yazılır', () => {
  const ek = read(K + 'ek7.js'), io = read(K + 'io.js'), d5 = read(K + 'data5.js');
  for (const k of ['DO\\s+IF', 'LOOP', 'DO\\s+REPEAT', 'VECTOR']) assert.ok(ek.includes(`/^${k}\\b/i.test(st)`), k);
  for (const k of ['COUNT', 'AGGREGATE', 'VARSTOCASES', 'CASESTOVARS', 'NUMERIC']) assert.ok(ek.includes(`basla('${k}')`), k);
  assert.match(io, /v\.fmt = 'tarih'/); assert.match(read('analiz/ortak/sav-yaz.js'), /v\.fmt === 'tarih' \? \(20 << 16\) \| \(11 << 8\)/); assert.match(d5, /GERI\.kaydet\(\)/);
});

/* --- H: Faz 11 --- */
t('H1 meta-analiz: Hedges g = statsmodels; FE, DL, PM (τ², μ, SH, Q, I²) = combine_effects; REML ve Knapp-Hartung = SciPy; Egger = OLS; meta-regresyon REML', () => {
  const M = F9.meta; ctx.MA = M; const es = R('MA.m1.map((_, i) => ST.esSMD(MA.m1[i], MA.s1[i], MA.n1[i], MA.m2[i], MA.s2[i], MA.n2[i]))'); dizi(es.map((e) => e.y), M.g, 1e-12, 'g'); ctx.my = es.map((e) => e.y); ctx.mv = es.map((e) => e.v);
  for (const k of ['DL', 'PM']) { const r = R(`ST.meta(my, mv, { yontem: '${k}' })`); yakin(r.t2, M[k].tau2, 1e-8, k + ' τ²'); yakin(r.mu, M[k].mu, 1e-9, k + ' μ'); yakin(r.se, M[k].se, 1e-8, k + ' SH'); yakin(r.Q, M[k].q, 1e-10, 'Q'); yakin(r.I2, M[k].i2, 1e-10, 'I²'); }
  const fe = R("ST.meta(my, mv, { yontem: 'FE' })"); yakin(fe.mu, M.DL.muFE, 1e-12, 'FE μ'); yakin(fe.se, M.DL.seFE, 1e-12, 'FE SH');
  const re = R("ST.meta(my, mv, { yontem: 'REML' })"); yakin(re.t2, M.REML.tau2, 1e-6, 'REML τ²'); yakin(re.mu, M.REML.mu, 1e-8, 'REML μ'); yakin(R("ST.meta(my, mv, { yontem: 'REML', kh: true })").se, M.REML.seKH, 1e-8, 'KH SH');
  const eg = R('ST.egger(my, mv)'); yakin(eg.b0, M.egger.b0, 1e-10, 'Egger'); yakin(eg.p, M.egger.p, 1e-8, 'Egger p');
  ctx.mx = M.mreg.x; const mr = R("ST.metaReg(my, mv, mx.map(a => [a]), ['x'])"); yakin(mr.t2, M.mreg.tau2, 1e-6, 'MR τ²'); dizi(mr.coefs.map((c) => c.b), M.mreg.b, 1e-8, 'MR b'); dizi(mr.coefs.map((c) => c.se), M.mreg.se, 1e-7, 'MR SH');
  const tf = R('ST.kirpDoldur([.9, .8, .75, .6, .55, .5, .45, .42, .4, .35, .3], [.45, .4, .38, .3, .28, .22, .2, .15, .12, .1, .08].map(s => s * s))'); assert.ok(tf.k0 > 0 && tf.taraf === 'sol' && tf.mu < .5, 'kırp-doldur asimetrik veride sola ekler');
  const or = R('ST.esOR(0, 25, 4, 21)'); yakin(or.y, Math.log(.5 * 21.5 / (25.5 * 4.5)), 1e-12, 'OR sıfır hücre'); yakin(R('ST.esCor(.3, 50)').v, 1 / 47, 1e-15, 'Fisher z');
});
t('H2 arayüz: pivot tepsisi ve dışa aktarım dönüşümü, grafik oluşturucu, kart notu (Word\'e), çıktı ağacında sıralama/seçim, Yardım menüsü (atıf, doğrulama raporu)', () => {
  const app = read(K + 'app.js'), ek = read(K + 'ek11.js'), d5 = read(K + 'data5.js'), an = read(K + 'analyses11.js');
  assert.match(app, /PIV\.tepsi\(o, b0, k\)/); assert.match(app, /PIV\.bagla\(o, el\); NOT8\.bagla\(o, el\)/); assert.match(ek, /if \(b && b\.t === 'pivot'\) \{ const t = PIV\.tablo/); assert.match(d5, /if \(o\.not\) body \+= para/);
  for (const f of ['seciliWord', 'seciliYazdir', 'dlgAtif', 'dlgDogrulama', 'dlgKisayol']) assert.ok(app.includes(f + '()'), f); for (const a of ['meta_es', 'meta_smd', 'meta_kor', 'meta_or', 'pivot', 'gb']) assert.ok(app.includes(`openAnalysis('${a}')`), a);
  assert.match(an, /AN\.gb = \{/); assert.match(app, /not: o\.not/);
});

/* --- C: Supabase --- */
const fn = read('supabase/functions/analiz-acikla/index.ts');
const goc = fs.readdirSync(path.join(kok, 'supabase/migrations')).filter((f) => /analiz/.test(f));
t('C1 göç: site_settings.analiz_ai kapı satırı (on conflict do nothing) + acadia_kota_al ön koşul denetimi', () => {
  assert.equal(goc.length, 1); const s = read('supabase/migrations/' + goc[0]);
  assert.match(s, /'analiz_ai', '\{"acik": true, "gunluk": 40\}'::jsonb/); assert.match(s, /on conflict \(key\) do nothing/);
  assert.match(s, /to_regprocedure\('public\.acadia_kota_al\(text, integer\)'\) is null/);
});
t('C2 edge function: oturum (401), misafir (403), kapı satırı yoksa kapalı (503), kota (429), boy sınırı (413)', () => {
  assert.match(fn, /if \(!auth\) return json\(\{ error: 'Oturum yok\.' \}, 401\)/);
  assert.match(fn, /is_anonymous\) return json\(\{ error: 'Misafir oturumu\.' \}, 403\)/);
  assert.match(fn, /if \(A\.acik !== true\) return json\(\{ error: 'Kapalı\.' \}, 503\)/);
  assert.match(fn, /acadia_kota_al', \{ p_ozellik: 'analiz_acikla'/); assert.match(fn, /kalan === -1\) return json\(\{ error: 'Günlük hak doldu\.' \}, 429\)/);
  assert.match(fn, /ham\.length > GOVDE_MAX\) return json\(\{ error: 'Girdi çok büyük\.' \}, 413\)/);
});
t('C3 edge function: yanıt sayı bekçisinden geçer; günlüğe kullanıcı metni yazılmaz; istemcinin hata eşlemesi aynı kodlar', () => {
  assert.match(fn, /const s = sayiBekci\(ham2, metin\)/); assert.match(fn, /return json\(\{ text: s\.text, kesilen: s\.kesilen, kalan \}\)/);
  for (const m of fn.matchAll(/console\.(log|warn|error)\(([^\n]*)/g)) assert.doesNotMatch(m[2], /metin\)|ham2|apa\b|analiz\)/, m[0]);
  const d = read(K + 'data5.js'); for (const k of [401, 403, 429, 503, 413]) assert.match(d, new RegExp(k + ': \''));
});

/* --- D: sayı bekçisi (saf işlevler, TS → JS) --- */
let ts = null; try { ts = require(require.resolve('typescript', { paths: [kok, process.cwd()] })); } catch (_e) { ts = null; }
if (!ts) { atla++; console.log('  ATLANDI D (typescript yok: npm install --no-save typescript@5)'); }
else {
  const dilim = fn.slice(fn.indexOf('/* SAYI başı'), fn.indexOf('/* SAYI sonu */'));
  const js = ts.transpileModule(dilim, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const D = {}; vm.createContext(D); vm.runInContext(js + '\nthis.sayiBekci = sayiBekci; this.sayiOku = sayiOku;', D);
  const kaynak = 'TABLO: Bağımsız Örneklem t-Testi\nt | sd | p\n4.144 | 19 | <.001\nOrtalama 13.59 ve 11.49; Cohen d = 2.10\nAPA: t(19) = 4.14, p < .001';
  t('D1 tablodaki sayılar (farklı yazım: 4,14 / 13,59 / ,001) geçer; küçük tam sayı ve eşikler serbest', () => {
    const r = D.sayiBekci('Gruplar arasında anlamlı fark var, t(19) = 4,14. Ortalamalar 13,59 ve 11,49. İki grup karşılaştırıldı; p değeri ,05 eşiğinin altında.', kaynak);
    assert.equal(r.kesilen, 0); assert.match(r.text, /13,59/);
  });
  t('D2 tabloda olmayan sayı içeren cümle atılır, ötekiler kalır', () => {
    const r = D.sayiBekci('Etki büyüklüğü d = 2,10 ile büyüktür. Güç yaklaşık 0,87 olarak hesaplanır. Sonuç anlamlıdır.', kaynak);
    assert.equal(r.kesilen, 1); assert.doesNotMatch(r.text, /0,87/); assert.match(r.text, /Sonuç anlamlıdır/);
  });
  t('D3 madde işaretli satırlar ayrı ayrı denetlenir; binlik ayraç ve yüzde ↔ oran eşleşir', () => {
    const r = D.sayiBekci('- Örneklem 1.240 kişidir.\n- Kadınların oranı %62,5.\n- Ortalama 77,7 puandır.', 'N = 1240; oran 0.625; ortalama 71.2');
    assert.equal(r.kesilen, 1); assert.match(r.text, /1\.240/); assert.match(r.text, /%62,5/); assert.doesNotMatch(r.text, /77,7/);
  });
}

/* --- T: Türkiye araçları (20.12.2026; analiz/ortak/tr-araclar.js, Stat + SEM + PLS ortak) --- */
const TRA = require(path.join(kok, 'analiz/ortak/tr-araclar.js'));
t('T1 KVKK: T.C. kimlik no denetim haneleriyle (yanlış hane reddedilir), telefon/e-posta/ad sütunları bulunur; sil/maskele/takma kod; beyan metni', () => {
  assert.ok(TRA.tcGecerli('10000000146')); assert.ok(!TRA.tcGecerli('10000000147')); assert.ok(!TRA.tcGecerli('01234567890')); assert.ok(!TRA.tcGecerli('1000000014'));
  const ds = { vars: [{ name: 'Adınız Soyadınız' }, { name: 'kimlik' }, { name: 'tel' }, { name: 'mail' }, { name: 'puan', type: 'numeric' }], cols: [['Ali Veli', 'Ayşe Kaya', 'Can Er'], ['10000000146', '10000000146', '10000000146'], ['0532 111 22 33', '05321112234', '+90 532 111 22 35'], ['a@b.com', 'c@d.org', 'e@f.net'], [1, 2, 3]] };
  assert.deepEqual(TRA.kvkkTara(ds).map((b) => b.tur), ['ad', 'tc', 'telefon', 'eposta']);
  const r = TRA.kvkkUygula(ds, [{ i: 0, islem: 'kodla' }, { i: 1, islem: 'sil' }, { i: 2, islem: 'maskele' }]); assert.deepEqual(r.vars.map((v) => v.name), ['Adınız Soyadınız', 'tel', 'mail', 'puan']); assert.deepEqual(r.cols[0], ['K0001', 'K0002', 'K0003']); assert.ok(r.cols[1].every((x) => x.includes('•'))); assert.deepEqual(ds.cols[0][0], 'Ali Veli');
  const b = TRA.kvkkBeyan(r.ozet); assert.match(b, /6698 sayılı/); assert.match(b, /kimlik belirleyici alanlar \(kimlik\)/); assert.match(b, /sunucuya aktarılmamış/);
});
t('T2 anket: Google Forms zaman damgası ve kişisel sütun çıkar, ızgara başlığı kısa koda, Türkçe Likert sayıya (değer etiketleriyle); ön ekli sayı; bilinmeyen etiket dönüşmez', () => {
  const ds = { vars: [{ name: 'Zaman damgası' }, { name: 'E-posta adresi' }, { name: 'İş Doyumu [İşimi severim]' }, { name: 'İş Doyumu [İşim bana anlam katar]' }, { name: 'Sıklık' }, { name: 'Görüş' }], cols: [['1', '2'], ['a@b.com', 'c@d.org'], ['Kesinlikle katılıyorum', 'Katılmıyorum'], ['Kararsızım', 'Katılıyorum'], ['Hiçbir zaman', 'Her zaman'], ['iyi', 'kötü değil']] };
  const T = TRA.anketTani(ds); assert.deepEqual(T.sutun.map((x) => x.tur), ['zaman', 'kisisel', 'likert', 'likert', 'likert', 'metin']); assert.deepEqual(T.sutun.slice(2, 4).map((x) => x.yeniAd), ['ID1', 'ID2']);
  const r = TRA.anketDonustur(ds, T); assert.deepEqual(r.vars.map((v) => v.name), ['ID1', 'ID2', 'Sıklık', 'Görüş']); assert.deepEqual(r.cols.slice(0, 3), [[5, 2], [3, 4], [1, 5]]); assert.equal(r.vars[0].valueLabels[5], 'Kesinlikle katılıyorum'); assert.equal(r.vars[0].label, 'İş Doyumu [İşimi severim]'); assert.deepEqual(r.cols[3], ['iyi', 'kötü değil']);
  assert.deepEqual(TRA.likertCoz(['1 - Hiç', '5 - Tamamen']).harita, { '1 - Hiç': 1, '5 - Tamamen': 5 }); assert.equal(TRA.likertCoz(['Strongly agree', 'Disagree']).harita['Strongly agree'], 5); assert.equal(TRA.likertCoz(['evet', 'belki']), null);
  let govde = ''; TRA.anketDiyalog({ ds: () => ({ vars: [{ name: 'x', type: 'numeric' }, ...ds.vars], cols: [[1, 2], ...ds.cols] }), dialog: (b, g) => (govde = g), toast: () => {} }); assert.match(govde, /<td>sayı<\/td>/); assert.match(govde, /Likert · Katılım \(5\)/);   /* sayısal sütun diyaloğu düşürüyordu (20.12.2026) */
});
t('T3 evren: n = N·z²·p·q / (d²(N−1) + z²·p·q) yayımlanmış tablolarla aynı (Krejcie ve Morgan, 1970; Yazıcıoğlu ve Erdoğan, 2004)', () => {
  const ref = { 50: 44, 100: 80, 200: 132, 300: 169, 500: 217, 1000: 278, 10000: 370, 100000: 383, 1000000: 384 };
  for (const [N, n] of Object.entries(ref)) assert.equal(TRA.evrenOrneklem(+N), n, 'N = ' + N); assert.equal(TRA.evrenOrneklem(Infinity), 384); assert.equal(TRA.evrenOrneklem(Infinity, { d: 0.03 }), 1067); assert.equal(TRA.evrenOrneklem(Infinity, { d: 0.1 }), 96);
  const T = TRA.evrenTablo(); assert.equal(T.length, 15); assert.deepEqual(T.find((r) => r.N === 1000).n, [516, 278, 88]);
});
t('T4 Harman = numpy (korelasyon matrisinin ilk özdeğeri / p), tam vaka; ondalık virgül yalnız sayılarda; rehber ve Word ayarı', () => {
  const sat = read('tests/fixtures/pls-gscam.csv').trim().split('\n'), cols = sat[0].split(',').map((_, j) => sat.slice(1).map((r) => +r.split(',')[j])), h = TRA.harman(cols);
  assert.ok(Math.abs(h.ilk - 0.3137435797348489) < 1e-10, h.ilk); assert.equal(h.kaiser, 3); assert.ok(!h.sorun); cols[0][0] = null; assert.equal(TRA.harman(cols).N, sat.length - 2);
  assert.equal(TRA.virgul('β = .512, p < .001; 12.5 ve 0.25'), 'β = ,512, p < ,001; 12,5 ve 0,25'); assert.match(TRA.rehber('pls', 'yol'), /<details class="rehber">/); assert.equal(TRA.rehber('pls', 'yok'), '');
  assert.deepEqual(TRA.wordAyar(), { ondalik: '.', bolum: '' }); assert.equal(TRA.tabloNo(3), '3');
});
t('T5 Stat arayüzü: Veri ▸ KVKK, Dönüştür ▸ anket, Analiz ▸ evren ve Harman, Word biçimi; Word tablosunda ondalık virgül ve bölüm numarası', () => {
  const app = read(K + 'app.js'), ek = read(K + 'ek12.js'), d5 = read(K + 'data5.js'); ["() => needDS() && dlgKvkk()", "() => needDS() && dlgAnket()", "openAnalysis('evren')", "openAnalysis('harman')", "TRA.wordAyarDiyalog(statTra)"].forEach((k) => assert.ok(app.includes(k), k));
  assert.match(ek, /AN\.evren = \{/); assert.match(ek, /AN\.harman = \{/); assert.match(ek, /GERI\.kaydet\(\)/); assert.match(d5, /DOC_VRG = !DIL\.en && TRA\.wordAyar\(\)\.ondalik === ','/); assert.match(d5, /\$\{TRA\.tabloNo\(tno\)\}/);
});

/* ---- 20.12.2026: ⓘ bilgi penceresi (analiz/ortak/bilgi.js) + yeni yöntemler (karar.js, ek13.js); başvuru tests/fixtures/stat-karar-ref.py ---- */
const KARAR = require(path.join(kok, 'analiz/stat/kaynak/karar.js')), BILGI = require(path.join(kok, 'analiz/ortak/bilgi.js')), KR = JSON.parse(read('tests/fixtures/stat-karar.json'));
const fk = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
t('Y1 ⓘ bilgi: dört panelin birleştiricisinde, Stat menüde / çekmecede / kartta; PLS ve SEM kartlarının hepsine açıklama; içerik sayı üretmez', () => {
  ['stat', 'sem', 'pls', 'power'].forEach((m) => assert.ok(require(path.join(kok, `analiz/${m}/kaynak/birlestir.js`)).SIRA.includes('../../ortak/bilgi.js'), m));
  const app = read(K + 'app.js'); assert.match(app, /data-bilgi-an="\$\{an\}"/); assert.match(app, /BILGI\.ac\(BILGI\.stat\(AN\[o\.aid\]\)\)/); assert.match(app, /\$\('#hb'\)\.onclick = \(\) => BILGI\.ac\(BILGI\.stat\(def\)\)/);
  ['ozet', 'dis', 'guv', 'ayirt', 'vif', 'yol', 'r2', 'f2', 'q2', 'etki', 'arac', 'uyum', 'tahmin', 'micom', 'mga', 'ipma', 'cca', 'fimix', 'pos', 'kopula', 'gsca', 'process', 'tra-harman'].forEach((k) => assert.ok(BILGI.pls(k, 'x').ne, 'pls ' + k));
  ['ozet', 'uyum', 'tahmin', 'gecer', 'araci', 'mi', 'normal', 'degismez', 'boot', 'bayes', 'process', 'ek-harman'].forEach((k) => assert.ok(BILGI.sem(k, 'x').ne, 'sem ' + k));
  assert.equal(BILGI.pls('yok', 'x'), null); assert.ok(Object.keys(BILGI.TUR).length === 5 && BILGI.power({ id: 't_bagimsiz', aile: 't', ad: { tr: 'x' } }, 'apriori').okuma.length > 20);
  assert.match(BILGI.html({ baslik: '<b>', ne: 'a & b' }), /&lt;b&gt;[\s\S]*a &amp; b/); assert.ok(!/\d\.\d{3,}(?!\s*örneklem)/.test(JSON.stringify([BILGI.PLS, BILGI.SEM, BILGI.POWER]).replace(/\d\.000/g, '')), 'açıklamada hesaplanmış sayı olmamalı');
});
t('Y2 ÇKKV = pymcdm 1.4.1 / numpy: Entropi, CRITIC, TOPSIS, VIKOR Q, MOORA; AHP (geometrik ortalama, özvektör, CR); DEMATEL T, D, R', () => {
  const c = KR.ckkv, C = KARAR.ckkv; assert.ok(fk(C.entropi(c.X).w, c.entropi) < 1e-10); assert.ok(fk(C.critic(c.X, c.yon).w, c.critic) < 1e-10); assert.ok(fk(C.topsis(c.X, c.w, c.yon).C, c.topsis) < 1e-10); assert.ok(fk(C.vikor(c.X, c.w, c.yon).Q, c.vikorQ) < 1e-10); assert.ok(fk(C.moora(c.X, c.w, c.yon).Y, c.moora) < 1e-10);
  const a = C.ahp([KR.ahp.A1, KR.ahp.A2]); assert.ok(fk(a.birlesik.w, KR.ahp.birlesik.w) < 1e-9 && Math.abs(a.birlesik.CR - KR.ahp.birlesik.CR) < 1e-9); assert.ok(fk(a.uzman[1].w, KR.ahp.u2.w) < 1e-9 && Math.abs(a.uzman[0].lmax - KR.ahp.u1.lmax) < 1e-9);
  const d = C.dematel([KR.dematel.D1, KR.dematel.D2]); assert.ok(fk(d.T.flat(), KR.dematel.T.flat()) < 1e-10 && fk(d.R, KR.dematel.R) < 1e-10 && Math.abs(d.alfa - KR.dematel.alfa) < 1e-12);
  assert.equal(KARAR.kesir('1/3'), 1 / 3); assert.equal(KARAR.kesir('0,5'), 0.5); assert.throws(() => C.bloklar([[1], [2], [3]], 2), /katı değil/); assert.throws(() => C.entropi([[1, -2], [3, 4]]), /negatif/);
  const v = C.vikor([[1, 1], [1, 1], [2, 2]], [0.5, 0.5], [1, 1]); assert.deepEqual(v.uzlasma, [2]); assert.equal(KARAR.spearman([1, 2, 3], [3, 2, 1]), -1);
});
t('Y3 IRT (MML-EM) = girth: 2PL a/b, 1PL ortak a, Rasch b, GRM (500 yanıtlayıcı); EAP güvenirliği ve uyum aralıkta; ikili model çok kategoriyi reddeder', () => {
  const I = KARAR.irt, r = KR.irt, m2 = I.irt(r.Yd, '2pl'); assert.ok(m2.yak); assert.ok(fk(m2.a, r.twopl.a) < 0.01, 'a ' + fk(m2.a, r.twopl.a)); assert.ok(fk(m2.b.map((b) => b[0]), r.twopl.b) < 0.01);
  const m1 = I.irt(r.Yd, '1pl'); assert.ok(Math.abs(m1.a[0] - r.onepl.a) < 0.005 && fk(m1.b.map((b) => b[0]), r.onepl.b) < 0.01); assert.ok(fk(I.irt(r.Yd, 'rasch').b.map((b) => b[0]), r.rasch.b) < 0.02);
  const g = I.irt(r.Yg, 'grm'); assert.ok(fk(g.a, r.grm.a) < 0.02 && fk(g.b.flat(), r.grm.b.flat()) < 0.04, 'grm ' + fk(g.b.flat(), r.grm.b.flat())); assert.ok(g.guv > 0.5 && g.guv < 1); g.uyum.forEach((u) => assert.ok(u.infit > 0.6 && u.infit < 1.5));
  assert.ok(m2.AIC < m1.AIC + 50 && m2.np === 16 && m1.np === 9); assert.throws(() => I.irt(r.Yg, '2pl'), /iki kategorili/); assert.ok(Math.abs(I.maddeBilgi(1.5, [0], 0) - 1.5 * 1.5 * 0.25) < 1e-6);
});
t('Y4 fsQCA = bağımsız Python: kalibrasyon (Ragin 2008), gereklilik, doğruluk tablosu (n, tutarlılık, PRI), karmaşık ve yalın çözüm kaba kuvvetle aynı; ara çözüm alt/üst küme', () => {
  const q = KR.qca, Q = KARAR.qca, C = q.ham.map((r) => r.map((x, j) => Q.kalibre(x, ...q.esik[j]))); assert.ok(fk(C.flat(), q.C.flat()) < 1e-12); assert.ok(Math.abs(Q.kalibre(16, 8, 16, 26) - 0.5) < 1e-12 && Math.abs(Q.kalibre(26, 8, 16, 26) - 0.9526) < 1e-4);
  const C3 = q.C.map((r) => r.slice(0, 3)); q.nec.forEach((o) => { const g = Q.gereklilik(C3.map((r) => (o.neg ? 1 - r[o.j] : r[o.j])), q.Y); assert.ok(Math.abs(g.tutarlilik - o.tut) < 1e-12 && Math.abs(g.kapsama - o.kap) < 1e-12); });
  const TT = Q.dogruluk(C3, q.Y, { frek: 1, tut: 0.8 }); TT.forEach((r, i) => { assert.equal(r.n, q.rows[i].n); assert.ok(Math.abs(r.tut - q.rows[i].tut) < 1e-12 && Math.abs(r.pri - q.rows[i].pri) < 1e-12); });
  const f = Q.fsqca(C3, q.Y, ['A', 'B', 'C'], { frek: 1, tut: 0.8 }), srt = (L) => JSON.stringify(L.map((s) => s.slice().sort()).sort()); assert.equal(srt(f.karmasik.map((s) => s.terimler.map((x) => x.t))), srt(q.karmasik)); assert.equal(srt(f.yalin.map((s) => s.terimler.map((x) => x.t))), srt(q.yalin));
  assert.deepEqual(Q.araCozum(['1-0'], ['1--'], ['1', '1', '1']), ['1--']); assert.deepEqual(Q.araCozum(['1-0'], ['1--'], ['1', '1', '0']), ['1-0']); assert.deepEqual(Q.araCozum(['110'], ['1--'], ['-', '-', '-']), ['110']);
  assert.equal(Q.yaz('1-0', ['A', 'B', 'C']), 'A*~C');
});
t('Y5 nitel: kod bazında Cohen κ = sklearn; Miles-Huberman oranı; tema ayrımı; Türkçe kelime sıklığı (işlev kelimesi atılır, büyük İ → i)', () => {
  const U = KARAR.nitel.uyum(KR.nitel.K1, KR.nitel.K2); U.kod.forEach((x) => assert.ok(Math.abs(x.kappa - KR.nitel.kappa[x.kod]) < 1e-12, x.kod)); assert.equal(U.uzlasma, 11); assert.equal(U.ayrilik, 4); assert.ok(Math.abs(U.mh - 11 / 15) < 1e-12);
  assert.deepEqual(KARAR.nitel.tema('Destek: öğretmen'), ['Destek', 'öğretmen']); assert.deepEqual(KARAR.nitel.kodlar('a; b|c\n'), ['a', 'b', 'c']);
  const k = KARAR.nitel.kelimeSiklik(['İletişim ve iletişim becerisi', 'Öğretmenin iletişimi']); assert.deepEqual(k.tek[0], ['iletişim', 2]); assert.ok(!k.tek.some((x) => x[0] === 've'));
});
t('Y6 bibliyometri: WoS düz metin (devam satırı, C1 ülke), Scopus CSV (; ve eski , yazar ayırıcı), h/g-indeks, Lotka, Bradford, eş oluşum ağı, tohumlu yerleşim', () => {
  const B = KARAR.biblio, w = B.wos('FN x\nPT J\nAU Yilmaz, A\n   Kaya, B\nTI Bir\n   baslik\nSO J X\nDE a; b\nC1 [Yilmaz, A] Ankara Univ, Ankara, Turkey.\n   [Kaya, B] MIT, Cambridge, MA 02139 USA.\nTC 7\nPY 2022\nER\n');
  assert.deepEqual(w[0].yazar, ['Yilmaz, A', 'Kaya, B']); assert.equal(w[0].baslik, 'Bir baslik'); assert.deepEqual(w[0].ulke, ['Türkiye', 'USA']); assert.equal(w[0].atif, 7); assert.equal(B.ulkeAl('Fudan Univ, Shanghai, Peoples R China.'), 'China');
  const s = B.scopus([['Authors', 'Title', 'Year', 'Source title', 'Cited by', 'Author Keywords', 'Affiliations'], ['Smith J.; Doe A.', 'T1', '2020', 'S', '5', 'x; y', 'U, Ankara, Turkey'], ['Smith J., Lee K.', 'T2', '2021', 'S', '', '', '']]);
  assert.deepEqual(s[0].yazar, ['Smith J.', 'Doe A.']); assert.deepEqual(s[1].yazar, ['Smith J.', 'Lee K.']); assert.deepEqual(s[0].ulke, ['Türkiye']); assert.throws(() => B.scopus([['a']]), /Scopus/);
  assert.deepEqual(B.hIndeks([10, 8, 5, 4, 3]), { h: 4, g: 5 }); assert.deepEqual(B.lotka([['a', 'b'], ['a'], ['c']]).map((x) => [x.yayin, x.yazar]), [[1, 2], [2, 1]]);
  assert.deepEqual(B.bradford(['A', 'A', 'A', 'B', 'B', 'C']).map((x) => x.bolge), [1, 2, 3]); const ag = B.esAg([['a', 'b', 'c'], ['a', 'b']], 10); assert.equal(ag.kenar.find((k) => k.w === 2) ? 1 : 0, 1);
  assert.deepEqual(B.yerlesim(ag), B.yerlesim(ag));
});
t('Y7 Stat arayüzü: yeni gruplar menüde, analizler kayıtlı ve yardımlı; veri yalnız Kaydet / Aç ile değişir (Geri al); birleştirici karar.js modül satırını atar', () => {
  const app = read(K + 'app.js'), ek = read(K + 'ek13.js'), B = require(path.join(kok, K + 'birlestir.js'));
  ["'#Çok Kriterli Karar Verme'", "openAnalysis('ckkv')", "openAnalysis('ahp')", "openAnalysis('dematel')", "openAnalysis('irt')", "openAnalysis('fsqca')", "openAnalysis('nitel')", "openAnalysis('kelime')", "openAnalysis('biblio')", 'dlgKodlama()', 'dlgBiblio()'].forEach((k) => assert.ok(app.includes(k), k));
  ['ckkv', 'ahp', 'dematel', 'irt', 'fsqca', 'nitel', 'kelime', 'biblio'].forEach((k) => { const m = ek.match(new RegExp(`AN\\.${k} = \\{[\\s\\S]*?help: '([^']{200,})`)); assert.ok(m, k); });
  assert.ok(B.SIRA.indexOf('karar.js') < B.SIRA.indexOf('ek13.js') && B.SIRA.indexOf('ek13.js') < B.SIRA.indexOf('app.js')); assert.ok(!/module\.exports = KARAR/.test(B.uret())); assert.match(ek, /GERI\.kaydet\(\); persist\(\); renderAll\(\); APP\.toast\('Kodlar kaydedildi/);
  assert.match(ek, /setDataset\(IO\.fromMatrix\(m\), 'bibliyometri'\)/);
  assert.match(ek, /KARAR\.biblio\.scopus\(IO\.parseCSV\(t\)\.rows\)/, 'IO.parseCSV {rows, delim} döner: Scopus CSV satırları .rows');
});
t('Y8 genel QA (20.12.2026): dar ekranda SEM/PLS/Power menüsüne "Menü" düğmesiyle erişilir; SEM/PLS menüsü Esc ile kapanır; boş protokol sessiz kalmaz; Stat paletinde kodlama aracı ve bibliyometri; kart başlığı sıkışmaz', () => {
  for (const [m, app] of [['sem', 'sem-app.js'], ['pls', 'pls-app.js'], ['power', 'pw-app.js']]) { const sy = read(`analiz/${m}/kaynak/sayfa.html`), js = read(`analiz/${m}/kaynak/${app}`), css = read(`analiz/${m}/kaynak/style.css`);
    assert.match(sy, /id="hamMenu"[^>]*aria-expanded="false"/, m); assert.match(js, /classList\.toggle\('mb-acik', ac\)/, m); assert.match(js, /\.mbtn'\)\) setTimeout\(\(\) => document\.body\.classList\.remove\('mb-acik'\), 0\); \}, true\)/, m + ': mbtn stopPropagation yapar, dinleyici yakalama evresinde olmalı');
    assert.match(css, /@media \(max-width:860px\)\{\.hm-menu\{display:grid\}body\.mb-acik \.menubar\{display:flex/, m); }
  for (const f of ['analiz/sem/kaynak/sem-app.js', 'analiz/pls/kaynak/pls-app.js']) assert.match(read(f), /if \(e\.key === 'Escape' && acik !== null\) kapa\(\)/, f);
  assert.match(read('analiz/power/kaynak/pw-app.js'), /if \(b\.dataset\.pk !== 'sil' && !t\) return toast\(/);
  const app = read(K + 'app.js'); assert.match(app, /l: 'Nitel kodlama aracı'[^}]*dlgKodlama\(\)/); assert.match(app, /l: 'Bibliyometrik veri aç \(WoS \/ Scopus\)'[^}]*dlgBiblio\(\)/);
  assert.match(read(K + 'style.css'), /\.card-h \.tag\{white-space:nowrap;flex:none\}/); assert.match(read(K + 'ek13.js'), /yil: \['yil'\], yazar: \['yazarlar'\]/, 'içe aktarma sonrası bibliyometri alanları dolu açılır');
});

console.log(`\n${gec} geçti, ${kal} kaldı${atla ? ', ' + atla + ' bölüm atlandı' : ''}`);
process.exit(kal ? 1 : 0);
