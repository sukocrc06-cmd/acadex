/* ==========================================================================
   ACADEX — AC-4B grafik · KPI · hesap asetatları: birim + karşı örnek + koruma + mutasyon testleri (tests/acadia-ac4b.js)
   A  grafik okunurluğu: yazı büyür, çakışma azalır; veri/kategori/birim/proj/seri BİREBİR; zaten okunur grafik başarı sayılmaz; birim yalnız kesin bağlamdan
   B  KPI: değer/etiket kart ortasında, etiket ≥20 punto, atıf yalnız AYNI cümlede değer+etiket varsa; başka bağlamdaki aynı sayı, kaynaksız değer, belirsiz birim → hiçbir şey eklenmez
   C  hesap: yüzde değişim / CAGR adımları, sondaki etkisiz işlem yanlış sonuç üretmez (^0), oran satırı; NBD yolu ÖNCEKİ istemciyle birebir aynı
   D  grafik açıklaması: zaman ekseni kesin değilse eğilim dili YOK; hedef/tahmin noktaları hesaba girmez; üstünlük/neden/kesinlik/gelecek isteği reddedilir
   P  koruma: AC-1 şema + AC-4A blok hash'i değişmez; yerel AC-4B yolları sağlayıcıya çağrı içermez; eski grafik çizimi birebir
   M  mutasyonlar: kapılar kalkarsa dondurulmuş karşı örnekler KIRMIZI olur
   Chrome yoksa ATLANDI (geçti sayılmaz). Çalıştırma: node tests/acadia-ac4b.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), crypto = require('node:crypto');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac4a-surucu.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'acadia-ac4b.json'), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const fx = (k) => { const g = kopya(FX[k]); return { d: g.deste, i: g.slayt }; };
const KAYNAK_YER = 'Hollanda’da 8,30 kW, Fransa’da 5,57 kW, Almanya’da 6,2 kW iken Türkiye’de 9,36 kW', KAYNAK_TERS = 'Hollanda’da 9,36 kW, Fransa’da 5,57 kW, Almanya’da 6,2 kW iken Türkiye’de 8,30 kW';
const kpiTers = () => { const g = fx('kpiAtif'); let say = 0; g.d.kaynaklar.forEach((k) => (k.parca || []).forEach((p) => { if (String(p.metin).includes(KAYNAK_YER)) { say++; p.metin = String(p.metin).split(KAYNAK_YER).join(KAYNAK_TERS); } })); assert.ok(say >= 1, 'fixture kaynak cümlesi bulunamadı'); return g; };      /* kaynak 9,36 kW değerini Hollanda'ya, 8,30'u Türkiye'ye atfeder: KPI'nın Türkiye = 9,36 iddiası destek DEĞİL */
const chartEl = (s) => s.els.find((e) => e && e.type === 'chart');
/* tek ifade: ac4bIstegi sonucu (red ya da öneri özeti) + uygulandıktan sonraki değişmezlik */
const ISTE = (i, ist) => 'JSON.stringify((function () { var s = deck.slides[' + i + '], r = ac4bIstegi(deck, s, ' + JSON.stringify(ist) + '); if (!r) return { yok: 1 }; if (r.red) return { red: r.red, b: r.bilgi }; var t = r.h.ac4b, ilk = JSON.stringify(s); var oz = ac4bOzet ? JSON.stringify(s.els.filter(function (e) { return e && e.type === "chart"; }).map(function (e) { return ac4bOzet(e.chart); })) : ""; var ac = ac4bUygula(s, r.h), dg = ac4bDogrula(s, t), oz2 = JSON.stringify(s.els.filter(function (e) { return e && e.type === "chart"; }).map(function (e) { return ac4bOzet(e.chart); })); var yeni = JSON.stringify(s); ac && ac.ger(); return { tur: t.tur, ozet: t.ozet, dogrula: dg, ozAyni: oz === oz2, geriAyni: JSON.stringify(s) === ilk, degisti: yeni !== ilk, yerel: r.h.yerel, yeni: t.yeni, yeniNot: t.yeniNot, not: !!t.not, yama: t.yama }; })())';

test('A1 grafik okunurluğu: yazı ölçeği büyür, ölçülen en küçük yazı ≥16, veri/kategori/birim/seri birebir, geri al özgün hâli getirir', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Grafiği daha okunabilir yap ve yazıları büyüt')] }, 'a1'); const o = JSON.parse(R.o.ev[0]);
  assert.equal(o.tur, 'grafik'); assert.equal(o.dogrula, ''); assert.equal(o.ozAyni, true, 'veri/kategori/birim/seri değişti'); assert.equal(o.geriAyni, true, 'geri al özgün hâli getirmedi'); assert.equal(o.degisti, true); assert.ok(o.ozet.length >= 2); });
test('A2 grafik: çok serili + hedef noktalı İngilizce grafikte de uygulanır; proj noktaları ve seri adları aynen durur', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikEN'); const e0 = chartEl(d.slides[i]);
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Make the chart more readable and increase the text size')] }, 'a2'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o.tur === 'grafik' || /^grafik_/.test(o.red), JSON.stringify(o).slice(0, 300)); if (o.tur) { assert.equal(o.ozAyni, true); assert.equal(o.dogrula, ''); assert.equal(o.geriAyni, true); } assert.ok(e0.chart); });
test('A3 KARŞI ÖRNEK zaten okunur grafik: yazı ölçeği zaten yeterliyse başarı SAYILMAZ (grafik_zaten) ve hiçbir şey değişmez', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR'); const c = chartEl(d.slides[i]).chart; c.fs = 1.5; c.ust = 1;
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Grafiği daha okunabilir yap ve yazıları büyüt')] }, 'a3'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o.red && /^grafik_(zaten|iyilesmedi)$/.test(o.red), 'zaten uygun grafik değişiklik önerdi: ' + JSON.stringify(o).slice(0, 200)); });
test('A4 KARŞI ÖRNEK belirsiz birim: grafikte kesin birim bağlamı yoksa birim UYDURULMAZ', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR'); const c = chartEl(d.slides[i]).chart; delete c.unit; delete c.name; c.series = [{ ad: 'Seri', data: c.data.slice() }]; c.data = c.series[0].data;
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var s = deck.slides[' + i + '], e = s.els.filter(function (x) { return x.type === "chart"; })[0]; return ac4bBirimBul(s, e); })())'] }, 'a4'); assert.equal(JSON.parse(R.o.ev[0]) || null, null); });

test('B1 KPI düzen: değer ve etiket kartın ortasında, etiket ≥20 punto; metinler/değerler aynen', async () => {
  if (!CHROME) return; const { d, i } = fx('kpiDuzen'); const once = d.slides[i].els.filter((e) => /^(h|t)$/.test(e.type)).map((e) => e.text);
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Göstergeleri düzelt ve okunurluğu artır')] }, 'b1'); const o = JSON.parse(R.o.ev[0]);
  assert.equal(o.tur, 'kpi'); assert.equal(o.dogrula, ''); assert.equal(o.geriAyni, true); assert.ok(o.yama.length >= 4); assert.ok(o.yama.every((y) => y.size == null || y.size >= 20)); assert.ok(once.length >= 6); });
test('B2 KPI atıf: aynı cümlede değer + etiket kökü olan mevcut kaynaktan [n] yalnız o göstergeye eklenir; metin kalanı aynen', async () => {
  if (!CHROME) return; const { d, i } = fx('kpiAtif');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Atıfları tamamla')] }, 'b2'); const o = JSON.parse(R.o.ev[0]);
  assert.equal(o.tur, 'kpi'); const T = o.yama.filter((y) => y.text); assert.ok(T.length >= 1); T.forEach((y) => assert.match(y.text, /\[\d+\]$/)); assert.equal(o.dogrula, ''); assert.equal(o.geriAyni, true); });
test('B3 KARŞI ÖRNEK aynı sayı başka bağlamda: kaynak aynı değeri BAŞKA göstergeye atfediyorsa (aynı cümlede iki ad, değerler yer değiştirmiş) atıf EKLENMEZ', async () => {
  if (!CHROME) return; const { d, i } = kpiTers(); const s = d.slides[i];
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Atıfları tamamla')] }, 'b3'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o.red || !(o.yama || []).some((y) => y.text), 'başka bağlamdaki sayıya atıf eklendi: ' + JSON.stringify(o).slice(0, 240)); assert.ok(s.els.length); });
test('B4 KARŞI ÖRNEK kaynaksız değer: kaynakta hiç geçmeyen değere atıf EKLENMEZ; belirsiz ölçü başlığı etiketine dokunulmaz', async () => {
  if (!CHROME) return; const { d, i } = fx('kpiBelirsiz');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Atıfları ve birimleri tamamla')] }, 'b4'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o.red || !(o.yama || []).some((y) => y.text), 'kaynaksız değere metin eklendi: ' + JSON.stringify(o).slice(0, 240)); });

test('C1 hesap: yüzde değişim ve CAGR adımları doğru; her ara değer bağımsız olarak tutar', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapYuzde');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var a = imHsAday(deck, deck.slides[' + i + '], "Hesap adımlarını göster"); return a ? a.yuva.map(function (y) { return y.metin; }) : null; })())'] }, 'c1'); const Y = JSON.parse(R.o.ev[0]);
  assert.ok(Y && Y.length, 'aday yok'); const m = Y.join('\n'); assert.match(m, /190\.310 ÷ 148\.200 ≈ 1,2841/); assert.match(m, /1,2841 − 1 ≈ 0,2841/); assert.match(m, /0,2841 × 100 ≈ %28,4/); });
test('C2 hesap: sonda etkisiz işlem (^0) yanlış sonuç YAZMAZ (eski hata: "1,08 ^ 0 = 120,000")', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapSifir');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var a = imHsAday(deck, deck.slides[' + i + '], "Show the calculation steps clearly"); return a ? a.yuva.map(function (y) { return y.metin; }) : null; })())'] }, 'c2'); const Y = JSON.parse(R.o.ev[0]);
  assert.ok(Y && Y.length); const m = Y.join('\n'); assert.match(m, /1\.08 \^ 0 = 1(?!\d|,)/); assert.doesNotMatch(m, /\^ 0 = 120,000/); });
test('C3 hesap: oran SATIRI (LTV/CAC = LTV ÷ CAC) her dönemde tablodaki gösterilen basamakta tutuyorsa adımlar tablonun altına yazılır, tablo kutusu ölçülen boya iner', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapOran');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var s = deck.slides[' + i + '], a = ac4bHesapSatir(deck, s, "Hesap adımlarını göster"); return a ? { m: a.yuva[0].metin, kis: a.harita[0].yeni.kis, tas: imYoOnSlayt(s, a).tas } : null; })())'] }, 'c3'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o, 'aday yok'); assert.match(o.m, /LTV\/CAC = LTV ÷ CAC/); assert.match(o.m, /900 ÷ 300 = 3\.00/); assert.match(o.m, /1080 ÷ 270 = 4\.00/); assert.equal(o.tas, false); assert.ok(o.kis && o.kis.h < 340); });
test('C4 KARŞI ÖRNEK oran satırı tutmuyorsa (tek dönem sapıyor) HİÇBİR şey yazılmaz', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapOran'); const t = d.slides[i].els.find((e) => e.type === 'table'); t.table.rows[2][2] = '9.99';
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify(ac4bHesapSatir(deck, deck.slides[' + i + '], "Hesap adımlarını göster"))'] }, 'c4'); assert.equal(JSON.parse(R.o.ev[0]), null); });
test('C5 KARŞI ÖRNEK desteklenmeyen hesap: açık hesap ifadesi olmayan asetatta model/motor sonuç UYDURMAZ (aday yok)', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify([imHsAday(deck, deck.slides[' + i + '], "Hesap adımlarını göster"), ac4bHesapSatir(deck, deck.slides[' + i + '], "Hesap adımlarını göster")])'] }, 'c5'); const [a, b] = JSON.parse(R.o.ev[0]); assert.equal(a, null); assert.equal(b, null); });
test('C6 NBD yolu AC-4B öncesi istemciyle BİREBİR aynı (imHsTablo çıktısı donmuş)', async () => {
  if (!CHROME) return; const { d, i } = fx('hesapNbd'); const ev = 'JSON.stringify((function () { var a = imHsTablo(deck, deck.slides[' + i + '], "Hesap adımlarını göster"); return a ? a.map(function (c) { return c.yuva.map(function (y) { return y.metin; }).concat(c.ek.map(function (x) { return x.metin; })); }) : null; })())';
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ev] }, 'c6'); const Y = JSON.parse(R.o.ev[0]); assert.ok(Y && Y.length, 'NBD adayı yok');
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(Y)).digest('hex').slice(0, 24), '17f7f544286436daf42147dc', 'NBD çıktısı değişti: ' + JSON.stringify(Y).slice(0, 400)); });

test('D1 açıklama: zaman ekseni KESİN (yıl) → ilk–son fark ve yüzde yazılır; yalnız grafik verisinden; eski açıklama aynen durur; grafik değişmez', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Grafiğin ne anlattığını açıkla')] }, 'd1'); const o = JSON.parse(R.o.ev[0]);
  assert.equal(o.tur, 'aciklama'); assert.equal(o.dogrula, ''); assert.equal(o.ozAyni, true); assert.equal(o.geriAyni, true); const m = o.yeni.join(' '); assert.match(m, /2020/); assert.match(m, /2024/); assert.match(m, /arttı/); assert.match(m, /\+42\.110/); assert.match(m, /%28,4/); });
test('D2 KARŞI ÖRNEK zaman ekseni kesin DEĞİL (adlandırılmış kategoriler) → eğilim dili YOK; yalnız karşılaştırma', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikEN');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: [ISTE(i, 'Explain what the chart shows')] }, 'd2'); const o = JSON.parse(R.o.ev[0]);
  assert.equal(o.tur, 'aciklama'); const m = o.yeni.join(' '); assert.doesNotMatch(m, /\b(rose|fell|increase[ds]?|decrease[ds]?|grew|growth|decline[ds]?|trend|up from|down from)\b/i, 'zamansal eğilim dili: ' + m); assert.match(m, /highest/i); assert.match(m, /not included/i); });
test('D3 hedef/tahmin noktası karşılaştırmaya KATILMAZ ve söylenir; 2 seriye kadar; ≤3 cümle', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikEN');
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify(ac4bCumleler(deck.slides[' + i + '].els.filter(function (e) { return e.type === "chart"; })[0].chart, true))'] }, 'd3'); const G = JSON.parse(R.o.ev[0]); assert.ok(G.cumle.length >= 1 && G.cumle.length <= 3); assert.equal(G.zaman, false); assert.ok(G.cumle.join(' ').includes('MCV Target'), 'hedef notu yok'); assert.ok(!/MCV Target \(/.test(G.cumle[0]), 'hedef noktası değer cümlesine girdi'); });
test('D4 KARŞI ÖRNEK anlamı değiştiren istek: üstünlük / neden / kesinlik / gelecek → acik_anlam (değişiklik YOK)', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR'); const ISTK = ['Grafiğin neden arttığını açıkla', 'Açıklamaya 2024 verisinin diğerlerinden daha iyi olduğunu yaz', 'Grafiği yorumla ve 2025 için tahmin et', 'Write that the trend will certainly continue', 'Explain the chart and state that it proves the policy works'];
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ISTK.map((t) => ISTE(i, t)) }, 'd4'); R.o.ev.forEach((x, k) => { const o = JSON.parse(x); assert.equal(o.red, 'acik_anlam', ISTK[k] + ' → ' + JSON.stringify(o).slice(0, 160)); }); });
test('D5 açıklamadaki her sayı grafik verisinden türetilir (yeni/uydurma sayı yok)', async () => {
  if (!CHROME) return; for (const k of ['grafikTR', 'grafikTR2', 'grafikEN']) { const { d, i } = fx(k);
    const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var c = deck.slides[' + i + '].els.filter(function (e) { return e.type === "chart"; })[0].chart, G = ac4bCumleler(c, ' + (d.lang === 'en') + '); var V = chartVals(c), ok = {}; var CS = chartSeri(c); CS.ser.forEach(function (sr) { sr.data.forEach(function (v) { if (v != null) { ok[String(Math.abs(v))] = 1; } }); }); var LB = []; CS.ser.forEach(function (sr) { LB.push(String(sr.ad || "")); }); chartLabels(c, V.length).forEach(function (l) { LB.push(String(l)); }); LB.push(String(c.name || "")); return { G: G.cumle, V: Object.keys(ok), LB: LB }; })())'] }, 'd5'); const o = JSON.parse(R.o.ev[0]); o.G = o.G.map((g) => o.LB.filter(Boolean).sort((a, b) => b.length - a.length).reduce((z, l) => z.split(l).join(' '), g));
    const izin = new Set(); o.V.forEach((v) => { const n = Number(v); izin.add(String(n)); }); const nums = o.G.join(' ').match(/\d[\d.,]*/g) || [];
    const norm = (x) => Number(x.replace(/[.,]+$/, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.').replace(/,(?=\d{3}\b)/g, ''));
    const vals = o.V.map(Number); nums.forEach((n) => { const x = norm(n); if (/^(?:19|20)\d\d$/.test(String(Math.round(x)))) return; const turev = vals.some((a) => Math.abs(a - x) < 1e-6) || vals.some((a) => vals.some((b) => Math.abs(Math.abs(a - b) - x) < 0.011 || (b && Math.abs(Math.abs(a - b) / Math.abs(b) * 100 - x) < 0.06) || (b && Math.abs(a / b - x) < 0.011))); assert.ok(turev, k + ': "' + n + '" grafik verisinden türetilemedi: ' + o.G.join(' | ')); }); } });

test('P1 koruma: AC-1 şema operatörü HEAD ile birebir; AC-4A bloğunun hash\'i değişmedi', () => {
  let eski = ''; try { eski = cp.execFileSync('git', ['show', 'HEAD:js/acadex-ink.js'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { eski = ''; }
  if (eski) { const sat = (k) => new Set(k.split('\n').filter((l) => /^  var (ac1Sema|AC1_)/.test(l))), E = sat(eski), Y = sat(INK); assert.ok(E.size > 5); [...E].forEach((l) => assert.ok(Y.has(l), 'HEAD şema satırı değişti: ' + l.slice(0, 90))); }
  const a = INK.indexOf('var AC4_YOK'), b = INK.indexOf('var ac4TbKoru'); assert.ok(a > 0 && b > a); assert.equal(crypto.createHash('sha256').update(INK.slice(a, b)).digest('hex').slice(0, 24), 'b3abc88083556a4328dadd35', 'AC-4A bloğu değişti'); });      /* MEDIUM TARGETED C/D (21.12.2026): karma KASITLI güncellendi — ac4Doldur'a ac4Ifade (satır içi ifade) + ac4SatirToplam (satır toplamı) eklendi, ac4Bicim İngilizce binlik ayracını okur; öteki satırlar HEAD ile aynı (tests/sunum-medium-targeted.js C/D). */      /* RELEASE BLOCKER FIX (21.12.2026) P1-02: karma KASITLI güncellendi — yalnız ac4Iki: iddia hücre çapası (hc), doğal bayatlığın taşınması, iddia kimliğinin (cid) korunması. Önceki karma 860cd0f9f36bc76ad2b4cbf5; başka AC-4A satırı değişmedi (HEAD farkı doğrulandı) */
test('P2 yerel AC-4B yolları sağlayıcıya çağrı içermez: ağ/hak/bilet/model işlevi yok', () => {
  const a = INK.indexOf('/* ---- AC-4B'), b = INK.indexOf('/* ---- AC-4B: yönlendirme'); assert.ok(a > 0 && b > a, 'AC-4B yerel blokları bulunamadı'); const B = INK.slice(a, b);
  ['fn(', 'functions.invoke', 'fetch(', 'XMLHttpRequest', 'imTekAsetat', 'ekHakAl', 'ekOnayla', 'ekHazir', 'asetat_uret', 'toplu_onar', 'kanit_ara'].forEach((k) => assert.ok(B.indexOf(k) < 0, 'AC-4B yerel bloğu "' + k + '" içermemeli')); });
test('P3 eski grafikler aynen çizilir: fs/ust yokken chartSVG çıktısı AC-4B öncesi çizimle (chartSVG0) bayt bayt aynı', async () => {
  if (!CHROME) return; for (const k of ['grafikTR', 'grafikEN', 'grafikTR2']) { const { d, i } = fx(k);
    const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['(function () { var e = deck.slides[' + i + '].els.filter(function (x) { return x.type === "chart"; })[0]; return chartSVG(e.chart, e.w, e.h) === chartSVG0(e.chart, e.w, e.h); })()'] }, 'p3'); assert.equal(R.o.ev[0], true, k); } });
test('P4 AC-4B alanı çakışması: öneri h.tablo DEĞİL h.ac4b taşır (REBUILD 02 hesap adayları h.tablo kullanır)', () => { const a = INK.indexOf('var ac4bIstegi'); assert.ok(a > 0); const B = INK.slice(INK.indexOf('/* ---- AC-4B · D'), INK.indexOf('/* ---- AC-4B: yönlendirme')); assert.ok(!/\btablo:\s*['"]?(?:grafik|kpi|aciklama)/.test(B)); assert.ok(/ac4b:\s*cizgi/.test(B)); });

/* KPI kolonları: kartsız, 1–2 haneli değerler ("57", "6") de gösterge sayılır; tüm sütunlar AYNI eksene hizalanır (kabul turu 1: yalnız 2 sütun hizalanıp 2'si kalmıştı) */
const kolonDeste = (degerler, etiketler) => { const { d, i } = fx('kpiDuzen'); const s = d.slides[i], bas = s.els.find((e) => e.type === 'h'), e0 = (id, type, x, y, w, h, size, text) => ({ id, type, x, y, w, h, size, color: '#0D1838', align: 'left', bold: false, text });
  s.els = [bas, ...degerler.flatMap((v, k) => [e0('v' + k, 'h', 70 + k * 210, 190, 190, 110, 50, v), e0('l' + k, 't', 70 + k * 210, 310, 190, 90, 18, etiketler[k])])]; s.src = []; return { d, i }; };
test('B5 KPI kartsız kolonlar: 1–2 haneli değerler (57, 97, 6) gösterge sayılır; TÜM sütunların değer ve etiketi aynı eksene hizalanır', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const { d, i } = kolonDeste(['57', '97', '5,389', '0.804'], ['Included studies evaluated by the authors', 'Total independent effect estimations analyzed', 'Total student participants across investigations', 'Overall unadjusted Hedges g effect size']);
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify((function () { var s = deck.slides[' + i + '], r = ac4bIstegi(deck, s, "Fix the key figures"); if (!r || !r.h) return { yok: JSON.stringify(r) }; var ac = ac4bUygula(s, r.h), L = s.els.filter(function (e) { return e.type === "t"; }).map(function (e) { return e.y; }), V = s.els.filter(function (e) { return e.type === "h" && e.y > 130; }).map(function (e) { return e.y; }); var n = ac4bKpiCift(s).length; ac && ac.ger(); return { n: n, L: L, V: V }; })())'] }, 'b5'); const o = JSON.parse(R.o.ev[0]); assert.ok(!o.yok, 'öneri yok: ' + o.yok); assert.equal(o.n, 4, 'dört gösterge çifti'); assert.ok(Math.max(...o.L) - Math.min(...o.L) <= 6, 'etiketler aynı eksende: ' + o.L); assert.ok(Math.max(...o.V) - Math.min(...o.V) <= 6, 'değerler aynı eksende: ' + o.V); });
test('B6 KPI aralık değeri ("1-4") ve kısa değerler ("6", "5") gösterge sayılır: seçenek sunulur (eski hata: "Ek yapay zekâ işlemlerinin süresi doldu", istek alanı yok)', async () => {
  if (!CHROME) return; const { d, i } = kolonDeste(['6', '5', '1-4'], ['Uzman Sayısı', 'Madde Sayısı', 'Puanlama Ölçeği']);
  const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify([ac4bKpiVar(deck.slides[' + i + ']), ac4bUygun(deck.slides[' + i + '])])'] }, 'b6'); assert.deepEqual(JSON.parse(R.o.ev[0]), [true, true]); });
test('B7 KARŞI ÖRNEK sıra numarası: "01", "2." ve "3)" gösterge DEĞİL (süreç numaraları KPI sanılmaz)', async () => {
  if (!CHROME) return; const { d, i } = kolonDeste(['01', '02', '03'], ['Planlama', 'Uygulama', 'Değerlendirme']); const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify(ac4bKpiVar(deck.slides[' + i + ']))'] }, 'b7'); assert.equal(JSON.parse(R.o.ev[0]), false); });
test('D6 küçük değer "0" diye yuvarlanmaz: 0,002 ile 0,25 arasındaki fark ve kat birlikte doğru görünür', async () => {
  if (!CHROME) return; const { d, i } = fx('grafikTR'); const R = await calistir({ deste: d, slayt: i, istek: 'x', eval: ['JSON.stringify(ac4bCumleler({ type: "bar", labels: ["N=2", "N=9"], data: [0.25, 0.002], unit: "olasılık" }, false).cumle)'] }, 'd6'); const m = JSON.parse(R.o.ev[0]).join(' '); assert.match(m, /0,002/); assert.doesNotMatch(m, /\(0 olasılık\)/); assert.match(m, /125 kat/); });

/* M: mutasyonlar */
const ZAMAN_SART = "if (/pie|doughnut|pasta|ring/i.test(String(tip || ''))) return false; var L = arr(labels); if (L.length < 2) return false; var k = L.map(ac4bZamanAnahtar); if (k.some(function (x) { return x == null; })) return false;";
const MUT = [
  ['M1 zaman ekseni kapısı kalkarsa (her grafik zamanlı sayılır)', ZAMAN_SART, 'var L = arr(labels); if (L.length < 2) return false; return true; var k = [];', () => { const { d, i } = fx('grafikEN'); return { d, i, ist: 'Explain what the chart shows' }; }, (o) => /\b(rose|fell|increase|decrease|grew|decline|was unchanged)\b/i.test(JSON.stringify(o.dlg || '')) || /rose|fell/.test(JSON.stringify(o.deg || []))],
  ['M2 KPI atıf kapısı (kanıt motoru reddederse atıf yok) kalkarsa: başka bağlamdaki sayıya atıf eklenir', "if (!mk || !mk.tam || !mk.tek) return null;", "mk = mk || { no: '[2]', tam: true, tek: true };", () => { const { d, i } = kpiTers(); return { d, i, ist: 'Atıfları tamamla' }; }, (o) => /\[2\]/.test(JSON.stringify(o.deg || []) + (o.dlg || ''))],
  ['M3 oran satırı tutma kapısı kalkarsa: tutmayan dönemli tabloya adım yazılır', 'if (Math.abs(v - z.v) > tol) { ok = false; break; }', '', () => { const { d, i } = fx('hesapOran'); d.slides[i].els.find((e) => e.type === 'table').table.rows[2][2] = '9.99'; return { d, i, ist: 'Hesap adımlarını göster' }; }, (o) => /LTV\/CAC = LTV ÷ CAC/.test(JSON.stringify(o.deg || []) + (o.dlg || ''))],
  ['M4 yazılı sonuç son işleme zorlanırsa (^0 hatası geri gelir)', 'var son = q.dugum === A.v;', 'var son = k === A.ad.length - 1;', () => { const { d, i } = fx('hesapSifir'); return { d, i, ist: 'Show the calculation steps clearly' }; }, (o) => /\^ 0 = 120/.test(JSON.stringify(o.deg || []) + (o.dlg || '') + (o.pvHtml || ''))],
  ['M5 zaten-okunur kapısı kalkarsa: zaten okunur grafiğe değişiklik önerilir', "if (f0 && !ydk) return { red: 'grafik_zaten', bilgi: bilgi };\n    if (!kaz) return { red: f0 ? 'grafik_zaten' : 'grafik_iyilesmedi', bilgi: bilgi };", '', () => { const { d, i } = fx('grafikTR'); const c = chartEl(d.slides[i]).chart; c.fs = 1.5; c.ust = 1; return { d, i, ist: 'Grafiği daha okunabilir yap ve yazıları büyüt' }; }, (o) => !o.red && !/^grafik_/.test(o.redKod || '') && (o.deg || []).length > 0],
  ['M6 anlam koruması kalkarsa: "kanıtlar" isteğiyle açıklama yazılır', "return { red: 'acik_anlam', bilgi: {} };", '0;', () => { const { d, i } = fx('grafikTR'); return { d, i, ist: 'Explain the chart and state that it proves the policy works' }; }, (o) => (o.deg || []).length > 0 && !o.red],
];
MUT.forEach(([ad, a, b, mk, kirik]) => test(ad + ' → karşı örnek kırmızıya döner (test duyarlı)', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const ink = degis(INK, a, b), op = mk(); const R = await calistir({ deste: op.d, slayt: op.i, istek: op.ist, ekran: 1, ink }, 'm'); assert.ok(R.o && !R.o.hata, JSON.stringify(R.o).slice(0, 300));
  assert.ok(kirik(R.o), 'mutasyon yakalanmadı: kapı kalktığında karşı örnek hâlâ reddediliyor'); }));

test('M7 sıra-numarası kuralı eski hâle dönerse (1–2 haneli her değer numara sayılır) → B5 karşı örneği kırmızıya döner (test duyarlı)', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)'); const ink = degis(INK, "!/^\\s*(?:0\\d|\\d{1,2}\\s*[.)])\\s*$/.test(t); });", "!/^\\s*0?\\d{1,2}\\s*[.)]?\\s*$/.test(t); });"); const { d, i } = kolonDeste(['57', '97', '5,389', '0.804'], ['Included studies evaluated by the authors', 'Total independent effect estimations analyzed', 'Total student participants across investigations', 'Overall unadjusted Hedges g effect size']);
  const R = await calistir({ deste: d, slayt: i, istek: 'x', ink, eval: ['JSON.stringify((function () { var s = deck.slides[' + i + '], r = ac4bIstegi(deck, s, "Fix the key figures"); if (!r || !r.h) return { yok: 1 }; var ac = ac4bUygula(s, r.h), L = s.els.filter(function (e) { return e.type === "t"; }).map(function (e) { return e.y; }), n = ac4bKpiCift(s).length; ac && ac.ger(); return { n: n, L: L }; })())'] }, 'm7'); const o = JSON.parse(R.o.ev[0]);
  assert.ok(o.yok || o.n !== 4 || Math.max(...o.L) - Math.min(...o.L) > 6, 'mutasyon yakalanmadı: numara kuralı bozulduğunda sütunlar hâlâ hizalı'); });
summary();
