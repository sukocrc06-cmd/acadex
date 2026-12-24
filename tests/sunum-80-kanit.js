/* ==========================================================================
   ACADEX — KANIT KAPSAMI VE AKADEMİK ÜST VERİ (tests/sunum-80-kanit.js)

   NEDEN VAR (02.12.2026, #80 L-18/L-27):
     - #78 canlı turunda 212 iddianın yalnız 18'i destekli çıktı. Döküm: 102 iddia modelin "doğrulanmadı" kararıydı ama bekçi
       reddiyle aynı kodu ('bekci') taşıyordu; 51 iddia 'kanit_yok' idi ve çoğu kullanıcının kendi verdiği değer ya da yalnız
       "Kaynak:" etiketiydi; konuya değen akademik kaynaklar (Wiley, ScienceDirect) bütçe sırasında blogdan önce eleniyordu.
     - Düzeltme destek sayısını yapay yükseltmez: kullanıcı verisi 'kullanici_verisi' (durum yine unverified, dış kaynakla
       doğrulanmaz, kanıt payına da paydasına da girmez), "Kaynak:" etiketi olgu değil, modelin belirsiz kararı 'model_belirsiz'.
     - Kaynak bütçesi: konuya değen (ilgi > 0) güvenilir/akademik/DOI'li kaynak önce tutulur; konu dışı kurum kaynağı korunmaz.
     - DOI yalnız kaynağın ADRESİNDEN çıkar (metinden, başlıktan uydurulmaz); APA satırına doi.org bağlantısı yalnız o zaman eklenir.
     - Kanıt kontrolü otomatik çalışmaz: rozet bileşenlerinde açıkça söylenir (BY_ELLE).
   Ağ/model yok. Çalıştırma: node tests/sunum-80-kanit.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, sliceDeclaration, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const INK = read('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon noktası: ' + a.slice(0, 80)); return src.replace(a, b); };

/* ---------- istemci: #49 + #50 + #78 E boyutları tek fabrikada (idGuncel/kyKayit gerçek) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(INK, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(INK.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
const mkDegerler = new Function('arr', INK.match(/  var mkDegerler = function \(B\) \{[\s\S]*?\n  \};/)[0] + ';return mkDegerler;')(arr);
const ADLAR = ['sayiCoz', 'idKarar', 'idParcaSec', 'idBekci', 'idPlan', 'iddiaKontrol', 'ID_KOD', 'kontrolSozluk', 'kyHash', 'kyCapa', 'kaynakKur', 'boyutlar', 'boyutParca'];
const istemci = (ink, win) => {
  const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
  const BY = cut(ink, '  /* #78 E: kalite dört', '  /* açıklama " · "');
  const F = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', 'mkDegerler', 'kyYapi',
    KB + IB + BY + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + '};');
  return F(arr, txt, titleOf, DECOR, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t), win || {}, mkDegerler, (sl) => /^(cover|end|refs)$/.test(sl.lay));
};
const C = istemci(INK);
/* deste: her satır bir öğe ve bir iddia; parcalar boşsa kanıt yok */
const deste = (F, satirlar, butunluk) => {
  const kay = {}, sl = { id: 's1', lay: 'text', els: [] };
  satirlar.forEach((s, i) => {
    const e = { id: 'e' + i, type: 't', text: s.metin }, h = F.kyHash(F.kyCapa(e)[0]);
    const kanit = arr(s.parcalar).map((m, j) => { const sid = 'w' + F.kyHash('kaynak' + i + '.' + j), pid = 'p' + F.kyHash(sid + '|' + m);
      kay[sid] = { sid, n: Object.keys(kay).length + 1, tur: 'web', baslik: 'K' + i, url: 'https://ornek.org/' + i + '/' + j, site: 'ornek.org', parca: [{ pid, metin: m, yer: null, tur: 'pasaj' }] }; return { sid, pid, rol: 'aday' }; });
    e.iddia = [{ cid: 'c' + F.kyHash('s1|' + e.id + '|' + h + '|0'), text: s.metin, h, tur: 't', durum: 'unverified', kanit }];
    sl.els.push(e);
  });
  return { slides: [sl], kaynaklar: Object.values(kay), butunluk: butunluk || {} };
};
const KULLANICI = { seri: [{ ad: 'Gelir', birim: 'bin USD', d: [240, 310, 395] }], deger: [{ v: 18.5 }] };
const plan = (F, satirlar, but) => F.idPlan(deste(F, satirlar, but)).L.map((x) => x.det);

/* ------------------------------ K: kanıt sınıfları ------------------------------ */
test('K1 yalnız "Kaynak:"/"Source:"/"Referanslar" etiketi olgu iddiası değildir (not_applicable); sayı ya da cümle taşıyan satır değil', () => {
  ['Kaynak:', 'Kaynak', 'Source:', 'Sources', 'Referanslar', 'Kaynakça'].forEach((t) => assert.equal(C.idKarar(t, { parcalar: [] }).durum, 'not_applicable', t));
  assert.notEqual(C.idKarar('Kaynak: OECD verisine göre işsizlik %9 oldu.', { parcalar: [] }).durum, 'not_applicable', 'sayı taşıyan satır olgu');
  assert.notEqual(C.idKarar('Kaynak kullanımı verimliliği artırır.', { parcalar: [] }).durum, 'not_applicable', 'cümle etiket değil');
});

test('K2 kullanıcının kendi verdiği değer "kullanici_verisi" olur ama DESTEKLİ SAYILMAZ; karışık/dış sayı ve kanıtlı iddia değişmez', () => {
  const d = plan(C, [{ metin: 'Gelir 240 bin USD’den 395 bin USD’ye çıktı.' }, { metin: 'Dönüşüm oranı %18,5 oldu.' }, { metin: 'Gelir 240 bin USD, pazar 9800 bin USD.' },
    { metin: 'Pazar büyüklüğü 9800 bin USD.' }, { metin: 'Gelir 240 bin USD oldu.', parcalar: ['Şirketin geliri 240 bin USD oldu.'] }], KULLANICI);
  assert.equal(d[0].kod, 'kullanici_verisi'); assert.equal(d[0].durum, null); assert.equal(d[1].kod, 'kullanici_verisi');
  assert.equal(d[2].kod, 'kanit_yok', 'tek dış sayı bütün satırı kullanıcı verisi yapmaz'); assert.equal(d[3].kod, 'kanit_yok');
  assert.notEqual(d[4].kod, 'kullanici_verisi', 'kanıt parçası olan iddia yerel karara gider'); assert.equal(d[4].durum, 'supported');
  assert.equal(plan(C, [{ metin: 'Gelir 240 bin USD.' }], {})[0].kod, 'kanit_yok', 'künyede kullanıcı verisi yoksa kod değişmez');
  assert.equal(plan(C, [{ metin: 'Süreç 3 adımdır.' }], { deger: [3] })[0].kod, 'kanit_yok', 'küçük tam sayı (≤12) kullanıcı değeri sayılmaz (mkDegerler)');
});

test('K3 kanıt kontrolü kullanıcı verisini unverified + kullanici_verisi diye yazar; hiçbir yolda supported olmaz; EN/TR açıklama var', async () => {
  const W = { AX_EN: { t: {} } }, F = istemci(INK, W), d = deste(F, [{ metin: 'Gelir 240 bin USD’den 395 bin USD’ye çıktı.' }], KULLANICI);
  await F.iddiaKontrol(false, { deck: d, fn: () => { throw new Error('ağ yok'); } });
  const k = d.slides[0].els[0].iddia[0].kontrol; assert.equal(k.durum, 'unverified'); assert.equal(k.kod, 'kullanici_verisi'); assert.equal(k.motor, 'deterministik');
  assert.ok(F.ID_KOD.kullanici_verisi && F.ID_KOD.model_belirsiz, 'TR açıklama');
  F.kontrolSozluk(); const en = W.AX_EN.t; assert.ok(en[F.ID_KOD.kullanici_verisi] && en[F.ID_KOD.model_belirsiz], 'EN açıklama');
});

test('K2b (#95-R3 §10) DOI\'li akademik kaynak iddiayı DESTEKLEMEZSE destekli sayılmaz: karar parçadaki değerden verilir, adres/DOI/akademik nitelikten değil; aynı kaynağın doğru değeri destekler', () => {
  const doiYap = (d) => { d.kaynaklar.forEach((k) => { k.url = 'https://doi.org/10.1016/j.cell.2020.01.001'; k.doi = '10.1016/j.cell.2020.01.001'; k.site = 'doi.org'; k.kalite = { guvenilir: true }; }); return d; };
  const yanlis = C.idPlan(doiYap(deste(C, [{ metin: 'Tarama programları vakaların %47 kadarını erken yakalar.', parcalar: ['Programın ilk yılında 1.200 kişi tarandı; erken yakalama oranı raporlanmadı.'] }]))).L.map((x) => x.det);
  assert.notEqual(yanlis[0].durum, 'supported', 'DOI ya da güvenilir nitelik desteği yerine geçti: ' + JSON.stringify(yanlis[0]));
  const dogru = C.idPlan(doiYap(deste(C, [{ metin: 'Tarama programları vakaların %47 kadarını erken yakalar.', parcalar: ['Tarama programları vakaların %47 kadarını erken evrede yakaladı.'] }]))).L.map((x) => x.det);
  assert.equal(dogru[0].durum, 'supported');
});
test('K4 bekçi: modelin "doğrulanmadı" kararı model_belirsiz; parçada olmayan kanıt/uydurma pid hâlâ bekci reddi; destek kuralı gevşemedi', () => {
  const sid = 'w' + C.kyHash('k1'), m = 'Satışlar 2023 yılında 120 ton oldu.', pid = 'p' + C.kyHash(sid + '|' + m), sec = { parcalar: [{ sid, pid, metin: m }], tam: true };
  assert.equal(C.idBekci('Satışlar 2023 yılında 120 ton.', sec, { karar: 'unverified', kanit: [] }).kod, 'model_belirsiz');
  assert.equal(C.idBekci('Satışlar 2023 yılında 120 ton.', sec, { karar: 'not_applicable', kanit: [] }).kod, 'model_belirsiz');
  assert.equal(C.idBekci('Satışlar 2023 yılında 120 ton.', sec, { karar: 'supported', kanit: [{ sid, pid: 'pyok00', iliski: 'supports' }] }).kod, 'bekci', 'uydurma pid');
  const r = C.idBekci('Satışlar 2023 yılında 500 ton.', sec, { karar: 'supported', kanit: [{ sid, pid, iliski: 'supports' }] });
  assert.equal(r.durum, 'unverified'); assert.equal(r.kod, 'bekci', 'değer parçada yoksa modelin desteği reddedilir');
  assert.equal(C.idBekci('Satışlar 2023 yılında 120 ton.', sec, { karar: 'tuhaf' }).kod, 'bekci', 'bilinmeyen karar');
});

test('K5 kanıt boyutu: olgu olmayan ve kullanıcı verisi paydaya girmez; destek sayısı değişmez; kanıt kontrolü otomatik değil diye yazılır', async () => {
  const F = istemci(INK), d = deste(F, [{ metin: 'Kaynak:' }, { metin: 'Gelir 240 bin USD’den 395 bin USD’ye çıktı.' }, { metin: 'Gelir 240 bin USD oldu.', parcalar: ['Şirketin geliri 240 bin USD oldu.'] },
    { metin: 'Pazar büyüklüğü 9800 bin USD.' }], KULLANICI);
  let o = F.boyutlar(d, null, null); assert.equal(o.kanit.durum, 'olculmedi'); assert.equal(o.kanit.toplam, 4, 'bakılmamışken hepsi bakılmadı');
  assert.ok(F.boyutParca(o).some((x) => /otomatik değil/.test(x)), 'BY_ELLE');
  await F.iddiaKontrol(false, { deck: d, fn: () => { throw new Error('ağ yok'); } });
  o = F.boyutlar(d, null, null);
  assert.equal(o.kanit.olguDegil, 1); assert.equal(o.kanit.kullanici, 1); assert.equal(o.kanit.toplam, 2); assert.equal(o.kanit.destek, 1); assert.equal(o.kanit.bakilmadi, 1);
  assert.equal(o.kanit.durum, 'eksik', 'kullanıcı verisi ve etiket çıkınca kalan dış iddia bakılmamış: tamam değil');
  const p = F.boyutParca(o); assert.ok(/1\/2 iddia kaynak metniyle uyumlu/.test(p[0]) && /1 kullanıcı verisi \(dış kaynakla doğrulanmaz\)/.test(p[0]), p[0]); assert.ok(p.some((x) => /otomatik değil/.test(x)));
  /* EN sözlükte iki yeni bileşen */
  const YS = cut(INK, '  var yayinSozluk = function', '\n  };');
  ['kanıt kontrolü otomatik değil (QA penceresinde "Kanıtları kontrol et")', '{#} kullanıcı verisi (dış kaynakla doğrulanmaz)'].forEach((t) => assert.ok(YS.includes(JSON.stringify(t).slice(1, -1)) || YS.includes(t), 'EN: ' + t));
});

/* ------------------------------ L: kaynak bütçesi ve DOI (sunucu) ------------------------------ */
const SRV_JS = ts.transpileModule(readSource(SRV_PATH), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const SAD = ['hostOf', 'TRUSTED', 'knParazit', 'AKADEMIK_YER', 'doiOf', 'kaynakTemiz', 'aspHit', 'yakinKopya', 'sameStory', 'sigNums', 'pctOf', 'SAYI_RE', 'numTokens', 'pickPassages', 'gqTok', 'GQ_TPM', 'GQ_HARF_TOK', 'gqGroq', 'kaynakSec', 'yearOf', 'adresOku', 'baslikTemiz', 'apa'];
const sunucu = (js) => new Function(SAD.map((n) => sliceDeclaration(js, n)).join('\n') + '\nreturn {' + SAD.join(',') + '};')();
const S = sunucu(SRV_JS);
const kay = (id, site, title, text, yol) => ({ id, title, url: 'https://' + site + (yol || '/a'), site, date: '', text, snippet: text.slice(0, 1400) });
const dolgu = (k, n) => Array.from({ length: n }, (_, i) => `Cümle ${i} ${k} ile ilgili ayrıntı ve gözlem içerir, sonuçlar tartışılır.`).join(' ');
const butceSec = (Sx) => {
  const K = ['uyku', 'ergen', 'akademik'];
  const srcs = [kay(1, 'blog1.com', 'Uyku ergen akademik', dolgu('uyku ergen akademik', 60)), kay(2, 'blog2.com', 'Uyku ergen akademik notlar', dolgu('uyku ergen akademik başarı', 60)),
    kay(3, 'onlinelibrary.wiley.com', 'Sleep in adolescents', dolgu('uyku süresi', 60), '/doi/full/10.1111/jsr.12345'), kay(4, 'uni.edu', 'Kampüs yemekhane menüsü', dolgu('yemekhane menü', 60))];
  return Sx.kaynakSec(srcs, K, [], 1600, 800);      /* KB_MIN 700: en çok 2 kaynak sığar */
};
test('L1 bütçe: konuya değen akademik/DOI kaynak blogdan önce tutulur ("yuksek"); konu dışı .edu korunmaz; birincil kaynak önceliği sürer', () => {
  const r = butceSec(S);
  assert.ok(r.tutulan.includes(3), 'Wiley (ilgi>0, DOI) tutulmalı: ' + JSON.stringify(r));
  assert.ok(r.elenen.length >= 1, 'bütçe gerçekten dar olmalı');
  assert.ok(!r.tutulan.includes(4), 'konu dışı .edu (ilgi 0) akademik diye öne alınmaz: ' + JSON.stringify(r.tutulan));
  assert.ok(!r.elenen.some((x) => x.id === 3), 'akademik kaynak elenmez');
});
test('L2 doiOf yalnız adresin yolundan; sorgu/metin/kısa önek DOI değil; apa doi.org bağlantısını yalnız adres DOI\'sinde ve doi.org dışında ekler', () => {
  assert.equal(S.doiOf('https://onlinelibrary.wiley.com/doi/full/10.1111/jsr.12345'), '10.1111/jsr.12345');
  assert.equal(S.doiOf('https://doi.org/10.1016/j.cell.2020.01.001'), '10.1016/j.cell.2020.01.001');
  assert.equal(S.doiOf('https://link.springer.com/article/10.1007/s11192-020-03348-x/pdf'), '10.1007/s11192-020-03348-x');
  assert.equal(S.doiOf('https://ornek.org/a?doi=10.1111/jsr.12345'), '', 'sorgu dizgesi sayılmaz');
  assert.equal(S.doiOf('https://ornek.org/10.12/x'), '', 'kısa önek');
  assert.equal(S.doiOf('bozuk adres 10.1111/jsr.12345'), '', 'adres değil');
  const a = S.apa({ title: 'Sleep', url: 'https://onlinelibrary.wiley.com/doi/full/10.1111/jsr.12345', site: 'onlinelibrary.wiley.com', date: '2021' }, 'en', 'December 2, 2026');
  assert.ok(a.endsWith(' https://doi.org/10.1111/jsr.12345'), a);
  const b = S.apa({ title: 'Cell', url: 'https://doi.org/10.1016/j.cell.2020.01.001', site: 'doi.org', date: '2020' }, 'tr', '2 Aralık 2026');
  assert.equal((b.match(/https:\/\/doi\.org\//g) || []).length, 1, 'doi.org adresi yinelenmez: ' + b);
  const c = S.apa({ title: 'Blog', url: 'https://blog1.com/a', site: 'blog1.com', date: '' }, 'tr', '2 Aralık 2026', ); assert.ok(!/doi\.org/.test(c), 'DOI uydurulmaz');
  assert.ok(!/yazar|author/i.test(a.replace(/Sleep/, '')), 'yazar alanı uydurulmaz');
});
test('L3 istemci: kaynakKur yalnız geçerli DOI\'yi ve yalnız adresi olan web kaynağında saklar; kkDoi kayıtlı DOI\'yi önce kullanır', () => {
  const W = { tur: 'web', url: 'https://onlinelibrary.wiley.com/doi/full/10.1111/jsr.12345', baslik: 'Sleep', site: 'onlinelibrary.wiley.com', n: 1 };
  assert.equal(C.kaynakKur([], [Object.assign({ doi: '10.1111/jsr.12345' }, W)]).kaynaklar[0].doi, '10.1111/jsr.12345');
  assert.ok(!('doi' in C.kaynakKur([], [Object.assign({ doi: 'uydurma' }, W)]).kaynaklar[0]), 'geçersiz DOI yazılmaz');
  assert.ok(!('doi' in C.kaynakKur([], [{ tur: 'belge', ref: 'b1', baslik: 'Not', doi: '10.1111/jsr.12345' }]).kaynaklar[0]), 'adressiz kaynakta DOI yok');
  assert.ok(!('doi' in C.kaynakKur([], [Object.assign({}, W)]).kaynaklar[0]), 'DOI gelmediyse alan hiç yok');
  const kk = new Function('arr', INK.match(/  var KK_DOI = [^\n]+/)[0] + '\n' + cut(INK, '  var kkDoi = function', '  var KK_ANSIK') + ';return kkDoi;')(arr);
  assert.equal(kk({ doi: '10.5555/abc.1', url: 'https://ornek.org/x', parca: [{ metin: 'bkz. 10.9999/baska' }] }), '10.5555/abc.1');
  assert.equal(kk({ doi: 'bozuk', url: 'https://ornek.org/x' }), null);
});

/* ------------------------------ M: mutasyonlar (kural kalkınca testler yakalar) ------------------------------ */
test('M kural kaldırılırsa yakalanır: kullanıcı verisi kodu, karışık sayı, model_belirsiz, akademik öncelik, adres dışı DOI', () => {
  const m1 = istemci(degis(INK, "if (det.kod === 'kanit_yok' && idKullanici(r.text, UV)) det = { durum: null, kod: 'kullanici_verisi', kullanilan: [] };", ''));
  assert.equal(plan(m1, [{ metin: 'Dönüşüm oranı %18,5 oldu.' }], KULLANICI)[0].kod, 'kanit_yok', 'M1');
  const m2 = istemci(degis(INK, 'return C.every(function (o) {', 'return C.some(function (o) {'));
  assert.equal(plan(m2, [{ metin: 'Gelir 240 bin USD, pazar 9800 bin USD.' }], KULLANICI)[0].kod, 'kullanici_verisi', 'M2: "some" karışık satırı kullanıcı verisi yapar (asıl kod yapmaz)');
  const m3 = istemci(degis(INK, "return { durum: 'unverified', kod: 'model_belirsiz', kullanilan: [] };", "return { durum: 'unverified', kod: 'bekci', kullanilan: [] };"));
  const sid = 'w' + C.kyHash('k1'), mt = 'Satışlar 2023 yılında 120 ton oldu.', sec = { parcalar: [{ sid, pid: 'p' + C.kyHash(sid + '|' + mt), metin: mt }], tam: true };
  assert.equal(m3.idBekci('Satışlar 120 ton.', sec, { karar: 'unverified', kanit: [] }).kod, 'bekci', 'M3');
  const s4 = sunucu(degis(SRV_JS.replace(/aday\.sort\(\(a, b\) => b\.onem - a\.onem \|\| /, 'aday.sort((a, b) => '), 'x.birincil || x.onem ? "yuksek"', 'x.birincil ? "yuksek"'));
  assert.ok(!butceSec(s4).tutulan.includes(3), 'M4: öncelik sırası kalkınca akademik kaynak elenir');
  const s6 = sunucu(degis(SRV_JS, '|| !!doiOf(s.url)) && ilgi > 0 ? 1 : 0', '|| !!doiOf(s.url)) ? 1 : 0'));
  assert.ok(butceSec(s6).tutulan.includes(4), 'M6: ilgi şartı kalkınca konu dışı .edu öne geçer');
  const s5 = sunucu(SRV_JS.replace('const m = p.match(/(?:^|\\/)(10\\.', 'p = String(url); const m = p.match(/(10\\.'));
  assert.notEqual(s5.doiOf('https://ornek.org/a?doi=10.1111/jsr.12345'), '', 'M5: adresin tamamından okuyunca sorgu dizgesi DOI olur');
});

summary();
