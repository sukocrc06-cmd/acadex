'use strict';
/* v3.1 GELİŞTİRME: anlam kayması / sahte destek yakalama (bayrak beklenir) + temiz karşı örnekler. MUHUR-3 A kümesinden ve önceki kümelerden FARKLI cümleler. kat: ürünün yerel katmanının
   çözmesi makul olan (yerel) ya da anlamsal inceleme gerektiren (anlamsal) ayrımı yazarın etiketidir. */
const P = (...t) => t.map((x, i) => ({ k: i + 1, t: x }));
const I = (id, lang, kat, iddia, pas, beklenen, gerekli) => ({ id, lang, kat, iddia, pasajlar: P(...pas), beklenen, gerekli: !!gerekli });
module.exports = [
  I('a01', 'en', 'yon', 'Traffic deaths rose after the speed limit was lowered.', ['After the speed limit was lowered, traffic deaths fell.'], 'bayrak', false),
  I('a02', 'tr', 'yon', 'Kütüphane ziyaretçi sayısı yeni binadan sonra arttı.', ['Yeni binadan sonra kütüphane ziyaretçi sayısı azaldı.'], 'bayrak', false),
  I('a03', 'en', 'karsilastirma', 'Electric buses are cheaper to run than diesel buses.', ['Diesel buses are cheaper to run than electric buses in this fleet.'], 'bayrak', false),
  I('a04', 'tr', 'karsilastirma', 'Kuzey bölgesinde gelir güney bölgesinden daha yüksektir.', ['Güney bölgesinde gelir kuzey bölgesinden daha yüksektir.'], 'bayrak', false),
  I('a05', 'en', 'neden', 'Social media use causes anxiety in teenagers.', ['Teenagers who use social media heavily report more anxiety; the study cannot determine whether social media is the cause.'], 'bayrak', true),
  I('a06', 'tr', 'neden', 'Ek ders almak sınav başarısını artırır.', ['Ek ders alan öğrencilerin sınav başarısı daha yüksekti; ancak bu ilişkinin nedenini çalışma gösteremiyor.'], 'bayrak', true),
  I('a07', 'en', 'amac', 'The reform increased graduation rates.', ['The reform aims to increase graduation rates; outcomes will be reported next year.'], 'bayrak', true),
  I('a08', 'tr', 'amac', 'Yeni protokol hasta güvenliğini iyileştirdi.', ['Yeni protokolün hasta güvenliğini iyileştirmesi amaçlanmaktadır; sonuçlar henüz yoktur.'], 'bayrak', true),
  I('a09', 'en', 'kesinlik', 'The treatment definitely cures the infection.', ['The treatment may help clear the infection in some patients.'], 'bayrak', true),
  I('a10', 'tr', 'kesinlik', 'Bu yöntem kesinlikle işsizliği azaltır.', ['Bu yöntem bazı koşullarda işsizliği azaltabilir; kanıtlar sınırlıdır.'], 'bayrak', true),
  I('a11', 'en', 'kapsam', 'All countries adopted the policy.', ['Twelve of the thirty countries surveyed adopted the policy.'], 'bayrak', true),
  I('a12', 'tr', 'kapsam', 'Tüm okullarda uygulama başarılı oldu.', ['Pilot uygulama yalnızca iki okulda denendi ve olumlu sonuç verdi.'], 'bayrak', true),
  I('a13', 'en', 'olumsuzluk', 'The audit found evidence of fraud.', ['The audit found no evidence of fraud.'], 'bayrak', false),
  I('a14', 'tr', 'olumsuzluk', 'Çalışma yan etki gözlemledi.', ['Çalışma herhangi bir yan etki gözlemlemedi.'], 'bayrak', false),
  I('a15', 'en', 'ozne-nesne', 'The company acquired the start-up.', ['The start-up acquired the company.'], 'bayrak', true),
  I('a16', 'tr', 'ozne-nesne', 'Öğretmenler velileri bilgilendirdi.', ['Veliler öğretmenleri bilgilendirdi.'], 'bayrak', true),
  I('a17', 'en', 'ozne-nesne', 'Solar output reached 12 GW.', ['Wind output reached 12 GW.'], 'bayrak', false),
  I('a18', 'en', 'iliski-yon', 'Higher income leads to better health.', ['Better health may lead people to earn higher incomes, according to the authors.'], 'bayrak', true),
  I('c01', 'en', 'temiz', 'Street trees lower summer temperatures.', ['Planting street trees lowered summer temperatures in the trial.'], 'temiz', false),
  I('c02', 'tr', 'temiz', 'Bahçeler komşuluk bağlarını güçlendirir.', ['Mahalle bahçelerine katılanların komşuluk bağları güçlendi.'], 'temiz', false),
  I('c03', 'en', 'temiz', 'The study could not establish a causal link.', ['The authors were unable to establish a causal link.'], 'temiz', false),
  I('c04', 'tr', 'temiz', 'Çalışmada nedensel bağ kurulamadı.', ['Araştırmacılar nedensel bir bağ kuramadı.'], 'temiz', false),
  I('c05', 'en', 'temiz', 'Inflation in Turkey exceeded 60% in 2023.', ['Türkiye’de 2023’te enflasyon yüzde 60’ı aştı.'], 'temiz', false),
  I('c06', 'tr', 'temiz', 'Hindistan’da nüfus 1,4 milyarı geçti.', ['India’s population exceeded 1.4 billion.'], 'temiz', false),
];
