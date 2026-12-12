/* ==========================================================================
   ACADEX — ACADINGO IELTS PANELİ (tests/ielts.js), 12.12.2026

   NEDEN VAR: ingilizce/ielts.html (IELTS paketi) içeriği sayfada değil,
   Supabase'de (ielts_icerik, 20261212_ielts_icerik.sql). Kaynak
   supabase/ielts/icerik.js → node tools/ielts-veri.js → 20261212b SQL.
     - Paketsiz hesap içerik satırı göremez (RLS), cevap anahtarını hiç kimse
       sütundan seçemez; anahtar yalnız ielts_anahtar(id) ile, paket denetimli.
     - İçerik özgün: kitaplar yalnız şablon (soru tipi, süre, puanlama).
     - Reading puanı: kelime sınırı, iki seçenekli sorularda harf başına puan,
       band tablosu yaklaşık (resmî çapalar 15→5, 23→6, 30→7, 35→8).
     - Genel band: .25 yarım banda, .75 tam banda yukarı yuvarlanır.
   Tarayıcı ucu (sahte Supabase: yolculuk, tanı, sınav, pratik, sonuç,
   inceleme, Task 1'in 6 adımı; masaüstü + telefon) scratchpad e2e ile denendi.
   Calistirma:  node tests/ielts.js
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

/* IE modüllerini sahte pencerede yükle */
function yukle(sb) {
  const ls = {};
  const doc = { readyState: 'complete', getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: { classList: { contains: () => false } }, addEventListener() {}, body: { classList: { add() {}, remove() {} } } };
  const W = { document: doc, addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, matchMedia: () => ({ matches: false }), console,
    ACX: { esc: (t) => String(t), ls: { al: (k, v) => (k in ls ? JSON.parse(ls[k]) : v), yaz: (k, v) => { ls[k] = JSON.stringify(v); } } } };
  W.window = W; if (sb) W.supabaseClient = sb; W._ls = ls; const ctx = vm.createContext(W);
  for (const f of ['ie-cekirdek', 'ie-grafik', 'ie-yol', 'ie-tani', 'ie-reading', 'ie-task1', 'ie-listening', 'ie-task2', 'ie-speaking-ek', 'ie-speaking-sahne', 'ie-speaking', 'ie-deneme', 'ie-kelime', 'ie-karne']) vm.runInContext(read(`ingilizce/assets/${f}.js`), ctx, { filename: f });
  W.IE._W = W; return W.IE;
}
const IE = yukle();
const V = require(path.join(ROOT, 'tools/ielts-veri.js'));
const SATIR = V.satirlar();
const R1 = SATIR.find((r) => r.id === 'reading-1');

test('içerik geçerli: 40 soru, her sorunun cevabı + açıklaması + metinde birebir kanıtı; Task 1 modelleri ≥150 kelime', () => {
  assert.deepEqual(V.denetle(SATIR), []);
  assert.equal(SATIR.filter((r) => r.bolum === 'task1').length, 8);
  assert.equal(SATIR.filter((r) => r.bolum === 'reading').length, 2);
  assert.equal(SATIR.filter((r) => r.bolum === 'task2').length, 5);
  assert.deepEqual(SATIR.filter((r) => r.bolum === 'task2').map((r) => r.veri.tur).join(), 'gorus,tartisma,avantaj,sorun,ikili');
  assert.equal(SATIR.filter((r) => r.bolum === 'listening').length, 2); assert.equal(SATIR.filter((r) => r.bolum === 'speaking').length, 1);
  assert.equal(SATIR.filter((r) => r.bolum === 'kelime').length, 1);
  const sp = SATIR.find((r) => r.id === 'speaking-1').veri; assert.equal(sp.part1.length, 12); assert.equal(sp.part2.length, 12, 'ek kartlar aynı bankada');
  assert.deepEqual(SATIR.filter((r) => r.bolum === 'task1').map((r) => r.veri.tur).join(), 'cizgi,sutun,pasta,tablo,surec,harita,karma,surec');
  assert.equal(R1.veri.metinler.length, 3);
  const tipler = new Set(); R1.veri.metinler.forEach((m) => m.gruplar.forEach((g) => tipler.add(g.tip)));
  assert.deepEqual([...tipler].sort().join(), 'bosluk,coklu,kutu,mcq,paragraf,tfng,ynng');
});

test('üretilmiş SQL kaynakla eşit (node tools/ielts-veri.js yeniden çalıştırılmış)', () => {
  assert.equal(read('supabase/migrations/20261212b_ielts_icerik_veri.sql'), V.sql(SATIR));
});

test('şema: RLS paket kapısı, anahtar sütunu seçilemez, anahtar RPC paket denetimli, yazma politikası yok', () => {
  const s = read('supabase/migrations/20261212_ielts_icerik.sql');
  assert.match(s, /alter table public\.ielts_icerik enable row level security;/);
  assert.match(s, /using \(aktif and public\.acadex_paket_var\('ielts'\)\);/);
  assert.match(s, /revoke all on public\.ielts_icerik from anon, authenticated;/);
  assert.match(s, /grant select \(id, bolum, baslik, sira, veri, aktif, updated_at\) on public\.ielts_icerik to authenticated;/);
  assert.doesNotMatch(s, /grant select[^;]*anahtar/);
  assert.doesNotMatch(s, /for (insert|update|delete|all)/i, 'istemciden yazma yok');
  assert.match(s, /if not public\.acadex_paket_var\('ielts'\) then raise exception 'IELTS paketi gerekli' using errcode = '42501'/);
  assert.match(s, /\(up\.valid_until is null or up\.valid_until > now\(\)\)/, 'süresi geçen paket açmaz');
  /* istemci anahtarı sütundan istemez, yalnız RPC */
  const c = read('ingilizce/assets/ie-cekirdek.js');
  assert.match(c, /select\('id,bolum,baslik,sira,veri'\)/); assert.match(c, /rpc\('ielts_anahtar', \{ p_id: id \}\)/);
});

test('içerik sayfa dosyalarında yok: metin ve sorular yalnız Supabase\'den', () => {
  const tum = ['ingilizce/ielts.html', ...fs.readdirSync(path.join(ROOT, 'ingilizce/assets')).filter((f) => /^ie-.*\.js$/.test(f)).map((f) => 'ingilizce/assets/' + f)].map(read).join('\n');
  for (const p of ['Restoring coral reefs', 'Lakeview Cottages', 'Seabrook', 'ambitious and hopes', 'Bees on the rooftops', 'The elastic hour', 'Fresnel', 'Annual visitors to three museums', 'Riverside village', 'Hollow Marsh', 'Daniel Hartley', 'luciferin', 'Describe a place you visited']) assert.ok(!tum.includes(p), p);
  assert.ok(!tum.includes(R1.anahtar.aciklama[1]), 'açıklama istemcide yok');
});

test('Reading puanlama: tam doğru 40 → band 9; harf/büyük-küçük; kelime sınırı; tekil/çoğul; boş', () => {
  const cevap = {}; const a = R1.anahtar.cevap;
  Object.keys(a).forEach((n) => { if (Array.isArray(a[n])) cevap[n] = a[n][0]; });
  cevap.c20 = ['C', 'B']; cevap.c22 = ['E', 'B'];
  let s = IE.puanla(R1.veri, R1.anahtar, cevap);
  assert.equal(s.dogru, 40); assert.equal(s.band, 9);
  s = IE.puanla(R1.veri, R1.anahtar, Object.assign({}, cevap, { 11: '  Course ', 10: 'spread quickly', 12: 'meadow', 8: '' }));
  assert.equal(s.soru[11].ok, true, 'büyük harf ve boşluk sayılmaz');
  assert.equal(s.soru[10].ok, false); assert.equal(s.soru[10].neden, 'sinir', 'ONE WORD ONLY aşıldı');
  assert.equal(s.soru[12].ok, false, 'tekil/çoğul sayılır');
  assert.equal(s.soru[8].neden, 'bos');
  assert.equal(s.dogru, 37);
});

test('Reading puanlama: iki seçenekli soruda harf başına puan, sıra önemsiz; tek metin kontrolü', () => {
  const s1 = IE.puanla(R1.veri, R1.anahtar, { c20: ['B', 'D'] });
  assert.equal(s1.soru[20].ok, true); assert.equal(s1.soru[21].ok, false);
  assert.equal(IE.puanla(R1.veri, R1.anahtar, { c20: ['C', 'B'] }).tip.coklu.dogru, 2);
  const s2 = IE.puanla(R1.veri, R1.anahtar, { 14: 'B' }, 2);
  assert.equal(s2.toplam, 13); assert.equal(s2.dogru, 1); assert.ok(!s2.soru[1], 'yalnız 2. metin');
});

test('band: resmî çapalar ve yaklaşık tablo; eşik; genel band yuvarlaması', () => {
  for (const [h, b] of [[15, 5], [23, 6], [30, 7], [35, 8], [40, 9], [0, 0], [22, 5.5], [29, 6.5]]) assert.equal(IE.hamBand(h, IE.OKUMA), b, h);
  assert.equal(IE.esik(7, IE.OKUMA), 30); assert.equal(IE.esik(6.5, IE.OKUMA), 27);
  const g = (a) => IE.genelBand(a).band;
  assert.equal(g([6.5, 6.5, 5.5, 6]), 6, '6.125 → 6');
  assert.equal(g([6.5, 6.5, 5, 7]), 6.5, '6.25 → 6.5');
  assert.equal(g([6.5, 6.5, 5.5, 6.5]), 6.5, '6.25 → 6.5');
  assert.equal(g([7, 7, 6.5, 6.5]), 7, '6.75 → 7');
  assert.equal(g([6.5, 6.5, 6.5, 7]), 6.5, '6.625 → 6.5');
  assert.equal(g([4, 4, 4, 4]), 4);
});

test('Task 1 denetimi: model cevaplar bütün yapı ölçütlerini geçer; görüş ve kopya yakalanır', () => {
  for (const r of SATIR.filter((x) => x.bolum === 'task1')) {
    const metin = r.veri.model.map((p) => p.map((c) => c.c).join(' ')).join('\n\n');
    const d = IE.task1.denetle(metin, r.veri);
    assert.equal(d.filter((x) => !x.ok).map((x) => x.ad).join(), '', r.id);
  }
  const t = SATIR.find((x) => x.id === 'task1-cizgi');
  const kopya = t.veri.soru + '\nOverall, I think the science museum is better.';
  const d = IE.task1.denetle(kopya, t.veri);
  assert.equal(d.find((x) => /kopya/.test(x.ad)).ok, false);
  assert.equal(d.find((x) => /görüş/.test(x.ad)).ok, false);
});

test('Task 1 grafik vurguları geçerli: model cümlelerinin işaret ettiği seri/öğe/adım veride var', () => {
  for (const r of SATIR.filter((x) => x.bolum === 'task1')) {
    const hepsi = r.veri.model.flat().map((c) => c.v).concat(r.veri.ozellikler.map((o) => o.v)).filter(Boolean);
    const dz = (x) => (Array.isArray(x) ? x : [x]);
    for (const v0 of hepsi) {
      const v = v0, g = v0.parca != null ? r.veri.grafik.parcalar[v0.parca] : r.veri.grafik;
      if (v.seri != null) dz(v.seri).forEach((k) => assert.ok(g.seriler[k], r.id + ' seri ' + k));
      if (v.dilim != null) dz(v.dilim).forEach((k) => assert.ok(g.seriler[k], r.id + ' dilim ' + k));
      if (v.adim != null) dz(v.adim).forEach((k) => assert.ok(g.adimlar[k], r.id + ' adım ' + k));
      if (v.oge != null) dz(v.oge).forEach((k) => assert.ok(g.ogeler.some((o) => o.id === k), r.id + ' öğe ' + k));
      if (v.satir != null) dz(v.satir).forEach((k) => assert.ok(g.satirlar[k], r.id + ' satır ' + k));
      if (v.nokta) assert.ok(g.seriler[v.nokta[0]].d[v.nokta[1]] != null);
    }
  }
  assert.equal(IE.grafik.eksen(220).ust, 250);
});

test('Task 1 model sayıları grafikle tutarlı (tablo ve pasta)', () => {
  const tb = SATIR.find((x) => x.id === 'task1-tablo').veri;
  const metin = tb.model.flat().map((c) => c.c).join(' ');
  const veri = new Set(tb.grafik.d.flat().map(String));
  for (const m of metin.match(/\b\d+(?= million)/g)) assert.ok(veri.has(m), 'tabloda olmayan sayı: ' + m);
  const cz = SATIR.find((x) => x.id === 'task1-cizgi').veri, czm = cz.model.flat().map((c) => c.c).join(' '), czv = new Set(cz.grafik.seriler.flatMap((x) => x.d).map((v) => v * 1000));
  for (const m of czm.match(/\d{2,3},000/g)) assert.ok(czv.has(+m.replace(',', '')), 'çizgide olmayan sayı: ' + m);
  const pa = SATIR.find((x) => x.id === 'task1-pasta').veri;
  pa.grafik.x.forEach((_, p) => assert.equal(pa.grafik.seriler.reduce((s, x) => s + x.d[p], 0), 100, 'pasta toplamı 100'));
  const pm = pa.model.flat().map((c) => c.c).join(' ');
  for (const v of ['52%', '41%', '20%', '18%', '12%', '6%', '10%']) assert.ok(pm.includes(v), v);
});

test('sayfa: rotalar, sınav kipi tam ekran, taslak ve ilerleme cihazda (acx.ing.ielts)', () => {
  const h = read('ingilizce/ielts.html');
  for (const r of ['yol', 'tani', 'reading', 'task1']) assert.match(h, new RegExp(`data-ie-git="${r}"`));
  assert.match(h, /<link rel="stylesheet" href="assets\/ielts\.css">/);
  assert.equal((h.match(/class="yakinda"/g) || []).length, 0, 'dört bölüm de açık');
  for (const r of ['listening', 'speaking', 'deneme', 'kelime', 'karne']) assert.match(h, new RegExp(`data-ie-git="${r}"`));
  assert.match(h, /data-ie-git="task1" data-ie-esle="task1 task2"/, 'Writing sekmesi Task 2\'de de seçili');
  const sira = ['assets/ing.js', 'assets/hoca.js', 'assets/sinav.js', 'assets/ie-cekirdek.js', 'assets/ie-reading.js', 'assets/ie-listening.js', 'assets/ie-task2.js', 'assets/ie-speaking.js', 'assets/ie-deneme.js', 'assets/ie-kelime.js', 'assets/ie-karne.js'].map((x) => h.indexOf('src="' + x + '"'));
  assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), 'betik sırası: ' + sira);
  const c = read('ingilizce/assets/ie-cekirdek.js');
  assert.match(c, /D\.addEventListener\('acx:paket', basla, \{ once: true \}\)/, 'paket kapısı açılınca yüklenir');
  assert.match(c, /ls\.al\('ielts', null\)/);
  const r = read('ingilizce/assets/ie-reading.js');
  assert.match(r, /var SURE = 60 \* 60;/);
  assert.match(r, /if \(kalan <= 0\) \{ clearInterval\(tik\); bitir\(true\); \}/, 'süre dolunca kendiliğinden biter');
  assert.match(r, /delete s\.taslak\[o\.r\.id\]/, 'bitince taslak silinir');
  assert.match(read('ingilizce/assets/ielts.css'), /body\.ie-sinav \.ust,body\.ie-sinav \.dip,body\.ie-sinav \.acadia\{display:none!important\}/);
  /* ürün kuralı: öğretmen/sınıf/ödev yok */
  const tum = [h, c, r, read('ingilizce/assets/ie-task1.js')].join('\n');
  assert.doesNotMatch(tum, /öğretmene ilet|ödev|sınıfa gönder/i);
});

const L1 = SATIR.find((r) => r.id === 'listening-1');
test('Listening: 4 bölüm 40 soru, yedi rol, plan harfleri; Listening band tablosu ile puan', () => {
  assert.equal(L1.veri.metinler.length, 4);
  const cevap = {}; const a = L1.anahtar.cevap;
  Object.keys(a).forEach((n) => { if (Array.isArray(a[n])) cevap[n] = a[n][0]; });
  cevap.c26 = ['D', 'B'];
  let s = IE.puanla(L1.veri, L1.anahtar, cevap, null, IE.DINLEME);
  assert.equal(s.dogru, 40); assert.equal(s.band, 9);
  /* tuzaklar: düzeltilen gün, üye fiyatı, eski kat; kabul edilen yazımlar */
  s = IE.puanla(L1.veri, L1.anahtar, Object.assign({}, cevap, { 3: 'Sunday', 6: '120', 8: 'ground', 4: '14th', 10: 'bs47qj', 5: 'six' }), null, IE.DINLEME);
  assert.equal(s.soru[3].ok, false); assert.equal(s.soru[6].ok, false); assert.equal(s.soru[8].ok, false);
  assert.equal(s.soru[4].ok, true); assert.equal(s.soru[10].ok, true); assert.equal(s.soru[5].ok, true);
  assert.equal(s.band, IE.hamBand(37, IE.DINLEME));
  assert.equal(IE.hamBand(30, IE.DINLEME), 7); assert.equal(IE.hamBand(23, IE.DINLEME), 6); assert.equal(IE.hamBand(16, IE.DINLEME), 5);
  assert.ok(s.tip.plan && s.tip.eslestir && s.tip.coklu, 'plan ve eşleştirme tipleri puanlanır');
});

test('Listening oynatıcı: cümle cümle okuma, rol→ses ataması (cins + aksan, roller farklı ses)', () => {
  assert.equal(IE.dinle.cumleler('Hello there. How are you? Fine.').length, 3);
  assert.equal(IE.dinle.cumleler("It's at 7.30 a.m. Then lunch.").length, 2, 'ondalık sayıda bölmez');
  const j = read('ingilizce/assets/ie-listening.js');
  assert.match(j, /var bitti = false, guv = setTimeout/, 'onend gelmezse takılmaz');
  assert.match(j, /try \{ SS\.speak\(u\); \} catch/, 'speak hatası akışı durdurmaz');
  assert.match(j, /d\.kontrolBitis = d\.kontrolBitis \|\| Date\.now\(\) \+ 120e3/, 'sınavda kayıt bitince 2 dk kontrol');
  assert.match(j, /\(sinav \? '' : '<button class="btn" data-il-dur hidden>/, 'durdurma düğmesi yalnız pratikte');
});

test('Task 2 denetimi: beş model yazı bütün ölçütleri geçer; kısaltma, "you", sonuçsuz yazı yakalanır', () => {
  for (const r of SATIR.filter((x) => x.bolum === 'task2')) {
    const metin = r.veri.model.map((p) => p.map((x) => x.c).join(' ')).join('\n\n');
    assert.equal(IE.task2.denetle(metin, r.veri).filter((x) => !x.ok).map((x) => x.ad).join(), '', r.id);
  }
  const v = SATIR.find((x) => x.id === 'task2-gorus').veri;
  const kotu = "You can work from home and it's great.\nI don't know.";
  const d = IE.task2.denetle(kotu, v);
  for (const ad of ['En az 250 kelime', 'Resmî dil (kısaltma, "you" yok)', 'Sonuç paragrafı', 'Örnek var']) assert.equal(d.find((x) => x.ad === ad).ok, false, ad);
});

test('Speaking: tam sınav planı Part 1 → 2 → 3; kart seçimi; yerel puan yedeği', () => {
  const S = SATIR.find((r) => r.id === 'speaking-1').veri;
  const P = IE.speaking.planKur(S, 'tam', 'yer');
  assert.deepEqual(P.map((x) => x.part).join(''), '111112' + '3333');
  assert.equal(P.find((x) => x.part === 2).kart.id, 'yer'); assert.equal(P.find((x) => x.part === 2).hazirlik, 60); assert.equal(P.find((x) => x.part === 2).sure, 120);
  assert.equal(IE.speaking.planKur(S, 'part3', 'kisi').length, 4);
  const p = IE.speaking.puanla([{ adim: { soru: 'Where is your hometown?', sure: 30, enaz: 10 }, metin: 'I come from a small town near the sea, which is quiet because few people live there.', sn: 12, guven: 0 }]);
  ['akici', 'kelime', 'dogru', 'telaffuz'].forEach((k) => assert.ok(p.band[k] >= 1 && p.band[k] <= 9, k));
  assert.ok(p.genel >= 1 && p.genel <= 9);
  assert.equal(IE.speaking.puanla([]).genel, 0);
  const j = read('ingilizce/assets/ie-speaking.js');
  assert.match(j, /var o = S && W\.HOCA \? S\.olc\(/, 'SINAV + HOCA varsa ortak ölçüm');
  assert.match(j, /if \(yazili\) sn = Math\.max\(sn, IE\.kelimeSay\(metin\) \/ 2\.2\)/, 'yazılı cevapta hız uydurma değil, varsayılan');
});

const R2 = SATIR.find((r) => r.id === 'reading-2');
test('Reading 2: yeni tipler (başlık, özellik, cümle sonu, kısa cevap) puanlanır; kısa cevapta kelime sınırı', () => {
  const tip = new Set(); R2.veri.metinler.forEach((m) => m.gruplar.forEach((g) => tip.add(g.tip)));
  for (const t of ['kisa', 'baslik', 'ozellik', 'sonek']) assert.ok(tip.has(t), t);
  const cevap = {}; Object.keys(R2.anahtar.cevap).forEach((n) => { cevap[n] = R2.anahtar.cevap[n][0]; });
  let s = IE.puanla(R2.veri, R2.anahtar, cevap); assert.equal(s.dogru, 40);
  s = IE.puanla(R2.veri, R2.anahtar, Object.assign({}, cevap, { 14: 'I', 4: 'the light rail system', 3: 'low floor' }));
  assert.equal(s.soru[14].ok, true, 'başlıkta büyük/küçük harf fark etmez'); assert.equal(s.soru[4].neden, 'sinir'); assert.equal(s.soru[3].ok, true);
  for (const t of ['kisa', 'baslik', 'sonek', 'ozellik']) assert.ok(IE.reading.TIP_AD[t], 'tip adı ' + t);
});

test('çoklu deneme: adres #<bölüm>/<kip>/<id>; önerilen deneme yarım kalan > çözülmemiş > ilk', () => {
  const r = read('ingilizce/assets/ie-reading.js');
  assert.match(r, /if \(alt === 'sinav' \|\| alt === 'pratik'\) return sinav\(kok, bul\(p\[1\]\) \|\| oneriDeneme\(b, liste\), alt\);/);
  assert.match(r, /IE\.git\(c\.bolum \+ '\/sonuc\/' \+ o\.r\.id\)/);
  assert.match(r, /if \(IE\.deneme && IE\.deneme\.bolumBitti\(c\.bolum, o\.r\.id, sn\)\) return;/, 'tam deneme kancası sonuçtan önce');
});

test('karma grafik ve doğrusal süreç: vurgular parçalara gider; model sayıları veriyle tutarlı', () => {
  const k = SATIR.find((x) => x.id === 'task1-karma').veri;
  k.model.flat().map((c) => c.v).filter(Boolean).forEach((v) => assert.ok(k.grafik.parcalar[v.parca], 'parça ' + v.parca));
  const m = k.model.flat().map((c) => c.c).join(' ');
  for (const v of ['60,000', '10,000', '20,000', '25,000', '55,000', '28,000', '30,000', '14,000', '£70', '£72', '£85', '£96']) assert.ok(m.includes(v), v);
  assert.equal(SATIR.find((x) => x.id === 'task1-surec2').veri.grafik.dongu, false);
});

test('ilerleme SQL: yalnız RPC ile kendi satırı, 1 MB sınırı, paket denetimi', () => {
  const q = read('supabase/migrations/20261213_ielts_ilerleme.sql');
  assert.match(q, /using \(user_id = auth\.uid\(\)\)/); assert.match(q, /revoke all on public\.ielts_ilerleme from anon, authenticated;\ngrant select on public\.ielts_ilerleme to authenticated;/);
  assert.match(q, /if not public\.acadex_paket_var\('ielts'\) then raise exception 'IELTS paketi gerekli'/);
  assert.match(q, /octet_length\(p_veri::text\) > 1000000/);
  assert.match(q, /on conflict \(user_id\) do update/);
});

test('eşitleme: hesaptaki daha yeniyse cihaza alınır; cihazdaki daha yeniyse hesaba yazılır', async () => {
  let uzak = null, yazilan = null;
  const sb = { rpc: async (ad, a) => (ad === 'ielts_ilerleme_al' ? { data: uzak } : ad === 'ielts_ilerleme_yaz' ? ((yazilan = a.p_veri), { data: 'ok' }) : { error: { message: 'x' } }) };
  const I = yukle(sb);
  uzak = { veri: { v: 1, guncel: 9e12, reading: { x: 1 } } };
  I._W._ls['acx.ing.ielts'] = undefined;
  assert.equal(await I.senk.indir(), true); assert.equal(I.durum().reading.x, 1, 'hesaptaki alındı');
  const s = I.durum(); s.reading.y = 2; I._W.ACX.ls.yaz('ielts', Object.assign(s, { guncel: 9.5e12 }));
  uzak = { veri: { v: 1, guncel: 9e12 } };
  assert.equal(await I.senk.indir(), false); await new Promise((r) => setTimeout(r, 0));
  assert.ok(yazilan && yazilan.reading.y === 2, 'cihazdaki hesaba yazıldı');
  const once = Date.now(); I.durumYaz(I.durum()); assert.ok(I.durum().guncel >= once, 'her yazımda güncel zamanı');
});

test('tam deneme: L → R → W → S akışı, Writing ağırlığı (Task 2 iki kat), karne genel bandı', async () => {
  const I = yukle();
  const s = I.durum(); s.deneme = { aktif: true, bas: 1, adim: 'L', L: { id: 'listening-1' }, R: { id: 'reading-1' }, W: { t1: 'task1-cizgi', t2: 'task2-gorus' }, S: null }; I.durumYaz(s);
  let git = null; I.git = (h) => { git = h; };
  assert.equal(I.deneme.bolumBitti('reading', 'reading-1', { band: 7, dogru: 30 }), false, 'sıra Listening\'te');
  assert.equal(I.deneme.bolumBitti('listening', 'listening-2', { band: 7, dogru: 30 }), false, 'başka içerik sayılmaz');
  assert.equal(I.deneme.bolumBitti('listening', 'listening-1', { band: 6.5, dogru: 27 }), true); assert.equal(git, 'deneme');
  assert.equal(I.deneme.bolumBitti('reading', 'reading-1', { band: 7, dogru: 30 }), true);
  const s2 = I.durum(); assert.equal(s2.deneme.adim, 'W'); s2.deneme.W.band = 6; s2.deneme.adim = 'S'; I.durumYaz(s2);
  assert.equal(I.deneme.speakingBitti(6.5, 'part1'), false, 'yalnız tam kip');
  assert.equal(I.deneme.speakingBitti(6.5, 'tam'), true);
  const s3 = I.durum(); assert.equal(s3.deneme.adim, 'bitti'); assert.equal(s3.deneme.genel, 6.5, '(6.5+7+6+6.5)/4 = 6.5');
  assert.equal(s3.denemeler.length, 1);
  assert.equal(I.deneme.yerelBand([{ ok: true }, { ok: true }, { ok: false }, { ok: true }], 300, 250), 6);
  assert.ok(I.deneme.yerelBand([{ ok: true }, { ok: true }], 50, 250) < 5, 'kısa yazı cezalı');
  const j = read('ingilizce/assets/ie-deneme.js');
  assert.match(j, /band: Math\.round\(\(a\.band \+ 2 \* b\.band\) \/ 3 \* 2\) \/ 2/, 'Task 2 iki kat ağırlık');
  assert.match(j, /s2\.deneme\.adim === 'W'/, 'geç kayıt Writing bandını ezmez');
});

test('kelime: aralıklı tekrar kutuları, tekrar listesi, örnekte kelime işaretleme', () => {
  const I = yukle();
  const v = SATIR.find((r) => r.id === 'kelime-1').veri;
  assert.equal(v.desteler.length, 12); v.desteler.forEach((d) => assert.equal(d.k.length, 10, d.id));
  const t0 = 1e12;
  let h = I.kelime.notla('habitat', 2, t0); assert.equal(h.k, 1); assert.equal(h.t, t0 + 864e5);
  h = I.kelime.notla('habitat', 2, t0); assert.equal(h.k, 2); assert.equal(h.t, t0 + 2 * 864e5);
  h = I.kelime.notla('habitat', 1, t0); assert.equal(h.k, 2, 'zor: kutu aynı');
  h = I.kelime.notla('habitat', 0, t0); assert.equal(h.k, 1); assert.equal(h.t, t0 + 600e3, 'bilmiyorum: 10 dk sonra');
  assert.match(I.kelime.vurgu('Many birds migrate south for the winter.', 'migrate'), /<mark>migrate<\/mark>/);
  assert.match(I.kelime.vurgu('Some animals live longer in captivity.', 'captivity'), /<mark>captivity<\/mark>/);
  assert.match(I.kelime.vurgu('Many students volunteer at local charities.', 'volunteer'), /<mark>volunteer<\/mark>/);
  const L = I.kelime.desteler(v), tl = I.kelime.tekrarListe(L);
  assert.ok(tl.length <= 10 + 1 && tl.every((w) => w.length === 5), 'en çok 10 yeni + vadeliler');
  assert.equal(L[L.length - 1].id, 'deyim'); assert.equal(L[L.length - 1].k.length, 12);
});

test('karne planı: bandı olmayan bölüm önce, en zayıf bölüm ve soru tipi, kelime tekrarı', () => {
  const I = yukle();
  const s = I.durum(); s.reading = { 'reading-1': { gecmis: [{ t: 1, band: 5.5, dogru: 21, tip: { tfng: [2, 7], bosluk: [6, 6] } }] } }; I.durumYaz(s);
  const G = I.karne.gecmis(I.durum()), T = I.karne.tipler(G), P = I.karne.plan(I.durum(), G, T);
  assert.equal(G.reading.length, 1); assert.equal(T[0].tip, 'tfng', 'en zayıf tip başta');
  assert.ok(P.some((x) => /Listening için henüz bandın yok/.test(x.metin)));
  assert.ok(P.some((x) => /True \/ False \/ Not Given/.test(x.metin)));
  assert.ok(P.length <= 6);
});

/* ---------------- 14.12.2026: içerik üretimi + Kokoro doğal ses ---------------- */
test('üretim SQL: taslak yalnız yöneticiye, yayın yalnız hazır taslak, ses deposu özel ve paketli', () => {
  const q = read('supabase/migrations/20261214_ielts_uretim.sql');
  assert.match(q, /alter table public\.ielts_taslak enable row level security/);
  assert.match(q, /revoke all on public\.ielts_taslak from anon, authenticated/);
  assert.doesNotMatch(q, /create policy[^;]*ielts_taslak/i, 'taslağa doğrudan okuma politikası yok');
  for (const f of ['ielts_taslak_liste', 'ielts_taslak_sil', 'ielts_taslak_yayinla', 'ielts_icerik_yonet', 'ielts_icerik_aktif']) {
    const g = q.slice(q.indexOf('function public.' + f + '('), q.indexOf('end $$', q.indexOf('function public.' + f + '(')));
    assert.match(g, /if not public\.ielts_yonetici\(\) then raise exception/, f + ' yönetici denetimi');
  }
  assert.match(q, /if t\.durum <> 'hazir' then raise exception/);
  assert.match(q, /values \('ielts-ses', 'ielts-ses', false\)/, 'depo özel');
  assert.match(q, /bucket_id = 'ielts-ses' and public\.acadex_paket_var\('ielts'\)/);
  assert.match(q, /yeni := t\.bolum \|\| '-yz-'/);
});

/* ielts-uret modülü: TS → JS, import ve serve atılır; Deno ve fetch sahte. Bütün üst düzey adlar döner. */
function uretModul(fetchSahte, env = {}) {
  const ts = require('typescript');
  let js = ts.transpileModule(read('supabase/functions/ielts-uret/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  js = js.replace(/^import .*$/gm, '').replace(/\bserve\(async \(req\)/, '(() => 0)(async (req)');
  const adlar = [...new Set([...js.matchAll(/^(?:async )?function (\w+)|^(?:const|let) (\w+)/gm)].map((m) => m[1] || m[2]))];
  const Deno = { env: { get: (k) => (k in env ? env[k] : k === 'GROQ_API_KEY' ? 'g' : undefined) } };
  return new Function('Deno', 'fetch', js + '\nreturn {' + adlar.join(',') + ', setT0: (x) => { T0 = x } };')(Deno, fetchSahte);
}
/* Groq biçiminde sahte yanıt dizisi; her çağrı sıradakini alır */
function groqSahte(yanitlar, kayit = []) {
  let i = 0;
  return async (url, o) => {
    const govde = JSON.parse(o.body); kayit.push({ url, govde });
    const y = yanitlar[Math.min(i++, yanitlar.length - 1)];
    if (typeof y === 'number') return { ok: false, status: y, json: async () => ({}) };
    if (/generativelanguage/.test(url)) return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(y) }] } }] }) };
    return { ok: true, status: 200, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(y) } }] }) };
  };
}

test('ielts-uret: yalnız yönetici; model çıktısı numaralanır, kanıt metinde aranır', () => {
  const src = read('supabase/functions/ielts-uret/index.ts');
  assert.match(src, /if \(!pr\?\.is_admin\) return json\(\{ error: 'yetki yok' \}, 403\)/);
  assert.match(src, /durum: 'uretiliyor'/); assert.doesNotMatch(src, /from\('ielts_icerik'\)\.(insert|upsert|update)/, 'yayına doğrudan yazmaz');
  assert.match(src, /Never copy or closely paraphrase published IELTS books/);
  const F = uretModul(async () => { throw new Error('ağ yok'); });
  const metin = 'The first trams ran in 1881. Engineers later added overhead wires to supply electric power.';
  const p = {
    gruplar: [{ tip: 'tfng', ilk: 1, son: 1, maddeler: [{ no: 1, m: 'Trams first ran in 1881.' }] }, { tip: 'bosluk', ilk: 2, son: 2, sinir: 1, satirlar: ['Overhead {2} supplied power.'] }],
    cevap: { 1: ['TRUE'], 2: ['wires'] }, kanit: { 1: 'first  trams ran in 1881', 2: 'overhead wires' }, aciklama: { 1: 'a', 2: 'b' }
  };
  F.numarala(p, 14);
  assert.equal([p.gruplar[0].ilk, p.gruplar[1].son].join(), '14,15'); assert.match(p.gruplar[1].satirlar[0], /\{15\}/);
  assert.equal(Object.keys(p.cevap).join(), '14,15');
  let h = F.parcaDenetle(p, metin, 14, 15, ['tfng', 'bosluk'], 'Passage 2');
  assert.equal(h.length, 0, h.join()); assert.equal(p.kanit[14].s, 'first trams ran in 1881', 'metindeki asıl hâli');
  const q = JSON.parse(JSON.stringify({ ...p, kanit: { 14: 'horses pulled carts along cobbled lanes', 15: 'overhead wires' }, cevap: { 14: ['MAYBE'], 15: ['electric wires'] } }));
  q.gruplar[0].maddeler[0].m = 'Horses pulled carts along cobbled lanes.';
  h = F.parcaDenetle(q, metin, 14, 15, ['tfng', 'bosluk'], 'Passage 2');
  assert.ok(h.some((x) => /14 kanıtı metinde birebir yok/.test(x)), h.join());
  assert.ok(h.some((x) => /14 TRUE\/FALSE/.test(x)));
  assert.ok(h.some((x) => /15 kelime sınırını aşıyor/.test(x)));
  assert.ok(F.parcaDenetle(p, metin, 14, 16, ['tfng', 'bosluk'], 'Passage 2').some((x) => /2 soru yazıldı, tam 3 olmalı/.test(x)), 'eksik soru');
  assert.ok(F.parcaDenetle(p, metin, 14, 15, ['mcq'], 'Passage 2').some((x) => /izin verilmeyen/.test(x)));
  /* kanıt yedekleri: yakın alıntı ve boşluk cevabını içeren cümle (metindeki asıl hâliyle) */
  assert.equal(F.kanitBul(metin, 'Engineers then added overhead wires to supply power', [], ''), 'Engineers later added overhead wires to supply electric power.');
  assert.equal(F.kanitBul(metin, 'yok yok', ['wires'], ''), 'Engineers later added overhead wires to supply electric power.');
  assert.ok(F.cevapMetinde('My surname is Hendry, that is H-E-N-D-R-Y.', 'Hendry') && F.cevapMetinde('Your name, please? H-E-N-D-R-Y.', 'hendry'), 'harf harf kodlanmış ad');
  assert.ok(F.cevapMetinde('It costs six pounds.', '6') && F.cevapMetinde('about 40 people', 'forty') && !F.cevapMetinde('It costs six pounds.', '7'));
});

test('Kokoro üretici: rol sesi (açık seçim, cins, aksan), satır anahtarı oynatıcıyla aynı, özet metne bağlı', () => {
  const S = require(path.join(ROOT, 'tools/ielts-ses.js'));
  const a = S.sesAta({ anlatici: { cins: 'e', aksan: 'en-GB' }, kadin: { cins: 'k', aksan: 'en-AU' }, b: { cins: 'k', aksan: 'en-GB' }, c: { cins: 'k', aksan: 'en-US', kokoro: 'af_bella' } });
  assert.equal(a.c.ses, 'af_bella'); assert.match(a.kadin.ses, /^bf_/, 'Avustralya → İngiliz');
  assert.notEqual(a.kadin.ses, a.b.ses, 'roller farklı ses'); assert.match(a.anlatici.ses, /^bm_/);
  const L = SATIR.find((r) => r.id === 'listening-2'), is = S.isler(L);
  const sen = [];
  L.veri.metinler.forEach((m) => m.senaryo.forEach((z, i) => { if (!z.bekle && z.k) sen.push(m.no + '-' + i); }));
  assert.deepEqual(is.map((x) => x.anahtar), sen);
  const fiyat = is.find((x) => /hundred and forty/i.test(x.metin)); assert.ok(fiyat, '£140 konuşma biçimiyle (s) okunur');
  const L2 = JSON.parse(JSON.stringify(L)); L2.veri.metinler[0].senaryo[0].t += ' Extra.';
  const b = S.isler(L2);
  assert.notEqual(b[0].dosya, is[0].dosya); assert.equal(b[1].dosya, is[1].dosya, 'yalnız değişen satır yeniden');
  const src = read('tools/ielts-ses.js');
  assert.match(src, /SUPABASE_SERVICE_ROLE_KEY/); assert.doesNotMatch(src, /eyJ[A-Za-z0-9_-]{20,}/, 'anahtar yazılı değil');
  assert.match(read('.gitignore'), /^supabase\/ielts\/ses\/$/m);
});

test('Listening doğal ses: depodaki liste imzalı adreslere çevrilir; yoksa tarayıcı sesi', async () => {
  const yollar = [];
  const sb = { storage: { from: (d) => ({
    download: async (y) => (y === 'listening-1/liste.json' ? { data: { text: async () => JSON.stringify({ dosya: { '1-0': '1-0-aa.mp3', '1-2': '1-2-bb.mp3' } }) } } : { error: { message: 'yok' } }),
    createSignedUrls: async (l) => { yollar.push(d, ...l); return { data: l.map((x) => ({ signedUrl: 'https://x/' + x })) }; }
  }) } };
  const I = yukle(sb);
  const m = await I.sesDosya('listening-1');
  assert.deepEqual(Object.keys(m), ['1-0', '1-2']); assert.equal(m['1-2'], 'https://x/listening-1/1-2-bb.mp3');
  assert.equal(yollar[0], 'ielts-ses');
  assert.equal(await I.sesDosya('listening-2'), null);
  const src = read('ingilizce/assets/ie-listening.js');
  assert.match(src, /var url = dosya && dosya\[x\.m \+ '-' \+ x\.i\]/, 'anahtar kur()daki L ile aynı');
  assert.match(src, /a\.onerror = function \(\) \{[^}]*tts\(\)/, 'bozuk dosyada tarayıcı sesi');
  assert.match(src, /if \(cal\) cal\.playbackRate = hiz/);
});

test('yönetim IELTS içerik: eksik/hatalı parça, birleşik Speaking bankası', () => {
  const W = { AXADM: { VIEWS: {}, X: (t) => String(t), $: () => null, sb: {}, toast() {}, errMsg: (e) => String(e && e.message || e), confirmBox: () => true } };
  W.window = W; vm.runInContext(read('js/admin-ielts.js'), vm.createContext(W));
  const T = W.AXIELTS_ADMIN_TEST;
  assert.ok(W.AXADM.VIEWS.ielts);
  assert.equal(T.eksikParcalar({ bolum: 'reading', veri: { metinler: [{ no: 1 }, { no: 3 }] }, hatalar: ['Passage 3: 30 kanıtı metinde birebir yok'] }).join(), '2,3');
  assert.equal(T.eksikParcalar({ bolum: 'task2', veri: {}, hatalar: [] }).length, 0);
  assert.match(T.hataAd(new Error('function ielts_taslak_liste() does not exist')), /20261214_ielts_uretim\.sql/);
  /* denetimden geçmemiş taslağın önizlemesi her cevap biçiminde çizilir (dizi, metin, nesne, boş) */
  const on = T.onizle({ bolum: 'listening', veri: { roller: {}, metinler: [{ no: 1, baslik: 'P', senaryo: [{ k: 'kadin', t: 'Hi' }], gruplar: [{ tip: 'mcq', ilk: 1, son: 3, maddeler: [{ no: 1, soru: 'a' }] }, { tip: 'coklu', nolar: [4, 5] }, { tip: 'bosluk' }] }] }, anahtar: { cevap: { 1: 'B', 2: ['x'], 3: { metin: 'y' }, 4: { set: ['A', 'C'] } }, aciklama: { 1: { s: 'k' } } } });
  assert.match(on, /→ <b>B<\/b>/); assert.match(on, /→ <b>A, C<\/b>/); assert.match(on, /<b>bosluk<\/b> \?/);
  const app = read('js/admin-app.js'), html = read('admin.html');
  assert.match(app, /\{ k: 'ielts', t: 'IELTS içerik' \}/); assert.match(app, /ielts: '<path/);
  assert.ok(html.indexOf('js/admin-ielts.js') > html.indexOf('js/admin-paket.js'));
  const I = yukle();
  I.icerik = [{ id: 'speaking-1', bolum: 'speaking', sira: 1, veri: { part1: [{ konu: 'A', sorular: [] }], part2: [{ id: 'k1' }], ipucu: {}, kalip: [1] } },
    { id: 'speaking-yz-1', bolum: 'speaking', sira: 2, veri: { part1: [{ konu: 'B', sorular: [] }], part2: [{ id: 'k2' }, { id: 'k1' }] } }];
  assert.match(read('ingilizce/assets/ie-speaking.js'), /v\.part2\.push\(c\)/);
});

test('ielts-uret: Listening Part 3 desenle (çoklu seçim + eşleştirme), roller, bekleme, 21–30; kaynak; pasta toplamı', async () => {
  const sec = (l) => l.map((x, i) => [String.fromCharCode(65 + i), x]);
  const CEVAP = {
    baslik: 'Planning a survey',
    satirlar: [
      { k: 'ogr1', t: 'So, Ben, have we decided on the topic for the survey?' }, { k: 'ogr2', t: 'I think commuting habits would work well.' },
      { k: 'ogr1', t: 'The tutor said we need at least sixty responses.' }, { k: 'ogr2', t: 'Then we should ask both cyclists and drivers.' },
      { k: 'ogr1', t: 'And the report must include a map of the routes.' }, { k: 'ogr2', t: 'Agreed. Let us start on Monday.' },
      { k: 'anlatici', t: 'bu satır atılır' }
    ],
    gruplar: [
      { tip: 'coklu', nolar: [1, 2], sayi: 2, soru: 'Which TWO groups?', secenekler: sec(['walkers', 'cyclists', 'pilots', 'drivers', 'sailors']) },
      { tip: 'coklu', nolar: [3, 4], sayi: 2, soru: 'Which TWO tasks?', secenekler: sec(['a map', 'a poster', 'a video', 'a speech', 'a report']) },
      { tip: 'eslestir', ilk: 5, son: 10, secenekler: sec(['Monday', 'sixty', 'tutor', 'survey', 'routes', 'commuting', 'map', 'report']), maddeler: [5, 6, 7, 8, 9, 10].map((no) => ({ no, m: 'item ' + no })) }
    ],
    cevap: { 1: { set: ['B', 'D'] }, 2: { set: ['B', 'D'] }, 3: { set: ['A', 'E'] }, 4: { set: ['A', 'E'] }, 5: ['A'], 6: ['B'], 7: ['C'], 8: ['D'], 9: ['E'], 10: ['F'] },
    kanit: { 1: 'both cyclists and drivers', 2: 'both cyclists and drivers', 3: 'include a map', 4: 'the report must', 5: 'start on Monday', 6: 'at least sixty responses', 7: 'The tutor said', 8: 'topic for the survey', 9: 'map of the routes', 10: 'commuting habits' },
    aciklama: { 1: 'a', 2: 'a', 3: 'a', 4: 'a', 5: 'a', 6: 'a', 7: 'a', 8: 'a', 9: 'a', 10: 'a' }
  };
  const kayit = [], F = uretModul(groqSahte([CEVAP], kayit));
  const mr = Math.random; Math.random = () => 0;
  try {
    F.setT0(Date.now());
    const r = await F.listeningParca(3, '', []);
    assert.equal(r.hatalar.filter((x) => !/senaryo kısa/.test(x)).length, 0, r.hatalar.join(' | '));
    const ist = kayit[0].govde.messages[1].content;
    assert.match(ist, /Group 1: "coklu"/); assert.match(ist, /Script: 700-900 words/, 'uzunluk stil profilinden');
    assert.equal(kayit[0].govde.model, 'openai/gpt-oss-120b'); assert.equal(kayit[0].govde.reasoning_effort, 'low');
    assert.ok(kayit[0].govde.max_completion_tokens + Math.ceil((kayit[0].govde.messages[0].content + ist).length / 3.2) <= 8000, 'Groq dakikalık jeton sınırına sığar');
    assert.equal(r.metin.gruplar[0].nolar.join(), '21,22'); assert.equal(r.metin.gruplar[2].ilk, 25);
    assert.equal(r.cevap[21].set.join(), 'B,D'); assert.equal(r.cevap[22].nolar.join(), '21,22', 'oynatıcı biçimi { set, nolar }');
    assert.equal(r.kanit[25].m, 3);
    assert.ok(r.metin.senaryo[1].bekle > 0 && r.metin.senaryo[0].k === 'anlatici', 'anlatıcı girişi ve okuma süresi');
    assert.equal(r.metin.senaryo.filter((z) => z.t === 'bu satır atılır').length, 0, 'modelin anlatıcı satırı atılır');
    assert.equal(r.metin.senaryo[r.metin.senaryo.length - 1].bekle, 15);
    assert.ok(F.ROLLER.ogr1.kokoro && F.ROLLER.hoca.kokoro, 'üretilen içerik Kokoro sesini taşır');
    const kay = { url: 'https://science.nasa.gov/x', baslik: 'X', metin: 'Researchers said the tutor said we need at least sixty responses for any survey.' };
    const K = uretModul(groqSahte([CEVAP, CEVAP], kayit)); K.setT0(Date.now());
    const k = await K.listeningParca(3, '', [], kay);
    assert.match(kayit[kayit.length - 1].govde.messages[1].content, /SOURCE NOTES/); assert.equal(k.metin.kaynak.url, kay.url);
    assert.ok(k.hatalar.some((x) => /kaynaktan 8\+ kelime birebir/.test(x)));
  } finally { Math.random = mr; }
  const T = uretModul(groqSahte([{ soru: 'The pie charts show energy sources.', grafik: { baslik: 'Energy', birim: '%', x: ['2000', '2020'], seriler: [{ ad: 'Coal', d: [50, 30] }, { ad: 'Wind', d: [40, 60] }] },
    ozellikler: [{ tr: 'a', v: { dilim: 0 } }, { tr: 'b', v: { dilim: 9 } }, { tr: 'c', v: null }], overview: [{ m: 'x', dogru: true }, { m: 'y', dogru: false }],
    model: [[{ c: 'w '.repeat(40) }], [{ c: 'w '.repeat(40) }], [{ c: 'w '.repeat(40) }], [{ c: 'w '.repeat(40) }]] }]));
  T.setT0(Date.now() - 100000);   /* onarıma süre kalmadı: ilk sonuç döner */
  const t = await T.task1('pasta', '');
  assert.ok(t.hatalar.some((x) => /pasta toplamı 100 değil \(90\)/.test(x)));
  assert.equal(t.veri.ozellikler[1].v, null, 'olmayan dilime vurgu boşaltılır');
  assert.match(t.veri.soru, /Summarise the information/);
});

test('stil profili: sunucudaki STIL dosyayla birebir; her desen bölümün soru sayısını verir; kitap metni yok', () => {
  const prof = JSON.parse(read('supabase/ielts/stil-profili.json'));
  const F = require('./_ts-extract.js').loadFromSource('supabase/functions/ielts-uret/index.ts', ['STIL', 'TEMEL', 'desenKur']);
  assert.equal(JSON.stringify(F.STIL), JSON.stringify(prof));
  const say = { reading: { 1: 13, 2: 13, 3: 14 }, listening: { 1: 10, 2: 10, 3: 10, 4: 10 } };
  for (const b of ['reading', 'listening']) for (const n of Object.keys(say[b])) for (const d of prof[b].desen[n]) {
    const k = F.desenKur(d, b, +n); assert.equal(k.adet, say[b][n], b + ' ' + n + ' ' + JSON.stringify(d));
    assert.ok(k.tipler.every((t) => ['tfng', 'ynng', 'bosluk', 'kutu', 'paragraf', 'baslik', 'ozellik', 'sonek', 'mcq', 'coklu', 'eslestir'].includes(t)));
    if (d.some(([t]) => t === 'paragraf' || t === 'baslik')) assert.ok(k.harfli);
  }
  assert.match(F.desenKur([['not', 10]], 'listening', 1).tarif, /ONE WORD AND\/OR A NUMBER/);
  assert.match(F.desenKur([['not', 10]], 'listening', 4).tarif, /ONE WORD ONLY/);
  const yazi = JSON.stringify(prof);
  assert.ok(yazi.length < 6000, 'yalnız ölçüm ve kural'); assert.match(prof.kaynak, /Metin, soru, cevap alınmadı/);
  for (const w of [400, 900]) assert.ok(prof.reading.uzunluk[1][0] <= w || prof.reading.uzunluk[1][1] >= w);
});

test('kaynak: yalnız https kamu malı ABD siteleri; HTML temizlenir; 8 kelimelik kopya ve aynen alınmış ifade yakalanır', () => {
  const F = uretModul(async () => { throw new Error('ağ yok'); });
  assert.ok(F.kaynakIzin('https://science.nasa.gov/earth/facts/'));
  assert.ok(F.kaynakIzin('https://www.nps.gov/yell/learn/nature/geysers.htm'));
  for (const u of ['http://nasa.gov/x', 'https://evilnasa.gov/x', 'https://nasa.gov.evil.com/x', 'https://u:p@nasa.gov/x', 'https://nasa.gov:8443/x', 'https://en.wikipedia.org/wiki/X', 'javascript:alert(1)']) assert.equal(F.kaynakIzin(u), null, u);
  const h = F.htmlMetin('<title>Geysers &amp; Hot Springs</title><nav><p>Menu item one two three four five six</p></nav><script>var a="<p>gizli bir metin burada olmamalı hiç</p>"</script><p>Old Faithful erupts about every ninety minutes on most days.</p><p>kısa</p>');
  assert.equal(h.baslik, 'Geysers & Hot Springs'); assert.equal(h.metin, 'Old Faithful erupts about every ninety minutes on most days.');
  assert.equal(F.kopyaKontrol('Old Faithful erupts about every ninety minutes on most days.', 'Visitors know that Old Faithful erupts about every ninety minutes, roughly.'), null, '7 kelime kopya sayılmaz');
  assert.equal(F.kopyaKontrol('Old Faithful erupts about every ninety minutes on most days.', 'It is said Old Faithful erupts about every ninety minutes on most days.'), 'old faithful erupts about every ninety minutes on');
  const metin = 'The museum opened in 1990 after a long public campaign. Its first director was a botanist. Funding came mainly from local businesses.';
  const p = { gruplar: [{ tip: 'tfng', ilk: 1, son: 5, maddeler: [1, 2, 3, 4, 5].map((no) => ({ no, m: 'Statement number ' + no })) }], cevap: { 1: ['TRUE'], 2: ['TRUE'], 3: ['FALSE'], 4: ['FALSE'], 5: ['TRUE'] }, kanit: {}, aciklama: {} };
  for (let i = 1; i <= 5; i++) { p.kanit[i] = 'The museum opened in 1990'; p.aciklama[i] = 'x'; }
  assert.ok(F.parcaDenetle(p, metin, 1, 5, ['tfng'], 'Passage 1').some((x) => /cevaplarının hepsi yok/.test(x)), 'NOT GIVEN hiç yok');
  p.cevap[5] = ['NOT GIVEN']; p.gruplar[0].maddeler[0].m = 'The museum opened in 1990 after a long public campaign.';
  const h2 = F.parcaDenetle(p, metin, 1, 5, ['tfng'], 'Passage 1');
  assert.ok(!h2.some((x) => /hepsi yok/.test(x))); assert.ok(h2.some((x) => /1 ifadesi metinden aynen alınmış/.test(x)));
  const A = /var KAYNAK_ALAN = (\[[^\]]*\]);/.exec(read('js/admin-ielts.js')); assert.equal(A[1].replace(/'/g, '"').replace(/, /g, ','), JSON.stringify(F.KAYNAK_ALAN), 'yönetim ekranı aynı listeyi gösterir');
});

test('ielts-uret: dağınık model çıktısı (İngilizce anahtar, "A. …" seçenek, genel numara, dizi cevap, konuşmacı adı) hatasız çevrilir', async () => {
  const sat = [
    'Guide: Good morning and welcome to the Riverbend Heritage Railway.', 'Guide: The station building opened in 1904 and still has its original ticket office.',
    'Guide: Most visitors start in the old engine shed, where the steam locomotives are repaired.', 'Guide: The café is next to the signal box, not by the car park as many people think.',
    'Guide: Tickets for the short ride cost six pounds, and children under five travel free.', 'Guide: Volunteers run the shop, which sells model trains and local honey.',
    'Guide: On Saturdays there is a guided walk along the old track bed to the viaduct.', 'Guide: Please remember that photography is allowed everywhere except inside the workshop.',
    'Narrator: You now have some time to check.'
  ];
  const ham = {
    title: 'A heritage railway', script: sat,
    groups: [
      { type: 'multiple_choice', questions: [
        { number: 11, question: 'When did the station building open?', options: ['A. 1894', 'B. 1904', 'C. 1914'] },
        { number: 12, question: 'Where do most visitors start?', options: ['A. the ticket office', 'B. the café', 'C. the engine shed'] },
        { number: 13, question: 'Where is the café?', options: ['A. next to the signal box', 'B. by the car park', 'C. in the station'] },
        { number: 14, question: 'How much is the short ride?', options: ['A. five pounds', 'B. six pounds', 'C. free'] },
        { number: 15, question: 'What does the shop sell besides model trains?', options: ['A. honey', 'B. books', 'C. tickets'] },
        { number: 16, question: 'When is the guided walk?', options: ['A. Fridays', 'B. Saturdays', 'C. Sundays'] }] },
      { type: 'Choose TWO letters', numbers: [17, 18], question: 'Which TWO facts about the railway are mentioned?', options: { A: 'It has its original ticket office.', B: 'It is closed in winter.', C: 'Volunteers run the shop.', D: 'It has a museum.', E: 'Dogs are not allowed.' } },
      { type: 'choose two', numbers: [19, 20], question: 'Which TWO rules are mentioned?', options: ['A. Children under five travel free.', 'B. Food is not allowed.', 'C. Photography is not allowed in the workshop.', 'D. Visitors must book.', 'E. Bicycles are banned.'] }
    ],
    answers: [
      { number: 11, answer: 'B) 1904', evidence: 'The station building opened in 1904', explanation: 'Bina 1904’te açılmış.' },
      { number: 12, answer: 'the engine shed', evidence: 'Most visitors start in the old engine shed', explanation: 'Çoğu ziyaretçi makine hangarından başlıyor.' },
      { number: 13, answer: 'A', evidence: 'The café is next to the signal box, not by the car park', explanation: 'Tuzak: otopark yanlış.' },
      { number: 14, answer: 'B. six pounds', evidence: 'Tickets for the short ride cost six pounds', explanation: 'Altı sterlin.' },
      { number: 15, answer: 'a', evidence: 'sells model trains and local honey', explanation: 'Bal.' },
      { number: 16, answer: '(B)', evidence: 'On Saturdays there is a guided walk', explanation: 'Cumartesi.' },
      { number: 17, answer: ['A', 'C'], evidence: 'still has its original ticket office', explanation: 'Gişe ve gönüllüler.' },
      { number: 18, answer: ['A', 'C'], evidence: 'Volunteers run the shop', explanation: 'Gişe ve gönüllüler.' },
      { number: 19, answer: 'A, C', evidence: 'children under five travel free', explanation: 'Çocuklar ve fotoğraf kuralı.' },
      { number: 20, answer: 'A and C', evidence: 'photography is allowed everywhere except inside the workshop', explanation: 'Çocuklar ve fotoğraf kuralı.' }
    ]
  };
  const F = uretModul(groqSahte([ham])); const mr = Math.random; Math.random = () => 0;
  try {
    F.setT0(Date.now());
    const r = await F.listeningParca(2, 'a heritage railway', []);
    assert.equal(r.hatalar.filter((x) => !/senaryo kısa/.test(x)).length, 0, r.hatalar.join(' | '));
    const g = r.metin.gruplar;
    assert.equal(g[0].tip, 'mcq'); assert.equal(g[0].maddeler[0].no, 11); assert.equal(g[0].maddeler[0].secenekler[1].join('|'), 'B|1904');
    assert.equal(r.cevap[11][0], 'B'); assert.equal(r.cevap[12][0], 'C', 'seçenek metninden harf'); assert.equal(r.cevap[15][0], 'A');
    assert.equal(g[1].tip, 'coklu'); assert.equal(g[1].secenekler[2].join('|'), 'C|Volunteers run the shop.');
    assert.equal(r.cevap[17].set.join(), 'A,C'); assert.equal(r.cevap[20].set.join(), 'A,C'); assert.equal(r.cevap[19].nolar.join(), '19,20');
    assert.equal(r.kanit[15].s, 'sells model trains and local honey');
    assert.ok(r.metin.senaryo.every((z) => z.bekle || z.k === 'rehber' || z.k === 'anlatici'), 'konuşmacı adı role eşlendi');
    assert.equal(r.metin.senaryo.filter((z) => /check\.$/.test(z.t || '')).length, 0, 'modelin anlatıcısı atıldı');
  } finally { Math.random = mr; }
});

test('ielts-uret: hatalı ilk yanıt sorun listesiyle BİR KEZ onarılır; Groq reddederse Gemini', async () => {
  const sec = (l) => l.map((x, i) => [String.fromCharCode(65 + i), x]);
  const satir = ['So, Ben, have we decided on the topic for the survey?', 'I think commuting habits would work well.', 'The tutor said we need at least sixty responses.', 'Then we should ask both cyclists and drivers.', 'And the report must include a map of the routes.', 'Agreed. Let us start on Monday.'];
  const iyi = { baslik: 'Survey', satirlar: satir.map((t, i) => ({ k: i % 2 ? 'ogr2' : 'ogr1', t })),
    gruplar: [{ tip: 'coklu', nolar: [1, 2], sayi: 2, soru: 'Which TWO groups?', secenekler: sec(['walkers', 'cyclists', 'pilots', 'drivers', 'sailors']) },
      { tip: 'coklu', nolar: [3, 4], sayi: 2, soru: 'Which TWO tasks?', secenekler: sec(['a map', 'a poster', 'a video', 'a speech', 'a report']) },
      { tip: 'eslestir', ilk: 5, son: 10, secenekler: sec(['Monday', 'sixty', 'tutor', 'survey', 'routes', 'commuting', 'map', 'report']), maddeler: [5, 6, 7, 8, 9, 10].map((no) => ({ no, m: 'item ' + no })) }],
    cevap: { 1: ['B', 'D'], 2: ['B', 'D'], 3: 'A, E', 4: 'A, E', 5: 'A', 6: 'B', 7: 'C', 8: 'D', 9: 'E', 10: 'F' },
    kanit: { 1: 'both cyclists and drivers', 2: 'both cyclists and drivers', 3: 'include a map', 4: 'the report must', 5: 'start on Monday', 6: 'at least sixty responses', 7: 'The tutor said', 8: 'topic for the survey', 9: 'map of the routes', 10: 'commuting habits' },
    aciklama: { 1: 'a', 2: 'a', 3: 'a', 4: 'a', 5: 'a', 6: 'a', 7: 'a', 8: 'a', 9: 'a', 10: 'a' } };
  const kotu = JSON.parse(JSON.stringify(iyi)); kotu.cevap[5] = 'Z'; kotu.cevap[6] = 'Q';
  const mr = Math.random; Math.random = () => 0;
  try {
    let kayit = []; let F = uretModul(groqSahte([kotu, iyi], kayit)); F.setT0(Date.now());
    let r = await F.listeningParca(3, '', []);
    assert.equal(kayit.length, 2, 'iki çağrı: üretim + onarım');
    assert.match(kayit[1].govde.messages[1].content, /your JSON has these problems/); assert.match(kayit[1].govde.messages[1].content, /5 seçenek harfi yok/);
    assert.match(r.model, /onarım/); assert.equal(r.hatalar.filter((x) => !/senaryo kısa/.test(x)).length, 0, r.hatalar.join(' | '));
    /* onarım da kötüyse ilk sonuç kalır, üçüncü çağrı yapılmaz */
    kayit = []; F = uretModul(groqSahte([kotu, kotu, kotu], kayit)); F.setT0(Date.now());
    r = await F.listeningParca(3, '', []); assert.equal(kayit.length, 2); assert.ok(r.hatalar.some((x) => /25 seçenek harfi yok/.test(x)));
    /* Groq 413 → Gemini (anahtar varsa), Gemini anahtarı başlıkta, adres sorgusunda değil */
    kayit = []; F = uretModul(groqSahte([413, iyi], kayit), { GEMINI_API_KEY: 'gk' }); F.setT0(Date.now());
    const fetchKayit = [];
    r = await F.listeningParca(3, '', []);
    assert.match(kayit[1].url, /generativelanguage\.googleapis\.com/); assert.doesNotMatch(kayit[1].url, /key=/);
    assert.match(r.model, /^gemini-/); assert.equal(r.hatalar.filter((x) => !/senaryo kısa/.test(x)).length, 0);
    /* onarım (uzun istem) Gemini anahtarı varsa önce Gemini'ye gider */
    kayit = []; F = uretModul(groqSahte([kotu, iyi], kayit), { GEMINI_API_KEY: 'gk' }); F.setT0(Date.now());
    r = await F.listeningParca(3, '', []); assert.match(kayit[0].url, /groq/); assert.match(kayit[1].url, /generativelanguage/); assert.match(r.model, /^gemini-.*onarım/);
    /* hepsi reddederse anlaşılır hata */
    F = uretModul(groqSahte([429, 429, 429])); F.setT0(Date.now());
    r = await F.listeningParca(3, '', []); assert.match(r.hata, /model cevap vermedi \(openai\/gpt-oss-20b: HTTP 429\)/);
  } finally { Math.random = mr; }
  assert.deepEqual(uretModul(null).jsonCoz('Here:\n```json\n{"a":[1,2,],}\n```'), { a: [1, 2] });
});

test('ielts-uret: Reading (kutu "secenekler" ile, Y/N/NG kısaltması, "A." etiketli paragraf), Task 2 düz metin, Speaking İngilizce anahtar', async () => {
  const cumle = (i) => `Researchers in coastal towns observed pattern number ${i} while studying how communities adapt to rising water levels over several decades.`;
  const par = Array.from({ length: 7 }, (_, i) => Array.from({ length: 6 }, (_, j) => cumle(i * 6 + j)).join(' '));
  par[1] = 'The writer believes that sea walls are a poor long-term investment for most towns. ' + par[1];
  par[2] = 'Engineers argue that wetlands absorb storm energy more cheaply than concrete. ' + par[2];
  par[3] = 'Local councils rarely publish the full cost of maintenance. ' + par[3];
  const ham = {
    title: 'Living with the tide', paragraphs: par.map((x, i) => 'ABCDEFG'[i] + '. ' + x),
    question_groups: [
      { type: 'multiple choice', items: [1, 2, 3, 4].map((n) => ({ no: n, question: 'Q' + n, choices: ['A) sea walls', 'B) wetlands', 'C) councils', 'D) maintenance'] })) },
      { type: 'summary completion with a box', text: 'Wetlands absorb storm {5} more cheaply than {6}, councils rarely publish the {7}, writers doubt sea {8}, towns adapt to rising {9} over {10}.', secenekler: { A: 'energy', B: 'concrete', C: 'cost', D: 'walls', E: 'water', F: 'decades', G: 'sand', H: 'roads', I: 'fish' } },
      { type: 'Yes/No/Not Given', statements: ['Sea walls are a good long-term investment.', 'Wetlands can absorb storm energy.', 'Councils publish every maintenance cost.', 'Most towns already have wetlands.'].map((m, i) => ({ no: 11 + i, m })) }
    ],
    answers: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'A', 6: 'concrete', 7: 'C', 8: 'D', 9: 'E', 10: 'F', 11: 'N', 12: 'Y', 13: 'N', 14: 'NG' },
    evidence: { 1: 'sea walls are a poor long-term investment', 2: 'wetlands absorb storm energy', 3: 'rarely publish the full cost', 4: 'the full cost of maintenance', 5: 'absorb storm energy', 6: 'more cheaply than concrete', 7: 'full cost of maintenance', 8: 'sea walls are a poor', 9: 'rising water levels', 10: 'over several decades', 11: 'sea walls are a poor long-term investment', 12: 'wetlands absorb storm energy', 13: 'rarely publish the full cost', 14: 'Researchers in coastal towns observed pattern number 0' },
    explanations: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [i + 1, 'açıklama']))
  };
  const mr = Math.random; Math.random = () => 0;
  try {
    const F = uretModul(groqSahte([ham])); F.setT0(Date.now());
    const r = await F.readingParca(3, '', []);
    assert.equal(r.hatalar.filter((x) => !/metin kısa/.test(x)).length, 0, r.hatalar.join(' | '));
    assert.equal(r.metin.ilk, 27); assert.equal(r.metin.gruplar[1].tip, 'kutu'); assert.equal(r.metin.gruplar[1].kutu[1].join('|'), 'B|concrete');
    assert.match(r.metin.gruplar[1].metin, /\{31\}/); assert.equal(r.cevap[32][0], 'B', 'kutudaki kelime → harf');
    assert.equal(r.cevap[37][0], 'NO'); assert.equal(r.cevap[40][0], 'NOT GIVEN');
    assert.doesNotMatch(r.metin.paragraflar[0], /^A\. /, 'sırayla etiketli paragraflardan etiket silinir');
  } finally { Math.random = mr; }
  const uzun = (n) => Array.from({ length: n }, (_, i) => `This matters because communities depend on stable services and fair access number ${i}.`).join(' ');
  const T = uretModul(groqSahte([{ question: 'Some people think cities should ban cars. To what extent do you agree or disagree?',
    essay: ['Many cities face heavy traffic today. It\'s my view that a full ban goes too far.', 'Car-free centres can\'t work everywhere. ' + uzun(9) + ' For example, a market town in the north saw shops close.', 'However, some limits are useful. ' + uzun(9), 'In conclusion, I believe partial limits are wiser than a total ban.'],
    analysis: { topic: 'banning cars', task: 'To what extent do you agree or disagree?', keywords: ['ban cars', 'cities'] }, ideas: { pros: ['a', 'b'], cons: ['c', 'd'] }, phrases: ['It is widely argued that …'] }]));
  T.setT0(Date.now());
  const t2 = await T.task2('gorus', 'banning cars');
  assert.equal(t2.hatalar.length, 0, t2.hatalar.join(' | '));
  assert.equal(t2.veri.model[0][1].r, 'tez'); assert.equal(t2.veri.model[1][0].r, 'konu'); assert.equal(t2.veri.model[3][0].r, 'sonuc');
  assert.ok(t2.veri.model.flat().some((x) => x.r === 'ornek')); assert.match(t2.veri.model[0][1].c, /^It is my view/); assert.match(t2.veri.model[1][0].c, /cannot work/);
  const S = uretModul(groqSahte([{ part_1: [{ topic: 'Hobbies', questions: ['a?', 'b?', 'c?', 'd?'] }], cards: [
    { title: 'a hobby you started recently', bullets: ['what it is', 'when you started', 'who you do it with'], explain: 'and explain why you enjoy it.', follow_up: ['x?', 'y?', 'z?'] },
    { title: 'Describe a place where you relax', bullets: ['where', 'when', 'what'], explain: 'and explain why.', follow_up: ['x?', 'y?', 'z?', 'w?'] }] }]));
  S.setT0(Date.now());
  const sp = await S.speaking('hobbies');
  assert.equal(sp.hatalar.length, 0, sp.hatalar.join(' | ')); assert.equal(sp.veri.part2[0].baslik, 'Describe a hobby you started recently');
});

test('ielts-uret: satır içi biçim (numarasız, cevap maddede, boşlukta [[cevap]]) sırayla numaralanır; tekil/çoğul; sayı eksikse açık ileti', async () => {
  const cumle = (i) => `Glassmakers in the ancient workshops of the eastern coast refined their furnaces over many generations and recorded technique number ${i} carefully.`;
  const par = Array.from({ length: 7 }, (_, i) => Array.from({ length: 6 }, (_, j) => cumle(i * 6 + j)).join(' '));
  par[0] = 'The earliest glass beads were coloured with copper and cobalt by craftsmen in Mesopotamia. ' + par[0];
  par[1] = 'Roman workers later discovered that blowing air through a tube produced thin vessels quickly. ' + par[1];
  par[2] = 'Clear window glass remained a luxury for wealthy families until the seventeenth century. ' + par[2];
  const tf = [['Copper was used to colour early beads.', 'TRUE', 'coloured with copper and cobalt'], ['Glass blowing made vessels more slowly.', 'FALSE', 'produced thin vessels quickly'], ['Window glass was cheap in the Middle Ages.', 'FALSE', 'remained a luxury for wealthy families'],
    ['Mesopotamian beads were exported to Egypt.', 'NOT GIVEN', 'craftsmen in Mesopotamia'], ['Romans used tubes to blow glass.', 'TRUE', 'blowing air through a tube'], ['Glassmakers kept records of methods.', 'TRUE', 'recorded technique number'], ['Most furnaces were built by women.', 'NOT GIVEN', 'refined their furnaces over many generations']];
  const ham = { baslik: 'Glass through the ages', paragraflar: par, gruplar: [
    { tip: 'tfng', yonerge: 'TRUE/FALSE/NOT GIVEN', maddeler: tf.map(([m, cevap, kanit]) => ({ m, cevap, kanit, aciklama: 'a' })) },
    { tip: 'bosluk', bicim: 'not', sinir: 1, baslik: 'Notes', satirlar: ['beads coloured with [[copper]] and cobalt', 'thin [[vessel]] made by blowing', 'window glass a [[luxury]]', 'records of each [[technique]]', 'skills refined over many [[generations]]', 'workshops on the eastern [[coasts]]'],
      kanitlar: ['coloured with copper and cobalt', 'produced thin vessels quickly', 'remained a luxury', 'recorded technique number', 'over many generations', 'the eastern coast'].map((k) => ({ kanit: k, aciklama: 'b' })) }
  ] };
  const mr = Math.random; Math.random = () => 0;
  try {
    const F = uretModul(groqSahte([ham])); F.setT0(Date.now());
    const r = await F.readingParca(1, '', []);
    assert.equal(r.hatalar.length, 0, r.hatalar.join(' | '));
    assert.equal(r.metin.gruplar[0].maddeler.map((m) => m.no).join(), '1,2,3,4,5,6,7'); assert.equal(r.metin.gruplar[1].satirlar[0], 'beads coloured with {8} and cobalt');
    assert.equal(r.cevap[4][0], 'NOT GIVEN'); assert.equal(r.cevap[13].join(), 'coast,coasts', 'çoğul yazılmış cevaba metindeki tekil biçim önce eklenir'); assert.equal(r.kanit[9].s, 'produced thin vessels quickly', 'kanıt boşluk sırasıyla eşleşir');
    /* bir boşluk eksik: numara karışmaz, ileti ne yapılacağını söyler (onarım isteğine gider) */
    const eksik = JSON.parse(JSON.stringify(ham)); eksik.gruplar[1].satirlar.pop(); eksik.gruplar[1].kanitlar.pop();
    const kayit = [], G = uretModul(groqSahte([eksik, ham], kayit)); G.setT0(Date.now());
    const r2 = await G.readingParca(1, '', []);
    assert.match(kayit[1].govde.messages[1].content, /12 soru yazıldı, tam 13 olmalı/); assert.equal(r2.hatalar.length, 0, 'onarımla düzeldi');
    assert.match(kayit[0].govde.messages[1].content, /Do NOT number the questions/); assert.match(kayit[0].govde.messages[1].content, /exactly 7 statements/);
  } finally { Math.random = mr; }
});

test('otomatik üretim kuyruğu kaldırıldı: zamanlayıcı ve tablolar silinir, fonksiyon yalnız yönetici isteği kabul eder', () => {
  const q = read('supabase/migrations/20261216_ielts_kuyruk_kaldir.sql');
  assert.match(q, /cron\.unschedule\(jobid\) from cron\.job where jobname = 'ielts-kuyruk'/);
  for (const t of ['ielts_kuyruk_al', 'ielts_kuyruk_liste', 'ielts_kuyruk_ac', 'ielts_kuyruk_ekle', 'ielts_kuyruk_yeniden', 'ielts_kuyruk_sil']) assert.match(q, new RegExp('drop function if exists public\\.' + t + '\\('));
  assert.match(q, /drop table if exists public\.ielts_kuyruk;/); assert.match(q, /drop table if exists public\.ielts_kuyruk_ayar;/);
  assert.doesNotMatch(read('supabase/migrations/20261215_ielts_kuyruk.sql'), /cron\.schedule|create table/, 'eski dosya yeniden çalıştırılsa da bir şey kurmaz');
  const src = read('supabase/functions/ielts-uret/index.ts');
  assert.doesNotMatch(src, /x-ielts-kuyruk|kuyrukAdim|ielts_kuyruk_al/); assert.match(src, /if \(!pr\?\.is_admin\) return json\(\{ error: 'yetki yok' \}, 403\)/);
  assert.doesNotMatch(read('js/admin-ielts.js'), /kuyruk|data-kq/);
});

test('Acadia tanıtımları: açılış sahnesi + panel turu + bölümlerin 1 dakikalık anlatımı; sessiz, altyazılı, bilgiler tutarlı', () => {
  const html = read('ingilizce/ielts.html'), src = read('ingilizce/assets/ie-tanitim.js');
  assert.ok(html.indexOf('assets/ie-tanitim.js') > html.indexOf('assets/ie-karne.js'), 'betik en sonda');
  assert.match(read('ingilizce/assets/ie-cekirdek.js'), /new CustomEvent\('ie:sayfa', \{ detail: \{ ad: ad, p: p\.slice\(1\), kok: kok \} \}\)/);
  assert.doesNotMatch(src, /speechSynthesis|SpeechSynthesisUtterance|ACX\.ses\(|new Audio/, 'ses yok: yalnız altyazı');
  const olay = {}, W = { ACX: { acadiaSvg: (k) => '<svg data-kos="' + k + '"></svg>' }, matchMedia: () => ({ matches: false }) };
  W.IE = { sakin: () => false, durum: () => ({}), durumYaz() {}, git() {} };
  W.document = { addEventListener: (ad, f) => { olay[ad] = f; }, body: { classList: { contains: () => false } } };
  vm.runInContext(src.replace("var W = window, D = document", "var W = window, D = window.document"), vm.createContext(Object.assign(W, { window: W })));
  const S = W.IE.sinema, F = S.FILM;
  assert.ok(olay['ie:sayfa'] && olay.click, 'sayfa olayına ve tıklamaya bağlanır');
  assert.equal(Object.keys(F).join(), 'acilis,listening,reading,task1,task2,speaking');
  for (const ad of Object.keys(F)) {
    const top = S.toplamSure(ad);
    assert.ok(ad === 'acilis' ? top >= 50000 && top <= 70000 : top >= 20000 && top <= 35000, ad + ' süresi ' + top);
    F[ad].sahneler.forEach((sh, i) => {
      const t = sh.alt.map((a) => a[0]);
      assert.equal(t[0], 0, ad + ' ' + i + ' altyazı baştan'); assert.ok(t.every((x, j) => !j || x > t[j - 1]), 'artan');
      assert.ok(sh.sure - t[t.length - 1] >= 2000, ad + ' ' + i + ': son altyazı en az 2 sn okunur');
      sh.alt.forEach((a) => assert.ok(a[1].length <= 110, 'altyazı kısa: ' + a[1]));
      assert.doesNotMatch(sh.html, /style="[^"]*"\s+style=/, ad + ' ' + i + ': çift style özniteliği yok');
    });
  }
  const acilis = JSON.stringify(F.acilis);
  for (const k of ['2 saat 45 dakika', '6,25', '6,5', "7'ye yuvarlanır", 'Academic', 'General Training', 'Tanıya başla']) assert.ok(acilis.includes(k), k);
  assert.ok(F.acilis.sahneler[F.acilis.sahneler.length - 1].son, 'son sahnede kapat ve düğmeler');
  assert.match(JSON.stringify(F.task2), /iki katı/); assert.match(JSON.stringify(F.speaking), /11 ile 14 dakika/); assert.match(JSON.stringify(F.listening), /bir kez çalar/);
  for (const [git] of W.IE.tur.DURAK) assert.match(html, new RegExp('data-ie-git="' + git + '"'), 'tur durağı menüde: ' + git);
  assert.match(src, /\.tanitim\.acilis = Date\.now\(\)/, 'görüldü bilgisi hesaba eşitlenen durumda');
  assert.match(src, /if \(!film \|\| \(d\.p && d\.p\.length\)\) return;/, 'düğme yalnız bölüm girişinde, sınavda değil');
  assert.match(read('ingilizce/assets/ielts.css'), /@media \(prefers-reduced-motion:reduce\)\{\s*\.ts-perde \*/);
});

test('Speaking genişletmesi: sahne, takip soruları, hızlı tur, gölge karşılaştırma, rapor görselleri, arşiv yalnız cihazda', () => {
  const html = read('ingilizce/ielts.html'), ek = read('ingilizce/assets/ie-speaking-ek.js'), sp = read('ingilizce/assets/ie-speaking.js');
  assert.ok(html.indexOf('assets/ie-speaking-ek.js') > 0 && html.indexOf('assets/ie-speaking-ek.js') < html.indexOf('assets/ie-speaking.js'), 'ek dosya önce');
  const K = IE.spk; assert.ok(K && K.sahne && K.gosterge && K.takipSor);
  const svg = K.sahne(); for (const c of ['so-gorevli', 'so-agiz', 'so-goz', 'so-kol2', 'so-isik', 'so-saniye']) assert.ok(svg.includes(c), c);
  /* takip: Part 1 < 12 kelime, Part 3 < 25; takibin takibi yok; part başına en çok 2; Part 2'de yok; boş cevaba yok */
  const say = {}, a1 = { part: 1, soru: 'Do you like sport?' }, a3 = { part: 3, soru: 'Why do people travel?' };
  const t1 = K.takipSor(a1, 'Yes I do.', say); assert.ok(t1 && t1.takip && t1.part === 1 && K.TAKIP[1].includes(t1.soru));
  assert.equal(K.takipSor(t1, 'Yes.', say), null, 'takip sorusuna takip yok');
  assert.equal(K.takipSor(a1, 'I really enjoy playing football with my friends every weekend in the park near my home.', say), null, 'yeterli cevap');
  assert.equal(K.takipSor({ part: 2, soru: 'x' }, 'short', say), null); assert.equal(K.takipSor(a1, '', say), null);
  K.takipSor(a1, 'No.', say); assert.equal(K.takipSor(a1, 'No.', say), null, 'part başına en çok iki');
  assert.ok(K.takipSor(a3, 'Because it is fun and relaxing.', say).sure === 40);
  assert.match(sp, /var tk = kip !== 'hizli' && SP \? SP\.takipSor\(a, metin, takipSayac\) : null;\s*if \(tk\) P\.splice\(i \+ 1, 0, tk\);/);
  /* hızlı tur */
  const v = SATIR.find((r) => r.bolum === 'speaking').veri, P = IE.speaking.planKur(v, 'hizli');
  assert.equal(P.length, 10); assert.ok(P.every((x) => x.part === 1 && x.sure === 20 && !x.giris));
  /* gölge konuşma */
  const G = K.golgeCumleler(v); assert.ok(G.length >= 5 && G.every((x) => !/…/.test(x)) && new Set(G).size === G.length);
  let k = K.karsilastir('The first exam was a piece of cake.', 'the first exam was piece of cake');
  assert.equal(k.oran, 88); assert.equal(k.kelime.filter((x) => !x[1]).map((x) => x[0]).join(), 'a');
  assert.equal(K.karsilastir('Hit the books', '').oran, 0);
  /* rapor görselleri */
  assert.match(K.serit([1, 1, 0, 0, 0, 1]), /width:33\.33%.*width:50\.00%.*width:16\.67%/); assert.match(K.serit([1, 1, 0, 0, 0, 1]), /%50 konuşma/); assert.match(K.serit([]), /ses ölçümü yok/);
  const r = K.radar({ akici: 6.5, kelime: 6, dogru: 6.5, telaffuz: 6 }, { akici: 5, kelime: 5, dogru: 5, telaffuz: 5 });
  assert.match(r, /class="sr-alan"/); assert.match(r, /class="sr-once"/); assert.match(r, /aria-label="Dört ölçüt: Akıcılık 6\.5/);
  const kel = K.kelimeler(['I think travelling is important because travelling helps people', 'travelling is fun and travelling is cheap', 'important ideas']);
  assert.equal(kel.tekrar[0].join(), 'travelling,4'); assert.ok(!kel.tekrar.some((x) => x[0] === 'think' || x[0] === 'because'), 'sık kelimeler sayılmaz');
  assert.ok(kel.guclu.includes('important'));
  assert.equal(K.egri([{ band: 5 }]), ''); assert.match(K.egri([{ band: 5 }, { band: 6.5 }]), /<polyline points=/);
  /* arşiv: yalnız IndexedDB, en çok 60; sunucuya gitmez */
  assert.match(ek, /var DB = 'acadingo-ielts', ST = 'kayit', ARSIV_EN_COK = 60;/);
  assert.doesNotMatch(ek, /supabase|storage\.from|fetch\(/, 'kayıt dışarı gönderilmez');
  assert.match(sp, /SP\.arsiv\.ekle\(\{ oturum: oturum/);
  /* Part 2: 1 dk işareti, süre sonunda el kaldırır; hareket azaltma */
  assert.match(sp, /if \(sn >= 60 && !birIsaret\)/); assert.match(sp, /sahneDurum\('el', true\); tesekkurEdildi = true; sor\(C\.tesekkur, null, true\)/);
  assert.match(read('ingilizce/assets/ielts.css'), /\.so-sahne \*,\.so-gecis \*,\.spg \*/);
});

test('Speaking sahnesi: dört görevli, katmanlı oda, görevli cümleleri = Kokoro dosya adları, kamera, çıkış, zarf ve kelime kelime oynatma', () => {
  const html = read('ingilizce/ielts.html'), sh = read('ingilizce/assets/ie-speaking-sahne.js'), sp = read('ingilizce/assets/ie-speaking.js'), ek = read('ingilizce/assets/ie-speaking-ek.js');
  const sira = ['ie-speaking-ek.js', 'ie-speaking-sahne.js', 'ie-speaking.js'].map((f) => html.indexOf('assets/' + f));
  assert.ok(sira[0] > 0 && sira[0] < sira[1] && sira[1] < sira[2], 'ek → sahne → speaking');
  const K = IE.spk, J = (x) => JSON.parse(JSON.stringify(x));
  /* B · görevliler */
  assert.equal(K.GOREVLI.length, 4); assert.equal(new Set(K.GOREVLI.map((g) => g.id)).size, 4);
  K.GOREVLI.forEach((g) => { assert.match(g.ses, /^b[fm]_[a-z]+$/, 'İngiliz Kokoro sesi'); assert.equal(g.ses[1], g.cins === 'k' ? 'f' : 'm', 'ses cinsi görevliyle aynı'); });
  const ls = IE._W.ACX.ls; ls.yaz('acx.ing.ielts.gorevli', 'alex'); for (let k = 0; k < 12; k++) { const g = K.gorevliSec(); assert.notEqual(g.id, k ? null : 'alex'); }
  ls.yaz('acx.ing.ielts.gorevli', 'sarah'); assert.notEqual(K.gorevliSec().id, 'sarah', 'bir önceki görevli tekrar gelmez');
  /* A · sahne: katmanlar, kamera, ışık, kapı, sahne içi göstergeler; görevliye özgü çizim */
  const pr = K.sahne(K.GOREVLI[2]), dn = K.sahne(K.GOREVLI[3]);
  for (const c of ['so-kam', 'so-k1', 'so-k2', 'so-k3', 'so-isin', 'so-tozlar', 'so-kapi', 'so-kanat', 'so-hizg', 'so-ibre', 'so-cihaz', 'so-dalga', 'so-centik', 'so-kum', 'so-kart3', 'so-notkagit', 'so-dus', 'so-aday-yol', 'so-lamba', 'so-ton']) assert.ok(pr.includes(c), c);
  assert.match(pr, />Priya<\/text>/); assert.match(pr, /<circle class="so-sac" cx="482" cy="140" r="18"\/>/, 'topuz'); assert.ok(!pr.includes('so-sakal'));
  assert.ok(dn.includes('so-sakal') && !K.sahne(K.GOREVLI[1]).includes('so-gozluk'), 'sakal yalnız Daniel, Sarah gözlüksüz');
  assert.match(pr, /preserveAspectRatio="xMidYMid slice"/);
  assert.deepEqual(J(Object.keys(K.KAM).sort()), ['aday', 'genel', 'gorevli', 'kapi', 'kart']);
  /* tek döngü: gizli sekmede ve ekran dışında durur; hareket azaltılınca kamera anında, paralaks/nefes yok */
  assert.match(sh, /if \(\(hareket \|\| svg\.classList\.contains\('kirp'\)\) && gorunur && !D\.hidden\) raf = requestAnimationFrame\(dongu\);/);
  assert.match(sh, /new IntersectionObserver/); assert.match(sh, /if \(aninda \|\| sakin\(\)\) \{ cam\.x = k\.x;/);
  assert.match(sh, /if \(!dar\(\) && !sakin\(\)\) \{ par\.x \+=/); assert.match(sh, /if \(sakin\(\)\) return bitince && bitince\(\);/, 'çıkış hareket azaltılınca atlanır');
  /* C · cümleler: planKur ve ses üreticisi aynı kaynaktan; özet kararlı */
  assert.equal(K.ozet(' Thank  you. '), K.ozet('Thank you.')); assert.match(K.ozet('Thank you.'), /^[0-9a-f]{8}$/); assert.notEqual(K.ozet('Why is that?'), K.ozet('Why do you say that?'));
  const v = SATIR.find((r) => r.bolum === 'speaking').veri, g0 = K.GOREVLI[0], L = K.satirlar(v, g0);
  assert.equal(new Set(L).size, L.length); assert.ok(L.includes(K.CUMLE.selam(g0)) && L.includes('Why is that?') && L.includes(K.CUMLE.son));
  const P = IE.speaking.planKur(v, 'tam');
  P.forEach((a) => { if (a.giris) assert.ok(L.includes(a.giris), 'giriş seslendirilmiş: ' + a.giris); if (a.part !== 2) assert.ok(L.includes(a.soru), 'soru seslendirilmiş'); else assert.ok(L.includes(a.soru)); });
  assert.equal(P.filter((a) => a.part === 1 && a.giris)[0].giris, K.CUMLE.p1giris(P[0].konu, true));
  const T = require(path.join(ROOT, 'tools/ielts-ses.js')), is = T.speakingIsler(V.satirlar().filter((r) => r.bolum === 'speaking'));
  assert.equal(is.length, L.length * 4); assert.equal(new Set(is.map((x) => x.dosya)).size, is.length);
  assert.ok(is.some((x) => x.anahtar === 'alex-' + K.ozet(K.CUMLE.selam(g0)) && x.ses === 'bm_george'), 'üretici anahtarı = panel anahtarı');
  assert.match(read('tools/ielts-ses.js'), /bolum=in\.\(listening,speaking\)/);
  /* ses kararı sınav başında bir kez; kayıt yoksa tarayıcı sesi */
  assert.match(sh, /return Promise\.race\(\[adresler\(g\), bekle\]\)\.then\(function \(h\) \{ harita = h; mod = h \? 'kokoro' : 'tarayici'; return mod; \}\);/);
  assert.match(sh, /download\('speaking-gorevli\/liste\.json'\)/); assert.match(sh, /u\.onboundary = function/);
  assert.match(sp, /if \(SES\) SES\.hazirla\(\);/, 'ses bağlamı dokunuşta açılır');
  /* G · K: bölüm sonu teşekkür + kâğıt; sınav sonu kapı */
  assert.match(sp, /if \(onceki && kip !== 'hizli' && !tesekkurEdildi\) \{ if \(ctl\) ctl\.kagitCevir\(\); sor\(C\.tesekkur, gec, true\); \}/);
  assert.match(sp, /sor\(kip === 'hizli' \? C\.sonHizli : C\.son, function \(\) \{ ctl\.cikis\(raporGoster\); \}\)/);
  /* L · zarf: konfeti yalnız bir önceki band geçilince */
  assert.match(ek, /var gecti = onceki != null && band > onceki;/); assert.match(ek, /if \(gecti\) konfeti\(kap\)/);
  /* M · kelime zamanları */
  let Z = K.zamanlar({ metin: 'I like it a lot', sn: 6, zaman: [[1200, 2], [2600, 4], [3900, 5]] });
  assert.deepEqual(J(Z.t), [0.7, 0.7, 2.1, 2.1, 3.4]); assert.equal(Z.kelime.length, 5);
  Z = K.zamanlar({ metin: 'one two', sn: 2, olc: { ornek: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0] } }); assert.deepEqual(J(Z.t), [0.6, 1.4], 'sesli örneklere dağıtılır');
  Z = K.zamanlar({ metin: 'one two', sn: 4, yazili: true, zaman: [[100, 2]] }); assert.deepEqual(J(Z.t), [1, 3], 'yazılı: düz');
  const o = [1, 1].concat(Array(13).fill(0)).concat([1, 1]);
  assert.deepEqual(J(K.duraklarYer(o)), [{ t: 0.4, sn: 2.6 }]); assert.deepEqual(J(K.duraklarYer([1, 0, 0, 1])), []);
  const oy = K.oynatici({ metin: 'well um I think so', sn: 3.4, url: 'blob:x', olc: { ornek: o } }, 3);
  assert.match(oy, /data-kk="3"/); assert.match(oy, /class="kk-d" style="left:11\.76%"/); assert.equal((oy.match(/class="kk-f"/g) || []).length, 1, 'um işareti'); assert.match(oy, /<audio preload="metadata" src="blob:x">/);
  assert.ok(!K.oynatici({ metin: 'x', sn: 2, olc: { ornek: [] } }, 0).includes('<audio'), 'kayıt yoksa oynatıcı düğmesi yok');
  assert.match(sp, /<p class="is-tr-m">/); assert.match(sp, /SP\.karaokeKur\(el, cevaplar\)/);
});

test('Speaking konu masası: kategori başlıktan, denenmemiş önce, arama/çip/rastgele kart; eski çevrilen kart (aynalı yazı) yok', () => {
  const K = IE.spk, J = (x) => JSON.parse(JSON.stringify(x)), css = read('ingilizce/assets/ielts.css'), sp = read('ingilizce/assets/ie-speaking.js'), ek = read('ingilizce/assets/ie-speaking-ek.js');
  const kat = (b) => K.kategori({ baslik: b });
  assert.equal(kat('Describe a person who has had a positive influence on you.'), 'kisi');
  assert.equal(kat('Describe a time when you helped someone.'), 'olay', '"someone" kişi sayılmaz: önce olay');
  assert.equal(kat('Describe your ideal home.'), 'hayal'); assert.equal(kat('Describe a place you visited that was very peaceful.'), 'yer');
  assert.equal(kat('Describe a piece of equipment you use for a hobby.'), 'nesne'); assert.equal(kat('Describe a friend who shares your hobby.'), 'kisi');
  assert.equal(kat('Describe something you do to help the environment.'), 'etkinlik'); assert.equal(kat('Describe a workshop or class you attended related to a hobby.'), 'olay');
  assert.equal(kat('Describe a colour you like.'), 'diger');
  const v = SATIR.find((r) => r.bolum === 'speaking').veri;
  assert.ok(v.part2.every((c) => K.kategori(c) !== 'diger'), 'yerel kartların hepsi bir kategoride');
  assert.deepEqual(J(K.masaSira([{ id: 'a' }, { id: 'b' }, { id: 'c' }], { a: { band: 6 } }).map((c) => c.id)), ['b', 'c', 'a']);
  const m = K.masa(v, { kisi: { t: 1, band: 6.5 } });
  assert.equal((m.match(/<article class="ik/g) || []).length, v.part2.length);
  assert.match(m, /12 kart · 1 çalışıldı/); assert.match(m, /<span class="ik-muhur"[^>]*>✓ 6\.5<\/span>/); assert.match(m, /data-ik-cek/); assert.match(m, /data-ik-yeni/); assert.match(m, /data-ik-kat="kisi"/);
  assert.match(m, /href="#speaking\/oda\/part2\/yer" tabindex="-1"/, 'kapalı kartın bağlantısı sekmeyle odaklanmaz');
  assert.ok(m.indexOf('data-ik-id="kisi"') > m.indexOf('data-ik-id="karar"'), 'çalışılan kart sona');
  assert.doesNotMatch(css, /rotateY\(180deg\)\}\s*\.is-kart|\.is-kart\{/, 'eski çevrilen kart kalktı');
  assert.doesNotMatch(sp, /class="is-kart"/);
  assert.match(sp, /s\.speaking\.kartlar\[kartCv\.adim\.kart\.id\] = \{ t: Date\.now\(\), band: sonuc\.genel \}/);
  assert.match(ek, /var havuz = gor\.filter\(function \(id\) \{ return !calisilan\[id\] && id !== sonCekilen; \}\);/, 'rastgele: önce denenmemiş, üst üste aynı değil');
  assert.match(css, /@media \(hover:hover\)\{\.ik:hover/); assert.match(css, /\.ik-cekk\.sakin \.ik-deste\{display:none\}/);
});

summary();
