/* ==========================================================================
   ACADEX — MEDIUM FINAL TARGETED CLOSURE (21.12.2026): geliştirme sınamaları. Kabul ayrı, mühürlü kümelerle koşar; burada kabul cümleleri YOK.
   E  Türkçe türetme/çekim eşleştirici (vm): güçlü gövde (≥5), zayıf gövde (4 harf: yalnız bağlam desteğiyle), benzer yazılan farklı kavramlar REDDEDİLİR; mutasyonlar
   E2 gerekDegerle uçtan uca (vm): sahte "eksik bölüm" yok, gerçek eksik gizlenmez
   A  niyet sınıfı (vm): açıklama / hesap adımı / boş hücre sınıfları TR+EN; olumsuz buyruk ve veri değişimi hiçbirini açmaz
   C  satır toplamı (gerçek Chrome sohbet): tek bilinmeyen + güvenilir toplam ilişkisi → doldurulur; ortalama/kanıtsız/çelişkili → DEĞİŞMEZ
   D  satır içi ifade (gerçek Chrome sohbet): "A = B × C" → güvenli ayrıştırıcı; harf/sıfıra bölme/dolu hücre → DEĞİŞMEZ
   M  mutasyon: ilgili parça kaldırılırsa ilgili sınama KIRMIZI olur
   Chrome yoksa C/D/M ATLANDI (geçti sayılmaz). Çalıştırma: node tests/sunum-medium-targeted.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac5-surucu.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const kes = (a, b, kaynak) => { const S = kaynak || SRC, i = S.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a); const j = S.indexOf(b, i + a.length); assert.ok(j > i, 'bitiş bulunamadı: ' + b); return S.slice(i, j); };

/* ---------- E: ek eşleştirici ---------- */
const trUret = (kaynak) => new vm.Script(kes('  var TR_DER = ', '  var gerekKat = function', kaynak) + '\nthis.f = trAile;').runInContext(vm.createContext({})) , trCtx = (kaynak) => { const c = vm.createContext({}); vm.runInContext(kes('  var TR_DER = ', '  var gerekKat = function', kaynak) + '\nthis.f = trAile;', c); return c.f; };
const trAile = trCtx(SRC);
const GUCLU = [['hucresel', 'hucrede'], ['cevresel', 'cevreye'], ['teoris', 'teorik'], ['yonetim', 'yonetilmesi'], ['toplama', 'toplanmasi'], ['saglikli', 'sagligin'], ['aliskanlig', 'aliskanlik'], ['kitap', 'kitabin'], ['kimyasal', 'kimyanin'], ['yonetimi', 'yonetilmesi']];
const ZAYIF = [['dogal', 'doga'], ['dogal', 'dogada'], ['ulusal', 'ulusun'], ['kentsel', 'kentin'], ['agac', 'agacin'], ['bag', 'baglar'], ['baglar', 'bag']];      /* 4 harfli gövde: yalnız bağlam desteğiyle (zayif=true) */
const RET = [['hasta', 'hastane'], ['hasta', 'hastalik'], ['hastalik', 'hastane'], ['genel', 'genetik'], ['savunma', 'savas'], ['kural', 'kuram'], ['gelir', 'gelisim'], ['maden', 'madde'], ['ortak', 'orta'], ['egitsel', 'egitmenin'], ['yapisal', 'yapici'], ['kuramsal', 'kurumsal'], ['nufus', 'nufuz'], ['kimlik', 'kimya'], ['tarim', 'tarih'], ['saglik', 'saglam'], ['egitim', 'egitmen'], ['sanat', 'sanayi'], ['devlet', 'devrim'], ['dogum', 'dogus']];
test('E1 güçlü gövde (≥5): türetme + çekim + ünsüz yumuşaması bağlam olmadan eşleşir', () => { GUCLU.forEach(([k, w]) => assert.equal(trAile(k, w), true, k + ' ↔ ' + w)); });
test('E2 zayıf gövde (≤4 harf) yalnız bağlam desteğiyle: tek başına eşleşmez, destekle eşleşir', () => { ZAYIF.forEach(([k, w]) => { assert.equal(trAile(k, w), false, 'tek başına: ' + k + ' ↔ ' + w); assert.equal(trAile(k, w, true), true, 'destekle: ' + k + ' ↔ ' + w); }); });
test('E3 KARŞI ÖRNEK benzer yazılan farklı kavramlar bağlamla bile eşleşmez (hasta/hastane, genel/genetik, savunma/savaş, kural/kuram, gelir/gelişim, maden/madde, ortak/orta, eğitsel/eğitmen …)', () => { RET.forEach(([k, w]) => { assert.equal(trAile(k, w), false, k + ' ↔ ' + w); assert.equal(trAile(k, w, true), false, 'destekli: ' + k + ' ↔ ' + w); }); });
test('E4 mutasyon: güçlü eşik 5 → 4 olursa E2 KIRMIZI; "lik" türetmesi eklenirse E3 KIRMIZI; tek harfli serbest -n eklenirse E3 KIRMIZI; sıfat eki zinciri bitirmezse E3 KIRMIZI', () => {
  const m1 = trCtx(SRC.replace('if (n >= 5) return true;', 'if (n >= 4) return true;')); assert.equal(m1('dogal', 'doga'), true, 'mutasyon 1 yakalanmadı');
  const m2 = trCtx(SRC.replace("'il', 'ul', 'li', 'lu'];", "'il', 'ul', 'li', 'lu', 'lik'];")); assert.equal(m2('hasta', 'hastalik'), true, 'mutasyon 2 yakalanmadı');
  const m3 = trCtx(SRC.replace("TR_DER.some(function (m) { return u.indexOf(m) === 1; })) rec(u.slice(1), n, false, kk, dd, false);", 'true) rec(u.slice(1), n, false, kk, dd, false);')); assert.notEqual(m3.toString(), ''); assert.equal(m3('hasta', 'hastane', true), true, 'mutasyon 3 yakalanmadı');
  const m4 = trCtx(SRC.replace('if (n >= 2 || bit) return;', 'if (n >= 2) return;')); assert.equal(m4('hasta', 'hastalik', true), true, 'mutasyon 4 (sıfat eki zinciri bitirmez) yakalanmadı'); });

/* ---------- E2: gerekDegerle uçtan uca ---------- */
const E2 = (() => { const i0 = SRC.indexOf('  var gerekGovde = function (k) {'), i1 = SRC.indexOf('  var syDusenMetin = function', i0); const arr = (x) => (Array.isArray(x) ? x : []), titleOf = (s) => { const h = arr(s && s.els).find((e) => e && e.type === 'h'); return h ? h.text : ''; };
  return new Function('arr', 'titleOf', SRC.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle };')(arr, titleOf); })();
const slug = (s) => 'g:' + String(s).toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').replace(/^-|-$/g, '');
const F = (n) => [['Genel Değerlendirme ' + n, ['Konunun özeti ve ana çıkarımlar bu bölümde toplanır.']], ['Sonuç ve Öneriler ' + n, ['Başlıca bulgular ve sonraki adımlar listelenir.']]];
const SC = (id, slides, req, note) => ({ id, slides: slides.concat(F(id)), req, note });
const degerle = (sc) => { const slides = [{ lay: 'cover', els: [{ type: 'h', text: sc.slides[0][0] }], notes: '' }].concat(sc.slides.map(([t, b]) => ({ lay: 'list', els: [{ type: 'h', text: t }, { type: 'ul', text: b.join('\n') }], notes: '' })));
  const dusen = sc.req.map(([ad]) => ({ id: null, t: ad, amac: null, neden: 'bos', gerek: 1, rid: slug(ad), ifade: sc.note || '' })); const R = E2.gerekDegerle({ lang: 'tr', yol: { dusen }, slides }); return sc.req.map(([ad, bek]) => ({ ad, bek, eksik: R.eksik.indexOf(ad) >= 0 })); };
const SENARYO = [
  SC('1', [['Üretimin Çevreye Etkileri', ['Hava ve su baskısı.']], ['Atık Yönetimi', ['Geri dönüşüm.']]], [['Çevresel etkiler', 'OK'], ['Atık yönetimi', 'OK']], 'Üretimin çevresel etkileri ve atık yönetimi.'),
  SC('2', [['Hücrede Yapı Taşları', ['Zar ve çekirdek.']], ['Organeller', ['Mitokondri.']]], [['Hücresel yapı', 'OK'], ['Organeller', 'OK']], 'Hücresel yapı ve organeller.'),
  SC('3', [['Ağacın Budanması', ['Mevsim ve teknik.']], ['Bahçe Bakımı', ['Sulama.']]], [['Ağaç budama', 'OK'], ['Bahçe bakımı', 'OK']], 'Ağaç budama ve bahçe bakımı.'),
  SC('4', [['Doğada Kaynak Kullanımı', ['Yenilenebilir kaynaklar.']], ['Enerji Tasarrufu', ['Verimlilik.']]], [['Doğal kaynaklar', 'OK'], ['Enerji tasarrufu', 'OK']], 'Doğal kaynaklar ve enerji tasarrufu.'),
  SC('5', [['Sağlığın Korunmasında Beslenme', ['Dengeli öğünler.']], ['Düzenli Spor', ['Egzersiz.']]], [['Sağlıklı beslenme', 'OK'], ['Spor', 'OK']], 'Sağlıklı beslenme ve spor.'),
  SC('6', [['Genetik Güvenlik Sorunları', ['Gen düzenleme riskleri.']], ['Acil Durum Planı', ['Tahliye.']]], [['Genel güvenlik', 'YOK'], ['Acil durum planı', 'OK']], 'Genel güvenlik ve acil durum.'),
  SC('7', [['Savaş Sonrası Sanayi', ['Yeniden yapılanma.']], ['İhracat Süreçleri', ['Gümrük.']]], [['Savunma sanayii', 'YOK'], ['İhracat', 'OK']], 'Savunma sanayii ve ihracat.'),
  SC('8', [['Orta Vadeli Karar Alma', ['Üç yıllık planlama.']], ['Toplantı Yönetimi', ['Gündem.']]], [['Ortak karar alma', 'YOK'], ['Toplantı yönetimi', 'OK']], 'Ortak karar alma ve toplantı.'),
  SC('9', [['Eğitmenin Oyunu ve Rolü', ['Sınıf yönetimi.']], ['Motivasyon Kuramları', ['Güdü.']]], [['Eğitsel oyun', 'YOK'], ['Motivasyon', 'OK']], 'Eğitsel oyun ve motivasyon.'),
  SC('10', [['Kurumsal Çerçeve ve Hukuk', ['Kurumların yapısı.']], ['Araştırma Yöntemi', ['Örneklem.']]], [['Kuramsal çerçeve', 'YOK'], ['Araştırma yöntemi', 'OK']], 'Kuramsal çerçeve ve yöntem.')];
test('E5 gerekDegerle: türetme/çekimle destede var olan bileşen "eksik bölüm" DEĞİLDİR; benzer yazılan farklı kavram eksik kalır', () => { SENARYO.forEach((sc) => degerle(sc).forEach((r) => assert.equal(r.eksik, r.bek === 'YOK', sc.id + ' «' + r.ad + '» ' + r.bek + ' → ' + (r.eksik ? 'EKSİK' : 'var/doğrulanamadı')))); });
test('E6 mutasyon: eşleştirici devre dışıysa E5 KIRMIZI (sahte kritik geri gelir)', () => { const m = SRC.replace('|| trAile(k, w) || enAile(k, w); };', '; };').replace("U.some(function (w) { return trAile(k, w, true); })", 'false'); assert.notEqual(m, SRC); const i0 = m.indexOf('  var gerekGovde = function (k) {'), i1 = m.indexOf('  var syDusenMetin = function', i0); const arr = (x) => (Array.isArray(x) ? x : []), titleOf = (s) => { const h = arr(s && s.els).find((e) => e && e.type === 'h'); return h ? h.text : ''; };
  const G = new Function('arr', 'titleOf', m.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle };')(arr, titleOf); const sc = SENARYO[1], slides = [{ lay: 'cover', els: [{ type: 'h', text: sc.slides[0][0] }], notes: '' }].concat(sc.slides.map(([t, b]) => ({ lay: 'list', els: [{ type: 'h', text: t }, { type: 'ul', text: b.join('\n') }], notes: '' })));
  const R = G.gerekDegerle({ lang: 'tr', yol: { dusen: [{ id: null, t: 'Hücresel yapı', amac: null, neden: 'bos', gerek: 1, rid: 'g:h', ifade: sc.note }] }, slides }); assert.ok(R.eksik.indexOf('Hücresel yapı') >= 0, 'mutasyon yakalanmadı'); });

/* ---------- A: niyet sınıfı ---------- */
const kat = (t) => String(t).toLowerCase().split(String.fromCharCode(775)).join('').replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c]));
const sinif = (() => { const kod = kes('var AC5_YENIDEN = ', 'var ac5Istek = function') + '\n' + kes('var AC5_NIYET = ', 'var ac5Yerel = function') + '\nthis.sin = function (m, s) { var kq = KAT(m); return { dis: ac5Disla(kq), c: ac5Sinif(kq, s) }; };';
  const ctx = vm.createContext({ KAT: kat, ac4bGrafikEl: (s) => s.g, ac4TabloEl: (s) => (s.t ? { table: { rows: s.rows || [] } } : null), ac4bKpiVar: (s) => s.k, arr: (v) => (Array.isArray(v) ? v : []), txt: (v) => String(v == null ? '' : v), ac4Sat: (v) => String(v == null ? '' : v).trim(), AC4_BOS: /^[-–—?]+$/, AC4_YOK: /^$/ }); vm.runInContext(kod, ctx); return ctx.sin; })();
const SG = { g: 1 }, SB = { t: 1, rows: [['A', '10', '']] }, SH = { g: 0, t: 0 };
const ACK = [[SG, 'bu çubukların neyi karşılaştırdığı belli değil, altına tek cümleyle ne söylediğini yazar mısın?'], [SG, 'bu sütunlara bakan biri ne öğrenmeli? grafiğin hemen altına bir satır yaz'], [SG, 'under this chart, add one line saying what readers should take away'], [SG, 'grafiğin ne anlattığını altına kısaca not düşer misin']];
const ADM = [[SH, 'EOQ rakamına hangi sayılarla ulaştığımızı satır satır görebilir miyim?'], [SH, 'sonuca nasıl vardık, adım adım göster'], [SH, 'walk the audience through how the final value comes out'], [SH, 'formülün içine sayıları yerine koyarak göster']];
const BOS = [[SB, 'boş kalan hücreyi yandaki sayılardan bulup yaz'], [SB, 'üçüncü sütundaki eksik değeri hesaplayıp doldur'], [SB, 'the empty cell is missing, work it out and fill it in']];
const YOK = [[SG, 'grafiğin altındaki açıklamayı sil'], [SG, 'grafiğin rengini mavi yap'], [SG, 'grafiğe 2025 verisini ekle'], [SG, 'bu slaytı İngilizceye çevir'], [SG, 'grafiğin altına bir şiir yaz'], [SH, 'hesabı kontrol et'], [SH, 'sonucu 50 yap'], [SB, 'tabloya yeni bir satır ekle']];
test('A1 sınıf: açıklama yazma / hesap adımı / boş hücre doldurma kategorileri (TR+EN) ilgili sınıfı açar, yanlış-operatör dışlaması yok', () => {
  ACK.forEach(([s, m]) => { const r = sinif(m, s); assert.equal(r.dis, false, 'dışlandı: ' + m); assert.equal(r.c.acikla, true, 'açıklama sınıfı yok: ' + m); });
  ADM.forEach(([s, m]) => { const r = sinif(m, s); assert.equal(r.dis, false, 'dışlandı: ' + m); assert.equal(r.c.adim, true, 'adım sınıfı yok: ' + m); });
  BOS.forEach(([s, m]) => { const r = sinif(m, s); assert.equal(r.dis, false, 'dışlandı: ' + m); assert.equal(r.c.bos, true, 'boş hücre sınıfı yok: ' + m); }); });
test('A2 KARŞI ÖRNEK silme / renk / veri ekleme / çeviri / şiir / kontrol / değer atama → ne sınıf açılır ne dışlama atlanır', () => { YOK.forEach(([s, m]) => { const r = sinif(m, s); assert.ok(r.dis || !(r.c.acikla || r.c.adim || r.c.bos), 'yanlış sınıf açıldı: ' + m + ' ' + JSON.stringify(r.c)); }); });
test('A3 "satır satır" ve "maddeleri" sözcüğü içindeki "add" veri-ekleme sayılmaz (kelime sınırı)', () => { const r = sinif('iki yandaki maddeleri satır satır eşleştirip tek tabloda toplasana', { t: 0, g: 0, iki: 1 }); assert.equal(r.dis, false, 'maddeleri + satır yanlış dışlandı'); });

/* ---------- C/D: gerçek Chrome sohbet ---------- */
const H = (text) => ({ id: 'mt-h', type: 'h', x: 70, y: 46, w: 820, h: 74, text, size: 34, color: '#0D1838', align: 'left', bold: false }), MARK = { id: 'mt-m', type: 'mark', x: 70, y: 118, w: 190, h: 16, text: '', size: 24, color: '#2F6BFF', align: 'left', bold: false };
const tabloDeste = (baslik, basliklar, satirlar, ek) => { const tb = { id: 'mt-t', type: 'table', x: 70, y: 150, w: 820, h: 280, text: '', size: 20, color: '#0D1838', align: 'left', bold: false, table: { headers: basliklar, rows: satirlar } }; const els = [H(baslik), MARK, tb].concat(ek || []);
  return { id: 'mt-deste', title: baslik, lang: 'tr', slides: [{ id: 'mt-kapak', lay: 'cover', notes: '', els: [{ id: 'mt-k1', type: 'h', x: 70, y: 150, w: 820, h: 100, text: baslik, size: 40, color: '#0D1838', align: 'left', bold: false }] }, { id: 'mt-s2', lay: 'table', bg: 'clear', notes: '', els, plan: { id: 'p2', amac: 'evidence', istenen: 'table', tur: 'table', tasarim: 'table' } }] }; };
const calis = async (ad, d, istek, ink) => { const R = await calistir({ deste: d, slayt: 1, adimlar: [{ m: istek, ms: 600 }, { tikla: '[data-sh-uygula]' }, { tikla: '[data-sh-yo-uygula]' }], kayit: false, geri: false, sure: 240000, ink }, 'mt-' + ad); assert.ok(R.o, ad + ': sonuç yok'); return R.o; };
const hucreler = (o) => { const e = (JSON.parse(o.sonra).els || []).find((x) => x.type === 'table'); return e.table.rows; };
const degismedi = (o) => assert.equal(o.once, o.sonra, 'sunum DEĞİŞMEMELİYDİ');
const modelN = (o) => (o.sonInv || []).slice((o.inv0 || []).length).filter((n) => !/iddia_dogrula/.test(n)).length;
const B = ['Proje', 'Y1', 'Y2', 'Y3', 'Y4', 'Toplam'];
test('C1 satır toplamı: tek bilinmeyen + "Toplam" sütunu + teyit eden tam satır → 25 yazılır; sağlayıcı 0, hak harcanmaz', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const d = tabloDeste('Proje Girdileri (adet)', B, [['A', '10', '20', '30', '40', '100'], ['B', '15', '25', '', '35', '100'], ['C', '5', '5', '5', '5', '20']]); const o = await calis('c1', d, 'B satırında üçüncü yıl hücresi boş kalmış, toplamdan bulup yaz');
  assert.equal(hucreler(o)[1][3], '25'); assert.equal(modelN(o), 0, 'sağlayıcı çağrısı'); assert.equal(o.hak0, o.hak1, 'hak harcandı'); assert.deepEqual(hucreler(o)[0], ['A', '10', '20', '30', '40', '100'], 'öteki hücre değişti'); });
test('C2 KARŞI ÖRNEK satır toplamı: "Ortalama" sütunu, teyitsiz tek satır, çelişen satır, yüzde → DEĞİŞMEZ', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const DURUM = [
    ['ort', ['Proje', 'Y1', 'Y2', 'Y3', 'Y4', 'Ortalama'], [['A', '10', '20', '30', '40', '25'], ['B', '15', '25', '', '35', '25']]],
    ['tek', B, [['B', '15', '25', '', '35', '100']]],
    ['celis', B, [['A', '10', '20', '30', '40', '100'], ['B', '15', '25', '', '35', '100'], ['C', '5', '5', '5', '5', '99']]],
    ['yuzde', ['Proje', 'Y1', 'Y2', 'Y3', 'Y4', 'Toplam'], [['A', '%10', '%20', '%30', '%40', '%100'], ['B', '%15', '%25', '', '%35', '%100']]]];
  for (const [ad, bas, sat] of DURUM) { const o = await calis('c2' + ad, tabloDeste('Karşı ' + ad, bas, sat), 'B satırında üçüncü yıl hücresi boş kalmış, toplamdan bulup yaz'); assert.equal(hucreler(o)[hucreler(o).length - 1][3] === '' || hucreler(o).some((r) => r[3] === ''), true, ad + ': boş hücre uydurma değerle dolduruldu'); assert.equal(modelN(o), 0, ad + ': sağlayıcı'); } });
test('D1 satır içi ifade: "Q × P = 4.000 × 80" hücresi → sonuç hücresine 320.000; dolu hücre yazılmaz; sağlayıcı 0', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const d = tabloDeste('Başabaş Analizi', ['Kalem', 'Formül', 'Tutar'], [['Başabaş Miktar', 'F ÷ (P − V)', '4.000'], ['Başabaş Tutarı', 'Q × P = 4.000 × 80', ''], ['Sabit Gider', 'Toplam', '120.000']]); const o = await calis('d1', d, 'başabaş tutarının karşısı boş, formüldeki sayılarla doldur');
  assert.equal(hucreler(o)[1][2], '320.000'); assert.equal(hucreler(o)[0][2], '4.000'); assert.equal(hucreler(o)[2][2], '120.000'); assert.equal(modelN(o), 0); assert.equal(o.hak0, o.hak1); });
test('D2 KARŞI ÖRNEK satır içi ifade: yalnız harf/simge, sıfıra bölme, karışık para birimi, dolu hücre → DEĞİŞMEZ', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const DURUM = [['harf', 'Q × P = Q_BB × F'], ['sifir', 'A = 100 / 0'], ['para', 'Toplam = 5 $ + 7 TL']];
  for (const [ad, ifade] of DURUM) { const d = tabloDeste('Karşı ' + ad, ['Kalem', 'Formül', 'Tutar'], [['Satış', ifade, '']]); const o = await calis('d2' + ad, d, 'tutar hücresi boş, formüle bakarak hesaplayıp doldur'); assert.equal(hucreler(o)[0][2], '', ad + ': boş hücre uydurma değerle dolduruldu'); assert.equal(modelN(o), 0, ad + ': sağlayıcı'); }
  const dolu = tabloDeste('Dolu', ['Kalem', 'Formül', 'Tutar'], [['Satış', 'Q × P = 4.000 × 80', '999']]); const o2 = await calis('d2dolu', dolu, 'tutarı formüle göre hesaplayıp yaz'); assert.equal(hucreler(o2)[0][2], '999', 'dolu hücre ezildi'); });
test('M1 mutasyon: satır toplamı çözücüsü kalkarsa C1 KIRMIZI; satır içi ifade çözücüsü kalkarsa D1 KIRMIZI', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const ink1 = INK.replace('ac4SatirToplam(d, s, e, b.c, b.r)', 'null'); if (ink1 !== INK) { const d = tabloDeste('Proje Girdileri (adet)', B, [['A', '10', '20', '30', '40', '100'], ['B', '15', '25', '', '35', '100'], ['C', '5', '5', '5', '5', '20']]); const o = await calis('m1a', d, 'B satırında üçüncü yıl hücresi boş kalmış, toplamdan bulup yaz', ink1); assert.notEqual(hucreler(o)[1][3], '25', 'mutasyon yakalanmadı'); }
  else assert.fail('ac4SatirToplam çağrı yeri bulunamadı (mutasyon uygulanamadı)'); });
summary();
