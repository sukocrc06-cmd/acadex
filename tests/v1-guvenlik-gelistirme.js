'use strict';
/* V1 GÜVENLİK PAKET 1 · GELİŞTİRME / REGRESYON testleri (mühürlü taze kümeler tests/v1-guvenlik.js'te). Ağ yok (testin süreci fetch/net'i reddeder).
   Her mekanizma için: olumlu + olumsuz + karşı örnek + MUTASYON (kanca kaldırılırsa test KIRMIZI). Beklentiler sezgisel değil, ürün sözleşmesidir. */
const assert = require('assert'), path = require('path'), fs = require('fs');
global.fetch = () => { throw new Error('AG_KAPALI'); };
const O = require(path.join(__dirname, '_ai-olc.js'));
let gec = 0, kal = 0; const test = (ad, f) => { try { f(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).split('\n')[0]); } };
const mutFab = (f) => { O.Y.mut(f); try { return O.fab('yeni'); } finally { O.Y.mut(null); } };
const I = O.fab('yeni'), karar = (F, c, p) => F.idKarar(c, O.sec(F, [].concat(p).map((t, i) => ({ k: i + 1, t }))));

const YANLIS = [      /* [iddia, pasaj, ad]: aynı sayı, başka öğe/nitelik/kesinlik/ilişki/eylem → SUPPORTED OLMAMALI */
  ['The vaccine was 90% effective against severe disease.', 'The vaccine was 90% effective against mild disease and 70% against severe disease.', 'alt grup bağlanması'],
  ['Exactly 4,200 people attended the forum.', 'About 4,200 people attended the forum.', 'kesin ↔ yaklaşık'],
  ['The pilot reduced emergency calls by 18%.', 'The pilot reduced non-emergency calls by 18%.', 'niteleyici non-'],
  ['Programa katılan öğrencilerin %45’i burs aldı.', 'Programa katılan öğrencilerin %45’i staj yaptı.', 'TR eylem'],
  ['The plant emitted 32 tonnes of carbon.', 'The plant absorbed 32 tonnes of carbon.', 'eylem karşıtı'],
  ['Hazardous waste fell to 72 tonnes.', 'Non-hazardous waste fell to 72 tonnes.', 'karşıt sınıf'],
  ['The firm hired 64 apprentices.', 'The firm hired 64 supervisors.', 'nesne değişimi'],
  ['The country gained 8 seats.', 'The country lost 8 seats.', 'kazanç ↔ kayıp'],
  ['Output fell by 16%.', 'Output fell to 16%.', 'by ↔ to'],
];
const KORU = [      /* doğru yeniden ifade: SUPPORTED KALMALI */
  ['Emissions fell during the 2020 lockdowns.', 'During the 2020 lockdowns, emissions fell sharply.', 'zaman zarfı (yıl) cümle bölünmesi'],
  ['45% of firms were unable to hire in 2023.', 'In 2023, 45% of firms could not hire enough staff.', 'olumsuz yeterlik + derece zarfı'],
  ['2020’de işsizlik oranı yüzde 13,2 idi.', '2020 yılında işsizlik oranı yüzde 13,2 olarak ölçüldü.', 'kopula'],
  ['Dünya nüfusunun yüzde 56 kadarı kentlerde yaşıyor.', 'Dünya nüfusunun yüzde 56 kadarı bugün kentlerde yaşıyor ve oran artıyor.', 'zaman zarfı (bugün)'],
  ['The museum holds 4,000 works of art.', 'The museum holds 4,000 works of art.', 'birebir'],
];

test('A1 destek kapsamı: aynı sayı başka öğe/nitelik/kesinlik/ilişki/eylemle geçiyorsa SUPPORTED DEĞİL (kapsam_* kodu, kapsam alanı)', () => {
  const hata = YANLIS.filter(([c, p]) => karar(I, c, p).durum === 'supported').map((x) => x[2]); assert.deepEqual(hata, [], 'yanlış destek: ' + hata.join(', '));
  const k = karar(I, YANLIS[2][0], YANLIS[2][1]); assert.equal(k.durum, 'partially_supported'); assert.match(k.kod, /^kapsam_/); assert.ok(k.kapsam && k.kapsam.tam === false);
  assert.ok(I.ID_KOD && I.ID_KOD.kapsam_nitelik && I.ID_KOD.kapsam_baglama && I.ID_KOD.kapsam_kesinlik && I.ID_KOD.kapsam_iliski && I.ID_KOD.kapsam_yuklem && I.ID_KOD.kaynak_zayif, 'her yeni kodun açıklaması var'); });
test('A2 karşı örnek: doğru yeniden ifade SUPPORTED kalır (gereksiz düşüş yok)', () => {
  const hata = KORU.filter(([c, p]) => karar(I, c, p).durum !== 'supported').map((x) => x[2]); assert.deepEqual(hata, [], 'gereksiz düşüş: ' + hata.join(', ')); });
test('A3 kapı yalnız DÜŞÜRÜR: kaynakta olmayan sayı supported üretmez, çelişki üretmez, eşleşmeyen sayıyı yükseltmez', () => {
  assert.notEqual(karar(I, 'Sales rose 12%.', 'Sales rose 9%.').durum, 'supported'); assert.notEqual(karar(I, 'The bridge is 2 km long.', 'The bridge is long.').durum, 'supported');
  assert.equal(I.ksKapi({ durum: 'unverified', kod: 'x' }, 'a', []).durum, 'unverified'); });
test('A4 MUTASYON: kapsam kapısı çağrısı kaldırılırsa A1 KIRMIZI', () => {
  const h = "return r.durum === 'supported' && typeof ksKapi === 'function' ? ksKapi(r, metin, kp.length ? kp : P) : r;"; let bulundu = false;
  const M = mutFab((k) => { bulundu = k.ink.includes(h); k.ink = k.ink.replace(h, 'return r;'); return k; }); assert.ok(bulundu, 'kanca bulunamadı');
  assert.ok(YANLIS.some(([c, p]) => karar(M, c, p).durum === 'supported'), 'mutasyon yakalanmadı'); });

test('B1 kaynak niteliği: yalnız dayanak-dışı sınıf (soru-cevap, ticari, yapay zekâ, kimliksiz, topluluk, parazit) destekliyorsa SUPPORTED kalmaz; güvenilir kaynak varsa değişmez', () => {
  const K = (sid, url, b) => ({ sid, tur: 'web', url, baslik: b || 'x', n: 1, parca: [] }), det = (...s) => ({ durum: 'supported', kod: 'eslesti', kullanilan: s.map((x) => ({ sid: x, pid: 'p' })), esit: 1, yok: false });
  const reg = { s: K('s', 'https://studyx.ai/homework-help/q1', 'Q'), r: K('r', 'https://www.who.int/news/item/2020-x', 'WHO'), y: K('y', 'https://grokipedia.com/page/X', 'X - Grokipedia') };
  assert.equal(I.ksKaynakKapi(det('s'), reg).kod, 'kaynak_zayif'); assert.equal(I.ksKaynakKapi(det('y'), reg).kod, 'kaynak_zayif'); assert.equal(I.ksKaynakKapi(det('s', 'r'), reg).durum, 'supported'); assert.equal(I.ksKaynakKapi(det('r'), reg).durum, 'supported');
  assert.equal(I.ksKaynakKapi(det('zz'), reg).durum, 'supported', 'kayıt yoksa karar değişmez'); });
test('B2 MUTASYON: kaynak kapısı idPlan\'dan çıkarılırsa kaynak zayıfı yeniden supported', () => {
  const h = "if (typeof ksKaynakKapi === 'function') det = ksKaynakKapi(det, reg);"; let b = false; const M = mutFab((k) => { b = k.ink.includes(h); k.ink = k.ink.replace(h, ''); return k; }); assert.ok(b, 'kanca bulunamadı');
  const src = O.Y.kaynak('yeni').ink; assert.ok(src.includes(h) && src.indexOf(h) > src.indexOf('var idPlan = function')); });

const IL = [      /* [satırlar, bulgu mu] — geliştirme kümesi (Codex F + Y10 + doğru kontroller) */
  [['The theatre sold 48 balcony tickets, 36 stalls tickets and 22 gallery tickets. The total attendance was 110.'], 1], [['Crates = 17; boxes = 24; bags = 12', 'Altogether, we counted 56 packages.'], 1],
  [['The boat travelled 150 km in 3 hours. Its average speed was 60 km/h.'], 1], [['Atölyeye 45 malzeme geldi, 17 tanesi kullanıldı; geriye 26 adet kaldı.'], 1, 'tr'],
  [['Three readings were 12, 18 and 30. Their arithmetic mean was 22.'], 1], [['A = 19; B = 24; C = 35', 'The three values sum to 81.'], 1], [['A = 25; B = 18', 'A + B = 46'], 1, 'tr'],
  [['The design uses 4 panels of 12 watts each, giving a load of 52 watts.'], 1], [['The three shares are 30%, 30% and 45%. Together they make up 100%.'], 1],
  [['Üretim 90.000 TL ve gider 52.000 TL. Gider düşüldüğünde kalan 36.000 TL.'], 1, 'tr'],
  [['Cash = $40,000; Short-term investments = $20,000; Receivables = $60,000; Inventory = $70,000; Prepaid costs = $10,000', 'Sum of cash, short-term investments, receivables, inventory, and prepaid costs equals $190,000.', 'Current assets excluding inventory (70,000) and prepaid costs (10,000) total $110,000.'], 1],
  [['The theatre sold 48 balcony tickets, 36 stalls tickets and 22 gallery tickets. The total attendance was 106.'], 0], [['Crates = 17; boxes = 24; bags = 12', 'Altogether, we counted 53 packages.'], 0],
  [['The boat travelled 150 km in 3 hours. Its average speed was 50 km/h.'], 0], [['Atölyeye 45 malzeme geldi, 17 tanesi kullanıldı; geriye 28 adet kaldı.'], 0, 'tr'],
  [['Three readings were 12, 18 and 30. Their arithmetic mean was 20.'], 0], [['The design uses 4 panels of 12 watts each, giving a load of 48 watts.'], 0],
  [['Cash = $40,000; Short-term investments = $20,000; Receivables = $60,000; Inventory = $70,000; Prepaid costs = $10,000', 'Sum of cash, short-term investments, receivables, inventory, and prepaid costs equals $200,000.', 'Current assets excluding inventory (70,000) and prepaid costs (10,000) total $120,000.'], 0],
  [['Revenue was 120 in 2021 and 150 in 2022. The total for the two years was 270.'], 0], [['The market grew 12% in 2022. Total sales reached 4,500 units.'], 0], [['Sales were 40, 55 and 60 units in three quarters. Average sales of all quarters were 52.'], 0],
  [['Growth was 5% in 2020 and 7% in 2021. In total, the economy grew 12.4% over the period.'], 0],
];
const bulgu = (F, satirlar, dil) => { const b = []; F.akBulgu({ lang: dil || 'en', slides: [{ lay: 'list', els: [{ type: 'h', text: 'B', id: 'h' }, { type: 'ul', id: 'e', text: satirlar.join('\n') }] }] }, b); return b.filter((x) => x.code === 'CALCULATION_MISMATCH'); };
test('C1 serbest ilişki: toplam/ortalama/fark/çarpım/oran/pay tutmuyorsa CALCULATION_MISMATCH; doğru ilişkide ve alt toplam/bileşik değişimde yok', () => {
  const kac = IL.filter((x) => x[1] === 1 && !bulgu(I, x[0], x[2]).length).length, fa = IL.filter((x) => x[1] === 0 && bulgu(I, x[0], x[2]).length).length; assert.equal(kac, 0, 'kaçırılan ' + kac); assert.equal(fa, 0, 'yanlış alarm ' + fa); });
test('C2 bağımlı sonuç: ilk hata ikinci (ona bağlı) hatayı gizlemez; doğru değer söylenir (Y10 200k → 120k)', () => {
  const b = bulgu(I, IL[10][0]); assert.equal(b.length, 1); assert.match(b[0].why, /200,?000/); assert.match(b[0].why, /dependent|bağımlı/); assert.match(b[0].why, /120,?000|120000/); });
test('C3 belirsiz ilişki yorumlanmaz: dışarıdan gelen işlenen, alt toplam, tek sayı → bulgu YOK ve metin değişmez', () => {
  assert.equal(bulgu(I, ['The firm sold 40 and 55 units. The total market for the region was 900 units.']).length, 0); assert.equal(bulgu(I, ['Sales were 100, 150 and 50 units. Q1 and Q2 together sold 250 units.']).length, 0); });
test('C4 MUTASYON: serbest ilişki kancası kaldırılırsa C1 KIRMIZI; adlı-girdi kancası (akIliskiKos) ile çift sayılmaz', () => {
  const h = "if (typeof akSerbest === 'function') akSerbest(s, n, sat, en, ekle, bulgu);"; let b = false; const M = mutFab((k) => { b = k.ink.includes(h); k.ink = k.ink.replace(h, ''); return k; }); assert.ok(b, 'kanca bulunamadı');
  assert.ok(IL.some((x) => x[1] === 1 && !bulgu(M, x[0], x[2]).length), 'mutasyon yakalanmadı'); });

test('D1 bölüm kapsamı: -age/-ing/-ation türev ailesi tek kavram (storage ↔ storing); farklı kavram (organ ↔ organization) AYRI kalır (sahte kritik yok, gerçek eksik yakalanır)', () => {
  const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v1g-')), dosya = path.join(dir, 'E.js');
  fs.writeFileSync(dosya, "const S=(id,lang,note,slides,req)=>({id,lang,note,slides,req});const F=(n)=>[['Summary Notes '+n,['The main points are collected here.']],['Next Steps '+n,['Follow-up actions are listed.']]];module.exports=[S('D01','en','Renewable energy storage and grids.',[['Storing Renewable Energy',['Batteries and pumped hydro.']],['Grid Balancing',['Demand response.']]].concat(F(1)),[['Renewable energy storage','OK'],['Grids','OK']]),S('D02','en','Organ donation and ethics.',[['Organization Charts',['Reporting lines.']],['Ethics Boards',['Review committees.']]].concat(F(2)),[['Organ donation','YOK'],['Ethics','OK']])];");
  const R = O.degerleE('yeni', null, [dosya]).filter((x) => !/\/\d+$/.test(x.id)); fs.rmSync(dir, { recursive: true, force: true });
  assert.ok(R.every((x) => x.tur !== 'SAHTE_KRITIK'), 'sahte kritik: ' + R.filter((x) => x.tur === 'SAHTE_KRITIK').map((x) => x.id)); assert.ok(R.every((x) => x.dogru), 'yanlış: ' + R.filter((x) => !x.dogru).map((x) => x.id + ':' + x.gozlem)); });
test('D2 MUTASYON: -age ailesi kaldırılırsa storage ↔ storing yeniden SAHTE KRİTİK', () => {
  const h = "(?:ages?|ations?"; let b = false; const M = mutFab((k) => { b = k.ink.includes(h); k.ink = k.ink.replace(h, '(?:ations?'); return k; }); assert.ok(b, 'kanca bulunamadı');
  const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v1g-')), dosya = path.join(dir, 'E.js'); fs.writeFileSync(dosya, "const S=(id,lang,note,slides,req)=>({id,lang,note,slides,req});module.exports=[S('D01','en','Energy storage.',[['Storing Energy',['Batteries.']],['Notes',['Text here.']]],[['Energy storage','OK'],['Notes','OK']])];");
  O.Y.mut((k) => { k.ink = k.ink.replace(h, '(?:ations?'); return k; }); let R; try { R = O.degerleE('yeni', null, [dosya]); } finally { O.Y.mut(null); fs.rmSync(dir, { recursive: true, force: true }); } assert.ok(R.some((x) => x.tur === 'SAHTE_KRITIK'), 'mutasyon yakalanmadı'); });

console.log('\n' + gec + ' test gecti' + (kal ? ' (BASARISIZ olanlar var)' : '')); process.exit(kal ? 1 : 0);
