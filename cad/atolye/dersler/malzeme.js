/* Yapı Malzemeleri · 2. sınıf (01.12.2026) · değerler öğretim içindir; ürün ve standart değerlerini teknik föyden doğrula */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.malzeme = {
  ad: "Yapı Malzemeleri", yil: 2, renk: "#8A6A3E",
  hoca: { ad: "Doç. Dr. Tamer Ocak", cins: "E", ten: "#D9A57C", sac: "#3A2A22", gozluk: true, kiyafet: "#8A6A3E" },
  ozet: "Beton, çelik, ahşap, kâgir, cam ve yalıtım: her malzemenin nasıl üretildiği, nasıl davrandığı, nerede kullanıldığı ve detayda nelere dikkat edileceği.",
  kitap: [
  { b: "Taşıyıcı malzemeler", k: [
    { ad: "Beton ve betonarme",
      a: "Beton; çimento, su, agrega (kum, çakıl) ve gerektiğinde katkı maddelerinden oluşur. Basınca çok dayanıklıdır ama çekmeye zayıftır; bu yüzden çekme bölgelerine çelik donatı konur ve betonarme elde edilir. Betonun dayanımı büyük ölçüde su/çimento oranına bağlıdır: fazla su işlenebilirliği artırır ama dayanımı düşürür ve geçirimliliği artırır. Beton sınıfı C25/30 gibi yazılır: silindir/küp karakteristik basınç dayanımı (MPa). Taze beton ilk günlerde nemli tutulmalıdır (kür); erken kuruyan beton çatlar ve hedef dayanımına ulaşmaz.",
      alt: [["Pas payı", "Donatı ile beton yüzeyi arasındaki beton tabakasıdır. Donatıyı korozyona ve yangına karşı korur. Ortam koşulu ağırlaştıkça (zemin, deniz kenarı) pas payı artar; yaklaşık 2,5–5 cm mertebesindedir."], ["Kür", "Beton dökümünden sonra ilk günlerde nem kaybını önlemek için sulama, örtme ya da kür malzemesi uygulanır. Sıcak ve rüzgârlı havada kür kritik önemdedir."], ["Brüt beton", "Kalıptan çıktığı gibi bırakılan yüzeydir. Kalıp tahtasının izi, derz ve bağlantı deliği tasarımın parçası olur; bu yüzden kalıp planı da çizilir."]],
      cz: [
        { t: "Kirişte yük altında üst bölge basınç, alt bölge çekme altındadır.", s: [["R", 40, 90, 320, 60, "k"], ["L", 40, 120, 360, 120, "e"], ["T", 200, 84, "basınç ↓↑", 11], ["T", 200, 166, "çekme ← →", 11]] },
        { t: "Beton çekmede çatlar; bu yüzden alt bölgeye boyuna donatı konur.", s: [["L", 50, 140, 350, 140, "v"], ["L", 50, 136, 350, 136, "v"], ["T", 200, 182, "boyuna donatı", 10]] },
        { t: "Etriyeler kesme kuvvetini karşılar ve boyuna donatıyı sarar; mesnetlere yakın sıklaşır.", s: [["L", 60, 96, 60, 144, "i"], ["L", 75, 96, 75, 144, "i"], ["L", 90, 96, 90, 144, "i"], ["L", 130, 96, 130, 144, "i"], ["L", 200, 96, 200, 144, "i"], ["L", 270, 96, 270, 144, "i"], ["L", 310, 96, 310, 144, "i"], ["L", 325, 96, 325, 144, "i"], ["L", 340, 96, 340, 144, "i"]] },
        { t: "Pas payı: donatı ile yüzey arasındaki koruyucu beton tabakası.", s: [["D", 360, 140, 360, 150, "pas payı", 18]] }
      ],
      m: [["Su/çimento oranı", "Düşük oran → yüksek dayanım ve düşük geçirimlilik; yapısal betonda genellikle 0,40–0,55 aralığı."], ["Beton sınıfı", "C25/30: silindir 25 MPa, küp 30 MPa karakteristik dayanım. Deprem bölgesinde taşıyıcı sistemde en az C25/30 (TBDY 2018)."], ["Kür", "İlk günlerde nemli tutulmalı; sıcakta en az bir hafta özen gerekir."], ["Pas payı", "Ortam koşuluna göre yaklaşık 2,5–5 cm."]],
      kv: [["Betonarme", "Çekme kuvvetini çelik donatının, basıncı betonun taşıdığı kompozit."], ["Etriye", "Kesme kuvvetini karşılayan, boyuna donatıyı saran kapalı donatı."], ["Kür", "Taze betonun nemli tutularak olgunlaştırılması."], ["Brüt beton", "Kalıptan çıktığı gibi bırakılan beton yüzeyi."]],
      o: ["Şantiyede beton pompası tıkanıyor; usta betona su eklemek istiyor. Ne dersin?", "Su eklemek su/çimento oranını yükseltir, dayanımı düşürür ve geçirimliliği artırır. Kıvamı artırmak gerekiyorsa beton santralinden süperakışkanlaştırıcı katkı istenir; şantiyede betona su eklenmez."],
      t: [
        ["Betona su eklemenin sonucu?", ["Dayanım düşer, geçirimlilik artar", "Dayanım artar", "Kür gereksinimi kalkar", "Donatı ihtiyacı azalır", "Hiçbir etkisi olmaz"], 0, "Su/çimento oranı arttıkça dayanım düşer."],
        ["Kirişte donatı neden alt bölgededir (açıklıkta)?", ["Çekme orada oluşur ve beton çekmeye zayıftır", "Estetik nedenle", "Kalıp kolaylığı için", "Basınç orada olduğu için", "Yönetmelik rastgele seçmiş"], 0, "Basit kirişte açıklıkta alt lif çekme altındadır."],
        ["Pas payının görevi?", ["Donatıyı korozyon ve yangından korumak", "Betonu güzelleştirmek", "Kalıbı kolaylaştırmak", "Ağırlığı azaltmak", "Ses yalıtımı"], 0, "Pas payı donatının koruyucusudur."],
        ["C25/30 gösteriminde 30 neyi ifade eder?", ["Küp karakteristik basınç dayanımı (MPa)", "Su miktarı", "Çimento miktarı (kg)", "Pas payı (mm)", "Kür süresi (gün)"], 0, "Silindir 25, küp 30 MPa."]
      ] },
    { ad: "Çelik ve ahşap",
      a: "Yapı çeliği yüksek çekme ve basınç dayanımına sahip, sünek, hafif ve hızlı monte edilen bir malzemedir. S235, S355 gibi sınıflar akma dayanımını (MPa) gösterir. Zayıf yanları korozyon ve yangındır: yüksek sıcaklıkta dayanımını hızla kaybeder, bu yüzden yangın boyası ya da kaplamayla korunur. Ahşap ise doğal, yenilenebilir ve karbon depolayan bir malzemedir; lif yönünde güçlü, liflere dik yönde zayıftır ve neme duyarlıdır. Kütle ahşap ürünleri (glulam, CLT) ahşabı büyük açıklık ve çok katlı yapılarda kullanılabilir kılar. Ahşap yangında yüzeyde kömürleşir; bu tabaka çekirdeği bir süre korur.",
      alt: [["Çelik birleşimler", "Bulonlu birleşimler şantiyede hızla kurulur; kaynaklı birleşimler atölyede kontrollü yapılmalıdır. Birleşim detayı çelik yapının maliyetini ve görünümünü belirler."], ["Ahşap ve nem", "Ahşap nemle şişer, kurudukça büzülür ve nemli kalırsa çürür. Zeminden yükseltme, saçakla koruma ve havalandırma ahşabın ömrünü uzatır."], ["CLT ve glulam", "Glulam lamellerin aynı yönde, CLT ise katmanların çapraz yönde yapıştırılmasıyla üretilir. CLT duvar ve döşeme paneli, glulam kiriş ve kolon olarak kullanılır."]],
      cz: [
        { t: "I profil: başlıklar eğilmeyi, gövde kesmeyi taşır.", s: [["R", 60, 40, 120, 14, "k"], ["R", 60, 186, 120, 14, "k"], ["R", 114, 54, 12, 132, "k"], ["T", 120, 225, "I profil (IPE)", 11]] },
        { t: "Glulam: ince lameller aynı yönde yapıştırılır.", s: [["R", 230, 60, 140, 70, "k"], ["L", 230, 74, 370, 74, "i"], ["L", 230, 88, 370, 88, "i"], ["L", 230, 102, 370, 102, "i"], ["L", 230, 116, 370, 116, "i"], ["T", 300, 150, "glulam", 11]] },
        { t: "Yangında ahşabın yüzeyi kömürleşir; kömür tabakası çekirdeği korur.", s: [["R", 236, 66, 128, 58, "v"], ["T", 300, 175, "kömürleşme tabakası", 10]] }
      ],
      m: [["Çelik sınıfı", "S235 / S275 / S355: akma dayanımı MPa cinsinden."], ["Yangın", "Çelik yangın boyası ya da kaplamayla, ahşap kömürleşme payı ve kaplamayla korunur."], ["Nem", "Ahşap zeminden yükseltilmeli, yağmurdan korunmalı, havalandırılmalı."], ["Korozyon", "Çelik galvaniz ya da boya sistemiyle korunur; deniz kenarında daha ağır koruma gerekir."]],
      kv: [["Akma dayanımı", "Çeliğin kalıcı şekil değiştirmeye başladığı gerilme."], ["Süneklik", "Kırılmadan önce büyük şekil değiştirebilme yeteneği."], ["CLT", "Çapraz lamine ahşap panel."], ["Glulam", "Tutkallı lamine ahşap kiriş ya da kolon."]],
      o: ["Bir kafe pavyonunda çelik kolonları açıkta bırakmak istiyorsun. Yangın ve korozyon için ne yaparsın?", "Yangın yönetmeliğinin istediği dayanım süresine göre intümesan (yangında kabaran) boya kullan; dış ortamdaki kolonlar için galvaniz + boya sistemi seç. Kolon ayağını zeminden yükselt ki su birikmesin."],
      t: [
        ["S355 neyi gösterir?", ["Akma dayanımı 355 MPa olan çelik", "355 kg ağırlık", "355 mm boy", "355 °C yangın dayanımı", "355 yıl ömür"], 0, "Sınıftaki sayı akma dayanımıdır."],
        ["Çeliğin yangındaki zayıflığı?", ["Yüksek sıcaklıkta dayanımını hızla kaybeder", "Yanıp kül olur", "Hiç etkilenmez", "Kömürleşir", "Genleşmez"], 0, "Bu yüzden yangın koruması gerekir."],
        ["CLT nedir?", ["Katmanları çapraz yönde yapıştırılmış ahşap panel", "Çelik profil", "Cam türü", "Yalıtım levhası", "Beton katkısı"], 0, "Cross laminated timber: çapraz lamine ahşap."],
        ["Ahşabı uzun ömürlü yapan detay?", ["Zeminden yükseltmek ve yağmurdan korumak", "Toprağa gömmek", "Sürekli ıslak tutmak", "Havalandırmasız kapatmak", "Boyasız bırakıp güneşe açmak"], 0, "Ahşabın düşmanı kalıcı nemdir."]
      ] }
  ] },
  { b: "Kabuk malzemeleri", k: [
    { ad: "Kâgir ve taş",
      a: "Kâgir, tuğla, briket, gazbeton ya da taş gibi birimlerin harçla örülmesidir. Basınca dayanıklı, ısıl kütlesi yüksek, yangına dayanıklı ve dayanıklı bir malzeme ailesidir; ama çekmeye ve depremde yatay yüke karşı zayıftır. Bu yüzden betonarme ya da çelik iskelet içinde dolgu duvar olarak ya da hatıl ve lentolarla güçlendirilmiş yığma sistemde kullanılır. Örgü düzeni (yarım tuğla kaydırma) derzlerin üst üste gelmesini önler; üst üste gelen derzler duvarı zayıflatır. Gazbeton hafif ve ısı yalıtımı iyi bir kâgir birimdir; doğal taş ise yerel kimlik ve dayanıklılık getirir.",
      alt: [["Örgü düzenleri", "Yarım kaydırma (sıra örgü), Flaman ve İngiliz örgüsü. Amaç derzlerin düşeyde üst üste gelmemesi ve duvarın tek bir bütün gibi çalışmasıdır."], ["Hatıl ve lento", "Yığma duvarda döşeme seviyesinde betonarme hatıl, pencere ve kapı üstünde lento bulunur; duvarı bağlar ve açıklık üstündeki yükü taşır."], ["Taş kaplama", "Taş taşıyıcı olarak da kaplama olarak da kullanılır. Kaplamada ankraj ve havalandırma boşluğu gerekir; taş arkasında nem birikmemelidir."]],
      cz: [
        { t: "Yarım kaydırmalı örgü: her sırada tuğla yarım boy kayar.", s: [["R", 60, 60, 280, 140, "k"], ["L", 60, 95, 340, 95, "i"], ["L", 60, 130, 340, 130, "i"], ["L", 60, 165, 340, 165, "i"], ["L", 130, 60, 130, 95, "i"], ["L", 200, 60, 200, 95, "i"], ["L", 270, 60, 270, 95, "i"], ["L", 95, 95, 95, 130, "i"], ["L", 165, 95, 165, 130, "i"], ["L", 235, 95, 235, 130, "i"], ["L", 305, 95, 305, 130, "i"], ["L", 130, 130, 130, 165, "i"], ["L", 200, 130, 200, 165, "i"], ["L", 270, 130, 270, 165, "i"], ["L", 95, 165, 95, 200, "i"], ["L", 165, 165, 165, 200, "i"], ["L", 235, 165, 235, 200, "i"], ["L", 305, 165, 305, 200, "i"]] },
        { t: "Pencere üstünde lento açıklıktaki yükü yanlara aktarır.", s: [["R", 160, 112, 80, 12, "v"], ["T", 200, 232, "lento", 11]] }
      ],
      m: [["Derz", "Düşey derzler üst üste gelmemeli; yatay derz ≈ 1 cm."], ["Yığma sınırları", "Yığma yapılarda kat sayısı, duvar boşluk oranı ve duvar uzunlukları deprem yönetmeliğiyle sınırlıdır."], ["Gazbeton", "Hafif ve ısı yalıtımı iyi; özel yapıştırma harcı ve kaplama ile kullanılır."]],
      kv: [["Kâgir", "Birimlerin harçla örülmesiyle yapılan duvar."], ["Hatıl", "Duvarı döşeme seviyesinde bağlayan yatay betonarme kuşak."], ["Lento", "Açıklık üstündeki yükü taşıyan yatay eleman."], ["Isıl kütle", "Malzemenin ısıyı depolama kapasitesi."]],
      o: ["Taş kaplamalı bir cephede kışın kaplamalar dökülüyor. Olası neden?", "Taş arkasında nem birikiyor ve donma-çözülme ile ankrajlar zarar görüyor olabilir. Havalandırmalı kaplama detayı, paslanmaz ankraj ve damlalıklı denizlik çözüm olur."],
      t: [
        ["Örgüde düşey derzlerin üst üste gelmemesinin nedeni?", ["Duvarın bütün olarak çalışması ve zayıf hat oluşmaması", "Görsel çeşitlilik", "Harç tasarrufu", "Isı yalıtımı", "Boya kolaylığı"], 0, "Üst üste derzler duvarı zayıf bir hatla böler."],
        ["Kâgirin zayıf olduğu yük?", ["Çekme ve yatay deprem yükü", "Basınç", "Öz ağırlık", "Isı", "Yangın"], 0, "Kâgir basınca dayanıklı, çekmeye zayıftır."],
        ["Lentonun görevi?", ["Açıklık üstündeki yükü taşımak", "Su yalıtımı", "Isı yalıtımı", "Pencereyi açmak", "Ses yutmak"], 0, "Lento açıklığı köprüler."],
        ["Gazbetonun öne çıkan özelliği?", ["Hafif ve ısı yalıtımı iyi", "Çok ağır", "Su geçirmez", "Çekmeye çok dayanıklı", "Şeffaf"], 0, "Gözenekli yapısı hafiflik ve yalıtım sağlar."]
      ] },
    { ad: "Cam ve yalıtım malzemeleri",
      a: "Mimarlıkta kullanılan cam çoğunlukla float camdır; güvenlik için temperlenir (kırılınca küçük parçalara ayrılır) ya da lamine edilir (iki cam arasında folyo, kırılınca dağılmaz). Isıcam ünitesi iki ya da üç camın arasında gaz dolu boşlukla ısı kaybını azaltır; Low-E kaplama ısıyı geri yansıtır. Yalıtım malzemeleri ısı iletkenliği (λ, W/mK) düşük malzemelerdir: EPS ve XPS köpükler, taş yünü ve cam yünü, ahşap lifi. Seçimde yalnız λ değil; yangın sınıfı, nem davranışı, basınç dayanımı ve çevresel etki de önemlidir.",
      alt: [["Güvenlik camı", "Korkuluk, yere kadar inen cam ve tepe camında lamine cam kullanılır; kırılsa bile parçalar folyoda kalır. Temperli cam ise darbeye dayanıklıdır ve küçük parçalara ayrılır."], ["Yalıtım seçimi", "Toprak altında ve ters teras çatıda suya dayanıklı XPS; yangın riski olan yüksek yapılarda yanmaz taş yünü; ses yalıtımında taş/cam yünü tercih edilir."], ["Isı köprüsü ve montaj", "En iyi yalıtım bile kesintiliyse işe yaramaz. Pencere çevresi, döşeme alnı ve balkon bağlantısı detayda çözülmelidir."]],
      cz: [
        { t: "Isıcam: iki cam, arada gaz dolu boşluk ve kenar çıtası.", s: [["R", 120, 40, 10, 180, "k"], ["R", 190, 40, 10, 180, "k"], ["R", 130, 40, 60, 10, "i"], ["R", 130, 210, 60, 10, "i"], ["T", 160, 130, "gaz", 11], ["T", 160, 245, "ısıcam ünitesi", 11]] },
        { t: "Lamine cam: iki cam arasında folyo; kırılınca parçalar dağılmaz.", s: [["R", 270, 40, 8, 180, "k"], ["R", 280, 40, 3, 180, "v"], ["R", 285, 40, 8, 180, "k"], ["T", 282, 245, "lamine", 11]] }
      ],
      m: [["λ değerleri (yaklaşık)", "EPS 0,031–0,040 · XPS 0,030–0,036 · taş yünü 0,034–0,040 W/mK."], ["Yangın", "Yüksek yapılarda cephe yalıtımında yanmaz (A sınıfı) malzeme istenebilir; yangın yönetmeliğini kontrol et."], ["Güvenlik camı", "Korkuluk ve yere kadar camda lamine/temperli cam."], ["Low-E", "Kaplama ısıyı yansıtır; doğru yüzeye uygulanmalıdır."]],
      kv: [["Float cam", "Erimiş kalay üzerinde yüzdürülerek üretilen düz cam."], ["Temperli cam", "Isıl işlemle dayanımı artırılmış, kırılınca küçük parçalara ayrılan cam."], ["Lamine cam", "Arasında folyo bulunan, kırılınca dağılmayan cam."], ["λ (lambda)", "Malzemenin ısı iletkenlik katsayısı."]],
      o: ["Bir lise binasında atriyum korkuluğu için cam seçeceksin. Hangisi?", "Lamine cam (gerekirse temperli + lamine). Kırılsa bile parçalar folyoda kalır, korkuluk görevini sürdürür. Tek kat temperli cam kırılınca tamamen boşalır."],
      t: [
        ["Kırılınca parçaları dağılmayan cam?", ["Lamine cam", "Float cam", "Buzlu cam", "Renkli cam", "Ayna"], 0, "Folyo parçaları tutar."],
        ["Toprakla temas eden yalıtımda hangisi uygundur?", ["XPS", "Normal cam yünü", "Kâğıt esaslı yalıtım", "Mantar (kaplamasız)", "Hiçbiri"], 0, "XPS suya dayanıklıdır."],
        ["λ değeri düşük malzeme ne demektir?", ["Isıyı az iletir, yalıtımı iyidir", "Isıyı çok iletir", "Ağırdır", "Yanıcıdır", "Ses geçirir"], 0, "Düşük iletkenlik iyi yalıtım demektir."],
        ["Yüksek yapı cephesinde yalıtım seçerken öne çıkan ölçüt?", ["Yangın sınıfı", "Rengi", "Kokusu", "Ambalajı", "Markası"], 0, "Cephe yangınları yanıcı yalıtımla hızla yayılabilir."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Cephe malzemesi seçimi", konu: "Cam ve yalıtım malzemeleri",
      olay: "İzmir’de 6 katlı bir ofis binasının güney ve batı cepheleri için malzeme seçeceksin.\nBütçe orta, bakım kolay olmalı, gün ışığı istenen ama aşırı ısınma istenmeyen bir program.",
      soru: ["Duvar sistemi ve yalıtım malzemesini seç, gerekçelendir.", "Cam türünü ve gölgeleme stratejisini öner.", "Yangın açısından dikkat edeceğin iki noktayı yaz."],
      cozum: [["Duvar", "Betonarme iskelet + gazbeton dolgu + taş yünü ile havalandırmalı cephe: yanmaz yalıtım, nem kontrolü."], ["Cam", "Low-E kaplamalı ısıcam; güneyde yatay saçak, batıda düşey hareketli güneş kırıcı."], ["Yangın", "Kat aralarında yangın bariyeri; cephe yalıtımında A sınıfı malzeme ve yönetmelik kontrolü."]],
      kontrol: ["Yalıtım malzemesini gerekçelendirdim", "Cephe yönüne göre gölgeleme farklı", "Cam türünü ve kaplamasını belirttim", "Yangın detaylarını düşündüm"] }
  ]
};
(function (D) {
  D['Beton ve betonarme'] = { sv: 'orta', il: [['Hazır beton ve kalite kontrol', 'Şantiyeye gelen betondan numune (küp ya da silindir) alınır ve 28 günlük dayanım test edilir. İrsaliyedeki sınıf ile projedeki sınıf karşılaştırılır.'], ['Rötre ve derz', 'Beton kururken büzülür (rötre). Büyük döşeme ve duvarlarda kontrollü derzler çatlakların yerini belirler.']], coz: { s: 'Bir döşemede 50 kg çimento için 30 litre su kullanılıyor. Su/çimento oranı ve yorum?', a: ['s/ç = 30 / 50 = 0,60.', 'Yapısal beton için yüksek (0,40–0,55 önerilir).', 'Dayanım düşer, geçirimlilik artar; katkıyla su azaltılmalı.'], c: '0,60 yüksektir.' }, ha: [['Kürü atlamak', 'Erken kuruyan beton çatlar ve dayanım kaybeder.'], ['Pas payını küçültmek', 'Donatı paslanır, beton kabuk atar.']], va: { ad: 'Tadao Ando · Koshino Evi', yer: 'Ashiya, 1981', m: 'Kalıp izleri, bağlantı delikleri ve pürüzsüz brüt beton yüzey, ışığın duvar üzerinde kaydığı sakin bir mekân kurar.', d: 'Kalıp planı da bir tasarım çizimidir.' } };
  D['Çelik ve ahşap'] = { sv: 'orta', il: [['Ahşapta lif yönü', 'Ahşap lif yönünde çekme ve basınçta güçlüdür; liflere dik yönde ezilir ve yarılır. Birleşimlerde lif yönü hesaba katılır.']], coz: { s: '8 m açıklıklı glulam kirişin ön boyut yüksekliği (≈ L/17)?', a: ['h ≈ 800/17 ≈ 47 cm.', 'Genişlik ≈ 14–20 cm.', 'Yangın için kömürleşme payı eklenir.'], c: '≈ 14 × 48 cm.' }, ha: [['Çeliği dış ortamda korumasız bırakmak', 'Galvaniz ya da boya sistemi şart.']] };
  D['Kâgir ve taş'] = { sv: 'temel', il: [['Taş türleri', 'Granit sert ve dayanıklı, kalker işlenmesi kolay, mermer parlak ama asitlere duyarlı, bazalt koyu ve yoğun. Seçim kullanım yerine göre yapılır.']], coz: { s: '3 m genişliğinde, 2,8 m yüksekliğinde bir duvar, 19 × 9 cm cepheli tuğlayla (1 cm derz) örülüyor. Bir sırada kaç tuğla, kaç sıra?', a: ['Bir tuğla + derz = 20 cm boy → 300/20 = 15 tuğla.', 'Bir sıra + derz = 10 cm → 280/10 = 28 sıra.', 'Toplam ≈ 15 × 28 = 420 tuğla (fire hariç).'], c: '≈ 420 tuğla + %5–10 fire.' }, ha: [['Lentoyu unutmak', 'Açıklık üstündeki duvar çöker ya da çatlar.']] };
  D['Cam ve yalıtım malzemeleri'] = { sv: 'orta', il: [['Güneş kontrol camı', 'Güneş enerjisi geçirgenliği (g değeri) düşük camlar ısınmayı azaltır ama gün ışığını da azaltabilir; ışık geçirgenliği ile birlikte değerlendirilir.']], coz: { s: 'U = 0,35 W/m²K hedefi için yalnız taş yünü (λ 0,035) ile gereken kalınlık (diğer katmanlar R = 0,5)?', a: ['R toplam = 1/0,35 ≈ 2,86.', 'Yalıtımdan gereken R = 2,86 − 0,5 = 2,36.', 'd = 2,36 × 0,035 ≈ 0,083 m → 8–10 cm.'], c: '≈ 9 cm taş yünü.' }, ha: [['Korkulukta tek kat temperli cam', 'Kırılınca boşalır; lamine kullan.']] };
})(window.ATL_DERIN = window.ATL_DERIN || {});
