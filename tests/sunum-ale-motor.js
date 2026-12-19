/* ==========================================================================
   ACADEX — ACADIA LIVE-DRIVEN ENGINEERING (tests/sunum-ale-motor.js)

   NEDEN VAR (18.12.2026): gerçek sağlayıcılarla ve gerçek arayüzle yapılan başabaş (N2) üretimlerinde deste her seferinde "yayına hazır değil" çıktı, her
   seferinde başka bir SAHTE nedenle: öğrencinin kendi sayıları "kaynakta yok" diye sarı uyarı aldı; görünür hesap "istenen hesap eksik" sayıldı; hesap
   asetatındaki istenen yorum nota indiği için "istenen bölüm yok" dendi; "… yorumunu yap" isteğinin "yap"ı bileşen adına girdi. Bu dosya o koşuların
   KAYITLI GERÇEK yanıtlarını (tests/fixtures/sunum-ale.json: istek + arama planının req çıktısı + yazım modelinin ham yanıtı + kaynak parçaları) çağrısız
   yeniden geçirir ve her kuralı bir karşı örnekle sınar. YENİ API ÇAĞRISI YOK. Bu dosyanın geçmesi canlı kabul DEĞİLDİR (kabul gerçek sağlayıcı + gerçek
   arayüzle ayrıca yapılır; rapor ACADEX_ACADIA_LIVE_ENGINEERING_RAPOR.md).
   Çalıştırma:  node tests/sunum-ale-motor.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { kos, G: GOVDE, gm } = require('./_ar-kos.js');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const B96 = (() => { const a = SRV_K.indexOf('const B96: any = (() => {'), b = SRV_K.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return new Function(derle(SRV_K.slice(a, b)) + '; return B96;')(); })();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-ale.json'), 'utf8')).konu;
/* sunucu sahiplik yardımcıları (modül düzeyi; yalnız B96.akSayi ister) */
const SK = (() => { const a = SRV_K.indexOf('const KU_SIRA = '), b = SRV_K.indexOf('const baslikTuret = ', a); assert.ok(a > 0 && b > a, 'sunucu ku dilimi');
  return new Function('B96', derle(SRV_K.slice(a, b)) + '; return { kuKapanis, kuSayilar, kuGuc, kuSatir, kuMaske, kuDegerler };')(B96); })();
/* istemci sahiplik yardımcıları */
const IK = (() => { const a = INK.indexOf('  var kuKapanis = function (U0, metinler, en) {'), b = INK.indexOf('  var kuAtifSoy = function', a); assert.ok(a > 0 && b > a, 'istemci ku dilimi');
  const ak = INK.indexOf('  var akSayi = function'), ak2 = INK.indexOf('\n  var ', ak + 10); assert.ok(ak > 0 && ak2 > ak, 'akSayi');
  const us = INK.indexOf('  var UY_SIRA = '), us2 = INK.indexOf('\n', us); assert.ok(us > 0, 'UY_SIRA');
  return new Function('var arr = function (x) { return Array.isArray(x) ? x : []; }; var kyHash = function (x) { return String(x); }; var kuOnb = {};' + INK.slice(ak, ak2) + ';' + INK.slice(us, us2) + ';' + INK.slice(a, b) + '; return { kuKapanis: kuKapanis, kuGuc: kuGuc, kuSatir: kuSatir, kuKomsu: kuKomsu, kuNedenSayi: kuNedenSayi };')(); })();
const hazir = (k) => { const q = k.istek, mr = k.req ? B96.reqDogrula(k.req, q.instructions) : null; return { q, mr, h: B96.hazirla(q.topic, q.instructions, q.language === 'tr' ? 'tr' : 'en', q.slideCount, q.contentCount || q.slideCount - 2, k.srcs, '', mr) }; };
const ortak = (k, degis) => { const { q, h } = hazir(k), ham = JSON.parse(k.yazim); if (degis) degis(ham); return { q, h, ham, r: B96.isleOrtak(ham, h, k.srcs) }; };
const satirlar = (s) => (s && s.table ? s.table.rows.map((x) => x.join(' | ')) : []);

/* =============================== A · sayı sahipliği: istemci = sunucu =============================== */
const U_N2 = [120000, 80, 50];
const DESTE_N2 = ['Birim katkı payı = 80 TL − 50 TL = 30 TL', 'Başabaş adedi = 120.000 TL ÷ 30 TL = 4.000 adet', 'Katkı payı oranı = 30 ÷ 80 = %37,5', 'Başabaş cirosu = 120.000 ÷ 0,375 = 320.000 TL'];
const SATIR = [
  ['Birim katkı payı = 80 TL − 50 TL = 30 TL', 2], ['Adım 2: Başabaş adedi 4.000 adettir', 2], ['3. Katkı payı oranı %37,5 olarak bulunur', 2], ['Başabaş cirosu 320.000 TL düzeyindedir', 2],
  ['Kurgusal veri: birim değişken maliyet 50 TL.', 2], ['Her 1 birim satış 30 TL katkı bırakır', 1], ['4.001. birimden itibaren her satış 30 TL kâr bırakır', 2],
  ['Sektörde ortalama katkı payı oranı %12 düzeyindedir', 0], ['Türkiye’de 3.700 işletme incelendi', 0], ['Başabaş adedi 4.000, sektör ortalaması 6.500 adettir', 0], ['Analiz 2024 yılında güncellenmelidir', 0], ['Maliyetler sabit ve değişken olarak ayrılır [3]', 0]];
test('A1 gerçek başabaş senaryosu: verilen (120.000 / 80 / 50) ve türeyen (30, 4.000, %37,5, 320.000) değerler öğrencinindir; sıra numarası, yıl, atıf sayı değildir; başka sayı sahipliği bozar', () => {
  const ks = SK.kuKapanis(U_N2, DESTE_N2, false), ki = IK.kuKapanis(U_N2, DESTE_N2, false);
  for (const [t, g] of SATIR) { assert.equal(SK.kuGuc(ks, t, false), g, 'sunucu güç: ' + t); assert.equal(IK.kuGuc(ki, t, false), g, 'istemci güç: ' + t); }
});
test('A2 zayıf satır (tek küçük değer) yalnız aynı asetatta güçlü komşu varken öğrencinindir; istemci = sunucu', () => {
  const ks = SK.kuKapanis(U_N2, DESTE_N2, false), ki = IK.kuKapanis(U_N2, DESTE_N2, false), z = 'Her 1 birim satış 30 TL katkı bırakır';
  assert.equal(SK.kuSatir(ks, z, false, false), false); assert.equal(SK.kuSatir(ks, z, false, true), true); assert.equal(IK.kuSatir(ki, z, false, false), false); assert.equal(IK.kuSatir(ki, z, false, true), true);
  assert.equal(IK.kuKomsu(ki, [z, 'Başabaş adedi 4.000 adettir'], false), true); assert.equal(IK.kuKomsu(ki, [z, 'Maliyetler ayrılır'], false), false);
});
test('A3 karşı örnek: öğrenci değer vermediyse hiçbir satır öğrencinin değildir; destede GÖRÜNMEYEN türev sahiplenilmez', () => {
  assert.equal(SK.kuKapanis([], DESTE_N2, false), null); assert.equal(IK.kuKapanis([], DESTE_N2, false), null);
  const ks = SK.kuKapanis(U_N2, ['Maliyetler ayrılır'], false), ki = IK.kuKapanis(U_N2, ['Maliyetler ayrılır'], false);
  assert.equal(SK.kuGuc(ks, 'Başabaş adedi 4.000 adettir', false), 0, 'türev destede yok'); assert.equal(IK.kuGuc(ki, 'Başabaş adedi 4.000 adettir', false), 0);
});
test('A4 maske: öğrencinin sayıları <v> olur; sıra öneki, yıl, atıf ve küçük sayaç kalır', () => {
  const m = SK.kuMaske('Adım 2: 2024 için başabaş adedi 120.000 TL ÷ 30 TL = 4.000 adettir [2]', false);
  assert.ok(/^Adım 2:/.test(m) && /2024/.test(m) && /\[2\]/.test(m), m); assert.ok(!/120\.000|4\.000|\b30\b/.test(m) && (m.match(/<v>/g) || []).length === 3, m);
});
test('A5 "sayı/değer" gerekçesi düşer, denetçinin ifade itirazı kalır (kuNedenSayi)', () => {
  assert.equal(IK.kuNedenSayi('kaynak metinde geçmiyor'), true); assert.equal(IK.kuNedenSayi(''), true); assert.equal(IK.kuNedenSayi('İfade kaynakla doğrulanamadı: kaynak yorum içermiyor'), false);
  assert.equal(IK.kuNedenSayi('Statement not confirmed by the sources'), false);
});

/* =============================== B · gereksinim adı ve görünür kapsam =============================== */
test('B1 gerçek dN11: arama planı "Kâr-zarar yorumunu yap" dedi → bileşen adı "Kâr-zarar yorumu" (hafif fiil + belirtme eki düşer); "Kâr-Zarar Yorumlaması" asetatı varken eksik DEĞİL', () => {
  const k = FX.dN11, { h } = hazir(k); assert.deepEqual(h.G.bilesen.map((b) => b.ad), ['Kâr-zarar yorumu']);
  const S = k.son.map((s) => ({ title: s.title, kind: s.kind, bullets: s.bullets || [], table: s.table || undefined, notes: s.notes || '' }));
  assert.ok(S.some((s) => /Kâr-Zarar Yorumlaması/.test(s.title)), 'gerçek deste o asetatı taşıyor'); assert.deepEqual(B96.gerekEksik(h.G, S), []);
  assert.deepEqual(B96.gerekEksik(h.G, S.filter((s) => !/Yorumlama/.test(s.title))), ['Kâr-zarar yorumu'], 'karşı örnek: asetat silinince gerçek eksik bulunur');
});
test('B2 karşı örnek: "yap" ile BAŞLAYAN ya da ortasında geçen ad bozulmaz ("Yapı malzemeleri", "Yapay zekâ ile plan yapma süreci"); "… analizini gerçekleştirin" → "… analizi"', () => {
  const ad = (ins, req) => { const mr = B96.reqDogrula(req, ins); return B96.hazirla('Konu', ins, 'tr', 8, 6, [], '', mr).G.bilesen.map((b) => b.ad); };
  const r = (name, quote) => ({ kind: 'topic', name, quote, dims: [], out: [] });
  assert.deepEqual(ad('Yapı malzemeleri konusunu anlat. Rakip analizini gerçekleştirin.', [r('Yapı malzemeleri', 'Yapı malzemeleri konusunu anlat.'), r('Rakip analizini gerçekleştirin', 'Rakip analizini gerçekleştirin.')]), ['Yapı malzemeleri', 'Rakip analizi']);
  const y2 = ad('Yapay zekâ ile plan yapma sürecini anlat.', [r('Yapay zekâ ile plan yapma süreci', 'Yapay zekâ ile plan yapma sürecini anlat.')]); assert.equal(y2.length, 1); assert.ok(/^Yapay zekâ ile plan yapma süreci/.test(y2[0]), y2[0]);
});
test('B3 gerçek dN10: model istenen yorumu hesap asetatına madde yazdı; alt yazıya sığmayan yorum NOTA inmez, tablonun "Yorum" satırı olur ve bileşen karşılanır', () => {
  const { h, r } = ortak(FX.dN10), s = r.slides.find((x) => /Hesaplama/.test(x.title)); assert.ok(s && s.table, 'hesap tablosu');
  const y = satirlar(s).filter((x) => /^Yorum \| /.test(x)); assert.equal(y.length, 1, satirlar(s).join(' ¦ ')); assert.ok(/zarar/.test(y[0]) && /4\.000/.test(y[0]), y[0]);
  assert.ok(!String(s.notes).includes(y[0].split(' | ')[1]), 'aynı cümle notta yinelenmez'); const S = r.slides.map((x) => (x.vaka ? { ...x, _hv: 1 } : x)); assert.deepEqual(B96.gerekEksik(h.G, S), []);
});
test('B3b karşı örnek: yorum istenmediyse (bileşen yok) hesap asetatının düzeni değişmez, formülsüz madde eskisi gibi notta kalır', () => {
  const k = JSON.parse(JSON.stringify(FX.dN10)); k.req = k.req.filter((x) => !/yorum/i.test(x.name)); k.istek.instructions = k.istek.instructions.replace(/ ve kâr-zarar yorumunu yap/, '');
  const { h, r } = ortak(k), s = r.slides.find((x) => /Hesaplama/.test(x.title)); assert.deepEqual(h.G.bilesen.map((b) => b.ad), []); assert.ok(s && s.table);
  assert.equal(satirlar(s).filter((x) => /^Yorum \| /.test(x)).length, 0); assert.ok(/Kâr-zarar yorumu:/.test(String(s.notes)), 'madde notta');
});

/* =============================== C · görünür hesap: biçimden bağımsız =============================== */
for (const e of ['dN6', 'dN7', 'dN10']) test('C1 gerçek ' + e + ': istenen başabaş hesabı destede GÖRÜNÜYOR → "istenen hesap eksik" denmez (eşitlik, formül ikamesi ya da sözle anlatılan aritmetik)', () => {
  const { r } = ortak(FX[e]); assert.ok(!r.hata, JSON.stringify(r.hata)); assert.equal(r.hesapIstek, true); assert.equal(r.iz.eksikN, 0, JSON.stringify(r.iz.eksik || r.iz));
});
test('C2 karşı örnek (gerçek dN7 yanıtı, sayılar silinince): hesap görünmüyorsa eksik bulunur', () => {
  const { r } = ortak(FX.dN7, (ham) => ham.slides.forEach((s) => { const sil = (t) => String(t).replace(/\d[\d.,]*/g, '…'); s.title = sil(s.title); s.bullets = (s.bullets || []).map(sil); s.notes = sil(s.notes || ''); delete s.calc; if (s.table) s.table.rows = s.table.rows.map((x) => x.map(sil)); if (s.stats) delete s.stats; if (s.chart) delete s.chart; }));
  assert.ok(r.hata || r.iz.eksikN > 0, 'sayısız destede hesap karşılanmış sayılmamalı: ' + JSON.stringify(r.iz));
});

/* =============================== D · gerçek işleyici: öğrencinin satırı denetçiye nasıl gider =============================== */
const INS = 'Kurgusal veriler: aylık sabit giderler 120.000 TL, birim satış fiyatı 80 TL, birim değişken maliyet 50 TL. Başabaş noktasını hesapla.';
const TX = 'Başabaş noktası toplam gelirin toplam maliyete eşit olduğu faaliyet düzeyidir. Sabit giderler üretim hacminden bağımsızdır. Katkı payı, birim satış fiyatından birim değişken maliyetin çıkarılmasıyla bulunur. Başabaş noktasının üzerindeki her satış işletmeyi kâra geçirir. ';
const SRC = [['ornek-universite.edu.tr', 'Başabaş analizi', TX + 'Analiz kısa dönemli planlamada kullanılır. '], ['ornek-muhasebe.org', 'Maliyet hacim kâr analizi', 'Maliyet hacim kâr analizi yöneticilere hangi satış hacminde zararın bittiğini gösterir. ' + TX], ['ornek-isletme.edu', 'Katkı payı yaklaşımı', 'Katkı payı yaklaşımı sabit giderlerin hangi hacimde karşılandığını açıklar. ' + TX], ['ornek-finans.org', 'Sabit ve değişken maliyetler', 'Değişken maliyetler üretim miktarıyla birlikte artar. ' + TX]]
  .map((x, i) => ({ id: i + 1, title: x[1], url: 'https://www.' + x[0] + '/sayfa-' + (i + 1), site: x[0], date: '2023', snippet: x[1], text: (x[2] + ' ').repeat(3) }));
const Y_KU = { title: 'Başabaş noktası analizi', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Başabaş noktası nedir', kind: 'list', bullets: ['Başabaş noktası toplam gelirin toplam maliyete eşit olduğu faaliyet düzeyidir [1]', 'Sabit giderler üretim hacminden bağımsızdır [1]'], notes: 'n', src: [1] },
  { title: 'İşletmenin verileri', kind: 'list', bullets: ['Kurgusal veri: aylık sabit giderler 120.000 TL.', 'Hesap: 80 TL – 50 TL = 30 TL.', 'Kullanılan veriler kurgusaldır; gerçek işletme koşullarını yansıtmaz.'], notes: 'n', src: [] },
  { title: 'Sonuçların okunması', kind: 'list', bullets: ['Aylık 4.000 adedin üzerindeki her satış 30 TL katkı payı bırakır ve işletmeyi kâra geçirir [1]', 'Sektörde ortalama katkı payı oranı %12 düzeyindedir [1]', 'Başabaş adedi 120.000 TL ÷ 30 TL = 4.000 adettir.'], notes: 'n', src: [1] }] };
const denetle = async (karar) => { const P = []; const x = await kos(GOVDE({ topic: 'Bir üretim işletmesinde başabaş noktası analizi', instructions: INS, language: 'tr', meaningCheck: true }), { yazar: Y_KU, srcs: SRC,
  geminiDiger: (us, sys) => { if (!/fact checker/i.test(sys)) return { ok: false, status: 404, text: async () => '{}', json: async () => ({}), headers: { get: () => null } }; const A = JSON.parse(us.slice(us.indexOf('['))); A.forEach((a) => P.push(a)); return gm(JSON.stringify({ r: A.map((a) => Object.assign({ k: a.k, fix: '', why: '', rel: 'on' }, karar(a))) })); } });
  return { x, P }; };
test('D1 öğrencinin veri yinelemesi, açık aritmetiği ve "veriler kurgusaldır" beyanı denetçiye iddia olarak GİTMEZ; yorum satırı maskeli ("<v>") ve "user":1 ile gider; yabancı sayı açık gider', async () => {
  const { x, P } = await denetle(() => ({ v: 'ok' })); assert.equal(x.status, 200, JSON.stringify(x.j).slice(0, 300)); assert.ok(P.length >= 3, 'denetim çağrıldı: ' + P.length);
  const c = P.map((p) => p.claim); for (const re of [/Kurgusal veri: aylık sabit giderler/, /^Hesap:/, /veriler kurgusaldır/, /Başabaş adedi .* ÷ .* = /]) assert.ok(!c.some((t) => re.test(t)), 'iddia değil: ' + re + ' ← ' + c.join(' ¦ '));
  const yorum = P.find((p) => /katkı payı bırakır/.test(p.claim)); assert.ok(yorum, c.join(' ¦ ')); assert.equal(yorum.user, 1); assert.ok(/<v>/.test(yorum.claim) && !/4\.000|\b30\b/.test(yorum.claim), yorum.claim);
  const dis = P.find((p) => /Sektörde ortalama/.test(p.claim)); assert.ok(dis && dis.user === undefined && /12/.test(dis.claim), JSON.stringify(dis));
  const ku = x.j.engine.kapi.ku; assert.ok(ku && ku.iddia >= 1 && ku.kalan === 0, JSON.stringify(ku));
  assert.equal(x.j.slides.reduce((n, s) => n + (s.warn || []).filter((i) => /120\.000|Hesap:|4\.000|veriler kurgusal/.test(s.bullets[i])).length, 0), 0, 'öğrencinin satırında sarı uyarı yok');
});
test('D2 denetçi öğrencinin yorum satırına "mislabel" derse satır YENİDEN YAZILMAZ; uyarı "ifade doğrulanamadı" diye kalır (sayı gerekçesiyle değil); yabancı sayının uyarısı aynen', async () => {
  const { x } = await denetle((a) => (a.user ? { v: 'mislabel', fix: 'Başabaş noktasının üzerinde kâr oluşur.', why: 'kaynak farklı söylüyor' } : /Sektörde/.test(a.claim) ? { v: 'unsupported', why: 'kaynakta yok' } : { v: 'ok' }));
  assert.equal(x.status, 200); const T = x.j.slides.flatMap((s) => s.bullets.map((b, i) => ({ b, w: (s.warn || []).includes(i), why: (s.why || {})[i] || '' })));
  const y = T.find((t) => /katkı payı bırakır/.test(t.b)); assert.ok(y, 'öğrencinin cümlesi yerinde: ' + T.map((t) => t.b).join(' ¦ ')); assert.ok(/4\.000/.test(y.b) && /30 TL/.test(y.b), 'sayılar aynen');
  assert.ok(y.w && /^İfade kaynakla doğrulanamadı/.test(y.why), JSON.stringify(y)); assert.ok(x.j.engine.kapi.ku.kalan >= 1, JSON.stringify(x.j.engine.kapi.ku));
  const d = T.find((t) => /Sektörde ortalama/.test(t.b)); assert.ok(!d || d.w, 'yabancı sayı uyarılı (ya da çıkarılmış)');
});
test('D3 karşı örnek: öğrenci değer vermediyse aynı deste eskisi gibi denetlenir (maske yok, "user" yok)', async () => {
  const P = []; const x = await kos(GOVDE({ topic: 'Bir üretim işletmesinde başabaş noktası analizi', instructions: 'Başabaş noktasını anlat.', language: 'tr', meaningCheck: true }), { yazar: Y_KU, srcs: SRC,
    geminiDiger: (us, sys) => { if (!/fact checker/i.test(sys)) return { ok: false, status: 404, text: async () => '{}', json: async () => ({}), headers: { get: () => null } }; const A = JSON.parse(us.slice(us.indexOf('['))); A.forEach((a) => P.push(a)); return gm(JSON.stringify({ r: A.map((a) => ({ k: a.k, v: 'ok', fix: '', why: '' })) })); } });
  assert.equal(x.status, 200); assert.ok(P.length >= 3); assert.ok(P.every((p) => p.user === undefined && !/<v>/.test(p.claim)), JSON.stringify(P.map((p) => p.claim))); assert.ok(!x.j.engine.kapi.ku, 'ku kaydı yok');
});

/* =============================== E · aritmetik sahipliği: açık ifadenin sonucu modele bırakılmaz =============================== */
const AR = (() => { const a = SRV_K.indexOf('const KU_SIRA = '), b = SRV_K.indexOf('const baslikTuret = ', a); return new Function('B96', derle(SRV_K.slice(a, b)) + '; return { aritDuzelt, arBicim };')(B96); })();
test('E1 gerçek dN12 (Flash-Lite): "120.000 ÷ [80 - 50]" → 6.000 yazılmıştı; sonuç 4.000 olur, zincir (4.000 × 80 = 320.000; 80 − 50 = 30) ve düz metindeki anışlar düzelir; verilen 50 TL yerinde kalır', () => {
  const k = FX.dN12, ham = JSON.parse(k.yazim), S = JSON.parse(JSON.stringify(ham.slides)), iz = AR.aritDuzelt(S, k.istek.instructions, false); assert.ok(iz && iz.duzeltilen === 3, JSON.stringify(iz));
  const st = S.find((s) => s.kind === 'stat').stats.map((q) => q.value + ' ← ' + q.label); assert.deepEqual(st.map((x) => x.split(' ← ')[0]), ['4.000 adet', '320.000 TL', '30 TL'], st.join(' ¦ '));
  assert.ok(st.some((x) => /4\.000 adet × 80 TL/.test(x)), 'işlenen de düzeldi: ' + st.join(' ¦ '));
  const hepsi = JSON.stringify(S); assert.ok(!/6\.000|480\.000/.test(hepsi), 'yanlış değer kalmadı'); assert.ok(/4\.000 adedin altında/.test(hepsi) && /30 TL net kâr/.test(hepsi), 'düz anışlar');
  assert.ok(/birim değişken maliyet 50 TL/.test(hepsi), 'öğrencinin verdiği 50 TL kendi adıyla yerinde'); assert.ok(Array.isArray(iz.dogru) && [4000, 320000, 30].every((v) => iz.dogru.includes(v)), JSON.stringify(iz.dogru));
});
test('E2 karşı örnekler: doğru aritmetik, öğrencinin olmayan işlenen, aralık, ölçek sözcüğü, üs ve yuvarlanmış sonuç DEĞİŞMEZ; öğrenci değer vermediyse hiç çalışmaz', () => {
  const ins = 'Veriler: sabit gider 120.000 TL, fiyat 80 TL, değişken maliyet 50 TL.', d = (bul) => { const S = [{ title: 't', kind: 'list', bullets: bul.slice(), notes: '' }]; const iz = AR.aritDuzelt(S, ins, false); return { b: S[0].bullets, iz }; };
  const ayni = ['Katkı payı: 80 TL − 50 TL = 30 TL.', 'Sektörde 200 ÷ 4 = 60 işletme vardır.', 'Yaş aralığı 18–25 = %40 paya sahiptir.', 'Toplam 120.000 ÷ 50 = 2,4 bin adet.', 'Bileşik değer 80 × (1 + 50)^2 = 100 TL.', 'Oran 50 ÷ 80 = 0,63 olur.', 'Oran 50 ÷ 80 = %62,5 olur.'];
  const x = d(ayni); assert.deepEqual(x.b, ayni); assert.ok(!x.iz || x.iz.duzeltilen === 0, JSON.stringify(x.iz));
  const y = d(['Başabaş adedi 120.000 ÷ (80 − 50) = 6.000 adettir.', 'Başabaş cirosu 6.000 × 80 = 480.000 TL olur.']); assert.deepEqual(y.b, ['Başabaş adedi 120.000 ÷ (80 − 50) = 4.000 adettir.', 'Başabaş cirosu 4.000 × 80 = 320.000 TL olur.']); assert.equal(y.iz.duzeltilen, 2);
  const S0 = [{ title: 't', kind: 'list', bullets: ['Başabaş adedi 120.000 ÷ (80 − 50) = 6.000 adettir.'], notes: '' }]; assert.equal(AR.aritDuzelt(S0, 'Başabaş noktasını anlat.', false), null); assert.ok(/6\.000/.test(S0[0].bullets[0]), 'değer verilmediyse dokunulmaz');
});
test('E3 İngilizce biçim: "$120,000 / ($80 - $50) = 6,000 units" → 4,000; ondalık nokta', () => {
  const S = [{ title: 't', kind: 'list', bullets: ['Break-even volume: $120,000 / ($80 - $50) = 6,000 units.', 'Contribution margin ratio: 30 / 80 = 0.5.'], notes: 'About 6,000 units are needed.' }];
  const iz = AR.aritDuzelt(S, 'Hypothetical data: fixed costs $120,000 per month, price $80, variable cost $50 per unit.', true); assert.ok(iz && iz.duzeltilen >= 1, JSON.stringify(iz));
  assert.ok(/= 4,000 units/.test(S[0].bullets[0]), S[0].bullets[0]); assert.ok(/About 4,000 units/.test(S[0].notes), S[0].notes);
});

/* =============================== F · öğrenci veri verdiyse uygulama başka örnek uydurmaz =============================== */
test('F1 gerçek kF-N2 (Groq yedeği): öğrencinin verileri düz yazıyla verilmişti; uygulama 48.000 / 240.000 / 180.000 gibi BAŞKA girdilerle örnek basmaz; öğrencinin sayıları yerinde', () => {
  const { r } = ortak(FX.kFN2), hepsi = JSON.stringify(r.slides); assert.ok(!r.hata, JSON.stringify(r.hata));
  assert.ok(!/Örnek girdiler \(varsayımsal, kaynaklı değil\)/.test(hepsi), 'uydurma örnek yok'); assert.ok(!/48\.000|240\.000|180\.000/.test(hepsi), 'uydurma sayılar yok'); assert.ok(/120\.000/.test(hepsi) && /4\.000/.test(hepsi), 'öğrencinin verisi ve sonucu duruyor');
});
test('F1b karşı örnek: öğrenci o ölçünün terimlerine değer VERMEDİYSE izinli örnek eskisi gibi kurulur (kural ölçü terimi düzeyinde; #96-R2 sözleşmesi sürer)', () => {
  const k = JSON.parse(JSON.stringify(FX.kFN2)); k.istek.instructions = 'Başabaş noktasını varsayımsal bir örnekle hesaplayarak göster. Akademik kaynaklar kullan.'; k.req = null;
  const { r, h } = ortak(k); assert.equal(h.G.ozellik.varsayim, true); assert.ok(/Örnek girdiler \(varsayımsal, kaynaklı değil\)/.test(JSON.stringify(r.slides)), 'sayı verilmeyen istekte izinli örnek kurulur');
  /* başka bir büyüklüğe değer verilmiş olması bu ölçünün örneğini kapatmaz */
  const k2 = JSON.parse(JSON.stringify(k)); k2.istek.instructions = 'Başabaş noktasını varsayımsal bir örnekle hesaplayarak göster. Sunum süresi 15 dakika, dinleyici sayısı 40 kişi ve bütçe 2.000 TL.';
  assert.ok(/Örnek girdiler \(varsayımsal, kaynaklı değil\)/.test(JSON.stringify(ortak(k2).r.slides)), 'ilgisiz sayılar örneği kapatmaz');
});
test('A6 türetilmiş değeri görünür atıfla taşıyan satır tek başına güçlü değildir (değeri kaynağa bağlıyor olabilir); senaryo asetatında (güçlü komşu) öğrencinindir; verilen değer atıflı da olsa güçlüdür; istemci = sunucu', () => {
  const ks = SK.kuKapanis(U_N2, DESTE_N2, false), ki = IK.kuKapanis(U_N2, DESTE_N2, false);
  for (const [s, g] of [['Industry studies report average holdings of 320.000 TL per firm [1]', 1], ['Başabaş noktasının üzerindeki her satış 30 TL katkı payı bırakır [2]', 1], ['Başabaş cirosu 320.000 TL düzeyindedir', 2], ['Aylık sabit giderler 120.000 TL olarak alınmıştır [1]', 2], ['Başabaş adedi 120.000 TL ÷ 30 TL = 4.000 adettir [1]', 2]]) {
    assert.equal(SK.kuGuc(ks, s, false), g, 'sunucu: ' + s); assert.equal(IK.kuGuc(ki, s, false), g, 'istemci: ' + s); }
  const z = 'Industry studies report average holdings of 320.000 TL per firm [1]';
  assert.equal(SK.kuSatir(ks, z, false, false), false); assert.equal(IK.kuSatir(ki, z, false, false), false); assert.equal(SK.kuSatir(ks, z, false, true), true); assert.equal(IK.kuSatir(ki, z, false, true), true);
});
/* =============================== G · aritmetik düzeltmesi işleyicide ve istemci kaydında =============================== */
test('G1 gerçek işleyici + gerçek dN12 yazım yanıtı: teslim edilen destede 6.000 / 480.000 kalmaz, 4.000 ve 320.000 vardır; kapı aritmetik sayımını verir; KPI değerleri elenmez', async () => {
  const k = FX.dN12, x = await kos(GOVDE({ topic: k.istek.topic, instructions: k.istek.instructions, language: 'tr', meaningCheck: true }), { yazar: JSON.parse(k.yazim), srcs: SRC,
    geminiDiger: (us, sys) => { if (!/fact checker/i.test(sys)) return { ok: false, status: 404, text: async () => '{}', json: async () => ({}), headers: { get: () => null } }; const A = JSON.parse(us.slice(us.indexOf('['))); return gm(JSON.stringify({ r: A.map((a) => ({ k: a.k, v: 'ok', fix: '', why: '', rel: 'on' })) })); } });
  assert.equal(x.status, 200, JSON.stringify(x.j).slice(0, 300)); const hepsi = JSON.stringify(x.j.slides), ar = x.j.engine.kapi.aritmetik;
  assert.ok(ar && ar.kontrol >= 3 && ar.duzeltilen >= 1, JSON.stringify(ar)); assert.ok(!/6\.000 adet|480\.000/.test(hepsi), 'yanlış sonuç kalmadı: ' + (hepsi.match(/.{40}(?:6\.000 adet|480\.000).{20}/) || [''])[0]);
  assert.ok(/4\.000/.test(hepsi) && /320\.000/.test(hepsi), 'doğru sonuçlar destede');
});
test('G2 istemci: kapı kaydı aritmetik sayımını yalnız sayı olarak taşır (metin girmez); bulgu yalnız düzeltme varken ve NBD düzeltmesi ayrıca bildirilmediyse yazılır', () => {
  const a = INK.indexOf('  var kapiKalici = function (k) {'), b = INK.indexOf('\n  var ', a + 10); assert.ok(a > 0 && b > a, 'kapiKalici');
  const kapiKalici = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + INK.slice(a, b) + '; return kapiKalici;')();
  const o = kapiKalici({ denetim: 'tamam', aritmetik: { kontrol: 6, duzeltilen: 3, yayilan: 4, dogru: [4000], metin: 'gizli' } }); assert.deepEqual(o.aritmetik, { kontrol: 6, duzeltilen: 3, yayilan: 4 });
  assert.equal(kapiKalici({ denetim: 'tamam', aritmetik: { kontrol: 0, duzeltilen: 0 } }).aritmetik, undefined, 'denetlenen ifade yoksa alan yok'); assert.equal(kapiKalici({ denetim: 'tamam' }).aritmetik, undefined);
  assert.match(INK, /kpi\.aritmetik && \+kpi\.aritmetik\.duzeltilen > 0 && !\(kpi\.sayiSahip && kpi\.sayiSahip\.durum === 'duzeltildi'\)\) out\.bulgu\.push\(\{ code: 'NUMERIC_RECALCULATED'/); assert.match(INK, /NUMERIC_RECALCULATED: \['info'/);
});

summary();
