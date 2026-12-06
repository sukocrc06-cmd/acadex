/* ==========================================================================
   ACADEX — PAKET SİSTEMİ TESTLERİ (tests/paketler.js), 06.12.2026

   NEDEN VAR: tıp öğrencisi finans/CAD/hukuk için para ödemek istemiyor. Çekirdek
   herkese açık, alan paketleri (Mimarlık, Hukuk, Mühendislik, Sağlık Bilimleri, Tıp,
   Medica eklentisi, Full Sağlık seti, Finans) üstüne eklenir.
   Bu dosya: istemci kataloğu (js/acadex-paketler.js) ile SQL kataloğu/fiyatları
   (supabase/migrations/20261206_paketler.sql) birebir mi; modül eşlemesi gerçekten
   var olan menü id'lerine ve MedLab lab'larına mı bakıyor; erişim kuralı (kilit kapalıyken
   hiçbir şey kilitlenmez, set paketi içerdiklerini açar, eklenti yalnız kendini açar);
   geçiş kuralı (eski hesap/yönetici/deneme haftası); MedLab kapısı; landing bölümü.
   Görsel doğrulama Playwright ile yapıldı (landing 1440 px ve 390 px, vitrin, Paketlerim).
   07.12: sahneler MedLab kapakları gibi (Acadia ve Hayri kılıkta); landing tek kart + yan oklar.
   Çalıştırma:  node tests/paketler.js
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

const JS = read('js/acadex-paketler.js');
const SQL = read('supabase/migrations/20261206_paketler.sql');
const HTML = read('dashboard.html');
const LANDING = read('index.html');
const MEDLAB = read('js/acadex-medlab.js');

/* modülü sahte pencerede yükle (panel değil: #nav-menu yok → yalnız katalog) */
const sb = { document: { readyState: 'complete', getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ style: {} }) }, addEventListener() {} };
sb.window = sb; vm.createContext(sb); vm.runInContext(JS, sb);
const P = sb.acadexPaket, K = P.KATALOG, S = P._saf;

test('katalog SQL ile birebir: kod, ad, tür, eklenti/set ilişkisi, yakında', () => {
  const satir = [...SQL.matchAll(/\('([a-z]+)',\s*'([^']+)',\s*'(alan|eklenti|set)',\s*'\{([a-z,]*)\}',\s*'\{([a-z,]*)\}',\s*(\d+),\s*(true|false)\)/g)];
  assert.equal(satir.length, K.length, 'SQL satır sayısı');
  satir.forEach((m) => {
    const k = K.find((x) => x.code === m[1]); assert.ok(k, 'istemcide yok: ' + m[1]);
    assert.equal(k.ad, m[2]); assert.equal(k.kind, m[3]);
    assert.deepEqual((k.requires || []).join(','), m[4], m[1] + ' requires'); assert.deepEqual((k.includes || []).join(','), m[5], m[1] + ' includes');
    assert.equal(!!k.soon, m[7] === 'true', m[1] + ' soon');
  });
});
test('aylık fiyat SQL ile aynı; set ayrı ayrı almaktan ucuz', () => {
  K.forEach((k) => { const m = SQL.match(new RegExp("\\('" + k.code + "', 'month', (\\d+), 30\\)")); assert.ok(m, k.code + ' aylık fiyat'); assert.equal(+m[1], k.ay, k.code); });
  const f = K.find((x) => x.code === 'fullsaglik'); assert.ok(f.ay < f.includes.reduce((a, c) => a + K.find((x) => x.code === c).ay, 0));
});
test('modül eşlemesi gerçek: menü id\'leri dashboard.html\'de, lab\'lar acadex-medlab.js LABS içinde', () => {
  K.forEach((k) => {
    k.moduller.side.forEach((id) => assert.ok(HTML.includes('id="' + id + '"'), id));
    k.moduller.lab.forEach((l) => assert.ok(new RegExp('\\n    ' + l + ': \\{ t:').test(MEDLAB), 'lab yok: ' + l));
  });
  /* her MedLab lab'ı en az bir pakette (unutulan lab kilitsiz kalmasın diye değil, vitrinsiz kalmasın diye) */
  [...MEDLAB.matchAll(/\n    ([a-z]+): \{ t: '/g)].forEach((m) => assert.ok(S.labPaketleri(m[1]).length > 0, 'pakette değil: ' + m[1]));
});
test('çekirdek modüller hiçbir pakete bağlı değil (her öğrenciye açık)', () => {
  ['side-home', 'side-planner', 'side-notebook', 'side-cards', 'side-sourcehub', 'side-acadia', 'side-studylab', 'side-docs', 'side-feed', 'side-acadexsunum', 'side-exams', 'side-formulo', 'side-istatistik', 'side-settings']
    .forEach((id) => assert.equal(S.sidePaketleri(id).length, 0, id));
});
test('erişim: kilit kapalıyken her şey açık; açıkken sahip olunan + set içerdikleri', () => {
  const kapali = { sistem: false, paketler: [] };
  assert.ok(S.acikMi(kapali, ['medica']));
  const tip = { sistem: true, paketler: [{ code: 'tip' }] };
  assert.ok(S.acikMi(tip, S.labPaketleri('anatomi'))); assert.ok(!S.acikMi(tip, S.labPaketleri('medica'))); assert.ok(!S.acikMi(tip, S.sidePaketleri('side-cad')));
  assert.ok(S.acikMi(tip, S.labPaketleri('farmakope')), 'farmakope tıpta da var');
  const full = { sistem: true, paketler: [{ code: 'fullsaglik' }] };
  ['anatomi', 'medica', 'hemsirelik', 'dentis'].forEach((l) => assert.ok(S.acikMi(full, S.labPaketleri(l)), l));
  assert.ok(!S.acikMi(full, S.sidePaketleri('side-sandbox')));
  const med = { sistem: true, paketler: [{ code: 'medica' }] };
  assert.ok(S.acikMi(med, ['medica'])); assert.ok(!S.acikMi(med, S.labPaketleri('anatomi')), 'eklenti yalnız kendini açar');
  assert.ok(S.acikMi(tip, []), 'pakete bağlı olmayan modül hep açık');
});
test('SQL geçiş kuralı: yönetici ve kesimden önceki hesap her şey; deneme yok, yeni kayıt donuk; kilit kapalı başlar', () => {
  assert.match(SQL, /'paket_sistemi', json_build_object\('enabled', false, 'kesim', now\(\), 'deneme_gun', 0\)/);
  assert.match(SQL, /gun integer := coalesce\(\(ayar->>'deneme_gun'\)::integer, 0\)/);
  assert.match(SQL, /jsonb_set\(value::jsonb, '\{enabled\}', 'true'\)::json, updated_at = now\(\)\n where key = 'registration_freeze'/);
  assert.match(SQL, /alter table public\.profiles add column if not exists secili_paketler text\[\]/);
  assert.match(SQL, /if coalesce\(admin, false\) then return json_build_object\('sistem', acik, 'kaynak', 'yonetici'/);
  assert.match(SQL, /if olusma <= kesim then return json_build_object\('sistem', acik, 'kaynak', 'eski'/);
  assert.match(SQL, /if now\(\) < olusma \+ make_interval\(days => gun\) then/);
  assert.match(SQL, /alter table public\.user_packages enable row level security/);
  assert.doesNotMatch(SQL, /create policy [a-z_]+ on public\.user_packages for (insert|update|delete|all)/, 'kullanıcı kendine paket yazamaz');
  assert.match(SQL, /grant execute on function public\.acadex_paketlerim\(\) to authenticated/);
});
test('MedLab kapısı open() başında; kilitliyse lab açılmaz', () => {
  const i = MEDLAB.indexOf('var open = function (k) {'), j = MEDLAB.indexOf('cur = k;', i);
  assert.ok(i > 0 && j > i && MEDLAB.slice(i, j).includes('!window.acadexPaket.labAcik(k)) return false;'));
});
test('panel ve landing modülü yüklüyor; landing bölümü katalogdan çiziyor', () => {
  assert.ok(/<script src="js\/acadex-paket\.js"><\/script>\n  <script src="js\/acadex-paketler\.js"><\/script>/.test(HTML));
  assert.ok(LANDING.includes('<section id="alan-paketleri" class="apk"') && LANDING.includes('<script src="js/acadex-paketler.js"></script>'));
  assert.match(LANDING, /prefers-reduced-motion:reduce\)\{\.apk-cek-ic/);
});
test('Acadia: her pakette kimlik + 3 başlangıç sorusu; bağlam önü önceki öne (MedLab) zincirlenir', () => {
  K.forEach((k) => { assert.ok(k.acadia && /^Acadia · /.test(k.acadia.ad), k.code); assert.equal(k.acadia.sorular.length, 3, k.code); });
  ['tip', 'medica', 'saglik'].forEach((c) => assert.match(K.find((x) => x.code === c).acadia.rol, /tavsiye vermez|önerisi vermez/, c + ' sağlık uyarısı'));
  assert.match(K.find((x) => x.code === 'finans').acadia.rol, /yatırım tavsiyesi vermez/);
  assert.match(JS, /var once = W\.axAcadiaPrefix, f = function \(t\) \{ return acadiaOn\(\) \+ \(typeof once === 'function'/);
});
test('bölüm önerileri yalnız katalogdaki paketleri ve AX_BOLUM bölümlerini kullanır', () => {
  const B = read('js/acadex-bolumler.js');
  Object.keys(P.ONERI).forEach((d) => { assert.ok(B.includes("['" + d + "'"), 'bölüm yok: ' + d); P.ONERI[d].forEach((c) => assert.ok(K.some((k) => k.code === c), c)); });
});
test('ürün kuralı: öğretmen/sınıf/ödev özelliği yok', () => {
  [JS, SQL].forEach((t) => assert.doesNotMatch(t, /öğretmen|ödev|sınıf kodu/i));
});

test('görünürlük: yalnız seçilen paketlerin modülleri; seçim yoksa hepsi; erişim yoksa görünmez', () => {
  const G = S.gorunurSaf, acik = { sistem: false, paketler: [] };
  assert.ok(G(acik, null, S.sidePaketleri('side-cad')), 'seçim yok: hepsi');
  assert.ok(!G(acik, ['tip'], S.sidePaketleri('side-cad')), 'tıp seçen CAD görmez');
  assert.ok(G(acik, ['tip'], S.labPaketleri('anatomi'))); assert.ok(!G(acik, ['tip'], S.labPaketleri('medica')));
  assert.ok(G(acik, ['fullsaglik'], S.labPaketleri('medica')), 'set içerdiklerini gösterir');
  assert.ok(G(acik, ['mimarlik'], []), 'çekirdek hep görünür');
  assert.ok(!G({ sistem: true, paketler: [{ code: 'saglik' }] }, ['tip'], S.labPaketleri('anatomi')), 'erişim yoksa seçilse de görünmez');
  assert.match(JS, /var o = p && ONERI\[p\.department\]; return o \? \[o\[0\]\] : null;/, 'varsayılan: bölümün ilk önerisi');
  assert.match(JS, /gizle\(D\.getElementById\('side-medlab'\), !labVar\)/, 'hiç lab yoksa MedLab menüsü de gizli');
});
test('fiyat yok: panelde, landing\'de ve Paketim kitabında "yakında"', () => {
  const ciz = JS.slice(JS.indexOf('var vitrin = function'), JS.indexOf('/* ---------------- seçim kaydı'));
  assert.doesNotMatch(ciz, /fiyat\(p\.ay\)/, 'pencerelerde fiyat yazılmaz');
  assert.match(ciz, /<b>Yakında<\/b>/);
  assert.doesNotMatch(LANDING, /\b(119|229) TL\b/); assert.match(LANDING, /<p class="pkt-price"><b>Yakında<\/b><\/p>/);
  const PK = read('js/acadex-paket.js'); assert.doesNotMatch(PK, /\b(119|229) TL\b/); assert.match(PK, /data-pkd-bolum/);
});
test('landing: paketler hero\'dan hemen sonra, oklu yatay kaydırıcı; üst menüye yeni bağlantı eklenmedi; pano bölüm paketlerini gösterir', () => {
  const i = LANDING.indexOf('<section id="alan-paketleri"'), n = LANDING.indexOf('<section id="nasil"'), m = LANDING.indexOf('<section data-mfs=""');
  assert.ok(m > 0 && m < i && i < n, 'sıra: hero → kâğıt → paketler → nasıl');
  assert.ok(LANDING.includes('data-apk-geri') && LANDING.includes('data-apk-ileri') && LANDING.includes("e.key === 'ArrowRight'"));
  assert.doesNotMatch(LANDING, /href="#alan-paketleri"/);
  assert.ok(LANDING.includes('<div data-pkt-bolum=""></div>') && LANDING.includes('P.bolumKartlari()'));
});

test('landing: tek kart ortada, oklar iki yanda, alt nokta yok; bölüm uçan kâğıdın önünde', () => {
  const kur = LANDING.slice(LANDING.indexOf('<div class="apk-gez">'), LANDING.indexOf('<div class="apk-alt">'));
  assert.match(kur, /data-apk-geri[\s\S]*data-apk-ray[\s\S]*data-apk-ileri/, 'sol ok → kart → sağ ok');
  assert.doesNotMatch(LANDING, /apk-nok|data-apk-nok/, 'alttaki noktalar kaldırıldı');
  assert.match(LANDING, /\.apk-k\{flex:0 0 100%;scroll-snap-align:center/, 'bir seferde tek kart');
  const z = (re) => +(LANDING.match(re) || [])[1];
  assert.ok(z(/\.apk\{[^}]*z-index:(\d+)/) > z(/\.jr-stage\{[^}]*z-index:(\d+)/), 'paketler kâğıdın önünde');
  assert.ok(z(/\.pkt-dock\{[^}]*z-index:(\d+)/) > z(/\.apk\{[^}]*z-index:(\d+)/), 'ipteki Hayri bölümün arkasında kalmaz');
});
test('sahneler: her paket 864×352 sahne, Acadia ve/veya Hayri kılıkta; oynayan öğe transform özniteliği taşımaz', () => {
  const ctx = { window: {}, document: { getElementById: () => null, readyState: 'complete', addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} } };
  ctx.addEventListener = () => {}; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(JS, ctx);
  const P = ctx.acadexPaket;
  P.KATALOG.forEach((k) => {
    const svg = P.illu(k.code);
    assert.match(svg, /viewBox="0 0 864 352"/, k.code);
    assert.ok(svg.includes('C6 -18 18 -6 50 0') || svg.includes('#F2C7A1'), k.code + ': maskot yok');
    assert.ok(svg.includes('C6 -18 18 -6 50 0'), k.code + ': Acadia yok');
    (svg.match(/<[a-z]+ [^>]*class="[^"]*\bpa-[^>]*>/g) || []).forEach((t) => assert.doesNotMatch(t, /\btransform=/, k.code + ': ' + t.slice(0, 60)));
    assert.doesNotMatch(svg, /stroke-width="[^"]*"[^>]*stroke-width=/, k.code + ': çift öznitelik');
  });
  assert.match(JS, /\.pk-sahne\.pk-dur \*\{animation-play-state:paused/);
  assert.match(JS, /prefers-reduced-motion:reduce\)\{\.pk-sahne \*\{animation:none/);
});

summary();
