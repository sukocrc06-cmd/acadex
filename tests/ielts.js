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
function yukle() {
  const ls = {};
  const doc = { readyState: 'complete', getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: { classList: { contains: () => false } }, addEventListener() {}, body: { classList: { add() {}, remove() {} } } };
  const W = { document: doc, addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, matchMedia: () => ({ matches: false }), console,
    ACX: { esc: (t) => String(t), ls: { al: (k, v) => (k in ls ? JSON.parse(ls[k]) : v), yaz: (k, v) => { ls[k] = JSON.stringify(v); } } } };
  W.window = W; const ctx = vm.createContext(W);
  for (const f of ['ie-cekirdek', 'ie-grafik', 'ie-yol', 'ie-tani', 'ie-reading', 'ie-task1', 'ie-listening', 'ie-task2', 'ie-speaking']) vm.runInContext(read(`ingilizce/assets/${f}.js`), ctx, { filename: f });
  return W.IE;
}
const IE = yukle();
const V = require(path.join(ROOT, 'tools/ielts-veri.js'));
const SATIR = V.satirlar();
const R1 = SATIR.find((r) => r.id === 'reading-1');

test('içerik geçerli: 40 soru, her sorunun cevabı + açıklaması + metinde birebir kanıtı; Task 1 modelleri ≥150 kelime', () => {
  assert.deepEqual(V.denetle(SATIR), []);
  assert.equal(SATIR.filter((r) => r.bolum === 'task1').length, 6);
  assert.equal(SATIR.filter((r) => r.bolum === 'task2').length, 5);
  assert.deepEqual(SATIR.filter((r) => r.bolum === 'task2').map((r) => r.veri.tur).join(), 'gorus,tartisma,avantaj,sorun,ikili');
  assert.equal(SATIR.filter((r) => r.bolum === 'listening').length, 1); assert.equal(SATIR.filter((r) => r.bolum === 'speaking').length, 1);
  assert.deepEqual(SATIR.filter((r) => r.bolum === 'task1').map((r) => r.veri.tur).join(), 'cizgi,sutun,pasta,tablo,surec,harita');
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
  for (const p of ['Bees on the rooftops', 'The elastic hour', 'Fresnel', 'Annual visitors to three museums', 'Riverside village', 'Hollow Marsh', 'Daniel Hartley', 'luciferin', 'Describe a place you visited']) assert.ok(!tum.includes(p), p);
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
    const g = r.veri.grafik, hepsi = r.veri.model.flat().map((c) => c.v).concat(r.veri.ozellikler.map((o) => o.v)).filter(Boolean);
    const dz = (x) => (Array.isArray(x) ? x : [x]);
    for (const v of hepsi) {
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
  for (const r of ['listening', 'speaking']) assert.match(h, new RegExp(`data-ie-git="${r}"`));
  assert.match(h, /data-ie-git="task1" data-ie-esle="task1 task2"/, 'Writing sekmesi Task 2\'de de seçili');
  const sira = ['assets/ing.js', 'assets/hoca.js', 'assets/sinav.js', 'assets/ie-cekirdek.js', 'assets/ie-reading.js', 'assets/ie-listening.js', 'assets/ie-task2.js', 'assets/ie-speaking.js'].map((x) => h.indexOf('src="' + x + '"'));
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

summary();
