/* Temel Tasarım · 1. sınıf */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.temel = {
  ad: "Temel Tasarım", yil: 1, renk: "#C8573A",
  ozet: "Görsel dilin alfabesi: nokta, çizgi, düzlem ve hacim; algı (Gestalt) ilkeleri; ritim, denge, oran, kontrast, renk ve doku. Mimari kompozisyonun ilk adımları.",
  kitap: [
  { b: "Öğeler", k: [
    { ad: "Nokta, çizgi, düzlem, hacim",
      a: "Temel tasarım, biçimi oluşturan en yalın öğelerle başlar. Nokta bir konumu işaret eder; hareket eden nokta çizgiyi, hareket eden çizgi düzlemi, hareket eden düzlem hacmi oluşturur. Mimarlıkta kolon bir noktanın, kiriş ve duvar kenarı çizginin, duvar ve döşeme düzlemin, mekân ise hacmin karşılığıdır. Bu öğelerin nasıl bir araya geldiği mekânın karakterini belirler: tek başına duran bir kolon alanın merkezini, dizilmiş kolonlar bir sınırı, iki paralel duvar bir yönü tanımlar.",
      alt: [["Düzlemlerle mekân tanımlama", "Tek bir yatay düzlem (zemin ya da çatı) bir alanı işaretler; bir düşey düzlem cephe oluşturur; L biçimli iki düzlem bir köşe, U biçimli üç düzlem yönlenmiş bir iç mekân, dört düzlem kapalı bir oda tanımlar."], ["Çizgisel öğeler", "Kolon dizileri, kirişler ve çerçeveler mekânı kapatmadan tanımlar; geçirgen sınırlar oluşturur."]],
      cz: [
        { t: "Nokta: bir konum. Tek başına bir kolon alanın merkezini tanımlar.", s: [["O", 70, 130, "nokta"]] },
        { t: "Çizgi: hareket eden nokta. Kolon dizisi bir sınır çizer.", s: [["L", 120, 130, 200, 130, "k"], ["O", 120, 160, ""], ["O", 140, 160, ""], ["O", 160, 160, ""], ["O", 180, 160, ""], ["O", 200, 160, ""]] },
        { t: "Düzlem: hareket eden çizgi. L biçimli iki duvar bir köşe tanımlar.", s: [["P", "240,80 240,180 320,180", "k"], ["H", "240,180 320,180 320,186 240,186", "beton"], ["T", 280, 200, "düzlem", 11]] },
        { t: "Hacim: düzlemler kapandığında mekân oluşur.", s: [["P", "330,110 360,95 390,110 390,170 360,185 330,170", "k", 1], ["L", 360, 125, 360, 185, "k"], ["L", 330, 110, 360, 125, "k"], ["L", 390, 110, 360, 125, "k"], ["T", 360, 210, "hacim", 11]] }
      ],
      kv: [["Nokta", "Konum belirten, boyutsuz kabul edilen öğe."], ["Çizgi", "Noktanın hareket izi; yön ve uzunluk taşır."], ["Düzlem", "Çizginin hareket izi; yüzey."], ["Hacim", "Düzlemlerle sınırlanmış üç boyutlu biçim."]],
      o: ["Bir park içinde yalnız dört kolon ve üstünde ince bir çatı plağı tasarlıyorsun. Ziyaretçi bu yapıda bir “mekân” algılar mı?", "Evet. Yatay çatı düzlemi altındaki alanı işaretler, köşelerdeki dört kolon sınırı tanımlar; duvar olmadan da yarı açık, geçirgen bir mekân algılanır (örneğin bir çardak ya da pavyon)."],
      t: [
        ["Hareket eden bir çizginin izi ne oluşturur?", ["Düzlem", "Nokta", "Hacim", "Doku", "Renk"], 0, "Nokta → çizgi → düzlem → hacim."],
        ["Mimarlıkta tek başına duran bir kolon hangi temel öğeye karşılık gelir?", ["Nokta", "Düzlem", "Hacim", "Doku", "Renk"], 0, "Kolon planda bir noktadır ve alanın merkezini işaretler."],
        ["Üç düşey düzlemin U biçiminde birleşmesi nasıl bir mekân tanımlar?", ["Bir yöne açılan, yönlenmiş iç mekân", "Tamamen kapalı oda", "Sınırsız açık alan", "Yalnız bir köşe", "Hiçbir mekân"], 0, "Açık kenar mekâna bir yön verir."],
        ["Kolon dizisinin mekânsal etkisi nedir?", ["Kapatmadan, geçirgen bir sınır tanımlar", "Mekânı tamamen kapatır", "Hiçbir etkisi yoktur", "Yalnız yük taşır", "Rengi belirler"], 0, "Dizi hâlinde kolonlar görsel bir sınır çizer ama geçişe izin verir."],
        ["Yatay bir çatı plağının altındaki alan nasıl algılanır?", ["İşaretlenmiş, yarı açık bir mekân", "Kapalı oda", "Algılanmaz", "Yalnız bir çizgi", "Bir nokta"], 0, "Üstten bir düzlem altındaki alanı tanımlar."]
      ] },
    { ad: "Algı ve Gestalt ilkeleri",
      a: "Gestalt kuramına göre göz parçaları tek tek değil, bir bütün olarak algılar. Yakınlık, benzerlik, süreklilik, kapalılık ve şekil-zemin ilişkisi gibi ilkeler, bir kompozisyonun nasıl okunacağını belirler. Mimar bu ilkelerle cephedeki pencereleri gruplar, girişi öne çıkarır, karmaşık bir programı anlaşılır bir bütüne dönüştürür.",
      alt: [["Yakınlık", "Birbirine yakın öğeler bir grup olarak algılanır. Cephede pencereleri ikişer gruplamak ritmi değiştirir."], ["Benzerlik", "Aynı biçim, renk ya da boyuttaki öğeler bir aile olarak okunur."], ["Kapalılık ve süreklilik", "Göz eksik çizgileri tamamlar ve kesintisiz yolları izler; bu yüzden kesik bir çerçeve de çerçeve olarak algılanır."], ["Şekil ve zemin", "Bir öğe ancak zemininden ayrıştığı ölçüde görünür. Nolli’nin Roma planı, kamusal iç mekânları sokaklarla birlikte “boşluk” olarak göstererek kentte şekil-zemin ilişkisini anlatır."]],
      cz: [
        { t: "Yakınlık: aynı daireler, aralıkları değişince iki grup olarak okunur.", s: [["C", 40, 70, 10, "k"], ["C", 66, 70, 10, "k"], ["C", 92, 70, 10, "k"], ["C", 150, 70, 10, "k"], ["C", 176, 70, 10, "k"], ["C", 202, 70, 10, "k"], ["T", 120, 105, "yakınlık", 11]] },
        { t: "Benzerlik: kareler ve daireler sıra hâlinde değil, tür olarak gruplanır.", s: [["R", 250, 50, 18, 18, "k"], ["C", 299, 59, 9, "k"], ["R", 320, 50, 18, 18, "k"], ["C", 369, 59, 9, "k"], ["R", 250, 80, 18, 18, "k"], ["C", 299, 89, 9, "k"], ["R", 320, 80, 18, 18, "k"], ["C", 369, 89, 9, "k"], ["T", 310, 120, "benzerlik", 11]] },
        { t: "Kapalılık: kesik çizgiler bir kare olarak tamamlanır.", s: [["L", 60, 150, 110, 150, "k"], ["L", 130, 150, 160, 150, "k"], ["L", 160, 150, 160, 230, "k"], ["L", 160, 230, 80, 230, "k"], ["L", 60, 210, 60, 150, "k"], ["T", 110, 252, "kapalılık", 11]] },
        { t: "Şekil-zemin: koyu kütleler ile boşluk yer değiştirebilir; kent dokusunda meydanlar boşlukla okunur.", s: [["H", "230,150 290,150 290,190 270,190 270,230 230,230", "golge"], ["H", "310,150 370,150 370,230 330,230 330,200 310,200", "golge"], ["T", 300, 252, "şekil-zemin", 11]] }
      ],
      kv: [["Gestalt", "Bütünün parçaların toplamından farklı algılandığını savunan algı kuramı."], ["Yakınlık ilkesi", "Yakın öğelerin grup olarak algılanması."], ["Kapalılık ilkesi", "Gözün eksik biçimleri tamamlaması."], ["Şekil-zemin", "Bir biçimin arka plandan ayrışarak algılanması."]],
      o: ["Uzun bir cephede 24 eşit pencere var ve jüri “monoton” diyor. Pencere sayısını değiştirmeden nasıl çözersin?", "Yakınlık ilkesiyle pencereleri gruplar (3’lü ya da 4’lü) ve gruplar arasında daha geniş dolu yüzey bırak; girişin üstünde bir grubu farklılaştırarak (benzerliği bozarak) vurgu oluştur. Ritim tekdüzelikten çıkar."],
      t: [
        ["Birbirine yakın öğelerin bir grup olarak algılanması hangi ilkedir?", ["Yakınlık", "Benzerlik", "Kapalılık", "Süreklilik", "Simetri"], 0, "Yakınlık ilkesi."],
        ["Kesikli çizilmiş bir dairenin yine de daire olarak algılanması hangi ilkeyle açıklanır?", ["Kapalılık", "Yakınlık", "Kontrast", "Ritim", "Doku"], 0, "Göz eksik biçimi tamamlar."],
        ["Nolli’nin Roma planı hangi ilişkiyi anlatmasıyla bilinir?", ["Şekil-zemin (dolu-boş)", "Renk kontrastı", "Altın oran", "Simetri", "Doku"], 0, "Kamusal iç mekânlar ve sokaklar boşluk olarak gösterilir."],
        ["Cephede tekrar eden pencerelerin bir kısmını farklı biçimde yapmak hangi ilkeyi bozarak vurgu yaratır?", ["Benzerlik", "Kapalılık", "Şekil-zemin", "Süreklilik", "Yakınlık"], 0, "Benzerlik bozulunca farklı öğe öne çıkar."],
        ["Gestalt kuramının temel önermesi nedir?", ["Bütün, parçaların toplamından farklı algılanır", "Renk en önemli öğedir", "Simetri her zaman güzeldir", "Ölçek önemsizdir", "Parçalar tek tek algılanır"], 0, "Algı bütünsel çalışır."]
      ] },
    { ad: "Ritim, tekrar ve hiyerarşi",
      a: "Ritim, öğelerin düzenli ya da değişken aralıklarla tekrarıdır; müzikte olduğu gibi mimaride de zamanı ve hareketi düzenler. Kolon aralıkları, pencere dizileri, kat hatları bir yapının ritmini kurar. Hiyerarşi ise öğeler arasında önem sırası oluşturur: giriş, ana salon ya da kule boyut, biçim ve konumla öne çıkar. Ritim düzen verir, hiyerarşi anlam.",
      alt: [["Ritim türleri", "Tekdüze (a-a-a), değişken (a-b-a-b), artan/azalan (gradyan) ve kırık ritim. Değişken ritim tekdüzeliği kırar."], ["Hiyerarşi yolları", "Boyut (en büyük öğe), biçim (farklı biçim), konum (merkez, eksenin ucu) ve malzeme ya da renk farkı."]],
      cz: [
        { t: "Tekdüze ritim: eşit aralıklı dikmeler.", s: [["L", 30, 40, 30, 100, "k"], ["L", 60, 40, 60, 100, "k"], ["L", 90, 40, 90, 100, "k"], ["L", 120, 40, 120, 100, "k"], ["L", 150, 40, 150, 100, "k"], ["L", 180, 40, 180, 100, "k"], ["T", 105, 120, "a a a a", 11]] },
        { t: "Değişken ritim: geniş ve dar aralıklar sırayla.", s: [["L", 220, 40, 220, 100, "k"], ["L", 236, 40, 236, 100, "k"], ["L", 276, 40, 276, 100, "k"], ["L", 292, 40, 292, 100, "k"], ["L", 332, 40, 332, 100, "k"], ["L", 348, 40, 348, 100, "k"], ["T", 284, 120, "a b a b", 11]] },
        { t: "Hiyerarşi: dizinin ortasındaki öğe boyutuyla ve biçimiyle ayrışır; göz ona gider.", s: [["R", 40, 170, 40, 60, "k"], ["R", 100, 170, 40, 60, "k"], ["P", "160,230 160,150 200,125 240,150 240,230", "v", 1], ["R", 260, 170, 40, 60, "k"], ["R", 320, 170, 40, 60, "k"], ["T", 200, 250, "giriş", 11]] }
      ],
      kv: [["Ritim", "Öğelerin belirli aralıklarla tekrarı."], ["Hiyerarşi", "Öğeler arasında önem sırası."], ["Vurgu", "Bir öğenin farklılaşarak öne çıkması."], ["Modül", "Tekrar eden ölçü birimi."]],
      o: ["Bir okul cephesinde giriş kaybolmuş: bütün kapı ve pencereler aynı. Hiyerarşiyi nasıl kurarsın?", "Girişi boyutla (daha yüksek ve geniş), biçimle (saçak, çerçeve, girinti), konumla (eksen ya da köşe) ve malzemeyle (farklı renk, ahşap) öne çıkar. Ritmi bozmadan ritmin içinde bir istisna olarak ele al."],
      t: [
        ["a-b-a-b biçiminde dizilen aralıklar hangi ritim türüdür?", ["Değişken ritim", "Tekdüze ritim", "Kırık ritim", "Gradyan", "Simetri"], 0, "İki farklı aralık sırayla tekrar eder."],
        ["Bir yapıda girişi öne çıkarmak hangi tasarım kavramıdır?", ["Hiyerarşi", "Doku", "Tekrar", "Kapalılık", "Modül"], 0, "Hiyerarşi öğeler arasında önem sırası kurar."],
        ["Aşağıdakilerden hangisi hiyerarşi kurmanın bir yolu değildir?", ["Bütün öğeleri aynı yapmak", "Boyut farkı", "Biçim farkı", "Konum (eksenin ucu)", "Malzeme farkı"], 0, "Aynılık hiyerarşiyi ortadan kaldırır."],
        ["Kolonların eşit aralıklarla dizilmesi cephede ne oluşturur?", ["Tekdüze ritim", "Kontrast", "Asimetri", "Doku", "Şekil-zemin"], 0, "Eşit aralık tekdüze ritimdir."],
        ["Ritim mimaride en çok neyi düzenler?", ["Hareket ve algı sırasını", "Yalnız rengi", "Yalnız malzemeyi", "Isı yalıtımını", "Yapı maliyetini"], 0, "Ritim gözün ve bedenin mekândaki hareketini düzenler."]
      ] }
  ] },
  { b: "Kompozisyon", k: [
    { ad: "Denge ve simetri",
      a: "Denge, kompozisyondaki görsel ağırlıkların birbirini karşılamasıdır. Simetrik denge bir eksenin iki yanında aynı öğelerle kurulur; resmî, durağan ve anıtsal bir etki verir. Asimetrik denge farklı öğelerin görsel ağırlıklarının dengelenmesiyle kurulur: büyük ve açık bir kütle, küçük ama koyu bir kütleyle dengelenebilir. Işınsal (radyal) simetri ise bir merkez etrafında döner; kubbeli yapılar ve meydanlar örnektir.",
      alt: [["Görsel ağırlık", "Boyut, ton (koyu daha ağır), doku, yalıtılmışlık ve merkezden uzaklık görsel ağırlığı artırır."], ["Modern mimaride asimetri", "Modernizm işlevi cepheye taşıyınca simetri zorunluluğu kalktı; Villa Savoye ya da Barselona Pavyonu dengeyi asimetrik kurar."]],
      cz: [
        { t: "Simetrik denge: eksenin iki yanında aynı kütleler.", s: [["L", 100, 30, 100, 230, "e"], ["R", 40, 120, 40, 80, "k"], ["R", 120, 120, 40, 80, "k"], ["R", 80, 80, 40, 120, "k"]] },
        { t: "Asimetrik denge: büyük açık kütle sağda, küçük koyu kütle solda.", s: [["L", 300, 30, 300, 230, "e"], ["H", "220,150 250,150 250,200 220,200", "golge"], ["R", 280, 90, 100, 110, "k"], ["L", 200, 200, 390, 200, "i"], ["P", "300,200 292,215 308,215", "k", 1]] }
      ],
      kv: [["Simetri", "Bir eksenin iki yanında öğelerin aynalanması."], ["Asimetrik denge", "Farklı öğelerin görsel ağırlıklarının dengelenmesi."], ["Radyal simetri", "Bir merkez etrafında dönen düzen."], ["Görsel ağırlık", "Bir öğenin göz üzerindeki çekim gücü."]],
      o: ["Bir kütüphane tasarlıyorsun: büyük okuma salonu tek bir kütle, yönetim ve kafe küçük kütleler. Simetrik mi asimetrik mi düzenlersin?", "Program eşit olmayan büyüklükte parçalar içeriyorsa asimetrik denge daha doğaldır: büyük okuma salonunu küçük ama yoğun ve koyu malzemeli yönetim-kafe kütlesiyle, giriş meydanını eksen dışına alarak dengele. Simetri, programı zorla eşitlemeye iter."],
      t: [
        ["Resmî ve anıtsal bir etki için en çok hangi denge kullanılır?", ["Simetrik", "Asimetrik", "Dengesizlik", "Rastgele", "Gradyan"], 0, "Simetri durağan ve anıtsal etki verir."],
        ["Görsel ağırlığı artıran özellik hangisidir?", ["Koyu ton", "Açık ton", "Küçük boyut", "Merkeze yakınlık", "Saydamlık"], 0, "Koyu öğeler daha ağır algılanır."],
        ["Bir merkez etrafında dönen düzene ne denir?", ["Radyal simetri", "Eksenel simetri", "Asimetri", "Ritim", "Modül"], 0, "Radyal simetri merkezden yayılır."],
        ["Asimetrik dengenin modern mimarideki önemi nedir?", ["İşlevin biçimi belirlemesine izin verir", "Her zaman daha ucuzdur", "Yönetmelik zorunluluğudur", "Simetriden daha resmîdir", "Hiçbir önemi yoktur"], 0, "Farklı büyüklükteki program parçaları zorlanmadan dengelenebilir."],
        ["Küçük bir koyu kütle büyük açık bir kütleyle nasıl dengelenebilir?", ["Denge noktasından daha uzağa yerleştirilerek", "Daha açık renge boyanarak", "Kaldırılarak", "Aynı boyuta getirilerek", "Ortaya konarak"], 0, "Kaldıraçta olduğu gibi uzaklık ağırlığı artırır."]
      ] },
    { ad: "Oran ve ölçü düzenleri",
      a: "Oran, parçaların birbirine ve bütüne göre büyüklük ilişkisidir. Mimarlık tarihi boyunca oran sistemleri güzelliği ve uyumu açıklamak için kullanılmıştır: Antik Yunan düzenleri, Vitruvius’un insan bedeni oranları, Rönesans’ta tam sayı oranları, altın oran ve Le Corbusier’nin Modulor’u. Ölçek ise bir öğenin insana ya da çevresine göre algılanan büyüklüğüdür; oran ile karıştırılmamalıdır.",
      alt: [["Altın oran", "Bir doğru, büyük parça / küçük parça = bütün / büyük parça olacak biçimde bölünürse oran ≈ 1,618 olur. Altın dikdörtgenden kare çıkarıldığında kalan yine altın dikdörtgendir."], ["Modulor", "Le Corbusier’nin insan boyu ve altın oranla kurduğu ölçü dizisi (kırmızı ve mavi seriler); 1,83 m boyundaki insan ve kaldırılmış kolu 2,26 m referans alınır."], ["İnsan ölçeği", "Kapı, basamak, korkuluk ve oturma yüksekliği insan bedeninden türer. Anıtsal yapılar bilinçli olarak insan ölçeğini aşar."]],
      cz: [
        { t: "Bir kare çiz: kenarı 100 birim.", s: [["R", 60, 80, 100, 100, "k"]] },
        { t: "Karenin alt kenarının ortasından karşı üst köşeye çizilen yarıçapla yay çiz.", s: [["L", 110, 180, 160, 80, "y"], ["A", 110, 180, 111.8, 0, 63.4, "y"], ["O", 110, 180, ""]] },
        { t: "Yayın tabanı kestiği nokta altın dikdörtgeni tamamlar: oran 161,8 / 100 ≈ 1,618.", s: [["L", 160, 180, 221.8, 180, "k"], ["L", 160, 80, 221.8, 80, "k"], ["L", 221.8, 80, 221.8, 180, "k"], ["D", 60, 180, 221.8, 180, "1,618", 18]] },
        { t: "Sağda kalan küçük dikdörtgen de bir altın dikdörtgendir; bölme sonsuza dek sürer.", s: [["L", 160, 141.8, 221.8, 141.8, "i"], ["T", 300, 135, "φ ≈ 1,618", 16]] }
      ],
      kv: [["Oran", "Parçalar arası büyüklük ilişkisi."], ["Ölçek (algısal)", "Bir öğenin insana ya da çevresine göre algılanan büyüklüğü."], ["Altın oran (φ)", "≈ 1,618; a/b = (a+b)/a."], ["Modulor", "Le Corbusier’nin insan bedeni ve altın orana dayanan ölçü dizisi."]],
      o: ["Bir lobide 2,10 m’lik standart kapı yerine 4,50 m’lik bir kapı tasarladın. Bu karar ne anlatır, neye dikkat etmelisin?", "Kapı insan ölçeğini aşarak anıtsal ve davetkâr bir etki yaratır; ama kullanım zorlaşır. Büyük kapının içinde ya da yanında insan ölçeğinde bir kanat (ör. 1,00 × 2,20 m) ve kolay açılır bir mekanizma düşün; erişilebilirliği kontrol et."],
      t: [
        ["Altın oranın yaklaşık değeri nedir?", ["1,618", "1,414", "1,5", "3,14", "2,0"], 0, "φ ≈ 1,618."],
        ["Modulor ölçü sistemi kime aittir?", ["Le Corbusier", "Mies van der Rohe", "Vitruvius", "Mimar Sinan", "Frank Lloyd Wright"], 0, "Le Corbusier Modulor’u insan boyu ve altın orana dayandırdı."],
        ["“Ölçek” ile “oran” arasındaki fark nedir?", ["Oran parçaların birbirine ilişkisi, ölçek insana ya da çevreye göre algılanan büyüklüktür", "Aynı şeydir", "Ölçek yalnız haritalar içindir", "Oran yalnız renklerle ilgilidir", "Ölçek yalnız sayıdır"], 0, "İkisi ayrı kavramlardır."],
        ["Altın dikdörtgenden bir kare çıkarıldığında kalan parça nedir?", ["Yine bir altın dikdörtgen", "Bir kare", "Üçgen", "Bir daire", "Rastgele bir dikdörtgen"], 0, "Altın dikdörtgenin kendini yineleyen özelliği."],
        ["Vitruvius mimarlığın üç ilkesini nasıl tanımlamıştır?", ["Sağlamlık, kullanışlılık, güzellik", "Renk, doku, biçim", "Ölçek, oran, ritim", "Plan, kesit, görünüş", "Ekonomi, hız, teknoloji"], 0, "Firmitas, utilitas, venustas."]
      ] },
    { ad: "Renk, doku ve ışık",
      a: "Renk ve doku, biçimi algılamamızı değiştirir. Sıcak renkler (kırmızı, turuncu) yaklaşır, soğuk renkler (mavi, yeşil) uzaklaşır gibi algılanır; açık tonlar mekânı genişletir, koyu tonlar daraltır. Doku, yüzeyin dokunsal ve görsel niteliğidir: pürüzlü bir taş duvar yan ışıkta derin gölgeler yapar, perdahlı beton ışığı yayar. Işık bu ikisini görünür kılar; aynı malzeme kuzey ışığında ve batı güneşinde başka görünür.",
      alt: [["Renk özellikleri", "Ton (renk özü), değer (açıklık-koyuluk) ve doygunluk. Değer kontrastı biçimi en güçlü biçimde okutur; siyah-beyaz fotoğrafta da çalışır."], ["Renk çarkı", "Itten’in renk çarkında karşılıklı renkler (tamamlayıcı) en güçlü kontrastı, komşu renkler uyumu verir."], ["Malzeme ve doku", "Malzemenin doğal dokusu (ahşap lifi, taşın yüzeyi, brüt betonun kalıp izi) mimari ifadenin parçasıdır."]],
      kv: [["Ton", "Rengin adı: kırmızı, mavi vb."], ["Değer", "Rengin açıklık-koyuluk derecesi."], ["Doygunluk", "Rengin saflık derecesi."], ["Tamamlayıcı renkler", "Renk çarkında karşılıklı duran renkler."], ["Doku", "Yüzeyin dokunsal ve görsel niteliği."]],
      o: ["Kuzeye bakan, derinliği fazla bir sınıf karanlık ve dar görünüyor. Renk ve malzeme kararlarıyla ne yapabilirsin?", "Tavan ve arka duvarı yüksek yansıtıcılı açık renklerle bitir (değer yüksek), pencere söveleri ve iç yüzleri açık yap ki ışık yansısın; sıcak bir vurgu rengini arka duvarda küçük alanlarda kullan. Koyu, mat ve pürüzlü yüzeyleri pencereden uzak tut."],
      t: [
        ["Mekânı daha geniş gösteren renk seçimi hangisidir?", ["Açık değerli renkler", "Koyu değerli renkler", "Doygun kırmızı", "Siyah", "Koyu kahverengi"], 0, "Açık tonlar ışığı yansıtır ve mekânı genişletir."],
        ["Renk çarkında karşılıklı duran renklere ne denir?", ["Tamamlayıcı renkler", "Komşu renkler", "Ana renkler", "Nötr renkler", "Sıcak renkler"], 0, "Karşılıklı renkler tamamlayıcıdır ve en güçlü kontrastı verir."],
        ["Bir yüzeyin dokusu en belirgin hangi ışıkta görünür?", ["Yüzeyi sıyıran yan ışıkta", "Tam karşıdan düz ışıkta", "Karanlıkta", "Yalnız yapay ışıkta", "Doku ışıktan etkilenmez"], 0, "Yan ışık pürüzlerin gölgesini uzatır."],
        ["Biçimi en güçlü okutan kontrast türü hangisidir?", ["Değer (açık-koyu) kontrastı", "Ton farkı", "Doygunluk farkı", "Sıcaklık farkı", "Doku farkı"], 0, "Değer kontrastı siyah-beyaz görüntüde bile biçimi korur."],
        ["Sıcak renkler mekânda genellikle nasıl algılanır?", ["Yaklaşan, öne çıkan", "Uzaklaşan", "Görünmeyen", "Soğuk", "Saydam"], 0, "Sıcak renkler öne çıkar gibi algılanır."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Cephe ritmi", konu: "Ritim ve hiyerarşi",
      olay: "Altı katlı bir yurt binasının 48 m uzunluğundaki güney cephesinde her katta 16 eşit oda penceresi var. Zemin katta giriş, kafeterya ve çalışma salonu bulunuyor. Jüri cepheyi “barkod gibi” buluyor.",
      soru: ["Cephede ritmi nasıl çeşitlendirirsin?", "Girişi hiyerarşiyle nasıl öne çıkarırsın?", "Zemin kat ile üst katlar arasında nasıl bir ilişki kurarsın?"],
      cozum: [["Ritim", "Odaları ikişer gruplayıp gruplar arasında dolu yüzey bırak (a-a-b), ortak mekânları (çalışma köşeleri, merdiven) farklı boyutta açıklıklarla işaretle; güneş kırıcılarla düşey bir ikinci ritim ekle."], ["Hiyerarşi", "Girişte çift yükseklikte bir boşluk, saçak ya da girinti; farklı malzeme; meydan ya da yolla ilişki."], ["Taban", "Zemin katı şeffaf ve geri çekilmiş, üst katları daha dolu ve ritmik yap: taban-gövde-taç ilişkisi."]],
      kontrol: ["En az iki ritim yöntemi önerdim", "Girişi boyut, biçim ya da malzemeyle öne çıkardım", "Zemin kat ile üst katları farklılaştırdım"] },
    { ad: "Altın dikdörtgen ile pano", konu: "Oran",
      olay: "Sergi için 70 cm yüksekliğinde bir pano hazırlıyorsun ve genişliğini altın orana göre belirlemek istiyorsun. Panoya bir de kare fotoğraf alanı yerleştireceksin.",
      soru: ["Panonun genişliği ne olmalı?", "Kare fotoğraf alanını yerleştirince kalan alan ne olur?", "Altın oranı her tasarımda kullanmak zorunlu mu?"],
      cozum: [["Genişlik", "Yatay altın dikdörtgen: genişlik = 70 × 1,618 ≈ 113 cm."], ["Kare", "70 × 70 cm kare çıkınca kalan 43 × 70 cm alan yine yaklaşık altın dikdörtgendir (70 / 43 ≈ 1,63)."], ["Eleştiri", "Altın oran bir araçtır, kural değil; işlev, ölçek ve bağlam oranı belirleyebilir. Uyum farklı oran sistemleriyle de kurulabilir."]],
      kontrol: ["Genişliği hesapladım", "Kalan parçanın altın dikdörtgen olduğunu gösterdim", "Oranın zorunlu olmadığını tartıştım"] }
  ]
};
