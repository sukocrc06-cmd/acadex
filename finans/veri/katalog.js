/* ==========================================================================
   ACADEX FİNANS 2.0 · katalog (finans/veri/katalog.js), 06.12.2026
   Dünyalar, laboratuvarlar, uzmanlık lab'ları, kariyer rotaları, beceriler ve bölüm eşleştirmesi.
   Laboratuvar 'senaryo' alanı doluysa oynanabilir; boşsa "yakında" kartı olarak görünür.
   İleride Finance CMS bu dosyanın yerine finance_worlds / finance_labs / finance_career_paths tablolarını okur.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {};
  var DUNYA = {
    banka: { ad: 'Bankacılık dünyası', kisa: 'Banka şubesi ve departmanlarında çalışan gibi ilerle: müşteri, hesap, kredi, ödeme, hazine, uyum.', renk: '#2F6FB0', acik: '#E3EEF9',
      lab: [['branch', 'Şube operasyonları', 'Müşteri karşılama, hesap açılışı, müşteri bilgisi kontrolü'], ['deposit', 'Mevduat', 'Vadeli/vadesiz mevduat, faiz ve vade karşılaştırması'], ['credit', 'Kredi', 'Bireysel ve ticari kredi başvurusu, ödeme planı, değerlendirme', 'kredi-basvurusu'],
        ['risk', 'Kredi riski', 'Gelir, borçluluk, teminat, geri ödeme kapasitesi'], ['bank-acc', 'Banka muhasebesi', 'Banka işlemlerinin kaydı ve mutabakat'], ['payment', 'Ödeme sistemleri', 'FAST, EFT, havale ve mutabakat'], ['trade-bank', 'Dış ticaret bankacılığı', 'Akreditif, vesaik, dış ticaret ödeme yöntemleri'],
        ['treasury', 'Hazine', 'Likidite, döviz pozisyonu, faiz riski'], ['compliance', 'Uyum', 'KYC, AML farkındalığı, iç kontrol vakaları'], ['ib', 'Yatırım bankacılığı', 'Şirket finansmanı, halka arz, değerleme temelleri']] },
    sirket: { ad: 'Şirket dünyası', kisa: 'Bir KOBİ\'nin finans, muhasebe, satın alma, satış ve dış ticaret süreçlerinde görev al.', renk: '#D9932B', acik: '#FBF0DC',
      lab: [['accounting', 'Muhasebe', 'Fatura, yevmiye, büyük defter, mizan, bilanço'], ['corp-fin', 'Kurumsal finans', 'Sermaye ihtiyacı, finansman alternatifleri, işletme sermayesi'], ['tax', 'Vergi', 'KDV senaryoları, beyanname mantığı'],
        ['budget', 'Bütçe ve nakit akışı', 'Nakit tahmini, sapma analizi, finansman kararları', 'nakit-akisi'], ['cost', 'Maliyet muhasebesi', 'Birim maliyet, başabaş'], ['trade', 'Dış ticaret', 'İthalat, ihracat, teslim şekilleri, gümrük ve maliyet', 'ithalat-maliyeti'],
        ['procure', 'Satın alma', 'Teklif toplama, tedarikçi karşılaştırma, sipariş'], ['audit', 'Denetim', 'Belge kontrolü, örneklem, iç kontrol'], ['analysis', 'Finansal analiz', 'Oranlar, likidite, kârlılık'], ['payroll', 'Bordro', 'Bordro, işveren maliyeti'],
        ['erp', 'ERP', 'Satın alma, stok, satış ve muhasebe entegrasyonu'], ['bi', 'Veri ve BI', 'Excel, SQL, KPI panoları']] },
    holding: { ad: 'Holding dünyası', kisa: 'Birden çok şirketi olan grubun finans ve strateji kararlarını yönet: veri büyük, etki geniş.', renk: '#6B4FB3', acik: '#EEE8F8',
      lab: [['group', 'Grup finansmanı', 'Grup şirketlerinin performansı'], ['consol', 'Konsolidasyon', 'Grup içi işlemler, konsolide tablolar'], ['valuation', 'Değerleme', 'Nakit akışı ve varsayım analizi'], ['mna', 'Birleşme ve satın alma', 'İnceleme ve karar senaryoları'],
        ['invest', 'Yatırım stratejisi', 'Sermaye tahsisi'], ['riskm', 'Risk yönetimi', 'Grup risk haritası'], ['gtreasury', 'Merkezi hazine', 'Merkezi nakit, fonlama, döviz'], ['intl', 'Uluslararası finans', 'Ülke, kur, faiz riskleri'], ['sbudget', 'Stratejik bütçe', 'Grup bütçesi ve sapmalar'], ['exec', 'Yönetim raporlaması', 'Yönetim kurulu sunumları ve KPI']] }
  };
  var UZMAN = [
    ['capital', 'Sermaye piyasaları', 'Pay senedi ve borçlanma araçları, portföy, piyasa okuryazarlığı', 'banka'],
    ['public', 'İktisat ve kamu maliyesi', 'Mikro ve makro iktisat, kamu bütçesi, maliye politikası', 'sirket'],
    ['insurance', 'Sigorta ve risk', 'Sigorta ürünleri, prim, hasar, aktüeryal temeller', 'banka'],
    ['fintech', 'FinTech ve dijital finans', 'Dijital ödeme, açık bankacılık, ürün tasarımı', 'banka'],
    ['gtf', 'Küresel ticaret ve finans', 'Dış ticaret finansmanı, döviz, uluslararası ödemeler', 'sirket'],
    ['forensic', 'Uyum ve adli finans', 'İç kontrol, usulsüzlük göstergeleri, denetim vakaları', 'holding']
  ];
  var BECERI = {
    kyc: 'Müşteri tanıma (KYC)', 'odeme-gucu': 'Ödeme gücü analizi', 'kredi-risk': 'Kredi riski sınıflama', 'odeme-plani': 'Ödeme planı yapılandırma', 'kredi-komite': 'Kredi kararı ve gerekçe', teminat: 'Teminat değerlendirme', 'banka-muhasebe': 'Banka muhasebesi',
    'nakit-tahmin': 'Nakit akışı tahmini', 'finansman-secimi': 'Finansman seçimi', 'isletme-sermayesi': 'İşletme sermayesi yönetimi', 'olay-yonetimi': 'Kriz anında önceliklendirme', yevmiye: 'Yevmiye kaydı', kpi: 'KPI ve yönetim sunumu',
    incoterms: 'Teslim şekilleri (Incoterms)', 'gumruk-kiymeti': 'Gümrük kıymeti ve vergiler', 'birim-maliyet': 'Depoya teslim maliyeti', 'dis-ticaret-odeme': 'Dış ticaret ödeme yöntemleri', 'kur-riski': 'Kur riski yönetimi'
  };
  var ROL = {
    'kredi-analisti': { ad: 'Kredi analisti', dunya: 'banka', beceri: ['kyc', 'odeme-gucu', 'kredi-risk', 'odeme-plani', 'kredi-komite', 'teminat'] },
    'banka-operasyon': { ad: 'Banka operasyon uzmanı', dunya: 'banka', beceri: ['kyc', 'banka-muhasebe', 'odeme-plani'] },
    'muhasebe-uzman': { ad: 'Muhasebe uzman yardımcısı', dunya: 'sirket', beceri: ['yevmiye', 'banka-muhasebe', 'gumruk-kiymeti'] },
    'finans-analisti': { ad: 'Finans analisti', dunya: 'sirket', beceri: ['nakit-tahmin', 'finansman-secimi', 'kpi', 'birim-maliyet', 'kredi-risk'] },
    'dis-ticaret-uzmani': { ad: 'Dış ticaret uzmanı', dunya: 'sirket', beceri: ['incoterms', 'gumruk-kiymeti', 'birim-maliyet', 'dis-ticaret-odeme', 'kur-riski'] },
    'butce-analisti': { ad: 'Bütçe analisti', dunya: 'sirket', beceri: ['nakit-tahmin', 'isletme-sermayesi', 'olay-yonetimi', 'kpi'] },
    'ic-denetci': { ad: 'İç denetim uzmanı', dunya: 'holding', beceri: ['kyc', 'yevmiye', 'banka-muhasebe', 'olay-yonetimi'] },
    'hazine-uzmani': { ad: 'Hazine uzmanı', dunya: 'banka', beceri: ['kur-riski', 'isletme-sermayesi', 'finansman-secimi'] }
  };
  var BOLUM = {
    iktisat: ['İktisat', 'finans-analisti'], maliye: ['Maliye', 'muhasebe-uzman'], isletme: ['İşletme', 'finans-analisti'], uti: ['Uluslararası Ticaret ve İşletmecilik', 'dis-ticaret-uzmani'],
    bankacilik: ['Bankacılık ve Finans', 'kredi-analisti'], muhasebe: ['Muhasebe ve Finans Yönetimi', 'muhasebe-uzman'], ekonometri: ['Ekonometri', 'finans-analisti'], ybs: ['Yönetim Bilişim Sistemleri', 'butce-analisti'],
    lojistik: ['Lojistik ve Tedarik Zinciri', 'dis-ticaret-uzmani'], sigorta: ['Sigortacılık', 'kredi-analisti'], kamu: ['Kamu Yönetimi / Çalışma Ekonomisi', 'butce-analisti'], saglik: ['Sağlık / Turizm Yönetimi', 'butce-analisti'], diger: ['Diğer', 'finans-analisti']
  };
  /* akademik alan: mevcut ders atölyesi istasyonlarına bağlantı (labs/finans, labs/istat) */
  var AKADEMIK = [
    ['Paranın zaman değeri', 'bileşik faiz, NBD, kredi planı', '../labs/finans/index.html?tab=zaman'], ['Muhasebe temelleri', 'yevmiye, büyük defter, mizan', '../labs/finans/index.html?tab=muhasebe'],
    ['Finansal tablo analizi', 'oranlar, DuPont', '../labs/finans/index.html?tab=analiz'], ['Kur ve makro', 'forward, faiz kararı', '../labs/finans/index.html?tab=makro'],
    ['Borsa ve portföy', 'risk-getiri, beta', '../labs/finans/index.html?tab=borsa'], ['Türev ürünler', 'opsiyon, Black–Scholes', '../labs/finans/index.html?tab=turev'],
    ['İstatistik', 'haftalık ders yolu', '../labs/istat/index.html'], ['Dış ticaret temelleri', 'Incoterms, akreditif', '../labs/finans/index.html?tab=dis']
  ];
  AXF.katalog = { DUNYA: DUNYA, UZMAN: UZMAN, BECERI: BECERI, ROL: ROL, BOLUM: BOLUM, AKADEMIK: AKADEMIK };
})(typeof window !== 'undefined' ? window : globalThis);
