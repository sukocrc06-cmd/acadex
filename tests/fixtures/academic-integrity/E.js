'use strict';
/* E için GELİŞTİRME karşı örnekleri (mühürlü kabul kümesi DEĞİL): ≥15 "benzer kök, farklı kavram" (YOK) + türemiş/çekimli aynı kavram (OK). Özel durum yok; gönül/gönüllü bu kümede da yazılmadı (mühürlü kümede). */
const S = (id, lang, note, slides, req) => ({ id, lang, note, slides, req });
const F = (n, en) => en ? [['Summary Notes ' + n, ['The main points are collected here.']], ['Next Steps ' + n, ['Follow-up actions are listed.']]] : [['Özet Notlar ' + n, ['Ana noktalar bu bölümde toplanır.']], ['Sonraki Adımlar ' + n, ['Takip eylemleri listelenir.']]];
module.exports = [
  S('d01', 'tr', 'Eğitim politikaları ve finansman.', [['Eğitmen Maaşları', ['Kadro ve ücret dengesi.']], ['Bütçe Planı', ['Gelir ve gider kalemleri.']]].concat(F(1)), [['Eğitim politikaları', 'YOK'], ['Finansman', 'YOK']]),
  S('d02', 'tr', 'Sanayi üretimi ve verimlilik.', [['Sanatçı Destekleri', ['Hibe ve atölye programları.']], ['Verimlilik Ölçütleri', ['Girdi ve çıktı oranları.']]].concat(F(2)), [['Sanayi üretimi', 'YOK'], ['Verimlilik', 'OK']]),
  S('d03', 'tr', 'Toplumsal cinsiyet eşitliği.', [['Toplantı Yönetimi', ['Gündem ve tutanak.']], ['Eşitlik İlkeleri', ['Hukuki çerçeve.']]].concat(F(3)), [['Toplumsal cinsiyet', 'YOK'], ['Eşitlik', 'OK']]),
  S('d04', 'tr', 'İletişim becerileri.', [['İletim Hatları', ['Gerilim seviyeleri.']], ['Şebeke Bakımı', ['Periyodik kontroller.']]].concat(F(4)), [['İletişim becerileri', 'YOK']]),
  S('d05', 'tr', 'Yazılım testi ve kalite.', [['Yazım Kuralları', ['Noktalama ve imla.']], ['Kalite Güvencesi', ['Süreç denetimi.']]].concat(F(5)), [['Yazılım testi', 'YOK'], ['Kalite', 'OK']]),
  S('d06', 'tr', 'Bilişim güvenliği.', [['Bilim Felsefesi', ['Yöntem tartışmaları.']], ['Güvenlik Kültürü', ['Farkındalık eğitimleri.']]].concat(F(6)), [['Bilişim güvenliği', 'YOK']]),
  S('d07', 'tr', 'Kurumsal yönetim ve etik.', [['Kurul Toplantıları', ['Gündem maddeleri.']], ['Meslek Etiği', ['Davranış kuralları.']]].concat(F(7)), [['Kurumsal yönetim', 'YOK'], ['Etik', 'OK']]),
  S('d08', 'tr', 'Dilekçe yazımı ve başvuru.', [['Dil Bilgisi', ['Cümle yapıları.']], ['Başvuru Adımları', ['Belgeler ve süre.']]].concat(F(8)), [['Dilekçe yazımı', 'YOK'], ['Başvuru', 'OK']]),
  S('d09', 'en', 'Policy analysis methods.', [['Police Reform Debates', ['Oversight and training.']], ['Evaluation Methods', ['Cost-benefit tools.']]].concat(F(9, true)), [['Policy analysis', 'YOK'], ['Evaluation', 'OK']]),
  S('d10', 'en', 'Natural language processing.', [['Nature Conservation', ['Protected habitats.']], ['Processing Pipelines', ['Batch and stream.']]].concat(F(10, true)), [['Natural language', 'YOK'], ['Processing', 'OK']]),
  S('d11', 'en', 'Informed consent in research.', [['Information Theory', ['Entropy and coding.']], ['Research Ethics Boards', ['Review procedures.']]].concat(F(11, true)), [['Informed consent', 'YOK'], ['Research ethics', 'OK']]),
  S('d12', 'en', 'Constitutional law and rights.', [['Construction Safety', ['Site protocols.']], ['Civil Rights History', ['Landmark cases.']]].concat(F(12, true)), [['Constitutional law', 'YOK'], ['Rights', 'OK']]),
  S('d13', 'en', 'Management accounting and budgeting.', [['Manager Motivation', ['Incentive design.']], ['Budget Preparation', ['Forecast and variance.']]].concat(F(13, true)), [['Management accounting', 'YOK'], ['Budgeting', 'OK']]),
  S('d14', 'en', 'Operations research and logistics.', [['Operating Systems', ['Kernels and scheduling.']], ['Logistics Networks', ['Routing and storage.']]].concat(F(14, true)), [['Operations research', 'YOK'], ['Logistics', 'OK']]),
  S('d15', 'en', 'Interest rate policy.', [['Interesting Findings', ['Surprising results.']], ['Monetary Tools', ['Open market operations.']]].concat(F(15, true)), [['Interest rate policy', 'YOK'], ['Monetary tools', 'OK']]),
  S('d16', 'en', 'General relativity and cosmology.', [['Generation Planning', ['Capacity expansion.']], ['Cosmic Structure', ['Galaxies and voids.']]].concat(F(16, true)), [['General relativity', 'YOK']]),
  S('d17', 'tr', 'Bölgesel kalkınma planlaması.', [['Kalkan Teknolojileri', ['Koruyucu kaplamalar.']], ['Planlama Araçları', ['Haritalama yöntemleri.']]].concat(F(17)), [['Bölgesel kalkınma', 'YOK'], ['Planlama', 'OK']]),
  S('d18', 'tr', 'Dağıtım kanalları ve lojistik.', [['Dağıtık Sistemler', ['Ağ mimarileri.']], ['Lojistik Ağları', ['Depo ve rota.']]].concat(F(18)), [['Dağıtım kanalları', 'YOK'], ['Lojistik', 'OK']]),
  S('d19', 'tr', 'Çevresel etkiler ve atık yönetimi.', [['Üretimin Çevreye Etkisi', ['Hava ve su baskısı.']], ['Atıkların Yönetilmesi', ['Geri dönüşüm.']]].concat(F(19)), [['Çevresel etkiler', 'OK'], ['Atık yönetimi', 'OK']]),
  S('d20', 'tr', 'Hücresel solunum.', [['Hücrede Enerji Üretimi', ['Mitokondri.']], ['Solunum Zinciri', ['Elektron taşıma.']]].concat(F(20)), [['Hücresel solunum', 'OK']]),
  S('d21', 'en', 'Regulation of financial markets.', [['Regulating Financial Markets', ['Oversight bodies.']], ['Market Stability', ['Capital buffers.']]].concat(F(21, true)), [['Regulation of financial markets', 'OK'], ['Market stability', 'OK']]),
  S('d22', 'en', 'Organizational learning.', [['Organizations as Learning Systems', ['Feedback loops.']], ['Knowledge Transfer', ['Mentoring.']]].concat(F(22, true)), [['Organizational learning', 'OK'], ['Knowledge transfer', 'OK']]),
];
