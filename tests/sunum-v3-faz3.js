/* MASTER V3 · FAZ 3 — ÖĞRENCİ ÖNCE: AKILLI ONARIM VE ASETAT YENİDEN OLUŞTURMA (F3-01…F3-12) ve Faz 2 devri (D01, F3-02)
   A: kaynak sözleşmeleri (EN karşılıkları, öğrenci arayüzünde puan yok, yetki yolu tek).
   C: GERÇEK Chrome, gerçek acadex-ink.js (kanca yalnız closure'a eval): taklit olan yalnız 'asetat_uret' yanıtı (imTekCagir) ve gerektiğinde bulgu listesi.
      C1 D01 diyagram ilişkisi: paralel etkenler zincir olmaz; süreç/döngü/desteklenen neden zinciri; kısmi destek yalnız desteklenen kenarlar.
      C2 F3-02 birim boyutu: kW ≠ kWh, bağlam güç diyorsa enerji birimine çevrilmez (tersi de), yan cümle ayrımı.
      C3 F3-07 yeniden oluşturma (programatik): istek yalnız hedefin kimliği/maddeleri; asetat sırası değişse de YALNIZ hedef değişir; tek geri al birebir;
         bayat öneri, sahte başarı (kaynakta olmayan sayı), sunucu reddi, biletsiz, bütçe bitmiş, tablo asetatı → sunum değişmez; kayıt/yeniden açma; PDF/PPTX.
      C4 arayüz: satırdaki "Asetatı yeniden oluştur" → önizleme (eski | önerilen) → uygula → geri al; kategori toplu onarım yalnız o kategoriyi değiştirir,
         sonuç sayımı dürüst; eksik bölüm oluştur → kaynakçadan önce eklenir, tek geri al.
   NE SINAMAZ: canlı Gemini/Groq; taklit model yanıtının kalitesi canlı başarı değildir (rapor bunu ayrıca söyler). Chrome yoksa C ATLANDI (geçti sayılmaz).
   Sunucu tarafı (asetat_uret yeniden kipi: yetki kaydı, başlık kayıttan, ortak EK_HAK) tests/sunum-84-motor.js F3-YO1…F3-YO3'te. */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner('sunum-v3-faz3');
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const kos = (govde, pptx, kaynak) => { const Z = duzenek({ ink: (kaynak || ink).replace(SON, KANCA + SON) }); let h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  if (pptx && BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + require('node:url').pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
  return Z.kos('f3.html', 'f3' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=120000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const BAYAT = read('tests/sunum-93-bayat.js'), cutB = (a, b) => { const i = BAYAT.indexOf(a), j = BAYAT.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim: ' + a); return BAYAT.slice(i, j); };
const unzip = new Function('zlib', 'assert', 'return (' + cutB('const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlib, assert);
const xmlMetin = new Function('return (' + cutB('const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();
const pptxMetin = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return Object.keys(z).filter((k) => /^ppt\/(slides|notesSlides)\/\w+\d+\.xml$/.test(k)).map((k) => xmlMetin(z[k])).join(' | '); };
const kyH = new Function(ink.match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const kyn = (n, ms) => { const url = 'https://ornek' + n + '.org/a', sid = 'w' + kyH(url); return { sid, n, kid: n, tur: 'web', url, baslik: 'Source ' + n, site: 'ornek' + n + '.org', tarih: '2024', erisim: '2026', apa: 'APA ' + n, ref: null, kalite: { guvenilir: null, sendika: null },
  parca: ms.map((m) => ({ pid: 'p' + kyH(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const U = (id, b) => ({ id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 });
const L = (id, t, b, ek) => Object.assign({ id, lay: 'list', v: 0, notes: 'This slide explains ' + t.toLowerCase() + ' and why it matters for reading screening results correctly.', els: [H(id, t), U(id, b)] }, ek || {});

/* ---------- A: kaynak sözleşmeleri ---------- */
const blok = (a, b) => { const i = ink.indexOf(a), j = ink.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'blok: ' + a.slice(0, 40)); return ink.slice(i, j); };
const anah = (s) => (s.match(/(?:^|[{,]\s*)([a-z_]+):\s*'/g) || []).map((x) => x.replace(/[{,\s:']/g, ''));
test('F3-09 TR/EN: yeniden oluşturma/eksik bölüm nedenlerinin (IM_YO_TR) ve kategori eylemlerinin (IM_KAT_EYLEM) hepsinin İngilizce karşılığı var', () => {
  const tr = anah(blok('  var IM_YO_TR = {', '  var imYoNeden')), en = anah(blok('    var f3En = {', "    if (typeof IM_YO_TR === 'object') Object.keys(IM_YO_TR)"));
  assert.ok(tr.length >= 25, 'nedenler okundu: ' + tr.length); tr.forEach((k) => assert.ok(en.includes(k), 'EN yok: ' + k));
  const ke = anah(blok('  var IM_KAT_EYLEM = {', '      /* MASTER V3 F3-08 */')), keEn = blok("    if (typeof IM_KAT_EYLEM === 'object') Object.keys(IM_KAT_EYLEM).forEach", '\n');
  assert.deepEqual(ke, ['sayi', 'kanit', 'icerik', 'yerlesim', 'kapsam', 'tasarim', 'diger'], 'yedi kategori'); ke.forEach((k) => assert.ok(new RegExp('\\b' + k + ": '").test(keEn), 'EN eylem yok: ' + k));
});
test('F3-03 kanıt yetersizken seçenekler eylem adıyla ayırt edilir (temkinli ifade / maddeyi kaldır / kaynak ekle); her etiketin İngilizcesi var; bilinmeyen seçenek eski tür etiketine düşer', () => {
  const m = ink.match(/var ON_SEC_TR = \{([^}]+)\}/); assert.ok(m, 'ON_SEC_TR yok'); const et = (m[1].match(/'([^']+)'/g) || []).map((x) => x.slice(1, -1));
  assert.deepEqual(m[1].match(/([a-z]+):/g).map((x) => x.slice(0, -1)), ['temkinli', 'kaldir', 'kaynak', 'atifdz', 'yenikaynak']); assert.equal(new Set(et).size, et.length, 'etiketler farklı');
  et.forEach((x) => assert.ok(ink.includes("'" + x + "': '"), 'EN yok: ' + x));
  assert.match(ink, /data-on-sec="' \+ i \+ '" aria-pressed="' \+ \(i === \(onS\.sec \|\| 0\)\) \+ '">' \+ \(ON_SEC_TR\[q\.secenek\] \|\| ON_TUR_TR\[q\.tur\]\)/);
});
test('F3-09/F3-10 öğrenci arayüzüne puan dönmez; yeniden oluşturma tek yetki yolunu kullanır (imTekAsetat → asetat_uret), ikinci çağrı yeri yok', () => {
  const f3 = blok('  /* MASTER V3 F3-07 ASETATI YENİDEN OLUŞTUR', '  /* P03 A: MEVCUT bileşendeki') + blok('  var imYoOnizle = function', '  var imOnizle = function');
  const f3m = f3.split('\n').filter((l) => !/^  var AC4_[A-Z_]+ = /.test(l)).join('\n');      /* MEDIUM TARGETED (21.12.2026): bölümleme aralığı AC-4A kodunu da kapsar; öğrenciye görünmeyen kural sabitleri (ör. "puan başına" ayıklayan AC4_PARCA_DISI) arayüz metni değildir */
  assert.doesNotMatch(f3m, /puan|\/100|score|kalite N/i, 'yeni arayüz metninde puan yok');
  assert.equal((f3.match(/imTekAsetat\(/g) || []).length, 1, 'tek çağrı yeri'); assert.doesNotMatch(f3, /\bfn\('sunum-research'|imTekCagir\(|functions\.invoke/, 'doğrudan ağ çağrısı yok');
  assert.match(f3, /if \(imYoImza\(s\) !== o\.imza\) return \{ red: 'degisti' \};/, 'imza denetimi uygulamadan önce');
  assert.match(f3, /if \(imTasar\(s\)\) \{ s\.lay = Y\.lay;/, 'taşarsa eski asetat yerine konur');
});

/* ---------- C: gerçek Chrome ---------- */
const PS1 = ['Screening tests are applied to people without symptoms to find disease early.', 'Early detection aims to make treatment easier and more effective.'];
const PS2 = ['Screening programmes can produce false positives that lead to unnecessary follow-up.', 'Overdiagnosis detects conditions that would never cause symptoms.'];
const REG = (ek) => { const S = [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Interpreting Medical Screening Results')] },
  L('m1', 'Screening goals', ['Screening tests are applied to people without symptoms to find disease early [1].', 'Early detection aims to make treatment easier [1].'], { plan: { id: 'p1', amac: 'context', tur: 'list' } }),
  L('m2', 'Harms of screening', ['Screening is harmless in almost every programme.', 'Follow-up is rarely needed.'], { plan: { id: 'p2', amac: 'critique', tur: 'list' } }),
  { id: 'm3', lay: 'table', notes: 'Rows show the test result.', plan: { id: 'p3', amac: 'evidence', tur: 'table' }, els: [H('m3', 'Two-by-two table'), { id: 'm3t', type: 'table', x: 70, y: 150, w: 820, h: 300, size: 20, table: { headers: ['', 'Disease', 'No disease'], rows: [['Positive', 'TP', 'FP'], ['Negative', 'FN', 'TN']] } }] },
  L('m4', 'Choosing a programme', ['Programmes weigh benefit, harm and cost together [1].', 'Local context changes the right choice [1].'], { plan: { id: 'p4', amac: 'implication', tur: 'list' } }),
  { id: 'kc', lay: 'refs', notes: '', els: [H('kc', 'References'), U('kc', ['[1] APA 1', '[2] APA 2'])] },
  { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }];
  return Object.assign({ id: 'df3', title: 'Interpreting Medical Screening Results', lang: 'en', cur: 0, kaynaklar: [kyn(1, PS1), kyn(2, PS2)], slides: S,
    yol: { k: 'research', tam: 1, istek: 7, uret: S.map((s) => String(s.id)), dusen: [{ id: 'p6', baslik: 'Limitations of screening programmes', amac: 'critique', neden: 'bos' }], ekBilet: { p: '{"v":1}', sig: '0'.repeat(64) } } }, ek || {}); };
const YO_OK = (b, not) => ({ v: 1, durum: 'tamam', saglayici: 'gemini', mod: 'yeniden', deneme: [{ saglayici: 'gemini', durum: 'tamam', karar: 'ok' }],
  slide: { id: 'p2', baslik: 'Harms of screening', maddeler: b || ['Screening programmes can produce false positives that lead to unnecessary follow-up [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]'],
    not: not === undefined ? 'Read each point aloud, then pause and invite questions from the audience.' : not, kaynak: [2] } });
const YUKLE = (D) => `X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(${JSON.stringify(D)})) + '); renderAll(); 1'); await bekle(400);`;
const TAKLIT = (yanit) => `window.__tek = []; X.ic('imTekCagir = function (ad, g) { window.__tek.push(JSON.parse(JSON.stringify(g))); return Promise.resolve(' + JSON.stringify(${JSON.stringify(yanit)}) + '); }; 1');`;
const SLAYT = "X.ic('deck.slides.map(function (s) { return JSON.stringify(s); })')";

if (!CHROME) console.log('  ATLANDI  C1–C4 (gerçek Chrome yok — CHROME_BIN ile yol verin). Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 D01 diyagram ilişkisi: bağımsız etkenler (kenarı hiçbir cümle desteklemiyor) paralel → zincir yok; süreç/döngü korunur; desteklenen neden zinciri kalır; kısmi destekte yalnız desteklenen kenar', async () => {
    const o = await kos(`var o = {}; var dg = function (g, t, b, n, ek) { var r = X.ic('dgIliski(' + JSON.stringify(g) + ',' + JSON.stringify(t) + ',' + JSON.stringify(b) + ',' + JSON.stringify(n || '') + ',' + JSON.stringify(ek || []) + ')'); return r ? { tur: r.tur, E: r.E, dusen: r.dusen } : null; };
      var F = { nodes: ['Low albedo', 'Vegetation loss', 'Waste heat', 'Building density'], edges: [[0, 1], [1, 2], [2, 3]] };
      o.par = dg(F, 'Drivers of the urban heat island', ['Low albedo surfaces absorb more solar radiation.', 'Vegetation loss reduces evaporative cooling.', 'Waste heat from vehicles warms the air.', 'Building density blocks wind flow.']);
      o.surec = dg(F, 'Implementation process', ['Step 1 survey', 'Step 2 design']);
      o.dongu = dg({ nodes: ['Plan', 'Act', 'Review'], edges: [[0, 1], [1, 2], [2, 0]] }, 'Improvement loop', []);
      var C = { nodes: ['Deforestation', 'Soil erosion', 'Flooding'], edges: [[0, 1], [1, 2]] };
      o.neden = dg(C, 'Land degradation', ['Deforestation accelerates soil erosion on steep slopes.', 'Soil erosion raises flooding risk downstream.']);
      o.kismi = dg(C, 'Land degradation', ['Deforestation accelerates soil erosion on steep slopes.', 'Flooding damages homes.']);
      o.kaynak = dg(C, 'Land degradation', ['Deforestation matters.', 'Flooding matters.'], '', ['Deforestation accelerates soil erosion on steep slopes.', 'Soil erosion raises flooding risk downstream.']);
      var fr = function (sl) { var out = X.ic('fromResearch(' + JSON.stringify({ title: 'T', slides: [sl] }) + ')'); var x = arr(out.items)[0] || {}; return { k: x.k, dgPar: x.dgPar || 0, veri: !!x.data }; }; var arr = function (a) { return Array.isArray(a) ? a : []; };
      o.frPar = fr({ title: 'Drivers of the urban heat island', kind: 'diagram', bullets: ['Low albedo surfaces absorb more solar radiation.', 'Vegetation loss reduces evaporative cooling.', 'Waste heat from vehicles warms the air.', 'Building density blocks wind flow.'], diagram: F, notes: 'n', src: [] });
      o.frNed = fr({ title: 'Land degradation', kind: 'diagram', bullets: ['Deforestation accelerates soil erosion on steep slopes.', 'Soil erosion raises flooding risk downstream.'], diagram: C, notes: 'n', src: [] });
      R.o = o;`);
    assert.deepEqual([o.par.tur, o.par.E.length, o.par.dusen], ['paralel', 0, 3], 'bağımsız etkenler zincire bağlanmaz: ' + JSON.stringify(o.par));
    assert.equal(o.surec.tur, 'surec'); assert.equal(o.dongu.tur, 'dongu');
    assert.deepEqual([o.neden.tur, o.neden.E.length], ['neden', 2], 'her kenarın iki ucu aynı cümlede');
    assert.deepEqual([o.kismi.tur, o.kismi.E, o.kismi.dusen], ['kismi', [[0, 1]], 1], 'desteklenmeyen kenar düşer, uydurulmaz');
    assert.equal(o.kaynak.tur, 'neden', 'kenar desteği kaynağın kendi cümlesinden de gelebilir');
    assert.deepEqual([o.frPar.k, o.frPar.dgPar], ['list', 3], 'fromResearch: paralel etkenler şema değil liste (3 desteksiz kenar söylenir): ' + JSON.stringify(o.frPar));
    assert.deepEqual([o.frNed.k, o.frNed.veri], ['diagram', true], 'fromResearch: desteklenen neden zinciri şema kalır: ' + JSON.stringify(o.frNed));
  });
  test('C2 F3-02 birim boyutu: "kurulu güç" bağlamındaki değer kaynakta MWh diye geçiyor diye enerji birimine çevrilmez; "yıllık üretim" güç birimine çevrilmez; bağlam yoksa ya da doğru boyutsa engel yok; yan cümle ayrı okunur', async () => {
    const o = await kos(`var b = function (t, fx) { return X.ic('imBirimBoyut(' + JSON.stringify(t) + ',' + JSON.stringify(fx) + ')'); }; R.o = {
      gucE: b('Kurulu güç 2 MWh [1]', { ham: '2', eski: 'MW', yeni: 'MWh' }), enrG: b('Yıllık üretim 40 GW [1]', { ham: '40', eski: 'GWh', yeni: 'GW' }), enInst: b('Installed power reached 3.5 GWh [2]', { ham: '3.5', eski: 'GW', yeni: 'GWh' }),
      dogruE: b('Yıllık üretim 40 GWh [1]', { ham: '40', eski: 'GW', yeni: 'GWh' }), dogruG: b('Kurulu güç 2 MW', { ham: '2', eski: 'MWh', yeni: 'MW' }), notr: b('Proje 2 MWh', { ham: '2', eski: 'MW', yeni: 'MWh' }),
      yan: b('Kurulu güç 1 MW; yıllık üretim 2 MWh', { ham: '2', eski: 'MW', yeni: 'MWh' }), para: b('Bütçe 2 milyon', { ham: '2', eski: 'bin', yeni: 'milyon' }) };`);
    assert.equal(o.gucE, 'guc_baglam'); assert.equal(o.enrG, 'enerji_baglam'); assert.equal(o.enInst, 'guc_baglam', 'İngilizce bağlam');
    assert.deepEqual([o.dogruE, o.dogruG, o.notr, o.yan, o.para], ['', '', '', '', ''], 'doğru boyut, bağlamsız satır, öteki yan cümle, boyutsuz birim engellenmez');
  });
  test('C3 F3-07 yeniden oluşturma: istek yalnız hedef kimliği + eski maddeler; asetat sırası değişse de YALNIZ hedef değişir (kimlik/başlık/plan kimliği aynı), tek geri al birebir; kayıt → yeniden açma; PDF/PPTX yeni metni taşır', async () => {
    const o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(YO_OK())}
      var once = ${SLAYT}, u0 = X.ic('undoS.length');
      var h = await X.ic('imYoIste(deck, "m2")'); o.istek = window.__tek.map(function (g) { return { action: g.action, plan: g.plan, mevcut: g.mevcut, komsu: g.komsu, butce: g.butce, nk: g.kaynaklar.length }; });
      o.red = h.red || null; X.ic('(function () { var i = deck.slides.findIndex(function (s) { return s.id === "m4"; }); var s = deck.slides.splice(i, 1)[0]; deck.slides.splice(1, 0, s); })(); 1');      /* sıra kayar */
      var sira = ${SLAYT}; o.r = X.ic('imYoUygula(deck, ' + JSON.stringify(h) + ')'); var sonra = ${SLAYT};
      o.degisen = sonra.map(function (s, i) { return s === sira[i] ? null : JSON.parse(s).id; }).filter(Boolean); var m2 = X.ic('deck.slides.filter(function (s) { return s.id === "m2"; })[0]');
      o.m2 = { t: X.ic('titleOf(deck.slides.filter(function (s) { return s.id === "m2"; })[0])'), plan: m2.plan, lay: m2.lay, src: m2.src, txt: m2.els.map(function (e) { return e.text || ''; }).join(' / '), not: m2.notes };
      o.undo = X.ic('undoS.length') - u0; o.tasma = X.ic('qaListe(deck).bulgu.filter(function (x) { return x.code === "TEXT_OVERFLOW" && x.slideIndex === deck.slides.findIndex(function (s) { return s.id === "m2"; }); }).length');
      o.pdf = X.ic('deck.slides.map(slideHTML).join(" ")').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
      if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (q) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return q && q.fileName; }); };
        try { await X.ic('exportPptx(null)'); } catch (e) { o.pptxHata = String(e && e.message || e); } o.pptx = window.__pptx[window.__pptx.length - 1] || null; }
      X.ic('store.uid = "u-f3"; store.saveLocal(deck); 1'); var kay = localStorage.getItem(X.ic('store.k("d." + deck.id)'));
      X.ic('deck = JSON.parse(' + JSON.stringify(kay) + '); renderAll(); 1'); await bekle(200); o.acik = X.ic('JSON.stringify(deck.slides.filter(function (s) { return s.id === "m2"; })[0].els.map(function (e) { return e.text || ""; }))');
      R.o = o;`, true);
    assert.equal(o.red, null, JSON.stringify(o)); assert.equal(o.istek.length, 1);
    const g = o.istek[0]; assert.deepEqual([g.action, g.plan.id, g.plan.mod, g.plan.baslik], ['asetat_uret', 'p2', 'yeniden', 'Harms of screening']);
    assert.deepEqual(g.mevcut, ['Screening is harmless in almost every programme.', 'Follow-up is rarely needed.'], 'eski maddeler yalnız bağlam');
    assert.ok(!g.komsu.includes('Harms of screening'), 'hedef komşu sayılmaz'); assert.ok(g.nk >= 1 && g.butce >= 1);
    assert.equal(o.r.ok, 1, JSON.stringify(o.r)); assert.deepEqual(o.degisen, ['m2'], 'yalnız hedef asetat değişti (sıra kaysa da kimlikle bulundu)');
    assert.equal(o.m2.t, 'Harms of screening'); assert.deepEqual([o.m2.plan.id, o.m2.plan.neden], ['p2', 'yeniden']); assert.equal(o.m2.lay, 'list');
    assert.match(o.m2.txt, /unnecessary follow-up \[2\]/); assert.doesNotMatch(o.m2.txt, /harmless|rarely/); assert.equal(o.m2.src.length, 1);
    assert.equal(o.undo, 1, 'tek geri al adımı'); assert.equal(o.tasma, 0, 'taşma yok');
    assert.match(o.pdf, /Overdiagnosis detects conditions/); assert.doesNotMatch(o.pdf, /harmless in almost every/);
    assert.match(o.acik, /Overdiagnosis detects conditions/, 'kayıt → yeniden açma: yeni içerik kalıcı');
    if (!BUNDLE) console.log('  ATLANDI  C3 PPTX — PPTXGEN_BUNDLE yok (PDF denetlendi)');
    else { assert.ok(o.pptx, 'PPTX üretildi ' + (o.pptxHata || '')); const px = pptxMetin(o.pptx); assert.match(px, /Overdiagnosis detects conditions/); assert.doesNotMatch(px, /harmless in almost every/); }
  });
  test('C3b F3-07 geri al ve güvenli ret: geri al birebir eski deste; bayat öneri (arada düzenleme), sahte başarı (kaynakta olmayan sayı), sunucu reddi, biletsiz, bütçe bitmiş, tablo asetatı → sunum değişmez, ağ çağrısı yalnız uygun durumda', async () => {
    const o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(YO_OK())}
      var d0 = ${SLAYT}; var h = await X.ic('imYoIste(deck, "m2")'); X.ic('imYoUygula(deck, ' + JSON.stringify(h) + '); 1'); X.ic('undo(); 1'); o.geri = JSON.stringify(${SLAYT}) === JSON.stringify(d0);
      h = await X.ic('imYoIste(deck, "m2")'); X.ic('deck.slides.filter(function (s) { return s.id === "m2"; })[0].els[1].text += "\\\\nEdited by the student."; 1'); var d1 = ${SLAYT};
      o.bayat = X.ic('imYoUygula(deck, ' + JSON.stringify(h) + ')').red; o.bayatAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d1);
      ${YUKLE(REG())} ${TAKLIT(YO_OK(['Screening programmes produce false positives in 40% of cases [2]', 'Overdiagnosis detects conditions that would never cause symptoms [2]']))}
      var d2 = ${SLAYT}; h = await X.ic('imYoIste(deck, "m2")'); o.sahte = h.red || 'GECTI'; o.sahteAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d2);
      ${TAKLIT({ v: 1, durum: 'red', neden: 'kanit_yok' })} h = await X.ic('imYoIste(deck, "m2")'); o.sunucu = h.red; o.sunucuAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d2);
      ${TAKLIT(YO_OK())} X.ic('deck.yol.ekBilet = null; 1'); h = await X.ic('imYoIste(deck, "m2")'); o.bilet = h.red; o.biletCagri = window.__tek.length;
      ${YUKLE(REG())} ${TAKLIT(YO_OK())} X.ic('deck.yol.ekCagri = 2; 1'); h = await X.ic('imYoIste(deck, "m2")'); o.butce = h.red; o.butceCagri = window.__tek.length;
      ${YUKLE(REG())} ${TAKLIT(YO_OK())} var d3 = ${SLAYT}; h = await X.ic('imYoIste(deck, "m3")'); o.tablo = h.red; o.tabloCagri = window.__tek.length; o.tabloAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d3);
      h = await X.ic('imYoIste(deck, "kc")'); o.kaynakca = h.red; h = await X.ic('imYoIste(deck, "yok")'); o.yok = h.red; R.o = o;`);
    assert.equal(o.geri, true, 'geri al birebir eski deste');
    assert.deepEqual([o.bayat, o.bayatAyni], ['degisti', true], 'arada düzenlenen asetata öneri uygulanmaz');
    assert.notEqual(o.sahte, 'GECTI', 'kaynakta olmayan sayı (40%) sahte başarı olmaz'); assert.equal(o.sahteAyni, true);
    assert.deepEqual([o.sunucu, o.sunucuAyni], ['kanit_yok', true]);
    assert.deepEqual([o.bilet, o.biletCagri], ['bilet', 0], 'biletsiz: çağrı yok'); assert.deepEqual([o.butce, o.butceCagri], ['butce', 0], 'bütçe bitmiş: çağrı yok (EK_HAK aşılmaz)');
    /* REBUILD 01 (18.12.2026): tablo asetatı artık yeniden oluşturulabilir (yalnız açıklama hücreleri ya da konuşmacı notu; tablo verisi kilitli). Bu taklit yanıt
       asetata uymuyor → öneri yok, sunum değişmez; istek gitti (eski sözleşme: 'veri', çağrı 0) */
    assert.ok(o.tablo && o.tablo !== 'veri', 'tablo asetatı istemci kapısında kapalı değil: ' + o.tablo); assert.equal(o.tabloCagri, 1); assert.equal(o.tabloAyni, true, 'uymayan yanıt tabloyu değiştirmez'); assert.equal(o.kaynakca, 'tur'); assert.equal(o.yok, 'tur');
  });
  /* Arayüz akışı: hedefli onarımı olmayan bir bulgu (yol tablosunda yalnız engel) asetat 3'e (m2) bağlı. Bulgu kuralının kendisi bu testin konusu değil:
     liste bir bulgu eklenerek sarılır (taklit), panel, düğmeler ve uygulama gerçek koddur. */
  const SAR = (ek) => `window.__ekB = ${JSON.stringify(ek)}; X.ic('qaListe = (function (q) { return function (d) { var r = q.apply(this, arguments); if (d === deck) r = Object.assign({}, r, { bulgu: r.bulgu.concat(window.__ekB.map(function (x) { var y = Object.assign({}, x); if (y.sid) { y.slideIndex = deck.slides.findIndex(function (s) { return s.id === y.sid; }); delete y.sid; } y.why = y.why || []; y.sources = y.sources || [y.source || "content"]; y.priority = y.priority || (y.severity === "error" ? "kritik" : "orta"); return y; })) }); return r; }; })(qaListe); 1');`;
  test('C4 F3-01 L5 arayüz: engel satırında "Asetatı yeniden oluştur" → önizleme (şimdiki | önerilen, onaysız değişmez) → uygula → sonuç → geri al; biletsiz destede düğme yok', async () => {
    const o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(YO_OK())} ${SAR([{ code: 'DATE_ROLE_CHANGED', severity: 'warning', source: 'content', tur: 'icerik', sid: 'm2', id: 'q1', message: 'x' }])}
      var d0 = ${SLAYT}; X.ic('openAudit(); 1'); await bekle(300); var b = document.querySelector('[data-im-yo="m2"]'); o.dugme = !!b; o.dugmeSay = document.querySelectorAll('[data-im-yo]').length;
      if (b) { b.click(); for (var k = 0; k < 40 && !document.querySelector('[data-im-yo-pv]'); k++) await bekle(50); }
      var pv = document.querySelector('[data-im-yo-pv]'); o.pv = pv ? pv.textContent.replace(/\\s+/g, ' ') : null; o.pvAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d0);
      var u = document.querySelector('[data-im-yo-uygula]'); if (u) { u.click(); await bekle(200); } var so = document.querySelector('[data-im-yo-sonuc]'); o.sonuc = so ? so.textContent.replace(/\\s+/g, ' ') : null;
      o.degisti = JSON.stringify(${SLAYT}) !== JSON.stringify(d0); var g = document.querySelector('[data-im-yo-geri]'); if (g) { g.click(); await bekle(200); } o.geri = JSON.stringify(${SLAYT}) === JSON.stringify(d0);
      document.querySelector('[data-au-x]') && document.querySelector('[data-au-x]').click(); await bekle(100);
      X.ic('deck.yol.ekBilet = null; 1'); X.ic('openAudit(); 1'); await bekle(300); o.biletsiz = document.querySelectorAll('[data-im-yo]').length; R.o = o;`);
    assert.equal(o.dugme, true, 'düğme engel satırında'); assert.equal(o.dugmeSay, 1, 'yalnız uygun asetatta');
    assert.ok(o.pv && /Şimdiki|Current/.test(o.pv) && /Önerilen|Proposed/.test(o.pv), 'önizleme eski | önerilen: ' + o.pv); assert.match(o.pv, /harmless in almost every programme/); assert.match(o.pv, /Overdiagnosis detects conditions/);
    assert.equal(o.pvAyni, true, 'önizlemede sunum değişmez'); assert.ok(o.sonuc && /yeniden oluşturuldu|regenerated/.test(o.sonuc), 'sonuç: ' + o.sonuc); assert.match(o.sonuc, /doğrulanmadı|not verified/, 'iddialar doğrulanmış sayılmaz');
    assert.equal(o.degisti, true); assert.equal(o.geri, true, 'panelden geri al birebir'); assert.equal(o.biletsiz, 0, 'yetkisiz destede çalışmayan düğme gösterilmez');
  });
  test('C4b F3-08 kategori toplu onarım: kategori düğmesi yalnız o kategorinin işlerini planlar; model işleri TEK toplu_onar isteğinde; öteki kategorinin asetatı değişmez; sonuç kategori diliyle; tek geri al', async () => {
    const L1 = 'Weekly planning meetings review the screening queue, the staff rota, the room bookings, the consent forms, the reminder letters, the transport requests and the archive notes for every clinic in the region';
    const L2 = 'Monthly audits compare invitation lists, attendance records, laboratory turnaround times, courier logs, complaint files, training certificates, equipment checks and waiting lists across all participating hospitals, clinics and mobile units in the regional network';
    const S1 = 'Weekly planning meetings review the screening queue.', S2 = 'Monthly audits compare invitation lists and attendance records.';
    const D = REG(); D.slides.splice(3, 0, L('m5', 'Weekly planning', [L1, 'Short point [1].']), L('m6', 'Quality audits', [L2, 'Another point [1].']));
    const CEV = `function (b) { return { durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { var t = j.hedefler[0]; return { i: i, oneri: { issue_code: j.kod, proposal_type: 'wording_only', targets: [{ element_id: t.element_id, expected_text_hash: t.hash,
      replacement_text: t.metin.split(${JSON.stringify(L1)}).join(${JSON.stringify(S1)}).split(${JSON.stringify(L2)}).join(${JSON.stringify(S2)}) }], evidence: [], preserved_facts: [], added_facts: [], reason: 'shorter', limitations: [] } }; }) }; }`;
    const o = await kos(`var o = {}; ${YUKLE(D)} ${SAR([{ code: 'CITATION_MISMATCH', severity: 'warning', source: 'content', tur: 'kaynak', sid: 'm4', id: 'c1', message: 'x' }])}
      window.__inv = []; var cev = ${CEV}; window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__inv.push({ a: b.action || 'research', n: (b.isler || []).length, k: (b.isler || []).map(function (j) { return j.kod; }) });
        return Promise.resolve({ data: b.action === 'toplu_onar' ? cev(b) : {} }); };
      o.q0 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code + "@" + (x.slideIndex + 1); })');
      o.P = X.ic('(function () { var L = qaListe(deck).bulgu; var P = imKatSuz(imPlan(deck, L, false), L, "yerlesim"); var f = function (p) { var a = imAnah(p.x); return imKat(imGrup(L).filter(function (g) { return g.k === a; })[0] || { k: a, x: [p.x] }) + ":" + p.x.code; }; return { oto: P.oto.map(f), model: P.model.map(f), liste: (P.liste || []).map(function (z) { return z.a; }) }; })()');
      var m4 = X.ic('JSON.stringify(deck.slides.filter(function (s) { return s.id === "m4"; })[0])'), u0 = X.ic('undoS.length'), d0 = ${SLAYT};
      X.ic('openAudit(); 1'); await bekle(300); var kb = document.querySelector('[data-im-katis="yerlesim"]'); o.katDugme = kb ? kb.textContent : null; o.katlar = Array.prototype.map.call(document.querySelectorAll('[data-im-katis]'), function (x) { return x.getAttribute('data-im-katis'); });
      if (kb) { kb.click(); await bekle(200); o.onay = !!document.querySelector('[data-im-onay]'); var gd = document.querySelector('[data-im-gonder]'); if (gd) { gd.click(); for (var k = 0; k < 60 && !document.querySelector('[data-im-uygula]'); k++) await bekle(50); }
        var ug = document.querySelector('[data-im-uygula]'); if (ug) { ug.click(); await bekle(300); } }
      var sn = document.querySelector('[data-im-sonuc]'); o.sonuc = sn ? sn.textContent.replace(/\\s+/g, ' ') : null; o.kat = X.ic('imS && imS.kat'); o.inv = window.__inv.filter(function (x) { return x.a === 'toplu_onar'; });
      o.metin = X.ic('deck.slides.filter(function (s) { return s.id === "m5" || s.id === "m6"; }).map(function (s) { return s.els[1].text; })');
      o.m4Ayni = X.ic('JSON.stringify(deck.slides.filter(function (s) { return s.id === "m4"; })[0])') === m4; o.q1 = X.ic('qaListe(deck).bulgu.map(function (x) { return x.code + "@" + (x.slideIndex + 1); })');
      o.undo = X.ic('undoS.length') - u0; X.ic('undo(); 1'); o.geri = JSON.stringify(${SLAYT}) === JSON.stringify(d0); R.o = o;`);
    const yerlesim = o.q0.filter((c) => /^LONG_BULLETS@/.test(c)); assert.equal(yerlesim.length, 2, 'iki uzun madde: ' + o.q0.join(','));
    assert.ok(o.P.model.length === 2, JSON.stringify(o.P)); [].concat(o.P.oto, o.P.model).forEach((x) => assert.match(x, /^yerlesim:/, 'kategori dışı iş: ' + x));
    assert.ok(o.katDugme && /Metni ve yerleşimi iyileştir|Improve text and layout/.test(o.katDugme), 'kategori düğmesi: ' + o.katDugme + ' / ' + o.katlar.join(','));
    assert.equal(o.onay, true, 'model işi önce onay ister'); assert.equal(o.kat, 'yerlesim');
    assert.equal(o.inv.length, 1, 'tek toplu istek'); assert.equal(o.inv[0].n, 2, 'iki iş aynı istekte'); assert.ok(o.inv[0].k.every((k) => k === 'LONG_BULLETS'), JSON.stringify(o.inv));
    assert.ok(o.metin[0].startsWith(S1) && o.metin[1].startsWith(S2), 'iki asetat kısaldı: ' + JSON.stringify(o.metin));
    assert.ok(o.sonuc && /kategori|category/.test(o.sonuc), 'sonuç kategori diliyle: ' + o.sonuc);
    assert.equal(o.m4Ayni, true, 'öteki kategorinin (kaynak) asetatı değişmedi'); assert.ok(o.q1.some((c) => /^CITATION_MISMATCH@/.test(c)), 'kaynak bulgusu yerinde (bu kategoride değil)');
    assert.ok(!o.q1.some((c) => /^LONG_BULLETS@/.test(c)), 'yerleşim bulguları çözüldü: ' + o.q1.join(','));
    assert.equal(o.undo, 1, 'tek geri al'); assert.equal(o.geri, true);
  });
  test('C4c F3-05 eksik bölüm: SECTION_DROPPED satırında "Eksik bölümü oluştur" → önizleme → ekle: kaynakçadan önce, plan kimliği korunur, öteki asetatlar değişmez; tek geri al; kanıt yoksa sunum değişmez', async () => {
    const TA = { v: 1, durum: 'tamam', saglayici: 'gemini', deneme: [], slide: { id: 'p6', baslik: 'Limitations of screening programmes', maddeler: YO_OK().slide.maddeler, not: YO_OK().slide.not, kaynak: [2] } };
    const o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(TA)} ${SAR([{ code: 'SECTION_DROPPED', severity: 'error', source: 'content', tur: 'icerik', id: 's1', message: 'x' }])}
      var d0 = ${SLAYT}, n0 = d0.length; X.ic('openAudit(); 1'); await bekle(300); var b = document.querySelector('[data-im-ek="0"]'); o.dugme = b ? b.textContent : null;
      if (b) { b.click(); for (var k = 0; k < 40 && !document.querySelector('[data-im-ek-pv]'); k++) await bekle(50); } o.pv = !!document.querySelector('[data-im-ek-pv]'); o.pvAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d0);
      var u = document.querySelector('[data-im-yo-uygula]'); if (u) { u.click(); await bekle(200); } var s = ${SLAYT}; o.n = s.length - n0;
      o.ids = s.map(function (x) { return JSON.parse(x).id; }); o.yeni = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p6"; }).map(function (s) { return { t: titleOf(s), at: deck.slides.indexOf(s) }; })');
      o.oteki = d0.every(function (x) { return s.indexOf(x) >= 0; }); o.istek = window.__tek.map(function (g) { return g.plan; });
      var g = document.querySelector('[data-im-yo-geri]'); if (g) { g.click(); await bekle(200); } o.geri = JSON.stringify(${SLAYT}) === JSON.stringify(d0);
      document.querySelector('[data-au-x]') && document.querySelector('[data-au-x]').click(); await bekle(100);
      ${TAKLIT({ v: 1, durum: 'red', neden: 'kanit_yok' })} X.ic('openAudit(); 1'); await bekle(300); b = document.querySelector('[data-im-ek="0"]'); if (b) { b.click(); for (k = 0; k < 40 && !document.querySelector('[data-im-ek-red]'); k++) await bekle(50); }
      var rd = document.querySelector('[data-im-ek-red]'); o.red = rd ? rd.getAttribute('data-im-ek-red') + ' | ' + rd.textContent.replace(/\\s+/g, ' ') : null; o.redAyni = JSON.stringify(${SLAYT}) === JSON.stringify(d0); R.o = o;`);
    assert.ok(o.dugme && /Limitations of screening programmes/.test(o.dugme), 'düğme bölüm adıyla: ' + o.dugme); assert.equal(o.pv, true); assert.equal(o.pvAyni, true, 'önizlemede sunum değişmez');
    assert.equal(o.n, 1, 'tek asetat eklendi'); assert.equal(o.yeni.length, 1); assert.equal(o.yeni[0].t, 'Limitations of screening programmes'); assert.equal(o.ids[o.yeni[0].at + 1], 'kc', 'kaynakçadan önce');
    assert.equal(o.oteki, true, 'öteki asetatlar birebir'); assert.deepEqual(o.istek[0], { id: 'p6', baslik: 'Limitations of screening programmes', amac: 'critique' }, 'ekleme kipi (yeniden değil)');
    assert.equal(o.geri, true, 'tek geri al'); assert.ok(o.red && /^kanit_yok \|/.test(o.red) && /sunum değişmedi|presentation was not changed/.test(o.red), 'ret dürüst: ' + o.red); assert.equal(o.redAyni, true);
  });
  test('C3-M mutasyon: imza denetimi kaldırılırsa bayat öneri öğrencinin düzenlemesinin üstüne yazılır; asetat sıra numarasıyla bulunursa sıra kayınca BAŞKA asetat değişir', async () => {
    let m = degis(ink, "if (imYoImza(s) !== o.imza) return { red: 'degisti' };", '');
    let o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(YO_OK())} var h = await X.ic('imYoIste(deck, "m2")'); X.ic('deck.slides.filter(function (s) { return s.id === "m2"; })[0].els[1].text += "\\\\nEdited by the student."; 1');
      o.r = X.ic('imYoUygula(deck, ' + JSON.stringify(h) + ')'); R.o = o;`, false, m);
    assert.equal(o.r.ok, 1, 'mutasyon ısırdı: bayat öneri uygulandı (gerçek kodda degisti)');
    m = degis(ink, "var imYoBul = function (d, sid) { return arr(d && d.slides).filter(function (z) { return z && String(z.id) === String(sid); })[0] || null; };",
      "var imYoBul = function (d, sid) { var i = arr(window.__ilk).indexOf(String(sid)); return i >= 0 ? d.slides[i] : null; };");
    o = await kos(`var o = {}; ${YUKLE(REG())} ${TAKLIT(YO_OK())} window.__ilk = X.ic('deck.slides.map(function (s) { return String(s.id); })'); var h = await X.ic('imYoIste(deck, "m2")');
      X.ic('(function () { var i = deck.slides.findIndex(function (s) { return s.id === "m4"; }); var s = deck.slides.splice(i, 1)[0]; deck.slides.splice(1, 0, s); })(); 1'); var a = ${SLAYT};
      o.r = X.ic('imYoUygula(deck, ' + JSON.stringify(h) + ')'); var b = ${SLAYT}; o.degisen = b.map(function (s, i) { return s === a[i] ? null : JSON.parse(s).id; }).filter(Boolean); R.o = o;`, false, m);
    assert.ok(!(o.r.ok && o.degisen.length === 1 && o.degisen[0] === 'm2'), 'sıra numarasıyla bulma hedefi kaçırır: ' + JSON.stringify(o));
  });
}
summary();
