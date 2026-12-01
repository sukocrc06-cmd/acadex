/* Yapı Bilgisi · 2. sınıf */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.yapi = {
  ad: "Yapı Bilgisi", yil: 2, renk: "#8A6A3E",
  ozet: "Yapının nasıl kurulduğu: zemin ve temeller, bodrum ve su yalıtımı, duvarlar, döşemeler, merdivenler, çatılar, kapı ve pencereler. Her konu bir sistem kesitiyle paftada adım adım çizilir.",
  kitap: [
  { b: "Zeminden duvara", k: [
    { ad: "Zemin ve temeller",
      a: "Temel, yapının yükünü zemine aktaran elemandır. Temel türü, yapının yükü ve zeminin taşıma gücüyle belirlenir; zemin etüdü olmadan temel seçilmez. Hafif yükler ve sağlam zeminde tekil ya da sürekli temeller yeterli olur. Yükler büyüdükçe ya da zemin zayıfladıkça temeller birleşir ve radye (tek parça plak) temele dönüşür. Zemin çok zayıfsa yük kazıklarla derindeki sağlam tabakaya iletilir. Temel, donma derinliğinin altına indirilir; aksi hâlde donan su zemini kabartır.",
      alt: [["Tekil temel", "Her kolonun altında ayrı bir pabuç. Kolonlar genellikle bağ kirişleriyle birbirine bağlanır; deprem bölgelerinde bu bağlantı zorunlu kabul edilir."], ["Sürekli (mütemadi) temel", "Bir aks boyunca kolonları birleştiren ters T kesitli temel; duvar altlarında da kullanılır."], ["Radye temel", "Bütün yapının altında tek bir betonarme plak; zayıf zeminde ve bodrumlu yapılarda yaygın. Su yalıtımını kolaylaştırır."], ["Kazıklı temel", "Yük, sürtünme ve uç direnciyle derindeki sağlam zemine aktarılır."]],
      cz: [
        { t: "Doğal zemin ve kazı: temel, bitkisel toprağın ve donma derinliğinin altına iner.", s: [["L", 0, 90, 400, 90, "k"], ["H", "0,90 400,90 400,260 0,260", "toprak"], ["L", 0, 140, 400, 140, "g"], ["T", 395, 135, "donma derinliği", 10, "end"]] },
        { t: "Grobeton (düzeltme betonu) ve üstünde betonarme temel pabucu.", s: [["H", "130,205 270,205 270,215 130,215", "beton"], ["H", "140,165 260,165 260,205 140,205", "beton"], ["D", 140, 215, 260, 215, "temel genişliği", 14]] },
        { t: "Kolon temelden yükselir; yük kolondan pabuca, pabuçtan zemine yayılır.", s: [["H", "185,90 215,90 215,165 185,165", "beton"], ["L", 200, 40, 200, 85, "v"], ["L", 192, 75, 200, 85, "v"], ["L", 208, 75, 200, 85, "v"], ["L", 160, 230, 140, 250, "y"], ["L", 240, 230, 260, 250, "y"], ["T", 200, 34, "yük", 11]] },
        { t: "Dolgu ve drenaj: temelin çevresindeki suyu uzaklaştıran delikli boru ve çakıl.", s: [["C", 290, 195, 8, "i"], ["T", 300, 180, "drenaj borusu", 10, "start"]] }
      ],
      m: [["Zemin etüdü", "Temel tasarımından önce zemin ve temel etüt raporu hazırlanır; taşıma gücü ve yeraltı suyu belirlenir."], ["Donma derinliği", "Temel tabanı bölgeye göre değişen donma derinliğinin altına indirilir."], ["Deprem", "TBDY 2018’e göre tekil temeller bağ kirişleriyle iki doğrultuda bağlanır."], ["Grobeton", "Temel altına dökülen ince, donatısız düzeltme betonu."]],
      kv: [["Temel", "Yapı yükünü zemine aktaran eleman."], ["Radye temel", "Yapının altındaki tek parça betonarme plak temel."], ["Kazık", "Yükü derindeki sağlam zemine ileten uzun eleman."], ["Bağ kirişi", "Tekil temelleri birbirine bağlayan kiriş."], ["Grobeton", "Temel altındaki düzeltme betonu."]],
      o: ["Yeraltı suyu seviyesi yüksek, zemini yumuşak bir parselde iki bodrum katlı bir yapı tasarlıyorsun. Hangi temel türünü ve hangi önlemleri düşünürsün?", "Radye temel (gerekirse kazıklı radye) ve bodrumu saran perde duvarlar; temel altından ve perde dışından sürekli su yalıtımı (yalıtım ya da su geçirmez beton sistemi), kazı sırasında iksa ve geçici su düşürme. Kararı mutlaka zemin etüt raporu ve statik projeyle ver."],
      t: [
        ["Zayıf zeminde ve bodrumlu yapılarda yaygın olan, bütün yapının altına yayılan temel türü hangisidir?", ["Radye temel", "Tekil temel", "Sürekli temel", "Kazık başlığı", "Duvar altı temeli"], 0, "Radye, yükü bütün taban alanına yayar."],
        ["Temel tabanı neden donma derinliğinin altına indirilir?", ["Donan suyun zemini kabartmasını önlemek için", "Daha ucuz olduğu için", "Estetik nedenlerle", "Yalıtım için", "Yangın için"], 0, "Donma-çözülme zemini kabartıp temeli oynatır."],
        ["Temel altına dökülen ince düzeltme betonuna ne denir?", ["Grobeton", "Şap", "Radye", "Hatıl", "Lento"], 0, "Grobeton temiz ve düz bir çalışma tabanı sağlar."],
        ["Tekil temeller deprem bölgesinde neyle birbirine bağlanır?", ["Bağ kirişleriyle", "Lentolarla", "Hatıllarla", "Çelik halatla", "Bağlanmaz"], 0, "Bağ kirişleri temellerin birbirinden bağımsız hareketini önler."],
        ["Temel türünü seçmeden önce hangi belge gerekir?", ["Zemin ve temel etüt raporu", "Yapı kullanma izni", "Tapu", "Enerji kimlik belgesi", "Asansör ruhsatı"], 0, "Zeminin taşıma gücü bilinmeden temel seçilmez."]
      ] },
    { ad: "Bodrum ve su yalıtımı",
      a: "Zemine gömülü duvarlar topraktan gelen nemi ve basınçlı suyu içeri almamalıdır. Yalıtım su tarafında, yani perde duvarın dış yüzünde yapılır ve temel altındaki yalıtımla kesintisiz birleşir. Dışta yalıtımı koruyan bir koruma katmanı ve suyu uzaklaştıran drenaj bulunur. Yalıtımın kesintiye uğradığı her köşe, derz ve boru geçişi olası bir sızıntı noktasıdır; detayları bu yüzden özel çözülür.",
      alt: [["Nem ve basınçlı su", "Zemin nemi kılcal yolla yükselir; yeraltı suyu ise hidrostatik basınç yapar. Basınçlı suya karşı daha güçlü sistemler (çok katlı membran ya da su geçirmez beton ve derz bantları) gerekir."], ["Pozitif ve negatif taraf", "Yalıtım su tarafında (pozitif) yapıldığında su basıncı yalıtımı duvara bastırır. İç taraftan (negatif) yapılan yalıtım genellikle onarım içindir."], ["Isı yalıtımı", "Bodrum perdesinde ısı yalıtımı (XPS gibi su emmeyen levhalar) su yalıtımının dışına konabilir; böylece yalıtımı da korur."]],
      cz: [
        { t: "Betonarme perde duvar ve radye temel.", s: [["H", "120,40 150,40 150,210 120,210", "beton"], ["H", "120,210 380,210 380,235 120,235", "beton"], ["L", 0, 40, 120, 40, "k"]] },
        { t: "Su yalıtımı perdenin dış yüzünde ve radyenin altında kesintisiz döner.", s: [["P", "116,40 116,239 380,239", "v"]] },
        { t: "Yalıtımı koruyan ısı yalıtım levhası ve koruma katmanı.", s: [["H", "104,40 115,40 115,239 104,239", "yalitim"], ["L", 100, 40, 100, 245, "i"]] },
        { t: "Drenaj: çakıl dolgu ve temel seviyesinde delikli boru.", s: [["H", "60,90 100,90 100,245 60,245", "toprak"], ["C", 80, 228, 9, "k"], ["T", 80, 255, "drenaj", 10]] },
        { t: "Topraktan gelen su yalıtıma çarpar ve drenajla uzaklaşır; iç mekân kuru kalır.", s: [["L", 20, 150, 55, 150, "v"], ["L", 48, 144, 55, 150, "v"], ["L", 48, 156, 55, 150, "v"], ["T", 260, 130, "kuru bodrum", 12]] }
      ],
      m: [["Yalıtım tarafı", "Su yalıtımı su tarafında (dış yüz) yapılır."], ["Süreklilik", "Perde ve temel yalıtımı kesintisiz birleşir; köşelerde pah ve takviye."], ["Koruma", "Dolgu sırasında yalıtım koruma levhasıyla korunur."], ["Drenaj", "Perde dibinde delikli boru ve filtreli çakıl dolgu."]],
      kv: [["Membran", "Rulo hâlinde serilen su yalıtım örtüsü."], ["Drenaj", "Zemindeki suyu toplayıp uzaklaştıran sistem."], ["Hidrostatik basınç", "Durgun suyun derinlikle artan basıncı."], ["Derz bandı", "Beton döküm derzlerinde su geçişini engelleyen bant."]],
      o: ["Bodrum perdesinin içinde, alt köşede nem lekesi ve küf var. Dışta yalıtım yapılmış. Olası nedenler nelerdir?", "Perde-radye birleşiminde yalıtım kesintisi ya da yırtığı, döküm derzinde derz bandının olmaması, boru geçişlerinde sızdırmazlık eksiği, drenajın tıkanması ya da hiç olmaması. Ayrıca içte yoğuşma da olabilir: ısı yalıtımı yoksa soğuk yüzeyde nem yoğuşur."],
      t: [
        ["Bodrum perdesinde su yalıtımı hangi yüzde yapılır?", ["Su tarafında, dış yüzde", "İç yüzde", "Perdenin ortasında", "Yalnız döşemede", "Yapılmaz"], 0, "Pozitif tarafta su basıncı yalıtımı duvara bastırır."],
        ["Perde dibindeki delikli borunun görevi nedir?", ["Zemindeki suyu toplayıp uzaklaştırmak", "Isıtma", "Havalandırma", "Elektrik geçişi", "Yük taşıma"], 0, "Drenaj su basıncını azaltır."],
        ["Bodrum dış ısı yalıtımında hangi malzeme daha uygundur?", ["Su emmeyen XPS levha", "Cam yünü şilte", "Kâğıt", "Ahşap lif levha", "Kireç sıva"], 0, "Toprakla temas eden yerde su emmeyen levhalar seçilir."],
        ["Su yalıtımında en kritik ilke hangisidir?", ["Kesintisizlik", "Renk", "Kalınlığın her yerde farklı olması", "Yalnız köşelerde yapılması", "Yalıtımın görünür olması"], 0, "Her kesinti olası bir sızıntı noktasıdır."],
        ["Yeraltı suyunun derinlikle artan basıncına ne denir?", ["Hidrostatik basınç", "Rüzgâr basıncı", "Buhar basıncı", "Toprak itkisi", "Kar yükü"], 0, "Durgun su basıncı derinlikle doğrusal artar."]
      ] },
    { ad: "Duvarlar",
      a: "Duvarlar mekânı böler, yapıyı dış etkilerden korur ve bazen yük taşır. Betonarme çerçeveli yapılarda duvarlar çoğunlukla dolgu duvardır: tuğla, gazbeton ya da bims bloklarla örülür ve kendi ağırlığı dışında yük taşımaz. Yığma yapılarda ise duvar taşıyıcıdır. Bir dış duvar aynı anda ısı, nem, ses ve yangına karşı performans göstermelidir; bu yüzden katmanlı bir sistemdir: iç sıva, duvar, ısı yalıtımı, dış kaplama ya da sıva.",
      alt: [["Mantolama", "Isı yalıtım levhalarının duvarın dış yüzüne yapıştırılıp dübellenmesi ve file takviyeli sıvayla kaplanması. Kolon ve kiriş önlerindeki ısı köprülerini de keser."], ["Hatıl ve lento", "Uzun ve yüksek dolgu duvarlarda yatay betonarme hatıllar duvarı böler ve stabilite sağlar; boşlukların üstünde lento yük aktarır."], ["Bölme duvarlar", "İç bölmeler tuğla, gazbeton ya da alçı levha (kuru duvar) olabilir; ses yalıtımı gereken yerlerde içine mineral yün konur."]],
      cz: [
        { t: "Sistem kesitinde dış duvar: önce taşıyıcı olmayan tuğla dolgu.", s: [["H", "160,30 220,30 220,230 160,230", "tugla"], ["T", 190, 250, "dolgu duvar", 10]] },
        { t: "İç yüzde sıva (ince bir katman).", s: [["R", 152, 30, 8, 200, "i"], ["T", 148, 250, "iç sıva", 10, "end"]] },
        { t: "Dışta ısı yalıtımı: mantolama levhası.", s: [["H", "220,30 260,30 260,230 220,230", "yalitim"], ["T", 240, 20, "ısı yalıtımı", 10]] },
        { t: "Dış sıva ve file: hava koşullarına karşı koruma.", s: [["R", 260, 30, 6, 200, "k"], ["T", 300, 250, "dış sıva", 10]] },
        { t: "Katman kalınlıklarını ölçülendir.", s: [["D", 160, 230, 220, 230, "19", 14], ["D", 220, 230, 260, 230, "8", 14], ["T", 90, 120, "İÇ", 14], ["T", 330, 120, "DIŞ", 14]] }
      ],
      m: [["Dolgu duvar", "Betonarme çerçeveli yapıda yük taşımayan duvar."], ["Mantolama", "Dıştan ısı yalıtımı; kolon-kiriş ısı köprülerini keser."], ["Isı yalıtımı", "Kalınlık TS 825’e göre ısı kaybı hesabıyla belirlenir."], ["Yangın", "Duvar sınıfları Binaların Yangından Korunması Hakkında Yönetmelik’e göre seçilir."]],
      kv: [["Dolgu duvar", "Taşıyıcı sistemin boşluklarını dolduran, yük taşımayan duvar."], ["Yığma duvar", "Yük taşıyan, taş ya da tuğla duvar."], ["Mantolama", "Duvarın dıştan ısı yalıtımı."], ["Hatıl", "Duvarı yatayda bölen betonarme kuşak."], ["Isı köprüsü", "Isının yalıtımı atlayarak daha kolay geçtiği bölge."]],
      o: ["Mantolamalı bir binada kolonların hizasında iç duvarda siyah lekeler oluşmuş. Neden olabilir?", "Kolonun önünde yalıtım eksik ya da ince kalmış (ısı köprüsü). İç yüzey soğuyor, havadaki nem yoğuşuyor ve küf oluşuyor. Çözüm: yalıtımı kolon ve kiriş önlerinde de kesintisiz yapmak ve iç ortamı havalandırmak."],
      t: [
        ["Betonarme çerçeveli bir yapıda tuğla duvarlar genellikle nasıl bir elemandır?", ["Yük taşımayan dolgu duvar", "Ana taşıyıcı", "Temel", "Kiriş", "Döşeme"], 0, "Çerçeve yükü taşır; duvar dolgudur."],
        ["Mantolamanın başlıca avantajı nedir?", ["Kolon ve kiriş önlerindeki ısı köprülerini de keser", "Duvarı taşıyıcı yapar", "Su yalıtımı yerine geçer", "Ses yalıtımını tamamen çözer", "Yangını önler"], 0, "Dıştan sürekli yalıtım ısı köprülerini azaltır."],
        ["Boşluğun üstünde yükü aktaran elemana ne denir?", ["Lento", "Parapet", "Denizlik", "Söve", "Hatıl"], 0, "Lento boşluk üstündeki yükü iki yana aktarır."],
        ["Uzun ve yüksek dolgu duvarı yatayda bölen betonarme kuşak hangisidir?", ["Hatıl", "Lento", "Döşeme", "Perde", "Kiriş başlığı"], 0, "Hatıl duvara stabilite kazandırır."],
        ["Isı köprüsünün iç yüzeyde yol açabileceği sorun hangisidir?", ["Yoğuşma ve küf", "Yangın", "Deprem hasarı", "Su baskını", "Ses yankısı"], 0, "Soğuk iç yüzeyde nem yoğuşur."]
      ] }
  ] },
  { b: "Döşeme, merdiven, çatı ve doğrama", k: [
    { ad: "Döşemeler",
      a: "Döşemeler yükü kirişlere ya da doğrudan kolonlara aktaran yatay elemanlardır. Betonarmede kirişli plak, dişli (nervürlü) döşeme, asmolen (dolgu bloklu dişli) döşeme ve kirişsiz (plak ya da mantar) döşeme yaygındır. Seçim açıklığa, yüke, tesisat düzenine ve kat yüksekliğine bağlıdır. Döşemenin üstünde şap ve kaplama, altında sıva ya da asma tavan bulunur; ara katlarda darbe sesine karşı yüzer döşeme yapılabilir.",
      alt: [["Kirişli plak", "Plak dört kenardan kirişlere oturur. Kısa açıklıklarda ekonomik; kirişler tavanda sarkar."], ["Dişli ve asmolen", "Sık aralıklı küçük kirişler (dişler) daha uzun açıklıkları hafif geçer; asmolende dişler arası dolgu bloklarla doldurulur ve tavan düz olur."], ["Kirişsiz döşeme", "Plak doğrudan kolonlara oturur; düz tavan ve esnek tesisat sağlar, ama zımbalama (delme) kontrolü ve gerekirse kolon başlığı ister."], ["Yüzer döşeme", "Şap, darbe sesi yalıtım tabakası üstüne serilir ve duvarlara değmez; adım sesini alt kata iletmez."]],
      cz: [
        { t: "Betonarme döşeme plağı ve iki ucunda kirişler (kesit).", s: [["H", "40,120 360,120 360,140 40,140", "beton"], ["H", "40,140 70,140 70,185 40,185", "beton"], ["H", "330,140 360,140 360,185 330,185", "beton"]] },
        { t: "Üstte darbe sesi yalıtım tabakası.", s: [["H", "40,112 360,112 360,120 40,120", "yalitim"]] },
        { t: "Şap ve kaplama: yüzer döşeme, kenarda duvara değmez.", s: [["H", "48,100 352,100 352,112 48,112", "beton"], ["R", 48, 94, 304, 6, "k"], ["L", 44, 94, 44, 112, "v"], ["T", 200, 88, "kaplama · şap · yalıtım", 10]] },
        { t: "Altta sıva ve tavan; kirişler tavanda sarkar.", s: [["L", 70, 143, 330, 143, "i"], ["D", 360, 94, 360, 185, "toplam", -10]] }
      ],
      m: [["Kirişli plak", "Kısa açıklıklarda ekonomik; tavanda kiriş sarkması."], ["Asmolen", "Tek ya da çift yönlü dişli döşeme; düz tavan."], ["Kirişsiz döşeme", "Zımbalama kontrolü gerekir; düz tavan, esnek tesisat."], ["Yüzer döşeme", "Darbe sesi yalıtımı; kenarda esnek bant."]],
      kv: [["Plak", "Betonarme döşeme levhası."], ["Nervür (diş)", "Dişli döşemedeki küçük, sık kiriş."], ["Asmolen", "Dişler arası dolgu bloklu döşeme."], ["Zımbalama", "Kirişsiz döşemede kolonun plağı delme eğilimi."], ["Şap", "Kaplama altındaki tesviye harcı."]],
      o: ["Bir ofis katında tesisatın serbestçe dolaşacağı düz bir tavan ve esnek bölme düzeni isteniyor. Hangi döşeme sistemini önerirsin?", "Kirişsiz döşeme (gerekirse kolon başlıklı) ya da asmolen: tavan düz olur, tesisat kiriş delmeden dolaşır, bölmeler aks dışına da konabilir. Kirişsiz döşemede zımbalama ve sehim, deprem bölgesinde ise çevre kirişleri ve perdeler statik projede çözülmelidir."],
      t: [
        ["Düz tavan isteyen bir ofiste hangi döşeme sistemi uygundur?", ["Kirişsiz (plak) döşeme", "Kirişli plak", "Ahşap kirişli döşeme", "Tonoz", "Volta döşeme"], 0, "Kirişsiz döşeme tavanda kiriş sarkması bırakmaz."],
        ["Kirişsiz döşemede kolon çevresinde kontrol edilmesi gereken etki nedir?", ["Zımbalama", "Burkulma", "Yoğuşma", "Rüzgâr emmesi", "Isı köprüsü"], 0, "Kolon plağı delmeye zorlar; zımbalama kontrolü gerekir."],
        ["Darbe sesini alt kata iletmemek için hangi sistem kullanılır?", ["Yüzer döşeme", "Asma tavan", "Mantolama", "Grobeton", "Hatıl"], 0, "Şap esnek bir tabaka üstünde yüzer ve duvarlara değmez."],
        ["Dişler arası dolgu bloklarla oluşturulan döşemeye ne denir?", ["Asmolen", "Radye", "Mantar döşeme", "Kirişli plak", "Volta"], 0, "Asmolen dişli döşemenin bir türüdür."],
        ["Kaplama altındaki tesviye harcına ne denir?", ["Şap", "Sıva", "Grobeton", "Derz", "Astar"], 0, "Şap yüzeyi düzler ve kaplamaya taban oluşturur."]
      ] },
    { ad: "Merdivenler",
      a: "Merdiven, katlar arasında güvenli ve konforlu dolaşımı sağlar; aynı zamanda bir kaçış yoludur. Konforun anahtarı rıht (h) ve basamak (b) ilişkisidir: Blondel bağıntısı 2h + b ≈ 63 cm (60–64) insan adımına uygun ölçüyü verir. Konutta ortak merdivende rıht en çok 18 cm, basamak en az 27 cm ve kol genişliği en az 1,20 m olarak bilinir; kamusal yapılarda değerler daha cömerttir. Bir kolda çok fazla rıht yorucu ve tehlikelidir; ara sahanlık gerekir.",
      alt: [["Merdiven türleri", "Tek kollu, iki kollu (U ya da L), üç kollu, döner (spiral) merdiven. Döner merdivenler kaçış merdiveni olarak çoğu zaman kabul edilmez."], ["Baş yüksekliği", "Basamak burnundan üstteki engele düşey mesafe en az ≈ 2,10 m olmalıdır."], ["Korkuluk ve küpeşte", "Korkuluk düşmeyi önler, küpeşte tutunmayı sağlar. Yükseklik ve dikme aralıkları yönetmelik ve standartlarla belirlenir."], ["Yangın merdiveni", "Kaçış merdivenlerinin genişliği, yangın güvenlik holü ve kapıları yangın yönetmeliğine göre belirlenir."]],
      cz: [
        { t: "Kat yüksekliği 300 cm. 17 rıht seçersek h = 300 / 17 ≈ 17,6 cm.", s: [["L", 40, 220, 380, 220, "k"], ["L", 40, 60, 380, 60, "k"], ["D", 30, 220, 30, 60, "300", 0], ["T", 380, 54, "üst kat", 10, "end"]] },
        { t: "Basamak b = 63 − 2 × 17,6 ≈ 27,8 cm. Basamakları çiz (ölçekli, tek kol).", s: [["P", "60,220 60,211 76,211 76,201 92,201 92,192 108,192 108,182 124,182 124,173 140,173 140,163 156,163 156,154 172,154 172,145 188,145 188,135 204,135 204,126 220,126 220,116 236,116 236,107 252,107 252,98 268,98 268,88 284,88 284,79 300,79 300,69 316,69 316,60", "k"]] },
        { t: "Merdiven eğim çizgisi ve plak altı.", s: [["L", 60, 220, 316, 60, "y"], ["L", 76, 236, 330, 76, "i"]] },
        { t: "Korkuluk ve küpeşte: basamak burnundan yaklaşık 90 cm yukarıda.", s: [["L", 60, 172, 316, 12, "v"], ["L", 108, 182, 108, 142, "i"], ["L", 188, 135, 188, 92, "i"], ["L", 268, 88, 268, 42, "i"]] },
        { t: "Kontrol: 2h + b = 2 × 17,6 + 27,8 = 63 cm. Konforlu.", s: [["T", 300, 200, "2h + b ≈ 63", 14]] }
      ],
      m: [["Blondel bağıntısı", "2h + b = 60–64 cm (genellikle 63)."], ["Konut ortak merdiveni", "h ≤ 18 cm, b ≥ 27 cm, kol ≥ 1,20 m, sahanlık ≥ 1,30 m (Planlı Alanlar İmar Yönetmeliği; güncel metni kontrol et)."], ["Baş yüksekliği", "≥ 2,10 m."], ["Kaçış merdiveni", "Binaların Yangından Korunması Hakkında Yönetmelik."]],
      kv: [["Rıht", "Basamağın düşey yüzü ve yüksekliği."], ["Basamak (ayak basar)", "Basamağın yatay yüzü."], ["Sahanlık", "Merdiven kolları arasındaki düz alan."], ["Küpeşte", "Tutunmak için korkuluk üstündeki eleman."], ["Merdiven kolu", "İki sahanlık arasındaki basamak dizisi."]],
      o: ["Kat yüksekliği 3,40 m olan bir binada iki kollu (U) merdiven tasarlayacaksın. Rıht ve basamak ölçülerini ve kol uzunluğunu belirle.", "20 rıht: h = 340 / 20 = 17 cm, b = 63 − 34 = 29 cm. Her kolda 10 rıht, yani 9 basamak: kol uzunluğu 9 × 29 = 2,61 m. Ara sahanlık en az kol genişliği kadar olmalı; toplam kova uzunluğu ≈ 2,61 + sahanlık (≥ 1,30) + giriş sahanlığı."],
      t: [
        ["Rıht 17 cm ise Blondel bağıntısına göre basamak genişliği yaklaşık kaç cm olmalıdır?", ["29", "17", "34", "23", "40"], 0, "b = 63 − 2 × 17 = 29 cm."],
        ["Kat yüksekliği 2,88 m ve rıht sayısı 16 ise rıht yüksekliği nedir?", ["18 cm", "16 cm", "17 cm", "19 cm", "20 cm"], 0, "288 / 16 = 18 cm."],
        ["Merdiven kolları arasındaki düz alana ne denir?", ["Sahanlık", "Rıht", "Küpeşte", "Limon", "Kova"], 0, "Sahanlık dinlenme ve dönüş alanıdır."],
        ["Merdivende baş yüksekliği en az yaklaşık ne olmalıdır?", ["2,10 m", "1,80 m", "1,50 m", "3,00 m", "1,20 m"], 0, "Basamak burnundan engele ≈ 2,10 m."],
        ["Kaçış merdiveni olarak genellikle kabul edilmeyen merdiven türü hangisidir?", ["Döner (spiral) merdiven", "İki kollu merdiven", "Tek kollu merdiven", "L merdiven", "Üç kollu merdiven"], 0, "Döner merdivenlerde basamak genişliği değişkendir; kaçışta tehlikelidir."]
      ] },
    { ad: "Çatılar",
      a: "Çatı yapıyı yağmur, kar, güneş ve rüzgârdan korur. Eğimli çatılar suyu hızla uzaklaştırır; kaplama malzemesi (kiremit, metal, şingıl) en az eğimi belirler. Düz (teras) çatılarda ise su yalıtımı ana elemandır ve suyu süzgeçlere yönlendirmek için yine küçük bir eğim (≈ %1,5–2) verilir. Bir çatıda ısı yalıtımının yeri önemlidir: soğuk çatıda yalıtım tavan döşemesinin üstünde, çatı arası havalandırılır; sıcak çatıda yalıtım eğimli çatı düzleminde, mekân çatı arasına kadar uzanır.",
      alt: [["Kırma ve beşik çatı", "Beşik çatı iki eğimli yüzden, kırma çatı dört yüzden oluşur. Mahya en üst birleşim, dere iki yüzün içe dönük birleşimi, saçak ise duvarı aşan bölümdür."], ["Teras çatı katmanları", "Betonarme döşeme, eğim betonu, buhar dengeleyici, ısı yalıtımı, su yalıtımı, koruma ve kaplama. Ters teras çatıda ısı yalıtımı (XPS) su yalıtımının üstüne konur ve onu korur."], ["Yağmur suyu", "Oluk ve iniş boruları yağmur suyunu uzaklaştırır; boyutları çatı alanına ve yağış şiddetine göre hesaplanır."]],
      cz: [
        { t: "Beşik çatı kesiti: duvarlar ve tavan döşemesi.", s: [["H", "60,160 80,160 80,230 60,230", "tugla"], ["H", "320,160 340,160 340,230 320,230", "tugla"], ["H", "55,150 345,150 345,160 55,160", "beton"]] },
        { t: "Ahşap çatı makası: mertekler mahyada birleşir, eğim ≈ %35.", s: [["L", 30, 165, 200, 105, "k"], ["L", 370, 165, 200, 105, "k"], ["L", 200, 105, 200, 150, "i"], ["T", 200, 95, "mahya", 10]] },
        { t: "Kiremit kaplama ve saçak: duvarı aşarak suyu cepheden uzak tutar.", s: [["L", 24, 160, 200, 98, "v"], ["L", 376, 160, 200, 98, "v"], ["T", 30, 185, "saçak", 10]] },
        { t: "Soğuk çatı: ısı yalıtımı tavan döşemesinin üstünde; çatı arası havalandırılır.", s: [["H", "80,140 320,140 320,150 80,150", "yalitim"], ["L", 120, 125, 160, 125, "y"], ["L", 152, 120, 160, 125, "y"], ["L", 152, 130, 160, 125, "y"], ["T", 140, 118, "hava", 9]] },
        { t: "Oluk ve eğim değeri: kiremitte genellikle %30–45.", s: [["C", 26, 166, 6, "k"], ["T", 300, 120, "≈ %35", 12]] }
      ],
      m: [["Kiremit çatı eğimi", "Genellikle %30–45 (üretici ve bölgeye göre)."], ["Teras çatı eğimi", "≈ %1,5–2, süzgeçlere doğru."], ["Ters teras çatı", "XPS ısı yalıtımı su yalıtımının üstünde."], ["Soğuk çatı", "Yalıtım tavan döşemesi üstünde, çatı arası havalandırılır."]],
      kv: [["Mahya", "Çatı yüzlerinin en üstteki birleşimi."], ["Dere", "İki çatı yüzünün içe dönük birleşimi."], ["Saçak", "Çatının duvardan taşan bölümü."], ["Mertek", "Çatı kaplamasını taşıyan eğimli ahşap eleman."], ["Ters teras çatı", "Isı yalıtımının su yalıtımı üstünde olduğu teras çatı."]],
      o: ["Bir teras çatıda yağmurdan sonra su göllenmesi görülüyor. Olası nedenler ve çözüm nedir?", "Eğim betonu yetersiz ya da ters yönde, süzgeç sayısı az ya da tıkalı, ısı yalıtımı levhaları düzgün serilmemiş olabilir. Çözüm: süzgeçlere doğru ≈ %1,5–2 eğim, yeterli süzgeç ve taşma (acil) süzgeci, düzenli bakım."],
      t: [
        ["Teras çatılarda suyu süzgeçlere yönlendirmek için genellikle ne kadar eğim verilir?", ["≈ %1,5–2", "%0", "%30", "%50", "%100"], 0, "Düz çatı da küçük bir eğimle suyu uzaklaştırır."],
        ["Ters teras çatıda ısı yalıtımı nerededir?", ["Su yalıtımının üstünde", "Döşemenin altında", "Su yalıtımının altında", "Duvar içinde", "Yoktur"], 0, "XPS su yalıtımını korur ve güneşten saklar."],
        ["Çatı yüzlerinin en üstteki birleşimine ne denir?", ["Mahya", "Dere", "Saçak", "Oluk", "Mertek"], 0, "Mahya çatının sırtıdır."],
        ["Soğuk çatıda ısı yalıtımı nereye konur?", ["Tavan döşemesinin üstüne", "Kiremit üstüne", "Mertek üstüne", "Duvar içine", "Oluğa"], 0, "Çatı arası soğuk kalır ve havalandırılır."],
        ["Kiremit kaplı eğimli çatılarda yaygın eğim aralığı hangisidir?", ["%30–45", "%1–2", "%5–10", "%80–100", "%0"], 0, "Kiremit suyu ancak yeterli eğimde güvenle uzaklaştırır."]
      ] },
    { ad: "Kapı ve pencereler",
      a: "Pencereler ışık, hava ve manzara getirir; kapılar geçişi düzenler. İkisi de duvarın en zayıf noktasıdır: ısı, ses, su ve hava sızıntıları çoğunlukla doğrama çevresinden olur. Bir pencere sistemi doğrama (çerçeve), cam (genellikle yalıtım camı), denizlik, söve ve lentodan oluşur. Isı yalıtımının doğrama ile kesintisiz birleşmesi, dış denizliğin suyu cepheden uzaklaştırması ve doğrama çevresinin sızdırmaz yapılması iyi bir detayın şartıdır.",
      alt: [["Doğrama malzemeleri", "Ahşap, PVC, ısı yalıtımlı (ısı bariyerli) alüminyum ve çelik. Uf değeri doğramanın ısı geçirgenliğini, Ug camın, Uw bütün pencerenin değerini verir."], ["Açılım türleri", "Kanatlı, vasistas, çift açılım, sürme, giyotin, sabit. Açılım, temizlik ve havalandırma ile mobilya yerleşimini etkiler."], ["Kapı ölçüleri", "Konutta iç kapı net 80–90 cm, giriş kapısı 90–100 cm; erişilebilir kapılarda net geçiş ≥ 90 cm önerilir."]],
      cz: [
        { t: "Pencere kesiti: duvar ve boşluk.", s: [["H", "150,20 220,20 220,90 150,90", "tugla"], ["H", "150,170 220,170 220,240 150,240", "tugla"], ["H", "150,80 220,80 220,92 150,92", "beton"], ["T", 135, 88, "lento", 10, "end"]] },
        { t: "Doğrama ve yalıtım camı duvarın ısı yalıtımı hizasına yakın konur.", s: [["R", 210, 92, 12, 78, "k"], ["L", 214, 98, 214, 164, "i"], ["L", 218, 98, 218, 164, "i"], ["H", "222,20 245,20 245,240 222,240", "yalitim"]] },
        { t: "Dış denizlik eğimli ve damlalıklı: su cepheden uzaklaşır.", s: [["P", "222,170 262,178 262,184 258,184", "v"], ["T", 270, 195, "dış denizlik", 10, "start"]] },
        { t: "İç denizlik ve parapet yüksekliği.", s: [["R", 140, 166, 70, 6, "i"], ["D", 140, 240, 140, 170, "parapet", 14]] }
      ],
      m: [["Uw", "Bütün pencerenin ısıl geçirgenliği (W/m²K); TS 825’e göre sınırlandırılır."], ["Parapet", "Konutta genellikle 80–100 cm; düşme riski olan yerlerde korkuluk."], ["Kapı net geçişi", "Erişilebilirlikte ≥ 90 cm önerilir (TS 9111)."], ["Denizlik", "Dışta eğimli, damlalıklı ve duvardan taşan."]],
      kv: [["Doğrama", "Pencere ya da kapının çerçeve sistemi."], ["Yalıtım camı", "Aralarında hava ya da gaz bulunan iki ya da üç katlı cam."], ["Söve", "Boşluğun yan yüzleri ve çerçevesi."], ["Denizlik", "Pencere altındaki eğimli, suyu atan eleman."], ["Vasistas", "Üstten içe doğru açılan pencere kanadı."]],
      o: ["Yeni bir binada pencere altlarında, iç sıvada su lekeleri var. Doğrama yeni ve kaliteli. Neyi kontrol edersin?", "Dış denizliğin eğimi ve damlalığı, denizliğin doğrama altına girip girmediği ve uçlarının kalkıp kalkmadığı, doğrama-duvar arasındaki sızdırmazlık bantları ve köpüğün dış tarafta korunup korunmadığı, doğrama tahliye deliklerinin açık olup olmadığı."],
      t: [
        ["Pencere boşluğunun üstündeki yükü taşıyan eleman hangisidir?", ["Lento", "Denizlik", "Parapet", "Kasa", "Söve"], 0, "Lento boşluğun üstündeki yükü aktarır."],
        ["Uw değeri neyi ifade eder?", ["Bütün pencerenin ısıl geçirgenliğini", "Yalnız camın ışık geçirgenliğini", "Kapı genişliğini", "Doğramanın rengini", "Ses düzeyini"], 0, "Uw = pencere (window) bütününün U değeri."],
        ["Dış denizliğin altındaki damlalığın görevi nedir?", ["Suyun cepheye geri akmasını önlemek", "Isı yalıtımı", "Süs", "Havalandırma", "Kilitleme"], 0, "Damlalık suyu cepheden koparır."],
        ["Erişilebilir bir kapı için önerilen net geçiş genişliği hangisidir?", ["≥ 90 cm", "≥ 60 cm", "≥ 70 cm", "≥ 150 cm", "≥ 50 cm"], 0, "TS 9111 erişilebilir kapılarda yeterli net geçiş ister."],
        ["Üstten içe açılan pencere kanadına ne denir?", ["Vasistas", "Sürme", "Giyotin", "Sabit", "Döner"], 0, "Vasistas havalandırma için yaygındır."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Konut merdiveni tasarımı", konu: "Merdivenler",
      olay: "Beş katlı bir konut binasında kat yüksekliği 3,06 m. Merdiven kovası için ayrılan alan iç ölçüyle 2,70 × 5,40 m. İki kollu (U) merdiven yapılacak.\nOrtak merdivende rıht en çok 18 cm, basamak en az 27 cm, kol genişliği en az 1,20 m, sahanlık en az 1,30 m kabul ediliyor.",
      soru: ["Rıht sayısını, rıht ve basamak ölçüsünü belirle.", "Her kolun yatay uzunluğunu hesapla.", "Kova alanı yeterli mi? Değilse ne önerirsin?"],
      cozum: [["Rıht", "18 rıht: h = 306 / 18 = 17 cm; b = 63 − 34 = 29 cm (≥ 27 uygun)."], ["Kol", "Her kolda 9 rıht, 8 basamak: 8 × 29 = 2,32 m."], ["Genişlik", "İki kol × 1,20 m + aralarındaki boşluk (≈ 0,10–0,20 m) ≈ 2,50–2,60 m ≤ 2,70 m: uygun."], ["Uzunluk", "Kol 2,32 + ara sahanlık 1,30 + kat sahanlığı 1,30 = 4,92 m ≤ 5,40 m: uygun; kalan pay girişte kullanılabilir."], ["Not", "Kaçış merdiveni ve yangın güvenlik holü gereksinimini yangın yönetmeliğine göre ayrıca kontrol et."]],
      kontrol: ["Rıht ve basamağı Blondel ile hesapladım", "Kol uzunluğunu basamak sayısıyla buldum", "Kova genişliğini ve uzunluğunu kontrol ettim", "Yangın yönetmeliğine atıf yaptım"] },
    { ad: "Teras çatı detayı", konu: "Çatılar",
      olay: "Bir okul binasının 24 × 18 m’lik teras çatısı ters teras çatı olarak yapılacak. Çatıda iki süzgeç var ve yağmurdan sonra bir köşede su birikiyor. Çatı kullanılmayan (servis) çatı.",
      soru: ["Ters teras çatının katmanlarını alttan üste sırala.", "Su birikmesini nasıl önlersin?", "Neden ters teras çatı seçilmiş olabilir?"],
      cozum: [["Katmanlar", "Betonarme döşeme → eğim betonu (süzgeçlere ≈ %1,5–2) → su yalıtımı → XPS ısı yalıtımı → ayırıcı keçe (geotekstil) → çakıl koruma tabakası."], ["Birikme", "Eğimi süzgeçlere doğru yeniden düzenle, süzgeç sayısını artır, her süzgece bir taşma süzgeci ekle, süzgeçlerin bakımını planla."], ["Neden", "XPS su yalıtımını güneş, ısı farkı ve mekanik hasardan korur; yalıtımın ömrü uzar."]],
      kontrol: ["Katmanları doğru sıraladım", "Eğim ve süzgeç önlemi önerdim", "Ters çatının yararını açıkladım"] }
  ]
};
