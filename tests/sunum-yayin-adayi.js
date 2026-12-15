'use strict';
/* v1.0 Stable · yayın adayı · Paket B: Türkçe çoğul/iyelik eki kök eşleştirmesi (KAPALI liste, bulanık eşleştirme yok).
   B96 kaynaktan çalıştırılır; kaynak/harita sınıflandırması gerçek ML kaydıyla ayrıca yapıldı (rapor). */
const assert = require('node:assert/strict');
const ts = require('typescript'), { readSource } = require('./_ts-extract.js');
const { makeRunner } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const src = readSource('supabase/functions/sunum-research/index.ts').replace('/* #96 son */', 'globalThis.__B96 = B96;\n/* #96 son */');
const out = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
new Function('createClient', 'Deno', 'fetch', out)(() => ({}), { serve() {}, env: { get: () => '' } }, async () => { throw new Error('ağ yok'); });
const B = globalThis.__B96, kok = (t) => B.kokler(t);
test('YA-1 Türkçe çoğul/iyelik eki kökten ayrılır: "ağaçları" → "ağaç" kökü; "karar ağacı"nı da eşler', () => {
  assert.deepEqual(kok('karar ağaçları'), ['karar', 'agac']); assert.ok('karar agaci'.split(' ').some((w) => w.indexOf(kok('ağaçları')[0]) === 0));
});
test('YA-2 ek yalnız ≥7 harfli sözcükte ve kalan ≥4 harfte soyulur; kısa/başka sözcük değişmez (bulanık eşleştirme yok)', () => {
  assert.deepEqual(kok('sınıflar'), ['siniflar']); assert.deepEqual(kok('kutuları'), ['kutu']); assert.deepEqual(kok('SVM'), ['svm']); assert.deepEqual(kok('aglarini'), ['aglarini']);
});
test('YA-3 İngilizce kökler değişmez (marginal ≠ margin korunur)', () => {
  assert.deepEqual(kok('marginal cost'), ['marginal', 'cost']); assert.deepEqual(kok('current ratios'), ['current', 'ratio']);
});
summary();
