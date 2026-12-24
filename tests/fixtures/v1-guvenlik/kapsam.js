'use strict';
/* V1 GÜVENLİK PAKET 1 / BÖLÜM KAPSAMI (taze; MUHUR-3 E biçimi): her senaryonun İLK gereksinimi puanlanır. 'OK' = gereksinim karşılandı sayılmalı (EKSIK = sahte kritik);
   'YOK' = gerçekten eksik (OK = kaçırma). Ürün bu kümeyle hiç çalıştırılmadan yazıldı. */
const S = (id, lang, note, slides, req) => ({ id, lang, note, slides, req });
const F = (n, en) => en ? [['Summary Notes ' + n, ['The main points are collected here.']], ['Next Steps ' + n, ['Follow-up actions are listed.']]] : [['Özet Notlar ' + n, ['Ana noktalar bu bölümde toplanır.']], ['Sonraki Adımlar ' + n, ['Takip eylemleri listelenir.']]];
module.exports = [
  S('G01', 'en', 'Water purification and distribution.', [['Purifying Drinking Water', ['Filtration and chlorination.']], ['Distribution Networks', ['Pipes and pumps.']]].concat(F(1, true)), [['Water purification', 'OK'], ['Distribution', 'OK']]),
  S('G02', 'tr', 'Çevre kirliliği ve atık yönetimi.', [['Kirlenen Çevre ve Etkileri', ['Hava ve su.']], ['Atıkların Yönetimi', ['Ayrıştırma ve geri dönüşüm.']]].concat(F(2)), [['Çevre kirliliği', 'OK'], ['Atık yönetimi', 'OK']]),
  S('G03', 'en', 'Wind turbine design and maintenance.', [['Designing Wind Turbines', ['Blades and towers.']], ['Maintaining Turbines', ['Inspection cycles.']]].concat(F(3, true)), [['Wind turbine design', 'OK'], ['Maintenance', 'OK']]),
  S('G04', 'en', 'Cloud storage and backup strategy.', [['Storing Data in the Cloud', ['Object stores.']], ['Backup Strategies', ['Full and incremental.']]].concat(F(4, true)), [['Cloud storage', 'OK'], ['Backup strategy', 'OK']]),
  S('G05', 'tr', 'Eğitimde ölçme ve değerlendirme.', [['Değerlendirme Yöntemleri', ['Sınav ve ödev.']], ['Ölçülen Beceriler', ['Okuma ve yazma.']]].concat(F(5)), [['Ölçme ve değerlendirme', 'OK'], ['Beceri', 'OK']]),
  S('G06', 'en', 'Language acquisition in children.', [['How Children Acquire Language', ['Babbling and first words.']], ['Early Vocabulary', ['Word growth.']]].concat(F(6, true)), [['Language acquisition', 'OK'], ['Vocabulary', 'OK']]),
  S('G07', 'en', 'Vaccination programmes and cold chains.', [['Vaccine Storage', ['Temperature control.']], ['Cold Chain Logistics', ['Transport and monitoring.']]].concat(F(7, true)), [['Vaccination', 'OK'], ['Cold chain', 'OK']]),
  S('G08', 'en', 'Navigation systems for ships.', [['Navigating Ships Safely', ['Charts and radar.']], ['Port Procedures', ['Berthing.']]].concat(F(8, true)), [['Navigation systems', 'OK'], ['Port procedures', 'OK']]),
  S('G09', 'en', 'Photosynthesis and plant growth.', [['Plant Pot Choices', ['Clay and plastic.']], ['Garden Tools', ['Spades and rakes.']]].concat(F(9, true)), [['Photosynthesis', 'YOK'], ['Plant growth', 'OK']]),
  S('G10', 'tr', 'Deprem ve yapı güvenliği.', [['Depo Yönetimi', ['Raf düzeni.']], ['Yapı Malzemeleri', ['Çelik ve beton.']]].concat(F(10)), [['Deprem', 'YOK'], ['Yapı güvenliği', 'OK']]),
  S('G11', 'en', 'Blockchain and digital identity.', [['Block Scheduling', ['School timetables.']], ['Chain Stores', ['Retail networks.']]].concat(F(11, true)), [['Blockchain', 'YOK'], ['Identity', 'OK']]),
  S('G12', 'tr', 'Mitokondri ve hücre enerjisi.', [['Mitoz Bölünme', ['Evreler.']], ['Hücre Zarı', ['Taşıma.']]].concat(F(12)), [['Mitokondri', 'YOK'], ['Hücre', 'OK']]),
  S('G13', 'en', 'Inflation and monetary policy.', [['Inflatable Boats', ['Materials and safety.']], ['Policy Writing', ['Memos and briefs.']]].concat(F(13, true)), [['Inflation', 'YOK'], ['Policy', 'OK']]),
  S('G14', 'tr', 'Gerilim ve stres yönetimi.', [['Gerilla Taktikleri', ['Tarihsel örnekler.']], ['Yönetim Becerileri', ['İletişim.']]].concat(F(14)), [['Gerilim', 'YOK'], ['Yönetim', 'OK']]),
  S('G15', 'en', 'Semiconductor manufacturing.', [['Semi Trucks', ['Freight transport.']], ['Conductor Training', ['Orchestra practice.']]].concat(F(15, true)), [['Semiconductor', 'YOK'], ['Manufacturing', 'OK']]),
];
