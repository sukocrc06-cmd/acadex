/* ==========================================================================
   ACADEX — v1.0 AKADEMİK KAPSAM · BÖLÜM YOKLUĞU ≠ EKSİK AÇIKLAMA ≠ DİL FARKI (tests/sunum-akademik-kalite.js)

   Davranış testleri (sunucu B96 dilimi + istemci dilimi, ağ/model yok). Konuya/alana özel istisna yok: her kural farklı alan ve dilde karşı örnekle sınanır.
   Çalıştırma:  node tests/sunum-akademik-kalite.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const B96 = (() => { const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a); return new Function(derle(SRV.slice(a, b)) + '; return B96;')(); })();
const dilim = (a, b) => { const i = INK.indexOf(a), j = INK.indexOf(b, i); assert.ok(i > 0 && j > i, 'dilim: ' + a.slice(0, 40)); return INK.slice(i, j); };
const IST = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + dilim('  var gerekGovde = function (k) {', '  var syDusenMetin = function') + '; return { gerekEksikAd: gerekEksikAd, gerekDegerle: gerekDegerle };')();
const ad = (konu, talimat, dil) => B96.hazirla(konu, talimat, dil || 'tr', 14, 11, [], '').G.bilesen.map((b) => b.ad);
const deste = (asetatlar, dusen) => ({ yol: { dusen: dusen.map((d) => (typeof d === 'string' ? { id: null, t: d, neden: 'bos', gerek: 1 } : d)) }, slides: asetatlar.map((a) => ({ els: [{ type: 'h', text: a.t }].concat(a.ul ? [{ type: 'ul', text: a.ul.join('\n') }] : []), notes: '' })) });

test('A1 bileşen adı hâl ekinden ve ortak baş sözcükten arındırılır (üç alan, Türkçe; adın kendisi bozulmaz)', () => {
  const ml = ad('Makine öğrenmesi', 'Denetimli ve denetimsiz öğrenme, doğrusal regresyon ve yapay sinir ağlarını açıkla.');
  assert.ok(ml.includes('Denetimli öğrenme') && ml.includes('denetimsiz öğrenme') && ml.some((x) => /^yapay sinir ağları$/i.test(x)), JSON.stringify(ml));
  assert.ok(!ml.includes('Denetimli'), 'ortak baş sözcük tek başına bileşen olmaz');
  const epi = ad('Epidemiyoloji', 'Kohort çalışması, vaka-kontrol çalışması ve kesitsel araştırmanın çalışma mantığını açıkla.');
  assert.ok(epi.includes('kesitsel araştırma') && !epi.some((x) => /araştırmanın$/.test(x)), JSON.stringify(epi));
  const eko = ad('Ekonomi', 'Enflasyonun, işsizliğin ve faiz oranlarının makroekonomik etkilerini açıkla.');
  assert.ok(eko.length >= 2, JSON.stringify(eko));
});
test('A2 karşı örnek: ortak başı olmayan kardeş olmayan adlar bölünmez; belirsiz çıplak ek (insülin, penisilin) kök bozulmaz', () => {
  const k = ad('Farmakoloji', 'İnsülin ve penisilin etki mekanizmalarını açıkla.');
  assert.ok(k.some((x) => /insülin/.test(x.toLocaleLowerCase('tr'))) && !k.some((x) => /insül$|penisil$/i.test(x)), JSON.stringify(k));
  const m = ad('Makine öğrenmesi', 'K-Means ve yapay sinir ağlarını açıkla.');
  assert.ok(m.some((x) => /K-Means/i.test(x)) && m.some((x) => /sinir/i.test(x)), JSON.stringify(m));
});
test('A3 kısa anış: uzun ad başlıkta kısaltılırsa ("Periyodik … sistemi" ↔ "Periyodik sistem") karşılanmış sayılır; ilk kök başka bileşenle ortaksa sayılmaz', () => {
  const talimat = 'Ekonomik sipariş miktarı, periyodik gözden geçirme sistemi ve tam zamanında üretim çalışma mantığını açıkla.';
  const G = B96.hazirla('Stok', talimat, 'tr', 14, 11, [], '').G;
  const kisa = [{ title: 'Periyodik Sistem', bullets: ['Periyodik sistem belirli aralıklarla sayım yapar ve sipariş verir.', 'Sistem her dönem sonunda stok seviyesini sayar ve hedef düzeye tamamlar.'] }];
  assert.ok(!B96.gerekEksik(G, kisa).includes('periyodik gözden geçirme sistemi'), 'kısa anış karşılar');
  const G2 = B96.hazirla('Stok', 'Periyodik gözden geçirme sistemi ve periyodik envanter sayım sistemi çalışma mantığını açıkla.', 'tr', 14, 11, [], '').G;
  const e2 = B96.gerekEksik(G2, kisa);
  assert.ok(e2.length >= 1, 'iki ad aynı ilk kökü paylaşıyorsa kısa anış hangisini karşıladığını söyleyemez: ' + JSON.stringify(e2));
});
test('A4 başlıktaki boyut işareti ("… Kullanım Alanları") yalnız bu bileşeni anan asetatın maddelerini o boyut için sayar; kapsam kullanıcı kısıtının dışına taşmaz', () => {
  const G = B96.hazirla('Stok', 'Periyodik gözden geçirme sistemi ve tam zamanında üretim yaklaşımlarının kullanım alanlarını açıkla.', 'tr', 14, 11, [], '').G;
  const sl = [{ title: 'Periyodik Gözden Geçirme Sistemi Kullanım Alanları', bullets: ['Perakende rafı gibi sık satılan çok sayıda ürünün toplu siparişinde kullanılır, çünkü tedarikçi ziyareti tek seferde yapılır.'] }, { title: 'Tam Zamanında Üretim', bullets: ['Tam zamanında üretim talep geldikçe üretim yapar.'] }];
  const e = B96.gerekEksik(G, sl);
  assert.ok(!e.includes('periyodik gözden geçirme sistemi'), 'başlıktaki boyut işareti maddeye geçer: ' + JSON.stringify([...e]) + JSON.stringify([...(e.boyut || [])]));
  assert.ok(e.includes('tam zamanında üretim'), 'öteki bileşenin kullanım boyutu başka asetatın başlığından sayılmaz');
});
test('A5 deste dilindeki karşılık (alias, model req çıktısı): istek Türkçe, deste İngilizce — karşılık destede varsa bileşen karşılanır; çakışan alias reddedilir', () => {
  const G = B96.hazirla('Epidemiology', 'Kohort çalışması ve vaka-kontrol çalışması çalışma mantığını açıkla.', 'en', 14, 11, [], '').G;
  const sl = [{ title: 'Cohort studies', bullets: ['A cohort study follows an exposed and an unexposed group forward in time to compare outcome incidence.', 'Exposure is measured at baseline and participants are followed until outcomes occur.'] }, { title: 'Case-control studies', bullets: ['A case-control study compares past exposure between people with the disease and matched controls.', 'Controls are sampled from the same source population as the cases.'] }];
  assert.equal(B96.gerekEksik(G, sl).length, 2, 'alias yok: ad eşleşmez (bölüm kaybı değil, dil farkı: kapı "dil" der)');
  G.bilesen[0].alias = 'cohort studies'; G.bilesen[1].alias = 'case-control studies';
  assert.equal(B96.gerekEksik(G, sl).length, 0, 'alias var: karşılanır');
  assert.equal(B96.istekDil(G), 'tr'); assert.equal(B96.istekDil({ talimat: 'Explain cohort studies and case-control studies.' }), 'en');
});
test('A6 istemci üç ayrı durum: gerçek bölüm yokluğu (eksik) ≠ bileşen var ama boyut/içerik eksik (boyut) ≠ dil farkı (dil); eski gerekEksikAd hepsini sayar', () => {
  const d = deste([{ t: 'Giriş', ul: ['Konuya giriş.'] }, { t: 'Kohort çalışması', ul: ['Kohort çalışması izleme tabanlıdır.'] }], [
    { id: null, t: 'vaka-kontrol çalışması', neden: 'bos', gerek: 1 }, { id: null, t: 'kohort çalışması', neden: 'desteksiz', gerek: 1, boyut: ['avantaj'] }, { id: null, t: 'kesitsel çalışma', neden: 'dil', gerek: 1 }]);
  const R = IST.gerekDegerle(d);
  assert.deepEqual(R.eksik, ['vaka-kontrol çalışması']); assert.deepEqual(R.boyut.map((x) => x.ad), ['kohort çalışması']); assert.deepEqual(R.dil, ['kesitsel çalışma']);
  assert.deepEqual(R.boyut[0].eksik, ['avantaj']); assert.equal(IST.gerekEksikAd(d).length, 3);
  /* aynı bileşen başlığı destede VARSA ve boyutu yoksa bölüm kaybı değildir */
  const d2 = deste([{ t: 'Vaka-kontrol çalışması', ul: ['Vaka-kontrol çalışması hastalıklı ve sağlıklı kişileri geçmiş maruziyet açısından karşılaştırır.'] }], [{ id: null, t: 'vaka-kontrol çalışması', neden: 'bos', gerek: 1, boyut: ['avantaj'] }]);
  const R2 = IST.gerekDegerle(d2); assert.deepEqual(R2.eksik, []); assert.equal(R2.boyut.length, 1);
});
test('A7 bölüm kaybı kodu yalnız gerçek yokluk için: istemci SECTION_DROPPED yalnız `eksik`ten, eksik açıklama REQUIRED_DIMENSION_MISSING (uyarı), dil farkı REQUEST_LANGUAGE_UNVERIFIED (uyarı)', () => {
  assert.match(INK, /code: 'SECTION_DROPPED', severity: ICERIK\.SECTION_DROPPED\[0\][^}]*eksikAd: gEks\.slice\(0, 8\)/);
  assert.match(INK, /REQUIRED_DIMENSION_MISSING: \['warning'/); assert.match(INK, /REQUEST_LANGUAGE_UNVERIFIED: \['warning'/);
  assert.match(INK, /var YK_P1 = \{ REQUIRED_DIMENSION_MISSING: 1, REQUEST_LANGUAGE_UNVERIFIED: 1/, 'ikisi de yayın kapısında "inceleme gerekli" (gizlenmez)');
});
test('A8 yazım istemi planı bileşen adını, çalışma mantığı boyutunu ve kullanıcı yasağını taşır (kimlik tek başına değil)', () => {
  const G = B96.hazirla('Stok', 'Ekonomik sipariş miktarı ve tam zamanında üretim çalışma mantığını açıkla. JIT için ayrı avantaj ve sınırlama bölümü oluşturma.', 'tr', 14, 11, [], '').G;
  const P = B96.gerekPlan(G, { harita: [] });
  assert.ok(P.gereksinim.every((g) => g.ad && g.rid), 'ad + kimlik'); assert.ok(P.gereksinim.some((g) => g.calisma === 1), 'çalışma mantığı boyutu');
  assert.ok(Array.isArray(P.yasak) && P.yasak.length === 1 && /ayrı avantaj/.test(P.yasak[0].metin), 'yasak planda');
  assert.match(SRV, /USER PROHIBITIONS \(write none of this/); assert.match(SRV, /title or name each requirement by its quoted name in the deck language/);
});
test('A9 model alias çıktısı kapalı kümeyle doğrulanır: uzun/biçimsiz/ad ile aynı alias reddedilir; istek ve olgu sayılmaz', () => {
  assert.match(SRV, /const alias = \(\(\) => \{ const a = String\(r\?\.alias/);
  assert.match(SRV, /aliasOk = \(b0: any\) => !!r\.alias && !b0\.alias && !G\.bilesen\.some/);
});
test('A10 model destekli req çıktısı yoksa eksiksiz çıkarım iddiası yok: sunucu gerekModelsiz yazar, istemci kapıda ve son QA kapsamında "tam çıkarım" demez (kesik: niyet:gereksinim)', () => {
  assert.match(SRV, /if \(!b96\.G\.modelReq && \(b96\.G\.bilesen \|\| \[\]\)\.length >= 2\) \(engine as any\)\.kapi\.gerekModelsiz = 1/);
  assert.match(INK, /deck\.yol\.kapi\.gerekModelsiz = 1/); assert.match(INK, /\+d\.yol\.kapi\.gerekKesik > 0 \|\| \+d\.yol\.kapi\.gerekModelsiz > 0/);
  const G = B96.hazirla('Stok', 'Ekonomik sipariş miktarı ve tam zamanında üretim çalışma mantığını açıkla.', 'tr', 14, 11, [], '').G; assert.ok(!G.modelReq, 'model req yokken G.modelReq boş: bayrak yanar');
});

/* ---- Paket B: kullanıcı verisinden türetilmiş sayı zinciri (sunucu, saf) ---- */
const TZ = (() => { const al = (a, b) => SRV.slice(SRV.indexOf(a), SRV.indexOf(b, SRV.indexOf(a)));
  const src = al('const SAYI_RE', '/* Aynı ajans haberinin') + '\n;return { turevZincir, turevAnahtar, buildNumIndex, turevBirimler, turevKalan, turevKarar };';
  const B = al('const B96: any = (() => {', '/* #96 son */') + '\n';
  return new Function(derle(B + src.replace(/^const SAYI_RE/, 'const SAYI_RE')))(); })();
/* sunucudaki çağrının birebir eşi: işlenen kümesi = kullanıcı sayıları + önceden doğrulanmış türetilmiş sonuçlar; birimler = kullanıcı metninden + havuzdan */
const zincir = (kul, cumleler, tr = true) => { const kulIdx = new Set(TZ.buildNumIndex(kul)), girdi = TZ.turevBirimler(kul), havuz = new Map(); return cumleler.map((c) => { const r = TZ.turevZincir(c, new Set([...kulIdx, ...havuz.keys()]), tr, new Map([...girdi, ...havuz])); if (r.ok) r.sonuclar.forEach((t) => TZ.turevAnahtar([t]).forEach((x) => havuz.set(x, r.birim))); return r.ok; }); };
test('B1 türetilmiş sayı zinciri: kullanıcı girdilerinden gösterilen doğru aritmetik kaynak iddiası değildir; sonraki cümle önceki türetilmiş değeri işlenen olarak kullanabilir (üç farklı alan)', () => {
  assert.deepEqual(zincir('Yıllık talep 12.000 birim, sipariş maliyeti 150 TL, taşıma maliyeti 6 TL', ['Q = √(2 * D * Co / Cc) = √(2 * 12.000 * 150 / 6) = √600.000 = 774,60 birim', 'D / Q = 12.000 / 774,60 = 15,49']), [true, true]);
  assert.deepEqual(zincir('Yol 1.200 m, zaman 40 s.', ['v = x / t = 1.200 / 40 = 30 m/s']), [true]);
  assert.deepEqual(zincir('Revenue 480,000 and cost 360,000.', ['Margin = (480,000 - 360,000) / 480,000 = 120,000 / 480,000 = 0.25'], false), [true]);
});
test('B2 karşı örnek: yanlış aritmetik, kullanıcıdan gelmeyen işlenen ya da tek ifade muaf olmaz (gerçek hata uyarılı kalır)', () => {
  assert.deepEqual(zincir('Yol 1.200 m, zaman 40 s.', ['v = 1.200 / 40 = 35 m/s']), [false], 'yanlış aritmetik');
  assert.deepEqual(zincir('Yol 1.200 m, zaman 40 s.', ['v = 5.000 / 40 = 125 m/s']), [false], 'uydurma işlenen');
  assert.deepEqual(zincir('Yol 1.200 m, zaman 40 s.', ['Ortalama hız 30 m/s olarak bulunur.', 'v = 1.200 / 40']), [false, false], 'zincir ve sonuç yok');
  assert.deepEqual(zincir('Yol 1.200 m, zaman 40 s.', ['v = 1.200 / 40 = 30 m/s', 'v2 = 30 * 7.500 = 225.000']), [true, false], 'ikinci cümlede uydurma işlenen');
});
test('B3 uygulamada: doğrulanan zincir bullet\'ta "Kullanıcı Verisi" etiketini "hesaplandı" yapar (türetilmiş değer kullanıcının verdiği sonuç diye etiketlenmez); uyarısız kalır, sayaç kayip.turetilmis', () => {
  assert.match(SRV, /\[Kullanıcı verisinden hesaplandı\]/); assert.match(SRV, /kayip\.turetilmis\+\+/); assert.match(SRV, /etiket: 0, turetilmis: 0/);
  assert.match(SRV, /const tk = turevKarar\(b, userIdx, knownIdx, turevHavuz, girdiBirim, lang === "tr"\)/);
});

summary();
