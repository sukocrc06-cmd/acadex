'use strict';
/* V1 RELEASE SAFETY FREEZE (24.12.2026) · kapsam kilitleri. Bu test YAYIN dosyalarını olduğu gibi (V1: kapalı) okur: V1_KAPALI_KALSIN=1 (tests/_ts-extract.js'in V1 sabit açma yaması devre dışı).
   Ağ yok: sağlayıcılar taklit (tests/_ar-kos.js gerçek işleyici düzeneği).
   K1 sabitler kapalı + derleme kimliği eşit · K2 dört model düzenleme eylemi ortam değişkeni/ayar ne olursa olsun 403 + durum "kapali", sağlayıcı 0 · K3 misafir/oturumsuz de sağlayıcıya ulaşmaz ·
   K4 ilk üretim eylemi ve hak defteri ana kapıdan etkilenmez · K5 generate-slide-content kapsam dışı eylemler (marker olsa da) 403, işaretli enrich kapıdan geçer · K6 ad-yokluğu kesin kritik değil, eski davranış sabit açılınca döner ·
   K7 kanıt dili "kaynak metniyle uyumlu" (gerçek doğruluk iddiası değil) + açıklama cümlesi · K8 eski editör: son değişiklik kaydı (pagehide + debounce) kaynakta */
process.env.V1_KAPALI_KALSIN = '1';
const assert = require('assert'), path = require('path'), fs = require('fs');
global.fetch = () => { throw new Error('AG_KAPALI'); };
const { kos, G, gm, gq, YAZAR } = require(path.join(__dirname, '_ar-kos.js'));
const { readSource } = require('./_ts-extract.js');
let gec = 0, kal = 0; const test = async (ad, f) => { try { await f(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).split('\n')[0]); } };
const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js'), GSC = readSource('supabase/functions/generate-slide-content/index.ts'), ESKI = readSource('acadex-sunum.html');
const sifir = (r) => assert.deepEqual([r.say.gYaz, r.say.gDiger, r.say.qYaz, r.say.qPlan, r.gonder.length], [0, 0, 0, 0, 0], 'sağlayıcı çağrısı olmamalı: ' + JSON.stringify(r.say));
const GOV = {
  toplu_onar: { action: 'toplu_onar', v: 1, isler: [{ action: 'icerik_onar', v: 1, hedef: 1, parca: 1, ozet: 'x', metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' }] },
  asetat_uret: { action: 'asetat_uret', v: 1, s: 2, bilet: 'yok', plan: { id: 'p2', baslik: 'x' } },
  icerik_onar: { action: 'icerik_onar', v: 1, hedef: 1, parca: 1, metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' },
  sohbet_duzenle: { action: 'sohbet_duzenle', v: 1, istek: 'kısalt', dil: 'tr', hedefler: [] },
};
(async () => {
  await test('K1 sabitler: sunucu V1_MODEL_DUZENLEME_ACIK=false, istemci ACADIA_SURUM_KAPSAMI.model=false, BOLUM_ADI_KESIN=false; derleme kimliği iki yanda eşit', () => {
    assert.match(SRV, /const V1_MODEL_DUZENLEME_ACIK = false/); assert.match(INK, /var ACADIA_SURUM_KAPSAMI = \{ model: false \};/); assert.match(INK, /var BOLUM_ADI_KESIN = false;/);
    const s = SRV.match(/const SUNUM_DERLEME = "([^"]+)"/)[1], i = INK.match(/var ISTEMCI_DERLEME = '([^']+)'/)[1]; assert.equal(s, i); assert.equal(s, '96-v1'); });
  for (const [ad, g] of Object.entries(GOV)) await test('K2 ' + ad + ': ortam kilidi açık yazılsa bile 403 + "kapali"; sağlayıcı/kullanıcı hakkı 0', async () => {
    for (const env of [{}, { SUNUM_TOPLU_ONARIM: 'acik', SUNUM_TEK_ASETAT: 'acik' }, { SUNUM_TOPLU_ONARIM: '', SUNUM_TEK_ASETAT: '' }]) {
      const r = await kos(g, { env }); assert.equal(r.status, 403, JSON.stringify(r.j).slice(0, 160)); assert.equal(r.j && r.j.durum, 'kapali'); sifir(r); } });
  await test('K3 oturumsuz doğrudan istek dört eylemde de sağlayıcıya ulaşmaz', async () => { for (const g of Object.values(GOV)) { const r = await kos(g, { oturumsuz: true }); assert.ok(r.status === 401 || r.status === 403, 'durum ' + r.status); sifir(r); } });
  await test('K4 ilk üretim (research) kapıdan etkilenmez: yazım çalışır ve sağlayıcıya gider; hak defteri (ek_yenile) ana kapıda kapanmaz', async () => {
    const r = await kos(G(), { gemini: () => gm(JSON.stringify(YAZAR)), groq: () => gq(JSON.stringify(YAZAR)) }); assert.equal(r.status, 200); assert.ok(r.j && (r.j.slides || r.j.title), 'üretim yanıtı yok: ' + JSON.stringify(r.j).slice(0, 160));
    const h = await kos({ action: 'ek_yenile', sunum: '00000000-0000-4000-8000-000000000000' }, {}); assert.ok(!(h.status === 403 && h.j && h.j.durum === 'kapali' && h.j.action === 'ek_yenile'), 'hak defteri ana kapıda kapandı'); });
  await test('K5 generate-slide-content: kapsam dışı eylemler marker olsa da 403 (oturumdan ve sağlayıcıdan önce); yalnız enrich + uretim-doldur kapıdan geçer', () => {
    assert.match(GSC, /const STABIL_EYLEMLER = \['enrich'\]/); assert.match(GSC, /const STABIL_KAYNAK = 'uretim-doldur'/);
    assert.ok(GSC.indexOf('if (!uretimDoldur)') > 0 && GSC.indexOf('if (!uretimDoldur)') < GSC.indexOf("req.headers.get('Authorization')"), 'kapı oturumdan önce olmalı');
    ['rewrite', 'regenerate', 'tone', 'new_slide', 'notes_all', 'shorten', 'notes', 'question'].forEach((a) => assert.ok(new RegExp("'" + a + "'").test(GSC.split('const KAPSAM_DISI_EYLEMLER')[1].split('\n')[0]), a + ' kapsam dışı listede yok')); });
  await test('K6 bölüm adının yokluğu KESİN kritik (SECTION_DROPPED) değil: farkli (REQUIREMENT_IDENTITY_UNVERIFIED) olur; eski sözcüksel davranış yalnız sabit açılınca döner', () => {
    const { degerleE } = require('./_ai-olc.js'); assert.ok(degerleE, 'ölçüm yok');
    const oku = (ink) => { const i0 = ink.indexOf('  var gerekGovde = function (k) {'), i1 = ink.indexOf('  var syDusenMetin = function', i0); return new Function('arr', 'titleOf', ink.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle };')((x) => (Array.isArray(x) ? x : []), (s) => ''); };
    const slug = (s) => 'g:' + String(s).toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').replace(/^-|-$/g, '');
    const deste = (ad) => ({ lang: 'tr', yol: { dusen: [{ id: null, t: ad, amac: null, neden: 'bos', gerek: 1, rid: slug(ad), ifade: 'Sunumda ' + ad + ' anlatılsın.' }] }, slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Kuvvet ve basınç' }], notes: '' }, { lay: 'list', els: [{ type: 'h', text: 'Sıvılarda iletim' }, { type: 'ul', text: 'Kapalı kaptaki sıvıya uygulanan etki her yöne eşit iletilir.' }], notes: '' }] });
    const yeni = oku(INK).gerekDegerle(deste('Hidrolik pres')), eski = oku(INK.split('var BOLUM_ADI_KESIN = false;').join('var BOLUM_ADI_KESIN = true;')).gerekDegerle(deste('Hidrolik pres'));
    assert.deepEqual(yeni.eksik, [], 'ad-yokluğu kesin kritik olmamalı'); assert.equal(yeni.farkli.length, 1, 'uyarı (incele) olarak görünür kalmalı'); assert.deepEqual(eski.eksik, ['Hidrolik pres'], 'eski davranış sabitle geri açılabilmeli'); });
  await test('K7 kanıt dili: "kaynak metniyle uyumlu" + "gerçekte doğru olduğunu kanıtlamaz" açıklaması; eski "kaynakla doğrulandı" yok', () => {
    assert.ok(!/iddia kaynakla doğrulandı/.test(INK)); assert.ok(/iddia kaynak metniyle uyumlu/.test(INK)); assert.ok(/gerçekte doğru olduğunu kanıtlamaz/.test(INK)); });
  await test('K8 eski editör: son değişiklik kaybı koruması (pagehide + visibilitychange + debounce) ve tuval sahipliği kaynakta', () => {
    assert.match(ESKI, /window\.addEventListener\('pagehide', v1KayitHemen\)/); assert.match(ESKI, /visibilityState === 'hidden'/); assert.match(ESKI, /canvas\.on\('object:added', \(\) => \{[^}]*v1KayitPlanla\(\)/);
    assert.match(ESKI, /let tuvalSahibi = null/); assert.match(ESKI, /txtPresenterNotes'\)\.addEventListener\('input'[\s\S]{0,200}v1KayitPlanla\(\)/); });
  console.log('\n' + gec + ' test gecti' + (kal ? ' (BASARISIZ olanlar var)' : '')); process.exit(kal ? 1 : 0);
})();
