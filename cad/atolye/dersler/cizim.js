/* Anlatım Teknikleri ve Tasarı Geometri · 1. sınıf */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.cizim = {
  ad: "Anlatım Teknikleri ve Tasarı Geometri", yil: 1, renk: "#16325C",
  ozet: "Mimarın dili çizimdir: çizgi hiyerarşisi, ölçek, ölçülendirme, dik izdüşüm, kesit, aksonometri, perspektif ve gölge. Her konuda hoca paftaya adım adım çizer.",
  kitap: [
  { b: "Çizimin temel dili", k: [
    { ad: "Çizgi türleri ve kalınlıkları",
      a: "Mimari çizimde her çizgi bir anlam taşır. Kalınlık, okuyucuya neyin kesildiğini, neyin uzakta göründüğünü ve neyin yalnızca yardımcı bilgi olduğunu söyler. Bu hiyerarşi kurulmazsa en iyi tasarlanmış plan bile okunmaz. Genel kural: kesilen eleman en kalın, görünen kenar orta, gizli ve üstte kalan kesikli, eksen nokta-çizgi, ölçü ve tarama en ince çizilir. Kalem uçları ölçeğe göre seçilir; 1/50 paftada kesit çizgisi 0,5–0,7 mm iken 1/200 paftada 0,35 mm yeterli olabilir.",
      alt: [["Kalem ve uç seçimi", "Elde çizimde 0,18 / 0,25 / 0,35 / 0,5 / 0,7 mm teknik kalem takımı yaygındır. CAD ortamında aynı hiyerarşi katman (layer) renk ya da çizgi kalınlığı ile kurulur; çıktıda her katmanın kalınlığı ayrı tanımlanır."], ["Çizgi tipleri", "Sürekli çizgi görünen kenarları, kesikli çizgi gizli ya da kesit düzleminin üstünde kalan elemanları (ör. üst kat çıkması, kiriş, asma tavan sınırı), nokta-çizgi aks ve simetri eksenini, iki nokta-çizgi ise hayalî konumları gösterir."], ["Ölçeğe göre sadeleşme", "Ölçek küçüldükçe ayrıntı azalır: 1/50’de sıva, yalıtım ve doğrama çizilirken 1/200’de duvar tek kalın çizgi ya da koyu dolgu ile gösterilir."]],
      cz: [
        { t: "Önce en önemli çizgi: kesilen elemanlar en kalın çizgiyle çizilir. Bu çizgi, kesit düzleminin yapıyı kestiği yeri anlatır.", s: [["T", 200, 26, "çizgi hiyerarşisi", 15], ["L", 40, 60, 360, 60, "k"], ["T", 40, 50, "kesilen eleman · 0,5–0,7 mm", 11, "start"]] },
        { t: "Görünen kenarlar orta kalınlıkta: kesit düzleminin ötesinde görünen basamak, tezgâh, döşeme kenarı.", s: [["L", 40, 100, 360, 100, "i"], ["T", 40, 90, "görünen kenar · 0,25–0,35 mm", 11, "start"]] },
        { t: "Gizli ya da kesit düzleminin üstünde kalan elemanlar kesikli çizilir: kiriş, çıkma, asma tavan sınırı.", s: [["L", 40, 140, 360, 140, "g"], ["T", 40, 130, "gizli / üstte kalan · kesikli", 11, "start"]] },
        { t: "Akslar ve simetri eksenleri nokta-çizgi ile çizilir; ucuna aks balonu konur.", s: [["L", 40, 180, 340, 180, "e"], ["C", 356, 180, 12, "i"], ["T", 356, 184, "A", 11], ["T", 40, 170, "aks · nokta-çizgi", 11, "start"]] },
        { t: "En ince çizgiler: ölçü çizgileri, taramalar ve yardımcı çizgiler. Paftada en çok bunlar vardır ama göze en son çarparlar.", s: [["D", 40, 225, 360, 225, "8,00", -2], ["T", 40, 250, "ölçü ve yardımcı · 0,13–0,18 mm", 11, "start"]] }
      ],
      m: [["Kesit çizgisi", "Kesilen duvar, kolon ve döşeme: 0,5–0,7 mm (1/50), 0,35–0,5 mm (1/100)."], ["Görünüş çizgisi", "Kesit düzleminin ötesinde görünen kenarlar: 0,25–0,35 mm."], ["Kesikli çizgi", "Gizli ya da kesit düzleminin üstünde kalan elemanlar."], ["Nokta-çizgi", "Aks, simetri ekseni, kesit hattı."], ["İnce çizgi", "Ölçü, tarama, yardımcı ve kılavuz çizgiler: 0,13–0,18 mm."]],
      kv: [["Çizgi hiyerarşisi", "Çizgi kalınlıklarının, çizilen elemanın önemine ve kesit düzlemine uzaklığına göre kademelendirilmesi."], ["Kesit düzlemi", "Planda genellikle döşemeden yaklaşık 1–1,5 m yükseklikten geçtiği varsayılan hayalî yatay düzlem."], ["Aks", "Taşıyıcı sistemi tanımlayan, harf ve rakamla adlandırılan referans çizgisi."], ["Katman (layer)", "CAD’de aynı türdeki çizgileri gruplayan, renk ve kalınlık atanabilen düzey."]],
      o: ["Bir arkadaşının 1/100 planında duvarlar, mobilyalar ve ölçüler aynı kalınlıkta çizilmiş. Hoca “plan okunmuyor” diyor. Ne önerirsin?", "Önce kesilen duvarları en kalın çizgiyle yeniden çiz ya da koyu doldur; kapı kanatları ve mobilyaları ince, yay ve ölçüleri en ince çiz. Kiriş ve üst kat çıkmalarını kesikli göster. Böylece göz önce mekânı, sonra donatıyı, en son bilgiyi okur."],
      t: [
        ["Mimari kesitte en kalın çizilmesi gereken hangisidir?", ["Kesit düzleminin kestiği duvar ve döşemeler", "Uzakta görünen pencere kenarı", "Ölçü çizgileri", "Mobilya", "Tarama çizgileri"], 0, "Kesilen elemanlar en kalın çizilir; görünen kenarlar orta, ölçü ve taramalar en incedir."],
        ["Planda üst kattaki bir çıkma nasıl gösterilir?", ["Kesikli çizgiyle", "Kalın sürekli çizgiyle", "Nokta-çizgi ile", "Koyu dolguyla", "Hiç gösterilmez"], 0, "Kesit düzleminin üstünde kalan elemanlar kesikli çizgiyle gösterilir."],
        ["Nokta-çizgi (ince) genellikle neyi gösterir?", ["Aks ve simetri eksenini", "Kesilen duvarı", "Gizli boruyu", "Malzeme taramasını", "Mobilyayı"], 0, "Akslar ve eksenler nokta-çizgi ile çizilir."],
        ["Ölçek 1/50’den 1/200’e küçüldüğünde duvar gösterimi nasıl değişir?", ["Sadeleşir; katmanlar yerine tek kalın çizgi ya da dolgu kullanılır", "Daha fazla ayrıntı eklenir", "Kesikli çizilir", "Renkli çizilir", "Değişmez"], 0, "Küçük ölçekte ayrıntı okunmaz; duvar sade gösterilir."],
        ["Bir CAD çiziminde çizgi hiyerarşisi en doğru biçimde nasıl kurulur?", ["Katmanlara ayırıp her katmana çıktı kalınlığı atayarak", "Her çizgiyi tek tek kalınlaştırarak", "Bütün çizgileri aynı katmanda tutarak", "Yalnız renk değiştirerek, kalınlık vermeden", "PDF’e çevirip düzelterek"], 0, "Katman başına kalınlık atamak tutarlı ve değiştirilebilir bir hiyerarşi sağlar."]
      ] },
    { ad: "Ölçek",
      a: "Ölçek, çizimdeki uzunluğun gerçek uzunluğa oranıdır. 1/100 ölçekte paftadaki 1 cm gerçekte 100 cm yani 1 m’dir. Ölçek büyüdükçe (1/50, 1/20) ayrıntı artar, küçüldükçe (1/200, 1/500) bütün görülür. Doğru ölçeği seçmek, neyi anlatmak istediğine karar vermektir: vaziyet planı yapının çevresiyle ilişkisini, 1/100 plan mekân düzenini, 1/20 sistem kesiti katmanları anlatır.",
      alt: [["Hesap", "Paftadaki uzunluk = gerçek uzunluk ÷ ölçek paydası. 6 m’lik duvar 1/50’de 600 ÷ 50 = 12 cm, 1/200’de 3 cm’dir. Tersinden: 1/500 haritada 4 cm ölçtüysen gerçek uzunluk 4 × 500 = 2000 cm = 20 m."], ["Ölçek seçimi", "Yaygın kullanım: kentsel ve vaziyet 1/1000–1/500, avan proje 1/200–1/100, uygulama projesi 1/50, sistem detayı 1/20, nokta detay 1/10–1/1."], ["Grafik ölçek", "Paftaya basılan çubuk ölçek, çizim küçültülüp büyütülse de doğru kalır; dijital paylaşımda mutlaka ekle."]],
      cz: [
        { t: "Aynı 6 metrelik duvarı üç ölçekte çizelim. 1/50’de 12 cm (çizimde 240 birim).", s: [["L", 80, 60, 320, 60, "k"], ["D", 80, 60, 320, 60, "1/50 · 12 cm", -14], ["T", 70, 64, "1/50", 11, "end"]] },
        { t: "1/100’de aynı duvar 6 cm: yarı uzunluk.", s: [["L", 80, 130, 200, 130, "k"], ["D", 80, 130, 200, 130, "1/100 · 6 cm", -14], ["T", 70, 134, "1/100", 11, "end"]] },
        { t: "1/200’de 3 cm. Ölçek paydası iki katına çıkınca çizim uzunluğu yarıya iner.", s: [["L", 80, 200, 140, 200, "k"], ["D", 80, 200, 140, 200, "1/200 · 3 cm", -14], ["T", 70, 204, "1/200", 11, "end"]] },
        { t: "Paftaya grafik ölçek ekle: küçültülen çıktılarda bile doğru okunur.", s: [["R", 230, 190, 40, 8, "k"], ["R", 270, 190, 40, 8, "i"], ["R", 310, 190, 40, 8, "k"], ["T", 230, 220, "0", 10], ["T", 270, 220, "2", 10], ["T", 310, 220, "4", 10], ["T", 350, 220, "6 m", 10]] }
      ],
      m: [["Vaziyet planı", "1/500 – 1/1000"], ["Avan proje", "1/200 – 1/100"], ["Uygulama projesi", "1/50"], ["Sistem detayı", "1/20"], ["Nokta detay", "1/10, 1/5, 1/1"]],
      kv: [["Ölçek", "Çizimdeki uzunluğun gerçek uzunluğa oranı."], ["Büyük ölçek", "Paydası küçük ölçek (1/20, 1/50): daha çok ayrıntı."], ["Küçük ölçek", "Paydası büyük ölçek (1/500, 1/1000): daha geniş alan."], ["Grafik ölçek", "Paftaya çizilen, uzunlukları gösteren çubuk ölçek."]],
      o: ["1/100 olarak çizilmiş planını A3’e sığdırmak için %50 küçülterek bastın. Yazıcıdan çıkan çizimde ölçek ne oldu ve ne yapmalısın?", "%50 küçültme 1/100’ü 1/200’e çevirir. Antetteki ölçeği düzelt ya da grafik ölçek ekle; yazı yüksekliklerinin okunur kalıp kalmadığını kontrol et."],
      t: [
        ["1/50 ölçekli planda 9 cm ölçülen bir duvarın gerçek uzunluğu nedir?", ["4,5 m", "9 m", "45 cm", "1,8 m", "0,9 m"], 0, "9 cm × 50 = 450 cm = 4,5 m."],
        ["12 m’lik bir cephe 1/200 ölçekte kaç cm çizilir?", ["6 cm", "12 cm", "24 cm", "2,4 cm", "60 cm"], 0, "1200 cm ÷ 200 = 6 cm."],
        ["Hangi ölçek “daha büyük” ölçektir?", ["1/20", "1/100", "1/200", "1/500", "1/1000"], 0, "Paydası küçük olan ölçek büyüktür ve daha çok ayrıntı gösterir."],
        ["Bir duvarın yalıtım, sıva ve su yalıtımı katmanlarını anlatmak için en uygun ölçek hangisidir?", ["1/20", "1/500", "1/1000", "1/200", "1/5000"], 0, "Sistem detayları 1/20 ve büyük ölçeklerde çizilir."],
        ["Grafik ölçeğin sayısal ölçeğe göre üstünlüğü nedir?", ["Çizim büyütülüp küçültülse de doğru kalır", "Daha az yer kaplar", "Yalnız CAD’de kullanılır", "Antet gerektirmez", "Kuzey yönünü gösterir"], 0, "Çubuk ölçek çizimle birlikte ölçeklenir; sayısal ölçek baskıda bozulabilir."]
      ] },
    { ad: "Ölçülendirme",
      a: "Ölçülendirme, çizimin uygulanabilir olmasını sağlar. Ölçüler zincir (dizi) hâlinde, dıştan içe doğru verilir: en dışta toplam ölçü, onun içinde aks ölçüleri, en içte duvar ve boşluk ölçüleri. Ölçü yazıları ölçü çizgisinin üstüne, aşağıdan ya da sağdan okunacak biçimde yazılır. Aynı ölçüyü iki kez vermekten kaçın; çelişki doğurur. Mimari projede birim çoğunlukla metre (iki ondalık) ya da santimetredir; paftada hangisinin kullanıldığı belirtilir.",
      alt: [["Ölçü çizgisinin parçaları", "Uzatma (bağlama) çizgisi elemandan biraz boşluk bırakılarak başlar, ölçü çizgisini biraz geçer. Ölçü sınırları mimaride çoğunlukla 45° kısa çizgi (tik), bazen nokta ya da okla gösterilir."], ["Kotlar", "Düşey ölçüler kot ile verilir: zemin kat bitmiş döşemesi ±0,00 kabul edilir; üstü +, altı − işaretlidir. Planda kot sembolü, kesitte kot oku kullanılır."], ["Pencere ölçüsü", "Planda pencere genişliği yazılırken parapet ve lento yüksekliği de (ör. 120/150, P: 90) verilebilir; bu ifade büro standardına göre değişir, lejantta açıklanır."]],
      cz: [
        { t: "Yatak odası planı: dış duvar 20 cm. Kapı boşluğunu bırakarak duvarları çiz (1/100’de 1 m = 40 birim).", s: [["P", "140,200 80,200 80,60 320,60 320,200 176,200", "k"], ["P", "140,192 88,192 88,68 312,68 312,192 176,192", "k"], ["L", 140, 192, 140, 200, "k"], ["L", 176, 192, 176, 200, "k"]] },
        { t: "Kapı kanadı ve açılım yayı ince çizilir.", s: [["L", 140, 192, 140, 156, "i"], ["A", 140, 192, 36, 0, 90, "y"]] },
        { t: "En dışa toplam ölçüler: 6,00 m genişlik, 3,50 m derinlik.", s: [["D", 80, 60, 320, 60, "6,00", -18], ["D", 320, 60, 320, 200, "3,50", -18]] },
        { t: "İçe doğru ayrıntı: kapı boşluğu ve iç ölçü. Mekân adı ve net alanı ortaya yazılır.", s: [["D", 140, 200, 176, 200, "0,90", 16], ["D", 88, 110, 312, 110, "5,60", 0], ["T", 200, 145, "YATAK ODASI", 13], ["T", 200, 162, "net 17,36 m²", 11]] },
        { t: "Kot işareti: bitmiş döşeme kotu +0,45. Böylece düşey bilgi de planda okunur.", s: [["P", "250,175 258,163 242,163", "k", 1], ["L", 236, 175, 280, 175, "i"], ["T", 262, 160, "+0,45", 10, "start"]] }
      ],
      m: [["Ölçü sırası", "Dıştan içe: toplam → aks → duvar ve boşluk."], ["Yazı yönü", "Aşağıdan ya da sağdan okunacak biçimde, ölçü çizgisinin üstüne."], ["Birim", "Mimari projede çoğunlukla metre (iki ondalık); paftada belirt."], ["Kot", "Zemin kat bitmiş döşeme ±0,00; üstü +, altı −."]],
      kv: [["Ölçü çizgisi", "İki sınır arasındaki uzunluğu gösteren ince çizgi."], ["Uzatma çizgisi", "Ölçülen elemandan ölçü çizgisine uzanan ince çizgi."], ["Zincir ölçü", "Ardışık parçaların uç uca verildiği ölçü dizisi."], ["Kot", "Bir yüzeyin referans düzlemine göre yüksekliği."]],
      o: ["Planında hem toplam ölçüyü hem de bütün parça ölçülerini verdin; ama parça ölçülerinin toplamı 5 cm eksik çıkıyor. Şantiyede ne olur?", "Usta hangi ölçüye güveneceğini bilemez; genellikle sorun duvar örüldükten sonra fark edilir. Zincirdeki ölçülerin toplamı mutlaka toplam ölçüye eşit olmalı; birini yuvarlayacaksan hangisinin bağlayıcı olduğunu not et."],
      t: [
        ["Mimari ölçülendirmede doğru sıra hangisidir?", ["Dıştan içe: toplam, aks, ayrıntı", "İçten dışa: ayrıntı, aks, toplam", "Yalnız toplam ölçü", "Rastgele, yer olan yere", "Yalnız aks ölçüleri"], 0, "Toplam ölçü en dışta, ayrıntılar içte verilir."],
        ["Zemin kat bitmiş döşemesi genellikle hangi kotla gösterilir?", ["±0,00", "+1,00", "−0,50", "+3,00", "0,45"], 0, "Referans kot ±0,00 kabul edilir."],
        ["Ölçü yazısı nasıl yerleştirilir?", ["Aşağıdan ya da sağdan okunacak biçimde, ölçü çizgisinin üstüne", "Her zaman dikey", "Ölçü çizgisinin altına, ters", "Uzatma çizgisinin içine", "Çizimin dışına ayrı listeye"], 0, "Standart okuma yönü aşağı ve sağdır."],
        ["Zincir ölçülerin toplamı toplam ölçüden farklıysa ne yapılmalıdır?", ["Ölçüler düzeltilip tutarlı hâle getirilmelidir", "Toplam ölçü silinmelidir", "Şantiyede usta karar verir", "Ölçek değiştirilir", "Hiçbir şey; normaldir"], 0, "Çelişkili ölçü uygulama hatası doğurur."],
        ["Planda kapı açılım yayı hangi çizgiyle çizilir?", ["İnce çizgi", "En kalın çizgi", "Nokta-çizgi", "Kalın kesikli çizgi", "Koyu dolgu"], 0, "Kapı kanadı ve yayı ince çizilir."]
      ] }
  ] },
  { b: "Tasarı geometri ve izdüşüm", k: [
    { ad: "Dik izdüşüm: plan, görünüş, kesit",
      a: "Dik izdüşümde bakış ışınları birbirine paraleldir ve izdüşüm düzlemine diktir. Böylece cismin bir yüzü gerçek boyutuyla görünür. Mimaride üç temel izdüşüm vardır: plan (yatay kesit, yukarıdan bakış), görünüş (cephe) ve kesit (düşey kesit). Bu çizimler birbirine hizalı olmalı: görünüşteki her yükseklik kesitte, plandaki her genişlik görünüşte aynı yerde olmalıdır.",
      alt: [["Görünüş", "Yapıya belirli bir yönden dik bakıldığında görülenler. Kuzey, güney, doğu, batı görünüşleri ya da A, B, C görünüşleri diye adlandırılır."], ["Hizalama", "Projeksiyon çizgileri görünüşler arasında yüksekliği ve genişliği taşır. Çizimi bu hizayla kurmak hem hızlıdır hem de çelişkiyi önler."], ["Kesit ve plan ilişkisi", "Kesitin geçtiği hat planda A-A, B-B gibi gösterilir; oklar bakış yönünü belirtir. Kesit hattı merdivenden ve önemli boşluklardan geçecek biçimde seçilir."]],
      cz: [
        { t: "L biçimli bir kütle: önce ön görünüş. Yüksek blok solda, alçak blok sağda.", s: [["P", "60,130 60,40 120,40 120,85 180,85 180,130", "k", 1], ["L", 40, 130, 200, 130, "i"], ["T", 120, 150, "ön görünüş", 11]] },
        { t: "Ön görünüşteki genişlikler aşağıya taşınır: plan bu hizada çizilir.", s: [["L", 60, 130, 60, 170, "y"], ["L", 120, 130, 120, 170, "y"], ["L", 180, 130, 180, 170, "y"], ["R", 60, 170, 120, 60, "k"], ["L", 120, 170, 120, 230, "i"], ["T", 120, 250, "plan (üstten)", 11]] },
        { t: "Yükseklikler sağa taşınır: sağ yan görünüş. Önde alçak blok, arkada yüksek blok görünür.", s: [["L", 180, 40, 240, 40, "y"], ["L", 180, 85, 240, 85, "y"], ["R", 240, 40, 60, 90, "k"], ["L", 240, 85, 300, 85, "i"], ["T", 270, 150, "sağ yan görünüş", 11]] },
        { t: "Görünüşlerdeki her ölçü ötekiyle hizalı. Plandaki ince çizgi, iki blok arasındaki yükseklik farkının kenarıdır.", s: [["O", 120, 85, "kot farkı"], ["O", 120, 200, ""]] }
      ],
      m: [["Plan", "Döşemeden ≈ 1–1,5 m yükseklikten geçen yatay kesit; yukarıdan bakış."], ["Görünüş", "Yapının bir yüzüne dik bakış; kesilen eleman yoktur."], ["Kesit", "Düşey düzlemle kesilip bakış yönündeki her şeyin çizilmesi."], ["Hizalama", "Projeksiyon çizgileriyle ölçüler bir görünüşten ötekine taşınır."]],
      kv: [["Dik izdüşüm", "Paralel ve izdüşüm düzlemine dik ışınlarla elde edilen görüntü."], ["Görünüş", "Yapının dış yüzlerinin dik izdüşümü; cephe çizimi."], ["Kesit hattı", "Kesitin plandan geçtiği yeri ve bakış yönünü gösteren çizgi."], ["Projeksiyon çizgisi", "Ölçüleri bir görünüşten ötekine taşıyan ince yardımcı çizgi."]],
      o: ["Kesitinde pencere yüksekliğini 1,50 m, görünüşte 1,20 m çizmişsin. Jüri bunu fark etti. Hatanın kaynağı ne olabilir ve nasıl önlenir?", "Görünüş ve kesit ayrı ayrı, hizasız çizilmiş. Kesiti görünüşün yanına aynı kotlarla yerleştirip yatay projeksiyon çizgileriyle kotları taşı; CAD’de ortak kot çizgileri (seviye) katmanı kullan."],
      t: [
        ["Dik izdüşümde bakış ışınları nasıldır?", ["Birbirine paralel ve izdüşüm düzlemine dik", "Tek bir noktada birleşir", "Rastgele", "45° eğik", "Eğrisel"], 0, "Dik izdüşümde ışınlar paralel ve düzleme diktir; perspektifte bir noktada birleşir."],
        ["Mimari planın tanımı aşağıdakilerden hangisidir?", ["Belirli bir yükseklikten geçen yatay kesitin yukarıdan görünüşü", "Çatının görünüşü", "Yapının ön cephesi", "Düşey kesit", "Perspektif"], 0, "Plan bir yatay kesittir."],
        ["Kesit hattı planda neden önemlidir?", ["Kesitin nereden geçtiğini ve bakış yönünü gösterir", "Kuzeyi gösterir", "Ölçek belirtir", "Malzemeyi gösterir", "Aksları adlandırır"], 0, "A-A hattı ve oklar kesitin yerini ve yönünü belirtir."],
        ["Bir yapının yan görünüşündeki yükseklikler ön görünüşten nasıl taşınır?", ["Yatay projeksiyon çizgileriyle", "Göz kararı", "Düşey çizgilerle", "Ölçekle çarparak", "Taşınmaz, yeniden ölçülür"], 0, "Yükseklikler yatay hizayla taşınır."],
        ["Kesit hattı genellikle nereden geçirilir?", ["Merdiven ve önemli boşluklardan", "Yalnız duvarların içinden", "Bahçeden", "Çatıdan", "Rastgele"], 0, "Merdiven ve galeri gibi yükseklik ilişkisi önemli yerler kesitte gösterilmelidir."]
      ] },
    { ad: "Kesit çizimi",
      a: "Kesit, yapının içini anlatan en güçlü çizimdir. Mekânların yüksekliğini, döşeme ve çatı kalınlıklarını, merdiveni, zeminle ilişkiyi ve ışığın içeri nasıl girdiğini gösterir. Kesilen elemanlar kalın çizilir ve malzemesine göre taranır; bakış yönünde görünen kapı, pencere ve basamaklar ince çizilir. Zemin çizgisi ve temeller unutulmamalıdır; yapı havada durmaz.",
      alt: [["Tarama", "Kesilen beton, tuğla, toprak ve yalıtım farklı taramalarla gösterilir. Küçük ölçekte kesilen elemanlar koyu doldurulur."], ["Kotlar", "Kesitte bitmiş döşeme kotları, pencere parapet ve lento kotları, çatı ve mahya kotları yazılır."], ["Sistem kesiti", "1/20’de dış duvar, döşeme ve çatı katmanlarıyla çizilen kesit; uygulama projesinin en önemli paftasıdır."]],
      cz: [
        { t: "Önce zemin: doğal zemin çizgisi ve toprak taraması.", s: [["L", 0, 200, 400, 200, "k"], ["H", "0,200 50,200 50,260 0,260", "toprak"], ["H", "80,200 320,200 320,260 80,260", "toprak"], ["H", "350,200 400,200 400,260 350,260", "toprak"]] },
        { t: "Temeller betonarme: zeminin altına iner ve beton taramasıyla gösterilir.", s: [["H", "50,200 80,200 80,235 50,235", "beton"], ["H", "320,200 350,200 350,235 320,235", "beton"]] },
        { t: "Duvarlar tuğla taramasıyla. Sağ duvarda pencere boşluğu bırakılır.", s: [["H", "55,62 75,62 75,200 55,200", "tugla"], ["H", "325,62 345,62 345,105 325,105", "tugla"], ["H", "325,165 345,165 345,200 325,200", "tugla"], ["L", 330, 105, 330, 165, "i"], ["L", 340, 105, 340, 165, "i"]] },
        { t: "Döşemeler betonarme: zemin döşemesi ve çatı döşemesi.", s: [["H", "75,190 325,190 325,200 75,200", "beton"], ["H", "50,52 350,52 350,62 50,62", "beton"]] },
        { t: "Kotlar ve ölçüler: kesit artık okunur.", s: [["D", 360, 62, 360, 190, "3,20", -6], ["T", 200, 185, "±0,00", 10], ["T", 200, 48, "+3,30", 10], ["T", 200, 130, "A-A KESİTİ", 13]] }
      ],
      m: [["Kesilen eleman", "Kalın çizgi ve malzeme taraması (küçük ölçekte koyu dolgu)."], ["Görünen eleman", "İnce çizgi; tarama yapılmaz."], ["Zemin", "Doğal zemin çizgisi ve toprak taraması mutlaka gösterilir."], ["Kotlar", "Döşeme, parapet, lento, çatı kotları yazılır."]],
      kv: [["Kesit", "Yapının düşey bir düzlemle kesilerek bakış yönündeki görüntüsü."], ["Tarama", "Kesilen malzemeyi gösteren desen."], ["Lento", "Kapı ve pencere boşluğunun üstündeki taşıyıcı eleman."], ["Parapet", "Pencere altındaki duvar bölümü."]],
      o: ["Kesitinde merdiveni çizmeyi unuttun ve iki katın nasıl bağlandığı anlaşılmıyor. Kesit hattını nasıl seçmeliydin?", "Kesit hattı merdivenin kolundan geçecek biçimde seçilmeliydi. Böylece rıhtlar, sahanlık ve kat yükseklikleri aynı çizimde okunur; gerekirse kesit hattı kırılarak (kademeli) iki önemli yerden geçirilir."],
      t: [
        ["Kesitte kesilen bir tuğla duvar nasıl gösterilir?", ["Kalın çizgi ve tuğla taramasıyla", "İnce çizgiyle, taramasız", "Kesikli çizgiyle", "Yalnız dolgu rengiyle, kontursuz", "Gösterilmez"], 0, "Kesilen eleman kalın konturla ve malzeme taramasıyla çizilir."],
        ["Kesitte zemin çizgisinin gösterilmesinin nedeni nedir?", ["Yapının zeminle ilişkisini ve temelleri anlatmak", "Süs", "Ölçek göstermek", "Kuzeyi göstermek", "Kâğıdı doldurmak"], 0, "Yapı zemine oturur; temel ve kot ilişkisi kesitte okunmalıdır."],
        ["Pencerenin altındaki duvar parçasına ne denir?", ["Parapet", "Lento", "Söve", "Kasa", "Denizlik"], 0, "Pencere altındaki duvara parapet denir."],
        ["Kademeli (kırık) kesit hattı ne zaman kullanılır?", ["Tek düz hattın göstermediği önemli yerleri tek kesitte göstermek için", "Ölçeği küçültmek için", "Hiçbir zaman", "Yalnız çatıda", "Yalnız vaziyet planında"], 0, "Kırık hat, örneğin hem merdivenden hem galeriden geçebilir."],
        ["1/20 ölçekte çizilen ve duvar, döşeme, çatı katmanlarını gösteren kesite ne denir?", ["Sistem kesiti", "Vaziyet kesiti", "Siluet", "Eskiz kesit", "Avan kesit"], 0, "Sistem kesiti uygulama projesinin temel paftasıdır."]
      ] },
    { ad: "Aksonometri ve izometrik",
      a: "Aksonometride cisim, üç ekseni de görünecek biçimde döndürülür ve paralel ışınlarla izdüşürülür. Perspektif gibi uzaklaştıkça küçülme yoktur; bu yüzden ölçüler eksenler boyunca doğrudan okunabilir. En çok kullanılan türü izometrik: üç eksen birbirine 120° açı yapar, yatay eksenler yataya 30° eğiktir ve üç eksende de aynı ölçek kullanılır. Planometrik (plan oblik) aksonometride ise plan gerçek biçimiyle döndürülüp düşeyler doğrudan yükseltilir; mimarlıkta hızlı ve etkilidir.",
      alt: [["İzometrik", "Eksenler 30°–30°–90°; ölçüler gerçek boyutla taşınır. Daireler elips olarak görünür."], ["Planometrik", "Plan 45°/45° ya da 30°/60° döndürülür, yükseklikler düşey çizilir. Plan bozulmadığı için mekân ilişkileri doğru okunur."], ["Patlatılmış aksonometri", "Katmanlar ya da parçalar düşey eksende ayrılarak çizilir; sistemleri ve montajı anlatır."]],
      cz: [
        { t: "Üç eksen: düşey eksen ve yataya 30° eğik iki eksen.", s: [["L", 200, 200, 360, 200, "y"], ["L", 200, 200, 60, 119, "y"], ["L", 200, 200, 340, 119, "y"], ["A", 200, 200, 46, 0, 30, "y"], ["T", 258, 194, "30°", 10], ["L", 200, 200, 200, 110, "k"], ["L", 200, 200, 122, 155, "k"], ["L", 200, 200, 278, 155, "k"]] },
        { t: "Ölçüler eksenler boyunca gerçek boyutla taşınır: köşelerden düşeyleri çık.", s: [["L", 122, 155, 122, 65, "k"], ["L", 278, 155, 278, 65, "k"]] },
        { t: "Üst yüzü kapat: kenarlar eksenlere paraleldir.", s: [["P", "200,110 122,65 200,20 278,65", "k", 1]] },
        { t: "Eksenleri adlandır; üç kenar da aynı uzunlukta: izometrik küp.", s: [["T", 150, 190, "x", 12], ["T", 252, 190, "y", 12], ["T", 190, 150, "z", 12], ["T", 200, 240, "a = a = a", 11]] }
      ],
      m: [["İzometrik açılar", "Eksenler arası 120°; yatay eksenler yataya 30°."], ["İzometrik ölçek", "Üç eksende eşit (1:1:1)."], ["Planometrik", "Plan gerçek biçimiyle döndürülür, düşeyler doğrudan çizilir."], ["Daireler", "Aksonometride elips görünür (planometrikte yatay daireler daire kalır)."]],
      kv: [["Aksonometri", "Paralel izdüşümle üç ekseni birden gösteren çizim."], ["İzometrik", "Üç ekseni eşit ölçekli, eksenleri 120° aralıklı aksonometri."], ["Planometrik", "Planın bozulmadan döndürüldüğü oblik aksonometri."], ["Patlatılmış çizim", "Parçaların ayrılarak gösterildiği aksonometri."]],
      o: ["Bir konut projesinde iç mekânların ilişkisini jüriye bir tek çizimle anlatman gerekiyor. Perspektif mi, planometrik mi seçersin?", "Planometrik aksonometri: plan bozulmadan döner, duvarlar yükselir; çatı kaldırılmış hâlde bütün mekânlar, mobilyalar ve geçişler aynı anda okunur. Perspektif tek bir bakış noktasından atmosfer anlatır ama bütün planı göstermez."],
      t: [
        ["İzometrik çizimde yatay eksenler yataya kaç derece eğiktir?", ["30°", "45°", "60°", "15°", "90°"], 0, "İzometrikte yatay eksenler 30° eğiktir."],
        ["Aksonometriyi perspektiften ayıran özellik nedir?", ["Uzaklaştıkça küçülme yoktur; paralel ışınlar kullanılır", "Kaçış noktası vardır", "Yalnız elle çizilir", "Renklidir", "Tek eksen gösterir"], 0, "Aksonometride ışınlar paraleldir; perspektifte bir göz noktasında birleşir."],
        ["Planometrik aksonometrinin mimarlıktaki avantajı nedir?", ["Plan bozulmadan kullanılabilir", "Gerçekçi derinlik verir", "Kaçış noktası kolaydır", "Daireler hep elips olur", "Ölçü okunmaz"], 0, "Plan döndürülür ama biçimi korunur; düşeyler doğrudan yükseltilir."],
        ["İzometrik çizimde bir daire nasıl görünür?", ["Elips", "Daire", "Kare", "Doğru", "Parabol"], 0, "Eğik düzlemlerdeki daireler elips olarak görünür."],
        ["Bir cephe sisteminin katmanlarını ayrı ayrı göstermek için hangi çizim uygundur?", ["Patlatılmış aksonometri", "Vaziyet planı", "Siluet", "Kuzey görünüşü", "Tek noktalı perspektif"], 0, "Patlatılmış aksonometri katmanları ve montajı gösterir."]
      ] },
    { ad: "Perspektif",
      a: "Perspektif, gözün gördüğü gibi çizmektir: paralel çizgiler uzaklaştıkça bir kaçış noktasında birleşir, nesneler uzaklaştıkça küçülür. Ufuk çizgisi göz hizasıdır; bütün yatay kaçış noktaları bu çizgi üzerindedir. Tek kaçış noktalı perspektif bir koridora ya da odaya karşıdan bakışı, iki kaçış noktalı perspektif bir yapının köşesine bakışı anlatır. Üç kaçış noktası yüksek yapılara aşağıdan ya da yukarıdan bakışta kullanılır.",
      alt: [["Ufuk çizgisi", "Göz yüksekliği; insan gözünden bakışta yaklaşık 1,60 m. Ufku alçak tutmak yapıyı anıtsal, yüksek tutmak kuşbakışı gösterir."], ["Kaçış noktaları", "Birbirine paralel her yatay doğru grubu ufuk çizgisindeki bir noktaya kaçar. Düşey çizgiler iki noktalı perspektifte düşey kalır."], ["Bozulma", "Kaçış noktaları birbirine çok yakın seçilirse köşe aşırı sivri ve bozuk görünür; kâğıdın dışına taşsalar bile uzak tutmak daha doğaldır."]],
      cz: [
        { t: "Ufuk çizgisi göz hizasında; iki kaçış noktası onun üzerinde.", s: [["L", 0, 100, 400, 100, "e"], ["O", 20, 100, "KN1"], ["O", 380, 100, "KN2"], ["T", 200, 92, "ufuk çizgisi", 10]] },
        { t: "Yapının bize en yakın köşesi: gerçek yükseklikte bir düşey.", s: [["L", 180, 60, 180, 200, "k"]] },
        { t: "Köşenin üst ve alt ucundan iki kaçış noktasına yardımcı çizgiler.", s: [["L", 180, 60, 20, 100, "y"], ["L", 180, 200, 20, 100, "y"], ["L", 180, 60, 380, 100, "y"], ["L", 180, 200, 380, 100, "y"]] },
        { t: "Yan köşeleri seç, düşeyleri çiz ve kenarları kalınlaştır. Uzaktaki kenarlar kısalır.", s: [["L", 90, 82.5, 90, 143.8, "k"], ["L", 290, 82, 290, 145, "k"], ["L", 180, 60, 90, 82.5, "k"], ["L", 180, 200, 90, 143.8, "k"], ["L", 180, 60, 290, 82, "k"], ["L", 180, 200, 290, 145, "k"]] },
        { t: "Kapı da aynı kaçış noktasına uyar: üst ve alt kenarları KN2’ye gider.", s: [["L", 215, 200, 215, 145, "i"], ["L", 245, 182, 245, 132, "i"], ["L", 215, 145, 245, 132, "i"]] }
      ],
      m: [["Ufuk çizgisi", "Göz hizası; insan bakışında ≈ 1,60 m."], ["Tek kaçış noktası", "Bakış yönü bir yüze dik: koridor, oda, sokak."], ["İki kaçış noktası", "Yapının köşesine bakış; düşeyler düşey kalır."], ["Üç kaçış noktası", "Yüksek yapılara aşağıdan ya da yukarıdan bakış."]],
      kv: [["Kaçış noktası", "Paralel doğruların perspektifte birleştiği nokta."], ["Ufuk çizgisi", "Göz yüksekliğindeki yatay çizgi; yatay kaçış noktaları üzerindedir."], ["Resim düzlemi", "Görüntünün izdüşürüldüğü hayalî düzlem."], ["Göz noktası", "Bakışın yapıldığı nokta."]],
      o: ["Perspektifinde yapı çok sivri ve çarpık görünüyor. Kaçış noktaları kâğıdın içinde, birbirine yakın. Ne yapmalısın?", "Kaçış noktalarını birbirinden uzaklaştır (gerekirse kâğıdın dışına taşı ya da kâğıdın yanına şerit ekle). Görüş açısı genişler, bozulma azalır. Ayrıca köşenin ufuk çizgisine oranla yüksekliğini kontrol et."],
      t: [
        ["Perspektifte yatay kaçış noktaları nerede bulunur?", ["Ufuk çizgisi üzerinde", "Zemin çizgisinde", "Kâğıdın köşesinde", "Yapının tepesinde", "Rastgele"], 0, "Yatay doğruların kaçış noktaları ufuk çizgisindedir."],
        ["Uzun bir koridora karşıdan bakış için hangi perspektif uygundur?", ["Tek kaçış noktalı", "İki kaçış noktalı", "Üç kaçış noktalı", "İzometrik", "Planometrik"], 0, "Bakış yüze dikse tek kaçış noktalı perspektif kullanılır."],
        ["İki kaçış noktalı perspektifte düşey çizgiler nasıl çizilir?", ["Düşey kalır", "Üçüncü kaçış noktasına gider", "Yataya döner", "45° eğilir", "Kaybolur"], 0, "İki noktalı perspektifte düşeyler paralel kalır."],
        ["Ufuk çizgisini çok alçak seçmek yapıyı nasıl gösterir?", ["Anıtsal, aşağıdan bakılıyormuş gibi", "Kuşbakışı", "Plan gibi", "Daha küçük", "Değişmez"], 0, "Alçak göz hizası yapıyı yükseltir ve anıtsallaştırır."],
        ["Perspektifte bozulmayı azaltmak için ne yapılır?", ["Kaçış noktaları birbirinden uzaklaştırılır", "Kaçış noktaları yaklaştırılır", "Ufuk kaldırılır", "Çizgiler kalınlaştırılır", "Ölçek büyütülür"], 0, "Uzak kaçış noktaları daha geniş görüş ve daha doğal görüntü verir."]
      ] },
    { ad: "Gölge çizimi",
      a: "Gölge, çizime derinlik ve hacim kazandırır. Mimari görünüşlerde geleneksel olarak ışığın sol üstten, plan ve görünüşte 45° ile geldiği kabul edilir. Bu kabulle bir çıkıntının cepheye düşürdüğü gölgenin yüksekliği, çıkıntının derinliğine eşit olur. Böylece görünüşte gölge, derinliği ölçülebilir biçimde anlatır: 1 m dışarı taşan bir saçak, cephede 1 m yüksekliğinde gölge bırakır.",
      alt: [["Öz gölge ve düşen gölge", "Işık almayan yüz öz gölgedir; cismin başka yüzeye bıraktığı gölge düşen gölgedir. İkisi farklı tonla gösterilir."], ["Gerçek güneş", "Sunum ve analiz çizimlerinde gerçek güneş açısı kullanılır: gölge boyu = yükseklik ÷ tan(güneş yükseklik açısı). Atölyenin güneş aracıyla hesaplayabilirsin."], ["Ton", "Gölgeler tek düz ton ya da sık tarama ile verilir; zemin gölgeleri yapının oturduğunu gösterir."]],
      cz: [
        { t: "Cephe: duvar ve iki pencere.", s: [["R", 80, 80, 240, 140, "k"], ["R", 120, 120, 50, 60, "i"], ["R", 230, 120, 50, 60, "i"], ["L", 40, 220, 360, 220, "k"]] },
        { t: "Cepheden 30 birim dışarı taşan bir saçak.", s: [["R", 70, 66, 260, 14, "k"]] },
        { t: "Işık sol üstten 45°: saçağın köşelerinden 45° çizgiler indir.", s: [["L", 70, 80, 100, 110, "y"], ["L", 330, 80, 360, 110, "y"]] },
        { t: "Gölgenin yüksekliği saçağın derinliğine eşit: 30 birim. Gölgeyi tara.", s: [["H", "100,80 320,80 320,110 100,110", "golge"], ["T", 365, 98, "d = 30", 10, "start"]] },
        { t: "Pencere boşlukları da içe gömülü: sol ve üst kenarlarında ince gölge.", s: [["H", "120,120 170,120 170,128 128,128 128,180 120,180", "golge"], ["H", "230,120 280,120 280,128 238,128 238,180 230,180", "golge"]] }
      ],
      m: [["Geleneksel ışık", "Sol üstten, planda ve görünüşte 45°."], ["Gölge derinliği", "45° kabulde gölge boyu = çıkıntı derinliği."], ["Gerçek gölge boyu", "L = h ÷ tan(α), α güneş yükseklik açısı."], ["Gölge yönü", "Güneş azimutunun tam tersi (180° fark)."]],
      kv: [["Öz gölge", "Cismin ışık almayan yüzü."], ["Düşen gölge", "Cismin başka bir yüzeye bıraktığı gölge."], ["Güneş yükseklik açısı", "Güneşin ufukla yaptığı açı."], ["Azimut", "Güneşin kuzeyden saat yönünde ölçülen yön açısı."]],
      o: ["Güney cephesindeki saçağın gölgesi görünüşte 1,20 m çizilmiş. Saçak kaç metre dışarı taşıyor (45° kabulüyle)?", "45° kabulünde gölge yüksekliği saçak derinliğine eşittir; saçak 1,20 m taşıyor. Gerçek güneş açısıyla yaz öğlesinde gölge çok daha uzun olur (yüksek güneş), kışın daha kısa."],
      t: [
        ["Mimari görünüşte geleneksel ışık yönü nedir?", ["Sol üstten 45°", "Sağ alttan 30°", "Tam tepeden", "Arkadan", "Sağdan yatay"], 0, "Gelenek ışığın sol üstten 45° geldiğini kabul eder."],
        ["45° kabulüyle 80 cm dışarı taşan bir balkon cephede ne kadar yüksek gölge bırakır?", ["80 cm", "40 cm", "160 cm", "113 cm", "57 cm"], 0, "45° kabulde gölge boyu çıkıntı derinliğine eşittir."],
        ["Güneş yükseklik açısı 45° iken 10 m yüksekliğindeki bir direğin gölge boyu nedir?", ["10 m", "5 m", "20 m", "14,1 m", "7,1 m"], 0, "L = 10 ÷ tan 45° = 10 m."],
        ["Cismin ışık almayan kendi yüzüne ne denir?", ["Öz gölge", "Düşen gölge", "Yansıma", "Kontur", "Siluet"], 0, "Kendi yüzündeki karanlık öz gölgedir."],
        ["Güneşin azimutu 135° iken gölge hangi yöne düşer?", ["315°", "135°", "45°", "225°", "90°"], 0, "Gölge güneşin tersine, 135 + 180 = 315° yönüne düşer."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Ölçekli plan okuma", konu: "Ölçek ve ölçülendirme",
      olay: "Sana 1/200 basılmış bir konut planı verildi. Salonun iç ölçülerini cetvelle 2,6 cm × 2,1 cm ölçtün. Pafta sonradan %50 küçültülerek A4’e basılmış ve üzerindeki grafik ölçek kaybolmuş.\nAyrıca planda bir duvarın uzunluğu 4,20 yazıyor, ama zincir ölçülerin toplamı 4,15 çıkıyor.",
      soru: ["Küçültmeden sonra baskının gerçek ölçeği nedir?", "Salonun gerçek iç ölçüleri ve net alanı nedir?", "Ölçü çelişkisini nasıl çözersin?"],
      cozum: [["Ölçek", "%50 küçültme ölçek paydasını ikiye katlar: 1/200 → 1/400."], ["Gerçek ölçüler", "2,6 cm × 400 = 1040 cm = 10,40 m ve 2,1 cm × 400 = 8,40 m; net alan ≈ 87,4 m². (Bu büyüklük konut salonu için olağandışı; ölçeğin yeniden doğrulanması gerekir.)"], ["Doğrulama", "Bilinen bir ölçüyle (ör. 0,90 m kapı) ölçeği kontrol et; grafik ölçek yoksa bu en güvenli yoldur."], ["Çelişki", "Toplam ölçü ile zincirin farkı (5 cm) hangi ölçünün bağlayıcı olduğu belirlenerek giderilir; proje müellifine sorulur, revizyon yapılır."]],
      kontrol: ["Ölçek değişimini doğru hesapladım", "Gerçek ölçüleri ve alanı buldum", "Ölçeği bilinen bir ölçüyle doğrulamayı önerdim", "Ölçü çelişkisi için revizyon önerdim"] },
    { ad: "Kesit ve görünüş tutarlılığı", konu: "Dik izdüşüm, kesit",
      olay: "İki katlı bir yapının kesitinde kat yüksekliği 3,00 m, pencere parapeti 0,90 m ve lento 2,40 m çizilmiş. Güney görünüşünde ise aynı pencerelerin alt kenarı +1,00, üst kenarı +2,30 kotunda.\nZemin kat bitmiş döşemesi ±0,00.",
      soru: ["Görünüşle kesit arasındaki çelişkileri bul.", "Doğru görünüş kotlarını yaz.", "Bu hatanın tekrarlanmaması için çizim yöntemi öner."],
      cozum: [["Çelişki", "Kesitte parapet +0,90, görünüşte +1,00; kesitte lento +2,40, görünüşte +2,30."], ["Doğru kotlar", "Zemin kat: pencere alt +0,90, üst +2,40. Birinci kat (kat yüksekliği 3,00): alt +3,90, üst +5,40."], ["Yöntem", "Görünüş ve kesiti aynı kot çizgilerine hizalı çiz; CAD’de ortak bir kot katmanı kullan, projeksiyon çizgileriyle taşı."]],
      kontrol: ["İki çelişkiyi buldum", "Birinci kat kotlarını kat yüksekliğiyle hesapladım", "Hizalı çizim yöntemi önerdim"] },
    { ad: "Saçak gölgesi", konu: "Gölge çizimi",
      olay: "Ankara’da güneye bakan bir sınıfın penceresi 1,60 m yüksekliğinde. Pencerenin üst kenarından 0,30 m yukarıda bir saçak yapılacak. Yazın öğle güneşi yaklaşık 73°, kışın yaklaşık 27° yükseklikte.",
      soru: ["Yaz öğlesinde pencerenin tamamını gölgede bırakmak için saçak en az ne kadar dışarı taşmalı?", "Bu saçak kış öğlesinde pencereye güneş girmesini engeller mi?", "Görünüşte 45° kabulüyle bu saçağın gölgesi ne kadar çizilir?"],
      cozum: [["Yaz", "Saçak altından pencere altına düşey mesafe 0,30 + 1,60 = 1,90 m. Gerekli taşma d = 1,90 ÷ tan 73° ≈ 1,90 ÷ 3,27 ≈ 0,58 m."], ["Kış", "0,58 m saçağın kışın gölgelediği yükseklik d × tan 27° ≈ 0,58 × 0,51 ≈ 0,30 m: yalnız saçak altındaki 30 cm’lik duvar; pencere tamamen güneş alır."], ["Görünüş", "45° kabulde gölge yüksekliği taşma kadar: ≈ 0,58 m."]],
      kontrol: ["Düşey mesafeyi saçak yüksekliğini katarak hesapladım", "tan ile taşmayı buldum", "Kış durumunu kontrol ettim", "45° kabulünü ayrı değerlendirdim"] }
  ]
};
