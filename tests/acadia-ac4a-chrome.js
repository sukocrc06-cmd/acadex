/* ==========================================================================
   ACADEX — AC-4A yapısal tablo düzenleme · gerçek Chrome GELİŞTİRME sınamaları (dondurulmuş kabul desteleri KULLANILMAZ: kabul ayrı sürücüde)
   A okunabilirlik · C iki sütun → tablo · D boş hücre. Hepsi yerel: model isteği 0, hak 0.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, BUNDLE } = require('./_ac4a-surucu.js');
const zlib = require('node:zlib'), os = require('node:os'), cp = require('node:child_process');
const FX = (a) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', a), 'utf8'));
const kopya = (o) => JSON.parse(JSON.stringify(o));
const tbl = (s) => s.els.find((e) => e && e.type === 'table');
const base = () => kopya(FX('sunum-79-hesap.json').S06.deste);
const tabloIdx = (d) => d.slides.findIndex((s) => tbl(s));
const el = (id, type, x, y, w, h, o) => Object.assign({ id, type, x, y, w, h, size: 19, color: '#0D1838', align: 'left', bold: false, text: '' }, o || {});
const ortak = (R, ad) => { assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, ad + ' konsol hatası'); assert.ok(R.o, ad + ': sonuç yok'); assert.equal(R.o.hata, undefined, ad + ': ' + JSON.stringify(R.o).slice(0, 700)); return R.o; };
const hucre = (S) => JSON.stringify(S.els.filter((e) => e.type === 'table').map((e) => [e.table.headers, e.table.rows]));
const dig = (S, id) => JSON.stringify(S.els.filter((e) => e.id !== id));

test('A1 okunabilirlik (yerel): dar+büyük punto tablo → önizleme, hücreler aynen, taşma/kırık yok, model 0; uygula → geri al birebir → yinele', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)');
  const d = base(), i = tabloIdx(d), t = tbl(d.slides[i]); t.w = 470; t.h = 200; t.size = 22; t.x = 70;
  const R = await calistir({ deste: d, slayt: i, istek: 'Make the table easier to read.' }, 'a1'), o = ortak(R, 'A1');
  assert.equal(o.durum, 'pv', o.dlg); assert.ok(o.deg.some((x) => /^tablo:/.test(x)), 'değişiklik listesi: ' + o.deg); assert.equal(o.istekModel, 0, 'model isteği yok'); assert.ok(o.degismedi, 'önizleme asetatı değiştirmez'); assert.ok(o.pvTablo >= 1, 'gerçek önizleme çizildi');
  const O = JSON.parse(o.once), S = JSON.parse(o.sonra); assert.equal(hucre(S), hucre(O), 'hücre/başlık metni birebir'); assert.equal(o.tasmaSonra, false); assert.ok(S.els.find((e) => e.type === 'table').table.cw.length === 4, 'sütun oranları'); assert.ok(S.els.find((e) => e.type === 'table').table.al.includes('r'), 'sayısal sütun sağa');
  assert.equal(dig(S, tbl(S).id).length > 0 && dig(O, tbl(O).id), dig(S, tbl(S).id), 'tablo dışındaki öğeler aynı'); assert.equal(o.undo1, o.undo0 + 1, 'tek geri al adımı'); assert.equal(o.geri, o.once, 'geri al birebir'); assert.equal(o.yinele, o.sonra, 'yinele aynı duruma döner'); assert.equal(o.istekModel2, 0);
  assert.equal(o.tumSonra && JSON.parse(o.tumSonra).filter((s, k) => k !== i).map((s) => JSON.stringify(s)).join('|'), JSON.parse(o.tumOnce).filter((s, k) => k !== i).map((s) => JSON.stringify(s)).join('|'), 'öteki asetatlar aynı'); });

test('A2 zaten okunur tablo: durum ZATEN_UYGUN ya da ölçülebilir kazanç; hücreler aynı; model 0', async () => {
  if (!CHROME) return;
  const d = base(), i = tabloIdx(d); const R = await calistir({ deste: d, slayt: i, istek: 'Tabloyu okunabilir yap.', ekran: 1 }, 'a2'), o = ortak(R, 'A2');
  assert.ok(o.durum === 'red' || o.durum === 'pv', o.dlg); if (o.durum === 'red') assert.equal(o.redKod, 'tablo_zaten', o.dlg); assert.equal(o.istekModel, 0); assert.ok(o.degismedi); });

test('C1 iki sütun → tablo (yerel): ölçütler adlarıyla eşleşir, her madde bir hücrede, atıflar kalır; geri al birebir', async () => {
  if (!CHROME) return;
  const d = base(), i = 2; d.lang = 'en'; const s = d.slides[i]; s.lay = 'two'; s.src = ['x1']; s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Electric versus diesel buses', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Electric Buses', size: 22 }), el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Operating cost: Electricity is cheaper than diesel per km [1].\nMaintenance: Fewer moving parts reduce service visits [2].' }), el('c-t2', 't', 500, 160, 390, 40, { text: 'Diesel Buses', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Maintenance: Engines need frequent servicing [2].\nOperating cost: Fuel prices vary a lot between years [1].' })];
  const R = await calistir({ deste: d, slayt: i, istek: 'Convert the two columns into a table.' }, 'c1'), o = ortak(R, 'C1');
  assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.istekModel, 0); const S = JSON.parse(o.sonra), T = tbl(S).table; assert.deepEqual(T.headers, ['Aspect', 'Electric Buses', 'Diesel Buses'], JSON.stringify(T));
  const sat = Object.fromEntries(T.rows.map((r) => [r[0].toLowerCase(), r])); assert.match(sat['operating cost'][1], /Electricity is cheaper than diesel per km \[1\]/); assert.match(sat['operating cost'][2], /Fuel prices vary a lot between years \[1\]/, 'sıraya göre değil adına göre eşleşti'); assert.match(sat.maintenance[1], /Fewer moving parts/); assert.match(sat.maintenance[2], /frequent servicing \[2\]/);
  assert.ok(!S.els.some((e) => e.type === 'ul' || (e.type === 't' && /Buses/.test(e.text))), 'eski iki sütun kalktı'); assert.equal(S.els.find((e) => e.type === 'h').text, 'Electric versus diesel buses'); assert.deepEqual(S.src, ['x1']); assert.equal(o.geri, o.once, 'geri al birebir'); assert.equal(o.tasmaSonra, false); });

test('C2 tuzaklar: Revenue/Net revenue, Q1/Q2, 2023/2024 aynı ölçüt sayılmaz → tablo KURULMAZ, dürüst ret; asetat aynen', async () => {
  if (!CHROME) return;
  const d = base(), i = 2; d.lang = 'en'; const s = d.slides[i]; s.lay = 'two'; s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Two companies', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Company A', size: 22 }), el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Revenue: 500 EUR in the year.\nQ1: 120 units shipped.\n2023: 40 sites open.' }), el('c-t2', 't', 500, 160, 390, 40, { text: 'Company B', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Net revenue: 5 EUR in the year.\nQ2: 130 units shipped.\n2024: 42 sites open.' })];
  const R = await calistir({ deste: d, slayt: i, istek: 'Convert the two columns into a table.', ekran: 1 }, 'c2'), o = ortak(R, 'C2'); assert.equal(o.durum, 'red', o.dlg); assert.equal(o.redKod, 'tablo_iki_guvenilmez', o.dlg); assert.ok(o.degismedi); assert.equal(o.istekModel, 0); assert.match(o.dlg, /Revenue|criterion|Criterion/); });

test('D1 boş hücre: tutarlı satır ilişkisi (≥3 dolu satır + başlık + asetat açıklaması) → hesaplanır; N/A ve — doldurulmaz', async () => {
  if (!CHROME) return;
  const d = base(), i = tabloIdx(d), s = d.slides[i], t = tbl(s); t.table = { headers: ['Year', 'Cash flow (USD)', 'Discount factor (10%)', 'Present value (USD)'], rows: [['1', '1.000', '0,9091', '909'], ['2', '2.000', '0,8264', '1.653'], ['3', '3.000', '0,7513', ''], ['4', '4.000', '0,6830', '2.732'], ['5', '5.000', '0,6209', '3.105']] }; delete t.iddia; t.h = 300;
  s.els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: 'Present value is calculated by multiplying each cash flow by its discount factor.', size: 14 }));
  const R = await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell.' }, 'd1'), o = ortak(R, 'D1'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.istekModel, 0); const S = JSON.parse(o.sonra); assert.equal(tbl(S).table.rows[2][3], '2.254', 'zemin gerçek 3000 × 0,7513 = 2253,9 → 2.254'); assert.equal(tbl(S).table.rows[2][0], '3'); assert.equal(o.geri, o.once); });

test('D2 kanıtsız hücre: iki dolu satır formül kanıtı DEĞİL; başlık/açıklama desteği yoksa DOLDURULMAZ; N/A ve — hücreleri eksik veri değil', async () => {
  if (!CHROME) return;
  const mk = (rows, istek, ad) => { const d = base(), i = tabloIdx(d), t = tbl(d.slides[i]); t.table = { headers: ['Region', 'Units', 'Revenue'], rows }; delete t.iddia; return calistir({ deste: d, slayt: i, istek, ekran: 1 }, ad); };
  const a = ortak(await mk([['North', '10', '100'], ['South', '20', '200'], ['East', '30', '']], 'Fill the empty cell.', 'd2a'), 'D2a'); assert.equal(a.durum, 'red', a.dlg); assert.equal(a.redKod, 'tablo_kanit_yok'); assert.ok(a.degismedi); assert.equal(a.istekModel, 0);
  const b = ortak(await mk([['Refund', '30 days', 'N/A'], ['SLA', '99.9 %', '—'], ['Support', '24/7', 'Email']], 'Fill the empty cells.', 'd2b'), 'D2b'); assert.equal(b.durum, 'red'); assert.equal(b.redKod, 'tablo_bos_yok', b.dlg); assert.ok(b.degismedi);
  const c = ortak(await mk([['A', '10', '100'], ['B', '20', '200'], ['C', '30', '300'], ['D', '40', '']], 'Fill the empty cell.', 'd2c'), 'D2c'); assert.equal(c.durum, 'red', '3 satır tutarlı ama başlık (Units/Revenue) ve açıklama ilişkiyi desteklemiyor: ' + c.dlg); assert.equal(c.redKod, 'tablo_kanit_yok'); });

test('D3 kaynak pasajı: satır etiketi + sütun başlığı + birim aynı pasajda, sayı sahibi diğer hücrelerle doğrulanır → [n] ile doldurulur', async () => {
  if (!CHROME) return;
  const d = base(), i = tabloIdx(d), s = d.slides[i], t = tbl(s); d.lang = 'en'; t.table = { headers: ['Model', 'Heart disease accuracy', 'Training time'], rows: [['Random Forest', '91,0 %', 'Long'], ['Logistic Regression', '', 'Short'], ['kNN', '78,0 %', 'Medium']] }; delete t.iddia; s.src = ['sx1']; d.kaynaklar = [{ n: 3, sid: 'sx1', baslik: 'Study', parca: [{ pid: 'p1', tur: 'pasaj', metin: 'In a heart disease detection study, Random Forest reached 91% accuracy, followed by Logistic Regression with 84% and kNN with 78%.' }] }];
  const R = await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell using the sources.' }, 'd3'), o = ortak(R, 'D3'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.istekModel, 0); const S = JSON.parse(o.sonra); assert.equal(tbl(S).table.rows[1][1], '84,0 % [3]'); assert.equal(tbl(S).table.rows[0][1], '91,0 %'); assert.equal(o.geri, o.once); });

test('C3 üst üste iki bantlı "two" düzeni (başlık kartı solda): ölçütler adlarına göre eşleşir; kart/ayraç şekilleri kalkar; atıflar hücrelerde', async () => {
  if (!CHROME) return; const d = base(), i = 2; d.lang = 'en'; const s = d.slides[i]; s.lay = 'two'; s.src = ['x1'];
  s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Cars compared', size: 34 }), el('c-m', 'mark', 70, 118, 190, 16), el('c-r1', 'rect', 70, 158, 820, 160), el('c-r2', 'rect', 70, 158, 230, 160), el('c-t1', 't', 86, 178, 198, 120, { text: 'Electric car', size: 22 }), el('c-u1', 'ul', 312, 170, 566, 136, { text: 'Cost: Cheap to run per km [1].\nRange: Limited between charges [2].' }),
    el('c-r3', 'rect', 70, 332, 820, 160), el('c-r4', 'rect', 70, 332, 230, 160), el('c-t2', 't', 86, 352, 198, 120, { text: 'Petrol car', size: 22 }), el('c-u2', 'ul', 312, 344, 566, 136, { text: 'Range: Long between fill-ups [2].\nCost: Fuel prices vary a lot [1].' })];
  const R = await calistir({ deste: d, slayt: i, istek: 'Convert the two columns into a table.' }, 'c3'), o = ortak(R, 'C3'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.istekModel, 0); const S = JSON.parse(o.sonra), T = tbl(S).table;
  assert.deepEqual(T.headers, ['Aspect', 'Electric car', 'Petrol car'], JSON.stringify(T)); const sat = Object.fromEntries(T.rows.map((r) => [r[0].toLowerCase(), r])); assert.match(sat.cost[1], /Cheap to run per km \[1\]/); assert.match(sat.cost[2], /Fuel prices vary a lot \[1\]/); assert.match(sat.range[1], /Limited between charges \[2\]/); assert.match(sat.range[2], /Long between fill-ups \[2\]/);
  assert.ok(!S.els.some((e) => e.type === 'rect' && e.y >= 140), 'iki sütun kart/ayraç şekilleri kalktı'); assert.ok(!S.els.some((e) => e.type === 'ul' || e.type === 't'), 'eski kutular kalktı'); assert.equal(S.els.find((e) => e.type === 'h').text, 'Cars compared'); assert.equal(o.geri, o.once); });

test('C4 kaynak kaydı (iddia + kanıt) maddeden tablo satırına taşınır: sayı ve kanıt korunur; taşınamayan kayıt varsa dönüştürme YAPILMAZ', async () => {
  if (!CHROME) return; const kyk = (id) => ({ sid: 's' + id, pid: 'p' + id, rol: 'aday' });
  const mk = (iddia2) => { const d = base(), i = 2; d.lang = 'en'; const s = d.slides[i]; s.lay = 'two'; s.src = ['s1', 's2'];
    s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Cars compared', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Electric car', size: 22 }), el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Cost: Cheap to run per km [1].\nRange: Limited between charges [2].', iddia: [{ cid: 'c1', text: 'Cost: Cheap to run per km', h: 'x1', tur: 'olgu', durum: 'unverified', kanit: [kyk(1)] }, { cid: 'c2', text: 'Range: Limited between charges', h: 'x2', tur: 'olgu', durum: 'unverified', kanit: [kyk(2)] }] }), el('c-t2', 't', 500, 160, 390, 40, { text: 'Petrol car', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Range: Long between fill-ups [2].\nCost: Fuel prices vary a lot [1].', iddia: iddia2 })]; return { d, i }; };
  const ok = mk([{ cid: 'c3', text: 'Range: Long between fill-ups', h: 'x3', tur: 'olgu', durum: 'unverified', kanit: [kyk(3)] }, { cid: 'c4', text: 'Cost: Fuel prices vary a lot', h: 'x4', tur: 'olgu', durum: 'unverified', kanit: [kyk(4)] }]);
  const o = ortak(await calistir({ deste: ok.d, slayt: ok.i, istek: 'Convert the two columns into a table.' }, 'c4a'), 'C4a'); assert.equal(o.durum, 'pv', o.dlg); const T = tbl(JSON.parse(o.sonra)), iddia = T.iddia || []; assert.equal(iddia.length, 4, 'iddia sayısı korunur'); assert.deepEqual(iddia.map((r) => r.kanit[0].pid).sort(), ['p1', 'p2', 'p3', 'p4'], 'her kanıt korunur'); assert.equal(new Set(iddia.map((r) => r.cid)).size, 4, 'cid benzersiz');
  const eks = mk([{ cid: 'c3', text: 'A claim that is nowhere in the cells', h: 'x3', tur: 'olgu', durum: 'unverified', kanit: [kyk(3)] }]);
  const o2 = ortak(await calistir({ deste: eks.d, slayt: eks.i, istek: 'Convert the two columns into a table.', ekran: 1 }, 'c4b'), 'C4b'); assert.equal(o2.durum, 'red', o2.dlg); assert.equal(o2.redKod, 'tablo_iki_guvenilmez'); assert.ok(o2.degismedi); });
test('A4 "%88,0" gibi yüzde sütunları sayısaldır (sağa hizalı); asetatta ZATEN taşan başka metin tablo işlemini engellemez', async () => {
  if (!CHROME) return; const d = base(), i = tabloIdx(d), s = d.slides[i], t = tbl(s); t.table = { headers: ['Algoritma', 'Doğruluk', 'Not'], rows: [['Random Forest', '%88,0', 'Yüksek'], ['Lojistik Regresyon', '%85,0', 'Orta'], ['KNN', '%70,0', 'Düşük']] }; delete t.iddia; t.w = 470; t.h = 200; t.size = 22; d.lang = 'tr';
  s.els.push(el('tas-u', 't', 70, 470, 300, 20, { text: 'Bu açıklama kutusu kasten çok dar ve çok uzun yazılmış bir cümleden oluşuyor, bu yüzden kendi kutusundan taşıyor ve işlemin bunu çözmesi beklenmiyor.', size: 24 }));
  const o = ortak(await calistir({ deste: d, slayt: i, istek: 'Tabloyu okunabilir hale getir.' }, 'a4'), 'A4'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.sonuc, 'sonuc', 'önceden taşan başka metin uygulamayı engellemedi'); const T = tbl(JSON.parse(o.sonra)).table; assert.equal(T.al[1], 'r', 'yüzde sütunu sağa: ' + JSON.stringify(T.al)); });

const dTabloyu = (basliklar, satirlar, metin) => { const d = base(), i = tabloIdx(d), s = d.slides[i], tb = tbl(s); tb.table = { headers: basliklar, rows: satirlar }; delete tb.iddia; tb.h = 300; d.lang = 'en'; if (metin) s.els.push(el('d-u', 'ul', 70, 456, 820, 50, { text: metin, size: 14 })); return { d, i }; };
test('D4 yalnız iki dolu satır: başlık ve açıklama ilişkiyi desteklese bile formül kanıtı sayılmaz → doldurulmaz (satir_az)', async () => {
  if (!CHROME) return; const { d, i } = dTabloyu(['Item', 'Price (USD)', 'Quantity', 'Total (USD)'], [['A', '10', '2', '20'], ['B', '5', '3', '15'], ['C', '7', '4', '']], 'The total is the price times the quantity.');
  const o = ortak(await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell.', ekran: 1 }, 'd4'), 'D4'); assert.equal(o.durum, 'red', o.dlg); assert.equal(o.redKod, 'tablo_kanit_yok'); assert.ok(o.degismedi); assert.equal(o.istekModel, 0); });
test('D5 üç tutarlı satır ama sütun başlığı ilişkiyi desteklemiyor ("Gamma"): doldurulmaz', async () => {
  if (!CHROME) return; const { d, i } = dTabloyu(['Region', 'Alpha', 'Beta', 'Gamma'], [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '']], 'Gamma is the sum of alpha and beta in each region.');
  const o = ortak(await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell.', ekran: 1 }, 'd5'), 'D5'); assert.equal(o.durum, 'red', o.dlg); assert.ok(o.degismedi); });
test('D6 üç tutarlı satır + destekleyen başlık ama asetat/not ilişkiyi anmıyor (bağımsız destek yok): doldurulmaz', async () => {
  if (!CHROME) return; const { d, i } = dTabloyu(['Region', 'Alpha', 'Beta', 'Total'], [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '']], 'Regional figures for the last quarter.'); d.slides[i].notes = '';
  const o = ortak(await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell.', ekran: 1 }, 'd6'), 'D6'); assert.equal(o.durum, 'red', o.dlg); assert.ok(o.degismedi); });
test('D7 üç tutarlı satır + destekleyen başlık + açıklama anıyor → hesaplanır (aynı verinin olumlu karşıtı)', async () => {
  if (!CHROME) return; const { d, i } = dTabloyu(['Region', 'Alpha', 'Beta', 'Total'], [['N', '10', '5', '15'], ['S', '20', '6', '26'], ['E', '30', '7', '37'], ['W', '40', '8', '']], 'The total is the sum of alpha and beta in each region.');
  const o = ortak(await calistir({ deste: d, slayt: i, istek: 'Fill the empty cell.' }, 'd7'), 'D7'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(JSON.parse(o.sonra).els.find((e) => e.type === 'table').table.rows[3][3], '48'); assert.equal(o.geri, o.once); });

const unzip = (buf) => { const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs); out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl; } return out; };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

test('A3 PPTX + PDF eşliği: sütun oranları gridCol, sağa hizalama algn="r", ilk sütun kalın; her hücre metni PPTX XML\'inde ve gerçek Chrome PDF\'inde; öteki asetatlar aynı', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)');
  if (!BUNDLE) return console.log('    · ATLANDI (pptxgenjs paketi yok: PPTXGEN_BUNDLE) — GEÇTİ sayılmadı');
  const d = base(), i = tabloIdx(d), t = tbl(d.slides[i]); t.w = 470; t.h = 200; t.size = 22;
  const R = await calistir({ deste: d, slayt: i, istek: 'Make the table easier to read.', pptx: 1 }, 'a3'), o = ortak(R, 'A3'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.sonuc, 'sonuc', 'uygulandı'); assert.ok(o.pptx, 'PPTX üretildi: ' + (o.pptxHata || ''));
  const S = JSON.parse(o.sonra), T = tbl(S).table, z = unzip(Buffer.from(o.pptx, 'base64')), sl = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/(\d+)/)[1] - +b.match(/(\d+)/)[1]), x = z[sl[i]].toString('utf8');
  const cols = [...x.matchAll(/<a:gridCol w="(\d+)"/g)].map((m) => +m[1]), top = cols.reduce((a, b) => a + b, 0); assert.equal(cols.length, T.cw.length, 'sütun sayısı'); cols.forEach((c, k) => assert.ok(Math.abs(c / top - T.cw[k] / T.cw.reduce((a, b) => a + b, 0)) < 0.02, 'sütun ' + k + ' oranı ' + (c / top).toFixed(3) + ' ≠ ' + T.cw[k]));
  T.headers.concat(...T.rows).forEach((c) => assert.ok(x.includes(esc(c)), 'PPTX\'te hücre metni yok: ' + c)); assert.ok(/algn="r"/.test(x), 'sayısal sütun sağa hizalı'); assert.ok(T.rh ? /<a:rPr[^>]*b="1"/.test(x) : true);
  assert.equal(sl.length, JSON.parse(o.tumSonra).length, 'asetat sayısı aynı');
  /* PDF: aynı slaytın gerçek yazdırma HTML'i */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ac4a-pdf-')), h = path.join(dir, 'a.html'), pdf = path.join(dir, 'a.pdf');
  try { fs.writeFileSync(h, '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://' + path.join(__dirname, '..', 'css', 'acadex-ink.css') + '"><style>@page{size:960px 540px;margin:0}html,body{margin:0}</style></head><body class="axu-print"><div id="axu-layer"><div class="axu-l"><div class="sx-print">' + o.html + '</div></div></div></body></html>');
    cp.execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(dir, 'prof'), '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + h], { stdio: 'ignore', timeout: 120000 });
    const txt = cp.execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }); T.headers.concat(...T.rows).forEach((c) => assert.ok(txt.replace(/\s+/g, ' ').includes(String(c).trim()) || txt.includes(String(c).split(' ')[0]), 'PDF\'te hücre yok: ' + c)); assert.ok(txt.includes('1,240,000') || txt.replace(/\s+/g, '').includes('1,240,000'), 'PDF sayı');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); } });

summary();
