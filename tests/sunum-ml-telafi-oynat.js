/* v1.0 DOĞRULAMA SÖZLEŞMESİ · Paket E: gerçek ML kaydında "sunucu asetatı yazdı, deste eklemedi" olayının YENİDEN OYNATILMASI (gerçek Chrome, gerçek imOtoBasla → imTekAsetat → imUygula).
   Girdi: kayıtlı gerçek deste (fixtures/sunum-ml-gercek-deste.json, kaynak parçalarıyla) ve kayıtlı gerçek `asetat_uret` yanıtı (taklit yok; yalnız ağ çağrısı kayıttan döner).
   Amaç kök nedeni DOĞRULAMAK: davranış değiştirilmez. Chrome yoksa ATLANDI (geçti sayılmaz). */
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const fs = require('fs'), path = require('path');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = (govde, kaynak) => { const Z = duzenek({ ink: (kaynak || ink).replace(SON, KANCA + SON) }); const h = Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`);
  return Z.kos('ml.html', 'ml' + Math.random().toString(36).slice(2, 7), h, ['--virtual-time-budget=120000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const DESTE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-ml-gercek-deste.json'), 'utf8')), YANIT = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-ml-gercek-asetat-yanit.json'), 'utf8'));
/* MASTER V3 F4: kayıtlı bilet 3 saatlik süresini doldurdu (exp 14.12 02:12 UTC). İstemci bekçisi ekBiletDurum süresi geçmiş bileti çağrısız reddeder ('sure'; sunucu da
   reddederdi). Yeniden oynatma kaydın ANINA taşınır: yalnız bilet yükündeki exp yeniden damgalanır (istemci imzayı denetlemez, yanıt kayıttan döner). Bekçinin
   kendisi ML4'te özgün (süresi geçmiş) biletle sınanır. */
const TAZE = "var __b = JSON.parse(D.yol.ekBilet.p); __b.exp = Date.now() + 3 * 3600e3; D.yol.ekBilet.p = JSON.stringify(__b);";
const OYNAT = (yanit, degis, eski) => `var o = {}; var D = ${JSON.stringify(DESTE)}; ${eski ? '' : TAZE} ${degis || ''} X.ic('deck = JSON.parse(' + JSON.stringify(JSON.stringify(D)) + '); renderAll(); 1'); await bekle(800);
  window.__tek = []; X.ic('imTekCagir = function (ad, g) { window.__tek.push(g); return Promise.resolve(' + JSON.stringify(${JSON.stringify(yanit)}) + '); }; 1');
  o.n0 = X.ic('deck.slides.length'); o.dusen0 = X.ic('syDusen(deck.yol.dusen).filter(function (q) { return q.neden === "bos"; }).map(function (q) { return q.id; })'); o.kid = X.ic('deck.kaynaklar.map(function (k) { return k.kid; })');
  X.ic('imOtoBasla(deck); 1'); for (var k = 0; k < 400 && X.ic('imOtoIs'); k++) await bekle(50); await bekle(400);
  o.n1 = X.ic('deck.slides.length'); o.tek = window.__tek.length; o.red = X.ic('deck.yol.tekRed || null'); o.ek = X.ic('deck.yol.ekCagri || 0'); o.p10 = X.ic('deck.slides.some(function (s) { return s.plan && s.plan.id === "p10"; })'); R.o = o;`;
if (!CHROME) console.log('  ATLANDI  ML telafi yeniden oynatma (gerçek Chrome yok). Bu test GEÇTİ sayılmadı.');
else {
  test('ML1 kayıtlı gerçek ML kaydı yeniden oynatılır: telafi çağrısı yapılır, kayıtlı yanıtın atıf kimliği istemcideki kaynaklarla karşılaştırılır; sonuç ve neden (tekRed) kayda geçer', async () => {
    const r = await kos(OYNAT(YANIT)); console.log('    ML oynatma:', JSON.stringify(r));
    assert.ok(r.dusen0.includes('p10'), 'p10 düşen listesinde'); assert.equal(r.tek, 1, 'tek asetat isteği gitti');
    assert.equal(r.n1, r.n0 + 1, 'düşen p10 bölümü eklendi: ' + JSON.stringify(r)); assert.equal(r.p10, true); assert.equal(r.red, null);
  });
  test('ML2 ÖNCE/SONRA (düzeltme geri alınınca eski davranış): asetat yazıldı, kapılar geçti, ama uzun başlık ölçülmeden "taşıyor" sayılıp sessizce atılırdı; teşhis kaydı artık NEDENİ söyler (tekRed = uygulanmadi)', async () => {
    const a = "yaziFit(y); fitSlide(y);"; assert.equal(ink.split(a).length, 2);
    const r = await kos(OYNAT(YANIT), ink.replace(a, 'yaziFit(y);')); console.log('    geri alınmış:', JSON.stringify(r));
    assert.equal(r.n1, r.n0, 'eski davranış: eklenmedi'); assert.equal(r.p10, false); assert.equal(r.tek, 1, 'sunucu asetatı yazdı'); assert.equal(r.red, 'uygulanmadi', 'sebep kaydı: ' + JSON.stringify(r));
  });
  test('ML3 genel karşı örnek: kısa başlıklı (taşmayan) düşen bölüm de eklenmeye devam eder; kayıtlı yanıtın başlığı kısaltılınca sonuç aynı (başlık uzunluğuna özel koşul yok)', async () => {
    const y2 = JSON.parse(JSON.stringify(YANIT)); y2.slide.baslik = 'Risk ve Sınırlılıklar';
    const r = await kos(OYNAT(y2, "D.yol.dusen[0].t = 'Risk ve Sınırlılıklar'; D.slides = D.slides;")); assert.equal(r.n1, r.n0 + 1, JSON.stringify(r));
  });
  test('ML4 (MASTER V3 F4) süresi geçmiş kayıtlı bilet: telafi isteği HİÇ gitmez, deste değişmez, neden tekRed = sure (öğrenci iletisi IM_YO_TR.sure)', async () => {
    const r = await kos(OYNAT(YANIT, '', true)); assert.equal(r.tek, 0, 'istek gitmedi'); assert.equal(r.n1, r.n0); assert.equal(r.red, 'sure', JSON.stringify(r));
  });
}
summary();
