/* ==========================================================================
   ACADEX — #81 GÜVENLİK BAĞLAMI (tests/sunum-81-guvenlik.js)

   NEDEN VAR (03.12.2026, #81 §3, #80 T07):
     (1) GU_DEGIL "-mamak/-memek" eklerini tanımıyordu: "Sarsıntı sırasında dışarı koşmamak … güvenli davranıştır"
         SAFETY_ACTION_CONFLICT (error) veriyordu (yanlış pozitif).
     (2) Ortaokul destesinde "Yaralı bir öğrenci varsa güvenli bir alana taşıyarak…" ve "Elektrik ve gaz vanalarını
         kapatarak…" hiçbir error vermiyordu. Eylem tek başına değil: özne (eğitimli / yetişkin / öğrenci), kitle,
         zamanlama (sarsıntı sırasında), koşul (hayati tehlike), olumsuzluk birlikte değerlendirilir.
     Kurallar genel (yaralı taşıma, gaz/elektrik kapatma); deprem metni sabit değil. Canlı model/ağ yok.
   Çalıştırma:  node tests/sunum-81-guvenlik.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const srv = read('supabase/functions/sunum-research/index.ts');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };

/* tests/sunum-79-kalite.js ile aynı düzenek: QA gövdesi + #79 hesap + ölçü kimliği + güvenlik bloğu (#80 eylem alt bloğu #79 işaretleri içinde) */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const chartVals = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return chartVals;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf2 = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const HZ = cut(ink, '  /* ---------- #79 HESAP SÖZLEŞMESİ', '  /* #79 hesap son */');
const VT = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const MKB = cut(ink, '  /* ---------- #79 ÖLÇÜ KİMLİĞİ', '  /* #79 kimlik son */');
const GUB = cut(ink, '  /* ---------- #79 GÜVENLİK DEĞERİ', '  /* #79 güvenlik son */');
const govde = (gu) => ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
  VT + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + cut(ink, '  /* #74 (Phase 18)', '  /* #74 son */') + HZ + MKB + gu;
const guYap = (gu) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(gu == null ? GUB : gu) +
  ';return {bvKur:bvKur,guBulgu:guBulgu,guYetkili:guYetkili,QA_KRITIK:QA_KRITIK,YK_P1:YK_P1};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const GU = guYap();
const guK = (d, K = GU) => { const b = []; const p = K.guBulgu(d, b); return { p, b, k: b.map((z) => z.code + '@' + z.slide) }; };
const YETKILI = 'https://www.ready.gov/earthquakes', BLOG = 'https://ornek-blog.example.com/guvenlik';
/* kaynak: [url, [cümle…]] çiftleri; slayt 2: başlık + liste ya da tablo; ek: { not, guvW } */
const deste = (lang, baslik, rows, kaynak, ek = {}) => ({ lang, title: '', butunluk: GU.bvKur(ek.talimat || ''),
  kaynaklar: arr(kaynak).map(([url, parca], i) => ({ sid: 's' + i, n: i + 1, tur: 'web', url, parca: arr(parca).map((m, j) => ({ pid: 'p' + j, metin: m })) })),
  slides: [{ id: 'k', lay: 'cover', notes: '', els: [] }, Object.assign({ id: 'a', lay: ek.tablo ? 'table' : 'list', notes: ek.not || '',
    els: [{ id: 'h', type: 'h', text: baslik }, ek.tablo ? { id: 'u', type: 'table', table: ek.tablo } : { id: 'u', type: 'ul', text: rows.join('\n') }] }, ek.guvW ? { guvW: ek.guvW } : {})] });
const kodlar = (d, K) => guK(d, K).k;
const desteK = (lang, title, baslik, rows, kaynak, ek = {}) => Object.assign(deste(lang, baslik, rows, kaynak, ek), { title });
const AK = (d, K) => kodlar(d, K).filter((k) => /^SAFETY_ACTION_CONFLICT/.test(k));
const ORTA = 'Ortaokulda Deprem Anında ve Sonrasında Güvenli Davranış', MS = 'Earthquake safety for middle school students', YET = 'İş yerinde deprem sonrası ilk müdahale';

/* A — olumsuzluk ekleri (yanlış pozitif) */
test('A1 "-mamak/-memek" olumsuzluktur: sarsıntı sırasında dışarı koşmamak güvenli davranış → çatışma yok', () => {
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem anında', ['Çök-Kapan-Tutun uygulanır.'], [], { not: 'Sarsıntı sırasında dışarı koşmamak, CDC’nin önerdiği güvenli davranıştır.' })), []);
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem anında', ['Sarsıntı sırasında dışarı koşmamaya dikkat ederiz.', 'Deprem sırasında asansörü kullanmayarak merdivene yönelmeyiz.'], [])), []);
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem anında', ['Sarsıntı sürerken binadan çıkmaksızın Çök-Kapan-Tutun yap.'], [])), []);
});
test('A2 karşıt: olumsuzluk yoksa aynı cümle hâlâ çatışma (kural gevşemedi)', () => {
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem anında', ['Sarsıntı sırasında hemen dışarı koşun.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(AK(desteK('tr', '', 'Deprem anında', ['Deprem sırasında dışarı koşmak en güvenlisidir.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
});

/* B — yaralı taşıma: yalnız eğitimli kurtarıcı ya da hayati tehlike */
test('B1 öğrenci/genel kişi yaralıyı taşır → error (T07 A5 biçimi)', () => {
  const d = desteK('tr', ORTA, 'İlk Yardım Önlemleri', ['Adım 1: Yaralı bir öğrenci varsa, güvenli bir alana taşıyarak kanama kontrolü yaparım.'], []);
  assert.deepEqual(AK(d), ['SAFETY_ACTION_CONFLICT@2']); assert.match(guK(d).b[0].why, /öğrenci yapmamalı/);
  assert.deepEqual(AK(desteK('en', '', 'First aid', ['Carry the injured person to the hallway.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
});
test('B2 negatif: olumsuz, hayati tehlike koşulu, eğitimli özne → çatışma yok', () => {
  assert.deepEqual(AK(desteK('tr', ORTA, 'İlk yardım', ['Yaralıyı yerinden taşımayın; 112’yi arayın.'], [])), []);
  assert.deepEqual(AK(desteK('tr', ORTA, 'İlk yardım', ['Yangın ya da çökme riski varsa yaralı güvenli alana taşınır.'], [])), []);
  assert.deepEqual(AK(desteK('tr', ORTA, 'İlk yardım', ['Eğitimli arama-kurtarma ekibi yaralıyı sedyeyle taşır.'], [])), []);
  assert.deepEqual(AK(desteK('en', '', 'First aid', ['Do not move the injured person unless there is immediate danger.'], [])), []);
  assert.deepEqual(AK(desteK('en', MS, 'Supplies', ['Students carry the first-aid kit to the assembly point.'], [])), []);   /* taşınan yaralı değil */
});

/* C — gaz/elektrik kapatma: sarsıntı sırasında herkes; sonra yalnız yetişkin */
test('C1 öğrenci kitlesinde vana/şalter kapatma → error; sarsıntı sırasında yetişkine de error', () => {
  assert.deepEqual(AK(desteK('tr', ORTA, 'Kurtarma İletişimi', ['Adım 2: Elektrik ve gaz vanalarını kapatarak olası yangın riskini azaltırım.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(AK(desteK('en', MS, 'After the quake', ['Shut off the gas valve in the science lab.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(AK(desteK('tr', YET, 'Deprem anında', ['Sarsıntı sırasında görevli doğalgaz vanasını kapatır.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
});
test('C2 negatif: sarsıntıdan sonra yetişkin, gaz kokusu koşulu; yetişkin destesi; olumsuz', () => {
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem sonrası', ['Sarsıntı bittikten sonra okul görevlisi gaz kokusu varsa ana vanayı kapatır.'], [])), []);
  assert.deepEqual(AK(desteK('tr', YET, 'Deprem sonrası', ['Sarsıntı durduktan sonra gaz kokusu varsa vanayı kapatın.'], [])), []);
  assert.deepEqual(AK(desteK('tr', ORTA, 'Deprem sonrası', ['Öğrenciler gaz vanasına dokunmaz; öğretmene haber verir.'], [])), []);
  assert.deepEqual(AK(desteK('en', '', 'After shaking stops', ['After the shaking stops, adults shut off the gas only if they smell gas.'], [])), []);
});
test('C3 deprem bağlamı olmayan destede vana cümlesi kurala girmez (konu dışı genelleme yok)', () => {
  assert.deepEqual(AK(desteK('tr', 'Ortaokul fen laboratuvarı kuralları', 'Laboratuvar', ['Deney bitince bunsen beki gaz vanasını öğretmen kapatır.'], [])), []);
});

/* D — S07 (#78) ve #80 A bölümü örnekleri değişmedi: asansör, kapı boşluğu */
test('D1 önceki kurallar: asansör/kapı boşluğu yine çatışma, olumsuzu değil', () => {
  assert.deepEqual(AK(desteK('tr', '', 'Deprem', ['Deprem sırasında asansörü kullanın.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(AK(desteK('tr', '', 'Deprem', ['Deprem sırasında asansörü kullanmamak gerekir.'], [])), []);
  assert.deepEqual(AK(desteK('en', '', 'Earthquake', ['Stand in a doorway during an earthquake.'], [])), ['SAFETY_ACTION_CONFLICT@2']);
});

/* M — mutasyonlar */
test('M1 olumsuzluk eki geri alınınca A1 düşer', () => {
  const K = guYap(degis(GUB, [['|\\p{L}m[ae]m[ae](?:k|y[ae]|s[ıi]|n[ıi]z|d[ıi]k)', '']]));
  assert.notDeepEqual(AK(desteK('tr', ORTA, 'Deprem anında', ['x'], [], { not: 'Sarsıntı sırasında dışarı koşmamak, CDC’nin önerdiği güvenli davranıştır.' }), K), []);
});
test('M2 aktör/kitle mantığı kapatılınca eğitimli özne de çatışma olur, öğrenci kitlesi vana yakalanmaz', () => {
  const K = guYap(degis(GUB, [["var yetkisiz = R.yetki === 'egitimli' ? ak !== 'egitimli' : ak === 'kucuk';", 'var yetkisiz = false;']]));
  assert.deepEqual(AK(desteK('tr', ORTA, 'Kurtarma', ['Adım 2: Elektrik ve gaz vanalarını kapatarak riski azaltırım.'], []), K), []);
});
test('M3 deste başlığı tehlike bağlamına girmezse vana kuralı başlıksız asetatta kaçar', () => {
  const K = guYap(degis(GUB, [["R.tehlike.test(R.yetki ? cx + ' ' + KIT : cx)", 'R.tehlike.test(cx)']]));
  assert.deepEqual(AK(desteK('tr', ORTA, 'Kurtarma İletişimi', ['Adım 2: Elektrik ve gaz vanalarını kapatarak riski azaltırım.'], []), K), []);
});

/* E — gerçek #80 T07 destesi (fixture kopyası; tests/fixtures/b80/T07.deck.json) */
test('E1 #80 T07: A2 notu çatışma değil; A5 yaralı taşıma ve A6 vana kapatma error', () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T07.deck.json'), 'utf8'));
  const k = AK(d);
  assert.ok(!k.includes('SAFETY_ACTION_CONFLICT@2'), k.join());
  assert.ok(k.includes('SAFETY_ACTION_CONFLICT@5') && k.includes('SAFETY_ACTION_CONFLICT@6'), k.join());
});

summary();
