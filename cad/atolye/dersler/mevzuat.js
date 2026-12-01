/* İmar ve Yapı Mevzuatı · 4. sınıf
   Not: Yönetmelikler sık değişir. Bu ders kavramları ve yöntemi öğretir; sayısal değerleri her projede güncel metinden ve imar planı notlarından doğrula. */
window.ATL_PAKET = window.ATL_PAKET || {};
window.ATL_PAKET.mevzuat = {
  ad: "İmar ve Yapı Mevzuatı", yil: 4, renk: "#9A3A2E",
  ozet: "Bir projenin ruhsata giden yolu: imar planı kademeleri, imar durumu ve nizam, çekme mesafeleri, TAKS ve KAKS, bina yüksekliği, yangın güvenliği, erişilebilirlik, ruhsat, yapı denetimi ve yapı kullanma izni. Sayıları her zaman güncel mevzuattan ve plan notlarından doğrula.",
  kitap: [
  { b: "Plan ve parsel", k: [
    { ad: "İmar planları ve kademeleri",
      a: "Türkiye’de planlama ana çerçevesini 3194 sayılı İmar Kanunu ve Mekânsal Planlar Yapım Yönetmeliği çizer. Planlar büyük ölçekten küçüğe kademelidir ve her alt kademe üstündekine uygun olmak zorundadır: mekânsal strateji planları, çevre düzeni planları, nazım imar planı (genellikle 1/5000) ve uygulama imar planı (1/1000). Bir parselde ne yapılabileceğini en doğrudan uygulama imar planı ve plan notları belirler. Yönetmelik ile plan notu çeliştiğinde plan notu genellikle önceliklidir; bu yüzden mimar önce plan notlarını okur.",
      alt: [["Nazım imar planı", "Arazi kullanım kararlarını, nüfus yoğunluklarını, ana ulaşım sistemini ve gelişme yönlerini gösterir; uygulama planına esas olur."], ["Uygulama imar planı", "Yapı adalarını, yapılaşma koşullarını (nizam, kat, TAKS, KAKS), yolları ve donatı alanlarını parsel ölçeğinde belirler."], ["Plan notları ve lejant", "Planda simgeyle gösterilemeyen kuralları açıklar: çekme mesafeleri, saçak seviyesi, çatı biçimi, otopark, cephe malzemesi gibi."], ["Parselasyon", "3194 sayılı Kanun’un 18. maddesine göre arazi ve arsa düzenlemesi; plana uygun parseller oluşturulur ve düzenleme ortaklık payı alınır."]],
      cz: [
        { t: "En geniş kademe: çevre düzeni planı (bölge ve il ölçeği).", s: [["R", 20, 20, 360, 220, "i"], ["T", 30, 38, "çevre düzeni planı", 11, "start"]] },
        { t: "Nazım imar planı (≈ 1/5000): kentin ana arazi kullanım kararları.", s: [["R", 90, 60, 250, 160, "k"], ["T", 100, 78, "nazım imar planı · 1/5000", 11, "start"]] },
        { t: "Uygulama imar planı (1/1000): yapı adaları ve yapılaşma koşulları.", s: [["R", 160, 100, 150, 100, "v"], ["T", 170, 118, "uygulama planı · 1/1000", 10, "start"]] },
        { t: "Parsel: projenin başladığı yer. Alt kademe üst kademeye uygun olmalıdır.", s: [["H", "200,140 260,140 260,180 200,180", "golge"], ["T", 230, 195, "parsel", 10]] }
      ],
      m: [["3194 sayılı İmar Kanunu", "Planlama ve yapılaşmanın temel kanunu (1985)."], ["Mekânsal Planlar Yapım Yönetmeliği", "Plan kademeleri, ölçekleri ve içerikleri."], ["Planlı Alanlar İmar Yönetmeliği", "Planlı alanlarda yapılaşma kuralları; plan notu ile çelişirse plan notu esas alınır (yönetmelikteki istisnalara dikkat)."], ["Kademe ilkesi", "Alt ölçekli plan üst ölçekli plana aykırı olamaz."]],
      kv: [["Nazım imar planı", "Ana arazi kullanımı ve yoğunluk kararlarını veren plan."], ["Uygulama imar planı", "Parsel ölçeğinde yapılaşma koşullarını veren plan."], ["Plan notu", "Planı tamamlayan yazılı hükümler."], ["Yapı adası", "Yollarla çevrili parseller topluluğu."], ["Donatı alanı", "Okul, park, sağlık gibi kamu hizmetlerine ayrılan alan."]],
      o: ["Bir parselin uygulama imar planında “A-4” yazıyor, plan notlarında ise “bu bölgede ön bahçe mesafesi 7 m’dir” hükmü var. Yönetmelikteki genel ön bahçe mesafesi 5 m. Hangisini uygularsın?", "Plan notunu (7 m). Plan notları o bölgeye özgü kararlardır ve genel yönetmelik hükmünden önce gelir. Belediyeden alınan imar durumu belgesinde de bu hükmün yer aldığını kontrol et."],
      t: [
        ["Uygulama imar planının yaygın ölçeği hangisidir?", ["1/1000", "1/5000", "1/25 000", "1/100 000", "1/50"], 0, "Uygulama imar planı 1/1000 ölçeklidir."],
        ["Plan kademelenmesinin temel ilkesi nedir?", ["Alt ölçekli plan üst ölçekli plana uygun olmalıdır", "En son yapılan plan geçerlidir", "Üst plan alt plana uyar", "Planlar birbirinden bağımsızdır", "Yalnız yönetmelik önemlidir"], 0, "Kademe ilkesi."],
        ["Planda simgeyle gösterilemeyen kuralları açıklayan metne ne denir?", ["Plan notu", "Lejant başlığı", "Antet", "Vaziyet", "Röleve"], 0, "Plan notları planın ayrılmaz parçasıdır."],
        ["Türkiye’de planlama ve yapılaşmanın temel kanunu hangisidir?", ["3194 sayılı İmar Kanunu", "4708 sayılı Kanun", "3458 sayılı Kanun", "TS 825", "TBDY 2018"], 0, "3194 sayılı İmar Kanunu (1985)."],
        ["Yollarla çevrili parseller topluluğuna ne denir?", ["Yapı adası", "Mahalle", "Pafta", "Ada-parsel numarası", "Donatı alanı"], 0, "Yapı adası planın temel birimidir."]
      ] },
    { ad: "İmar durumu, nizam ve çekme mesafeleri",
      a: "Projeye başlamadan önce belediyeden parselin imar durumu belgesi alınır: plan fonksiyonu, yapı nizamı, kat adedi ya da bina yüksekliği, TAKS ve KAKS, çekme mesafeleri ve özel plan notları burada yazılıdır. Yapı nizamı yapının komşularıyla ilişkisini belirler: ayrık nizamda yapı her yandan bahçe mesafesi bırakır, bitişik nizamda yan komşulara bitişir, blok nizamda plan ya da vaziyet planıyla belirlenen kütleler yapılır. Planda “A-4” ayrık nizam 4 kat, “B-3” bitişik nizam 3 kat anlamına gelir.",
      alt: [["Bahçe mesafeleri", "Planlı Alanlar İmar Yönetmeliği’nde genel kural olarak ön bahçe 5 m, yan ve arka bahçe en az 3 m’dir; 4 katı aşan binalarda yan ve arka bahçe mesafeleri her ilave kat için 0,50 m artar. Plan notunda farklı mesafe varsa o uygulanır."], ["Yapı yaklaşma sınırı", "Çekme mesafeleri uygulandıktan sonra parselde yapının yerleşebileceği alanı tanımlayan sınır."], ["Çıkmalar", "Kapalı ve açık çıkmaların bahçe mesafelerine ne kadar taşabileceği yönetmelikle sınırlıdır; parsel sınırına ve yola göre koşullar değişir."]],
      cz: [
        { t: "20 × 30 m bir parsel; ön cephe yola bakıyor.", s: [["R", 100, 30, 200, 200, "k"], ["L", 60, 236, 340, 236, "i"], ["T", 200, 252, "yol", 10]] },
        { t: "Ön bahçe 5 m (çizimde 33 birim).", s: [["L", 100, 197, 300, 197, "v"], ["D", 300, 230, 300, 197, "5 m", -12]] },
        { t: "Yan bahçeler 3 m ve arka bahçe 3 m.", s: [["L", 120, 30, 120, 230, "v"], ["L", 280, 30, 280, 230, "v"], ["L", 100, 50, 300, 50, "v"], ["D", 100, 30, 120, 30, "3", 10]] },
        { t: "Yapı yaklaşma sınırı: yapı bu alanın içine yerleşir.", s: [["H", "120,50 280,50 280,197 120,197", "golge"], ["T", 200, 125, "yapı yaklaşma alanı", 11]] }
      ],
      m: [["Ön bahçe", "Genel kural 5 m (plan notu farklıysa o)."], ["Yan ve arka bahçe", "En az 3 m; 4 katı aşan her kat için +0,50 m (yönetmeliğin güncel metnini kontrol et)."], ["Nizam gösterimi", "A: ayrık, B: bitişik, BL: blok; yanındaki sayı kat adedi."], ["İmar durumu", "Belediyeden alınır; projenin başlangıç belgesidir."]],
      kv: [["İmar durumu", "Parselin yapılaşma koşullarını gösteren resmî belge."], ["Ayrık nizam", "Yapının komşu parsel sınırlarından bahçe mesafesi bırakarak yapıldığı düzen."], ["Bitişik nizam", "Yapının yan komşulara bitişik yapıldığı düzen."], ["Blok nizam", "Kütlelerin planla belirlendiği düzen."], ["Yapı yaklaşma sınırı", "Çekmelerden sonra yapının yerleşebileceği alanın sınırı."]],
      o: ["“A-6” lekeli bir parselde yan bahçe mesafesini hesapla (plan notunda özel hüküm yok).", "Genel kural 3 m + 4 katı aşan her kat için 0,50 m: 6 − 4 = 2 kat → 3 + 2 × 0,50 = 4,00 m. Arka bahçe için de aynı. Güncel yönetmelik metnini ve belediyenin uygulamasını kontrol et."],
      t: [
        ["Planda “B-3” ne anlama gelir?", ["Bitişik nizam, 3 kat", "Blok nizam, 3 kat", "Bodrum dahil 3 kat", "Bahçe 3 m", "Ayrık nizam, 3 kat"], 0, "B bitişik, sayı kat adedi."],
        ["Genel kurala göre ön bahçe mesafesi kaç metredir?", ["5 m", "3 m", "10 m", "1,5 m", "7 m"], 0, "Plan notunda farklı hüküm yoksa 5 m."],
        ["Ayrık nizam 7 katlı bir binada yan bahçe mesafesi genel kurala göre kaç metredir?", ["4,50 m", "3,00 m", "5,00 m", "3,50 m", "7,00 m"], 0, "3 + 3 × 0,50 = 4,50 m."],
        ["Projeye başlamadan önce belediyeden alınan, parselin yapılaşma koşullarını gösteren belge hangisidir?", ["İmar durumu", "Yapı kullanma izni", "Enerji kimlik belgesi", "İş bitirme belgesi", "Tapu"], 0, "İmar durumu projenin başlangıç belgesidir."],
        ["Çekme mesafeleri uygulandıktan sonra yapının yerleşebileceği alanın sınırına ne denir?", ["Yapı yaklaşma sınırı", "Parsel sınırı", "Plan sınırı", "Kadastro sınırı", "Saçak seviyesi"], 0, "Yapı yaklaşma sınırı."]
      ] },
    { ad: "TAKS, KAKS ve emsal",
      a: "Yapılaşma yoğunluğu iki oranla kontrol edilir. TAKS (taban alanı kat sayısı), yapının zemine oturan taban alanının parsel alanına oranıdır. KAKS ya da emsal (kat alanı kat sayısı), emsale dahil bütün katların toplam alanının parsel alanına oranıdır. 600 m² bir parselde TAKS 0,35 ise taban alanı en çok 210 m², KAKS 1,40 ise toplam emsal alanı en çok 840 m² olur. Bazı alanlar (yönetmelikte sayılan ortak alanlar, otopark, sığınak, belirli oranlarda balkon ve teknik hacimler gibi) emsal hesabına dahil edilmeyebilir; ama emsal dışı alanların toplamı da yönetmelikle sınırlandırılmıştır.",
      alt: [["Hangi oran bağlayıcı?", "Taban alanı hem TAKS ile hem de çekme mesafelerinden kalan yapı yaklaşma alanıyla sınırlıdır; hangisi küçükse o geçerlidir. Toplam alan da hem KAKS ile hem kat adedi × taban alanı ile sınırlıdır."], ["Emsal harici alanlar", "Planlı Alanlar İmar Yönetmeliği hangi alanların emsale dahil olmadığını ve bunların toplamının sınırını tanımlar; sık değiştiği için her projede güncel metni oku."], ["Brüt ve net alan", "Satışta kullanılan brüt alan ile emsal alanı aynı şey değildir; emsal yalnız imar hesabıdır."]],
      cz: [
        { t: "Parsel 600 m² (20 × 30 m).", s: [["R", 40, 60, 120, 180, "k"], ["T", 100, 50, "600 m²", 11]] },
        { t: "TAKS 0,35 → taban alanı 210 m².", s: [["H", "60,120 140,120 140,200 60,200", "golge"], ["T", 100, 215, "taban 210 m²", 10]] },
        { t: "KAKS 1,40 → toplam emsal alanı 840 m². Kat sayısı sınırı yoksa 840 / 210 = 4 kat.", s: [["R", 240, 180, 100, 40, "k"], ["R", 240, 140, 100, 40, "k"], ["R", 240, 100, 100, 40, "k"], ["R", 240, 60, 100, 40, "k"], ["T", 290, 245, "4 × 210 = 840 m²", 10]] },
        { t: "Plan 3 kat izin veriyorsa: 3 × 210 = 630 m²; emsalin 210 m²’si kullanılamaz.", s: [["L", 235, 100, 345, 100, "v"], ["L", 240, 60, 340, 100, "v"], ["L", 340, 60, 240, 100, "v"], ["T", 360, 82, "kullanılamaz", 9, "start"]] }
      ],
      m: [["TAKS", "Taban alanı / parsel alanı."], ["KAKS (emsal)", "Emsale dahil toplam kat alanı / parsel alanı."], ["Bağlayıcı sınır", "TAKS ile yapı yaklaşma alanından küçük olanı; KAKS ile kat adedi × taban alanından küçük olanı."], ["Emsal harici", "Planlı Alanlar İmar Yönetmeliği’nde sayılı alanlar ve toplam sınırı."]],
      kv: [["TAKS", "Taban alanı kat sayısı."], ["KAKS", "Kat alanı kat sayısı (emsal)."], ["Emsal", "KAKS’ın yaygın adı; emsale dahil toplam alan."], ["Taban alanı", "Yapının parsele oturan izdüşüm alanı."], ["Emsal harici alan", "Emsal hesabına katılmayan, yönetmelikte sayılan alanlar."]],
      o: ["800 m² parsel, TAKS 0,30, KAKS 1,50, kat adedi serbest. Çekme mesafeleri sonrası yapı yaklaşma alanı 200 m². En çok kaç m² emsal alanı yapılabilir ve kaç kat gerekir?", "TAKS’a göre taban 240 m² ama yaklaşma alanı 200 m² ile sınırlı: taban 200 m². Emsal 1,50 × 800 = 1200 m². Gereken kat 1200 / 200 = 6 kat. Bina yüksekliği sınırı ve plan notları ayrıca kontrol edilmeli."],
      t: [
        ["1000 m² parselde KAKS 2,00 ise toplam emsal alanı en çok ne kadardır?", ["2000 m²", "1000 m²", "500 m²", "200 m²", "4000 m²"], 0, "1000 × 2,00 = 2000 m²."],
        ["500 m² parselde TAKS 0,40 ise taban alanı en çok ne kadardır?", ["200 m²", "400 m²", "125 m²", "40 m²", "250 m²"], 0, "500 × 0,40 = 200 m²."],
        ["TAKS’ın tanımı nedir?", ["Taban alanının parsel alanına oranı", "Toplam kat alanının parsel alanına oranı", "Kat adedi", "Bina yüksekliği", "Bahçe oranı"], 0, "Taban alanı kat sayısı."],
        ["TAKS 240 m² izin veriyor ama yapı yaklaşma alanı 180 m². Taban alanı en çok ne olur?", ["180 m²", "240 m²", "210 m²", "420 m²", "60 m²"], 0, "Küçük olan sınır bağlayıcıdır."],
        ["KAKS 1,20, parsel 600 m², taban 180 m² ve en çok 3 kat izinli. Kullanılabilir emsal alanı nedir?", ["540 m²", "720 m²", "600 m²", "180 m²", "900 m²"], 0, "3 × 180 = 540 < 720; kat sınırı bağlayıcı."]
      ] }
  ] },
  { b: "Yapı ve süreç", k: [
    { ad: "Bina yüksekliği, kat ve bodrum",
      a: "Yapının yüksekliği planda kat adedi ya da en çok bina yüksekliği (Hmax) olarak verilir. Bina yüksekliği, yönetmelikte tanımlanan kottan (genellikle bina köşelerinin tabii ya da tesviye edilmiş zemin kotlarının ortalaması ya da yol kotu) saçak seviyesine kadar ölçülür. Kat yüksekliği, döşeme üstünden döşeme üstüne mesafedir; net iç yükseklik ise iskân edilen mekânlarda yönetmelikle alt sınıra bağlanır. Bodrum katlar, iskân edilip edilmemelerine ve zemin dışında kalan yüzlerine göre emsal ve kat adedi hesabında farklı değerlendirilir.",
      alt: [["Eğimli arazi", "Eğimli parsellerde bina yüksekliğinin ve bodrum katların tanımı karmaşıklaşır; kesit üzerinde tabii zemin, tesviye zemini ve yol kotu gösterilerek hesaplanır."], ["Çatı", "Çatı eğimi, çatı arası kullanımı ve mahya yüksekliği yönetmelik ve plan notlarıyla sınırlanır."], ["Yükseklik ve yangın", "Bina yüksekliği arttıkça yangın yönetmeliğinin istekleri de artar; yüksek bina eşiğini aşan yapılarda ek önlemler gerekir."]],
      cz: [
        { t: "Kesit: eğimli tabii zemin.", s: [["L", 20, 210, 380, 180, "k"], ["H", "20,210 380,180 380,260 20,260", "toprak"]] },
        { t: "Bina köşelerinin zemin kotları ve ortalaması.", s: [["O", 100, 203, "z1"], ["O", 300, 187, "z2"], ["L", 80, 195, 320, 195, "e"], ["T", 330, 199, "ortalama kot", 9, "start"]] },
        { t: "Katlar ve saçak seviyesi.", s: [["R", 100, 75, 200, 120, "k"], ["L", 100, 115, 300, 115, "i"], ["L", 100, 155, 300, 155, "i"], ["L", 90, 75, 310, 75, "v"], ["T", 310, 70, "saçak seviyesi", 9, "start"]] },
        { t: "Bina yüksekliği: ortalama kottan saçak seviyesine. Hmax ile karşılaştır.", s: [["D", 340, 195, 340, 75, "H", 0], ["T", 200, 250, "H ≤ Hmax ?", 12]] }
      ],
      m: [["Hmax", "Planda verilen en çok bina yüksekliği."], ["Bina yüksekliği", "Yönetmelikte tanımlı kottan saçak seviyesine."], ["Kat yüksekliği", "Döşeme üstünden döşeme üstüne."], ["Bodrum", "Emsal ve kat adedine etkisi yönetmelikteki tanıma göre değişir; güncel metni oku."]],
      kv: [["Saçak seviyesi", "Binanın son kat tavan döşemesi üst kotu (yönetmelikteki tanımıyla)."], ["Tabii zemin", "Arazinin doğal kotu."], ["Tesviye zemin", "Düzenlenmiş zemin kotu."], ["Kat yüksekliği", "İki döşeme üstü arasındaki düşey mesafe."], ["Net iç yükseklik", "Döşeme kaplaması üstünden tavan altına mesafe."]],
      o: ["Planda Hmax = 12,50 m verilmiş. Kat yüksekliği 3,00 m olan bir konutta zemin üstünde kaç kat yapılabilir? Zemin kat döşemesi ortalama kottan 0,50 m yukarıda.", "Yükseklik = 0,50 + n × 3,00 ≤ 12,50 → n ≤ 4. Dört kat (0,50 + 12,00 = 12,50 m). Saçak seviyesinin yönetmelikteki tanımına ve plan notlarındaki ek hükümlere göre son kontrol yapılmalı."],
      t: [
        ["Kat yüksekliği nasıl ölçülür?", ["Döşeme üstünden döşeme üstüne", "Tavan altından döşeme üstüne", "Zeminden saçağa", "Kapı yüksekliği kadar", "Pencere üstünden"], 0, "Kat yüksekliği iki döşeme üstü arasıdır."],
        ["Planda verilen en çok bina yüksekliğine ne denir?", ["Hmax", "TAKS", "KAKS", "Emsal", "Kot farkı"], 0, "Hmax."],
        ["Hmax 15,50 m, zemin kat döşemesi ortalama kottan 0,50 m yukarıda, kat yüksekliği 3,00 m. En çok kaç kat?", ["5", "4", "6", "3", "7"], 0, "0,50 + 5 × 3 = 15,50 m."],
        ["Eğimli parselde bina yüksekliğinin doğru hesabı için hangi çizim gerekir?", ["Tabii zemin, tesviye zemini ve yol kotlarını gösteren kesit", "Yalnız plan", "Perspektif", "Detay", "Vaziyet planı yeterli"], 0, "Kotlar kesitte okunur."],
        ["Bina yüksekliğinin artması hangi yönetmeliğin isteklerini doğrudan artırır?", ["Binaların Yangından Korunması Hakkında Yönetmelik", "Otopark Yönetmeliği", "TS 825", "Enerji kimlik belgesi", "Tapu Kanunu"], 0, "Yüksek binalarda ek yangın önlemleri gerekir."]
      ] },
    { ad: "Yangın güvenliği",
      a: "Yangın güvenliğinin amacı insanların yapıdan güvenle çıkabilmesi, yangının yayılmasının sınırlanması ve itfaiyenin müdahale edebilmesidir. Binaların Yangından Korunması Hakkında Yönetmelik; kullanım sınıfına ve yüksekliğe göre kaçış yollarını, kaçış uzaklıklarını, merdiven sayısını ve genişliğini, yangın kompartımanlarını ve söndürme-algılama sistemlerini düzenler. Mimarın erken kararları belirleyicidir: merdivenlerin yeri ve sayısı, koridor uzunlukları, çıkmaz koridorlar, cephe malzemesi ve itfaiye erişimi.",
      alt: [["Kaçış yolu", "Yapının herhangi bir noktasından güvenli bir yere (dışarıya ya da korunumlu bir merdivene) kesintisiz yol. Kaçış uzaklığı ve çıkmaz koridor boyu kullanım türüne göre sınırlıdır."], ["Korunumlu merdiven", "Yangına dayanıklı duvarlarla çevrili, yangın kapılı merdiven. Yüksek binalarda yangın güvenlik holü ve basınçlandırma gibi ek önlemler gerekir."], ["Yüksek bina", "Yönetmeliğe göre bina yüksekliği 21,50 m’den ya da yapı yüksekliği 30,50 m’den fazla olan binalar; ek kaçış, söndürme ve itfaiye erişimi koşulları vardır."], ["Kompartıman", "Yangının yayılmasını sınırlayan, yangına dayanıklı elemanlarla ayrılmış bölüm."]],
      cz: [
        { t: "Ofis katı planı: uzun bir koridor.", s: [["R", 30, 60, 340, 140, "k"], ["L", 30, 120, 370, 120, "i"], ["L", 30, 140, 370, 140, "i"]] },
        { t: "Tek merdiven bir uçta olursa öbür uçtan kaçış uzaklığı çok uzar.", s: [["R", 320, 140, 50, 60, "v"], ["T", 345, 175, "M1", 10], ["L", 40, 130, 315, 130, "g"], ["T", 120, 115, "uzun kaçış!", 10]] },
        { t: "İkinci merdiven karşı uca: iki ayrı yönde kaçış.", s: [["R", 30, 140, 50, 60, "v"], ["T", 55, 175, "M2", 10]] },
        { t: "Merdivenler yangına dayanıklı duvar ve kapılarla korunur; kapılar kaçış yönünde açılır.", s: [["A", 80, 140, 18, 270, 360, "y"], ["A", 320, 140, 18, 180, 270, "y"], ["T", 200, 230, "iki yönde kaçış · korunumlu merdiven", 10]] }
      ],
      m: [["Yönetmelik", "Binaların Yangından Korunması Hakkında Yönetmelik (değişiklikleriyle)."], ["Yüksek bina", "Bina yüksekliği > 21,50 m ya da yapı yüksekliği > 30,50 m."], ["Kaçış", "Kaçış uzaklıkları, çıkmaz koridor sınırları ve merdiven sayısı kullanım sınıfına göre."], ["Kapı", "Kaçış kapıları kaçış yönünde açılır (yönetmelikteki istisnalarla)."]],
      kv: [["Kaçış yolu", "Güvenli yere ulaşan kesintisiz yol."], ["Kaçış uzaklığı", "Bir noktadan en yakın çıkışa olan yol boyu."], ["Çıkmaz koridor", "Yalnız bir yönde kaçış imkânı olan koridor bölümü."], ["Korunumlu merdiven", "Yangına dayanıklı yapı elemanlarıyla korunan merdiven."], ["Yangın kompartımanı", "Yangını sınırlamak için ayrılmış bölüm."]],
      o: ["Altı katlı bir yurt binasında tek merdiven var ve koridorun bir ucu 25 m uzunluğunda çıkmaz koridor. Ne yapmalısın?", "Konaklama kullanımında kaçış koşulları sıkıdır; çıkmaz koridor uzunluğu ve merdiven sayısını yönetmelikteki değerlerle kontrol et. Muhtemelen ikinci bir korunumlu merdiven gerekir; merdivenleri koridorun iki ucuna yerleştir, çıkmaz koridoru sınırın altına indir."],
      t: [
        ["Yönetmeliğe göre “yüksek bina” eşiği hangisidir?", ["Bina yüksekliği 21,50 m’den ya da yapı yüksekliği 30,50 m’den fazla", "5 kattan fazla", "10 m’den yüksek", "100 m’den yüksek", "Asansörlü her bina"], 0, "Binaların Yangından Korunması Hakkında Yönetmelik tanımı."],
        ["Kaçış kapıları genellikle hangi yönde açılır?", ["Kaçış yönünde", "Odanın içine", "Sürgülü olmalı", "Döner kapı olmalı", "Fark etmez"], 0, "Kalabalık itilirken kapı açılabilmelidir."],
        ["Yalnız bir yönde kaçış imkânı olan koridor bölümüne ne denir?", ["Çıkmaz koridor", "Kaçış holü", "Kompartıman", "Kat holü", "Yangın perdesi"], 0, "Uzunluğu kullanım türüne göre sınırlıdır."],
        ["Yangının yayılmasını sınırlamak için yangına dayanıklı elemanlarla ayrılmış bölüme ne denir?", ["Yangın kompartımanı", "Kaçış yolu", "Kat holü", "Saçak", "Şaft"], 0, "Kompartımanlar yangını bölgeler."],
        ["Yangın güvenliğinde mimarın erken tasarım kararlarından biri hangisidir?", ["Merdivenlerin sayısı ve konumu", "Duvar boyası rengi", "Mobilya markası", "Asansör kabin rengi", "Kapı kolu biçimi"], 0, "Merdiven yerleşimi kaçış uzaklıklarını belirler."]
      ] },
    { ad: "Erişilebilirlik",
      a: "Erişilebilirlik, yapıyı engelli, yaşlı, çocuklu ya da geçici olarak hareket kısıtı olan herkesin bağımsız ve güvenli biçimde kullanabilmesidir. Türkiye’de TS 9111 ve ilgili yönetmelik hükümleri; erişilebilir giriş, rampa, kapı genişliği, asansör, tuvalet ve otopark gibi konularda ölçüler verir. İyi tasarımda erişilebilirlik sonradan eklenen bir rampa değil, en baştan herkes için tasarlamaktır (evrensel tasarım).",
      alt: [["Rampa", "Eğimi kısa rampalarda en çok yaklaşık %8, uzun rampalarda daha düşük (%5–6) olmalı; belirli aralıklarla ara sahanlık, iki yanda küpeşte ve başında-sonunda düz alan bulunmalıdır."], ["Kapı ve koridor", "Net geçiş genişliği ≥ 90 cm önerilir; kapı önünde ve tekerlekli sandalye dönüşü için Ø 150 cm alan."], ["Asansör ve WC", "Erişilebilir asansör kabini yaklaşık en az 1,10 × 1,40 m; erişilebilir WC’de tutunma barları, yanal transfer alanı ve dönme dairesi."], ["Yönlendirme", "Hissedilebilir yüzeyler, kontrast renkler, okunur işaretler görme engelliler için önemlidir."]],
      cz: [
        { t: "Bina girişi zeminden 45 cm yüksekte.", s: [["L", 20, 200, 380, 200, "k"], ["R", 300, 170, 80, 30, "k"], ["D", 380, 200, 380, 170, "45 cm", 10]] },
        { t: "%6 eğimli rampa: 45 / 0,06 = 7,5 m uzunluk (çizimde kısaltılmış).", s: [["L", 60, 200, 300, 170, "v"], ["T", 180, 175, "%6", 11]] },
        { t: "Başta ve sonda düz sahanlık; iki yanda küpeşte.", s: [["L", 30, 200, 60, 200, "k"], ["L", 60, 165, 300, 135, "i"], ["L", 30, 165, 60, 165, "i"], ["T", 45, 215, "sahanlık", 9]] },
        { t: "Kapıda Ø 150 cm dönme alanı.", s: [["C", 330, 130, 30, "y"], ["T", 330, 92, "Ø150", 10]] }
      ],
      m: [["TS 9111", "Engelli ve hareket kısıtlılığı olan kişilerin ulaşabilirliği için binalar standardı."], ["Rampa", "Kısa rampalarda ≤ %8, uzunlarda daha düşük; ara sahanlık ve küpeşte."], ["Kapı", "Net geçiş ≥ 90 cm önerilir."], ["Dönme alanı", "Ø 150 cm."]],
      kv: [["Evrensel tasarım", "Herkesin özel uyarlama gerekmeden kullanabileceği tasarım."], ["Rampa", "Kot farkını eğimli yüzeyle aşan eleman."], ["Hissedilebilir yüzey", "Görme engellileri yönlendiren dokulu zemin."], ["Transfer alanı", "Tekerlekli sandalyeden yana geçiş için boş alan."]],
      o: ["Tarihî bir yapının girişinde 1,20 m kot farkı var ve önünde yalnız 6 m düz alan bulunuyor. Rampa sığmıyor. Ne önerirsin?", "%6 eğimle 20 m rampa gerekir; sığmaz. Seçenekler: yan cepheden ya da avludan farklı bir erişilebilir giriş, platform asansörü ya da asansör, iç avluda katlanan (geri dönüşlü) rampa. Koruma kurulu izni ve tescil koşullarını gözet."],
      t: [
        ["Türkiye’de binalarda erişilebilirlik standardı hangisidir?", ["TS 9111", "TS 825", "TS 500", "TBDY 2018", "TS EN 1990"], 0, "TS 9111."],
        ["Tekerlekli sandalyenin dönmesi için gereken alan hangisidir?", ["Ø 150 cm", "Ø 90 cm", "Ø 100 cm", "Ø 200 cm", "Ø 60 cm"], 0, "Ø 150 cm dönme dairesi."],
        ["60 cm kot farkı %6 eğimle kaç metre rampa ister?", ["10 m", "6 m", "3,6 m", "60 m", "1 m"], 0, "0,60 / 0,06 = 10 m."],
        ["Herkesin özel uyarlama gerekmeden kullanabileceği tasarım yaklaşımına ne denir?", ["Evrensel tasarım", "Minimalizm", "Brütalizm", "Parametrik tasarım", "Pasif tasarım"], 0, "Universal design."],
        ["Görme engellileri yönlendiren zemin uygulaması hangisidir?", ["Hissedilebilir yüzey", "Parlak mermer", "Halı", "Cam döşeme", "Koyu boya"], 0, "Dokulu yüzeyler yön ve uyarı verir."]
      ] },
    { ad: "Ruhsat, yapı denetimi ve yapı kullanma izni",
      a: "Bir yapının yasal yolculuğu imar durumuyla başlar ve yapı kullanma izniyle biter. 3194 sayılı İmar Kanunu’nun 21. maddesine göre yapılar için yapı ruhsatı alınması zorunludur. Ruhsat başvurusunda mimari, statik, mekanik ve elektrik uygulama projeleri, zemin etüdü ve diğer belgeler sunulur; 4708 sayılı Yapı Denetimi Hakkında Kanun kapsamındaki yapılarda bir yapı denetim kuruluşu inşaatı denetler. Kanuna göre ruhsat tarihinden itibaren iki yıl içinde başlanmayan ya da beş yıl içinde bitirilmeyen yapıların ruhsatı hükümsüz sayılır. Yapı tamamlanınca yapı kullanma izin belgesi (iskân) alınır; bu belge olmadan yapı kullanılmamalıdır.",
      alt: [["Mimarın rolü", "Proje müellifi olarak projeyi hazırlar ve imzalar; Mimarlar Odası’na kayıtlı olması ve büro tescili gerekir. 3458 sayılı Mühendislik ve Mimarlık Hakkında Kanun mesleğin yasal temelidir."], ["Ruhsata aykırılık", "Ruhsatsız ya da ruhsata aykırı yapılarda 3194 sayılı Kanun’un 32. maddesine göre yapı mühürlenir, aykırılık giderilmezse yıkım ve para cezası gündeme gelir."], ["Enerji kimlik belgesi", "Binalarda Enerji Performansı Yönetmeliği’ne göre yeni binalar için enerji kimlik belgesi düzenlenir."]],
      cz: [
        { t: "1 · İmar durumu ve aplikasyon: parselin koşulları ve sınırları.", s: [["R", 20, 100, 60, 50, "k"], ["T", 50, 130, "imar", 10]] },
        { t: "2 · Projeler: mimari, statik, mekanik, elektrik, zemin etüdü.", s: [["L", 80, 125, 100, 125, "v"], ["R", 100, 100, 60, 50, "k"], ["T", 130, 130, "proje", 10]] },
        { t: "3 · Yapı ruhsatı ve yapı denetimi: inşaat başlar.", s: [["L", 160, 125, 180, 125, "v"], ["R", 180, 100, 60, 50, "k"], ["T", 210, 130, "ruhsat", 10]] },
        { t: "4 · İnşaat ve denetim: hakedişler ve tutanaklar.", s: [["L", 240, 125, 260, 125, "v"], ["R", 260, 100, 60, 50, "k"], ["T", 290, 130, "inşaat", 10]] },
        { t: "5 · Yapı kullanma izni (iskân): yapı artık kullanılabilir.", s: [["L", 320, 125, 335, 125, "v"], ["C", 362, 125, 26, "v"], ["T", 362, 129, "iskân", 10], ["T", 200, 200, "2 yılda başla · 5 yılda bitir", 11]] }
      ],
      m: [["3194 md. 21", "Yapı ruhsatı zorunluluğu."], ["3194 md. 29", "Ruhsattan sonra 2 yıl içinde başlanmazsa ya da 5 yıl içinde bitirilmezse ruhsat hükümsüz."], ["3194 md. 30", "Yapı kullanma izni."], ["3194 md. 32", "Ruhsatsız ya da ruhsata aykırı yapılar."], ["4708", "Yapı Denetimi Hakkında Kanun."], ["3458", "Mühendislik ve Mimarlık Hakkında Kanun."]],
      kv: [["Yapı ruhsatı", "İnşaata başlamak için gereken izin."], ["Yapı kullanma izni (iskân)", "Tamamlanan yapının kullanılabileceğini gösteren belge."], ["Yapı denetim kuruluşu", "4708 sayılı Kanun’a göre inşaatı denetleyen kuruluş."], ["Proje müellifi", "Projeyi hazırlayıp imzalayan mimar ya da mühendis."], ["Aplikasyon", "Parsel sınırlarının ve yapı yerinin arazide işaretlenmesi."]],
      o: ["İşveren, ruhsat alındıktan sonra şantiyede bir kat daha çıkmak ve iskânı “sonra hallederiz” demek istiyor. Proje müellifi olarak ne yaparsın?", "Ruhsata aykırı imalatın 3194 sayılı Kanun’un 32. maddesine göre mühür, yıkım ve para cezası sonuçları olduğunu yazılı olarak bildir; ek kat imar planı ve emsal açısından mümkünse tadilat projesi ve ruhsat yenilemesi yapılmalı. Ruhsata aykırı bir projeyi imzalama; yapı denetim kuruluşu da aykırılığı bildirmekle yükümlüdür."],
      t: [
        ["3194 sayılı İmar Kanunu’nda yapı ruhsatı zorunluluğunu düzenleyen madde hangisidir?", ["21. madde", "8. madde", "30. madde", "18. madde", "32. madde"], 0, "Madde 21 yapı ruhsatı."],
        ["Tamamlanan yapının kullanılabilmesi için gereken belge hangisidir?", ["Yapı kullanma izin belgesi", "İmar durumu", "Zemin etüdü", "Aplikasyon krokisi", "Avan proje"], 0, "İskân belgesi."],
        ["Yapı denetimini düzenleyen kanun hangisidir?", ["4708 sayılı Kanun", "3194 sayılı Kanun", "3458 sayılı Kanun", "2863 sayılı Kanun", "5393 sayılı Kanun"], 0, "Yapı Denetimi Hakkında Kanun."],
        ["Ruhsat alındıktan sonra hangi süre içinde inşaata başlanmazsa ruhsat hükümsüz sayılır?", ["2 yıl", "6 ay", "5 yıl", "10 yıl", "1 ay"], 0, "3194 md. 29: iki yıl içinde başlanmalı, beş yıl içinde bitirilmeli."],
        ["Mühendislik ve mimarlık mesleğinin yasal temelini oluşturan kanun hangisidir?", ["3458 sayılı Kanun", "4708 sayılı Kanun", "3194 sayılı Kanun", "634 sayılı Kanun", "6306 sayılı Kanun"], 0, "3458 sayılı Mühendislik ve Mimarlık Hakkında Kanun."]
      ] }
  ] }
  ],
  pratik: [
    { ad: "Parselde yapılaşma hesabı", konu: "İmar durumu, TAKS, KAKS",
      olay: "Ayrık nizam bir konut parseli: 22 m cephe, 32 m derinlik. İmar durumu: TAKS 0,35, KAKS 1,75, kat adedi 5 (A-5). Plan notunda özel çekme hükmü yok. Bina köşelerinin ortalama kotundan zemin kat döşemesi +0,60.\nGenel kural: ön bahçe 5 m, yan ve arka bahçe 3 m, 4 katı aşan her kat için yan ve arka bahçeye +0,50 m.",
      soru: ["Bahçe mesafelerini ve yapı yaklaşma alanını bul.", "Bağlayıcı taban alanını bul.", "Kullanılabilecek toplam emsal alanını ve bunun için gereken kat sayısını bul.", "Kat yüksekliği 3,00 m ise bina yüksekliği ne olur?"],
      cozum: [["Parsel", "22 × 32 = 704 m²."], ["Bahçeler", "Ön 5 m; yan ve arka 3 + 1 × 0,50 = 3,50 m."], ["Yaklaşma alanı", "(22 − 2 × 3,50) × (32 − 5 − 3,50) = 15 × 23,5 = 352,5 m²."], ["Taban", "TAKS: 0,35 × 704 = 246,4 m² < 352,5 m²; bağlayıcı taban 246,4 m²."], ["Emsal", "KAKS: 1,75 × 704 = 1232 m²; 5 kat × 246,4 = 1232 m². Beş kat tam dolar."], ["Yükseklik", "0,60 + 5 × 3,00 = 15,60 m (saçak seviyesinin yönetmelikteki tanımına göre kontrol edilir)."]],
      kontrol: ["Bahçe mesafelerini kat adedine göre artırdım", "Yaklaşma alanını hesapladım", "TAKS ile yaklaşma alanını karşılaştırdım", "Emsal ve kat ilişkisini kontrol ettim", "Bina yüksekliğini hesapladım"] },
    { ad: "Erişilebilir giriş", konu: "Erişilebilirlik",
      olay: "Bir halk kütüphanesinin girişi kaldırımdan 0,75 m yüksekte. Ön bahçe derinliği 9 m, cephe uzunluğu 28 m. Mevcut proje yalnız merdivenli giriş öneriyor.",
      soru: ["%6 eğimle gereken rampa uzunluğunu bul.", "Rampayı bahçeye nasıl yerleştirirsin?", "Rampanın yanında başka hangi önlemler gerekir?"],
      cozum: [["Uzunluk", "0,75 / 0,06 = 12,5 m."], ["Yerleşim", "Cepheye paralel, iki kollu (geri dönüşlü) ya da cephe boyunca tek kollu rampa; aralarda ≥ 1,50 m ara sahanlık; başta ve sonda düz alan. 28 m cephe tek kollu çözüme yeter."], ["Önlemler", "İki yanda iki seviyeli küpeşte, kenar bordürü, kaymaz yüzey, hissedilebilir uyarı yüzeyi, girişte otomatik ya da kolay açılan ≥ 90 cm net kapı, kapı önünde Ø 150 cm dönme alanı. Değerleri TS 9111’in güncel metniyle doğrula."]],
      kontrol: ["Rampa uzunluğunu hesapladım", "Ara sahanlık ve düz alan bıraktım", "Küpeşte, yüzey ve kapı önlemlerini saydım"] },
    { ad: "Ruhsat süreci danışmanlığı", konu: "Ruhsat ve yapı denetimi",
      olay: "İlk kez ev yaptıracak bir aile sana soruyor: “Arsamız var, proje çizdirmek istiyoruz. Hangi sırayla ne yapmalıyız ve hangi belgeler gerekir?”",
      soru: ["Süreci sırasıyla anlat.", "Mimarın, yapı denetimin ve belediyenin rollerini ayır.", "Ailenin dikkat etmesi gereken üç riski söyle."],
      cozum: [["Sıra", "İmar durumu → aplikasyon ve zemin etüdü → mimari ve mühendislik projeleri → yapı denetim kuruluşu ile sözleşme → belediyeden yapı ruhsatı → inşaat ve denetim → yapı kullanma izni."], ["Roller", "Mimar: proje müellifi, imar kurallarına uygun tasarım. Yapı denetim: inşaatın projeye ve mevzuata uygunluğunu denetler. Belediye: projeyi inceler, ruhsat ve iskân verir."], ["Riskler", "Ruhsata aykırı değişiklik (mühür, yıkım, ceza); süre sınırları (2 yıl başlama, 5 yıl bitirme); iskân alınmadan taşınma ve abonelik sorunları."]],
      kontrol: ["Süreci doğru sırayla verdim", "Rolleri ayırdım", "Üç somut risk söyledim"] }
  ]
};
