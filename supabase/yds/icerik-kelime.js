/* ACADINGO · YDS kelime stüdyosu + dil bilgisi haritası (kaynak, yayına girmez).
   Kart yapısı şablondur (aile · kalıp/edat · eşanlam · örnek); sözcük seçimi, açıklamalar ve
   örnek cümleler ÖZGÜNDÜR. K(sözcük, tür, Türkçe, aile, kalıplar, eşanlamlılar, örnek EN, örnek TR) */
'use strict';
var S = require('./icerik.js').S;
function K(w, t, tr, aile, kalip, es, en, trc) { return { w: w, t: t, tr: tr, aile: aile, kalip: kalip, es: es, en: en, trc: trc }; }

var DESTE = [
  { ad: 'Araştırma ve bilim', renk: '#2D5BD3', kelimeler: [
    K('hypothesis', 'n', 'hipotez, varsayım', [['hypothetical', 'adj', 'varsayımsal'], ['hypothesise', 'v', 'varsaymak']], ['test a hypothesis', 'support / reject a hypothesis'], ['assumption', 'theory'], 'The team designed a simple experiment to test the hypothesis.', 'Ekip, hipotezi sınamak için basit bir deney tasarladı.'),
    K('evidence', 'n', 'kanıt', [['evident', 'adj', 'açık, belli'], ['evidently', 'adv', 'görünüşe göre']], ['evidence for / of', 'provide / gather evidence', 'conclusive evidence'], ['proof', 'indication'], 'There is growing evidence that air pollution affects memory.', 'Hava kirliliğinin belleği etkilediğine dair kanıtlar artıyor.'),
    K('conduct', 'v', 'yürütmek, yapmak', [['conduct', 'n', 'davranış'], ['conductor', 'n', 'iletken; şef']], ['conduct research / a survey / an experiment'], ['carry out', 'perform'], 'The survey was conducted among 2,000 university students.', 'Anket 2.000 üniversite öğrencisi arasında yapıldı.'),
    K('analyse', 'v', 'çözümlemek, incelemek', [['analysis', 'n', 'analiz'], ['analytical', 'adj', 'çözümsel'], ['analyst', 'n', 'analist']], ['analyse data / results', 'in-depth analysis'], ['examine', 'investigate'], 'Researchers analysed blood samples from over a hundred volunteers.', 'Araştırmacılar yüzden fazla gönüllünün kan örneklerini inceledi.'),
    K('significant', 'adj', 'önemli, anlamlı', [['significance', 'n', 'önem'], ['significantly', 'adv', 'önemli ölçüde'], ['signify', 'v', 'anlamına gelmek']], ['statistically significant', 'a significant increase in'], ['considerable', 'notable'], 'The new drug produced a significant reduction in symptoms.', 'Yeni ilaç belirtilerde önemli bir azalma sağladı.'),
    K('reveal', 'v', 'ortaya çıkarmak', [['revelation', 'n', 'açığa vurma, ifşa'], ['revealing', 'adj', 'açıklayıcı']], ['reveal that …', 'reveal the truth'], ['disclose', 'uncover'], 'The study revealed that most participants slept less than six hours.', 'Çalışma, katılımcıların çoğunun altı saatten az uyuduğunu ortaya koydu.'),
    K('assume', 'v', 'varsaymak; üstlenmek', [['assumption', 'n', 'varsayım'], ['assumed', 'adj', 'varsayılan']], ['assume that …', 'assume responsibility', 'it is widely assumed'], ['suppose', 'presume'], 'Many people wrongly assume that all bacteria are harmful.', 'Pek çok kişi yanlış biçimde bütün bakterilerin zararlı olduğunu varsayar.'),
    K('accurate', 'adj', 'doğru, kesin', [['accuracy', 'n', 'doğruluk'], ['accurately', 'adv', 'doğru biçimde'], ['inaccurate', 'adj', 'yanlış']], ['accurate measurement', 'with great accuracy'], ['precise', 'exact'], 'Satellites provide more accurate weather forecasts than ever before.', 'Uydular her zamankinden daha doğru hava tahminleri sağlıyor.'),
    K('approach', 'n/v', 'yaklaşım; yaklaşmak', [['approachable', 'adj', 'ulaşılabilir, cana yakın']], ['approach to (+ -ing / isim)', 'a new approach to'], ['method', 'technique'], 'The school adopted a new approach to teaching mathematics.', 'Okul matematik öğretimine yeni bir yaklaşım benimsedi.'),
    K('phenomenon', 'n', 'olgu, görüngü (çoğ. phenomena)', [['phenomenal', 'adj', 'olağanüstü']], ['a natural phenomenon', 'a global phenomenon'], ['occurrence', 'event'], 'The northern lights are a natural phenomenon caused by solar activity.', 'Kuzey ışıkları güneş etkinliğinin yol açtığı doğal bir olgudur.')
  ] },
  { ad: 'Değişim ve hareket', renk: '#0F8582', kelimeler: [
    K('decline', 'v/n', 'azalmak; düşüş', [['declining', 'adj', 'azalan']], ['decline in (sayı, oran)', 'a sharp / steady decline', 'be in decline'], ['decrease', 'fall', 'drop'], 'Birth rates have declined steadily in most European countries.', 'Doğum oranları çoğu Avrupa ülkesinde istikrarlı biçimde düştü.'),
    K('expand', 'v', 'genişlemek, büyümek', [['expansion', 'n', 'genişleme'], ['expansive', 'adj', 'geniş kapsamlı']], ['expand into (yeni pazar)', 'rapid expansion'], ['enlarge', 'extend', 'grow'], 'The company plans to expand into South American markets.', 'Şirket Güney Amerika pazarlarına açılmayı planlıyor.'),
    K('shift', 'n/v', 'kayma, değişim; kaydırmak', [['shifting', 'adj', 'değişken']], ['a shift in / towards', 'shift attention to'], ['change', 'move', 'transition'], 'There has been a shift towards renewable energy in recent years.', 'Son yıllarda yenilenebilir enerjiye doğru bir kayma oldu.'),
    K('transform', 'v', 'dönüştürmek', [['transformation', 'n', 'dönüşüm'], ['transformative', 'adj', 'dönüştürücü']], ['transform A into B', 'undergo a transformation'], ['convert', 'alter', 'change'], 'Smartphones have transformed the way people communicate.', 'Akıllı telefonlar insanların iletişim kurma biçimini dönüştürdü.'),
    K('fluctuate', 'v', 'dalgalanmak, inip çıkmak', [['fluctuation', 'n', 'dalgalanma']], ['fluctuate between X and Y', 'price fluctuations'], ['vary', 'oscillate'], 'Oil prices fluctuated wildly throughout the year.', 'Petrol fiyatları yıl boyunca büyük dalgalanmalar gösterdi.'),
    K('eliminate', 'v', 'ortadan kaldırmak, elemek', [['elimination', 'n', 'eleme, yok etme']], ['eliminate the need for', 'eliminate from'], ['remove', 'eradicate', 'get rid of'], 'The new software eliminates the need for paper forms.', 'Yeni yazılım kâğıt formlara olan ihtiyacı ortadan kaldırıyor.'),
    K('accelerate', 'v', 'hızlanmak, hızlandırmak', [['acceleration', 'n', 'ivme, hızlanma']], ['accelerate the process / growth'], ['speed up', 'hasten'], 'Rising temperatures are accelerating the melting of glaciers.', 'Artan sıcaklıklar buzulların erimesini hızlandırıyor.'),
    K('sustain', 'v', 'sürdürmek, devam ettirmek', [['sustainable', 'adj', 'sürdürülebilir'], ['sustainability', 'n', 'sürdürülebilirlik']], ['sustain growth / life', 'sustainable development'], ['maintain', 'keep up'], 'Few economies can sustain such rapid growth for long.', 'Çok az ekonomi bu kadar hızlı büyümeyi uzun süre sürdürebilir.'),
    K('restore', 'v', 'eski hâline getirmek, onarmak', [['restoration', 'n', 'restorasyon, onarım']], ['restore to (eski durum)', 'restore confidence / order'], ['repair', 'renew', 'bring back'], 'The old theatre was carefully restored to its original appearance.', 'Eski tiyatro titizlikle özgün görünümüne kavuşturuldu.'),
    K('emerge', 'v', 'ortaya çıkmak', [['emergence', 'n', 'ortaya çıkış'], ['emerging', 'adj', 'yükselen, gelişmekte olan']], ['emerge from', 'it emerged that …', 'emerging markets'], ['appear', 'arise', 'come out'], 'New evidence emerged after the documents were made public.', 'Belgeler kamuya açıldıktan sonra yeni kanıtlar ortaya çıktı.')
  ] },
  { ad: 'Neden, sonuç ve etki', renk: '#C93B2B', kelimeler: [
    K('trigger', 'v/n', 'tetiklemek; tetikleyici', [['triggered', 'adj', 'tetiklenmiş']], ['trigger an allergic reaction', 'act as a trigger for'], ['cause', 'set off', 'provoke'], 'Even a small earthquake can trigger a landslide on steep slopes.', 'Küçük bir deprem bile dik yamaçlarda heyelanı tetikleyebilir.'),
    K('contribute', 'v', 'katkıda bulunmak; yol açmak', [['contribution', 'n', 'katkı'], ['contributor', 'n', 'katkıda bulunan']], ['contribute to', 'make a contribution to'], ['add to', 'play a part in'], 'Poor diet contributes to many chronic illnesses.', 'Kötü beslenme pek çok kronik hastalığa katkıda bulunur.'),
    K('consequence', 'n', 'sonuç (genelde olumsuz)', [['consequent', 'adj', 'sonucunda ortaya çıkan'], ['consequently', 'adv', 'sonuç olarak']], ['as a consequence of', 'have serious consequences'], ['result', 'outcome', 'effect'], 'Deforestation has serious consequences for local rainfall.', 'Ormansızlaşmanın yerel yağış üzerinde ciddi sonuçları vardır.'),
    K('affect', 'v', 'etkilemek', [['effect', 'n', 'etki'], ['affected', 'adj', 'etkilenmiş'], ['effective', 'adj', 'etkili']], ['be badly affected by', 'have an effect on'], ['influence', 'impact'], 'The drought affected millions of farmers across the region.', 'Kuraklık bölgedeki milyonlarca çiftçiyi etkiledi.'),
    K('derive', 'v', 'türetmek; elde etmek', [['derivation', 'n', 'türetme'], ['derivative', 'n/adj', 'türev']], ['derive from', 'be derived from'], ['obtain', 'originate'], 'Many medicines are derived from plants.', 'Pek çok ilaç bitkilerden elde edilir.'),
    K('attribute', 'v', '(bir şeyi bir nedene) bağlamak', [['attribution', 'n', 'atfetme'], ['attribute', 'n', 'nitelik, özellik']], ['attribute A to B', 'be attributed to'], ['ascribe', 'credit'], 'Scientists attribute the decline in bee populations to several factors.', 'Bilim insanları arı nüfusundaki azalmayı birkaç etkene bağlıyor.'),
    K('stem', 'v', '-den kaynaklanmak', [['stem', 'n', 'gövde, sap']], ['stem from'], ['arise from', 'originate in', 'result from'], 'Many of the conflicts stem from a lack of communication.', 'Çatışmaların çoğu iletişim eksikliğinden kaynaklanıyor.'),
    K('induce', 'v', 'neden olmak, uyarmak', [['induction', 'n', 'tümevarım; başlatma']], ['induce sleep / labour', 'stress-induced'], ['cause', 'bring about', 'prompt'], 'Some medicines can induce drowsiness.', 'Bazı ilaçlar uyku hâline neden olabilir.'),
    K('enhance', 'v', 'artırmak, geliştirmek', [['enhancement', 'n', 'iyileştirme']], ['enhance performance / quality'], ['improve', 'boost', 'increase'], 'Regular exercise can enhance concentration.', 'Düzenli egzersiz odaklanmayı artırabilir.'),
    K('undermine', 'v', 'baltalamak, zayıflatmak', [], ['undermine confidence / efforts / authority'], ['weaken', 'erode', 'sabotage'], 'Repeated delays undermined public trust in the project.', 'Tekrarlanan gecikmeler projeye olan kamu güvenini sarstı.')
  ] },
  { ad: 'Sağlık ve beden', renk: '#DD5A36', kelimeler: [
    K('chronic', 'adj', 'süreğen, kronik', [['chronically', 'adv', 'sürekli olarak']], ['chronic disease / pain', 'chronically ill'], ['persistent', 'long-term'], 'Chronic stress can weaken the immune system.', 'Süreğen stres bağışıklık sistemini zayıflatabilir.'),
    K('symptom', 'n', 'belirti', [['symptomatic', 'adj', 'belirti gösteren']], ['symptoms of', 'develop / show symptoms'], ['sign', 'indication'], 'Fever is a common symptom of infection.', 'Ateş, enfeksiyonun yaygın bir belirtisidir.'),
    K('prevent', 'v', 'önlemek', [['prevention', 'n', 'önleme'], ['preventive', 'adj', 'önleyici']], ['prevent somebody/something from doing', 'disease prevention'], ['avoid', 'stop', 'hinder'], 'Vaccines prevent millions of deaths each year.', 'Aşılar her yıl milyonlarca ölümü önlüyor.'),
    K('recover', 'v', 'iyileşmek; geri kazanmak', [['recovery', 'n', 'iyileşme']], ['recover from', 'make a full recovery'], ['heal', 'recuperate', 'regain'], 'Most patients recover from the operation within a month.', 'Hastaların çoğu ameliyattan bir ay içinde iyileşir.'),
    K('vulnerable', 'adj', 'savunmasız, hassas', [['vulnerability', 'n', 'savunmasızlık']], ['vulnerable to', 'vulnerable groups'], ['susceptible', 'exposed', 'defenceless'], 'Elderly people are particularly vulnerable to heatwaves.', 'Yaşlılar sıcak hava dalgalarına karşı özellikle savunmasızdır.'),
    K('diagnose', 'v', 'teşhis etmek', [['diagnosis', 'n', 'teşhis (çoğ. diagnoses)'], ['diagnostic', 'adj', 'tanısal']], ['be diagnosed with', 'early diagnosis'], ['identify', 'detect'], 'She was diagnosed with diabetes at the age of forty.', 'Kırk yaşında kendisine diyabet teşhisi konuldu.'),
    K('exposure', 'n', 'maruz kalma', [['expose', 'v', 'maruz bırakmak; açığa çıkarmak']], ['exposure to', 'be exposed to'], ['contact', 'subjection'], 'Long-term exposure to loud noise can damage hearing.', 'Yüksek gürültüye uzun süre maruz kalmak işitmeye zarar verebilir.'),
    K('severe', 'adj', 'şiddetli, ağır', [['severity', 'n', 'şiddet'], ['severely', 'adv', 'ağır biçimde']], ['severe pain / weather / shortage'], ['serious', 'acute', 'harsh'], 'The storm caused severe damage to coastal towns.', 'Fırtına kıyı kasabalarında ağır hasara yol açtı.'),
    K('immune', 'adj', 'bağışık', [['immunity', 'n', 'bağışıklık'], ['immunise', 'v', 'aşılamak']], ['immune to', 'immune system'], ['resistant', 'protected'], 'Some bacteria have become immune to common antibiotics.', 'Bazı bakteriler yaygın antibiyotiklere karşı bağışıklık kazandı.'),
    K('deprive', 'v', 'yoksun bırakmak', [['deprivation', 'n', 'yoksunluk'], ['deprived', 'adj', 'yoksul, yoksun']], ['deprive somebody of something', 'sleep deprivation'], ['deny', 'strip'], 'The prisoners were deprived of sunlight for weeks.', 'Mahkûmlar haftalarca güneş ışığından yoksun bırakıldı.')
  ] },
  { ad: 'Toplum ve ekonomi', renk: '#2C7A4B', kelimeler: [
    K('revenue', 'n', 'gelir', [], ['tax revenue', 'generate revenue', 'a source of revenue'], ['income', 'earnings'], 'Tourism is the main source of revenue for the island.', 'Turizm adanın başlıca gelir kaynağıdır.'),
    K('allocate', 'v', 'tahsis etmek, ayırmak', [['allocation', 'n', 'tahsis, dağıtım']], ['allocate funds to / for'], ['assign', 'distribute', 'set aside'], 'The government allocated extra funds to rural schools.', 'Hükümet kırsal okullara ek fon ayırdı.'),
    K('scarcity', 'n', 'kıtlık', [['scarce', 'adj', 'kıt, az bulunan'], ['scarcely', 'adv', 'neredeyse hiç']], ['water scarcity', 'scarce resources'], ['shortage', 'lack', 'deficiency'], 'Water scarcity is becoming a major problem in the region.', 'Su kıtlığı bölgede büyük bir sorun hâline geliyor.'),
    K('migrate', 'v', 'göç etmek', [['migration', 'n', 'göç'], ['migrant', 'n', 'göçmen'], ['immigrate', 'v', '(bir ülkeye) göç etmek']], ['migrate from … to …', 'seasonal migration'], ['move', 'relocate'], 'Millions of people migrate from rural areas to cities every year.', 'Her yıl milyonlarca insan kırsaldan kentlere göç ediyor.'),
    K('inequality', 'n', 'eşitsizlik', [['unequal', 'adj', 'eşit olmayan'], ['equality', 'n', 'eşitlik']], ['income inequality', 'reduce inequality'], ['disparity', 'imbalance', 'gap'], 'Income inequality has widened in many developed countries.', 'Gelir eşitsizliği pek çok gelişmiş ülkede derinleşti.'),
    K('welfare', 'n', 'refah; sosyal yardım', [], ['social welfare', 'the welfare of'], ['well-being', 'prosperity'], 'The new law aims to protect the welfare of animals on farms.', 'Yeni yasa çiftliklerdeki hayvanların refahını korumayı amaçlıyor.'),
    K('subsidy', 'n', 'sübvansiyon, devlet desteği', [['subsidise', 'v', 'sübvanse etmek']], ['farm subsidies', 'subsidise public transport'], ['grant', 'financial aid'], 'Fuel subsidies cost the government billions each year.', 'Yakıt sübvansiyonları hükümete her yıl milyarlara mal oluyor.'),
    K('policy', 'n', 'politika, siyaset, ilke', [], ['economic / foreign policy', 'implement a policy'], ['strategy', 'plan'], 'The city introduced a policy to reduce car use in the centre.', 'Kent, merkezde araç kullanımını azaltmak için bir politika başlattı.'),
    K('prosperity', 'n', 'refah, zenginlik', [['prosperous', 'adj', 'zengin, müreffeh'], ['prosper', 'v', 'gelişmek, zenginleşmek']], ['economic prosperity', 'a period of prosperity'], ['wealth', 'affluence'], 'The discovery of oil brought prosperity to the small town.', 'Petrolün bulunması küçük kasabaya refah getirdi.'),
    K('consume', 'v', 'tüketmek', [['consumption', 'n', 'tüketim'], ['consumer', 'n', 'tüketici']], ['energy consumption', 'consumer goods'], ['use up', 'eat', 'spend'], 'Data centres consume enormous amounts of electricity.', 'Veri merkezleri çok büyük miktarda elektrik tüketiyor.')
  ] },
  { ad: 'Çevre ve doğa', renk: '#6E8B2A', kelimeler: [
    K('habitat', 'n', 'yaşam alanı', [['inhabit', 'v', 'yaşamak, yerleşmek'], ['inhabitant', 'n', 'sakin']], ['natural habitat', 'habitat loss'], ['environment', 'home'], 'Habitat loss is the main threat to many species.', 'Yaşam alanı kaybı pek çok tür için başlıca tehdittir.'),
    K('extinct', 'adj', 'nesli tükenmiş; sönmüş (yanardağ)', [['extinction', 'n', 'nesil tükenmesi']], ['become / go extinct', 'on the verge of extinction', 'an extinct volcano'], ['vanished', 'died out'], 'Several species of frog have gone extinct in the last decade.', 'Son on yılda birkaç kurbağa türünün nesli tükendi.'),
    K('deplete', 'v', 'tüketmek, azaltmak', [['depletion', 'n', 'tükenme']], ['deplete resources / reserves', 'ozone depletion'], ['exhaust', 'drain', 'use up'], 'Overfishing has depleted fish stocks in many seas.', 'Aşırı avlanma pek çok denizde balık stoklarını tüketti.'),
    K('emission', 'n', 'salım, yayılma', [['emit', 'v', 'yaymak, salmak']], ['carbon emissions', 'reduce emissions'], ['discharge', 'release'], 'The factory must cut its emissions by half by 2030.', 'Fabrika 2030\'a kadar salımlarını yarıya indirmek zorunda.'),
    K('conserve', 'v', 'korumak, tasarruf etmek', [['conservation', 'n', 'koruma'], ['conservative', 'adj', 'tutucu; ihtiyatlı']], ['conserve energy / water', 'wildlife conservation'], ['preserve', 'protect', 'save'], 'Farmers are learning new ways to conserve water.', 'Çiftçiler suyu korumanın yeni yollarını öğreniyor.'),
    K('diverse', 'adj', 'çeşitli', [['diversity', 'n', 'çeşitlilik'], ['diversify', 'v', 'çeşitlendirmek']], ['biological diversity', 'a diverse range of'], ['varied', 'various', 'assorted'], 'Rainforests contain the most diverse ecosystems on Earth.', 'Yağmur ormanları dünyadaki en çeşitli ekosistemleri barındırır.'),
    K('pollutant', 'n', 'kirletici', [['pollute', 'v', 'kirletmek'], ['pollution', 'n', 'kirlilik']], ['air pollutants', 'release pollutants into'], ['contaminant', 'toxin'], 'Cars release pollutants that harm both people and plants.', 'Arabalar hem insanlara hem bitkilere zarar veren kirleticiler salar.'),
    K('drought', 'n', 'kuraklık', [], ['severe drought', 'drought-resistant crops'], ['dry spell', 'water shortage'], 'The drought lasted for three years and destroyed most crops.', 'Kuraklık üç yıl sürdü ve ürünlerin çoğunu yok etti.'),
    K('erode', 'v', 'aşınmak, aşındırmak', [['erosion', 'n', 'erozyon']], ['soil erosion', 'erode confidence'], ['wear away', 'weaken'], 'Strong winds have eroded the cliffs over thousands of years.', 'Güçlü rüzgârlar binlerce yıl içinde falezleri aşındırdı.'),
    K('adapt', 'v', 'uyum sağlamak, uyarlamak', [['adaptation', 'n', 'uyum; uyarlama'], ['adaptable', 'adj', 'uyumlu']], ['adapt to', 'adapt a novel for the screen'], ['adjust', 'modify'], 'Camels are well adapted to life in the desert.', 'Develer çöldeki yaşama iyi uyum sağlamıştır.')
  ] },
  { ad: 'Düşünce ve iletişim', renk: '#8A5CF6', kelimeler: [
    K('claim', 'v/n', 'iddia etmek; iddia', [], ['claim that …', 'a claim for compensation'], ['assert', 'allege', 'maintain'], 'The company claims that its product reduces stress.', 'Şirket, ürününün stresi azalttığını iddia ediyor.'),
    K('argue', 'v', 'savunmak, ileri sürmek; tartışmak', [['argument', 'n', 'görüş, sav; tartışma'], ['arguably', 'adv', 'tartışmasız denebilecek biçimde']], ['argue that …', 'argue for / against'], ['contend', 'reason'], 'Some economists argue that the tax will harm small businesses.', 'Bazı iktisatçılar bu verginin küçük işletmelere zarar vereceğini savunuyor.'),
    K('acknowledge', 'v', 'kabul etmek', [['acknowledgement', 'n', 'kabul; teşekkür']], ['acknowledge that …', 'widely acknowledged'], ['admit', 'recognise', 'accept'], 'The minister acknowledged that mistakes had been made.', 'Bakan hatalar yapıldığını kabul etti.'),
    K('convey', 'v', 'iletmek, aktarmak', [['conveyance', 'n', 'taşıma, aktarma']], ['convey a message / meaning'], ['communicate', 'express', 'transmit'], 'Facial expressions can convey emotions without words.', 'Yüz ifadeleri duyguları sözcükler olmadan iletebilir.'),
    K('imply', 'v', 'ima etmek, dolaylı anlatmak', [['implication', 'n', 'çıkarım; sonuç'], ['implicit', 'adj', 'örtük']], ['imply that …', 'have implications for'], ['suggest', 'hint', 'indicate'], 'His silence seemed to imply that he agreed.', 'Sessizliği, kabul ettiğini ima ediyor gibiydi.'),
    K('emphasise', 'v', 'vurgulamak', [['emphasis', 'n', 'vurgu'], ['emphatic', 'adj', 'vurgulu']], ['place emphasis on', 'emphasise the importance of'], ['stress', 'highlight', 'underline'], 'The report emphasises the importance of early education.', 'Rapor erken eğitimin önemini vurguluyor.'),
    K('dispute', 'n/v', 'anlaşmazlık; itiraz etmek', [['disputed', 'adj', 'tartışmalı']], ['a dispute over / about', 'beyond dispute'], ['disagreement', 'challenge', 'contest'], 'The two countries are in a dispute over fishing rights.', 'İki ülke balıkçılık hakları konusunda anlaşmazlık içinde.'),
    K('perceive', 'v', 'algılamak', [['perception', 'n', 'algı'], ['perceptive', 'adj', 'algısı güçlü']], ['perceive A as B', 'public perception'], ['regard', 'notice', 'view'], 'Risks are often perceived as greater than they really are.', 'Riskler çoğu zaman gerçekte olduğundan büyük algılanır.'),
    K('contradict', 'v', 'çelişmek, yalanlamak', [['contradiction', 'n', 'çelişki'], ['contradictory', 'adj', 'çelişkili']], ['contradict a claim', 'a contradiction in terms'], ['conflict with', 'refute', 'oppose'], 'The new data contradict earlier findings.', 'Yeni veriler önceki bulgularla çelişiyor.'),
    K('advocate', 'v/n', 'savunmak; savunucu', [['advocacy', 'n', 'savunuculuk']], ['advocate doing', 'an advocate of / for'], ['support', 'promote', 'champion'], 'Doctors advocate reducing salt in processed food.', 'Doktorlar işlenmiş gıdalarda tuzun azaltılmasını savunuyor.')
  ] },
  { ad: 'Nitelik ve derece', renk: '#E3A80F', kelimeler: [
    K('considerable', 'adj', 'hatırı sayılır, büyük', [['considerably', 'adv', 'oldukça, büyük ölçüde'], ['considerate', 'adj', 'düşünceli']], ['a considerable amount of', 'considerably more'], ['substantial', 'significant'], 'The project required a considerable amount of time and money.', 'Proje hatırı sayılır miktarda zaman ve para gerektirdi.'),
    K('inevitable', 'adj', 'kaçınılmaz', [['inevitably', 'adv', 'kaçınılmaz olarak'], ['inevitability', 'n', 'kaçınılmazlık']], ['it is inevitable that …'], ['unavoidable', 'certain'], 'Some job losses are inevitable as factories become automated.', 'Fabrikalar otomatikleştikçe bazı iş kayıpları kaçınılmaz.'),
    K('obscure', 'adj/v', 'belirsiz, az bilinen; gizlemek', [['obscurity', 'n', 'belirsizlik, bilinmezlik']], ['for obscure reasons', 'obscure the view'], ['unclear', 'vague', 'little-known'], 'The origins of the tradition remain obscure.', 'Geleneğin kökeni hâlâ belirsiz.'),
    K('crucial', 'adj', 'çok önemli, kritik', [['crucially', 'adv', 'en önemlisi']], ['crucial to / for', 'play a crucial role in'], ['vital', 'essential', 'critical'], 'Sleep plays a crucial role in learning.', 'Uyku öğrenmede kritik bir rol oynar.'),
    K('adequate', 'adj', 'yeterli', [['adequately', 'adv', 'yeterince'], ['inadequate', 'adj', 'yetersiz']], ['adequate for', 'adequate supply of'], ['sufficient', 'enough'], 'Many villages still lack an adequate supply of clean water.', 'Birçok köyde hâlâ yeterli temiz su yok.'),
    K('reluctant', 'adj', 'isteksiz', [['reluctance', 'n', 'isteksizlik'], ['reluctantly', 'adv', 'istemeye istemeye']], ['be reluctant to do'], ['unwilling', 'hesitant'], 'Many patients are reluctant to discuss their mental health.', 'Pek çok hasta ruh sağlığını konuşmaya isteksizdir.'),
    K('abundant', 'adj', 'bol', [['abundance', 'n', 'bolluk'], ['abound', 'v', 'bol olmak']], ['abundant in', 'in abundance'], ['plentiful', 'ample', 'rich'], 'The region is abundant in natural resources.', 'Bölge doğal kaynaklar bakımından zengindir.'),
    K('feasible', 'adj', 'uygulanabilir, yapılabilir', [['feasibility', 'n', 'fizibilite']], ['feasibility study', 'technically feasible'], ['practical', 'viable', 'possible'], 'Engineers doubt whether the plan is financially feasible.', 'Mühendisler planın mali açıdan uygulanabilir olup olmadığından kuşkulu.'),
    K('substantial', 'adj', 'önemli miktarda, esaslı', [['substantially', 'adv', 'büyük ölçüde'], ['substance', 'n', 'madde; öz']], ['a substantial increase / number'], ['considerable', 'large', 'significant'], 'There has been a substantial rise in online shopping.', 'Çevrim içi alışverişte önemli bir artış oldu.'),
    K('ambiguous', 'adj', 'belirsiz, iki anlamlı', [['ambiguity', 'n', 'belirsizlik']], ['ambiguous wording / results'], ['unclear', 'vague', 'equivocal'], 'The instructions were so ambiguous that nobody understood them.', 'Talimatlar o kadar belirsizdi ki kimse anlamadı.')
  ] }
];

/* phrasal verbs: [fiil, Türkçe, eşanlam, örnek EN, örnek TR] */
function P(pv, tr, es, en, trc) { return { pv: pv, tr: tr, es: es, en: en, trc: trc }; }
var PHRASAL = [
  P('carry out', 'yürütmek, gerçekleştirmek', 'conduct, perform', 'The tests were carried out in three different hospitals.', 'Testler üç farklı hastanede yürütüldü.'),
  P('account for', 'açıklamak; oluşturmak (oran)', 'explain; make up', 'Women account for nearly half of the workforce.', 'Kadınlar iş gücünün neredeyse yarısını oluşturuyor.'),
  P('bring about', 'neden olmak, yol açmak', 'cause, lead to', 'The internet brought about huge changes in education.', 'İnternet eğitimde büyük değişikliklere yol açtı.'),
  P('rule out', 'olasılık dışı bırakmak', 'exclude, eliminate', 'Doctors have ruled out a serious infection.', 'Doktorlar ciddi bir enfeksiyon olasılığını dışladı.'),
  P('figure out', 'çözmek, anlamak', 'work out, understand', 'It took us hours to figure out how the machine worked.', 'Makinenin nasıl çalıştığını çözmemiz saatler sürdü.'),
  P('come up with', '(fikir, çözüm) bulmak', 'devise, think of', 'The team came up with a cheaper design.', 'Ekip daha ucuz bir tasarım buldu.'),
  P('deal with', 'ilgilenmek, başa çıkmak', 'handle, cope with', 'The new department deals with customer complaints.', 'Yeni birim müşteri şikâyetleriyle ilgileniyor.'),
  P('point out', 'belirtmek, dikkat çekmek', 'indicate, note', 'The author points out that the data are incomplete.', 'Yazar verilerin eksik olduğuna dikkat çekiyor.'),
  P('set up', 'kurmak', 'establish, found', 'She set up her own company at the age of twenty-five.', 'Yirmi beş yaşında kendi şirketini kurdu.'),
  P('cut down on', 'azaltmak', 'reduce', 'Doctors advised him to cut down on sugar.', 'Doktorlar ona şekeri azaltmasını önerdi.'),
  P('give up', 'vazgeçmek, bırakmak', 'quit, abandon', 'He gave up smoking after his heart attack.', 'Kalp krizinden sonra sigarayı bıraktı.'),
  P('look into', 'araştırmak, incelemek', 'investigate, examine', 'The police are looking into the cause of the fire.', 'Polis yangının nedenini araştırıyor.'),
  P('make up', 'oluşturmak; uydurmak', 'constitute; invent', 'Water makes up about sixty percent of the human body.', 'Su insan vücudunun yaklaşık yüzde altmışını oluşturur.'),
  P('put off', 'ertelemek', 'postpone, delay', 'The meeting was put off until next week.', 'Toplantı gelecek haftaya ertelendi.'),
  P('run out of', '(bir şey) tükenmek', 'use up, exhaust', 'The hospital is running out of beds.', 'Hastanede yatak tükenmek üzere.'),
  P('take over', 'devralmak', 'assume control of', 'A larger firm took over the company last year.', 'Daha büyük bir firma şirketi geçen yıl devraldı.'),
  P('turn down', 'reddetmek', 'reject, refuse', 'She turned down the job offer because of the low salary.', 'Maaş düşük olduğu için iş teklifini reddetti.'),
  P('break down', 'bozulmak; ayrıştırmak', 'fail; decompose', 'Enzymes break down food into smaller molecules.', 'Enzimler besinleri daha küçük moleküllere ayrıştırır.'),
  P('call for', 'gerektirmek; çağrıda bulunmak', 'demand, require', 'The situation calls for urgent action.', 'Durum acil eylem gerektiriyor.'),
  P('keep up with', 'ayak uydurmak', 'keep pace with', 'Small shops struggle to keep up with online retailers.', 'Küçük dükkânlar çevrim içi satıcılara ayak uydurmakta zorlanıyor.'),
  P('put forward', 'ileri sürmek, önermek', 'propose, suggest', 'Several theories have been put forward to explain the event.', 'Olayı açıklamak için birkaç kuram ileri sürüldü.'),
  P('rely on', '-e güvenmek, dayanmak', 'depend on, count on', 'Many farmers rely on rainfall rather than irrigation.', 'Pek çok çiftçi sulamadan çok yağmura dayanır.'),
  P('result in', 'ile sonuçlanmak', 'lead to, cause', 'The error resulted in a two-day delay.', 'Hata iki günlük bir gecikmeyle sonuçlandı.'),
  P('cope with', 'başa çıkmak', 'deal with, manage', 'Students use different strategies to cope with exam stress.', 'Öğrenciler sınav stresiyle başa çıkmak için farklı yollar kullanır.'),
  P('phase out', 'aşamalı olarak kaldırmak', 'gradually eliminate', 'The country plans to phase out coal power by 2035.', 'Ülke kömürden elektrik üretimini 2035\'e kadar aşamalı olarak bırakmayı planlıyor.'),
  P('wipe out', 'yok etmek, silip süpürmek', 'destroy, eradicate', 'The disease wiped out most of the island\'s birds.', 'Hastalık adadaki kuşların çoğunu yok etti.'),
  P('back up', 'desteklemek; yedeklemek', 'support; copy', 'Her claims are backed up by solid evidence.', 'İddiaları sağlam kanıtlarla destekleniyor.'),
  P('draw on', '-den yararlanmak', 'make use of, utilise', 'The novel draws on the author\'s childhood memories.', 'Roman yazarın çocukluk anılarından yararlanıyor.'),
  P('set off', 'yola çıkmak; tetiklemek', 'depart; trigger', 'The smoke set off the fire alarm.', 'Duman yangın alarmını tetikledi.'),
  P('lay off', 'işten çıkarmak', 'dismiss, make redundant', 'The factory laid off two hundred workers.', 'Fabrika iki yüz işçiyi işten çıkardı.')
];

/* dil bilgisi haritası: konu → kurallar [başlık, açıklama, örnek] + 3 soru */
function G(id, ad, ozet, kurallar, sorular) { return { id: id, ad: ad, ozet: ozet, kurallar: kurallar, sorular: sorular }; }
var DILBILGISI = [
  G('zaman', 'Zamanlar ve zaman uyumu', 'YDS\'de zaman sorusu çoğu zaman bir zaman ifadesiyle çözülür: önce cümledeki ipucunu bul (since, by the time, over the past…).', [
    ['since / for / over the past', 'Geçmişte başlayıp bugüne uzanan süre → present perfect (has/have V3).', 'Prices have risen over the past year.'],
    ['by the time + geçmiş', 'Ana cümlede o andan önce bitmiş eylem → past perfect (had V3).', 'By the time we arrived, the film had started.'],
    ['by the time + şimdiki', 'Ana cümlede gelecekte tamamlanmış olacak eylem → future perfect (will have V3).', 'By the time you read this, I will have left.'],
    ['when / while', 'Uzun eylem (was/were -ing) kısa bir eylemle (geçmiş zaman) kesilir.', 'I was reading when the lights went out.']
  ], [
    S('dilbilgisi', 'Over the past thirty years, the number of people living alone ---- dramatically.', ['rose', 'has risen', 'had risen', 'is rising', 'will rise'], 'B', '"Over the past thirty years" bugüne uzanan süre: present perfect.'),
    S('dilbilgisi', 'By the time the firefighters arrived, the building ---- to the ground.', ['burns', 'has burnt', 'had burnt', 'is burning', 'will burn'], 'C', 'Geçmişteki bir andan (arrived) önce tamamlanan eylem: past perfect.'),
    S('dilbilgisi', 'By the end of next year, the company ---- its new headquarters.', ['completed', 'has completed', 'had completed', 'will have completed', 'was completing'], 'D', '"By the end of next year" gelecekte bir noktaya kadar tamamlanma: future perfect.')
  ]),
  G('zitlik', 'Zıtlık bağlaçları', 'Zıtlık bağlacını seçmeden önce boşluktan sonraki yapıya bak: cümle mi (özne + fiil), isim mi?', [
    ['although / even though / though', '+ cümle (özne + fiil). Beklenmeyen sonuç.', 'Although it rained, the match continued.'],
    ['despite / in spite of', '+ isim ya da -ing. "Despite of" diye bir yapı YOKTUR.', 'Despite the rain, the match continued.'],
    ['however / nevertheless', 'İki ayrı cümleyi bağlar; noktalı virgül ya da nokta + virgül ile kullanılır.', 'It rained; however, the match continued.'],
    ['whereas / while', 'İki şeyi karşılaştırır (A böyle, B şöyle).', 'Cats are independent, whereas dogs need attention.']
  ], [
    S('dilbilgisi', '---- its small size, the device can store thousands of books.', ['Although', 'Despite', 'However', 'Whereas', 'Even though'], 'B', 'Ardından isim öbeği (its small size) gelir: despite.'),
    S('dilbilgisi', 'Some students prefer studying in groups, ---- others learn better alone.', ['whereas', 'despite', 'because', 'so that', 'in spite of'], 'A', 'İki grubu karşılaştırma: whereas.'),
    S('dilbilgisi', 'The treatment was expensive; ----, most patients found it worth the cost.', ['although', 'because', 'whereas', 'despite', 'nevertheless'], 'E', 'Noktalı virgülden sonra iki cümleyi bağlayan zıtlık zarfı: nevertheless.')
  ]),
  G('sebep', 'Sebep, sonuç ve amaç', 'Önce iki cümle arasındaki ilişkiyi Türkçe kur: "çünkü" mü, "bu yüzden" mi, "-sın diye" mi?', [
    ['because / since / as', '+ cümle: sebep.', 'Since the road was closed, we took a detour.'],
    ['because of / due to / owing to', '+ isim: sebep.', 'The flight was delayed due to fog.'],
    ['so that / in order to', 'Amaç: so that + cümle (genelde can/could/will/would), in order to + fiil.', 'She saved money so that she could travel.'],
    ['so … that / such … that', 'Sonuç: so + sıfat/zarf, such + (a) sıfat + isim.', 'It was such a long film that we fell asleep.']
  ], [
    S('dilbilgisi', 'The match was cancelled ---- the heavy snow.', ['because', 'since', 'so that', 'owing to', 'therefore'], 'D', 'Ardından isim (the heavy snow): owing to.'),
    S('dilbilgisi', 'He spoke slowly ---- everyone in the room could understand him.', ['so that', 'such that', 'because of', 'although', 'in order to'], 'A', 'Amaç + cümle (özne + could): so that.'),
    S('dilbilgisi', 'It was ---- difficult exam that only a few students passed.', ['so', 'too', 'such a', 'very', 'so much'], 'C', 'sıfat + tekil isim önünde: such a + difficult exam + that.')
  ]),
  G('kosul', 'Koşul cümleleri', 'Koşul türünü zamanla eşleştir: gerçek gelecek, bugünün hayali, geçmişin pişmanlığı.', [
    ['1. tip', 'If + şimdiki zaman → will + V1 (gerçek olasılık).', 'If it rains, we will stay home.'],
    ['2. tip', 'If + geçmiş zaman (be → were) → would + V1 (bugün için hayal).', 'If I were rich, I would travel more.'],
    ['3. tip', 'If + had V3 → would have V3 (geçmiş için hayal).', 'If you had called, I would have come.'],
    ['unless / provided that / devrik', 'unless = if … not; provided (that) = şartıyla; devrik: Had I known = If I had known; Were I = If I were; Should you = If you should.', 'Had I known, I would have helped.']
  ], [
    S('dilbilgisi', 'If you heat ice, it ----.', ['melts', 'would melt', 'had melted', 'would have melted', 'melted'], 'A', 'Bilimsel gerçek, sıfırıncı tip: If + şimdiki → şimdiki.'),
    S('dilbilgisi', '---- I known about the traffic, I would have left earlier.', ['If', 'Were', 'Had', 'Should', 'Unless'], 'C', 'Üçüncü tipin devrik biçimi: Had I known = If I had known.'),
    S('dilbilgisi', 'You can borrow my car ---- you return it by Sunday.', ['unless', 'provided that', 'even if', 'whereas', 'in case of'], 'B', 'Şart: pazara kadar getirmen şartıyla, provided that.')
  ]),
  G('relative', 'Sıfat cümlecikleri', 'Boşluğun ardına bak: fiil mi geliyor (who/which özne), özne mi geliyor (which/whom nesne), isim mi geliyor (whose)?', [
    ['who / which / that', 'Kişi için who, nesne/hayvan için which; virgülsüz cümlelerde that de olur.', 'The scientist who discovered it won a prize.'],
    ['whose', 'İyelik: whose + isim.', 'The author whose book won the prize is Turkish.'],
    ['where / when', 'Yer ve zaman: where = in which, when = at/on which.', 'This is the town where I was born.'],
    ['virgül ve that', 'Virgüllü (ek bilgi veren) cümlecikte that KULLANILMAZ; edattan sonra da that gelmez (in which, not in that).', 'Ankara, which is the capital, is in central Anatolia.']
  ], [
    S('dilbilgisi', 'The village ---- my grandmother grew up has changed completely.', ['which', 'where', 'whose', 'who', 'what'], 'B', 'Ardından tam cümle (my grandmother grew up) ve yer bildiren isim: where.'),
    S('dilbilgisi', 'Marie Curie, ---- research on radioactivity changed physics, won two Nobel Prizes.', ['who', 'that', 'which', 'whose', 'whom'], 'D', 'research Curie\'ye ait: whose + isim.'),
    S('dilbilgisi', 'The Amazon, ---- flows through several countries, is home to thousands of species.', ['that', 'which', 'where', 'whose', 'what'], 'B', 'Virgüllü cümlecikte that olmaz; nehir (nesne) + ardından fiil: which.')
  ]),
  G('passive', 'Edilgen yapı', 'Özne eylemi kendisi mi yapıyor? Yapamıyorsa (köprü kendini inşa etmez) edilgen: be + V3.', [
    ['be + V3', 'Zamanı "be" taşır: is built, was built, has been built, will be built.', 'The bridge was built in 1973.'],
    ['modal + be + V3', 'can/must/should be done; geçmiş için should have been done.', 'The results must be checked again.'],
    ['it is said that / is said to', 'Söylenti/genel kanı: It is believed that … = X is believed to …', 'He is said to be the richest man in town.'],
    ['have something done', 'İşi başkasına yaptırmak.', 'I had my car repaired yesterday.']
  ], [
    S('dilbilgisi', 'The new hospital ---- next year.', ['opens', 'will be opened', 'has opened', 'is opening', 'had been opened'], 'B', 'Hastane kendini açmaz ve "next year" gelecek: will be opened.'),
    S('dilbilgisi', 'The ancient manuscripts are believed ---- in the thirteenth century.', ['to write', 'writing', 'to have been written', 'to be writing', 'having written'], 'C', 'Geçmişteki edilgen eylem + "be believed to": to have been written.'),
    S('dilbilgisi', 'These documents should ---- before the meeting tomorrow.', ['sign', 'be signed', 'signed', 'have signed', 'signing'], 'B', 'modal + be + V3: should be signed.')
  ]),
  G('karsilastirma', 'Karşılaştırma', 'Sıfatı ve ardından geleni oku: than mı, as mı, of/in mi?', [
    ['-er / more … than', 'İki şeyi karşılaştırma.', 'Trains are cheaper than planes.'],
    ['as … as / not as … as', 'Eşitlik ya da eşitsizlik.', 'This city is not as crowded as Istanbul.'],
    ['the -est / the most … (in/of)', 'Üçten fazla içinde en.', 'It is the oldest building in the city.'],
    ['the more …, the more …', 'Paralel artış; iki yarıda da the.', 'The harder you study, the better you do.'],
    ['much / far / by far', 'Karşılaştırmayı güçlendirir: much better, by far the best.', 'This is by far the best option.']
  ], [
    S('dilbilgisi', 'Mount Everest is ---- mountain in the world.', ['higher', 'the highest', 'as high as', 'more high', 'highest than'], 'B', '"in the world" üstünlük derecesi ister: the highest.'),
    S('dilbilgisi', 'The new model uses ---- less energy than the old one.', ['very', 'much', 'so', 'more', 'too'], 'B', 'Karşılaştırmayı güçlendiren much (very karşılaştırma sıfatıyla kullanılmaz).'),
    S('dilbilgisi', 'The longer you wait, ---- it will be to find a ticket.', ['the hardest', 'harder', 'hard', 'the harder', 'more hard'], 'D', '"The longer …, the harder …" paralel kalıp.')
  ]),
  G('devrik', 'Devrik yapı', 'Olumsuz ya da kısıtlayıcı bir zarf cümle başına gelirse soru sırası gelir: yardımcı fiil + özne + fiil.', [
    ['Not only … but also', 'Not only did he win, but he also broke the record.', 'Not only is it cheap, but it is also fast.'],
    ['Hardly / Scarcely … when; No sooner … than', '…r …mez. Past perfect ile kullanılır.', 'No sooner had I sat down than the phone rang.'],
    ['Not until / Only after / Only when', 'Devrik ana cümle: Only after the test did we know.', 'Not until midnight did they finish.'],
    ['Never / Rarely / Seldom', 'Never have I seen such a view.', 'Rarely do we see snow here.']
  ], [
    S('dilbilgisi', 'Never ---- such a beautiful sunset.', ['I have seen', 'have I seen', 'I saw', 'did I saw', 'seen I have'], 'B', 'Never başta: yardımcı fiil + özne → have I seen.'),
    S('dilbilgisi', 'No sooner had the plane landed ---- the passengers stood up.', ['when', 'that', 'than', 'then', 'as'], 'C', '"No sooner … than" kalıbı.'),
    S('dilbilgisi', 'Only after the results were published ---- the importance of the discovery.', ['scientists realised', 'did scientists realise', 'scientists did realise', 'had realised scientists', 'realised scientists'], 'B', '"Only after …" sonrası ana cümle devrik: did scientists realise.')
  ])
];

module.exports = { desteler: DESTE, phrasal: PHRASAL, dilbilgisi: DILBILGISI };
