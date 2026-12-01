/* Yapı Fiziği · 3. sınıf */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.fizik = {
  ad: "Yapı Fiziği", yil: 3, renk: "#2E5E78",
  ozet: "Yapının ısı, nem, ışık ve sesle ilişkisi: ısı geçişi ve U değeri, yoğuşma, güneş kontrolü ve pasif tasarım, gün ışığı, ses yalıtımı ve oda akustiği. Hesaplarını Atölye’nin U değeri ve güneş araçlarıyla dene.",
  kitap: [
  { b: "Isı ve nem", k: [
    { ad: "Isı geçişi ve U değeri",
      a: "Isı her zaman sıcaktan soğuğa akar: iletim (katı malzemenin içinden), taşınım (hava ve suyun hareketiyle) ve ışınım (yüzeyler arası elektromanyetik dalgalarla). Bir duvarın ısıyı ne kadar geçirdiğini U değeri (W/m²K) anlatır: 1 m² yüzeyden, iç ve dış arasında 1 K sıcaklık farkı varken geçen ısı. U ne kadar küçükse yapı o kadar iyi yalıtılmıştır. Katmanlı bir duvarda her katmanın ısıl direnci R = d / λ’dır; dirençler toplanır, iç ve dış yüzey dirençleri de eklenir ve U = 1 / ΣR bulunur.",
      alt: [["λ (ısı iletkenlik)", "Malzemenin ısıyı iletme yeteneği (W/mK). Betonarme ≈ 2,5, tuğla ≈ 0,3–0,5, gazbeton ≈ 0,1–0,2, ısı yalıtım malzemeleri ≈ 0,03–0,04 W/mK."], ["Yüzey dirençleri", "Dış duvarda iç yüzey Rsi ≈ 0,13, dış yüzey Rse ≈ 0,04 m²K/W alınır."], ["TS 825", "Türkiye’de binalarda ısı yalıtımı kuralları standardı. İller iklim (derece-gün) bölgelerine ayrılır ve her bölge için duvar, çatı, döşeme ve pencere U değerlerine üst sınır konur."]],
      cz: [
        { t: "Katmanlı bir dış duvar: içten dışa sıva, tuğla, yalıtım, sıva.", s: [["R", 140, 40, 6, 180, "i"], ["H", "146,40 216,40 216,220 146,220", "tugla"], ["H", "216,40 246,40 246,220 216,220", "yalitim"], ["R", 246, 40, 6, 180, "k"], ["T", 100, 30, "iç 20 °C", 11], ["T", 310, 30, "dış 0 °C", 11]] },
        { t: "Sıcaklık duvar içinde düşer: düşüş en çok direnci en büyük katmanda (yalıtımda) olur.", s: [["P", "100,70 140,72 146,74 216,95 246,180 252,182 300,184", "v"], ["T", 300, 200, "sıcaklık profili", 10]] },
        { t: "Her katmanın direnci R = d / λ. Dirençler toplanır.", s: [["T", 181, 236, "R₁ = 0,19 / 0,45", 9], ["T", 231, 250, "R₂ = 0,08 / 0,04", 9]] },
        { t: "U = 1 / (Rsi + ΣR + Rse). Bu duvar için U ≈ 0,38 W/m²K.", s: [["T", 200, 18, "U = 1 / ΣR ≈ 0,38", 13]] }
      ],
      m: [["U", "U = 1 / (Rsi + Σ d/λ + Rse) [W/m²K]."], ["Yüzey dirençleri", "Duvarda Rsi = 0,13, Rse = 0,04 m²K/W."], ["Isı kaybı", "Q = U × A × ΔT [W]."], ["TS 825", "İklim bölgesine göre en büyük U değerleri; güncel sürümü kontrol et."]],
      kv: [["U değeri", "Isıl geçirgenlik katsayısı (W/m²K)."], ["λ", "Isı iletkenlik katsayısı (W/mK)."], ["R", "Isıl direnç (m²K/W)."], ["Derece-gün", "Isıtma ihtiyacını anlatan iklim göstergesi."], ["Isı köprüsü", "Isının yalıtımı atlayarak geçtiği bölge."]],
      o: ["120 m² dış duvarı olan bir evde duvarın U değeri 1,4’ten 0,4 W/m²K’ye düşürülüyor. İç 20 °C, dış 0 °C iken anlık ısı kaybı ne kadar azalır?", "Q = U × A × ΔT. Önce 1,4 × 120 × 20 = 3360 W, sonra 0,4 × 120 × 20 = 960 W. Kayıp 2400 W azalır (yaklaşık %71)."],
      t: [
        ["U değeri küçüldükçe ne olur?", ["Yapı elemanı daha iyi yalıtılmış olur", "Isı kaybı artar", "Duvar ağırlaşır", "Yoğuşma kesin artar", "Ses yalıtımı azalır"], 0, "Küçük U daha az ısı geçişi demektir."],
        ["8 cm kalınlığında, λ = 0,040 W/mK olan yalıtımın ısıl direnci nedir?", ["2,0 m²K/W", "0,32 m²K/W", "0,5 m²K/W", "3,2 m²K/W", "20 m²K/W"], 0, "R = 0,08 / 0,040 = 2,0."],
        ["U = 0,5 W/m²K, alan 50 m², sıcaklık farkı 20 K ise ısı kaybı nedir?", ["500 W", "50 W", "2000 W", "1000 W", "250 W"], 0, "Q = 0,5 × 50 × 20 = 500 W."],
        ["Türkiye’de binalarda ısı yalıtımı kurallarını belirleyen standart hangisidir?", ["TS 825", "TS 500", "TS 9111", "TBDY 2018", "TS EN 1991"], 0, "TS 825."],
        ["Aşağıdaki malzemelerden hangisinin ısı iletkenliği en düşüktür?", ["EPS ısı yalıtımı", "Betonarme", "Granit", "Çimento harcı", "Dolu tuğla"], 0, "Yalıtım malzemeleri ≈ 0,035–0,04 W/mK."]
      ] },
    { ad: "Nem ve yoğuşma",
      a: "Hava, sıcaklığına bağlı olarak belirli bir miktar su buharı taşıyabilir. Bu havayı soğutursan bir noktada buhar sıvıya döner: bu sıcaklığa çiğ noktası denir. 20 °C ve %60 bağıl nemli bir odanın çiğ noktası yaklaşık 12 °C’dir; bu yüzden iç yüzeyi 12 °C’nin altına düşen bir duvar ya da pencerede yoğuşma ve küf görülür. Yoğuşma yüzeyde ya da duvarın içinde (kütle içinde) olabilir. Doğru katman sırası, buhar dengeleyici ve iyi havalandırma bu riski önler.",
      alt: [["Yüzey yoğuşması", "Isı köprülerinde, yalıtımsız kolon-kiriş önlerinde ve tek camlı pencerelerde iç yüzey soğur; nem yoğuşur."], ["Kütle içi yoğuşma", "Buhar duvarın içinden geçerken soğuk bir katmanda çiğ noktasının altına düşerse içeride yoğuşur. Glaser yöntemi bu riski hesapla gösterir."], ["Katman sırası ilkesi", "İç tarafta buhara daha dirençli, dış tarafta daha geçirgen katmanlar: buhar içeri girmeden durdurulur ya da dışarı kolayca çıkar."]],
      kv: [["Bağıl nem", "Havadaki buharın, o sıcaklıkta taşıyabileceği en çok buhara oranı."], ["Çiğ noktası", "Havanın buharla doyduğu ve yoğuşmanın başladığı sıcaklık."], ["Buhar dengeleyici", "Buhar geçişini sınırlayan katman."], ["Glaser yöntemi", "Duvar içindeki yoğuşma riskini hesaplayan grafik yöntem."]],
      o: ["Yeni pencereleri takılan ve hiç havalandırılmayan bir evde köşelerde küf başladı. Eski pencerelerle bu sorun yoktu. Neden?", "Eski pencereler sızdırdığı için hava doğal yolla değişiyordu. Yeni sızdırmaz pencerelerle iç nem yükseldi ve soğuk köşelerde (ısı köprüsü) çiğ noktasının altına düşen yüzeylerde yoğuşma başladı. Çözüm: düzenli ve kontrollü havalandırma, köşelerde ısı köprüsünü azaltmak."],
      t: [
        ["Havanın buharla doyduğu sıcaklığa ne denir?", ["Çiğ noktası", "Kaynama noktası", "Donma noktası", "Erime noktası", "Kritik sıcaklık"], 0, "Çiğ noktasında yoğuşma başlar."],
        ["20 °C ve %60 nemli bir odada iç yüzey sıcaklığı hangisi olursa yoğuşma riski vardır?", ["10 °C", "15 °C", "18 °C", "20 °C", "22 °C"], 0, "Çiğ noktası ≈ 12 °C; 10 °C’lik yüzeyde yoğuşma olur."],
        ["Duvarın içinde oluşan yoğuşmayı hesaplamak için kullanılan yöntem hangisidir?", ["Glaser yöntemi", "Sabine formülü", "Blondel bağıntısı", "Kütle yasası", "Haversine formülü"], 0, "Glaser buhar basıncı ve doyma basıncını karşılaştırır."],
        ["Buhar dengeleyici genellikle yalıtımın hangi tarafına konur?", ["Sıcak (iç) tarafına", "Soğuk (dış) tarafına", "Ortasına", "Hiç konmaz", "Toprağa"], 0, "Buhar sıcak taraftan girer; orada durdurulur."],
        ["Yalıtımsız bir kolonun iç yüzeyinde küf oluşmasının nedeni nedir?", ["Isı köprüsü nedeniyle yüzeyin soğuyup yoğuşma olması", "Kolonun ağırlığı", "Betonun rengi", "Deprem", "Ses"], 0, "Soğuk yüzeyde nem yoğuşur."]
      ] }
  ] },
  { b: "Güneş, ışık ve ses", k: [
    { ad: "Güneş kontrolü ve pasif tasarım",
      a: "Güneş kışın bedava bir ısıtıcı, yazın ise istenmeyen bir yüktür. Kuzey yarımkürede güney cephesi kışın alçak güneşi alır, yazın yüksek güneşi kolayca keser: doğru boyutlandırılmış yatay bir saçak bunu sağlar. Doğu ve batı cephelerinde güneş alçaktan gelir; yatay saçak yetmez, düşey ya da hareketli güneş kırıcılar gerekir. Pasif tasarım; yönlenme, kütle (termal kütle), yalıtım, doğal havalandırma ve gölgeleme ile mekanik sistem ihtiyacını azaltmaktır.",
      alt: [["Güneş geometrisi", "Öğle güneşinin yüksekliği ≈ 90° − enlem ± güneş sapma açısı (21 Haziran’da +23,44°, 21 Aralık’ta −23,44°, ekinokslarda 0°)."], ["Termal kütle", "Ağır malzemeler (beton, taş) gündüz ısıyı depolayıp gece bırakır; gece-gündüz farkı büyük iklimlerde etkilidir."], ["Doğal havalandırma", "Karşılıklı açıklıklarla çapraz havalandırma ve sıcak havanın yükselmesiyle baca etkisi."]],
      cz: [
        { t: "Güney cephesinde bir pencere ve üstünde yatay saçak (kesit).", s: [["H", "250,30 270,30 270,230 250,230", "tugla"], ["L", 250, 90, 250, 170, "s"], ["R", 252, 90, 16, 80, "i"], ["H", "190,82 270,82 270,90 190,90", "beton"], ["L", 0, 230, 400, 230, "k"], ["T", 360, 140, "İÇ", 12]] },
        { t: "Yaz öğlesi (Ankara ≈ 73°): yüksek güneş saçakla kesilir, pencere gölgede.", s: [["L", 160, -15, 190, 86, "v"], ["L", 220, -15, 250, 86, "v"], ["T", 120, 20, "yaz 73°", 11]] },
        { t: "Kış öğlesi (≈ 27°): alçak güneş saçağın altından içeri girer ve odayı ısıtır.", s: [["L", 40, 92, 250, 200, "y"], ["L", 60, 70, 250, 168, "y"], ["L", 250, 168, 330, 210, "y"], ["T", 60, 120, "kış 27°", 11]] },
        { t: "İçerideki ağır döşeme (termal kütle) gündüz ısıyı depolar, gece bırakır.", s: [["H", "270,220 380,220 380,230 270,230", "beton"], ["T", 325, 212, "termal kütle", 10]] }
      ],
      m: [["Öğle güneşi", "α ≈ 90° − enlem + δ (δ: +23,44° yaz, −23,44° kış gündönümü)."], ["Güney cephe", "Yatay saçak etkilidir."], ["Doğu ve batı", "Düşey ya da hareketli güneş kırıcı gerekir."], ["Saçak boyu", "d = h ÷ tan α (h: gölgelenecek düşey yükseklik)."]],
      kv: [["Pasif tasarım", "Mekanik sistem yerine mimari kararlarla iklimlendirme."], ["Termal kütle", "Isıyı depolayıp geciktiren ağır malzeme."], ["Güneş kırıcı", "Güneşi kesen yatay, düşey ya da hareketli eleman."], ["Çapraz havalandırma", "Karşılıklı açıklıklar arasında hava akışı."]],
      o: ["Batıya bakan bir ofiste öğleden sonra aşırı ısınma ve göz kamaşması var. Binada güneye bakan pencerelerde saçak işe yarıyor. Batı cephesi için ne önerirsin?", "Batı güneşi alçak ve yataya yakın gelir; yatay saçak bunu kesemez. Düşey kanatlı ya da hareketli dış güneş kırıcılar, dış jaluziler, düşük güneş enerjisi geçirgenlikli cam ve ağaçlandırma öner. İç perde ısıyı içeride tuttuğu için dış gölgeleme daha etkilidir."],
      t: [
        ["Ankara (≈ 40° K) için 21 Haziran öğle güneşi yaklaşık kaç derecedir?", ["73°", "50°", "27°", "90°", "40°"], 0, "90 − 40 + 23,44 ≈ 73°."],
        ["Batı cephesinde güneş kontrolü için en etkili çözüm hangisidir?", ["Düşey ya da hareketli dış güneş kırıcı", "Yalnız yatay saçak", "İç perde", "Daha büyük pencere", "Koyu renk duvar"], 0, "Alçak açılı batı güneşi düşey ya da hareketli elemanlarla kesilir."],
        ["Termal kütlenin işlevi nedir?", ["Isıyı depolayıp gecikmeyle bırakmak", "Isıyı hızla iletmek", "Sesi artırmak", "Nemi artırmak", "Yükü azaltmak"], 0, "Ağır malzeme sıcaklık dalgalanmalarını yumuşatır."],
        ["Güney penceresinde 1,5 m düşey yüksekliği yaz öğlesi (α = 72°) gölgelemek için saçak ne kadar olmalı?", ["≈ 0,49 m", "≈ 1,5 m", "≈ 4,6 m", "≈ 0,15 m", "≈ 2,0 m"], 0, "d = 1,5 ÷ tan 72° ≈ 1,5 ÷ 3,08 ≈ 0,49 m."],
        ["Dış gölgelemenin iç perdeden daha etkili olmasının nedeni nedir?", ["Güneş ısısını cam içeri girmeden keser", "Daha ucuzdur", "Rengi koyudur", "Yönetmelik zorunluluğudur", "Sesi keser"], 0, "İç perde camdan geçen ısıyı içeride tutar."]
      ] },
    { ad: "Gün ışığı ve aydınlatma",
      a: "Gün ışığı hem enerji tasarrufu hem de insan sağlığı ve konforu için önemlidir. Bir pencerenin etkisi derinlikle hızla azalır: kabaca pencere üst kotunun 2–2,5 katı derinliğe kadar mekân gün ışığıyla aydınlık kalır. Yüksek pencereler, açık renkli yüzeyler, ışık rafları ve tepe pencereleri ışığı daha derine taşır. Ama doğrudan güneş kamaşma ve aşırı ısınma da getirir; iyi tasarım ışığı yaymayı ve kontrol etmeyi birlikte düşünür.",
      alt: [["Gün ışığı faktörü", "İç mekândaki bir noktadaki aydınlık düzeyinin, açık ve kapalı bir gökyüzü altında dışarıdaki yatay aydınlığa oranı (%). Genel bir hedef olarak ortalama %2 ve üstü iyi aydınlatılmış bir mekân sayılır."], ["Kuzey ışığı", "Kuzey yarımkürede kuzeyden gelen ışık doğrudan güneş içermez, gün boyu dengelidir; atölyeler ve çizim salonları bu yüzden kuzey ışığını sever."], ["Aydınlık düzeyleri", "Genel ofis ve okuma ≈ 300–500 lüks, teknik çizim ≈ 750 lüks, koridor ≈ 100 lüks; değerler ilgili standartlarda verilir."]],
      kv: [["Lüks", "Aydınlık düzeyi birimi (lümen/m²)."], ["Gün ışığı faktörü", "İç aydınlığın dış aydınlığa yüzde oranı."], ["Kamaşma", "Görüşü bozan aşırı parlaklık farkı."], ["Işık rafı", "Işığı tavana yansıtarak derine taşıyan yatay eleman."]],
      o: ["9 m derinliğinde bir sınıfta pencere yalnız bir yanda ve üst kotu 2,60 m. Arka sıralar karanlık. Ne önerirsin?", "Kabaca 2,6 × 2–2,5 ≈ 5,2–6,5 m derinlik aydınlık kalır; arka 3 m karanlıktır. Pencere üst kotunu yükselt, ışık rafı ekle, tavanı ve arka duvarı açık renk yap, mümkünse karşı duvara yüksek pencere (çapraz ışık) ya da çatıda tepe pencere aç."],
      t: [
        ["Pencere üst kotu 3 m ise gün ışığının etkili olduğu derinlik kabaca ne kadardır?", ["6–7,5 m", "1–2 m", "15–20 m", "3 m", "30 m"], 0, "Pencere üst kotunun ≈ 2–2,5 katı."],
        ["Çizim atölyeleri için neden kuzey ışığı tercih edilir?", ["Doğrudan güneş içermez, gün boyu dengelidir", "Daha sıcaktır", "Daha parlaktır", "Daha ucuzdur", "Renkleri değiştirir"], 0, "Kuzey ışığı yaygın ve kamaşmasızdır."],
        ["Aydınlık düzeyinin birimi nedir?", ["Lüks", "Desibel", "Watt", "Kelvin", "Kandela/m"], 0, "Lüks = lümen/m²."],
        ["Işığı tavana yansıtıp mekânın derinlerine taşıyan eleman hangisidir?", ["Işık rafı", "Lento", "Denizlik", "Parapet", "Saçak oluğu"], 0, "Işık rafı ışığı yeniden dağıtır."],
        ["Teknik çizim yapılan bir masa için hangi aydınlık düzeyi daha uygundur?", ["≈ 750 lüks", "≈ 50 lüks", "≈ 100 lüks", "≈ 5000 lüks", "≈ 20 lüks"], 0, "Ayrıntılı görsel iş yüksek aydınlık ister."]
      ] },
    { ad: "Ses yalıtımı ve oda akustiği",
      a: "Akustikte iki farklı sorun vardır ve sık karıştırılır. Ses yalıtımı, sesin bir mekândan ötekine geçmesini önlemektir: kütle, sızdırmazlık ve ayrık (çift) katmanlar ister. Oda akustiği ise sesin mekânın içinde nasıl davrandığıdır: yankı süresi, yansımalar ve anlaşılırlık. Yumuşak, gözenekli yutucu malzemeler odanın yankısını azaltır ama sesi duvardan geçirmeye karşı tek başına pek işe yaramaz. Bir derslik iyi yalıtılmış ama yankılı, ya da yankısız ama komşusunun sesini duyan bir oda olabilir.",
      alt: [["Kütle yasası", "Tek katmanlı bir duvarda kütle iki katına çıkınca ses yalıtımı kabaca 6 dB artar. Bu yüzden çift katmanlı, arası boşluklu ve yalıtım dolgulu sistemler daha verimlidir."], ["Yankı süresi", "Ses kesildikten sonra ses düzeyinin 60 dB düşmesi için geçen süre. Sabine formülü: T = 0,161 × V / A (V: hacim m³, A: toplam yutuculuk m²)."], ["Darbe sesi", "Adım ve düşen eşya sesi döşemeden yapıya yayılır; yüzer döşeme ve esnek kaplamalarla azaltılır."]],
      kv: [["Ses yalıtımı", "Sesin bir mekândan ötekine geçişinin önlenmesi."], ["Yankı süresi", "Ses düzeyinin 60 dB düşmesi için geçen süre."], ["Yutuculuk katsayısı (α)", "Yüzeyin yuttuğu ses enerjisinin oranı (0–1)."], ["Desibel (dB)", "Ses düzeyinin logaritmik birimi."], ["Kütle yasası", "Kütle iki katına çıkınca yalıtımın ≈ 6 dB artması."]],
      o: ["300 m³ hacimli bir derslikte toplam yutuculuk 40 m². Yankı süresini hesapla ve konuşma için uygun mu değerlendir.", "T = 0,161 × 300 / 40 ≈ 1,2 s. Konuşma odaklı bir derslik için genellikle ≈ 0,6–0,8 s hedeflenir; yankı fazla. Tavana ve arka duvara yutucu paneller ekleyerek A’yı ≈ 70 m²’ye çıkarırsan T ≈ 0,7 s olur."],
      t: [
        ["Tek katmanlı bir duvarın kütlesi iki katına çıkarsa ses yalıtımı yaklaşık ne kadar artar?", ["6 dB", "2 dB", "20 dB", "60 dB", "Hiç"], 0, "Kütle yasası ≈ 6 dB."],
        ["Sabine formülünde yankı süresi nasıl hesaplanır?", ["T = 0,161 × V / A", "T = A / V", "T = V × A", "T = 0,161 × A / V", "T = 1 / U"], 0, "Hacim büyüdükçe artar, yutuculuk arttıkça azalır."],
        ["Gözenekli yumuşak yutucu paneller öncelikle neyi iyileştirir?", ["Oda akustiğini (yankıyı)", "Komşu odaya ses geçişini tamamen", "Isı yalıtımını", "Yangın dayanımını", "Taşıyıcılığı"], 0, "Yutucular yankıyı azaltır; yalıtım kütle ve sızdırmazlık ister."],
        ["Adım seslerinin alt kata iletilmesini azaltan çözüm hangisidir?", ["Yüzer döşeme", "Koyu boya", "Büyük pencere", "Asma tavansız döşeme", "Daha sert kaplama"], 0, "Esnek tabaka darbe sesini keser."],
        ["Konuşma için tasarlanan bir derslikte uygun yankı süresi yaklaşık ne kadardır?", ["0,6–0,8 s", "3–4 s", "0,05 s", "2–2,5 s", "10 s"], 0, "Konuşma anlaşılırlığı için kısa yankı istenir."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Duvarın U değeri ve TS 825", konu: "Isı geçişi",
      olay: "Bir dış duvar şu katmanlardan oluşuyor (içten dışa): 2 cm iç sıva (λ = 0,70), 19 cm yatay delikli tuğla (λ = 0,45), 5 cm EPS (λ = 0,040), 3 cm dış sıva (λ = 0,87). Rsi = 0,13, Rse = 0,04 m²K/W.\nProjenin bulunduğu bölgede duvar için izin verilen en büyük U değeri 0,40 W/m²K kabul ediliyor (bölgenin güncel değerini TS 825’ten kontrol et).",
      soru: ["Duvarın U değerini hesapla.", "Sınırı sağlıyor mu?", "Sağlamıyorsa EPS kalınlığını ne kadar artırmalısın?"],
      cozum: [["Dirençler", "Sıva 0,02/0,70 = 0,029; tuğla 0,19/0,45 = 0,422; EPS 0,05/0,040 = 1,25; dış sıva 0,03/0,87 = 0,034."], ["Toplam", "ΣR = 0,13 + 0,029 + 0,422 + 1,25 + 0,034 + 0,04 = 1,905 m²K/W; U = 1/1,905 ≈ 0,52 W/m²K."], ["Kontrol", "0,52 > 0,40: sınırı sağlamıyor."], ["Gerekli EPS", "U = 0,40 için ΣR = 2,5; eksik 2,5 − 1,905 = 0,595 m²K/W → ek EPS 0,595 × 0,040 ≈ 0,024 m. Toplam ≈ 7,4 cm; piyasada 8 cm seçilir (U ≈ 0,38)."]],
      kontrol: ["Her katmanın direncini doğru hesapladım", "Yüzey dirençlerini ekledim", "Sınırla karşılaştırdım", "Gerekli ek kalınlığı bulup piyasa kalınlığına yuvarladım"] },
    { ad: "Derslik akustiği", konu: "Ses ve akustik",
      olay: "12 × 8 m tabanlı, 3,5 m yüksekliğinde bir derslik. Yüzeyler: beton tavan (α ≈ 0,02), sıvalı duvarlar (α ≈ 0,03), ahşap parke döşeme (α ≈ 0,10), 20 m² cam (α ≈ 0,04). Hedef yankı süresi ≈ 0,7 s. Kapı 0,90 × 2,10 m (yutuculuğu ihmal et).",
      soru: ["Mevcut yankı süresini Sabine ile yaklaşık hesapla.", "Hedef için gereken toplam yutuculuğu bul.", "Nereye, ne tür malzeme eklersin?"],
      cozum: [["Hacim ve alanlar", "V = 12 × 8 × 3,5 = 336 m³. Tavan 96 m², döşeme 96 m², duvarlar 2 × (12 + 8) × 3,5 = 140 m² − 20 m² cam = 120 m²."], ["Yutuculuk", "A = 96 × 0,02 + 96 × 0,10 + 120 × 0,03 + 20 × 0,04 = 1,92 + 9,6 + 3,6 + 0,8 ≈ 15,9 m²."], ["Mevcut", "T = 0,161 × 336 / 15,9 ≈ 3,4 s: çok yankılı."], ["Hedef", "A = 0,161 × 336 / 0,7 ≈ 77 m²; ≈ 61 m² ek yutuculuk."], ["Öneri", "Tavana ≈ 70 m² yutucu asma tavan (α ≈ 0,8 → ≈ 56 m² ek, tavanın kendi katkısını çıkarınca net ≈ 54 m²) ve arka duvara yutucu panel (≈ 10 m², α ≈ 0,8). Ön duvar ve tavanın ön kısmı yansıtıcı kalsın ki öğretmenin sesi arkaya ulaşsın."]],
      kontrol: ["Hacmi ve yüzey alanlarını doğru hesapladım", "Toplam yutuculuğu buldum", "Gereken yutuculuğu hedef süreden çıkardım", "Malzemeyi yerleşimiyle birlikte önerdim"] }
  ]
};
