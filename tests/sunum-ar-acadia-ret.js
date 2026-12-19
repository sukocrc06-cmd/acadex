/* ==========================================================================
   ACADEX — STUDENT FIRST ARCHITECTURAL RECOVERY · P1-01 ACADIA/SOHBET ÖNERİSİ HAKSIZ RET NEDENLERİ (tests/sunum-ar-acadia-ret.js)

   Gerçek kabulde (18.12.2026) sohbet editörü 0/3: üç gerçek Gemini yanıtından ikisi KULLANILABİLİR öneri taşıdığı hâlde sunucuda reddedildi:
   · S1-B2: model girdideki alan adını ("hash") çıktıya da yazdı (expected_text_hash ile aynı değer) → katı şema bütün öneriyi "tur" diye attı;
   · S1-B3: geçerli JSON'un ardından Gemini ayrı, anlamsız bir metin parçası ("の間}") döndürdü → parçalar düz birleşince JSON bozuldu → "json" reti.
   Bu dosya yalnız bu iki mekanik nedeni sınar (öneri kalitesi/anlam bekçileri DEĞİŞMEDİ: karşı örnekler ret kalır). Yeni API çağrısı yok.
   AR_SRV=<yol>: sunucu kaynağını başka bir dosyaya (ör. HEAD kopyası) çevirir; HEAD'de U1/U2 düşmeli.
   Çalıştırma:  node tests/sunum-ar-acadia-ret.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { readSource, sliceDeclaration, makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV_PATH = process.env.AR_SRV || 'supabase/functions/sunum-research/index.ts';
const SRV_JS = ts.transpileModule(process.env.AR_SRV ? fs.readFileSync(process.env.AR_SRV, 'utf8').replace(/\r\n/g, '\n') : readSource(SRV_PATH), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const AD = ['GUVENSIZ', 'ID_KONTROL', 'idHash', 'ON_ATIF', 'onSayilar', 'onAtiflar', 'ON_KAT', 'onKat', 'ON_OLUMSUZ', 'ON_FIIL', 'ON_FIIL_ES', 'ON_EK_UYARI', 'onSay', 'onFiiller', 'onKokler', 'onOlumlu', 'onKutup',
  'SD_KOMUT_BOY', 'SD_MAX_CIFT', 'SD_CIFT_BOY', 'SD_MAX_HEDEF', 'SD_MAX_AS', 'SD_AS_OGE', 'SD_HEDEF_BOY', 'SD_MAX_BASLIK', 'SD_BASLIK_BOY', 'SD_MAX_PARCA', 'SD_PARCA_BOY', 'SD_MAX_BULGU', 'SD_YENI_BOY', 'SD_MAX_YANIT',
  'SD_IS', 'SD_NIYET', 'SD_KAPSAM', 'SD_ID', 'SD_TUR', 'sdIstekTemizle', 'sdDogrula'];
const BAS = AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(SRV_JS));
const S = new Function(BAS.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n') + '\nreturn { ' + AD.join(', ') + ' };')();
const GM = /function gmMetinSec\b/.test(SRV_JS) ? new Function(sliceDeclaration(SRV_JS, 'gmMetinSec') + '\nreturn gmMetinSec;')() : null;

const M1 = 'Kentleşme hızı: Tarım alanlarından göç eden kitleler sanayi kentlerini ve büyük işçi sınıfını ortaya çıkarmıştır.';
const M2 = 'Sınıfsal ayrımlar: Fabrika sahiplerinden oluşan burjuvazi ile zor koşullarda yaşayan işçi sınıfı arasında keskin bir ayrım doğmuştur.';
const tm = () => S.sdIstekTemizle({ action: 'sohbet_duzenle', v: 1, is: 'akademik', komut: '7. asetatı daha akademik yaz; anlamı koru', gecmis: [], basliklar: [], parcalar: [], bulgular: [],
  hedefler: [{ slide_id: 's7', element_id: 'e1', hash: S.idHash(M1), tur: 't', metin: M1 }, { slide_id: 's7', element_id: 'e2', hash: S.idHash(M2), tur: 't', metin: M2 }] });
const Y1 = 'Kentleşme dinamikleri: Tarımsal alanlardan göç eden nüfus, sanayi kentlerinin ve geniş işçi sınıfının oluşumunu beraberinde getirmiştir.';
const Y2 = 'Sınıfsal ayrımlar: Fabrika sahiplerinden oluşan burjuvazi ile zor koşullarda yaşayan işçi sınıfı arasında belirgin bir ayrışma doğmuştur.';
const ham = (t) => JSON.stringify({ intent: 'edit_proposal', assistant_message: 'Öneri hazır.', clarification: null, proposal: { scope: 'slide', targets: t, evidence: [], limitations: ['Metin dışı ekleme yapılmadı.'] } });
const hedef = (id, h, y, ek) => Object.assign({ slide_id: 's7', element_id: id, expected_text_hash: h, operation: 'replace_text', replacement_text: y, reason: 'Akademik üslup.' }, ek || {});

test('U0 düzenek: istek temizlenir, temel (fazla alansız) öneri kabul edilir', () => {
  const t = tm(); assert.ok(!t.hata, JSON.stringify(t)); const v = S.sdDogrula(t, ham([hedef('e1', S.idHash(M1), Y1), hedef('e2', S.idHash(M2), Y2)]));
  assert.ok(v.plan, JSON.stringify(v)); assert.equal(v.plan.proposal.targets.length, 2);
});
test('U1 gerçek S1-B2 kusuru: expected_text_hash ile AYNI değerli fazladan "hash" alanı öneriyi reddettirmez; çıktı bilinen alanlardan kurulur (hash sızmaz)', () => {
  const t = tm(), v = S.sdDogrula(t, ham([hedef('e1', S.idHash(M1), Y1, { hash: S.idHash(M1) }), hedef('e2', S.idHash(M2), Y2, { hash: S.idHash(M2) })]));
  assert.ok(v.plan, 'eski davranış: tur reti; şimdi kabul: ' + JSON.stringify(v));
  assert.deepEqual(Object.keys(v.plan.proposal.targets[0]).sort(), ['element_id', 'expected_text_hash', 'operation', 'reason', 'replacement_text', 'slide_id'], 'çıktıda hash alanı yok');
  assert.equal(v.plan.proposal.targets[0].replacement_text, Y1);
});
test('U2 karşı örnekler: hash farklıysa, başka fazla alan varsa, hash tek başına expected_text_hash yerine geçmeye çalışırsa ret kalır (şema gevşetilmedi)', () => {
  const t = tm(), h1 = S.idHash(M1), h2 = S.idHash(M2);
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, Y1, { hash: 'baska' }), hedef('e2', h2, Y2)])).hata, 'tur', 'farklı değerli hash');
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, Y1, { hash: h1, ekstra: 1 }), hedef('e2', h2, Y2)])).hata, 'tur', 'hash + başka fazla alan');
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, Y1, { ekstra: 1 }), hedef('e2', h2, Y2)])).hata, 'tur', 'yalnız başka fazla alan');
  const eksik = hedef('e1', h1, Y1); delete eksik.expected_text_hash; assert.equal(S.sdDogrula(t, ham([Object.assign(eksik, { hash: h1 }), hedef('e2', h2, Y2)])).hata, 'tur', 'expected_text_hash eksik, yalnız hash');
  assert.equal(S.sdDogrula(t, ham([hedef('e1', 'yanlis-hash', Y1, { hash: 'yanlis-hash' }), hedef('e2', h2, Y2)])).hata, 'hedef', 'hash kopyası yanlış özet kabul ettirmez');
});
test('U3 anlam bekçileri aynen: kopya hash alanı olumsuzluk/sayı/atıf kurallarını atlatmaz', () => {
  const t = tm(), h1 = S.idHash(M1), h2 = S.idHash(M2);
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, 'Kentleşme hızı: Göç eden kitleler sanayi kentlerini ortaya çıkarmamıştır.', { hash: h1 }), hedef('e2', h2, Y2)])).hata, 'olumsuz');
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, Y1 + ' [7]', { hash: h1 }), hedef('e2', h2, Y2)])).hata, 'atif');
  assert.equal(S.sdDogrula(t, ham([hedef('e1', h1, Y1.replace('nüfus', '1850 yılında nüfus'), { hash: h1 }), hedef('e2', h2, Y2)])).hata, 'sayi');
});
test('U4 gerçek S1-B3 kusuru: geçerli JSON + anlamsız ikinci parça → JSON korunur; yapay zekâ yanıtı sunucuda artık "json" ile düşmez', () => {
  assert.ok(GM, 'gmMetinSec yok (eski sunucu)'); const js = ham([hedef('e1', S.idHash(M1), Y1), hedef('e2', S.idHash(M2), Y2)]);
  const m = GM([{ text: js }, { text: 'の間}', thoughtSignature: 'x' }]); assert.equal(m, js); assert.ok(S.sdDogrula(tm(), m).plan, 'birleşik değil ilk parça doğrulanır');
});
test('U5 karşı örnekler: JSON dışı metin, tek parça, düşünce parçası, hiç ayrışan önek olmaması davranışı değiştirmez', () => {
  assert.ok(GM); const not1 = 'Kısa not.', not2 = ' İkinci cümle.';
  assert.equal(GM([{ text: not1 }, { text: not2 }]), not1 + not2, 'düz metin: parçalar birleşir');
  assert.equal(GM([{ text: '{"a":1}' }]), '{"a":1}', 'tek parça');
  assert.equal(GM([{ text: '{"a":', thought: true }, { text: '{"a":1}' }]), '{"a":1}', 'düşünce parçası atılır');
  assert.equal(GM([{ text: '{"a":' }, { text: '1}' }]), '{"a":1}', 'parçalı geçerli JSON bütün olarak ayrışır');
  assert.equal(GM([{ text: '{"a":' }, { text: 'xx}' }]), '{"a":xx}', 'ayrışan önek yoksa metin değişmez (uydurma yok)');
  assert.equal(GM([{ text: '[1,2]' }, { text: 'zzz' }]), '[1,2]', 'dizi başlangıcı da desteklenir');
  assert.equal(GM([]), '');
});
summary();
