/* ==========================================================================
   ACADEX — STUDENT FIRST ARCHITECTURAL RECOVERY · P0-02 SAYI SAHİPLİĞİ (tests/sunum-ar-sayi-sahip.js)

   NEDEN VAR (18.12.2026): gerçek kabul S4 (iki yatırım projesi, NBD): Groq 120B kısa istemle yazdı, hesabı MODEL yaptı; 10 değer ve 2 yorum yanlıştı ve
   hiçbir katman fark etmedi. Bu dosya (1) senaryo okuyucusunu, (2) hesabı (BAĞIMSIZ BigInt sabit-nokta aritmetiğiyle: üretimdeki Math.pow/akHesap yolundan
   ayrı), (3) kayıtlı yanlış S4 destesinin onarımını, (4) üç yeni veri kümesini (farklı dönem, oran, işaret, para birimi, biçim, proje sayısı), (5) karşı
   örnekleri (doğru deste dokunulmaz, çözülemeyen senaryo "doğrulandı" sayılmaz, NBD'siz not etkilenmez) ve (6) istem/istemci bağlantısını sınar.
   YENİ API ÇAĞRISI YOK. Kayıtlı yanıt (tests/fixtures/sunum-ar-s4.json) modelin gerçek çıktısıdır; burada üretilmiş sayılmaz.
   Çalıştırma:  node tests/sunum-ar-sayi-sahip.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const blok = (() => { const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return SRV.slice(a, b); })();
const B96 = new Function(derle(blok) + '; return B96;')();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-ar-s4.json'), 'utf8'));
const klon = (x) => JSON.parse(JSON.stringify(x));

/* BAĞIMSIZ hesap: BigInt sabit nokta (30 basamak), kuvvet yinelemeli çarpımla; üretimdeki kapalı biçimden ve akHesap'tan ayrı */
const SC = 10n ** 30n;
const ondalik = (x) => { const [t, k = ''] = String(x).split('.'); return BigInt(t + (k + '0'.repeat(30)).slice(0, 30)); };
const bagimsiz = (i0, cf, rYuzde) => { const r = ondalik(rYuzde) / 100n, taban = SC + r; let g = SC; const pv = cf.map((c) => { g = (g * taban) / SC; return (ondalik(c) * SC) / g; }); const top = pv.reduce((a, b) => a + b, 0n); const f = (v) => Number(v) / Number(SC);
  return { pv: pv.map(f), toplam: f(top), npv: f(top - ondalik(i0)) }; };
const yuvarla = (v) => Math.round(v);
const gor = (v, en) => { const a = Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : '.'); return (Math.round(v) < 0 ? '-' : '') + a; };

const S4 = { A: { i0: 500000, cf: [150000, 180000, 210000, 240000] }, B: { i0: 650000, cf: [280000, 240000, 200000, 160000] } };

test('A1: senaryo okuyucu — S4 (iki proje, yıl sıralı akış, ana oran + duyarlılık)', () => {
  const P = B96.npvKur(FX.not); assert.ok(P, 'senaryo okunmalı'); assert.equal(P.projeler.length, 2); assert.equal(P.en, false);
  assert.deepEqual(P.projeler.map((p) => [p.ad, p.i0, p.cf]), [['A', 500000, S4.A.cf], ['B', 650000, S4.B.cf]]); assert.equal(P.r, 15); assert.deepEqual(P.hepsi, [10, 15, 20]);
});
test('A2: hesap — her proje × oran, üretim hesabı ile bağımsız BigInt hesabı aynı (±0,5)', () => {
  const P = B96.npvKur(FX.not); const tek = B96.npvUygula(FX.not, [{ title: 'x', bullets: [], notes: '' }], 'tr'); assert.ok(tek);
  // npvHesap dışa verilmez: davranışı uygulayıcı üzerinden sınarız (tablo hücresi doğru değerle dolar)
  const slides = [{ title: 'İskonto Oranı Duyarlılık Analizi', table: { headers: ['İskonto Oranı', 'A Projesi NBD (TL)', 'B Projesi NBD (TL)'], rows: [['%10', '0', '0'], ['%15', '0', '0'], ['%20', '0', '0']] }, bullets: [], notes: '' }];
  B96.npvUygula(FX.not, slides, 'tr');
  [10, 15, 20].forEach((R, i) => ['A', 'B'].forEach((p, j) => { const e = bagimsiz(S4[p].i0, S4[p].cf, R).npv; assert.equal(slides[0].table.rows[i][j + 1], gor(e, false), p + '@' + R); }));
  assert.ok(P);
});
test('B1: kayıtlı gerçek S4 destesi — tüm tablo hücreleri ve PV ifadeleri bağımsız hesaba eşitlenir', () => {
  const s = klon(FX.slides), iz = B96.npvUygula(FX.not, s, 'tr'); assert.equal(iz.durum, 'duzeltildi'); assert.ok(iz.duzeltilen >= 10, 'en az 10 yanlış değer düzeltilmeli: ' + iz.duzeltilen);
  const e15 = { A: bagimsiz(S4.A.i0, S4.A.cf, 15), B: bagimsiz(S4.B.i0, S4.B.cf, 15) };
  assert.deepEqual(s[3].table.rows, [['A', '500.000', gor(e15.A.toplam), gor(e15.A.npv)], ['B', '650.000', gor(e15.B.toplam), gor(e15.B.npv)]]);
  const duy = s[4].table.rows; [10, 15, 20].forEach((R, i) => ['A', 'B'].forEach((p, j) => assert.equal(duy[i][j + 1], gor(bagimsiz(S4[p].i0, S4[p].cf, R).npv), p + '@' + R)));
  [0, 1, 2].forEach((k) => assert.ok(s[1].bullets.concat(s[1].notes).join(' ').includes(gor(e15.A.pv[k]) + ' TL'), 'A yıl ' + (k + 1)));
  assert.ok(s[1].notes.includes('Toplam PV = ' + gor(e15.A.toplam)) && s[1].notes.includes(gor(e15.A.npv)), 'A toplam + NBD notta');
  assert.ok(s[2].notes.includes('-' + gor(Math.abs(e15.B.npv))), 'B negatif NBD işareti korunur');
});
test('B2: yorum — "A tüm üç senaryoda pozitif" yanlışı doğru cümleyle değişir; B için "negatif kalır" duyarlılık iddiası da', () => {
  const s = klon(FX.slides), iz = B96.npvUygula(FX.not, s, 'tr'); assert.ok(iz.yorumDuzeltilen >= 2, 'iki işaret iddiası: ' + iz.yorumDuzeltilen);
  const metin = s[5].bullets.join(' '); assert.ok(!/tüm üç iskonto senaryosunda pozitif/.test(metin)); assert.match(metin, /A projesi %10 ve %15 iskonto oranlarında pozitif, %20 iskonto oranında negatif NBD verir/);
  assert.match(s[4].notes, /B projesi %10 iskonto oranında pozitif, %15 ve %20 iskonto oranlarında negatif NBD verir/);
});
test('B3: onarım kendini doğrular — ikinci geçiş hiçbir şey düzeltmez (kalıcı, çelişkisiz)', () => {
  const s = klon(FX.slides); B96.npvUygula(FX.not, s, 'tr'); const iz2 = B96.npvUygula(FX.not, s, 'tr'); assert.equal(iz2.duzeltilen, 0); assert.equal(iz2.yorumDuzeltilen, 0); assert.equal(iz2.durum, 'dogrulandi'); assert.ok(iz2.kontrol >= 20);
});
test('C1: karşı örnek — doğru hesaplanmış deste dokunulmaz (dogrulandi, değişiklik 0)', () => {
  const s = klon(FX.slides); B96.npvUygula(FX.not, s, 'tr'); const once = JSON.stringify(s); const iz = B96.npvUygula(FX.not, s, 'tr'); assert.equal(JSON.stringify(s), once); assert.equal(iz.durum, 'dogrulandi');
});
test('C2: karşı örnek — proje/oran bağlamı çözülemeyen NBD hücresi dokunulmaz, "eslesmeyen" sayılır (sessiz doğrulandı yok)', () => {
  const s = [{ title: 'Genel Bakış', table: { headers: ['Gösterge', 'NBD (TL)'], rows: [['Kaynak örneği', '1.234']] }, bullets: [], notes: '' }]; const iz = B96.npvUygula(FX.not, s, 'tr'); assert.equal(s[0].table.rows[0][1], '1.234'); assert.ok(iz.eslesmeyen >= 1);
});
test('C3: karşı örnek — NBD geçmeyen / veri vermeyen not hiçbir şeye karışmaz (null)', () => {
  assert.equal(B96.npvUygula('Enflasyonun etkilerini üç slaytta anlat.', [{ title: 'x', bullets: ['NBD = 5'], notes: '' }], 'tr'), null);
  assert.equal(B96.npvIstem('Enflasyonun etkilerini üç slaytta anlat.', 'tr'), '');
});
test('C4: çözülemeyen senaryo "doğrulandı" sayılmaz: veri var ama yıllar/yatırım okunamıyor → cozulemedi', () => {
  const t = 'NBD hesabı yap: yatırım yaklaşık yarım milyon; nakit akışları artarak gitsin, 3 yıl, oran %12 ve %14 alternatifleri 100 ve 200 olsun.'; const iz = B96.npvUygula(t, [{ title: 'x', bullets: [], notes: '' }], 'tr'); assert.ok(iz && iz.durum === 'cozulemedi');
});
test('C5: karşı örnek — yoruma dokunmaz: tutarlı iddia ve olumsuzlama ("pozitif değil") aynen kalır', () => {
  const s = [{ title: 'Yorum', bullets: ['A projesi %15 iskonto oranında pozitif NBD verir.', 'B projesi %15 iskonto oranında pozitif NBD vermez, pozitif değil.', 'B projesi %10 oranında pozitif NBD verir.'], notes: '' }];
  const iz = B96.npvUygula(FX.not, s, 'tr'); assert.equal(s[0].bullets[0], 'A projesi %15 iskonto oranında pozitif NBD verir.'); assert.equal(s[0].bullets[1], 'B projesi %15 iskonto oranında pozitif NBD vermez, pozitif değil.'); assert.equal(s[0].bullets[2], 'B projesi %10 oranında pozitif NBD verir.'); assert.equal(iz.yorumDuzeltilen, 0);
});

/* ---- YENİ VERİ KÜMELERİ: farklı dil/biçim/dönem/oran/işaret/proje sayısı ---- */
test('D1: EN tek proje, yıllık eşit akış (annuity), virgüllü binlik, üç duyarlılık oranı — yanlış tablo + yanlış işaret düzelir', () => {
  const t = 'Fictional data: initial investment 500,000 USD; annual net cash flows of 140,000 USD for 5 years; discount rate 8%. Show the NPV, PV of each year, and a sensitivity table for 4%, 8% and 12%. Interpret whether the project is acceptable.';
  const P = B96.npvKur(t); assert.ok(P); assert.equal(P.projeler.length, 1); assert.deepEqual(P.projeler[0].cf, Array(5).fill(140000)); assert.deepEqual(P.hepsi, [4, 8, 12]); assert.equal(P.en, true);
  const e = (r) => bagimsiz(500000, Array(5).fill(140000), r);
  const s = [{ title: 'Sensitivity of NPV to the Discount Rate', table: { headers: ['Discount rate', 'NPV (USD)'], rows: [['4%', '140,000'], ['8%', '59,000'], ['12%', '10,000']] }, bullets: ['The project has a negative NPV at every tested rate.'], notes: '' },
    { title: 'Worked Example at 8%', bullets: ['Year 3 PV = 140,000 ÷ 1.08³ = 100,000 USD', 'Total PV = 600,000 USD', 'NPV = 600,000 – 500,000 = 100,000 USD'], notes: '' }];
  const iz = B96.npvUygula(t, s, 'en'); assert.equal(iz.durum, 'duzeltildi');
  assert.deepEqual(s[0].table.rows.map((r) => r[1]), [4, 8, 12].map((r) => gor(e(r).npv, true)));
  assert.ok(s[1].bullets[0].includes(gor(e(8).pv[2], true) + ' USD'), s[1].bullets[0]); assert.ok(s[1].bullets[1].includes('Total PV = ' + gor(e(8).toplam, true)), s[1].bullets[1]); assert.ok(s[1].bullets[2].includes('= ' + gor(e(8).npv, true)), s[1].bullets[2]);
  assert.ok(/positive NPV at 4% and 8% and 12%|positive NPV at 4% and 8%/.test(s[0].bullets[0]) || /yields a positive NPV/.test(s[0].bullets[0]), 'işaret cümlesi düzeltilmeli: ' + s[0].bullets[0]);
});
test('D2: TR üç proje, ondalıklı tutar, ilk yıl negatif akış, tek oran (duyarlılık yok) — tablo satır/sütun yönü ters (proje sütun, ölçü satır)', () => {
  const t = 'Kurgusal veriler: X projesinin başlangıç yatırımı 1.200.000,50 TL; yıl sonu nakit girişleri 1. yıl -50.000 TL, 2. yıl 700.000 TL, 3. yıl 800.000 TL. Y projesinin başlangıç yatırımı 900.000 TL; yıl sonu nakit girişleri 1. yıl 300.000 TL, 2. yıl 300.000 TL, 3. yıl 300.000 TL. Z projesinin başlangıç yatırımı 400.000 TL; yıl sonu nakit girişleri 1. yıl 100.000 TL, 2. yıl 200.000 TL, 3. yıl 300.000 TL. İskonto oranı %7,5. Net bugünkü değerleri karşılaştır.';
  const P = B96.npvKur(t); assert.ok(P); assert.equal(P.projeler.length, 3); assert.equal(P.projeler[0].i0, 1200000.5); assert.deepEqual(P.projeler[0].cf, [-50000, 700000, 800000]); assert.equal(P.r, 7.5);
  const e = (p, i0, cf) => bagimsiz(i0, cf, 7.5);
  const sx = e('X', 1200000.5, [-50000, 700000, 800000]), sy = e('Y', 900000, [300000, 300000, 300000]), sz = e('Z', 400000, [100000, 200000, 300000]);
  const s = [{ title: 'Karşılaştırma (%7,5)', table: { headers: ['Ölçü', 'X', 'Y', 'Z'], rows: [['NBD (TL)', '1,00', '2,00', '3,00'], ['Toplam PV (TL)', '9,00', '9,00', '9,00']] }, bullets: [], notes: '' }];
  const iz = B96.npvUygula(t, s, 'tr'); assert.equal(iz.durum, 'duzeltildi');
  const f2 = (v) => { const a = Math.abs(v), [i, k] = a.toFixed(2).split('.'); return (v < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + k; };
  assert.equal(s[0].table.rows[0][1], f2(sx.npv)); assert.equal(s[0].table.rows[0][2], f2(sy.npv)); assert.equal(s[0].table.rows[0][3], f2(sz.npv)); assert.equal(s[0].table.rows[1][1], f2(sx.toplam));
  assert.ok(sy.npv < 0 && sx.npv > 0, 'veri kümesi hem negatif hem pozitif NBD içermeli');
});
test('D3: EN iki proje "Year t:" biçimi, gelecek tarihli dönem etiketi, oran ondalıklı ve negatif duyarlılık oranı olmadan; Groq kısa istemiyle gelen "÷ (1+r)^t" biçimi', () => {
  const t = 'Project Alpha: initial investment 80,000 EUR; Year 1: 20,000; Year 2: 30,000; Year 3: 40,000; Year 4: 50,000. Project Beta: initial investment 60,000 EUR; Year 1: 35,000; Year 2: 25,000; Year 3: 15,000; Year 4: 10,000. Discount rate 9.5%. Sensitivity for rates of 5%, 9.5% and 14%. Compute the NPV and compare the two projects.';
  const P = B96.npvKur(t); assert.ok(P, 'okunmalı'); assert.deepEqual(P.projeler.map((p) => p.ad), ['Alpha', 'Beta']); assert.equal(P.r, 9.5); assert.deepEqual(P.hepsi, [5, 9.5, 14]);
  const ea = bagimsiz(80000, [20000, 30000, 40000, 50000], 9.5), eb = bagimsiz(60000, [35000, 25000, 15000, 10000], 9.5);
  const s = [{ title: 'Alpha: NPV at 9.5%', bullets: ['Year 2 PV = 30,000 ÷ 1.095² = 25,000 EUR', 'NPV = 90,000 – 80,000 = 10,000 EUR'], notes: '' },
    { title: 'Comparison of the two projects (9.5%)', table: { headers: ['Project', 'Initial investment (EUR)', 'Total PV (EUR)', 'NPV (EUR)'], rows: [['Alpha', '80,000', '90,000', '10,000'], ['Beta', '60,000', '70,000', '10,000']] }, bullets: [], notes: '' }];
  const iz = B96.npvUygula(t, s, 'en'); assert.equal(iz.durum, 'duzeltildi'); assert.ok(s[0].bullets[0].includes(gor(ea.pv[1], true) + ' EUR'), s[0].bullets[0]); assert.ok(s[0].bullets[1].includes('= ' + gor(ea.npv, true)), s[0].bullets[1]);
  assert.deepEqual(s[1].table.rows, [['Alpha', '80,000', gor(ea.toplam, true), gor(ea.npv, true)], ['Beta', '60,000', gor(eb.toplam, true), gor(eb.npv, true)]]);
});
test('D4: kullanıcı liste biçimi "nakit akışları 100.000; 120.000; 140.000" + "tek yatırım" ve EN "cash flows of …"', () => {
  const P = B96.npvKur('Tek bir proje: başlangıç yatırımı 250.000 TL, nakit akışları 100.000, 120.000 ve 140.000 TL. İskonto oranı %10. NBD hesapla.'); assert.ok(P); assert.deepEqual(P.projeler[0].cf, [100000, 120000, 140000]); assert.equal(P.projeler[0].i0, 250000);
});

/* ---- İSTEM (bütün sağlayıcılar) ---- */
test('E1: istem bloğu — USER-DATA COMPUTATION: değerler destenin dilinde yazılır, işaret özeti ve "hepsinde pozitif" kuralı içerir', () => {
  const tr = B96.npvIstem(FX.not, 'tr'), en = B96.npvIstem(FX.not, 'en'); assert.match(tr, /USER-DATA COMPUTATION/); assert.match(tr, /NPV 41\.840/); assert.match(en, /NPV 41,840/); assert.match(tr, /A: positive at 10%, 15%; negative at 20%/); assert.match(tr, /"positive in all scenarios" only if/); assert.match(tr, /Use Turkish labels/);
  assert.ok(tr.length < 2200, 'Groq kısa istem bütçesi: ' + tr.length);
});
test('E2: bağlantı — istem kullanıcı iletisine (bütün sağlayıcılar) girer, belge yolunda girmez; uygulayıcı üretimin son geçişlerinden önce çalışır; kapıya yalnız sayı/durum yazılır', () => {
  assert.match(SRV, /B96\.finIstem\(niyet\.talimat \|\| "", lang\) \+ \(docText \? "" : B96\.npvIstem\(B96\.npvMetin\(topic, niyet\.talimat\), lang\)\) \+ up\.satir/);
  const i = SRV.indexOf('B96.npvUygula(B96.npvMetin(topic, niyet.talimat)'), j = SRV.indexOf('noteFit(x, lang)', i); assert.ok(i > 0 && j > i, 'sıra: dropEchoes → npvUygula → noteFit');
  assert.match(SRV, /kapi\.sayiSahip = \{ durum: npvIz\.durum, kontrol: npvIz\.kontrol, duzeltilen: npvIz\.duzeltilen, yorum: npvIz\.yorum, yorumDuzeltilen: npvIz\.yorumDuzeltilen, eslesmeyen: npvIz\.eslesmeyen \}/);
});
test('E3: aritmetik eşliği — sunucu npvHesap iki bağımsız yolla (kapalı biçim ve akHesap) uyuşmazsa değer basılmaz', () => {
  assert.match(blok, /ik = akHesap\(ifd, true\)/); assert.match(blok, /Math\.abs\(ik - npv\) > 1e-6 \* Math\.max\(1, Math\.abs\(npv\)\)\) return null/);
});

/* ---- İSTEMCİ ---- */
test('F1: istemci — kod tabloları ve kalıcılık: NUMERIC_CHECK_INCOMPLETE (P1 uyarı) + NUMERIC_RECALCULATED (bilgi), kapı alanı kayıtta yalnız durum/sayı', () => {
  assert.match(INK, /NUMERIC_CHECK_INCOMPLETE: \['warning'/); assert.match(INK, /NUMERIC_RECALCULATED: \['info'/); assert.match(INK, /var YK_P1 = \{ NUMERIC_CHECK_INCOMPLETE: 1,/);
  assert.match(INK, /deck\.yol\.kapi\.sayiSahip = \{ durum: String\(kpx\.sayiSahip\.durum\)/); assert.match(INK, /o\.sayiSahip = \{ durum: String\(k\.sayiSahip\.durum\)/);
  assert.match(INK, /kpi\.sayiSahip\.durum === 'cozulemedi'\) out\.bulgu\.push\(\{ code: 'NUMERIC_CHECK_INCOMPLETE'/);
});

/* ---- G: doğrulanmış sayıların "kaynak metinde geçmiyor" uyarısı (npvTemizle) ---- */
const Sdeste = () => [{ title: 'A Projesi NBD Hesaplamaları (%15 iskonto)', kind: 'list', bullets: ['Başlangıç yatırımı I₀ = 500.000 TL (kurgusal)', 'Yıl 1 PV = 150.000 ÷ 1,15¹ = 130.435 TL', 'Yıl 2 PV = 180.000 ÷ 1,15² = 136.106 TL', 'Pazar payı %12 ile desteklenir [3]', 'Yıl 3 PV = 210.000 ÷ 1,15³ = 130.000 TL'], warn: [0, 1, 2, 3, 4], why: { 0: 'a', 1: 'b', 2: 'c', 3: 'd', 4: 'e' } },
  { title: 'Sonuç', kind: 'list', bullets: ['A projesi daha kârlıdır.'], warn: [0], why: { 0: 'x' } }];
test('G1: bağımsız doğrulanmış senaryoda yalnız sayıları BÜTÜN olarak girdi/hesap değerlerine eşit maddenin uyarısı kalkar; başka sayı, yanlış değer ve sayısız madde uyarılı kalır', () => {
  const S = Sdeste(), ok = { durum: 'duzeltildi', kontrol: 24 }, n = B96.npvTemizle(FX.not, S, ok);
  assert.equal(n, 3, 'I₀ satırı + iki doğru PV satırı'); assert.deepEqual(S[0].warn, [3, 4], 'kalan: kaynaksız %12 ve YANLIŞ 130.000'); assert.deepEqual(Object.keys(S[0].why), ['3', '4'], 'why eşlik eder');
  assert.deepEqual(S[1].warn, [0], 'sayısız yorum maddesi etkilenmez');
});
test('G2: karşı örnekler — doğrulanmamış durumlar, kontrol 0, senaryosuz not, çözülemeyen senaryo hiçbir uyarıyı kaldırmaz; yeni (farklı) veri kümesinde de aynı kural', () => {
  for (const d of [{ durum: 'cozulemedi', kontrol: 0 }, { durum: 'uygulanmadi', kontrol: 5 }, { durum: 'duzeltildi', kontrol: 0 }, null]) { const S = Sdeste(); assert.equal(B96.npvTemizle(FX.not, S, d), 0, JSON.stringify(d)); assert.deepEqual(S[0].warn, [0, 1, 2, 3, 4]); }
  const S = Sdeste(); assert.equal(B96.npvTemizle('Bir şirket için genel bir sunum hazırla; çok sayıda 1000 ve 2000 değeri geçsin.', S, { durum: 'duzeltildi', kontrol: 9 }), 0, 'NBD senaryosu yoksa dokunulmaz');
  const EN = 'Project Alpha: initial investment 80,000 EUR; Year 1: 20,000; Year 2: 30,000; Year 3: 40,000; Year 4: 50,000. Project Beta: initial investment 60,000 EUR; Year 1: 35,000; Year 2: 25,000; Year 3: 15,000; Year 4: 10,000. Discount rate 9.5%. Sensitivity for rates of 5%, 9.5% and 14%. Compute the NPV and compare the two projects.';
  const Px = B96.npvKur(EN); assert.ok(Px, 'EN senaryo okunur'); const r = Px.r / 100, pv = Px.projeler[0].cf.map((c, k) => Math.round(c / Math.pow(1 + r, k + 1)));
  const T = [{ title: 'Project Alpha at 9.5%', kind: 'list', bullets: ['Year 1 PV = 20,000 ÷ 1.095 = ' + pv[0].toLocaleString('en-US'), 'Year 2 PV = 30,000 ÷ 1.095² = ' + (pv[1] + 777).toLocaleString('en-US'), 'Market share grows 12% [2]'], warn: [0, 1, 2], why: {} }];
  assert.equal(B96.npvTemizle(EN, T, { durum: 'dogrulandi', kontrol: 6 }), 1, 'yalnız doğru PV satırı; yanlış değer ve kaynaksız %12 uyarılı kalır ("1.095" tek ayraç+3 hane gerçek çarpana eşit olduğundan tanınır)'); assert.deepEqual(T[0].warn, [1, 2]);
});
test('G3: sunucu bağlantısı — kapıya uyariTemizlenen yazılır; yalnız kapi.sayiSahip içinde sayı olarak', () => {
  assert.match(SRV, /const ut = B96\.npvTemizle\(B96\.npvMetin\(topic, niyet\.talimat\), slides, npvIz\); if \(ut > 0\) kapi\.sayiSahip\.uyariTemizlenen = ut;/);
});

summary();
