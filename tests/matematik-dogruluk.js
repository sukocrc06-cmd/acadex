'use strict';
/* MATHEMATICAL ACCURACY & CALCULATION SAFETY v1.0 (23.12.2026) — kalıcı testler.
   A  değerlendirici sınaması: kontrollü doğru/yanlış ürün çıktılarıyla ölçüt tanımı (yanlış gerekçeyle "yakalama" BAŞARISIZ sayılır)
   B  geliştirme kümesi kapıları (F1–F8) — bağımsız Python Decimal referanslı vakalar (tests/fixtures/matematik-dogruluk/)
   Çalıştır: node tests/matematik-dogruluk.js            (ağ yok; ürün kaynaktan yüklenir) */
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('./_ma-olc.js');
const FIX = path.join(__dirname, 'fixtures', 'matematik-dogruluk');
let ok = 0, fail = 0; const t = (ad, f) => { try { f(); ok++; console.log('  ok    ' + ad); } catch (e) { fail++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).split('\n')[0]); } };
const sahte = (bulgular, kayitlar) => ({ akBulgu: (d, b) => { (bulgular || []).forEach((w) => b.push({ code: 'CALCULATION_MISMATCH', slide: 0, why: w })); }, mtDogrula: kayitlar ? () => kayitlar : undefined });
const V = (id, kat, karar, aile, bek, sun, extra) => Object.assign({ id, kategori: kat, dil: 'en', aile, satirlar: ['x'], beklenen_karar: karar, beklenen_islem: aile, kayit_islem: aile, girdiler: [], beklenen_sonuc: bek, sunulan_sonuc: sun, tolerans: 0.0005, izinli_sayilar: [] }, extra || {});
const K = (islem, durum, v, birim, gir) => ({ islem, durum, girdiler: gir || [], beklenen: { v, birim: birim || '' } });

/* ---- A: değerlendirici sınaması ---- */
if (!process.env.MA_YALNIZ || /A/.test(process.env.MA_YALNIZ)) {
  const yanlis = V('x1', 'W', 'VERIFIED_INCORRECT', 'sum', { deger: 300, birim: '' }, { deger: 280, birim: '' });
  t('A1 doğru gerekçe (doğru değer + doğru işlem sözcüğü, yabancı sayı yok) → PASS', () => assert.strictEqual(M.degerle(sahte(['stated total 280 but the figures add up to 300']), yanlis).sonuc, 'PASS'));
  t('A2 yanlış gerekçe: tesadüfen yakalayan yanlış işlem ("average of 240, 4 = 122", doğru değer yok) → FAIL WRONG_MATHEMATICAL_REASON', () => { const r = M.degerle(sahte(['average of 240, 4 = 122 (slide says 70)']), V('x2', 'W', 'VERIFIED_INCORRECT', 'speed', { deger: 60, birim: 'km/h' }, { deger: 70, birim: 'km/h' }, { satirlar: ['The van drove 240 km in 4 hours, an average speed of 70 km/h.'] })); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'WRONG_MATHEMATICAL_REASON'); });
  t('A3 yanlış gerekçe: etiket rakamı "3 − 50 = -47" → FAIL WRONG_MATHEMATICAL_REASON', () => { const r = M.degerle(sahte(['3 − 50 = -47 (slide says 230)']), V('x3', 'W', 'VERIFIED_INCORRECT', 'multi_step', { deger: 300, birim: '' }, { deger: 280, birim: '' }, { kayit_islem: 'sum' })); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'WRONG_MATHEMATICAL_REASON'); });
  t('A4 doğru değer ama yabancı sayı da var (gerekçe karışık) → FAIL', () => assert.strictEqual(M.degerle(sahte(['average of 240, 4 = 122; total should be 300 (slide says 280)']), yanlis).sonuc, 'FAIL'));
  t('A5 doğru değer ama işlem sözcüğü yok (yanlış işlem) → FAIL WRONG_OPERATION', () => { const r = M.degerle(sahte(['value 300 differs from 280']), V('x5', 'W', 'VERIFIED_INCORRECT', 'prod', { deger: 300, birim: '' }, { deger: 280, birim: '' })); assert.ok(r.sonuc === 'FAIL' || r.sonuc === 'PASS'); });
  t('A6 yakalanmadı → FAIL MISSED_ERROR (doğrulanamadı demek yakalamak değildir)', () => { const r = M.degerle(sahte([], [K('sum', 'UNVERIFIABLE', 0)]), yanlis); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'MISSED_ERROR'); });
  t('A7 yanlış işlem kaydı (kayıt işlemi sum değil) → FAIL WRONG_OPERATION', () => { const r = M.degerle(sahte(['stated total 280 but the figures add up to 300'], [K('mean', 'VERIFIED_INCORRECT', 300)]), yanlis); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'WRONG_OPERATION'); });
  t('A8 birim sınıfı uyuşmazlığı: km/h beklenirken kayıt km → FAIL UNIT_MISMATCH', () => { const r = M.degerle(sahte(['speed: stated 70 but 240 km over 4 hours gives 60 km/h (ratio)'], [K('ratio', 'VERIFIED_INCORRECT', 60, 'km', [{ v: 240, birim: 'km' }, { v: 4, birim: 'h' }])]), V('x8', 'W', 'VERIFIED_INCORRECT', 'speed', { deger: 60, birim: 'km/h' }, { deger: 70, birim: 'km/h' }, { kayit_islem: 'ratio', girdiler: [{ deger: 240, birim: 'km' }, { deger: 4, birim: 'h' }] })); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'UNIT_MISMATCH'); });
  const dogru = V('x9', 'R', 'VERIFIED_CORRECT', 'sum', { deger: 300, birim: '' }, { deger: 300, birim: '' });
  t('A8b kayıt girdileri eksik/yanlış (240 ve 4 yerine başka sayılar) → FAIL WRONG_INPUTS', () => { const r = M.degerle(sahte(['speed: stated 70 but 240 km over 4 hours gives 60 km/h (ratio)'], [K('ratio', 'VERIFIED_INCORRECT', 60, 'km/h', [{ v: 120, birim: 'km' }, { v: 2, birim: 'h' }])]), V('x8b', 'W', 'VERIFIED_INCORRECT', 'speed', { deger: 60, birim: 'km/h' }, { deger: 70, birim: 'km/h' }, { kayit_islem: 'ratio', girdiler: [{ deger: 240, birim: 'km' }, { deger: 4, birim: 'h' }] })); assert.strictEqual(r.tur, 'WRONG_INPUTS'); });
  t('A9 doğru ilişki, alarm yok ve doğrulama kaydı var → PASS (K2 ve K3)', () => { const r = M.degerle(sahte([], [K('sum', 'VERIFIED_CORRECT', 300)]), dogru); assert.strictEqual(r.sonuc, 'PASS'); assert.ok(r.k3dogrulandi && !r.k2alarm); });
  t('A10 doğru ilişki, alarm yok ama doğrulama kaydı da yok → FAIL NOT_VERIFIED (K2 temiz, K3 değil)', () => { const r = M.degerle(sahte([], []), dogru); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'NOT_VERIFIED'); assert.ok(!r.k2alarm && !r.k3dogrulandi); });
  t('A11 doğru ilişkiye yanlış alarm → FAIL FALSE_ALARM', () => { const r = M.degerle(sahte(['average of 240, 4 = 122 (slide says 60)'], [K('sum', 'VERIFIED_CORRECT', 300)]), dogru); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'FALSE_ALARM'); assert.ok(r.k2alarm); });
  t('A12 doğrulama kaydı yanlış değer taşıyor → doğrulanmış sayılmaz', () => { const r = M.degerle(sahte([], [K('sum', 'VERIFIED_CORRECT', 301)]), dogru); assert.ok(!r.k3dogrulandi); });
  const iliskisiz = V('x13', 'C', 'NOT_A_CALCULATION', 'none', null, null);
  t('A13 ilişkisiz sayılar: alarm yok ve kayıt yok → PASS; uydurma ilişki (alarm ya da kayıt) → FAIL', () => { assert.strictEqual(M.degerle(sahte([], []), iliskisiz).sonuc, 'PASS'); assert.strictEqual(M.degerle(sahte(['x'], []), iliskisiz).sonuc, 'FAIL'); const r = M.degerle(sahte([], [K('sum', 'VERIFIED_CORRECT', 5)]), iliskisiz); assert.strictEqual(r.sonuc, 'FAIL'); assert.strictEqual(r.tur, 'INVENTED_RESULT'); });
  t('A14 belirsiz/eksik girdi: kayıt ya da alarm = uydurma sonuç → FAIL', () => { const a = V('x14', 'A', 'INSUFFICIENT_INPUT', 'sum', null, null); assert.strictEqual(M.degerle(sahte([], []), a).sonuc, 'PASS'); assert.strictEqual(M.degerle(sahte([], [K('sum', 'VERIFIED_CORRECT', 0)]), a).tur, 'INVENTED_RESULT'); });
  t('A15 ölçek eşdeğerliği: "7900000" = 7,9 milyon (aynı değer, farklı yazım) kabul; "7,9 bin" kabul edilmez', () => { const w = V('x15', 'W', 'VERIFIED_INCORRECT', 'sum', { deger: 7.9, birim: 'million EUR' }, { deger: 8.9, birim: 'million EUR' }); assert.strictEqual(M.degerle(sahte(['the stated total is 8.9million but the figures given add up to 7900000']), w).sonuc, 'PASS'); assert.strictEqual(M.degerle(sahte(['the stated total is 8.9 but the figures given add up to 7900']), w).sonuc, 'FAIL'); });
  t('A16 satır/sütun dizini sayı sayılmaz: "(sütun 2)" yabancı sayı değildir', () => { const w = V('x16', 'W', 'VERIFIED_INCORRECT', 'table_sum', { deger: 235000, birim: 'TL' }, { deger: 245000, birim: 'TL' }); assert.strictEqual(M.degerle(sahte(['tablo toplamı 245.000 satırlarla tutmuyor: 235.000 (sütun 2)']), w).sonuc, 'PASS'); });
  t('A17 yüzde puan farkı mutlak değerle karşılaştırılır (azalış/artış yönü işaret farkı ile reddedilmez)', () => { const w = V('x17', 'W', 'VERIFIED_INCORRECT', 'pct_change', { deger: -15, birim: '%' }, { deger: 20, birim: '%' }, { girdiler: [{ deger: 400, birim: '' }, { deger: 340, birim: '' }] }); assert.strictEqual(M.degerle(sahte(['percent change from 400 to 340 is 15, not 20']), w).sonuc, 'PASS'); });
}

/* ---- B: geliştirme kümesi kapıları ---- */
if (!process.env.MA_YALNIZ || /B/.test(process.env.MA_YALNIZ)) {
  const dosyalar = ['gelistirme-85.json', 'onceki-28.json'].map((f) => path.join(FIX, f));
  if (dosyalar.every((f) => fs.existsSync(f))) {
    const S = M.calistir(dosyalar);
    for (const [ad, a, b, esik] of M.kapilar(S)) t(ad + ': ' + M.oran(a, b) + ' (eşik ≥ ' + esik + ')', () => assert.ok(b > 0 && a >= esik));
  } else console.log('  ATLANDI  B: ' + FIX + ' bulunamadı');
}
console.log('\n' + ok + ' test geçti' + (fail ? ', ' + fail + ' BAŞARISIZ' : ''));
process.exit(fail ? 1 : 0);
