/* ==========================================================================
   ACADEX — ACADEX STAT TANITIM BÖLÜMÜ + BÖLÜM RAYI TESTLERİ (tests/stat-tanitim.js), 16.12.2026

   NEDEN VAR:
     - Ana sayfaya (index.html #stat) "veriden bulguya" bölümü eklendi: kâğıt sabitlenir,
       kaydırdıkça veri → analiz seçimi → grafik → APA tablosu → bulgular yürür
       (js/acadex-stat-tanitim.js, css/acadex-stat-tanitim.css).
     - Örnek sayılar kendi içinde tutarlı olmalı: tablo, grafik ve paragraf aynı t, sd, p, d'yi
       söyler; bu test t'yi ortalama/SS/n'den yeniden hesaplar. Biri değişirse hepsi değişmeli.
     - Hareket azaltılınca sahne sabitlenmez (Formulo/Atölye ile aynı kural); site rehberi bu
       bölümde kenara çekilir (sakla: true).
     - Bölüm rayı (js/acadex-bolum-ray.js) yalnız sayfada olan bölümleri listeler; listedeki her
       seçici index.html'de bulunmalı.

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

const html = read('index.html');
const js = read('js/acadex-stat-tanitim.js');
const css = read('css/acadex-stat-tanitim.css');
const ray = read('js/acadex-bolum-ray.js');
const rayCss = read('css/acadex-bolum-ray.css');
const rehber = read('js/acadia-rehber.js');
const sec = (html.match(/<section id="stat"[\s\S]*?<\/section>/) || [''])[0];

test('index.html bölümü, stilleri ve betikleri bağlar; bölüm Acadingo ile Gizlilik arasında', () => {
  assert.ok(sec, '#stat bölümü yok');
  assert.match(html, /<link rel="stylesheet" href="css\/acadex-stat-tanitim\.css">/);
  assert.match(html, /<link rel="stylesheet" href="css\/acadex-bolum-ray\.css">/);
  assert.match(html, /<script src="js\/acadex-stat-tanitim\.js"><\/script>/);
  assert.match(html, /<script src="js\/acadex-bolum-ray\.js"><\/script>/);
  const i = (s) => html.indexOf(s);
  assert.ok(i('id="acadingo"') < i('id="stat"') && i('id="stat"') < i('id="gizlilik"'));
  assert.match(sec, /data-sta /); assert.match(sec, /aria-labelledby="sta-t"/);
  assert.equal((sec.match(/<li style="--c:[^"]+"><button type="button">/g) || []).length, 5, 'beş adım');
  assert.equal((sec.match(/class="sta-k sta-k\d"/g) || []).length, 5, 'beş katman');
  assert.match(sec, /href="analiz\/stat\/"/); assert.match(sec, /href="analiz\/"/);
});

test('örnek sayılar tutarlı: t, sd, p, d ortalama/SS/n ile uyuşur ve her yerde aynı', () => {
  const n = 30, m1 = 42.1, s1 = 6.3, m2 = 47.8, s2 = 7.0;
  const sp = Math.sqrt(((n - 1) * s1 * s1 + (n - 1) * s2 * s2) / (2 * n - 2));
  const t = (m1 - m2) / (sp * Math.sqrt(2 / n)), d = (m2 - m1) / sp;
  const tr = (x, k) => x.toFixed(k).replace('.', ',').replace('-', '−');
  assert.equal(tr(t, 2), '−3,32'); assert.equal(tr(d, 2), '0,86');
  for (const s of ['−3,32', '>58<', ',002', '0,86', '42,1', '47,8', '6,3', '7,0']) assert.ok(sec.includes(s), 'tabloda ' + s);
  assert.ok(js.includes('t(58) = −3,32, p = ,002, d = 0,86'), 'paragraf');
  assert.ok(js.includes('(Ort. = 42,1; SS = 6,3)') && js.includes('(Ort. = 47,8; SS = 7,0)'));
  assert.ok(sec.includes('fark 5,7'), 'grafik farkı');
});

test('hareket azaltılınca sahne sabitlenmez; betik son durumu çizer', () => {
  assert.match(css, /prefers-reduced-motion:reduce\)\{[\s\S]*\.sta-track\{height:auto\}[\s\S]*\.sta-stage\{position:relative;height:auto\}/);
  assert.match(js, /if \(sakin\) p = \.999/);
});

test('site rehberi Stat bölümünde kenara çekilir', () => {
  assert.match(rehber, /\{ q: '#stat', [^}]*sakla: true/);
});

test('bölüm rayı: listedeki her seçici sayfada var; dar ekranda ve baskıda gizli', () => {
  const sec = [...ray.matchAll(/\['([#\[][^']+)', '([^']+)'\]/g)].map((m) => m[1]);
  assert.ok(sec.length >= 10);
  for (const s of sec) {
    const ok = s.startsWith('#') ? html.includes('id="' + s.slice(1) + '"') : html.includes(s.slice(1, -1));
    assert.ok(ok, 'sayfada yok: ' + s);
  }
  assert.match(rayCss, /@media \(max-width:1099px\),\(pointer:coarse\)\{\.bry\{display:none\}\}/);
  assert.match(rayCss, /@media print\{\.bry\{display:none\}\}/);
  assert.match(ray, /AXRITIM\.kaydir/, 'sayfanın kaydırma ritmini kullanır');
});

summary();
