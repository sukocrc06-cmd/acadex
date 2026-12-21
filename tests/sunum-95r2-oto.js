/* #95-R2 — TESLİM ÖNCESİ OTOMATİK ONARIM ZİNCİRİ (08.12.2026)

   NEDEN VAR: #95-R1'de akademik denetim (akBulgu) yalnız bulgu üretiyordu; düşen plan öğesi yalnız onaylı tamamlanıyordu. R2 §4/§5/§7: güvenle
   düzeltilebilir kusurlar teslimden ÖNCE onarılır, her onarımdan sonra yeniden denetlenir; desteksiz iddia açık kalır; düşen asetat önce
   deterministik (kapsam + amaç + güven), olmazsa TEK sunucu çağrısıyla (bütçe ≤2) tamamlanır, olmazsa taslak eksik kalır (dolgu yok).

   NE SINAR (GERÇEK Chrome, gerçek imOtoBasla → imPlan → imUygula → qaListe yolu; taklit olan yalnız 'asetat_uret' yanıtı):
     O1 beş kusurlu deste: yanlış atıf, uzun madde, tutmayan hesap, matris/not çelişkisi düzelir; desteksiz sayı açık kalır; tek geri al hepsini geri alır.
     O2 Medical 12 → bir öğe düştü (11). RC §5 (BİLEREK değişen sözleşme): teslim öncesi akış tek asetatı ERTELER (istek yok, öğrenci hakkı harcanmaz, eksik
        açık, sayım dolgusu yok); öğrencinin yolu panelde SLIDE_COUNT_UNDER satırındaki "Eksik bölümü oluştur" (gerçek tıklama → önizleme → ekle):
        kanıt yeterli → 12 anlamlı asetat, plan kimliği korunur; taklit sunucu yanıtı kanıt yok → 11 açık taslak. O5/O6 aynı doğrulamaları bu yoldan sınar.
     O3 mutasyon: akduz uygulaması, panel düğmesi kaldırılınca O1/O2 düşer; eski otomatik tek asetat geri gelirse O2'nin "teslim öncesi istek yok" denetimi ısırır.
   NE SINAMAZ: canlı Gemini/Groq; taklit yanıt kalitesi canlı başarı değildir. Chrome yoksa ATLANDI. */
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const fs = require('fs'), zlib = require('zlib'), { pathToFileURL } = require('url');
const BUNDLE = [process.env.PPTXGEN_BUNDLE, require('path').join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;      /* v1.0 P02: devDependency pptxgenjs 3.12.0 (CDN ile aynı sürüm) */
const kos = (kaynak, govde, pptx) => { const Z = duzenek({ ink: kaynak.replace(SON, KANCA + SON) }); let h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  if (pptx && BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');      /* #95-R4: gerçek PPTX */
  return Z.kos('r2.html', 'r2' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=120000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const BAYAT = read('tests/sunum-93-bayat.js'), cutB = (a, b) => { const i = BAYAT.indexOf(a), j = BAYAT.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim: ' + a); return BAYAT.slice(i, j); };
const unzip = new Function('zlib', 'assert', 'return (' + cutB('const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlib, assert);
const xmlMetin = new Function('return (' + cutB('const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();
const kyH = new Function(ink.match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const kyn = (n, ms, ek) => { const url = 'https://ornek' + n + '.org/a', sid = 'w' + kyH(url); return Object.assign({ sid, n, kid: n, tur: 'web', url, baslik: 'Source ' + n, site: 'ornek' + n + '.org', tarih: '2024', erisim: '2026', apa: 'APA ' + n, ref: null, kalite: { guvenilir: null, sendika: null },
  parca: ms.map((m) => ({ pid: 'p' + kyH(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }, ek || {}); };
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const U = (id, b, ek) => Object.assign({ id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }, ek || {});
const L = (id, t, b, ek, uek) => Object.assign({ id, lay: 'list', v: 0, notes: 'This slide explains ' + t.toLowerCase() + ' and why it matters for reading screening results correctly.', els: [H(id, t), U(id, b, uek)] }, ek || {});

/* ---------- O1: beş kusur ---------- */
const BES = () => ({ id: 'd5', title: 'Interpreting Medical Screening Results', lang: 'en', cur: 0,
  kaynaklar: [kyn(1, ['In a population with 2% disease prevalence, positive predictive value fell to 18% in screening trials.']), kyn(2, ['Hospital parking fees rose in several European cities during 2023.']),
    kyn(3, ['In a population with 2% disease prevalence, positive predictive value fell to 18% in screening trials.'])],
  slides: [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Interpreting Medical Screening Results')] },
    L('a1', 'Prevalence shapes predictive value', ['In a population with 2% disease prevalence, positive predictive value fell to 18% in screening trials [2].', 'Low prevalence means more false positives.']),
    L('a2', 'Why results need context', ['Universal screening tests all individuals in a specified age or risk category, such as children entering primary school, pregnant women at their booking visit, older adults joining a new practice or newly arriving refugees.', 'Context matters.']),
    L('a3', 'Worked example', ['PPV = 90 / (90 + 40) = 0.80', 'Most positives are true positives here.']),
    { id: 'a4', lay: 'table', notes: 'Rows show the actual disease status and columns show the test result. Read each cell carefully.', els: [H('a4', 'Two-by-two matrix'), { id: 'a4t', type: 'table', x: 70, y: 150, w: 820, h: 300, size: 20, table: { headers: ['', 'Disease present', 'Disease absent'], rows: [['Test positive', '90', '40'], ['Test negative', '10', '860']] } }] },
    L('a5', 'Real-world impact', ['Screening reduced mortality by 37% in every program studied.', 'Results vary by setting.'], {}, { warn: ['37%'] }),
    { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }] });

/* ---------- O2: Medical 12, bir öğe düştü ---------- */
const MED12 = (ps) => { const S = [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Interpreting Medical Screening Results')] }];
  const T = [['Screening goals', 'Screening looks for disease before symptoms appear', 'Early detection aims to make treatment easier'], ['Sensitivity defined', 'Sensitivity is the share of sick people who test positive', 'High sensitivity rules disease out when negative'],
    ['Specificity defined', 'Specificity is the share of healthy people who test negative', 'High specificity rules disease in when positive'], ['Prevalence and PPV', 'Predictive value moves with how common the disease is', 'Rare diseases give many false alarms'],
    ['False positives', 'A false positive labels a healthy person as sick', 'Follow-up tests then carry their own risks'], ['Lead-time bias', 'Earlier diagnosis can look like longer survival', 'The death date may not change at all'],
    ['Length bias', 'Slow tumours are easier to catch at screening', 'This makes screen-found cases look milder'], ['Choosing a test', 'Programmes weigh benefit, harm and cost together', 'Local prevalence changes the right choice']];
  T.forEach((t, i) => S.push(L('m' + i, t[0], [t[1] + ' [1].', t[2] + ' [1].'])));
  S.push({ id: 'kc', lay: 'refs', notes: '', els: [H('kc', 'References'), U('kc', ['[1] APA 1', '[2] APA 2'])] });
  S.push({ id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] });
  return { id: 'd12', title: 'Interpreting Medical Screening Results', lang: 'en', cur: 0, kaynaklar: [kyn(1, ['Screening tests are applied to people without symptoms to find disease early.']), kyn(2, ps)], slides: S,
    yol: { k: 'research', tam: 1, istek: 12, uret: S.map((s) => String(s.id)), dusen: [{ id: 'p12', baslik: 'Limitations of screening programmes', amac: 'critique', neden: 'bos' }], ekBilet: { p: '{"v":1}', sig: '0'.repeat(64) } } }; };
const TA_OK = { v: 1, durum: 'tamam', saglayici: 'gemini', deneme: [{ saglayici: 'gemini', durum: 'tamam', karar: 'ok' }], slide: { id: 'p12', baslik: 'Limitations of screening programmes',
  maddeler: ['Screening programmes can produce false positives that lead to unnecessary follow-up [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]'], not: 'Read each point aloud, then pause and invite questions from the audience.', kaynak: [2] } };      /* #95-R4H §1: eski not "both cost patients something" kaynakta yoktu */
const PS = ['Screening programmes can produce false positives that lead to unnecessary follow-up.', 'Overdiagnosis detects conditions that would never cause symptoms.'];

const O1 = `var o = {}; var D = ${JSON.stringify(BES())}; X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1');
  await bekle(600); o.q0 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code + "@" + (x.slideIndex == null ? "-" : x.slideIndex + 1); })');
  var u0 = X.ic('undoS.length'); X.ic('imOtoBasla(deck); 1'); for (var k = 0; k < 400 && X.ic('imOtoIs') ; k++) await bekle(50); await bekle(300);
  o.q1 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code + "@" + (x.slideIndex == null ? "-" : x.slideIndex + 1); })');
  o.yap = X.ic('(imRapor.get(deck) || {}).yapilan || []'); o.txt = X.ic('deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.text || (e.table ? "[tablo]" : ""); }).join("\\\\n") + " || " + (s.notes || ""); })');
  o.du = X.ic('undoS.length') - u0; X.ic('undo(); 1'); o.geri = X.ic('deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.text || ""; }).join("\\\\n") + " || " + (s.notes || ""); })'); R.o = o;`;
const O2 = (yanit, ps) => `var o = {}; var D = ${JSON.stringify(MED12(ps))}; X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1'); await bekle(600);
  window.__tek = []; X.ic('imTekCagir = function (ad, g) { window.__tek.push(g); return Promise.resolve(' + JSON.stringify(${JSON.stringify(yanit)}) + '); }; 1');
  o.q0 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })'); X.ic('imOtoBasla(deck); 1'); for (var k = 0; k < 400 && X.ic('imOtoIs'); k++) await bekle(50); await bekle(300);
  o.oto = { n: X.ic('deck.slides.length'), istek: window.__tek.length, ek: X.ic('deck.yol.ekCagri || 0'), ertele: X.ic('deck.yol.tekErtele || 0'), ertelenen: X.ic('deck.yol.otoIs ? deck.yol.otoIs.ertelenen : null'), q: X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })') };
  /* RC §5: öğrencinin yolu — panelde "Eksik bölümü oluştur" (gerçek tıklama, imTikla → imTekAsetat → önizleme → [data-im-yo-uygula] → imBolumUygula) */
  X.ic('openAudit(); 1'); await bekle(300); var bE = document.querySelector('[data-im-ek="0"]'); o.dugme = bE ? bE.textContent : null; o.dugmeSay = document.querySelectorAll('[data-im-ek]').length;
  o.dugmeSatir = bE && bE.closest('[data-im-aile]') ? bE.closest('[data-im-aile]').getAttribute('data-im-aile') : null;
  if (bE) { bE.click(); for (var k2 = 0; k2 < 80 && !document.querySelector('[data-im-ek-pv], [data-im-ek-red]'); k2++) await bekle(50); }
  var rdE = document.querySelector('[data-im-ek-red]'); o.red = rdE ? rdE.getAttribute('data-im-ek-red') : null; o.pv = !!document.querySelector('[data-im-ek-pv]');
  var uE = o.pv ? document.querySelector('[data-im-yo-uygula]') : null; if (uE) { uE.click(); await bekle(300); } o.elleMsg = X.ic('imS && imS.yo && imS.yo.r ? imS.yo.r.msg : null');
  o.n = X.ic('deck.slides.length'); o.tek = window.__tek.map(function (g) { return { action: g.action, plan: g.plan, butce: g.butce, nk: g.kaynaklar.length, parca: JSON.stringify(g.kaynaklar).length }; });
  o.yeni = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p12"; }).map(function (s) { return { t: titleOf(s), plan: s.plan, src: s.src, txt: arr(s.els).map(function (e) { return e.text || ""; }).join("\\\\n"), not: s.notes }; })');
  o.ek = X.ic('deck.yol.ekCagri || 0'); o.q1 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code; })'); R.o = o;`;

if (!CHROME) console.log('  ATLANDI  O1–O3 (gerçek Chrome yok). Bu testler GEÇTİ sayılmadı.');
else {
  test('O1 beş kusur: yanlış atıf, uzun madde, tutmayan hesap, matris/not çelişkisi teslimden önce düzelir ve yeniden denetlenir; desteksiz sayı açık kalır; tek geri al', async () => {
    const r = await kos(ink, O1);
    ['CITATION_MISMATCH@2', 'CALCULATION_MISMATCH@4', 'NOTES_FACT_CONFLICT@5'].forEach((c) => assert.ok(r.q0.includes(c), 'başlangıçta yok: ' + c + ' / ' + r.q0.join(',')));
    assert.ok(r.q0.some((c) => /^LONG_BULLETS@3|^TEXT_OVERFLOW@3/.test(c)), 'uzun madde bulgusu yok: ' + r.q0.join(','));
    ['CITATION_MISMATCH@2', 'CALCULATION_MISMATCH@4', 'NOTES_FACT_CONFLICT@5', 'LONG_BULLETS@3'].forEach((c) => assert.ok(!r.q1.includes(c), 'kapanmadı: ' + c + ' / yapılan: ' + JSON.stringify(r.yap) + ' / ' + r.q1.join(',')));
    assert.ok(r.q1.some((c) => /^UNVERIFIED_NUMBERS@6|^UNSUPPORTED_NUMERIC_CLAIM@6/.test(c)), 'desteksiz sayı açık kalmalı: ' + r.q1.join(','));
    assert.match(r.txt[1], /fell to 18% in screening trials \[1(?:, ?3)?\]\./, 'atıf tam destekli kaynağa: ' + r.txt[1]);
    assert.match(r.txt[3], /PPV = 90 \/ \(90 \+ 40\) = 0\.69/, 'hesap: ' + r.txt[3]);
    assert.match(r.txt[4], /Rows show the test result \(Test positive \/ Test negative\) and columns show the actual condition/, 'not: ' + r.txt[4]);
    assert.match(r.txt[5], /37% in every program studied/, 'desteksiz iddia kendiliğinden değişmez');
    assert.equal(r.du, 1, 'tek geri al adımı'); assert.match(r.geri[3], /= 0\.80/); assert.match(r.geri[4], /\|\| Rows show the actual disease status/); assert.match(r.geri[1], /\[2\]\./, 'atıf geri');
  });
  test('O2 Medical 12 → 11 (RC §5): teslim öncesi akış tek asetatı erteler (istek yok, hak harcanmaz, eksik açık, sayım dolgusu yok); panelde "Eksik bölümü oluştur" → TEK asetat_uret (bütçe 2, kayıtlı parçalar); kanıt yeterli → 12, plan kimliği korunur; sunucu red → 11 açık taslak, dolgu yok', async () => {
    let r = await kos(ink, O2(TA_OK, PS));
    assert.ok(r.q0.includes('SLIDE_COUNT_UNDER'), r.q0.join(','));
    assert.deepEqual([r.oto.n, r.oto.istek, r.oto.ek, r.oto.ertele], [11, 0, 0, 1], 'teslim öncesi: istek yok, öğrenci hakkı harcanmadı, ertelendi: ' + JSON.stringify(r.oto));
    assert.ok(r.oto.ertelenen >= 1, JSON.stringify(r.oto)); assert.ok(r.oto.q.includes('SLIDE_COUNT_UNDER'), 'eksik gizlenmedi (bölme/grafik dolgusu yok): ' + r.oto.q.join(','));
    assert.ok(r.dugme && /Limitations of screening programmes/.test(r.dugme), 'panelde öğrencinin yolu: ' + r.dugme); assert.equal(r.dugmeSatir, 'sayim', 'SLIDE_COUNT_UNDER satırında'); assert.equal(r.dugmeSay, 1, 'tek düğme');
    assert.equal(r.tek.length, 1, 'tek istek'); assert.equal(r.tek[0].action, 'asetat_uret'); assert.equal(r.tek[0].butce, 2); assert.deepEqual(r.tek[0].plan, { id: 'p12', baslik: 'Limitations of screening programmes', amac: 'critique' });
    assert.equal(r.n, 12, 'kapak + 9 içerik + kaynakça + son = 12 (istek)'); assert.equal(r.yeni.length, 1); assert.equal(r.yeni[0].t, 'Limitations of screening programmes'); assert.equal(r.yeni[0].plan.neden, 'tek_asetat');
    assert.match(r.yeni[0].not, /^Read each point aloud/); assert.ok(!r.q1.includes('SLIDE_COUNT_UNDER'), r.q1.join(',')); assert.equal(r.ek, 1);
    r = await kos(ink, O2({ v: 1, durum: 'red', neden: 'kanit_yok', deneme: [{ saglayici: 'gemini', durum: 'tamam', karar: 'kanit_yok' }] }, PS));
    assert.equal(r.n, 11, 'eklenmez'); assert.equal(r.yeni.length, 0); assert.equal(r.red, 'kanit_yok'); assert.ok(r.q1.includes('SLIDE_COUNT_UNDER'), 'eksik taslak açık kalır'); assert.equal(r.pv, false, 'önizleme yok');
    r = await kos(ink, O2(Object.assign({}, TA_OK, { slide: Object.assign({}, TA_OK.slide, { maddeler: ['Screening misses 30% of cases [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]'] }) }), PS));
    assert.equal(r.n, 11, 'parçada olmayan sayı istemcide de reddedilir'); assert.equal(r.red, 'istemci');
  });
  /* #95-R3 §7: ortak ek çağrı kapısı (istemci). Sunucu tarafı (bilet, sayaç, kilit) sunum-84-motor R3-TA*. */
  test('O4 ek çağrı bütçesi istemcide: biletsiz çağrı yok; hak istekten önce TAM ayrılır (eşzamanlı ikinci istek çağrı yapmaz); yanıt gelmezse harcanmış; Gemini başarılı → 1 harcanır, kalan 1; sunucunun kalan bildirimi esas', async () => {
    const S = `var o = {}; var D = ${JSON.stringify(MED12(PS))}; X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1'); await bekle(300);
      window.__tek = []; var Z = { t: 'Limitations of screening programmes', id: 'p12', amac: 'critique' };
      X.ic('imTekCagir = function (ad, g) { window.__tek.push(g); return new Promise(function () {}); }; 1');      /* yanıt hiç gelmez (zaman aşımı) */
      X.ic('window.__p1 = imTekAsetat(deck, ' + JSON.stringify(Z) + '); window.__p2 = imTekAsetat(deck, ' + JSON.stringify(Z) + '); 1'); await bekle(50);
      o.es = { istek: window.__tek.length, ek: X.ic('deck.yol.ekCagri'), b0: window.__tek[0] && window.__tek[0].butce, bilet: !!(window.__tek[0] && window.__tek[0].bilet) }; o.p2 = await X.ic('window.__p2');
      X.ic('deck.yol.ekCagri = 0; imTekCagir = function (ad, g) { window.__tek.push(g); return Promise.resolve(' + JSON.stringify(${JSON.stringify(TA_OK)}) + '); }; 1'); window.__tek = [];
      o.a = await X.ic('imTekAsetat(deck, ' + JSON.stringify(Z) + ')'); o.ekA = X.ic('deck.yol.ekCagri'); o.b2 = null;
      await X.ic('imTekAsetat(deck, ' + JSON.stringify(Z) + ')'); o.b2 = window.__tek[1] && window.__tek[1].butce; o.ekB = X.ic('deck.yol.ekCagri');
      o.c = await X.ic('imTekAsetat(deck, ' + JSON.stringify(Z) + ')'); o.nC = window.__tek.length;
      X.ic('deck.yol.ekCagri = 0; imTekCagir = function (ad, g) { window.__tek.push(g); return Promise.resolve({ v: 1, durum: "butce", kalan: 0, rid: "x" }); }; 1'); window.__tek = [];
      o.s = await X.ic('imTekAsetat(deck, ' + JSON.stringify(Z) + ')'); o.ekS = X.ic('deck.yol.ekCagri');
      X.ic('delete deck.yol.ekBilet; deck.yol.ekCagri = 0; 1'); window.__tek = []; o.yok = await X.ic('imTekAsetat(deck, ' + JSON.stringify(Z) + ')'); o.nYok = window.__tek.length; R.o = o;`;
    const r = await kos(ink, S);
    assert.deepEqual(r.es, { istek: 1, ek: 2, b0: 2, bilet: true }, 'yanıtsız ilk istek iki hakkı birden ayırır, bileti taşır: ' + JSON.stringify(r.es));
    assert.deepEqual(r.p2, { red: 'butce' }, 'eşzamanlı ikinci istek gönderilmez');
    assert.ok(r.a && r.a.b, 'Gemini başarılı'); assert.equal(r.ekA, 1, 'tek deneme harcandı, kalan iade'); assert.equal(r.b2, 1, 'ikinci istek yalnız kalan 1 hakla'); assert.equal(r.ekB, 2);
    assert.deepEqual([r.c, r.nC], [{ red: 'butce' }, 2], 'iki hak bitince üçüncü ek istek yok');
    assert.deepEqual([r.s && r.s.red, r.ekS], ['butce', 2], 'sunucu kalan 0 derse istemci de tükenmiş sayar');
    assert.deepEqual([r.yok, r.nYok], [{ red: 'bilet' }, 0], 'biletsiz deste: ek çağrı yok');
  });
  test('O5 tek asetat anlam denetimi: aynı sayı kaynakta BAŞKA olay için geçiyor → red (destek); konu dışı madde → red; komşu asetatı yineleyen madde → red (tekrar); hepsinde öteki asetatlar birebir aynı, taslak eksik kalır', async () => {
    const PS2 = PS.concat(['In the 2019 trial, 30% of participants dropped out before the second screening round.']);
    const yan = (b) => Object.assign({}, TA_OK, { slide: Object.assign({}, TA_OK.slide, { maddeler: b }) });
    const durum = async (b, y) => { const S = O2(y || yan(b), PS2) + `; o.sonra = JSON.stringify(X.ic('deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.text || ""; }).join("|"); })')); R.o = o;`; return kos(ink, S); };
    const taban = await durum(null, { v: 1, durum: 'red', neden: 'kanit_yok', deneme: [{ saglayici: 'gemini', durum: 'tamam', karar: 'kanit_yok' }] });      /* sunucu reddiyle aynı akış: öteki otomatik onarımlar dahil */
    let r = await durum(['Screening misses 30% of disease cases [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]']);
    assert.deepEqual([r.n, r.red], [11, 'destek'], 'aynı sayı başka olay (bırakma oranı ≠ kaçırılan vaka)'); assert.equal(r.sonra, taban.sonra, 'öteki asetatlar sunucu reddindeki akışla birebir aynı');
    r = await durum(['Quarterly revenue of hospital groups rose sharply last year [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]']); assert.deepEqual([r.n, r.red], [11, 'destek'], 'konu dışı madde');
    const P3 = PS.concat(['A false positive labels a healthy person as sick.']);
    r = await kos(ink, O2(yan(['A false positive labels a healthy person as sick [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]']), P3));
    assert.deepEqual([r.n, r.red], [11, 'tekrar'], 'komşu asetatın maddesini yineliyor (False positives asetatı)');
  });
  /* #95-R4 B01-B (Codex final denetimi): tek asetat yolunda her görünür atıf kendi iddiasını desteklemeli; not da aynı kaynak/sayı sözleşmesinden
     geçer. Gerçek Chrome, gerçek panel tıklaması (RC §5) → imTekAsetat → imBolumUygula; taklit yalnız 'asetat_uret' yanıtı. Yanlış atıf ve yanlış not PDF
     (slideHTML = [data-pdf] yazdırma kutusunun içeriği) ve gerçek PPTX'e (exportPptx, konuşmacı notu dahil) girmez. */
  const PS6 = PS.concat(['Follow-up biopsy rates increased by 20% after programme expansion in 2023.']);
  const yan6 = (b, not) => Object.assign({}, TA_OK, { slide: Object.assign({}, TA_OK.slide, { maddeler: b, not }) });
  const B_COK = ['Screening programmes can produce false positives that lead to unnecessary follow-up [1, 2]', 'Follow-up biopsy rates increased by 20% after programme expansion in 2023 [2]'];
  const NOT_OK = 'Follow-up biopsy rates increased by 20% after programme expansion in 2023 [2]. Pause here and invite questions from the audience.';      /* #95-R4H B01: eski olumlu not kaynakta olmayan iddia taşıyordu ("every extra biopsy carries cost and anxiety"); iddiasız yönerge */
  const O6 = (y) => O2(y, PS6) + `; o.mesaj = JSON.stringify([].concat(X.ic('(imRapor.get(deck) || {}).yapilan || []'), o.elleMsg ? [o.elleMsg] : [])); o.tekNot = X.ic('(function(){ var s = deck.slides.filter(function (s) { return s.plan && s.plan.id === "p12"; })[0]; return s ? s.notes : null; })()');
    o.pdf = X.ic('deck.slides.map(slideHTML).join(" ")').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
    if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (q) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return q && q.fileName; }); };
      try { await X.ic('exportPptx(null)'); } catch (e) { o.pptxHata = String(e && e.message || e); } o.pptx = window.__pptx[window.__pptx.length - 1] || null; } R.o = o;`;
  const pptxMetin = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return Object.keys(z).filter((k) => /^ppt\/(slides|notesSlides)\/\w+\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | '); };
  test('O6 tek asetat atıf ve not doğrulaması: çok atıflı maddede desteklemeyen [1] düşer; ters yönlü + geçersiz atıflı not kullanılmaz (standart not, neden söylenir); atıf metnin ortasındaysa içerik reddedilir; doğru gövde + doğru not birebir kalır; yanlış atıf/not PDF ve PPTX\'e girmez', async () => {
    /* 1) çok atıflı madde, yalnız biri destekliyor + not "fell by 20% [777]" (kaynak: increased) */
    let r = await kos(ink, O6(yan6(B_COK, 'Follow-up biopsy rates fell by 20% after programme expansion [777].')), true);
    assert.equal(r.n, 12, 'asetat eklendi'); assert.equal(r.yeni.length, 1); const y = r.yeni[0];
    assert.match(y.txt, /unnecessary follow-up \[2\]/, 'desteklemeyen [1] çıkarıldı: ' + y.txt); assert.doesNotMatch(y.txt, /\[1, 2\]|\[1\]/);
    assert.deepEqual(y.src.length, 1, 'kaynak bağı yalnız destekleyen: ' + JSON.stringify(y.src));
    assert.doesNotMatch(y.not, /fell|777/, 'yanlış not kullanılmadı: ' + y.not); assert.match(y.not, /Written from the cited source passages/, 'deterministik not (yeni olgu taşımaz)');
    assert.match(String(r.mesaj || ''), /could not be verified|doğrulanamadı/, 'karşılanmayan gereksinim söylenir: ' + r.mesaj);
    assert.doesNotMatch(r.pdf, /fell by 20%|777|follow-up \[1, 2\]/, 'PDF yanlış not/atıf taşımaz'); assert.match(r.pdf, /unnecessary follow-up \[2\]/, 'PDF yeni asetat');
    if (!BUNDLE) console.log('  ATLANDI  O6 PPTX — PPTXGEN_BUNDLE yok (PDF denetlendi)');
    else { assert.ok(r.pptx, 'PPTX üretildi ' + (r.pptxHata || '')); const px = pptxMetin(r.pptx); assert.match(px, /unnecessary follow-up \[2\]/); assert.doesNotMatch(px, /fell by 20%|777|\[1, 2\]/, 'PPTX (notlar dahil) yanlış atıf/not taşımaz'); }
    /* 2) not atıfsız ama yönü ters ("fell" ↔ kaynak "increased") → kullanılmaz */
    r = await kos(ink, O6(yan6(B_COK, 'Follow-up biopsy rates fell by 20% after programme expansion in 2023.')));
    assert.equal(r.yeni.length, 1); assert.doesNotMatch(r.yeni[0].not, /fell/, 'ters yönlü not kullanılmadı');
    /* 3) gövdede ters yön → red (destek); atıf ortada ve ayrılamaz → red */
    r = await kos(ink, O6(yan6(['Screening programmes can produce false positives that lead to unnecessary follow-up [2]', 'Follow-up biopsy rates fell by 20% after programme expansion in 2023 [2]'], NOT_OK)));
    assert.deepEqual([r.n, r.red], [11, 'destek'], 'gövdede ters yön');
    r = await kos(ink, O6(yan6(['Screening programmes [1] can produce false positives that lead to unnecessary follow-up [2]', B_COK[1]], NOT_OK)));
    assert.deepEqual([r.n, r.red], [11, 'destek'], 'ortadaki desteksiz atıf ayrılamaz → red');
    /* 4) pozitif kontrol: doğru gövde + doğru not birebir */
    r = await kos(ink, O6(yan6(['Screening programmes can produce false positives that lead to unnecessary follow-up [2]', B_COK[1]], NOT_OK)), true);
    assert.equal(r.n, 12); assert.equal(r.yeni[0].not, NOT_OK, 'doğru not birebir'); assert.match(r.yeni[0].txt, /follow-up \[2\]\n?[\s\S]*in 2023 \[2\]/);
    assert.doesNotMatch(String(r.mesaj || ''), /could not be verified|doğrulanamadı|unsupported citation/, 'pozitifte uyarı yok: ' + r.mesaj);
    if (BUNDLE) { const px = pptxMetin(r.pptx); assert.ok(px.includes('Pause here and invite questions from the audience'), 'PPTX doğru not'); }
  });
  test('O6-M mutasyon: atıf başına destek "herhangi biri"ne döner ve not denetimi kaldırılırsa yanlış [1, 2] ve yanlış not geri gelir', async () => {
    let m = degis(ink, "        var iyi = at.filter(function (n, i) { return at.indexOf(n) === i && N[n] && dest(m, N[n]); }); if (!iyi.length) { red = 'destek'; return; }",
      "        var iyi = at.some(function (n) { return N[n] && dest(m, N[n]); }) ? at.filter(function (n, i) { return at.indexOf(n) === i && N[n]; }) : []; if (!iyi.length) { red = 'destek'; return; }");
    m = degis(m, '  var imTekNot = function (not, N, kayN, B, K, dest) { if (!not) return null;', '  var imTekNot = function (not, N, kayN, B, K, dest) { return null;');
    const dog = (kaynak) => kos(kaynak, `var o = {}; var D = ${JSON.stringify(MED12(PS6))}; X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1'); await bekle(300);
      X.ic('imTekCagir = function () { return Promise.resolve(' + JSON.stringify(${JSON.stringify(yan6(B_COK, 'Follow-up biopsy rates fell by 20% after programme expansion [777].'))}) + '); }; 1');
      o.h = await X.ic('imTekAsetat(deck, { t: "Limitations of screening programmes", id: "p12", amac: "critique" })'); R.o = o;`);
    const once = (await dog(ink)).h; assert.match(once.b[0], /follow-up \[2\]$/); assert.equal(once.not, ''); assert.equal(once.notRed, 'atif'); assert.equal(once.atifCik, 1);
    const r = (await dog(m)).h;
    assert.match(r.b[0], /\[1, 2\]/, 'mutasyon ısırmadı (atıf)'); assert.match(r.not, /fell by 20%/, 'mutasyon ısırmadı (not)');
  });
  test('O3 mutasyon: akduz uygulaması, birebir kaynak desteği ve panel düğmesi kaldırılınca O1/O2 düşer; eski teslim öncesi tek asetat geri gelirse O2 yakalar', async () => {
    let m = degis(ink, "      if (is.tur === 'akduz') { if (!sz) return false;", "      if (is.tur === 'akduz') { return false;");
    let r = await kos(m, O1); assert.ok(r.q1.includes('CALCULATION_MISMATCH@4'), 'mutasyon ısırmadı (hesap)');
    m = degis(ink, 'tam: ck.length > 0 && (en >= 1 || bire) && bglm };', 'tam: ck.length > 0 && en >= 1 && bglm };');
    r = await kos(m, O1); assert.ok(r.q1.includes('CITATION_MISMATCH@2'), 'mutasyon ısırmadı (birebir destek → onaysız atıf)');
    m = degis(ink, "(q.k === 'sayim' && q.x.some(function (z) { return z.code === 'SLIDE_COUNT_UNDER'; }))", 'false');
    r = await kos(m, O2(TA_OK, PS)); assert.deepEqual([r.dugme, r.yeni.length], [null, 0], 'mutasyon ısırmadı (panel düğmesi: ertelenen tek asetatın öğrenci yolu)');
    m = degis(ink, 'var tekP = Promise.resolve(null);', 'var tekP = dz0 ? imTekAsetat(d, dz0) : Promise.resolve(null);');
    r = await kos(m, O2(TA_OK, PS)); assert.deepEqual([r.oto.istek, r.oto.ek], [1, 1], 'mutasyon ısırmadı (eski teslim öncesi tek asetat: istek + hak; O2 bunu yakalar)');
  });
}
summary();
