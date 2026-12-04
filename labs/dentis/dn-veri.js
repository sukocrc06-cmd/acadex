/* ==========================================================================
   ACADEX DENTİS LAB · veri (labs/dentis/dn-veri.js), 04.12.2026
   Diş hekimliği fakültesi + diş hekimi asistanı / Ağız ve Diş Sağlığı önlisans.
   İskelet: DUÇEP-2024 (8 anabilim dalı) ve DUS (40 temel + 80 klinik soru).
   Bütün metinler Acadex'in kendi yazımıdır; kitaplardan metin kopyalanmaz,
   kütüphane yalnız ücretsiz/açık lisanslı kaynaklara bağlantı verir.
   Klinik süreler ve değerler EĞİTİM ÖRNEĞİDİR: üreticinin kullanım talimatı,
   kurumun protokolü ve hekimin kararı esastır (arayüz bunu her yerde söyler).
   Seviye: 'dt' = diş hekimliği öğrencisi, 'as' = asistan / önlisans.
   ========================================================================== */
(function (root) {
  'use strict';
  var V = {};

  /* ---------------- dişler (FDI) ---------------- */
  /* Daimi: tip anahtarı → çene, ad, kök, kanal, sürme (yaş), özellik (öğrenci), asistan notu */
  V.TIP = {
    us1: { cene: 'ust', s: 'k', ad: 'Üst santral kesici', kok: 1, kanal: '1', surme: '7–8 yaş', o: 'Kesiciler içinde mesiodistal olarak en geniş kron. Labial yüz düz, lingualde singulum ve lingual fossa; genç dişte insizal kenarda mamelonlar görülür.', a: 'Gülüşün merkezi; travmada en sık kırılan dişlerden. Kayıtta 11 sağ, 21 sol.' },
    us2: { cene: 'ust', s: 'k', ad: 'Üst lateral kesici', kok: 1, kanal: '1', surme: '8–9 yaş', o: 'Santralden küçük ve yuvarlak hatlı. Şekil varyasyonu en sık dişlerden: konik ("peg") lateral ve doğuştan eksiklik görülebilir; lingualde foramen caecum bulunabilir.', a: 'Doğuştan eksik olabileceği için röntgende yokluğu her zaman çürük ya da çekim anlamına gelmez.' },
    us3: { cene: 'ust', s: 'c', ad: 'Üst kanin', kok: 1, kanal: '1', surme: '11–12 yaş', o: 'Ağızdaki en uzun köklü diş; kanin eminensini oluşturur. Tek sivri tüberkül; mesial eğim distalden kısadır. Ark köşesinde rehberlik (kanin rehberliği) sağlar.', a: 'Gömülü kalabilen dişlerden; panoramikte damakta ya da yanakta konumlanmış olabilir.' },
    us4: { cene: 'ust', s: 'p', ad: 'Üst birinci premolar', kok: 2, kanal: '2 (çoğunlukla)', surme: '10–11 yaş', o: 'Genellikle bukkal ve palatinal iki kök. Bukkal tüberkül palatinalden belirgin büyük; kronun mezialinde konkavite (mezial oluk) bulunur.', a: 'Ortodontik çekimlerde sık seçilen diş.' },
    us5: { cene: 'ust', s: 'p', ad: 'Üst ikinci premolar', kok: 1, kanal: '1 (bazen 2)', surme: '10–12 yaş', o: 'Birinci premolara benzer, tüberküller daha eşit boyda; çoğunlukla tek kök.', a: 'Kök ucu maksiller sinüse yakın olabilir.' },
    us6: { cene: 'ust', s: 'm', ad: 'Üst birinci molar', kok: 3, kanal: '3–4 (MB2 sık)', surme: '6–7 yaş', o: 'Üç kök: meziobukkal, distobukkal, palatinal. Mezopalatinal tüberkülde Carabelli tüberkülü olabilir; oblik sırt mezopalatinal ve distobukkal tüberkülü bağlar. Meziobukkal kökte ikinci kanal (MB2) sık bulunur.', a: '"Altı yaş dişi": süt dişi düşmeden, son süt azının arkasından çıkar; aileler süt dişi sanabilir.' },
    us7: { cene: 'ust', s: 'm', ad: 'Üst ikinci molar', kok: 3, kanal: '3', surme: '12–13 yaş', o: 'Birinciden küçük; kökler birbirine yaklaşır ya da kaynaşabilir; distopalatinal tüberkül küçülür.', a: '"On iki yaş dişi".' },
    us8: { cene: 'ust', s: 'm', ad: 'Üst üçüncü molar', kok: 'değişken', kanal: 'değişken', surme: '17–21 yaş', o: 'Biçim ve kök sayısı en değişken diş; köklerde kaynaşma sık. Maksiller tüber ve sinüsle komşuluğu cerrahide önemlidir.', a: '"Yirmi yaş dişi"; gömülü ya da hiç oluşmamış olabilir.' },
    as1: { cene: 'alt', s: 'k', ad: 'Alt santral kesici', kok: 1, kanal: '1 (bazen 2)', surme: '6–7 yaş', o: 'Ağızdaki en küçük daimi diş; mezial ve distal yarısı simetriktir. Kök meziodistal yönde yassı; labial ve lingual iki kanal olabilir.', a: 'Daimi dişlenmede ilk sürenlerden; alt kesicilerin arkasında süt dişi dururken sürmesi sık görülür.' },
    as2: { cene: 'alt', s: 'k', ad: 'Alt lateral kesici', kok: 1, kanal: '1 (bazen 2)', surme: '7–8 yaş', o: 'Santralden biraz büyük; insizal kenar distale doğru hafif döner.', a: '' },
    as3: { cene: 'alt', s: 'c', ad: 'Alt kanin', kok: 1, kanal: '1', surme: '9–10 yaş', o: 'Üst kaninden daha dar kronlu; kökü bazen ikiye ayrılır (bifid).', a: '' },
    as4: { cene: 'alt', s: 'p', ad: 'Alt birinci premolar', kok: 1, kanal: '1', surme: '10–12 yaş', o: 'Büyük bukkal tüberkül, çok küçük lingual tüberkül: kanine benzer. Okluzal yüz linguale doğru eğimlidir.', a: '' },
    as5: { cene: 'alt', s: 'p', ad: 'Alt ikinci premolar', kok: 1, kanal: '1', surme: '11–12 yaş', o: 'İki ya da üç tüberküllü; okluzal oluk şekli Y, H ya da U olabilir. Mental foramen çoğu kişide premolar kökleri hizasındadır.', a: 'Mental foramen komşuluğu nedeniyle bu bölgedeki işlemlerde dudak uyuşukluğu riski konuşulur.' },
    as6: { cene: 'alt', s: 'm', ad: 'Alt birinci molar', kok: 2, kanal: '3 (MB, ML, D; bazen 4)', surme: '6–7 yaş', o: 'Beş tüberkül (üç bukkal, iki lingual); mezial ve distal iki kök. Çürük ve kanal tedavisi en sık görülen dişlerden.', a: 'İlk süren daimi dişlerden; fissür örtücü için en uygun aday.' },
    as7: { cene: 'alt', s: 'm', ad: 'Alt ikinci molar', kok: 2, kanal: '3', surme: '11–13 yaş', o: 'Dört tüberkül ve artı (+) şeklinde oluk; kökler birbirine daha yakın.', a: '' },
    as8: { cene: 'alt', s: 'm', ad: 'Alt üçüncü molar', kok: 'değişken', kanal: 'değişken', surme: '17–21 yaş', o: 'Gömülü kalma en sık bu dişte. Kökler mandibular kanala yakın olabilir; perikoronit kaynağıdır.', a: 'Çekim öncesi panoramik ya da CBCT ile kanal ilişkisi değerlendirilir.' }
  };
  /* Süt dişleri: sürme ay, düşme yaş */
  V.SUT = {
    us1: { ad: 'Üst süt santral kesici', surme: '8–12 ay', dus: '6–7 yaş' },
    us2: { ad: 'Üst süt lateral kesici', surme: '9–13 ay', dus: '7–8 yaş' },
    us3: { ad: 'Üst süt kanin', surme: '16–22 ay', dus: '10–12 yaş' },
    us4: { ad: 'Üst süt birinci molar', surme: '13–19 ay', dus: '9–11 yaş' },
    us5: { ad: 'Üst süt ikinci molar', surme: '25–33 ay', dus: '10–12 yaş' },
    as1: { ad: 'Alt süt santral kesici', surme: '6–10 ay', dus: '6–7 yaş' },
    as2: { ad: 'Alt süt lateral kesici', surme: '10–16 ay', dus: '7–8 yaş' },
    as3: { ad: 'Alt süt kanin', surme: '17–23 ay', dus: '9–12 yaş' },
    as4: { ad: 'Alt süt birinci molar', surme: '14–18 ay', dus: '9–11 yaş' },
    as5: { ad: 'Alt süt ikinci molar', surme: '23–31 ay', dus: '10–12 yaş' }
  };
  V.SUT_FARK = ['Mine ve dentin daha ince; çürük pulpaya hızla ulaşır.', 'Pulpa boynuzları daha yüksek ve geniştir.', 'Kronlar daha beyaz, kısa ve servikalde belirgin daralır.', 'Süt azılarının kökleri, altındaki daimi dişe yer açmak için ayrık (açık) uzanır.', 'Kökler daimi diş sürerken fizyolojik olarak rezorbe olur.'];
  /* sürme takvimi için yaklaşık başlangıç yaşları (yıl); süt dişleri için ay/12 */
  V.SURME_YAS = { us1: 7, us2: 8, us3: 11, us4: 10, us5: 10, us6: 6, us7: 12, us8: 17, as1: 6, as2: 7, as3: 9, as4: 10, as5: 11, as6: 6, as7: 11, as8: 17 };
  V.SUT_YAS = { us1: [0.67, 6], us2: [0.75, 7], us3: [1.33, 10], us4: [1.08, 9], us5: [2.08, 10], as1: [0.5, 6], as2: [0.83, 7], as3: [1.42, 9], as4: [1.17, 9], as5: [1.92, 10] };
  /* FDI numarasından tip anahtarı: 11 → us1, 36 → as6, 55 → süt us5 */
  V.fdi = function (n) {
    n = String(n); var q = +n[0], d = +n[1];
    if (q >= 1 && q <= 4 && d >= 1 && d <= 8) return { sut: false, q: q, d: d, k: (q <= 2 ? 'us' : 'as') + d, yan: (q === 1 || q === 4) ? 'sağ' : 'sol' };
    if (q >= 5 && q <= 8 && d >= 1 && d <= 5) return { sut: true, q: q, d: d, k: (q <= 6 ? 'us' : 'as') + d, yan: (q === 5 || q === 8) ? 'sağ' : 'sol' };
    return null;
  };
  V.disAd = function (n) {
    var f = V.fdi(n); if (!f) return '';
    var t = f.sut ? V.SUT[f.k] : V.TIP[f.k]; return t ? t.ad + ' (' + f.yan + ')' : '';
  };
  V.DOKU = [
    { k: 'mine', ad: 'Mine', renk: '#FFF7E6', o: 'Vücudun en sert dokusu; ağırlıkça yaklaşık %96 mineral (hidroksiapatit). Ameloblastlar diş sürünce kaybolduğu için mine kendini yenileyemez.', a: 'Florür mineyi asit saldırısına karşı dirençli hale getirir.' },
    { k: 'dentin', ad: 'Dentin', renk: '#F3D9A6', o: 'Mineden yumuşak, ağırlıkça yaklaşık %70 mineral. Odontoblastların uzantılarını taşıyan tübüllerle doludur; uyaran tübüllerdeki sıvıyı hareket ettirir (hidrodinamik teori).', a: 'Hassasiyet çoğunlukla açıkta kalan dentinden kaynaklanır.' },
    { k: 'pulpa', ad: 'Pulpa', renk: '#E7676B', o: 'Damar ve sinir içeren gevşek bağ dokusu; kronda pulpa odası, kökte kök kanalı. Odontoblastlar ömür boyu sekonder, uyarana karşı tersiyer dentin yapar.', a: 'İltihabı (pulpit) diş ağrısının en sık nedenidir.' },
    { k: 'sement', ad: 'Sement', renk: '#E5C68A', o: 'Kökü örten ince mineralize doku (yaklaşık %45–50 mineral). Periodontal ligament lifleri (Sharpey lifleri) buraya tutunur.', a: '' },
    { k: 'pdl', ad: 'Periodontal ligament', renk: '#C9A3D8', o: 'Kök ile alveol kemiği arasındaki ince bağ dokusu; çiğneme kuvvetini yayar, duyu taşır. Radyografide kökün çevresinde ince koyu çizgi olarak görülür.', a: 'Perküsyon (vurma) hassasiyeti çoğunlukla bu bölgedeki iltihabı gösterir.' },
    { k: 'kemik', ad: 'Alveol kemiği', renk: '#E9DFCB', o: 'Dişi taşıyan kemik. Radyografideki ince opak sınırı lamina durafır; periapikal iltihapta bu sınır kaybolabilir.', a: '' },
    { k: 'disetu', ad: 'Diş eti', renk: '#F2A3A6', o: 'Sağlıklıda pembe, sıkı, "portakal kabuğu" görünümlü. Sağlıklı diş eti oluğunun sondalama derinliği genellikle 1–3 mm.', a: 'Sondalamada kanama iltihabın erken işaretidir.' }
  ];

  /* ---------------- Black kavite sınıfları ---------------- */
  V.BLACK = [
    { s: 'I', yer: 'Premolar ve molarların okluzal çukur-fissürleri; molarların bukkal/lingual çukurları; üst kesicilerin lingual çukurları.', ipucu: 'Çukur ve fissür çürükleri.' },
    { s: 'II', yer: 'Premolar ve molarların proksimal (komşu) yüzleri.', ipucu: 'Arka dişlerin temas yüzü; bitewing radyografide görülür.' },
    { s: 'III', yer: 'Kesici ve kaninlerin proksimal yüzleri, insizal açıyı içermeden.', ipucu: 'Ön diş, köşe sağlam.' },
    { s: 'IV', yer: 'Kesici ve kaninlerin proksimal yüzleri, insizal açıyı da içererek.', ipucu: 'Ön diş, köşe gitmiş.' },
    { s: 'V', yer: 'Bütün dişlerin labial/bukkal ya da lingual yüzlerinin diş eti üçte biri (servikal).', ipucu: 'Boyun bölgesi.' },
    { s: 'VI', yer: 'Kesici kenarlar ve tüberkül tepeleri (sonradan eklenen sınıf).', ipucu: 'Uçlar ve kenarlar.' }
  ];

  /* ---------------- aletler ---------------- */
  /* k: anahtar, ad, grup, ne işe yarar, çizim türü (dn-asistan.js'te SVG), Spaulding sınıfı */
  V.ALET = [
    { k: 'ayna', ad: 'Ağız aynası', g: 'Muayene', d: 'Görüş, ışık yansıtma, dil ve yanağı uzaklaştırma.', cz: 'ayna', sp: 'yarı kritik' },
    { k: 'sond', ad: 'Sond (eksplorer)', g: 'Muayene', d: 'Yüzey pürüzü, restorasyon kenarı ve diş taşı kontrolü.', cz: 'sond', sp: 'kritik' },
    { k: 'presel', ad: 'Presel', g: 'Muayene', d: 'Pamuk, küçük malzeme ve parçaları tutma ve taşıma.', cz: 'presel', sp: 'yarı kritik' },
    { k: 'psond', ad: 'Periodontal sond', g: 'Muayene', d: 'Diş eti cebi derinliğini milimetre çentikleriyle ölçer.', cz: 'psond', sp: 'kritik' },
    { k: 'pamuk', ad: 'Pamuk rulo', g: 'İzolasyon', d: 'Tükürüğü emer, bölgeyi kuru tutar (göreli izolasyon).', cz: 'pamuk', sp: 'tek kullanım' },
    { k: 'tukemici', ad: 'Tükürük emici', g: 'İzolasyon', d: 'Düşük hacimli emme; tükürük ve suyu çeker.', cz: 'tukemici', sp: 'tek kullanım' },
    { k: 'aspirator', ad: 'Cerrahi aspiratör', g: 'İzolasyon', d: 'Yüksek hacimli emme; kan, su ve aerosolü uzaklaştırır.', cz: 'aspirator', sp: 'tek kullanım / steril' },
    { k: 'rubberdam', ad: 'Rubber dam seti', g: 'İzolasyon', d: 'Örtü, kenet (klemp), zımba ve çerçeve: dişi ağızdan tam ayırır (mutlak izolasyon).', cz: 'rubberdam', sp: 'kritik / tek kullanım' },
    { k: 'aerator', ad: 'Aeratör (yüksek devir)', g: 'Döner alet', d: 'Su soğutmalı yüksek devirli başlık: mine ve dentinde kesim.', cz: 'aerator', sp: 'yarı kritik (ısıyla sterilize edilir)' },
    { k: 'angldurva', ad: 'Anguldurva (düşük devir)', g: 'Döner alet', d: 'Çürük temizliği, cila, profilaksi.', cz: 'angldurva', sp: 'yarı kritik (ısıyla sterilize edilir)' },
    { k: 'frez', ad: 'Frez seti', g: 'Döner alet', d: 'Rond, fissür, armut vb. uçlar; kavite açma ve şekillendirme.', cz: 'frez', sp: 'kritik' },
    { k: 'ekskavator', ad: 'Ekskavatör', g: 'Restoratif', d: 'Kaşık uçlu el aleti: yumuşak çürük dentini kazır.', cz: 'ekskavator', sp: 'kritik' },
    { k: 'matriks', ad: 'Matriks bandı ve tutucu', g: 'Restoratif', d: 'Proksimal kavitede eksik duvarı geçici olarak oluşturur.', cz: 'matriks', sp: 'yarı kritik' },
    { k: 'kama', ad: 'Kama (wedge)', g: 'Restoratif', d: 'Matriksi dişe sıkıştırır, taşmayı önler, dişleri hafif ayırır.', cz: 'kama', sp: 'tek kullanım' },
    { k: 'adeziv', ad: 'Asit, bond ve mikro fırça', g: 'Restoratif', d: 'Mine/dentini pürüzlendirme ve bağlayıcı sürme.', cz: 'adeziv', sp: 'tek kullanım' },
    { k: 'kompozit', ad: 'Kompozit ve dolgu aleti', g: 'Restoratif', d: 'Işıkla sertleşen rezin dolgu ve şekillendirme aleti.', cz: 'kompozit', sp: 'kritik olmayan / yarı kritik' },
    { k: 'isik', ad: 'Polimerizasyon ışığı', g: 'Restoratif', d: 'Mavi ışıkla kompoziti ve bondu sertleştirir; göz koruyucu filtre gerekir.', cz: 'isik', sp: 'kritik olmayan (bariyer kılıf)' },
    { k: 'artikulasyon', ad: 'Artikülasyon kağıdı', g: 'Restoratif', d: 'Isırma temasını işaretler; yüksek dolgu böyle bulunur.', cz: 'artikulasyon', sp: 'tek kullanım' },
    { k: 'polisaj', ad: 'Bitirme ve cila seti', g: 'Restoratif', d: 'Disk, lastik ve patlarla dolgu yüzeyini düzeltir ve parlatır.', cz: 'polisaj', sp: 'yarı kritik' },
    { k: 'gecici', ad: 'Geçici dolgu maddesi', g: 'Restoratif', d: 'Seanslar arasında kaviteyi kapatır.', cz: 'gecici', sp: 'tek kullanım' },
    { k: 'egeler', ad: 'Kanal eğeleri (K, H, döner)', g: 'Endodonti', d: 'Kök kanalını genişletir ve şekillendirir.', cz: 'egeler', sp: 'kritik' },
    { k: 'apeks', ad: 'Apeks bulucu', g: 'Endodonti', d: 'Elektronik olarak kök ucuna uzaklığı gösterir; çalışma boyu belirlenir.', cz: 'apeks', sp: 'kritik olmayan (klips ısıyla)' },
    { k: 'irrigasyon', ad: 'İrrigasyon şırıngası', g: 'Endodonti', d: 'Kanal içine sodyum hipoklorit gibi solüsyonları verir; yan delikli iğne.', cz: 'irrigasyon', sp: 'tek kullanım' },
    { k: 'kagitkon', ad: 'Kağıt kon', g: 'Endodonti', d: 'Kanalı kurutur.', cz: 'kagitkon', sp: 'steril, tek kullanım' },
    { k: 'gutaperka', ad: 'Gütaperka ve kanal patı', g: 'Endodonti', d: 'Kök kanalını kalıcı olarak doldurur.', cz: 'gutaperka', sp: 'steril, tek kullanım' },
    { k: 'spreader', ad: 'Spreader / plugger', g: 'Endodonti', d: 'Gütaperkayı yana ya da dikey yönde sıkıştırır.', cz: 'spreader', sp: 'kritik' },
    { k: 'karpul', ad: 'Karpül enjektör, iğne, anestezik', g: 'Anestezi', d: 'Lokal anestezik kartuşu taşır; aspirasyon yapılabilir.', cz: 'karpul', sp: 'enjektör kritik, iğne/kartuş tek kullanım' },
    { k: 'elevator', ad: 'Elevatör (bein)', g: 'Cerrahi', d: 'Dişi soketinde gevşetir (luksasyon), kök parçası çıkarır.', cz: 'elevator', sp: 'kritik' },
    { k: 'davye', ad: 'Davye (forseps)', g: 'Cerrahi', d: 'Dişi tutup soketten çıkarır; üst/alt ve diş grubuna göre farklıdır.', cz: 'davye', sp: 'kritik' },
    { k: 'kuret', ad: 'Alveolar küret', g: 'Cerrahi', d: 'Soketteki granülasyon dokusunu ve artıkları temizler.', cz: 'kuret', sp: 'kritik' },
    { k: 'gazli', ad: 'Steril gazlı bez', g: 'Cerrahi', d: 'Kanamayı baskıyla durdurur; hasta ısırır.', cz: 'gazli', sp: 'steril, tek kullanım' },
    { k: 'sutur', ad: 'Sütür seti (portegü, makas, iplik)', g: 'Cerrahi', d: 'Yara kenarlarını yaklaştırır.', cz: 'sutur', sp: 'kritik' },
    { k: 'kasik', ad: 'Ölçü kaşığı', g: 'Protez', d: 'Ölçü maddesini taşır ve ağızda tutar.', cz: 'kasik', sp: 'yarı kritik (metal) / tek kullanım (plastik)' },
    { k: 'aljinat', ad: 'Aljinat tozu ve su ölçeği', g: 'Protez', d: 'Elastik, suyla karışan ölçü maddesi.', cz: 'aljinat', sp: 'tek kullanım' },
    { k: 'kase', ad: 'Lastik kase ve spatül', g: 'Protez', d: 'Aljinat ya da alçı karıştırma.', cz: 'kase', sp: 'kritik olmayan / yarı kritik' },
    { k: 'olcudez', ad: 'Ölçü dezenfektanı', g: 'Protez', d: 'Ağızdan çıkan ölçü, yıkandıktan sonra laboratuvara gitmeden dezenfekte edilir.', cz: 'olcudez', sp: '—' },
    { k: 'ultrasonik', ad: 'Ultrasonik detertraj ucu', g: 'Periodontoloji', d: 'Titreşim ve su ile diş taşını kırar.', cz: 'ultrasonik', sp: 'kritik' },
    { k: 'gracey', ad: 'Küretler (Gracey) ve skaler', g: 'Periodontoloji', d: 'Kök yüzeyini temizler ve düzleştirir; Gracey alana özgü ve tek kesici kenarlıdır.', cz: 'gracey', sp: 'kritik' },
    { k: 'profi', ad: 'Profilaksi lastiği ve patı', g: 'Periodontoloji', d: 'Temizlikten sonra yüzeyi parlatır.', cz: 'profi', sp: 'tek kullanım' }
  ];
  V.alet = function (k) { for (var i = 0; i < V.ALET.length; i++) if (V.ALET[i].k === k) return V.ALET[i]; return null; };
  var TEMEL = ['ayna', 'sond', 'presel', 'pamuk', 'tukemici'];
  /* tepsi: gerekli (g), uygun ama zorunlu değil (u), olmamalı (y) */
  V.TEPSI = [
    { k: 'muayene', ad: 'İlk muayene', g: TEMEL.concat(['psond']), u: ['aspirator'], y: ['davye', 'elevator', 'egeler'], not: 'Temel set her tepsinin başlangıcıdır: ayna, sond, presel. Periodontal sond cep ölçümü içindir.' },
    { k: 'kompozit', ad: 'Kompozit dolgu (Sınıf II)', g: TEMEL.concat(['karpul', 'aerator', 'frez', 'angldurva', 'ekskavator', 'matriks', 'kama', 'adeziv', 'kompozit', 'isik', 'artikulasyon', 'polisaj', 'aspirator']), u: ['rubberdam'], y: ['davye', 'gutaperka', 'aljinat'], not: 'Sınıf II proksimal yüzü içerdiği için matriks ve kama şart. Rubber dam önerilir; ışık cihazının kılıfı değiştirilir.' },
    { k: 'kanal', ad: 'Kök kanal tedavisi', g: TEMEL.concat(['karpul', 'rubberdam', 'aerator', 'frez', 'egeler', 'apeks', 'irrigasyon', 'kagitkon', 'gutaperka', 'spreader', 'gecici', 'aspirator']), u: ['angldurva'], y: ['davye', 'aljinat', 'ultrasonik'], not: 'Endodontide rubber dam zorunlu kabul edilir: eğe yutma/aspirasyon riski ve kanal içi kontaminasyon nedeniyle.' },
    { k: 'cekim', ad: 'Basit diş çekimi', g: TEMEL.concat(['karpul', 'elevator', 'davye', 'kuret', 'gazli', 'aspirator']), u: ['sutur'], y: ['kompozit', 'isik', 'gutaperka', 'aljinat'], not: 'Davye çekilecek dişe (üst/alt, ön/arka) göre seçilir. Sütür her çekimde gerekmez; hekim karar verir.' },
    { k: 'olcu', ad: 'Aljinat ölçü', g: ['kasik', 'aljinat', 'kase', 'olcudez', 'ayna'], u: ['tukemici'], y: ['elevator', 'egeler', 'karpul'], not: 'Kaşık önce ağızda denenir. Ölçü çıkınca akan suda yıkanıp dezenfekte edilir ve nemli ortamda laboratuvara gönderilir.' },
    { k: 'detertraj', ad: 'Diş taşı temizliği', g: TEMEL.concat(['psond', 'ultrasonik', 'gracey', 'profi', 'aspirator']), u: ['karpul'], y: ['davye', 'kompozit', 'gutaperka'], not: 'Ultrasonik uç aerosol yayar: yüksek hacimli aspiratör ve yüz siperi önemlidir.' }
  ];

  /* ---------------- dört el tekniği (saat konumları, hasta başı = 12) ---------------- */
  V.DORTEL = {
    sag: { operator: [7, 12], statik: [12, 2], asistan: [2, 4], transfer: [4, 7] },
    sol: { operator: [12, 5], statik: [10, 12], asistan: [8, 10], transfer: [5, 8] },
    kural: [
      'Aletler hastanın yüzünün üzerinden değil, çenesinin altından (transfer bölgesi) verilir.',
      'Asistan, hekimden biraz daha yüksekte (göz hizası yaklaşık 10–15 cm yukarıda) oturur: ağız içini görmek için.',
      'Alet alışverişi tek elle yapılır: asistan yeni aleti verirken eskisini aynı elin serbest parmaklarıyla alır.',
      'Alet, çalışan ucu kullanılacağı çeneye bakacak biçimde, hekimin eline tutuş konumunda verilir.',
      'Statik bölgede hareketli tezgâh ve kimsenin geçmediği malzemeler durur.'
    ]
  };

  /* ---------------- sterilizasyon ---------------- */
  V.STERIL = [
    { k: 'on', ad: 'Kullanım noktasında ön temizlik', d: 'Kan ve artıklar kurumadan aletler silinir; kesici-delici atıklar hemen kesici-delici atık kutusuna atılır.' },
    { k: 'tasima', ad: 'Kapalı kapta taşıma', d: 'Kirli aletler sızdırmaz, kapalı bir kutuda kirli alana götürülür.' },
    { k: 'temizlik', ad: 'Temizlik (ultrasonik / yıkayıcı)', d: 'Ultrasonik banyo ya da yıkama-dezenfeksiyon cihazı. Elle fırçalamak gerekirse kalın, delinmeye dirençli eldiven giyilir.' },
    { k: 'kurutma', ad: 'Durulama, kurutma ve kontrol', d: 'Aletler durulanır, kurutulur; körelmiş ya da bozuk olan ayıklanır.' },
    { k: 'paket', ad: 'Paketleme ve indikatör', d: 'Steril poşet ya da kasete konur; içine ve dışına kimyasal indikatör, üzerine tarih ve içerik yazılır.' },
    { k: 'otoklav', ad: 'Otoklav (buhar sterilizasyonu)', d: 'Cihazın programı uygulanır. Eğitim örneği: 134 °C’de en az 3 dakika ya da 121 °C’de en az 15 dakika sterilizasyon süresi; ardından kurutma.' },
    { k: 'depo', ad: 'Kuru ve kapalı depolama', d: 'Paket tamamen kuruduktan sonra çıkarılır. Islak, yırtık ya da düşmüş paket steril sayılmaz ve yeniden işlenir.' }
  ];
  V.SPAULDING = [
    { k: 'kritik', ad: 'Kritik', d: 'Yumuşak dokuya ya da kemiğe giren aletler.', is: 'Sterilizasyon', ornek: ['sond', 'elevator', 'davye', 'egeler', 'frez', 'gracey', 'kuret'] },
    { k: 'yari', ad: 'Yarı kritik', d: 'Mukozaya değen ama dokuya girmeyen aletler.', is: 'Isıya dayanıklıysa sterilizasyon; değilse yüksek düzey dezenfeksiyon', ornek: ['ayna', 'aerator', 'angldurva', 'kasik', 'matriks'] },
    { k: 'degil', ad: 'Kritik olmayan', d: 'Yalnız sağlam deriye değen eşya ve yüzeyler.', is: 'Düşük-orta düzey dezenfeksiyon ya da bariyer kılıf', ornek: ['isik', 'apeks'] }
  ];
  V.IZLEME = [
    { ad: 'Mekanik', d: 'Cihaz ekranı / çıktısı: sıcaklık, basınç ve süre her döngüde kontrol edilir.' },
    { ad: 'Kimyasal', d: 'Paket dışı bant ve içteki indikatör renk değiştirir; koşulların sağlandığını gösterir ama steriliteyi tek başına kanıtlamaz.' },
    { ad: 'Biyolojik', d: 'Dirençli spor (buhar için Geobacillus stearothermophilus) içeren test; kurumların çoğunda en az haftada bir.' },
    { ad: 'Bowie-Dick', d: 'Ön vakumlu otoklavda havanın çıkıp buharın paketin içine girdiğini sınar; genellikle günün ilk döngüsünden önce.' }
  ];
  V.OTOKLAV = [
    { k: 'vakum', ad: 'Ön vakum', s: 14, d: 'Hazne ve paketlerdeki hava çekilip buharla değiştirilir (birkaç kez).' },
    { k: 'isinma', ad: 'Isınma ve basınç', s: 18, d: 'Buhar basıncı ve sıcaklık hedefe çıkar.' },
    { k: 'plato', ad: 'Sterilizasyon', s: 30, d: 'Hedef sıcaklık ve basınç gerekli süre boyunca korunur.' },
    { k: 'tahliye', ad: 'Basınç boşaltma', s: 12, d: 'Buhar dışarı alınır.' },
    { k: 'kurutma', ad: 'Vakumla kurutma', s: 26, d: 'Paketlerdeki nem uzaklaştırılır; ıslak paket steril sayılmaz.' }
  ];

  /* ---------------- materyaller (karıştırma simülatörü) ---------------- */
  /* süreler saniye: k = karıştırma bitişi, c = çalışma süresi sonu, s = sertleşme; EĞİTİM ÖRNEĞİ */
  V.MATERYAL = [
    { k: 'aljinat', ad: 'Aljinat (normal sertleşen)', t: { k: 45, c: 120, s: 210 }, renk: ['#F6C8D7', '#E9A3BF'], kivam: 'pürüzsüz, kremamsı, parlak', ipucu: 'Ilık su sertleşmeyi hızlandırır, soğuk su yavaşlatır. Karışım kaşığa doldurulup çalışma süresi bitmeden ağza yerleştirilir.', hata: { erken: 'Toz tam ıslanmadı: karışım taneli kalır, ölçü yırtılır.', gec: 'Sertleşmeye başlamış aljinat ayrıntıyı alamaz ve bozulmuş ölçü verir.' } },
    { k: 'cis', ad: 'Cam iyonomer (elle karıştırılan)', t: { k: 30, c: 120, s: 240 }, renk: ['#F4F1E8', '#E2DBC6'], kivam: 'parlak (ıslak görünümlü) yüzey', ipucu: 'Yüzey parlakken uygulanır: parlaklık, dişe kimyasal bağlanacak serbest asit gruplarının hâlâ var olduğunu gösterir. Mat yüzey geç kalındığını gösterir.', hata: { erken: 'Toz tam karışmadı: zayıf, homojen olmayan madde.', gec: 'Yüzey matlaştı: bağlanma zayıflar, madde akmaz.' } },
    { k: 'cinkofosfat', ad: 'Çinko fosfat siman', t: { k: 90, c: 240, s: 420 }, renk: ['#F7F3EA', '#E7DFCB'], kivam: 'kremamsı, spatülle kaldırınca ince ip çeker', ipucu: 'Toz küçük parçalar halinde, soğuk cam levhanın geniş alanına yayılarak eklenir: tepkime ısı verir; soğuk levha çalışma süresini uzatır.', hata: { erken: 'Toz hızlı eklendi: tepkime ısısı çalışma süresini kısaltır.', gec: 'Kıvam koyulaştı: restorasyon tam oturmaz, siman tabakası kalın kalır.' } },
    { k: 'asilikon', ad: 'A-silikon (tabanca ile otomatik karıştırma)', t: { k: 10, c: 110, s: 300 }, renk: ['#BFE6D8', '#7FCDB3'], kivam: 'tabancadan homojen renkte akar', ipucu: 'Lateks eldivenlerdeki kükürtlü bileşikler polimerizasyonu bozabilir: vinil ya da nitril eldiven kullanılır, maddeye lateksle dokunulmaz.', hata: { erken: '—', gec: 'Çalışma süresi geçti: madde akmaz, ölçüde çekme ve bozulma olur.' } }
  ];

  /* ---------------- hasta kabulü / anamnez ---------------- */
  V.ANAMNEZ = [
    { k: 'antikoag', ad: 'Kan sulandırıcı (varfarin, yeni oral antikoagülanlar)', risk: 'Kanama', is: 'hekim', d: 'Çekim ve cerrahiden önce hekime bildirilir; ilacı kesme ya da sürdürme kararını hasta hekimiyle birlikte hekim verir. Varfarinde güncel INR istenebilir.' },
    { k: 'bifosfonat', ad: 'Kemik erimesi / kanser için bifosfonat ya da denosumab', risk: 'Çenede ilaca bağlı kemik nekrozu', is: 'hekim', d: 'Özellikle damardan kullanımda çekim ve cerrahi öncesi hekim mutlaka bilgilendirilir.' },
    { k: 'endokardit', ad: 'Protez kalp kapağı ya da geçirilmiş endokardit', risk: 'Enfektif endokardit', is: 'hekim', d: 'Bazı işlemlerden önce antibiyotik profilaksisi gerekebilir; karar hekimindir.' },
    { k: 'gebelik', ad: 'Gebelik', risk: 'İlaç ve radyografi seçimi', is: 'hekim', d: 'Acil tedavi her dönemde yapılabilir; seçmeli tedaviler için ikinci üç ay daha rahattır. Radyografi gerekçeyle ve koruma önlemleriyle çekilir.' },
    { k: 'alerji', ad: 'Alerji (lateks, penisilin, lokal anestezik)', risk: 'Alerjik tepki', is: 'hekim', d: 'Dosyaya belirgin işaretle yazılır; lateks alerjisinde lateks içermeyen eldiven ve malzeme hazırlanır.' },
    { k: 'tansiyon', ad: 'Kontrolsüz yüksek tansiyon', risk: 'Kardiyovasküler olay', is: 'ertele', d: 'Muayenehanede ölçülen değer çok yüksekse seçmeli tedavi ertelenir ve hasta hekimine yönlendirilir.' },
    { k: 'diyabet', ad: 'Diyabet', risk: 'İyileşme gecikmesi, hipoglisemi', is: 'hekim', d: 'Randevu öğünle uyumlu planlanır; hastaya o gün yemek yiyip yemediği sorulur. Periodontal hastalıkla iki yönlü ilişkisi vardır.' },
    { k: 'hepatit', ad: 'Hepatit B / C ya da HIV', risk: 'Kan yoluyla bulaş', is: 'standart', d: 'Ek bir "özel" önlem gerekmez: aynı standart önlemler her hastaya uygulanır. Bilgi gizlidir, hastaya farklı davranılmaz.' },
    { k: 'astim', ad: 'Astım', risk: 'Atak', is: 'hazir', d: 'Hastadan inhalerini yanında getirmesi ve koltukta ulaşabileceği yerde tutması istenir.' },
    { k: 'yok', ad: 'Bilinen hastalığı ve düzenli ilacı yok', risk: '—', is: 'standart', d: 'Standart önlemler. Anamnez her yeni seansta güncellenir.' }
  ];
  V.ANAMNEZ_IS = { hekim: 'Hekime bildir', ertele: 'Seçmeli tedaviyi ertele, hekime bildir', standart: 'Standart önlem yeterli', hazir: 'Önlem al (ilaç/malzeme hazırla)' };
  V.HASTA = [
    { ad: 'Selma H., 68', not: 'Sol üst azı dişinin çekimi için geldi.', bilgi: ['Kalp ritim bozukluğu için kan sulandırıcı kullanıyor.', 'Kemik erimesi için yılda bir damardan ilaç alıyor.'], dogru: ['antikoag', 'bifosfonat'] },
    { ad: 'Emre K., 29', not: 'Dolgu için geldi.', bilgi: ['Hepatit B taşıyıcısı olduğunu söyledi.', 'Başka hastalığı yok.'], dogru: ['hepatit'] },
    { ad: 'Zeynep A., 31', not: 'Diş eti kanaması şikâyeti var.', bilgi: ['22 haftalık gebe.', 'Penisilin alerjisi var.'], dogru: ['gebelik', 'alerji'] },
    { ad: 'Murat T., 55', not: 'Kanal tedavisinin ikinci seansı.', bilgi: ['Bugün ölçülen tansiyonu 190/115 mmHg.', 'Tansiyon ilacını bir haftadır içmiyor.'], dogru: ['tansiyon'] },
    { ad: 'Deniz Y., 17', not: 'Diş taşı temizliği.', bilgi: ['Astımı var; inhaler kullanıyor.', 'Başka ilacı yok.'], dogru: ['astim'] },
    { ad: 'Ahmet S., 47', not: 'İmplant görüşmesi.', bilgi: ['Tip 2 diyabet; ilaç kullanıyor, bu sabah kahvaltı yapmamış.', 'Geçen yıl kalp kapağı ameliyatı olmuş, protez kapağı var.'], dogru: ['diyabet', 'endokardit'] }
  ];

  /* ---------------- klinik vakalar ---------------- */
  /* her vaka: hasta, şikâyet, sorular (sor: bulgu), muayene testleri, röntgen tanımı (dn-radyo çizimi), tanı seçenekleri, tedavi seçenekleri, asistan görevi */
  V.VAKA = [
    {
      k: 'reversibl', ad: 'Soğukta sızlayan diş', dis: 26, hasta: 'Elif, 24 yaş', sikayet: 'Soğuk su içince sol üst arkada keskin bir sızı oluyor, birkaç saniyede geçiyor.',
      soru: [['Ağrı kendiliğinden başlıyor mu?', 'Hayır, yalnız soğuk ya da tatlıyla oluyor.'], ['Uyaran gidince ne kadar sürüyor?', '2–3 saniye içinde tamamen geçiyor.'], ['Geceleri uyandırıyor mu?', 'Hayır.'], ['Isırınca acıyor mu?', 'Hayır.']],
      test: [['Soğuk testi', 'Keskin ağrı, uyaran kalkınca 2–3 sn içinde geçiyor.', 'ok'], ['Perküsyon', 'Hassasiyet yok.', 'ok'], ['Palpasyon', 'Kök ucu bölgesinde hassasiyet yok.', 'ok'], ['Muayene', 'Okluzal-mezial yüzde kahverengi, kavitasyonlu çürük.', 'kotu']],
      rx: { tur: 'bitewing', bulgu: ['curuk-derin'], d: 'Mezialde mineyi geçip dentinin içine ilerlemiş radyolüsensi; pulpaya ulaşmamış. Periapikal görünüm normal.' },
      tani: [['Reversibl pulpit', 1], ['Semptomatik irreversibl pulpit', 0], ['Pulpa nekrozu', 0], ['Akut apikal apse', 0]],
      tedavi: [['Çürük temizliği ve restorasyon (gerekirse pulpayı koruyan astar)', 1], ['Kök kanal tedavisi', 0], ['Diş çekimi', 0], ['Yalnız antibiyotik', 0]],
      neden: 'Ağrı yalnız uyaranla geliyor ve uyaran kalkınca hemen geçiyor: pulpa iltihabı geri dönebilir durumda. Çürük temizlenip diş restore edilince belirtiler kaybolması beklenir.',
      asistan: 'kompozit'
    },
    {
      k: 'irreversibl', ad: 'Gece uyutmayan ağrı', dis: 46, hasta: 'Kemal, 38 yaş', sikayet: 'Sağ alttaki dişim zonkluyor, dün gece ağrıdan uyanamadım bile.',
      soru: [['Ağrı kendiliğinden başlıyor mu?', 'Evet, durup dururken başlıyor.'], ['Soğuk içince ne oluyor?', 'Çok ağrıyor ve dakikalarca geçmiyor.'], ['Geceleri?', 'Yatınca artıyor.'], ['Ağrıyan dişi gösterebilir misiniz?', 'Tam emin değilim, sağ alt taraf.']],
      test: [['Soğuk testi', 'Şiddetli ağrı; uyaran kalktıktan sonra 30 sn’den uzun sürüyor.', 'kotu'], ['Perküsyon', 'Hafif hassas.', 'orta'], ['Palpasyon', 'Şişlik yok.', 'ok'], ['Muayene', 'Derin okluzal-distal çürük.', 'kotu']],
      rx: { tur: 'periapikal', bulgu: ['curuk-pulpa', 'pdl-genis'], d: 'Çürük pulpa odasına çok yakın; distal kök çevresinde periodontal aralıkta hafif genişleme.' },
      tani: [['Semptomatik irreversibl pulpit', 1], ['Reversibl pulpit', 0], ['Dentin hassasiyeti', 0], ['Kronik apikal apse', 0]],
      tedavi: [['Kök kanal tedavisi (acil durumda pulpanın uzaklaştırılmasıyla başlanır)', 1], ['Dolgu yapıp beklemek', 0], ['Yalnız ağrı kesici', 0], ['Florür vernik', 0]],
      neden: 'Kendiliğinden başlayan, gece artan ve uyaran kalktıktan sonra uzun süren ağrı, pulpanın iyileşemeyecek kadar iltihaplandığını gösterir.',
      asistan: 'kanal'
    },
    {
      k: 'apse', ad: 'Şişlik ve ateş', dis: 36, hasta: 'Burak, 30 yaş', sikayet: 'Sol alt dişimin olduğu yer şişti, ısırınca çok acıyor, ateşim var gibi.',
      soru: [['Daha önce bu dişte ağrı oldu mu?', 'Aylar önce çok ağrıdı, sonra geçti.'], ['Soğuk içince?', 'Hiçbir şey hissetmiyorum.'], ['Yutkunmada ya da ağız açmada zorluk var mı?', 'Hayır.'], ['Ateşinizi ölçtünüz mü?', '37,9 °C.']],
      test: [['Soğuk testi', 'Yanıt yok.', 'kotu'], ['Perküsyon', 'Çok hassas.', 'kotu'], ['Palpasyon', 'Vestibülde dalgalanma veren şişlik.', 'kotu'], ['Muayene', 'Eski, derin dolgu; diş renk değiştirmiş.', 'orta']],
      rx: { tur: 'periapikal', bulgu: ['restorasyon', 'periapikal'], d: 'Kök uçlarında sınırları belirsiz radyolüsensi; lamina dura kaybolmuş.' },
      tani: [['Pulpa nekrozu ve akut apikal apse', 1], ['Reversibl pulpit', 0], ['Periodontal apse', 0], ['Perikoronit', 0]],
      tedavi: [['Drenaj ve kök kanal tedavisi (ya da çekim); sistemik bulgu varsa hekim antibiyotik ekler', 1], ['Yalnız antibiyotik, tedaviyi ertele', 0], ['Dolgu yenileme', 0], ['Diş taşı temizliği', 0]],
      neden: 'Soğuğa yanıt yok (pulpa canlı değil), perküsyon hassasiyeti ve fluktuan şişlik var. Enfeksiyon kaynağı dişteki nekrotik pulpadır; kaynağı ortadan kaldırmadan yalnız antibiyotik yeterli olmaz.',
      kirmizi: 'Yutma ya da nefes almada zorluk, ağız açamama, gözü kapatan şişlik ve yüksek ateş acil yönlendirme gerektirir.',
      asistan: 'kanal'
    },
    {
      k: 'perio', ad: 'Fırçalarken kanayan diş eti', dis: 16, hasta: 'Hakan, 52 yaş, günde bir paket sigara', sikayet: 'Diş fırçalarken diş etim kanıyor, bazı dişlerim sallanıyor gibi.',
      soru: [['Ne zamandır?', 'Birkaç yıldır, giderek artıyor.'], ['Sigara?', 'Günde bir paket.'], ['Diyabet ya da başka hastalık?', 'Bilmiyorum, kontrol olmadım.'], ['Ağız kokusu?', 'Eşim söylüyor.']],
      test: [['Sondalama', 'Arka dişlerde 5–6 mm cepler, sondalamada kanama.', 'kotu'], ['Mobilite', '16 ve 26’da hafif hareketlilik.', 'orta'], ['Muayene', 'Diş eti kenarında yoğun diş taşı ve plak.', 'kotu'], ['Perküsyon', 'Belirgin hassasiyet yok.', 'ok']],
      rx: { tur: 'bitewing', bulgu: ['kemik-kaybi', 'tas'], d: 'Arka bölgede yatay kemik kaybı; ara yüzlerde diş taşı opasiteleri.' },
      tani: [['Periodontitis', 1], ['Gingivitis (yalnız diş eti iltihabı)', 0], ['Akut apikal apse', 0], ['Reversibl pulpit', 0]],
      tedavi: [['Ağız hijyeni eğitimi, sigara bırakma desteği, diş taşı temizliği ve kök yüzeyi düzleştirme; yeniden değerlendirme', 1], ['Bütün dişleri çekmek', 0], ['Yalnız gargara', 0], ['Kanal tedavisi', 0]],
      neden: 'Ataşman ve kemik kaybı (derin cepler, radyografide kemik kaybı) var: bu gingivitisten periodontitise geçildiğini gösterir. Sigara önemli risk faktörüdür; diyabet açısından da yönlendirme yapılır.',
      asistan: 'detertraj'
    },
    {
      k: 'fissur', ad: 'Yeni süren azı', dis: 36, hasta: 'Ece, 7 yaş, annesiyle', sikayet: 'Arkada yeni bir diş çıktı, annesi süt dişi mi diye soruyor.',
      soru: [['Ağrı?', 'Yok.'], ['Fırçalama?', 'Günde bir kez, arka dişlere ulaşamıyor.'], ['Şekerli içecek?', 'Okulda sık.'], ['Florürlü macun?', 'Bilmiyorum.']],
      test: [['Muayene', '36 ve 46 yeni sürmüş; derin, boyanmış ama kavitasyonsuz fissürler.', 'orta'], ['Plak', 'Fissürlerde plak birikimi.', 'orta'], ['Soğuk testi', 'Normal.', 'ok'], ['Perküsyon', 'Normal.', 'ok']],
      rx: { tur: 'bitewing', bulgu: [], d: 'Çürük görülmüyor; daimi molarların kökleri henüz tamamlanmamış.' },
      tani: [['Çürük riski yüksek, sağlam daimi molar', 1], ['Süt dişi', 0], ['Derin dentin çürüğü', 0], ['Mine hipoplazisi', 0]],
      tedavi: [['Fissür örtücü, florür uygulaması, fırçalama ve beslenme eğitimi', 1], ['Kompozit dolgu', 0], ['Çekim', 0], ['Hiçbir şey yapmamak', 0]],
      neden: 'Altı yaş dişi süt dişi değildir; ömür boyu kalacak. Derin fissürler ve yüksek risk varken, sürmeden kısa süre sonra fissür örtücü uygulamak çürüğü önlemenin en etkili yollarındandır.',
      asistan: 'muayene'
    },
    {
      k: 'travma', ad: 'Düşüp ön dişini kıran çocuk', dis: 11, hasta: 'Arda, 9 yaş', sikayet: 'Parkta düştü, ön dişinin ucu kırıldı. Kırık parça yanımızda.',
      soru: [['Ne zaman oldu?', 'Bir saat önce.'], ['Bayılma, kusma?', 'Hayır.'], ['Diş sallanıyor mu?', 'Hayır.'], ['Tetanoz aşısı?', 'Takvimine uygun.']],
      test: [['Muayene', 'İnsizal üçte birde mine-dentin kırığı; pulpa görünmüyor.', 'orta'], ['Soğuk testi', 'Yanıt var.', 'ok'], ['Perküsyon', 'Hafif hassas.', 'orta'], ['Mobilite', 'Yok.', 'ok']],
      rx: { tur: 'periapikal', bulgu: ['kirik', 'acik-apeks'], d: 'Kronda kırık hattı; kök ucu henüz kapanmamış (genç daimi diş). Kök kırığı izlenmiyor.' },
      tani: [['Komplike olmayan mine-dentin kırığı', 1], ['Komplike kron kırığı (pulpa açık)', 0], ['Avülsiyon', 0], ['Kök kırığı', 0]],
      tedavi: [['Kırık parçanın yapıştırılması ya da kompozit restorasyon; vitalite takibi', 1], ['Kanal tedavisi', 0], ['Çekim', 0], ['Hiçbir şey yapmamak', 0]],
      neden: 'Pulpa açılmamış ve canlı. Açık dentin kapatılarak pulpa korunur; travmalı dişlerde pulpa yanıtı haftalar ve aylar içinde yeniden kontrol edilir.',
      kirmizi: 'Avülse (yerinden tamamen çıkmış) daimi diş: kökten değil kronundan tutulur, kök ovulmaz; mümkünse hemen yerine konur ya da süt ya da tuzlu su içinde, bekletmeden hekime getirilir. Süt dişi yerine konmaz.',
      asistan: 'kompozit'
    },
    {
      k: 'perikoronit', ad: 'Yirmi yaş dişi ağrısı', dis: 38, hasta: 'Cansu, 21 yaş', sikayet: 'Sol en arkada diş etim şişti, ağzımı tam açamıyorum, yutkunurken acıyor.',
      soru: [['Ne zamandır?', 'Üç gündür.'], ['Ateş?', 'Hafif.'], ['Daha önce de oldu mu?', 'Birkaç ay önce de olmuştu.'], ['Nefes darlığı?', 'Hayır.']],
      test: [['Muayene', '38 kısmen sürmüş; üzerindeki diş eti kapağı (operkulum) kızarık ve ödemli.', 'kotu'], ['Ağız açıklığı', 'Kısıtlı (trismus).', 'kotu'], ['Palpasyon', 'Bölgede hassasiyet.', 'kotu'], ['Lenf bezi', 'Çene altında hassas lenf bezi.', 'orta']],
      rx: { tur: 'panoramik', bulgu: ['gomulu'], d: 'Sol alt üçüncü molar mezioanguler konumda, kısmen gömülü; kök ucu mandibular kanala yakın.' },
      tani: [['Perikoronit', 1], ['Akut apikal apse', 0], ['Alveolit', 0], ['Periodontitis', 0]],
      tedavi: [['Operkulum altı irrigasyon ve ağız hijyeni; sistemik bulgu varsa hekim antibiyotik ekler; iyileşince çekim değerlendirmesi', 1], ['Hemen dolgu', 0], ['Hiçbir şey yapmamak', 0], ['Kanal tedavisi', 0]],
      neden: 'Kısmen sürmüş dişin üstündeki diş eti kapağının altında artık ve bakteri birikir. Tekrarlayan perikoronit çekim gerekçelerindendir.',
      kirmizi: 'Yutma güçlüğünün artması, nefes darlığı ya da boyun şişliği yayılan enfeksiyonu düşündürür: acil yönlendirme.',
      asistan: 'cekim'
    },
    {
      k: 'ulser', ad: 'İyileşmeyen yara', dis: 0, hasta: 'Yusuf, 61 yaş, sigara ve alkol kullanıyor', sikayet: 'Dilimin yanında bir yara var, aylardır geçmedi. Ağrısı yok.',
      soru: [['Ne zamandır?', 'Üç ay kadar.'], ['Takma diş ya da kırık diş sürtüyor mu?', 'Hayır, o tarafta diş yok.'], ['Kilo kaybı?', 'Biraz.'], ['Sigara, alkol?', 'Kırk yıldır.']],
      test: [['Muayene', 'Dil yan kenarında kenarları kabarık, sert, kırmızı-beyaz alanlı ülser.', 'kotu'], ['Palpasyon', 'Lezyon tabanı sert (endüre).', 'kotu'], ['Lenf bezi', 'Aynı tarafta sert, ağrısız lenf bezi.', 'kotu'], ['Diş muayenesi', 'Sürtme yapacak keskin kenar yok.', 'ok']],
      rx: { tur: 'yok', bulgu: [], d: 'Bu vakada radyografi tanıyı koydurmaz.' },
      tani: [['Ağız kanseri şüphesi: biyopsi gerekir', 1], ['Aft', 0], ['Travmatik ülser', 0], ['Kandidiyazis', 0]],
      tedavi: [['Gecikmeden ağız-diş-çene cerrahisine yönlendirme ve biyopsi', 1], ['İki hafta gargara ile beklemek', 0], ['Antibiyotik', 0], ['Lazerle yakmak', 0]],
      neden: 'İki haftadan uzun süren, nedeni bulunamayan, sert tabanlı ülser; sigara-alkol öyküsü ve lenf bezi: kötü huylu olma olasılığı dışlanmadan beklenmez.',
      asistan: null
    }
  ];

  /* ---------------- prosedür animasyonları ---------------- */
  /* adımlar: dn-vaka.js'te kesit çizimine katman olarak işlenir (a = sahne anahtarı) */
  V.PROSEDUR = [
    { k: 'kompozit', ad: 'Kompozit dolgu (Sınıf II)', adim: [
      ['izolasyon', 'İzolasyon', 'Rubber dam ya da pamuk rulo ve aspiratörle bölge kurutulur; nem bağlanmayı bozar.'],
      ['kavite', 'Çürüğün uzaklaştırılması', 'Frezle giriş açılır, enfekte dentin temizlenir; sağlam diş dokusu korunur.'],
      ['matriks', 'Matriks ve kama', 'Eksik proksimal duvar matriks bandıyla oluşturulur, kama ile dişe sıkıştırılır.'],
      ['asit', 'Pürüzlendirme ve bond', 'Mine (sisteme göre dentin de) asitle pürüzlendirilir, yıkanır; bond sürülüp ışıkla sertleştirilir.'],
      ['tabaka', 'Tabaka tabaka kompozit', 'Kompozit yaklaşık 2 mm’lik tabakalarla yerleştirilir, her tabaka ayrı sertleştirilir: büzülme stresi azalır.'],
      ['cila', 'Bitirme, cila ve kapanış kontrolü', 'Fazlalık alınır, artikülasyon kağıdıyla yüksek nokta aranır, yüzey parlatılır.']] },
    { k: 'kanal', ad: 'Kök kanal tedavisi', adim: [
      ['anestezi', 'Anestezi ve rubber dam', 'Diş uyuşturulur ve rubber dam ile izole edilir.'],
      ['giris', 'Giriş kavitesi', 'Pulpa odasının tavanı kaldırılır, kanal ağızları bulunur.'],
      ['boy', 'Çalışma boyu', 'Apeks bulucu ve radyografiyle eğenin ilerleyeceği uzunluk belirlenir.'],
      ['sekil', 'Şekillendirme ve irrigasyon', 'Eğelerle kanal genişletilir; her eğe arasında sodyum hipoklorit ile yıkanır (organik dokuyu çözer).'],
      ['kurut', 'Kurutma', 'Kağıt konlarla kanal kurutulur.'],
      ['dolum', 'Kanal dolgusu', 'Gütaperka ve kanal patıyla kanal kök ucuna kadar sızdırmaz biçimde doldurulur.'],
      ['ust', 'Üst restorasyon', 'Kron kısmı sızdırmaz bir restorasyonla kapatılır; çoğu arka dişte kuron önerilir.']] },
    { k: 'cekim', ad: 'Diş çekimi', adim: [
      ['anestezi', 'Anestezi', 'Bölge uyuşturulur; uyuşukluk test edilir.'],
      ['ayir', 'Diş etinin ayrılması', 'Diş eti dişin boynundan nazikçe ayrılır.'],
      ['luks', 'Elevatörle gevşetme', 'Elevatör kök ile kemik arasına yerleştirilip döndürülür; periodontal ligament gerilir, diş gevşer.'],
      ['davye', 'Davye ile çıkarma', 'Davye kök yönünde ilerletilir; kontrollü bukkal-lingual hareketlerle (tek köklüde döndürerek) diş çıkarılır.'],
      ['soket', 'Soket kontrolü', 'Soket artıklardan temizlenir, kemik kenarları kontrol edilir.'],
      ['tampon', 'Gazlı bez ve talimatlar', 'Hasta gazlı bezi ısırır. İlk gün çalkalama, sigara, sıcak yiyecek ve pipetten kaçınması söylenir.']] },
    { k: 'implant', ad: 'İmplant', adim: [
      ['plan', 'Planlama', 'Kemik hacmi ve sinir/sinüs komşuluğu üç boyutlu görüntüleme ile değerlendirilir.'],
      ['flep', 'Kesi ve flep', 'Diş eti açılıp kemik görünür hale getirilir.'],
      ['oyuk', 'Yuva hazırlığı', 'Sıralı frezlerle, bol soğutma altında kemikte yuva açılır; kemik ısınırsa ölebilir.'],
      ['vida', 'İmplantın yerleştirilmesi', 'Titanyum implant yuvasına vidalanır.'],
      ['iyilesme', 'Kemikle kaynaşma', 'Aylar içinde kemik implant yüzeyine kaynaşır (osseointegrasyon).'],
      ['kron', 'Üst yapı', 'Dayanak takılır, ölçü alınır ve kron yapılır.']] }
  ];

  /* ---------------- radyoloji ---------------- */
  V.RADYO_FILM = [
    { k: 'bw1', tur: 'bitewing', ad: 'Bitewing · sağ arka', d: 'Komşu yüz çürükleri ve kret kemik seviyesi için.', bul: [['curuk', 'Ara yüz çürüğü', 'Proksimal yüzde mine-dentin sınırını geçen koyu üçgen gölge.'], ['tasma', 'Dolgu taşkınlığı', 'Dolgunun diş eti kenarından taşan parlak (opak) çıkıntısı: plak tutar.'], ['restorasyon', 'Restorasyon', 'Çok parlak, keskin sınırlı alan: metal ya da opak dolgu.']] },
    { k: 'pa1', tur: 'periapikal', ad: 'Periapikal · alt molar', d: 'Dişin tamamı ve kök ucu çevresi için.', bul: [['periapikal', 'Periapikal lezyon', 'Kök ucunda yuvarlak koyu (radyolüsent) alan, lamina dura kaybı.'], ['curuk', 'Derin çürük', 'Kronda pulpaya uzanan koyu alan.']] },
    { k: 'pa2', tur: 'periapikal', ad: 'Periapikal · kanal dolgulu diş', d: 'Kanal dolgusunun kalitesi.', bul: [['kanal', 'Kanal dolgusu', 'Kök boyunca parlak (opak) çizgi: gütaperka.'], ['kuron', 'Kuron', 'Kronu saran çok parlak metal-seramik.']] },
    { k: 'bw2', tur: 'bitewing', ad: 'Bitewing · kemik kaybı', d: 'Periodontal değerlendirme.', bul: [['kemik', 'Yatay kemik kaybı', 'Kemik tepesi mine-sement sınırından 2 mm’den çok aşağıda.'], ['tas', 'Diş taşı', 'Kök yüzeyinde küçük düzensiz opak çıkıntılar.']] },
    { k: 'pan1', tur: 'panoramik', ad: 'Panoramik · gömülü yirmilik', d: 'İki çene ve bütün dişler tek filmde.', bul: [['gomulu', 'Gömülü üçüncü molar', 'Sol altta yatık konumda, sürmemiş diş.'], ['eksik', 'Eksik diş', 'Sağ altta diş boşluğu.'], ['kanal', 'Mandibular kanal', 'Kök uçlarının altından geçen iki ince opak çizgi arasındaki koyu bant.']] }
  ];
  V.OPAK = [
    ['Mine', 'opak'], ['Amalgam / metal dolgu', 'opak'], ['Gütaperka', 'opak'], ['Kuron (metal)', 'opak'], ['Kortikal kemik', 'opak'],
    ['Pulpa odası', 'lusent'], ['Çürük', 'lusent'], ['Periapikal apse', 'lusent'], ['Periodontal ligament aralığı', 'lusent'], ['Hava / yumuşak doku', 'lusent']
  ];
  V.TEKNIK = [
    { k: 'paralel', ad: 'Paralel teknik', d: 'Film/sensör dişin uzun eksenine paralel yerleştirilir, X ışını hem dişe hem filme dik gelir. Tutucu kullanılır; boyut bozulması en azdır, tercih edilen yöntemdir.' },
    { k: 'aciortay', ad: 'Açıortay tekniği', d: 'Film dişe yakın açılı durur; ışın, diş uzun ekseni ile film arasındaki açının açıortayına dik verilir. Tutucu koyulamayan durumlarda kullanılır; hata payı daha yüksektir.' }
  ];
  V.RX_HATA = [
    { k: 'uzama', ad: 'Uzama (elongasyon)', neden: 'Dikey açı yetersiz', d: 'Diş olduğundan uzun görünür.' },
    { k: 'kisalma', ad: 'Kısalma (foreshortening)', neden: 'Dikey açı fazla', d: 'Diş olduğundan kısa görünür.' },
    { k: 'ust', ad: 'Örtüşme (overlap)', neden: 'Yatay açı hatalı', d: 'Komşu dişlerin temas noktaları üst üste biner; ara yüz çürüğü okunamaz.' },
    { k: 'kesik', ad: 'Kon kesiği (cone cut)', neden: 'Işın filmin ortasına yönelmemiş', d: 'Görüntünün bir bölümü beyaz, yuvarlak kenarla kesik çıkar.' }
  ];
  V.RADYASYON = [
    'ALARA: radyasyon dozu "makul olarak ulaşılabilecek en düşük" düzeyde tutulur; her çekim gerekçeli olmalıdır.',
    'Çekimi yapan kişi en az 2 metre uzakta ya da koruyucu bariyerin arkasında durur; hastanın filmini tutmaz.',
    'Kurşun önlük ve tiroid koruyucu kurumun protokolüne göre kullanılır.',
    'Sensör ve tutucular hastalar arasında bariyer kılıfla korunur ve kılıf her hastada değiştirilir.'
  ];

  /* ---------------- DUS soru bankası (Acadex özgün) ---------------- */
  V.DERS = {
    anat: { ad: 'Anatomi', g: 'temel' }, hist: { ad: 'Histoloji ve Embriyoloji', g: 'temel' }, fiz: { ad: 'Fizyoloji', g: 'temel' }, biyok: { ad: 'Biyokimya', g: 'temel' },
    mikro: { ad: 'Mikrobiyoloji', g: 'temel' }, pato: { ad: 'Patoloji', g: 'temel' }, farma: { ad: 'Farmakoloji', g: 'temel' }, gen: { ad: 'Biyoloji ve Genetik', g: 'temel' },
    protez: { ad: 'Protetik Diş Tedavisi', g: 'klinik' }, resto: { ad: 'Restoratif Diş Tedavisi', g: 'klinik' }, endo: { ad: 'Endodonti', g: 'klinik' }, perio: { ad: 'Periodontoloji', g: 'klinik' },
    orto: { ad: 'Ortodonti', g: 'klinik' }, pedo: { ad: 'Çocuk Diş Hekimliği', g: 'klinik' }, cer: { ad: 'Ağız, Diş ve Çene Cerrahisi', g: 'klinik' }, radyo: { ad: 'Ağız, Diş ve Çene Radyolojisi', g: 'klinik' },
    asist: { ad: 'Asistan ve klinik yardımcılığı', g: 'asistan' }
  };
  /* [ders, soru, şıklar, doğru indeks, açıklama] */
  V.SORU = [
    ['anat', 'Alt çene molar dişlerinin anestezisinde hedeflenen sinir mandibulaya hangi delikten girer?', ['Foramen mentale', 'Foramen mandibulae', 'Foramen ovale', 'Foramen rotundum', 'Foramen incisivum'], 1, 'N. alveolaris inferior foramen mandibulae’dan kanala girer; inferior alveolar sinir bloğu bu nedenle ramusun iç yüzüne yapılır.'],
    ['anat', 'Ağız açılmasında ve mandibulanın öne itilmesinde başlıca rol oynayan çiğneme kası hangisidir?', ['M. masseter', 'M. temporalis', 'M. pterygoideus medialis', 'M. pterygoideus lateralis', 'M. buccinator'], 3, 'Lateral pterygoid kondili öne çeker; ağız açılmasının başlangıcında ve protrüzyonda etkindir. Öteki üç çiğneme kası ağzı kapatır.'],
    ['anat', 'Parotis bezinin kanalı ağız boşluğuna nerede açılır?', ['Dil altı karunkulada', 'Üst ikinci molar hizasında yanak mukozasında', 'Alt kesicilerin lingualinde', 'Sert damakta', 'Plica fimbriata üzerinde'], 1, 'Parotis kanalı (Stensen) üst ikinci molar karşısındaki papillada açılır. Submandibular kanal dil altı karunkulada açılır.'],
    ['hist', 'Mineyi oluşturan hücre hangisidir?', ['Odontoblast', 'Sementoblast', 'Ameloblast', 'Fibroblast', 'Osteoblast'], 2, 'Mine ameloblastlarca yapılır; diş sürdükten sonra ameloblast kalmaz, mine kendini yenileyemez.'],
    ['hist', 'Hertwig epitel kök kını öncelikle hangi yapının biçimlenmesini yönlendirir?', ['Mine', 'Kron', 'Kök', 'Pulpa taşı', 'Diş eti'], 2, 'Hertwig kını, kökün sayısını ve biçimini belirleyen epitel yapıdır; kök dentininin oluşumunu başlatır.'],
    ['hist', 'Dentin tübüllerinin içinde hangi hücrenin uzantısı bulunur?', ['Ameloblast', 'Odontoblast', 'Sementosit', 'Osteosit', 'Fibroblast'], 1, 'Odontoblastların uzantıları (Tomes lifleri) tübüller içinde uzanır; hücre gövdeleri pulpanın çevresindedir.'],
    ['fiz', 'Tükürüğün tamponlama kapasitesinde en önemli sistem hangisidir?', ['Fosfat', 'Bikarbonat', 'Protein', 'Amonyak', 'Hemoglobin'], 1, 'Özellikle uyarılmış tükürükte bikarbonat en önemli tampondur; çürükte asidin nötralize edilmesine yardım eder.'],
    ['fiz', 'Dentin hassasiyetini en iyi açıklayan teori hangisidir?', ['Doğrudan sinir uyarımı', 'Hidrodinamik teori', 'Odontoblast iletim teorisi', 'Kapı kontrol teorisi', 'Kimyasal teori'], 1, 'Uyaran tübüllerdeki sıvıyı hareket ettirir, pulpadaki sinir uçları bu hareketle uyarılır (Brännström).'],
    ['fiz', 'Bol ve sulu tükürük salgısına en çok hangi uyarı yol açar?', ['Sempatik', 'Parasempatik', 'Somatik motor', 'Hormonal (aldosteron)', 'Ağrı'], 1, 'Parasempatik uyarı bol ve sulu, sempatik uyarı az ve proteinden zengin tükürük salgılatır.'],
    ['biyok', 'Minenin temel mineral kristali hangisidir?', ['Florapatit', 'Kalsiyum karbonat', 'Hidroksiapatit', 'Kalsiyum oksalat', 'Brushit'], 2, 'Mine başlıca hidroksiapatitten oluşur; florür kristale girerek daha dirençli florapatite yaklaştırır.'],
    ['biyok', 'Çürük bakterilerinin sükrozdan glukoziltransferaz ile ürettiği yapışkan polisakkarit hangisidir?', ['Glikojen', 'Glukan', 'Kitin', 'Selüloz', 'Heparin'], 1, 'Glukanlar plağın dişe tutunmasını ve kalınlaşmasını sağlar; sükroz bu nedenle en çürük yapıcı şekerdir.'],
    ['biyok', 'Kollajen sentezinde prolinin hidroksillenmesi için hangi vitamin gerekir?', ['A', 'B12', 'C', 'D', 'K'], 2, 'C vitamini eksikliğinde (skorbüt) kollajen zayıflar; diş eti kanaması ve şişliği tipik bulgudur.'],
    ['mikro', 'Diş çürüğünün başlamasıyla en çok ilişkilendirilen bakteri hangisidir?', ['Streptococcus mutans', 'Porphyromonas gingivalis', 'Aggregatibacter actinomycetemcomitans', 'Candida albicans', 'Treponema denticola'], 0, 'S. mutans asit üretir, aside dayanıklıdır ve glukan yapar. Laktobasiller daha çok çürüğün ilerlemesinde rol alır.'],
    ['mikro', 'Periodontitiste "kırmızı kompleks" içinde yer alan bakteri hangisidir?', ['Streptococcus sanguinis', 'Actinomyces naeslundii', 'Porphyromonas gingivalis', 'Veillonella parvula', 'Lactobacillus casei'], 2, 'Kırmızı kompleks: P. gingivalis, Tannerella forsythia ve Treponema denticola.'],
    ['mikro', 'Buhar sterilizasyonunun biyolojik izlenmesinde hangi mikroorganizmanın sporları kullanılır?', ['Bacillus atrophaeus', 'Geobacillus stearothermophilus', 'Clostridium tetani', 'Escherichia coli', 'Staphylococcus aureus'], 1, 'G. stearothermophilus buhar ısısına en dirençli sporlardandır. B. atrophaeus kuru ısı ve etilen oksit için kullanılır.'],
    ['pato', 'Silinerek kaldırılamayan ve başka bir hastalık olarak tanımlanamayan beyaz plak nedir?', ['Lökoplaki', 'Psödomembranöz kandidiyazis', 'Linea alba', 'Sürtünme keratozu', 'Lökoödem'], 0, 'Lökoplaki potansiyel malign bir bozukluktur; tanı dışlamayla konur ve biyopsiyle değerlendirilir. Kandidiyazis plağı silinebilir.'],
    ['pato', 'Çenelerde en sık görülen odontojenik kist hangisidir?', ['Dentigeröz kist', 'Radiküler kist', 'Odontojenik keratokist', 'Nazopalatin kist', 'Lateral periodontal kist'], 1, 'Radiküler (periapikal) kist canlılığını yitirmiş dişin kök ucunda gelişir ve en sık odontojenik kisttir. Nazopalatin kist odontojenik değildir.'],
    ['pato', 'Dentigeröz kist hangi yapıyla ilişkilidir?', ['Canlı dişin kök ucu', 'Gömülü dişin kronu', 'Diş eti oluğu', 'Maksiller sinüs tabanı', 'Mandibular kanal'], 1, 'Dentigeröz kist sürmemiş dişin kronunu sarar ve mine-sement sınırına tutunur.'],
    ['farma', 'Lokal anestezikler etkilerini hangi mekanizmayla gösterir?', ['Potasyum kanallarını açarak', 'Voltaja duyarlı sodyum kanallarını bloke ederek', 'Kalsiyum kanallarını açarak', 'GABA-A reseptörünü uyararak', 'NMDA reseptörünü bloke ederek'], 1, 'Sodyum girişini engelleyerek aksiyon potansiyelinin oluşmasını ve iletilmesini durdururlar.'],
    ['farma', 'Aşağıdakilerden hangisi amid grubu bir lokal anesteziktir?', ['Prokain', 'Benzokain', 'Tetrakain', 'Artikain', 'Kokain'], 3, 'Artikain yapısında ester grubu da taşısa amid lokal anestezik olarak sınıflanır. Öteki seçenekler ester grubudur.'],
    ['farma', 'Vazokonstriktörlü lokal anesteziğin damar içine verilmesini önlemek için enjeksiyon sırasında ne yapılır?', ['Hızlı enjeksiyon', 'Aspirasyon', 'Isıtma', 'Seyreltme', 'İğneyi bükme'], 1, 'Aspirasyonda kartuşa kan gelirse iğne ucu damardadır; konum değiştirilir. Enjeksiyon yavaş yapılır.'],
    ['gen', 'Amelogenezis imperfekta hangi dokunun kalıtsal gelişim bozukluğudur?', ['Dentin', 'Mine', 'Sement', 'Pulpa', 'Alveol kemiği'], 1, 'Mine yapısının, mineralizasyonunun ya da olgunlaşmasının kalıtsal bozukluğudur.'],
    ['gen', 'Dentinogenezis imperfekta en sık hangi sistemik hastalıkla birlikte görülebilir?', ['Ektodermal displazi', 'Down sendromu', 'Osteogenezis imperfekta', 'Kleidokranial displazi', 'Gardner sendromu'], 2, 'Tip I dentinogenezis imperfekta osteogenezis imperfektanın bir parçasıdır; dişler opalesan ve kehribar renklidir.'],
    ['gen', 'Hipohidrotik ektodermal displazide en tipik dental bulgu hangisidir?', ['Makrodonti', 'Çok sayıda diş eksikliği ve konik dişler', 'Taurodontizm olmaksızın hiperdonti', 'Mine hipermineralizasyonu', 'Gecikmiş kök rezorpsiyonu'], 1, 'Hipodonti/oligodonti ve konik kesiciler tipiktir; ter bezi ve kıl anomalileri eşlik eder.'],
    ['protez', 'Aljinatın sertleşme tepkimesini geciktiren bileşen hangisidir?', ['Kalsiyum sülfat', 'Sodyum fosfat', 'Diatome toprağı', 'Potasyum aljinat', 'Çinko oksit'], 1, 'Sodyum fosfat kalsiyumla önce tepkimeye girerek çalışma süresi kazandırır; kalsiyum sülfat tepkimeyi başlatan bileşendir.'],
    ['protez', 'Lateks eldivenle temas ettiğinde polimerizasyonu bozulabilen ölçü maddesi hangisidir?', ['Aljinat', 'Polieter', 'Kondenzasyon silikon', 'Adisyon (A-tipi) silikon', 'Çinko oksit öjenol pat'], 3, 'Lateksteki kükürtlü bileşikler platin katalizörü etkisizleştirir; A-silikonla vinil ya da nitril eldiven kullanılır.'],
    ['protez', 'Kennedy sınıflamasında iki taraflı, arkasında diş bulunmayan (serbest sonlu) boşluk hangi sınıftır?', ['Sınıf I', 'Sınıf II', 'Sınıf III', 'Sınıf IV', 'Sınıf V'], 0, 'Sınıf I iki taraflı serbest sonlu, Sınıf II tek taraflı serbest sonlu, Sınıf III diş destekli, Sınıf IV orta hattı geçen ön boşluktur.'],
    ['resto', 'Black sınıflamasında kesici dişin proksimal yüzünde, insizal açıyı içermeyen kavite hangi sınıftır?', ['Sınıf I', 'Sınıf II', 'Sınıf III', 'Sınıf IV', 'Sınıf V'], 2, 'İnsizal açı da dahilse Sınıf IV olur.'],
    ['resto', 'Kompozit rezinlerde polimerizasyon büzülme stresini azaltmak için hangisi önerilir?', ['Tek seferde kalın dolgu', 'Yaklaşık 2 mm’lik tabakalarla yerleştirme', 'Işık süresini kısaltma', 'Bondu atlamak', 'Kaviteyi nemli bırakmak'], 1, 'Tabakalama her katmanın tam sertleşmesini sağlar ve büzülme kuvvetlerini azaltır.'],
    ['resto', 'Asitle pürüzlendir-yıka sisteminde mineye genellikle hangi asit uygulanır?', ['%10 poliakrilik asit', '%30–40 (çoğunlukla %37) fosforik asit', '%5 hidroflorik asit', '%17 EDTA', '%2 klorheksidin'], 1, 'Poliakrilik asit cam iyonomer öncesi yüzey hazırlığında, hidroflorik asit seramik yüzeylerde kullanılır.'],
    ['endo', 'Kök kanal irrigasyonunda organik dokuyu çözebilen solüsyon hangisidir?', ['Serum fizyolojik', 'Sodyum hipoklorit', 'EDTA', 'Klorheksidin', 'Alkol'], 1, 'Sodyum hipoklorit hem antibakteriyel hem doku çözücüdür. EDTA inorganik artık tabakayı kaldırır; klorheksidin doku çözmez.'],
    ['endo', 'Kendiliğinden başlayan, gece artan ve soğuk uyaran kalktıktan sonra uzun süren ağrı en çok hangi tanıyı düşündürür?', ['Reversibl pulpit', 'Semptomatik irreversibl pulpit', 'Dentin hassasiyeti', 'Kronik apikal periodontitis', 'Normal pulpa'], 1, 'Reversibl pulpitte ağrı yalnız uyaranla gelir ve hemen geçer.'],
    ['endo', 'Elektronik apeks bulucu esas olarak neyin belirlenmesine yardımcı olur?', ['Pulpa canlılığı', 'Çalışma boyu', 'Kanal eğriliği', 'Kök kırığı', 'Periapikal lezyon boyutu'], 1, 'Kök ucuna (apikal daralma) uzaklığı göstererek eğelerin çalışma boyunun belirlenmesini sağlar; radyografiyle birlikte kullanılır.'],
    ['perio', 'Sağlıklı bir diş eti oluğunun klinik sondalama derinliği genellikle ne kadardır?', ['0 mm', '1–3 mm', '4–5 mm', '6–7 mm', '8 mm üstü'], 1, '4 mm ve üstü cepler periodontal hastalık lehine değerlendirilir.'],
    ['perio', '2017 sınıflamasında periodontitisin evresini belirleyen başlıca ölçüt hangisidir?', ['Plak indeksi', 'Klinik ataşman ve kemik kaybının şiddeti ile tedavinin karmaşıklığı', 'Yaş', 'Kanama indeksi', 'Cep sayısı tek başına'], 1, 'Evre şiddet ve karmaşıklığı; derece ise ilerleme hızını ve risk faktörlerini (sigara, diyabet) yansıtır.'],
    ['perio', 'Gracey küretlerini üniversal küretlerden ayıran özellik hangisidir?', ['İki kesici kenarlı olması', 'Alana özgü olması ve tek kesici kenar taşıması', 'Yalnız diş eti üstünde kullanılması', 'Ucunun sivri olması', 'Döner alet olması'], 1, 'Gracey küretleri bölgeye özgüdür; bıçak gövdeye açılı durur ve yalnız bir kenarı keser.'],
    ['orto', 'Angle Sınıf II kapanışta üst birinci molarin meziobukkal tüberkülü, alt birinci molarin bukkal oluğuna göre nerededir?', ['Tam oluğun üzerinde', 'Oluğun mezialinde (önünde)', 'Oluğun distalinde (arkasında)', 'Alt ikinci molarin üzerinde', 'Belirlenemez'], 1, 'Sınıf I’de tüberkül oluğun üzerine oturur. Sınıf II’de alt molar daha geride kaldığı için tüberkül oluğun önüne düşer.'],
    ['orto', 'Kesici dişler arasındaki yatay örtüşmeye ne ad verilir?', ['Overbite', 'Overjet', 'Çapraz kapanış', 'Açık kapanış', 'Diastema'], 1, 'Overjet yatay, overbite dikey örtüşmedir.'],
    ['orto', 'Hareketli ortodontik apareylerde molarlarda en sık kullanılan klasik tutucu kroşe hangisidir?', ['Adams kroşesi', 'C kroşe', 'Top kroşe', 'Labial ark', 'Pinpon kroşe'], 0, 'Adams kroşesi molarların meziobukkal ve distobukkal ara bölgelerinden tutunur.'],
    ['pedo', 'Süt dişlenmede ağızda genellikle ilk görülen diş hangisidir?', ['Üst santral kesici', 'Alt santral kesici', 'Alt birinci molar', 'Üst kanin', 'Alt ikinci molar'], 1, 'Alt süt santral kesiciler yaklaşık 6–10. aylarda sürer.'],
    ['pedo', 'Yerinden tamamen çıkmış (avülse) daimi diş kliniğe getirilirken hangi ortam uygundur?', ['Musluk suyu', 'Süt', 'Kuru peçete', 'Alkol', 'Gazlı içecek'], 1, 'Süt, tuzlu su ya da hastanın tükürüğü kök yüzeyindeki hücreleri bir süre korur. Kuru bekletme ve musluk suyu hücreleri öldürür.'],
    ['pedo', 'Daimi birinci molara fissür örtücü uygulamak için en uygun dönem hangisidir?', ['Dişin sürmesinden kısa süre sonra', '15 yaşından sonra', 'Çürük kavitasyon yaptıktan sonra', 'Süt dişi düştükten hemen önce', 'Hiçbir zaman'], 0, 'Fissürler en savunmasız oldukları sürmeden sonraki dönemde örtülür; birinci molarlar için bu çoğunlukla 6–7 yaştır.'],
    ['cer', 'Alt üçüncü molar çekiminden 2–4 gün sonra başlayan şiddetli ağrı ve pıhtısı kaybolmuş, boş görünen soket neyi düşündürür?', ['Alveolit (kuru soket)', 'Oroantral fistül', 'Mandibula kırığı', 'Hematom', 'Trismus'], 0, 'Pıhtının erken çözülmesiyle oluşur; sigara riski artırır. Tedavi soket irrigasyonu ve ağrı yönetimidir.'],
    ['cer', 'Üst molar çekiminden sonra hastanın burnundan su gelmesi hangi komplikasyonu düşündürür?', ['Alveolit', 'Oroantral iletişim', 'Sinir hasarı', 'Trismus', 'Hematom'], 1, 'Üst molar kökleri sinüs tabanına yakın olabilir; hasta burnunu sümkürmemesi konusunda uyarılır ve hekim kapatma yöntemini belirler.'],
    ['cer', 'Diş çekiminden sonra ilk 24 saat için hastaya verilen önerilerden hangisi doğrudur?', ['Sık ve güçlü ağız çalkalaması', 'Pipetle içmek', 'Güçlü çalkalamadan ve sigaradan kaçınmak', 'Sıcak kompres', 'Bölgeyi diliyle yoklamak'], 2, 'Amaç pıhtının yerinde kalmasıdır; emme ve çalkalama pıhtıyı yerinden oynatabilir.'],
    ['radyo', 'Periapikal radyografide dişin olduğundan uzun görünmesinin nedeni hangisidir?', ['Fazla dikey açı', 'Yetersiz dikey açı', 'Hatalı yatay açı', 'Uzun pozlama', 'Film ters yerleşimi'], 1, 'Fazla dikey açı kısalmaya, yatay açı hatası örtüşmeye yol açar.'],
    ['radyo', 'Arka dişlerde ara yüz çürüklerini ve kret kemik seviyesini izlemek için en uygun intraoral radyografi hangisidir?', ['Periapikal', 'Bitewing', 'Okluzal', 'Panoramik', 'Sefalometrik'], 1, 'Bitewing (kanatlı ısırma) iki çenenin kronlarını ve kret tepesini aynı filmde gösterir.'],
    ['radyo', 'Radyografide en opak (parlak) görünen doğal diş dokusu hangisidir?', ['Dentin', 'Sement', 'Mine', 'Pulpa', 'Periodontal ligament'], 2, 'Mineral oranı en yüksek doku mine olduğu için en radyoopak doğal dokudur.'],
    ['asist', 'Spaulding sınıflamasına göre yumuşak dokuya ya da kemiğe giren cerrahi aletler hangi gruptadır?', ['Kritik olmayan', 'Yarı kritik', 'Kritik', 'Tek kullanımlık', 'Düşük riskli'], 2, 'Kritik aletler sterilize edilmelidir.'],
    ['asist', 'Buhar sterilizasyonunun biyolojik testi kurumların çoğunda en az ne sıklıkla yapılır?', ['Her döngüde', 'Haftada bir', 'Ayda bir', 'Yılda bir', 'Hiç gerekmez'], 1, 'Mekanik izleme her döngüde, kimyasal indikatör her pakette, biyolojik test en az haftalık yapılır (kurum protokolü esastır).'],
    ['asist', 'Otoklavdan ıslak çıkan bir paket için doğru yaklaşım hangisidir?', ['Kurutup kullanmak', 'Steril sayılmaz; yeniden işlenir', 'Hemen kullanmak', 'Dezenfektanla silmek', 'Ertesi güne bırakmak'], 1, 'Nem mikroorganizmaların paket dokusundan geçmesine izin verir; ıslak paket kontamine kabul edilir.'],
    ['asist', 'Sağ elini kullanan hekimle dört el tekniğinde asistan bölgesi saat kaçtır (hasta başı saat 12)?', ['7–12', '12–2', '2–4', '4–7', '8–10'], 2, 'Operatör 7–12, statik bölge 12–2, asistan 2–4, transfer bölgesi 4–7 arasıdır.'],
    ['asist', 'FDI sisteminde 36 numaralı diş hangisidir?', ['Üst sağ birinci molar', 'Alt sol birinci molar', 'Alt sağ birinci molar', 'Üst sol kanin', 'Alt sol süt ikinci molar'], 1, 'İlk rakam çeyreği (3 = alt sol), ikinci rakam dişi (6 = birinci molar) gösterir.'],
    ['asist', 'FDI sisteminde 55 numaralı diş hangisidir?', ['Üst sağ süt ikinci molar', 'Üst sol süt ikinci molar', 'Alt sağ ikinci premolar', 'Üst sağ ikinci premolar', 'Alt sol süt kanin'], 0, 'Süt dişlerinde çeyrekler 5–8’dir: 5 üst sağ; 5. diş süt ikinci molardır.'],
    ['asist', 'Aljinat karıştırılırken ılık su kullanılırsa ne olur?', ['Sertleşme yavaşlar', 'Sertleşme hızlanır', 'Değişiklik olmaz', 'Ölçü daha dayanıklı olur', 'Madde hiç sertleşmez'], 1, 'Sıcaklık arttıkça tepkime hızlanır, çalışma süresi kısalır; yavaşlatmak için soğuk su kullanılır.'],
    ['asist', 'Elle karıştırılan cam iyonomer ne zaman uygulanmalıdır?', ['Yüzey matlaştığında', 'Yüzey parlakken', 'Tamamen sertleşince', 'Beş dakika bekledikten sonra', 'Fark etmez'], 1, 'Parlaklık dişe bağlanacak serbest asit gruplarının hâlâ var olduğunu gösterir.'],
    ['asist', 'Lokal anestezi enjeksiyonundan sonra iğnenin kapağı nasıl kapatılır?', ['İki elle', 'Tek elle (kepçe) tekniğiyle ya da kapak tutucuyla', 'Kapatılmaz, tepsiye bırakılır', 'İğne bükülerek', 'Asistana uzatılarak'], 1, 'İki elle kapatmak iğne batması kazalarının başlıca nedenidir.'],
    ['asist', 'Kullanılmış karpül iğnesi ve bistüri ucu nereye atılır?', ['Evsel atık', 'Tıbbi atık torbası', 'Delinmeye dirençli kesici-delici atık kutusu', 'Lavabo', 'Geri dönüşüm'], 2, 'Kutu dörtte üçü dolunca kapatılır.'],
    ['asist', 'Ağızdan çıkarılan aljinat ölçü laboratuvara gönderilmeden önce ne yapılır?', ['Hiçbir şey', 'Akan suda yıkanır ve dezenfekte edilir', 'Kurusun diye güneşe bırakılır', 'Alkolle yakılır', 'Otoklava konur'], 1, 'Ölçü tükürük ve kanla kirlenmiştir; yıkanır, ürüne uygun dezenfektanla işlenir ve kurumaması için nemli ortamda taşınır.'],
    ['asist', 'Röntgen çekimi sırasında çekimi yapan kişi nerede durmalıdır?', ['Hastanın yanında filmi tutarak', 'En az 2 m uzakta ya da koruyucu bariyerin arkasında', 'Tüpün hemen arkasında', 'Hastanın önünde', 'Fark etmez'], 1, 'Film tutulması gerekiyorsa tutucu kullanılır ya da hastanın yakını korunarak tutar; çalışan tutmaz.'],
    ['asist', 'Bowie-Dick testi neyi kontrol eder?', ['Paketin son kullanma tarihini', 'Ön vakumlu otoklavda havanın çıkarılıp buharın paketin içine girmesini', 'Aletin keskinliğini', 'Su kalitesini', 'Eldiven bütünlüğünü'], 1, 'Genellikle günün ilk döngüsünden önce, boş hazneyle yapılır.']
  ];

  /* ---------------- kütüphane: yalnız ücretsiz / açık lisanslı kaynaklar ---------------- */
  V.KITAP = [
    { k: 'ducep', ad: 'Mezuniyet Öncesi Diş Hekimliği Ulusal Çekirdek Eğitim Programı (DUÇEP-2024)', kim: 'Diş Hekimliği Dekanları Konseyi', dil: 'TR', lisans: 'Ücretsiz yayın', raf: 'ulusal', renk: '#2FA39A', ne: 'Türkiye’deki bütün diş hekimliği fakültelerinin asgari müfredatı: belirti-bulgu listesi, çekirdek hastalıklar, mesleki uygulamalar ve öğrenme düzeyleri. Lab’ın iskeleti budur.', url: 'https://agizvedismerkezi.omu.edu.tr/ar/kalite/egitimde-kalite/ducep-2024/DU%C3%87EP%202024.pdf', not: 'Bir fakültenin sitesinde barındırılan kopya.' },
    { k: 'etik', ad: 'Türk Dişhekimleri Birliği Dişhekimliği Meslek Etiği Kuralları', kim: 'Türk Dişhekimleri Birliği', dil: 'TR', lisans: 'Ücretsiz yayın', raf: 'ulusal', renk: '#C8553D', ne: 'Hekimin hastaya, mesleğe ve topluma karşı sorumlulukları. Asistan için de gizlilik ve iletişim kuralları.', url: 'https://tdb.org.tr/tdb/v2/yayinlar/Mevzuat_Dizisi/mevzuatdizisi_7.pdf' },
    { k: 'terim', ad: 'Diş Hekimliğinde Kullanılan Tanımlar, Terimler ve Açıklamaları', kim: 'Serdar Sütcü · Kapadokya Üniversitesi Yayınları (2022)', dil: 'TR', lisans: 'CC BY-NC-SA 4.0', raf: 'ulusal', renk: '#7A5BB0', ne: 'A’dan Z’ye diş hekimliği terimleri sözlüğü. Asistan ve birinci sınıf için terminoloji başucu kitabı.', url: 'https://doi.org/10.35250/kun/9786054448210' },
    { k: 'sks', ad: 'Sağlıkta Kalite Standartları · Ağız ve Diş Sağlığı Hizmetleri (Sürüm 4.0)', kim: 'T.C. Sağlık Bakanlığı (2023)', dil: 'TR', lisans: 'Ücretsiz yayın', raf: 'ulusal', renk: '#3B6FB6', ne: 'Kliniklerde enfeksiyon kontrolü, sterilizasyon, hasta güvenliği ve kayıt standartları. Asistan istasyonunun mevzuat arka planı.', url: 'https://agizvedismerkezi.omu.edu.tr/tr/kalite/saglikta-kalite/adsh-rehberi/SKS-ADSH%20S4.pdf', not: 'Bir fakültenin sitesinde barındırılan kopya.' },
    { k: 'csgb', ad: 'Diş Klinik ve Muayenehanelerinde Risk Değerlendirmesi Kontrol Listesi', kim: 'T.C. Çalışma ve Sosyal Güvenlik Bakanlığı', dil: 'TR', lisans: 'Ücretsiz yayın (ticari kullanılamaz)', raf: 'ulusal', renk: '#B8862E', ne: 'İş sağlığı ve güvenliği: kesici-delici yaralanma, radyasyon, kimyasallar, ergonomi. Asistan için çalışma güvenliği listesi.', url: 'https://csgb.gov.tr/Media/lwdbsfgr/disklinikriskdegerlendirmesirehberi.pdf' },
    { k: 'dentanat', ad: 'Dental Anatomy', kim: 'Ed. Bağdagül Helvacıoğlu Kıvanç · IntechOpen (2018)', dil: 'EN', lisans: 'Açık erişim (CC BY)', raf: 'acik', renk: '#1F7A6B', ne: 'Diş anatomisi ve morfolojisi üzerine bölümler; editörü Türk bir öğretim üyesi.', url: 'https://hdl.handle.net/20.500.12854/66932' },
    { k: 'humanteeth', ad: 'Human Teeth: Key Skills and Clinical Illustrations', kim: 'IntechOpen (2020)', dil: 'EN', lisans: 'CC BY 3.0', raf: 'acik', renk: '#2D5F8B', ne: 'Diş adlandırma ve numaralama sistemleri, morfoloji, diş gelişiminin evreleri; klinik çizimler.', url: 'https://hdl.handle.net/20.500.12854/67207' },
    { k: 'histembr', ad: 'Histology and Embryology for Dental Hygiene', kim: 'L. Sheldahl, R. A. Yapp · Open Oregon (2020)', dil: 'EN', lisans: 'CC BY-NC-SA 4.0', raf: 'acik', renk: '#A1446B', ne: 'Diş dokularının gelişimi ve histolojisi; hareketli görsellerle anlatım.', url: 'https://openoregon.pressbooks.pub/histologyandembryology/' },
    { k: 'oralent', ad: 'Comparative Oral + ENT Biology', kim: 'Marcos Gridi-Papp · University of the Pacific', dil: 'EN', lisans: 'CC BY 4.0', raf: 'acik', renk: '#4E7A3A', ne: 'Ağız, kulak-burun-boğaz yapılarını evrimsel bağlamda anlatan, Wikimedia görselleriyle zengin ders kitabı.', url: 'https://scholarlycommons.pacific.edu/open-textbooks/4' },
    { k: 'oralfacial', ad: 'Oral Facial Anatomy Online', kim: 'S. Henderson · Confederation College / eCampusOntario (2024)', dil: 'EN', lisans: 'CC BY-NC-ND 4.0', raf: 'acik', renk: '#8B5A2B', ne: 'Ağız embriyolojisi, histolojisi, baş-boyun anatomisi; dental yardımcı programları için modüler kitap.', url: 'https://ecampusontario.pressbooks.pub/oralfacialonline/' },
    { k: 'crse', ad: 'Cariology, Restorative Sciences and Endodontics (CRSE) Materials', kim: 'S. Bayne · Open.Michigan', dil: 'EN', lisans: 'Açık eğitim kaynağı', raf: 'acik', renk: '#C97B2A', ne: 'Restoratif materyaller ve kariyoloji ders sunumları.', url: 'https://open.umich.edu/find/open-educational-resources/dentistry/cariology-restorative-sciences-endodontics-crse-materials' },
    { k: 'who', ad: 'Oral Health Surveys: Basic Methods (5th ed.)', kim: 'Dünya Sağlık Örgütü (2013)', dil: 'EN', lisans: 'Ücretsiz yayın', raf: 'acik', renk: '#2877B8', ne: 'Toplum ağız sağlığı taramalarında çürük, periodontal durum ve lezyonların standart ölçümü; değerlendirme formları.', url: 'https://www.who.int/publications/i/item/9789241548649' },
    { k: 'tomes', ad: 'A Manual of Dental Anatomy, Human and Comparative', kim: 'C. S. Tomes · Churchill (1914), Biodiversity Heritage Library', dil: 'EN', lisans: 'CC BY-NC 3.0 (tarihi eser)', raf: 'tarih', renk: '#6B4E2E', ne: 'Diş anatomisinin klasik kaynaklarından; tarih rafında, bugünkü bilgiyle karşılaştırmalı okunmalı.', url: 'https://www.biodiversitylibrary.org/item/177047' }
  ];
  V.RAF = { ulusal: 'Ulusal ve resmi kaynaklar', acik: 'Açık lisanslı ders kitapları', tarih: 'Tarih rafı' };

  V.UYARI = 'Eğitim simülasyonudur. Süreler ve değerler örnektir; üreticinin kullanım talimatı, kurum protokolü ve hekimin kararı esastır.';

  if (typeof module !== 'undefined' && module.exports) module.exports = V;
  else root.AXDENTIS = V;
})(typeof window !== 'undefined' ? window : this);
