/* ===================== PROJE STÜDYOSU · 108 PROJE (studyo-tip.js), 29.12.2026 =====================
   Saf veri ve hesap (DOM ve three.js yok). Her projenin kendi işlevi (program), kendi yapısı (SIS anahtarı `so` + 3B parçalar `pc`), kendi arsası (`yer`) ve kendi hesabı (`gv`) vardır.
   ek(...)  : 81 yeni tip · ESKI: studyo.js'teki 27 tipe eklenen alanlar · parçaların çizimi studyo-parca.js
   Program satırı: "Ad m² Zon bayrak" (zon: G giriş, O ortak, Z özel, S servis · bayrak: g güneş, n kuzey ışığı, i ıslak); ilişki: "0-1 1-2".
   Görev: f(h) → { s soru, c cevap, b birim, t göreli hata payı (0 = tam sayı), a çözüm }. Kabuller sorunun içinde yazar; yasal sınır değer olarak sunulmaz. */
(function (W) {
'use strict';
var S = W.STTIP = {}, PI = Math.PI, ce = Math.ceil, fl = Math.floor;
S.GRUP = [['ev', 'Barınma'], ['eg', 'Eğitim ve bilim'], ['sa', 'Sağlık'], ['ku', 'Kültür ve sanat'], ['in', 'İnanç ve anma'], ['sp', 'Spor'], ['ti', 'Ticaret ve turizm'], ['ul', 'Ulaşım'], ['ur', 'Üretim, doğa ve kamu']];
/* arsa: [ad, eğim aralığı, şehirler (boş = hepsi), komşu yapı var mı] */
S.YER = {
  kent: ['kent içi parsel', null, null, 1], meydan: ['kent meydanı', [0, 3], null, 1], kampus: ['kampüs içi', [0, 6], null, 1],
  kiyi: ['su kıyısı', [0, 4], ['Antalya', 'Mersin', 'İzmir', 'Trabzon', 'İstanbul'], 0], yamac: ['yamaç arsa', [14, 24], null, 0], orman: ['orman içi', [3, 12], ['Trabzon', 'Bursa', 'Antalya', 'Mersin', 'İstanbul'], 0],
  dag: ['dağ yamacı', [10, 22], ['Erzurum', 'Kars', 'Sivas', 'Bursa'], 0], kir: ['kırsal arazi', [0, 6], null, 0], kazi: ['kazı alanı', [0, 5], ['Şanlıurfa', 'Diyarbakır', 'Mardin', 'Mersin', 'Konya'], 0], eskikent: ['tarihi doku', [2, 10], ['Mardin', 'Diyarbakır', 'Şanlıurfa', 'Ankara', 'Bursa'], 1]
};
/* özel taşıyıcı sistemler: SIS ile aynı alanlar + hAd (ön boyut satırının adı), r (makette kolon rengi) */
S.SIS = {
  kab: { ad: 'Betonarme kabuk (kubbe, tonoz)', ac: [6, 20], kat: [1, 2], h: 20, dos: 100, hAd: 'Kenar kirişi h', r: 'brut_beton', neden: 'Eğri yüzey yükü basınçla taşır; ince bir kabukla geniş ve kolonsuz bir hacim örtülür. Kenardaki itkiyi çember ya da kenar kirişi karşılar.' },
  mem: { ad: 'Germe membran ve çelik direk', ac: [5, 18], kat: [1, 2], h: 10, dos: 60, hAd: 'Membran oku', r: '#8b98a5', neden: 'Kumaş yalnız çekme alır; iki yönde ters eğrilik ve ön germe onu rüzgârda durağan tutar. Çok hafif olduğu için temel yükü azdır.' },
  uzk: { ad: 'Çelik uzay kafes', ac: [8, 26], kat: [1, 2], h: 18, dos: 60, hAd: 'Kafes yüksekliği', r: '#8b98a5', neden: 'Çubuklar yükü iki yönde paylaşır; büyük açıklık az kolonla ve küçük kesitlerle geçilir.' },
  lam: { ad: 'Lamine ahşap kemer', ac: [5, 18], kat: [1, 2], h: 40, dos: 25, hAd: 'Kemer kesiti h', r: '#b98a56', neden: 'Kemer yükü basınçla mesnete iletir; lamine ahşap hafif, sıcak görünümlü ve fabrikada istenen eğride üretilebilir.' },
  kbl: { ad: 'Kablo askılı çatı', ac: [8, 24], kat: [1, 2], h: 30, dos: 60, hAd: 'Çatı kirişi h', r: '#8b98a5', neden: 'Çatı kirişleri direklere bağlı kablolarla ara noktalardan asılır; kiriş incelir, içeride kolon kalmaz.' },
  kaz: { ad: 'Kazık üstü platform', ac: [3, 6], kat: [1, 2], h: 14, dos: 25, hAd: 'Ana kiriş h', r: '#b98a56', neden: 'Yapı zemine az noktada dokunur; toprak, su ve kökler korunur, döşeme altı havalanır.' },
  yuz: { ad: 'Yüzer duba üstü ahşap', ac: [3, 6], kat: [1, 2], h: 15, dos: 25, hAd: 'Ana kiriş h', r: '#b98a56', neden: 'Yapının ağırlığını suyun kaldırma kuvveti taşır; hafif ahşap üst yapı dubayı küçültür ve su seviyesiyle birlikte yükselir.' },
  ker: { ad: 'Taş kemer ve tonoz (yığma)', ac: [3, 6], kat: [1, 2], h: 12, dos: 40, hAd: 'Kemer kalınlığı', r: 'tas_kum', neden: 'Taş basınca dayanıklı, çekmeye zayıftır; kemer ve tonoz bütün yükü basınca çevirir. Kalın duvar ısıyı geciktirir.' },
  mak: { ad: 'Çelik çatı makası', ac: [5, 16], kat: [1, 3], h: 12, dos: 50, hAd: 'Makas yüksekliği', r: '#8b98a5', neden: 'Üçgenlere bölünmüş makasta çubuklar yalnız çekme ve basınç alır; az çelikle geniş açıklık geçilir.' },
  pre: { ad: 'Prefabrik betonarme', ac: [6, 16], kat: [1, 4], h: 15, dos: 35, hAd: 'Kiriş h', r: 'brut_beton', neden: 'Elemanlar fabrikada dökülür, şantiyede monte edilir; tekrar eden açıklıklarda hızlı ve ekonomiktir. Birleşimler depreme göre tasarlanır.' },
  mod: { ad: 'Modüler çelik kutu', ac: [2.4, 6.5], kat: [1, 3], h: 20, dos: 30, hAd: 'Kutu kirişi h', r: '#8b98a5', neden: 'Hazır kutular tırla gelir, vinçle yan yana ve üst üste dizilir; saatler içinde kurulur, gerekince sökülüp taşınır.' },
  hcl: { ad: 'Hafif çelik karkas', ac: [3, 5.5], kat: [1, 3], h: 20, dos: 25, hAd: 'Döşeme kirişi h', r: '#8b98a5', neden: 'İnce soğuk şekillendirilmiş profiller sık aralıkla dizilir; yapı hafif olduğu için deprem kuvveti küçülür, kurulumu hızlıdır.' },
  gom: { ad: 'Toprak örtülü betonarme kutu', ac: [4, 7.5], kat: [1, 2], h: 10, dos: 22, hAd: 'Kiriş h', r: 'brut_beton', neden: 'Çatıdaki toprak ağır ve süreklidir; kalın döşeme ve perde duvarlar hem bu yükü hem yandan gelen toprak itkisini taşır. Toprak sıcaklığı dengeler.' },
  kmp: { ad: 'Çelik-beton kompozit', ac: [6, 14], kat: [2, 12], h: 22, dos: 40, hAd: 'Çelik kiriş h', r: '#8b98a5', neden: 'Beton döşeme basıncı, çelik kiriş çekmeyi alır; birlikte çalışınca kiriş incelir ve kat yüksekliği düşer.' },
  ong: { ad: 'Ard germeli düz döşeme', ac: [6, 14], kat: [1, 12], h: 35, dos: 40, hAd: 'Döşeme kalınlığı', r: 'brut_beton', neden: 'Gerilen halatlar betonu önceden sıkıştırır; sarkma azalır, kirişsiz ve geniş açıklıklı döşeme mümkün olur.' },
  dia: { ad: 'Çapraz ağ dış taşıyıcı (diagrid)', ac: [6, 14], kat: [1, 12], h: 22, dos: 40, hAd: 'Kiriş h', r: '#8b98a5', neden: 'Cephedeki üçgen ağ düşey ve yatay yükü birlikte taşır; içeride kolon azalır, yanal rijitlik artar.' },
  agk: { ad: 'Dallanan kolon', ac: [6, 14], kat: [1, 3], h: 22, dos: 40, hAd: 'Çatı kirişi h', r: '#8b98a5', neden: 'Kolon yukarıda dallara ayrılır; çatıyı birçok noktadan tuttuğu için kiriş açıklığı kısalır, zeminde az yer kaplar.' }
};
var ZN = { G: 'giris', O: 'ortak', Z: 'ozel', S: 'servis' };
S.program = function (s) { return s.split('|').map(function (q) { var m = /^(.*?) (\d+) ([GOZS])(?: ([gni]+))?$/.exec(q.trim()); if (!m) throw new Error('program: ' + q); return [m[1], +m[2], ZN[m[3]]].concat(m[4] ? [m[4]] : []); }); };
S.iliski = function (s) { return s.split(' ').map(function (q) { return q.split('-').map(Number); }); };
var L = S.YENI = {};
var ek = function (id, gr, sv, ad, kisa, kh, kat, ot, ozet, hik, pr, rel, so, yer, pc, gv) { L[id] = { gr: gr, sv: sv, ad: ad, kisa: kisa, kh: kh, kat: kat, ot: ot, ozet: ozet, hik: hik, pr: S.program(pr), rel: S.iliski(rel), so: so, yer: yer, pc: pc, gv: gv }; };

/* ================= BARINMA ================= */
ek('agacev', 'ev', 'kolay', 'Ağaç ev', 'Ağaç Evi', 2.8, [1, 1], 0, 'gövdelerin arasında, yerden kopuk tatil evi',
  'Bir aile ormandaki ağaçlara zarar vermeden iki gecelik bir ev istiyor. Yapı yerden yükselmeli, kökler ve toprak olduğu gibi kalmalı.',
  'Karşılama terası 6 G|Yaşama 18 O g|Yatak nişi 9 Z|Mini mutfak 5 S i|Duş ve WC 4 S i|Kitap köşesi 6 Z n', '0-1 1-3 1-2 3-4 2-5', 'kaz', 'orman', [['ayak', { h: 2.6, ahsap: 1 }], ['govde', { n: 4 }], ['sivri', { m: 'ahsap_ceviz', e: .75 }]],
  ['Ağaca gelen yük', function (h) { var a = h.R(4, 6, .5), b = h.R(4, 6, .5); return { s: h.t(a) + ' × ' + h.t(b) + ' m platformda toplam yük 3 kN/m² kabul ediliyor ve dört noktaya eşit dağılıyor. Bir bağlantı noktasına kaç kN gelir?', c: a * b * 3 / 4, b: 'kN', a: h.t(a) + ' × ' + h.t(b) + ' × 3 ÷ 4' }; }]);
ek('minev', 'ev', 'kolay', 'Mini ev', 'Mini Evi', 2.7, [1, 1], 0, 'çekilebilen, 30 m² altı ev',
  'Genç bir çift, römork üstünde taşınabilen küçük bir ev istiyor. Her parça iki iş görmeli; gün ışığı uzun cepheden gelmeli.',
  'Giriş ve vestiyer 3 G|Yaşama 11 O g|Mutfak nişi 5 S i|Yatak 7 Z|Banyo 4 S i', '0-1 1-2 1-3 2-4', 'mod', 'kir', [['tekerlek', {}], ['kamburcati', { m: 'metal_panel', y: 1.1 }], ['guverte', { yon: 'yol' }]],
  ['İç net alan', function (h) { var l = h.R(7, 10, .5); return { s: 'Evin dış ölçüsü 2,50 × ' + h.t(l) + ' m, duvarlar 15 cm. İçeride kaç m² net alan kalır?', c: (2.5 - .3) * (l - .3), b: 'm²', a: '(2,50 − 0,30) × (' + h.t(l) + ' − 0,30)' }; }]);
ek('toprakev', 'ev', 'orta', 'Toprak altı ev', 'Toprak Evi', 3, [1, 1], 0, 'çatısı çayır olan, yamaca gömülü ev',
  'Rüzgârlı bir yamaçta, sırtını toprağa vermiş bir ev. Yalnız güney cephesi açık; arka odalar ışığını tepe pencerelerinden alıyor.',
  'Giriş ve rüzgârlık 8 G|Güneş salonu 34 O g|Mutfak 14 S i|Büyük yatak odası 16 Z g|Çocuk odası 13 Z g|Tepe ışıklı banyo 7 S i|Teknik oda 6 S|Toprak kiler 6 S', '0-1 1-2 1-3 3-4 4-5 2-7 5-6', 'gom', 'yamac', [['tepe', {}], ['fener', { n: 3 }]],
  ['Toprak yükü', function (h) { var k = h.R(30, 60, 5), a = h.R(80, 140, 10); return { s: 'Çatıda ' + k + ' cm toprak var; ıslak toprağın birim ağırlığı 18 kN/m³. ' + a + ' m² çatıya gelen toplam toprak yükü kaç kN?', c: k / 100 * 18 * a, b: 'kN', a: h.t(k / 100, 2) + ' × 18 × ' + a }; }]);
ek('yuzenev', 'ev', 'orta', 'Yüzen ev', 'Yüzen Evi', 2.9, [1, 2], 0, 'göl üstünde duba temelli ev',
  'Bir göl kooperatifi iskeleye bağlı yüzen bir ev istiyor. Ağırlık dengeli dağılmalı, ıslak hacimler dubanın ortasında toplanmalı.',
  'İskele girişi 6 G|Su salonu 28 O g|Mutfak 10 S i|Kaptan kamarası 14 Z|Konuk kamarası 11 Z|Duş 6 S i|Teknik 5 S', '0-1 1-2 1-3 3-4 2-5 5-6', 'yuz', 'kiyi', [['duba', {}], ['kamburcati', { m: 'ahsap_cephe', y: 1.5 }]],
  ['Dubanın batma derinliği', function (h) { var w = h.R(30, 60, 2), a = h.R(70, 110, 5); return { s: 'Ev ve duba toplam ' + w + ' ton, dubanın su yüzündeki alanı ' + a + ' m². Tatlı suda duba kaç cm batar?', c: w / a * 100, b: 'cm', a: 'Arşimet: ' + w + ' ÷ (' + a + ' × 1 t/m³) × 100' }; }]);
ek('avluev', 'ev', 'orta', 'Avlulu taş ev', 'Taş Evi', 3.4, [1, 2], 0, 'eyvanlı, avlulu geleneksel ev',
  'Sıcak bir taş kentte üç kuşak birlikte yaşayacak. Avlu yazın gölge ve serinlik vermeli; eyvan kuzeye bakmalı, sokak cephesi az açıklıklı olmalı.',
  'Avlu geçidi 12 G|Eyvan 24 O n|Selamlık 28 O|Mutfak 16 S i|Oda 1 18 Z|Oda 2 18 Z|Büyük oda 24 Z|Banyo 8 S i|Kiler 10 S', '0-1 1-2 1-3 1-4 4-5 5-6 3-8 3-7', 'ker', 'eskikent', [['revak', { sivri: 1, yon: 'arka' }], ['sebil', {}]],
  ['Avlu gölgesi', function (h) { var d = h.R(5, 8, .5), A = h.sec([[30, .58], [40, .84], [50, 1.19], [60, 1.73]]); return { s: 'Avlu duvarı ' + h.t(d) + ' m yüksek, güneş ufuktan ' + A[0] + '° yukarıda (tan ' + A[0] + '° = ' + h.t(A[1], 2) + '). Duvarın avluya düşen gölgesi kaç metredir?', c: d / A[1], b: 'm', a: h.t(d) + ' ÷ ' + h.t(A[1], 2) }; }]);
ek('yaylaev', 'ev', 'kolay', 'Yayla evi', 'Yayla Evi', 2.7, [1, 2], 0, 'dik çatılı, ahşap yığma yayla evi',
  'Karı ve yağmuru bol bir yaylada, yazın kalınan ahşap bir ev. Çatı dik olmalı, sobanın bacası evin ortasından çıkmalı.',
  'Hayat (ön sofa) 10 G g|Sobalı oda 24 O g|Mutfak 12 S i|Yatak odası 1 12 Z|Yatak odası 2 12 Z|WC ve banyo 6 S i|Peynirlik 8 S n', '0-1 1-2 1-3 3-4 2-6 2-5', 'ah', 'dag', [['sivri', { m: 'ahsap_ceviz', e: 1.15 }], ['baca', { n: 1, tas: 1 }], ['odunluk', {}]],
  ['Mertek boyu', function (h) { var b = h.R(7, 11, .5); return { s: 'Çatı 45° eğimli, evin genişliği ' + h.t(b) + ' m ve mahya tam ortada. Saçak payı olmadan bir merteğin boyu kaç metredir? (√2 = 1,414)', c: b / 2 * Math.SQRT2, b: 'm', a: h.t(b) + ' ÷ 2 × 1,414' }; }]);
ek('huzurevi', 'ev', 'orta', 'Huzurevi', 'Huzurevi', 3.2, [2, 3], 80, '24 kişilik, bahçeli yaşlı yaşam evi',
  'Yaşlılar için ev sıcaklığında bir yapı. Odalar güneş görmeli, yemek salonu bahçeye açılmalı, en uzun yürüyüş yolu bile oturma cepleriyle bölünmeli.',
  'Giriş ve danışma 40 G|Oturma salonu 70 O g|Yemek salonu 70 O g|Odalar A 150 Z g|Odalar B 150 Z g|Hemşire odası 20 Z|Terapi odası 30 Z n|Mutfak 40 S i|Çamaşırhane 20 S i|WC ve banyo 45 S i', '0-1 1-2 2-7 0-5 5-3 3-4 5-6 4-9 7-8', 'bp', 'kent', [['pergola', { yon: 'manzara' }], ['fener', { n: 4 }], ['suaynasi', {}]],
  ['Sahanlıklı rampa', function (h) { var k = h.R(60, 105, 15); return { s: 'Giriş zeminden ' + k + ' cm yüksek. Rampa %6 eğimli ve ortasında 1,50 m düz sahanlık var. Yatayda toplam kaç metre yer kaplar?', c: k / 6 + 1.5, b: 'm', a: h.t(k / 100, 2) + ' ÷ 0,06 + 1,50' }; }]);
ek('engelsiz', 'ev', 'orta', 'Engelsiz yaşam evi', 'Yaşam Evi', 3.1, [1, 2], 60, 'tek kotta, bağımsız yaşama hazırlık evi',
  'Engelli gençlerin tek başına yaşamayı öğrendiği bir ev. Eşik yok, her dönüş rahat; mutfak ve bahçe aynı kotta.',
  'Giriş 14 G|Ortak salon 40 O g|Eğitim mutfağı 24 O i|Oda 1 20 Z g|Oda 2 20 Z g|Oda 3 20 Z|Terapi ve hareket 36 O n|Destek personeli 14 Z|Banyo 18 S i', '0-1 1-2 1-6 1-3 3-4 4-5 5-8 0-7', 'ah', 'kent', [['rampasacak', {}], ['dalga', { n: 2, a: .7, m: 'ahsap_cephe' }]],
  ['Uzun rampa', function (h) { var k = h.R(90, 160, 10), L_ = k / 5, n = ce(L_ / 9 - 1e-9) - 1; return { s: 'Kot farkı ' + k + ' cm, rampa eğimi %5. Her 9 m eğimli yoldan sonra 1,50 m düz sahanlık konacak (sonunda gerekmez). Toplam yatay uzunluk kaç metre?', c: L_ + n * 1.5, b: 'm', a: 'eğimli kısım ' + h.t(L_) + ' m, ' + n + ' sahanlık × 1,50' }; }]);
ek('ortakev', 'ev', 'zor', 'Ortak yaşam konutu', 'Ortak Evi', 3.1, [3, 5], 90, 'küçük odalar, büyük ortak salonlar',
  'Yeni mezunlar için bir ortak yaşam konutu: özel alan küçük, ortak mutfak ve çalışma salonu büyük. Her kat bir teras paylaşmalı.',
  'Giriş ve posta 36 G|Ortak mutfak 80 O i|Çalışma salonu 90 O n|Etkinlik salonu 90 O|Stüdyolar A 190 Z g|Stüdyolar B 190 Z g|Stüdyolar C 190 Z g|Çamaşırhane 24 S i|Bisiklet odası 40 S|Islak hacimler 60 S i', '0-3 3-1 1-2 0-8 2-4 4-5 5-6 4-9 7-9', 'mod', 'kent', [['kutular', { n: 6 }], ['terasbahce', {}]],
  ['Ortak alan payı', function (h) { var n = h.R(30, 60, 2), o = h.R(6, 11, 1); return { s: n + ' kişinin her birine 18 m² özel stüdyo ve ' + o + ' m² ortak alan düşüyor. Ortak alan, toplam yaşama alanının yüzde kaçıdır?', c: o / (18 + o) * 100, b: '%', a: o + ' ÷ (18 + ' + o + ') × 100 (kişi sayısı sadeleşir)' }; }]);

/* ================= EĞİTİM VE BİLİM ================= */
ek('koyokulu', 'eg', 'kolay', 'Köy okulu', 'Köy Okulu', 3.3, [1, 1], 100, 'birleştirilmiş sınıflı, iki derslikli okul',
  'Yirmi öğrencili bir köyde iki derslikli okul. Derslikler güneyden ışık almalı, bahçedeki kuyu ve gölgelik ders mekânı olarak da kullanılmalı.',
  'Rüzgârlık ve hol 14 G|Derslik 1 40 O g|Derslik 2 40 O g|Öğretmen odası 14 Z|Kitaplık 16 O n|Soba ve odun 8 S|WC 12 S i', '0-1 1-2 0-3 1-4 0-6 3-5', 'yi', 'kir', [['sivri', { m: 'cati_kiremit', e: .55 }], ['canculesi', {}], ['oyun', {}]],
  ['Pencere sayısı', function (h) { var m = h.m(1); return { s: 'Dersliğin alanı ' + m + ' m². Cam alanı döşemenin beşte biri olsun isteniyor; bir pencerenin camı 1,20 × 1,50 m. En az kaç pencere gerekir?', c: ce(m / 5 / 1.8 - 1e-9), b: 'adet', t: 0, a: m + ' ÷ 5 ÷ 1,80, yukarı yuvarla' }; }]);
ek('ozelegitim', 'eg', 'orta', 'Özel eğitim merkezi', 'Özel Eğitim Merkezi', 3.4, [1, 2], 90, 'küçük sınıflar, duyu odası, terapi bahçesi',
  'Farklı gelişen çocuklar için bir merkez. Koridorlar sade ve sessiz, her sınıfın küçük bir kaçış köşesi var; duyu odası gün ışığından tam kapanabilmeli.',
  'Giriş ve bekleme 36 G|Sınıf 1 28 O g|Sınıf 2 28 O g|Sınıf 3 28 O g|Duyu odası 30 Z|Hareket salonu 60 O|Dil terapisi 16 Z n|Aile görüşme 16 Z|Mutfak atölyesi 24 O i|WC ve bakım 24 S i', '0-7 0-5 5-4 1-2 2-3 3-9 6-7 1-8', 'ah', 'kent', [['evcikler', { n: 4 }], ['oyun', {}]],
  ['Sınıf kapasitesi', function (h) { var m = h.m(1); return { s: 'Bir sınıf ' + m + ' m². Hareket ve destek öğretmeni payıyla öğrenci başına 4,5 m² ayrılıyor. Sınıfa en çok kaç öğrenci alınır?', c: fl(m / 4.5 + 1e-9), b: 'öğrenci', t: 0, a: m + ' ÷ 4,5, aşağı yuvarla' }; }]);
ek('bilim', 'eg', 'zor', 'Bilim merkezi ve planetaryum', 'Bilim Merkezi', 4.4, [2, 3], 80, 'küre salonlu, deney galerili merkez',
  'Çocukların dokunarak öğrendiği bir bilim merkezi. Planetaryum küresi dışarıdan görünmeli; deney galerisi onun çevresinde dolanmalı.',
  'Giriş ve gişe 70 G|Planetaryum fuayesi 80 O|Deney galerisi 1 180 O n|Deney galerisi 2 180 O n|Atölye 1 60 O|Atölye 2 60 O|Kafe 60 O g|Yönetim 45 Z|Depo ve bakım 60 S|WC 45 S i', '0-1 1-2 2-3 3-4 4-5 0-6 0-7 3-8 6-9', 'kab', 'kent', [['kure', { r: .42 }], ['fener', { n: 3 }]],
  ['Kubbe perdesi', function (h) { var r = h.R(4, 9, .5); return { s: 'Planetaryumun yarım küre perdesinin yarıçapı ' + h.t(r) + ' m. Perdenin iç yüzey alanı kaç m²? (π = 3,14)', c: 2 * PI * r * r, b: 'm²', a: '2 × π × r² = 2 × 3,14 × ' + h.t(r) + '²' }; }]);
ek('rasat', 'eg', 'orta', 'Gökyüzü gözlemevi', 'Gözlemevi', 3.3, [1, 2], 0, 'açılır kubbeli teleskop binası',
  'Bir üniversite şehir ışığından uzakta bir gözlemevi kuruyor. Teleskobun temeli binadan ayrı olmalı; konuk bölümü geceleri ışık sızdırmamalı.',
  'Giriş ve sergi 24 G|Teleskop odası 36 O|Kontrol odası 18 Z|Seminer odası 36 O|Gözlemci yatakhanesi 24 Z|Mutfak 10 S i|WC 8 S i|Teknik ve atölye 16 S', '0-3 0-2 2-1 2-7 0-4 4-5 5-6', 'kab', 'dag', [['kubbe', { nx: 1, ny: 1, r: .4, kas: 1.6, yarik: 1, m: '#e8ebee' }], ['anten', {}]],
  ['Dönen kubbe', function (h) { var r = h.R(3, 6, .5), t = h.R(3, 6, 1); return { s: 'Kubbe ' + h.t(r) + ' m yarıçaplı ray üstünde ' + t + ' dakikada tam tur dönüyor. Tekerleğin ray üstündeki hızı kaç m/dakika? (π = 3,14)', c: 2 * PI * r / t, b: 'm/dk', a: '2 × 3,14 × ' + h.t(r) + ' ÷ ' + t }; }]);
ek('laboratuvar', 'eg', 'zor', 'Laboratuvar binası', 'Laboratuvarı', 4, [2, 4], 90, 'temiz ve kirli akışı ayrılmış araştırma binası',
  'Kimya ve biyoloji laboratuvarları aynı binada. Hava bacaları cephede görünür olmalı, kimyasal deposu dışarıdan beslenmeli, ofisler güneş almalı.',
  'Giriş ve güvenlik 50 G|Laboratuvar 1 110 O n|Laboratuvar 2 110 O n|Laboratuvar 3 110 O n|Temiz oda 60 Z|Ofisler 90 Z g|Toplantı 40 Z|Kimyasal deposu 30 S|Havalandırma merkezi 70 S|WC ve duş 40 S i', '0-5 5-6 0-1 1-2 2-3 3-4 1-7 4-8 5-9', 'kmp', 'kampus', [['boru', { n: 5 }], ['baca', { n: 6, h: 3.4 }]],
  ['Hava debisi', function (h) { var m = h.m(1), n = h.R(6, 12, 1); return { s: 'Laboratuvar ' + m + ' m², tavanı 3 m. Havası saatte ' + n + ' kez tamamen yenilenecek. Fanın debisi kaç m³/saat olmalı?', c: m * 3 * n, b: 'm³/sa', a: m + ' × 3 × ' + n }; }]);
ek('konservatuvar', 'eg', 'zor', 'Konservatuvar', 'Konservatuvarı', 4, [2, 3], 90, 'çalışma hücreleri ve oda müziği salonu',
  'Müzik öğrencileri için bir okul. Çalışma hücreleri birbirini duymamalı; oda müziği salonu avluya açılıp yazın dışarıya çalabilmeli.',
  'Giriş ve fuaye 70 G|Oda müziği salonu 160 O|Bireysel hücreler A 90 Z n|Bireysel hücreler B 90 Z n|Orkestra provası 120 O|Teori dersliği 60 O g|Çalgı deposu 40 S|Kayıt odası 24 Z|Kantin 40 O g|WC 40 S i', '0-1 1-4 4-6 1-7 2-3 3-5 0-8 8-9 5-2', 'bp', 'kampus', [['katlama', { n: 7, a: 1.6 }], ['sahne', {}]],
  ['Yankı süresi', function (h) { var v = h.R(800, 1500, 100), a = h.R(110, 190, 10); return { s: 'Salonun hacmi ' + v + ' m³, toplam ses yutuculuğu ' + a + ' m². Sabine bağıntısıyla (T = 0,161 × V ÷ A) yankı süresi kaç saniye?', c: .161 * v / a, b: 's', a: '0,161 × ' + v + ' ÷ ' + a }; }]);
ek('mutfakaka', 'eg', 'orta', 'Mutfak akademisi', 'Mutfak Akademisi', 3.8, [1, 2], 60, 'uygulama mutfağı, tadım salonu, ot bahçesi',
  'Aşçı yetiştiren küçük bir okul. Uygulama mutfağı sokaktan izlenebilmeli; ot bahçesi mutfağa iki adım olmalı.',
  'Giriş ve mağaza 34 G|Uygulama mutfağı 90 O i|Pasta atölyesi 45 O i|Tadım salonu 60 O g|Derslik 45 O n|Soğuk oda 16 S|Kuru depo 18 S|Soyunma ve WC 30 S i|Yönetim 20 Z', '0-3 3-1 1-2 1-5 5-6 0-4 0-8 2-7', 'ce', 'kent', [['baca', { n: 4, h: 2.6, kare: 1 }], ['tarla', { ot: 1 }], ['tente', { yon: 'yol' }]],
  ['Tezgâh boyu', function (h) { var n = h.R(8, 16, 2); return { s: n + ' kişilik uygulama mutfağında tezgâhlar sırt sırta iki sıra. Her öğrenciye 1,60 m, sıranın iki ucuna 1,20 m geçit gerekiyor. Mutfağın boyu en az kaç metre?', c: n / 2 * 1.6 + 2.4, b: 'm', a: n + ' ÷ 2 × 1,60 + 2 × 1,20' }; }]);
ek('uretimatolye', 'eg', 'orta', 'Üretim atölyesi', 'Üretim Atölyesi', 4.6, [1, 2], 70, 'herkese açık makine ve prototip atölyesi',
  'Öğrenciler ve mahalleli aynı makineleri kullanacak. Gürültülü ve tozlu bölüm ayrı olmalı; büyük kapı sayesinde işler avluya taşabilmeli.',
  'Giriş ve üyelik 30 G|Ortak tezgâhlar 120 O n|Ahşap atölyesi 60 O|Metal atölyesi 60 O|3B yazıcı odası 30 O|Elektronik 30 O n|Malzeme deposu 30 S|Toplantı 24 Z|WC ve el yıkama 20 S i', '0-1 1-4 4-5 1-2 2-3 3-6 0-7 1-8', 'mak', 'kent', [['testere', { n: 4 }], ['vincray', {}]],
  ['Elektrik gücü', function (h) { var a = h.R(8, 16, 1), k = h.R(2, 4, .5); return { s: a + ' makinenin her biri ' + h.t(k) + ' kW çekiyor. Hepsi aynı anda çalışmadığı için eş zamanlılık katsayısı 0,6 alınıyor. Pano kaç kW için seçilir?', c: a * k * .6, b: 'kW', a: a + ' × ' + h.t(k) + ' × 0,6' }; }]);
ek('kutup', 'eg', 'zor', 'Kutup araştırma istasyonu', 'Araştırma İstasyonu', 3.2, [1, 2], 0, 'ayaklar üstünde, rüzgâra göre biçimlenmiş istasyon',
  'Kar altında kalmaması için ayaklar üstünde yükselen bir istasyon. On iki kişi aylarca içeride yaşayacak; ortak salon tek geniş pencereye bakıyor.',
  'Giriş kilidi 16 G|Ortak salon 60 O g|Laboratuvar 1 45 O|Laboratuvar 2 45 O|Uyku kabinleri 90 Z|Mutfak 26 S i|Revir 16 Z|Enerji ve su merkezi 50 S i|Spor köşesi 24 O|Depo 50 S', '0-9 0-1 1-5 1-8 1-4 4-6 0-2 2-3 5-7', 'mod', 'dag', [['ayak', { h: 2.8, capraz: 1 }], ['kabukgovde', { m: '#c8402f' }], ['anten', {}]],
  ['Isı kaybı', function (h) { var A = h.R(500, 900, 50), d = h.R(45, 70, 5); return { s: 'Kabuk alanı ' + A + ' m², ısı geçirgenliği U = 0,15 W/m²K. İçerisi ile dışarısı arasında ' + d + ' °C fark varken kabuktan kaç kW ısı kaçar?', c: A * .15 * d / 1000, b: 'kW', a: '0,15 × ' + A + ' × ' + d + ' ÷ 1000' }; }]);

/* ================= SAĞLIK ================= */
ek('disklinik', 'sa', 'kolay', 'Diş kliniği', 'Diş Kliniği', 3.3, [1, 1], 50, 'dört koltuklu, aydınlık klinik',
  'Çocukların korkmadan geldiği bir diş kliniği. Koltuklar bahçeye bakmalı, sterilizasyon odası koltukların tam arkasında olmalı.',
  'Bekleme 26 G g|Muayene 1 14 O n|Muayene 2 14 O n|Muayene 3 14 O n|Muayene 4 14 O n|Sterilizasyon 10 S i|Röntgen 7 Z|Hekim odası 12 Z|WC 8 S i', '0-1 1-2 2-3 3-4 2-5 0-6 0-8 4-7', 'hcl', 'kent', [['dalga', { n: 3, a: .5, m: 's:beyaz' }], ['ekran', { m: '#8fc7c2' }]],
  ['Günlük hasta', function (h) { var n = h.R(3, 6, 1), d = h.sec([30, 40, 45]); return { s: n + ' koltuk günde 8 saat çalışıyor, her randevu ' + d + ' dakika. Günde en çok kaç hastaya bakılır?', c: n * fl(480 / d), b: 'hasta', t: 0, a: 'koltuk başına 480 ÷ ' + d + ' (aşağı yuvarla) × ' + n }; }]);
ek('fiziktedavi', 'sa', 'orta', 'Fizik tedavi merkezi', 'Fizik Tedavi Merkezi', 3.7, [1, 2], 60, 'egzersiz salonu ve terapi havuzu',
  'Yeniden yürümeyi öğrenen hastalar için bir merkez. Egzersiz salonu bahçedeki yürüyüş parkuruna açılmalı; havuza rampa ile girilmeli.',
  'Giriş ve kayıt 36 G|Egzersiz salonu 110 O g|Terapi havuzu 80 O i|Tedavi odaları 80 Z|Hekim odası 16 Z|İş terapisi 40 O n|Soyunma 36 S i|Havuz makine dairesi 24 S|WC 16 S i', '0-1 1-5 0-4 4-3 1-6 6-2 2-7 0-8', 'lam', 'kent', [['kemerler', { n: 5, m: '#b98a56' }], ['parkur', {}]],
  ['Terapi havuzu', function (h) { var a = h.R(5, 8, .5), b = h.R(3, 5, .5), d = h.R(1.1, 1.4, .1); return { s: 'Havuz ' + h.t(a) + ' × ' + h.t(b) + ' m ve ' + h.t(d) + ' m derin. Su kaç ton gelir? (1 m³ su = 1 ton)', c: a * b * d, b: 'ton', a: h.t(a) + ' × ' + h.t(b) + ' × ' + h.t(d) }; }]);
ek('diyaliz', 'sa', 'orta', 'Diyaliz merkezi', 'Diyaliz Merkezi', 3.5, [1, 2], 60, 'bahçeye bakan 16 yataklı merkez',
  'Hastalar haftada üç gün dört saat burada kalıyor. Her yatak bahçeyi görmeli; hemşire bütün yatakları tek noktadan izleyebilmeli.',
  'Giriş ve bekleme 36 G|Diyaliz salonu 1 100 O g|Diyaliz salonu 2 100 O g|Hemşire bankosu 16 O|Su arıtma 24 S i|Hekim odası 14 Z|Yalıtılmış oda 20 Z|Dinlenme ve çay 24 O|Atık ve depo 20 S|WC 16 S i', '0-5 0-3 3-1 3-2 3-6 1-4 0-7 2-8 7-9', 'ce', 'kent', [['fener', { n: 5, uzun: 1 }], ['suaynasi', { uzun: 1 }]],
  ['Diyaliz suyu', function (h) { var n = h.R(12, 24, 2); return { s: n + ' yatakta aynı anda seans var. Her makine dakikada 500 ml diyaliz sıvısı kullanıyor ve seans 4 saat. Bir seansta toplam kaç litre gerekir?', c: n * .5 * 240, b: 'L', a: n + ' × 0,5 × 240 dakika' }; }]);
ek('ambulans', 'sa', 'kolay', 'Ambulans istasyonu', 'Ambulans İstasyonu', 3.6, [1, 1], 0, 'yola doğrudan açılan 24 saat istasyon',
  'Üç ekibin nöbet tuttuğu bir istasyon. Araç kapısı yola engelsiz açılmalı; dinlenme odası sessiz tarafta ama kapıya on adımda olmalı.',
  'Çağrı ve giriş 14 G|Araç garajı 90 O|Dinlenme odası 24 Z|Mutfak 12 S i|Malzeme deposu 14 S|Yıkama ve dezenfekte 14 S i|WC ve duş 12 S i', '0-1 0-2 2-3 1-4 4-5 5-6', 'pre', 'kent', [['garajkapi', { n: 3 }], ['arac', { t: 'ambulans', n: 2 }], ['kulecik', { m: '#e2542f', h: 4 }]],
  ['Varış süresi', function (h) { var s = h.R(3, 9, .5), v = h.R(45, 70, 5); return { s: 'Olay yeri ' + h.t(s) + ' km uzakta, ambulansın ortalama hızı ' + v + ' km/saat. Hazırlık 1 dakika sürüyor. Ekip kaç dakikada varır?', c: s / v * 60 + 1, b: 'dk', a: h.t(s) + ' ÷ ' + v + ' × 60 + 1' }; }]);
ek('veteriner', 'sa', 'kolay', 'Veteriner kliniği', 'Veteriner Kliniği', 3.2, [1, 1], 50, 'kedi ve köpek beklemesi ayrı klinik',
  'Kediler köpek görmeden beklemeli; ameliyathane sakin, yatış bölümü bahçeye çıkabilmeli.',
  'Giriş ve kayıt 16 G|Köpek beklemesi 14 O|Kedi beklemesi 10 O|Muayene 1 14 O n|Muayene 2 14 O n|Ameliyathane 22 Z|Yatış bölmeleri 30 S|Laboratuvar 12 S i|WC 6 S i', '0-1 0-2 1-3 2-4 3-7 4-5 5-6 0-8', 'yi', 'kent', [['padok', { kucuk: 1 }], ['sivri', { m: 'cati_kiremit', e: .4 }], ['kulecik', { m: '#4E7A4A', h: 2.6 }]],
  ['Yatış bölümü', function (h) { var n = h.R(8, 16, 2); return { s: n + ' bölme, 1,50 m koridorun iki yanına eşit diziliyor. Bir bölme 1,20 m geniş, 1,80 m derin. Odanın alanı kaç m²?', c: n / 2 * 1.2 * (1.8 * 2 + 1.5), b: 'm²', a: 'boy ' + n / 2 + ' × 1,20; en 1,80 + 1,50 + 1,80' }; }]);
ek('ruhsagligi', 'sa', 'orta', 'Ruh sağlığı merkezi', 'Ruh Sağlığı Merkezi', 3.3, [1, 2], 70, 'görüşme evleri ve iç bahçeler',
  'Hastane gibi görünmeyen bir merkez. Görüşme odalarından ses duyulmamalı, her bekleme yeri bir bahçeye bakmalı.',
  'Giriş 24 G|Bekleme bahçesi 30 O g|Görüşme 1–4 64 Z n|Grup terapisi 50 O g|Sanat atölyesi 50 O n|Kriz odası 20 Z|Hekimler 40 Z|Mutfak ve kafe 30 O i|WC 16 S i|Arşiv 12 S', '0-1 1-2 1-3 3-4 0-7 2-6 6-5 6-9 7-8', 'ah', 'orman', [['evcikler', { n: 3, m: 'ahsap_cephe' }], ['halka', {}]],
  ['Odadan duyulan ses', function (h) { var k = h.R(62, 74, 1), d = h.R(42, 52, 1); return { s: 'Odada konuşma ' + k + ' dB, duvar sesi ' + d + ' dB azaltıyor. Basit hesapla koridorda kaç dB duyulur?', c: k - d, b: 'dB', t: 0, a: k + ' − ' + d }; }]);
ek('dogumevi', 'sa', 'zor', 'Doğumevi', 'Doğumevi', 3.8, [2, 4], 60, 'ev sıcaklığında doğum ve bebek hastanesi',
  'Aileler doğumu kendi odalarında yaşayacak. Acil girişten ameliyathaneye en kısa yol, ziyaretçiyle kesişmeyen bir yol olmalı.',
  'Giriş ve danışma 60 G|Acil kabul 40 G|Doğum odaları 150 O|Ameliyathane 80 Z|Yenidoğan bakımı 60 Z g|Lohusa odaları 220 Z g|Poliklinik 80 O|Sterilizasyon 30 S i|Mutfak 40 S i|Teknik 60 S', '0-6 1-2 2-3 2-4 4-5 3-7 5-8 7-9 0-5', 'bp', 'kent', [['kavis', { m: 's:beyaz' }], ['heli', {}]],
  ['Yatak sayısı', function (h) { var n = h.R(1500, 4000, 100); return { s: 'Yılda ' + n + ' doğum bekleniyor, ortalama kalış 2 gün ve yatak doluluğu %75. En az kaç yatak gerekir?', c: ce(n * 2 / (365 * .75) - 1e-9), b: 'yatak', t: 0, a: n + ' × 2 ÷ (365 × 0,75), yukarı yuvarla' }; }]);
ek('palyatif', 'sa', 'orta', 'Palyatif bakım evi', 'Bakım Evi', 3.3, [1, 1], 60, 'son dönem hastaları için bahçeli ev',
  'Hastalar yatağından gökyüzünü ve ağaçları görebilmeli, aileleri yanında kalabilmeli. Yapı sakin, alçak ve bahçeyle iç içe olmalı.',
  'Giriş 20 G|Aile salonu 50 O g|Odalar A 120 Z g|Odalar B 120 Z g|Hemşire 18 Z|Sessiz oda 20 O n|Aile mutfağı 24 O i|Banyo 24 S i|Çamaşır ve depo 20 S', '0-1 1-6 1-5 0-4 4-2 4-3 3-7 6-8', 'lam', 'orman', [['yaprak', { n: 5 }], ['suaynasi', {}]],
  ['En uzak oda', function (h) { var n = h.R(8, 16, 2), a = h.R(4, 5, .5); return { s: n + ' oda koridorun tek yanında, her oda ' + h.t(a) + ' m geniş. Hemşire bankosu tam ortada. Hemşire en uçtaki odanın ortasına gitmek için kaç metre yürür?', c: (n / 2 - .5) * a, b: 'm', a: '(' + n / 2 + ' − 0,5) × ' + h.t(a) }; }]);
ek('kaplica', 'sa', 'zor', 'Termal kaplıca', 'Kaplıcası', 4, [1, 2], 70, 'taş kemerli havuzlar ve buhar odaları',
  'Sıcak su kaynağının üstünde bir kaplıca. Havuzlar loş ve taş kaplı, ışık küçük tepe gözlerinden inmeli; soyunma kuru ve ıslak bölümü ayırmalı.',
  'Giriş ve kayıt 50 G|Soyunma kadın 45 S i|Soyunma erkek 45 S i|Büyük havuz 140 O i|Küçük havuz 50 O i|Buhar odası 30 O i|Dinlenme 80 O g|Masaj odaları 60 Z|Çay salonu 50 O g|Makine dairesi 60 S', '0-1 0-2 1-3 2-3 3-4 4-5 3-6 6-7 6-8 3-9', 'ker', 'yamac', [['kubbe', { nx: 3, ny: 2, r: .3, goz: 1, m: 'tas_kum' }], ['havuz', { d: 1, m: '#5fb6b0' }]],
  ['Suyu ılıtmak', function (h) { var t = h.R(55, 75, 5), v = h.R(80, 160, 10); return { s: 'Kaynak ' + t + ' °C, soğuk su 15 °C. ' + v + ' m³ havuzu 38 °C yapmak için kaç m³ kaynak suyu gerekir? (ısı kaybı yok say)', c: v * 23 / (t - 15), b: 'm³', a: v + ' × (38 − 15) ÷ (' + t + ' − 15)' }; }]);
W.STTIP._ek = ek;
if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : (globalThis.__st = globalThis.__st || {}));
