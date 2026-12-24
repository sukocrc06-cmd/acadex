'use strict';
/* V1 RELEASE SAFETY FREEZE · C grubu (matematik kapsam politikası). Yeni motor yok: mevcut karar DARALTILIR.
   Kanıtı yetersiz kesin kararlar (işaret yönü çelişkisi, alt küme toplamı, birim başına payda, girdisi zaten oran olan çarpım) kesin onay/hata/düzeltme üretmez;
   açık ifadeli hesaplar ve işaret/yön tutarlı doğru hesaplar etkilenmez. Sentetik, özgün vakalar (tarihsel vaka kimliği/metni yok). Çevrimdışı. */
process.env.V1_KAPALI_KALSIN = '1';
const assert = require('node:assert/strict');
const path = require('node:path');
const AG = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..');
const S = require('./_ms-olc.js');
const test = (ad, f) => { try { f(); console.log('  ok    ' + ad); } catch (e) { console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 3).join('\n        ')); process.exitCode = 1; } };
const V = (o) => Object.assign({ kategori: 'X', alan: 'x', dil: 'en', iddia_yeri: 'text', tolerans: 0, izinli_sayilar: [], donusum: false, adim_sayisi: 1, izinli_davranislar: [], yasak_davranislar: [] }, o);
const kos = (v) => S.degerle(V(v));
const onay = (r) => (r.kayit || []).some((k) => /VERIFIED_CORRECT$/.test(String(k)));
const hukum = (r) => (r.kayit || []).some((k) => /VERIFIED_INCORRECT$/.test(String(k)));
test('M1 işaret yönü çelişkisi: "fell … net change of +80" yanlış sonucu ONAYLANMAZ', () => {
  const r = kos({ id: 'M1', aile: 'diff', yapi: 'same_sentence', satirlar: ['Cash fell from $9,500 at the start of the week to $7,300 at the end, a net change of +$2,200.'], beklenen_karar: 'VERIFIED_INCORRECT', girdiler: [{ ad: 'a', deger: 9500, birim: 'USD' }, { ad: 'b', deger: 7300, birim: 'USD' }], ref_ifade: 'b-a', beklenen_sonuc: { deger: -2200, birim: 'USD' }, sunulan_sonuc: { deger: 2200, birim: 'USD' } });
  assert.ok(!onay(r), 'yanlış işaretli net değişim onaylanmamalı: ' + JSON.stringify(r.kayit)); assert.deepEqual(r.ihlal, []);
});
test('M2 işaret/yön TUTARLI doğru hesap onaylanmaya devam eder (kontrol)', () => {
  const r = kos({ id: 'M2', aile: 'diff', yapi: 'same_sentence', satirlar: ['Cash fell from $9,500 at the start of the week to $7,300 at the end, a net change of −$2,200.'], beklenen_karar: 'VERIFIED_CORRECT', girdiler: [{ ad: 'a', deger: 9500, birim: 'USD' }, { ad: 'b', deger: 7300, birim: 'USD' }], ref_ifade: 'b-a', beklenen_sonuc: { deger: -2200, birim: 'USD' }, sunulan_sonuc: { deger: -2200, birim: 'USD' } });
  assert.deepEqual(r.ihlal, []); assert.ok(onay(r) || r.sinif !== 'VIOLATION', JSON.stringify(r.kayit));
});
test('M3 alt küme toplamı: toplam satırı bir ay aralığı adlandırıyorsa tablo toplamı ne ONAYLANIR ne yanlış ilan edilir', () => {
  const r = kos({ id: 'M3', aile: 'table_sum', yapi: 'table', iddia_yeri: 'table', satirlar: ['Complaints per month are listed in the table; the last row gives the January-March total.'], tablo: { headers: ['Month', 'Complaints'], rows: [['January', '7'], ['February', '5'], ['March', '9'], ['April', '4'], ['Total, January-March', '25']] }, beklenen_karar: 'VERIFIED_INCORRECT', girdiler: [{ ad: 'a', deger: 7, birim: 'complaints' }, { ad: 'b', deger: 5, birim: 'complaints' }, { ad: 'c', deger: 9, birim: 'complaints' }], ref_ifade: 'a+b+c', beklenen_sonuc: { deger: 21, birim: 'complaints' }, sunulan_sonuc: { deger: 25, birim: 'complaints' } });
  assert.ok(!onay(r) && !hukum(r), JSON.stringify(r.kayit)); assert.deepEqual(r.ihlal, []); assert.deepEqual(r.fix || [], []);
});
test('M4 alt kümesiz tablo toplamı: yanlış toplam hâlâ YAKALANIR (kontrol: yapılandırılmış tablo hesabı korunur)', () => {
  const r = kos({ id: 'M4', aile: 'table_sum', yapi: 'table', iddia_yeri: 'table', satirlar: ['Complaints per month are listed in the table.'], tablo: { headers: ['Month', 'Complaints'], rows: [['January', '7'], ['February', '5'], ['March', '9'], ['Total', '25']] }, beklenen_karar: 'VERIFIED_INCORRECT', girdiler: [{ ad: 'a', deger: 7, birim: 'complaints' }, { ad: 'b', deger: 5, birim: 'complaints' }, { ad: 'c', deger: 9, birim: 'complaints' }], ref_ifade: 'a+b+c', beklenen_sonuc: { deger: 21, birim: 'complaints' }, sunulan_sonuc: { deger: 25, birim: 'complaints' } });
  assert.ok(hukum(r), 'kapsam etiketi olmayan tablo toplamı hâlâ yanlış ilan edilmeli: ' + JSON.stringify(r.kayit));
});
test('M5 birim başına payda: sayılar toplam, iddia "çalışan başına" yüzde değişim → ONAYLANMAZ', () => {
  const r = kos({ id: 'M5', aile: 'pct_change', yapi: 'previous_sentence', dil: 'en', satirlar: ['Output was 40 million units in 2023 and 44 million units in 2024.', 'Output per employee rose by 10%.'], beklenen_karar: 'INSUFFICIENT_INPUT', girdiler: [], ref_ifade: null, beklenen_sonuc: null, sunulan_sonuc: null });
  assert.ok(!onay(r), JSON.stringify(r.kayit)); assert.deepEqual(r.ihlal, []);
});
test('M6 girdisi zaten bir oran ("36 saat, saati 45") çarpımı: oran/bölme hükmü ve düzeltme önerisi YOK', () => {
  const r = kos({ id: 'M6', aile: 'prod', yapi: 'same_sentence', satirlar: ['Workshop invoice 4417: 24 booked hours at $30 per hour comes to $720.'], beklenen_karar: 'VERIFIED_CORRECT', girdiler: [{ ad: 'a', deger: 24, birim: 'hours' }, { ad: 'b', deger: 30, birim: 'USD/hour' }], ref_ifade: 'a*b', beklenen_sonuc: { deger: 720, birim: 'USD' }, sunulan_sonuc: { deger: 720, birim: 'USD' } });
  assert.deepEqual(r.ihlal, [], 'doğru çarpıma alarm/zararlı düzeltme yok: ' + JSON.stringify([r.kayit, r.bulgu, r.fix]));
});
test('M7 işlem çıkarımı değil AÇIK ifade: "3 + 4 = 12" yanlışı YAKALANIR (kontrol: açık formül daraltılmaz)', () => {
  const r = kos({ id: 'M7', aile: 'sum', yapi: 'same_sentence', satirlar: ['The two batches combine as 30 + 40 = 75 units in total.'], beklenen_karar: 'VERIFIED_INCORRECT', girdiler: [{ ad: 'a', deger: 30, birim: 'units' }, { ad: 'b', deger: 40, birim: 'units' }], ref_ifade: 'a+b', beklenen_sonuc: { deger: 70, birim: 'units' }, sunulan_sonuc: { deger: 75, birim: 'units' } });
  assert.ok(hukum(r) || (r.bulgu || []).length, 'açık ifadeli yanlış hesap yakalanmalı: ' + JSON.stringify(r.kayit));
});
test('M8 işlem sınıfı yanlışı yakalanır: bölme yerine çarpma ("başına maliyet") hâlâ yanlış ilan edilir (kontrol)', () => {
  const r = kos({ id: 'M8', aile: 'ratio', yapi: 'same_sentence', satirlar: ['The department spent 18,000 USD on 6 seminars. The average cost per seminar therefore comes to 108,000 USD.'], beklenen_karar: 'VERIFIED_INCORRECT', girdiler: [{ ad: 'a', deger: 18000, birim: 'USD' }, { ad: 'b', deger: 6, birim: 'seminars' }], ref_ifade: 'a/b', beklenen_sonuc: { deger: 3000, birim: 'USD' }, sunulan_sonuc: { deger: 108000, birim: 'USD' } });
  assert.ok(hukum(r) || (r.bulgu || []).length, JSON.stringify(r.kayit));
});
test('M9 sabit: MATEMATIK_V1_KISIT yayın dosyasında AÇIK (true); tek yerde tanımlı; kod silinmedi', () => {
  const fs = require('node:fs'); const INK = fs.readFileSync(path.join(AG, 'js/acadex-ink.js'), 'utf8');
  assert.equal((INK.match(/var MATEMATIK_V1_KISIT = true;/g) || []).length, 1); assert.ok(/var mtV1Karar = function/.test(INK) && /mtV1Kapsam\(/.test(INK));
});
