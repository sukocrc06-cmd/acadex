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

test('alt kısım adliye kanatları + moot court girişi: dosya klasörleri, olgu sekmeleri, rol/mahkeme süzgeci', () => {
  const tam = read('hukuk/lexlab-tam.js'), tcss = read('hukuk/lexlab-tam.css'), mk = read('hukuk/lexlab-moot2.js'), mcss = read('hukuk/lexlab-moot2.css');
  assert.ok(PAGE.indexOf('<script src="lexlab-moot2.js"></script>') > PAGE.indexOf('<script src="lexlab-tam.js"></script>'));
  assert.ok(PAGE.indexOf('href="lexlab-moot2.css"') > 0);
  assert.match(tam, /ad: 'Kütüphane kanadı'[\s\S]*ad: 'Adliye koridoru'[\s\S]*ad: 'Sınav salonu'/);
  assert.match(tam, /if \(h3\) \$\('\.lt-kb-y', b\)\.insertBefore\(h3/, 'grup başlığı silinmez, banda taşınır');
  assert.match(tcss, /body\.lx-tam \.lx-top \.lx-yer\{display:none\}/, 'yalnız üst çubuktaki konum çipi gizlenir (salondaki kişiler de .lx-yer)');
  assert.doesNotMatch(tcss, /body\.lx-tam \.lx-yer\{/);
  assert.match(mcss, /svg g\.lx-yer\{display:inline\}/);
  /* moot girişi vm'de */
  const V = [
    { id: 'eski1', ad: 'Gece yarısı bahçede', alan: 'ceza', mahkeme: 'Ağır Ceza Mahkemesi', taraf: 'Sanık müdafii', olay: 'Bahçede bir yabancı', renk: '#7A1F2B' },
    { id: 'kira-a', aile: 'kira', ad: 'Kira artışı · yazılı sözleşme', alan: 'ozel', mahkeme: 'Sulh Hukuk Mahkemesi', taraf: 'Davacı (kiraya veren) vekili', olay: 'Kira', ek: 'yazılı' },
    { id: 'kira-b', aile: 'kira', ad: 'Kira artışı · sözlü anlaşma', alan: 'ozel', mahkeme: 'Sulh Hukuk Mahkemesi', taraf: 'Davacı (kiraya veren) vekili', olay: 'Kira', ek: 'sözlü' },
    { id: 'kira-c', aile: 'kira', ad: 'Kira artışı · ihtar yok', alan: 'ozel', mahkeme: 'Sulh Hukuk Mahkemesi', taraf: 'Davacı (kiraya veren) vekili', olay: 'Kira', ek: 'ihtar' }
  ];
  let cagri = null;
  const sb = { document: {}, LX: { L: {}, K: { moot: { puan: { 'kira-b': 85 } } }, RM: true, $: () => null, $$: () => [], X: (t) => String(t), mootVakalar: () => V, moot: (id) => { cagri = id; } } };
  sb.window = sb; vm.createContext(sb); vm.runInContext(mk, sb);
  const M = sb.LX.mootGiris; assert.ok(M);
  const kl = M.klasorler(V);
  assert.equal(kl.length, 2, 'üç olgu tek klasör'); assert.equal(kl[1].ad, 'Kira artışı'); assert.equal(kl[1].v.length, 3);
  assert.equal(M.olguAd(V[2]), 'sözlü anlaşma'); assert.equal(M.olguAd(V[0]), '');
  assert.equal(M.rolOf('Sanık müdafii'), 'mudafi'); assert.equal(M.rolOf('Şüpheli müdafii'), 'mudafi'); assert.equal(M.rolOf('Davalı (kefil) vekili'), 'davali'); assert.equal(M.rolOf('Katılan vekili'), 'katilan'); assert.equal(M.rolOf('Başvurucu vekili'), 'basvurucu'); assert.equal(M.rolOf('Hasım'), 'diger');
  M.filtre.rol = 'mudafi'; assert.deepEqual(V.filter(M.uyar).map((v) => v.id), ['eski1']); M.filtre.rol = '';
  M.filtre.yeni = true; assert.deepEqual(V.filter(M.uyar).map((v) => v.id), ['eski1', 'kira-a', 'kira-c'], 'yalnız savunulmamış'); M.filtre.yeni = false;
  M.filtre.mahkeme = 'Sulh Hukuk Mahkemesi'; M.filtre.q = 'ihtar'; assert.deepEqual(V.filter(M.uyar).map((v) => v.id), ['kira-c'], 'arama kilit olguda da'); M.filtre.mahkeme = ''; M.filtre.q = '';
  assert.match(M.damga(85), /data-d="iyi">SAVUNULDU · 85/); assert.match(M.damga(60), /orta/); assert.equal(M.damga(undefined), '');
  assert.equal(M.kisaMah('Acadex 3. Asliye Ceza Mahkemesi'), '3. Asliye Ceza');
  sb.LX.moot('kira-a'); assert.equal(cagri, 'kira-a', 'vakalı çağrı duruşmaya gider (çekirdek)');
  assert.match(mk, /havuz = V\.filter\(function \(v\) \{ return uyar\(v\) && P\[v\.id\] == null && v\.id !== sonCek; \}\);/, 'çekiliş: süzgece uyan, savunulmamış, üst üste aynı değil');
  assert.match(mcss, /\.mf-cek\.sakin \.mf-deste,\.mf-cek\.sakin \.mf-kapak\{display:none\}/);
});

test('modern adliye ve çalışma masam (lexlab-masa): en son yüklenir, plan gerçek ilerlemeden işaretlenir', () => {
  const yer = (x) => PAGE.indexOf(x);
  assert.ok(yer('<script src="lexlab-masa.js"></script>') > yer('<script src="lexlab-moot2.js"></script>') && yer('<script src="lexlab-bulut.js"></script>') > yer('<script src="lexlab-masa.js"></script>'));
  assert.ok(yer('href="lexlab-masa.css"') > yer('href="lexlab-moot2.css"'));
  const kod = read('hukuk/lexlab-masa.js'), css = read('hukuk/lexlab-masa.css');
  assert.match(css, /body\.lx-tam\{color:var\(--ink\)\}/, '.lx-tam (yeşil "tamam") holü boyamaz');
  const depo = {}; const konu = (id) => ({ id, ad: 'Konu ' + id });
  const D2 = [{ id: 'medeni', ad: 'Medeni Hukuk', konuSay: 3, kitap: [{ b: 'B', k: [konu('m0'), konu('m1'), konu('m2')] }] }];
  const sb = { document: { body: { classList: { contains: () => true } } }, matchMedia: null };
  sb.window = sb;
  sb.LX = { L: { DERS2: D2, GOREV: [{ id: 1 }], ATOLYE: [{}], MOOT: [{}], DOSYA: [], KAT: [], PAKET_LISTE: { medeni: { konu: 5 } } }, K: { rol: 'stajyer', kut: { ok: {}, tekrar: {} }, hm: { seri: {}, kutu: {} }, hikaye: { puan: {} }, dosya: {} }, S: { ekran: 'kat' }, RM: true, $: () => null, $$: () => [], X: String, ls: { get: (k, d) => (k in depo ? JSON.parse(depo[k]) : d), set: (k, v) => { depo[k] = JSON.stringify(v); } }, ciz() {}, simAc() { return 'g'; }, ekran() {} };
  vm.createContext(sb); vm.runInContext(kod, sb);
  const M = sb.LX.masa, K = sb.LX.K;
  let P = M.planYap(); assert.deepEqual(Array.from(P, (x) => x.k), ['ders', 'soru', 'uygula']); assert.ok(P.every((x) => !x.ok));
  K.kut.ok.m0 = Date.now(); P = M.planYap(); assert.equal(P[0].ok, true, 'konu okununca işaretlenir'); assert.match(P[0].s, /Konu m1/, 'sıradaki konu');
  const g = M.baz() && JSON.parse(depo.masa).g; K.hm.seri[g] = 19; assert.equal(M.planYap()[1].ok, false); K.hm.seri[g] = 20; assert.equal(M.planYap()[1].ok, true);
  K.kut.tekrar.m0 = { n: 0, t: 1 }; assert.match(M.planYap()[2].b, /^1 tekrar bekliyor/);
  assert.deepEqual(Array.from(M.karne().konu), [1, 5], 'toplam, paket listesindeki konu sayısından');
  depo.usul = JSON.stringify({ gecmis: [{ ad: 'Geçmiş', son: '2020-01-01' }, { ad: 'Bugün', son: g }] });
  assert.deepEqual(Array.from(M.sureler(), (x) => x.ad), ['Bugün'], 'geçmiş süre gösterilmez'); assert.equal(M.kalan(0), 'bugün son gün');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.mz-sahne \*/);
});

test('bulut kaydı (lexlab-bulut): karar tablosu, birleştirme ilerleme kaybetmez, SQL yalnız sahibine açık', () => {
  const sb = {}; sb.window = sb; sb.document = {}; vm.createContext(sb); vm.runInContext(read('hukuk/lexlab-bulut.js'), sb);
  const B = sb.LXBULUT, y = { rol: 'stajyer' }, oz = B.ozetle(y);
  assert.equal(B.karar({}, null, null, 'u'), 'yok'); assert.equal(B.karar(y, null, null, 'u'), 'gonder'); assert.equal(B.karar({}, { surum: 1 }, null, 'u'), 'al');
  assert.equal(B.karar(y, { surum: 1 }, null, 'u'), 'birlestir');
  const k = { uid: 'u', surum: 2, ozet: oz };
  assert.equal(B.karar(y, { surum: 2 }, k, 'u'), 'yok'); assert.equal(B.karar(y, { surum: 3 }, k, 'u'), 'al'); assert.equal(B.karar({ rol: 'aday' }, { surum: 2 }, k, 'u'), 'gonder'); assert.equal(B.karar({ rol: 'aday' }, { surum: 3 }, k, 'u'), 'birlestir');
  assert.equal(B.karar({}, { surum: 2 }, k, 'u'), 'gonder', 'kullanıcı sıfırladıysa buluttan geri gelmez');
  assert.equal(B.karar(y, { surum: 9 }, k, 'baska'), 'al'); assert.equal(B.karar(y, null, k, 'baska'), 'baskasi', 'başka hesabın kaydı bu hesaba yazılmaz');
  const s = JSON.parse(JSON.stringify(B.hepsiniBirlestir({ kut: { ok: { a: 5 }, tekrar: { a: { n: 1, t: 10 } } }, dil: { puan: { x: 80 } }, hmgs: [{ t: 2, d: 1 }] }, { kut: { ok: { b: 6 }, tekrar: { a: { n: 0, t: 20 } } }, dil: { puan: { x: 60, y: 50 } }, hmgs: [{ t: 1, d: 3 }, { t: 2, d: 1 }], moot: { puan: { m: 70 } } })));
  assert.deepEqual(s.kut, { ok: { a: 5, b: 6 }, tekrar: { a: { n: 0, t: 20 } } }); assert.deepEqual(s.dil.puan, { x: 80, y: 50 }); assert.deepEqual(s.hmgs.map((x) => x.t), [1, 2]); assert.equal(s.moot.puan.m, 70);
  const sql = read('supabase/migrations/20261222_lexlab_bulut.sql');
  assert.match(sql, /enable row level security/); assert.match(sql, /set search_path = ''/); assert.match(sql, /revoke all on function public\.lexlab_ilerleme_yaz\(jsonb, integer\) from public, anon/); assert.doesNotMatch(sql, /for (insert|update|all)/);
  assert.match(read('js/auth.js'), /hukuk: 'hukuk\/'/, 'girişten sonra LexLab\'a dönüş');
});

summary();
