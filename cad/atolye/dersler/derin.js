/* ===================== DERİNLEŞ KATMANI (01.12.2026) =====================
   Her konuya: seviye (temel / orta / ileri), ileri bölüm, çözümlü örnek, sık yapılan hatalar ve vaka analizi.
   Anahtar konu adıdır (paket dosyalarına dokunmadan eklenir). Biçim:
   { sv, il: [[başlık, metin]], coz: { s: soru, a: [adımlar], c: sonuç }, ha: [[yanlış, doğru]], va: { ad, yer, m: metin, d: ders } }
   Yönetmelik ve standart sayıları öğretim içindir; güncel metin ve imar planı notları her zaman önceliklidir. */
(function () {
'use strict';
var D = window.ATL_DERIN = window.ATL_DERIN || {};
var ek = function (o) { Object.keys(o).forEach(function (k) { D[k] = o[k]; }); };

/* ---------------- Anlatım Teknikleri ve Tasarı Geometri ---------------- */
ek({
  'Çizgi türleri ve kalınlıkları': { sv: 'temel',
    il: [['Kalınlık oranı', 'Kalem takımı genellikle √2 katlarıyla büyür (0,18 · 0,25 · 0,35 · 0,5 · 0,7 · 1,0). Bu oran, A serisi kâğıtlar arasında büyütme ve küçültme yapıldığında çizgilerin hiyerarşisini korur.'], ['Derinlik ipucu', 'Kesitte kesilen elemandan uzaklaştıkça çizgi incelir: kesilen duvar en kalın, hemen arkasındaki kapı orta, en uzaktaki cephe çizgileri en ince. Böylece tek renkli bir çizimde bile derinlik okunur.']],
    coz: { s: '1/100 bir kesitte dört eleman var: kesilen döşeme, arkada görünen pencere, kesit üstünde kalan kiriş ve kot yazısının kılavuz çizgisi. Kalınlıkları seç.', a: ['Kesilen döşeme: kesit düzlemi buradan geçiyor → en kalın (0,5 mm).', 'Arkada görünen pencere: görünüş çizgisi → orta (0,25 mm).', 'Kesit düzleminin üstündeki kiriş görünmüyor ama bilgisi gerekli → kesikli (0,18 mm).', 'Kılavuz çizgi yalnızca yardımcı bilgi → en ince (0,13 mm).'], c: 'Sıra: 0,5 › 0,25 › 0,18 kesikli › 0,13. Göz önce mekânı, sonra arkayı, en son bilgiyi okur.' },
    ha: [['Bütün çizgileri aynı kalınlıkta çizmek', 'Önce kesilenleri kalın çiz; geri kalan her şey ondan incedir.'], ['Kesikli çizgiyi “gizli” her şey için kullanmak', 'Kesikli çizgi kesit düzleminin üstünde kalan ya da arkada gizlenen elemanlar içindir; aks için nokta-çizgi kullanılır.'], ['CAD’de kalınlığı nesneye tek tek vermek', 'Kalınlığı katmana ver; değişiklik tek yerden yapılsın.']],
    va: { ad: 'Carlo Scarpa’nın Castelvecchio detay çizimleri', yer: 'Verona, 1958–1974', m: 'Scarpa aynı paftada kurşun kalemin baskısını değiştirerek kesilen taşı, görünen çelik bağlantıyı ve tasarım fikrini katman katman çizer. Paftalar, çizgi hiyerarşisinin yalnızca teknik bir kural değil, düşünme biçimi olduğunu gösterir.', d: 'Çizgi kalınlığı “neyin önemli olduğu” sorusuna verilen bir cevaptır.' } },
  'Ölçek': { sv: 'temel',
    il: [['Ölçek dönüşümü', 'Bir çizimi bir ölçekten diğerine taşırken oran, payda oranıdır: 1/200 bir çizim 1/50’ye geçerken 200 ÷ 50 = 4 kat büyür. Alanlar ise oranın karesiyle değişir: 4² = 16 kat.'], ['Ölçek ve ayrıntı sözleşmesi', 'Ölçek yalnız büyüklük değildir; hangi bilginin çizileceğine dair bir anlaşmadır. 1/50’de kapı kasası ve sıva, 1/20’de yalıtım katmanları, 1/5’te vida ve conta çizilir.']],
    coz: { s: '1/200 avan planda 4,2 cm × 3,0 cm ölçülen bir oda var. Gerçek ölçüsü ve alanı nedir? Aynı oda 1/50 paftada kaç cm olur?', a: ['Gerçek uzunluklar: 4,2 × 200 = 840 cm = 8,4 m; 3,0 × 200 = 600 cm = 6,0 m.', 'Alan: 8,4 × 6,0 = 50,4 m².', '1/50’de: 840 ÷ 50 = 16,8 cm; 600 ÷ 50 = 12 cm.'], c: 'Oda 8,4 × 6,0 m = 50,4 m²; 1/50 paftada 16,8 × 12 cm.' },
    ha: [['Alanı ölçek paydası ile çarpmak', 'Alan, ölçek paydasının karesiyle çarpılır; en güvenlisi önce kenarları gerçek ölçüye çevirmektir.'], ['Dijital paftaya yalnız “1/100” yazmak', 'Ekran ya da çıktı oranı değişebilir; grafik ölçek çubuğu ekle.'], ['Küçük ölçekte büyük ölçek ayrıntısı çizmek', '1/200’de sıva çizilmez; çizim kirlenir, okunmaz.']],
    va: { ad: 'Louis Kahn · Kimbell Sanat Müzesi', yer: 'Fort Worth, 1972', m: 'Aynı projenin 1/500 vaziyet planı avlu, ağaçlık ve tonoz dizisini; 1/5 detayları ise sikloid beton tonozun tepesindeki ışık yarığını ve alüminyum ışık yansıtıcısını anlatır. Her ölçek başka bir soruya cevap verir.', d: 'Paftayı çizmeden önce “bu ölçekte neyi anlatıyorum?” diye sor.' } },
  'Ölçülendirme': { sv: 'temel',
    il: [['Üç sıralı dış ölçü', 'Uygulama planında içten dışa: açıklık ölçüleri (pencere, kapı, duvar parçaları), aks ölçüleri, toplam ölçü. Her zincirin toplamı bir dıştaki ölçüye eşit olmalıdır.'], ['Kapalı zincir yasağı', 'Bir zincirdeki bütün parçalar ve toplam birlikte yazılırsa uygulamada çelişki doğabilir. Önemsiz bir parçayı yazmamak (açık zincir) ya da toplamı ayrı sırada vermek gerekir.']],
    coz: { s: 'Dış ölçüsü 1100 cm olan bir duvarda pencere ölçüleri 30 · 120 · 160 · ? · 140 · 90 · 120 cm. Eksik parça nedir?', a: ['Bilinenlerin toplamı: 30 + 120 + 160 + 140 + 90 + 120 = 660.', 'Eksik = 1100 − 660 = 440 cm.', 'Kontrol: zincir toplamı 1100 → genel ölçüye eşit.'], c: 'Eksik parça 440 cm.' },
    ha: [['Ölçü yazısını elle değiştirmek', 'Ölçü çizgisi gerçek geometriye bağlı kalmalı; elle yazılan ölçü duvar taşınınca yalan söyler.'], ['Ölçüleri planın içine dağıtmak', 'Dış ölçüler dışarıda, iç ölçüler bir hat üzerinde toplanır.'], ['Kot ile ölçüyü karıştırmak', 'Yükseklik kesitte ölçü zinciriyle, döşeme seviyesi kot işaretiyle verilir.']] },
  'Dik izdüşüm: plan, görünüş, kesit': { sv: 'temel',
    il: [['İzdüşüm yerleşimi', 'Avrupa (birinci açı) yönteminde üstten görünüş önden görünüşün altına, Amerikan (üçüncü açı) yönteminde üstüne yerleştirilir. Mimarlıkta paftalar çoğunlukla ayrı çizilir; ama türetirken izdüşüm çizgileri hep aynı hizadadır.'], ['Gerçek uzunluk', 'Bir kenar izdüşüm düzlemine paralel değilse kısalmış görünür. Eğik çatı kenarının gerçek boyu için kenara paralel bir yardımcı görünüş gerekir.']],
    coz: { s: '6 m genişliğinde, 8 m derinliğinde, mahya 3 m yükselen beşik çatılı bir kütlede çatı kenarının gerçek eğik boyu nedir?', a: ['Ön görünüşte çatı yarısı: yatay 3 m (6/2), düşey 3 m.', 'Gerçek eğik boy = √(3² + 3²) = 4,24 m.', 'Planda bu kenar 3 m görünür: kısalmış.'], c: 'Eğik boy 4,24 m; planda 3 m görünür.' },
    ha: [['Görünüşleri bağımsız “güzel” çizmek', 'Her görünüş plandan izdüşümle türetilmeli; pencere hizaları aynı olmalı.'], ['Kuzey görünüşünü güney cephesiyle karıştırmak', 'Görünüş adı, cephenin baktığı yöne göre verilir: kuzey cephesi = kuzey görünüşü.']] },
  'Kesit çizimi': { sv: 'orta',
    il: [['Kesit hattı seçimi', 'İyi bir kesit merdivenden, en yüksek mekândan ve tipik bir pencereden geçer. Hattı kırmak (kademeli kesit) serbesttir; ama kırılma planda gösterilmelidir.'], ['Sistem kesiti', 'Kesitin 1/20 büyütülmüş hâli, temelden çatıya katmanları (yalıtım, şap, kaplama) gösterir. Burada her çizgi bir malzemedir.']],
    coz: { s: 'Kat yüksekliği 3,00 m, döşeme 15 cm, parapet 90 cm, pencere 140 cm. Pencere lentosunun döşeme üst kotuna göre yüksekliği ve lento ile tavan arasındaki boşluk nedir?', a: ['Lento kotu = parapet + pencere = 0,90 + 1,40 = +2,30 m.', 'Tavan altı = 3,00 − 0,15 = +2,85 m.', 'Lento ile tavan arası = 2,85 − 2,30 = 0,55 m (kiriş ya da lento için yeterli).'], c: 'Lento +2,30; tavan altı +2,85; arada 55 cm.' },
    ha: [['Kesitte görünen her şeyi kalın çizmek', 'Yalnız kesit düzleminin kestiği eleman kalındır.'], ['Plan ile kesit kotlarının tutmaması', 'Kotları önce bir tabloda sabitle, sonra iki çizimde de oradan kullan.']] },
  'Aksonometri ve izometrik': { sv: 'orta',
    il: [['Aksonometri türleri', 'İzometride üç eksen eşit kısalır (120° aralık). Dimetride iki, trimetride hiçbir eksen eşit kısalmaz. Planometrik (askeri) aksonometride plan gerçek biçimiyle döndürülür ve yükseklik dik çizilir: mimarların en sevdiği türdür, çünkü plan doğrudan kullanılır.'], ['Patlatılmış aksonometri', 'Katmanları (temel, taşıyıcı, cephe, çatı) düşey eksende ayırarak bir yapının nasıl birleştiğini anlatır.']],
    coz: { s: '4 × 3 m tabanlı, 2,5 m yüksek bir kütlenin 30°/60° planometrik aksonometrisini nasıl kurarsın?', a: ['Planı gerçek ölçüsüyle 30° döndür.', 'Her köşeden 2,5 m düşey çizgi çıkar (ölçek aynı).', 'Üst köşeleri birleştir; görünmeyen kenarları kesikli ya da hiç çizme.'], c: 'Plan bozulmadan, yükseklik gerçek ölçüyle çizilir.' },
    ha: [['İzometrik ile perspektifi karıştırmak', 'Aksonometride paralel çizgiler paralel kalır; kaçış noktası yoktur.'], ['Yükseklikleri kısaltmak', 'Planometrikte yükseklik gerçek ölçüyle (ya da açıkça belirtilen bir oranla) çizilir.']],
    va: { ad: 'Auguste Choisy · Histoire de l’architecture', yer: '1899', m: 'Choisy plan, kesit ve hacmi tek bir “aşağıdan bakan” aksonometride birleştirdi. Le Corbusier bu çizimleri Vers une architecture’de kullandı; aksonometri modern mimarlığın düşünme aracı oldu.', d: 'Bir aksonometri planı, kesiti ve hacmi aynı anda anlatabilir.' } },
  'Perspektif': { sv: 'orta',
    il: [['Ufuk ve göz yüksekliği', 'Ufuk çizgisi gözün yüksekliğidir: yaya için yaklaşık 1,60 m. Kuş bakışında ufuk yükselir, solucan bakışında yere iner. Ufuk çizgisinin altındaki yatay düzlemlerin üstü görünür.'], ['Ölçü taşıma', 'Perspektifte yükseklik yalnız “ölçü hattında” (resim düzlemine değen düşey kenar) gerçek ölçüyle taşınır; diğer noktalara kaçış çizgileriyle aktarılır.']],
    coz: { s: 'İki kaçışlı perspektifte bina köşesi resim düzlemine değiyor. Köşe 9 m, göz 1,6 m. Ufuk çizgisi köşeyi nereden keser?', a: ['Köşe resim düzleminde olduğu için gerçek ölçüyle çizilir.', 'Ufuk, yerden 1,6 m yukarıdadır.', 'Oran: 1,6 / 9 ≈ 0,18; ufuk köşeyi alttan yaklaşık beşte bir yükseklikte keser.'], c: 'Ufuk köşenin alttan yaklaşık 0,18’inden geçer; yaya bakışı.' },
    ha: [['Kaçış noktalarını birbirine çok yakın koymak', 'Yakın kaçış noktaları köşeyi aşırı bozar; kaçışları resmin dışına taşı.'], ['Düşey çizgileri eğik çizmek', 'İki kaçışlı perspektifte düşeyler düşeydir; üç kaçışlıda (yüksek yapı) eğilir.']] },
  'Gölge çizimi': { sv: 'orta',
    il: [['Gölge boyu', 'Düşey bir çubuğun yatay zemine düşen gölgesi: gölge = yükseklik ÷ tan(güneş yükseklik açısı). Mimari sunumda gelenek 45° ışıktır: gölge boyu yüksekliğe eşittir, okuması kolaydır.'], ['Öz gölge ve düşen gölge', 'Öz gölge yüzeyin ışığa dönük olmayan yüzüdür; düşen gölge cismin başka bir yüzeye attığı gölgedir. İkisi farklı tonlarla gösterilir.']],
    coz: { s: 'Ankara’da 21 Aralık öğlen güneş yüksekliği yaklaşık 26,6°. 10 m yüksek bir yapının kuzeye düşen gölgesi ne kadardır?', a: ['tan(26,6°) ≈ 0,50.', 'Gölge = 10 ÷ 0,50 = 20 m.', 'Yani kışın yapının kuzeyindeki 20 m’lik alan öğlen bile gölgede kalır.'], c: 'Yaklaşık 20 m. Kuzeydeki komşunun bahçesi ve alt katları gölgede kalır.' },
    ha: [['Gölgeyi her yüzeye aynı boyda düşürmek', 'Gölge eğimli ya da basamaklı yüzeyde kırılır; her yüzey için ayrı izdüşüm gerekir.'], ['Sunumda gölge yönünü paftadan paftaya değiştirmek', 'Bütün paftalarda aynı ışık yönünü kullan.']] }
});

/* ---------------- Yapı Fiziği ---------------- */
ek({
  'Isı geçişi ve U değeri': { sv: 'orta',
    il: [['Isı köprüsü', 'Kolon, kiriş, balkon konsolu ve pencere kenarı gibi yalıtımın kesildiği yerlerden ısı kaçar; bu bölgelerde iç yüzey soğur ve küf riski doğar. Dıştan kesintisiz yalıtım (mantolama) köprüleri en aza indirir.'], ['Yalıtım nereye?', 'Dış yalıtım duvarın ısıl kütlesini içte bırakır, ısı köprülerini örter ve yoğuşmayı dışarı iter. İç yalıtım hızlı ısınan, aralıklı kullanılan mekânlarda ve tescilli cephelerde tercih edilir.']],
    coz: { s: 'Duvar: 2 cm iç sıva (λ 0,87), 19 cm tuğla (λ 0,45), 6 cm EPS (λ 0,035), 3 cm dış sıva (λ 0,87). Rsi 0,13, Rse 0,04. U değeri?', a: ['R = 0,13 + 0,02/0,87 + 0,19/0,45 + 0,06/0,035 + 0,03/0,87 + 0,04.', 'R ≈ 0,13 + 0,023 + 0,422 + 1,714 + 0,034 + 0,04 = 2,363 m²K/W.', 'U = 1/R ≈ 0,42 W/m²K.', 'EPS 10 cm olsaydı R ≈ 3,51, U ≈ 0,28.'], c: 'U ≈ 0,42 W/m²K. Direncin üçte ikisi 6 cm yalıtımdan gelir; bölgenin TS 825 sınır değeriyle karşılaştır.' },
    ha: [['Kalın tuğlanın yalıtım yerine geçtiğini sanmak', '19 cm tuğlanın direnci 6 cm EPS’nin dörtte biri kadardır.'], ['Yalıtımı kolon ve kirişte kesmek', 'Yalıtım bütün cepheyi kesintisiz sarmalı.'], ['Pencere U değerini unutmak', 'Isı kaybının büyük bölümü camdan olabilir; Uw değerine de bak.']],
    va: { ad: 'Pasif ev ilkeleri', yer: 'Darmstadt-Kranichstein, 1991', m: 'İlk pasif ev deneyinde duvar U değeri 0,15 W/m²K civarında, ısı köprüsüz detaylar, üçlü cam ve ısı geri kazanımlı havalandırma ile ısıtma ihtiyacı sıradan konutların onda birine indi.', d: 'Enerji verimliliği tek bir malzemeyle değil, sürekli bir kabuk ve iyi detayla sağlanır.' } },
  'Nem ve yoğuşma': { sv: 'ileri',
    il: [['Çiğ noktası', 'Havanın içerdiği nem, belirli bir sıcaklıkta (çiğ noktası) suya dönüşür. 20 °C ve %50 bağıl nemde çiğ noktası yaklaşık 9,3 °C’dir: duvarın iç yüzeyi bunun altına düşerse yüzeyde yoğuşma olur.'], ['Buhar kesici nereye?', 'Kural: sıcak tarafta buhar geçirimsizliği yüksek, soğuk tarafta düşük. Buhar kesici iç (sıcak) yüze yakın konur; dış kat buharın kaçmasına izin vermelidir.']],
    coz: { s: 'İç ortam 20 °C, %60 bağıl nem (çiğ noktası ≈ 12 °C). Duvar iç yüzey sıcaklığı bir ısı köprüsünde 10 °C ölçüldü. Ne olur, ne yapılmalı?', a: ['Yüzey 10 °C < çiğ noktası 12 °C → yüzeyde yoğuşma.', 'Sürekli ıslaklık → küf ve sıva bozulması.', 'Çözüm: ısı köprüsünü dıştan yalıt (yüzey sıcaklığı yükselir), havalandırmayla nemi düşür.'], c: 'Yoğuşma olur; ısı köprüsü yalıtılmalı, iç nem havalandırmayla azaltılmalı.' },
    ha: [['Buhar kesiciyi soğuk tarafa koymak', 'Nem içeride hapsolur ve yalıtım ıslanır.'], ['Küfü yalnız boyayla gidermek', 'Kaynak ısı köprüsü ve nemdir; boya geçici çözümdür.']] },
  'Güneş kontrolü ve pasif tasarım': { sv: 'orta',
    il: [['Saçak derinliği', 'Güney cephesinde saçak derinliği d = h ÷ tan(yaz öğle güneş açısı). Yazın güneşi keser, kışın alçak güneşi içeri alır. Doğu-batıda güneş alçak geldiği için yatay saçak yetmez; düşey kanat ya da hareketli panjur gerekir.'], ['Isıl kütle', 'Kalın taş ya da beton gündüz ısıyı depolar, gece bırakır. Gece-gündüz sıcaklık farkı büyük iklimlerde (sıcak-kuru) çok etkilidir.']],
    coz: { s: 'İstanbul (≈41° K) yaz dönümü öğle güneş yüksekliği ≈ 72,5°. Pencere altından saçağa 2,1 m. Yazın pencereyi tamamen gölgeleyen saçak derinliği?', a: ['tan(72,5°) ≈ 3,17.', 'd = 2,1 ÷ 3,17 ≈ 0,66 m.', 'Kış dönümü (≈ 25,5°) güneşi saçağın altından odanın derinliklerine girer.'], c: 'Yaklaşık 66 cm saçak yaz öğle güneşini keser, kış güneşini içeri alır.' },
    ha: [['Batı cephesine güneyle aynı saçağı koymak', 'Batı güneşi alçaktır; düşey ya da hareketli gölgeleme gerekir.'], ['Bütün cepheye aynı pencere oranını vermek', 'Her cephe iklime ve yöne göre farklı tasarlanır.']],
    va: { ad: 'Mardin taş evleri', yer: 'Mardin', m: 'Kalın kalker duvarlar, avlu, eyvan ve teraslı yerleşim: gündüz serin kalan, geceleri damda uyunan bir yaşam. Kütle, gölge ve gece havalandırmasının pasif tasarım örneği.', d: 'Yerel mimarlık, iklime verilmiş yüzyıllık bir cevaptır.' } },
  'Gün ışığı ve aydınlatma': { sv: 'orta',
    il: [['Gün ışığı faktörü', 'İç mekândaki aydınlık düzeyinin açık gökyüzündeki dış aydınlığa oranıdır (%). Okuma ve çalışma alanlarında ortalama %2–5 hedeflenir; %5 üstü kamaşma ve ısınma riski taşır.'], ['Derinlik kuralı', 'Tek taraflı aydınlatılan bir mekânın verimli derinliği pencere lento yüksekliğinin yaklaşık 2–2,5 katıdır. Daha derin mekânlara üst ışık ya da iki yönlü pencere gerekir.']],
    coz: { s: 'Lento yüksekliği 2,4 m olan tek cepheli bir derslikte gün ışığı ile verimli aydınlatılabilen derinlik?', a: ['Kural: 2–2,5 × lento.', '2 × 2,4 = 4,8 m; 2,5 × 2,4 = 6,0 m.', 'Daha derin derslikte koridor tarafına üst pencere (vasistas) ya da ışık rafı eklenir.'], c: 'Yaklaşık 4,8–6,0 m; 7 m derin derslik için ek ışık gerekir.' },
    ha: [['Kuzey ışığını “karanlık” saymak', 'Kuzey ışığı yaygın ve gölgesizdir; atölye ve müzelerde tercih edilir.'], ['Güney cephesini tam cam yapmak', 'Isınma ve kamaşma olur; gölgeleme şart.']] },
  'Ses yalıtımı ve oda akustiği': { sv: 'ileri',
    il: [['Kütle yasası', 'Tek katmanlı bir duvarın ses yalıtımı kütlesi iki katına çıktıkça yaklaşık 6 dB artar. Hafif yapıda kütle yerine iki ayrı katman ve arada boşluk + yalıtım (kütle-yay-kütle) kullanılır.'], ['Çınlama süresi (Sabine)', 'T = 0,161 · V / A. V hacim (m³), A toplam yutuculuk (m²). Konuşma salonu için 0,6–0,8 s, konser salonu için 1,8–2,2 s hedeflenir.']],
    coz: { s: '10 × 8 × 3,5 m bir derslik (V = 280 m³), toplam yutma A = 50 m². Çınlama süresi? 0,7 s için ne kadar yutucu gerekir?', a: ['T = 0,161 × 280 / 50 ≈ 0,90 s.', 'Hedef 0,7 s için A = 0,161 × 280 / 0,7 ≈ 64,4 m².', 'Ek yutma ≈ 14,4 m²: örneğin yutma katsayısı 0,8 olan 18 m² akustik tavan paneli.'], c: 'T ≈ 0,9 s; yaklaşık 18 m² akustik panel ile 0,7 s’ye iner.' },
    ha: [['Ses yalıtımı ile yutuculuğu karıştırmak', 'Yumurta kolisi odanın yankısını azaltır ama komşuya giden sesi durdurmaz.'], ['Duvarı yalıtıp kapı ve tesisat boşluklarını unutmak', 'Ses en zayıf yerden geçer; küçük bir boşluk yalıtımı çökertir.']] }
});

/* ---------------- İmar ve Yapı Mevzuatı ---------------- */
ek({
  'İmar planları ve kademeleri': { sv: 'temel',
    il: [['Kademelenme', 'Mekânsal Planlar Yapım Yönetmeliği’ne göre üstten alta: mekânsal strateji planı, çevre düzeni planı, nazım imar planı (genellikle 1/5000) ve uygulama imar planı (genellikle 1/1000). Alt ölçekli plan üst ölçekliye aykırı olamaz.'], ['Plan notları', 'Plan paftası kadar plan notları da bağlayıcıdır: yükseklik, emsal, çatı, otopark gibi özel koşullar çoğu zaman notlarda yazar.']],
    coz: { s: 'Bir parselde uygulama imar planı “Konut, Ayrık, 4 kat” diyor; plan notu ise “bu bölgede bina yüksekliği 12,50 m’yi geçemez”. Kat yüksekliğini 3,20 m alırsan ne olur?', a: ['4 × 3,20 = 12,80 m > 12,50 m.', 'Plan notu da bağlayıcıdır; yükseklik aşılıyor.', 'Kat yüksekliğini ≈ 3,10 m’ye indir ya da bir katı kaldır.'], c: 'Proje uygun değil; kat yüksekliği düşürülmeli.' },
    ha: [['Yalnız plan paftasına bakmak', 'Plan notlarını ve plan açıklama raporunu da oku.'], ['Nazım planı uygulama planı sanmak', 'Ruhsat uygulama imar planına göre verilir.']] },
  'İmar durumu, nizam ve çekme mesafeleri': { sv: 'temel',
    il: [['Nizam türleri', 'Ayrık nizamda yapı dört yandan bahçe bırakır; bitişik nizamda yan sınırlara bitişir; blok nizamda belirli sayıda yapı birlikte blok oluşturur. Nizam, cephe ve ışık alma koşullarını kökten değiştirir.'], ['Köşe parsel', 'İki yola bakan parselde iki ön bahçe mesafesi uygulanabilir; yapılaşabilir alan beklenenden küçük çıkar. İmar durumunu her zaman belediyeden yazılı al.']],
    coz: { s: '20 × 30 m ayrık nizam parsel; ön 5 m, yan 3 m, arka 3 m. Yapı yaklaşma alanı ne kadar?', a: ['Genişlik: 20 − 3 − 3 = 14 m.', 'Derinlik: 30 − 5 − 3 = 22 m.', 'Alan: 14 × 22 = 308 m² (TAKS ayrıca sınırlar).'], c: 'Yapı yaklaşma alanı 14 × 22 = 308 m².' },
    ha: [['Çekme alanının hepsini taban alanı sanmak', 'Taban alanını TAKS sınırlar; çoğu zaman yaklaşma alanından küçüktür.'], ['Köşe parselde tek ön bahçe uygulamak', 'İki yol cephesi için imar durumunu kontrol et.']] },
  'TAKS, KAKS ve emsal': { sv: 'orta',
    il: [['Emsale dahil olmayan alanlar', 'Planlı Alanlar İmar Yönetmeliği’nde merdiven evi, asansör kuyusu, otopark ve sığınak gibi bazı alanlar belirli sınırlarla emsal dışı sayılabilir. Sınırlar ve oranlar yönetmelik değişikliklerine bağlıdır: hesap yapmadan önce güncel metni oku.'], ['Emsal ve tasarım', 'Emsal tamamen kullanılmak zorunda değildir. Bazen daha az inşaat alanı daha iyi bir bahçe, gün ışığı ya da kütle oranı demektir.']],
    coz: { s: '600 m² arsa, TAKS 0,35, KAKS 1,20. En fazla taban alanı ve toplam inşaat alanı? 4 katlı bir yapıda kat alanı ne olmalı?', a: ['Taban: 600 × 0,35 = 210 m².', 'Toplam: 600 × 1,20 = 720 m².', '4 kat: 720 ÷ 4 = 180 m²/kat (≤ 210 m², uygun).'], c: 'Taban ≤ 210 m², toplam ≤ 720 m²; 4 katta 180 m²/kat.' },
    ha: [['KAKS’ı taban alanıyla çarpmak', 'KAKS arsa alanıyla çarpılır.'], ['Emsal dışı alanları sınırsız saymak', 'Emsal dışı alanların da sınırları var; yönetmeliği kontrol et.']] },
  'Bina yüksekliği, kat ve bodrum': { sv: 'orta',
    il: [['Kotlandırma', 'Bina yüksekliği hangi kottan ölçülür? Yönetmelik, yol kotu, tabii zemin ve parsel eğimine göre kotlandırma noktasını tanımlar. Eğimli arsada bu, kat sayısını ve bodrumun emsale girip girmeyeceğini belirler.'], ['Bodrumun kullanımı', 'Bodrum katlar iskân edilen bağımsız bölüm olarak kullanılırsa emsale dahil edilebilir. Kullanım amacı (depo, otopark, konut) hesapta belirleyicidir.']],
    coz: { s: 'Hmax 12,50 m, kat yüksekliği 3,00 m, zemin kat ticari 4,00 m. En fazla kaç kat yapılabilir?', a: ['Zemin: 4,00 m.', 'Kalan: 12,50 − 4,00 = 8,50 m.', '8,50 ÷ 3,00 = 2,83 → 2 normal kat.', 'Toplam: zemin + 2 kat = 3 kat (10,00 m).'], c: '3 kat; 4. kat için normal kat yüksekliği 2,83 m’ye inmeli ki bu konut için yetersiz kalabilir.' },
    ha: [['Kat sayısını yükseklikten bağımsız düşünmek', 'Hmax ve kat yüksekliği birlikte sınırlar.'], ['Eğimli arsada kotlandırma noktasını tahmin etmek', 'Belediyeden kot-kesit belgesi al.']] },
  'Yangın güvenliği': { sv: 'ileri',
    il: [['Kullanıcı yükü', 'Kaçış yollarının sayısı ve genişliği, mekândaki kişi sayısına (kullanıcı yükü) göre belirlenir. Kullanıcı yükü = alan ÷ kişi başına düşen alan (kullanım sınıfına göre tablodan).'], ['Korunumlu merdiven', 'Yangın merdiveni duman sızdırmaz, yangına dayanıklı duvarlarla çevrilir, kapıları kendiliğinden kapanır ve doğrudan dışarıya ya da güvenli alana çıkar. Asansör kaçış yolu sayılmaz.']],
    coz: { s: '600 m²’lik bir ofis katında kişi başı 10 m² kabul ediliyor. Kullanıcı yükü nedir ve tasarımda ne değişir?', a: ['Kullanıcı yükü = 600 ÷ 10 = 60 kişi.', 'Bu sayı kaçış yolu sayısı, kapı ve merdiven genişliği için tabloya girilir.', 'Kaçış uzaklığı da kullanım sınıfına ve yağmurlama (sprinkler) varlığına göre sınırlıdır.'], c: '60 kişi; çıkış sayısı, genişlik ve kaçış uzaklığı Binaların Yangından Korunması Hakkında Yönetmelik tablolarından okunur.' },
    ha: [['Asansörü kaçış yolu saymak', 'Yangında asansör kullanılmaz (itfaiye asansörü hariç).'], ['Yangın kapısını kilitli tasarlamak', 'Kaçış yönünde anahtarsız açılmalı.'], ['Kaçış merdivenini planın en sonunda eklemek', 'Kaçış, planın ilk kararlarından biridir.']] },
  'Erişilebilirlik': { sv: 'orta',
    il: [['Rampa', 'TS 9111’e göre kısa rampalarda eğim en çok %8; yükseklik ve uzunluk arttıkça daha düşük eğim istenir. Uzun rampalara ara sahanlık (en az 150 cm) konur, iki yanda tutamak bulunur.'], ['Dönüş alanı', 'Tekerlekli sandalyenin 360° dönebilmesi için Ø150 cm boş alan gerekir: girişte, asansör önünde ve engelsiz WC’de.']],
    coz: { s: 'Giriş kotu tabii zeminden 45 cm yukarıda. %8 eğimle rampa uzunluğu ne olur?', a: ['Uzunluk = yükseklik ÷ eğim = 0,45 ÷ 0,08 = 5,63 m.', 'Başta ve sonda 150 × 150 cm sahanlık.', 'Toplam yer ≈ 5,63 + 1,50 + 1,50 ≈ 8,6 m.'], c: 'Rampa ≈ 5,63 m; sahanlıklarla ≈ 8,6 m yer kaplar.' },
    ha: [['Rampayı en sonda “bir köşeye sıkıştırmak”', 'Erişilebilir giriş ana girişle aynı olmalı; ayrı arka kapı ayrımcılıktır.'], ['Kapı genişliğini kanattan ölçmek', 'Önemli olan temiz geçiş genişliğidir.']] },
  'Ruhsat, yapı denetimi ve yapı kullanma izni': { sv: 'temel',
    il: [['Süreç', '3194 sayılı İmar Kanunu’na göre yapı ruhsatı alınmadan inşaata başlanamaz. 4708 sayılı Kanun kapsamındaki yapı denetim kuruluşu projeyi ve şantiyeyi denetler. Yapı bitince yapı kullanma izin belgesi (iskân) alınır.'], ['Proje müellifliği', 'Mimari, statik, mekanik ve elektrik projelerinin her birinin müellifi vardır. Mimar, projeler arası uyumu (koordinasyonu) sağlar.']],
    coz: { s: 'Ruhsat alındı, şantiyede kolon yeri statik proje dışında değiştirilmek isteniyor. Ne yapılmalı?', a: ['Ruhsat eki projeye aykırı uygulama yapılamaz.', 'Statik müellif değişikliği hesaplayıp tadilat projesi hazırlar.', 'Belediyeden tadilat ruhsatı alınır, yapı denetim onaylar.'], c: 'Önce tadilat projesi ve onay; sonra uygulama.' },
    ha: [['“Sonra iskânda düzeltiriz” demek', 'Aykırılık iskânı engeller ve yaptırım doğurur.'], ['Yapı denetimi tasarımcı sanmak', 'Yapı denetim projeyi tasarlamaz, denetler.']] }
});

/* ---------------- Mimarlık Tarihi ---------------- */
ek({
  'Antik Yunan: düzenler ve oran': { sv: 'temel',
    il: [['Optik düzeltmeler', 'Parthenon’da stilobat ortada hafifçe kabarır, köşe sütunları kalınlaşır, sütunlar içe eğilir ve gövde hafifçe şişer (entasis). Amaç, gözün düz çizgileri sarkık görme yanılsamasını düzeltmektir.'], ['Düzen bir sistemdir', 'Dor, İon ve Korint düzenleri yalnız başlık süsü değil; sütun çapına bağlı bir oranlar sistemidir. Modül (alt çap) bütün yapının ölçüsünü belirler.']],
    coz: { s: 'Bir Dor tapınağında sütun alt çapı 1,9 m, yükseklik/çap oranı yaklaşık 5,5. Sütun yüksekliği?', a: ['Yükseklik = 5,5 × 1,9 ≈ 10,45 m.', 'Parthenon sütunları yaklaşık 10,4 m’dir.', 'İon düzeninde oran daha incedir (≈ 8–9).'], c: '≈ 10,45 m; Dor düzeni “kalın ve ağır”, İon daha ince ve zariftir.' },
    ha: [['Düzenleri yalnız başlıktan tanımak', 'Oran, kaide ve saçaklık düzenin bütünüdür.'], ['Antik yapıları hep beyaz sanmak', 'Yunan tapınakları boyalıydı.']],
    va: { ad: 'Parthenon', yer: 'Atina, MÖ 447–432', m: 'İktinos ve Kallikrates’in Dor tapınağında plan ve cephe oranlarında 4:9 oranının tekrarlandığı sıkça vurgulanır; optik düzeltmeler sayesinde yapıda neredeyse hiç tam düz çizgi yoktur.', d: 'Oran ve algı, mimarlığın ilk tasarım araçlarındandır.' } },
  'Roma: kemer, tonoz, kubbe': { sv: 'temel',
    il: [['Roma betonu', 'Kireç, volkanik kül (puzolan) ve agregadan oluşan Roma betonu sert ve dayanıklıydı. Pantheon kubbesinde yukarı çıktıkça daha hafif agrega (pomza) kullanıldı.'], ['Yatay itki', 'Kemer ve kubbe yükü aşağıya ve dışarıya iter. Bu itki kalın duvar, payanda ya da gergi ile karşılanır.']],
    coz: { s: 'Pantheon’un kubbe çapı ≈ 43,3 m ve rotundanın iç yüksekliği de ≈ 43,3 m. Bu ne anlama gelir?', a: ['Çap = yükseklik → içine tam bir küre sığar.', 'Mekânın geometrisi saf bir küre ve silindir birleşimidir.', 'Oculus (≈ 8–9 m) tek ışık kaynağıdır.'], c: 'Pantheon iç mekânı bir küreyi barındırır: kozmik bir düzen ifadesi.' },
    ha: [['Kemeri yalnız süs sanmak', 'Kemer, taşın yalnız basınç çalışmasıyla açıklık geçmenin yoludur.']],
    va: { ad: 'Pantheon', yer: 'Roma, MS 113–125', m: 'Yaklaşık iki bin yıldır ayakta duran donatısız beton kubbe, Roma mühendisliğinin ve malzeme bilgisinin zirvesidir.', d: 'Malzemenin davranışını anlamak biçimi belirler.' } },
  'Bizans ve Gotik': { sv: 'orta',
    il: [['Pandantif', 'Kare planın üzerine dairesel kubbe oturtmak için köşelerde küresel üçgenler (pandantif) kullanılır. Ayasofya bu çözümü anıtsal ölçekte uyguladı.'], ['Gotik iskelet', 'Sivri kemer, kaburgalı tonoz ve uçan payanda yükü noktalara toplar; duvar taşıyıcılıktan kurtulur ve vitraya dönüşür.']],
    coz: { s: 'Gotik bir katedralde duvar neden ince ve camlı olabildi?', a: ['Tonoz yükü kaburgalarla ayaklara toplanır.', 'Ayaklardaki yatay itki dışarıdaki uçan payandalara aktarılır.', 'Duvar taşıyıcı olmaktan çıkar → büyük vitray pencereler.'], c: 'Yük yolu iskelete taşındığı için duvar ışığa açıldı.' },
    ha: [['Ayasofya’yı Osmanlı yapısı sanmak', 'Ayasofya 537’de Bizans döneminde Anthemios ve İsidoros tarafından yapıldı.']],
    va: { ad: 'Ayasofya', yer: 'İstanbul, 532–537', m: 'Yaklaşık 31 m çaplı kubbe, pandantifler ve yarım kubbelerle büyük bir merkezi mekân oluşturur. Kubbe tabanındaki pencere dizisi kubbeyi “havada asılı” gösterir.', d: 'Strüktür ve ışık birlikte mekân deneyimi yaratır.' } },
  'Selçuklu ve Osmanlı mimarlığı': { sv: 'orta',
    il: [['Sinan’ın üç evresi', 'Sinan kendi yapılarını çıraklık (Şehzade), kalfalık (Süleymaniye) ve ustalık (Selimiye) olarak sınıflar. Her evrede merkezi kubbeyi taşıyan sistem sadeleşir ve mekân bütünleşir.'], ['Külliye', 'Cami, medrese, imaret, darüşşifa, hamam ve çarşı birlikte bir kent merkezi oluşturur: mimarlık bir kent kurgusudur.']],
    coz: { s: 'Selimiye’de kubbe neden sekiz ayağa oturur?', a: ['Sekizgen taşıyıcı, kubbe ile kare dış duvar arasında geçiş sağlar.', 'Ayaklar duvara yakın çekilerek iç mekân tek ve bütün bir alan olur.', 'Kubbe çapı ≈ 31 m.'], c: 'Sekiz ayak, merkezi mekânı bölmeden büyük kubbeyi taşımanın Sinan’ın çözümüdür.' },
    ha: [['Selçuklu taçkapısını yalnız süs saymak', 'Taçkapı yapının kente yüzüdür ve hiyerarşiyi kurar.']],
    va: { ad: 'Divriği Ulu Camii ve Darüşşifası', yer: 'Sivas, 1228–1229', m: 'Anadolu Selçuklu döneminin bu yapısındaki taş işçiliği dünyada eşsizdir; 1985’te UNESCO Dünya Mirası Listesi’ne alındı.', d: 'Zanaat ve süsleme de mimari bilginin parçasıdır.' } },
  'Rönesans ve Barok': { sv: 'orta',
    il: [['Perspektif ve Brunelleschi', 'Brunelleschi doğrusal perspektifi geometrik olarak tanımladı ve Floransa Katedrali’nin kubbesini iskelesiz, çift kabuklu ve balık sırtı tuğla örgüsüyle yükseltti.'], ['Barok mekân', 'Barok, hareketi ve ışığı mekânın içine taşır: eliptik planlar, kıvrılan cepheler, gizli ışık kaynakları. Borromini’nin San Carlo alle Quattro Fontane’si küçük bir parselde büyük bir mekân yanılsaması yaratır.']],
    coz: { s: 'Palladio’nun Villa Rotonda’sı neden dört cephesi aynı tasarlanmıştır?', a: ['Villa tepede, dört yöne manzaraya bakar.', 'Merkezi planlı, simetrik düzen ideal geometri arayışıdır.', 'Her cephede tapınak cephesi (portiko) vardır.'], c: 'Yere ve ideal geometriye cevap: dört yöne eşit açılan merkezi plan.' },
    ha: [['Barok’u yalnız aşırı süs olarak görmek', 'Barok, mekânsal kurgu ve ışık ustalığıdır.']] },
  'Sanayi devrimi ve modernizm': { sv: 'orta',
    il: [['Beş ilke', 'Le Corbusier: pilotiler, serbest plan, serbest cephe, bant pencere ve çatı bahçesi. Hepsi betonarme iskeletin duvarı taşıyıcılıktan kurtarmasıyla mümkündür.'], ['Bauhaus', '1919’da Weimar’da kurulan okul sanat, zanaat ve endüstriyi birleştirdi; temel tasarım dersleri bugün de mimarlık eğitiminin ilk yılıdır.']],
    coz: { s: 'Villa Savoye’da bant pencere neden mümkün?', a: ['Döşemeyi kolonlar taşır, cephe taşıyıcı değildir.', 'Kolonlar cepheden geri çekilir (serbest cephe).', 'Cephe boyunca kesintisiz yatay pencere açılabilir.'], c: 'Serbest cephe → bant pencere: strüktür ve cephe ayrıldı.' },
    ha: [['Modernizmi yalnız “süssüzlük” saymak', 'Modernizm yeni malzeme, yeni yaşam ve yeni kent önerisidir.']],
    va: { ad: 'Villa Savoye', yer: 'Poissy, 1928–1931', m: 'Beş ilkenin manifestosu: araba ile gelinen zemin kat, rampa ile yükselen “mimari gezinti” ve çatı bahçesi.', d: 'Strüktürel bir yenilik yeni bir mekân dili doğurur.' } },
  'Cumhuriyet mimarlığı ve çağdaş eğilimler': { sv: 'orta',
    il: [['Dönemler', 'Birinci Ulusal Mimarlık (Vedat Tek, Kemalettin), 1930’ların modernizmi (Seyfi Arkan, Bruno Taut, Clemens Holzmeister), İkinci Ulusal Mimarlık (Sedad Hakkı Eldem) ve 1950’lerden sonra uluslararası üslup.'], ['Yerellik tartışması', 'Turgut Cansever ve Sedad Hakkı Eldem gibi mimarlar modern ile yerel arasında bir dil aradı; tartışma bugün de sürüyor.']],
    coz: { s: 'Türk Tarih Kurumu binası neden önemli bir örnek?', a: ['Turgut Cansever ve Ertur Yener’in tasarımı (1966).', 'Avlu, yerel malzeme ve çağdaş strüktür birlikte.', '1980’de Ağa Han Mimarlık Ödülü aldı.'], c: 'Modern mimarlığın yere ve geleneğe saygılı bir yorumu.' },
    ha: [['Cumhuriyet mimarlığını tek üsluplu sanmak', 'Dönem birbirine karşı gelişen birkaç akımdan oluşur.']] }
});

/* ---------------- Taşıyıcı Sistemler ---------------- */
ek({
  'Yükler ve yük yolu': { sv: 'temel',
    il: [['Yük türleri', 'Sabit yükler (öz ağırlık, kaplama), hareketli yükler (insan, eşya), kar, rüzgâr ve deprem. Konutta hareketli yük tipik olarak 2 kN/m² mertebesindedir; toplanma alanlarında daha yüksektir.'], ['Kesintisiz yük yolu', 'Her yük döşemeden kirişe, kirişten kolona, kolondan temele kesintisiz inmelidir. Yük yolu kırıldığında (kolonun alt katta kalkması gibi) yapı zayıflar.']],
    coz: { s: '5 × 6 m bir döşeme alanında sabit yük 6 kN/m², hareketli yük 2 kN/m². Döşemenin toplam servis yükü?', a: ['Toplam yayılı yük = 6 + 2 = 8 kN/m².', 'Alan = 30 m².', 'Toplam = 8 × 30 = 240 kN ≈ 24 ton.'], c: '240 kN; bu yük kirişler aracılığıyla dört kolona paylaşılır.' },
    ha: [['Deprem yükünü düşey sanmak', 'Deprem yükü yataydır; kolonları ve perdeleri yanlamasına zorlar.']] },
  'Kiriş ve kolon davranışı': { sv: 'orta',
    il: [['Kiriş yüksekliği', 'Betonarme kirişte ön boyut h ≈ L/10–L/12. Açıklık iki katına çıkınca eğilme momenti dört katına çıkar (M = qL²/8): bu yüzden açıklık hızla pahalılaşır.'], ['Kolon kesiti', 'TBDY 2018’e göre dikdörtgen kolonun kısa kenarı en az 300 mm ve kesit alanı en az 75.000 mm² olmalıdır. Kuvvetli kolon - zayıf kiriş ilkesi deprem güvenliğinin temelidir.']],
    coz: { s: '6 m açıklıklı betonarme kirişin ön boyutu?', a: ['h ≈ L/12 = 600/12 = 50 cm.', 'h ≈ L/10 = 60 cm (ağır yük).', 'Genişlik b ≈ 25–30 cm.'], c: 'Yaklaşık 30 × 50–60 cm; kat yüksekliğinde bu derinlik hesaba katılmalı.' },
    ha: [['Kirişi duvarın içine “gizleyebilirim” sanmak', '50 cm kiriş tavandan sarkar; kesitte ve pencere lentosunda hesaba kat.'], ['Kısa kolon oluşturmak', 'Bant pencere ya da ara kat kolonu kısaltırsa kesme kırılması olur.']] },
  'Betonarme çerçeve ve perdeler': { sv: 'orta',
    il: [['Perde yerleşimi', 'Perdeler planda simetrik ve olabildiğince dışa yakın konursa burulmaya karşı en etkili olur. Tek tarafa toplanmış perde (ör. yalnız merdiven çekirdeği) burulma düzensizliği yaratabilir.'], ['Döşeme türleri', 'Plak, dişli (asmolen), kaset ve kirişsiz (mantar) döşeme farklı açıklık ve tesisat ihtiyaçlarına cevap verir.']],
    coz: { s: 'Kare planlı 5 katlı bir yapıda perdeyi yalnız kuzeydeki merdiven çekirdeğine koymak neden sorunlu?', a: ['Rijitlik merkezi kuzeye kayar.', 'Kütle merkezi ortada kalır → aradaki fark burulma yaratır.', 'Çözüm: perdeleri iki yönde ve plana dengeli dağıt.'], c: 'Burulma düzensizliği; perdeleri dengeli dağıtmak gerekir.' },
    ha: [['Perdeyi pencere gibi “boşluklu” düşünmek', 'Perdedeki büyük boşluklar davranışı bozar; boşluk yerini statikçiyle belirle.']] },
  'Deprem ve düzensizlikler': { sv: 'ileri',
    il: [['Planda düzensizlikler', 'TBDY 2018: A1 burulma, A2 döşeme süreksizliği, A3 planda çıkıntılar. L, T, U planlar derz ile ayrılabilir.'], ['Düşeyde düzensizlikler', 'B1 komşu katlar arası dayanım düzensizliği (zayıf kat), B2 rijitlik düzensizliği (yumuşak kat), B3 taşıyıcı sistemin düşey elemanlarının süreksizliği. Zemin katı dükkân olup üstü dolu duvarlı yapılar tipik yumuşak kat örneğidir.']],
    coz: { s: 'Zemin kat tamamen camlı dükkân, üst katlar dolu duvarlı konut. Hangi düzensizlik riski var ve ne yapılır?', a: ['Üst katlar dolgu duvarlarla rijit, zemin kat esnek.', 'B2 yumuşak kat / B1 zayıf kat riski.', 'Çözüm: zemin katta perde ya da çapraz sistem; rijitliği katlar arasında dengele.'], c: 'Yumuşak kat; zemin kata perde eklenmeli.' },
    ha: [['Deprem güvenliğini yalnız statikçiye bırakmak', 'Plan ve kütle kararları mimarındır; düzensizliği mimar yaratır.']] },
  'Çelik, ahşap ve geniş açıklıklar': { sv: 'orta',
    il: [['Kafes kiriş', 'Üçgenlerden oluşan kafes sistemde çubuklar eksenel çekme ya da basınç taşır; büyük açıklıklar az malzemeyle geçilir. Yükseklik açıklığın yaklaşık 1/10–1/15’i kadardır.'], ['Kütle ahşap', 'Çapraz lamine ahşap (CLT) ve tutkallı lamine ahşap (glulam) prefabrik, hafif ve karbon depolayan sistemlerdir; yangında kömürleşme tabakası çekirdeği korur.']],
    coz: { s: '30 m açıklıklı bir spor salonu çatısı için çelik kafes kirişin yaklaşık yüksekliği?', a: ['h ≈ L/12 = 30/12 = 2,5 m.', 'h ≈ L/15 = 2,0 m.', 'Kafes içinden tesisat geçirilebilir.'], c: 'Yaklaşık 2,0–2,5 m.' },
    ha: [['Çeliği yangına dayanıklı sanmak', 'Çelik yüksek sıcaklıkta dayanımını hızla kaybeder; yangın boyası ya da kaplama gerekir.']],
    va: { ad: 'Crystal Palace', yer: 'Londra, 1851', m: 'Joseph Paxton’ın yapısı standart demir ve cam elemanlarla birkaç ayda kuruldu: prefabrikasyonun ve modüler tasarımın ilk büyük örneği.', d: 'Standart parça, hız ve geniş açıklık demektir.' } }
});

/* ---------------- Temel Tasarım ---------------- */
ek({
  'Nokta, çizgi, düzlem, hacim': { sv: 'temel',
    il: [['Düzlemle mekân tanımlamak', 'Tek bir yatay düzlem (döşeme ya da örtü) bir alan tanımlar; iki paralel düşey düzlem bir yön; üç düzlem bir köşe ve sığınak; dört düzlem kapalı bir oda. Mekân, sınırların ne kadar açık ya da kapalı olduğuyla anlam kazanır.'], ['Çizgisel eleman', 'Kolon dizisi, saçak ya da ağaç sırası gibi çizgisel elemanlar duvar olmadan mekânı tanımlar.']],
    coz: { s: 'Açık bir meydanda yalnız bir zemin düzlemiyle bir “oturma alanı” nasıl tanımlarsın?', a: ['Zemini malzeme değişimiyle ayır.', 'Birkaç basamak yükselt ya da alçalt.', 'Üstüne hafif bir örtü ya da ağaç taçları ekle.'], c: 'Duvar olmadan da mekân kurulabilir: zemin, kot ve örtü yeter.' },
    ha: [['Mekânı yalnız dört duvarla düşünmek', 'Mekân sınır tanımıdır; sınırlar açık da olabilir.']] },
  'Algı ve Gestalt ilkeleri': { sv: 'temel',
    il: [['İlkeler', 'Yakınlık, benzerlik, süreklilik, kapalılık ve şekil-zemin. Göz birbirine yakın ya da benzer öğeleri grup olarak okur.'], ['Paftada Gestalt', 'Pafta düzeninde yakınlık ile ilgili çizimleri gruplar, hizalarla süreklilik kurar, beyaz alanla nefes bırakırsın.']],
    coz: { s: 'Bir cephede 12 pencere var. Dördünü bir grup olarak okutmak için ne yaparsın?', a: ['Dört pencereyi birbirine yaklaştır (yakınlık).', 'Ortak bir çerçeve ya da malzeme ver (benzerlik/kapalılık).', 'Diğerlerinden farklı boyut seç (zıtlık).'], c: 'Yakınlık + ortak çerçeve: göz dört pencereyi tek öğe okur.' },
    ha: [['Her öğeyi eşit vurgulamak', 'Gruplama olmadan göz yorulur; hiyerarşi kur.']] },
  'Ritim, tekrar ve hiyerarşi': { sv: 'orta',
    il: [['Ritim türleri', 'Düzenli (a-a-a), değişen (a-b-a-b), ilerleyen (büyüyen ya da küçülen) ve kesintili ritim. Cephede pencere aralığı, iç mekânda kolon dizisi ritmi kurar.'], ['Hiyerarşi', 'Boyut, biçim, konum ya da malzeme farkıyla bir öğe diğerlerinden önemli kılınır: giriş, ana salon, kubbe.']],
    coz: { s: 'Eşit 6 pencereli bir cephede girişi vurgulamanın üç yolu?', a: ['Girişi daha büyük ve farklı oranlı yap (boyut).', 'Ritmi giriş noktasında kır (kesinti).', 'Girişe saçak ya da farklı malzeme ver (malzeme).'], c: 'Ritmi bilinçli kırmak hiyerarşi kurar.' },
    ha: [['Ritmi bozmanın her zaman kötü olduğunu sanmak', 'Bilinçli kesinti önemli olanı gösterir.']] },
  'Denge ve simetri': { sv: 'temel',
    il: [['Asimetrik denge', 'Büyük bir kütle eksene yakın, küçük kütleler uzağa konarak görsel denge kurulabilir: kaldıraç gibi. Modern mimarlık çoğu zaman bu dengeyi kullanır.'], ['Simetri ve anlam', 'Simetri resmiyet, merkez ve sükûnet; asimetri hareket ve özgürlük çağrıştırır.']],
    coz: { s: 'Bir pavyonda büyük salonu sola koydun. Görsel dengeyi nasıl kurarsın?', a: ['Sağa küçük ama dikey bir öğe (kule, çatı feneri).', 'Sağa uzun alçak bir saçak.', 'Zemin ve peyzajla sağ tarafı güçlendir.'], c: 'Kütle farkını yükseklik, uzunluk ya da renk karşı ağırlığıyla dengele.' },
    ha: [['Dengeyi yalnız simetriyle kurmak', 'Asimetrik denge daha dinamik sonuç verir.']] },
  'Oran ve ölçü düzenleri': { sv: 'orta',
    il: [['Altın oran', 'φ ≈ 1,618. Altın dikdörtgenden bir kare çıkarıldığında kalan dikdörtgen yine altın orandadır: kendini tekrar eden bir düzen.'], ['Modulor', 'Le Corbusier’nin insan boyutuna (1,83 m boy, kol yukarıda 2,26 m) ve altın orana dayalı ölçü dizisi; Unité d’Habitation’da uygulandı.']],
    coz: { s: '2,40 m genişliğinde altın oranlı bir pencerenin yüksekliği?', a: ['Yatay altın dikdörtgen: yükseklik = 2,40 ÷ 1,618 ≈ 1,48 m.', 'Düşey altın dikdörtgen: yükseklik = 2,40 × 1,618 ≈ 3,88 m.'], c: 'Yatayda ≈ 1,48 m, düşeyde ≈ 3,88 m.' },
    ha: [['Oranı yalnız formülle aramak', 'Oran, insan ölçeği ve kullanımla birlikte anlamlıdır.']],
    va: { ad: 'Unité d’Habitation', yer: 'Marsilya, 1947–1952', m: 'Modulor ölçüleriyle tasarlanan dubleks daireler, iç sokaklar ve çatı terası: ölçü sistemi binanın bütün parçalarını birbirine bağlar.', d: 'Tutarlı bir ölçü sistemi tasarımı birleştirir.' } },
  'Renk, doku ve ışık': { sv: 'orta',
    il: [['Renk ve algı', 'Sıcak renkler yüzeyi yakın, soğuk renkler uzak gösterir. Koyu tavan mekânı alçaltır, açık tavan yükseltir.'], ['Işığın malzemeyle ilişkisi', 'Pürüzlü doku sıyırma ışıkta (yüzeye paralel gelen ışık) belirginleşir; parlak yüzey ışığı yansıtır ve mekânı büyütür.']],
    coz: { s: 'Dar ve uzun bir koridoru daha geniş ve kısa göstermek için?', a: ['Uzun duvarları açık ve soğuk renkte tut.', 'Koridorun sonundaki duvarı sıcak ve koyu renk yap: yakın görünür.', 'Işığı uç duvara yönelt.'], c: 'Uç duvarı sıcak/koyu, yan duvarları açık tut.' },
    ha: [['Rengi en son seçmek', 'Renk ve malzeme tasarımın parçasıdır.']],
    va: { ad: 'Tadao Ando · Işık Kilisesi', yer: 'Osaka, 1989', m: 'Çıplak beton duvardaki haç biçimli yarık, karanlık mekânda tek ışık kaynağıdır. Doku, ışık ve boşluk az malzemeyle güçlü bir atmosfer kurar.', d: 'Işık en güçlü yapı malzemelerinden biridir.' } }
});

/* ---------------- Yapı Bilgisi ---------------- */
ek({
  'Zemin ve temeller': { sv: 'orta',
    il: [['Temel türleri', 'Tekil temel, sürekli (şerit) temel, radye (yayılı) temel ve kazık temel. Zemin zayıfladıkça ve yük arttıkça yükü daha geniş alana ya da derindeki sağlam tabakaya aktarmak gerekir.'], ['Zemin etüdü', 'Sondaj ve laboratuvar deneyleri zemin taşıma gücünü, yeraltı suyunu ve sıvılaşma riskini belirler. Zemin etüdü olmadan temel tasarlanmaz.']],
    coz: { s: '600 kN yük taşıyan bir kolon, zemin emniyet gerilmesi 200 kN/m². Tekil temelin gereken alanı?', a: ['A = 600 ÷ 200 = 3 m².', 'Kare temel: √3 ≈ 1,73 m → 1,80 × 1,80 m.', 'Temel öz ağırlığı da eklenince biraz büyütülür.'], c: '≈ 1,80 × 1,80 m tekil temel.' },
    ha: [['Komşu yapının temelini hesaba katmamak', 'Kazı komşu temelini açığa çıkarabilir; iksa gerekir.']] },
  'Bodrum ve su yalıtımı': { sv: 'orta',
    il: [['Bohçalama', 'Bodrumda su yalıtımı perde ve temelin dış yüzünü kesintisiz sarar; birleşimler bindirmeli yapılır, koruma levhası ve drenaj ile korunur.'], ['Drenaj', 'Perde arkasında drenaj levhası ve temel seviyesinde delikli drenaj borusu, suyu yapıdan uzaklaştırır. Basınçlı yeraltı suyu varsa yalıtım ve perde buna göre tasarlanır.']],
    coz: { s: 'Bodrumda perde duvarın iç yüzü nemleniyor. Sebebi ve çözümü?', a: ['Dış yalıtım kesintili ya da hasarlı.', 'İçten sürülen sürme yalıtım geçici çözüm.', 'Kalıcı çözüm: dıştan kazı, yalıtımın yenilenmesi ve drenaj.'], c: 'Su yalıtımı dışta ve kesintisiz olmalı.' },
    ha: [['Yalıtımı içten yapmak', 'Su basıncı yalıtımı duvardan ayırır; dıştan yapılmalı.']] },
  'Duvarlar': { sv: 'temel',
    il: [['Duvar katmanları', 'Taşıyıcı ya da dolgu katman, ısı yalıtımı, su ve buhar kontrolü, iç ve dış kaplama. Her katmanın görevi ayrıdır; birinin eksikliği diğerini bozar.'], ['Hafif cephe', 'Giydirme cephe (alüminyum-cam), havalandırmalı cephe (alt yapı + yalıtım + boşluk + kaplama) dış kaplamayı yağmurdan ayırır ve yalıtımı kuru tutar.']],
    coz: { s: 'Gazbeton (λ 0,11) tek katman duvarla U ≤ 0,40 W/m²K hedefleniyor. Gerekli kalınlık (Rsi+Rse = 0,17)?', a: ['R ≥ 1/0,40 = 2,5.', 'Gazbeton katmanı R = 2,5 − 0,17 = 2,33.', 'd = 2,33 × 0,11 ≈ 0,26 m → 25–30 cm gazbeton.'], c: '≈ 26 cm; pratikte 25 cm gazbeton + sıva ile sınıra yakın.' },
    ha: [['Duvar ile döşeme birleşiminde yalıtımı kesmek', 'Döşeme alnı ısı köprüsü olur; yalıtım sürekli olmalı.']] },
  'Döşemeler': { sv: 'orta',
    il: [['Yüzer şap', 'Döşemede darbe sesi için şap, ses yalıtım levhasının üstüne ve duvarlardan kenar bandıyla ayrılarak dökülür. Şap duvara değerse ses köprüsü oluşur.'], ['Döşeme kalınlığı', 'Plak döşeme ön boyutu kısa açıklığın yaklaşık 1/30–1/35’i; uygulamada 12–15 cm. Dişli ve kaset döşeme daha büyük açıklıkları hafif geçer.']],
    coz: { s: 'Kat yüksekliği 3,00 m; betonarme 15 cm, ses yalıtımı 2 cm, şap 5 cm, parke 1,5 cm, asma tavan boşluğu 20 cm. Net iç yükseklik?', a: ['Döşeme paketi: 15 + 2 + 5 + 1,5 = 23,5 cm.', 'Asma tavan: 20 cm.', 'Net: 300 − 23,5 − 20 = 256,5 cm.'], c: '≈ 2,57 m; yönetmelik iç yükseklik sınırını kontrol et.' },
    ha: [['Kat yüksekliğini net yükseklik sanmak', 'Döşeme paketi ve asma tavan net yüksekliği düşürür.']] },
  'Merdivenler': { sv: 'temel',
    il: [['Blondel bağıntısı', '2r + a = 60–64 cm insanın rahat adım boyudur. Dış merdivenlerde ve rampalı alanlarda daha yatık, iç servis merdivenlerinde daha dik merdiven kullanılabilir.'], ['Sahanlık ve baş yüksekliği', 'Uzun kollar ara sahanlıkla bölünür; sahanlık genişliği en az merdiven kol genişliği kadardır. Basamak burnundan tavana baş yüksekliği en az ≈ 2,10 m olmalıdır.']],
    coz: { s: 'Kat yüksekliği 3,06 m. 18 rıht ile rıht ve basamak?', a: ['r = 306 ÷ 18 = 17 cm.', 'a = 63 − 2 × 17 = 29 cm.', 'Tek kol: 17 basamak × 29 = 4,93 m; iki kol + sahanlık daha kompakt.'], c: 'r = 17 cm, a = 29 cm; iki kollu merdiven önerilir.' },
    ha: [['Rıht sayısını basamak sayısıyla karıştırmak', 'Bir kolda basamak sayısı rıht sayısından bir eksiktir.'], ['Baş yüksekliğini unutmak', 'Üst döşeme boşluğu merdivenin üstünde yeterince uzun olmalı.']] },
  'Çatılar': { sv: 'orta',
    il: [['Sıcak ve soğuk çatı', 'Soğuk çatıda yalıtım tavan döşemesinin üstündedir ve çatı arası havalandırılır. Sıcak çatıda yalıtım çatı eğimini izler, çatı arası yaşam alanı olabilir.'], ['Teras çatı', 'Sıralama (geleneksel): taşıyıcı, eğim betonu (≥ %1,5–2), buhar dengeleyici, ısı yalıtımı, su yalıtımı, koruma. Ters teras çatıda su yalıtımı yalıtımın altındadır ve korunur.']],
    coz: { s: '10 m derinliğinde teras çatıda %2 eğim için eğim betonu en yüksek ve en düşük noktası arasındaki fark?', a: ['Fark = 10 × 0,02 = 0,20 m.', 'En ince nokta ≈ 3–5 cm.', 'En kalın nokta ≈ 23–25 cm.'], c: '20 cm fark; yüksek parapet ve süzgeç yerleri buna göre çizilir.' },
    ha: [['Teras çatıyı düz çizmek', 'Eğimsiz terasta su göllenir; süzgeçlere eğim ver.']] },
  'Kapı ve pencereler': { sv: 'temel',
    il: [['Doğrama ısı performansı', 'Pencere toplam ısı geçirgenliği (Uw) cam (Ug), çerçeve (Uf) ve cam kenar bağlantısına bağlıdır. Isı yalıtımlı çerçeve ve çift/üçlü cam ısı kaybını azaltır.'], ['Montaj detayı', 'Pencere duvar yalıtımı hizasına konursa ısı köprüsü azalır. Denizlik dışa eğimli olmalı ve damlalık suyu cepheden uzaklaştırmalı.']],
    coz: { s: '1,20 × 1,50 m pencere, Uw = 1,4 W/m²K; iç 20 °C, dış 0 °C. Saatlik ısı kaybı?', a: ['Alan = 1,8 m².', 'Q = U × A × ΔT = 1,4 × 1,8 × 20 = 50,4 W.', 'Aynı alanda U = 0,40 duvar: 14,4 W.'], c: '≈ 50 W; pencere aynı alandaki duvarın 3,5 katı ısı kaybeder.' },
    ha: [['Pencereyi duvarın dış yüzüne yapıştırmak', 'Yalıtım hattından kopar; ısı köprüsü olur.']] }
});

/* ---------------- arayüz ---------------- */
var A = window.ATL; if (!A) return;
var X = A.X, SV = { temel: ['T', 'temel', '#2E8A5A'], orta: ['O', 'orta', '#D9A23A'], ileri: ['İ', 'ileri', '#C8573A'] };
var st = document.createElement('style');
st.textContent = '.dr-k{margin:26px 0 10px;border-radius:18px;overflow:hidden;border:1.5px solid var(--dr,var(--lac));background:var(--kart)}' +
  '.dr-b{display:flex;align-items:center;gap:12px;padding:14px 16px;background:var(--dr,var(--lac));color:#fff}.dr-b b{font:800 19px var(--bas)}.dr-b span{margin-left:auto;font:700 11px var(--mono);text-transform:uppercase;letter-spacing:.06em;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18)}' +
  '.dr-s{display:flex;gap:4px;flex-wrap:wrap;padding:10px 12px 0}.dr-s button{border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;font-weight:600;font-size:13px}.dr-s button[aria-selected=true]{background:var(--ink);border-color:var(--ink);color:#fff}' +
  '.dr-g{padding:14px 16px 18px}.dr-g h5{font:700 15px var(--bas);margin:12px 0 4px;color:var(--lac)}.dr-g h5:first-child{margin-top:0}.dr-g p{margin:0 0 6px}' +
  '.dr-coz{border-left:4px solid var(--sari);background:#FFF8E2;padding:12px 14px;border-radius:0 12px 12px 0}.dr-coz ol{margin:8px 0;padding-left:20px}.dr-coz li{margin:4px 0}.dr-coz .c{font-weight:700;color:var(--yes)}' +
  '.dr-ha{display:grid;gap:8px}.dr-ha div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dr-ha p{margin:0;padding:10px;border-radius:10px;font-size:14px}.dr-ha .y{background:#FBE6E0}.dr-ha .y::before{content:"✗ ";color:var(--kir);font-weight:800}.dr-ha .d{background:#E4F3EA}.dr-ha .d::before{content:"✓ ";color:var(--yes);font-weight:800}' +
  '.dr-va{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start}.dr-va i{display:grid;place-items:center;width:56px;height:56px;border-radius:14px;background:var(--kag2);font:800 22px var(--bas);font-style:normal;color:var(--lac)}.dr-va small{color:var(--muted)}.dr-va .ders{font-family:var(--el);font-size:16px;color:var(--kir)}' +
  '.dr-sv{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:6px;border-radius:5px;font:700 10px var(--mono);color:#fff;vertical-align:middle}' +
  '@media (max-width:640px){.dr-ha div{grid-template-columns:1fr}}';
document.head.appendChild(st);
A.derinSv = function (q) { var d = D[q.ad]; if (!d || !SV[d.sv]) return ''; var s = SV[d.sv]; return '<i class="dr-sv" style="background:' + s[2] + '" title="seviye: ' + s[1] + '">' + s[0] + '</i>'; };
A.derinHTML = function (k) {
  var d = D[k.ad]; if (!d) return '';
  var sek = [['il', 'İleri bölüm', d.il], ['coz', 'Çözümlü örnek', d.coz], ['ha', 'Sık yapılan hatalar', d.ha], ['va', 'Vaka analizi', d.va]].filter(function (s) { return s[2] && (!Array.isArray(s[2]) || s[2].length); });
  return '<section class="dr-k"><div class="dr-b"><b>Derinleş</b><small>bu konunun ileri katmanı</small><span>seviye: ' + X((SV[d.sv] || SV.temel)[1]) + '</span></div><div class="dr-s" role="tablist">' + sek.map(function (s, i) { return '<button type="button" role="tab" data-dr="' + s[0] + '" aria-selected="' + (i === 0) + '">' + s[1] + '</button>'; }).join('') + '</div><div class="dr-g"></div></section>';
};
var icerik = function (d, s) {
  if (s === 'il') return d.il.map(function (x) { return '<h5>' + X(x[0]) + '</h5><p>' + X(x[1]) + '</p>'; }).join('');
  if (s === 'coz') return '<div class="dr-coz"><b>Soru.</b> ' + X(d.coz.s) + '<details><summary style="cursor:pointer;font-weight:600;margin-top:8px">Önce kendin çöz, sonra adımları aç</summary><ol>' + d.coz.a.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ol><p class="c">Sonuç: ' + X(d.coz.c) + '</p></details></div>';
  if (s === 'ha') return '<div class="dr-ha">' + d.ha.map(function (x) { return '<div><p class="y">' + X(x[0]) + '</p><p class="d">' + X(x[1]) + '</p></div>'; }).join('') + '</div>';
  if (s === 'va') return '<div class="dr-va"><i>' + X(d.va.ad.charAt(0)) + '</i><div><b>' + X(d.va.ad) + '</b><br><small>' + X(d.va.yer || '') + '</small><p style="margin-top:6px">' + X(d.va.m) + '</p><p class="ders">Ders: ' + X(d.va.d) + '</p></div></div>';
  return '';
};
A.derinBagla = function (G, k) {
  var d = D[k.ad], kap = G.querySelector('.dr-k'); if (!d || !kap) return;
  var r = kap.closest('.at-ds'); if (r) kap.style.setProperty('--dr', getComputedStyle(r).getPropertyValue('--dr') || '');
  var g = kap.querySelector('.dr-g'), bt = kap.querySelectorAll('[data-dr]');
  var ac = function (s) { g.innerHTML = icerik(d, s); bt.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-dr') === s); }); };
  bt.forEach(function (b) { b.onclick = function () { ac(b.getAttribute('data-dr')); }; });
  if (bt[0]) ac(bt[0].getAttribute('data-dr'));
};
})();
