'use strict';
const { D, R, C } = require('./_yardim.js');
const Z = 'zorunlu_bolum', BY = 'bicim_yonergesi';
const slaytlar = {
  titr: [D('Titrasyon Düzeneği', 'Büret çözeltisi damla damla ekler ve erlen içindeki örnekle tepkimeye girer | Gösterge dönüm noktasında renk değiştirerek bitişi bildirir | Ölçüm tekrar edilerek ortalama hacim hesaplanır'),
         D('Hata Kaynakları', 'Menisküs okunurken göz hizası kayarsa paralaks hatası oluşur | Dönüm noktasının geçilmesi hacmi fazla gösterir | Cam malzemenin kirli olması ölçümü bozar')],
};
module.exports = [
 /* ---- biçim / üslup / fiil yönergeleri (15) ---- */
 C('B-TR-01', 'bicim', 'kimya', 'tr', 'Titrasyon deneyi', 'Deney düzeneğini açıkla. Hata kaynaklarını tartış. Akademik kaynaklar kullan.', slaytlar.titr,
   [R('deney düzeneği', 'Deney düzeneğini', Z, 'SATISFIED'), R('hata kaynakları', 'Hata kaynaklarını', Z, 'SATISFIED'), R('akademik kaynaklar', 'Akademik kaynaklar kullan', BY, 'NOT_REQUIRED')]),
 C('B-TR-02', 'bicim', 'ekonomi', 'tr', 'Kur politikası', 'Sabit kur ve esnek kur rejimlerini kısaca anlat. Sade bir dil kullan.', [
   D('Sabit Kur Rejimi', 'Merkez bankası paranın değerini belirli bir seviyede tutmayı taahhüt eder | Rezerv kullanımı ve faiz ayarı bu taahhüdü korur | Güven kaybı spekülatif saldırıya yol açabilir'),
   D('Esnek Kur Rejimi', 'Döviz kuru arz ve talebe göre serbestçe belirlenir | Dış şoklar kur üzerinden emilir | Enflasyon hedeflemesi bu rejimle birlikte sık kullanılır')],
   [R('sabit kur', 'Sabit kur ve esnek kur rejimlerini', Z, 'SATISFIED'), R('sade dil', 'Sade bir dil kullan', BY, 'NOT_REQUIRED')]),
 C('B-TR-03', 'bicim', 'tarih', 'tr', 'Roma İmparatorluğu', 'Cumhuriyetten imparatorluğa geçişi yaz. Sunumun akıcı olmasına dikkat et.', [
   D('Cumhuriyetin Çöküşü', 'İç savaşlar ve generallerin gücü senatonun otoritesini zayıflattı | Julius Caesar Rubicon\'u geçerek yönetimi ele aldı | Suikast sonrası iktidar mücadelesi sürdü'),
   D('Augustus ve Principatus', 'Augustus Actium zaferinden sonra tek hakim konuma yükseldi | Cumhuriyet kurumları görünürde korunarak yeni bir düzen kuruldu | Barış dönemi Pax Romana olarak anıldı')],
   [R('cumhuriyetten imparatorluğa geçiş', 'Cumhuriyetten imparatorluğa geçişi', Z, 'SATISFIED'), R('akıcılık', 'akıcı olmasına dikkat et', BY, 'NOT_REQUIRED')]),
 C('B-TR-04', 'bicim', 'bilisim', 'tr', 'Yazılım mühendisliği', 'Çevik yöntemleri ve şelale modelini anlat. Her ikisini de örnekle destekle.', [
   D('Çevik Yöntemler', 'Scrum kısa sprintlerle çalışır ve her sprint sonunda çalışan ürün üretir | Kanban görsel pano ile iş akışını sınırlar | Müşteri geri bildirimi sürekli geliştirmeyi yönlendirir'),
   D('Şelale Modeli', 'Gereksinim tasarım kodlama ve test aşamaları sıralı ilerler | Her aşama bitmeden diğerine geçilmez | Değişiklik maliyeti geç aşamalarda yükselir')],
   [R('çevik yöntemler', 'Çevik yöntemleri', Z, 'SATISFIED'), R('şelale modeli', 'şelale modelini', Z, 'SATISFIED'), R('her ikisi', 'Her ikisini de', BY, 'NOT_REQUIRED')]),
 C('B-TR-05', 'bicim', 'saglik', 'tr', 'Uyku sağlığı', 'Uyku evrelerini ve uykusuzluğun etkilerini göster. Kaynakları belirt.', [
   D('Uykunun Evreleri', 'NREM evreleri hafif uykudan derin uykuya doğru ilerler | REM evresinde rüya görme ve belirgin göz hareketleri yaşanır | Bir uyku döngüsü yaklaşık doksan dakika sürer'),
   D('Yetersiz Uyku Sonuçları', 'Dikkat ve bellek performansı belirgin biçimde düşer | Uzun vadede kalp hastalığı ve diyabet riski artar | Ruh hali dalgalanmaları ve irkilme sık görülür')],
   [R('uyku evreleri', 'Uyku evrelerini', Z, 'SATISFIED'), R('uykusuzluğun etkileri', 'uykusuzluğun etkilerini', Z, 'SATISFIED'), R('kaynak belirtme', 'Kaynakları belirt', BY, 'NOT_REQUIRED')]),
 C('B-TR-06', 'bicim', 'edebiyat', 'tr', 'Divan şiiri', 'Gazel ve kasideyi karşılaştır. Örnek beyitlere yer ver.', [
   D('Gazel Nazım Biçimi', 'Gazel aşk ve şarap temalarını işleyen kısa bir nazım şeklidir | Beyit sayısı genellikle beş ile on beş arasındadır | Matla ve makta bölümleri biçimi belirler'),
   D('Kaside Nazım Biçimi', 'Kaside övgü amacıyla yazılan uzun şiirlerdir | Nesib girizgah methiye ve dua bölümlerinden oluşur | Hükümdar ve devlet büyüklerine sunulurdu')],
   [R('gazel', 'Gazel', Z, 'SATISFIED'), R('kaside', 'kasideyi', Z, 'SATISFIED'), R('örnek beyit', 'Örnek beyitlere yer ver', BY, 'NOT_REQUIRED')]),
 C('B-TR-07', 'bicim', 'fizik', 'tr', 'Newton mekaniği', 'Newton\'un üç yasasını anlat. Günlük hayattan örnek ver.', [
   D('Eylemsizlik Yasası', 'Dış kuvvet etkimeyen cisim hareket durumunu korur | Araç aniden durduğunda yolcular öne doğru savrulur | Kütle eylemsizliğin ölçüsüdür'),
   D('Kuvvet ve Etki Tepki', 'Net kuvvet kütle ile ivmenin çarpımına eşittir | Her etkiye eşit ve zıt bir tepki karşılık gelir | Roketler gaz çıkışıyla ters yönde itilir')],
   [R('Newton\'un üç yasası', 'Newton\'un üç yasasını', Z, 'SATISFIED'), R('günlük örnek', 'Günlük hayattan örnek ver', BY, 'NOT_REQUIRED')]),
 C('B-EN-01', 'bicim', 'chemistry', 'en', 'Titration experiments', 'Explain the apparatus. Discuss sources of error. Use academic sources.', [
   D('Titration Apparatus', 'A burette delivers titrant drop by drop into the flask containing the sample | An indicator changes colour at the endpoint | Repeating the titration gives concordant volumes'),
   D('Where Errors Come From', 'Reading the meniscus at the wrong angle causes parallax error | Overshooting the endpoint overestimates the titre | Dirty glassware contaminates the solutions')],
   [R('apparatus', 'Explain the apparatus', Z, 'SATISFIED'), R('sources of error', 'Discuss sources of error', Z, 'SATISFIED'), R('academic sources', 'Use academic sources', BY, 'NOT_REQUIRED')]),
 C('B-EN-02', 'bicim', 'history', 'en', 'Roman Republic', 'Describe the collapse of the Republic. Keep the tone neutral.', [
   D('Collapse of the Republic', 'Civil wars weakened senate authority and strengthened generals | Caesar crossed the Rubicon and seized power | His assassination triggered another round of conflict'),
   D('The Rise of Augustus', 'Augustus defeated rivals at Actium and became sole ruler | He kept republican forms while concentrating real power | The settlement produced two centuries of relative peace')],
   [R('collapse of the Republic', 'the collapse of the Republic', Z, 'SATISFIED'), R('neutral tone', 'Keep the tone neutral', BY, 'NOT_REQUIRED')]),
 C('B-EN-03', 'bicim', 'computing', 'en', 'Software testing', 'Compare unit tests and integration tests. Make it concise.', [
   D('Unit Tests', 'Unit tests check one function or class in isolation | They run fast and pinpoint failing code quickly | Mocks replace external dependencies'),
   D('Integration Tests', 'Integration tests verify that modules work together correctly | They catch interface mismatches and configuration errors | They run slower and need realistic environments')],
   [R('unit tests', 'unit tests', Z, 'SATISFIED'), R('integration tests', 'integration tests', Z, 'SATISFIED'), R('concise', 'Make it concise', BY, 'NOT_REQUIRED')]),
 C('B-EN-04', 'bicim', 'economics', 'en', 'Trade policy', 'Summarise tariffs and quotas. Both should use the same criteria.', [
   D('Tariffs', 'A tariff is a tax on imported goods that raises domestic prices | It generates revenue and protects local producers | Retaliation can trigger costly trade wars'),
   D('Import Quotas', 'A quota limits the quantity of a good that may be imported | It raises domestic prices without producing tariff revenue | Licences determine who captures the resulting rents')],
   [R('tariffs', 'tariffs', Z, 'SATISFIED'), R('quotas', 'quotas', Z, 'SATISFIED'), R('same criteria', 'Both should use the same criteria', BY, 'NOT_REQUIRED')]),
 C('B-EN-05', 'bicim', 'biology', 'en', 'Genetics', 'Outline Mendel\'s experiments and dominant alleles. Add visuals where useful.', [
   D('Mendel and His Peas', 'Mendel crossed pea plants with contrasting traits over many generations | He counted offspring and found consistent ratios | The results suggested discrete hereditary factors'),
   D('Dominant and Recessive Alleles', 'A dominant allele masks the effect of its recessive partner | Heterozygous plants show the dominant phenotype | A cross of two heterozygotes yields a three to one ratio')],
   [R('Mendel\'s experiments', 'Mendel\'s experiments', Z, 'SATISFIED'), R('dominant alleles', 'dominant alleles', Z, 'SATISFIED'), R('visuals', 'Add visuals where useful', BY, 'NOT_REQUIRED')]),
 C('B-EN-06', 'bicim', 'geography', 'en', 'Rivers', 'Show how rivers erode and deposit sediment. Use clear headings.', [
   D('River Erosion', 'Hydraulic action and abrasion wear away banks and the river bed | Fast flow in the upper course cuts steep valleys | Solution dissolves soluble rocks such as limestone'),
   D('Deposition in the Lower Course', 'Slow flowing water drops fine sediment on floodplains | Meanders migrate and leave oxbow lakes behind | Deltas form where rivers meet standing water')],
   [R('erosion and deposition', 'how rivers erode and deposit sediment', Z, 'SATISFIED'), R('clear headings', 'Use clear headings', BY, 'NOT_REQUIRED')]),
 C('B-EN-07', 'bicim', 'politics', 'en', 'Electoral systems', 'Explain proportional representation and first past the post. Use simple language.', [
   D('First Past the Post', 'The candidate with the most votes in a district wins the seat | The system tends to produce clear majorities | Smaller parties may win few seats despite wide support'),
   D('Proportional Representation', 'Seats are allocated in proportion to the share of votes each party receives | Coalition governments are common under such rules | Voters see more parties represented in parliament')],
   [R('proportional representation', 'proportional representation', Z, 'SATISFIED'), R('first past the post', 'first past the post', Z, 'SATISFIED'), R('simple language', 'Use simple language', BY, 'NOT_REQUIRED')]),
 C('B-EN-08', 'bicim', 'art', 'en', 'Impressionism', 'Present the main painters and the influence of light. Include references.', [
   D('The Main Impressionist Painters', 'Monet Renoir and Pissarro painted outdoors to capture momentary scenes | Degas focused on dancers and café life | Berthe Morisot depicted domestic and family settings'),
   D('Light and Colour', 'Artists used broken brushwork to suggest shimmering light | Shadows were painted with colour rather than black | Series paintings recorded changing daylight on the same subject')],
   [R('main painters', 'the main painters', Z, 'SATISFIED'), R('influence of light', 'the influence of light', Z, 'SATISFIED'), R('references', 'Include references', BY, 'NOT_REQUIRED')]),
 /* ---- kısmi (15) ---- */
 C('K-TR-01', 'kismi', 'ekonomi', 'tr', 'Kripto para', 'Avantajlarını ve dezavantajlarını anlat.', [
   D('Kripto Paranın Avantajları', 'Sınır ötesi transferler dakikalar içinde tamamlanır | İşlem maliyetleri geleneksel havalelere göre düşüktür | Merkeziyetsiz yapı tek bir otoritenin kontrolünü azaltır'),
   D('Kullanım Alanları', 'Dijital varlık ticareti ve ödeme çözümleri yaygınlaşmaktadır | Akıllı sözleşmelerle yeni finansal ürünler tasarlanır | Bazı ülkeler merkez bankası dijital para projelerini yürütür')],
   [R('avantaj ve dezavantaj', 'Avantajlarını ve dezavantajlarını', Z, 'PARTIAL', 'P1', 'avantaj var dezavantaj yok')]),
 C('K-TR-02', 'kismi', 'saglik', 'tr', 'Kanser', 'Kanser tedavilerini ve yan etkilerini sun.', [
   D('Kanser Tedavi Yöntemleri', 'Cerrahi tümörün çıkarılmasını hedefler | Kemoterapi hızlı bölünen hücreleri öldüren ilaçlar kullanır | Radyoterapi yüksek enerjili ışınla tümörü küçültür'),
   D('Tanı ve Evreleme', 'Görüntüleme ve biyopsi tümörün türünü ve yayılımını belirler | Evre bilgisi tedavi planını yönlendirir | Genetik testler hedefe yönelik tedavilere olanak verir')],
   [R('kanser tedavileri ve yan etkileri', 'Kanser tedavilerini ve yan etkilerini', Z, 'PARTIAL', 'P1', 'yan etkiler yok')]),
 C('K-TR-03', 'kismi', 'bilisim', 'tr', 'Bulut bilişim', 'Hizmet modellerini ve güvenlik risklerini açıkla.', [
   D('IaaS PaaS SaaS Modelleri', 'Altyapı hizmeti sanal makine ve depolama kaynaklarını kiralar | Platform hizmeti geliştiricilere hazır çalışma ortamı sunar | Yazılım hizmeti uygulamayı tarayıcı üzerinden sağlar'),
   D('Maliyet ve Esneklik', 'Kullandıkça öde modeli sermaye harcamasını azaltır | Kaynaklar talebe göre hızla büyütülür veya küçültülür | Bölgeler arası çoğaltma süreklilik sağlar')],
   [R('hizmet modelleri ve güvenlik riskleri', 'Hizmet modellerini ve güvenlik risklerini', Z, 'PARTIAL', 'P1', 'güvenlik riskleri yok')]),
 C('K-TR-04', 'kismi', 'hukuk', 'tr', 'Tüketici hukuku', 'Ayıplı mal hükümlerini ve cayma hakkını açıkla.', [
   D('Ayıplı Mal', 'Satılan mal vaat edilen niteliklere sahip değilse ayıplı sayılır | Tüketici onarım değişim ya da bedel indirimi isteyebilir | Ayıp ihbar süreleri kanunda belirtilmiştir'),
   D('Tüketicinin Korunması', 'Haksız şartlar tüketici aleyhine olduğunda geçersiz sayılır | Reklam ve bilgilendirme yükümlülükleri satıcıya aittir | Tüketici hakem heyetleri uyuşmazlıkları çözer')],
   [R('ayıplı mal', 'Ayıplı mal hükümlerini', Z, 'SATISFIED'), R('cayma hakkı', 'cayma hakkını', Z, 'MISSING', 'P0')]),
 C('K-TR-05', 'kismi', 'enerji', 'tr', 'Güneş enerjisi', 'En az üç farklı enerji teknolojisinin kurulu kapasitesini karşılaştır.', [
   D('Kurulu Kapasite Karşılaştırması', 'Teknolojilerin kurulu güçleri aşağıdaki grafikte gösterilmiştir | Güneş en hızlı büyüyen kaynaktır | Rüzgar ikinci sırada yer alır', { grafik: { tur: 'bar', olcut: 'GW', etiketler: ['Güneş', 'Rüzgar', 'Diğer'], degerler: [120, 90, 40] } })],
   [R('en az üç teknoloji', 'En az üç farklı enerji teknolojisinin kurulu kapasitesini karşılaştır', 'miktar', 'PARTIAL', 'P1', 'üç istenmiş, iki ad var')]),
 C('K-EN-01', 'kismi', 'finance', 'en', 'Cryptocurrency', 'Describe the benefits and risks of cryptocurrency.', [
   D('Benefits of Digital Currency', 'Cross border payments settle within minutes at low cost | Decentralised networks reduce dependence on single institutions | Programmable money enables automated financial services'),
   D('How Transactions Are Validated', 'Miners or validators confirm transactions and add blocks to the ledger | Consensus rules prevent double spending | Wallets store the keys that control ownership')],
   [R('benefits and risks', 'the benefits and risks of cryptocurrency', Z, 'PARTIAL', 'P1', 'risks yok')]),
 C('K-EN-02', 'kismi', 'health', 'en', 'Cancer care', 'Explain cancer treatments and their side effects.', [
   D('Cancer Treatment Options', 'Surgery removes the tumour where it can be reached safely | Chemotherapy uses drugs that kill rapidly dividing cells | Radiotherapy shrinks tumours with targeted radiation'),
   D('Diagnosis and Staging', 'Imaging and biopsy establish tumour type and spread | Stage information guides treatment planning | Genetic tests open the door to targeted therapies')],
   [R('treatments and side effects', 'cancer treatments and their side effects', Z, 'PARTIAL', 'P1', 'side effects yok')]),
 C('K-EN-03', 'kismi', 'computing', 'en', 'Cloud computing', 'Cover service models and security risks.', [
   D('Service Models', 'Infrastructure as a service rents virtual machines and storage | Platform as a service supplies a ready development environment | Software as a service delivers applications through a browser'),
   D('Pricing and Elasticity', 'Pay as you go pricing converts capital costs into operating costs | Capacity scales up and down with demand | Multi region replication supports continuity')],
   [R('service models and security risks', 'service models and security risks', Z, 'PARTIAL', 'P1', 'security risks yok')]),
 C('K-EN-04', 'kismi', 'law', 'en', 'Consumer law', 'Explain defective goods remedies and the cooling off period.', [
   D('Defective Goods', 'Goods that do not match the description are treated as defective | Buyers may claim repair replacement or a price reduction | Time limits apply to notifying the seller of the defect'),
   D('Consumer Protection', 'Unfair terms that harm consumers are not binding | Sellers must provide clear pre contract information | Alternative dispute bodies handle complaints cheaply')],
   [R('defective goods remedies', 'defective goods remedies', Z, 'SATISFIED'), R('cooling off period', 'the cooling off period', Z, 'MISSING', 'P0')]),
 C('K-EN-05', 'kismi', 'energy', 'en', 'Storage technologies', 'Compare at least three storage technologies by capacity.', [
   D('Capacity Comparison', 'The chart below compares installed storage capacity | Pumped hydro is the largest by far | Batteries are growing fastest', { grafik: { tur: 'bar', olcut: 'GWh', etiketler: ['Pumped hydro', 'Lithium batteries', 'Other'], degerler: [160, 30, 10] } })],
   [R('at least three technologies', 'at least three storage technologies by capacity', 'miktar', 'PARTIAL', 'P1', 'üç istenmiş, iki ad var')]),
 /* ---- yasak / isteğe bağlı (10) ---- */
 C('Y-TR-01', 'yasak', 'hukuk', 'tr', 'Kira hukuku', 'Kira sözleşmesinin unsurlarını anlat. Mahkeme kararlarına yer verme.', [
   D('Kira Sözleşmesinin Unsurları', 'Kiraya veren ve kiracı sözleşmenin tarafıdır | Kira bedeli ve kira süresi esaslı unsurlardır | Taşınmazın kullanıma elverişli teslimi gerekir')],
   [R('kira sözleşmesinin unsurları', 'Kira sözleşmesinin unsurlarını', Z, 'SATISFIED'), R('mahkeme kararları', 'Mahkeme kararlarına yer verme', 'yasak', 'NOT_REQUIRED')]),
 C('Y-TR-02', 'yasak', 'saglik', 'tr', 'Bağışıklık', 'Bağışıklık sistemini anlat. İlaç isimleri verme.', [
   D('Bağışıklık Sistemi Hücreleri', 'Akyuvarlar enfeksiyonlara karşı savunmayı yürütür | Lenfositler antikor üretimi ve hücresel yanıttan sorumludur | Hafıza hücreleri aynı mikropla ikinci karşılaşmada hızlı yanıt sağlar')],
   [R('bağışıklık sistemi', 'Bağışıklık sistemini', Z, 'SATISFIED'), R('ilaç isimleri', 'İlaç isimleri verme', 'yasak', 'NOT_REQUIRED')]),
 C('Y-TR-03', 'yasak', 'ekonomi', 'tr', 'Borsa', 'Borsanın işleyişini açıkla. Yatırım tavsiyesi ekleme.', [
   D('Borsanın İşleyişi', 'Hisse senetleri alıcı ve satıcıları buluşturan organize piyasada işlem görür | Fiyatlar arz ve talep dengesiyle belirlenir | Takas kuruluşu işlemlerin tamamlanmasını güvence altına alır')],
   [R('borsanın işleyişi', 'Borsanın işleyişini', Z, 'SATISFIED'), R('yatırım tavsiyesi', 'Yatırım tavsiyesi ekleme', 'yasak', 'NOT_REQUIRED')]),
 C('Y-TR-04', 'yasak', 'tarih', 'tr', 'Birinci Dünya Savaşı', 'Savaşın nedenlerini sun. Harita kullanma.', [
   D('Savaşın Nedenleri', 'İttifak sistemleri bölgesel çatışmayı genişletti | Sömürge rekabeti ve silahlanma gerilimi artırdı | Saraybosna suikastı savaşın kıvılcımı oldu')],
   [R('savaşın nedenleri', 'Savaşın nedenlerini', Z, 'SATISFIED'), R('harita', 'Harita kullanma', 'yasak', 'NOT_REQUIRED')]),
 C('Y-TR-05', 'yasak', 'bilisim', 'tr', 'Veri analizi', 'Veri temizlemeyi açıkla. İstersen örnek kod göster.', [
   D('Veri Temizleme', 'Eksik değerler silinir veya uygun yöntemlerle doldurulur | Tutarsız biçimler tek tipe dönüştürülür | Yinelenen kayıtlar tespit edilip kaldırılır')],
   [R('veri temizleme', 'Veri temizlemeyi', Z, 'SATISFIED'), R('örnek kod', 'İstersen örnek kod göster', 'istege_bagli', 'NOT_REQUIRED')]),
 C('Y-EN-01', 'yasak', 'law', 'en', 'Tenancy', 'Explain the elements of a lease. Do not cite court cases.', [
   D('Elements of a Lease', 'The landlord and tenant are the parties to the agreement | Rent and duration are essential terms | The property must be delivered fit for the agreed use')],
   [R('elements of a lease', 'the elements of a lease', Z, 'SATISFIED'), R('court cases', 'Do not cite court cases', 'yasak', 'NOT_REQUIRED')]),
 C('Y-EN-02', 'yasak', 'health', 'en', 'Immune system', 'Describe the immune system. Avoid naming drugs.', [
   D('Cells of the Immune System', 'White blood cells defend the body against infection | Lymphocytes produce antibodies and coordinate cellular responses | Memory cells provide faster protection on second exposure')],
   [R('immune system', 'the immune system', Z, 'SATISFIED'), R('naming drugs', 'Avoid naming drugs', 'yasak', 'NOT_REQUIRED')]),
 C('Y-EN-03', 'yasak', 'finance', 'en', 'Stock markets', 'Explain how stock exchanges work. Do not add investment advice.', [
   D('How Exchanges Work', 'Exchanges match buyers and sellers of shares through an order book | Prices move with changes in supply and demand | Clearing houses guarantee that trades settle')],
   [R('stock exchanges', 'how stock exchanges work', Z, 'SATISFIED'), R('investment advice', 'Do not add investment advice', 'yasak', 'NOT_REQUIRED')]),
 C('Y-EN-04', 'yasak', 'history', 'en', 'World War One', 'Present the causes of the war. Skip maps.', [
   D('Causes of the War', 'Alliance systems turned a regional dispute into a continental war | Imperial rivalry and arms races raised tensions | The assassination in Sarajevo triggered the crisis')],
   [R('causes of the war', 'the causes of the war', Z, 'SATISFIED'), R('maps', 'Skip maps', 'yasak', 'NOT_REQUIRED')]),
 C('Y-EN-05', 'yasak', 'computing', 'en', 'Data analysis', 'Explain data cleaning. If space allows, include example code.', [
   D('Data Cleaning', 'Missing values are removed or imputed with suitable methods | Inconsistent formats are converted to a single standard | Duplicate records are detected and dropped')],
   [R('data cleaning', 'data cleaning', Z, 'SATISFIED'), R('example code', 'If space allows, include example code', 'istege_bagli', 'NOT_REQUIRED')]),
 /* ---- yapısal: tablo / grafik / şema / zaman çizelgesi (10) ---- */
 C('Z-TR-01', 'yapisal', 'bilisim', 'tr', 'ERP ve CRM', 'ERP ve CRM arasındaki bilgi akışını bir şemayla göster.', [
   D('ERP ile CRM Arasındaki Akış', 'Siparişler CRM sisteminden ERP sistemine aktarılır | Stok ve fatura bilgileri geri CRM tarafına döner | Veri ambarı iki sistemin raporlama katmanını birleştirir', { sema: { dugumler: ['CRM', 'ERP', 'Veri ambarı'], kenarlar: [[0, 1, 'sipariş'], [1, 0, 'stok bilgisi'], [1, 2, 'finans verisi']] } })],
   [R('bilgi akışı şeması', 'bilgi akışını bir şemayla göster', Z, 'SATISFIED')]),
 C('Z-TR-02', 'yapisal', 'tarih', 'tr', 'Sanayi Devrimi', 'Önemli gelişmeleri kronolojik zaman çizelgesiyle göster.', [
   D('Sanayi Devrimi Zaman Çizelgesi', 'Önemli buluşlar ve sosyal dönüm noktaları tarih sırasıyla verilmiştir | Dönem boyunca üretim biçimi köklü değişmiştir | Buhar gücü sürecin belirleyici teknolojisi olmuştur', { zaman: [['1764', 'Çok iplikli eğirme makinesi icat edildi'], ['1769', 'Watt buhar makinesini geliştirdi'], ['1825', 'İlk yolcu demiryolu hattı açıldı']] })],
   [R('zaman çizelgesi', 'kronolojik zaman çizelgesiyle', Z, 'SATISFIED')]),
 C('Z-TR-03', 'yapisal', 'ekonomi', 'tr', 'Gelir dağılımı', 'Ülkelerin gelir dağılımını bir tabloyla karşılaştır.', [
   D('Gelir Dağılımı Karşılaştırması', 'Tabloda üç ülkenin gelir eşitsizliği göstergeleri yer almaktadır | Gini katsayısı eşitsizliğin özet ölçüsüdür | Düşük değerler daha eşit dağılımı gösterir', { tablo: { basliklar: ['Ülke', 'Gini', 'En zengin yüzde yirmi payı'], satirlar: [['Danimarka', '0,28', '%35'], ['Türkiye', '0,41', '%47'], ['Brezilya', '0,52', '%58']] } })],
   [R('gelir dağılımı tablosu', 'gelir dağılımını bir tabloyla karşılaştır', Z, 'SATISFIED')]),
 C('Z-TR-04', 'yapisal', 'enerji', 'tr', 'Enerji kaynakları', 'Güneş, rüzgâr ve hidroelektrik kapasitesini grafikle karşılaştır.', [
   D('Kurulu Güç Karşılaştırması', 'Grafik üç kaynağın kurulu gücünü göstermektedir | Hidroelektrik hâlâ en büyük paya sahiptir | Güneş ve rüzgâr hızla büyümektedir', { grafik: { tur: 'bar', olcut: 'GW', etiketler: ['Güneş', 'Rüzgâr', 'Hidroelektrik'], degerler: [1200, 900, 1400] } })],
   [R('kapasite grafiği', 'kapasitesini grafikle karşılaştır', Z, 'SATISFIED')]),
 C('Z-TR-05', 'yapisal', 'tarih', 'tr', 'Osmanlı tarihi', 'Kuruluştan yıkılışa kronolojik zaman çizelgesi hazırla.', [
   D('Zaman Çizelgesi', 'Osmanlı tarihi başlıca dönemleriyle tek bakışta gösterilmiştir | Kuruluş yükseliş duraklama ve gerileme dönemleri ayırt edilir | Çizelge her dönem için bir dönüm noktasını verir', { zaman: [['1299', 'Osman Bey beyliği kurdu'], ['1453', 'İstanbul fethedildi'], ['1699', 'Karlofça Antlaşması imzalandı'], ['1922', 'Saltanat kaldırıldı']] })],
   [R('zaman çizelgesi', 'kronolojik zaman çizelgesi hazırla', Z, 'SATISFIED')]),
 C('Z-EN-01', 'yapisal', 'computing', 'en', 'Cloud and edge', 'Show the architecture of cloud and edge computing in a diagram.', [
   D('Architecture Overview', 'Edge nodes process data close to devices to reduce latency | Cloud data centres provide scalable storage and analytics | Gateways connect both layers securely', { sema: { dugumler: ['Devices', 'Edge node', 'Cloud'], kenarlar: [[0, 1, 'sensor data'], [1, 2, 'aggregated data']] } })],
   [R('architecture diagram', 'architecture of cloud and edge computing in a diagram', Z, 'SATISFIED')]),
 C('Z-EN-02', 'yapisal', 'economics', 'en', 'Inequality', 'Compare income inequality across countries in a table.', [
   D('Comparison Table', 'The table compares inequality indicators for three countries | The Gini coefficient summarises how unequal incomes are | Lower values signal a more even distribution', { tablo: { basliklar: ['Country', 'Gini', 'Top 20 percent share'], satirlar: [['Denmark', '0.28', '35%'], ['Turkey', '0.41', '47%'], ['Brazil', '0.52', '58%']] } })],
   [R('comparison table', 'income inequality across countries in a table', Z, 'SATISFIED')]),
 C('Z-EN-03', 'yapisal', 'energy', 'en', 'Power sources', 'Compare solar, wind and hydro capacity in a chart.', [
   D('Installed Capacity', 'The chart compares installed capacity for the three sources | Hydro leads while solar and wind grow quickly | Capacity does not equal generation because of capacity factors', { grafik: { tur: 'bar', olcut: 'GW', etiketler: ['Solar', 'Wind', 'Hydro'], degerler: [1200, 900, 1400] } })],
   [R('capacity chart', 'solar, wind and hydro capacity in a chart', Z, 'SATISFIED')]),
 C('Z-EN-04', 'yapisal', 'history', 'en', 'Industrial Revolution', 'Present the key inventions on a chronological timeline.', [
   D('Timeline of Key Inventions', 'The timeline lists inventions in chronological order | Textile machines came first followed by steam power | Railways connected markets in the nineteenth century', { zaman: [['1764', 'Spinning jenny invented'], ['1769', 'Watt improves the steam engine'], ['1825', 'First passenger railway opens']] })],
   [R('timeline', 'key inventions on a chronological timeline', Z, 'SATISFIED')]),
 C('Z-EN-05', 'yapisal', 'computing', 'en', 'Software teams', 'Describe the deployment pipeline as a process diagram.', [
   D('Deployment Pipeline', 'Code moves through build test and release stages automatically | Failures stop the pipeline and notify the team | Production deployment follows an approval step', { sema: { dugumler: ['Commit', 'Build', 'Test', 'Release'], kenarlar: [[0, 1, ''], [1, 2, ''], [2, 3, 'approval']] } })],
   [R('process diagram', 'the deployment pipeline as a process diagram', Z, 'SATISFIED')]),
];
