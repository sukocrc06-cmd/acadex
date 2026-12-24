'use strict';
/* C için GELİŞTİRME kümesi (mühürlü kabul kümesi DEĞİL). */
const B = (id, lang, kat, iddia, kaynak1, kaynak2, bagKaynak, beklenen) => ({ id, tur: 'bagla', lang, kat, iddia, kaynak: { 1: kaynak1, 2: kaynak2 }, bag: bagKaynak, beklenen });
const O = (id, lang, kat, iddia, kaynak1, kaynak2, sor, beklenen) => ({ id, tur: 'onar', lang, kat, iddia, kaynak: { 1: kaynak1, 2: kaynak2 }, sor, beklenen });
module.exports = [
  B('c01', 'en', 'bag-dogru', 'Hospital admissions fell 12% in 2021.', 'Clinic visits fell 12% in 2021 across the network.', 'Hospital admissions fell 12% in 2021 according to the ministry.', 2, 'destek'),
  B('c02', 'en', 'bag-yanlis', 'Hospital admissions fell 12% in 2021.', 'Clinic visits fell 12% in 2021 across the network.', 'Hospital admissions fell 12% in 2021 according to the ministry.', 1, 'ret'),
  B('c03', 'tr', 'bag-yanlis', 'Kişi başına gelir 2020’de 9.500 dolar oldu.', 'Hane başına gelir 2020’de 9.500 dolar oldu.', 'Kişi başına gelir 2020’de 9.500 dolar oldu.', 1, 'ret'),
  B('c04', 'tr', 'bag-dogru', 'Kişi başına gelir 2020’de 9.500 dolar oldu.', 'Hane başına gelir 2020’de 9.500 dolar oldu.', 'Kişi başına gelir 2020’de 9.500 dolar oldu.', 2, 'destek'),
  B('c05', 'en', 'bag-birim', 'The turbine is rated at 3 MW.', 'The turbine produced 3 MWh in the test.', 'The turbine is rated at 3 MW by the manufacturer.', 1, 'ret'),
  B('c06', 'en', 'bag-donem', 'Imports reached 90 billion dollars in 2022.', 'Imports reached 90 billion dollars in 2021.', 'Imports reached 90 billion dollars in 2022.', 1, 'ret'),
  O('c07', 'en', 'onar-dogru', 'Rainfall averaged 640 mm in 2019.', 'Rainfall averaged 640 mm in 2018.', 'Rainfall averaged 640 mm in 2019 across stations.', 2, 'var'),
  O('c08', 'en', 'onar-yanlis', 'Rainfall averaged 640 mm in 2019.', 'Rainfall averaged 640 mm in 2018.', 'Rainfall averaged 640 mm in 2019 across stations.', 1, 'yok'),
  O('c09', 'tr', 'onar-yanlis', 'Üniversitede 14.000 öğrenci kayıtlıdır.', 'Üniversitede 14.000 akademisyen çalışmaktadır.', 'Üniversitede 14.000 öğrenci kayıtlıdır.', 1, 'yok'),
  O('c10', 'tr', 'onar-dogru', 'Üniversitede 14.000 öğrenci kayıtlıdır.', 'Üniversitede 14.000 akademisyen çalışmaktadır.', 'Üniversitede 14.000 öğrenci kayıtlıdır.', 2, 'var'),
  { id: 'c11', tur: 'atif', lang: 'en', kat: 'atif-gecerli', num: { 21: 1, 22: 2 }, serit: { k: 'list', src: [22], b: ['Rainfall averaged 640 mm in 2019.', 'Stations were calibrated yearly.'] }, beklenen: { etiket: '[2]', yetim: 0 } },
  { id: 'c12', tur: 'atif', lang: 'en', kat: 'atif-yok', num: { 21: 1, 22: 2 }, serit: { k: 'list', src: [77], b: ['Rainfall averaged 640 mm in 2019.', 'Stations were calibrated yearly.'] }, beklenen: { etiketYok: true, yetimEnAz: 0 } },
  { id: 'c13', tur: 'dolgu', lang: 'en', kat: 'dolgu-sayili', num: { 21: 1, 22: 2 }, serit: { k: 'list', src: [21, 22], dolgu: [1], b: ['Data flow from sensors to the dashboard is continuous.', 'Reports are produced in under 30 minutes.'] }, beklenen: { etiketYeri: 0, dolguEtiketsiz: [1] } },
  { id: 'c14', tur: 'dolgu', lang: 'tr', kat: 'dolgu-hepsi', num: { 21: 1, 22: 2 }, serit: { k: 'list', src: [21], dolgu: [0, 1], b: ['Veriler panelde görüntülenir.', 'Süreç 5 gün içinde kapanır.'] }, beklenen: { etiketYok: true } },
];
