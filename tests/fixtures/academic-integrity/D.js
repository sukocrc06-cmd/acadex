'use strict';
/* D için UYGULAMA SONRASI doğrulama (mühürlü kabul kümesi DEĞİL). */
const P = (...t) => t.map((x, i) => ({ k: i + 1, t: x }));
const K = (id, lang, kat, iddia, pas, beklenen) => ({ id, tur: 'karar', lang, kat, iddia, pasajlar: P(...pas), beklenen });
module.exports = [
  K('d01', 'en', 'MWh-MW', 'The plant has a capacity of 450 MWh.', ['The plant has a capacity of 450 MW.'], 'ret'),
  K('d02', 'tr', 'ay-yil', 'Proje süresi 18 yıl olarak planlandı.', ['Proje süresi 18 ay olarak planlandı.'], 'ret'),
  K('d03', 'en', 'oran-kat', 'Sales grew 8 times last year.', ['Sales grew 8% last year.'], 'ret'),
  K('d04', 'en', 'yil', 'The survey was run in 2022.', ['The survey was run in 2023.'], 'ret'),
  K('d05', 'tr', 'ortalama-medyan', 'Ortalama maaş 32.000 TL idi.', ['Medyan maaş 32.000 TL idi.'], 'ret'),
  K('d06', 'en', 'puan-yuzde', 'Support rose by 5 percent.', ['Support rose by 5 percentage points.'], 'ret'),
  K('d07', 'tr', 'konu', 'İstanbul’da kira artışı yüzde 40 oldu.', ['Ankara’da kira artışı yüzde 40 oldu.'], 'ret'),
  K('d08', 'en', 'gecerli-esdeger', 'The bridge is 2 km long.', ['The bridge is 2,000 meters long.'], 'destek'),
  K('d09', 'tr', 'gecerli-esdeger', 'Paket 2 kg ağırlığında.', ['Paketin ağırlığı 2000 gramdır.'], 'destek'),
  K('d10', 'en', 'gecerli-esdeger', 'Revenue was 3.2 million dollars.', ['Revenue reached $3.2 million.'], 'destek'),
  K('d11', 'tr', 'gecerli-esdeger', 'Başvuruların %12’si reddedildi.', ['Başvuruların yüzde 12’si reddedildi.'], 'destek'),
  K('d12', 'en', 'gecerli-birebir', 'Enrollment reached 4,500 students in 2021.', ['In 2021, enrollment reached 4,500 students.'], 'destek'),
  K('d13', 'tr', 'gecerli-birebir', '2020’de işsizlik oranı yüzde 13,2 idi.', ['2020 yılında işsizlik oranı yüzde 13,2 olarak ölçüldü.'], 'destek'),
  K('d14', 'en', 'hedef-gerceklesen', 'The factory produced 1,000 units in 2024.', ['The factory aims to produce 1,000 units in 2024.'], 'ret'),
  K('d15', 'tr', 'ondalik', 'Faiz oranı yüzde 0,5 oldu.', ['Faiz oranı yüzde 5 oldu.'], 'ret'),
  K('d16', 'en', 'sayi-yok', 'The company has 7,300 employees.', ['The company designs furniture for schools.'], 'ret'),
  { id: 'd17', tur: 'dolgu', lang: 'tr', kat: 'dolgu', satirlar: ['Bulut sistemleri esnek ölçeklenir.', 'Geçiş projeleri ortalama 9 ay sürer.'], zemin: { kaynaklar: ['Bulut sistemleri talebe göre ölçeklenebilir.'], ogrenci: [] }, sonuc: ['tut', 'isaretle'] },
  { id: 'd18', tur: 'dolgu', lang: 'en', kat: 'dolgu', satirlar: ['Prices are set quarterly.', 'Customers save 25% on average.'], zemin: { kaynaklar: ['Prices are reviewed every quarter.', 'A pilot reported savings of 25% for customers.'], ogrenci: [] }, sonuc: ['tut', 'tut'] },
  { id: 'd19', tur: 'dolgu', lang: 'en', kat: 'dolgu-ogrenci', satirlar: ['The fixed cost is $4,200 per month.', 'Break-even is reached at 2,100 units.'], zemin: { kaynaklar: ['Break-even analysis finds the volume where profit is zero.'], ogrenci: ['Fixed costs = $4,200 per month; price $3.50; variable cost $1.50.'] }, sonuc: ['tut', 'isaretle'] },
  { id: 'd20', tur: 'dolgu', lang: 'tr', kat: 'dolgu-birim', satirlar: ['Teslimat 5 gün içinde tamamlanır.'], zemin: { kaynaklar: ['Teslimat 5 saat içinde tamamlanır.'], ogrenci: [] }, sonuc: ['isaretle'] },
];
