/* ==========================================================================
   ACADEX — STUDENT FIRST ARCHITECTURAL RECOVERY · P1-04 BİRİNCİL / YEDEK SAĞLAYICI EŞLİĞİ (tests/sunum-ar-saglayici-esligi.js)

   Soru: Gemini yazamayıp Groq yedeğine düşüldüğünde öğrencinin isteği, kullanıcı verisi ve sayısal sahiplik sözleşmesi KAYBOLUR mu?
   Gerçek işleyici (tests/_ar-kos.js = sunum-84-motor düzeneği) + taklit sağlayıcı; canlı çağrı yok. Model dağılımı/ek çağrı DEĞİŞMEDİ: Groq yedeği hâlâ en çok bir kez.
   Çalıştırma:  node tests/sunum-ar-saglayici-esligi.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { kos, G, gm, gq, hataY, YAZAR, SRV_K } = require('./_ar-kos.js');
const ts = require('typescript');
const { sliceDeclaration } = require('./_ts-extract.js');
const S4 = JSON.parse(fs.readFileSync(__dirname + '/fixtures/sunum-ar-s4.json', 'utf8'));

/* öğrencinin kendi NBD vakası + diyagram/tablo isteği + yasak; iki sağlayıcıda da aynı gövde */
/* S4 kabul isteğinin konusu (kurgusal veri notu fixture'da); ek olarak diyagram isteği + kaynak yasağı cümlesi: sağlayıcı eşliği için */
const NOT = S4.not + ' Ayrıca bir süreç diyagramı ekle. Kaynak olarak yalnızca akademik makaleleri kullan; reklam sitelerine yer verme.';
const govde = () => G({ topic: 'İki yatırım projesinin net bugünkü değer (NBD) yöntemiyle karşılaştırılması', instructions: NOT, language: 'tr', slideCount: 10, contentCount: 7 });
/* modelin YANLIŞ yazdığı hesap tablosu: iki sağlayıcı da aynı yanlışı yapsın; sunucunun bağımsız hesabı ikisinde de düzeltmeli */
const YANLIS = { title: 'NBD', cover_image: { q: '', entity: '' }, slides: [
  { title: 'Projeler Arasındaki NBD Karşılaştırması (%15)', kind: 'table', bullets: [], table: { headers: ['Proje', 'Başlangıç Yatırımı (TL)', 'Toplam PV (TL)', 'NBD (TL)'], rows: [['A', '500.000', '543.659', '43.659'], ['B', '650.000', '649.170', '-830']] }, notes: 'A pozitif, B negatif NBD.', src: [] },
  { title: 'Sonuç', kind: 'list', bullets: ['A projesi %15 iskonto oranında kârlıdır.'], notes: 'n', src: [] }] };
const oncesi = (us) => us.split('SOURCES:')[0];

test('P1 birincil (Gemini) ve yedek (Groq) kullanıcı mesajının KAYNAKSIZ bölümü (konu + kullanıcı notu + zorunlu satırlar + NBD bloğu) birebir aynıdır', async () => {
  const a = await kos(govde(), { gemini: () => gm(JSON.stringify(YANLIS)) });
  const b = await kos(govde(), { gemini: () => hataY(503), groq: () => gq(JSON.stringify(YANLIS)) });
  assert.equal(a.status, 200); assert.equal(b.status, 200, JSON.stringify(b.j).slice(0, 200));
  const ga = a.gonder.find((x) => x.p === 'gemini'), gb = b.gonder.find((x) => x.p === 'groq');
  assert.ok(ga && gb, 'her iki yol da çalıştı: ' + JSON.stringify([a.gonder.map((x) => x.p), b.gonder.map((x) => x.p)]));
  const A = oncesi(ga.us), B = oncesi(gb.us);
  assert.ok(A.length > 200 && B.length > 200);
  assert.ok(B.includes('500.000') && B.includes('280.000'), 'kullanıcının sayıları yedek yolda da var');
  assert.match(B, /USER-DATA COMPUTATION|USER DATA COMPUTATION/i, 'bağımsız NBD hesabı bloğu yedek yolda var');
  assert.ok(B.includes('akademik makaleleri'), 'kullanıcı notu (kaynak yasağı dahil) yedek yolda var');
  assert.ok(/diagram|diyagram/i.test(B), 'istenen diyagram satırı yedek yolda var');
  assert.equal(A, B, 'kaynaksız bölüm iki sağlayıcıda birebir aynı (sağlayıcıya özgü eksiltme yok)');
});
test('P2 yedek (Groq kısa istem) kural satırlarını korur: kullanıcı verisi, atıf/sayı doğruluğu, bütünlük', async () => {
  const b = await kos(govde(), { gemini: () => hataY(503), groq: () => gq(JSON.stringify(YANLIS)) });
  const gb = b.gonder.find((x) => x.p === 'groq'); assert.ok(gb);
  assert.match(gb.sys, /USER DATA/, 'USER DATA kuralı kısa istemde'); assert.match(gb.sys, /INTEGRITY/, 'INTEGRITY kuralı kısa istemde'); assert.match(gb.sys, /Label every number|Every fact/, 'sayı/olgu etiket kuralı kısa istemde');
  assert.equal(b.say.qYaz, 1, 'Groq yedeği en çok BİR kez (ek çağrı yok)'); assert.ok(b.say.gYaz <= 3);
});
test('P3 sayısal sahiplik sözleşmesi sağlayıcıdan bağımsız: iki yolda da yanlış NBD aynı bağımsız hesapla düzeltilir ve kapıya yazılır', async () => {
  const a = await kos(govde(), { gemini: () => gm(JSON.stringify(YANLIS)) });
  const b = await kos(govde(), { gemini: () => hataY(503), groq: () => gq(JSON.stringify(YANLIS)) });
  for (const r of [a, b]) { const k = r.j.engine.kapi && r.j.engine.kapi.sayiSahip; assert.ok(k, 'kapi.sayiSahip var'); assert.equal(k.durum, 'duzeltildi', JSON.stringify(k)); assert.ok(k.duzeltilen > 0); }
  const T = (r) => JSON.stringify(r.j.slides.find((s) => s.table || s.kind === 'table').table.rows);
  assert.equal(T(a), T(b), 'düzeltilmiş tablo iki sağlayıcıda aynı'); assert.ok(!T(a).includes('543.659'), 'yanlış değer teslimde yok');
});
test('P4 karşı örnek: ayrışmayan kullanıcı senaryosunda iki yol da sessizce "doğrulandı" demez (cozulemedi/uygulanmadi), yeni model çağrısı yok', async () => {
  const bel = { not: 'Bir projenin yaklaşık maliyeti ve getirisi konusunda genel bir sunum hazırla.' };
  const a = await kos(G({ instructions: bel.not, language: 'tr' }), { gemini: () => gm(JSON.stringify(YAZAR)) });
  const b = await kos(G({ instructions: bel.not, language: 'tr' }), { gemini: () => hataY(503), groq: () => gq(JSON.stringify(YAZAR)) });
  for (const r of [a, b]) { const k = r.j.engine.kapi && r.j.engine.kapi.sayiSahip; assert.ok(!k || k.durum !== 'dogrulandi', 'hesap senaryosu yokken doğrulandı denmez: ' + JSON.stringify(k)); }
  assert.equal(b.say.qYaz, 1);
});
test('P5 karşı örnek: NBD istendi ama senaryo sayıları ayrışmıyorsa "hesap yok" kaydı KAPANMAZ (hesabı doğrulayan bağımsız sonuç yok)', async () => {
  const eksik = G({ topic: 'Bir Yatırımın NBD ile Değerlendirilmesi', instructions: 'Bir yatırım projesinin NBD hesabını ve yorumunu göster; veriler: yatırım yüksek, nakit girişleri düzenli, iskonto oranı makul.', language: 'tr' });
  for (const o of [{ gemini: () => gm(JSON.stringify(YANLIS)) }, { gemini: () => hataY(503), groq: () => gq(JSON.stringify(YANLIS)) }]) {
    const r = await kos(eksik, o), kp = r.j.engine.kapi || {};
    assert.ok(!(kp.sayiSahip && kp.sayiSahip.hesapKapandi), 'kapatma yok: ' + JSON.stringify(kp.sayiSahip)); assert.ok(!kp.sayiSahip || (kp.sayiSahip.durum !== 'dogrulandi' && kp.sayiSahip.durum !== 'duzeltildi'), JSON.stringify(kp.sayiSahip));
  }
});
test('P6 hesapKapat (canlı S4 REQUIRED_DATA_MISSING): yalnız bağımsız doğrulanmış/düzeltilmiş NBD için "hesap_asetati_yok" kapanır; başka durumlarda kapanmaz', () => {
  const js = ts.transpileModule(SRV_K, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const hk = new Function(sliceDeclaration(js, 'hesapKapat') + '\nreturn hesapKapat;')();
  const E = (olcu, neden) => ({ olcu, neden: neden || 'hesap_asetati_yok' }), ok = { durum: 'duzeltildi', kontrol: 24 };
  assert.equal(hk(ok, [E('NBD')]), 1); assert.equal(hk({ durum: 'dogrulandi', kontrol: 3 }, [E('NPV'), E('Net Present Value'), E('net bugünkü değer')]), 3, 'ad çeşitleri');
  assert.equal(hk(ok, [E('NBD'), E('Debt ratio')]), 1, 'yalnız NBD kapanır, başka ölçü kalır');
  assert.equal(hk(ok, [E('NBD', 'girdi_yok')]), 0, 'başka neden kapanmaz');
  assert.equal(hk(ok, [E('Debt to equity ratio')]), 0); assert.equal(hk(ok, [E('NBDX')]), 0, 'ad sınırı: NBDX NBD değil'); assert.equal(hk(ok, [E('pnbd')]), 0);
  for (const durum of ['cozulemedi', 'uygulanmadi']) assert.equal(hk({ durum, kontrol: 24 }, [E('NBD')]), 0, durum + ': bağımsız doğrulama yok');
  assert.equal(hk({ durum: 'duzeltildi', kontrol: 0 }, [E('NBD')]), 0, 'hiç hücre denetlenmediyse kapanmaz'); assert.equal(hk(null, [E('NBD')]), 0); assert.equal(hk(ok, null), 0); assert.equal(hk(ok, []), 0);
});
summary();
