/* ==========================================================================
   ACADEX — ACADINGO KALDIRILDI (tests/acadingo-kaldirildi.js)

   NEDEN VAR (11.12.2026): Acadingo (İngilizce, ingilizce/) siteden tamamen
   kaldırıldı. Bu test geri sızmayı önler:
     - ingilizce/ klasörü, masa kartı (js/acadingo-kart.js), tanıtım bölümü
       (js/acadingo-tanitim.js, css/acadingo-tanitim.css) ve ingilizce-hoca
       sunucu işlevi yok.
     - Tanıtım sayfası, panel, Test Paneli sayfa listesi, giriş yönlendirmesi
       (?sonra=ingilizce), gizlilik metinleri ve paketleyici Acadingo'yu anmaz.
     - Eski yer imleri /ingilizce → panele 301 (Cloudflare _redirects).
     - Veritabanı tabloları (20261105/20261107* göçleri) bilerek silinmedi.
   "Derdini seç" bölümünün testi tests/ingilizce.js silinince buraya taşındı;
   İngilizce derdi ve cevabı da kalktığı için beş dert, beş cevap.
   ========================================================================== */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const var_ = (p) => fs.existsSync(path.join(ROOT, p));

test('dosyalar: ingilizce/, Acadingo betik ve stilleri, ingilizce-hoca işlevi yok', () => {
  for (const p of ['ingilizce', 'js/acadingo-kart.js', 'js/acadingo-tanitim.js', 'css/acadingo-tanitim.css', 'supabase/functions/ingilizce-hoca']) assert.ok(!var_(p), p);
});

test('site: hiçbir sayfa ya da ortak betik Acadingo\'yu anmaz', () => {
  const html = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  for (const p of html.concat(['js/auth.js', 'js/acadex-test.js', 'js/acadex-test-yukle.js', 'css/acadex-ink.css', 'formulo/assets/kapi.js', 'tools/cloudflare-paketle.js'])) {
    const s = read(p);
    assert.doesNotMatch(s, /acadingo/i, p);
    assert.doesNotMatch(s, /href="\/?ingilizce\/|'ingilizce\/'|\.acg-k|data-acg/, p);
  }
});

test('giriş: ?sonra=ingilizce artık kabul edilmez', () => {
  const a = read('js/auth.js');
  const m = a.match(/const SONRA_HEDEF = (\{[^}]*\})/);
  assert.ok(m, 'SONRA_HEDEF bulunamadı');
  assert.doesNotMatch(m[1], /ingilizce/);
  assert.match(m[1], /formulo: 'formulo\/'/);
});

test('Test Paneli: Acadingo sayfa listesinde ve sayfaya git yollarında yok', () => {
  const p = read('panel.html');
  assert.doesNotMatch(p.slice(p.indexOf('var PAGES'), p.indexOf('var PAGES') + 4000), /'Acadingo'/);
  assert.doesNotMatch(p, /'\/ingilizce\/'/);
});

test('yönlendirme: eski /ingilizce adresleri panele 301', () => {
  const y = read('_redirects');
  assert.match(y, /^\/ingilizce {2}\/dashboard\.html {2}301$/m);
  assert.match(y, /^\/ingilizce\/\* {2}\/dashboard\.html {2}301$/m);
});

/* 08.11.2026 "Derdini seç" (css/acadex-dert.css, js/acadex-dert.js); 11.12.2026: İngilizce derdi kalktı */
test('landing: #dert bölümü Soru sor ile Kayıt arasında; beş dert, beş cevap', () => {
  const h = read('index.html'), s = h.indexOf('<section id="soru"'), d = h.indexOf('<section id="dert"'), k = h.indexOf('<section id="kayit"');
  assert.ok(s > 0 && s < d && d < k, 'sıra: soru < dert < kayit');
  const sec = h.slice(d, k);
  const c = (sec.match(/data-drt-c="([a-z]+)"/g) || []).map((x) => x.slice(12, -1)), kk = (sec.match(/data-drt-k="([a-z]+)"/g) || []).map((x) => x.slice(12, -1));
  assert.equal(c.length, 5); assert.deepEqual(c, kk, 'her derdin bir cevabı');
  assert.ok(!c.includes('ing'), 'İngilizce derdi yok');
  assert.equal((sec.match(/<article class="drt-k"[^>]*hidden>/g) || []).length, 4, 'betik yokken ilk cevap açık');
  assert.doesNotMatch(h, /class="note-sec"|data-nf=""|Test koordinatöründen not|Kurucu ortaktan not/);
  assert.match(h, /<div class="fsig"><span>© 2026 Acadex<\/span>/);
  assert.match(h, /<link rel="stylesheet" href="css\/acadex-dert.css">/);
  assert.match(h, /<script src="js\/acadex-dert.js"><\/script>/);
  assert.doesNotMatch(read('css/acadex-dert.css'), /(^|[^-\w])\.(on|ust)\b(?![-\w])\s*[{,]/m, 'çakışan çıplak sınıf yok');
  assert.match(read('js/acadex-dert.js'), /aria-pressed/);
});
