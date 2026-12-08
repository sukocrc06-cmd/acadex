/* ==========================================================================
   ACADEX — #94-R1 F-04: puan hangi revizyona aitse ona bağlı kalır (tests/sunum-94r1-puan.js)  (08.12.2026)

   Codex'in sekiz senaryosu. Gerçek kaynak dilimleri: kaliteOlc (istek + yanıt işleyicisi, ağ taklit), deckKey/kaliteGovde/kaliteAnahtar/kaliteTaze,
   fetchDeck'in puan izi (puanIz) satırları, etkinKalite. Kaydet → yeniden aç → ikinci cihaz zinciri gerçek Chrome'da tests/sunum-93-bayat.js
   K1–K3'te (bu dosya onu yinelemez; R1 düzeltmesi açılış kuralını değiştirdiği için P5 o kuralı kendi dilimiyle sınar).

   P1  puan isteği bekliyorken "77% [1]" → "15% [2]" (aynı boy): gelen puan GÖNDERİLEN desteye damgalanır → güncel desteye bayat
   P2  aynı boyda farklı konuşmacı notu → bayat          P3  başlık ve asetat sayısı sabit, gövde değişir → bayat (deckKey aynı)
   P4  geç gelen eski yanıt: aynı destede ikinci ölçüm bekleyen varken başlamaz (tek istek); deste değiştiyse yanıt yazılmaz;
       mutasyon: bekçi kalkarsa ESKİ yanıt yeni puanın üstüne yazılır (korumanın kaynağı bekçidir)
   P5  #94-R1 DÜZELTME: puan izi olmayan kayıt açılışta içerikle yeniden damgalanıp TAZE gösterilmez (önce gösteriliyordu; mutasyon)
   P6  içerik değişmediyse geçerli puan taze kalır (yanıttan sonra; izi tutan kayıt açılışta)
   P7  eski yüksek puan yeni kritik bulguyu gizlemez: teknik hata → etkin puan ≤ 59 ve geçmez
   P8  görsel denetim ve kanıt imzaları doğru revizyona: kapsam sunum-gorsel-qa V21 (görünüm anahtarı), sunum-sonqa-kalici (fqAnahtar),
       sunum-iddia-dogrulama (metinHash/kaynakImza); burada yalnız puan anahtarının görünüm dışı alanları (not/gövde) kapsadığı sınanır
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { read } = require('./_capraz-duzenek.js');
const { test, summary } = makeRunner();

const ink = read('js/acadex-ink.js');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const satir = (src, ad) => { const m = src.match(new RegExp('\\n  var ' + ad + ' = [^\\n]+')); assert.ok(m, 'bulunamadı: ' + ad); return m[0]; };
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return s.slice(i, j); };

/* ortam: gerçek anahtar işlevleri + gerçek kaliteOlc; ağ (fn) elle çözülen sözler */
const kur = (src) => {
  const kod = 'var arr = function (x) { return Array.isArray(x) ? x : []; }, titleOf = function (s) { var h = arr(s.els).filter(function (e) { return e.type === "h"; })[0]; return h ? h.text : ""; };\n' +
    'var bodyOf = function (s) { return arr(s.els).filter(function (e) { return e.type !== "h" && e.text; }).map(function (e) { return e.text; }).join("\\n"); };\n' +
    'var chartVals = function () { return []; }, gorselVar = function () { return false; }, yerTutucu = function () { return false; }, paintKalite = function () {}, dirty = function () { Y.kayit++; }, say = function () {};\n' +
    'var kaliteYazi = function () { return []; }, teknikTazeSonuc = function () { return null; }, yayinKarar = function () { return null; }, yayinEtiket = function () { return ""; };\n' +
    'var deck = null, Y = { istek: [], kayit: 0 }; var fn = function (ad, govde) { var c; var p = new Promise(function (r, j) { c = { r: r, j: j }; }); Y.istek.push({ ad: ad, govde: JSON.parse(JSON.stringify(govde)), coz: c.r, red: c.j }); return p; };\n' +
    satir(src, 'kyHash') + cut(src, '\n  var deckKey = function (d) {', '\n  /* #93 §B2 GÖVDEYE') + cut(src, '\n  var kaliteGovde = function (d) {', '\n  /* #93 §B7') +
    cut(src, '\n  var etkinKalite = function (q, t) {', '\n  /* hesaba giden quality_report') + cut(src, '\n  var kaliteBusy = null;', '\n  /* #81 T09: basımdaki otomatik ölçüm') +
    '\n  var acilis = function (d, pr) { d.qualityKey = d.quality ? deckKey(d) : d.qualityKey;\n' + cut(src, '      var pz0 = !pr.error && pr.data', '      return d;') + '  return d; };\n' +
    'return { Y: Y, set: function (d) { deck = d; }, kaliteOlc: kaliteOlc, kaliteTaze: kaliteTaze, kaliteAnahtar: kaliteAnahtar, deckKey: deckKey, kyHash: kyHash, etkinKalite: etkinKalite, acilis: acilis };';
  return new Function(kod)();
};
const deste = () => ({ id: 'dk', title: 'Pazar', slides: [{ id: 'a', lay: 'cover', notes: 'Açılış notu burada.', els: [{ id: 'a1', type: 'h', text: 'Pazar raporu' }] },
  { id: 'b', lay: 'list', notes: 'Pazar payını anlatan not.', src: [1], els: [{ id: 'b1', type: 'h', text: 'Pazar payı' }, { id: 'b2', type: 'ul', text: 'Şirketin payı 77% [1]\nRakip payı düştü' }] },
  { id: 'c', lay: 'list', notes: 'Kapanış notu.', els: [{ id: 'c1', type: 'h', text: 'Sonuç' }, { id: 'c2', type: 'ul', text: 'Pay korunmalı' }] }] });
const bekle = () => new Promise((r) => setImmediate(r));

test('P1 istek bekliyorken "77% [1]" → "15% [2]": puan gönderilen desteye damgalanır, güncel desteye BAYAT; mutasyon (anahtar yanıt anında alınırsa) taze görünür', async () => {
  const run = async (src) => { const K = kur(src), d = deste(); K.set(d); K.kaliteOlc(d); assert.equal(K.Y.istek.length, 1); assert.match(JSON.stringify(K.Y.istek[0].govde), /77% \[1\]/, 'istek eski metni taşır');
    const e = d.slides[1].els[1]; const t0 = e.text; e.text = t0.replace('77% [1]', '15% [2]'); d.slides[1].src = [2]; assert.equal(e.text.length, t0.length, 'aynı boy');
    K.Y.istek[0].coz({ quality: { score: 84, pass: true, issues: [] } }); await bekle(); await bekle(); return { K, d }; };
  const { K, d } = await run(ink); assert.equal(d.quality.score, 84, 'puan yazılır'); assert.equal(K.kaliteTaze(d), false, 'gönderilenden farklı deste: bayat');
  d.slides[1].els[1].text = 'Şirketin payı 77% [1]\nRakip payı düştü'; assert.equal(K.kaliteTaze(d), true, 'ölçülen metne dönünce taze (P6)');
  const M = await run(degis(ink, "if (govde0) d.qualityKey = key0 + '#' + govde0;", 'd.qualityKey = kaliteAnahtar(d);')); assert.equal(M.K.kaliteTaze(M.d), true, 'mutasyon: bayat puan taze görünür (test ısırıyor)');
});
test('P2 aynı boyda farklı konuşmacı notu → bayat; P3 başlık/asetat sayısı sabit, gövde değişir → bayat ve deckKey aynı', () => {
  const K = kur(ink), d = deste(); d.qualityKey = K.kaliteAnahtar(d); assert.equal(K.kaliteTaze(d), true); const k0 = K.deckKey(d);
  const n0 = d.slides[2].notes; d.slides[2].notes = 'Kapanış yazı.'; assert.equal(d.slides[2].notes.length, n0.length); assert.equal(K.deckKey(d), k0); assert.equal(K.kaliteTaze(d), false, 'not'); d.slides[2].notes = n0;
  d.slides[2].els[1].text = 'Pay korunmadı'; assert.equal(K.deckKey(d), k0, 'deckKey gövdeyi görmez'); assert.equal(K.kaliteTaze(d), false, 'gövde');
});
test('P4 geç gelen eski yanıt: aynı destede bekleyen varken ikinci ölçüm başlamaz; deste değiştiyse yanıt hiçbir desteye yazılmaz; mutasyon (bekçi kalkar) eski yanıt yeni puanı ezer', async () => {
  const K = kur(ink), d = deste(); K.set(d); K.kaliteOlc(d); d.slides[1].els[1].text = 'Şirketin payı 15% [2]\nRakip payı düştü'; K.kaliteOlc(d); assert.equal(K.Y.istek.length, 1, 'tek istek');
  K.Y.istek[0].coz({ quality: { score: 60, pass: false, issues: [] } }); await bekle(); await bekle(); assert.equal(K.kaliteTaze(d), false, 'tek yanıt gönderilen desteye ait: bayat');
  K.kaliteOlc(d); assert.equal(K.Y.istek.length, 2, 'yanıttan sonra yeniden ölçülür'); K.Y.istek[1].coz({ quality: { score: 90, pass: true, issues: [] } }); await bekle(); await bekle(); assert.equal(d.quality.score, 90); assert.equal(K.kaliteTaze(d), true);
  /* deste değişti (başka deste açıldı): yanıt yazılmaz */
  const K2 = kur(ink), a = deste(), b = deste(); b.id = 'baska'; K2.set(a); K2.kaliteOlc(a); K2.set(b); K2.Y.istek[0].coz({ quality: { score: 70, pass: false, issues: [] } }); await bekle(); await bekle();
  assert.equal(a.quality, undefined); assert.equal(b.quality, undefined); assert.equal(K2.Y.kayit, 0);
  /* mutasyon: bekçi kalkarsa iki istek; yeni yanıt önce, eski sonra gelir. #95-R1 §9: ikinci savunma (geç yanıt güncel taze puanı ezmez) tek başına
     korur (90 kalır); İKİ bekçi de kalkarsa eski puan yazılır (test ısırıyor) */
  const GEC = '        if (typeof kaliteArsivle === \'function\' && kaliteTaze(d) && d.qualityKey !== k1) { paintKalite(); return; }';
  const oyna = async (src) => { const M = kur(src), m = deste(); M.set(m); M.kaliteOlc(m); m.slides[1].els[1].text = 'Şirketin payı 15% [2]\nRakip payı düştü'; M.kaliteOlc(m);
    assert.equal(M.Y.istek.length, 2); M.Y.istek[1].coz({ quality: { score: 90, pass: true, issues: [] } }); await bekle(); await bekle(); M.Y.istek[0].coz({ quality: { score: 60, pass: false, issues: [] } }); await bekle(); await bekle(); return m; };
  const tek = degis(ink, '    if (kaliteBusy === d) return;\n    var sl = arr(d.slides)', '    var sl = arr(d.slides)');
  assert.equal((await oyna(tek)).quality.score, 90, 'yalnız eski bekçi kalkınca geç yanıt bekçisi korur');
  assert.equal((await oyna(degis(tek, GEC, ''))).quality.score, 60, 'mutasyon: iki bekçi de kalkınca eski yanıt yeni puanın üstüne yazıldı (test ısırıyor)');
});
test('P5 + P6 açılış: puan izi olmayan kayıt bayat açılır (#94-R1); izi tutan kayıt taze, tutmayan bayat; mutasyon (izsiz satır kalkar) izsiz kayıt taze görünür', () => {
  const K = kur(ink), q = { score: 88, pass: true, issues: [] };
  const ac = (K0, rep, duzenle) => { const d = deste(); if (duzenle) duzenle(d); d.quality = Object.assign({}, q); return K0.acilis(d, { data: { quality_report: rep } }); };
  const izsiz = ac(K, Object.assign({}, q)); assert.equal(K.kaliteTaze(izsiz), false, 'izsiz eski kayıt'); assert.equal(izsiz.qualityKey, 'bayat#iz-yok'); assert.equal(izsiz.quality.score, 88, 'puan silinmez, yalnız bayat');
  const ref = deste(); const iz = K.kyHash(K.kaliteAnahtar(ref));
  const tut = ac(K, Object.assign({ puanIz: iz }, q)); assert.equal(K.kaliteTaze(tut), true, 'iz tutuyor: taze (P6)'); assert.equal('puanIz' in tut.quality, false, 'iz d.quality\'ye taşınmaz');
  const deg = ac(K, Object.assign({ puanIz: iz }, q), (d) => { d.slides[1].els[1].text = 'Şirketin payı 15% [2]\nRakip payı düştü'; }); assert.equal(K.kaliteTaze(deg), false, 'iz başka revizyonun');
  const hata = K.acilis(Object.assign(deste(), { quality: Object.assign({}, q) }), { error: { message: 'x' } }); assert.equal(K.kaliteTaze(hata), false, 'rapor okunamadı: kanıt yok');
  const M = kur(degis(ink, ink.split('\n').filter((l) => l.includes('#94-R1 F-04 (5)'))[0] + '\n', '')); assert.equal(M.kaliteTaze(ac(M, Object.assign({}, q))), true, 'mutasyon: izsiz kayıt taze görünür (eski davranış; test ısırıyor)');
});
test('P7 eski yüksek puan yeni kritik bulguyu gizlemez: teknik hata varken etkin puan ≤ 59 ve geçmez; hata yokken puan aynen', () => {
  const K = kur(ink), q = { score: 96, pass: true };
  assert.deepEqual(K.etkinKalite(q, { status: 'error', summary: { errors: 1 } }), { score: 59, pass: false }); assert.deepEqual(K.etkinKalite(q, { status: 'ok' }), { score: 96, pass: true });
});
test('P8 puan anahtarı görünümün dışındaki iki alanı da kapsar (not + gövde metni); kimlik/konum/susturulmuş öğe kapsamaz; anahtarda düz metin yok', () => {
  const K = kur(ink), d = deste(), k = K.kaliteAnahtar(d); assert.ok(k.indexOf('77%') < 0 && k.indexOf('Pazar payını') < 0, 'anahtarda kullanıcı metni yok');
  d.slides[1].els[1].id = 'z9'; d.slides[1].els[1].x = 300; d.slides[1].els.push({ id: 'm', type: 't', text: 'gizli', muted: true }); assert.equal(K.kaliteAnahtar(d), k);
});
summary();
