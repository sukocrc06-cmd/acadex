/* #ZD Paket E: hesap doğrulama. Yüzde ölçeği (korunan) ve zincirleme eşitlik yanlış pozitifi (gerçek epi kaydı). Ağ yok. */
const assert = require('assert'), fs = require('fs'), path = require('path');
const { makeRunner } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n'), srv = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'sunum-research', 'index.ts'), 'utf8').replace(/\r\n/g, '\n');
const kes = (a, b) => { const x = ink.indexOf(a), y = ink.indexOf(b, x); assert.ok(x > 0 && y > x, a); return ink.slice(x, y); };
const AK = new Function('arr', kes('  var akSayi = ', '  var akEnMi') + ';return { akSatir, akHesap, akSayi };')((x) => (Array.isArray(x) ? x : []));
const yanlis = (t, en = true) => AK.akSatir(t, en).filter((h) => !h.dogru);
test('E1 gerçek epi satırı: zincirleme eşitlik yanlış pozitif vermez', () => {
  assert.equal(yanlis('Exposed risk: R_exp = 120 ÷ (120 + 680) = 120 ÷ 800 = 0.150 (15.0%) [3, 4].').length, 0);
  assert.equal(yanlis('Unexposed risk: R_unexp = 90 ÷ (90 + 1110) = 90 ÷ 1200 = 0.075 (7.5%) [3, 4].').length, 0);
  assert.equal(yanlis('Odds ratio and difference: OR = (120 × 1110) ÷ (680 × 90) = 2.18; absolute difference = 0.150 − 0.075 = 0.075.').length, 0);
});
test('E2 karşı örnek: zincirin SON adımı yanlışsa hâlâ yakalanır (hesap doğrulanıyor, yalnız ara ifade atlanıyor)', () => {
  assert.equal(yanlis('R = 120 ÷ (120 + 680) = 120 ÷ 800 = 0.250').length, 1);
  assert.equal(yanlis('R = 120 ÷ 800 = 0.15').length, 0); assert.equal(yanlis('R = 120 ÷ 800 = 0.5').length, 1);
  assert.equal(yanlis('2 + 3 = 6').length, 1); assert.equal(yanlis('2 + 3 = 5').length, 0);
});
test('E3 yüzde ölçeği korunur (uygulama doğru/yanlış)', () => {
  assert.equal(yanlis('1 ÷ 4 = 25%').length, 0); assert.equal(yanlis('1 ÷ 4 × 100 = 25%').length, 0); assert.ok(yanlis('1 ÷ 4 = 0.25%').length >= 1, 'ham oran % ile yazılamaz');
});
test('E4 farklı alan/dil: finans ve tıp zincirleri', () => {
  assert.equal(yanlis('Net margin = 40000 ÷ 250000 = 0.16 (16%)').length, 0); assert.equal(yanlis('PPV = TP ÷ (TP + FP) = 90 ÷ 100 = 0.9').length, 0);
  assert.equal(yanlis('Marj: 40000 ÷ 250000 = 0,16', false).length, 0); assert.equal(yanlis('Marj: 40000 ÷ 250000 = 0,61', false).length, 1);
});
test('E5 sunucu yüzde kuralı (ghUyum/gorunurHesap) hâlâ yüzde ölçeğini ayırır', () => { assert.ok(srv.includes('yuzOlcekli')); });
summary();
