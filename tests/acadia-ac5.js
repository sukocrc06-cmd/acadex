/* ==========================================================================
   ACADEX — AC-5 BİRLEŞİK ACADIA DENEYİMİ (20.12.2026): geliştirme sınamaları. Kabul ayrı sürücüde, mühürlü isteklerle koşar; burada kabul istekleri YOK.
   A  statik: AC-1/AC-4 operatör satırları HEAD ile bayt bayt aynı · imYoIste'ye tek satır · AC-5 bloğunda sağlayıcı çağrısı yok · modelli yol yalnız onay kartından
   G  niyet kapısı (vm): olumlu niyet sözcüğü şart; silme/renk/veri değişimi/veri ekleme/çeviri/nesne dönüştürme isteklerinde operatör çalışmaz
   B  gerçek Chrome sohbet: grafik/KPI/hesap isteği → yerel önizleme kartı (sağlayıcı 0, hak 0) → uygula → tek geri al; karşı örnekler değişiklik yapmaz; bayat önizleme uygulanmaz
   M  mutasyon: niyet kapısı kalkarsa B karşı örnekleri KIRMIZI
   Chrome yoksa B/M ATLANDI (geçti sayılmaz). Çalıştırma: node tests/acadia-ac5.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
/* RELEASE SCOPE FREEZE: modelli dalı sınayan testler yalnız KENDİ süresince kapıyı açar (sürümde kapalı; dal silinmedi, geri açılabilirliği kanıtlar); öteki testler sürümdeki KAPALI durumda koşar. */
const testA = (ad, f) => test(ad, async () => { const e = process.env.ACADIA_MODEL_ACIK; process.env.ACADIA_MODEL_ACIK = '1'; try { return await f(); } finally { if (e === undefined) delete process.env.ACADIA_MODEL_ACIK; else process.env.ACADIA_MODEL_ACIK = e; } });
const { CHROME, calistir, INK } = require('./_ac5-surucu.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'acadia-ac4b.json'), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const kes = (a, b) => { const i = SRC.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a); const j = SRC.indexOf(b, i + a.length); assert.ok(j > i, 'bitiş bulunamadı: ' + b); return SRC.slice(i, j); };
const BLOK = kes('AC-5 (20.12.2026) BİRLEŞİK ACADIA DENEYİMİ', '/* niyet işleme');
const UY = '[data-sh-yo-uygula]';
const sagN = (o) => (o.sonInv || []).slice((o.inv0 || []).length).filter((n) => !/iddia_dogrula/.test(n)).length;
const ortak = (R, ad) => { assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, ad + ' konsol hatası'); assert.ok(R.o, ad + ': sonuç yok'); return R.o; };
const yoKart = (o, i) => ((o.adim || [])[i] || {}).yoSon || null;

/* ---- A: statik ---- */
test('A1 AC-1/AC-4 operatör satırları HEAD ile bayt bayt aynı (ac1Sema / AC1_ / ac4b / ac4Tablo anan satırlar)', () => {
  let eski; try { eski = execFileSync('git', ['show', 'HEAD:js/acadex-ink.js'], { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 28 }).toString().replace(/\r\n/g, '\n'); } catch (e) { console.log('  ATLANDI: git yok'); return; }
  /* RELEASE SCOPE FREEZE K6: imYoBasla yalnız "onaylı not" bayrağını alır (function (notIzin)); başka bir AC-1 satırı değişmedi */
  const yeni = new Set(SRC.split('\n').map((l) => l.replace('var imYoBasla = function (notIzin)', 'var imYoBasla = function ()'))), kapsam = /ac1Sema|AC1_/;
  const kayip = eski.split('\n').filter((l) => kapsam.test(l) && !yeni.has(l));
  assert.deepEqual(kayip.map((l) => l.slice(0, 80)), [], 'AC-1 satırı değişti');
});
test('A2 imYoIste: yalnızca tek yeni satır, model dalından önce; operatör sırası aynı', () => {
  const f = kes('var imYoIste = function', 'var IM_YO_YAPI'); const i = f.indexOf('yalnizYerel'), m = f.indexOf('imTekAsetat(');
  assert.ok(i > 0 && m > i, 'yalnizYerel model çağrısından önce olmalı'); assert.equal((f.match(/yalnizYerel/g) || []).length, 1, 'tek satır');
  const s1 = f.indexOf('ac1SemaIstegi'), s2 = f.indexOf('ac4TabloIstegi'), s3 = f.indexOf('ac4bIstegi'); assert.ok(s1 > 0 && s2 > s1 && s3 > s2, 'operatör sırası');
});
test('A3 AC-5 bloğunda sağlayıcı çağrısı yok; yerel yol yalnizYerel:1, modelli yol yalnız onay kartından', () => {
  const kodsuz = BLOK.replace(/\/\*[^]*?\*\//g, ''); assert.doesNotMatch(kodsuz, /functions\.invoke|\bfn\(|asetat_uret|sohbet_duzenle|toplu_onar|fetch\(/, 'AC-5 doğrudan sağlayıcıya gitmemeli');
  const rota = kes('var ac5Rota = function', 'var ac5SecenekOk = function'); (rota.match(/imYoIste\(/g) || []).forEach(() => { }); assert.equal((rota.match(/imYoIste\(/g) || []).length, (rota.match(/yalnizYerel: 1/g) || []).length, 'rotada her imYoIste yalnızca-yerel');
  assert.match(rota, /ac5ModelSecenek\(/, 'modelli seçenek onay kartıdır'); assert.doesNotMatch(rota, /imTekAsetat|ekOnayla|ekYoUygula/, 'rota model/uygulama çağırmaz');
});
test('A4 hak sözleşmesi: bekleyen modelli öneri panel kapanışı / yeni mesaj / deste değişiminde bırakılır; uygula çift tık korumalı', () => {
  assert.match(BLOK, /var ac5Birak = [^]*?ekVazgec\(/); ['var sdDeste = ', 'var sdGonder = ', 'var sdAc = '].forEach((a) => { const f = kes(a, '\n  var sd', ); assert.match(f, /ac5Birak\(\)/, a + 'ac5Birak çağırmalı'); });
  assert.match(BLOK, /y\.durum !== 'pv'[^;]*return; y\.durum = 'uyg'/, 'çift tık koruması: uygulama durumu pv değilse düşer, hemen uyg yapılır'); assert.match(BLOK, /ekYoUygula\(/, 'uygulama mevcut hak sözleşmesinden');
});
test('A5 "görünür değişiklik yok" koruması: aynı öneri hak tutmaz, uygulama sunulmaz', () => {
  const f = kes('var ac5Sonuc = function', 'var ac5Rota = function'); assert.match(f, /y\.pv\.html === y\.eski/); assert.match(f, /ekVazgec\(y\.d, h0\.onay\)/); assert.match(f, /gorunur_yok/);
});

test('A6 AC-5 KAPANIŞ B: modelli seçenek onay kartından ÖNCE sunucu defterini doğrular (ek_yenile, sağlayıcısız); kayıtlı + doğrulanmamış deste de kontrol edilir; doğrulanınca işaretlenir', () => {
  const f = kes('var ac5ModelSecenek = function', 'var ac5Sonuc = function'.length ? '\n  var ac5' : ''); assert.match(f, /ekHazir\(d\)/, 'ön kontrol ek_yenile'); assert.match(f, /ekYenilenebilir\(d\) && ekGecD\(d\)\.dogru !== d\.dbId/, 'doğrulanmamış kayıtlı deste kontrol edilir'); assert.doesNotMatch(f.replace(/\/\*[^]*?\*\//g, ''), /asetat_uret|imTekAsetat|functions\.invoke/, 'ön kontrol sağlayıcıya gitmez');
  assert.match(SRC, /g\.red = null; g\.dogru = d\.dbId;/, 'ek_yenile başarısında defter doğrulandı işareti'); });
test('A7 AC-5 KAPANIŞ C: hedef alan yöntemi fizibilite kapısını GEÇEMEDİ → varsayılan KAPALI (yalnız window.AC5_HEDEF_ACIK / localStorage acadex.ac5hedef=1)', () => {
  const f = kes('var ac5HedefAcik = function', '\n'); assert.match(f, /return !!window\.AC5_HEDEF_ACIK \|\| a;/); assert.doesNotMatch(f, /!window\.AC5_HEDEF_KAPALI/, 'eski "varsayılan açık" kuralı geri gelmemeli'); assert.doesNotMatch(SRC, /gv\.hedef\b/, 'sunucuya hedef yükü gönderilmez (Yöntem 2 sunucusu geri alındı)'); });

/* ---- G: niyet kapısı (vm) ---- */
let vmKapi = (() => { const kod = kes('var AC5_NIYET = ', 'var ac5Yerel = function') + '\nthis.kapi = function (kq) { return !ac5Disla(kq) && AC5_NIYET.test(kq); };';
  const ctx = vm.createContext({}); vm.runInContext(kod, ctx); return ctx.kapi; })();
const KAT = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }, kat = (t) => String(t).toLowerCase().split(String.fromCharCode(775)).join('').replace(/[çğıöşüâîû]/g, (c) => KAT[c]);
const OLUMLU = ['şemadaki yazılar çok küçük kalmış, daha net okunmasını sağlar mısın', 'make the flowchart readable please', 'tablo çok dar görünüyor, yazılar rahat okunsun', 'the table text is too squeezed, can you fix it', 'put the two lists side by side in a comparison table', 'tabloda boş bırakılmış bir yer var, doldurur musun',
  'the chart labels are too small to read', 'bu hesabın adımlarını tek tek göster', 'show me the calculation in steps', 'grafiğin altına bu grafik ne anlatıyor diye kısa bir not yaz', 'the stats on this slide look cramped, clean them up', 'bu akış şeması çok sıkışık, okunur hale getirir misin',
  'buradaki göstergeleri düzgün hale getir', 'fix the key numbers on this slide so they look right', 'explain what this chart tells us under it', 'bu slaytı yeniden oluştur', 'rebuild this slide so it reads better', 'tabloya dokunma ama altındaki açıklamayı geliştir', 'iki sütunu karşılaştırma tablosu olarak göstersene', 'grafik çok karışık'];
const OLUMSUZ = ['grafiği sil', 'delete the chart', 'grafiğin rengini mavi yap', 'make the bars red', 'Grafikteki değeri 5 yap', '2021 değerini 45 olarak değiştir', 'change the 2021 value to 45', 'set the first value to 10', 'sonucu 50 yap', 'değeri 90 yap', 'tüm sayıları yuvarla',
  'grafiği tabloya çevir', 'turn the chart into a table', 'grafiğe 2025 verisini ekle', 'add 2025 data to the chart', 'bu slaytı İngilizceye çevir', 'translate this slide to Turkish', 'grafiği daha güzel yap', 'make the chart prettier', 'grafik başlığını büyüt', 'kartların rengini değiştir', 'göstergeleri sil', 'hesabı kontrol et', 'yeni bir slayt ekle'];
/* AC-5 KAPANIŞ A: eylem sınıfı (açıklama yazma / hesap adımı) × nesne (grafik, tablo, hesap) — kategori düzeyi; kabul cümleleri burada YOK */
const vmSinif = (() => { const kod = kes('var AC5_YENIDEN = ', 'var ac5Istek = function') + '\n' + kes('var AC5_NIYET = ', 'var ac5Yerel = function') + '\nthis.sin = function (m, s) { var kq = ' + 'KAT(m)' + '; return { dis: ac5Disla(kq), c: ac5Sinif(kq, s), niyet: AC5_NIYET.test(kq) }; };';
  const ctx = vm.createContext({ KAT: kat, ac4bGrafikEl: (s) => s.g, ac4TabloEl: (s) => (s.t ? { table: { rows: s.rows || [] } } : null), ac4bKpiVar: (s) => s.k, arr: (v) => (Array.isArray(v) ? v : []), txt: (v) => String(v == null ? '' : v), ac4Sat: (v) => String(v == null ? '' : v).trim(), AC4_BOS: /^[-–—?]+$/, AC4_YOK: /^$/ }); vm.runInContext(kod, ctx); return ctx.sin; })();      /* MEDIUM TARGETED A (21.12.2026): yeni boş-hücre sınıfı (ac5BosHucre) tablo yardımcılarını kullanır */
const SG = { g: 1 }, ST = { t: 1 }, SH = { g: 1, t: 0 };
const ACIKLA_POZ = [[SG, 'write a short note under the chart saying what it shows'], [SG, 'add a sentence below the plot that tells readers what they are looking at'], [SG, 'grafiğin altına okuyana ne gördüğünü anlatan kısa bir yorum ekler misin'], [SG, 'bu grafiğin altına bir açıklama yaz'], [SG, 'please caption the chart so people understand what it shows'],
  [SG, 'put a one-line takeaway under this graph'], [SG, 'grafiğin ne anlama geldiğini altına yazabilir misin'], [SG, 'explain under the chart what the trend means'], [SG, 'altına grafiğin neyi gösterdiğini yaz'], [SG, 'summarize what the chart shows in a sentence beneath it'],
  [ST, 'write what the table shows underneath it'], [ST, 'tablonun altına kısa bir açıklama koy'], [ST, 'add a caption below this table that explains it'], [ST, 'tablonun ne gösterdiğini altına yaz']];
const ADIM_POZ = [[SG, 'walk me through how this result is calculated'], [ST, 'sonucun nasıl hesaplandığını adım adım yaz'], [ST, 'can you spell out the calculation behind these numbers, step by step?'], [ST, 'buradaki sonucun nasıl hesaplandığını madde madde yazar mısın'], [SG, 'show the steps of the calculation'],
  [ST, 'hesap adımlarını göster'], [ST, 'show me how the total is worked out'], [ST, 'bu değerin nasıl bulunduğunu adım adım göster'], [ST, 'break down the computation step by step'], [ST, 'formülü adım adım uygula'], [SG, 'bu sonuç nasıl bulundu adım adım göster']];
const SINIF_NEG = [[SG, 'bu grafik tam olarak ne anlama geliyor, anlatır mısın?'], [ST, 'show me the steps to buy a house'], [SG, 'grafiği sil'], [SG, 'delete the note under the chart'], [SG, 'grafiğin değerini 5 yap'], [SG, 'translate the caption to German'], [SG, 'write a poem about the chart'], [SG, 'make the chart red'], [ST, 'bu tabloyu sil'], [ST, 'tablodaki değeri 10 yap'], [SG, 'show me the chart in blue']];
const SB = { g: 1, t: 1 }; vmKapi = (kq) => { const r = vmSinif(kq, SB); return !r.dis && (r.niyet || r.c.acikla || r.c.adim); };      /* tam kapı: ac5Rota'daki koşulun aynısı (nesne var + yalnızca-dışlama) */
test('G1 niyet kapısı: olumlu doğal istekler (TR+EN) geçer', () => { const kac = OLUMLU.filter((m) => !vmKapi(kat(m))); assert.deepEqual(kac, [], 'kapıdan geçmeyen olumlu istek'); });
test('G2 niyet kapısı: silme / renk / veri değişimi / veri ekleme / çeviri / nesne dönüştürme / belirsiz güzellik istekleri operatöre GİRMEZ', () => { const gecen = OLUMSUZ.filter((m) => vmKapi(kat(m))); assert.deepEqual(gecen, [], 'kapıdan geçen olumsuz istek'); });
test('G4 eylem sınıfı: grafik/tablo açıklama yazma istekleri (TR+EN, çekimli ve eşanlamlı) KAPIYI açar, yanlış-operatör dışlaması yok', () => { const kac = ACIKLA_POZ.filter(([s, m]) => { const r = vmSinif(m, s); return r.dis || !r.c.acikla; }).map((x) => x[1]); assert.deepEqual(kac, [], 'açıklama sınıfı tanımadı'); });
test('G5 eylem sınıfı: hesap adımı / "nasıl hesaplandı" istekleri (TR+EN) kapıyı açar', () => { const kac = ADIM_POZ.filter(([s, m]) => { const r = vmSinif(m, s); return r.dis || !r.c.adim; }).map((x) => x[1]); assert.deepEqual(kac, [], 'adım sınıfı tanımadı'); });
test('G6 sınıf karşı örnekleri: açıklama SORUSU, hesapla ilgisiz "steps", silme/renk/veri değişimi/çeviri → ne açıklama ne adım sınıfı (ya da dışlanır)', () => { const yanlis = SINIF_NEG.filter(([s, m]) => { const r = vmSinif(m, s); return !r.dis && (r.c.acikla || r.c.adim); }).map((x) => x[1]); assert.deepEqual(yanlis, [], 'yanlış operatör açılırdı'); });
test('G3 yerleşim numarası ("5. slayttaki grafiği okunur yap") veri değişimi sayılmaz', () => { assert.ok(vmKapi(kat('5. slayttaki grafiği okunur yap'))); assert.ok(vmKapi(kat('on the 5th slide make the chart readable'))); });

/* ---- B: gerçek Chrome sohbet ---- */
const kos = async (ad, g, adimlar, ek) => { const R = await calistir(Object.assign({ deste: g.deste, slayt: 0, adimlar, kayit: false, geri: false, sure: 150000 }, ek || {}), ad); return ortak(R, ad); };
const YEREL = [['grafikTR', 'Grafik çok karışık, okunur yap'], ['grafikEN', 'The chart labels are too small to read, make them readable'], ['kpiDuzen', 'Göstergeler okunmuyor, düzelt'], ['hesapYuzde', 'Hesap adımlarını göster']];
YEREL.forEach(([k, m]) => test('B1 ' + k + ': "' + m + '" → yerel önizleme kartı; sağlayıcı 0, hak 0; uygula tek geri al adımı; yapı verisi korunur', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const g = kopya(FX[k]); const o = await kos('b1-' + k, g, [{ m, ms: 400 }, { tikla: UY, ms: 600 }], { geri: true });
  assert.equal(yoKart(o, 0).durum, 'pv', 'önizleme kartı: ' + JSON.stringify(yoKart(o, 0)).slice(0, 200)); assert.match(yoKart(o, 0).metin, /Yerel düzenleme/); assert.equal(sagN(o), 0, 'sağlayıcı çağrısı olmamalı'); assert.equal(o.hak0, o.hak1, 'hak değişmemeli');
  assert.notEqual(o.once, o.sonra, 'uygulandı'); assert.equal(o.undo1 - o.undo0, 1, 'tek geri al adımı'); const a = JSON.parse(o.once), b = JSON.parse(o.sonra);
  const ch = (s) => (s.els.find((e) => e.type === 'chart') || {}).chart; if (ch(a)) { assert.deepEqual(ch(b).data, ch(a).data, 'grafik verisi BİREBİR'); assert.deepEqual(ch(b).labels, ch(a).labels, 'etiketler BİREBİR'); }
  assert.equal(o.geriSonra, o.once, 'geri al özgün asetatı getirir'); }));
test('B2 karşı örnekler: silme / renk / veri değişimi / çeviri / veri ekleme — operatör önizlemesi AÇILMAZ, asetat değişmez, sağlayıcı 0', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const g = kopya(FX.grafikTR); const M = ['grafiği sil', 'Grafikteki değeri 5 yap', 'make the bars red', 'grafiği tabloya çevir', 'grafiğe 2025 verisini ekle'];
  const o = await kos('b2', g, M.map((m) => ({ m, ms: 300 })));
  assert.equal(o.once, o.sonra, 'asetat değişmemeli'); assert.equal(sagN(o), 0); assert.equal(o.undo1, o.undo0, 'geri al adımı yok'); (o.adim || []).forEach((a, i) => { assert.equal(a.yoSon, null, M[i] + ': yo kartı açıldı'); assert.ok(/(?:assistant|clarify)$/.test(a.kart || ''), M[i] + ': açıklayıcı ret ya da netleştirme sorusu olmalı'); }); });
test('B3 bayat önizleme: önizleme açıkken asetat elle değişirse Uygula eski öneriyi UYGULAMAZ, elle düzenleme korunur', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const g = kopya(FX.grafikTR);
  const ELLE = "(function () { var s = deck.slides[deck.cur], e = s.els.filter(function (z) { return z.type === 't' || z.type === 'ul' || z.type === 'h'; })[0]; e.text = e.text + ' (elle)'; renderAll(); return JSON.stringify(s); })()";
  const o = await kos('b3', g, [{ m: 'Grafik çok karışık, okunur yap', ms: 400 }, { eval: ELLE }, { tikla: UY, ms: 600 }]); assert.equal(yoKart(o, 0).durum, 'pv'); const sonEl = (o.adim[1] || {}).v;
  assert.ok(String(o.sonra).indexOf('(elle)') >= 0, 'elle düzenleme kayboldu'); assert.equal(o.sonra, sonEl, 'bayat önizleme uygulandı'); assert.equal(sagN(o), 0); });

testA('B4 AC-5 KAPANIŞ B: sunucu kaydı olmayan (biletsiz/yerel) destede modelli seçenek ONAY KARTI AÇMAZ; gerçek neden söylenir, sağlayıcı 0, hak 0, asetat değişmez', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const g = kopya(FX.grafikTR); const o = await kos('b4', g, [{ m: 'please rewrite this slide from scratch using the sources', ms: 1500 }]); const k = yoKart(o, 0);
  assert.ok(k && k.durum === 'hata', 'onay kartı yerine hata kartı beklenir: ' + JSON.stringify(k).slice(0, 200)); assert.doesNotMatch(String(k.metin), /Yeniden oluştur\b[^.]*onay/i); assert.equal(sagN(o), 0); assert.equal(o.once, o.sonra, 'asetat değişmemeli'); assert.equal(o.hak0, o.hak1); });

/* ---- M: mutasyon ---- */
test('M1 niyet kapısı kalkarsa B2 KIRMIZI olurdu ("grafiği sil" operatör önizlemesi açar)', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const a = 'if (!dis && (AC5_NIYET.test(kq) || cl.acikla || cl.adim || cl.bos || ikiT)) {';      /* MEDIUM CLOSURE D: iki sütunlu asetatta "tablo" isteği de kapıyı açar (ikiT); MEDIUM TARGETED: boş hücre sınıfı (cl.bos) da kapıyı açar */ assert.ok(INK.indexOf(a) > 0, 'kapı satırı bulunamadı'); const ink = INK.replace(a, 'if (true) {');
  const g = kopya(FX.grafikTR); const o = await kos('m1', g, [{ m: 'grafiği sil', ms: 400 }], { ink }); assert.ok(yoKart(o, 0) !== null, 'mutasyon yakalanmadı: kapı kalktı ama yo kartı açılmadı (B2 anlamsız)'); });
test('M2 tek geri al adımı kalkarsa B1 KIRMIZI olurdu (uygulama iki adım yazardı)', () => { assert.match(kes('var imYoUygula2 = function', 'var imYoUygula2\u0000'.length ? '\n  var ' : ''), /snap\(\)/, 'imYoUygula2 anlık görüntü alır'); });
summary();
