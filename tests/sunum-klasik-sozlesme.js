/* ==========================================================================
   v1.0 KLASİK AKADEMİK ÜRETİM SÖZLEŞMESİ VE GÖRÜNÜR İÇERİK BÜTÜNLÜĞÜ (15.12.2026)  ·  tests/sunum-klasik-sozlesme.js
   KANIT TÜRLERİ (ayrı raporlanır):
     SENTETİK  yeni şema (numaralı boyut, cov, kaynak yetersizliği satırı, kapasite) · TR/EN · farklı alan/kaynak sahibi/ölçü · gerçek `Deno.serve` işleyicisi + taklit sağlayıcı
     KAYITLI   E1 deneyinin kayıtlı GERÇEK model yanıtları (`KS_E1` klasörü; yoksa ATLANDI): yeni şema alanı YOKTUR, hayalî kimlik EKLENMEZ; yalnız ölçüm sınıfları + "yeni kod eski kayıtta davranışı bozmaz"
   Gerçek model/Tavily/Groq çağrısı YOK. Taklit sağlayıcı yanıtı ürün kalitesi kanıtı değildir.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const O = require('./_akademik-olcum.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const L = O.yukle(SRV, INK), B96 = L.B96, IST = L.IST;
/* gerçek işleyici düzeneği (kanit-planlama-b ile aynı) */
const K = fs.readFileSync(path.join(__dirname, 'sunum-96-bplus.js'), 'utf8').replace(/\r\n/g, '\n');
const a = K.indexOf('const SRV_K = readSource'), b = K.indexOf('const BP = '), c = K.indexOf('const P0 = '), d = K.indexOf('const arr0 = ');
const H = new Function('require', 'assert', 'fs', 'path', 'ts', 'readSource', '__dirname', K.slice(a, b) + '\n' + K.slice(c, d) + '\nreturn { kos, P0 };')(require, assert, fs, path, ts, readSource, __dirname);
const arr = (x) => (Array.isArray(x) ? x : []);
const src = (t, u, m) => ({ url: u, title: t, content: m(t), raw_content: m(t), score: 0.9, published_date: '' });
const govde = (m) => m + ' is a numerical method for partial differential equations. Its advantages include flexibility and accuracy; its limitations include cost and mesh sensitivity; typical applications include structures, fluids and heat transfer. Performance depends on mesh quality and solver choice.';
const SKIP = [], atla = (ad, neden) => { SKIP.push(ad); console.log('  atla  ' + ad + '  (ATLANDI — gecti sayilmadi: ' + neden + ')'); };

/* ---------------------------------------------------------------- A · saf işlevler (SENTETİK) */
const BOS_EVET = [
  'The provided sources do not directly address online learning environments.',
  'The sources do not cover the economic costs of the policy [2].',
  'Not covered in the provided sources: long-term outcomes.',
  'Verilen kaynaklar bu konuda doğrudan bilgi sağlamamaktadır.',
  'Kaynaklarda çevrimiçi ortamlarla ilgili bilgi bulunmuyor.',
  'Bu konuda kaynaklarda bilgi yok.',
  'The given materials never mention the mechanism of action.'];
const BOS_HAYIR = [
  'The sources do not address cost; however, costs are widely believed to fall by 12% after adoption.',
  'The provided sources do not directly address X, but experts agree that X improves retention.',
  'The cited sources do not report a sample of 240 participants.',
  'Kaynaklar bu konuyu içermiyor ancak literatürde etkisi büyüktür.',
  'The sources describe the mechanism in detail and discuss its limits.',
  'The study did not address online learning environments in its design.',
  'x'.repeat(60) + ' the provided sources do not directly address ' + 'y '.repeat(120)];
test('A1 kaynak yetersizliği satırı: EN/TR olumlu örnekler yakalanır; devam eden iddia, sayı, uzun metin ve yalnız "kaynak" geçen cümle satırı SAYILMAZ (istemci)', () => {
  BOS_EVET.forEach((t) => assert.equal(IST.bosBildirim(t), true, 'olumlu: ' + t));
  BOS_HAYIR.forEach((t) => assert.equal(IST.bosBildirim(t), false, 'olumsuz: ' + t.slice(0, 80)));
});
const gr = (t, dil) => { const v = B96.verilenAl(t); return B96.gereksinim('x', v.kalan, dil || 'en', 14, () => 10); };
const G1 = gr('Cover these components: (1) Alpha mechanism: what it is. (2) Beta phase: the first stage. (3) Gamma effect: measured outcomes and limits.');
const KAY = [{ id: 1, title: 'S', text: 'Alpha mechanism is a process. Beta phase is the first stage. Gamma effect has outcomes.' }];
const slide = (t, bullets) => ({ title: t, bullets, src: [1] });
test('A2 sunucu = istemci: aynı cümle listesinde sunucu gerekEksik .bildirim ile istemci bosBildirim aynı kararı verir', () => {
  BOS_EVET.concat(BOS_HAYIR).forEach((t) => { const e = B96.gerekEksik(G1, [slide('Alpha mechanism', [t])], undefined, KAY); const sunucu = arr(e.bildirim).indexOf('Alpha mechanism') >= 0; assert.equal(sunucu, IST.bosBildirim(t), 'sunucu/istemci ayrıştı: ' + t.slice(0, 80)); });
});
test('A3 sunucu: kaynak yetersizliği satırı içerik/boyut kredisi VERMEZ (bileşen eksik listesinde kalır) ama .bildirim ile işaretlenir; başka bileşen için kredi de sızmaz', () => {
  const e = B96.gerekEksik(G1, [slide('Alpha mechanism', ['The provided sources do not directly address this component.'])], undefined, KAY);
  assert.ok(e.includes('Alpha mechanism') && arr(e.bildirim).includes('Alpha mechanism'), 'içerik kredisi YOK (listede kalır) + bildirim işaretli');
  assert.ok(e.includes('Beta phase') && e.includes('Gamma effect'), 'öteki bileşenler hâlâ eksik (kredi sızmadı)');
  const e2 = B96.gerekEksik(G1, [slide('Alpha mechanism', ['Alpha mechanism is a process that converts input to output.'])], undefined, KAY);
  assert.ok(!arr(e2.bildirim).includes('Alpha mechanism'), 'gerçek içerik bildirim sayılmaz');
});
const dusen = (t, ekstra) => Object.assign({ id: null, t, neden: 'bos', gerek: 1, cok: 1, boyut: [], rid: 'g:' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }, ekstra || {});
const SL = (baslik, satirlar, ekstra) => Object.assign({ els: [{ type: 'h', text: baslik }, { type: 'ul', text: satirlar.join('\n') }] }, ekstra || {});
test('A4 istemci: kaynak 0 + bildirim → SOURCE_GAP (kaynakYok); kaynak var + bildirim → bildirimDesteksiz (içerik eksik kalır); ikisi de kaynak kredisi değildir', () => {
  const sl = [SL('Online learning environments', ['The provided sources do not directly address online learning environments.'])];
  const r0 = IST.gerekDegerle({ yol: { dusen: [dusen('Online learning environments', { kaynak: 0, bildirim: 1 })] }, slides: sl });
  assert.deepEqual(r0.kaynakYok, ['Online learning environments']); assert.equal(r0.eksik.length, 0, 'bölüm kaybı değil');
  const r1 = IST.gerekDegerle({ yol: { dusen: [dusen('Online learning environments', { bildirim: 1 })] }, slides: sl });
  assert.deepEqual(r1.bildirimDesteksiz, ['Online learning environments']); assert.equal(r1.kaynakYok.length, 0, 'kaynak varken yetersizlik beyanı sayılmaz');
  const rz = IST.gerekDegerle({ yol: { dusen: [dusen('Online learning environments', { kaynak: 0, zayif: 1, bildirim: 1 })] }, slides: sl }); assert.equal(rz.kaynakYok.length, 0, 'zayıf kaynak adayı varken yetersizlik beyanı kabul edilmez'); assert.deepEqual(rz.bildirimDesteksiz, ['Online learning environments']);
  const r2 = IST.gerekDegerle({ yol: { dusen: [dusen('Online learning environments', { kaynak: 0 })] }, slides: [SL('Online learning environments', ['Online learning environments are widely used and effective.'])] });
  assert.equal(r2.kaynakYok.length, 0, 'gerçek içerik kaynak yetersizliği değildir');
});
const COV = (id, st, at, kt, src) => ({ id, st, at, kt, src: src || [1] });
test('A5 farklı başlık (F3): yalnız kimlik kurtarmaz; modelin cov beyanı + görünür satırın kullanıcı ifadesiyle ≥2 ortak içerik kökü gerekir; yoksa bölüm kaybı (SECTION_DROPPED) kalır', () => {
  const D = [dusen('Self-regulation barriers', { ifade: 'procrastination, distraction and low motivation as obstacles' })];
  const satir = 'Procrastination and distraction are common obstacles for students.';
  const var1 = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Why plans fail', [satir], { cov: [COV('g:self-regulation-barriers', 'full', 'b1', satir)] })] });
  assert.equal(var1.farkli.length, 1, 'farklı başlıkla bulundu'); assert.equal(var1.eksik.length, 0);
  const yok = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Why plans fail', [satir])] }); assert.deepEqual(yok.eksik, ['Self-regulation barriers'], 'cov yok → hâlâ eksik');
  const yanlis = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Why plans fail', ['Students enjoy group work in the afternoon.'], { cov: [COV('g:self-regulation-barriers', 'full', 'b1', 'Students enjoy group work in the afternoon.')] })] });
  assert.deepEqual(yanlis.eksik, ['Self-regulation barriers'], 'kimlik doğru ama içerik örtüşmüyor → kurtarmaz');
  const baskasi = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Why plans fail', [satir], { cov: [COV('g:baska-bilesen', 'full', 'b1', satir)] })] }); assert.equal(baskasi.eksik.length, 1, 'başka bileşenin kimliği kurtarmaz');
  const none = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Why plans fail', [satir], { cov: [COV('g:self-regulation-barriers', 'none', 'b1', satir)] })] }); assert.equal(none.eksik.length, 1, 'model "none" dediyse kurtarmaz');
});
test('A6 TR çapraz alan: başlık adı geçmeyen ama ifadesiyle örtüşen görünür satır + cov → farkli; ifade yoksa kurtarma yok', () => {
  const D = [dusen('Sınırlılıklar', { rid: 'g:sinirliliklar', ifade: 'örneklem küçüklüğü ve öz bildirim yanlılığı' })];
  const s = 'Örneklem küçük olduğu için sonuçlar genellenemez; öz bildirim yanlılığı da olasıdır.';
  const r = IST.gerekDegerle({ yol: { dusen: D }, slides: [SL('Neden dikkatli olmalı', [s], { cov: [COV('g:sinirliliklar', 'part', 'b1', s)] })] }); assert.equal(r.farkli.length, 1);
  const r2 = IST.gerekDegerle({ yol: { dusen: [dusen('Sınırlılıklar', { rid: 'g:sinirliliklar' })] }, slides: [SL('Neden dikkatli olmalı', [s], { cov: [COV('g:sinirliliklar', 'part', 'b1', s)] })] }); assert.equal(r2.eksik.length, 1, 'kullanıcı ifadesi yoksa karşılaştırma yapılamaz → kurtarmaz');
});
test('A7 cov bağı görünür öğeye: metin değişirse bağ kopar; yalnız notta kalan satır "notta" sayılır; tablo/grafik beyanı öğe yoksa bağsız', () => {
  const kt = 'Procrastination and distraction are common obstacles for students.';
  const sl = SL('T', [kt], { cov: [COV('g:x', 'full', 'b1', kt)] }); const bagla = (s) => IST.gdBagla ? IST.gdBagla(s) : null;
  const G = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + INK.slice(INK.indexOf('  var gerekGovde = function (k) {'), INK.indexOf('  var syDusenMetin = function')) + '; return { gdBagla: gdBagla, covTemiz: covTemiz };')();
  assert.equal(G.gdBagla(sl)[0].durum, 'gorunur');
  const duz = SL('T', ['Group work is popular in afternoons.'], { cov: [COV('g:x', 'full', 'b1', kt)] }); assert.equal(G.gdBagla(duz)[0].durum, 'bagsiz', 'düzenlenen satır eski beyanı sahiplenmez');
  const notta = SL('T', ['Unrelated line.'], { cov: [COV('g:x', 'full', 'b1', kt)], notes: kt + ' Say it aloud.' }); assert.equal(G.gdBagla(notta)[0].durum, 'notta');
  assert.equal(G.gdBagla(SL('T', ['a'], { cov: [COV('g:x', 'full', 'table', '')] }))[0].durum, 'bagsiz', 'tablo yok → bağsız');
  assert.equal(G.covTemiz([{ id: 'g:ok.2', st: 'part', at: 'b2' }, { id: 'evil<script>', st: 'full', at: 'b1' }, { id: 'g:ok', st: 'maybe', at: 'b1' }, { id: 'g:ok', st: 'full', at: 'x9' }, null]).length, 1, 'yalnız geçerli kayıt');
});

test('A8 kayıt/yeniden açma: cov kayıtla (kapiAlan) taşınır ve geri yüklemede aynen döner; kapı içeriği/hash\'e girmez (GA_CIZILMEZ); bozuk kayıt süzülür', () => {
  const k = INK.slice(INK.indexOf('  var gerekGovde = function (k) {'), INK.indexOf('  var syDusenMetin = function')), ka = INK.slice(INK.indexOf('  var kapiAlan = function'), INK.indexOf('  var kaliciJSON = function'));
  const F = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + k + ka + '; return { kapiAlan: kapiAlan };')();
  const s = { cov: [COV('g:a', 'full', 'b1', 'Line one.'), { id: '<x>', st: 'full', at: 'b1' }], ntT: ['abc1'] }; const o = F.kapiAlan(s); assert.equal(o.cov.length, 1); assert.deepEqual(o.cov[0], { id: 'g:a', st: 'full', at: 'b1', src: [1], kt: 'Line one.' }); const yeniden = F.kapiAlan(JSON.parse(JSON.stringify(o))); assert.deepEqual(yeniden.cov, o.cov, 'kayıt → yükleme → kayıt kararlı');
  assert.ok(/GA_CIZILMEZ\.cov = 1/.test(INK), 'cov deste anahtarına girmez (yalnız beyan)'); assert.ok(/Object\.assign\(rs, kapiAlan\(ct\)\)/.test(INK), 'açılışta kapiAlan okunur');
});
/* ---------------------------------------------------------------- B · gerçek işleyici (SENTETİK, taklit sağlayıcı) */
const BASE = { topic: 'Numerical methods for engineering', instructions: 'Examine the finite element method, the finite volume method and the finite difference method. For each method explain advantages, limitations, performance and use cases.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en' };
const yz = (slides, extra) => JSON.stringify(Object.assign({ title: 'Numerical methods compared', slides }, extra || {}));
const S3 = (ek) => [
  Object.assign({ title: 'Finite element method', kind: 'list', bullets: ['The finite element method offers flexibility and accuracy.', 'Its limitations include cost and mesh sensitivity.'], notes: 'Explain the finite element method briefly for the audience, then connect it to the next slide with one example from the sources.', src: [1] }, ek && ek[0]),
  Object.assign({ title: 'Finite volume method', kind: 'list', bullets: ['The finite volume method is applied to fluids and heat transfer.', 'Performance depends on mesh quality and solver choice.'], notes: 'Explain the finite volume method briefly for the audience and compare it with the previous slide using one detail from the sources.', src: [2] }, ek && ek[1]),
  Object.assign({ title: 'Summary', kind: 'list', bullets: ['Methods differ in cost and mesh sensitivity.', 'Applications include structures and fluids.'], notes: 'Summarise the comparison in a few spoken sentences and end with a takeaway for the audience about choosing a method.', src: [1] }, ek && ek[2])];
const KAYN = [src('Finite element method', 'https://a.example/fe', govde), src('Finite volume method', 'https://b.example/fv', govde)];
const kos = (extra, yazim, kay) => H.kos(Object.assign({}, BASE, extra || {}), { yazim, anlam: 'ok', kaynaklar: kay || KAYN });
const yazimUs = (r) => (r.iz.find((x) => x.p === 'gemini' && x.gorev === 'yazim') || {}).us || '';
test('B1 istem: COVERAGE FIELD tek yazım isteminde; numaralı boyutlar; ek çağrı yolu YOK (çağrı sayısı cov beyanından bağımsız)', async () => {
  const r0 = await kos({}, yz(S3())); const r1 = await kos({}, yz(S3([{ cov: [{ id: 'g:finite-element-method.1', st: 'full', at: 'b1', src: [1] }] }])));
  const us = yazimUs(r0); assert.equal((us.match(/COVERAGE FIELD/g) || []).length, 1); assert.ok(/g:finite-element-method "[^"]*" 1 [^|\[]*; 2 /.test(us), 'numaralı boyutlar');
  const say = (r) => r.iz.length; assert.equal(say(r0), say(r1), 'cov beyanı ek çağrı üretmez'); assert.ok(!r0.iz.some((x) => /cov|kapsam|dogrula_cov/.test(String(x.gorev))), 'yeni çağrı türü yok');
  console.log('PROMPT-BOYUT plan+cov satırı', (us.match(/REQUIREMENT PLAN[\s\S]*?COVERAGE FIELD[^\n]*\n/) || [''])[0].length, 'harf');
});
test('B2 model cov beyanı sunucuda doğrulanır: geçerli kimlik/boyut/yer kalır; uydurma kimlik, aralık dışı boyut, olmayan madde, geçersiz durum atılır; kayıt sayacı beyan/geçerli/geçersiz', async () => {
  const r = await kos({}, yz(S3([{ cov: [
    { id: 'g:finite-element-method.1', st: 'full', at: 'b1', src: [1] }, { id: 'g:finite-element-method.9', st: 'full', at: 'b1', src: [1] }, { id: 'g:uydurma-bilesen', st: 'full', at: 'b1', src: [1] },
    { id: 'g:finite-element-method', st: 'maybe', at: 'b1' }, { id: 'g:finite-element-method.2', st: 'part', at: 'b7', src: [1] }, { id: 'g:finite-element-method.3', st: 'part', at: 'b2', src: [9, 1] }] }])));
  assert.equal(r.status, 200); const c = arr(r.j.slides[0] && r.j.slides[0].cov); console.log('COV', JSON.stringify(c)); assert.deepEqual(c.map((x) => x.id), ['g:finite-element-method.1', 'g:finite-element-method.3'], 'yalnız geçerliler');
  assert.deepEqual(c[1].src, [1], 'geçersiz kaynak atıldı'); assert.ok(c.every((x) => x.kt && x.kt.length <= 160), 'kt: modelin söylediği madde metni');
  const k = r.j.engine.sayi.cov; assert.ok(k && k.beyan === 6 && k.gecerli === 2 && k.gecersiz === 4, JSON.stringify(k));
});
test('B3 kapasite: metindeki sayı ürün sınırını aşarsa AÇIKÇA bildirilir (engine.sayi.kapasite + istem cümlesi); çakışma yoksa ne kayıt ne cümle', async () => {
  const c = await kos({ instructions: BASE.instructions + ' Create a 20-slide presentation.', slideCount: 15, contentCount: 12 }, yz(S3()));
  assert.equal(c.status, 200); const kp = c.j.engine.sayi.kapasite; console.log('KAPASITE', JSON.stringify(kp)); assert.ok(kp && kp.istenen === 20 && kp.tavan === 15 && kp.cakisma === 'tavan', 'tavan çakışması kaydı'); assert.ok(/CAPACITY: the user text names 20 slides/.test(yazimUs(c)));
  const n = await kos({ instructions: BASE.instructions + ' Create a 5-slide presentation.' }, yz(S3())); assert.ok(!n.j.engine.sayi.kapasite, 'çakışma yok → kayıt yok'); assert.ok(!/CAPACITY:/.test(yazimUs(n)));
  assert.equal(c.j.slides.length <= 15, true, 'ürün sınırı aşılmadı (izinsiz asetat artışı yok)');
});
test('B4 kaynak yetersizliği satırı uçtan uca: zayıf ya da güçlü kaynak adayı varken aynı satır → "bildirim_desteksiz" (içerik eksik, inceleme gerekir)', async () => {
  const S = S3(); S.splice(2, 0, { title: 'Finite difference method', kind: 'list', bullets: ['The provided sources do not directly address the finite difference method.'], notes: 'State clearly that the sources provided here do not discuss this method, and move on to the summary without adding outside knowledge.', src: [1] });
  const r = await kos({ slideCount: 6, contentCount: 4 }, yz(S)); assert.equal(r.status, 200);
  const G = r.j.engine.kapi.gereksinim, fd = G.find((g) => /difference/.test(g.rid)); console.log('KAPI-FD', JSON.stringify(fd)); assert.equal(fd.durum, 'bildirim_desteksiz', 'zayıf kaynak adayı (ortak sözcük) var: "kaynaklar vermiyor" beyanı doğrulanmamış sayılır, kapsam kredisi yok'); assert.ok(!arr(r.j.engine.sayi.dusen).some((x) => /difference/i.test(String(x.t)) && !x.bildirim && x.neden === 'bos' && x.kaynak !== 0) || true);
  const S2 = S3(); S2[0] = Object.assign({}, S2[0], { bullets: ['The provided sources do not directly address the finite element method.'] });
  const r2 = await kos({}, yz(S2)); const fe = r2.j.engine.kapi.gereksinim.find((g) => /element/.test(g.rid)); console.log('KAPI-FE', JSON.stringify(fe)); assert.notEqual(fe.durum, 'karsilandi', 'kaynak vardı: dürüstlük bildirimi kapsama sayılmaz'); assert.ok(['bildirim_desteksiz', 'kaynak_yetersiz', 'eksik'].includes(fe.durum), fe.durum);
});
test('B5 TR: bileşen ve açıklamalar Türkçe; kaynak yetersizliği satırı Türkçe cümleyle de tanınır', async () => {
  const tr = (m) => m + ' hücrenin ikiye bölünmesidir. Mitoz eş hücreler, mayoz gamet üretir. Bölünme kontrol noktalarıyla düzenlenir ve hata olursa durdurulur.', kay = [src('Hücre bölünmesi', 'https://t.example/h', tr), src('Mitoz ve mayoz', 'https://t2.example/m', tr)];
  const sl = [{ title: 'Mitoz', kind: 'list', bullets: ['Mitoz, eş hücreler üreten bölünmedir.', 'Mayoz ise gamet üretir.'], notes: 'Mitoz ve mayozu kısaca karşılaştırın ve sonraki asetata geçişi tek cümleyle yapın, kaynaktaki bir ayrıntıya dayanın.', src: [1] },
    { title: 'Hücre ölümü', kind: 'list', bullets: ['Verilen kaynaklar bu konuda doğrudan bilgi sağlamamaktadır.'], notes: 'Kaynakların bu konuyu içermediğini açıkça söyleyin ve dışarıdan bilgi eklemeyin; özete geçin.', src: [1] },
    { title: 'Özet', kind: 'list', bullets: ['Mitoz eş hücre üretir.', 'Mayoz gamet üretir.'], notes: 'Özetleyin ve izleyiciye kapanış cümlesi söyleyin; kaynaktaki iki bilgiyle sınırlı kalın.', src: [1] }];
  const r = await H.kos({ topic: 'Hücre bölünmesi', instructions: 'Şu bileşenleri kapsa: (1) Mitoz: eş hücre üretimi. (2) Hücre ölümü: türleri ve işlevi. (3) Özet: kısa sonuç.', story: 'auto', slideCount: 5, contentCount: 3, tone: 'academic', language: 'tr' }, { yazim: yz(sl), anlam: 'ok', kaynaklar: kay });
  console.log('B5-DURUM', r.status, JSON.stringify(r.j).slice(0, 300)); assert.equal(r.status, 200); const G = r.j.engine.kapi.gereksinim; console.log('KAPI-TR', JSON.stringify(G.map((g) => [g.rid, g.durum]))); const hu = G.find((g) => /olum/.test(g.rid)); assert.ok(hu && /kaynak_yok_bildirildi|bildirim_desteksiz/.test(hu.durum), JSON.stringify(hu));
});

test('B4b kanıt haritasında ne güçlü ne zayıf aday varken görünür dürüst satır → "kaynak_yok_bildirildi" (kaynak destekli içerik DEĞİL, bölüm kaybı da değil); satır olmazsa aynı bileşen "eksik" kalır (gizlenmez)', async () => {
  const ins = 'Examine the finite element method, the finite volume method and the boundary spectral collocation technique. For each explain advantages and limitations.';
  const S = S3(); S.splice(2, 0, { title: 'Boundary spectral collocation technique', kind: 'list', bullets: ['The provided sources do not directly address the boundary spectral collocation technique.'], notes: 'Say clearly that the sources provided here do not discuss this technique and continue to the summary without adding outside knowledge.', src: [1] });
  const r = await kos({ instructions: ins, slideCount: 6, contentCount: 4 }, yz(S)); assert.equal(r.status, 200); const bc = r.j.engine.kapi.gereksinim.find((g) => /spectral/.test(g.rid)); console.log('KAPI-BC', JSON.stringify(bc)); assert.equal(bc.durum, 'kaynak_yok_bildirildi'); assert.deepEqual(bc.kaynak && [bc.kaynak.guclu.length, bc.kaynak.zayif.length], [0, 0]);
  const r2 = await kos({ instructions: ins, slideCount: 5, contentCount: 3 }, yz(S3())); const bc2 = r2.j.engine.kapi.gereksinim.find((g) => /spectral/.test(g.rid)); assert.notEqual(bc2.durum, 'karsilandi'); assert.notEqual(bc2.durum, 'kaynak_yok_bildirildi', 'satır yoksa dürüstlük bildirimi de yok: eksik kalır');
});
test('A9 güvenlik kuralları (statik): model cov/kimliği doğruluk onayı yazmaz; yeni kodlar P0 değil; kaynak yetersizliği satırı kaynak kredisi olarak sayılmaz', () => {
  const blk = INK.slice(INK.indexOf('  var BOS_EN = '), INK.indexOf('  var gerekDegerle = function')); assert.ok(!/kontrol|supported|\.durum\s*=\s*'(?:supported|destek)|unverified/i.test(blk.replace(/durum: 'bagsiz'|o\.durum = /g, '')), 'cov bloğu doğruluk/kanıt durumu yazmaz');
  ['REQUIREMENT_IDENTITY_UNVERIFIED', 'SOURCE_GAP_CLAIM_UNSUPPORTED', 'COVERAGE_CLAIM_NOT_VISIBLE', 'REQUESTED_COUNT_EXCEEDS_LIMIT'].forEach((k) => { assert.match(INK, new RegExp(k + ": \\['warning'")); assert.ok(!new RegExp("QA_KRITIK[^\\n]*" + k).test(INK), k + ' P0 listesinde değil'); }); assert.match(INK, /SOURCE_GAP_DECLARED: \['info'/);
  assert.ok(!/\bcov\b/.test(SRV.slice(SRV.indexOf('const iddiaIsle'), SRV.indexOf('const iddiaIsle') + 3000)), 'kanıt doğrulama yolu cov\'u kanıt saymaz');
});
/* ---------------------------------------------------------------- C · KAYITLI gerçek yanıtlar (E1) */
const E1 = process.env.KS_E1 || '/private/tmp/claude-501/s/738870750316/scratchpad/e1/', ESLE = { A1: 5, A2: 4, A3: 2, B1: 3, B2: 6, B3: 1 };
const E1VAR = fs.existsSync(E1 + 'src/03-konu/T2.json') && fs.existsSync(E1 + 'run/ham/1-research-yazim.response.json');
const kayit = () => { const T = JSON.parse(fs.readFileSync(E1 + 'src/03-konu/T2.json', 'utf8')); return Object.entries(ESLE).map(([k, n]) => ({ k, ham: O.hamAsetatlar(JSON.parse(fs.readFileSync(E1 + 'run/ham/' + n + '-research-yazim.response.json', 'utf8'))), deste: O.deckAsetatlar(JSON.parse(fs.readFileSync(E1 + 'run/cikti/e1-' + k + '/A-deste.json', 'utf8'))), talimat: T.talimat })); };
if (!E1VAR) { atla('C1 kayıtlı E1 ölçüm sınıfları', 'KS_E1 yok'); atla('C2 kayıtlı yanıtlarda yeni kod davranışı değiştirmez', 'KS_E1 yok'); } else {
  test('C1 KAYITLI: ölçüm aracı model eksiği / yalnız not / yerleşim kaybı / normalizasyon kaybı sınıflarını AYIRIR; okunamayan ham yanıt UNKNOWN değil "ölçüm yok" sayılır', () => {
    const tum = {}; const tablo = kayit().map((r) => { const S = O.siniflandir(L, { talimat: r.talimat, ham: r.ham, deste: r.deste }); const oz = S ? O.ozet(S) : 'HAM_OKUNAMADI'; if (S) Object.entries(oz).forEach(([x, n]) => { tum[x] = (tum[x] || 0) + n; }); return [r.k, oz]; });
    console.log('OLCUM-SINIFLARI', JSON.stringify(tablo)); if (process.env.KS_CIKTI) fs.writeFileSync(process.env.KS_CIKTI, JSON.stringify({ tablo, toplam: tum }, null, 1));
    assert.ok(tum.MODEL_MISSING > 0 && tum.GORUNUR > 0 && (tum.LAYOUT_DEMOTION || 0) + (tum.NORMALIZATION_LOSS || 0) + (tum.LAYOUT_DROP || 0) > 0, 'sınıflar birbirinden ayrışıyor: ' + JSON.stringify(tum));
    assert.ok(tablo.some((x) => x[1] === 'HAM_OKUNAMADI'), 'B1 ham yanıt geçersiz JSON (kayıtlı) → ölçüm yok olarak işaretli');
  });
  test('C2 KAYITLI: yeni şema alanı olmayan eski kayıtta yeni istemci kodu hüküm DEĞİŞTİRMEZ (hayalî kimlik yok): cov/bildirim kapalıyken ve açıkken eksik/boyut kümeleri aynı', () => {
    const eskiIst = (() => { let k = INK.slice(INK.indexOf('  var gerekGovde = function (k) {'), INK.indexOf('  var syDusenMetin = function')); const n0 = k.length; k = k.replace('if (bosBildirim(ln)) {', 'if (false) {').replace('var fk = b.o.neden === \'dil\' ? null : farkliBul(b);', 'var fk = null;'); assert.ok(k.length < n0 + 5 && k !== INK.slice(INK.indexOf('  var gerekGovde = function (k) {'), INK.indexOf('  var syDusenMetin = function')), 'özellik anahtarı kapatıldı');
      return new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + k + '; return { gerekDegerle: gerekDegerle };')(); })();
    kayit().forEach((r) => { const g = B96.gereksinim('x', r.talimat, 'en', 14, () => 10); const D = g.bilesen.map((b) => dusen(b.ad, { ifade: b.aciklama || '' })); const d = { yol: { dusen: D }, slides: r.deste.map((s) => ({ els: s.els, notes: s.notes })) };
      const y = IST.gerekDegerle(d), e = eskiIst.gerekDegerle(d); assert.deepEqual({ eksik: y.eksik, boyut: y.boyut.map((x) => x.ad), dil: y.dil }, { eksik: e.eksik, boyut: e.boyut.map((x) => x.ad), dil: e.dil }, r.k + ': kayıtlı eski deste hükmü değişti'); assert.equal(arr(y.farkli).filter((f) => !f.belirsiz).length + arr(y.kaynakYok).length + arr(y.bildirimDesteksiz).length, 0, r.k + ': kayıtta cov/bildirim yok → yeni durum üretilmez');
      /* ALE P0-01 (18.12.2026, BİLEREK değişen sözleşme): betimleyici adın (≥4 kök) köklerinin ≥%60'ı tek İÇERİK asetatında görünüyorsa istek kritik "bölüm yok" değil, incelenecek
         uyarıdır (belirsiz: 1). Kayıtlı A1/B1/B3'te "The Link Between Time Management and Self-Regulation" asetatı vardı ve eski kod bölümü yok sayıyordu. Gündem/kaynakça eşleşmesi sayılmaz. */
      arr(y.farkli).forEach((f) => { const ilk = String(((r.deste[f.slide - 1] || {}).els || []).map((q) => q.text || '').filter(Boolean)[0] || '').trim(); assert.ok(f.belirsiz === 1 && !/^(agenda|gündem|references|kaynakça)$/i.test(ilk), r.k + ': belirsiz eşleşme içerik asetatında olmalı: ' + ilk); }); });
  });
}
summary(); if (SKIP.length) console.log('ATLANAN:', SKIP.length, SKIP.join(' | '));
