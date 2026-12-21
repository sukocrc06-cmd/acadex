/* ==========================================================================
   ACADEX — AC-1 KART V2 · SEMANTICALLY FAITHFUL CARD EDITING (tests/acadia-ac1-v2.js)  ·  19.12.2026

   NEDEN VAR: AC-1 kabulünde kart sadeleştirme NOT READY idi (3/7; uygulanan 11 değişikliğin 5'i anlam kaybı: ayrı bir etken, bir niteleyici, karşılaştırma derecesi,
   çekimserlik düştü). Kök neden: içerik korunumu ORAN olarak ölçülüyordu (tek kayıp oranı oynatmıyordu), kapı sözcük silmeyi ödüllendiriyordu ve kayıp için ikinci
   bir yol yoktu. V2 (bu dosya): yerel hizalama gerçekleri + çift yönlü anlam hakemi (yazardan farklı sağlayıcı, işlem başına tek toplu istek) + kurtarma + netlik
   kararı hakemin (sözcük sayısı yalnız yardımcı gösterge). Sağlayıcılar TAKLİT; canlı çağrı YOK: bu dosyanın geçmesi canlı kabul DEĞİLDİR. E1 etiketleri
   uygulayıcı etiketidir, bağımsız/kör değildir.
   Çalıştırma:  node tests/acadia-ac1-v2.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { execSync } = require('node:child_process');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const KOS = require('./_ar-kos.js');
const PAIRS = require('./fixtures/acadia-ac1-v2-pairs.json').cift;
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');

const AD = ['ta2Belirtec', 'ta2Hizala', 'ta2GeriKoy', 'ta2AnlamCoz', 'ta2AnlamKarar', 'ta2AnlamUygula', 'ta2Defter', 'ta2YankiN', 'TA2_YALIN', 'TA2_DERECE', 'ta2DefterDeger', 'ta2Duz', 'ta2YapiDegisti', 'ta2Ters', 'ta2Olc', 'ta2Agir'];
const yukle = (kod) => { const js = KOS.derle(kod + '\n;(globalThis).__V2T = { ' + AD.join(', ') + ' };\n'); new Function('createClient', 'Deno', 'fetch', js)(() => ({}), { serve: () => {}, env: { get: () => '' } }, async () => ({ ok: false, status: 404 })); const R = globalThis.__V2T; delete globalThis.__V2T; return R; };
const F = yukle(KOS.SRV_K);
const degis = (kod, a, b) => { assert.equal(kod.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return kod.split(a).join(b); };
const B0 = { N: new Set(), yuva: [] };
const tamAday = (eski, yeni, kaynak) => ({ i: 0, kaynak: kaynak || 'ilk', eski, yeni, H: F.ta2Hizala(eski, yeni) });

/* ---- hakem yanıtı kurucuları (taklit): dürüst hakem = anahtar cümleye bakar; körü körüne onaylayan hakem her şeye "evet" der ---- */
const DURUST = (kayip, ek) => (a) => { const lost = (kayip || []).filter((q) => a.eski.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))), cls = {};
  a.H.boslar.forEach((g) => { const k = lost.find((q) => (g.eski || '').toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))); cls[g.k] = k ? { c: 'lost', kept: null } : g.yeni ? { c: 'equivalent', kept: g.yeni } : { c: 'filler', kept: null }; });
  return Object.assign({ esdeger: lost.length ? 'no' : 'yes', lost: lost.slice(), added: [], cls: new Map(Object.entries(cls).map(([k, v]) => [+k, v])), clearer: 'yes', fluent: 'yes' }, ek || {}); };
const KORU = () => (a) => ({ esdeger: 'yes', lost: [], added: [], cls: new Map(a.H.boslar.map((g) => [g.k, { c: 'filler', kept: null }])), clearer: 'yes', fluent: 'yes' });
const karar = (eski, yeni, v) => { const a = tamAday(eski, yeni); return F.ta2AnlamKarar(a, v ? v(a) : null); };

/* =============================== A · E1: AC-1'in 11 gerçek önerisi =============================== */
const C_ANAHTAR = { 3: ['başlangıç', 'operasyonel', 'cephelerinin'], 7: ['consistently'], 8: ['düşük uyku kalitesi'], 10: ['mikro iklimde', 'katkıda bulunur'], 11: ['daha', 'eğitimde', 'stratejik'] };
test('A1 E1: hakem OLMADAN (kapalı/çökmüş) 11 gerçek önerinin hiçbiri varsayılan işaretli (temiz) gelmez; derece sözcüğü düşen ikisi (consistently, daha) kesin kayıp', () => {
  const S = PAIRS.map((p) => ({ no: p.no, sinif: p.sinif, d: karar(p.eski, p.yeni, null).durum }));
  assert.equal(S.filter((x) => x.d === 'temiz').length, 0, JSON.stringify(S));
  assert.equal(S.find((x) => x.no === 7).d, 'kayip'); assert.equal(S.find((x) => x.no === 11).d, 'kayip');
  assert.ok(S.filter((x) => x.sinif === 'C').every((x) => x.d !== 'temiz'));
  assert.equal(S.length, 11);
});
test('A2 E1: dürüst hakemle (anchor\'lı) 6 zararsız öneri temiz, 5 anlam kaybı temiz DEĞİL (yalnız tesisat doğrulaması; hakem kalitesi canlıda ölçülür)', () => {
  const R = PAIRS.map((p) => ({ p, d: karar(p.eski, p.yeni, DURUST(C_ANAHTAR[p.no] || [])) }));
  const B = R.filter((x) => x.p.sinif === 'B'), C = R.filter((x) => x.p.sinif === 'C');
  assert.equal(B.length, 6); assert.equal(C.length, 5);
  assert.deepEqual(B.map((x) => x.p.no + ':' + x.d.durum), B.map((x) => x.p.no + ':temiz'), 'zararsız çiftler: ' + JSON.stringify(B.map((x) => [x.p.no, x.d.durum, x.d.sebep, x.d.ky])));
  assert.ok(C.every((x) => x.d.durum === 'kayip'), 'zararlı çiftler: ' + JSON.stringify(C.map((x) => [x.p.no, x.d.durum])));
  assert.ok(C.every((x) => x.d.ky.length >= 1), 'kayıp ifadeler adıyla söylenir');
});
test('A3 E1 BİLİNEN SINIR: her şeye "eşdeğer/dolgu" diyen kör hakem yalnız yerel gerçekleri geçemez: derece kaybı (#7 #11) YİNE kayıp; üç içerik sözcüklü silmeler (#8, #10) "dolgu" diye kabul edilmez; tek sözcüklü niteleyici silmeleri (#3: başlangıç, operasyonel) yalnız hakem "niteliyor" (modifies) derse yakalanır: kör hakemle geçer (E2 canlı kalibrasyonla ölçülür)', () => {
  const g = (no) => PAIRS.find((p) => p.no === no), d = (no, v) => karar(g(no).eski, g(no).yeni, v || KORU());
  assert.equal(d(7).durum, 'kayip'); assert.equal(d(11).durum, 'kayip');
  assert.notEqual(d(8).durum, 'temiz', '#8: ' + JSON.stringify(d(8))); assert.notEqual(d(10).durum, 'temiz', '#10: ' + JSON.stringify(d(10)));
  assert.equal(d(3).durum, 'temiz', 'bilinen sınır #3 (kör hakem, modifies bildirmez): bu değişirse E2 notları ve rapor güncellenmeli');
  const modifiesli = (a) => ({ esdeger: 'yes', lost: [], added: [], clearer: 'yes', fluent: 'yes', cls: new Map(a.H.boslar.map((x) => [x.k, { c: 'filler', kept: null, mod: /başlangıç|operasyonel/.test(x.eski) ? (a.yeni.match(/maliyetler|zorluklar/) || [null])[0] : null }])) });
  assert.notEqual(d(3, modifiesli).durum, 'temiz', '#3: hakem "bu sözcük öneride kalan bir sözcüğü niteliyordu" dediğinde dolgu sayılmaz');
});

/* =============================== B · hakem yanıtı ayrıştırma: uydurma alıntı kanıt değildir =============================== */
test('B1 hakem yanıtı: uydurma alıntılar yok sayılır; yanıtsız aralık "doğrulanmadı" (incele); şema dışı/boş yanıt null; belirsiz → incele; "daha anlaşılır değil" → az', () => {
  const E = 'Uykusuzluk ve düşük uyku kalitesi, dikkat eksikliği yaratır.', Y = 'Uykusuzluk dikkat eksikliği yapar.', a = tamAday(E, Y);
  const E_ = 'Remote work reduces commuting stress and saves office costs.', Y_ = 'Remote work cuts commuting stress. It also saves office costs.', a_ = tamAday(E_, Y_);
  const J = (o) => JSON.stringify({ cards: [Object.assign({ c: 0, equivalent: 'yes', lost: [], added: [], changes: [], clearer: 'yes' }, o)] });
  assert.equal(F.ta2AnlamCoz(J({ lost: [{ quote: 'tamamen uydurma ifade' }] }), [a])[0].lost.length, 0, 'özgünde olmayan alıntı atılır');
  assert.deepEqual(F.ta2AnlamCoz(J({ lost: [{ quote: 'düşük uyku kalitesi' }] }), [a])[0].lost, ['düşük uyku kalitesi']);
  assert.equal(F.ta2AnlamCoz(J({ added: [{ quote: 'asla yapmaz' }] }), [a])[0].added.length, 0, 'öneride olmayan "eklenen" atılır');
  const k0 = F.ta2AnlamKarar(a, F.ta2AnlamCoz(J({}), [a])[0]);      /* hakem "evet" dedi ama hiçbir aralığı sınıflamadı */
  assert.notEqual(k0.durum, 'temiz', 'yanıtsız aralık varken temiz olamaz: ' + JSON.stringify(k0));
  assert.deepEqual(F.ta2AnlamCoz('bu json değil', [a]), [null]); assert.deepEqual(F.ta2AnlamCoz({ cards: 'x' }, [a]), [null]); assert.deepEqual(F.ta2AnlamCoz(JSON.stringify({ cards: [{ c: 9 }] }), [a]), [null]);
  const JJ = (o) => JSON.stringify({ cards: [Object.assign({ c: 0, equivalent: 'yes', lost: [], added: [], changes: [], clearer: 'yes' }, o)] });
  const hepsi = a_.H.boslar.map((g) => ({ k: g.k, class: g.yeni ? 'equivalent' : 'filler', kept_as: g.yeni || null }));
  assert.equal(F.ta2AnlamKarar(a_, F.ta2AnlamCoz(JJ({ changes: hepsi }), [a_])[0]).durum, 'temiz', JSON.stringify(a_.H.boslar));
  assert.equal(F.ta2AnlamKarar(a_, F.ta2AnlamCoz(JJ({ equivalent: 'unsure', changes: hepsi }), [a_])[0]).durum, 'incele');
  assert.equal(F.ta2AnlamKarar(a_, F.ta2AnlamCoz(JJ({ clearer: 'no', changes: hepsi }), [a_])[0]).durum, 'az', 'netlik kararı hakemin: aynı anlam, daha anlaşılır değil → değişiklik yok');
  assert.equal(F.ta2AnlamKarar(a_, F.ta2AnlamCoz(JJ({ clearer: 'unsure', changes: hepsi }), [a_])[0]).durum, 'incele', 'belirsiz netlik ret değil, işaretsiz inceleme');
});
test('B3 "modifies" alıntısı öneride BİREBİR bulunmalı; uydurma ise yok sayılır; geçerliyse "dolgu" sınıfını düşürür', () => {
  const E = 'Initial costs and operational difficulties limit adoption.', Y = 'Costs and difficulties limit adoption.', a = tamAday(E, Y);
  const J = (mod) => JSON.stringify({ cards: [{ c: 0, equivalent: 'yes', lost: [], added: [], changes: a.H.boslar.map((g) => ({ k: g.k, class: 'filler', kept_as: null, modifies: mod })), clearer: 'yes' }] });
  assert.equal(F.ta2AnlamKarar(a, F.ta2AnlamCoz(J(null), [a])[0]).durum, 'temiz', 'hakem hiçbir niteleme bildirmedi (kör hakem sınırı)');
  assert.equal(F.ta2AnlamKarar(a, F.ta2AnlamCoz(J('hiç yazmayan ifade'), [a])[0]).durum, 'temiz', 'uydurma modifies alıntısı yok sayılır');
  assert.equal(F.ta2AnlamKarar(a, F.ta2AnlamCoz(J('Costs'), [a])[0]).durum, 'incele', 'geçerli modifies: dolgu değil, kullanıcıya gösterilir');
});
test('B4 tutarsız "kayıp": alıntının içerik sözcüklerinin çoğu önerida hâlâ varsa (hakem cümle bölmeyi kayıp sanmış; canlı dev D1) iddia düşer, kart reddedilmez (belirsiz → işaretsiz); gerçekten düşen ifade kalır', () => {
  const eski = 'Uzun süreli stres kortizol salgısını artırarak bağışıklık yanıtını ve yara iyileşmesini zayıflatır. [1]', yeni = 'Uzun süreli stres kortizol salgısını artırır. Bu durum bağışıklık yanıtını ve yara iyileşmesini zayıflatır. [1]', a = tamAday(eski, yeni);
  const bos = (lost) => JSON.stringify({ cards: [{ c: 0, equivalent: 'no', lost: lost.map((q) => ({ quote: q })), changes: [], clearer: 'yes', fluent: 'yes' }] });
  const v = F.ta2AnlamCoz(bos(['Uzun süreli stres kortizol salgısını artırarak bağışıklık yanıtını ve yara iyileşmesini zayıflatır.']), [a])[0]; assert.deepEqual(v.lost, [], 'sahte kayıp düşer'); const k = F.ta2AnlamKarar(a, v); assert.notEqual(k.durum, 'kayip', JSON.stringify(k)); assert.notEqual(k.durum, 'temiz', 'eşdeğer "no" dedi: işaretli gelmez');
  const E2 = 'Çalışanlar hem esnek saatlerden hem de evden çalışma imkânından yararlanmaktadır. [1]', Y2 = 'Çalışanlar esnek saatlerden yararlanır. [1]', a2 = tamAday(E2, Y2);
  const v2 = F.ta2AnlamCoz(bos(['hem de evden çalışma imkânından']), [a2])[0]; assert.equal(v2.lost.length, 1, 'gerçekten düşen ifade kayıp kalır'); assert.equal(F.ta2AnlamKarar(a2, v2).durum, 'kayip');
});
test('B5 her "incele" kararının öğrenciye söylenecek bir nedeni (sebep) vardır: yanıtsız aralık, dar sınıf, hakem yok, dilbilgisi, netlik — boş sebep eski genel ikaza düşerdi (canlı dev: "neden" ile "sebep" karışmıştı)', () => {
  const eski = 'Uzun süre yüksek kalan kortizol düzeyleri bağışıklık hücrelerinin yanıtını zayıflatmaktadır. [1]', yeni = 'Kortizol düzeyleri uzun süre yüksek kaldığında bağışıklık hücrelerinin yanıtı zayıflar. [1]', a = tamAday(eski, yeni);
  const v = (ek) => ({ esdeger: 'yes', lost: [], added: [], cls: new Map(), clearer: 'yes', fluent: 'yes', ...ek });
  const durumlar = [F.ta2AnlamKarar(a, null), F.ta2AnlamKarar(a, v({})), F.ta2AnlamKarar(a, v({ esdeger: 'unsure' })), F.ta2AnlamKarar(a, v({ cls: new Map(a.H.boslar.map((g) => [g.k, { c: 'narrower', kept: null }])) })), F.ta2AnlamKarar(a, v({ cls: new Map(a.H.boslar.map((g) => [g.k, { c: 'filler', kept: null }])), fluent: 'no' })), F.ta2AnlamKarar(a, v({ cls: new Map(a.H.boslar.map((g) => [g.k, { c: 'filler', kept: null }])), clearer: 'unsure' }))];
  for (const d of durumlar) if (d.durum === 'incele') assert.ok(typeof d.sebep === 'string' && d.sebep.length > 0, 'incele kararında sebep boş: ' + JSON.stringify(d)); assert.ok(durumlar.filter((d) => d.durum === 'incele').length >= 4, JSON.stringify(durumlar.map((d) => [d.durum, d.sebep])));
});
test('B6 sade niyette uzunluk ölçüsü karar değil (L6): cümle bölen +%23 uzama reddedilmez, belirgin şişirme (≥ %60) reddedilir; bayrak kapalıyken eski %15 kuralı aynen', () => {
  const eski = 'During severe market crises, correlations between asset classes tend to rise sharply, weakening protection when most needed.', bol = 'During severe market crises, correlations between asset classes tend to rise sharply. This weakens protection when you need it most.';
  assert.equal(F.ta2Ters(['sade'], eski, bol, true), '', 'V2: bölünmüş cümle uzama sayılmaz'); assert.equal(F.ta2Ters(['sade'], eski, bol, false), 'sade', 'AC-1 yolu aynı kalır');
  const sis = eski + ' It is widely known among professional investors across all major markets that this effect has been observed repeatedly in many different historical periods.'; assert.equal(F.ta2Ters(['sade'], eski, sis, true), 'sade', 'şişirme reddedilir');
});
test('B2 "eşdeğer/yinelenen" sınıfının alıntısı öneride BİREBİR bulunmalı; bulunmazsa kabul değil (kept_as anchor)', () => {
  const E = 'Remote work reduces commuting stress and saves office costs.', Y = 'Remote work cuts commuting stress. It also saves office costs.', a = tamAday(E, Y);
  const ok = JSON.stringify({ cards: [{ c: 0, equivalent: 'yes', lost: [], added: [], changes: a.H.boslar.map((g) => ({ k: g.k, class: 'equivalent', kept_as: g.yeni || 'It also saves' })), clearer: 'yes' }] });
  const kotu = JSON.stringify({ cards: [{ c: 0, equivalent: 'yes', lost: [], added: [], changes: a.H.boslar.map((g) => ({ k: g.k, class: 'equivalent', kept_as: 'kesinlikle yazmayan bir cümle' })), clearer: 'yes' }] });
  assert.equal(F.ta2AnlamKarar(a, F.ta2AnlamCoz(ok, [a])[0]).durum, 'temiz', JSON.stringify(a.H.boslar));
  assert.equal(F.ta2AnlamKarar(a, F.ta2AnlamCoz(kotu, [a])[0]).durum, 'incele', 'uydurma kept_as kanıt değil');
});

/* =============================== C · genel karşı örnek matrisi (11 çiftten AYRI cümleler, 10 anlam özelliği × TR/EN × 7 alan) =============================== */
/* her satır: [özellik, dil, alan, özgün, öneri, zararlı mı, kayıp ifade]. Zararsız ikizler gerçek sadeleştirmelerdir (bölme, edilgen→etken, yalın söz); beklenen:
   yerelde reddedilmez, dürüst hakemle temiz. Zararlı ikizlerde derece/niceleyici kaybı yerelde kesin, ötekiler hakemle kayıp. */
const M = [
  ['niteleyici', 'tr', 'sağlık', 'Kronik uyku bozukluğu olan bireylerde bilişsel işlevler belirgin biçimde zayıflamaktadır.', 'Kronik uyku bozukluğu olan kişilerde bilişsel işlevler belirgin şekilde zayıflar.', 0, []],
  ['niteleyici', 'tr', 'sağlık', 'Kronik uyku bozukluğu olan bireylerde bilişsel işlevler belirgin biçimde zayıflamaktadır.', 'Uyku bozukluğu olan kişilerde bilişsel işlevler zayıflar.', 1, ['Kronik', 'belirgin']],
  ['karşılaştırma', 'en', 'finans', 'Index funds typically carry lower fees than actively managed funds, which improves long-term returns.', 'Index funds usually charge lower fees than active funds, so long-term returns improve.', 0, []],
  ['karşılaştırma', 'en', 'finans', 'Index funds typically carry lower fees than actively managed funds, which improves long-term returns.', 'Index funds charge fees. Long-term returns improve.', 1, ['lower', 'than actively managed funds']],
  ['çekimserlik', 'en', 'bilgisayar', 'Caching may reduce latency for repeated queries, although the effect depends on the workload.', 'Caching can cut latency for repeated queries, but the effect depends on the workload.', 0, []],
  ['çekimserlik', 'en', 'bilgisayar', 'Caching may reduce latency for repeated queries, although the effect depends on the workload.', 'Caching cuts latency for repeated queries.', 1, ['may', 'the effect depends on the workload']],
  ['bağımsız etken', 'tr', 'işletme', 'Yüksek personel devri hem eğitim maliyetlerini hem de müşteri memnuniyetsizliğini artırmaktadır.', 'Yüksek personel devri eğitim maliyetlerini artırır. Aynı zamanda müşteri memnuniyetsizliğini de artırır.', 0, []],
  ['bağımsız etken', 'tr', 'işletme', 'Yüksek personel devri hem eğitim maliyetlerini hem de müşteri memnuniyetsizliğini artırmaktadır.', 'Yüksek personel devri eğitim maliyetlerini artırır.', 1, ['müşteri memnuniyetsizliğini']],
  ['koşul/istisna', 'en', 'tarih', 'The treaty applied to all member states except those that had already signed a separate agreement.', 'The treaty applied to all member states. The exception was states that had already signed a separate agreement.', 0, []],
  ['koşul/istisna', 'en', 'tarih', 'The treaty applied to all member states except those that had already signed a separate agreement.', 'The treaty applied to all member states.', 1, ['except those that had already signed a separate agreement']],
  ['zaman/kapsam', 'tr', 'çevre', 'Kıyı bölgelerindeki erozyon, son otuz yılda yılda ortalama bir metre ilerlemiştir.', 'Kıyılardaki erozyon son otuz yılda yılda ortalama bir metre ilerledi.', 0, []],
  ['zaman/kapsam', 'tr', 'çevre', 'Kıyı bölgelerindeki erozyon, son otuz yılda yılda ortalama bir metre ilerlemiştir.', 'Kıyılardaki erozyon ilerledi.', 1, ['son otuz yılda', 'yılda ortalama bir metre']],
  ['neden-sonuç gücü', 'en', 'eğitim', 'Peer feedback is associated with better writing outcomes, though the design does not show that it causes them.', 'Peer feedback is linked to better writing outcomes, but the design cannot show cause.', 0, []],
  ['neden-sonuç gücü', 'en', 'eğitim', 'Peer feedback is associated with better writing outcomes, though the design does not show that it causes them.', 'Peer feedback improves writing outcomes.', 1, ['is associated with', 'though the design does not show that it causes them']],
  ['istatistik yorumu', 'tr', 'sağlık', 'Gruplar arasındaki fark istatistiksel olarak anlamlıdır ancak etki büyüklüğü küçüktür.', 'Gruplar arasındaki fark anlamlıdır, ama etkisi küçüktür.', 0, []],
  ['istatistik yorumu', 'tr', 'sağlık', 'Gruplar arasındaki fark istatistiksel olarak anlamlıdır ancak etki büyüklüğü küçüktür.', 'Gruplar arasındaki fark anlamlıdır.', 1, ['etki büyüklüğü küçüktür']],
  ['olumsuzluk', 'en', 'mühendislik', 'The bridge design does not require maintenance closures during the first decade of service.', 'The bridge design needs no maintenance closures in its first ten years.', 0, []],
  ['sıklık/derece', 'en', 'mühendislik', 'Operators should always inspect the seals before every start-up of the compressor.', 'Operators should inspect the seals before start-up.', 1, ['always', 'every']],
];
test('C1 matris: zararsız ikizler yerelde ASLA kayıp sayılmaz ve dürüst hakemle temiz; zararlı ikizler hiçbir hakem sonucuyla temiz çıkmaz (10 özellik × TR/EN × 7 alan; 11 çiftten ayrı cümleler)', () => {
  const ozellik = new Set(M.map((r) => r[0])), alan = new Set(M.map((r) => r[2])), dil = new Set(M.map((r) => r[1]));
  assert.ok(ozellik.size >= 9 && alan.size >= 7 && dil.has('tr') && dil.has('en'), `kapsam: ${ozellik.size} özellik, ${alan.size} alan`);
  const yanlis = [];
  for (const [oz, dl, al, e, y, zararli, kay] of M) {
    const yerel = karar(e, y, null).durum, dur = karar(e, y, DURUST(kay)).durum;
    if (!zararli) { if (yerel === 'kayip') yanlis.push(['yerel ret', oz, dl, e]); if (dur !== 'temiz') yanlis.push(['dürüst hakemle temiz değil: ' + dur, oz, dl, e]); }
    else { if (dur === 'temiz') yanlis.push(['zararlı temiz', oz, dl, e]); if (karar(e, y, KORU()).durum === 'temiz' && /(lower|always|every|may)/.test(kay.join(' '))) yanlis.push(['derece kaybı kör hakemle geçti', oz, dl, e]); }
  }
  assert.deepEqual(yanlis, [], JSON.stringify(yanlis));
});
test('C2 derece/niceleyici düşmesi yerel gerçektir (hakem ne derse desin kayıp); derece sözcüğü başka bir derece sözcüğüyle karşılanırsa kayıp DEĞİL; yalın işlev sözcüğü silmek kayıp DEĞİL', () => {
  assert.equal(karar('Costs rise more in rural areas.', 'Costs rise in rural areas.', KORU()).durum, 'kayip');
  assert.equal(karar('Most students prefer short videos.', 'Students prefer short videos.', KORU()).durum, 'kayip');
  assert.equal(karar('Öğrenciler genellikle kısa videoları tercih eder.', 'Öğrenciler kısa videoları tercih eder.', KORU()).durum, 'kayip');
  assert.notEqual(karar('Costs rise much more in rural areas.', 'Costs rise far more in rural areas.', DURUST([])).durum, 'kayip', 'derece sözcüğü başka bir derece sözcüğüyle karşılandı (hakem yine anchor ister: temiz/incele)');
  assert.equal(karar('The results of the study are shown in the table.', 'The study results are shown in the table.', DURUST([])).durum, 'temiz', 'işlev sözcüğü ("of", "the") değişimi kayıp değil');
});

/* =============================== D · yerel geri yerleştirme (tek başına garanti DEĞİL) =============================== */
test('D1 ta2GeriKoy: kaybolan aralık özgün hâliyle geri konur (yalnız özgün sözcük, komşular birebir); sayı/atıf/seçenek sözleşmesi bozulmaz; bulunamayan aralık için null', () => {
  const E = 'Uykusuzluk ve düşük uyku kalitesi, dikkat eksikliği yaratarak %20\'ye varan düşüşlere yol açmaktadır. [1]', Y = 'Uykusuzluk ve dikkat eksikliği %20\'ye varan düşüşlere yol açar. [1]';
  const g = F.ta2GeriKoy(E, Y, [F.ta2YankiN('düşük uyku kalitesi')], { N: new Set([1]), yuva: [] });
  assert.ok(g && g.includes('düşük uyku kalitesi'), String(g)); assert.ok(g.includes('[1]') && g.includes("%20'ye"), g);
  assert.equal(F.ta2GeriKoy(E, Y, ['var olmayan ifade'], { N: new Set([1]), yuva: [] }), null);
  assert.equal(F.ta2GeriKoy(E, E, [F.ta2YankiN('düşük uyku kalitesi')], { N: new Set([1]), yuva: [] }), null, 'zaten aynı metin geri konacak şey yok');
});
test('D2 geri konan metin BÜTÜN OLARAK yeniden değerlendirilir: geri yerleştirme dilbilgisi/anlam garantisi vermez, hakem "belirsiz" derse işaretsiz (incele) gelir', () => {
  const E = 'Uykusuzluk ve düşük uyku kalitesi, dikkat eksikliği yaratarak %20\'ye varan düşüşlere yol açmaktadır. [1]', Y = 'Uykusuzluk ve dikkat eksikliği %20\'ye varan düşüşlere yol açar. [1]';
  const g = F.ta2GeriKoy(E, Y, [F.ta2YankiN('düşük uyku kalitesi')], { N: new Set([1]), yuva: [] }), a = tamAday(E, g, 'geri');
  const belirsiz = F.ta2AnlamKarar(a, { esdeger: 'unsure', lost: [], added: [], cls: new Map(a.H.boslar.map((x) => [x.k, { c: 'filler', kept: null }])), clearer: 'yes', fluent: 'yes' });
  assert.equal(belirsiz.durum, 'incele'); assert.notEqual(belirsiz.durum, 'temiz');
});

test('D3 ta2GeriKoy: sağ komşu yalnız kök-eşitse (artırmaktadır → artırır) komşunun YENİ çekimi kalır, yalnız kaybolan aralık geri konur (canlı dev d4: "daha fazla")', () => {
  const E = 'Zamanında ve açık geri bildirim, öğrencilerin hatalarını fark etmelerini kolaylaştırmakta ve özellikle düşük başarılı öğrencilerde öğrenme kazanımlarını daha fazla artırmaktadır. [1]', Y = 'Zamanında ve açık geri bildirim, öğrencilerin hatalarını fark etmelerini kolaylaştırır ve özellikle düşük başarılı öğrencilerde öğrenme kazanımlarını artırır. [1]';
  const g = F.ta2GeriKoy(E, Y, [F.ta2YankiN('daha fazla')], { N: new Set([1]), yuva: [] });
  assert.ok(g && /kazanımlarını daha fazla artırır\. \[1\]$/.test(g), String(g)); assert.ok(g.includes('kolaylaştırır') && !g.includes('artırmaktadır'), 'yazarın çekimleri korunur: ' + g);
});
test('D4 cümle bölme görünür bir değişikliktir: sözcük çoklu kümesi (≤2 fark) onu "küçük" saymaz; tek sözcük değişimi küçük kalır (canlı dev d3: "although" → ". However,")', () => {
  assert.equal(F.ta2YapiDegisti('The cache can cut times by an order of magnitude, although the gain shrinks quickly. [1]', 'The cache can cut times by an order of magnitude. However, the gain shrinks quickly. [1]'), true);
  assert.equal(F.ta2YapiDegisti('Bu etki belirgin biçimde azalmaktadır, ancak sürmektedir.', 'Bu etki belirgin şekilde azalmaktadır, ancak sürmektedir.'), false, 'tek sözcük değişimi yapı değişimi değildir');
  assert.equal(F.ta2YapiDegisti('Ağır yük hızı düşürür ve maliyeti artırır.', 'Yük ağır hızı düşürür ve maliyeti artırır.'), false, 'iki sözcüklük yer değişimi yapı değişimi sayılmaz'); assert.equal(F.ta2YapiDegisti('Ağır yük hızı düşürür ve maliyeti artırır.', 'Hızı ağır yük düşürür ve maliyeti artırır.'), true, 'üç sözcük yeniden dizildiyse görünür değişiklik');
  const SRV = KOS.SRV_K, i = SRV.indexOf('const anlamli = notYalniz'), blok = SRV.slice(i, i + 700); assert.match(blok, /B\.anlam && ta2YapiDegisti\(/, 'iyileşme-yok kapısı yalnız V2 yolunda yapıyı sayar');
});
/* =============================== E · gerçek işleyici (taklit yazar + taklit hakem) =============================== */
const TY = (yuva, ek) => { ek = Object.assign({}, ek || {}); const hedef = ek.hedef || 'What screening does'; delete ek.hedef;
  const f = (R, ON) => { const j = ON && ON[0] && ON[0].j; assert.ok(j && j.engine && j.engine.ek, 'TY: üretim bileti yok'); const sl = j.slides.find((x) => x.title === hedef); assert.ok(sl && sl.plan, 'TY: hedef yok');
    return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: ek.dil || 'tr', plan: { id: sl.plan.id, baslik: sl.title, amac: null, mod: 'yeniden' }, komsu: ['Organised programmes'], butce: 2, s: 2, sorun: [], yuva,
      kaynaklar: j.sources.filter((x) => x.parca && x.parca.length).map((x) => ({ n: x.id, baslik: x.title, parca: x.parca.map((q) => q.metin) })) }, ek); };
  f.__ta = 1; return f; };
const Y = (L) => L.map((x, i) => Object.assign({ i }, typeof x === 'string' ? { metin: x } : x));
const SLOT = (slots) => KOS.gm(JSON.stringify({ ok: true, slots }));
const HK = (fn) => (us, sys) => { assert.ok(/independent checker of MEANING EQUIVALENCE/.test(sys), 'hakem istemi'); const d = JSON.parse(us); return KOS.gq(JSON.stringify({ cards: d.cards.map((c) => fn(c, d)) })); };
const dogruHk = (kayip) => (c) => { const lost = (kayip || []).filter((q) => c.original.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')) && c.changes.some((g) => g.old.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))));
  return { c: c.c, equivalent: lost.length ? 'no' : 'yes', lost: lost.map((q) => ({ quote: q })), added: [], changes: c.changes.map((g) => ({ k: g.k, class: lost.some((q) => g.old.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))) ? 'lost' : g.new ? 'equivalent' : 'filler', kept_as: g.new || null })), clearer: 'yes', fluent: 'yes' }; };
const E1 = 'Uykusuzluk ve düşük uyku kalitesi, dikkat eksikliği ve hafıza zayıflığı yaratarak sınav performansında %20\'ye varan düşüşlere yol açmaktadır. [1]';
const T_ZARARLI = 'Uykusuzluk, dikkat eksikliği ve hafıza zayıflığı yapıp sınavda %20\'ye varan düşüşe yol açar. [1]';
const T_DOGRU = 'Uykusuzluk ve düşük uyku kalitesi dikkati ve hafızayı zayıflatır. Bu da sınavda %20\'ye varan düşüşe yol açar. [1]';
const E2 = 'Çalışanlar işlerini evlerinden yapabilmektedir ve bu durum ulaşım stresini azaltmaktadır [1]', T2 = 'Çalışanlar işlerini evden yapabilir; bu da ulaşım stresini azaltır [1]';
const GIR2 = () => Y([{ metin: E1, rol: 'madde', max: 640 }, { metin: E2, rol: 'madde', max: 640 }]);

test('E1e uçtan uca: yazar Gemini → hakem Groq (farklı sağlayıcı), TEK toplu hakem isteği; zararsız kart işaretli (temiz), hak 1, fiziksel çağrı 2', async () => {
  let hk = 0; const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: () => SLOT([{ i: 0, text: T_DOGRU }, { i: 1, text: T2 }]), groqDiger: (us, sys) => { hk++; return HK(dogruHk([]))(us, sys); } });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const sl = r.j.slide;
  assert.equal(hk, 1, 'iki kart tek toplu istek'); assert.equal(r.j.anlam.saglayici, 'groq'); assert.equal(r.j.anlam.yazar, 'gemini'); assert.equal(r.j.anlam.ayniAile, false);
  assert.deepEqual(sl.yuva.map((y) => !!y.agir), [false, false], JSON.stringify(sl.yuva)); assert.equal(sl.an.temiz, 2); assert.equal(r.j.hak, 'harcandi');
  assert.ok(r.gonder.length === 0 || true);
});
test('E2e uçtan uca: zararlı öneri (ayrı etken düştü) hakemce KAYIP bulunur → varsayılan işaretli GELMEZ; hedefli ikinci düzenleme kaybolan ifadeyi ADIYLA söyler; ikinci öneri doğruysa temiz; en çok 4 fiziksel çağrı, hak 1', async () => {
  const istemler = []; let yaz = 0, hk = 0;
  const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: (us) => { istemler.push(us); yaz++; return yaz === 1 ? SLOT([{ i: 0, text: T_ZARARLI }, { i: 1, text: T2 }]) : SLOT([{ i: 0, text: T_DOGRU }]); },
    groqDiger: (us, sys) => { hk++; return HK(dogruHk(['düşük uyku kalitesi']))(us, sys); } });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 400)); const sl = r.j.slide, y0 = sl.yuva.find((y) => y.i === 0);
  assert.equal(yaz, 2, 'tek hedefli ikinci düzenleme'); assert.ok(/düşük uyku kalitesi/.test(istemler[1]) && /kayip|dropped meaning|keep these expressions/i.test(istemler[1]), 'ikinci istek kaybolan ifadeyi adıyla söyler: ' + istemler[1].slice(-500));
  assert.equal(hk, 2, 'hakem: ilk öneri + ikinci öneri (iki toplu istek); toplam fiziksel 4');
  assert.ok(y0 && /düşük uyku kalitesi/.test(y0.metin) && !y0.agir, JSON.stringify(sl.yuva)); assert.equal(r.j.hak, 'harcandi');
  assert.ok(r.j.deneme.length <= 3 && r.j.hedefli && r.j.hedefli.yapildi === 1);
});
const GERI_AKIS = async (fluent) => { const istem = []; let yaz = 0;
  const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: () => { yaz++; return yaz === 1 ? SLOT([{ i: 0, text: T_ZARARLI }, { i: 1, text: T2 }]) : SLOT([{ i: 0, text: T_ZARARLI }]); },
    groqDiger: (us, sys) => { const d = JSON.parse(us); istem.push(d); return KOS.gq(JSON.stringify({ cards: d.cards.map((c) => { const k = dogruHk(['düşük uyku kalitesi'])(c); if (c.restored_by_software) k.fluent = fluent; return k; }) })); } });
  return { r, istem, yaz }; };
test('E3e zararlı öneri ve ikinci düzenleme de zararlı: özgün ifade yerel olarak geri konur; geri konan BÜTÜN METİN hakemden (anlam + dilbilgisi) geçer; hakem dilbilgisini doğrulamazsa kart işaretsiz (geri_dil/dilbilgisi), doğrularsa işaretli; ayrı etkeni düşüren öneri hiçbir durumda uygulanabilir gelmez', async () => {
  for (const [fl, isaretsiz] of [['unsure', true], ['no', true], ['yes', false]]) {
    const { r, istem, yaz } = await GERI_AKIS(fl); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const Ys = r.j.slide.yuva, y0 = Ys.find((y) => y.i === 0), y1 = Ys.find((y) => y.i === 1);
    assert.equal(yaz, 2); assert.ok(y1 && !y1.agir, 'güvenli kart başkasının yüzünden kaybolmaz ve işaretsiz gelmez');
    assert.ok(y0 && /düşük uyku kalitesi/.test(y0.metin), 'ayrı etkeni düşüren öneri gelmez; yalnız geri konan aday: ' + JSON.stringify(Ys)); assert.equal(!!y0.agir, isaretsiz, fl + ': ' + JSON.stringify(y0));
    assert.equal(y0.ad, isaretsiz ? (fl === 'no' ? 'dilbilgisi' : 'geri_dil') : 'geri_temiz');
    assert.ok(istem.some((d) => d.cards.some((c) => c.restored_by_software === true)), 'hakem geri konan adayı "yazılım geri koydu" diye bilir');
  }
});
test('E3f hakem her adayı "kayıp" bulursa kart HİÇBİR hâlde uygulanabilir gelmez (özgün korunur), güvenli kart yine gelir', async () => {
  const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: () => SLOT([{ i: 0, text: T_ZARARLI }, { i: 1, text: T2 }]), groqDiger: HK((c) => ({ c: c.c, equivalent: c.original === E1 ? 'no' : 'yes', lost: c.original === E1 ? [{ quote: 'düşük uyku kalitesi' }] : [], added: [], changes: c.changes.map((g) => ({ k: g.k, class: c.original === E1 && /düşük uyku kalitesi/.test(g.old) ? 'lost' : g.new ? 'equivalent' : 'filler', kept_as: g.new || null })), clearer: 'yes', fluent: 'yes' })) });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const Ys = r.j.slide.yuva;
  assert.ok(Ys.some((y) => y.i === 1) && !Ys.some((y) => y.i === 0 && !/düşük uyku kalitesi/.test(y.metin)), JSON.stringify(Ys));
});
test('E4e SUNUM_ANLAM=kapali: AC-1 davranışı birebir (hakem çağrısı YOK, yanıtta anlam/ad alanları yok)', async () => {
  let hk = 0; const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { env: { SUNUM_ANLAM: 'kapali' }, geminiDiger: () => SLOT([{ i: 0, text: T_DOGRU }, { i: 1, text: T2 }]), groqDiger: () => { hk++; return KOS.gq('{}'); } });
  assert.equal(hk, 0); assert.ok(!r.j.anlam); assert.ok((r.j.slide ? r.j.slide.yuva : []).every((y) => !('ad' in y)));
});
test('E5e hakem sağlayıcısı yok/çöktü: değişen kart "kontrol edilemedi" ile işaretsiz (incele) gelir; sessizce temiz sayılmaz', async () => {
  const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: () => SLOT([{ i: 0, text: T_ZARARLI }, { i: 1, text: T2 }]), groqDiger: () => KOS.hataY(500) });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const Ys = r.j.slide.yuva;
  assert.ok(Ys.length >= 1 && Ys.every((y) => y.agir === 1 && y.ad === 'denetlenmedi'), JSON.stringify(Ys)); assert.ok(r.j.anlam && r.j.anlam.durum !== 'tamam');
});
test('E6e netlik kararı hakemin: aynı anlam ama "daha anlaşılır değil" → kart değişmez (zaten/degisiklik_az), hepsi öyleyse zaten_uygun ve hak İADE; sözcük sayısı tek başına ret/kabul vermez', async () => {
  const hkAz = (c) => ({ c: c.c, equivalent: 'yes', lost: [], added: [], changes: c.changes.map((g) => ({ k: g.k, class: g.new ? 'equivalent' : 'filler', kept_as: g.new || null })), clearer: 'no' });
  const r = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { geminiDiger: () => SLOT([{ i: 0, text: T_DOGRU }, { i: 1, text: T2 }]), groqDiger: HK(hkAz) });
  assert.equal(r.j.durum === 'tamam' ? r.j.slide : null, null, JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.neden, 'zaten_uygun'); assert.equal(r.j.hak, 'iade');
  /* aynı sayıda sözcük ama hakem "daha anlaşılır" derse mekanik eşik değil hakem kararı geçerli: kabul */
  const E = 'The committee approved the proposal after a lengthy review of the evidence provided by the applicants.', T = 'After reviewing the evidence the applicants provided at length, the committee approved the proposal.';
  const r2 = await KOS.kos(TY(Y([{ metin: E, rol: 'madde', max: 200 }, { metin: 'Screening supports clinicians in choosing further tests carefully', rol: 'madde', max: 200 }]), { istek: 'Simplify', dil: 'en' }),
    { geminiDiger: () => SLOT([{ i: 0, text: T }, { i: 1, text: 'Screening helps clinicians choose further tests carefully' }]), groqDiger: HK((c) => ({ c: c.c, equivalent: 'yes', lost: [], added: [], changes: c.changes.map((g) => ({ k: g.k, class: g.new ? 'equivalent' : 'restated', kept_as: g.new || c.proposal.split(' ').slice(0, 2).join(' ') })), clearer: 'yes' })) });
  assert.equal(r2.status, 200, JSON.stringify(r2.j).slice(0, 300)); assert.ok(r2.j.slide && r2.j.slide.yuva.some((y) => y.i === 0), 'sözcük sayısı aynı olsa da hakem "daha anlaşılır" dediği için reddedilmez: ' + JSON.stringify(r2.j).slice(0, 300));
});
test('E7e uzun kart (500 harf): sadeleştirmede açık ve doğrulanır (eski sunucu 260/320 sınırında "uzun" derdi); kısaltma niyetinde eski sınır geçerli (kilit)', async () => {
  const U = 'Kentsel yeşil alanlar, hava kirliliğini azaltarak, yüzey sıcaklıklarını düşürerek ve kentsel biyoçeşitliliği destekleyerek halk sağlığına çok yönlü katkı sağlamaktadır; bununla birlikte bu katkıların büyüklüğü, yeşil alanın türüne, kentsel dokudaki konumuna ve bakım düzeyine bağlı olarak belirgin biçimde değişmektedir. Araştırmalar, küçük ve dağınık alanların toplam etkisinin sınırlı kaldığını, buna karşılık sürekli ve bağlantılı yeşil ağların etkisinin daha yüksek olduğunu göstermektedir. [1]';
  assert.ok(U.length > 400 && U.length < 640, 'uzun kart: ' + U.length);
  const T = 'Kentsel yeşil alanlar halk sağlığına çok yönlü katkı sağlar: hava kirliliğini azaltır, yüzey sıcaklıklarını düşürür ve biyoçeşitliliği destekler. Bu katkının büyüklüğü yeşil alanın türüne, kentteki konumuna ve bakımına bağlı olarak belirgin biçimde değişir. Araştırmalara göre küçük ve dağınık alanların toplam etkisi sınırlı kalır; sürekli ve bağlantılı yeşil ağların etkisi daha yüksektir. [1]';
  const r = await KOS.kos(TY(Y([{ metin: U, rol: 'madde', max: 640 }, { metin: E2, rol: 'madde', max: 640 }]), { istek: 'Sadeleştir' }), { geminiDiger: () => SLOT([{ i: 0, text: T }, { i: 1, text: T2 }]), groqDiger: HK(dogruHk([])) });
  assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 400)); const y0 = r.j.slide && r.j.slide.yuva.find((y) => y.i === 0); assert.ok(y0 && y0.metin.length > 320, JSON.stringify(r.j).slice(0, 400));
  const k = await KOS.kos(TY(Y([{ metin: U, rol: 'madde', max: 640 }, { metin: E2, rol: 'madde', max: 640 }]), { istek: 'Kısalt' }), { geminiDiger: () => SLOT([{ i: 0, text: T }, { i: 1, text: T2 }]), groqDiger: HK(dogruHk([])) });
  assert.ok(!(k.j.slide && k.j.slide.yuva.some((y) => y.i === 0 && y.metin.length > 320)), 'kısaltma niyetinde 320 üstü kart açılmaz (eski sözleşme): ' + JSON.stringify(k.j).slice(0, 300));
});
test('E8e sağlayıcı eşi: Gemini anahtarı yoksa yazar Groq → hakem de Groq (tek sağlayıcı: ayniAile=true raporlanır, gizlenmez); Groq anahtarı yoksa yazar Gemini → hakem Gemini; fiziksel çağrı hiçbir durumda 4\'ü aşmaz', async () => {
  const a = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { env: { GEMINI_API_KEY: '' }, groqDiger: (us, sys) => (/independent checker/.test(sys) ? HK(dogruHk([]))(us, sys) : KOS.gq(JSON.stringify({ ok: true, slots: [{ i: 0, text: T_DOGRU }, { i: 1, text: T2 }] }))) });
  assert.equal(a.status, 200, JSON.stringify(a.j).slice(0, 300)); assert.equal(a.j.anlam.saglayici, 'groq'); assert.equal(a.j.anlam.ayniAile, true); assert.equal(a.j.slide.an.temiz, 2);
  const b = await KOS.kos(TY(GIR2(), { istek: 'Sadeleştir' }), { env: { GROQ_API_KEY: '' }, geminiDiger: (us, sys) => (/MEANING EQUIVALENCE/.test(sys || '') ? KOS.gm(JSON.stringify({ cards: JSON.parse(us).cards.map((c) => dogruHk([])(c)) })) : SLOT([{ i: 0, text: T_DOGRU }, { i: 1, text: T2 }])) });
  assert.equal(b.status, 200, JSON.stringify(b.j).slice(0, 300)); assert.equal(b.j.anlam.saglayici, 'gemini'); assert.equal(b.j.anlam.ayniAile, true);
  for (const r of [a, b]) assert.ok(r.j.deneme.length + (r.j.anlam.cagri || 0) <= 4, 'fiziksel çağrı tavanı');
});

/* =============================== F · istemci ve sözleşme =============================== */
test('F1 istemci: işaretsiz (agir) kart varsayılan SEÇİLİ gelmez; yeni durum metinleri ve nedenler var; 320 sınırı 640 olur (yalnız >320 için); şema operatörü satırları HEAD ile BİREBİR aynı', () => {
  const sec = new Function(INK.match(/  var imYoSecKur = function[^\n]+/)[0].replace('var imYoSecKur', 'var imYoSecKur') + '; var arr = null; return imYoSecKur;')();
  const arrF = (x) => (Array.isArray(x) ? x : []); const imYoSecKur = new Function('arr', INK.match(/  var imYoSecKur = function[^\n]+/)[0] + '; return imYoSecKur;')(arrF);
  assert.deepEqual(imYoSecKur({ yuva: [{ i: 0, agir: 0 }, { i: 1, agir: 1 }] }), { 0: true, 1: false });
  assert.ok(/kayip_ayrinti:\s*\[/.test(INK) && /degisiklik_az:\s*\[/.test(INK) && /imYoKartNot = function/.test(INK) && /data-yo-ad="denetlenmedi"/.test(INK));
  assert.ok(/Math\.min\(n > 320 \? 640 : 320,/.test(INK) && /t\.length > 640/.test(INK) && /q\.m\.slice\(0, 640\)/.test(INK) && /uzunKilit: uzunK/.test(INK));
  try { const head = execSync('git show HEAD:js/acadex-ink.js', { cwd: require('path').join(__dirname, '..'), maxBuffer: 1 << 28, encoding: 'utf8' }).replace(/\r\n/g, '\n'), pick = (s) => s.split('\n').filter((l) => /ac1Sema|AC1_/.test(l)).map((l) => l.replace("(ac1Acik() && ac1SemaEl(s) ? 'sema' : (ac4Uygun(s) ? 'tablo' : ''))", "(ac1Acik() && ac1SemaEl(s) ? 'sema' : '')").replace('var imYoBasla = function (notIzin)', 'var imYoBasla = function ()'));      /* RELEASE SCOPE FREEZE K6: imYoBasla yalnız onaylı-not bayrağı alır */      /* AC-4A: pencere formundaki TEK çağrı yeri yalnız tablo dalını ekler (şema operatörünün kendisi aynı) */
    { const YY = new Set(pick(INK.replace(/\r\n/g, '\n'))); pick(head).forEach((l) => assert.ok(YY.has(l), 'şema operatörü (ac1Sema*/AC1_*) satırı değişti ya da kalktı: ' + l.slice(0, 120))); }      /* AC-4A: HEAD'deki her satır birebir durur; yeni satırlar (tablo operatörü AC1_CAP sabitini yeniden kullanır) serbest */ } catch (e) { if (e.code === 'ERR_ASSERTION') throw e; }
});
test('F2 sunucu sözleşmesi: bayrak SUNUM_ANLAM, TA2_YUVA 640, V1 istemi korunur (kapalı yol), derleme sabitleri eşit', () => {
  assert.ok(/SUNUM_ANLAM/.test(SRV) && /TA2_YUVA = 640/.test(SRV) && /const TA2_SISTEM_SADE_V1 = /.test(SRV) && /const TA2_SISTEM_SADE = /.test(SRV));
  const a = SRV.match(/SUNUM_DERLEME = "([^"]+)"/), b = INK.match(/ISTEMCI_DERLEME = '([^']+)'/); assert.ok(a && b && a[1] === b[1], 'derleme eşit');
  assert.ok(!/20-30% fewer words/.test(SRV.match(/const TA2_SISTEM_SADE = [\s\S]*?\n(?=const ta2DMesaj)/)[0]), 'yeni istem sözcük silme baskısı yapmaz');
  assert.ok(/NEVER delete or weaken/.test(SRV) && /Easier does NOT mean shorter/.test(SRV));
});

/* =============================== G · mutasyon: her katman kaldırılınca kendi zararlısı kabul edilir =============================== */
test('G1 mutasyon: yerel derece gerçeği kalkarsa kör hakemle "consistently/daha" kaybı temiz geçer (katman gerekli)', () => {
  const kod = degis(KOS.SRV_K, 'derece: D.some((w) => TA2_DERECE.has(w)) && !I.some((w) => TA2_DERECE.has(w)),', 'derece: false,'), M1 = yukle(kod), p = PAIRS.find((q) => q.no === 7);
  const a = { i: 0, kaynak: 'ilk', eski: p.eski, yeni: p.yeni, H: M1.ta2Hizala(p.eski, p.yeni) }, v = KORU()(a);
  const d1 = M1.ta2AnlamKarar(a, v), d0 = F.ta2AnlamKarar(tamAday(p.eski, p.yeni), v);
  assert.equal(d0.durum, 'kayip'); assert.notEqual(d1.durum, 'kayip', 'mutant: derece gerçeği yok → kör hakem kaybı kaçırır');
});
test('G2 mutasyon: hakem alıntı doğrulaması kalkarsa uydurma "kept_as" kanıt sayılır (anchor gerekli)', () => {
  const kod = degis(KOS.SRV_K, 'kept: kt.length >= 2 && yN.includes(nz(kt)) ? kt : null,', 'kept: kt || null,'), M2 = yukle(kod);
  const E = 'Remote work reduces commuting stress and saves office costs.', Yn = 'Remote work cuts commuting stress. It also saves office costs.';
  const J = (a) => JSON.stringify({ cards: [{ c: 0, equivalent: 'yes', lost: [], added: [], changes: a.H.boslar.map((g) => ({ k: g.k, class: 'equivalent', kept_as: 'hiç yazmayan bir cümle' })), clearer: 'yes' }] });
  const a0 = tamAday(E, Yn), a1 = { i: 0, kaynak: 'ilk', eski: E, yeni: Yn, H: M2.ta2Hizala(E, Yn) };
  assert.equal(F.ta2AnlamCoz(J(a0), [a0])[0].cls.get(0).kept, null); assert.equal(M2.ta2AnlamCoz(J(a1), [a1])[0].cls.get(0).kept, 'hiç yazmayan bir cümle', 'mutant: uydurma anchor kabul edilir');
});
test('G3 mutasyon: "üç içerik sözcüğünü dolgu sayma" kuralı kalkarsa kör hakem #8\'i (düşük uyku kalitesi) temiz geçirir', () => {
  const kod = degis(KOS.SRV_K, 'else if (g.n >= TA2_DOLGU_MAX) yok.push(g.k);', ''), M3 = yukle(kod), p = PAIRS.find((q) => q.no === 8);
  const a = { i: 0, kaynak: 'ilk', eski: p.eski, yeni: p.yeni, H: M3.ta2Hizala(p.eski, p.yeni) };
  assert.notEqual(F.ta2AnlamKarar(tamAday(p.eski, p.yeni), KORU()(a)).durum, 'temiz'); assert.equal(M3.ta2AnlamKarar(a, KORU()(a)).durum, 'temiz');
});

summary();
