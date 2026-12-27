/* ==========================================================================
   ACADEX — KAYNAKÇA BİÇİMİ TESTLERİ (tests/analiz-kaynakca.js), 27.12.2026
   analiz/ortak/kaynakca.js: APA 7 cümlesi çözülür, APA 7 / MLA 9 / ISO 690 olarak yeniden yazılır (Stat, SEM, PLS, Power ortak).
   Çalıştırma:  node tests/analiz-kaynakca.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js'); const { test: t, summary } = makeRunner();
const A = path.join(__dirname, '..', 'analiz'), oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n'), K = require('../analiz/ortak/kaynakca.js');
const al = (f, re) => [...oku(f).matchAll(re)].map((m) => (m[1] || m[2]).replace(/\\'/g, "'")).filter((x) => /\(\d{4}\)\. /.test(x));
const stat = al('stat/kaynak/ek8.js', /^  \w+: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)"),?$/gm), pow = al('power/kaynak/pw-metin.js', /^    \w+: '((?:[^'\\]|\\.)*)',?$/gm), sem = al('sem/kaynak/sem-olcut.js', /tam: '((?:[^'\\]|\\.)*)'/g), pls = al('pls/kaynak/pls-cikti.js', /^    \w+: \['((?:[^'\\]|\\.)*)', \[/gm);
const S = (h) => h.replace(/[*_]/g, '');

t('A1 programlardaki bütün kaynaklar çözülür ve APA olarak yazılınca özgün cümleyle birebir aynıdır (künye kaybı yok)', () => {
  assert.ok(stat.length >= 60 && pow.length >= 25 && sem.length >= 6 && pls.length >= 12, [stat.length, pow.length, sem.length, pls.length].join());
  for (const [L, dil] of [[stat, 'tr'], [pow, 'en'], [sem, 'en'], [pls, 'en']]) for (const x of L) { assert.ok(K.coz(x), 'çözülemedi: ' + x); assert.equal(K.yaz(x, { bicim: 'apa', dil }), x); } });
t('A2 her kaynak MLA ve ISO 690 biçiminde yıl, sayfa ve yayın adını korur; "undefined" ya da boş alan yok', () => {
  for (const x of [...stat, ...pow, ...sem, ...pls]) { const r = K.coz(x); for (const bicim of ['mla', 'iso']) for (const dil of ['tr', 'en']) { const y = K.yaz(x, { bicim, dil }); assert.ok(y.includes(r.yil), y); if (r.sayfa) assert.ok(y.includes(r.sayfa), y); if (r.dergi) assert.ok(y.includes(r.dergi), y); assert.doesNotMatch(y, /undefined|\bNaN\b|\s{2}|\.\.|,,/, y); } } });
t('B1 MLA 9: makale, kitap (baskı) ve editörlü bölüm; üç ve daha çok yazarda et al. / vd.', () => {
  assert.equal(K.yaz('Kaplan, E. L., & Meier, P. (1958). Nonparametric estimation from incomplete observations. Journal of the American Statistical Association, 53(282), 457–481.', { bicim: 'mla', dil: 'en' }), 'Kaplan, E. L., and P. Meier. “Nonparametric Estimation from Incomplete Observations.” Journal of the American Statistical Association, vol. 53, no. 282, 1958, pp. 457–481.');
  assert.equal(K.yaz('Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum Associates.', { bicim: 'mla', dil: 'en', egik: ['*', '*'] }), 'Cohen, J. *Statistical Power Analysis for the Behavioral Sciences*. 2nd ed., Lawrence Erlbaum Associates, 1988.');
  assert.match(K.yaz(stat.find((x) => x.startsWith('Levene')), { bicim: 'mla', dil: 'en' }), /edited by I\. Olkin, Stanford University Press, 1960, pp\. 278–292\.$/);
  assert.match(K.yaz(stat.find((x) => x.startsWith('Higgins')), { bicim: 'mla', dil: 'tr' }), /^Higgins, J\. P\. T\., vd\. “/); });
t('B2 ISO 690: soyad büyük harf, yıl yazarın ardında; Türkçe ve İngilizce kısaltmalar', () => {
  const x = 'Kaplan, E. L., & Meier, P. (1958). Nonparametric estimation from incomplete observations. Journal of the American Statistical Association, 53(282), 457–481.';
  assert.equal(K.yaz(x, { bicim: 'iso', dil: 'tr' }), 'KAPLAN, E. L. ve MEIER, P., 1958. Nonparametric estimation from incomplete observations. Journal of the American Statistical Association. Cilt 53, sayı 282, ss. 457–481.');
  assert.match(K.yaz(x, { bicim: 'iso', dil: 'en' }), /^KAPLAN, E\. L\. and MEIER, P\., 1958\..*Vol\. 53, no\. 282, pp\. 457–481\.$/); });
t('C1 metin içi atıf: APA aynen; ISO "(Levene 1960)"; MLA "(Levene)"; istatistikler ve bilinmeyen parantezler değişmez', () => {
  const m = 'Levene testi (Levene, 1960), F(3, 232) = 0.96, (N = 2005), Landis ve Koch (1977), (Mann ve Whitney, 1947; Dunn, 1964).';
  assert.equal(K.atif(m, stat, 'apa'), m);
  assert.equal(K.atif(m, stat, 'iso'), 'Levene testi (Levene 1960), F(3, 232) = 0.96, (N = 2005), Landis ve Koch (1977), (Mann ve Whitney 1947; Dunn, 1964).');
  assert.equal(K.atif(m, stat, 'mla'), 'Levene testi (Levene), F(3, 232) = 0.96, (N = 2005), Landis ve Koch, (Mann ve Whitney; Dunn, 1964).');
  assert.equal(K.atif('(Mann & Whitney, 1947)', stat, 'iso'), '(Mann and Whitney 1947)'); });
t('C2 çözülemeyen kaynak olduğu gibi kalır; bilinmeyen biçim APA sayılır', () => { assert.equal(K.yaz('Serbest metin kaynak', { bicim: 'mla' }), 'Serbest metin kaynak'); assert.equal(K.sec('xyz'), 'apa'); assert.equal(K.sec('iso'), 'iso'); assert.equal(K.bicim(), 'iso'); K.sec('apa'); });
t('D1 dört program modülü gömer ve biçim seçicisi vardır', () => { for (const m of ['stat', 'sem', 'pls', 'power']) assert.match(oku(m + '/index.html'), /const KAYNAKCA = \(\(\) =>/, m);
  assert.match(oku('stat/kaynak/app.js'), /data-\$\{ad\[0\] === 'K' \? 'kb'/); assert.match(oku('pls/kaynak/pls-app.js'), /'data-kb'/); assert.match(oku('power/kaynak/pw-app.js'), /data-kb=/); assert.match(oku('sem/kaynak/sem-olcut.js'), /data-kaynakca-sec/); });
t('E1 27.12.2026 "G*Power" adı yalnız özgün makale adında (Faul ve ark. 2007, 2009) geçer', () => {
  for (const f of ['index.html', 'stat/index.html', 'pls/index.html', 'power/index.html', 'sem/index.html', 'dogruluk/index.html', 'rehber/guc-analizi/index.html']) { const h = oku(f).replace(/\/\*[\s\S]*?\*\//g, ''); for (const m of h.matchAll(/G\*Power/g)) { const c = h.slice(Math.max(0, m.index - 130), m.index + 30); assert.ok(/G\*Power 3(\.1)?:/.test(c) || /split\(GP\)\.join\('G\*Power'\)/.test(c), f + ': …' + c.slice(-90)); } } });
summary();
