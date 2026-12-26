/* ==========================================================================
   Acadex Analiz · bilgi (ⓘ) düğmesi (analiz/ortak/bilgi.js), 20.12.2026 — Stat, SEM, PLS ve Power ortak
   Her analizin / menü öğesinin / çıktı kartının yanında ⓘ: "Ne işe yarar? · Ne zaman kullanılır? · Varsayımlar ve dikkat ·
   Nasıl okunur? · Kaynak" penceresi. Pencere tek (BILGI.ac), içerik uygulamaya göre:
   - Stat: her analizin kendi yardım metni (AN[k].help) + grubu; menüde openAnalysis('k') çağıran her öğeye ⓘ eklenir.
   - SEM / PLS: aşağıdaki SEM / PLS sözlüğü (kart kimliğiyle) + "Nasıl okunur?" için TRA.REHBER (tek kaynak, yinelenmez).
   - Power: test kimliğiyle POWER sözlüğü + analiz türleri (TUR) + test ailesinin varsayımları.
   Metinler genel yöntem bilgisidir; sayı üretmez, hesap yapmaz. DOM'a yalnız açılan pencere için dokunur (Node testleri vm ile yükler).
   Test: node tests/analiz-stat.js (B bölümü), tests/analiz-sem.js, tests/analiz-pls.js
   ========================================================================== */
const BILGI = (() => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const B = { ne: 'Ne işe yarar?', zaman: 'Ne zaman kullanılır?', varsayim: 'Varsayımlar ve dikkat', okuma: 'Nasıl okunur?', kaynak: 'Kaynak' };

  /* ---------------- PLS (kart kimliği → içerik) ---------------- */
  const PLS = {
    ozet: { ne: 'Kestirilen modelin künyesi: gözlem, yapı, gösterge ve yol sayısı, algoritma ayarları, yakınsama.', zaman: 'Her analizden sonra önce buraya bakın: model yakınsadı mı, kaç gözlemle kestirildi?', varsayim: 'Yakınsamayan (300 yinelemede durma ölçütüne ulaşmayan) modelin sonuçları yorumlanmaz; gösterge ya da yapı tanımını gözden geçirin.' },
    dis: { ne: 'Her göstergenin kendi yapısıyla ilişkisi: yansıtıcı yapılarda yük, biçimlendirici yapılarda ağırlık.', zaman: 'Ölçüm modelini değerlendirmenin ilk adımı (gösterge güvenirliği).', varsayim: 'Yük çıkarma kararı yalnız sayıya göre verilmez; kapsam geçerliğini bozmamalıdır.' },
    guv: { ne: 'İç tutarlılık güvenirliği (Cronbach α, ρ_A, ρ_C) ve yakınsak geçerlik (AVE).', zaman: 'Yansıtıcı ölçüm modellerinde; biçimlendirici yapılarda anlamsızdır.', varsayim: 'α tüm yüklerin eşit olduğunu varsayar ve güvenirliği düşük gösterebilir; ρ_C üstten, ρ_A ikisinin arasında yer alır.' },
    ayirt: { ne: 'Yapıların birbirinden ayrı kavramları ölçtüğünün kanıtı: HTMT oranı ve Fornell-Larcker ölçütü.', zaman: 'Yansıtıcı yapılar arasında, ölçüm modeli değerlendirmesinin son adımı.', varsayim: 'HTMT güven aralığı için bootstrap çalıştırın.' },
    vif: { ne: 'Eşdoğrusallık: bir yordayıcının ötekilerle ne kadar örtüştüğü (varyans şişme faktörü).', zaman: 'Biçimlendirici göstergelerde ve yapısal modelde, yol katsayılarını yorumlamadan önce.', varsayim: 'Yüksek VIF katsayıları kararsız yapar ve işaretlerini değiştirebilir.' },
    yol: { ne: 'Yapılar arası standartlaştırılmış etkiler (β) ve bootstrap ile anlamlılıkları.', zaman: 'Hipotez testi: her yol bir hipoteze karşılık gelir.', varsayim: 'PLS-SEM dağılım varsaymaz; anlamlılık yalnız bootstrap ile (en az 5.000 örneklem) sınanır.' },
    r2: { ne: 'İçsel yapıların açıklanan varyansı (R² ve düzeltilmiş R²).', zaman: 'Yapısal modelin açıklama gücünü raporlamak için.', varsayim: 'R² yordayıcı eklendikçe artar; modelleri karşılaştırırken düzeltilmiş R² ya da bilgi ölçütlerine bakın.' },
    f2: { ne: 'Bir yordayıcının R²’ye katkısı (Cohen f²).', zaman: 'Anlamlı yolların pratik önemini göstermek için.', varsayim: 'f² anlamlılık testi değildir; etki büyüklüğüdür.' },
    q2: { ne: 'Blindfolding ile örneklem dışı yordama gücü (Stone-Geisser Q²).', zaman: 'Eski raporlama düzeninde; yeni çalışmalarda PLSpredict tercih edilir.', varsayim: 'Atlama uzaklığı gözlem sayısını tam bölmemelidir.' },
    etki: { ne: 'Toplam etki = doğrudan + dolaylı; her yapı çifti için.', zaman: 'Aracı yapılar olan modellerde, bir yapının hedef üzerindeki bütün etkisini görmek için.', varsayim: 'Dolaylı etkinin anlamlılığı bootstrap güven aralığıyla okunur.' },
    arac: { ne: 'Belirli dolaylı etkiler (X → M → Y zincirleri) ve aracılık türü.', zaman: 'Aracılık hipotezlerini test etmek için.', varsayim: 'Sobel testi yerine bootstrap güven aralığı kullanılır.' },
    uyum: { ne: 'SRMR, d_ULS, d_G, NFI gibi model uyumu ölçütleri.', zaman: 'Hakem istediğinde ya da teyit amaçlı.', varsayim: 'PLS-SEM tahmine yöneliktir; uyum indeksleri CB-SEM’deki gibi ana karar ölçütü değildir.' },
    tahmin: { ne: 'PLSpredict (k katlı çapraz geçerleme ile örneklem dışı tahmin) ve CVPAT.', zaman: 'Modelin tahmin gücünü raporlamak için (Shmueli ve ark., 2019).', varsayim: 'Kat sayısı ve tekrar sonuçları etkiler; varsayılan 10 kat, 10 tekrar.' },
    micom: { ne: 'Ölçme değişmezliği: iki grupta yapıların aynı biçimde ölçüldüğü.', zaman: 'MGA’dan önce zorunludur.', varsayim: 'Permütasyon testidir; grup başına yeterli gözlem gerekir.' },
    mga: { ne: 'Çok gruplu analiz: yol katsayılarının iki grupta farklı olup olmadığı.', zaman: 'Cinsiyet, sektör, ülke gibi gruplar arası karşılaştırmada.', varsayim: 'Önce MICOM ile en az kısmi ölçme değişmezliği gösterilmelidir.' },
    ipma: { ne: 'Önem-performans haritası: hangi yapının hedefi en çok etkilediği ve ne kadar iyi performans gösterdiği.', zaman: 'Yönetsel öneri üretmek için (öncelik belirleme).', varsayim: 'Göstergelerin ölçek yönü aynı olmalı ve alt/üst sınırlar doğru girilmelidir.' },
    cca: { ne: 'Doğrulayıcı bileşik analizi: yansıtıcı ölçüm modelinin adım adım doğrulanması.', zaman: 'Ölçek geliştirme ya da uyarlama çalışmalarında DFA’ya PLS karşılığı olarak.', varsayim: 'Adımların biri sağlanmazsa ölçüm modeli doğrulanmış sayılmaz.' },
    bilgi: { ne: 'BIC, AIC, GM gibi model seçim ölçütleri.', zaman: 'Kuramsal olarak birbirine rakip modelleri karşılaştırırken.', varsayim: 'Küçük değer daha iyidir; ölçütler yalnız aynı veride karşılaştırılabilir.' },
    cta: { ne: 'CTA-PLS: ölçüm modelinin yansıtıcı mı biçimlendirici mi olması gerektiğini sınayan kaybolan dörtlüler testi.', zaman: 'Ölçüm türü kuramsal olarak belirsiz olduğunda.', varsayim: 'Her yapıda en az 4 gösterge gerekir; sonuç kuramsal kararın yerini tutmaz.' },
    fimix: { ne: 'Gözlenmeyen heterojenlik: veride farklı yapısal ilişkilere sahip gizli segmentler.', zaman: 'Tek modelin herkese uymadığından şüphelenildiğinde.', varsayim: 'Segment sayısı bilgi ölçütleriyle seçilir; segmentleri açıklayan değişken bulunmalıdır.' },
    pos: { ne: 'PLS-POS: R²’yi en büyütecek biçimde gözlemleri segmentlere ayıran yöntem.', zaman: 'FIMIX’e tamamlayıcı olarak, biçimlendirici yapılar da varken.', varsayim: 'Yerel en iyiye takılabilir; çoklu başlangıç kullanılır.' },
    kopula: { ne: 'Gauss kopula ile içsellik testi: bir yordayıcının hata terimiyle ilişkili olup olmadığı.', zaman: 'Hakem içsellik sorunu sorduğunda (Hult ve ark., 2018).', varsayim: 'Yordayıcı normal dağılmamalıdır; normal ise test çalışmaz.' },
    gsca: { ne: 'Genelleştirilmiş yapılandırılmış bileşen analizi; GSCA_M ölçüm hatasını ayırır.', zaman: 'PLS-SEM’e alternatif bileşen temelli bir kestirim istendiğinde.', varsayim: 'GSCA_M yalnız yansıtıcı yapılarla çalışır.' },
    gruplar: { ne: 'Grup değişkeninin her değeri için ayrı PLS kestirimi ve isteğe bağlı bootstrap.', zaman: 'Grupların sonuçlarını yan yana görmek için.', varsayim: 'İki grubun farkının anlamlılığı için MGA kullanılır.' },
    guc: { ne: 'En az örneklem büyüklüğü (ters karekök) ve güç.', zaman: 'Veri toplamadan önce ya da örneklemin yeterliğini savunmak için.', varsayim: 'En küçük beklenen yol katsayısı gerçekçi girilmelidir.' },
    tanim: { ne: 'Göstergelerin ortalama, standart sapma, çarpıklık, basıklık ve eksik değer sayıları.', zaman: 'Veriyi tanıtmak için (yöntem bölümü).', varsayim: 'PLS-SEM normallik varsaymaz; aşırı çarpıklık yine de bootstrap’ı etkileyebilir.' },
    kor: { ne: 'Yapı puanları arasındaki korelasyonlar.', zaman: 'Fornell-Larcker tablosu ve betimsel bilgi için.', varsayim: '' },
    puan: { ne: 'Her gözlemin yapı puanları.', zaman: 'Başka analizlerde (regresyon, kümeleme) kullanmak için.', varsayim: 'Puanlar standartlaştırılmıştır.' },
    standartsiz: { ne: 'Ölçeğin kendi birimindeki (standartlaştırılmamış) yol katsayıları ve yükler.', zaman: 'Etkiyi göstergelerin özgün biriminde yorumlamak için.', varsayim: '' },
    asama1: { ne: 'Üst düzey yapıların birinci aşama ölçüm modeli.', zaman: 'İki aşamalı yaklaşımla üst düzey yapı kurulduğunda.', varsayim: 'Alt boyutların güvenirlik ve geçerliği önce bu aşamada sağlanmalıdır.' },
    pca: { ne: 'Göstergelerin temel bileşenler analizi.', zaman: 'Keşfedici amaçla ya da tek boyutluluğu yoklamak için.', varsayim: 'Doğrulayıcı analiz yerine geçmez.' },
    regresyon: { ne: 'Gözlenen değişkenlerle EKK doğrusal regresyon.', zaman: 'Model gizil yapı içermediğinde.', varsayim: 'Doğrusallık, hataların bağımsızlığı ve sabit varyans.' },
    lojistik: { ne: 'İkili bağımlı değişken için lojistik regresyon.', zaman: 'Sonuç evet/hayır biçimindeyse.', varsayim: 'Gözlemler bağımsız; olay başına yeterli gözlem.' },
    process: { ne: 'Hayes PROCESS koşullu süreç analizi: aracılık, düzenleyicilik ve ikisinin birleşimi.', zaman: 'Gözlenen (ölçek puanı) değişkenlerle aracılık / düzenleyicilik hipotezlerinde.', varsayim: 'EKK varsayımları; dolaylı etkiler yüzdelik bootstrap ile sınanır.' },
    apa: { ne: 'Hesaplanan sayılardan kurulan APA 7 bulgular metni taslağı.', zaman: 'Bulgular bölümünü yazmaya başlarken.', varsayim: 'Yorum ve kuramsal bağlam sizin; metin yalnız sayıları aktarır.' },
    iz: { ne: 'Kestirimin adım adım hesap izi (yineleme, ağırlıklar).', zaman: 'Sonucu denetlemek ya da öğretmek için.', varsayim: '' },
    'tra-harman': { ne: 'Ortak yöntem varyansı: Harman tek faktör testi ve tam eşdoğrusallık VIF.', zaman: 'Bütün değişkenler aynı anketle aynı kişilerden toplandıysa.', varsayim: 'Test asgari bir denetimdir; anket tasarımındaki önlemleri de yazın.' },
    'tra-evren': { ne: 'Evren büyüklüğüne göre gerekli örneklem (oran kestirimi).', zaman: 'Yöntem bölümünde örneklemi gerekçelendirmek için.', varsayim: 'Model testleri için güç analizi ayrıca gerekir.' },
    'tra-kvkk': { ne: 'KVKK ve etik beyanı metni.', zaman: 'Yöntem bölümü için.', varsayim: 'Etik kurul bilgisini kendiniz ekleyin.' }
  };
  /* ---------------- SEM ---------------- */
  const SEM = {
    ozet: { ne: 'Modelin künyesi: gözlem, serbest parametre, serbestlik derecesi, kestirim yöntemi ve χ².', zaman: 'Her kestirimden sonra önce buraya bakın.', varsayim: 'sd < 0 ise model tanımlanmamıştır; sd = 0 ise uyum test edilemez.' },
    uyum: { ne: 'Mutlak, artırmalı ve yalınlık uyum indeksleri (χ²/sd, CFI, TLI, RMSEA, SRMR…).', zaman: 'Ölçüm ve yapısal modelin veriye uyumunu raporlamak için.', varsayim: 'Eşikler kesin kural değildir; birkaç ölçüt birlikte değerlendirilir.' },
    olcut: { ne: 'Uyum ölçütlerinin yayımlanmış eşik değerleri ve kaynakları.', zaman: 'Yöntem bölümünde ölçüt gerekçesi verirken.', varsayim: '' },
    tahmin: { ne: 'Regresyon ağırlıkları, kovaryanslar, varyanslar; standart hata, C.R. ve p.', zaman: 'Faktör yüklerini ve yol katsayılarını yorumlamak için.', varsayim: 'ML kestirimi çok değişkenli normallik varsayar; ihlalde bootstrap ya da sağlam düzeltme kullanın.' },
    gecer: { ne: 'Yakınsak ve ayırt edici geçerlik: CR, AVE, MSV, HTMT, Fornell-Larcker.', zaman: 'DFA sonrasında ölçüm modelinin geçerliğini raporlarken.', varsayim: '' },
    araci: { ne: 'Dolaylı, doğrudan ve toplam etkiler ile bootstrap güven aralıkları.', zaman: 'Aracılık hipotezlerinde.', varsayim: 'Bootstrap gerektirir (Analiz › Bootstrap).' },
    etki: { ne: 'Doğrudan, dolaylı ve toplam etki matrisleri.', zaman: 'Karmaşık yol modellerinde etkileri ayrıştırmak için.', varsayim: '' },
    mi: { ne: 'Değişiklik indeksleri: hangi parametre serbest bırakılırsa χ² ne kadar düşer.', zaman: 'Uyum zayıfsa olası kuramsal gerekçeli değişiklikleri görmek için.', varsayim: 'Kuramsız değişiklik modeli veriye özgü kılar (aşırı uyum).' },
    normal: { ne: 'Tek ve çok değişkenli normallik (çarpıklık, basıklık, Mardia) ve Mahalanobis uç değerleri.', zaman: 'ML kestirimi öncesinde varsayım denetimi için.', varsayim: '' },
    degismez: { ne: 'Ölçme değişmezliği: biçimsel, metrik, skaler, katı modeller ve farkları.', zaman: 'Grupları (cinsiyet, ülke) karşılaştırmadan önce.', varsayim: 'Grup ortalamalarını karşılaştırmak için en az skaler değişmezlik gerekir.' },
    hipotez: { ne: 'Hipotezlere karşılık gelen yolların özet tablosu (desteklendi / desteklenmedi).', zaman: 'Bulgular bölümünde hipotez sonuçlarını özetlemek için.', varsayim: '' },
    boot: { ne: 'Bootstrap standart hataları ve güven aralıkları (yüzdelik ve yanlılığı düzeltilmiş).', zaman: 'Normallik ihlalinde ve dolaylı etkilerde.', varsayim: 'En az 2.000 örneklem önerilir.' },
    bayes: { ne: 'Bayesçi kestirim: sonsal dağılım özetleri ve güvenilir aralıklar.', zaman: 'Küçük örneklemde ya da önsel bilgi kullanılacaksa.', varsayim: 'Önsel dağılım seçimi raporlanmalıdır.' },
    karsi: { ne: 'İç içe modellerin χ² farkı ve bilgi ölçütleriyle karşılaştırılması.', zaman: 'Rakip modeller arasında seçim yaparken.', varsayim: 'χ² farkı yalnız iç içe modellerde geçerlidir.' },
    eksik: { ne: 'Eksik veri örüntüsü ve FIML kestirimi.', zaman: 'Veride eksik değer varsa.', varsayim: 'FIML, verinin rastgele eksik (MAR) olduğunu varsayar.' },
    coklu: { ne: 'Çoklu atama ile kestirim ve Rubin kurallarıyla birleştirme.', zaman: 'Eksik veriyi FIML dışında ele almak için.', varsayim: 'MAR varsayımı.' },
    saglam: { ne: 'Satorra-Bentler ölçeklenmiş χ² ve sağlam standart hatalar.', zaman: 'Normallik ihlal edildiğinde.', varsayim: '' },
    sirali: { ne: 'Sıralı (Likert) göstergeler için WLSMV kestirimi.', zaman: '5 ve daha az kategorili, çarpık Likert verisinde.', varsayim: 'Yeterli örneklem gerekir.' },
    karisim: { ne: 'Gizil sınıf / karışım modeli.', zaman: 'Gözlenmeyen alt gruplar arandığında.', varsayim: 'Sınıf sayısı bilgi ölçütleri ve entropiyle seçilir.' },
    arama: { ne: 'Belirtim araması: aday modellerin otomatik karşılaştırılması.', zaman: 'Keşfedici aşamada.', varsayim: 'Bulunan model kuramla desteklenmeli ve yeni veride sınanmalıdır.' },
    moment: { ne: 'Örneklem ve modelin öngördüğü kovaryans / ortalama matrisleri.', zaman: 'Uyumsuzluğun nerede olduğunu görmek için.', varsayim: '' },
    artik: { ne: 'Artık (kalıntı) kovaryanslar.', zaman: 'Uyum bozukluğunun kaynağını bulmak için.', varsayim: 'Standartlaştırılmış artıklarda |2,58| üstü dikkat ister.' },
    ortalama: { ne: 'Ortalamalar ve kesişimler.', zaman: 'Ortalama yapısı içeren modellerde (değişmezlik, gizil ortalama).', varsayim: '' },
    puan: { ne: 'Faktör puanı ağırlıkları.', zaman: 'Gizil değişken puanı hesaplamak için.', varsayim: '' },
    tanim: { ne: 'Kullanıcının tanımladığı parametreler (ör. dolaylı etki = a*b).', zaman: 'Özel etkileri test etmek için.', varsayim: 'Anlamlılık için bootstrap kullanın.' },
    kararlilik: { ne: 'Yinelemeli (geri beslemeli) modellerin kararlılık indeksi.', zaman: 'Karşılıklı nedensellik içeren modellerde.', varsayim: '1’den küçük olmalıdır.' },
    kovest: { ne: 'Kestirimlerin kovaryans ve korelasyon matrisi.', zaman: 'Parametreler arası bağımlılığı denetlemek için.', varsayim: '' },
    notlar: { ne: 'Kestirim uyarıları ve model notları.', zaman: 'Her zaman göz atın: Heywood durumu, tanımlanma sorunları burada görünür.', varsayim: '' },
    soz: { ne: 'Modelin lavaan sözdizimi.', zaman: 'R’de yeniden üretmek ya da ek olarak sunmak için.', varsayim: '' },
    program: { ne: 'Program çıktısı.', zaman: '', varsayim: '' },
    process: PLS.process,
    'ek-harman': PLS['tra-harman'], 'ek-evren': PLS['tra-evren'], 'ek-kvkk': PLS['tra-kvkk']
  };
  /* ---------------- Power: analiz türleri, aileler, testler ---------------- */
  const TUR = { apriori: 'İstenen güce (çoğunlukla .80) ulaşmak için gereken en az örneklem büyüklüğü. Veri toplamadan önce yapılır; tezlerde en çok kullanılan türdür.', posthoc: 'Elde edilen örneklem ve etki büyüklüğüyle ulaşılan güç. Yalnız gözlenen etkiden hesaplanan "gözlenen güç" bilgi vermez; kuramsal ya da önceki çalışmalardan gelen etki kullanın.', duyarlilik: 'Mevcut örneklemle istenen güçte saptanabilecek en küçük etki büyüklüğü. Örneklem önceden belli olduğunda (ör. bir okulun tüm öğrencileri) en dürüst raporlama budur.', olcut: 'Belirli bir güç için gereken α düzeyi.', uzlasma: 'β/α oranına göre α ve gücü birlikte belirler; örneklem sınırlıyken kullanılır.' };
  const AILE = { t: 'Ortalamalar ve regresyon katsayıları; normal dağılım ve (bağımsız gruplarda) varyans eşitliği varsayılır.', F: 'Varyans analizi ve regresyon; normallik, varyansların eşitliği ve gözlemlerin bağımsızlığı varsayılır.', x2: 'Olumsallık tabloları ve varyans testleri; beklenen frekansların yeterince büyük olduğu varsayılır.', z: 'Büyük örneklem yaklaşımı (korelasyon farkları, oranlar, lojistik ve Poisson regresyon).', exact: 'Kesin (binom) dağılıma dayanan testler; küçük örneklemde ve oranlarda.', sem: 'Yapısal eşitlik modeli, aracılık ve eşdeğerlik testleri için güç.' };
  const POWER = {
    t_bagimsiz: ['İki bağımsız grubun ortalamaları farklı mı (bağımsız örneklem t testi)?', 'Deney ve kontrol grubu, kadın ve erkek karşılaştırması.'],
    t_bag: ['Aynı kişilerin iki ölçümü arasında fark var mı (eşleştirilmiş t testi)?', 'Ön test ve son test karşılaştırması.'],
    t_ort1: ['Bir grubun ortalaması belirli bir değerden farklı mı?', 'Ölçek ortalamasının orta noktadan (ör. 3) farkı.'],
    t_nb: ['İkili bir değişkenle sürekli bir değişken arasındaki nokta çift serili korelasyon.', 'Cinsiyet ile başarı puanı ilişkisi.'],
    t_egim1: ['Tek yordayıcılı regresyonda eğimin sıfırdan farkı.', 'Çalışma süresinin başarıyı yordaması.'],
    t_egim2: ['İki grubun regresyon eğimleri farklı mı?', 'Bir etkinin iki ülkede aynı güçte olup olmadığı.'],
    t_regk: ['Çoklu regresyonda tek bir katsayının sıfırdan farkı.', 'Diğer değişkenler sabitken bir yordayıcının katkısı.'],
    w_ort1: ['Tek örneklem Wilcoxon işaretli sıralar testi (normal olmayan veri).', 'Ortanca değerin belirli bir değerden farkı.'],
    w_bag: ['Eşleştirilmiş Wilcoxon testi (normal olmayan ön-son test).', 'Küçük ve çarpık ön-son test verisi.'],
    w_mwu: ['Mann-Whitney U testi (iki bağımsız grup, normal olmayan veri).', 'Sıralı ya da çarpık veride iki grup karşılaştırması.'],
    t_genel: ['Merkezî olmayan t dağılımı parametresinden genel güç.', 'Özel tasarımlarda, parametre biliniyorsa.'],
    f_anova1: ['Tek yönlü ANOVA: k grubun ortalamaları eşit mi?', 'Üç ya da daha fazla öğretim yönteminin karşılaştırılması.'],
    f_anova_ozel: ['Çok faktörlü ANOVA’da ana etkiler ve etkileşimler.', '2 × 3 deneysel desen.'],
    f_ancova: ['Ortak değişkenle düzeltilmiş ANOVA (ANCOVA).', 'Ön test puanı kontrol edilerek son test karşılaştırması.'],
    f_rm_ara: ['Tekrarlı ölçümler ANOVA’da gruplar arası etki.', 'Deney ve kontrol grubunun tüm ölçümlerdeki ortalama farkı.'],
    f_rm_ic: ['Tekrarlı ölçümler ANOVA’da zaman (grup içi) etkisi.', 'Üç ölçüm zamanı arasında değişim.'],
    f_rm_etk: ['Tekrarlı ölçümler ANOVA’da grup × zaman etkileşimi.', 'Değişimin gruplar arasında farklı olup olmadığı (deneysel tezlerin ana sorusu).'],
    f_hot1: ['Hotelling T²: tek grubun ortalama vektörü.', 'Birden çok bağımlı değişkenin birlikte test edilmesi.'],
    f_hot2: ['Hotelling T²: iki grubun ortalama vektörleri.', 'İki grubun birden çok değişkende birlikte karşılaştırılması.'],
    f_manova: ['MANOVA genel etkiler.', 'Birden çok bağımlı değişkenli grup karşılaştırması.'],
    f_manova_ozel: ['MANOVA özel etkiler ve etkileşimler.', 'Çok faktörlü MANOVA desenleri.'],
    f_rmm_ara: ['Tekrarlı ölçümler MANOVA: gruplar arası etki.', 'Çok değişkenli tekrarlı ölçümler.'],
    f_rmm_ic: ['Tekrarlı ölçümler MANOVA: grup içi etki.', 'Çok değişkenli tekrarlı ölçümler.'],
    f_rmm_etk: ['Tekrarlı ölçümler MANOVA: iç-arası etkileşim.', 'Çok değişkenli tekrarlı ölçümler.'],
    f_r2: ['Çoklu regresyonda R² sıfırdan farklı mı?', 'Birkaç yordayıcının birlikte bağımlı değişkeni açıklaması.'],
    f_r2artis: ['Hiyerarşik regresyonda eklenen değişkenlerin R² artışı.', 'Kontrol değişkenlerinden sonra ana değişkenlerin katkısı.'],
    f_var2: ['İki varyans eşit mi (F testi)?', 'İki grubun puan dağılımının yayılımı.'],
    f_genel: ['Merkezî olmayan F dağılımından genel güç.', 'Özel tasarımlar.'],
    k_uyum: ['Ki-kare uyum iyiliği ve bağımsızlık testleri.', 'Kategorik değişkenler arası ilişki (çapraz tablo).'],
    k_var: ['Bir varyansın belirli bir değerden farkı.', 'Ölçüm tutarlılığının bir standarda göre sınanması.'],
    k_genel: ['Merkezî olmayan χ² dağılımından genel güç.', 'Özel tasarımlar.'],
    z_r2: ['İki bağımsız grubun korelasyon katsayıları farklı mı?', 'İki ülkede aynı ilişkinin gücü.'],
    z_rbag: ['Aynı örneklemde ortak bir değişkeni paylaşan iki korelasyon farklı mı?', 'X’in Y ile ve Z’nin Y ile ilişkisinin karşılaştırılması.'],
    z_rbag0: ['Aynı örneklemde ortak değişkeni olmayan iki korelasyonun farkı.', 'İki ayrı değişken çiftinin ilişki gücü.'],
    z_genel: ['Normal dağılımdan genel güç.', 'Özel tasarımlar.'],
    t_kesisim: ['İki grubun regresyon kesişimlerinin farkı.', 'Eğimler eşitken gruplar arası düzey farkı.'],
    e_r: ['Korelasyonun sıfırdan (ya da bir değerden) farkı; kesin dağılımla.', 'İki ölçek puanı arasındaki ilişki (korelasyonel tezler).'],
    e_regrast: ['Rastgele yordayıcılı çoklu regresyon (kesin).', 'Yordayıcıların da örneklemden geldiği gözlemsel çalışmalar.'],
    e_binom: ['Bir oranın belirli bir değerden farkı (binom testi).', 'Bir uygulamayı tercih edenlerin oranının %50’den farkı.'],
    e_isaret: ['İşaret testi.', 'Eşleştirilmiş veride yalnız artış / azalış yönü.'],
    e_genel: ['Genel binom testi.', 'Özel tasarımlar.'],
    e_mcnemar: ['Eşleştirilmiş iki oran (McNemar).', 'Eğitimden önce ve sonra "evet" diyenlerin oranı.'],
    e_fisher: ['İki bağımsız oranın farkı (Fisher kesin testi).', 'Küçük örneklemde 2 × 2 tablo.'],
    e_kosulsuz: ['İki bağımsız oran, koşulsuz kesin test.', 'Fisher testine göre daha güçlü küçük örneklem karşılaştırması.'],
    e_kosulsuz_ofset: ['İki bağımsız oranda üstünlük / eşit olmama testi.', 'Yeni yöntemin eskisinden belirli bir paydan daha kötü olmadığını göstermek.'],
    z_oran2: ['İki bağımsız oranın farkı (büyük örneklem).', 'İki grupta bir davranışın görülme oranı.'],
    z_lojistik: ['Lojistik regresyonda bir yordayıcının etkisi (odds oranı).', 'Risk faktörünün ikili bir sonucu yordaması.'],
    z_poisson: ['Poisson regresyonunda bir yordayıcının etkisi.', 'Sayım verisi (olay sayısı).'],
    z_tetra: ['Tetrakorik korelasyon.', 'İki ikili değişkenin altında yatan sürekli ilişkiler.'],
    sem_rmsea: ['SEM’de RMSEA’ya dayalı model uyum testinin gücü (MacCallum, Browne ve Sugawara, 1996).', 'DFA ve yapısal model içeren tezlerde örneklemi gerekçelendirmek.'],
    sem_fark: ['İç içe iki SEM modelinin farkını saptama gücü.', 'Rakip modellerin karşılaştırılması.'],
    mc_aracilik: ['Basit aracılık modelinde dolaylı etki için Monte Carlo güç.', 'Aracılık hipotezi olan tezler.'],
    pls_kok: ['PLS-SEM için en az örneklem (ters karekök yöntemi).', 'PLS-SEM kullanan tezlerde örneklemi gerekçelendirmek.'],
    t_tost2: ['Eşdeğerlik testi (TOST): iki grubun pratik olarak aynı olduğunu göstermek.', 'Yeni yöntemin eskisi kadar etkili olduğunu iddia etmek.'],
    t_tost1: ['Eşleştirilmiş / tek örneklem eşdeğerlik testi.', 'Ön ve son ölçümün eşdeğer olduğunu göstermek.']
  };
  const POWER_KART = { girdi: 'Testin girdileri: etki büyüklüğü, α (I. tip hata), güç (1 − β) ve tasarıma özgü parametreler. Etki büyüklüğünü önceki çalışmalardan ya da Cohen’in (1988) ölçütlerinden alın; "Belirle" düğmesi ortalama ve SS’den hesaplar.', cikti: 'Seçilen analiz türüne göre hesaplanan değerler: merkezî olmama parametresi, kritik değer, serbestlik dereceleri, toplam örneklem ve gerçek güç.', dagilim: 'H0 (kırmızı) ve H1 (mavi) altındaki dağılımlar; kritik değerin sağında kalan H1 alanı güçtür.', egri: 'Örneklem büyüklüğü (ya da etki) değiştikçe gücün nasıl değiştiği; tezde örneklem gerekçesi olarak sunulabilir.', rapor: 'Yöntem bölümüne konulacak paragraf ve kaynakça; sayılar hesaplanan değerlerdir.', protokol: 'Yapılan bütün hesapların kaydı; rapora ve ek dosyaya aktarılabilir.' };

  /* ---------------- pencere ---------------- */
  const CSS = `.bilgi-d{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;border:0;background:transparent;color:var(--mute,#667);font:600 16px/1 system-ui,sans-serif;cursor:pointer;padding:0;margin-left:6px;flex:none;vertical-align:middle}.bilgi-d:hover{color:var(--acc,#06c)}.bilgi-d:focus-visible{color:var(--acc,#06c);outline:2px solid var(--acc,#06c);outline-offset:1px}
.bilgi-s{position:fixed;inset:0;z-index:9999;background:rgba(10,14,25,.45);display:flex;align-items:center;justify-content:center;padding:16px}.bilgi-k{background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccd);border-radius:14px;box-shadow:var(--shadow,0 20px 60px rgba(0,0,0,.3));max-width:560px;width:100%;max-height:82vh;overflow:auto;padding:18px 20px 16px;font-size:.9rem;line-height:1.55}
.bilgi-k .bk-u{font-size:.7rem;letter-spacing:.08em;text-transform:uppercase;color:var(--acc,#06c);font-weight:700}.bilgi-k h3{margin:2px 0 10px;font-size:1.08rem}.bilgi-k h4{margin:12px 0 2px;font-size:.78rem;letter-spacing:.04em;text-transform:uppercase;color:var(--mute,#667)}.bilgi-k p{margin:2px 0}.bilgi-k .bk-x{float:right;border:0;background:transparent;color:var(--mute,#667);font-size:1.1rem;cursor:pointer}.bilgi-k .bk-a{margin-top:14px;font-size:.75rem;color:var(--faint,#889)}
.bilgi-k:has(.bk-t) .bk-a{display:none}.bilgi-k .bk-t h2{font-size:1.15rem;margin:0 0 6px}.bilgi-k .bk-t h3{font-size:.95rem;margin:18px 0 4px}.bilgi-k .bk-t h4{text-transform:none;letter-spacing:0;font-size:.88rem;color:var(--ink,#111)}.bilgi-k .bk-t ul{padding-left:18px;margin:4px 0}.bilgi-k .bk-t li{margin:3px 0}.bilgi-k .bk-t a{color:var(--acc,#06c)}
.bk-kur{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line,#ccd)}.bk-kur button{border:1px solid var(--acc,#06c);color:var(--acc,#06c);background:transparent;border-radius:9px;padding:7px 14px;font-weight:700;cursor:pointer}.bk-kur span{font-size:.82rem;color:var(--mute,#667)}
.mi .bilgi-d{margin-left:auto;margin-right:-2px}.mi-bilgi-var{display:flex!important;align-items:center;gap:6px}`;
  let cssTamam = false;
  function stil() { if (cssTamam || typeof document === 'undefined') return; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); cssTamam = true; }
  const dugme = (veri, etiket) => `<button type="button" class="bilgi-d" ${veri} aria-label="${esc(etiket || 'Bilgi')}" title="${esc(etiket || 'Bilgi')}">ⓘ</button>`;
  /* o: { ust, baslik, ne, zaman, varsayim, okuma, kaynak, html } (html varsa bölümlerin önüne konur, HTML olarak) */
  function html(o) { const bol = (k) => (o[k] ? `<h4>${B[k]}</h4><p>${esc(o[k])}</p>` : '');
    return `<button class="bk-x" data-bk-x aria-label="Kapat">✕</button>${o.ust ? `<div class="bk-u">${esc(o.ust)}</div>` : ''}<h3>${esc(o.baslik || '')}</h3>${o.html || ''}${bol('ne')}${bol('zaman')}${bol('varsayim')}${bol('okuma')}${bol('kaynak')}<div class="bk-a">Bu açıklama genel yöntem bilgisidir; tezinizde danışmanınızın ve kaynaklarınızın önerisine uyun.</div>`; }
  function ac(o) { if (typeof document === 'undefined' || !o) return; stil(); kapat(); const s = document.createElement('div'); s.className = 'bilgi-s'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.innerHTML = `<div class="bilgi-k">${html(o)}</div>`;
    const once = document.activeElement; s.onclick = (e) => { if (e.target === s || e.target.closest('[data-bk-x]')) kapat(); }; s._tus = (e) => { if (e.key === 'Escape') kapat(); }; document.addEventListener('keydown', s._tus); s._once = once; document.body.appendChild(s); const x = s.querySelector('[data-bk-x]'); x && x.focus(); }
  function kapat() { if (typeof document === 'undefined') return; document.querySelectorAll('.bilgi-s').forEach((s) => { document.removeEventListener('keydown', s._tus); s.remove(); if (s._once && s._once.focus) s._once.focus(); }); }
  /* 26.12.2026: sayfada duran #tanit bölümü (tools/analiz-tanit.js) pencerede; kur düğmesi KURULUM ile */
  function tanit() { if (typeof document === 'undefined') return; const t = document.getElementById('tanit'); if (!t) return; ac({ ust: '', baslik: '', html: `<div class="bk-t">${t.innerHTML}</div><div class="bk-kur"><button type="button" data-bk-kur>Uygulama olarak kur</button><span data-bk-yol role="status"></span></div>` });
    const k = document.querySelector('.bilgi-s [data-bk-kur]'), y = document.querySelector('.bilgi-s [data-bk-yol]'); if (!k || typeof KURULUM === 'undefined' || !KURULUM.kur) { if (k) k.parentElement.remove(); return; } if (KURULUM.kurulu) { k.remove(); y.textContent = KURULUM.yol(); return; }
    k.onclick = async () => { const s = await KURULUM.kur(); y.textContent = s === 'elle' ? KURULUM.yol() : s === 'kuruldu' ? 'Kuruldu. Uygulamayı ana ekranınızda ya da uygulama listenizde bulabilirsiniz.' : ''; }; }
  /* uygulamaya göre içerik */
  function pls(id, baslik) { const k = PLS[id] || (String(id).startsWith('tra-') ? PLS[id] : null); if (!k) return null; return Object.assign({ ust: 'Acadex PLS', baslik }, k, { okuma: (typeof TRA !== 'undefined' && TRA.REHBER.pls[id]) || k.okuma || '' }); }
  function sem(id, baslik) { const k = SEM[id]; if (!k) return null; return Object.assign({ ust: 'Acadex SEM', baslik }, k, { okuma: (typeof TRA !== 'undefined' && TRA.REHBER.sem[id]) || k.okuma || '' }); }
  function power(T, tur) { const p = POWER[T.id] || ['', '']; return { ust: 'Acadex Power · ' + ((typeof PW !== 'undefined' && PW.AILE[T.aile] && PW.AILE[T.aile].tr) || ''), baslik: T.ad.tr, ne: p[0], zaman: p[1] ? 'Örnek: ' + p[1] : '', varsayim: AILE[T.aile] || '', okuma: tur && TUR[tur] ? `${(typeof PW !== 'undefined' && PW.TUR[tur] ? PW.TUR[tur].tr : tur)}: ${TUR[tur]}` : '', kaynak: 'Faul, Erdfelder, Lang ve Buchner (2007, 2009); Cohen (1988).' }; }
  function stat(def) { if (!def) return null; return { ust: 'Acadex Stat · ' + (def.group || ''), baslik: def.title, html: `<div class="bk-h">${def.help || ''}</div>` }; }
  return { ac, kapat, html, dugme, stil, tanit, pls, sem, power, stat, PLS, SEM, POWER, POWER_KART, TUR, AILE };
})();
if (typeof module !== 'undefined') module.exports = BILGI;
