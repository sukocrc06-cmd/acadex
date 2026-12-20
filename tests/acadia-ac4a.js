/* ==========================================================================
   ACADEX — AC-4A yapısal tablo düzenleme · birim + karşı örnek + mutasyon + koruma testleri (tests/acadia-ac4a.js)
   U  B açıklama doğrulayıcısı (ac4AcikDenetle): tablo/özgün metin desteklemiyorsa sayı, üstünlük, neden-sonuç, kesinlik, kaynakça dışı [n] reddedilir;
      tablonun sayıları destekliyorsa karşılaştırma serbest (91 = 91,0 = %91)
   P  koruma: şema operatörü (ac1Sema*) HEAD ile aynı; AC-4A yerel yolları sağlayıcıya çağrı içermez; tablo çizimi eski desteleri değiştirmez
   M  mutasyonlar: kanıt kapıları kaldırılırsa dondurulmuş karşı örnekler KIRMIZI olur (testler duyarlı)
   Chrome yoksa U/M ATLANDI (geçti sayılmaz). Çalıştırma: node tests/acadia-ac4a.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac4a-surucu.js');
const FX = (a) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', a), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const tbl = (s) => s.els.find((e) => e && e.type === 'table'), base = () => kopya(FX('sunum-79-hesap.json').S06.deste), ti = (d) => d.slides.findIndex((s) => tbl(s));
const el = (id, type, x, y, w, h, o) => Object.assign({ id, type, x, y, w, h, size: 19, color: '#0D1838', align: 'left', bold: false, text: '' }, o || {});
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };

/* U: model tablo desteği için hazır deste */
const mlDeste = () => { const d = base(), i = ti(d), s = d.slides[i], t = tbl(s); d.lang = 'en'; t.table = { headers: ['Model', 'Accuracy', 'Training time'], rows: [['Random Forest', '91,0 %', 'Long'], ['Logistic Regression', '84,0 %', 'Short'], ['kNN', '78,0 %', 'Medium']] }; delete t.iddia; d.kaynaklar = [{ sid: 'a', n: 1, parca: [] }, { sid: 'b', n: 2, parca: [] }]; return { d, i }; };
const ORIJ = 'Models differ. They have different accuracy [1]. Some are slower [2].';
test('U1 B doğrulayıcı: tablonun sayıları destekliyorsa karşılaştırma ve eşdeğer sayı yazımları SERBEST; destek yoksa REDDEDİLİR', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const { d, i } = mlDeste();
  const VAK = [
    ['Random Forest achieves higher accuracy than kNN.', []], ['kNN has higher accuracy than Random Forest.', ['ustunluk:higher']], ['Random Forest has the highest accuracy of the three models.', []], ['kNN has the highest accuracy.', ['ustunluk:highest']],
    ['Logistic Regression has lower training time than Random Forest.', ['ustunluk:lower']] /* süre sütunu sayısal değil → sınanamaz → reddedilir */, ['Random Forest reaches 91% accuracy [1].', []], ['Random Forest reaches 95% accuracy [1].', ['sayi:95']],
    ['Random Forest is better than kNN.', ['ustunluk:better']] /* yönsüz: sınanamaz */, ['The result holds because the trees are deep.', ['nedensellik:because']], ['Random Forest always wins.', ['kesinlik:always']], ['Random Forest reaches 91% accuracy [5].', ['atif:5']],
    ['Random Forest achieves the highest accuracy among the three models at 91,0%, though it requires the longest training time.', []], ['Random Forest achieves the highest accuracy, though kNN has the highest accuracy as well.', ['ustunluk:highest']],
    ['Models differ in accuracy [1] and speed [2].', []], ['kNN has lower accuracy than Logistic Regression.', []]];
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: VAK.map(([t]) => 'JSON.stringify(ac4AcikDenetle(deck, deck.slides[' + i + '], ' + JSON.stringify(ORIJ) + ', ' + JSON.stringify(t) + '))') }, 'u1'); assert.equal(R.hataK && R.hataK.length ? R.hataK : undefined, undefined);
  VAK.forEach(([t, bek], k) => assert.deepEqual(JSON.parse(R.o.ev[k]), bek, t)); });
test('U2 sayı biçimi/boş-gösterim sınıfları: N/A, —, yok, uygulanamaz eksik veri DEĞİL; ?, …, TBD, boş = boş', async () => {
  if (!CHROME) return; const d = base(), i = ti(d), YOK = ['N/A', 'n/a', 'NA', '—', '–', '-', 'yok', 'Uygulanmaz', 'not applicable', 'Not available', 'veri yok', 'n.d.', '*'], BOS = ['', ' ', '?', '…', 'TBD', 'tbd', '...'];
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: YOK.concat(BOS).map((t) => 'JSON.stringify([AC4_YOK.test(' + JSON.stringify(t) + '), AC4_BOS.test(' + JSON.stringify(t) + ')])') }, 'u2'); const S = R.o.ev.map(JSON.parse);
  YOK.forEach((t, k) => assert.equal(S[k][0], true, 'YOK sayılmalı: ' + t)); BOS.forEach((t, k) => { const [y, b] = S[YOK.length + k]; assert.equal(b, true, 'BOŞ sayılmalı: "' + t + '"'); assert.equal(y && t.trim() !== '', false, 'boş gösterim YOK sayılmamalı: ' + t); }); });
test('U3 uygulama sonrası değişmezlik (ac4Dogrula): hücre metni, satır/sütun sayısı bozulursa BOŞ OLMAYAN neden döner; bozulmamış tablo ""', async () => {
  if (!CHROME) return; const { d, i } = mlDeste(); const T = JSON.stringify(tbl(d.slides[i]).table);
  const ev = ['JSON.stringify((function () { var s = deck.slides[' + i + '], e = ac4TabloEl(s), ilk = ac4Ozet(e.table), t = { tur: "duzen", ei: s.els.indexOf(e), ilk: ilk }; var a = ac4Dogrula(s, t); e.table.rows[1][1] = "99,0 %"; var b = ac4Dogrula(s, t); e.table.rows[1][1] = "84,0 %"; e.table.rows.push(["x", "1", "2"]); var c = ac4Dogrula(s, t); e.table.rows.pop(); e.table.headers[2] = "Time"; var dd = ac4Dogrula(s, t); return [a, b, c, dd]; })())'];
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ev }, 'u3'); const [a, b, c, dd] = JSON.parse(R.o.ev[0]); assert.equal(a, ''); assert.ok(b, 'hücre bozulması yakalanmalı'); assert.ok(c, 'satır eklenmesi/kaybı yakalanmalı'); assert.ok(dd, 'başlık değişimi yakalanmalı'); assert.ok(T.length > 10); });

test('P1 koruma: şema operatörü (ac1Sema*/AC1_*) HEAD ile birebir aynı', () => {
  let eski = ''; try { eski = cp.execFileSync('git', ['show', 'HEAD:js/acadex-ink.js'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { return console.log('    · ATLANDI (git HEAD okunamadı)'); }
  const sat = (k) => new Set(k.split('\n').filter((l) => /^  var (ac1Sema|AC1_)/.test(l)));      /* TANIM satırları (çağrı yerleri değil: pencere formu ac4Uygun'u da bilir) */ const E = sat(eski), Y = sat(INK); assert.ok(E.size > 5, 'HEAD şema satırları var'); [...E].forEach((l) => assert.ok(Y.has(l), 'HEAD şema satırı değişti: ' + l.slice(0, 100))); });
test('P2 yerel tablo yolları (ac4*) sağlayıcıya çağrı içermez: ağ/hak/bilet/model işlevi yok', () => {
  const a = INK.indexOf('var AC4_YOK'), b = INK.indexOf('var ac4TbKoru'); assert.ok(a > 0 && b > a, 'AC-4A bloğu bulunamadı'); const B = INK.slice(a, b);
  ['fn(', 'functions.invoke', 'fetch(', 'XMLHttpRequest', 'imTekAsetat', 'ekHakAl', 'ekOnayla', 'ekHazir', 'asetat_uret', 'toplu_onar', 'kanit_ara'].forEach((k) => assert.ok(B.indexOf(k) < 0, 'AC-4A yerel bloğu "' + k + '" içermemeli')); });
test('P3 eski tablolar aynen çizilir: cw/al/rh yokken tableHTML çıktısı eski biçimle aynı (colgroup/hizalama/kalın yok)', async () => {
  if (!CHROME) return; const { d, i } = mlDeste(); const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['tableHTML(deck.slides[' + i + '].els.filter(function (e) { return e.type === "table"; })[0].table, 18, false)'] }, 'p3'); const h = R.o.ev[0];
  assert.ok(!/colgroup|text-align|table-layout|font-weight:700/.test(h), 'alan yokken ek biçim yok: ' + h.slice(0, 200)); assert.match(h, /<table class="sx-tb" style="font-size:18px">/); assert.match(h, /<th style="background:/); });

/* M: mutasyonlar — dondurulmuş karşı örnekler kırmızıya dönmeli */
const MUT = [
  ['M1 ≥3 satır şartı kalkarsa (satir_az)', 'if (sat.length < 3) return { yok: \'satir_az\', n: sat.length };', 'if (sat.length < 2) return { yok: \'satir_az\', n: sat.length };', () => { const d = base(), i = ti(d), t = tbl(d.slides[i]); t.table = { headers: ['Item', 'Price (USD)', 'Quantity', 'Total (USD)'], rows: [['A', '10', '2', '20'], ['B', '5', '3', '15'], ['C', '7', '4', '']] }; delete t.iddia; t.h = 300; d.lang = 'en'; d.slides[i].els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: 'The total is the price times the quantity.', size: 14 })); return { d, i, istek: 'Fill the empty cell.' }; }, (o) => o.durum === 'pv'],
  ['M2 başlık desteği şartı kalkarsa', 'if (!(hd && op && birim)) return { yok: \'baslik_destek_yok\', rel: rel.k };', '', () => { const d = base(), i = ti(d), t = tbl(d.slides[i]); t.table = { headers: ['Region', 'Alpha', 'Beta', 'Gamma'], rows: [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '']] }; delete t.iddia; t.h = 300; d.lang = 'en'; d.slides[i].els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: 'Gamma is the sum of alpha and beta in each region. Total.', size: 14 })); return { d, i, istek: 'Fill the empty cell.' }; }, (o) => o.durum === 'pv'],
  ['M3 bağımsız destek şartı kalkarsa', 'if (!(anan && hes)) return { yok: \'bagimsiz_destek_yok\', rel: rel.k };', '', () => { const d = base(), i = ti(d), t = tbl(d.slides[i]); t.table = { headers: ['Region', 'Alpha', 'Beta', 'Total'], rows: [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '']] }; delete t.iddia; t.h = 300; d.lang = 'en'; d.slides[i].els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: 'Regional figures for the last quarter.', size: 14 })); d.slides[i].notes = ''; return { d, i, istek: 'Fill the empty cell.' }; }, (o) => o.durum === 'pv'],
  ['M4 N/A koruması kalkarsa (YOK gösterimi boş sayılır)', "if (AC4_YOK.test(t) && t) { yok++; return; }", '', () => { const d = base(), i = ti(d), t = tbl(d.slides[i]); t.table = { headers: ['Region', 'Alpha', 'Beta', 'Total'], rows: [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '48'], ['X', '50', '9', 'N/A']] }; delete t.iddia; t.h = 300; d.lang = 'en'; d.slides[i].els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: 'The total is the sum of alpha and beta in each region.', size: 14 })); return { d, i, istek: 'Fill the empty cell.' }; }, (o) => o.durum === 'pv', ['var AC4_BOS = /^\\s*(?:\\?+|', 'var AC4_BOS = /^\\s*(?:n\\/a|\\?+|']],
];
MUT.forEach(([ad, a, b, mk, kirik, ek]) => test(ad + ' → karşı örnek kırmızıya döner (test duyarlı)', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); let ink = degis(INK, a, b); if (ek) ink = degis(ink, ek[0], ek[1]); const op = mk(); const R = await calistir({ deste: op.d, slayt: op.i, istek: op.istek, ekran: 1, ink }, 'm'); assert.ok(R.o && !R.o.hata, JSON.stringify(R.o).slice(0, 300));
  assert.ok(kirik(R.o), 'mutasyon yakalanmadı: ürün koruması geçersiz kılındığında karşı örnek hâlâ reddediliyor'); }));
summary();
