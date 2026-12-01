/* Taşıyıcı Sistemler · 3. sınıf */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.tasiyici = {
  ad: "Taşıyıcı Sistemler", yil: 3, renk: "#4E7A4A",
  ozet: "Mimarın bilmesi gereken statik: yükler ve yük yolu, kiriş ve kolon davranışı, betonarme çerçeve ve perdeler, deprem ve düzensizlikler, çelik ve ahşap, geniş açıklık sistemleri. Ön boyutları Atölye’nin hesap aracıyla dene.",
  kitap: [
  { b: "Yük ve eleman", k: [
    { ad: "Yükler ve yük yolu",
      a: "Her yapı, üzerine gelen yükleri en kısa ve kesintisiz yoldan zemine iletmek zorundadır. Yükler kalıcı (ölü) yükler, hareketli yükler, kar, rüzgâr ve deprem gibi etkilerden oluşur. Yük yolu döşemeden kirişe, kirişten kolona, kolondan temele ve zemine iner. Mimar için en önemli kural, bu yolun kesintisiz ve düşey olarak hizalı olmasıdır: üst kattaki bir kolonun alt katta bir kirişe oturması (kolon kaldırma) yük yolunu bozar ve deprem davranışını kötüleştirir.",
      alt: [["Kalıcı yükler (G)", "Yapının kendi ağırlığı: taşıyıcı elemanlar, duvarlar, kaplamalar, sabit donatı."], ["Hareketli yükler (Q)", "Kullanıma bağlı yükler: insanlar, eşya. Konut, ofis, okul ve arşivlerde değerleri farklıdır; ilgili yük standardından alınır."], ["Çevresel yükler", "Kar (bölgeye ve yüksekliğe bağlı), rüzgâr (yükseklik ve konuma bağlı), deprem (yapının kütlesine ve zemine bağlı yatay etki), sıcaklık değişimi."]],
      cz: [
        { t: "Döşeme yükü taşır ve kirişlere aktarır.", s: [["H", "60,60 340,60 340,72 60,72", "beton"], ["L", 120, 30, 120, 56, "v"], ["L", 200, 30, 200, 56, "v"], ["L", 280, 30, 280, 56, "v"], ["T", 200, 22, "yük", 10]] },
        { t: "Kirişler yükü kolonlara iletir.", s: [["H", "60,72 340,72 340,92 60,92", "beton"], ["L", 140, 82, 80, 82, "y"], ["L", 260, 82, 320, 82, "y"]] },
        { t: "Kolonlar yükü düşey olarak temele indirir.", s: [["H", "65,92 95,92 95,210 65,210", "beton"], ["H", "305,92 335,92 335,210 305,210", "beton"], ["L", 80, 120, 80, 190, "v"], ["L", 320, 120, 320, 190, "v"]] },
        { t: "Temel yükü zemine yayar. Yol kesintisiz ve hizalı olmalı.", s: [["H", "50,210 110,210 110,226 50,226", "beton"], ["H", "290,210 350,210 350,226 290,226", "beton"], ["L", 0, 210, 400, 210, "k"], ["H", "0,226 400,226 400,260 0,260", "toprak"]] }
      ],
      m: [["Yük yolu", "Döşeme → kiriş → kolon → temel → zemin."], ["Hizalı taşıyıcı", "Üst ve alt kat kolon ve perdeleri düşeyde aynı akslarda olmalı."], ["Yük standartları", "Yük değerleri ilgili TS / TS EN yük standartlarından alınır."], ["Deprem", "TBDY 2018’e göre yatay deprem etkisi."]],
      kv: [["Ölü yük (G)", "Yapının kalıcı öz ağırlığı."], ["Hareketli yük (Q)", "Kullanıma bağlı değişken yük."], ["Yük yolu", "Yükün zemine kadar izlediği taşıyıcı sıra."], ["Kolon kaldırma", "Kolonun alt katta kesilip kirişe oturtulması."]],
      o: ["Zemin katta geniş bir dükkân istendiği için üst katlardaki iki kolon zemin katta kaldırılıp kirişlere oturtulmak isteniyor. Ne dersin?", "Bu, yük yolunu kesen ciddi bir düzensizliktir; deprem davranışını kötüleştirir ve TBDY 2018’de düzensizlik olarak tanımlanır. Bunun yerine taşıyıcı sistemi bütün katlarda geniş açıklığa uygun kurmak (daha büyük aks aralığı, perdeler) ya da dükkânı mevcut aksları kullanarak tasarlamak gerekir. Karar mutlaka statik projeyle birlikte verilir."],
      t: [
        ["Yük yolunun doğru sırası hangisidir?", ["Döşeme → kiriş → kolon → temel → zemin", "Kolon → döşeme → kiriş → temel", "Temel → kolon → kiriş → döşeme", "Kiriş → döşeme → zemin → kolon", "Döşeme → temel → kolon → kiriş"], 0, "Yük yukarıdan aşağıya iner."],
        ["İnsanlar ve eşyalardan gelen yüke ne denir?", ["Hareketli yük", "Ölü yük", "Deprem yükü", "Rüzgâr yükü", "Isı yükü"], 0, "Kullanıma bağlı değişken yüktür."],
        ["Mimar açısından taşıyıcı sistemde en önemli kural hangisidir?", ["Taşıyıcıların düşeyde hizalı ve yük yolunun kesintisiz olması", "Kolonların renkli olması", "Bütün kirişlerin aynı yükseklikte olması zorunluluğu", "Kolonların yuvarlak olması", "Perde kullanılmaması"], 0, "Kesintisiz yük yolu güvenli davranışın temelidir."],
        ["Yapının öz ağırlığı hangi yük türüne girer?", ["Kalıcı (ölü) yük", "Hareketli yük", "Kar yükü", "Rüzgâr yükü", "Darbe yükü"], 0, "Kalıcı yükler yapının kendi ağırlığıdır."],
        ["Deprem etkisi yapıda öncelikle nasıl bir etkidir?", ["Yatay", "Yalnız düşey", "Yalnız ısı", "Yalnız nem", "Yalnız ses"], 0, "Deprem kütleye bağlı yatay atalet kuvvetleri doğurur."]
      ] },
    { ad: "Kiriş ve kolon davranışı",
      a: "Kiriş yükü eğilmeyle taşır: alt lifleri çekilir, üst lifleri basılır, orta bölgesinde kesme kuvveti etkilidir. Bu yüzden betonarme kirişte çekme bölgesine çelik donatı konur. Kirişin taşıma gücü yüksekliğiyle hızla artar; açıklık büyüdükçe kiriş yüksekliği de büyür (betonarmede kabaca açıklığın 1/10–1/12’si). Kolon ise basınçla çalışır; narin kolonlar burkulma riski taşır. Deprem bölgelerinde kolonun kirişten güçlü olması (güçlü kolon–zayıf kiriş) istenir: hasar kirişlerde oluşsun, kolonlar ayakta kalsın.",
      alt: [["Sehim", "Kirişin yük altında yaptığı düşey yer değiştirme. Uzun ve ince kirişlerde sehim, taşıma gücünden önce sınır olabilir."], ["Konsol", "Tek ucu ankastre, öteki ucu serbest kiriş. Üst lifleri çekilir; donatı üsttedir. Konsol uzunluğu arttıkça moment hızla büyür."], ["Burkulma", "Narin bir basınç elemanının yanal olarak aniden eğilmesi. Kolon boyu uzadıkça ve kesiti inceldikçe risk artar."]],
      cz: [
        { t: "İki ucundan mesnetli bir kiriş ve üzerinde yayılı yük.", s: [["R", 60, 100, 280, 30, "k"], ["P", "60,130 50,148 70,148", "k", 1], ["C", 340, 140, 9, "k"], ["L", 80, 70, 80, 96, "v"], ["L", 130, 70, 130, 96, "v"], ["L", 180, 70, 180, 96, "v"], ["L", 230, 70, 230, 96, "v"], ["L", 280, 70, 280, 96, "v"], ["L", 330, 70, 330, 96, "v"], ["L", 80, 70, 330, 70, "v"]] },
        { t: "Kiriş eğilir: üst lifler basılır, alt lifler çekilir.", s: [["A", 200, -150, 290, 236, 304, "g"], ["T", 200, 116, "basınç", 10], ["T", 200, 145, "", 10]] },
        { t: "Betonarmede çekme bölgesine (alta) çelik donatı konur.", s: [["L", 66, 124, 334, 124, "v"], ["T", 200, 160, "çekme · donatı", 10]] },
        { t: "Kiriş yüksekliği açıklığa bağlı: betonarmede h ≈ L/10–L/12.", s: [["D", 60, 100, 60, 130, "h", 14], ["D", 60, 175, 340, 175, "L", 10]] }
      ],
      m: [["Betonarme kiriş", "h ≈ L/10 (basit) – L/12 (sürekli)."], ["Çelik kiriş", "h ≈ L/20 – L/25 (profil ve yüke göre)."], ["Kolon (TBDY 2018)", "Kısa kenar ≥ 300 mm, kesit alanı ≥ 75 000 mm²; eksenel yük sınırı Nd ≤ 0,40 fck Ac."], ["Güçlü kolon–zayıf kiriş", "Deprem tasarım ilkesi."]],
      kv: [["Eğilme momenti", "Elemanı eğmeye çalışan iç kuvvet etkisi."], ["Kesme kuvveti", "Elemanı enine kaydırmaya çalışan iç kuvvet."], ["Sehim", "Kirişin düşey yer değiştirmesi."], ["Burkulma", "Narin basınç elemanının yanal olarak eğilmesi."], ["Konsol", "Tek ucu ankastre, öbür ucu serbest eleman."]],
      o: ["Bir konutta 2,5 m’lik bir balkon konsolu tasarlamak istiyorsun. Statik açıdan neye dikkat edersin?", "Konsolda en büyük moment ankastre uçtadır ve donatı üsttedir. 2,5 m oldukça uzundur; konsol kökünde yeterli yükseklik, arkasında dengeleyici bir döşeme ya da kiriş ve sehim kontrolü gerekir. Kararı statik proje müellifiyle ver; gerekirse balkonu kolonlarla destekle ya da derinliği azalt."],
      t: [
        ["Basit mesnetli bir kirişte düşey yük altında alt lifler nasıl çalışır?", ["Çekme", "Basınç", "Burulma", "Hiç zorlanmaz", "Kesme dışında bir şey olmaz"], 0, "Alt lifler çekilir, üst lifler basılır."],
        ["Betonarme kirişte çelik donatı neden konur?", ["Betonun zayıf olduğu çekme kuvvetlerini karşılamak için", "Ağırlık eklemek için", "Isı yalıtımı için", "Renk için", "Yangını önlemek için"], 0, "Beton basınçta güçlü, çekmede zayıftır."],
        ["6 m açıklıklı sürekli bir betonarme kiriş için ön boyut yüksekliği yaklaşık nedir?", ["50 cm", "15 cm", "120 cm", "25 cm", "200 cm"], 0, "600 / 12 = 50 cm."],
        ["Konsol kirişte asıl donatı nerede bulunur?", ["Üstte", "Altta", "Ortada", "Yanlarda", "Donatı gerekmez"], 0, "Konsolda üst lifler çekilir."],
        ["TBDY 2018’e göre dikdörtgen kolonun kısa kenarı en az kaç mm olmalıdır?", ["300", "200", "150", "250", "500"], 0, "Kısa kenar ≥ 300 mm ve alan ≥ 75 000 mm²."]
      ] }
  ] },
  { b: "Sistemler ve deprem", k: [
    { ad: "Betonarme çerçeve ve perdeler",
      a: "Türkiye’deki yapıların çoğu betonarme çerçeve sistemdir: kolonlar ve kirişler birbirine rijit bağlanarak hem düşey hem yatay yükleri taşır. Çerçeveler yatay yük altında esnektir; bu yüzden betonarme perdeler (perde duvarlar) eklenir. Perdeler yatay rijitliği büyük ölçüde artırır ve depremde katlar arası ötelemeyi azaltır. Perdeler planda simetrik ve yapının çevresine yakın yerleştirilmeli, merdiven ve asansör çekirdekleri de perde olarak değerlendirilmelidir.",
      alt: [["Aks düzeni", "Akslar planı düzenli bir ızgaraya böler. Düzenli aks, ekonomik ve öngörülebilir bir taşıyıcı sistem verir; mimari düzen de bu ızgarayla birlikte kurulur."], ["Perde yerleşimi", "Perdelerin planın bir köşesinde toplanması yapıyı depremde burulmaya zorlar. Simetrik ve çevresel yerleşim burulmayı azaltır."], ["Dilatasyon (derz)", "Uzun ya da farklı yükseklikte kütleler dilatasyon derzleriyle ayrı bloklara bölünür; bloklar birbirine çarpmayacak kadar aralıklı olmalıdır."]],
      cz: [
        { t: "Plan: 3 × 3 açıklıklı aks ızgarası.", s: [["L", 60, 40, 60, 220, "e"], ["L", 150, 40, 150, 220, "e"], ["L", 240, 40, 240, 220, "e"], ["L", 330, 40, 330, 220, "e"], ["L", 40, 60, 350, 60, "e"], ["L", 40, 120, 350, 120, "e"], ["L", 40, 180, 350, 180, "e"], ["L", 40, 210, 350, 210, "s"]] },
        { t: "Aks kesişimlerine kolonlar.", s: [["R", 54, 54, 12, 12, "k"], ["R", 144, 54, 12, 12, "k"], ["R", 234, 54, 12, 12, "k"], ["R", 324, 54, 12, 12, "k"], ["R", 54, 114, 12, 12, "k"], ["R", 144, 114, 12, 12, "k"], ["R", 234, 114, 12, 12, "k"], ["R", 324, 114, 12, 12, "k"], ["R", 54, 174, 12, 12, "k"], ["R", 144, 174, 12, 12, "k"], ["R", 234, 174, 12, 12, "k"], ["R", 324, 174, 12, 12, "k"]] },
        { t: "Perdeler çevrede ve simetrik: yatay rijitlik ve burulmaya karşı.", s: [["H", "95,54 115,54 115,66 95,66", "beton"], ["H", "275,174 295,174 295,186 275,186", "beton"], ["H", "54,80 66,80 66,100 54,100", "beton"], ["H", "324,140 336,140 336,160 324,160", "beton"], ["R", 94, 53, 22, 14, "v"], ["R", 274, 173, 22, 14, "v"], ["R", 53, 79, 14, 22, "v"], ["R", 323, 139, 14, 22, "v"]] },
        { t: "Aksları adlandır: harfler bir yönde, rakamlar öteki yönde.", s: [["T", 60, 32, "1", 11], ["T", 150, 32, "2", 11], ["T", 240, 32, "3", 11], ["T", 330, 32, "4", 11], ["T", 28, 64, "A", 11], ["T", 28, 124, "B", 11], ["T", 28, 184, "C", 11]] }
      ],
      m: [["Çerçeve", "Kolon ve kirişlerin rijit birleşimi."], ["Perde", "Yatay rijitliği artıran betonarme duvar; planda simetrik ve çevresel."], ["Çekirdek", "Merdiven ve asansör perdeleri birlikte çalışan bir çekirdek oluşturur."], ["Derz", "Farklı bloklar arasında çarpışmayı önleyen boşluk."]],
      kv: [["Aks", "Taşıyıcı elemanların hizalandığı referans çizgisi."], ["Perde duvar", "Yatay yük taşıyan betonarme duvar."], ["Rijitlik", "Yük altında şekil değiştirmeye direnç."], ["Göreli kat ötelemesi", "Bir katın alt ve üst döşemesi arasındaki yatay yer değiştirme farkı."], ["Dilatasyon derzi", "Bloklar arasındaki hareket boşluğu."]],
      o: ["Bir ofis binasında bütün perdeleri merdiven-asansör çekirdeğiyle birlikte planın kuzeydoğu köşesine toplamak istiyorsun. Ne sorun olur?", "Rijitlik merkezi kütle merkezinden uzaklaşır; depremde yapı burulur ve uzak köşedeki kolonlar aşırı zorlanır (burulma düzensizliği). Ek perdeleri planın karşı köşelerine ve çevreye simetrik dağıt ya da çekirdeği merkeze taşı."],
      t: [
        ["Betonarme perdenin yapıya en önemli katkısı nedir?", ["Yatay rijitliği artırması", "Isı yalıtımı", "Estetik", "Ses yalıtımı", "Daha az beton kullanımı"], 0, "Perdeler deprem ötelemesini azaltır."],
        ["Perdeler planda nasıl yerleştirilmelidir?", ["Simetrik ve çevreye yakın", "Bir köşede toplu", "Yalnız ortada tek bir duvar", "Rastgele", "Yalnız cephede bir yönde"], 0, "Simetrik ve çevresel yerleşim burulmayı azaltır."],
        ["Perdelerin bir köşede toplanması hangi düzensizliği doğurur?", ["Burulma düzensizliği", "Yumuşak kat", "Kısa kolon", "Zayıf kat", "Hiçbiri"], 0, "Rijitlik ve kütle merkezi ayrışır."],
        ["Farklı yükseklikteki kütleleri ayıran boşluğa ne denir?", ["Dilatasyon derzi", "Lento", "Hatıl", "Konsol", "Pandantif"], 0, "Derz blokların bağımsız hareketine izin verir."],
        ["Bir katın alt ve üst döşemesi arasındaki yatay yer değiştirme farkına ne denir?", ["Göreli kat ötelemesi", "Sehim", "Burkulma", "Zımbalama", "Rötre"], 0, "Deprem tasarımında sınırlandırılır."]
      ] },
    { ad: "Deprem ve düzensizlikler",
      a: "Türkiye bir deprem ülkesidir ve mimari kararlar deprem davranışını doğrudan belirler. Depremde zemin hareket eder, yapının kütlesi atalet nedeniyle bu harekete direnir ve yatay kuvvetler oluşur. Basit, simetrik, düzenli ve sürekli yapılar depremde daha öngörülebilir davranır. TBDY 2018, planda ve düşeyde düzensizlikleri tanımlar. Bunların başında burulma düzensizliği, yumuşak kat ve zayıf kat, taşıyıcı eleman süreksizliği (kolon kaldırma) ve kısa kolon gelir. Mimarın görevi bu düzensizlikleri baştan önlemektir.",
      alt: [["Yumuşak kat", "Bir katın rijitliğinin üst kata göre çok düşük olması. Tipik örnek: üst katları dolgu duvarlı, zemin katı dükkân camekânlı ve boş olan yapılar."], ["Kısa kolon", "Bant pencere ya da yarım kat dolgu duvar yüzünden kolonun serbest boyunun kısalması. Kısa kolon büyük kesme kuvveti çeker ve gevrek kırılır."], ["Çarpışma", "Bitişik yapılar arasında yeterli derz yoksa depremde birbirine çarparlar; özellikle döşemeler farklı kotta ise çok tehlikelidir."]],
      cz: [
        { t: "Dört katlı bir çerçeve: üst katlar dolgu duvarlı.", s: [["L", 20, 230, 380, 230, "k"], ["R", 100, 50, 200, 180, "k"], ["L", 100, 95, 300, 95, "k"], ["L", 100, 140, 300, 140, "k"], ["L", 100, 185, 300, 185, "k"], ["L", 200, 50, 200, 230, "k"], ["H", "100,50 300,50 300,185 100,185", "tugla"]] },
        { t: "Zemin kat boş: dükkân camekânı. Bu kat çok daha esnek kalır.", s: [["L", 110, 190, 190, 190, "s"], ["L", 210, 190, 290, 190, "s"], ["T", 200, 250, "zemin kat boş", 10]] },
        { t: "Depremde şekil değiştirme yumuşak katta toplanır: kolonlar zorlanır ve yapı çökebilir.", s: [["P", "100,230 125,185 325,185 300,230", "v"], ["L", 125, 185, 125, 50, "g"], ["L", 325, 185, 325, 50, "g"], ["L", 340, 120, 380, 120, "v"], ["T", 382, 110, "deprem", 10, "end"]] },
        { t: "Çözüm: zemin katta da perdeler ve daha rijit bir sistem; dolgu duvarların rijitlik farkını hesaba kat.", s: [["H", "100,185 120,185 120,230 100,230", "beton"], ["H", "280,185 300,185 300,230 280,230", "beton"]] }
      ],
      m: [["TBDY 2018", "Türkiye Bina Deprem Yönetmeliği; düzensizlikleri ve tasarım kurallarını tanımlar."], ["Plan düzensizlikleri", "Burulma, döşeme süreksizliği, planda çıkıntı, taşıyıcı eleman eksenlerinin paralel olmaması."], ["Düşey düzensizlikler", "Zayıf kat, yumuşak kat, taşıyıcı eleman süreksizliği."], ["Kısa kolon", "Bant pencere ve yarım duvarlarla oluşur; kaçınılmalıdır."]],
      kv: [["Yumuşak kat", "Rijitliği komşu kata göre belirgin düşük kat."], ["Zayıf kat", "Dayanımı komşu kata göre belirgin düşük kat."], ["Kısa kolon", "Serbest boyu kısıtlanmış, büyük kesme çeken kolon."], ["Burulma", "Rijitlik ve kütle merkezlerinin ayrışmasıyla oluşan dönme."], ["Süneklik", "Elemanın kırılmadan büyük şekil değiştirme yapabilmesi."]],
      gor: [["Zemin katı serbest bırakmak her zaman kötü mü?", [["Mimari bakış", "Açık, şeffaf ve kamusal bir zemin kat kentle iyi ilişki kurar."], ["Deprem bakışı", "Üst katlar dolu, zemin boşsa yumuşak kat oluşur; özellikle eski yapılarda çok sayıda çöküşün nedeni budur."]], "Zemin kat açık tasarlanabilir; ama taşıyıcı sistem (perdeler, kolon boyutları) bütün katlarda dengeli kurulmalı ve dolgu duvarların etkisi tasarımda hesaba katılmalıdır."]],
      t: [
        ["Üst katları dolgu duvarlı, zemin katı camekânlı yapılarda oluşan düzensizlik hangisidir?", ["Yumuşak kat", "Kısa kolon", "Burulma", "Çarpışma", "Zımbalama"], 0, "Zemin kat çok daha esnek kalır."],
        ["Bant pencere nedeniyle kolonun serbest boyunun kısalmasıyla oluşan sorun hangisidir?", ["Kısa kolon", "Yumuşak kat", "Burulma", "Sehim", "Burkulma"], 0, "Kısa kolon gevrek kesme kırılması yapar."],
        ["Depremde basit ve simetrik yapıların avantajı nedir?", ["Daha öngörülebilir davranış", "Daha pahalı olmaları", "Daha ağır olmaları", "Perde gerektirmemeleri", "Hiçbir avantajı yoktur"], 0, "Düzenli yapılar daha güvenli ve hesaplanabilir davranır."],
        ["Türkiye’de deprem tasarımını düzenleyen güncel yönetmelik hangisidir?", ["TBDY 2018", "TS 825", "TS 9111", "Otopark Yönetmeliği", "3194 sayılı Kanun"], 0, "Türkiye Bina Deprem Yönetmeliği 2018."],
        ["Elemanın kırılmadan büyük şekil değiştirme yapabilme yeteneğine ne denir?", ["Süneklik", "Rijitlik", "Gevreklik", "Sehim", "Rötre"], 0, "Sünek elemanlar enerji tüketir ve ani göçmeyi önler."]
      ] },
    { ad: "Çelik, ahşap ve geniş açıklıklar",
      a: "Betonarme dışında çelik ve ahşap da önemli taşıyıcı malzemelerdir. Çelik yüksek dayanımlı ve sünektir; ince kesitlerle büyük açıklıkları geçer, hızlı monte edilir ama yangına karşı korunmalıdır. Ahşap hafif, yenilenebilir ve karbonu depolar; lamine (CLT, glulam) ürünlerle çok katlı yapılar mümkün hâle geldi. Geniş açıklıklarda biçim taşıyıcılığa katılır: kemer ve kubbe basınçla, kablo ve membran çekmeyle, kafes sistemler çubuklarda eksenel kuvvetle, kabuklar ise eğrilikleriyle çalışır.",
      alt: [["Kafes kiriş", "Üçgenlerden oluşan, çubuklarında yalnız çekme ve basınç oluşan hafif sistem; çatı ve köprülerde yaygın."], ["Uzay kafes", "Üç boyutlu kafes; büyük açıklıklı salon ve hangar çatılarında."], ["Kablo ve membran", "Yalnız çekmeyle çalışır; hafiftir ama ankraj ve öngerme ister (stadyum çatıları, tente sistemleri)."], ["Kemer ve kabuk", "Biçim, basınç çizgisine yaklaştıkça eğilme azalır; ince kabuklar büyük açıklıkları geçebilir."]],
      cz: [
        { t: "Kafes kiriş: alt ve üst başlık.", s: [["L", 40, 160, 360, 160, "k"], ["L", 40, 160, 200, 80, "k"], ["L", 200, 80, 360, 160, "k"]] },
        { t: "Dikmeler ve diyagonaller: her göz bir üçgen.", s: [["L", 120, 160, 120, 120, "i"], ["L", 200, 160, 200, 80, "i"], ["L", 280, 160, 280, 120, "i"], ["L", 120, 160, 200, 80, "i"], ["L", 280, 160, 200, 80, "i"], ["L", 40, 160, 120, 120, "i"], ["L", 360, 160, 280, 120, "i"]] },
        { t: "Üst başlık basınç, alt başlık çekme taşır.", s: [["T", 110, 105, "basınç", 10], ["T", 290, 105, "basınç", 10], ["T", 200, 178, "çekme", 10]] },
        { t: "Mesnetler: bir ucu sabit, öteki kayıcı (genleşmeye izin verir).", s: [["P", "40,160 30,178 50,178", "k", 1], ["C", 360, 170, 9, "k"], ["L", 345, 180, 375, 180, "k"]] }
      ],
      m: [["Çelik", "Yüksek dayanım ve süneklik; yangın koruması gerekir."], ["Ahşap", "Hafif, yenilenebilir; glulam ve CLT ile çok katlı yapılar."], ["Kafes", "Çubuklarda eksenel kuvvet; üçgen biçim rijitlik verir."], ["Kablo ve membran", "Yalnız çekme; ankraj ve öngerme ister."]],
      kv: [["Kafes kiriş", "Üçgen gözlerden oluşan çubuk sistem."], ["Glulam", "Yapıştırılmış lamine ahşap kiriş."], ["CLT", "Çapraz katmanlı ahşap panel."], ["Kabuk", "İnce, eğrisel, biçimiyle taşıyan yüzey."], ["Öngerme", "Elemanı önceden gererek davranışını iyileştirme."]],
      o: ["40 m açıklıklı bir spor salonu çatısı tasarlıyorsun. Hangi sistemleri değerlendirirsin?", "Çelik ya da ahşap (glulam) kafes kiriş, uzay kafes, kemer ya da kablo-membran sistemler. Seçimde açıklık, yük (kar), yangın, maliyet, montaj süresi, akustik ve gün ışığı gereksinimini birlikte düşün; mesnetlerde kemer itkisini ya da kablo ankrajını çöz."],
      t: [
        ["Kafes kirişte çubuklarda başlıca hangi kuvvetler oluşur?", ["Eksenel çekme ve basınç", "Yalnız burulma", "Yalnız eğilme", "Isı", "Yalnız kesme"], 0, "İdeal kafeste çubuklar eksenel kuvvet taşır."],
        ["Yalnız çekmeyle çalışan taşıyıcı hangisidir?", ["Kablo", "Kemer", "Kolon", "Kubbe", "Kafes üst başlığı"], 0, "Kablo basınç taşıyamaz."],
        ["Çelik yapıların özel olarak korunması gereken tehlike hangisidir?", ["Yangın", "Kar", "Ses", "Nem yokluğu", "Işık"], 0, "Çelik yüksek sıcaklıkta dayanımını hızla kaybeder."],
        ["Çapraz katmanlı ahşap panelin kısaltması nedir?", ["CLT", "TBDY", "EPS", "XPS", "TAKS"], 0, "Cross-laminated timber."],
        ["Kafes kirişin bir mesnedinin kayıcı yapılma nedeni nedir?", ["Isıl genleşmeye izin vermek", "Daha ucuz olması", "Estetik", "Yük artırmak", "Sesi azaltmak"], 0, "Kayıcı mesnet genleşmeyle oluşacak ek zorlamaları önler."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Aks düzeni ve ön boyut", konu: "Kiriş, kolon, çerçeve",
      olay: "Dört katlı bir ofis binası 24 × 15 m. Mimari düzen 6 m × 5 m aks aralığı öneriyor. Kat başına ortalama yük ön tahmini 12 kN/m², beton sınıfı C30.\nBir iç kolonun etki alanı 6 × 5 m.",
      soru: ["Sürekli kirişlerin ön boyut yüksekliğini bul.", "İç kolon için gereken kesit alanını ve önerilen kare kolonu bul.", "Kat yüksekliği 3,50 m ise asma tavan ve tesisat için ne kadar yer kalır?"],
      cozum: [["Kiriş", "En büyük açıklık 6 m; h ≈ L/12 = 50 cm."], ["Kolon yükü", "N = 12 × 6 × 5 × 4 = 1440 kN."], ["Kolon alanı", "Ac ≥ N / (0,40 fck) = 1 440 000 / (0,40 × 30) = 120 000 mm² ≈ 35 × 35 cm; TBDY en küçük kurallarını da sağlar. Öneri 40 × 40 cm."], ["Kat yüksekliği", "3,50 − (döşeme ≈ 0,15 + kaplama ≈ 0,08) = 3,27 m; kiriş altına göre 3,50 − 0,50 − 0,08 ≈ 2,92 m. Net tavan 2,70 m istenirse kiriş altında ≈ 0,20 m tesisat payı kalır; tesisat kirişleri kesecekse kiriş delikleri statik projede çözülür."]],
      kontrol: ["Kiriş ön boyutunu açıklığa göre buldum", "Kolon yükünü etki alanı ve kat sayısıyla hesapladım", "Kolon kesitini TBDY koşuluyla kontrol ettim", "Kat yüksekliği payını hesapladım"] },
    { ad: "Deprem düzensizlikleri", konu: "Deprem",
      olay: "Bir öğrencinin projesinde: zemin kat tamamen camlı dükkân, üst dört kat konut ve dolgu duvarlı; merdiven ve asansör çekirdeği planın bir köşesinde; birinci katta iki kolon kaldırılıp kirişe oturtulmuş; bodrumda otopark girişinde bant pencereler var.",
      soru: ["Projede hangi düzensizlikler var?", "Her biri için çözüm öner.", "Mimari niteliği kaybetmeden nasıl uzlaşırsın?"],
      cozum: [["Yumuşak kat", "Zemin kat camlı, üst katlar dolu. Çözüm: zemin katta perdeler, rijitliği dengelemek."], ["Burulma", "Çekirdek köşede. Çözüm: karşı köşelere ve çevreye ek perdeler ya da çekirdeği merkeze almak."], ["Taşıyıcı süreksizliği", "Kaldırılan kolonlar. Çözüm: kolonları temele kadar indirmek, mimari planı akslara uydurmak."], ["Kısa kolon", "Bant pencereler. Çözüm: pencereyi kolondan ayırmak (derzli dolgu), kolon serbest boyunu korumak."], ["Uzlaşı", "Perdeleri cephe kompozisyonuna katmak, zemin kat şeffaflığını perde aralarında korumak."]],
      kontrol: ["Dört düzensizliği de tanımladım", "Her biri için uygulanabilir çözüm verdim", "Mimari niteliği koruyan bir uzlaşı önerdim"] }
  ]
};
