/* ==========================================================================
   ACADEX — YAYIN KAPSAMI (.vercelignore) (tests/vercel-kapsam.js)

   NEDEN VAR (30.11.2026, #74-R5 R5-07):
     R4 denetiminde acadex.com.tr CLAUDE.md, tests/ (fixture'lar dahil), supabase/functions ve migrations kaynaklarını,
     package.json'ı sunuyordu (.vercelignore yoktu). Bu test kuralları git'teki GERÇEK dosya listesine uygular:
       1  iç dosyalar (test, fixture, sunucu kaynağı, göç, iç belge, geliştirme yapılandırması) yayından çıkar
       2  uygulama dosyaları ve lisanslar yayında kalır
       3  yayındaki HTML'lerin ve sw.js'in yerel başvurduğu hiçbir dosya dışlanmaz (sayfa kırılmaz)
       4  kural biçimi: yalnız "/" ile başlayan kök kalıplar, olumsuzlama yok (bu eşleyici o alt kümeyi birebir uygular)
       M  mutasyon: /tests/ ya da /supabase/ satırı silinirse 1 düşer
     Eşleyici Vercel'in kendisi değildir; .gitignore kök kalıp alt kümesini uygular. Canlı etki yalnız deploy sonrası
     (eski dosya adresleri 404) doğrulanır; bu test deploy etmez.

   #75 (01.12.2026): canlı barındırıcı Vercel DEĞİL, Cloudflare Pages (server: cloudflare, .html → 308, _redirects işliyor);
     .vercelignore orada etkisiz kaldı ve iç dosyalar 200 dönüyordu. Pages, dosya var olsa da _redirects kuralını önce uygular.
       R1 git'teki her iç dosya bir _redirects kuralıyla kapanır (yeni DEPLOY-*.md eklenirse kural da eklenmeli)
       R2 uygulama dosyası, lisans ve yayındaki sayfaların başvurduğu hiçbir dosya yönlendirilmez
       R3 kural biçimi Pages sınırları içinde (kod, yıldız yalnız sonda "/*", dinamik ≤100, statik ≤2000, /kids kuralı korunur)
       RM mutasyon: /tests/*, /supabase/* ya da /CLAUDE.md satırı silinirse R1 düşer
     Eşleyici Pages'in alt kümesidir (tam yol ya da "/x/*" öneki, adres kodlanmış); canlı etki yalnız push sonrası doğrulanır.

   Çalıştırma:  node tests/vercel-kapsam.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const { test, summary } = makeRunner();
const KURAL = fs.readFileSync(path.join(ROOT, '.vercelignore'), 'utf8').replace(/\r\n/g, '\n');
const DOSYA = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean);
const satirlar = (k) => k.split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
const kalip = (s) => { const dir = s.endsWith('/'), g = s.replace(/^\//, '').replace(/\/$/, ''); const re = new RegExp('^' + g.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + (dir ? '/' : '(?:$|/)')); return re; };
const eleyici = (k) => { const R = satirlar(k).map(kalip); return (p) => R.some((r) => r.test(p)); };
const DISLA = eleyici(KURAL);
const YAYIN = DOSYA.filter((p) => !DISLA(p));

const IC = [/^tests\//, /^supabase\//, /^\.github\//, /^tools\//, /^Claude outputs\//, /^CLAUDE\.md$/, /^README\.md$/, /^DEPLOY-[^/]*\.md$/, /^package(-lock)?\.json$/, /^deno\.lock$/, /^[^/]*\.ps1$/, /^\.git(attributes|ignore)$/, /^Yeni Metin Belgesi\.txt$/, /^[^/]*\.sql$/, /^finans\/sql\//, /^ACADEX_[^/]*$/];      /* #94 yayın öncesi: kökteki SQL ve ACADEX_* iç raporları */

test('1 iç dosyalar yayından çıkar: tests (fixture dahil), supabase/functions + migrations, iç belgeler, geliştirme yapılandırması', () => {
  const sizan = YAYIN.filter((p) => IC.some((r) => r.test(p)));
  assert.deepEqual(sizan, [], 'yayında kalan iç dosya');
  for (const p of ['CLAUDE.md', 'package.json', 'tests/run-all.js', 'tests/fixtures/benchmark-v1-413.json', 'supabase/functions/sunum-research/index.ts']) assert.ok(DOSYA.includes(p) && DISLA(p), p);
  assert.ok(DOSYA.some((p) => /^supabase\/migrations\/.+\.sql$/.test(p) && DISLA(p)), 'göç');
  assert.ok(!YAYIN.some((p) => /\.sql$/.test(p)), 'yayında .sql');
  assert.ok(!YAYIN.some((p) => /(^|\/)fixtures\//.test(p)), 'yayında fixture');
});
test('2 uygulama dosyaları ve lisanslar yayında kalır', () => {
  for (const p of ['index.html', 'dashboard.html', 'acadex-sunum.html', 'panel.html', 'admin.html', 'js/acadex-ink.js', 'js/dashboard.js', 'js/i18n-en.js', 'sw.js', 'manifest.webmanifest', 'vercel.json', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'kids/index.html', 'kids/sw.js', 'THIRD-PARTY-LICENSES.md'])
    assert.ok(DOSYA.includes(p) && !DISLA(p), 'dışlandı: ' + p);
  const lis = DOSYA.filter((p) => /(^|\/)(LISANS|LICEN[CS]E)[^/]*$|THIRD-PARTY/i.test(p) && !/^(node_modules|tests|supabase)\//.test(p));
  assert.ok(lis.length >= 3, 'lisans dosyası bulunamadı'); lis.forEach((p) => assert.ok(!DISLA(p), 'lisans dışlandı: ' + p));
  for (const kok of ['js/', 'css/', 'kids/', 'labs/', 'assets/', 'formulo/', 'ingilizce/']) {
    const hep = DOSYA.filter((p) => p.startsWith(kok)); assert.ok(hep.length > 0, kok); assert.deepEqual(hep.filter(DISLA), [], 'uygulama klasöründen dışlanan: ' + kok);
  }
  assert.ok(DOSYA.filter((p) => /\.html$/.test(p) && !/^(tests|supabase|tools)\//.test(p)).every((p) => !DISLA(p)), 'yayın HTML\'i dışlandı');
});
test('3 yayındaki HTML ve service worker\'ların başvurduğu yerel dosyaların hiçbiri dışlanmaz', () => {
  const VAR = new Set(DOSYA); let bak = 0; const kirik = [];
  for (const p of YAYIN.filter((x) => /\.html$|(^|\/)sw\.js$/.test(x))) {
    const t = fs.readFileSync(path.join(ROOT, p), 'utf8'), dizin = path.posix.dirname(p);
    const refs = [...t.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/g)].map((m) => m[1]).concat(/sw\.js$/.test(p) ? [...t.matchAll(/["'](\/?[\w./-]+\.(?:js|css|html|json|png|svg|webp|mjs|woff2?))["']/g)].map((m) => m[1]) : []);
    for (const r of refs) {
      if (/^(?:[a-z]+:|\/\/|data:|mailto:|\$|\{)/i.test(r)) continue;
      const hedef = path.posix.normalize(r.startsWith('/') ? r.slice(1) : path.posix.join(dizin, r));
      if (!VAR.has(hedef)) continue; bak++;
      if (DISLA(hedef)) kirik.push(p + ' → ' + hedef);
    }
  }
  assert.ok(bak > 50, 'başvuru taraması boş kaldı: ' + bak);
  assert.deepEqual(kirik, [], 'yayındaki sayfa dışlanan dosyaya başvuruyor');
});
test('4 kural biçimi: yalnız kök kalıp, olumsuzlama yok; vercel.json derleme adımı yok (package.json dışlanabilir)', () => {
  const S = satirlar(KURAL); assert.ok(S.length >= 10);
  S.forEach((s) => { assert.ok(s.startsWith('/'), 'kök olmayan kalıp: ' + s); assert.ok(!s.startsWith('!'), 'olumsuzlama: ' + s); assert.ok(!/\*\*|\?|\[/.test(s), 'desteklenmeyen kalıp: ' + s); });
  const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(V.buildCommand, undefined); assert.equal(V.framework, undefined); assert.equal(V.outputDirectory, undefined);
  assert.ok(!fs.existsSync(path.join(ROOT, 'public')), 'public/ çıktı klasörü yok (kök sunuluyor)');
});
test('M mutasyon: /tests/ ya da /supabase/ satırı silinirse iç dosya yayına sızar (1 bunu yakalar)', () => {
  for (const sil of ['/tests/', '/supabase/', '/CLAUDE.md']) {
    const K = KURAL.split('\n').filter((s) => s.trim() !== sil).join('\n'); assert.notEqual(K, KURAL, 'mutasyon uygulanmadı: ' + sil);
    const D = eleyici(K); assert.ok(DOSYA.filter((p) => !D(p)).some((p) => IC.some((r) => r.test(p))), 'mutasyon yakalanmadı: ' + sil);
  }
});

/* ======================= R · Cloudflare Pages _redirects (#75) ======================= */
const YON = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').replace(/\r\n/g, '\n');
const yonKural = (k) => satirlar(k).map((s) => s.split(/\s+/)).map(([kay, hedef, kod]) => ({ kay, hedef, kod: kod || '302' }));
const yonEsle = (k) => { const R = yonKural(k).filter((r) => r.hedef === '/').map((r) => r.kay.endsWith('/*') ? ((u) => u.startsWith(r.kay.slice(0, -1))) : ((u) => u === r.kay));
  return (p) => { const u = '/' + encodeURI(p); return R.some((f) => f(u)); }; };
const KAPAT = yonEsle(YON);
const IC_CF = IC.concat([/^\.vercelignore$/]);
test('R1 Cloudflare: git\'teki her iç dosya _redirects ile kapanır (tests, fixture, sunucu kaynağı, göç, iç belge, araç, ekran görüntüsü)', () => {
  const acik = DOSYA.filter((p) => IC_CF.some((r) => r.test(p)) && !KAPAT(p));
  assert.deepEqual(acik, [], 'Pages\'te açık kalan iç dosya');
  for (const p of ['CLAUDE.md', 'tests/fixtures/r5-huni.json', 'supabase/functions/sunum-research/index.ts', 'tools/push-anahtar.html', '.github/workflows/deploy-exam-functions.yml', 'Claude outputs/login_shot3.png', 'Yeni Metin Belgesi.txt', 'DEPLOY-SINAV-FAZ0.md'])
    assert.ok(DOSYA.includes(p) && KAPAT(p), p);
  assert.ok(DOSYA.some((p) => /^supabase\/migrations\/.+\.sql$/.test(p) && KAPAT(p)), 'göç');
});
test('R2 Cloudflare: uygulama dosyaları, lisanslar ve sayfaların başvurduğu dosyalar yönlendirilmez', () => {
  for (const p of ['index.html', 'dashboard.html', 'acadex-sunum.html', 'js/acadex-ink.js', 'css/acadex-ink.css', 'js/i18n-en.js', 'sw.js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'kids/index.html', 'kids/sw.js', 'THIRD-PARTY-LICENSES.md', 'labs/anatomi/data/LISANS.txt'])
    assert.ok(DOSYA.includes(p) && !KAPAT(p), 'yönlendirildi: ' + p);
  for (const kok of ['js/', 'css/', 'kids/', 'labs/', 'assets/', 'formulo/', 'ingilizce/']) assert.deepEqual(DOSYA.filter((p) => p.startsWith(kok) && KAPAT(p)), [], kok);
  const VAR = new Set(DOSYA), kirik = [];
  for (const p of DOSYA.filter((x) => !KAPAT(x) && /\.html$|(^|\/)sw\.js$/.test(x))) {
    const t = fs.readFileSync(path.join(ROOT, p), 'utf8'), dizin = path.posix.dirname(p);
    for (const m of t.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/g)) { const r = m[1]; if (/^(?:[a-z]+:|\/\/|data:|mailto:|\$|\{)/i.test(r)) continue;
      const h = path.posix.normalize(r.startsWith('/') ? r.slice(1) : path.posix.join(dizin, r)); if (VAR.has(h) && KAPAT(h)) kirik.push(p + ' → ' + h); }
  }
  assert.deepEqual(kirik, [], 'yayındaki sayfa yönlendirilen dosyaya başvuruyor');
});
test('R3 _redirects biçimi Pages sınırları içinde; /kids kuralı korunur', () => {
  const K = yonKural(YON); assert.ok(K.length >= 20);
  K.forEach((r) => { assert.ok(r.kay.startsWith('/') && r.hedef.startsWith('/'), r.kay); assert.ok(['301', '302', '303', '307', '308', '200'].includes(r.kod), 'kod: ' + r.kod);
    assert.ok(!/\*/.test(r.kay.replace(/\/\*$/, '')), 'yıldız yalnız sonda: ' + r.kay); assert.ok(!/\s/.test(r.kay), r.kay); });
  const din = K.filter((r) => /[*:]/.test(r.kay)).length; assert.ok(din <= 100 && K.length - din <= 2000, 'Pages kural sınırı');
  assert.ok(K.some((r) => r.kay === '/kids' && r.hedef === '/kids/' && r.kod === '301'), '/kids kuralı');
  assert.equal(new Set(K.map((r) => r.kay)).size, K.length, 'yinelenen kaynak');
});
test('RM mutasyon: /tests/*, /supabase/* ya da /CLAUDE.md satırı silinirse iç dosya açıkta kalır (R1 yakalar)', () => {
  for (const sil of ['/tests/*', '/supabase/*', '/CLAUDE.md']) {
    const K = YON.split('\n').filter((s) => s.trim().split(/\s+/)[0] !== sil).join('\n'); assert.notEqual(K, YON, 'mutasyon uygulanmadı: ' + sil);
    const E = yonEsle(K); assert.ok(DOSYA.some((p) => IC_CF.some((r) => r.test(p)) && !E(p)), 'mutasyon yakalanmadı: ' + sil);
  }
});

/* P · paketleyici (tools/cloudflare-paketle.js): Pages derleme komutu ayarlanınca dist/ yalnız bunları taşır.
   #75 (SEC-01 devam): izin listesi. Adı bilinmeyen yeni bir geliştirme dosyası da girmez (P3); Node betikleri ve *.src.js içerikten tanınır. */
const PK = require('../tools/cloudflare-paketle.js');
const paketNeden = (N, p, icerik) => N(p, () => (icerik != null ? icerik : fs.readFileSync(path.join(ROOT, p), 'utf8')));
const PAKET_IN = DOSYA.filter((p) => paketNeden(PK.neden, p) === null);
test('P1 paketleyici: git\'teki iç dosyaların hiçbiri dist\'e girmez; uygulama sayfaları, klasörler, lisanslar, _headers/_redirects, service worker girer', () => {
  assert.deepEqual(PAKET_IN.filter((p) => IC_CF.some((r) => r.test(p))), [], 'dist\'e giren iç dosya');
  assert.ok(!PAKET_IN.some((p) => /\.(sql|ts|zip|ps1|lock)$|(^|\/)\.env|(^|\/)fixtures\//.test(p)), 'dist\'e giren sql/ts/zip/env/fixture');
  for (const p of ['THIRD-PARTY-LICENSES.md', 'index.html', 'acadex-sunum.html', 'dashboard.html', 'js/acadex-ink.js', 'js/i18n-en.js', 'css/acadex-ink.css', '_headers', '_redirects', 'sw.js', 'kids/sw.js', 'kids/index.html', 'kids/assets/kids-uzay3d.mjs', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'favicon.ico'])
    assert.ok(DOSYA.includes(p) && PAKET_IN.includes(p), 'girmedi: ' + p);
  const lis = DOSYA.filter((p) => /(^|\/)(LISANS|LICEN[CS]E)[^/]*$|THIRD-PARTY/i.test(p) && !/^(node_modules|tests|supabase|tools)\//.test(p));
  assert.ok(lis.length >= 3); lis.forEach((p) => assert.ok(PAKET_IN.includes(p), 'lisans girmedi: ' + p));
  assert.ok(DOSYA.filter((p) => /^[\w-]+\.html$/.test(p)).every((p) => PAKET_IN.includes(p)), 'kök sayfa girmedi');
  assert.ok(DOSYA.some((p) => /^(js|css|labs|assets)\/.+\.(woff2?|ttf|otf)$/.test(p) && PAKET_IN.includes(p)), 'yazı tipi');
});
test('P2 paketleyici: yalnız Node/kaynak/geliştirme dosyaları uygulama klasörlerinden çıkar; dist\'teki sayfa ve service worker başvuruları kırılmaz', () => {
  const cik = DOSYA.filter((p) => /^(js|css|kids|labs|assets|formulo|ingilizce)\//.test(p) && !PAKET_IN.includes(p));
  /* #94 yayın öncesi: Kids Kokoro ses üreticisi (05.12, Node betiği + Python işçisi) yayına girmez; beklenen liste o tarihte güncellenmemişti */
  assert.deepEqual(cik.sort(), ['kids/assets/birlestir.js', 'kids/assets/kids-uzay3d.src.js', 'kids/ses/katalog.js', 'kids/ses/kayit-metni.csv', 'kids/ses/kokoro.js', 'kids/ses/kokoro_isci.py', 'kids/ses/uret.js'], 'beklenmeyen dışlama');
  assert.equal(paketNeden(PK.neden, 'kids/ses/uret.js'), 'node-betigi'); assert.equal(paketNeden(PK.neden, 'kids/ses/kokoro.js'), 'node-betigi'); assert.equal(paketNeden(PK.neden, 'kids/ses/kokoro_isci.py'), 'uzanti'); assert.equal(paketNeden(PK.neden, 'kids/assets/kids-uzay3d.src.js'), 'kaynak');
  const VAR = new Set(PAKET_IN), HEP = new Set(DOSYA), kirik = []; let bak = 0;
  for (const p of PAKET_IN.filter((x) => /\.html$|(^|\/)sw\.js$/.test(x))) {
    const t = fs.readFileSync(path.join(ROOT, p), 'utf8'), dizin = path.posix.dirname(p);
    const refs = [...t.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/g)].map((m) => m[1]).concat(/sw\.js$/.test(p) ? [...t.matchAll(/["'](\/?[\w./-]+\.(?:js|css|html|json|png|svg|webp|mjs|woff2?|mp3))["']/g)].map((m) => m[1]) : []);
    for (const r of refs) { if (/^(?:[a-z]+:|\/\/|data:|mailto:|\$|\{)/i.test(r)) continue;
      const h = path.posix.normalize(r.startsWith('/') ? r.slice(1) : path.posix.join(dizin, r)); if (!HEP.has(h)) continue; bak++; if (!VAR.has(h)) kirik.push(p + ' → ' + h); }
  }
  assert.ok(bak > 50, 'başvuru taraması boş: ' + bak); assert.deepEqual(kirik, [], 'dist\'teki sayfa dışarıda kalan dosyaya başvuruyor');
});
test('P3 izin listesi: adı bilinmeyen yeni iç dosyalar (rapor, denetim zip\'i, fixture, env, Node betiği, sql, ts, kökte yeni klasör) girmez; mutasyon yakalanır', () => {
  const yeni = [['ACADEX_PRESENTATION_V1_MASTER_READINESS_RAPOR.md'], ['audit-benchmark.zip'], ['js/denetim-paketi.zip'], ['benchmark/deste-1.json'], ['js/fixtures/r6.json'], ['kids/tests/x.js'],
    ['.env.production'], ['js/.env'], ['labs/notlar.md'], ['js/derle.js', "const fs = require('fs');"], ['js/anahtar.js', 'const k = process.env.GEMINI_API_KEY;'], ['js/x.src.js'],
    ['assets/gizli.sql'], ['js/sunucu.ts'], ['js/rapor.txt'], ['kids/ses/yeni.csv'], ['canli-m75/gonder.js'], ['scratch.html.bak']];
  for (const [p, ic] of yeni) assert.notEqual(paketNeden(PK.neden, p, ic || 'x'), null, 'girdi: ' + p);
  for (const [p, ic] of [['js/yeni-modul.js', 'window.X = 1;'], ['yeni-sayfa.html'], ['labs/yeni/veri.json'], ['css/yeni.css'], ['labs/x/LISANS.txt'], ['assets/datasets/yeni.csv']])
    assert.equal(paketNeden(PK.neden, p, ic || 'x'), null, 'girmedi: ' + p);
  const KAY = fs.readFileSync(path.join(ROOT, 'tools/cloudflare-paketle.js'), 'utf8').replace(/\r\n/g, '\n');
  const yap = (a, b) => { const M = KAY.replace(a, b); assert.notEqual(M, KAY, 'mutasyon uygulanmadı: ' + a); const m = { exports: {} }; new Function('module', 'require', '__dirname', M)(m, require, path.join(ROOT, 'tools')); return m.exports.neden; };
  const M1 = yap("return KOK_DOSYA.has(ad) || /^[\\w-]+\\.html$/.test(ad) ? null : 'kok';", 'return null;');
  assert.equal(paketNeden(M1, 'ACADEX_PRESENTATION_V1_MASTER_READINESS_RAPOR.md', 'x'), null, 'mutasyon: kök izin listesi kalkınca rapor girer (P3 bunu yakalar)');
  const M2 = yap("if (/\\.m?js$/i.test(ad) && NODE.test(oku())) return 'node-betigi';", '');
  assert.equal(paketNeden(M2, 'js/anahtar.js', 'process.env.X'), null, 'mutasyon: Node betiği girer');
});

/* ======================= Y · yerel çalışma ağacı (#94 yayın öncesi, 08.12.2026) =======================
   Yukarıdaki testler yalnız git'teki dosyalara bakar. Commit edilmemiş (izlenmeyen) ve git'in yok saydığı kök dosyalar da
   commit/yerel yükleme ile yayına girebilir: kökteki iç raporlar, SQL, göç/geri dönüş, fixture, benchmark, günlük. Burada
   gerçek çalışma ağacı taranır: her iç dosya ÜÇ katmanda da kapalı olmalı (Vercel .vercelignore, Pages _redirects, paketleyici). */
const YEREL = [...new Set(execFileSync('git', ['ls-files', '-z', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean)
  .concat(fs.readdirSync(ROOT).filter((a) => /^ACADEX_.*\.(md|sql)$|\.sql$/i.test(a))))];
const IC_YEREL = IC_CF.concat([/(^|\/)fixtures\//, /\.(log|sql)$/i, /^supabase\/rollback\//]);
test('Y1 çalışma ağacındaki izlenmeyen/yok sayılan iç dosyalar (rapor, SQL, göç, geri dönüş, fixture) Vercel, Pages ve paketleyicide kapalı', () => {
  const ic = YEREL.filter((p) => IC_YEREL.some((r) => r.test(p)));
  assert.ok(ic.length >= 1, 'taranacak iç dosya yok (test boş geçerdi)');
  const acik = ic.filter((p) => !DISLA(p) || !KAPAT(p) || paketNeden(PK.neden, p, fs.existsSync(path.join(ROOT, p)) && fs.statSync(path.join(ROOT, p)).isFile() ? null : 'x') === null)
    .map((p) => p + ' [vercel ' + (DISLA(p) ? 'kapalı' : 'AÇIK') + ', pages ' + (KAPAT(p) ? 'kapalı' : 'AÇIK') + ']');
  assert.deepEqual(acik, [], 'yayına açık iç dosya');
  for (const p of ['ACADEX_94_R1_RAPOR.md', 'supabase/migrations/20261210_review_open_not_gizliligi.sql', 'supabase/rollback/20261210_review_open_not_gizliligi_geri.sql'])
    if (fs.existsSync(path.join(ROOT, p))) assert.ok(DISLA(p) && KAPAT(p) && paketNeden(PK.neden, p) !== null, p);
});
test('Y2 kökteki iç raporlar git\'te yok sayılır (commit edilemez); uygulama dosyaları yok sayılmaz', () => {
  const ign = (p) => { try { execFileSync('git', ['check-ignore', '-q', '--no-index', p], { cwd: ROOT }); return true; } catch (e) { return false; } };
  for (const p of ['ACADEX_93_RAPOR.md', 'ACADEX_94_RAPOR.md', 'ACADEX_94_R1_RAPOR.md', 'ACADEX_94_DEPLOY_RAPOR.md', 'ACADEX_YENI_RAPOR.md']) assert.ok(ign(p), 'yok sayılmıyor: ' + p);
  for (const p of ['index.html', 'dashboard.html', 'js/acadex-ink.js', 'THIRD-PARTY-LICENSES.md', 'supabase/migrations/20261210_review_open_not_gizliligi.sql', 'supabase/rollback/20261210_review_open_not_gizliligi_geri.sql', 'tests/sunum-94r1-gizlilik.js'])
    assert.ok(!ign(p), 'yanlışlıkla yok sayılıyor: ' + p);
});
test('Y3 paketleyicinin gerçek ağaç taraması: dist\'e giren hiçbir dosya iç dosya değil; uygulama sayfaları ve betikleri girer', () => {
  const T = PK.tara(ROOT, '', []), al = T.filter((x) => x[1] === null).map((x) => x[0]);
  assert.deepEqual(al.filter((p) => IC_YEREL.some((r) => r.test(p)) || /\.(sql|ts|log|zip|py)$/i.test(p) || /^ACADEX_/.test(p)), [], 'dist\'e giren iç dosya');
  for (const p of ['index.html', 'dashboard.html', 'js/acadex-ink.js', 'css/acadex-ink.css', 'js/i18n-en.js', 'sw.js', '_redirects', '_headers', 'kids/index.html', 'THIRD-PARTY-LICENSES.md']) assert.ok(al.includes(p), 'girmedi: ' + p);
  assert.ok(al.some((p) => /\.(woff2?|ttf)$/.test(p)) && al.some((p) => /\.(png|svg|webp|jpe?g)$/.test(p)), 'yazı tipi / görsel girmedi');
});

summary();
