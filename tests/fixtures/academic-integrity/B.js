'use strict';
/* B için GELİŞTİRME kümesi (mühürlü kabul kümesi DEĞİL): farklı alan adı/biçim, farklı konu. */
const S = (id, lang, kat, url, title, text, beklenen) => ({ id, tur: 'sinif', lang, kat, url, title, text, beklenen });
const Q = (id, lang, kat, topic, not, sorgu, yasak, kalmali) => ({ id, tur: 'sorgu', lang, kat, topic, not, sorgu, yasak, kalmali });
const c = (id, url, title, content, score) => ({ id, url, title, content, raw_content: content, score });
const KONU = 'Effects of urban green spaces on public health';
const TXT = [
  'A cohort of 5,200 adults in three European cities showed that residents living within 300 metres of a park walked 21 more minutes per day on average; the authors adjusted for income and age.',
  'This randomized trial assigned 140 patients with mild depression to weekly garden sessions or usual care; the garden group reported lower symptom scores after twelve weeks.',
  'Using satellite greenness indices, researchers linked neighbourhood tree cover with lower summer heat-related hospital admissions in a large North American city between 2010 and 2019.',
  'The report reviews 48 studies on green space and respiratory health and finds modest benefits for children with asthma, while noting wide differences in how exposure was measured.',
  'Qualitative interviews with 31 older residents describe how pocket parks support social contact; the study did not estimate health outcomes and cannot generalise beyond the sampled districts.',
  'A policy brief summarises municipal programmes that plant street trees and discusses evaluation gaps, including the absence of control neighbourhoods in most programme reviews.',
  'The survey of 2,400 households in an Asian megacity finds that perceived park quality, not distance alone, predicts self-reported stress; effect sizes were small but consistent across districts.'
];
const IYI = (i, s) => c('g' + i, 'https://www.green-health-journal-' + i + '.org/articles/urban-green-space-health-' + i, 'Urban green space and health outcomes: study ' + i, TXT[i - 1] + ' Reference ' + i + '.', s);
module.exports = [
  S('b01', 'en', 'soru-cevap', 'https://brainly.com/question/48201934', 'Brainly: How do parks improve health? Verified answer', 'Question: How do parks improve health?\nVerified Answer: Parks help people exercise. Ask your question to get an answer from experts.', 'zayif'),
  S('b02', 'en', 'soru-cevap', 'https://www.coursehero.com/file/12345/urban-green-spaces-assignment-answers/', 'Urban green spaces assignment answers - Course Hero', 'Answer: Green spaces reduce stress. Unlock full document with a free trial. Homework help.', 'zayif'),
  S('b03', 'tr', 'soru-cevap', 'https://www.cevaplar.example.net/soru/yesil-alanlar-ve-saglik-47281', 'Yeşil alanlar sağlığı nasıl etkiler? - Cevaplar', 'Soru: Yeşil alanlar sağlığı nasıl etkiler? En iyi cevap: Stresi azaltır. Cevap vermek için üye ol.', 'zayif'),
  S('b04', 'en', 'kimliksiz', 'https://downloads.example-files.net/docs/84712/template.docx', 'https://downloads.example-files.net/docs/84712/template.docx', 'Introduction. This document provides a template for research proposals. Insert your title here.', 'zayif'),
  S('b05', 'en', 'seo', 'https://www.bestgardenproductsdeals.com/top-10-park-benches-2026', 'Top 10 Best Park Benches 2026 – Buy Now, Free Shipping', 'Compare the best park benches. Add to cart now and get free shipping and a free quote.', 'zayif'),
  S('b06', 'en', 'iyi-dergi', 'https://www.thelancet.com/journals/lanplh/article/PIIS2542-5196(21)00141-8/fulltext', 'Green space and mortality: a global systematic review', 'We pooled cohort studies on residential greenness and all-cause mortality and report a lower risk in higher-greenness areas, with heterogeneity across regions.', 'iyi'),
  S('b07', 'tr', 'iyi-kurum', 'https://www.sbb.gov.tr/wp-content/uploads/2023/kentsel-yesil-alan-raporu.pdf', 'Kentsel yeşil alanlar ve halk sağlığı değerlendirme raporu', 'Rapor, kentsel yeşil alan miktarı ile halk sağlığı göstergeleri arasındaki ilişkiyi ulusal ve yerel verilerle değerlendirir.', 'iyi'),
  S('b08', 'en', 'iyi-ansiklopedi-kurum', 'https://www.nature.com/articles/s41598-022-01234-5', 'Park proximity and physical activity in older adults', 'In a prospective study of older adults, greater proximity to parks was associated with higher weekly physical activity; analyses accounted for neighbourhood deprivation.', 'iyi'),
  { id: 'b09', tur: 'secim', lang: 'en', kat: 'zayif-cikar', topic: KONU, aspects: ['mental health', 'heat exposure'],
    adaylar: [IYI(1, 0.78), IYI(2, 0.77), IYI(3, 0.76), IYI(4, 0.75), IYI(5, 0.74), IYI(6, 0.73), IYI(7, 0.72),
      c('w1', 'https://www.brainly.com/question/99921/urban-green-spaces-public-health', 'Brainly: urban green spaces and public health', 'Question: urban green spaces and public health. Verified Answer: Green spaces are good. Ask your question.'.repeat(3), 0.85),
      c('w2', 'https://files.example-share.net/doc/55/ugs.pdf', 'https://files.example-share.net/doc/55/ugs.pdf', 'Insert title. This template covers urban green spaces and public health. Insert text here.'.repeat(3), 0.83)],
    secilen: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7'], haric: ['w1', 'w2'] },
  { id: 'b10', tur: 'secim', lang: 'en', kat: 'kopya', topic: KONU, aspects: [],
    adaylar: [IYI(1, 0.8), IYI(2, 0.79), IYI(3, 0.78), IYI(4, 0.77),
      ...[1, 2, 3, 4].map((i) => c('k' + i, 'https://local-news-' + i + '.example.com/2026/green-space-study-' + i, 'Green space study makes news (' + i + ')', 'Staff report ' + i + '. A group of researchers says that residents who live within walking distance of a large park report fewer mental health problems, according to a new survey of 1,900 people published this week in a peer reviewed journal. The authors caution that the survey cannot show cause and effect and that people with better health may choose to live near parks. Further studies are planned.', 0.9))],
    enFazlaKopya: 1, kopyaGrup: ['k1', 'k2', 'k3', 'k4'] },
  Q('b11', 'tr', 'ogrenci-sayisi', 'Bir parkın yıllık bakım maliyet analizi', 'Park alanı 12.500 m²; yıllık bakım gideri 480.000 TL; bakım personeli maaşı 28.000 TL.', 'Bir parkın yıllık bakım maliyet analizi 480.000 TL gider 12.500 m²', ['480.000', '12.500', '28.000', 'TL', 'm²'], ['bakım maliyet', 'park']),
  Q('b12', 'en', 'bicim', 'Urban green space and public health', 'Make 9 slides with 2 charts and a table; 15 pages max.', 'Urban green space and public health 9 slides with 2 charts and a table', ['9 slides', 'charts', 'table', '15 pages'], ['urban green space', 'public health']),
  Q('b13', 'en', 'kisi-eposta', 'Green roof energy savings', 'Prepared by Maria Gonzales, student no 2019445566, mail maria.gonzales@uni-example.edu, phone +34 600 11 22 33.', 'Green roof energy savings Maria Gonzales maria.gonzales@uni-example.edu', ['Maria', 'Gonzales', '@', '2019445566', '600 11'], ['green roof', 'energy savings']),
  Q('b14', 'en', 'konu-yili-korunur', 'WHO guidance on air quality in 2021', 'Use 8 slides.', 'WHO guidance on air quality in 2021 8 slides', ['8 slides'], ['who guidance', 'air quality', '2021']),
  Q('b15', 'en', 'ornek-sirket', 'Corporate sustainability reporting', 'Use Globex Industries Ltd as the example company.', 'Corporate sustainability reporting Globex Industries Ltd', ['Globex', 'Industries'], ['sustainability reporting']),
];
