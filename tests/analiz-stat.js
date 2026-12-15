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
  assert.deepEqual([...S].sort(), js);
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
  for (const u of new Set(uzak)) assert.match(u, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net/, u);
});

/* --- B: hesap doğruluğu (SciPy referansları, 16.12.2026) --- */
const ctx = { console, Math, JSON, Float64Array, Array, Number, Object, Set, Map, isFinite, isNaN }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['stats.js', 'stats2.js', 'stats3.js', 'stats4.js', 'stats6a.js', 'stats6b.js']) vm.runInContext(read(K + f).replace("if (typeof module !== 'undefined') module.exports = ST;", ''), ctx, { filename: f });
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
t('B7 güç analizi: d = .5, α = .05 çift yönlü, %80 güç → grup başına 64 (G*Power ile aynı)', () => {
  const n = R('ST.solveN(n => ST.power.tInd(.5, n, n, .05, 2), .8, 2)'); assert.equal(n, 64);
  yakin(R('ST.power.tInd(.5,64,64,.05,2)'), 0.8014596, 1e-5, 'güç');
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

console.log(`\n${gec} geçti, ${kal} kaldı${atla ? ', ' + atla + ' bölüm atlandı' : ''}`);
process.exit(kal ? 1 : 0);
