/* ==========================================================================
   ACADEX — ACADEX KIDS: UZAY YOLCULUĞU TANITIM SAYFASI (tests/kids-yolculuk.js), 21.11.2026

   NEDEN VAR: Kids tanıtım sayfası baştan bir uzay yolculuğu oldu (kids-yolculuk.js/.css):
   astronot rehber, gezegene dalış, gezegen → giriş kartı, Söyle balonları, masal + canlı
   kelimeler. GSAP + ScrollTrigger yerel dosyadan (kids-gsap.js) ve yalnız gerektiğinde gelir.
   Bu dosya şunları korur:
     - dört sahne sayfada, her birinin rengi ve rehber sözü var
     - GSAP yerel: dış CDN yok, lisans başlığı duruyor, SW önbelleğinde
     - GSAP gelmezse ya da hareketi azaltta sayfa son hâlini gösterir (kyo-statik / CSS varsayılanı)
     - sürprizler yazıların üstüne binmez (yalnız kenar şeritleri, içeriğin arkasında)
     - eski kids-scroll.js efektleri uzay modunda çift çalışmaz
     - önek kyo- (yazdırma modülü ky- kullanır; çakışma yok)
     - paket sırası: kids-yolculuk.js, kids-scroll.js'ten önce
   Tarayıcıda (Playwright, masaüstü + telefon, ekran görüntüleriyle) denendi.
   Çalıştırma:  node tests/kids-yolculuk.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const js = read('kids/assets/kids-yolculuk.js'), css = read('kids/assets/kids-yolculuk.css'), html = read('kids/assets/sayfa.html');
const gsap = read('kids/assets/kids-gsap.js'), sw = read('kids/sw.js'), bir = read('kids/assets/birlestir.js'), scr = read('kids/assets/kids-scroll.js');

test('dört sahne var; her birinin rengi ve rehber sözü dolu', () => {
  for (const id of ['kyo-okul', 'kyo-giris', 'kyo-soyle', 'kyo-masal']) {
    const m = html.match(new RegExp('<section[^>]*id="' + id + '"[^>]*>'));
    assert.ok(m, id + ' yok');
    assert.match(m[0], /kyo-sahne/); assert.match(m[0], /data-ky-renk="#[0-9A-Fa-f]{6}"/); assert.match(m[0], /data-ky-soz="[^"]{4,}"/);
  }
  assert.match(html, /class="kl-hero kyo-hero"/);
});
test('Söyle sahnesinde 5 balon, her birinde İngilizce kelime', () => {
  const b = html.match(/class="kyo-balon"[^>]*data-ky-kelime="[a-z]+"/g) || [];
  assert.equal(b.length, 5);
});
test('GSAP yerel ve lisanslı; dış CDN yok; SW önbelleğinde', () => {
  assert.match(gsap.slice(0, 600), /GreenSock|gsap/i); assert.match(gsap.slice(0, 900), /license|lisans/i);
  assert.match(gsap, /ScrollTrigger/);
  assert.doesNotMatch(js, /cdn\.|unpkg|jsdelivr/);
  assert.match(js, /\/kids\/assets\/kids-gsap\.js/);
  assert.match(sw, /'\/kids\/assets\/kids-gsap\.js'/);
});
test('hareketi azalt ve GSAP hatası: sade mod', () => {
  assert.match(js, /prefers-reduced-motion/); assert.match(js, /kyo-statik/);
  assert.match(js, /gsapYukle\(\)\.then\(sahneler, function/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  /* giriş kartındaki gezegen köşede durur (CSS son hâl; 29.11'den beri GSAP varken de) */
  assert.match(css, /html\.kyo \.kyo-mkart-gz\{transform:translate\(115%,-125%\) scale\(\.32\)\}/);
  assert.doesNotMatch(css, /\n\.kyo-mkart-gz\{[^}]*transform:translate/);
});
test('sürprizler kenar şeritlerinde ve içeriğin arkasında', () => {
  assert.match(js, /yalnız sağ\/sol kenar şeritleri/);
  assert.match(css, /\.kyo-surpriz\{position:absolute;z-index:1;/);
});
test('rehber balonu kendiliğinden söner', () => {
  assert.match(js, /kyo-sus/); assert.match(css, /\.kyo-r-balon\.kyo-sus\{opacity:0/);
});
test('ışık kartındaki başlıklar beyaza boyanmaz; film sınıflarına ezme kids-film.css\'te', () => {
  const film = read('kids/assets/kids-film.css');
  assert.doesNotMatch(film, /html\.kyo [^{]*\.kt2-sol>h2/);
  assert.match(film, /html\.kyo \.kb-panel\{/);
});
test('kids-scroll uzay modunda eski efektleri çalıştırmaz', () => {
  const n = (scr.match(/UZAY\(\)/g) || []).length; assert.ok(n >= 3, 'UZAY() korumaları: ' + n);
});
test('paket sırası', () => {
  const a = bir.indexOf("'kids-yolculuk.js'"), b = bir.indexOf("'kids-scroll.js'");
  assert.ok(a > 0 && b > a, 'kids-yolculuk.js kids-scroll.js\'ten önce olmalı');
  assert.match(bir, /'kids-yolculuk\.css'/);
  assert.doesNotMatch(bir, /'kids-gsap\.js'/, 'GSAP pakete gömülmez, gerektiğinde yüklenir');
});

test('önek kyo-: yazdırma modülünün ky- sınıflarıyla çakışmaz', () => {
  assert.doesNotMatch(css, /(^|[^a-z-])\.ky-/m); assert.doesNotMatch(html, /class="[^"]*\bky-/);
  assert.match(js, /classList\.add\('kyo'\)/); assert.match(scr, /classList\.contains\('kyo'\)/);
});
test('27.11.2026 telefon/tablet akıcılığı; 29.11 (2): uzay sahneleri de tek giriş, oturtma yok; adres çubuğu zıplatmaz', () => {
  /* 29.11 (2): pin/scrub/snap ve sahne zaman çizelgeleri kalktı; her ekranda tek giriş */
  assert.doesNotMatch(js, /pin: |scrub: |snap: |sahneKur|KY_OTURTMA/, 'ekrana oturtma ve kaydırmayla oynatma yok');
  assert.match(js, /gs\.utils\.toArray\('#icerik > section:not\(\.kyo-hero\):not\(\.kyo-sahne\)'\)/);
  /* 19.12.2026 (#256): dört sahne kaydırınca kendi sıralı girişini bir kez oynar (once), bitişte transform CSS'e bırakılır */
  for (const id of ['kyo-okul', 'kyo-giris', 'kyo-soyle', 'kyo-masal']) assert.match(js, new RegExp("sahneTl\\('" + id + "'\\)"), id + ' sahne girişi');
  assert.match(js, /gs\.timeline\(\{ scrollTrigger: \{ trigger: [^}]*once: true \} \}\)/, 'sahne girişi bir kez oynar');
  assert.match(js, /\.from\(s\.q\('\.kyo-a-bus'\), \{ x: '-=520', autoAlpha: 0, clearProps: 'transform' \}/, 'araç bitişi CSS transform (telefonda yok)');
  assert.match(js, /onStart: function \(\) \{ bl\.forEach\(function \(b\) \{ b\.style\.transition = 'none'; \}\); \}/, 'balon CSS geçişi GSAP karelerini geciktirmez');
  assert.doesNotMatch(css, /html\.kyo-gsap \.kyo-dalis|html:not\(\.kyo-gsap\)/, 'bitmiş hâl GSAP\'a bağlı değil');
  assert.match(js, /b\.addEventListener\('click', function \(\) \{ if \(b\.classList\.contains\('kyo-patladi'\)\)/, 'balonlar dokununca patlar');
  assert.match(js, /ST\.config\(\{ ignoreMobileResize: true \}\)/);
  assert.match(js, /if \(Y\.length && W\.innerWidth === ew && Math\.abs\(W\.innerHeight - eh\) < 220\)/, 'yıldızlar adres çubuğunda yeniden dağılmaz');
  /* eski giriş (.kl-gir opacity 0) ile GSAP çakışması: adımlar görünmez kalıyordu.
     29.11: eski CSS girişi uzay sayfasında hiç kurulmaz; GSAP bitiş değerini açıkça verir */
  assert.match(scr, /if \(SAKIN \|\| UZAY\(\) \|\| !\('IntersectionObserver' in W\)\) return;/);
  assert.match(js, /gs\.fromTo\(o, \{ y: 32, autoAlpha: 0 \}, \{ y: 0, autoAlpha: 1, stagger: RITIM\.ara,/);
  assert.doesNotMatch(js, /gs\.from\(el, \{ y: 50, scale: 0\.9, opacity: 0/);
  /* film: ilerleme innerHeight değil sticky çerçeveyle; çerçeveler svh */
  const film = read('kids/assets/kids-film.js'), fcss = read('kids/assets/kids-film.css');
  assert.match(film, /function ilerleme\(\) \{ var r = bolum\.getBoundingClientRect\(\), yol = r\.height - cerceve\(yap\);/);
  assert.doesNotMatch(film, /yol = r\.height - W\.innerHeight/);
  assert.doesNotMatch(fcss, /100dvh/, 'sticky çerçeve kaydırırken boy değiştirmez');
  /* eğim: dokunmatikte yalnız film çerçevesine, kaydırma yokken, yuvarlanmış */
  assert.match(scr, /hedef = D\.querySelector\('\[data-kf-yap\]'\)/); assert.match(scr, /Date\.now\(\) - sonKay < 300\) return;/); assert.match(scr, /Math\.round\(x \* 50\) \/ 50/);
});

/* 29.11.2026: GSAP + Lenis + React Bits uyarlamaları tek ritimde; her bölümde tek hareket */
test('29.11.2026 tek ritim: GSAP varsayılanı, Lenis, CSS aynı eğri/süre; sahnelerde ayrı ease/süre yok', () => {
  const css = read('kids/assets/kids-yolculuk.css'), sw = read('kids/sw.js'), len = read('kids/assets/kids-lenis.js');
  assert.match(js, /var RITIM = \{ ease: 'expo\.out', sure: 0\.9, ara: 0\.06 \};/);
  assert.match(js, /function ritimEgri\(t\) \{ return t >= 1 \? 1 : 1 - Math\.pow\(2, -10 \* t\); \}/, 'Lenis eğrisi = expo.out');
  assert.match(js, /gs\.defaults\(\{ ease: RITIM\.ease, duration: RITIM\.sure \}\);/);
  assert.match(css, /html\.kyo\{--kr-egri:cubic-bezier\(\.16,1,\.3,1\);--kr-sure:\.9s\}/, 'CSS karşılığı');
  /* hiçbir tween kendi eğrisini/süresini taşımaz: hepsi RITIM'den */
  assert.equal((js.match(/ease: '/g) || []).length, 1, 'ayrı ease yok (yalnız RITIM tanımı)');
  assert.doesNotMatch(js, /duration: [0-9.]+/, 'ayrı süre yok');
  assert.doesNotMatch(css, /kyJole|cubic-bezier\(\.3,1\.6/, 'jöle/esneme kalktı');
  /* Lenis: yerel, değiştirilmemiş, lisanslı; ScrollTrigger ile tek saat; gizliyken kapalı */
  assert.match(len, /^\/\* ACADEX KIDS · Lenis 1\.3\.27[\s\S]*Lisans: MIT/);
  assert.match(len, /globalThis\.Lenis=/);
  assert.match(js, /duration: RITIM\.sure, easing: ritimEgri, autoRaf: false/);
  assert.match(js, /lenis\.on\('scroll', ST\.update\);/);
  assert.match(js, /gs\.ticker\.add\(function \(t\) \{ if \(lenis\) lenis\.raf\(t \* 1000\); \}\);/);
  assert.match(js, /if \(kok\.hidden\) lenisKapat\(\); else lenisAc\(\);/, 'durmuş Lenis tekerleği yutar: oyunda yok edilir');
  assert.match(sw, /'\/kids\/assets\/kids-lenis\.js'/);
  assert.doesNotMatch(js, /cdn|unpkg|jsdelivr/i);
  /* React Bits uyarlamaları: React yok, aynı ritim */
  assert.doesNotMatch(js, /ReactDOM|React\.createElement|from ['"]react/);
  assert.match(js, /h\.setAttribute\('aria-label'/, 'harflere bölünen başlık tek başlık okunur');
  assert.match(js, /gs\.quickTo\(b, 'x', \{ duration: RITIM\.sure, ease: RITIM\.ease \}\)/, 'mıknatıs');
  assert.match(js, /gs\.quickTo\(fare, 'x', \{ duration: RITIM\.sure, ease: RITIM\.ease \}\)/, 'zemin fareye uyar');
  assert.match(js, /x = s\.x - fare\.x \* s\.h \* 60/);
  /* paket güncel */
  const html = read('kids/index.html');
  assert.ok(html.includes('function lenisAc()') && html.includes('.kyo-harf{'), 'node kids/assets/birlestir.js');
});
summary();
