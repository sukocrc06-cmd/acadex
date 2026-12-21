/* ==========================================================================
   ACADEX — #94-R1 F-03: toplu onarım (imPlan → imModel → imUygula) yalnız ÖZGÜN hedefi değiştirir (tests/sunum-94r1-hedef.js)  (08.12.2026)

   KÖK NEDEN (bu testle bulundu): imUygula → tek() bulguyu önce eski kimliğiyle (kod@asetatNo) arıyordu; asetat kimliğine (sid) yalnız o kimlik
   listede YOKSA düşüyordu. Plan ile uygulama arasında araya AYNI KODLU bir asetat (X) girince "TEXT_OVERFLOW@3" artık X'i gösterir:
   'boyut' işi (qaPlan(x)) B yerine X'i sığdırıyordu; hedef silinince komşu asetat sığdırılıyordu. 'boyut' işinin asetat kimliği hiç yoktu.
   Model işi (onHedef + öğe/metin karması) yanlış asetata uygulanmıyordu ama B'yi de onarmıyordu ("bayat").
   DÜZELTME: iş, planlandığı asetatın kimliğini taşır (boyut işinde `xs`); tek() bulguyu O asetatta arar; asetat silinmişse iş uygulanmaz.

   H1  araya aynı kodlu X girer, B'nin sırası kayar → yalnız B sığdırılır; A ve X bayt bayt aynı (önce/sonra hedef kimlikleri)
   H2  hedef B silinir → hiçbir asetat değişmez (komşu X/C'ye yönlendirilmez), iş "yapılan" sayılmaz
   H3  geri al → B özgün hâline döner, X ve A dokunulmamış
   H4k yerel kısaltma işi (sid taşır) + araya X → yalnız B
   H4  model işi (LONG_BULLETS; yerel kısaltma o metinde daha önce başarısız → model zinciri, taklit toplu_onar) + araya X → yalnız B'nin öğesi; aynı asetattaki ÖTEKİ iddia (cid, durum, kontrol) birebir
   H5  plandan sonra B'nin metni değişir → eski öneri uygulanmaz (bayat), deste aynı
   H6  model işi, hedef silinir → hiçbir şey değişmez
   M   mutasyon: eski arama (kod@asetatNo önce) geri gelirse H1/H2 düşer
   Taklit model yanıtı canlı başarı değildir; canlı Gemini/Groq çağrısı yok. Chrome yoksa C bölümü ATLANDI (geçti sayılmaz).
   ========================================================================== */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');

const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__K = { ic: function (src) { return eval(src); } };\n";
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };

const as = (id, t, b, kutu) => { const s = { id, lay: 'list', v: 0, notes: 'Not ' + id + ' içeriği anlatır ve dinleyiciye bağlamı verir; konunun neden önemli olduğunu açıklar.', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 42 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] }; Object.assign(s.els[1], kutu || {}); return s; };
const kapak = (id, t, lay) => ({ id, lay, notes: '', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 200, w: 820, h: 90, size: 54 }] });
const tas = (id, t) => as(id, t, Array.from({ length: 9 }, (_, i) => t + ' maddesi ' + (i + 1) + ' biraz uzun bir satır olarak yazıldı'), { w: 420, h: 140, size: 28 });
const UZ = (k) => 'Planlama döngüsü ' + k + ': ekip haftalık toplantılarda işlerin önceliğini sırayla konuşuyor; hangi işlerin sonraya kaldığını ayrıntılı biçimde ve açık bir dille ele alıyor, alınan bütün kararları ortak panoya yazıyor ve bir sonraki hafta aynı panodan izliyor';
const uzun = (id, t, k) => Object.assign(as(id, t, [UZ(k), 'Kararlar ortak panoya yazılır.']), { notes: 'Bu asetatta planlama döngüsü ' + k + ' anlatılır: ekip haftalık toplantılarda işlerin önceliğini konuşur, kararları ortak panoya yazar ve sonraki hafta izler.' });      /* not asetatla uyumlu: "Ayrıntı:" taşınınca NOTES_SLIDE_MISMATCH doğmasın (kos yeni bulguda doğru biçimde geri alır) */
const D1 = { id: 'dk94h', title: 'Hedef denemesi', lang: 'tr', cur: 0, kaynaklar: [], slides: [kapak('k', 'Hedef denemesi', 'cover'), tas('A', 'Açılış planı'), tas('B', 'Haftalık plan'), as('C', 'Kapanış özeti', ['Ekip planı gözden geçirir.', 'Kararlar panoya yazılır.', 'Eksikler ele alınır.']), kapak('son', 'Teşekkürler', 'end')] };
const XT = tas('X', 'Ara bölüm planı');
const D2 = { id: 'dk94m', title: 'Model hedefi', lang: 'tr', cur: 0, kaynaklar: [], slides: [kapak('k', 'Model hedefi', 'cover'), uzun('LA', 'Planlama A', 'A'), uzun('LB', 'Planlama B', 'B'), as('C', 'Kapanış özeti', ['Ekip planı gözden geçirir.', 'Kararlar panoya yazılır.', 'Eksikler ele alınır.']), kapak('son', 'Teşekkürler', 'end')] };
const XM = uzun('LX', 'Planlama X', 'X');

const GOVDE = `await sakin(); var K = window.__K;
  var yukle = async function (D) { K.ic('deck = ' + JSON.stringify(D) + '; undoS = []; redoS = []; imS = null; imBasarisiz = {}; imKapaliT = 0; onKapali = false; 1'); K.ic('renderAll(); 1'); await K.ic('yaziHazirSoz()'); await bekle(300); };
  var goruntu = function () { return K.ic("deck.slides.map(function (s) { return [s.id, JSON.stringify(s.els.map(function (e) { return [e.id, e.text || '', e.x, e.y, e.w, e.h, e.size || 0, e.iddia || null]; })), s.notes || '']; })"); };
  var kodlar = function (k) { return K.ic("qaListe(deck).bulgu.filter(function (x) { return x.code === '" + k + "'; }).map(function (x) { return deck.slides[x.slideIndex].id; })"); };
  window.__X1 = ${JSON.stringify(XT)}; window.__X2 = ${JSON.stringify(XM)};
  /* boyut planı: yalnız B'nin işi kalır */
  var planB = function () { return K.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, true); P.model = []; P.ara = []; P.oto = P.oto.filter(function (p) { return p.tur === 'boyut' && deck.slides[p.x.slideIndex].id === 'B'; }); window.__P = P; return P.oto.map(function (p) { return [p.tur, p.x.id, deck.slides[p.x.slideIndex].id]; }); })()"); };
  var uygula = function () { return K.ic("(function () { var r = imUygula(window.__P, deck); return { yap: r.yapilan.length, metin: r.yapilan.slice(), bayat: r.bayat || 0 }; })()"); };
  var ekle = function (i, ad) { K.ic("deck.slides.splice(" + i + ", 0, JSON.parse(JSON.stringify(window." + ad + "))); renderAll(); 1"); };

  /* H1 + H3: araya aynı kodlu X, sonra geri al */
  await yukle(${JSON.stringify(D1)}); R.h1 = { plan: planB(), once: kodlar('TEXT_OVERFLOW') }; var g0 = goruntu();
  ekle(2, '__X1'); await bekle(200); R.h1.araya = kodlar('TEXT_OVERFLOW'); var g1 = goruntu();
  R.h1.u = uygula(); await bekle(200); R.h1.sonra = kodlar('TEXT_OVERFLOW'); R.h1.g0 = g0; R.h1.g1 = g1; R.h1.g2 = goruntu();
  K.ic('undo(); 1'); await bekle(200); R.h3 = { g: goruntu() };

  /* H2: hedef silinir */
  await yukle(${JSON.stringify(D1)}); ekle(3, '__X1'); await bekle(200); R.h2 = { plan: planB() }; K.ic("deck.slides.splice(2, 1); renderAll(); 1"); await bekle(200);
  R.h2.g1 = goruntu(); R.h2.u = uygula(); await bekle(200); R.h2.g2 = goruntu();

  /* model işleri: LONG_BULLETS, taklit toplu_onar; B'nin öğesine iki iddia (ilk satır uzun, ikincisinin kontrolü var) */
  var mYukle = async function () { await yukle(${JSON.stringify(D2)});
    K.ic("(function () { var e = deck.slides[2].els[1]; e.iddia = kyCapa(e).map(function (c, i) { return { cid: 'cB' + i, text: e.text.split('\\\\n')[i], h: kyHash(c), tur: 'madde', durum: 'unverified', kanit: [] }; }); e.iddia[1].kontrol = { durum: 'supported', h: 'k1', zaman: 1 }; return 1; })()"); };
  var kisalt = function (t) { var L = t.split('\\n'); L[0] = L[0].split(';')[0]; return L.join('\\n'); };
  var cevap = function (b) { window.__giden = b.isler.map(function (j) { return j.hedefler[0].element_id; }); return Promise.resolve({ v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { var h = j.hedefler[0];
    return { i: i, oneri: { issue_code: j.kod, proposal_type: 'wording_only', targets: [{ element_id: h.element_id, expected_text_hash: h.hash, replacement_text: kisalt(h.metin) }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] } }; }) }); };
  var mPlan = async function () { K.ic("(function () { var L = qaListe(deck).bulgu; L.forEach(function (x) { if (x.code === 'LONG_BULLETS' && deck.slides[x.slideIndex].id === 'LB') imBasarisiz[imImza(deck, x) + '|' + imTurAd({ tur: 'kisa' })] = 1; }); var P = imPlan(deck, L, true); P.oto = []; P.ara = []; P.model = P.model.filter(function (m) { return m.x.code === 'LONG_BULLETS' && deck.slides[m.x.slideIndex].id === 'LB'; }); window.__P = P; return 1; })()");
    var r = await K.ic('imModel(window.__P, deck, window.__cevap)'); return { durum: r && r.durum, model: K.ic("window.__P.model.map(function (m) { return [m.x.id, !!m.P, m.red || null]; })"), giden: window.__giden }; };
  window.__cevap = function (ad, b) { return cevap(b); };

  /* H4k: yerel kısaltma işi (sid taşır) + araya aynı kodlu X */
  await yukle(${JSON.stringify(D2)}); R.h4k = { plan: K.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, true); P.model = []; P.ara = []; P.oto = P.oto.filter(function (p) { return p.tur === 'kisa' && p.sid === 'LB'; }); window.__P = P; return P.oto.map(function (p) { return [p.tur, p.x.id, p.sid]; }); })()") };
  ekle(2, '__X2'); await bekle(200); R.h4k.g1 = goruntu(); R.h4k.u = uygula(); await bekle(200); R.h4k.g2 = goruntu();
  /* H4 */
  await mYukle(); R.h4 = { m: await mPlan(), once: kodlar('LONG_BULLETS') }; var m0 = goruntu(); ekle(2, '__X2'); await bekle(200); R.h4.araya = kodlar('LONG_BULLETS'); R.h4.g1 = goruntu();
  R.h4.u = uygula(); await bekle(200); R.h4.g2 = goruntu(); R.h4.sonra = kodlar('LONG_BULLETS'); R.h4.g0 = m0;
  R.h4.iddia = K.ic("deck.slides.filter(function (s) { return s.id === 'LB'; })[0].els[1].iddia");
  K.ic('undo(); 1'); await bekle(200); R.h4.geri = goruntu();
  /* H5: plandan sonra B'nin metni değişir */
  await mYukle(); R.h5 = { m: await mPlan() }; K.ic("deck.slides[2].els[1].text += ' Ek.'; 1"); var b1 = goruntu(); R.h5.u = uygula(); await bekle(200); R.h5.ayni = JSON.stringify(goruntu()) === JSON.stringify(b1);
  /* H6: model işinin hedefi silinir (araya X girdikten sonra) */
  await mYukle(); R.h6 = { m: await mPlan() }; ekle(2, '__X2'); K.ic("deck.slides.splice(3, 1); renderAll(); 1"); await bekle(200); var c1 = goruntu(); R.h6.u = uygula(); await bekle(200); R.h6.ayni = JSON.stringify(goruntu()) === JSON.stringify(c1);
`;

const kos = async (kaynak, ad) => { const Z = duzenek({ ink: kaynak.replace(SON, () => KANCA + SON) }); try { return await Z.kos(ad + '.html', ad, Z.sayfa('ok', 1, 0, GOVDE), ['--virtual-time-budget=300000']); } finally { Z.temizle(); } };
const byId = (g) => { const o = {}; g.forEach(([id, els, n]) => { o[id] = els + '|' + n; }); return o; };

if (!CHROME) { console.log('  ATLANDI  H1–H6, M (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else {
  let RR = null; const R = async () => { if (!RR) RR = kos(ink, 'h94'); const r = await RR; if (r.hata) throw new Error(r.hata); return r; };
  test('H1 araya aynı kodlu X girer, B kayar: yalnız B sığdırılır; A ve X bayt bayt aynı; plan kimliği B', async () => {
    const r = (await R()).h1; assert.deepEqual(r.plan, [['boyut', 'TEXT_OVERFLOW@3', 'B']]); assert.deepEqual(r.once, ['A', 'B']); assert.deepEqual(r.araya, ['A', 'X', 'B'], 'X de aynı kodu taşır, B 4. sıraya kaydı');
    const a = byId(r.g1), b = byId(r.g2); assert.equal(r.u.yap, 1, JSON.stringify(r.u)); assert.match(r.u.metin[0], /^Asetat 4: /, 'iş B\'nin GÜNCEL sırasını söyler');
    assert.equal(b.A, a.A, 'A değişmedi'); assert.equal(b.X, a.X, 'X değişmedi (yanlış hedef)'); assert.notEqual(b.B, a.B, 'B sığdırıldı'); assert.equal(b.C, a.C);
    assert.deepEqual(r.sonra, ['A', 'X'], 'B\'nin taşması kalktı, ötekiler duruyor');
  });
  test('H2 hedef B silinir: hiçbir asetat değişmez, komşuya yönlendirilmez, iş yapılmış sayılmaz', async () => {
    const r = (await R()).h2; assert.deepEqual(r.plan, [['boyut', 'TEXT_OVERFLOW@3', 'B']]); assert.equal(r.u.yap, 0, JSON.stringify(r.u)); assert.deepEqual(r.g2, r.g1);
  });
  test('H3 geri al: B özgün hâline döner; A ve X dokunulmamış', async () => {
    const r = await R(); assert.deepEqual(r.h3.g, r.h1.g1);
  });
  test('H4 model işi + araya X: yalnız B\'nin öğesi kısalır; X ve A aynı; aynı öğedeki öteki iddia (cid, kontrol) birebir; geri al özgün', async () => {
    const r = (await R()).h4; assert.equal(r.m.durum, 'tamam', JSON.stringify(r.m)); assert.deepEqual(r.m.giden, ['LBu']); assert.deepEqual(r.m.model.map((m) => m[1]), [true]);
    assert.deepEqual(r.araya, ['LA', 'LX', 'LB']); const a = byId(r.g1), b = byId(r.g2); assert.equal(r.u.yap, 1, JSON.stringify(r.u));
    assert.equal(b.LA, a.LA); assert.equal(b.LX, a.LX, 'X değişmedi'); assert.notEqual(b.LB, a.LB); assert.deepEqual(r.sonra, ['LA', 'LX']);
    const ik = r.iddia.filter((x) => x.cid === 'cB1')[0]; assert.ok(ik, 'öteki iddia kayboldu: ' + JSON.stringify(r.iddia)); assert.deepEqual(ik.kontrol, { durum: 'supported', h: 'k1', zaman: 1 }); assert.equal(ik.text, 'Kararlar ortak panoya yazılır.');
    assert.ok(!r.iddia.some((x) => x.cid === 'cB0' && !x.bayat), 'değişen satırın eski cid\'i geçerli kalmaz'); assert.deepEqual(r.geri, r.g1);
  });
  test('H4k yerel kısaltma işi + araya aynı kodlu X: yalnız B kısalır; X ve A bayt bayt aynı', async () => {
    const r = (await R()).h4k; assert.deepEqual(r.plan, [['kisa', 'LONG_BULLETS@3', 'LB']]); const a = byId(r.g1), b = byId(r.g2); assert.equal(r.u.yap, 1, JSON.stringify(r.u));
    assert.equal(b.LA, a.LA); assert.equal(b.LX, a.LX, 'X değişmedi'); assert.notEqual(b.LB, a.LB, 'B kısaldı');
  });
  test('H5 plandan sonra hedef metin değişir: eski öneri uygulanmaz (bayat), deste aynı', async () => {
    const r = (await R()).h5; assert.deepEqual(r.m.model.map((m) => m[1]), [true]); assert.equal(r.u.yap, 0); assert.equal(r.ayni, true);
  });
  test('H6 model işinin hedefi silinir: hiçbir şey değişmez', async () => {
    const r = (await R()).h6; assert.equal(r.u.yap, 0); assert.equal(r.ayni, true);
  });
  test('M mutasyon: eski arama (kod@asetatNo önce, sid yalnız yedek) geri gelirse X sığdırılır ve silinen hedefin yerine komşu sığdırılır (H1/H2 yakalar)', async () => {
    const SAT = ink.split('\n').filter((l) => l.includes('#94-R1 F-03: iş planlandığı asetatın'))[0]; assert.ok(SAT, 'düzeltme satırı yok');
    const ESKI = "      var L = qaListe(d).bulgu, x = L.filter(function (z) { return z.id === is.x.id; })[0];";
    const r = await kos(degis(ink, SAT, ESKI), 'h94m'); assert.ok(!r.hata, r.hata);
    const a = byId(r.h1.g1), b = byId(r.h1.g2); assert.notEqual(b.X, a.X, 'eski kod X\'i sığdırır'); assert.equal(b.B, a.B, 'eski kod B\'yi onarmaz');
    assert.notDeepEqual(r.h2.g2, r.h2.g1, 'eski kod silinen hedefin komşusunu değiştirir');
  });
  summary();
}
