/* ==========================================================================
   ACADEX — ACADEX ANALİZ TANITIM SAYFASI TESTLERİ (tests/stat-tanitim.js), 16.12.2026

   NEDEN VAR:
     - acadex.com.tr/analiz (analiz/index.html) tanıtımına "çan eğrisi A" logosu (analiz/logo.svg +
       sayfada satır içi kopya) ve "çıktıdan teze" rapor sahnesi (#rapor) eklendi: GSAP ile sabitlenen
       sahnede çıktı kartları tez sayfasına uçar, bulgular paragrafı yazılır, yöntem + kaynakça gelir.
     - Rapor sahnesindeki sayılar hikayedeki t-testi kartıyla aynı olmalı (t(198) = 2.84, p = .005, d = 0.40).
     - GSAP yoksa / hareket azaltılmışsa sahne son durumda durur (sınıf rp-statik varsayılan).
     - Ana sayfaya bir ara eklenen Stat sahnesi ve bölüm rayı geri alındı; index.html onları yüklememeli.

   Calistirma:  node tests/stat-tanitim.js
   ========================================================================== */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();

const an = read('analiz/index.html');
const logo = read('analiz/logo.svg');
const rapor = (an.match(/<section class="rapor rp-statik" id="rapor">[\s\S]*?<\/section>/) || [''])[0];

test('logo: çan eğrisi A dosyası ve sayfadaki satır içi kopya aynı çizimi kullanır; sekme simgesi bağlı', () => {
  const d = 'M4 25.5C9 25.5 11.2 6.5 16 6.5S23 25.5 28 25.5';
  assert.ok(logo.includes(d) && an.includes(d), 'eğri');
  assert.ok(logo.includes('M10 19H22') && an.includes('M10 19H22'), 'A çizgisi');
  assert.match(an, /<link rel="icon" href="logo\.svg" type="image\/svg\+xml">/);
  assert.doesNotMatch(an, /class="logo-mark"/, 'eski dört kare kalmadı');
  assert.equal((an.match(/<linearGradient id="ax[AB]"/g) || []).length, 2, 'üst ve alt logoda farklı kimlik');
});

test('rapor sahnesi: hikaye ile ana menüye bağlı, varsayılan son durum, sayılar hikayeyle aynı', () => {
  assert.ok(rapor, '#rapor yok');
  assert.ok(an.indexOf('id="hikaye"') < an.indexOf('id="rapor"') && an.indexOf('id="rapor"') < an.indexOf('id="moduller"'));
  assert.match(an, /<a href="#rapor">Rapor<\/a>/);
  for (const s of ['t</i>(198) = 2.84', '<i>p</i> = .005', '<i>d</i> = 0.40', '3.92', '3.67', '0.61', '0.63']) assert.ok(rapor.includes(s), s);
  assert.ok(an.includes('t(198) = 2.84, p = .005, d = 0.40'), 'hikaye kartı');
  assert.equal((rapor.match(/class="rp-kart"/g) || []).length, 3); assert.equal((rapor.match(/rp-slot/g) || []).length, 3);
  assert.match(an, /\.rp-statik \.rp-sayfa\{position:relative;inset:auto\}/);
  assert.match(an, /prefers-reduced-motion: no-preference/, 'animasyon yalnız hareket serbestken');
});

test('içerik: dört modül açık (beta; 20.12.2026 SEM, PLS, Power yayında), Stat yetenekleri ve doğrulama dürüst', () => {
  for (const m of ['03 · Acadex SEM · beta', '04 · Acadex PLS · beta', '05 · Acadex Power · beta']) assert.ok(an.includes(m), m);
  assert.doesNotMatch(an, /Acadex (SEM|PLS|Power) · yakında/, 'yayındaki modül "yakında" görünmez');
  assert.doesNotMatch(an, /açık kaynaklı istatistik kütüphanelerine dayanır/);
  assert.match(an, /SciPy, statsmodels, pingouin ve semopy/);
  assert.doesNotMatch(an, /<h4>Giriş yap<\/h4>/, 'Stat girişsiz açılır');
  assert.doesNotMatch(an, /Ali İhsan|Çetin/);
});

test('27.12.2026 giriş: dört satırlık öz, üç kaynakça biçimi, paketler girişten hemen sonra; G*Power adı geçmez', () => {
  const s = (x) => an.indexOf(x);
  for (const m of ['Modern arayüz', 'Türkçe ve İngilizce destek', 'Kurulum yok', 'Akademik hayat için yepyeni özellikler']) assert.ok(an.includes(`<li>${m}</li>`), m);
  assert.match(an, /<strong>APA · MLA · ISO 690<\/strong>kaynakça biçimi/); assert.doesNotMatch(an, /veri desteği/);
  assert.ok(s('class="hero"') < s('id="paketler"') && s('id="paketler"') < s('id="hikaye"') && s('id="hikaye"') < s('id="rapor"'), 'sıra');
  assert.match(an, /<nav class="nav-links" id="navLinks">\s*<a href="#paketler">Paketler<\/a>/); assert.doesNotMatch(an, /G\*Power/);
});

test('canlı laboratuvar: beş sahne, sayılar elle yazılmamış, duraklatılabilir, hareketi azalt ayarına uyar', () => {
  const l = read('analiz/ortak/canli-lab.js'); assert.match(an, /<script src="ortak\/canli-lab\.js"><\/script>/);
  assert.equal((l.match(/\{ h: h\d, renk/g) || []).length, 5); assert.match(l, /prefers-reduced-motion/); assert.match(l, /durdu = !durdu/); assert.match(l, /document\.hidden/); assert.match(l, /IntersectionObserver/);
  assert.match(l, /s: \(\) => `β = \$\{k2\(rAB\)\}/, 'sonuç satırı hesaplanan değerden');
});

test('İngilizce sayfa: metin düğümlerinin hepsinin karşılığı var (Türkçe harfli cümle çevirisiz kalmaz)', () => {
  const { EN } = require('../analiz/ortak/tanit-dil.js'), govde = an.slice(an.indexOf('<body>'), an.indexOf('<script src="ortak/canli-lab.js">')).replace(/<div class="lab hero-fade"[\s\S]*?<\/button><\/div><\/div>/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const eksik = [...govde.matchAll(/>([^<>]+)</g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()).filter((t) => /[çğışÇĞİŞöüÖÜ]/.test(t) && !(t in EN));
  assert.deepEqual([...new Set(eksik)], []);
  for (const [k, v] of Object.entries(EN)) assert.doesNotMatch(v, /[çğışÇĞİŞ]/, k);
});

test('ana sayfa: geri alınan Stat sahnesi ve bölüm rayı yüklenmez', () => {
  const ix = read('index.html');
  assert.doesNotMatch(ix, /acadex-stat-tanitim|acadex-bolum-ray|id="stat"/);
  assert.doesNotMatch(read('js/acadia-rehber.js'), /q: '#stat'/);
});

summary();
