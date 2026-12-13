/* ===================== JÜRİ · ZORLUK SEVİYESİ, HESAP, PLAN KRİTİĞİ, SERT JÜRİ (12.12.2026) =====================
   juri-proje.js'ten sonra yüklenir; A.juriAc'ı sarar. Savunma başında üç seviye:
   · Alıştırma: eski akış (5 soru, 3 seçenek, 45 sn) olduğu gibi çekirdekteki juriAc ile.
   · Normal: 4 seçenekli güçlü çeldiriciler (yakın ama hatalı cevap, başka bir projenin gerçek kararı, gerekçesi kusurlu ama
     somut ve uzun cevap; uzunluklar dengeli), projenin kendi sayılarıyla 2 hesap sorusu, 1 plan kritiği (planda hatayı göster),
     soru başına bir ipucu (yanlış bir seçeneği eler, o sorunun puanı 2/3 ile sınırlanır), geçme 70.
   · Sert: ipucu yok, süreler kısa (25/45/35 sn), süre dolunca cevap kilitlenir, kısmi cevaptan sonra jüri üsteler (takip sorusu;
     doğruysa 2/3), yakın ama hatalı cevap 0, plan kritiğinde tek tıklama, geçme 80. Sert sonuç ayrı tutulur (ls juriSert).
   Hesaplardaki yönetmelik değerleri soru metninde "bu soru için varsayım" diye verilir; yasal değer iddiası yoktur.
   Test: tests/cad-juri-zor.js */
(function () {
'use strict';
var A = window.ATL; if (!A || !A.juriAc || !A.JURI) return;
var $ = A.$, $$ = A.$$, X = A.X, K = A.K, PROJE = A.JURI, D = document;
var eskiJuriAc = A.juriAc;
var tl = function (v, b) { var f = Math.pow(10, b == null ? 2 : b); return String(Math.round(v * f) / f).replace('.', ','); };
var bin = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
var rnd = Math.random, sec1 = function (a) { return a[Math.floor(rnd() * a.length)]; };
var karistir = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

/* ---------------- seviyeler ---------------- */
var SEV = {
  alistirma: { ad: 'Alıştırma', alt: '5 soru · 3 seçenek · 45 sn', aciklama: 'Eski jüri: kavram, işlev, strüktür, bağlam ve yönetmelik.' },
  normal: { ad: 'Normal jüri', alt: '8 soru · 4 seçenek · hesap ve plan kritiği', aciklama: 'Güçlü çeldiriciler, projenin sayılarıyla iki hesap, planda hatayı bulma. Soru başına bir ipucu. Geçme 70.', sure: { metin: 45, hesap: 75, kritik: 60 }, gec: 70 },
  sert: { ad: 'Sert jüri', alt: 'ipucu yok · kısa süre · jüri üsteler', aciklama: 'Süre dolunca cevap kilitlenir, kısmi cevaba takip sorusu gelir, yakın ama hatalı cevap puan almaz, plan kritiğinde tek tıklama. Geçme 80.', sure: { metin: 25, hesap: 45, kritik: 35 }, gec: 80 }
};
var OLC = [['kavram', 'Kavram ve fikir', 15], ['fonksiyon', 'Fonksiyon ve plan şeması', 15], ['struktur', 'Strüktür ve yapım', 12], ['baglam', 'Bağlam ve çevre', 12], ['yonetmelik', 'Yönetmelik ve erişilebilirlik', 8], ['hesap', 'Hesap (imar, merdiven, kaçış)', 14], ['kritik', 'Plan kritiği', 12], ['anlatim', 'Anlatım ve savunma', 6], ['sure', 'Süre kullanımı', 6]];
var JURI = [
  { ad: 'Proje yürütücüsü', kisi: { cins: 'K', ten: '#EBC29E', sac: '#3A2A22', sacTip: 'topuz', gozluk: true, kiyafet: '#2E4A6B' } },
  { ad: 'Yapı hocası', kisi: { cins: 'E', ten: '#E2B48C', sac: '#A8A8A8', gozluk: true, kiyafet: '#3A3A3A' } },
  { ad: 'Davetli mimar', kisi: { cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', sakal: true, kiyafet: '#6B4A2E' } }
];

/* ---------------- brief sayıları ---------------- */
var ESKI_BRIEF = {
  kutuphane: [1000, .4, .9, 2, 650], yurt: [3000, .3, 1.2, 4, 3200], yamac: [800, .25, .5, 2, 220], anaokulu: [2200, .3, .3, 1, 600],
  muze: [6000, .2, .2, 1, 900], afet: [200, .4, .4, 1, 80], tarihi: [2500, .3, .6, 2, 1200], meydan: [6000, .3, .3, 1, 1500],
  ofis: [1500, .5, 2.5, 5, 3600], kres: [1800, .4, .4, 1, 650]
};
var sayi = function (s) { return +String(s).replace(/\./g, '').replace(',', '.'); };
var brief = function (p) {
  if (p._b) return p._b;
  var m = /arsa ([\d.]+) m² · TAKS ([\d,]+) · KAKS ([\d,]+) · (\d+) kat · program ≈ ([\d.]+) m²/.exec(p.ozet || ''), b = null;
  if (m) b = { a: sayi(m[1]), t: sayi(m[2]), k: sayi(m[3]), kat: +m[4], pr: sayi(m[5]) };
  else if (ESKI_BRIEF[p.id]) { var e = ESKI_BRIEF[p.id]; b = { a: e[0], t: e[1], k: e[2], kat: e[3], pr: e[4] }; }
  else b = { a: 1000, t: .4, k: 1, kat: 2, pr: 800 };
  b.konut = /konut|daire|ev\b|evi\b|yurt|bakım/i.test(p.ad + ' ' + p.tur);
  p._b = b; return b;
};
var briefMetin = function (b) { return 'Arsa ' + bin(b.a) + ' m² · TAKS ' + tl(b.t) + ' · KAKS ' + tl(b.k) + ' · ' + b.kat + ' kat · program ≈ ' + bin(b.pr) + ' m²'; };

/* ---------------- gerekçesi kusurlu ama somut cevaplar ---------------- */
var KUSUR = {
  kavram: [
    ['Kavramı cephedeki ritimden çıkardım: önce cepheyi tasarladım, plan cephedeki pencere düzenine göre şekillendi; iç mekân kararları cephenin oranlarını izliyor.', 'Cepheden plana giden süreç kullanıcıyı ve işlevi ikinci plana iter; kavram mekânsal ilişkiyi açıklamalı, yüzeyi değil.'],
    ['Programdaki her birimi ayrı bir kütle olarak ifade ettim; on iki birim on iki ayrı kutu, aralarında kalan boşluklar da ortak alan oluyor, böylece her işlev dışarıdan okunuyor.', 'Her birimi ayrı kutu yapmak bir parçalama, kavram değil; ortak alanın niteliği tanımlanmadı, kabuk ve dolaşım maliyeti de katlanıyor.'],
    ['Referans aldığım ünlü bir projenin plan şemasını bu arsaya uyarladım; o projede çok iyi çalışan avlu ve kütle oranlarını aynen korudum.', 'Referans incelemek iyidir ama bağlamı ve programı farklı bir şemayı aynen taşımak özgün bir fikir değildir.'],
    ['Kavram şeffaflık: bütün cepheleri camla kapattım, içerisi dışarıdan tamamen görünüyor ve yapı her yönden aynı.', 'Şeffaflığı yönden bağımsız cama indirgemek ısı, mahremiyet ve güneş sorunu doğurur; kavram yönlere göre farklılaşmalı.'],
    ['Ana fikir sürdürülebilirlik: çatıya güneş paneli, cepheye yeşil duvar ekledim, yapının geri kalanı alışılmış bir plan.', 'Eklenti teknolojiler kavram değildir; sürdürülebilirlik yönlenme, kütle ve planla başlar.'],
    ['Kütleyi arsanın tam ortasına simetrik oturttum; dört cephe eşit, böylece hiçbir yön diğerinden önemli değil.', 'Simetri tek başına gerekçe değil; yönler, giriş ve çevre birbirinden farklıdır, plan bunu okumalı.']],
  fonksiyon: [
    ['Bütün servis hacimlerini (WC, depo, teknik oda) en iyi manzaralı cepheye topladım; böylece ana mekânlar binanın ortasında, korunaklı kalıyor.', 'Manzara ve gün ışığı ana mekânlara verilir; servisler genellikle arka ve iç bölgelere toplanır.'],
    ['Ziyaretçi, personel ve malzeme aynı ana girişten giriyor; tek giriş kontrolü kolaylaştırıyor ve koridorlar da kısa kalıyor.', 'Tek giriş kontrolü kolaylaştırır ama akışlar çakışır: servis ve malzeme ayrı girişle ayrılmalı.'],
    ['En kalabalık mekânı en üst kata koydum; manzara en iyi orada ve alt katlar sakin kalıyor.', 'Kalabalık mekânı üst kata koymak kaçış, asansör yükü ve erişim sorunu doğurur.'],
    ['Koridoru binanın ortasından geçirip iki yanına oda dizdim; koridor 60 metre olsa da her oda aynı yere açılıyor ve yön bulmak kolay.', 'Uzun ve karanlık orta koridor yön bulmayı zorlaştırır; kaçış mesafesi ve gün ışığı da sorunlu.'],
    ['Islak hacimleri katlarda farklı yerlere dağıttım; her kullanıcı kendine en yakın tuvaleti bulur, tesisat esnek borularla çözülür.', 'Islak hacimler düşeyde üst üste gelmeli; dağınık tesisat şaftı maliyet ve bakım sorunu çıkarır.'],
    ['Gürültülü atölyeyi sessiz çalışma salonunun hemen üstüne koydum; aynı aks üzerinde olduğu için taşıyıcı ve tesisat düzenli kalıyor.', 'Darbe sesi döşemeden aşağı geçer; gürültülü ve sessiz mekân üst üste konmaz ya da yüzer döşemeyle ayrılır.']],
  struktur: [
    ['Üst katta salonu büyütmek için iki kolonu kaldırıp yükü kirişlerle yandaki kolonlara aktardım; alt katın aks düzeni hiç değişmedi.', 'Kolonu kaldırıp yükü kirişe oturtmak (kirişe mesnetlenen kolon) deprem bakımından düzensizliktir; aks sürekliliği bozulur.'],
    ['Zemin katı tamamen camla açıp kolonları incelttim; üst katlar perde duvarlı, böylece zemin hafif görünüyor ve vitrin kesintisiz.', 'Zemin katın üst katlardan çok daha esnek olması yumuşak kat düzensizliğidir; depremde en tehlikeli durumlardan biri.'],
    ['Açıklık 12 metre olduğu için 30 cm yüksekliğinde betonarme kiriş kullandım; tavan yüksekliği böylece korunuyor.', '12 m açıklıkta kiriş yüksekliği kabaca açıklığın 1/10–1/12’si, yani 1 m civarıdır; 30 cm yetersiz.'],
    ['Aks aralığını kat kat değiştirdim: zeminde 8 m, üst katta 5,5 m; kolonlar her katta mekâna göre yer değiştiriyor.', 'Kolonlar katlar boyunca üst üste gelmeli; kayan kolonlar düşey yük aktarımını ve deprem davranışını bozar.'],
    ['Bina uzun bir L planlı; iki kanadı aynı taşıyıcı sistemle bitişik çözdüm, dilatasyona gerek görmedim.', 'Uzun L planlarda kanatlar farklı titreşir; dilatasyon derzi ya da burulma kontrolü gerekir.'],
    ['Perde duvarların hepsini binanın bir köşesine, merdiven çekirdeğinin çevresine topladım; öteki cepheler tamamen serbest.', 'Rijitliği bir köşede toplamak kütle ve rijitlik merkezlerini ayırır, burulma düzensizliği yaratır.']],
  baglam: [
    ['Güney cepheye düşey gölgeleme kanatları koydum; öğle güneşini en iyi düşey kanatlar keser ve cephe ritmi de güçleniyor.', 'Güneyde öğle güneşi yüksektir, yatay saçakla kesilir; düşey kanatlar doğu-batının alçak güneşi içindir.'],
    ['Kuzey cepheye en büyük camları verdim ki yapı kışın güneşten yararlansın ve ısınma gideri düşsün.', 'Kuzeyden doğrudan güneş alınmaz; kış kazancı güneyden gelir, kuzey camı ısı kaybıdır.'],
    ['Hâkim kış rüzgârı yönüne geniş bir açık avlu açtım; yazın serinletiyor, kışın da avlu havalanıyor.', 'Hâkim kış rüzgârına açılan avlu kışın üşütür; avlu kış rüzgârından korunmalı.'],
    ['Yapı komşulardan iki kat yüksek ve cephesi tamamen aynalı cam; çevreyi yansıttığı için bağlama uyuyor.', 'Yansıma ölçek ve saçak hattı sorununu çözmez; aynalı cephe kamaşma ve ısınma da getirir.'],
    ['Mevcut ağaçlar parselin ortasındaydı; onları kesip kenarlara yeni fidanlar diktim, yapıyı ortaya oturttum.', 'Olgun ağaçlar bağlamın en değerli verisidir; kütle onlara göre yerleştirilir.'],
    ['Batı cephesine derin bir yatay saçak koydum; öğleden sonra güneşini saçak keser, iç mekân serin kalır.', 'Batıda güneş alçak açıyla gelir; yatay saçak kesmez, düşey ya da açılı kanat gerekir.']],
  yonetmelik: [
    ['Toplanma salonunun kapılarını içeri açılır yaptım; koridora taşıp kaçan kalabalığın akışını kesmesinler.', 'Kalabalık mekânlarda çıkış kapıları kaçış yönüne, yani dışa açılır.'],
    ['Engelli rampası %12 eğimle girişe bağlanıyor; mesafe kısa olduğu için uzun bir rampaya gerek kalmadı.', 'Kısa rampalarda da eğim erişilebilirlik sınırlarını aşmamalı; %12 tekerlekli sandalye için çok dik.'],
    ['Kaçış merdivenini asansör kuyusuyla aynı kompartımana koydum; böylece ikisi birlikte kullanılabiliyor.', 'Kaçış merdiveni korunumlu ayrı bir yangın kompartımanıdır; asansör kuyusu dumanı taşır.'],
    ['TAKS sınırını biraz aştım ama KAKS sınırının altındayım; toplam alan uygun olduğu için sorun yok.', 'TAKS ve KAKS ayrı sınırlardır; birinin uygun olması ötekinin aşılmasını meşru kılmaz.'],
    ['Engelli tuvaletini bodrum katta, asansörün yanında çözdüm; giriş katındaki tuvaletlerin hepsi standart.', 'Erişilebilir tuvalet kullanıcının bulunduğu katta ve kolay ulaşılır olmalı.'],
    ['Kaçış koridoru genişliğini 80 cm tuttum; koridorlar daha az yer kaplasın, oda alanları büyüsün diye.', 'Kaçış yolları kişi sayısına göre boyutlanır; kamusal yapılarda 80 cm koridor yetersizdir.']]
};

/* ---------------- yakın ama hatalı: doğru cevabın tek bir olgusunu boz ---------------- */
var buyukIlk = function (a, b) { return a.charAt(0) === a.charAt(0).toLocaleUpperCase('tr') ? b.charAt(0).toLocaleUpperCase('tr') + b.slice(1) : b; };
var takas = function (s, a, b) { var re = new RegExp('(' + a + '|' + b + ')', 'gi'); return s.replace(re, function (m) { var lo = m.toLocaleLowerCase('tr'), y = lo.indexOf(a) === 0 ? b + lo.slice(a.length) : a + lo.slice(b.length); return buyukIlk(m, y); }); };
var BOZ = [
  { re: /(kuzey|güney)/i, f: function (s) { return takas(s, 'kuzey', 'güney'); }, n: 'Yönler ters çevrilmiş: kuzey ve güney yer değiştirince güneş ve ışık kararı tersine işler.' },
  { re: /(doğu|batı)/i, f: function (s) { return takas(s, 'doğu', 'batı'); }, n: 'Doğu ile batı yer değiştirmiş: alçak sabah ve akşam güneşine karşı karar yanlış cepheye uygulanıyor.' },
  { re: /(yatay|düşey) (saçak|kanat|gölge|lamel|güneş)/i, f: function (s) { return takas(s, 'yatay', 'düşey'); }, n: 'Gölgeleme ya da öğe türü ters: yatay ve düşey öğeler aynı güneşi kesmez.' },
  { re: /dışa açılır/i, f: function (s) { return s.replace(/dışa açılır/gi, 'içe açılır'); }, n: 'Kaçış kapıları kaçış yönüne, yani dışa açılmalı.' },
  { re: /eşiksiz/i, f: function (s) { return s.replace(/eşiksiz/gi, 'tek basamaklı'); }, n: 'Erişilebilir girişte basamak olmaz; bir basamak bile tekerlekli sandalyeyi durdurur.' },
  { re: /iki (ayrı |yönlü |geniş )?(kaçış|çıkış)/i, f: function (s) { return s.replace(/iki (ayrı |yönlü |geniş )?(kaçış|çıkış)/i, 'tek $2'); }, n: 'Kalabalık ya da uzun kaçış yollarında tek çıkış yetmez; iki yönlü kaçış gerekir.' },
  { re: /%\s?6/, f: function (s) { return s.replace(/%\s?6/, '%14'); }, n: 'Rampa eğimi erişilebilirlik için çok dik.' },
  { re: /1\/(\d+)/, f: function (s) { return s.replace(/1\/(\d+)/g, function (m, n) { return '1/' + (n * 3); }); }, n: 'Ön boyut oranı gerçekçi değil: bu oranla eleman çok ince kalır.' },
  { re: /aks (\d+(?:,\d+)?) m/i, f: function (s) { return s.replace(/aks (\d+(?:,\d+)?) m/i, function (m, v) { return 'aks ' + tl(sayi(v) * 2.6, 1) + ' m'; }); }, n: 'Aks aralığı bu taşıyıcı sistem ve açıklıkla uyuşmuyor; ön boyut yanlış.' },
  { re: /lamine/i, f: function (s) { return s.replace(/lamine( güvenlik)? camı?/i, 'düz float cam').replace(/lamine/i, 'düz float'); }, n: 'Çocuk ve kalabalık alanlarında kırılınca dağılmayan güvenlik camı gerekir; düz cam tehlikeli.' }
];
var boz = function (metin) {
  for (var i = 0; i < BOZ.length; i++) { if (!BOZ[i].re.test(metin)) continue; var y = BOZ[i].f(metin); if (y !== metin) return [y, BOZ[i].n]; }
  return null;
};

/* ---------------- başka projenin gerçek kararı (özne ad bu projeye uyarlanır) ---------------- */
var OZNE = /^([A-ZÇĞİÖŞÜ][^,.;:]{0,24}), /;
var ozne = function (s) { var m = OZNE.exec(s); return m && m[1].split(' ').length <= 3 ? m[1] : null; };
/* özne adı ("Bakım evi, …") atılır: bütün seçenekler aynı biçimde başlar, program adı ele vermez */
var GENEL_OZNE = /^(yapı|bina|proje|ev|kütle)$/i;
var ozneAt = function (s, pr) {
  var oz = ozne(s); if (!oz) return s;
  var ilk = oz.split(' ')[0].toLocaleLowerCase('tr'), kok = ilk.slice(0, Math.min(4, ilk.length)), ad = pr ? (pr.ad + ' ' + pr.tur).toLocaleLowerCase('tr') : '';
  if (!GENEL_OZNE.test(ilk) && !(ad && ad.indexOf(kok) >= 0)) return s;   /* "Betonarme çerçeve, …" gibi içerik öznesi kalır */
  return 'Proje, ' + s.slice(oz.length + 2);
};
var kategori = function (o) { return String(o.tur || '').split(/\s*·\s*/)[0].split(/[-\s]/)[0]; };
var tuzak = function (p, q, hedefUz) {
  var aday = [], kat = kategori(p);
  PROJE.forEach(function (o) {
    if (o === p || !o.s) return;
    o.s.forEach(function (qq) {
      if (qq.olc !== q.olc || !qq.c || !qq.c[0]) return;
      var t = qq.c[0][0]; if (!t || t === q.c[0][0]) return;
      aday.push({ t: ozneAt(t, o), p: o, ayni: kategori(o) === kat });
    });
  });
  if (!aday.length) return null;
  /* önce aynı yapı ailesinden (konut, eğitim, kamu…), sonra uzunluğu en yakın olanlar */
  if (aday.some(function (x) { return x.ayni; })) aday = aday.filter(function (x) { return x.ayni; });
  aday.sort(function (a, b) { return Math.abs(a.t.length - hedefUz) - Math.abs(b.t.length - hedefUz); });
  var x = sec1(aday.slice(0, 6));
  return [x.t, 'Bu karar başka bir projeye ait (' + x.p.ad + '); bu projenin programı ve briefiyle örtüşmüyor. Kendi projeni savun.'];
};
var kusurlu = function (olc, hedefUz) {
  var L = (KUSUR[olc] || KUSUR.kavram).slice().sort(function (a, b) { return Math.abs(a[0].length - hedefUz) - Math.abs(b[0].length - hedefUz); });
  return sec1(L.slice(0, 3));
};

/* metin sorusunu dört seçenekli yap: [metin, puan, geri bildirim, tür] */
var zorla = function (p, q, sev) {
  var dogru = q.c[0], dm = ozneAt(dogru[0], p), uz = dm.length, out = [[dm, 3, dogru[2], 'dogru']];
  var bz = boz(dm);
  if (bz) out.push([bz[0], sev === 'sert' ? 0 : 1, 'Yakın ama hatalı. ' + bz[1], 'yakin']);
  else out.push([q.c[1][0], 1, q.c[1][2], 'kismi']);
  var ku = kusurlu(q.olc, uz); out.push([ku[0], 0, ku[1], 'kusur']);
  /* üretilmiş projelerde sorular geneldir: başka projenin kararı güçlü bir tuzaktır. El yazımı 10 projede soru özeldir
     (ör. "14 m açıklığı nasıl taşıyorsun?"), başka projenin cevabı konu dışı kalır; orada kısmi ya da zayıf cevap gelir. */
  var tz = /^j\d/.test(p.id) ? tuzak(p, q, uz) : null;
  if (tz) out.push([tz[0], 0, tz[1], 'tuzak']);
  else if (bz) out.push([q.c[1][0], 1, q.c[1][2], 'kismi']);
  else out.push([q.c[2][0], 0, q.c[2][2], 'zayif']);
  return { kim: q.kim, olc: q.olc, soru: q.soru, c: out, tur: 'metin', kaynak: q };
};

/* ---------------- hesap soruları (projenin kendi sayılarıyla) ---------------- */
var ayri = function (dogru, yanlis) { var g = {}, o = []; g[dogru[0]] = 1; yanlis.forEach(function (y) { if (!g[y[0]]) { g[y[0]] = 1; o.push(y); } }); return [dogru].concat(o).slice(0, 4); };
var HESAP = {
  taks: function (p, b) {
    var tb = b.a * b.t, to = b.a * b.k;
    return { olc: 'hesap', kim: 1, soru: 'Brief: arsa ' + bin(b.a) + ' m², TAKS ' + tl(b.t) + ', KAKS ' + tl(b.k) + '. İzin verilen en çok taban alanı ve toplam inşaat alanı nedir?',
      c: ayri(['Taban ' + bin(tb) + ' m², toplam ' + bin(to) + ' m²', 3, 'Taban = arsa × TAKS, toplam = arsa × KAKS.'],
        [['Taban ' + bin(to) + ' m², toplam ' + bin(tb) + ' m²', 0, 'TAKS ile KAKS yer değiştirmiş: taban alanını TAKS, toplam alanı KAKS sınırlar.'],
         ['Taban ' + bin(tb) + ' m², toplam ' + bin(tb * b.kat) + ' m²', 1, 'Taban doğru; ama toplam alanı kat sayısı değil KAKS sınırlar (arsa × KAKS).'],
         ['Taban ' + bin(tb / b.kat) + ' m², toplam ' + bin(to) + ' m²', 1, 'Toplam doğru; taban alanı kat sayısına bölünmez, arsa × TAKS’tır.'],
         ['Taban ' + bin(b.a * (b.t + b.k)) + ' m², toplam ' + bin(to * b.kat) + ' m²', 0, 'Katsayılar toplanmaz ve KAKS kat sayısıyla çarpılmaz.'],
         ['Taban ' + bin(b.a) + ' m², toplam ' + bin(to) + ' m²', 0, 'Arsanın tamamına yapı oturtulamaz; taban alanını TAKS sınırlar.'],
         ['Taban ' + bin(tb) + ' m², toplam ' + bin(to * 2) + ' m²', 0, 'Toplam alanı KAKS sınırlar: arsa × KAKS.'],
         ['Taban ' + bin(tb * 2) + ' m², toplam ' + bin(to * 2) + ' m²', 0, 'İki değer de iki katı alınmış; arsa × TAKS ve arsa × KAKS.']]) };
  },
  emsal: function (p, b) {
    var n = Math.max(1, Math.ceil(b.k / b.t - 1e-9)), to = b.a * b.k;
    return { olc: 'hesap', kim: 1, soru: 'TAKS ' + tl(b.t) + ', KAKS ' + tl(b.k) + '. Her katta tabanın tamamını kullanırsan, izin verilen toplam alana (' + bin(to) + ' m²) ulaşmak için en az kaç kat gerekir?',
      c: ayri([n + ' kat', 3, 'Kat sayısı = KAKS ÷ TAKS = ' + tl(b.k / b.t) + ' → yukarı yuvarlanır: ' + n + '.'],
        [[(n + 1) + ' kat', 0, 'Bir kat fazla: KAKS ÷ TAKS yukarı yuvarlanır, bir kat daha eklenmez.'],
         [Math.max(1, n - 1) + ' kat', 1, 'Aşağı yuvarlamışsın; bu kat sayısıyla izin verilen toplam alana ulaşılmaz.'],
         [Math.max(1, Math.round(b.k * b.t * 10)) + ' kat', 0, 'TAKS ile KAKS çarpılmaz; oranları alınır (KAKS ÷ TAKS).'],
         [(n + 2) + ' kat', 0, 'Kat sayısı KAKS ÷ TAKS’tan çıkar; fazla kat emsali aşar.'],
         [(n + 3) + ' kat', 0, 'Kat sayısı KAKS ÷ TAKS’tan çıkar; fazla kat emsali aşar.']]) };
  },
  otopark: function (p, b) {
    var m2 = b.konut ? 0 : 80, alan = b.pr, dog;
    if (b.konut) { var d = Math.max(2, Math.round(alan / 95)); dog = d; return { olc: 'hesap', kim: 2, soru: 'Bu soru için varsayım: konutta her daire için 1 araç, ayrıca her 10 araç için 1 misafir yeri (yukarı yuvarlanır). Projede ' + d + ' bağımsız birim var. Kaç otopark yeri gerekir?',
      c: ayri([(d + Math.ceil(d / 10)) + ' araç', 3, d + ' daire + ' + Math.ceil(d / 10) + ' misafir = ' + (d + Math.ceil(d / 10)) + '.'],
        [[d + ' araç', 1, 'Daireleri saydın ama misafir payını eklemedin.'], [(d + Math.floor(d / 10)) + ' araç', 1, 'Misafir payı yukarı yuvarlanır.'], [Math.ceil(alan / 80) + ' araç', 0, 'Konutta varsayım daire başına; alan bölmesi ticari yapılar içindir.'], [(d * 2) + ' araç', 0, 'Daire başına 2 değil 1 araç varsayıldı.'], [(d + Math.ceil(d / 10) + 2) + ' araç', 0, 'Hesap ' + (d + Math.ceil(d / 10)) + ' veriyor: daire sayısı + misafir payı.'], [Math.max(1, d - 1) + ' araç', 0, 'Her daireye bir araç; eksik saydın.']]) }; }
    dog = Math.ceil(alan / m2);
    return { olc: 'hesap', kim: 2, soru: 'Bu soru için varsayım: her ' + m2 + ' m² inşaat alanı için 1 araç (yukarı yuvarlanır). Toplam inşaat alanı ≈ ' + bin(alan) + ' m². Kaç otopark yeri gerekir?',
      c: ayri([dog + ' araç', 3, bin(alan) + ' ÷ ' + m2 + ' = ' + tl(alan / m2, 1) + ' → yukarı yuvarlanır: ' + dog + '.'],
        [[Math.floor(alan / m2) + ' araç', 1, 'Aşağı yuvarlamışsın; kesir bir araç yeri daha demektir.'], [Math.ceil(alan / (m2 * 2)) + ' araç', 0, 'Bölen ' + m2 + ' m²; iki katını almışsın.'], [Math.ceil(b.a * b.t / m2) + ' araç', 0, 'Yalnız taban alanını saydın; varsayım toplam inşaat alanı içindir.'], [(dog + 3) + ' araç', 0, 'Hesap ' + dog + ' veriyor; fazla yer maliyet ve alan kaybıdır.'], [(dog + 1) + ' araç', 0, 'Bir fazla: ' + bin(alan) + ' ÷ ' + m2 + ' yukarı yuvarlanınca ' + dog + '.'], [(dog + 2) + ' araç', 0, 'Hesap ' + dog + ' veriyor.']]) };
  },
  merdiven: function () {
    var H = sec1([288, 297, 306, 315, 324, 333, 342, 360]), n = Math.round(H / 17.5), r = H / n, bb = 63 - 2 * r;
    return { olc: 'hesap', kim: 1, soru: 'Kat yüksekliği ' + H + ' cm, ' + n + ' rıht. Rıht yüksekliği kaç cm olur ve 2r + b = 63 cm kuralına göre basamak genişliği (b) ne olmalı?',
      c: ayri(['r ≈ ' + tl(r, 1) + ' cm, b ≈ ' + tl(bb, 1) + ' cm', 3, 'r = ' + H + ' ÷ ' + n + ' = ' + tl(r, 1) + '; b = 63 − 2 × ' + tl(r, 1) + ' = ' + tl(bb, 1) + '.'],
        [['r ≈ ' + tl(r, 1) + ' cm, b ≈ ' + tl(63 - r, 1) + ' cm', 1, 'Rıht doğru; ama kural 2r + b: rıht iki kez sayılır.'],
         ['r ≈ ' + tl(H / (n - 1), 1) + ' cm, b ≈ ' + tl(63 - 2 * H / (n - 1), 1) + ' cm', 0, 'Rıht sayısına değil basamak sayısına bölmüşsün; kat yüksekliği rıht sayısına bölünür.'],
         ['r ≈ ' + tl(r, 1) + ' cm, b ≈ ' + tl((63 - r) / 2, 1) + ' cm', 0, 'Basamak genişliği 63 − 2r’dir; bu değer konforlu bir basamak vermez.'],
         ['r ≈ ' + tl(r + 2, 1) + ' cm, b ≈ ' + tl(63 - 2 * (r + 2), 1) + ' cm', 0, 'Rıht hesabı yanlış: ' + H + ' ÷ ' + n + '.']]) };
  },
  kacis: function () {
    var lim = 30, d1 = sec1([6, 8, 9, 11]), d2 = sec1([19, 22, 24, 27]), top = d1 + d2, uy = top <= lim;
    return { olc: 'hesap', kim: 1, soru: 'Bu soru için varsayım: tek yönlü kaçışta en uzak noktadan korunumlu merdivene yürüme mesafesi en çok ' + lim + ' m. En uzak köşeden oda kapısına ' + d1 + ' m, kapıdan koridor boyunca merdivene ' + d2 + ' m. Durum ne?',
      c: ayri(uy ? ['Uygun: toplam ' + top + ' m ≤ ' + lim + ' m', 3, 'Kaçış mesafesi en uzak noktadan, oda içi dahil, yürüme yolu boyunca ölçülür: ' + d1 + ' + ' + d2 + ' = ' + top + ' m.'] : ['Uygun değil: toplam ' + top + ' m > ' + lim + ' m; ikinci kaçış yönü ya da merdiveni yaklaştırmak gerekir', 3, 'Kaçış mesafesi oda içi dahil yürüme yolu boyunca ölçülür: ' + d1 + ' + ' + d2 + ' = ' + top + ' m.'],
        [[uy ? 'Uygun değil: toplam ' + (top + 6) + ' m > ' + lim + ' m' : 'Uygun: yalnız koridor sayılır, ' + d2 + ' m ≤ ' + lim + ' m', 0, 'Oda içindeki yol da kaçış mesafesine dahildir ve ölçü yürüme yolu boyuncadır.'],
         ['Uygun: kuş uçuşu mesafe ' + Math.round(Math.hypot(d1, d2 * .7)) + ' m', 0, 'Kaçış mesafesi kuş uçuşu değil, yürüme yolu boyunca ölçülür.'],
         ['Yalnız merdiven sayısı önemli; mesafe kuralı yok', 0, 'Mesafe ve kaçış yönü sayısı birlikte denetlenir.'],
         [uy ? 'Uygun ama sınırın tam üstünde: ' + lim + ' m' : 'Uygun değil: toplam ' + (top - 3) + ' m', 1, 'Yön doğru, toplam yanlış: ' + d1 + ' + ' + d2 + ' = ' + top + '.']]) };
  },
  gabari: function () {
    var W = sec1([7, 8, 10, 12, 15]), hk = sec1([3, 3.2, 3.5]), Hm = 1.5 * W + 5, n = Math.floor(Hm / hk + 1e-9);
    return { olc: 'hesap', kim: 2, soru: 'Bu soru için plan notu: yapı yüksekliği ≤ 1,5 × yol genişliği + 5 m. Yol ' + W + ' m, kat yüksekliği ' + tl(hk, 1) + ' m. En çok kaç kat yapılabilir?',
      c: ayri([n + ' kat (yükseklik sınırı ' + tl(Hm, 1) + ' m)', 3, '1,5 × ' + W + ' + 5 = ' + tl(Hm, 1) + ' m; ÷ ' + tl(hk, 1) + ' = ' + tl(Hm / hk, 2) + ' → aşağı yuvarlanır: ' + n + '.'],
        [[(n + 1) + ' kat (yükseklik sınırı ' + tl(Hm, 1) + ' m)', 0, 'Yukarı yuvarlamışsın; sınırı aşan kat yapılamaz.'], [Math.floor((1.5 * W) / hk) + ' kat (yükseklik sınırı ' + tl(1.5 * W, 1) + ' m)', 1, '+5 m’yi unuttun.'], [Math.floor((1.5 * (W + 5)) / hk) + ' kat (yükseklik sınırı ' + tl(1.5 * (W + 5), 1) + ' m)', 0, '5 m 1,5 ile çarpılmaz; formül 1,5 × yol + 5.'], [Math.floor(W / hk) + ' kat (yükseklik sınırı ' + W + ' m)', 0, 'Yükseklik yol genişliğine eşit değil; plan notundaki formülü kullan.']]) };
  }
};
var hesaplar = function (p, b) {
  var bir = p.sv >= 2 && /^j\d/.test(p.id) ? (b.k / b.t > 1.05 ? 'emsal' : 'otopark') : 'taks';
  var iki = sec1(['merdiven', 'kacis', 'gabari', bir === 'otopark' ? 'merdiven' : 'otopark'].filter(function (x) { return x !== bir; }));
  return [bir, iki].map(function (t) { var q = HESAP[t](p, b); q.tur = 'hesap'; q.id = t; q.c = q.c.map(function (c) { return [c[0], c[1], c[2], c[1] === 3 ? 'dogru' : c[1] ? 'kismi' : 'yanlis']; }); return q; });
};

/* ---------------- plan kritiği: tek hatalı plan, hatayı tıkla ---------------- */
var duvar = function (x1, y1, x2, y2) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" class="pk-d"/>'; };
var kapi = function (x, y, yon, w, ac, lb) { /* yon: 'y' (yatay duvar) | 'd' (düşey); ac: ±1 açıldığı taraf; menteşe x−w/2 ya da y−w/2 */
  var s = '';
  if (yon === 'y') s += '<path d="M' + (x - w / 2) + ' ' + y + 'H' + (x + w / 2) + '" class="pk-bos"/><path d="M' + (x - w / 2) + ' ' + y + 'v' + (ac * w) + '" class="pk-k"/><path d="M' + (x - w / 2) + ' ' + (y + ac * w) + 'A' + w + ' ' + w + ' 0 0 ' + (ac > 0 ? 0 : 1) + ' ' + (x + w / 2) + ' ' + y + '" class="pk-ka"/>';
  else s += '<path d="M' + x + ' ' + (y - w / 2) + 'V' + (y + w / 2) + '" class="pk-bos"/><path d="M' + x + ' ' + (y - w / 2) + 'h' + (ac * w) + '" class="pk-k"/><path d="M' + (x + ac * w) + ' ' + (y - w / 2) + 'A' + w + ' ' + w + ' 0 0 ' + (ac > 0 ? 1 : 0) + ' ' + x + ' ' + (y + w / 2) + '" class="pk-ka"/>';
  if (lb) s += '<text x="' + (yon === 'y' ? x : x + (ac > 0 ? -10 : 10)) + '" y="' + (yon === 'y' ? y + (ac > 0 ? -7 : 14) : y + 4) + '" class="pk-o" text-anchor="' + (yon === 'y' ? 'middle' : ac > 0 ? 'end' : 'start') + '">' + lb + '</text>';
  return s;
};
var ciftKapi = function (x, y, w, ac) { var h = w / 2; return '<path d="M' + x + ' ' + (y - h) + 'V' + (y + h) + '" class="pk-bos"/><path d="M' + x + ' ' + (y - h) + 'h' + (ac * h) + 'M' + x + ' ' + (y + h) + 'h' + (ac * h) + '" class="pk-k"/><path d="M' + (x + ac * h) + ' ' + (y - h) + 'A' + h + ' ' + h + ' 0 0 ' + (ac > 0 ? 1 : 0) + ' ' + x + ' ' + y + 'M' + (x + ac * h) + ' ' + (y + h) + 'A' + h + ' ' + h + ' 0 0 ' + (ac > 0 ? 0 : 1) + ' ' + x + ' ' + y + '" class="pk-ka"/>'; };
var pencere = function (x1, y1, x2, y2) { var d = x1 === x2 ? [3, 0] : [0, 3]; return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" class="pk-pb"/><path d="M' + (x1 - d[0]) + ' ' + (y1 - d[1]) + 'L' + (x2 - d[0]) + ' ' + (y2 - d[1]) + 'M' + (x1 + d[0]) + ' ' + (y1 + d[1]) + 'L' + (x2 + d[0]) + ' ' + (y2 + d[1]) + '" class="pk-p"/>'; };
var oda = function (x, y, ad, ol) { return '<text x="' + x + '" y="' + y + '" class="pk-a" text-anchor="middle">' + ad + '</text>' + (ol ? '<text x="' + x + '" y="' + (y + 15) + '" class="pk-o" text-anchor="middle">' + ol + '</text>' : ''); };
var KRITIK = [
  /* konut planı: 12 × 7,6 m; 1 birim = 2 cm */
  { tip: 'konut', id: 'pencere', h: [20, 260, 240, 140], n: 'Yatak odası 2’nin hiç penceresi yok. Yaşama ve uyku mekânları doğal ışık ve havalandırma almalı; iç oda yatak odası olamaz.' },
  { tip: 'konut', id: 'kapi60', h: [170, 135, 70, 45], n: 'Yatak odası 1’in kapısı 60 cm. Oda kapıları 80–90 cm olmalı; 60 cm eşya taşımayı ve tekerlekli sandalyeyi engeller.' },
  { tip: 'konut', id: 'kolon', h: [500, 228, 60, 46], n: 'Salon ile antre arasındaki geçişin tam ortasında kolon var: açıklık ikiye bölünüyor. Kolon aksı duvar içine ya da açıklığın kenarına alınmalı.' },
  { tip: 'konut', id: 'dar', h: [20, 295, 240, 105], n: 'Yatak odası 2’nin dar kenarı 2,10 m. Konut yönetmeliklerinde yatak odası için yaygın alt sınır yaklaşık 2,50 m; bu genişlikte yatak ile geçiş birlikte sığmaz.' },
  /* kamusal plan */
  { tip: 'kamu', id: 'ice', h: [366, 100, 70, 80], n: 'Okuma salonunun ana çıkış kapısı salona doğru (içe) açılıyor. Kalabalık mekânlarda çıkış kapıları kaçış yönüne, dışa açılır.' },
  { tip: 'kamu', id: 'koridor', h: [180, 255, 220, 60], n: 'Kamusal koridor 0,90 m yazılmış. Kalabalık kullanımda kaçış koridoru bunun çok üstünde olmalı; 0,90 m iki kişinin karşılaşmasına bile dar.' },
  { tip: 'kamu', id: 'ewc', h: [400, 310, 80, 90], n: 'Engelli WC 1,20 × 1,50 m. 150 cm çaplı dönüş dairesi bu odaya sığmaz; erişilebilir WC bunun belirgin biçimde üstünde olmalı.' },
  { tip: 'kamu', id: 'tek', h: [20, 20, 380, 240], n: 'Büyük okuma salonunun tek bir çıkışı var. Kalabalık mekânda birbirinden uzak en az iki çıkış gerekir.' },
  { tip: 'kamu', id: 'girisIce', h: [586, 100, 64, 80], n: 'Binanın ana giriş kapısı içe açılıyor. Kamusal yapıda kaçış yolu üstündeki dış kapı dışa açılmalı.' }
];
var planCiz = function (kr) {
  var s = '<svg class="pk" viewBox="0 0 660 420" role="img" aria-label="Plan kritiği: hatayı bul ve üstüne tıkla"><rect x="0" y="0" width="660" height="420" fill="#FBF8F1"/>', h = kr.id;
  if (kr.tip === 'konut') {
    var ay = h === 'dar' ? 295 : 260;
    s += duvar(20, 20, 620, 20) + duvar(620, 20, 620, 400) + duvar(620, 400, 20, 400) + duvar(20, 400, 20, 20);
    s += duvar(260, 20, 260, 400) + duvar(20, 170, 260, 170) + duvar(20, ay, 260, ay) + duvar(150, 170, 150, ay) + duvar(260, 250, 620, 250) + duvar(440, 250, 440, 400);
    s += kapi(205, 170, 'y', h === 'kapi60' ? 30 : 45, -1, h === 'kapi60' ? '60' : '90') + kapi(205, ay, 'y', 45, 1, '90') + kapi(150, 205, 'd', 40, -1, '80') + kapi(260, 205, 'd', 45, 1, '90') + kapi(440, 330, 'd', 40, -1, '80');
    s += '<path d="M480 250H580" class="pk-bos"/>' + kapi(530, 400, 'y', 50, -1, '100');
    if (h === 'kolon') s += '<rect x="521" y="241" width="18" height="18" class="pk-kol"/>';
    s += pencere(20, 60, 20, 140) + (h === 'pencere' ? '' : pencere(20, ay + 30, 20, 380)) + pencere(340, 20, 560, 20) + pencere(300, 400, 400, 400) + pencere(620, 290, 620, 360) + pencere(20, 195, 20, 240);
    s += oda(140, 100, 'YATAK ODASI 1', '4,80 × 3,00') + oda(85, 220, 'BANYO', '2,60 × ' + (h === 'dar' ? '2,50' : '1,80')) + oda(205, 240, 'HOL') + oda(140, ay + (400 - ay) / 2, 'YATAK ODASI 2', h === 'dar' ? '4,80 × 2,10' : '4,80 × 2,80') + oda(440, 140, 'SALON', '7,20 × 4,60') + oda(350, 320, 'MUTFAK', '3,60 × 3,00') + oda(530, 320, 'ANTRE');
  } else {
    s += duvar(20, 20, 620, 20) + duvar(620, 20, 620, 400) + duvar(620, 400, 20, 400) + duvar(20, 400, 20, 20);
    s += duvar(400, 20, 400, 260) + duvar(20, 260, 620, 260) + duvar(20, 310, 620, 310) + duvar(180, 310, 180, 400) + duvar(290, 310, 290, 400) + duvar(400, 310, 400, 400) + duvar(480, 310, 480, 400);
    s += ciftKapi(400, 140, 60, h === 'ice' ? -1 : 1) + ciftKapi(620, 140, 60, h === 'girisIce' ? -1 : 1);
    if (h !== 'tek') s += kapi(80, 260, 'y', 45, 1, '100');
    s += '<path d="M500 260H600" class="pk-bos"/>';
    s += kapi(100, 310, 'y', 40, 1, '90') + kapi(235, 310, 'y', 40, 1, '90') + kapi(345, 310, 'y', 40, 1, '90') + kapi(440, 310, 'y', 40, 1, '90') + kapi(550, 310, 'y', 40, 1, '100');
    s += '<path d="M500 395h100M500 375h100M500 355h100M500 335h100M520 395v-70" class="pk-m"/>';
    s += pencere(20, 60, 20, 220) + pencere(80, 20, 340, 20) + pencere(440, 20, 580, 20) + pencere(20, 330, 20, 380);
    s += oda(210, 140, 'OKUMA SALONU', '7,60 × 4,80 · 80 kişi') + oda(510, 110, 'FUAYE') + oda(300, 290, h === 'koridor' ? 'KORİDOR 0,90 m' : 'KORİDOR 1,80 m') + oda(100, 360, 'OFİS') + oda(235, 360, 'WC K') + oda(345, 360, 'WC E') + oda(440, 350, 'ENG. WC', h === 'ewc' ? '1,20 × 1,50' : '2,00 × 1,80') + oda(560, 300, '');
    s += '<text x="550" y="410" class="pk-o" text-anchor="middle">kaçış merdiveni</text>';
  }
  s += '<g class="pk-cev" hidden><rect x="' + kr.h[0] + '" y="' + kr.h[1] + '" width="' + kr.h[2] + '" height="' + kr.h[3] + '" rx="10"/></g><circle class="pk-tik" r="9" hidden/></svg>';
  return s;
};
var kritikSoru = function (p, b) {
  var L = KRITIK.filter(function (k) { return k.tip === (b.konut ? 'konut' : 'kamu'); }), kr = sec1(L);
  return { olc: 'kritik', kim: 2, tur: 'kritik', kr: kr, soru: (b.konut ? 'Jüri bir daire planını gösteriyor' : 'Jüri yapının zemin kat planını gösteriyor') + ': “Bu planda bir hata var; ölçüler ve kapılar dahil. Göster bakalım.” Hatanın üstüne tıkla.' };
};

/* ---------------- takip sorusu (sert jüri, kısmi cevaptan sonra) ---------------- */
var TAKIP = { kavram: 'Bu bir başlangıç. Fikrin plana nasıl yansıdığını somut olarak söyle.', fonksiyon: 'Eksik kaldı. Akışı ve gerekçesini tam olarak anlat.', struktur: 'Sistem adı yetmez. Aks, açıklık ve gerekçe nedir?', baglam: 'Hangi veriye dayanıyorsun? Kararını somutlaştır.', yonetmelik: 'Bu yetmez. Somut olarak ne yaptın, hangi kuralı uyguladın?', hesap: 'Sonucu nasıl buldun? Doğru hesabı göster.' };
var takip = function (p, q) {
  var d = q.c.filter(function (c) { return c[3] === 'dogru'; })[0], ku = q.olc === 'hesap' ? null : kusurlu(q.olc, d[0].length), tz = q.olc === 'hesap' || !/^j\d/.test(p.id) ? null : tuzak(p, q.kaynak || q, d[0].length);
  var c = [[d[0], 2, 'Jüri bu kez ikna oldu; ama ilk cevapta söylemeliydin.', 'dogru']];
  if (ku) c.push([ku[0], 0, ku[1], 'kusur']); if (tz) c.push([tz[0], 0, tz[1], 'tuzak']);
  else if (ku) { var k2 = (KUSUR[q.olc] || KUSUR.kavram).filter(function (x) { return x[0] !== ku[0]; }); var y = sec1(k2); c.push([y[0], 0, y[1], 'kusur']); }
  if (q.olc === 'hesap') q.c.filter(function (x) { return x[3] !== 'dogru' && x[3] !== 'secili'; }).slice(0, 2).forEach(function (x) { c.push([x[0], 0, x[2], 'yanlis']); });
  return { kim: q.kim, olc: q.olc, soru: TAKIP[q.olc] || TAKIP.kavram, c: c, tur: 'takip' };
};

/* ---------------- sahne (çekirdekteki jüri odasıyla aynı çizim) ---------------- */
var sahne = function (p, kim) {
  var s = '<svg class="at-ju-s" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1000" height="420" fill="#E9E3D6"/><rect y="330" width="1000" height="90" fill="#CBBEA2"/>';
  [60, 230, 400].forEach(function (x, i) { s += '<g transform="translate(' + x + ' 50)"><rect width="150" height="200" fill="#F4F0E4" stroke="#8A7A64"/><path d="' + p.plan + '" transform="translate(-5 ' + (i * 20) + ') scale(.8)" fill="none" stroke="' + p.renk + '" stroke-width="3"/><rect x="100" y="175" width="44" height="18" fill="' + p.renk + '"/></g>'; });
  s += '<g class="lxk at-ju-ogr">' + A.kisi({ x: 300, y: 405, olcek: .55, cins: 'K', ten: '#E7BD98', sac: '#4A3426', sacTip: 'topuz', kiyafet: '#3E6A8A', kol: 'isaret', ifade: 'endise' }) + '</g>';
  s += '<rect x="580" y="300" width="380" height="20" fill="#5A3E2A"/><path d="M600 320v80M940 320v80" stroke="#5A3E2A" stroke-width="10"/>';
  JURI.forEach(function (j, i) { s += '<g class="lxk at-ju-k' + (i === kim ? ' talk' : '') + '" data-j="' + i + '">' + A.kisi(Object.assign({ x: 650 + i * 120, y: 320, olcek: .5, flip: true, ifade: i === kim ? 'ciddi' : 'normal' }, j.kisi)) + '</g>'; });
  s += '<g transform="translate(520 330)"><rect width="50" height="30" fill="#F4F0E4" stroke="#6B5A44"/><path d="M8 30V12l17-10 17 10v18" fill="#E8DCC4" stroke="#6B5A44"/></g>';
  return s + '</svg>';
};

/* ---------------- soru seti ---------------- */
var soruSeti = function (p, sev) {
  var b = brief(p), metin = p.s.map(function (q) { return zorla(p, q, sev); }), h = hesaplar(p, b), k = kritikSoru(p, b);
  /* sıra: kavram, işlev, hesap 1, strüktür, plan kritiği, bağlam, hesap 2, yönetmelik */
  var by = {}; metin.forEach(function (q) { by[q.olc] = q; });
  return [by.kavram, by.fonksiyon, h[0], by.struktur, k, by.baglam, h[1], by.yonetmelik].filter(Boolean);
};

/* ---------------- savunma ---------------- */
var CSS = '.jz-sv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:4px 0 12px}.jz-sv button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;padding:12px 14px;border:1.5px solid var(--line);border-radius:14px;background:var(--kart);cursor:pointer}.jz-sv button b{font-size:15px;color:var(--lac)}.jz-sv button small{font:600 11px var(--mono);color:var(--kir);text-transform:uppercase;letter-spacing:.03em}.jz-sv button span{font-size:13px;color:var(--muted);line-height:1.35}.jz-sv button[aria-pressed=true]{border-color:var(--lac);box-shadow:0 0 0 3px rgba(22,50,92,.12)}.jz-sv button:hover{border-color:var(--lac)}' +
  '.jz-brief{font:600 12.5px var(--mono);color:var(--lac);background:#F1ECE0;border-radius:10px;padding:8px 10px;margin:8px 0}.jz-ip{margin:10px 0 0;border:1.5px dashed var(--line);background:none;border-radius:999px;padding:6px 14px;font-weight:600;color:var(--muted);cursor:pointer}.jz-ip:disabled{opacity:.5;cursor:default}.at-ju-c button.elendi{opacity:.35;text-decoration:line-through}' +
  '.jz-etk{display:inline-block;margin-left:8px;font:700 10.5px var(--mono);text-transform:uppercase;padding:2px 8px;border-radius:999px;background:#FBE6E0;color:var(--kir)}.jz-uste{margin:0 0 8px;padding:8px 12px;border-left:4px solid var(--kir);background:#FFF4F0;border-radius:8px;font-size:14px}' +
  '.pk{display:block;width:100%;max-height:340px;border-radius:12px;border:1px solid var(--line);cursor:crosshair;touch-action:manipulation}.pk .pk-d{stroke:#2A2A2A;stroke-width:7;stroke-linecap:square;fill:none}.pk .pk-bos{stroke:#FBF8F1;stroke-width:9;fill:none}.pk .pk-k{stroke:#2A2A2A;stroke-width:2;fill:none}.pk .pk-ka{stroke:#2A2A2A;stroke-width:1;stroke-dasharray:3 3;fill:none}.pk .pk-pb{stroke:#FBF8F1;stroke-width:8}.pk .pk-p{stroke:#3A7CA8;stroke-width:1.6}.pk .pk-a{font:700 11px system-ui,sans-serif;fill:#2A2A2A;letter-spacing:.04em}.pk .pk-o{font:600 10px ui-monospace,monospace;fill:#7A5A3A}.pk .pk-kol{fill:#2A2A2A}.pk .pk-m{stroke:#2A2A2A;stroke-width:1;fill:none}.pk .pk-cev rect{fill:rgba(200,87,58,.14);stroke:#C8573A;stroke-width:3;stroke-dasharray:7 5}.pk .pk-tik{fill:none;stroke:#16325C;stroke-width:3}.pk .pk-tik.yan{stroke:#C8573A}.pk.kilit{cursor:default}' +
  '.jz-ozet{margin:10px 0 0;display:grid;gap:4px;font-size:13.5px}.jz-ozet li{list-style:none}.jz-sert{position:absolute;bottom:10px;left:12px;font:700 10px var(--mono);text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#2E2A26;color:#fff}.jz-3b{margin:0 0 16px;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#EEF2FA,#F7F2E8);border:1px solid var(--line);display:flex;gap:14px;align-items:center;flex-wrap:wrap}.jz-3b p{margin:0;flex:1 1 260px;font-size:14px;color:var(--muted)}.jz-3b b{display:block;color:var(--lac);font-size:16px}.jz-3b a{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1.5px solid var(--lac);color:var(--lac);font-weight:700;text-decoration:none;font-size:13.5px;background:#fff}.jz-3b a:hover{background:var(--lac);color:#fff}' +
  '@media (max-width:760px){.jz-sv{grid-template-columns:1fr}}';
var stilVar = false, stil = function () { if (stilVar) return; stilVar = true; var e = D.createElement('style'); e.textContent = CSS; D.head.appendChild(e); };

var juriAc = function (id, sev) {
  stil();
  var p = PROJE.filter(function (q) { return q.id === id; })[0]; if (!p) return;
  sev = sev || A.ls.get('juriSev', 'normal'); if (!SEV[sev]) sev = 'normal';
  if (sev === 'alistirma') return eskiJuriAc(id);
  var S = SEV[sev], b = brief(p), sorular = soruSeti(p, sev), puan = OLC.map(function () { return 0; }), mak = OLC.map(function () { return 0; }), kal = [], sureP = 0, sayac = 0, tur = -1, zam = null, ipucu = 0;
  sorular.forEach(function (q) { var oi = OLC.map(function (o) { return o[0]; }).indexOf(q.olc); if (oi >= 0) mak[oi]++; });
  var g = A.simAc('Jüri · ' + p.ad + ' · ' + S.ad, p.tur, p.renk);
  var dur = function () { clearInterval(zam); zam = null; }; A.simDurAyarla(dur);
  g.innerHTML = '<div class="at-ju-w"><div class="at-ju-sahne"></div><div class="at-ju-yan"><span class="k">proje özeti · ' + X(S.ad.toLocaleLowerCase('tr')) + '</span><h2>' + X(p.ad) + '</h2><p>' + X(p.ozet) + '</p>' + (/^Brief:/.test(p.ozet) ? '' : '<div class="jz-brief">' + X(briefMetin(b)) + '</div>') + '<h4>Puan kartı</h4><dl class="at-ju-p">' + OLC.map(function (o, i) { return '<dt>' + o[1] + '</dt><dd data-pt="' + i + '">0 / ' + o[2] + '</dd>'; }).join('') + '</dl></div><div class="at-ju-panel" aria-live="polite"></div></div>';
  var SH = $('.at-ju-sahne', g), PN = $('.at-ju-panel', g);
  var yaz = function () { $$('[data-pt]', g).forEach(function (d, i) { d.textContent = Math.round(puan[i] * 10) / 10 + ' / ' + OLC[i][2]; }); };
  var oiOf = function (olc) { return OLC.map(function (o) { return o[0]; }).indexOf(olc); };
  var ekle = function (q, kalite) { var oi = oiOf(q.olc); puan[oi] += kalite / 3 * OLC[oi][2] / Math.max(1, mak[oi]); kal.push(kalite); yaz(); };
  var tepki = function (kim, k) {
    var tep = k >= 3 ? ['rahat', 'onay', 'rahat'] : k >= 1 ? ['ciddi', 'dusun', 'normal'] : ['kizgin', 'red', 'endise'];
    $$('.at-ju-k', SH).forEach(function (g2, n) { A.ifade(g2, n === kim ? tep[0] : (k === 0 ? 'ciddi' : tep[0] === 'rahat' ? 'rahat' : 'normal')); g2.classList.remove('onay', 'dusun', 'red', 'talk'); g2.classList.add(tep[1]); });
    A.ifade($('.at-ju-ogr', SH), tep[2]);
    var bal = $('.at-ju-bal', SH); if (!bal) { bal = D.createElement('div'); SH.appendChild(bal); } bal.style.left = (62 + kim * 12) + '%'; bal.className = 'at-ju-bal ' + tep[1]; bal.textContent = k >= 3 ? 'İkna oldum.' : k >= 1 ? 'Hmm, kısmen…' : 'Bu yeterli değil.';
  };
  var saatKur = function (sure, bitince) {
    SH.insertAdjacentHTML('beforeend', '<div class="at-ju-saat"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="on" cx="20" cy="20" r="17" pathLength="100"/></svg><b>' + sure + '</b></div>');
    var saat = $('.at-ju-saat', SH), on = $('circle.on', saat), sb = $('b', saat), kalan = sure;
    zam = setInterval(function () { if (!saat.isConnected) { dur(); return; } kalan--; sb.textContent = Math.max(0, kalan); on.style.strokeDashoffset = 100 - Math.max(0, kalan) / sure * 100; saat.classList.toggle('az', kalan <= 8); if (kalan <= 0) { dur(); saat.classList.add('gec'); if (bitince) bitince(); } }, 1000);
    return function () { return kalan; };
  };
  var ileri = function (el, son) { el.insertAdjacentHTML('beforeend', '<div class="at-row"><button type="button" class="at-btn pri" data-ileri>' + (son ? 'Jüri kararı →' : 'Sonraki soru →') + '</button></div>'); $('[data-ileri]', el).onclick = sonraki; $('[data-ileri]', el).focus(); };
  var kimAd = function (q) { var o = OLC[oiOf(q.olc)]; return X(JURI[q.kim].ad) + ' · ' + X((o ? o[1] : '').toLocaleLowerCase('tr')); };
  /* seçenekli soru (metin, hesap, takip) */
  var secenekli = function (q, sure, bitti) {
    var opts = karistir(q.c), kilit = false, elenen = -1, ipAlindi = false;
    PN.innerHTML = '<div class="at-ju-m">' + (q.tur === 'takip' ? '<p class="jz-uste"><b>Jüri üsteliyor.</b> Kısmi cevap sert jüride puan almaz; bu soruyu bilirsen 2/3 alırsın.</p>' : '') + '<span class="at-ju-kim">' + kimAd(q) + '</span><p class="at-ju-soru">' + X(q.soru) + '</p><div class="at-ju-c">' + opts.map(function (c, i) { return '<button type="button" data-c="' + i + '">' + X(c[0]) + '</button>'; }).join('') + '</div>' + (sev === 'normal' && q.tur !== 'takip' ? '<button type="button" class="jz-ip" data-ip>İpucu: bir yanlışı ele (bu soru en çok 2/3)</button>' : '') + '</div>';
    var M = $('.at-ju-m', PN), kalan = saatKur(sure, sev === 'sert' ? function () { if (!kilit) sec(-1); } : null);
    var sec = function (i) {
      if (kilit) return; kilit = true; dur();
      var c = i >= 0 ? opts[i] : null, k = c ? c[1] : 0; if (ipAlindi && k > 2) k = 2;
      $$('[data-c]', M).forEach(function (x, n) { x.disabled = true; var o = opts[n]; if (o[3] === 'dogru' && (sev === 'normal' || !c || c[3] !== 'dogru')) x.classList.add('iyi'); });
      var bt = i >= 0 ? $('[data-c="' + i + '"]', M) : null; if (bt) bt.classList.add(c[1] >= 3 ? 'iyi' : c[1] >= 1 ? 'orta' : 'zay');
      var ip = $('[data-ip]', M); if (ip) ip.disabled = true;
      tepki(q.kim, k);
      sureP += !c || kalan() <= 0 ? 0 : kalan() >= sure * .2 ? 1 : .5; sayac++;
      bitti(c, k, M);
    };
    $$('[data-c]', M).forEach(function (b2) { b2.onclick = function () { sec(+b2.getAttribute('data-c')); }; });
    var ipb = $('[data-ip]', M); if (ipb) ipb.onclick = function () {
      if (kilit || ipAlindi) return; ipAlindi = true; ipucu++;
      var adaylar = opts.map(function (c, i) { return i; }).filter(function (i) { return opts[i][1] === 0; }); elenen = sec1(adaylar);
      var el = $('[data-c="' + elenen + '"]', M); if (el) { el.disabled = true; el.classList.add('elendi'); el.setAttribute('aria-label', 'elendi: ' + opts[elenen][0]); }
      ipb.disabled = true; ipb.textContent = 'İpucu kullanıldı';
    };
  };
  var sonraki = function () {
    dur(); tur++;
    if (tur >= sorular.length) return karar();
    var q = sorular[tur], son = tur === sorular.length - 1;
    SH.innerHTML = sahne(p, q.kim);
    if (q.tur === 'kritik') return kritik(q, son);
    secenekli(q, q.tur === 'hesap' ? S.sure.hesap : S.sure.metin, function (c, k, M) {
      var gb = c ? c[2] : 'Süre doldu; jüri cevabını beklemedi.';
      if (sev === 'sert' && c && c[1] === 1 && q.tur !== 'takip') {
        M.insertAdjacentHTML('beforeend', '<p class="at-ju-geri"><b>Kısmen.</b> ' + X(gb) + '</p>');
        q.c.forEach(function (x) { if (x === c) x[3] = 'secili'; });
        var tq = takip(p, q);
        M.insertAdjacentHTML('beforeend', '<div class="at-row"><button type="button" class="at-btn pri" data-uste>Jüri üsteliyor →</button></div>');
        $('[data-uste]', M).onclick = function () { SH.innerHTML = sahne(p, q.kim); secenekli(tq, Math.round(S.sure.metin * .8), function (c2, k2, M2) { ekle(q, k2); M2.insertAdjacentHTML('beforeend', '<p class="at-ju-geri"><b>' + (k2 >= 2 ? 'Toparladın.' : 'Jüri tatmin olmadı.') + '</b> ' + X(c2 ? c2[2] : 'Süre doldu.') + '</p>'); ileri(M2, son); }); };
        $('[data-uste]', M).focus();
        return;
      }
      ekle(q, sev === 'sert' && k === 1 ? 0 : k);
      M.insertAdjacentHTML('beforeend', '<p class="at-ju-geri"><b>' + (k >= 3 ? 'Jüri ikna oldu.' : k >= 1 ? 'Kısmen.' : 'Jüri tatmin olmadı.') + '</b> ' + X(gb) + (k < 3 && c && c[3] !== 'dogru' ? ' <i>Doğru cevap yeşil işaretli.</i>' : '') + '</p>');
      ileri(M, son);
    });
  };
  var kritik = function (q, son) {
    var hak = sev === 'sert' ? 1 : 2, deneme = 0, bitti = false;
    PN.innerHTML = '<div class="at-ju-m"><span class="at-ju-kim">' + kimAd(q) + '</span><p class="at-ju-soru">' + X(q.soru) + '</p>' + planCiz(q.kr) + '<p class="jz-kalan" style="font-size:13px;color:var(--muted);margin:6px 0 0">' + (hak > 1 ? 'İki tıklama hakkın var; ikincide doğru bulursan 1/3.' : 'Sert jüri: tek tıklama.') + ' Klavyeden: Tab ile plana gel, Enter ile hatanın olduğu bölümü listeden seç.</p></div>';
    var M = $('.at-ju-m', PN), svg = $('svg.pk', M), tik = $('.pk-tik', svg), cev = $('.pk-cev', svg);
    var bitir = function (k, msg) {
      if (bitti) return; bitti = true; dur(); cev.removeAttribute('hidden'); svg.classList.add('kilit');
      tepki(q.kim, k); ekle(q, k); sureP += k > 0 ? 1 : .5; sayac++;
      M.insertAdjacentHTML('beforeend', '<p class="at-ju-geri"><b>' + (k >= 3 ? 'Doğru yer.' : k >= 1 ? 'İkinci denemede.' : 'Hatayı bulamadın.') + '</b> ' + X(q.kr.n) + (msg ? ' ' + X(msg) : '') + '</p>');
      ileri(M, son);
    };
    var tikla = function (x, y) {
      if (bitti) return; deneme++;
      var h = q.kr.h, pay = 18, icinde = x >= h[0] - pay && x <= h[0] + h[2] + pay && y >= h[1] - pay && y <= h[1] + h[3] + pay;
      tik.setAttribute('cx', x); tik.setAttribute('cy', y); tik.removeAttribute('hidden'); tik.classList.toggle('yan', !icinde);
      if (icinde) return bitir(deneme === 1 ? 3 : 1);
      if (deneme >= hak) return bitir(0);
      var kp = $('.jz-kalan', M); if (kp) kp.textContent = 'Orası değil. Bir hakkın daha var: ölçülere, kapıların açılış yönüne ve pencerelere bak.';
    };
    svg.addEventListener('click', function (e) { var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = svg.getScreenCTM(); if (!m) return; var r = pt.matrixTransform(m.inverse()); tikla(r.x, r.y); });
    /* klavye erişimi: bölge listesi */
    var BOLGE = q.kr.tip === 'konut' ? [['Yatak odası 1', 140, 90], ['Yatak odası 1 kapısı', 205, 155], ['Banyo ve kapısı', 85, 215], ['Hol', 205, 225], ['Yatak odası 2', 140, 345], ['Salon', 440, 140], ['Salon–antre geçişi', 530, 250], ['Mutfak ve kapısı', 330, 320], ['Antre ve giriş kapısı', 530, 380]] : [['Okuma salonu', 210, 140], ['Salon çıkış kapısı', 400, 140], ['Ana giriş kapısı', 615, 140], ['Koridor', 300, 285], ['Engelli WC', 440, 355], ['WC’ler', 290, 360], ['Kaçış merdiveni', 550, 360]];
    var sel = D.createElement('select'); sel.className = 'jz-sec'; sel.setAttribute('aria-label', 'Hatanın olduğu bölüm'); sel.innerHTML = '<option value="">Klavyeyle seç…</option>' + BOLGE.map(function (b2, i) { return '<option value="' + i + '">' + X(b2[0]) + '</option>'; }).join('');
    sel.style.cssText = 'margin:8px 0 0;padding:6px 10px;border-radius:10px;border:1.5px solid var(--line);font:inherit';
    sel.onchange = function () { if (sel.value === '') return; var b2 = BOLGE[+sel.value]; tikla(b2[1], b2[2]); sel.value = ''; };
    M.appendChild(sel);
    saatKur(S.sure.kritik, function () { bitir(0, 'Süre doldu.'); });
  };
  var karar = function () {
    var ort = kal.length ? kal.reduce(function (a, c) { return a + c; }, 0) / (kal.length * 3) : 0;
    puan[oiOf('anlatim')] = ort * OLC[oiOf('anlatim')][2]; puan[oiOf('sure')] = (sayac ? sureP / sayac : 0) * OLC[oiOf('sure')][2]; yaz();
    var top = Math.round(puan.reduce(function (a, c) { return a + c; }, 0)), gecti = top >= S.gec;
    if (!(K.juri[p.id] >= top)) K.juri[p.id] = top;
    if (sev === 'sert') { var js = A.ls.get('juriSert', {}); if (!(js[p.id] >= top)) { js[p.id] = top; A.ls.set('juriSert', js); } }
    A.kaydet(); A.ustCiz(); A.puanYaz(top + ' / 100');
    SH.innerHTML = sahne(p, 0);
    $$('.at-ju-k', SH).forEach(function (g2) { A.ifade(g2, gecti ? 'rahat' : 'ciddi'); g2.classList.add(gecti ? 'onay' : 'dusun'); });
    var zay = OLC.map(function (o, i) { return [o[1], OLC[i][2] ? puan[i] / OLC[i][2] : 1]; }).filter(function (x) { return x[1] < .6; }).map(function (x) { return x[0].toLocaleLowerCase('tr'); });
    PN.innerHTML = '<div class="at-ju-m"><b>Jüri kararı · ' + X(S.ad) + '</b><p>' + (gecti ? (sev === 'sert' ? 'Sert jüriyi geçtin. Kararların sayılarla ve gerekçeyle savunuldu; bu proje diploma jürisine hazır.' : 'Geçtin. Kararların gerekçeli, hesapların doğru. Sert jüriyi dene.') : 'Geçme sınırı ' + S.gec + '. ' + (zay.length ? 'Zayıf kalan başlıklar: ' + zay.join(', ') + '.' : 'Az farkla kaldın.')) + ' Toplam <b>' + top + ' / 100</b>' + (ipucu ? ' (' + ipucu + ' ipucu)' : '') + '.</p><div class="at-row"><button type="button" class="at-btn pri" data-yine>Yeniden savun</button>' + (sev === 'normal' && gecti ? '<button type="button" class="at-btn" data-sert>Sert jüriyle savun</button>' : '') + '<button type="button" class="at-btn" data-liste>Bütün projeler</button></div></div>';
    $('[data-yine]', PN).onclick = function () { juriAc(p.id, sev); };
    var bs = $('[data-sert]', PN); if (bs) bs.onclick = function () { A.ls.set('juriSev', 'sert'); juriAc(p.id, 'sert'); };
    $('[data-liste]', PN).onclick = function () { A.simKapat(); };
  };
  SH.innerHTML = sahne(p, 0); yaz(); A.puanYaz('');
  PN.innerHTML = '<div class="at-ju-m"><span class="at-ju-kim">Proje yürütücüsü</span><p class="at-ju-soru">' + (sev === 'sert' ? 'Sert jüri. Süreler kısa, ipucu yok, yarım cevapta üstüne geleceğiz. Hazırsan başlayalım.' : 'Paftalarını astın, maketini koydun. Sekiz soru: beşi kararların, ikisi projenin sayılarıyla hesap, biri planda hata.') + '</p><div class="jz-brief">' + X(briefMetin(b)) + '</div><div class="at-row"><button type="button" class="at-btn pri" data-basla>Savunmaya başla</button></div></div>';
  $('[data-basla]', PN).onclick = sonraki; $('[data-basla]', PN).focus();
};

/* seviye seçimi: kart tıklanınca */
A.juriAc = function (id) {
  stil();
  var p = PROJE.filter(function (q) { return q.id === id; })[0]; if (!p) return;
  var son = A.ls.get('juriSev', 'normal'), js = A.ls.get('juriSert', {});
  var g = A.simAc('Jüri · ' + p.ad, p.tur, p.renk);
  g.innerHTML = '<div class="at-ju-w"><div class="at-ju-sahne">' + sahne(p, 0) + '</div><div class="at-ju-yan"><span class="k">proje özeti</span><h2>' + X(p.ad) + '</h2><p>' + X(p.ozet) + '</p>' + (/^Brief:/.test(p.ozet) ? '' : '<div class="jz-brief">' + X(briefMetin(brief(p))) + '</div>') + '<p>En iyi: <b>' + (K.juri[p.id] != null ? K.juri[p.id] + ' / 100' : '—') + '</b>' + (js[p.id] != null ? ' · sert: <b>' + js[p.id] + '</b>' : '') + '</p></div><div class="at-ju-panel"><div class="at-ju-m"><span class="at-ju-kim">Jüri seviyesi</span><p class="at-ju-soru">Bu projeyi hangi jüriye savunacaksın?</p><div class="jz-sv" role="group" aria-label="Jüri seviyesi">' + Object.keys(SEV).map(function (k) { var s = SEV[k]; return '<button type="button" data-sv="' + k + '" aria-pressed="' + (k === son) + '"><small>' + X(s.alt) + '</small><b>' + X(s.ad) + '</b><span>' + X(s.aciklama) + '</span></button>'; }).join('') + '</div><div class="at-row"><button type="button" class="at-btn pri" data-jz-git>Başla</button></div></div></div></div>';
  var sv = son;
  $$('[data-sv]', g).forEach(function (b2) { b2.onclick = function () { sv = b2.getAttribute('data-sv'); $$('[data-sv]', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b2)); }); }; b2.ondblclick = function () { sv = b2.getAttribute('data-sv'); git(); }; });
  var git = function () { A.ls.set('juriSev', sv); juriAc(p.id, sv); };
  $('[data-jz-git]', g).onclick = git;
};

/* jüri listesi: sert rozeti + 3B örnek proje vitrini */
var eskiEkran = A.EKRAN.juri;
A.EKRAN.juri = function (M) {
  stil(); eskiEkran(M);
  var js = A.ls.get('juriSert', {});
  $$('[data-ju]', M).forEach(function (b2) { var v = js[b2.getAttribute('data-ju')]; if (v != null) b2.insertAdjacentHTML('beforeend', '<span class="jz-sert">sert ' + v + (v >= SEV.sert.gec ? ' ✓' : '') + '</span>'); });
  var bas = $('.at-bas', M); if (bas && !$('.jz-3b', M)) bas.insertAdjacentHTML('afterend', '<div class="jz-3b"><p><b>Örnek projeleri 3B gez</b>Duvar, kapı, pencere, kolon ve merdivenle çizilmiş üç örnek proje Acadex CAD’de açılır: maket, içeride yürüme, kesit ve güneş-gölge.</p><a href="../index.html?ornek=studyo&amp;3b=1">Stüdyo daire</a><a href="../index.html?ornek=konut&amp;3b=1">Müstakil konut</a><a href="../index.html?ornek=kutuphane&amp;3b=1">Mahalle kütüphanesi</a></div>');
  var pp = $('.at-bas p', M); if (pp && !/Normal jüri/.test(pp.textContent)) pp.insertAdjacentHTML('beforeend', ' Savunmada üç seviye seçilir: <b>Alıştırma</b>, <b>Normal jüri</b> (güçlü çeldiriciler, hesap ve plan kritiği) ve <b>Sert jüri</b>.');
};

A.juriZor = { SEV: SEV, OLC: OLC, brief: brief, zorla: zorla, boz: boz, tuzak: tuzak, HESAP: HESAP, hesaplar: hesaplar, KRITIK: KRITIK, planCiz: planCiz, soruSeti: soruSeti, takip: takip, ac: juriAc, KUSUR: KUSUR };
})();
