/* ==========================================================================
   ACADEX — HUKUK PAKETİ (Acadex LexLab) YAYIN TESTLERİ (tests/hukuk-paket.js), 08.12.2026

   NEDEN VAR: LexLab tasarım klasöründen (acadex tasarım/hukuk) hukuk/ klasörüne taşındı.
   Cloudflare paketi izin listesiyle çalışır: KOK_KLASOR'da olmayan klasör yayına girmez
   (CAD'de aynı tuzak). Bu dosya: hukuk/ paketlenen klasörlerde mi; sayfanın yüklediği her
   betik ve stil dosyası gerçekten var mı; menü kaydı ve paket eşlemesi tutarlı mı; SQL'de
   "yakında" kalktı mı; sayfa panele dönüş bağlantısı taşıyor mu; ürün kuralı (öğretmen/sınıf/
   ödev özelliği yok) ve uyarı satırı (eğitim amaçlı, hukuki danışmanlık değildir) korunuyor mu.
   Çalıştırma:  node tests/hukuk-paket.js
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

const PAGE = read('hukuk/index.html');
const HTML = read('dashboard.html');
const JS = read('js/acadex-paketler.js');

test('hukuk/ Cloudflare paketine girer, her dosyası izinli', () => {
  const P = require('../tools/cloudflare-paketle.js');
  assert.ok(P.KOK_KLASOR.has('hukuk'), 'KOK_KLASOR hukuk');
  const T = P.tara(path.join(ROOT, 'hukuk'), 'hukuk', []);
  const dis = T.filter((x) => x[1] !== null);
  assert.deepEqual(dis.map((x) => x[0] + ' [' + x[1] + ']'), [], 'dışarıda kalan dosya');
  assert.ok(T.length >= 40, 'dosya sayısı: ' + T.length);
});

test('sayfanın yüklediği her betik/stil var', () => {
  const ref = [...PAGE.matchAll(/<(?:script[^>]*\bsrc|link[^>]*\bhref)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
  assert.ok(ref.length >= 25, 'referans sayısı');
  ref.forEach((u) => assert.ok(fs.existsSync(path.join(ROOT, 'hukuk', u.split('?')[0])), 'yok: ' + u));
  /* ders paketleri liste.js'ten yüklenir */
  const liste = read('hukuk/dersler/liste.js');
  const adlar = [...liste.matchAll(/"([a-z0-9-]+)":\{"konu"/g)].map((m) => m[1]).filter((a) => fs.existsSync(path.join(ROOT, 'hukuk/dersler', a + '.js')));
  assert.ok(adlar.length >= 25, 'ders paketi: ' + adlar.length);
});

test('menü kaydı ve paket eşlemesi', () => {
  assert.match(HTML, /<li class="sidebar-item" id="side-hukuk"><a href="hukuk\/"/);
  const sb = { document: { readyState: 'complete', getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ style: {} }) }, addEventListener() {} };
  sb.window = sb; vm.createContext(sb); vm.runInContext(JS, sb);
  const k = sb.acadexPaket.KATALOG.find((x) => x.code === 'hukuk');
  assert.ok(k && !k.soon, 'hukuk yayında');
  assert.deepEqual(Array.from(k.moduller.side), ['side-hukuk']); assert.deepEqual(Array.from(k.moduller.url), ['hukuk/']);
  assert.deepEqual(Array.from(sb.acadexPaket._saf.sidePaketleri('side-hukuk')), ['hukuk']);
  assert.match(read('supabase/migrations/20261210_hukuk_paketi.sql'), /update public\.package_catalog set soon = false where code = 'hukuk';/);
});

test('sayfa: panele dönüş, uyarı satırı, önbellek başlığı', () => {
  assert.match(PAGE, /<a class="lx-tb lx-acadex" href="\.\.\/dashboard\.html"/);
  assert.match(PAGE, /hukuki danışmanlık değildir/);
  assert.match(read('_headers'), /\n\/hukuk\/\*\n  Cache-Control: no-cache, must-revalidate/);
  assert.ok(JSON.parse(read('vercel.json')).headers.some((h) => h.source === '/hukuk/(.*)'), 'vercel.json');
});

test('ürün kuralı: öğretmen/sınıf/ödev özelliği yok', () => {
  const tum = fs.readdirSync(path.join(ROOT, 'hukuk')).filter((f) => /\.js$/.test(f)).map((f) => read('hukuk/' + f)).join('\n') + PAGE;
  assert.doesNotMatch(tum, /öğretmene ilet|ödev ver|sınıf oluştur/i);
});

test('giriş holü tam ekran (lexlab-tam): yalnız holde, kat kartı, üç kart, gezinme var olan kapılara gider', () => {
  const sira = ['lexlab-ana.js', 'lexlab-tam.js'].map((f) => PAGE.indexOf('<script src="' + f + '"></script>'));
  assert.ok(sira[0] > 0 && sira[1] > sira[0], 'tam, ana\'dan sonra yüklenir');
  assert.ok(PAGE.indexOf('href="lexlab-tam.css"') > PAGE.indexOf('href="lexlab-sehir.css"'));
  const kod = read('hukuk/lexlab-tam.js'), css = read('hukuk/lexlab-tam.css');
  const sinif = new Set(); const govde = { classList: { add: (...a) => a.forEach((x) => sinif.add(x)), remove: (...a) => a.forEach((x) => sinif.delete(x)), toggle() {}, contains: (x) => sinif.has(x) } };
  const KAT = [{ id: 'ceza', no: 1, ad: 'Ceza adliyesi', renk: '#B3262E' }, { id: 'sulh', no: 3, ad: 'Sulh hukuk ve icra', renk: '#B9821F' }, { id: 'istinaf', no: 5, ad: 'Bölge adliye mahkemesi', renk: '#5B3E8E', kilit: 3 }];
  const sb = { document: { body: govde, querySelector: () => null }, addEventListener() {}, LXKISI: { kisi: () => '<g class="kisi"></g>' } };
  sb.window = sb;
  sb.LX = { L: { KAT }, K: { rol: 'stajyer' }, S: { ekran: 'kat' }, $: () => null, $$: () => [], X: (t) => String(t), xpHesap: () => ({ sira: 1 }), ciz() { return 'eski'; } };
  vm.createContext(sb); vm.runInContext(kod, sb);
  const T = sb.LX.tamEkran; assert.ok(T, 'G.tamEkran');
  assert.equal(sb.LX.ciz(), 'eski', 'G.ciz sarılır, eskisi çalışır'); assert.ok(!sinif.has('lx-tam'), 'holde değilken tam ekran yok');
  const h = T.katHTML();
  assert.ok(h.indexOf('data-lt-kat="istinaf"') < h.indexOf('data-lt-kat="sulh"') && h.indexOf('data-lt-kat="sulh"') < h.indexOf('data-lt-kat="ceza"'), 'üst kat üstte');
  assert.match(h, /data-lt-kat="sulh" class="on" aria-current="true"/, 'stajyere önerilen kat: sulh');
  assert.match(h, /istinaf"[^>]*kilitli"><b>5<\/b><span>Bölge adliye mahkemesi<\/span><i class="lt-kilit"/, 'kilitli kat');
  sb.LX.K.rol = 'ogrenci'; assert.match(T.katHTML(), /data-lt-kat="ceza" class="on"/); sb.LX.K.rol = null; assert.doesNotMatch(T.katHTML(), /class="on"/);
  assert.deepEqual(Array.from(T.NAV, (x) => x[1]), ['Ana Sayfa', 'Dersler', 'Sınavlar', 'Analizler', 'Profil']);
  assert.deepEqual(Array.from(T.KART, (x) => x.t), ['Hukuk Fakültesi Öğrencisi', 'Stajyer Avukat', 'HMGS Merkezi']);
  /* düğmeler var olan kapıları açar (yeni özellik yok) */
  for (const s of ['[data-fakulte="katalog"]', '[data-arac="hmgs"]', '[data-ek-kapi="rapor"]', '#lx-kar', '[data-arac="moot"]']) assert.ok(kod.includes("'" + s + "'"), s);
  assert.match(kod, /stajyer: function \(\) \{ G\.asansor\('sulh'\); \}/);
  assert.match(kod, /if \(G\.S && G\.S\.ekran === 'lobi'\) kur\(\$\('#lx-main'\)\); else birak\(\);/);
  assert.match(kod, /svg\.setAttribute\('preserveAspectRatio', 'xMidYMid slice'\)/);
  assert.match(css, /\.lt-hero \.hl-katp\{display:none\}/, 'SVG kat paneli tam ekranda gizli (HTML kartı var)');
  assert.match(css, /height:100svh/); assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.lt-kat/);
  assert.match(css, /\.lt-alt\{left:0;right:0;bottom:calc\(34px \+ 61px\)/, 'telefonda alt gezinme çubuğunun üstünde');
});

summary();
