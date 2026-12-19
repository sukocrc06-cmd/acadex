/* ==========================================================================
   ACADEX — ACADIA REBUILD 01 · bağımsız asetat yeniden oluşturma (tests/acadia-rebuild.js)  ·  18.12.2026

   NEDEN VAR: canlı kabulde "yeniden oluştur" 0/7 idi. Kök nedenler: düğme yalnız QA bulgusu satırında; tablo/hesap asetatı kapalı; öğrencinin istediği
   yeniden yazım (daha akademik, daha anlaşılır) YENİ İDDİA sayılıp kaynak cümlesinde ≥ %85 kapsam ya da hakem "supported" istiyordu; formül sayısızsa
   düzyazıya dönüyordu; rolü olmayan yuvada kaynakta geçmeyen (öğrencinin/hesabın) sayısı düşebiliyordu; K4: "320.000 TL" madde numarası sanılıp "000 TL" oldu.
   Bu dosya sunucu doğrulamasını GERÇEK işleyiciyle (tests/_ar-kos.js; sağlayıcılar taklit, canlı çağrı YOK) ve istemci kurallarını kaynaktan dilimleyerek
   sınar. Her kural bir karşı örnek ve gerekirse eski kodla (mutasyon) birlikte. Bu dosyanın geçmesi canlı kabul DEĞİLDİR (rapor ACADEX_ACADIA_REBUILD_01_RAPOR.md).
   Çalıştırma:  node tests/acadia-rebuild.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const KOS = require('./_ar-kos.js');
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');

/* ---------- sunucu düzeneği: üretim (bilet + kayıt) → aynı örnekte asetat_uret s:2 yeniden ---------- */
const TY = (yuva, ek) => { ek = Object.assign({}, ek || {}); const hedef = ek.hedef || 'What screening does'; delete ek.hedef;
  const f = (R, ON) => { const j = ON && ON[0] && ON[0].j; assert.ok(j && j.engine && j.engine.ek, 'TY: üretim bileti yok'); const sl = j.slides.find((x) => x.title === hedef); assert.ok(sl && sl.plan, 'TY: hedef ' + hedef);
    return Object.assign({ bilet: j.engine.ek, action: 'asetat_uret', v: 1, dil: 'en', plan: { id: sl.plan.id, baslik: sl.title, amac: null, mod: 'yeniden' }, komsu: ['Organised programmes'], butce: 2, s: 2, sorun: [], yuva,
      kaynaklar: j.sources.filter((x) => x.parca && x.parca.length).map((x) => ({ n: x.id, baslik: x.title, parca: x.parca.map((q) => q.metin) })) }, ek); };
  f.__ta = 1; return f; };
const Y = (L) => L.map((x, i) => Object.assign({ i }, typeof x === 'string' ? { metin: x } : x));
const CEV = (slots, notes, ek) => () => KOS.gm(JSON.stringify(Object.assign({ ok: true, slots }, notes ? { notes } : {}, ek || {})));
const kabul = (r, i) => (r.j.slide ? r.j.slide.yuva.find((y) => y.i === i) : null);
const red = (r, i) => { const L = (r.j.slide && r.j.slide.redler) || r.j.red || []; const x = L.find((y) => y.i === i); return x ? x.neden : (r.j.slide ? null : r.j.neden); };
const MIRAS = '    if (sy.every((s) => eskiSy.includes(s)) && at.every((n) => eskiAt.includes(n)) && !ta2Miras(duz, eski, B, rol)) return { i, metin: ta2Yaz(duz, eskiAt), kaynak: eskiAt, karar: "koru" }; }      /* REBUILD 01: miras */';
const eski = (degis) => KOS.derle(degis.reduce((s, [a, b]) => { assert.equal(s.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); return s.split(a).join(b); }, KOS.SRV_K));

/* =============================== S · sunucu doğrulaması (gerçek işleyici) =============================== */
const ESKI1 = 'Screening helps clinicians decide who needs further testing';
const YENI1 = 'Screening supports clinicians in deciding which people need further testing';
/* REBUILD 02: bu test önce "Daha anlaşılır hale getir" isteğiyle koşuyordu; YENI1 ESKI1'den uzun (9 → 11 sözcük) ve daha ağırdır ("supports … in deciding").
   Niyet uyumu eklendikten sonra o istekte bu öneri "niyet" reddi alır (S1b). Miras kuralının kendisi niyet ölçüsü olmayan bir istekle sınanır. */
test('S1 anlamı koruyan yeniden yazım MİRAS alır: kaynakta birebir cümle aranmaz, hakem çağrılmaz; eski kod aynı metni reddediyordu', async () => {
  const r = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }]), { istek: 'Use a more academic register' }), { geminiDiger: CEV([{ i: 0, text: YENI1 }]) });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); const k = kabul(r, 0); assert.ok(k && k.karar === 'koru', JSON.stringify(r.j.slide)); assert.equal(r.say.gDiger, 1, 'hakem çağrısı yok'); assert.equal(r.j.hak, 'harcandi');
  const r1 = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }]), { istek: 'Daha anlaşılır hale getir' }), { env: { SUNUM_DEFTER: 'kapali' }, geminiDiger: CEV([{ i: 0, text: YENI1 }]) });      /* AC-1: kısa kartta defter "zaten sade" der; bu test REBUILD 02 niyet ters-yön reddini sınar */
  assert.equal(r1.j.durum, 'red', 'S1b: "daha anlaşılır" isteğinde uzayan öneri uygulanmaz'); assert.equal(r1.j.neden, 'niyet'); assert.equal(r1.j.hak, 'iade', 'ters öneri hak harcatmaz'); assert.ok(r1.j.hedefli && r1.j.hedefli.yapildi === 1, 'aynı işlemde tek hedefli düzeltme denendi');
  const r0 = await KOS.kos(TY(Y([{ metin: ESKI1 }])), { geminiDiger: CEV([{ i: 0, text: YENI1 }]), kaynak: eski([[MIRAS, '    }']]) });
  assert.notEqual(r0.j.durum === 'tamam' && kabul(r0, 0) && kabul(r0, 0).karar, 'koru', 'eski kod (miras yok): ' + JSON.stringify(r0.j).slice(0, 300)); assert.equal(r0.j.hak, 'iade', 'eski kodda da red hakkı iade');
});
test('S2 karşı örnek: yeniden yazım kesinlik/neden/yön işareti ekliyorsa (always, therefore, increases) miras YOK; yeni iddia olarak kanıt ister (hakem olmadan red)', async () => {
  for (const t of ['Screening always helps clinicians decide who needs further testing', 'Screening therefore helps clinicians decide who needs further testing', 'Screening increases how clinicians decide who needs further testing']) {
    const r = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: t }]) });
    assert.ok(!(kabul(r, 0) && kabul(r, 0).karar === 'koru'), t + ' → ' + JSON.stringify(r.j).slice(0, 300)); }
});
test('S3 sayı bağı: sayı başka bir büyüklüğe taşınırsa (specificity 95% → prevalence 95%) red "baglam"; eski kod bunu koru sayıyordu', async () => {
  const E = 'Low prevalence lowers the positive predictive value even when specificity is 95% [1]', T = 'Even when prevalence is 95%, the positive predictive value stays low [1]';
  const r = await KOS.kos(TY(Y([{ metin: E, rol: 'veri', max: 160 }])), { geminiDiger: CEV([{ i: 0, text: T }]) });
  assert.equal(red(r, 0), 'baglam', JSON.stringify(r.j).slice(0, 400)); assert.equal(r.j.hak, 'iade');
  /* yalnız sözcük sırası değişen öneri tek başına "iyilesme_yok"tur (S20); kabul yolu anlamlı ikinci bir yuvayla sınanır */
  const r2 = await KOS.kos(TY(Y([{ metin: E, rol: 'veri', max: 160 }, { metin: ESKI1, rol: 'madde', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: 'Even when specificity is 95%, low prevalence lowers the positive predictive value [1]' }, { i: 1, text: YENI1 }]) });
  assert.equal(kabul(r2, 0) && kabul(r2, 0).karar, 'koru', 'aynı bağla yeniden sıralama kabul: ' + JSON.stringify(r2.j).slice(0, 300)); assert.match(kabul(r2, 0).metin, /\[1\]$/);
});
test('S4 rol taşıyan yuvada görünen HİÇBİR sayı düşmez (kaynakta olmasa da: öğrencinin/hesabın sayısı); biçim de korunur (320.000 ≠ 320,000); eski istemci (rol yok) eski davranış', async () => {
  const E = 'The programme screened 4.000 people in the scenario';
  let r = await KOS.kos(TY(Y([{ metin: E, rol: 'veri', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'The programme screened people in the scenario' }]) }); assert.equal(red(r, 0), 'sayi_kayip', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(Y([{ metin: E, rol: 'veri', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'In the scenario, the programme screened 4,000 people' }]) }); assert.ok(['sayi_kayip', 'sayi'].includes(red(r, 0)), 'binlik ayracı değişti: ' + JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(Y([{ metin: E, rol: 'veri', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'In the scenario, the programme screened 4.000 people' }]) }); assert.equal(kabul(r, 0) && kabul(r, 0).karar, 'koru', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(Y([{ metin: E }])), { geminiDiger: CEV([{ i: 0, text: 'The programme screened people in the scenario' }]) }); assert.equal(r.j.durum, 'tamam', 'rolsüz eski istek: eski kural (kaynakta olmayan sayı düşebilirdi) — yeni istemci her yuvaya rol verir');
});
test('S5 formül (simgesel de olsa) düzyazıya dönmez → red "formul"; aynı formülün düzenlenmesi kabul', async () => {
  const E = 'Break-even units = Fixed costs / Unit contribution margin';
  let r = await KOS.kos(TY(Y([{ metin: E, rol: 'metin', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'Break-even units are found by dividing fixed costs by the unit contribution margin' }]) }); assert.equal(red(r, 0), 'formul', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(Y([{ metin: E, rol: 'metin', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'Break-even units = Fixed costs ÷ Unit contribution margin' }]) }); assert.notEqual(red(r, 0), 'formul');
});
test('S4b atıf kaybı (canlı r1d: model "[1, 3]" satırını yalnız "[3]"le yeni iddiaya çevirdi): yeniden yazılan satır özgün atıflarından birini kaybederse red "atif_kayip"; atıfsız satırın kaynaklı yeni iddiası ve atıfları koruyan yeniden yazım kabul', async () => {
  const E = 'Screening services contact eligible people again after some years [1, 2]', T = 'Organised screening programmes invite people at regular intervals [2]';
  let r = await KOS.kos(TY(Y([{ metin: E, rol: 'metin', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: T }]) });
  assert.equal(red(r, 0), 'atif_kayip', JSON.stringify(r.j).slice(0, 400)); assert.equal(r.j.hak, 'iade', 'içerik reddi: hak iade');
  r = await KOS.kos(TY(Y([{ metin: 'Screening services contact eligible people again after some years', rol: 'metin', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: T }]) });
  assert.ok(kabul(r, 0) && /\[2\]$/.test(kabul(r, 0).metin), 'atıfsız satır → kaynaklı yeni iddia: ' + JSON.stringify(r.j).slice(0, 400));
  r = await KOS.kos(TY(Y([{ metin: E, rol: 'metin', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: 'Screening services contact eligible people again after several years [1, 2]' }]) });
  assert.ok(kabul(r, 0) && /\[1, ?2\]$/.test(kabul(r, 0).metin), 'atıfları koruyan yeniden yazım: ' + JSON.stringify(r.j).slice(0, 400));
  const r0 = await KOS.kos(TY(Y([{ metin: E, rol: 'metin', max: 140 }])), { geminiDiger: CEV([{ i: 0, text: T }]), kaynak: eski([['if (eskiAt.some((n) => !sec.includes(n))) return red("atif_kayip");', '']]) });
  assert.ok(kabul(r0, 0), 'mutasyon (kural yok): atıf kaybı kabul ediliyordu: ' + JSON.stringify(r0.j).slice(0, 300));
});
test('S6 uzunluk sınırı (istemcinin max\'ı; taşma uygulamadan ÖNCE yakalanır, hak harcanmaz) → red "uzun"', async () => {
  const r = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 70 }])), { geminiDiger: CEV([{ i: 0, text: YENI1 + ', which in turn reduces delays and improves the quality of care for every patient group' }]) });
  assert.equal(red(r, 0), 'uzun', JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'iade');
});
test('S7 tanımlı kısaltma (PPV) yeniden yazımda düşerse red "terim"', async () => {
  const r = await KOS.kos(TY(Y([{ metin: 'The PPV of a test falls when prevalence is low [1]', rol: 'madde', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: 'The predictive value of a test falls when prevalence is low [1]' }]) });
  assert.equal(red(r, 0), 'terim', JSON.stringify(r.j).slice(0, 300));
});
test('S8 kaynaksız asetat da yeniden yazılır (eski: gecersiz): anlamı koruyan yeniden yazım kabul, yeni iddia red', async () => {
  const r = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }, { metin: 'Screening programmes need a clear invitation process', rol: 'metin', max: 120 }]), { kaynaklar: [] }),
    { geminiDiger: CEV([{ i: 0, text: YENI1 }, { i: 1, text: 'Screening programmes cut mortality by half in every country' }]) });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 300)); assert.equal(kabul(r, 0).karar, 'koru'); assert.ok(!kabul(r, 1), 'kaynaksız yeni iddia kabul edilmez');
  const r0 = await KOS.kos(TY(Y([{ metin: ESKI1 }]), { kaynaklar: [] }), { geminiDiger: CEV([{ i: 0, text: YENI1 }]), kaynak: eski([['(!body.kaynaklar.length && !(Number(body.s) === 2 && pl.mod === "yeniden"))', '!body.kaynaklar.length']]) });
  assert.equal(r0.j.durum, 'gecersiz', 'eski kod kaynaksız asetatı istemeden reddediyordu');
});
test('S9 yalnız not kipi: görünür metni tamamen kilitli (tablo/hesap) asetatta not tek başına öneridir; not_mod yoksa sağlayıcıya gitmeden "yuva"; notun sayısı kilitli yapıda değilse red + iade', async () => {
  const kil = Y([{ metin: 'Sensitivity | Specificity', kilit: true }]), bg = { konu: 'Screening', yapi: ['Table: Test | Sensitivity | Specificity // Mammography | 87% | 89%'] };
  const NOT = 'This table compares two measures of the same screening test. Point first to sensitivity at 87% and then to specificity at 89%, and explain that both describe test accuracy rather than prevalence.';
  let gs = 0; let r = await KOS.kos(TY(kil, { baglam: bg }), { geminiDiger: () => { gs++; return KOS.gm('{}'); } }); assert.deepEqual([r.j.durum, r.j.neden, gs], ['gecersiz', 'yuva', 0], JSON.stringify(r.j));
  r = await KOS.kos(TY(kil, { baglam: bg, notMod: true, notAI: 'n' }), { geminiDiger: CEV([], NOT) }); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.slide.not, NOT); assert.equal(r.j.slide.yuva.length, 0); assert.equal(r.j.hak, 'harcandi');
  r = await KOS.kos(TY(kil, { baglam: { konu: 'Screening', yapi: [] }, notMod: true }), { geminiDiger: CEV([], NOT) }); assert.equal(r.j.durum, 'red', 'notun 87/89 sayısı hiçbir bağlamda yok'); assert.equal(r.j.hak, 'iade');
});
/* REBUILD 01 (canlı r1d, 19.12): hesap tablosu asetatında sunucu notu kabul edip hakkı düşürdü, istemcinin daha katı not denetimi sonra reddetti: hak boşa gitti.
   Kullanılabilirlik kararı artık hak düşmeden ÖNCE sunucuda (ta2NotDayanak, ta2KanitKotu); istemci yeniden yazım yolunda içerik yüzünden reddetmez, uyarır. */
const NOT_OK = 'This table compares two measures of the same screening test. Point first to sensitivity at 87% and then to specificity at 89%, and explain that both describe test accuracy rather than prevalence.';
const NOT_YENI = 'This table shows two measures. Mammography reduces breast cancer mortality among older women in national programmes.';
test('S13 hak sözleşmesi: yeniden yazımın notu hak düşmeden ÖNCE sunucuda dayanak denetiminden geçer (asetatta/kaynakta/eski notta olmayan içerik, özel ad, kesinlik → red + iade); dayanaklı not kabul; mutasyon: denetim yoksa yeni olgulu not kabul ediliyordu', async () => {
  const kil = Y([{ metin: 'Sensitivity | Specificity', kilit: true }]), bg = { konu: 'Screening', yapi: ['Table: Test | Sensitivity | Specificity // Mammography | 87% | 89%'] }, q = TY(kil, { baglam: bg, notMod: true, notAI: 'n' });
  let r = await KOS.kos(q, { geminiDiger: CEV([], NOT_OK) }); assert.deepEqual([r.j.durum, r.j.hak], ['tamam', 'harcandi'], JSON.stringify(r.j).slice(0, 300));
  for (const [n, kod] of [[NOT_YENI, 'not_dayanak'], ['This table shows two measures. The test was developed by Johnson at Harvard.', 'not_ad'], ['Sensitivity at 87% always guarantees that screening finds every case.', 'not_dayanak']]) {
    r = await KOS.kos(q, { geminiDiger: CEV([], n) }); assert.deepEqual([r.j.durum, r.j.neden, r.j.hak], ['red', kod, 'iade'], n + ' → ' + JSON.stringify(r.j).slice(0, 300)); }
  const r0 = await KOS.kos(q, { geminiDiger: CEV([], NOT_YENI), kaynak: eski([['"sayi" : yeniden ? ta2NotDayanak(hamNot, B) : "";', '"sayi" : "";']]) });
  assert.equal(r0.j.durum, 'tamam', 'mutasyon (dayanak denetimi yok): yeni olgulu not kabul ediliyordu');
  /* istemci: yeniden yazım yolunda not için ikinci (hak sonrası) içerik kapısı yok; yeni asetat yolunda imTekNot aynen */
  assert.match(INK, /var nr = V2\.not_red \? 'atif' : hedef \? null : imTekNot\(not, N, /);
  assert.match(INK, /var guv = function \(y\) \{ var m = [^\n]+ return !!m; \};/, 'yuva için hak sonrası içerik reddi yok (yalnız boş metin)');
  assert.match(INK, /if \(y\.kanit\) ek\('kanit'\);/, 'istemcinin kaynak denetimi önizleme uyarısıdır');
});
test('S14 kaynak cümlesi iddiayı geçersiz sayıyorsa (geri çekildi/tekrarlanamadı) ya da yönü tersse satır kanıt sayılmaz (hak düşmeden önce); sunucu düzenleri istemcinin birebir kopyası', async () => {
  const ek = '\nglobalThis.__TA2 = { ta2KanitKotu, TA2_GECERSIZ, TA2_ART, TA2_AZ };';
  await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }])), { geminiDiger: CEV([{ i: 0, text: YENI1 }]), kaynak: KOS.derle(KOS.SRV_K) + ek }); const T = globalThis.__TA2; assert.ok(T, 'iç işlevler');
  const B = { kaynaklar: [{ n: 1, parca: ['An early trial reported that vitamin D supplements reduce fracture risk in older adults. The trial was later retracted after data problems were found.'] }, { n: 2, parca: ['Hospital admissions for asthma fell sharply in the region after the smoking ban.'] }] };
  assert.equal(T.ta2KanitKotu('Vitamin D supplements reduce fracture risk in older adults', [1], B), 'kanit_gecersiz');
  assert.equal(T.ta2KanitKotu('Hospital admissions for asthma rose sharply in the region after the smoking ban', [2], B), 'celiski');
  assert.equal(T.ta2KanitKotu('Hospital admissions for asthma fell sharply in the region after the smoking ban', [2], B), '');
  for (const [a, b] of [['ON_GECERSIZ', 'TA2_GECERSIZ'], ['ON_YON_ART', 'TA2_ART'], ['ON_YON_AZ', 'TA2_AZ']]) assert.equal(String(T[b]), INK.match(new RegExp('  var ' + a + ' = (/.*?/iu);'))[1], a + ' = ' + b);
});
test('S15 boş açıklama hücresi (bos): yeni açıklama yeni iddiadır (kaynak desteği şart), satırın sayısını değiştiremez ya da yeni sayı ekleyemez; istemde boş hücre ve satırı ayrı alanla gider', async () => {
  const yv = Y([{ metin: '', rol: 'hucre', max: 150, bos: 1, bag: 'Meaning: Low prevalence | PPV 12%' }]); let ist = null;
  let r = await KOS.kos(TY(yv), { geminiDiger: (us, sys) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [{ i: 0, text: 'Low prevalence lowers the positive predictive value even when specificity is high [1]' }] })); } });
  assert.ok(kabul(r, 0) && /^(det|hakem)$/.test(kabul(r, 0).karar), 'kaynaklı açıklama kabul: ' + JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'harcandi');
  assert.match(String(ist), /"empty":true,"row":"Meaning: Low prevalence \| PPV 12%"/, 'istemde boş hücre + satır');
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Low prevalence cuts the positive predictive value to 7% [1]' }]) }); assert.equal(red(r, 0), 'sayi', 'satırda/kaynakta olmayan sayı: ' + JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'iade');
  r = await KOS.kos(TY(Y([{ metin: '', rol: 'hucre', max: 150 }])), { geminiDiger: CEV([{ i: 0, text: 'x' }]) }); assert.notEqual(r.j.durum, 'tamam', 'bos işaretsiz boş metin yuva değil');
});
test('S16 canlı r1e: sunucunun yeniden yazımda döndürebildiği her ret nedeninin (ta2Deger red, ta2Dogrula neden) öğrenciye özel TR iletisi var (yoksa "Öneri alınamadı" genel iletisi kalıyordu); dugum rolü sunucuda tanınır', () => {
  const S = KOS.SRV_K, a = S.indexOf('const ta2Deger = '), b = S.indexOf('async function tekAsetat', a); assert.ok(a > 0 && b > a, 'ta2Deger…tekAsetat dilimi');
  const kod = new Set([...(S.slice(a, b).matchAll(/red\("([a-z_]+)"\)|neden: "([a-z_]+)"|k\.neden = "([a-z_]+)"/g))].map((m) => m[1] || m[2] || m[3]));
  const i0 = INK.indexOf('  var IM_YO_TR = {'), i1 = INK.indexOf('  var imYoNeden', i0), tr = new Set((INK.slice(i0, i1).match(/\b([a-z_]+): '/g) || []).map((x) => x.slice(0, -3)));
  const eks = [...kod].filter((k) => !tr.has(k)); assert.ok(kod.size >= 10, 'kodlar okundu: ' + [...kod].join(' ')); assert.deepEqual(eks, [], 'iletisi olmayan ret nedeni');
  assert.match(S, /const TA2_ROLLER = \[[^\]]*"dugum"\]/); assert.match(S, /role dugum \(a diagram node label\)/);
});
test('S17 açıklama satırı (bos, rol metin): kaynaklı cümle kabul (yeni iddia: det/hakem) ve hak düşer; tabloda/kaynakta olmayan sayı reddedilir ve hak iade; istemde ayrı yönerge', async () => {
  const yv = Y([{ metin: '', rol: 'metin', max: 140, bos: 1, bag: 'Table: Test | PPV // Low prevalence | 12%' }]); let ist = null, sis = null;
  let r = await KOS.kos(TY(yv), { geminiDiger: (us, sy) => { if (!ist) { ist = us; sis = sy; } return KOS.gm(JSON.stringify({ ok: true, slots: [{ i: 0, text: 'Low prevalence lowers the positive predictive value even when specificity is high [1]' }] })); } });
  assert.ok(kabul(r, 0) && /^(det|hakem)$/.test(kabul(r, 0).karar), JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'harcandi'); assert.match(String(ist), /"empty":true,"row":"Table: Test \| PPV/);
  assert.match(String(sis || ist), /empty takeaway line under the slide's table, chart or headline figures/);
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Low prevalence cuts the positive predictive value to 7% [1]' }]) }); assert.equal(red(r, 0), 'sayi'); assert.equal(r.j.hak, 'iade');
});
test('S25 canlı r1u d3: "Keep the table and improve the explanation." → dolu tablo hücreleri modele KİLİTLİ gider (yeniden yazılmaz); boş açıklama satırı tabloyu yalnız tanımlıyorsa ("This table compares …") "genel" reddi, hak iade; sonucu söyleyen cümle kabul; istem tanım değil bulgu ister', async () => {
  const yv = Y([{ metin: 'Screening programmes for older adults in community clinics', rol: 'hucre', max: 80 }, { metin: '', rol: 'metin', max: 160, bos: 1, bag: 'Table: Test | PPV // Low prevalence | 12%' }]); let ist = null, sis = null;
  const G = { istek: 'Keep the table and improve the explanation.' };
  let r = await KOS.kos(TY(yv, G), { geminiDiger: (us, sy) => { if (!ist) { ist = us; sis = sy; } return KOS.gm(JSON.stringify({ ok: true, slots: [{ i: 1, text: 'This table compares the positive predictive value across prevalence levels [1]' }] })); } });
  assert.deepEqual([red(r, 1), r.j.hak], ['genel', 'iade'], JSON.stringify(r.j).slice(0, 300)); assert.match(String(ist), /"i":0,"text":"Screening programmes for older adults in community clinics","locked":true/, 'hücre kilitli');
  assert.match(String(sis || ist), /not a description of the table itself/);
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 1, text: 'Low prevalence lowers the positive predictive value even when specificity is high [1]' }]) }); assert.ok(kabul(r, 1), 'bulgu cümlesi kabul: ' + JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'harcandi');
  ist = null; await KOS.kos(TY(yv), { geminiDiger: (us) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } }); assert.doesNotMatch(String(ist), /"locked":true/, 'istek yoksa hücre açık');
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 1, text: 'This table compares the positive predictive value across prevalence levels [1]' }]), kaynak: eski([['if (yB0 && yB0.bos && yB0.rol === "metin" && TA2_META.test(duz) && !TA2_BULGU.test(duz)) return red("genel");', '']]) }); assert.notEqual(red(r0, 1), 'genel', 'mutasyon');
});
test('S26 canlı r1u d6: "Şemayı daha okunabilir hale getir" (süreç/şema adımları) → istem kısa, taranabilir adım ister (sayı/terim/atıf korunur); kısa adım kabul ve hak düşer; sayıyı düşüren kısaltma reddedilir; başka istekte satır yok', async () => {
  const yv = Y([{ metin: 'Glycolysis splits one glucose into 2 pyruvate molecules in the cytoplasm and yields a net gain of 2 ATP for the cell [1]', rol: 'adim', max: 170 }]); let sis = null, ist = null;
  const G = { istek: 'Şemayı daha okunabilir hale getir' };
  let r = await KOS.kos(TY(yv, G), { geminiDiger: (us, sy) => { if (!sis) { sis = sy; ist = us; } return KOS.gm(JSON.stringify({ ok: true, slots: [{ i: 0, text: 'Glycolysis: glucose → 2 pyruvate, net 2 ATP [1]' }] })); } });
  assert.match(String(sis || ist), /easier to read: rewrite each role adim or dugum slot as a short, scannable step/); assert.deepEqual([r.j.durum, r.j.hak], ['tamam', 'harcandi'], JSON.stringify(r.j).slice(0, 400));
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Glycolysis: glucose → pyruvate, net ATP gain [1]' }]) }); assert.deepEqual([red(r, 0), r.j.hak], ['sayi_kayip', 'iade']);
  sis = null; ist = null; await KOS.kos(TY(yv, { istek: 'Daha akademik bir anlatım kullan' }), { geminiDiger: (us, sy) => { if (!sis) { sis = sy; ist = us; } return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } }); assert.doesNotMatch(String(sis) + String(ist), /scannable step/);
});
test('S27 canlı r1v d5: yönergesiz istekte varsayılan sorun asetat türüne göre (gösterge: etiket + yorum cümlesi; öteki rollü: kesinlik), eski istemci TA2_GENEL; "according to CDC" atfa taşınabilir (yeni metin başlığında CDC geçen kaynağa atıf yapıyorsa terim kaybı değil), başka kaynağa atıfta ya da atıf bağlamı olmayan kısaltmada "terim"', async () => {
  const pr = async (yv, ek, env) => { let ist = null; await KOS.kos(TY(yv, ek), { env, geminiDiger: (us) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } }); return JSON.parse(String(ist)).problems; };
  const K = Y([{ metin: '5.2 TW', kilit: true, rol: 'kart' }, { metin: 'Global installed renewable capacity in 2025', rol: 'kart', max: 80 }]);
  assert.match((await pr(K))[0], /^Make each label name exactly what its figure measures/);
  assert.match((await pr(Y([{ metin: 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', rol: 'madde', max: 140 }])))[0], /^Make each point more precise/);
  assert.equal((await pr(Y([{ metin: 'Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]' }])))[0], 'Improve clarity and academic precision without changing what is already correct.', 'eski istemci aynı');
  assert.deepEqual(await pr(K, { istek: 'Metni azalt' }, { SUNUM_DEFTER: 'kapali' }), ['Improve clarity and academic precision without changing what is already correct.'], 'öğrenci yönergesi varsa varsayılan değişmez');
  const yv = Y([{ metin: 'According to the CDC, screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', rol: 'madde', max: 150 }]);
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'False positives from screening tests lead to unnecessary follow-up procedures [1]' }]) }); assert.ok(kabul(r, 0), JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.hak, 'harcandi');
  const r0 = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'False positives from screening tests lead to unnecessary follow-up procedures [1]' }]), kaynak: eski([['!(ta2KisAtif(eski, a) && at.some((n) =>', '!(false && at.some((n) =>']]) }); assert.equal(red(r0, 0), 'terim', 'mutasyon: eski kural reddederdi');
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'False positives from screening tests lead to unnecessary follow-up procedures [2]' }]) }); assert.equal(red(r, 0), 'terim', 'başlığında CDC olmayan kaynağa atıf');
  r = await KOS.kos(TY(Y([{ metin: 'Screening tests can produce false positives; CDC guidance links them to unnecessary follow-up procedures [1]', rol: 'madde', max: 150 }])), { geminiDiger: CEV([{ i: 0, text: 'False positives from screening tests lead to unnecessary follow-up procedures [1]' }]) }); assert.equal(red(r, 0), 'terim', 'atıf bağlamı yok: kısaltma kalır');
});
test('S28 canlı r1w d3: sınırı aşan ("uzun") öneri içerik reddi değildir: yedek sağlayıcı aynı işlemde sınır uyarısıyla dener (tek hak), uyan cümle kabul; içerik reddinde (sayı) yedek yok', async () => {
  const yv = Y([{ metin: '', rol: 'metin', max: 120, bos: 1, bag: 'Table: Test | PPV // Low prevalence | 12%' }]); let gq = 0, gIst = null;
  const UZUN = 'Low prevalence lowers the positive predictive value of a screening test even when its specificity is high, so many positive results are false alarms [1]';
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: UZUN }]), groqDiger: (us) => { gq++; gIst = us; return KOS.gq(JSON.stringify({ ok: true, slots: [{ i: 0, text: 'Low prevalence lowers the positive predictive value even at high specificity [1]' }] })); } });
  assert.equal(gq, 1); assert.match(String(gIst), /REVISION: a previous answer was rejected because these slots were longer than their max: slot 0 \(max 120 characters\)/);
  assert.deepEqual([r.j.durum, r.j.saglayici, r.j.hak], ['tamam', 'groq', 'harcandi'], JSON.stringify(r.j).slice(0, 300));
  gq = 0; r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Low prevalence cuts the positive predictive value to 7% [1]' }]), groqDiger: () => { gq++; return KOS.gq('{}'); } }); assert.deepEqual([gq, red(r, 0), r.j.hak], [0, 'sayi', 'iade'], 'içerik reddi yinelenmez');
  gq = 0; r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: UZUN }]), groqDiger: () => { gq++; return KOS.gq('{}'); }, kaynak: eski([['son.red !== "yazim" && son.red !== "uzun";', 'son.red !== "yazim";']]) }); assert.equal(gq, 0, 'mutasyon: eski kod yedeği denemezdi');
  /* canlı r1y d3: 260 harfi aşan yuva önerisi "bicim" değil "uzun" (yedek sınırla dener) */
  const COK = UZUN + ', and the same holds for every low-prevalence population examined in the reviewed screening programmes across the regions covered by the report [1]';
  gq = 0; r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: COK }]), groqDiger: (us) => { gq++; gIst = us; return KOS.gq(JSON.stringify({ ok: true, slots: [{ i: 0, text: 'Low prevalence lowers the positive predictive value even at high specificity [1]' }] })); } });
  assert.ok(COK.length > 260); assert.equal(gq, 1, JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.durum, 'tamam');
});
test('S29 canlı r1w d5: araya giren yan cümle sayının bağını koparmaz (eski penceredeki komşu sayı yanında kalıyorsa); grafik/tablo asetatında yönergesiz varsayılan sorun yorum cümlesi ister', async () => {
  const E = 'The global renewable electricity share increased steadily from 22.9% in 2015 to 33.5% in 2025 according to Ember data [1]', N = 'The global renewable electricity share increased steadily from 22.9% in 2015 to 33.5% in 2025, a decade-long rise according to Ember data [1]';
  const yv = Y([{ metin: E, rol: 'madde', max: 200 }]);
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: N }]) }); assert.notEqual(red(r, 0), 'baglam', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: N }]), kaynak: eski([['.some((x) => (x.k && P.has(x.k)) || (x.n && PN.has(x.n))))) return false; }', '.some((x) => x.k && P.has(x.k)))) return false; }']]) }); assert.equal(red(r, 0), 'baglam', 'mutasyon: eski kural');
  let ist = null; await KOS.kos(TY(Y([{ metin: E, rol: 'madde', max: 200 }]), { baglam: { konu: 'x', yapi: ['Chart (%): 2015 = 22.9; 2025 = 33.5'] } }), { geminiDiger: (us) => { if (!ist) ist = us; return KOS.gm(JSON.stringify({ ok: true, slots: [] })); } });
  assert.match(JSON.parse(String(ist)).problems[0], /^Make each label name exactly what its figure measures/);
});
test('S32 canlı r1y: bir Gemini modelinin GÜNLÜK kotası dolunca (429 "per day") yalnız o model 60 dk istek atmadan geçilir; genel geri çekilme kurulmaz, öteki model (birincil Flash-Lite) istek atar; günlük olmayan 429 eskisi gibi genel geri çekilme', async () => {
  const js = KOS.derle(KOS.SRV_K).match(/async function gmCagir[\s\S]*?\n}\n/)[0];
  const kur = (kod) => { const D = { geriCekilme: 0, gunluk: new Map() }; return { D, g: new Function('PLAN_UC', 'aiDurum', 'PLAN_GERI_MS', 'kisaDusun', (kod || js) + '; return gmCagir;')('https://generativelanguage.googleapis.com/v1/models', D, 600000, () => null) }; };
  const Y429 = (gov) => ({ ok: false, status: 429, text: async () => gov, json: async () => ({}), headers: { get: () => null } }), OK = { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{}' }] }, finishReason: 'STOP' }] }), headers: { get: () => null } };
  const GUN = JSON.stringify({ error: { code: 429, message: 'Quota exceeded for metric: generate_content_free_tier_requests, limit: 20, model: gemini-x-flash, description: Generate content requests per day limit exceeded on Free Tier.', status: 'RESOURCE_EXHAUSTED' } });
  let n = [], { D, g } = kur(); const ort = (y) => ({ fetch: async (u) => { n.push(String(u).match(/models\/([^:]+):/)[1]); return y; }, simdi: Date.now, env: () => '' });
  let r = await g(ort(Y429(GUN)), 'k', { model: 'gemini-x-flash', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 });
  assert.equal(r.durum, 'kota'); assert.equal(D.geriCekilme, 0, 'genel geri çekilme yok'); assert.ok(D.gunluk.get('gemini-x-flash') > Date.now() + 50 * 60000);
  r = await g(ort(OK), 'k', { model: 'gemini-x-flash', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 }); assert.deepEqual([r.durum, r.hata, n.length], ['kota', 'gunluk', 1], 'aynı model istek atmaz');
  r = await g(ort(OK), 'k', { model: 'gemini-y-flash-lite', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 }); assert.equal(n[1], 'gemini-y-flash-lite', 'öteki model istek atar'); assert.notEqual(r.hata, 'gunluk');
  ({ D, g } = kur()); await g(ort(Y429('{"error":{"code":429,"message":"Resource has been exhausted (e.g. check quota)."}}')), 'k', { model: 'gemini-x-flash', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 });
  assert.ok(D.geriCekilme > Date.now(), 'günlük olmayan 429: genel geri çekilme');
  const eskiJs = eski([['      if (gunK) gnl!.set(m.model, o.simdi() + 60 * 60_000);\n      else if (res.status === 429)', '      if (res.status === 429)']]).match(/async function gmCagir[\s\S]*?\n}\n/)[0];
  assert.notEqual(eskiJs, js); ({ D, g } = kur(eskiJs)); await g(ort(Y429(GUN)), 'k', { model: 'gemini-x-flash', dusun: null }, 's', [{ text: 'u' }], { zamanMs: 1000 }); assert.ok(D.geriCekilme > Date.now(), 'mutasyon: eski kod genel geri çekilme kuruyordu');
});
test('S31 canlı r1y d4: köken etiketi ("(Kurgusal veriler)") düşen yuva reddedilir; model yuvaları "Adım n –" diye numaraladıysa reddedilen yuva yalnız etiketini alır (metni özgün, atıfları aynı) ve dizi 1..n kesintisiz kalır; yalnız etiket alan yuva tek başına iyileştirme sayılmaz; dizi kesikse miras yok', async () => {
  const yv = Y([{ metin: 'Formül tanımı: NBD = toplam [Rt ÷ (1 + i)^t] - Başlangıç Yatırımı formülü ile hesaplama yapılır. [1]', rol: 'veri', kilit: true },
    { metin: "Varsayımsal örnek: Başlangıç yatırımı 300.000 TL, yıllık net nakit girişi 130.000 TL ve iskonto oranı %12'dir (Kurgusal veriler).", rol: 'veri', max: 193 },
    { metin: 'Nakit indirgeme: 3 yıl boyunca yıllık 130.000 TL nakit akışının %12 iskonto oranına göre bugünkü değeri hesaplanır (Kurgusal veriler).', rol: 'veri', max: 201 },
    { metin: 'Sonuç: Yapılan hesaplama sonucunda NBD pozitif çıkmakta ve rüzgâr türbini yatırımı karlı bulunmaktadır (Kurgusal veriler).', rol: 'metin', max: 168 }]);
  const G = { dil: 'tr', istek: 'Hesap adımlarını daha anlaşılır göster', girdi: { veri: ['başlangıç yatırımı 300.000 TL, 3 yıl boyunca yıllık net nakit girişi 130.000 TL, iskonto oranı %12'] } };
  const S = [{ i: 1, text: "Adım 1 - Varsayımsal veriler: Başlangıç yatırımı 300.000 TL, 3 yıl boyunca yıllık net nakit girişi 130.000 TL, iskonto oranı %12'dir." },
    { i: 2, text: "Adım 2 - Nakit indirgeme: 3 yıl boyunca elde edilen 130.000 TL'lik nakit akışlarının %12 iskonto oranına göre bugünkü değeri hesaplanır." },
    { i: 3, text: 'Adım 3 - Sonuç: Yapılan hesaplama sonucunda NBD pozitif çıkmakta ve rüzgâr türbini yatırımı karlı bulunmaktadır.' }];
  let r = await KOS.kos(TY(yv, G), { geminiDiger: CEV(S) });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 500));
  const M = (i) => (r.j.slide.yuva.find((y) => y.i === i) || {}).metin;
  assert.match(M(1), /^Adım 1 - Varsayımsal veriler/);
  assert.equal(M(2), 'Adım 2 - Nakit indirgeme: 3 yıl boyunca yıllık 130.000 TL nakit akışının %12 iskonto oranına göre bugünkü değeri hesaplanır (Kurgusal veriler).');
  assert.equal(M(3), 'Adım 3 - Sonuç: Yapılan hesaplama sonucunda NBD pozitif çıkmakta ve rüzgâr türbini yatırımı karlı bulunmaktadır (Kurgusal veriler).');
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([S[0], Object.assign({}, S[2], { text: S[2].text.replace('Adım 3', 'Adım 4') })]) });
  assert.equal((r.j.slide.yuva.find((y) => y.i === 3) || {}).metin, undefined, 'dizi kesik (1, 4): miras yok');
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([S[1], S[2]]) }); assert.equal(r.j.durum, 'red', 'yalnız etiket: iyileştirme değil');
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV(S), kaynak: eski([['  if (eski && rol && TA2_KURGU.test(ta2Duz(eski)) && !TA2_KURGU.test(duz)) return red("icerik_kayip");      /* köken etiketi düşmez */', '']]) });
  assert.doesNotMatch(String((r0.j.slide.yuva.find((y) => y.i === 3) || {}).metin), /Kurgusal/, 'mutasyon: köken etiketi düşüyordu');
  const r1 = await KOS.kos(TY(yv, G), { geminiDiger: CEV(S), kaynak: eski([['N.every((n, x) => n === x + 1)) aday.forEach', 'false) aday.forEach']]) });
  assert.equal((r1.j.slide.yuva.find((y) => y.i === 2) || {}).metin, undefined, 'mutasyon: mirassız numara boşluğu');
});
test('S30 canlı r1x d3: kısaltma istenmeden eski metindeki sayımın (≥3 öğe) bir öğesi düşerse icerik_kayip, hak iade; bütün öğeleri koruyan yeniden yazım kabul; "Metni azalt" isteğinde kural yok; Türkçe sayım da', async () => {
  const E = 'Comparative evaluation: The matrix summarizes cost, capacity factor, land use, and intermittency characteristics of screening programmes [1]';
  const yv = Y([{ metin: E, rol: 'metin', max: 200 }]), G = { istek: 'Keep the table and improve the explanation.' };
  let r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Comparative evaluation: The matrix summarizes cost and capacity factor characteristics of screening programmes [1]' }]) }); assert.deepEqual([red(r, 0), r.j.hak], ['icerik_kayip', 'iade'], JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Comparative evaluation: The matrix sets cost, capacity factor, land use and intermittency of screening programmes side by side [1]' }]) }); assert.notEqual(red(r, 0), 'icerik_kayip', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv, { istek: 'Shorten the text' }), { geminiDiger: CEV([{ i: 0, text: 'The matrix summarizes cost and capacity factor of screening programmes [1]' }]) }); assert.notEqual(red(r, 0), 'icerik_kayip', 'kısaltma istendi');
  const T = Y([{ metin: 'Tarama programları maliyet, duyarlılık, özgüllük ve erişim açısından karşılaştırılır [1]', rol: 'madde', max: 160 }]);
  r = await KOS.kos(TY(T, { dil: 'tr' }), { geminiDiger: CEV([{ i: 0, text: 'Tarama programları maliyet ve erişim açısından karşılaştırılır [1]' }]) }); assert.equal(red(r, 0), 'icerik_kayip');
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Comparative evaluation: The matrix summarizes cost and capacity factor characteristics of screening programmes [1]' }]), kaynak: eski([['if (eski && rol && !TA2_KISALT.test(String(B.istek || "")) && ta2SayimKayip(eski, duz).length) return red("icerik_kayip");', '']]) }); assert.notEqual(red(r0, 0), 'icerik_kayip', 'mutasyon: eski kod kabul ediyordu');
});
test('S18 canlı r1g: Gemini Türkçe adımları harfleri düşmüş yazdı ("Günes", "yogunlasarak"): bağlamdaki yazımla katlanınca aynı olan ≥2 bozuk sözcük → "yazim" reddi, hak iade, içerik reddi sayılmaz (yedek sağlayıcı aynı işlemde denenir); doğru yazım ve tek rastlantı kabul; istem doğru Türkçe yazımı ister', async () => {
  const yv = Y([{ metin: 'Güneş enerjisi okyanuslardan buharlaşmayı başlatır ve su buharı yoğunlaşarak bulutları oluşturur [1]', rol: 'adim', max: 140 }]);
  const BOZUK = 'Günes enerjisiyle buharlasan su yogunlasarak bulutlari olusturur [1]', DOGRU = 'Güneş enerjisiyle buharlaşan su yoğunlaşarak bulutları oluşturur [1]';
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: BOZUK }]) }); assert.deepEqual([r.j.durum, r.j.neden, r.j.hak], ['red', 'yazim', 'iade'], JSON.stringify(r.j).slice(0, 300));
  let gq = 0; r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: BOZUK }]), groqDiger: () => { gq++; return KOS.gq(JSON.stringify({ ok: true, slots: [{ i: 0, text: DOGRU }] })); } });
  assert.equal(gq, 1, 'yazım reddi içerik reddi değil: yedek sağlayıcı aynı işlemde'); assert.deepEqual([r.j.durum, r.j.saglayici, r.j.hak], ['tamam', 'groq', 'harcandi'], JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: DOGRU }]) }); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Güneş enerjisiyle buharlaşan su yoğunlaşarak bulut oluşturur; kar da bir yağış biçimidir [1]' }]) }); assert.notEqual(r.j.neden, 'yazim', 'tek rastlantı (yoksa bile) yazım reddi değil');
  const S = KOS.SRV_K; assert.match(S, /"Turkish, with correct Turkish spelling \(ç, ğ, ı, İ, ö, ş, ü\)"/); assert.match(S, /son\.red !== "zarf" && son\.red !== "yazim"/);
  const r0 = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: BOZUK }]), kaynak: eski([['ta2Yazim([', 'false && ta2Yazim([']]) }); assert.notEqual(r0.j.neden, 'yazim', 'mutasyon: denetim yoksa bozuk yazım kabul ediliyordu (' + r0.j.durum + ')');
});
test('S19 canlı r1i: yapılı yuva (tablo hücresi, etiket, öğrenci verisi, şema düğümü) içeriğinin >%20\'sini düşüren öneri "koru" sayılmaz → icerik_kayip, hak iade; ret nedeni "aynı" yuvaların ardında kalmaz; serbest metinde kısaltma eskisi gibi', async () => {
  const yv = Y([{ metin: 'Diazotrophic bacteria such as Rhizobium', rol: 'hucre', max: 60 }, { metin: 'Decomposers (fungi, bacteria, small animals)', rol: 'hucre', max: 60 }]);
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Diazotrophic bacteria such as Rhizobium' }, { i: 1, text: 'Decomposers (fungi, bacteria)' }]) });
  assert.deepEqual([r.j.durum, r.j.neden, r.j.hak], ['red', 'icerik_kayip', 'iade'], JSON.stringify(r.j).slice(0, 400));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 1, text: 'Decomposers such as fungi, bacteria and small animals' }]) }); assert.notEqual(r.j.neden, 'icerik_kayip', 'içerik korunmuş yeniden yazım: ' + JSON.stringify(r.j).slice(0, 300));
  const m = Y([{ metin: 'Decomposers such as fungi, bacteria and small soil animals break down organic matter into ammonium [1]', rol: 'madde', max: 140 }]);
  r = await KOS.kos(TY(m, { istek: 'Metni azalt' }), { geminiDiger: CEV([{ i: 0, text: 'Decomposers break down organic matter into ammonium [1]' }]) }); assert.notEqual(red(r, 0), 'icerik_kayip', 'serbest madde kısaltması (öğrenci kısaltma istedi) bu kurala girmez');
  r = await KOS.kos(TY(m), { geminiDiger: CEV([{ i: 0, text: 'Decomposers break down organic matter into ammonium [1]' }]) }); assert.equal(red(r, 0), 'icerik_kayip', 'canlı r1x d3: kısaltma istenmeden sayım öğeleri düşemez (S30)');
  const r0 = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 1, text: 'Decomposers (fungi, bacteria)' }]), kaynak: eski([['if (eski && TA2_YAPILI.includes(rol))', 'if (false)']]) }); assert.equal(r0.j.durum, 'tamam', 'mutasyon: kural yoksa bilgi düşüren hücre kabul ediliyordu');
});
test('S20 canlı r1k: görünür değişiklik yalnız bir-iki sözcükse (gösterge etiketi eşanlamlıya, "Kısa vadede" → "Kısa sürede") öneri gerçek iyileştirme değildir → iyilesme_yok, hak iade; anlamlı yeniden yazım, dolan boş yuva ve ek madde harcar; anlamlı kısmı reddedildiyse o neden söylenir', async () => {
  const yv = Y([{ metin: 'Organised screening invites a defined population at regular intervals', rol: 'etiket', max: 80 }, { metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }]);
  const KUC = 'Organised screening invites a defined population at regular time intervals';      /* tek sözcük eklendi (canlı: "Ciro Başabaş" → "Ciro Bazında Başabaş") */
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: KUC }]) });
  assert.deepEqual([r.j.durum, r.j.neden, r.j.hak], ['red', 'iyilesme_yok', 'iade'], JSON.stringify(r.j).slice(0, 400));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: KUC }, { i: 1, text: ESKI1 }]) }); assert.equal(r.j.neden, 'iyilesme_yok', 'aynı yuva + küçük değişiklik');
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 1, text: 'Screening helps clinicians decide who needs further testing, as it was ' + 'proven [1]' }]) }); assert.equal(r.j.hak, 'iade');
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 1, text: YENI1 }]) }); assert.equal(r.j.hak, 'harcandi', 'anlamlı yeniden yazım: ' + JSON.stringify(r.j).slice(0, 300));
  const yb = Y([{ metin: 'Screening helps clinicians decide who needs further testing', rol: 'madde', max: 140 }, { metin: '', rol: 'metin', max: 140, bos: 1, bag: 'Headline figures: 4,000 units · Monthly break-even volume' }]);
  r = await KOS.kos(TY(yb), { geminiDiger: CEV([{ i: 0, text: 'Screening helps clinicians decide who needs further diagnostic testing' }, { i: 1, text: 'Low prevalence lowers the positive predictive value even when specificity is high [1]' }]) });
  assert.ok(kabul(r, 1), 'dolan boş yuva anlamlıdır: ' + JSON.stringify(r.j).slice(0, 400)); assert.equal(r.j.hak, 'harcandi');
  const r0 = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: KUC }]), kaynak: eski([['    if (!anlamli) return', '    if (false) return']]) });
  assert.equal(r0.j.hak, 'harcandi', 'mutasyon: kapı yoksa küçük değişiklik hak harcatıyordu');
});
test('S21 canlı r1n: öğrenci kısaltma istemediyse özgün satırın belirttiği SEÇENEK ("veya adet ile satış fiyatının çarpımıyla", "or a stool sample…") yeniden yazımda düşemez → icerik_kayip, hak iade; seçeneği koruyan yeniden yazım ve "Metni azalt" isteği kabul; eşanlamlı netleştirme (S18) bu kurala girmez', async () => {
  const E = 'Screening can use a blood test or a stool sample that a laboratory examines [1]', yv = Y([{ metin: E, rol: 'madde', max: 140 }]), KIS = 'Screening can use a blood test [1]';
  let r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: KIS }]) }); assert.deepEqual([r.j.durum, r.j.neden, r.j.hak], ['red', 'icerik_kayip', 'iade'], JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: 'Screening may rely on a blood test or on a stool sample examined by a laboratory [1]' }]) }); assert.notEqual(red(r, 0), 'icerik_kayip', 'seçenek korunmuş');
  r = await KOS.kos(TY(yv, { istek: 'Metni azalt' }), { geminiDiger: CEV([{ i: 0, text: KIS }]) }); assert.notEqual(red(r, 0), 'icerik_kayip', 'kısaltma istendi');
  const r0 = await KOS.kos(TY(yv), { geminiDiger: CEV([{ i: 0, text: KIS }]), kaynak: eski([['TA2_SECENEK.test(ta2Duz(eski)) && !TA2_SECENEK.test(duz)', 'false']]) }); assert.notEqual(red(r0, 0), 'icerik_kayip', 'mutasyon: kural yoksa seçenek sessizce düşüyordu');
  let sys0 = ''; await KOS.kos(TY(yv), { geminiDiger: (us, sys) => { sys0 = sys; return CEV([{ i: 0, text: E }])(); } }); assert.ok(/keeps every fact, alternative/.test(sys0), 'yeni istemci isteminde koruma yönergesi');
});
test('S22 canlı r1p: öğrenci hesap adımı istediğinde yuvadaki AÇIK ve DOĞRU işlemin sonucu (80 TL − 50 TL = 30 TL; 120.000 TL ÷ 30 TL = 4.000) yeni sayı sayılmaz → öğrencinin satırı, hak harcanır; yanlış sonuç ya da öğrencinin olmayan işlenen → "sayi" reddi, hak iade; istem adım yazmayı yalnız hesap isteğinde söyler', async () => {
  const G = { dil: 'tr', istek: 'Hesap adımlarını daha anlaşılır göster', girdi: { veri: ['Aylık sabit giderler 120.000 TL, birim satış fiyatı 80 TL, birim değişken maliyet 50 TL'] } };
  const yv = Y([{ metin: 'Adet sonucu: İşletmenin başabaş noktası 4.000 birim olarak gerçekleşmektedir; bu miktarın altı zarar, üstü kâr üretir.', rol: 'veri', max: 220 }]);
  const IYI = 'Adım 1 – Birim katkı payı: 80 TL − 50 TL = 30 TL. Adım 2 – Başabaş noktası: 120.000 TL ÷ 30 TL = 4.000 birim; bu miktarın altı zarar, üstü kâr üretir.';
  let sys0 = ''; let r = await KOS.kos(TY(yv, G), { geminiDiger: (us, sys) => { sys0 = sys; return CEV([{ i: 0, text: IYI }])(); } });
  assert.deepEqual([r.j.durum, r.j.hak], ['tamam', 'harcandi'], JSON.stringify(r.j).slice(0, 400)); assert.match(sys0, /asks to see the calculation steps/);
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: IYI.replace('= 30 TL', '= 35 TL').replace('÷ 30 TL', '÷ 35 TL') }]) }); assert.deepEqual([red(r, 0), r.j.hak], ['hesap', 'iade'], 'yanlış ara sonuç: ' + JSON.stringify(r.j).slice(0, 300));
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: IYI.replace('80 TL − 50 TL', '90 TL − 60 TL') }]) }); assert.ok(['sayi', 'icerik_kayip'].includes(red(r, 0)) && r.j.hak === 'iade', 'öğrencinin olmayan işlenen: ' + red(r, 0));
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: IYI }]), kaynak: eski([['const tv = rol && !(yB0 && yB0.bos) ? ta2Turev(duz, tvIz,', 'const tv = false ? ta2Turev(duz, tvIz,']]) }); assert.ok(['sayi', 'icerik_kayip'].includes(red(r0, 0)), 'mutasyon: kural yoksa doğru ara sonuç reddediliyordu (r1p): ' + red(r0, 0));
  const tn = Y([{ metin: 'Adet bazında formül: Başabaş noktası, toplam sabit giderlerin birim katkı payına bölünmesiyle elde edilir. [1]', rol: 'metin', max: 200 }]);
  r = await KOS.kos(TY(tn, G), { geminiDiger: CEV([{ i: 0, text: 'Adım 1 – Birim katkı payı: 80 TL − 50 TL = 30 TL' }]) }); assert.deepEqual([red(r, 0), r.j.hak], ['icerik_kayip', 'iade'], 'sayısız tanım cümlesi hesap adımıyla değiştirilemez (r1q)');
  const hb = Y([{ metin: '', rol: 'hucre', max: 150, bos: 1, bag: 'Varsayımsal girdiler | Birim Satış Fiyatı = 80 TL; Birim Değişken Maliyet = 50 TL' }]);
  r = await KOS.kos(TY(hb, G), { geminiDiger: CEV([{ i: 0, text: 'Adım 1 – Birim katkı payı: 80 − 50 = 30 TL' }]) }); assert.notEqual(r.j.durum, 'tamam', 'boş tablo hücresi satırında olmayan sonucu yazamaz (r1q): ' + JSON.stringify(r.j).slice(0, 200));
  await KOS.kos(TY(yv, Object.assign({}, G, { istek: 'Daha akademik bir anlatım kullan' })), { geminiDiger: (us, sys) => { sys0 = sys; return CEV([{ i: 0, text: IYI }])(); } }); assert.ok(!/asks to see the calculation steps/.test(sys0), 'hesap istenmedi');
});
test('S23 canlı r1s (EN): yöntem cümlesi ("by dividing annual occupied bed days by 365 days") öğrencinin verisiyle doğrulanmış adıma dönüşür ("35,040 ÷ 365 = 96 patients"; "96 ÷ 120 × 100 = 80%"): işlenen olan sayının bağ denetimi bu yüzden "baglam" vermez; doğrulanmamış taşıma yine baglam', async () => {
  const G = { dil: 'en', istek: 'Show the calculation steps more clearly', girdi: { veri: ['a ward has 120 staffed beds and recorded 35,040 occupied bed-days over one year (365 days)'] } };
  const yv = Y([{ metin: 'Calculate average daily census by dividing annual occupied bed days by 365 days.', rol: 'adim', max: 115 }, { metin: 'Calculate bed occupancy rate by dividing average daily census by total staffed beds and multiplying by 100.', rol: 'adim', max: 149 }]);
  const C = [{ i: 0, text: 'Step 1 – Average Daily Census (ADC): 35,040 ÷ 365 = 96 patients.' }, { i: 1, text: 'Step 2 – Bed Occupancy Rate: 96 ÷ 120 × 100 = 80%.' }];
  let r = await KOS.kos(TY(yv, G), { geminiDiger: CEV(C) }); assert.deepEqual([r.j.durum, r.j.hak, red(r, 0), red(r, 1)], ['tamam', 'harcandi', null, null], JSON.stringify(r.j).slice(0, 500));
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV(C), kaynak: eski([['if (!n || n.length < 2 || H.has(n)) continue;', 'if (!n || n.length < 2) continue;']]) }); assert.equal(red(r0, 0), 'baglam', 'mutasyon: işlenen sayı bağ denetimine giriyordu (r1s)');
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Average daily census reaches 365 patients in busy wards.' }]) }); assert.equal(red(r, 0), 'baglam', 'doğrulanmamış taşıma');
});
test('S24 canlı r1u d4: hesap adımı asetatın KİLİTLİ tablosundaki sayıları işlenen olarak kullanabilir (indirgenmiş değerlerin toplamı, toplam − öğrencinin yatırımı); sonuç yine aritmetikle doğrulanır, yanlış sonuç "hesap" reddi', async () => {
  const G = { dil: 'tr', istek: 'Hesap adımlarını daha anlaşılır göster', girdi: { veri: ['başlangıç yatırımı 300.000 TL, 3 yıl boyunca yıllık net nakit girişi 130.000 TL, iskonto oranı %12'] }, baglam: { konu: 'NBD', yapi: ['Tablo: Dönem | Nakit Girişi (TL) | İndirgenmiş Değer (TL) // Yıl 1 | 130.000 | 116.071,43 // Yıl 2 | 130.000 | 103.635,20 // Yıl 3 | 130.000 | 92.531,43 // Toplam | 390.000 | 312.238,06'] } };
  const yv = Y([{ metin: 'Yıl 1 bugünkü değeri: 130.000 ÷ (1 + 0,12)^1 = 116.071,43 TL nakit girişi sağlar.', rol: 'metin', max: 260 }]);
  const IYI = [{ i: 0, text: 'Yıl 1 bugünkü değeri: 130.000 ÷ (1 + 0,12)^1 = 116.071,43 TL; toplam bugünkü değer 116.071,43 + 103.635,20 + 92.531,43 = 312.238,06 TL; NBD = 312.238,06 − 300.000 = 12.238,06 TL.' }];
  let r = await KOS.kos(TY(yv, G), { geminiDiger: CEV(IYI) }); assert.deepEqual([r.j.durum, r.j.hak, red(r, 0)], ['tamam', 'harcandi', null], JSON.stringify(r.j).slice(0, 600));
  const r0 = await KOS.kos(TY(yv, G), { geminiDiger: CEV(IYI), kaynak: eski([['new Set<string>([...gS, ...(B.baglamN || [])])', 'new Set<string>(gS)']]) }); assert.notEqual(r0.j.durum, 'tamam', 'mutasyon: kilitli tablo sayıları işlenen değildi');
  r = await KOS.kos(TY(yv, G), { geminiDiger: CEV([{ i: 0, text: 'Yıl 1 bugünkü değeri: 130.000 ÷ (1 + 0,12)^1 = 116.071,43 TL; NBD = 312.238,06 − 300.000 = 13.238,06 TL.' }]) }); assert.deepEqual([red(r, 0), r.j.hak], ['hesap', 'iade'], 'yanlış NBD');
  r = await KOS.kos(TY(yv, Object.assign({}, G, { istek: 'Daha akademik bir anlatım kullan' })), { geminiDiger: CEV(IYI) }); assert.deepEqual([red(r, 0), r.j.hak], ['formul', 'iade'], 'hesap istenmediyse formül yuvasına eşitlik eklenmez (EK1)');
});
test('S10 istem: öğrencinin isteği, bağlam (önceki/sonraki/kilitli yapı), yapay zekâ notu ve yuva rol/max modele AYRI alanlarla gider; öğrencinin olmayan not girdi sayılmaz', async () => {
  let us0 = '', sys0 = ''; const bg = { konu: 'Medical screening', once: { t: 'Introduction', b: ['Screening finds disease early'] }, sonra: { t: 'Organised programmes', b: [] }, yapi: ['Table: A | B // x | y'] };
  const r = await KOS.kos(TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }, { metin: 'Short label', kilit: true }]), { istek: 'Daha akademik bir anlatım kullan', baglam: bg, notAI: 'AI note about screening.', girdi: { not: 'öğrenci değil', notOgrenci: false } }),
    { geminiDiger: (us, sys) => { us0 = us; sys0 = sys; return CEV([{ i: 0, text: YENI1 }])(); } });
  assert.equal(r.j.durum, 'tamam'); const u = JSON.parse(us0);
  assert.equal(u.student_request, 'Daha akademik bir anlatım kullan'); assert.equal(u.context.previous.t, 'Introduction'); assert.deepEqual(u.context.locked_parts, ['Table: A | B // x | y']); assert.equal(u.current_notes_ai, 'AI note about screening.');
  assert.deepEqual(u.slots[0], { i: 0, text: ESKI1, role: 'metin', max: 120 }); assert.equal(u.slots[1].locked, true); assert.ok(!('max' in u.slots[1]), 'kilitli yuvaya max gitmez');
  assert.ok(!us0.includes('öğrenci değil'), 'öğrencinin olmayan not girdi diye gitmez'); assert.match(sys0, /student_request is the student's own wish/); assert.match(sys0, /current_notes_ai are the existing speaker notes written by AI/); assert.match(sys0, /Never exceed max characters/);
});
test('S11 eski istek (yeni alan yok) birebir eski istemi görür (TA2_EK boş)', async () => {
  let sys0 = ''; await KOS.kos(TY(Y([ESKI1])), { geminiDiger: (us, sys) => { sys0 = sys; return CEV([{ i: 0, text: YENI1 }])(); } });
  assert.ok(!/student_request|current_notes_ai|locked_parts|Never exceed max/.test(sys0), 'yeni kurallar yalnız yeni alanlarla');
});
test('S12 hak: eşzamanlı iki istek aynı hakkı iki kez kullanamaz (ikincisi sağlayıcıya gitmeden "suruyor"/bütçe); içerik reddi iade, kullanılabilir öneri harcanır', async () => {
  let gs = 0; const r = await KOS.kos([TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }])), TY(Y([{ metin: ESKI1, rol: 'metin', max: 120 }]))], { esZaman: true, geminiDiger: async () => { gs++; await new Promise((z) => setTimeout(z, 30)); return CEV([{ i: 0, text: YENI1 }])(); } });
  const D = r.R.map((x) => x.j.durum).sort(); assert.ok(D.includes('tamam'), JSON.stringify(D)); assert.ok(gs <= 2, 'en çok iki fiziksel çağrı');
  assert.ok(r.R.every((x) => x.j.durum === 'tamam' || /^(suruyor|butce)$/.test(x.j.durum)), JSON.stringify(r.R.map((x) => [x.j.durum, x.j.neden])));
});

/* =============================== I · istemci kuralları (kaynaktan dilim) =============================== */
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 50)); return src.slice(i, j); };
const CB = INK.match(/  var cleanB = function[^\n]+/)[0];
const cleanB = new Function(CB + '; return cleanB;')();
test('I1 K4: madde numarası soyucu "320.000 TL"yi "000 TL" yapmaz; gerçek numara (1. / 2) ) yine soyulur; TR/EN biçimler', () => {
  assert.equal(cleanB('320.000 TL — Başabaş cirosu'), '320.000 TL — Başabaş cirosu'); assert.equal(cleanB('4,000 units break even'), '4,000 units break even'); assert.equal(cleanB('1.5 mg per day'), '1.5 mg per day');
  assert.equal(cleanB('2. Adım: katkı payı'), 'Adım: katkı payı'); assert.equal(cleanB('3) Sonuç'), 'Sonuç'); assert.equal(cleanB('- madde'), 'madde'); assert.equal(cleanB('12. 320.000 TL'), '320.000 TL');
  const eskiCB = new Function(CB.replace('(?![\\d.,])', '') + '; return cleanB;')(); assert.equal(eskiCB('320.000 TL — Başabaş cirosu'), '000 TL — Başabaş cirosu', 'eski kod K4\'ü üretiyordu');
});
/* imYuva + imYuvaUygula dilimi (ALE bloğu) */
const ALE = cut(INK, '  /* ---------- ALE (18.12.2026) YENİDEN OLUŞTUR v2 (istemci)', '  var imYoKalite2 = function');
const ITS = INK.match(/  var imTekSayi = function[^\n]+/)[0];
const IK = new Function('kunyeSahibi', 'edUyariTasi', 'var arr = function (x) { return Array.isArray(x) ? x : []; }; var kyHash = function (x) { return "h" + String(x).length; }; var titleOf = function (s) { return s.t; };' + ITS + ALE + '; return { imYuva: imYuva, imYuvaUygula: imYuvaUygula, imMmdDugum: imMmdDugum, imMmdYaz: imMmdYaz };');
const istemci = (ek) => IK(ek && ek.kunye || (() => null), ek && ek.uyari);
const el = (type, o) => Object.assign({ type }, o);
test('I2 yuva rolleri: sayılı satır "veri" (artık kilitli değil, sunucu sayıları korur); simgesel formül kilitli; KPI etiketi "etiket"; süreç adımı "adim"; iki sütun "kart"; künye kilitli', () => {
  const C = istemci({ kunye: (s, e) => (e.k ? {} : null) });
  let s = { t: 'Başabaş', lay: 'list', els: [el('h', { text: 'Başabaş' }), el('ul', { text: 'Başabaş adedi 4.000 adettir\nBEP = Sabit maliyet / Birim katkı payı\nMaliyet davranışı karar için önemlidir' })] };
  let Y0 = C.imYuva({}, s, []).yuva; assert.deepEqual(Y0.map((y) => [y.rol, y.kilit]), [['veri', false], ['madde', true], ['madde', false]]); assert.ok(Y0[0].max >= Y0[0].metin.length);
  s = { t: 'Göstergeler', lay: 'stat', els: [el('h', { text: 'Göstergeler' }), el('h', { text: '30 TL' }), el('t', { text: 'Birim katkı payı her satıştan kalan tutardır' })] };
  assert.deepEqual(C.imYuva({}, s, []).yuva.filter((y) => !y.kilit).map((y) => y.rol), ['etiket']);
  s = { t: 'Süreç', lay: 'list', els: [el('h', { text: 'Süreç' }), el('ellipse', {}), el('t', { text: 'Örneklemi tanımla ve katılımcıları seç' }), el('arrow', {})] };
  assert.deepEqual(C.imYuva({}, s, []).yuva.map((y) => y.rol), ['adim']);
  s = { t: 'Karşılaştırma', lay: 'two', els: [el('h', { text: 'Karşılaştırma' }), el('ul', { text: 'Nitel yöntem anlamı derinlemesine inceler', x: 70 }), el('ul', { text: 'Nicel yöntem ölçüm ve genelleme sağlar', x: 500 }), el('t', { text: 'Fotoğraf: Ankara Kalesi, Vikipedi', k: 1 })] };
  Y0 = C.imYuva({}, s, []).yuva; assert.deepEqual(Y0.slice(0, 2).map((y) => y.rol), ['kart', 'kart']); assert.ok(Y0.length === 2, 'künye (fotoğraf yazısı) yuvaya girmez');
});
test('I2b canlı r1v d4: öğrenci hesap adımı istediyse ("Hesap adımlarını daha anlaşılır göster") SAYILI hesap satırı yazılabilir yuvadır (sayılar/eşitlik sunucuda korunur, yeni sonuç doğrulanır); simgesel formül kilitli kalır (EK1); istek yoksa sayılı hesap satırı kilitli', () => {
  const C = istemci();
  const s = { t: 'Hesap', lay: 'list', els: [el('h', { text: 'Hesap' }), el('t', { text: '1. Yıl bugünkü değeri: 130.000 / (1,12)^1 = 116.071,43 TL.' }), el('t', { text: 'NBD = Σ CF / (1 + r)^t − ilk yatırım' })] };
  assert.deepEqual(C.imYuva({}, s, [], true).yuva.map((y) => y.kilit), [false, true]);
  assert.deepEqual(C.imYuva({}, s, []).yuva.map((y) => y.kilit), [true, true]);
  assert.match(INK, /var kip = imYoKip\(d, s, ist\.istek\), notMod = !!ist\.notMod \|\| \(!kip\.yuva && kip\.not && !String\(ist\.istek \|\| ''\)\.trim\(\)\)/, 'görünür değişiklik isteyene yalnız not önerilmez');
});
test('I2c canlı r1v d1: numaralı listedeki sıra işareti ("01") gösterge sayılmaz: satırlar "etiket" değil metin yuvası (uzunluk sınırı kısa etikete göre değil)', () => {
  const C = istemci(), s = { t: 'Spacing', lay: 'list', els: [el('h', { text: 'Spacing' }), el('h', { text: '01' }), el('t', { text: 'Spacing effect: Spreading study sessions over time consolidates memory' }), el('h', { text: '02' }), el('t', { text: 'Encoding variability: Contextual variation provides richer encoding' })] };
  assert.deepEqual(C.imYuva({}, s, []).yuva.filter((y) => !y.kilit).map((y) => y.rol), ['metin', 'metin']);
  const k = { t: 'Göstergeler', lay: 'list', els: [el('h', { text: 'Göstergeler' }), el('h', { text: '5.2 TW' }), el('t', { text: 'Global installed renewable capacity in 2025' })] };
  assert.deepEqual(C.imYuva({}, k, []).yuva.filter((y) => !y.kilit).map((y) => y.rol), ['etiket'], 'gerçek gösterge hâlâ etiket');
});
test('I2d canlı r1w d4: hesap isteğinde sayılı (veri) satırın uzunluk sınırı öğe kutusunun ölçülen boş yeri kadar genişler (≤1,8 kat, ≤260); istek yoksa, ölçüm yoksa ya da satır sayısızsa sınır aynı', () => {
  const C = istemci(), mk = () => ({ t: 'Hesap', lay: 'list', els: [el('h', { text: 'Hesap' }), el('ul', { text: 'Yıl bazlı indirme: 1. yıl 116.071 TL, 2. yıl 103.635 TL ve 3. yıl 92.531 TL bugünkü değere ulaşır.\nYatırım kararı uzun vadeli nakit akışlarına dayanır ve dikkatle yorumlanmalıdır', x: 70, y: 150, w: 820, h: 300 })] });
  const olc = (fn) => { globalThis.measureH = () => 150; globalThis.yaziHazirMi = () => true; try { return fn(); } finally { delete globalThis.measureH; delete globalThis.yaziHazirMi; } };
  const n = 'Yıl bazlı indirme: 1. yıl 116.071 TL, 2. yıl 103.635 TL ve 3. yıl 92.531 TL bugünkü değere ulaşır.'.length, mx = Math.round(n * 1.25) + 15, m2 = Math.round('Yatırım kararı uzun vadeli nakit akışlarına dayanır ve dikkatle yorumlanmalıdır'.length * 1.25) + 15;
  assert.deepEqual(olc(() => C.imYuva({}, mk(), [], true)).yuva.map((y) => [y.rol, y.max]), [['veri', Math.min(260, Math.round(mx * 1.8))], ['madde', m2]]);
  assert.deepEqual(olc(() => C.imYuva({}, mk(), [])).yuva.map((y) => y.max), [mx, m2], 'istek yok');
  assert.deepEqual(C.imYuva({}, mk(), [], true).yuva.map((y) => y.max), [mx, m2], 'ölçüm yok');
});
test('I3 tablo: yalnız açıklama hücresi yuvadır (sayısız, ≥4 sözcük, ilk sütun ve başlık değil); uygulama hücreyi yerinde değiştirir, satır/sütun sayısı aynı', () => {
  const C = istemci(), tb = { headers: ['Ölçüt', 'Nitel', 'Nicel'], rows: [['Amaç', 'Anlamı derinlemesine inceleyerek açıklamak', 'Ölçmek'], ['Örneklem', '12 katılımcı', '400 katılımcı']] };
  const s = { t: 'Tablo', lay: 'table', els: [el('h', { text: 'Tablo' }), el('table', { table: JSON.parse(JSON.stringify(tb)) })] }, V = C.imYuva({}, s, []);
  assert.deepEqual(V.yuva.map((y) => [y.metin, y.rol]), [['Anlamı derinlemesine inceleyerek açıklamak', 'hucre']]); assert.deepEqual(V.harita[0], { ei: 1, r: 0, c: 1 });
  C.imYuvaUygula(s, { yuva: [{ i: 0, metin: 'Olguyu bağlamı içinde derinlemesine yorumlamak' }], harita: V.harita, sil: [], ek: [] });
  assert.equal(s.els[1].table.rows[0][1], 'Olguyu bağlamı içinde derinlemesine yorumlamak'); assert.deepEqual(s.els[1].table.rows[1], tb.rows[1]); assert.deepEqual(s.els[1].table.headers, tb.headers);
});
test('I3b boş açıklama hücresi (canlı r1d "Formül | Ne anlatır", ikinci sütun boş): başlıklı sütunun boş hücresi yazılabilir yuva (bos, satır bağı bag); sayılı/formüllü hücre kilitli; uygulama yalnız o hücreyi doldurur', () => {
  const C = istemci(), tb = { headers: ['Formül', 'Ne anlatır'], rows: [['Birim katkı payı = 80 TL − 50 TL = 30 TL', ''], ['Başabaş (adet) = 120.000 ÷ 30 = 4.000 adet', ''], ['', '']] };
  const s = { t: 'Hesap', lay: 'table', els: [el('h', { text: 'Hesap' }), el('table', { table: JSON.parse(JSON.stringify(tb)) })] }, V = C.imYuva({}, s, []);
  assert.deepEqual(V.yuva.map((y) => [y.metin, y.rol, y.bos, y.kilit]), [['', 'hucre', 1, false], ['', 'hucre', 1, false]], 'iki boş açıklama hücresi; boş satır yuva değil');
  assert.equal(V.yuva[0].bag, 'Ne anlatır: Birim katkı payı = 80 TL − 50 TL = 30 TL'); assert.equal(V.acik, 2);
  C.imYuvaUygula(s, { yuva: [{ i: 1, metin: 'Sabit giderleri karşılamak için satılması gereken en az ürün sayısı' }], harita: V.harita, sil: [], ek: [] });
  assert.deepEqual(s.els[1].table.rows[1], ['Başabaş (adet) = 120.000 ÷ 30 = 4.000 adet', 'Sabit giderleri karşılamak için satılması gereken en az ürün sayısı']); assert.deepEqual(s.els[1].table.rows[0], tb.rows[0]); assert.deepEqual(s.els[1].table.headers, tb.headers);
});
test('I3c şema (strateji F): Mermaid düğüm etiketleri yuvadır (uzun etiket yazılabilir, ≤3 sözcük kilitli); uygulama yalnız etiketi değiştirir: düğüm sayısı, sıra, oklar ve ok etiketleri aynı; Mermaid yoksa şema yuvası açılmaz', () => {
  const C = istemci(), code = 'flowchart LR\n  n0["Işık enerjisi klorofil<br/>tarafından soğurulur"]\n  n1["ATP ve NADPH"]\n  n2["Calvin döngüsünde karbon<br/>tutulur ve şeker üretilir"]\n  n0 -->|enerji| n1\n  n1 --> n2';
  const s = { t: 'Fotosentez', lay: 'diagram', els: [el('h', { text: 'Fotosentez' }), el('mmd', { code, svg: '<svg/>', dgDugum: ['a', 'b', 'c'] })] };
  const W0 = globalThis.window; globalThis.window = {}; let V = C.imYuva({}, s, []); assert.equal(V.yuva.length, 0, 'Mermaid yok: şema yuvası yok');
  globalThis.window = { mermaid: {} }; V = C.imYuva({}, s, []); globalThis.window = W0;
  assert.deepEqual(V.yuva.map((y) => [y.metin, y.kilit, y.rol]), [['Işık enerjisi klorofil tarafından soğurulur', false, 'dugum'], ['ATP ve NADPH', true, 'dugum'], ['Calvin döngüsünde karbon tutulur ve şeker üretilir', false, 'dugum']]);
  C.imYuvaUygula(s, { yuva: [{ i: 2, metin: 'Calvin döngüsü: karbon tutulur, şeker oluşur [2]' }], harita: V.harita, sil: [], ek: [], dgSvg: { 1: '<svg>yeni</svg>' } });
  const yeni = s.els[1].code; assert.deepEqual(C.imMmdDugum(yeni).map((n) => n.l), ['Işık enerjisi klorofil tarafından soğurulur', 'ATP ve NADPH', 'Calvin döngüsü: karbon tutulur, şeker oluşur']);
  assert.deepEqual(yeni.split('\n').filter((l) => /-->/.test(l)), ['  n0 -->|enerji| n1', '  n1 --> n2'], 'oklar aynı'); assert.equal(s.els[1].svg, '<svg>yeni</svg>'); assert.equal(s.els[1].dgDugum[2], 'Calvin döngüsü: karbon tutulur, şeker oluşur');
  assert.ok(!/\[2\]/.test(yeni) && !/"[^"\n]*"[^\]]/.test(yeni.split('\n')[3]), 'etikette atıf/ayraç yok');
  assert.match(INK, /if \(o\.h && o\.h\.dgCizilmedi\) return \{ red: 'sema' \};/, 'çizilemeyen şema uygulanmaz'); assert.match(INK, /\.then\(imYoSema\(s\)\)\.then\(function \(h\) \{/, 'şema önizlemeden önce çizilir');
});
test('I3e canlı r1u/r1v d3: "Keep the table …" isteğinde dolu hücreler kilitli (istemci = sunucu kuralı); tablo asetatın altına kadar doluysa yer sıklaştırmayla (sx-tb-sik: punto/satır/sütun/metin aynı) açılır, uygulamada tablo sik olur; sıklaştırma da yetmezse "tablo_yer" (hak yok); istek yokken hücreler açık', () => {
  const C = istemci(), tb = { headers: ['Metric', 'Solar PV', 'Onshore Wind'], rows: [['Dual Land Use', 'Agrivoltaics and rooftop integration', 'Agriculture and grazing between turbines'], ['Direct Land Footprint', '1-2.5 hectares / MW', '0.3-1 hectare / MW']] };
  const mk = () => ({ t: 'Land use', lay: 'table', els: [el('h', { text: 'Land use', x: 70, y: 46, w: 820, h: 74 }), el('table', { table: JSON.parse(JSON.stringify(tb)), x: 70, y: 120, w: 820, h: 340 }), el('t', { text: 'Source: [1, 2, 3]', x: 70, y: 470, w: 820, h: 30 })] });
  const olc = (f, fn) => { globalThis.measureH = f; globalThis.yaziHazirMi = () => true; try { return fn(); } finally { delete globalThis.measureH; delete globalThis.yaziHazirMi; } };
  let s = mk(), V = olc((e) => (e.sik ? 280 : 330), () => C.imYuva({}, s, [], false, true));
  assert.deepEqual(V.yuva.filter((q) => q.rol === 'hucre').map((q) => q.kilit), [true, true], 'dolu hücreler kilitli');
  const yb = V.yuva.filter((q) => q.bos); assert.equal(yb.length, 1, 'sıklaştırmayla yer açıldı'); assert.deepEqual(V.harita[yb[0].i].yeni, { x: 70, y: 416, w: 820, h: 46, kis: { ei: 1, h: 286, sik: 1 } });
  const once = JSON.stringify(s.els[1].table); C.imYuvaUygula(s, { yuva: [{ i: yb[0].i, metin: 'Wind uses far less direct land per MW than solar PV [1].' }], harita: V.harita, sil: [], ek: [] });
  assert.deepEqual([s.els[1].sik, s.els[1].h, s.els[1].size, JSON.stringify(s.els[1].table), s.els.length, s.els[3].y], [1, 286, undefined, once, 4, 416], 'tablo içeriği/puntosu aynı, yalnız sık');
  s = mk(); V = olc(() => 330, () => C.imYuva({}, s, [], false, true)); assert.deepEqual([V.acik, V.tbYer], [0, true], 'sıklaştırma da yetmezse tablo_yer');
  s = mk(); V = olc(() => 330, () => C.imYuva({}, s, [])); assert.deepEqual([V.yuva.filter((q) => q.rol === 'hucre' && !q.kilit).length, V.tbYer], [2, false], 'istek yokken hücreler açık');
  const sk = SRV.match(/const TA2_TABLO_KORU = (\/.+\/iu);/)[1], ik = INK.match(/var IM_TB_KORU = (\/.+\/iu);/)[1]; assert.equal(ik, sk, 'istemci = sunucu kuralı');
  ['Keep the table and improve the explanation.', 'Tabloyu koruyarak açıklamayı geliştir', 'leave the table unchanged'].forEach((x) => assert.ok(new RegExp(ik.slice(1, -3), 'iu').test(x), x));
  ['Tabloyu sadeleştir', 'Make the table clearer'].forEach((x) => assert.ok(!new RegExp(ik.slice(1, -3), 'iu').test(x), x));
  assert.match(INK, /tablo_yer: 'Tablo korunduğunda asetatta açıklama satırına yer kalmıyor; hak harcanmadı\./);
});
test('I3d açıklama satırı (canlı r1f: kısa hücreli tabloda açık yuva yoktu, istek yalnız notu değiştirdi): açık yuvası olmayan tablo/grafik asetatında tablonun altında ≥40 px boşluk varsa bos metin yuvası; uygulama yeni öğe EKLER, tablo ve öteki öğeler aynı; boşluk yoksa ya da açık yuva varsa açılmaz', () => {
  const C = istemci(), tb = { headers: ['Süreç', 'Etken', 'Sonuç'], rows: [['Buharlaşma', 'Güneş enerjisi', 'Su buharı'], ['Sızma', 'Yerçekimi', 'Yeraltı suyu']] };
  const mk = (ky) => ({ t: 'Karşılaştırma', lay: 'table', els: [el('h', { text: 'Karşılaştırma', x: 70, y: 46, w: 820, h: 74 }), el('table', { table: JSON.parse(JSON.stringify(tb)), x: 70, y: 207, w: 820, h: 207 }), el('t', { text: 'Kaynak: [1, 2]', x: 70, y: ky, w: 820, h: 34, color: '#334' })] });
  const s = mk(478), V = C.imYuva({}, s, []), y = V.yuva.filter((q) => !q.kilit);
  assert.deepEqual(y.map((q) => [q.rol, q.bos, q.max]), [['metin', 1, 180]], 'sınır kutudan (canlı r1w d3: sabit 140 doğru cümleyi reddediyordu): 46 px → 2 satır × 820 px'); assert.equal(y[0].bag, 'Table: Süreç | Etken | Sonuç // Buharlaşma | Güneş enerjisi | Su buharı // Sızma | Yerçekimi | Yeraltı suyu');
  assert.deepEqual(V.harita[y[0].i], { ei: -1, yeni: { x: 70, y: 424, w: 820, h: 46 } }, 'tablonun altı ile kaynak satırı arası');
  const once = JSON.stringify(s.els); C.imYuvaUygula(s, { yuva: [{ i: y[0].i, metin: 'Buharlaşma ve sızma suyu farklı yönlere taşır [1].' }], harita: V.harita, sil: [], ek: [] });
  assert.equal(s.els.length, 4); assert.deepEqual(JSON.stringify(s.els.slice(0, 3)), once, 'var olan öğeler aynı'); assert.deepEqual([s.els[3].type, s.els[3].text, s.els[3].y, s.els[3].h, s.els[3].color], ['t', 'Buharlaşma ve sızma suyu farklı yönlere taşır [1].', 424, 46, '#334']);
  assert.equal(C.imYuva({}, mk(450), []).yuva.filter((q) => !q.kilit).length, 0, 'boşluk 40 px altında: yuva yok');
  const s2 = mk(478); s2.els.push(el('t', { text: 'Buharlaşma güneş enerjisiyle olur ve su buharı üretir', x: 70, y: 140, w: 820, h: 40 })); assert.ok(!C.imYuva({}, s2, []).yuva.some((q) => q.bos), 'açık yuva varsa açıklama satırı açılmaz');
  /* canlı r1h: hücreleri yuva olan tablo (≥4 sözcüklü hücreler) + kutu içerikten büyük (ölçülen 211 px, kutu 320 px; kaynak satırı hemen altta) */
  const tb2 = { headers: ['Process', 'Carried out by', 'Result'], rows: [['Ammonification', 'Decomposers (bacteria and fungi)', 'Inorganic ammonia / ammonium']] };
  const s3 = { t: 'Comparison', lay: 'table', els: [el('h', { text: 'Comparison', x: 70, y: 46, w: 820, h: 74 }), el('table', { table: tb2, x: 70, y: 150, w: 820, h: 320 }), el('t', { text: 'Source: [1, 2]', x: 70, y: 478, w: 820, h: 34 })] };
  assert.ok(!C.imYuva({}, s3, []).yuva.some((q) => q.bos), 'ölçüm yokken kutuya göre yer yok');
  globalThis.measureH = () => 211; globalThis.yaziHazirMi = () => true; let V3; try { V3 = C.imYuva({}, s3, []); } finally { delete globalThis.measureH; delete globalThis.yaziHazirMi; }
  const yb = V3.yuva.filter((q) => q.bos); assert.equal(V3.yuva.filter((q) => q.rol === 'hucre' && !q.kilit).length, 2, 'hücre yuvaları duruyor'); assert.equal(yb.length, 1, 'hücre yuvası varken de açıklama satırı');
  assert.deepEqual(V3.harita[yb[0].i].yeni, { x: 70, y: 377, w: 820, h: 64, kis: { ei: 1, h: 217 } });
  C.imYuvaUygula(s3, { yuva: [{ i: yb[0].i, metin: 'Ammonification returns organic nitrogen to the soil as ammonium [1].' }], harita: V3.harita, sil: [], ek: [] });
  assert.deepEqual([s3.els[1].h, s3.els[1].y, s3.els.length, s3.els[3].y], [217, 150, 4, 377], 'tablo kutusu içerik boyuna iner, yeri aynı; satır altına');
  assert.match(INK, /if \(s\.els\.length > T0\.length\) s\.els\.splice\(T0\.length\); arr\(s\.els\)\.forEach\(function \(e, i\) \{ if \(!e \|\| T0\[i\] == null\) return;/, 'önizleme eklenen öğeyi geri alır');
  assert.match(INK, /if \(imTasar\(s\)\) \{ if \(s\.els\.length > T0\.length\) s\.els\.splice\(T0\.length\);[^\n]*if \(T0\[i\]\[2\] != null\) e\.h = T0\[i\]\[2\];/, 'taşmada eklenen öğe ve tablo kutusu geri alınır');
});
test('I4 canlı r1x d5: aynı sayfanın iki adresi (biri "#:~:text=" ekli, sunucu kimliği 1 ve 9) istemcide tek kayda birleşir; ikinci kimliğin parçası kendi kimliğini taşır ve yeniden oluşturma isteğinde birinci kimlikle GÖNDERİLMEZ (sunucu yeniden etiketleme sayıp yetki/parca diyordu); tek adresli kaynakta alan yok', () => {
  const txt = (x) => String(x == null ? '' : x).trim(), arr = (x) => (Array.isArray(x) ? x : []);
  const titleOf = new Function(cut(INK, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')(), kunyeSahibi = new Function(INK.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
  const KB = cut(INK, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const K = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', KB + ';return { kaynakKur: kaynakKur };')(arr, txt, titleOf, { mark: 1 }, kunyeSahibi);
  const P = (t) => ({ metin: t + ' renewable electricity generation share rose across regions in the review period.', tur: 'pasaj' });
  const r = K.kaynakKur([], [{ tmp: 1, n: 1, tur: 'web', url: 'https://www.ornek.org/rapor/elektrik', baslik: 'Elektrik raporu', parca: [P('Birinci parça')] }, { tmp: 9, n: 2, tur: 'web', url: 'https://www.ornek.org/rapor/elektrik#:~:text=Globally', baslik: 'Elektrik raporu', parca: [P('Dokuzuncu parça')] }]);
  assert.equal(r.kaynaklar.length, 1); assert.deepEqual(r.kaynaklar[0].parca.map((p) => p.kid), [undefined, 9]); assert.equal(r.kaynaklar[0].kid, 1);
  const tek = K.kaynakKur([], [{ tmp: 3, n: 1, tur: 'web', url: 'https://www.baska.org/x', baslik: 'X', parca: [P('Tek parça')] }]); assert.ok(!('kid' in tek.kaynaklar[0].parca[0]));
  const TK = new Function('arr', 'idKokler', 'kokEs', 'slaytMaddeleri', INK.match(/  var imTekKaynak = function[\s\S]*?return L\.sort[^\n]+\n/)[0] + ';return imTekKaynak;')(arr, (t) => String(t).toLowerCase().match(/[a-zçğıöşü]{4,}/g) || [], (a, b) => a === b, () => []);
  const L = TK({ kaynaklar: r.kaynaklar }, { t: 'Renewable electricity share' }, { src: [] });
  assert.equal(L.length, 1); assert.deepEqual([L[0].kid, L[0].parca.length], [1, 1]); assert.match(L[0].parca[0], /^Birinci parça/);
  const M = new Function('arr', 'idKokler', 'kokEs', 'slaytMaddeleri', INK.match(/  var imTekKaynak = function[\s\S]*?return L\.sort[^\n]+\n/)[0].replace('.filter(function (p) { return !(p && p.kid > 0 && p.kid !== +k.kid); })', '') + ';return imTekKaynak;')(arr, (t) => String(t).toLowerCase().match(/[a-zçğıöşü]{4,}/g) || [], (a, b) => a === b, () => []);
  assert.equal(M({ kaynaklar: r.kaynaklar }, { t: 'Renewable electricity share' }, { src: [] })[0].parca.length, 2, 'mutasyon: süzgeçsiz iki kimliğin parçası tek kimlikle gidiyordu');
});
test('I3e önizleme penceresi (canlı r1h: iki bölme 900 px, görüntü alanından taşıyordu): pencere body\'de olduğundan küçük resmi mutlak konumlayan kural pencere stilinde de var', () => {
  assert.match(INK, /'\.ax-sxd \.qa-pv \.sx-thv\{width:100%\}\.ax-sxd \.qa-pv \.sx-thv > \.sx-slide\{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none\}\.ax-sxd \.qa-pv \.pv-two > div\{min-width:0\}'/);
  assert.match(INK, /var sxDlg = function \(\) \{ sxCss\(\); var d = document\.createElement\('dialog'\); d\.className = 'sx-dlg ax-sxd'; document\.body\.appendChild\(d\);/, 'pencere body\'de (kuralın neden gerektiği)');
});
test('I3f önizleme asetatı (canlı r1j: iki sütun boş çiziliyordu): sunum kapsamındaki .sx- kuralları tek kaynaktan pencere önizlemesi kapsamına kopyalanır; @media korunur, başka kökenli sayfa atlanır, kapsam dışı kural kopyalanmaz', () => {
  const a = INK.indexOf('  var SX_KAPSAM = '), b = INK.indexOf("return out.join(''); };", a) + "return out.join(''); };".length; assert.ok(a > 0 && b > a);
  const K = ':is(#acadexsunum-view.axu, #axu-layer)', kural = (sel, gov) => ({ selectorText: sel, cssText: sel + ' { ' + gov + ' }' });
  const ss = [{ cssRules: [kural(K + ' .sx-el', 'position: absolute;'), kural(K + ' .sx-slide', 'width: 960px; height: 540px;'), kural('.ax-sxd .sxd-in', 'width: 780px;'), kural(K + ' button', 'color: red;'),
    { media: { mediaText: '(max-width: 640px)' }, cssRules: [kural(K + ' .sx-tb td', 'padding: 2px;'), kural('body', 'margin: 0;')] }] }, { get cssRules() { throw new Error('SecurityError'); } }];
  const f = new Function('document', INK.slice(a, b) + '; return sxPvKural();'); const o = f({ styleSheets: ss });
  assert.equal(o, '.ax-sxd .sx-thv .sx-el { position: absolute; }.ax-sxd .sx-thv .sx-slide { width: 960px; height: 540px; }@media (max-width: 640px){.ax-sxd .sx-thv .sx-tb td { padding: 2px; }}');
  assert.equal(new Function('document', INK.slice(a, b) + '; return sxPvKural();')({}), '', 'stil sayfası yoksa (Node) boş');
  assert.match(INK, /st\.textContent \+= sxPvKural\(\);\n    document\.head\.appendChild\(st\);/, 'pencere stiline eklenir');
});
test('I3g gösterge asetatı (canlı r1k: yalnız kısa etiketler yazılabiliyordu): stat düzeninde göstergelerin altında ≥40 px yer varsa açıklama satırı (bos metin) açılır; bağ değer ve etiketleri okuma sırasıyla taşır; yer yoksa açılmaz', () => {
  const C = istemci(), st = (yL) => ({ t: 'Break-even', lay: 'stat', els: [el('h', { text: 'Break-even', x: 70, y: 46, w: 820, h: 74 }), el('h', { text: '4.000 adet', x: 70, y: 190, w: 400, h: 110 }), el('t', { text: 'Aylık Adet Başabaş Noktası', x: 70, y: 310, w: 400, h: yL }),
    el('h', { text: '320.000 TL', x: 490, y: 190, w: 400, h: 110 }), el('t', { text: 'Aylık Ciro Başabaş Noktası', x: 490, y: 310, w: 400, h: yL })] });
  const s4 = st(90), V = C.imYuva({}, s4, []), yb = V.yuva.filter((q) => q.bos);
  assert.equal(yb.length, 1, JSON.stringify(V.yuva)); assert.equal(yb[0].rol, 'metin'); assert.equal(yb[0].bag, 'Headline figures: 4.000 adet · Aylık Adet Başabaş Noktası · 320.000 TL · Aylık Ciro Başabaş Noktası');
  assert.deepEqual(V.harita[yb[0].i].yeni, { x: 70, y: 410, w: 820, h: 64 });
  C.imYuvaUygula(s4, { yuva: [{ i: yb[0].i, metin: 'İşletme ayda 4.000 adet ya da 320.000 TL satışın altında zarar eder [1].' }], harita: V.harita, sil: [], ek: [] });
  assert.deepEqual([s4.els.length, s4.els[5].type, s4.els[5].y, s4.els[1].text, s4.els[3].text], [6, 't', 410, '4.000 adet', '320.000 TL'], 'göstergeler aynı, satır altında');
  assert.ok(!C.imYuva({}, st(170), []).yuva.some((q) => q.bos), 'yer yoksa açıklama satırı yok');
  const s5 = st(90); s5.lay = 'list'; assert.ok(!C.imYuva({}, s5, []).yuva.some((q) => q.bos), 'stat dışı (açık metin yuvası olan) asetatta yok');
});
test('I4 uyarı işareti (doğrulanmamış sayı) yeniden yazılan satıra edUyariTasi ile taşınır; sessizce kaybolmaz', () => {
  const cag = []; const C = istemci({ uyari: (e, w0, y0, t0) => { cag.push([w0, t0]); e.warn = (e.warn || []).concat(String(e.text).split('\n').filter((l) => /4\.000/.test(l))); } });
  const s = { t: 'X', lay: 'list', els: [el('h', { text: 'X' }), el('ul', { text: 'Başabaş adedi 4.000 adettir\nMaliyet davranışı karar için önemlidir', warn: ['Başabaş adedi 4.000 adettir'], why: { 'Başabaş adedi 4.000 adettir': 'doğrula' } })] }, V = C.imYuva({}, s, []);
  C.imYuvaUygula(s, { yuva: [{ i: 0, metin: 'Başabaş noktasında satış 4.000 adettir' }], harita: V.harita, sil: [], ek: [] });
  assert.equal(cag.length, 1); assert.deepEqual(s.els[1].warn, ['Başabaş noktasında satış 4.000 adettir']);
});
test('I4b istemci kalite bekçisi tek atıf numarasının düşmesini de kayıp sayar ([1, 3] → [3]); sıralama/biçim farkı kayıp değil', () => {
  const imYoAtif = new Function(INK.match(/  var imYoAtif = function[^\n]+/)[0] + '; return imYoAtif;')();
  assert.deepEqual(imYoAtif('A [1, 3] b [4–5]'), [1, 3, 4, 5]); assert.deepEqual(imYoAtif('yok'), []);
  const K = INK.slice(INK.indexOf('  var imYoKalite2 = function'), INK.indexOf('  var imYoKalite2 = function') + 1500);
  assert.match(K, /atA\.some\(function \(n\) \{ return atB\.indexOf\(n\) < 0; \}\)\) ek\('atif'\)/, 'kısmi atıf kaybı kalite bulgusu');
});
test('I5 istemci not kipi ve sunucu aynı kararı verir: sunucu yönergeden not kipi TAHMİN ETMEZ (yalnız notMod === true)', () => {
  assert.match(SRV, /B\.notMod = body\.notMod === true;/); assert.ok(!/B\.notMod = body\.notMod === true \|\|/.test(SRV));
  const re = new Function(INK.match(/  var IM_YO_NOTIST = [^\n]+/)[0] + '; return IM_YO_NOTIST;')();
  assert.ok(re.test('Konuşmacı notunu iyileştir') && re.test('improve the speaker notes') && re.test('notları kısalt')); assert.ok(!re.test('do not change the table') && !re.test('Tabloyu koruyarak açıklamayı geliştir') && !re.test('Footnotes kalsın'));
});
test('I6 giriş noktası: araç çubuğunda seçili asetat için düğme; bulgu/şablon şartı yok (imYoUygun kaynak/yuva/veri gerekçesiyle kapatmaz); önizleme slideHTML ile; uygula kimlik + imza', () => {
  assert.ok(INK.includes('data-yo-ac') && INK.includes("Q('[data-yo-ac]').addEventListener('click'"));
  const U = cut(INK, '  var imYoUygun = function (d, s) {', '  var IM_YO_NOTIST'); assert.ok(!/return 'kaynak'|'veri' :/.test(U), 'kaynak/veri kapısı kalktı'); assert.ok(/'plan'/.test(U) && /'bilet'/.test(U) && /'butce'/.test(U), 'hak/yetki kapıları duruyor');
  const D = cut(INK, '  var imYoOnSlayt = function', '  var imYoDegisim'); assert.ok(/slideHTML\(s\)/.test(D) && /Object\.assign\(e, o\)/.test(D) && !/fitSlide\(/.test(D), 'görsel önizleme, birebir geri koyma, yeni fitSlide çağrısı yok');
  assert.equal((INK.match(/fitSlide\(/g) || []).length, 6, 'fitSlide çağrı sayısı değişmedi (5 çağrı + 1 tanım)');
});
/* =============================== K · gösterge (KPI) hesabı: kG-A (gerçek kayıtlı yazım yanıtı) =============================== */
const FXR = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures', 'acadia-rebuild.json'), 'utf8')).kG;
const TX_KG = 'Başabaş noktası toplam gelirin toplam maliyete eşit olduğu faaliyet düzeyidir. Başabaş Noktası = Sabit Maliyetler ÷ (Birim Satış Fiyatı - Birim Değişken Maliyet). Katkı payı, birim satış fiyatından birim değişken maliyetin çıkarılmasıyla bulunur. Başabaş noktasının üzerindeki her satış işletmeyi kâra geçirir. ';
const SR = (L) => L.map((x, i) => ({ id: i + 1, title: x[1], url: 'https://www.' + x[0] + '/sayfa-' + (i + 1), site: x[0], date: '2023', snippet: x[1], text: (x[2] + ' ').repeat(3) }));
const SR_KG = SR([['ornek-universite.edu.tr', 'Başabaş analizi', TX_KG + 'Analiz kısa dönemli planlamada kullanılır.'], ['ornek-muhasebe.org', 'Maliyet hacim kâr analizi', 'Maliyet hacim kâr analizi yöneticilere hangi satış hacminde zararın bittiğini gösterir. ' + TX_KG],
  ['ornek-isletme.edu', 'Katkı payı yaklaşımı', 'Katkı payı yaklaşımı sabit giderlerin hangi hacimde karşılandığını açıklar. ' + TX_KG], ['ornek-finans.org', 'Sabit ve değişken maliyetler', 'Değişken maliyetler üretim miktarıyla birlikte artar. ' + TX_KG]]);
const OK_HAKEM = (us, sys) => { if (!/fact checker/i.test(sys)) return KOS.hataY(404); const A = JSON.parse(us.slice(us.indexOf('['))); return KOS.gm(JSON.stringify({ r: A.map((a) => ({ k: a.k, v: 'ok', fix: '', why: '', rel: 'on' })) })); };
const KGY = (degis) => { const y = JSON.parse(FXR.yazim); if (degis) degis(y); return y; };
const URETK = (yazim, istek, srcs, ek) => KOS.kos(KOS.G(Object.assign({ meaningCheck: true }, istek)), Object.assign({ yazar: yazim, srcs, geminiDiger: OK_HAKEM }, ek || {}));
const KPI = (r) => (r.j.slides || []).find((s) => s.kind === 'stat') || null, DEG = (s) => (s ? s.stats.map((x) => x.value) : []);
const GVK = '      const gvk = S.map((s: any) => gorselVaka(s, G));', GVK0 = '      const gvk = S.map(() => false);';
const OFV = 'olcuVar(m, c, true) || olcuFormulVar(m, c))) eksik.push({', OFV0 = 'olcuVar(m, c, true))) eksik.push({';
const SAH = 'ok = x.ok || _g === 2 || (_g === 1 && guclu);', SAH0 = 'ok = x.ok;';
/* =============================== D · hesap stratejisi (yerel, model yok) =============================== */
const AKS = INK.match(/  var akSayi = function[\s\S]*?return isFinite\(v\)[^\n]+\n/)[0];
const HSB = cut(INK, '  /* ---------- REBUILD 01 · Strateji D (hesap)', '  var imYoIste = function (d, sid, ist)');
const hsKur = (src, dil, yuva) => new Function('imYoKip', 'var arr = function (x) { return Array.isArray(x) ? x : []; }; var DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 }; var H = 540; var onDil = function () { return ' + (dil === 'en') + '; };' + AKS + src + '; return { imHsAday: imHsAday, imHsOku: imHsOku, imHsDuz: imHsDuz, imHsTekSatir: imHsTekSatir, IM_YO_YEREL_NED: IM_YO_YEREL_NED };')(() => ({ yuva: yuva || 0 }));
const kartAs = () => ({ els: [el('h', { text: 'Başabaş Noktası – Adet', x: 70, y: 46, w: 820, h: 74, color: '#1A2B5C' }), el('rect', { x: 70, y: 224, w: 820, h: 192 }), el('mark', { x: 100, y: 298, w: 40, h: 40 }),
  el('t', { text: '120.000 TL ÷ (80 TL − 50 TL) = 4.000 — Başabaş noktasına ulaşılması gereken adet', x: 162, y: 244, w: 706, h: 152, size: 34, color: '#FFFFFF' })] });
const ulAs = (t) => ({ els: [el('h', { text: 'Hesap', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: t, x: 70, y: 150, w: 820, h: 300, color: '#222222' })] });
test('D1 canlı r1l: kilitli hesap kartı ("120.000 TL ÷ (80 TL − 50 TL) = 4.000"; tek yuva veri/kilit, model "kanıt yok" dedi) yerel hesap motoruyla adımlara açılır: ara değer yeniden hesaplanır, son adım yazılı sonuçla; kart (formül, girdiler, sonuç, punto) aynen kalır, adımlar kartın ALTINA zemin rengiyle', () => {
  const T = hsKur(HSB, 'tr'), s = kartAs(), h = T.imHsAday({}, s, 'Hesap adımlarını daha anlaşılır göster');
  assert.ok(h && h.yerel === 'hesap' && h.s2 === 1, 'yerel hesap önerisi');
  assert.equal(h.yuva[0].metin, 'Adım 1: 80 TL − 50 TL = 30 TL\nAdım 2: 120.000 TL ÷ 30 TL = 4.000');
  assert.deepEqual(h.harita[0].yeni, { x: 70, y: 426, w: 820, h: 72, renk: '#1A2B5C' }, 'kart zemininin altına, kart içindeki beyaz değil başlık rengiyle');
  assert.deepEqual([h.not, h.sid.length, h.ek.length, h.sil.length], ['', 0, 0, 0], 'not, kaynak, ek, silme yok');
  const C = istemci(); C.imYuvaUygula(s, h);
  assert.deepEqual([s.els.length, s.els[3].text, s.els[3].size, s.els[4].color, s.els[4].y], [5, kartAs().els[3].text, 34, '#1A2B5C', 426], 'kart değişmedi, adımlar yeni öğe');
  assert.ok(T.imHsAday({}, kartAs(), ''), 'görünür metni kilitli asetatta istek boşsa da hesap açılır');
  assert.equal(hsKur(HSB, 'tr', 2).imHsAday({}, kartAs(), 'Daha akademik bir anlatım kullan'), null, 'açık yuvası olan asetatta hesap dışı istek modele gider');
});
test('D2 karşı örnekler (İngilizce binlik virgül, para × adet, yüzde, üs, yuvarlama): adımlar doğru birimle; yuvarlanan ara değer ve onu kullanan adım "≈"; yazılı sonuç tutmuyorsa (hatalı hesap) öneri YOK (düzeltilmez, uydurulmaz); tek işlemli satır ayrıştırılmaz', () => {
  const E = hsKur(HSB, 'en'), R = hsKur(HSB, 'tr'), m = (T, t, ist) => { const h = T.imHsAday({}, ulAs(t), ist || 'make the calculation steps clearer'); return h ? h.yuva[0].metin.split('\n').slice(1) : null; };
  assert.deepEqual(m(E, 'Occupancy = 14,600 ÷ (50 × 365) = 80%'), ['Step 1: 50 × 365 = 18,250', 'Step 2: 14,600 ÷ 18,250 = 80%']);
  assert.deepEqual(m(E, 'Profit = 4,500 units × $30 − $120,000 = $15,000 [2]'), ['Step 1: 4,500 units × $30 = $135,000', 'Step 2: $135,000 − $120,000 = $15,000']);
  assert.deepEqual(m(E, 'PV = 160,000 ÷ 1.1^4 = 109,282'), ['Step 1: 1.1 ^ 4 = 1.4641', 'Step 2: 160,000 ÷ 1.4641 ≈ 109,282']);
  assert.deepEqual(m(R, 'Katkı payı oranı: (80 TL − 50 TL) ÷ 80 TL = %37,5', 'Hesap adımlarını göster'), ['Adım 1: 80 TL − 50 TL = 30 TL', 'Adım 2: 30 TL ÷ 80 TL = %37,5']);
  assert.deepEqual(m(R, 'Gelecek değer = 100.000 TL × (1 + %10)^3 = 133.100 TL', 'Hesap adımlarını göster'), ['Adım 1: 1 + %10 = 1,1', 'Adım 2: 1,1 ^ 3 = 1,331', 'Adım 3: 100.000 TL × 1,331 = 133.100 TL']);
  assert.deepEqual(m(R, 'Gelecek değer = 100.000 TL × (1 + %10)^5 = 161.051 TL', 'Hesap adımlarını göster'), ['Adım 1: 1 + %10 = 1,1', 'Adım 2: 1,1 ^ 5 ≈ 1,6105', 'Adım 3: 100.000 TL × 1,6105 ≈ 161.051 TL'], 'yuvarlanan ara değer ve onu kullanan adım ≈ (sonuç tam tutsa da: 100.000 × 1,6105 = 161.050)');
  assert.equal(m(E, 'Occupancy = 14,600 ÷ (50 × 365) = 75%'), null, 'yazılı sonuç yanlış: öneri yok');
  assert.equal(m(R, 'Ciro = 4.000 adet × 80 TL = 320.000 TL', 'Hesap adımlarını göster'), null, 'tek işlem: ayrılacak adım yok');
  assert.equal(m(R, 'Oran = 120 ÷ (120 + 680) = 120 ÷ 800 = 0,15', 'Hesap adımlarını göster'), null, 'zincirde sağ taraf ifade: sonuç değil; son çift tek işlem');
  assert.equal(m(R, 'Getiri = %10 TL × 3 + 5 = 8', 'Hesap adımlarını göster'), null, 'belirsiz belirteç ("%10 TL") ayrıştırılmaz');
  const mut = hsKur(HSB.replace('var fark = imHsTut(A.v.v, o); if (fark == null) return;', 'var fark = 0;'), 'en'); assert.ok(mut.imHsAday({}, ulAs('Occupancy = 14,600 ÷ (50 × 365) = 75%'), 'steps'), 'mutasyon: sonuç denetimi kalkınca yanlış hesaba adım yazılırdı');
  const mut2 = hsKur(HSB.replace("q.yuv || q.gir) ? ' ≈ '", "q.yuv) ? ' ≈ '").replace('|| q.gir : q.yuv', ': q.yuv'), 'tr'); assert.deepEqual(mut2.imHsAday({}, ulAs('Gelecek değer = 100.000 TL × (1 + %10)^5 = 161.051 TL'), 'hesap').yuva[0].metin.split('\n')[3], 'Adım 3: 100.000 TL × 1,6105 = 161.051 TL', 'mutasyon: yuvarlanmış işlenen "=" ile yazılırdı');
});
test('D4 canlı r1m: hesap tablosunda ("Büyüklük | Hesap | Sonuç") satırın ifadesi sonuç hücresiyle tutuyorsa ara adım zinciri hücreye yazılır (satır/sütun, sonuç hücresi aynen); aynı hücrede "= sonuç" varsa zincir araya girer; tutmayan satır, tek işlem ve sayısal "Sonuç" sütununun boş hücresi yuva değildir', () => {
  const R = hsKur(HSB, 'tr'), E = hsKur(HSB, 'en');
  const tb = () => ({ headers: ['Büyüklük', 'Hesap', 'Sonuç'], rows: [['Varsayımsal girdiler', 'Aylık Sabit Giderler = 120.000 TL; Birim Satış Fiyatı = 80 TL', ''], ['Başabaş Noktası (Adet)', 'SG / (b − d) = 120.000 / (80 − 50)', '4.000 birim'], ['Başabaş Noktası (Ciro)', 'BBN_Adet × b = 4.000 × 80', '320.000 TL'], ['Okuma', 'Varsayımsal örnekte başabaş 4.000 birimdir.', '']] });
  const s = { els: [el('h', { text: 'Başabaş', x: 70, y: 46, w: 820, h: 74 }), el('table', { x: 70, y: 150, w: 820, h: 322, table: tb() })] }, h = R.imHsAday({}, s, 'Hesap adımlarını daha anlaşılır göster');
  assert.deepEqual(h.yuva.map((y) => y.metin), ['SG / (b − d) = 120.000 / (80 − 50) = 120.000 / 30']); assert.deepEqual(h.harita[0], { ei: 1, r: 1, c: 1 });
  istemci().imYuvaUygula(s, h); const t = s.els[1].table; assert.deepEqual([t.rows.length, t.rows[1].length, t.rows[1][2], t.rows[2][1], t.headers], [4, 3, '4.000 birim', 'BBN_Adet × b = 4.000 × 80', ['Büyüklük', 'Hesap', 'Sonuç']]);
  const npv = { headers: ['Year', 'Cash flow', 'Present value'], rows: [['1', '$160,000 ÷ (1 + 10%)^2', '$132,231'], ['NPV', '$145,455 + $132,231 − $250,000 = $27,686', '']] };
  assert.deepEqual(E.imHsAday({}, { els: [el('table', { table: npv })] }, 'Make the calculation steps clearer').yuva.map((y) => y.metin), ['$160,000 ÷ (1 + 10%)^2 = $160,000 ÷ 1.1 ^ 2 = $160,000 ÷ 1.21', '$145,455 + $132,231 − $250,000 = $277,686 − $250,000 = $27,686']);
  assert.equal(E.imHsAday({}, { els: [el('table', { table: { headers: ['Year', 'Cash flow', 'PV'], rows: [['1', '$160,000 ÷ (1 + 10%)^2', '$130,000']] } })] }, 'steps'), null, 'satırın sonucu tutmuyor: zincir yok');
  const C = istemci(), V = C.imYuva({}, { t: 'Başabaş', els: [el('h', { text: 'Başabaş', x: 70, y: 46, w: 820, h: 74 }), el('table', { x: 70, y: 150, w: 820, h: 322, table: tb() })] }, []);
  assert.ok(!V.yuva.some((q) => q.bos && V.harita[q.i].c === 2), 'sayısal Sonuç sütununun boş hücresi yuva değil: ' + JSON.stringify(V.yuva));
});
test('D5 üst simge üs (NBD/PV yazımı "Yıl 2 PV = 180.000 ÷ 1,15² = 136.106 TL"): üs ayrıştırılır, adımlar doğrulanır; yanlış yazılmış değer (136.054, kayıtlı S4 hatası) adım üretmez', () => {
  const R = hsKur(HSB, 'tr'), m = (t) => { const h = R.imHsAday({}, ulAs(t), 'Hesap adımlarını göster'); return h ? h.yuva[0].metin.split('\n').slice(1) : null; };
  assert.deepEqual(m('Yıl 2 PV = 180.000 ÷ 1,15² = 136.106 TL'), ['Adım 1: 1,15 ^ 2 = 1,3225', 'Adım 2: 180.000 ÷ 1,3225 ≈ 136.106 TL']);
  assert.equal(m('Yıl 2 PV = 180.000 ÷ 1,15² = 136.054 TL'), null, 'değer yanlış: adım yok');
  assert.deepEqual(m('NBD = 160.000 TL ÷ 1,1¹ + 160.000 TL ÷ 1,1² − 250.000 TL = 27.686 TL'), ['Adım 1: 160.000 TL ÷ 1,1 ≈ 145.454,55 TL', 'Adım 2: 1,1 ^ 2 = 1,21', 'Adım 3: 160.000 TL ÷ 1,21 ≈ 132.231,4 TL', 'Adım 4: 145.454,55 TL + 132.231,4 TL ≈ 277.685,95 TL', 'Adım 5: 277.685,95 TL − 250.000 TL ≈ 27.686 TL']);
});
test('D6 canlı r1n: düz yazıdaki art arda tek işlemli eşitlikler ("Birim katkı payı 80 - 50 = 30 TL, adet cinsinden başabaş 120.000 ÷ 30 = 4.000 adet olarak hesaplanır") her biri doğrulanarak adlı adımlara dönüşür; ayrı cümle olan kalan aynen son satır; tutmayan sonuç, tek eşitlik ya da cümleye bağlı kalan → dönüşüm yok', () => {
  const R = hsKur(HSB, 'tr'), E = hsKur(HSB, 'en'), d = (X, t, en) => { const r = X.imHsDuz(t, en); return r && r.t; };
  const K = 'Varsayımsal hesaplama: Birim katkı payı 80 - 50 = 30 TL, adet cinsinden başabaş 120.000 ÷ 30 = 4.000 adet olarak hesaplanır [Kurgusal veri].';
  assert.equal(d(R, K, false), 'Varsayımsal hesaplama:\nAdım 1 – Birim katkı payı: 80 − 50 = 30 TL\nAdım 2 – Adet cinsinden başabaş: 120.000 ÷ 30 = 4.000 adet [Kurgusal veri]');
  assert.equal(d(R, 'Birim katkı payı 80 - 50 = 30 TL, başabaş 120.000 ÷ 30 = 4.000 adet; bu, satış hedefinin yarısıdır.', false), 'Adım 1 – Birim katkı payı: 80 − 50 = 30 TL\nAdım 2 – Başabaş: 120.000 ÷ 30 = 4.000 adet\nBu, satış hedefinin yarısıdır.');
  assert.equal(d(E, 'Occupancy: 18,250 ÷ 365 = 50 beds per day, and 50 ÷ 80 = 62.5% of capacity [2].', true), 'Occupancy:\nStep 1: 18,250 ÷ 365 = 50 beds per day\nStep 2: 50 ÷ 80 = 62.5% of capacity [2]');
  assert.equal(d(R, 'Birim katkı payı 80 - 50 = 31 TL, başabaş 120.000 ÷ 30 = 4.000 adet.', false), null, 'yanlış sonuç');
  assert.equal(d(R, 'Katkı payı 80 - 50 = 30 TL.', false), null, 'tek eşitlik');
  assert.equal(d(R, 'Birim katkı payı 80 - 50 = 30 TL, başabaş 120.000 ÷ 30 = 4.000 adet olduğu için üretim artırılmalıdır.', false), null, 'cümleye bağlı kalan düşmez');
  const h = R.imHsAday({}, { els: [el('h', { text: 'Formüller', x: 70, y: 46, w: 820, h: 74 }), el('t', { text: K, x: 100, y: 240, w: 760, h: 160, color: '#ffffff' })] }, 'Hesap adımlarını daha anlaşılır göster');
  assert.ok(h && h.harita[0].ei === 1 && h.adim === 2 && !h.harita[0].yeni, 'düz yazı satırın kendisinde: ' + JSON.stringify(h && h.harita));
  const M = hsKur(HSB.replace("if (!R || IM_HS_DEVAM.test(R.kal) || imHsTut(bul.A.v.v, R) == null) return null;", 'if (!R) return null;'), 'tr');
  assert.ok(M.imHsDuz('Birim katkı payı 80 - 50 = 31 TL, başabaş 120.000 ÷ 30 = 4.000 adet.', false), 'mutasyon: doğrulama yoksa yanlış sonuç adım oluyordu');
});
test('D8 canlı r1x d4: ifade SONUCU YAZILMADAN verilmiş ("NBD = -300.000 + 130.000/(1,12)^1 + … formülüyle hesaplanır") ve öğrenci hesap adımı istedi → en dış toplamın her terimi bir adım + toplam (asetatın kendi sayılarıyla, tekli eksi); istek yoksa, ifadeden sonra sayı varsa ya da tek terimse yol yok; EN aynı', () => {
  const R = hsKur(HSB, 'tr', 2), E = hsKur(HSB, 'en', 2), t = (x) => el('t', { text: x, x: 70, y: 100, w: 800, h: 60 });
  const L0 = 'Kurgusal hesaplama: NBD = -300.000 + 130.000/(1,12)^1 + 130.000/(1,12)^2 + 130.000/(1,12)^3 formülüyle hesaplanır. [1, 4, 5]';
  const s = { els: [el('h', { text: 'NBD', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: L0, x: 70, y: 150, w: 820, h: 300 })] };
  const h = R.imHsAday({}, s, 'Hesap adımlarını daha anlaşılır göster');
  assert.deepEqual(h && h.yuva[0].metin.split('\n'), [L0, 'Adım 1: 130.000/(1,12)^1 ≈ 116.071,43', 'Adım 2: 130.000/(1,12)^2 ≈ 103.635,2', 'Adım 3: 130.000/(1,12)^3 ≈ 92.531,43', 'Adım 4: NBD = −300.000 + 116.071,43 + 103.635,2 + 92.531,43 ≈ 12.238,06']);
  assert.equal(R.imHsAday({}, s, 'Daha akademik bir anlatım kullan'), null, 'hesap istenmedi');
  const s2 = { els: [el('h', { text: 'NBD', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: 'NBD = -300.000 + 130.000/(1,12)^1 + 130.000/(1,12)^2 için 3 yıl beklenir', x: 70, y: 150, w: 820, h: 300 })] };
  assert.equal(R.imHsAday({}, s2, 'Hesap adımlarını göster'), null, 'ifadeden sonra sayı: sonuç belirsiz');
  const s3 = { els: [el('h', { text: 'PV', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: 'Year one: PV = 130,000 / (1.12)^1 using the stated rate', x: 70, y: 150, w: 820, h: 300 })] };
  assert.equal(E.imHsAday({}, s3, 'Show the calculation steps'), null, 'tek terim (etkisiz üs) yeni adım değil');
  const s4 = { els: [el('h', { text: 'NPV', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: 'Worked example: NPV = -200,000 + 90,000/(1.1)^1 + 90,000/(1.1)^2 + 90,000/(1.1)^3 [2]', x: 70, y: 150, w: 820, h: 300 })] };
  const he = E.imHsAday({}, s4, 'Show the calculation steps more clearly');
  assert.deepEqual(he && he.yuva[0].metin.split('\n').slice(1), ['Step 1: 90,000/(1.1)^1 ≈ 81,818.18', 'Step 2: 90,000/(1.1)^2 ≈ 74,380.17', 'Step 3: 90,000/(1.1)^3 ≈ 67,618.33', 'Step 4: NPV = −200,000 + 81,818.18 + 74,380.17 + 67,618.33 ≈ 23,816.68']);
});
test('D7 canlı r1o: hesap birden çok satıra dağılmış, her satırda tek işlem ("80 TL − 50 TL = 30 TL olarak gerçekleşmektedir", "120.000 TL …, 30 TL … bölünerek 4.000 adet") → satırlar yerinde doğrulanıp "Adım n – " ile numaralanır, sözel işlem açık yazılır; tutmayan hesap varsa hiçbir satır numaralanmaz; hesap istemeyen istek (açık yuva varken) bu yola girmez', () => {
  const R = hsKur(HSB, 'tr', 2), E = hsKur(HSB, 'en', 2), t = (x) => el('t', { text: x, x: 70, y: 100, w: 800, h: 60 });
  const s = { els: [el('h', { text: 'Başabaş Noktası Adet Hesabı', x: 70, y: 46, w: 820, h: 74 }), t('Adet formülü: Başabaş Noktası (adet) = Sabit Giderler ÷ (Birim Satış Fiyatı − Birim Değişken Maliyet) formülüyle bulunur. [1, 2]'),
    t('Birim katkı hesabı: Varsayımsal verilere göre birim katkı payı 80 TL − 50 TL = 30 TL olarak gerçekleşmektedir.'), t('Adet hesaplama: 120.000 TL sabit gider, 30 TL birim katkı payına bölünerek 4.000 adet başabaş noktasına ulaşılır.'), t('Kritik eşik: ayda en az 4.000 adet satılmalıdır.')] };
  const h = R.imHsAday({}, s, 'Hesap adımlarını daha anlaşılır göster');
  assert.deepEqual(h && h.yuva.map((y) => y.metin), ['Adım 1 – Birim katkı hesabı: Varsayımsal verilere göre birim katkı payı 80 TL − 50 TL = 30 TL.', 'Adım 2 – Adet hesaplama: 120.000 TL sabit gider, 30 TL birim katkı payına bölünerek 4.000 adet başabaş noktasına ulaşılır (120.000 TL ÷ 30 TL = 4.000 adet).']);
  assert.deepEqual([h.sira, h.adim, h.harita[0].ei, h.harita[1].ei], [1, 2, 2, 3]);
  assert.equal(R.imHsAday({}, s, 'Daha akademik bir anlatım kullan'), null, 'hesap istenmedi, açık yuva var');
  const s2 = JSON.parse(JSON.stringify(s)); s2.els[3].text = s2.els[3].text.replace('4.000 adet başabaş', '4.500 adet başabaş'); assert.equal(R.imHsAday({}, s2, 'Hesap adımlarını göster'), null, 'tutmayan sözel hesap: numaralama yok');
  const e = { els: [el('h', { text: 'Bed occupancy', x: 70, y: 46, w: 820, h: 74 }), el('ul', { text: 'Annual bed-days: 120 beds multiplied by 365 gives 43,800 available bed-days [1]\nOccupied bed-days were 35,040 out of 43,800\nOccupancy = 35,040 ÷ 43,800 = 80% [2]', x: 70, y: 120, w: 820, h: 300 })] };
  assert.deepEqual(E.imHsAday({}, e, 'Show the calculation steps more clearly').yuva.map((y) => y.metin), ['Step 1 – Annual bed-days: 120 beds multiplied by 365 gives 43,800 available bed-days (120 × 365 = 43,800) [1]\nOccupied bed-days were 35,040 out of 43,800\nStep 2 – Occupancy = 35,040 ÷ 43,800 = 80% [2]']);
  assert.equal(R.imHsTekSatir('Gelir 2023 yılında 500 TL idi.', false), null, 'işlemsiz sayılı satır hesap değil');
  const occ = E.imHsAday({}, { els: [el('h', { text: 'Step-by-step calculation', x: 70, y: 46, w: 820, h: 74 }), el('t', { text: 'Compute occupancy rate = (96 ÷ 120) × 100 = 80% (hypothetical ward). [1, 2]', x: 120, y: 300, w: 760, h: 40 })] }, 'Show the calculation steps more clearly');
  assert.deepEqual(occ && occ.yuva[0].metin.split('\n').slice(-2), ['Step 1: 96 ÷ 120 = 0.8', 'Step 2: 0.8 × 100 = 80%'], 'canlı r1r: ×100 açık yazılmış yüzde: ' + JSON.stringify(occ && occ.yuva));
  const occN = E.imHsAday({}, { els: [el('h', { text: 'Step-by-step calculation', x: 70, y: 46, w: 820, h: 74 }), el('h', { text: '4', x: 80, y: 300, w: 30, h: 30 }), el('t', { text: 'Compute occupancy rate = (96 ÷ 120) × 100 = 80% (hypothetical ward). [1, 2]', x: 120, y: 300, w: 760, h: 40 })] }, 'Show the calculation steps more clearly');
  assert.deepEqual(occN && occN.yuva[0].metin.split('\n').slice(-2), ['a) 96 ÷ 120 = 0.8', 'b) 0.8 × 100 = 80%'], 'numaralı asetatta alt işlemler harfle');
  const M = hsKur(HSB.replace("if (!isFinite(v) || imHsTut(v, N[2].R) == null) return { kotu: 1 };", 'if (!isFinite(v)) return { kotu: 1 };'), 'tr', 2);
  assert.ok(M.imHsAday({}, s2, 'Hesap adımlarını göster'), 'mutasyon: sözel hesap doğrulanmazsa yanlış hesap numaralanıyordu');
});
test('D3 yerel strateji hak ve bilet sözleşmesine dokunmaz: imYoIste yerel hesabı imYoUygun nedeninden önce dener ama yalnız hak/bilet/süre/plan/yuva nedenlerinde (asetat türü engeller); öneri hak alanı taşımaz; sonuç imYoUygula2 ile (ekCagri değişmez)', () => {
  const T = hsKur(HSB, 'tr'); ['bilet', 'butce', 'sure', 'surum', 'plan', 'yuva'].forEach((n) => assert.ok(T.IM_YO_YEREL_NED.test(n), n)); ['tur', 'bayat', 'kaynak'].forEach((n) => assert.ok(!T.IM_YO_YEREL_NED.test(n), n));
  const IS = cut(INK, '  var imYoIste = function (d, sid, ist)', '  /* FINAL AF-05');
  assert.ok(/var hsA = s && \(!ned \|\| IM_YO_YEREL_NED\.test\(ned\)\) \? imHsAday\(/.test(IS) && IS.indexOf('if (hsA)') < IS.indexOf('if (ned) return'), 'yerel yol nedenden önce');
  assert.ok(/h: hsA, [^\n]*hak: null, kalan: null, yerel: 1/.test(IS) && IS.indexOf('imTekAsetat') > IS.indexOf('if (hsA)'), 'yerel öneri hak taşımaz, sunucuya gitmez');
  const U2 = cut(INK, '  var imYoUygula2 = function', '  var imTekAsetat = function'); assert.ok(!/ekCagri/.test(U2) && /ekUygulanan/.test(U2), 'uygulama hak sayacına dokunmaz');
});
test('K1 kG-A gerçek yanıt: gösterge asetatı dört değeriyle (30 TL · 4.000 adet · %37,5 · 320.000 TL) gösterge kalır ve hesap karşılanmış sayılır (hesapEksik 0 → REQUIRED_DATA_MISSING yok)', async () => {
  const r = await URETK(KGY(), FXR.istek, SR_KG); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300));
  const k = KPI(r); assert.ok(k, 'gösterge asetatı kaldı: ' + JSON.stringify((r.j.slides || []).map((s) => s.kind)));
  assert.deepEqual(DEG(k), ['30 TL', '4.000 adet', '%37,5', '320.000 TL']); assert.equal(r.j.engine.kapi.hesapEksik, 0, JSON.stringify(r.j.engine.kapi).slice(0, 400));
});
test('K1-M mutasyon: (a) gösterge hesabı vaka sayılmazsa hesap eksik; (b) ölçü formülü eşleşmesi kapatılırsa hesap eksik; (c) calc yokken sahiplik kuralı kapatılırsa türetilmiş göstergeler sessizce düşer', async () => {
  const a = await URETK(KGY(), FXR.istek, SR_KG, { kaynak: eski([[GVK, GVK0]]) }); assert.ok(a.j.engine.kapi.hesapEksik >= 1, 'eski (a): ' + JSON.stringify(a.j.engine.kapi.hesapEksik));
  const b = await URETK(KGY(), FXR.istek, SR_KG, { kaynak: eski([[OFV, OFV0]]) }); assert.ok(b.j.engine.kapi.hesapEksik >= 1, 'eski (b): ' + JSON.stringify(b.j.engine.kapi.hesapEksik));
  const calcsiz = KGY((y) => y.slides.forEach((s) => { if (s.kind === 'stat') delete s.calc; }));
  const c1 = await URETK(calcsiz, FXR.istek, SR_KG), c0 = await URETK(calcsiz, FXR.istek, SR_KG, { kaynak: eski([[SAH, SAH0]]) });
  assert.ok(DEG(KPI(c1)).includes('4.000 adet') && DEG(KPI(c1)).includes('320.000 TL'), 'yeni: ' + JSON.stringify(DEG(KPI(c1))));
  assert.ok(!DEG(KPI(c0)).includes('4.000 adet') || !DEG(KPI(c0)).includes('320.000 TL'), 'eski kod türetilmiş göstergeyi düşürüyordu: ' + JSON.stringify(DEG(KPI(c0))));
});
test('K2 karşı örnekler: girdisi öğrencinin vermediği calc (150.000) ve yanlış adlandırılmış gösterge vaka sayılmaz; öğrencinin sayılarından türemeyen gösterge (%12) tutulmaz', async () => {
  const g = await URETK(KGY((y) => y.slides.forEach((s) => { if (s.kind === 'stat') s.calc.inputs[0].v = 150000; })), FXR.istek, SR_KG); assert.ok(g.j.engine.kapi.hesapEksik >= 1, 'verilmeyen girdi: ' + g.j.engine.kapi.hesapEksik);
  const e = await URETK(KGY((y) => y.slides.forEach((s) => { if (s.kind === 'stat') s.stats[3].label = 'Pazar Payı Hedefi'; })), FXR.istek, SR_KG); assert.ok(e.j.engine.kapi.hesapEksik >= 1, 'yanlış ad: ' + e.j.engine.kapi.hesapEksik);
  const z = await URETK(KGY((y) => y.slides.forEach((s) => { if (s.kind === 'stat') { s.stats[2] = { label: 'Sektör ortalama kâr marjı', value: '%12' }; delete s.calc; } })), FXR.istek, SR_KG);
  const k = KPI(z), hepsi = JSON.stringify(z.j.slides); assert.ok(!DEG(k).includes('%12'), 'türemeyen gösterge tutulmadı: ' + JSON.stringify(DEG(k)));
  assert.ok(!/%12/.test(hepsi) || (z.j.slides || []).some((s) => (s.bullets || []).some((b, i) => /%12/.test(b) && (s.warn || []).includes(i))), 'görünürse uyarılı');
});
const TX_EN = 'Bed occupancy rate = Inpatient Days / (Available Beds × Days In Period). Bed occupancy shows how intensively hospital beds are used. Very high occupancy is linked to longer waits for admission. ';
const SR_EN = SR([['example-health.edu', 'Hospital bed statistics', TX_EN + 'Managers track it monthly.'], ['example-hospital.org', 'Measuring bed use', 'Hospitals compare wards with standard indicators. ' + TX_EN], ['example-policy.org', 'Capacity planning', 'Capacity planning uses occupancy to plan staffing. ' + TX_EN]]);
const IST_EN = { topic: 'Bed occupancy in a hospital ward', instructions: 'Fictional data: available beds = 40 beds; inpatient days = 12,410 days; days in period = 365 days. Calculate the bed occupancy rate with its formula and interpret it.', language: 'en', slideCount: 5, contentCount: 3 };
const Y_EN = (degis) => { const y = { title: 'Bed occupancy', cover_image: { q: '', entity: '' }, slides: [
  { title: 'What bed occupancy measures', kind: 'list', bullets: ['Bed occupancy shows how intensively hospital beds are used [1]', 'Very high occupancy is linked to longer waits for admission [1]'], notes: 'Bed occupancy shows how intensively beds are used.', src: [1] },
  { title: 'Ward occupancy results', kind: 'stat', bullets: [], stats: [{ value: '14,600', label: 'Available bed days' }, { value: '85%', label: 'Bed occupancy rate' }], notes: 'The fictional ward has 14,600 available bed days and an occupancy rate of 85%.', src: [],
    calc: { inputs: [{ k: 'B', label: 'Available beds', v: 40, unit: 'beds' }, { k: 'D', label: 'Inpatient days', v: 12410, unit: 'days' }, { k: 'P', label: 'Days in period', v: 365, unit: 'days' }], steps: [{ k: 'C', label: 'Available bed days', expr: 'B*P', unit: 'days' }, { k: 'O', label: 'Bed occupancy rate', expr: 'D/(B*P)', unit: '%' }] } },
  { title: 'Reading the result', kind: 'list', bullets: ['Managers track occupancy monthly [1]', 'Capacity planning uses occupancy to plan staffing [3]'], notes: 'Capacity planning uses occupancy to plan staffing.', src: [1, 3] }] }; if (degis) degis(y); return y; };
test('K3 başka konu, İngilizce (hastane yatak doluluğu, binlik virgül "14,600"): aynı kural; değer yanlışsa (%79; öğrencinin sayılarından tek işlemle, sahiplik kuralının yuvarlama payıyla da çıkmıyor: %80 = 40+40, %83 ≈ (12410−365)/14600 çıkıyordu) vaka sayılmaz ve gösterge tutulmaz', async () => {
  const r = await URETK(Y_EN(), IST_EN, SR_EN); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); assert.deepEqual(DEG(KPI(r)), ['14,600', '85%']); assert.equal(r.j.engine.kapi.hesapEksik, 0, JSON.stringify(r.j.engine.kapi).slice(0, 300));
  const m = await URETK(Y_EN(), IST_EN, SR_EN, { kaynak: eski([[GVK, GVK0]]) }); assert.ok(m.j.engine.kapi.hesapEksik >= 1, 'mutasyon: ' + m.j.engine.kapi.hesapEksik);
  const w = await URETK(Y_EN((y) => { y.slides[1].stats[1].value = '79%'; }), IST_EN, SR_EN); assert.ok(w.j.engine.kapi.hesapEksik >= 1, 'yanlış değer: ' + w.j.engine.kapi.hesapEksik); assert.ok(!DEG(KPI(w)).includes('79%'), 'yanlış gösterge doğrulanmış sayılmadı');
});

summary();
