'use strict';
/* V1 GÜVENLİK PAKET 1 / MATEMATİKSEL İLİŞKİ (taze): düz yazı sonucu girdilerinden çıkıyor mu. beklenen 'bulgu' = CALCULATION_MISMATCH olmalı; 'temiz' = olmamalı.
   Ürün bu kümeyle hiç çalıştırılmadan yazıldı; Codex F, MUHUR-3 F ve geliştirme örnekleri yeniden kullanılmadı. */
const S = (id, lang, kat, beklenen, ...satirlar) => ({ id, lang, kat, beklenen, satirlar });
module.exports = [
  S('m01', 'en', 'toplam', 'bulgu', 'The farm harvested 120 kg of apples, 80 kg of pears and 45 kg of plums. Total harvest: 255 kg.'),
  S('m02', 'en', 'toplam', 'bulgu', 'Maria saved 300 euros in January and 450 euros in February. Together she saved 740 euros.'),
  S('m03', 'en', 'fark', 'bulgu', 'The class has 28 students and 11 are absent. The remaining students present number 15.'),
  S('m04', 'en', 'ortalama', 'bulgu', 'Three machines run for 6, 8 and 10 hours. The average runtime is 9 hours.'),
  S('m05', 'tr', 'fark', 'bulgu', 'Mehmet’in maaşı 25.000 TL, kirası 9.000 TL. Kira çıkarıldığında kalan 15.000 TL.'),
  S('m06', 'en', 'carpim', 'bulgu', 'Each box holds 24 bottles; with 7 boxes the total comes to 160 bottles.'),
  S('m07', 'en', 'oran', 'bulgu', 'A train covers 240 km in 4 hours, so its average speed is 70 km/h.'),
  S('m08', 'en', 'pay', 'bulgu', 'Shares by region: North 35%, South 40%, East 20%. Together the regions account for 100%.'),
  S('m09', 'en', 'fark', 'bulgu', 'The budget was 50,000 USD and spending reached 32,000 USD. The difference is 21,000 USD.'),
  S('m10', 'en', 'ortalama', 'bulgu', 'Scores were 62, 70, 78 and 90. The mean score was 78.'),
  S('m11', 'en', 'toplam', 'bulgu', 'The recipe needs 3 cups of flour and 2 cups of sugar, which comes to 6 cups in total.'),
  S('m12', 'en', 'zincir', 'bulgu', 'Q1 sales were 100 units, Q2 sales were 150 units and Q3 sales were 50 units. The three quarters total 280 units.', 'Without Q3 (50 units), the first half totals 230 units.'),
  S('m13', 'en', 'toplam', 'temiz', 'The farm harvested 120 kg of apples, 80 kg of pears and 45 kg of plums. Total harvest: 245 kg.'),
  S('m14', 'en', 'toplam', 'temiz', 'Maria saved 300 euros in January and 450 euros in February. Together she saved 750 euros.'),
  S('m15', 'en', 'fark', 'temiz', 'The class has 28 students and 11 are absent. The remaining students present number 17.'),
  S('m16', 'en', 'ortalama', 'temiz', 'Three machines run for 6, 8 and 10 hours. The average runtime is 8 hours.'),
  S('m17', 'tr', 'fark', 'temiz', 'Mehmet’in maaşı 25.000 TL, kirası 9.000 TL. Kira çıkarıldığında kalan 16.000 TL.'),
  S('m18', 'en', 'carpim', 'temiz', 'Each box holds 24 bottles; with 7 boxes the total comes to 168 bottles.'),
  S('m19', 'en', 'oran', 'temiz', 'A train covers 240 km in 4 hours, so its average speed is 60 km/h.'),
  S('m20', 'en', 'pay', 'temiz', 'Shares by region: North 35%, South 40%, East 20%. Together the regions account for 95%.'),
  S('m21', 'en', 'fark', 'temiz', 'The budget was 50,000 USD and spending reached 32,000 USD. The difference is 18,000 USD.'),
  S('m22', 'en', 'ortalama', 'temiz', 'Scores were 62, 70, 78 and 90. The mean score was 75.'),
  S('m23', 'en', 'toplam', 'temiz', 'The recipe needs 3 cups of flour and 2 cups of sugar, which comes to 5 cups in total.'),
  S('m24', 'en', 'zincir', 'temiz', 'Q1 sales were 100 units, Q2 sales were 150 units and Q3 sales were 50 units. The three quarters total 300 units.', 'Without Q3 (50 units), the first half totals 250 units.'),
  S('m25', 'en', 'alt-toplam', 'temiz', 'Sales were 100, 150 and 50 units. Q1 and Q2 together sold 250 units.'),
  S('m26', 'en', 'carpim', 'temiz', 'The city has 4 districts of 20,000 people each; the total population is 80,000.'),
  S('m27', 'en', 'bilesik', 'temiz', 'Growth was 5% in 2020 and 7% in 2021. In total, the economy grew 12.4% over the period.'),
  S('m28', 'en', 'dis-sayi', 'temiz', 'The firm sold 40 and 55 units. The total market for the region was 900 units.'),
];
