/* INTEGRITY RECOVERY v3.1 · P0-01: kaynak adayı tekilleştirme. Aynı belge birden çok sorguda / izleme parametresiyle / sondaki eğik çizgiyle dönünce
   (1) tek belge sayılır (kopya "bağımsız" değil), (2) farklı yayınlar aynı alan adında birleşmez, (3) gerçek kaynak yetersizliği 422 few_sources olarak KALIR,
   (4) konu dışı eleme kopyaları "yeterli konuya uygun aday" diye saymaz (ilk canlı gerileme: 4 dosya 422). Sağlayıcılar taklit; canlı çağrı yok. */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { modul } = require('./_sunucu-modul.js');
const { kos, G, F21, SRV_K, derle } = require('./_ar-kos.js');
const M = modul(['urlAnahtar', 'tekilleKaynak', 'konudaBagimsiz', 'TAKIP_PARAM', 'sameStory']);

test('A1 urlAnahtar: aynı belgenin biçimleri tek anahtar (protokol, www, parça, izleme parametresi, sondaki eğik çizgi, varsayılan port, index.html, sorgu sırası)', () => {
  const k = M.urlAnahtar, a = k('https://www.Example.org/papers/heat-islands?utm_source=x&id=7');
  [ 'http://example.org/papers/heat-islands/?id=7', 'https://example.org:443/papers/heat-islands?id=7#sonuc', 'https://example.org/papers/heat-islands?fbclid=abc&id=7&utm_medium=mail', 'https://example.org//papers//heat-islands/?id=7' ].forEach((u) => assert.equal(k(u), a, u));
  assert.equal(k('https://example.org/a/index.html'), k('https://example.org/a/'));
});
test('A2 urlAnahtar: FARKLI yayınlar ayrı kalır (yol, anlamlı sorgu parametresi, farklı alan adı, farklı bağlantı noktası)', () => {
  const k = M.urlAnahtar;
  assert.notEqual(k('https://example.org/papers/a'), k('https://example.org/papers/b'));
  assert.notEqual(k('https://example.org/view?id=7'), k('https://example.org/view?id=8'));
  assert.notEqual(k('https://example.org/view?doi=10.1/x'), k('https://example.org/view'));
  assert.notEqual(k('https://example.org/a'), k('https://example.com/a'));
  assert.notEqual(k('https://example.org:8080/a'), k('https://example.org/a'));
});
test('A3 tekilleKaynak: 3 sorgudan gelen aynı belge TEK kayıt; en iyi puan, en uzun içerik, sorgu kökenleri (_qs) ve sayı (_dup) korunur; farklı belge kopyalanmaz', () => {
  const r = (url, q, score, content) => ({ url, title: 'T', content, raw_content: content, score, _q: q });
  const t = M.tekilleKaynak([r('https://x.org/a?utm_source=1', 0, 0.5, 'kısa'), r('https://www.x.org/a/', 1, 0.9, 'daha uzun bir içerik metni'), r('https://x.org/a#bolum', 2, 0.7, 'orta'), r('https://x.org/b', 0, 0.6, 'başka belge')]);
  assert.equal(t.gelen, 4); assert.equal(t.tekil, 2); const a = t.liste[0];
  assert.deepEqual(a._qs.slice().sort(), [0, 1, 2]); assert.equal(a._dup, 2); assert.equal(a.score, 0.9); assert.equal(a.raw_content, 'daha uzun bir içerik metni'); assert.equal(t.liste[1].url, 'https://x.org/b');
});
test('A4 konudaBagimsiz: konu dışı sayılmaz, aynı haberin başka sitedeki kopyası (sameStory) iki kez sayılmaz', () => {
  const h = 'The city council released a long report describing street trees, canopy cover, surface temperatures, night time cooling and the cost of planting programmes in many neighbourhoods across the whole metropolitan area during the last decade of monitoring, and it also compares irrigation schedules, species choices and maintenance budgets between districts that were planted early and districts that were planted later.';
  const L = [{ url: 'https://a.org/1', content: h, _kd: false }, { url: 'https://b.org/2', content: h, _kd: false }, { url: 'https://c.org/3', content: 'A completely different paper about reflective membranes on commercial roofs, pumped storage hydropower and municipal tariffs for wastewater treatment plants in several coastal provinces.'.repeat(2), _kd: false }, { url: 'https://d.org/4', content: 'x', _kd: true }];
  assert.equal(M.konudaBagimsiz(L), 2);
});

/* ---- gerçek işleyici (taklit sağlayıcı): üretim ---- */
const ONTOPIC = F21.srcs[0], OFF = { url: 'https://www.tax-policy-institute.org/papers/corporate-tax-rates', title: 'Corporate tax rates and investment', snippet: 'Corporate tax rates', date: '2022', text: 'This paper analyses corporate tax rates, depreciation rules and the effect on capital investment across advanced economies using firm-level panel data. '.repeat(12) };
const kopya = (s, u, i) => Object.assign({}, s, { url: u });
const uret = async (srcs, ek) => { const r = await kos(G(Object.assign({ action: 'research' }, ek || {})), { srcs }); return r; };
test('B1 P0-01 yeniden üretim: aynı konuya uygun sayfa üç adreste (izleme parametresi / eğik çizgi / parça) dönüyor + tek konu dışı sayfa → 200 (eskiden 422 few_sources); konuya uygun sayfa TEK sayılır', async () => {
  const u = ONTOPIC.url, S = [ONTOPIC, kopya(ONTOPIC, u + '?utm_source=news'), kopya(ONTOPIC, u + '/'), kopya(ONTOPIC, u + '#bolum-2'), OFF];
  const r = await uret(S); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 200)); assert.ok(r.j.sources.length >= 2);
  const es = r.j.sources.filter((s) => /dergipark/.test(s.url)).length; assert.equal(es, 1, 'aynı belge tek kaynak: ' + es);
  assert.ok(r.j.engine.tekil && r.j.engine.tekil.kopya > 0 && r.j.engine.tekil.tekil < r.j.engine.tekil.gelen, JSON.stringify(r.j.engine.tekil));
});
test('B2 karşı örnek: GERÇEK kaynak yetersizliği 422 few_sources olarak kalır (tek belge, her sorguda aynı sayfa)', async () => {
  const u = ONTOPIC.url, r = await uret([ONTOPIC, kopya(ONTOPIC, u + '?utm_source=a'), kopya(ONTOPIC, u + '/')]);
  assert.equal(r.status, 422); assert.equal(r.j.code, 'few_sources');
});
test('B3 karşı örnek: aynı alan adındaki İKİ FARKLI yayın birleşmez (ikisi de kaynak olur)', async () => {
  const A = ONTOPIC, B = F21.srcs[1], C = Object.assign({}, B, { url: new URL(A.url).origin + '/baska/yayin-2', title: 'Başka yayın', text: B.text });
  const r = await uret([A, C, B, F21.srcs[2]]);
  assert.equal(r.status, 200); const hosts = r.j.sources.map((s) => new URL(s.url).origin + new URL(s.url).pathname); assert.ok(hosts.includes(A.url.split('?')[0]) && hosts.includes(new URL(A.url).origin + '/baska/yayin-2'), hosts.join(' | '));
});
test('B4 sağlam konuya uygun kaynak varken konu dışı sayfa seçilmez (üç farklı konuya uygun belge)', async () => {
  const r = await uret([F21.srcs[0], F21.srcs[1], F21.srcs[2], F21.srcs[3], OFF]); assert.equal(r.status, 200);
  assert.ok(!r.j.sources.some((s) => /tax-policy-institute/.test(s.url)), 'konu dışı sayfa seçildi: ' + r.j.sources.map((s) => s.url).join(' | '));
});
test('M mutasyon: v3.1 düzeltmesi geri alınırsa (tekilleştirme yok + satır sayısıyla sayım) B1 yeniden 422 verir; tek başına sayım değişikliği de kopyayı bağımsız saymaz (iki katman)', async () => {
  const mutTek = SRV_K.replace(/const tek = tekilleKaynak\(([\s\S]*?)\);      \/\* v3\.1 P0-01[^\n]*\n/, (m, ic) => 'const tek = { liste: (' + ic + '), gelen: 0, tekil: 0 };\n'); assert.notEqual(mutTek, SRV_K);
  const mutSay = SRV_K.replace('konudaBagimsiz(all) < 3)', 'all.filter((x) => !x._kd).length < 3)'); assert.notEqual(mutSay, SRV_K);
  const u = ONTOPIC.url, S = [ONTOPIC, kopya(ONTOPIC, u + '?utm_source=news'), kopya(ONTOPIC, u + '/'), OFF];
  const orijinal = await kos(G({ action: 'research' }), { srcs: S, kaynak: derle(mutSay.replace(/const tek = tekilleKaynak\(([\s\S]*?)\);      \/\* v3\.1 P0-01[^\n]*\n/, (m, ic) => 'const tek = { liste: (' + ic + '), gelen: 0, tekil: 0 };\n')) });
  assert.equal(orijinal.status, 422, 'v2 davranışı (tekilleştirme yok + satır sayısı) 422 verir: ' + orijinal.status);
  for (const k of [mutTek, mutSay]) { const r = await kos(G({ action: 'research' }), { srcs: S, kaynak: derle(k) }); assert.equal(r.status, 200, 'iki katmandan biri tek başına da yeter (kopya içerik/adres): ' + r.status); }
});
summary();
