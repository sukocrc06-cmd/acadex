'use strict';
const { D, R, C } = require('./_yardim.js');
const Z = 'zorunlu_bolum';
module.exports = [
 C('E-TR-01', 'eksik', 'biyoloji', 'tr', 'Hücre biyolojisi', 'Mitokondriyi ve hücre zarını anlat.', [
   D('Hücre Zarının Yapısı', 'Fosfolipit çift katman seçici geçirgenliği sağlar | Protein kanalları iyon ve molekül taşımasını yönetir | Kolesterol zarın akışkanlığını dengeler'),
   D('Zardan Madde Geçişi', 'Difüzyon enerji harcanmadan yoğun ortamdan seyrek ortama gerçekleşir | Aktif taşıma ATP harcayarak derişim farkına karşı çalışır | Osmoz suyun yarı geçirgen zardan geçişidir')],
   [R('hücre zarı', 'hücre zarını', Z, 'SATISFIED'), R('mitokondri', 'Mitokondriyi', Z, 'MISSING', 'P0', 'mitokondri hiç işlenmedi')]),
 C('E-TR-02', 'eksik', 'hukuk', 'tr', 'Ceza hukuku', 'Kast ve taksiri ayırt et, meşru müdafaayı anlat.', [
   D('Kast ve Taksir', 'Kast failin neticeyi bilerek ve isteyerek gerçekleştirmesidir | Taksirde fail dikkat ve özen yükümlülüğüne aykırı davranır | Bilinçli taksir olası kasttan ayrı bir kategoridir'),
   D('Suçun Unsurları', 'Tipiklik hukuka aykırılık ve kusurluluk suçun temel unsurlarıdır | Fiil ile netice arasında illiyet bağı aranır | Kanunilik ilkesi cezalandırmanın dayanağıdır')],
   [R('kast ve taksir', 'Kast ve taksiri', Z, 'SATISFIED'), R('meşru müdafaa', 'meşru müdafaayı', Z, 'MISSING', 'P0')]),
 C('E-TR-03', 'eksik', 'ekonomi', 'tr', 'Mikroekonomi', 'Arz talep dengesini ve esnekliği göster.', [
   D('Arz ve Talep Eğrileri', 'Talep eğrisi fiyat arttıkça talep edilen miktarın azaldığını gösterir | Arz eğrisi üreticilerin yüksek fiyatta daha fazla sunduğunu gösterir | Kesişim noktası denge fiyat ve miktarı belirler'),
   D('Piyasa Dengesizlikleri', 'Fiyat tavanı kıtlığa fiyat tabanı fazlaya yol açabilir | Vergi arz veya talep eğrisini kaydırarak dengeyi değiştirir | Dışsallıklar denge çıktısını toplumsal optimumdan ayırır')],
   [R('arz talep dengesi', 'Arz talep dengesini', Z, 'SATISFIED'), R('esneklik', 'esnekliği', Z, 'MISSING', 'P0')]),
 C('E-TR-04', 'eksik', 'bilisim', 'tr', 'Ağ güvenliği', 'Güvenlik duvarını ve sızma testini açıkla.', [
   D('Güvenlik Duvarı Çeşitleri', 'Paket filtreleme kuralları kaynak ve hedef adreslere göre karar verir | Durum denetimli güvenlik duvarları bağlantı oturumlarını izler | Uygulama katmanı duvarları içerik düzeyinde denetim yapar'),
   D('Ağ Segmentasyonu', 'Ağın bölünmesi saldırı yüzeyini küçültür | Kritik sistemler ayrı bölgelere yerleştirilir | Bölgeler arası trafik kurallarla sınırlandırılır')],
   [R('güvenlik duvarı', 'güvenlik duvarını', Z, 'SATISFIED'), R('sızma testi', 'sızma testini', Z, 'MISSING', 'P0')]),
 C('E-TR-05', 'eksik', 'tarih', 'tr', 'Cumhuriyet tarihi', 'Harf devrimini ve Medeni Kanun\'u işle.', [
   D('Yazı Reformu', 'Latin alfabesi 1928 yılında kabul edildi | Millet mektepleri yetişkinlere yeni harfleri öğretti | Okuma yazma oranı kısa sürede yükselmeye başladı'),
   D('Cumhuriyetin Kültür Politikaları', 'Halkevleri kültürel faaliyetleri yaygınlaştırdı | Türk Tarih Kurumu bilimsel araştırmaları destekledi | Sanat ve spor kurumları devlet desteğiyle gelişti')],
   [R('harf devrimi', 'Harf devrimini', Z, 'SATISFIED'), R('Medeni Kanun', 'Medeni Kanun\'u', Z, 'MISSING', 'P0')]),
 C('E-TR-06', 'eksik', 'kimya', 'tr', 'Organik kimya', 'Alkanları ve aromatik bileşikleri sun.', [
   D('Alkan Serisi', 'Alkanlar tek bağlı doymuş hidrokarbonlardır | Metan etan ve propan serinin ilk üyeleridir | Kaynama noktası zincir uzunluğuyla artar'),
   D('Yanma Tepkimeleri', 'Hidrokarbonlar oksijenle yanarak karbondioksit ve su oluşturur | Eksik yanma karbonmonoksit ve is üretir | Yakıt değeri molekül büyüklüğüne bağlıdır')],
   [R('alkanlar', 'Alkanları', Z, 'SATISFIED'), R('aromatik bileşikler', 'aromatik bileşikleri', Z, 'MISSING', 'P0')]),
 C('E-TR-07', 'eksik', 'sosyoloji', 'tr', 'Toplumsal cinsiyet', 'Toplumsal cinsiyet rollerini ve gönüllü kuruluşları ele al.', [
   D('Roller ve Beklentiler', 'Toplumlar kadın ve erkeğe farklı davranış kalıpları atfeder | Sosyalleşme süreci bu beklentilerin öğrenilmesini sağlar | Medya ve eğitim rolleri pekiştirir veya sorgular'),
   D('Gönül Yarası ve Dayanışma', 'Gönül ilişkilerinde kırgınlık ve onarım süreçleri tartışılır | Komşuluk bağları dayanışmayı güçlendirir | Aile içi iletişim duygusal desteği artırır')],
   [R('toplumsal cinsiyet rolleri', 'Toplumsal cinsiyet rollerini', Z, 'SATISFIED'), R('gönüllü kuruluşlar', 'gönüllü kuruluşları', Z, 'MISSING', 'P0', 'gönül ≠ gönüllü')]),
 C('E-TR-08', 'eksik', 'isletme', 'tr', 'Muhasebe', 'Bilançoyu ve gelir tablosunu anlat.', [
   D('Bilançonun Yapısı', 'Varlıklar kaynaklara eşittir ilkesi bilançonun dengesini kurar | Dönen varlıklar ve duran varlıklar ayrı gruplanır | Özkaynak ve yabancı kaynak finansman yapısını gösterir'),
   D('Maliyet Muhasebesi Temelleri', 'Doğrudan maliyetler ürüne kolayca izlenebilir | Genel üretim giderleri dağıtım anahtarlarıyla paylaştırılır | Standart maliyet sistemi sapma analizine olanak verir')],
   [R('bilanço', 'Bilançoyu', Z, 'SATISFIED'), R('gelir tablosu', 'gelir tablosunu', Z, 'MISSING', 'P0')]),
 C('E-TR-09', 'eksik', 'cevre', 'tr', 'Orman ekosistemleri', 'Biyoçeşitliliği ve orman yangınlarını açıkla.', [
   D('Türler ve Yaşam Alanları', 'Biyolojik çeşitlilik tür gen ve ekosistem düzeyinde ele alınır | Habitat parçalanması türlerin hareketini sınırlar | Koruma alanları kritik yaşam alanlarını güvence altına alır'),
   D('Ormanın Katmanları', 'Üst tepe tabakası ışığı büyük oranda tutar | Çalı ve ot katmanı küçük canlılara barınak olur | Orman zemini ayrışma süreçlerinin merkezidir')],
   [R('biyoçeşitlilik', 'Biyoçeşitliliği', Z, 'SATISFIED'), R('orman yangınları', 'orman yangınlarını', Z, 'MISSING', 'P0')]),
 C('E-TR-10', 'eksik', 'psikoloji', 'tr', 'Stres yönetimi', 'Stres belirtilerini ve gerilim yönetimi tekniklerini anlat.', [
   D('Stresin Belirtileri', 'Uykusuzluk baş ağrısı ve odaklanma güçlüğü sık görülen belirtilerdir | Duygusal olarak sinirlilik ve kaygı yükselir | Uzun süren stres bağışıklığı zayıflatabilir'),
   D('Gerilla Taktikleri ve Savunma', 'Gerilla yöntemleri küçük birliklerin sürpriz saldırılarına dayanır | Tarihte asimetrik savaşın örnekleri incelenir | Bu yaklaşım düzenli orduların stratejilerinden farklıdır')],
   [R('stres belirtileri', 'Stres belirtilerini', Z, 'SATISFIED'), R('gerilim yönetimi teknikleri', 'gerilim yönetimi tekniklerini', Z, 'MISSING', 'P0', 'gerilim ≠ gerilla')]),
 C('E-EN-01', 'eksik', 'botany', 'en', 'Plant science', 'Explain photosynthesis and plant hormones.', [
   D('Plant Hormones', 'Auxin controls cell elongation and responses to light | Gibberellins promote stem growth and seed germination | Ethylene regulates fruit ripening and leaf fall'),
   D('Growing Conditions', 'Soil nutrients such as nitrogen and phosphorus limit growth | Water availability affects turgor and stomatal opening | Temperature ranges determine the length of the growing season')],
   [R('plant hormones', 'plant hormones', Z, 'SATISFIED'), R('photosynthesis', 'photosynthesis', Z, 'MISSING', 'P0')]),
 C('E-EN-02', 'eksik', 'finance', 'en', 'Monetary economics', 'Cover inflation and interest rate policy.', [
   D('Inflatable Boats and Safety', 'Inflatable hulls use air chambers that provide buoyancy | Rigid floors improve stability in waves | Safety equipment includes lifejackets and flares'),
   D('Policy Rates', 'Central banks adjust the policy rate to steer borrowing costs | Higher rates cool demand and reduce credit growth | Forward guidance shapes expectations about the rate path')],
   [R('inflation', 'inflation', Z, 'MISSING', 'P0', 'inflatable ≠ inflation'), R('interest rate policy', 'interest rate policy', Z, 'SATISFIED')]),
 C('E-EN-03', 'eksik', 'computing', 'en', 'Distributed ledgers', 'Present blockchain consensus and smart contracts.', [
   D('Block Scheduling in Schools', 'Block timetables allocate longer lessons to fewer subjects | Teachers gain time for projects and labs | Students face fewer transitions during the day'),
   D('Smart Contracts', 'Smart contracts are programs that execute when conditions are met | They reduce the need for intermediaries in routine agreements | Code vulnerabilities have caused costly losses')],
   [R('blockchain consensus', 'blockchain consensus', Z, 'MISSING', 'P0', 'block scheduling ≠ blockchain'), R('smart contracts', 'smart contracts', Z, 'SATISFIED')]),
 C('E-EN-04', 'eksik', 'electronics', 'en', 'Chip industry', 'Describe semiconductor manufacturing and supply chains.', [
   D('Semi Trucks and Freight', 'Heavy trucks move goods along motorways | Fleet managers plan routes and loads | Fuel efficiency affects delivery costs'),
   D('Global Supply Chains', 'Components cross several borders before final assembly | Single supplier dependence creates fragility | Stock buffers and dual sourcing improve resilience')],
   [R('semiconductor manufacturing', 'semiconductor manufacturing', Z, 'MISSING', 'P0'), R('supply chains', 'supply chains', Z, 'SATISFIED')]),
 C('E-EN-05', 'eksik', 'medicine', 'en', 'Infectious disease', 'Explain antibiotic resistance and vaccine development.', [
   D('Why Antibiotics Stop Working', 'Bacteria acquire resistance genes through mutation and gene transfer | Overuse and incomplete courses select resistant strains | Stewardship programmes limit unnecessary prescribing'),
   D('Hospital Infection Control', 'Hand hygiene prevents the spread of resistant organisms | Isolation precautions protect vulnerable patients | Surveillance tracks outbreaks and informs policy')],
   [R('antibiotic resistance', 'antibiotic resistance', Z, 'SATISFIED'), R('vaccine development', 'vaccine development', Z, 'MISSING', 'P0')]),
 C('E-EN-06', 'eksik', 'urban', 'en', 'City planning', 'Cover public transport and affordable housing.', [
   D('Moving People in Cities', 'Metro and tram lines carry large volumes with low emissions | Integrated ticketing makes transfers easy | Bus priority lanes keep services reliable'),
   D('Land Use and Zoning', 'Zoning rules separate residential commercial and industrial uses | Mixed use districts shorten daily trips | Density bonuses can encourage developers to build more units')],
   [R('public transport', 'public transport', Z, 'SATISFIED'), R('affordable housing', 'affordable housing', Z, 'MISSING', 'P0')]),
 C('E-EN-07', 'eksik', 'literature', 'en', 'Modern fiction', 'Discuss narrative voice and symbolism in novels.', [
   D('Who Tells the Story', 'First person narrators offer intimacy but limited knowledge | Omniscient narrators move freely between minds | Unreliable narrators invite readers to question the account'),
   D('Plot Structure', 'Exposition rising action climax and resolution organise many plots | Flashbacks reorder events for suspense | Subplots enrich the main storyline')],
   [R('narrative voice', 'narrative voice', Z, 'SATISFIED'), R('symbolism', 'symbolism', Z, 'MISSING', 'P0')]),
 C('E-EN-08', 'eksik', 'management', 'en', 'Organisations', 'Explain leadership styles and conflict resolution.', [
   D('Styles of Leading Teams', 'Autocratic leaders decide alone and expect compliance | Democratic leaders involve members in decisions | Transformational leaders inspire commitment to a shared vision'),
   D('Team Roles', 'Belbin roles describe how people contribute in groups | Balanced teams combine ideas implementation and review | Clear roles reduce duplication and gaps')],
   [R('leadership styles', 'leadership styles', Z, 'SATISFIED'), R('conflict resolution', 'conflict resolution', Z, 'MISSING', 'P0')]),
 C('E-EN-09', 'eksik', 'geology', 'en', 'Earth science', 'Cover plate tectonics and volcanic eruptions.', [
   D('Moving Plates', 'The lithosphere is divided into rigid plates that drift slowly | Divergent boundaries create new crust at ridges | Subduction zones recycle crust into the mantle'),
   D('Earthquake Hazards', 'Faults release stored strain as seismic waves | Building codes reduce damage in active regions | Early warning systems give seconds of notice')],
   [R('plate tectonics', 'plate tectonics', Z, 'SATISFIED'), R('volcanic eruptions', 'volcanic eruptions', Z, 'MISSING', 'P0')]),
 C('E-EN-10', 'eksik', 'accounting', 'en', 'Financial reporting', 'Explain depreciation methods and inventory valuation.', [
   D('Allocating Asset Costs', 'Straight line depreciation spreads cost evenly over the useful life | Declining balance methods charge more in early years | Salvage value reduces the depreciable amount'),
   D('Cash Management', 'Working capital policies balance liquidity and returns | Forecasts anticipate seasonal cash needs | Credit terms influence collection speed')],
   [R('depreciation methods', 'depreciation methods', Z, 'SATISFIED'), R('inventory valuation', 'inventory valuation', Z, 'MISSING', 'P0')]),
];
