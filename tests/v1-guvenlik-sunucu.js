'use strict';
/* V1 GÜVENLİK PAKET 1 (E) · sunucu sürüm kapsamı. Dağıtım önkoşulu = dört bağımsız kilit konmuş durum: SUNUM_TOPLU_ONARIM=kapali, SUNUM_TEK_ASETAT=kapali (secret) +
   site_settings.icerik_onarim ve .akilli_editor satırsız/kapalı (varsayılan KAPALI). Her kilit YALNIZ kendi eylemini kapatır; kapalıyken sağlayıcı/kota 0.
   Ağ yok: sağlayıcılar taklit (tests/_ar-kos.js gerçek işleyici düzeneği). */
const assert = require('assert'), path = require('path'), fs = require('fs');
global.fetch = () => { throw new Error('AG_KAPALI'); };
const { kos, G, gm, gq, YAZAR } = require(path.join(__dirname, '_ar-kos.js'));
let gec = 0, kal = 0; const test = async (ad, f) => { try { await f(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).split('\n')[0]); } };
const sifir = (r) => assert.deepEqual([r.say.gYaz, r.say.gDiger, r.say.qYaz, r.say.qPlan, r.gonder.length], [0, 0, 0, 0, 0], 'sağlayıcı çağrısı olmamalı: ' + JSON.stringify(r.say));
const KILIT = { SUNUM_TOPLU_ONARIM: 'kapali', SUNUM_TEK_ASETAT: 'kapali' };
const GOV = {
  toplu_onar: { action: 'toplu_onar', v: 1, isler: [{ action: 'icerik_onar', v: 1, hedef: 1, parca: 1, ozet: 'x', metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' }] },
  asetat_uret: { action: 'asetat_uret', v: 1, s: 2, bilet: 'yok', plan: { id: 'p2', baslik: 'x' } },
  icerik_onar: { action: 'icerik_onar', v: 1, hedef: 1, parca: 1, metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' },
  sohbet_duzenle: { action: 'sohbet_duzenle', v: 1, istek: 'kısalt', dil: 'tr', hedefler: [] },
};
(async () => {
  for (const [ad, g] of Object.entries(GOV)) await test('E1 ' + ad + ': kilit konmuş durumda eski sekme/doğrudan istek → durum "kapali", sağlayıcı 0 (kendi kilidi)', async () => {
    const r = await kos(g, { env: KILIT }); assert.equal(r.status, 200); assert.equal(r.j && r.j.durum, 'kapali', JSON.stringify(r.j).slice(0, 160)); sifir(r); });
  await test('E2 dört kilit BAĞIMSIZ: yalnız TOPLU kilitliyken tek asetat kendi kilidine bakar (kapalı değil → işlenir/red), yalnız TEK kilitliyken toplu onarım aynı', async () => {
    const a = await kos(GOV.asetat_uret, { env: { SUNUM_TOPLU_ONARIM: 'kapali' } }), b = await kos(GOV.toplu_onar, { env: { SUNUM_TEK_ASETAT: 'kapali' } });
    assert.notEqual(a.j && a.j.durum, 'kapali', 'TOPLU kilidi tek asetatı kapatmamalı'); assert.notEqual(b.j && b.j.durum, 'kapali', 'TEK kilidi toplu onarımı kapatmamalı'); });
  await test('E3 normal üretim eylemi (research) kilitlerden etkilenmez: kilitler konmuşken de yazım çalışır ve sağlayıcıya gider', async () => {
    const r = await kos(G(), { env: KILIT, gemini: (us) => gm(JSON.stringify(YAZAR)), groq: (us) => gq(JSON.stringify(YAZAR)) }); assert.equal(r.status, 200); assert.ok(r.j && (r.j.slides || r.j.title), 'üretim yanıtı yok: ' + JSON.stringify(r.j).slice(0, 120)); });
  await test('E4 oturumsuz doğrudan istek dört eylemde de sağlayıcıya ulaşmaz', async () => {
    for (const g of Object.values(GOV)) { const r = await kos(g, { env: KILIT, oturumsuz: true }); assert.ok(r.status === 401 || r.status === 403 || (r.j && r.j.durum === 'kapali'), 'durum ' + r.status); sifir(r); } });
  await test('E5 generate-slide-content: işaretsiz/yanlış işaretli düzenleme kapalı; "uretim-doldur" yalnız enrich ve yetki DEĞİL (oturum yine şart)', () => {
    const S = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/generate-slide-content/index.ts'), 'utf8');
    assert.match(S, /const STABIL_EYLEMLER = \['enrich'\]/); assert.match(S, /const STABIL_KAYNAK = 'uretim-doldur'/); assert.match(S, /if \(!uretimDoldur\)/); assert.ok(S.indexOf('if (!uretimDoldur)') < S.indexOf("req.headers.get('Authorization')"), 'kapsam kontrolü oturumdan önce'); assert.match(S, /status: 401/); });
  await test('E6 HB_ETKIN=false ve anlam_dogrula kapısı kapalı/bağsız (hibrit model yolu açılmadı)', () => {
    const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8'), srv = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/sunum-research/index.ts'), 'utf8');
    assert.match(ink, /HB_ETKIN = false/); assert.match(srv, /action === "anlam_dogrula"[\s\S]{0,400}anlam_dogrulama/); });
  console.log('\n' + gec + ' test gecti' + (kal ? ' (BASARISIZ olanlar var)' : '')); process.exit(kal ? 1 : 0);
})();
