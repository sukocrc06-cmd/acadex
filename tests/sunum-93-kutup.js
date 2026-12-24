/* ==========================================================================
   ACADEX — #93 KALAN (K1): KANIT KUTBU VE KİMLİĞİ (tests/sunum-93-kutup.js)

   NEDEN VAR (07.12.2026): #93 bağımsız denetiminin kalan maddeleri (R1 sondası) #50 yerel kanıt kararında (idKarar) ve onaysız atıf / uyarı
   uzlaşması yolunda şu hataları yeniden üretti; her düzeltme yerinde "#93 kalan" işareti taşır. Her madde için (1) sondanın girdisi düzeltilmiş
   davranışı verir, (2) karşı örnek (doğru pozitif) korunur, (3) düzeltme metni bellekteki kopyada geri alınınca aynı test düşer (mutasyon).
     K1  R1-01: değer birebir tutsa da parça onu olumsuzluyor ("… olmadı", "were not"), yalanlıyor ("bu rakam yanlış", "the claim … is false",
         "debunked", "iddiası doğru değildir") ya da yalnız koşullu / varsayımsal / gelecek kipte veriyorsa ("only if", "would be", "artarsa",
         "sürseydi", "will reach") parça DESTEK DEĞİLDİR: idKarar olumsuz → null ('olumsuz'), koşul/kip → kısmi ('kosul'); hiçbir zaman çelişki.
         Olumsuzlanan/koşullu FARKLI değer de çelişki değildir. Onaysız yollar (onMevcutKanit/atifdz, uzlaşma, imAtifDuz, imBirimDestek) kapanır;
         kayıtlı eski "destekleniyor" kontrolü için idCumleKapsam ikinci kattır. Bekçi modelin tek ölçülü "destekleniyor"unu reddeder;
         uygulayıcı eki: olumsuzlanan/koşullu farklı değerle gelen model "çelişiyor"u da reddeder (idFarkKutupsuz).
         Uygulayıcı eki: İngilizce "immediately/intermediate/armament" olumsuz fiil, "risk-averse/discourse" şart eki, başka yan cümledeki
         "which would …" koşul sayılmaz (yanlış negatif kalıntısı).
     K2  idKarar konu boşluğu (aynı değer, AYRI cümlede yakın ama başka özne: güneş ↔ rüzgâr, ihracat ↔ ithalat) idKarar'da BİLİNÇLİ olarak
         değişmedi: kapı eşiği (kapsam ≥ 0,5) sıkılaşırsa 44 maddelik G kümesinin G20 parafrazı ("açıldı" ↔ "hizmete girdi") desteğini yitirir.
         Otomatik tüketiciler idCumleKapsam ile korunur (sunum-93-denetim DN-F1a). Bu dosya sınırı ve gerekçeyi sabitler.
     K3  R1-05: idOlguDegil = ID_NA ∪ uyOlguDegil (anlam denetimiyle tek kural); "Bence aşılar otizme neden olur." olgu dışı değildir.
     K4  R1-06: iyelikli özel ad (Australia’s, Avusturya’nın) yer/özne sayılır; onaysız atıf özel adı birebir ister (kokEs 4 harf öneki
         Austria/Australia, Slovakia/Slovenia ayırmaz).
     K5  Madde 5 (Medical PPV): tek ölçülü değer çok sayılı cümlede başka ölçünün yan cümlesindeyse 'konu' (PPV 95 ↔ "accuracy 95% and PPV 77%");
         doğru yan cümle (PPV 77) onaysız yeniden atıf alır. Canlı satır ("77% — … reported by centerforhealthsecurity.org") yeniden atıflanamaz
         (belgelenen sınır).
   #93 kalan-2 (08.12.2026, bağımsız denetimin kalan bulguları; düzeltmeler "#93 kalan-2" işaretli):
     RA-01  sınır bildiren olumsuz yan cümle ("255 milyar doları geçmedi", "did not exceed 255", "%60'ın altına inmedi") kutup değil ARALIKTIR:
            R1-01 öncesi aralığın içindeki değer de çelişkiydi, R1-01 ise dışındakini de susturdu. Dışındaki farklı değer çelişki (yerel + bekçi),
            içindeki karar yok; koşul/kip yine kapatır (KT-K1i).
     RB-02  kutup/koşul kuralının doğru içerikteki yanlış pozitifleri: değerden ÖNCEKİ karşıtlık yan cümlesindeki "myth/misconception"
            ("Contrary to the popular myth, 70% …", "yanılgının aksine"), ':' sonrası düzeltme ("debunked the myth: only 12% …"), niteleyen
            "yanlış ilaç/doz", "wrong drug/direction", "wrong-site", dolaylı soru "asked if / unclear if", "derse", "could not ↔ unable",
            "failed to ↔ did not" (KT-K1j).
     RB-03  yalın yol haritası/görüş/soru satırları ("Let's dive in.", "Personally, I find this fascinating.", "Bence bu konu çok heyecan
            verici.", "Peki, biliyor musunuz?", "Now let's look at what happens next.") olgu değildir; istemci = sunucu (KT-K3b).
   Senaryo kimlikleri: KT-K<n><harf>; "-M" mutasyon.

   NE SINAMAZ: saf Node dilimleri (ağ, model, Chrome YOK). Kaynak parçaları sentetik cümlelerdir; kuralların davranışını kanıtlar, canlı üretim
   başarısını KANITLAMAZ. Gerçek uygulama akışı (imPlan → imUygula) tests/sunum-93-onarim.js / sunum-93-kanit.js C bölümlerindedir.
   Çalıştırma:  node tests/sunum-93-kutup.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource, loadFromSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const TRH = /[çğıöşüÇĞİÖŞÜ]/;

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- istemci düzeneği (tests/sunum-93-denetim.js ile aynı kurulum): #49 + #50 + #52 + #53 + QA dilimleri; kaynak parametreli (mutasyon) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const ADLAR = ['kyHash', 'kyNorm', 'kyKayit', 'iddiaKur', 'idKayit', 'idParcaSec', 'idK', 'idKarar', 'idKokler', 'idKapsam', 'idCumleKapsam', 'idSemantik', 'idSemantikK', 'idSatirDestek',
  'qaListe', 'onHedef', 'onYerel', 'onKaynakDestek', 'onMevcutKanit', 'onSatirAtifsiz', 'uyOlguDegil', 'imAtifDuz', 'imAtifDuzMetin', 'imAtifSonra',
  'imBirimMetin', 'imBirimDestek', 'bvSayilar', 'idBekci', 'idOlguDegil', 'ID_KOD', 'kontrolSozluk', 'idYanlar', 'uyTur'];      /* #93 kalan-2: uyTur (KT-K3b sunucu eşliği) */
const FAB_ARG = ['arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK'];
const fabKur = (src, on) => {      /* on: başa eklenen dilim (yer sözlüğü: idBaglam "yer" kuralı ve idYerKanon bvYerler / BV_YER_ES ister) */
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
  const BIR = cut(src, '  var imBirimMetin = function', '  var imBirimDestek') + satir(src, '  var imBirimDestek = function') + '\n';
  return new Function(...FAB_ARG, (on || '') + KS + KB + IB + K52 + B53 + QA + BVS + STUB + ATF + BIR + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + ', get deck() { return deck; } };');
};
const FAB = fabKur(ink);
/* INTEGRITY RECOVERY v3.1: #93 MEKANİZMA testleri (belgelenen sınır + mutasyon) v2 anlam-kayması katmanından ÖNCEKİ idKarar'ı sınar (katman izolasyonu: katman örtüşmesi mutantı öldürmeyi
   engeller, 'belgelenen sınır' ise v2'nin KASITLI olarak kapattığı yanlış-özne durumudur). Birleşik davranış (doğru iddia düşürülmez, yanlış özne bayraklanır): tests/sunum-v31-anlam-kaymasi.js */
const V2_SARMAL = "return typeof idKaymaUygula === 'function' ? idKaymaUygula(r, metin, sec) : r;";
assert.equal(ink.split(V2_SARMAL).length, 2, 'v2 sarmalayıcısı tek yerde');
const inkTemel = ink.replace(V2_SARMAL, 'return r;'), FABT = fabKur(inkTemel);

const sahteFn = () => { const f = () => { f.n++; return Promise.reject(new Error('ağ yok')); }; f.n = 0; return f; };
const kur = (o) => { o = o || {}; const W = { AX_EN: { t: {} } }; const F = (o.fab || FAB)(arr, txt, titleOf, DECOR, kunyeSahibi, o.deck || { slides: [] }, o.fn || sahteFn(), () => (o.deck && o.deck.lang) || 'tr', X, W, ICERIK, () => []); F.W = W; return F; };
const F0 = kur(), H = F0.kyHash;
/* yer sözlüğü (tests/sunum-iddia-dogrulama.js ile aynı dilim): idKarar/idCumleKapsam için. Tam bvYerler dilimi QA'nın GEO yolunu açar (dilimlenmemiş bvSatirlar ister):
   onaysız atıf yolu (qaListe) yalnız sözlükle (BV_YER_ES var, bvYerler yok) kurulur; idOzelAd bilinen yer adını BV_YER_ES'ten tanır */
const YER_K1 = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = ', '  var bvK = function', '  var bvM = function'].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') +
  cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const YER_ES_K1 = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = ', '  var bvK = function'].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function');
const FY = kur({ fab: fabKur(ink, YER_K1) }), FAB_ES = fabKur(ink, YER_ES_K1), FES = kur({ fab: FAB_ES });

/* veri (tests/sunum-93-denetim.js ile aynı biçim): s0 giriş, s1 hedef (h + ul), s2 sonuç; bag: iddia kaydına bağlanan kaynak sıraları (1'den) */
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
const OTEKI = 'Öteki madde burada durur.';
const tekDeste = (l, parca, dil) => uyar(deste([OTEKI, l], [kay('https://ornek.org/a', [parca])], { lang: dil }), [l]);
const mevcut = (F, l) => F.onMevcutKanit(F.deck, l, F.kyKayit(F.deck));
const atifdz = (F) => { const T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), P = F.onYerel(T, F.deck); return arr(P).filter((p) => p.secenek === 'atifdz')[0] || null; };
const krr = (F, m, ps) => { const r = F.idKarar(m, sec(ps)); return (r.durum || 'null') + '/' + r.kod; };
/* üretim uyarısı uzlaşması (sunum-93-denetim F2 ile aynı): satırın iddia kaydına kontrol yazılır, e.warn kontrolün parçası satırı cümle düzeyinde kapsıyorsa düşer.
   eski = düzeltmeden ÖNCE yazılmış "destekleniyor" kaydı (surum 1; metin ve kaynak imzası aynıysa göçsüz geçerli kalır) */
const uzlasma = (l, parca, why, dil, fab, eski) => { const d = uyar(deste([l, 'Öteki madde burada durur ve başka şey söyler.'], [kay('https://www.ornek.gov.tr/a', [parca])], { bag: [1], lang: dil }), [l], why);
  const F = kur({ deck: d, fab }), e = F.deck.slides[1].els[1], reg = F.kyKayit(F.deck), r = e.iddia.filter((q) => q.h === F.kyHash(F.kyNorm(l)))[0]; assert.ok(r, 'iddia kaydı');
  const once = bulgular(F, 'UNVERIFIED_NUMBERS').length, s = F.idParcaSec(r, reg), yerel = F.idKarar(r.text, s);
  const det = eski ? { durum: 'supported', kod: 'eslesti', kullanilan: s.parcalar.map((p) => ({ sid: p.sid, pid: p.pid, iliski: 'supports' })), esit: 1, yok: false } : yerel; r.kontrol = F.idKayit(r, s, det, 'yerel', '');
  return { once, sonra: bulgular(F, 'UNVERIFIED_NUMBERS').length, durum: det.durum, yerel: (yerel.durum || 'null') + '/' + yerel.kod, destek: F.idSatirDestek(e, l, reg, F.deck), sem: F.idSemantik(r, reg, F.deck) }; };
/* CITATION_MISMATCH → imAtifDuz (sunum-93-denetim DN-F1d ile aynı biçim) */
const CM = (S) => ({ id: 'CITATION_MISMATCH@2', code: 'CITATION_MISMATCH', severity: 'warning', slideIndex: 1, els: ['u1'], why: [], sources: ['content'], fix: { sat: S, cik: ['2'], ekle: ['1'] } });
const atifDuz = (S, p1, dil, fab) => { const d = uyar(deste([OTEKI, S], [kay('https://a.org/1', [p1]), kay('https://b.org/2', ['Depolama yatırımları için teşvik açıklandı.'])], { lang: dil }), [S]);
  const F = kur({ deck: d, fab }); return F.imAtifDuz(F.deck, CM(S)); };
/* UNIT_CHANGED → imBirimDestek (sunum-93-denetim DN-F1e ile aynı düzenek: #68 bvBulgu + imBirimMetin) */
const SA = cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0'), SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');
const ED = satir(ink, '  var ATIF_RE = ') + '\n' + satir(ink, '  var atifNo = function') + '\n' + cut(ink, '  var ED_GETIRI = ', '  var edP0 = ');
const K = new Function('arr', 'txt', 'ICERIK', 'titleOf', 'deck', SK + SA + ED + cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  var QA_KRITIK = ') + ';return { bvKur, bvBulgu };')(arr, txt, ICERIK, titleOf, null);
const birimIs = (l, parca, fab) => { const ks = [kay('https://a.org/1', [parca])]; ks[0].n = 1;
  const d = { title: 'Deneme', lang: 'tr', kaynaklar: ks, slides: [{ id: 's1', lay: 'cover', els: [{ id: 'e0', type: 'h', text: 'Kapak' }] }, { id: 's2', lay: 'list', notes: '', src: [ks[0].sid], els: [{ id: 'e1', type: 'h', text: 'Yatırımlar' }, { id: 'e2', type: 'ul', text: l + '\n' + OTEKI }] }] };
  d.butunluk = K.bvKur(''); const b = []; K.bvBulgu(d, b); const u = b.filter((x) => x.code === 'UNIT_CHANGED')[0];
  assert.ok(u && u.fix && u.fix.tur === 'birim' && u.fix.sid, 'UNIT_CHANGED birim işi: ' + JSON.stringify(b.map((x) => x.code)));
  const F = kur({ deck: d, fab }), y = F.imBirimMetin(d.slides[1].els[1].text, u.fix); assert.ok(y, 'birim metni kurulur'); return { y, onaysiz: F.imBirimDestek(d, y.yeni, u.fix) }; };

/* ====================================================================== K1: KUTUP VE KİP (R1-01) ====================================================================== */
/* [satır, parça, beklenen]: değer birebir tutuyor ama parça olumsuzluyor / yalanlıyor / yalnız koşulla ya da gelecek kipte veriyor */
const K1_TERS = [
  ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar olmadı; bu rakam yanlış aktarıldı.', 'null/olumsuz'],
  ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar oldu; bu rakam yanlış aktarıldı.', 'null/olumsuz'],
  ['Exports were 255 billion dollars.', 'Exports were not 255 billion dollars.', 'null/olumsuz'],
  ['Exports were not 255 billion dollars.', 'Exports were 255 billion dollars.', 'null/olumsuz'],
  ['İhracat 255 milyar dolar oldu.', 'Hiçbir yıl ihracat 255 milyar dolar olmadı.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'The claim that the vaccine efficacy is 95% is false.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'The vaccine efficacy is 95%, a claim that has been debunked.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Aşı etkinliği %95 oldu iddiası doğru değildir.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Aşı etkinliğinin %95 olduğu iddiası, uzmanlarca yalanlandı.', 'null/olumsuz'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. This figure is wrong.', 'null/olumsuz'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. This is not true.', 'null/olumsuz'],
  ['Satışlar 5 milyon adet oldu.', 'Satışlar 5 milyon adede ulaşamamıştır.', 'null/olumsuz'],
  ['Sales reached 5 million units.', 'Sales never reached 5 million units.', 'null/olumsuz'],
  ['PPV is 77%.', 'PPV would be 77% only if prevalence were 50%.', 'partially_supported/kosul'],
  ['PPV is 77%.', 'PPV is 77%, if prevalence is 50%.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adet oldu.', 'Talep sürseydi satışlar 5 milyon adet olurdu.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adet oldu.', 'Talep artarsa satışlar 5 milyon adet olur.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adet oldu.', 'Fiyat düşerse satışlar 5 milyon adet olur.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adet oldu.', 'Kampanya sürerse satışlar 5 milyon adet olur.', 'partially_supported/kosul'],
  ['Solar capacity reached 52.9 GW.', 'Solar capacity will reach 52.9 GW.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adede ulaştı.', 'Satışlar gelecek yıl 5 milyon adede ulaşacak.', 'partially_supported/kosul'],
  ['Exports totalled 255 billion dollars.', 'The ministry said exports would total 255 billion dollars.', 'partially_supported/kosul']];
/* karşı örnek: olumsuzluk iki yanda da var, başka yan cümlede, ölçüt adında ("yanlış pozitif", "false positive"), sınır kalıbında ("no fewer than"),
   çift olumsuzda ("yanlış değil"), sonraki cümle başka bir şey söylüyor; aynı gelecek kip; yer adı/ad "Bursa", "Borsa", "yoksul", "yiyecek" */
const K1_DOGRU = [
  ['İhracat 255 milyar dolara ulaşmadı.', 'İhracat 255 milyar dolara ulaşmadı.'], ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar oldu, ithalat ise artmadı.'],
  ['Specificity is 95%.', 'The false positive rate is 5% and specificity is 95%.'], ['Yanlış pozitif oranı %5.', 'Testin yanlış pozitif oranı %5 olarak ölçüldü.'],
  ['Solar capacity reached 27 GW.', 'Solar capacity reached 27 GW, while wind did not grow.'], ['Unemployment fell to 5.1%.', 'Unemployment fell to 5.1%, a level not seen since 2008.'],
  ['300 people died.', 'No fewer than 300 people died.'], ['Fiyatlar %50 arttı.', 'Fiyatlar %50 arttı; bu rakam yanlış değil.'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. This figure excludes services.'], ['Solar capacity will reach 52.9 GW.', 'Solar capacity will reach 52.9 GW.'],
  ['Inflation was 64.8%.', 'Inflation was 64.8%, worse than in 2022.'], ['Exports reached 255 billion dollars.', 'Exports reached 255 billion dollars, which will boost growth.'],
  ['Bursa’da işsizlik %8 oldu.', 'Bursa’da işsizlik %8 oldu.'], ['Borsa %5 yükseldi.', 'Borsa %5 yükseldi.'], ['Yoksul hane oranı %20 oldu.', 'Yoksul hane oranı %20 oldu.'],
  ['Gıda fiyatları %50 arttı.', 'Yiyecek ve gıda fiyatları %50 arttı.'], ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar oldu.']];
/* uygulayıcı eki (yanlış negatif): İngilizce sözcük ON_FIIL kalıbına (m[ae]d[iu]…, m[ae]m[ae]…) ya da şart ekine (-rse) benzer; başka yan cümledeki "would" */
const K1_EN = [
  ['Inflation fell to 5%.', 'Inflation fell to 5% immediately after the rate hike.'], ['The target was 5%.', 'The intermediate target was 5%.'],
  ['Spending was 5 billion dollars.', 'Armament spending was 5 billion dollars.'], ['Exports reached 255 billion dollars.', 'Exports reached 255 billion dollars, which would boost growth.'],
  ['Investors held 40% of bonds.', 'Risk-averse investors held 40% of bonds.'], ['Support reached 60%.', 'In public discourse, support reached 60%.']];
test('KT-K1a R1-01: olumsuzlayan / yalanlayan parça → null (olumsuz), koşullu / gelecek kipli parça → kısmi (kosul); hiçbiri destek ya da çelişki değil (TR + EN)', () => {
  K1_TERS.forEach(([m, p, b]) => assert.equal(krr(F0, m, [p]), b, m + ' ⇐ ' + p));
});
test('KT-K1b karşı örnek: aynı kutup, başka yan cümle, ölçüt adı, sınır kalıbı, çift olumsuz, aynı gelecek kip, yer/ad → destek kalır', () => {
  K1_DOGRU.forEach(([m, p]) => assert.equal(krr(F0, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
});
test('KT-K1b2 uygulayıcı eki: "immediately", "intermediate", "armament" olumsuz fiil; "risk-averse", "discourse" şart eki; başka yan cümledeki "which would" koşul değil → destek', () => {
  K1_EN.forEach(([m, p]) => assert.equal(krr(F0, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
});
test('KT-K1c R1-01 onaysız yollar: olumsuzlayan / koşullu parçaya onaysız atıf (onMevcutKanit/atifdz), uyarı uzlaşması, imAtifDuz ve imBirimDestek YOK; karşı örnek birebir cümle', () => {
  const NEG = [['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar olmadı; bu rakam yanlış aktarıldı.', 'tr'], ['The vaccine efficacy is 95%.', 'The vaccine efficacy is 95%, a claim that has been debunked.', 'en'],
    ['PPV is 77%.', 'PPV is 77%, if prevalence is 50%.', 'en'], ['Aşı etkinliği %95 oldu.', 'Aşı etkinliği %95 oldu iddiası doğru değildir.', 'tr']];
  NEG.forEach(([l, p, dil]) => { const F = kur({ deck: tekDeste(l, p, dil) }); assert.equal(mevcut(F, l), null, 'onaysız kanıt yok: ' + l); assert.equal(atifdz(F), null, 'atıf seçeneği yok: ' + l);
    const r = uzlasma(l.replace(/\.$/, ' [1]'), p, 'Kaynakta yok.', dil); assert.equal(r.destek, false, l); assert.deepEqual([r.once, r.sonra], [1, 1], 'uyarı durur: ' + l); });
  const S = 'İhracat 255 milyar dolar oldu. [2]';
  assert.equal(atifDuz(S, 'İhracat 255 milyar dolar olmadı; bu rakam yanlış aktarıldı.', 'tr'), null, 'olumsuzlayan kaynağa atıf taşınmaz');
  const is = atifDuz(S, 'İhracat 255 milyar dolar oldu.', 'tr'); assert.ok(is && is.onay === 0, 'karşı örnek: birebir cümle onaysız ' + JSON.stringify(is && is.onay));
  const P = 'İhracat 255 milyar dolar oldu.', mk = mevcut(kur({ deck: tekDeste(P, P, 'tr') }), P); assert.ok(mk && mk.tam && mk.tek, 'karşı örnek tam');
  /* imBirimDestek: düzeltilmiş satırın kaynak cümlesi değeri olumsuzluyorsa birim onaysız uygulanmaz */
  const L = 'Batarya depolama kapasitesi 500 MW olarak planlandı.';
  assert.equal(birimIs(L, 'Batarya depolama kapasitesi 500 MWh olarak planlanmadı.').onaysiz, false, 'olumsuzlayan kaynak cümlesi');
  assert.equal(birimIs(L, 'Batarya depolama kapasitesi 500 MWh olarak planlandı.').onaysiz, true, 'karşı örnek: aynı ölçü, olumlu');
});
test('KT-K1d olumsuzlanan ya da koşullu FARKLI değer çelişki değildir (karar yok); karşı örnek: düz farklı değer çelişki kalır', () => {
  assert.equal(krr(F0, 'Exports were 255 billion dollars.', ['Exports were not 300 billion dollars.']), 'null/karar_yok');
  assert.equal(krr(F0, 'Exports were not 255 billion dollars.', ['Exports were 300 billion dollars.']), 'null/karar_yok', 'iddia olumsuz: "255 değil" ile "300" çelişmez');
  assert.equal(krr(F0, 'PPV is 77%.', ['PPV would be 60% if prevalence were 10%.']), 'null/karar_yok');
  assert.equal(krr(F0, 'Exports were 255 billion dollars.', ['Exports were 300 billion dollars.']), 'contradicted/farkli');
});
test('KT-K1e kayıtlı eski "destekleniyor" kontrolü (düzeltmeden önce yazılmış) olumsuzlayan / koşullu parçada uyarıyı KALDIRMAZ (idCumleKapsam ikinci kat); karşı örnek olumlu parça', () => {
  [['İhracat 255 milyar dolar oldu [1]', 'İhracat 255 milyar dolar olmadı.', 'tr'], ['PPV is 77% [1]', 'PPV is 77%, if prevalence is 50%.', 'en']].forEach(([l, p, dil]) => {
    assert.equal(F0.idCumleKapsam(l, p), 0, 'kapsam 0: ' + p); const r = uzlasma(l, p, 'Kaynakta yok.', dil, undefined, true);
    assert.equal(r.sem, 'SUPPORTED', 'eski kayıt destekli'); assert.equal(r.destek, false, l); assert.deepEqual([r.once, r.sonra], [1, 1], 'uyarı durur: ' + l); });
  const r = uzlasma('İhracat 255 milyar dolar oldu [1]', 'İhracat 255 milyar dolar oldu.', 'Kaynakta yok.', 'tr', undefined, true); assert.equal(r.destek, true); assert.deepEqual([r.once, r.sonra], [1, 0]);
});
test('KT-K1f bekçi: yerel olumsuz/koşul kararında modelin tek ölçülü "supported"u kabul edilmez (unverified); anlamsal kova ve kod metinleri TR/EN', () => {
  const bk = (m, p) => { const q = sec([p]); return F0.idBekci(m, q, { karar: 'supported', kanit: q.parcalar.map((x) => ({ sid: x.sid, pid: x.pid, iliski: 'supports' })) }).durum; };
  assert.equal(bk('Exports were 255 billion dollars.', 'Exports were not 255 billion dollars.'), 'unverified');
  assert.equal(bk('PPV is 77%.', 'PPV is 77%, if prevalence is 50%.'), 'unverified');
  assert.equal(bk('Exports were 255 billion dollars.', 'Exports were 255 billion dollars.'), 'supported', 'karşı örnek');
  /* idKayit null'ı 'unverified' yazar: olumsuz → kanıt yetersiz (çelişki değil), koşul → kısmi */
  assert.equal(F0.idSemantikK({ durum: 'unverified', kod: 'olumsuz' }), 'INSUFFICIENT_EVIDENCE'); assert.equal(F0.idSemantikK({ durum: 'partially_supported', kod: 'kosul' }), 'PARTIALLY_SUPPORTED');
  const F = kur(); F.kontrolSozluk(); const en = F.W.AX_EN.t;
  ['olumsuz', 'kosul'].forEach((k) => { assert.ok(F.ID_KOD[k] && TRH.test(F.ID_KOD[k]), 'TR metin: ' + k); assert.ok(en[F.ID_KOD[k]] && !TRH.test(en[F.ID_KOD[k]]) && en[F.ID_KOD[k]] !== F.ID_KOD[k], 'EN metin: ' + k); });
});
/* uygulayıcı eki: bekçi modelin "çelişiyor" kararını da yerel kuralla aynı sınar (olumsuzlanan / koşullu farklı değer çelişki değildir) */
const K1_CEL = [['Exports were 255 billion dollars.', 'Exports were not 300 billion dollars.'], ['Exports were not 255 billion dollars.', 'Exports were 300 billion dollars.'],
  ['PPV is 77%.', 'PPV would be 60% if prevalence were 10%.'], ['İhracat 255 milyar dolar oldu.', 'İhracat 300 milyar dolar olmadı.']];
const bkCel = (F, m, p) => { const q = sec([p]); return F.idBekci(m, q, { karar: 'contradicted', kanit: q.parcalar.map((x) => ({ sid: x.sid, pid: x.pid, iliski: 'conflicts' })) }).durum; };
test('KT-K1f2 bekçi: modelin "contradicted" kararı olumsuzlanan / koşullu FARKLI değerle kabul edilmez (unverified); karşı örnek düz farklı değer çelişki kalır', () => {
  K1_CEL.forEach(([m, p]) => assert.equal(bkCel(F0, m, p), 'unverified', m + ' ⇐ ' + p));
  assert.equal(bkCel(F0, 'Exports were 255 billion dollars.', 'Exports were 300 billion dollars.'), 'contradicted', 'karşı örnek');
  assert.equal(bkCel(F0, 'Exports were 255 billion dollars.', 'Exports were not 280 billion dollars. Exports were 300 billion dollars.'), 'contradicted', 'karşı örnek: kutupsuz ikinci cümle');
});
test('KT-K1f2-M mutasyon: bekçinin kutup koşulu kaldırılırsa model çelişkisi olumsuzlanan farklı değerle yine kabul edilir', () => {
  const m = degis(ink, [[" && idFarkKutupsuz(metin, olc, K, p.metin);", ';']]), FM = kur({ fab: fabKur(m) });
  assert.ok(K1_CEL.every(([mm, p]) => bkCel(FM, mm, p) === 'contradicted'), 'eski davranış');
});
/* #94 RA-02: çerçevesiz yalanlama ve inkâr fiili; K1 kalıntıları (fell short of, değere gönderen çekince, bu/this ile başlamayan gönderimli yalanlama) */
const RA02 = [
  ['Exports were 255 billion dollars.', 'It is false that exports were 255 billion dollars.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Aşı etkinliğinin %95 olduğu yanlıştır.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Aşı etkinliğinin %95 olduğu bilgisi yalan.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'The ministry denied that the vaccine efficacy is 95%.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'Regulators rejected claims that the vaccine efficacy is 95%.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'Experts disputed that the vaccine efficacy is 95%.', 'null/olumsuz'],
  ['The vaccine efficacy is 95%.', 'The company dismissed reports that efficacy was 95%.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Bakanlık aşı etkinliğinin %95 olduğu iddiasını reddetti.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Şirket aşı etkinliğinin %95 olduğunu inkâr etti.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Şirket aşı etkinliğinin %95 olduğunu reddetti.', 'null/olumsuz'],
  ['Exports reached 255 billion dollars.', 'Exports fell short of 255 billion dollars.', 'null/olumsuz'],
  ['İhracat 255 milyar dolar oldu.', 'İhracat 255 milyar dolar oldu, ancak bu değer kesin değil.', 'partially_supported/kosul'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars, though this figure is unconfirmed.', 'partially_supported/kosul'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. Officials later said that figure was wrong.', 'null/olumsuz']];
const RA02_DOGRU = [
  ['The vaccine efficacy is 95%.', 'The vaccine efficacy is 95%, the ministry confirmed.'], ['Voters rejected the plan by 60%.', 'Voters rejected the plan by 60%.'],
  ['60% of voters rejected the plan.', 'In the referendum, 60% of voters rejected the plan.'], ['Teklif %60 oyla reddedildi.', 'Meclis teklifi %60 oyla reddetti.'],
  ['The study found efficacy of 95%.', 'The study, which critics disputed, found efficacy of 95%.'], ['Aşı etkinliği %95 oldu.', 'Aşı etkinliği %95 oldu; bu bilgi doğru.'],
  ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. That figure was confirmed later.'],
  ['The ministry denied that efficacy was 95%.', 'The ministry denied that efficacy was 95%.'], ['Exports were 255 billion dollars.', 'Exports were 255 billion dollars. Imports were not confirmed.']];
test('KT-RA02a (#94) çerçevesiz yalanlama ("It is false that", "… olduğu yanlıştır", "… bilgisi yalan") ve inkâr fiili ("denied/disputed/rejected claims/dismissed reports that", "… iddiasını reddetti", "… olduğunu inkâr etti") destek değil; K1 kalıntıları: "fell short of" olumsuz, değere gönderen çekince kısmi, gönderimli sonraki cümle yalanlaması olumsuz', () => {
  RA02.forEach(([m, p, b]) => assert.equal(krr(F0, m, [p]), b, m + ' ⇐ ' + p));
});
test('KT-RA02b karşı örnek: tümleçsiz "rejected the plan / oyla reddetti", "which critics disputed", onaylayan sonraki cümle, iddianın kendisi inkâr, başka şeye dair "not confirmed" → destek kalır', () => {
  RA02_DOGRU.forEach(([m, p]) => assert.equal(krr(F0, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
});
test('KT-RA02c onaysız yol: yalanlayan / inkâr eden / çekinceli parçada onMevcutKanit yok (tek kaynak + tam sözcük kapsamı atıf için yetmez); karşı örnekte tam + tek', () => {
  RA02.forEach(([m, p]) => { const F = kur({ deck: tekDeste(m, p, /[çğıöşüİ]/.test(m) ? 'tr' : 'en') }); assert.equal(mevcut(F, m), null, m + ' ⇐ ' + p); });
  const F = kur({ deck: tekDeste('Meclis teklifi %60 oyla reddetti.', 'Meclis teklifi %60 oyla reddetti.', 'tr') }), x = mevcut(F, 'Meclis teklifi %60 oyla reddetti.');
  assert.ok(x && x.tam && x.tek, 'karşı örnek: birebir destek onaysız atıf alabilir');
});
test('KT-RA02-M mutasyon: inkâr kalıpları, gönderimli yalanlama ya da çekince satırı kalkınca ilgili örnekler yeniden "supported/eslesti" olur', () => {
  const M1 = kur({ fab: fabKur(degis(ink, [["|it(?: is|'s|’s| was) (?:false|untrue|not true|incorrect|wrong|a myth) that", ''], ['|inkar[a-z]*', '']])) });
  assert.equal(krr(M1, 'Exports were 255 billion dollars.', ['It is false that exports were 255 billion dollars.']), 'supported/eslesti');
  assert.equal(krr(M1, 'Aşı etkinliği %95 oldu.', ['Şirket aşı etkinliğinin %95 olduğunu inkâr etti.']), 'supported/eslesti');
  const M2 = kur({ fab: fabKur(degis(ink, [["    if (!idYalan(metin) && ID_YALAN_GON.test(sk) && !idOlumsuzVar(sonraki)) return 'olumsuz';", '']])) });
  assert.equal(krr(M2, 'Exports were 255 billion dollars.', ['Exports were 255 billion dollars. Officials later said that figure was wrong.']), 'supported/eslesti');
  const M3 = kur({ fab: fabKur(degis(ink, [["    if (!ID_TEMKIN_D.test(idKat(metin)) && (ID_TEMKIN_D.test(idKat(cumle)) || ID_TEMKIN_D.test(sk))) return 'kosul';", '']])) });
  assert.equal(krr(M3, 'İhracat 255 milyar dolar oldu.', ['İhracat 255 milyar dolar oldu, ancak bu değer kesin değil.']), 'supported/eslesti');
});
/* #94 aday bulgular (RA-05, RA-06, RB-06, RB-08): her biri onaysız atıf ya da yanlış durum metni */
test('KT-94a RA-05 kip / koşul / senaryo: "may", "olması mümkün", "only when", "as long as", "in the best-case scenario" → kısmi (kosul), onaysız atıf yok; karşı örnek: iki yanda aynı kip, "can" iddiada da', () => {
  [['Exports reached 255 billion dollars in 2025.', 'Exports may reach 255 billion dollars in 2025.'], ['İhracat 2025’te 255 milyar dolar oldu.', 'İhracatın 2025’te 255 milyar dolar olması mümkün.'],
    ['PPV is 77%.', 'PPV is 77% only when prevalence is 50%.'], ['PPV is 77%.', 'As long as prevalence stays at 50%, PPV is 77%.'], ['Exports reached 255 billion dollars.', 'In the best-case scenario, exports reached 255 billion dollars.'],
    ['Satışlar 5 milyon adet oldu.', 'İyimser senaryoda satışlar 5 milyon adet oldu.']].forEach(([m, p]) => {
    assert.equal(krr(F0, m, [p]), 'partially_supported/kosul', m + ' ⇐ ' + p); const F = kur({ deck: tekDeste(m, p, /[çğıöşüİ]/.test(m) ? 'tr' : 'en') }); assert.equal(mevcut(F, m), null, 'onaysız atıf: ' + p); });
  [['Exports may reach 255 billion dollars in 2025.', 'Exports may reach 255 billion dollars in 2025.'], ['The test can detect 95% of cases.', 'The test can detect 95% of cases.'], ['Sales rose by 12% in 2024.', 'Sales rose by 12% in 2024, as the report shows.']]
    .forEach(([m, p]) => assert.equal(krr(F0, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
});
test('KT-94b RA-06 özel ad önek/bileşik: Niger ↔ Nigeria, Dominica ↔ Dominican Republic, Sudan ↔ South Sudan, Guinea ↔ Guinea-Bissau → cümle tam kapsamaz (onaysız atıf yok); karşı örnek Australia ↔ Australian, South Sudan ↔ South Sudan, Germany’s ↔ In Germany (Turkey ↔ Türkiye #94 öncesi de 0: kök sözcük kapsamı, onaylı kalır)', () => {
  [['Niger’s GDP growth was 2.4% in 2023.', 'Nigeria’s GDP growth was 2.4% in 2023.'], ['Dominica’s tourism revenue was 140 million dollars in 2023.', 'Dominican Republic’s tourism revenue was 140 million dollars in 2023.'],
    ['Sudan’s inflation rate was 77% in 2023.', 'South Sudan’s inflation rate was 77% in 2023.'], ['Guinea’s bauxite output was 120 million tonnes in 2023.', 'Guinea-Bissau’s bauxite output was 120 million tonnes in 2023.']]
    .forEach(([m, p]) => { assert.equal(FES.idCumleKapsam(m, p), 0, m + ' ⇐ ' + p); const F = kur({ deck: tekDeste(m, p, 'en'), fab: FAB_ES }), mk = mevcut(F, m); assert.ok(!mk || (!mk.tam && !mk.tek), JSON.stringify(mk)); });
  [['Unemployment in Australia was 5.1%.', 'Australian unemployment was 5.1%.'], ['South Sudan’s inflation rate was 77% in 2023.', 'South Sudan’s inflation rate was 77% in 2023.'],
    ['Germany’s inflation was 5.9% in 2023.', 'In Germany, inflation was 5.9% in 2023.']]
    .forEach(([m, p]) => assert.equal(FES.idCumleKapsam(m, p), 1, m + ' ⇐ ' + p));
});
test('KT-94c RB-06 iddianın yeri sözlükteyse parçadaki iyelikli kişi adı ("Hunt’s", "Scholz’s") başka yer sayılmaz; karşı örnek Australia’s ↔ Austria’s, Slovakia’s ↔ Slovenia’s yine kısmi/yer', () => {
  [['Britain’s inflation averaged 6.7% in 2023.', 'UK inflation averaged 6.7% in 2023, according to Hunt’s autumn statement.'], ['Germany’s inflation averaged 5.9% in 2023.', 'German inflation averaged 5.9% in 2023, Scholz’s office said.']]
    .forEach(([m, p]) => assert.equal(krr(FY, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
  [['Australia’s exports reached 400 billion dollars in 2023.', 'Austria’s exports reached 400 billion dollars in 2023.'], ['Slovakia’s unemployment rate was 5.8%.', 'Slovenia’s unemployment rate was 5.8%.']]
    .forEach(([m, p]) => assert.equal(krr(FY, m, [p]), 'partially_supported/yer', m + ' ⇐ ' + p));
});
test('KT-94d RB-08 olumsuzlayan parça + yalnız dönemi eksik parça → "olumsuz" (karışık değil: destekleyen ya da çelişen değer yok); karşı örnek: olumsuzlayan + destekleyen parça karışık kalır', () => {
  const m = 'Exports were 255 billion dollars in 2023.';
  assert.equal(krr(F0, m, ['Exports were not 255 billion dollars in 2023.', 'Exports were 255 billion dollars.']), 'null/olumsuz');
  assert.equal(krr(F0, m, ['Exports were not 255 billion dollars in 2023.', 'Exports were 255 billion dollars in 2023.']), 'null/karisik');
});
test('KT-94-M mutasyon: RA-05 kip, RA-06 kanon yedeği ve önek eki, RB-06 bilinen yer süzgeci, RB-08 dalı geri alınınca ilgili örnekler eski sonucu verir', () => {
  const M1 = kur({ fab: fabKur(degis(inkTemel, [['|likely to|may|can|mumkun[a-z]*|muhtemel[a-z]*)', '|likely to)'], ['|only when|as long as|so long as|in case|scenario[a-z]*|senaryo[a-z]*|', '|']])) });
  assert.equal(krr(M1, 'Exports reached 255 billion dollars in 2025.', ['Exports may reach 255 billion dollars in 2025.']), 'supported/eslesti');
  assert.equal(krr(M1, 'PPV is 77%.', ['PPV is 77% only when prevalence is 50%.']), 'supported/eslesti');
  const F2 = kur({ fab: fabKur(degis(inkTemel, [['if (a.c === a.w) return false; ', '']]), YER_ES_K1) });
  assert.equal(F2.idCumleKapsam('Sudan’s inflation rate was 77% in 2023.', 'South Sudan’s inflation rate was 77% in 2023.'), 1);
  const F3 = kur({ fab: fabKur(degis(inkTemel, [["if (x.w.indexOf(w) !== 0 || !ID_AD_EK.test(x.w.slice(w.length))) return;", 'if (x.w.indexOf(w) !== 0) return;']]), YER_ES_K1) });
  assert.equal(F3.idCumleKapsam('Niger’s GDP growth was 2.4% in 2023.', 'Nigeria’s GDP growth was 2.4% in 2023.'), 1);
  const F4 = kur({ fab: fabKur(degis(inkTemel, [['|| (bilinen && !BV_YER_ES[idAdK(ad)])', '']]), YER_K1) });
  assert.equal(krr(F4, 'Britain’s inflation averaged 6.7% in 2023.', ['UK inflation averaged 6.7% in 2023, according to Hunt’s autumn statement.']), 'partially_supported/yer');
  const F5 = kur({ fab: fabKur(degis(inkTemel, [["destek || celiski ? 'karisik' : 'olumsuz'", "destek || celiski || kismi ? 'karisik' : 'olumsuz'"]])) });
  assert.equal(krr(F5, 'Exports were 255 billion dollars in 2023.', ['Exports were not 255 billion dollars in 2023.', 'Exports were 255 billion dollars.']), 'null/karisik');
});
test('KT-K1g ID_OLUMSUZ / ID_OLUMSUZ_FIIL (#50 kopyası) = #53 ON_OLUMSUZ / ON_FIIL (birebir); biri değişirse öteki de', () => {
  const r = new Function([satir(ink, '  var ON_OLUMSUZ = '), satir(ink, '  var ON_FIIL = '), satir(ink, '  var ID_OLUMSUZ = '), satir(ink, '  var ID_OLUMSUZ_FIIL = ')].join('\n') +
    '\nreturn [ON_OLUMSUZ.source === ID_OLUMSUZ.source && ON_OLUMSUZ.flags === ID_OLUMSUZ.flags, ON_FIIL.source === ID_OLUMSUZ_FIIL.source];')();
  assert.deepEqual(r, [true, true]);
});
test('KT-K1h başarım: 20 kB tek sözcük / sözcük yığını / 540 sayılı tek cümle → idKarar, idCumleKapsam, idYanlar doğrusal (ID_YAN -ken seçeneği sözcük başına çapalı)', () => {
  const S = ['a'.repeat(20000), 'A' + 'a'.repeat(20000) + '’s', 'artarsa'.repeat(2900), ('iddia yanlış rakam false would if artarsa ulaşacak not değil Australia’s ').repeat(260), ('Exports were 255 billion dollars and ').repeat(540)];
  S.forEach((t) => { const p = t + ' 255 billion dollars.', t0 = Date.now(); F0.idKarar('Exports were 255 billion dollars.', sec([p])); F0.idCumleKapsam('Exports were 255 billion dollars.', p);
    F0.idCumleKapsam('Australia’s exports were 255 billion dollars.', p); F0.idYanlar(p); const ms = Date.now() - t0; assert.ok(ms < 600, t.slice(0, 20) + '… ' + ms + ' ms'); });
});
test('KT-K1-M mutasyon: kutup hesabı / idCumleKapsam ikinci katı / ID_YAN çapası / uygulayıcı eki geri alınırsa K1a, K1e, K1h, K1b2 düşer', () => {
  const m1 = degis(inkTemel, [['ktD = idKutup(metin, mBas, cl.t, qK(r), cl.c, idSonraki(CL, ci));', 'ktD = null;']]), F1 = kur({ fab: fabKur(m1) });
  assert.ok(K1_TERS.every(([m, p]) => krr(F1, m, [p]) === 'supported/eslesti'), 'eski davranış: hepsi destek');
  const m2 = degis(inkTemel, [['if (v > en && !(y && idKutup(m, MB, t, [y.bas], t, idSonraki(CL, ci)))) en = v;', 'if (v > en) en = v;']]);
  const r = uzlasma('İhracat 255 milyar dolar oldu [1]', 'İhracat 255 milyar dolar olmadı.', 'Kaynakta yok.', 'tr', fabKur(m2), true); assert.deepEqual([r.once, r.sonra], [1, 0], 'eski davranış: eski kayıtla uyarı sessizce kalkar');
  const m3 = degis(inkTemel, [['|(?<![\\p{L}])\\p{L}{2,}[ry]ken\\s/giu;', '|\\p{L}{2,}[ry]ken\\s/giu;']]), F3 = kur({ fab: fabKur(m3) }), t0 = Date.now(); F3.idYanlar('A' + 'a'.repeat(20000) + '’s 5%');
  assert.ok(Date.now() - t0 > 600, 'çapasız ID_YAN 20 kB tek sözcükte karesel');
  const m4 = degis(inkTemel, [['!ID_OLUMSUZ_DEGIL.test(w) && !ID_OLUMSUZ_EN.test(w) && ID_OLUMSUZ_FIIL.test(w)', '!ID_OLUMSUZ_DEGIL.test(w) && ID_OLUMSUZ_FIIL.test(w)'],
    ['hypothetical[a-z]*|in the event|only when|', 'hypothetical[a-z]*|in the event|would|only when|'], ['!ID_KOSUL_DEGIL[w] && !ID_KOSUL_EN.test(w) && ID_KOSUL_FIIL.test(w)', '!ID_KOSUL_DEGIL[w] && ID_KOSUL_FIIL.test(w)']]);
  const F4 = kur({ fab: fabKur(m4) });
  assert.deepEqual(K1_EN.map(([m, p]) => krr(F4, m, [p])), ['null/olumsuz', 'null/olumsuz', 'null/olumsuz', 'partially_supported/kosul', 'supported/eslesti', 'partially_supported/kosul'],
    'eski davranış: immediately/intermediate/armament olumsuz, "which would" ve discourse koşul (averse sözlükte kalır)');
});

/* ====================================================================== K2: idKarar KONU BOŞLUĞU (belgelenen sınır) ====================================================================== */
/* aynı değer + birim, AYNI parçada ama BAŞKA cümlede yakın ama başka özne için (sonda KB/p1–p2): idKarar desteği korunur, onaysız yol kapalı */
const K2_AYRI = [
  ['Güneş enerjisi kurulu gücü 27 GW seviyesinde.', 'Güneş enerjisi yatırımları hızlandı. Rüzgâr enerjisi kurulu gücü 27 GW seviyesinde.', 'tr'],
  ['Türkiye’nin ihracatı 255 milyar dolar oldu.', 'Türkiye’nin ihracatı geriledi. Türkiye’nin ithalatı 255 milyar dolar oldu.', 'tr'],
  ['Solar installed capacity reached 27 GW.', 'Solar investment accelerated. Wind installed capacity reached 27 GW.', 'en']];
const G20 = ["Köprü 1915'te açıldı.", 'Köprü 1915 yılında hizmete girdi.'];      /* tests/sunum-iddia-dogrulama.js G kümesi madde 20 (beklenen supported) */
test('KT-K2a konu boşluğu (belgelenen sınır): ayrı cümlede yakın özne → idKarar destek kalır AMA onaysız atıf / uyarı uzlaşması yok (idCumleKapsam < 1)', () => {
  const FT0 = kur({ fab: FABT });
  K2_AYRI.forEach(([l, p, dil]) => { assert.equal(krr(FT0, l, [p]), 'supported/eslesti', 'idKarar değişmedi (sınır): ' + l); assert.ok(FT0.idCumleKapsam(l, p) < 1, 'cümle kapsamı < 1: ' + l);
    const F = kur({ fab: FABT, deck: tekDeste(l, p, dil) }), mk = mevcut(F, l); assert.ok(mk && mk.tam === false && mk.tek === false, 'onaysız değil: ' + l); assert.equal(atifdz(F).tekKaynak, 0, 'onayla: ' + l); });
});
test('KT-K2b gerekçe: idKarar kapısı sıkılaşırsa (kapsam ≥ 0,5 → ≥ 1) konu boşluğu kapanırdı AMA G20 parafrazı ("açıldı" ↔ "hizmete girdi") desteğini yitirir; bu yüzden kapı değişmedi', () => {
  assert.equal(krr(F0, G20[0], [G20[1]]), 'supported/eslesti', 'G20 bugün destekli');
  const m = degis(ink, [['if (!(ck.length && kap >= 0.5) ||', 'if (!(ck.length && kap >= 1) ||']]), FM = kur({ fab: fabKur(m) });
  K2_AYRI.forEach(([l, p]) => assert.notEqual(krr(FM, l, [p]), 'supported/eslesti', 'sıkı kapı konu boşluğunu kapatırdı: ' + l));
  assert.notEqual(krr(FM, G20[0], [G20[1]]), 'supported/eslesti', 'bedeli: sıkı kapı G20 desteğini düşürür');
});

/* ====================================================================== K3: idOlguDegil (R1-05) ====================================================================== */
const K3_IDDIA = ['Bence aşılar otizme neden olur.', 'I think vaccines cause autism.', "Vaccines cause autism, don't they?", 'Personally, the vaccine is unsafe for children.'];
const K3_NA = ['Gündem', 'Kaynakça', 'Teşekkürler', 'Sorular?', 'Bu konu neden önemli?', "Let's look at the numbers.", 'Bence en ilginç kısım bu.', 'Next, we will look at the results.', 'Şimdi sonuçlara bakalım.'];
test('KT-K3 R1-05 idOlguDegil = ID_NA ∪ uyOlguDegil: görüş/soru kılığındaki iddia kanıt kontrolüne girer (not_applicable değil); etiketler ve çerçeveler olgu değil', () => {
  K3_IDDIA.forEach((t) => { assert.equal(F0.idOlguDegil(t), false, t); assert.equal(F0.uyOlguDegil(t), false, 'anlam denetimiyle aynı: ' + t); assert.notEqual(F0.idKarar(t, sec(['Unrelated passage.'])).durum, 'not_applicable', t); });
  K3_NA.forEach((t) => { assert.equal(F0.idOlguDegil(t), true, t); assert.equal(F0.idKarar(t, sec([])).durum, 'not_applicable', t); });
});
test('KT-K3-M mutasyon: uyOlguDegil yetkisi kaldırılırsa eski geniş kısayollar ("Bence", "I think", "?", "Personally") iddiaları yine olgu dışı sayar', () => {
  const m = degis(ink, [["    if (typeof uyOlguDegil === 'function') return uyOlguDegil(s);", '']]), FM = kur({ fab: fabKur(m) });
  assert.ok(K3_IDDIA.every((t) => FM.idOlguDegil(t) === true), 'eski davranış');
});

/* ====================================================================== K4: İYELİK VE ÖZEL AD (R1-06) ====================================================================== */
const K4_YER = [['Australia’s unemployment rate was 5.1%.', 'Austria’s unemployment rate was 5.1%.'], ['Slovakia’s unemployment rate was 5.8%.', 'Slovenia’s unemployment rate was 5.8%.'],
  ['Avustralya’nın işsizlik oranı %5,1 oldu.', 'Avusturya’nın işsizlik oranı %5,1 oldu.'], ['Apple’s revenue was $383 billion.', 'Microsoft’s revenue was $383 billion.']];
test('KT-K4a R1-06 iyelik: Australia’s ↔ Austria’s, Slovakia’s ↔ Slovenia’s, Avustralya’nın ↔ Avusturya’nın, Apple’s ↔ Microsoft’s → kısmi/yer, kapsam 0; aynı ad / eş ad / iyeliksiz parça destek', () => {
  K4_YER.forEach(([m, p]) => { assert.equal(krr(FY, m, [p]), 'partially_supported/yer', m + ' ⇐ ' + p); assert.equal(F0.idCumleKapsam(m, p), 0, 'kapsam 0: ' + m); });
  [['Australia’s unemployment rate was 5.1%.', 'Australia’s unemployment rate was 5.1%.'], ['Apple’s revenue was $383 billion.', 'Apple reported revenue of $383 billion.'],
    ['Germany’s unemployment was 5.9%.', 'In Germany, unemployment was 5.9% and inflation was 2.2%.'], ['Türkiye’de enflasyon %64,8 oldu.', 'Turkey’s inflation was 64.8%.'],
    ['It’s clear that inflation was 64.8%.', 'Inflation was 64.8% in the review period.']].forEach(([m, p]) => assert.equal(krr(FY, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
});
test('KT-K4b R1-06 onaysız atıf: özel ad birebir değilse cümle tam kapsamaz (iyeliksiz "Australia: …", "In Australia"); karşı örnek Australian/Australia, aynı ad', () => {
  const l = 'Australia: unemployment rate 5.1%.', p = 'Austria unemployment rate was 5.1%.'; assert.equal(krr(FY, l, [p]), 'supported/eslesti', 'yer kuralı görmez (ikisi de iyeliksiz/bulunma eksiz)');
  assert.equal(FY.idCumleKapsam(l, p), 0); assert.equal(FES.idCumleKapsam(l, p), 0); const F = kur({ deck: tekDeste(l, p, 'en'), fab: FAB_ES }), mk = mevcut(F, l); assert.ok(mk && mk.tam === false && mk.tek === false, JSON.stringify(mk));
  assert.equal(atifdz(F).tekKaynak, 0, 'onaylı kalır');
  assert.equal(FY.idCumleKapsam('In Australia, the unemployment rate was 5.1%.', 'In Austria, the unemployment rate was 5.1%.'), 0);
  [['Unemployment in Australia was 5.1%.', 'Australian unemployment was 5.1%.'], ['Enflasyon Türkiye’de %64,8 oldu.', 'Türkiye’de enflasyon %64,8 oldu.'], ['Australia’s unemployment rate was 5.1%.', 'Australia’s unemployment rate was 5.1%.']]
    .forEach(([m, q]) => assert.equal(FY.idCumleKapsam(m, q), 1, m));
});
test('KT-K4-M mutasyon: iyelik bvYerler\'e geri, özel ad denetimi kaldırılırsa K4a/K4b düşer', () => {
  const m1 = degis(inkTemel, [['var Yc = idYerler(metin), bil = typeof BV_YER_ES !== \'undefined\' && Yc.every(function (y) { return BV_YER_ES[idAdK(y)]; }); if (Yc.length && idYerler(cumle, bil).length', 'var Yc = bvYerler(metin); if (Yc.length && bvYerler(cumle).length']]), F1 = kur({ fab: fabKur(m1, YER_K1) });
  assert.ok(K4_YER.every(([m, p]) => krr(F1, m, [p]) === 'supported/eslesti'), 'eski davranış: iyelik görülmez');
  const m2 = degis(inkTemel, [['      if (AD.length && !idAdVar(AD, t, m)) return;', '']]), F2 = kur({ fab: fabKur(m2, YER_ES_K1) });
  assert.equal(F2.idCumleKapsam('Australia: unemployment rate 5.1%.', 'Austria unemployment rate was 5.1%.'), 1, 'eski davranış: başlık');
  assert.equal(F2.idCumleKapsam('Australia’s unemployment rate was 5.1%.', 'Austria’s unemployment rate was 5.1%.'), 1, 'eski davranış: kokEs öneki');
});

/* ====================================================================== K5: MEDICAL PPV (madde 5) ====================================================================== */
const P_PPV = 'The accuracy of the test was 95% and the positive predictive value was 77%.', P_PPVK = 'In the study, accuracy was 95% and PPV was 77%.';
test('KT-K5a madde 5: değer çok sayılı cümlede başka ölçünün yan cümlesinde → kısmi/konu (PPV 95: kanıt, atıf, imAtifDuz yok); doğru yan cümle destek + onaysız yeniden atıf (PPV 77); karşı örnek accuracy 95, ortak özne', () => {
  assert.equal(krr(F0, 'The positive predictive value of the test was 95%', [P_PPV]), 'partially_supported/konu');
  assert.equal(krr(F0, 'PPV was 95%.', [P_PPVK]), 'partially_supported/konu');
  assert.equal(krr(F0, 'Doğruluk %77 oldu.', ['Doğruluk %95 ve PPV %77 oldu.']), 'partially_supported/konu', 'TR "ve"');
  assert.equal(krr(F0, 'The positive predictive value was 77%', [P_PPV]), 'supported/eslesti'); assert.equal(krr(F0, 'Accuracy was 95%.', [P_PPVK]), 'supported/eslesti');
  assert.equal(krr(F0, 'The PPV of the test was 77%.', ['The accuracy of the test was 95% and the PPV of the test was 77%.']), 'supported/eslesti', 'ortak özne iki ölçüye yayılmış');
  const l95 = 'The positive predictive value of the test was 95%.', l77 = 'The positive predictive value was 77%.';
  let F = kur({ deck: tekDeste(l95, P_PPV, 'en') }); assert.equal(mevcut(F, l95), null, 'PPV 95: kanıt yok'); assert.equal(atifdz(F), null, 'PPV 95: atıf seçeneği yok');
  F = kur({ deck: tekDeste(l77, P_PPV, 'en') }); const mk = mevcut(F, l77); assert.ok(mk && mk.tam && mk.tek, 'PPV 77 tam'); assert.equal(atifdz(F).tekKaynak, 1, 'PPV 77 onaysız aday');
  const a = atifDuz('The positive predictive value was 77%. [2]', P_PPV, 'en'); assert.ok(a && a.onay === 0, 'PPV 77 imAtifDuz onaysız');
  assert.equal(atifDuz('The positive predictive value of the test was 95%. [2]', P_PPV, 'en'), null, 'PPV 95 imAtifDuz yok');
});
test('KT-K5b madde 5 sınırı: canlı Medical satırı ("77% — PPV … reported by centerforhealthsecurity.org") kaynak cümlesinde 77\'nin yan cümlesini yarıdan az kapsar → karar yok, yeniden atıf önerilmez (belgelenen sınır)', () => {
  const MED = require('./fixtures/sunum-93-medical.json'), P = MED.sunucu.sources[5].parca[0].metin, S1 = MED.sunucu.slides[3].bullets[2];      /* canlı Medical v92: kaynak 6 parçası, asetat 4 üçüncü madde */
  assert.match(P, /95% overall accuracy, the positive predictive value is 77%/); assert.match(S1, /^77% — Positive predictive value/);
  assert.equal(krr(F0, S1, [P]), 'null/karar_yok'); assert.equal(mevcut(kur({ deck: tekDeste(S1, P, 'en') }), S1), null);
  /* aynı satırın canlı onarım çıktısı ve yakın yazımlar da destek / onaysız atıf almaz (başka ölçünün yan cümlesi kök ödünç vermez; ölçü başı tanınmadan güvenli değil) */
  [MED.beklenen.ppv.canliCikti77, 'Positive predictive value in SARS-CoV-2 city population screening is 77%.'].forEach((l) => { assert.notEqual(F0.idKarar(l, sec([P])).durum, 'supported', l);
    assert.equal(mevcut(kur({ deck: tekDeste(l, P, 'en') }), l), null, l); });
  /* yanlış sayı (95) aynı cümlenin öteki yan cümlesinden kök ödünç alamaz: onaysız yolda değil */
  const S3 = 'Positive predictive value in SARS-CoV-2 city population screening is 95%.'; assert.ok(F0.idCumleKapsam(S3, P) < 1, 'S3 onaysız değil');
});
test('KT-K5-M mutasyon: yan cümle kapsam kuralı kaldırılırsa PPV 95 yine destek (K5a yakalar)', () => {
  const m = degis(ink, [['else if (olc.length === 1 && Q.length > 1 && idYanKapsam(', 'else if (false && idYanKapsam(']]), FM = kur({ fab: fabKur(m) });
  assert.equal(krr(FM, 'The positive predictive value of the test was 95%', [P_PPV]), 'supported/eslesti');
});

/* ====================================================================== #93 kalan-2 ====================================================================== */
/* RA-01: [iddia, parça]. Olumsuz "geç-/aş-/exceed/surpass/üstüne/fazla" → ≤X, olumsuz "altına/az" → ≥X; olumlu "aştı/exceeded" → >X, "altında kaldı" → <X */
const SN_CEL = [
  ['İhracat 2023’te 300 milyar dolar oldu.', 'İhracat 2023’te 255 milyar doları geçmedi.'], ['İhracat 2023’te 300 milyar dolar oldu.', 'İhracat 2023’te 255 milyar doları aşmadı.'],
  ['Exports reached 300 billion dollars in 2023.', 'Exports did not exceed 255 billion dollars in 2023.'], ['Exports reached 300 billion dollars in 2023.', 'Exports never exceeded 255 billion dollars in 2023.'],
  ['Exports reached 300 billion dollars in 2023.', 'Exports did not surpass 255 billion dollars in 2023.'], ['Enflasyon 2023’te %45 oldu.', 'Enflasyon 2023’te %60’ın altına inmedi.'],
  ['İşsizlik 2023’te %4 oldu.', 'İşsizlik 2023’te %6’nın altına düşmedi.'], ['Enflasyon 2023’te %75 oldu.', 'Enflasyon 2023’te %60’ın üstüne çıkmadı.'],
  ['Enflasyon 2023’te %75 oldu.', 'Enflasyon 2023’te %60’tan fazla olmadı.'], ['Enflasyon 2023’te %45 oldu.', 'Enflasyon 2023’te %60’tan az olmadı.'],
  ['İhracat 2023’te 200 milyar dolar oldu.', 'İhracat 2023’te 255 milyar doları aştı.'], ['Exports reached 200 billion dollars in 2023.', 'Exports exceeded 255 billion dollars in 2023.'],
  ['Enflasyon 2023’te %75 oldu.', 'Enflasyon 2023’te %60’ın altında kaldı.']];
const SN_YOK = [
  ['İhracat 2023’te 200 milyar dolar oldu.', 'İhracat 2023’te 255 milyar doları geçmedi.'], ['Exports reached 200 billion dollars in 2023.', 'Exports did not exceed 255 billion dollars in 2023.'],
  ['Enflasyon 2023’te %75 oldu.', 'Enflasyon 2023’te %60’ın altına inmedi.'], ['İşsizlik 2023’te %8 oldu.', 'İşsizlik 2023’te %6’nın altına düşmedi.'],
  ['İhracat 2023’te 300 milyar dolar oldu.', 'İhracat 2023’te 255 milyar doları aştı.'], ['Exports reached 300 billion dollars in 2023.', 'Exports exceeded 255 billion dollars in 2023.'],
  ['Enflasyon 2023’te %45 oldu.', 'Enflasyon 2023’te %60’ın altında kaldı.'],
  ['Exports reached 300 billion dollars in 2023.', 'Exports would not exceed 255 billion dollars in 2023 if tariffs rise.'],      /* koşul yine kapatır */
  ['Exports did not exceed 300 billion dollars in 2023.', 'Exports did not exceed 255 billion dollars in 2023.']];      /* iddia da sınır: sınanmaz */
test('KT-K1i #93 kalan-2 (RA-01): sınır yan cümlesi aralıktır; dışındaki farklı değer çelişki (yerel + bekçi), içindeki karar yok; R1-01 karşı örnekleri ("were not 300", "would be 60% if …") karar yok kalır', () => {
  SN_CEL.forEach(([m, p]) => { assert.equal(krr(F0, m, [p]), 'contradicted/farkli', m + ' ⇐ ' + p); assert.equal(bkCel(F0, m, p), 'contradicted', 'bekçi: ' + m + ' ⇐ ' + p); });
  SN_YOK.forEach(([m, p]) => { assert.equal(krr(F0, m, [p]), 'null/karar_yok', m + ' ⇐ ' + p); assert.equal(bkCel(F0, m, p), 'unverified', 'bekçi: ' + m + ' ⇐ ' + p); });
  K1_CEL.forEach(([m, p]) => { assert.equal(bkCel(F0, m, p), 'unverified', 'R1-01: ' + m + ' ⇐ ' + p); assert.notEqual(krr(F0, m, [p]), 'contradicted/farkli', 'R1-01: ' + m + ' ⇐ ' + p); });
  assert.equal(krr(F0, 'Exports were 255 billion dollars.', ['Exports were 300 billion dollars.']), 'contradicted/farkli', 'düz farklı değer');
});
test('KT-K1i-M mutasyon: (a) aralık kuralı kalkarsa (R1-01 kutup kuralı) sınır dışındaki değer susar; (b) yön bakılmazsa (R1-01 öncesi) aralık içindeki değer de çelişki olur', () => {
  const a = degis(ink, [["((sd = idSinirDis(metin, olc, cl.t, Q, K)) === null ? !kt('farkli') : sd && !idKutup(metin, mBas, cl.t, qK('farkli'), cl.c, idSonraki(CL, ci), true))", "!kt('farkli')"],
    ['if (!B.length) return false; var sd = idSinirDis(metin, olc, cl.t, Q, K);', 'if (!B.length) return false; var sd = null;']]), FA = kur({ fab: fabKur(a) });
  assert.deepEqual(SN_CEL.slice(0, 10).filter(([m, p]) => krr(FA, m, [p]) !== 'null/karar_yok' || bkCel(FA, m, p) !== 'unverified'), [], 'R1-01 davranışı: olumsuz sınır susar');
  const b = degis(ink, [['return ust ? cv > pv : cv < pv;', 'return cv !== pv;']]), FB = kur({ fab: fabKur(b) });
  assert.deepEqual(SN_YOK.slice(0, 7).filter(([m, p]) => krr(FB, m, [p]) !== 'contradicted/farkli'), [], 'R1-01 öncesi davranışı: içindeki değer de çelişki');
});
/* RB-02: değer birebir, önerme aynı; kutup/koşul işareti başka şeyi niteliyor */
const YP_DOGRU = [
  ['Only 12% of users switch providers each year.', 'The 2023 study debunked the myth: only 12% of users switch providers each year.'],
  ['70% of cases resolve within a week.', 'Contrary to the popular myth, 70% of cases resolve within a week.'],
  ['80% of patients recover within six months.', 'Despite the common misconception that few patients recover, 80% of patients recover within six months.'],
  ['About 90% of strokes are linked to modifiable risk factors.', 'Contrary to the myth that strokes are unpredictable, about 90% of strokes are linked to modifiable risk factors.'],
  ['Aşı etkinliği %95 oldu.', 'Yaygın yanılgının aksine aşı etkinliği %95 oldu.'],
  ['In 2023, 340 medication incidents were reported.', 'In 2023, 340 medication incidents were reported in official figures, and 20% involved the wrong drug.'],
  ['2023’te bildirilen olay sayısı 340 oldu.', '2023’te bildirilen olay sayısı 340 oldu ve bunların %20’si yanlış ilaç uygulamasıydı.'],
  ['62% of voters said the country is heading in the wrong direction.', 'According to official statistics, 62% of voters said the country is heading in the wrong direction.'],
  ['Hospitals reported 120 adverse events in 2022.', 'Hospitals reported 120 adverse events in 2022, according to national figures, including two wrong-site surgeries.'],
  ['Hastanede 2022’de 85 ilaç hatası bildirildi.', 'Hastanede 2022’de bildirilen ilaç hatası sayısı 85 oldu ve bunların çoğu yanlış doz kaynaklıydı.'],
  ['Unemployment was 5.2% in 2023.', 'Unemployment was 5.2% in 2023, and analysts asked if it would fall.'],
  ['Inflation reached 64.8% in 2022.', 'Inflation reached 64.8% in 2022, and it remains unclear if the central bank will respond.'],
  ['Turnout was 71% in 2023.', 'Turnout was 71% in 2023, and observers asked if this would hold.'],
  ['Öğrencilerin %45’i 2023’te düzenli devam etti.', 'Öğrencilerin %45’i 2023’te derse düzenli devam etti.'],
  ['Öğrencilerin %60’ı 2024’te devam şartını sağladı.', 'Öğrencilerin %60’ı 2024’te derse devam şartını sağladı.'],
  ['45% of firms were unable to hire in 2023.', 'In 2023, 45% of firms could not hire enough staff.'],
  ['40% of students failed to complete the course in 2023.', 'In 2023, 40% of students did not complete the course.'],
  ['30% of clinics could not offer the service in 2023.', 'In 2023, 30% of clinics were unable to offer the service.']];
/* karşı örnek: gerçek yalanlama / olumsuzluk / koşul yine kapatır (değerden sonraki işaret, düzeltmesiz ':' , "myth that …", örtük olumsuz fiil) */
const YP_TERS = [
  ['Vaccines are 50% effective.', 'Myth: vaccines are 50% effective.', 'null/olumsuz'], ['The vaccine efficacy is 95%.', 'The myth that the vaccine efficacy is 95% persists.', 'null/olumsuz'],
  ['Only 12% of users switch providers each year.', 'The study debunked the claim: 12% of users switch providers each year.', 'null/olumsuz'],
  ['Aşı etkinliği %95 oldu.', 'Aşı etkinliği %95 oldu, bu yaygın bir yanılgıdır.', 'null/olumsuz'], ['Aşı etkinliği %95 oldu.', 'Aşı etkinliğinin %95 olduğu iddiası yanlış çıktı.', 'null/olumsuz'],
  ['45% of firms hired staff in 2023.', 'In 2023, 45% of firms could not hire staff.', 'null/olumsuz'],
  ['40% of students completed the course in 2023.', 'In 2023, 40% of students failed to complete the course.', 'null/olumsuz'],
  ['Unemployment was 5.2% in 2023.', 'Unemployment was 5.2% in 2023 if seasonal workers are excluded.', 'partially_supported/kosul'],
  ['Satışlar 5 milyon adet oldu.', 'Kampanya sürerse satışlar 5 milyon adet olur.', 'partially_supported/kosul']];
test('KT-K1j #93 kalan-2 (RB-02): karşıtlık yan cümlesindeki "myth", ":" sonrası düzeltme, niteleyen "yanlış ilaç / wrong drug / wrong-site", dolaylı soru "asked if", "derse", "could not ↔ unable", "failed to ↔ did not" desteği düşürmez; uzlaşma uyarıyı kaldırır; karşı örnekler (gerçek yalanlama/olumsuzluk/koşul) kapalı kalır', () => {
  YP_DOGRU.forEach(([m, p]) => assert.equal(krr(F0, m, [p]), 'supported/eslesti', m + ' ⇐ ' + p));
  YP_TERS.forEach(([m, p, b]) => assert.equal(krr(F0, m, [p]), b, m + ' ⇐ ' + p));
  assert.equal(krr(F0, '80% of patients recover within six months.', ['In a 2021 cohort, 80% of patients recover within six months.', YP_DOGRU[2][1]]), 'supported/eslesti', 'iki parça: karışık değil');
  [[YP_DOGRU[9], 'tr'], [YP_DOGRU[2], 'en'], [YP_DOGRU[11], 'en'], [YP_DOGRU[14], 'tr']].forEach(([[l, p], dil]) => { const r = uzlasma(l, p, 'Bu değer atıf yapılan parçada geçmiyor.', dil);
    assert.equal(r.yerel, 'supported/eslesti', l); assert.equal(r.destek, true, l); assert.deepEqual([r.once, r.sonra], [1, 0], 'uyarı kalkar: ' + l); });
  K1_TERS.forEach(([m, p, b]) => assert.equal(krr(F0, m, [p]), b, 'R1-01: ' + m + ' ⇐ ' + p));
});
test('KT-K1j-M mutasyonlar: her düzeltme tek başına geri alınırsa kendi girdisi yeniden destek dışı kalır', () => {
  const YS = satir(ink, '  var ID_YALAN_SIL = '), YS0 = YS.slice(0, YS.indexOf('|drugs?|')) + ')(?=[^a-z]|$)/g;';
  const M = [
    ['yalanlama konumu', [['(idYalanB(cumle, of >= 0 ? arr(tB).map(function (b) { return b + of; }) : []) ||', '(idYalan(cumle) ||']], [0, 1, 2, 3, 4]],
    ['TR ilgeç', [["      if (/^\\s+(?:aksine|ragmen|karsin)(?![a-z])/.test(k.slice(e, b))) return false;", '']], [4]],
    ['niteleyen yanlış', [[YS, YS0]], [5, 6, 7, 8, 9]],
    ['dolaylı soru', [["var k = idKat(t).replace(ID_KOSUL_SIL, '$1 '); return ID_KOSUL_K", 'var k = idKat(t); return ID_KOSUL_K']], [10, 11, 12]],
    ['derse', [[', derse: 1, parsa: 1 }', ' }']], [13, 14]],
    ['could not', [["var k = idKat(t).replace(ID_KIP_SIL, '$1 '); return ID_KIP.test(k)", 'var k = idKat(t); return ID_KIP.test(k)']], [15]],      /* 17'de kip iddiada: kural yönü parçadaki kipe bakar */
    ['örtük olumsuz', [['var_ = ID_OLUMSUZ_ZIT.test(k);', 'var_ = false;']], [15, 16, 17]]];
  M.forEach(([ad, D, I]) => { const FM = kur({ fab: fabKur(degis(ink, D)) });
    assert.deepEqual(I.filter((i) => krr(FM, YP_DOGRU[i][0], [YP_DOGRU[i][1]]) === 'supported/eslesti'), [], 'eski davranış (' + ad + ')'); });
});
/* RB-03: yalın yol haritası / görüş / soru satırı olgu değil (#50 = anlam denetimi = sunucu); karşı örnek iddialar iddia kalır */
const K3B_NA = ["Let's dive in.", "Let's get started.", "Let's take a closer look.", 'Personally, I find this fascinating.', 'I think this topic matters.', 'In my opinion, the topic deserves attention.',
  'Bence bu konu çok heyecan verici.', 'Kanımca konu dikkat çekici.', 'Peki, biliyor musunuz?', 'Ne olduğunu biliyor musunuz?', 'Now let’s look at what happens next.', 'Next, we will look at which option fits best.'];
const K3B_IDDIA = ['We will discuss which drugs work best for children.', 'I think what matters is that the drug kills patients.', 'Personally identifiable data is never stored by the hospital.',
  'Şeker çocuklarda diyabete yol açar, biliyor musunuz?', 'Şekerin çocuklarda diyabete yol açtığını biliyor muydunuz?', 'Now let’s look at what happens to patients who stop the drug.',
  'Next, we will look at which option fits best for diabetic patients.', 'Personally, the vaccine is unsafe for children.'];
const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
test('KT-K3b #93 kalan-2 (RB-03): yalın çerçeve/görüş/soru satırı (dive in, get started, personally + değerlendirme, "heyecan verici", "Peki, biliyor musunuz?", cümle sonu "what happens next") olgu değil; tümleçli ya da iddialı karşı örnekler iddia; sunucu kopyası birebir', () => {
  K3B_NA.forEach((t) => { assert.equal(F0.uyOlguDegil(t), true, t); assert.equal(F0.idKarar(t, sec(['Solar capacity reached 52.9 GW in 2023.'])).durum, 'not_applicable', '#50: ' + t); });
  K3B_IDDIA.concat(K3_IDDIA).forEach((t) => { assert.equal(F0.uyOlguDegil(t), false, 'iddia: ' + t); assert.notEqual(F0.idKarar(t, sec(['Unrelated passage.'])).durum, 'not_applicable', t); });
  ['UY_NA_GORUS', 'UY_NA_YOL_EN', 'UY_NA_DEGER', 'UY_NA_SORU_BOS', 'UY_NA_ACIK'].forEach((n) => { const c = satir(ink, '  var ' + n + ' = ').replace(/^\s*var /, '').replace(/;\s*(\/\*.*)?$/, ''), sv = satir(SRV_K, 'const ' + n + ' = ').replace(/^const /, '').replace(/;\s*(\/\*.*)?$/, '');
    assert.equal(c, sv, n + ' istemci ≠ sunucu'); });
  const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]), S = loadFromSource('supabase/functions/sunum-research/index.ts', UYS);
  K3B_NA.concat(K3B_IDDIA).forEach((t) => { assert.equal(S.uyOlguDegil(t), F0.uyOlguDegil(t), 'sunucu ayrıştı: ' + t); assert.equal(S.uyTur(t, 'kaynakta geçmiyor'), F0.uyTur(t, 'kaynakta geçmiyor'), 'uyTur: ' + t); });
});
test('KT-K3b-M mutasyon: RB-03 eklemeleri geri alınırsa yalın satırlar yine iddia sayılır; görüş dalının tümleç koruması kalkarsa "I think what matters is that …" olgu dışı olur', () => {
  const m = degis(ink, [['    if (v(UY_NA_SORU_BOS)) return true;      /* #93 kalan-2 (RB-03): "Peki, biliyor musunuz?" */\n', ''],
    ["re === UY_NA_TUMCE ? re.test(xl.replace(UY_NA_ACIK, ' ')) || re.test(xe.replace(UY_NA_ACIK, ' ')) : ", ''], ['|dive|dig|jump|wrap|kick|get started|take a(?: closer| quick| brief| deeper)? look)', ')'],
    ['|fascinating|exciting|remarkable|matters|deserves|heyecan verici|dikkat çekici|ilgi çekici|etkileyici)', ')'], ['|personally(?=\\s*,))', ')']]), FM = kur({ fab: fabKur(m) });
  assert.deepEqual(K3B_NA.filter((t) => FM.uyOlguDegil(t) !== false), [], 'eski davranış: hepsi iddia');
  const g = degis(ink, [[' && !v(UY_NA_TUMCE)) return true;', ') return true;']]), FG = kur({ fab: fabKur(g) });
  assert.equal(FG.uyOlguDegil(K3B_IDDIA[1]), true, 'korumasız görüş dalı tümleçli iddiayı yutar');
});

test('KT-AG hiçbir test ağa çıkmadı', () => { assert.equal(AG, 0); });

/* #94-R1 RA-06: yakın ad (Micron ↔ Microsoft, Samsonite ↔ Samsung) aynı değer + aynı fiille destek sayılıyordu (idOzelAd cümle başını almaz, idKapsam kök
   önekiyle eşler). Kural ad listesi değil kapalı EK listesidir (ID_AILE_EK): ortak önekten sonra iki yan da aile eki ise aynı sözcük. Yalın "provided" yalnız
   ardından yan cümle (kapalı fiil kümesi) gelirse koşul; "provided by", "was provided" koşul değil. */
const RA06_AD = [['Micron reported revenue of $25.1 billion in 2024.', 'Microsoft reported revenue of $25.1 billion in 2024.'], ['Samsonite sold 4.2 million suitcases in 2023.', 'Samsung sold 4.2 million suitcases in 2023.']];
const RA06_AILE = [['Micron reported revenue of $25.1 billion in 2024.', 'Micron reported revenue of $25.1 billion in 2024.'], ['Production rose 5% in 2023.', 'Product sales and production rose 5% in 2023.'],
  ['Economic output grew 3% in 2023.', 'Economy output grew 3% in 2023.'], ['Exports reached 255 billion dollars in 2023.', 'Export volumes reached 255 billion dollars in 2023.'],
  ['Australia exported 12 million tonnes in 2022.', 'Australian producers exported 12 million tonnes in 2022.'], ['Revenue grew 12% in 2024.', 'Revenue grew 12% in 2024 across all segments.'],
  ['Satışlar 2023 yılında %12 arttı.', 'Satış hacmi 2023 yılında %12 arttı.']];
const RA06_KOSUL = [['Demand rose 8% in 2023.', 'Provided prices held, demand rose 8% in 2023.'], ['Demand rose 8% in 2023.', 'Demand rose 8% in 2023, provided the subsidy remained in place.']];
const RA06_KOSUL_DEGIL = [['Funding rose 8% in 2023.', 'Funding provided by the state rose 8% in 2023.'], ['Data rose 8% in 2023.', 'Data was provided and rose 8% in 2023.']];
test('R1-RA06 yakın ad destek değildir (Micron ← Microsoft, Samsonite ← Samsung; yer adları #93 yer kuralında: KT-K4); aynı ad ve aynı aile (Production/Product, Economic/Economy, Export/Exports, Australian) desteklenir', () => {
  RA06_AD.forEach(([m, p]) => { const k = F0.idKarar(m, sec([p])); assert.notEqual(k.durum, 'supported', m + ' ⇐ ' + p + ' → ' + JSON.stringify(k)); assert.ok(F0.idCumleKapsam(m, p) < 1, 'otomatik atıf kapsamı: ' + m); });
  RA06_AILE.forEach(([m, p]) => { const k = F0.idKarar(m, sec([p])); assert.equal(k.durum, 'supported', m + ' ⇐ ' + p + ' → ' + JSON.stringify(k)); });
});
test('R1-RA06b yalın "provided" yan cümlesiyle koşuldur → kısmi (kosul), destek değil; "provided by", "was provided" koşul değil (destek kalır)', () => {
  RA06_KOSUL.forEach(([m, p]) => { const k = F0.idKarar(m, sec([p])); assert.deepEqual([k.durum, k.kod], ['partially_supported', 'kosul'], p); });
  RA06_KOSUL_DEGIL.forEach(([m, p]) => assert.equal(F0.idKarar(m, sec([p])).durum, 'supported', p));
});
test('R1-RA06-M mutasyon: yakın ad denetimi kalkarsa Micron ← Microsoft desteklenir; "provided" kolu kalkarsa koşullu kaynak destek olur', () => {
  const AD_K = ' || idAdCatisma(metin, cl.c)) return;', PRV = ink.match(/provided\(\?= \(\?:the [^\n]*?\(\?!\[a-z\]\)\)\|/)[0];
  const M = kur({ fab: fabKur(degis(ink, [[AD_K, ') return;']])) }); assert.equal(M.idKarar(RA06_AD[0][0], sec([RA06_AD[0][1]])).durum, 'supported', 'mutasyon: yakın ad destek');
  const N = kur({ fab: fabKur(degis(ink, [[PRV, '']])) }); assert.equal(N.idKarar(RA06_KOSUL[0][0], sec([RA06_KOSUL[0][1]])).durum, 'supported', 'mutasyon: koşullu kaynak destek');
});


/* #95-R4 B01-A (Codex final denetimi): gerçek onKaynakDestek → imAtifDuz. "[2]" atfı [1]'e taşınırken [1]'in parçası iddiayı ancak DAR kapsamda
   (hastanede yatan hastalar; popülasyon önceki cümlede) ya da GEÇERSİZ durumda (yazarlar geri çekti; tekrarlanamadı) taşıyorsa onaysız tam
   destek (onay 0) olmaz. Dar kapsam → yalnız onaylı aday (onay 1); geri çekilmiş / tekrarlanamamış sonuç → hiç aday değil (onay da onu
   geçerli kılmaz). Doğrudan destek onay 0 kalır. */
const R4_M = 'The treatment reduced mortality by 20% in 2023.';
const R4_DAR = [['hastanede yatanlar (aynı cümle)', 'Among hospitalized patients, the treatment reduced mortality by 20% in 2023.'],
  ['popülasyon önceki cümlede', 'The trial enrolled only hospitalized patients. The treatment reduced mortality by 20% in 2023.'],
  ['yalnız farelerde', 'Only in mice, the treatment reduced mortality by 20% in 2023.']];
const R4_GECERSIZ = [['geri çekildi', 'The treatment reduced mortality by 20% in 2023. The authors withdrew this result.'],
  ['tekrarlanamadı', 'The treatment reduced mortality by 20% in 2023. This result did not replicate.'],
  ['geri çekme önceki cümlede', 'The following finding was later withdrawn by the journal. The treatment reduced mortality by 20% in 2023.']];
test('R4-B01a dar kapsam ve geçersiz sonuç: popülasyon (aynı/önceki cümle), yalnız farelerde → onaylı aday; geri çekildi / tekrarlanamadı → aday yok; doğrudan destek → onaysız', () => {
  const s = R4_M + ' [2]';
  const kac = R4_DAR.map(([ad, p]) => [ad, atifDuz(s, p, 'en')]).filter(([, a]) => !a || a.onay !== 1).map(([ad, a]) => ad + ': ' + JSON.stringify(a && { onay: a.onay }));
  assert.deepEqual(kac, [], 'dar kapsam yalnız onaylı aday');
  const kac2 = R4_GECERSIZ.map(([ad, p]) => [ad, atifDuz(s, p, 'en')]).filter(([, a]) => a).map(([ad, a]) => ad + ': onay ' + a.onay);
  assert.deepEqual(kac2, [], 'geçersiz sonuç aday değil');
  for (const p of [R4_M, R4_M + ' Costs were reviewed separately by the hospital board.', 'Across all enrolled adults, the treatment reduced mortality by 20% in 2023.'.replace('Across all enrolled adults, the', 'The')]) {
    const a = atifDuz(s, p, 'en'); assert.ok(a && a.onay === 0 && a.fx.ekle.join() === '1', 'doğrudan destek onaysız: ' + p + ' ' + JSON.stringify(a && a.onay)); }
  /* iddia kapsamı kendisi söylüyorsa (aynı popülasyon) dar değildir */
  const a = atifDuz('Among hospitalized patients, the treatment reduced mortality by 20% in 2023. [2]', 'Among hospitalized patients, the treatment reduced mortality by 20% in 2023.', 'en'); assert.ok(a && a.onay === 0, 'aynı kapsam onaysız');
});
test('R4-B01a-M mutasyon: kapsam/durum bağlamı onBireBaglam\'dan kaldırılırsa Codex karşı örnekleri yeniden onaysız tam olur', () => {
  const k = "    if (onKapsamDar(m, C, bi)) return false;\n"; assert.equal(ink.split(k).length, 2, 'mutasyon yeri');
  const fab = fabKur(ink.replace(k, ''));
  const tamlar = R4_DAR.slice(0, 2).map(([, p]) => atifDuz(R4_M + ' [2]', p, 'en', fab)).filter((a) => a && a.onay === 0).length; assert.ok(tamlar >= 1, 'mutasyon ısırmadı (kapsam)');
});

summary();
