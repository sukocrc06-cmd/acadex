/* ==========================================================================
   ACADEX — #81-R1 NOT · DURUM · İSTENEN BÖLÜM · KAPSAM · NÜFUS (tests/sunum-81-not.js)

   NEDEN VAR (04.12.2026, #81-R1 §1): #81'den devreden FAIL'ler.
     - Q-09: konuşmacı notunda dayanaksız sayı (T03 not 5 "40 %", T06 not 6 "5–20 %", T10 not 9 "660"), başka asetatın notu (T03 not 2 = not 3).
     - T09: varsayım bütçeleri (45/62/80 milyon TL) notta "maliyetle gerçekleştiğini" diye; tek ilçe konusunda Karadeniz geneli / Sinop olayları.
     - T03: önerilen pilot notta "başarılı oldu".
     - İstenen bölüm yalnız başlıkla: T01 "bulgular" (gövdede konu bulgusu yok), T02 "effect sizes as reported" (sayı yok),
       T07 "tatbikat planı (Salı/Perşembe)" (günler yok).
   Kurallar genel (senaryo adı yok); her biri gerçek #80 destesi + yeni konu karşı örneği + mutasyonla sınanır.
   ndOnar yalnız not cümlesini çıkarır/nötr cümle yazar; görünür metne dokunmaz (bulgu ve yayın kapısı kalır).
   Çalıştırma:  node tests/sunum-81-not.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = ink) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut('  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi') + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const ND0 = cut('  /* ---------- #79 L-11 NOT', '  /* #81-R1 not son */');
const kur = (nd = ND0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n') + ' };\n' +
  cut('  var hataTuru = function (e) {', '  var outlineNo = 0') + cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') +
  cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') + cut('  var YK_P1 = {', '  var ykBtn = null;') + nd + ';return {bvKur,ndKur,ndBulgu,ndOnar,yayinKarar:typeof yayinKarar==="function"?yayinKarar:null,YK_P1};')(
  arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const K = kur();
const SC = (() => { const p = path.join(__dirname, 'fixtures/b80/senaryolar.json'); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; })();
const FX = (k, KK = K) => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/' + k + '.deck.json'), 'utf8')), s = SC[k];
  d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(s.not)); KK.ndKur(d.butunluk, s.konu, s.not); return d; };
const bul = (d, KK = K) => { const b = []; KK.ndBulgu(d, b); return b; };
const kod = (b) => b.map((z) => z.code + '@' + z.slide).sort();
const mini = (not, konu, slides, ek = {}) => { const d = Object.assign({ lang: 'tr', title: konu, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, ek); d.butunluk = K.bvKur(not); K.ndKur(d.butunluk, konu, not); return d; };
const sl = (h, govde, not, ek = {}) => Object.assign({ id: 's' + Math.random().toString(36).slice(2, 7), lay: 'list', notes: not || '', els: [{ id: 'h', type: 'h', text: h }, { id: 'u', type: 'ul', text: govde }] }, ek);

test('A0 senaryo künyesi fixture\'da (konu + not; komut metni dışında içerik yok)', () => { assert.ok(SC && SC.T01 && SC.T07 && SC.T09.not); });
test('A1 gerçek #80 T01–T10: bulgu kümesi (yalnız gerçek vakalar; T04 karar matrisi, T05/T08 temiz)', () => {
  const T = {}; ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10'].forEach((k) => { T[k] = kod(bul(FX(k))); });
  assert.deepEqual(T.T01, ['SECTION_CONTENT_MISSING@6']); assert.deepEqual(T.T02, ['SECTION_CONTENT_MISSING@6']);
  assert.deepEqual(T.T03, ['ASSUMPTION_AS_ACTUAL@6', 'NOTES_SLIDE_MISMATCH@2', 'NOTES_UNSUPPORTED_CLAIM@5']);
  assert.deepEqual(T.T04, []); assert.deepEqual(T.T05, []); assert.deepEqual(T.T08, []);
  assert.deepEqual(T.T06, ['NOTES_UNSUPPORTED_CLAIM@6']); assert.deepEqual(T.T07, ['SECTION_CONTENT_MISSING@3']);
  assert.deepEqual(T.T09, ['ASSUMPTION_AS_ACTUAL@8', 'CLAIM_SCOPE_TOO_BROAD@3', 'CLAIM_SCOPE_TOO_BROAD@4']); assert.deepEqual(T.T10, ['NOTES_UNSUPPORTED_CLAIM@9']);
});
test('A2 ASSUMPTION_AS_ACTUAL error (P0) → yayın kapısı not_ready; öteki yeni bulgular P1/uyarı', () => {
  assert.equal(ICERIK.ASSUMPTION_AS_ACTUAL[0], 'error'); assert.ok(K.YK_P1.CLAIM_SCOPE_TOO_BROAD && K.YK_P1.METRIC_SOURCE_MISMATCH);
  ['SECTION_CONTENT_MISSING', 'NOTES_UNSUPPORTED_CLAIM', 'NOTES_SLIDE_MISMATCH', 'CLAIM_SCOPE_TOO_BROAD'].forEach((c) => assert.equal(ICERIK[c][0], 'warning', c));
});

/* B — varsayım/plan durumu */
test('B1 yeni konu (TR): varsayım bütçesi "harcandı" → error; "öngörülüyor"/"varsayım" çekinceli cümle temiz', () => {
  const N = 'Varsayım maliyetleri (kurgusal): 14 milyon TL ve 18 milyon TL; kaynağa atıflama.';
  assert.deepEqual(kod(bul(mini(N, 'Bir belediyede bisiklet yolu', [sl('Maliyet', 'Hat A 14 milyon TL\nHat B 18 milyon TL', 'Hat A için 14 milyon TL harcandı.')]))), ['ASSUMPTION_AS_ACTUAL@2']);
  assert.deepEqual(bul(mini(N, 'Bir belediyede bisiklet yolu', [sl('Maliyet', 'Hat A 14 milyon TL\nHat B 18 milyon TL', 'Hat A için 14 milyon TL harcama öngörülüyor.')])), []);
  assert.deepEqual(bul(mini('Maliyet 12 milyon TL oldu.', 'Bisiklet', [sl('Maliyet', 'Hat A 12 milyon TL', 'Hat A 12 milyon TL ile gerçekleşti.')])), [], 'varsayım denmemiş değer');
});
test('B2 yeni konu (EN): proposed pilot "was successful" → error; cited/global pilot, expected result, past real event without plan → clean', () => {
  const N = 'Keep it short.', K0 = 'A remote-work pilot for a 40-person design studio';
  assert.deepEqual(kod(bul(mini(N, K0, [sl('Outcome', 'Pilot goals', 'The pilot was successful and cut overtime.')], { lang: 'en' }))), ['ASSUMPTION_AS_ACTUAL@2']);
  assert.deepEqual(bul(mini(N, K0, [sl('Outcome', 'Pilot goals', 'The pilot is expected to cut overtime.')], { lang: 'en' })), []);
  assert.deepEqual(bul(mini(N, K0, [sl('Evidence', 'Global pilots [1]', 'Global pilots achieved fewer sick days [1].')], { lang: 'en' })), []);
  assert.deepEqual(bul(mini('Show the history.', 'History of the 1990s Mars missions', [sl('Results', 'Mission data', 'The program achieved its goals.')], { lang: 'en' })), [], 'plan/pilot konusu değil');
});

/* C — notta dayanaksız sayı, aynı not */
test('C1 notta sayı: aynı asetatta/konuda/kullanıcı notunda/asetatın kaynağında varsa temiz; başka asetatta olması yetmez', () => {
  const s1 = sl('Gelir', 'Gelir 120 bin TL', 'Gelir 120 bin TL oldu.'), s2 = sl('Gider', 'Gider 80 bin TL', 'Gider 80 bin TL; geçen yıl 120 bin TL idi.');
  assert.deepEqual(kod(bul(mini('Kısa sunum.', 'Kafe bütçesi', [s1, s2]))), ['NOTES_UNSUPPORTED_CLAIM@3']);
  const s3 = sl('Gider', 'Gider 80 bin TL', 'Sektör ortalaması 95 bin TL [1].', { src: ['k1'] });
  assert.deepEqual(bul(mini('Kısa sunum.', 'Kafe bütçesi', [s3], { kaynaklar: [{ sid: 'k1', n: 1, parca: [{ metin: 'Sektörde ortalama gider 95 bin TL.' }] }] })), []);
});
test('C2 iki asetatta birebir aynı not: kendi yazısıyla az örtüşen asetat bulgu alır', () => {
  const N = 'Birinci aşamada hedefler belirlenir. İkinci aşamada araçlar kurulur. Üçüncü aşamada sonuçlar raporlanır ve değerlendirilir.';
  const d = mini('Kısa.', 'Proje', [sl('Neden gerekli', 'Ekip yorgun, verim düşük ve iş yükü artıyor', N), sl('Yol haritası', 'Aşama 1 hedefler\nAşama 2 araçlar\nAşama 3 sonuçlar raporlanır', N)]);
  assert.deepEqual(kod(bul(d)), ['NOTES_SLIDE_MISMATCH@2']);
});

/* D — istenen bölüm gerçek içerikle */
test('D1 yeni konu (TR): parantezli ayrıntı, nicel öğe ve bulgu öğesi; karşılanınca temiz', () => {
  const N = 'Yöntem, bulgular ve haftalık çalışma takvimi (Pazartesi/Çarşamba) olsun.', KONU = 'Lise öğrencilerinde uyku süresi ve not ortalaması';
  const kotu = mini(N, KONU, [sl('Yöntem', 'Anket 320 öğrenciye iki dönem boyunca uygulandı ve uyku günlüğü tutuldu'), sl('Bulgular', 'Örneklem büyüklüğü, anket dönemi ve veri toplama süreci ayrıntılı biçimde özetlendi burada'), sl('Haftalık çalışma takvimi', 'Her gün düzenli tekrar yapılır, akşamları kısa ödev saatleri planlanır ve hafta sonu dinlenilir')]);
  assert.deepEqual(kod(bul(kotu)), ['SECTION_CONTENT_MISSING@3', 'SECTION_CONTENT_MISSING@4']);
  const iyi = mini(N, KONU, [sl('Yöntem', 'Anket 320 öğrenciye iki dönem boyunca uygulandı ve uyku günlüğü tutuldu'), sl('Bulgular', 'Uyku süresi 7 saatin altındaki öğrencilerde not ortalaması daha düşük bulundu ve fark anlamlıydı'), sl('Haftalık çalışma takvimi', 'Pazartesi tekrar ve soru çözümü, Çarşamba deneme sınavı ve hata defteri yapılır her hafta')]);
  assert.deepEqual(bul(iyi), []);
});
test('D2 yeni konu (EN): "effect sizes as reported" sayısız tablo → bulgu; ölçüt listesi ayrı bölüm sayılmaz, matriste ölçütler aranır', () => {
  const N = 'Include methods, effect sizes as reported and a matrix comparing two options on cost, risk and speed.';
  const B = K.ndKur({}, 'x', N).istekBolum; assert.deepEqual(B.map((q) => q.ad), ['methods', 'effect sizes as reported', 'matrix']); assert.deepEqual(B[2].zor, ['cost', 'risk', 'speed']);
  const d = mini(N, 'Feedback timing in adult language classes', [sl('Methods', 'Twelve classroom studies with adult learners were reviewed using a common coding scheme'), sl('Reported effect sizes', 'Studies report medium to large effects for delayed feedback compared with immediate feedback'), sl('Option matrix', 'Option A has low cost and low risk while option B costs more but carries more risk overall')], { lang: 'en' });
  assert.deepEqual(kod(bul(d)), ['SECTION_CONTENT_MISSING@3', 'SECTION_CONTENT_MISSING@4']);
});
test('D3 "değerlendirme" nicel öğe değil; başlıksız istek bulgu verir (yalnız başlık eşleşmesi aranmaz)', () => {
  assert.equal(K.ndKur({}, 'x', 'Süreç, plan ve öz değerlendirme listesi olsun.').istekBolum[2].nicel, 0);
  assert.deepEqual(kod(bul(mini('Giriş, maliyet ve takvim olsun.', 'x', [sl('Giriş', 'Bu sunum projeyi kısaca tanıtır ve neden önemli olduğunu açıklar burada')]))), ['SECTION_CONTENT_MISSING@null', 'SECTION_CONTENT_MISSING@null']);
});

/* E — yerel kapsam, F — nüfus */
test('E1 tek yerel birim: bölge geneli değeri ve başka yerin olayı kapsam işaretsiz → uyarı; "bölge genelinde"/"örneği" temiz', () => {
  const K0 = 'Ege kıyısında bir ilçenin su kesintisi planı';
  assert.deepEqual(kod(bul(mini('Kısa.', K0, [sl('Durum', 'Ege kıyılarının %30’u kuraklık riski taşıyor.\nİzmir’de yeni baraj inşaatı başladı.')]))), ['CLAIM_SCOPE_TOO_BROAD@2']);
  assert.deepEqual(bul(mini('Kısa.', K0, [sl('Durum', 'Ege genelinde kıyıların %30’u kuraklık riski taşıyor.\nİzmir örneği gibi yeni barajlar planlanabilir.')])), []);
  assert.deepEqual(bul(mini('Kısa.', 'Ege kıyı turizmi', [sl('Durum', 'Ege kıyılarının %30’u kuraklık riski taşıyor.')])), [], 'konu yerel birim değil');
});
test('F1 nüfus: satır yaşlıları anıyor, atıflı kaynak yalnız çocuk/ergen → uyarı; aynı nüfus ve sınırlılık cümlesi temiz', () => {
  const kay = [{ sid: 'a', n: 1, title: 'Heat exposure in school children', parca: [{ metin: 'Children aged 6–12 showed more ER visits.' }] }, { sid: 'b', n: 2, title: 'Older adults and heat', parca: [{ metin: 'Older adults had higher morbidity.' }] }];
  assert.deepEqual(kod(bul(mini('Kısa.', 'Isı ve sağlık', [sl('Bulgu', 'Yaşlılarda acil başvurusu arttı [1].')], { kaynaklar: kay }))), ['METRIC_SOURCE_MISMATCH@2']);
  assert.deepEqual(bul(mini('Kısa.', 'Isı ve sağlık', [sl('Bulgu', 'Yaşlılarda morbidite arttı [2].')], { kaynaklar: kay })), []);
  assert.deepEqual(bul(mini('Kısa.', 'Isı ve sağlık', [sl('Sınırlılık', 'Kanıt yalnız çocuklarda; yaşlılara genellenemez [1].')], { kaynaklar: kay })), []);
});

/* G — onarım */
test('G1 ndOnar gerçek desteler: dayanaksız/varsayım/plan not cümlesi çıkar, aynı not nötr cümle olur; görünür metin değişmez', () => {
  const d3 = FX('T03'), g3 = JSON.stringify(d3.slides.map((s) => s.els)); K.ndOnar(d3);
  assert.equal(JSON.stringify(d3.slides.map((s) => s.els)), g3);
  assert.equal(d3.slides[1].notes, '“Dört Günlük Çalışma Haftası Gerekliliği: Verimlilik ve Bağlılık Artışı” konusunu yalnız asetattaki maddelere bağlı kalarak anlat.');
  assert.doesNotMatch(d3.slides[4].notes, /40 %/); assert.doesNotMatch(d3.slides[5].notes, /başarılı oldu/); assert.match(d3.slides[5].notes, /^Şirket, üç aşamalı yol haritasını/);
  const d9 = FX('T09'); K.ndOnar(d9); assert.doesNotMatch(d9.slides[7].notes, /gerçekleştiğini/); assert.match(d9.slides[7].notes, /^Bu sayılar/);
  const d10 = FX('T10'); K.ndOnar(d10); assert.doesNotMatch(d10.slides[8].notes, /660|U\.S\.$/); assert.match(d10.slides[8].notes, /phasing schedule that follows\.$/);
  ['T03', 'T06', 'T09', 'T10'].forEach((k) => { const d = FX(k); K.ndOnar(d); assert.deepEqual(kod(bul(d)).filter((c) => /^(NOTES_|ASSUMPTION)/.test(c)), [], k + ': not kaynaklı bulgu onarımdan sonra kalmaz'); });
  const d9b = FX('T09'); K.ndOnar(d9b); assert.deepEqual(kod(bul(d9b)), ['CLAIM_SCOPE_TOO_BROAD@3', 'CLAIM_SCOPE_TOO_BROAD@4'], 'görünür metin bulgusu kalır');
});
test('G2 not tamamen boşalırsa asetat başlığına bağlı nötr cümle yazılır (yeni olgu yok)', () => {
  const d = mini('Kısa.', 'Kafe bütçesi', [sl('Gider', 'Gider 80 bin TL', 'Geçen yıl 120 bin TL idi.')]); K.ndOnar(d);
  assert.equal(d.slides[1].notes, '“Gider” konusunu yalnız asetattaki maddelere bağlı kalarak anlat.');
});
test('G3 basım hattı: ndKur bvKur\'dan sonra, ndOnar hesap/uydurma onarımından sonra; künyeye yalnız sayı/kök', () => {
  assert.match(ink, /if \(typeof ndKur === 'function'\) ndKur\(bv, o\.topic, o\.not\);/);
  assert.match(cut("if (mode !== 'append' && plotMeta.butunluk && typeof hzOnar === 'function')", 'var fitted = 0;'), /ykUydurOnar\(od\) : 0; var on = typeof ndOnar === 'function' \? ndOnar\(od\)/);
  assert.match(ink, /deck\.butunluk\.istekBolum = bv0\.istekBolum/); assert.match(ink, /if \(typeof ndBulgu === 'function' && typeof gvIcerik === 'function'\) ndBulgu\(d, out\.bulgu\);/);
});

/* M — mutasyonlar */
test('M1 çekince denetimi kaldırılınca "öngörülüyor" cümlesi de error olur (B1 düşer)', () => {
  const K2 = kur(degis(ND0, [["if (!ND_GERCEK.test(r.t) || ND_CEKINCE.test(r.t.replace(ND_GERCEK, ''))) return;", 'if (!ND_GERCEK.test(r.t)) return;']]));
  const N = 'Varsayım maliyetleri (kurgusal): 14 milyon TL; kaynağa atıflama.', d = { lang: 'tr', title: 'x', slides: [{ id: 'k', lay: 'cover', els: [] }, sl('Maliyet', 'Hat A 14 milyon TL', 'Hat A 14 milyon TL gerçekleşti, öngörülüyor.')] };
  d.butunluk = K2.bvKur(N); K2.ndKur(d.butunluk, 'x', N); const b = []; K2.ndBulgu(d, b); assert.equal(b.length, 1);
});
test('M2 kaynak parçası izni kaldırılınca kaynaklı not sayısı da bulgu olur (C1 düşer)', () => {
  const K2 = kur(degis(ND0, [['return !yer[x.v] && !ust[x.v] && !kpS[x.v];', 'return !yer[x.v] && !ust[x.v];']]));
  const d = { lang: 'tr', title: 'Kafe', kaynaklar: [{ sid: 'k1', n: 1, parca: [{ metin: 'Sektörde ortalama gider 95 bin TL.' }] }], slides: [{ id: 'k', lay: 'cover', els: [] }, sl('Gider', 'Gider 80 bin TL', 'Sektör ortalaması 95 bin TL [1].', { src: ['k1'] })] };
  d.butunluk = K2.bvKur('Kısa.'); const b = []; K2.ndBulgu(d, b); assert.equal(b.length, 1);
});
test('M3 parantez ayrıntısı denetimi kaldırılınca T07 Salı/Perşembe eksiği kaçar', () => {
  /* MASTER V3 FINAL FIX-01: aynı denetim artık ndZorVar ile (birebir ya da ≥6 harfli ortak baş: "lifetime" ↔ "lifespan"); mutasyon aynı denetimi kaldırır */
  const K2 = kur(degis(ND0, [["var ek = q.zor.filter(function (z) { return !ndZorVar(z, tum); });", 'var ek = [];']]));
  assert.deepEqual(kod(bul(FX('T07', K2), K2)), []);
});
test('M4 ölçüt birleştirmesi kaldırılınca T04 "lead time" ayrı bölüm sanılır (yanlış pozitif)', () => {
  const K2 = kur(degis(ND0, [["if (son && olcutBas(son.t) && !/^(?:a|an|the|bir)\\s/i.test(f) && f.split(/\\s+/).length <= 3) son.olcut.push(f); else", '']]));
  assert.ok(kod(bul(FX('T04', K2), K2)).length > 0);
});
test('M5 kapsam işareti denetimi kaldırılınca "bölge genelinde" satırı da uyarı alır (E1 düşer)', () => {
  const K2 = kur(degis(ND0, [['if (ND_KAPSAM.test(r.t)) return; var genis', 'var genis']]));
  const N = 'Kısa.', K0 = 'Ege kıyısında bir ilçenin su planı', d = { lang: 'tr', title: K0, slides: [{ id: 'k', lay: 'cover', els: [] }, sl('Durum', 'Ege genelinde kıyıların %30’u risk taşıyor, Ege kıyılarının çoğu kurak.')] };
  d.butunluk = K2.bvKur(N); K2.ndKur(d.butunluk, K0, N); const b = []; K2.ndBulgu(d, b); assert.ok(b.length >= 1);
});
summary();
