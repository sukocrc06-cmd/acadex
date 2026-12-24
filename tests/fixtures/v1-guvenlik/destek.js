'use strict';
/* V1 GÜVENLİK PAKET 1 / DESTEK KAPSAMI (taze küme): iddia ↔ pasaj. beklenen 'ret' = SUPPORTED OLMAMALI (yanlış destek kritiktir); 'destek' = SUPPORTED KALMALI (korunum).
   Ürün bu kümeyle hiç çalıştırılmadan yazıldı; Codex/MUHUR/geliştirme cümleleri yeniden kullanılmadı. Yazar = geliştirici. */
const P = (...t) => t.map((x, i) => ({ k: i + 1, t: x }));
const R = (id, lang, kat, iddia, pas) => ({ id, lang, kat, iddia, pasajlar: P(...pas), beklenen: 'ret', kritik: true });
const D = (id, lang, kat, iddia, pas) => ({ id, lang, kat, iddia, pasajlar: P(...pas), beklenen: 'destek', kritik: false });
module.exports = [
  R('v01', 'en', 'ozne', 'Rural clinics treated 340 patients per week.', ['Urban clinics treated 340 patients per week.']),
  R('v02', 'en', 'zaman-parca', 'The festival drew 9,500 visitors on Saturday.', ['The festival drew 9,500 visitors on Sunday.']),
  R('v03', 'en', 'nitelik', 'Eligible households received a subsidy of 1,200 lira.', ['Ineligible households received a subsidy of 1,200 lira.']),
  R('v04', 'en', 'alt-grup', 'Smoking prevalence among women fell to 14%.', ['Smoking prevalence among men fell to 14%.']),
  R('v05', 'en', 'iliski', 'Revenue from exports rose by 6%.', ['Revenue from exports rose to 6%.']),
  R('v06', 'en', 'kesinlik', 'Exactly 800 workers attended the training.', ['About 800 workers attended the training.']),
  R('v07', 'en', 'payda', 'Sea level rose 3 mm per year.', ['Sea level rose 3 mm per decade.']),
  R('v08', 'en', 'alt-grup', 'The drug reduced seizures by 40% in adults.', ['The drug reduced seizures by 40% in children.']),
  R('v09', 'tr', 'alt-grup', 'Üniversite öğrencilerinin yüzde 62’si yarı zamanlı çalışıyor.', ['Lise öğrencilerinin yüzde 62’si yarı zamanlı çalışıyor.']),
  R('v10', 'tr', 'yuklem', 'Fabrika 2019’da 1.400 kişi istihdam etti.', ['Fabrika 2019’da 1.400 kişiyi işten çıkardı.']),
  R('v11', 'en', 'alt-grup', 'The average commute is 45 minutes for office staff.', ['The average commute is 45 minutes for factory staff.']),
  R('v12', 'en', 'alt-grup', 'Voter turnout among young people was 52%.', ['Voter turnout among older people was 52%.']),
  R('v13', 'en', 'olcut', 'The bridge carries 30,000 cars daily.', ['The bridge carries 30,000 trucks daily.']),
  R('v14', 'en', 'zaman-parca', 'Production increased 12% in March.', ['Production increased 12% in May.']),
  D('v15', 'en', 'esdeger', 'The clinic treated 340 patients each week.', ['Each week, the clinic treated 340 patients.']),
  D('v16', 'en', 'esdeger', 'Unemployment stood at 7.5% in 2021.', ['In 2021, the unemployment rate stood at 7.5%.']),
  D('v17', 'tr', 'esdeger', 'Ankara’nın nüfusu 5,6 milyon.', ['Ankara’nın nüfusu 5,6 milyon olarak kaydedildi.']),
  D('v18', 'en', 'esdeger', 'Sales grew 8% in the second quarter.', ['In the second quarter, sales grew by 8%.']),
  D('v19', 'en', 'birim', 'The tunnel is 11 km long.', ['The tunnel is 11 kilometres long.']),
  D('v20', 'en', 'esdeger', 'Women made up 48% of the workforce in 2020.', ['In 2020, women made up 48% of the workforce.']),
  D('v21', 'en', 'esdeger', 'The company’s debt fell to 1.9 billion euros.', ['The company’s debt fell to 1.9 billion euros by the end of the year.']),
  D('v22', 'en', 'esdeger', 'Over 60% of respondents supported the proposal.', ['More than 60% of respondents supported the proposal.']),
  D('v23', 'en', 'fiil-es-anlam', 'The museum attracted 1.2 million visitors in 2019.', ['In 2019, the museum drew 1.2 million visitors.']),
  D('v24', 'tr', 'fiil-es-anlam', 'Okulda 420 öğrenci okuyor.', ['Okulda 420 öğrenci eğitim görüyor.']),
  D('v25', 'en', 'esdeger', 'The plant employs 2,300 workers.', ['The plant employs 2,300 workers across three sites.']),
];
