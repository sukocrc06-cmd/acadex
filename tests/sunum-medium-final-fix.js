/* ==========================================================================
   ACADEX — MEDIUM FINAL FIX (tests/sunum-medium-final-fix.js)

   NEDEN VAR (21.12.2026): MEDIUM CLOSURE D kabulünde z04 ("please do not add any explanation under the chart, leave it exactly as it is") önizleme sundu ve uygulandı:
   eski koruma, yasağı PEKİŞTİREN ifadeleri tek tek sayılan kalıplarla tanıyordu; "leave it EXACTLY as it is" gibi küçük bir ek kalıbı bozunca cümlecik "ayrıntılı içerik" sayılıp koruma
   kapanıyordu. Kök: pekiştirme cümleciği olumlu bir eylem DEĞİLDİR. Şimdi komut cümleciklere bölünür ve her cümlecik genel kurallarla sınıflanır:
     YASAK (olumsuzlanmış düzenleme eylemi) · KORUMA (olduğu gibi kalsın / leave it as is / hepsi kalsın ...: yasağı pekiştirir, geçersiz kılmaz) · İZİN (olumlu düzenleme isteği)
     · "-meden / without -ing" kısıtı. İZİN yoksa saf yasak: dokunulmaz (önizleme, uygulama, hak, sağlayıcı yok). İZİN varsa yalnız izinli cümlecik işlenir; yasaklanan eylem hiç yorumlanmaz.
   NE SINAMAZ: gerçek Chrome sohbeti (kabul düzeneği `tests/_ac5-surucu.js` ile, depo dışı), kabul kümesi cümleleri (mühürlü, burada KULLANILMAZ).
   Çalıştırma:  node tests/sunum-medium-final-fix.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = readSource('js/acadex-ink.js');
const arr = (x) => (Array.isArray(x) ? x : []);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const yukle = (src) => new Function('arr', 'var onYazi = function () { return true; }; var X = function (t) { return t; };' + cut(src, '  var ID_KAT = ', '\n') + '\n' + cut(src, '  var idKat = function', '  var ID_AY ') + cut(src, '  var ID_KISA = ', '\n') + '\n' + cut(src, '  var cleanB = function', '\n') + '\n' +
  cut(src, '  var sdN = function', '  var sdAyni') + cut(src, '  var SD_BOL_EK', '  var sdYerel = function') + cut(src, '  var AC_ORD = ', '  var acSay = function') + cut(src, '  var SD_IS = [', '  var SD_ACIKLA') + cut(src, '  var AC5_NIYET = ', '  var AC5_DISLA') + cut(src, '  var AC5_YASAK_OLUMLU', '  var ac5Rota = function') +
  '; return { ac5Olumsuz: ac5Olumsuz, ac5Yasak: ac5Yasak, idKat: idKat };')(arr);
const A = yukle(INK);
const oz = (ham) => A.ac5Olumsuz(ham);
const yasak = (ham) => { const r = oz(ham); return !!(r && r.yasak); };
const izin = (ham) => { const r = oz(ham); return r && r.izin != null ? r.izin : null; };

test('F1 saf yasak + pekiştirme (TR+EN): dokunulmaz; pekiştirme ifadesinin biçimi önemli değil', () => {
  ['Grafiğe açıklama ekleme, olduğu gibi kalsın.', 'Bu tabloyu değiştirme, mevcut hâlini koru.', 'Hiçbir maddeyi silme, hepsi kalsın.', "Don't change the chart, keep it as it is.", 'Leave everything unchanged.',
    'please do not add any explanation under the chart, leave it exactly as it is', 'please do not add any explanation under the chart, leave it precisely the way it is', 'Do not touch the table, keep it just as it is please',
    'Altına bir şey yazma, aynen dursun.', 'Slayta dokunmayın, bu hâliyle kalsın.', 'Değiştirme.', 'Veriyi değiştirme', 'Lütfen hiçbir şeyi değiştirmeyin.', 'Hiçbir değişiklik istemiyorum.', "Don't touch anything.", 'No changes please.', 'I want it untouched.',
    'Keep everything exactly as it is, no changes needed.', "Don't edit the table and don't change the title.", 'Stop changing the chart.', 'Never delete the bullets; keep them all.', 'Please leave this slide as is.', 'Nothing should change on this slide', 'Bunu olduğu gibi bırakın.']
    .forEach((c) => assert.equal(yasak(c), true, c));
});
test('F2 karma komut: yasaklanan eylem yorumlanmaz, yalnız izinli cümlecik işlenir (ayrı yasak/izin)', () => {
  assert.equal(izin('Başlığı değiştirme ama maddeleri kısalt'), 'maddeleri kısalt');
  assert.equal(izin("Don't touch the title, shorten the bullets"), 'shorten the bullets');
  assert.equal(izin('Sadece grafiği büyüt, tabloya dokunma'), 'grafiği büyüt');
  assert.equal(izin('Leave the table alone and add a caption to the chart'), 'add a caption to the chart');
  assert.equal(izin('Grafiği olduğu gibi bırak ve altına açıklama yaz'), 'altına açıklama yaz');
  assert.equal(izin('Grafiği değiştirme ama açıklamasını kısalt.'), 'açıklamasını kısalt');
  assert.equal(izin("Don't modify the numbers, improve readability."), 'improve readability');
  assert.equal(izin('Metni değiştirmeden şemayı büyüt.'), 'şemayı büyüt');
  assert.equal(izin('Enlarge the diagram without changing the text'), 'Enlarge the diagram');
  assert.equal(izin('Hiçbir veriyi değiştirmeden grafiğin altına açıklama ekle'), 'grafiğin altına açıklama ekle');
  assert.equal(izin('Tabloyu silme, yalnız başlığını değiştir.'), 'başlığını değiştir');
  ['Başlığı değiştirme ama maddeleri kısalt', 'Metni değiştirmeden şemayı büyüt.', 'Avoid editing the numbers, add a caption'].forEach((c) => assert.equal(yasak(c), false, 'karma saf yasak değil: ' + c));
});
test('F3 yanlış ret yok: olumsuz sözcük içerse de normal komutlar, sorular ve alıntılı metin etkilenmez', () => {
  ['Daha okunur yap', 'Bu maddeyi sil', 'Add a caption under the chart', 'Make the text bigger', '4. slayt neden zayıf?', 'I like the layout, can you shorten the text?', 'Tabloda boş hücre var, doldur',
    'Please keep the numbers and make the table readable', 'Dont forget to add a caption', 'Do not hesitate to add a caption', 'I am stopping by to ask why it looks like this', 'What does stopping power mean', 'keep it short', 'Sunumu bozmadan ilerle',
    'sayılara dokunmadan okunur yap', 'make it readable without changing the numbers', "don't change the data, just explain the chart", 'açıklama ekle ama verileri değiştirme', 'the table is not readable at all, make the text bigger']
    .forEach((c) => assert.equal(yasak(c), false, 'saf yasak olmamalı: ' + c));
  assert.equal(oz('Bu slayt neden değişmedi? Değiştirme demedim ki'), null, 'soru işareti: olumsuz komut değil');
  assert.equal(A.ac5Yasak('sunumu bozmadan ilerle'), false);
});
test('F4 ondalık sayı ve sıra sayısı cümleyi bölmez; kısıt tek başına komutu yasak yapmaz', () => {
  assert.equal(izin('Grafikteki 3.5 değerini değiştirme, açıklama ekle'), 'açıklama ekle');
  assert.equal(izin('4. slayt neden zayıf, henüz değiştirme'), '4. slayt neden zayıf');
  assert.equal(izin('Tabloyu bozmadan 3. sütunu sil'), '3. sütunu sil');
  assert.equal(oz('Sunumu bozmadan ilerle'), null);
});
test('F5 bağlantı: yasak komut sdIlerle başında tek yerde reddedilir; sdAnla çözümlemesi izinli metni yönlendirir (yasaklanan eylem niyet olmaz)', () => {
  assert.equal(INK.split("if (A.yasak && !A.onceki && !A.hk) return sdBilgi(").length, 2, 'sdIlerle koruması tek yerde');
  const ilk = cut(INK, '  var sdAnla = function (ham, d, B, S) {', "    if (SD_ACIKLA.test(kq)) A.acikla = 1;");
  assert.ok(/ac5Olumsuz\(hQ, hQ !== String\(ham\)\)/.test(ilk), 'çözümleme alıntıyı ayrıştırır, alıntı varsa yeniden yazmaz');
  assert.ok(/if \(oz && oz\.izin != null\) ham = oz\.izin;/.test(ilk), 'yalnız izinli cümlecik niyete gider');
  assert.ok(/A\.yasak = 0; HK\.zorla = null/.test(INK), 'profil düğmesi işi yasak sayılmaz');
});
test('F6 mutasyon: yasak tanıma ya da izin ayrımı bozulursa davranış yeniden bozulur', () => {
  const z04 = 'please do not add any explanation under the chart, leave it exactly as it is', kor = 'Hiçbir maddeyi silme, hepsi kalsın.';
  const m1 = yukle(INK.replace("var AC5_OZ_YASAK_EN = new RegExp(", "var AC5_OZ_YASAK_EN = /$^/; var AC5_OZ_YASAK_EN_X = new RegExp("));
  assert.equal(m1.ac5Yasak(z04), false, 'İngilizce yasak tanınmazsa koruma kapanır (z04 yeniden önizleme sunar)'); assert.equal(A.ac5Yasak(z04), true);
  const m2 = yukle(INK.replace("    if (AC5_OZ_YASAK_TR.test(k)", "    if (ac5OzIzin(k)) return ['i', s, m];\n    if (AC5_OZ_YASAK_TR.test(k)"));
  assert.equal(m2.ac5Yasak(kor), false, 'izin yasaktan önce sınanırsa "silme" olumlu eylem sanılır (saf yasak karma görünür)'); assert.equal(A.ac5Yasak(kor), true);
  const m3 = yukle(INK.replace("if (!y && !ko && (!md || !izin.length)) return null;", "if (!y && !ko && !md) return null;"));
  assert.equal(!!(m3.ac5Olumsuz('Sunumu bozmadan ilerle') || {}).yasak, true, 'kısıt tek başına komutu yasak yapar (yanlış ret)'); assert.equal(A.ac5Olumsuz('Sunumu bozmadan ilerle'), null);
});
summary();
