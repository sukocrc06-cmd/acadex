/* ==========================================================================
   ACADEX — #93 BAĞIMSIZ DENETİM DÜZELTME TURU (tests/sunum-93-denetim.js)

   NEDEN VAR (07.12.2026): #93 yerelde bittikten sonra bağımsız sondalar (KB, YN, YP, GV, KP) şu hataları yeniden üretti; tek düzeltme turu
   uygulandı, her düzeltme yerinde "#93 denetim" işareti taşır. Bu dosya o turun gerilemesini tutar: her madde için (1) sondanın ÖZGÜN girdisi
   düzeltilmiş davranışı verir, (2) doğru pozitif hâlâ yakalanır (karşı örnek), (3) ucuz olduğu yerde düzeltme metni bellekteki kopyada geri
   alınınca aynı test düşer (mutasyon).
     F1  onKaynakDestek.tam artık idCumleKapsam: konu kökleri sayının geçtiği CÜMLEDE (yan cümlede; başka sayı yoksa cümlede) olmalı.
         Önce "Güneş … 27 GW [2]" rüzgâr cümlesinin 27 GW'ına, "ihracatı 255" "ithalatı 255" cümlesine onaysız atıflanıyordu. imBirimDestek de tam ister.
     F2  idSatirDestek (#93 §K3 uzlaşma) kontrolün kullandığı parçada idCumleKapsam ≥ 1 ister: yanlış konulu parçaya yerel "destekli" kararı üretim
         uyarısını (UNVERIFIED_NUMBERS) sessizce kaldırıyordu (PPV %95 ↔ "accuracy 95% and PPV 77%").
     F3  idKimlik klinik etiket numarasını (evre/faz/aşama/stage/phase) kimlik sayar: "Evre 2: %12" "Evre 4: %12"yi desteklemez.
     F4  uyOlguDegil (istemci = sunucu): soru yalnız tek cümleyse ve kuyruk soru değilse; görüş işareti yalnız nicelik/mutlak/nedensellik/ikinci yan
         cümle taşımayan DEĞERLENDİRME cümlesini olgu dışı yapar; "personally" görüş değil; EN düz geçmiş özet değil; "-dığı"/"-acağı" tümleçtir.
     F5  asetatRol 'agenda' yalnız v=10 ya da başlığın KENDİSİ gündemse ("Agenda 2030 …", "Akış hızı …", "Outline of …" içeriktir).
     F6  durumTers (VALUE_STATUS_CHANGED ters yön, hata): hedef/tahmin işareti değerin KENDİ yan cümlesinde aranır; KB_TAHMIN ölçüt adlarını
         (beklenen yaşam süresi/getiri, expected return/value/loss/utility/life) tahmin saymaz.
     F7  hfMetinFormul en uzun adı seçer ("Break-even point = …", "point = …" değil); HF_BASKA payback/IRR; HF_EN/HF_TR "Calculating Machines",
         "Calculation Errors …", "Hesaplama Araçları Pazarı" hesap vaadi değildir.
         #93 kalan (K3): F7a-M/F7b-M/F7c-M mutasyonları yeni kaynak satırlarına göre yazıldı (beklentiler aynı); araç/hata kuyruğu, nesne kapsamı, tanı
         bağlamı/niteleyici, mecaz başlık ve TR finans bağlamının kendi testleri tests/sunum-93-formul.js'tedir.
     F8 onDenetle: sayı çıkaran öneri o sayıyı yazıyla/büyüklük sözcüğüyle geri getiremez (ON_SAYI_SOZ → 'sayi').
     F9  sunucu disFor maddenin BÜTÜN ≥2 haneli sayılarına bakar (en çok 8); önce ilk dördüne bakılıyordu.
     F10 sunucu icerik_onar 'cikar' doğrulaması hedef metindeki NBSP/NNBSP/ince boşluğu normal boşluk sayar.
     F11 IM_YOL: NOTES_SOURCES_CONFLICT, SAFETY_VALUE_CONFLICT, SAFETY_ACTION_CONFLICT, ASSUMPTION_AS_ACTUAL (yeni engel 'varsayim'), REQUIRED_DATA_MISSING.
     #93 kalan (K1): DN-F2a'nın PPV 95 satırında yerel karar artık 'partially_supported/konu' (madde 5); uzlaşmanın ikinci katı düzeltmeden ÖNCE yazılmış,
     göçsüz geçerli kalan "destekleniyor" kaydıyla sınanır. Kutup/kimlik düzeltmelerinin kendi testleri tests/sunum-93-kutup.js'tedir.
   Senaryo kimlikleri: DN-F<n><harf>; "-M" mutasyon, "-K" istemci = sunucu aynası.

   NE SINAMAZ: saf Node dilimleri (ağ, model, Chrome YOK). Kaynak parçaları sentetik cümlelerdir; denetim kurallarının davranışını kanıtlar,
   canlı üretim başarısını KANITLAMAZ. Gerçek uygulama akışı (imPlan → imUygula) tests/sunum-93-onarim.js / sunum-93-kanit.js C bölümlerindedir.
   Çalıştırma:  node tests/sunum-93-denetim.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration, loadFromSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const SRV_K = readSource(SRV_PATH);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const TRH = /[çğıöşüÇĞİÖŞÜ]/;

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- istemci düzeneği (tests/sunum-93-kanit.js ile aynı kurulum): #49 + #50 + #52 + #53 + QA dilimleri; kaynak parametreli (mutasyon) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const ADLAR = ['kyHash', 'kyNorm', 'kyKayit', 'iddiaKur', 'idKayit', 'idParcaSec', 'idK', 'idKarar', 'idKokler', 'idKapsam', 'idCumleKapsam', 'idSemantik', 'idSatirDestek',
  'qaListe', 'onHedef', 'onYerel', 'onDenetle', 'onIstek', 'onSayiCikar', 'onKaynakDestek', 'onMevcutKanit', 'onSatirAtifsiz', 'uyOlguDegil', 'uyTur', 'imAtifDuz', 'imAtifDuzMetin', 'imAtifSonra',
  'imBirimMetin', 'imBirimDestek', 'bvSayilar'];
const FAB_ARG = ['arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK'];
const fabKur = (src) => {
  const KS = satir(src, '  var kaynakSatir = function');
  const KB = cut(src, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const IB = cut(src, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
  const K52 = cut(src, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
  const B53 = cut(src, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
  const UYB = cut(src, '  /* #74-R2 (R2-03)', '  var elInner = function');
  const BVS = '  var bvSayilar = (function () {\n' + satir(src, '  var bvM = function') + '\n' + cut(src, '  var bvSayilar = function (t, kural) {', '  /* #90 §8: x bir aralığın ucuysa') + '\n  return bvSayilar; })();\n';
  const ATF = cut(src, '  var yaNums = function', '  var yaAtiflar = function') + cut(src, '  var imAtifDuzMetin = function', '  var imDevamDene = function');
  const QA = [UYB, satir(src, '  var qaKok = function'), cut(src, '  var qaAnlati = function', '  /* ---------- PHASE 6'), satir(src, '  var deckKey = function'), satir(src, '  var titleKey = function'),
    cut(src, '  var qaIcerik = function', '  var qaTeknik'), cut(src, '  var qaListe = function', '  /* onarılabilir mi'), cut(src, '  var qaHedef = function', '  var qaGeo')].join('\n');
  const STUB = `
  var undoS = [], redoS = [], qaSec = null, qaOn = null, qaSon = null, SAY = { hist: 0, render: 0, dirty: 0, kalite: 0, say: 0, mesaj: null };
  var paintHist = function () { SAY.hist++; }, renderAll = function () { SAY.render++; }, dirty = function () { SAY.dirty++; }, paintKalite = function () { SAY.kalite++; }, say = function (m) { SAY.say++; SAY.mesaj = m; };
  var snap = function () { return JSON.stringify({ slides: deck.slides, cur: deck.cur, title: deck.title }); };
  var qaTeknik = function (d) { return { durum: 'passed', bulgu: TEK(d) }; }, qaGorsel = function () { return { bulgu: [] }; }, qaGorunum = function () { return []; };
  var qaMetin = function (s, k) { return k; }, qaOneri = function () { return ''; }, qaOncelik = function (k, o) { return o === 'error' ? 'yuksek' : o === 'info' ? 'dusuk' : 'orta'; };
  var QA_KAYNAK = ['technical', 'content', 'visual'], QA_ONEM = { error: 3, warning: 2, info: 1 }, QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
  var snapHazir = function () { return true; }, FMIN = { t: 1, h: 1, ul: 1 };
` + satir(src, '  var UY_IFADE_AD = ') + '\n' + satir(src, '  var numKey = function') + '\n' + satir(src, '  var uyarEs = function') + '\n' + cut(src, '  var edUyariTasi = function', '  /* yeni kesin/getiri');
  /* imBirimDestek (#93 denetim: kd.tam) ve imBirimMetin: IM bloğundan tek tek */
  const BIR = cut(src, '  var imBirimMetin = function', '  var imBirimDestek') + satir(src, '  var imBirimDestek = function') + '\n';
  return new Function(...FAB_ARG, KS + KB + IB + K52 + B53 + QA + BVS + STUB + ATF + BIR + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + ', get deck() { return deck; } };');
};
const FAB = fabKur(ink);
/* INTEGRITY RECOVERY v3.1: #93 MEKANİZMA testleri (belgelenen sınır + mutasyon) v2 anlam-kayması katmanından ÖNCEKİ idKarar'ı sınar (katman izolasyonu: katman örtüşmesi mutantı öldürmeyi
   engeller, 'belgelenen sınır' ise v2'nin KASITLI olarak kapattığı yanlış-özne durumudur). Birleşik davranış (doğru iddia düşürülmez, yanlış özne bayraklanır): tests/sunum-v31-anlam-kaymasi.js */
const V2_SARMAL = "return typeof idKaymaUygula === 'function' ? idKaymaUygula(r, metin, sec) : r;";
assert.equal(ink.split(V2_SARMAL).length, 2, 'v2 sarmalayıcısı tek yerde');
const inkTemel = ink.replace(V2_SARMAL, 'return r;'), FABT = fabKur(inkTemel);

const sahteFn = () => { const f = () => { f.n++; return Promise.reject(new Error('ağ yok')); }; f.n = 0; return f; };
const kur = (o) => { o = o || {}; const W = { AX_EN: { t: {} } }; const F = (o.fab || FAB)(arr, txt, titleOf, DECOR, kunyeSahibi, o.deck || { slides: [] }, o.fn || sahteFn(), () => (o.deck && o.deck.lang) || 'tr', X, W, ICERIK, () => []); return F; };
const F0 = kur(), H = F0.kyHash;

/* veri (tests/sunum-93-kanit.js ile aynı biçim): s0 giriş, s1 hedef (h + ul), s2 sonuç; bag: iddia kaydına bağlanan kaynak sıraları (1'den) */
const kay = (url, ps) => { const sid = 'w' + H(url); return { sid, n: null, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const deste = (satirlar, ks, o) => { o = o || {}; ks.forEach((k, i) => { k.n = i + 1; });
  const harita = {}; ks.forEach((k, j) => { harita[String(j + 1)] = { sid: k.sid, pids: k.parca.map((p) => p.pid) }; });
  const sl = { id: 's1', lay: 'list', notes: '', els: [{ id: 'h1', type: 'h', text: o.t || 'Veri özeti', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u1', type: 'ul', text: satirlar.join('\n'), x: 40, y: 120, w: 520, h: 300, size: 20, font: 'Inter', color: '#222222' }] };
  const bag = o.bag || [];
  if (ks.length) F0.iddiaKur(sl, { k: 'list', t: sl.els[0].text, b: satirlar, pv: satirlar.map(() => [].concat(...bag.map((j) => ks[j - 1].parca.map((p, q) => ({ id: String(j), p: q, rol: 'aday' }))))) }, harita);
  return { id: 'd1', title: 'Deneme', lang: o.lang || 'tr', cur: 1, kaynaklar: ks, slides: [{ id: 's0', lay: 'list', notes: 'Giriş notu.', els: [{ id: 'h0', type: 'h', text: 'Giriş bölümü' }, { id: 'u0', type: 'ul', text: 'Bu sunum verileri birlikte ele alıyor.' }] }, sl,
    { id: 's2', lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Sonuç bölümü' }, { id: 'u2', type: 'ul', text: 'Veriler düzenli aralıklarla güncellenmeli.' }] }] }; };
const uyar = (d, satirlar, why) => { const e = d.slides[1].els[1]; e.warn = satirlar.slice(); e.why = {}; satirlar.forEach((l) => { e.why[l] = why || 'Bu değer atıf yapılan parçada geçmiyor.'; }); return d; };
const bulgular = (F, kod) => F.qaListe(F.deck).bulgu.filter((x) => !kod || x.code === kod);
const sec = (ps) => ({ parcalar: ps.map((m, i) => ({ sid: 'w' + i, pid: 'p' + i, metin: m })), tam: true });

/* ====================================================================== F1: ONAYSIZ ATIF YALNIZ CÜMLE KAPSAMIYLA ====================================================================== */
const OTEKI = 'Öteki madde burada durur.';
/* [satır, parça, dil]: aynı değer + birim, AYNI parçada ama BAŞKA cümlede başka konu için (sonda KB/p1, KB/p2) */
const F1_YANLIS = [
  ['Güneş enerjisi kurulu gücü 27 GW seviyesinde.', 'Güneş enerjisi yatırımları hızlandı. Rüzgâr enerjisi kurulu gücü 27 GW seviyesinde.', 'tr'],
  ['Türkiye’nin ihracatı 255 milyar dolar oldu.', 'Türkiye’nin ihracatı geriledi. Türkiye’nin ithalatı 255 milyar dolar oldu.', 'tr'],
  ['Solar installed capacity reached 27 GW.', 'Solar investment accelerated. Wind installed capacity reached 27 GW.', 'en']];
/* karşı örnek: değer satırın konusuyla AYNI cümlede (ikinci cümle de olsa) */
const F1_DOGRU = [
  ['Güneş enerjisi kurulu gücü 27 GW seviyesinde.', 'Rüzgâr enerjisi yatırımları hızlandı. Güneş enerjisi kurulu gücü 27 GW seviyesinde.', 'tr'],
  ['Türkiye’nin ihracatı 255 milyar dolar oldu.', 'Türkiye’nin ithalatı geriledi. Türkiye’nin ihracatı 255 milyar dolar oldu.', 'tr'],
  ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar oldu.', 'tr']];
const tekDeste = (l, parca, dil, ek) => { const ks = [kay('https://ornek.org/a', [parca])].concat(ek ? [kay('https://ornek.org/b', [ek])] : []); return uyar(deste([OTEKI, l], ks, { lang: dil }), [l]); };
const mevcut = (F, l) => F.onMevcutKanit(F.deck, l, F.kyKayit(F.deck));
const atifdz = (F) => { const T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), P = F.onYerel(T, F.deck); return arr(P).filter((p) => p.secenek === 'atifdz')[0] || null; };

test('DN-F1a sonda KB/p1–p2: aynı değer parçanın BAŞKA cümlesinde başka konu için (güneş ↔ rüzgâr, ihracat ↔ ithalat, solar ↔ wind) → #50 kararı değişmez (destek var) ama tam değil: onaysız atıf adayı yok (tek: false, tekKaynak: 0)', () => {
  F1_YANLIS.forEach(([l, p, dil]) => { const F = kur({ fab: FABT, deck: tekDeste(l, p, dil) }), mk = mevcut(F, l);
    assert.ok(mk, 'idKarar desteği korunur (öneri onaylı kalır): ' + l); assert.equal(mk.tam, false, 'tam değil: ' + l); assert.equal(mk.tek, false, 'tek değil: ' + l);
    assert.ok(F.idCumleKapsam(l, p) < 1, 'cümle kapsamı < 1: ' + l);
    const a = atifdz(F); assert.ok(a, 'atıf seçeneği yine sunulur (onayla): ' + l); assert.equal(a.tekKaynak, 0, 'onaysız değil: ' + l); });
});
test('DN-F1b karşı örnek: değer satırın konusuyla AYNI cümlede (parçanın ikinci cümlesi de olsa) → tam ve tek: onaysız atıf adayı kalır', () => {
  F1_DOGRU.forEach(([l, p, dil]) => { const F = kur({ deck: tekDeste(l, p, dil) }), mk = mevcut(F, l);
    assert.ok(mk && mk.tam === true && mk.tek === true, l + ' → ' + JSON.stringify(mk)); assert.equal(F.idCumleKapsam(l, p), 1, l);
    assert.equal(atifdz(F).tekKaynak, 1, 'onaysız aday: ' + l); });
});
test('DN-F1c yan cümle: cümlede başka bir ölçü de varsa ("accuracy 95% and PPV 77%") kökler sayının KENDİ yan cümlesinde aranır; başka sayı yoksa cümle bütünü yeter', () => {
  const PPV95 = 'The positive predictive value of the test was 95%', P_IKI = 'The accuracy of the test was 95% and the positive predictive value was 77%.';
  assert.ok(F0.idCumleKapsam(PPV95, P_IKI) < 1, 'PPV için 95 yanlış yan cümlede');
  const F = kur({ deck: tekDeste(PPV95, P_IKI, 'en') }), mk = mevcut(F, PPV95); assert.ok(!mk || mk.tam === false, 'onaysız atıf yok: ' + JSON.stringify(mk));
  /* karşı örnek: aynı cümle, kökler virgülle ayrılmış iki yan cümleye dağılmış ama cümlede başka sayı yok → cümle kapsamı */
  const PPV77 = 'The positive predictive value of the screening test is 77%', P_TEK = 'In the city screening, the positive predictive value of the test is 77%.';
  assert.equal(F0.idCumleKapsam(PPV77, P_TEK), 1, 'başka sayı yok: cümle bütünü');
  const P_SAG = 'The accuracy of the test was 95% and the positive predictive value of the screening test was 77%.';
  assert.equal(F0.idCumleKapsam(PPV77, P_SAG), 1, 'doğru yan cümle tam');
});
test('DN-F1d sonda KB/p6: CITATION_MISMATCH taşıması (imAtifDuz) yanlış cümleli kaynağa ONAYLA kurulur (onay: 1); karşı örnek: konusu aynı cümlede olan tek kaynağa onaysız (onay: 0)', () => {
  const S = 'Güneş enerjisi kurulu gücü 27 GW seviyesinde. [2]', CM = { id: 'CITATION_MISMATCH@2', code: 'CITATION_MISMATCH', severity: 'warning', slideIndex: 1, els: ['u1'], why: [], sources: ['content'], fix: { sat: S, cik: ['2'], ekle: ['1'] } };
  const dk = (p1) => uyar(deste([OTEKI, S], [kay('https://a.org/1', [p1]), kay('https://b.org/2', ['Depolama yatırımları için teşvik açıklandı.'])]), [S]);
  let F = kur({ fab: FABT, deck: dk('Güneş enerjisi yatırımları hızlandı. Rüzgâr enerjisi kurulu gücü 27 GW seviyesinde.') }), is = F.imAtifDuz(F.deck, CM);
  assert.ok(is && is.tur === 'atifduz', JSON.stringify(is)); assert.equal(is.onay, 1, 'yanlış cümle: onay ister');
  F = kur({ fab: FABT, deck: dk('Rüzgâr enerjisi yatırımları hızlandı. Güneş enerjisi kurulu gücü 27 GW seviyesinde.') }); is = F.imAtifDuz(F.deck, CM);
  assert.ok(is && is.onay === 0, 'aynı cümle: onaysız ' + JSON.stringify(is));
});
test('DN-F1-M mutasyon: onKaynakDestek kapsamı yeniden parçanın bütününden (idKapsam) ölçülürse "güneş ↔ rüzgâr" onaysız atıf adayı olur (DN-F1a yakalar)', () => {
  const m = degis(inkTemel, [['v = pp && ck.length ? idCumleKapsam(m, pp.metin) : 0;', 'v = pp && ck.length ? idKapsam(ck, pp.metin) : 0;']]);
  const FM = fabKur(m);
  F1_YANLIS.forEach(([l, p, dil]) => { const mk = mevcut(kur({ deck: tekDeste(l, p, dil), fab: FM }), l); assert.ok(mk && mk.tam === true && mk.tek === true, 'eski davranış: ' + l + ' → ' + JSON.stringify(mk)); });
});

/* imBirimDestek: onaysız birim düzeltmesi (UNIT_CHANGED → 'birim') düzeltilmiş satırı kaynak cümlesi TAM kapsamalı (sonda KB/p7) */
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0'), SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');
const ED = satir(ink, '  var ATIF_RE = ') + '\n' + satir(ink, '  var atifNo = function') + '\n' + cut(ink, '  var ED_GETIRI = ', '  var edP0 = ');
const buyukKur = (src) => new Function('arr', 'txt', 'ICERIK', 'titleOf', 'deck', SK + SA + ED + cut(src, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  var QA_KRITIK = ') + ';return { bvKur, bvBulgu, kbBulgu };')(arr, txt, ICERIK, titleOf, null);
const K = buyukKur(ink);
const birimDeste = (l, parca) => { const ks = [kay('https://a.org/1', [parca])]; ks[0].n = 1;
  return { title: 'Deneme', lang: 'tr', kaynaklar: ks, slides: [{ id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }] }, { id: 's2', lay: 'list', notes: '', src: [ks[0].sid], els: [{ id: 'e1', type: 'h', text: 'Yatırımlar' }, { id: 'e2', type: 'ul', text: l + '\n' + OTEKI }] }] }; };
const birimIs = (l, parca, fab) => { const d = birimDeste(l, parca); d.butunluk = K.bvKur(''); const b = []; K.bvBulgu(d, b); const u = b.filter((x) => x.code === 'UNIT_CHANGED')[0];
  assert.ok(u && u.fix && u.fix.tur === 'birim' && u.fix.sid, 'UNIT_CHANGED birim işi: ' + JSON.stringify(b.map((x) => x.code)));
  const F = kur({ deck: d, fab }), y = F.imBirimMetin(d.slides[1].els[1].text, u.fix); assert.ok(y, 'birim metni kurulur'); return { y, onaysiz: F.imBirimDestek(d, y.yeni, u.fix) }; };
const BIRIM_YANLIS = [
  ['Batarya depolama kapasitesi 500 MW olarak planlandı.', 'Batarya depolama yatırımı planlandı; güneş santralinin yıllık üretimi 500 MWh olarak planlandı.'],
  ['Güneş santralinin kurulu gücü 500 MW seviyesinde.', 'Güneş santralinin yıllık üretimi 500 MWh seviyesinde.'],
  ['Rüzgâr santralinin günlük üretimi 800 MW oldu.', 'Güneş santralinin günlük üretimi 800 MWh oldu.'],
  ['Batarya tesisinin depolama gücü 250 MW olarak açıklandı.', 'Batarya tesisinin depolama kapasitesi 250 MWh olarak açıklandı; gücü ayrıca duyurulacak.']];
const BIRIM_DOGRU = ['Batarya depolama kapasitesi 500 MW olarak planlandı.', 'Batarya depolama kapasitesi 500 MWh olarak planlandı.'];
test('DN-F1e sonda KB/p7: birim düzeltmesi başka ölçünün (kurulu güç ↔ yıllık üretim, rüzgâr ↔ güneş, güç ↔ kapasite) birimini alacaksa ONAYSIZ uygulanmaz (imBirimDestek false); karşı örnek: aynı ölçünün cümlesi → onaysız', () => {
  BIRIM_YANLIS.forEach(([l, p]) => { const r = birimIs(l, p); assert.equal(r.onaysiz, false, 'onay ister: ' + r.y.yeni); });
  const r = birimIs(...BIRIM_DOGRU); assert.equal(r.y.yeni, 'Batarya depolama kapasitesi 500 MWh olarak planlandı.'); assert.equal(r.onaysiz, true, 'aynı ölçü: onaysız');
});
test('DN-F1e-M mutasyon: imBirimDestek yeniden yalnız #50 desteğine (kd) bakarsa kurulu güç / rüzgâr / güç ↔ kapasite düzeltmeleri onaysız uygulanır (DN-F1e yakalar)', () => {
  const m = degis(inkTemel, [['return !!(kd && kd.tam); } catch (e) { return false; } };', 'return !!kd; } catch (e) { return false; } };']]);
  /* ilk sonda girdisinde #50 desteği de yoktu (eski kodda da onaylıydı); öteki üçü düzeltmenin yakaladığı hatadır */
  const FM = fabKur(m); BIRIM_YANLIS.slice(1).forEach(([l, p]) => assert.equal(birimIs(l, p, FM).onaysiz, true, 'eski davranış: ' + l));
});

/* ====================================================================== F2: ÜRETİM UYARISININ UZLAŞMASI ====================================================================== */
/* sonda YN/p1: satırın iddia kaydına yerel #50 kararı yazılır (otomatik/elle kontrolün yazacağı kayıt); üretimdeki e.warn ancak kontrolün parçası satırı cümle düzeyinde kapsıyorsa düşer */
/* #93 kalan (K1): eski = düzeltmeden ÖNCE yazılmış "destekleniyor" kaydı (surum 1; metin ve kaynak imzası aynıysa göçsüz geçerli kalır). Yerel karar
   artık bu satırda destek vermiyorsa (PPV 95 → 'konu', olumsuzlayan parça → 'olumsuz') uzlaşmanın ikinci katı (idSatirDestek → idCumleKapsam) bu kayıtla sınanır. */
const uzlasma = (l, parca, why, dil, fab, eski) => { const d = uyar(deste([l, 'Öteki madde burada durur ve başka şey söyler.'], [kay('https://www.ornek.gov.tr/a', [parca])], { bag: [1], lang: dil }), [l], why);
  const F = kur({ deck: d, fab }), e = F.deck.slides[1].els[1], reg = F.kyKayit(F.deck), r = e.iddia.filter((q) => q.h === F.kyHash(F.kyNorm(l)))[0]; assert.ok(r, 'iddia kaydı');
  const once = bulgular(F, 'UNVERIFIED_NUMBERS').length, s = F.idParcaSec(r, reg), yerel = F.idKarar(r.text, s);
  const det = eski ? { durum: 'supported', kod: 'eslesti', kullanilan: s.parcalar.map((p) => ({ sid: p.sid, pid: p.pid, iliski: 'supports' })), esit: 1, yok: false } : yerel; r.kontrol = F.idKayit(r, s, det, 'yerel', '');
  return { once, sonra: bulgular(F, 'UNVERIFIED_NUMBERS').length, durum: det.durum, yerel: (yerel.durum || 'null') + '/' + yerel.kod, destek: F.idSatirDestek(e, l, reg, F.deck), sem: F.idSemantik(r, reg, F.deck) }; };
const F2_YANLIS = [['Türkiye ihracatı 2023 yılında 255 milyar dolar oldu [1]', 'Türkiye ithalatı 2023 yılında 255 milyar dolar oldu.', 'Kaynakta bu değer ithalat için geçiyor.', 'tr'],
  ['The positive predictive value of the test was 95% [1]', 'The accuracy of the test was 95% and the positive predictive value was 77%.', 'The source gives 95% for accuracy, not PPV; PPV is 77%.', 'en', 'partially_supported/konu']];      /* 5.: #93 kalan yerel karar; eski kayıtla */
test('DN-F2a sonda YN/p1: yanlış konulu parçaya yerel "destekleniyor" kararı (#50 SUPPORTED) üretim uyarısını KALDIRMAZ (ihracat ↔ ithalat; PPV 95 ↔ "accuracy 95% and PPV 77%")', () => {
  F2_YANLIS.forEach(([l, p, why, dil, yeni]) => { const r = uzlasma(l, p, why, dil, undefined, !!yeni);
    if (yeni) assert.equal(r.yerel, yeni, '#93 kalan (madde 5): yerel karar artık destek değil: ' + l);      /* PPV 95 kararı sıkılaştı; ikinci kat eski "destekleniyor" kaydıyla sınanır */
    assert.equal(r.durum, 'supported', 'yerel karar destekli (düzeneğin ön koşulu): ' + l); assert.equal(r.sem, 'SUPPORTED');
    assert.equal(r.destek, false, 'uzlaşma yok: ' + l); assert.deepEqual([r.once, r.sonra], [1, 1], 'uyarı durur: ' + l); });
});
test('DN-F2b karşı örnek: kontrolün parçası satırı aynı cümlede birebir kapsıyorsa uyarı uzlaşır (bulgu düşer)', () => {
  const r = uzlasma('Türkiye ihracatı 2023 yılında 255 milyar dolar oldu [1]', 'Türkiye ihracatı 2023 yılında 255 milyar dolar oldu.', 'Bu değer atıf yapılan parçada geçmiyor.', 'tr');
  assert.equal(r.durum, 'supported'); assert.equal(r.destek, true); assert.deepEqual([r.once, r.sonra], [1, 0]);
  /* iki ölçülü cümlede doğru ölçü: kökler 77'nin KENDİ yan cümlesinde → uzlaşır */
  const r2 = uzlasma('The positive predictive value was 77% [1]', 'The accuracy of the test was 95% and the positive predictive value was 77%.', 'not in source', 'en');
  assert.equal(r2.destek, true, 'doğru yan cümle'); assert.deepEqual([r2.once, r2.sonra], [1, 0]);
});
test('DN-F2-M mutasyon: idSatirDestek cümle kapsamı koşulu kaldırılırsa ihracat satırının uyarısı ithalat parçasıyla düşer (DN-F2a yakalar)', () => {
  const m = degis(ink, [['return !!(p && p.metin && idCumleKapsam(m, String(p.metin)) >= 1); }); });', 'return !!p; }); });']]);
  const FM = fabKur(m); F2_YANLIS.forEach(([l, p, why, dil, yeni]) => { const r = uzlasma(l, p, why, dil, FM, !!yeni); assert.deepEqual([r.once, r.sonra], [1, 0], 'eski davranış: uyarı sessizce kalkar: ' + l); });
});

/* ====================================================================== F3: KLİNİK ETİKET NUMARASI KİMLİKTİR ====================================================================== */
const F3_YANLIS = [['Evre 4: beş yıllık sağkalım %12 düzeyindedir.', 'Evre 2: beş yıllık sağkalım %12 düzeyindedir.'], ['Stage 4: five-year survival is 12%.', 'Stage 2: five-year survival is 12%.'],
  ['Faz 3: çalışmaya 300 hasta katıldı.', 'Faz 2: çalışmaya 300 hasta katıldı.'], ['Phase 3: the trial enrolled 300 patients.', 'Phase 1: the trial enrolled 300 patients.'], ['Aşama 2: maliyet 40 milyon lira oldu.', 'Aşama 1: maliyet 40 milyon lira oldu.']];
test('DN-F3a sonda YN/p7: "Evre 2: %12" "Evre 4: %12"yi desteklemez (evre/faz/aşama/stage/phase etiketi olgunun kimliği; TR/EN)', () => {
  F3_YANLIS.forEach(([a, b]) => { const r = F0.idKarar(a, sec([b])); assert.notEqual(r.durum, 'supported', a + ' ⇐ ' + b + ' → ' + r.durum + '/' + r.kod); });
});
test('DN-F3b karşı örnek: aynı etiket desteklenir; belge numarası (Tablo/Adım) kimlik değildir ("Tablo 2" "Tablo 5"teki aynı olguyu destekler)', () => {
  F3_YANLIS.forEach(([a]) => assert.equal(F0.idKarar(a, sec([a])).durum, 'supported', a));
  assert.equal(F0.idKarar('Tablo 5: ihracat 255 milyar dolar oldu.', sec(['Tablo 2: ihracat 255 milyar dolar oldu.'])).durum, 'supported');
});
test('DN-F3-M mutasyon: etiket istisnası kaldırılırsa beş etiket çiftinin hepsi desteklenir (DN-F3a yakalar)', () => {
  const m = degis(ink, [[" && !(tur === 'etiket' && ID_ETIKET_KIM.test(s0.slice(Math.max(0, off - 12), off)))) return n;", ') return n;']]);
  const FM = kur({ fab: fabKur(m) }); F3_YANLIS.forEach(([a, b]) => assert.equal(FM.idKarar(a, sec([b])).durum, 'supported', 'eski davranış: ' + a));
});

/* ====================================================================== F4: OLGU DEĞİL SINIFLAYICISI (istemci = sunucu) ====================================================================== */
const F4_OLGU_DEGIL = ['Should patients stop taking insulin before surgery?', 'Bence bu tasarım daha kullanışlı.', 'In my opinion, the second chart is clearer.', 'Bizce bu yöntem daha anlaşılır.', 'Neden önemli?',
  'I think the new layout is easier to read.', 'We have now looked at the method.'];      /* yalın değerlendirme; "have" ile özet hâlâ yol haritası */
/* hepsi düzeltmeden ÖNCE "olgu değil" sayılıyordu (DN-F4-M tam geri alımla sınar) */
const F4_IDDIA = [
  'Screening tests are always accurate. So why do false positives happen?', 'Aşılar güvenlidir. Peki neden korkuyoruz?',      /* olgu cümlesi + soru */
  'Statins cause diabetes, don’t they?', 'Vaccines are completely safe, right?',      /* kuyruk soru */
  'Bize göre faiz indirimi enflasyonu düşürdü.', 'Kanımca ilaç çocuklar için güvenlidir.', 'We believe the treatment is safe for children.',      /* görüş işareti + olgu (değerlendirme değil) */
  'From our perspective, aspirin prevents strokes in all adults.', 'Bence en iyi tedavi her hastada işe yarar.',      /* görüş + nicelik/mutlak */
  'Personally identifiable data is never stored by the hospital.',      /* "personally" görüş değil */
  'Bu bölümde enflasyonun neden yükseldiği ele alınıyor.', 'Bu bölümde faizlerin neden düşeceği ele alınıyor.',      /* yalın "-dığı" / "-acağı" tümleci */
  'We looked at patients in three hospitals.', 'Next, we looked at the results.'];      /* EN düz geçmiş: özet değil, araştırma iddiası */
test('DN-F4a sonda YN/p3 + KP/p1–p2: soru/görüş/çerçeve kılığındaki olgu iddiası iddia KALIR; tek cümlelik soru ve yalın değerlendirme olgu dışı kalır', () => {
  F4_OLGU_DEGIL.forEach((t) => assert.equal(F0.uyOlguDegil(t), true, 'olgu değil olmalı: ' + t));
  F4_IDDIA.forEach((t) => { assert.equal(F0.uyOlguDegil(t), false, 'iddia kalmalı: ' + t); assert.notEqual(F0.uyTur(t, 'kaynakta geçmiyor'), 'yok', 'uyarı türü düşmez: ' + t); });
});
const uyKur = (src) => new Function('arr', 'titleOf', 'deck', 'X', cut(src, '  /* #74-R2 (R2-03)', '  var elInner = function') + ';return { uyOlguDegil: uyOlguDegil };')(arr, () => '', { slides: [] }, (t) => t);
/* F4'ün bütün değişiklikleri geri: tümleç (-dığı/-acağı), soru kapısı, görüş kapısı, nicelik/yan cümle reddi, "personally", EN düz geçmiş özet */
const F4_ESKI = (src) => degis(src, [
  [satir(src, '  var UY_NA_TUMCE = '), "  var UY_NA_TUMCE = /(?:^|[^\\p{L}])that(?![\\p{L}])|[dt][ıiuü]ğ[ıiuü]n/u;"],
  [satir(src, "    if (/\\?[\"”’)]*$/.test(x) && !"), "    if (/\\?[\"”’)]*$/.test(x)) return true;"],
  [satir(src, '    var iddiaF = v(UY_NA_NICEL)'), ''],
  [satir(src, '    if (v(UY_NA_GORUS) && v(UY_NA_DEGER) && !iddiaO'), '    if (v(UY_NA_GORUS)) return true;'],
  ['    if (n > 16 || /[.!?…]\\s+\\S/.test(x) || v(UY_NA_TUMCE) || iddiaF || yan) return false;', '    if (n > 16 || /[.!?…]\\s+\\S/.test(x) || v(UY_NA_TUMCE)) return false;'],
  ['|in my view|in our view|from my perspective|', '|in my view|in our view|personally|from my perspective|'],
  ["we(?: have|['’]ve)(?: now| just| already)* (?:looked at", "we(?: have|['’]ve)?(?: now| just| already)* (?:looked at"]]);
test('DN-F4-M mutasyon: F4 değişikliklerinin hepsi geri alınırsa DN-F4a\'nın HER iddia girdisi yeniden "olgu değil" sayılır (girdiler gerçek hatayı yeniden üretir); olgu dışı girdiler değişmez', () => {
  const U = uyKur(F4_ESKI(ink)), G = uyKur(ink);
  assert.deepEqual(F4_IDDIA.filter((t) => U.uyOlguDegil(t) !== true), [], 'eski kodda hepsi olgu dışıydı');
  assert.deepEqual(F4_IDDIA.filter((t) => G.uyOlguDegil(t) !== false), [], 'düzenek gerçek kaynakta DN-F4a ile aynı sonucu verir');
  F4_OLGU_DEGIL.forEach((t) => assert.equal(U.uyOlguDegil(t), true, t));
});
test('DN-F4-K ayna: yeni girdilerin hepsinde sunucu uyOlguDegil/uyTur = istemci (canlı sunucunun anlam denetimi aynı kararı verir)', () => {
  const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]);
  const S = loadFromSource(SRV_PATH, UYS);
  F4_OLGU_DEGIL.concat(F4_IDDIA).forEach((t) => { assert.equal(S.uyOlguDegil(t), F0.uyOlguDegil(t), 'uyOlguDegil ayrıştı: ' + t); assert.equal(S.uyTur(t, 'kaynakta geçmiyor'), F0.uyTur(t, 'kaynakta geçmiyor'), 'uyTur ayrıştı: ' + t); });
});

/* ====================================================================== F5: ASETAT ROLÜ — GÜNDEM ====================================================================== */
const rolKur = (src) => new Function('arr', 'titleOf', 'fitTaban', 'kunyeSahibi', satir(src, '  var kaynakSatir = function') + '\n' + satir(src, '  var kyYapi = function') + '\n' + cut(src, '  var asetatRol = function (sl) {', '  var kyCapa = function') +
  satir(src, '  var bodyOf = function') + '\n' + satir(src, '  var KOK_YOGUN = 95') + '\n' + cut(src, '  var kkSoz = function', '  var kokYerel = function') + ';return { asetatRol, kkYogun, kyYapi };')(arr, titleOf, null, () => false);
const ROL = rolKur(ink);
const UZUN = Array.from({ length: 8 }, (_, i) => 'Sürdürülebilir kalkınma hedefi ' + (i + 1) + ' yoksulluğun azaltılması için ülkelerin ulusal bütçelerinden ayırması gereken payı ve izleme göstergelerini ayrıntılı biçimde tanımlar').join('\n');
const rolAs = (t, v) => ({ id: 'x', lay: 'list', v: v || 0, els: [{ id: 'h', type: 'h', text: t }, { id: 'u', type: 'ul', text: UZUN }] });
const F5_ICERIK = ['Agenda 2030: sürdürülebilir kalkınma hedefleri', 'Akış hızı ve basınç kaybı', 'Akış diyagramı ve sipariş süreci', 'Outline of the Marshall Plan', 'Contents of the mRNA vaccine', 'Gündem maddesi olarak enflasyon', 'İçindekiler maddesi tartışması'];
const F5_GUNDEM = ['Gündem', 'Agenda', 'İçindekiler', 'Sunum akışı', 'Akış', 'Outline of today’s talk', 'Agenda for today', 'Gündem: bugünkü konular', 'Table of contents'];
test('DN-F5a sonda KP/p3 + YN: başlığı gündem sözcüğüyle BAŞLAYAN içerik asetatı içeriktir; yoğunluk kuralı (kkYogun) ona uygulanır', () => {
  F5_ICERIK.forEach((t) => { const s = rolAs(t); assert.equal(ROL.asetatRol(s), 'content', t); assert.ok(ROL.kkYogun(s) > 95, 'yoğunluk sayılır: ' + t); });
});
test('DN-F5b karşı örnek: başlığın kendisi gündemse ya da düzen v=10 (gündem kurgusu) ise rol agenda, yoğunluk kuralı uygulanmaz', () => {
  F5_GUNDEM.forEach((t) => { const s = rolAs(t); assert.equal(ROL.asetatRol(s), 'agenda', t); assert.equal(ROL.kkYogun(s), 0, t); });
  assert.equal(ROL.asetatRol(rolAs('Bugün konuşacaklarımız', 10)), 'agenda', 'v=10');
});
test('DN-F5-M mutasyon: ortak gündem tanımı (ROL_GUNDEM) yeniden başlık önekine bakarsa "Agenda 2030 …" ve "Akış hızı …" gündem sayılır (DN-F5a yakalar)', () => {
  /* #93 kalan (R2-6): rol satırı artık kyYapi ile ortak ROL_GUNDEM'i okur; eski mutasyon (rol satırını kyYapi çağrısıyla değiştirmek) eski hatayı üretmez,
     çünkü kyYapi da düzeldi. Aynı kök (önek kalıbı) ortak tanımın kendisine geri konur: ikisi birden bozulur, beklenti aynı. */
  const satirR = satir(ink, '  var ROL_GUNDEM = ');
  const R = rolKur(degis(ink, [[satirR, "  var ROL_GUNDEM = /^(gündem|[iİ]çindekiler|akış|sunum akışı|agenda|outline|contents)(?![\\p{L}\\p{N}])/iu;"]]));
  F5_ICERIK.forEach((t) => assert.equal(R.kyYapi(rolAs(t)), true, 'kyYapi de eski davranışa döner: ' + t));
  F5_ICERIK.forEach((t) => { assert.equal(R.asetatRol(rolAs(t)), 'agenda', 'eski davranış: ' + t); assert.equal(R.kkYogun(rolAs(t)), 0, 'yoğunluktan muaf kalırdı: ' + t); });
});

/* ====================================================================== F6: DURUM TERS YÖNÜ (VALUE_STATUS_CHANGED, hata) ====================================================================== */
const kbKay = (L) => arr(L).map((m, i) => ({ sid: 'k' + (i + 1), n: i + 1, baslik: 'Kaynak ' + (i + 1), url: 'https://ornek.org/' + (i + 1), parca: [{ pid: 'p' + (i + 1), metin: m }] }));
const kbDeste = (bas, satirlar, kaynaklar, dil) => ({ title: 'Deneme', lang: dil || 'tr', updated: Date.UTC(2026, 11, 6), kaynaklar: kbKay(kaynaklar), slides: [
  { id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }, { id: 'e0b', type: 't', text: 'Aralık 2026' }] },
  { id: 's2', lay: 'list', notes: '', els: [{ id: 'e1', type: 'h', text: bas }, { id: 'e2', type: 'ul', text: satirlar.join('\n') }] }] });
const kbBul = (KK, d) => { d = kopya(d); d.butunluk = KK.bvKur(''); const once = JSON.stringify(d), b = []; KK.kbBulgu(d, b); assert.equal(JSON.stringify(d), once, 'denetim desteyi değiştirmez'); return b; };
const vsc = (KK, ...a) => kbBul(KK, kbDeste(...a)).filter((z) => z.code === 'VALUE_STATUS_CHANGED');
/* [başlık, satır, kaynak cümlesi, dil]: değer kaynakta GERÇEKLEŞEN; hedef/tahmin işareti cümlenin BAŞKA yan cümlesinde (sonda YP/p3) */
const F6_YANLIS = [
  ['Güneş Enerjisi', 'Güneş kurulu gücü 2024 sonunda 19,6 GW\'a ulaştı. [1]', 'Türkiye 2035 hedefini 52,9 GW olarak belirlerken güneş kurulu gücü 2024 sonunda 19,6 GW oldu.', 'tr'],
  ['Enflasyon', 'Yıllık enflasyon 2023 sonunda %64,8\'e yükseldi. [1]', 'Yıllık enflasyon 2023 sonunda %64,8 oldu; Merkez Bankası hedefi %5.', 'tr'],
  ['Solar', 'Solar capacity reached 19.6 GW in 2024. [1]', 'Solar capacity hit 19.6 GW in 2024, well ahead of the 2025 target of 18 GW.', 'en'],
  ['Eğitim', 'Okullaşma oranı 2022\'de %95\'e ulaştı. [1]', 'Okullaşma oranı 2022 yılında %95 olarak hesaplandı; plan döneminin sonunda %100 amaçlanıyor.', 'tr']];
const F6_DOGRU = [['Solar', 'Solar capacity reached 52.9 GW. [1]', 'The government target is 52.9 GW by 2035.', 'en'],
  ['Güneş', 'Kurulu güç 52,9 GW seviyesine ulaştı. [1]', 'Hedef: 2035 yılında kurulu güç 52,9 GW.', 'tr'],      /* yüklemsiz yan cümle cümlenin işaretini alır */
  ['Güneş', 'Güneş kurulu gücü 52,9 GW\'a ulaştı. [1]', 'Türkiye güneş kurulu gücü için 2035 hedefini 52,9 GW olarak belirledi.', 'tr'],
  /* sondanın KENDİ cümlesi: hedef yan cümlesindeki değer (52,9 GW) gerçekleşmiş yazılırsa yine hata — düzeltme kuralı kör etmez */
  ['Güneş', 'Güneş kurulu gücü 52,9 GW\'a ulaştı. [1]', 'Türkiye 2035 hedefini 52,9 GW olarak belirlerken güneş kurulu gücü 2024 sonunda 19,6 GW oldu.', 'tr'],
  ['Enflasyon', 'Yıllık enflasyon 2023 sonunda %5\'e yükseldi. [1]', 'Yıllık enflasyon 2023 sonunda %64,8 oldu; Merkez Bankası hedefi %5.', 'tr'],
  ['Solar', 'Solar capacity reached 18 GW in 2025. [1]', 'Solar capacity hit 19.6 GW in 2024, well ahead of the 2025 target of 18 GW.', 'en']];
test('DN-F6a sonda YP/p3: kaynak değeri GERÇEKLEŞMİŞ veriyor, hedef/tahmin cümlenin başka yan cümlesinde → VALUE_STATUS_CHANGED (hata) YOK (TR/EN)', () => {
  F6_YANLIS.forEach(([bas, l, k, dil]) => assert.deepEqual(vsc(K, bas, [l], [k], dil).map((z) => z.why), [], l));
});
test('DN-F6b karşı örnek: kaynak değeri YALNIZ hedef/tahmin olarak veriyor, destede gerçekleşmiş → VALUE_STATUS_CHANGED hata düzeyinde yakalanır ("Solar capacity reached 52.9 GW" ↔ "The government target is 52.9 GW by 2035")', () => {
  F6_DOGRU.forEach(([bas, l, k, dil]) => { const b = vsc(K, bas, [l], [k], dil); assert.equal(b.length, 1, l + ' → ' + JSON.stringify(b)); assert.equal(b[0].severity, 'error'); });
});
test('DN-F6-M mutasyon: hedef işareti yeniden cümlenin bütününde aranırsa gerçekleşen değerler hata bulgusu alır (DN-F6a yakalar)', () => {
  const m = degis(ink, [['if (!E.length || !E.every(function (c) { return esY(c).every(function (y) { return hedefYan(c, y); }); })) return;', 'if (!E.length || !E.every(function (c) { return (KB_HEDEF.test(c) || KB_TAHMIN.test(c)) && !gercekMi(c); })) return;']]);
  const KM = buyukKur(m), yakalanan = F6_YANLIS.filter(([bas, l, k, dil]) => vsc(KM, bas, [l], [k], dil).length > 0).map((x) => x[1]);
  assert.deepEqual(yakalanan, F6_YANLIS.map((x) => x[1]), 'eski davranış: sondaların hepsi hata verir');
  F6_DOGRU.forEach(([bas, l, k, dil]) => assert.equal(vsc(KM, bas, [l], [k], dil).length, 1, 'karşı örnekler eski kodda da yakalanır: ' + l));
});
const KB_TAHMIN = new RegExp(ink.match(/\n  var KB_TAHMIN = \/(.+?)\/iu;/)[1], 'iu');
const plan = (KK, ...a) => kbBul(KK, kbDeste(...a)).filter((z) => z.code === 'UNSUPPORTED_NUMERIC_CLAIM' && /hedef\/plan/.test(z.why));
test('DN-F6c sonda YP/p11: KB_TAHMIN ölçüt adını tahmin saymaz ("doğuşta beklenen yaşam süresi", "beklenen getiri", expected return/loss/utility/life); gerçek tahmin işaretleri yakalanır', () => {
  ['doğuşta beklenen yaşam süresi', 'portföyün beklenen getirisi', 'beklenen kayıp', 'expected return of the portfolio', 'expected loss',      /* denetim-2 (R1-03): 'beklenen değer'/'expected value' tahmindir (D2-1) */ 'expected utility', 'life expectancy and expected life'].forEach((t) => assert.ok(!KB_TAHMIN.test(t), 'ölçüt adı: ' + t));
  ['satışların artması bekleniyor', 'büyümenin sürmesi beklenmektedir', 'beklenen artış', 'sales are expected to grow', 'the forecast for 2030', 'projected demand', 'tahmini değer'].forEach((t) => assert.ok(KB_TAHMIN.test(t), 'tahmin: ' + t));
  assert.deepEqual(plan(K, 'Sağlık göstergeleri', ['Türkiye\'de doğuşta beklenen yaşam süresi 2022\'de 77,5 yıl düzeyinde. [1]'], ['Doğuşta beklenen yaşam süresi 2022 yılında 77,5 yıl oldu.']), [], 'ölçüt adı geçmiş dönem uyarısı vermez');
  assert.deepEqual(plan(K, 'Portföy', ['2023 yılında portföyün beklenen getirisi %12 olarak hesaplandı. [1]'], ['Portföyün beklenen getirisi 2023 yılında %12 olarak hesaplandı.']), []);
});
test('DN-F6c-M mutasyon: KB_TAHMIN eski hâline dönerse "beklenen getirisi %12 … hesaplandı" geçmiş dönem hedef uyarısı alır (DN-F6c yakalar)', () => {
  const eski = satir(ink, '  var KB_TAHMIN = ');
  const m = degis(ink, [[eski, '  var KB_TAHMIN = /tahmin|öngörül|beklen(?:iyor|en|mekte)|forecast|expected|projected|projeksiyon/iu;']]);
  assert.equal(plan(buyukKur(m), 'Portföy', ['2023 yılında portföyün beklenen getirisi %12 olarak hesaplandı. [1]'], ['Portföyün beklenen getirisi 2023 yılında %12 olarak hesaplandı.']).length, 1, 'eski davranış');
});

/* ====================================================================== F7: FORMÜL ADI · FİNANS BAĞLAMI · HESAP VAADİ ====================================================================== */
const SEV = (kod) => { const m = ink.match(new RegExp('\\n    ' + kod + ": \\['(\\w+)'")); assert.ok(m, 'ICERIK kaydı yok: ' + kod); return m[1]; };
const HF_ICERIK = { PROMISED_TERM_MISSING: [SEV('PROMISED_TERM_MISSING')], CALCULATION_MISMATCH: [SEV('CALCULATION_MISMATCH')], SYNTHETIC_LABEL_MISSING: [SEV('SYNTHETIC_LABEL_MISSING')] };
const gvKoy = (sl, h, o) => { const e = Object.assign({ type: 't', x: 70, y: 540 - 22 - h, w: 820, h }, o); sl.els.push(e); return e; };
const kyKayitD = (d) => { const r = {}; arr(d && d.kaynaklar).forEach((k) => { r[k.sid] = k; }); return r; };
const hfKur = (src) => new Function('arr', 'titleOf', 'elMetni', 'gvKoy', 'gvIcerik', 'kyYapi', 'kyKayit', 'ICERIK', 'W', 'H',
  satir(src, '  var qaKok = ') + '\n' + satir(src, '  var VT_BAG = ') + '\n' + satir(src, '  var vtKat = ') + '\n' + cut(src, '  var vtGovde = function', '  var vaatBulgu = function') + cut(src, '  var vtNotta = function', '  /* #93 §10 son */') +
  ';return { hfVaatSoz, hfBul, hfMetinFormul, hfSeritKur };')(arr, (s) => s.t, (e) => e.text || '', gvKoy, (s) => !/^(cover|refs|end)$/.test(s.lay), () => false, kyKayitD, HF_ICERIK, 960, 540);
const HF = hfKur(ink);
const F7_AD = [['Calculating Break-Even Point', 'Remember: Break-even point = fixed costs / (price - variable cost). Profit follows.', 'Break-even point = fixed costs / (price - variable cost)'],
  ['Calculating the Debt-to-Equity Ratio', 'Debt-to-equity ratio = total liabilities / shareholder equity.', 'Debt-to-equity ratio = total liabilities / shareholder equity'],
  ['Öz Sermaye Kârlılığının Hesaplanması', 'Öz sermaye kârlılığı = net kâr / öz sermaye.', 'Öz sermaye kârlılığı = net kâr / öz sermaye']];
test('DN-F7a sonda KP/p10: notta yazılı formülün adı EN UZUN eşleşen adla alınır ("Break-even point = …", "Öz sermaye kârlılığı = …"); kurgu şeridine de aynı metin gider', () => {
  F7_AD.forEach(([t, not, bek]) => { assert.equal(HF.hfMetinFormul(t, not), bek, t);
    const S = [{ k: 'cover', t: 'Kapak', b: [] }, { k: 'list', t, b: ['Fixed costs must be covered by the contribution margin', 'Volume drives the final result'], notes: not }];
    assert.equal(HF.hfSeritKur(S, !TRH.test(t), []), 1, t); assert.deepEqual([S[1].formul.koken, S[1].formul.metin], ['not', bek], t); });
});
/* #93 kalan (K3): kesik adı artık iki kural birlikte önler (en uzun ad önce + nesne kapsamı: ad, başlığın vaat ettiği ölçünün bütün içerik sözcüklerini
   taşır). Yalnız döngü ters çevrilirse kapsam kuralı kesik adı zaten reddeder ve mutasyon hiçbir şey göstermezdi; bu yüzden mutasyon ikisini birden geri
   alır. BEKLENEN ÇIKTI DEĞİŞMEDİ (aynı kesik adlar). Kapsam kuralının kendi mutasyonu tests/sunum-93-formul.js FR-3-M'dedir. */
const HF_KAPSAM = ' && OP.some(function (p) { return p.every(function (o) { return S.some(function (w) { return hfKokEs(w, o); }); }); })';
test('DN-F7a-M mutasyon: ad yeniden en kısadan aranırsa VE nesne kapsamı kalkarsa kesik ad yazılır ("point = …", "kârlılığı = …") (DN-F7a yakalar)', () => {
  const m = degis(ink, [['for (var n = Math.min(5, W.length); n >= 1 && !sol; n--) {', 'for (var n = 1; n <= Math.min(5, W.length) && !sol; n++) {'], [HF_KAPSAM, '']]), HM = hfKur(m);
  assert.deepEqual(F7_AD.map(([t, not]) => HM.hfMetinFormul(t, not)), ['point = fixed costs / (price - variable cost)', 'ratio = total liabilities / shareholder equity', 'kârlılığı = net kâr / öz sermaye']);
});
const DESTE_NPV = 'Cost-Effectiveness of a New Diagnostic Test\nThe diagnostic test costs $12 per patient.\nInvestment pays back in 4 years; NPV is positive at an 8% hurdle rate.';
test('DN-F7b sonda KB/p3: tanı testi destesinde "Calculating NPV and Payback" finans NPV\'sidir → negatif öngörü değeri kimliği bağlanmaz (IRR de); karşı örnek: tanı bağlamındaki NPV kimliği bağlanır', () => {
  assert.equal(HF.hfBul('Calculating NPV and Payback for the Programme', DESTE_NPV, '', [], true), null);
  assert.equal(HF.hfBul('Calculating NPV for the Screening Programme', 'Screening test economics\nThe internal rate of return of the screening test programme is 9%.', '', [], true), null, 'internal rate of return');
  const k = HF.hfBul('Calculating NPV', 'Screening test accuracy\nTrue negatives and false negatives determine the NPV of a screening test.', '', [], true);
  assert.ok(k && k.koken === 'kimlik' && /^Negative predictive value \(NPV\) = true negatives ÷/.test(k.metin), JSON.stringify(k));
});
test('DN-F7b-M mutasyon: HF_BASKA eski listeye dönerse "NPV and Payback" negatif öngörü değeri formülü alır (DN-F7b yakalar)', () => {
  /* #93 kalan (K3): liste TR "geri öde|yatırım|getiri oran" ve EN "pays back|repay|investment|rate of return" ile genişledi, eski arama dizesi artık yok;
     mutasyon satırın tamamını denetim ÖNCESİ listeye döndürür. Beklenti aynı (NPV kimliği geri gelir). */
  const m = degis(ink, [[satir(ink, '  var HF_BASKA = '), '  var HF_BASKA = /net present|net bugünkü|pay[- ]per[- ]view|discount rate|iskonto|cash flow|nakit akı/iu;']]);
  const k = hfKur(m).hfBul('Calculating NPV and Payback for the Programme', DESTE_NPV, '', [], true); assert.ok(k && k.koken === 'kimlik' && /Negative predictive value/.test(k.metin), 'eski davranış: ' + JSON.stringify(k));
});
const F7_VAAT_YOK = ['Calculating Machines: From Pascal to Babbage', 'Calculation Errors Behind the Mars Climate Orbiter Loss', 'Carbon Footprint Calculation Tools Market', 'Hesaplama Araçları Pazarı', 'Ada Lovelace ve Hesaplama Makinesi', 'Vergi Hesaplama Yazılımları Pazarı'];
const F7_VAAT = [['Calculating Break-Even Point', 'Calculating'], ['How Banks Calculate Credit Risk', 'Calculate'], ['Maliyet Hesaplama Yöntemleri', 'Hesaplama'], ['Emeklilik Maaşı Nasıl Hesaplanır', 'Nasıl Hesaplanır'], ['Net Bugünkü Değerin Hesaplanması', 'Hesaplanması']];
test('DN-F7c sonda YP/p7: hesap makinesi/araç/hata/pazar başlığı hesap vaadi değildir (hfVaatSoz boş); karşı örnek: gerçek hesap başlıkları vaat olarak kalır', () => {
  F7_VAAT_YOK.forEach((t) => assert.equal(HF.hfVaatSoz(t), '', t));
  F7_VAAT.forEach(([t, v]) => assert.equal(HF.hfVaatSoz(t), v, t));
});
test('DN-F7c-M mutasyon: HF_EN / HF_TR olumsuz ileri bakışı kaldırılırsa "Calculating Machines" ve "Hesaplama Araçları Pazarı" vaat sayılır (DN-F7c yakalar)', () => {
  const hfEn = satir(ink, '  var HF_EN = new RegExp('), hfTr = satir(ink, '  var HF_TR = new RegExp(');
  /* #93 kalan (K3): HF_EN araç/hata dışlaması iki dala bölündü (calculation(s) ad tamlaması koşulsuz, calculating kuyruk koşullu HF_ARAC_SON) ve HF_TR
     hata kuyruğu koşullu oldu; mutasyon ikisini de kaldırır (uygulandığı notEqual ile sınanır). Beklentiler aynı. */
  const enM = hfEn.replace(" + '(?!\\\\s+' + HF_ARAC_EN + ')|'", " + '|'").replace(" + '(?!\\\\s+' + HF_ARAC_EN + HF_ARAC_SON + ')|'", " + '|'");
  const trM = hfTr.replace(" + '(?!\\\\s+(?:(?:araç|makine|cihaz|aygıt|pazar|tarih|yazılım)\\\\p{L}*|hata\\\\p{L}*(?:\\\\s*$|\\\\s*[:—–(,;]|\\\\s+(?:pazar|tarih|ve|ile|neden|tür(?:ü|ler)|kaynak|önle|etki|örnek|sonuç)\\\\p{L}*)))'", '');      /* #94-R1 RB-05: hata kuyruğuna neden/tür/kaynak/önlem/etki/örnek/sonuç eklendi */
  assert.notEqual(enM.split('HF_ARAC_EN').length, hfEn.split('HF_ARAC_EN').length, 'HF_EN mutasyonu uygulanmadı'); assert.notEqual(trM, hfTr, 'HF_TR mutasyonu uygulanmadı');
  assert.ok(!/HF_ARAC_EN/.test(enM), 'HF_EN iki dışlaması da kalkmalı');
  const m = degis(ink, [[hfEn, enM], [hfTr, trM]]);
  const HM = hfKur(m); assert.deepEqual(F7_VAAT_YOK.filter((t) => HM.hfVaatSoz(t) === ''), [], 'eski davranış: hepsi vaat sayılır'); assert.equal(HM.hfVaatSoz('Hesaplama Araçları Pazarı'), 'Hesaplama');
});

/* ====================================================================== F8: ÇIKARILAN SAYI YAZIYLA GERİ GELEMEZ ====================================================================== */
const OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi [1]', AG2 = 'Toplu taşıma ağı kent merkezini çevre ilçelere bağlıyor.';
const OTO_EN = 'In 2023 the city put 412 new buses into service [1]', AG2_EN = 'The public transport network links the centre with the suburbs.';
const otoDeste = (dil) => { const en = dil === 'en'; const ks = [kay('https://a.org/1', [en ? 'The municipality is renewing its public transport fleet and new buses are entering service.' : 'Belediye toplu taşıma filosunu yeniliyor ve yeni otobüsler hizmete giriyor.']),
  kay('https://b.org/2', [en ? 'The metro line grew by 18 kilometres in 2023.' : 'Metro hattı 2023 yılında 18 kilometre uzadı.'])];
  return uyar(deste(en ? [OTO_EN, AG2_EN] : [OTO, AG2], ks, { bag: [1], lang: dil }), [en ? OTO_EN : OTO]); };
/* model önerisinin istemci denetimi (onDenetle), sunucu aşaması olmadan: yalnız istemci kuralı sınanır */
const cikarDene = (yap, dil, fab) => { const F = kur({ deck: otoDeste(dil), fab }), T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), e = F.deck.slides[1].els[1];
  assert.deepEqual(F.onSayiCikar(T, F.deck).ham, ['412'], 'çıkarılabilir sayı (ön koşul)');
  const P = { tur: 'wording_only', motor: 'groq', secenek: 'model', onarim: true, hedefler: [{ element_id: T.elId, expected_text_hash: T.metinHash, replacement_text: yap(e.text) }], kanit: [], korunan: [], eklenen: [], neden: '', sinir: [] };
  return { red: F.onDenetle(P, T, F.deck), P }; };
const F8_YAZI = [['dört yüz on iki', (t) => t.replace(' 412 yeni otobüs', ' dört yüz on iki yeni otobüs'), 'tr'], ['dört yüzü aşkın', (t) => t.replace(' 412 yeni otobüs', ' dört yüzü aşkın yeni otobüs'), 'tr'],
  ['yüzlerce', (t) => t.replace(' 412 yeni otobüs', ' yüzlerce yeni otobüs'), 'tr'], ['hundreds', (t) => t.replace(' 412 new buses', ' hundreds of new buses'), 'en'], ['four hundred', (t) => t.replace(' 412 new buses', ' four hundred new buses'), 'en']];
test('DN-F8a sonda YN/p8: sayıyı çıkaran öneri o sayıyı yazıyla ya da büyüklük sözcüğüyle geri getirirse istemci reddeder ("sayi"; TR/EN)', () => {
  F8_YAZI.forEach(([ad, yap, dil]) => assert.equal(cikarDene(yap, dil).red, 'sayi', ad));
});
test('DN-F8b karşı örnek: sayıyı dürüstçe çıkaran öneri geçer (sayiCikan işaretli); "bir"/"one" tanımlık sayı sözcüğü sayılmaz', () => {
  let r = cikarDene((t) => t.replace(' 412 yeni otobüs', ' yeni otobüsler'), 'tr'); assert.equal(r.red, null); assert.deepEqual(r.P.sayiCikan, ['412']);
  r = cikarDene((t) => t.replace(' 412 new buses', ' new buses'), 'en'); assert.equal(r.red, null); assert.deepEqual(r.P.sayiCikan, ['412']);
  r = cikarDene((t) => t.replace(' 412 yeni otobüs', ' bir dizi yeni otobüs'), 'tr'); assert.equal(r.red, null, '"bir" tanımlık');
});
test('DN-F8-M mutasyon: yazıyla sayı denetimi kaldırılırsa beş önerinin hepsi geçer (DN-F8a yakalar)', () => {
  const m = degis(ink, [["      if (cikan.length && onSozSayiArtti(e.text, y, onDil(d))) return 'sayi';", '']]);      /* #93 kalan (R2-7): çağrı deste dilini de geçirir (eşsesli sözcük listesi, tests/sunum-93-olgu.js); satırın kaldırılması aynı mutasyondur */
  const FM = fabKur(m); F8_YAZI.forEach(([ad, yap, dil]) => assert.equal(cikarDene(yap, dil, FM).red, null, 'eski davranış: ' + ad));
});

/* ====================================================================== F9: SUNUCU ÇAPRAZ KAYNAK BAĞLAMI (disFor) ====================================================================== */
const disKur = (srcK) => { const cutS = (a, b) => cut(srcK, a, b), lineS = (bas) => satir(srcK, bas);
  const src = [lineS('const SAYI_RE = '), cutS('const numTokens = ', 'const variants = '), cutS('const variants = ', '/* Aynı ajans haberinin'), lineS('    const sayiRx = '), cutS('    const disFor = ', '    const disParca = ')].join('\n');
  const js = ts.transpileModule(src + '\nexport {};', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText.replace(/export \{\};?/, '');
  return (srcs) => new Function('srcs', js + '\nreturn { disFor, numTokens };')(srcs); };
const DIS_SRC = [{ id: 1, text: 'Kurulu güç 2019, 2020, 2021 ve 2022 yıllarında düzenli arttı. Santral sayısı da yükseldi.' }, { id: 2, text: 'Rüzgâr santrallerinde kurulu güç 2019 yılında 120 MW, 2020 yılında 135 MW oldu.' }];
const DIS_BES = '2019’da 120, 2020’de 135, 2021’de 150 ve 2022’de 999 MW kurulu güce ulaşıldı';
test('DN-F9a sonda GV/p7: maddenin beşinci ve sonraki sayıları da sayılır: 150 ve 999 hiçbir kaynakta yokken ilk dört sayıyı taşıyan kaynak çapraz parça olarak BAĞLANMAZ', () => {
  const M = disKur(SRV_K)(DIS_SRC); assert.equal(M.numTokens(DIS_BES).length, 8); assert.equal(M.disFor([1], DIS_BES), null);
});
test('DN-F9b karşı örnek: eksik sayıların HEPSİ başka tek kaynakta geçiyorsa o kaynak bağlanır; 8\'den fazla sayılı madde aranmaz', () => {
  const M = disKur(SRV_K)(DIS_SRC), d = M.disFor([1], '2019’da 120, 2020’de 135 MW kurulu güce ulaşıldı'); assert.ok(d && d.id === 2, JSON.stringify(d));
  assert.equal(M.disFor([1], 'Değerler 11, 12, 13, 14, 15, 16, 17, 18 ve 19 oldu'), null, '9 sayı');
});
test('DN-F9-M mutasyon: yalnız ilk dört sayıya bakılırsa (eski kod) 999 MW\'lık madde rüzgâr kaynağına bağlanır (DN-F9a yakalar)', () => {
  const m = degis(SRV_K, [['const say = numTokens(claim).filter((t) => t.replace(/\\D/g, "").length >= 2); if (!say.length || say.length > 8) return null;', 'const say = numTokens(claim).filter((t) => t.replace(/\\D/g, "").length >= 2).slice(0, 4); if (!say.length) return null;']]);
  const d = disKur(m)(DIS_SRC).disFor([1], DIS_BES); assert.ok(d && d.id === 2, 'eski davranış: ' + JSON.stringify(d));
});

/* ====================================================================== F10: SUNUCU 'cikar' DOĞRULAMASI · NBSP ====================================================================== */
const SRV_AD = ['GUVENSIZ', 'ID_MODEL', 'ID_UC', 'ID_ZAMAN_MS', 'ID_MAX_YANIT', 'ID_NEDEN', 'ID_KULLANICI_N', 'ID_KULLANICI_MS', 'ID_GERI_MS', 'ID_KONTROL', 'idHash', 'idAcik', 'idBayt',
  'ON_MAX_HEDEF', 'ON_MAX_PARCA', 'ON_PARCA_BOY', 'ON_HEDEF_BOY', 'ON_BAGLAM_N', 'ON_BAGLAM_BOY', 'ON_MAX_BAYT', 'ON_YENI_BOY', 'ON_MAX_YANIT', 'ON_KOD', 'ON_TUR', 'ON_ALAN', 'ON_ATIF',
  'onSayilar', 'onAtiflar', 'ON_SISTEM', 'onIstekTemizle'];
const sunucuKur = (srcK) => { const js = ts.transpileModule(srcK, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const ad = SRV_AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(js));
  return new Function(ad.map((n) => sliceDeclaration(js, n)).join('\n\n') + '\nreturn { ' + ad.join(', ') + ' };')(); };
const nbspDeste = (l) => uyar(deste([l, AG2], [kay('https://a.org/1', ['Belediye toplu taşıma filosunu yeniliyor ve yeni otobüsler hizmete giriyor.'])], { bag: [1] }), [l]);
const cikarIstek = (sp, S) => { const l = 'Kentte 2023 yılında 20' + sp + '398 yeni otobüs hizmete girdi [1]', F = kur({ deck: nbspDeste(l) }), T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), I = F.onIstek(T, F.deck);
  return { istemci: I.govde.cikar, sunucu: S.onIstekTemizle(kopya(I.govde)) }; };
const BOSLUK = [['normal', ' '], ['NBSP', ' '], ['NNBSP', ' '], ['ince', ' ']];
test('DN-F10a sonda GV/p2: hedef metinde "20 398" NBSP/NNBSP/ince boşlukla yazılmışsa sunucu istemcinin çıkarılabilir sayısını ("20 398") kabul eder (istek reddedilmez)', () => {
  const S = sunucuKur(SRV_K);
  BOSLUK.forEach(([ad, sp]) => { const r = cikarIstek(sp, S); assert.deepEqual(r.istemci, ['20 398'], ad + ' istemci'); assert.ok(!('hata' in r.sunucu), ad + ': ' + JSON.stringify(r.sunucu.hata)); assert.deepEqual(r.sunucu.cikar, ['20 398'], ad); });
});
test('DN-F10-M mutasyon: sunucu karşılaştırması boşluk biçimini yeniden ayırt ederse NBSP\'li hedefin isteği reddedilir; normal boşluk yine geçer (DN-F10a yakalar)', () => {
  const S = sunucuKur(degis(SRV_K, [['!hedefler.some((h) => h.metin.replace(/[\\u00A0\\u2007\\u2009\\u202F]/g, " ").includes(x))', '!hedefler.some((h) => h.metin.includes(x))']]));
  assert.ok('hata' in cikarIstek(' ', S).sunucu, 'eski davranış: NBSP reddedilir'); assert.ok(!('hata' in cikarIstek(' ', S).sunucu), 'normal boşluk');
});

/* ====================================================================== F11: HATA DÜZEYİNDEKİ KODLARIN YOLU ====================================================================== */
const obj = (src, ad) => new Function('return ' + cut(src, '\n  var ' + ad + ' = {', '};').replace('\n  var ' + ad + ' = ', '') + '}')();
const yolKur = (src) => new Function(cut(src, '  var IM_YOL = {', '  var imEngel = ') + '; return { IM_YOL: IM_YOL, TR: IM_ENGEL_TR, EN: IM_ENGEL_EN };')();
/* hata düzeyinde üretilebilen bütün kodlar: QA_KRITIK + ICERIK 'error' + kaynaktaki 'error' sabitli bulgu kurucuları (sonda KP/p6 yöntemi) */
const hataKodlari = (src) => { const E = new Set(Object.keys(obj(src, 'QA_KRITIK'))); let m;
  const re1 = /code: '([A-Z][A-Z0-9_]+)'[^\n}]{0,120}?severity: (?:[^,}\n]*\? )?'error'/g; while ((m = re1.exec(src))) E.add(m[1]);
  const re2 = /severity: 'error'[^\n}]{0,120}?code: '([A-Z][A-Z0-9_]+)'/g; while ((m = re2.exec(src))) E.add(m[1]);
  Object.entries(ICERIK).forEach(([k, v]) => { if (Array.isArray(v) && v[0] === 'error') E.add(k); }); return [...E]; };
const F11_YENI = { NOTES_SOURCES_CONFLICT: ['notkoc', 'engel:not'], SAFETY_VALUE_CONFLICT: ['engel:guvenlik'], SAFETY_ACTION_CONFLICT: ['engel:guvenlik'], ASSUMPTION_AS_ACTUAL: ['engel:varsayim'], REQUIRED_DATA_MISSING: ['engel:veri'] };
test('DN-F11a sonda KP/p6: hata düzeyinde üretilebilen HER kodun IM_YOL\'da yolu var; beş yeni kod belirtilen sırayla yönlenir; son adım açık engeldir', () => {
  const Y = yolKur(ink), E = hataKodlari(ink); assert.ok(E.length >= 19, 'kod listesi: ' + E.length);
  assert.deepEqual(E.filter((k) => !Y.IM_YOL[k]), [], 'yolsuz hata kodu');
  Object.keys(F11_YENI).forEach((k) => { assert.ok(E.includes(k), 'hata düzeyinde üretilir: ' + k); assert.deepEqual(Y.IM_YOL[k], F11_YENI[k], k); });
});
test('DN-F11b yeni engel "varsayim": TR + EN metni iki cümle (neden + tek eylem), EN içinde Türkçe harf yok; panel imEngel kodu bu adı verir', () => {
  const Y = yolKur(ink); assert.ok(Y.TR.varsayim && Y.EN.varsayim); assert.ok(Y.TR.varsayim.split('. ').length >= 2 && Y.EN.varsayim.split('. ').length >= 2); assert.ok(!TRH.test(Y.EN.varsayim));
  const imEngel = new Function('IM_YOL', satir(ink, '  var imEngel = function') + ';return imEngel;')(Y.IM_YOL);
  assert.equal(imEngel('ASSUMPTION_AS_ACTUAL'), 'varsayim'); assert.equal(imEngel('SAFETY_ACTION_CONFLICT'), 'guvenlik'); assert.equal(imEngel('NOTES_SOURCES_CONFLICT'), 'not');
});
test('DN-F11-M mutasyon: beş kodun yol satırı kaldırılırsa yolsuz hata kodu kalır (DN-F11a yakalar)', () => {
  const m = degis(ink, [[satir(ink, "    NOTES_SOURCES_CONFLICT: ['notkoc', 'engel:not'], SAFETY_VALUE_CONFLICT:"), '']]);
  assert.deepEqual(hataKodlari(m).filter((k) => !yolKur(m).IM_YOL[k]).sort(), Object.keys(F11_YENI).sort());
});

/* ====================================================================== DENETİM-2: DÜZELTME TURUNUN GERİLEMELERİ (ikinci bağımsız denetim, doğrulanmış) ======================================================================
   R1-03/R2-1 durumTers, R2-2 idCumleKapsam, R2-3 uyOlguDegil yan cümlesi, R2-4 Roma rakamlı etiket. Her biri düzeltme turunun KENDİ getirdiği hatadır. */
const D2_GELECEK = [['Solar', 'Solar capacity reached 52.9 GW. [1]', 'Under the national target, solar capacity will hit 52.9 GW by 2035.', 'en'],
  ['Güneş', "Güneş kurulu gücü 52,9 GW'a ulaştı. [1]", "Resmî hedefe göre, güneş kurulu gücünün 2035'te 52,9 GW olacağı açıklandı.", 'tr'],
  ['Güneş', "Güneş kurulu gücü 52,9 GW'a ulaştı. [1]", 'Güneş kurulu gücünün 2035 yılı için beklenen değeri 52,9 GW.', 'tr'],
  ['Solar', 'Solar capacity reached 52.9 GW. [1]', 'The expected value of solar capacity in 2035 is 52.9 GW.', 'en']];
const D2_GERCEK = [['Depolama', "Batarya depolama kapasitesi 2024'te 2,1 GW'a ulaştı.", 'Bakanlığın 2,1 GW batarya depolama hedefi, 2024 sonunda gerçekleşti.', 'tr'],
  ['Depolama', "Batarya depolama kapasitesi 2,1 GW'a ulaştı.", 'Plan 2,1 GW batarya depolama kapasitesini hedefliyordu ve bu hedefe Aralık ayında ulaşıldı.', 'tr'],
  ['Storage', 'Battery storage capacity reached 2.1 GW in 2024.', 'The 2.1 GW storage target for 2024, set by the ministry, was achieved in December.', 'en'],
  ['Storage', 'Battery storage capacity reached 2.1 GW.', 'The plan targeted 2.1 GW of battery storage and capacity reached that level in December.', 'en']];
const D2_BASKA = [['Depolama', "Batarya depolama kapasitesi 2024'te 2,1 GW'a ulaştı.", "2024 için 2,1 GW batarya depolama hedeflendi, kapasite ise 1,4 GW'a ulaştı.", 'tr'],
  ['Storage', 'Battery storage capacity reached 2.1 GW in 2024.', 'The plan targeted 2.1 GW of storage for 2024, but capacity reached only 1.4 GW.', 'en']];
test('D2-1 durumTers: gelecek kipli yalın yüklem ("will hit", "olacağı açıklandı") ve "beklenen değer/expected value" hedef/tahmindir → hata yakalanır (R1-03)', () => {
  D2_GELECEK.forEach(([bas, l, k, dil]) => { const b = vsc(K, bas, [l], [k], dil); assert.equal(b.length, 1, k + ' → ' + JSON.stringify(b)); assert.equal(b[0].severity, 'error'); });
  assert.ok(KB_TAHMIN.test('beklenen değeri') && KB_TAHMIN.test('expected value'), 'beklenen değer tahmindir');
  assert.ok(!KB_TAHMIN.test('beklenen kredi zararı') && !KB_TAHMIN.test('expected credit loss'), 'kredi zararı ölçüt adıdır');
});
test('D2-2 durumTers: hedef ile gerçekleşmesi aynı cümlenin iki yan cümlesindeyse bulgu yok (R2-1); gerçekleşme başka değerinse bulgu kalır', () => {
  D2_GERCEK.forEach(([bas, l, k, dil]) => assert.deepEqual(vsc(K, bas, [l], [k], dil), [], 'gerçekleşmiş hedef: ' + k));
  D2_BASKA.forEach(([bas, l, k, dil]) => assert.equal(vsc(K, bas, [l], [k], dil).length, 1, 'başka değer gerçekleşti: ' + k));
  F6_YANLIS.forEach(([bas, l, k, dil]) => assert.deepEqual(vsc(K, bas, [l], [k], dil), [], 'DN-F6a hâlâ temiz: ' + l));
  F6_DOGRU.forEach(([bas, l, k, dil]) => assert.equal(vsc(K, bas, [l], [k], dil).length, 1, 'DN-F6b hâlâ yakalanır: ' + l));
});
test('D2-M1 mutasyon: yan cümle gerçekleşme vetosu ya da gelecek kipi kaldırılırsa D2-1/D2-2 düşer', () => {
  const m1 = degis(ink, [[' if (gercekMi(c) && kbYanlar(c).some(', ' if (false && kbYanlar(c).some(']]), K1 = buyukKur(m1);
  assert.ok(D2_GERCEK.some(([bas, l, k, dil]) => vsc(K1, bas, [l], [k], dil).length > 0), 'veto yokken yanlış hata');
  const m2 = degis(ink, [['(!KB_DUZ.test(cl) || KB_GELECEK.test(cl))', '!KB_DUZ.test(cl)']]), K2 = buyukKur(m2);
  assert.ok(D2_GELECEK.slice(0, 2).every(([bas, l, k, dil]) => vsc(K2, bas, [l], [k], dil).length === 0), 'gelecek kipi yokken kaçar');
});
const D2_KAPSAM = [['Güneş ve rüzgârın elektrikteki payı %20 oldu [1]', 'Güneş ve rüzgârın elektrikteki payı %20 oldu, kömürün payı ise %35 oldu.', 'tr'],
  ['In Germany, unemployment was 5.9% [1]', 'In Germany, unemployment was 5.9% and inflation was 2.2%.', 'en'],
  ['Broken hip patients had 21% mortality [1]', 'Broken hip patients had 21% mortality while 30% were readmitted.', 'en'],
  ['Sensitivity and specificity were 95% [1]', 'Sensitivity and specificity were 95%, compared with 80% for the older test.', 'en']];
test('D2-3 idCumleKapsam: birebir kaynak cümlesinde ortak özne / öne alınmış yer / "-ken" sözcüğü kesilmez; başka sayının ve yüklemli komşu yan cümlenin konusu sayılmaz (R2-2, R1-02)', () => {
  D2_KAPSAM.forEach(([l, p]) => assert.equal(F0.idCumleKapsam(l, p), 1, l));
  assert.ok(F0.idCumleKapsam('The positive predictive value was 95%', 'The accuracy was 95% and the positive predictive value was 77%.') < 1, 'PPV 95 yanlış yan cümle');
  assert.ok(F0.idCumleKapsam('The positive predictive value was 95%', 'The positive predictive value was 77% and the accuracy was 95%.') < 1, 'ters sıra da');
  assert.ok(F0.idCumleKapsam('Güneş kurulu gücü 27 GW', 'Güneş kurulu gücü 12 GW iken rüzgâr kurulu gücü 27 GW oldu.') < 1, 'iken: güneş 12');
  /* R1-02 (önceden vardı): yüklemli komşu yan cümle konusunu ödünç vermez; başka sayı olmasa da */
  assert.ok(F0.idCumleKapsam('Güneş enerjisi kurulu gücü 27 GW', 'Güneş enerjisi yatırımları hızlandı, rüzgâr enerjisi kurulu gücü ise 27 GW oldu.') < 1, 'R1-02 TR');
  assert.ok(F0.idCumleKapsam('Solar capacity reached 27 GW', 'Solar investment accelerated, while wind capacity reached 27 GW.') < 1, 'R1-02 EN');
  const r = uzlasma(D2_KAPSAM[0][0], D2_KAPSAM[0][1], 'Bu değer atıf yapılan parçada geçmiyor.', 'tr'); assert.equal(r.destek, true); assert.deepEqual([r.once, r.sonra], [1, 0], 'uyarı uzlaşır');
});
test('D2-3-M mutasyon: yalnız sayının yan cümlesine bakılırsa (sayısız yan cümleler dışarıda) ortak özne düşer', () => {
  const m = degis(ink, [['return (y.bas >= p.a && y.bas < p.b) || parca(p); })', 'return (y.bas >= p.a && y.bas < p.b); })']]);
  const FM = kur({ fab: fabKur(m) }); assert.ok(D2_KAPSAM.slice(0, 2).every(([l, p]) => FM.idCumleKapsam(l, p) < 1), 'eski davranış');
});
const D2_YOL = ['Bu bölümde maliyet ve faydaları ele alacağız.', 'Next, we will look at costs and benefits.', 'In this section, we will discuss risks and opportunities.', 'Bence bu yaklaşım daha basit ve anlaşılır.',
  'In my view, this approach is simpler and clearer.', 'We have now looked at the theory and the practice.', 'To begin, we will look at the definitions.', 'To sum up, we have covered the main risks.', 'Önce tanımları, ardından örnekleri inceleyelim.'];
test('D2-4 uyOlguDegil: ad öbeği bağlacı ikinci yan cümle değildir; "To begin," öneki atılır (R2-3); iki yüklemli çerçeve ve görüş + eylem iddia kalır; sunucu = istemci', () => {
  D2_YOL.forEach((t) => assert.equal(F0.uyOlguDegil(t), true, 'olgu değil: ' + t));
  ['Üç hastanedeki hastaları inceledik ve ilacı etkisiz bulduk, sonuçları tartıştık.', 'Bana göre daha hızlı olan Model X, rakiplerinin tamamını geride bıraktı.', 'Bu bölümde ilacı inceledik ve etkisiz bulduk.'].forEach((t) => assert.equal(F0.uyOlguDegil(t), false, 'iddia: ' + t));
  const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]), S = loadFromSource(SRV_PATH, UYS);
  D2_YOL.forEach((t) => { assert.equal(S.uyOlguDegil(t), F0.uyOlguDegil(t), 'ayna: ' + t); assert.equal(S.uyTur(t, 'kaynakta geçmiyor'), F0.uyTur(t, 'kaynakta geçmiyor'), 'uyTur ayna: ' + t); });
});
test('D2-4-M mutasyon: yan cümle yeniden "her ayırıcı" sayılırsa ad öbeği listesi iddia olur', () => {
  const m = degis(ink, [["yan = P.filter(Boolean).length >= 2,", "yan = P.length >= 2,"]]); const G = uyKur(m);
  assert.ok(D2_YOL.slice(0, 3).every((t) => G.uyOlguDegil(t) === false), 'eski davranış');
});
test('D2-5 Roma rakamlı etiket: "Evre 4" ⇐ "Evre IV", "Phase 3" ⇐ "Phase III" desteklenir; "Evre 4" ⇐ "Evre 2" yine desteklenmez (R2-4)', () => {
  [['Evre 4: beş yıllık sağkalım %8.', 'Evre IV: beş yıllık sağkalım %8.'], ['Stage 4: five-year survival is 14%.', 'Stage IV: five-year survival is 14%.'], ['Phase 3: efficacy was 95%.', 'Phase III: efficacy was 95%.'], ['Stage IV: five-year survival is 14%.', 'Stage 4: five-year survival is 14%.']]
    .forEach(([a, b]) => assert.equal(F0.idKarar(a, sec([b])).durum, 'supported', a + ' ⇐ ' + b));
  F3_YANLIS.forEach(([a, b]) => assert.notEqual(F0.idKarar(a, sec([b])).durum, 'supported', a));
});
test('D2-5-M mutasyon: Roma eşlemesi kaldırılırsa "Evre 4" ⇐ "Evre IV" karar dışı kalır', () => {
  const m = degis(ink, [['return idKimRoma(x, ki) || new RegExp(', 'return new RegExp(']]); const FM = kur({ fab: fabKur(m) });
  assert.notEqual(FM.idKarar('Evre 4: beş yıllık sağkalım %8.', sec(['Evre IV: beş yıllık sağkalım %8.'])).durum, 'supported');
});

test('DN-AG hiçbir test ağa çıkmadı', () => { assert.equal(AG, 0); });

summary();
