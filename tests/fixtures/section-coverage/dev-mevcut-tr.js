'use strict';
const { D, R, C } = require('./_yardim.js');
const Z = 'zorunlu_bolum';
module.exports = [
 C('M-TR-01', 'mevcut', 'biyoloji', 'tr', 'Fotosentez', 'Işık reaksiyonlarını ve Calvin döngüsünü anlat.', [
   D('Işığa Bağımlı Tepkimeler', 'Klorofil güneş ışığını tilakoid zarında soğurarak elektron taşıma zincirini başlatır | Su molekülleri parçalanır ve ortama oksijen salınır | ATP ile NADPH bu aşamada üretilen enerji taşıyıcılarıdır'),
   D('Karbon Fiksasyonu', 'Calvin döngüsü stromada gerçekleşir ve karbondioksit organik bileşiğe dönüştürülür | Rubisco enzimi karbon bağlama basamağını katalizler | Döngü ATP ile NADPH tüketerek glikoz öncülleri oluşturur')],
   [R('ışık reaksiyonları', 'Işık reaksiyonlarını', Z, 'SATISFIED'), R('Calvin döngüsü', 'Calvin döngüsünü', Z, 'SATISFIED')]),
 C('M-TR-02', 'mevcut', 'hukuk', 'tr', 'Sözleşmeler hukuku', 'Sözleşmenin kurulmasını ve hükümsüzlük hâllerini açıkla.', [
   D('Sözleşmenin Kurulma Aşaması', 'İcap ve kabul iradelerinin karşılıklı ve birbirine uygun açıklanmasıyla sözleşme kurulur | Şekil şartı gereken işlemlerde yazılı belge aranır | Kurulma anı hak ve borçların doğduğu andır'),
   D('Geçersiz Sözleşmeler', 'Kesin hükümsüzlük kanuna aykırı ve ahlaka aykırı sözleşmelerde kendiliğinden ortaya çıkar | İptal edilebilirlik hata hile ve korkutma durumlarında ileri sürülür | Hükümsüz sözleşme taraflar bakımından sonuç doğurmaz')],
   [R('sözleşmenin kurulması', 'Sözleşmenin kurulmasını', Z, 'SATISFIED'), R('hükümsüzlük hâlleri', 'hükümsüzlük hâllerini', Z, 'SATISFIED')]),
 C('M-TR-03', 'mevcut', 'ekonomi', 'tr', 'Para politikası', 'Enflasyonun nedenlerini ve merkez bankası araçlarını göster.', [
   D('Fiyat Artışının Kaynakları', 'Talep artışı toplam harcamaların üretim kapasitesini aşmasıyla fiyatları yukarı çeker | Maliyet baskısı hammadde ve ücret yükselişinden doğar | Beklentiler fiyat belirleme davranışını kalıcı biçimde etkiler'),
   D('Politika Faiz Oranı ve Araçlar', 'Merkez bankası politika faizini değiştirerek kredi talebini yönlendirir | Zorunlu karşılık oranları bankaların kredi verme kapasitesini sınırlar | Açık piyasa işlemleri piyasadaki likiditeyi ayarlar')],
   [R('enflasyonun nedenleri', 'Enflasyonun nedenlerini', Z, 'SATISFIED'), R('merkez bankası araçları', 'merkez bankası araçlarını', Z, 'SATISFIED')]),
 C('M-TR-04', 'mevcut', 'bilisim', 'tr', 'Veri tabanı tasarımı', 'Normalleştirme ve indeksleme konularını işle.', [
   D('Tabloların Normal Formlara Getirilmesi', 'Birinci normal form tekrarlayan grupların ayrı satırlara taşınmasını ister | İkinci ve üçüncü normal formlar kısmi ve geçişli bağımlılıkları ortadan kaldırır | Amaç veri tekrarını ve güncelleme anomalilerini azaltmaktır'),
   D('İndeks Yapıları', 'B ağacı indeksleri aralık sorgularında hızlı erişim sağlar | Kümelenmiş indeks satırların fiziksel sırasını belirler | Gereksiz indeksler yazma maliyetini yükselttiği için dikkatli seçilmelidir')],
   [R('normalleştirme', 'Normalleştirme', Z, 'SATISFIED'), R('indeksleme', 'indeksleme', Z, 'SATISFIED')]),
 C('M-TR-05', 'mevcut', 'egitim', 'tr', 'Ölçme ve değerlendirme', 'Ölçme ve değerlendirme kavramlarını ve geçerlik güvenirliği açıkla.', [
   D('Ölçülen Özellikler ve Değerlendirme Yolları', 'Ölçme bir özelliğin sayısal olarak ifade edilmesidir | Değerlendirme ölçüm sonuçlarına ölçüt temelinde yargı getirmektir | Sınavlar ödevler ve gözlem formları yaygın araçlardır'),
   D('Geçerlik ve Güvenirlik', 'Geçerlik testin ölçmeyi hedeflediği özelliği ölçme derecesini gösterir | Güvenirlik ölçüm sonuçlarının tutarlılığını ifade eder | Cronbach alfa iç tutarlılık için sık kullanılan bir göstergedir')],
   [R('ölçme ve değerlendirme', 'Ölçme ve değerlendirme kavramlarını', Z, 'SATISFIED'), R('geçerlik ve güvenirlik', 'geçerlik güvenirliği', Z, 'SATISFIED')]),
 C('M-TR-06', 'mevcut', 'cevre', 'tr', 'Çevre kirliliği', 'Hava kirliliğini ve su kirliliğini karşılaştır.', [
   D('Havanın Kirlenmesi', 'Fosil yakıt kullanımı partikül madde ve azot oksit salımının ana kaynağıdır | Kentlerde trafik yoğunluğu solunum hastalıklarını artırır | Filtre teknolojileri ve temiz enerji kirleticileri azaltır'),
   D('Suların Kirlenmesi', 'Endüstriyel atık sular ağır metalleri akarsulara taşır | Tarımda aşırı gübre kullanımı ötrofikasyona yol açar | Arıtma tesisleri kirlilik yükünü boşaltım öncesinde düşürür')],
   [R('hava kirliliği', 'hava kirliliğini', Z, 'SATISFIED'), R('su kirliliği', 'su kirliliğini', Z, 'SATISFIED')]),
 C('M-TR-07', 'mevcut', 'psikoloji', 'tr', 'Bilişsel gelişim', 'Piaget\'nin evrelerini ve Vygotsky\'nin yakınsal gelişim alanını anlat.', [
   D('Piaget Gelişim Evreleri', 'Duyusal motor evrede çocuk dünyayı eylemleri aracılığıyla tanır | Somut işlemler evresinde mantıksal düşünme somut nesnelerle sınırlıdır | Soyut işlemler evresi hipotetik düşünmeyi mümkün kılar'),
   D('Yakınsal Gelişim Alanı', 'Çocuğun yardımsız yapabildiği ile yardımla yapabildiği görevler arasındaki fark bu alanı oluşturur | İskele kurma yaklaşımı öğretmenin desteğini kademeli olarak azaltır | Sosyal etkileşim bilişsel gelişimin temel kaynağıdır')],
   [R('Piaget evreleri', 'Piaget\'nin evrelerini', Z, 'SATISFIED'), R('yakınsal gelişim alanı', 'yakınsal gelişim alanını', Z, 'SATISFIED')]),
 C('M-TR-08', 'mevcut', 'muhendislik', 'tr', 'Köprü mühendisliği', 'Köprü tiplerini ve yük taşıma ilkelerini sun.', [
   D('Asma Kemer ve Kiriş Köprüler', 'Asma köprülerde yük kablolardan kulelere aktarılır | Kemer köprüler basınç kuvvetiyle çalışır ve taş ya da betonla yapılır | Kiriş köprüler kısa açıklıklar için ekonomik çözümdür'),
   D('Yüklerin Aktarımı', 'Ölü yük yapının kendi ağırlığından oluşur | Hareketli yük araç ve yaya trafiğinden kaynaklanır | Rüzgar ve deprem etkileri tasarımda ek yük kombinasyonu olarak ele alınır')],
   [R('köprü tipleri', 'Köprü tiplerini', Z, 'SATISFIED'), R('yük taşıma ilkeleri', 'yük taşıma ilkelerini', Z, 'SATISFIED')]),
 C('M-TR-09', 'mevcut', 'saglik', 'tr', 'Diyabet yönetimi', 'Tip 1 ve Tip 2 diyabetin farklarını ve beslenme önerilerini yaz.', [
   D('Tip 1 ile Tip 2 Arasındaki Farklar', 'Tip 1 diyabette pankreas insülin üretemez ve hastalık çoğunlukla genç yaşta başlar | Tip 2 diyabette insülin direnci gelişir ve yaşam tarzı etkilidir | Tedavi yaklaşımı iki tipte farklı ilerler'),
   D('Beslenme Önerileri', 'Karbonhidrat miktarı öğünlere dengeli dağıtılmalıdır | Lifli gıdalar kan şekerinin ani yükselmesini önler | Şekerli içecekler sınırlandırılmalı ve porsiyon kontrolü yapılmalıdır')],
   [R('Tip 1 ve Tip 2 farkları', 'Tip 1 ve Tip 2 diyabetin farklarını', Z, 'SATISFIED'), R('beslenme önerileri', 'beslenme önerilerini', Z, 'SATISFIED')]),
 C('M-TR-10', 'mevcut', 'tarih', 'tr', 'Osmanlı modernleşmesi', 'Tanzimat Fermanı\'nı ve Islahat Fermanı\'nı karşılaştır.', [
   D('1839 Gülhane Hattı Hümayunu', 'Can mal ve namus güvenliği tüm tebaa için güvence altına alındı | Vergilerin adil toplanması ve askerlik süresinin düzenlenmesi öngörüldü | Fermanın ilanı hukuk devleti yönünde bir adım sayıldı'),
   D('1856 Islahat Fermanı', 'Gayrimüslim tebaaya eşitlik ilkesi daha ayrıntılı biçimde tanındı | Dini cemaatlerin iç işleyişi yeniden düzenlendi | Ferman Avrupa devletlerinin baskısı altında ilan edildi')],
   [R('Tanzimat Fermanı', 'Tanzimat Fermanı\'nı', Z, 'UNCERTAIN'), R('Islahat Fermanı', 'Islahat Fermanı\'nı', Z, 'SATISFIED')]),
 C('M-TR-11', 'mevcut', 'edebiyat', 'tr', 'Modern Türk romanı', 'Cumhuriyet dönemi romanını ve köy romanı akımını işle.', [
   D('Cumhuriyetin İlk Yılları Romanı', 'Yeni rejimin değerlerini işleyen toplumsal romanlar yazıldı | Yakup Kadri Karaosmanoğlu Kurtuluş Savaşı sonrası toplum eleştirisini ele aldı | Roman dili sadeleşmeye başladı'),
   D('Köy Romanı Akımı', 'Köy gerçekliğini gözleme dayalı bir bakışla yansıtan eserler öne çıktı | Kemal Tahir ve Yaşar Kemal köy yaşamının sorunlarını işledi | Akım toplumcu gerçekçilik çizgisine yaklaştı')],
   [R('Cumhuriyet dönemi romanı', 'Cumhuriyet dönemi romanını', Z, 'SATISFIED'), R('köy romanı akımı', 'köy romanı akımını', Z, 'SATISFIED')]),
 C('M-TR-12', 'mevcut', 'sosyoloji', 'tr', 'Kentleşme', 'Göç hareketlerini ve gecekondulaşmayı ele al.', [
   D('İç Göçün Nedenleri ve Etkileri', 'Tarımda makineleşme kırsal nüfusu kentlere yönlendirir | İş imkanları ve eğitim fırsatları çekici etkenlerdir | Göç alan kentlerde altyapı ve konut baskısı artar'),
   D('Kontrolsüz Yerleşim', 'Gecekondu planlı olmayan ve izinsiz yapılaşmış konutları ifade eder | İmar afları sorunu kalıcı hâle getirmiştir | Kentsel dönüşüm projeleri bu alanları yeniden düzenlemeyi hedefler')],
   [R('göç hareketleri', 'Göç hareketlerini', Z, 'SATISFIED'), R('gecekondulaşma', 'gecekondulaşmayı', Z, 'SATISFIED')]),
 C('M-TR-13', 'mevcut', 'enerji', 'tr', 'Rüzgar enerjisi', 'Türbin bileşenlerini ve kapasite faktörünü açıkla.', [
   D('Rüzgar Türbininin Parçaları', 'Kanatlar rüzgarın hareket enerjisini rotor milinin dönüşüne çevirir | Dişli kutusu düşük devri jeneratör için gerekli yüksek devre yükseltir | Kule ve nacelle sistem bileşenlerini taşır'),
   D('Kapasite Faktörü', 'Kapasite faktörü gerçek üretimin teorik azami üretime oranıdır | Rüzgar hızı dağılımı bu oranı belirleyen ana etkendir | Kara üstü santrallerde değerler genellikle yüzde otuz ile kırk arasındadır')],
   [R('türbin bileşenleri', 'Türbin bileşenlerini', Z, 'SATISFIED'), R('kapasite faktörü', 'kapasite faktörünü', Z, 'SATISFIED')]),
 C('M-TR-14', 'mevcut', 'isletme', 'tr', 'Stratejik yönetim', 'SWOT analizini ve Porter\'ın beş güç modelini anlat.', [
   D('SWOT Çerçevesi', 'Güçlü ve zayıf yönler kurum içi faktörleri tanımlar | Fırsatlar ve tehditler dış çevreden gelen etkileri gösterir | Çıkan matris strateji seçimine yön verir'),
   D('Beş Güç Modeli', 'Rakipler arası rekabet sektörün karlılığını belirleyen ilk güçtür | Yeni girişçilerin tehdidi ve ikame ürünler pazara baskı kurar | Tedarikçi ve alıcıların pazarlık gücü marjı etkiler')],
   [R('SWOT analizi', 'SWOT analizini', Z, 'SATISFIED'), R('beş güç modeli', 'beş güç modelini', Z, 'SATISFIED')]),
 C('M-TR-15', 'mevcut', 'kimya', 'tr', 'Asitler ve bazlar', 'pH kavramını ve tampon çözeltileri anlat.', [
   D('pH Ölçeği', 'pH hidrojen iyonu derişiminin negatif logaritmasıdır | Yedi nötr çözeltiyi gösterir ve düşük değerler asidik ortamı belirtir | Göstergeler ve pH metre ölçümde kullanılır'),
   D('Tamponlama Özelliği', 'Tampon çözelti az miktarda asit veya baz eklendiğinde pH değişimine direnç gösterir | Zayıf asit ve eşlenik bazı birlikte bulunur | Kan ve biyolojik sıvılar doğal tamponlarla dengelenir')],
   [R('pH kavramı', 'pH kavramını', Z, 'SATISFIED'), R('tampon çözeltiler', 'tampon çözeltileri', Z, 'SATISFIED')]),
 C('M-TR-16', 'mevcut', 'hukuk', 'tr', 'İdare hukuku', 'İdari işlemin unsurlarını ve yargısal denetimi açıkla.', [
   D('İdari İşlemin Unsurları', 'Yetki şekil sebep konu ve maksat idari işlemin temel unsurlarıdır | Her unsurdaki sakatlık işlemin hukuka aykırı olmasına yol açar | Unsurların birlikte değerlendirilmesi gerekir'),
   D('İdari Yargı Denetimi', 'İptal davası hukuka aykırı bir işlemin ortadan kaldırılmasını amaçlar | Tam yargı davası idarenin zararı karşılamasını sağlar | Yürütmenin durdurulması kararı geçici koruma sunar')],
   [R('idari işlemin unsurları', 'İdari işlemin unsurlarını', Z, 'SATISFIED'), R('yargısal denetim', 'yargısal denetimi', Z, 'SATISFIED')]),
 C('M-TR-17', 'mevcut', 'bilisim', 'tr', 'Yapay zekâ etiği', 'Algoritmik yanlılığı ve şeffaflık ilkesini incele.', [
   D('Yanlı Algoritmalar', 'Eğitim verisindeki dengesizlik algoritma kararlarında ayrımcılığa yol açabilir | İşe alım ve kredi sistemlerinde örnekler sık rapor edilir | Veri çeşitliliği ve düzenli denetim yanlılığı azaltır'),
   D('Şeffaflık ve Açıklanabilirlik', 'Kullanıcılar kararın nasıl alındığını anlayabilmelidir | Açıklanabilir yapay zekâ yöntemleri model davranışını görünür kılar | Düzenleyici çerçeveler belgeleme yükümlülüğü getirir')],
   [R('algoritmik yanlılık', 'algoritmik yanlılığı', Z, 'SATISFIED'), R('şeffaflık ilkesi', 'şeffaflık ilkesini', Z, 'SATISFIED')]),
 C('M-TR-18', 'mevcut', 'saglik', 'tr', 'Halk sağlığı', 'Aşılamayı ve salgın yönetimini sun.', [
   D('Aşı Programları', 'Aşılanma bulaşıcı hastalıkların görülme sıklığını belirgin biçimde azaltır | Sürü bağışıklığı yeterli oranda aşılanmayla ortaya çıkar | Soğuk zincir aşının etkinliğini korumak için zorunludur'),
   D('Salgın Yönetimi', 'Erken uyarı ve temas takibi yayılımı yavaşlatır | Karantina ve izolasyon uygulamaları bulaş zincirini keser | Şeffaf bilgilendirme toplumsal uyumu destekler')],
   [R('aşılama', 'Aşılamayı', Z, 'SATISFIED'), R('salgın yönetimi', 'salgın yönetimini', Z, 'SATISFIED')]),
 C('M-TR-19', 'mevcut', 'ekonomi', 'tr', 'Uluslararası ticaret', 'Karşılaştırmalı üstünlüğü ve gümrük tarifelerini anlat.', [
   D('Karşılaştırmalı Üstünlük Kuramı', 'Ülkeler fırsat maliyeti en düşük malı üretip ihraç eder | Ricardo iki ülke iki mal örneğiyle kazancı göstermiştir | Serbest ticaret her iki tarafın refahını artırabilir'),
   D('Tarife Uygulamaları', 'İthalat vergisi yerli üreticiyi korurken tüketici fiyatlarını yükseltir | Tarife dışı engeller kota ve standartlarla ortaya çıkar | Dünya Ticaret Örgütü kuralları tarifelerin bağlanmasını gerektirir')],
   [R('karşılaştırmalı üstünlük', 'Karşılaştırmalı üstünlüğü', Z, 'SATISFIED'), R('gümrük tarifeleri', 'gümrük tarifelerini', Z, 'SATISFIED')]),
 C('M-TR-20', 'mevcut', 'cografya', 'tr', 'İklim değişikliği', 'Sera gazlarını ve buzulların erimesini ele al.', [
   D('Sera Gazı Emisyonları', 'Karbondioksit metan ve diazot monoksit atmosferde ısıyı hapseder | Enerji üretimi ulaşım ve tarım başlıca emisyon kaynaklarıdır | Küresel ortalama sıcaklık sanayi öncesine göre belirgin biçimde yükselmiştir'),
   D('Kutup Buzulları', 'Grönland ve Antarktika buz kütleleri hızlanarak erimektedir | Deniz seviyesinin yükselişi kıyı yerleşimlerini tehdit eder | Albedo azalması ısınmayı daha da güçlendirir')],
   [R('sera gazları', 'sera gazlarını', Z, 'SATISFIED'), R('buzulların erimesi', 'buzulların erimesini', Z, 'SATISFIED')]),
];
