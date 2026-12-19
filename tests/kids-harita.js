/* ==========================================================================
   ACADEX — ACADEX KIDS: ÇOCUĞUN HARİTASI, "OYUN ODASI" ÇUBUĞU (tests/kids-harita.js), 15.11.2026

   NEDEN VAR: Haritadaki etkinlikler (Kitaplık, Resim yap, Kelimelerim, Dolabım, Albüm) üst
   çubukta küçük yuvarlak düğmelerdi. Artık altta sabit, büyük resimli bir "oyun odası" çubuğu
   var; Evcil hayvanım / Benim günüm / Uyku vakti "Daha fazlası" penceresinde. Üst çubukta yalnız
   yüz, yıldız, ses ve veli kalır. Adalar sadeleşti: büyük ada, adı ve ilerleme halkası (madalya,
   kelime, paket ayrıntısı adaya dokununca açılan pencerede). Dokununca Acadia düğmenin adını
   söyler; dolaba yeni giysi ya da albüme yeni çıkartma gelince düğmede "yeni" yazar.
   Tarayıcıda (Playwright, masaüstü + telefon) denendi.
   Çalıştırma:  node tests/kids-harita.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const app = read('kids/assets/kids-app.js'), css = read('kids/assets/kids.css');
const fn = (ad) => { const i = app.indexOf('  function ' + ad + '('); assert.ok(i > -1, ad); const j = app.indexOf('\n  function ', i + 10); return app.slice(i, j); };

test('üst çubuk: sağda ayarlar, yıldız, avatar; ses, seviye, sesli komut ve veli Ayarlar penceresinde', () => {
  const u = fn('ustCubuk');
  const i = ['data-ayar', 'ka-sayac', 'data-kim'].map((a) => u.indexOf(a));
  assert.ok(i.every((x) => x > -1) && i[0] < i[1] && i[1] < i[2], 'sıra: ayarlar · yıldız · avatar (köşede)');
  for (const a of ['data-ses', 'data-veli']) assert.ok(!u.includes(a), a + ' artık Ayarlar içinde');
  const ay = fn('ayarlar');
  for (const a of ['data-ses', 'data-seviye', 'data-komutac', 'data-veli', 'SES.seviye(']) assert.ok(ay.includes(a), a);
  assert.match(fn('cubukKur'), /\[data-ayar\][\s\S]{0,120}ayarlar\(\)/);
  assert.match(app, /komutDugmesi\(\{ acik: komutAcik,/, 'sağ alttaki mikrofon yalnız Ayarlar\'dan açılınca');
  assert.match(css, /\.ka-cubuk\{justify-content:flex-end\}/);
  const ses = read('kids/assets/kids-ses.js'), dn = read('kids/assets/kids-dinle.js');
  assert.match(ses, /seviye: seviye/); assert.doesNotMatch(ses, /connect\(c\.destination\)\; o\.start/, 'efektler ana kazançtan geçer');
  assert.match(dn, /o\.acik \|\| o\.acik\(\)/); assert.match(dn, /'kids:komut'/);
  for (const a of ['data-kitap', 'data-sozluk', 'data-sahnekur', 'data-album', 'data-dolap']) assert.ok(!u.includes(a), a + ' artık altta');
});

test('oyun odası: altı büyük düğme (Dolabım Ayarlar\'da), hepsi bağlı, dokununca adı söylenir', () => {
  const m = app.match(/var DOK = \[([\s\S]*?)\n  \];/); assert.ok(m);
  const kler = [...m[1].matchAll(/k: '(\w+)'/g)].map((x) => x[1]);
  assert.deepEqual(kler, ['adalar', 'kitap', 'sahnekur', 'sozluk', 'album', 'daha']);
  assert.match(fn('ayarlar'), /\[data-dolap\][\s\S]{0,120}dolap\(\)/, 'Dolabım Ayarlar penceresinde');
  const ck = fn('cubukKur');
  for (const k of kler) assert.ok(ck.includes("'[data-" + k + "]'"), k + ' bağlı değil');
  assert.match(ck, /if \(d && d\.s\) SES\.soyle\(d\.s, 'tr'\)/);
  const tr = read('kids/ses/katalog.js');
  for (const s of m[1].matchAll(/s: '([^']+)'/g)) assert.ok(tr.includes("'" + s[1] + "'"), s[1] + ' seslendirme kataloğunda yok');
  /* kendi karşılaması olanlar ikinci kez konuşmaz */
  for (const k of ['kitap', 'sahnekur', 'dolap']) assert.doesNotMatch(m[1], new RegExp("k: '" + k + "'[^}]*\\bs: '"), k);
  assert.match(fn('dockHtml'), /<nav class="ka-dock" aria-label="Oyun odası">/);
  assert.match(fn('dockHtml'), /ka-dock-bosluk/, 'harita içeriği çubuğun altında kalmaz');
});

test('köşeler "Daha fazlası" penceresinde; haritada şerit yok', () => {
  assert.ok(!fn('panel').includes('seritHtml'), 'şerit haritadan kalktı');
  assert.match(fn('cubukKur'), /W\.KIDS_PANEL3\.seritHtml\(ilerleme\(\)\), 'ka-dahak'\)/);
  assert.match(fn('cubukKur'), /k\.kapat\(\); dur\(\); var r = W\.KIDS_PANEL3\.ac\(/);
});

test('"yeni" rozeti: ilk girişte sessiz, dolap ve albüm açılınca kalkar', () => {
  assert.match(fn('panel'), /if \(!il\.gorulen\) il\.gorulen = yeniSay\(il\);/, 'eski kazanımlar boş yere "yeni" göstermez');
  assert.match(fn('dolap'), /gordum\(il, 'dolap'\)/);
  assert.match(fn('album'), /gordum\(il, 'album'\)/);
  assert.match(fn('yeniSay'), /tk \? !!\(il\.bitti \|\| \{\}\)\[g\.tema\] : top >= g\.yildiz/, 'dolaptaki açılma kuralıyla aynı');
});

test('sade ada: halka var; madalya, kelime ve paket ayrıntısı kartta yok', () => {
  const p = fn('panel');
  assert.match(p, /halka\(n, OD\.konuMax\(k\.id\), k\.renk\)/);
  assert.ok(!p.includes('ka-ada-usta') && !p.includes('ka-madalyalar'), 'ayrıntı dokununca açılan pencerede');
  assert.match(p, /' yıldız' \+ \(bitti \? ', bitti' : ''\)/, 'ekran okuyucu yıldızı duyar');
  assert.match(fn('adaSec'), /ka-usta-liste/, 'ayrıntılar adanın penceresinde duruyor');
});

test('görünüm: telefonda kaydırılır, hareketi azaltta animasyon yok, yazdırmada gizli', () => {
  assert.match(css, /\.ka-dock\{position:fixed;left:0;right:0;bottom:0;z-index:25/);
  assert.match(css, /@media \(max-width:720px\)\{[\s\S]*?\.ka-dock-ic\{[^}]*overflow-x:auto/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.ka-dock-yeni,\.ka-halka-tam\{animation:none\}/);
  assert.match(css, /@media print\{\.ka-dock\{display:none\}\}/);
  assert.match(css, /\.ka-halka>svg\{/, 'halkanın içindeki yıldız simgesi etkilenmez');
});

test('karşılama: "Bugünün konusu… Hadi oynayalım!" yalnız girişte, haritaya geri dönüşte tekrar edilmez', () => {
  assert.match(app, /var karsilanan = '';/);
  assert.match(app, /var ilkKarsilama = karsilanan !== kAnahtar; karsilanan = kAnahtar;/);
  assert.match(app, /var karsila = function \(\) \{ if \(ilkKarsilama && !uykuAcik && app\.dataset\.gorunum === 'harita'\)/);
  /* davranış: panel() üç kez çağrılır (giriş, gezegenden dönüş, kitaplıktan dönüş) → bir kez konuşur */
  const govde = app.slice(app.indexOf("var kAnahtar ="), app.indexOf("var karsila ="));
  const S = { okul: { kod: 'K1' }, ogr: ['Ada', 'kedi', 'o1'], sinif: { id: 's' } };
  const r = { k: '' };
  const kos = (S2, b) => { const src = govde.replace(/karsilanan/g, 'ref.k'); return new Function('S', 'bid', 'ref', src + ' return ilkKarsilama;')(S2, b, r); };
  assert.equal(kos(S, 'renkler'), true, 'ilk giriş');
  assert.equal(kos(S, 'renkler'), false, 'gezegenden dönüş');
  assert.equal(kos(S, 'renkler'), false, 'kitaplıktan dönüş');
  assert.equal(kos({ ...S, ogr: ['Can', 'ayi', 'o2'] }, 'renkler'), true, 'başka çocuk girince yeniden');
});

test('paket: index.html yeniden üretildi, önbellek sürümü yeni', () => {
  const html = read('kids/index.html');
  assert.ok(html.includes('function dockHtml(il)') && html.includes('.ka-dock-bosluk{'), 'node kids/assets/birlestir.js');
  const surum = /const SURUM = 'acadex-kids-([0-9a-z-]+)'/.exec(read('kids/sw.js'))[1];
  assert.ok(surum >= '2026-11-29a', 'önbellek sürümü 29.11 paketinden eski olamaz: ' + surum);
});

summary();
