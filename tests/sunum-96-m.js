/* ==========================================================================
   ACADEX — #96-M ORTAK MEKANİZMALARIN BELGE YOLUNDA YENİDEN KULLANIMI, İSTEMCİ (tests/sunum-96-m.js)

   NEDEN VAR (12.12.2026): gerçek makale üretimlerinde (kayıtlı iki yazım yanıtı) modelin yazdığı maddelerin bir kısmı teslim destesinde
   ne asetatta ne notta kalıyordu (KPI ve grafik asetatı maddeleri atılıyor; diyagramın nota taşınan maddeleri basımda ndOnar tarafından
   "notta dayanaksız sayı" diye siliniyordu), ve belge yazımı düşünce özet kartından deste KENDİLİĞİNDEN kuruluyordu.
   N1 nota taşıma (ekNota / tabloEkNota): uyarısız madde nota aynen (atıf işareti olmadan), uyarılı madde taşınmaz, yineleme yok, özet (ntT)
   N2 üretim hattı bağları: KPI, grafik, diyagram, diyagramın liste yedeği; basım ve kayıt ntT'yi taşır (yalnız özet, metin değil)
   N3 belge yazımı başarısız: kendiliğinden yedek yok; hata kutusu iki seçenek; taslak yalnız kullanıcı seçimiyle; kart tablosu ölçülür
   N4 belgede bulunan genel bölümler mevcut bölüm kapsamı listesine (bv.talep) katılır
   Basımdaki not bekçisi (ndBulgu c) muafiyeti: tests/sunum-93-icerik.js IC-96M. Gerçek Chrome akışı: tests/sunum-96-e2e.js S1a/S1b.
   Sunucu tarafı (şema bayrağı, belge kurgusu): tests/sunum-96-bplus.js M1–M4.
   Çalıştırma:  node tests/sunum-96-m.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = readSource('js/acadex-ink.js');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, a) => cut(src, a, '\n');
const arr = (x) => (Array.isArray(x) ? x : []);
const EK = new Function('arr', satir(ink, '  var kyHash = function') + '\n' + satir(ink, '  var ndCumle = function') + '\n' + cut(ink, '  var ekNotaSade = function', '  var cite = function') + ';return { ekNota: ekNota, ekNotaOz: ekNotaOz, tabloEkNota: tabloEkNota };')(arr);

test('N1 nota taşıma: grafik ve tablo asetatında tek açıklama satırı asetatta, uyarısız öteki maddeler notta (atıf işareti olmadan, cümle noktasıyla); uyarılı madde taşınmaz; aynı cümle iki kez eklenmez; özet metin içermez', () => {
  const s = { k: 'chart', b: ['Language skills: largest effect.', 'Academic achievement: Yielded a large effect size measuring 0.633 across 25 estimations [1].', 'Unverified claim: 9.99 everywhere [1]', 'Higher-order thinking: medium effect of 0.580 [1, 2]'], warnI: [2], pv: [[], [], [], []], notes: 'Point at the tallest bar' };
  EK.tabloEkNota(s);
  assert.deepEqual(s.b, ['Language skills: largest effect.']); assert.deepEqual(s.warnI, []);
  assert.equal(s.notes, 'Point at the tallest bar. Academic achievement: Yielded a large effect size measuring 0.633 across 25 estimations. Higher-order thinking: medium effect of 0.580.');
  assert.ok(!/9\.99/.test(s.notes), 'uyarılı (doğrulanmamış / reddedilmiş) madde nota taşınmaz');
  assert.equal(s.ntT.length, 2); s.ntT.forEach((h) => assert.match(h, /^[a-z0-9]{2,24}$/)); assert.ok(s.ntT.includes(EK.ekNotaOz('Higher-order thinking: medium effect of 0.580.')));
  const once = s.notes; assert.equal(EK.ekNota(s, ['Higher-order thinking: medium effect of 0.580 [1, 2]']), 0); assert.equal(s.notes, once, 'yineleme yok');
  const liste = { k: 'list', b: ['bir', 'iki', 'üç'], notes: 'n' }; EK.tabloEkNota(liste); assert.deepEqual(liste.b, ['bir', 'iki', 'üç']); assert.equal(liste.notes, 'n');
  const bos = { k: 'stat', b: [], notes: '' }; assert.equal(EK.ekNota(bos, ['Core objective: effect magnitudes across domains']), 1); assert.equal(bos.notes, 'Core objective: effect magnitudes across domains.');
});
test('N2 üretim hattı: KPI asetatı maddeleri KPI metnine çevrilmeden önce, grafik asetatının 4.+ maddeleri, diyagramın 2.+ maddeleri ve diyagramın liste yedeğinde bütün maddeler nota taşınır (hepsi yalnız UYARISIZ); basım ve kayıt özeti taşır', () => {
  const fr = cut(ink, "      if (k === 'stat' && st.length >= 1) {", "      else if (k === 'table'");
  assert.match(fr, /if \(k === 'stat' && st\.length >= 1\) \{ var stB = b\.filter\(function \(v, i\) \{ return wI\.indexOf\(i\) < 0; \}\);/); assert.match(fr, /if \(b\.length && typeof ekNota === 'function'\) ekNota\(s, typeof ekKur === 'function' \? ekKur\(s, stB\) : stB\);/);      /* v1.0: nesnenin söylemediği madde görünür ek, kalanı nota */
  assert.match(fr, /if \(b\.length > 3 && typeof ekNota === 'function'\) \{ var chB = b\.slice\(3\)\.filter\(function \(v, i\) \{ return wI\.indexOf\(i \+ 3\) < 0; \}\); ekNota\(s, typeof ekKur === 'function' \? ekKur\(s, chB\) : chB\); \}/);
  const dg = satir(ink, "      else if (k === 'diagram' && x.diagram && arr(x.diagram.nodes).length >= 2) {"); assert.match(dg, /ekNota\(s, typeof ekKur === 'function' \? ekKur\(s, b\.slice\(1\)\.filter\(function \(v, i\) \{ return wI\.indexOf\(i \+ 1\) < 0; \}\)\)/);
  /* Hedefli diyagram + PIPELINE CLOSURE §4: dgHazirla birden çok yerleşim adayını birlikte çizer; liste yedeği aday seçiminden sonraki satırda. Kural aynı.
     PIPELINE CLOSURE §2: numaralı adım dizisi (s.data.adim) yedekte asetatta kalır; görünür kaldığı için nota ikinci kez taşınmaz. */
  const yedek = satir(ink, '        if (svg) { s.data.svg = svg; return; } var nd = arr(s.data.dg && s.data.dg.nodes);');
  assert.match(yedek, /if \(!b0\.length && nd\.length && !s\.data\.adim && typeof ekNota === 'function'\) ekNota\(s, arr\(s\.b\)\.filter\(function \(v, i\) \{ return arr\(s\.warnI\)\.indexOf\(i\) < 0; \}\)\);/); assert.ok(yedek.indexOf('ekNota(s,') < yedek.indexOf("s.k = 'list'"), 'maddeler düğümlerle değiştirilmeden ÖNCE taşınır');
  assert.ok(ink.includes('      if (arr(s.ntT).length) sl.ntT = arr(s.ntT).slice(0, 40);'), 'basım');
  assert.ok(ink.includes("      NC.forEach(function (c) { if (typeof ekNotaOz === 'function' && tT[ekNotaOz(c)]) return; var yok = ndSay("), 'not bekçisi yalnız özeti tutan cümleyi atlar');
  assert.ok(ink.includes("nt0 = ndCumle(nt0).filter(function (c) { return !tT[ekNotaOz(c)]; }).join(' '); }\n      kbCumle(nt0).forEach(function (c) {"), 'ikinci not sayısı denetimi (ykNotSayi) de taşınan cümleyi atlar');
  const kapiAlan = new Function(cut(ink, '  var kapiAlan = function (s) {', '  var kaliciJSON') + ';return kapiAlan;')();
  assert.deepEqual(kapiAlan({ ntT: ['abc123', 'Core objective: metin sızmaz', 7, 'x'.repeat(30), 'k9z'] }), { ntT: ['abc123', 'k9z'] }); assert.deepEqual(kapiAlan({ ntT: [] }), {});
  assert.ok(ink.includes('guvW: 1 }; GA_CIZILMEZ.ntT = 1;'), 'özet çizim anahtarına girmez');
});
test('N3 belge yazımı başarısız olunca: yönetmen/yerel yedek KENDİLİĞİNDEN çalışmaz; hata kutusunda iki seçenek; taslak yalnız kullanıcının tıklamasıyla ve kurgu ekranında adıyla; kart tablosu ölçülür, sığmayan kesilmeden dışarıda kalır ve bildirilir', () => {
  const yol = cut(ink, "        var st0 = o.taslak ? ", '        return st0\n');
  assert.match(yol, /var st0 = o\.taslak \? \(plotMeta\.yolYedek = 1, plotMeta\.taslak = 1, viaDir\(\)\)/, 'özet kartı yolu yalnız o.taslak ile');
  assert.match(yol, /return arHata\(e\)\.then\(function \(g\) \{ return Object\.assign\(g \|\| \{ hata: hataTuru\(e\) \}, \{ kart: 1 \}\); \}\);/); assert.equal(yol.split('viaDir()').length, 3, 'viaDir yalnız taslak seçiminde ve kısa kart dalında (hata dalında değil)');
  const hg = cut(ink, '    var hataGoster = function (neden, ek) {', '    Promise.resolve(p).then(function (o) {');
  assert.match(hg, /data-pl-retry="">tekrar dene<\/button> <button type="button" class="sx-lnk" data-pl-taslak="">özet kartından taslak oluştur<\/button>/); assert.match(hg, /kanıt denetimi yapılmaz ve dosya TASLAK olarak iner/);
  assert.ok(ink.includes("    else if (b.hasAttribute('data-pl-taslak')) showStrips(makeOutline(Object.assign({}, plotSon, { taslak: true })));"), 'tıklama → taslak');
  assert.ok(ink.includes("if (plotMeta.taslak) extra.push('özet kartından taslak (senin seçiminle): kanıt denetimi yapılmadı, içerik özgün belgeyle karşılaştırılmadı; dosya TASLAK olarak iner');") || /plotMeta\.taslak[^\n]{0,80}özet kartından taslak \(senin seçiminle\): kanıt denetimi yapılmadı/.test(ink), 'kurgu ekranı söyler');
  assert.match(ink, /if \(\(o\.researched && plotMeta\.via === 'docstory'\) \|\| plotMeta\.via === 'local'\) v\.forEach\(function \(x\) \{ x\.kartEk = 1; \}\);/);
  const ks = cut(ink, '  var kartSigar = function (s, pm) {', '  var KINDS = ['); assert.match(ks, /fitTablo\(e, sl\); return !\(measureH\(e, sl\) > e\.h \+ 3\);/); assert.ok(!/fitSlide\(/.test(ks), 'fitSlide sayısı sözleşmesi (5) korunur');
  assert.match(ink, /kartSigmayan/); assert.match(ink, /tablo asetata sığmadığı için eklenmedi \(kesilmedi\)/); assert.match(ink, /kartKesik: Math\.max\(0, arr\(x\.rows\)\.length - 6\)/);
  /* İngilizce arayüz karşılıkları */
  for (const t of ['özet kartından taslak oluştur', 'Belgeden sunum şu an yazılamadı']) assert.ok(ink.split(t).length >= 3, 'EN sözlüğünde: ' + t);
});
test('N4 belgede başlığı bulunan genel bölümler (sunucu belge.bolum: yalnız yöntem / sınırlılıklar) mevcut bölüm kapsamı listesine katılır; yeni denetim motoru yok; yalnız belge yolunda', () => {
  const l = satir(ink, "          if (plotMeta.via === 'docstory' && plotMeta.belge) arr(plotMeta.belge.bolum).forEach(");
  assert.match(l, /var g = \(k === 'yöntem' \|\| k === 'sınırl'\) && SA_BOLUM\.filter\(function \(x\) \{ return x\[0\] === k; \}\)\[0\]; if \(g\) g\.forEach\(function \(w\) \{ if \(bv\.talep\.indexOf\(w\) < 0\) bv\.talep\.push\(w\); \}\);/);
  const SA = new Function(cut(ink, '  var SA_BOLUM = ', '];\n') + '];return SA_BOLUM;')(); for (const k of ['yöntem', 'sınırl']) assert.equal(SA.filter((x) => x[0] === k).length, 1, k + ' grubu SA_BOLUM içinde ilk kök');
  assert.ok(!/chen|cheung/i.test(l));
});
summary();
