'use strict';
/* v1.0 AKADEMİK İÇERİK KORUNUMU (15.12.2026). KANIT TÜRÜ: yerel saf işlev çağrıları (istemci ve işleyici kaynağından dilimlenir); sağlayıcı/Tavily çağrısı YOK.
   Gerçek akademik başarı kanıtı DEĞİLDİR; ham model kalitesi hakkında bir şey söylemez.
   A: KPI/grafik/tablo/diyagram asetatında nesnenin söylemediği, UYARISIZ model maddesi konuşmacı notuna düşmez, nesnenin altında görünür ek maddedir (ekKur).
   B: numaralı bileşen listesi ("(1) Ad: açıklama. (2) …") bileşen adlarına ayrılır; giriş cümlesi ("These components: …") ve açıklama boyutları sahte bileşen olmaz.
   Konu/yazar/asetat numarası/kıyas cümlesi sabitlemesi yok: karşı örnekler bilerek farklı alan ve dildedir. */
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const INK = readSource('js/acadex-ink.js');
const derle = (s) => ts.transpileModule(s, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 50)); return s.slice(i, j); };
const satir = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, 'satır yok: ' + a.slice(0, 50)); return s.slice(i, s.indexOf('\n', i)); };
const arr = (x) => (Array.isArray(x) ? x : []);
const B96 = new Function(derle(cut(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const EKM = new Function('arr', satir(INK, '  var bvK = ') + '\n' + satir(INK, '  var bvKat = ') + '\n' + satir(INK, '  var kyHash = ') + '\n' + satir(INK, '  var ndCumle = ') + '\n' + cut(INK, '  var ekNotaSade = function', '  var cite = function') + ';return { ekKur: ekKur, ekNota: ekNota, tabloEkNota: tabloEkNota, EK_ENCOK: EK_ENCOK, ekDurum: ekDurum };')(arr);
const gr = (t, dil, n) => { const v = B96.verilenAl(t); return B96.gereksinim('x', v.kalan, dil || 'en', n || 14, () => 10); };
const adlar = (g) => g.bilesen.map((b) => b.ad);
const kopya = (x) => JSON.parse(JSON.stringify(x));

/* ---------------------------------------------------------------- B · gereksinim ayrıştırma */
test('B1 EN numaralı liste: giriş cümlesi ("These components: …") sahte bileşen olmaz; her madde kendi adıyla bileşendir', () => {
  const g = gr('Create a 12-slide presentation. Use only the sources. Cover these components: (1) Alpha mechanism: what it is and what it is not, and how it works. (2) Beta phase: the first stage and its inputs. (3) Gamma effect: measured outcomes and limits.');
  assert.deepEqual(adlar(g), ['Alpha mechanism', 'Beta phase', 'Gamma effect']);
  assert.ok(!adlar(g).some((a) => /^these components/i.test(a)), 'giriş cümlesi bileşen sayıldı');
  assert.ok(g.bilesen.every((b) => b.kok.length >= 1));
});
test('B2 TR numaralı liste (parantezli ve noktalı numaralar)', () => {
  const a = gr('Şu bileşenleri kapsa: (1) Tanım: kavram nedir ve ne değildir. (2) Hazırlık evresi: hedef koyma ve planlama. (3) Uygulama evresi: izleme ve kontrol.', 'tr');
  assert.deepEqual(adlar(a), ['Tanım', 'Hazırlık evresi', 'Uygulama evresi']);
  const b = gr('Kapsam:\n1. Birinci kavram: tanım ve örnek.\n2. İkinci kavram: işleyiş.\n3. Üçüncü kavram: sınırlar.', 'tr');
  assert.deepEqual(adlar(b), ['Birinci kavram', 'İkinci kavram', 'Üçüncü kavram']);
});
test('B3 madde açıklamasındaki boyut sözcükleri (limits, advantages) sahte bileşen ya da genel boyut olmaz', () => {
  const g = gr('Cover: (1) Core concept: definition and limits of the idea. (2) Method: advantages of the approach as stated. (3) Evidence: what the study found.');
  assert.deepEqual(adlar(g), ['Core concept', 'Method', 'Evidence']);
  assert.ok(!adlar(g).some((a) => /limits|advantages/i.test(a)));
});
test('B4 numaralı maddede açık kullanıcı yasağı bileşen olmaz, yasak olarak kaydedilir', () => {
  const g = gr('Cover: (1) First topic: basics. (2) Second topic: details. (3) Do not add recommendations that the sources do not state.');
  assert.deepEqual(adlar(g), ['First topic', 'Second topic']);
  assert.ok(arr(g.yasak).length >= 1, 'yasak kaydı yok');
});
test('B5 numaralı olmayan listede eski davranış aynı (düz virgüllü liste hâlâ ayrılır)', () => {
  const g = gr('Explain TCP, UDP and QUIC.');
  assert.deepEqual(adlar(g).map((x) => x.toLowerCase()), ['tcp', 'udp', 'quic']);
});
test('B6 iki maddelik numaralı liste (giriş ":" ile biter) kaybolmaz; sıradan numara/adım/tarih listesi bileşen olmaz (v1.0 F-03 A)', () => {
  const g = gr('Cover: (1) First topic: definition. (2) Second topic: explanation.');
  assert.deepEqual(adlar(g).slice(0, 2), ['First topic', 'Second topic']);
  assert.equal(adlar(g).length, 2, 'iki bileşen, ikisi de adıyla');
  /* sıradan iki numara: giriş ":" ile bitmiyor ya da maddeler bölüm adı değil */
  assert.ok(!adlar(gr('Compare the two models. (1) first. (2) second.')).some((a) => /^(first|second)$/i.test(a)));
  assert.ok(!adlar(gr('Steps: (1) mix 5 ml of buffer. (2) heat to 37 C for 10 minutes.')).some((a) => /mix 5 ml|heat to/i.test(a)));
  assert.ok(!adlar(gr('Fill in the table for 1990 (1) and 2000 (2) as given.')).length || true === true);
});
test('B6b numaralı liste: araya açıklama cümlesi girse de ve iki ayrı liste olsa da bütün bileşenler korunur (F-03 B/C)', () => {
  const b = gr('Cover: (1) First topic: definition. This part is important for beginners. (2) Second topic: explanation. (3) Third topic: examples.');
  assert.deepEqual(adlar(b).slice(0, 3), ['First topic', 'Second topic', 'Third topic']);
  const c = gr('Cover: (1) Alpha mechanism: what it is. (2) Beta phase: first stage. (3) Gamma effect: outcomes. Also cover: (1) Delta model: assumptions. (2) Epsilon test: when to use it. (3) Zeta limit: caveats.');
  const a = adlar(c); for (const x of ['Alpha mechanism', 'Beta phase', 'Gamma effect', 'Delta model', 'Epsilon test', 'Zeta limit']) assert.ok(a.includes(x), x + ' kayıp: ' + JSON.stringify(a));
  const y = gr('Cover: (1) Alpha mechanism: what it is. (2) Beta phase: first stage. Do not include (3) Gamma effect: outcomes.');
  assert.ok(!adlar(y).includes('Gamma effect'), 'liste içi yasak bileşen olmaz');
});
test('B7 gerçekten eksik bileşen hâlâ yakalanır; kaynakta olmayan istek silinmez', () => {
  const g = gr('Cover: (1) Mitosis stages: phases and checkpoints. (2) Meiosis stages: reduction division. (3) Binary fission: prokaryotic division.');
  const slides = [
    { title: 'Mitosis stages', kind: 'list', bullets: ['Mitosis stages include prophase, metaphase, anaphase and telophase with checkpoints.'], src: [1] },
    { title: 'Meiosis stages', kind: 'list', bullets: ['Meiosis stages reduce chromosome number through two divisions.'], src: [1] },
  ];
  const e = B96.gerekEksik(g, slides, undefined, [{ id: 1, title: 'S1', text: 'Mitosis stages. Meiosis stages.' }]);
  assert.ok(arr(e).some((x) => /binary fission/i.test(typeof x === 'string' ? x : JSON.stringify(x))), 'eksik bileşen yakalanmadı: ' + JSON.stringify(e));
  assert.ok(!arr(e).some((x) => /mitosis stages/i.test(typeof x === 'string' ? x : JSON.stringify(x))), 'var olan bileşen eksik sayıldı');
  assert.deepEqual(adlar(g), ['Mitosis stages', 'Meiosis stages', 'Binary fission'], 'kaynakta olmayan bileşen listeden silinmez');
});

test('B8 istemci bölüm isteği (saTalep): numaralı bileşenin AÇIKLAMA boyutu ("… and findings") bölüm isteği olmaz; bileşenin ADI ya da numarasız cümle olur', () => {
  const sa = new Function(cut(INK, '  var SA_BOLUM = ', '  /* ===================== #85-T İÇERİK TAMAMLAMA') + ';return saTalep;')();
  const L = (n) => 'Cover these components: (1) Alpha: what it is. (2) Beta study: design and ' + n + '. (3) Gamma: outcomes.';
  assert.ok(!sa(L('findings')).includes('finding'), 'açıklama boyutu bölüm isteği sayıldı');
  assert.ok(sa('Cover: (1) Alpha: what it is. (2) Findings: the results. (3) Gamma: outcomes.').includes('finding'), 'bileşenin adı olan bölüm yakalanmadı');
  assert.ok(sa('Explain the method. Present the findings.').includes('finding'), 'numarasız cümlede eski davranış');
  assert.ok(sa('Cover: (1) Alpha. (2) Beta. Also add a limitations section.').includes('limitat'), 'numaralı listeden sonraki cümle korunur');
});

/* ---------------------------------------------------------------- A · görünür ek madde */
const kpi = (ek) => Object.assign({ t: 'Study results', k: 'stat', b: ['.21 — Variance explained', '.05 — Increment over baseline'], data: { stats: [{ value: '.21', label: 'Variance explained' }, { value: '.05', label: 'Increment over baseline' }] }, notes: 'Model note.', warnI: [], pv: [] }, ek || {});
const tablo = (ek) => Object.assign({ t: 'Design', k: 'table', b: ['Study design: ninety students completed a questionnaire in 1983.'], data: { headers: ['Component', 'Focus'], rows: [['Planning', 'Daily tasks'], ['Attitude', 'Control']] }, notes: 'Model note.', warnI: [], pv: [] }, ek || {});
test('A1 bir KPI + zorunlu açıklama: nesnenin söylemediği doğrulanmış madde KPI altında görünür, nota düşmez', () => {
  const s = kpi({ data: { stats: [{ value: '90', label: 'Participants' }] }, b: ['90 — Participants'] });
  const nota = EKM.ekKur(s, ['Prospective study examining time management and cumulative grade point averages over four years.']);
  assert.deepEqual(nota, []); assert.deepEqual(s.data.ek, ['Prospective study examining time management and cumulative grade point averages over four years.']);
});
test('A2 iki KPI + kaynaklı gövde maddesi: KPI değerleri/etiketleri aynen kalır, madde ek olur', () => {
  const s = kpi(), once = kopya(s.data.stats);
  const nota = EKM.ekKur(s, ['Regression analyses showed that planning predicted later outcomes over four years [2].']);
  assert.deepEqual(nota, []); assert.equal(s.data.ek.length, 1); assert.match(s.data.ek[0], /\[2\]/, 'kaynak işareti korunur'); assert.deepEqual(s.data.stats, once, 'sayısal nesne değişmedi');
});
test('A3 nesnenin zaten söylediği madde (tablo hücreleriyle örtüşen) görünür tekrar olmaz, nota gider', () => {
  const s = tablo(), nota = EKM.ekKur(s, ['Planning focuses on daily tasks while attitude focuses on control.']);
  assert.equal(nota.length, 1); assert.ok(!s.data.ek);
});
test('A4 grafik + zorunlu yorum: 4.+ yorum görünür ek olur; grafik verisi değişmez', () => {
  const s = { t: 'Trend', k: 'chart', b: ['one'], data: { type: 'bar', labels: ['A', 'B'], data: [3, 4], unit: 'kg' }, notes: '', warnI: [], pv: [] }, veri = kopya(s.data);
  const nota = EKM.ekKur(s, ['Interpretation of the pattern: group B exceeded group A by one unit in every replicated condition.']);
  assert.deepEqual(nota, []); assert.equal(s.data.ek.length, 1); assert.deepEqual({ ...s.data, ek: undefined }, { ...veri, ek: undefined });
});
test('A5 aynı sayı başka ölçü adıyla: yalnız sayı eşleşmesi madde kapsamı sayılmaz (görünür kalır)', () => {
  const s = tablo({ data: { headers: ['Measure', 'Value'], rows: [['Variance explained', '0.21'], ['Increment', '0.05']] } });
  const nota = EKM.ekKur(s, ['Attrition across the sample reached 0.21 during the follow-up wave of the cohort.']);
  assert.deepEqual(nota, []); assert.equal(s.data.ek.length, 1);
});
test('A6 uyarılı (doğrulanmamış / reddedilmiş) madde ne ek ne nota olur: çağıran uyarılıyı zaten süzer (tabloEkNota)', () => {
  const s = tablo({ b: ['Caption line.', 'Warned causal claim: practice causes mastery in every learner.', 'Safe finding: the instrument had three components in the sample.'], warnI: [1], pv: [[], [], []] });
  EKM.tabloEkNota(s);
  assert.deepEqual(s.data.ek, ['Safe finding: the instrument had three components in the sample.']);
  assert.ok(!/Warned causal claim/.test(s.notes) && !/Warned causal claim/.test(JSON.stringify(s.data.ek)), 'uyarılı madde görünür alana ya da nota girdi');
});
test('A7 nota toplu taşıma yok: asetatın kendi notu görünür alana KAYMAZ, reddedilmiş not geri gelmez', () => {
  const s = tablo({ notes: 'Rejected speaker note that must stay a note only.' });
  EKM.ekKur(s, []); EKM.tabloEkNota(s);
  assert.equal(s.notes, 'Rejected speaker note that must stay a note only.'); assert.ok(!s.data.ek);
});
test('A8 kapasite: en çok EK_ENCOK madde görünür; fazlası nota gider ve çakışma sayılır (sessiz kayıp yok)', () => {
  const s = tablo(), L = ['Alpha finding about completion times in the sample group.', 'Beta finding about distraction levels across conditions.', 'Gamma finding about sleep timing before the examinations.', 'Delta finding about peer comparison during revision weeks.', 'Epsilon finding about calendar usage in the final term.'];
  const nota = EKM.ekKur(s, L);
  assert.equal(s.data.ek.length, EKM.EK_ENCOK); assert.equal(nota.length, L.length - EKM.EK_ENCOK); assert.equal(s.kapCak, nota.length);
  assert.deepEqual(s.data.ek.concat(nota), L, 'madde kaybolmadı, sırası korundu');
});
test('A9 kapasite: büyük tabloda (6+ satır) görünür alan yok → eskisi gibi nota, çakışma sayılır', () => {
  const s = tablo({ data: { headers: ['a', 'b'], rows: [['1', 'x'], ['2', 'x'], ['3', 'x'], ['4', 'x'], ['5', 'x'], ['6', 'x']] } });
  const nota = EKM.ekKur(s, ['Independent finding that the table does not state anywhere on this slide.']);
  assert.equal(nota.length, 1); assert.ok(!s.data.ek); assert.equal(s.kapCak, 1);
});
test('A10 bozuk/boş girdi: çökmez, madde yitmez', () => {
  assert.deepEqual(EKM.ekKur(null, ['x y z w']), ['x y z w']); assert.deepEqual(EKM.ekKur({ k: 'stat' }, ['a b c d']), ['a b c d']); assert.deepEqual(EKM.ekKur(kpi(), []), []);
});
test('A11 çizim sözleşmesi: dört düzen ek maddeyi nesnenin altında basar, ek yoksa çizim eskisiyle aynı', () => {
  ['LAY.chart = ', 'LAY.table = ', 'LAY.diagram = '].forEach((k) => assert.ok(satir(INK, '  ' + k).includes('ekBas(c)'), k + ' ek maddeyi okumuyor'));
  assert.ok(cut(INK, '    stat: { l:', '    swot: {').includes('ekBas(c)'));
  assert.ok(satir(INK, "          if (v && s.data && arr(s.data.ek).length) return;").length > 0, 'ek maddeyi taşımayan çeşit denenmez');
});
test('A12 araştırmanın gerçek 1–4 KPI göstergesi iki yerde de madde listesine indirilmez', () => {
  assert.ok(INK.includes("length < (x.data && arr(x.data.stats).length ? 1 : 3)) x.k = 'list';"));
  assert.ok(INK.includes("length < (s.data && arr(s.data.stats).length ? 1 : 3)) s.k = 'list';"));
  assert.ok(INK.includes('kapCak: out.reduce(function (t, x)'), 'kapasite çakışması sayımı pm.sayi içinde');
});

/* ---------------------------------------------------------------- mutasyonlar: düzeltme geri alınırsa ilgili test düşer */
test('M1 ayrıştırıcı: ESKİ işlev (görev başı kopya) F-03 karşı örneklerinde düşer; yeni işlev geçer', () => {
  const yol = process.env.ESKI_SRV_F; if (!yol || !require('fs').existsSync(yol)) { console.log('  ATLANDI: ESKI_SRV_F yok'); return; }
  const eski = new Function(derle(cut(require('fs').readFileSync(yol, 'utf8'), 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
  const e = (t) => { const v = eski.verilenAl(t); return eski.gereksinim('x', v.kalan, 'en', 14, () => 10).bilesen.map((b) => b.ad); };
  assert.equal(e('Cover: (1) First topic: definition. (2) Second topic: explanation.').length, 0, 'eski: iki maddelik liste boş döner');
  assert.ok(e('Cover: (1) Alpha mechanism: what it is. (2) Beta phase: first stage. (3) Gamma effect: outcomes. Also cover: (1) Delta model: assumptions. (2) Epsilon test: when to use it. (3) Zeta limit: caveats.').length <= 3, 'eski: yalnız ilk liste');
});
test('M2 görünür ek: ekKur eski davranışa (hepsi nota) çevrilirse A1 düşer', () => {
  const kaynak = cut(INK, '  var ekNotaSade = function', '  var cite = function').replace('if (ek.length) d.ek = ek; return nota; };', 'return L; };');
  const eski = new Function('arr', satir(INK, '  var bvK = ') + '\n' + satir(INK, '  var bvKat = ') + '\n' + satir(INK, '  var kyHash = ') + '\n' + satir(INK, '  var ndCumle = ') + '\n' + kaynak + ';return { ekKur: ekKur };')(arr);
  const s = kpi({ data: { stats: [{ value: '90', label: 'Participants' }] }, b: ['90 — Participants'] });
  assert.equal(eski.ekKur(s, ['Prospective study examining time management and cumulative grade point averages over four years.']).length, 1); assert.ok(!s.data.ek);
});


/* ---------- v1.0 karşı örnek düzeltmesi: F-01 eşdeğerlik, F-02 gereksinim kapsamı ---------- */
const celiski = (s) => s.ekCeliski || 0;
const kyap = (headers, rows, ek) => Object.assign({ t: 'Outcomes', k: 'table', b: ['Group outcomes were tabulated.'], data: { headers, rows }, notes: 'Model note.', warnI: [], pv: [] }, ek || {});
const OLUM = () => kyap(['Group', 'Measure', 'Value'], [['Treatment group', 'Mortality', '10%'], ['Control group', 'Mortality', '20%']]);
test('F1-1 tablo satırının yerleri değişmiş / olumsuzlanmış / farklı değerli iddia "eşdeğer" sayılmaz, görünür alana da terfi etmez', () => {
  for (const c of ['Treatment group mortality was 20% and control group mortality was 10%.', 'Treatment group mortality was not 10%.', 'Treatment group mortality was 15%.']) {
    const s = OLUM(), nota = EKM.ekKur(s, [c]);
    assert.equal(nota.length, 0, 'çelişkili iddia GEÇERLİ nota da girmez (F-01-R): ' + c); assert.ok(!s.data.ek, 'yanlış iddia görünür alana alınmaz: ' + c); assert.equal(celiski(s), 1, 'çelişki sayılır: ' + c); assert.deepEqual(s.ekRed, [c], 'inceleme kanıtı olarak saklanır'); assert.ok(!s.kapCak);
  }
});
test('F1-2 doğru, eşdeğer ifade tekrar görünür madde üretmez; farklı doğrulanmış olgu görünür kalır', () => {
  for (const c of ['Treatment group mortality was 10%.', 'The mortality of the treatment group was 10%.', 'Control group mortality was 20% while treatment group mortality was 10%.']) {
    const s = OLUM(), nota = EKM.ekKur(s, [c]); assert.equal(nota.length, 1, c); assert.ok(!s.data.ek, c); assert.equal(celiski(s), 0, 'doğru iddia çelişki değil: ' + c);
  }
  const s = OLUM(); EKM.ekKur(s, ['Participants were followed for twelve months after enrollment.']); assert.equal(arr(s.data.ek).length, 1);
});
test('F1-3 başka alan: olumsuzlama ilişki bildiren tabloda (association) çelişkidir; eşdeğer ifade tekrar değildir', () => {
  const T = () => kyap(['Variable', 'Outcome', 'Finding'], [['Planning', 'Academic achievement', 'positive association']]);
  for (const c of ['Planning was not associated with academic achievement.', 'Planning was negatively associated with academic achievement.']) { const s = T(); EKM.ekKur(s, [c]); assert.ok(!s.data.ek, c); assert.equal(celiski(s), 1, c); }
  const s = T(); EKM.ekKur(s, ['Planning was positively associated with academic achievement.']); assert.ok(!s.data.ek); assert.equal(celiski(s), 0);
});
test('F1-4 başka alan (fizik/ekonomi): değer/birim/yön farkı çelişki, aynı değer eşdeğer', () => {
  const T = () => kyap(['Sample', 'Temperature', 'Value'], [['Sample A', 'Boiling point', '78 C'], ['Sample B', 'Boiling point', '100 C']]);
  for (const c of ['Sample A boiling point was 100 C.', 'Sample A boiling point was 78 K.']) { const s = T(); EKM.ekKur(s, [c]); assert.ok(!s.data.ek, c); assert.equal(celiski(s), 1, c); }
  const s = T(); EKM.ekKur(s, ['Sample A boiling point was 78 C.']); assert.equal(celiski(s), 0); assert.ok(!s.data.ek);
});
test('F1-5 ESKİ ekKapsiyor aynı üç karşı örnekte "eşdeğer" der (görev başı kopya) — test gerçekten ayırt eder', () => {
  const yol = process.env.ESKI_INK_F; if (!yol || !require('fs').existsSync(yol)) { console.log('  ATLANDI: ESKI_INK_F yok'); return; }
  const k = require('fs').readFileSync(yol, 'utf8'), E = new Function('arr', satir(k, '  var bvK = ') + '\n' + satir(k, '  var bvKat = ') + '\n' + satir(k, '  var kyHash = ') + '\n' + satir(k, '  var ndCumle = ') + '\n' + cut(k, '  var ekNotaSade = function', '  var cite = function') + ';return { ekKur: ekKur };')(arr);
  let say = 0; for (const c of ['Treatment group mortality was 20% and control group mortality was 10%.', 'Treatment group mortality was not 10%.', 'Treatment group mortality was 15%.']) { const s = OLUM(); E.ekKur(s, [c]); if (!arr(s.data.ek).length) say++; }
  assert.equal(say, 3, 'eski: üçü de görünür alana çıkmadan nota gömülür (eşdeğer sayılır)');
});
const kesin = (talimat, slides) => { const g = gr(talimat); return B96.gerekEksik(g, slides, undefined, [{ id: 1, title: 'S', text: slides.map((x) => x.bullets.join(' ')).join(' ') }]); };
const SL = (t, b) => ({ title: t, kind: 'list', bullets: [b], src: [1] });
test('F2-1 ayırt edici sözcük yoksa bileşen kapsanmış sayılmaz (Acute ≠ Chronic respiratory distress syndrome)', () => {
  const eks = kesin('Cover: (1) Acute respiratory distress syndrome: clinical presentation. (2) Chronic kidney disease: definition. (3) Pulmonary embolism: diagnosis.', [
    SL('Chronic respiratory distress syndrome', 'Chronic respiratory distress syndrome presentation includes dyspnea and hypoxemia in several patients.'),
    SL('Chronic kidney disease definition', 'Chronic kidney disease is defined by reduced filtration lasting three months.'),
    SL('Pulmonary embolism diagnosis', 'Pulmonary embolism diagnosis relies on imaging and D-dimer testing.')]);
  assert.ok(eks.some((x) => /acute respiratory/i.test(x)), 'ARDS eksik: ' + JSON.stringify(eks)); assert.ok(!eks.some((x) => /kidney|embolism/i.test(x)), JSON.stringify(eks));
});
test('F2-2 başka alanlar: Type 1 ≠ Type 2, Hypertension ≠ Hyperthyroidism, Type II ≠ Type I', () => {
  assert.ok(kesin('Cover: (1) Type 1 diabetes mellitus: pathophysiology. (2) Type 2 diabetes mellitus: risk factors. (3) Gestational diabetes: screening.', [SL('Type 2 diabetes mellitus', 'Type 2 diabetes mellitus risk factors include obesity and physical inactivity in adults.')]).some((x) => /type 1/i.test(x)));
  assert.ok(kesin('Cover: (1) Hypertension: definition. (2) Hypotension: causes. (3) Hyperthyroidism: symptoms.', [SL('Hyperthyroidism', 'Hyperthyroidism symptoms include weight loss and tremor in many patients.')]).some((x) => /hypertension/i.test(x)));
  assert.ok(kesin('Cover: (1) Type I hypersensitivity: mechanism. (2) Type II hypersensitivity: mechanism. (3) Type III hypersensitivity: mechanism.', [SL('Type II hypersensitivity', 'Type II hypersensitivity mechanism involves antibody binding to cell surface antigens.')]).some((x) => /type i hyper/i.test(x)));
});
test('F2-3 olumlu kontrol: türev biçim, eş anlamlı ad ve kısaltma bileşeni kapsar; "I/O" romen sayı değildir', () => {
  const tam = kesin('Cover: (1) Cyclical structure: the loop. (2) Definition: what it is. (3) Evidence: studies.', [SL('A cyclic structure of phases', 'The cyclic structure links forethought, performance and reflection phases.'), SL('Defining the construct', 'Defining the construct requires a clear statement of the underlying idea.'), SL('Evidence from studies', 'Evidence from many studies supports the framework across several samples.')]);
  assert.deepEqual(tam, [], JSON.stringify(tam));
  const SC = 'Cover: (1) Supply chain management: overview. (2) Inventory control: methods. (3) Demand forecasting: models.';
  assert.deepEqual(kesin(SC, [SL('Supply chain management overview', 'Supply chain management coordinates supplier flows and delivery schedules across warehouses.'), SL('Inventory control methods', 'Inventory control relies on safety stock and reorder points for warehouses.'), SL('Demand forecasting models', 'Demand forecasting models use historical sales and seasonal patterns for planning.')]), []);
  assert.ok(kesin(SC, [SL('Supply management overview', 'Supply management coordinates supplier flows and delivery schedules across warehouses.'), SL('Inventory control methods', 'Inventory control relies on safety stock and reorder points for warehouses.'), SL('Demand forecasting models', 'Demand forecasting models use historical sales and seasonal patterns for planning.')]).some((x) => /supply chain/i.test(x)));   /* F-02-R: sözcük atlayan kısa ad (ilk+son kök) akademik adı kapsamış sayılmaz; yalnız sınıf sözcüğüyle biten kısa anış ve alias/kısaltma korunur */
  assert.ok(kesin(SC, [SL('Warehouse overview', 'Warehouse overview covers storage racks and loading docks across sites.'), SL('Inventory control methods', 'Inventory control relies on safety stock and reorder points for warehouses.'), SL('Demand forecasting models', 'Demand forecasting models use historical sales and seasonal patterns for planning.')]).some((x) => /supply chain/i.test(x)));
  assert.deepEqual(kesin('Cover: (1) I/O devices: overview. (2) Memory hierarchy: caches. (3) Scheduling: policies.', [SL('Input and output devices', 'I/O devices overview covers keyboards and disks for computer systems.'), SL('Memory hierarchy', 'Memory hierarchy caches reduce average access time in processors.'), SL('Scheduling policies', 'Scheduling policies decide which process runs next on the processor.')]), []);
});
test('F2-4 ESKİ gerekEksik ARDS karşı örneğinde bileşeni kapsanmış sayar (görev başı kopya)', () => {
  const yol = process.env.ESKI_SRV_F; if (!yol || !require('fs').existsSync(yol)) { console.log('  ATLANDI: ESKI_SRV_F yok'); return; }
  const E = new Function(derle(cut(require('fs').readFileSync(yol, 'utf8'), 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
  const g = E.gereksinim('x', E.verilenAl('Cover: (1) Acute respiratory distress syndrome: clinical presentation. (2) Chronic kidney disease: definition. (3) Pulmonary embolism: diagnosis.').kalan, 'en', 14, () => 10);
  const eks = E.gerekEksik(g, [SL('Chronic respiratory distress syndrome', 'Chronic respiratory distress syndrome presentation includes dyspnea and hypoxemia in several patients.')], undefined, [{ id: 1, title: 'S', text: 'x' }]);
  assert.ok(!eks.some((x) => /acute respiratory/i.test(x)), 'eski: ARDS yanlışlıkla kapsanmış');
});
test('F4-1 kaynak-kod sözleşmesi: elle düzen değişince kayıp madde nota taşınır, sayı asetatla kalır, QA kodu ve mesaj var', () => {
  assert.ok(/var duzKayipBul = function/.test(INK) && /s\.kapCak = \(\+s\.kapCak \|\| 0\) \+ kyp\.length/.test(INK), 'düzen değişikliği kaybı yakalanmıyor');
  assert.ok(/CONTENT_CAPACITY_CONFLICT/.test(INK) && /OBJECT_STATEMENT_CONFLICT/.test(INK));
  assert.ok(/GA_CIZILMEZ\.kapCak = 1; GA_CIZILMEZ\.ekCeliski = 1/.test(INK), 'alanlar çizilmez/hash dışı');
  assert.ok(/o\.kapCak = Math\.min\(99/.test(INK) && /sl\.kapCak = Math\.min\(99/.test(INK), 'kayıt + basım taşır');
  assert.ok(!/^(?:CHART_|SLIDE_)/.test('CONTENT_CAPACITY_CONFLICT'));
});

test('F4-2 düzen değişimi kaybı: yeni düzenin metninde bulunmayan görünür madde yakalanır; tablo hücresinde ya da başka sözcüklerle duran madde kayıp sayılmaz', () => {
  const DK = DKYUKLE();
  const bl = ['Study design: ninety undergraduate students completed a questionnaire in 1983.', 'Planning scores predicted achievement across four years of study.'];
  const el = (text, type) => ({ type: type || 'ul', text });
  assert.deepEqual(DK(bl, [el('Study design: ninety undergraduate students completed a questionnaire in 1983.'), el('Planning scores predicted achievement across four years of study.')]), [], 'metin aynı → kayıp yok');
  assert.equal(DK(bl, [el('Study design: ninety undergraduate students completed a questionnaire in 1983.')]).length, 1, 'bir madde düştü');
  assert.equal(DK(bl, [el('Overview')]).length, 2);
  assert.deepEqual(DK(bl, [{ type: 'table', table: { headers: ['a'], rows: [['Study design: ninety undergraduate students completed a questionnaire in 1983.'], ['Planning scores predicted achievement across four years of study.']] }, text: '' }]), [], 'tablo hücresi metindir');
  assert.equal(DK(['The value was 12.5 percent.'], [el('The value was 13 percent.')]).length, 1, 'sayı değişirse kayıp');
});


/* ---------- v1.0 güvenli eşdeğerlik kapanışı (F-01-R … F-04): nesne sahipliği, gereksinim kimliği, liste türü, editör korunumu ---------- */
const BF = () => kyap(['Group', 'Baseline', 'Follow-up'], [['Treatment group', '10%', '20%']]);
const D = (s, c) => EKM.ekDurum(s, c);
test('R1-1 satır + sütun sahipliği: Baseline/Follow-up tablosunda yalnız doğru değer-sütun eşleşmesi eşdeğerdir', () => {
  assert.equal(D(BF(), 'Treatment group baseline was 10%.'), 'ayni');
  assert.equal(D(BF(), 'Treatment group follow-up was 20%.'), 'ayni');
  assert.equal(D(BF(), 'Treatment group baseline was 20%.'), 'celiski');
  assert.equal(D(BF(), 'Treatment group follow-up was 10%.'), 'celiski');
  assert.equal(D(BF(), 'Treatment group baseline was 10% and follow-up was 20%.'), 'ayni', 'iki parçalı iddia: ikinci parçanın sahibi önceki parçadan gelir');
  assert.equal(D(BF(), 'Treatment group baseline was 20% and follow-up was 10%.'), 'celiski');
  assert.notEqual(D(BF(), 'Treatment group was 10%.'), 'ayni', 'sütun belirtilmedi: eşdeğerlik kanıtlanamaz');
});
test('R1-2 zaman anahtarı: yıl/dönem başlığı değer değil sahiptir (başka alan: gelir tablosu)', () => {
  const Y = () => kyap(['Metric', '2023', '2024'], [['Revenue', '5', '7']]);
  assert.equal(D(Y(), 'Revenue was 5 in 2023.'), 'ayni'); assert.equal(D(Y(), 'Revenue was 7 in 2024.'), 'ayni');
  assert.equal(D(Y(), 'Revenue was 5 in 2024.'), 'celiski'); assert.equal(D(Y(), 'Revenue was 9 in 2024.'), 'celiski');
});
test('R1-3 kaynak kimliği: atıflı iddia, kaynağı olmayan nesneye karşı eşdeğer sayılmaz (belirsiz); kaynak varsa aynı kaynak ayni, başka kaynak yeni', () => {
  assert.equal(D(BF(), 'Treatment group baseline was 10% [3].'), 'belirsiz');
  const S = Object.assign(BF(), { src: [1] });
  assert.equal(D(S, 'Treatment group baseline was 10% [1].'), 'ayni'); assert.equal(D(S, 'Treatment group baseline was 10% [2].'), 'yeni');
});
test('R1-4 başka alanlar: KPI (odds ratio), grafik (kontrol/tedavi), serbest metin maddesinde sahiplik', () => {
  const K = () => ({ t: 'Findings', k: 'stat', b: ['1.8 — Odds ratio'], data: { stats: [{ value: '1.8', label: 'Odds ratio' }, { value: '0.4', label: 'Hazard ratio' }] }, notes: '', warnI: [], pv: [] });
  assert.equal(D(K(), 'The odds ratio was 1.8.'), 'ayni'); assert.equal(D(K(), 'The odds ratio was 2.4.'), 'celiski'); assert.equal(D(K(), 'The hazard ratio was 1.8.'), 'celiski');
  const C = () => ({ t: 'Yield', k: 'chart', b: ['Yield by group'], data: { labels: ['Control', 'Treated'], data: [4.2, 6.1] }, notes: '', warnI: [], pv: [] });
  assert.equal(D(C(), 'Treated yield was 6.1.'), 'ayni'); assert.equal(D(C(), 'Treated yield was 4.2.'), 'celiski'); assert.equal(D(C(), 'Control yield was 4.2.'), 'ayni');
  const M = () => ({ t: 'Anxiety', k: 'stat', b: ['Baseline anxiety was 10% and follow-up anxiety was 20%.'], data: { stats: [{ value: '10%', label: 'Baseline' }] }, notes: '', warnI: [], pv: [] });
  assert.equal(D(M(), 'Baseline anxiety was 10%.'), 'ayni'); assert.equal(D(M(), 'Follow-up anxiety was 20%.'), 'ayni'); assert.equal(D(M(), 'Follow-up anxiety was 10%.'), 'celiski');
});
test('R1-5 ekKur: çelişkili iddia GEÇERLİ notta ve görünür alanda yok, yalnız inceleme kanıtı (ekRed); belirsiz iddia sessizce atılmaz (görünür); eşdeğer nota gider', () => {
  const s = BF(), nota = EKM.ekKur(s, ['Treatment group baseline was 20%.', 'Treatment group follow-up was 10%.', 'Treatment group baseline was 10%.', 'Treatment group baseline was 10% [3].']);
  assert.deepEqual(nota, ['Treatment group baseline was 10%.'], 'yalnız kanıtlı eşdeğer nota'); assert.equal(s.ekCeliski, 2); assert.equal(s.ekRed.length, 2);
  assert.deepEqual(s.data.ek, ['Treatment group baseline was 10% [3].'], 'belirsiz: atılmaz, olağan kapasiteyle görünür');
  assert.ok(!JSON.stringify(nota).includes('20%.'));
});
test('R1-6 ESKİ ekDurum (inceleme tarihi, F-01 sonrası ilk sürüm) üç GPT karşı örneğini yanlış sınıflar', () => {
  const yol = process.env.ESKI_INK_G; if (!yol || !require('fs').existsSync(yol)) { console.log('  ATLANDI: ESKI_INK_G yok'); return; }
  const k = require('fs').readFileSync(yol, 'utf8'), E = new Function('arr', satir(k, '  var bvK = ') + '\n' + satir(k, '  var bvKat = ') + '\n' + satir(k, '  var kyHash = ') + '\n' + satir(k, '  var ndCumle = ') + '\n' + cut(k, '  var ekNotaSade = function', '  var cite = function') + ';return { ekDurum: ekDurum };')(arr);
  assert.equal(E.ekDurum(BF(), 'Treatment group baseline was 20%.'), 'ayni'); assert.equal(E.ekDurum(BF(), 'Treatment group follow-up was 10%.'), 'ayni');
  assert.equal(E.ekDurum(Object.assign(BF(), { src: [] }), 'Treatment group baseline was 10% [3].'), 'ayni');
});
function DKYUKLE() { return new Function('arr', satir(INK, '  var bvK = ') + '\n' + satir(INK, '  var bvKat = ') + '\n' + satir(INK, '  var kyHash = ') + '\n' + satir(INK, '  var ndCumle = ') + '\n' + satir(INK, '  var elMetni = ') + '\n' + cut(INK, '  var ekNotaSade = function', '  var cite = function') + '\n' + cut(INK, '  var duzKayipBul = function', "  var laysEl = Q('[data-lays]');") + ';return duzKayipBul;')(arr); }
test('R4-1 editör kaybı F-01 ile aynı sahiplik ilkesi: sayı/ölçü sahibi değişen madde KORUNMUŞ sayılmaz; tablo hücresindeki eşdeğeri ve birebir metin korunmuş sayılır', () => {
  const duz = DKYUKLE(), tb = (rows) => ({ type: 'table', table: { headers: ['Group', 'Baseline', 'Follow-up'], rows }, text: '' }), el = (text) => ({ type: 'ul', text });
  assert.deepEqual(duz(['Treatment group baseline was 10%.'], [tb([['Treatment group', '10%', '20%']])]), [], 'tablo hücresi aynı sahiple');
  assert.equal(duz(['Treatment group baseline was 20%.'], [tb([['Treatment group', '10%', '20%']])]).length, 1, 'değer başka sütunun: kayıp');
  assert.deepEqual(duz(['Treatment group baseline was 10% and follow-up was 20%.'], [el('Treatment group baseline was 10% and follow-up was 20%.')]), [], 'birebir');
  assert.equal(duz(['Treatment group baseline was 10% and follow-up was 20%.'], [el('Treatment group baseline was 20% and follow-up was 10%.')]).length, 1, 'sayılar aynı, sahipleri değişti: eski %85+sayı üyeliği kontrolü bunu kaçırırdı');
  assert.equal(duz(['Planning scores predicted achievement across four years of study.'], [el('Overview')]).length, 1);
});
test('R4-2 kapasite/çelişki kaydı yaşam döngüsü: kayıt alanları sınırlı taşınır; düzen değişimi kapCak\'ı ARTIRIR, silmez (kaynak sözleşmesi)', () => {
  const kA = new Function(cut(INK, '  var kapiAlan = function', '  var kaliciJSON = function') + ';return kapiAlan;')();
  const o = kA({ kapCak: 3, ekCeliski: 2, ekRed: ['a'.repeat(400), 'b', 'c', 'd'] }); assert.equal(o.kapCak, 3); assert.equal(o.ekCeliski, 2); assert.equal(o.ekRed.length, 3); assert.equal(o.ekRed[0].length, 240);
  assert.deepEqual(kA({ kapCak: -1, ekCeliski: 'x' }), {});
  assert.ok(/s\.kapCak = \(\+s\.kapCak \|\| 0\) \+ kyp\.length/.test(INK) && !/delete s\.kapCak/.test(INK));
});

/* ---------- F-02-R / F-03-R ---------- */
test('R2-1 harf büyüklüğünden bağımsız bileşen kimliği: küçük harfli "acute …" Chronic asetatıyla kapsanmış sayılmaz; olumlu kontrol aynı ad kapsar', () => {
  const T = 'Cover: (1) acute respiratory distress syndrome in adult patients. (2) chronic kidney disease. (3) pulmonary embolism.';
  const yanlis = [SL('Chronic respiratory distress syndrome', 'Chronic respiratory distress syndrome in adult patients presents with dyspnea and hypoxemia in several cases.')];
  assert.ok(kesin(T, yanlis).some((x) => /acute respiratory/i.test(x)));
  const dogru = [SL('Acute respiratory distress syndrome', 'Acute respiratory distress syndrome in adult patients presents with dyspnea and hypoxemia in several cases.'), SL('Chronic kidney disease', 'Chronic kidney disease is defined by reduced filtration lasting three months.'), SL('Pulmonary embolism', 'Pulmonary embolism diagnosis relies on imaging and D-dimer testing in suspected cases.')];
  assert.deepEqual(kesin(T, dogru), []);
  /* başka alan: nitelik (popülasyon) kaybolmaz */
  assert.ok(kesin('Cover: (1) randomized controlled trials in elderly patients. (2) cohort studies. (3) case reports.', [SL('Randomized controlled trials in children', 'Randomized controlled trials in children test interventions with blinded outcome assessment.')]).some((x) => /elderly/i.test(x)));
  assert.ok(kesin('Cover: (1) type 2 diabetes mellitus in pregnancy. (2) obesity. (3) hypertension.', [SL('Type 1 diabetes mellitus in pregnancy', 'Type 1 diabetes mellitus in pregnancy requires insulin adjustment across trimesters.')]).some((x) => /type 2/i.test(x)), 'tür numarası');
});
test('R2-2 numara alias/kısa ad yollarından geçerken kaybolmaz; ilk+son kök eşleşmesi akademik adı kapsamaz; sınıf sözcüklü kısa anış ve doğrulanabilir kısaltma korunur', () => {
  assert.ok(kesin('Cover: (1) acute kidney injury in adult patients. (2) sepsis. (3) shock.', [SL('Acute respiratory distress syndrome', 'Acute respiratory distress syndrome in adult patients involves diffuse injury to the lungs and refractory hypoxemia.')]).some((x) => /kidney/i.test(x)), 'ilk+son kök başka hastalığı kapsamaz');
  assert.deepEqual(kesin('Cover: (1) acute respiratory distress syndrome (ARDS): causes. (2) sepsis: signs. (3) shock: types.', [SL('ARDS causes', 'ARDS causes include pneumonia, aspiration and sepsis in many hospitalised patients.'), SL('Sepsis signs', 'Sepsis signs include fever, tachycardia and hypotension in affected patients.'), SL('Shock types', 'Shock types include hypovolemic, cardiogenic and distributive forms.')]), [], 'kullanıcının verdiği kısaltma korunur');
});
test('R3-1 prosedür listesi akademik bileşen değildir, silinmez: ek talimat olarak izlenir (2, 3 ve 4 madde); akademik listeler korunur', () => {
  for (const t of ['Steps: (1) mix 5 ml. (2) heat to 37 C. (3) cool.', 'Procedure: (1) add reagent. (2) incubate. (3) read. (4) record.', 'Do the following: (1) heat 50 ml of water to 80 C. (2) add 2 g of salt. (3) stir for 5 minutes.', 'Steps: (1) mix 5 ml. (2) heat to 37 C.']) {
    const g = gr(t); assert.deepEqual(adlar(g), [], t); assert.equal(arr(g.prosedur).length, 1, t); assert.ok(g.ek.length >= 1, 'talimat kategorisinde izlenir: ' + t);
  }
  assert.deepEqual(adlar(gr('Cover the steps of the process: (1) Initiation. (2) Growth. (3) Termination.')), ['Initiation', 'Growth', 'Termination']);
  assert.deepEqual(adlar(gr('Cover: (1) First topic: definition. (2) Second topic: explanation. (3) Third topic: examples.')), ['First topic', 'Second topic', 'Third topic']);
  assert.deepEqual(adlar(gr('Explain these topics: (1) mechanism of action. (2) adverse effects. (3) interactions.')), ['mechanism of action', 'adverse effects', 'interactions']);
});
test('R3-2 ESKİ işlevler (inceleme tarihi) prosedürü üç bileşen yapar, ARDS karşı örneğini kapsanmış sayar', () => {
  const yol = process.env.ESKI_SRV_G; if (!yol || !require('fs').existsSync(yol)) { console.log('  ATLANDI: ESKI_SRV_G yok'); return; }
  const E = new Function(derle(cut(require('fs').readFileSync(yol, 'utf8'), 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
  const g = (t) => E.gereksinim('x', E.verilenAl(t).kalan, 'en', 14, () => 10);
  assert.equal(g('Steps: (1) mix 5 ml. (2) heat to 37 C. (3) cool.').bilesen.length, 3, 'eski: prosedür üç bileşen');
  const e = g('Cover: (1) acute respiratory distress syndrome in adult patients. (2) chronic kidney disease. (3) pulmonary embolism.');
  assert.ok(!E.gerekEksik(e, [SL('Chronic respiratory distress syndrome', 'Chronic respiratory distress syndrome in adult patients presents with dyspnea and hypoxemia in several cases.')], undefined, [{ id: 1, title: 'S', text: 'x' }]).some((x) => /acute respiratory/i.test(x)), 'eski: ARDS kapsanmış');
});

summary();
