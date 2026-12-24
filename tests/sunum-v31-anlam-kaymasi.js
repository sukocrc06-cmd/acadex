/* INTEGRITY RECOVERY v3.1 · P0-02: anlam-kayması katmanı (idKaymaUygula) BİRLEŞİK davranışı. Doğru, yeterince desteklenen ifade düşürülmez (dil çifti, olumsuzlanmış yeterlik, eşanlam, edilgen/etken, sözcük sırası);
   gerçek kayma (yön, karşılaştırma, nedensellik, amaç→sonuç, kapsam, kesinlik, yanlış özne) yakalanmaya devam eder. Yerel; model/ağ yok. Mühürlü MUHUR-3 kümesi KULLANILMAZ (geliştirme kümeleri tests/fixtures/academic-integrity-v31/). */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const O = require('./_ai-olc.js'); const I = O.fab('yeni');
const dev = (a) => require('./fixtures/academic-integrity-v31/' + a + '.js');
const karar = (iddia, ps) => I.idKarar(iddia, O.sec(I, ps.map((t, i) => ({ k: i + 1, t }))));
const bayrakli = (r) => { const d = r.durum || 'unverified'; return d === 'partially_supported' || d === 'contradicted' || d === 'unsupported' || (d === 'unverified' && r.kod === 'karisik'); };

test('P1 iki gerçek yanlış pozitif kapandı: diller arası özel ad çifti (Türkiye ↔ Turkey) ve olumsuzlanmış yeterlik (unable to ↔ could not) destekli kalır', () => {
  const a = karar('Türkiye’de enflasyon %64,8 oldu.', ['Turkey’s inflation was 64.8%.']), b = karar('45% of firms were unable to hire in 2023.', ['In 2023, 45% of firms could not hire enough staff.']);
  assert.equal(a.durum, 'supported', JSON.stringify(a)); assert.equal(b.durum, 'supported', JSON.stringify(b));
});
test('P2 karşı örnek: gerçek kayma korunur — çekimser kaynak → kesin iddia ("may not" çekimserdir), olumsuzlanmamış "could" çekimser; yanlış ülke diller arası da bayraklanır', () => {
  assert.notEqual(karar('The drug will always lower blood pressure by 12%.', ['The drug could lower blood pressure by 12% in some patients.']).durum, 'supported');
  assert.notEqual(karar('Sales will fall by 12%.', ['Sales may not fall by 12%, analysts said.']).durum, 'supported', '"may not" çekimser kalır');
  assert.notEqual(karar('Türkiye’de enflasyon %64,8 oldu.', ['Italy’s inflation was 64.8%.']).durum, 'supported', 'yanlış ülke (diller arası)');
});
test('P3 geliştirme kümesi dev-P (40 doğru yeniden ifade, TR/EN dengeli, 8 diller arası): yanlış düşürme ≤ 2/40 (≤%5), doğru iddiaya "çelişki" 0', () => {
  const S = dev('dev-P'); let dus = 0, cel = 0; const ayr = [];
  S.forEach((it) => { const r = karar(it.iddia, it.pasajlar.map((p) => p.t)); if (bayrakli(r)) { dus++; ayr.push(it.id + ':' + r.durum + '/' + r.kod); } if (r.durum === 'contradicted') cel++; });
  assert.ok(dus <= 2, 'yanlış düşürme ' + dus + '/40: ' + ayr.join(', ')); assert.equal(cel, 0, 'doğru iddiaya çelişki');
  assert.equal(S.filter((x) => x.lang === 'tr').length + S.filter((x) => x.lang === 'en').length, 40); assert.ok(Math.abs(S.filter((x) => x.lang === 'tr').length - 20) <= 6, 'TR/EN dengesi');
});
test('P4 gerçek kayma örnekleri (yön, karşılaştırma yönü, yanlış özne, ölçü türü) hâlâ bayraklanır; sayı eşleşmesine rağmen "destekli" denmez', () => {
  [['Traffic deaths rose after the speed limit was lowered.', 'After the speed limit was lowered, traffic deaths fell.'], ['Solar output reached 12 GW.', 'Wind output reached 12 GW.'], ['The average salary was 5,000 TL.', 'The median salary was 5,000 TL.'], ['Kuzey bölgesinde gelir güney bölgesinden daha yüksektir.', 'Güney bölgesinde gelir kuzey bölgesinden daha yüksektir.']]
    .forEach(([i, p]) => assert.ok(bayrakli(karar(i, [p])), i));
});
test('P5 mutasyon: dil kapısı kaldırılırsa Türkiye ↔ Turkey yeniden düşer; yeterlik ayıklaması kaldırılırsa "unable to hire" yeniden düşer (testler düzeltmenin kendisini ölçer)', () => {
  const a = "else if (!kyFarkliDil(metin, cl.t) && kyIkame(metin, cl.t)) k =", b = "bul(KY_CEKIMSER, sbb.replace(KY_YETERSIZ, ' '))";
  const yap = (fn) => { O.Y.mut((k) => { k.ink = fn(k.ink); return k; }); try { return O.fab('yeni'); } finally { O.Y.mut(null); } };
  const k1 = (F) => F.idKarar('Türkiye’de enflasyon %64,8 oldu.', O.sec(F, [{ k: 1, t: 'Turkey’s inflation was 64.8%.' }])).durum, k2 = (F) => F.idKarar('45% of firms were unable to hire in 2023.', O.sec(F, [{ k: 1, t: 'In 2023, 45% of firms could not hire enough staff.' }])).durum;
  const F1 = yap((x) => { assert.equal(x.split(a).length, 2); return x.replace(a, 'else if (kyIkame(metin, cl.t)) k ='); }), F2 = yap((x) => { assert.equal(x.split(b).length, 2); return x.replace(b, 'bul(KY_CEKIMSER, sbb)'); });
  assert.notEqual(k1(F1), 'supported', 'dil kapısı yok → eski yanlış pozitif'); assert.notEqual(k2(F2), 'supported', 'yeterlik ayıklaması yok → eski yanlış pozitif');
  assert.equal(k1(I), 'supported'); assert.equal(k2(I), 'supported');
});
summary();
