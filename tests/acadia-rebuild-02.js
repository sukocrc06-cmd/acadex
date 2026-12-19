/* ==========================================================================
   ACADEX — ACADIA REBUILD 02 · öğrenci niyeti ve hedefli onarım (tests/acadia-rebuild-02.js)  ·  19.12.2026

   NEDEN VAR: REBUILD 01 RECHECK 1/7 idi. Kök nedenler (kayıtlarla doğrulandı): K2 "daha anlaşılır" isteğinde iki kart UZADI ve ağırlaştı, yine uygulanabilir
   sayıldı (niyet denetimi yoktu); K6 hakem yanıtı iddianın yankısını ("text") taşıyordu, katı şema bütün sonucu attı → "destek"; K3/K5/K4'te tek yuvanın
   haklı reddi işlemi bitirdi (hedefli düzeltme yoktu); K4 "Yıl 1-4" aralığı başka biçimde yazılınca sayı kaybı sayıldı ve değer tablosu için yerel hesap
   yoktu; K6 görsel istek (okunurluk) bilimsel metni modele yeniden yazdırdı; kullanıcı sınırı (6/10 dk) sağlayıcıya gitmeyen istekleri de sayıyordu.
   Bu dosya: A niyet sınıflandırıcısı (TR/EN, sunucu = istemci), B ters niyet ölçüsü, C hakem yankısı, D aralık eşdeğerliği, E kayıtlı gerçek yanıtların
   gerçek işleyicide ÇAĞRISIZ yeniden oynatılması (RECHECK kanıt klasörü yerelde varsa; yoksa ATLANDI), F hedefli düzeltme ve fiziksel tavan, G istemci
   yerel hesap tablosu motoru (K4), H göç. Chrome gerektiren yerleşim yolu (K6) tests/acadia-rebuild-02-chrome.js'te.
   E'de düzenek uyarlaması (rapora yazılır): kayıtlı istek kayıtlı kaynak parçalarını taşır; bilet ise aynı örnekte koşan taklit üretimden gelir, bu yüzden
   işleyicinin "parça kayıtta mı" ve "plan öğesi kayıtta mı" denetimi YALNIZ bu dosyada kayıtlı isteğin parçalarını kabul edecek biçimde genişletilir.
   Doğrulama, niyet, hedefli düzeltme, hak ve sayaç kodu değişmez. Bu dosyanın geçmesi canlı kabul DEĞİLDİR.
   Çalıştırma:  node tests/acadia-rebuild-02.js      (kanıt klasörü: R02_KANIT=<…/RECHECK_KANIT/kabul>)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const KOS = require('./_ar-kos.js');
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'yok: ' + a.slice(0, 50)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 50)); return src.slice(i, j); };

/* ---------- sunucunun saf işlevleri (aynı derleme; Deno.serve taklit) ---------- */
const SRVF = (() => { const js = KOS.derle(SRV + '\n;(globalThis as any).__R02 = { ta2Niyet, ta2Ters, ta2Yanki, ta2Aralik, ta2Revizyon, ta2Birlestir, ta2Olc, ta2Agir, ta2Uygun, TA2_NIYET, TA2_NIYET_KORU, TA2_OP_FIZ, EK_FIZIKSEL };\n');
  new Function('createClient', 'Deno', 'fetch', js)(() => ({}), { serve: () => {}, env: { get: () => '' } }, async () => ({ ok: false, status: 404 })); const R = globalThis.__R02; delete globalThis.__R02; return R; })();
/* ---------- istemci kopyası ---------- */
const CLI = new Function(cut(INK, '  var IM_YO_NIYET = [', '  var IM_YO_NIYET_AD = ') + '; return { imYoNiyet: imYoNiyet, IM_YO_NIYET: IM_YO_NIYET, IM_YO_NIYET_KORU: IM_YO_NIYET_KORU };')();

/* =============================== A · niyet sınıflandırıcısı =============================== */
const BANKA = [
  ['Daha anlaşılır hale getir', ['sade']], ['Make it easier to understand', ['sade']], ['Use plain language for first-year students', ['sade']], ['Metni sadeleştir, jargonu azalt', ['kisa', 'sade']],
  ['Kısalt', ['kisa']], ['Make the text next to the image clearer and shorter.', ['kisa', 'sade']], ['This is too long, trim it', ['kisa']], ['Özetle', ['kisa']],
  ['Use a more academic register.', ['akademik']], ['Daha akademik ve bilimsel bir dil kullan', ['akademik']], ['Make it more formal and scholarly', ['akademik']],
  ['Daha ayrıntılı anlat', ['detay']], ['Expand this slide with more depth', ['detay']], ['Örneklerle zenginleştir', ['detay']],
  ['Hesap adımlarını daha anlaşılır göster', ['hesap', 'sade']], ['Show the calculation steps', ['hesap']], ['Show the worked example step by step', ['hesap']], ['Formülü ve işlemi göster', ['hesap']],
  ['Grafiğin açıklamasını iyileştir', ['grafik']], ['Improve the chart explanation', ['grafik']], ['Make the KPI cards clearer', ['sade', 'grafik']],
  ['Tabloyu koru, açıklamayı iyileştir', ['tablo']], ['Keep the table and improve the explanation.', ['tablo']], ['Improve the text without changing the table', ['tablo']],
  ['Şemayı daha okunabilir hale getir', ['okunur']], ['Make the diagram more readable', ['okunur']], ['Yazılar çok sıkışık', ['okunur']], ['The boxes overlap and the font is tiny', ['okunur']],
  ['Görsel düzeni iyileştir', ['duzen']], ['Fix the layout and alignment', ['duzen']],
  ['Bu asetatı sıfırdan yeniden oluştur', ['bastan']], ['Rewrite it completely from scratch', ['bastan']],
  ['', []], ['Bunu bir öğrenci sunumu için hazırla', []]];
test('A1 TR/EN anlatım çeşitleri doğru niyet kümesine iner (anahtar sözcük değil kök öbekleri; tanınmayan cümle boş küme = denetim yok, istek yine modele aynen gider)', () => {
  for (const [t, bek] of BANKA) assert.deepEqual(SRVF.ta2Niyet(t).slice().sort(), bek.slice().sort(), 'sunucu: ' + t);
});
test('A2 istemci sınıflandırıcısı sunucuyla birebir (aynı düzenli ifadeler, aynı koruma kuralı, aynı sonuç)', () => {
  assert.equal(CLI.IM_YO_NIYET.length, SRVF.TA2_NIYET.length);
  CLI.IM_YO_NIYET.forEach((q, i) => { assert.equal(q[0], SRVF.TA2_NIYET[i][0]); assert.equal(q[1].source, SRVF.TA2_NIYET[i][1].source, 'kaynak ' + q[0]); assert.equal(q[1].flags, SRVF.TA2_NIYET[i][1].flags); });
  assert.equal(CLI.IM_YO_NIYET_KORU.source, SRVF.TA2_NIYET_KORU.source);
  for (const [t] of BANKA.concat([['Kısaltmaları koru, daha anlaşılır yap'], ['Keep the formulas, make it simpler'], ['Grafiği koru'], ['Do not shorten the definitions']])) assert.deepEqual(CLI.imYoNiyet(t), SRVF.ta2Niyet(t), t);
});
test('A3 koruma öbeği niyet değildir ("kısaltmaları koru", "keep the chart"); "kısaltma" sözcüğü kısalt isteği değildir; tablo koruma kendisi bir niyettir', () => {
  assert.deepEqual(SRVF.ta2Niyet('Kısaltmaları koru, daha anlaşılır yap'), ['sade']);
  assert.deepEqual(SRVF.ta2Niyet('Grafiği koru, metni sadeleştir'), ['sade']);
  assert.deepEqual(SRVF.ta2Niyet('Keep the chart intact and make the text simpler'), ['sade']);
  assert.deepEqual(SRVF.ta2Niyet('Bu kısaltmanın anlamı ne'), []);
  assert.deepEqual(SRVF.ta2Niyet('Tabloyu aynen bırak'), ['tablo']);
});

/* =============================== B · ters niyet =============================== */
const K2_ESKI = ['Kentleşme, dar bir alanda büyük nüfus birikimi, karmaşık ilişkiler ağı ve yeni sosyal sistemlerin ortaya çıkmasıdır.', 'Sanayi devrimi ile birlikte kırdan kente göç hızlanmış, tarım toplumunun geniş aile yapısı yerini kentlerde çekirdek aileye bırakmıştır.'];
test('B1 sadeleştir isteğinde uzayan ve ağırlaşan yeniden yazım TERS; kısalan/eşit sade yazım ters değil; hesap isteğinde uzunluk ölçülmez; baştan yazımda niyet denetimi yok', () => {
  const uzun = 'Kentleşme, dar bir alana yerleşen büyük nüfus birikimi, karmaşık ilişkiler ağı ve yeni sosyal sistemlerin ortaya çıkması olarak tanımlanmaktadır.';
  assert.ok(SRVF.ta2Ters(['sade'], K2_ESKI[0], uzun), 'K2 kaydındaki biçim ters sayılır');
  assert.equal(SRVF.ta2Ters(['sade'], K2_ESKI[0], 'Kentleşme, büyük nüfusun dar bir alanda toplanması ve yeni sosyal ilişkilerin doğmasıdır.'), '');
  assert.ok(SRVF.ta2Ters(['kisa'], K2_ESKI[1], K2_ESKI[1] + ' Bu süreç hızlıdır.'), 'kısalt → uzadı');
  assert.ok(SRVF.ta2Ters(['detay'], K2_ESKI[1], 'Sanayi devrimiyle göç hızlandı.'), 'ayrıntılandır → kısaldı');
  assert.equal(SRVF.ta2Ters(['hesap', 'sade'], 'NBD = 507.168 − 500.000', 'Adım 1: NBD = 507.168 − 500.000 = 7.168 TL (toplam bugünkü değerden yatırım çıkarılır)'), '');
  assert.equal(SRVF.ta2Ters(['bastan', 'kisa'], K2_ESKI[1], K2_ESKI[1] + ' Ek.'), '');
  assert.equal(SRVF.ta2Ters([], K2_ESKI[1], K2_ESKI[1] + ' Ek.'), '');
});

/* =============================== C · hakem yankısı =============================== */
const ID_UC_YANKI = '{"results":[{"cid":"y0","text":"Klorofilin ışığı soğurması: Suyun fotolizi ile elektron, proton ve oksijen oluşur.","decision":"supported","reason":"r","evidence":[]}]}';
test('C1 RECHECK K6 (kayıt 163): hakem iddianın metnini "text" alanında yineledi; yankı yalnız iddianın kendisine eşitse atılır, başka alan/başka metin dokunulmaz', () => {
  const parti = [{ cid: 'y0', metin: 'Klorofilin ışığı soğurması: Suyun fotolizi ile elektron, proton ve oksijen oluşur.', passages: [] }];
  const r = SRVF.ta2Yanki(parti, ID_UC_YANKI); assert.equal(r.n, 1); assert.ok(!/"text"/.test(r.ham), 'yankı atıldı');
  const b = SRVF.ta2Yanki(parti, ID_UC_YANKI.replace('oksijen oluşur', 'hidrojen oluşur')); assert.equal(b.n, 0, 'iddiadan farklı metin yankı değildir (şema reddi sürer)');
});

/* =============================== D · aralık eşdeğerliği =============================== */
test('D1 K4: "Yıl 1-4" aralığının ucu başka yazımla korunur (1–4, 1 ile 4, years 1 through 4, bütün değerler tek tek); aralık yoksa kayıp sayılır', () => {
  const e = 'Yıl 1-4 nakit akışlarının bugünkü değerleri formül uygulanarak tek tek hesaplanır.';
  for (const y of ['Yıl 1–4 nakit akışları tek tek iskonto edilir.', '1. ile 4. yıl arasındaki nakit akışları iskonto edilir.', 'Years 1 through 4 are discounted.', '1, 2, 3 ve 4. yılların nakit akışları iskonto edilir.'])
    assert.ok(SRVF.ta2Aralik(e, y, '4'), y);
  assert.ok(!SRVF.ta2Aralik(e, 'Birinci yılın nakit akışı iskonto edilir: 1. yıl.', '4'), 'uç hiç yok: kayıp');
});

/* =============================== E · kayıtlı gerçek yanıtların yeniden oynatılması =============================== */
const KANIT = process.env.R02_KANIT || path.join(os.homedir(), 'Downloads/ACADEX_ACADIA_REBUILD_01_RECHECK_KANIT/kabul');
const kanitVar = fs.existsSync(path.join(KANIT, 'sunucu/041-asetat_uret.json'));
const OYNAT_SRV = (() => { let s = SRV;
  const r = (a, b) => { assert.equal(s.split(a).length, 2, 'oynatma uyarlaması tek yerde: ' + a.slice(0, 70)); s = s.split(a).join(b); };
  r('for (const x of P) { const z = kay.parca.get(await ekOzet(x));', 'for (const x of P) { const z = kay.parca.get(await ekOzet(x)) || { kid: n, baslik: String((k && k.baslik) || ""), metin: x };');
  r('(kay.uret || []).find((x) => x.id === pid) : undefined)', '((kay.uret || []).find((x) => x.id === pid) || { id: pid, baslik: pb, amac: pl.amac || null }) : undefined)');
  return KOS.derle(s); })();
const kayit = (n) => JSON.parse(fs.readFileSync(path.join(KANIT, 'sunucu', n + '-asetat_uret.json'), 'utf8'));
const sag = (n) => JSON.parse(fs.readFileSync(path.join(KANIT, 'saglayici', n + '-rc1-gemini.json'), 'utf8')).yanit;
const yanit = (j) => ({ ok: true, status: 200, text: async () => JSON.stringify(j) });
/* model sırası: yazım yanıtı (kayıt) → hakem (kayıt) → hedefli düzeltme (yalnız yeni davranış; o.rev verilmezse 503) → ikinci hakem (önbellekte olmayan metin) */
const oynat = async (no, yaz, hakem, o) => { o = o || {}; const I = kayit(no).istek, L = [];
  const g = (R, ON) => Object.assign({}, I, { bilet: ON[0].j.engine.ek, butce: 2 }); g.__ta = 1;
  const r = await KOS.kos(g, { kaynak: OYNAT_SRV, env: o.env, geminiDiger: (us, sys) => { const tur = /You check claims/.test(sys) ? 'hakem' : /REVISION/.test(us) ? 'rev' : 'yaz'; L.push({ tur, us });
    if (tur === 'yaz') return yanit(sag(yaz)); if (tur === 'hakem') { const h = L.filter((x) => x.tur === 'hakem').length; return h === 1 && hakem ? yanit(sag(hakem)) : o.hakem2 ? o.hakem2(us) : KOS.hataY(503); }
    return o.rev ? o.rev(us) : KOS.hataY(503); }, groqDiger: () => KOS.hataY(503) });
  return Object.assign(r, { L, I }); };
const kabulY = (r) => (r.j && r.j.slide ? r.j.slide.yuva : []);      /* yanıttaki yuvalar = uygulanabilir yeniden yazımlar (karar "koru" = anlamı koruyan yazım; kilitli yuva yanıtta yoktur) */
const redler = (r) => (r.j && r.j.slide ? r.j.slide.redler : r.j && r.j.ayr) || [];
const tE = (ad, f) => test(ad, async () => { if (!kanitVar) { console.log('  ATLANDI (kanıt klasörü yok: R02_KANIT)'); return; } await f(); });

tE('E1 K2 (kayıt 041 + yanıt 157) "Daha anlaşılır hale getir": eskiden uzayan iki kart uygulanabilirdi; şimdi ikisi "niyet" ile reddedilir, aynı işlemde TEK hedefli düzeltme istenir (sınır sözcük sayısıyla), sağlayıcı düşerse özgün asetat kalır ve hak düşmez', async () => {
  const r = await oynat('041', 157, null, { env: { SUNUM_DEFTER: 'kapali' } });      /* AC-1: eski yol (defter bayrağı kapalı) REBUILD 02 davranışıyla birebir; defter açıkken aynı kayıt tests/acadia-ac1.js E1'de */
  const R = redler(r), ny = R.filter((x) => x.neden === 'niyet'); assert.ok(ny.length >= 2, 'niyet reddi: ' + JSON.stringify(R.map((x) => [x.i, x.neden])));
  const rev = r.L.filter((x) => x.tur === 'rev'); assert.equal(rev.length, 1, 'tek hedefli düzeltme'); assert.match(rev[0].us, /REVISION/); assert.match(rev[0].us, /at most \d+ words|en fazla \d+ sözcük/i, 'sınır sayıyla');
  assert.ok(!r.j.slide || kabulY(r).every((y) => !SRVF.ta2Ters(['sade'], (r.I.yuva.find((q) => q.i === y.i) || {}).metin, y.metin)), 'uygulanabilir kalan yuva niyete ters değil');
  assert.equal(r.j.hedefli && r.j.hedefli.yapildi, 1);
});
tE('E1c (AC-1) aynı K2 kaydı defter AÇIKKEN: gerçek zararlı yanıt (atıf eklenen üç kart + "veya" seçeneğini düşüren kart) kesin nedenle reddedilir; uygulanabilir zararlı kart kalmaz', async () => {
  const r = await oynat('041', 157, null, {}); const R = redler(r), n = R.map((x) => [x.i, x.neden]);
  assert.ok(R.length >= 2 && R.every((x) => /^defter_/.test(x.neden) || x.neden === 'adreslenmedi'), 'defter nedenleri: ' + JSON.stringify(n));      /* kısa kartlar artık "zaten sade" (AC-1 dev pilot): kırmızı değil, hiç uygulanmaz; "veya" düşüren kart da kabul listesinde olamaz (aşağıda) */ assert.ok(R.some((x) => x.neden === 'defter_atif'), 'özgün kartta olmayan atıf: ' + JSON.stringify(n));
  assert.ok(!r.j.slide || kabulY(r).every((y) => { const o = (r.I.yuva.find((q) => q.i === y.i) || {}).metin || ''; return !/\b(?:veya|ya da)\b/i.test(o) || /\b(?:veya|ya da)\b/i.test(y.metin); }), '"veya" seçeneğini düşüren kart kabul edilemez');
  assert.ok(!r.j.slide || kabulY(r).every((y) => !/\[\d/.test(y.metin) || /\[\d/.test((r.I.yuva.find((q) => q.i === y.i) || {}).metin || '')), 'kabul edilen hiçbir kartta özgününde olmayan atıf yok');
});
tE('E2 K2 hedefli düzeltme sade ve kısa yazarsa (sentetik düzeltme yanıtı) birleşik öneri kabul edilir: kartın başlığı kilitli, anlamı korunur, ters yuva kalmaz', async () => {
  const r = await oynat('041', 157, null, { rev: () => KOS.gm(JSON.stringify({ ok: true, slots: [{ i: 1, text: 'Kentleşme, büyük nüfusun dar bir alanda toplanması ve yeni sosyal ilişkilerin doğmasıdır.' }, { i: 3, text: 'Sanayi devrimiyle kırdan kente göç hızlandı; kentte geniş aile yerini çekirdek aileye bıraktı.' }] })) });
  assert.ok(r.j.slide, 'öneri var: ' + JSON.stringify(r.j).slice(0, 300)); const Y = kabulY(r).map((y) => y.i); assert.ok(Y.includes(1) && Y.includes(3), 'hedefli yuvalar kabul: ' + JSON.stringify(Y));
  assert.ok(r.j.slide.yuva.filter((y) => [0, 2, 4].includes(y.i)).every((y) => y.karar === 'koru'), 'kilitli başlıklar aynen');
  assert.equal(r.j.hedefli.duzelen >= 2, true);
});
tE('E3 K6 (kayıt 048 + yanıt 162/163): hakem yankısı artık atılır, karar okunur (eskiden bütün sonuç "destek" ile atılıyordu); kısaltma ve örnek kaybı olan yuvalar hedefli düzeltmeye gider', async () => {
  const r = await oynat('048', 162, 163);
  const h = r.j.hakem || (r.j.slide && r.j.slide.hakem); assert.ok(h, 'hakem özeti: ' + JSON.stringify(r.j).slice(0, 300)); assert.ok(h.yanki >= 1, 'yankı sayıldı'); assert.ok(h.ok >= 1, 'en az bir karar okundu');
  const R = redler(r); assert.ok(!R.some((x) => x.neden === 'destek' && /sema|şema/.test(String(x.hr || ''))), 'şema reddi yok');
});
tE('E4 K4 (kayıt 043 + yanıt 160) "Hesap adımlarını…": "Yıl 1-4" ucu yeniden yazımda başka biçimde duruyorsa sayı kaybı sayılmaz; hesap isteğinde uzunluk niyet reddi doğurmaz', async () => {
  const r = await oynat('043', 160); const R = redler(r);
  assert.ok(!R.some((x) => x.neden === 'niyet'), 'hesap isteğinde niyet reddi yok: ' + JSON.stringify(R));
  assert.ok(!R.some((x) => x.neden === 'sayi_kayip' && /1-4/.test(String(x.metin || ''))) || r.L.some((x) => x.tur === 'rev'), 'aralık kaybıysa hedefli düzeltme istenir');
});
tE('E5 K3 (kayıt 042 + 158/159) ve K5 (047 + 161): tek yuvanın haklı reddi işlemi bitirmez; reddedilen yuva için hakem gerekçesi ya da kaybolan terim adıyla TEK hedefli düzeltme istenir', async () => {
  const r3 = await oynat('042', 158, 159); const rv3 = r3.L.filter((x) => x.tur === 'rev'); assert.equal(rv3.length, 1, 'K3 hedefli'); assert.match(rv3[0].us, /passages|kaynak/i);
  const r5 = await oynat('047', 161); const rv5 = r5.L.filter((x) => x.tur === 'rev'); assert.equal(rv5.length, 1, 'K5 hedefli'); assert.match(rv5[0].us, /WUENIC/, 'kaybolan kısaltma adıyla');
  for (const r of [r3, r5]) { assert.ok(r.L.filter((x) => x.tur === 'yaz' || x.tur === 'rev').length <= 2, 'en çok iki yazım çağrısı'); assert.ok((r.j.fiziksel || 0) <= SRVF.TA2_OP_FIZ, 'işlem başına fiziksel tavan'); }
});
tE('E6 hedefli düzeltme de reddedilirse öğrenci hakkı düşmez, özgün asetat kalır (sağlayıcı yanıtı aynı hatayı yineler)', async () => {
  const r = await oynat('047', 161, null, { rev: () => yanit(sag(161)) });
  assert.ok(!r.j.slide || kabulY(r).length === 0 || r.j.hak != null);
  if (!r.j.slide) { assert.equal(r.j.durum, 'red'); assert.equal(r.j.hak, 'iade'); }
});

/* =============================== F · hedefli düzeltme · tavanlar =============================== */
test('F1 hedefli düzeltme istemi kaybolan öğeyi adıyla, hakem gerekçesini ve niyet sınırını söyler; kapsamı yalnız reddedilen ve hiç yazılmayan uygun yuvalar', () => {
  const B = { yuva: [{ i: 0, metin: 'Global DTP3 coverage was 85% in 2025 according to WUENIC estimates [1].', rol: 'madde' }, { i: 1, metin: 'MCV1 coverage stayed at 84% in 2025 [1].', rol: 'madde' }, { i: 2, metin: 'Başlık', rol: 'kart', kilit: true }] };
  const iz = [{ i: 0, neden: 'terim', metin: 'Global DTP3 coverage stood at 85% in 2025 [1].' }, { i: 1, neden: 'destek_kismi', metin: 'x', hr: 'passages give 84% for 2024' }];
  const rv = SRVF.ta2Revizyon({ slots: [{ i: 0, text: 'a' }, { i: 1, text: 'b' }] }, iz, B, ['sade'], false);
  assert.ok(rv && rv.R.has(0) && rv.R.has(1) && !rv.R.has(2)); assert.match(rv.metin, /WUENIC/); assert.match(rv.metin, /84% for 2024/); assert.match(rv.metin, /REVISION/);
});
test('F2 tavanlar: işlem başına fiziksel çağrı 4 (yazım + hakem + hedefli + hakem), bilet başına 8; kaynakta hedefli blok TEK ve rezervasyonlu (ekPay(2)), sağlayıcı çağrısı sayaçla (cagri)', () => {
  assert.equal(SRVF.TA2_OP_FIZ, 4); assert.equal(SRVF.EK_FIZIKSEL, 8);
  const b = cut(SRV, 'REBUILD 02 HEDEFLİ DÜZELTME', 'hedefliIz'); assert.ok(b.length > 0);
  const t = cut(SRV, 'async function tekAsetat', '\n}\n'); assert.equal(t.split('REBUILD 02 HEDEFLİ DÜZELTME').length, 2, 'tek hedefli blok'); assert.match(t, /await ekPay\(2\) && await cagri\(op\)/);
  assert.match(t, /if \(iz\.length >= ID_KULLANICI_N\) return bos\("sinir", \{ bekle_sn:/, 'sınır bekleme süresini söyler');
  assert.ok(!/taDurum\.kullanici\.set\(kimlik, \[\.\.\.iz, simdi\]\)/.test(t), 'sınır isteği değil sağlayıcı çağrısını sayar');
});
test('F3 kullanıcı sınırı yalnız sağlayıcıya giden istekte işler: 7 ret (model çağrısız, bilet hatası) sınırı doldurmaz', async () => {
  const kotu = { action: 'asetat_uret', v: 1, dil: 'en', s: 2, plan: { id: 'p9', baslik: 'x', mod: 'yeniden' }, kaynaklar: [], yuva: [{ i: 0, metin: 'a b c d e f g' }], bilet: 'gecersiz', butce: 2 };
  const r = await KOS.kos(Array(8).fill(kotu), {}); const S = r.R.map((x) => x.j && (x.j.red || x.j.neden || x.j.durum));
  assert.ok(!S.includes('sinir'), 'sağlayıcıya gitmeyen istek sınırı doldurmaz: ' + JSON.stringify(S));
});

/* =============================== G · istemci: değer tablosundan hesap adımları (K4) =============================== */
const HSB = cut(INK, '  /* ---------- REBUILD 01 · Strateji D (hesap)', '  var imYoIste = function (d, sid, ist)');
const AKS = INK.match(/  var akSayi = function[\s\S]*?return isFinite\(v\)[^\n]+\n/)[0];
const hsKur = (src, dil) => new Function('imYoKip', 'titleOf', 'var arr = function (x) { return Array.isArray(x) ? x : []; }; var DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 }; var H = 540; var onDil = function () { return ' + (dil === 'en') + '; };' + AKS + src + '; return { imHsTablo: imHsTablo, imHsAday: imHsAday };')(() => ({ yuva: 2 }), (s) => s.t);
const K4 = () => ({ t: 'Kurgusal Verilere Göre Adım Adım NBD Hesabı', notes: 'Bu tabloda, kullanıcı tarafından sağlanan kurgusal veriler işlenmiştir.', els: [{ type: 'h', text: 'Kurgusal Verilere Göre Adım Adım NBD Hesabı' },
  { type: 'table', table: { headers: ['Yıl', 'Net Nakit (TL)', 'İskonto Faktörü (%10)', 'Bugünkü Değer (TL)'], rows: [['0', '-500.000', '1,0000', '-500.000'], ['1', '160.000', '0,9091', '145.456'], ['2', '160.000', '0,8264', '132.224'], ['3', '160.000', '0,7513', '120.208'], ['4', '160.000', '0,6830', '109.280']] } },
  { type: 'ul', text: "Varsayımsal örnek: Başlangıç yatırımı 500.000 TL, 4 yıl boyunca yıllık net nakit girişi 160.000 TL ve iskonto oranı %10'dur [Kullanıcı Verisi].\nYıl 1-4 nakit akışlarının bugünkü değerleri formül uygulanarak tek tek hesaplanır [Kullanıcı Verisi]." }] });
test('G1 RECHECK K4 asetatı: tablo yalnız değer taşıyor (ifade yok), eski yerel motor boş döner; yeni motor satır işlemini doğrular (BD = NN × faktör, faktör = 1 ÷ 1,1^t), toplam ve NBD tablonun değerlerinden; "Yıl 1-4" aynen; girdi satırı ve tablo dokunulmaz; binlik ayırıcılar bozulmaz', () => {
  const T = hsKur(HSB, 'tr'), s = K4(); assert.equal(T.imHsAday({}, s, 'Hesap adımlarını daha anlaşılır göster'), null, 'eski yol boş');
  const A = T.imHsTablo({}, s, 'Hesap adımlarını daha anlaşılır göster'); assert.ok(Array.isArray(A) && A.length >= 2);
  const m = A[0].yuva[0].metin, L = m.split('\n');
  assert.equal(L[0], s.els[2].text.split('\n')[0], 'girdi satırı aynen');
  assert.match(L[1], /^Yıl 1-4: Bugünkü Değer = Net Nakit × İskonto Faktörü; faktör = 1 ÷ \(1 \+ 0,1\)\^t \[Kullanıcı Verisi\]$/);
  assert.match(m, /160\.000 × 0,9091 = 145\.456/); assert.match(m, /= 507\.168 TL/); assert.match(m, /NBD = 507\.168 − 500\.000 = 7\.168 TL/);
  assert.ok(!/(^|[^\d.])000 TL/.test(m), '"000 TL" bozulması yok'); assert.deepEqual(A[0].tbDokunulmaz, 1);
  assert.match(A[0].not, /507\.178,47 TL/, 'yuvarlamasız toplam (tam hassasiyet) notta'); assert.match(A[0].not, /7\.178,47 TL/); assert.ok(A[0].not.startsWith(s.notes), 'eski not korunur');
  assert.ok(A.every((a) => a.yerel === 'hesap' && a.model === 'hesap motoru'), 'yerel: hak ve model yok');
});
test('G2 tutmayan tek satır varsa adım yazılmaz (hesap düzeltilmez, uydurulmaz); hesap isteği yoksa motor çalışmaz; aralık tabloyla çelişirse dokunulmaz', () => {
  const T = hsKur(HSB, 'tr'); const s = K4(); s.els[1].table.rows[3][3] = '121.208'; assert.equal(T.imHsTablo({}, s, 'hesap adımlarını göster'), null, 'yanlış satır');
  assert.equal(T.imHsTablo({}, K4(), 'Daha akademik yaz'), null, 'hesap isteği yok');
  const s2 = K4(); s2.els[2].text = s2.els[2].text.replace('Yıl 1-4', 'Yıl 1-5'); assert.equal(T.imHsTablo({}, s2, 'hesap adımlarını göster'), null, 'aralık çelişkisi');
});
test('G3 İngilizce değer tablosu (kesir, çarpım): ondalık nokta ve binlik virgül korunur; tam hassasiyet farkı yoksa not eklenmez', () => {
  const T = hsKur(HSB, 'en'); const s = { t: 'Revenue', els: [{ type: 'h', text: 'Revenue by product' }, { type: 'table', table: { headers: ['Product', 'Units', 'Price (USD)', 'Revenue (USD)'], rows: [['A', '1,200', '2.50', '3,000'], ['B', '800', '4.00', '3,200'], ['C', '50', '10.00', '500']] } },
    { type: 'ul', text: 'Revenue is calculated for each product from its units and price.' }] };
  const A = T.imHsTablo({}, s, 'show the calculation'); assert.ok(A); const m = A[0].yuva[0].metin;
  assert.match(m, /1,200 × 2\.50 = 3,000/); assert.match(m, /Total revenue = 3,000 \+ 3,200 \+ 500 = 6,700 USD/); assert.equal(A[0].not, '');
});
test('G4 mutasyon: satır denetimi kalkınca (her işlem kabul) yanlış tabloya adım yazılırdı', () => {
  const M = hsKur(HSB.replace("if (!isFinite(v) || imHsTut(v, r[cs]) == null) return false;", 'if (!isFinite(v)) return false;'), 'tr');
  const s = K4(); s.els[1].table.rows[3][3] = '121.208'; assert.ok(M.imHsTablo({}, s, 'hesap adımlarını göster'), 'mutasyon yanlış hesaba adım yazıyor');
});

/* =============================== H · göç =============================== */
test('H1 göç 20261219: fiziksel tavan 8 (denetim kısıtı, ayır/çağrı RPC), sunum_ek_al tavanı bildirir (eski depo 4 kalır: sunucu tavan bildirilmeyince 4 kullanır), 20261215 değişmedi', () => {
  const g = readSource('supabase/migrations/20261219_sunum_ek_fiziksel.sql');
  assert.match(g, /fiziksel <= 8/); assert.match(g, /'tavan', 8/); assert.ok((g.match(/b\.fiziksel < 8/g) || []).length >= 2);
  assert.match(SRV, /Number\(j\.tavan\) >= EK_FIZIKSEL \? EK_FIZIKSEL : 4/);
});

summary();
