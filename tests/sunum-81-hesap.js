/* ==========================================================================
   ACADEX — #81 HESAP DENETİMİ · AZALMA · DÖNEM ARALIĞI · CAGR (tests/sunum-81-hesap.js)

   NEDEN VAR (04.12.2026, #81 §9, #80 T05):
     T05 destesinde yanlış hesaplar (%9,5 başvuru; %14,5 / %37 / %13,4 bekleme düşüşü) bulgusuz kaldı. Kök nedenler:
     (1) hzAnar yalnız artış fiilini tanıyordu (azalma iddiası sınanmadı), (2) "2022–2024" / "2021'den itibaren" gibi
     dönem aralıkları hesaplanmıyordu, (3) CAGR aritmetik ortalama sanılıyordu, (4) "Ortalama bekleme" metrik adı HZ_KIYAS
     ("ortalama") yüzünden kıyas cümlesi sayılıp atlanıyordu, (5) "2020→2024" yıl aralığı "hesapla" adlı sahte seri üretiyordu.
     Kurallar genel: düzey değerleri olan her kullanıcı serisi için geçerli; konu/sayı sabiti yok.
   Çalıştırma:  node tests/sunum-81-hesap.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
const VT0 = cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const HZ0 = cut('  /* ---------- #79 HESAP SÖZLEŞMESİ', '  /* #79 hesap son */');
const kur = (hz = HZ0, vt = VT0) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n') + ' };\n' +
  cut('  var hataTuru = function (e) {', '  var outlineNo = 0') + vt + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut('  var YK_P1 = {', '  var ykBtn = null;') + cut('  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + hz + ';return {bvKur,hzBulgu,hzCagr};')(
  arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const K = kur();
const NOT5 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T05.not.txt'), 'utf8').split('---\n')[1];
const T05 = (KK = K) => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T05.deck.json'), 'utf8')); d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(NOT5)); return d; };
const bul = (d, KK = K) => { const b = []; KK.hzBulgu(d, b); return b.filter((z) => z.code === 'CALCULATION_MISMATCH'); };
const yer = (b) => b.map((z) => z.slide).sort((a, c) => a - c);
const BEK = [5, 6, 8, 10, 11];

test('A1 gerçek #80 T05: yanlış hesaplar 5, 6, 8, 10 ve 11 (not) asetatlarında; doğru %28,4 ve %6,4 bulgu değil', () => {
  const b = bul(T05()); assert.deepEqual(yer(b), BEK);
  assert.ok(b.every((z) => z.severity === 'warning'));
  assert.ok(!b.some((z) => /(^|[^\d])(28[.,]4|6[.,]4)%/.test(z.why.split('≠')[0])), 'doğru değer bulgu olmamalı');
  assert.match(b.find((z) => z.slide === 11).why, /^notta /);
  assert.match(b.find((z) => z.slide === 5).why, /9[.,]5%/); assert.match(b.find((z) => z.slide === 6).why, /14[.,]5%/);
});
test('A2 künye: "2020→2024" sahte seri üretmez; büyüme kaydında CAGR (bileşik) ve düzey değerleri var', () => {
  const B = K.bvKur(NOT5);
  assert.ok(!arr(B.seri).some((s) => /hesapla/i.test(s.ad || '')), 'hesapla adlı seri olmamalı');
  const h = arr(B.hesap).find((x) => x.tur === 'buyume' && /başvuru/i.test(x.ad || ''));
  assert.ok(h && arr(h.v).length >= 2, 'düzey v'); assert.equal(h.ek.cagr, 6.4519);
  assert.equal(K.hzCagr({ donem: ['2020', '2024'] }, [100, 200]), 18.9207, 'yıl farkı (4), aralık sayısı değil');
  assert.equal(K.hzCagr({ donem: [] }, [100, null, 200]), 41.4214);
  assert.equal(K.hzCagr({ donem: ['2020', '2021'] }, [-5, 10]), null, 'işaret değişince yok');
});
const sent = (not, satir) => { const d = { lang: 'tr', title: '', butunluk: K.bvKur(not), slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Sonuç' }, { id: 'u', type: 'ul', text: satir }] }] }; return yer(bul(d)); };
const NOTX = 'Tablo (örnek veri):\n| Yıl | Sipariş | Teslim süresi (gün) |\n|---|---|---|\n| 2019 | 500 | 40 |\n| 2020 | 520 | 36 |\n| 2021 | 560 | 30 |\n| 2022 | 600 | 32 |\nSipariş artışını 2019→2022 toplam yüzde değişim olarak hesapla.';
const S = (t) => sent(NOTX, t);
test('B1 yeni konu (karşı örnek): azalma iddiası sınanır; doğru değer bulgu değil', () => {
  assert.deepEqual(S('Teslim süresi 2019–2022 arasında %20 azaldı.'), [], '40→32 = −%20');
  assert.deepEqual(S('Teslim süresi 2019–2022 arasında %35 azaldı.'), [2]);
  assert.deepEqual(S('Teslim süresi toplamda %20 kısaldı.'), [], 'dönemsiz: ilk→son');
});
test('B2 dönem aralığı: iki dönem arası ve "itibaren" son döneme kadar', () => {
  assert.deepEqual(S('Teslim süresi 2020 ile 2021 arasında %16,7 düştü.'), [], '36→30');
  assert.deepEqual(S('Teslim süresi 2021\'den itibaren %6,7 arttı.'), [], '30→32');
  assert.deepEqual(S('Teslim süresi 2021\'den itibaren %25 arttı.'), [2]);
});
test('B3 "Ortalama" metrik adının parçasıysa kıyas sayılmaz; gerçek kıyas cümlesi yine atlanır', () => {
  const N2 = NOTX.replace(/Teslim süresi/g, 'Ortalama teslim süresi');
  assert.deepEqual(sent(N2, 'Ortalama teslim süresi toplamda %35 azaldı.'), [2]);
  assert.deepEqual(sent(N2, 'Ortalama teslim süresi toplamda %20 azaldı.'), []);
  assert.deepEqual(S('Teslim süresi sektör ortalamasının %35 altında.'), [], 'kıyas cümlesi hesap iddiası değil');
});
test('B4 yıl aralığı seri değildir; gerçek değer serisi okunur', () => {
  const B = K.bvKur('Yıl: 2019 / 2020\nSatış: 10 / 12\nDeğişimi 2019→2020 hesapla.');
  assert.ok(!arr(B.seri).some((s) => arr(s.d).every((v) => v >= 1900 && v <= 2100)), 'yıl serisi olmamalı');
  assert.ok(arr(B.seri).some((s) => /satış/i.test(s.ad) && s.d.join() === '10,12'));
});
const NOT10 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.not.txt'), 'utf8').split('---\n')[1];
const T10 = (KK = K) => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.deck.json'), 'utf8')); d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(NOT10)); return d; };
test('B6 yön: hiç azalmayan seriye azalma iddiası bağlanmaz (gerçek T10 asetat 4 "%50–60 talep azalması" kaynaklı başka nicelik)', () => {
  assert.deepEqual(yer(bul(T10())), [], 'T10 hesap bulgusu yok (110% ykUydur\'un işi)');
  assert.deepEqual(S('Teslim süresi 2021\'den itibaren %25 azaldı.'), [2], 'azalan dönemi olan seride yanlış azalma yine bulgu');
});
const mut = (M, vt) => kur(degis(HZ0, M), vt ? degis(VT0, vt) : VT0);
test('M1 azalma fiili kaldırılınca bekleme hesapları (6, 8, 10, 11) bulgusuz kalır', () => {
  const K2 = mut([['return (HZ_BUY.test(k) || HZ_AZAL.test(k) && hzAzalVar(h)) && hzAdVar(k, h);', 'return HZ_BUY.test(k) && hzAdVar(k, h);']]);
  assert.notDeepEqual(yer(bul(T05(K2), K2)), BEK);
});
test('M2 aralık hesabı kapatılınca doğru dönem değeri yanlış pozitif olur ya da yanlış kaçar', () => {
  const K2 = mut([['    if (!v.length) return o;\n    if (idx.length >= 2)', '    return o;\n    if (idx.length >= 2)']]);
  const d1 = S('Teslim süresi 2020 ile 2021 arasında %16,7 düştü.');
  const K2S = (t) => { const d = { lang: 'tr', title: '', butunluk: K2.bvKur(NOTX), slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Sonuç' }, { id: 'u', type: 'ul', text: t }] }] }; return yer(bul(d, K2)); };
  assert.deepEqual(d1, []); assert.deepEqual(K2S('Teslim süresi 2020 ile 2021 arasında %16,7 düştü.'), [2]);
});
test('M3 hzAdsiz kaldırılınca "Ortalama bekleme" cümleleri kıyas sanılıp atlanır', () => {
  const K2 = mut([['if (HZ_KIYAS.test(hzAdsiz(l0.t))', 'if (HZ_KIYAS.test(l0.t)']]);
  assert.notDeepEqual(yer(bul(T05(K2), K2)), BEK);
});
const NOTC = 'Tablo (örnek veri):\n| Yıl | Abone |\n|---|---|\n| 2020 | 100 |\n| 2021 | 150 |\n| 2022 | 300 |\nAbone artışını hesapla.';
const sk = (KK, t) => { const d = { lang: 'tr', title: '', butunluk: KK.bvKur(NOTC), slides: [{ id: 'k', lay: 'cover', els: [] }, { id: 'a', lay: 'list', notes: '', els: [{ id: 'h', type: 'h', text: 'Sonuç' }, { id: 'u', type: 'ul', text: t }] }] }; return yer(bul(d, KK)); };
test('B5 CAGR bileşik: %73,2 doğru (ortalama %75 değil); yanlış CAGR bulgu', () => {
  assert.deepEqual(sk(K, 'Abone yıllık bileşik %73,2 büyüdü.'), []);
  assert.deepEqual(sk(K, 'Abone yıllık bileşik %40 büyüdü.'), [2]);
});
test('M4 CAGR kaldırılınca (yalnız aritmetik ortalama) doğru %73,2 CAGR yanlış pozitif olur', () => {
  const K2 = mut([['cagr: hzCagr(x, v) }', 'cagr: null }']]);
  assert.deepEqual(sk(K2, 'Abone yıllık bileşik %73,2 büyüdü.'), [2]);
});
test('M5 yıl aralığı atlaması kaldırılınca "hesapla" sahte serisi geri gelir', () => {
  const K2 = mut([], [["      if (sm[0].split(/\\s*[\\/→]\\s*/).every(function (v) { return /^(?:19|20)\\d{2}$/.test(v); })) return;", '']]);
  assert.ok(arr(K2.bvKur(NOT5).seri).some((s) => arr(s.d).every((v) => v >= 1900 && v <= 2100)));
});
test('M6 yön koşulu kaldırılınca T10 asetat 4 yanlış pozitif olur', () => {
  const K2 = mut([['HZ_AZAL.test(k) && hzAzalVar(h))', 'HZ_AZAL.test(k))']]);
  assert.deepEqual(yer(bul(T10(K2), K2)), [4]);
});
const NOT6 = fs.readFileSync(path.join(__dirname, 'fixtures/b80/T06.not.txt'), 'utf8');
const T06 = (KK = K) => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T06.deck.json'), 'utf8')); d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(NOT6)); return d; };
test('B7 iki metrikli cümle: sayı önündeki öznenin hesabıyla sınanır (gerçek T06 asetat 8 "Paid … 24% while sign-ups grew 13%" doğru, bulgu yok)', () => {
  assert.deepEqual(yer(bul(T06())), []);
  const d = T06(); d.slides[7].els.find((e) => /24%/.test(e.text || '')).text = 'Growth potential: Paid subscriber count increased 31% while sign-ups grew 13%.';
  assert.deepEqual(yer(bul(d)), [8], 'yanlış Paid değeri yine bulgu');
});
test('M7 özne kuralı kaldırılınca T06 doğru %24 yanlış pozitif olur', () => {
  const K2 = mut([['if (on.length && (on.length < 2 || on[0].q > on[1].q)) return [on[0].h];', '']]);
  assert.deepEqual(yer(bul(T06(K2), K2)), [8]);
});
summary();
