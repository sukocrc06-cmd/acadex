'use strict';
/* v3.1 GELİŞTİRME: SAYI/TARİH eşleşen DOĞRU yeniden ifadeler (v2 anlam-kayması katmanının yanlış pozitif riski burada: sayı tuttuğu için kyIkame/kesinlik denetimi çalışır). TR/EN, 10'u diller arası. Hepsi 'temiz'. */
const P = (t) => [{ k: 1, t }];
const I = (id, lang, iddia, pas, kritik) => ({ id, lang, kat: 'sayili-paraphrase', iddia, pasajlar: P(pas), beklenen: 'temiz', kritik: !!kritik });
module.exports = [
  I('n01', 'tr', 'Türkiye’de işsizlik oranı 2022’de %10,4 oldu.', 'Turkey’s unemployment rate was 10.4% in 2022.'),
  I('n02', 'en', 'Brazil’s GDP grew 2.9% in 2023.', 'Brezilya’nın GSYH’si 2023’te yüzde 2,9 büyüdü.'),
  I('n03', 'tr', 'Almanya’da nüfus 2021’de 83 milyon oldu.', 'Germany’s population was 83 million in 2021.'),
  I('n04', 'en', 'India’s literacy rate reached 77% in 2021.', 'Hindistan’da okuma yazma oranı 2021’de %77’ye ulaştı.'),
  I('n05', 'tr', 'Japonya’da hanehalkı tasarruf oranı 2020’de %12 oldu.', 'Japan’s household saving rate was 12% in 2020.'),
  I('n06', 'en', 'Italy’s exports totalled 610 billion euros in 2022.', 'İtalya’nın ihracatı 2022’de toplam 610 milyar avro oldu.'),
  I('n07', 'tr', 'Fransa’da kira artışı 2023’te %3,5 oldu.', 'Rent growth in France was 3.5% in 2023.'),
  I('n08', 'en', 'Mexico’s population exceeded 126 million in 2020.', 'Meksika’nın nüfusu 2020’de 126 milyonu aştı.'),
  I('n09', 'tr', 'İspanya’da turist sayısı 2019’da 83 milyon olarak gerçekleşti.', 'Spain received 83 million tourists in 2019.'),
  I('n10', 'en', 'Poland’s coal output fell to 55 million tonnes in 2022.', 'Polonya’da kömür üretimi 2022’de 55 milyon tona geriledi.'),
  I('n11', 'en', '38% of applicants were unable to attend the interview in 2022.', 'In 2022, 38% of applicants could not attend the interview.', true),
  I('n12', 'en', 'Twelve percent of hospitals failed to submit the report in 2021.', 'In 2021, 12% of hospitals did not submit the report.'),
  I('n13', 'en', '27% of households cannot afford heating in 2023.', 'In 2023, 27% of households are unable to afford heating.'),
  I('n14', 'tr', '2022’de başvuruların %41’i belgelerini tamamlayamadı.', '2022’de başvuruların %41’inde belgeler eksik kaldı.'),
  I('n15', 'en', 'The factory produced 4,200 units in 2021.', 'In 2021, the plant manufactured 4,200 units.'),
  I('n16', 'en', 'Revenue rose to 9.1 million dollars in 2022.', 'Revenue increased to 9.1 million dollars in 2022.'),
  I('n17', 'tr', '2021’de şehrin nüfusu 1,8 milyona yükseldi.', '2021’de şehir nüfusu 1,8 milyona çıktı.'),
  I('n18', 'en', 'About 15% of students switched majors in 2020.', 'Roughly 15% of students changed their major in 2020.'),
  I('n19', 'tr', 'Hastanenin yatak kapasitesi 2023’te 620 oldu.', 'Hastanede 2023’te yatak sayısı 620’ye ulaştı.'),
  I('n20', 'en', 'Unemployment among graduates stood at 5.1% in 2023.', 'In 2023, the unemployment rate for graduates was 5.1%.'),
];
