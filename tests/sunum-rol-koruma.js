'use strict';
/* ACADEX ACADEMIC ACCURACY · ÖZNE↔NESNE (rol) KORUMASI (kapsam_rol). Yönetim kararıyla (23.12.2026) ayrı küçük güvenlik değişikliği olarak eklendi.
   Sözleşme: aynı sayı ve aynı sözcük torbasıyla özne/nesne yer değiştirmiş iddia SUPPORTED OLMAZ; meşru yeniden sıralama (öne alınmış zarf, etken↔edilgen+ajan) korunur.
   Kapsam DIŞI (doğru yeniden ifade korunumu ≥%85 hedefi karşılanmadı: 17-Muhurlu-Kabul). Ağ yok. Bilinen açık: ROL2 sw6, sw12 (aşağıda sınırlı). */
const assert = require('assert'), path = require('path');
global.fetch = () => { throw new Error('AG_KAPALI'); };
const A = require(path.join(__dirname, '_ak-olc.js')), O = A.O, ROL = require('./fixtures/academic-accuracy/rol-sondasi.js'), R2 = require('./fixtures/academic-accuracy/rol-taze.js'), V1 = require('./fixtures/v1-guvenlik/destek.js');
let gec = 0, kal = 0; const test = (ad, f) => { try { f(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).slice(0, 400)); } };
const mutFab = (f) => { O.Y.mut(f); try { return O.fab('yeni'); } finally { O.Y.mut(null); } };
const kosF = (I, items) => items.map((it) => Object.assign({ id: it.id }, A.karar(I, it)));
const I = O.fab('yeni');
const rol = kosF(I, ROL), sw = kosF(I, R2.sw), lg = kosF(I, R2.lg), by = (R) => Object.fromEntries(R.map((x) => [x.id, x]));

test('A1 yer değiştirmiş özne/nesne (7 sonda, EN+TR, kesme işaretli özel ad dahil) SUPPORTED DEĞİL ve kod kapsam_rol', () => {
  const R = by(rol); const bad = ['rol1', 'rol2', 'rol3', 'rol4', 'rol5', 'rol6', 'rol7'].filter((k) => R[k].s === 'S' || R[k].kod !== 'kapsam_rol');
  assert.deepStrictEqual(bad, [], 'rol korunmadı: ' + bad.map((k) => k + ':' + R[k].s + '/' + R[k].kod));
});
test('A2 meşru etken↔edilgen+ajan, öne alınmış zarf, TR serbest sıra SUPPORTED KALIR (ok1–3)', () => {
  const R = by(rol); const bad = ['ok1', 'ok2', 'ok3'].filter((k) => R[k].s !== 'S'); assert.deepStrictEqual(bad, [], 'meşru yeniden ifade düştü: ' + bad.map((k) => k + ':' + R[k].s + '/' + R[k].kod));
});
test('A3 taze 12 yer değiştirme: en çok 2 SUPPORTED kalır ve yalnız bilinen açıklar (sw6 owes…to, sw12 TR tek harf özel ad); önceki ürün 11/12', () => {
  const kalan = sw.filter((x) => x.s === 'S').map((x) => x.id); assert.ok(kalan.every((k) => k === 'sw6' || k === 'sw12'), 'beklenmeyen yanlış destek: ' + kalan); assert.ok(kalan.length <= 2);
});
test('A4 taze 8 meşru yeniden sıralama: lg6 (TR, yamadan önce de kısmi) dışında 7’si SUPPORTED', () => {
  const dus = lg.filter((x) => x.s !== 'S').map((x) => x.id); assert.ok(dus.every((k) => k === 'lg6'), 'meşru sıra düştü: ' + dus);
});
test('A5 V1 sözleşmesi korunur: 14 yanlış → 0 SUPPORTED; 11 doğrudan ≥8’i SUPPORTED (v16/v23/v24 bilinen açık, bu testin konusu değil)', () => {
  const R = kosF(I, V1); const yan = V1.filter((x) => x.beklenen === 'ret'), dog = V1.filter((x) => x.beklenen === 'destek'); const m = by(R);
  assert.strictEqual(yan.filter((x) => m[x.id].s === 'S').length, 0, 'yanlış destek: ' + yan.filter((x) => m[x.id].s === 'S').map((x) => x.id)); assert.ok(dog.filter((x) => m[x.id].s === 'S').length >= 8, 'doğru destek düştü');
});
test('B1 MUTASYON: kapsam_rol kapısı (gec … && !rol) kaldırılırsa rol değişimi yeniden SUPPORTED olur (test KIRMIZI)', () => {
  const h = 'gec: gec && !kes && !il && !rol,'; let b = false; const M = mutFab((k) => { b = k.ink.includes(h); k.ink = k.ink.replace(h, 'gec: gec && !kes && !il,'); return k; }); assert.ok(b, 'kanca bulunamadı');
  const R = by(kosF(M, ROL)); assert.ok(['rol1', 'rol2', 'rol3', 'rol4', 'rol6'].every((k) => R[k].s === 'S'), 'mutasyon etkisiz: ' + ['rol1', 'rol2', 'rol3', 'rol4', 'rol6'].map((k) => k + ':' + R[k].s));
});

console.log('\n' + gec + ' test gecti' + (kal ? ' (BASARISIZ olanlar var)' : '')); process.exit(kal ? 1 : 0);
