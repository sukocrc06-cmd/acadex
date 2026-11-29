/* ==========================================================================
   ACADEX — ANA SAYFA TEK RİTİM (tests/ana-sayfa-ritim.js), 29.11.2026

   NEDEN VAR: index.html'e Kids tanıtım sayfasındaki düzen getirildi (js/acadex-ritim.js +
   css/acadex-ritim.css): GSAP ile bölüm başına tek giriş, Lenis ile yumuşak tekerlek, React Bits'ten
   React'siz üç efekt (başlık kelime kelime, düğme mıknatısı, zemin ışığı fareye uyar), hepsi aynı
   eğri ve sürede. Bu dosya şunları korur:
     - ritim tek yerde ve CSS token'larıyla aynı (expo.out = cubic-bezier(.16,1,.3,1), .9s)
     - GSAP / Lenis yerel, lisanslı, CDN'siz; Kids kopyalarıyla birebir aynı kod
     - kapı: hareketi azalt / zayıf cihaz (acx-lite formülü) → hiçbir şey değişmez
     - eski tekerlek yumuşatması ve .rise IntersectionObserver'ı Lenis/GSAP varken çift çalışmaz
     - GSAP gelmezse yedek: .rise'lar yine açılır, başlık gizli kalmaz
   Çalıştırma:  node tests/ana-sayfa-ritim.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const js = read('js/acadex-ritim.js'), css = read('css/acadex-ritim.css'), html = read('index.html');

test('ritim tek yerde; index.html token\'ları aynı eğri ve süre', () => {
  assert.match(js, /var RITIM = \{ ease: 'expo\.out', sure: 0\.9, ara: 0\.06 \};/);
  assert.match(js, /function egri\(t\) \{ return t >= 1 \? 1 : 1 - Math\.pow\(2, -10 \* t\); \}/);
  assert.match(js, /gs\.defaults\(\{ ease: RITIM\.ease, duration: RITIM\.sure \}\);/);
  assert.match(html, /--d-slow:\.9s;/);
  assert.match(html, /--ease:cubic-bezier\(\.16,1,\.3,1\);--ease-io:cubic-bezier\(\.16,1,\.3,1\);/);
  assert.equal((js.match(/ease: '/g) || []).length, 1, 'ayrı ease yok (yalnız RITIM)');
  assert.doesNotMatch(js, /duration: [0-9.]+/, 'ayrı süre yok');
});

test('GSAP ve Lenis yerel, lisanslı, Kids kopyasıyla aynı kod; CDN yok', () => {
  const g = read('js/acadex-gsap.js'), l = read('js/acadex-lenis.js');
  const govde = (s) => s.slice(s.indexOf('*/') + 2);
  assert.equal(govde(g), govde(read('kids/assets/kids-gsap.js')), 'GSAP birebir');
  assert.equal(govde(l), govde(read('kids/assets/kids-lenis.js')), 'Lenis birebir');
  assert.match(g.slice(0, 600), /Standard "No Charge" License/); assert.match(l.slice(0, 400), /Lisans: MIT/);
  assert.match(js, /'\/js\/acadex-gsap\.js'/); assert.match(js, /'\/js\/acadex-lenis\.js'/);
  assert.doesNotMatch(js, /cdn|unpkg|jsdelivr/i);
  assert.doesNotMatch(js, /ReactDOM|React\.createElement|from ['"]react/);
});

test('kapı: hareketi azalt ve zayıf cihazda hiçbir şey yapmaz (acx-lite ile aynı formül)', () => {
  assert.match(js, /var aktif = !mq\('\(prefers-reduced-motion: reduce\)'\) && !lite && 'IntersectionObserver' in W;/);
  const f = "!!(nav.connection && nav.connection.saveData) || ((nav.hardwareConcurrency || 8) <= 4 && (nav.deviceMemory || 8) <= 4)";
  assert.ok(js.includes('var lite = ' + f) && html.includes('var lite = ' + f), 'lite formülü index.html ile aynı');
  assert.match(js, /if \(!aktif\) return;\n  H\.classList\.add\('ax-ritim'\);/);
  assert.match(js, /var lenisVar = aktif && mq\('\(min-width: 861px\)'\) && mq\('\(pointer: fine\)'\);/, 'eski tekerlekle aynı koşul');
});

test('index.html: modül başta yüklenir; eski tekerlek ve .rise gözcüsü çift çalışmaz', () => {
  const bas = html.slice(0, html.indexOf('</head>'));
  assert.ok(bas.includes('<script src="js/acadex-ritim.js"></script>') && bas.includes('<link rel="stylesheet" href="css/acadex-ritim.css">'));
  assert.match(html, /if \(window\.AXRITIM && AXRITIM\.lenisVar\) \{ glideTo = AXRITIM\.kaydir;[^\n]*\}\n      else if \(desktop && finePointer && !lite\) \{/);
  assert.match(html, /querySelectorAll\(window\.AXRITIM && AXRITIM\.aktif \? '\.hl-scroll,\.mark-in,\.idc' : '\.rise,\.rise-s,\.hl-scroll,\.mark-in,\.idc'\)/);
  assert.match(css, /html\.lenis\{scroll-behavior:auto!important\}/, 'yerel smooth Lenis\'e karışmaz');
});

test('her bölümde tek giriş; .on süsleri tetiklenir; bitişte satır içi stil temizlenir', () => {
  assert.match(js, /D\.querySelectorAll\('\.rise, \.rise-s > \*'\)/);
  assert.match(js, /gs\.fromTo\(o, \{ y: 32, autoAlpha: 0 \}, \{\s*y: 0, autoAlpha: 1, stagger: RITIM\.ara,/);
  assert.match(js, /scrollTrigger: \{ trigger: s, start: 'top 80%', once: true \}/);
  assert.match(js, /onStart: function \(\) \{ m\.forEach\(function \(x\) \{ x\.classList\.add\('on'\); \}\); \}/);
  assert.match(js, /clearProps: 'transform,opacity,visibility,transition'/);
});

test('React Bits uyarlamaları ve başlık güvenliği', () => {
  assert.match(js, /h\.setAttribute\('aria-label', metin\(h\)/, 'başlık tek başlık okunur');
  assert.match(js, /n\.tagName === 'BR' \? ' '/, '<br> boşluk sayılır (ilk denemede "getir,sınava" okunuyordu)');
  assert.match(css, /html\.ax-ritim \[data-hero\] h1\.ink-title\{animation:none!important/, 'eski silme hareketi yerine tek hareket');
  assert.match(css, /html\.ax-ritim:not\(\.ax-hazir\) \[data-hero\] h1\{visibility:hidden\}/);
  assert.match(js, /setTimeout\(function \(\) \{ H\.classList\.add\('ax-hazir'\); \}, 2500\);/, 'yavaş ağda başlık gizli kalmaz');
  assert.match(js, /gs\.quickTo\(b, 'x', \{ duration: RITIM\.sure, ease: RITIM\.ease \}\)/, 'mıknatıs');
  assert.match(js, /D\.querySelectorAll\('\.cta-main'\)/);
  assert.match(css, /html\.ax-gsap \[data-hero\]::before\{translate:calc\(var\(--ax-mx,0\) \* -40px\)/, 'zemin ışığı');
});

test('GSAP gelmezse yedek: .rise açılır, başlık görünür', () => {
  assert.match(js, /Promise\.all\(y\)\.then\(kur, yedek\);/);
  const y = js.slice(js.indexOf('function yedek('), js.indexOf('function kur('));
  assert.match(y, /A\.aktif = false; H\.classList\.add\('ax-hazir'\); H\.classList\.remove\('ax-ritim'\);/);
  assert.match(y, /D\.querySelectorAll\('\.rise,\.rise-s'\)\.forEach\(function \(el\) \{ io\.observe\(el\); \}\);/);
});
summary();
