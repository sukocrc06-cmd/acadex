/* ==========================================================================
   ACADEX — #93 KURGU: ÖNLEYİCİ ONARIM · HESAP VAADİ · 2×2 SONUÇ BİÇİMİ (tests/sunum-93-kurgu.js)

   NEDEN VAR (07.12.2026): canlı v92 Medical destesinde (12 sayfa istendi)
     · akış kontrolü "6. ve 7. asetatın başlığı neredeyse aynı" deyip "7. asetatı sil" düğmesi sundu; başlıklar koşut kardeşti
       ("Calculating and Interpreting Positive / Negative Predictive Value"), silmek 12 sayfa sözleşmesini bozardı;
     · bu iki asetat hesap vaat ediyor ama formül hiçbir yerde görünmüyordu; denetim onun yerine "Interpreting işlenmiyor" deyip
       başlığı daralttırıyordu (not yorumluyordu); NPV asetatının üçüncü göstergesi "98% — Sensitivity…" idi;
     · 5. asetat (yanlış pozitif / yanlış negatif tanımları + iki madde) fotoğraflı, kalabalık kart listesiydi, kısaltılamıyordu.
   Düzeltmeler js/acadex-ink.js: baslikTekrar/btKorunur (akış), kurguOnle (önleyici geçiş), #93 §10 HESAP VAADİ bloğu (hf*),
   spSonuc (2×2 sonuç tablosu), imVaatTamam (Acadia: önce vaat yerine getirilir, daraltma onaylı yedek);
   supabase/functions/sunum-research: yazım sözleşmesi (yalnız Gemini bloğu).

   Sunucu yanıtı ve fotoğraf adayları TAKLİTTİR (tests/fixtures/sunum-93-*.json canlı künyelerden): bu testler istemcinin kurgu,
   denetim ve onarım davranışını kanıtlar; canlı model/arama kalitesini ve yazım sözleşmesinin gerçek etkisini KANITLAMAZ.
   Senaryolar: B07 başlık tekrarı · B08 hesap vaadi · B09 sayfa sayısı ve istenen bölüm · K 2×2 sonuç biçimi · S sözleşme
   A/B/K/S saf dilim (Node) · C gerçek Chrome + üretim hattı (Chrome yoksa ATLANDI; gerçek PPTX için PPTXGEN_BUNDLE, yoksa ATLANDI)
   Çalıştırma:  node tests/sunum-93-kurgu.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const zlib = require('node:zlib');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const kopya = (x) => JSON.parse(JSON.stringify(x));
const FX = (ad) => JSON.parse(read('tests/fixtures/sunum-93-' + ad + '.json'));
const MED = FX('medical'), MS = MED.sunucu.slides;
const kap = () => ({ k: 'cover', t: 'Kapak', b: [] });
const serit = (t, b, o) => Object.assign({ k: 'list', t, b: b.slice() }, o || {});
/* fixture asetatı → kurgu şeridi (fromResearch'in gösterge biçimi: "değer — etiket") */
const fxSerit = (x) => ({ k: x.kind === 'stat' ? 'stat' : 'list', t: x.title, b: x.bullets.length ? x.bullets.slice() : arr(x.stats).map((s) => s.value + ' — ' + s.label), notes: x.notes, src: x.src.slice() });

/* ---------- B07: başlık tekrarı (saf dilim) ---------- */
const btKur = (src) => new Function('arr', satir(src, '  var normT = ') + '\n' + satir(src, '  var qaKok = ') + '\n' + satir(src, '  var SA_KRITIK = ') + '\n' +
  cut(src, '  var BT_DEVAM = ', '  var flowIssues = function') + ';return { baslikTekrar, btKorunur };')(arr);
const BT = btKur(ink);
const tekrar = (M, S) => M.baslikTekrar(S, S.map((_, i) => i).filter((i) => !/^(cover|end|refs)$/.test(S[i].k)));
const KARDES_EN = () => [kap(), fxSerit(MS[3]), fxSerit(MS[4])];
const KARDES_TR = () => [kap(), serit('Erken Rönesans Sanatı ve Ustaları', ['Masaccio perspektifi resme taşıdı', 'Donatello heykelde anatomiyi öne çıkardı', 'Brunelleschi kubbeyi çift kabukla kurdu']),
  serit('Yüksek Rönesans Sanatı ve Ustaları', ['Leonardo sfumato tekniğini geliştirdi', 'Michelangelo Sistina tavanını boyadı', 'Raffaello Atina Okulu freskini tamamladı'])];
const GOVDE = ['Battery storage smooths the evening demand peak for the regional grid operator', 'Lithium iron phosphate cells dominate new utility scale storage projects', 'Capacity payments reward plants that remain available during scarcity hours'];

test('B07 koşut kardeş başlıklar (canlı Medical 6–7, TR karşılığı, tek ortak köklü çift) tekrar DEĞİLDİR; "(devam)" asetatı tekrar değildir', () => {
  assert.deepEqual(tekrar(BT, KARDES_EN()), [], 'Positive / Negative Predictive Value');
  assert.deepEqual(tekrar(BT, KARDES_TR()), [], 'Erken / Yüksek Rönesans');
  assert.deepEqual(tekrar(BT, [kap(), serit('Sector Risks', ['a b c']), serit('Sector Opportunities', ['d e f'])]), [], 'Risks / Opportunities');
  assert.deepEqual(tekrar(BT, [kap(), serit('Storage Market Overview', GOVDE), serit('Storage Market Overview (cont.)', GOVDE)]), [], 'devam asetatı');
  /* eski kural (ilk üç sözcük aynı) bu çifti işaretliyordu: kanıt olarak kaynakta artık yok */
  assert.ok(!/split\(' '\)\.slice\(0, 3\)\.join\(' '\); if \(k\.length > 3 && seen\[k\]/.test(ink), 'ilk üç sözcük kuralı kaldırılmalı');
});
test('B07 gerçek tekrar yakalanır: aynı başlık, tek ek/çoğul farkı, gövdesi de güçlü örtüşen kardeş', () => {
  assert.deepEqual(tekrar(BT, [kap(), serit('Storage Market Overview', ['a']), serit('Pricing', ['b']), serit('Storage Market Overview', ['c'])]), [{ i: 3, j: 1, tur: 'baslik' }]);
  assert.deepEqual(tekrar(BT, [kap(), serit('Pazar Büyüklüğü ve Trendler', ['a']), serit('Pazar Büyüklüğü ve Trendleri', ['b'])]), [{ i: 2, j: 1, tur: 'baslik' }]);
  const ayni = [kap(), serit('Early Storage Market Drivers', GOVDE), serit('Later Storage Market Drivers', GOVDE.slice().reverse())];
  assert.deepEqual(tekrar(BT, ayni), [{ i: 2, j: 1, tur: 'govde' }], 'kardeş başlık + aynı gövde');
});
test('B07 silme koruması: sayfa sözleşmesi aşılmıyorsa ya da şerit istenen/zorunlu bölümse silme önerilmez; sözleşme yoksa ya da deste fazlaysa önerilebilir', () => {
  const s = serit('Storage Market Overview', ['a']);
  assert.equal(BT.btKorunur(s, { ist: 12, top: 12 }, []), 'sayi'); assert.equal(BT.btKorunur(s, { ist: 12, top: 11 }, []), 'sayi');
  assert.equal(BT.btKorunur(s, { ist: 0, top: 12 }, []), '', 'sözleşme yok'); assert.equal(BT.btKorunur(s, { ist: 12, top: 13 }, []), '', 'fazla asetat: silmek sözleşmeye yaklaştırır');
  assert.equal(BT.btKorunur(serit('Karşılaştırmalı Değerlendirme', ['a']), { ist: 0, top: 9 }, ['karşılaştır', 'kıyas', 'compar']), 'bolum', 'kullanıcının istediği bölüm');
  assert.equal(BT.btKorunur(serit('Limitations of the Study', ['a']), { ist: 0, top: 9 }, []), 'bolum', 'zorunlu bölüm (SA_KRITIK)');
});
test('B07 mutasyon: gövde ölçüsü kaldırılırsa kardeş başlık tekrar sayılır; sözleşme koruması kaldırılırsa silme yeniden önerilebilir', () => {
  const M1 = btKur(degis(ink, "if (ort >= 2 && a1 === 1 && b1 === 1) { var X = btGovde(S[g.i]), Y = btGovde(S[i]);", "if (ort >= 2 && a1 === 1 && b1 === 1) { j = g.i; tur = 'govde'; return true; var X = btGovde(S[g.i]), Y = btGovde(S[i]);"));
  assert.equal(tekrar(M1, KARDES_EN()).length, 1); assert.equal(tekrar(BT, KARDES_EN()).length, 0);
  const M2 = btKur(degis(ink, "return (sy && sy.ist > 0 && sy.top <= sy.ist) ? 'sayi' :", "return (false) ? 'sayi' :"));
  assert.equal(M2.btKorunur(serit('Storage Market Overview', ['a']), { ist: 12, top: 12 }, []), '');
});

/* ---------- B08: hesap vaadi (saf dilim) ---------- */
const SEV = (kod) => { const m = ink.match(new RegExp('\\n    ' + kod + ": \\['(\\w+)'")); assert.ok(m, 'ICERIK kaydı yok: ' + kod); return m[1]; };
const ICERIK = { PROMISED_TERM_MISSING: [SEV('PROMISED_TERM_MISSING')], CALCULATION_MISMATCH: [SEV('CALCULATION_MISMATCH')], SYNTHETIC_LABEL_MISSING: [SEV('SYNTHETIC_LABEL_MISSING')] };
/* düzenek şeridi: alt kenarda yer varsa koyar (gerçek gvYer/gvKoy Chrome bölümünde sınanır) */
const gvKoy = (sl, h, o) => { const alt = Math.max(0, ...sl.els.filter((e) => e.type !== 'rect' && !e.gv && isFinite(e.y)).map((e) => e.y + e.h)); if (alt > 540 - 22 - h - 6) return null; const e = Object.assign({ type: 't', x: 70, y: 540 - 22 - h, w: 820, h }, o); sl.els.push(e); return e; };
const kyKayit = (d) => { const r = {}; arr(d && d.kaynaklar).forEach((k) => { r[k.sid] = k; }); return r; };
const hfKur = (src) => new Function('arr', 'titleOf', 'elMetni', 'gvKoy', 'gvIcerik', 'kyYapi', 'kyKayit', 'ICERIK', 'W', 'H',
  satir(src, '  var qaKok = ') + '\n' + satir(src, '  var VT_BAG = ') + '\n' + satir(src, '  var vtKat = ') + '\n' + cut(src, '  var vtGovde = function', '  var vaatBulgu = function') + cut(src, '  var vtNotta = function', '  /* #93 §10 son */') +
  ';return { vtEksik, vtNotta, hfVaatSoz, hfKimlikBul, hfBul, hfMetinFormul, hfSeritKur, hfFormulSatir, hfVaat, hfDar, hfOrnekler, hfOrnekBulgu, hfBant };')(
  arr, (s) => s.t, (e) => e.text || '', gvKoy, (s) => !/^(cover|refs|end)$/.test(s.lay), () => false, kyKayit, ICERIK, 960, 540);
const HF = hfKur(ink);
const PPV_EN = 'Positive predictive value (PPV) = true positives ÷ (true positives + false positives)', NPV_EN = 'Negative predictive value (NPV) = true negatives ÷ (true negatives + false negatives)';
const PPV_TR = 'Pozitif öngörü değeri (PPV) = doğru pozitif ÷ (doğru pozitif + yanlış pozitif)';
/* fixture asetatı → basılmış asetat taslağı (stat düzeni: değer başlık öğesi, etiket yazı öğesi; canlı sıralama) */
const fxAsetat = (x, ek) => { const els = [{ type: 'h', text: x.title, x: 70, y: 46, w: 820, h: 74 }];
  (x.stats.length ? x.stats : x.bullets.map((b) => ({ value: b.split(' — ')[0], label: b.split(' — ').slice(1).join(' — ') }))).forEach((s, i) => { els.push({ type: 'h', text: s.value, x: 115 + 280 * i, y: 200, w: 170, h: 90 }); els.push({ type: 't', text: s.label, x: 70 + 280 * i, y: 356, w: 260, h: 110 }); });
  return Object.assign({ t: x.title, lay: 'stat', els, notes: x.notes, src: [] }, ek || {}); };
const DESTE_MED = MS.map((x) => x.title + '\n' + x.bullets.join('\n')).join('\n');

test('B08 vaat sözcüğü TR = EN: Calculating / How to calculate / Formula of / Hesaplanması / Nasıl hesaplanır / Formülü; sıfat, ürün adı ve alan adı vaat değildir', () => {
  ['Calculating and Interpreting Positive Predictive Value', 'How to Calculate NPV', 'Formula of Sensitivity', 'The PPV Formula', 'Computing the Present Value', 'Calculation of Specificity',
    'Pozitif Öngörü Değerinin Hesaplanması ve Yorumlanması', 'Duyarlılık Nasıl Hesaplanır?', 'Özgüllük Formülü', 'Hesaplama Adımları', 'İNDİRGENMİŞ DEĞERİN HESAPLANMASI'].forEach((t) => assert.ok(HF.hfVaatSoz(t), t));
  ['Calculated Risks in Screening', 'Cloud Computing Basics', 'Formula 1 and Aerodynamics', 'A Winning Formula', 'The Formula for Success', 'Kuantum Hesaplama', 'Formül 1 Tarihi', 'Banka Hesabı Açmak',
    'Interpreting Positive Predictive Value', 'Understanding Sensitivity and Specificity'].forEach((t) => assert.equal(HF.hfVaatSoz(t), '', t));
});
test('B08 Medical (canlı künye): PPV ve NPV şeridi formülünü kimlik tablosundan alır; formülde rakam yok, şeridin maddeleri ve sayfa sayısı değişmez', () => {
  const S = [kap()].concat(MS.map(fxSerit)), once = JSON.stringify(S.map((s) => [s.t, s.b]));
  assert.equal(HF.hfSeritKur(S, true, MED.sunucu.sources), 2);
  assert.deepEqual(S[4].formul, { metin: PPV_EN, koken: 'kimlik' }); assert.deepEqual(S[5].formul, { metin: NPV_EN, koken: 'kimlik' });
  S.forEach((s, i) => { if (i !== 4 && i !== 5) assert.ok(!s.formul, 'vaat etmeyen şeride formül yok: ' + s.t); else assert.ok(!/\d/.test(s.formul.metin), 'kimlik formülü sayı taşımaz'); });
  assert.equal(JSON.stringify(S.map((s) => [s.t, s.b])), once, 'başlık ve maddeler aynı'); assert.equal(S.length, 9);
  /* deste dili TR olsa da İngilizce başlıklı asetata İngilizce formül (arayüz/deste dili içerikten bağımsız olabilir) */
  const S2 = [kap()].concat(MS.map(fxSerit)); HF.hfSeritKur(S2, false, []); assert.equal(S2[4].formul.metin, PPV_EN);
});
test('B08 TR karşılığı: "…Hesaplanması" başlığı TR formül alır; iki ölçü iki satır; formül zaten görünüyorsa eklenmez', () => {
  const b = ['Yanlış pozitif sonuçlar sağlıklı kişileri ileri tetkike yönlendirir', 'Hastalık seyrekse pozitif sonuçların çoğu yanlış pozitiftir'];
  const S = [kap(), serit('Pozitif Öngörü Değerinin Hesaplanması ve Yorumlanması', b), serit('Duyarlılık ve Özgüllük Nasıl Hesaplanır?', b), serit('Pozitif Öngörü Değerinin Hesaplanması', ['PPV = DP / (DP + YP) biçiminde yazılır', b[0]])];
  assert.equal(HF.hfSeritKur(S, false, []), 2); assert.equal(S[1].formul.metin, PPV_TR);
  assert.deepEqual(S[2].formul.metin.split('\n'), ['Duyarlılık = doğru pozitif ÷ (doğru pozitif + yanlış negatif)', 'Özgüllük = doğru negatif ÷ (doğru negatif + yanlış pozitif)']);
  assert.ok(!S[3].formul, 'görünür formülü olan şeride ikinci formül yazılmaz');
});
test('B08 karşı örnek: bilinen kimlik ve kaynak formülü yoksa formül UYDURULMAZ (finans NPV, fiyat duyarlılığı, müşteri değeri); mutasyon: bağlam kapısı kalkarsa finans destesine tanı formülü yazılır', () => {
  const fin = () => [kap(), serit('Calculating NPV', ['Net present value discounts future cash flows to today', 'A positive result means the project adds value']), serit('Calculating Price Sensitivity', ['Demand reacts to price changes in every segment', 'Premium buyers react less than budget buyers']),
    serit('Müşteri Yaşam Boyu Değerinin Hesaplanması', ['Sadık müşteriler zaman içinde daha fazla gelir getirir', 'Elde tutma oranı arttıkça toplam değer yükselir'])];
  const S = fin(); assert.equal(HF.hfSeritKur(S, true, []), 0); S.forEach((s) => assert.ok(!s.formul, s.t));
  /* #93 kalan (K3): kapı satırı dar kimlikte başlık niteleyicisini (hfDarUygun), kısaltmada finans bağlamını (fin) da sınar; mutasyon yine BÜTÜN kapıyı
     kaldırır, beklenti aynı (finans NPV başlığına tanı formülü) */
  const M = hfKur(degis(ink, "return g === 'tam' ? !K.dar || bag && hfDarUygun(K, t) : g === 'kis' && bag && !fin; }); };", "return !!g; }); };")), S2 = fin(); M.hfSeritKur(S2, true, []);
  assert.ok(S2[1].formul && /true negatives/.test(S2[1].formul.metin), 'mutasyon finans NPV başlığına tanı formülü yazmalıydı (kapı gerçekten sınanıyor)');
});
test('B08 kaynak/not formülü birebir: asetata BAĞLI kaynağın parçasındaki ya da notundaki "Ad = ifade" satırı; bağlı olmayan kaynak ve ilgisiz formül alınmaz', () => {
  const parca = 'Body mass index relates weight to height. BMI = weight in kilograms / (height in metres × height in metres). Values above 30 indicate obesity. Return on investment: ROI = net gain / cost of investment.';
  const K = [{ id: 4, title: 'x', parca: [{ metin: parca }] }], b = ['Clinicians use it to screen adults for weight related risk', 'It does not separate muscle from fat tissue'];
  const S = [kap(), serit('Calculating Body Mass Index', b, { src: [4] }), serit('Calculating Body Mass Index', b, { src: [2] }), serit('Calculating Body Mass Index', b, { src: [], notes: 'We divide here. BMI = weight / height squared. Then we compare groups.' })];
  assert.equal(HF.hfSeritKur(S, true, K), 2);
  assert.deepEqual(S[1].formul, { metin: 'BMI = weight in kilograms / (height in metres × height in metres) [4]', koken: 'kaynak', n: 4 });
  assert.ok(parca.includes(S[1].formul.metin.replace(' [4]', '')), 'kaynaktan birebir'); assert.ok(!S[2].formul, 'bağlı olmayan kaynak');
  assert.deepEqual(S[3].formul, { metin: 'BMI = weight / height squared', koken: 'not' });
  assert.equal(HF.hfMetinFormul('Calculating Body Mass Index', 'Return on investment: ROI = net gain / cost of investment.'), '', 'başka kavramın formülü');
  assert.equal(HF.hfMetinFormul('Calculating Body Mass Index', 'BMI = 24.9 in this group.'), '', 'değer ataması formül değildir');
});
test('B08 denetim: formül görünmüyorsa PROMISED_TERM_MISSING (hesap gerekçesi, tür "formul", kimlik formülü); gösterge başka ölçüyü adlandırıyorsa gerekçede; formül görününce SUSAR', () => {
  const d = { lang: 'en', slides: [], kaynaklar: [] }, npv = fxAsetat(MS[4]), v = HF.hfVaat(d, npv, true, DESTE_MED);
  assert.ok(v, 'bulgu bekleniyordu'); assert.equal(v.severity, 'warning'); assert.match(v.why, /promises a calculation; no formula is visible/);
  assert.match(v.why, /“98%” → Sensitivity/, 'canlı Medical 7: 98% — Sensitivity… NPV asetatında: ' + v.why);
  assert.deepEqual([v.fix.tur, v.fix.metin, v.fix.koken, v.fix.eski], ['formul', NPV_EN, 'kimlik', MS[4].title]); assert.equal(v.fix.yeni, 'Interpreting Negative Predictive Value', 'daraltma yalnız yedek öneri');
  const ppv = fxAsetat(MS[3]), vp = HF.hfVaat(d, ppv, true, DESTE_MED); assert.ok(vp && !/→/.test(vp.why), 'PPV asetatında yanlış etiketli gösterge yok');
  assert.ok(HF.hfBant(npv, v.fix.metin), 'şerit konmalı'); assert.equal(HF.hfVaat(d, npv, true, DESTE_MED), null, 'tamamlamadan sonra bulgu yok');
  /* not hesabı anlatıyorsa başlıktan "Calculating" silinmesi önerilmez */
  const notlu = fxAsetat(MS[4], { notes: 'Here we show how the value is calculated from the table.' }); assert.equal(HF.hfVaat(d, notlu, true, DESTE_MED).fix.yeni, '');
});
test('B08 denetim karşı örnek + mutasyon: kimlik de kaynak formülü de yoksa bulgu var ama formül yok ("uydurulmaz"); "formül görünürse sus" kuralı kaldırılırsa tamamlanan asetat yine işaretlenir', () => {
  const d = { lang: 'tr', slides: [], kaynaklar: [] }, s = { t: 'Müşteri Yaşam Boyu Değerinin Hesaplanması', lay: 'list', notes: 'Bu asetat değerin neden önemli olduğunu anlatır.', src: [],
    els: [{ type: 'h', text: 'Müşteri Yaşam Boyu Değerinin Hesaplanması', y: 46, h: 74 }, { type: 'ul', text: 'Sadık müşteriler daha fazla gelir getirir\nElde tutma oranı arttıkça değer yükselir', y: 160, h: 200 }] };
  const once = JSON.stringify(s), v = HF.hfVaat(d, s, false, s.t); assert.ok(v); assert.equal(v.fix.metin, ''); assert.match(v.why, /formül uydurulmaz/); assert.equal(JSON.stringify(s), once, 'denetim asetata dokunmaz');
  const M = hfKur(degis(ink, "if (!soz || hfFormulVar(s)) return null;", "if (!soz) return null;")), npv = fxAsetat(MS[4]); M.hfBant(npv, NPV_EN);
  assert.ok(M.hfVaat({ lang: 'en' }, npv, true, DESTE_MED), 'mutasyon susmamalıydı'); assert.equal(HF.hfVaat({ lang: 'en' }, npv, true, DESTE_MED), null);
});
test('B08 başlık vaadi kökü: "Calculating and Interpreting …" / "…Hesaplanması ve Yorumlanması" etkinlik çiftidir, kavram çifti gibi sınanmaz (canlıda "Interpreting" silindi); kavram çifti eskisi gibi; mutasyon', () => {
  const g = 'Positive predictive value calculated in clinic patient population example\n26% in prostate biopsy analysis\n77% in city population screening';
  assert.equal(HF.vtEksik('Calculating and Interpreting Positive Predictive Value', g, true), null);
  assert.equal(HF.vtEksik('Pozitif Öngörü Değerinin Hesaplanması ve Yorumlanması', 'Değer hesaplanması için tablo kullanılır\nPozitif sonuçların oranı yüzde 26', false), null);
  const k = HF.vtEksik('Heating and Cooling Demand', 'District heating covers most winter demand\nHeating peaks arrive in January\nNetworks lose energy in old pipes', true);
  assert.deepEqual([k.eksik, k.yeni], [['Cooling'], 'Heating Demand'], 'kavram çifti hâlâ yakalanır');
  const M = hfKur(degis(ink, "&& !(vtEtkinlik(m[1]) && vtEtkinlik(m[2]))) {", "&& !(false)) {"));
  assert.deepEqual(M.vtEksik('Calculating and Interpreting Positive Predictive Value', g, true).eksik, ['Interpreting'], 'mutasyon canlı hatayı geri getirmeliydi');
  /* notun işlediği kavram: daraltma önerilmez */
  assert.equal(HF.vtNotta('In winter we also explain how cooling loads are handled.', ['Cooling'], true), true); assert.equal(HF.vtNotta('Only heating is discussed here.', ['Cooling'], true), false);
});
test('B08 işlenmiş örnek: kimlikle tutarsız aritmetik → CALCULATION_MISMATCH; görünür ama "varsayımsal/örnek" etiketsiz → SYNTHETIC_LABEL_MISSING; etiketli ve doğru örnek bulgu vermez; belirsiz binlik sınanmaz', () => {
  const o = (t) => HF.hfOrnekler(t)[0];
  assert.equal(o('PPV = 90 ÷ (90 + 30) = 75%').dogru, true); assert.equal(o('PPV = 90 ÷ (90 + 30) = 80%').dogru, false); assert.equal(o('PPV = 90 / (90 + 30) = 0.75').dogru, true);
  assert.equal(o('90 ÷ (80 + 30) = 82%').pay, false, 'pay paydanın terimlerinden biri değil'); assert.equal(HF.hfOrnekler('1.185 ÷ (1.185 + 200) = 86%').length, 0, 'belirsiz 1.185 tahmin edilmez');
  const sl = (t, not) => ({ t: 'Calculating Positive Predictive Value', lay: 'list', notes: not || '', els: [{ type: 'h', text: 'Calculating Positive Predictive Value' }, { type: 'ul', text: t }] });
  const bul = (s) => { const B = []; HF.hfOrnekBulgu({ lang: 'en', slides: [s] }, B, true); return B.map((x) => x.code).sort(); };
  assert.deepEqual(bul(sl('Hypothetical example: 90 ÷ (90 + 30) = 75%')), []);
  assert.deepEqual(bul(sl('Hypothetical example: 90 ÷ (90 + 30) = 80%')), ['CALCULATION_MISMATCH']);
  assert.deepEqual(bul(sl('In the trial 90 ÷ (90 + 30) = 75% [2]')), ['SYNTHETIC_LABEL_MISSING'], 'çalışma değeri hesap örneği gibi sunulmuş');
  assert.deepEqual(bul(sl('Three figures from the studies', 'Suppose 90 ÷ (90 + 30) = 60%.')), ['CALCULATION_MISMATCH'], 'nottaki tutarsız örnek');
});

/* ---------- K: 2×2 sonuç biçimi (saf dilim; planlayıcı + kısaltma yardımcıları) ---------- */
const spKur = (src) => new Function('arr', 'donustur', 'sayiCek', 'tabloGrafik', 'renderMmd', 'curLang',
  satir(src, '  var GUNDEM_RE = ') + '\n' + satir(src, '  var VG_ADIM = ') + '\n' + cut(src, '  var gpOlcumSay = function', '  var gpSayi = function') +
  cut(src, '  var DUZENLER = [', '  var WF = ') + satir(src, '  var duzenOf = function') + '\n' +
  cut(src, '  var TZ_KART = ', '  var ISTEMCI_SURUM = ') + cut(src, '  var plTemiz = function', '  var fromLegacy = function') + cut(src, '  var TM_SUREC = ', '  var tmTamamla = function') +
  cut(src, '  var TZ_BAG = ', '  var seritSayfa = function') + cut(src, '  /* ===================== #91 SEMANTİK PLANLAYICI', '  /* #91 son */') +
  ';return { spPlanla, spSonuc, spNedenMetin };')(arr, () => null, () => [], () => null, () => Promise.resolve(''), () => 'tr');
const SP = spKur(ink);
const planla = (M, s, en) => { const S = [kap(), s]; M.spPlanla(S, en !== false); return S[1]; };
const FPFN = MS[2];
const TR4 = ['Yanlış pozitif: Hasta olmayan kişinin testinin pozitif çıkmasıdır ve gereksiz ileri tetkike yol açar', 'Yanlış negatif: Hasta olan kişinin testinin negatif çıkmasıdır ve tanıyı geciktirir',
  'Sonuçların ağırlığı: Yanlış pozitif gereksiz girişime, yanlış negatif gecikmiş tedaviye yol açar'];

test('K1 Medical 5 (canlı künye): yanlış pozitif + yanlış negatif tanımı → 2×2 tablo (satır = test sonucu, sütun = gerçek durum); hata hücreleri asetatın KENDİ tanımı, doğru hücreler yalnız adı; kalan iki madde notta; fotoğraf ipucu kalkar', () => {
  const s = planla(SP, { k: 'list', t: FPFN.title, b: FPFN.bullets.slice(), notes: FPFN.notes, tz: 'cards', img: { q: FPFN.image.q, entity: '' }, src: [] });
  assert.equal(s.k, 'table'); assert.deepEqual([s.sp.neden, s.sp.once], ['sonuc_matrisi', 'list']);
  assert.deepEqual(s.data.headers, ['', 'Condition present', 'Condition absent']);
  assert.deepEqual(s.data.rows, [['Test positive', 'True positives', FPFN.bullets[0]], ['Test negative', FPFN.bullets[1], 'True negatives']]);
  assert.ok(!s.img, 'tabloya fotoğraf konmaz'); assert.deepEqual(s.b, [], 'atıf yoksa kaynak satırı uydurulmaz');
  ['False positives prompt expensive or dangerous follow-up procedures', 'Raising the cutoff point increases specificity but raises false negatives'].forEach((k) => assert.ok(s.notes.includes(k), 'kalan madde notta: ' + k));
  assert.ok(s.notes.startsWith(FPFN.notes.slice(0, 60)), 'özgün not korunur');
  assert.equal(SP.spNedenMetin(s), 'maddeler bir evet/hayır testinin hata türlerini tanımlıyor; 2×2 sonuç tablosunda okunur');
  const tum = JSON.stringify(s.data) + s.notes; assert.ok(!/\d/.test(JSON.stringify(s.data)), 'tabloya sayı eklenmez'); assert.ok(tum.includes('failing to identify asymptomatic individuals'));
});
test('K2 TR karşılığı ve atıf: Türkçe adlar Türkçe başlık alır; maddelerin atıfları "Kaynak:" satırında toplanır; tekil ad tekil kalır', () => {
  const s = planla(SP, serit('Tarama Testinde Hata Türleri', [TR4[0] + ' [2]', TR4[1] + ' [3]', TR4[2]], { notes: 'Giriş notu.' }), false);
  assert.equal(s.k, 'table'); assert.deepEqual(s.data.headers, ['', 'Durum var', 'Durum yok']);
  assert.deepEqual(s.data.rows, [['Test pozitif', 'Doğru pozitif', TR4[0]], ['Test negatif', TR4[1], 'Doğru negatif']]); assert.deepEqual(s.b, ['Kaynak: [2] [3]']);
  assert.ok(s.notes.includes('Yanlış pozitif gereksiz girişime, yanlış negatif gecikmiş tedaviye yol açar'));
  const e = planla(SP, serit('Error Types', ['False positive (FP): a healthy person receives a positive result', 'False negative (FN): a sick person receives a negative result']));
  assert.deepEqual(e.data.rows.map((r) => [r[1], r[2]].filter((x) => /^True/.test(x))[0]), ['True positive', 'True negative']);
});
test('K3 karşı örnekler: üç kalan madde, sayı taşıyan kalan madde, oran adı ("False positive rate"), tek hata türü, uyarılı madde ve dört sonuç + ek madde (#92 A4 bekçisi) OLDUĞU GİBİ kalır', () => {
  const fp = FPFN.bullets[0], fn = FPFN.bullets[1], ek = ['Consequences: errors differ in what they cost the patient', 'Cutoffs: moving the threshold trades one error for the other', 'Communication: clinicians explain both errors before testing'];
  assert.notEqual(planla(SP, serit('Errors', [fp, fn].concat(ek))).k, 'table', 'üç kalan madde');
  assert.notEqual(planla(SP, serit('Errors', [fp, fn, 'Scale: about 12% of positive results are false in this programme'])).k, 'table', 'kalan maddede sayı: ekrandan düşürülmez');
  assert.notEqual(planla(SP, serit('Error Rates', ['False positive rate: the share of healthy people who test positive', 'False negative rate: the share of sick people who test negative'])).k, 'table', 'oran bir sonuç hücresi değildir');
  assert.notEqual(planla(SP, serit('Errors', [fp, ek[0], ek[1]])).k, 'table', 'yalnız bir hata türü');
  assert.equal(planla(SP, serit('Errors', [fp, fn, ek[0]], { warnI: [1] })).k, 'list', 'uyarılı madde dönüşmez');
  const dort = ['True Positive: the disease is present and the test is positive', 'False Positive: the disease is absent but the test is positive', 'False Negative: the disease is present but the test is negative', 'True Negative: the disease is absent and the test is negative'];
  assert.notEqual(planla(SP, serit('Outcomes', dort.concat(['Overall Accuracy: the share of all correct results']))).k, 'table', 'dört sonuç + ek madde');
  assert.equal(planla(SP, serit('Outcomes', dort.map((x) => x.replace(/^(\w+ \w+):/, '$1s:')))).k, 'table', 'çoğul adlı dört sonuç da tablo');
});
test('K4 uzun hücre: güvenli yan cümle sınırında kısalır ve kuyruk nota gider; güvenli sınır yoksa asetat dönüşmez; mutasyon: hata çifti koşulu kalkarsa K1 tabloya dönmez', () => {
  const uzun = 'False positives: Patients without disease receive a positive test result; this leads clinicians to order further work-ups and it raises anxiety among healthy people for several weeks';
  const s = planla(SP, serit('Errors', [uzun, FPFN.bullets[1]], { notes: 'N.' }));
  assert.equal(s.k, 'table'); assert.equal(s.data.rows[0][2], 'False positives: Patients without disease receive a positive test result'); assert.ok(s.notes.includes('this leads clinicians to order further work-ups'), s.notes);
  const sinirsiz = 'False positives: Patients without disease who nevertheless receive a positive test result and then undergo needless invasive work-ups that carry their own risks and costs for everybody involved';
  assert.notEqual(planla(SP, serit('Errors', [sinirsiz, FPFN.bullets[1]])).k, 'table');
  const M = spKur(degis(ink, "if (say('fp') !== 1 || say('fn') !== 1 || say('tp') > 1", "if (true || say('tp') > 1"));
  assert.notEqual(planla(M, { k: 'list', t: FPFN.title, b: FPFN.bullets.slice(), notes: FPFN.notes, tz: 'cards', src: [] }).k, 'table');
});

/* ---------- S: yazım sözleşmesi ve bağlantılar (kaynak) ---------- */
test('S1 yazım sözleşmesi Gemini bloğunda: hesap vaadi → görünür formül + en çok bir varsayımsal örnek, hata türleri → 2×2 tablo, atıf maddesinde, komşu asetat ayrımı, notta denetçi dili yok; Groq kısa isteminde tek cümle, ortak istem aynı', () => {
  const yz = cut(SRV, 'const YZ_DOGRULUK = `', '`;');
  ['A title that promises a calculation', '"Name = (numerator) ÷ (denominator)"', 'At most ONE worked example', 'labelled as hypothetical', 'never mixed with the results of real studies', 'the 2x2 outcome table', 'rows = test result',
    'put each [n] on the bullet it supports', 'Adjacent slides have different teaching purposes', 'no reviewer or quality-control vocabulary'].forEach((k) => assert.ok(yz.includes(k), 'sözleşmede yok: ' + k));
  /* Groq yedeği (kısa istem): TEK sıkıştırılmış öğretim biçimi cümlesi; boyut sınırlarını 84-motor S2b, yayin-kapisi F0/F0b ve benchmark-onarim 1.3 sınar */
  const kisa = satir(SRV, '- COMPACT MODE: '); assert.equal(kisa.split('a title promising a calculation shows the formula "Name = (numerator) ÷ (denominator)"; false positive and false negative defined together → 2x2 "table";').length, 2, 'kısa istemde tek cümle');
  const dis = SRV.replace(yz, '').replace(kisa, ''); assert.ok(!/promis(?:es|ing) a calculation|\b2x2\b/.test(dis), 'ortak istem (sys) değişmedi: Groq tam istemi token-nötr');      /* MASTER V3 F2-D05: kod tanımlayıcısı "tablo2x2" (görsel istek türü) istem metni değil; sözcük sınırı */
});
test('S2 bağlantılar: önleyici geçiş spPlanla → ritimKur sırasından sonra; basımda formül şeridi görünür içerik yerleşiminden sonra, sığdırmadan önce; Acadia önce tamamlar, daraltma yedek; yeni yazıların EN karşılığı var', () => {
  const ss = cut(ink, '        strips = o; help.hidden = false;', "        if (fx.lang > 0)");
  assert.ok(ss.indexOf('spPlanla(strips') < ss.indexOf('rz = ritimKur(strips') && ss.indexOf('rz = ritimKur(strips') < ss.indexOf('kurguOnle(strips'), 'sıra');
  const pd = cut(ink, "gvYerlestir(made, plotMeta.butunluk, ENn);", 'var fitted = 0; made.forEach(function (sl) { fitted += fitSlide(sl); });'); assert.ok(pd.includes('hfYerlestir(golgeCift, ENn, plotMeta.sources)'));
  assert.ok(ink.includes("{ p = imVaatTamam(d, x); if (kara(p)) p = null; if (!p) p = imVaatDar(d, x); }"), 'tamamlama daraltmadan önce');
  assert.match(cut(ink, '  var imVaatTamam = function', '  var imVaatDar = function'), /onay: fx\.koken === 'kimlik' \? 0 : 1/, 'kaynaktan/nottan alınan formül onay ister');
  global.window = {}; require('../js/i18n-en.js'); const T = global.window.AX_EN.t;
  ['başlığı daralt', 'asetata başlığın vaat ettiği formül eklendi (basımda görünür)', 'Başlık işlediği kavrama daraltıldı; sayfa sayısı değişmedi.', '{#}. ve {#}. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir.',
    '{#}. ve {#}. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstediğin {#} sayfa korunur, asetat silinmez; başlıklardan birini içeriğine göre ayrıştır.',
    '{#}. ve {#}. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstenen ya da zorunlu bölüm silinmez; {#}. asetatın başlığı işlediği kavrama daraltılabilir.',
    'maddeler bir evet/hayır testinin hata türlerini tanımlıyor; 2×2 sonuç tablosunda okunur'].forEach((k) => assert.ok(T[k], 'EN karşılığı yok: ' + k));
  ["pqT('başlığın vaat ettiği formül asetata eklenir (sayı ya da örnek eklenmez)', 'the formula the title promises is added to the slide (no number or example is added)')", "pqT(': başlığın vaat ettiği formül eklendi', ': the formula the title promises was added')",
    "pqT('Asetata eklenecek formül', 'Formula to be added to the slide')"].forEach((k) => assert.ok(ink.includes(k), k));
});

/* ---------- C: gerçek Chrome + üretim hattı ---------- */
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const unzip = (buf) => {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs);
    out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl;
  }
  return out;
};
const sik = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, '');
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const kos = (F, o) => new Promise((res, rej) => {
  o = o || {}; const { W, sayfa } = duzenek(); const H = yeniSunucu({ senkron: true });
  H.srv.listen(0, '127.0.0.1', () => {
    const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = ${JSON.stringify(F)}, X = window.__X; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  ${o.not ? "var nt = Qp('[data-pl-not]'); if (nt) { nt.value = " + JSON.stringify(o.not) + "; nt.dispatchEvent(new Event('input', { bubbles: true })); }" : ''}
  Qp('[data-pl-go]').click(); await bekle(1500);
  R.kurgu = X.ic("strips.map(function (s) { return { t: s.t, k: s.k, b: s.b, formul: s.formul || null, sp: s.sp || null, img: s.img || null, data: s.data || null, notes: s.notes || '' }; })");
  R.akis = X.ic("flowIssues().map(function (it) { return { i: it.i, fix: it.fix || '', btn: it.btn || '', msg: it.msg }; })");
  R.pm = X.ic("({ istek: plotMeta.istek, top: seritSayfa().top, talep: arr(plotMeta.butunluk && plotMeta.butunluk.talep) })");
  R.help = Qp('[data-plhelp]') ? Qp('[data-plhelp]').textContent : '';
  ${o.kurgu || ''}
  var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  var SL = "deck.slides.map(function (s) { return { id: s.id, lay: s.lay, v: s.v || 0, t: titleOf(s), notes: s.notes || '', img: s.els.filter(function (e) { return e.type === 'img'; }).length, gv: s.els.filter(function (e) { return e.gv === 'formul'; }).map(function (e) { return { text: e.text, y: e.y, h: e.h, size: e.size }; }), alt: Math.max.apply(null, s.els.filter(function (e) { return !e.gv && isFinite(e.y) && isFinite(e.h) && !(e.x <= 0 && e.h >= H); }).map(function (e) { return e.y + e.h; })), tablo: (s.els.filter(function (e) { return e.type === 'table'; })[0] || {}).table || null, madde: slaytMaddeleri(s), gundem: s.gundem || null }; })";
  var QA = "qaListe(deck).bulgu.map(function (x) { return { code: x.code, sev: x.severity, s: x.slideIndex, why: [].concat(x.why || []).join(' | '), fix: x.fix || null }; })";
  R.sl = X.ic(SL); R.qa = X.ic(QA); R.lang = X.ic('deck.lang'); R.yol = X.ic('deck.yol || null');
  R.gundemBek = X.ic("deck.slides.filter(function (s) { return gvIcerik(s) && !kyYapi(s) && !s.gundem; }).map(function (s) { return gundemMadde(titleOf(s)); })");
  ${o.sonra || ''}
  `;
    let html = sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:');
    if (o.pptx && BUNDLE) html = html.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
    const f = path.join(W, 'c93k.html'); fs.writeFileSync(f, html);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m || !m[1].trim()) return rej(new Error('diag yok ya da boş (sayfa betiği tamamlanmadı)'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});
/* kurgu aşaması deneyi: gerçek flowIssues/flowFix, sentetik şeritlerle (sonra özgün kurgu geri konur) */
const DUP = (t1, t2, b1, b2) => [{ k: 'cover', t: 'Kapak', b: [] }, { k: 'list', t: t1, b: b1, notes: '' }, { k: 'list', t: 'Storage Pricing', b: ['Prices fell in every auction round'], notes: '' }, { k: 'list', t: t2, b: b2, notes: '' }, { k: 'end', t: 'Son', b: [] }];
const ISIT = ['District heating covers most winter demand in the city', 'Heating peaks arrive in January and strain the network', 'Old pipes lose energy before it reaches homes'];
const KURGU_M = `
  X.ic("window.__akis = function (S, ist, talep, fx) { var S0 = strips, i0 = plotMeta.istek, b0 = plotMeta.butunluk; strips = S; plotMeta.istek = ist; plotMeta.butunluk = talep ? { talep: talep } : null; var L = flowIssues().filter(function (it) { return /neredeyse/.test(it.msg); }); if (fx && L[0] && L[0].fix === fx) { try { flowFix(L[0]); } catch (e) {} } var r = { L: L.map(function (it) { return { i: it.i, fix: it.fix || '', btn: it.btn || '', msg: it.msg, yeni: it.yeni || '' }; }), n: strips.length, t: strips.map(function (s) { return s.t; }) }; strips = S0; plotMeta.istek = i0; plotMeta.butunluk = b0; paintStrips(); return r; }; 1");
  R.dup = { sozlesme: window.__akis(${JSON.stringify(DUP('Storage Market Overview', 'Storage Market Overview', ['Demand grows in the south'], ['Supply follows with a delay']))}, 12, null, ''),
    serbest: window.__akis(${JSON.stringify(DUP('Storage Market Overview', 'Storage Market Overview', ['Demand grows in the south'], ['Supply follows with a delay']))}, 0, null, ''),
    fazla: window.__akis(${JSON.stringify(DUP('Storage Market Overview', 'Storage Market Overview', ['Demand grows in the south'], ['Supply follows with a delay']))}, 3, null, ''),
    bolum: window.__akis(${JSON.stringify(DUP('Limitations of the Study', 'Limitations of the Study', ['The sample is small'], ['The period is short']))}, 0, null, ''),
    dar: window.__akis(${JSON.stringify(DUP('Heating and Cooling Demand', 'Heating and Cooling Demand', ISIT, ['Cooling loads rise in July', 'Heating stays flat in spring', 'Both shape the yearly curve']))}, 12, null, 'dar') };
  R.flowHtml = d.querySelector('[data-plotdlg]').innerHTML.indexOf('data-flow-fix') >= 0;
`;
const SONRA_M = `
  R.pdf = X.ic("deck.slides.map(function (s) { var d = document.createElement('div'); d.innerHTML = slideHTML(s); return d.textContent; })");
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); };
    try { await X.ic("exportPptx(null)"); if (!window.__pptx.length) await X.ic("exportPptx(null)"); } catch (e) { R.pptxHata = String(e && e.message || e); } R.pptx = window.__pptx[window.__pptx.length - 1] || null; }
  /* tamamlama OLMADAN: PPV asetatının formül şeridi kaldırılır → denetim → Acadia planı → uygulama → yeniden denetim */
  R.acadia = X.ic("(function () { var i = -1; deck.slides.forEach(function (s, k) { if (/Positive Predictive Value/.test(titleOf(s))) i = k; }); var s = deck.slides[i], o = { i: i }; push(); s.els = s.els.filter(function (e) { return e.gv !== 'formul'; }); dirty();" +
    " var L = qaListe(deck).bulgu, x = L.filter(function (z) { return z.code === 'PROMISED_TERM_MISSING' && z.slideIndex === i; })[0]; o.bulgu = x ? { sev: x.severity, why: [].concat(x.why || []).join(' | '), fix: x.fix || null } : null;" +
    " var P = imPlan(deck, L, false), p = P.oto.filter(function (z) { return z.tur === 'formul' && z.sid === s.id; })[0]; o.is = p ? { onay: p.onay || 0 } : null; o.dar = P.oto.concat(P.model).filter(function (z) { return z.tur === 'vaat' && z.sid === s.id; }).length; if (!p) return o;" +
    " imS = { P: P, durum: 'pv' }; var html = imOnizle(deck); o.onizle = html.indexOf('data-im-formul') >= 0; P.oto = [p]; P.model = []; var u0 = undoS.length, r = imUygula(P, deck);" +
    " o.yap = r.yapilan; o.coz = r.cozulmedi; o.geri = r.geriAlinan; o.undo = undoS.length - u0; o.gv = s.els.filter(function (e) { return e.gv === 'formul'; }).map(function (e) { return e.text; }); o.baslik = titleOf(s);" +
    " o.sonra = qaListe(deck).bulgu.filter(function (z) { return z.code === 'PROMISED_TERM_MISSING' && z.slideIndex === i; }).length; o.n = deck.slides.length; return o; })()");
`;
const SONRA_G = `
  /* TR Acadia yolu: hesap vaat eden iki yeni asetat (biri bilinen kimlik, öteki bilinmeyen) */
  R.tr = X.ic("(function () { var o = {}, ekle = function (t, b) { var s = newSlide('list', t, b, { zorla: 1 }); deck.slides.splice(3, 0, s); fitSlide(s); return s; }; push();" +
    " var b = ekle('Müşteri Yaşam Boyu Değerinin Hesaplanması', ['Sadık müşteriler zaman içinde daha fazla gelir getirir', 'Elde tutma oranı arttıkça toplam değer yükselir', 'Kampanyalar ilk siparişten sonraki davranışı etkiler']);" +
    " var a = ekle('Pozitif Öngörü Değerinin Hesaplanması', ['Yanlış pozitif sonuçlar sağlıklı kişileri gereksiz ileri tetkike yönlendirir', 'Hastalık seyrek olduğunda pozitif sonuçların çoğu yanlış pozitiftir', 'Tarama sonuçları hekimle birlikte yorumlanır']); dirty();" +
    " var bul = function (s) { var i = deck.slides.indexOf(s), x = qaListe(deck).bulgu.filter(function (z) { return z.code === 'PROMISED_TERM_MISSING' && z.slideIndex === i; })[0]; return x ? { why: [].concat(x.why || []).join(' | '), fix: x.fix || null } : null; };" +
    " o.a0 = bul(a); o.b0 = bul(b); var bOnce = JSON.stringify(b.els); var P = imPlan(deck, qaListe(deck).bulgu, false), F = P.oto.filter(function (z) { return z.tur === 'formul'; }); o.isA = F.filter(function (z) { return z.sid === a.id; }).map(function (z) { return z.onay || 0; }); o.isB = F.filter(function (z) { return z.sid === b.id; }).length + P.oto.filter(function (z) { return z.tur === 'vaat' && z.sid === b.id; }).length;" +
    " P.oto = F.filter(function (z) { return z.sid === a.id; }); P.model = []; var r = imUygula(P, deck); o.yap = r.yapilan; o.gvA = a.els.filter(function (e) { return e.gv === 'formul'; }).map(function (e) { return e.text; }); o.a1 = bul(a); o.b1 = bul(b); o.bAyni = JSON.stringify(b.els) === bOnce; return o; })()");
`;
const basliklar = (F) => F.sunucu.slides.map((s) => s.title);

if (!CHROME) { console.log('  ATLANDI  C1–C6 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else (async () => {
  let M = null, G = null, Rn = null;
  await test('C1 B07+B09 Medical (canlı künye, EN): önleyici geçişten sonra akış kontrolünde başlık tekrarı uyarısı ve silme düğmesi YOK; kurgu 12 sayfa; yardım satırı formülü söyler', async () => {
    M = await kos(MED, { kurgu: KURGU_M, sonra: SONRA_M, pptx: 1 });
    assert.deepEqual(M.akis.filter((x) => /neredeyse aynı/.test(x.msg) || x.fix === 'del'), [], JSON.stringify(M.akis)); assert.deepEqual(M.akis, [], 'kendiliğinden düzeltilemeyen öneri kalmadı: ' + JSON.stringify(M.akis));
    assert.equal(M.pm.istek, 12); assert.equal(M.pm.top, 12); assert.match(M.help, /2 asetata başlığın vaat ettiği formül eklendi/);
    assert.deepEqual(M.kurgu.filter((s) => s.formul).map((s) => [s.t, s.formul.metin, s.formul.koken]), [[MS[3].title, PPV_EN, 'kimlik'], [MS[4].title, NPV_EN, 'kimlik']]);
    assert.deepEqual(M.kurgu.filter((s) => !/^(cover|end|refs)$/.test(s.k)).map((s) => s.t), basliklar(MED), 'önleyici geçiş başlığa dokunmaz');
  });
  await test('C2 B07 gerçek tekrar: 12 sayfa sözleşmesinde ve istenen/zorunlu bölümde silme ÖNERİLMEZ (dürüst not ya da "başlığı daralt"); sözleşme yokken ya da deste fazlayken silme önerilir', async () => {
    const d = M.dup, tek = (x) => { assert.equal(x.L.length, 1, JSON.stringify(x)); return x.L[0]; };
    const s = tek(d.sozlesme); assert.equal(s.fix, ''); assert.equal(s.btn, ''); assert.match(s.msg, /İstediğin 12 sayfa korunur, asetat silinmez; başlıklardan birini içeriğine göre ayrıştır\.$/);
    assert.equal(tek(d.serbest).fix, 'del'); assert.match(tek(d.serbest).btn, /asetatı sil$/); assert.equal(tek(d.fazla).fix, 'del', 'istenenden fazla sayfa: silme sözleşmeye yaklaştırır');
    const b = tek(d.bolum); assert.equal(b.fix, ''); assert.match(b.msg, /İstenen ya da zorunlu bölüm silinmez/);
    const r = tek(d.dar); assert.equal(r.fix, 'dar'); assert.equal(r.btn, 'başlığı daralt'); assert.equal(r.yeni, 'Heating Demand'); assert.equal(d.dar.n, 5, 'yıkıcı olmayan onarım: şerit sayısı aynı');
    assert.deepEqual(d.dar.t.filter((t) => /Demand/.test(t)).sort(), ['Heating Demand', 'Heating and Cooling Demand']);
  });
  await test('C3 B08 Medical basım: PPV ve NPV asetatında formül görünür şeritte (kimlik tablosundan, rakamsız), gövdenin altında ve asetat içinde; PDF baskı gövdesinde; hesap vaadi/taşma bulgusu yok; fotoğraf yok', async () => {
    assert.equal(M.lang, 'en'); const p = M.sl.find((s) => s.t === MS[3].title), n = M.sl.find((s) => s.t === MS[4].title);
    assert.deepEqual(p.gv.map((e) => e.text), [PPV_EN]); assert.deepEqual(n.gv.map((e) => e.text), [NPV_EN]);
    [p, n].forEach((s) => { const e = s.gv[0]; assert.ok(e.y >= s.alt - 1, 'şerit gövdeyle çakışmaz: ' + JSON.stringify([e, s.alt])); assert.ok(e.y + e.h <= 540 - 20, 'şerit asetat içinde'); assert.equal(s.img, 0); });
    const pi = M.sl.indexOf(p), ni = M.sl.indexOf(n); assert.ok(sik(M.pdf[pi]).includes(sik(PPV_EN)), 'PDF gövdesi PPV'); assert.ok(sik(M.pdf[ni]).includes(sik(NPV_EN)), 'PDF gövdesi NPV');
    assert.deepEqual(M.qa.filter((x) => (x.s === pi || x.s === ni) && /^(PROMISED_TERM_MISSING|TEXT_OVERFLOW|FONT_AT_MIN|CALCULATION_MISMATCH|SYNTHETIC_LABEL_MISSING)$/.test(x.code)), [], 'tamamlamadan sonra denetim susar');
    assert.equal(M.sl.filter((s) => s.gv.length).length, 2, 'vaat etmeyen asetata formül yazılmaz');
  });
  if (!BUNDLE) console.log('  ATLANDI  C3b (gerçek PPTX): pptxgenjs paketi yok — PPTXGEN_BUNDLE ile pptxgen.bundle.js yolunu verin. Bu test GEÇTİ sayılmadı.');
  else await test('C3b B08 gerçek PPTX: PPV ve NPV asetatının slide XML\'i formül satırını taşır', async () => {
    assert.ok(M.pptx, 'PPTX üretilmedi: ' + (M.pptxHata || 'writeFile çağrılmadı'));
    const z = unzip(Buffer.from(M.pptx, 'base64')), ad = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/(\d+)\.xml/)[1] - +b.match(/(\d+)\.xml/)[1]);
    assert.equal(ad.length, 12); const xml = ad.map((k) => sik(z[k].toString('utf8')));
    const pi = M.sl.findIndex((s) => s.t === MS[3].title), ni = M.sl.findIndex((s) => s.t === MS[4].title);
    assert.ok(xml[pi].includes(sik(PPV_EN)), 'PPTX PPV asetatı'); assert.ok(xml[ni].includes(sik(NPV_EN)), 'PPTX NPV asetatı');
    assert.equal(xml.filter((x) => x.includes(sik('÷ (true'))).length, 2);
  });
  await test('C4 K+B09 Medical basım: 5. asetat 2×2 sonuç tablosu (fotoğrafsız, tanımlar hücrede, kalan iki madde notta); deste 12 sayfa, gündem son başlıklarla birebir, bütün içerik başlıkları yerinde', async () => {
    const s = M.sl.find((x) => x.t === FPFN.title); assert.equal(s.lay, 'table'); assert.equal(s.img, 0);
    assert.deepEqual(s.tablo.headers, ['', 'Condition present', 'Condition absent']); assert.deepEqual(s.tablo.rows, [['Test positive', 'True positives', FPFN.bullets[0]], ['Test negative', FPFN.bullets[1], 'True negatives']]);
    assert.match(s.notes, /Detail: /); assert.ok(s.notes.includes('False positives prompt expensive or dangerous follow-up procedures') && s.notes.includes('Raising the cutoff point increases specificity'), s.notes);
    assert.equal(M.sl.length, 12); assert.equal(M.yol && M.yol.tam, 1, 'sayfa sözleşmesi tam');
    basliklar(MED).forEach((t) => assert.ok(M.sl.some((x) => x.t === t), 'içerik asetatı yok: ' + t));
    assert.deepEqual(M.sl[1].madde, M.gundemBek, 'gündem = son başlıklar');
    assert.deepEqual(M.qa.filter((x) => x.s === M.sl.indexOf(s) && /^(TEXT_OVERFLOW|FONT_AT_MIN|LONG_BULLETS)$/.test(x.code)), [], 'tablo taşmıyor, kalabalık liste bulgusu yok');
  });
  await test('C5 B08 Acadia (tamamlama olmadan): formül şeridi yoksa denetim hesap vaadini bulur; onarım formülü ONAYSIZ ekler (kimlik tablosu), başlığı DARALTMAZ; yeniden denetimde bulgu yok; tek geri al adımı; sayfa sayısı aynı', async () => {
    const a = M.acadia; assert.ok(a.bulgu, 'bulgu bekleniyordu: ' + JSON.stringify(a)); assert.equal(a.bulgu.sev, 'warning'); assert.match(a.bulgu.why, /promises a calculation; no formula is visible/);
    assert.deepEqual([a.bulgu.fix.tur, a.bulgu.fix.metin, a.bulgu.fix.koken], ['formul', PPV_EN, 'kimlik']);
    assert.deepEqual(a.is, { onay: 0 }, 'kimlik formülü sayı/olgu/kaynak eklemez: onaysız'); assert.equal(a.dar, 0, 'tamamlanabilen vaat için daraltma işi kurulmaz'); assert.equal(a.onizle, true, 'önizleme eklenecek formülü gösterir');
    assert.equal(a.yap.length, 1); assert.match(a.yap[0], /başlığın vaat ettiği formül eklendi|the formula the title promises was added/, 'sonuç iletisi arayüz dilinde (pqT)'); assert.equal(a.coz, 0); assert.equal(a.geri, 0); assert.equal(a.undo, 1);
    assert.deepEqual(a.gv, [PPV_EN]); assert.equal(a.baslik, MS[3].title, 'başlık aynı ("Interpreting" silinmedi)'); assert.equal(a.sonra, 0); assert.equal(a.n, 12);
  });
  await test('C6 B09 Güneş + Rönesans (TR, canlı künyeler): önleyici geçiş ve basımdan sonra 12 sayfa, bütün içerik başlıkları ve istenen bölüm yerinde, gündem birebir, silme önerisi yok; TR Acadia: bilinen kimlik TR formül alır, bilinmeyene formül UYDURULMAZ', async () => {
    const gf = FX('gunes'), rf = FX('ronesans');
    G = await kos(gf, { sonra: SONRA_G }); Rn = await kos(rf, { not: 'Karşılaştırma bölümü mutlaka olsun.' });
    [[G, gf], [Rn, rf]].forEach(([R, F]) => { assert.equal(R.pm.top, 12, F.konu); assert.equal(R.sl.length, 12, F.konu); assert.equal(R.yol && R.yol.tam, 1);
      basliklar(F).forEach((t) => assert.ok(R.sl.some((x) => x.t === t), 'içerik asetatı yok: ' + t)); assert.deepEqual(R.sl[1].madde, R.gundemBek, 'gündem = son başlıklar');
      assert.deepEqual(R.akis.filter((x) => x.fix === 'del'), [], 'silme önerisi yok'); assert.equal(R.sl.filter((s) => s.gv.length).length, 0, 'hesap vaat etmeyen destede formül şeridi yok'); });
    assert.ok(Rn.pm.talep.includes('karşılaştır'), 'not istenen bölümü kaydetti'); assert.ok(Rn.sl.filter((s) => /Karşılaştır/.test(s.t)).length >= 2, 'istenen bölüm asetatları yerinde');
    const t = G.tr; assert.ok(t.a0 && t.b0, JSON.stringify(t)); assert.match(t.a0.why, /başlık bir hesap vaat ediyor; asetatta formül görünmüyor/); assert.deepEqual([t.a0.fix.tur, t.a0.fix.metin], ['formul', PPV_TR]);
    assert.equal(t.b0.fix.metin, ''); assert.match(t.b0.why, /formül uydurulmaz/); assert.deepEqual(t.isA, [0]); assert.equal(t.isB, 0, 'bilinmeyen formül için iş kurulmaz');
    assert.deepEqual(t.gvA, [PPV_TR]); assert.equal(t.a1, null, 'tamamlanan asetat susar'); assert.ok(t.b1, 'bilinmeyen kalır (gizlenmez)'); assert.equal(t.bAyni, true, 'bilinmeyen asetata hiçbir şey yazılmadı');
  });
  summary();
})().catch((e) => { console.error(e); process.exit(1); });
