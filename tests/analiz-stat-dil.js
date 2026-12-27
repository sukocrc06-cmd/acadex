/* ==========================================================================
   ACADEX — ÇIKTI DİLİ TESTLERİ (tests/analiz-stat-dil.js), 27.12.2026
   analiz/ortak/cikti-dili.js (motor) + analiz/stat/kaynak/stat-dil.js + analiz/pls/kaynak/pls-dil.js (sözlükler).
   Çalıştırma:  node tests/analiz-stat-dil.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js'); const { test: t, summary } = makeRunner();
const A = path.join(__dirname, '..', 'analiz'), oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n'), CIKTIDILI = require('../analiz/ortak/cikti-dili.js');
const yukle = (f) => new Function('CIKTIDILI', oku(f) + '\nreturn DIL;')(CIKTIDILI);
const stat = yukle('stat/kaynak/stat-dil.js'), pls = yukle('pls/kaynak/pls-dil.js');
const yer = (s) => [...String(s).matchAll(/\{(\d+)\}/g)].map((m) => +m[1]);

t('A1 sözlükler: İngilizcede Türkçe harf yok (özel adlar hariç); yer tutucular Türkçe cümlede de var', () => { for (const [ad, D] of [['stat', stat], ['pls', pls]]) { assert.ok(Object.keys(D.SOZ).length > (ad === 'stat' ? 2000 : 400));
  for (const [k, v] of Object.entries(D.SOZ)) { const d = v.replace(/Yazıcıoğlu|Şidák|Šidák|Erdoğan|Lohmöller|Özgür|MAXQDA[^ ]*/g, ''); assert.doesNotMatch(d, /[çğışÇĞİŞ]/, ad + ': ' + v); const T = new Set(yer(k)); for (const i of yer(v)) assert.ok(T.has(i), ad + ': ' + v); } } });
t('B1 Türkçe çıktıda DL yalnız birleştirme yapar; cevir ve blok hiçbir şeyi değiştirmez', () => { stat.sec('tr'); const a = 'Yaş', n = 3; assert.equal(stat.DL`${a} için ${n}. adım`, 'Yaş için 3. adım'); assert.equal(stat.cevir('Ortalama'), 'Ortalama'); const b = { t: 'table', title: 'Betimsel İstatistikler', head: [['Ortalama']], rows: [[1]] }; assert.equal(stat.blok(b), b); assert.equal(pls.html('<b>Yol</b>'), '<b>Yol</b>'); });
t('B2 İngilizce: etiketli cümle o anki değerlerle; kullanıcının değişken adı ve değer etiketi çevrilmez', () => { stat.sec('en'); try { stat.basla({ vars: [{ name: 'ort', label: 'Ortalama puan', valueLabels: { 1: 'Kadın', 2: 'Toplam' } }] });
  const [k, v] = Object.entries(stat.SOZ).find(([k]) => yer(k).length === 1 && /^\{0\} /.test(k)); const p = k.split('{0}'), s = Object.assign([p[0], p[1]], { raw: p }); assert.equal(stat.DL(s, 'Ortalama puan'), k.replace('{0}', 'Ortalama puan')); assert.equal(stat.cevir(k.replace('{0}', 'Ortalama puan')), v.replace('{0}', 'Ortalama puan'));
  const b = stat.blok({ t: 'table', title: 'Betimsel İstatistikler', head: [['', 'Ortalama', 'sd']], rows: [[{ v: 'Ortalama puan', cls: 'rh' }, 2.5], ['Kadın', 3]], foot: [] }); assert.equal(b.title, 'Descriptive Statistics'); assert.equal(b.trBaslik, 'Betimsel İstatistikler'); assert.deepEqual(b.head[0], ['', 'Mean', 'df']); assert.equal(b.rows[0][0].v, 'Ortalama puan'); assert.equal(b.rows[1][0], 'Kadın'); } finally { stat.sec('tr'); } });
t('B3 İngilizce cümle düzeni: cümle başı büyük, %95 → 95%, Bayes etiketi, ondalık nokta; F(3, 232) bozulmaz', () => { stat.sec('en'); try { stat.basla(null); assert.equal(stat.cumle('the effect was significant, F(3, 232) = 0.91. it used a identity link; r = 47,27%.'), 'The effect was significant, F(3, 232) = 0.91. It used an identity link; r = 47.27%.'); assert.equal(stat.cumle(stat.cevir('H₁ lehine güçlü kanıt')), 'Strong evidence for H₁'); assert.equal(stat.cevir('%95 GA'), '95% CI'); } finally { stat.sec('tr'); } });
t('C1 PLS: yer tutucusuz her sözlük cümlesi HTML içinde bütün olarak çevrilir', () => { pls.sec('en'); try { pls.basla(null); for (const [k, v] of Object.entries(pls.SOZ)) if (!yer(k).length) assert.equal(pls.html(k), v); } finally { pls.sec('tr'); } });
t('D1 bağlantılar: runOut sonunda çeviri, denetçi Türkçe başlıkla; seçici, Word/Excel ve bulgular dili izler', () => { const a = oku('stat/kaynak/app.js'), r = a.slice(a.indexOf('function runOut'), a.indexOf('function blockHTML')); assert.ok(r.indexOf('DIL.basla') < r.indexOf('def.run') && r.indexOf('DENET.calistir') < r.indexOf('map(DIL.blok)')); assert.match(a, /function ciktiAyar/); assert.match(oku('stat/kaynak/data5.js'), /DIL\.t\('Tablo', 'Table'\)/); assert.match(oku('stat/kaynak/ek8.js'), /b\.trBaslik \|\| b\.title/); assert.match(oku('pls/kaynak/pls-app.js'), /dil: DIL\.dil/); });
summary();
