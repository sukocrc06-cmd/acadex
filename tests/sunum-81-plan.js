/* ==========================================================================
   ACADEX — #81 L-31 PLAN "HARF" REDDİ TANISI (tests/sunum-81-plan.js)

   NEDEN VAR (04.12.2026, #81, #80 T03/T05): Gemini planı "harf" kuralıyla (TR girdi, ≥40 harf, hiç Türkçe harf yok) düştü;
   günlükte plan metni yazılmadığından (gizlilik) planın ASCII'ye katlanmış Türkçe mi yoksa İngilizce mi olduğu bilinemedi.
   Kural DEĞİŞMEDİ (plan yine bütünüyle düşer, deterministik plan sürer); yalnız tür kodu eklendi: harfTur / günlükte harf_tur.
   Canlı doğrulama: NOT VERIFIED (sunucu elle deploy bekler; T01–T10 yeniden üretilmez).
   Çalıştırma:  node tests/sunum-81-plan.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { makeRunner, loadFromSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ROOT = path.join(__dirname, '..');
const N = ['upHarfTur', 'upDogrula', 'PLAN_KIND', 'aiTemiz', 'UP_TUR', 'UP_AMAC', 'upSayilar', 'upKok', 'UP_YASAK', 'upYasakKok', 'UP_TEKRAR', 'upKacinUygun', 'UP_TR_HARF', 'UP_EN_SOZ', 'UP_TR_ASCII', 'upSayiTur'];
const YOL = 'supabase/functions/sunum-research/index.ts';
const srv = fs.readFileSync(path.join(ROOT, YOL), 'utf8').replace(/\r\n/g, '\n');
const yukle = (src) => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p81-')); fs.mkdirSync(path.join(tmp, 'x')); fs.writeFileSync(path.join(tmp, 'x', 'i.ts'), src);
  try { return loadFromSource(path.relative(ROOT, path.join(tmp, 'x', 'i.ts')), N); } finally { fs.rmSync(tmp, { recursive: true, force: true }); } };
const S = loadFromSource(YOL, N);
const planJ = (bolumler) => JSON.stringify({ v: 1, tur: null, amac: null, kitle: '', sira: bolumler.map((b) => ({ bolum: b, tur: 'list', arastir: false })), kacin: [] });
const GIRDI = { girdi: 'Dört günlük çalışma haftası: şirket için öneri ve geçiş planı', not: '', dil: 'tr' };
const TR = ['Mevcut çalışma düzeni', 'Dört günlük haftanın etkisi', 'Pilot çalışmalardan çıkarımlar', 'Geçiş için öneriler', 'Sonuç ve karar'];
const ASCII = TR.map((t) => t.replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]));
const EN = ['Overview of the current schedule', 'Impact of the four-day week', 'Lessons from pilot studies', 'Recommendations for the transition', 'Conclusion and next steps'];

test('A1 tür kodu: İngilizce plan "en", ASCII\'ye katlanmış Türkçe "ascii_tr"; plan her ikisinde de düşer', () => {
  const a = S.upDogrula(planJ(ASCII), 5, GIRDI), e = S.upDogrula(planJ(EN), 5, GIRDI);
  assert.equal(a.plan, null); assert.equal(a.neden, 'harf'); assert.equal(a.harfTur, 'ascii_tr');
  assert.equal(e.plan, null); assert.equal(e.neden, 'harf'); assert.equal(e.harfTur, 'en');
});
test('A2 negatif: doğru harfli TR plan ve EN deste etkilenmez; harfTur yalnız harf reddinde', () => {
  const t = S.upDogrula(planJ(TR), 5, GIRDI); assert.ok(t.plan); assert.equal(t.harfTur, undefined);
  assert.ok(S.upDogrula(planJ(EN), 5, Object.assign({}, GIRDI, { dil: 'en' })).plan);
  assert.equal(S.upHarfTur('Mevcut durum ve oneriler, sonuc'), 'ascii_tr', 'tek İngilizce benzeri sözcük yetmez');
});
test('A3 günlük: harf_tur alanı plan günlüğünde, metin yok', () => {
  assert.match(srv, /sayi_tur: ozet\.sayiTur, harf_tur: ozet\.harfTur, enjekte:/);
  assert.match(srv, /neden: v\.neden, sayiTur: v\.sayiTur \|\| null, harfTur: v\.harfTur \|\| null/);
});
test('M1 mutasyon: EN dalı kaldırılınca İngilizce plan ascii_tr sanılır', () => {
  const M = srv.replace('return en >= 2 && en > tr ? "en" : "ascii_tr";', 'return en >= 99 ? "en" : "ascii_tr";'); assert.notEqual(M, srv);
  assert.equal(yukle(M).upDogrula(planJ(EN), 5, GIRDI).harfTur, 'ascii_tr');
});
/* B — #81-R1 L-31: ayrım gücü (yalnız tanı; kural gevşemez) */
const TR_ALINTI = ['Case study: pilot calismanin sonuclari', 'Key bulgular ve oneriler', 'Ilk asama: pilot tasarimi ve hedeflerin belirlenmesi', 'Maliyet analizi ve gecis plani', 'Sonuc ve karar'];
const EN_PILOT = ['Pilot design and goals', 'Overview of the pilot results', 'Cost analysis for the rollout', 'Risks and mitigation', 'Conclusion and next steps'];
test('B1 alıntı İngilizce sözcüklü ASCII Türkçe plan "ascii_tr"; "Pilot" içeren gerçek İngilizce plan "en"; ikisi de düşer', () => {
  const a = S.upDogrula(planJ(TR_ALINTI), 5, GIRDI), e = S.upDogrula(planJ(EN_PILOT), 5, GIRDI);
  assert.equal(a.neden, 'harf'); assert.equal(a.harfTur, 'ascii_tr'); assert.equal(a.plan, null);
  assert.equal(e.neden, 'harf'); assert.equal(e.harfTur, 'en'); assert.equal(e.plan, null);
});
test('B2 kural gevşemedi: doğru harfli TR plan geçer, ASCII TR plan Türkçe işaretleri ne kadar güçlü olursa olsun düşer', () => {
  assert.ok(S.upDogrula(planJ(TR), 5, GIRDI).plan);
  assert.equal(S.upDogrula(planJ(ASCII.map((t) => t + ' ve degerlendirmesi')), 5, GIRDI).plan, null);
});
test('M2 mutasyon: Türkçe işaret sayımı kaldırılınca alıntılı ASCII Türkçe plan "en" sanılır (B1 düşer)', () => {
  const M = srv.replace('return en >= 2 && en > tr ? "en" : "ascii_tr";', 'return en >= 2 ? "en" : "ascii_tr";'); assert.notEqual(M, srv);
  assert.equal(yukle(M).upDogrula(planJ(TR_ALINTI), 5, GIRDI).harfTur, 'en');
});
summary();
