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
  'aiGeride', 'aiTemiz', 'aiLog', 'gmCagir', 'aiGroq', 'FQ_KODLAR', 'FQ_METIN', 'FQ_PROFIL', 'FQ_ONEM', 'FQ_MAX_ASETAT', 'FQ_MAX_BULGU', 'FQ_SISTEM', 'FQ_YEDEK', 'FQ_ALAN', 'fqIstekTemizle',
  'fqManifest', 'fqDogrula', 'sonQaIsle', 'AR_MAX_GORSEL', 'AR_ISTEM', 'gorselUretIsle'];
const DONUS = DILIM.concat(['ID_UC', 'ID_ZAMAN_MS', 'FQ_MAX_TOPLAM', 'FQ_DESTE_N', 'FQ_KULLANICI_N', 'FQ_GROQ_BAYT', 'AR_MAX_B64']);
const sunucu = () => new Function(DILIM.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n') + '\nreturn { ' + DONUS.join(', ') + ' };')();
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
  kaynaklar: [{ sid: 's1', parca: ['2024 gelir 1.200 TL'] }], istenen: ['maliyet analizi'] }, ek || {});
const iyi = (ek) => Object.assign({ v: 1, bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'Başlık 2024', confidence: 0.8, explanation: 'Başlık dönemi metinle uyuşmuyor.', action: 'Başlığı gözden geçir.' }],
  kapsam: [{ bolum: 'maliyet analizi', durum: 'missing', slide: null, confidence: 0.7 }], profil: 'veri' }, ek || {});

test('D1 yönlendirici: yazım Groq\'ta, son QA Gemini\'de, hesap/atıf/sayım JS\'te; bilinmeyen görev null', () => {
  const S = sunucu();
  assert.equal(S.aiYonlendir('yazim').saglayici, 'groq'); assert.equal(S.aiYonlendir('onarim').saglayici, 'groq'); assert.equal(S.aiYonlendir('iddia_dogrula').saglayici, 'groq');
  ['son_qa', 'bolum_kapsam', 'iddia_kaynak', 'resim', 'plan', 'gorsel_qa'].forEach((g) => assert.equal(S.aiYonlendir(g).saglayici, 'gemini', g));
  ['karar_matrisi', 'hesap', 'ayristirma', 'atif', 'sayim', 'donem_birim', 'sayfa'].forEach((g) => assert.equal(S.aiYonlendir(g).saglayici, 'js', g));
  assert.equal(S.aiYonlendir('toString'), null); assert.equal(S.aiYonlendir('yeni_gorev'), null);
  Object.values(S.AI_YON).forEach((y) => { if (y.rol) assert.ok(S.AI_MODEL[y.rol], y.rol); });
});
test('D2 model yapılandırması tek yerde; ortam değişkeniyle yalnız gemini-* adı geçer; düşünme düzeyi göreve göre', () => {
  const S = sunucu();
  assert.equal(S.aiModel('son_qa', () => undefined).model, S.AI_MODEL.son_qa.model); assert.equal(S.aiModel('son_qa', () => undefined).dusun, 'low');
  assert.equal(S.AI_MODEL.son_qa.model, S.PLAN_MODEL, 'son QA bu yüzeyde ölçülmüş modelde (Phase 5, RPD 500); tam Flash RPD 20 özetle ortak');
  /* #74-R1: son_qa/plan/gorsel_qa tek modele kilitli; çelişen ortam değişkeni kullanılmaz, uyuşmazlık bildirilir */
  for (const rol of ['son_qa', 'plan', 'gorsel_qa']) {
    const m = S.aiModel(rol, (k) => (k === 'SUNUM_AI_' + rol.toUpperCase() + '_MODEL' ? 'gemini-9-pro' : undefined));
    assert.equal(m.model, 'gemini-3.5-flash-lite', rol); assert.equal(m.dusun, 'low', rol); assert.equal(m.uyusmaz, true, rol);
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
  assert.equal(f.govde[0].g.generationConfig.thinkingConfig.thinkingLevel, 'low'); assert.equal(f.govde[0].g.contents[0].parts.filter((p) => p.inlineData).length, 2, 'yalnız görüntülü asetatlar');
  assert.equal(r.log.length, 1); const l = r.log[0];
  assert.deepEqual(Object.keys(l).sort(), ['cik', 'durum', 'dusun', 'ev', 'finish', 'gir', 'gorev', 'hata', 'model', 'ms', 'n', 'saglayici', 'surum', 'top'].sort());
  assert.equal(l.model, 'gemini-3.5-flash-lite'); assert.equal(l.surum, SURUM); assert.equal(l.top, 1920);
  assert.equal(l.saglayici, 'gemini'); assert.equal(l.gorev, 'son_qa'); assert.equal(l.finish, 'STOP');
  const tum = JSON.stringify(r); assert.ok(!tum.includes(ANAHTAR) && !tum.includes(GROQ), 'anahtar yanıtta/günlükte yok'); assert.ok(!/Satış 2024|Gelir 1\.200|maliyet analizi"\s*,\s*"durum/.test(JSON.stringify(r.log)), 'günlükte içerik yok');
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
    assert.equal(r.yanit.durum, 'tamam', String(st)); assert.deepEqual(f.n, { gemini: 1, groq: 1 }, String(st)); assert.equal(r.log.length, 2); assert.equal(r.log[1].gorev, 'son_qa_yedek');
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
test('E7 istek doğrulama: fazla alan, not/kimlik alanı, bozuk JPEG, oran dışı görüntü, >12 asetat, uzun metin → çağrısız gecersiz', async () => {
  const durum = async (g) => { const S = sunucu(), f = sahte(() => iyi()), r = await S.sonQaIsle(g, 'u1', ortam(f)); assert.deepEqual(f.n, {}, JSON.stringify(g).slice(0, 80)); return r.yanit.durum; };
  const g = istekGovde();
  assert.equal(await durum(Object.assign({}, g, { notlar: 'konuşmacı notu' })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { notes: 'x' })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { img: 'data:image/png;base64,AAAA' })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[0], { img: jpeg(800, 800, 10) })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: Array.from({ length: 13 }, (_, i) => ({ i: i + 1, tur: 'content', baslik: 'a', metin: 'b' })) })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { asetatlar: [Object.assign({}, g.asetatlar[2], { metin: 'x'.repeat(701) })] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { kaynaklar: [{ sid: 's1', parca: ['a', 'b', 'c', 'd'] }] })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { h: 'yok' })), 'gecersiz');
  assert.equal(await durum(Object.assign({}, g, { v: 2 })), 'gecersiz');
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
  assert.ok(!/console\.(log|warn|error)/.test(blok), 'blok kendi başına günlük basmaz; işleyici yalnız aiLog satırını basar');
  assert.match(srv, /r\.log\.forEach\(\(l\) => console\.log\(JSON\.stringify\(Object\.assign\(\{ rid: r\.yanit\.rid \}, l\)\)\)\)/);
  const S = sunucu(), si = S.FQ_SISTEM('tr', false);
  assert.match(si, /error/i); assert.ok(S.FQ_KODLAR.every((k) => /^AI_/.test(k)), 'teknik önekli kod yok (T2)');
  assert.ok(S.FQ_METIN.every((k) => S.FQ_KODLAR.includes(k)));
});

/* ========================================================================== F. istemci son QA (gerçek sunucu kodu uçtan uca) */
const IST = cut(ink, '  /* ---------- #74 (Phase 18) SON ÇOK KİPLİ QA', '  /* #74 son */');
const YKS = cut(ink, '  var ykSinif = function (src, kod, onem) {', '  var ykIz = ');
const kurIstemci = (o) => {
  const W = o.window || { AX_EN: { t: {} } }, d = o.deck, LY = { appendChild: () => {} };
  const doc = { createElement: () => ({ setAttribute() {}, style: {}, parentNode: null }) };
  const anahtar = o.anahtar || (() => 'abc123:' + JSON.stringify(d.slides).length);
  return new Function('deck', 'window', 'document', 'arr', 'X', 'titleOf', 'gvYazi', 'gorselAnahtar', 'gorselTur', 'gqDil', 'yaziHazirSoz', 'h2cLib', 'gorselCek', 'fn', 'W', 'H', 'LY', 'gorselKos', 'console',
    'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};var QA_KRITIK={SECTION_DROPPED:1};var YK_P1={};' + YKS + IST +
    ';return { SON_QA, fqDogrula, sonQa, sonQaBulgu, sonQaBolum, sonQaSozluk, fqImza, fqTaze, fqAnahtar, fqKayitli, fqOzet, ykSinif, FQ_BILGI, FQ_DURUM_TR, set fqPaint(v) { fqPaint = v; } };')(
    d, W, doc, arr, (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), titleOf,
    (s) => (s.els || []).map((e) => e.text || '').join(' ').replace(/\s+/g, ' ').trim(), anahtar, (s) => (s.lay === 'cover' ? 'cover' : 'content'), () => o.dil || 'tr', async () => {},
    o.h2c ? async () => ({}) : async () => { throw new Error('yok'); }, async () => ({ img: o.img || IMG }), o.fn, 960, 540, LY, null, { warn() {} });
};
const ornekDeste = () => ({ id: 'deste-74', slides: [{ lay: 'cover', els: [{ text: 'Satış raporu' }] }, { lay: 'content', els: [{ text: 'Satış 2024' }, { text: 'Gelir 1.200 TL [1]' }], notes: 'GİZLİ KONUŞMACI NOTU' }, { lay: 'content', els: [{ text: 'Sonuç' }] }],
  kaynaklar: [{ sid: 'w1', n: 1, parca: [{ pid: 'p1', metin: '2024 gelir 1.200 TL' }, { pid: 'p2', metin: 'ikinci' }, { pid: 'p3', metin: 'üç' }, { pid: 'p4', metin: 'dört' }] }],
  butunluk: { istenen: ['maliyet analizi', 'risk'] } });
/* istemci fn → gerçek sunucu sonQaIsle (sahte Gemini) */
const kopru = (S, f, env) => { const fnx = async (ad, body) => { fnx.n++; fnx.son = body; assert.equal(ad, 'sunum-research'); return (await S.sonQaIsle(JSON.parse(JSON.stringify(body)), 'u1', ortam(f, env))).yanit; }; fnx.n = 0; return fnx; };

test('F1 uçtan uca: istemci isteği sunucu doğrulamasından geçer; not/kimlik gitmez; ≤3×300 parça; bulgular birleşik listeye "visual" olarak, P1/P2', async () => {
  const S = sunucu(), f = sahte(() => iyi({ bulgular: [{ code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 2, evidence: 'Satış 2024', confidence: 0.8, explanation: 'Başlık metinle uyuşmuyor.', action: 'Başlığı düzelt.' },
    { code: 'AI_WEAK_HIERARCHY', severity: 'info', slide: 3, evidence: '', confidence: 0.5, explanation: 'Zayıf hiyerarşi.' }], kapsam: [{ bolum: 'maliyet analizi', durum: 'missing', slide: null, confidence: 0.7 }, { bolum: 'risk', durum: 'covered', slide: 3, confidence: 0.6 }] }));
  const d = ornekDeste(), fnx = kopru(S, f), C = kurIstemci({ deck: d, fn: fnx, h2c: true });
  await C.sonQa(false);
  const g = fnx.son; assert.equal(g.action, 'final_qa'); assert.equal(g.did, 'deste-74'); assert.equal(g.asetatlar.length, 3); assert.ok(g.asetatlar.every((x) => x.img));
  assert.ok(!JSON.stringify(g).includes('GİZLİ KONUŞMACI NOTU'), 'konuşmacı notu gitmez'); assert.equal(g.kaynaklar[0].parca.length, 3); assert.deepEqual(g.istenen, ['maliyet analizi', 'risk']);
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

/* ========================================================================== G. YZ destek görseli */
test('G1 gorsel_uret: varsayılan kapalı; açıkken yazısız istem, etiket, sahte künye yok; deste başına ≤2; anahtarsız yapilandirilmadi', async () => {
  const govde = { action: 'gorsel_uret', v: 1, did: 'deste1', konu: 'Güneş enerjisi yatırımı', dil: 'tr' };
  const res = { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'iVBORw0KGgo=' } }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 40, candidatesTokenCount: 1290 }, modelVersion: 'gemini-3.1-flash-image' };
  let S = sunucu(), f = sahte(() => res); let r = await S.gorselUretIsle(govde, 'u1', ortam(f)); assert.equal(r.yanit.durum, 'kapali'); assert.deepEqual(f.n, {});
  const ac = { SUNUM_AI_RESIM: 'acik' };
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'tamam'); assert.deepEqual(f.n, { gemini: 1 });
  const ist = f.govde[0].g; assert.deepEqual(ist.generationConfig.responseModalities, ['IMAGE']); assert.ok(!ist.generationConfig.thinkingConfig);
  assert.match(ist.contents[0].parts[0].text, /no text, letters, words, numbers/); assert.match(ist.contents[0].parts[0].text, /no charts, graphs, tables/);
  const G = r.yanit.gorsel; assert.equal(G.kaynak, 'ai'); assert.equal(G.sentetik, true); assert.equal(G.etiket.tr, 'Yapay zekâ ile üretildi'); assert.equal(G.etiket.en, 'AI-generated'); assert.match(G.img, /^data:image\/png;base64,/);
  assert.ok(!/unsplash|wikimedia|credit|kunye|künye|author/i.test(JSON.stringify(r.yanit)), 'sahte künye yok'); assert.equal(G.kalan, 1);
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.gorsel.kalan, 0);
  r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'sinir'); assert.equal(f.n.gemini, 2, 'deste başına ≤2');
  S = sunucu(); f = sahte(() => res); r = await S.gorselUretIsle(govde, 'u1', ortam(f, Object.assign({ GEMINI_API_KEY: undefined }, ac))); assert.equal(r.yanit.durum, 'yapilandirilmadi'); assert.deepEqual(f.n, {});
  S = sunucu(); f = sahte(() => res); r = await S.gorselUretIsle(Object.assign({ konu: 'x', notlar: 'gizli' }, govde), 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'gecersiz');
  S = sunucu(); f = sahte(() => ({ status: 429 })); r = await S.gorselUretIsle(govde, 'u1', ortam(f, ac)); assert.equal(r.yanit.durum, 'kota'); assert.equal(f.n.gemini, 1);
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
test('H2 yazım yolu değişmedi: Groq yazım sınırı 2, Tavily son QA\'da çağrılmaz', () => {
  assert.ok(!/tavily/i.test(cut(srv, 'const AI_MODEL:', '/* #74 son */')), 'son QA/görsel Tavily çağırmaz');
  assert.match(srv, /AI_YON[\s\S]{0,200}yazim: \{ saglayici: "groq"/);
});

(async () => { await summary(); assert.equal(AG, 0, 'gerçek ağ çağrısı yapılmadı'); })();
