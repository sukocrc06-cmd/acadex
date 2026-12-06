/* ==========================================================================
   ACADEX FİNANS — KARİYER KULESİ TESTLERİ (tests/finans-kule.js), 06.12.2026
   labs/kule/ (banka → KOBİ → holding mesaileri) ve Finans panelindeki kule panosu.
   Denetlenenler:
     - panel: kule panosu en üstte, eski istasyonlar "ders atölyesi"nde; kule düğmeleri liman defterine sayılmaz
     - yönlendirme: 'kule' ve 'kule-<kat>[.<mesai>]' anahtarları labs/kule/'ye gider
     - lab: 3 kat × 5 mesai, her mesaide kur/masa/sınav etiketi; bölüm yolları gerçek mesaiye gider
     - kariyer: unvanlar artan, CFO ulaşılabilir ama hepsinin %90'ını ister
     - hesaplar: annüite taksit, NBD, faiz paritesi forward
     - ürün kuralları: ağ isteği yok, öğretmen/ödev yok
   Çalıştırma:  node tests/finans-kule.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();

const LAB = ['kl-app.js', 'kl-banka.js', 'kl-kobi.js', 'kl-holding.js'];
/* sahte DOM: lab dosyaları yalnız tanım yapar; KL.start çağrılmaz */
const yukle = () => {
  const el = () => ({ addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, style: {} });
  const store = {};
  const ctx = {
    console, Math, JSON, Date, Promise, setTimeout, clearTimeout, URLSearchParams,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    location: { hash: '', search: '', origin: 'http://x' }, performance: { now: () => 0 }, requestAnimationFrame: () => 0,
    document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: el, body: el(), documentElement: el() }
  };
  ctx.window = ctx; ctx.parent = ctx; ctx.addEventListener = () => {}; ctx.matchMedia = () => ({ matches: false });
  vm.createContext(ctx);
  LAB.forEach((f) => vm.runInContext(read('labs/kule/' + f), ctx, { filename: f }));
  return ctx;
};

test('panel: kule panosu en üstte; ders atölyesi eski istasyonları taşır; kule düğmeleri liman defterine girmez', () => {
  const html = read('dashboard.html'), s = html.slice(html.indexOf('<section id="finans-view"'));
  const kule = s.indexOf('data-kule-hero'), atolye = s.indexOf('class="axk-atolye'), yard = s.indexOf('<section class="axf-yard');
  assert.ok(kule > 0 && atolye > kule && yard > atolye, 'sıra: kule → ders atölyesi → istasyonlar');
  assert.ok(!/class="axf-head/.test(s), 'eski liman başlığı kalktı');
  assert.match(html, /<link rel="stylesheet" href="css\/acadex-finans\.css">\n<link rel="stylesheet" href="css\/acadex-kule\.css">/);
  assert.match(html, /<script src="js\/acadex-finans\.js"><\/script>\n<script src="js\/acadex-liman\.js"><\/script>\n<script src="js\/acadex-kule\.js"><\/script>/);
  const hero = s.slice(kule, atolye), kb = [...hero.matchAll(/<button[^>]*data-finans-open="(kule[^"]*)"[^>]*>/g)];
  assert.ok(kb.length >= 4, 'sıradaki mesai + üç kat düğmesi');
  kb.forEach((m) => assert.match(m[0], /data-lm-skip/, 'kule düğmesi gemiye sayılmaz: ' + m[1]));
  ['zaman', 'muhasebe', 'borsa', 'dis', 'analiz', 'makro', 'turev', 'kisisel'].forEach((k) => assert.match(s, new RegExp('data-finans-open="' + k + '"'), 'atölye istasyonu duruyor: ' + k));
  const js = read('js/acadex-kule.js');
  assert.match(js, /data-finans-open="kule-' \+ K\[0\] \+ '" data-lm-skip/, 'kule katları da gemiye sayılmaz');
  assert.match(js, /d\.src === 'axlab' && d\.lab === 'kule' && d\.type === 'progress'/);
  assert.match(js, /localStorage\.getItem\('acadex\.kule\.v1'\)/);
  assert.match(read('css/acadex-kule.css'), /prefers-reduced-motion:no-preference/);
});

test('yönlendirme: kule anahtarları labs/kule/ sayfasına, güvenli sekme adıyla gider', () => {
  const f = read('js/acadex-finans.js');
  const m = f.match(/var KULE = (\{[^}]*\});[\s\S]*?var labOf = (function[^\n]*);\n[\s\S]*?(if \(labOf\(k\) === 'kule'\)[^\n]*)\n/);
  assert.ok(m, 'KULE, labOf ve kule dalı bulundu');
  const info = new Function('var KULE = ' + m[1] + '; var labOf = ' + m[2] + '; return function (k) { ' + m[3] + ' return null; };')();
  assert.deepEqual(JSON.parse(JSON.stringify(info('kule'))), { lab: 'kule', tab: 'kule', src: 'labs/kule/index.html', name: 'Acadex Finans · Kariyer kulesi' });
  assert.equal(info('kule-banka').tab, 'banka'); assert.equal(info('kule-holding.kur').tab, 'holding.kur');
  assert.equal(info('kule-yok'), null); assert.equal(info('kule-banka.<x>'), null, 'hash enjeksiyonu yok');
  assert.match(read('js/acadex-medlab-acadia.js'), /kule: 'Acadex Finans · Kariyer kulesi'/);
});

test('lab: üç kat × beş mesai; her mesai çalışır parçalarla tanımlı; bölüm yolları gerçek mesaiye gider', () => {
  const ctx = yukle(), KL = ctx.KL;
  assert.equal(JSON.stringify(Object.keys(KL.GOREV)), '["banka","kobi","holding"]');
  const beklenen = { banka: ['gise', 'bireysel', 'kobi', 'hazine', 'teftis'], kobi: ['fatura', 'kdv', 'bordro', 'nakit', 'maliyet'], holding: ['grup', 'konsol', 'sermaye', 'kur', 'yk'] };
  Object.keys(beklenen).forEach((kat) => {
    assert.equal(KL.GOREV[kat].map((g) => g.k).join(','), beklenen[kat].join(','), kat + ' mesaileri');
    KL.GOREV[kat].forEach((g) => {
      assert.equal(typeof g.kur, 'function', g.k + '.kur'); assert.equal(typeof g.masa, 'function', g.k + '.masa');
      assert.ok(g.ad && g.kisa && g.giris && g.sure, g.k + ' metinleri'); assert.ok(Array.isArray(g.sinav) && g.sinav.length, g.k + ' sınav etiketi');
      assert.ok(g.xp >= 1 && g.xp <= 1.5, g.k + ' xp ağırlığı'); assert.ok(Array.isArray(g.sorular) && g.sorular.length >= 2, g.k + ' Acadia hazır soruları');
    });
  });
  Object.keys(KL.BOLUM).forEach((b) => { assert.ok(KL.BOLUM[b].yol.length >= 5, b); KL.BOLUM[b].yol.forEach((id) => assert.ok(KL.gorevBul(id), b + ' yolu → ' + id)); });
  assert.ok(['bankacilik', 'iktisat', 'isletme', 'muhasebe', 'maliye', 'uti'].every((b) => KL.BOLUM[b]), 'altı bölümün yolu var');
});

test('kariyer: unvanlar artan; CFO ulaşılabilir ama mesailerin neredeyse tamamında yüksek karne ister', () => {
  const ctx = yukle(), KL = ctx.KL;
  const U = KL.UNVAN.map((u) => u.xp); assert.equal(U[0], 0); for (let i = 1; i < U.length; i++) assert.ok(U[i] > U[i - 1]);
  assert.equal(KL.UNVAN[KL.UNVAN.length - 1].ad, 'CFO');
  const tam = { g: {} }; Object.keys(KL.GOREV).forEach((k) => KL.GOREV[k].forEach((g) => { tam.g[k + '.' + g.k] = { best: 100 }; }));
  const max = KL.xpHesap(tam), cfo = U[U.length - 1];
  assert.ok(max >= cfo, 'CFO ulaşılabilir (' + max + ' ≥ ' + cfo + ')'); assert.ok(cfo >= max * 0.88, 'CFO kolay değil');
  assert.equal(KL.unvanOf(0).u.ad, 'Stajyer'); assert.equal(KL.unvanOf(max).u.ad, 'CFO');
  /* sıradaki mesai: bölüm yolunda %85 altındaki ilk mesai */
  const o = { g: { 'kobi.fatura': { best: 90 } }, bolum: 'muhasebe' };
  assert.equal(KL.sonraki(o), 'kobi.kdv');
});

test('hesaplar: annüite taksit, NBD ve faiz paritesi forward', () => {
  const ctx = yukle(), C = ctx.KL.calc;
  assert.ok(Math.abs(C.taksit(100000, 0.02, 12) - 9455.96) < 0.01, 'annüite');
  assert.equal(C.taksit(12000, 0, 12), 1000);
  assert.ok(Math.abs(C.nbd(100, [50, 50, 50], 0.1) - 24.3426) < 1e-3, 'NBD');
  assert.ok(Math.abs(C.forward(42, 0.36, 0.05, 90) - 45.2148) < 1e-3, 'forward');
});

test('ürün kuralları: ağ isteği yok, öğretmen/ödev yok, oranlar kurgusal diye yazılı', () => {
  const tum = LAB.concat(['index.html']).map((f) => read('labs/kule/' + f)).join('\n') + read('js/acadex-kule.js');
  assert.doesNotMatch(tum, /fetch\(|XMLHttpRequest|supabase|sendBeacon/);
  assert.doesNotMatch(tum, /öğretmen|ödev|sınıfa ilet|hocaya ilet/i);
  assert.match(read('labs/kule/index.html'), /kurgusal/);
  assert.match(read('labs/kule/kl-app.js'), /e\.origin !== ORG \|\| e\.source !== W\.parent/, 'yalnız aynı köken ve üst pencere');
});

summary();
