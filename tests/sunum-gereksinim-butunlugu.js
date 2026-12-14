'use strict';
/* v1.0 GEREKSİNİM BÜTÜNLÜĞÜ (14.12.2026) — Paket A. KANIT TÜRÜ: yerel saf işlev çağrıları (işleyici kaynağından dilimlenen B96 katmanı); sağlayıcı/Tavily çağrısı YOK.
   Gerçek akademik başarı kanıtı DEĞİLDİR. Kentsel Isı Adası istemi gerçek kabulün birebir istemidir (bilinen regresyon konusu); öteki istemler FARKLI alan/dil/ifadedir. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const derle = (s) => ts.transpileModule(s, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0); const j = s.indexOf(b, i + a.length); assert.ok(j > i); return s.slice(i, j); };
const B96 = new Function(derle(cut(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const gr = (talimat, dil, n) => { const v = B96.verilenAl(talimat); return B96.gereksinim('x', v.kalan, dil || 'en', n || 12, () => (n || 12) - 4); };

const KENTSEL = 'Üniversite düzeyinde akademik bir sunum hazırla. Yüzey ısı adası ile atmosferik ısı adası arasındaki farkı açıkla. Albedo, evapotranspirasyon, yapı yoğunluğu, antropojenik ısı ve gece-gündüz farklılıklarını anlat. Uydu verileri ile meteorolojik istasyon ölçümlerinin avantaj ve sınırlamalarını karşılaştır. Yeşil çatılar, serin çatılar, kentsel ağaçlandırma ve geçirgen yüzeylerin etkilerini değerlendir. Kaynaklı bir karşılaştırma tablosu, süreç diyagramı, araştırma bulguları, sınırlamalar, konuşmacı notları ve kaynakça ekle.';

test('GB1 Kentsel (gerçek istem): ayrı bir konuyu (uydu/istasyon) karşılaştıran cümlenin avantaj/sınırlama boyutu 6 fiziksel bileşene yayılmaz', () => {
  const g = gr(KENTSEL, 'tr', 13); assert.equal(g.bilesen.length, 6); assert.deepEqual(g.boyut, []);
});
test('GB2 farklı alan/dil karşı örnekleri: boyut yalnız bileşene bağlı cümleden gelir', () => {
  assert.deepEqual(gr('Explain the causes of the French Revolution, the Terror and the Directory. Compare the strengths and weaknesses of primary sources such as pamphlets and memoirs.').boyut, []);
  assert.deepEqual(gr('Explain TCP, UDP and QUIC. Evaluate the advantages of fiber versus copper cabling.').boyut, []);
  assert.deepEqual(gr('Sözleşme, haksız fiil ve sebepsiz zenginleşmeyi açıkla. Bunların avantajlarını ve sınırlamalarını değerlendir.', 'tr').boyut, ['avantaj', 'dezavantaj']);
  assert.deepEqual(gr('Explain mitosis, meiosis and binary fission. For each process cover limitations and applications.').boyut.sort(), ['dezavantaj', 'kullanim']);
  assert.deepEqual(gr('Explain SVM, KNN and PCA. Compare the advantages of SVM and KNN.').boyut, ['avantaj']);
});
test('GB3 mevcut sözleşme korunur: bileşen listesinden sonraki özellik cümlesi ve "Cover their …" boyut verir', () => {
  assert.deepEqual(gr('Explain SVM, KNN and K-Means. Cover their advantages and limitations.', 'en', 8).boyut, ['avantaj', 'dezavantaj']);
  assert.deepEqual(gr('Denetimli ve denetimsiz öğrenmeyi, SVM ve KNN algoritmalarını incele. Karşılaştırmalı tablolar kullan.', 'tr', 8).boyut, []);
});


/* =============================== Paket B · görünür hesap ve formül =============================== */
const kopya = (x) => JSON.parse(JSON.stringify(x));
const MED = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-gereksinim-medical.json'), 'utf8'));
const tut = (not, ham, srcs, dil, n) => { const bp = B96.hazirla('x', not, dil || 'en', n || 14, 10, srcs, ''); return B96.isleOrtak(kopya(ham), bp, srcs).iz; };
const SRC_M = [{ id: 1, title: 'Diagnostic accuracy', text: 'Sensitivity = TP / (TP + FN). Specificity = TN / (TN + FP). PPV = TP / (TP + FP). NPV = TN / (TN + FN).' }];
const NOT_M = 'Sensitivity, specificity, PPV ve NPV formüllerini değişken açıklamalarıyla birlikte anlat. PPV ve NPV için çözülmüş sayısal örnekler ver.';
test('GB4 Medical-2 (gerçek yazım): doğru çözülmüş PPV/NPV örneği "hesap_asetati_yok" sayılmaz; yalnız formül istenen Sens/Spec görünür formülle kapsanır', () => {
  const iz = tut(NOT_M, MED.ham, SRC_M); assert.equal(iz.eksikN, 0, JSON.stringify(iz.eksik)); const t = Object.fromEntries(iz.gorunur.map((g) => [g.olcu, g.tur]));
  assert.equal(t.PPV, 'hesap_dogru'); assert.equal(t.NPV, 'hesap_dogru'); assert.equal(t.Sensitivity, 'formul_var');
});
test('GB5 yanlış görünür hesap eksik kalır ve ayrı adlanır; hiç örnek yoksa eski neden; PPV/NPV için örnek istenmişse yalnız formül yetmez', () => {
  const yanlis = kopya(MED.ham); yanlis.slides.forEach((s) => { s.bullets = (s.bullets || []).map((b) => b.replace('= 35.8%', '= 45.8%')); });
  let iz = tut(NOT_M, yanlis, SRC_M); assert.deepEqual(iz.eksik.map((x) => x.neden + ':' + x.olcu), ['gorunur_hesap_yanlis:PPV']);
  const yok = kopya(MED.ham); yok.slides.forEach((s) => { s.bullets = (s.bullets || []).filter((b) => !/calculation example/.test(b)); });
  iz = tut(NOT_M, yok, SRC_M); assert.deepEqual(iz.eksik.map((x) => x.neden + ':' + x.olcu).sort(), ['hesap_asetati_yok:NPV', 'hesap_asetati_yok:PPV']);
});
test('GB6 farklı alan/dil/biçim: finans oranı (binlik ayraç, "x" işareti değil), Türkçe ondalık virgül; sonuç gösterilen basamağa göre sınanır', () => {
  const SRC = [{ id: 1, title: 'Liquidity', text: 'Current ratio = current assets / current liabilities. Debt ratio = total debt / total assets.' }];
  const NOT = 'Calculate the current ratio and the debt ratio with worked examples.';
  const ham = (b) => ({ title: 'x', plan: [], slides: [{ title: 'Ratios', kind: 'list', src: [1], bullets: b }] });
  let iz = tut(NOT, ham(['Current ratio example: 200,000 / 100,000 = 2.', 'Debt ratio example: 45,000 / 150,000 = 30%.']), SRC, 'en', 10); assert.equal(iz.eksikN, 0, JSON.stringify(iz.eksik));
  iz = tut(NOT, ham(['Current ratio example: 200,000 / 100,000 = 3.', 'Debt ratio example: 45,000 / 150,000 = 30%.']), SRC, 'en', 10); assert.deepEqual(iz.eksik.map((x) => x.neden + ':' + x.olcu), ['gorunur_hesap_yanlis:Current ratio']);
  const SRT = [{ id: 1, title: 'Oran', text: 'Verim = ürün / girdi.' }];
  iz = tut('Verim için sayısal örnek ver.', { title: 'x', plan: [], slides: [{ title: 'Verim', kind: 'list', src: [1], bullets: ['Verim örneği: 45 / 60 = %75,0.'] }] }, SRT, 'tr', 10); assert.equal(iz.eksikN, 0, JSON.stringify(iz.eksik));
});

/* =============================== Paket F · kesilen anlam yanıtı ve dizi içinde tekrarlanan anahtar =============================== */
const F = new Function(derle(cut(SRV, 'const aiKismiR = ', 'const aiTamam = ')) + derle(cut(SRV, 'const jsonOnar = ', 'const yazimTamam')) + '; return { aiKismiR, jsonCoz };')();
test('GF1 kesilen anlam yanıtı: yalnız tamamlanmış kararlar alınır; kesik öğe ve yanıtlanmayanlar alınmaz; dize içi ayraç/kaçış bozmaz; öğe yoksa null', () => {
  const tam = '{"r":[{"k":"s1.b0","v":"ok","why":"var"},{"k":"s1.b1","v":"unsupported","why":"kaynakta } ve \\" işareti yok","fix":"x"},{"k":"s2.b0","v":"ok","why":"ke';
  const r = F.aiKismiR(tam); assert.deepEqual(r.r.map((x) => x.k + ':' + x.v), ['s1.b0:ok', 's1.b1:unsupported']); assert.match(r.r[1].why, /\} ve "/);
  assert.equal(F.aiKismiR('{"r":[{"k":"s1.b0","v":"o'), null); assert.equal(F.aiKismiR('düz metin'), null); assert.equal(F.aiKismiR('{"r":[]}'), null);
  assert.equal(F.aiKismiR('{"r":[{"k":"a","v":"ok"},{"k":"b",,}]}').r.length, 1, 'bozuk öğeden sonrası alınmaz');
});
test('GF2 kaynak sözleşmesi: kısmi onarım yalnız anlam görevinde ve yalnız MAX_TOKENS + tamam durumunda; denetlenmeyen iddia kapıda "kısmi" kalır', () => {
  assert.equal((SRV.match(/aiKismiR\(r\.metin\)/g) || []).length, 1); assert.ok(/gorev === "anlam" && r\.durum === "tamam" && r\.finish === "MAX_TOKENS"/.test(SRV));
  assert.ok(/if \(\(meaning as any\)\.tamam && meaning\.checked < claims\.length\) kapi\.denetim = "kismi"/.test(SRV));
});
test('GF3 dizi içinde tekrarlanan anahtar ("rows": [[a], "rows": [[b]]]) onarılır; farklı alan/biçimlerde; geçerli JSON ve değerler değişmez; dizi dışı anahtar hatası onarılmaz', () => {
  const m = (t) => F.jsonCoz(t);
  const a = m('{"title":"x","slides":[{"title":"A","table":{"headers":["k","a","b"],"rows":[["1","u","v"], "rows": [["2","w","z"], "rows": [["3","p","q"]]]},"notes":"n"}]}');
  assert.deepEqual(a.slides[0].table.rows, [['1', 'u', 'v'], ['2', 'w', 'z'], ['3', 'p', 'q']]); assert.equal(a.slides[0].notes, 'n');
  const b = m('{"slides":[{"title":"B","bullets":["a", "bullets": ["b"], "c"]}]}'); assert.ok(b === null || Array.isArray(b.slides), 'tek düzey anahtar: ya onarılır ya reddedilir, çökmez');
  const g = '{"slides":[{"title":"C","bullets":["x: y","z"]}]}'; assert.deepEqual(m(g), JSON.parse(g));
  assert.equal(m('{"slides":[{"title":"D" "x": 1}]}'), null);
});
summary();
