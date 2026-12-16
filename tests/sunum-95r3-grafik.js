/* ==========================================================================
   ACADEX — #95-R3 §3 (X02) grafik anlam bütünlüğü + §4 konuşmacı notu ↔ asetat + §5.3 iki KPI dengesi (tests/sunum-95r3-grafik.js)  (08.12.2026)

   Gerçek v94 PPTX grafik verisi (Desktop'taki teslim PPTX'lerinden okundu, ppt/charts/chart*.xml):
     - Makale asetat 7: bar, ["Gözlem Verisi","Değişken Sayısı"] = [181691, 135] "adet" → biri örneklem, öteki sütun sayısı.
     - Medical asetat 8: ["50% Prevalence","1% Prevalence"] = [95, 16.1], seri adı "Impact of Disease Prevalence on Predictive Accuracy (%)";
       asetat metni değerlerin "positive predictive values" olduğunu söylüyor → karşılaştırılabilir çift, eksik olan ölçüt adı.
     - Güneş asetat 8: ["Toplam Tasarruf","Güneş Enerjisi Payı"] = [15, 5.4] "milyar dolar" → toplam ile başka toplamın payı.
   Yalnız başlık değiştirmek kapanış değildir: karşılaştırılamayan kategoriler (grafik istenmediyse) tabloya geçer (kayıpsız), ölçüt adı eksen başlığına
   yazılır (değer/etiket aynı). İki KPI: v94 Makale 8 ve R2 belge 5'te iki paralel ölçümün biri kutuda büyük, öteki düz satırdı (liste çeşidi 6). Ağ/model yok.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); return src.replace(a, b); };
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
/* sunum-81-not.js ile aynı dilim düzeneği (#68…#81-R1 blokları) */
const kur = (ink) => {
  const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n', ink).replace('  var ICERIK = ', '') + '\n}')();
  const TEKNIK = Function('return ' + cut('  var TEKNIK = {', '\n  };\n', ink).replace('  var TEKNIK = ', '') + '\n}')();
  const G = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', cut('  var PAL = [', '  /* Karşılaştırma matrisi', ink) + ';return {chartVals};')(arr, txt, (t) => t, (c) => c, '#2F6BFF');
  const titleOf = new Function(cut('  var titleOf = function (s) {', '  var fitThumbs', ink) + ';return titleOf;')();
  const ND0 = cut('  /* ---------- #79 L-11 NOT', '  /* #81-R1 not son */', ink);
  return new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut('  var QA_KRITIK = ', ' };\n', ink) + ' };\n' +
    cut('  var hataTuru = function (e) {', '  var outlineNo = 0', ink) + cut('  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */', ink) + cut('  /* #71 (Phase 15) GRAFİK', '  /* #71 son */', ink) +
    cut('  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */', ink) + cut('  var YK_P1 = {', '  var ykBtn = null;', ink) + ND0 +
    ';var FQ_BOLUM_AD=' + cut('  var FQ_BOLUM_AD = ', ' };\n', ink).replace('  var FQ_BOLUM_AD = ', '') + ' };' +
    ';return {ak2Bulgu,grAnlam,vgIstek,ntBulgu};')(arr, ICERIK, titleOf, G.chartVals, () => ({}), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
};
const K = kur(INK);
const CN = new Function('arr', INK.match(/  var chartNum = function[^\n]+/)[0] + INK.match(/  var chartVals = function[^\n]+/)[0] + INK.match(/  var chartSay = function[^\n]+/)[0] + ';return { chartNum, chartSay };')(arr);
const FR = cut('  var CH_ILERI = ', '  var chartSVG = ', INK) + cut('  var fromResearch = function (d) {', '  /* akıllı düzen:', INK);
const frKur = (g) => new Function('arr', 'txt', 'chartNum', 'chartSay', 'grAnlam', 'vgIstek', FR + ';return fromResearch;')(arr, txt, CN.chartNum, CN.chartSay, g, K.vgIstek);
const fromResearch = frKur(K.grAnlam);
const ak2 = (slides, lang = 'tr') => { const b = []; K.ak2Bulgu({ lang, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, b); return b; };
const grafSl = (t, labels, vals, unit, metin, name) => ({ id: 'g', lay: 'chart', notes: '', els: [{ id: 'h', type: 'h', text: t }, { id: 'c', type: 'chart', chart: Object.assign({ labels, data: vals, unit }, name ? { name } : {}) }, { id: 'u', type: 'ul', text: metin || '' }] });
const MAK = { title: 'Deneysel Sonuçlar ve Veri Sunum Biçimleri', kind: 'chart', bullets: ['Görselleştirme: Araştırma sonuçlarının tablolar ve grafikler aracılığıyla sunulması zorunludur [4]'], notes: 'Örnek veri seti çok sayıda gözlem içerir.', chart: { type: 'bar', labels: ['Gözlem Verisi', 'Değişken Sayısı'], values: [181691, 135], unit: 'adet' }, src: [4], plan: { id: 'p7', amac: 'kanit', istenen: 'chart', tur: 'chart' } };
const MED = { title: 'Impact of Disease Prevalence on Predictive Accuracy', kind: 'chart', bullets: ['Prevalence shift: Applying a 95% sensitive and 95% specific test yields vastly different positive predictive values as prevalence changes [1]'], notes: 'n', chart: { type: 'bar', labels: ['50% Prevalence', '1% Prevalence'], values: [95, 16.1], unit: '%' }, src: [1], plan: { id: 'p8', tur: 'chart' } };
const GUN = { title: 'Yenilenebilir Enerji Yatırımlarının Ekonomik Etkileri', kind: 'chart', bullets: ['Doğalgaz tasarrufu: Güneş ve rüzgar üretimi 15 milyar dolar tasarruf sağlamıştır [2]'], notes: 'n', chart: { type: 'bar', labels: ['Toplam Tasarruf', 'Güneş Enerjisi Payı'], values: [15, 5.4], unit: 'milyar dolar' }, src: [2], plan: { id: 'p8', tur: 'chart' } };
const deste = (...s) => ({ title: 'T', slides: s.map((x) => JSON.parse(JSON.stringify(x))) });

test('G1 grAnlam: gerçek v94 grafik verisinin sınıfı (gözlem↔değişken, toplam↔pay kavram; Medical karşılaştırılabilir, adı eksik) ve karşı örnekler', () => {
  const g = (c, t, m, en) => K.grAnlam(c, t, m, en);
  assert.deepEqual([g(MAK.chart, MAK.title, MAK.bullets[0]).tur, g(MAK.chart, MAK.title, '').neden], ['kavram', 'gozlem_degisken']);
  assert.deepEqual([g(GUN.chart).tur, g(GUN.chart).neden], ['kavram', 'toplam_pay']);
  /* #95-R3-FINAL §6: karar SAYIYA değil ölçüm türüne (etikete) bağlı — gerçek v94 değeri 135 değişken (Öğrenci Paneli4.pdf s.6–7); değerler değişse de sınıf aynı, aynı türden iki sayım temiz */
  for (const v of [[181691, 135], [500, 12], [40, 41], [7, 7000]]) assert.equal(g({ ...MAK.chart, values: v, series: undefined }, MAK.title, '').neden, 'gozlem_degisken', 'değer ' + v);
  assert.equal(g({ type: 'bar', labels: ['Eğitim seti gözlemi', 'Test seti gözlemi'], values: [181691, 135], unit: 'adet' }, 'Veri bölünmesi', '').tur, 'ok', 'aynı türden iki gözlem sayımı karşılaştırılabilir');
  const m = g(MED.chart, MED.title, MED.bullets[0], true); assert.deepEqual([m.tur, m.olcut], ['adsiz', 'Positive predictive value'], 'Medical: tek ölçüt adı asetat metninden');
  assert.equal(g(MED.chart, 'PPV by prevalence', MED.bullets[0], true).tur, 'ok', 'ölçüt başlıkta adlandırılmışsa temiz');
  assert.equal(g(MED.chart, MED.title, 'Sensitivity and positive predictive value both change', true).tur, 'ok', 'iki ölçüt adı: güvenli ad yok, bulgu yok (tahmin edilmez)');
  assert.equal(g({ labels: ['2022', '2023', '2024'], values: [10, 12, 15], unit: 'milyar TL' }, 'Gelir', 'Gelir yükseldi').tur, 'ok', 'gerçekten karşılaştırılabilir seri');
  assert.equal(g({ labels: ['Model A doğruluk', 'Model B doğruluk'], values: [91, 88], unit: '%' }, 'Doğruluk', '').tur, 'ok', 'iki modelin aynı ölçütü karşılaştırılabilir');
  assert.equal(g({ labels: ['Kurulu güç (GW)', 'Yıllık üretim (TWh)'], values: [19.8, 31] }).neden, 'birim', 'güç ↔ enerji tek eksende');
  assert.equal(g({ labels: ['Model doğruluğu', 'Gözlem sayısı'], values: [0.91, 1200] }).neden, 'sonuc_sayim', 'deneysel sonuç ↔ sayım');
  assert.equal(g({ labels: ['Kurulu kapasite', '2030 hedefi'], values: [19.8, 53] }).neden, 'durum', 'farklı dönem/durum (kurulu ↔ hedef)');
  assert.equal(g({ labels: ['a', 'b'], series: [{ ad: 'x', data: [1, 2] }, { ad: 'y', data: [3, 4] }] }).tur, 'ok', 'çok seri #71-R1 kbBulgu’da');
});
test('G2 QA: Makale ve karışık ölçü VISUAL_DATA_MISMATCH; Medical METRIC_MISLABELED + güvenli yük (fix.ak olcut); karşılaştırılabilir seri temiz; Güneş bulgusu tek kez', () => {
  let b = ak2([grafSl(MAK.title, MAK.chart.labels, MAK.chart.values, 'adet', MAK.bullets[0])]); assert.ok(b.some((z) => z.code === 'VISUAL_DATA_MISMATCH' && /gözlem sayısı ile değişken/.test(z.why)), JSON.stringify(b));
  b = ak2([grafSl(MED.title, MED.chart.labels, MED.chart.values, '%', MED.bullets[0])], 'en'); const mm = b.filter((z) => z.code === 'METRIC_MISLABELED');
  assert.equal(mm.length, 1, JSON.stringify(b)); assert.deepEqual(mm[0].fix, { ak: 'olcut', el: 'c', olcut: 'Positive predictive value' });
  b = ak2([grafSl('Gelir', ['2022', '2023'], [10, 12], 'milyar TL', 'Gelir 2023’te 12 milyar TL oldu (2022: 10).')]); assert.deepEqual(b.map((z) => z.code), []);
  b = ak2([grafSl(GUN.title, GUN.chart.labels, GUN.chart.values, 'milyar dolar', '2019–2023 tasarrufu')]); assert.equal(b.filter((z) => z.code === 'VISUAL_DATA_MISMATCH').length, 1, 'eski kural ile yeni kural aynı bulguyu iki kez yazmaz');
  const o = ak2([Object.assign(grafSl(MED.title, MED.chart.labels, MED.chart.values, '%', MED.bullets[0]), {})], 'en');
  const s2 = grafSl(MED.title, MED.chart.labels, MED.chart.values, '%', MED.bullets[0]); s2.els[1].chart.olcut = 'Positive predictive value'; assert.deepEqual(ak2([s2], 'en').filter((z) => z.code === 'METRIC_MISLABELED'), [], 'onarım sonrası (eksende ölçüt) bulgu kapanır');
  assert.ok(o.length);
});
test('G3 önleme fromResearch: istenmemiş anlamsız grafik → kayıpsız tablo (etiket, değer, birim, köken, plan kimliği; plan.neden grafik_anlam); grafik istendiyse grafik kalır; Medical grafiği kalır ve ölçüt eksene yazılır; karşılaştırılabilir seri değişmez', () => {
  let r = fromResearch(deste(MAK)); let s = r.items[0];
  assert.equal(s.k, 'table'); assert.deepEqual(s.data.headers, ['Kalem', 'Değer (adet)']); assert.deepEqual(s.data.rows, [['Gözlem Verisi', '181691'], ['Değişken Sayısı', '135']]);
  assert.deepEqual([s.plan.id, s.plan.tur, s.plan.neden, s.grDon], ['p7', 'table', 'grafik_anlam', 'gozlem_degisken']); assert.equal(s.b.length, 1, 'çıkarım maddesi kalır');
  s = fromResearch(deste(GUN)).items[0]; assert.equal(s.k, 'table'); assert.deepEqual(s.data.rows, [['Toplam Tasarruf', '15'], ['Güneş Enerjisi Payı', '5.4']]);
  s = fromResearch(deste(MAK), { not: 'Deneysel sonuçları bir grafikle göster.' }).items[0]; assert.equal(s.k, 'chart', 'kullanıcı grafik istedi: grafik kalır (QA söyler)');
  s = fromResearch(deste(MED)).items[0]; assert.equal(s.k, 'chart'); assert.equal(s.data.olcut, 'Pozitif prediktif değer'.length && s.data.olcut, 'ölçüt eklendi'); assert.ok(/predictive|prediktif/i.test(s.data.olcut));
  assert.deepEqual(s.data.data, [95, 16.1], 'değerler aynı'); assert.deepEqual(s.data.labels, MED.chart.labels, 'etiketler aynı');
  const MED2 = JSON.parse(JSON.stringify(MED)); MED2.chart.name = 'PPV'; s = fromResearch(deste(MED2)).items[0]; assert.equal(s.data.olcut, undefined, 'model ölçütü adlandırdıysa dokunulmaz');
  const GEL = { title: 'Gelir', kind: 'chart', bullets: [], chart: { labels: ['2022', '2023'], values: [10, 12], unit: 'milyar TL' } }; s = fromResearch(deste(GEL)).items[0]; assert.equal(s.k, 'chart'); assert.equal(s.data.olcut, undefined);
});
test('G4 çizim ve PPTX ekseni aynı kaynaktan: chartSeri tek seride ölçüt + birim; chartEl ölçütü taşır; onarım yükü yalnız eksen adını yazar (değer/etiket aynı), onaysız', () => {
  const cs = new Function('arr', 'txt', 'chartVals', 'chartBirimAd', INK.match(/  var chartSeri = function[\s\S]*?\n  \/\* veri öğesine/)[0].replace(/\n  \/\* veri öğesine$/, '') + ';return chartSeri;')(arr, txt, (c) => arr(c.data), (x) => x);
  assert.equal(cs({ labels: ['a', 'b'], data: [95, 16.1], unit: '%', olcut: 'Positive predictive value' }).birim, 'Positive predictive value (%)');
  assert.equal(cs({ labels: ['a', 'b'], data: [1, 2], unit: '%' }).birim, '%', 'ölçütsüz grafik eskisi gibi');
  assert.match(INK, /valAxisTitle: CSp\.birim/); assert.match(INK, /if \(d\.olcut\) o\.olcut = txt\(d\.olcut\)\.slice\(0, 40\);/);
  const A = new Function('arr', 'txt', 'pqT', cut('  var imAkMetin = function', '  var imAtifDuz = function', INK) + ';return {imAkMetin, imAkDuz};')(arr, txt, (a) => a);
  const s = { id: 's8', notes: 'n', els: [{ id: 'c', type: 'chart', chart: { labels: ['50%', '1%'], data: [95, 16.1], unit: '%' } }] }, fx = { ak: 'olcut', el: 'c', olcut: 'Positive predictive value' };
  const am = A.imAkMetin({ slides: [s] }, s, fx); assert.equal(am.olcut, 'Positive predictive value'); assert.equal(am.grafik, s.els[0]);
  const is = A.imAkDuz({ slides: [s] }, { fix: fx, slideIndex: 0 }); assert.equal(is.onay, 0, 'tek ad, asetatın kendi metninden: onaysız'); assert.match(is.ac, /ölçüt/);
  s.els[0].chart.olcut = 'Positive predictive value'; assert.equal(A.imAkMetin({ slides: [s] }, s, fx), null, 'zaten yazılı: iş yok');
  assert.match(INK, /if \(am\.grafik\) am\.grafik\.chart\.olcut = am\.olcut; else if \(am\.not != null\)/);
});
test('G5 (§5.3) iki paralel KPI eşit ağırlık: "değer — etiket" çifti tek-cümle vurgu çeşidine girmez; ana cümle + açıklama yine girer', () => {
  const kp = new Function('arr', cut('  /* #95-R3 §5.3: maddelerin hepsi', '  var LAY = {', INK) + ';return kpiParalel;')(arr);
  assert.equal(kp(['23 — uzaktan çalışan grupta haftalık tamamlanan iş (ortalama)', '21 — ofiste çalışan grupta haftalık tamamlanan iş (ortalama) [1]']), true);
  assert.equal(kp(['181.691 — Gözlem Sayısı', '135 — Değişken Sayısı [4]']), true); assert.equal(kp(['%17,5 — getiri', '%12 — enflasyon']), true); assert.equal(kp(['$4.2M: revenue', '$1.1M: profit']), true);
  assert.equal(kp(['Uzaktan çalışma verimliliği artırdı.', 'Etki küçük ama anlamlıdır [1]']), false, 'ana fikir + açıklama: vurgu çeşidi kalır');
  assert.equal(kp(['23 — uzaktan çalışan grupta', 'Etki küçük ama anlamlıdır']), false); assert.equal(kp(['2020 yılında başladı']), false, 'tek madde');
  const v6 = cut('      /* 6 · tek cümle:', '      /* 7 · kolonlar:', INK); assert.match(v6, /\|\| \(typeof kpiParalel === 'function' && kpiParalel\(b\)\)\) return null;/);
});
const ntS = (t, govde, not, lay = 'list') => ({ id: 's' + Math.random().toString(36).slice(2, 7), lay, notes: not, els: [{ id: 'h', type: 'h', text: t }, { id: 'u', type: 'ul', text: govde }] });
const nt = (slides, lang = 'tr') => { const b = []; K.ntBulgu({ lang, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, b); return b; };
const REF = { id: 'r', lay: 'refs', notes: '', els: [{ id: 'h', type: 'h', text: 'Kaynakça' }] };
test('N1 (§4 R04) gövde "Rusya hariç tüm Avrupa", not "tüm Avrupa": kapsam genişlemesi → NOTES_SLIDE_MISMATCH + güvenli yük (not gövdenin ifadesine döner, onaysız); not istisnayı söylüyorsa temiz; EN aynı', () => {
  let b = nt([ntS('Rönesans’ın yayılışı', 'Rönesans 16. yüzyılda Rusya hariç tüm Avrupa’ya yayıldı [3]', 'Rönesans hareketi zamanla tüm Avrupa’ya yayılmıştır. Floransa bu sürecin merkeziydi.'), REF]);
  assert.equal(b.length, 1, JSON.stringify(b)); assert.deepEqual([b[0].code, b[0].fix.ak, b[0].fix.cumle, b[0].fix.yeni, b[0].fix.onay], ['NOTES_SLIDE_MISMATCH', 'not', 'Rönesans hareketi zamanla tüm Avrupa’ya yayılmıştır.', 'Rönesans hareketi zamanla Rusya hariç tüm Avrupa’ya yayılmıştır.', 0]);
  assert.deepEqual(nt([ntS('Rönesans’ın yayılışı', 'Rönesans Rusya hariç tüm Avrupa’ya yayıldı [3]', 'Rönesans, Rusya hariç tüm Avrupa’ya yayılmıştır; Floransa merkezdi.'), REF]), []);
  b = nt([ntS('Spread', 'The Renaissance reached all of Europe except Russia [3]', 'Over two centuries the movement reached all of Europe. Florence remained its centre.'), REF], 'en');
  assert.equal(b[0] && b[0].fix.yeni, 'Over two centuries the movement reached all of Europe except Russia.');
  assert.deepEqual(nt([ntS('Spread', 'The Renaissance reached all of Europe [3]', 'Over two centuries the movement reached all of Europe.'), REF], 'en'), [], 'gövdede istisna yoksa bulgu yok');
});
test('N2 (§4 G12) yanlış sonraki asetat: sıradaki kaynakça → geçiş cümlesi düşer (onaysız); sıradaki başka içerik → başlığıyla yeniden yazılır; doğru geçiş temiz; sayılı cümleye yük yok', () => {
  const son = (not) => ntS('Sonuç', 'Güneş ve depolama yatırımları enerji bağımsızlığını destekler [2]', not);
  let b = nt([son('Yatırımlar dışa bağımlılığı azaltır. Bir sonraki slaytta mevcut kurulu güç verilerini inceleyeceğiz.'), REF]);
  assert.deepEqual([b.length, b[0].fix.ak, b[0].fix.yeni, b[0].fix.cumle], [1, 'not', '', 'Bir sonraki slaytta mevcut kurulu güç verilerini inceleyeceğiz.'], JSON.stringify(b));
  b = nt([son('Yatırımlar dışa bağımlılığı azaltır. Bir sonraki slaytta mevcut kurulu güç verilerini inceleyeceğiz.'), ntS('Batarya maliyetleri', 'Lityum iyon paket fiyatları düştü [4]', 'n')]);
  assert.equal(b[0].fix.yeni, 'Sıradaki slaytta “Batarya maliyetleri” ele alınıyor.');
  assert.deepEqual(nt([son('Yatırımlar dışa bağımlılığı azaltır. Bir sonraki slaytta mevcut kurulu güç verilerini inceleyeceğiz.'), ntS('Mevcut kurulu güç', 'Kurulu güneş gücü 19,8 GW [1]', 'n')]), [], 'doğru geçiş');
  assert.deepEqual(nt([ntS('Deneysel sonuçlar', 'Sonuçlar tablo ve grafikle sunulur [4]', 'Görselleştirme bulguları anlaşılır kılar. Şimdi bu sonuçların ortaya koyduğu temel bulguları ele alacağız.'), ntS('Temel Bulgular', '181.691 gözlem', 'n')]), [], 'v94 Makale 7 → 8 geçişi doğru');
  b = nt([son('Bir sonraki slaytta 52 TWh üretimin kurulu güç karşılığını göreceğiz.'), REF]); assert.equal(b.length, 1); assert.equal(b[0].fix, undefined, 'sayılı cümle silinmez: bulgu elle');
  /* yerel not şablonu: "Ardından …" madde sayımıdır, "Bir cümleyle sıradaki slayta bağla." konuşmacıya yönergedir; ikisi de geçiş vaadi değil
     (önce otomatik onarım her şablon notunu yeniden yazıyor, görsel denetim/kayıt testlerini bozuyordu) */
  assert.deepEqual(nt([ntS('Hedefler', 'Pay iki katına çıkar', '“Hedefler” konusunu anlatıyorum. İlk olarak payı artırmak. Ardından kârlılığı korumak. Bir cümleyle sıradaki slayta bağla.'), ntS('Bütçe', 'Pazarlama 40', 'n')]), [], 'şablon notu');
  assert.deepEqual(nt([ntS('Goals', 'Double the share', 'Now let me walk you through “Goals”. First, grow share. Next, protect margins. Link to the next slide in one sentence.'), ntS('Budget', 'Marketing 40', 'n')], 'en'), [], 'EN şablon notu');
  assert.deepEqual(nt([son('Ana mesaj: yatırım\nSıradaki: Kaynakça'), REF]), [], 'koç notu yapısal asetatı adıyla anıyor: doğru geçiş');
  assert.deepEqual(nt([son('Key message: investment\nNext: Kaynakça'), REF], 'en'), [], 'EN koç notu');
  assert.match(INK, /EN \? ' Link to the next slide in one sentence\.' : ' Bir cümleyle sıradaki slayta bağla\.'/, 'EN destede yönerge İngilizce');
});
test('N2b (MASTER V3 F4 RAG canlı) cümle içindeki konum anlamlı "sırada" geçiş değildir: MRR notu temiz; cümle başındaki "Sırada …"/"Şimdi sırada …" yine geçiş; eski düzenli ifade gerçek notu bozar (mutasyon)', () => {
  const OLC = ntS('Getirme ve Üretim Kalite Değerlendirme Ölçütleri', 'Recall@k: ilgili belgelerin ilk k sonuçta bulunma oranı\nMRR: ilk ilgili belgenin sırasının tersi\nFaithfulness: yanıtın bağlama sadakati [2, 5, 7]',
    'RAG sistemlerinin başarısı hem getirme hem de üretim aşamalarında ayrı ölçütlerle değerlendirilir. Recall@k ilgili belgelerin kaçının çekildiğini ölçerken, Ortalama Karşılıklı Sıra yani MRR doğru bilginin kaçıncı sırada geldiğini inceler. Sadakat yani faithfulness metriği ise üretilen metnin getirilen bağlama ne kadar bağlı kaldığını doğrular. Şimdi geleneksel RAG ile gelişmiş Self-RAG yaklaşımlarını karşılaştıralım.');
  const SELF = ntS('Geleneksel RAG ve Self-RAG Mimarileri', 'Sabit getirme\nİsteğe bağlı getirme [7]', 'n');
  assert.deepEqual(nt([OLC, SELF]), [], 'gerçek RAG notu (6. asetat): bilgi cümlesi geçiş sayılmaz');
  assert.deepEqual(nt([ntS('Sıralama', 'Türkiye kurulu güçte ilk sırada [1]', 'Türkiye bu sıralamada ilk sırada yer alıyor ve maliyet verileri düşüyor.'), ntS('Kurulu güç', 'Kurulu güç 19,8 GW [1]', 'n')]), [], 'cümle içi "ilk sırada"');
  const KG = ntS('Kurulu güç', 'Kurulu güç 19,8 GW [1]', 'n');
  let b = nt([ntS('Sonuç', 'Güneş yatırımları [2]', 'Yatırımlar artıyor. Sırada maliyet verilerini inceleyeceğiz.'), KG]); assert.equal(b.length, 1, 'cümle başı "Sırada …" yine geçiş'); assert.equal(b[0].fix.yeni, 'Sıradaki slaytta “Kurulu güç” ele alınıyor.');
  b = nt([ntS('Sonuç', 'Güneş yatırımları [2]', 'Yatırımlar artıyor. Şimdi sırada maliyet verilerini inceleyeceğiz.'), KG]); assert.equal(b.length, 1, '"Şimdi sırada …" yine geçiş');
  const ESKI = "|(?:^|[^\\p{L}])(?:sırada(?:ki)?|next,?\\s+we|we\\s+will\\s+(?:now\\s+)?(?:turn|move|look))(?!\\p{L})/iu;";
  const YENI = INK.match(/\|\^\\s\*\(\?:\(\?:şimdi\|artık\|ve\|now\)\\s\+\)\?sırada\(\?:ki\)\?\(\?!\\p\{L\}\)\|\(\?:\^\|\[\^\\p\{L\}\]\)\(\?:next,\?\\s\+we\|we\\s\+will\\s\+\(\?:now\\s\+\)\?\(\?:turn\|move\|look\)\)\(\?!\\p\{L\}\)\/iu;/);
  assert.ok(YENI, 'yeni dal kaynakta');
  /* MASTER V3 FIX-05: ikinci katman ntBilgi (asetatın kendi içeriğini anlatan not cümlesi geçiş değildir) de bu notu korur. Mutasyon NT_SONRA katmanını tek başına
     sınamak için ikinci katmanı da kapatır; yalnız eski ifade geri gelirse not FIX-05 sayesinde yine temiz kalır (iki katman). */
  const ATLA = "        if (ntBilgi(s, C[k], '')) continue;";
  const KM = kur(degis(degis(INK, YENI[0], ESKI), ATLA, '')); const bm = []; KM.ntBulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, OLC, SELF] }, bm);
  assert.equal(bm.length, 1, 'eski ifade (ikinci katman kapalı): MRR cümlesi yanlış geçiş sanılır (canlıda teslim öncesi onarım bunu siliyordu)'); assert.match(bm[0].fix.cumle, /kaçıncı sırada/);
  const K2 = kur(degis(INK, YENI[0], ESKI)), b2 = []; K2.ntBulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, OLC, SELF] }, b2); assert.deepEqual(b2, [], 'FIX-05 ntBilgi tek başına da korur');
});
test('N3 (§4) not niteliği: öğretici not temiz; asetata değmeyen uzun dolgu (≥40 sözcük) NOTES_SLIDE_MISMATCH (yük yok → koç notu onayla); kısa genel not ve sayıyı tekrarlayan not dolgu sayılmaz', () => {
  const ppv = 'PPV = TP / (TP + FP); prevalans düşünce PPV düşer [1]';
  assert.deepEqual(nt([ntS('Pozitif prediktif değer', ppv, 'Pozitif prediktif değer, pozitif sonuç alan kişinin gerçekten hasta olma olasılığıdır. Prevalans düştükçe yanlış pozitiflerin payı büyür; bu yüzden aynı test tarama topluluğunda daha düşük PPV verir. Paydaki gerçek pozitifler sabit kalırken paydadaki yanlış pozitifler artar.'), REF]), []);
  const dolgu = 'Bu bölümde ele aldığımız konular günümüz dünyasında giderek daha fazla önem kazanmaktadır. Katılımcıların bu noktaları dikkatle değerlendirmesi, ileride karşılaşacakları durumlarda doğru kararlar vermelerine yardımcı olacaktır. Herkesin kendi deneyimlerini paylaşması tartışmayı zenginleştirir ve öğrenmeyi kalıcı kılar, bu nedenle sorularınızı çekinmeden iletebilirsiniz.';
  let b = nt([ntS('Pozitif prediktif değer', ppv, dolgu), REF]); assert.equal(b.length, 1, JSON.stringify(b)); assert.equal(b[0].fix, undefined);
  assert.deepEqual(nt([ntS('Pozitif prediktif değer', ppv, 'Kısa bir hatırlatma.'), REF]), [], 'kısa not bu kuralın konusu değil (NOTES_SHORT ayrı)');
  assert.deepEqual(nt([ntS('Tasarruf', 'Tasarruf 15 milyar dolar [2]', dolgu + ' Toplam 15 milyar dolar.'), REF]), [], 'asetatın sayısını taşıyan not dolgu sayılmaz');
});
test('N4 (§4) yük uygulanır: imAkMetin not cümlesini değiştirir/çıkarır; zaten düzeltilmişse iş yok; Medical matris yönü akBulgu yükü (sunum-95-istek R2-7b) değişmedi', () => {
  const A = new Function('arr', 'txt', 'pqT', cut('  var imAkMetin = function', '  var imAtifDuz = function', INK) + ';return {imAkMetin, imAkDuz};')(arr, txt, (a) => a);
  const s = { id: 's', notes: 'Yatırımlar bağımlılığı azaltır. Bir sonraki slaytta kurulu güç verilerini inceleyeceğiz.', els: [] }, fx = { ak: 'not', cumle: 'Bir sonraki slaytta kurulu güç verilerini inceleyeceğiz.', yeni: '', onay: 0 };
  assert.equal(A.imAkMetin({ slides: [s] }, s, fx).not, 'Yatırımlar bağımlılığı azaltır.'); assert.equal(A.imAkDuz({ slides: [s] }, { fix: fx, slideIndex: 0 }).onay, 0);
  s.notes = 'Yatırımlar bağımlılığı azaltır.'; assert.equal(A.imAkMetin({ slides: [s] }, s, fx), null);
  assert.match(INK, /if \(typeof ntBulgu === 'function'\) ntBulgu\(d, out\.bulgu\);/);
});
test('G6 mutasyonlar ısırır', () => {
  const K6 = kur(degis(INK, "if (!NT_SONRA.test(C[k]) || NT_YONERGE.test(C[k])) continue;", "if (!NT_SONRA.test(C[k])) continue;")); assert.equal(((b) => (K6.ntBulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, ntS('Hedefler', 'Pay iki katına çıkar', 'Payı artırmak. Bir cümleyle sıradaki slayta bağla.'), ntS('Bütçe', 'Pazarlama 40', 'n')] }, b), b))([]).length, 1, 'yönerge ayrımı kalkınca şablon notu onarılır');
  const K2 = kur(degis(INK, "    if (goz && deg) return K('gozlem_degisken'", "    if (false) return K('gozlem_degisken'")); assert.equal(K2.grAnlam(MAK.chart, MAK.title, '').tur, 'ok', 'gözlem/değişken kuralı kalkınca Makale grafiği geçer');
  const K3 = kur(degis(INK, "if (var1.length !== 1) return { tur: 'ok' };", '')); assert.notEqual(K3.grAnlam(MED.chart, MED.title, 'Sensitivity and positive predictive value both change', true).tur, 'ok', 'tek ölçüt şartı kalkınca belirsiz ad uydurulur');
  const fr0 = frKur(() => ({ tur: 'ok' })); assert.equal(fr0(deste(MAK)).items[0].k, 'chart', 'önleme kalkınca anlamsız grafik basılır');
  const K4 = kur(degis(INK, "if (cu) kap = { cumle: cu,", "if (false) kap = { cumle: cu,")); assert.deepEqual(((b) => (K4.ntBulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, ntS('Yayılış', 'Rönesans Rusya hariç tüm Avrupa’ya yayıldı', 'Rönesans tüm Avrupa’ya yayılmıştır. Floransa merkezdi.'), REF] }, b), b))([]), [], 'kapsam kuralı kalkınca R04 geçer');
  const K5 = kur(degis(INK, "        if (ort > 0) continue;", "        if (true) continue;")); assert.deepEqual(((b) => (K5.ntBulgu({ lang: 'tr', slides: [{ id: 'k', lay: 'cover', els: [] }, ntS('Sonuç', 'Güneş yatırımları', 'Bir sonraki slaytta mevcut kurulu güç verilerini inceleyeceğiz.'), REF] }, b), b))([]), [], 'geçiş kuralı kalkınca G12 geçer');
  const kp0 = new Function('arr', degis(cut('  /* #95-R3 §5.3: maddelerin hepsi', '  var LAY = {', INK), 'return b.length >= 2 &&', 'return false &&') + ';return kpiParalel;')(arr); assert.equal(kp0(['23 — a b', '21 — c d']), false);
});
summary();
