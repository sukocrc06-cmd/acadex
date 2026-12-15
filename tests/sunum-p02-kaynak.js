'use strict';
/* v1.0 Stable · Phase 02 KAYNAK SEÇİMİ (13.12.2026). KANIT TÜRÜ: Gemini/Groq TAKLİT (planlayıcı ve yazım yanıtı P02 gerçek kabulünün kayıtlı GERÇEK yanıtları,
   tests/fixtures/sunum-p02-kok.json); Tavily yanıtları P02 gerçek kabulünün kayıtlı GERÇEK sonuçları (tests/fixtures/sunum-p02-ks.json, sırayla yeniden oynatılır;
   yeni 4. sorgunun gerçek sonucu YOK: ML'nin 4. kaydı eski sorguya aittir). Gerçek çağrı yok. El yapımı kaynak kullanılmaz.
   Soru: kullanıcının verdiği girdilerin kanıtı (kalemlerin dönen varlık olduğunu sıralayan cümle) 7 kaynaklık bütçede korunuyor mu, ve hesap kurulunca
   modelin yanlış toplamı/oranları teslimde kalıyor mu. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV = readSource('supabase/functions/sunum-research/index.ts');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-p02-kok.json'), 'utf8'));
const TV = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-p02-ks.json'), 'utf8'));
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const KAPAT = 'if (gGirdi.length >= GK_MIN && web.length > 7) {';      /* mutasyon: girdi kanıtı koruması kapalı */
assert.equal(SRV.split(KAPAT).length, 2, 'koruma bloğu bulunamadı');
const zincir = () => { const p = new Proxy(function () {}, { get: (t, k) => (k === 'then' ? (a) => a({ data: null, error: null }) : k === 'maybeSingle' || k === 'single' ? async () => ({ data: null, error: null }) : () => p) }); return p; };

const isle = async (konu, o) => { o = o || {}; const q = Object.assign({}, FX[konu].istek), kaynak = o.kapali ? SRV.split(KAPAT).join('if (false) {') : SRV;
  q.instructions = (o.degis || []).reduce((t, [a, b]) => t.split(a).join(b), q.instructions); if (o.ek) q.instructions += ' ' + o.ek;
  let n = 0; const iz = { tavily: 0 };
  const metin = (t) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 9, candidatesTokenCount: 9 }, modelVersion: 'kayit' }), headers: { get: () => null } });
  const yok = { ok: false, status: 503, text: async () => '{}', json: async () => ({}), headers: { get: () => null } };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) { iz.tavily++; const r = TV[konu][n++]; return r ? { ok: true, status: 200, json: async () => r } : yok; }
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents.map((c) => c.parts.map((p) => p.text || '').join('')).join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/plan web research/i.test(sys)) return metin(FX[konu].arama); if (/SOURCES:/.test(us)) return metin(FX[konu].yazim); return yok; }
    return yok; };
  const ENV = { SUPABASE_SERVICE_ROLE_KEY: 'yerel', GEMINI_API_KEY: 'k', TAVILY_API_KEY: 'k' };
  let h = null; new Function('createClient', 'Deno', 'fetch', derle(kaynak))(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u' } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), { serve: (y) => { h = y; }, env: { get: (y) => ENV[y] || '' } }, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => {};
  try { const res = await h(new Request('http://y/', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify({ action: 'research', ...q, tone: 'academic', meaningCheck: false, expandNotes: false }) })); iz.st = res.status; iz.j = await res.json().catch(() => null); }
  finally { console.log = lg; console.warn = w; console.error = e; }
  return iz; };
const siteler = (r) => (r.j.sources || []).map((s) => String(s.url).replace(/^https?:\/\/(www\.)?/, '').split('/')[0]);
const tablo = (r) => { const s = (r.j.slides || []).find((x) => x.table && x.table.rows.some((y) => /^Current ratio/.test(y[0]))); return s ? { s, satir: (a) => (s.table.rows.find((y) => String(y[0]).startsWith(a)) || [])[2] } : null; };
const YANLIS = ['190,000', '110,000', '1.80', '1.10'];
const PE = [['prepaid costs', 'prepaid expenses']];      /* kaynakların kullandığı sözcük */

test('KS1 ÖZGÜN Financial (prepaid costs, değiştirilmedi): kaynak sözcüğünden bağımsız, kullanıcı girdileri sözleşmeyle bağlanır → toplam 200.000, cari 2, hızlı varlıklar 120.000, asit-test 1,2, alternatif 1,3; bütçe 7, ≤4 sorgu', async () => {
  const a = await isle('finance'); assert.equal(a.st, 200); assert.ok(a.tavily <= 4); assert.ok(a.j.sources.length <= 7);
  const t = tablo(a); assert.ok(t, 'hesap tablosu yok'); const g = (x) => (t.s.table.rows.find((y) => String(y[0]).startsWith(x)) || [])[2];
  assert.equal(g('Current assets'), '$200,000'); assert.equal(g('Current ratio'), '2'); assert.equal(g('Quick assets'), '$120,000'); assert.equal(g('Quick ratio |') || t.satir('Quick ratio'), '1.2'); assert.equal(g('Quick ratio (only inventory excluded)'), '1.3');
  assert.ok(!a.j.engine.ortak.eksik.some((e) => /current ratio|quick ratio/i.test(e.olcu)), JSON.stringify(a.j.engine.ortak.eksik));
  YANLIS.forEach((k) => assert.ok(!JSON.stringify(a.j.slides).includes(k), 'kalan yanlış değer: ' + k));
});
test('KS2 hesap kaynak seçiminden bağımsız (koruma kapalıyken de aynı sonuç); formül dayanağı olan kaynak kimliği asetata bağlanır, girdi kökeni kullanıcıdır', async () => {
  const a = await isle('finance'), b = await isle('finance', { kapali: true }); const ta = tablo(a), tb = tablo(b);
  assert.ok(ta && tb); assert.deepEqual(ta.s.table.rows.map((r) => r[2]), tb.s.table.rows.map((r) => r[2]));
  assert.ok(ta.s.src.length >= 1 && ta.s.src.every((n) => a.j.sources.some((x) => +x.id === +n)), JSON.stringify(ta.s.src)); assert.match(String(ta.s.table.rows[0][0]), /^Inputs \(given in the request\)/);
});
test('KS3 doğru hesap kurulunca yanlış toplam/oranlar teslimde kalmaz (slayt, madde, KPI ve konuşmacı notu); slayt sayısı ve model başlığı korunur', async () => {
  const r = await isle('finance'), t = tablo(r);
  YANLIS.forEach((k) => assert.ok(!JSON.stringify(r.j.slides).includes(k), 'kalan yanlış değer: ' + k)); assert.ok(t.s.title); assert.equal(r.j.slides.length, 12);
  assert.match(t.s.notes, /Definition note: quick assets are cash \+ short-term investments \+ receivables/); assert.match(t.s.notes, /Assumption: receivables are taken as net of allowances/);
});
test('KS4 birden fazla geçerli tanım: asit-test esas tanımla 1,2 (hızlı varlıklar), yalnız stoku çıkaran alternatif ayrı satırda 1,3; tek tanımlı cari oranda tanım notu yok', async () => {
  const r = await isle('finance'), t = tablo(r); assert.equal(t.satir('Quick ratio'), '1.2');
  assert.equal((t.s.table.rows.find((y) => String(y[0]).startsWith('Quick ratio (only inventory excluded)')) || [])[2], '1.3'); assert.ok(!/Definition note: [^.]*Current ratio/i.test(t.s.notes));
});
test('KS5 farklı girdiler yeniden hesaplanır (1,25 / 0,625); reklam gideri cari varlığa girmez; istekte dışlanan kalem düşer; birim/sıfır payda hesabı reddeder (sayı uydurulmaz)', async () => {
  const yeni = [['cash = 40000', 'cash = 15000'], ['short-term investments = 20000', 'short-term investments = 5000'], ['receivables = 60000', 'receivables = 30000'], ['inventory = 70000', 'inventory = 45000'], ['prepaid costs = 10000', 'prepaid expenses = 5000'], ['current liabilities = 100000', 'current liabilities = 80000']];
  const a = await isle('finance', { degis: yeni }), t = tablo(a); assert.ok(t); assert.equal(t.satir('Current ratio'), '1.25'); assert.equal(t.satir('Quick ratio'), '0.625');
  const b = await isle('finance', { degis: [['current liabilities = 100000 $', 'advertising expense = 30000 $; current liabilities = 100000 $']] }), tb = tablo(b); assert.equal(tb.satir('Current ratio'), '2'); assert.match(tb.s.notes, /Not used[^.]*advertising expense/);
  const c = await isle('finance', { degis: [['current liabilities = 100000 $', 'current liabilities = 100000 $. Current assets include cash but exclude inventory']] }), tc = tablo(c); assert.equal(tc.satir('Current ratio'), '1.3');
  const d = await isle('finance', { degis: [['current liabilities = 100000 $', 'current liabilities = 0 $']] }); assert.equal(tablo(d), null, 'sıfır payda: oran yok'); assert.ok(!JSON.stringify(d.j.slides).includes('Infinity'));
  const e = await isle('finance', { degis: [['inventory = 70000 $', 'inventory = 70000 EUR']] }); assert.equal(tablo(e), null, 'birim uyumsuz: toplam yok');
});
test('KS6 koruma sınırları: ilk 3 sıra dokunulmaz, değişen en çok 2, bütçe ≤ 7, ≤4 sorgu; hepsi mutasyonsuz sıraya göre', async () => {
  const a = await isle('finance', { degis: PE }), b = await isle('finance', { degis: PE, kapali: true });
  /* P02-KAPANIŞ B: teslimdeki kaynak listesi artık yalnız atıf alan kaynaklardır (hesap asetatında doğrulanmamış model atfı taşınmaz); bu yüzden sıra DEĞİL kimlik karşılaştırılır: ilk 3 kimlik her ikisinde de tutulan (butce.tutulan), görünen ilk 3'ün siteleri kimliğe göre aynı */
  const byId = (r) => Object.fromEntries((r.j.sources || []).map((s) => [s.id, String(s.url).replace(/^https?:\/\/(www\.)?/, '').split('/')[0]])); const ia = byId(a), ib = byId(b);
  [1, 2, 3].forEach((i) => assert.ok(a.j.engine.butce.tutulan.includes(i) && b.j.engine.butce.tutulan.includes(i), 'kimlik ' + i + ' tutulmalı')); [1, 2, 3].filter((i) => ia[i]).forEach((i) => assert.equal(ia[i], ib[i], 'ilk 3 kimlik aynı siteyi göstermeli: ' + i));
  const fark = siteler(a).filter((s) => !siteler(b).includes(s)); assert.ok(fark.length >= 1 && fark.length <= 2, fark.join(','));
  assert.ok(a.j.sources.length <= 7 && a.tavily <= 4);
});
test('KS7 ML (kullanıcı girdisi yok): koruma devreye girmez, seçim mutasyonlu/mutasyonsuz aynı; 10 gereksinim yeni ASPECTS ile sorgu ve seçime yansır (gerçek ML Tavily sonuçları)', async () => {
  const a = await isle('ml'), b = await isle('ml', { kapali: true });
  assert.equal(a.st, 200); assert.equal(a.j.engine.girdiKanit, undefined); assert.deepEqual(siteler(a), siteler(b)); assert.ok(a.tavily <= 4);
  const BL = [/denetimli/i, /denetimsiz/i, /do[ğg]rusal/i, /lojistik/i, /karar a[ğg]/i, /random forest/i, /\bsvm\b|support vector/i, /nearest|\bknn\b/i, /k-?means/i, /sinir a[ğg]|neural/i];
  const tv = TV.ml.flatMap((x) => x.results), sec = a.j.sources.map((s) => tv.find((x) => x.url === s.url)).filter(Boolean);
  assert.ok(BL.every((re) => sec.some((x) => re.test(x.raw_content))), 'her gereksinimin seçili kaynakta en az bir kaynağı olmalı');
});

summary();
