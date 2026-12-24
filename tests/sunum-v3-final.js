/* MASTER V3 — FINAL FIX (16.12.2026) · canlı Faz 4 kabulünün kök neden kapanışı · T01–T27
   Kaynak: ~/Downloads/ACADEX_V3_FAZ4_RAPOR.md ve gerçek kayıtlar (ACADEX_V3_F4_KANIT). Konuya özel kural yok; her düzeltmenin karşı örneği ve mutasyonu var.
   A  saf dilimler: FIX-02 hata sınıfı, FIX-05/06 akademik hesap ve not, FIX-07 kaynak niteliği (sunucu = istemci), FIX-09 dosya adı / gündem / panel açıklaması,
      FIX-10 paketleyici (geçici klasörde gerçek betik), FIX-11 SQL sözleşmesi (statik; davranış tests/sunum-v3-faz4.js B5, PGlite).
   B  GERÇEK sunum-research işleyicisi (Deno.serve dilimi; yalnız sağlayıcılar taklit): FIX-01 anlam denetimi 503 ≠ eksik bölüm, gerçek eksik, yalnız başlık,
      tablo satırı; FIX-02 sınırlı yeniden deneme, sahte başarı yok, 413 yeniden gönderilmez; FIX-07 sıralama.
   C  GERÇEK Chrome + gerçek acadex-ink.js (kanca yalnız closure eval): FIX-08 yeniden oluşturma hatası eski asetatı korur, hak iadesi dürüst; FIX-04 varsayımsal
      sayı web'de aranmaz; FIX-05 yön bekçisi (gerçek RAG A08 çifti); FIX-09 yerel kısaltma "…" ile kesmez, öneri etiketi sağlayıcıyı uydurmaz, model çipi.
   NE SINAMAZ: canlı Gemini/Groq/Tavily (taklit yanıtın kalitesi canlı başarı değildir), Supabase canlı RPC (PGlite ayrı testte), Cloudflare canlı derleme.
   Chrome yoksa C ATLANDI (geçti sayılmaz). Hak sayacı (T10–T12) davranışı: tests/sunum-84-motor.js R3-TA2/F3, tests/sunum-95r4-b02.js E1, tests/sunum-v3-faz4.js B5/C3. */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), cp = require('node:child_process'), ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner('sunum-v3-final');
const SRV_TS = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const cut = (a, b, s) => { const i = s.indexOf(a); assert.ok(i >= 0, 'dilim başı: ' + a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu: ' + b.slice(0, 50)); return s.slice(i, j); };
const derleTs = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const arr = (x) => (Array.isArray(x) ? x : []); const txt = (x) => (x == null ? '' : String(x).trim());
const FIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-v3-final-finans.json'), 'utf8'));
const kopya = (x) => JSON.parse(JSON.stringify(x));

/* ---------- istemci akademik dilim (sunum-95-istek.js ile aynı düzenek; dönüşe FIX-01/05/06 adları eklenir) ---------- */
const IST95 = fs.readFileSync(path.join(__dirname, 'sunum-95-istek.js'), 'utf8').replace(/\r\n/g, '\n');
const EKSTRA = cut('  var imAkMetin = function (d, s, fx) {', '  var imAkDuz = function', INK);
let kurSrc = IST95.slice(IST95.indexOf('/* sunum-81-not.js ile aynı'), IST95.indexOf('const K = kur(INK);'));
kurSrc = kurSrc.replace(' + ND0 +\n', ' + ND0 + EKSTRA +\n').replace(';return {bvKur,ndKur,ndBulgu,bvBulgu,akBulgu,akHesap,akSatir,ndIstek,ak2Bulgu};', ';return {bvKur,ndKur,ndBulgu,bvBulgu,akBulgu,akHesap,akSatir,ndIstek,ak2Bulgu,ndBicim,akNbdDenetle,ntBilgi,imAkMetin};');
assert.ok(/ND0 \+ EKSTRA \+/.test(kurSrc) && /ntBilgi,imAkMetin/.test(kurSrc), 'sunum-95-istek düzeneği değişti: dilim noktaları');
const kur = eval(kurSrc + ';kur');
const K = kur(INK);
const mini = (KK, not, konu, slides, ek = {}) => { const d = Object.assign({ lang: 'en', title: konu, slides: [{ id: 'k', lay: 'cover', els: [] }].concat(slides) }, ek); d.butunluk = KK.bvKur(not); KK.ndKur(d.butunluk, konu, not); return d; };
const sl = (h, govde, ek = {}) => Object.assign({ id: 's' + Math.random().toString(36).slice(2, 7), lay: 'list', notes: 'The presenter explains ' + h + ' here: ' + String(govde).split('\n')[0].slice(0, 120) + '.', els: [{ id: 'h', type: 'h', text: h }, { id: 'u', type: 'ul', text: govde }] }, ek);
const scm = (d) => { const b = []; K.ndBulgu(d, b); return b; };

/* ---------- sunucu dilimleri ---------- */
const GM = new Function(derleTs(SRV_TS.slice(SRV_TS.indexOf('const GM_TEKRAR_MS = '), SRV_TS.indexOf('\n', SRV_TS.indexOf('const gmUyku = ')))) + ';return {gmGecici, gmBekleme, GM_TEKRAR_UST, GM_TEKRAR_MS};')();
const knKur = (S) => { const c = (a, b) => cut(a, b, S);
  const blok = [c('const TRUSTED = ', 'const trust ='), c('const KN_KULLANICI', '// yayın yılı:'), c('const hostOf = ', 'const yearOf'), c('const adresOku = ', '/* MASTER V3 FIX-07 (canlı Faz 4 tıp'), c('const baslikAdres', '/* #79 L-34'), c('const doiOf = ', 'const kaynakSec')].join('\n');
  return new Function(derleTs(blok) + ';return {knSinif, knSirala, knParazit, baslikAdres, KN_YZ, KN_YZ_BASLIK, KN_TOPLULUK, KN_TOPLULUK_YOL, KN_GERI};')(); };
const KN = knKur(SRV_TS);
const KK = new Function('arr', cut('  var KK_GUVEN = ', '  var kkKalite', INK) + ';return {kkNitelik, KK_YZ, KK_YZ_BASLIK, KK_TOPLULUK, KK_TOPLULUK_YOL, KK_PARAZIT_YOL, KK_GERI, KK_ZAYIF, KK_SURUM: typeof KK_SURUM === "undefined" ? null : KK_SURUM};')(arr);

/* ================================================================ A · saf dilimler */
test('T06 FIX-02 sağlayıcı hata sınıfı: yalnız 5xx/ağ ve bütçe içindeki Retry-After\'lı 429 geçicidir (bir kısa bekleme + bir deneme); 400/401/403/404/413, model eşi, zaman aşımı ve uzun Retry-After yeniden denenmez; bekleme tavanı 6 sn', () => {
  const g = (d, bekle) => GM.gmGecici({ durum: d, bekle: bekle == null ? null : bekle });
  assert.deepEqual([g('sunucu'), g('ag'), g('kota', 3000), g('kota', GM.GM_TEKRAR_UST)], [true, true, true, true]);
  assert.deepEqual([g('kota', 60000), g('kota', null), g('buyuk'), g('istek'), g('yetki'), g('model'), g('zaman'), g('yanit'), g('engel')], [false, false, false, false, false, false, false, false, false], '413/kalıcı/belirsiz hata yeniden denenmez');
  assert.equal(GM.gmBekleme({ durum: 'kota', bekle: 60000 }), GM.GM_TEKRAR_UST, 'tavan'); assert.equal(GM.gmBekleme({ durum: 'sunucu', bekle: null }), GM.GM_TEKRAR_MS, 'Retry-After yoksa kısa bekleme');
  assert.equal(GM.GM_TEKRAR_UST, 6000); assert.match(SRV_TS, /s\.bekle != null && s\.bekle <= 6000 \?/, 'gmCagir içindeki satır içi 6000 = GM_TEKRAR_UST (dilim testleri gmCagir\'ı tek başına keser)');
  assert.equal((SRV_TS.match(/!yzIz\.tekrar && gmGecici\(r\)/g) || []).length, 1, 'yazımda tek yeniden deneme (döngü yok)');
});
test('T08 FIX-02 Groq bütçesi değişmedi: girdi + çıktı ücretsiz 8000 TPM içinde ölçülür (GQ_YAZIM_CIKIS 7000, kısa istem 3000; çıktı payı sığmazsa istek gönderilmez); FIX-02 Groq\'a yeni çağrı eklemedi', () => {
  assert.match(SRV_TS, /GQ_YAZIM_CIKIS = 7000/); assert.match(SRV_TS, /GQ_KISA_CIKIS = 3000/); assert.match(SRV_TS, /const gqCikis = /);
  const f2 = SRV_TS.split('MASTER V3 FIX-02').slice(1).map((p) => p.slice(0, 1500)).join('\n'); assert.ok(!/api\.groq\.com|groqF\(|gqYaz\(/.test(f2), 'FIX-02 blokları Groq çağrısı içermez');
});
test('T05 FIX-01 biçim ≠ konu: "process diagram of X", "… zaman çizelgesiyle", "comparison table with X" → ad = konu, bicim ayrı; sunucu B96.bicimAyir = istemci ndBicim (aynı küme, aynı sonuç)', () => {
  const B96 = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS)) + '; return B96;')();
  const K0 = ['Process diagram of the pumping and generating modes', 'Comparison table with lithium-ion battery storage', 'Dönemin önemli olaylarını kronolojik bir zaman çizelgesiyle', 'A timeline of key events', 'Worked example of the stored energy formula E = ρ·g·h·V·η with sample values',
    'Dönemi sona erdiren Patrona Halil İsyanını ayrı başlıklarda', 'Matbaanın kuruluşu', 'Net present value', 'Comparison between pumped storage and batteries'];
  K0.forEach((x) => { const s = B96.bicimAyir(x), c = K.ndBicim(x); assert.deepEqual({ ad: c.ad, bicim: c.bicim, yalniz: !!c.yalniz }, { ad: s.ad, bicim: s.bicim, yalniz: !!s.yalniz }, 'sunucu ≠ istemci: ' + x); });
  const p = K.ndBicim(K0[0]); assert.equal(p.ad, 'pumping and generating modes'); assert.deepEqual(p.bicim, ['diyagram']); assert.equal(K.ndBicim(K0[3]).yalniz, true, 'yalnız biçimden ibaret öğe konu değil');
  assert.deepEqual(K.ndBicim('Net present value').bicim, [], 'karşı örnek: biçimsiz ad değişmez');
});
test('T01c FIX-01 modelin gereksinim ADI istek ifadesidir (gerçek Faz 4 finans planlama yanıtı + yeniden oynatılan gerçek asetatlar): çekirdek ad + kullanıcının tanımladığı kısaltma ile destedeki NPV/IRR/duyarlılık/sınırlılık asetatları "yok" sayılmaz; yalnız gerçekten yazılmamış NPV sınırlılığı boyut olarak kalır; karşı örnekler gerçek eksikliği yakalar', () => {
  const B96 = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS)) + '; return B96;')(), FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-v3-final-finans-req.json'), 'utf8'));
  const SEMA = '{"title":"short deck title","notes":"","src":[1]}]}', kur = (B, tal, req) => B.hazirla(FX.topic, tal, FX.language, 10, 7, [], SEMA, B.reqDogrula(req || FX.req, tal)).G;
  const G = kur(B96, FX.instructions), ad = G.bilesen.map((b) => b.ad);
  assert.deepEqual(ad, ['NPV formula', 'IRR', 'sensitivity discount rates'], 'istek fiili ("explain"), kap sözcüğü ("section"), ortadaki biçim ("table for"), sayısal parametre ("of 7%, 9% and 11%") ve yalnız-biçim parçası ("a worked calculation with inputs, steps and …") ayrıldı');
  assert.equal(G.modelReq.veri, 1, '"initial investment 500,000 USD; annual net cash flows of 140…" bileşen değil girdi tanımı');
  assert.deepEqual(G.bilesen.map((b) => b.alias || null), ['net present value formula', 'internal rate of return', null], 'eşdeğer ad YALNIZ kullanıcının konu metninde tanımladığı kısaltmadan');
  assert.deepEqual([G.boyutBilesen['NPV formula'], G.boyutBilesen['IRR']], [['dezavantaj'], ['dezavantaj']], '"limitations for NPV and IRR" iki bileşene de boyut yazar, yeni bileşen açmaz');
  const e = B96.gerekEksik(G, FX.slides, () => 'ok', []);
  assert.deepEqual([...e], ['NPV formula'], 'yalnız boyut eksiği kalır'); assert.deepEqual([...e.boyut], [['NPV formula', ['dezavantaj']]]); assert.deepEqual(e.baslikli, ['NPV formula'], 'NPV destede var: bölüm kaybı değil, açıkça yazılmamış sınırlılık (deste NPV için sınırlılık maddesi içermiyor)');
  /* karşı örnek 1: IRR asetatı ve IRR geçen bütün satırlar çıkarılırsa IRR yine "yok" */
  const irrsiz = FX.slides.filter((s) => !/Internal Rate of Return/i.test(s.title)).map((s) => Object.assign({}, s, { bullets: (s.bullets || []).filter((m) => !/internal rate of return|\bIRR\b/i.test(m)) }));
  const e1 = B96.gerekEksik(G, irrsiz, () => 'ok', []); assert.ok([...e1].includes('IRR') && !(e1.baslikli || []).includes('IRR'), 'gerçek eksik yakalanır: ' + JSON.stringify([...e1]));
  /* karşı örnek 2: kullanıcı kısaltmayı tanımlamadıysa açılım UYDURULMAZ (deste yalnız uzun adı yazıyorsa IRR doğrulanmaz) */
  const G2 = B96.hazirla('Evaluating a capital investment', FX.instructions, FX.language, 10, 7, [], SEMA, B96.reqDogrula(FX.req, FX.instructions)).G;
  assert.ok(!G2.bilesen.some((b) => b.alias), 'tanım yoksa alias yok'); assert.ok([...B96.gerekEksik(G2, FX.slides, () => 'ok', [])].includes('IRR'));
  /* karşı örnek 3: ad adı taşımayan "9% and 11%" parçası girdi tanımı değildir; "Phase 1, Phase 2, Phase 3 trials" de değildir; "periodic table of elements" adı korunur; 60 harf sözcük ortasında kesilmez */
  const R3 = B96.reqDogrula([{ name: 'Phase 1, Phase 2, Phase 3 trials', quote: 'Phase 1, Phase 2, Phase 3 trials' }, { name: 'periodic table of elements', quote: 'periodic table of elements' }, { name: 'NPV formula, a worked calculation with inputs, steps and result', quote: 'Show the NPV formula, a worked calculation with inputs, steps and result' }], 'Show Phase 1, Phase 2, Phase 3 trials and the periodic table of elements. Show the NPV formula, a worked calculation with inputs, steps and result.');
  assert.equal(R3.oge[2].ad, 'NPV formula, a worked calculation with inputs, steps', '60 harf: "… steps and res" değil');
  const G3 = B96.hazirla('Topics', 'Show Phase 1, Phase 2, Phase 3 trials and the periodic table of elements.', 'en', 10, 7, [], SEMA, R3).G;      /* "Show" belirleyici bileşen üretmez: yalnız modelin adları sınanır */
  assert.ok(G3.bilesen.some((b) => b.ad === 'Phase 1, Phase 2, Phase 3 trials') && G3.bilesen.some((b) => b.ad === 'periodic table of elements') && !G3.modelReq.veri, JSON.stringify(G3.bilesen.map((b) => b.ad)));
  /* karşı örnek 4: bileşen anmayan "Limitations …" başlığı işaretini yalnız TEK bileşeni anan satıra geçirir; iki bileşen anan satır ya da boyutsuz başlık geçirmez */
  const L = (t, m) => FX.slides.filter((s) => !/^Limitations/.test(s.title)).concat([{ kind: 'list', title: t, bullets: [m] }]);
  const ik = 'Reinvestment assumptions: Internal rate of return and net present value formula ignore project scale and timing in distinct ways [2].';
  assert.ok((B96.gerekEksik(G, L('Limitations and Analytical Risks of Capital Budgeting Metrics', ik), () => 'ok', []).boyut || new Map()).has('IRR'), 'iki bileşen anan satır işaret almaz');
  assert.ok((B96.gerekEksik(G, L('Practical Notes on Capital Budgeting Metrics', 'Reinvestment assumptions: Internal rate of return unrealistic reinvestment rate assumption can distort yields [2].'), () => 'ok', []).boyut || new Map()).has('IRR'), 'boyutsuz başlık işaret vermez');
  /* mutasyon: çekirdek ad kaldırılırsa (eski davranış) dört istenen bölüm "yok" */
  /* FINAL AF-01: modelEkle yan cümleleri önce ayırır (oge0) ve tam adı (adTam) sadeleştirir; mutasyon yine sadeleştirmeyi kapatır */
  const MS = SRV_TS.split("mr = { ...mr, oge: oge0.map((r: any) => { const z: any = maSade(r.adTam || r.ad, KM);"); assert.equal(MS.length, 2, 'mutasyon hedefi');
  const BM = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', MS.join("mr = { ...mr, oge: oge0.map((r: any) => { const z: any = { veri: false, ad: r.ad, bicim: [], boyut: [] };"))) + '; return B96;')();
  const GM2 = kur(BM, FX.instructions), eM = BM.gerekEksik(GM2, FX.slides, () => 'ok', []); assert.ok([...eM].length >= 4 && [...eM].filter((a) => !(eM.baslikli || []).includes(a)).length >= 3, 'mutasyon yakalandı: ' + JSON.stringify([...eM]));
  /* istemci eşliği: kullanıcının eklediği "Limitations" asetatında aynı işaret kuralı (gerekDegerle) */
  const D = { yol: { dusen: [{ t: 'IRR', gerek: 1, neden: 'desteksiz', alias: 'internal rate of return', boyut: ['dezavantaj'] }] }, slides: [{ els: [{ type: 'h', text: 'Limitations and Analytical Risks of Capital Budgeting Metrics' }, { type: 'ul', text: 'Reinvestment assumptions: Internal rate of return unrealistic reinvestment rate assumption can distort true project yields [2].' }] }] };
  const IS = require('./_akademik-olcum.js').yukle(SRV_TS, INK).IST;      /* IST aşağıda tanımlı (B bölümü); burada yerel */
  assert.equal(IS.gerekDegerle(D).boyut.length, 0, 'istemci: işaret geçti'); D.slides[0].els[0].text = 'Practical Notes on Capital Budgeting Metrics'; assert.equal(IS.gerekDegerle(D).boyut.length, 1, 'istemci: boyutsuz başlık geçirmez');
  const ISM = require('./_akademik-olcum.js').yukle(SRV_TS, INK.split("(!tB.length && an.length === 1 && bBoy) ? bas + ' ' : '') + ln; };").join("false ? bas + ' ' : '') + ln; };")).IST; D.slides[0].els[0].text = 'Limitations and Analytical Risks of Capital Budgeting Metrics'; assert.equal(ISM.gerekDegerle(D).boyut.length, 1, 'istemci mutasyonu: kural kaldırılınca boyut yine eksik');
});
test('T01e FIX-01 bağlanmamış bölüm ifadesi ("… ilkelerini ve bir sınırlılıklar bölümünü ekle", gerçek Faz 4 tıp planlama yanıtı) bileşenin boyutu değil ayrı bölüm isteğidir; bağlı ifade ("a limitations section for NPV", "NPV için bir sınırlılıklar bölümü", "limitations of X") boyut kalır; mutasyon', () => {
  const B96 = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS)) + '; return B96;')();
  const TAL = 'Direnç mekanizmalarını (enzimatik yıkım, hedef değişikliği, efluks pompaları, azalmış geçirgenlik) bir tabloda karşılaştır. Küresel yük verilerini kaynaklı ver ve çalışmaların kapsamını abartma. Akılcı antibiyotik kullanımı ilkelerini ve bir sınırlılıklar bölümünü ekle.';
  const REQ = [{ name: 'Akılcı antibiyotik kullanımı ilkeleri', quote: 'Akılcı antibiyotik kullanımı ilkelerini ve bir sınırlılıklar bölümünü ekle.', alias: 'Akılcı antibiyotik ilkeleri', dims: ['use_cases', 'limitations'], out: ['notes'] }];      /* gerçek yanıttan (ham/tip arama) */
  const b = (B, tal, req) => (B.reqDogrula(req, tal).oge[0] || {}).boyut;
  assert.ok(!b(B96, TAL, REQ).includes('dezavantaj'), 'ayrı bölüm isteği boyut değil');
  assert.ok(b(B96, 'Explain NPV and add a limitations section for NPV.', [{ name: 'NPV', quote: 'add a limitations section for NPV', dims: ['limitations'] }]).includes('dezavantaj'), 'EN bağlı');
  assert.ok(b(B96, 'NPV ve IRR için bir sınırlılıklar bölümü ekle.', [{ name: 'NPV ve IRR', quote: 'NPV ve IRR için bir sınırlılıklar bölümü ekle', dims: ['limitations'] }]).includes('dezavantaj'), 'TR bağlı (için)');
  assert.ok(b(B96, 'Explain the limitations of NPV.', [{ name: 'NPV', quote: 'Explain the limitations of NPV', dims: ['limitations'] }]).includes('dezavantaj'), 'bölüm sözcüğü yok');
  assert.ok(!b(B96, 'Explain NPV and IRR. Add a separate section on limitations.', [{ name: 'NPV', quote: 'Explain NPV and IRR. Add a separate section on limitations', dims: ['limitations'] }]).includes('dezavantaj'), 'EN "section on limitations" bağsız');
  const M = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS).replace(".replace(BOLUM_BOY, ' ').replace(BOLUM_BOY_EN, ' ')", '')) + '; return B96;')();
  assert.ok(b(M, TAL, REQ).includes('dezavantaj'), 'mutasyon: kural kalkınca Faz 4 tıp hatası geri gelir');
});
test('T01d FIX-01 istek cümlesi bölücüsü: sıra sayısı/baş harf/kısaltma ("III. Ahmed", "U.S.", "Dr.") cümle sınırı değil; sayıdan sonraki kısa birim ("80 C.", "2 g.") ve değer ("= 5.") cümle sonu; mutasyon: birim kuralı kaldırılırsa prosedür adımları birleşir', () => {
  const B96 = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS)) + '; return B96;')();
  assert.deepEqual(B96.istekCumle('Sadâbâd, III. Ahmed Çeşmesi gibi yapıları anlat. Matbaayı açıkla.'), ['Sadâbâd, III. Ahmed Çeşmesi gibi yapıları anlat.', 'Matbaayı açıkla.']);
  assert.deepEqual(B96.istekCumle('Compare the U.S. Federal Reserve and the ECB. Add a table.'), ['Compare the U.S. Federal Reserve and the ECB.', 'Add a table.']);
  assert.deepEqual(B96.istekCumle('Do the following: (1) heat 50 ml of water to 80 C. (2) add 2 g. (3) stir.'), ['Do the following: (1) heat 50 ml of water to 80 C.', '(2) add 2 g.', '(3) stir.']);
  assert.deepEqual(B96.istekCumle('Use units = 5. Then explain the result.'), ['Use units = 5.', 'Then explain the result.']);
  const M = new Function(derleTs(cut('const B96: any = (() => {', '/* #96 son */', SRV_TS).replace('!CM_BIRIM.test(o) && ', '')) + '; return B96;')();
  assert.equal(M.istekCumle('Do the following: (1) heat 50 ml of water to 80 C. (2) add 2 g. (3) stir.').length, 1, 'mutasyon yakalandı: üç adım tek cümleye birleşir');
});
test('T05b FIX-01 parantezli parçada ve/and yalnız parantezden önce ve araya ilgeç girmiyorsa böler (gerçek Faz 4 RAG "Getirme ve üretim kalitesi için …" tek öğe): "components (loader, chunker, retriever) and the data flow in a diagram" tek öğe (iki nesne aynı şemanın); "bulgular ve haftalık çalışma takvimi (Pazartesi/Çarşamba)" üç öğe (parantez son öğenin ayrıntısı; sunum-81-not D1); iki yönde mutasyon', () => {
  const ad = (KK, not) => (KK.ndKur({}, 'x', not).istekBolum || []).map((q) => q.ad);
  const SEMA = 'Include the components (loader, chunker, retriever) and the data flow in a diagram.';
  const D1 = 'Yöntem, bulgular ve haftalık çalışma takvimi (Pazartesi/Çarşamba) olsun.';
  assert.equal(ad(K, SEMA).length, 1, 'şema cümlesi tek öğe: ' + JSON.stringify(ad(K, SEMA)));
  assert.deepEqual(ad(K, D1), ['Yöntem', 'bulgular', 'haftalık çalışma takvimi'], 'D1 üç öğe');
  const mut = (a, b) => { assert.equal(INK.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 50)); return kur(INK.replace(a, b)); };
  const M = mut('m1.index > pi || ND_ILGEC', 'ND_ILGEC');
  assert.equal(ad(M, SEMA).length, 2, 'mutasyon: sınır kalkınca şemanın iki nesnesi iki ayrı konu olur');
  const M2 = mut('if (bicimBas) { o.push(x[0]); return; } var pi', 'if (bicimBas || /\\(/.test(x[0])) { o.push(x[0]); return; } var pi');
  assert.equal(ad(M2, D1).length, 2, 'mutasyon: eski geniş kural "bulgular"ı takvimle birleştirir (sunum-81-not D1 kusuru)');
  /* gerçek Faz 4 RAG isteği: bağlaç niteleyicinin içinde ("Getirme ve üretim kalitesi için …"), ilgeç ortak başa bağlar → tek öğe; ilgeç denetimi kalkınca "Getirme" ayrı bölüm olur */
  const RAG = 'Getirme ve üretim kalitesi için değerlendirme ölçütlerini (recall@k, MRR, faithfulness) bir tabloda karşılaştır.';
  assert.deepEqual(ad(K, RAG), ['Getirme ve üretim kalitesi için değerlendirme ölçütlerini'], 'RAG tek öğe');
  const M3 = mut(" || ND_ILGEC.test(' ' + x[1].slice(m1.index + m1[0].length, pa) + ' ')", '');
  assert.equal(ad(M3, RAG).length, 2, 'mutasyon: ilgeç kuralı kalkınca gerçek RAG isteği "Getirme" diye ayrı bölüm üretir');
});
test('T05 FIX-01 liste ≠ diyagram: istenen diyagram yerine liste varsa "biçim boşluğu" (SECTION_CONTENT_MISSING: diyagram yok), bölüm kaybı değil; gerçek diyagram eklenince bulgu kalkar', () => {
  const not = 'Include a process diagram of the pumping and generating modes.';
  const liste = mini(K, not, 'Pumped storage', [sl('Pumping and generating modes', 'In pumping mode, surplus electricity lifts water to the upper reservoir.\nIn generating mode, water flows down through turbines to produce electricity.')]);
  const b1 = scm(liste); const m1 = b1.filter((z) => z.code === 'SECTION_CONTENT_MISSING').map((z) => z.why || '');
  assert.ok(m1.some((w) => /diyagram yok/.test(w)), 'liste diyagram sayılmadı: ' + JSON.stringify(m1)); assert.ok(!b1.some((z) => z.code === 'SECTION_DROPPED'), 'biçim boşluğu bölüm kaybı değildir');
  const dg = mini(K, not, 'Pumped storage', [sl('Pumping and generating modes', 'In pumping mode, surplus electricity lifts water to the upper reservoir.\nIn generating mode, water flows down through turbines.'),
    { id: 'm2', lay: 'mmd', notes: 'The diagram shows the pumping and generating cycle.', els: [{ id: 'h', type: 'h', text: 'Pumping and generating cycle' }, { id: 'g', type: 'mmd', text: 'flowchart LR\nA[Pumping mode] --> B[Upper reservoir]\nB --> C[Generating mode]' }] }]);
  assert.ok(!scm(dg).some((z) => z.code === 'SECTION_CONTENT_MISSING' && /diyagram/.test(z.why || '')), 'gerçek diyagram var → biçim boşluğu kalkar');
});
test('T13 FIX-06 geçerli NBD formülü (C_0 terimi "- C_0") hata vermez; gerçek Faz 4 finans destesinde 9% taban değeri (dört ondalıklı çarpanla 44.558) tolerans içinde', () => {
  const b = []; K.akBulgu(kopya(FIN), b);
  assert.ok(!b.some((z) => /formula is incomplete|formülü eksik/.test(z.why || '')), 'C_0 terimli formül eksik sayılmadı: ' + JSON.stringify(b.map((z) => z.why)));
  assert.ok(!b.some((z) => z.code === 'CALCULATION_MISMATCH' && z.slide === 5), 'slayt 5 (44.558, yuvarlanmış çarpan) hesap hatası değil');
});
test('T14 FIX-06 duyarlılık destenin kendi girdilerinden akHesap ile hesaplanır: %7 → 74.028, %11 → 17.426 (destede 74.205 / 17.316 YANLIŞ), İVO %12,38; tablo önerisi; bağımsız Node hesabıyla birebir', () => {
  const npv = (r) => { let t = -500000; for (let i = 1; i <= 5; i++) t += 140000 / Math.pow(1 + r, i); return t; };
  let lo = 0.05, hi = 0.3; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (npv(m) > 0) lo = m; else hi = m; }
  const b = []; K.akBulgu(kopya(FIN), b); const cm = b.find((z) => z.code === 'CALCULATION_MISMATCH' && z.fix && z.fix.ak === 'npvdeger'), tb = b.find((z) => z.fix && z.fix.ak === 'npvtablo');
  assert.ok(cm, 'yanlış duyarlılık değerleri yakalandı'); assert.deepEqual(cm.fix.duz.map((z) => [z.eski, z.yeni]), [['74,205', Math.round(npv(0.07)).toLocaleString('en-US')], ['17,316', Math.round(npv(0.11)).toLocaleString('en-US')]]);
  assert.ok(tb, 'duyarlılık tablosu önerisi'); const rows = tb.fix.rows; assert.deepEqual(rows.slice(0, 3), [['7%', '74,028'], ['9%', Math.round(npv(0.09)).toLocaleString('en-US')], ['11%', '17,426']]); assert.equal(rows[3][0], (lo * 100).toFixed(2) + '% (IRR)');
  /* karşı örnek: büyüyen akış (sabit CF değil) → senaryo yok, hiçbir şey uydurulmaz */
  const D = kopya(FIN); D.slides.forEach((s) => s.els.forEach((e) => { if (typeof e.text === 'string') e.text = e.text.replace('annual net cash flows of 140,000 USD', 'annual net cash flows growing from 140,000 USD'); }));
  const b2 = []; K.akBulgu(D, b2); assert.ok(!b2.some((z) => z.fix && /^npv(?:deger|tablo)$/.test(z.fix.ak)), 'büyüyen akışta NBD denetimi yok');
});
test('T14-M mutasyon: FIX-06 duyarlılık denetimi kapatılırsa gerçek finans destesindeki yanlış 74.205 / 17.316 hiçbir bulgu almaz (Faz 4 kusuru)', () => {
  const KM = kur(INK.split('    try { akNbdDenetle(d, en, ekle); } catch (e6)').join('    try { 0; } catch (e6)')); const b = []; KM.akBulgu(kopya(FIN), b);
  assert.ok(INK.includes('    try { akNbdDenetle(d, en, ekle); } catch (e6)'), 'mutasyon noktası'); assert.ok(!b.some((z) => z.fix && /^npv(?:deger|tablo)$/.test(z.fix.ak)), 'mutasyonda kusur görünmez olmalı');
});
test('T23 FIX-06 yapılandırılmış onarım yalnız hedef sayıları değiştirir: öteki satırlar, atıflar, öğeler birebir; satır değiştiyse (bayat) uygulanmaz', () => {
  const D = kopya(FIN), b = []; K.akBulgu(D, b); const x = b.find((z) => z.fix && z.fix.ak === 'npvdeger'), s = D.slides[x.slide - 1], e = s.els.find((z) => String(z.id) === String(x.fix.el)), once = e.text;
  const r = K.imAkMetin(D, s, x.fix); assert.ok(r && r.e === e, 'onarım üretildi'); const A = once.split('\n'), B = r.text.split('\n'); assert.equal(A.length, B.length);
  const deg = A.map((l, i) => (l === B[i] ? null : i)).filter((i) => i != null); assert.equal(deg.length, 2, 'yalnız iki satır');
  deg.forEach((i) => { assert.equal(A[i].replace(/\d[\d,]*/g, '#'), B[i].replace(/\d[\d,]*/g, '#'), 'yalnız sayı değişti'); assert.equal((A[i].match(/\[[\d, ]+\]/g) || []).join(), (B[i].match(/\[[\d, ]+\]/g) || []).join(), 'atıflar aynı'); });
  assert.match(r.text, /74,028/); assert.match(r.text, /17,426/); assert.ok(!/74,205|17,316/.test(r.text));
  const bayat = kopya(D), sb = bayat.slides[x.slide - 1]; sb.els.find((z) => String(z.id) === String(x.fix.el)).text = once.replace('74,205', '74,300');
  assert.equal(K.imAkMetin(bayat, sb, x.fix), null, 'satır değişmişse onarım uygulanmaz');
});
test('T16 FIX-05 finans onarımı tanımları korur: C0 eksik formülde yalnız formül parçasının sonuna "− C0" eklenir, "where …" tanımları ve atıf birebir; iskonto çarpanı da eksikse otomatik onarım yok (anlam seçimi)', () => {
  const satir = 'NPV = Σ CF_t ÷ (1 + r)^t, where CF_t is the cash flow in period t and r is the discount rate [1]';
  const d = { lang: 'en', title: 'Capital budgeting', slides: [{ id: 'k', lay: 'cover', els: [] }, sl('NPV formula', satir + '\nDiscounting reflects the time value of money for project cash flows [1].')] };
  const b = []; K.akBulgu(d, b); const x = b.find((z) => z.fix && z.fix.tur === 'npv'); assert.ok(x, 'eksik C0 bulundu');
  assert.equal(x.fix.yeni, 'NPV = Σ CF_t ÷ (1 + r)^t − C0, where CF_t is the cash flow in period t and r is the discount rate [1]');
  const d2 = { lang: 'en', title: 'Capital budgeting', slides: [{ id: 'k', lay: 'cover', els: [] }, sl('NPV formula', 'NPV = Σ CF_t, where CF_t is the cash flow of the project [1]\nDiscounting reflects the time value of money [1].')] };
  const b2 = []; K.akBulgu(d2, b2); const y = b2.find((z) => /formula is incomplete/.test(z.why || '')); assert.ok(y, 'iki terim eksik → bulgu var'); assert.ok(!y.fix, 'formülü yeniden kurmak otomatik değil');
});
test('T17 FIX-05 RAG notunun anlamı korunur: gerçek Faz 4 notundaki "MRR … kaçıncı sırada geldiğini inceler" asetatın kendi içeriğidir (ntBilgi), not onarımı uygulanmaz; gerçek geçiş cümlesi ("Şimdi … karşılaştıralım") bilgilendirici sayılmaz', () => {
  const s = { id: 'r3', lay: 'table', notes: 'RAG sistemlerinin başarısı hem getirme hem de üretim aşamalarında ayrı ölçütlerle değerlendirilir. Recall@k ilgili belgelerin kaçının çekildiğini ölçerken, Ortalama Karşılıklı Sıra yani MRR doğru bilginin kaçıncı sırada geldiğini inceler. Şimdi geleneksel RAG ile gelişmiş Self-RAG yaklaşımlarını karşılaştıralım.',
    els: [{ id: 'h', type: 'h', text: 'Getirme ve Üretim Kalite Değerlendirme Ölçütleri' }, { id: 't', type: 'table', table: { headers: ['Ölçüt', 'Odak Alanı', 'Değerlendirilen Nitelik', 'Hedef Durum'], rows: [['Recall@k', 'Getirme Kalitesi', 'İlgili belgelerin ilk k sonuçta bulunma oranı', 'Yüksek kapsayıcılık'], ['MRR', 'Getirme Sıralaması', 'İlk ilgili belgenin başarı sırasının tersi', 'Üst sırada getirme'], ['Faithfulness', 'Üretim Kalitesi', 'Yanıtın getirilen bağlama sadakat derecesi', 'Sıfır halüsinasyon']] } }] };
  const bilgi = 'Recall@k ilgili belgelerin kaçının çekildiğini ölçerken, Ortalama Karşılıklı Sıra yani MRR doğru bilginin kaçıncı sırada geldiğini inceler.', gecis = 'Şimdi geleneksel RAG ile gelişmiş Self-RAG yaklaşımlarını karşılaştıralım.';
  assert.equal(K.ntBilgi(s, bilgi, ''), true, 'asetatın kendi ölçütlerini anlatan cümle'); assert.equal(K.ntBilgi(s, gecis, ''), false, 'karşı örnek: başka asetatı anlatan geçiş');
  const d = { lang: 'tr', slides: [s] }; assert.equal(K.imAkMetin(d, s, { ak: 'not', cumle: bilgi, yeni: '' }), null, 'bilgilendirici not cümlesi silinmez');
  assert.ok(K.imAkMetin(d, s, { ak: 'not', cumle: gecis, yeni: 'Sıradaki asetat sonuçları özetler.' }), 'gerçek yanlış geçiş yine düzeltilebilir');
});
test('T19/T20/T21 FIX-07 kaynak niteliği (genel sınıflar, alan adı listesi değil): yapay zekâ ansiklopedisi, kurumsal alan adında arama tuzağı (yol + sayfa metni), topluluk vikisi, geri çekilmiş yayın; .gov otomatik güvenilir değil; resmî belgeler/kamu kurumları engellenmez', () => {
  const S = (u, t, m) => KN.knSinif(u, t || '', m || '');
  assert.equal(S('https://covid.fabriciano.mg.gov.br/official-origin/npv-and-irr-in-excel-a-quick-guide-1767648042', 'NPV And IRR In Excel'), 'parazit');
  assert.equal(S('https://www.cityx.gov/news/report', 'Report', 'See https://cityx.gov/a/b-c-1767646865 and https://www.cityx.gov/a/d-1767648042 more'), 'parazit', 'yol temiz, sayfa aynı alanda ≥2 tuzak bağlantısı');
  assert.equal(S('https://grokipedia.com/page/Pumped-storage_hydroelectricity', 'Pumped-storage hydroelectricity — Grokipedia'), 'yz');
  assert.equal(S('https://example.org/x', 'Some topic', 'This article was generated by AI and fact-checked by Grok.'), 'yz', 'sayfa beyanı');
  assert.equal(S('https://enipedia.org/wiki/pumped_storage_hydropower_project', 'x'), 'topluluk');
  assert.equal(S('https://pubmed.ncbi.nlm.nih.gov/123/', 'RETRACTED: Effect of X'), 'geri'); assert.equal(S('https://link.springer.com/article/10.1007/x', 'Retraction Note to: A study of Y'), 'geri');
  /* karşı örnekler: resmî/kurumsal ve teknik belgeler engellenmez; "retraction" konu adı geri çekilme değildir */
  [['https://www.saglik.gov.tr/TR,2644/ilacim-ne-eksik-ne-fazla.html', 'İlacım'], ['https://docs.python.org/3/library/decimal.html', 'decimal'], ['https://learn.microsoft.com/en-us/office/npv-function', 'NPV function'],
    ['https://www.energy.gov/eere/water/pumped-storage-hydropower', 'Pumped Storage Hydropower'], ['https://wiki.archlinux.org/title/Systemd', 'systemd'], ['https://example.org/a', 'Retraction of the gingiva in periodontitis'],
    ['https://www.investopedia.com/terms/n/npv.asp', 'Net Present Value'], ['https://www.tuik.gov.tr/a/b-2024', 'Nüfus 2024']].forEach(([u, t]) => assert.equal(S(u, t), '', 'engellenmemeli: ' + u));
  assert.equal(KN.knParazit('https://www.energy.gov/eere/water/pumped-storage-hydropower', ''), false); assert.equal(KN.knParazit('https://example.com/x-1767648042', ''), false, 'kurumsal olmayan alan adı tuzak sınıfına girmez (sıradan sınıflar)');
});
test('FIX-07 sunucu ↔ istemci kopyaları birebir (KN_YZ/KK_YZ, başlık, topluluk, geri çekilme; tuzak yol kuralı); istemci sınıfı sunucuyla aynı; KK_SURUM 6; yeni sınıflar "zayıf" (yalnız info), geri çekilmiş = uyarı', () => {
  [['KN_YZ', 'KK_YZ'], ['KN_YZ_BASLIK', 'KK_YZ_BASLIK'], ['KN_TOPLULUK', 'KK_TOPLULUK'], ['KN_TOPLULUK_YOL', 'KK_TOPLULUK_YOL'], ['KN_GERI', 'KK_GERI']].forEach(([a, b]) => assert.equal(String(KN[a]), String(KK[b]), a + ' ≠ ' + b));
  const kp = cut('const knParazit = ', 'const knSinif = ', SRV_TS), yol = kp.slice(kp.indexOf('  if (/') + 6, kp.indexOf('.test(p)) return true;')); assert.ok(yol.length > 8, 'sunucu tuzak yol kuralı'); assert.equal(String(KK.KK_PARAZIT_YOL), yol);
  [['https://covid.fabriciano.mg.gov.br/official-origin/npv-and-irr-in-excel-a-quick-guide-1767648042', 'NPV'], ['https://grokipedia.com/page/X', 'X — Grokipedia'], ['https://enipedia.org/wiki/x', 'x'], ['https://pubmed.ncbi.nlm.nih.gov/1/', 'RETRACTED: X'], ['https://www.energy.gov/a', 'A'], ['https://docs.python.org/3/', 'Docs']]
    .forEach(([u, t]) => { const U = new URL(u); assert.equal(KK.kkNitelik(U.hostname.replace(/^www\./, ''), U.pathname, t), KN.knSinif(u, t, ''), 'istemci ≠ sunucu: ' + u); });      /* istemci imzası (alan adı, yol, başlık) */
  assert.match(INK, /\n  var KK_SURUM = 8;/, 'KK_SURUM 8 (eski kalite kaydı yeniden hesaplanır; v3.0: 6 → 8)'); ['yz', 'topluluk', 'parazit'].forEach((k) => assert.equal(KK.KK_ZAYIF[k], 1, k)); assert.ok(!KK.KK_ZAYIF.geri, 'geri çekilmiş "zayıf tür" değil, ayrı uyarı');
  assert.match(INK, /SOURCE_RETRACTED: \['warning'/); assert.match(INK, /SOURCE_WEAK_TYPE: \['info'/);
});
test('FIX-07 künye başlığı: başlık yerine gelen adres / %-kodlu yol okunur hâle gelir (ek ve kimlik numarası atılır); okunur başlık değişmez; harf kalmazsa alan adı', () => {
  const u = 'https://www.ksu.edu.tr/depo/belgeler/%C4%B0Y.RH.01%20AKILCI%20ANT%C4%B0B%C4%B0YOT%C4%B0K%20KULLANIMI%20VE%20ANT%C4%B0B%C4%B0YOT%C4%B0K%20PROF%C4%B0LAKS%C4%B0%20REHBER%C4%B0_1710191544366883_1711171142.pdf';
  assert.equal(KN.baslikAdres(u.slice(0, 200), u), 'İY.RH.01 AKILCI ANTİBİYOTİK KULLANIMI VE ANTİBİYOTİK PROFİLAKSİ REHBERİ');
  assert.equal(KN.baslikAdres('Normal Başlık', 'https://a.com/x'), 'Normal Başlık'); assert.equal(KN.baslikAdres('https://a.com/123.pdf', 'https://a.com/123.pdf'), 'a.com');
});
test('T24 FIX-09 dosya adı eki DESTENİN dilinde (EN destede "DRAFT", TR destede "TASLAK"); ileti arayüz dilinde; hazır destede ek yok', () => {
  const kurT = (durum) => new Function('yayinKarar', 'teknikTazeSonuc', 'teknikQA', 'pqT', INK.match(/  var teslimTaslak = function[\s\S]*?\n  var kapiAlan = /)[0].replace(/\n  var kapiAlan = $/, '') + ';return teslimTaslak;')(() => ({ durum }), () => null, () => ({}), (tr) => tr);
  assert.equal(kurT('not_ready')({ lang: 'en' }).ek, ' (DRAFT - not ready)'); assert.equal(kurT('needs_review')({ lang: 'en' }).ek, ' (DRAFT - needs review)');
  assert.equal(kurT('not_ready')({ lang: 'tr' }).ek, ' (TASLAK - hazır değil)'); assert.match(kurT('not_ready')({ lang: 'en' }).ileti, /TASLAK/, 'ileti arayüz dilinde (çevirici EN arayüzde çevirir)'); assert.equal(kurT('ready')({ lang: 'en' }), null);
});
test('T24 FIX-09 gündem: doğal sınırsız uzun başlık sözcük ortasından "…" ile kesilmez (≤70 tam); ikili ilişkinin "and"i kesilmez; #88-T "Comparative analysis of A and B" kuralı aynen; çok uzunsa kesildiği görünür', () => {
  const g = new Function(INK.match(/    var gundemMadde = function[^\n]+/)[0] + ';return gundemMadde;')();
  assert.equal(g('Grid Balancing, Inertia, and Long-Duration Storage Capabilities'), 'Grid Balancing, Inertia, and Long-Duration Storage Capabilities');
  assert.equal(g('Comparison Between Pumped-Storage Hydropower and Lithium-Ion Batteries'), 'Comparison Between Pumped-Storage Hydropower and Lithium-Ion Batteries');
  assert.equal(g('Comparative Analysis of Screening Efficacy and Diagnostic Accuracy in Clinical Practice'), 'Comparative Analysis of Screening Efficacy', '#88-T sözleşmesi');
  const u = g('Extremely Long Heading Without Any Natural Boundary Whatsoever Spanning Many Many Words Here'); assert.ok(u.length <= 61 && /…$/.test(u) && !/\S…$/.test(u.replace(/\s+\S*…$/, '')), u);
});
test('T24 FIX-09 Acadia paneli: üretim kapısı "tamam" iken kanıt kontrolü "yapılamadı" çelişkisi açıklanır (iki ayrı denetim; yapılamadı ≠ yanlış); kapı denetlenmediyse ya da kontrol tamamsa açıklama yok', () => {
  const f = new Function('X', 'pqT', INK.match(/    var imKapiAyri = function[\s\S]*?'<\/small><\/p>'; };/)[0] + ';return imKapiAyri;')((t) => String(t), (tr) => tr);
  const t = f({ yol: { kapi: { denetim: 'tamam', destek: 10 } } }, { yapilamadi: 10 }); assert.match(t, /tamamlandı \(10 iddia destekli\)/); assert.match(t, /iddianın yanlış olduğunu değil/); assert.ok(!/\d+\s*\/\s*100|puan/.test(t), 'puan yok');
  assert.equal(f({ yol: { kapi: { denetim: 'yapilamadi' } } }, { yapilamadi: 3 }), ''); assert.equal(f({ yol: { kapi: { denetim: 'tamam', destek: 4 } } }, { yapilamadi: 0, bekliyor: 0 }), '');
});
test('T25 FIX-10 paketleyici (gerçek betik, geçici kopya kökte): anahtar örüntüsü bulunursa derleme DURUR, iletide yol + tür var, değer YOK; "_" klasörü ve geliştirme klasörleri dist\'e girmez; anon JWT engellenmez', () => {
  const P = require('../tools/cloudflare-paketle.js');
  const k = 'gsk_' + 'Ab1'.repeat(10), sr = 'eyJ' + Buffer.from('{"alg":"HS256"}').toString('base64url').slice(3) + '.' + Buffer.from(JSON.stringify({ role: 'service_role', iss: 'x' })).toString('base64url') + '.' + 'sig_'.repeat(5);
  const anon = 'eyJ' + Buffer.from('{"alg":"HS256"}').toString('base64url').slice(3) + '.' + Buffer.from(JSON.stringify({ role: 'anon', iss: 'x' })).toString('base64url') + '.' + 'sig_'.repeat(5);
  assert.deepEqual(P.gizliTara('var a = "' + k + '";'), ['groq']); assert.deepEqual(P.gizliTara(sr), ['supabase-service-role']); assert.deepEqual(P.gizliTara(anon), [], 'herkese açık anon anahtar engellenmez');
  assert.deepEqual(P.gizliTara('AIza' + 'x'.repeat(35)), ['google']); assert.deepEqual(P.gizliTara('düz metin'), []);
  /* RC-04: ses dosyası yolu anahtar değil; gerçek anahtar örüntüleri yine durdurur */
  assert.deepEqual(P.gizliTara('{"Sit at your desk and open your book!": "en/sit-at-your-desk-and-open-your-book-2459af.mp3"}'), [], 'yanlış pozitif');
  for (const k2 of ['sk-' + 'A1b2C3d4E5f6G7h8I9j0K1l2', 'sk-proj-' + 'Ab12'.repeat(8), 'OPENAI_API_KEY=sk-' + 'Zz9'.repeat(10), '"sk-' + 'q'.repeat(24) + '"']) assert.deepEqual(P.gizliTara(k2), ['openai'], 'gerçek örüntü durdurur: ' + k2.slice(0, 12));
  assert.deepEqual(P.gizliTara(fs.readFileSync(path.join(__dirname, '..', 'kids/ses/liste.json'), 'utf8')), [], 'kayıtlı kids/ses/liste.json temiz');
  /* FINAL RC MICRO FIX (Codex: '{"credentialPath":"fixture/sk-proj-…"}' eşleşmiyordu): önüne yol/karakter eklenmiş gerçek biçimler durdurur; sözcük-tire ses yolları durdurmaz.
     Sentetik değerler yalnız örüntü biçimidir (gerçek anahtar değil). */
  const SY = 'SYNTHETIC_NOT_A_REAL_KEY_'.repeat(2), ALN = 'Q7w'.repeat(16);
  for (const k3 of [JSON.stringify({ credentialPath: 'fixture/sk-proj-' + SY }), 'fixture/sk-proj-' + SY, 'a/b.c/sk-' + 'q'.repeat(24), 'x.sk-' + 'q'.repeat(24), 'x-sk-' + 'q'.repeat(24), 'x_sk-' + 'q'.repeat(24),
    'keysk-proj-' + SY, 'Xsk-svcacct-' + SY, 'prefixsk-admin-' + SY, 'zzsk-ant-api03-' + SY, 'abcsk-' + ALN, '/assets/sk-' + ALN + '.js'])
    assert.deepEqual(P.gizliTara(k3), ['openai'], 'önekli gerçek biçim durdurur: ' + k3.slice(0, 18));
  for (const k4 of ['xsk_' + 'ab12'.repeat(11), 'sk_' + 'ab12'.repeat(11) + 'gz', 'fixture/sk_' + 'ab12'.repeat(11)]) assert.deepEqual(P.gizliTara(k4), ['elevenlabs'], 'önekli/sonekli ElevenLabs biçimi: ' + k4.slice(0, 10));
  for (const ok of ['en/sit-at-your-desk-and-open-your-book-2459af.mp3', 'en/ask-for-help-and-say-thank-you-please-7e801c.mp3', 'kids/ses/en/risk-assessment-checklist-for-students-c6d0ea.mp3',
    'fx/task-and-desk-and-kiosk-and-whisk-and-brisk-543539.mp3', 'en/a-desk-sk-ok-543539.mp3', '.kiosk-banner-and-desk-layout-wrapper{}', 'labs/brisk-walking-and-dusk-skyline-loop.mp4'])
    assert.deepEqual(P.gizliTara(ok), [], 'olağan yol anahtar değil: ' + ok);
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'axpkt-')); try {
    const yaz = (r, m) => { fs.mkdirSync(path.dirname(path.join(T, r)), { recursive: true }); fs.writeFileSync(path.join(T, r), m); };
    fs.mkdirSync(path.join(T, 'tools')); fs.copyFileSync(path.join(__dirname, '..', 'tools', 'cloudflare-paketle.js'), path.join(T, 'tools', 'cloudflare-paketle.js'));
    ['_headers', '_redirects', 'sw.js'].forEach((f) => yaz(f, '/* ' + f + ' */')); yaz('index.html', '<!doctype html><title>x</title>'); yaz('js/app.js', 'var url = "x";');
    yaz('kids/ses/_deneme/deneme.mp3', 'x'); yaz('js/_taslak/a.js', 'x'); yaz('supabase/functions/x/index.ts', 'x'); yaz('tests/a.js', 'x'); yaz('.env', 'GROQ=' + k);
    yaz('js/sizinti.js', 'var anahtar = "' + k + '";');
    let r = cp.spawnSync(process.execPath, [path.join(T, 'tools', 'cloudflare-paketle.js')], { encoding: 'utf8' });
    assert.notEqual(r.status, 0, 'gizli anahtarla derleme durmalı'); const ileti = r.stderr + r.stdout; assert.match(ileti, /Yayın durduruldu/); assert.match(ileti, /js\/sizinti\.js \[groq\]/); assert.ok(!ileti.includes(k), 'değer iletiye yazılmaz'); assert.equal(fs.existsSync(path.join(T, 'dist')), false, 'dist üretilmedi');
    fs.unlinkSync(path.join(T, 'js', 'sizinti.js'));
    r = cp.spawnSync(process.execPath, [path.join(T, 'tools', 'cloudflare-paketle.js')], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
    const dist = []; const gez = (k0, rel) => fs.readdirSync(k0).forEach((a) => { const t = path.join(k0, a), q = rel ? rel + '/' + a : a; if (fs.statSync(t).isDirectory()) gez(t, q); else dist.push(q); }); gez(path.join(T, 'dist'), '');
    assert.deepEqual(dist.sort(), ['_headers', '_redirects', 'index.html', 'js/app.js', 'sw.js'], 'yalnız yayın dosyaları: ' + dist.join(', '));
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});
test('T26 FIX-11 SQL sözleşmesi (statik): tablo RLS + yetkisiz; her işlev security definer + search_path; anon/public çalıştıramaz; tavanlar CHECK ile (hak ≤ 2, fiziksel ≤ 4); ayır atomik ve tek kimlik; çağrı yalnız "r"; sonuç bir kez; iade fiziksel sayacı geri almaz; kimlik işlevi misafiri dışlar; geri dönüş satırları var', () => {
  const Q = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261215_sunum_ek_bilet.sql'), 'utf8').replace(/\r\n/g, '\n');
  const fn = [...Q.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)\s*\nreturns (\w+) language (\w+) (\w+) security definer set search_path = public as \$\$/g)];
  assert.equal(fn.length, 9, fn.map((m) => m[1]).join()); assert.equal((Q.match(/create or replace function/g) || []).length, 9, 'her işlev security definer + search_path');
  assert.match(Q, /enable row level security;/); assert.match(Q, /revoke all on table public\.sunum_ek_bilet from public, anon, authenticated;/); assert.ok(!/create policy/i.test(Q), 'politika yok: tabloya doğrudan erişim yok');
  assert.match(Q, /harcanan >= 0 and harcanan <= 2/); assert.match(Q, /fiziksel >= 0 and fiziksel <= 4/); assert.match(Q, /when coalesce\(\(auth\.jwt\(\)->>'is_anonymous'\)::boolean, false\) then null else auth\.uid\(\)/);
  const govde = (ad) => { const i = Q.indexOf('function public.' + ad + '('), j = Q.indexOf('$$;', i); return Q.slice(i, j); };
  assert.match(govde('sunum_ek_ayir'), /not \(b\.ops \? p_op\)/); assert.match(govde('sunum_ek_ayir'), /b\.fiziksel < 4/); assert.match(govde('sunum_ek_ayir'), /least\(greatest\(coalesce\(p_max, 0\), 0\), 2\)/);
  assert.match(govde('sunum_ek_cagri'), /b\.ops->>p_op = 'r' and b\.fiziksel < 4/); assert.match(govde('sunum_ek_sonuc'), /b\.ops->>p_op = 'r'/); assert.ok(!/fiziksel\s*=/.test(govde('sunum_ek_sonuc')), 'iade fiziksel sayacı geri almaz');
  ['sunum_ek_al', 'sunum_ek_harca', 'sunum_ek_ayir', 'sunum_ek_cagri', 'sunum_ek_sonuc', 'sunum_ek_kilit', 'sunum_ek_birak'].forEach((a) => assert.match(govde(a), /b\.user_id = public\.sunum_ek_kim\(\)/, a + ' yalnız kendi satırı'));
  assert.match(Q, /revoke all on function[\s\S]*from public, anon/); assert.match(Q, /--\s+drop table if exists public\.sunum_ek_bilet;/, 'geri dönüş satırı');
});

/* ================================================================ B · gerçek işleyici (sağlayıcılar taklit) */
const K96 = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const K96_NOT = "      if (gorev === 'not') return gm(JSON.stringify({ r: [] }));"; assert.equal(K96.split(K96_NOT).length, 2, 'sunum-96-bplus düzeneği: not taklidi');
const HZ = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K96.slice(K96.indexOf('const SRV_K = readSource'), K96.indexOf('const BP = ')).split(K96_NOT).join("      if (gorev === 'not') return o.notHata ? hataY(o.notHata) : gm(JSON.stringify({ r: [] }));") + '\n' + 'return { kos, derle, degis, SRV, SRV_K };')(require, assert, fs, path, ts, readSource, __dirname);      /* o.notHata: not genişletme görevi taklidi hata döner */
const IST = require('./_akademik-olcum.js').yukle(SRV_TS, INK).IST;
const govdeM = (m) => m + ' is a numerical method for partial differential equations. It divides the problem domain into small pieces and solves local equations that are assembled into a global system. Its accuracy depends on mesh quality and solver choice.';
const kaynak = (t, u, sc, m) => ({ url: u, title: t, content: m || govdeM(t), raw_content: m || govdeM(t), score: sc == null ? 0.9 : sc, published_date: '' });
const KAY = [kaynak('Finite element method', 'https://a.example/fe'), kaynak('Finite volume method', 'https://b.example/fv'), kaynak('Finite difference method', 'https://c.example/fd')];
const INS = 'Cover these components: (1) Finite element method: how it divides a domain into elements. (2) Finite volume method: conservation over control volumes. (3) Finite difference method: derivatives on a grid.';
const GOV = { topic: 'Numerical methods for engineering', instructions: INS, story: 'auto', slideCount: 6, contentCount: 4, tone: 'academic', language: 'en' };
const NOT = (t) => 'Explain ' + t.toLowerCase() + ' briefly for the audience, connect it to the engineering problem and add one detail from the cited source before moving on.';
const SLD = (t, b, src) => ({ title: t, kind: 'list', bullets: b, notes: NOT(t), src: [src || 1] });
const FE = SLD('Finite element method', ['The finite element method divides the domain into small elements and assembles local equations.', 'Element accuracy depends on mesh quality and the chosen shape functions.'], 1);
const FV = SLD('Finite volume method', ['The finite volume method enforces conservation of flux over each control volume.', 'Finite volume schemes are widely used for fluid flow and heat transfer simulations.'], 2);
const FD = SLD('Finite difference method', ['The finite difference method approximates derivatives on a structured grid of points.', 'Finite difference stencils are simple to implement for regular geometries.'], 3);
const OZ = SLD('Summary', ['The three methods differ in how they discretise the governing equations.', 'Method choice depends on geometry, conservation needs and accuracy.'], 1);
const YZ = (slides) => JSON.stringify({ title: 'Numerical methods compared', slides });
const dusenIst = (r) => arr(r.j && r.j.engine && r.j.engine.sayi && r.j.engine.sayi.dusen).length ? r.j.engine.sayi.dusen : arr(r.j && r.j.engine && r.j.engine.dusen);
const dusenOf = (r) => { const e = r.j && r.j.engine || {}; return arr((e.sayi && e.sayi.dusen) || e.dusen || (e.kapi && e.kapi.dusen)); };
const istemciSlides = (r) => arr(r.j.slides).map((s) => ({ plan: s.plan, els: [{ type: 'h', text: s.title }].concat(arr(s.bullets).length ? [{ type: 'ul', text: s.bullets.join('\n') }] : []).concat(s.table ? [{ type: 'table', table: s.table, data: s.table }] : []), notes: s.notes }));
const gerek = (r, rx) => arr(r.j.engine.kapi.gereksinim).find((g) => rx.test(g.rid || g.ad));
const yazimSay = (r) => r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'yazim').length;

test('T01 FIX-01 anlam denetimi 503 (yapılamadı) iken destede GÖVDESİYLE var olan istenen bölümler eksik sayılmaz: "henüz doğrulanamadı" (neden dogrulanmadi), gerekEksik 0, telafi önerilmez; istemci SECTION_DROPPED vermez', async () => {
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'yok', kaynaklar: KAY }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));
  const kp = r.j.engine.kapi; assert.equal(kp.denetim, 'yapilamadi', 'anlam denetimi 503: ' + kp.denetim); assert.equal(kp.gerekEksik || 0, 0, 'eksik bölüm yok: ' + JSON.stringify(kp.gereksinim));
  assert.ok((kp.gerekDogrulanmadi || 0) >= 3, 'üç bileşen de "doğrulanamadı": ' + kp.gerekDogrulanmadi);
  const D = dusenOf(r).filter((x) => x.gerek); assert.ok(!D.some((x) => x.neden === 'bos'), 'telafi tetikleyen "bos" yok: ' + JSON.stringify(D)); assert.ok(D.every((x) => x.neden === 'dogrulanmadi'), JSON.stringify(D.map((x) => x.neden)));
  const g = IST.gerekDegerle({ yol: { dusen: D.map((x) => Object.assign({}, x, { t: x.baslik })) }, slides: istemciSlides(r) }); assert.deepEqual(g.eksik, [], 'istemci: bölüm kaybı yok'); assert.equal(g.dogrulanmadi.length, 3);
});
test('T01-M mutasyon: FIX-01 gevşek sayımı kaldırılırsa aynı girdide var olan bölümler yine "bos" (eksik) olur (Faz 4 tarih/RAG kusuru yeniden üretilir)', async () => {
  const S = HZ.degis(HZ.SRV, 'if (!/^(?:tamam|sorunlu)$/.test(String(kapi.denetim || ""))) {', 'if (false) {');
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'yok', kaynaklar: KAY, srv: S }); assert.equal(r.status, 200);
  assert.ok((r.j.engine.kapi.gerekEksik || 0) >= 1 || dusenOf(r).some((x) => x.gerek && x.neden !== 'dogrulanmadi'), 'mutasyon kusuru görünür kılmalı: ' + JSON.stringify(r.j.engine.kapi));
});
test('T02 FIX-01 gerçekten eksik bölüm 503\'te de eksik kalır (gevşetme yalnız kararsız satırı ok sayar, olmayan içeriği uydurmaz): FD destede yok → neden "bos", gerekEksik ≥ 1, istemci SECTION_DROPPED', async () => {
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, OZ]), anlam: 'yok', kaynaklar: KAY }); assert.equal(r.status, 200);
  const fd = dusenOf(r).find((x) => x.gerek && /difference/i.test(x.baslik)); assert.ok(fd && fd.neden === 'bos', JSON.stringify(dusenOf(r))); assert.ok(r.j.engine.kapi.gerekEksik >= 1);
  const g = IST.gerekDegerle({ yol: { dusen: dusenOf(r).map((x) => Object.assign({}, x, { t: x.baslik })) }, slides: istemciSlides(r) }); assert.ok(g.eksik.some((a) => /difference/i.test(a)), JSON.stringify(g));
});
test('T03 FIX-01 yalnız başlık tam karşılama değildir: FD asetatının başlığı var ama gövdesi konuyu işlemiyor → 503\'te "dogrulanmadi" DEĞİL ("desteksiz", içerik eksik); gövdeli komşular doğrulanamadı', async () => {
  const FDb = SLD('Finite difference method', ['It is widely used today.', 'It has a long history.'], 3);
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FDb, OZ]), anlam: 'yok', kaynaklar: KAY }); assert.equal(r.status, 200);
  const D = dusenOf(r).filter((x) => x.gerek), fd = D.find((x) => /difference/i.test(x.baslik)); assert.ok(fd, 'FD eksiklik listesinde: ' + JSON.stringify(D)); assert.notEqual(fd.neden, 'dogrulanmadi', 'yalnız başlık doğrulanamadı sayılmaz'); assert.ok(/^(?:desteksiz|bos)$/.test(fd.neden), fd.neden);
  assert.ok(D.filter((x) => x.neden === 'dogrulanmadi').length >= 2, 'gövdeli FE/FV doğrulanamadı');
});
test('T04 FIX-01 tablo satırı kapsar: bileşenin kendi asetatı yok ama karşılaştırma tablosunda adıyla ve içerikli hücrelerle var → eksik değil', async () => {
  const TB = { title: 'Methods compared', kind: 'table', bullets: [], table: { headers: ['Method', 'Main idea', 'Typical use'], rows: [['Finite element method', 'divides the domain into small elements with shape functions', 'structural mechanics and solid stress analysis'], ['Finite volume method', 'conserves flux across each control volume boundary', 'fluid dynamics and heat transfer simulations'], ['Finite difference method', 'approximates derivatives on structured grid points', 'heat conduction on regular rectangular geometries']] }, notes: NOT('Methods compared'), src: [1, 2, 3] };
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, TB, OZ]), anlam: 'ok', kaynaklar: KAY }); assert.equal(r.status, 200);
  assert.ok(!dusenOf(r).some((x) => x.gerek && /difference/i.test(x.baslik)), 'tablo satırı kapsar: ' + JSON.stringify(dusenOf(r))); assert.equal(r.j.engine.kapi.gerekEksik || 0, 0);
  const r2 = await HZ.kos(GOV, { yazim: YZ([FE, FV, Object.assign({}, TB, { table: { headers: TB.table.headers, rows: TB.table.rows.slice(0, 2) } }), OZ]), anlam: 'ok', kaynaklar: KAY });
  assert.ok(dusenOf(r2).some((x) => x.gerek && /difference/i.test(x.baslik)), 'karşı örnek: satır yoksa eksik');
});
test('T06/T07 FIX-02 sınırlı yeniden deneme ve sahte başarı yok: yazım hep 503 → Gemini en çok 3 deneme (lite, ikinci model, bir yeniden deneme), anlam en çok 2; Groq yedeği #72 sözleşmesiyle en çok 2; hepsi düşerse 502 write_failed, asetat yok', async () => {
  const r = await HZ.kos(GOV, { yazimHata: 503, anlam: 'yok', kaynaklar: KAY }); assert.equal(r.status, 502, JSON.stringify(r.j).slice(0, 200)); assert.equal(r.j.code, 'write_failed');
  assert.ok(!arr(r.j.slides).length, 'sahte deste yok'); assert.ok(yazimSay(r) <= 3, 'Gemini yazım ≤ 3: ' + yazimSay(r)); assert.ok(r.iz.filter((x) => x.p === 'groq' && x.gorev === 'yazim').length <= 2, 'Groq yedeği #72 sözleşmesiyle en çok 2 (120b; yalnız 5xx\'te küçük model): ' + r.iz.filter((x) => x.p === 'groq').length);
  assert.equal(r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'yazim').length, 3, 'FIX-02: hepsi 5xx iken yazım bir kez yeniden denendi (lite, ikinci model, lite)');
  const r2 = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'yok', kaynaklar: KAY }); assert.ok(r2.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam').length <= 2, 'anlam 503: en çok iki deneme');
});
test('T06b FIX-02 devre kesici görev başına sayar: not genişletme görevi iki kez 503 alsa da (görev içi yeniden deneme) sonraki anlam denetimi Gemini\'ye gider ve tamamlanır; mutasyonda (deneme başına sayım) anlam denetimi Gemini\'siz kalır', async () => {
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'ok', notHata: 503, kaynaklar: KAY }); assert.equal(r.status, 200);
  const g = (gv) => r.iz.filter((x) => x.p === 'gemini' && x.gorev === gv).length; assert.equal(g('not'), 2, 'not: bir yeniden deneme'); assert.ok(g('anlam') >= 1, 'anlam Gemini\'ye gitti'); assert.equal(r.j.engine.kapi.denetim, 'tamam', JSON.stringify(r.j.engine.kapi).slice(0, 200));
  const M = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'ok', notHata: 503, kaynaklar: KAY, srv: HZ.degis(HZ.derle(HZ.degis(HZ.SRV_K, '&& !gHataSay) { gmHata++; gHataSay = true; }', ') { gmHata++; gHataSay = true; }')), 'srcs = web.map((r, i) => ({', 'srcs = (TEST_KAYNAK || web).map((r, i) => ({') });      /* TS kaynağında mutasyon, sonra düzeneğin aynı derlemesi */
  assert.equal(M.iz.filter((x) => x.p === 'gemini' && x.gorev === 'anlam').length, 0, 'mutasyon: kesici tek görevde tükenir'); assert.notEqual(M.j.engine.kapi.denetim, 'tamam');
});
test('T09 FIX-02 413 yeniden gönderilmez: yazım 413 → aynı model ikinci kez çağrılmaz, ikinci Gemini modeli de aynı yükü almaz; dürüst hata', async () => {
  const r = await HZ.kos(GOV, { yazimHata: 413, anlam: 'yok', kaynaklar: KAY });
  const Y = r.iz.filter((x) => x.p === 'gemini' && x.gorev === 'yazim').map((x) => (String(x.url).match(/models\/([^:]+):/) || [])[1]); assert.ok(Y.length >= 1);
  assert.equal(new Set(Y).size, Y.length, 'aynı model 413\'ten sonra yeniden çağrılmadı: ' + Y.join(', ')); assert.ok(Y.length <= 1, '413 kalıcıdır, ikinci model aynı büyük yükü almaz: ' + Y.join(', '));
  assert.notEqual(r.status, 200, 'sahte başarı yok');
});
test('T19/T20 FIX-07 aday sıralaması (gerçek işleyici): geri çekilmiş yayın kaynak listesine girmez; konu dışı .gov ve kurumsal tuzak sayfa güven bonusu almaz; yapay zekâ ansiklopedisi konudaki gerçek kurumsal kaynağın önüne geçmez', async () => {
  const K2 = [kaynak('RETRACTED: Finite element accuracy study', 'https://pubs.example.org/fe-retracted', 1.0), kaynak('Finite element method — Grokipedia', 'https://grokipedia.com/page/Finite_element_method', 0.95),
    kaynak('Finite Element Method Quick Guide', 'https://covid.cityx.mg.gov.br/official-origin/finite-element-method-quick-guide-1767648042', 0.95), kaynak('Pumped storage hydropower', 'https://www.energy.gov/eere/water/pumped-storage', 0.95, 'Pumped storage hydropower stores energy by moving water between two reservoirs at different elevations.'),
    kaynak('Finite element method lecture notes', 'https://ocw.example.edu/fem-notes', 0.9), kaynak('Finite volume method', 'https://b.example/fv', 0.9), kaynak('Finite difference method', 'https://c.example/fd', 0.9)];
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'ok', kaynaklar: K2, srv: HZ.derle(HZ.SRV_K) }); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200));      /* değiştirilmemiş işleyici: aday seçim hattı (TEST_KAYNAK kısa yolu yok) */
  const us = (r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim') || {}).us || ''; const sira = (rx) => { const m = us.search(rx); return m < 0 ? Infinity : m; };
  assert.equal(sira(/RETRACTED: Finite element/), Infinity, 'geri çekilmiş yayın modele gitmedi'); assert.ok(!arr(r.j.sources).some((s) => /RETRACTED/.test(s.title)), 'kaynakçada yok');
  assert.ok(sira(/lecture notes/) < sira(/Grokipedia/), 'kurumsal konu kaynağı yapay zekâ ansiklopedisinden önce'); assert.ok(sira(/lecture notes/) < sira(/Quick Guide/), 'kurumsal konu kaynağı tuzak sayfadan önce');
});

test('T19-M mutasyon: FIX-07 geri çekilme süzgeci kaldırılırsa geri çekilmiş yayın yazım istemine girer', async () => {
  const K2 = [kaynak('RETRACTED: Finite element accuracy study', 'https://pubs.example.org/fe-retracted', 1.0), kaynak('Finite element method lecture notes', 'https://ocw.example.edu/fem-notes', 0.9), kaynak('Finite volume method', 'https://b.example/fv', 0.9), kaynak('Finite difference method', 'https://c.example/fd', 0.9)];
  const S = HZ.degis(HZ.derle(HZ.SRV_K), '.filter((r) => r._kn !== "geri" && !KN_DAYANAK_DISI.has(r._kn))', '.filter((r) => true)')      /* v3.0: süzgeç dayanak-dışı sınıfla birleşti; mutasyon iki koşulu birlikte kaldırır (yalnız geri çekilme kanıtı için aynı etki) */;
  const r = await HZ.kos(GOV, { yazim: YZ([FE, FV, FD, OZ]), anlam: 'ok', kaynaklar: K2, srv: S }); const us = (r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim') || {}).us || '';
  assert.ok(/RETRACTED: Finite element/.test(us), 'mutasyonda geri çekilmiş yayın modele gider');
});

/* ================================================================ C · gerçek Chrome */
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kosC = (govde, kaynakInk) => { const Z = duzenek({ ink: (kaynakInk || ink).replace(SON, KANCA + SON) }); const h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  return Z.kos('vf.html', 'vf' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=120000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const degisC = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const F3 = fs.readFileSync(path.join(__dirname, 'sunum-v3-faz3.js'), 'utf8').replace(/\r\n/g, '\n');
const F3R = new Function('ink', 'assert', F3.slice(F3.indexOf('const kyH = '), F3.indexOf('/* ---------- A: kaynak sözleşmeleri')) + F3.slice(F3.indexOf('const PS1 = '), F3.indexOf('const YUKLE = ')) + ';return { REG, YO_OK };')(ink, assert);
const SAR = new Function('return ' + F3.match(/  const SAR = ([^\n]+);$/m)[1])();
const YUKLE = (D) => `X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(${JSON.stringify(D)})) + '); renderAll(); 1'); await bekle(400);`;
const TAKLIT = (yanit) => `window.__tek = []; X.ic('imTekCagir = function (ad, g) { window.__tek.push(JSON.parse(JSON.stringify(g))); return Promise.resolve(' + JSON.stringify(${JSON.stringify(yanit)}) + '); }; 1');`;
const SLAYT = "X.ic('deck.slides.map(function (s) { return JSON.stringify(s); })')";
const H503 = { v: 1, durum: 'hata', deneme: [{ saglayici: 'gemini', durum: 'sunucu' }, { saglayici: 'groq', durum: 'sunucu' }], hak: 'iade', kalan: 2 };

if (!CHROME) console.log('  ATLANDI  C (gerçek Chrome yok — CHROME_BIN ile yol verin). Bu testler GEÇTİ sayılmadı.');
else {
  test('T22/T24 FIX-08 yeniden oluşturma sağlayıcı hatası: eski asetat korunur, neden sınıfı dürüst (hepsi 5xx → "servis", kota, zaman aşımı, içerik reddi ayrı), hak iadesi sunucunun söylediği gibi; arayüz kartı eski asetatın korunduğunu ve hakkın düşülmediğini söyler', async () => {
    const o = await kosC(`var o = {}; ${YUKLE(F3R.REG())} var a0 = ${SLAYT};
      ${TAKLIT(H503)} var h = await X.ic('imYoIste(deck, "m2")'); o.servis = h; o.ayni = JSON.stringify(a0) === JSON.stringify(${SLAYT}); o.ek = X.ic('deck.yol.ekCagri'); o.hakM = X.ic('imYoHak(' + JSON.stringify(h) + ')'); o.servisM = X.ic('imYoNeden("servis")');
      ${TAKLIT({ v: 1, durum: 'hata', deneme: [{ saglayici: 'gemini', durum: 'kota' }], hak: 'iade', kalan: 2 })} o.kota = (await X.ic('imYoIste(deck, "m2")')).red;
      ${TAKLIT({ v: 1, durum: 'hata', deneme: [{ saglayici: 'gemini', durum: 'zaman' }], hak: 'harcandi', kalan: 1 })} h = await X.ic('imYoIste(deck, "m2")'); o.zaman = h.red; o.zamanHak = X.ic('imYoHak(' + JSON.stringify(h) + ')');
      ${TAKLIT({ v: 1, durum: 'red', neden: 'kanit_yok', hak: 'harcandi', kalan: 0 })} o.red = (await X.ic('imYoIste(deck, "m2")')).red; o.ayni2 = JSON.stringify(a0) === JSON.stringify(${SLAYT});
      ${YUKLE(F3R.REG())} ${TAKLIT(H503)} ${SAR([{ code: 'DATE_ROLE_CHANGED', severity: 'warning', source: 'content', tur: 'icerik', sid: 'm2', id: 'q1', message: 'x' }])}
      var d0 = ${SLAYT}; X.ic('openAudit(); 1'); await bekle(300); var b = document.querySelector('[data-im-yo="m2"]'); if (b) { b.click(); for (var k = 0; k < 40 && !document.querySelector('[data-im-yo-red]'); k++) await bekle(50); }
      var rk = document.querySelector('[data-im-yo-red]'); o.kart = rk ? rk.getAttribute('data-im-yo-red') + ' | ' + rk.textContent.replace(/\\s+/g, ' ') : null; o.kartAyni = JSON.stringify(d0) === JSON.stringify(${SLAYT}); R.o = o;`);
    assert.equal(o.servis.red, 'servis'); assert.equal(o.ayni, true, 'eski asetat korundu'); assert.equal(o.ek, 0, 'iade: hak düşülmedi'); assert.match(o.hakM, /hakkından düşülmedi/); assert.match(o.servisM, /eski asetat korundu/);
    assert.equal(o.kota, 'kota'); assert.equal(o.zaman, 'zaman'); assert.match(o.zamanHak, /bir ek işlem hakkı kullandı/); assert.match(o.zamanHak, /Kalan ek yapay zekâ işlemi: 1/); assert.equal(o.red, 'kanit_yok', 'içerik reddi "servis" sayılmaz'); assert.equal(o.ayni2, true);
    assert.ok(o.kart && /^servis \|/.test(o.kart) && /yeniden oluşturulamadı/.test(o.kart) && /eski asetat korundu/.test(o.kart) && /hakkından düşülmedi/.test(o.kart), 'kart: ' + o.kart); assert.equal(o.kartAyni, true);
    assert.ok(!/kanıt|desteklenmedi/i.test(o.kart.split('|')[1]), 'sağlayıcı hatası kanıt yetersizliği diye söylenmez');
  });
  test('T15 FIX-04 kullanıcının verdiği / destenin kendi girdilerinden hesaplanan sayı web\'de aranmaz (gerçek Faz 4 finans %7/%11 satırları); kaynaklı dış iddia aranabilir; temkinli yumuşatma yanlış olduğu bilinen hesap değerine önerilmez', async () => {
    const o = await kosC(`var o = {}; ${YUKLE(FIN)} var deck = X.ic('deck');
      var si = deck.slides.findIndex(function (s) { return s.els.some(function (e) { return typeof e.text === 'string' && /74,205/.test(e.text); }); }), s = deck.slides[si], e = s.els.filter(function (z) { return typeof z.text === 'string' && /74,205/.test(z.text); })[0];
      var sat = e.text.split('\\n').findIndex(function (l) { return /74,205/.test(l); }); var T = { as: si, elId: e.id, satir: sat, kod: 'UNVERIFIED_NUMBERS' };
      o.web = deck.kaynaklar.some(function (k) { return k.tur === 'web'; }); o.varsayim = X.ic('onAraVarsayim')(T, deck); o.uygun = X.ic('onAraUygun')(T, deck);
      o.temkin = X.ic('imTemkinAlt')(deck, { x: { code: 'UNVERIFIED_NUMBERS' }, T: T });
      e.text = e.text + '\\nGlobal pumped hydro capacity reached 179 GW in 2023 according to industry trackers [2].'; var T2 = { as: si, elId: e.id, satir: e.text.split('\\n').length - 1, kod: 'UNVERIFIED_NUMBERS' };
      o.dis = X.ic('onAraUygun')(T2, deck); o.disV = X.ic('onAraVarsayim')(T2, deck); R.o = o;`);
    assert.equal(o.web, true); assert.equal(o.varsayim, true, 'destenin kendi senaryosundan hesaplanan satır'); assert.equal(o.uygun, false, 'web araması önerilmez'); assert.equal(o.temkin, null, 'yanlış olduğu bilinen değer temkinle yumuşatılmaz (doğru yol hesap düzeltmesi)');
    assert.equal(o.disV, false); assert.equal(o.dis, true, 'karşı örnek: kaynaklı dış sayı aranabilir');
  });
  test('T15b FINAL-LIVE kuru koşu: gerçek MIB-02 finans2 satırları (kullanıcının vakası: 120,000 USD; 30,000 USD per year for 5 years) dile göre okunur, web\'de aranmaz; kaynaktan tek bir sayı (179 GW) taşıyan satır yine aranabilir; mutasyonda eski arama geri gelir', async () => {
    const D = { id: 'f2', title: 'Lease Versus Buy', lang: 'en', cur: 1, butunluk: { deger: [120000, 30000, 5, 8, 6, 10] }, kaynaklar: [{ sid: 'w1', kid: 1, n: 1, tur: 'web', url: 'https://example.org/a', baslik: 'A' }], slides: [{ id: 'k', lay: 'cover', notes: '', els: [{ id: 'kh', type: 'h', text: 'Lease' }] },
      { id: 's1', lay: 'list', notes: '', src: ['w1'], els: [{ id: 'h1', type: 'h', text: 'Buy Option' }, { id: 'u1', type: 'ul', text: 'Cash flow timeline: Initial outflow of 120,000 USD with zero subsequent operating cash flows in this simplified case.\nLease payments of 30,000 USD per year for 5 years paid at year end.\nGlobal equipment leasing volume reached 1,340 billion USD in 2023 [1].\nLease payments of 30,000 USD per year for 7 years.' }] }] };
    const kod = `var o = {}; ${YUKLE(D)} var deck = X.ic('deck'); o.v = [0, 1, 2, 3].map(function (i) { return X.ic('onAraVarsayim')({ as: 1, elId: 'u1', satir: i, kod: 'UNVERIFIED_NUMBERS' }, deck); }); o.u = [0, 1, 2].map(function (i) { return X.ic('onAraUygun')({ as: 1, elId: 'u1', satir: i, kod: 'UNVERIFIED_NUMBERS' }, deck); }); R.o = o;`;
    const o = await kosC(kod); assert.deepEqual(o.v, [true, true, false, false], 'kullanıcı satırları varsayım; kaynak sayısı ve kullanıcıda olmayan 7 yıl değil'); assert.deepEqual(o.u, [false, false, true]);
    /* ALE P0-02 (18.12.2026): aynı satırları artık İKİ bağımsız bekçi tutuyor (verilen değer eşleşmesi + sayı sahipliği kapanışı kuSatir); eski arama ancak ikisi de kalkınca geri gelir.
       Tek bekçi kalkınca öteki tutar (kullanıcının vakası web'de aranmaz). */
    const MUT1 = ["if (DV.length && AD.length && AD.some(", "if (false && DV.length && AD.length && AD.some("], MUT2 = ["if (kuV && kuSatir(kuV, sat, en, kuKomsu(kuV, kuAsetatSatir(s), en))) return true;", "if (false && kuV) return true;"];
    const m1 = await kosC(kod, degisC(ink, MUT1[0], MUT1[1])); assert.deepEqual(m1.v, [true, true, false, false], 'ilk bekçi kalkınca sayı sahipliği tutar');
    const m2 = await kosC(kod, degisC(ink, MUT2[0], MUT2[1])); assert.deepEqual(m2.v, [true, true, false, false], 'sayı sahipliği kalkınca ilk bekçi tutar');
    const m = await kosC(kod, degisC(degisC(ink, MUT1[0], MUT1[1]), MUT2[0], MUT2[1])); assert.deepEqual(m.v.slice(0, 2), [false, false], 'mutasyon: kuru koşuda görülen arama geri gelir');
  });
  test('T18 FIX-05 yön bekçisi: gerçek RAG A08 kısaltmasında izlenen nesne ("kalite düşüşleri izlenir") yön iddiası değildir → onarım reddedilmez; nesneyi düşürmek serbest; nesneyi çevirmek / gerçek yön iddiası eklemek yine "yon"; mutasyonda eski yanlış red geri gelir', async () => {
    const ESKI = 'Değerlendirme döngüsü — Getirme ve üretim çıktıları recall@k, MRR ve faithfulness gibi ölçütlerle düzenli aralıklarla ölçülür ve kalite düşüşleri izlenir.';
    const D = { id: 'dr', title: 'RAG', lang: 'tr', cur: 1, kaynaklar: [], slides: [{ id: 'k', lay: 'cover', notes: '', els: [{ id: 'kh', type: 'h', text: 'RAG' }] }, { id: 's1', lay: 'list', notes: '', els: [{ id: 'h1', type: 'h', text: 'RAG Sisteminin Beş Temel Bileşeni' }, { id: 'u1', type: 'ul', text: ESKI + '\nVeri işleme hattı belgeleri parçalara ayırır.' }] }] };
    const govde = (y) => `X.ic('onDenetle')({ tur: 'wording_only', onarim: true, hedefler: [{ element_id: 'u1', expected_text_hash: X.ic('kyHash')(deck.slides[1].els[1].text), replacement_text: ${JSON.stringify(y)} + '\\nVeri işleme hattı belgeleri parçalara ayırır.' }], kanit: [], korunan: [], eklenen: [], sinir: [] }, { as: 1, elId: 'u1', kod: 'LONG_BULLETS' }, deck)`;
    const Y = { gercek: 'Değerlendirme döngüsü — Getirme ve üretim çıktıları recall@k, MRR ve faithfulness ile ölçülür ve kalite düşüşleri izlenir.', dus: 'Değerlendirme döngüsü — Getirme ve üretim çıktıları recall@k, MRR ve faithfulness ile ölçülür ve kalite izlenir.',
      cevir: 'Değerlendirme döngüsü — Getirme ve üretim çıktıları recall@k, MRR ve faithfulness ile ölçülür ve kalite artışları izlenir.', iddia: 'Değerlendirme döngüsü — Getirme ve üretim çıktıları recall@k, MRR ve faithfulness ile ölçülür ve kalite düşer.' };
    const kod = `var o = {}; ${YUKLE(D)} var deck = X.ic('deck'); ${Object.keys(Y).map((k) => `o.${k} = ${govde(Y[k])};`).join(' ')} R.o = o;`;
    const o = await kosC(kod);
    assert.notEqual(o.gercek, 'yon', 'gerçek A08 kısaltması yön reddi almaz: ' + o.gercek); assert.notEqual(o.dus, 'yon', 'izlenen nesneyi düşürmek serbest: ' + o.dus);
    assert.equal(o.cevir, 'yon', 'izlenen nesnenin yönünü çevirmek red'); assert.equal(o.iddia, 'yon', 'gerçek yön iddiası eklemek red');
    const m = await kosC(kod, degisC(ink, 'var ynE = onYonNesne(eski), ynY = onYonNesne(y);', 'var ynE = { t: eski, A: 0, Z: 0 }, ynY = { t: y, A: 0, Z: 0 };'));
    assert.equal(m.dus, 'yon', 'mutasyon: nesne ayrımı yoksa eski yanlış red geri gelir');
  });
  test('T24 FIX-09 yerel kısaltma cümleyi yarıda "…" ile kesmez (güvenli noktalama sınırı yoksa satır aynen); öneri etiketi sağlayıcıyı uydurmaz; model çipi yalnız sunucu "kapali" dediğinde açılır (hata/503 kapalı demek değildir)', async () => {
    const uzun = 'Pumped storage hydropower facilities provide grid balancing inertia and long duration storage capabilities that batteries cannot easily match across seasons and years [2]', guvenli = 'Pumped storage plants balance the grid, provide inertia during sudden faults and store energy for many hours when demand is low [2]';
    const o = await kosC(`var o = {}; ${YUKLE(F3R.REG())} var deck = X.ic('deck'); var s = { id: 'x', lay: 'list', els: [{ id: 'xh', type: 'h', text: 'Başlık' }, { id: 'xu', type: 'ul', text: ${JSON.stringify(uzun)} + '\\n' + ${JSON.stringify(guvenli)} }] };
      X.ic('AI.short')(s); o.kisa = s.els[1].text.split('\\n');
      o.etiket = [X.ic('onMotorAd')('gemini'), X.ic('onMotorAd')('groq'), X.ic('onMotorAd')(undefined), X.ic('onMotorAd')('model')];
      var sd = X.ic('sdModel'); var r1 = await sd({}, { sigar: 1, govde: {} }, deck, function () { return Promise.resolve({ durum: 'hata' }); }); o.hata = [r1.durum, X.ic('sdKapali')];
      var r2 = await sd({}, { sigar: 1, govde: {} }, deck, function () { return Promise.reject(new Error('503')); }).catch(function () { return { durum: 'ag' }; }); o.ag = X.ic('sdKapali');
      var r3 = await sd({}, { sigar: 1, govde: {} }, deck, function () { return Promise.resolve({ durum: 'kapali' }); }); o.kapali = [r3.durum, X.ic('sdKapali')]; R.o = o;`);
    assert.ok(!/…/.test(o.kisa.join('\n')), 'yerel yedek "…" ile kesmedi: ' + o.kisa); assert.equal(o.kisa[0], uzun, 'güvenli sınır yoksa satır aynen');
    assert.equal(o.kisa[1], 'Pumped storage plants balance the grid [2]', 'karşı örnek: güvenli noktalama sınırında kısaltma sürer, atıf korunur');
    assert.deepEqual(o.etiket, ['Gemini önerisi', 'Groq önerisi', 'yerel öneri', 'yapay zekâ önerisi'], 'sağlayıcı uydurulmaz');
    assert.deepEqual(o.hata, ['hata', false], 'hata yanıtı çipi açmaz'); assert.equal(o.ag, false, 'ağ hatası çipi açmaz'); assert.deepEqual(o.kapali, ['kapali', true], 'yalnız sunucu "kapali"');
  });
}
summary();
