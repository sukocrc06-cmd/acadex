/* ==========================================================================
   ACADEX — KULLANICI VERİSİ SÖZLEŞMESİ (tests/sunum-veri-sozlesme.js)

   NEDEN VAR (01.12.2026, #77 Q-01/Q-02, bulgu I-01):
     #76 B03'te kullanıcı serisi destede kaydı ("Q1 275k → Q3 360k"; verilen Q1 240k, Q2 275k, Q4 360k) ve QA yakalamadı.
     Kök nedenler (hepsi doğrulandı):
       1. stripMd /\$\$?[^$]*\$\$?/ para birimi dolarlarını LaTeX sandı: "Q1 $240k → Q2 $275k → Q3 $310k → Q4 $360k"
          ham Groq maddesinden "$240k → Q2 $" ve "$310k → Q4 $" silindi. Model değerleri doğru yazmıştı.
       2. EN virgüllü binlik (240,000) bvSayilar'da 240 okunuyordu; vtKural yalnız ondalık kanıtına bakıyordu.
       3. "Q1 revenue 240,000 USD, CAC 300 USD, LTV 900 USD; Q2 275,000 / 276 / 980" biçimi hiç ayrıştırılmıyordu:
          bvKur "q" adlı çöp seriler, vtTablo "audience" adlı boş seri kuruyordu.
       4. kbBulgu liste satırında yalnız tek dönem + tek değeri sınıyordu; "Q1 275k → Q3 360k" denetlenmiyordu.
       5. Huni yalnız notun BÜTÜN sayıları azalansa kuruluyordu (dönem serisi olan notta hiç).
     Kural: dil ayarı tek başına karar vermez; metnin kendi kanıtı (",000" grubu, iki ayraç, ondalık) okur. Kanıt yoksa
     değer tahmin edilmez (null + AMBIGUOUS_NUMBER), doğrulanmış sayılmaz. Değişen kullanıcı değeri P0 (SERIES_VALUE_CHANGED).
   Bölümler: A stripMd · B sayı ayrıştırma · C seri kurma (B03 + yeni konular) · D QA · E yasak türü · F mutasyon.
   Ağ/model yok. Çalıştırma:  node tests/sunum-veri-sozlesme.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const INK = fs.readFileSync(path.join(ROOT, 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const FX = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/veri-sozlesme-b03.json'), 'utf8'));

/* ---------- istemci dilimi (sunum-gemini-zeka ile aynı kesitler); mutasyon için kaynaktan yeniden kurulabilir ---------- */
const FNS = ['bvBulgu', 'kbBulgu', 'vgBulgu', 'gvBulgu', 'ykAtif', 'ykOlcu', 'ykTurev', 'ykVarsay', 'ykGorselYok', 'ykNotSayi', 'ykTarih', 'ykYokluk', 'ykHesapTemel', 'ykOgretim', 'ykAtifFazla', 'hsBulgu', 'hsOlcuKimlik', 'ykBelirsiz', 'ykYasak', 'ykSoz', 'hsButce', 'mfBulgu'];
const kur = (ink) => {
  const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
  const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
  const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
  const chartVals = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return chartVals;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
  const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
  const GOVDE = cut(ink, '  var ID_KAT = {', '  /* parça → cümleler') + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' +      /* #78 Q-10: ykAtifFazla konu örtüşmesi (#50 idKokler/idKapsam) */ cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
    cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
    cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + cut(ink, '  /* #74 (Phase 18) TÜRETİLMİŞ', '  /* #74 son */') +
    'var gqDil=function(){return "tr"};' + cut(ink, '  var FQ_MAX_ISTENEN = ', '  /* #74-R5 (R5-01): yapılandırılmış girdi');      /* #77 I-13: son QA istenen listesi = SECTION_DROPPED listesi */
  let K = null;
  const denetle = (d) => { const b = []; FNS.forEach((f) => K[f](d, b)); return b; };
  K = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + GOVDE + ';return {' + ['bvKur', 'kgKur', 'kgTablo', 'bvBolumler', 'bvSayilar', 'vtKural', 'vtSayi', 'vtTablo', 'ykSozKur', 'yayinKarar', 'yayinEtiket', 'QA_KRITIK', 'bvSentKapsam', 'gvYerlestir', 'bvTarihRol', 'fqIstenen', 'fqDetEksik'].concat(FNS).join(',') + '};')(
    arr, ICERIK, titleOf, chartVals, (type, x, y, w, h, o) => Object.assign({ type, x, y, w, h }, o), 960, 540, TEKNIK, (d) => ({ durum: 'passed', bulgu: denetle(d) }), () => null, () => 'k', {});
  /* sunum modülündeki stripMd (fromResearch → txt bu kopyayı kullanır) */
  const sm = ink.slice(ink.indexOf('  var stripMd = function (t) {'), ink.indexOf('\n', ink.indexOf('  var stripMd = function (t) {')));
  K.stripMd = new Function(sm + ';return stripMd;')();
  K._ink = ink;      /* koç dilimi (N, M27/M28) mutantta aynı kaynaktan kurulur */
  K.denetle = denetle;
  K.kapakAlt = new Function('lsafe', ink.match(/  var kapakAlt = [^\n]+/)[0] + ';return kapakAlt;')((f, d) => { try { return f(); } catch (_) { return d; } });      /* #77 I-14 */
  K.placeTam = (() => { const x = ink.indexOf('  var fotoImg = function'), y = ink.indexOf('\n  };', ink.indexOf('  var placePhoto = function (sl, p, alt, bicim) {'));      /* #77 I-16 */
    const E = (type, x0, y0, w, h, o) => Object.assign({ type, x: x0, y: y0, w, h, text: '', size: 24 }, o);
    return new Function('E', 'W', 'H', 'SOFT', 'TINT', 'credText', 'fn', 'fotoKutu', ink.slice(x, y) + '\n  };return placeTam;')(E, 960, 540, '#6A7593', [], () => 'Fotoğraf: X / Unsplash', () => Promise.resolve(), (p, mw, mh) => ({ w: mw, h: mh })); })();
  K.VARY = (() => { const i = ink.indexOf("var TINT = ['#DCE6FF'"), j = ink.indexOf('/* ---------- özetten taşınan zenginlik', i);      /* #77 I-21: düzen çeşitleri */
    const E = (type, x, y, w, h, o) => Object.assign({ type, x, y, w, h, text: '', size: 24 }, o), head = (t) => [E('h', 70, 46, 820, 74, { text: t, size: 42 })];
    return new Function('E', 'head', 'statsOf', 'NAVY', 'BLUE', 'SOFT', 'statBoy', 'arr', 'txt', "var deck = { lang: 'tr' };" + ink.match(/  var ilkBuyuk = function[^\n]+/)[0] + '\n' + ink.slice(i, j) + ';return VARY;')(
      E, head, () => [], '#0D1838', '#2F6BFF', '#6A7593', (ss, o) => o[3], arr, (x) => String(x == null ? '' : x).trim()); })();
  K.kaliteEtiket = new Function('yayinEtiket', cut(ink, '  var kaliteEtiket = function', '  var paintKalite') + ';return kaliteEtiket;')(K.yayinEtiket);      /* #77 Q-16 */
  return K;
};
const K = kur(INK);
const kodlar = (b, hepsi) => b.filter((z) => hepsi || z.severity !== 'info').map((z) => z.code + '@' + z.slide);
const seriler = (b) => Object.fromEntries(arr(b.seri).map((S) => [S.ad, S.d]));
const deste = (F, Kx, not) => { const d = kopya(F.deste); d.butunluk = Object.assign({}, F.butunluk_eski || {}, (Kx || K).bvKur(not == null ? F.not : not)); return d; };
const madde = (d, n, metin) => { const e = d.slides[n - 1].els.find((x) => x.type === 'ul'); e.text = metin; return d; };

/* yeni konulu, B03 metni taşımayan fixture'lar (biçim aynı ailede, sözcük/birim/dönem farklı) */
const YENI = {
  trKlinik: 'Kurgusal veri, değerleri değiştirmeden kullan: Ç1 hasta sayısı 1.250, bekleme süresi 42 dk, memnuniyet %81,5; Ç2 1.310 / 39 / %83,0; Ç3 1.405 / 37 / %84,2; Ç4 1.522 / 35 / %86,1. Huni: başvuru 12.000; randevu 7.400; muayene 6.100; tedavi 2.900. Bölümler: özet, eğilim, huni, öneriler.',
  enEnerji: 'Synthetic data, keep values unchanged: 2021 output 1,200,000 MWh, cost 3.6 USD; 2022 1,350,000 / 3.4; 2023 1,480,000 / 3.1. Sections: summary, trend, risks.',
  trB03Esi: 'Kurgusal veri, değiştirmeden kullan: Ç1 gelir 240.000 USD, CAC 300 USD, LTV 900 USD; Ç2 275.000 / 276 / 980; Ç3 310.000 / 270 / 1.080; Ç4 360.000 / 250 / 1.185. Huni: oturum 100.000; ürün görüntüleme 62.000; sepete ekleme 8.500; ödeme 5.100; satın alma 3.600.',
  belirsiz: 'Synthetic data: Q1 units 1,080; Q2 1,120; Q3 1,250; Q4 1,310. Show a chart.'
};

/* ================================ A · stripMd ================================ */
test('A1 para birimi dolarları LaTeX sayılmaz: B03 ham maddelerinin bütün değerleri sırasıyla kalır', () => {
  const [gelir, cac, ltv] = FX.ham_madde.map(K.stripMd);
  assert.equal(gelir, 'Revenue growth: Q1 $240k → Q2 $275k → Q3 $310k → Q4 $360k.');
  assert.match(cac, /\$300 → \$276 → \$270 → \$250/);
  assert.match(ltv, /\$900 → \$980 → \$1,080 → \$1,185/);
});
test('A2 matematik yine silinir; tek sayılı $5$ sayı kalır; ayrı para tutarları birbirine bağlanmaz', () => {
  assert.equal(K.stripMd('Energy $E=mc^2$ holds'), 'Energy holds');
  assert.equal(K.stripMd('Area $$\\int_0^1 x\\,dx$$ done'), 'Area done');
  assert.equal(K.stripMd('Let $x$ be $5$'), 'Let be 5');
  assert.equal(K.stripMd('Price $1,250.50 vs $980'), 'Price $1,250.50 vs $980');
  assert.equal(K.stripMd('US$ 3.6 and $x_1$'), 'US$ 3.6 and');
  assert.equal(K.stripMd('Maliyet ₺1.250,50 → $980 → €640'), 'Maliyet ₺1.250,50 → $980 → €640');
});
test('A3 karşı örnek: eski düzenli ifade B03 kaymasını birebir üretir (kök neden kanıtı)', () => {
  const eski = (t) => String(t).replace(/\$\$?[^$]*\$\$?/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(eski(FX.ham_madde[0]), 'Revenue growth: Q1 275k → Q3 360k.');
  const d = FX.deste.slides[3].els.find((e) => e.type === 'ul').text.split('\n')[0];
  assert.equal(d, 'Revenue growth: Q1 275k → Q3 360k.', 'canlı destedeki metin eski düzenli ifadenin çıktısıdır');
});

test('A4 üç stripMd kopyası aynı kuralı taşır; eski para silen kural hiçbirinde yok', () => {
  const satir = INK.split('\n').filter((l) => /var stripMd = function \(t\)/.test(l));
  assert.equal(satir.length, 3);
  satir.forEach((l) => { assert.ok(!l.includes("/\\$\\$?[^$]*\\$\\$?/g"), l.slice(0, 80)); assert.ok(l.includes("[\\\\^_{}=]"), l.slice(0, 80)); });
});

/* ================================ B · sayı ayrıştırma ================================ */
test('B1 EN ve TR biçimleri metnin kendi kanıtıyla okunur (dil ayarı yok)', () => {
  const v = (t) => K.bvSayilar(t).map((x) => x.v);
  assert.deepEqual(v('revenue 240,000 USD and 1,250.50 USD, growth 3.6%'), [240000, 1250.5, 3.6]);
  assert.deepEqual(v('gelir 240.000 USD ve 1.250,50 USD, büyüme %3,6'), [240000, 1250.5, 3.6]);
  assert.deepEqual(v('1,000,000 users; 1.000.000 kullanıcı'), [1000000, 1000000]);
  assert.deepEqual(v('kayıp -1.250,50 TL'), [1250.5], 'işaret bvSayilar\'da değil, değer bozulmaz');
  assert.deepEqual(v('stok 240 000 adet'), [240000], 'boşluklu binlik');
  assert.equal(K.vtKural('Q1 240,000; Q2 275,000'), 'en');
  assert.equal(K.vtKural('Ç1 240.000; Ç2 275.000'), 'tr');
  assert.equal(K.vtKural('a 240,000 b 1,5'), null, 'çelişen kanıt → kural yok');
  assert.equal(K.vtKural('Q1 1,080; Q2 1,120'), null, 'tek grup, ",000" değil → kanıt yok');
});
test('B2 EN kanıtı olan metinde tek gruplu 1,185 binliktir; kanıt yoksa ondalık okunur ama vtSayi belirsiz der', () => {
  assert.deepEqual(K.bvSayilar('LTV 900 → 1,185 (Q1 240,000)').map((x) => x.v), [900, 1185, 240000]);
  assert.deepEqual(K.bvSayilar('LTV 1,185').map((x) => x.v), [1.185]);
  const s = K.vtSayi('1,185', null); assert.equal(s.v, null); assert.equal(s.belirsiz, 1);
  assert.equal(K.vtSayi('1,185', 'en').v, 1185);
  assert.equal(K.vtSayi('1.185', 'tr').v, 1185);
  assert.equal(K.vtSayi('3,6', null).v, 3.6);
  assert.equal(K.vtSayi('-1,250.50', null).v, -1250.5);
});

/* ================================ C · seri kurma ================================ */
test('C1 B03 notu: gelir/CAC/LTV serileri ve huni birebir; çöp seri ("q", "audience") ve belirsiz yok', () => {
  const b = K.bvKur(FX.not);
  assert.deepEqual(seriler(b), { revenue: [240000, 275000, 310000, 360000], cac: [300, 276, 270, 250], ltv: [900, 980, 1080, 1185] });
  assert.deepEqual(b.seri.map((S) => S.donem.join(',')), ['Q1,Q2,Q3,Q4', 'Q1,Q2,Q3,Q4', 'Q1,Q2,Q3,Q4']);
  assert.deepEqual(b.seri.map((S) => S.birim), ['USD', 'USD', 'USD']);
  assert.equal(b.belirsiz, undefined);
  assert.deepEqual(b.huni, [100000, 62000, 8500, 5100, 3600]);
  assert.deepEqual(b.huniEt, ['sessions', 'product views', 'add to cart', 'checkout', 'purchases'], 'EN: aşama adı sayıdan önce');
});
test('C2 TR eşdeğeri aynı değerleri verir (240.000 / 1.080 / 1.185)', () => {
  const b = K.bvKur(YENI.trB03Esi);
  assert.deepEqual(seriler(b), { gelir: [240000, 275000, 310000, 360000], cac: [300, 276, 270, 250], ltv: [900, 980, 1080, 1185] });
  assert.deepEqual(b.huni, [100000, 62000, 8500, 5100, 3600]);
  assert.equal(b.huniEt[0], 'oturum');
});
test('C3 yeni konu (TR klinik): yüzde ve birimli sütunlar, Ç dönemleri, huni', () => {
  const b = K.bvKur(YENI.trKlinik);
  const S = seriler(b), ad = Object.keys(S);
  assert.equal(ad.length, 3, JSON.stringify(S));
  assert.deepEqual(S[ad[0]], [1250, 1310, 1405, 1522]);
  assert.deepEqual(S[ad[1]], [42, 39, 37, 35]);
  assert.deepEqual(S[ad[2]], [81.5, 83, 84.2, 86.1]);
  assert.deepEqual(b.huni, [12000, 7400, 6100, 2900]);
});
test('C4 yeni konu (EN enerji): yıl dönemleri, milyonluk binlik', () => {
  const b = K.bvKur(YENI.enEnerji);
  const S = seriler(b), ad = Object.keys(S);
  assert.equal(ad.length, 2, JSON.stringify(S));
  assert.deepEqual(S[ad[0]], [1200000, 1350000, 1480000]);
  assert.deepEqual(S[ad[1]], [3.6, 3.4, 3.1]);
});
test('C5 gerçekten belirsiz veri tahmin edilmez: değer null, AMBIGUOUS_NUMBER; destedeki aynı yazım değişti sayılmaz', () => {
  const b = K.bvKur(YENI.belirsiz);
  assert.ok(arr(b.belirsiz).length >= 1, 'belirsiz kaydı var');
  arr(b.seri).forEach((S) => S.d.forEach((v) => assert.equal(v, null, 'tahmin edilmiş değer: ' + v)));
  const d = { lang: 'en', title: 'Units', slides: [{ lay: 'cover', els: [{ id: 'a', type: 'h', text: 'Units' }] }, { lay: 'list', els: [{ id: 'b', type: 'h', text: 'Units by quarter' }, { id: 'c', type: 'ul', text: 'Units: Q1 1,080 → Q2 1,120 → Q3 1,250 → Q4 1,310' }] }], butunluk: b };
  const k = kodlar(K.denetle(d));
  assert.ok(k.includes('AMBIGUOUS_NUMBER@null'), k.join(' '));
  assert.ok(!k.some((c) => /SERIES_VALUE_CHANGED/.test(c)), 'belirsiz değer "değişti" sayılmaz: ' + k.join(' '));
});
test('C6 satır içi "ad 1 / 2 / 3" serisi eskisi gibi; dönem satırı ("Q2 275,000 / 276") seri sayılmaz', () => {
  const b = K.bvKur('Gelir 120 / 135 / 150 bin TL; churn %4,1 → %3,8');
  assert.deepEqual(seriler(b).gelir, [120, 135, 150]);
  const b2 = K.bvKur('Q1 revenue 240,000 USD; Q2 275,000 / 276 / 980');
  assert.ok(!arr(b2.seri).some((S) => S.ad === 'q'), JSON.stringify(b2.seri));
});

/* ================================ D · QA ================================ */
test('D1 B03 canlı destesi: SERIES_VALUE_CHANGED@4 (P0, dönem kaydı açıklamalı) + CAC Q1 atlandı uyarısı; kapı not_ready', () => {
  const d = deste(FX), b = K.denetle(d), k = kodlar(b);
  assert.ok(k.includes('SERIES_VALUE_CHANGED@4'), k.join(' '));
  const z = b.find((x) => x.code === 'SERIES_VALUE_CHANGED');
  assert.equal(z.severity, 'error'); assert.match(z.why, /Q1: asetatta 275k, verilen 240000/); assert.match(z.why, /Q2 değeri: dönem kaydı/);
  assert.ok(k.includes('SERIES_PERIOD_MISSING@4'), 'CAC 276 → 250 Q1\'i atlıyor');
  assert.ok(!k.includes('AMBIGUOUS_NUMBER@null'), 'EN binlik artık belirsiz değil');
  assert.ok(!k.some((c) => /^CALCULATION_MISMATCH@8/.test(c)), '"LTV/CAC above 4 by Q4" sınırdır, değer değil');
  assert.ok(!k.some((c) => /^USER_PROHIBITION_IGNORED/.test(c)), 'atıf yasağı sayı yasağı sayılmaz: ' + k.join(' '));
  assert.equal(K.yayinKarar(d, { issues: [] }).durum, 'not_ready');
});
test('D2 aynı deste doğru metinle: değer bulgusu yok (karşı örnek; yanlış pozitif değil)', () => {
  const d = madde(deste(FX), 4, 'Revenue growth: Q1 $240k → Q2 $275k → Q3 $310k → Q4 $360k.\nCAC decline: $300 → $276 → $270 → $250.\nLTV rise: $900 → $980 → $1,080 → $1,185.');
  const k = kodlar(K.denetle(d));
  assert.ok(!k.some((c) => /SERIES_VALUE_CHANGED|SERIES_PERIOD_MISSING/.test(c)), k.join(' '));
});
test('D3 dönemli tek değer kayması, dönemsiz yabancı değer ve ölçek kısaltması', () => {
  const k1 = kodlar(K.denetle(madde(deste(FX), 4, 'LTV: Q1 900 → Q4 1,158')));
  assert.ok(k1.includes('SERIES_VALUE_CHANGED@4'), '1,158 ≠ 1,185: ' + k1.join(' '));
  const k2 = kodlar(K.denetle(madde(deste(FX), 4, 'CAC fell from 300 to 205')));
  assert.ok(k2.includes('SERIES_VALUE_CHANGED@4'), '205 verilen değerlerden biri değil: ' + k2.join(' '));
  const k3 = kodlar(K.denetle(madde(deste(FX), 4, 'Revenue: Q1 0.24M → Q4 0.36M')));
  assert.ok(!k3.some((c) => /SERIES_VALUE_CHANGED/.test(c)), 'M kısaltması gösterim hassasiyetiyle tutar: ' + k3.join(' '));
  const k4 = kodlar(K.denetle(madde(deste(FX), 4, 'Revenue: Q1 $250k → Q4 $360k')));
  assert.ok(k4.includes('SERIES_VALUE_CHANGED@4'), '250k ≠ 240k: ' + k4.join(' '));
});
test('D4 TR deste: "Ç1 275 bin → Ç3 360 bin" kayması yakalanır; doğrusu temiz', () => {
  const F = { deste: kopya(FX.deste), not: YENI.trB03Esi };
  F.deste.lang = 'tr';
  const k = kodlar(K.denetle(madde(deste(F), 4, 'Gelir artışı: Ç1 275 bin → Ç3 360 bin')));
  assert.ok(k.includes('SERIES_VALUE_CHANGED@4'), k.join(' '));
  const k2 = kodlar(K.denetle(madde(deste(F), 4, 'Gelir artışı: Ç1 240 bin → Ç2 275 bin → Ç3 310 bin → Ç4 360 bin')));
  assert.ok(!k2.some((c) => /SERIES_VALUE_CHANGED/.test(c)), k2.join(' '));
});
test('D5 oran sınırı: "above 4" (4,74) temiz; "4 in Q4" (değer) hesap hatası; "below 4" yanlış yön hata', () => {
  const oran = (t) => { const d = deste(FX); d.slides[7].els.filter((e) => e.type === 't')[1].text = t; return kodlar(K.denetle(d)).filter((c) => /^CALCULATION_MISMATCH@8/.test(c)).length; };
  assert.equal(oran('LTV / CAC above 4 by Q4 supports accelerated spend.'), 0);
  assert.equal(oran('LTV / CAC reached 4 in Q4.'), 1);
  assert.equal(oran('LTV / CAC below 4 by Q4.'), 1);
});

/* ================================ E · yasak türü ================================ */
test('E1 "do not cite external sources for these numbers" atıf yasağıdır; "do not add new numbers" sayı yasağıdır', () => {
  assert.equal(K.ykSozKur('Label the data as synthetic; do not cite external sources for these numbers.'), null);
  assert.deepEqual(K.ykSozKur('Do not add new numbers or statistics.').tur, ['sayi']);
  assert.deepEqual(K.ykSozKur('Bu rakamlar için kaynak gösterme.') && K.ykSozKur('Bu rakamlar için kaynak gösterme.').tur || null, null);
  assert.deepEqual(K.ykSozKur('Yeni rakam ekleme.').tur, ['sayi']);
});

/* ================================ G · atıf etiketi (I-04, I-08) ================================ */
/* yeni konu: belediye geri dönüşüm destesi (B01/B02 metni yok) */
const sl = (lay, els, notes) => ({ lay, els: els.map((e, i) => Object.assign({ id: lay + i }, e)), notes: notes || '' });
const atifDeste = (refs) => ({ lang: 'tr', title: 'Geri dönüşüm', slides: [
  sl('cover', [{ type: 'h', text: 'Geri Dönüşüm Programı' }]),
  sl('list', [{ type: 'h', text: 'Mevcut toplama ağı' }, { type: 'ul', text: 'Konteyner sayısı yetersiz – kaynak\nAyrıştırma oranı düşük [1]' }]),
  sl('table', [{ type: 'h', text: 'Program seçenekleri' }, { type: 'table', table: { headers: ['Seçenek', 'Etki', 'Dayanak'], rows: [['Kapıdan toplama', 'yüksek', 'kaynak 7'], ['Depozito', 'orta', 'kaynak 2']] } }]),
  sl('list', [{ type: 'h', text: 'Öneri' }, { type: 'ul', text: 'Kapıdan toplamayı pilotla [2]\nDepozito için yasa değişikliği gerekir (kaynak)' }])
].concat(refs ? [sl('refs', [{ type: 'h', text: 'Kaynakça' }, { type: 't', text: '[1] Çevre Bakanlığı. (2025). Atık raporu.\n[2] TÜİK. (2025). Belediye atık istatistikleri.' }])] : []) });
test('G1 numarasız "– kaynak" / "(kaynak)" etiketi CITATION_PLACEHOLDER (asetat başına bir kez, uyarı, P1); numaralı atıf etiket sayılmaz', () => {
  const b = []; K.ykAtif(atifDeste(true), b);
  const ph = b.filter((z) => z.code === 'CITATION_PLACEHOLDER');
  assert.deepEqual(ph.map((z) => z.slide), [2, 4]);
  assert.ok(ph.every((z) => z.severity === 'warning'));
  assert.ok(!K.QA_KRITIK.CITATION_PLACEHOLDER, 'yer tutucu P0 değildir');
  const yalniz = atifDeste(true); yalniz.slides[2].els[1].table.rows[0][2] = 'kaynak 1';
  assert.equal(K.yayinKarar(yalniz, { issues: [] }).durum, 'needs_review', 'yalnız yer tutucu: P1, yayına hazır değil');
  const temiz = atifDeste(true); temiz.slides[1].els[1].text = 'Konteyner sayısı yetersiz [1]'; temiz.slides[3].els[1].text = 'Kapıdan toplamayı pilotla [2]';
  const b2 = []; K.ykAtif(temiz, b2); assert.ok(!b2.some((z) => z.code === 'CITATION_PLACEHOLDER'));
  const kb = []; K.ykAtif(atifDeste(false), kb); assert.deepEqual(kb.filter((z) => z.code === 'CITATION_PLACEHOLDER').map((z) => z.slide), [2, 4], 'kaynakça yokken de sınanır');
  const ad = []; K.ykAtif({ slides: [sl('cover', [{ type: 'h', text: 'K' }]), sl('list', [{ type: 'h', text: 'Kaynak taraması yöntemi' }, { type: 'ul', text: 'Kaynak seçimi: hakemli dergiler' }])] }, ad);
  assert.ok(!ad.some((z) => z.code === 'CITATION_PLACEHOLDER'), '"kaynak" sözcüğü tek başına etiket değil');
});
test('G2 tablo hücresindeki "kaynak 7" kaynakçada yoksa CITATION_REF_MISSING; var olan "kaynak 2" temiz', () => {
  const b = []; K.ykAtif(atifDeste(true), b);
  const m = b.filter((z) => z.code === 'CITATION_REF_MISSING');
  assert.deepEqual(m.map((z) => z.slide), [3]); assert.match(m[0].why, /kaynak 7/); assert.doesNotMatch(m[0].why.split('—')[0], /kaynak 2/);
});
test('G3 stripMd üretimdeki "– kaynak [n]" / "Kaynak: [n]" etiketini atar; çoklu atıf korunur; "kaynak" sözcüğü kalır', () => {
  assert.equal(K.stripMd('Ayrıştırma oranı düşük – kaynak [2]'), 'Ayrıştırma oranı düşük');
  assert.equal(K.stripMd('NPS 5 puan artabilir – kaynak [2, 3]'), 'NPS 5 puan artabilir [2, 3]');
  assert.equal(K.stripMd('Sources: [4]'), '');
  assert.equal(K.stripMd('Kaynak taraması: hakemli dergiler'), 'Kaynak taraması: hakemli dergiler');
});
test('G4 "uydur / kaynağı olmayan / invent / unsourced" yasağı sayı yasağı değildir; düz sayı yasağı öyle kalır', () => {
  const tur = (t) => (K.ykSozKur(t) || { tur: [] }).tur;
  assert.ok(!tur('İstatistik uydurma; kaynağı olmayan yüzde ya da sayı yazma.').includes('sayi'));
  assert.ok(!tur('Do not invent statistics or unsourced percentages.').includes('sayi'));
  assert.deepEqual(tur('Hiç sayı kullanma.'), ['sayi']);
  assert.deepEqual(tur('Do not use any numbers.'), ['sayi']);
});

/* ================================ H · açık bölüm listesi (I-05) ================================ */
const NOT_TR = 'Belediye için sunum. Şu bölümler olsun: kurulum adımları, güvenlik kuralları, bakım takvimi, sorun giderme, sonuç. Sade yaz.';
const bolumDeste = (not) => ({ lang: 'tr', title: 'Pompa', butunluk: K.bvKur(not), slides: [
  sl('cover', [{ type: 'h', text: 'Isı Pompası Kurulumu' }]),
  sl('list', [{ type: 'h', text: 'Gündem' }, { type: 'ul', text: 'Kurulum\nGüvenlik\nBakım takvimi\nSorun giderme\nSonuç' }]),
  sl('list', [{ type: 'h', text: 'Kurulum Adımları: Yerinde Keşiften Devreye Alma' }, { type: 'ul', text: 'Keşif ve ölçü\nBakım ekibi takvimi kendi belirler' }]),
  sl('list', [{ type: 'h', text: 'Güvenlik Kuralları' }, { type: 'ul', text: 'Elektrik kesilmeden açma' }]),
  sl('list', [{ type: 'h', text: 'Sonuç' }, { type: 'ul', text: 'Pilot ilçe ile başla' }]),
  sl('end', [{ type: 'h', text: 'Teşekkürler' }])] });
const dusen = (d) => { const b = []; K.bvBulgu(d, b); const z = b.find((x) => x.code === 'SECTION_DROPPED'); return z ? z.why : ''; };
test('H1 bvBolumler listeyi kısa etiket + köklerle çıkarır (yalnız kök/etiket saklanır, not metni değil); tek ad liste sayılmaz', () => {
  const L = K.bvBolumler(NOT_TR);
  assert.deepEqual(L.map((o) => o.ad), ['kurulum adımları', 'güvenlik kuralları', 'bakım takvimi', 'sorun giderme', 'sonuç']);
  assert.deepEqual(L[2].kok, ['baki', 'takvi']);      /* 5 harflik sözcük 4 harfle kesilir: "bakım" ↔ "bakımı" */
  assert.ok(!JSON.stringify(K.bvKur(NOT_TR)).includes('Sade yaz'));
  assert.equal(K.bvKur('Bölüm: giriş.').bolum, undefined);
  assert.deepEqual(K.bvBolumler("Sections: market sizing, pricing model (with tiers, add-ons), risks and conclusion.").map((o) => o.ad), ['market sizing', 'pricing model', 'risks', 'conclusion']);
});
test('H2 başlıkta olmayan bölüm SECTION_DROPPED (error); gövdede ya da gündemde geçmesi yetmez', () => {
  const w = dusen(bolumDeste(NOT_TR));
  assert.match(w, /bakım takvimi/); assert.match(w, /sorun giderme/);
  assert.doesNotMatch(w, /kurulum|güvenlik|sonuç/);
});
test('H3 karşı örnek: bütün bölümler başlıkta → bulgu yok; EN eş adlı başlık ("Key takeaways" = conclusion) tutar', () => {
  const d = bolumDeste(NOT_TR);
  d.slides.splice(4, 0, sl('list', [{ type: 'h', text: 'Bakım Takvimi' }, { type: 'ul', text: 'Yılda iki kez' }]), sl('two', [{ type: 'h', text: 'Arıza' }, { type: 't', text: 'Sorun giderme' }, { type: 'ul', text: 'Basınç düşükse' }]));
  assert.equal(dusen(d), '');
  const en = { lang: 'en', title: 'M', butunluk: K.bvKur('Sections: market sizing, pricing model, conclusion.'), slides: [sl('cover', [{ type: 'h', text: 'M' }]),
    sl('list', [{ type: 'h', text: 'Market Sizing for Rural Clinics' }]), sl('list', [{ type: 'h', text: 'Pricing Model Options' }]), sl('list', [{ type: 'h', text: 'Key Takeaways' }])] };
  assert.equal(dusen(en), '');
});
test('H4 SA_BOLUM sözlüğündeki ad iki kez söylenmez; liste yoksa davranış eskisi gibi', () => {
  const d = bolumDeste('Bölümler: yöntem, bakım takvimi, sonuç.');
  const w = dusen(d); assert.equal((w.match(/yöntem/g) || []).length, 1); assert.match(w, /bakım takvimi/);
  assert.equal(dusen(bolumDeste('Isı pompası kurulumunu anlat.')), '');
});

/* ================================ I · varsayımsal değere atıf (I-03) ================================ */
/* yeni konu: okul kantini bütçesi (B02/B05 metni yok); gerçek veri destesi (sentetik bayrağı yok) */
const varsDeste = () => ({ lang: 'tr', title: 'Kantin', butunluk: K.bvKur('Okul kantini için bütçe sunumu.'), slides: [
  sl('cover', [{ type: 'h', text: 'Kantin Yenileme' }, { type: 't', text: 'Varsayımsal senaryo' }]),
  sl('list', [{ type: 'h', text: 'Bütçe' }, { type: 'ul', text: '450 000 TL — 2 yıllık yenileme bütçesi (varsayımsal) [1]\nÖğrenci sayısı 1.240 [2]' }]),
  sl('table', [{ type: 'h', text: 'Seçenekler' }, { type: 'table', table: { headers: ['Kalem', 'Tutar (hypothetical)'], rows: [['Ocak', '80 000 TL'], ['Soğutucu', '45 000 TL']] } }, { type: 't', text: 'Kaynak: [1, 2]' }]),
  sl('list', [{ type: 'h', text: 'Plan' }, { type: 'ul', text: '3 yıllık plan ve varsayımsal giderlerin onayı [2]\nTahmini talep %12 artar (tahmini) [1]' }]),
  sl('refs', [{ type: 'h', text: 'Kaynakça' }, { type: 't', text: '[1] MEB. (2025). Rapor.\n[2] TÜİK. (2025). İstatistik.' }])] });
const vars = (d, Kx) => { const b = []; (Kx || K).ykVarsay(d, b); return b.filter((z) => z.code === 'SYNTHETIC_CITED'); };
test('I1 "varsayımsal" etiketli değer + [n] (tire öncesi değer dahil) ve etiketli sütunlu tablo + "Kaynak: [n]" altlığı → SYNTHETIC_CITED (P0)', () => {
  const b = vars(varsDeste());
  assert.deepEqual(b.map((z) => z.slide), [2, 3]);
  assert.ok(b.every((z) => z.severity === 'error')); assert.ok(K.QA_KRITIK.SYNTHETIC_CITED);
});
test('I2 karşı örnek: süre sayısı ("3 yıllık … varsayımsal giderler"), "tahmini" ve atıfsız varsayımsal değer bulgu vermez', () => {
  const d = varsDeste(); d.slides[1].els[1].text = '450 000 TL — yenileme bütçesi (varsayımsal)\nÖğrenci sayısı 1.240 [2]'; d.slides[2].els[2].text = 'Tutarlar varsayımsaldır.';
  assert.deepEqual(vars(d).map((z) => z.slide), []);
  const e = { slides: [sl('cover', [{ type: 'h', text: 'X' }]), sl('list', [{ type: 'h', text: 'Plan' }, { type: 'ul', text: 'Assumed growth of 5% per year, per the IMF forecast [1]' }])] };
  assert.deepEqual(vars(e), [], '"assumed" kaynağın varsayımı olabilir');
});
test('I3 aynı asetatta ykTurev/bvBulgu SYNTHETIC_CITED söylediyse yinelenmez; kapı not_ready', () => {
  const d = varsDeste(), b = [{ code: 'SYNTHETIC_CITED', severity: 'error', slide: 2 }]; K.ykVarsay(d, b);
  assert.equal(b.filter((z) => z.slide === 2).length, 1);
  assert.equal(K.yayinKarar(varsDeste(), { issues: [] }).durum, 'not_ready');
});
test('I4 qaIcerik ykVarsay\'ı #72 atıf denetimlerinin yanında çağırır (kablo kopmaz)', () => {
  const q = cut(INK, '  var qaIcerik = function', '    var bit = function () {');
  assert.match(q, /p0 \+= ykV && typeof ykVarsay === 'function' \? ykVarsay\(d, out\.bulgu\) : 0;/);
  assert.ok(q.indexOf('ykTurev(d, out.bulgu)') < q.indexOf('ykVarsay(d, out.bulgu)'), 'ykTurev önce: aynı asetatta kullanıcı verisi kodu öncelikli');
});

/* ================================ J · olmayan görsele gönderme (I-07) ================================ */
/* yeni konu: kahve dükkânı sadakat programı; künyeli stok fotoğraf veri görseli sayılmaz */
const gDeste = () => ({ lang: 'en', slides: [
  sl('cover', [{ type: 'h', text: 'Loyalty' }]),
  sl('list', [{ type: 'h', text: 'Repeat visits rise' }, { type: 'img', src: 'x.jpg', creditId: 'c1' }, { type: 't', id: 'c1', text: 'Photo: A / Unsplash' }, { type: 't', id: 'g', text: 'The bars above compare members and non-members.' }]),
  sl('list', [{ type: 'h', text: 'Ziyaret' }, { type: 'ul', text: 'Grafikte görüldüğü gibi üyeler daha sık geliyor.' }]),
  sl('chart', [{ type: 'h', text: 'Visits' }, { type: 'chart', chart: { labels: ['Q1'], values: [3] } }, { type: 't', text: 'The line shows visits per member.' }]),
  sl('list', [{ type: 'h', text: 'Bottom line' }, { type: 'ul', text: 'The bottom line shows a clear benefit.\nOur timeline shows three phases.\nBu şekilde ilerleriz.' }]),
  sl('list', [{ type: 'h', text: 'Plan' }, { type: 'ul', text: 'Pilot' }], 'As shown in the chart, members return weekly.')] });
const gy = (d, Kx) => { const b = []; (Kx || K).ykGorselYok(d, b); return b.filter((z) => z.code === 'VISUAL_REFERENCE_MISSING'); };
test('J1 grafik/tablo olmayan asetatta "bars above compare", "grafikte görüldüğü", notta "as shown in the chart" → VISUAL_REFERENCE_MISSING (uyarı)', () => {
  const b = gy(gDeste());
  assert.deepEqual(b.map((z) => z.slide), [2, 3, 6]);
  assert.ok(b.every((z) => z.severity === 'warning')); assert.ok(!K.QA_KRITIK.VISUAL_REFERENCE_MISSING);
});
test('J2 karşı örnek: grafikli asetat, "bottom line / timeline shows", "bu şekilde" ve kullanıcının künyesiz şeması bulgu vermez', () => {
  const d = gDeste(); d.slides[1].els[1].creditId = undefined; d.slides[1].els[2].id = 'z';
  assert.deepEqual(gy(d).map((z) => z.slide), [3, 6], 'künyesiz img kullanıcı görseli sayılır');
  assert.ok(!gy(gDeste()).some((z) => z.slide === 4 || z.slide === 5));
});

/* ================================ L · LTV/CAC birim başına getiri (I-18) ================================ */
/* yeni konu: dil öğrenme uygulaması */
const roiDeste = (t) => ({ lang: 'en', butunluk: K.bvKur('Language app unit economics.'), slides: [
  sl('cover', [{ type: 'h', text: 'Unit economics' }]),
  sl('list', [{ type: 'h', text: 'LTV/CAC is 3.8:1' }, { type: 't', text: t }])] });
const roi = (t, Kx) => { const b = []; (Kx || K).kbBulgu(roiDeste(t), b); return b.filter((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD'); };
test('L1 LTV/CAC bağlamında "each dollar … returns", "returns 3.8 dollars", "her lira … geri döner" → CLAIM_SCOPE_TOO_BROAD (uyarı)', () => {
  ['Each dollar spent on ads returns almost four dollars.', 'Each dollar spent on ads returns more value.', 'Marketing returns 3.8 dollars in lifetime value.', 'Her lira reklam harcaması 3,8 lira olarak geri döner.']
    .forEach((t) => assert.equal(roi(t).length, 1, t));
});
test('L2 karşı örnek: olumsuz cümle, LTV/CAC bağlamı yok ya da "return rate" bulgu vermez', () => {
  assert.equal(roi('This does not mean each dollar returns four dollars.').length, 0);
  assert.equal(roi('Customers who return twice a week stay longer.').length, 0);
  const d = roiDeste('Each dollar of grant money returns three dollars to the city.'); d.slides[1].els[0].text = 'City grants';
  const b = []; K.kbBulgu(d, b); assert.equal(b.filter((z) => z.code === 'CLAIM_SCOPE_TOO_BROAD').length, 0, 'oran bağlamı yoksa genel getiri cümlesi bu kurala girmez');
});

/* ================================ N · koç terimleri ve atıf (I-20) ================================ */
const kocKur = (ink) => new Function('arr', 'curLang', 'kunyeSahibi',
  cut(ink, '  var STOP = /^(ve|ile', '  var keyTerms = function') + cut(ink, '  var KC_GENEL = ', '  var kcKoc = function') + 'return { kcTerim: kcTerim };')(
  (x) => (Array.isArray(x) ? x : []), () => 'tr', (s, e) => s.els.some((i) => i.type === 'img' && i.creditId === e.id));
const KK = kocKur(INK);
/* yeni konu: kent arıcılığı */
const arı = { notes: 'Bu slaytta mevcut durumu anlatıyorum.', els: [
  { type: 'h', text: 'Kent arıcılığında polen çeşitliliği' },
  { type: 'ul', text: 'Kovanlar Bornova parklarında polen topluyor\nPolen çeşitliliği Bornova kovanlarında verimi artırıyor\nMevcut kovanlar mevcut yönetim planıyla polen haritasını izliyor' },
  { type: 'img', src: 'a.jpg', creditId: 'k' }, { type: 't', id: 'k', text: 'Fotoğraf: Ayşe Kaya / Pexels' }] };
test('N1 kcTerim: görünür metinden sık geçen terim; not ("slaytta"), genel sözcük ("mevcut", "yönetim"), özel ad ("Bornova") ve künye terim değil', () => {
  const t = KK.kcTerim(arı);
  assert.deepEqual(t.slice(0, 2), ['polen', 'kovanlar']); assert.ok(t.indexOf('çeşitliliği') >= 0);
  ['slaytta', 'mevcut', 'yönetim', 'bornova', 'fotoğraf', 'pexels'].forEach((w) => assert.ok(!t.some((x) => x.indexOf(w.slice(0, 5)) === 0), w));
});
test('N2 kcKoc kaynaklı satırı: metindeki [n] düşer, numara bir kez yazılır (iddia ve cümle yolu)', () => {
  const k = cut(INK, '  var kcKoc = function', '  var kcNotMetni = function');
  /* P01 MD15 (13.12): iddianın metni r.text; öğenin tamamı (e.text) yazılmaz (eski satır r.metin || e.text idi: r.metin hiç yoktu, iki KPI aynı satırda yineleniyordu) */
  assert.match(k, /String\(r\.text \|\| r\.metin \|\| ''\)\.replace\(ON_ATIF, ''\)/); assert.ok(!/r\.metin \|\| e\.text/.test(k));
  assert.match(k, /var m = c\.replace\(ON_ATIF, ''\)\.trim\(\)\.slice\(0, 160\)/);
  assert.match(k, /terim = kcTerim\(s\)/);
});

/* ================================ O · istenen grafik kullanıcı serisinden (#77 I-06/Q-05) ================================
   B03'te model geliri "$240k" yazdı, sunucu doğrulayamadı, seri grafiğe dönmedi; 5 destede yerli grafik 0. kgKur grafik istenmiş,
   destede grafik yokken seriyi adıyla anan ilk liste asetatını kullanıcının değerleriyle birebir grafiğe çevirir. Asetat eklenmez. */
const NOT_EN = 'Clinic report. Show a chart. Data: Q1 visits 12,000, wait time 38 min; Q2 13,000 / 34; Q3 14,000 / 31; Q4 15,000 / 29.';
const NOT_TRG = 'Belediye enerji raporu. Bir grafik ve tablo göster. Veri:\n| Yıl | Elektrik tüketimi (GWh) | Doğalgaz tüketimi (GWh) |\n|---|---|---|\n| 2021 | 1.250,4 | 980,5 |\n| 2022 | 1.310,0 | 1.020,7 |\n| 2023 | 1.405,2 | 1.100,9 |';
const NOT_BEL = 'Bir grafik göster.\n| Yıl | Elektrik tüketimi (GWh) | Doğalgaz tüketimi (GWh) |\n|---|---|---|\n| 2021 | 1.250 | 980 |\n| 2022 | 1.310 | 1.020 |\n| 2023 | 1.405 | 1.100 |';      /* ilk sütunda ondalık/binlik kanıtı yok */
const serit = (t, b, k) => ({ t, k: k || 'list', b, notes: '', src: [], warnI: [], pv: b.map(() => []) });
const b03Serit = () => [serit('Quarterly KPIs', [], 'cover'), serit('Why quarterly KPIs drive investment decisions', ['Investors need clear signals on growth velocity.']),
  serit('Revenue, CAC and LTV trends across the year', ['Revenue growth: Q1 $240k → Q2 $275k → Q3 $310k → Q4 $360k.', 'CAC decline: $300 → $276 → $270 → $250.', 'LTV rise: $900 → $980 → $1,080 → $1,185.']),
  serit('Funnel', ['Overall conversion 3.6%.'], 'table'), serit('Thank you', [], 'end')];
test('O1 B03: gelir serisi grafiğe döner (değerler birebir 240000…360000, Q1–Q4, USD, kullanıcı kökenli); ölçeği 800 kat küçük CAC aynı eksene konmaz; asetat sayısı aynı', () => {
  const out = b03Serit(), n = out.length, r = K.kgKur(out, K.bvKur(FX.not));
  assert.deepEqual(r, { asetat: 2, seri: ['revenue'] }); assert.equal(out.length, n);
  const s = out[2]; assert.equal(s.k, 'chart'); assert.deepEqual(s.data.data, [240000, 275000, 310000, 360000]); assert.deepEqual(s.data.labels, ['Q1', 'Q2', 'Q3', 'Q4']);
  assert.equal(s.data.unit, 'USD'); assert.equal(s.data.kaynak, 'kullanici'); assert.equal(s.data.type, 'line'); assert.equal(s.data.series, undefined);
  assert.equal(s.b.length, 3); assert.match(s.t, /\(USD\)$/); assert.equal(out[1].k, 'list', 'seriyi anmayan asetat değişmez');
});
test('O2 yeni konular: TR enerji (iki seri, aynı birim, yakın ölçek → tek eksende iki seri) ve EN klinik (yalnız anılan seri; ziyaret ↔ dakika ayrı)', () => {
  const tr = [serit('Kapak', [], 'cover'), serit('Tüketim eğilimi', ['Elektrik tüketimi ve doğalgaz tüketimi üç yılda arttı.', 'Artış kış aylarında yoğun.'])];
  const r = K.kgKur(tr, K.bvKur(NOT_TRG)); assert.deepEqual(r.seri, ['Elektrik tüketimi', 'Doğalgaz tüketimi']);
  assert.deepEqual(tr[1].data.series.map((x) => x.data), [[1250.4, 1310, 1405.2], [980.5, 1020.7, 1100.9]]); assert.equal(tr[1].data.unit, 'GWh'); assert.deepEqual(tr[1].data.labels, ['2021', '2022', '2023']);
  const en = [serit('Cover', [], 'cover'), serit('Patient flow', ['Clinic visits rose every quarter.']), serit('Waiting', ['Average wait time fell from 38 to 29 minutes.', 'Visits rose while wait time fell.'])];
  const r2 = K.kgKur(en, K.bvKur(NOT_EN)); assert.equal(r2.asetat, 2, 'iki seriyi anan asetat seçilir'); assert.deepEqual(r2.seri, ['wait time']);
  assert.deepEqual(en[2].data.data, [38, 34, 31, 29]); assert.equal(en[2].data.unit, 'min'); assert.equal(en[1].k, 'list');
});
test('O3 karşı örnekler: grafik istenmedi, "grafik kullanma", destede grafik zaten var, seriyi anan asetat yok, okunamayan (belirsiz) seri → hiçbir şey değişmez', () => {
  const dene = (not, out) => { const o0 = kopya(out); assert.equal(K.kgKur(out, K.bvKur(not)), null, not.slice(0, 40)); assert.deepEqual(out, o0); };
  dene(NOT_EN.replace('Show a chart. ', ''), [serit('W', ['wait time fell'])]);
  dene(NOT_TRG.replace('Bir grafik ve tablo göster.', 'Grafik kullanma, tablo göster.'), [serit('T', ['Elektrik tüketimi arttı'])]);
  dene(NOT_EN, [serit('C', [], 'chart'), serit('W', ['wait time fell'])]);
  dene(NOT_EN, [serit('Staff', ['Nurses per shift rose.'])]);
  assert.deepEqual(K.bvKur(NOT_BEL).seri[0].d, [null, null, null], 'düzenek: sütun gerçekten belirsiz');
  dene(NOT_BEL, [serit('E', ['Elektrik tüketimi arttı.'])]);
});
test('O4 QA: dönüşümden önce REQUESTED_VISUAL_MISSING "grafik" der; sonra grafik kısmı düşer, seri değeri bulgusu (SERIES_VALUE_CHANGED) yok', () => {
  const B = K.bvKur(NOT_EN), out = [serit('Cover', [], 'cover'), serit('Waiting', ['Average wait time fell from 38 to 29 minutes.'])];
  const deck = () => ({ lang: 'en', title: 'Clinic', butunluk: B, slides: out.map((s) => ({ lay: s.k, els: [{ id: 'h' + s.t, type: 'h', text: s.t }].concat(s.k === 'chart' ? [{ id: 'c', type: 'chart', chart: s.data }] : [{ id: 't' + s.t, type: 't', text: s.b.join('\n') }]) })) });
  const vg = (d) => { const b = []; K.vgBulgu(d, b); return b.filter((z) => z.code === 'REQUESTED_VISUAL_MISSING').map((z) => z.why).join(' '); };
  assert.match(vg(deck()), /grafik/); K.kgKur(out, B); assert.doesNotMatch(vg(deck()), /grafik/);
  assert.ok(!K.denetle(deck()).some((z) => /SERIES_VALUE_CHANGED|PERIOD_CHANGED/.test(z.code)), 'birebir değerler değer bulgusu vermez');
});
test('O5 kablo: makeOutline kgKur\'u bvSoy\'dan sonra, sayiAyarla\'dan önce çağırır; sonuç plotMeta.kg', () => {
  const i = INK.indexOf('bv.soyulan = bvSoy(out, bv)'), j = INK.indexOf('var kg = kgKur(out, bv); if (kg) plotMeta.kg = kg;'), k = INK.indexOf('if (o.n > 0) sayiAyarla(out, +o.n, plotMeta');
  assert.ok(i > 0 && j > i && k > j);
  /* sunucu istemi: istenen grafik/tablo bir asetatın türü olur; fotoğraf ya da betimleyen cümle yerine geçmez (elle deploy) */
  assert.match(fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8'), /When USER INSTRUCTIONS ask for a chart or a table, at least one slide has that kind[^\n]*never stands in for it/);
});

/* ================================ P · #77 I-15/Q-06: eksik sayfa yalnız kullanıcı verisiyle ================================
   B03: 10 istendi, kaynakça yeri boş kaldı (sentetik deste), 9 çıktı. kgTablo yalnız kullanıcının kendi serilerinden birebir
   değer tablosu ekler; veri yoksa ya da seriler zaten bir tabloda duruyorsa hiçbir şey eklemez (uydurma asetat yok). */
const tabloDeste = (out, B, lang) => ({ lang, title: 'T', butunluk: B, slides: out.map((s) => ({ lay: s.k, els: [{ id: 'h' + s.t, type: 'h', text: s.t }].concat(
  s.k === 'table' ? [{ id: 'tb', type: 'table', table: s.data }] : s.k === 'chart' ? [{ id: 'c', type: 'chart', chart: s.data }] : [{ id: 't' + s.t, type: 't', text: arr(s.b).join('\n') }]) })) });
test('P1 B03: grafik asetatının hemen arkasına dönem × seri tablosu; değerler birebir (EN binlik virgül, yuvarlama yok), sayı 1 artar', () => {
  const out = b03Serit(), B = K.bvKur(FX.not); K.kgKur(out, B); const n = out.length, gi = out.findIndex((s) => s.k === 'chart');
  const r = K.kgTablo(out, B, 'en'); assert.ok(r); assert.equal(out.length, n + 1); assert.equal(r.asetat, gi + 1); const tb = out[gi + 1];
  assert.equal(tb.k, 'table'); assert.equal(tb.data.headers[0], 'Period'); assert.deepEqual(tb.data.rows.map((x) => x[0]), B.seri[0].donem.map(String));
  B.seri.filter((S) => S.donem.join('|') === B.seri[0].donem.join('|')).slice(0, 5).forEach((S, j) => S.d.forEach((v, i) => assert.equal(Number(tb.data.rows[i][j + 1].replace(/,/g, '')), v)));
  assert.ok(tb.data.rows.some((x) => /^\d{1,3}(,\d{3})+$/.test(x[1])), 'EN binlik virgülle yazılır');
  assert.deepEqual(tb.src, []); assert.ok(!/\[\d+\]/.test(JSON.stringify(tb)), 'kullanıcı verisi dış kaynağa atıflanmaz');
});
test('P2 TR enerji: TR biçimi (1.250,4 · 1.405,2), birim başlıkta; grafik yoksa sonuç asetatından önce', () => {
  const B = K.bvKur(NOT_TRG), out = [serit('Kapak', [], 'cover'), serit('Tüketim', ['x']), serit('Sonuç', ['y']), serit('Son', [], 'end')];
  const r = K.kgTablo(out, B, 'tr'); assert.equal(r.asetat, 2); assert.equal(out[3].t, 'Sonuç');
  assert.deepEqual(out[2].data.rows.map((x) => x.slice(1)), [['1.250,4', '980,5'], ['1.310', '1.020,7'], ['1.405,2', '1.100,9']]);
  assert.deepEqual(out[2].data.headers, ['Dönem', 'Elektrik tüketimi (GWh)', 'Doğalgaz tüketimi (GWh)']);
});
test('P3 karşı örnekler: kullanıcı verisi yok, okunamayan (belirsiz) seri (öteki sütun okunsa da), tek okunamayan değer, seriler zaten tabloda → hiçbir şey eklenmez', () => {
  const dene = (B, out) => { const o0 = kopya(out); assert.equal(K.kgTablo(out, B, 'tr'), null); assert.deepEqual(out, o0); };
  dene(K.bvKur('Zaman yönetimi sunumu, 10 sayfa.'), [serit('K', [], 'cover'), serit('A', ['a']), serit('S', [], 'end')]);
  dene(K.bvKur(NOT_BEL), [serit('K', [], 'cover'), serit('A', ['a']), serit('S', [], 'end')]);
  const Bx = K.bvKur(NOT_TRG); Bx.seri[0].d[1] = null; dene(Bx, [serit('K', [], 'cover'), serit('A', ['a']), serit('S', [], 'end')]);      /* okunamayan değer "—" (veri yok) diye yazılmaz */
  const tb = serit('Enerji', [], 'table'); tb.data = { headers: ['Yıl', 'Elektrik tüketimi', 'Doğalgaz tüketimi'], rows: [] };
  dene(K.bvKur(NOT_TRG), [serit('K', [], 'cover'), tb, serit('S', [], 'end')]);
});
test('P4 QA: eklenen tablo değer/dönem/belirsiz sayı/eksik tablo bulgusu vermez (EN ve TR)', () => {
  [[FX.not, 'en'], [NOT_TRG, 'tr'], [NOT_EN, 'en']].forEach(([not, lang]) => {
    const B = K.bvKur(not), out = [serit('Cover', [], 'cover'), serit('Summary', ['ok']), serit('End', [], 'end')]; assert.ok(K.kgTablo(out, B, lang), not.slice(0, 30));
    const kod = K.denetle(tabloDeste(out, B, lang)).filter((z) => /SERIES_VALUE_CHANGED|PERIOD_CHANGED|AMBIGUOUS_NUMBER|DATA_TABLE_INCOMPLETE|UNIT_CHANGED|USER_DATA_CITED|SYNTHETIC_CITED/.test(z.code));
    assert.deepEqual(kod.map((z) => z.code + ':' + z.why), [], lang + ' ' + not.slice(0, 30));
  });
});
test('P4b QA karşı örnek: tablo hücresi gerçekten değişince ("1,090" ≠ 1080, "1,1" ≠ 1100) SERIES_VALUE_CHANGED yine çıkar', () => {
  const B = K.bvKur(FX.not), out = [serit('Cover', [], 'cover'), serit('Summary', ['ok']), serit('End', [], 'end')]; K.kgTablo(out, B, 'en');
  const tb = out[1].data, j = tb.headers.findIndex((h) => /^ltv/i.test(h)); tb.rows[2][j] = '1,090';
  const kod = K.denetle(tabloDeste(out, B, 'en')).filter((z) => z.code === 'SERIES_VALUE_CHANGED').map((z) => z.why);
  assert.equal(kod.length, 1, JSON.stringify(kod)); assert.match(kod[0], /1,090/);
});
test('P5 kablo: kaynakçadan sonra, sayım uyarlamasından önce; yalnız eksik varken çağrılır', () => {
  const r = INK.indexOf("k: 'refs', b: refsSatir(srcs),"),      /* #88-T: künye satırları refsSatir'da */ t = INK.indexOf('if (plotMeta.sayi && out.length + (plotMeta.gundem || 0) < plotMeta.sayi.istek) { var kt = kgTablo(out, bv, o.lang);'), u = INK.indexOf('var sy3 = plotMeta.sayi;');
  assert.ok(r > 0 && t > r && u > t);
});

/* ================================ R · #77 Q-09: konuşmacı notu yeni olgu kanalı değil ================================
   Yeni konular (benchmark metni değil): EN hastane yeniden yatış, TR su arıtma tesisi. */
const notDeste = (not, parca, ek) => Object.assign({ lang: 'en', title: 'Readmission programme', butunluk: {}, kaynaklar: [{ sid: 'k1', baslik: 'Hospital readmission report', parca: parca == null ? [{ pid: 'p1', metin: parca === null ? '' : 'Readmissions fell 17.6% after follow-up calls; the pilot cost $1.2 million.' }] : parca }],
  slides: [{ lay: 'cover', els: [{ id: 'h0', type: 'h', text: 'Readmission programme' }] },
    { lay: 'list', notes: not, els: [{ id: 'h1', type: 'h', text: 'Follow-up calls' }, { id: 't1', type: 't', text: 'Nurses call every patient within 48 hours of discharge.' }] }] }, ek || {});
const nsc = (d, Kx) => { const b = []; (Kx || K).ykNotSayi(d, b); return b.filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM'); };
test('R1 notta destede/kullanıcı verisinde/kaynak parçasında olmayan yüzde, para ve büyük sayı → NOTES_UNSUPPORTED_CLAIM (uyarı, asetat 2)', () => {
  ['In one pilot the programme cut costs by 32%.', 'The scheme saved $4.5 million in a single year.', 'Around 25,000 patients joined the programme.'].forEach((n) => {
    const r = nsc(notDeste(n)); assert.equal(r.length, 1, n); assert.equal(r[0].slide, 2); assert.equal(r[0].severity, 'warning'); });
  const tr = notDeste('Örneğin bir tesiste arıtma maliyeti %40 düştü.', [{ pid: 'p1', metin: 'Arıtma tesisi günde 12.000 m³ su işler.' }], { lang: 'tr', title: 'Su arıtma' });
  assert.equal(nsc(tr).length, 1);
});
test('R2 karşı örnek: kaynakta (gösterim payıyla 18% ≈ 17,6%, $1.2 million), asetatta ya da kullanıcı verisinde olan sayı; süre, yıl, küçük sayım, olumsuz cümle bulgu vermez', () => {
  ['Readmissions fell about 18% after follow-up calls.', 'The pilot cost 1.2 million dollars.', 'Nurses call within 48 hours.', 'A 25-minute call and 3 weeks of follow-up are enough.', 'The pilot started in 2024 with 4 nurses.', 'This is not a 30% guarantee.'].forEach((n) => assert.deepEqual(nsc(notDeste(n)), [], n));
  assert.deepEqual(nsc(notDeste('Our target is 2,400 calls.', undefined, { butunluk: { seri: [{ ad: 'calls', d: [2400, 2600], donem: ['Q1', 'Q2'] }] } })), [], 'kullanıcı serisi');
});
test('R3 kapsam: kaynak var ama hiçbir parça kayıtlı değil → sınanmaz (eski deste); kaynak hiç yoksa yeni sayı bulgu; aynı asetata gvBulgu/kbBulgu söylediyse yinelenmez', () => {
  assert.deepEqual(nsc(notDeste('Costs fell 32%.', [])), []);
  assert.equal(nsc(notDeste('Costs fell 32%.', undefined, { kaynaklar: [] })).length, 1);
  const b = [{ code: 'NOTES_UNSUPPORTED_CLAIM', slide: 2, severity: 'warning', why: 'önceki' }]; K.ykNotSayi(notDeste('Costs fell 32%.'), b); assert.equal(b.length, 1);
});
test('R4 kablo: qaIcerik ykNotSayi\'yı gvBulgu ve ykGorselYok\'tan sonra çağırır', () => {
  const g = INK.indexOf('p0 += typeof gvBulgu === \'function\' ? gvBulgu(d, out.bulgu) : 0;'), y = INK.indexOf('ykGorselYok(d, out.bulgu);'), n = INK.indexOf('typeof gvOlumsuz === \'function\') ykNotSayi(d, out.bulgu);');
  assert.ok(g > 0 && y > g && n > y);
});

/* ================================ S · #77 Q-16/I-12: rozet bileşenleri ================================ */
test('S1 P0 (kritik bulgu) varken rozet başlığında puan yok: "yayına hazır değil · N kritik bulgu"; bileşenler ayrı (içerik puanı, teknik, yayın kapısı)', () => {
  const d = deste(FX, K, NOT_BEL); d.quality = { score: 100, pass: true };
  const yk = K.yayinKarar(d, { issues: [] }); assert.equal(yk.durum, 'not_ready');
  const ke = K.kaliteEtiket(d.quality, { score: 100, pass: true }, { summary: { errors: 0, warnings: 2 } }, yk);
  assert.ok(!/100\/100/.test(ke.metin), ke.metin); assert.equal(ke.metin, 'yayına hazır değil · ' + yk.p0 + ' kritik bulgu'); assert.equal(ke.p0, true);
  assert.deepEqual(ke.bilesen.slice(0, 2), ['içerik puanı 100/100', 'teknik: 0 hata, 2 uyarı']); assert.ok(/^yayın kapısı: hazır değil \(\d+ kritik, \d+ inceleme\)$/.test(ke.bilesen[2]), ke.bilesen[2]);
});
test('S2 karşı örnek: P0 yokken başlık etkin puanı söyler; teknik hata sınırı (D1) ayrı bileşen; teknik ölçülmediyse "ölçülmedi"; birleşik katsayı yok (içerik puanı aynen)', () => {
  const ready = { durum: 'ready', p0: 0, p1: 0 }, nr = { durum: 'needs_review', p0: 0, p1: 3 };
  assert.equal(K.kaliteEtiket({ score: 88 }, { score: 88, pass: true }, null, ready).metin, 'kalite 88/100');
  const ke = K.kaliteEtiket({ score: 88 }, { score: 59, pass: false }, { summary: { errors: 1, warnings: 0 } }, nr);
  assert.equal(ke.metin, 'puan 59/100');      /* #88: açık inceleme bulgusu (needs_review) varken rozet "kalite" demez; sayı aynı */ assert.deepEqual(ke.bilesen, ['içerik puanı 88/100', 'teknik hata nedeniyle gösterilen puan 59/100', 'teknik: 1 hata, 0 uyarı', 'yayın kapısı: inceleme gerekli (0 kritik, 3 inceleme)']);
  assert.equal(K.kaliteEtiket({ score: 70 }, { score: 70 }, null, null).bilesen[1], 'teknik: ölçülmedi'); assert.equal(K.kaliteEtiket(null, null, null, null), null);
});
test('S3 kablo: paintKalite başlığı kaliteEtiket\'ten alır, title bileşenleri ekler; eski "kalite X/100 · yayına hazır değil" birleşimi yok', () => {
  assert.ok(INK.includes("el.textContent = busy ? 'ölçülüyor…' : ke ? kaliteGorunen(ke) + (bayat ? ' · bayat' : '') : 'kaliteyi ölç';"));   /* MASTER V3 F1-01: sayısız rozet */
  assert.ok(INK.includes("(ke ? ' ' + ke.bilesen.filter(function (t) { return !/\\d\\s*\\/\\s*\\d/.test(t); }).join(' · ') + '.' : '')")); assert.ok(!INK.includes("' · yayına hazır değil' : ''"));
});

test('S4 #78 E: dört ayrı boyut (teknik · kanıt · istek kapsamı · yayın); doğrulanmamış kanıt tam sayılmaz, rozet "kalite" değil "puan" der (rozet genişlemez); birleşik puan yok', () => {
  const BY = (ink, stub) => new Function('arr', 'idGuncel', 'kyKayit', 'kyYapi', 'idK', cut(ink, '  /* #78 E: kalite dört', '  /* açıklama " · "') + ';return { boyutlar, boyutParca, boyutOzet };')(arr, stub || ((r) => !!(r.kontrol && r.kontrol.ok)), () => ({}), (sl) => /^(cover|end|refs)$/.test(sl.lay), (r) => (r && r.kontrol) || null);      /* #86: idK = kayıtlı ya da otomatik (bellek) kontrol; burada kayıtlı */
  const B = BY(INK), KE = new Function('yayinEtiket', 'boyutParca', cut(INK, '  var kaliteEtiket = function', '  var paintKalite') + ';return kaliteEtiket;')(K.yayinEtiket, B.boyutParca);
  const id = (cid, kontrol, o) => Object.assign({ cid, text: 'x', kontrol }, o || {});
  const dk = (iddia, but) => ({ butunluk: but || {}, slides: [{ lay: 'cover', els: [{ id: 'c', iddia: [id('k0', { ok: 1, durum: 'supported' })] }] }, { lay: 'list', els: [{ id: 'u', type: 'ul', iddia }] }] });
  const tk = { status: 'warning', summary: { errors: 0, warnings: 2 } }, ready = { durum: 'ready', p0: 0, p1: 0, kod: { p0: [], p1: [] }, eksik: [], sayi: { istek: 10, uret: 10 } };
  /* kanıt: hiç bakılmadı → ölçülmedi (puan yok); kapak iddiası sayılmaz */
  let o = B.boyutlar(dk([id('a'), id('b')]), tk, ready);
  assert.equal(o.kanit.durum, 'olculmedi'); assert.equal(o.kanit.toplam, 2); assert.equal(o.teknik.durum, 'uyari'); assert.equal(o.kapsam.durum, 'tamam'); assert.equal(o.yayin.durum, 'ready');
  let ke = KE({ score: 100 }, { score: 100, pass: true }, tk, ready, o);
  assert.equal(ke.metin, 'puan 100/100', 'doğrulanmamış alan tam kalite puanı gibi okunmaz'); assert.ok(ke.metin.length < 'kalite 100/100'.length, 'rozet uzamaz (editor-guvenli F1)'); assert.ok(ke.bilesen.includes('kanıt: doğrulanmadı') && ke.bilesen.includes('istek kapsamı: tam'), ke.bilesen.join(' | '));
  /* bayat ya da hatalı kontrol doğrulanmış sayılmaz; destek/çelişki/kısmi ayrı */
  o = B.boyutlar(dk([id('a', { ok: 1, durum: 'supported' }), id('b', { ok: 1, durum: 'supported' }, { bayat: 1 }), id('c', { ok: 1, durum: 'contradicted' }), id('d', { ok: 1, durum: 'partially_supported' }), id('e', { ok: 1, durum: 'supported', hata: 'kota' }), id('a', { ok: 1, durum: 'supported' })]), tk, ready);
  assert.deepEqual([o.kanit.durum, o.kanit.toplam, o.kanit.destek, o.kanit.celiski, o.kanit.kismi, o.kanit.bakilmadi], ['celiski', 5, 1, 1, 1, 2], 'kopya cid bir kez');
  assert.equal(KE({ score: 90 }, { score: 90, pass: true }, tk, ready, o).metin, 'puan 90/100');
  assert.ok(B.boyutParca(o)[0] === 'kanıt: 1/5 iddia kaynak metniyle uyumlu · 1 çelişki · 2 bakılmadı', B.boyutParca(o)[0]);
  o = B.boyutlar(dk([id('a', { ok: 1, durum: 'supported' })]), tk, ready); assert.equal(o.kanit.durum, 'tamam'); assert.equal(KE({ score: 90 }, { score: 90, pass: true }, tk, ready, o).metin, 'kalite 90/100');
  o = B.boyutlar(dk([]), null, ready); assert.equal(o.kanit.durum, 'iddia_yok'); assert.equal(o.teknik.durum, 'olculmedi'); assert.equal(KE({ score: 90 }, { score: 90, pass: true }, null, ready, o).metin, 'kalite 90/100', 'iddiasız destede kanıt eki yok');
  /* istek kapsamı: yalnız kapıdaki istek kodları; istek yoksa "istek yok", içerik denetimi çöktüyse ölçülmedi */
  const nr = { durum: 'needs_review', p0: 0, p1: 2, kod: { p0: [], p1: ['SLIDE_COUNT_UNDER', 'CITATION_MISMATCH', 'REQUESTED_VISUAL_MISSING'] }, eksik: [], sayi: { istek: 12, uret: 10 } };
  o = B.boyutlar(dk([]), tk, nr); assert.deepEqual(o.kapsam, { durum: 'eksik', eksik: ['SLIDE_COUNT_UNDER', 'REQUESTED_VISUAL_MISSING'] });
  assert.equal(B.boyutParca(o)[1], 'istek kapsamı: eksik (SLIDE_COUNT_UNDER, REQUESTED_VISUAL_MISSING)');
  assert.equal(B.boyutlar(dk([]), tk, Object.assign({}, ready, { sayi: null })).kapsam.durum, 'istek_yok');
  assert.equal(B.boyutlar(dk([], { gorselIstek: ['matris'] }), tk, Object.assign({}, ready, { sayi: null })).kapsam.durum, 'tamam');
  assert.equal(B.boyutlar(dk([]), tk, { durum: 'not_ready', p0: 1, p1: 0, kod: { p0: ['QA_UNREADABLE'], p1: [] }, eksik: ['icerik'] }).kapsam.durum, 'olculmedi');
  assert.equal(B.boyutlar(dk([]), tk, null).yayin.durum, 'not_checked');
  /* EN: rozet metni ve her bileşen İngilizce sözlükte (acadex-i18n look sadeleştirilmiş: tam → {#} → " · " parçaları → {*}) */
  const T = {}, ln = (re) => INK.match(re)[0];
  new Function('window', ln(/  var YK_TR = [^\n]+/) + ln(/  var YK_EN = [^\n]+/) + ln(/  var YK_EKSIK = [^\n]+/) + cut(INK, '  var yayinSozluk = function', '  /* §4A atıf') + ';yayinSozluk();')({ AX_EN: { t: T } });
  const NUM = /\d+(?:[.,:]\d+)*/g, esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const PAT = Object.keys(T).filter((x) => x.includes('{*}')).map((x) => new RegExp('^' + x.split(/(\{[#*]\})/).map((p) => (p === '{*}' ? '(.+?)' : p === '{#}' ? '(\\d+(?:[.,:]\\d+)*)' : esc(p))).join('') + '$'));
  const look = (t) => T[t] != null || T[t.replace(NUM, '{#}')] != null || (t.includes(' · ') && t.split(' · ').every((p) => !/[a-zçğıöşü]/i.test(p) || look(p))) || PAT.some((r) => r.test(t));
  [dk([id('a')]), dk([id('a', { ok: 1, durum: 'supported' }), id('c', { ok: 1, durum: 'contradicted' }), id('d')]), dk([])].forEach((dd) => [ready, nr].forEach((y) => {
    const e = KE({ score: 88 }, { score: 88, pass: true }, tk, y, B.boyutlar(dd, tk, y)); assert.ok(look(e.metin), 'EN metin: ' + e.metin); e.bilesen.forEach((p) => assert.ok(look(p), 'EN bileşen: ' + p)); }));
  /* kaydedilen özet: yalnız durum ve sayı */
  const oz = B.boyutOzet(B.boyutlar(dk([id('a')]), tk, nr)); assert.deepEqual(Object.keys(oz).sort(), ['kanit', 'kapsam', 'teknik', 'v', 'yayin']); assert.ok(!/"text"|"x"/.test(JSON.stringify(oz)));
  /* kablo: gerçek idGuncel kullanılır; rozet ve kayıt boyutları alır; birleşik puan alanı yok */
  assert.ok(INK.includes("var g = !r.bayat && typeof idGuncel === 'function' && idGuncel(r, reg, d)"));      /* #86: d = destenin otomatik sonucu da güncellik denetiminden geçer */
  assert.ok(INK.includes('kaliteEtiket(q, et, tk, yk, yk ? boyutlar(deck, tk, yk) : null)') && INK.includes('r.boyut = boyutOzet(boyutlar(d, tq, yk))'));
  /* mutantlar */
  const M1 = BY(INK.replace("if (!g || du === 'unverified' || rk.hata) k.bakilmadi++; else", 'if (false) k.bakilmadi++; else'));
  assert.notEqual(M1.boyutlar(dk([id('a')]), tk, ready).kanit.durum, 'olculmedi', 'M1 (bakılmamış iddia ölçülmüş sayılırsa) yakalanır');
  const M2 = BY(INK.replace("BY_KAPSAM[c] && a.indexOf(c) === i", 'a.indexOf(c) === i'));
  assert.notDeepEqual(M2.boyutlar(dk([]), tk, nr).kapsam.eksik, ['SLIDE_COUNT_UNDER', 'REQUESTED_VISUAL_MISSING'], 'M2 (istek dışı kod kapsamı düşürür) yakalanır');
  ["var ad = kn && kn.toplam && kn.durum !== 'tamam' ? 'puan ' : 'kalite ';", "kn.durum !== 'tamam' ? 'puan '"].forEach((m) => assert.equal(INK.split(m).length, 2, 'S4 mutasyon noktası: ' + m));
  const KM = new Function('yayinEtiket', 'boyutParca', cut(INK.replace("var ad = kn && kn.toplam && kn.durum !== 'tamam' ? 'puan ' : 'kalite ';", "var ad = 'kalite ';"), '  var kaliteEtiket = function', '  var paintKalite') + ';return kaliteEtiket;')(K.yayinEtiket, B.boyutParca);
  assert.notEqual(KM({ score: 100 }, { score: 100, pass: true }, tk, ready, B.boyutlar(dk([id('a')]), tk, ready)).metin, 'puan 100/100', 'M3 (ad hep "kalite") yakalanır');
  const KM2 = new Function('yayinEtiket', 'boyutParca', cut(INK.replace("kn.durum !== 'tamam' ? 'puan '", "kn.durum === 'olculmedi' ? 'puan '"), '  var kaliteEtiket = function', '  var paintKalite') + ';return kaliteEtiket;')(K.yayinEtiket, B.boyutParca);
  assert.notEqual(KM2({ score: 90 }, { score: 90, pass: true }, tk, ready, B.boyutlar(dk([id('a', { ok: 1, durum: 'supported' }), id('c', { ok: 1, durum: 'contradicted' })]), tk, ready)).metin, 'puan 90/100', 'M4 (yalnız hiç bakılmamışta "puan"; çelişkili kanıt "kalite" der) yakalanır');
});

/* ================================ T · #77 I-14/Q-22: kapakta kişisel bilgi yok ================================ */
test('T1 kapak alt satırı yalnız ay + yıl, deste dilinde; ad/bölüm/e-posta yok', () => {
  const y = String(new Date().getFullYear());
  const tr = K.kapakAlt('tr'), en = K.kapakAlt('en');
  assert.ok(tr.includes(y) && en.includes(y)); assert.equal(en, new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  assert.equal(tr, new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })); assert.notEqual(tr, en);
  assert.ok(!/profile\(|full_name|department|email/.test(INK.match(/  var kapakAlt = [^\n]+/)[0]));
});
test('T2 kablo: konu, ders kartı, kart destesi ve elle eklenen kapak kapakAlt kullanır; subLine/deptName kalmadı', () => {
  ["{ sub: [c.course_tag, kapakAlt(o.lang)].filter(Boolean).join(' · '),", " bilgi kartından · ') + kapakAlt(o.lang), source: 'blank',", "plotMeta = o.pm = { sub: kapakAlt(o.lang), source: 'topic', sourceId: null };", "{ text: (c && c.sub) || kapakAlt(deck.lang), size: 22, color: SOFT })"].forEach((x) => assert.ok(INK.includes(x), x));
  assert.ok(!/subLine\(|deptName\(/.test(INK));
});
test('T3 karşı örnek: kapak tarih satırı QA bulgularını değiştirmez (yıl sayı/dönem sayılmaz)', () => {
  const d = deste(FX, K, FX.not), d2 = kopya(d); d2.slides[0].els.forEach((e) => { if (e.type === 't' && !/synthetic|sentetik/i.test(e.text || '')) e.text = K.kapakAlt(d.lang || 'en'); });
  const k = (x) => kodlar(K.denetle(x), true).sort().join(','); assert.equal(k(d2), k(d));
});

/* ================================ U · #77 I-16/I-17: sentetik kapak etiketi ================================ */
const kapak = () => ({ lay: 'cover', els: [{ type: 'h', x: 80, y: 150, w: 800, h: 150, text: 'Kıyı kentinde gri su geri kazanımı', size: 50 }, { type: 'mark', x: 80, y: 300, w: 300, h: 22 }, { type: 't', x: 80, y: 340, w: 800, h: 40, text: 'Aralık 2026', size: 22 }] });
const ust = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
test('U1 kapsam: işaret yalnız para kalemine bağlıysa kısmi; veri/vaka/değer/şirket ya da çıplak işaret tam; tırnaklı etiket adı sayılmaz (yeni konular)', () => {
  [["Bütçe bölümünde varsayımsal maliyetleri 'varsayımsal' diye etiketle; tuzluluk ölçümü gerçek kaynaktan.", 'kismi'], ['Pilot için hypothetical costs kullan, nüfus verisi gerçek olsun.', 'kismi'],
    ['Installation costs are hypothetical; water quality data must come from sources.', 'kismi'], ['Ödenek ve işletme gideri kurgusaldır.', 'kismi'], ['Label hypothetical/synthetic capex values.', 'kismi'],
    ["Kalemleri 'kurgusal' diye işaretle; kurgusal bütçe yeterli.", 'kismi'], ['Bütün değerler sentetiktir.', 'tam'], ['A fictional bakery chain; all figures are made-up.', 'tam'], ["Kullanılan varsayımsal/sentetik değerleri 'varsayımsal' diye etiketle.", 'tam'],
    ['Veriler kurgusaldır, maliyetler varsayımsal.', 'tam'], ['Maliyetler gerçek, veriler kurgusal.', 'tam'], ['Kurgusal bir lojistik firması için.', 'tam']].forEach(([n, k]) => assert.equal(K.bvSentKapsam(n), k, n));
  assert.equal(K.bvKur("Gider kalemleri varsayımsal, gerisi kaynaklı.").sentKapsam, 'kismi'); assert.equal(K.bvKur('Tüm satış verisi sentetik.').sentKapsam, undefined, 'tam kapsamda alan eklenmez (eski künye birebir)');
  assert.equal(K.bvKur('Saha verisi kaynaktan.').sentKapsam, undefined);
});
test('U2 etiket metni: kısmi kapsamda kapak "gerçek veri değildir" demez; tam kapsamda eski metin birebir; ikisi de sentetik işaretli (QA etiketi görür)', () => {
  const k = [kapak()]; K.gvYerlestir(k, { sentetik: true, sentKapsam: 'kismi', seri: [] }, false); const e = k[0].els.filter((x) => x.gv === 'sentetik')[0];
  assert.equal(e.text, 'Varsayımsal değerler içerir · kullanıldığı yerde işaretli'); assert.ok(!/gerçek|değildir/.test(e.text) && /varsayımsal/i.test(e.text));
  const en = [kapak()]; K.gvYerlestir(en, { sentetik: true, sentKapsam: 'kismi', seri: [] }, true); assert.equal(en[0].els.filter((x) => x.gv)[0].text, 'Contains hypothetical values · labelled where used');
  const t = [kapak()]; K.gvYerlestir(t, { sentetik: true, seri: [] }, false); assert.equal(t[0].els.filter((x) => x.gv)[0].text, 'Sentetik veri senaryosu · gerçek şirket veya müşteri verisi değildir');
  assert.ok(INK.includes("ks ? (en ? 'Hypothetical values · user assumption' : 'Varsayımsal değer · kullanıcı varsayımı')"), 'veri asetatı etiketi de kapsama uyar');
  assert.ok(INK.includes('if (deck.butunluk && bv0 && bv0.sentKapsam) deck.butunluk.sentKapsam = bv0.sentKapsam;'), 'künyeye geçer (sonraki yeniden basım aynı metni yazar)');
});
test('U3 yerleşim: fotoğraflı kapakta etiket künye şeridine ve künyeye binmez, koyu panoda; sıra fark etmez (etiket önce ya da fotoğraf önce)', () => {
  const p = { w: 1600, h: 900, url: 'x' }, kontrol = (sl, ad) => {
    const e = sl.els.filter((x) => x.gv === 'sentetik'), cr = sl.els.filter((x) => x.type === 't' && /Fotoğraf/.test(x.text || '')), pano = sl.els.filter((x) => x.type === 'rect');
    assert.equal(e.length, 1, ad); assert.equal(cr.length, 1, ad); assert.ok(!ust(e[0], cr[0]) && !ust(e[0], pano[1]), ad + ' künye/şerit çakışması');
    assert.ok(e[0].x >= pano[0].x && e[0].y >= pano[0].y && e[0].x + e[0].w <= pano[0].x + pano[0].w && e[0].y + e[0].h <= pano[0].y + pano[0].h, ad + ' panoda');
    sl.els.filter((x) => x.type === 't' && !x.gv && x !== cr[0]).concat(sl.els.filter((x) => x.type === 'h')).forEach((x) => assert.ok(!ust(e[0], x), ad + ' başlık/alt satır çakışması'));
    assert.equal(e[0].color, '#D6DCEA', ad + ' koyu zeminde açık renk');
  };
  const a = kapak(); K.gvYerlestir([a], { sentetik: true, seri: [] }, false); K.placeTam(a, p, 'alt'); kontrol(a, 'etiket önce');
  const b = kapak(); K.placeTam(b, p, 'alt'); const r = K.gvYerlestir([b], { sentetik: true, seri: [] }, false); assert.deepEqual(r.etiket, [0], 'fotoğraf önceyse etiket yine konur (SYNTHETIC_LABEL_MISSING olmaz)'); kontrol(b, 'fotoğraf önce');
});
test('U4 karşı örnek: fotoğrafsız kapak eski yerinde (alt bant); sentetik olmayan destede etiket yok', () => {
  const c = kapak(); K.gvYerlestir([c], { sentetik: true, seri: [] }, false); const e = c.els.filter((x) => x.gv)[0]; assert.equal(e.y, 540 - 22 - 26); assert.equal(e.size, 15);
  const d = kapak(); assert.deepEqual(K.gvYerlestir([d], { sentetik: false, seri: [] }, false).etiket, []); assert.ok(!d.els.some((x) => x.gv));
});

/* ================================ V · #77 I-21: kolon çeşidi terimi bölmez ================================ */
const kolon = (b) => K.VARY.list[6]('Başlık', b);      /* dizin 6 = kaynaktaki "7 · kolonlar" (yorum 1'den sayar) */
test('V1 alıntılanmış gün planı ya da çok etiketli madde kolona açılmaz (yeni konu: haftalık antrenman planı)', () => {
  const ok = ['Isınma: eklemleri hazırlayan on dakikalık hafif koşu yapılır', 'Kuvvet: büyük kas gruplarına üç set çalışma uygulanır', 'Esneme: kas gerginliğini azaltan statik hareketler yapılır'];
  assert.ok(kolon(ok), 'olağan terim: açıklama kolonlara açılır');
  assert.equal(kolon(ok.slice(0, 2).concat(['"Salı: 40 dk tempo koşusu, 10 dk esneme; Perşembe: 30 dk aralıklı koşu; Cumartesi: uzun koşu" [2]'])), null, 'tırnakla başlayan plan');
  assert.equal(kolon(ok.slice(0, 2).concat(['Salı: 40 dk tempo koşusu ve esneme; Perşembe: 30 dk aralıklı koşu ve soğuma'])), null, 'gövdede ikinci etiket');
  assert.equal(kolon(ok.slice(0, 2).concat(['Week one: base mileage at easy pace. Week two: add one tempo session'])), null, 'EN iki sözcüklü ikinci etiket');
  assert.equal(kolon(['“Önemli” ilke: hedefin ölçülebilir olması ve süreye bağlanması'].concat(ok.slice(0, 2))), null, 'terimde tırnak');
});
test('V2 karşı örnek: gövdede saat (10:30), oran (3:1) ya da tek iki nokta kolon çeşidini engellemez; terim/gövde birebir', () => {
  const b = ['Sabah: ilk ders 10:30 başlar, öncesi tekrar için ayrılır', 'Oran: çalışma ve mola süresi 3:1 dengede tutulur', 'Akşam: gün sonu kısa bir özet ve ertesi günün planı yazılır'];
  const out = kolon(b); assert.ok(out); const t = out.filter((e) => e.type === 't'); assert.deepEqual(t.filter((e, i) => i % 2 === 0).map((e) => e.text), ['Sabah', 'Oran', 'Akşam']);
  assert.ok(t[1].text.startsWith('İlk ders 10:30'));
});

/* ================================ F · mutasyon ================================ */
/* ================================ W · #77 Q-12/I-10: tarih rolleri · yokluk iddiası · hesap temeli ================================ */
/* yeni konular (B05 metni yok): okul kütüphanesi dijitalleşme projesi (TR), şehir içi bisiklet paylaşımı (EN) */
const NOT_KUT = 'Hedef kitle: il milli eğitim kurulu. 2024 ödünç verisini kullan. Proje süresi 2 yıl, veri yılı 2024 olarak kalsın.';
const NOT_KUT_SURESIZ = 'Hedef kitle: il milli eğitim kurulu. 2024 ödünç verisini kullan.';
const NOT_BIS = 'Use the 2023 ridership data. The pilot runs for 18 months. Compare with the past 3 years.';
const T0 = Date.UTC(2026, 11, 1);
const zc = (yillar, metin) => ({ lay: 'time', els: [{ type: 'h', text: 'Zaman çizelgesi' }].concat(...yillar.map((y, i) => [{ type: 't', text: String(y) }, { type: 't', text: metin[i] }])) });
const tDeste = (not, slides, Kx, o) => Object.assign({ updated: T0, butunluk: (Kx || K).bvKur(not), slides }, o || {});
const tkod = (d, Kx) => { const b = []; (Kx || K).ykTarih(d, b); return b.map((z) => z.code + '@' + z.slide); };
const PLAN = ['Dijital katalog ve pilot okuma salonu kurulumu.', 'Bütün şubelere yaygınlaştırma ve izleme.'];
test('W1 bvTarihRol: yılın rolü en yakın rol sözcüğünden (veri/rapor/kıyas/hedef/başlangıç), süre yalnız program/proje bağlamında; "son 3 yıl" kıyas dönemi, süre değil; künyede yalnız yıl + rol', () => {
  const b = K.bvKur(NOT_KUT); assert.deepEqual(b.tarihRol, [{ y: 2024, rol: 'veri' }, { y: 2024, rol: 'veri' }]); assert.deepEqual(b.sure, { n: 2, birim: 'yil' });
  const e = K.bvTarihRol('Use 2022 census figures; the pilot starts in 2027 and runs 18 months, with full coverage by 2030. 2021 report says otherwise.');
  assert.deepEqual(e.rol, [{ y: 2022, rol: 'veri' }, { y: 2027, rol: 'baslangic' }, { y: 2030, rol: 'hedef' }, { y: 2021, rol: 'rapor' }]); assert.deepEqual(e.sure, { n: 18, birim: 'ay' });
  assert.equal(K.bvTarihRol(NOT_BIS).sure.n, 18); assert.equal(K.bvTarihRol('Son 3 yıllık program verisiyle kıyasla.').sure, null); assert.equal(K.bvTarihRol('3 yıllık deneyim yeterli.').sure, null, 'program/süre bağlamı yok');
  assert.ok(!JSON.stringify(b.tarihRol).includes('ödünç'), 'not metni saklanmaz');
});
test('W2 ykTarih: veri yılı (2024) planın başlangıcı yapılırsa DATE_ROLE_CHANGED; geçmiş yıl başlangıç; süre ≠ çizelge; işaretsiz başlangıç yılı bilgi; tarihsel çizelge ve varsayım etiketli plan geçer', () => {
  assert.deepEqual(tkod(tDeste(NOT_KUT, [zc([2024, 2025], PLAN)])), ['DATE_ROLE_CHANGED@1']);
  assert.deepEqual(tkod(tDeste('Proje süresi 2 yıl.', [zc([2025, 2026], PLAN)])), ['DATE_ROLE_CHANGED@1'], 'geçmiş yıl (2025 < 2026) gelecekteki başlangıç');
  assert.deepEqual(tkod(tDeste(NOT_KUT_SURESIZ, [zc([2024, 2025], PLAN)])), ['DATE_ROLE_CHANGED@1'], 'süre yoksa da veri yılı başlangıç olmaz');
  assert.deepEqual(tkod(tDeste(NOT_KUT, [zc([2027, 2028, 2029, 2030], ['a kurulumu.', 'b', 'c', 'd'])])), ['DATE_ROLE_CHANGED@1'], 'çizelge 4 yıl, süre 2 yıl');
  assert.deepEqual(tkod(tDeste(NOT_KUT, [zc([2027, 2028], PLAN)])), ['DATE_ASSUMPTION_UNLABELED@1']);
  assert.deepEqual(tkod(tDeste(NOT_KUT, [zc([2027, 2028], ['Varsayım: pilot okuma salonu kurulumu.', PLAN[1]])])), [], 'varsayım diye işaretli');
  assert.deepEqual(tkod(tDeste(NOT_KUT + ' Proje 2027\'de başlasın.', [zc([2027, 2028], PLAN)])), [], 'başlangıç yılı kullanıcıdan');
  assert.deepEqual(tkod(tDeste(NOT_KUT, [zc([2019, 2021, 2024], ['Kütüphane açıldı.', 'Katalog dijitalleştirildi.', 'Ödünç sistemi yenilendi.'])])), [], 'tarihsel çizelge');
  assert.deepEqual(tkod(tDeste('Kütüphane tarihini anlat.', [zc([2024, 2025], PLAN)])), [], 'süre ve rol yoksa sınanmaz');
  assert.deepEqual(tkod(tDeste(NOT_BIS, [zc([2023, 2024], ['Pilot launch with 40 stations.', 'Citywide rollout.'])])), ['DATE_ROLE_CHANGED@1'], 'EN: data year as start');
});
const ky = (n, baslik, tarih, parca) => ({ n, sid: 's' + n, baslik, tarih, parca: (parca || []).map((m) => ({ metin: m })) });
const yk = (slides, K0) => { const b = []; K.ykYokluk({ slides, kaynaklar: K0 }, b); return b.map((z) => z.code + '@' + z.slide); };
const ls = (baslik, satirlar, notes) => ({ lay: 'list', els: [{ type: 'h', text: baslik }, { type: 'ul', text: satirlar.join('\n') }], notes });
test('W3 ykYokluk: "2024 ödünç verisi yok" iddiası + destede 2024 yılının aynı konudaki kaynağı → DATA_ABSENCE_CONTRADICTED (uyarı); başka yıl/konu, yokluk sözü yok, gündem → yok; EN', () => {
  const K1 = [ky(1, '2024 Halk Kütüphaneleri Ödünç İstatistikleri', '2024')];
  assert.deepEqual(yk([ls('Gündem', ['2024 ödünç verisinin eksikliği']), ls('Mevcut durum', ['2024 için güvenilir ödünç verisi bulunmamaktadır.'])], K1), ['DATA_ABSENCE_CONTRADICTED@2']);
  assert.deepEqual(yk([ls('Mevcut durum', ['Katalog yenilendi.'], '2024 ödünç verisi kaynakta yok.')], K1), ['DATA_ABSENCE_CONTRADICTED@1'], 'not da sınanır');
  assert.deepEqual(yk([ls('Mevcut durum', ['2024 için güvenilir ödünç verisi bulunmamaktadır.'])], [ky(1, '2022 Halk Kütüphaneleri Ödünç İstatistikleri', '2022')]), [], 'başka yıl');
  assert.deepEqual(yk([ls('Mevcut durum', ['2024 için güvenilir ödünç verisi bulunmamaktadır.'])], [ky(1, '2024 Belediye Bütçe Raporu', '2024')]), [], 'başka konu');
  assert.deepEqual(yk([ls('Mevcut durum', ['2024 ödünç verisi 12 şubeden toplandı.'])], K1), [], 'yokluk sözü yok');
  assert.deepEqual(yk([ls('Ridership', ['No reliable 2023 ridership data is available for the east district.'])], [ky(2, '2023 Annual Ridership Report', '2023')]), ['DATA_ABSENCE_CONTRADICTED@1']);
  const b = []; K.ykYokluk({ slides: [ls('X', ['2024 için güvenilir ödünç verisi bulunmamaktadır.'])], kaynaklar: K1 }, b); assert.equal(b[0].severity, 'warning'); assert.ok(/\[1\]/.test(b[0].why));
});
const hs = (slides, B, K0) => { const b = []; K.ykHesapTemel({ slides, butunluk: B || {}, kaynaklar: K0 || [] }, b); return b.map((z) => z.code + '@' + z.slide); };
test('W4 ykHesapTemel: birim maliyet + toplam var, miktar yok → CALCULATION_BASIS_MISSING; miktar × birim gösterilince yok; temelsiz büyük hedef bulgu; kaynakta/kullanıcıda/başka asetatta olan, varsayım etiketli ya da yüzde hedef geçer', () => {
  const ust = ['Tarayıcı birim maliyeti 45 000 TL (varsayımsal)', 'Raf etiketi birim maliyeti 8 TL (varsayımsal)'];
  assert.deepEqual(hs([ls('Maliyet', ust.concat(['2 yıllık toplam bütçe 1,2 M TL']))]), ['CALCULATION_BASIS_MISSING@1']);
  assert.deepEqual(hs([ls('Maliyet', ust.concat(['12 adet × 45 000 TL + 80 000 etiket × 8 TL = 1,18 M TL toplam']))]), [], 'miktar ve hesap var');
  assert.deepEqual(hs([ls('KPI', ['Yıllık 2 M ödünç hedefi.'])]), ['CALCULATION_BASIS_MISSING@1']);
  assert.deepEqual(hs([ls('KPI', ['Yıllık 2 M ödünç hedefi.'])], {}, [ky(1, 'X', '2024', ['Libraries reached 2 million loans in 2024.'])]), [], 'kaynak parçasında');
  assert.deepEqual(hs([ls('KPI', ['Yıllık 2 M ödünç hedefi.'])], {}, [ky(1, 'X', '2024', ['Loans: 1.6 million in 2024.'])]), ['CALCULATION_BASIS_MISSING@1'], '%5 dışında (1,6 M ≠ 2 M)');
  assert.deepEqual(hs([ls('KPI', ['Yıllık 2 M ödünç hedefi.'])], { deger: [2000000] }), [], 'kullanıcı değeri');
  assert.deepEqual(hs([ls('KPI', ['Yıllık 2 M ödünç hedefi (varsayım).'])]), [], 'varsayım etiketli');
  assert.deepEqual(hs([ls('KPI', ['Ödünçte %20 artış hedefi.', 'Hedef: 2027 sonunda 40 şube.'])]), [], 'yüzde/küçük sayı/yıl');
  assert.deepEqual(hs([ls('Plan', ['Toplam 2 M ödünç hedefi.']), ls('Hesap', ['40 şube × 50 000 ödünç = 2 M'])]), [], 'başka asetatta hesap');
});
test('W5 kablo ve sınıf: qaIcerik ykTarih/ykYokluk/ykHesapTemel\'i ykNotSayi\'dan sonra çağırır; kodlar ICERIK + QA_ONERI\'de, P1 (YK_P1) ama P0 değil; DATE_ASSUMPTION_UNLABELED bilgi; künye tarihRol/sure; sunucu istem kuralı', () => {
  const q = cut(INK, '  var qaIcerik = function', '    var bit = function () {'), n = q.indexOf('ykNotSayi(d, out.bulgu);'), t = q.indexOf('ykTarih(d, out.bulgu);');
  assert.ok(n > 0 && t > n && /ykYokluk\(d, out\.bulgu\)/.test(q) && /ykHesapTemel\(d, out\.bulgu\)/.test(q));
  const ON = cut(INK, '  var QA_ONERI = {', '\n  };\n'), P1 = cut(INK, '  var YK_P1 = {', '};');
  ['DATE_ROLE_CHANGED', 'DATA_ABSENCE_CONTRADICTED', 'CALCULATION_BASIS_MISSING'].forEach((k) => { assert.ok(ON.includes(k + ':'), k); assert.ok(P1.includes(k + ': 1'), k); assert.ok(!K.QA_KRITIK[k], k); });
  assert.ok(ON.includes('DATE_ASSUMPTION_UNLABELED:') && /DATE_ASSUMPTION_UNLABELED: \['info'/.test(INK));
  assert.ok(/deck\.butunluk\.tarihRol = bv0\.tarihRol\.slice\(0, 12\); if \(bv0\.sure\) deck\.butunluk\.sure = bv0\.sure;/.test(INK));
  const SRV = fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8'); assert.ok(/DATES HAVE ROLES \(#77 Q-12\)/.test(SRV));
});

/* ================================ X · #77 Q-11/I-09/I-26: öğretim doğruluğu (yapısal, konudan bağımsız) ================================ */
/* yeni konular (B04 metni yok): SWOT (EN), PUKÖ döngüsü (TR), not alma teknikleri (TR), sınav adları LGS/YKS/GCSE */
const NOT_OGR = 'Hedef kitle: ortaokul öğrencileri. Amaç: öğretmek. Bölümler: geri bildirim, not alma, sonuç.';
const og = (not, slides) => { const b = []; K.ykOgretim({ slides, butunluk: K.bvKur(not) }, b); return b.map((z) => z.code + '@' + z.slide); };
const oz = (baslik, satirlar, o) => Object.assign({ lay: 'list', els: [{ type: 'h', text: baslik }].concat(satirlar.map((t) => ({ type: 't', text: t }))) }, o || {});
const SWOT3 = ['Strengths: what the team does well', 'Weaknesses: where the team falls short', 'Opportunities: trends the team can use'];
test('X1 bvDuzey/ogretim: dinleyici düzeyi yalnız hedef kitle cümlesinden, tek düzey; öğretim amacı notta açıkça; künyede yalnız etiket', () => {
  const b = K.bvKur(NOT_OGR); assert.equal(b.duzey, 'ortaokul'); assert.equal(b.ogretim, 1); assert.equal(b.bolum.length, 3);
  assert.equal(K.bvKur('Audience: undergraduate students. Purpose: teach the basics.').duzey, 'universite');
  assert.equal(K.bvKur('Audience: undergraduate students. Purpose: teach the basics.').ogretim, 1);
  assert.equal(K.bvKur('Hedef kitle: lise ve üniversite öğrencileri.').duzey, undefined, 'iki düzey → yok');
  assert.equal(K.bvKur('Lise verilerini kullan. Hedef kitle: belediye meclisi.').duzey, undefined, 'kitle cümlesi dışındaki düzey sayılmaz');
  assert.equal(K.bvKur('Hedef kitle: yönetim kurulu. Bölümler: risk, maliyet.').ogretim, undefined);
  assert.ok(/if \(bv0\.duzey\) deck\.butunluk\.duzey = bv0\.duzey; if \(bv0\.ogretim\) deck\.butunluk\.ogretim = 1; if \(arr\(bv0\.bolum\)\.length\) deck\.butunluk\.bolum = bv0\.bolum\.slice\(0, 12\);/.test(INK), 'düzey/öğretim/bölüm listesi kayda girer (I-05 bölüm listesi önce kayda hiç girmiyordu)');
});
test('X2 CONCEPT_INCOMPLETE: başlıktaki kısaltmanın harfinden az "Etiket: açıklama" bileşeni → uyarı, baş harfler tutuyorsa eksik harf; tam liste, kısaltmasız başlık, 3 harfli kısaltma, "Kaynak:" satırı geçer', () => {
  assert.deepEqual(og('', [oz('SWOT Analysis for a Student Club', SWOT3)]), ['CONCEPT_INCOMPLETE@1']);
  const b = []; K.ykOgretim({ slides: [oz('SWOT Analysis', SWOT3)], butunluk: {} }, b); assert.ok(/eksik: T/.test(b[0].why) && b[0].severity === 'warning', b[0].why);
  assert.deepEqual(og('', [oz('SWOT Analysis', SWOT3.concat(['Threats: risks outside the team']))]), []);
  assert.deepEqual(og('', [oz('PUKÖ Döngüsü ile Proje', ['Planla: hedefi ve adımları yaz', 'Uygula: küçük bir denemeyle başla', 'Kontrol et: sonucu hedefle karşılaştır'])]), ['CONCEPT_INCOMPLETE@1'], 'TR');
  assert.deepEqual(og('', [oz('Kulüp Analizi', SWOT3)]), [], 'kısaltma yok');
  assert.deepEqual(og('', [oz('KPI Takibi', SWOT3)]), [], '3 harf, 3 bileşen eksik değil');
  assert.deepEqual(og('', [oz('SWOT Analysis', SWOT3.slice(0, 2).concat(['Kaynak: [1]']))]), [], '2 bileşen (<3) sınanmaz; Kaynak etiketi bileşen değil');
  assert.deepEqual(og('', [oz('SWOT Analysis', SWOT3.concat(['Kaynak: [1]']))]), ['CONCEPT_INCOMPLETE@1'], 'Kaynak: bileşen sayılmaz');
});
test('X3 SECTION_CONTENT_MISSING: öğretim destesinde başlık "Bölüm: Y" ama gövde bölümü anmayıp Y\'yi anlatıyorsa uyarı; gövde bölümü anıyorsa, anlatı destesinde, sağ yan bölümü taşıyorsa yok', () => {
  const s = oz('Not alma: Cornell ve Zihin Haritası', ['Cornell yöntemi: sayfayı üç alana böl', 'Zihin haritası: ana fikri ortaya yaz, dalları çiz']);
  assert.deepEqual(og(NOT_OGR, [s]), ['SECTION_CONTENT_MISSING@1']);
  assert.deepEqual(og(NOT_OGR, [oz('Not alma: Cornell ve Zihin Haritası', ['Not alırken sayfayı üç alana böl (Cornell)', 'Zihin haritası: ana fikri ortaya yaz'])]), [], 'gövde bölümü anıyor');
  assert.deepEqual(og('Hedef kitle: yönetim kurulu. Bölümler: geri bildirim, not alma, sonuç.', [s]), [], 'öğretim destesi değil');
  assert.deepEqual(og(NOT_OGR, [oz('Konu: Not alma', ['Cornell yöntemi: sayfayı üç alana böl'])]), [], 'bölüm sağ yanda');
  assert.deepEqual(og(NOT_OGR, [oz('Sonuç: Üç temel çıkarım', ['Cornell düzenli tekrar sağlar.'])]), [], 'sağ yan eş anlamlı (çıkarım)');
});
test('X4 AUDIENCE_LEVEL_MISMATCH (bilgi): dinleyici düzeyi açıkken asetat/notta başka düzeyin sınav/okul işareti; aynı düzey, iki düzeyli geçiş cümlesi, düzeysiz deste geçer; EN', () => {
  assert.deepEqual(og(NOT_OGR, [oz('Örnek plan', ['Pazartesi: 30 dk tekrar'], { notes: 'Örneğin YKS deneme sınavına göre plan yap.' })]), ['AUDIENCE_LEVEL_MISMATCH@1']);
  assert.deepEqual(og(NOT_OGR, [oz('Örnek plan', ['LGS deneme sınavından önce 30 dk tekrar'])]), [], 'aynı düzey');
  assert.deepEqual(og(NOT_OGR, [oz('Geçiş', ['Ortaokuldan liseye geçişte çalışma düzeni değişir.'])]), [], 'iki düzey aynı cümlede');
  assert.deepEqual(og('Bölümler: plan, sonuç.', [oz('Örnek plan', ['YKS denemesi'])]), [], 'düzey yok');
  assert.deepEqual(og('Audience: undergraduate students. Purpose: teach.', [oz('Example plan', ['Revise two GCSE past papers each week'])]), ['AUDIENCE_LEVEL_MISMATCH@1']);
  const b = []; K.ykOgretim({ slides: [oz('X', ['YKS denemesi'])], butunluk: K.bvKur(NOT_OGR) }, b); assert.equal(b[0].severity, 'info');
});
test('X5 kablo ve sınıf: qaIcerik ykOgretim\'i çağırır; kodlar ICERIK + QA_ONERI; CONCEPT_INCOMPLETE/SECTION_CONTENT_MISSING P1, AUDIENCE_LEVEL_MISMATCH bilgi; FQ_AILE istemci = sunucu; son QA öğretim yönergesi', () => {
  const q = cut(INK, '  var qaIcerik = function', '    var bit = function () {'); assert.ok(/ykHesapTemel\(d, out\.bulgu\); ykOgretim\(d, out\.bulgu\);/.test(q));
  const ON = cut(INK, '  var QA_ONERI = {', '\n  };\n'), P1 = cut(INK, '  var YK_P1 = {', '};');
  ['CONCEPT_INCOMPLETE', 'SECTION_CONTENT_MISSING'].forEach((k) => { assert.ok(ON.includes(k + ':') && P1.includes(k + ': 1') && !K.QA_KRITIK[k], k); assert.ok(new RegExp(k + ": \\['warning'").test(INK), k); });
  assert.ok(ON.includes('AUDIENCE_LEVEL_MISMATCH:') && /AUDIENCE_LEVEL_MISMATCH: \['info'/.test(INK) && !P1.includes('AUDIENCE_LEVEL_MISMATCH'));
  const SRV = fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8');
  assert.ok(/CONCEPT_INCOMPLETE: "AI_CLAIM_UNSUPPORTED", SECTION_CONTENT_MISSING: "AI_TITLE_MISMATCH"/.test(SRV) && /CONCEPT_INCOMPLETE: 'AI_CLAIM_UNSUPPORTED', SECTION_CONTENT_MISSING: 'AI_TITLE_MISMATCH'/.test(INK));
  assert.ok(/When the deck teaches[^"]*educational accuracy[^"]*framework or acronym[^"]*swapped[^"]*education level[^"]*research finding/.test(SRV), 'son QA öğretim yönergesi');
});

/* ================================ Y · #77 I-13: son QA'nın istenen bölüm listesi = deterministik SECTION_DROPPED listesi ================================ */
/* yeni konu (B01 metni yok): kıyı erozyonu raporu; notta SA_BOLUM sözlüğü dışında açık bölüm adları */
const NOT_KIY = 'Bölümler: kuramsal arka plan, bulgular, saha gözlemleri, kıyı profili, öneriler.';
const kiyDeste = () => ({ slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Kıyı erozyonu' }] },
  { lay: 'list', els: [{ type: 'h', text: 'Saha gözlemleri' }, { type: 't', text: 'Kumul hattı geriledi.' }] },
  { lay: 'list', els: [{ type: 'h', text: 'Bulgular' }, { type: 't', text: 'Gerileme kuzeyde daha hızlı.' }] },
  { lay: 'list', els: [{ type: 'h', text: 'Öneriler' }, { type: 't', text: 'Kumul bitkilendirmesi önerilir.' }] }], butunluk: Object.assign(K.bvKur(NOT_KIY), { talep: K.bvKur(NOT_KIY).talep || [] }) });
test('Y1 fqIstenen: SA_BOLUM gruplarına ek olarak notun açık bölüm listesi gider; SA grubuna düşen ad (bulgular, öneriler) iki kez gitmez; bölüm listesi yoksa önceki davranış', () => {
  const d = kiyDeste(), I = K.fqIstenen(d);
  ['kuramsal arka plan', 'saha gözlemleri', 'kıyı profili'].forEach((x) => assert.ok(I.includes(x), x + ' ' + JSON.stringify(I)));
  assert.equal(I.filter((x) => /bulgu/.test(x)).length, 1, JSON.stringify(I)); assert.equal(I.filter((x) => /öneri/.test(x)).length, 1, JSON.stringify(I));
  assert.deepEqual(K.fqIstenen({ slides: [], butunluk: { talep: ['yöntem'] } }), ['yöntem']);
  assert.deepEqual(K.fqIstenen({ slides: [] }), []);
});
test('Y2 aynı eksik iki tarafta aynı adla: SECTION_DROPPED eksik listesi (yapı alanı) fqDetEksik ile kapsam etiketine eşlenir; karşılanmış bölüm listede yok', () => {
  const d = kiyDeste(), det = K.fqDetEksik(d);
  assert.ok(det.includes('kuramsal arka plan') && det.includes('kiyi profili'), JSON.stringify(det));
  assert.ok(!det.includes('saha gozlemleri') && !det.some((x) => /bulgu|oneri/.test(x)), JSON.stringify(det));
  const b = []; K.bvBulgu(d, b); const z = b.find((x) => x.code === 'SECTION_DROPPED'); assert.ok(z && Array.isArray(z.eksik) && z.eksik.length === 2, JSON.stringify(z));
});
test('Y3 kapsam satırı: yapay zekâ "karşılanmış" derken kural eksik bulursa "celiski" (kural geçerli), EN karşılığı var; FQ_MAX_ISTENEN istemci = sunucu = 12', () => {
  const r = cut(INK, '  var sonQaBolum = function', '\n  };\n');
  assert.ok(/celiski: 'yapay zekâ karşılanmış dedi, kural denetimi eksik buldu \(kural geçerli\)'/.test(r) && /var u = kd\(k\); return '<span data-fq-bolum="' \+ u \+ '">' \+ X\(k\.bolum\) \+ ': ' \+ KT\[u\]/.test(r), 'çelişki satırı');
  assert.ok(/k\.durum === 'covered' && DE\.length && DE\.indexOf\(bvKat\(String\(k\.bolum\)\.slice\(0, 40\)\)\) >= 0 \? 'celiski'/.test(r));
  assert.ok(INK.includes("'yapay zekâ karşılanmış dedi, kural denetimi eksik buldu (kural geçerli)': 'AI says covered; the rule check found it missing (the rule applies)'"));
  const SRV = fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8');
  assert.ok(/FQ_MAX_ISTENEN = 12\b/.test(SRV) && /var FQ_MAX_ISTENEN = 12;/.test(INK) && /if \(I\.length < FQ_MAX_ISTENEN\) I\.push\(t\); else kes1\('istenen'\);/.test(INK), 'sınır iki yanda aynı, kırpma sessiz değil');
});

/* ================================ Z · #77 I-23: genel coğrafya adı yer değil · çoklu atıfta sayıyı içermeyen kaynak (bilgi) ================================ */
/* yeni konular (B05 metni yok): Bursa yağmur bahçeleri ↔ "Marmara Bölgesi’nde"; Eskişehir bisiklet istasyonları (EN binlik kaynak) */
const geoD = (parca) => ({ lang: 'tr', title: 'Yağmur bahçeleri', slides: [{ lay: 'cover', els: [{ id: 'k', type: 'h', text: 'Yağmur bahçeleri' }] },
  { lay: 'content', els: [{ id: 'h1', type: 'h', text: 'Uygulama' }, { id: 'g1', type: 't', text: "Bursa'da 40 park alanı yağmur bahçesine dönüştürüldü.", iddia: [{ cid: 'c1', text: "Bursa'da 40 park alanı yağmur bahçesine dönüştürüldü.", durum: 'unverified', kanit: [{ sid: 's1', pid: 'p1', rol: 'aday' }] }] }], src: ['s1'] }],
  kaynaklar: [{ sid: 's1', n: 1, baslik: 'Yağmur bahçesi rehberi', parca: [{ pid: 'p1', metin: parca }] }] });
const geo = (parca) => { const b = []; K.bvBulgu(geoD(parca), b); return b.filter((z) => z.code === 'GEO_MISMATCH'); };
test('Z1 genel coğrafya adı ("Bölgesi’nde", "Ovası’nda", "Havzası’nda") kaynağın yeri sayılmaz → GEO_MISMATCH yok; gerçek başka şehir yine P0', () => {
  for (const m of ['Marmara Bölgesi’nde kentler yağmur bahçesi uygulamaktadır.', 'Konya Ovası’nda yeraltı suyu azalıyor; yağmur bahçesi önerilir.', 'Ege Havzası’nda yüzey akışı artıyor.']) assert.deepEqual(geo(m), [], m);
  const g = geo("Ankara'da 40 park alanı yağmur bahçesine dönüştürüldü."); assert.equal(g.length, 1, 'karşı örnek: başka şehir'); assert.equal(g[0].severity, 'error');
});
/* #88 canlı Rönesans: 10. asetat "İtalya'da …" satırı İngilizce "Italy" kaynağına, 8. asetat Vatikan satırı İtalya kaynağına bağlıyken GEO_MISMATCH (P0).
   Kök: iki ayrı `var BV_ES` aynı kapsamdaydı, bölüm eş ad dizisi yer eşdeğerliği sözlüğünü çalışma anında eziyordu (Türkiye↔Turkey bile eşleşmiyordu);
   ayrıca "Italy" toLocaleLowerCase('tr') ile "ıtaly" oluyordu. Gerçek uyuşmazlık (kaynakta sayı başka şehir için) yine yakalanır. */
const geoR = (sat, parca, lang) => { const d = geoD(parca); d.lang = lang || 'tr'; d.slides[1].els[1].text = sat; d.slides[1].els[1].iddia[0].text = sat; const b = []; K.bvBulgu(d, b); return b.filter((z) => z.code === 'GEO_MISMATCH'); };
test('Z3b (#88) TR/EN yer eşdeğerliği: İtalya↔Italy, Türkiye↔Turkey, Floransa↔Florence yanlış P0 vermez; kaynakta sayı başka yer için geçiyorsa yine P0', () => {
  assert.deepEqual(geoR("İtalya'da 1500'lerde 40 büyük atölye vardı [1]", 'In Italy, around 40 major workshops were active in the 1500s.'), [], 'İtalya/Italy');
  assert.deepEqual(geoR("Türkiye'de kurulu güneş gücü 20 398 MW'a ulaştı [1]", "Turkey's installed solar capacity reached 20,398 MW."), [], 'Türkiye/Turkey');
  assert.deepEqual(geoR("Floransa'da 1401'de 7 sanatçı yarışmaya katıldı [1]", 'In Florence, 7 artists entered the 1401 competition.'), [], 'Floransa/Florence');
  assert.deepEqual(geoR('In Italy around 40 major workshops were active [1]', "İtalya'da 40 büyük atölye faaliyet gösteriyordu.", 'en'), [], 'EN satır, TR kaynak');
  const g = geoR("İtalya'da 40 büyük atölye vardı [1]", 'In Flanders, around 40 major workshops were active.');
  assert.equal(g.length, 1, 'kaynakta 40 Flanders için'); assert.equal(g[0].severity, 'error');
  assert.deepEqual(geoR("İtalya'da sanatçılar perspektifi geliştirdi [1]", 'In Flanders painters refined oil technique.'), [], 'sayısız satır: kelime uyuşmazlığı tek başına bulgu değil');
});
const atD = (p1, p2, sat) => ({ lang: 'tr', title: 'Bisiklet', slides: [{ lay: 'cover', els: [{ id: 'k', type: 'h', text: 'Bisiklet' }] },
  { lay: 'content', els: [{ id: 'h1', type: 'h', text: 'Altyapı' }, { id: 'b1', type: 'ul', text: sat || 'Kentte 1.250 bisiklet istasyonu kuruldu [1, 2]\nHer istasyonda ortalama 12,5 bisiklet bulunur [1]' }] }],
  kaynaklar: [{ sid: 's1', n: 1, parca: [{ pid: 'a', metin: p1 }] }, { sid: 's2', n: 2, parca: [{ pid: 'b', metin: p2 }] }] });
const at = (p1, p2, sat) => { const b = []; K.ykAtifFazla(atD(p1, p2, sat), b); return b; };
test('Z2 çoklu atıfta sayı yalnız bir kaynakta → CITATION_EXTRA (bilgi) hangi atfın fazla olduğunu söyler; ikisinde de varsa, hiçbirinde yoksa, tek atıfta, yalnız yılda bulgu yok', () => {
  const EN = 'The city installed 1,250 bike-share stations in 2024.', TR = 'Bisiklet kullanımı kent merkezinde artmaktadır.';
  let b = at(EN, TR); assert.equal(b.length, 1); assert.equal(b[0].code, 'CITATION_EXTRA'); assert.equal(b[0].severity, 'info'); assert.equal(b[0].slide, 2);
  assert.match(b[0].why, /1\.250 yalnız \[1\] parçalarında; \[2\] bu sayıyı içermiyor/);
  assert.deepEqual(at(EN, 'Toplam 1.250 istasyon hizmet veriyor.'), [], 'iki kaynakta da var');
  assert.deepEqual(at(TR, TR), [], 'hiçbirinde yok: bu kuralın konusu değil (parça kaynağın tamamı değil)');
  assert.deepEqual(at(EN, TR, 'Kentte 1.250 bisiklet istasyonu kuruldu [1]'), [], 'tek atıf');
  assert.deepEqual(at(EN, TR, 'Program 2024 yılında başladı [1, 2]'), [], 'yalnız yıl');
  assert.deepEqual(at(EN, '', 'Kentte 1.250 bisiklet istasyonu kuruldu [1, 2]').length, 0, 'parçası olmayan kaynak sınanmaz');
  /* bilgi düzeyi: yayın kapısını etkilemez; tablolarda yeri var; qaIcerik zinciri çağırır */
  assert.ok(/CITATION_EXTRA: \['info', /.test(INK)); assert.ok(!/CITATION_EXTRA/.test(cut(INK, '  var YK_P1 = ', '\n')) && !/CITATION_EXTRA/.test(cut(INK, '  var QA_KRITIK = ', '\n')));
  assert.ok(/CITATION_EXTRA: \['Sayıyı içermeyen atfı kaldır/.test(INK) && /ykOgretim\(d, out\.bulgu\); ykAtifFazla\(d, out\.bulgu\); \}/.test(INK));
  assert.ok(!/CITATION_EXTRA/.test(cut(INK, '  var KB_KOD = ', '\n')), 'kbBulgu kod listesi değişmez (#71-R1 D1)');
});

/* #78 Q-10 (#75 E4): doğru sayı yanlış kaynağa bağlı → P1. Yeni konu (kütüphane) + #75 E4'ün kendisi (govde-11 asetat 6 ve iki kaynak parçası, birebir). */
const KUT_EN = 'Kütüphane 2024 yılında 18.400 kitap ödünç verdi.', KUT_ILGISIZ = 'Belediye otobüs hatlarında yeni tarifeye geçildi.', KUT_ILGILI = 'Kütüphane ödünç hizmetleri öğrenciler arasında yaygınlaşıyor.';
const KUT_SAT = "Kütüphane 2024'te 18.400 kitap ödünç verdi";
const atq = (Km, p1, p2, sat) => { const b = []; Km.ykAtifFazla(atD(p1, p2, sat), b); return b; };
const E4_P1 = ['bir ay içinde 1.000 ziyaret aldıysa ve 50 sipariş oluşturulduysa dönüşüm oranın %5’tir. Hesaplama yaparken kullanıcı sayısı yerine ziyaret veya oturum sayısını kullanman daha doğru sonuç verir. Aynı müşteri satın alma işlemini tamamlamadan önce mağazanı birden fazla kez ziyaret edebilir. ##',
  'reklamlarından veya bilgilendirici blog içeriklerinden gelen ziyaretçiler ise henüz satın alma aşamasında olmayabilir. **Kullanılan cihaz:** Masaüstü ve mobil dönüşüm oranlarını ayrı ayrı incelemelisin. Shopify’ın aktardığı 2026 karşılaştırmasında masaüstü dönüşüm oranı %3,4, mobil dönüşüm'];
const E4_P2 = ['adımına dahil edilir. | | **Kapalı** | Yalnızca ziyaretçilerin tüm adımları sıralı bir şekilde tamamladığı oturumları içerir. Örneğin, bir oturumun **Tamamlanan ödeme** adımında sayılabilmesi için kullanıcının sırasıyla önce ürünleri sepete eklemesi, ardından ödeme sayfasına geçmesi ve son',
  "### Masaüstü 1. Shopify yöneticinizden **Analizler** &gt; [**Raporlar**](https://admin.shopify.com/analytics/reports) bölümüne gidin. 2. **Kategori** filtresine tıklayın. 3. Raporları yalnızca Davranış raporlarını gösterecek şekilde filtrelemek için **Davranış**'a tıklayın."];
const e4D = (sat) => ({ lang: 'tr', title: 'Dönüşüm hunisi', slides: [{ lay: 'cover', els: [{ id: 'k', type: 'h', text: 'Dönüşüm hunisi' }] },
  { lay: 'content', els: [{ id: 'h', type: 'h', text: 'Sınırlamalar' }, { id: 'b', type: 'ul', text: sat }] }],
  kaynaklar: [{ sid: 'w18', n: 1, parca: E4_P1.map((metin, i) => ({ pid: 'a' + i, metin })) }, { sid: 'w1g', n: 2, parca: E4_P2.map((metin, i) => ({ pid: 'b' + i, metin })) }] });
test('Z4 #78 Q-10: sayı atıf yapılan ilgisiz kaynakta yok, başka kaynakta var → CITATION_MISMATCH (P1); ilgili bağlam atfı bilgi; tanım eşleşmesi (N1) ve sayısız satır sessiz', () => {
  const e4 = []; K.ykAtifFazla(e4D('Mobil dönüşüm oranı %2 iken masaüstü %3,4; cihaz dağılımı sonuçları çarpıtır (Shopify 2026 karşılaştırması) [1, 2]'), e4);
  assert.equal(e4.length, 1, JSON.stringify(e4)); assert.equal(e4[0].code, 'CITATION_MISMATCH'); assert.equal(e4[0].severity, 'warning'); assert.match(e4[0].why, /3,4 \[1\] parçasında; atıf yapılan \[2\]/);
  const n1 = []; K.ykAtifFazla(e4D('Kapalı hunide, bir oturumun tüm adımları sırasıyla tamamlaması gerekir; aksi takdirde sonraki adımlar sayılmaz [2]'), n1); assert.deepEqual(n1, [], 'N1: tanım asetatı, sayı yok');
  assert.deepEqual(atq(K, KUT_EN, KUT_ILGISIZ, KUT_SAT + ' [1, 2]').map((z) => z.code + ':' + z.severity), ['CITATION_MISMATCH:warning']);
  assert.deepEqual(atq(K, KUT_EN, KUT_ILGILI, KUT_SAT + ' [1, 2]').map((z) => z.code + ':' + z.severity), ['CITATION_EXTRA:info'], 'konuyla ilgili ek atıf yanlış atıf değil');
  assert.deepEqual(atq(K, KUT_EN, KUT_ILGISIZ, KUT_SAT + ' [2]').map((z) => z.code), ['CITATION_MISMATCH'], 'tek atıf: sayı atıf yapılmayan ilgili kaynakta');
  assert.deepEqual(atq(K, KUT_ILGILI, KUT_ILGISIZ, KUT_SAT + ' [2]'), [], 'sayı hiçbir parçada yok: parça kaynağın tamamı değil, yanlış atıf denmez');
  assert.deepEqual(atq(K, KUT_EN, KUT_ILGILI, KUT_SAT + ' [2]'), [], 'tek atıf, atıf yapılan kaynak konuyla ilgili: parça eksik olabilir');
  assert.deepEqual(atq(K, 'Otobüs filosu 18.400 km yol yaptı.', KUT_ILGILI, KUT_SAT + ' [2]'), [], 'sayı yalnız ilgisiz bir kaynakta tesadüfen geçiyor');
  assert.deepEqual(atq(K, 'Otobüs filosu 18.400 km yol yaptı.', 'Belediye park alanlarına yeni banklar koydu.', KUT_SAT + ' [2]'), [], 'atıf ilgisiz ama sayı yalnız başka ilgisiz kaynakta: yanlış atıf kanıtı yok');
  assert.deepEqual(atq(K, KUT_EN, KUT_ILGISIZ, KUT_SAT + ' [1]'), [], 'doğru atıf');
  /* P1 (needs_review), P0 değil: parça kaynağın tamamı olmayabilir */
  assert.ok(/CITATION_MISMATCH: 1/.test(cut(INK, '  var YK_P1 = ', '};')) && !/CITATION_MISMATCH/.test(cut(INK, '  var QA_KRITIK = ', '\n')));
  const y = K.yayinKarar(e4D('Mobil dönüşüm oranı %2 iken masaüstü %3,4; cihaz dağılımı sonuçları çarpıtır (Shopify 2026 karşılaştırması) [1, 2]'), { issues: [] });
  assert.ok(y.kod.p1.includes('CITATION_MISMATCH') && !y.kod.p0.includes('CITATION_MISMATCH'), JSON.stringify(y)); assert.notEqual(y.durum, 'ready');
});

test('Z3 istem bütçesi (#73): CHARTS grafik/tablo cümlesi ve DATES HAVE ROLES satırı yalnız talimat bunu gerektirince eklenir (sabit istem kaynak bütçesini yemez)', () => {
  const SRV = fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8');
  assert.ok(/\$\{\/grafik\|tablo\|çizelge\|chart\|table\|graph\/i\.test\(niyet\.talimat \|\| ""\) \? " When USER INSTRUCTIONS ask for a chart or a table/.test(SRV), 'grafik cümlesi koşullu');
  assert.ok(/\$\{\/\(\?:19\|20\)\\d\{2\}\|\\d\+\\s\*\(\?:yıl\|year\)\/i\.test\(niyet\.talimat\) \? `\n- DATES HAVE ROLES \(#77 Q-12\)/.test(SRV), 'tarih satırı koşullu');
});

/* ================================ AA · #77 I-27: PPTX yerli tablo punto + sütun oranı (saf tbPptx; gerçek PPTX gridCol sunum-veri-gorsel C) ================================ */
const tbKur = (src) => Function('arr', 'return ' + cut(src, '  var tbPptx = function', '\n  };\n').replace('  var tbPptx = ', '') + '\n  }')((a) => (Array.isArray(a) ? a : []));
/* yeni konu: kütüphane ödünç tablosu (B03 huni metni değil) */
const KUT = [['Gün', 'Ödünç', 'İade oranı'], [['Pazartesi', '1.240', '%91'], ['Salı', '980', '%88'], ['Çarşamba', '1.105', '%90'], ['Perşembe', '1.310', '%93']]];
test('AA1 PPTX tablo: geniş kutuda editörle aynı punto (16 px → 12 pt), sütun içerikle orantılı (toplam = kutu), dar kutuda en çok PT−2, 9 altına inmez; exportPptx yardımcıyı kullanır', () => {
  const f = tbKur(INK);
  let r = f(KUT[0], KUT[1], 3, 820 / 96, 320 / 96, 16);
  assert.equal(r.fontSize, 12, 'B03 benzeri kutu: 12 pt (eskisi 10)');
  assert.ok(Math.abs(r.colW.reduce((a, b) => a + b, 0) - 820 / 96) < 0.01, 'sütunlar kutuyu doldurur');
  assert.ok(r.colW[2] > r.colW[0] && r.colW[0] > r.colW[1], 'uzun içerikli sütun geniş ("İade oranı" > "Pazartesi" > "1.240"): ' + r.colW);
  const uzun = Array.from({ length: 6 }, (_, i) => ['K' + i, 'Okuma salonunun hafta sonu açık kalma süresi uzatıldığında ödünç sayısı artar']);
  r = f(['Kod', 'Gözlem'], uzun, 2, 4, 1.4, 18); assert.ok(r.fontSize >= 9 && r.fontSize < 11.5, 'sığmıyor: #88-T PT−2 yetmezse okunur 9 pt tabanına kadar iner (PowerPoint taşanı asetat dışında kırpıyordu): ' + r.fontSize);
  { const r2 = f(['Kod', 'Gözlem'], uzun.slice(0, 2), 2, 4, 1.7, 18); assert.ok(r2.fontSize >= 11.5 && r2.fontSize < 13.5, 'PT−2 aralığı yetince taban açılmaz (davranış korunur): ' + r2.fontSize); } assert.ok(r.colW[1] > 3 * r.colW[0]);
  r = f(['A', 'B'], [['x', 'y']], 2, 3, 0.2, 10); assert.equal(r.fontSize, 9, '9 pt tabanı');
  r = f([], [['a', 'b', 'c', 'd']], 4, 4, 2, 18); assert.deepEqual(r.colW, [1, 1, 1, 1], 'eşit içerik → eşit sütun');
  assert.ok(/var tbB = tbPptx\(hd, rows, nc, box\.w, box\.h, e\.size \|\| 18\);[^\n]*\n\s*sl\.addTable\(data, \{ x: box\.x, y: box\.y, w: box\.w, colW: tbB\.colW, fontFace: ff, fontSize: tbB\.fontSize,/.test(INK), 'exportPptx bağlı');
  /* mutasyonlar (yerinde): eşit sütun, sabit PT−2, taban yok */
  for (const [ad, ara, yeni, yakalar] of [
    ['eşit sütun', 'return Math.max(0.5 / nc, u / top);', 'return 1 / nc;', (g) => { const q = g(KUT[0], KUT[1], 3, 820 / 96, 320 / 96, 16); return q.colW[0] === q.colW[1]; }],
    ['sabit PT−2', 'alt = Math.max(9, pt0 - 2), pt = pt0;', 'alt = Math.max(9, pt0 - 2), pt = alt;', (g) => g(KUT[0], KUT[1], 3, 820 / 96, 320 / 96, 16).fontSize === 10],
    ['taban yok', 'alt = Math.max(9, pt0 - 2), pt = pt0;\n    if (boy(alt) > h) alt = 9;', 'alt = pt0 - 2, pt = pt0;\n    if (boy(alt) > h) alt = 0;', (g) => g(['A', 'B'], [['x', 'y']], 2, 3, 0.2, 10).fontSize < 9],
  ]) { assert.equal(INK.split(ara).length, 2, ad + ' arama tek'); const g = tbKur(INK.replace(ara, yeni)); assert.ok(yakalar(g), 'mutant (' + ad + ') yakalanır'); }
});

/* ================================ AB · #77 Q-17: gündem maddesi ortadan "…" ile kesilmez ================================ */
const gmKur = (src) => { const i = src.indexOf('    var gundemMadde = function'); assert.ok(i >= 0); const j = src.indexOf('\n', i); return Function('return ' + src.slice(i, j).replace('    var gundemMadde = ', '').replace(/;\s*$/, ''))(); };
test('AB1 gündem: uzun "Baş: ayrıntı" / "Baş – ayrıntı" başlığında baş kısım tam yazılır (…" yok); kısa başlık değişmez; başsız uzun başlık sözcük sınırında kesilir; üretim yolu yardımcıyı kullanır', () => {
  const f = gmKur(INK);
  /* yeni konular: belediye kompost programı, laboratuvar güvenliği */
  assert.equal(f('Belediyeye Önerilen Yol Haritası: Mahalle Kompost Noktaları, Toplama Takvimi ve Eğitim'), 'Belediyeye Önerilen Yol Haritası');
  assert.equal(f('Laboratuvar güvenliğinde ilk adım – kişisel koruyucu donanımın doğru seçimi ve bakımı'), 'Laboratuvar güvenliğinde ilk adım');
  assert.equal(f('Kompost: Neden Şimdi?'), 'Kompost: Neden Şimdi?', 'kısa başlık aynen');
  /* #88-T: başsız uzun başlıkta doğal öbek (" ve "/" and ", sayım ortası değil) kesiksiz; öbek yoksa sözcük sınırı + … */
  assert.equal(f('Mahalle ölçeğinde kompost toplama noktalarının yerleşimi ve haftalık toplama düzeninin planlanması'), 'Mahalle ölçeğinde kompost toplama noktalarının yerleşimi');
  assert.equal(f('Introduction to Medical Screening and Asymptomatic Health Assessment'), 'Introduction to Medical Screening', 'canlı Medical');
  assert.equal(f('Comparative Analysis of Screening Efficacy and Mortality Benefits'), 'Comparative Analysis of Screening Efficacy');
  const r = f('Mahallelerdeki kompost toplama noktalarının haftalık planlanmasındaki yerleşim düzenlemeleri');
  assert.ok(r.endsWith('…') && r.length <= 61 && !/\s…$/.test(r), 'öbeksiz: sözcük sınırı + …: ' + r);
  assert.equal(f('Q3 2025: Kompost miktarı, katılım ve maliyet üç mahallede karşılaştırmalı olarak'), 'Q3 2025: Kompost miktarı, katılım ve maliyet üç mahallede…', 'baş <8 harf (yalnız dönem): baş sayılmaz');
  assert.ok(/\.slice\(0, 8\)\.map\(gundemMadde\);/.test(INK), 'gündem üretimi yardımcıyı kullanır');
  const m = gmKur(INK.replace("if (m) return m[1].trim();", ""));
  assert.notEqual(m('Belediyeye Önerilen Yol Haritası: Mahalle Kompost Noktaları, Toplama Takvimi ve Eğitim'), 'Belediyeye Önerilen Yol Haritası', 'mutant (baş ayıklanmaz) yakalanır');
});

/* ================================ AC · #77 Q-17: koyu (lacivert) asetatta yazı kontrastı ≥ 4.5 ================================ */
const kaKur = (src) => { const sat = (bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, bas); return src.slice(i, src.indexOf('\n', i)); };
  return Function(['  var rgb3 = function', '  var mix = function', '  var lum = function', '  var kontrast = function', '  var koyuAc = function'].map(sat).join('\n') + '\nreturn { koyuAc, kontrast, mix };')(); };
test('AC1 koyu zemin: koyu vurgulu şablonda "Sorular?" ve soluk yazı lacivert zemine karşı ≥ 4.5 : 1; zaten yeten renk aynen kalır; renkSec üç yolda da koyuAc kullanır', () => {
  const K = kaKur(INK);
  const gaia = { acc: '#0288D1', bg: { navy: '#3C6073' } }, yalin = { acc: '#00008B', bg: { navy: '#000013' } }, beyaz = { acc: '#2A76DD', bg: { navy: '#232E3C' } };
  for (const T of [gaia, yalin]) {
    const once = K.mix(T.acc, '#FFFFFF', .35); assert.ok(K.kontrast(once, T.bg.navy) < 4.5, 'karşı örnek: eski renk yetersiz');
    const c = K.koyuAc(once, T); assert.ok(K.kontrast(c, T.bg.navy) >= 4.5, T.acc + ' → ' + c);
    assert.ok(K.kontrast(K.koyuAc('#B9C3DA', T), T.bg.navy) >= 4.5, 'soluk yazı');
  }
  const iyi = K.mix(beyaz.acc, '#FFFFFF', .35); assert.equal(K.koyuAc(iyi, beyaz), iyi, 'yeten renk değişmez');
  assert.equal(K.koyuAc('#789FFF', null), '#789FFF', 'şablonsuz varsayılan lacivert (#0D1838) yetiyor');
  assert.ok(K.kontrast(K.koyuAc('#0D1838', null), '#0D1838') >= 4.5, 'zeminle aynı renk bile beyaza çıkar');
  assert.ok(/if \(k === SOFT\) return koyuAc\('#B9C3DA', T\); if \(k === BLUE && \(e\.type === 't' \|\| e\.type === 'h'\)\) return koyuAc\(mix\(/.test(INK), 'soluk + vurgu yolu');
  assert.ok(/\? koyuAc\(r, T\) : r; \};/.test(INK), 'genel yazı yolu');
  const m = kaKur(INK.replace("kontrast(mix(c, '#FFFFFF', t), B) < 4.5", "kontrast(mix(c, '#FFFFFF', t), B) < 1"));
  assert.ok(K.kontrast(m.koyuAc(K.mix(gaia.acc, '#FFFFFF', .35), gaia), gaia.bg.navy) < 4.5, 'mutant (eşik yok) yakalanır');
});

/* ================================ AD · #77 Q-17: kaynakça adresi okunur (yüzde kodu çözülür), PPTX bağlantısı ham adreste ================================ */
const adKur = (src) => { const sat = (bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, bas); return src.slice(i, src.indexOf('\n', i)); };
  return Function('var KY_GUVENSIZ = /^$/;\n' + sat('  var adresOku = function') + '\n' + cut(src, '  var kkBag = function', '  /* kaynakça satırları →') + cut(src, '  var kkRunlar = function', '  /* ---------- #52 son') + '\nreturn { adresOku, kkRunlar };')(); };
test('AD1 kaynakça adresi: ASCII dışı yüzde kodları çözülür (%20/ayraç kalır), yön değiştirici/boşluk kodlu kalır; sunucu kopyası birebir; çözülmüş satır PPTX\'te ham kayıt adresine bağlanır', () => {
  const K = adKur(INK), SRV = fs.readFileSync(path.join(ROOT, 'supabase/functions/sunum-research/index.ts'), 'utf8');
  /* yeni konu: Konya kuraklık eylem planı (hayalî adresler) */
  const ham = 'https://www.ornek-bakanlik.gov.tr/Belgeler/Kurakl%C4%B1k%20Eylem%20Plan%C4%B1/Konya%20%C4%B0l%C3%A7eleri.pdf';
  const goz = K.adresOku(ham);
  assert.equal(goz, 'https://www.ornek-bakanlik.gov.tr/Belgeler/Kuraklık%20Eylem%20Planı/Konya%20İlçeleri.pdf');
  assert.equal(K.adresOku('https://ex.org/a%E2%80%AEgnp.exe'), 'https://ex.org/a%E2%80%AEgnp.exe', 'RLO kodlu kalır');
  assert.equal(K.adresOku('https://ex.org/a%C3'), 'https://ex.org/a%C3', 'yarım dizi kodlu kalır');
  assert.equal(K.adresOku('https://ex.org/a%2Fb?q=%3D'), 'https://ex.org/a%2Fb?q=%3D', 'ayraçlar kodlu kalır');
  const sv = SRV.match(/const adresOku = [^\n]*replace\((\/[^\n]*?\/gi)[^\n]*?return (c <= 32[^;]*);/), cl = INK.match(/var adresOku = [^\n]*replace\((\/[^\n]*?\/gi)[^\n]*?return (c <= 32[^;]*);/);
  assert.ok(sv && cl && sv[1] === cl[1] && sv[2] === cl[2], 'sunucu/istemci deseni ve gizli karakter sınırı birebir');
  assert.equal(K.adresOku('https://ex.org/%E2%80%8Bx'), 'https://ex.org/%E2%80%8Bx', 'sıfır genişlikli boşluk kodlu kalır');
  assert.equal(K.adresOku('https://ex.org/%E2%81%A6x'), 'https://ex.org/%E2%81%A6x', 'LRI kodlu kalır');
  assert.ok(/Erişim tarihi: \$\{accessed\}\. \$\{adresOku\(s\.url\)\}(?:\$\{dx\})?`/.test(SRV) && /from \$\{adresOku\(s\.url\)\}(?:\$\{dx\})?`/.test(SRV), 'apa çözülmüş adresi yazar');      /* #80 L-27: ardından yalnız adresten çıkan DOI (dx) gelebilir */
  const reg = { k1: { url: ham } }, r = K.kkRunlar(['[1] ornek-bakanlik.gov.tr. (2026). Kuraklık Eylem Planı. ' + goz, '[2] başka'], reg, '222222');
  assert.equal(r[0].options.hyperlink && r[0].options.hyperlink.url, ham, 'bağlantı hedefi ham kayıt adresi');
  assert.ok(!r[1].options.hyperlink);
  assert.equal(K.kkRunlar(['[1] x. ' + ham], reg, '222222')[0].options.hyperlink.url, ham, 'eski (kodlu) satır da bağlanır');
  const m = adKur(INK.replace("[u, adresOku(u)].forEach", "[u].forEach"));
  assert.ok(!m.kkRunlar(['[1] x. ' + goz], reg, '222222')[0].options.hyperlink, 'mutant (çözülmüş biçim tanınmaz) yakalanır');
});

/* #77 Q-24: var olan sentetik etiket "yok" diye raporlanmaz ("Simüle veri", "Illustrative data", ≥2 serinin lejantı); etiketsiz kapak yine bulgu */
const etSen = (Km, f) => { const L = require('./fixtures/canli-71r2-C.json'), d = JSON.parse(JSON.stringify(L.deste)); d.butunluk = Km.bvKur(L.not); if (f) f(d);
  return Km.denetle(d).filter((z) => z.code === 'SYNTHETIC_LABEL_MISSING'); };
const etCok = (d) => { const c = d.slides[4].els.find((e) => e.type === 'chart').chart; c.series = [{ ad: 'Gelir (örnek veri)', birim: '', data: c.data.slice() }, { ad: 'Hedef (örnek veri)', birim: '', data: c.data.map((v) => v + 10) }]; };
test('AE1 sentetik etiket: TR/EN eş anlamlı etiket ve ≥2 seri lejantı görünür etiket sayılır; tek seri adı, "örnek" tek başına ve yalnız not etiket değil', () => {
  assert.deepEqual(etSen(K).map((z) => z.slide), [1, 5, 6], 'taban: fixture etiketsiz');
  assert.ok(!etSen(K, (d) => { d.slides[0].els[2].text = 'Simüle veri · ders senaryosu'; }).some((z) => z.slide === 1), 'Simüle veri');
  assert.ok(!etSen(K, (d) => { d.slides[0].els[2].text = 'Illustrative data · course scenario'; }).some((z) => z.slide === 1), 'Illustrative data');
  assert.ok(!etSen(K, etCok).some((z) => z.slide === 5), 'iki seri lejantı');
  /* karşı örnekler */
  assert.ok(etSen(K, (d) => { d.slides[0].els[2].text = 'Örnek: kampüs kafesi'; }).some((z) => z.slide === 1), '"örnek" tek başına etiket değil');
  assert.ok(etSen(K, (d) => { d.slides[4].els.find((e) => e.type === 'chart').chart.series = [{ ad: 'Gelir (sentetik)', data: [1, 2, 3, 4] }]; }).some((z) => z.slide === 5), 'tek seride lejant çizilmez');
  const n = etSen(K, (d) => { d.slides.forEach((s) => { s.notes = String(s.notes || '').replace(/sentetik|kurgusal/gi, 'x'); }); d.slides[2].notes = 'Bu rakamlar örnek veri.'; }).find((z) => z.slide === 1);
  assert.ok(n && /yalnız konuşmacı notunda/.test(n.why), 'notta "örnek veri" yalnız not sayılır');
  assert.match(INK, /if \(!gvEtiketVar\(s\)\) add\('SYNTHETIC_LABEL_MISSING'/);
});

/* #77 Q-24: zaman çizelgesi / tarihli etiket kısaltmanın bileşeni sayılmaz; gerçek eksik bileşen (SWOT 3/4, SMART 4/5) korunur */
const ogMk = (lay, h, ls) => ({ title: 'x', lang: 'tr', butunluk: {}, slides: [{ lay: 'cover', els: [] }, { lay, els: [{ id: 'h', type: 'h', text: h }].concat(ls.map((t, j) => ({ id: 't' + j, type: 't', text: t }))) }] });
const ogKos = (Km, d) => { const b = []; Km.ykOgretim(d, b); return b.filter((z) => z.code === 'CONCEPT_INCOMPLETE'); };
const ogTarih = ogMk('list', 'COVID Sonrası Uzaktan Eğitim', ['Mart 2020: Okullar kapandı', 'Eylül 2020: Hibrit model', 'Şubat 2021: Kademeli dönüş']);
const ogZaman = ogMk('time', 'NATO Genişleme Süreci', ['Yunanistan: ilk genişleme', 'Almanya: soğuk savaş', 'Polonya: doğu açılımı']);
test('AF1 CONCEPT_INCOMPLETE: zaman çizelgesi ve tarihli etiket kronolojidir (bulgu yok); SWOT 3/4 ve SMART 4/5 listesi yine bulgu', () => {
  assert.equal(ogKos(K, ogTarih).length, 0, 'tarihli etiket');
  assert.equal(ogKos(K, ogZaman).length, 0, 'zaman çizelgesi düzeni');
  assert.equal(ogKos(K, ogMk('list', 'SWOT Analizi', ['Güçlü yönler: x', 'Zayıf yönler: y', 'Fırsatlar: z'])).length, 1, 'SWOT eksik bileşen');
  const sm = ogKos(K, ogMk('list', 'Öğrenme Hedefleri: SMART Yaklaşımı', ['Spesifik: açık hedef', 'Ölçülebilir: ölçüt', 'Ulaşılabilir: gerçekçi', 'Zamanlı: son tarih']));
  assert.equal(sm.length, 1); assert.match(sm[0].why, /SMART 5 bileşenli; asetatta 4/);
  assert.equal(ogKos(K, ogMk('list', 'PEST Analizi', ['Politik: a', 'Ekonomik: b', 'Sosyal: c', 'Teknolojik: d'])).length, 0, 'tam küme bulgu değil');
});

const MUT = [
  ['M1 stripMd eski düzenli ifade', ".replace(/\\$\\$[^$]*\\$\\$/g, ' ').replace(/\\$(\\d+(?:[.,]\\d+)?)\\$(?!\\d)/g, '$1').replace(/\\$(?![\\d\\s])([^$\\n]{1,3}|[^$\\n]*?[\\\\^_{}=][^$\\n]*?)\\$(?!\\d)/g, ' ')", ".replace(/\\$\\$?[^$]*\\$\\$?/g, ' ')", (Km) => Km.stripMd(FX.ham_madde[0]).includes('Q1 $240k')],
  ['M2 vtKural binlik kanıtı yok', "|(?:^|[^\\d.,])\\d{1,3}(?:,\\d{3}){2,}(?![\\d.,])|(?:^|[^\\d.,])\\d{1,3},000(?![\\d.,])/.test(t);", "/.test(t);", (Km) => Km.vtKural('Q1 240,000; Q2 275,000') === 'en' && JSON.stringify(seriler(Km.bvKur('Q1 units 240,000, cost 1,185; Q2 275,000 / 1,210')).units) === '[240000,275000]'],
  ['M11 belirsiz değer "değişti" sayılır', "          if (D[o.q - 1] == null || tut(o, D[o.q - 1])) return;", "          if (tut(o, D[o.q - 1])) return;", (Km) => { const d = { lang: 'en', title: 'U', slides: [{ lay: 'cover', els: [{ id: 'a', type: 'h', text: 'U' }] }, { lay: 'list', els: [{ id: 'b', type: 'h', text: 'Units by quarter' }, { id: 'c', type: 'ul', text: 'Units: Q1 1,080 → Q2 1,120 → Q3 1,250 → Q4 1,310' }] }], butunluk: Km.bvKur(YENI.belirsiz) }; return !kodlar(Km.denetle(d)).some((c) => /SERIES_VALUE_CHANGED/.test(c)); }],
  ['M3 kbZincir çağrılmaz', "        else if (S2) kbZincir(n, eid, S2, z.lb + ' ' + z.t, lsGor);\n", '', (Km) => kodlar(Km.denetle(deste(FX, Km))).includes('SERIES_VALUE_CHANGED@4')],
  ['M4 dönem satırı bekçisi yok', "      if (/(?:[ÇQ][1-4]|H[12]|(?:19|20)\\d{2})\\s*[:\\-–]?\\s*$/u.test(on)) return;", '', (Km) => !arr(Km.bvKur(FX.not).seri).some((S) => S.ad === 'q')],
  ['M5 konumsal öbek ayrıştırıcısı yok', '    if (!out.seri.length) {\n      var VN =', '    if (false) {\n      var VN =', (Km) => arr(Km.bvKur(FX.not).seri).length === 3],
  ['M6 huni öbeği yok', "    else if (/huni|funnel/.test(k)) {", "    else if (false) {", (Km) => JSON.stringify(Km.bvKur(FX.not).huni) === '[100000,62000,8500,5100,3600]'],
  ['M7 sınır yönü yok', "var be = Sa2.d[q2[0] - 1] / Sb2.d[q2[0] - 1], yn = kbSinir(z.t, sx[0]);", "var be = Sa2.d[q2[0] - 1] / Sb2.d[q2[0] - 1], yn = null;", (Km) => !kodlar(Km.denetle(deste(FX, Km))).some((c) => /^CALCULATION_MISMATCH@8/.test(c))],
  ['M8 ölçek kısaltması yok sayılır', "var k = bvKatsayi(s, { son: son })", "var k = 1", (Km) => kodlar(Km.denetle(deste(FX, Km))).includes('SERIES_VALUE_CHANGED@4') && !kodlar(Km.denetle(madde(deste(FX, Km), 4, 'Revenue growth: Q1 $240k → Q2 $275k → Q3 $310k → Q4 $360k.'))).some((c) => /SERIES_VALUE_CHANGED/.test(c))],
  ['M9 atıf yasağı ayrımı yok', "if (T[0] === 'sayi' && (YS_ATIF.test(p) || YS_UYDUR.test(p))) return; ", '', (Km) => Km.ykSozKur('Label the data as synthetic; do not cite external sources for these numbers.') === null],
  ['M12 açık bölüm listesi okunmaz', "    var bl = bvBolumler(t); if (bl.length >= 2) b.bolum = bl;\n", '', (Km) => /bakım takvimi/.test((() => { const d = bolumDeste(NOT_TR); d.butunluk = Km.bvKur(NOT_TR); const b = []; Km.bvBulgu(d, b); const z = b.find((x) => x.code === 'SECTION_DROPPED'); return z ? z.why : ''; })())],
  ['M13 gövde metni bölüm sayılır', "if (e.type === 'h' || (e.type === 't' && tx.split(/\\s+/).length <= 5)) out.push(bvKat(tx));", "out.push(bvKat(tx));", (Km) => /bakım takvimi/.test((() => { const d = bolumDeste(NOT_TR); d.butunluk = Km.bvKur(NOT_TR); const b = []; Km.bvBulgu(d, b); const z = b.find((x) => x.code === 'SECTION_DROPPED'); return z ? z.why : ''; })())],
  ['M14 eş ad tablosu yok', "var es = BV_ES.filter(function (g) { return g.indexOf(k) >= 0; })[0] || [k];", "var es = [k];", (Km) => { const d = { lang: 'en', butunluk: Km.bvKur('Sections: market sizing, pricing model, conclusion.'), slides: [sl('cover', [{ type: 'h', text: 'M' }]), sl('list', [{ type: 'h', text: 'Market Sizing' }]), sl('list', [{ type: 'h', text: 'Pricing Model' }]), sl('list', [{ type: 'h', text: 'Key Takeaways' }])] }; const b = []; Km.bvBulgu(d, b); return !b.some((x) => x.code === 'SECTION_DROPPED'); }],
  ['M15 yer tutucu kalıbı yok', "  var YA_YER = /", "  var YA_YER = /(?!)", (Km) => { const b = []; Km.ykAtif(atifDeste(true), b); return b.filter((z) => z.code === 'CITATION_PLACEHOLDER').length === 2; }],
  ['M16 tablo hücresi atıf için okunmaz', "    if (e.type === 'table' && e.table) return [arr(e.table.headers)]", "    if (false) return [arr(e.table.headers)]", (Km) => { const b = []; Km.ykAtif(atifDeste(true), b); return b.some((z) => z.code === 'CITATION_REF_MISSING' && z.slide === 3); }],
  ['M17 uydurma yasağı sayı yasağı sayılır', "if (T[0] === 'sayi' && (YS_ATIF.test(p) || YS_UYDUR.test(p))) return; ", "if (T[0] === 'sayi' && YS_ATIF.test(p)) return; ", (Km) => !((Km.ykSozKur('İstatistik uydurma; kaynağı olmayan yüzde ya da sayı yazma.') || { tur: [] }).tur.includes('sayi'))],
  ['M18 stripMd etiket silmez', "|\\s*[–—-]?\\s*(?:kaynak(?:lar)?|sources?|ref\\.?)\\s*:?\\s*(?=\\[\\d+(?:\\s*,\\s*\\d+)*\\])", '', (Km) => Km.stripMd('NPS 5 puan artabilir – kaynak [2, 3]') === 'NPS 5 puan artabilir [2, 3]'],
  ['M20 süre sayısı değer sayılır', "return !y.yil && !YV_SURE.test(x.slice(y.son));", "return !y.yil;", (Km) => { const d = varsDeste(); const b = []; Km.ykVarsay(d, b); return !b.some((z) => z.slide === 4); }],
  ['M21 tablo altlığı denetlenmez', "      if (!hit && tb && dip) {", "      if (false) {", (Km) => { const b = []; Km.ykVarsay(varsDeste(), b); return b.some((z) => z.slide === 3); }],
  ['M22 atıf parçası yerine yan cümle (tire sonrası)', "var P = bvM(l).split(/\\[\\s*\\d+(?:\\s*[,–-]\\s*\\d+)*\\s*\\]/).slice(0, -1)", "var P = bvAtifParca(l)", (Km) => { const b = []; Km.ykVarsay(varsDeste(), b); return b.some((z) => z.slide === 2); }],
  ['M23 künyeli fotoğraf veri görseli sayılır', "(e.type === 'img' && !e.creditId && !e.credit)", "e.type === 'img'", (Km) => gy(gDeste(), Km).some((z) => z.slide === 2)],
  ['M24 not denetlenmez', "if (!hit && s.notes) {", "if (false) {", (Km) => gy(gDeste(), Km).some((z) => z.slide === 6)],
  ['M25 "bottom line" istisnası yok', "(?<!(?:bottom|base|front|product|tag|top|dead|story|plot) )", "", (Km) => !gy(gDeste(), Km).some((z) => z.slide === 5)],
  ['M26 birim başına getiri kalıbı yok', "|(?:each|every|per)\\s+(?:dollar|euro|pound|lira)", "|(?!)(?:each|every|per)\\s+(?:dollar|euro|pound|lira)", (Km) => roi('Each dollar spent on ads returns more value.', Km).length === 1],
  ['M27 koç özel adı terim sayar', "if (ad[k]) return;", "", (Km) => !kocKur(Km._ink).kcTerim(arı).some((x) => x.indexOf('borno') === 0)],
  ['M28 koç genel sözcük listesi yok', "|| KC_GENEL.test(w)) return;", ") return;", (Km) => !kocKur(Km._ink).kcTerim(arı).some((x) => x.indexOf('mevcu') === 0)],
  ['M29 grafik değeri yuvarlanır', "data: S0.d.slice(), unit:", "data: S0.d.map(function (v) { return Math.round(v / 1000) * 1000; }), unit:", (Km) => { const o = b03Serit(); Km.kgKur(o, Km.bvKur(FX.not)); const t = [serit('C', [], 'cover'), serit('W', ['wait time fell'])]; Km.kgKur(t, Km.bvKur(NOT_EN)); return o[2].data.data[0] === 240000 && t[1].data.data[0] === 38; }],
  ['M30 grafik varken yeniden dönüştürür', " || arr(out).some(function (s) { return s && s.k === 'chart'; })) return null;", ") return null;", (Km) => Km.kgKur([serit('C', [], 'chart'), serit('W', ['wait time fell'])], Km.bvKur(NOT_EN)) === null],
  ['M31 ölçek sınırı yok', " && r <= 10 && r >= 0.1); }).slice(0, 4);", "); }).slice(0, 4);", (Km) => { const o = b03Serit(); return JSON.stringify(Km.kgKur(o, Km.bvKur(FX.not)).seri) === '["revenue"]'; }],
  ['M32 belirsiz seri grafiğe girer', ".filter(function (v) { return typeof v === 'number' && isFinite(v); }).length >= 2; });", ".length >= 2; });", (Km) => Km.kgKur([serit('E', ['Elektrik tüketimi arttı.'])], Km.bvKur(NOT_BEL)) === null],
  ['M33 tablo değeri yuvarlanır', "? v.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 6, useGrouping: true })", "? v.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 0, useGrouping: true })", (Km) => { const B = Km.bvKur(NOT_TRG), o = [serit('K', [], 'cover'), serit('S', ['y']), serit('E', [], 'end')]; Km.kgTablo(o, B, 'tr'); return o[1].data.rows.every((x, i) => B.seri.every((S, j) => S.d[i] == null || Number(x[j + 1].replace(/\./g, '').replace(',', '.')) === S.d[i])); }],
  ['M34 okunamayan değerli seri tabloya girer', " && arr(S.d).some(function (v) { return v == null; }); })) return null;", " && false; })) return null;", (Km) => Km.kgTablo([serit('K', [], 'cover'), serit('S', ['y']), serit('E', [], 'end')], Km.bvKur(NOT_BEL), 'tr') === null],
  ['M36 tablo hücresi iki okunuşla denenmez', "if (!serDeger(S, c.q[0], c.v) && !arr(c.alt).some(", "if (!serDeger(S, c.q[0], c.v) && !arr(null).some(", (Km) => { const B = Km.bvKur(FX.not), o = [serit('C', [], 'cover'), serit('S', ['ok']), serit('E', [], 'end')]; Km.kgTablo(o, B, 'en'); return !Km.denetle(tabloDeste(o, B, 'en')).some((z) => z.code === 'SERIES_VALUE_CHANGED'); }],
  ['M35 seriler tabloda olsa da yeniden ekler', ".length >= Math.min(2, ads.length); })) return null;", ".length >= 99; })) return null;", (Km) => { const tb = serit('E', [], 'table'); tb.data = { headers: ['Yıl', 'Elektrik tüketimi', 'Doğalgaz tüketimi'], rows: [] }; return Km.kgTablo([serit('K', [], 'cover'), tb, serit('S', [], 'end')], Km.bvKur(NOT_TRG), 'tr') === null; }],
  ['M37 parçasız kaynakta da sınar', "    if ((K.length && !K.some(", "    if ((false && !K.some(", (Km) => nsc(notDeste('Costs fell 32%.', []), Km).length === 0],
  ['M38 süre sayısı da yeni olgu sayılır', "          if (YN_SURE.test(sonra) || !(yuzde", "          if (!(yuzde", (Km) => nsc(notDeste('A 25-minute call and 3,000 minutes of follow-up.'), Km).length === 0],
  ['M39 gösterim payı yok', "dec.length !== 3 ? 0.5 * Math.pow(10, -dec.length) : 0.5) * olc + 1e-9", "dec.length !== 3 ? 0 : 0) * olc + 1e-9", (Km) => nsc(notDeste('Readmissions fell about 18% after follow-up calls.'), Km).length === 0],
  ['M40 P0 rozeti yine puan gösterir', "metin: p0 ? 'yayına hazır değil · ' + yk.p0 + ' kritik bulgu' : ad", "metin: false ? '' : ad", (Km) => !/100\/100/.test(Km.kaliteEtiket({ score: 100 }, { score: 100 }, null, { durum: 'not_ready', p0: 2, p1: 0 }).metin)],
  ['M41 kapak dili yok sayılır', "toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR',", "toLocaleDateString('tr-TR',", (Km) => Km.kapakAlt('en') === new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })],
  ['M42 kısmi kapsam yok sayılır', "      var ks = B.sentKapsam === 'kismi', yazi", "      var ks = false, yazi", (Km) => { const k = [kapak()]; Km.gvYerlestir(k, { sentetik: true, sentKapsam: 'kismi', seri: [] }, false); return !/değildir/.test(k[0].els.filter((x) => x.gv)[0].text); }],
  ['M43 tırnaklı etiket adı işaret sayılır', "      if (/['\"‘“]$/.test(on) && /^['\"’”]/.test(son)) continue;\n", '', (Km) => Km.bvSentKapsam("Değerleri 'varsayımsal' diye etiketle; varsayımsal maliyetleri kullan.") === 'kismi'],
  ['M44 virgül yan cümleyi kesmez', "(?:[\\\\s/]+(?:' + BV_SENT.source + ')[\\\\p{L}]*)*[\\\\s/]*", "(?:[\\\\s/,]+(?:' + BV_SENT.source + ')[\\\\p{L}]*)*[\\\\s/,]*", (Km) => Km.bvSentKapsam('Veriler kurgusaldır, maliyetler varsayımsal.') === 'tam'],
  ['M45 fotoğraf önceyse etiket panoya konmaz', "x.x <= 0 && x.y <= 0 && x.w >= W && x.h >= H; });", "false; });", (Km) => { const b = kapak(); K.placeTam(b, { w: 1600, h: 900 }, 'a'); return Km.gvYerlestir([b], { sentetik: true, seri: [] }, false).etiket.length === 1; }],
  ['M46 kolon terimi tırnağı kabul eder', "return m && !/[\"“”«»„]/.test(m[1]) && ", "return m && ", (Km) => Km.VARY.list[6]('B', ['Isınma: eklemleri hazırlayan on dakikalık hafif koşu', 'Kuvvet: büyük kas gruplarına üç set çalışma', '"Salı: 40 dk tempo koşusu, Perşembe: 30 dk aralıklı koşu" [2]']) === null],
  ['M47 gövdedeki ikinci etiket yok sayılır', "!/[;.]\\s*[^\\s;:.,]{3,20}(?:\\s[^\\s;:.,]{1,20})?:\\s/.test(m[2]) ? m : null", "m", (Km) => Km.VARY.list[6]('B', ['Isınma: eklemleri hazırlayan on dakikalık hafif koşu', 'Kuvvet: büyük kas gruplarına üç set çalışma', 'Salı: 40 dk tempo koşusu; Perşembe: 30 dk aralıklı koşu']) === null],
  ['M48 veri yılı rolü yok sayılır', "      if (rl.length && !rl.some(function (r) { return r === 'baslangic'", "      if (false && rl.length && !rl.some(function (r) { return r === 'baslangic'", (Km) => tkod(tDeste(NOT_KUT_SURESIZ, [zc([2024, 2025], PLAN)], Km), Km)[0] === 'DATE_ROLE_CHANGED@1'],
  ['M49 tarihsel çizelge de sınanır', "if (!ys.length || YT_GECMIS.test(", "if (!ys.length || false && YT_GECMIS.test(", (Km) => tkod(tDeste(NOT_KUT, [zc([2019, 2021, 2024], ['Kütüphane açıldı.', 'Katalog dijitalleştirildi.', 'Ödünç sistemi yenilendi.'])], Km), Km).length === 0],
  ['M50 "son 3 yıl" süre sayılır', "!/(?:son|geçen|past|last|previous)\\s*$/i.test(", "!/(?:QQQQ)\\s*$/i.test(", (Km) => Km.bvTarihRol('Son 3 yıllık program verisiyle kıyasla.').sure === null],
  ['M51 yokluk iddiasında konu eşleşmesi yok', "if (ky && ic.some(function (w) { return ks.indexOf(w) >= 0; }))", "if (ky)", (Km) => { const b = []; Km.ykYokluk({ slides: [ls('M', ['2024 için güvenilir ödünç verisi bulunmamaktadır.'])], kaynaklar: [ky(1, '2024 Belediye Bütçe Raporu', '2024')] }, b); return b.length === 0; }],
  ['M52 miktar satırı yok sayılır (nicelik sözcüğü kalıbı VE yapısal "görünen sayı × birim değer = toplam" türetmesi birlikte kaldırılır)', "!L.some(function (l) { return YH_MIKTAR.test(l); }) && !turet()", "true", (Km) => { const b = []; Km.ykHesapTemel({ slides: [ls('M', ['Tarayıcı birim maliyeti 45 000 TL', '12 adet × 45 000 TL = 540 000 TL toplam'])], butunluk: {}, kaynaklar: [] }, b); return b.length === 0; }],
  ['M53 hedef payı yarım basamak (0,5–1,5 M)', "var pay = Math.min(0.5 * o, 0.05 * v) + 1e-9;", "var pay = 0.5 * o + 1e-9;", (Km) => { const b = []; Km.ykHesapTemel({ slides: [ls('KPI', ['Yıllık 2 M ödünç hedefi.'])], butunluk: {}, kaynaklar: [ky(1, 'X', '2024', ['Loans: 1.6 million in 2024.'])] }, b); return b.length === 1; }],
  ['M54 varsayım etiketli hedef de bulgu', "if (why || !/(?:hedef|target|goal)/iu.test(l) || YT_VARSAY.test(l) ||", "if (why || !/(?:hedef|target|goal)/iu.test(l) ||", (Km) => { const b = []; Km.ykHesapTemel({ slides: [ls('KPI', ['Yıllık 2 M ödünç hedefi (varsayım).'])], butunluk: {}, kaynaklar: [] }, b); return b.length === 0; }],
  ['M55 bileşen tamken de bulgu', "if (k >= 3 && k < N && N - k <= 2 && s.lay", "if (k >= 3 && N - k <= 2 && s.lay", (Km) => { const b = []; Km.ykOgretim({ slides: [oz('SWOT Analysis', SWOT3.concat(['Threats: risks outside the team']))], butunluk: {} }, b); return b.length === 0; }],
  ['M56 "Kaynak:" satırı bileşen sayılır', "/^(?:fotoğraf|photo|kaynak|source|", "/^(?:fotoğraf|photo|", (Km) => { const b = []; Km.ykOgretim({ slides: [oz('SWOT Analysis', SWOT3.concat(['Kaynak: [1]']))], butunluk: {} }, b); return b.length === 1; }],
  ['M57 öğretim kapısı yok (anlatı destesinde de)', "if (ik && bol.length && (B.ogretim || dzN)) {", "if (ik && bol.length) {", (Km) => { const b = []; Km.ykOgretim({ slides: [oz('Not alma: Cornell ve Zihin Haritası', ['Cornell yöntemi: sayfayı üç alana böl', 'Zihin haritası: ana fikri ortaya yaz'])], butunluk: Km.bvKur('Hedef kitle: yönetim kurulu. Bölümler: geri bildirim, not alma, sonuç.') }, b); return b.length === 0; }],
  ['M58 gövdede bölüm kökü aranmaz', "if (o && !o.kok.some(function (kk) { return gk.indexOf(kk) >= 0; })) {", "if (o) {", (Km) => { const b = []; Km.ykOgretim({ slides: [oz('Not alma: Cornell ve Zihin Haritası', ['Not alırken sayfayı üç alana böl (Cornell)', 'Zihin haritası: ana fikri ortaya yaz'])], butunluk: Km.bvKur(NOT_OGR) }, b); return b.length === 0; }],
  ['M59 iki düzeyli geçiş cümlesi de bulgu', "if (r && !kend.test(c)) z =", "if (r) z =", (Km) => { const b = []; Km.ykOgretim({ slides: [oz('Geçiş', ['Ortaokuldan liseye geçişte çalışma düzeni değişir.'])], butunluk: Km.bvKur(NOT_OGR) }, b); return b.length === 0; }],
  ['M60 iki düzeyden biri seçilir', "return o.length === 1 ? o[0] : null;", "return o[0] || null;", (Km) => Km.bvKur('Hedef kitle: lise ve üniversite öğrencileri.').duzey === undefined],
  ['M61 notun bölüm listesi son QA\'ya gitmez', "    if (typeof bvKat !== 'function' || !B || !arr(B.bolum).length) return o;", "    return o;", (Km) => Km.fqIstenen(kiyDeste()).includes('kıyı profili')],
  ['M62 SA grubuna düşen ad iki kez gider', "!b.kok.some(function (k) { return saG.some(function (w) { return w.indexOf(k) === 0 || k.indexOf(w) === 0; }); })) o.push(", "true) o.push(", (Km) => Km.fqIstenen(kiyDeste()).filter((x) => /bulgu/.test(x)).length === 1],
  ['M63 SECTION_DROPPED eksik listesini taşımaz', "if (bulgu[bulgu.length - 1].code === 'SECTION_DROPPED') bulgu[bulgu.length - 1].eksik = eks.slice();", "", (Km) => Km.fqDetEksik(kiyDeste()).includes('kiyi profili')],
  ['M64 genel coğrafya adı yer sayılır', "if (BV_YER_DIS.test(w) || BV_YER_GENEL.test(w)) continue;", "if (BV_YER_DIS.test(w)) continue;", (Km) => { const b = []; Km.bvBulgu(geoD('Marmara Bölgesi’nde 40 park alanı yağmur bahçesine dönüştürüldü.'), b); return !b.some((z) => z.code === 'GEO_MISMATCH'); }],      /* #88: GEO_MISMATCH sayının pasajına bakar */
  ['M65 hiçbir kaynakta olmayan sayı da fazla atıf sayılır', "if (!fz.length || !sx.every(function (x) { return dis.some(function (sid) { return varmi(sid, x); }); })) return;", "if (!fz.length) return;", (Km) => { const b = []; Km.ykAtifFazla(atD('Bisiklet yolu uzuyor.', 'Bisiklet kullanımı artmaktadır.'), b); return b.length === 0; }],
  ['M66 sayı yalnız bir kaynakta olsa da sessiz', "          gor = 1;\n          var kod = yanlis.length", "          return;\n          var kod = yanlis.length", (Km) => { const b = []; Km.ykAtifFazla(atD('The city installed 1,250 bike-share stations in 2024.', 'Bisiklet kullanımı artmaktadır.'), b); return b.length === 1; }],
  ['M67 ilgisiz atıf P1 olmaz (#78 Q-10)', "var yanlis = fz.filter(function (sid) { return ilgi(sid) < 0.5; });", "var yanlis = [];", (Km) => atq(Km, KUT_EN, KUT_ILGISIZ, KUT_SAT + ' [1, 2]').some((z) => z.code === 'CITATION_MISMATCH')],
  ['M68 konuyla ilgili bağlam atfı da P1', "var yanlis = fz.filter(function (sid) { return ilgi(sid) < 0.5; });", "var yanlis = fz.slice();", (Km) => atq(Km, KUT_EN, KUT_ILGILI, KUT_SAT + ' [1, 2]').map((z) => z.code).join() === 'CITATION_EXTRA'],
  ['M69 tek atıfta sayı öteki kaynaklarda aranmaz', "Object.keys(SP).filter(function (sid) { return rs.indexOf(sid) < 0 && ilgi(sid) >= 0.5; })", "[]", (Km) => atq(Km, KUT_EN, KUT_ILGISIZ, KUT_SAT + ' [2]').some((z) => z.code === 'CITATION_MISMATCH')],
  ['M70 tek atıfta ilgisiz kaynaktaki tesadüfi sayı yeter', "rs.indexOf(sid) < 0 && ilgi(sid) >= 0.5; })", "rs.indexOf(sid) < 0; })", (Km) => atq(Km, 'Otobüs filosu 18.400 km yol yaptı.', 'Belediye park alanlarına yeni banklar koydu.', KUT_SAT + ' [2]').length === 0],
  ['M-AE1a eş anlamlı etiket tanınmaz', 'return BV_SENT.test(y) || GV_ETIKET.test(y); };', 'return BV_SENT.test(y); };', (Km) => !etSen(Km, (d) => { d.slides[0].els[2].text = 'Simüle veri · ders senaryosu'; }).some((z) => z.slide === 1)],
  ['M-AE1b lejant okunmaz', "e.chart && arr(e.chart.series).length > 1 ?", 'e.chart && false ?', (Km) => !etSen(Km, etCok).some((z) => z.slide === 5)],
  ['M-AF1a zaman çizelgesi kavram sayılır', "N - k <= 2 && s.lay !== 'time' && !et.some(", "N - k <= 2 && !et.some(", (Km) => ogKos(Km, ogZaman).length === 0],
  ['M-AF1b tarihli etiket bileşen sayılır', " && !et.some(function (x) { return /\\d/.test(x); })) {      /* #77 Q-24", ") {      /* #77 Q-24", (Km) => ogKos(Km, ogTarih).length === 0],
  ['M10 belirsiz değer tahmin edilir', "      return { v: null, belirsiz: 1, ham: ham };\n    }\n    if ((m = /^-?\\d+([.,]\\d+)?$/", "      return { v: bin, belirsiz: 1, ham: ham };\n    }\n    if ((m = /^-?\\d+([.,]\\d+)?$/", (Km) => arr(Km.bvKur(YENI.belirsiz).seri).every((S) => S.d.every((v) => v === null))]
];
MUT.forEach(([ad, a, b, gecer]) => test('F ' + ad + ' → test yakalar (mutant öldürülür)', () => {
  assert.equal(INK.split(a).length, /^M1[ 8]/.test(ad) ? 4 : 2, 'mutasyon noktası beklenen sayıda bulunmalı: ' + ad);      /* stripMd üç kopya; ilk kopya sunum yoludur, A4 üçünün eşitliğini sınar */
  assert.equal(gecer(K), true, 'özgün kodda koşul sağlanmalı');
  let Km = null; try { Km = kur(INK.replace(a, b)); } catch (e) { return; }      /* derlenmeyen mutant da öldürülmüş sayılır */
  let sonuc; try { sonuc = gecer(Km); } catch (e) { sonuc = false; }
  assert.equal(sonuc, false, 'mutant hayatta kaldı: ' + ad);
}));

summary();
