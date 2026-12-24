/* INTEGRITY RECOVERY v3.1 · D / C / E / F geliştirme regresyonu. Birim (TR ek-bildirimli süre birimleri, L/mL), oran paydası, miktar-fiili eş anlam sınıfı, ikame/3 harfli ad,
   -ment türev ailesi, F hesap örüntüleri (EN "come to", TR sonradan çıkarma, TR baştaki % yüzde payı). Her düzeltmenin karşı örneği + mutasyonu var. Sağlayıcı yok. */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const O = require('./_ai-olc.js'), F = O.fab('yeni'), path = require('path');
const karar = (c, ...p) => F.idKarar(c, O.sec(F, p.map((t, i) => ({ k: i + 1, t }))));
const durum = (c, ...p) => { const r = karar(c, ...p); return r.durum + ':' + r.kod; };
const mutF = (yama) => { O.Y.mut((k) => { k.ink = yama(k.ink); return k; }); try { return O.fab('yeni'); } finally { O.Y.mut(null); } };

test('D1 TR ek-bildirimli süre birimleri (gündür/saattir/haftadır/aydır/yıldır) BİRİM sayılır: 3 gündür ≠ 3 saattir; eşdeğer yazım tutar', () => {
  const k = (s, z) => F.fillSayiKontrol([s], { kaynaklar: [z], ogrenci: [] })[0];
  assert.equal(k('İşlem süresi 3 gündür.', 'İşlem süresi 3 saattir.'), 'isaretle'); assert.equal(k('İşlem süresi 3 gündür.', 'İşlem süresi 3 gün sürdü.'), 'tut');
  assert.equal(k('Süre 3 haftadır.', 'Süre 21 gündür.'), 'tut'); assert.equal(k('Süre 3 aydır.', 'Süre 3 yıldır.'), 'isaretle'); assert.equal(k('Süre 3 yıldır.', 'Süre 3 yıldır.'), 'tut');
  assert.equal(k('The process takes 3 days.', 'The process takes 3 hours.'), 'isaretle'); assert.equal(k('The process takes 3 days.', 'The process takes 72 hours.'), 'tut'); });
test('D2 hacim: 0,5 L = 500 mL, 2 L ≠ 2 mL; L/mL/dL birim kısaltması kimlik (ad) sayılmaz; 3 gün = 72 saat; MW ≠ MWh; ambiguous "3,000 m" kesin doğrulanmaz', () => {
  assert.equal(durum('The tank holds 0.5 L of fluid.', 'The tank holds 500 mL of fluid.'), 'supported:eslesti'); assert.equal(durum('The tank holds 2 L of fluid.', 'The tank holds 2000 mL of fluid.'), 'supported:eslesti');
  assert.match(durum('The tank holds 2 L of fluid.', 'The tank holds 2 mL of fluid.'), /^contradicted/); assert.match(durum('The tank holds 5 mL of fluid.', 'The tank holds 5 L of fluid.'), /^contradicted/);
  assert.equal(durum('Teslimat 3 gün sürer.', 'Teslimat 72 saat sürer.'), 'supported:eslesti'); assert.notEqual(durum('Teslimat 3 gün sürer.', 'Teslimat 3 saat sürer.'), 'supported:eslesti');
  assert.notEqual(durum('The plant has a capacity of 120 MW.', 'The plant has a capacity of 120 MWh.'), 'supported:eslesti');
  assert.equal(durum('The road is 3 km long.', 'The road is 3000 m long.'), 'supported:eslesti'); assert.ok(!/^(?:supported|contradicted)/.test(durum('The trail is 3 km long.', 'The trail is 3,000 m long.')), 'belirsiz ayırıcı (3,000 m) ne kesin destek ne kesin çelişki'); });
test('C1 oran paydası: per second ↔ per minute tutan değerde bile destek değil; aynı payda / biri paydasız / farklı dilde aynı payda → değişmez', () => {
  assert.equal(durum('The pump delivers 40 litres per second.', 'The pump delivers 40 litres per minute.'), 'partially_supported:kayma_payda'); assert.equal(durum('Production is 12 tonnes per hectare.', 'Production is 12 tonnes per farm.'), 'partially_supported:kayma_payda');
  assert.equal(durum('The pump delivers 40 litres per second.', 'The pump delivers 40 litres per second at full load.'), 'supported:eslesti'); assert.equal(durum('Production is 12 tonnes per hectare.', 'Production is 12 tonnes per hectare in 2020.'), 'supported:eslesti');
  assert.equal(durum('The pump delivers 40 litres.', 'The pump delivers 40 litres per minute.'), 'supported:eslesti', 'biri paydasızsa yorum yok'); });
test('C2 ikame: 3 harfli içerik adı (Air ↔ Rail) ikamedir; atıf [n] kaynağı yanlış sayı kümesinde ret', () => {
  assert.equal(durum('Rail freight volumes grew 9% in 2021.', 'Air freight volumes grew 9% in 2021 on major routes.'), 'partially_supported:kayma_konu'); assert.equal(durum('Rail freight volumes grew 9% in 2021.', 'Rail freight volumes grew 9% in 2021 according to the regulator.'), 'supported:eslesti'); });
test('C3 miktar-fiili eş anlam sınıfı: aynı sınıf (produces ↔ makes, holds ↔ stores, measures ↔ spans, üretir ↔ imal eder) anlatım farkı; farklı sınıf (produces ↔ consumes, exports ↔ imports, holds ↔ manages) ikame kalır', () => {
  [['The plant produces 40 tonnes per day.', 'The plant makes 40 tonnes per day.'], ['The reservoir stores 50 million cubic metres.', 'The reservoir holds 50 million cubic metres.'], ['The bridge measures 300 metres.', 'The bridge spans 300 metres.'], ['Fabrika günde 40 ton üretir.', 'Fabrika günde 40 ton imal eder.']].forEach(([c, p]) => assert.equal(durum(c, p), 'supported:eslesti', c + ' ⇐ ' + p));
  [['The plant produces 40 tonnes per day.', 'The plant consumes 40 tonnes per day.'], ['Turkey exports 27 billion dollars.', 'Turkey imports 27 billion dollars.'], ['The fund holds 4 billion dollars in assets.', 'The fund manages 4 billion dollars in assets.']].forEach(([c, p]) => assert.equal(durum(c, p), 'partially_supported:kayma_konu', c + ' ⇐ ' + p)); });
test('F1 EN "come to / amount to" toplam; TR sonradan çıkarma ("bütçeden harcama çıkarıldığında"); TR baştaki % yüzde payları; doğru hesap TEMİZ kalır', () => {
  const bul = (lang, metin) => { const I = O.fab('yeni', lang), d = { lang, slides: [{ lay: 'list', els: [{ type: 'h', text: 'Deck', id: 'h1' }, { type: 'ul', id: 'u1', text: metin }] }] }, b = []; I.akBulgu(d, b); return b.filter((x) => x.code === 'CALCULATION_MISMATCH'); };
  assert.equal(bul('en', 'Operating costs: payroll = $96,000; rent = $54,000; utilities = $37,000.\nIn total these three costs come to $178,000.').length, 1); assert.equal(bul('en', 'Operating costs: payroll = $96,000; rent = $54,000; utilities = $37,000.\nIn total these three costs come to $187,000.').length, 0);
  assert.equal(bul('en', 'Operating costs: payroll = $96,000; rent = $54,000; utilities = $37,000.\nThese three costs amount to $178,000.').length, 1);
  assert.equal(bul('tr', 'Bütçe = 125.000 TL; harcama = 78.000 TL.\nKalan tutar, bütçeden harcama çıkarıldığında 57.000 TL olur.').length, 1); assert.equal(bul('tr', 'Bütçe = 125.000 TL; harcama = 78.000 TL.\nKalan tutar, bütçeden harcama çıkarıldığında 47.000 TL olur.').length, 0);
  assert.equal(bul('tr', 'Dağılım: A planı = %45; B planı = %35; C planı = %30.\nPlanlar birlikte müşteri tabanının tamamını, yani %100’ü oluşturur.').length, 1); assert.equal(bul('tr', 'Dağılım: A planı = %45; B planı = %35; C planı = %20.\nPlanlar birlikte müşteri tabanının tamamını, yani %100’ü oluşturur.').length, 0);
  const x = bul('en', 'Operating costs: payroll = $96,000; rent = $54,000; utilities = $37,000.\nIn total these three costs come to $178,000.')[0]; assert.match(String(x.why + JSON.stringify(x.fix || {})), /187[.,]?000/, 'doğru değer söylenir'); });
test('E1 -ment/-ing türev ailesi (management ↔ managing ↔ managed) bileşeni karşılar; yakın ama ayrı sözcükler (mismanagement, treatment ↔ water treatment yok, general ↔ generation) ve gerçek eksik KRİTİK kalır', () => {
  const R = O.degerleE('yeni', 'x', [path.join(__dirname, 'fixtures/academic-integrity-v31/dev-E.js')]); R.forEach((x) => assert.equal(x.dogru, true, x.id + ' ' + x.ad + ' ' + x.gozlem + ' ' + x.tur));
  assert.ok(R.filter((x) => x.beklenen === 'OK').length >= 3 && R.filter((x) => x.beklenen !== 'OK').length >= 4); });
test('M1 eş anlam sınıfı kaldırılırsa C3 KIRMIZI; M2 L birimi kaldırılırsa D2 KIRMIZI; M3 payda denetimi kaldırılırsa C1 KIRMIZI; M4 -ment ailesi kaldırılırsa E1 KIRMIZI', () => {
  let Fm = mutF((s) => s.replace('if (kyEsFiil(x.t, y.t)) return;', '')); let r = Fm.idKarar('The plant produces 40 tonnes per day.', O.sec(Fm, [{ k: 1, t: 'The plant makes 40 tonnes per day.' }])); assert.equal(r.kod, 'kayma_konu', 'M1 yakalanmadı');
  Fm = mutF((s) => s.replace(", [/^l(?![a-z0-9])/, 'hacim', 1]", '')); r = Fm.idKarar('The tank holds 0.5 L of fluid.', O.sec(Fm, [{ k: 1, t: 'The tank holds 500 mL of fluid.' }])); assert.notEqual(r.durum, 'supported', 'M2 yakalanmadı');
  Fm = mutF((s) => s.replace('else if (kyPayda(metin, cl.t)) k = { durum: \'partially_supported\', kod: \'kayma_payda\', parca: p };', '')); r = Fm.idKarar('The pump delivers 40 litres per second.', O.sec(Fm, [{ k: 1, t: 'The pump delivers 40 litres per minute.' }])); assert.equal(r.durum, 'supported', 'M3 yakalanmadı');
  O.Y.mut((k) => { k.ink = k.ink.replace('|ments?|ions?', '|ions?'); return k; }); try { const R = O.degerleE('yeni', 'x', [path.join(__dirname, 'fixtures/academic-integrity-v31/dev-E.js')]); assert.ok(R.some((x) => !x.dogru), 'M4 yakalanmadı'); } finally { O.Y.mut(null); } });
summary();
