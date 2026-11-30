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

const IC = [/^tests\//, /^supabase\//, /^\.github\//, /^tools\//, /^Claude outputs\//, /^CLAUDE\.md$/, /^README\.md$/, /^DEPLOY-[^/]*\.md$/, /^package(-lock)?\.json$/, /^deno\.lock$/, /^[^/]*\.ps1$/, /^\.git(attributes|ignore)$/, /^Yeni Metin Belgesi\.txt$/];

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

summary();
