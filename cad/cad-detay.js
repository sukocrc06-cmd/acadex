/* ===================== ACADEX CAD · ACADIA DETAY MOTORU (13.12.2026) =====================
   Acadia mimari detayları KENDİSİ çizer, ama geometriyi dil modeline bırakmaz: her detay parametrik bir "reçete"dir
   (dıştan içe katman dizisi, malzeme, kalınlık, birleşim parçaları). Acadia ya da öğrenci yalnız parametreleri seçer
   (eğim, yalıtım kalınlığı, çap…); çizimi bu motor yapar → ölçülü, katmanlı (DT-*), taralı, numaralı etiketli ve
   geri alınabilir (tek C.islem adımı, d.gruplar['DETAY-n']).
   Kapsam (v2, 22 tip detay): Çatı (kenet saçak, teras parapet, yeşil çatı, kiremit saçak) · Cephe (havalandırmalı kompozit,
   mantolama subasman, giydirme dikme, giydirme döşeme önü yangın bariyeri, tam silikon SSG, panel/unitized, nokta tutuculu
   spider, çift kabuk) · Doğrama ve kapı (pencere denizlik, pencere lento, PVC pencere kesiti, kaldır-sür eşiği, döner kapı
   planı, otomatik sürme kapı planı, engelsiz eşik) · Zemin/ıslak hacim/iç (bodrum perde, ıslak hacim, kuru duvar tabanı).
   Doğrama/cam/cephe sistemi bilgisi ve seçici: cad/acadia-dograma.js.
   Detaylar ÖZGÜNDÜR: üretici çizimi kopyalanmaz; tip detay, ders anlatımı içindir. Ürün seçimi ve uygulama için
   üreticinin onaylı detayı ve yürürlükteki standart/yönetmelik esas alınır (her kartta yazılı).
   Giriş: DETAY komutu (şeritte "Detay" sekmesi), Acadia'ya "…detayı çiz" yazmak (yerel çözüm, ağ yok).
   Öğretim: her katmanın "neden"i Acadia mesajında; DETAYOGRET adım adım çizdirir. Test tests/cad-detay.js */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, D = document, W = window;
if (!C || !U || !K || !A) return;
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var RAD = Math.PI / 180;
var DT = W.CDETAY = {};

/* ---------------- katmanlar ve malzemeler ---------------- */
var KAT = { 'DT-YAPI': ['#E8EAEE', .5], 'DT-YALITIM': ['#F2C94C', .35], 'DT-SU': ['#4FC3E8', .35], 'DT-METAL': ['#C0C7D2', .35], 'DT-AHSAP': ['#D9A066', .35],
  'DT-KAPLAMA': ['#9AD08F', .35], 'DT-CAM': ['#7FD6F5', .25], 'DT-TARAMA': ['#6F7887', .13], 'DT-ETIKET': ['#7ED69A', .18], 'DT-OLCU': ['#7FB8F0', .18], 'DT-YARDIMCI': ['#8A93A3', .13] };
/* anahtar: [ad, katman, desen|null, desen ölçek çarpanı, neden] */
var M = {
  betonarme: ['Betonarme', 'DT-YAPI', 'BETONARME', 1.2, 'Taşıyıcı eleman; yükü temele aktarır.'],
  beton: ['Grobeton / beton', 'DT-YAPI', 'BETON', 1.2, 'Düzgün, temiz bir taban oluşturur.'],
  tugla: ['Tuğla duvar', 'DT-YAPI', 'TUGLA', 2, 'Dolgu duvar; ısı ve ses yalıtımına katkı verir.'],
  gazbeton: ['Gazbeton duvar', 'DT-YAPI', 'GAZBETON', 2, 'Hafif dolgu duvar; kendi ısıl direnci yüksektir.'],
  sap: ['Şap / eğim betonu', 'DT-YAPI', 'BETON', .8, 'Yüzeyi düzeltir ya da suyu süzgece götüren eğimi verir.'],
  siva: ['Sıva', 'DT-YAPI', 'YATAY', .5, 'Yüzeyi korur, düzgünleştirir.'],
  tasyunu: ['Taş yünü ısı yalıtımı', 'DT-YALITIM', 'YALITIM', 1.4, 'Isı kaybını azaltır; yanmaz (A1), yangın bariyerinde de kullanılır.'],
  xps: ['XPS ısı yalıtımı', 'DT-YALITIM', 'YALITIM', 1, 'Su emmez, basınca dayanıklı: toprak ve ters çatıda kullanılır.'],
  eps: ['EPS / taş yünü mantolama levhası', 'DT-YALITIM', 'YALITIM', 1.4, 'Dış yüzden sürekli yalıtım: ısı köprülerini keser.'],
  su: ['Su yalıtım membranı (2 kat bitümlü)', 'DT-SU', 'KATI', 1, 'Suyu geçirmez; bindirmeli ve kesintisiz uygulanmalı, köşelerde yükseltilir.'],
  sursu: ['Sürme su yalıtımı + köşe bandı', 'DT-SU', 'KATI', 1, 'Islak hacimde zemin ve duvar dibini tek parça kaplar; köşede bant çatlamayı önler.'],
  buhar: ['Buhar kesici', 'DT-SU', null, 1, 'Sıcak (iç) tarafta: nemin yalıtıma girip yoğuşmasını önler.'],
  difuz: ['Difüzyona açık su yalıtım örtüsü', 'DT-SU', null, 1, 'Dıştan suyu tutar, içeriden buharı geçirir: yalıtım kuru kalır.'],
  keçe: ['Koruma / ayırıcı keçe', 'DT-SU', null, 1, 'Membranı mekanik hasardan korur, katmanları ayırır.'],
  filtre: ['Filtre keçesi', 'DT-SU', null, 1, 'İnce taneleri tutar: drenaj tıkanmaz.'],
  drenaj: ['Drenaj levhası (kabarcıklı)', 'DT-SU', 'ANSI37', 1.2, 'Suyu yalıtımın önünden hızla uzaklaştırır, basıncı düşürür.'],
  kok: ['Kök tutucu membran', 'DT-SU', 'KATI', 1, 'Bitki köklerinin su yalıtımını delmesini önler.'],
  cakil: ['Çakıl', 'DT-KAPLAMA', 'ANSI37', 2.4, 'Yalıtımı UV ve rüzgâra karşı yükler ve korur; su süzülür.'],
  toprak: ['Toprak', 'DT-YARDIMCI', 'TOPRAK', 2, 'Dolgu / doğal zemin.'],
  bitki: ['Bitkisel toprak', 'DT-KAPLAMA', 'TOPRAK', 1.4, 'Yeşil çatıda bitki tabakası; yağmuru tutar, yalıtıma katkı verir.'],
  ahsap: ['Ahşap (mertek / lata)', 'DT-AHSAP', 'AHSAP', 1.6, 'Çatı taşıyıcısı ya da kaplama altlığı.'],
  osb: ['OSB / ahşap kaplama tahtası', 'DT-AHSAP', 'AHSAP', 1, 'Metal kaplamaya düz ve sürekli bir taban verir.'],
  kontr: ['Kontrlata (havalandırma boşluğu)', 'DT-AHSAP', 'AHSAP', 1, 'Kaplama altında hava akışı: nem ve yaz ısısı atılır.'],
  sac: ['Metal kaplama (kenet / sac)', 'DT-METAL', 'KATI', 1, 'Su geçirmez dış kabuk; ısıl genleşme için kayar tutucuyla bağlanır.'],
  al: ['Alüminyum profil', 'DT-METAL', 'ANSI32', .6, 'Hafif, korozyona dayanıklı taşıyıcı/kaplama profili.'],
  celik: ['Çelik konsol / ankraj', 'DT-METAL', 'ANSI32', .8, 'Yükü taşıyıcıya aktarır; ısı köprüsü kesici ped ile ayrılır.'],
  kompozit: ['Kompozit panel (A2 çekirdek)', 'DT-KAPLAMA', 'KATI', 1, 'Dış kaplama; yangın sınıfı yönetmeliğe uygun seçilmeli.'],
  tas: ['Doğal taş kaplama', 'DT-KAPLAMA', 'ANSI31', 1.6, 'Dayanıklı dış kaplama; ankrajla askıya alınır.'],
  seramik: ['Seramik + yapıştırıcı', 'DT-KAPLAMA', 'KATI', 1, 'Su ve aşınmaya dayanıklı yüzey.'],
  mermer: ['Mermer / taş denizlik', 'DT-KAPLAMA', 'ANSI31', 1, 'İç denizlik; suya ve darbeye dayanıklı.'],
  parke: ['Parke / döşeme kaplaması', 'DT-AHSAP', 'AHSAP', .8, 'Bitmiş zemin.'],
  alcipan: ['Alçı levha', 'DT-YAPI', 'YATAY', .5, 'Kuru yapım kaplaması; hızlı, ince, düzgün yüzey.'],
  cam: ['Isıcam (çift cam)', 'DT-CAM', null, 1, 'Işık alır; ara boşluk ısı kaybını azaltır.'],
  conta: ['EPDM conta / mastik', 'DT-METAL', 'KATI', 1, 'Hava ve su sızdırmazlığı; hareketi karşılar.'],
  bant: ['Sızdırmazlık bandı', 'DT-SU', 'KATI', 1, 'Doğrama ile duvar arasını kapatır: içte buhar, dışta su geçirmez.'],
  kopuk: ['Montaj köpüğü / yalıtım dolgusu', 'DT-YALITIM', 'YALITIM', .6, 'Kasa ile duvar arasındaki boşluğu doldurur.'],
  kasa: ['Doğrama kasası (ısı yalıtımlı)', 'DT-METAL', 'ANSI32', .4, 'Kanadı taşır; ısı kesici profil ısı köprüsünü azaltır.'],
  yangin: ['Yangın bariyeri (taş yünü + sac tutucu)', 'DT-YALITIM', 'YALITIM', .8, 'Kat hizasında alevin ve dumanın üst kata geçişini engeller.'],
  izgara: ['Havalandırma ızgarası / böcek teli', 'DT-METAL', null, 1, 'Hava girer, kuş ve böcek girmez.'],
  boru: ['Drenaj borusu (delikli, filtreli)', 'DT-SU', null, 1, 'Toprakta biriken suyu toplar ve uzaklaştırır.'],
  kanal: ['Izgaralı drenaj kanalı', 'DT-METAL', null, 1, 'Kapı önündeki suyu toplar: eşik düşük tutulabilir.'],
  ses: ['Ses yalıtım bandı', 'DT-YALITIM', 'KATI', 1, 'Profilin taşıyıcıya titreşim aktarmasını keser.'],
  profil: ['Kuru duvar U/C profili', 'DT-METAL', null, 1, 'Levhayı taşıyan hafif çelik iskelet.'],
  sistem: ['Kapı mekanizması', 'DT-METAL', null, 1, 'Kanadı hareket ettirir ve güvenlik sensörlerini yönetir.']
};
DT.M = M; DT.KAT = KAT;

/* ---------------- çizici (yerel mm; dönüşüm yığını) ---------------- */
var Yap = function (S) {
  var E = [], ET = [], TR = [[1, 0, 0, 1, 0, 0]], Z = { S: S, E: E, ET: ET, notlar: [], kullan: {} };
  var cur = function () { return TR[TR.length - 1]; };
  var P = function (x, y) { var m = cur(); return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
  var donus = function () { var m = cur(); return Math.atan2(m[1], m[0]) / RAD; };
  Z.P = P;
  Z.tr = function (x, y, a) { var m = cur(), c = Math.cos((a || 0) * RAD), s = Math.sin((a || 0) * RAD);
    TR.push([m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); return Z; };
  Z.ayna = function () { var m = cur(); TR.push([-m[0], -m[1], m[2], m[3], m[4], m[5]]); return Z; };
  Z.pop = function () { if (TR.length > 1) TR.pop(); return Z; };
  var mz = function (m) { var x = M[m]; if (!x) throw new Error('Malzeme yok: ' + m); Z.kullan[m] = 1; return x; };
  Z.p = function (pts, m, o) { o = o || {}; var x = mz(m), w = pts.map(function (q) { return P(q[0], q[1]); });
    E.push({ tip: 'pline', k: o.k || x[1], p: w, kapali: true });
    if (x[2] && o.tara !== false) E.push({ tip: 'hatch', k: 'DT-TARAMA', sinir: [w], desen: x[2], aci: 0, olcek: S * (x[3] || 1) * (o.ds || 1) });
    if (o.et) { var cx = 0, cy = 0; pts.forEach(function (q) { cx += q[0]; cy += q[1]; }); Z.et(o.et === true ? [cx / pts.length, cy / pts.length] : o.et, m, o.ek); }
    return Z; };
  Z.r = function (x, y, w, h, m, o) { return Z.p([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], m, o); };
  Z.c = function (pts, m, o) { o = o || {}; var x = mz(m); var e = { tip: 'pline', k: o.k || x[1], p: pts.map(function (q) { return P(q[0], q[1]); }), kapali: !!o.kapali }; if (o.kesik) e.ct = 'kesik'; E.push(e);
    if (o.et) Z.et(o.et === true ? pts[Math.floor(pts.length / 2)] : o.et, m, o.ek); return Z; };
  Z.l = function (x1, y1, x2, y2, k, o) { var a = P(x1, y1), b = P(x2, y2); var e = { tip: 'line', k: k || 'DT-YARDIMCI', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; if (o && o.kesik) e.ct = 'kesik'; if (o && o.eksen) e.ct = 'eksen'; E.push(e); return Z; };
  Z.yay = function (cx, cy, r, a1, a2, m, o) { var c = P(cx, cy), d0 = donus(); E.push({ tip: 'arc', k: (o && o.k) || (M[m] ? mz(m)[1] : m), cx: c[0], cy: c[1], r: r, a1: a1 + d0, a2: a2 + d0 }); return Z; };
  Z.daire = function (cx, cy, r, m, o) { var c = P(cx, cy); E.push({ tip: 'circle', k: (o && o.k) || (M[m] ? mz(m)[1] : m), cx: c[0], cy: c[1], r: r }); return Z; };
  Z.yz = function (x, y, s, h, o) { var c = P(x, y); E.push({ tip: 'text', k: 'DT-ETIKET', x: c[0], y: c[1], h: (h || 2.5) * S, m: s, a: (o && o.a) || 0, hz: o && o.hz }); return Z; };
  /* ölçü: kendi çizgisi (ölçü stili belgenin biriminden bağımsız, detay ölçeğine göre yazı 2,5 mm) */
  Z.olc = function (x1, y1, x2, y2, off) {
    var a = P(x1, y1), b2 = P(x2, y2), dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, o = off * S;
    var A1 = [a[0] + nx * o, a[1] + ny * o], B1 = [b2[0] + nx * o, b2[1] + ny * o], t = 1.2 * S, ac = Math.atan2(dy, dx) / RAD;
    E.push({ tip: 'line', k: 'DT-OLCU', x1: a[0] + nx * o * .15, y1: a[1] + ny * o * .15, x2: A1[0] + nx * (o > 0 ? 1.5 : -1.5) * S, y2: A1[1] + ny * (o > 0 ? 1.5 : -1.5) * S });
    E.push({ tip: 'line', k: 'DT-OLCU', x1: b2[0] + nx * o * .15, y1: b2[1] + ny * o * .15, x2: B1[0] + nx * (o > 0 ? 1.5 : -1.5) * S, y2: B1[1] + ny * (o > 0 ? 1.5 : -1.5) * S });
    E.push({ tip: 'line', k: 'DT-OLCU', x1: A1[0] - ux * 1.5 * S, y1: A1[1] - uy * 1.5 * S, x2: B1[0] + ux * 1.5 * S, y2: B1[1] + uy * 1.5 * S });
    [A1, B1].forEach(function (q) { E.push({ tip: 'line', k: 'DT-OLCU', x1: q[0] - (ux + nx) * t * .7, y1: q[1] - (uy + ny) * t * .7, x2: q[0] + (ux + nx) * t * .7, y2: q[1] + (uy + ny) * t * .7 }); });
    var deg = Math.round(L), yon = ac > 90 || ac < -90 ? ac + 180 : ac;
    E.push({ tip: 'text', k: 'DT-OLCU', x: (A1[0] + B1[0]) / 2 + nx * .8 * S * (o >= 0 ? 1 : -1), y: (A1[1] + B1[1]) / 2 + ny * .8 * S * (o >= 0 ? 1 : -1) - (o < 0 ? 2.5 * S : 0), h: 2.2 * S, m: String(deg), a: yon, hz: 'o' });
    return Z; };
  /* etiket çapası: [x,y] yerel, malzeme ya da serbest ad, ek (ör. kalınlık) */
  Z.et = function (p, m, ek) { var w = P(p[0], p[1]); ET.push({ p: w, ad: M[m] ? M[m][0] : m, m: M[m] ? m : null, ek: ek || '' }); return Z; };
  Z.not = function (t) { Z.notlar.push(t); return Z; };
  /* katman yığını: yerel çerçevede u0..u1 boyunca, v=0'dan başlayıp kalınlıkları üst üste koyar.
     kat: {m, t, ek?, et?:false, tara?:false, cizgi?:true (ince örtü)}. Döner: her katmanın alt kotu + toplam. */
  Z.yigin = function (o) {
    Z.tr(o.x || 0, o.y || 0, o.a || 0); var v = o.v0 || 0, kot = [], n = 0;
    o.kat.forEach(function (k, i) {
      kot.push(v); var eu = o.etU != null ? o.etU + (o.etAdim || 0) * n : null;
      if (k.cizgi || !k.t) { Z.c([[o.u0, v], [o.u1, v]], k.m, { kesik: k.kesik }); if (k.et !== false && eu != null) { Z.et([eu, v], k.m, k.ek); n++; } }
      else { Z.r(o.u0, v, o.u1 - o.u0, k.t, k.m, { tara: k.tara, ds: k.ds }); if (k.et !== false && eu != null) { Z.et([eu, v + k.t / 2], k.m, k.ek || (k.t >= 1 ? Math.round(k.t) + ' mm' : '')); n++; } }
      v += k.t || 0;
    });
    kot.push(v); Z.pop(); return kot;
  };
  return Z;
};

/* ---------------- reçeteler ----------------
   {id, aile, ad, olcek, anahtar[], param:{ad:[etiket, varsayılan, min, max, seçenekler?]}, std[], ciz(Z, p)} */
var R = [];
var tanim = function (o) { R.push(o); };
var Y2 = function (a, b) { return Math.round(a * 10) / 10 + (b || ''); };

/* ===== ÇATI ===== */
tanim({ id: 'kenet-sacak', aile: 'cati', ad: 'Metal kenet çatı · havalandırmalı saçak', olcek: 10, anahtar: ['kenet', 'metal çatı', 'saçak', 'prefa', 'zinc', 'çinko', 'alüminyum çatı'],
  param: { egim: ['Çatı eğimi (°)', 15, 3, 45], yal: ['Isı yalıtımı (mm)', 160, 80, 300], sacak: ['Saçak çıkıntısı (mm)', 450, 150, 900] },
  std: ['TS 825 (ısı yalıtımı)', 'Üretici montaj kılavuzu: kayar/sabit tutucu, minimum eğim, kenet tipi'],
  ciz: function (Z, p) {
    var a = p.egim, mh = Math.max(160, p.yal + 40), L0 = -900;
    /* duvar ve hatıl */
    Z.r(-190, -900, 190, 650, 'tugla', { et: [-120, -700], ek: '19 cm' }); Z.r(-190, -250, 190, 250, 'betonarme', { et: [-140, -130], ek: 'hatıl' });
    Z.r(0, -900, 80, 900, 'eps', { et: [40, -600], ek: '8 cm' }); Z.r(80, -900, 8, 900, 'siva', { tara: false });
    Z.r(-210, -900, 20, 900, 'siva', { tara: false });
    var c = Math.cos(a * RAD), L1 = (88 + p.sacak + 190) / c;
    Z.tr(-190, 0, -a);
    /* yerel: u eğim boyunca aşağı (saçağa), v yukarı */
    var k = Z.yigin({ u0: L0, u1: L1, etU: L0 + 160, etAdim: 120, kat: [
      { m: 'ahsap', t: mh, ek: 'mertek ' + mh + ' mm (kesit doğrultusunda)', tara: false },
      { m: 'difuz', cizgi: true }, { m: 'kontr', t: 50, ek: '50 mm hava boşluğu' }, { m: 'osb', t: 24 }, { m: 'keçe', cizgi: true, ek: 'yapışmaz ayırıcı örtü' }, { m: 'sac', t: 2, ek: '0,7 mm sac, çift kenet' }] });
    Z.r(L0, mh - p.yal - 10, (0 - L0) + 40, p.yal, 'tasyunu', { et: [L0 + 260, mh - p.yal / 2], ek: p.yal + ' mm, mertek arası' });
    Z.c([[L0, -12], [40, -12]], 'buhar', { et: [L0 + 420, -12] }); Z.r(L0, -25, (40 - L0), 12.5, 'alcipan', { tara: false, et: [L0 + 560, -18], ek: '12,5 mm' });
    /* saçak ucu: alın tahtası, damlalık, oluk, sofit, havalandırma */
    Z.r(L1 - 25, -60, 25, mh + 60 + 50, 'ahsap', { et: [L1 - 12, -30], ek: 'alın tahtası' });
    Z.c([[L1 - 60, k[5] + 2], [L1 + 18, k[5] + 2], [L1 + 18, k[5] - 70], [L1 + 34, k[5] - 86]], 'sac', { et: [L1 + 18, k[5] - 40], ek: 'damlalık sacı' });
    Z.pop();
    var ex = -190 + L1 * c, ey = -L1 * Math.sin(a * RAD);
    Z.yay(ex + 60, ey - 120, 60, 180, 360, 'sac'); Z.l(ex, ey - 120, ex + 120, ey - 120, 'DT-METAL'); Z.et([ex + 60, ey - 180], 'Yarım yuvarlak dere (oluk) + askı', '');
    var sy = ey - 70; Z.r(88, sy - 18, ex - 88 - 25, 18, 'ahsap', { tara: false, et: [(88 + ex) / 2, sy - 9], ek: 'sofit kaplaması' });
    Z.c([[100, sy + 6], [140, sy + 6]], 'izgara', { et: [120, sy + 6] });
    Z.not('Hava saçaktaki ızgaradan girer, kontrlata boşluğu boyunca mahyaya çıkar: kaplama altında yoğuşma ve yaz ısınması önlenir.');
    Z.not('Sac kaplama ısıl genleşir: kenet tutucular "kayar" olmalı; sabit tutucu bölgesi üretici kılavuzuna göre seçilir.');
    Z.not('Isı yalıtımı duvardaki mantolamayla kesintisiz birleşmeli (hatıl önü ısı köprüsü).');
  } });

tanim({ id: 'teras-parapet', aile: 'cati', ad: 'Teras çatı · parapet birleşimi (sıcak çatı)', olcek: 10, anahtar: ['teras', 'düz çatı', 'parapet', 'harpuşta', 'bitümlü'],
  param: { yal: ['XPS / taş yünü (mm)', 100, 50, 250], parapet: ['Parapet yüksekliği (mm)', 600, 300, 1200] },
  std: ['TS 825', 'Su yalıtımı parapete en az 15 cm (tercihen 30 cm) yükseltilir'],
  ciz: function (Z, p) {
    var H = p.parapet, Ls = -1400;
    var k = Z.yigin({ x: 0, y: 0, u0: Ls, u1: 0, etU: Ls + 150, etAdim: 130, kat: [
      { m: 'betonarme', t: 150, ek: 'döşeme 15 cm' }, { m: 'sap', t: 60, ek: 'eğim betonu ≥ %2' }, { m: 'buhar', cizgi: true },
      { m: 'tasyunu', t: p.yal, ek: p.yal + ' mm, basınca dayanıklı' }, { m: 'su', t: 8, ek: '2 kat, bindirmeli' }, { m: 'keçe', cizgi: true }, { m: 'cakil', t: 50, ek: '5 cm, 16/32' }] });
    var top = k[k.length - 1];
    Z.r(0, 0, 200, 150 + 60 + H, 'betonarme', { et: [100, 150 + H / 2], ek: 'parapet' });
    Z.r(200, -300, 80, 150 + 60 + H + 300, 'eps', { et: [240, H / 2], ek: 'mantolama' });
    var su0 = k[4], suH = top + 300;
    Z.p([[-8, su0], [0, su0], [0, suH], [-8, suH]], 'su', { et: [-4, (su0 + suH) / 2], ek: 'parapete ≥ 30 cm yükseltilir' });
    Z.r(-30, k[3], 30, top - k[3] - 10, 'tasyunu', { tara: false, et: [-15, k[3] + 40], ek: 'pah / köşe takozu' });
    Z.c([[-8, suH], [-40, suH], [-40, suH - 60]], 'sac', { et: [-40, suH - 30], ek: 'bitiş profili + mastik' });
    var tp = 150 + 60 + H;
    Z.c([[-60, tp - 50], [-40, tp - 30], [-40, tp + 20], [310, tp + 40], [310, tp - 20], [325, tp - 40]], 'sac', { et: [130, tp + 32], ek: 'harpuşta: içe eğimli, iki yanda damlalık' });
    Z.r(-10, tp, 300, 20, 'ahsap', { tara: false, et: [60, tp + 10], ek: 'emprenyeli altlık' });
    Z.olc(0, tp + 60, 200, tp + 60, 8); Z.olc(-60, top, -60, suH, -10);
    Z.not('Parapet dibindeki köşe takozu membranın 90° kırılıp çatlamasını önler.');
    Z.not('Harpuşta çatıya doğru eğimlidir: parapet üstündeki su cepheyi kirletmez.');
  } });

tanim({ id: 'yesil-cati', aile: 'cati', ad: 'Yeşil çatı · parapet ve drenaj', olcek: 10, anahtar: ['yeşil çatı', 'bitkili', 'ekstansif', 'intensif', 'çatı bahçesi'],
  param: { toprak: ['Bitkisel toprak (mm)', 150, 80, 600], yal: ['Isı yalıtımı (mm)', 120, 60, 250] },
  std: ['FLL yeşil çatı kılavuzu (genel ilke)', 'Parapet dibinde ≥ 50 cm bitkisiz çakıl şeridi'],
  ciz: function (Z, p) {
    var Ls = -1600, k = Z.yigin({ u0: Ls, u1: 0, etU: Ls + 120, etAdim: 120, kat: [
      { m: 'betonarme', t: 180 }, { m: 'sap', t: 60, ek: 'eğim ≥ %2' }, { m: 'buhar', cizgi: true }, { m: 'xps', t: p.yal }, { m: 'su', t: 8 }, { m: 'kok', t: 3 },
      { m: 'drenaj', t: 25 }, { m: 'filtre', cizgi: true }] });
    var b = k[k.length - 1];
    Z.r(Ls, b, Ls * -1 - 500, p.toprak, 'bitki', { et: [Ls + 700, b + p.toprak / 2], ek: p.toprak + ' mm' });
    Z.r(-500, b, 500, Math.min(p.toprak, 80), 'cakil', { et: [-250, b + 30], ek: 'bitkisiz şerit ≥ 50 cm' });
    Z.c([[-500, b], [-500, b + p.toprak]], 'profil', { et: [-500, b + p.toprak - 20], ek: 'ayırıcı profil (delikli)' });
    Z.r(0, 0, 200, 180 + 60 + p.yal + 700, 'betonarme', { ek: 'parapet' });
    Z.p([[-8, k[4]], [0, k[4]], [0, b + p.toprak + 150], [-8, b + p.toprak + 150]], 'su', { et: [-4, b + p.toprak + 60], ek: 'toprak üstüne ≥ 15 cm' });
    Z.r(-300, b - 10, 160, 10, 'izgara', { tara: false, et: [-220, b - 5], ek: 'kontrol bacalı çatı süzgeci' });
    Z.not('Kök tutucu, su yalıtımını bitki köklerinden korur; bitümlü membran tek başına yeterli değildir.');
    Z.not('Parapet dibindeki çakıl şeridi bakım yolu ve yangın şeridi olur, süzgeci erişilebilir tutar.');
  } });

tanim({ id: 'kiremit-sacak', aile: 'cati', ad: 'Kiremit çatı · havalandırmalı saçak', olcek: 10, anahtar: ['kiremit', 'marsilya', 'eğimli çatı', 'lata'],
  param: { egim: ['Eğim (°)', 30, 15, 50], yal: ['Isı yalıtımı (mm)', 140, 80, 260] },
  std: ['TS 825', 'Kiremit üreticisinin minimum eğim ve lata aralığı tablosu'],
  ciz: function (Z, p) {
    var a = p.egim, mh = Math.max(160, p.yal + 30), L0 = -800, L1 = 900;
    Z.r(-190, -700, 190, 450, 'tugla'); Z.r(-190, -250, 190, 250, 'betonarme', { et: [-100, -125], ek: 'hatıl' }); Z.r(0, -700, 80, 700, 'eps');
    Z.tr(-190, 0, -a);
    var k = Z.yigin({ u0: L0, u1: L1, etU: L0 + 150, etAdim: 130, kat: [{ m: 'ahsap', t: mh, tara: false, ek: 'mertek' }, { m: 'osb', t: 18 }, { m: 'difuz', cizgi: true }, { m: 'kontr', t: 40 }] });
    Z.r(L0, mh - p.yal - 10, -L0 + 30, p.yal, 'tasyunu', { et: [L0 + 300, mh - p.yal / 2], ek: p.yal + ' mm' });
    var lt = k[4];
    for (var u = L0 + 40, i = 0; u < L1 - 60; u += 330, i++) { Z.r(u, lt, 50, 30, 'ahsap', { ds: .5, et: i === 1 ? [u + 25, lt + 15] : null, ek: 'kiremit latası 30×50' });
      Z.p([[u - 10, lt + 30], [u + 380, lt + 30], [u + 380, lt + 48], [u - 10, lt + 78]], 'seramik', { tara: false, k: 'DT-KAPLAMA', et: i === 2 ? [u + 180, lt + 50] : null, ek: 'kiremit (bindirmeli)' }); }
    Z.r(L1 - 25, -40, 25, mh + 70, 'ahsap', { et: [L1 - 12, 0], ek: 'alın tahtası' });
    Z.c([[L1 - 200, lt + 2], [L1 + 10, lt + 2], [L1 + 30, lt - 40]], 'sac', { et: [L1 + 10, lt - 10], ek: 'saçak sacı: örtü suyu oluğa iner' });
    Z.c([[L1 - 120, lt + 5], [L1 - 120, lt + 30]], 'izgara', { et: [L1 - 120, lt + 18], ek: 'kuş ızgarası / havalandırma tarağı' });
    Z.pop();
    Z.not('Kiremit tek başına su yalıtımı değildir: altındaki difüzyona açık örtü rüzgârla giren suyu tutar.');
    Z.not('Hava saçaktan girip mahyadan çıkar; kontrlata ve lata bu yolu açık bırakır.');
  } });

/* ===== CEPHE ===== */
tanim({ id: 'havalandirmali-cephe', aile: 'cephe', ad: 'Havalandırmalı cephe · kompozit panel, döşeme önü', olcek: 5, anahtar: ['havalandırmalı cephe', 'kompozit', 'giydirme kompozit', 'alt konstrüksiyon', 'rainscreen'],
  param: { yal: ['Taş yünü (mm)', 80, 40, 200], bosluk: ['Hava boşluğu (mm)', 40, 20, 100] },
  std: ['Binaların Yangından Korunması Hakkında Yönetmelik (dış cephe, kat hizası)', 'TS 825', 'Panel üreticisinin taşıyıcı ve derz kılavuzu'],
  ciz: function (Z, p) {
    var y0 = 0, x = 0;
    Z.r(-200, -700, 200, 520, 'gazbeton', { et: [-100, -450] }); Z.r(-200, -180, 200, 200, 'betonarme', { et: [-100, -80], ek: 'döşeme alnı' }); Z.r(-200, 20, 200, 600, 'gazbeton');
    Z.r(-240, 20, 40, 40, 'parke', { tara: false });
    Z.r(0, -700, p.yal, 1320, 'tasyunu', { et: [p.yal / 2, 300], ek: p.yal + ' mm, dübelli' });
    var gx = p.yal + p.bosluk;
    Z.r(-10, -110, 120 + p.yal, 8, 'celik', { et: [60, -106], ek: 'konsol + ısı kesici ped' });
    Z.r(gx - 4, -700, 4, 1320, 'al', { tara: false, et: [gx - 2, 450], ek: 'T dikme profili' });
    Z.p([[gx, -700], [gx + 4, -700], [gx + 4, -15], [gx, -15]], 'kompozit', { et: [gx + 2, -400], ek: '4 mm' });
    Z.p([[gx, -5], [gx + 4, -5], [gx + 4, 620], [gx, 620]], 'kompozit');
    Z.r(p.yal, -130, p.bosluk, 30, 'yangin', { et: [p.yal + p.bosluk / 2, -115], ek: 'kat hizası bariyeri (hava geçişini kesmeyen tip)' });
    Z.et([p.yal + p.bosluk / 2, 200], 'Hava boşluğu', p.bosluk + ' mm (alttan girer üstten çıkar)');
    Z.et([gx + 2, -10], 'Açık derz', '10 mm');
    Z.olc(0, 650, gx + 4, 650, 6);
    Z.not('Boşluk hava taşır: nem dışarı atılır, kaplama güneşte ısınsa da yalıtım kuru kalır.');
    Z.not('Kat hizasında yangın bariyeri alevin boşluktan bacaya dönüp üst kata çıkmasını keser.');
    Z.not('Konsol ile duvar arasındaki ped ısı köprüsünü azaltır.');
  } });

tanim({ id: 'mantolama-subasman', aile: 'cephe', ad: 'Mantolama (ETICS) · subasman ve toprak birleşimi', olcek: 5, anahtar: ['mantolama', 'etics', 'subasman', 'kaide profili', 'dış cephe yalıtım'],
  param: { yal: ['Mantolama (mm)', 60, 30, 200], xps: ['Perimetre XPS (mm)', 60, 30, 150] },
  std: ['TS EN 13499 / 13500 (ETICS)', 'TS 825'],
  ciz: function (Z, p) {
    Z.r(-200, 0, 200, 800, 'gazbeton', { et: [-100, 500] }); Z.r(-250, -600, 250, 600, 'betonarme', { et: [-150, -300], ek: 'temel / perde' });
    Z.r(0, 300, p.yal, 500, 'eps', { et: [p.yal / 2, 600], ek: p.yal + ' mm' }); Z.r(p.yal, 300, 6, 500, 'siva', { tara: false, et: [p.yal + 3, 700], ek: 'file donatılı sıva' });
    Z.c([[0, 300], [p.yal + 10, 300], [p.yal + 10, 312]], 'al', { et: [p.yal, 300], ek: 'kaide (başlangıç) profili, damlalıklı' });
    Z.p([[0, -600], [8, -600], [8, 300], [0, 300]], 'su', { et: [4, -200], ek: 'bitümlü, toprak üstüne 30 cm' });
    Z.r(8, -600, p.xps, 880, 'xps', { et: [8 + p.xps / 2, -350], ek: p.xps + ' mm perimetre' });
    Z.r(8 + p.xps, -600, 15, 880, 'drenaj', { tara: false });
    Z.r(8 + p.xps + 15, -600, 900, 600, 'toprak'); Z.r(8 + p.xps + 15, -30, 400, 30, 'cakil', { et: [p.xps + 200, -15], ek: 'çakıl şerit (sıçrama)' });
    Z.olc(0, 0, 0, 300, -8);
    Z.not('Toprağa yakın bölgede su emmeyen XPS kullanılır; EPS/taş yünü sıçrama suyuna karşı en az 30 cm yukarıda başlar.');
  } });

tanim({ id: 'giydirme-dikme', aile: 'cephe', ad: 'Giydirme cephe · dikme yatay kesiti (kapak profilli)', olcek: 2, anahtar: ['giydirme cephe', 'dikme', 'kayıt', 'curtain wall', 'kapaklı', 'silikon cephe'],
  param: { derinlik: ['Dikme derinliği (mm)', 150, 80, 250], cam: ['Cam paketi (mm)', 28, 24, 44] },
  std: ['TS EN 13830 (giydirme cepheler)', 'Sistem üreticisinin statik tablosu'],
  ciz: function (Z, p) {
    var d = p.derinlik, cam = p.cam;
    Z.p([[-25, 0], [25, 0], [25, d], [-25, d]], 'al', { et: [0, d / 2], ek: '50×' + d + ' alüminyum dikme' });
    Z.c([[-22, 3], [22, 3], [22, d - 3], [-22, d - 3]], 'al', { kapali: true });
    Z.r(-6, -12, 12, 12, 'conta', { tara: false, et: [0, -6], ek: 'ısı kesici (poliamid / izolatör)' });
    [-1, 1].forEach(function (s) {
      var x0 = s * 27; Z.r(s > 0 ? x0 : x0 - 400, -12 - cam, 400, 6, 'cam', { tara: false }); Z.r(s > 0 ? x0 : x0 - 400, -12 - 6, 400, 6, 'cam', { tara: false });
      Z.r(s > 0 ? x0 : x0 - 4, -12 - cam + 6, 4, cam - 12, 'conta', { tara: false });
      Z.r(s > 0 ? 25 : -31, -12, 6, 6, 'conta', { tara: false });
    });
    Z.et([150, -12 - cam / 2], 'cam', cam + ' mm (6-' + (cam - 12) + '-6)');
    Z.r(-25, -12 - cam - 14, 50, 14, 'al', { et: [0, -12 - cam - 7], ek: 'baskı profili' });
    Z.r(-28, -12 - cam - 34, 56, 20, 'al', { tara: false, et: [0, -12 - cam - 26], ek: 'kapak profili (dış)' });
    Z.et([30, -9], 'EPDM conta (iç ve dış)', '');
    Z.olc(-25, d + 20, 25, d + 20, 6); Z.olc(-200, -12, -200, -12 - cam, -8);
    Z.not('Isı kesici, dış alüminyum (soğuk) ile iç dikmeyi ayırır: yoğuşma ve ısı kaybı azalır.');
    Z.not('Kayıtlardaki su, dikmenin drenaj kanalından aşağı ve dışarı yönlendirilir (basınç dengeli sistem).');
  } });

tanim({ id: 'giydirme-doseme', aile: 'cephe', ad: 'Giydirme cephe · döşeme önü yangın bariyeri (düşey kesit)', olcek: 5, anahtar: ['yangın bariyeri', 'döşeme önü', 'spandrel', 'kat arası', 'giydirme döşeme'],
  param: { bosluk: ['Döşeme-cephe arası (mm)', 150, 50, 300] },
  std: ['Binaların Yangından Korunması Hakkında Yönetmelik (cephe ve kat arası yangın ayrımı)', 'TS EN 1364-4 (cephe birleşim yangın testi)'],
  ciz: function (Z, p) {
    var b = p.bosluk, cx = b;
    Z.r(-600, -250, 600, 250, 'betonarme', { et: [-300, -125], ek: 'döşeme 25 cm' }); Z.r(-600, 0, 600, 70, 'sap', { tara: false }); Z.r(-600, 70, 600, 15, 'parke', { tara: false });
    Z.r(cx, -900, 50, 1600, 'al', { tara: false, et: [cx + 25, -650], ek: 'dikme (arkadan görünüş)' });
    Z.r(cx + 50, -900, 28, 520, 'cam', { tara: false, et: [cx + 64, -700], ek: 'ısıcam' }); Z.r(cx + 50, 300, 28, 400, 'cam', { tara: false });
    Z.r(cx + 50, -380, 10, 680, 'sac', { et: [cx + 55, -100], ek: 'opak spandrel (sac panel)' });
    Z.r(cx - 120, -380, 120, 680, 'tasyunu', { et: [cx - 60, 200], ek: 'spandrel yalıtımı' });
    Z.p([[0, -250], [b - 120, -250], [b - 120, 0], [0, 0]], 'yangin', { et: [(b - 120) / 2, -125], ek: 'sıkıştırılmış taş yünü' });
    Z.c([[0, -255], [b - 120, -255]], 'sac', { et: [(b - 120) / 2 + 20, -255], ek: 'çelik sac tutucu (Z profil)' });
    Z.r(0, -8, b - 120, 8, 'conta', { tara: false, et: [10, -4], ek: 'duman sızdırmaz mastik' });
    Z.r(-60, -320, 60, 70, 'celik', { et: [-30, -285], ek: 'ankraj konsolu' });
    Z.olc(0, 120, b, 120, 6);
    Z.not('Cam ile döşeme arasındaki boşluk bacaya dönüşür: bariyer hem alev hem duman için sürekli olmalı.');
    Z.not('Spandrel bölgesi (opak bant) üst kattaki camın alevle aynı anda kırılmasını geciktirir.');
  } });

tanim({ id: 'ssg-silikon', aile: 'cephe', ad: 'Tam silikon (SSG) giydirme cephe · dikme yatay kesiti', olcek: 2, anahtar: ['ssg', 'yapısal silikon', 'tam silikon', 'silikon cephe', 'structural glazing'],
  param: { cam: ['Cam paketi (mm)', 32, 28, 48] },
  std: ['TS EN 13022 (yapısal silikonla cam uygulamaları)', 'TS EN 13830', 'Üretici statik ve silikon boyut hesabı'],
  ciz: function (Z, p) {
    var c = p.cam;
    Z.p([[-25, 0], [25, 0], [25, 160], [-25, 160]], 'al', { et: [0, 80], ek: 'taşıyıcı dikme' }); Z.c([[-22, 3], [22, 3], [22, 157], [-22, 157]], 'al', { kapali: true });
    Z.r(-30, -22, 60, 22, 'al', { tara: false, et: [0, -11], ek: 'cam taşıyıcı çerçeve (adaptör)' });
    [-1, 1].forEach(function (s) { var x0 = s > 0 ? 9 : -409; Z.r(x0, -22 - c, 400, 8, 'cam', { tara: false }); Z.r(x0, -22 - 8, 400, 8, 'cam', { tara: false }); Z.r(s > 0 ? 9 : -15, -22 - c + 8, 6, c - 16, 'conta', { tara: false });
      Z.r(s > 0 ? 12 : -24, -22 - 6, 12, 6, 'conta', { tara: false }); });
    Z.et([18, -25], 'Yapısal silikon (bite × kalınlık hesapla)', ''); Z.et([-12, -22 - c + 8 + (c - 16) / 2], 'İkincil silikon (ısıcam kenar)', '');
    Z.r(-9, -22 - c, 18, c, 'conta', { tara: false, et: [0, -22 - c / 2], ek: 'derz: hava sızdırmaz silikon + fitil' });
    Z.c([[-8, -22 - c - 2], [8, -22 - c - 2]], 'al', { et: [0, -22 - c - 2], ek: 'mekanik emniyet tutucusu (ara ara)' });
    Z.et([200, -22 - c / 2], 'cam', c + ' mm ısıcam, dış cam ısıl işlemli');
    Z.olc(-409, -22 - c - 40, 409, -22 - c - 40, -6);
    Z.not('Dıştan kapak görünmez: cam taşıyıcıya yalnız yapısal silikonla bağlıdır; silikonun genişliği rüzgâr yüküne göre hesaplanır.');
    Z.not('Yapısal silikon yapışması için yüzey hazırlığı ve fabrikada uygulama kalite için önemlidir; bazı ülkelerde mekanik emniyet tutucusu zorunludur.');
  } });

tanim({ id: 'unitized-panel', aile: 'cephe', ad: 'Panel (unitized) giydirme cephe · panel birleşimi yatay kesiti', olcek: 2, anahtar: ['unitized', 'panel sistem', 'panel cephe', 'erkek dişi', 'yüksek bina cephe'],
  param: { derinlik: ['Profil derinliği (mm)', 180, 120, 260] },
  std: ['TS EN 13830', 'Üretici sistem kataloğu (birleşim toleransı, drenaj)'],
  ciz: function (Z, p) {
    var d = p.derinlik;
    Z.p([[-34, 0], [-2, 0], [-2, d], [-34, d]], 'al', { et: [-18, d * .6], ek: 'dişi dikme (sol panel)' }); Z.p([[2, 0], [34, 0], [34, d], [2, d]], 'al', { et: [18, d * .4], ek: 'erkek dikme (sağ panel)' });
    Z.r(-2, 20, 4, d - 40, 'conta', { tara: false, et: [0, d / 2], ek: 'birleşim contaları (hava ve su, kademeli)' });
    Z.r(-6, d - 18, 12, 10, 'conta', { tara: false, et: [0, d - 13], ek: 'iç hava contası' });
    [-1, 1].forEach(function (s) { var x0 = s > 0 ? 34 : -434; Z.r(x0, -36, 400, 8, 'cam', { tara: false }); Z.r(x0, -12, 400, 8, 'cam', { tara: false }); Z.r(s > 0 ? 34 : -40, -40, 6, 40, 'conta', { tara: false }); });
    Z.et([220, -24], 'cam', 'ısıcam, fabrikada takılır');
    Z.r(-6, -44, 12, 10, 'kasa', { tara: false, et: [0, -39], ek: 'dış kapak / derz profili' });
    Z.not('Paneller fabrikada camıyla birleşir; şantiyede vinçle asılır ve komşusuna erkek-dişi geçer.');
    Z.not('Birleşim, kat hareketini ve ısıl genleşmeyi karşılar; su kademeli contalardan dış drenaj kanalına yönlenir.');
  } });

tanim({ id: 'spider-cam', aile: 'cephe', ad: 'Nokta tutuculu (spider) cam cephe · bağlantı kesiti', olcek: 5, anahtar: ['spider', 'nokta tutuculu', 'örümcek', 'cam fin', 'kablo cephe', 'lobi camı', 'atrium'],
  param: { cam: ['Lamine cam (mm)', 25, 17, 33] },
  std: ['TS EN 14449 (lamine cam)', 'TS EN 12150 (temperli)', 'Statik hesap: cam, tutucu ve taşıyıcı'],
  ciz: function (Z, p) {
    var c = p.cam;
    Z.r(-500, 0, 485, c, 'cam', { tara: false, et: [-250, c / 2], ek: c + ' mm lamine temperli' }); Z.r(15, 0, 485, c, 'cam', { tara: false });
    Z.r(-15, 0, 30, c, 'conta', { tara: false, et: [0, c / 2], ek: 'silikon derz' });
    [-1, 1].forEach(function (s) { Z.daire(s * 60, c / 2, 14, 'al'); Z.r(s * 60 - 8, -60, 16, 60, 'celik', { tara: false }); });
    Z.et([60, c / 2], 'Mafsallı nokta tutucu (havşa başlı, cam delikli)', '');
    Z.p([[-50, -60], [50, -60], [20, -200], [-20, -200]], 'celik', { et: [0, -130], ek: 'örümcek kol (4 kollu tutucu)' });
    Z.r(-10, -500, 20, 300, 'cam', { tara: false, et: [0, -350], ek: 'cam kanat (fin) ya da çelik/kablo taşıyıcı' });
    Z.not('Cam delinerek mafsallı tutucuya asılır: mafsal camda eğilme gerilmesini azaltır.');
    Z.not('Kırılınca yerinde kalması için lamine-temperli cam şarttır; hesap cam üreticisi ve statikçiyle yapılır.');
  } });

tanim({ id: 'cift-kabuk', aile: 'cephe', ad: 'Çift kabuk cephe · kat yüksekliği düşey şema', olcek: 20, anahtar: ['çift kabuk', 'double skin', 'ikinci cilt', 'havalandırılan cephe boşluğu'],
  param: { bosluk: ['Kabuklar arası (mm)', 800, 300, 1500], kat: ['Kat yüksekliği (mm)', 3600, 3000, 4500] },
  std: ['Binaların Yangından Korunması Hakkında Yönetmelik (boşluk kat kat bölünür)', 'TS 825'],
  ciz: function (Z, p) {
    var b = p.bosluk, H = p.kat;
    for (var k = 0; k < 2; k++) { var y = k * H; Z.r(-1200, y, 1200, 250, 'betonarme', { et: k ? null : [-600, y + 125], ek: 'döşeme' }); Z.r(-30, y + 250, 30, H - 250, 'cam', { tara: false, et: k ? null : [-15, y + 1500], ek: 'iç kabuk (ısıcam, açılır)' });
      Z.r(b, y, 25, H, 'cam', { tara: false, et: k ? null : [b + 12, y + 1800], ek: 'dış kabuk (tek cam, lamine)' });
      Z.r(0, y + 230, b, 20, 'izgara', { tara: false, et: k ? null : [b / 2, y + 240], ek: 'ızgaralı bakım platformu' });
      Z.r(b - 40, y + 300, 40, 120, 'izgara', { tara: false, et: k ? null : [b - 20, y + 360], ek: 'alt hava girişi (ayarlı)' }); Z.r(b - 40, y + H - 420, 40, 120, 'izgara', { tara: false, et: k ? null : [b - 20, y + H - 360], ek: 'üst hava çıkışı' });
      Z.c([[b * .5, y + 600], [b * .5, y + H - 600]], 'sac', { et: k ? null : [b * .5, y + H / 2], ek: 'boşlukta güneş kırıcı jaluzi' }); }
    Z.olc(0, 2 * H + 150, b, 2 * H + 150, 6);
    Z.not('Güneş kırıcı boşlukta olduğu için rüzgârdan korunur, ısıyı boşlukta bırakır; boşluk hava girişi-çıkışıyla havalandırılır.');
    Z.not('Boşluk kat kat bölünmezse yangın ve duman yukarı taşınır: her katta yatay bölme ya da koridor tipi bölme gerekir.');
  } });

/* ===== DOĞRAMA VE KAPI ===== */
tanim({ id: 'pencere-denizlik', aile: 'dograma', ad: 'Pencere · denizlik birleşimi (mantolamalı duvar)', olcek: 5, anahtar: ['denizlik', 'pencere alt', 'pencere detayı', 'doğrama', 'pencere-duvar'],
  param: { yal: ['Mantolama (mm)', 60, 30, 200], cikinti: ['Denizlik çıkıntısı (mm)', 40, 30, 60] },
  std: ['TS 825', 'RAL montaj ilkesi: içte buhar kesici bant, dışta difüzyona açık bant'],
  ciz: function (Z, p) {
    Z.r(-200, -600, 200, 600, 'tugla', { et: [-100, -350] }); Z.r(-220, -600, 20, 600, 'siva', { tara: false }); Z.r(0, -600, p.yal, 600, 'eps', { et: [p.yal / 2, -300] });
    var kx = -70;
    Z.p([[kx, 20], [kx + 70, 20], [kx + 70, 90], [kx, 90]], 'kasa', { et: [kx + 35, 55], ek: 'alt kasa 70 mm' });
    Z.r(kx + 10, 90, 50, 300, 'cam', { tara: false, et: [kx + 35, 250], ek: 'kanat + ısıcam' });
    Z.r(kx, 0, 70, 20, 'kopuk', { et: [kx + 35, 10], ek: 'montaj köpüğü' });
    Z.c([[kx, 0], [kx, 20]], 'bant', { et: [kx, 10], ek: 'iç: buhar kesici bant' }); Z.c([[kx + 70, 0], [kx + 70, 22]], 'bant', { et: [kx + 70, 18], ek: 'dış: difüzyona açık bant' });
    Z.p([[-240, 0], [kx, 0], [kx, 25], [-240, 25]], 'mermer', { et: [-160, 12], ek: 'iç denizlik' });
    var ux = p.yal + p.cikinti;
    Z.c([[kx + 70, 20], [kx + 90, 20], [ux, -10], [ux, -40], [ux - 6, -40]], 'al', { et: [ux - 30, 0], ek: 'dış denizlik: ≥ %5 eğim, ' + p.cikinti + ' mm taşma, damlalık' });
    Z.c([[kx + 72, 0], [ux - 20, -14]], 'kopuk', { et: [p.yal / 2, -8], ek: 'altında yalıtım kaması' });
    Z.olc(p.yal, -80, ux, -80, -6);
    Z.not('Kasa yalıtım düzlemine yakın konursa ısı köprüsü azalır.');
    Z.not('Damlalık suyu duvardan uzağa düşürür; uçlarda yan kapama başlığı sızmayı önler.');
  } });

tanim({ id: 'pencere-lento', aile: 'dograma', ad: 'Pencere · lento (üst) birleşimi', olcek: 5, anahtar: ['lento', 'pencere üst', 'panjur', 'kepenk kutusu'],
  param: { yal: ['Mantolama (mm)', 60, 30, 200] },
  std: ['TS 825'],
  ciz: function (Z, p) {
    Z.r(-200, 0, 200, 250, 'betonarme', { et: [-100, 125], ek: 'lento / kiriş' }); Z.r(-200, 250, 200, 400, 'tugla');
    Z.r(0, -40, p.yal, 690, 'eps', { et: [p.yal / 2, 400] }); Z.r(-220, 0, 20, 650, 'siva', { tara: false });
    var kx = -70; Z.r(kx, -90, 70, 70, 'kasa', { et: [kx + 35, -55], ek: 'üst kasa' }); Z.r(kx + 10, -400, 50, 310, 'cam', { tara: false });
    Z.r(kx, -20, 70, 20, 'kopuk', { et: [kx + 35, -10] });
    Z.r(0, -40, p.yal, 40, 'eps', { tara: false, et: [p.yal / 2, -20], ek: 'pervaz dönüşü ≥ 20 mm (ısı köprüsü)' });
    Z.c([[-5, -42], [p.yal + 10, -42], [p.yal + 10, -30]], 'al', { et: [p.yal, -42], ek: 'damlalıklı köşe profili' });
    Z.not('Mantolama lento altına (pervaz) döndürülmezse betonarme lento ısı köprüsü olur, içte küf yapar.');
  } });

tanim({ id: 'doner-kapi', aile: 'dograma', ad: 'Döner kapı · plan (kanat, kaçış kapısı, ölçüler)', olcek: 20, anahtar: ['döner kapı', 'dormakaba', 'revolving', 'turnike kapı', 'giriş kapısı'],
  param: { cap: ['İç çap (mm)', 2400, 1800, 3800], kanat: ['Kanat sayısı', 3, 3, 4, [3, 4]] },
  std: ['TS EN 16005 (otomatik kapılarda güvenlik)', 'Binaların Yangından Korunması Hakkında Yönetmelik: döner kapı kaçış kapısı sayılmaz, yanına kanatlı kaçış kapısı konur'],
  ciz: function (Z, p) {
    var r = p.cap / 2, n = Math.round(p.kanat), ac = n === 3 ? 60 : 45;
    Z.l(-r - 600, 0, r + 600, 0, 'DT-YARDIMCI', { eksen: true }); Z.l(0, -r - 500, 0, r + 500, 'DT-YARDIMCI', { eksen: true });
    /* gövde: sol ve sağda kavisli cam duvar; giriş (DIŞ, aşağı) ve çıkış (İÇ, yukarı) açıklıkları */
    var th = n === 3 ? 48 : 40;
    Z.yay(0, 0, r + 20, 90 + th, 270 - th, 'cam'); Z.yay(0, 0, r + 60, 90 + th, 270 - th, 'cam');
    Z.yay(0, 0, r + 20, 270 + th, 450 - th, 'cam'); Z.yay(0, 0, r + 60, 270 + th, 450 - th, 'cam');
    Z.et([-(r + 40), 0], 'Gövde cam duvarı (kavisli)', ''); Z.et([r + 40, 0], 'Gövde cam duvarı (kavisli)', '');
    var ag = 90 - th;
    for (var i = 0; i < n; i++) { var a = (90 / n + i * 360 / n) * RAD; Z.l(0, 0, Math.cos(a) * r, Math.sin(a) * r, 'DT-CAM'); Z.l(Math.cos(a) * (r - 30), Math.sin(a) * (r - 30), Math.cos(a) * r, Math.sin(a) * r, 'DT-METAL'); }
    Z.et([Math.cos(90 / n * RAD) * r * .6, Math.sin(90 / n * RAD) * r * .6], 'Kanat (' + n + ' adet) + uçta fırça conta', '');
    Z.daire(0, 0, 60, 'al'); Z.et([0, 0], 'Merkez mil + tahrik', '');
    Z.yay(0, 0, r - 250, 200, 340, 'DT-YARDIMCI'); Z.et([0, -(r - 250)], 'Dönüş yönü (saat tersi)', '');
    /* yan kaçış kapıları */
    [-1, 1].forEach(function (s) { var x0 = s * (r + 200), hx = x0 + s * 1000; Z.r(s > 0 ? x0 : x0 - 1000, -40, 1000, 80, 'cam', { tara: false });
      Z.l(hx, 0, hx, -900, 'DT-CAM'); Z.yay(hx, 0, 900, s > 0 ? 180 : 270, s > 0 ? 270 : 360, 'DT-YARDIMCI'); });
    Z.et([r + 1000, -450], 'Kanatlı kaçış kapısı (panik bar, kaçış yönüne açılır)', '');
    Z.r(-r - 200, -r - 400, 2 * r + 400, 400, 'izgara', { tara: false, et: [0, -r - 200], ek: 'dış paspas ızgarası' });
    Z.olc(-r, r + 160, r, r + 160, 8); Z.olc(-r * Math.cos(ag * RAD), -r - 120, r * Math.cos(ag * RAD), -r - 120, -10); Z.et([0, -r - 60], 'Giriş açıklığı', 'kanat sayısına bağlı');
    Z.yz(0, -r - 600, 'DIŞ', 3.5, { hz: 'o' }); Z.yz(0, r + 520, 'İÇ (lobi)', 3.5, { hz: 'o' });
    Z.not('Döner kapı rüzgâr ve ısı kaybını keser ama kaçış yolu sayılmaz: yanına kanatlı kaçış kapısı ya da acil durumda katlanan (break-out) kanat gerekir.');
    Z.not('Açıklık genişliği kanat sayısına bağlıdır: 3 kanat geniş geçiş, 4 kanat daha iyi hava kilidi.');
    Z.not('Kanat uçlarında sıkışma önleyici sensör ve yavaşlama standart gereğidir (TS EN 16005).');
  } });

tanim({ id: 'surme-kapi', aile: 'dograma', ad: 'Otomatik sürme kapı · plan (sensör ve güvenlik alanları)', olcek: 20, anahtar: ['otomatik kapı', 'sürme kapı', 'fotoselli', 'sensörlü kapı', 'otomatik sürme'],
  param: { gecis: ['Net geçiş (mm)', 1400, 900, 2400] },
  std: ['TS EN 16005', 'Engelsiz erişim: net geçiş ≥ 90 cm, eşik ≤ 2 cm'],
  ciz: function (Z, p) {
    var g = p.gecis, w = g / 2 + 60;
    Z.r(-g / 2 - w - 300, -100, 300, 200, 'betonarme'); Z.r(g / 2 + w, -100, 300, 200, 'betonarme');
    Z.r(-g / 2 - w, 30, w, 40, 'cam', { tara: false, et: [-g / 2 - w / 2, 50], ek: 'sabit kanat' }); Z.r(g / 2, 30, w, 40, 'cam', { tara: false });
    Z.r(-g / 2 - 20, -30, w, 40, 'cam', { tara: false, et: [-g / 4, -10], ek: 'hareketli kanat (açık konumu kesik)' }); Z.r(g / 2 + 20 - w, -30, w, 40, 'cam', { tara: false });
    Z.l(-g / 2 - w, 0, g / 2 + w, 0, 'DT-METAL', { kesik: true }); Z.et([g / 2 + w - 100, 0], 'sistem', 'üst kayıt ve motor (görünmeyen)');
    Z.yay(0, -60, 1500, 200, 340, 'DT-YARDIMCI'); Z.yay(0, 60, 1500, 20, 160, 'DT-YARDIMCI');
    Z.et([0, -1560], 'Radar algılama alanı (yaklaşma)', ''); Z.r(-g / 2, -220, g, 160, 'izgara', { tara: false, et: [0, -140], ek: 'eşikte ışık perdesi / güvenlik sensörü' });
    Z.olc(-g / 2, 300, g / 2, 300, 8);
    Z.not('Güvenlik sensörü kapanan kanadın arasında kimse yokken kapanmasını sağlar; radar yalnız açma içindir.');
    Z.not('Kaçış yolu üzerindeyse elektrik kesilince kanatlar açılmalı ya da kırılarak (break-out) açılabilmelidir.');
  } });

tanim({ id: 'engelsiz-esik', aile: 'dograma', ad: 'Engelsiz kapı eşiği · teras / balkon çıkışı', olcek: 5, anahtar: ['eşik', 'engelsiz', 'balkon kapısı', 'teras kapısı', 'kapı altı'],
  param: { esik: ['Eşik yüksekliği (mm)', 20, 0, 50] },
  std: ['TS 9111 (engelli erişimi)', 'Kapı önünde drenaj kanalı ile eşik ≤ 2 cm'],
  ciz: function (Z, p) {
    Z.r(-900, -200, 900, 200, 'betonarme'); Z.r(-900, 0, 900, 60, 'sap', { tara: false, et: [-600, 30] }); Z.r(-900, 60, 900, 15, 'parke', { tara: false, et: [-400, 68] });
    Z.r(0, -280, 900, 200, 'betonarme', { tara: false }); Z.r(0, -80, 900, 8, 'su', { et: [500, -76], ek: 'iç tarafa ≥ 15 cm yükselir' }); Z.r(0, -72, 900, 52, 'sap', { tara: false, et: [600, -45], ek: 'eğim dışa ≥ %1,5' });
    Z.r(0, -20, 900, 20, 'seramik', { tara: false, et: [700, -10] });
    Z.r(20, -80, 120, 80, 'kanal', { tara: false, et: [80, -40], ek: 'ızgaralı drenaj kanalı' });
    Z.r(-70, 75, 70, 40 + p.esik, 'kasa', { et: [-35, 90], ek: 'alt kasa' }); Z.r(-60, 75 + p.esik + 40, 50, 300, 'cam', { tara: false });
    Z.olc(0, 75, 0, 75 + p.esik, -6);
    Z.not('Kanal kapı önündeki suyu toplar; böylece eşik 2 cm altında kalırken su içeri girmez.');
  } });

tanim({ id: 'pvc-pencere', aile: 'dograma', ad: 'PVC pencere · kasa-kanat kesiti (çok odacıklı)', olcek: 1, anahtar: ['pvc pencere', 'plastik doğrama', 'pvc kasa', 'odacık'],
  param: { derinlik: ['Profil derinliği (mm)', 76, 60, 92], cam: ['Cam paketi (mm)', 24, 20, 48] },
  std: ['TS EN 12608 (PVC pencere profilleri)', 'TS 825'],
  ciz: function (Z, p) {
    var d = p.derinlik, c = p.cam;
    Z.p([[0, 0], [d, 0], [d, 60], [0, 60]], 'kasa', { tara: false, et: [d / 2, 8], ek: 'kasa (' + d + ' mm)' }); for (var i = 1; i < 5; i++) Z.l(i * d / 5, 4, i * d / 5, 56, 'DT-METAL');
    Z.r(18, 14, d - 36, 30, 'celik', { et: [d / 2, 29], ek: 'çelik takviye (odacıkta)' });
    Z.p([[6, 60], [d - 2, 60], [d - 2, 130], [6, 130]], 'kasa', { tara: false, et: [d / 2, 120], ek: 'kanat profili' });
    Z.r((d - c) / 2, 130, c, 400, 'cam', { tara: false, et: [d / 2, 380], ek: c + ' mm ısıcam' });
    Z.r((d - c) / 2 - 6, 128, 6, 20, 'conta', { tara: false }); Z.r((d + c) / 2, 128, 6, 20, 'conta', { tara: false, et: [(d + c) / 2 + 3, 138], ek: 'cam contası + çıta' });
    Z.r(d - 6, 56, 6, 8, 'conta', { tara: false, et: [d - 3, 60], ek: 'dış ve orta conta (çift/üç conta)' });
    Z.c([[d - 10, 2], [d, 2]], 'su', { et: [d - 5, 2], ek: 'drenaj deliği (dışa)' });
    Z.olc(0, -20, d, -20, -6);
    Z.not('Odacık sayısı arttıkça ısı geçişi azalır; büyük ve koyu renkli kanatlarda çelik takviye sehimi önler.');
    Z.not('Kasa altındaki drenaj kanalı içeri sızan suyu dışarı atar; delikler engellenmemelidir.');
  } });

tanim({ id: 'kaldir-sur', aile: 'dograma', ad: 'Kaldır-sür (lift & slide) doğrama · alt eşik kesiti', olcek: 2, anahtar: ['kaldır sür', 'lift slide', 'sürme kapı', 'sürme doğrama', 'hebeschiebe'],
  param: { esik: ['Eşik yüksekliği (mm)', 20, 0, 60] },
  std: ['TS EN 14351-1 (pencere ve dış kapı ürün standardı)', 'TS 9111 (engelsiz erişim)'],
  ciz: function (Z, p) {
    Z.r(-400, -100, 1000, 100, 'betonarme', { tara: false }); Z.r(-400, 0, 400, 60, 'sap', { tara: false }); Z.r(-400, 60, 400, 15, 'parke', { tara: false });
    Z.r(0, 0, 200, 20 + p.esik, 'kasa', { et: [100, 10], ek: 'alt kasa ray profili (ısı yalıtımlı)' });
    Z.r(30, 20 + p.esik, 60, 90, 'kasa', { tara: false, et: [60, 60 + p.esik], ek: 'hareketli kanat (tekerlekli)' }); Z.r(120, 20 + p.esik, 60, 90, 'kasa', { tara: false, et: [150, 60 + p.esik], ek: 'sabit kanat' });
    Z.r(40, 110 + p.esik, 40, 300, 'cam', { tara: false }); Z.r(130, 110 + p.esik, 40, 300, 'cam', { tara: false, et: [150, 300], ek: 'ısıcam' });
    Z.r(200, -20, 400, 20, 'seramik', { tara: false }); Z.r(210, -100, 100, 80, 'kanal', { tara: false, et: [260, -60], ek: 'drenaj kanalı (eşik önü)' });
    Z.c([[200, 0], [200, 20], [215, 20]], 'bant', { et: [205, 12], ek: 'su yalıtımı bitişi + bant' });
    Z.olc(-30, 0, -30, 20 + p.esik, -6);
    Z.not('Kanat kaldırılınca contadan ayrılır ve kolay kayar; indirilince contaya basar: klasik sürmeden çok daha sızdırmazdır.');
    Z.not('Engelsiz geçiş için eşik alçak tutulur; dış tarafta drenaj kanalı suyu toplar.');
  } });

/* ===== ZEMİN · ISLAK HACİM · İÇ ===== */
tanim({ id: 'bodrum-perde', aile: 'zemin', ad: 'Bodrum perdesi · temel birleşimi ve su yalıtımı', olcek: 10, anahtar: ['bodrum', 'perde', 'temel', 'radye', 'su yalıtımı temel', 'drenaj'],
  param: { radye: ['Radye kalınlığı (mm)', 600, 300, 1200], perde: ['Perde kalınlığı (mm)', 300, 200, 500] },
  std: ['TS EN 13967 (su yalıtım levhaları)', 'Yeraltı suyuna göre "beyaz küvet" ya da membran seçilir'],
  ciz: function (Z, p) {
    var rd = p.radye, pd = p.perde;
    Z.r(-1500, -rd - 160, 2300, 100, 'beton', { et: [-1200, -rd - 110], ek: 'grobeton 10 cm' });
    Z.r(-1500, -rd - 60, 2300, 8, 'su', { et: [-1000, -rd - 56], ek: 'temel altı membran' }); Z.r(-1500, -rd - 52, 2300, 50, 'beton', { tara: false, et: [-800, -rd - 27], ek: 'koruma betonu 5 cm' });
    Z.r(-1500, -rd, 1800, rd, 'betonarme', { et: [-900, -rd / 2], ek: 'radye ' + rd + ' mm' });
    Z.r(0, 0, pd, 1500, 'betonarme', { et: [pd / 2, 900], ek: 'perde ' + pd + ' mm' });
    Z.p([[pd, -rd - 60], [pd + 8, -rd - 60], [pd + 8, 1500], [pd, 1500]], 'su', { et: [pd + 4, 400], ek: 'perde membranı, köşede pah ve takviye' });
    Z.r(pd + 8, -rd, 60, rd + 1500, 'xps', { et: [pd + 38, 1100], ek: 'yalıtım + koruma' }); Z.r(pd + 68, -rd, 20, rd + 1500, 'drenaj', { tara: false, et: [pd + 78, 600] });
    Z.r(pd + 88, -rd - 160, 1000, rd + 1660, 'toprak');
    Z.r(pd + 88, -rd - 160, 500, 500, 'cakil', { et: [pd + 340, -rd + 60], ek: 'filtre keçeye sarılı çakıl' }); Z.daire(pd + 330, -rd - 20, 75, 'boru'); Z.et([pd + 330, -rd - 20], 'boru', 'Ø150');
    Z.r(-1500, 0, 1500, 80, 'sap', { tara: false, et: [-1100, 40] });
    Z.not('Membran temel altından perdeye kesintisiz döner; birleşim köşesine pah ve takviye bandı konur.');
    Z.not('Drenaj levhası ve boru suyun yalıtım önünde basınç yapmasını önler.');
  } });

tanim({ id: 'islak-hacim', aile: 'zemin', ad: 'Islak hacim · zemin-duvar birleşimi ve yer süzgeci', olcek: 5, anahtar: ['ıslak hacim', 'banyo', 'duş', 'yer süzgeci', 'süzgeç'],
  param: { yukselt: ['Duvarda yalıtım yüksekliği (mm)', 300, 150, 2100] },
  std: ['TS EN 14891 (sürme su yalıtımı)', 'Duş bölgesinde duvar yalıtımı ≥ 2,0 m'],
  ciz: function (Z, p) {
    Z.r(-1200, -200, 1400, 200, 'betonarme', { et: [-900, -100] }); Z.r(0, 0, 200, 900, 'tugla', { et: [100, 600] });
    Z.p([[-1200, 0], [0, 0], [0, 70], [-1200, 50]], 'sap', { tara: false, et: [-600, 30], ek: 'eğimli şap %1,5 → süzgeç' });
    Z.p([[-1200, 50], [0, 70], [0, 76], [-1200, 56]], 'sursu', { et: [-300, 70] }); Z.p([[-6, 70], [0, 70], [0, 70 + p.yukselt], [-6, 70 + p.yukselt]], 'sursu', { et: [-3, 70 + p.yukselt / 2], ek: p.yukselt + ' mm yükseltilir' });
    Z.r(-60, 66, 60, 12, 'bant', { tara: false, et: [-30, 72], ek: 'köşe bandı' });
    Z.p([[-1200, 56], [0, 76], [0, 90], [-1200, 70]], 'seramik', { et: [-800, 68] }); Z.r(-14, 90, 8, p.yukselt + 200, 'seramik', { tara: false });
    Z.r(-1160, -80, 120, 150, 'kanal', { tara: false, et: [-1100, -20], ek: 'yer süzgeci + yalıtım flanşı' });
    Z.not('Su yalıtımı süzgecin flanşına yapışık ve kesintisiz olmalı; en çok sızıntı süzgeç çevresinden olur.');
  } });

tanim({ id: 'kuru-duvar', aile: 'zemin', ad: 'Kuru duvar (alçı levha bölme) · taban birleşimi', olcek: 2, anahtar: ['alçıpan', 'kuru duvar', 'bölme duvar', 'metal profil duvar', 'drywall'],
  param: { profil: ['Profil genişliği (mm)', 75, 50, 100], levha: ['Levha katı (her yüz)', 2, 1, 2, [1, 2]] },
  std: ['TS EN 520 (alçı levhalar)', 'TS EN 14195 (metal profiller)'],
  ciz: function (Z, p) {
    var b = p.profil, n = Math.round(p.levha), t = 12.5 * n;
    Z.r(-300, -80, 600 + b, 80, 'sap', { tara: false, et: [-200, -40] });
    Z.r(-3, 0, b + 6, 4, 'ses', { tara: false, et: [b / 2, 2] });
    Z.c([[0, 54], [0, 4], [b, 4], [b, 54]], 'profil', { et: [b / 2, 4], ek: 'U taban profili ' + b + ' mm' });
    Z.c([[3, 300], [3, 8], [b - 3, 8], [b - 3, 300]], 'profil', { kesik: true, et: [b - 3, 200], ek: 'C dikme (arkada)' });
    Z.r(3, 8, b - 6, 300, 'tasyunu', { et: [b / 2, 150], ek: 'ses yalıtımı' });
    for (var i = 0; i < n; i++) { Z.r(-12.5 * (i + 1), 10, 12.5, 290, 'alcipan', { et: i === 0 ? [-6, 250] : null, ek: n + ' × 12,5 mm' }); Z.r(b + 12.5 * i, 10, 12.5, 290, 'alcipan'); }
    Z.r(-t - 12, 0, 12, 70, 'ahsap', { tara: false, et: [-t - 6, 35], ek: 'süpürgelik' }); Z.r(-300, 0, 300 - t - 12, 12, 'parke', { tara: false });
    Z.c([[-t, 10], [-t, 0]], 'conta', { et: [-t, 5], ek: 'akustik mastik (alt boşluk)' });
    Z.not('Ses bandı ve alttaki mastik olmadan duvar zeminden ses köprüsü kurar.');
    Z.not('Levhalar zeminden ~10 mm yukarıda biter: şap nemini çekmez.');
  } });

DT.R = R;
DT.bul = function (id) { return R.filter(function (r) { return r.id === id; })[0] || null; };
var AILE = { cati: 'Çatı', cephe: 'Cephe', dograma: 'Doğrama ve kapılar', zemin: 'Zemin · ıslak hacim · iç' };
DT.AILE = AILE;

/* ---------------- üretim: reçete → nesneler (mm), etiket yerleşimi, başlık ---------------- */
var kutu = function (E) { var b = [Infinity, Infinity, -Infinity, -Infinity], it = function (x, y) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
  E.forEach(function (e) { if (e.p) e.p.forEach(function (q) { it(q[0], q[1]); }); else if (e.tip === 'line') { it(e.x1, e.y1); it(e.x2, e.y2); } else if (e.tip === 'circle' || e.tip === 'arc') { it(e.cx - e.r, e.cy - e.r); it(e.cx + e.r, e.cy + e.r); } else if (e.tip === 'text') it(e.x, e.y); else if (e.p1) { it(e.p1[0], e.p1[1]); it(e.p2[0], e.p2[1]); } });
  return b; };
DT.uret = function (id, prm) {
  var r = DT.bul(id); if (!r) throw new Error('Detay yok: ' + id);
  var p = {}; Object.keys(r.param).forEach(function (k) { var d = r.param[k], v = prm && prm[k] != null ? +prm[k] : d[1]; if (!(v === v)) v = d[1]; v = Math.min(d[3], Math.max(d[2], v)); if (d[4] && d[4].indexOf(v) < 0) v = d[1]; p[k] = v; });
  var S = r.olcek, Z = Yap(S); r.ciz(Z, p);
  var E = Z.E, b = kutu(E);
  /* etiketler: sağda sütun, yukarıdan aşağı; tekrar eden malzeme bir kez numaralanır */
  var sira = [], gor = {};
  Z.ET.slice().sort(function (a, c) { return c.p[1] - a.p[1]; }).forEach(function (t) { var key = t.ad + '|' + t.ek; if (gor[key]) return; gor[key] = 1; sira.push(t); });
  var colX = b[2] + 28 * S, n = sira.length, adim = Math.max(5.5 * S, n > 1 ? Math.min(9 * S, (b[3] - b[1]) / (n - 1)) : 0), y = b[3];
  sira.forEach(function (t, i) { var ty = y - i * adim;
    E.push({ tip: 'circle', k: 'DT-ETIKET', cx: t.p[0], cy: t.p[1], r: .7 * S });
    E.push({ tip: 'pline', k: 'DT-ETIKET', p: [t.p, [colX - 8 * S, ty], [colX - 1.5 * S, ty]], kapali: false });
    E.push({ tip: 'text', k: 'DT-ETIKET', x: colX, y: ty - 1.2 * S, h: 2.5 * S, m: (i + 1) + '. ' + t.ad + (t.ek ? ' — ' + t.ek : ''), a: 0 }); });
  var alt = Math.min(b[1], y - (n - 1) * adim) - 12 * S;
  E.push({ tip: 'text', k: 'DT-ETIKET', x: b[0], y: alt, h: 4.5 * S, m: 'DETAY · ' + r.ad.toLocaleUpperCase('tr'), a: 0 });
  E.push({ tip: 'text', k: 'DT-ETIKET', x: b[0], y: alt - 7 * S, h: 2.5 * S, m: 'Ölçek 1:' + S + ' · ' + Object.keys(p).map(function (k) { return r.param[k][0] + ' ' + p[k]; }).join(' · ') + ' · Acadex Acadia tip detayı (öğretim amaçlı)', a: 0 });
  E.push({ tip: 'text', k: 'DT-ETIKET', x: b[0], y: alt - 11 * S, h: 2 * S, m: 'Uygulamada üreticinin onaylı detayı ve yürürlükteki standart esas alınır: ' + r.std.join('; '), a: 0 });
  return { r: r, p: p, E: E, notlar: Z.notlar, etiket: sira, malzeme: Object.keys(Z.kullan) };
};

/* belgeye ekle: birime çevir, katmanları kur, boş yere yerleştir, grupla, yakınlaştır */
DT.ciz = function (id, prm, nokta) {
  var u = DT.uret(id, prm), d = U.d, kb = (C.BIRIM[d.birim] || C.BIRIM.mm).k, E = u.E;
  var b = kutu(E), ox, oy;
  if (nokta) { ox = nokta[0] * kb - b[0]; oy = nokta[1] * kb - b[3]; }
  else { var k = d.v.length ? C.G.kapsam(d) : null; ox = k ? k[2] * kb + 3000 - b[0] : -b[0]; oy = k ? k[3] * kb - b[3] : -b[3]; }
  var cv = function (q) { return [(q[0] + ox) / kb, (q[1] + oy) / kb]; }, ids = [], gid;
  C.islem(d, 'Detay: ' + u.r.ad, function (dd) {
    Object.keys(KAT).forEach(function (k) { if (!C.katman(dd, k)) dd.katman.push({ ad: k, renk: KAT[k][0], tip: 'surekli', kal: KAT[k][1], gorunur: true, kilit: false }); });
    E.forEach(function (e0) { var e = JSON.parse(JSON.stringify(e0));
      if (e.p) e.p = e.p.map(cv); if (e.sinir) e.sinir = e.sinir.map(function (l) { return l.map(cv); });
      if (e.tip === 'line') { var a = cv([e.x1, e.y1]), c = cv([e.x2, e.y2]); e.x1 = a[0]; e.y1 = a[1]; e.x2 = c[0]; e.y2 = c[1]; }
      if (e.cx != null) { var m = cv([e.cx, e.cy]); e.cx = m[0]; e.cy = m[1]; e.r /= kb; }
      if (e.tip === 'text') { var t = cv([e.x, e.y]); e.x = t[0]; e.y = t[1]; e.h /= kb; }
      if (e.tip === 'hatch') e.olcek /= kb;
      ids.push(C.ekle(dd, e).id); });
    if (!dd.gruplar) dd.gruplar = {}; var i = 1; while (dd.gruplar['DETAY-' + i]) i++; gid = 'DETAY-' + i; dd.gruplar[gid] = ids.slice();
  });
  if (A.yenile) A.yenile();
  var bb = C.G.kapsam(d, ids.map(function (id2) { return C.bul(d, id2); }).filter(Boolean)); if (bb) U.yakinlas(bb, 1.1); else U.ciz();
  U.sec = []; if (U.ciz) U.ciz();
  u.ids = ids; u.grup = gid; return u;
};

/* ---------------- doğal dil: "15 derece kenet çatı saçak detayı çiz, 12 cm taş yünü" ---------------- */
var kucuk = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
DT.anla = function (metin) {
  var t = kucuk(metin); if (!/detay|kesit|plan[ıi]? çiz|çiz/.test(t)) return null;
  var en = null, ep = 0;
  R.forEach(function (r) { var puan = 0; r.anahtar.forEach(function (a) { if (t.indexOf(kucuk(a)) >= 0) puan += a.length > 6 ? 3 : 2; }); if (kucuk(r.ad).split(/[ ·,()]+/).some(function (w) { return w.length > 4 && t.indexOf(w) >= 0; })) puan += 1; if (puan > ep) { ep = puan; en = r; } });
  if (!en || ep < 2) return null;
  var prm = {}, sayi = function (re) { var m = re.exec(t); return m ? parseFloat(m[1].replace(',', '.')) : null; };
  var der = sayi(/(\d+(?:[.,]\d+)?)\s*(?:°|derece)/); if (der != null && en.param.egim) prm.egim = der;
  var cm = function (re) { var m = re.exec(t); if (!m) return null; var v = parseFloat(m[1].replace(',', '.')); return /cm/.test(m[2]) ? v * 10 : v; };
  var yal = cm(/(\d+(?:[.,]\d+)?)\s*(cm|mm)\s*(?:taş yünü|xps|eps|yalıtım|mantolama|isı)/); if (yal != null) { if (en.param.yal) prm.yal = yal; }
  var cap = cm(/(?:çap[ıi]?\s*)(\d+(?:[.,]\d+)?)\s*(cm|mm)/) || cm(/(\d+(?:[.,]\d+)?)\s*(cm|mm)\s*çap/); if (cap != null && en.param.cap) prm.cap = cap;
  var kn = sayi(/(\d)\s*kanat/); if (kn != null && en.param.kanat) prm.kanat = kn;
  var gc = cm(/(\d+(?:[.,]\d+)?)\s*(cm|mm)\s*(?:net\s*)?geçiş/); if (gc != null && en.param.gecis) prm.gecis = gc;
  return { id: en.id, prm: prm, puan: ep };
};

/* ---------------- arayüz: kütüphane penceresi ---------------- */
var onizSvg = function (u) {
  var b = kutu(u.E), w = b[2] - b[0] || 1, h = b[3] - b[1] || 1, s = 260 / Math.max(w, h * 1.4);
  var X2 = function (x) { return ((x - b[0]) * s + 4).toFixed(1); }, Y3 = function (y) { return ((b[3] - y) * s + 4).toFixed(1); }, o = '';
  u.E.forEach(function (e) { var r = (KAT[e.k] || ['#ccc'])[0];
    if (e.tip === 'pline') o += '<polyline points="' + e.p.map(function (q) { return X2(q[0]) + ',' + Y3(q[1]); }).join(' ') + (e.kapali ? ' ' + X2(e.p[0][0]) + ',' + Y3(e.p[0][1]) : '') + '" fill="' + (e.kapali && e.k !== 'DT-ETIKET' ? r + '22' : 'none') + '" stroke="' + r + '" stroke-width=".8"/>';
    else if (e.tip === 'line') o += '<line x1="' + X2(e.x1) + '" y1="' + Y3(e.y1) + '" x2="' + X2(e.x2) + '" y2="' + Y3(e.y2) + '" stroke="' + r + '" stroke-width=".6"/>';
    else if (e.tip === 'circle') o += '<circle cx="' + X2(e.cx) + '" cy="' + Y3(e.cy) + '" r="' + Math.max(.6, e.r * s).toFixed(1) + '" fill="none" stroke="' + r + '" stroke-width=".6"/>';
    else if (e.tip === 'arc') { var a1 = e.a1 * RAD, a2 = e.a2 * RAD, x1 = e.cx + e.r * Math.cos(a1), y1 = e.cy + e.r * Math.sin(a1), x2 = e.cx + e.r * Math.cos(a2), y2 = e.cy + e.r * Math.sin(a2), buyuk = ((e.a2 - e.a1 + 360) % 360) > 180 ? 1 : 0;
      o += '<path d="M' + X2(x1) + ' ' + Y3(y1) + ' A' + (e.r * s).toFixed(1) + ' ' + (e.r * s).toFixed(1) + ' 0 ' + buyuk + ' 0 ' + X2(x2) + ' ' + Y3(y2) + '" fill="none" stroke="' + r + '" stroke-width=".6"/>'; } });
  return '<svg viewBox="0 0 ' + (w * s + 8).toFixed(0) + ' ' + (h * s + 8).toFixed(0) + '" class="dt-svg" aria-hidden="true">' + o + '</svg>';
};
DT.onizSvg = onizSvg;
var stil = function () { if (D.getElementById('dt-stil')) return; var s = D.createElement('style'); s.id = 'dt-stil';
  s.textContent = '.dt-k{display:grid;grid-template-columns:220px minmax(0,1fr);gap:14px;min-height:420px}.dt-l{border-right:1px solid var(--line);padding-right:10px;overflow:auto;max-height:62vh}' +
    '.dt-l h5{margin:10px 0 4px;font:700 11px "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}.dt-l button{display:block;width:100%;text-align:left;border:0;background:none;padding:6px 8px;border-radius:7px;font-size:13px}' +
    '.dt-l button[aria-current=true]{background:var(--mavi);color:#fff}.dt-l button:hover:not([aria-current=true]){background:rgba(47,107,255,.12)}' +
    '.dt-o{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:14px}.dt-svgk{background:#1C2029;border-radius:10px;padding:8px;display:grid;place-items:center;min-height:300px}.dt-svg{width:100%;max-height:52vh}' +
    '.dt-f label{display:grid;gap:3px;font-size:12.5px;margin-bottom:8px}.dt-f input,.dt-f select{padding:6px 8px;border:1px solid var(--line);border-radius:7px}.dt-not{font-size:12px;color:var(--muted);line-height:1.45}.dt-not li{margin-bottom:4px}' +
    '@media (max-width:860px){.dt-k,.dt-o{grid-template-columns:1fr}.dt-l{max-height:30vh;border-right:0}}' +
    '.sr-on .dt-k{color:inherit}';
  D.head.appendChild(s); };
DT.pencere = function (id, prm) {
  stil(); var cur = DT.bul(id) || R[0], p = prm || {};
  var ciz = function () {
    var u = DT.uret(cur.id, p);
    A.modal('<h2>Acadia detay kütüphanesi</h2><p class="cd-not">Parametrik tip detaylar: değerleri değiştir, önizle, çizime ekle. Acadia\'ya da yazabilirsin: <i>"20 derece kenet çatı saçak detayı çiz, 16 cm taş yünü"</i>.</p>' +
      '<div class="dt-k"><nav class="dt-l">' + Object.keys(AILE).map(function (a) { return '<h5>' + AILE[a] + '</h5>' + R.filter(function (r) { return r.aile === a; }).map(function (r) { return '<button type="button" data-dt="' + r.id + '" aria-current="' + (r === cur) + '">' + X(r.ad) + '</button>'; }).join(''); }).join('') + '</nav>' +
      '<div class="dt-o"><div class="dt-svgk">' + onizSvg(u) + '</div><div class="dt-f"><b>' + X(cur.ad) + '</b><span class="cd-not">Ölçek 1:' + cur.olcek + '</span>' +
      Object.keys(cur.param).map(function (k) { var d = cur.param[k]; return '<label>' + X(d[0]) + (d[4] ? '<select data-dp="' + k + '">' + d[4].map(function (v) { return '<option' + (v === u.p[k] ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>' : '<input type="number" data-dp="' + k + '" min="' + d[2] + '" max="' + d[3] + '" value="' + u.p[k] + '">') + '</label>'; }).join('') +
      '<div class="cd-row"><button type="button" class="cd-btn pri" data-dt-ciz>Çizime ekle</button><button type="button" class="cd-btn ince" data-dt-ogret>Adım adım öğret</button></div>' +
      '<ul class="dt-not">' + u.notlar.map(function (t) { return '<li>' + X(t) + '</li>'; }).join('') + '</ul><p class="dt-not"><b>Standart / kaynak:</b> ' + X(cur.std.join('; ')) + '</p></div></div></div>' +
      '<div class="cd-row"><button type="button" class="cd-btn" data-kapat>Kapat</button></div>');
    var k = D.querySelector('#cd-modal .cd-mk'); if (!k) return;
    k.onclick = function (e) { var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-dt')) { cur = DT.bul(b.getAttribute('data-dt')); p = {}; ciz(); }
      else if (b.hasAttribute('data-dt-ciz')) { A.kapat(); var r = DT.ciz(cur.id, p); K.logCb('Detay çizildi: ' + cur.ad + ' (' + r.ids.length + ' nesne, grup ' + r.grup + '). Geri al: Ctrl+Z.', 'ok'); }
      else if (b.hasAttribute('data-dt-ogret')) { A.kapat(); DT.ogret(cur.id, p); } };
    k.oninput = function (e) { var t = e.target.closest('[data-dp]'); if (!t) return; p[t.getAttribute('data-dp')] = +t.value; clearTimeout(DT._t); DT._t = setTimeout(function () { var y = DT.uret(cur.id, p); var sv = k.querySelector('.dt-svgk'); if (sv) sv.innerHTML = onizSvg(y); }, 120); };
  };
  ciz();
};

/* ---------------- Acadia: açıklama metni + adım adım öğretim ---------------- */
DT.aciklama = function (u) {
  return '<b>' + X(u.r.ad) + '</b> (ölçek 1:' + u.r.olcek + ') çizildi; tek adımda geri alınabilir.<ol>' +
    u.etiket.map(function (t) { var m = t.m && M[t.m]; return '<li><b>' + X(t.ad) + '</b>' + (t.ek ? ' · ' + X(t.ek) : '') + (m ? '<br><span class="cd-not">' + X(m[4]) + '</span>' : '') + '</li>'; }).join('') + '</ol>' +
    (u.notlar.length ? '<b>Neden böyle?</b><ul>' + u.notlar.map(function (t) { return '<li>' + X(t) + '</li>'; }).join('') + '</ul>' : '') +
    '<span class="cd-not">Tip detaydır, öğretim amaçlıdır. Ürün seçerken üreticinin onaylı detayı ve şu kaynaklar esas alınır: ' + X(u.r.std.join('; ')) + '</span>';
};
DT.ogret = function (id, prm) {
  var u = DT.uret(id, prm), adim = 0, kat = u.etiket, Y = W.CACADIA;
  var goster = function () {
    var t = kat[adim]; if (!t) { if (Y && Y.mesaj) Y.mesaj('a', 'Tamam! Şimdi bütün detayı çizime ekleyelim mi? <div class="cd-row"><button type="button" class="cd-btn pri" data-dt-son>Detayı çiz</button></div>'); return; }
    var m = t.m && M[t.m];
    var el = Y && Y.mesaj ? Y.mesaj('a', '<span class="k">' + (adim + 1) + ' / ' + kat.length + '</span><b>' + X(t.ad) + '</b>' + (t.ek ? ' · ' + X(t.ek) : '') + (m ? '<br>' + X(m[4]) : '') + '<br><span class="cd-not">Soru: bu katman olmasa ne olurdu? Düşün, sonra devam et.</span><div class="cd-row"><button type="button" class="cd-btn pri" data-dt-ileri>Sonraki katman</button></div>') : null;
    if (el) el.addEventListener('click', function (e) { if (e.target.closest('[data-dt-ileri]')) { e.target.disabled = true; adim++; goster(); } });
  };
  if (Y && Y.mesaj) { if (W.CACW && W.CACW.ac) W.CACW.ac(false); Y.mesaj('a', '<b>' + X(u.r.ad) + '</b>: ' + kat.length + ' katmanı dıştan içe tek tek konuşalım.'); }
  D.addEventListener('click', function son(e) { if (e.target.closest && e.target.closest('[data-dt-son]')) { D.removeEventListener('click', son); var r = DT.ciz(id, prm); if (Y && Y.mesaj) Y.mesaj('a', DT.aciklama(r)); } });
  goster();
};

/* ---------------- komutlar ---------------- */
var I = (K.ic && K.ic.tanimla) ? K.ic : K; if (I.tanimla) {
  I.tanimla({ ad: 'DETAY', tr: 'Detay kütüphanesi', kisa: ['DT', 'DETAYCIZ'], grup: 'mimari', aciklama: 'Acadia\'nın parametrik mimari detayları: çatı, cephe, doğrama/kapı, zemin ve ıslak hacim.', satir: 'DETAY', adimlar: ['Aileyi ve detayı seç', 'Parametreleri gir', 'Çizime ekle'],
    basla: function (c) { DT.pencere(); c.bitir(); } });
  I.tanimla({ ad: 'DETAYOGRET', tr: 'Detayı adım adım öğren', kisa: ['DTO'], grup: 'mimari', aciklama: 'Acadia bir detayı katman katman anlatır, sonunda çizer.', satir: 'DETAYOGRET', adimlar: ['Detayı seç', 'Katmanları sırayla incele'],
    basla: function (c) { DT.pencere(); c.bitir(); } });
}
/* şeritte Detay sekmesi */
if (W.CSERIT && W.CSERIT.ekle) {
  W.CSERIT.ekle('detay', 'Detay', Object.keys(AILE).map(function (a) { return [AILE[a], [], R.filter(function (r) { return r.aile === a; }).map(function (r) { return { fn: function () { DT.pencere(r.id); }, ad: r.ad.split(' · ')[0] + (r.ad.split(' · ')[1] ? ' · ' + r.ad.split(' · ')[1].split(' (')[0] : ''), ik: null }; })]; })
    .concat([['Acadia', [{ fn: function () { DT.pencere(); }, ad: 'Detay kütüphanesi', ik: null }, { fn: function () { var Y = W.CACADIA; if (W.CACW && W.CACW.ac) W.CACW.ac(false); if (Y && Y.mesaj) Y.mesaj('a', 'Hangi detayı çizeyim? Örnek: <i>"20 derece kenet çatı saçak detayı çiz, 16 cm taş yünü"</i>, <i>"4 kanatlı 3 m çaplı döner kapı planı çiz"</i>.'); }, ad: 'Acadia ile çiz', ik: null }], []]]), ['mimari', 'cizim', 'b3']);
}

/* ---------------- Acadia sohbetine bağla: "…detayı çiz" yerelde çözülür ---------------- */
var bagla = function () {
  var Y = W.CACADIA; if (!Y || !Y.gonder || Y._dt) return; Y._dt = true;
  if (!Y.mesaj) { /* mesaj yardımcısı hibrit katmanda */ if (Y.hibrit && Y.hibrit.mesaj) Y.mesaj = Y.hibrit.mesaj; }
  var g0 = Y.gonder;
  Y.gonder = function (t) {
    var a = DT.anla(t);
    if (!a) return g0.apply(Y, arguments);
    if (Y.mesaj) Y.mesaj('o', X(t));
    if (W.CACW && W.CACW.ac && W.CACW.acikMi && !W.CACW.acikMi()) W.CACW.ac(false);
    try { var u = DT.ciz(a.id, a.prm); if (Y.mesaj) Y.mesaj('a', DT.aciklama(u) + '<div class="cd-row"><button type="button" class="cd-btn ince" data-dt-pen="' + a.id + '">Parametreleri değiştir</button><button type="button" class="cd-btn ince" data-dt-og="' + a.id + '">Adım adım öğret</button></div>'); }
    catch (e) { if (Y.mesaj) Y.mesaj('a', 'Detayı çizemedim: ' + X(e.message)); }
  };
  D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dt-pen],[data-dt-og]'); if (!b) return;
    if (b.hasAttribute('data-dt-pen')) DT.pencere(b.getAttribute('data-dt-pen')); else DT.ogret(b.getAttribute('data-dt-og')); });
};
bagla(); setTimeout(bagla, 0);
})();
