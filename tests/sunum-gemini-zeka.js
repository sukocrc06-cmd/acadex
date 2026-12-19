/* ==========================================================================
   ACADEX — GEMINI DESTEKLİ ZEKÂ VE BENCHMARK ONARIMI (tests/sunum-gemini-zeka.js)

   NEDEN VAR (30.11.2026, #74 Phase 18):
     - Görev tabanlı yönlendirici (AI_YON): yazım/onarım/iddia Groq'ta kalır (Gemini daha iyi diye kanıtlanmadı); son çok kipli
       QA, bölüm kapsamı ve iddia–kaynak önerisi Gemini; hesap/ayrıştırma/atıf/sayım/dönem-birim/sayfa deterministik JS.
     - Son QA ('final_qa'): bitmiş deste başına bir kez kendiliğinden; yeniden koşu yalnız 'yeniden' ile. 429'da yeniden deneme
       yok (geri çekilme), 413'te aynı yük yeniden gönderilmez, Groq metin yedeği en çok bir kez; bozuk şema yeniden gönderilmez.
     - Model bulgusu yalnız warning/info (P1/P2): "error" diyen bulgu reddedilir (p0Red); P0 yalnız deterministik denetimden.
       Uydurma asetat/kaynak kimliği atılır. Hiçbir şey desteyi değiştirmez; görünüm profili yalnız öneridir.
     - GEMINI_API_KEY yalnız sunucu ortamında okunur: yanıta/günlüğe/istemciye gitmez (yalnız configured true/false).
     - YZ görseli ('gorsel_uret') varsayılan kapalı; deste başına ≤2; yazısız istem; "Yapay zekâ ile üretildi" etiketi, sahte künye yok.
     - Şablon: her deste Pitch'le çıkıyordu; konu profili açık zeminli ayrı şablonlara eşlenir, işaret yoksa Pitch.
     - Benchmark fixture'ları (11/16/03/05/25/21) deterministik hedefleri: tests/fixtures/gemini-74-benchmark.json.
     - #74-R5 S: yeni konulu fixture'lar tests/fixtures/r5-{matris,huni,turev}.json (deterministik küme, karşı örnek, fqGirdi yapılandırılmış girdi, mutasyon).
   Bölümler: A fixture hedefleri · B mutasyonlar · C şablon profili · D yönlendirici/model · E son QA sunucu · F istemci
             son QA (gerçek sunucu kodu uçtan uca, Gemini/Groq sahte) · G YZ görseli · H gerçek Deno.serve yolu ve sızıntı.
   Canlı Gemini/Groq çağrısı yok; sahte yanıtlar model kalitesini kanıtlamaz.
   Çalıştırma:  node tests/sunum-gemini-zeka.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, sliceDeclaration, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const ink = fs.readFileSync(path.join(ROOT, 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const srv = readSource(SRV_PATH);
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const FX = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/gemini-74-benchmark.json'), 'utf8'));
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- istemci deterministik QA dilimi (tests: benchmark-onarim ile aynı kesitler) ---------- */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const chartVals = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return chartVals;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const MF = cut(ink, '  /* #74 (Phase 18)', '  /* #74 son */');
const GOVDE = ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
  cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */') + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + MF;
const FNS = ['bvBulgu', 'kbBulgu', 'vgBulgu', 'gvBulgu', 'ykAtif', 'ykOlcu', 'ykTurev', 'hsBulgu', 'hsOlcuKimlik', 'ykBelirsiz', 'ykYasak', 'ykSoz', 'hsButce', 'mfBulgu'];
let K = null;
const denetle = (d) => { const b = []; FNS.forEach((f) => K[f](d, b)); return b; };
K = new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + GOVDE + ';return {' + ['saTalep', 'bvKur'].concat(FNS).join(',') + '};')(
  arr, ICERIK, titleOf, chartVals, () => ({}), 960, 540, TEKNIK, (d) => ({ durum: 'passed', bulgu: denetle(d) }), () => null, () => 'k', {});
const deste = (k, degis) => { const X = FX[k], d = kopya(X.deste); if (degis) degis(d); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(X.not)); return d; };
const kodlar = (b, hepsi) => b.filter((z) => hepsi || z.severity !== 'info').map((z) => z.code + '@' + z.slide);

/* ========================================================================== A. fixture hedefleri */
const HEDEF = {
  '11': ['REQUIRED_DATA_MISSING@5', 'SYNTHETIC_CITED@3', 'METRIC_MISLABELED@3'],
  '16': ['SYNTHETIC_CITED@4', 'SYNTHETIC_CITED@5', 'SYNTHETIC_CITED@6', 'NOTES_UNSUPPORTED_CLAIM@4', 'NOTES_UNSUPPORTED_CLAIM@8'],
  '03': ['NOTES_UNSUPPORTED_CLAIM@7', 'SYNTHETIC_CITED@5', 'SYNTHETIC_CITED@7', 'SYNTHETIC_CITED@8', 'INPUT_VALUE_MISSING@null', 'CLAIM_SCOPE_TOO_BROAD@3', 'PROMISED_VALUE_MISSING@5'],
  '25': ['MATRIX_CELLS_EMPTY@6'],
  '21': ['USER_PROHIBITION_IGNORED@8'],
};
Object.keys(HEDEF).forEach((k) => test('A' + k + ' fixture ' + k + ': beklenen deterministik bulgular tam ve fazlası yok', () => {
  const b = kodlar(denetle(deste(k)));
  assert.deepEqual([...b].sort(), [...HEDEF[k]].sort(), k + ': ' + b.join(' '));
}));
test('A05 fixture 05 (iyi deste): uyarı/hata yok', () => assert.deepEqual(kodlar(denetle(deste('05'))), []));

/* ========================================================================== B. mutasyonlar */
test('B1 16: yanlış çarpım (35 000 × %2,8 = 1 450) CALCULATION_MISMATCH verir; doğrusu (980) vermez', () => {
  const dogru = kodlar(denetle(deste('16')), true).filter((x) => /^CALCULATION_MISMATCH/.test(x));
  assert.deepEqual(dogru, []);
  const b = denetle(deste('16', (d) => d.slides[4].els.forEach((e) => { if (e.text) e.text = e.text.replace('35 000 × %2,8 = 980', '35 000 × %2,8 = 1 450'); })));
  assert.ok(b.some((z) => z.code === 'CALCULATION_MISMATCH' && z.slide === 5), kodlar(b, true).join(' '));
});
test('B2 25: matris hücreleri doldurulunca MATRIX_CELLS_EMPTY kalkar', () => {
  const d = deste('25'), s = d.slides[5];
  const tb = s.els.find((e) => Array.isArray(e.rows) || (e.table && Array.isArray(e.table.rows)));
  assert.ok(tb, 'fixture 25 asetat 6 tablo taşımalı');
  const R = tb.rows || tb.table.rows; R.forEach((r) => r.forEach((c, j) => { if (j) r[j] = 'orta'; }));      /* fixture hücreleri '‑' (boş sayılır) */
  const b = denetle(d); assert.ok(!b.some((z) => z.code === 'MATRIX_CELLS_EMPTY'), kodlar(b, true).join(' '));
});
test('B3 21: notta yasaklanan iddia asetattan çıkınca USER_PROHIBITION_IGNORED kalkar', () => {
  const d0 = deste('21'), f = denetle(d0).find((z) => z.code === 'USER_PROHIBITION_IGNORED'); assert.ok(f);
  const d = deste('21', (x) => { x.slides[7].els.forEach((e) => { if (e.text) e.text = 'Hedef durum ve geçiş aşamaları izlenecek.'; }); x.slides[7].notes = ''; });
  assert.ok(!denetle(d).some((z) => z.code === 'USER_PROHIBITION_IGNORED'));
});

/* ========================================================================== C. şablon profili */
const TP = new Function(cut(ink, '  var VARSAYILAN_TEMA = ', '  var temaSec = function') + ';return { VARSAYILAN_TEMA, TEMA_PROFIL, temaProfil };')();
const TEMALAR = {}; cut(ink, '  var TEMALAR = [', '\n  ];').replace(/\['([a-z0-9-]+)', '[^']*', '(#[0-9A-F]{6})'/gi, (m, id, bg) => { TEMALAR[id] = bg; return m; });
const parlak = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
test('C1 profiller kayıtlı, açık zeminli ve birbirinden ayrı şablonlara eşlenir; yedek Pitch', () => {
  const ids = Object.values(TP.TEMA_PROFIL); assert.equal(new Set(ids).size, ids.length, 'her profil ayrı şablon');
  ids.forEach((id) => { assert.ok(TEMALAR[id], id + ' TEMALAR içinde'); assert.ok(parlak(TEMALAR[id]) > 0.85, id + ' açık zemin'); });
  assert.deepEqual(TP.VARSAYILAN_TEMA, ['ax-pitch']); assert.equal(TP.TEMA_PROFIL.kurumsal, 'ax-pitch');
  /* sunucu enum'u ile istemci anahtarları aynı */
  const FQ_PROFIL = JSON.parse(/const FQ_PROFIL = (\[[^\]]+\])/.exec(srv)[1]); assert.deepEqual([...FQ_PROFIL].sort(), Object.keys(TP.TEMA_PROFIL).sort());
});
test('C2 fixture konuları tek şablona yığılmaz (Pitch tekrarı onarımı)', () => {
  const p = ['11', '16', '03', '05', '25', '21'].map((k) => TP.temaProfil(FX[k].deste.slides.map(titleOf).join(' · '), FX[k].konu));
  assert.deepEqual(p, ['veri', 'kurumsal', 'veri', 'teknoloji', 'kurumsal', 'teknoloji'], 'konu belirler, asetat metni yalnız eşitliği bozar (21: kütüphane=dijital, metin teknoloji)');
  assert.ok(new Set(p.map((x) => TP.TEMA_PROFIL[x])).size >= 3, p.join(' '));
  assert.equal(TP.temaProfil('gelir gelir gelir maliyet finans kpi', 'Perakende Mağazalarında Şube Performansı'), 'kurumsal', 'asetattaki sayısal sözcükler konuyu ezmez');
  assert.equal(TP.temaProfil('', 'Genel bir konu'), 'kurumsal', 'işaret yoksa Pitch');
  assert.match(ink, /TEMA_PROFIL\[plotMeta\.temaProfil\] \? plotMeta\.temaProfil : temaProfil\(/, 'sunucu enum önceliği');
});

/* ========================================================================== D–E. sunucu (her test kendi örneği) */
const SRV_JS = ts.transpileModule(srv, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const DILIM = ['PLAN_MODEL', 'PLAN_UC', 'PLAN_GERI_MS', 'planDurum', 'GQ_TUR', 'GQ_MAX_IMG', 'gqJpegBoyut', 'gqDurum', 'ID_MODEL', 'AI_MODEL', 'AI_KILIT', 'aiModel', 'AI_YON', 'aiYonlendir', 'aiDurum',
  'aiGeride', 'aiTemiz', 'aiJson', 'aiTamam', 'aiLog', 'gmMetinSec', 'gmCagir', 'aiGroq', 'FQ_KODLAR', 'FQ_METIN', 'FQ_GORUNTU', 'FQ_PROFIL', 'FQ_ONEM', 'FQ_MAX_ASETAT', 'FQ_MAX_TOK', 'FQ_MAX_BULGU', 'FQ_AILE', 'FQ_KOKEN', 'FQ_NIYET', 'FQ_OLCULUR', 'FQ_GUVEN_ESIK', 'FQ_YONERGE2', 'FQ_SISTEM', 'FQ_YEDEK', 'FQ_ALAN', 'FQ_ALAN2', 'fqSayiDizi', 'fqDizgi', 'fqDizgiDizi', 'fqKokenGecerli', 'fqVeriTemizle', 'fqNiyetTemizle', 'FQ_ETIKET_YOK', 'FQ_ETIKET_BASKA', 'fqEtiketYok', 'UY_MUTLAK', 'UY_IDDIA', 'UY_CELISKI', 'UY_OZEL', 'UY_OZEL_G', 'UY_SIKI', 'UY_SIRA', 'UY_TANIMSIZ', 'UY_NICEL', 'UY_BETIM', 'UY_HUKUM_TR', 'UY_HUKUM_EN', 'uyTemiz', 'uyAcik', 'uyOzelKok', 'uyTur', 'fqIstekTemizle',
  'fqManifest', 'fqDogrula', 'fqGozlem', 'sonQaIsle', 'AR_MAX_GORSEL', 'AR_KILIT', 'AR_ISTEM', 'gorselUretIsle'];
const DONUS = DILIM.concat(['ID_UC', 'ID_ZAMAN_MS', 'FQ_MAX_TOPLAM', 'FQ_DESTE_N', 'FQ_KULLANICI_N', 'FQ_GROQ_BAYT', 'AR_MAX_B64']);
const sunucu = (kilitAcik) => new Function(DILIM.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n').replace(/const AR_KILIT = true;/, kilitAcik ? 'const AR_KILIT = false;' : 'const AR_KILIT = true;') +'\nreturn { ' + DONUS.join(', ') + ' };')();
const ANAHTAR = 'GIZLI-gemini-anahtar-74', GROQ = 'GIZLI-groq-anahtar-74';
/* sahte sağlayıcı: url'e göre Gemini/Groq; yanit(tur, gövde) → { status } | nesne (Gemini gövdesi) | dizge (model metni) */
const SURUM = 'gemini-3.5-flash-lite-preview-11-2026';      /* #74-R1: dönen modelVersion seçilen adla aynı olmak zorunda değil */
const sahte = (yanit) => { const f = async (url, init) => { const tur = /generativelanguage/.test(url) ? 'gemini' : /groq/.test(url) ? 'groq' : 'baska'; f.n[tur] = (f.n[tur] || 0) + 1;
  const g = JSON.parse(init.body); f.govde.push({ tur, url, g, h: init.headers }); const y = yanit(tur, g);
  if (y && y.status) return { ok: false, status: y.status, text: async () => 'hata govdesi ' + ANAHTAR };
  const metin = typeof y === 'string' ? y : JSON.stringify(y);
  const body = tur === 'gemini' ? (y && y.candidates ? y : { candidates: [{ content: { parts: [{ text: 'düşünce', thought: true }, { text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 300, thoughtsTokenCount: 120, totalTokenCount: 1920 }, modelVersion: SURUM })
    : { choices: [{ message: { content: metin }, finish_reason: 'stop' }], usage: { prompt_tokens: 900, completion_tokens: 200, completion_tokens_details: { reasoning_tokens: 50 } }, model: 'openai/gpt-oss-120b' };
  return { ok: true, status: 200, text: async () => JSON.stringify(body) }; }; f.n = {}; f.govde = []; return f; };
const ortam = (fetch, env, ek) => Object.assign({ env: (k) => Object.assign({ GEMINI_API_KEY: ANAHTAR, GROQ_API_KEY: GROQ }, env || {})[k], fetch, devreAcik: async () => false, simdi: Date.now, rid: () => 'rid74' }, ek || {});
const jpeg = (w, h, dolgu) => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  0xFF, 0xC0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xFF, 0xDA, 0x00, 0x0C]), Buffer.alloc((dolgu || 0) + 24)]).toString('base64');
const IMG = jpeg(768, 432, 2000);
const istekGovde = (ek) => Object.assign({ action: 'final_qa', v: 1, did: 'deste1', h: 'abc123:900', dil: 'tr',
  asetatlar: [{ i: 1, tur: 'cover', baslik: 'Kapak', metin: 'Konu', img: IMG }, { i: 2, tur: 'data', baslik: 'Satış 2024', metin: 'Gelir 1.200 TL [1]', img: IMG }, { i: 3, tur: 'content', baslik: 'Sonuç', metin: 'Özet' }],
  kaynaklar: [{ sid: 's1', parca: ['2024 gelir 1.200 TL'] }], istenen: ['sınırlılıklar'] }, ek || {});
const iyi = (ek) => Object.assign({ v: 1, bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'Başlık 2024', confidence: 0.8, explanation: 'Başlık dönemi metinle uyuşmuyor.', action: 'Başlığı gözden geçir.' }],
  kapsam: [{ bolum: 'sınırlılıklar', durum: 'missing', slide: null, confidence: 0.7 }], profil: 'veri' }, ek || {});

test('D1 yönlendirici: yazım Gemini\'de (#84, Groq yedek), tek onarım Groq\'ta, toplu onarım ve son QA Gemini\'de, hesap/atıf/sayım JS\'te; bilinmeyen görev null', () => {
  const S = sunucu();
  assert.equal(S.aiYonlendir('yazim').saglayici, 'gemini'); assert.equal(S.aiYonlendir('toplu_onarim').saglayici, 'gemini');      /* #84 kullanıcı kararı: yazım Gemini birincil */ assert.equal(S.aiYonlendir('onarim').saglayici, 'gemini');      /* #86: Gemini ana motor, Groq yedek (motorFetch) */ assert.equal(S.aiYonlendir('iddia_dogrula').saglayici, 'gemini');
  ['son_qa', 'bolum_kapsam', 'resim', 'plan', 'gorsel_qa'].forEach((g) => assert.equal(S.aiYonlendir(g).saglayici, 'gemini', g));
  assert.equal(S.aiYonlendir('iddia_kaynak'), null, 'R5-08: uygulanmamış iddia_kaynak rotası yönlendiricide kalmamalı (iddia yolu #50 iddia_dogrula)');
  ['karar_matrisi', 'hesap', 'ayristirma', 'atif', 'sayim', 'donem_birim', 'sayfa'].forEach((g) => assert.equal(S.aiYonlendir(g).saglayici, 'js', g));
  assert.equal(S.aiYonlendir('toString'), null); assert.equal(S.aiYonlendir('yeni_gorev'), null);
  Object.values(S.AI_YON).forEach((y) => { if (y.rol) assert.ok(S.AI_MODEL[y.rol], y.rol); });
});
test('D2 model yapılandırması tek yerde; ortam değişkeniyle yalnız gemini-* adı geçer; düşünme düzeyi göreve göre', () => {
  const S = sunucu();
  assert.equal(S.aiModel('son_qa', () => undefined).model, S.AI_MODEL.son_qa.model); assert.equal(S.aiModel('son_qa', () => undefined).dusun, 'medium', '#75: low canlıda hiç düşünmedi (thoughtsTokenCount yok), #11 0/4');
  assert.equal(S.AI_MODEL.son_qa.model, S.PLAN_MODEL, 'son QA bu yüzeyde ölçülmüş modelde (Phase 5, RPD 500); tam Flash RPD 20 özetle ortak');
  /* #74-R1: son_qa/plan/gorsel_qa tek modele kilitli; çelişen ortam değişkeni kullanılmaz, uyuşmazlık bildirilir */
  for (const rol of ['son_qa', 'plan', 'gorsel_qa']) {
    const m = S.aiModel(rol, (k) => (k === 'SUNUM_AI_' + rol.toUpperCase() + '_MODEL' ? 'gemini-9-pro' : undefined));
    assert.equal(m.model, 'gemini-3.5-flash-lite', rol); assert.equal(m.dusun, rol === 'son_qa' ? 'medium' : 'low', rol); assert.equal(m.uyusmaz, true, rol);
    assert.equal(S.aiModel(rol, () => 'gemini-3.5-flash-lite').uyusmaz, false, rol); assert.equal(S.aiModel(rol, () => undefined).uyusmaz, false, rol);
  }
  assert.equal(S.PLAN_MODEL, 'gemini-3.5-flash-lite'); assert.deepEqual(S.AI_KILIT.slice().sort(), ['gorsel_qa', 'plan', 'son_qa']);
  assert.equal(S.aiModel('son_qa', () => 'https://kotu.example/x').model, S.AI_MODEL.son_qa.model);
  assert.equal(S.AI_MODEL.resim.dusun, null); assert.equal(S.AI_MODEL.plan.model, S.PLAN_MODEL);
  assert.ok(!/gemini-3\.8-flash/.test(srv), 'ölçülmemiş/özetle ortak kota modeli varsayılan değil');
});
test('E1 Gemini tamam: tek çağrı, x-goog-api-key başlığında; yanıtta yalnız configured; usageMetadata tokenları; düşünce parçası metne girmez', async () => {
  const S = sunucu(), f = sahte(() => iyi()), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f));
  assert.equal(r.yanit.durum, 'tamam'); assert.deepEqual(f.n, { gemini: 1 }); assert.deepEqual(r.yanit.cagri, { gemini: 1, groq: 0 });
  assert.equal(f.govde[0].h['x-goog-api-key'], ANAHTAR); assert.ok(!/key=/.test(f.govde[0].url), 'anahtar adreste değil');
  assert.deepEqual(r.yanit.gemini, { configured: true }); assert.deepEqual(r.yanit.tok, { gir: 1500, cik: 300, dusun: 120, top: 1920 });
  assert.equal(r.yanit.model, 'gemini-3.5-flash-lite', 'seçilen model'); assert.equal(r.yanit.surum, SURUM, 'dönen modelVersion ayrı'); assert.deepEqual(r.yanit.secim, { model: 'gemini-3.5-flash-lite', uyusmaz: false });
  assert.match(f.govde[0].url, /\/models\/gemini-3\.5-flash-lite:generateContent/, 'istek adresindeki model');
  assert.equal(r.yanit.son_qa.bulgular.length, 1); assert.equal(r.yanit.son_qa.profil, 'veri'); assert.equal(r.yanit.son_qa.kapsam[0].durum, 'missing');
  assert.equal(f.govde[0].g.generationConfig.thinkingConfig.thinkingLevel, 'medium');
  assert.equal(f.govde[0].g.generationConfig.maxOutputTokens, 6000, '#75: çıkış sınırı düşünme tokenlarını da kapsar; 3000 medium için dar'); assert.equal(f.govde[0].g.contents[0].parts.filter((p) => p.inlineData).length, 2, 'yalnız görüntülü asetatlar');
  assert.equal(r.log.length, 2, 'sağlayıcı satırı + #74-R5 gözlem satırı'); const l = r.log[0];
  { const g = r.log[1]; assert.equal(g.ev, 'son_qa'); assert.match(g.ham_h, /^[0-9a-f]{16}$/); assert.equal(g.yeniden_deneme, 0); assert.equal(g.yedek, 0); assert.equal(g.bulgu, 1);
    assert.ok(Array.isArray(g.ham_kod) && g.ham_kod.every((k) => /^[A-Z_]{1,40}@\d+$/.test(k)), 'ham kod yalnız KOD@asetat'); assert.ok(!/Satış|Gelir|sınırlılık|data:image|base64/.test(JSON.stringify(g)), 'gözlemde içerik/görüntü yok'); }
  assert.deepEqual(Object.keys(l).sort(), ['cik', 'durum', 'dusun', 'ev', 'finish', 'gir', 'gorev', 'hata', 'json', 'kesik', 'model', 'ms', 'n', 'saglayici', 'surum', 'top'].sort());
  assert.equal(l.model, 'gemini-3.5-flash-lite'); assert.equal(l.surum, SURUM); assert.equal(l.top, 1920);
  assert.equal(l.saglayici, 'gemini'); assert.equal(l.gorev, 'son_qa'); assert.equal(l.finish, 'STOP');
  const tum = JSON.stringify(r); assert.ok(!tum.includes(ANAHTAR) && !tum.includes(GROQ), 'anahtar yanıtta/günlükte yok'); assert.ok(!/Satış 2024|Gelir 1\.200|sınırlılıklar"\s*,\s*"durum/.test(JSON.stringify(r.log)), 'günlükte içerik yok');
});
test('E2 anahtar yok: varsayılan yolda Groq YOK (yapilandirilmadi, sıfır çağrı); Groq metin yedeği yalnız SUNUM_SON_QA_YEDEK=groq ile (görüntü gitmez)', async () => {
  /* #74-R1 varsayılan: GROQ_API_KEY olsa bile Gemini anahtarı yoksa hiçbir sağlayıcı çağrılmaz */
  let S = sunucu(), f = sahte(() => { throw new Error('çağrılmamalı'); }), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { GEMINI_API_KEY: undefined }));
  assert.equal(r.yanit.durum, 'yapilandirilmadi'); assert.deepEqual(f.n, {}, 'sıfır çağrı'); assert.deepEqual(r.yanit.gemini, { configured: false });
  S = sunucu(); f = sahte(() => iyi()); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { SUNUM_AI_GEMINI: 'kapali' })); assert.deepEqual(f.n, {}, 'Gemini kapalı → Groq yok');
  S = sunucu(); f = sahte(() => iyi()); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, {}, { devreAcik: async () => true })); assert.deepEqual(f.n, {}, 'devre kesici → Groq yok');
  /* elle açılan yedek (varsayılan kapalı) */
  const Y = { SUNUM_SON_QA_YEDEK: 'groq' };
  S = sunucu(); f = sahte(() => iyi({ bulgular: [{ code: 'AI_FOREIGN_DATA', severity: 'warning', slide: 2, evidence: 'x', confidence: 0.6, explanation: 'Başka dönem.', action: '' }, { code: 'AI_OVERLAP', severity: 'warning', slide: 2, evidence: 'x', confidence: 0.6, explanation: 'Görüntü kodu.', action: '' }] }));
  r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, Object.assign({ GEMINI_API_KEY: undefined }, Y)));
  assert.equal(r.yanit.durum, 'tamam'); assert.deepEqual(r.yanit.gemini, { configured: false }); assert.deepEqual(f.n, { groq: 1 }); assert.equal(r.yanit.saglayici, 'groq');
  assert.equal(r.yanit.son_qa.metinYalniz, true); assert.ok(!/base64|\/9j/.test(JSON.stringify(f.govde[0].g)), 'Groq\'a görüntü gitmez');
  assert.deepEqual(r.yanit.son_qa.bulgular.map((z) => z.code), ['AI_FOREIGN_DATA'], 'metin yedeğinde görüntü kodu reddedilir');
  S = sunucu(); f = sahte(() => { throw new Error('çağrılmamalı'); });
  r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, Object.assign({ GEMINI_API_KEY: undefined, GROQ_API_KEY: undefined }, Y))); assert.equal(r.yanit.durum, 'yapilandirilmadi'); assert.deepEqual(f.n, {});
  S = sunucu(); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { SUNUM_SON_QA: 'kapali' })); assert.equal(r.yanit.durum, 'kapali'); assert.deepEqual(f.n, {});
  S = sunucu(); f = sahte(() => iyi()); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, Object.assign({ SUNUM_AI_GEMINI: 'kapali' }, Y))); assert.deepEqual(f.n, { groq: 1 }, 'elle açık: Gemini kapalı → Groq');
  S = sunucu(); f = sahte(() => iyi()); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, Y, { devreAcik: async () => true })); assert.deepEqual(f.n, { groq: 1 }, 'elle açık: devre kesici → Groq');
  S = sunucu(); f = sahte(() => iyi()); r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { GEMINI_API_KEY: undefined, SUNUM_SON_QA_YEDEK: 'evet' })); assert.deepEqual(f.n, {}, 'yalnız tam "groq" değeri açar');
});
test('E3 429: yeniden deneme ve yedek yok; geri çekilme sonraki isteği çağrısız durdurur', async () => {
  const S = sunucu(), f = sahte(() => ({ status: 429 })); let r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f));
  assert.equal(r.yanit.durum, 'kota'); assert.deepEqual(f.n, { gemini: 1 });
  r = await S.sonQaIsle(istekGovde({ did: 'deste2' }), 'u2', ortam(f)); assert.equal(r.yanit.durum, 'kota'); assert.deepEqual(f.n, { gemini: 1 }, 'geri çekilmede hiçbir sağlayıcıya istek yok');
  assert.ok(!JSON.stringify(r).includes(ANAHTAR));
});
test('E4 hata yolu: varsayılan tek Gemini çağrısı, yeniden deneme/yedek yok (401/403 yetki, 5xx/413/404/zaman); elle açılmış Groq yedeği küçültülmüş manifestle tek', async () => {
  for (const [st, du] of [[401, 'yetki'], [403, 'yetki'], [404, 'model'], [500, 'sunucu'], [503, 'sunucu'], [413, 'buyuk']]) {
    const S = sunucu(), f = sahte((t) => (t === 'gemini' ? { status: st } : iyi())), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f));
    assert.deepEqual(f.n, { gemini: 1 }, String(st)); assert.equal(r.yanit.model, 'gemini-3.5-flash-lite', String(st)); assert.ok(!JSON.stringify(r).includes(ANAHTAR), String(st));
    if (du !== 'buyuk') assert.equal(r.yanit.durum, du, String(st)); else assert.notEqual(r.yanit.durum, 'tamam');
  }
  { const S = sunucu(), f = sahte(() => { throw new Error('ECONNRESET'); }), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f)); assert.deepEqual(f.n, { gemini: 1 }); assert.notEqual(r.yanit.durum, 'tamam'); }
  for (const st of [500, 503, 413, 404]) {
    const S = sunucu(), f = sahte((t) => (t === 'gemini' ? { status: st } : iyi())), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { SUNUM_SON_QA_YEDEK: 'groq' }));
    assert.equal(r.yanit.durum, 'tamam', String(st)); assert.deepEqual(f.n, { gemini: 1, groq: 1 }, String(st)); assert.equal(r.log.length, 3); assert.equal(r.log[1].gorev, 'son_qa_yedek'); assert.equal(r.log[2].yedek, 1, 'gözlem yedek sayısını taşır');
    assert.ok(Buffer.byteLength(f.govde[1].g.messages[1].content) <= S.FQ_GROQ_BAYT + 40);
  }
  const S = sunucu(), f = sahte(() => ({ status: 502 })), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f, { SUNUM_SON_QA_YEDEK: 'groq' })); assert.equal(r.yanit.durum, 'sunucu'); assert.deepEqual(f.n, { gemini: 1, groq: 1 });
  { const S3 = sunucu(), f3 = sahte((t) => (t === 'gemini' ? { status: 401 } : iyi())), r3 = await S3.sonQaIsle(istekGovde(), 'u1', ortam(f3, { SUNUM_SON_QA_YEDEK: 'groq' })); assert.equal(r3.yanit.durum, 'yetki'); assert.deepEqual(f3.n, { gemini: 1 }, 'yetki hatası elle açık yedekte de durur'); }
  const S2 = sunucu(), f2 = sahte((t) => (t === 'gemini' ? { status: 400 } : iyi())), r2 = await S2.sonQaIsle(istekGovde(), 'u1', ortam(f2)); assert.equal(r2.yanit.durum, 'istek'); assert.deepEqual(f2.n, { gemini: 1 }, '4xx (istek) yedeksiz');
});
test('E5 bozuk şema: reddedilir, yeniden gönderilmez, yedek yok; güvenlik engeli de yedeksiz', async () => {
  for (const y of ['bu json değil', JSON.stringify({ v: 2, bulgular: [] }), JSON.stringify({ v: 1, bulgular: [], fazla: 1 }), JSON.stringify({ v: 1, bulgular: 'x' })]) {
    const S = sunucu(), f = sahte(() => y), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f)); assert.equal(r.yanit.durum, 'yanit', y); assert.deepEqual(f.n, { gemini: 1 });
  }
  const S = sunucu(), f = sahte(() => ({ candidates: [{ finishReason: 'SAFETY', content: { parts: [] } }], usageMetadata: {} })), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f));
  assert.equal(r.yanit.durum, 'engel'); assert.deepEqual(f.n, { gemini: 1 });
});
/* #96-K (gerçek makale kabulü 12.12.2026): kayıtlı GERÇEK son QA yanıtı iki AI_TEXT_OVERFLOW bulgusunu "confidence" alanı OLMADAN verdi; sunucu ikisini
   de "guven" diye reddetti (red:2). PDF asetat 8'deki taşmayı doğruluyordu. */
test('E6b güven alanı HİÇ yazılmamış bulgu reddedilmez: ölçülebilir kod (AI_TEXT_OVERFLOW) uyarı kalır (istemci gerçek ölçümle sınar), öteki kod bilgi önerisine iner; sayı olmayan ya da aralık dışı güven yine reddedilir', async () => {
  const B = [
    { code: 'AI_TEXT_OVERFLOW', severity: 'warning', slide: 2, evidence: 'Table text extends beyond the bottom boundary of the slide.', explanation: 'The table content is cut off at the bottom of the slide.', action: 'Reduce the number of rows.' },
    { code: 'AI_TEXT_OVERFLOW', severity: 'warning', slide: 1, evidence: 'Table rows are cut off.', explanation: 'The table does not fit the slide.', action: '' },
    { code: 'AI_IMAGE_IRRELEVANT', severity: 'warning', slide: 2, evidence: 'Kapak fotoğrafı', explanation: 'Görsel konuyla ilgisiz görünüyor.' },
    { code: 'AI_OVERLAP', severity: 'warning', slide: 1, evidence: '', confidence: 'yüksek', explanation: 'Sayı olmayan güven.' },
    { code: 'AI_LOW_CONTRAST', severity: 'warning', slide: 2, evidence: '', confidence: 1.4, explanation: 'Aralık dışı güven.' },
  ];
  const S = sunucu(), f = sahte(() => iyi({ bulgular: B })), r = await S.sonQaIsle(istekGovde({ v: 2 }), 'u1', ortam(f)), b = r.yanit.son_qa.bulgular;
  assert.deepEqual(b.map((z) => z.code + '@' + z.slide + ':' + z.severity).sort(), ['AI_IMAGE_IRRELEVANT@2:info', 'AI_TEXT_OVERFLOW@1:warning', 'AI_TEXT_OVERFLOW@2:warning'], JSON.stringify(r.yanit.son_qa));
  assert.ok(b.every((z) => z.confidence === null), 'güven uydurulmaz: bildirilmedi = null');
  assert.equal(r.yanit.redNeden.guven, 2, 'geçersiz güven değeri eskisi gibi reddedilir');
  /* eski davranış: alan yokken iki doğru bulgu da reddediliyordu */
  const ESKI_JS = SRV_JS.replace('const gvYok = f.confidence == null;', 'const gvYok = false;'); assert.notEqual(ESKI_JS, SRV_JS, 'mutasyon noktası');
  const ESKI = new Function(DILIM.map((n) => sliceDeclaration(ESKI_JS, n)).join('\n\n') + '\nreturn { sonQaIsle };')();
  const e = await ESKI.sonQaIsle(istekGovde({ v: 2 }), 'u1', ortam(sahte(() => iyi({ bulgular: B.slice(0, 2) })))); assert.deepEqual(e.yanit.son_qa.bulgular, []); assert.equal(e.yanit.redNeden.guven, 2);
});
test('E6 model P0 üretemez: error/critical reddedilir (p0Red); uncertain → info; uydurma asetat/sid, bilinmeyen kod ve alan, asetat başına >3 atılır', async () => {
  const B = [
    { code: 'AI_TITLE_MISMATCH', severity: 'error', slide: 2, evidence: '', confidence: 0.9, explanation: 'x' },
    { code: 'AI_OVERLAP', severity: 'critical', slide: 1, evidence: '', confidence: 0.9, explanation: 'x' },
    { code: 'AI_LOW_CONTRAST', severity: 'uncertain', slide: 1, evidence: '', confidence: 0.4, explanation: 'Belki zor okunuyor.' },
    { code: 'AI_CLAIM_UNSUPPORTED', severity: 'warning', slide: 2, sid: 's99', evidence: '', confidence: 0.7, explanation: 'Uydurma kaynak.' },
    { code: 'AI_CLAIM_UNSUPPORTED', severity: 'warning', slide: 2, sid: 's1', evidence: '1.200', confidence: 0.7, explanation: 'Parça desteklemiyor.' },
    { code: 'AI_FLOW_BREAK', severity: 'info', slide: 9, evidence: '', confidence: 0.5, explanation: 'Olmayan asetat.' },
    { code: 'SECTION_DROPPED', severity: 'warning', slide: 2, evidence: '', confidence: 0.9, explanation: 'Deterministik kod taklidi.' },
    { code: 'AI_REPETITION', severity: 'info', slide: 3, evidence: '', confidence: 0.5, explanation: 'Tekrar.', kod: 'fazla alan' },
    { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 3, evidence: '', confidence: 2, explanation: 'Güven aralık dışı.' },
    { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 1, evidence: '', confidence: 0.6, explanation: 'a' },
    { code: 'AI_IMAGE_IRRELEVANT', severity: 'warning', slide: 1, evidence: '', confidence: 0.6, explanation: 'b' },
    { code: 'AI_WEAK_HIERARCHY', severity: 'info', slide: 1, evidence: '', confidence: 0.6, explanation: 'c (dördüncü)' },
  ];
  const S = sunucu(), f = sahte(() => iyi({ bulgular: B, kapsam: [{ bolum: 'uydurma bölüm', durum: 'missing', slide: null, confidence: 0.5 }], profil: 'parlak' })), r = await S.sonQaIsle(istekGovde(), 'u1', ortam(f));
  const b = r.yanit.son_qa.bulgular; assert.equal(r.yanit.p0Red, 2);
  assert.ok(b.every((z) => z.severity === 'warning' || z.severity === 'info'));
  assert.deepEqual(b.map((z) => z.code + '@' + z.slide).sort(), ['AI_CLAIM_UNSUPPORTED@2', 'AI_IMAGE_IRRELEVANT@1', 'AI_LOW_CONTRAST@1', 'AI_TITLE_MISMATCH@1'].sort());
  const u = b.find((z) => z.code === 'AI_LOW_CONTRAST'); assert.equal(u.severity, 'info'); assert.equal(u.belirsiz, true);
  assert.deepEqual(r.yanit.son_qa.kapsam, []); assert.equal(r.yanit.son_qa.profil, null); assert.ok(r.yanit.red >= 8);
});
/* #78: deste üst sınırı tek: arayüz kaydırıcısı = sunucu n kıskacı = son QA tavanı (istemci FQ_TAVAN, sunucu FQ_MAX_ASETAT). Biri 12'de kalırsa
   15 asetatlık deste (S10) ya istenemez ya da son QA'da 3 asetatı "tavan" diye görmez. */
test('C78 deste üst sınırı tutarlı: arayüz 15 = sunucu 15 = FQ_TAVAN = FQ_MAX_ASETAT', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dashboard.html'), 'utf8'), ui = html.match(/<input type="range" min="(\d+)" max="(\d+)"[^>]*data-pl-n/);
  const sn = srv.match(/const n = Math\.max\((\d+), Math\.min\((\d+), Number\(body\?\.slideCount\)/), ft = ink.match(/var FQ_TAVAN = (\d+)/), fs2 = srv.match(/const FQ_MAX_ASETAT = (\d+)/);
  assert.ok(ui && sn && ft && fs2, 'dört sabit de bulunur');
  assert.equal(+ui[2], 15); assert.equal(+sn[2], +ui[2]); assert.equal(+ft[1], +ui[2]); assert.equal(+fs2[1], +ui[2]);
  assert.ok(+sn[1] <= +ui[1], 'sunucu alt sınırı arayüzünkünden büyük değil');
});

test('E7 istek doğrulama: fazla alan, not/kimlik alanı, bozuk JPEG, oran dışı görüntü, >15 asetat (#78), uzun metin → çağrısız gecersiz', async () => {
  const durum = async (g) => { const S = sunucu(), f = sahte(() => iyi()), r = await S.sonQaIsle(g, 'u1', ortam(f)); assert.deepEqual(f.n, {}, JSON.stringify(g).slice(0, 80)); return r.yanit.durum; };
  const g = istekGovde();
  assert.equal(await durum(Object.assign({}, g, { notlar: 'konuşmacı notu' })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { notes: 'x' })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { img: 'data:image/png;base64,AAAA' })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { img: jpeg(800, 800, 10) })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: Array.from({ length: 16 }, (_, i) => ({ i: i + 1, tur: 'content', baslik: 'a', metin: 'b' })) })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[2], { metin: 'x'.repeat(701) })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { kaynaklar: [{ sid: 's1', parca: ['a', 'b', 'c', 'd'] }] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { h: 'yok' })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { v: 3 })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { niyet: { amac: 'ikna' } })), 'gecersiz', 'v:1 gövdesi sözleşme 2 alanı taşıyamaz');
  assert.equal(await durum(Object.assign({}, g, { v: 2, notlar: 'konuşmacı notu' })), 'gecersiz', 'v:2 de bilinmeyen alanı reddeder');
});
test('E8 deste başına bir otomatik koşu (yapildi); yeniden en çok 3; kullanıcı başına 6 / 10 dk', async () => {
  const S = sunucu(), f = sahte(() => iyi()), o = ortam(f);
  assert.equal((await S.sonQaIsle(istekGovde(), 'u1', o)).yanit.durum, 'tamam');
  assert.equal((await S.sonQaIsle(istekGovde(), 'u1', o)).yanit.durum, 'yapildi'); assert.equal(f.n.gemini, 1, 'aynı görünüm ikinci kez otomatik gitmez');
  assert.equal((await S.sonQaIsle(istekGovde({ yeniden: true }), 'u1', o)).yanit.durum, 'tamam');
  assert.equal((await S.sonQaIsle(istekGovde({ yeniden: true }), 'u1', o)).yanit.durum, 'tamam');
  assert.equal((await S.sonQaIsle(istekGovde({ yeniden: true }), 'u1', o)).yanit.durum, 'sinir'); assert.equal(f.n.gemini, 3);
  assert.equal((await S.sonQaIsle(istekGovde({ h: 'abc124:900' }), 'u1', o)).yanit.durum, 'tamam', 'değişen deste yeni görünüm');
  for (let i = 0; i < 2; i++) await S.sonQaIsle(istekGovde({ did: 'd' + i }), 'u1', o);
  assert.equal(f.n.gemini, 6); assert.equal((await S.sonQaIsle(istekGovde({ did: 'd9' }), 'u1', o)).yanit.durum, 'sinir'); assert.equal(f.n.gemini, 6);
  assert.equal((await S.sonQaIsle(istekGovde({ did: 'd9' }), 'u2', o)).yanit.durum, 'tamam', 'başka kullanıcı etkilenmez');
});
test('E9 günlük ve sistem istemi: istem görevi raporla sınırlar; kaynak kodu console.log ile içerik/anahtar basmaz', () => {
  const blok = cut(srv, 'const AI_MODEL:', '/* #74 son */');
  assert.ok(!/console\.(log|warn|error)/.test(blok.replace(/console\.log\(JSON\.stringify\(aiLog\("gemini", gorev, r\)\)\);/g, '')), 'blok kendi başına günlük basmaz; yalnız aiLog satırı (#86 motorFetch/yzMetin: sayı/kod, içerik yok)');
  assert.match(srv, /r\.log\.forEach\(\(l\) => console\.log\(JSON\.stringify\(Object\.assign\(\{ rid: r\.yanit\.rid \}, l\)\)\)\)/);
  const S = sunucu(), si = S.FQ_SISTEM('tr', false);
  assert.match(si, /error/i); assert.ok(S.FQ_KODLAR.every((k) => /^AI_/.test(k)), 'teknik önekli kod yok (T2)');
  assert.ok(S.FQ_METIN.every((k) => S.FQ_KODLAR.includes(k)));
});

/* ========================================================================== F. istemci son QA (gerçek sunucu kodu uçtan uca) */
const IST = cut(ink, '  /* ---------- #74 (Phase 18) SON ÇOK KİPLİ QA', '  /* #74 son */');
const YKS = cut(ink, '  var ykSinif = function (src, kod, onem) {', '  var ykIz = ');
/* #74-R2 (R2-01): istenen bölüm gerçek saTalep → butunluk.talep → fqIstenen zincirinden (SA_BOLUM/SA_YASAK/saTalep kaynaktan) */
const SAT = cut(ink, '  var SA_BOLUM = [', '  var sayiAyarla = function');
const saTalep = new Function(SAT + ';return saTalep;')();
const kurIstemci = (o) => {
  const W = o.window || { AX_EN: { t: {} } }, d = o.deck, LY = { appendChild: () => {} };
  const doc = { createElement: () => ({ setAttribute() {}, style: {}, parentNode: null }) };
  const anahtar = o.anahtar || (() => 'abc123:' + JSON.stringify(d.slides).length);
  return new Function('deck', 'window', 'document', 'arr', 'X', 'titleOf', 'gvYazi', 'gorselAnahtar', 'gorselTur', 'gqDil', 'yaziHazirSoz', 'h2cLib', 'gorselCek', 'fn', 'W', 'H', 'LY', 'gorselKos', 'console', 'OLC',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};var QA_KRITIK={SECTION_DROPPED:1};var YK_P1={};var overflows=OLC.overflows, snapHazir=OLC.snapHazir;' + SAT + YKS + (o.ist || IST) +
    ';return { SON_QA, fqDogrula, sonQa, sonQaBulgu, sonQaBolum, sonQaSozluk, fqImza, fqTaze, fqAnahtar, fqKayitli, fqOzet, fqOtomatik, ykSinif, FQ_BILGI, FQ_DURUM_TR, FQ_AILE, FQ_SOZ, fqGirdi, fqVeri, fqAtif, fqNiyet, fqBilinen, fqKokenler, set fqPaint(v) { fqPaint = v; } };')(
    d, W, doc, arr, (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), titleOf,
    o.gvYazi || ((s) => (s.els || []).map((e) => e.text || '').join(' ').replace(/\s+/g, ' ').trim()), anahtar, (s) => (s.lay === 'cover' ? 'cover' : 'content'), () => o.dil || 'tr', async () => {},
    o.h2c ? async () => ({}) : async () => { throw new Error('yok'); }, o.cek || (async () => ({ img: o.img || IMG })), o.fn, 960, 540, LY, null, { warn() {} }, o.olcu || {});
};
const ornekDeste = () => ({ id: 'deste-74', slides: [{ lay: 'cover', els: [{ text: 'Satış raporu' }] }, { lay: 'content', els: [{ text: 'Satış 2024' }, { text: 'Gelir 1.200 TL [1]' }], notes: 'GİZLİ KONUŞMACI NOTU' }, { lay: 'content', els: [{ text: 'Sonuç' }] }],
  kaynaklar: [{ sid: 'w1', n: 1, parca: [{ pid: 'p1', metin: '2024 gelir 1.200 TL' }, { pid: 'p2', metin: 'ikinci' }, { pid: 'p3', metin: 'üç' }, { pid: 'p4', metin: 'dört' }] }],
  butunluk: { talep: saTalep('Maliyetleri karşılaştır ve sınırlılıkları yaz. Tedavi önerisi verme.') } });      /* → sınırlılıklar, karşılaştırma (öneri yasak yan cümlesinde: istek değil) */
/* istemci fn → gerçek sunucu sonQaIsle (sahte Gemini) */
const kopru = (S, f, env) => { const fnx = async (ad, body) => { fnx.n++; fnx.son = body; assert.equal(ad, 'sunum-research'); return (await S.sonQaIsle(JSON.parse(JSON.stringify(body)), 'u1', ortam(f, env))).yanit; }; fnx.n = 0; return fnx; };

test('F1 uçtan uca: istemci isteği sunucu doğrulamasından geçer; not/kimlik gitmez; ≤3×300 parça; bulgular birleşik listeye "visual" olarak, P1/P2', async () => {
  const S = sunucu(), f = sahte(() => iyi({ bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'Satış 2024', confidence: 0.8, explanation: 'Başlık metinle uyuşmuyor.', action: 'Başlığı düzelt.' },
    { code: 'AI_WEAK_HIERARCHY', severity: 'info', slide: 3, evidence: '', confidence: 0.5, explanation: 'Zayıf hiyerarşi.' }], kapsam: [{ bolum: 'sınırlılıklar', durum: 'missing', slide: null, confidence: 0.7 }, { bolum: 'karşılaştırma', durum: 'covered', slide: 3, confidence: 0.6 }] }));
  const d = ornekDeste(), fnx = kopru(S, f), C = kurIstemci({ deck: d, fn: fnx, h2c: true });
  await C.sonQa(false);
  const g = fnx.son; assert.equal(g.action, 'final_qa'); assert.equal(g.did, 'deste-74'); assert.equal(g.asetatlar.length, 3); assert.ok(g.asetatlar.every((x) => x.img));
  /* #74-R5: sözleşme 2: kısa konuşmacı notu yalnız içerik asetatının not alanında (≤240), kapakta ve başka alanda yok; ham istek metni gitmez */
  assert.equal(g.v, 2); assert.equal(g.asetatlar[1].not, 'GİZLİ KONUŞMACI NOTU'); assert.equal(JSON.stringify(g).split('GİZLİ KONUŞMACI NOTU').length, 2, 'not tek yerde');
  assert.ok(!('not' in g.asetatlar[0]), 'kapak notu gitmez'); assert.ok(!/Tedavi önerisi verme|Maliyetleri karşılaştır/.test(JSON.stringify(g)), 'kullanıcının ham notu gitmez'); assert.equal(g.kip, 'butunlesik'); assert.equal(g.kaynaklar[0].parca.length, 3); assert.deepEqual(g.istenen, ['sınırlılıklar', 'karşılaştırma']);
  const r = C.fqTaze(d); assert.equal(r.durum, 'tamam'); assert.equal(r.saglayici, 'gemini'); assert.deepEqual(r.tok, { gir: 1500, cik: 300, dusun: 120, top: 1920 });
  assert.equal(r.model, 'gemini-3.5-flash-lite'); assert.equal(r.surum, SURUM); assert.equal(g.h, C.fqAnahtar(d), 'gönderilen h = girdi özeti');
  const b = C.sonQaBulgu(d); assert.deepEqual(b.map((z) => z.code + '@' + z.slide).sort(), ['AI_SECTION_UNCOVERED@null', 'AI_TITLE_MISMATCH@2', 'AI_WEAK_HIERARCHY@3'].sort());
  assert.deepEqual(b.map((z) => C.ykSinif('visual', z.code, z.severity)).sort(), [1, 1, 2]);
  assert.notEqual(C.ykSinif('visual', 'AI_TITLE_MISMATCH', 'error'), 0, 'istemcide de model bulgusu P0 olamaz');
  assert.equal(C.ykSinif('content', 'SECTION_DROPPED', 'error'), 0, 'deterministik P0 değişmedi');
  assert.ok(C.fqImza(d)); d.slides[2].els[0].text = 'Değişti'; assert.equal(C.sonQaBulgu(d).length, 0, 'deste değişince bayat sonuç listeye girmez'); assert.equal(C.fqImza(d), '');
  d.slides[2].els[0].text = 'Sonuç'; assert.equal(C.sonQaBulgu(d).length, 3, 'geri alınınca aynı girdi');
  d.kaynaklar[0].parca[0].metin = '2024 gelir 1.300 TL'; assert.equal(C.sonQaBulgu(d).length, 0, 'kaynak parçası değişince de bayat (görünüm aynı olsa bile)');
});
test('F2 görüntüsüz yol: html2canvas yoksa yalnız metin gider (sunucu görüntü kodu kabul etmez); ağ hatası "hata" durumunu çizer', async () => {
  const S = sunucu(), f = sahte(() => iyi({ bulgular: [{ code: 'AI_OVERLAP', severity: 'warning', slide: 2, evidence: '', confidence: 0.6, explanation: 'Görüntü yok ama kod.' }], kapsam: [] }));
  const d = ornekDeste(), fnx = kopru(S, f), C = kurIstemci({ deck: d, fn: fnx });
  await C.sonQa(false); assert.ok(fnx.son.asetatlar.every((x) => !x.img)); assert.equal(C.fqTaze(d).metinYalniz, true); assert.equal(C.sonQaBulgu(d).length, 0);
  const D2 = ornekDeste(), C2 = kurIstemci({ deck: D2, fn: async () => { throw new Error('ağ'); } }); await C2.sonQa(false);
  assert.equal(C2.fqTaze(D2).durum, 'hata'); assert.match(C2.sonQaBolum(), /data-fq-durum="hata"/); assert.equal(C2.sonQaBulgu(D2).length, 0);
});
test('F3 istemci yanıtı yeniden doğrular: bilinmeyen kod, error, uydurma asetat/sid, kapsam dışı bölüm atılır', () => {
  const C = kurIstemci({ deck: ornekDeste(), fn: async () => null });
  const A = [{ i: 1 }, { i: 2 }], K0 = [{ sid: 'w1' }], I = ['risk'];
  const r = C.fqDogrula({ durum: 'tamam', son_qa: { v: 1, saglayici: 'gemini', bulgular: [
    { code: 'AI_TITLE_MISMATCH', severity: 'error', slide: 1, explanation: 'x' }, { code: 'DATA_TABLE_INCOMPLETE', severity: 'warning', slide: 1 }, { code: 'AI_OVERLAP', severity: 'warning', slide: 7 },
    { code: 'AI_CLAIM_UNSUPPORTED', severity: 'warning', slide: 2, sid: 'w9' }, { code: 'AI_FLOW_BREAK', severity: 'info', slide: 2, explanation: '<script>' }],
    kapsam: [{ bolum: 'uydurma', durum: 'missing' }, { bolum: 'risk', durum: 'missing' }], profil: 'kotu' }, tok: { gir: -5, cik: 1e9, dusun: 3 } }, A, K0, I);
  assert.deepEqual(r.bulgu.map((z) => z.code), ['AI_FLOW_BREAK', 'AI_SECTION_UNCOVERED']); assert.equal(r.red, 5); assert.equal(r.profil, null); assert.deepEqual(r.tok, { gir: 0, cik: 0, dusun: 3, top: 0 });
  assert.equal(C.fqDogrula({ durum: 'tamam' }, A, K0, I).durum, 'yanit'); assert.equal(C.fqDogrula(null, A, K0, I).durum, 'hata'); assert.equal(C.fqDogrula({ durum: '<x>' }, A, K0, I).durum, 'hata');
});
test('F4 pencere bölümü: çalıştığını, sağlayıcıyı, tokenları, kapsamı, profil önerisini (uygulanmadı) ve yeniden çalıştırma maliyetini gösterir; metin kaçar', async () => {
  const S = sunucu(), f = sahte(() => iyi({ bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: '<img src=x>', confidence: 0.8, explanation: 'Uyuşmuyor <b>', action: '' }] })), d = ornekDeste(), C = kurIstemci({ deck: d, fn: kopru(S, f) });
  assert.match(C.sonQaBolum(), /data-fq-durum="none"/); assert.match(C.sonQaBolum(), /data-fq-run>son denetimi başlat/);
  await C.sonQa(false); const h = C.sonQaBolum();
  assert.match(h, /data-fq-durum="completed"/); assert.match(h, /data-fq-saglayici="gemini"/); assert.match(h, /1500 giriş · 300 çıkış · 120 düşünme token/);
  assert.ok(h.includes('gemini-3.5-flash-lite · ' + SURUM), 'seçilen model ve modelVersion ayrı gösterilir'); assert.match(h, /data-fq-kalici="0"/, 'test düzeneğinde store yok: kaydedilmedi diye etiketlenir');
  assert.match(h, /data-fq-run>yeniden çalıştır \(son koşu ≈ 1920 token\)/); assert.match(h, /data-fq-profil="veri"/); assert.match(h, /uygulanmadı/); assert.match(h, /data-fq-bolum="missing"/);
  assert.match(h, /data-fq-bilgi/); assert.ok(!/<img src=x>|Uyuşmuyor <b>/.test(h), 'model metni kaçar');
});
test('F5 durumlar ve EN sözlük: her durum metni ve SON_QA kodu İngilizce karşılık taşır; EN değerlerinde Türkçe harf yok', async () => {
  const W = { AX_EN: { t: {} } }; let C = null;
  for (const du of ['kapali', 'yapilandirilmadi', 'kota', 'sinir', 'yapildi', 'devre', 'zaman', 'yetki']) {
    const d = ornekDeste(); C = kurIstemci({ deck: d, window: W, fn: async () => ({ durum: du }) }); await C.sonQa(false);
    const h = C.sonQaBolum(); assert.match(h, new RegExp('data-fq-durum="' + du + '"'));
  }
  const A = W.AX_EN.t; Object.keys(C.SON_QA).forEach((k) => assert.ok(A[C.SON_QA[k][1]], k)); Object.values(C.FQ_DURUM_TR).forEach((t) => assert.ok(A[t], t)); assert.ok(A[C.FQ_BILGI]);
  ['son denetim çalıştı', 'yeniden çalıştır (son koşu ≈ {#} token)', '{#} giriş · {#} çıkış · {#} düşünme token', 'uygulanmadı', 'Son kalite denetimi (yapay zekâ)'].forEach((t) => assert.ok(A[t], t));
  assert.ok(Object.values(A).every((v) => !/[çğışöüÇĞİŞÖÜ]/.test(v)), 'EN değerlerinde Türkçe harf yok');
  Object.keys(C.SON_QA).forEach((k) => assert.ok(/^(warning|info)$/.test(C.SON_QA[k][0]), k));
});
test('F6 istemci bağlantıları: birleşik liste ve yayın kapısı son QA bulgusunu alır (kopya), kapı önbelleği imzayı içerir, otomatik koşu yalnız yeni basımda', () => {
  assert.match(ink, /if \(typeof sonQaBulgu === 'function'\) \{ var fq = sonQaBulgu\(d\); if \(fq\.length\) K\.visual = Object\.assign\(\{\}, K\.visual/);
  assert.match(ink, /typeof fqImza === 'function' \? fqImza\(d\) : ''\]\)/);
  assert.match(ink, /if \(typeof sonQaBulgu === 'function'\) sonQaBulgu\(d\)\.forEach\(function \(z\) \{ say\('visual'/);
  assert.match(ink, /if \(mode !== 'append' && typeof fqOtomatik === 'function'\) fqOtomatik\(deck\);/);
  assert.match(ink, /if \(t\.hasAttribute\('data-fq-run'\)\) \{ sonQa\(true\); return; \}/);
  assert.match(ink, /\(typeof sonQaBolum === 'function' \? sonQaBolum\(\) : ''\) \+/);
  assert.match(ink, /if \(src === 'visual' && !qaOwn\(t, kod\) && typeof SON_QA === 'object' && qaOwn\(SON_QA, kod\)\) return SON_QA\[kod\]\[1\];/);
  /* #74-R1: tam sonuç WeakMap'te; desteye yalnız temiz özet d.sonqa yazılır, içerik kaydı (saveNow/dirty) tetiklenmez */
  assert.ok(!/saveNow|dirty\(\)/.test(IST), 'son QA içerik kaydı/geri al adımı yazmaz'); assert.ok(!/d\.(son_qa|sonQa|fq)\s*=/.test(IST), 'yalnız d.sonqa');
  assert.match(IST, /d\.sonqa = fqOzet\(sonuc, anahtar, I\); sonuc\.kalici = fqKaydet\(d\);/);
  assert.match(ink, /k !== 'gorsel' && k !== 'sonqa'\) r\[k\] = q\[k\]/, 'teknikRapor eski sonqa kopyalamaz');
  assert.match(ink, /qk !== 'yayin' && qk !== 'sonqa'\) qi\[qk\] = qq\[qk\]/, 'yükleme içerik raporuna sonqa karıştırmaz');
  assert.match(ink, /var fk = typeof fqKayitli === 'function' \? fqKayitli\(d\) : null; if \(fk\) row\.quality_report\.sonqa = fk\.y;/);
  assert.match(ink, /if \(qq && qq\.sonqa && typeof qq\.sonqa === 'object' && !Array\.isArray\(qq\.sonqa\)\) d\.sonqa = qq\.sonqa;/);
  assert.ok(!/GEMINI_API_KEY|x-goog-api-key|generativelanguage/.test(ink), 'istemcide anahtar/uç yok');
  /* sunucu kodları ↔ istemci tablosu */
  const C = kurIstemci({ deck: ornekDeste(), fn: async () => null }); const FQ = sunucu().FQ_KODLAR;
  assert.deepEqual(Object.keys(C.SON_QA).sort(), [...new Set(FQ.concat(['AI_SECTION_UNCOVERED']))].sort());
});

/* ========================================================================== R. #74-R1 kalıcı özet (birim; gerçek kayıt/yükleme Chrome'da: tests/sunum-sonqa-kalici.js) */
const R_BULGU = iyi({ bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'KANIT-METNI', confidence: 0.8, explanation: 'ACIKLAMA-METNI', action: 'EYLEM-METNI' },
  { code: 'AI_CLAIM_UNSUPPORTED', severity: 'info', slide: 2, sid: 'w1', evidence: '', confidence: 0.5, explanation: 'ACIKLAMA-2' }], kapsam: [{ bolum: 'sınırlılıklar', durum: 'missing', slide: null, confidence: 0.7 }, { bolum: 'karşılaştırma', durum: 'covered', slide: 3, confidence: 0.6 }] });
const anahtarGercek = (d) => { let s = JSON.stringify(d.slides.map((x) => ({ lay: x.lay, els: x.els }))), h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + s.length; };
const imzaB = (C, d) => C.sonQaBulgu(d).map((z) => z.code + '@' + z.slide + '@' + z.severity).sort();
test('R1 tamam koşu temiz özeti d.sonqa\'ya yazar: durum, seçilen model, modelVersion, zaman, girdi özeti, [asetat, kod, önem, sid], kapsam, token; açıklama/kanıt/not/görüntü/anahtar yok', async () => {
  const S = sunucu(), f = sahte(() => R_BULGU), d = ornekDeste(), C = kurIstemci({ deck: d, fn: kopru(S, f), h2c: true, anahtar: anahtarGercek });
  await C.sonQa(false); const y = d.sonqa; assert.ok(y, 'özet yazılmadı');
  assert.deepEqual(Object.keys(y).sort(), ['bulgu', 'durum', 'gk', 'h', 'kapsam', 'kip', 'metinYalniz', 'model', 'profil', 'saglayici', 'soz', 'surum', 't', 'tok', 'v']);
  assert.deepEqual(y.gk, { alindi: 3 }, '#74-R5 (R5-04): görsel kapsam yalnız durum → sayı');
  assert.equal(y.v, 1); assert.equal(y.soz, 4, '#75 sözleşme (öğe kökeni, etiket sütunu, kırpma, known)'); assert.equal(y.kip, 'butunlesik'); assert.equal(y.durum, 'tamam'); assert.equal(y.model, 'gemini-3.5-flash-lite'); assert.equal(y.surum, SURUM); assert.equal(y.saglayici, 'gemini');
  assert.ok(!Number.isNaN(Date.parse(y.t))); assert.equal(y.h, C.fqAnahtar(d)); assert.match(y.h, /^[0-9a-f]{1,8}:\d{1,8}$/, 'sunucu h biçimi');
  assert.deepEqual(y.bulgu, [['2', 'AI_TITLE_MISMATCH', 'warning', null].map((v, i) => (i === 0 ? 2 : v)), [2, 'AI_CLAIM_UNSUPPORTED', 'info', 'w1'], [null, 'AI_SECTION_UNCOVERED', 'warning', null]]);
  assert.deepEqual(y.kapsam, [[0, 'missing', null], [1, 'covered', 3]], 'bölüm adı değil sıra'); assert.deepEqual(y.tok, { gir: 1500, cik: 300, dusun: 120, top: 1920 });
  const j = JSON.stringify(y); assert.ok(!/KANIT-METNI|ACIKLAMA|EYLEM-METNI|GİZLİ|Satış|Gelir|maliyet|sınırlılık|karşılaştırma|base64|\/9j/.test(j), j); assert.ok(!j.includes(ANAHTAR) && !j.includes(GROQ));
  assert.ok(j.length < 900, 'kısa: ' + j.length);
});
test('R2 yeniden yükleme (JSON gidiş-dönüşü, yeni bellek): aynı bulgu kümesi ve kapı imzası; deste/kaynak/istenen bölüm değişince özet kullanılmaz; geri alınınca yine geçerli', async () => {
  const S = sunucu(), f = sahte(() => R_BULGU), d = ornekDeste(), C = kurIstemci({ deck: d, fn: kopru(S, f), h2c: true, anahtar: anahtarGercek });
  await C.sonQa(false); const once = imzaB(C, d), imza = C.fqImza(d); assert.equal(once.length, 3);
  const d2 = JSON.parse(JSON.stringify(d)), C2 = kurIstemci({ deck: d2, fn: async () => { throw new Error('yüklemede çağrı yok'); }, anahtar: anahtarGercek });
  assert.equal(C2.fqTaze(d2), null, 'yeni oturumda tam sonuç yok'); assert.deepEqual(imzaB(C2, d2), once, 'kayıtlı özet aynı bulguları verir'); assert.equal(C2.fqImza(d2), imza, 'kapı önbellek imzası aynı');
  /* #79 L-32: modelin açıklaması/kanıtı yine kaydedilmez ve yüklemede gelmez; boş gerekçe yerine "kayıtta tutulmaz" + nasıl alınacağı yazılır */
  assert.ok(C2.sonQaBulgu(d2).every((z) => z.kayitli === true && /^gerekçe kayıtta tutulmaz/.test(z.why) && !/ACIKLAMA|KANIT-METNI|EYLEM-METNI/.test(z.why)), 'açıklama kaydedilmedi, yüklemede de yok; gerekçenin neden olmadığı söylenir'); assert.match(C2.sonQaBolum(), /data-fq-durum="kayitli"/);
  d2.slides[1].els[0].text = 'Satış 2025'; assert.deepEqual(C2.sonQaBulgu(d2), [], 'görünüm değişti'); assert.equal(C2.fqImza(d2), ''); assert.doesNotMatch(C2.sonQaBolum(), /data-fq-durum="kayitli"/);
  d2.slides[1].els[0].text = 'Satış 2024'; assert.deepEqual(imzaB(C2, d2), once, 'geri alınınca geçerli');
  d2.butunluk.talep.push('hipotez'); assert.deepEqual(C2.sonQaBulgu(d2), [], 'istenen bölüm değişti'); d2.butunluk.talep.pop();
  d2.kaynaklar[0].parca[1].metin = 'değişti'; assert.deepEqual(C2.sonQaBulgu(d2), [], 'gönderilen kaynak parçası değişti'); d2.kaynaklar[0].parca[1].metin = 'ikinci';
  d2.kaynaklar[0].parca[3].metin = 'gönderilmeyen 4. parça'; assert.deepEqual(imzaB(C2, d2), once, 'modele gitmeyen parça özeti bayatlatmaz');
});
/* #77 I-24: görüntüden "taşıyor" kararı ölçümle sınanır (B01 as.6: PDF ve Keynote görüntüsünde kesik yok, son QA AI_TEXT_OVERFLOW dedi) */
test('I24 AI_TEXT_OVERFLOW: yazı tipi doğrulanmış ölçüm taşma bulmazsa bilgiye iner (silinmez, gerekçeli); ölçüm taşma bulursa ya da ölçülemezse uyarı kalır; öteki kodlar ve yeni koşu aynı kural; mutasyon', () => {
  const kos = (olcu, kod, ist) => { const d = ornekDeste(); d.slides[1].els.forEach((e) => { e.type = 't'; }); const C = kurIstemci({ deck: d, fn: async () => null, anahtar: anahtarGercek, olcu, ist }), h = C.fqAnahtar(d);
    d.sonqa = { v: 1, soz: C.FQ_SOZ, durum: 'tamam', h, model: 'gemini-3.5-flash-lite', bulgu: [[2, kod || 'AI_TEXT_OVERFLOW', 'warning', null]] }; return C.sonQaBulgu(d); };
  const yok = { overflows: () => false, snapHazir: () => true }, var_ = { overflows: (e) => /Gelir/.test(e.text), snapHazir: () => true };
  let b = kos(yok); assert.equal(b.length, 1, 'silinmez'); assert.equal(b[0].severity, 'info'); assert.match(b[0].why, /ölçüm taşma bulmadı/);
  assert.equal(kos(var_)[0].severity, 'warning', 'ölçülen taşma');
  assert.equal(kos({ overflows: () => false, snapHazir: () => false })[0].severity, 'warning', 'yazı tipi doğrulanmadı → ölçüm yok sayılır');
  assert.equal(kos({})[0].severity, 'warning', 'ölçüm işlevi yok');
  assert.equal(kos(yok, 'AI_OVERLAP')[0].severity, 'warning', 'yalnız taşma kodu');
  const M = IST.replace("fqOlcuTasma(d, z.slide) !== false) return z;", "fqOlcuTasma(d, z.slide) === true) return z;"); assert.notEqual(M, IST);
  assert.equal(kos({ overflows: () => false, snapHazir: () => false }, null, M)[0].severity, 'info', 'mutasyon: ölçülemeyen durum da indirilirse test yakalar');
});
test('R3 yüklenen özet yeniden süzülür: bozuk sürüm/durum/h, bilinmeyen kod, error/critical, asetat dışı, >30 atılır; model bulgusu P0 olamaz', () => {
  const d = ornekDeste(), C = kurIstemci({ deck: d, fn: async () => null, anahtar: anahtarGercek }), h = C.fqAnahtar(d);
  const oz = (ek) => Object.assign({ v: 1, soz: 4, durum: 'tamam', h, model: 'gemini-3.5-flash-lite', bulgu: [[2, 'AI_TITLE_MISMATCH', 'warning', null]] }, ek);
  d.sonqa = oz(); assert.equal(C.sonQaBulgu(d).length, 1);
  for (const [ad, ek] of [['v', { v: 2 }], ['soz (eski sözleşme, R5 öncesi)', { soz: 2 }], ['soz yok (R1–R4 özeti)', { soz: undefined }], ['durum', { durum: 'kota' }], ['h', { h: 'ffff:1' }], ['bulgu', { bulgu: 'x' }], ['dizi', null]]) { d.sonqa = ek === null ? [] : oz(ek); assert.deepEqual(C.sonQaBulgu(d), [], ad); assert.equal(C.fqImza(d), '', ad); }
  d.sonqa = oz({ bulgu: [[2, 'AI_TITLE_MISMATCH', 'error', null], [2, 'AI_FOO', 'warning', null], [9, 'AI_OVERLAP', 'warning', null], [0, 'AI_OVERLAP', 'info', null], ['2', 'AI_OVERLAP', 'info', null], [2, 'SECTION_DROPPED', 'warning', null], [3, 'AI_OVERLAP', 'critical', null], 'x', [1, 'AI_OVERLAP', 'info', null]] });
  assert.deepEqual(C.sonQaBulgu(d).map((z) => z.code + '@' + z.slide), ['AI_OVERLAP@1']);
  d.sonqa = oz({ bulgu: Array.from({ length: 40 }, () => [1, 'AI_OVERLAP', 'info', null]) }); assert.equal(C.sonQaBulgu(d).length, 30);
  d.sonqa = oz({ bulgu: [[2, 'AI_TITLE_MISMATCH', 'warning', null]] }); C.sonQaBulgu(d).forEach((z) => assert.notEqual(C.ykSinif('visual', z.code, 'error'), 0));
});
test('R4 başarısız ya da bayat yeni koşu kayıtlı kapıyı değiştirmez; otomatik koşu eşleşen özet varken çağrı yapmaz', async () => {
  const S = sunucu(), f = sahte(() => R_BULGU), d = ornekDeste(); let mod = 'iyi';
  const fnx = async (ad, b) => { fnx.n++; if (mod === 'kota') return { durum: 'kota' }; if (mod === 'yetki') return { durum: 'yetki', model: 'gemini-3.5-flash-lite' }; if (mod === 'bayat') { d.slides[2].els[0].text = 'koşu sırasında değişti'; }
    return (await S.sonQaIsle(JSON.parse(JSON.stringify(b)), 'u' + fnx.n, ortam(f))).yanit; }; fnx.n = 0;
  const C = kurIstemci({ deck: d, fn: fnx, h2c: true, anahtar: anahtarGercek });
  await C.sonQa(false); const y0 = JSON.stringify(d.sonqa), b0 = imzaB(C, d), i0 = C.fqImza(d);
  for (const m of ['kota', 'yetki']) { mod = m; await C.sonQa(true); assert.equal(C.fqTaze(d).durum, m); assert.equal(JSON.stringify(d.sonqa), y0, m + ': özet silinmedi'); assert.deepEqual(imzaB(C, d), b0, m + ': kapı aynı'); assert.equal(C.fqImza(d), i0, m);
    const h = C.sonQaBolum(); assert.match(h, /data-fq-durum="kayitli"/); assert.match(h, new RegExp('data-fq-son="' + m + '"'), 'yeni koşunun başarısızlığı da söylenir'); }
  mod = 'bayat'; await C.sonQa(true); assert.equal(JSON.stringify(d.sonqa), y0, 'koşu sırasında değişen desteye yeni özet yazılmaz'); assert.deepEqual(C.sonQaBulgu(d), [], 've eski özet de bayat');
  /* otomatik koşu: yeni bellek + eşleşen kayıtlı özet → çağrı yok */
  const d2 = JSON.parse(JSON.stringify(d)); d2.slides[2].els[0].text = 'Sonuç'; d2.sonqa = JSON.parse(y0);
  const say = { n: 0 }, C2 = kurIstemci({ deck: d2, fn: async () => { say.n++; return null; }, anahtar: anahtarGercek }); assert.ok(C2.fqKayitli(d2));
  const oto = async (C, D) => { const st = global.setTimeout; global.setTimeout = (g) => { g(); return 0; }; try { C.fqOtomatik(D); } finally { global.setTimeout = st; } await new Promise((r) => setTimeout(r, 30)); };
  await oto(C2, d2); assert.equal(say.n, 0, 'kayıtlı özet varken otomatik çağrı yok');
  const d3 = JSON.parse(JSON.stringify(d2)); delete d3.sonqa; const C3 = kurIstemci({ deck: d3, fn: async () => { say.n++; return null; }, anahtar: anahtarGercek }); await oto(C3, d3); assert.equal(say.n, 1, 'denetim: özet yokken otomatik koşu çağırır');
});

/* ========================================================================== G. YZ destek görseli */
test('G0 #74-R1 gorsel_uret kilitli: varsayılan da SUNUM_AI_RESIM=acik da kapali, görsel modeline çağrı yok', async () => {
  const govde = { action: 'gorsel_uret', v: 1, did: 'deste1', konu: 'Güneş enerjisi yatırımı', dil: 'tr' };
  assert.match(SRV_JS, /const AR_KILIT = true;/);
  for (const env of [undefined, { SUNUM_AI_RESIM: 'acik' }, { SUNUM_AI_RESIM: 'ACIK ' }]) { const S = sunucu(), f = sahte(() => ({ candidates: [] }));
    const r = await S.gorselUretIsle(govde, 'u1', ortam(f, env)); assert.equal(r.yanit.durum, 'kapali'); assert.equal(r.yanit.gorsel, null); assert.deepEqual(f.n, {}, 'çağrı yok'); assert.deepEqual(r.log, []); }
});
test('G1 (kilit yalnız testte açık) gorsel_uret: varsayılan kapalı; açıkken yazısız istem, etiket, sahte künye yok; deste başına ≤2; anahtarsız yapilandirilmadi', async () => {
  const govde = { action: 'gorsel_uret', v: 1, did: 'deste1', konu: 'Güneş enerjisi yatırımı', dil: 'tr' };
  const res = { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 40, candidatesTokenCount: 1290 }, modelVersion: 'gemini-3.1-flash-image' };
  let S = sunucu(true), f = sahte(() => res); let r = await S.gorselUretIsle(govde, 'u1', ortam(f)); assert.equal(r.yanit.durum, 'kapali'); assert.deepEqual(f.n, {});
  const ac = { SUNUM_AI_RESIM: 'acik' };
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'tamam'); assert.deepEqual(f.n, { gemini: 1 });
  const ist = f.govde[0].g; assert.deepEqual(ist.generationConfig.responseModalities, ['IMAGE']); assert.ok(!ist.generationConfig.thinkingConfig);
  assert.match(ist.contents[0].parts[0].text, /no text, letters, words, numbers/); assert.match(ist.contents[0].parts[0].text, /no charts, graphs, tables/);
  const G = r.yanit.gorsel; assert.equal(G.kaynak, 'ai'); assert.equal(G.sentetik, true); assert.equal(G.etiket.tr, 'Yapay zekâ ile üretildi'); assert.equal(G.etiket.en, 'AI-generated'); assert.match(G.img, /^data:image\/png;base64,/);
  assert.ok(!/unsplash|wikimedia|credit|kunye|künye|author/i.test(JSON.stringify(r.yanit)), 'sahte künye yok'); assert.equal(G.kalan, 1);
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.gorsel.kalan, 0);
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'sinir'); assert.equal(f.n.gemini, 2, 'deste başına ≤2');
  S = sunucu(true); f = sahte(() => res); r = await S.gorselUretIsle(govde, 'u1', ortam(f, Object.assign({ GEMINI_API_KEY: undefined }, ac))); assert.equal(r.yanit.durum, 'yapilandirilmadi'); assert.deepEqual(f.n, {});
  S = sunucu(true); f = sahte(() => res); r = await S.gorselUretIsle(Object.assign({ konu: 'x', notlar: 'gizli' }, govde), 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'gecersiz');
  S = sunucu(true); f = sahte(() => ({ status: 429 })); r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'kota'); assert.equal(f.n.gemini, 1);
  r = await S.gorselUretIsle(Object.assign({}, govde, { did: 'deste2' }), 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'kota'); assert.equal(f.n.gemini, 1, '429 sonrası yeniden deneme yok');
  assert.ok(!JSON.stringify(r).includes(ANAHTAR));
});

/* ========================================================================== H. gerçek Deno.serve yolu */
const SRV_TAM = SRV_JS.replace(/^import [^\n]+\n/m, '');
const isleyici = (o) => { let h = null; const env = Object.assign({ GEMINI_API_KEY: ANAHTAR, GROQ_API_KEY: GROQ, SUPABASE_URL: 'http://yerel', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'srv' }, o.env || {});
  const Deno = { serve: (f) => { h = f; }, env: { get: (k) => env[k] } };
  const kul = { ok: { id: 'u-ok' }, anon: { id: 'u-anon', is_anonymous: true } };
  const cc = (u, k, op) => { const tok = String((op && op.global && op.global.headers && op.global.headers.Authorization) || '').replace('Bearer ', ''); return { auth: { getUser: async () => ({ data: { user: kul[tok] || null }, error: null }) },
    from: () => { const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: null, error: null }) }; return q; } }; };
  new Function('createClient', 'Deno', 'fetch', SRV_TAM)(cc, Deno, o.fetch); return h; };
const istek = async (h, tok, govde, loglar) => { const lg = console.log; console.log = (...a) => { if (loglar) loglar.push(a.join(' ')); }; try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: JSON.stringify(govde) })); return { status: r.status, j: await r.json() }; } finally { console.log = lg; } };
test('H1 Deno.serve: oturumsuz 401, misafir 403 (çağrı yok); tam hesapta tek Gemini; günlük satırı yalnız sayı/kod, anahtar ve içerik yok', async () => {
  const f = sahte(() => iyi()), h = isleyici({ fetch: f }), L = [];
  let r = await istek(h, null, istekGovde()); assert.equal(r.status, 401);
  r = await istek(h, 'anon', istekGovde()); assert.equal(r.status, 403); r = await istek(h, 'anon', { action: 'gorsel_uret', v: 1, did: 'd', konu: 'abc' }); assert.equal(r.status, 403); assert.deepEqual(f.n, {});
  r = await istek(h, 'ok', istekGovde(), L); assert.equal(r.status, 200); assert.equal(r.j.durum, 'tamam'); assert.deepEqual(f.n, { gemini: 1 });
  const tum = JSON.stringify(r.j) + L.join('\n'); assert.ok(!tum.includes(ANAHTAR) && !tum.includes(GROQ) && !tum.includes('srv'), 'anahtar sızmaz');
  const ai = L.filter((l) => /"ev":"ai_cagri"/.test(l)); assert.equal(ai.length, 1); assert.ok(!/Satış|Gelir|Kapak|maliyet/.test(ai[0]), 'günlükte asetat/kaynak/bölüm metni yok');
  const j = JSON.parse(ai[0]); assert.equal(j.saglayici, 'gemini'); assert.equal(j.gir, 1500); assert.equal(j.dusun, 120); assert.equal(j.rid, r.j.rid);
  assert.equal(j.model, 'gemini-3.5-flash-lite'); assert.equal(j.surum, SURUM); assert.equal(j.top, 1920);
  r = await istek(h, 'ok', istekGovde()); assert.equal(r.j.durum, 'yapildi'); assert.equal(f.n.gemini, 1);
});
test('H2 yazım yolu: Gemini birincil, Groq yedeği yine en çok 2 istek; Tavily son QA\'da çağrılmaz', () => {
  assert.ok(!/tavily/i.test(cut(srv, 'const AI_MODEL:', '/* #74 son */').replace(/\/\* ---------- #84 TOPLU[\s\S]*$/, '')), 'son QA/görsel Tavily çağırmaz');
  assert.match(srv, /AI_YON[\s\S]{0,200}yazim: \{ saglayici: "gemini"/); assert.ok(/gqSay < 2/.test(srv), 'Groq yedek sınırı');
});

/* ========================================================================== R2-01 (#74-R2): istenen bölüm girdisi
   Canlı yakalamada istenen hep [] idi: fqGirdi var olmayan butunluk.istenen'i okuyordu; künyede yalnız saTalep kök listesi (talep) var.
   Zincir burada gerçek: kullanıcı notu → saTalep (kaynaktan) → butunluk.talep → fqIstenen/fqGirdi → istek → gerçek sunucu sonQaIsle doğrulaması. */
const desteN = (not, ek) => Object.assign(ornekDeste(), { butunluk: not == null ? undefined : { talep: saTalep(not) } }, ek || {});
const kapsamYanit = (k) => sahte(() => iyi({ bulgular: [], kapsam: k }));
test('R2-01a açık istenen bölümler girdide (TR/EN, SA_BOLUM sırası, tekrarsız); sunucu doğrulamasından geçer', async () => {
  for (const [dil, beklenen] of [['tr', ['yöntem', 'bulgular', 'sınırlılıklar']], ['en', ['method', 'findings', 'limitations']]]) {
    const S = sunucu(), f = kapsamYanit([]), d = desteN('Sınırlılıklar, yöntem ve bulgular bölümleri olsun; yöntemi ayrıntılı anlat.'), fnx = kopru(S, f), C = kurIstemci({ deck: d, fn: fnx, h2c: true, dil });
    await C.sonQa(false); assert.deepEqual(fnx.son.istenen, beklenen, dil); assert.equal(C.fqTaze(d).durum, 'tamam', dil + ': sunucu kabul etti');
  }
  const S = sunucu(), d = desteN('Compare the two options and list limitations.'), fnx = kopru(S, kapsamYanit([])), C = kurIstemci({ deck: d, fn: fnx, h2c: true, dil: 'en' });
  await C.sonQa(false); assert.deepEqual(fnx.son.istenen, ['limitations', 'comparison'], 'EN not');
});
test('R2-01b eksik bölüm bulunur (AI_SECTION_UNCOVERED, bölüm adıyla); farklı başlık altında karşılanan bölüm yanlış pozitif değil', async () => {
  const d = desteN('Karşılaştırma ve sınırlılıklar olsun.'); d.slides[2] = { lay: 'content', els: [{ text: 'Dikkat edilmesi gerekenler' }, { text: 'Yalnız tek ülke verisi; başka pazarlara taşımak güç.' }] };
  const S = sunucu(), fnx = kopru(S, kapsamYanit([{ bolum: 'sınırlılıklar', durum: 'covered', slide: 3, confidence: 0.7 }, { bolum: 'karşılaştırma', durum: 'missing', slide: null, confidence: 0.8 }])), C = kurIstemci({ deck: d, fn: fnx, h2c: true });
  await C.sonQa(false); const r = C.fqTaze(d);
  assert.deepEqual(r.kapsam, [{ bolum: 'sınırlılıklar', durum: 'covered', slide: 3 }, { bolum: 'karşılaştırma', durum: 'missing', slide: null }]); assert.equal(r.red, 0, 'kapsam satırı reddedilmedi (önceden I=[] → hepsi red)');
  const b = C.sonQaBulgu(d); assert.deepEqual(b.map((z) => z.code + '|' + z.why), ['AI_SECTION_UNCOVERED|karşılaştırma'], 'yalnız gerçekten eksik olan; farklı başlıklı sınırlılık asetatı bulgu vermez');
  assert.match(C.sonQaBolum(), /data-fq-bolum="covered">sınırlılıklar/); assert.match(C.sonQaBolum(), /data-fq-bolum="missing">karşılaştırma/);
});
test('R2-01c hiç istenmediyse sahte istek yok; eski/bozuk künye biçimleri güvenle []', async () => {
  const durumlar = [['künye yok', undefined], ['talep boş', { talep: [] }], ['eski istenen alanı (hiç üretilmedi, güvenilmez)', { istenen: ['uydurma bölüm'] }], ['talep dizgi', { talep: 'yöntem' }],
    ['talep dizgi olmayan öğeler', { talep: [5, null, {}, ['yöntem']] }], ['künye dizgi', 'bozuk'], ['yalnız yasak yan cümlesi', { talep: saTalep('Tedavi önerisi verme, grafik kullanma.') }], ['ilgisiz not', { talep: saTalep('Kısa ve sade olsun.') }]];
  for (const [ad, B] of durumlar) {
    const S = sunucu(), d = Object.assign(ornekDeste(), { butunluk: B }), fnx = kopru(S, kapsamYanit([])), C = kurIstemci({ deck: d, fn: fnx, h2c: true });
    await C.sonQa(false); assert.deepEqual(fnx.son.istenen, [], ad); assert.equal(C.fqTaze(d).durum, 'tamam', ad);
    assert.ok(!C.sonQaBulgu(d).some((z) => z.code === 'AI_SECTION_UNCOVERED'), ad);
  }
});
test('R2-01d özet anahtarı: istenen bölüm değişince eski özet kullanılmaz (R1 dönemi I=[] özeti dahil); aynı gruba düşen kök farkı bayatlatmaz', async () => {
  const S = sunucu(), d = desteN(null), C = kurIstemci({ deck: d, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: anahtarGercek });
  await C.sonQa(false); assert.ok(d.sonqa && C.sonQaBulgu(d).length, 'istek yokken özet');
  const d2 = JSON.parse(JSON.stringify(d)), C2 = kurIstemci({ deck: d2, fn: async () => { throw new Error('çağrı yok'); }, anahtar: anahtarGercek }), h0 = C2.fqAnahtar(d2);
  d2.butunluk = { talep: saTalep('Sınırlılıklar olsun.') };      /* R1 dönemi: talep vardı ama özet I=[] ile hesaplanmıştı */
  assert.notEqual(C2.fqAnahtar(d2), h0); assert.equal(C2.fqKayitli(d2), null, 'eski özet engellendi'); assert.deepEqual(C2.sonQaBulgu(d2), []);
  const k1 = C2.fqAnahtar(d2); d2.butunluk.talep = d2.butunluk.talep.concat(['kısıt']).reverse(); assert.equal(C2.fqAnahtar(d2), k1, 'aynı grup (sınırl/kısıt) → aynı istenen → aynı anahtar');
  d2.butunluk.notIz = ['ilgisiz']; d2.butunluk.notSayi = 4; assert.equal(C2.fqAnahtar(d2), k1, 'modele gitmeyen künye alanı anahtarı değiştirmez (çağrı yok)');
  d2.butunluk.seri = [{ ad: 'gelir', birim: 'TL', d: [1, 2] }]; assert.notEqual(C2.fqAnahtar(d2), k1, '#74-R5: kullanıcı serisi niyet özetiyle modele gider → anahtar değişir');
  delete d2.butunluk; assert.equal(C2.fqAnahtar(d2), h0, 'istek kalkınca eski anahtar'); assert.ok(C2.fqKayitli(d2), 've özet yine geçerli');
});
test('R5-10a kurgusal/sentetik etiket isteği modele "istenen bölüm" diye gitmez (canlı #25/#11 yanlış pozitifi); etiket deterministik denetimde kalır', async () => {
  const S = sunucu(), d = desteN('Karşılaştırma bölümü olsun; veriler kurgusal, sentetik veri etiketi koy.'), fnx = kopru(S, kapsamYanit([])), C = kurIstemci({ deck: d, fn: fnx, h2c: true });
  assert.ok(d.butunluk.talep.some((k) => /kurgu|sentetik/.test(k)), 'not etiket isteği olarak okundu (test geçerli)');
  await C.sonQa(false); assert.deepEqual(fnx.son.istenen, ['karşılaştırma'], 'etiket gitmez, gerçek bölüm gider');
  assert.match(cut(ink, '  var bvBulgu = function', '  var KB_KOD = '), /SA_BOLUM\.filter\(function \(g\) \{ return g\.some\(/, 'deterministik SECTION_DROPPED eşlemesinde kurgusal süzgeci yok');
  assert.match(ink, /SYNTHETIC_LABEL_MISSING/, 'etiket denetimi deterministikte');
  const mut = new Function('SA_BOLUM', 'FQ_BOLUM_AD', 'gqDilR', 'var gqDil = gqDilR;' + cut(ink, '  var fqIstenen = function', '  var fqAnahtar = function').replace("g[0] !== 'kurgusal' && ", '') + ';return fqIstenen;');
  const SB = new Function(SAT + ';return SA_BOLUM;')(), FQ = new Function(cut(ink, '  var FQ_BOLUM_AD = ', '  var fqIstenen = function') + ';return FQ_BOLUM_AD;')();
  assert.ok(mut(SB, FQ, () => 'tr')(d).some((t) => /sentetik/.test(t)), 'mutasyon: süzgeç kalkınca etiket yeniden istenen bölüm olur (test yakalar)');
});
test('R2-01e kaynak: fqGirdi var olmayan butunluk.istenen okumaz; deterministik SECTION_DROPPED ile aynı eşleme (SA_BOLUM ∩ talep)', () => {
  const g = cut(ink, '  var fqIstenen = function', '  var fqAnahtar = function');
  assert.ok(!/butunluk\.istenen/.test(g)); assert.match(g, /SA_BOLUM\.filter\(function \(g\) \{ return g\[0\] !== 'kurgusal' && g\.some\(function \(k\) \{ return T\.indexOf\(k\) >= 0/);      /* #74-R5: etiket grubu modele bölüm diye gitmez (R5-10a) */
  assert.match(cut(ink, '  var bvBulgu = function', '  var KB_KOD = '), /SA_BOLUM\.filter\(function \(g\) \{ return g\.some\(function \(k\) \{ return arr\(B\.talep\)\.indexOf\(k\) >= 0/);
  const FQ = new Function(cut(ink, '  var FQ_BOLUM_AD = ', '  var fqIstenen = function') + ';return FQ_BOLUM_AD;')(), SB = new Function(SAT + ';return SA_BOLUM;')();
  assert.deepEqual(Object.keys(FQ).sort(), SB.map((x) => x[0]).sort(), 'her SA_BOLUM grubunun TR/EN adı var'); Object.values(FQ).forEach((v) => assert.ok(v.length === 2 && v.every((s) => s.length <= 60)));
});

/* ========================================================================== R2-05 (#74-R2): özet anahtarı, gerçek gorselAnahtar ile
   Modele giden her değişiklik özeti bayatlatır; gitmeyen değişiklik (not, 4. parça, şablonsuz destede ad) bayatlatmaz ve otomatik çağrı yapmaz. */
const gaGercek = new Function('arr', 'var fontYedek = 0;' + cut(ink, '  var gorselAnahtar = function', '  var gorselTaze = ') + ';return gorselAnahtar;')(arr);
const desteK = () => Object.assign(ornekDeste(), { title: 'Satış raporu', lang: 'tr', tema: { id: 'mavi', acc: '#1F4FD8' },
  slides: [{ id: 's1', lay: 'cover', els: [{ id: 'e1', type: 'h', text: 'Satış raporu' }] },
    { id: 's2', lay: 'content', els: [{ id: 'e2', type: 'h', text: 'Satış 2024' }, { id: 'e3', type: 't', text: 'Gelir 1.200 TL [1]', x: 70, y: 120 }], notes: 'GİZLİ KONUŞMACI NOTU' },
    { id: 's3', lay: 'content', els: [{ id: 'e4', type: 'chart', chart: { type: 'bar', labels: ['2023', '2024'], series: [{ name: 'Gelir', values: [900, 1200] }] } }, { id: 'e5', type: 'table', rows: [['Yıl', 'Gelir'], ['2024', '1.200']] }] }] });
const DEGISIM = [
  ['başlık (şablonlu deste: alt bilgide çizilir)', (d) => { d.title = 'Satış raporu 2025'; }, true],
  ['başlık (şablonsuz deste: hiçbir asetatta çizilmez)', (d) => { delete d.tema; }, null, (d) => { d.title = 'Başka ad'; }],
  ['asetat metni', (d) => { d.slides[1].els[1].text = 'Gelir 1.300 TL [1]'; }, true],
  ['asetat sırası', (d) => { d.slides.splice(1, 2, d.slides[2], d.slides[1]); }, true],
  ['asetat kimliği', (d) => { d.slides[1].id = 's9'; }, true],
  ['grafik değeri', (d) => { d.slides[2].els[0].chart.series[0].values[1] = 1250; }, true],
  ['tablo hücresi', (d) => { d.slides[2].els[1].rows[1][1] = '1.250'; }, true],
  ['kaynak parçası (gönderilen ilk 3)', (d) => { d.kaynaklar[0].parca[0].metin = '2024 gelir 1.300 TL'; }, true],
  ['yeni kaynak', (d) => { d.kaynaklar.push({ sid: 'w2', n: 2, parca: [{ pid: 'q1', metin: 'yeni' }] }); }, true],
  ['istenen bölüm', (d) => { d.butunluk.talep.push('hipotez'); }, true],
  ['deste dili (şablonlu: alt bilgi büyük harfi)', (d) => { d.lang = 'en'; }, true],
  ['yerleşim (konum)', (d) => { d.slides[1].els[1].y = 160; }, true],
  ['yerleşim (düzen)', (d) => { d.slides[1].lay = 'two'; }, true],
  ['şablon', (d) => { d.tema.acc = '#B3261E'; }, true],
  ['konuşmacı notu (#74-R5: içerik asetatında ≤240 modele gider)', (d) => { d.slides[1].notes = 'başka not'; }, true],
  ['konuşmacı notunun 240. harften sonrası (modele gitmez)', (d) => { d.slides[1].notes = 'n'.repeat(300); }, null, (d) => { d.slides[1].notes = 'n'.repeat(240) + 'm'.repeat(60); }],
  ['kapak notu (modele gitmez)', (d) => { d.slides[0].notes = 'kapak notu'; }, false],
  ['4. kaynak parçası (modele gitmez)', (d) => { d.kaynaklar[0].parca[3].metin = 'değişti'; }, false],
  ['künyenin modele gitmeyen alanı', (d) => { d.butunluk.notIz = ['gelir']; d.butunluk.notSayi = 2; }, false],
  ['künyede kullanıcı serisi (#74-R5: niyet özetiyle modele gider)', (d) => { d.butunluk.seri = [{ ad: 'gelir', d: [1, 2] }]; }, true],
  ['deste kimliği (içerik aynı)', (d) => { d.id = 'kopya-1'; }, false],
];
test('R2-05a her değişiklik için özet: modele giden değişiklik bayatlatır (fqKayitli null, bulgu yok); gitmeyen değişiklik bayatlatmaz', async () => {
  const S = sunucu(), d0 = desteK(), C0 = kurIstemci({ deck: d0, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: gaGercek });
  await C0.sonQa(false); assert.ok(d0.sonqa, 'özet'); const y0 = JSON.stringify(d0.sonqa);
  for (const [ad, f, bayat, f2] of DEGISIM) {
    const d = JSON.parse(JSON.stringify(d0)), C = kurIstemci({ deck: d, fn: async () => { throw new Error('çağrı yok'); }, anahtar: gaGercek });
    let h0 = C.fqAnahtar(d); if (bayat === null) { f(d); h0 = C.fqAnahtar(d); d.sonqa.h = h0; f2(d); } else f(d);
    const deg = C.fqAnahtar(d) !== h0, beklenen = bayat === true;
    assert.equal(deg, beklenen, ad + ': anahtar ' + (beklenen ? 'değişmeli' : 'değişmemeli'));
    assert.equal(!!C.fqKayitli(d), !beklenen, ad + ': kayıtlı özet'); assert.equal(C.sonQaBulgu(d).length > 0, !beklenen, ad + ': bulgu');
  }
  assert.equal(JSON.stringify(d0.sonqa), y0);
  /* arayüz dili: istem dili değişir → bayat; geri dönünce yine geçerli */
  const Cen = kurIstemci({ deck: d0, fn: async () => null, anahtar: gaGercek, dil: 'en' }); assert.equal(Cen.fqKayitli(d0), null, 'arayüz dili');
});
test('R2-05b modele gitmeyen değişiklikte otomatik koşu çağrı yapmaz; modele giden değişiklikte yeni koşu (yeni basım) çağırır', async () => {
  const S = sunucu(), d0 = desteK(), C0 = kurIstemci({ deck: d0, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: gaGercek }); await C0.sonQa(false);
  const oto = async (C, D) => { const st = global.setTimeout; global.setTimeout = (g) => { g(); return 0; }; try { C.fqOtomatik(D); } finally { global.setTimeout = st; } await new Promise((r) => setTimeout(r, 30)); };
  for (const [ad, f, bayat] of DEGISIM.filter((x) => x[2] !== null)) {
    const d = JSON.parse(JSON.stringify(d0)); f(d); const say = { n: 0 }, C = kurIstemci({ deck: d, fn: async () => { say.n++; return null; }, anahtar: gaGercek, h2c: true });
    await oto(C, d); assert.equal(say.n, bayat ? 1 : 0, ad);
  }
});
test('R2-05c sözleşme ve model sürümü: FQ_SOZ artınca eski özet kullanılmaz; kilitli modelden başka Gemini modelinin özeti kullanılmaz; FQ_MODEL = sunucu PLAN_MODEL', async () => {
  const S = sunucu(), d = desteK(), C1 = kurIstemci({ deck: d, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: gaGercek }); await C1.sonQa(false); assert.ok(C1.fqKayitli(d));
  assert.match(IST, /var FQ_SOZ = 4, FQ_MODEL = 'gemini-3\.5-flash-lite';/);
  const C3 = kurIstemci({ deck: d, fn: async () => null, anahtar: gaGercek, ist: IST.replace('var FQ_SOZ = 4,', 'var FQ_SOZ = 5,') }); assert.notEqual(C3.fqAnahtar(d), C1.fqAnahtar(d)); assert.equal(C3.fqKayitli(d), null, 'sözleşme sürümü');
  assert.equal(new RegExp('const PLAN_MODEL = "' + 'gemini-3.5-flash-lite'.replace(/\./g, '\\.') + '";').test(srv), true, 'FQ_MODEL sunucu kilidiyle aynı');
  const y = JSON.parse(JSON.stringify(d.sonqa)), C = kurIstemci({ deck: d, fn: async () => { throw new Error('çağrı yok'); }, anahtar: gaGercek });      /* yeni bellek: yalnız kayıtlı özet */
  for (const [m, sag, gecerli] of [['gemini-3.5-flash', 'gemini', false], ['gemini-2.5-pro', 'gemini', false], [null, 'gemini', false], ['gemini-3.5-flash-lite', 'gemini', true], ['llama-3.3-70b-versatile', 'groq', true]]) {
    d.sonqa = Object.assign({}, y, { model: m, saglayici: sag }); assert.equal(!!C.fqKayitli(d), gecerli, m + '/' + sag);
  }
  for (const bozuk of [null, 'x', [], { v: 2 }, Object.assign({}, y, { v: 2 }), Object.assign({}, y, { durum: 'hata' }), Object.assign({}, y, { bulgu: 'x' }), Object.assign({}, y, { h: 5 }), Object.assign({}, y, { h: 'ff:1' })]) {
    d.sonqa = bozuk; assert.equal(C.fqKayitli(d), null, JSON.stringify(bozuk).slice(0, 40)); assert.deepEqual(C.sonQaBulgu(d), []);
  }
  d.sonqa = Object.assign({}, y, { bulgu: [[99, 'AI_TITLE_MISMATCH', 'warning', null], [2, 'UYDURMA_KOD', 'warning', null], [2, 'AI_TITLE_MISMATCH', 'error', null], [2, 'AI_TITLE_MISMATCH', 'warning', null], 'x'] });
  assert.deepEqual(C.sonQaBulgu(d).map((z) => z.slide + z.code + z.severity), ['2AI_TITLE_MISMATCHwarning'], 'kayıt yeniden süzülür: menzil dışı asetat, bilinmeyen kod, error önemi atılır');
});
/* #77 I-02 (B05): son QA bittiğinde yalnız çizilmeyen kayıt alanı (iddia durumu, uyarı gerekçesi, fotoğraf arama izi) değiştiyse sonuç
   bayat sayılmaz ve özet kaydedilir; görünen metin değişirse bayat sayılır, özet yazılmaz, hangi girdinin değiştiği adıyla tutulur. */
test('I-02 son QA koşusu sırasında değişiklik: çizilmeyen alan bayatlatmaz (özet kalıcı); görünen metin bayatlatır, neden "metin"/"gorunum"', async () => {
  const sur = async (f) => { const S = sunucu(), d = desteK(), k = kopru(S, sahte(() => R_BULGU)); const C = kurIstemci({ deck: d, fn: async (a, b) => { const r = await k(a, b); f(d); return r; }, anahtar: gaGercek, h2c: true }); await C.sonQa(false); return { d, C }; };
  for (const [ad, f] of [['iddia durumu', (d) => { d.slides[1].els[1].iddia = [{ cid: 'c1', durum: 'bayat' }]; }], ['uyarı gerekçesi', (d) => { d.slides[1].els[1].warn = ['Gelir 1.200 TL [1]']; d.slides[1].els[1].why = { 'Gelir 1.200 TL [1]': 'x' }; }],
    ['fotoğraf izi', (d) => { d.slides[0].gorsel = { q: 'satış', entity: '', durum: 'miss:butce' }; d.slides[0].imgq = { q: 'satış', entity: '' }; }]]) {
    const { d, C } = await sur(f); assert.ok(d.sonqa, ad + ': özet kaydedilmeli'); assert.ok(C.fqTaze(d), ad + ': sonuç taze'); assert.ok(!C.fqTaze(d).bayat, ad);
  }
  const { d, C } = await sur((x) => { x.slides[1].els[1].text = 'Gelir 1.300 TL [1]'; });
  assert.equal(d.sonqa, undefined, 'görünen değişiklikte özet yazılmaz'); assert.equal(C.fqTaze(d), null);
  const kalan = gaGercek(d); d.slides[1].els[1].text = 'Gelir 1.200 TL [1]'; assert.notEqual(gaGercek(d), kalan, 'metin görünüm izinde');
  /* mutasyon: çizilmeyen alanlar yeniden ize girerse iddia değişikliği görünümü değiştirir */
  const gaM = new Function('arr', 'var fontYedek = 0;' + cut(ink, '  var gorselAnahtar = function', '  var gorselTaze = ').replace("iddia: 1, ", '') + ';return gorselAnahtar;')(arr);
  const m = desteK(), a = gaM(m); m.slides[1].els[1].iddia = [{ cid: 'c1' }]; assert.notEqual(gaM(m), a, 'mutant öldürülmeli');
  assert.match(IST, /sonuc\.bayat = fqFark\(p0, fqParca\(d\)\)/); assert.match(IST, /var a = fqAnahtar\(d\);/);
});

/* ========================================================================== R3-05 (#74-R3): kalıcılık ve güvenlik
   Anahtar kapsamı ⊇ modele giden girdi (gövde değişirse anahtar değişir); aynı içerik yeniden çağırmaz; özet yanlış desteye,
   başka kullanıcıya, paylaşım görüntüsüne ya da inceleme bağlantısına geçmez. Şema değişmedi. */
/* gerçek gvYazi (tablo başlık/hücre, grafik başlık/birim/etiket; grafik DEĞERİ metne girmez, yalnız görüntüde) */
const gvYaziG = new Function('arr', ink.match(/  var bvEtiket = function[^\n]*/)[0] + cut(ink, '  var gvYazi = function', '  var gvIcerik = ') + ';return gvYazi;')(arr);
const desteR5 = () => { const d = desteK(); d.slides[2].els[1] = { id: 'e5', type: 'table', table: { headers: ['Yıl', 'Gelir'], rows: [['2024', '1.200']] } }; d.slides[2].els[0].chart.title = 'Gelir'; return d; };
const r5Govde = async (d, dil, ist) => {
  let b = null; const C = kurIstemci({ deck: d, fn: async (ad, x) => { b = JSON.parse(JSON.stringify(x)); return null; }, anahtar: gaGercek, gvYazi: gvYaziG, dil, ist });
  await C.sonQa(true); assert.ok(b, 'gövde'); delete b.h; delete b.did; delete b.yeniden; return { g: JSON.stringify(b), h: C.fqAnahtar(d) };
};
const R5_EK = [
  ['asetat başlığı', (d) => { d.slides[1].els[0].text = 'Satış 2025'; }],
  ['kaynak kimliği', (d) => { d.kaynaklar[0].sid = 'w9'; }],
  ['kaynak çıkarıldı', (d) => { d.kaynaklar = []; }],
  ['istenen bölüm çıkarıldı', (d) => { d.butunluk.talep = []; }],
  ['grafik etiketi', (d) => { d.slides[2].els[0].chart.labels[0] = '2022'; }],
  ['tablo başlığı', (d) => { d.slides[2].els[1].table.headers[1] = 'Ciro'; }],
  ['tablo hücresi (gerçek biçim)', (d) => { d.slides[2].els[1].table.rows[0][1] = '1.250'; }],
  ['grafik başlığı', (d) => { d.slides[2].els[0].chart.title = 'Ciro'; }],
];
const r5Ihlal = async (ist) => {
  const d0 = desteR5(), t0 = await r5Govde(d0, 'tr', ist), ihlal = [], ozel = [];
  for (const [ad, f] of DEGISIM.filter((x) => x[2] !== null && x[0] !== 'tablo hücresi').map((x) => [x[0], x[1]]).concat(R5_EK)) {
    const d = JSON.parse(JSON.stringify(d0)); f(d); const t = await r5Govde(d, 'tr', ist);
    if (t.g !== t0.g && t.h === t0.h) ihlal.push(ad);      /* modele giden girdi değişti, anahtar aynı kaldı → bayat özet kullanılırdı */
    if (t.g === t0.g && t.h !== t0.h) ozel.push(ad);       /* yalnız görüntüye giden değişiklik (yerleşim, şablon, alt bilgi) */
  }
  const te = await r5Govde(d0, 'en', ist); if (te.g !== t0.g && te.h === t0.h) ihlal.push('arayüz dili');
  return { ihlal, ozel };
};
test('R3-05a anahtar kapsamı ⊇ QA girdisi: başlık/dil/kaynak/bölüm/grafik/tablo dahil gövdedeki her değişiklik anahtarı değiştirir; mutasyon (K anahtardan çıkarıldı) yakalanır', async () => {
  const r = await r5Ihlal();
  assert.deepEqual(r.ihlal, [], 'gövde değişti, anahtar aynı: ' + r.ihlal.join(', '));
  assert.deepEqual(r.ozel.sort(), ['asetat kimliği', 'başlık (şablonlu deste: alt bilgide çizilir)', 'deste dili (şablonlu: alt bilgi büyük harfi)', 'grafik değeri', 'yerleşim (düzen)', 'yerleşim (konum)', 'şablon'].sort(), 'görüntü yolu: metin gövdesi aynı, görüntü (ya da yalnız anahtar) değişir → anahtar yine değişir (daha sıkı, güvenli)');
  const MUT = IST.replace('JSON.stringify([g.K, g.I, g.A, g.N, g.kesik, FQ_KIP, gqDil(), FQ_SOZ, ad])', 'JSON.stringify([g.I, g.A, g.N, g.kesik, FQ_KIP, gqDil(), FQ_SOZ, ad])'); assert.notEqual(MUT, IST);
  const m = await r5Ihlal(MUT); assert.ok(m.ihlal.includes('kaynak parçası (gönderilen ilk 3)') && m.ihlal.includes('yeni kaynak'), 'mutasyon yakalanmalı: ' + m.ihlal.join(', '));      /* #74-R5: sid atıf haritasıyla (A[].atif) de anahtarda; yalnız K'de olan parça/kaynak yakalanır */
  const MUT2 = IST.replace('JSON.stringify([g.K, g.I, g.A, g.N, g.kesik, FQ_KIP, gqDil(), FQ_SOZ, ad])', 'JSON.stringify([g.K, g.I, g.A, g.N, g.kesik, FQ_KIP, FQ_SOZ, ad])'); const dz = desteR5(); dz.butunluk.talep = [];      /* istenen bölüm yoksa dil yalnız gqDil ile anahtara girer */
  const z1 = await r5Govde(dz, 'tr', MUT2), z2 = await r5Govde(dz, 'en', MUT2), z3 = await r5Govde(dz, 'en');
  assert.notEqual(z1.g, z2.g); assert.equal(z1.h, z2.h, 'mutasyon: dil anahtardan çıkınca bayat özet kullanılırdı'); assert.notEqual(z3.h, z1.h, 'gerçek kod: dil anahtarda');
});
test('R3-05b aynı içerik yeniden çağırmaz: kayıt → JSON gidiş-dönüş → yeni bellek; otomatik koşu 0 çağrı, bulgular aynı; ikinci otomatik tetik de 0', async () => {
  const S = sunucu(), d0 = desteK(), C0 = kurIstemci({ deck: d0, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: gaGercek }); await C0.sonQa(false);
  const b0 = imzaB(C0, d0), d = JSON.parse(JSON.stringify(d0)), say = { n: 0 }, C = kurIstemci({ deck: d, fn: async () => { say.n++; return null; }, anahtar: gaGercek, h2c: true });
  const oto = async () => { const st = global.setTimeout; global.setTimeout = (g) => { g(); return 0; }; try { C.fqOtomatik(d); } finally { global.setTimeout = st; } await new Promise((r) => setTimeout(r, 30)); };
  assert.ok(C.fqKayitli(d)); assert.deepEqual(imzaB(C, d), b0); await oto(); await oto(); assert.equal(say.n, 0);
  /* sunucu tarafı ikinci savunma: aynı kullanıcı + did + h ile yeniden olmayan koşu modele gitmez */
  const f = sahte(() => R_BULGU), g = { action: 'final_qa', v: 1, did: 'deste-74', h: 'abc123:10', yeniden: false, dil: 'tr', asetatlar: [{ i: 1, tur: 'cover', baslik: 'A', metin: 'A' }], kaynaklar: [], istenen: [] };
  const r1 = await S.sonQaIsle(JSON.parse(JSON.stringify(g)), 'u7', ortam(f)), r2 = await S.sonQaIsle(JSON.parse(JSON.stringify(g)), 'u7', ortam(f));
  assert.notEqual(r1.yanit.durum, 'yapildi'); assert.equal(r2.yanit.durum, 'yapildi'); assert.equal(f.n.gemini, 1);
});
test('R3-05c yanlış deste ve başka kullanıcı: özet başka içeriğe geçmez; içerik kopyası (farklı id) aynı özeti kullanır; sunucu sayacı kullanıcı + deste başına', async () => {
  const S = sunucu(), dA = desteK(), CA = kurIstemci({ deck: dA, fn: kopru(S, sahte(() => R_BULGU)), h2c: true, anahtar: gaGercek }); await CA.sonQa(false); assert.ok(CA.fqKayitli(dA));
  const dB = desteK(); dB.id = 'deste-B'; dB.slides[1].els[1].text = 'Gider 800 TL [1]'; dB.sonqa = JSON.parse(JSON.stringify(dA.sonqa));      /* yanlış desteye taşınmış özet */
  const CB = kurIstemci({ deck: dB, fn: async () => null, anahtar: gaGercek }); assert.equal(CB.fqKayitli(dB), null); assert.deepEqual(CB.sonQaBulgu(dB), []);
  const dK = JSON.parse(JSON.stringify(dA)); dK.id = 'kopya-9';      /* aynı içerik: modelin gördüğü girdi birebir aynı → bulgu da aynı (bilinçli; deste kimliği anahtarda değil) */
  const CK = kurIstemci({ deck: dK, fn: async () => null, anahtar: gaGercek }); assert.deepEqual(imzaB(CK, dK), imzaB(CA, dA));
  const f = sahte(() => R_BULGU), g = { action: 'final_qa', v: 1, did: 'deste-74', h: 'abc123:10', yeniden: false, dil: 'tr', asetatlar: [{ i: 1, tur: 'cover', baslik: 'A', metin: 'A' }], kaynaklar: [], istenen: [] };
  const S2 = sunucu(); assert.notEqual((await S2.sonQaIsle(JSON.parse(JSON.stringify(g)), 'u1', ortam(f))).yanit.durum, 'yapildi');
  assert.notEqual((await S2.sonQaIsle(JSON.parse(JSON.stringify(g)), 'u2', ortam(f))).yanit.durum, 'yapildi', 'başka kullanıcı: u1 koşusu u2yi engellemez');
  assert.notEqual((await S2.sonQaIsle(Object.assign(JSON.parse(JSON.stringify(g)), { did: 'deste-X' }), 'u1', ortam(f))).yanit.durum, 'yapildi', 'başka deste');
  assert.equal((await S2.sonQaIsle(JSON.parse(JSON.stringify(g)), 'u1', ortam(f))).yanit.durum, 'yapildi'); assert.equal(f.n.gemini, 3);
});
test('R3-05d özet sızmaz: paylaşım görüntüsü, inceleme sürümü, içerik raporu kopyası sonqa taşımaz; okuma yalnız sahibin kendi satırından', () => {
  const PAY = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261128b_sunum_inceleme.sql'), 'utf8').replace(/\r\n/g, '\n');
  const gsp = PAY.slice(PAY.lastIndexOf('create or replace function public.get_shared_presentation')).split('$;')[0];
  assert.match(gsp, /jsonb_build_object\('title', p\.title, 'language', p\.language, 'shared_at', p\.shared_at, 'slides', coalesce\(p\.share_snapshot -> 'slides'/); assert.doesNotMatch(gsp, /quality_report|sonqa/);
  const ro = PAY.slice(PAY.indexOf('create or replace function public.review_open')).split('$;')[0]; assert.doesNotMatch(ro, /quality_report|sonqa/); assert.match(ro, /v\.snapshot/);
  assert.match(ink, /var svDeste = function \(d\) \{ return \{ title: d\.title \|\| '', lang: d\.lang \|\| 'tr', slides: JSON\.parse\(JSON\.stringify\(d\.slides, kaliciJSON\)\), tema: d\.tema \? d\.tema\.def : null, marka: d\.marka \|\| null, kitle: d\.kitle \|\| null, kaynaklar: [^}]*\}; \};/, 'sürüm görüntüsü sonqa içermez');
  assert.doesNotMatch(cut(ink, '  var snapKur = function', '  var '), /sonqa/, 'paylaşım görüntüsü');
  assert.match(ink, /k !== 'gorsel' && k !== 'sonqa'\) r\[k\] = q\[k\];/, 'teknikRapor içerik kopyası');
  assert.match(ink, /var fk = typeof fqKayitli === 'function' \? fqKayitli\(d\) : null; if \(fk\) row\.quality_report\.sonqa = fk\.y;/, 'yazım yalnız geçerli özet');
  assert.match(ink, /if \(qq && qq\.sonqa && typeof qq\.sonqa === 'object' && !Array\.isArray\(qq\.sonqa\)\) d\.sonqa = qq\.sonqa;/, 'okuma: kendi satırı, kullanım fqKayitli');
});

/* ========================================================================== R3-04 (#74-R3): #11 metrik kimliği · #25 matris · #03 not
   Davranış fixture'ı tests/fixtures/r3-metrik-kimligi.json (taban: gerçek V1 benchmark #11 destesi). Kural genel: kullanıcı
   hunisinin ara aşama paydalı oranı, kaynağın oturum/ziyaret paydalı genel metrik adıyla ve paydası söylenmeden yazılırsa
   METRIC_SOURCE_MISMATCH (warning). Fixture'ın geçmesi gerçek yeni üretimin başarısı değildir. */
const V1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/benchmark-v1-qa.json'), 'utf8'));
const MK = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/r3-metrik-kimligi.json'), 'utf8'));
const mkKur = (govde) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde + ';return {' + ['saTalep', 'bvKur'].concat(FNS).join(',') + '};')(
  arr, ICERIK, titleOf, chartVals, () => ({}), 960, 540, TEKNIK, () => ({ durum: 'passed', bulgu: [] }), () => null, () => 'k', {});
const mkDeste = (v, KK) => {
  KK = KK || K; const T = MK.taban, X = V1[T.anahtar], d = kopya(X.deste), s = d.slides[T.asetat - 1];
  let bulundu = 0;
  if (v.satir) s.els.forEach((e) => { if (typeof e.text === 'string' && e.text.indexOf(T.satir) >= 0) { e.text = e.text.replace(T.satir, v.satir); bulundu++; } });
  else s.els.forEach((e) => { if (typeof e.text === 'string' && e.text.indexOf(T.satir) >= 0) bulundu++; });
  assert.equal(bulundu, 1, 'taban satır asetat ' + T.asetat + ' içinde bir kez');
  if (v.kaynak === 'bos') d.kaynaklar = [];
  if (v.kaynak === 'yok') arr(d.kaynaklar).forEach((k) => arr(k.parca).forEach((p) => { p.metin = p.metin.replace(/oturum|ziyaret|session|visit|÷/gi, 'kayıt'); }));
  d.butunluk = Object.assign({}, d.butunluk, KK.bvKur(X.not));
  if (v.kunye === 'adsiz') delete d.butunluk.huniAd;
  return d;
};
const mkVar = (b) => b.filter((z) => z.code === 'METRIC_SOURCE_MISMATCH' && z.slide === MK.taban.asetat);
MK.vakalar.forEach((v) => test('R3-04 #11 ' + v.ad + ' → ' + (v.beklenen ? 'METRIC_SOURCE_MISMATCH' : 'bulgu yok'), () => {
  const b = denetle(mkDeste(v)), m = mkVar(b);
  assert.equal(m.length, v.beklenen ? 1 : 0, kodlar(b, true).join(' ') + ' | ' + m.map((z) => z.why).join(' / '));
  if (v.beklenen) { assert.equal(m[0].severity, 'warning', 'P1: yayın kapısında needs_review, P0 değil'); assert.ok(m[0].el, 'öğe kimliği'); assert.match(m[0].why, /ara aşama paydası.*oturum\/ziyaret/); }
}));
test('R3-04 #11 gerçek V1 destesinin tam bulgu kümesi: önceki SYNTHETIC_CITED korunur, payda uyuşmazlığı eklenir; Gemini fixture #11 değişmez', () => {
  const b = denetle(mkDeste({ satir: null }));
  assert.deepEqual(kodlar(b).sort(), ['METRIC_SOURCE_MISMATCH@5', 'SYNTHETIC_CITED@5', 'SYNTHETIC_CITED@6']);
  const m = mkVar(b)[0], s5 = V1['11'].deste.slides[4];
  assert.ok(s5.els.some((e) => e.id === m.el), 'bulgu asetat 5\'in kendi öğesini gösterir');
  assert.equal(kodlar(denetle(deste('11'))).filter((x) => /^METRIC_SOURCE/.test(x)).length, 0, 'adlandırılmış aşama oranları (Sepetten %60) bulgu değil');
});
test('R3-04 #11 künye: aşama adları notun sayılarının ardındaki sözcüklerden (TR/EN); notun metni saklanmaz', () => {
  const b = K.bvKur(V1['11'].not);
  assert.deepEqual(b.huni, [100000, 62000, 8500, 5100, 3600]);
  assert.deepEqual(b.huniAd.map((a) => a[0]), ['oturu', 'urun', 'sepet', 'odeme', 'satin']);
  const en = K.bvKur('Explain the conversion funnel with this fictional data: 100000 sessions, 62000 product views, 8500 add to cart, 5100 checkouts and 3600 purchases.'      /* virgüllü binlik (100,000) notta vtSayi kuralıyla ondalık okunuyor: R3 kapsamı dışı açık, raporda */);
  assert.deepEqual(en.huniAd.map((a) => a[0]), ['sessi', 'produ', 'add', 'check', 'purch']);
  assert.ok(!JSON.stringify(b).includes('yönetim ekibine'), 'not metni künyeye girmez');
});
test('R3-04 #11 mutasyon: kural kaldırılırsa P1 yakalanmaz, öteki kurallar aynı kalır', () => {
  const M = mkKur(GOVDE.replace('var MF_GENEL_AD = /', 'var MF_GENEL_AD = /(?!)/; var MF_GENEL_AD_ESKI = /'));
  const dn = (d) => { const b = []; FNS.forEach((f) => M[f](d, b)); return b; };
  const b = dn(mkDeste({ satir: null }, M));
  assert.equal(mkVar(b).length, 0); assert.deepEqual(kodlar(b).sort(), ['SYNTHETIC_CITED@5', 'SYNTHETIC_CITED@6']);
});
test('R3-04 #11 mevcut benchmark-v1 desteleri: yeni kural başka destede METRIC_SOURCE_MISMATCH üretmez (18\'in HS_PAYDA bulgusu korunur)', () => {
  const fx = (k) => { const X = V1[k], d = kopya(X.deste); d.butunluk = Object.assign({}, d.butunluk, K.bvKur(X.not)); return kodlar(denetle(d)).filter((x) => /^METRIC_SOURCE/.test(x)); };
  const o = {}; Object.keys(V1).filter((k) => V1[k] && V1[k].deste).forEach((k) => { o[k] = fx(k); });
  assert.deepEqual(o, { 11: ['METRIC_SOURCE_MISMATCH@5'], 14: [], 16: [], 18: ['METRIC_SOURCE_MISMATCH@4'], 19: [], 22: [], '01': [], '03': [], '08': [], '09': [] });
});
test('R3-04 #25 boş karar matrisi: bulgu doğru asetat ve tablonun kendi öğe kimliğiyle; doluysa yok', () => {
  const d = deste('25'), f = denetle(d).filter((z) => z.code === 'MATRIX_CELLS_EMPTY');
  assert.equal(f.length, 1); assert.equal(f[0].slide, 6);
  const tb = d.slides[5].els.find((e) => e.type === 'table'); assert.equal(f[0].el, tb.id, 'el = asetat 6 tablosu');
  assert.ok(!d.slides.some((s, i) => i !== 5 && s.els.some((e) => e.id === f[0].el)));
  const d2 = deste('25', (x) => { x.slides[5].els.forEach((e) => { if (e.type === 'table') e.table.rows.forEach((r) => r.forEach((c, j) => { if (j && j % 2) r[j] = 'yüksek'; })); }); });
  const k = arr(d2.slides[5].els.find((e) => e.type === 'table').table.rows).map((r) => r.slice(1)).flat(), bos = k.filter((c) => /^\s*(?:[-?‑]*|n\/?a)\s*$/i.test(c)).length;
  assert.equal(denetle(d2).some((z) => z.code === 'MATRIX_CELLS_EMPTY'), bos * 2 >= k.length, 'yarıdan azı boşsa bulgu yok');
});
test('R3-04 #03 türetilmiş değer kökeni ve not kapsamı: türetilen atıflı değerler SYNTHETIC_CITED, satıcı ağzı notu NOTES_UNSUPPORTED_CLAIM; karşı örnekler temiz', () => {
  const b = denetle(deste('03'));
  const sc = b.filter((z) => z.code === 'SYNTHETIC_CITED');
  assert.deepEqual(sc.map((z) => z.slide + ':' + /türetilen/.test(z.why)), ['7:false', '5:true', '8:true'], 'girdi değeri (1.100.000) kullanıcı, 4.660.000 ve 2,6 türetilmiş');
  const n = b.filter((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM'); assert.equal(n.length, 1); assert.equal(n[0].slide, 7); assert.match(n[0].why, /telefonla|ekibimiz/);
  /* karşı örnek: satıcı cümlesi çıkınca not temiz; türetilmiş değeri anan not (2,6 yıl) bulgu değil */
  const d2 = deste('03', (x) => { x.slides[6].notes = x.slides[6].notes.replace(/Örneğin, telefonla[^.]*\./, ''); x.slides[7].notes += ' Basit geri ödeme yaklaşık 2,6 yıl.'; });
  assert.ok(!denetle(d2).some((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM'), kodlar(denetle(d2), true).join(' '));
  /* karşı örnek: atıfsız türetilmiş değer SYNTHETIC_CITED değil */
  const d3 = deste('03', (x) => { x.slides[7].els.forEach((e) => { if (typeof e.text === 'string') e.text = e.text.replace(' [2, 3]', ''); }); });
  assert.ok(!denetle(d3).some((z) => z.code === 'SYNTHETIC_CITED' && z.slide === 8));
  /* pozitif: dayanaksız yeni sayı içeren örnek notu yakalanır */
  const d4 = deste('03', (x) => { x.slides[5].notes += ' Örneğin, benzer bir tesis 5 yılda 31.000.000 TL kazandırdı.'; });
  assert.ok(denetle(d4).some((z) => z.code === 'NOTES_UNSUPPORTED_CLAIM' && z.slide === 6));
});

/* ========================================================================== V. #74-R5 (R5-04) görsel QA kapsamı */
const vDeste = (n) => ({ id: 'deste-v4', slides: Array.from({ length: n }, (_, i) => ({ id: 'a' + (i + 1), lay: i ? 'content' : 'cover', els: [{ text: 'Bölüm ' + (i + 1) }, { text: 'Depo bakımı ' + (i + 1) + '. adım' }] })), kaynaklar: [] });
const V_IMG = jpeg(768, 432, 200000);      /* ≈ 267 KB base64: 7 tanesi FQ_TOPLAM (1,9 MB) içinde, 8.si bütçe dışı */
const vCek = async (s) => (s.id === 'a2' ? { atla: 'gorsel' } : { img: V_IMG });
const V_BULGU = { v: 1, bulgular: [
  { code: 'AI_OVERLAP', severity: 'warning', slide: 3, evidence: 'üst üste', confidence: 0.8, explanation: 'Öğeler çakışıyor.' },
  { code: 'AI_OVERLAP', severity: 'warning', slide: 2, evidence: 'uydurma', confidence: 0.8, explanation: 'Görüntüsü gitmemiş asetat.' },
  { code: 'AI_LOW_CONTRAST', severity: 'warning', slide: 10, evidence: 'uydurma', confidence: 0.8, explanation: 'Bütçe dışı asetat.' },
  { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 10, evidence: 'Bölüm 10', confidence: 0.8, explanation: 'Başlık metinle uyuşmuyor.' }], kapsam: [] };
test('V1 R5-04 karma görsel kapsam: alınan/bütçe/foto/tavan asetat başına; görüntü kodu yalnız görüntüsü giden asetatta (sunucu + istemci ayrı ayrı); asetat–görüntü eşleşmesi', async () => {
  const S = sunucu(), f = sahte(() => V_BULGU), d = vDeste(16), fnx = kopru(S, f), C = kurIstemci({ deck: d, fn: fnx, h2c: true, cek: vCek });
  await C.sonQa(false);
  const g = fnx.son, gorselli = g.asetatlar.filter((x) => x.img).map((x) => x.i);
  assert.equal(g.asetatlar.length, 15, 'FQ_TAVAN (#78: deste üst sınırı)'); assert.deepEqual(gorselli, [1, 3, 4, 5, 6, 7, 8], 'bütçe sırayla dolar; fotoğrafı açılmayan asetat görüntüsüz');
  const r = C.fqTaze(d); assert.equal(r.durum, 'tamam');
  assert.deepEqual(r.gk.asetat, { 1: 'alindi', 2: 'foto', 3: 'alindi', 4: 'alindi', 5: 'alindi', 6: 'alindi', 7: 'alindi', 8: 'alindi', 9: 'butce', 10: 'butce', 11: 'butce', 12: 'butce', 13: 'butce', 14: 'butce', 15: 'butce', 16: 'tavan' });
  assert.deepEqual(r.gk.say, { alindi: 7, foto: 1, butce: 7, tavan: 1 }); assert.equal(r.gk.eksik, 9);
  /* Gemini isteği: her görüntünün önündeki etiket o görüntünün asetatı; manifestte image bayrağı aynı küme */
  const gm = f.govde.find((x) => x.tur === 'gemini').g, P = gm.contents[0].parts, man = JSON.parse(P[0].text.replace(/^MANIFEST \(data\): /, ''));
  const etiket = []; P.forEach((p, k) => { if (p.inlineData) etiket.push(+/^Slide (\d+) · /.exec(P[k - 1].text)[1]); });
  assert.deepEqual(etiket, gorselli, 'görüntü ↔ asetat numarası'); assert.deepEqual(man.slides.filter((x) => x.image).map((x) => x.slide), gorselli, 'manifest image bayrağı');
  assert.ok(man.slides.every((x) => typeof x.image === 'boolean'));
  assert.match(gm.systemInstruction.parts[0].text, /Image-only codes \(AI_IMAGE_IRRELEVANT, AI_TEXT_OVERFLOW, AI_OVERLAP, AI_LOW_CONTRAST, AI_WEAK_HIERARCHY, AI_REFS_UNREADABLE\) are allowed ONLY/);
  assert.match(gm.systemInstruction.parts[0].text, /Never verify facts, numbers or sources from what an image shows/);
  assert.deepEqual(C.sonQaBulgu(d).map((z) => z.code + '@' + z.slide).sort(), ['AI_OVERLAP@3', 'AI_TITLE_MISMATCH@10'], 'uydurma görüntü kodları düştü, metin kodu kaldı');
  const h = C.sonQaBolum(); assert.match(h, /data-fq-gk="9">9 asetat görüntüsüz denetlendi/);
  assert.deepEqual(d.sonqa.gk, { alindi: 7, foto: 1, butce: 7, tavan: 1 }, 'kalıcı özette yalnız sayı'); assert.ok(!/base64|\/9j/.test(JSON.stringify(d.sonqa)));
  /* istemci aynası sunucudan bağımsız: sunucu kontrolü atlanmış gibi ham yanıt doğrudan istemciye */
  const A = [{ i: 1, img: 'x' }, { i: 2 }], ham = { durum: 'tamam', son_qa: { v: 1, saglayici: 'gemini', metinYalniz: false, bulgular: [
    { code: 'AI_OVERLAP', severity: 'warning', slide: 2, confidence: 0.8 }, { code: 'AI_OVERLAP', severity: 'warning', slide: 1, confidence: 0.8 }, { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, confidence: 0.8 }], kapsam: [] } };
  const o = C.fqDogrula(ham, A, [], [], []); assert.deepEqual(o.bulgu.map((z) => z.code + '@' + z.slide), ['AI_OVERLAP@1', 'AI_TITLE_MISMATCH@2']); assert.equal(o.red, 1);
  const o2 = C.fqDogrula(Object.assign({}, ham, { son_qa: Object.assign({}, ham.son_qa, { bulgular: [{ code: 'AI_LOW_CONTRAST', severity: 'info', slide: null, confidence: 0.5 }] }) }), [{ i: 1 }], [], [], []);
  assert.equal(o2.bulgu.length, 0, 'hiç görüntü yokken deste geneli görüntü kodu da düşer');
});
test('V2 R5-04 sunucu: FQ_GORUNTU = FQ_KODLAR − FQ_METIN = istemci listesi; reddin nedeni "gorselsiz"; Groq küçültülmüş manifesti image:false; mutasyon yakalanır', () => {
  const S = sunucu(); assert.deepEqual(S.FQ_GORUNTU, S.FQ_KODLAR.filter((c) => !S.FQ_METIN.includes(c)));
  const ist = JSON.parse(/var FQ_GORUNTU = (\[[^\]]+\]);/.exec(ink)[1].replace(/'/g, '"')); assert.deepEqual(ist, S.FQ_GORUNTU, 'istemci kopyası');
  const C = kurIstemci({ deck: ornekDeste(), fn: async () => null }); ist.forEach((c) => assert.ok(Object.prototype.hasOwnProperty.call(C.SON_QA, c), c));
  const istek = { v: 2, kip: 'kor', bilinen: [], kaynaklar: [], istenen: [], kesik: [], asetatlar: [{ i: 1, tur: 'content', baslik: 'A', metin: 'a', b64: 'QUJD' }, { i: 2, tur: 'content', baslik: 'B', metin: 'b', b64: null }] };
  const yanit = JSON.stringify({ v: 1, bulgular: [{ code: 'AI_OVERLAP', severity: 'warning', slide: 2, confidence: 0.8, explanation: 'x' }, { code: 'AI_OVERLAP', severity: 'warning', slide: 1, confidence: 0.8, explanation: 'x' }] });
  const v = S.fqDogrula(istek, yanit, false); assert.deepEqual(v.bulgu.map((z) => z.slide), [1]); assert.equal(v.redNeden.gorselsiz, 1); assert.deepEqual(v.ham, ['AI_OVERLAP@2', 'AI_OVERLAP@1'], 'ham kod gözlemde kalır');
  assert.equal(S.fqDogrula(istek, yanit, true).redNeden.kod, 2, 'görüntüsüz koşuda kod listesi zaten dar');
  const m = JSON.parse(S.fqManifest(istek)); assert.deepEqual(m.slides.map((x) => x.image), [true, false]);
  assert.deepEqual(JSON.parse(S.fqManifest(istek, 400)).slides.map((x) => x.image), [false, false], 'Groq yedeği görüntü görmez');
  assert.equal(JSON.parse(S.fqManifest(Object.assign({}, istek, { v: 1 }))).slides[0].image, undefined, 'eski sözleşme gövdesi değişmedi');
  assert.ok(!/Image-only codes/.test(S.FQ_SISTEM('tr', true, 2, 'kor')) && !/Image-only codes/.test(S.FQ_SISTEM('tr', false, 1)));
  const MUT = SRV_JS.replace(/\n *if \(FQ_GORUNTU\.includes\(code\)[^\n]*\n(?: *ret\("gorselsiz"\);\n *continue;\n *\}[^\n]*\n)/, '\n'); assert.notEqual(MUT, SRV_JS, 'mutasyon uygulanmadı');
  const SM = new Function(DILIM.map((n) => sliceDeclaration(MUT, n)).join('\n\n') + '\nreturn { fqDogrula };')();
  assert.deepEqual(SM.fqDogrula(istek, yanit, false).bulgu.map((z) => z.slide), [2, 1], 'mutasyon: görüntüsüz asetata görüntü kodu sızar (V2 bunu yakalar)');
});
test('V3 R5-04 çift görüntü gönderimi yok: Phase 5 yalnız düğmeyle, son denetim sürerken BEKLER (sessizce yutulmaz, aynı anda gönderim yok); son denetim Phase 5 sürerken başlamaz', () => {
  assert.equal((ink.match(/\bgorselQA\(\)/g) || []).length, 1, 'tek çağrı yeri (data-gq-run)'); assert.match(ink, /data-gq-run'\)\) \{ gorselQA\(\); return; \}/);
  const gq = ink.slice(ink.indexOf('var gorselQA = async function () {'), ink.indexOf('await yaziHazirSoz();', ink.indexOf('var gorselQA = async function () {')));
  assert.match(gq, /gorselKos = \{ d: d,[^\n]*\n[^\n]*\n {4}for \(var fqBek = Date\.now\(\); typeof fqKos !== 'undefined' && fqKos && Date\.now\(\) - fqBek < 95000;\) await new Promise/, 'görsel denetim son denetimi gorselKos kurulduktan SONRA ve göndermeden ÖNCE bekler');
  assert.ok(!/fqKos\) \|\| !d/.test(gq), 'son denetim sürerken sessiz dönüş yok (sunum-gorsel-qa V15–V20)');
  assert.match(ink, /var sonQa = async function \(yeniden, kip\) \{\n {4}var d = deck; if \(fqKos \|\| gorselKos \|\|/);
});

test('W1 R5-05 gözlem satırı: ham kod ↔ doğrulama sonrası kod, red nedenleri, kapsam/görüntü/kesik sayıları, ham yanıt özeti; içerik, görüntü, anahtar yok', async () => {
  const S = sunucu(), ham = { v: 1, bulgular: [
    { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'Başlık 2024', confidence: 0.8, explanation: 'Başlık dönemi metinle uyuşmuyor.' },
    { code: 'AI_OVERLAP', severity: 'warning', slide: 3, evidence: 'Özet', confidence: 0.8, explanation: 'Görüntüsüz asetat.' },
    { code: 'AI_TITLE_MISMATCH', severity: 'error', slide: 1, evidence: 'Kapak', confidence: 0.9, explanation: 'P0 denemesi.' },
    { code: 'AI_YENI_KOD', severity: 'warning', slide: 1, evidence: 'Konu', confidence: 0.9, explanation: 'Bilinmeyen kod.' }],
    kapsam: [{ bolum: 'sınırlılıklar', durum: 'missing', slide: null, confidence: 0.7 }], profil: 'veri' };
  const f = sahte(() => ham), r = await S.sonQaIsle(istekGovde({ v: 2, kip: 'kor', bilinen: [], kesik: ['text:2'] }), 'u-w1', ortam(f));
  assert.equal(r.yanit.durum, 'tamam'); const g = r.log.find((x) => x.ev === 'son_qa');
  assert.deepEqual(g.ham_kod, ['AI_TITLE_MISMATCH@2', 'AI_OVERLAP@3', 'AI_TITLE_MISMATCH@1', 'AI_YENI_KOD@1'], 'ham: modelin döndürdüğü her bulgu');
  assert.deepEqual(g.kod, ['AI_TITLE_MISMATCH@2'], 'sonra: doğrulamadan geçen');
  assert.equal(g.red, 3); assert.equal(g.p0Red, 1); assert.equal(g.redNeden.gorselsiz, 1); assert.ok(g.redNeden.kod >= 1, JSON.stringify(g.redNeden));
  assert.deepEqual(g.kapsam, { missing: 1 }); assert.equal(g.gorselli, 2); assert.equal(g.asetat, 3); assert.equal(g.kesik, 1); assert.equal(g.soz, 2); assert.equal(g.kip, 'kor');
  assert.equal(g.saglayici, 'gemini'); assert.equal(g.model, 'gemini-3.5-flash-lite'); assert.ok(g.surum); assert.ok(g.tok && g.tok.top > 0); assert.equal(typeof g.ms, 'number');
  assert.equal(g.yeniden_deneme, 0); assert.equal(g.yedek, 0); assert.match(g.ham_h, /^[0-9a-f]{16}$/);
  const h2 = (await S.sonQaIsle(istekGovde({ v: 2, kip: 'kor', bilinen: [], kesik: [], did: 'deste-w1b' }), 'u-w1b', ortam(sahte(() => ham)))).log.find((x) => x.ev === 'son_qa').ham_h;
  assert.equal(h2, g.ham_h, 'aynı ham yanıt → aynı özet (içeriksiz karşılaştırma)');
  const J = JSON.stringify(r.log); assert.ok(!/Başlık|Kapak|Konu|Satış|Gelir|sınırlılık|Özet|P0 denemesi|data:image|base64|\/9j/.test(J), 'günlükte içerik/görüntü yok');
  assert.ok(!J.includes(ANAHTAR) && !J.includes(GROQ), 'anahtar yok');
  const gk = r.log.find((x) => x.ev === 'ai'); assert.ok(!gk || !('metin' in gk), 'sağlayıcı satırında ham yanıt yok');
});

/* ---------- #74-R5 (R5-09) S: yeni konulu fixture'lar (#25/#11/#03 karşılıkları) ----------
   tests/fixtures/r5-{matris,huni,turev}.json: her vakanın deterministik bulgu kümesi birebir (karşı örnekler boş), aynı vakalarda
   modele giden yapılandırılmış girdi (fqGirdi: tablo null hücre + bos/hucre, niyet, huni aşamaları, atıf → sid, not) ve mutasyonlar.
   Orijinal benchmark fixture'ları değiştirilmedi; fixture başarısı gerçek üretim başarısı değildir. */
const R5 = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/' + f + '.json'), 'utf8'));
const R5F = { matris: R5('r5-matris'), huni: R5('r5-huni'), turev: R5('r5-turev') };
const r5Deste = (F, v, KK) => {
  const d = kopya(F.deste); let bulundu = 0;
  arr(v.yama).forEach((y) => d.slides.forEach((s) => { if (y.a && s.id === y.a) { s.notes = y.notes; bulundu++; } s.els.forEach((e) => { if (e.id === y.el) { e.text = y.text; bulundu++; } }); }));
  assert.equal(bulundu, arr(v.yama).length, v.ad + ': her yama bir kez uygulandı');
  if (v.doldur) d.slides.forEach((s) => s.els.forEach((e) => { if (e.type === 'table') e.table.rows.forEach((r) => r.forEach((c, j) => { if (j) r[j] = ['yüksek', 'orta', 'düşük'][j % 3]; })); }));
  d.butunluk = (KK || K).bvKur(F.notlar[v.not || 'taban']); return d;
};
const r5Denetle = (d, KK) => { const b = []; FNS.forEach((f) => (KK || K)[f](d, b)); return b; };
const r5Vaka = (F, ad) => F.vakalar.find((v) => v.ad.startsWith(ad));
const r5Girdi = (d, ist) => kurIstemci({ deck: d, ist }).fqGirdi(d);

test('S1 yeni konular: orijinal #25/#11/#03 konularından farklı; her vakanın deterministik bulgusu birebir beklenen (karşı örnekler boş); kod ailesi var', () => {
  const eski = Object.keys(FX).map((k) => FX[k].konu);
  const C = kurIstemci({ deck: ornekDeste() });
  for (const [ad, F] of Object.entries(R5F)) {
    assert.ok(F.konu && !eski.includes(F.konu) && F.deste.title === F.konu, ad + ' yeni konu');
    assert.ok(/kurgusal|sentetik/i.test(Object.values(F.notlar).join(' ')), ad + ' notu verinin kurgusal olduğunu söyler');
    assert.ok(F.vakalar.some((v) => !v.beklenen.length), ad + ' en az bir karşı örnek');
    F.vakalar.forEach((v) => {
      assert.deepEqual(kodlar(r5Denetle(r5Deste(F, v))).sort(), v.beklenen.slice().sort(), v.ad);
      /* #75 (§11.5): NOTES_UNSUPPORTED_CLAIM de aileli (bütünleşik kipte bilinen bulgu olarak gider); bütün beklenen kodların ailesi var */
      v.beklenen.forEach((k) => assert.ok(Object.prototype.hasOwnProperty.call(C.FQ_AILE, k.split('@')[0]), k + ' FQ_AILE eşlemesi'));
    });
  }
  assert.deepEqual([...new Set(R5F.huni.vakalar.flatMap((v) => v.beklenen))].sort(), ['METRIC_MISLABELED@3', 'METRIC_SOURCE_MISMATCH@2', 'REQUIRED_DATA_MISSING@2', 'SYNTHETIC_CITED@3'], '#11: eksik aşama, gelir adı, dış atıf, payda');
  assert.deepEqual([...new Set(R5F.turev.vakalar.flatMap((v) => v.beklenen))].sort(), ['CITATION_REF_MISSING@4', 'NOTES_UNSUPPORTED_CLAIM@4', 'SYNTHETIC_CITED@3'], '#03: türetim kökeni, not kapsamı, yanlış atıf');
});

test('S2 #25 matris: modele null hücreler + bos/hucre + niyet gider; dolu istek ↔ taslak istek ayrımı girdide ve deterministik bulguda aynı', () => {
  const F = R5F.matris;
  const gd = r5Girdi(r5Deste(F, r5Vaka(F, 'M1'))), tb = gd.A[2].veri.find((x) => x.t === 'tablo');
  assert.deepEqual(tb.basliklar, ['Ölçüt', 'Platform X', 'Platform Y', 'Platform Z']);
  assert.equal(tb.hucre, 12); assert.equal(tb.bos, 11, 'non-breaking hyphen ve uzun tire boş sayılır');
  assert.deepEqual(tb.satirlar[1], ['Erişilebilirlik', null, null, 'iyi'], 'boş hücre null, dolu hücre metin');
  assert.ok(gd.N.gerekli.includes('decision matrix with every cell filled in')); assert.equal(gd.N.sentetik, true);
  const gt = r5Girdi(r5Deste(F, r5Vaka(F, 'M2')));
  assert.ok(gt.N.gerekli.includes('blank / draft decision matrix: empty cells are accepted')); assert.ok(!gt.N.gerekli.includes('decision matrix with every cell filled in'));
  assert.deepEqual(gt.A[2].veri, gd.A[2].veri, 'görünen tablo aynı; fark yalnız niyette');
  const g3 = r5Girdi(r5Deste(F, r5Vaka(F, 'M3'))).A[2].veri.find((x) => x.t === 'tablo'); assert.equal(g3.bos, 0); assert.ok(g3.satirlar.every((r) => r.every((c) => c !== null)));
  F.vakalar.forEach((v) => assert.ok(r5Girdi(r5Deste(F, v)).N.gerekli.includes(v.niyet), v.ad + ' niyet'));
  /* asıl #25 notu "oluştur" der: taslak sayılmaz, MATRIX_CELLS_EMPTY korunur (R3-04 ile aynı) */
  assert.equal(K.bvKur(FX['25'].not).matris, 'dolu');
});

test('S3 #11 huni: aşamalar sırayla niyette, ham not gitmez; atıf → sid; not alanı; vakalar girdide görünür', () => {
  const F = R5F.huni, d0 = r5Deste(F, r5Vaka(F, 'H0')), g = r5Girdi(d0);
  assert.ok(g.N.gerekli.includes('funnel stages in order (author data): 50000 ziyaret → 21000 kurs sayfası → 6300 deneme dersi → 2100 ödeme sayfası → 1400 ücretli kayıt'));
  assert.ok(!JSON.stringify(g).includes('yönetim kuruluna anlat'), 'kullanıcının ham notu gitmez');
  assert.deepEqual(g.A[3].atif, [{ n: 1, sid: 'wr5huni01', metin: 'Kapalı hunide tek oturum içinde tamamlanmayan adımlar sayılmaz.' }]);
  assert.deepEqual(g.K, [{ sid: 'wr5huni01', parca: [F.deste.kaynaklar[0].parca[0].metin] }], 'kaynak parçası (payda tanımı) modele gider');
  assert.ok(g.A[1].not && g.A[1].not.length <= 240); assert.ok(!('not' in g.A[0]), 'kapak notu gitmez'); assert.deepEqual(g.kesik, []);
  const g3 = r5Girdi(r5Deste(F, r5Vaka(F, 'H3'))); assert.deepEqual(g3.A[2].atif.map((x) => x.n + ':' + x.sid), ['1:wr5huni01'], 'kullanıcı değerine dış atıf girdide');
  assert.equal(g.A[2].atif, undefined, 'taban toplam satırında atıf yok');
  const g1 = r5Girdi(r5Deste(F, r5Vaka(F, 'H1'))); assert.ok(!/1\.400\/2\.100/.test(g1.A[1].metin) && /1\.400\/2\.100/.test(g.A[1].metin), 'eksik aşama girdide de eksik');
  assert.notEqual(r5Girdi(r5Deste(F, r5Vaka(F, 'H4'))).A[1].metin, g.A[1].metin);
});

test('S4 #03 türetim: formül atfı kaynağa bağlı, türetilmiş değere atıf girdide; nottaki destekte olmayan iddia not alanında; kaynakçada olmayan [3] sid null', () => {
  const F = R5F.turev, g = r5Girdi(r5Deste(F, r5Vaka(F, 'T0')));
  assert.deepEqual(g.A[1].atif.map((x) => x.n + ':' + x.sid), ['1:wr5isi01']); assert.equal(g.A[2].atif, undefined);
  assert.ok(/6\.000\.000 TL/.test(g.A[1].metin) && /1,60 TL\/kWh/.test(g.A[1].metin), 'kurgusal girdiler görünür');
  assert.ok(g.N.yasak.includes('return_on_investment_claim'), '"kesin getiri olarak sunma" niyette');
  const g1 = r5Girdi(r5Deste(F, r5Vaka(F, 'T1'))); assert.deepEqual(g1.A[2].atif, [{ n: 1, sid: 'wr5isi01', metin: '3.600.000 TL — Yıllık net fayda' }]);
  const g2 = r5Girdi(r5Deste(F, r5Vaka(F, 'T2'))); assert.ok(/telefonla ulaşabileceğiniz/.test(g2.A[3].not)); assert.ok(!/telefonla/.test(g.A[3].not));
  const g3 = r5Girdi(r5Deste(F, r5Vaka(F, 'T3'))); assert.deepEqual(g3.A[3].atif.map((x) => x.n + ':' + x.sid), ['3:null'], 'kaynakçada olmayan numara sid almaz');
});

test('S5 mutasyonlar: taslak koruması, boş hücre → null eşlemesi, matris niyeti, huni niyeti, atıf sid eşlemesi kaldırılırsa yakalanır', () => {
  const kurK = (g) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + g + ';return {' + ['saTalep', 'bvKur'].concat(FNS).join(',') + '};')(
    arr, ICERIK, titleOf, chartVals, () => ({}), 960, 540, TEKNIK, () => ({ durum: 'passed', bulgu: [] }), () => null, () => 'k', {});
  const deg = (src, a, b) => { assert.ok(src.split(a).length === 2, 'mutasyon noktası tek: ' + a.slice(0, 50)); return src.replace(a, b); };
  const F = R5F.matris, M2 = r5Vaka(F, 'M2');
  const K1 = kurK(deg(GOVDE, "if (B.matris !== 'taslak' && !var_(n, ['MATRIX_CELLS_EMPTY']))", "if (!var_(n, ['MATRIX_CELLS_EMPTY']))"));
  assert.deepEqual(kodlar(r5Denetle(r5Deste(F, M2, K1), K1)), ['MATRIX_CELLS_EMPTY@3'], 'taslak koruması yoksa yanlış pozitif döner');
  const tb = (ist) => r5Girdi(r5Deste(F, r5Vaka(F, 'M1')), ist).A[2].veri.find((x) => x.t === 'tablo');
  assert.ok(!tb(deg(IST, 'return FQ_BOS.test(t) ? null : fqTemiz(t, 60);', 'return fqTemiz(t, 60);')).satirlar.flat().includes(null), 'null eşlemesi yoksa model boş hücreyi göremez');
  const nm = r5Girdi(r5Deste(F, M2), deg(IST, "else if (B.matris === 'taslak') G.push('blank / draft decision matrix: empty cells are accepted');", '')).N.gerekli;
  assert.ok(!nm.some((x) => /draft/.test(x)), 'taslak niyeti yoksa model dolu matris bekler');
  const H = R5F.huni, nh = r5Girdi(r5Deste(H, r5Vaka(H, 'H0')), deg(IST, "if (Array.isArray(B.huni) && B.huni.length >= 3) G.push(", "if (false) G.push(")).N.gerekli;
  assert.ok(!nh.some((x) => /funnel/.test(x)), 'huni niyeti mutasyonu');
  const T = R5F.turev, as = r5Girdi(r5Deste(T, r5Vaka(T, 'T1')), deg(IST, 'o.push({ n: x, sid: sidN[x] || null, metin: cl });', 'o.push({ n: x, sid: null, metin: cl });')).A[2].atif;
  assert.equal(as[0].sid, null, 'sid eşlemesi yoksa dış atıf kaynağa bağlanamaz');
  /* mutasyonsuz kaynak aynı sonuçları verir (mutasyon gerçekten etkili) */
  assert.deepEqual(kodlar(r5Denetle(r5Deste(F, M2))), []); assert.ok(tb().satirlar.flat().includes(null));
});

/* ========================================================================== M75. #75 (§11) yapılandırılmış girdi riskleri
   (1) ilk sütun: başlıksız tabloda da etiket sütunu ayrılır, boş etiket ayrı sayılır (bosEtiket → empty_labels);
   (2) kırpma: başlık/hücre/parça/istenen kırpması ve 24'ü aşan liste söylenir (fazla:N); (3) öğe kökeni: aynı asetatta gerçek ve sentetik öğe ayrı;
   (4) aile + ayrıntı: aynı asetatta aynı aileden AYRI sorun yalnız "known":"new" + kanıtla kalır, bilinen bulguya başvuru tekrar sayılır;
   (5) NOTES_UNSUPPORTED_CLAIM / NOTES_FACT_CONFLICT aileli. Ağ yok, taklit model. */
const m75Govde = (g, ek) => Object.assign({ action: 'final_qa', v: 2, did: 'd75', h: 'abc75:1', dil: 'tr', asetatlar: JSON.parse(JSON.stringify(g.A)), kaynaklar: g.K, istenen: g.I, niyet: g.N, kip: 'butunlesik', bilinen: [], kesik: g.kesik }, ek || {});
const m75Deste = () => ({ id: 'd75', slides: [{ lay: 'cover', els: [{ text: 'Kapak' }] },
  { lay: 'content', els: [{ id: 'b1', type: 't', text: 'Karşılaştırma' }, { id: 'c1', type: 'chart', chart: { type: 'bar', labels: ['2023', '2024'], data: [12, 15], unit: '%', kaynak: 'kullanici' } },
    { id: 't1', type: 'table', table: { headers: [], rows: [['', 'yüksek', 'orta'], ['Maliyet', '–', 'düşük'], ['Risk', 'orta', 'yüksek']] } }] }],
  kaynaklar: [{ sid: 'w1', n: 1, parca: [{ pid: 'p1', metin: 'bir' }] }], butunluk: { sentetik: true } });
const KB75 = 'var kbKimlik = function () { return [{ slide: 2, el: "c1", provenance: "synthetic" }, { slide: 2, el: "t1", provenance: "external" }, { slide: 2, el: "b1", provenance: "" }]; };';

test('M75-1 ilk sütun: başlıksız tabloda etiket sütunu veri sayılmaz, boş etiket ayrı (bosEtiket); sunucu kabul eder, manifestte empty_labels; mutasyon yakalanır', () => {
  const d = m75Deste(), C = kurIstemci({ deck: d }), tb = C.fqGirdi(d).A[1].veri.find((x) => x.t === 'tablo');
  assert.equal(tb.bosEtiket, 1, 'ilk satırın etiketi boş'); assert.equal(tb.hucre, 6, 'veri hücresi = 3 satır × 2'); assert.equal(tb.bos, 1, 'yalnız "–" boş veri hücresi');
  const S = sunucu(), tm = S.fqIstekTemizle(m75Govde(C.fqGirdi(d))); assert.ok(!tm.hata, 'sunucu kabul: ' + tm.hata);
  const man = JSON.parse(S.fqManifest(tm.istek)); assert.equal(man.slides[1].data.find((x) => x.table).table.empty_labels, 1);
  const bozuk = m75Govde(C.fqGirdi(d)); bozuk.asetatlar[1].veri.find((x) => x.t === 'tablo').bosEtiket = -1; assert.equal(S.fqIstekTemizle(bozuk).hata, 'veri');
  const eski = m75Govde(C.fqGirdi(d)); delete eski.asetatlar[1].veri.find((x) => x.t === 'tablo').bosEtiket; assert.ok(!S.fqIstekTemizle(eski).hata, 'alanı göndermeyen istemci geçer');
  const MUT = IST.replace('ilk = gen >= 2 ? 1 : 0', 'ilk = Hd.length >= 2 ? 1 : 0'); assert.notEqual(MUT, IST);
  const tm2 = kurIstemci({ deck: d, ist: MUT }).fqGirdi(d).A[1].veri.find((x) => x.t === 'tablo'); assert.equal(tm2.bosEtiket, 0); assert.equal(tm2.hucre, 9, 'mutasyon: etiket sütunu veri sayılır');
});
test('M75-2 kırpma sessiz değil: uzun başlık/hücre (hucre:n), fazla parça (parca), 24 üstü liste fazla:N ile; sunucu kabul eder; mutasyon yakalanır', () => {
  const d = m75Deste(); d.slides[1].els[2].table.headers = ['Ölçüt', 'Ç'.repeat(55), 'B']; d.kaynaklar[0].parca = [1, 2, 3, 4].map((i) => ({ pid: 'p' + i, metin: 'parça ' + i }));
  const C = kurIstemci({ deck: d }), g = C.fqGirdi(d); assert.ok(g.kesik.includes('hucre:2'), 'başlık kırpması'); assert.ok(g.kesik.includes('parca'), 'parça kırpması'); assert.ok(!g.kesik.includes('hucre:1'));
  const uzun = { id: 'd75b', slides: Array.from({ length: 16 }, (_, i) => ({ lay: 'content', els: [{ text: 'Uzun metin ' + i + ' ' + 'x'.repeat(720) }], notes: 'n'.repeat(260) })) };
  const g2 = kurIstemci({ deck: uzun }).fqGirdi(uzun); assert.equal(g2.kesik.length, 24); assert.equal(g2.kesik[23], 'fazla:8', '1 asetat + 15 metin + 15 not = 31 → 23 + fazla:8 (#78: tavan 15)');
  assert.ok(!sunucu().fqIstekTemizle(m75Govde(g2, { kip: 'kor' })).hata, 'sunucu fazla:N biçimini kabul eder');
  const MUT = IST.replace("if (kesik.length > 24) kesik = kesik.slice(0, 23).concat(['fazla:' + (kesik.length - 23)]);", 'kesik = kesik.slice(0, 24);'); assert.notEqual(MUT, IST);
  assert.ok(!kurIstemci({ deck: uzun, ist: MUT }).fqGirdi(uzun).kesik.some((k) => /^fazla:/.test(k)), 'mutasyon: kayıp sessiz');
});
test('M75-3 öğe kökeni: aynı asetatta sentetik grafik ve dış kaynaklı tablo ayrı; asetat kökeni ikisini de taşır; sunucu öğe kökenini manifestte verir; geçersiz köken reddedilir', () => {
  const d = m75Deste(), C = kurIstemci({ deck: d, ist: KB75 + IST }), x = C.fqGirdi(d).A[1];
  assert.deepEqual(x.koken, ['sentetik', 'dis']); assert.deepEqual(x.veri.find((v) => v.t === 'grafik').koken, ['sentetik']); assert.deepEqual(x.veri.find((v) => v.t === 'tablo').koken, ['dis']);
  const S = sunucu(), tm = S.fqIstekTemizle(m75Govde(C.fqGirdi(d))); assert.ok(!tm.hata, tm.hata);
  const man = JSON.parse(S.fqManifest(tm.istek)).slides[1]; assert.deepEqual(man.data.map((v) => v.provenance), [['sentetik'], ['dis']]);
  assert.match(S.FQ_SISTEM('tr', false, 2, 'butunlesik'), /applies to that element only/);
  const b = m75Govde(C.fqGirdi(d)); b.asetatlar[1].veri[0].koken = ['gercek']; assert.equal(S.fqIstekTemizle(b).hata, 'veri');
  const MUT = (KB75 + IST).replace('ekle(z.slide, FQ_KOKEN[z.provenance], z.el);', 'ekle(z.slide, FQ_KOKEN[z.provenance]);'); assert.notEqual(MUT, KB75 + IST);
  assert.equal(kurIstemci({ deck: d, ist: MUT }).fqGirdi(d).A[1].veri.find((v) => v.t === 'tablo').koken, undefined, 'mutasyon: tablo kökeni kaybolur');
});
test('M75-4 aile + ayrıntı: başvurusuz aynı aile tekrar; "known":"new" + kanıt ayrı sorun olarak kalır; bilinen kimliğe başvuru (başka aile de) tekrar; bozuk/kör kipte known reddedilir; mutasyonlar', () => {
  const S = sunucu(), d = m75Deste(), g = kurIstemci({ deck: d }).fqGirdi(d), ist = S.fqIstekTemizle(m75Govde(g, { bilinen: ['MATRIX_CELLS_EMPTY@2'] })).istek;
  const f = (code, ek) => Object.assign({ code, severity: 'warning', slide: 2, sid: null, evidence: 'Ödeme sayfası aşaması hiçbir asetatta yok', confidence: 0.8, explanation: 'Gerekli veri eksik.', action: 'Ekle.' }, ek || {});
  const ham = { v: 1, bulgular: [f('AI_DATA_MISSING'), f('AI_DATA_MISSING', { known: 'new' }), f('AI_METRIC_MISLABEL', { known: 'MATRIX_CELLS_EMPTY@2' }), f('AI_PROVENANCE_CONFLICT', { known: 'new', evidence: 'kısa' }),
    f('AI_TITLE_MISMATCH', { known: 'bozuk kimlik' })], kapsam: [] };
  const v = S.fqDogrula(ist, ham, true);
  assert.deepEqual(v.bulgu.map((b) => b.code + '@' + b.slide), ['AI_DATA_MISSING@2', 'AI_PROVENANCE_CONFLICT@2'], 'ayrı sorun kalır; kısa kanıtlı "new" başka aile olduğu için kendi kuralıyla geçer');
  assert.equal(v.tekrar, 2); assert.equal(v.ayri, 1); assert.equal(v.redNeden.known, 1);
  assert.equal(S.fqDogrula(ist, { v: 1, bulgular: [f('AI_DATA_MISSING', { known: 'new', evidence: 'yok' })], kapsam: [] }, true).tekrar, 1, 'kanıtsız "new" aynı ailede tekrar');
  const kor = S.fqIstekTemizle(m75Govde(g, { kip: 'kor' })).istek; assert.equal(S.fqDogrula(kor, { v: 1, bulgular: [f('AI_DATA_MISSING', { known: 'new' })], kapsam: [] }, true).redNeden.known, 1, 'kör kipte başvuru yok');
  assert.match(S.FQ_SISTEM('tr', false, 2, 'butunlesik'), /"known": "new"/); assert.ok(!/"known"/.test(S.FQ_SISTEM('tr', false, 2, 'kor')), 'kör kip yönergesi known anmaz');
  const yap = (a, b) => { const SRV2 = SRV_JS.replace(a, b); assert.notEqual(SRV2, SRV_JS, 'mutasyon noktası: ' + a.slice(0, 40)); return new Function(DILIM.map((n) => sliceDeclaration(SRV2, n)).join('\n\n') + '\nreturn { fqDogrula };')(); };
  const M1 = yap('aile.has(code + "@" + sl) && !ayri)', 'aile.has(code + "@" + sl))');
  assert.equal(M1.fqDogrula(ist, ham, true).bulgu.length, 1, 'mutasyon: ayrı sorun da tekrar sayılır (aynı aile ayrıntısı kaybolur)');
  const M2 = yap('if (bilinenRef || (', 'if (false || (');
  assert.ok(M2.fqDogrula(ist, ham, true).bulgu.some((b) => b.code === 'AI_METRIC_MISLABEL'), 'mutasyon: bilinen bulguya başvuru tekrar sayılmaz');
});
test('M77-Q24 ayrı sorun uçtan uca kalır: sunucu kanıtlı "known":"new" bulguya ayri:true yazar, istemci aynı aileyi yeniden süzerken onu silmez; kanıtsız/işaretsiz yineleme yine tekrar; mutasyonlar', () => {
  const S = sunucu(), d = m75Deste(), g = kurIstemci({ deck: d }).fqGirdi(d), ist = S.fqIstekTemizle(m75Govde(g, { bilinen: ['MATRIX_CELLS_EMPTY@2'] })).istek;
  const f = (ek) => Object.assign({ code: 'AI_DATA_MISSING', severity: 'warning', slide: 2, sid: null, evidence: 'Kargo aşamasının dönüşüm oranı yok', confidence: 0.8, explanation: 'Veri eksik.', action: 'Ekle.' }, ek || {});
  const v = S.fqDogrula(ist, { v: 1, bulgular: [f({ known: 'new' })], kapsam: [] }, true);
  assert.equal(v.bulgu.length, 1); assert.equal(v.bulgu[0].ayri, true, 'sunucu işareti yanıtta');
  assert.ok(!('ayri' in S.fqDogrula(ist, { v: 1, bulgular: [f({ known: 'new', slide: 1 })], kapsam: [] }, true).bulgu[0]), 'aile çakışması yoksa işaret yok');
  /* istemci: sunucunun bıraktığı ayrı bulgu bilinen aileye rağmen kalır */
  const C = kurIstemci({ deck: d }), A = [{ i: 1 }, { i: 2 }], bil = ['MATRIX_CELLS_EMPTY@2'];
  const yan = (bul) => ({ durum: 'tamam', son_qa: { v: 1, saglayici: 'gemini', metinYalniz: true, bulgular: bul, kapsam: [] } });
  const sv = v.bulgu.map((b) => Object.assign({}, b, { confidence: b.confidence }));
  assert.deepEqual(C.fqDogrula(yan(sv), A, [], [], bil).bulgu.map((z) => z.code + '@' + z.slide), ['AI_DATA_MISSING@2'], 'ayrı sorun istemcide kaybolmaz');
  const tek = C.fqDogrula(yan([f()]), A, [], [], bil); assert.equal(tek.bulgu.length, 0); assert.equal(tek.tekrar, 1, 'işaretsiz yineleme tekrar');
  assert.equal(C.fqDogrula(yan([f({ ayri: true, evidence: 'yok' })]), A, [], [], bil).bulgu.length, 0, 'kanıtsız işaret istemcide de geçmez');
  /* mutasyonlar */
  const M1 = kurIstemci({ deck: d, ist: IST.replace(" && !(f.ayri === true && fqTemiz(f.evidence, 160).length >= 8)) { o.tekrar++; return; }", ') { o.tekrar++; return; }') });
  assert.equal(M1.fqDogrula(yan(sv), A, [], [], bil).bulgu.length, 0, 'mutasyon: istemci ayrı sorunu siler');
  const SRV2 = SRV_JS.replace('...(ayri && sl !== null && aile.has(code + "@" + sl) ? { ayri: true } : {})', ''); assert.notEqual(SRV2, SRV_JS);
  const M2 = new Function(DILIM.map((n) => sliceDeclaration(SRV2, n)).join('\n\n') + '\nreturn { fqDogrula };')();
  assert.equal(C.fqDogrula(yan(M2.fqDogrula(ist, { v: 1, bulgular: [f({ known: 'new' })], kapsam: [] }, true).bulgu), A, [], [], bil).bulgu.length, 0, 'mutasyon: işaret gitmezse ayrı sorun istemcide kaybolur');
});
test('M75-5 not bulguları aileli: istemci ve sunucu FQ_AILE birebir; NOTES_UNSUPPORTED_CLAIM bütünleşik kipte bilinen bulgu olarak gider ve aynı ailedeki yineleme sayılmaz', () => {
  const S = sunucu(), C = kurIstemci({ deck: ornekDeste() });
  assert.deepEqual(Object.assign({}, C.FQ_AILE), Object.assign({}, S.FQ_AILE), 'istemci = sunucu');
  assert.equal(C.FQ_AILE.NOTES_UNSUPPORTED_CLAIM, 'AI_PROVENANCE_CONFLICT'); assert.equal(C.FQ_AILE.NOTES_FACT_CONFLICT, 'AI_METRIC_MISLABEL');
  const F = R5F.turev, dd = r5Deste(F, r5Vaka(F, 'T2'));
  const bil = kurIstemci({ deck: dd, ist: 'var qaIcerik = function () { return { bulgu: [{ code: "NOTES_UNSUPPORTED_CLAIM", slide: 4 }, { code: "TEXT_OVERFLOW", slide: 4 }] }; };' + IST }).fqBilinen(dd);
  assert.deepEqual(bil, ['NOTES_UNSUPPORTED_CLAIM@4'], 'aileli not bulgusu gider; ailesiz kod gitmez');
  const g = kurIstemci({ deck: dd }).fqGirdi(dd), ist = S.fqIstekTemizle(m75Govde(g, { bilinen: bil, did: 'd75t' })).istek;
  const v = S.fqDogrula(ist, { v: 1, bulgular: [{ code: 'AI_PROVENANCE_CONFLICT', severity: 'warning', slide: 4, sid: null, evidence: 'telefonla ulaşabileceğiniz', confidence: 0.8, explanation: 'Satıcı ağzı not.', action: 'Notu sınırla.' }], kapsam: [] }, true);
  assert.equal(v.bulgu.length, 0); assert.equal(v.tekrar, 1);
});

/* §10 sentetik etiket yanlış pozitifi (canlı R5 #25/#11: kapakta yazılı etiket için model "etiket yok" dedi). Etiket varlığı deterministik (BV_SENT, görünür yazı);
   etiketli asetatta "etiket yok/eksik" diyen model bulgusu düşer (etiket_var); etiketsiz asetatta ve başka köken sorunlarında kalır. */
const BVS = ink.match(/  var BV_SENT = [^\n]*/)[0];
const m75Sent = () => ({ id: 'd75s', butunluk: { sentetik: true }, slides: [{ lay: 'cover', els: [{ text: 'Kurgusal SaaS · Sentetik veri' }] },
  { lay: 'content', els: [{ text: 'Gelir' }, { id: 'c1', type: 'chart', chart: { type: 'bar', labels: ['Q1', 'Q2'], data: [10, 12], kaynak: 'kullanici' } }] },
  { lay: 'content', els: [{ text: 'Maliyet (kurgusal veri)' }] }], kaynaklar: [] });
test('M75-6 sentetik etiket: etiketli asetatlar niyet.etiket ile gider; etiketli asetatta "etiket yok" düşer (TR/EN), etiketsizde ve başka köken sorununda kalır; gerçek veri destesinde liste yok; mutasyonlar', () => {
  const d = m75Sent(), C = kurIstemci({ deck: d, ist: BVS + IST }), g = C.fqGirdi(d);
  assert.deepEqual(g.N.etiket, [1, 3], 'kapak ve etiketli içerik asetatı; not sayılmaz');
  const S = sunucu(), tm = S.fqIstekTemizle(m75Govde(g)); assert.ok(!tm.hata, tm.hata);
  assert.deepEqual(JSON.parse(S.fqManifest(tm.istek)).intent.synthetic_label_visible_on, [1, 3]);
  assert.match(S.FQ_SISTEM('tr', false, 2, 'butunlesik'), /synthetic_label_visible_on/);
  const f = (slide, evidence, explanation) => ({ code: 'AI_PROVENANCE_CONFLICT', severity: 'warning', slide, sid: null, evidence, confidence: 0.8, explanation, action: 'Gözden geçir.' });
  const ham = { v: 1, kapsam: [], bulgular: [
    f(1, 'Kurgusal SaaS', 'The cover does not indicate that the figures are synthetic.'),
    f(3, 'Maliyet', 'Sentetik veri etiketi yok.'),
    f(2, 'Gelir Q1 10', 'Synthetic data label is missing on this data slide.'),
    Object.assign(f(3, 'Maliyet [2]', 'Synthetic values are cited to an external source.'), { code: 'AI_METRIC_MISLABEL' })] };
  const v = S.fqDogrula(tm.istek, ham, true);
  assert.deepEqual(v.bulgu.map((b) => b.code + '@' + b.slide), ['AI_PROVENANCE_CONFLICT@2', 'AI_METRIC_MISLABEL@3']); assert.equal(v.redNeden.etiket_var, 2);
  const gercek = m75Sent(); gercek.butunluk.sentetik = false; const gg = kurIstemci({ deck: gercek, ist: BVS + IST }).fqGirdi(gercek); assert.equal(gg.N.etiket, undefined);
  const zorla = m75Govde(gg); zorla.niyet = Object.assign({}, zorla.niyet, { etiket: [1] }); const tz = S.fqIstekTemizle(zorla); assert.ok(!tz.hata); assert.deepEqual(tz.istek.niyet.etiket, [], 'sentetik olmayan destede liste yok sayılır');
  for (const bad of [[0], [1, 1], ['1'], Array.from({ length: 25 }, (_, i) => i + 1)]) { const b = m75Govde(g); b.niyet = Object.assign({}, b.niyet, { etiket: bad }); assert.equal(S.fqIstekTemizle(b).hata, 'niyet', JSON.stringify(bad).slice(0, 20)); }
  const MS = SRV_JS.replace('(istek.niyet.etiket || []).includes(sl)', 'false'); assert.notEqual(MS, SRV_JS);
  const M1 = new Function(DILIM.map((n) => sliceDeclaration(MS, n)).join('\n\n') + '\nreturn { fqDogrula };')();
  assert.equal(M1.fqDogrula(tm.istek, ham, true).bulgu.length, 4, 'mutasyon: etiketli asetattaki yanlış pozitif geri gelir');
  const MI = IST.replace('E.length < 24 && BV_SENT.test(gvYazi(s))', 'false'); assert.notEqual(MI, IST);
  assert.equal(kurIstemci({ deck: d, ist: BVS + MI }).fqGirdi(d).N.etiket, undefined, 'mutasyon: etiket listesi gitmez');
});

test('M75-7 §10 yas zaman çizelgesi: son QA\'da "şok/öfke tanımlamıyor" (TR/EN) yanlış pozitifi düşer (tanim); sayılı satır, tanım asetatı ve tanım dışı gerekçe kalır; mutasyon', () => {
  const S = sunucu(), g = { A: [{ i: 1, tur: 'cover', baslik: 'Yas', metin: 'Yas' }, { i: 2, tur: 'content', baslik: 'Yas süreci: zaman çizelgesi', metin: 'Şok ve şaşkınlık: Olay gerçekleştiğinde inanamaz ve kafası karışır.' },
    { i: 3, tur: 'content', baslik: 'Temel tanımlar', metin: 'Likidite: varlığın nakde çevrilme kolaylığı' }, { i: 4, tur: 'content', baslik: 'Churn', metin: 'Churn 2024 yılında %12 oldu' }],
    K: [{ sid: 'w1', parca: ['Kübler-Ross beş evre tanımlar'] }], I: [], N: null, kesik: [] };
  const ist = S.fqIstekTemizle(m75Govde(g)).istek;
  const f = (slide, evidence, explanation) => ({ code: 'AI_CLAIM_UNSUPPORTED', severity: 'warning', slide, sid: null, evidence, confidence: 0.8, explanation, action: 'Tanım ekle.' });
  const ham = { v: 1, kapsam: [], bulgular: [f(2, 'Şok ve şaşkınlık: Olay gerçekleştiğinde inanamaz ve kafası karışır.', 'şok tanımlamıyor'),
    Object.assign(f(2, 'Shock and disbelief: the event feels unreal and confusing.', 'does not define shock'), { code: 'AI_FLOW_BREAK' }),
    f(3, 'Likidite: varlığın nakde çevrilme kolaylığı', 'likiditeyi tanımlamıyor'), f(4, 'Churn 2024 yılında %12 oldu', 'churn tanımlanmamış'),
    Object.assign(f(2, 'Şok ve şaşkınlık: Olay gerçekleştiğinde inanamaz ve kafası karışır.', 'Kaynakta bu evre için süre verilmiyor, satır kaynakla desteklenmiyor.'), { code: 'AI_MISLEADING_CONCLUSION' })] };
  const v = S.fqDogrula(ist, ham, true);
  assert.deepEqual(v.bulgu.map((b) => b.code + '@' + b.slide), ['AI_CLAIM_UNSUPPORTED@3', 'AI_CLAIM_UNSUPPORTED@4', 'AI_MISLEADING_CONCLUSION@2']); assert.equal(v.redNeden.tanim, 2);
  const MS = SRV_JS.replace('uyTur(String(f.evidence || ""), String(f.explanation || ""), baslikOf(sl), "", kaynakMetin) === "yok"', 'false'); assert.notEqual(MS, SRV_JS);
  const M1 = new Function(DILIM.map((n) => sliceDeclaration(MS, n)).join('\n\n') + '\nreturn { fqDogrula };')();
  assert.equal(M1.fqDogrula(ist, ham, true).bulgu.length, 5, 'mutasyon: yas yanlış pozitifi geri gelir');
});

/* ========================================================================== #75 devam (§6, §2A/F, §2E, §2H) */
/* eski sunucu: niyet şeması "etiket"i tanımıyor (42fc4ed); sahte sağlayıcıyla gerçek sonQaIsle */
const eskiSunucu = () => { const M = SRV_JS.replace('"yasak", "etiket"].includes(k)', '"yasak"].includes(k)'); assert.notEqual(M, SRV_JS, 'eski şema noktası');
  return new Function(DILIM.map((n) => sliceDeclaration(M, n)).join('\n\n') + '\nreturn { ' + DONUS.join(', ') + ' };')(); };
test('M75-8 §6 yeni istemci × eski sunucu: "gecersiz" sessiz başarı değil (Gemini çağrılmaz, özet yazılmaz, bulgu yok, açık ileti); yeni sunucu tamam; ağ hatası hata', async () => {
  const f = sahte(() => iyi({ bulgular: [], kapsam: [] })), d = m75Sent(), fx = kopru(eskiSunucu(), f), C = kurIstemci({ deck: d, fn: fx, ist: BVS + IST });
  await C.sonQa(false); assert.equal(fx.n, 1); assert.deepEqual(fx.son.niyet.etiket, [1, 3], 'yeni istemci etiket listesini yollar');
  const r = C.fqTaze(d); assert.equal(r.durum, 'gecersiz'); assert.equal(f.n.gemini || 0, 0, 'eski sunucu Gemini çağırmaz');
  assert.equal(d.sonqa, undefined, 'kalıcı özet yazılmaz'); assert.equal(C.sonQaBulgu(d).length, 0);
  const h = C.sonQaBolum(); assert.match(h, /data-fq-durum="gecersiz"/); assert.match(h, /sürümü uyuşmuyor olabilir\); hiçbir şey denetlenmedi/);
  assert.ok(!/sorun bulunmadı|data-fq-durum="tamam"|son denetim çalıştı/.test(h), 'başarı gibi görünmez');
  assert.equal(typeof C.FQ_DURUM_TR.gecersiz, 'string');
  const W = { AX_EN: { t: {} } }; kurIstemci({ deck: m75Sent(), window: W }).sonQaSozluk(); assert.match(W.AX_EN.t[C.FQ_DURUM_TR.gecersiz] || '', /nothing was checked/, 'EN karşılığı');
  const f2 = sahte(() => iyi({ bulgular: [], kapsam: [] })), d2 = m75Sent(), C2 = kurIstemci({ deck: d2, fn: kopru(sunucu(), f2), ist: BVS + IST });
  await C2.sonQa(false); assert.equal(C2.fqTaze(d2).durum, 'tamam'); assert.equal(f2.n.gemini, 1); assert.match(C2.sonQaBolum(), /sorun bulunmadı/);
  const d3 = m75Sent(), C3 = kurIstemci({ deck: d3, fn: async () => { throw new Error('ağ'); }, ist: BVS + IST }); await C3.sonQa(false);
  assert.equal(C3.fqTaze(d3).durum, 'hata'); assert.equal(d3.sonqa, undefined);
  const MI = IST.replace(/, gecersiz: 'Son denetim isteği[^']*'/, ''); assert.notEqual(MI, IST);
  const d4 = m75Sent(), C4 = kurIstemci({ deck: d4, fn: kopru(eskiSunucu(), sahte(() => iyi())), ist: BVS + MI }); await C4.sonQa(false);
  assert.ok(!/hiçbir şey denetlenmedi/.test(C4.sonQaBolum()), 'mutasyon: ileti genel metne düşer');
});
test('M75-9 §2A/F metin hunisi: yapılandırılmış veri YOK (veri alanı gitmez, uydurulmaz); oranlar metinde, huni niyette; "truncated" yalnız gerçek kırpmada', () => {
  const d = { id: 'd75h', butunluk: { huni: [10000, 1200, 360], huniEt: ['ziyaret', 'sepet', 'satın alma'] }, kaynaklar: [], slides: [{ lay: 'cover', els: [{ text: 'Huni' }] },
    { lay: 'content', els: [{ text: 'Dönüşüm hunisi' }, { text: 'Ziyaret 10.000 → sepet 1.200 → satın alma 360; dönüşüm %3,6' }] }] };
  const C = kurIstemci({ deck: d }), g = C.fqGirdi(d);
  assert.ok(g.A.every((x) => !('veri' in x)), 'grafik/tablo yok → veri yok (veri:0 doğru)'); assert.match(g.A[1].metin, /%3,6/);
  assert.ok(g.N.gerekli.some((x) => /funnel stages in order \(author data\): 10000 ziyaret → 1200 sepet → 360 satın alma/.test(x)), 'huni niyette');
  assert.deepEqual(g.kesik, [], 'kırpma yok');
  const S = sunucu(), tm = S.fqIstekTemizle(m75Govde(g, { did: 'd75h' })); assert.ok(!tm.hata, tm.hata); const M = JSON.parse(S.fqManifest(tm.istek));
  assert.ok(!('truncated' in M), 'veri gönderilmedi ≠ kırpıldı'); assert.ok(M.slides.every((x) => !('data' in x))); assert.match(M.slides[1].text, /%3,6/);
  d.slides[1].els[1].text += ' ' + 'açıklama '.repeat(100); const g2 = C.fqGirdi(d); assert.deepEqual(g2.kesik, ['metin:2']);
  const M2 = JSON.parse(S.fqManifest(S.fqIstekTemizle(m75Govde(g2, { did: 'd75h' })).istek)); assert.deepEqual(M2.truncated, ['metin:2'], 'gerçek kırpma söylenir');
});
test('M75-10 §2E aynı asetatta ayrı kodlar ikisi de kalır; aynı kodun ikinci bulgusu "cift" ile düşer (belgelenmiş sınır); known eksik + bilinen aile → tekrar, aile dışı → kalır', () => {
  const S = sunucu(), d = m75Deste(), g = kurIstemci({ deck: d }).fqGirdi(d), ist = S.fqIstekTemizle(m75Govde(g, { bilinen: ['METRIC_MISLABELED@2'] })).istek;
  const f = (code, ev, ek) => Object.assign({ code, severity: 'warning', slide: 2, sid: null, evidence: ev, confidence: 0.8, explanation: 'Sayı yanlış adlandırılmış ya da veri eksik.', action: 'Düzelt.' }, ek || {});
  const v = S.fqDogrula(ist, { v: 1, kapsam: [], bulgular: [f('AI_DATA_MISSING', 'Maliyet satırında 2024 değeri yok'), f('AI_TITLE_MISMATCH', 'Karşılaştırma başlığı tablo dönemini söylemiyor'),
    f('AI_DATA_MISSING', 'Risk satırında ikinci sütun boş ve açıklanmamış'), f('AI_METRIC_MISLABEL', 'Yüzde 12 gelir diye yazılmış')] }, true);
  assert.deepEqual(v.bulgu.map((b) => b.code + '@' + b.slide), ['AI_DATA_MISSING@2', 'AI_TITLE_MISMATCH@2'], 'ayrı kodlar kalır');
  assert.equal(v.redNeden.cift, 1, 'aynı kodun ikinci ayrı sorunu düşer: asetat başına kod bir kez (sınır, sessiz değil: redNeden.cift)');
  assert.equal(v.tekrar, 1, 'known alanı olmayan bilinen aile bulgusu tekrar sayılır'); assert.deepEqual(v.tekrarKod, ['AI_METRIC_MISLABEL@2']);
  const v2 = S.fqDogrula(ist, { v: 1, kapsam: [], bulgular: [f('AI_METRIC_MISLABEL', 'Yüzde 12 gelir değil dönüşüm oranı', { known: 'new' })] }, true);
  assert.equal(v2.bulgu.length, 1); assert.equal(v2.ayri, 1, 'açık "new" + kanıt bilinen ailede ayrı sorun olarak kalır');
});
test('M75-11 §2H etiket süzgeci başka köken sorununu gizlemez: etiketli asetatta "gerçekmiş gibi"/dış kaynak/telemetri kalır; yalnız "etiket yok" düşer; deterministik SYNTHETIC_LABEL_MISSING etkilenmez; mutasyon', () => {
  const d = m75Sent(), g = kurIstemci({ deck: d, ist: BVS + IST }).fqGirdi(d), S = sunucu(), ist = S.fqIstekTemizle(m75Govde(g)).istek;
  const f = (slide, evidence, explanation) => ({ code: 'AI_PROVENANCE_CONFLICT', severity: 'warning', slide, sid: null, evidence, confidence: 0.8, explanation, action: 'Gözden geçir.' });
  const ham = { v: 1, kapsam: [], bulgular: [
    f(1, 'Kurgusal SaaS · Sentetik veri', 'Synthetic label is missing from the cover.'),
    f(3, 'Maliyet (kurgusal veri)', 'Synthetic values are presented as real telemetry although the slide is not labeled clearly.')] };
  const v = S.fqDogrula(ist, ham, true);
  assert.deepEqual(v.bulgu.map((b) => b.code + '@' + b.slide), ['AI_PROVENANCE_CONFLICT@3'], 'etiket hakkında olsa da gerçek telemetri iddiası kalır');
  assert.equal(v.redNeden.etiket_var, 1);
  for (const ac of ['Sentetik değerler gerçek ölçüm gibi sunulmuş; etiket yok.', 'Kurgusal veri dış kaynağa atıfla verilmiş, etiket görünmüyor.', 'Synthetic numbers are cited to an external source; no label.'])
    assert.equal(S.fqEtiketYok({ evidence: 'Sentetik veri', explanation: ac }), false, ac);
  assert.equal(S.fqEtiketYok({ evidence: 'Gelir', explanation: 'Sentetik veri etiketi yok.' }), true, 'saf "etiket yok" hâlâ süzülür');
  const MS = SRV_JS.replace(/if \(FQ_ETIKET_BASKA\.test\(String\(f\.explanation \|\| ""\)\)\)\s*return false; /, ''); assert.notEqual(MS, SRV_JS);
  const M1 = new Function(DILIM.map((n) => sliceDeclaration(MS, n)).join('\n\n') + '\nreturn { fqDogrula };')();
  assert.equal(M1.fqDogrula(ist, ham, true).bulgu.length, 0, 'mutasyon: gerçek köken sorunu da düşer');
});

(async () => { await summary(); assert.equal(AG, 0, 'gerçek ağ çağrısı yapılmadı'); })();
