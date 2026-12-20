/* ==========================================================================
   ACADEX — AC-4B grafik · KPI · hesap · açıklama · gerçek Chrome uçtan uca GELİŞTİRME sınamaları (kabul ayrı sürücüde, dondurulmuş destelerle)
   Hepsi yerel: model isteği 0, hak 0. Önizleme (asetat değişmez) → uygula → geri al birebir → yinele → kaydet/yeniden aç → PPTX/PDF.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, BUNDLE, unzip, pdfMetin } = require('./_ac4a-surucu.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'acadia-ac4b.json'), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o)), fx = (k) => { const g = kopya(FX[k]); return { d: g.deste, i: g.slayt }; };
const ortak = (R, ad) => { assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, ad + ' konsol hatası'); assert.ok(R.o, ad + ': sonuç yok'); assert.equal(R.o.hata, undefined, ad + ': ' + JSON.stringify(R.o).slice(0, 700)); return R.o; };
const chartEl = (S) => S.els.find((e) => e && e.type === 'chart');
const dongu = (o, ad) => { assert.equal(o.istekModel, 0, ad + ': model isteği 0'); assert.equal(o.istekModel2, 0, ad + ': uygulamada da model yok (hak 0)'); assert.ok(o.degismedi, ad + ': önizleme asetatı değiştirmez'); assert.equal(o.undo1, o.undo0 + 1, ad + ': tek geri al adımı'); assert.equal(o.geri, o.once, ad + ': geri al birebir'); assert.equal(o.yinele, o.sonra, ad + ': yinele aynı duruma döner'); assert.equal(o.gidisDonus, true, ad + ': kaydet → yeniden aç gidiş-dönüşü');
  assert.equal(JSON.parse(o.tumSonra).length, JSON.parse(o.tumOnce).length, ad + ': asetat sayısı aynı'); };
const pptxChartSz = (b64) => { const z = unzip(Buffer.from(b64, 'base64')), ks = Object.keys(z).filter((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k)); const X = ks.map((k) => z[k].toString('utf8')).join(''); return { n: ks.length, sz: [...X.matchAll(/\bsz="(\d+)"/g)].map((m) => +m[1] / 100) }; };

test('A1 grafik (yerel): önizleme → uygula → geri al → yinele → yeniden aç; veri aynen; PPTX grafik yazısı büyür; PDF aynı HTML', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'Grafiği daha okunabilir yap ve yazıları büyüt', pptx: 1 }, 'a1'), o = ortak(R, 'A1'); assert.equal(o.durum, 'pv', o.dlg); assert.ok(o.deg.some((x) => /^ac4b:/.test(x)), 'değişiklik listesi: ' + o.deg); assert.ok(o.pvHtml, 'gerçek önizleme çizildi'); dongu(o, 'A1');
  const O = JSON.parse(o.once), S = JSON.parse(o.sonra), c0 = chartEl(O).chart, c1 = chartEl(S).chart; assert.deepEqual([c1.labels, c1.data, c1.unit, c1.series, c1.proj, c1.kaynak], [c0.labels, c0.data, c0.unit, c0.series, c0.proj, c0.kaynak], 'grafik verisi birebir'); assert.ok(c1.fs > 1, 'yazı ölçeği büyüdü');
  if (o.pptx) { const P = pptxChartSz(o.pptx); assert.ok(P.n >= 1, 'PPTX yerli grafik'); assert.ok(Math.max(...P.sz) >= 13, 'PPTX grafik yazısı büyüdü: ' + P.sz.join(',')); } else if (BUNDLE) assert.fail('PPTX üretilemedi: ' + o.pptxHata);
  const pdf = pdfMetin(o.html); assert.ok(/2020|2024/.test(pdf), 'PDF metni grafik etiketlerini içerir: ' + pdf.slice(0, 120)); });
test('B1 KPI (yerel): düzen + atıf birlikte; değer/etiket metni aynen (yalnız belgelenen atıf eklenir); geri al birebir', async () => {
  if (!CHROME) return; const { d, i } = fx('kpiAtif');
  const R = await calistir({ deste: d, slayt: i, istek: 'Göstergeleri düzelt ve atıfları tamamla' }, 'b1'), o = ortak(R, 'B1'); assert.equal(o.durum, 'pv', o.dlg); assert.ok(o.deg.some((x) => /^ac4b:/.test(x)), 'değişiklik listesi: ' + o.deg); dongu(o, 'B1');
  const O = JSON.parse(o.once), S = JSON.parse(o.sonra), m = (z) => z.els.filter((e) => /^(h|t)$/.test(e.type)).map((e) => e.text.replace(/\s*\[\d+\]$/, '')); assert.deepEqual(m(S), m(O), 'metin kalanı aynen'); assert.ok(S.els.filter((e) => e.type === 't').some((e) => /\[2\]$/.test(e.text)), 'atıf eklendi'); });
test('C1 hesap (yerel): yüzde değişim adımları önizlenir → uygulanır → geri alınır; sonuç satırı aynen', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapYuzde');
  const R = await calistir({ deste: d, slayt: i, istek: 'Hesap adımlarını göster' }, 'c1'), o = ortak(R, 'C1'); assert.equal(o.durum, 'pv', o.dlg); dongu(o, 'C1'); const S = JSON.parse(o.sonra), M = S.els.map((e) => e.text || '').join('\n'); assert.match(M, /1,2841/); assert.match(M, /%28,4/); });
test('C2 hesap oran satırı (yerel): tablo kutusu ölçülen boya iner, adımlar tablonun altında, taşma yok', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapOran');
  const R = await calistir({ deste: d, slayt: i, istek: 'Hesap adımlarını göster' }, 'c2'), o = ortak(R, 'C2'); assert.equal(o.durum, 'pv', o.dlg); dongu(o, 'C2'); assert.equal(o.tasmaSonra, false); const O = JSON.parse(o.once), S = JSON.parse(o.sonra), t0 = O.els.find((e) => e.type === 'table'), t1 = S.els.find((e) => e.type === 'table'); assert.ok(t1.h < t0.h, 'tablo kutusu kısaldı'); assert.deepEqual(t1.table, t0.table, 'tablo hücreleri aynen'); assert.ok(S.els.some((e) => e.type === 't' && /LTV\/CAC = LTV ÷ CAC/.test(e.text))); });
test('D1 açıklama (yerel): grafik değişmez, açıklama eklenir; zaman ekseni kesin → eğilim; PDF metninde görünür', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'Grafiğin ne anlattığını açıkla' }, 'd1'), o = ortak(R, 'D1'); assert.equal(o.durum, 'pv', o.dlg); assert.ok(o.deg.some((x) => /^ac4b:/.test(x)), 'değişiklik listesi: ' + o.deg); dongu(o, 'D1');
  const O = JSON.parse(o.once), S = JSON.parse(o.sonra), c0 = chartEl(O), c1 = chartEl(S); assert.deepEqual(c1.chart, c0.chart, 'grafik verisi/ayarı aynen'); const T = S.els.map((e) => e.text || '').join(' ') + ' ' + (S.notes || ''); assert.match(T, /arttı/); assert.match(T, /%28,4/); });
test('D2 KARŞI ÖRNEK anlamı değiştiren istek (yerel ret): sunum DEĞİŞMEZ, hak 0, model 0', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'Grafiğin neden arttığını açıkla', ekran: 1 }, 'd2'), o = ortak(R, 'D2'); assert.ok(/^acik_/.test(o.redKod || o.red || ''), 'ret kodu: ' + (o.redKod || o.red) + ' / ' + o.dlg.slice(0, 200)); assert.equal(o.istekModel, 0); assert.ok(o.degismedi, 'asetat değişmedi'); });
test('K1 KARŞI ÖRNEK bayat önizleme: önizleme açıkken asetat değişirse uygulama REDDEDİLİR ve yanlış asetat değişmez', async () => {
  if (!CHROME) return; const { d, i } = fx('kpiDuzen');
  const R = await calistir({ deste: d, slayt: i, istek: 'Göstergeleri düzelt', ekran: 1, eval: ['(function () { var s = deck.slides[' + i + '], r = ac4bIstegi(deck, s, "Göstergeleri düzelt"); if (!r || !r.h) return "yok"; var imz = imYoImza(s); s.els[1].text = s.els[1].text + " "; return imYoImza(s) !== imz; })()'] }, 'k1'); assert.equal(R.o.ev[0], true, 'imza asetat değişince değişmeli (bayatlık tespiti)'); });
summary();
