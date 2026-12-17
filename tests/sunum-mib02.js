/* ==========================================================================
   ACADEX — MIB-02 ÜRÜN DÜZELTMELERİ (tests/sunum-mib02.js)

   NEDEN VAR (16.12.2026): MIB-01 canlı karşılaştırması (231 gerçek çağrı) model değil ÜRÜN kuralı kusurları buldu. Bu dosya onları MIB-01'in
   GERÇEK model yanıtlarıyla (tests/fixtures/sunum-mib02.json, ağsız yeniden oynatma) ve TR/EN karşı örneklerle tutar; her madde için mutasyon da var.
     M02-01  istemci onDenetle yön bekçisi BAĞLAMSAL (onYonBaglam): doğru kısaltmalar (131/133/146/147/148/150) geçer; ters yön, yönsüz/karşılaştırmasız
             kalan iddia, düşen referans ("than B", "B'den daha"), koşul ve olumsuzluk hâlâ red.
     M02-02  sayı çıkarıldıktan sonra yarım cümle / yalnız kalan birim (54|1 "of  due to", 55|1 "of USD", 142|0 "reached in 2023.") istemci ve sunucuda
             'cumle'; sayı çıkarılırken atıf düşmez ('atifdus'). onCumleKirik istemci = sunucu.
     M02-03  kanıtlı öneri kanıttaki değeri başka fiziksel boyutla yazamaz (güç ↔ enerji, yüzde ↔ yüzde puan: 'birim'); source_qualified atfı korur ve
             metne gerçek nitelik ekler (124/130 yalnız atfı silmişti: 'atifdus' / 'etkisiz'). onBirimCelis istemci = sunucu.
     M02-04  FILLER_TEXT yerelde, model çağrısız ve kayıpsız (onDolgu → onYerel 'dolgu'); bilgi taşıyan cümleye dokunulmaz.
   NE SINAMAZ: saf Node (ağ/model/Chrome yok). Model kalitesini değil, ürünün kabul/ret kuralını kanıtlar. Gerçek akış (imPlan → imUygula) ayrı.
   Çalıştırma:  node tests/sunum-mib02.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-mib02.json'), 'utf8')).vaka;
const ink = readSource('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts', SRV = readSource(SRV_PATH);
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };

/* ---------- istemci düzeneği 1: LONG_BULLETS (tests/sunum-akilli-onarim.js kurulumu; o dosyanın kendisinden okunur) ---------- */
const AO = readSource('tests/sunum-akilli-onarim.js');
const aoKur = (inkSrc) => { let k = AO.slice(AO.indexOf("const assert = require('node:assert/strict');"), AO.indexOf("\ntest('A1 "));
  if (inkSrc) { const i = k.indexOf("const ink = "); assert.ok(i >= 0, 'akilli-onarim ink satırı'); k = k.replace(/const ink = [^\n]+\n/, 'const ink = __INK;\n'); }
  return new Function('require', '__dirname', 'global', '__INK', k + '\n;return { kur, deste, bul: (F, kod) => F.qaListe(F.deck).bulgu.filter((x) => x.code === kod)[0] };')(require, __dirname, global, inkSrc); };
const A1 = aoKur();
const IKINCI = { tr: 'Sonuçlar düzenli aralıklarla gözden geçirilir.', en: 'Results are reviewed at regular intervals.' };
const uzunDenetle = (O, eski, yeni, dil) => { const ik = IKINCI[dil]; const F = O.kur({ deck: O.deste([eski, ik], [], { lang: dil }) }), x = O.bul(F, 'LONG_BULLETS'); assert.ok(x, 'LONG_BULLETS bulgusu: ' + eski.slice(0, 40));
  const T = F.onHedef(x, F.deck); return F.onDenetle({ tur: 'wording_only', onarim: true, notaTasi: true, hedefler: [{ element_id: 'u1', expected_text_hash: T.metinHash, replacement_text: yeni + '\n' + ik }], kanit: [], korunan: [], eklenen: [], sinir: [] }, T, F.deck); };

/* ---------- istemci düzeneği 2: UNVERIFIED_NUMBERS / FILLER_TEXT (tests/sunum-93-denetim.js kurulumu) ---------- */
const DN = readSource('tests/sunum-93-denetim.js');
const dnKur = () => { const k = DN.slice(DN.indexOf("const ink = readSource('js/acadex-ink.js');"), DN.indexOf('/* ====================================================================== F1'));
  return new Function('require', 'readSource', 'sliceDeclaration', 'loadFromSource', 'ts', 'assert', k + '\n;return { kur, kay, deste, uyar, bulgular, fabKur, ink };')(require, readSource, sliceDeclaration, require('./_ts-extract.js').loadFromSource, ts, assert); };
const D2 = dnKur();

/* ---------- sunucu: onIstekTemizle + onDogrula (+ MIB-02 yardımcıları) ---------- */
const SRV_AD = ['GUVENSIZ', 'ID_KONTROL', 'idHash', 'idBayt', 'ID_NEDEN', 'ON_UYUM', 'jsonCoz', 'jsonOnar', 'ON_MAX_HEDEF', 'ON_KOD', 'ON_TUR', 'ON_ALAN', 'ON_ATIF', 'onSayilar', 'onAtiflar', 'onIstekTemizle',
  'ON_KAT', 'onKat', 'ON_OLUMSUZ', 'ON_FIIL', 'ON_FIIL_ES', 'ON_EK_UYARI', 'onSay', 'onFiiller', 'onKokler', 'onOlumlu', 'onKutup', 'onCumleKirik', 'onBirimCelis', 'onDogrula'];
const srvKur = (src) => { const J = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const B = SRV_AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(J)); assert.ok(B.includes('onCumleKirik') && B.includes('onBirimCelis'), 'sunucu MIB-02 yardımcıları');
  return new Function(B.map((n) => sliceDeclaration(J, n)).join('\n\n') + '\nreturn {' + B.join(',') + '};')(); };
const S = srvKur(SRV);
const srvDene = (Sx, v, oneri, tur, kanitIlk) => { const body = Object.assign({ action: 'icerik_onar', v: 1, dil: /[çğışöü]/i.test(v.istek.hedefler[0].metin) ? 'tr' : 'en' }, JSON.parse(JSON.stringify(v.istek)));
  if (v.cikar && !body.cikar) body.cikar = v.cikar; const tm = Sx.onIstekTemizle(body); assert.ok(!tm.hata, 'istek temiz: ' + tm.hata); const p0 = tm.parcalar[0];
  const o = { issue_code: tm.kod, proposal_type: tur, targets: [{ element_id: tm.hedefler[0].element_id, expected_text_hash: tm.hedefler[0].hash, replacement_text: oneri }], evidence: kanitIlk && p0 ? [{ sid: p0.sid, pid: p0.pid }] : [], preserved_facts: [], added_facts: [], reason: 'r', limitations: [] };
  const r = Sx.onDogrula(tm, JSON.stringify(o)); return r.hata ? r.hata : 'kabul'; };

/* ---------- istemci yardımcıları (saf; sunucu kopyasıyla davranış eşliği) ---------- */
const kesI = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, a); const j = ink.indexOf(b, i); assert.ok(j > i, b); return ink.slice(i, j); };
const CI = new Function(kesI('  var onCumleKirik = function', '  var onBirimCelis = function') + kesI('  var onBirimCelis = function', '  /* #93 metin son */') + ';return { onCumleKirik, onBirimCelis };')();

/* ====================================================================== M02-01 ====================================================================== */
const YON6 = ['131|0', '133|0', '146|0', '147|0', '148|0', '150|0'];
test('M02-01a gerçek MIB-01 kayıtları: altı doğru kısaltma (yön bekçisinin eski gereksiz reddi) artık geçer; 73|0 kapsam daraltması "ad" reddinde kalır', () => {
  YON6.forEach((k) => { const v = FX[k]; assert.equal(uzunDenetle(A1, v.eski, v.oneri, 'tr'), null, k + ' (' + v.kol + '): ' + v.oneri.slice(0, 60)); });
});
const O146 = FX['146|0'].eski, O131 = FX['131|0'].eski;
const YON_KARSI = [
  ['TR ters yön', O146, O146.replace('artmaya başladığında', 'azalmaya başladığında').replace(' ve bu yöntemler genelleme yeteneğini belirgin biçimde iyileştirir', '; bu yöntemler genellemeyi iyileştirir'), 'tr'],
  ['TR yön sözcüğü düşer, çapası (doğrulama hatası) kalır', O146, 'Aşırı öğrenmeyi önlemek için L1 ve L2 düzenlemesi veya doğrulama hatası değiştiğinde eğitimi durduran erken durdurma uygulanabilir; bu yöntemler genelleme yeteneğini iyileştirir. [6]', 'tr'],
  ['TR "daha" düşer, nitelikler kalır', O131, 'Klasik makine öğrenmesi yöntemleri özellik başına yaklaşık 50-100 veri noktası ile çalışırken, derin öğrenme modelleri binlerce veri noktasına ihtiyaç duyar; bu nedenle küçük veri setlerinde klasik yöntemler pratik, hızlı ve yorumlanması kolay bir başlangıç noktasıdır. [2]', 'tr'],
  ['TR referans düşer ("modellerinden daha")', 'Küçük veri setlerinde klasik yöntemler derin öğrenme modellerinden daha hızlı eğitilir ve yorumlanması da genellikle çok daha kolaydır, bu da proje takvimini ve bütçeyi belirgin biçimde rahatlatır. [2]', 'Küçük veri setlerinde klasik yöntemler daha hızlı eğitilir ve yorumlanması daha kolaydır, bu da takvimi ve bütçeyi rahatlatır. [2]', 'tr'],
  ['EN referans düşer ("than the base case")', 'Under a lower discount rate, the project delivers a considerably higher net present value than under the base-case scenario, because future cash flows are discounted much less heavily over the full horizon. [2]', 'Under a lower discount rate, the project delivers a higher net present value because future cash flows are discounted less heavily. [2]', 'en'],
  ['EN karşılaştırma düşer, iki taraf kalır', 'Classroom environments generated substantially larger effects than laboratory settings in the included studies, which suggests that context matters considerably for the observed learning outcomes overall. [3]', 'Classroom environments and laboratory settings generated effects in the included studies; context matters for learning outcomes. [3]', 'en'],
  ['EN ters yön', 'Revenue grew steadily across all regions during the reporting period, driven mainly by strong subscription renewals and a modest increase in average contract value per customer account. [1]', 'Revenue fell across all regions during the reporting period, driven mainly by subscription renewals and average contract value. [1]', 'en']];
const YON_GECER = [
  ['TR referans korunur, ikinci "daha" eşgüdümle', 'Küçük veri setlerinde klasik yöntemler derin öğrenme modellerinden daha hızlı eğitilir ve yorumlanması da genellikle çok daha kolaydır, bu da proje takvimini ve bütçeyi belirgin biçimde rahatlatır. [2]', 'Küçük veri setlerinde klasik yöntemler derin öğrenme modellerinden daha hızlı eğitilir ve daha kolay yorumlanır, bu da takvimi ve bütçeyi rahatlatır. [2]', 'tr'],
  ['TR yan cümlesiyle düşen yön ("düşüş … sert")', 'Fiyatlar yükseldikçe talep belirgin biçimde azalır ve bu düşüş özellikle düşük gelirli hanelerde çok daha sert hissedilir, bu nedenle politika tasarımında gelir grupları ayrıca ele alınmalıdır. [4]', 'Fiyatlar yükseldikçe talep azalır; düşüş düşük gelirli hanelerde daha sert hissedilir. [4]', 'tr'],
  ['EN referans korunur', 'Under a lower discount rate, the project delivers a considerably higher net present value than under the base-case scenario, because future cash flows are discounted much less heavily over the full horizon. [2]', 'Under a lower discount rate, the project delivers a higher net present value than under the base case, because future cash flows are discounted less heavily. [2]', 'en'],
  ['EN yön korunur, ayrıntı düşer', 'Revenue grew steadily across all regions during the reporting period, driven mainly by strong subscription renewals and a modest increase in average contract value per customer account. [1]', 'Revenue grew across all regions during the reporting period, driven by subscription renewals. [1]', 'en']];
test('M02-01b karşı örnekler: ters yön, yönsüz/karşılaştırmasız kalan iddia ve düşen referans "yon"; koşul ve olumsuzluk eski kurallarında kalır; anlamı koruyan kısaltmalar geçer (TR/EN)', () => {
  YON_KARSI.forEach(([ad, a, b, dil]) => assert.equal(uzunDenetle(A1, a, b, dil), 'yon', ad));
  YON_GECER.forEach(([ad, a, b, dil]) => assert.equal(uzunDenetle(A1, a, b, dil), null, ad));
  assert.equal(uzunDenetle(A1, 'Eğer veri seti küçükse klasik makine öğrenmesi yöntemleri derin öğrenme modellerine göre genellikle daha pratik, daha hızlı eğitilebilen ve yorumlanması daha kolay bir başlangıç noktasıdır. [2]', 'Klasik makine öğrenmesi yöntemleri derin öğrenmeye göre daha pratik, hızlı ve kolay yorumlanan bir başlangıç noktasıdır. [2]', 'tr'), 'kosul', 'koşul silinemez');
  assert.equal(uzunDenetle(A1, 'Training should be stopped early when validation error starts to increase, which prevents the model from overfitting to noise in the training data and improves generalisation substantially. [6]', 'Training should be stopped early, which prevents overfitting to noise in the training data and improves generalisation. [6]', 'en'), 'kosul');
  assert.equal(uzunDenetle(A1, O146, 'Aşırı öğrenmeyi önlemek için L1 ve L2 düzenlemesi veya doğrulama hatası artınca eğitimi durduran erken durdurma uygulanabilir; bu yöntemler genelleme yeteneğini iyileştirmez. [6]', 'tr'), 'olumsuz');
});
test('M02-01-M mutasyon: bağlamsal denetim eski sayım eşitliğine dönerse altı gerçek kısaltma yeniden "yon" reddi alır', () => {
  const m = degis(ink, [["if (gev && (onYonBaglam(ynE.t, ynY.t) || ynY.A > ynE.A || ynY.Z > ynE.Z)) return 'yon';",
    "if (gev && (onSay(ON_KARSI, y) < onSay(ON_KARSI, eski) || onSay(ON_UST, eski) !== onSay(ON_UST, y) || onSay(ON_ALT, eski) !== onSay(ON_ALT, y) || onYonSay(ON_YON_ART, ynE.t) !== onYonSay(ON_YON_ART, ynY.t) || onYonSay(ON_YON_AZ, ynE.t) !== onYonSay(ON_YON_AZ, ynY.t) || ynY.A > ynE.A || ynY.Z > ynE.Z)) return 'yon';"]]);
  const AM = aoKur(m); YON6.forEach((k) => { const v = FX[k]; assert.equal(uzunDenetle(AM, v.eski, v.oneri, 'tr'), 'yon', 'eski davranış ' + k); });
});

/* ====================================================================== M02-02 ====================================================================== */
test('M02-02a gerçek MIB-01 yanıtları (sunucu onDogrula): 54|1 "of  due to", 55|1 "of USD", 142|0 "reached in 2023." artık "cumle"; MIB-01\'de üçü de kabul edilmişti', () => {
  ['54|1', '55|1', '142|0'].forEach((k) => { const v = FX[k]; assert.equal(srvDene(S, v, v.oneri, 'wording_only'), 'cumle', k); });
  assert.equal(FX['54|1'].k2_mib01, 'kabul'); assert.equal(FX['142|0'].k2_mib01, 'kabul');
});
test('M02-02b karşı örnekler: sayıyı yan cümlesiyle çıkaran öneri geçer; atıfsız kalan geçmez ("atifdus"); atıflı ama yarım cümle "cumle" (sunucu, EN)', () => {
  const v = FX['54|1'];
  assert.equal(srvDene(S, v, 'At a lower discount rate of 7%, the project yields a higher net present value due to reduced discounting.\nAt a higher discount rate of 11%, the net present value decreases as future cash flows are discounted more heavily. [1, 2, 3, 5]', 'wording_only'), 'kabul');
  const w = FX['142|0'];
  assert.equal(srvDene(S, w, 'National breast screening uptake was reported for 2023.', 'wording_only'), 'atifdus');
  assert.equal(srvDene(S, w, 'National breast screening uptake was reported for 2023 at an unconfirmed level. [1]', 'wording_only'), 'kabul');
  assert.equal(srvDene(S, w, 'National breast screening uptake reached in 2023. [1]', 'wording_only'), 'cumle');
});
const CUMLE = [
  ['At a lower rate, NPV reaches 74,205 USD due to discounting.', 'At a lower rate, NPV reaches  due to discounting.', ['74,205'], true],
  ['The plant produced 412 GWh in 2023 [2].', 'The plant produced GWh in 2023 [2].', ['412'], true],
  ['Uptake was about 72% among women [1].', 'Uptake was about among women [1].', ['72'], true],
  ['Kentte talep 2023\'te %72\'ye ulaştı [1].', 'Kentte talep 2023\'te ulaştı [1].', ['72'], true],
  ['Proje maliyeti yaklaşık 200 milyon dolara çıktı [2].', 'Proje maliyeti yaklaşık dolara çıktı [2].', ['200'], true],
  ['Proje maliyeti yaklaşık 200 milyon dolara çıktı [2].', 'Proje maliyeti yükseldi [2].', ['200'], false],
  ['Kentte 2023 yılında 412 yeni otobüs hizmete girdi [1]', 'Kentte 2023 yılında yeni otobüsler hizmete girdi [1]', ['412'], false],
  ['In 2023 the city put 412 new buses into service [1]', 'In 2023 the city put new buses into service [1]', ['412'], false],
  ['NPV of 74,205 USD at 7% is higher than at 11%.', 'NPV at 7% is higher than at 11%.', ['74,205'], false]];
test('M02-02c onCumleKirik genel kural (TR/EN; tek tümcecik değil): yalnız kalan birim, tümleçsiz edat/fiil, yönelme ekli sayının düştüğü "ulaştı"; temiz çıkarma geçer. İstemci = sunucu', () => {
  CUMLE.forEach(([a, b, d, bek]) => { assert.equal(CI.onCumleKirik(a, b, d), bek, 'istemci: ' + b); assert.equal(S.onCumleKirik(a, b, d), bek, 'sunucu: ' + b); });
});
test('M02-02d istemci onDenetle (gerçek dilimler): sayıyı çıkarıp cümleyi yarım bırakan model önerisi "cumle", atfı düşüren "atifdus"; temiz çıkarma geçer', () => {
  const { kur, kay, deste, uyar, bulgular } = D2;
  const SAT = 'Ulusal tarama katılımı 2023 yılında %72 düzeyine ulaştı [1]', IK = 'Tarama programı il sağlık müdürlükleri tarafından yürütülüyor.';
  const d = uyar(deste([SAT, IK], [kay('https://a.org/1', ['Tarama programı il sağlık müdürlüklerince yürütülüyor ve katılım her yıl raporlanıyor.'])], { bag: [1] }), [SAT]);
  const F = kur({ deck: d }), x = bulgular(F, 'UNVERIFIED_NUMBERS')[0]; assert.ok(x, 'bulgu'); const T = F.onHedef(x, F.deck); assert.deepEqual(F.onSayiCikar(T, F.deck).ham, ['72']);
  const dn = (y) => F.onDenetle({ tur: 'wording_only', motor: 'groq', secenek: 'model', onarim: true, hedefler: [{ element_id: T.elId, expected_text_hash: T.metinHash, replacement_text: y + '\n' + IK }], kanit: [], korunan: [], eklenen: [], neden: '', sinir: [] }, T, F.deck);
  assert.equal(dn('Ulusal tarama katılımı 2023 yılında % düzeyine ulaştı [1]'), 'cumle');
  assert.equal(dn('Ulusal tarama katılımı 2023 yılında raporlandı'), 'atifdus');
  assert.equal(dn('Ulusal tarama katılımı 2023 yılında raporlandı [1]'), null);
});
test('M02-02-M mutasyon: istemci ve sunucu cümle bütünlüğü satırı kaldırılırsa gerçek bozuk yanıtlar yeniden geçer', () => {
  const Sm = srvKur(degis(SRV, [['      if (dusen.length && typeof onCumleKirik === "function" && onCumleKirik(h.metin, y, dusen)) return { hata: "cumle" };      /* MIB-02 M02-02 */\n', '']]));
  ['54|1', '55|1'].forEach((k) => assert.equal(srvDene(Sm, FX[k], FX[k].oneri, 'wording_only'), 'kabul', 'eski davranış ' + k));
});

/* ====================================================================== M02-03 ====================================================================== */
test('M02-03a gerçek MIB-01 B-M15 yanıtları (sunucu): 124 (yanlış GW kalır + atıf düşer) artık "birim", 130 (birim düzelir ama atıf düşer) "atifdus"; ikisi MIB-01\'de kabul edilmişti; 126/128 doğru % düzeltmesi kabul kalır', () => {
  assert.equal(srvDene(S, FX['124|0'], FX['124|0'].oneri, 'source_qualified', true), 'birim'); assert.equal(FX['124|0'].k2_mib01, 'kabul');
  assert.equal(srvDene(S, FX['130|0'], FX['130|0'].oneri, 'source_qualified', true), 'atifdus');
  assert.equal(srvDene(S, FX['126|0'], FX['126|0'].oneri, 'source_qualified', true), 'kabul'); assert.equal(srvDene(S, FX['128|0'], FX['128|0'].oneri, 'source_qualified', true), 'kabul');
});
test('M02-03b birim boyutu: kaynak "1 gigavatsaat" iken GW\'ı kaynakla "nitelemek" red ("birim"); GWh\'ye düzelten öneri kabul; yalnız atıf değişen source_qualified "etkisiz"; % ↔ yüzde puan', () => {
  const v = FX['121|0'];
  assert.equal(srvDene(S, v, 'Depolama sektörü, sektör açıklamasına göre yıl sonunda 1 GW kapasiteye ve yaklaşık 200 milyon dolarlık yatırıma ulaşıyor. [2]', 'source_qualified', true), 'birim');
  assert.equal(srvDene(S, v, 'Depolama sektörü yıl sonunda 1 GWh kapasiteye ve yaklaşık 200 milyon dolarlık yatırıma ulaşıyor. [2]', 'fact_revision', true), 'kabul');
  assert.equal(srvDene(S, v, 'Depolama sektörü, sektör açıklamasına göre yıl sonunda 1 GWh kapasiteye ve yaklaşık 200 milyon dolarlık yatırıma ulaşıyor. [2]', 'source_qualified', true), 'kabul');
  const dz = JSON.parse(JSON.stringify(FX['126|0'])); dz.istek.hedefler[0].metin = 'In 2024, 38% of small businesses failed because they ran out of cash reserves or could not raise capital. [3]'; dz.istek.hedefler[0].hash = S.idHash(dz.istek.hedefler[0].metin);
  assert.equal(srvDene(S, dz, dz.istek.hedefler[0].metin.replace(' [3]', '  [3]'), 'source_qualified', true), 'etkisiz', 'yalnız boşluk/atıf değişen niteleme');
  assert.equal(srvDene(S, dz, 'In 2024, according to recent small business data, 38% of small businesses failed because they ran out of cash reserves or could not raise capital. [3]', 'source_qualified', true), 'kabul', 'gerçek nitelik + atıf');
  const f = FX['126|0']; assert.equal(srvDene(S, f, 'In 2024, according to recent small business data, 38 percentage points of small businesses failed because they ran out of cash reserves or could not raise capital. [3]', 'source_qualified', true), 'birim');
  const B = [['1 GW', 'kapasite 1 gigavatsaat', true], ['1 GWh', 'kapasite 1 gigavatsaat', false], ['38 percentage points', '38% of businesses', true], ['%38', '38% of businesses', false], ['500 MW', '500 megawatt-hours stored', true], ['500 MW', 'a 500 MW plant', false], ['12 puan', '%12 artış', true]];
  B.forEach(([y, p, bek]) => { assert.equal(CI.onBirimCelis(y, p), bek, 'istemci ' + y + ' / ' + p); assert.equal(S.onBirimCelis(y, p), bek, 'sunucu ' + y + ' / ' + p); });
});
test('M02-03-M mutasyon: sunucu birim ve source_qualified kuralları kaldırılırsa GW nitelemesi ve 124 yeniden kabul edilir', () => {
  const src = SRV.split('\n').filter((l) => !/MIB-02 M02-03/.test(l) || /^const onBirimCelis|^\/\* MIB-02 M02-03: kanıttaki/.test(l)).join('\n')
    .replace(/    if \(j\.proposal_type === "source_qualified"\) \{ if \(onAtiflar\(h\.metin\)[^\n]*\n/, '');
  const Sm = srvKur(src);
  assert.equal(srvDene(Sm, FX['124|0'], FX['124|0'].oneri, 'source_qualified', true), 'kabul', 'eski davranış 124');
  assert.equal(srvDene(Sm, FX['121|0'], 'Depolama sektörü, sektör açıklamasına göre yıl sonunda 1 GW kapasiteye ve yaklaşık 200 milyon dolarlık yatırıma ulaşıyor. [2]', 'source_qualified', true), 'kabul', 'eski davranış GW');
});

/* ====================================================================== M02-04 ====================================================================== */
test('M02-04a FILLER_TEXT yerel çözüm (model çağrısı yok): kalıp öbeği/cümlesi silinir, öteki metin aynen; bilgi taşıyan (sayı, [n], koşul, neden) cümleye dokunulmaz', () => {
  const { kur, deste, bulgular } = D2;
  const dene = (satirlar, dil) => { const d = deste(satirlar, [], { lang: dil }); const F = kur({ deck: d }), x = bulgular(F, 'FILLER_TEXT')[0]; if (!x) return { yok: 1 };
    const T = F.onHedef(x, F.deck), L = F.onYerel(T, F.deck), P = Array.isArray(L) ? L.filter((q) => q.secenek === 'dolgu')[0] : null; if (!P) return { P: null };
    return { P, red: F.onDenetle(P, T, F.deck), yeni: P.hedefler[0].replacement_text, ag: 0 }; };
  let r = dene(['In today\'s world, fraud detection models flag about 0.2% of card transactions for review [3]', 'Analysts confirm each flagged case within 24 hours.'], 'en');
  assert.equal(r.red, null); assert.equal(r.yeni.split('\n')[0], 'Fraud detection models flag about 0.2% of card transactions for review [3]');
  r = dene(['Erken durdurma kritik bir rol oynar. Doğrulama hatası arttığında eğitim durdurulur [6]', 'L1 ve L2 düzenlemesi model karmaşıklığını sınırlar.'], 'tr');
  assert.equal(r.red, null); assert.equal(r.yeni.split('\n')[0], 'Doğrulama hatası arttığında eğitim durdurulur [6]');
  r = dene(['Makine öğrenmesi günümüzde giderek önem kazanmaktadır.', 'L1 ve L2 düzenlemesi model karmaşıklığını sınırlar.', 'Erken durdurma doğrulama hatası artınca eğitimi keser.'], 'tr');
  assert.equal(r.red, null); assert.ok(r.P.kaldir, 'yalnız kalıptan oluşan madde çıkarılır (onaylı)'); assert.equal(r.yeni.split('\n').length, 2);
  r = dene(['Regularization plays a crucial role because it limits model complexity [6]', 'Early stopping halts training when validation error rises.'], 'en'); assert.equal(r.P, null, 'neden + atıf: yerel silme yok');
  r = dene(['Düzenleme, veri azsa kritik bir rol oynar [6]', 'Erken durdurma doğrulama hatası artınca eğitimi keser.'], 'tr'); assert.equal(r.P, null, 'koşul + atıf: yerel silme yok');
});
test('M02-04c gerçek MIB-01 B-M20 dolgu maddesi: QA bulgusu ve yerel çözüm durumu (model yeni olgu yazmıştı: "Düzenleme teknikleri … uygulanabilir")', () => {
  const { kur, deste, bulgular } = D2; const sat = ['Bu konu gerçekten çok önemli ve dikkat edilmesi gereken bir husustur.', 'L1 ve L2 düzenlemesi model karmaşıklığını sınırlar.', 'Erken durdurma doğrulama hatası artınca eğitimi keser.'];
  const d = deste(sat, [], { lang: 'tr' }), F = kur({ deck: d }), x = bulgular(F, 'FILLER_TEXT')[0];
  /* BİLİNEN AÇIK (raporda): istemci QK_DOLGU (sunucu UR_DOLGU kopyası) bu cümleyi dolgu saymaz; Grup B bulguyu yapay enjekte etmişti. Ürün bu maddeye FILLER_TEXT üretmez,
     dolayısıyla ne yerel ne model onarımı tetiklenir. Kalıp listesi iki kopya birlikte değişmeden genişletilmedi. Model yolu M02-10 kuralıyla korunur. */
  assert.equal(x, undefined, 'durum değişirse rapor ve bu test güncellenir');
});
test('M02-04b imPlan FILLER_TEXT için önce yerel işi (imDolgu) dener; model işi yalnız yerel çözüm yoksa', () => {
  assert.ok(/else if \(x\.code === 'FILLER_TEXT'\) \{ p = imDolgu\(d, x\);/.test(ink), 'imPlan yerel dalı');
  const i = ink.indexOf("else if (x.code === 'FILLER_TEXT') { p = imDolgu(d, x);"), j = ink.indexOf("if (!p && ON_MODELE[x.code] && !IM_MODEL_YOK[x.code]", i); assert.ok(i > 0 && j > i, 'yerel dal model dalından önce');
});

/* ====================================================================== M02-05 ====================================================================== */
const M18 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-mib02.json'), 'utf8')).m18;
const TE = new Function('arr', 'idCumle', kesI('  var IM_KARSIT = ', '  var imTekSayi = function') + kesI('  var imTekSayi = function', '\n') + '\n;return imTekEksik;')(
  (x) => (Array.isArray(x) ? x : []), (t) => String(t || '').split(/;\s*|[.!?]\s+(?=[A-Z0-9])/).filter(Boolean).map((c) => ({ t: c })));
const M18_N = { 1: 's1', 2: 's2' }, M18_REG = { s1: { parca: M18.kaynaklar[0].parca.map((m) => ({ metin: m })) }, s2: { parca: M18.kaynaklar[1].parca.map((m) => ({ metin: m })) } };
test('M02-05a gerçek MIB-01 B-M18 (eksik bölüm asetatı): iki Gemini yanıtında atlanan 100/0 karşıt değerleri yerelde bulunur (kısmi); 120b yanıtı eksiksiz → boş', () => {
  assert.deepEqual(TE(M18.yanit['151|G'], M18_N, M18_REG), ['100', '0']);
  assert.deepEqual(TE(M18.yanit['153|G'], M18_N, M18_REG), ['100', '0']);
  assert.deepEqual(TE(M18.yanit['152|Q'], M18_N, M18_REG), []);
  assert.deepEqual(TE(['Accuracy rose to 95% in 2023 [1]', 'Sensitivity reached 80% [1]'], { 1: 'a' }, { a: { parca: [{ metin: 'Accuracy rose to 95% in 2023. Sensitivity reached 80% and specificity 70%.' }] } }), [], 'karşıtlık işareti yoksa eksik denmez');
});
test('M02-05b eksik değer önizlemede (iki yol) ve otomatik yolun teşhisinde (yalnız sayı) görünür; sunucu tek asetat istemi karşıt değerleri istemekte', () => {
  assert.equal((ink.match(/data-im-eksik/g) || []).length, 2);
  assert.ok(ink.includes('eksik: imTekEksik(B, N, reg)'));
  assert.ok(ink.includes('d.yol.tekEksik = arr(h.eksik).length || 0;'));
  assert.ok(SRV.includes('keep the contrasted values of that sentence too'));
});

/* ====================================================================== M02-06 ====================================================================== */
const SRV_LF = SRV.replace(/\r\n/g, '\n'), cutS = (a, b, src) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const b96Kur = (src) => new Function(ts.transpileModule(cutS('const B96: any = (() => {', '/* #96 son */', src), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText + ';return B96;')();
const SEMA = '{"title":"short deck title","notes":"","src":[1]}]}', gKur = (B, konu, tal, dil, req) => B.hazirla(konu, tal, dil, 10, 7, [], SEMA, req ? B.reqDogrula(req, tal) : undefined).G;
const TIP_TAL = 'Direnç mekanizmalarını (enzimatik yıkım, hedef değişikliği, efluks pompaları, azalmış geçirgenlik) bir tabloda karşılaştır. Küresel yük verilerini kaynaklı ver ve çalışmaların kapsamını abartma. Akılcı antibiyotik kullanımı ilkelerini ve bir sınırlılıklar bölümünü ekle.';      /* Faz 4 tıp isteği (v3f4-kabul 20-tip) birebir */
const TIP_REQ = [{ name: 'Direnç mekanizmaları', quote: 'Direnç mekanizmalarını (enzimatik yıkım, hedef değişikliği, efluks pompaları, azalmış geçirgenlik) bir tabloda karşılaştır.', dims: ['comparison'], out: ['table'] },
  { name: 'Küresel yük verileri', quote: 'Küresel yük verilerini kaynaklı ver', dims: ['evidence'], out: [] }, { name: 'Akılcı antibiyotik kullanımı ilkeleri', quote: 'Akılcı antibiyotik kullanımı ilkelerini', dims: ['definition'], out: [] }];
const TIP_SL = [{ title: 'Direnç mekanizmaları', bullets: ['Enzimatik yıkım: beta-laktamaz enzimi antibiyotiği parçalar [1]', 'Efluks pompaları ilacı hücre dışına atar ve iç derişimi düşürür [1]'] },
  { title: 'Küresel yük verileri', bullets: ['Küresel yük verileri 2019\'da 1,27 milyon doğrudan ölüm gösterir [2]'] }, { title: 'Akılcı antibiyotik kullanımı ilkeleri', bullets: ['Akılcı antibiyotik kullanımı ilkeleri doğru endikasyon, uygun doz ve tedavi süresini kapsar [3]'] }];
test('M02-06a istek kapsamı (sunucu gerekEksik): Faz 4 tıp "Direnç mekanizmalarını … karşılaştır" yalnız o bileşene iki birim şartı koyar; öteki bileşenler tek birimle karşılanır (eski: deste geneli → ikisi sahte eksik)', () => {
  const B = b96Kur(SRV_LF), G = gKur(B, 'Antimikrobiyal direnç: mekanizmalar, küresel yük ve akılcı antibiyotik kullanımı', TIP_TAL, 'tr', TIP_REQ);
  const e = B.gerekEksik(G, TIP_SL, () => 'ok', []); assert.deepEqual([...e.cok], ['Direnç mekanizmaları']); assert.deepEqual([...e], []);
  const Bm = b96Kur(degis(SRV_LF, [['(cok && cokSet.has(b.ad) ? 2 : 1)', '(cok ? 2 : 1)']])), em = Bm.gerekEksik(gKur(Bm, 'Antimikrobiyal direnç: mekanizmalar, küresel yük ve akılcı antibiyotik kullanımı', TIP_TAL, 'tr', TIP_REQ), TIP_SL, () => 'ok', []);
  assert.deepEqual([...em], ['Küresel yük verileri', 'Akılcı antibiyotik kullanımı ilkeleri'], 'mutasyon: deste geneli okuma eski sahte eksikleri geri getirir');
});
test('M02-06b ML (EN): bileşen anmayan genel cümle ("Compare the algorithms and explain how each works") deste geneli; iki bileşeni adıyla anan cümle yalnız o ikisi; nitelik isteği yoksa hiçbiri', () => {
  const B = b96Kur(SRV_LF), K = 'Cover decision trees, support vector machines and neural networks.';
  assert.deepEqual([...B.gerekEksik(gKur(B, 'Machine learning', K + ' Compare the algorithms and explain how each works.', 'en'), [], () => 'ok', []).cok], ['decision trees', 'support vector machines', 'neural networks']);
  assert.deepEqual([...B.gerekEksik(gKur(B, 'Machine learning', K + ' Compare decision trees and neural networks.', 'en'), [], () => 'ok', []).cok], ['decision trees', 'neural networks']);
  assert.deepEqual([...B.gerekEksik(gKur(B, 'Machine learning', K, 'en'), [], () => 'ok', []).cok], []);
  assert.ok(SRV_LF.includes('(gerekEks as any).cok ? (gerekEks as any).cok.has(ad)'), 'düşen öğenin cok işareti bileşen başına (istemci b.o.cok bunu okur)');
});

/* ====================================================================== M02-07 ====================================================================== */
const EN_H = ['Criterion', 'Pumped hydro storage', 'Lithium-ion batteries'], EN_R = [['Response time', 'Minutes to start generating from reservoir', 'Milliseconds through power electronics'], ['Lifetime', 'Decades of operation with turbine overhauls', 'Ten to fifteen years before capacity fade']];
const tbS = (h, rows) => [{ title: 'Storage options compared', bullets: [], table: { headers: h, rows } }];
test('M02-07 tablo sütun başlığı + hücreler birlikte kapsamdır (enerji karşılaştırma tablosu): dolu sütun karşılar; boş/tire hücre, boş başlık ve anlam denetiminden geçmeyen satır karşılamaz; istemci aynı kural', () => {
  const B = b96Kur(SRV_LF), G = gKur(B, 'Energy storage', 'Cover pumped hydro storage and lithium-ion batteries.', 'en'); assert.deepEqual(G.bilesen.map((b) => b.ad), ['pumped hydro storage', 'lithium-ion batteries']);
  assert.deepEqual([...B.gerekEksik(G, tbS(EN_H, EN_R), () => 'ok', [])], []);
  assert.deepEqual([...B.gerekEksik(G, tbS(EN_H, EN_R.map((r) => [r[0], '—', ''])), () => 'ok', [])], ['pumped hydro storage', 'lithium-ion batteries'], 'yalnız başlık kapsam değil');
  assert.deepEqual([...B.gerekEksik(G, tbS(['Criterion', '', ''], EN_R), () => 'ok', [])], ['pumped hydro storage', 'lithium-ion batteries'], 'boş başlık');
  assert.deepEqual([...B.gerekEksik(G, tbS(EN_H, EN_R), () => 'unsupported', [])], ['pumped hydro storage', 'lithium-ion batteries'], 'desteklenmeyen satır kapsam değil');
  const Bm = b96Kur(SRV_LF.split('\n').filter((l) => !/if \(s\.table && !s\._hv\) \(\(s\.table\.headers/.test(l)).join('\n').replace(/        \(s\.table\.rows \|\| \[\]\)\.forEach\(\(r: any\) => \{ const cs = \(Array\.isArray\(r\) \? r : \[\]\)\.map\(String\), c = String\(cs\[j\][^\n]*\n[^\n]*\n[^\n]*\n/, ''));
  assert.deepEqual([...Bm.gerekEksik(gKur(Bm, 'Energy storage', 'Cover pumped hydro storage and lithium-ion batteries.', 'en'), tbS(EN_H, EN_R), () => 'ok', [])], ['pumped hydro storage', 'lithium-ion batteries'], 'mutasyon: sütun kuralı yoksa eski sahte eksik');
  assert.ok(ink.includes("if (el.type === 'table' && el.table) tbSutun(el);      /* MIB-02 M02-07 */") && /var tbSutun = function \(el\)/.test(ink), 'istemci gerekDegerle aynı kuralı çağırır');
});

/* ====================================================================== M02-08 ====================================================================== */
test('M02-08 öğrenci iletisi beş durumu ayırır (yeni kod yok): bölüm yok (SECTION_DROPPED), içerik yetersiz/doğrulanmadı ile boyut eksik (REQUIRED_DIMENSION_MISSING iki ayrı cümle), denetim yapılamadı (EVIDENCE_CHECK_INCOMPLETE), kaynak vermiyor (SOURCE_GAP_*); model çipi sunucunun söylediği sağlayıcı', () => {
  const W = new Function('arr', kesI('    var gBoyutWhy = function', '    { var gDeg = ') + ';return gBoyutWhy;')((x) => (Array.isArray(x) ? x : []));
  const L = [{ ad: 'IRR', eksik: ['dezavantaj'], kapsam: 'boyut' }, { ad: 'Akılcı antibiyotik ilkeleri', eksik: [], kapsam: 'icerik' }];
  const tr = W(L, false); assert.match(tr, /1 istenen konu destede var ama istenen açıklama boyutu eksik: IRR \(dezavantaj\)/); assert.match(tr, /1 istenen konu destede var ama içeriği yetersiz ya da kaynaklarla doğrulanmadı: Akılcı antibiyotik ilkeleri/);
  assert.ok(!/boyutu eksik: Akılcı/.test(tr), 'boyut listesi boşken boyut eksik denmez (Final Fix açık madde 3)');
  assert.match(W([L[1]], true), /^1 requested topic\(s\) are in the deck but their content is too thin or was not confirmed by the sources: Akılcı/);
  assert.equal(W([L[0]], false).indexOf('içeriği yetersiz'), -1);
  assert.ok(/'SECTION_DROPPED'[^\n]*destede hiç yok/.test(ink) && /istenen bölüm destede var, içeriği henüz doğrulanamadı/.test(ink) && /SOURCE_GAP_DECLARED[^\n]*kaynaklar bu konuları vermiyor/.test(ink), 'öteki üç durumun iletisi ayrı');
  assert.ok(ink.includes("P.motor = y.saglayici === 'gemini' || y.saglayici === 'groq' ? y.saglayici : 'model';") && ink.includes("Q.motor = y.saglayici || 'model';"), 'model çipi sunucu x-acadex-saglayici bilgisinden (FIX-09), varsayılan sağlayıcı adı yazılmaz');
});

/* ====================================================================== M02-09 ====================================================================== */
const M09 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-mib02.json'), 'utf8')).m09;
const srvAdK = (src, adlar) => { const J = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText; return new Function(adlar.map((n) => sliceDeclaration(J, n)).join('\n\n') + '\nreturn {' + adlar.join(',') + '};')(); };
test('M02-09a Groq kısa kip gerçek yanıtı (MIB-01 ML, 43 madde, hepsi "(kaynak N)"): madde atfı [N] olur ve atifUzlastir onu geçerli kaynak kimliğiyle s.src\'ye bağlar (eski: cleanCite siliyordu, 0/39)', () => {
  const K = srvAdK(SRV, ['kaynakIsaret', 'cleanCite', 'ATIF_KUME', 'atifUzlastir']);
  const yeni = M09.ml_bullets.map((b) => K.cleanCite(K.kaynakIsaret(b))), eski = M09.ml_bullets.map((b) => K.cleanCite(b));
  assert.equal(yeni.filter((b) => /\[\d+(?:, \d+)*\]\.?$/.test(b)).length, 43); assert.equal(eski.filter((b) => /\[\d/.test(b)).length, 0, 'eski davranış: atıf yok');
  assert.ok(!yeni.some((b) => /kaynak\s*\d/i.test(b)), 'metinde "(kaynak N)" kalmaz');
  const sl = [{ bullets: yeni.slice(0, 4), src: [] }], az = K.atifUzlastir(sl, M09.ids); assert.ok(sl[0].src.length >= 1 && sl[0].src.every((n) => M09.ids.includes(n)), JSON.stringify(az));
  const ids4 = M09.ids.filter((n) => n !== 4), sl2 = [{ bullets: [K.cleanCite(K.kaynakIsaret('Doğrusal regresyon sürekli hedefi tahmin eder (kaynak 4).'))], src: [] }]; K.atifUzlastir(sl2, ids4);
  assert.ok(!/\[4\]/.test(sl2[0].bullets[0]) && !sl2[0].src.includes(4), 'elenmiş kaynak kimliği düşer: ' + sl2[0].bullets[0]);      /* üst sınır dışı kimlik atifUzlastir sözleşmesi gereği istemci atifEsle'de düşer */
  assert.equal(K.kaynakIsaret('Kar marjı (Kaynak 1 ve 3)'), 'Kar marjı [1, 3]');
});
test('M02-09b not temizliği "Kaynak N\'de / source N lists" atfını cümleyi kırmadan "kaynakta / the source" yapar (gerçek kısa kip notları); Groq bütçesi girdi + çıktı ≤ 8000, kısa kipte yeni çağrı yok', () => {
  const K = srvAdK(SRV, ['cleanNote']); const N = M09.notlar.map(K.cleanNote);
  assert.ok(N.every((n) => !/^(?:De|Da|Den|Dan)\s/.test(n) && !/kaynak\s*\d|source\s*\d/i.test(n)), JSON.stringify(N));
  assert.ok(N.some((n) => /kaynaktan alınmıştır/.test(n)) && N.some((n) => /kaynakta (?:özetlenmiştir|belirtilen)|Kaynakta belirtilen/.test(n)) && N.some((n) => /the source lists these formulas/.test(n)), JSON.stringify(N));
  assert.equal(K.cleanNote('Kaynak 7’de belirtilen program ve fonlar, devletin destek politikasını gösterir.'), 'Kaynakta belirtilen program ve fonlar, devletin destek politikasını gösterir.');
  assert.match(SRV, /tokB = Math\.min\(GQ_TOK_HEDEF, yTpm - GQ_KISA_CIKIS\) - sabit;/, 'kısa kip girdi bütçesi = TPM − çıktı payı − sabit istem');
  assert.match(SRV, /const GQ_TPM = 8000, GQ_TOK_HEDEF = 7400/); assert.match(SRV, /const GQ_KISA_CIKIS = 3000;/);
  const f = SRV.split('MIB-02 M02-09').slice(1).map((p) => p.slice(0, 900)).join('\n'); assert.ok(!/groq\(|gmCagir\(|yardim\(/.test(f), 'M02-09 blokları çağrı içermez');
});

/* ====================================================================== M02-10 ====================================================================== */
test('M02-10 FILLER_TEXT önerisi yeni iddia yazamaz (gerçek MIB-01 146|1: "Düzenleme teknikleri veya erken durdurma yöntemleri uygulanabilir." kabul edilmişti); istemci = sunucu; silme/sadeleştirme geçer', () => {
  const ink2 = ink.replace(/\r\n/g, '\n'); const i = ink2.indexOf('  var onDolguYeni = function'), j = ink2.indexOf('  /* #93 metin son */', i);
  const cli = new Function(ink2.slice(i, j) + ';return onDolguYeni;')(), srv = srvAdK(SRV, ['onDolguYeni']).onDolguYeni;
  const O = 'Bu konu gerçekten çok önemli ve dikkat edilmesi gereken bir husustur.';
  const V = [[O, 'Düzenleme teknikleri veya erken durdurma yöntemleri uygulanabilir.', true], [O, 'Bu konu çok önemli ve dikkat edilmesi gereken bir husustur.', false], [O, 'Dikkat edilmesi gereken önemli bir husustur.', false],
    ["In today's world, fraud detection models flag about 0.2% of card transactions for review [3]", 'Fraud detection models flag about 0.2% of card transactions for review [3]', false],
    ['It is important to note that early stopping limits overfitting.', 'Early stopping strongly limits overfitting in deep networks.', true]];
  V.forEach(([e, y, b]) => { assert.equal(cli(e, y), b, y); assert.equal(srv(e, y), b, 'sunucu: ' + y); });
  assert.ok(/T\.kod === 'FILLER_TEXT' && onDolguYeni\(e\.text, y\)\) return 'dolgu';/.test(ink) && /tm\.kod === "FILLER_TEXT" && typeof onDolguYeni === "function" && onDolguYeni\(h\.metin, y\)\) return \{ hata: "dolgu" \}/.test(SRV), 'iki kapıda da bağlı');
  assert.ok(/dolgu: 'Dolgu ifadesi silinmek yerine/.test(ink) && /'The filler was replaced by a new claim/.test(ink), 'TR/EN ret iletisi');
});

/* ====================================================================== §3 model yetkisi ====================================================================== */
test('§3 model yetkisi: Acadia işlemleri (toplu onarım, tek asetat/yeniden oluştur, iddia, içerik onarımı, sohbet, kanıt arama) 20b kullanmaz; Groq yolu sabit 120b (ID_MODEL); yeni sağlayıcı yok', () => {
  const govde = (n) => { const S = SRV.replace(/\r\n/g, '\n'), i = S.search(new RegExp('\\n(?:async function|function|const) ' + n + '\\b')); if (i < 0) return ''; const r = S.slice(i + 1), j = r.slice(1).search(/\n(?:async function|function|const|let|type|interface|Deno\.serve)\b/); return j < 0 ? r : r.slice(0, j + 1); };      /* sliceDeclaration dönüş türündeki { } ile erken durur */
  ['topluOnar', 'tekAsetat', 'iddiaIsle', 'icerikOnar', 'sohbetDuzenle', 'kanitAraIsle', 'aiGroq'].forEach((n) => { const b = govde(n); assert.ok(b && b.length > 200, n); assert.ok(!/gpt-oss-20b/.test(b), n + ' 20b kullanmamalı'); });
  assert.match(SRV, /const ID_MODEL = "openai\/gpt-oss-120b"/); assert.ok(/model: ID_MODEL/.test(govde('aiGroq')));
  assert.ok(!/openrouter|api\.openai\.com|ollama/i.test(SRV), 'yeni sağlayıcı yok');
});

summary();
