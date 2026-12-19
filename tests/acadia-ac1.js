/* ==========================================================================
   ACADEX — AC-1 · OPERATOR-FIRST ACADIA (tests/acadia-ac1.js)  ·  19.12.2026

   NEDEN VAR: REBUILD 02 canlı kabulü 0/7 idi. AC-1 kapsamı: (P1) dört kök-neden düzeltmesi H1–H4, (P2) kart sadeleştirme için KESİN "defter" (beş
   korunan sınıf: sayı+birim, atıf, seçenek öbeği, öğrenci verisi, tanımlı terim/kısaltma), (P5) E1 çevrimdışı karşılaştırma, bilet süre dolumu doğrulaması.
   Şema yerleşim operatörü (modelsiz) tests/acadia-ac1-chrome.js'te. Her düzeltme önce ÇALIŞAN bir başarısız örnekle (eski kod / mutasyon) kanıtlanır,
   sonra düzeltilir, sonra karşı örnek eklenir. Sağlayıcılar taklit; canlı çağrı YOK. Bu dosyanın geçmesi canlı kabul DEĞİLDİR.
   Çalıştırma:  node tests/acadia-ac1.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const KOS0 = require('./_ar-kos.js');
/* AC-1 KART V2: bu dosya AC-1 sözleşmesini belgeler; V2 anlam katmanı SUNUM_ANLAM=kapali ile kapalıyken sunucu AC-1 ile BİREBİR aynı davranır (V2 testi: tests/acadia-ac1-v2.js). */
const KOS = Object.assign({}, KOS0, { kos: (g, o) => KOS0.kos(g, Object.assign({}, o || {}, { env: Object.assign({ SUNUM_ANLAM: 'kapali' }, (o || {}).env) })) });
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 50)); return src.slice(i, j); };

/* ---------- sunucunun saf işlevleri (aynı derleme; Deno.serve taklit) ---------- */
const ADLAR = ['taSayilar', 'ta2Sayi', 'ta2FormulMu', 'TA2_FORMUL', 'ta2Defter', 'ta2DefterDeger', 'ta2DCift', 'ta2DSecenek', 'ta2DZaten', 'ta2DKazanc', 'ta2UKac', 'ta2Duz', 'ta2Olc', 'ta2DBaslik', 'TA2_D_RET', 'TA2_D_AGIR', 'ta2Cekimser', 'TA2_CEKIMSER'];
const sunucu = (src, ad) => { const js = KOS.derle(src + '\n;(globalThis as any).__AC1 = { ' + ad.join(', ') + ' };\n');
  new Function('createClient', 'Deno', 'fetch', js)(() => ({}), { serve: () => {}, env: { get: () => '' } }, async () => ({ ok: false, status: 404 })); const R = globalThis.__AC1; delete globalThis.__AC1; return R; };
let SRVF = {}; try { SRVF = sunucu(SRV, ADLAR.filter((a) => new RegExp('(?:const|function)\\s+' + a + '\\b').test(SRV))); } catch (e) { SRVF = {}; }
/* ---------- istemci kopyaları (kaynaktan dilimlenir) ---------- */
const CLI_SAYI = new Function(INK.match(/  var imTekSayi = function[^\n]+/)[0] + '; return { imTekSayi: imTekSayi };')();
const CLI_FORMUL = (() => { const i = INK.indexOf('  var IM_YUVA_FORMUL = '); const j = INK.indexOf('  var imFormulMu = ', i); const j2 = j >= 0 ? INK.indexOf('\n', j) : INK.indexOf('\n', i); try { return new Function(INK.slice(i, j2) + '; return { IM_YUVA_FORMUL: IM_YUVA_FORMUL, imFormulMu: typeof imFormulMu === "function" ? imFormulMu : null };')(); } catch (e) { return { IM_YUVA_FORMUL: null, imFormulMu: null, hata: String(e) }; } })();

/* =============================== H1 · atıf artığı sayı değildir =============================== */
test('H1a "– source 7", "src 5.", "(source 7)", "Kaynak 3" artığı sayı sayılmaz (sunucu taSayilar/ta2Sayi + istemci imTekSayi); eski kod 7/5/3\'ü sayı sayıyordu', () => {
  const N = [['Remote work reduces commuting stress – source 7', []], ['Remote work reduces commuting stress src 5.', []], ['Remote work reduces commuting stress (source 7).', []], ['Çalışanların %15\'i yorgun (Kaynak 3)', ['15']], ['Uzaktan çalışma stresi azaltır – source 7, 9', []],
    ['Çalışanların %15\'i yorgun – source 7', ['15']], ['Çalışma süresi 40 saat; src 12.', ['40']]];
  for (const [t, bek] of N) { assert.deepEqual(SRVF.ta2Sayi(t), bek, 'sunucu ta2Sayi: ' + t); assert.deepEqual(SRVF.taSayilar(t), bek, 'sunucu taSayilar: ' + t); assert.deepEqual(CLI_SAYI.imTekSayi(t), bek, 'istemci imTekSayi: ' + t); }
});
test('H1b karşı örnek: gerçek sayılar silinmez ("7 source files", "source 2 times", "the 7 sources", "2024", ondalık)', () => {
  const N = [['We reviewed 7 source files in 2024', ['7', '2024']], ['The source 2 times larger than expected', ['2']], ['The 7 sources agree on 95.5 percent', ['7', '95.5']], ['Resources 4 and 5 are limited', ['4', '5']], ['p = 0.021 in the third source', ['0.021']]];
  for (const [t, bek] of N) { assert.deepEqual(SRVF.taSayilar(t), bek, 'sunucu: ' + t); assert.deepEqual(CLI_SAYI.imTekSayi(t), bek, 'istemci: ' + t); }
});
test('H1c atıf biçimi değişimi sayı kaybı değildir: "… – source 7" → "… [7]" iki metnin ta2Sayi kümesi aynı', () => {
  assert.deepEqual(SRVF.ta2Sayi('Trafik stresi azalır – source 7'), SRVF.ta2Sayi('Trafik stresi azalır [7]'));
  assert.deepEqual(SRVF.ta2Sayi('Oran 40 saat (source 7)'), SRVF.ta2Sayi('Oran 40 saat [7]'));
});

/* =============================== H3 · istatistik ifadesi formül değildir =============================== */
test('H3a "p = 0.021", "d = 0.47", "F(2, 57) = 4.31", "M = 4.2, SD = 1.1" formül sayılmaz; gerçek formül ("BEP = Sabit / Katkı", "a = b/c", "x × y") sayılır (sunucu ta2FormulMu + istemci imFormulMu)', () => {
  const ISTAT = ['Fark anlamlıdır (p = 0.021).', 'Etki büyüklüğü orta düzeydedir (d = 0.47).', 'Gruplar farklıydı, F(2, 57) = 4.31, p < .05.', 'Ortalama M = 4.2 ve SD = 1.1 bulundu.', 'The effect was small (r = .21, 95% CI [.05, .36]).', 'Örneklem n = 120 kişiden oluştu.', 'Model uyumu iyiydi: χ²(3) = 7.8.'];
  const FORMUL = ['BEP = Sabit Maliyet / Birim Katkı Payı', 'a = b/c', 'Katkı payı = Fiyat − Maliyet', 'Toplam = x × y', 'p = a/b', 'Gelir = 80 × 50'];
  for (const t of ISTAT) { assert.equal(SRVF.ta2FormulMu(t), false, 'sunucu istatistik: ' + t); assert.equal(CLI_FORMUL.imFormulMu(t), false, 'istemci istatistik: ' + t); }
  for (const t of FORMUL) { assert.equal(SRVF.ta2FormulMu(t), true, 'sunucu formül: ' + t); assert.equal(CLI_FORMUL.imFormulMu(t), true, 'istemci formül: ' + t); }
});
test('H3b istatistik değerleri korunur: ta2Sayi "p = 0.021"i yakalar; karışık metin (istatistik + gerçek formül) formül sayılır', () => {
  assert.deepEqual(SRVF.ta2Sayi('Fark anlamlıdır (p = 0.021).'), ['0.021']);
  assert.equal(SRVF.ta2FormulMu('Fark anlamlıdır (p = 0.021); BEP = Sabit / Katkı.'), true);
});

/* =============================== sunucu düzeneği: üretim (bilet + kayıt) → aynı örnekte asetat_uret s:2 yeniden =============================== */
const TY = (yuva, ek) => { ek = Object.assign({}, ek || {}); const hedef = ek.hedef || 'What screening does'; delete ek.hedef;
  const f = (R, ON) => { const j = ON && ON[0] && ON[0].j; assert.ok(j && j.engine && j.engine.ek, 'TY: üretim bileti yok'); const sl = j.slides.find((x) => x.title === hedef); assert.ok(sl && sl.plan, 'TY: hedef ' + hedef);
    return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: 'en', plan: { id: sl.plan.id, baslik: sl.title, amac: null, mod: 'yeniden' }, komsu: ['Organised programmes'], butce: 2, s: 2, sorun: [], yuva,
      kaynaklar: j.sources.filter((x) => x.parca && x.parca.length).map((x) => ({ n: x.id, baslik: x.title, parca: x.parca.map((q) => q.metin) })) }, ek); };
  f.__ta = 1; return f; };
const Y = (L) => L.map((x, i) => Object.assign({ i }, typeof x === 'string' ? { metin: x } : x));
const CEV = (slots, notes, ek) => () => KOS.gm(JSON.stringify(Object.assign({ ok: true, slots }, notes ? { notes } : {}, ek || {})));
const kabul = (r, i) => (r.j.slide ? r.j.slide.yuva.find((y) => y.i === i) : null);
const red = (r, i) => { const L = (r.j.slide && r.j.slide.redler) || r.j.red || []; const x = L.find((y) => y.i === i); return x ? x.neden : (r.j.slide ? null : r.j.neden); };
const eskiKod = (degis) => KOS.derle(degis.reduce((s, [a, b]) => { assert.equal(s.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); return s.split(a).join(b); }, KOS.SRV_K));

test('H1d gerçek işleyici: özgün satırda "– source 7" artığı varsa model onu [n] yapınca sayı kaybı DEĞİL; satırdaki gerçek sayı (40 saat) yine korunur', async () => {
  const E = 'Screening tests can produce false positives, which lead to unnecessary follow-up – source 7', T = 'Screening tests can produce false positives, which lead to unnecessary follow-up [1]';
  const r = await KOS.kos(TY(Y([{ metin: E, rol: 'madde', max: 160 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]), { istek: 'Use a more academic register' }), { geminiDiger: CEV([{ i: 0, text: T }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]) });
  assert.notEqual(red(r, 0), 'sayi_kayip', JSON.stringify(r.j).slice(0, 400));
  const eskiR = await KOS.kos(TY(Y([{ metin: E, rol: 'madde', max: 160 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]), { istek: 'Use a more academic register' }), { geminiDiger: CEV([{ i: 0, text: T }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]),
    kaynak: eskiKod([['(String(t || "").replace(TA_ATIF_ARTIK, " ").replace(/\\[\\d+(?:\\s*[,–-]\\s*\\d+)*\\]/g, " ")', '(String(t || "").replace(/\\[\\d+(?:\\s*[,–-]\\s*\\d+)*\\]/g, " ")']]) });
  assert.equal(red(eskiR, 0), 'sayi_kayip', 'eski kod (mutasyon): "– source 7" artığı sayı sayılıp kayıp denirdi: ' + JSON.stringify(eskiR.j).slice(0, 300));
  const r2 = await KOS.kos(TY(Y([{ metin: 'Programme weekly hours were 40 – source 7', rol: 'veri', max: 160 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: 'Programme weekly hours were set [1]' }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]) });
  assert.equal(red(r2, 0), 'sayi_kayip', 'gerçek sayı (40) düşünce hâlâ red: ' + JSON.stringify(r2.j).slice(0, 300));
});
test('H3c gerçek işleyici: "Fark anlamlıdır (p = 0.021)" açıklaması düzyazıya çevrilirken "formul" reddi YOK (değer korunuyorsa); değer düşerse red; gerçek formül düzyazıya dönemez', async () => {
  const E = 'The difference between the two groups was significant (p = 0.021) [1]', T = 'The two groups differed in a significant way, with p equal to 0.021 [1]';
  const mut = eskiKod([['const ta2FormulMu = (t: string): boolean => TA2_FORMUL.test(ta2Istatsiz(t));', 'const ta2FormulMu = (t: string): boolean => TA2_FORMUL.test(t);'], ['const ta2Istatsiz = (t: string): string => String(t || "").replace(TA2_ISTAT, " ");', 'const ta2Istatsiz = (t: string): string => String(t || "");']]);
  const gir = Y([{ metin: E, rol: 'veri', max: 200 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]);
  const yeni = await KOS.kos(TY(gir), { geminiDiger: CEV([{ i: 0, text: T }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]) });
  assert.notEqual(red(yeni, 0), 'formul', 'yeni kod: istatistik açıklaması formül sayılmaz: ' + JSON.stringify(yeni.j).slice(0, 300));
  const eskiR = await KOS.kos(TY(gir), { geminiDiger: CEV([{ i: 0, text: T }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]), kaynak: mut });
  assert.equal(red(eskiR, 0), 'formul', 'eski kod (mutasyon) bunu formül saydı ve reddetti: ' + JSON.stringify(eskiR.j).slice(0, 300));
  const dusen = await KOS.kos(TY(gir), { geminiDiger: CEV([{ i: 0, text: 'The two groups differed in a significant way [1]' }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]) });
  assert.equal(red(dusen, 0), 'sayi_kayip', 'istatistik değeri düşünce red: ' + JSON.stringify(dusen.j).slice(0, 300));
  const F = 'Break-even = Fixed cost / Unit contribution [1]';
  const form = await KOS.kos(TY(Y([{ metin: F, rol: 'veri', max: 160 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: 'The break-even point is found by dividing the fixed cost by the unit contribution [1]' }, { i: 1, text: 'Screening supports clinicians in deciding who needs further testing' }]) });
  assert.equal(red(form, 0), 'formul', 'gerçek formül düzyazıya dönemez (karşı örnek): ' + JSON.stringify(form.j).slice(0, 300));
});

/* =============================== H2 · aynı pasajı paylaşan iki kaynak birbirinin kimliğini ezmez =============================== */
const ORT = 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures. Low prevalence lowers the positive predictive value even when specificity is 95% in the screened population.';
const X1 = 'Organised screening programmes invite people at regular intervals and keep registers of invitations, results and follow up for quality assurance across the whole region.';
const X2 = 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime and may lead to treatment without any benefit for the person concerned.';
const EKB_SRC = KOS.SRV_K + '\n;(globalThis as any).__AC1B = { ekBilet };\n';
const EKB = (kaynaklar, ek) => { const f = async () => { const kayit = { dusen: [], uret: [{ id: 'p1', baslik: 'What screening does', amac: null }], parca: [{ kid: 1, baslik: 'CDC screening basics', metin: ORT }, { kid: 1, baslik: 'CDC screening basics', metin: X1 }, { kid: 2, baslik: 'WHO programmes', metin: ORT }, { kid: 2, baslik: 'WHO programmes', metin: X2 }] };
    const bilet = await globalThis.__AC1B.ekBilet('test-gizli', 'u-ok', Date.now(), kayit);
    return Object.assign({ action: 'asetat_uret', v: 1, bilet, dil: 'en', s: 2, butce: 2, plan: { id: 'p1', baslik: 'What screening does', amac: null, mod: 'yeniden' }, komsu: [], sorun: [], yuva: Y([{ metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]), kaynaklar }, ek || {}); };
  return f; };
const SAGL = CEV([{ i: 0, text: 'Screening supports clinicians in deciding who needs further testing' }]);
const kosEkb = (kaynaklar, kaynakKod) => KOS.kos(EKB(kaynaklar), { once: null, geminiDiger: SAGL, kaynak: KOS.derle(kaynakKod || EKB_SRC) });
const OKU = (r) => r.j.durum + '/' + (r.j.neden || '');
test('H2a ORTAK pasaj: 1. kaynak [ORT, X1] ve 2. kaynak [ORT, X2] aynı istekte yetkilidir (sağlayıcıya gider); eski kod (son yazan kazanır) 1. kaynağı "yetki/parca" ile reddediyordu', async () => {
  const kayn = [{ n: 1, baslik: 'CDC screening basics', parca: [ORT, X1] }, { n: 2, baslik: 'WHO programmes', parca: [ORT, X2] }];
  const yeni = await kosEkb(kayn); assert.ok(!/^yetki/.test(OKU(yeni)), 'yeni kod yetkiyi kabul etmeli: ' + OKU(yeni) + ' ' + JSON.stringify(yeni.j).slice(0, 200)); assert.ok(yeni.say.gDiger >= 1, 'sağlayıcıya gitti');
  const mut = EKB_SRC.replace('if (!v) pm.set(oz, { kid: x.kid, baslik: b, metin: ekKanon(x.metin) }); else if (v.kid !== x.kid && !(v.ek || []).some((e) => e.kid === x.kid) && (v.ek || []).length < 8) (v.ek = v.ek || []).push({ kid: x.kid, baslik: b }); }', 'pm.set(oz, { kid: x.kid, baslik: b, metin: ekKanon(x.metin) }); }');
  assert.notEqual(mut, EKB_SRC, 'mutasyon uygulandı'); const eskiR = await kosEkb(kayn, mut); assert.equal(OKU(eskiR), 'yetki/parca', 'eski davranış: ' + OKU(eskiR));
});
test('H2b karşı örnek (yetki gevşemedi): başka kaynağın pasajı, karışık sahipli pasaj, kayıtta olmayan pasaj ve kayıtta olmayan n hâlâ sağlayıcıdan ÖNCE reddedilir', async () => {
  const S = (n, parca) => [{ n, baslik: 'x', parca }];
  assert.equal(OKU(await kosEkb(S(2, [X1]))), 'yetki/kaynak', 'n=2 ama pasaj yalnız 1. kaynağın: yeniden etiketleme');
  assert.equal(OKU(await kosEkb(S(1, [ORT, X2]))), 'yetki/kaynak', 'ORT sahipleri {1,2}, X2 {2}: ortak sahip yalnız 2, n=1 onlardan değil → yeniden etiketleme');
  assert.equal(OKU(await kosEkb(S(1, [X1, X2]))), 'yetki/parca', 'iki ayrı kaynağın pasajı tek kaynak diye gönderildi: ortak sahip yok');
  assert.equal(OKU(await kosEkb(S(3, [ORT]))), 'yetki/kaynak', 'kayıtta olmayan n');
  assert.equal(OKU(await kosEkb(S(1, ['Uydurma bir pasaj ' + ORT]))), 'yetki/parca', 'kayıtta olmayan pasaj');
  const ok1 = await kosEkb(S(1, [X1])); assert.ok(!/^yetki/.test(OKU(ok1)), 'yalnız 1. kaynağa ait pasaj n=1 ile geçer: ' + OKU(ok1));
  const ok2 = await kosEkb(S(2, [ORT])); assert.ok(!/^yetki/.test(OKU(ok2)), 'ortak pasaj n=2 ile de geçer: ' + OKU(ok2));
});

/* =============================== H4 · öğrencinin açık isteği varken QA kodları görev olmaz =============================== */
const ISTEM = async (ek) => { let ist = null; await KOS.kos(TY(Y([{ metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }, { metin: 'False positives lead to unnecessary follow-up procedures', rol: 'madde', max: 140 }]), ek), { geminiDiger: (us) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } }); return JSON.parse(String(ist)); };
test('H4a sunucu: "sadeleştir" isteği + SECTION_DROPPED/GENERIC_TITLE bulgusu → modele "konuyu açık et" görevi GİTMEZ (problems yalnız istek); istek boşken kod görevi aynen gider', async () => {
  const kon = await ISTEM({ istek: 'Use a more academic register', sorun: ['SECTION_DROPPED', 'GENERIC_TITLE'] });
  assert.ok(!JSON.stringify(kon.problems).includes('make that topic explicit'), 'istek varken QA konu görevi gitti: ' + JSON.stringify(kon.problems));
  const bos = await ISTEM({ sorun: ['SECTION_DROPPED'] });
  assert.ok(JSON.stringify(bos.problems).includes('make that topic explicit'), 'istek boşken eski davranış (kod görevi) sürmeli: ' + JSON.stringify(bos.problems));
  const mut = KOS.derle(KOS.SRV_K.replace('if (B.istek) sorun = [];', ''));
  let ist = null; await KOS.kos(TY(Y([{ metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]), { istek: 'Use a more academic register', sorun: ['SECTION_DROPPED'] }), { kaynak: mut, geminiDiger: (us) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } });
  assert.ok(JSON.stringify(JSON.parse(String(ist)).problems).includes('make that topic explicit'), 'eski kod (mutasyon) QA görevini istek yanına koyuyordu');
});
test('H4b istemci: imYoSorun istek doluysa [] döner, boşken bulgu kodlarını verir; QA listesi (qaListe) değişmez', () => {
  const i = INK.indexOf('  var imYoSorun = function'); assert.ok(i > 0, 'imYoSorun yok'); const j = INK.indexOf('\n', INK.indexOf('return sorun; };', i));
  const f = new Function('arr', 'qaListe', INK.slice(i, j) + '; return imYoSorun;')((x) => (Array.isArray(x) ? x : []), () => ({ bulgu: [{ slideIndex: 0, code: 'SECTION_DROPPED' }, { slideIndex: 0, code: 'SECTION_DROPPED' }, { slideIndex: 1, code: 'THIN_SLIDE' }, { slideIndex: 0, code: 'LONG_BULLETS' }] }));
  const d = { slides: [{ id: 'a' }, { id: 'b' }] };
  assert.deepEqual(f(d, d.slides[0], 'Bütün kartları sadeleştir'), [], 'istek varken kod gitmez');
  assert.deepEqual(f(d, d.slides[0], '   '), ['SECTION_DROPPED', 'LONG_BULLETS'], 'boş (yalnız boşluk) istek: yalnız BU asetatın kodları, tekilleştirilmiş');
  assert.deepEqual(f(d, d.slides[1], ''), ['THIN_SLIDE']);
});

/* =============================== P0 · 3 saatlik bilet: yalnız ÖLÇÜM (değiştirilmez; AC-3'e bırakıldı) =============================== */
test('P0 bilet ömrü (sahte saat): üretimden tam 3 saat sonra −1 ms hâlâ geçer, 3 saatte "bilet" reddi; uç noktalar istemci ekBiletDurum ile aynı (exp <= şimdi → sure)', async () => {
  const SAAT = Date.now; const t0 = SAAT();
  const gir = Y([{ metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]);
  const kos = async (delta) => { const f = TY(gir); const g = (R, ON) => { const b = f(R, ON); const exp = JSON.parse(b.bilet.p).exp; Date.now = () => exp + delta; b.__exp = exp; return b; }; g.__ta = 1;
    try { const r = await KOS.kos(g, { geminiDiger: SAGL }); return { r, exp: JSON.parse(r.ON[0].j.engine.ek.p).exp }; } finally { Date.now = SAAT; } };
  const a = await kos(-1), b = await kos(0), c = await kos(+1);
  assert.ok(a.exp - t0 >= 3 * 3600_000 && a.exp - SAAT() <= 3 * 3600_000, 'ömür = EK_MS = 3 saat: ' + (a.exp - t0));
  assert.notEqual(a.r.j.durum, 'bilet', 'exp−1 ms: bilet geçerli (' + a.r.j.durum + ')');
  assert.equal(b.r.j.durum, 'bilet', 'exp anında: bilet reddi'); assert.equal(c.r.j.durum, 'bilet', 'exp+1 ms: bilet reddi');
  const i = INK.indexOf('  var ekBiletDurum = function'); const j = INK.indexOf('\n', INK.indexOf("return ''; };", i)); const dur = new Function(INK.slice(i, j) + '; return ekBiletDurum;')();
  const y = { ekBilet: { p: JSON.stringify({ exp: SAAT() + 5000 }), sig: 'x' } }; assert.equal(dur(y), '', 'süre dolmadı'); y.ekBilet.p = JSON.stringify({ exp: SAAT() - 1 }); assert.equal(dur(y), 'sure', 'istemci: süre doldu'); assert.equal(dur({}), 'bilet', 'bilet yok');
});

/* =============================== DEFTER · beş korunan sınıf (saf birim; TR + EN) =============================== */
const DB = { N: new Set([1, 2]), girdi: null, yuvaR: new Map() };
const DK = (e, y, B) => SRVF.ta2Defter(e, y, B || DB);
const GEC = [
  ['EN sayı+yüzde+atıf korunur, eşanlamlı sadeleştirme', 'Remote work can substantially reduce commuting stress for 40% of employees in large organisations [1]', 'Remote work can reduce commuting stress for 40% of employees in large organisations [1]'],
  ['TR "yüzde 40" = "%40" yazım biçimi farkı', 'Çalışanların yüzde 40\'ı uzaktan çalışmanın ulaşım stresini azalttığını belirtmektedir [1]', 'Çalışanların %40\'ı uzaktan çalışmanın ulaşım stresini azalttığını söylüyor [1]'],
  ['seçenek korunur (EN, çevresindeki sözcükler değişir)', 'Students are allowed to study at home or at the university library during exam weeks [2]', 'Students may study at home or at the university library in exam weeks [2]'],
  ['seçenek korunur (TR veya, çekim farkı)', 'Çalışanlar işlerini evlerinden veya istedikleri konumdan yapabilmektedir', 'Çalışanlar işlerini evlerinden veya istedikleri konumdan yapabilir'],
  ['sınır/sınırı çekim farkı yanlış ret değildir', 'Bu yöntemin sınırı küçük örneklemde ortaya çıkmaktadır [1]', 'Bu yöntemin sınırı küçük örneklemde ortaya çıkar [1]'],
  ['kısaltma + terim başı korunur', 'Prevalence: the share of people in a population who have the condition at a given time, as reported by WHO [1]', 'Prevalence: the share of people who have the condition at a given time, per WHO [1]'],
  ['atıfsız kart atıfsız kalır', 'Remote work reduces commuting stress and improves the work life balance of many people', 'Remote work cuts commuting stress and improves work life balance of many people'],
  ['aralık "1-4" korunur', 'Payback occurs between year 1-4 depending on the discount rate [1]', 'Payback occurs between year 1-4 depending on the rate [1]'],
  ['ondalık, binlik ve birim aynı', 'The programme costs $3.5 million and serves 20,398 people per year [2]', 'The programme costs $3.5 million and serves 20,398 people per year [2]'],
];
const RED = [
  ['sayı değişti', 'defter_sayi', 'Remote work reduces stress for 40% of employees [1]', 'Remote work reduces stress for 45% of employees [1]'],
  ['birim düştü', 'defter_sayi', 'Employees commute 40 minutes every day [1]', 'Employees commute 40 every day [1]'],
  ['sayı eklendi', 'defter_sayi', 'Remote work reduces commuting stress [1]', 'Remote work reduces commuting stress for 2 of 3 employees [1]'],
  ['yüzde birimi düştü (TR)', 'defter_sayi', 'Çalışanların yüzde 40\'ı memnundur [1]', 'Çalışanların 40\'ı memnundur [1]'],
  ['K2: atıf EKLENDİ (özgün kartta yok)', 'defter_atif', 'Çalışanlar işlerini evlerinden yapabilmektedir', 'Çalışanlar işlerini evden yapabilir [1]'],
  ['atıf düştü', 'defter_atif', 'Remote work reduces commuting stress [1]', 'Remote work reduces commuting stress'],
  ['atıf başka numaraya', 'defter_atif', 'Remote work reduces commuting stress [1]', 'Remote work reduces commuting stress [2]'],
  ['kaynakta olmayan atıf', 'defter_atif', 'Remote work reduces commuting stress', 'Remote work reduces commuting stress [9]'],
  ['K2: "veya" seçeneği düştü', 'defter_secenek', 'Çalışanlar işlerini evlerinden veya istedikleri konumdan yapabilmektedir', 'Çalışanlar işlerini evlerinden yapabilir'],
  ['K2: seçenek bağlacı kalmadı (iki seçenek tek ifade)', 'defter_secenek', 'Çalışanlar işlerini evlerinden veya istedikleri konumdan yapabilmektedir', 'Çalışanlar evlerinde istedikleri konumda çalışır'],
  ['EN "or" seçeneği düştü', 'defter_secenek', 'Students may study at home or at the university library', 'Students may study at home'],
  ['kısaltma düştü', 'defter_terim', 'The WHO and the CDC recommend regular screening [1]', 'Health bodies recommend regular screening [1]'],
  ['terim başı düştü', 'defter_terim', 'Prevalence: the share of people who have the condition at a given time', 'The share of people who have the condition at a given time'],
  ['tırnaklı öbek değişti', 'defter_terim', 'The authors call this the "late diagnosis penalty" in their paper', 'The authors call this the delay cost in their paper'],
  ['olumsuzluk kalktı', 'defter_kutup', 'The test is not reliable in low prevalence settings [1]', 'The test is reliable in low prevalence settings [1]'],
  ['yön ters (artış ↔ azalış)', 'defter_kutup', 'Screening increases the risk of overdiagnosis in older adults [1]', 'Screening reduces the risk of overdiagnosis in older adults [1]'],
  ['neden/kesinlik eklendi', 'defter_isaret', 'Screening finds disease early in many patients [1]', 'Screening always finds disease early because it is accurate [1]'],
  ['yeni özel ad', 'defter_yeni', 'Screening helps clinicians detect disease early [1]', 'Screening, as Dr Smith showed, helps clinicians detect disease early [1]'],
  ['sayı başka ölçüye taşındı', 'defter_iliski', 'Revenue was 80 TL per unit while the cost was 50 TL per unit', 'Revenue was 50 TL per unit while the cost was 80 TL per unit'],
];
test('DEFTER-1 doğru sadeleştirmeler geçer (TR + EN; yazım biçimi, çekim, eşanlamlı serbest): yanlış ret yok', () => { assert.ok(SRVF.ta2Defter, 'ta2Defter dışa verilmedi'); for (const [ad, e, y] of GEC) { const r = DK(e, y); assert.equal(r.ok, true, ad + ' → ' + JSON.stringify(r)); } });
test('DEFTER-2 zararlı değişiklik sınıfları kesin nedenle reddedilir (K2 atıf ekleme + seçenek düşme dahil): yanlış kabul yok', () => { for (const [ad, neden, e, y] of RED) { const r = DK(e, y); assert.equal(r.ok, false, ad + ' KABUL EDİLDİ'); assert.equal(r.neden, neden, ad + ' → ' + JSON.stringify(r)); } });
test('DEFTER-3 öğrencinin verdiği dizge korunur; ağır içerik kaybı ret değil "agir" işaretidir; sayı aralığı ucu yeniden yazılabilir', () => {
  const B = Object.assign({}, DB, { girdi: { veri: ['Atlas Lojistik'], tablo: [] } });
  assert.equal(DK('Atlas Lojistik reported lower costs in 2024', 'The firm reported lower costs in 2024', B).neden, 'defter_terim');
  assert.equal(DK('Atlas Lojistik reported lower costs in 2024', 'Atlas Lojistik reported lower costs in 2024', B).ok, true);
  const uzun = 'Remote work reduces commuting stress, saves employers office costs, widens the hiring pool across regions, supports caring responsibilities, lowers emissions from daily travel and lets teams plan around focus time';
  const ret = DK(uzun, 'Remote work reduces commuting stress and saves office costs'); assert.equal(ret.ok, false); assert.equal(ret.neden, 'defter_icerik', 'altı maddeden dördü silindi: AC-1 dev pilotu (d1) kalıbı → red');
  const ag = DK(uzun, 'Remote work reduces commuting stress, saves employers office costs, widens the hiring pool across regions, supports caring responsibilities and lowers emissions'); assert.equal(ag.ok, true); assert.equal(ag.agir, true, 'korunum 0,65–0,75: uygulanabilir ama önizlemede varsayılan işaretsiz');
  assert.equal(DK(uzun, 'Remote work reduces commuting stress, saves employers office costs, widens the hiring pool, supports caring duties, cuts travel emissions and lets teams plan around focus time').agir, false);
  /* eşanlamlı değişimi kayıp değildir (sade yazımın kendisi): produce→give, lead to→cause, unnecessary→needless */
  const es = DK('Screening tests can produce false positives, which lead to unnecessary follow-up procedures and anxiety for patients', 'Screening tests can give false positives, causing needless follow-up and anxiety'); assert.equal(es.ok, true, 'eşanlamlı sadeleştirme reddedilmez'); assert.equal(es.agir, false);
  /* çekimserlik: olasılık/nicelik işareti düşerse iddia güçlenir (dev pilot d1 yeniden koşu: "yaratabilir ve güçlendirebilir" → "güçlendirir") */
  assert.equal(DK('Aktif katılım, gençlerde aidiyet hissi yaratabilir ve özgüveni güçlendirebilir.', 'Aktif katılım, gençlerde aidiyet ve özgüven güçlendirir.').neden, 'defter_isaret');
  assert.equal(DK('Remote work can reduce commuting stress for many employees [1]', 'Remote work reduces commuting stress for employees [1]').neden, 'defter_isaret', 'can + many düştü');
  assert.equal(DK('Aktif katılım, gençlerde aidiyet hissi yaratabilir ve özgüveni güçlendirebilir.', 'Aktif katılım, gençlerde aidiyet hissi yaratabilir ve özgüveni artırabilir.').ok, true, 'çekimserlik duruyor: eşanlamlı serbest');
  assert.equal(DK('Some studies suggest that remote work may lower stress', 'Studies suggest remote work may lower stress').neden, 'defter_isaret', '"Some" düştü: genelleme');
  /* AC-1 dev pilotu d1 (gerçek model çıktıları): iddia silerek kısaltılan üç kart */
  assert.equal(DK('Aktif katılım faydaları: İçerik üretme ve paylaşım yapma özgüveni güçlendirir ve sosyal bağlantıları artırır.', 'Aktif katılım faydaları: Üretim ve paylaşım özgüveni artırır.').neden, 'defter_icerik');
  assert.equal(DK('Pasif kullanım ve kıyaslama: Sürekli başkalarının hayatlarını izlemek sosyal karşılaştırma döngüsünü ve yetersizlik hissini tetikler.', 'Pasif kullanım ve kıyaslama: Hayatları izlemek yetersizlik hissi yaratır.').neden, 'defter_icerik');
  const d1 = DK('Sosyal destek ve aidiyet: Çevrim içi topluluklar azınlık gruplarındaki gençlere stres yönetimi ve aidiyet sağlar.', 'Sosyal destek ve aidiyet: Çevrim içi gruplar gençlere aidiyet sağlar.'); assert.ok(d1.ok === false || d1.agir === true, 'stres yönetimi + azınlık silindi: ya red ya ağır kayıp (varsayılan işaretsiz)');
});
test('DEFTER-4 ta2DefterDeger: kabul "koru" + modelin kendi atıf yeri; ret nedeni ta2Deger kodlarıyla uyumlu; 260 sınırı ve max "uzun"', () => {
  const B = Object.assign({}, DB, { yuvaR: new Map([[0, { rol: 'kart', max: 60 }]]) });
  const k = SRVF.ta2DefterDeger('Remote work can cut commuting stress for 40% of staff [1]', 'Remote work can substantially reduce commuting stress for 40% of staff [1]', B, 0); assert.equal(k.karar, 'koru'); assert.deepEqual(k.kaynak, [1]); assert.equal(k.metin, 'Remote work can cut commuting stress for 40% of staff [1]');
  assert.equal(SRVF.ta2DefterDeger('Remote work can cut commuting stress for 40% of staff [1] and then continues for a very long time without stopping at all', 'Remote work can substantially reduce commuting stress for 40% of staff [1]', B, 0).neden, 'uzun');
  assert.equal(SRVF.ta2DefterDeger('', 'x y z', B, 0).neden, 'bicim');
  assert.equal(SRVF.ta2DefterDeger('Remote work cuts stress [2]', 'Remote work can reduce stress [1]', B, 0).neden, 'defter_atif');
  assert.equal(SRVF.ta2DZaten({ metin: 'Short card with only a few words here' }), true); assert.equal(SRVF.ta2DZaten({ metin: 'Remote work can substantially reduce commuting stress for forty percent of employees in large organisations according to the survey' }), false);
});

test('DEFTER-M mutasyon: her defter denetimi kaldırılınca kendi zararlı örneği KABUL edilir (testler gerçekten ısırıyor)', () => {
  const sinif = [...new Set(RED.map((x) => x[1]))]; const ET = []; for (const n of sinif) {
    const kod = SRV.split('return no("' + n + '")').join('0'); assert.notEqual(kod, SRV, n + ' kodda yok'); const M = sunucu(kod, ADLAR.filter((x) => new RegExp('(?:const|function)\\s+' + x + '\\b').test(kod)));
    const acik = RED.filter((x) => x[1] === n).filter((x) => M.ta2Defter(x[2], x[3], DB).ok === true); if (!acik.length) ET.push(n); }
  assert.deepEqual(ET, [], 'kaldırılınca hiçbir örneği kabul etmeyen (ısırmayan) sınıf');
});
/* =============================== E1 · kayıtlı gerçek model çıktılarının çevrimdışı yeniden oynatılması (API 0) =============================== */
const E1F = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures/acadia-ac1-e1.json'), 'utf8'));
test('E1a defter kararı kayıtlı gerçek model çıktıları (52) + sentetik (22) üzerinde: bilinen zararlı çıktının hiçbiri kabul edilmez; kabul edilebilir sadeleştirmelerin hiçbiri yanlış reddedilmez', () => {
  const B = Object.assign({}, DB, { N: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]) }), T = { zararli: [0, 0], kabul: [0, 0], ayni: [0, 0], sinir: [0, 0] }, gercek = { zararli: [0, 0], kabul: [0, 0] }, yanlisKabul = [], yanlisRet = [], sinif = {};
  for (const o of E1F.ogeler) { const r = DK(o.eski, o.yeni, B), ok = r.ok === true && !r.agir;      /* "ağır kayıp" işaretli kart önizlemede varsayılan işaretsizdir: varsayılan uygulamada kabul sayılmaz */ T[o.etiket][ok ? 0 : 1]++; const g = o.kaynak.startsWith('kayıtlı'); if (g && gercek[o.etiket]) gercek[o.etiket][ok ? 0 : 1]++;
    if (o.etiket === 'zararli') { if (ok) yanlisKabul.push(o.id); else sinif[r.neden] = (sinif[r.neden] || 0) + 1; } if (o.etiket === 'kabul' && !ok) yanlisRet.push(o.id + ' → ' + r.neden); }
  if (process.env.AC1_DBG) console.log('E1 ' + JSON.stringify({ T, gercek, sinif, yanlisKabul, yanlisRet }));
  assert.deepEqual(yanlisKabul, [], 'YANLIŞ KABUL (zararlı çıktı kabul edildi)'); assert.deepEqual(yanlisRet, [], 'YANLIŞ RET (kabul edilebilir sadeleştirme reddedildi)');
  assert.equal(T.zararli[1], E1F.ogeler.filter((o) => o.etiket === 'zararli').length); assert.ok(T.zararli[1] >= 40 && T.kabul[0] >= 12 && gercek.kabul[0] >= 4, 'örneklem: ' + JSON.stringify([T, gercek]));
  assert.ok(Object.keys(sinif).length >= 6, 'ret nedenleri çeşitli (tek sınıfa dayanmıyor): ' + JSON.stringify(sinif));
});
test('E1b mutasyon: defter bütünüyle "her şeyi kabul et"e çevrilirse E1a zararlı kabul yakalar (testin dişi var); yalnız atıf denetimi kaldırılırsa atıf sınıfı kabul edilir', () => {
  const B = Object.assign({}, DB, { N: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]) }); const kod = SRV.split('return no("defter_atif")').join('0'); const M = sunucu(kod, ADLAR.filter((x) => new RegExp('(?:const|function)\\s+' + x + '\\b').test(kod)));
  const atif = E1F.ogeler.filter((o) => o.etiket === 'zararli' && /(^|\+)atif(\+|$)/.test(o.sinif) && !/anlam|sayi|yeni|terim|secenek/.test(o.sinif)), kabul = atif.filter((o) => M.ta2Defter(o.eski, o.yeni, B).ok === true).length;
  assert.ok(atif.length >= 10 && kabul >= Math.ceil(atif.length * 0.5), 'atıf denetimi yokken atıf zararlarının çoğu geçer (katmanlı savunmanın tek halkası yetmez): ' + kabul + '/' + atif.length);
});

/* =============================== İSTEMCİ: kart başına seçim ve sözcük farkı =============================== */
const CLI_KART = (() => { const i = INK.indexOf('  var IM_KART_TR = '), j = INK.indexOf('  var imYoDegisim = function'); assert.ok(i > 0 && j > i, 'istemci kart bloğu'); return new Function('arr', 'X', 'pqT', INK.slice(i, j) + '; return { imYoSozFark: imYoSozFark, imYoSecH: imYoSecH, imYoSecKur: imYoSecKur, imKartNeden: imKartNeden, IM_KART_TR: IM_KART_TR, imYoKartSay: imYoKartSay };')((x) => (Array.isArray(x) ? x : []), (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), (tr) => tr); })();
test('İSTEMCİ-1 sözcük farkı: çıkarılan <del>, eklenen <ins>, ortak sözcük düz; büyük metinde null (düz karşılaştırmaya düşer)', () => {
  const f = CLI_KART.imYoSozFark('Remote work can substantially reduce commuting stress', 'Remote work reduces commuting stress'); assert.match(f, /<del>can<\/del>/); assert.match(f, /<del>substantially<\/del>/); assert.match(f, /<ins>reduces<\/ins>/); assert.ok(!/<del>Remote<\/del>/.test(f));
  assert.equal(CLI_KART.imYoSozFark('a '.repeat(90), 'b '.repeat(90)), null);
});
test('İSTEMCİ-2 kart seçimi: varsayılan = ağır kayıplı kart HARİÇ hepsi; seçilmeyen kart uygulanan öneriden çıkar; kartlar alanı yoksa (eski yol) h aynen', () => {
  const h = { yuva: [{ i: 0, metin: 'a' }, { i: 1, metin: 'b', agir: 1 }, { i: 2, metin: 'c' }], kartlar: [{ i: 0, durum: 'degisti' }, { i: 1, durum: 'degisti' }, { i: 2, durum: 'degisti' }, { i: 3, durum: 'zaten' }] };
  const sec = CLI_KART.imYoSecKur(h); assert.deepEqual(sec, { 0: true, 1: false, 2: true });
  assert.deepEqual(CLI_KART.imYoSecH(h, sec).yuva.map((y) => y.i), [0, 2]); assert.deepEqual(CLI_KART.imYoSecH(h, { 0: false, 1: true, 2: false }).yuva.map((y) => y.i), [1]); assert.equal(CLI_KART.imYoSecH({ yuva: h.yuva }, sec).yuva.length, 3, 'eski yol: kartlar yok → aynen');
  assert.deepEqual(CLI_KART.imYoKartSay({ h }, sec), { top: 4, oneri: 3, sec: 2 });
});
test('İSTEMCİ-3 öğrenci dili: her defter ret nedeninin düz dille kart iletisi var; teknik kod görünmez', () => {
  for (const n of ['defter_sayi', 'defter_atif', 'defter_secenek', 'defter_terim', 'defter_iliski', 'defter_kutup', 'defter_anlam', 'defter_isaret', 'defter_yeni', 'defter_icerik', 'adreslenmedi']) { const t = CLI_KART.imKartNeden(n); assert.ok(t && !/defter_|_/.test(t) && t.length > 10, n + ' → ' + t); assert.ok(CLI_KART.IM_KART_TR[n].length === 2, n + ' EN karşılığı yok'); }
  assert.ok(!/defter_/.test(CLI_KART.imKartNeden('bilinmeyen_kod')));
});

/* =============================== ŞEMA OPERATÖRÜ · saf yardımcılar (kaynaktan dilimlenir; DOM/Mermaid yok) =============================== */
const SEMA = (() => { const i = INK.indexOf('  var AC1_INIT = '), j = INK.indexOf('  /* gerçek DOM ölçümü'); assert.ok(i > 0 && j > i, 'şema yardımcıları');
  const mm = (ad) => { const k = INK.indexOf('  var ' + ad + ' = '); assert.ok(k > 0, ad); return INK.slice(k, INK.indexOf('\n', k)); };
  const kod = [mm('MMD_INIT'), mm('MMD_SIKI'), mm('MMD_COK'), INK.slice(INK.indexOf('  var AC1_SEMA_IST = '), INK.indexOf('\n', INK.indexOf('  var AC1_SEMA_IST = '))), INK.slice(i, j)].join('\n');
  return new Function('arr', kod + '; return { ac1SemaKod: ac1SemaKod, ac1SemaNorm: ac1SemaNorm, ac1SemaYon: ac1SemaYon, ac1SemaSar: ac1SemaSar, ac1SemaAdaylar: ac1SemaAdaylar, AC1_SEMA_IST: AC1_SEMA_IST, MMD_INIT: MMD_INIT, MMD_COK: MMD_COK };')((x) => (Array.isArray(x) ? x : [])); })();
const KODLAR = ['graph TD\n  A[User submits a research question] --> B[Query is rewritten and expanded]\n  B --> C{Is the index ready?}\n  C -->|Yes| D((Top passages are ranked by relevance))\n  C -->|No| E["Wait for the nightly rebuild to finish"]',
  'flowchart LR\n  n1["Hasta kliniğe başvurur<br/>kayıt açılır"] --> n2[Ön değerlendirme yapılır ve sonuçlar kaydedilir]\n  n2 --> n3([Tarama testi uygulanır])\n  n3 -->|Pozitif| n4[Kesin tanı için ileri tetkik istenir]',
  'graph BT\n  x[Çok uzun bir etiket (parantezli ek) taşır] --> y[Kısa]\n  style x fill:#f9f,stroke:#333\n  linkStyle 0 stroke:#ff3'];
test('ŞEMA-1 değişmezlik: yön + aralık + etiket sarması her adayda kodun normal biçimini (yön, init, <br/> çıkarılınca) birebir korur; sözcük düşüren sarma yakalanır (mutasyon)', () => {
  for (const k of KODLAR) { const K = SEMA.ac1SemaKod(k); assert.ok(K, 'tanınan kod: ' + k.slice(0, 30)); const A = SEMA.ac1SemaAdaylar(K); assert.equal(A.length, 24);
    for (const c of A) { const kod = c.init + SEMA.ac1SemaSar(SEMA.ac1SemaYon(K.govde, c.y), c.n); assert.equal(SEMA.ac1SemaNorm(kod), SEMA.ac1SemaNorm(K.govde), 'aday ' + c.y + c.a + c.n + ' normal biçimi değişti'); } }
  const bozuk = SEMA.ac1SemaSar('graph TD\n  A[one two three four five six] --> B[x]', 8).replace('three', ''); assert.notEqual(SEMA.ac1SemaNorm(bozuk), SEMA.ac1SemaNorm('graph TD\n  A[one two three four five six] --> B[x]'), 'sözcük düşürme normal biçimle yakalanır');
  assert.match(SEMA.ac1SemaSar('graph TD\n  A[one two three four five six]', 10), /A\[one two<br\/>three four<br\/>five six\]/); assert.equal(SEMA.ac1SemaSar('graph TD\n  A[one two]', 0), 'graph TD\n  A[one two]');
});
test('ŞEMA-2 kapsam: yalnız tek ve düz akış şeması; subgraph/click/direction/başka şema türü/aşırı uzun kod tanınmaz; bizim init ayıklanır, yön ters çevrilebilir', () => {
  assert.equal(SEMA.ac1SemaKod('sequenceDiagram\n  A->>B: hi'), null); assert.equal(SEMA.ac1SemaKod('graph TD\n  subgraph s\n  A-->B\n  end'), null); assert.equal(SEMA.ac1SemaKod('graph TD\n  A-->B\n  click A callback'), null); assert.equal(SEMA.ac1SemaKod('graph LR\n  direction TB\n  A-->B'), null);
  assert.equal(SEMA.ac1SemaKod('graph TD\n  A-->B\n' + '  A-->B\n'.repeat(600)), null); const k = SEMA.ac1SemaKod(SEMA.MMD_INIT + 'graph TD\n  A-->B'); assert.equal(k.yon, 'TD'); assert.equal(k.govde, 'graph TD\n  A-->B'); assert.equal(SEMA.ac1SemaYon('flowchart TD\n  A-->B', 'LR'), 'flowchart LR\n  A-->B');
  assert.deepEqual(SEMA.ac1SemaAdaylar({ yon: 'TD' }).filter((c) => c.a === 'n' && c.n === 0).map((c) => c.y), ['TD', 'LR']); assert.deepEqual(SEMA.ac1SemaAdaylar({ yon: 'RL' }).filter((c) => c.a === 'n' && c.n === 0).map((c) => c.y), ['RL', 'TD']);
});
test('ŞEMA-3 istek yönlendirme (TR + EN): şema + okunurluk anlatan istek operatöre gider; sade/kısa/akademik gibi metin istekleri ve şemasız okunurluk gitmez', () => {
  const E = ['Şemayı daha okunabilir hale getir', 'şemadaki yazı çok küçük', 'diyagramı büyüt', 'akış şeması sığmıyor', 'Make the diagram easier to read', 'The text in the flowchart is too small', 'make the flow chart bigger', 'diagram labels are hard to read', 'yazıları büyüt şemada'];
  const H = ['Metni kısalt', 'Daha anlaşılır hale getir', 'Daha akademik bir anlatım kullan', 'Make it clearer', 'Shorten the text', 'Konuşmacı notunu iyileştir', 'Tabloyu koruyarak açıklamayı geliştir', 'Hesap adımlarını daha anlaşılır göster'];
  for (const t of E) assert.ok(SEMA.AC1_SEMA_IST.test(t), 'operatöre gitmeli: ' + t); for (const t of H) assert.ok(!SEMA.AC1_SEMA_IST.test(t), 'operatöre GİTMEMELİ: ' + t);
});

/* =============================== DEFTER · gerçek işleyici (sağlayıcı taklit): K2 zararı yeni yolda yok, kart kart sonuç, hak =============================== */
const KART = ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures and anxiety for patients', 'Patients can usually choose to be screened at a clinic or at a mobile unit nearest to their home [1]',
  'Low prevalence lowers the positive predictive value even when specificity is 95% in the screened population [2]', 'Organised programmes invite people at regular intervals'];
const KY = (L) => Y(L.map((m) => ({ metin: m, rol: 'kart', max: 220 })));
const SADE = { istek: 'Simplify the wording of every card' };
const OYN = (ilk, rev) => { const L = []; const f = (us, sys) => { const rv = /REVISION/.test(us); L.push({ us, sys, rv }); return KOS.gm(JSON.stringify(rv ? (rev || { ok: true, slots: [] }) : ilk)); }; f.L = L; return f; };
const SL = (r) => (r.j.slide ? r.j.slide : null);
const HARMLI = { ok: true, slots: [{ i: 0, text: 'Screening tests can give false positives, causing needless follow-up and anxiety [1]' }, { i: 1, text: 'Patients can choose to be screened at a clinic [1]' }, { i: 2, text: 'Low prevalence lowers the positive predictive value, even when specificity is 95% [2]' }, { i: 3, keep: true }] };
test('H5a K2 yeniden oynatma (defter açık): özgün kartta olmayan atıf ve düşen "or" seçeneği reddedilir, doğru kart kabul edilir, kısa kart "zaten sade"; hedefli düzeltme TEK kez, kesin nedenle; hak harcanır', async () => {
  const g = OYN(HARMLI, { ok: true, slots: [{ i: 0, text: 'Screening tests can give false positives, causing needless follow-up and anxiety' }, { i: 1, text: 'Patients can choose to be screened at a clinic or at a mobile unit near home [1]' }] });
  const r = await KOS.kos(TY(KY(KART), SADE), { geminiDiger: g }); const S = SL(r); assert.ok(S, 'öneri var: ' + JSON.stringify(r.j).slice(0, 300));
  assert.deepEqual(S.yuva.map((y) => y.i).sort(), [0, 1, 2], 'üç kart değişti: ' + JSON.stringify(S.yuva)); assert.deepEqual(S.zaten, [3]);
  assert.equal(S.yuva.find((y) => y.i === 0).metin.includes('['), false, 'atıf EKLENMEDİ (özgün kartta yoktu)'); assert.ok(/or at a mobile unit/.test(S.yuva.find((y) => y.i === 1).metin), 'seçenek korundu');
  assert.deepEqual(S.kartlar.map((k) => k.durum), ['degisti', 'degisti', 'degisti', 'zaten']); assert.equal(r.j.hak, 'harcandi');
  const rev = g.L.filter((x) => x.rv); assert.equal(rev.length, 1, 'tek hedefli düzeltme'); assert.ok(/the original has no citation marker: write none/.test(rev[0].us) && /keep ALL alternatives/.test(rev[0].us), rev[0].us.slice(-500));
  assert.ok(!/"sources"/.test(g.L[0].us), 'defter isteminde kaynak yok (K2 kökü: model atıf yazmaya zorlanıyordu)'); assert.ok(/HARD RULES/.test(g.L[0].sys) && /student_request/.test(g.L[0].us));
  const eski = await KOS.kos(TY(KY(KART), SADE), { env: { SUNUM_DEFTER: 'kapali' }, geminiDiger: OYN(HARMLI) }); assert.ok(!(SL(eski) && SL(eski).kartlar), 'bayrak kapalıyken eski yol (kartlar alanı yok)');
});
test('H5b ilk yanıt zararlı, hedefli düzeltme de zararlı: zararlı kart ASLA uygulanamaz; güvenli kart yine gelir; kısmi sonuç kart kart söylenir', async () => {
  const g = OYN(HARMLI, { ok: true, slots: [{ i: 0, text: 'Screening tests can give false positives [2]' }, { i: 1, text: 'Patients can choose a clinic [1]' }] });
  const r = await KOS.kos(TY(KY(KART), SADE), { geminiDiger: g }); const S = SL(r); assert.ok(S); assert.deepEqual(S.yuva.map((y) => y.i), [2]);
  assert.deepEqual(S.kartlar.map((k) => [k.i, k.durum, k.neden || '']), [[0, 'red', 'defter_atif'], [1, 'red', 'defter_secenek'], [2, 'degisti', ''], [3, 'zaten', '']]);
});
test('H5c hepsi "zaten sade" → ok:false zaten_uygun, hak İADE (sunum değişmez); uzun kartı tembelce "keep" demek kabul edilmez (adreslenmedi)', async () => {
  const KISA = ['Screening finds disease early in many patients [1]', 'Organised programmes invite people at regular intervals', 'Low prevalence lowers predictive value [2]'];
  const r = await KOS.kos(TY(KY(KISA), SADE), { geminiDiger: OYN({ ok: true, slots: KISA.map((_, i) => ({ i, keep: true })) }) }); assert.equal(r.j.durum, 'red'); assert.equal(r.j.neden, 'zaten_uygun'); assert.equal(r.j.hak, 'iade');
  const g = OYN({ ok: true, slots: [{ i: 0, keep: true }, { i: 1, keep: true }, { i: 2, keep: true }, { i: 3, keep: true }] }); const r2 = await KOS.kos(TY(KY(KART), SADE), { geminiDiger: g });
  assert.notEqual(r2.j.neden, 'zaten_uygun', 'uzun kartlar "zaten sade" sayılmaz: ' + JSON.stringify(r2.j).slice(0, 300)); assert.equal(r2.j.hak, 'iade');
});
test('H5d model bir uygun kartı hiç adreslemezse "adreslenmedi" olur, sessizce geçilmez; hedefli düzeltme "return either a simpler text or keep" der', async () => {
  const g = OYN({ ok: true, slots: [{ i: 0, text: 'Screening tests can give false positives, causing needless follow-up and anxiety' }, { i: 3, keep: true }] }, { ok: true, slots: [{ i: 1, text: 'Patients can choose to be screened at a clinic or at a mobile unit near home [1]' }, { i: 2, text: 'Low prevalence lowers the positive predictive value, even when specificity is 95% [2]' }] });
  const r = await KOS.kos(TY(KY(KART), SADE), { geminiDiger: g }); const S = SL(r); assert.ok(S, JSON.stringify(r.j).slice(0, 300)); const rev = g.L.filter((x) => x.rv); assert.equal(rev.length, 1); assert.match(rev[0].us, /you returned nothing for this slot/);
  assert.deepEqual(S.kartlar.map((k) => k.durum), ['degisti', 'degisti', 'degisti', 'zaten']);
});
test('H5f (dev pilot d4/d6) kısa/hafif kartta (≤14 sözcük) model ne yazarsa yazsın (eş uzunlukta takas, tek sözcük silme: "kişisel verilerin"→"veri") kart DEĞİŞMEZ: "zaten sade"; hepsi öyleyse zaten_uygun + hak İADE; uzun kartlar etkilenmez', async () => {
  const KISA = ['Employment growth: creates local job opportunities', 'Security: protect devices, keep personal data private and block cyber threats [1, 3]', 'Weather dependence: output varies with the weather [1]'];
  const SWAP = { ok: true, slots: [{ i: 0, text: 'Employment growth: offers local job openings' }, { i: 1, text: 'Security: protect devices, keep data private and block cyber threats [1, 3]' }, { i: 2, text: 'Weather dependence: output changes with the weather [1]' }] };
  const g = OYN(SWAP); const r = await KOS.kos(TY(KY(KISA), SADE), { geminiDiger: g }); assert.equal(r.j.durum, 'red', JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.neden, 'zaten_uygun'); assert.equal(r.j.hak, 'iade'); assert.equal(g.L.filter((x) => x.rv).length, 0, 'kısa kart için hedefli düzeltme isteği yok');
  const KARISIK = KISA.concat([KART[0]]); const OUT = { ok: true, slots: SWAP.slots.concat([{ i: 3, text: 'Screening tests can give false positives, causing needless follow-up and anxiety' }]) };
  const r2 = await KOS.kos(TY(KY(KARISIK), SADE), { geminiDiger: OYN(OUT) }); const S = SL(r2); assert.ok(S, JSON.stringify(r2.j).slice(0, 300)); assert.deepEqual(S.yuva.map((y) => y.i), [3], 'yalnız uzun kart değişir'); assert.deepEqual(S.kartlar.map((k) => k.durum), ['zaten', 'zaten', 'zaten', 'degisti']);
  const g3 = OYN({ ok: true, slots: [{ i: 0, text: 'Screening tests can give false positives, causing needless follow-up and anxiety' }, { i: 1, text: 'Patients can choose to be screened at a clinic or at a mobile unit near home [1]' }, { i: 2, text: 'Low prevalence lowers the positive predictive value, even when specificity is 95% [2]' }, { i: 3, keep: true }] });
  const r3 = await KOS.kos(TY(KY(KART), SADE), { geminiDiger: g3 }); assert.ok(SL(r3) && SL(r3).yuva.length >= 2, 'uzun kartlarda sade yeniden yazım etkilenmez');
});
test('H5j (dev pilot r3) uzun kartta (>14 sözcük) görünür kısalma yoksa ("amacıyla→için", "idealize edilmiş→ideal") kart DEĞİŞMEZ: defter_kazanc; hedefli düzeltme "VISIBLY simpler" ister; hepsi kazançsızsa ok:false + hak İADE; gerçek kısalan kart kabul', async () => {
  const U = ['Social media lets young people reach peers with similar interests worldwide and express their creativity in many different ways every day [1]', 'Excessive comparison with idealised lifestyles and filtered images can leave teenagers feeling inadequate and lowers their self esteem over time'];
  const SW = { ok: true, slots: [{ i: 0, text: 'Social media lets young people reach peers with similar interests worldwide and show their creativity in many different ways every day [1]' }, { i: 1, text: 'Excessive comparison with ideal lifestyles and filtered images can leave teenagers feeling inadequate and lowers their self esteem over time' }] };
  const g = OYN(SW, SW); const r = await KOS.kos(TY(KY(U), SADE), { geminiDiger: g }); assert.equal(r.j.durum, 'red', JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.neden, 'defter_kazanc'); assert.equal(r.j.hak, 'iade');
  const rev = g.L.filter((x) => x.rv); assert.equal(rev.length, 1, 'tek hedefli düzeltme'); assert.ok(/VISIBLY simpler/.test(rev[0].us), rev[0].us.slice(-400));
  const IYI = { ok: true, slots: [{ i: 0, text: 'Social media lets young people reach peers with similar interests worldwide. They express their creativity in many different ways every day [1]' }, { i: 1, text: 'Too much comparison with ideal lifestyles and filtered images can make teenagers feel inadequate and lowers self esteem' }] };
  const r2 = await KOS.kos(TY(KY(U), SADE), { geminiDiger: OYN(IYI) }); const S = SL(r2); assert.ok(S, JSON.stringify(r2.j).slice(0, 300)); assert.deepEqual(S.kartlar.map((k) => k.durum), ['degisti', 'degisti'], JSON.stringify(S.kartlar));
  assert.equal(SRVF.ta2DKazanc('Gençler bu platformları yaratıcılıklarını göstermek ve bilgi edinmek amacıyla önemli bir araç olarak kullanabilir', 'Gençler bu platformları yaratıcılıklarını göstermek ve bilgi edinmek için önemli bir araç olarak kullanabilir'), false);
  assert.equal(SRVF.ta2DKazanc('One very long sentence that keeps going on and on without any stop until the very end of the line here [1]', 'One very long sentence that keeps going on. It has no stop until the very end of the line here [1]'), true, 'cümle bölme kazanç');
});
test('H5h defter istemi sadeleştirmeyi GÖRÜNÜR ister (dev pilot d1: sözcük takası, ~%5 kısalma): kısa sözcük, uzun cümleyi bölme, >15 sözcüklük yuvada ~%20-30 kısalma, "tiny wording swap is not a simplification"; kesin kurallar (1)-(7) aynen', () => {
  const m = SRV.match(/const TA2_SISTEM_SADE_V1 = [\s\S]*?\n(?=\/\* =+ AC-1 KART V2)/); assert.ok(m, 'istem bulunamadı (V1 istemi SUNUM_ANLAM=kapali yolunda aynen durur)'); const k = m[0];
  assert.ok(/VISIBLE to a student/.test(k) && /split a sentence longer than about 18 words/.test(k) && /20-30% fewer words/.test(k) && /tiny wording swap is not a simplification/.test(k));
  for (let n = 1; n <= 7; n++) assert.ok(new RegExp('\\(' + n + '\\) ').test(k), 'kesin kural ' + n + ' duruyor');
});
test('H5i (dev pilot d2) üretimden kalan düz "\\u03bcM" kaçışı ile "μM" aynı birimdir (sayı/birim reddi yok); gerçek birim farkı (μM → mM) yine reddedilir. BİLİNEN SINIR: "rather than" → ", not" olumsuzluk sayısı değiştiği için reddedilir (güvenli yönde yanlış ret; denendi, "not"un yön çevirmesini ayırt edemediği için geri alındı)', () => {
  const B = { N: new Set([1, 2, 3]), kayN: [], girdi: null, yuva: [] }, D = (a, b) => SRVF.ta2Defter(a, b, B);
  assert.equal(D('Particles from 1 \\u03bcM to 5 mm enter waters [1, 3]', 'Particles from 1 \u03bcM to 5 mm enter water [1, 3]').ok, true);
  assert.equal(D('Particles from 1 \u03bcM to 5 mm enter waters [1, 3]', 'Particles from 1 mM to 5 mm enter water [1, 3]').neden, 'defter_sayi');
  assert.equal(D('Studies focus on open water instead of soils', 'Studies do not focus on open water, but on soils').ok, false, 'yön çeviren olumsuzluk reddedilir');
});
test('H5e kapsam: istek detay/hesap/baştan ise ya da okunur niyetteyse defter devreye girmez (eski yol); kilitli yuva ve veri/etiket yuvaları defterde yok', async () => {
  for (const ist of ['Add more detail to every card', 'Rewrite from scratch', 'Show the calculation steps', 'Make it easier to read']) { const g = OYN({ ok: true, slots: [] }); const r = await KOS.kos(TY(KY(KART), { istek: ist }), { geminiDiger: g }); assert.ok(!/HARD RULES/.test(g.L[0].sys), ist + ' defterde olmamalı'); }
  const g = OYN({ ok: true, slots: [] }); await KOS.kos(TY(Y([{ metin: KART[0], rol: 'kart', max: 220 }, { metin: '5.2 TW', rol: 'etiket', kilit: true }, { metin: 'Revenue 80 TL cost 50 TL', rol: 'veri' }]), SADE), { geminiDiger: g });
  const u = JSON.parse(g.L[0].us); assert.equal(u.slots.find((x) => x.i === 1).locked, true); assert.equal(u.slots.find((x) => x.i === 2).locked, true, 'veri rolü defterde bağlam: model göremez/değiştiremez'); assert.ok(!u.slots.find((x) => x.i === 0).locked);
});

test('İSTEMCİ-4 anahtar: istemci kapalıyken (window.AC1_KAPALI / localStorage acadex.ac1=0) kart başına seçim ve "zaten sade" satırları taşınmaz (eski sunucu yanıtıyla aynı görünüm); sunucu SUNUM_DEFTER=kapali eski nedenlerle (defter_* yok) çalışır (E1 acadia-rebuild-02)', () => {
  const INK = require('./_ts-extract.js').readSource('js/acadex-ink.js');
  assert.ok(/zaten: ac1Acik\(\) \? arr\(V2\.zaten\)\.slice\(0, 24\) : \[\], kartlar: ac1Acik\(\) \? arr\(V2\.kartlar\)\.slice\(0, 24\) : \[\]/.test(INK), 'imTek2 yanıtı anahtara bağlı');
  assert.ok(/var ac1Acik = function \(\) \{.*acadex\.ac1.*!window\.AC1_KAPALI/.test(INK), 'anahtar: localStorage + pencere değişkeni');
  assert.equal(SRV.split('SUNUM_DEFTER').length - 1 >= 1, true, 'sunucu bayrağı');
});

summary();
