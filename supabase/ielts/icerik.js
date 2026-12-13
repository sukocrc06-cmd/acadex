/* ==========================================================================
   ACADEX · IELTS içerik kaynağı (supabase/ielts/icerik.js), 12.12.2026
   YAYINA GİRMEZ: tools/ielts-veri.js bunu supabase/migrations/20261212b_ielts_icerik_veri.sql'e
   çevirir; panel içeriği yalnız veritabanından, IELTS paketi olan hesaba gelir.
   İÇERİK ÖZGÜNDÜR. Cambridge IELTS, Makkar, IELTSMaterial vb. kitaplar yalnız ŞABLON olarak
   kullanıldı (soru tipleri, bölüm düzeni, süreler, puanlama kuralları); metin, soru, grafik
   verisi ve model cevap kopyalanmadı. Grafik verileri kurgusaldır.
   Biçim:
     reading  veri.metinler[].gruplar[]: tfng | ynng | bosluk | paragraf | coklu | mcq | kutu
              anahtar.cevap[no] = [kabul edilen...]  (coklu: { set, nolar })
              anahtar.kanit[no] = { m: metin no, s: metindeki birebir parça }
              anahtar.aciklama[no] = Türkçe kısa gerekçe
     task1    veri: tur, soru, grafik, ozellikler[], overview[], model[[{c, v}]], dil[]
   ========================================================================== */
'use strict';

/* ------------------------------------------------------------------ READING */
const P1 = [
  'For most of the twentieth century, keeping bees was considered a rural pastime, something practised by farmers and retired enthusiasts with large gardens. Over the past two decades, however, hives have appeared in some unlikely places: on the roofs of office blocks, beside railway lines and even on the terraces of luxury hotels. In several large European cities, local associations report that the number of registered hives has more than doubled during this period, and similar growth has been described in North America and East Asia.',
  'Explanations for this boom vary. Some new beekeepers are motivated by concern about the decline in pollinating insects, a subject that has received considerable media attention. Others are attracted by the honey itself: city honey often has a complex flavour, because urban bees forage on a wide variety of plants, from street trees to window boxes. A smaller group simply see beekeeping as a way to reconnect with nature without leaving the city.',
  'Surprisingly, cities can be good places for bees. Agricultural landscapes are frequently dominated by a single crop, which flowers for a few weeks and then provides nothing. Urban areas, by contrast, contain parks, private gardens and roadside verges planted with species that bloom at different times of year. Cities are also slightly warmer than the surrounding countryside, which allows colonies to start foraging earlier in spring. In addition, gardeners in towns tend to use fewer chemical pesticides than commercial farmers, although this varies considerably from place to place.',
  'Nevertheless, some ecologists have begun to question whether the trend is entirely positive. Honeybees are just one of many pollinating insects, and in most regions they are not the ones under the greatest threat. Wild bees, many of which live alone rather than in colonies, compete with honeybees for the same nectar and pollen. Where hives are densely concentrated, there may simply not be enough flowers to go round. A survey carried out in one European capital found that the number of hives had risen so quickly that the supply of flowers per colony had fallen to a level the researchers described as worrying.',
  'Disease is a further concern. Inexperienced keepers may fail to notice the early signs of infection, and because colonies in a city are often close together, problems can spread rapidly from one hive to the next. Some beekeeping associations now require new members to complete a training course before they are allowed to keep a hive, and several offer mentoring schemes in which an experienced keeper visits the newcomer\'s colony regularly during the first season.',
  'Supporters of urban beekeeping argue that the answer is not fewer hives but more flowers. They point to projects in which companies that host rooftop hives also pay for wildflower meadows to be planted in nearby parks, or convert unused land into community gardens. In this way, the businesses benefit from positive publicity, while the entire insect population, not only honeybees, gains new sources of food.',
  'For individuals considering taking up the hobby, the advice from experts is consistent: start by learning, not by buying equipment. Joining a local association, attending an introductory course and spending a season helping an established keeper will reveal whether the commitment involved is realistic. A healthy colony needs to be inspected roughly once a week during the warmer months, and harvesting honey is heavy, sticky work. As one experienced keeper put it, "The bees will be perfectly happy without you. The question is whether you will be happy with them."'
];

const P2 = [
  'For more than two thousand years, people have built towers to warn sailors of danger and guide them safely into harbour. The most famous early example was the Pharos of Alexandria in Egypt, completed in the third century BCE and counted among the Seven Wonders of the Ancient World. Accounts written centuries later describe a fire burning at its summit that could be seen far out at sea, although historians disagree about how bright it really was and how far its light actually reached.',
  'For most of their history, lighthouses depended on open flames. Wood and coal fires were followed by candles and then by oil lamps, but all of these sources shared the same weakness: most of the light they produced spread in every direction, including upwards into the sky and downwards onto the rocks, where it was of no use to anyone. Burning large quantities of fuel to produce a relatively weak beam was expensive, and keeping the flame alight in strong winds was a constant struggle.',
  'The decisive breakthrough came in the 1820s, when the French physicist Augustin-Jean Fresnel designed a new kind of lens. Instead of a single thick piece of glass, his lens was made of many rings of glass prisms, which bent the light from a single lamp into a narrow, powerful beam. Because it was relatively thin, the lens was lighter and cheaper to produce than a conventional lens of the same size, and it wasted far less light. Within a few decades, such lenses had been installed in lighthouses around the world, and the distance at which a light could be seen increased dramatically.',
  'As lights became brighter, a new problem emerged: on a busy coastline, a sailor might see several lights at once and be unable to tell which was which. The solution was to give each lighthouse its own signature. Some lights flashed at fixed intervals, others were hidden and revealed in a regular rhythm, and some used coloured glass. Printed lists allowed captains to identify a lighthouse simply by counting the seconds between flashes, and thus to work out their position even on a dark night.',
  'Keeping these lights working required a dedicated workforce. Lighthouse keepers trimmed wicks, polished lenses, wound the clockwork mechanisms that rotated the light, and recorded the weather. On remote rocks, keepers might spend weeks at a time without seeing anyone except their colleagues, and storms could delay the boats that brought supplies. Many keepers took pride in never allowing the light to fail, but the isolation took its toll, and records from the period mention keepers who suffered from loneliness and depression.',
  'During the twentieth century, electric lamps gradually replaced oil, and later developments made it possible to switch lights on and off automatically and to monitor them from a distance. One by one, keepers were withdrawn as lighthouses became fully automated. The spread of satellite navigation has since reduced the importance of lighthouses still further, since most modern ships can determine their position precisely without looking at the coast at all.',
  'Yet lighthouses have not disappeared. Shipping authorities point out that electronic systems can fail, and that small boats in particular may not carry sophisticated equipment, so lights remain an important backup. At the same time, many of the buildings themselves have found new purposes. Some have become museums that tell the story of the keepers, while others now offer accommodation to tourists willing to pay for a night in an unusual location. In several countries, volunteer groups have formed to preserve towers that would otherwise fall into disrepair.'
];

const P3 = [
  'Ask a group of adults whether time seems to pass more quickly as they get older and almost all of them will say yes. Childhood summers felt endless; adult years seem to slip away. This impression is so widespread that it is often treated as a fact about time itself. It is not, of course: a clock measures an hour in exactly the same way whether we are eight or eighty. What changes is our perception, and psychologists have spent more than a century trying to understand why that perception is so unreliable.',
  'One influential explanation focuses on proportion. To a five-year-old, a year represents a fifth of everything they have experienced; to a fifty-year-old, it is a fiftieth. On this view, each year inevitably feels shorter than the last. The idea is appealing in its simplicity, but I find it unconvincing as a complete account. It predicts that the change should be smooth and continuous, whereas many people report that particular periods of adult life, such as a year spent travelling, felt remarkably long.',
  'A more persuasive explanation, in my view, concerns memory. When we look back on a period, we judge its length partly by how many distinct memories we can retrieve from it. Novel experiences are recorded in rich detail, while routine ones tend to blur together. Childhood is full of firsts: the first day at school, the first time in the sea, the first close friendship. Adult life, by contrast, often settles into repetitive patterns, and weeks that resemble one another leave few separate traces. When we try to recall them, there is little to find, and so they seem to have passed in a flash.',
  'This also helps to explain a curious paradox. A holiday packed with new sights may seem to fly by while we are living it, yet in retrospect it feels long. Conversely, an afternoon spent waiting in a hospital corridor drags unbearably at the time but leaves almost no impression afterwards. Researchers sometimes distinguish between prospective timing, our sense of duration while an event is happening, and retrospective timing, our judgement when we look back. The two can differ dramatically, and much everyday confusion about time arises from mixing them up.',
  'Attention plays a central role in prospective timing. When we are absorbed in a task, we pay little attention to the passing of time, and so we tend to underestimate how long it has taken. When we are bored or anxious, we check the clock repeatedly, and every minute seems to stretch. Emotion matters too. Experiments in which people are shown frightening images suggest that brief moments of fear are judged to last longer than neutral moments of the same length, perhaps because a state of high alert makes the brain record more information per second.',
  'If memory is the key, then the common complaint that life speeds up with age is not inevitable. We cannot make ourselves young again, but we can introduce more novelty into our routines: taking a different route to work, learning a skill, visiting unfamiliar places. Some writers have gone further and suggested that keeping a daily diary lengthens the remembered past by giving each day a distinct identity. I have some sympathy with this idea, although I suspect its effect is modest; a diary records experiences but cannot create them.',
  'It is worth adding a note of caution. Much of the research in this field relies on asking people to estimate durations, and such estimates are notoriously influenced by the way questions are phrased. Studies also tend to involve small numbers of university students, who may not be representative of the wider population. None of this means the findings are worthless, but it does mean that confident claims about the science of time deserve to be treated with some scepticism.',
  'What seems clear is that our sense of time is not a passive record of the clock but something the mind actively constructs. That is a slightly unsettling thought, but also a hopeful one. If the length of our years depends partly on how we fill them, then the feeling that time is running away from us is, at least in part, within our power to change.'
];

const TFNG = 'Do the following statements agree with the information given in Reading Passage 1? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, NOT GIVEN if there is no information on this.';

const READING_1 = {
  id: 'reading-1', bolum: 'reading', baslik: 'Academic Reading · Deneme 1', sira: 1,
  veri: {
    sure: 60, soru: 40,
    metinler: [
      { no: 1, baslik: 'Bees on the rooftops', sure: 20, harfli: false, paragraflar: P1, ilk: 1, son: 13,
        gruplar: [
          { tip: 'tfng', ilk: 1, son: 7, yonerge: TFNG, maddeler: [
            { no: 1, m: 'Beekeeping in cities has become more common over the last twenty years.' },
            { no: 2, m: 'Many urban beekeepers sell their honey at local markets.' },
            { no: 3, m: 'Honey produced in cities tends to have a simpler taste than honey from the countryside.' },
            { no: 4, m: 'Bees in cities may begin collecting food earlier in the year than bees in rural areas.' },
            { no: 5, m: 'Gardeners in urban areas never use chemical pesticides.' },
            { no: 6, m: 'Honeybees are the most endangered type of pollinating insect in most regions.' },
            { no: 7, m: 'The survey in the European capital was repeated the following year.' }
          ] },
          { tip: 'bosluk', ilk: 8, son: 13, sinir: 1, bicim: 'not', yonerge: 'Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.',
            baslik: 'Urban beekeeping: concerns and responses', satirlar: [
              'Many wild bees live {8} rather than in colonies.',
              'In some cities there are not enough {9} for all the colonies.',
              'Infections can {10} quickly between hives that are close together.',
              'Some associations insist that beginners complete a training {11} first.',
              'Companies that host hives may pay for wildflower {12} in local parks.',
              'In warm months, a colony should be inspected about once a {13}.'
            ] }
        ] },
      { no: 2, baslik: 'The long life of the lighthouse', alt: 'How a two-thousand-year-old technology adapted to the age of satellites', sure: 20, harfli: true, paragraflar: P2, ilk: 14, son: 26,
        gruplar: [
          { tip: 'paragraf', ilk: 14, son: 19, harfler: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], yonerge: 'Reading Passage 2 has seven paragraphs, A–G. Which paragraph contains the following information? NB You may use any letter more than once.', maddeler: [
            { no: 14, m: 'a reason why early sources of light were inefficient' },
            { no: 15, m: 'a description of how sailors could tell one lighthouse from another' },
            { no: 16, m: 'a reference to the psychological effects of working in a lighthouse' },
            { no: 17, m: 'an explanation of why lighthouses are still useful today' },
            { no: 18, m: 'a mention of uncertainty about the performance of an early lighthouse' },
            { no: 19, m: 'a reference to the cost of manufacturing an improved piece of equipment' }
          ] },
          { tip: 'coklu', nolar: [20, 21], sayi: 2, yonerge: 'Choose TWO letters, A–E.', soru: 'Which TWO advantages of the new lens are mentioned in the passage?', secenekler: [
            ['A', 'It could be used with any type of fuel.'],
            ['B', 'It weighed less than a traditional lens of a similar size.'],
            ['C', 'It allowed lights to be seen from a greater distance.'],
            ['D', 'It removed the need for lighthouse keepers.'],
            ['E', 'It changed the colour of the light automatically.']
          ] },
          { tip: 'coklu', nolar: [22, 23], sayi: 2, yonerge: 'Choose TWO letters, A–E.', soru: 'Which TWO new uses for lighthouse buildings does the writer mention?', secenekler: [
            ['A', 'as research stations for scientists'],
            ['B', 'as places where visitors can stay overnight'],
            ['C', 'as homes for retired keepers'],
            ['D', 'as centres for training sailors'],
            ['E', 'as places that inform people about the keepers\' history']
          ] },
          { tip: 'bosluk', ilk: 24, son: 26, sinir: 1, bicim: 'ozet', yonerge: 'Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.',
            baslik: 'Lighthouses in the modern age', satirlar: [
              'In the twentieth century, oil lamps were replaced by {24} ones, and lighthouses eventually became fully {25}, so keepers were no longer needed. Although {26} navigation now allows ships to fix their position without seeing land, lights are still kept as a backup.'
            ] }
        ] },
      { no: 3, baslik: 'The elastic hour', alt: 'Why time seems to speed up, and what we can do about it', sure: 20, harfli: false, paragraflar: P3, ilk: 27, son: 40,
        gruplar: [
          { tip: 'mcq', ilk: 27, son: 30, yonerge: 'Choose the correct letter, A, B, C or D.', maddeler: [
            { no: 27, soru: 'In the first paragraph, the writer points out that', secenekler: [['A', 'most adults misremember their childhood.'], ['B', 'the feeling that time speeds up is not a feature of time itself.'], ['C', 'clocks are less reliable than people think.'], ['D', 'psychologists have recently solved the problem of time perception.']] },
            { no: 28, soru: 'What is the writer\'s opinion of the proportion explanation?', secenekler: [['A', 'It is too complicated to test.'], ['B', 'It is supported by most researchers.'], ['C', 'It fails to account for some people\'s experiences.'], ['D', 'It applies only to young children.']] },
            { no: 29, soru: 'According to the writer, why do routine weeks seem short when we look back?', secenekler: [['A', 'People deliberately forget them.'], ['B', 'They contain few distinctive memories.'], ['C', 'They are usually busier than other weeks.'], ['D', 'People spend them thinking about the future.']] },
            { no: 30, soru: 'What is the writer\'s attitude to the idea of keeping a diary?', secenekler: [['A', 'It is the most effective way to change our sense of time.'], ['B', 'It has no effect at all.'], ['C', 'It may help, but only to a limited extent.'], ['D', 'It is only useful for professional writers.']] }
          ] },
          { tip: 'kutu', ilk: 31, son: 36, yonerge: 'Complete the summary using the list of words, A–J, below.', baslik: 'Two kinds of timing',
            metin: 'Researchers distinguish between our sense of duration during an event and our judgement of it {31}. While an event is happening, our estimate depends largely on {32}: when we are deeply {33} in an activity, we tend to underestimate its length. Strong {34} can have the opposite effect, possibly because the brain stores more {35} when it is on alert. Much confusion arises because people do not keep these two kinds of judgement {36}.',
            kutu: [['A', 'routine'], ['B', 'separate'], ['C', 'emotion'], ['D', 'afterwards'], ['E', 'clock'], ['F', 'involved'], ['G', 'information'], ['H', 'quickly'], ['I', 'attention'], ['J', 'memory']] },
          { tip: 'ynng', ilk: 37, son: 40, yonerge: 'Do the following statements agree with the claims of the writer in Reading Passage 3? Write YES if the statement agrees with the claims of the writer, NO if the statement contradicts the claims of the writer, NOT GIVEN if it is impossible to say what the writer thinks about this.', maddeler: [
            { no: 37, m: 'New experiences are remembered in more detail than familiar ones.' },
            { no: 38, m: 'People generally enjoy holidays more than they expect to.' },
            { no: 39, m: 'Studies of time perception have usually included a wide range of age groups.' },
            { no: 40, m: 'It is possible for people to influence how long their lives seem to them.' }
          ] }
        ] }
    ]
  },
  anahtar: {
    cevap: {
      1: ['TRUE'], 2: ['NOT GIVEN'], 3: ['FALSE'], 4: ['TRUE'], 5: ['FALSE'], 6: ['FALSE'], 7: ['NOT GIVEN'],
      8: ['alone'], 9: ['flowers'], 10: ['spread'], 11: ['course'], 12: ['meadows'], 13: ['week'],
      14: ['B'], 15: ['D'], 16: ['E'], 17: ['G'], 18: ['A'], 19: ['C'],
      20: { set: ['B', 'C'], nolar: [20, 21] }, 21: { set: ['B', 'C'], nolar: [20, 21] },
      22: { set: ['B', 'E'], nolar: [22, 23] }, 23: { set: ['B', 'E'], nolar: [22, 23] },
      24: ['electric'], 25: ['automated'], 26: ['satellite'],
      27: ['B'], 28: ['C'], 29: ['B'], 30: ['C'],
      31: ['D'], 32: ['I'], 33: ['F'], 34: ['C'], 35: ['G'], 36: ['B'],
      37: ['YES'], 38: ['NOT GIVEN'], 39: ['NO'], 40: ['YES']
    },
    kanit: {
      1: { m: 1, s: 'Over the past two decades, however, hives have appeared in some unlikely places' },
      2: { m: 1, s: 'Others are attracted by the honey itself' },
      3: { m: 1, s: 'city honey often has a complex flavour' },
      4: { m: 1, s: 'which allows colonies to start foraging earlier in spring' },
      5: { m: 1, s: 'gardeners in towns tend to use fewer chemical pesticides than commercial farmers, although this varies considerably from place to place' },
      6: { m: 1, s: 'in most regions they are not the ones under the greatest threat' },
      7: { m: 1, s: 'A survey carried out in one European capital found' },
      8: { m: 1, s: 'many of which live alone rather than in colonies' },
      9: { m: 1, s: 'there may simply not be enough flowers to go round' },
      10: { m: 1, s: 'problems can spread rapidly from one hive to the next' },
      11: { m: 1, s: 'require new members to complete a training course' },
      12: { m: 1, s: 'pay for wildflower meadows to be planted in nearby parks' },
      13: { m: 1, s: 'inspected roughly once a week during the warmer months' },
      14: { m: 2, s: 'most of the light they produced spread in every direction' },
      15: { m: 2, s: 'Printed lists allowed captains to identify a lighthouse simply by counting the seconds between flashes' },
      16: { m: 2, s: 'records from the period mention keepers who suffered from loneliness and depression' },
      17: { m: 2, s: 'so lights remain an important backup' },
      18: { m: 2, s: 'historians disagree about how bright it really was and how far its light actually reached' },
      19: { m: 2, s: 'the lens was lighter and cheaper to produce than a conventional lens of the same size' },
      20: { m: 2, s: 'the lens was lighter and cheaper to produce than a conventional lens of the same size' },
      21: { m: 2, s: 'the distance at which a light could be seen increased dramatically' },
      22: { m: 2, s: 'others now offer accommodation to tourists willing to pay for a night in an unusual location' },
      23: { m: 2, s: 'Some have become museums that tell the story of the keepers' },
      24: { m: 2, s: 'electric lamps gradually replaced oil' },
      25: { m: 2, s: 'lighthouses became fully automated' },
      26: { m: 2, s: 'The spread of satellite navigation has since reduced the importance of lighthouses' },
      27: { m: 3, s: 'It is not, of course: a clock measures an hour in exactly the same way whether we are eight or eighty.' },
      28: { m: 3, s: 'whereas many people report that particular periods of adult life, such as a year spent travelling, felt remarkably long' },
      29: { m: 3, s: 'weeks that resemble one another leave few separate traces' },
      30: { m: 3, s: 'I have some sympathy with this idea, although I suspect its effect is modest' },
      31: { m: 3, s: 'retrospective timing, our judgement when we look back' },
      32: { m: 3, s: 'Attention plays a central role in prospective timing.' },
      33: { m: 3, s: 'When we are absorbed in a task' },
      34: { m: 3, s: 'brief moments of fear are judged to last longer than neutral moments of the same length' },
      35: { m: 3, s: 'makes the brain record more information per second' },
      36: { m: 3, s: 'much everyday confusion about time arises from mixing them up' },
      37: { m: 3, s: 'Novel experiences are recorded in rich detail, while routine ones tend to blur together.' },
      38: { m: 3, s: 'A holiday packed with new sights may seem to fly by while we are living it' },
      39: { m: 3, s: 'Studies also tend to involve small numbers of university students' },
      40: { m: 3, s: 'within our power to change' }
    },
    aciklama: {
      1: '"Over the past two decades" = son yirmi yıl; kovanların şehirde yaygınlaştığı açıkça yazıyor.',
      2: 'Metin balın lezzetinden söz ediyor ama balın satılıp satılmadığına dair hiçbir bilgi yok. Konu geçiyor diye TRUE seçme: bilgi yok = NOT GIVEN.',
      3: 'Metin "complex flavour" (karmaşık tat) diyor; ifade "simpler" (daha basit) diyerek tersini söylüyor.',
      4: 'Şehir daha sıcak olduğu için koloniler ilkbaharda daha erken yiyecek toplamaya başlıyor.',
      5: '"Tend to use fewer" ve "this varies" kesin değil; "never" (asla) metinle çelişiyor. Mutlak kelimelere dikkat: never, always, all.',
      6: 'Metin bal arılarının çoğu bölgede en çok tehdit altındaki tür OLMADIĞINI söylüyor.',
      7: 'Anketten bahsediliyor ama tekrarlandığına dair bilgi yok.',
      8: '"live alone rather than in colonies": boşluktan sonra gelen "rather than" ipucu.',
      9: '"not enough flowers to go round": tek kelime, metinden birebir.',
      10: '"problems can spread rapidly": boşluk fiil istiyor; "quickly" = "rapidly" eşanlamlısı.',
      11: '"complete a training course": "training" not cümlesinde zaten var, eksik olan "course".',
      12: '"wildflower meadows": "wildflower" verilmiş, boşluğa "meadows".',
      13: '"once a week": "about" = "roughly" eşanlamlısı. Kelime sınırı tek kelime.',
      14: 'B paragrafı: ışığın her yöne dağılması, eski ışık kaynaklarının verimsizliğinin nedeni.',
      15: 'D paragrafı: her fenerin kendine özgü yanıp sönme düzeni ve flaş arası saniyeyi saymak.',
      16: 'E paragrafı: yalnızlık ve depresyon, yani psikolojik etkiler.',
      17: 'G paragrafı: elektronik sistemler arızalanabilir; fenerler yedek olarak hâlâ önemli.',
      18: 'A paragrafı: tarihçiler Pharos\'un ne kadar parlak olduğu konusunda anlaşamıyor = belirsizlik.',
      19: 'C paragrafı: yeni mercek "cheaper to produce" = üretim maliyeti.',
      20: 'Geleneksel mercekten hafif (lighter) olduğu C paragrafında yazıyor.',
      21: 'Işığın görülebildiği mesafe "increased dramatically" = daha uzaktan görülme.',
      22: '"accommodation to tourists ... a night": ziyaretçilerin gece kalabildiği yer.',
      23: '"museums that tell the story of the keepers": bekçilerin tarihini anlatan yer.',
      24: '"electric lamps gradually replaced oil": özet "ones" diyor, boşluğa sıfat "electric".',
      25: '"became fully automated": özette "fully" var, eksik kelime "automated".',
      26: '"satellite navigation": boşluktan sonra "navigation" geliyor.',
      27: 'Yazar zamanın kendisinin değil algımızın değiştiğini söylüyor: saat bir saati hep aynı ölçer.',
      28: 'Yazar oran açıklamasını ikna edici bulmuyor; seyahatle geçen uzun yıllar gibi deneyimleri açıklayamadığını söylüyor.',
      29: 'Birbirine benzeyen haftalar az ayrı iz bırakıyor, yani ayırt edici anı az.',
      30: '"some sympathy ... effect is modest": biraz faydalı olabilir ama etkisi sınırlı.',
      31: 'Retrospektif zamanlama "when we look back", yani sonradan (afterwards).',
      32: '"Attention plays a central role in prospective timing": olay sürerken dikkat belirleyici.',
      33: '"absorbed in a task" = bir işe dalmış (involved).',
      34: 'Korku anları daha uzun algılanıyor; korku bir duygu (emotion).',
      35: '"record more information per second": daha çok bilgi (information).',
      36: '"mixing them up" (karıştırmak) = ikisini ayrı tutmamak; boşluğa "separate".',
      37: 'Yazar yeni deneyimlerin ayrıntılı kaydedildiğini, rutinlerin bulanıklaştığını söylüyor: YES.',
      38: 'Tatilin yaşanırken hızlı geçtiğinden bahsediliyor ama keyif beklentisine dair yazarın görüşü yok.',
      39: 'Çalışmalar çoğunlukla az sayıda üniversite öğrencisiyle yapılıyor; geniş yaş aralığı değil: NO.',
      40: 'Son cümle: zamanın kaçtığı hissi kısmen "within our power to change", yani değiştirebiliriz: YES.'
    }
  }
};

/* ------------------------------------------------------------------ TASK 1 */
const ISTEM = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.';

const TASK1 = [
  {
    id: 'task1-cizgi', bolum: 'task1', baslik: 'Çizgi grafik · Müze ziyaretçileri', sira: 1,
    veri: {
      tur: 'cizgi', soru: 'The graph below shows the number of visitors to three museums in a European city between 2000 and 2020. ' + ISTEM,
      grafik: { baslik: 'Annual visitors to three museums, 2000–2020', birim: 'visitors (thousands)', x: ['2000', '2005', '2010', '2015', '2020'],
        seriler: [{ ad: 'Science museum', d: [120, 135, 150, 180, 210] }, { ad: 'Art gallery', d: [200, 190, 175, 165, 160] }, { ad: 'History museum', d: [80, 80, 110, 150, 150] }] },
      ozellikler: [
        { tr: 'Bilim müzesi dönem boyunca istikrarlı biçimde yükseliyor ve 2020\'de en çok ziyaret edilen müze oluyor.', v: { seri: 0 } },
        { tr: 'Sanat galerisi en üstte başlıyor ama yavaş yavaş düşüyor; 2010 ile 2015 arasında bilim müzesi onu geçiyor.', v: { seri: 1 } },
        { tr: 'Tarih müzesi 2005\'e kadar sabit, sonra keskin bir yükseliş, 2015\'ten sonra yatay.', v: { seri: 2, aralik: [1, 3] } }
      ],
      overview: [
        { m: 'Overall, the science and history museums became more popular over the period, while visitor numbers at the art gallery fell, and by 2020 the science museum was the most visited of the three.', dogru: true, neden: 'İki ana eğilimi (ikisi artıyor, biri azalıyor) ve en çarpıcı sonucu (sıralamanın değişmesi) sayı vermeden özetliyor.' },
        { m: 'Overall, all three museums attracted more visitors in 2020 than in 2000.', dogru: false, neden: 'Yanlış: sanat galerisinin ziyaretçisi 200 binden 160 bine düştü.' },
        { m: 'Overall, the art gallery remained the most popular museum throughout the period.', dogru: false, neden: 'Yanlış: 2010\'dan sonra bilim müzesi galeriyi geçti.' }
      ],
      model: [
        [{ c: 'The line graph illustrates how many people visited three museums in a European city, namely a science museum, an art gallery and a history museum, at five-year intervals from 2000 to 2020.', v: null }],
        [{ c: 'Overall, the science and history museums both grew in popularity, whereas attendance at the art gallery declined.', v: { seri: [0, 2] } }, { c: 'By the end of the period, the science museum had become the most visited of the three.', v: { nokta: [0, 4] } }],
        [{ c: 'In 2000, the art gallery was the clear leader with 200,000 visitors, compared with 120,000 for the science museum.', v: { nokta: [1, 0] } }, { c: 'Over the following two decades, however, the gallery\'s figures fell gradually, reaching 160,000 in 2020.', v: { seri: 1 } }, { c: 'In contrast, the science museum saw a steady rise throughout the period, overtaking the gallery shortly after 2010 and finishing at 210,000.', v: { seri: 0 } }],
        [{ c: 'The history museum attracted the fewest visitors at the start, with 80,000, and this figure remained unchanged until 2005.', v: { seri: 2, aralik: [0, 1] } }, { c: 'It then climbed sharply to 150,000 in 2015, almost doubling in ten years, before levelling off for the rest of the period.', v: { seri: 2, aralik: [1, 4] } }]
      ],
      dil: ['rose steadily / a steady rise', 'fell gradually / a gradual decline', 'climbed sharply', 'levelled off', 'remained unchanged', 'overtook', 'almost doubled', 'compared with', 'whereas / in contrast']
    }
  },
  {
    id: 'task1-sutun', bolum: 'task1', baslik: 'Sütun grafik · Yaşa göre boş zaman', sira: 2,
    veri: {
      tur: 'sutun', soru: 'The chart below shows the average number of hours per week that people in four age groups spent on three leisure activities in one country in 2022. ' + ISTEM,
      grafik: { baslik: 'Average weekly hours spent on leisure activities, by age group (2022)', birim: 'hours per week', x: ['16–24', '25–44', '45–64', '65+'],
        seriler: [{ ad: 'Social media', d: [14, 9, 5, 2] }, { ad: 'Sport', d: [5, 4, 3, 2] }, { ad: 'Reading', d: [2, 3, 5, 8] }] },
      ozellikler: [
        { tr: 'Sosyal medya gençlerde açık ara en popüler etkinlik; yaş arttıkça 14 saatten 2 saate düşüyor.', v: { seri: 0 } },
        { tr: 'Okuma yaşla birlikte artan tek etkinlik; 65 yaş üstünde en popüler etkinlik oluyor.', v: { seri: 2 } },
        { tr: 'Spor bütün yaş gruplarında az ve hafifçe azalıyor.', v: { seri: 1 } }
      ],
      overview: [
        { m: 'Overall, social media was by far the most popular activity among younger people, while reading was the only activity that became more popular with age.', dogru: true, neden: 'İki zıt eğilimi (biri yaşla azalıyor, biri artıyor) karşılaştırarak veriyor.' },
        { m: 'Overall, people of all ages spent most of their leisure time on sport.', dogru: false, neden: 'Yanlış: spor hiçbir yaş grubunda en çok zaman ayrılan etkinlik değil.' },
        { m: 'Overall, the time spent on each activity was similar across the age groups.', dogru: false, neden: 'Yanlış: sosyal medya ve okumada yaş grupları arasında büyük farklar var.' }
      ],
      model: [
        [{ c: 'The bar chart compares the average amount of time that people in four age groups spent each week on social media, sport and reading in one country in 2022.', v: null }],
        [{ c: 'Overall, social media was by far the most popular activity among younger people, while reading was the only pastime that became more popular with age.', v: { seri: [0, 2] } }],
        [{ c: 'The 16–24 age group spent 14 hours a week on social media, almost three times as long as they spent on sport (5 hours) and seven times as long as on reading (2 hours).', v: { kategori: 0 } }, { c: 'Time spent on social media fell steadily with age, dropping to just 2 hours among the over-65s.', v: { seri: 0 } }, { c: 'Sport followed a similar but much smaller downward trend, from 5 hours to 2.', v: { seri: 1 } }],
        [{ c: 'Reading, by contrast, rose consistently from 2 hours for the youngest group to 8 hours for those aged 65 and over.', v: { seri: 2 } }, { c: 'As a result, the oldest group was the only one in which reading was the most common leisure activity.', v: { kategori: 3 } }]
      ],
      dil: ['by far the most popular', 'almost three times as long as', 'seven times as long as', 'fell steadily with age', 'a similar but much smaller trend', 'by contrast', 'rose consistently', 'the over-65s']
    }
  },
  {
    id: 'task1-pasta', bolum: 'task1', baslik: 'Pasta grafik · Evde enerji kullanımı', sira: 3,
    veri: {
      tur: 'pasta', soru: 'The pie charts below show how energy was used in an average household in one country in 1990 and 2020. ' + ISTEM,
      grafik: { baslik: 'Household energy use by purpose', birim: '%', x: ['1990', '2020'],
        seriler: [{ ad: 'Heating', d: [52, 41] }, { ad: 'Water heating', d: [20, 18] }, { ad: 'Appliances', d: [10, 25] }, { ad: 'Lighting', d: [12, 6] }, { ad: 'Cooking', d: [6, 10] }] },
      ozellikler: [
        { tr: 'Isınma her iki yılda da en büyük pay ama yarıdan fazladan (%52) %41\'e düşüyor.', v: { dilim: 0 } },
        { tr: 'Ev aletlerinin payı iki katından fazla artıyor (%10 → %25).', v: { dilim: 2 } },
        { tr: 'Aydınlatma yarıya iniyor (%12 → %6); su ısıtma neredeyse sabit.', v: { dilim: [3, 1] } }
      ],
      overview: [
        { m: 'Overall, heating accounted for the largest share of household energy in both years, although its proportion fell, while the share used by appliances more than doubled.', dogru: true, neden: 'En büyük kalemi ve en büyük değişimi oran diliyle veriyor (amount değil proportion/share).' },
        { m: 'Overall, the amount of energy used for heating increased between 1990 and 2020.', dogru: false, neden: 'Yanlış: pasta grafik miktarı değil oranı gösterir; ısınmanın payı da düştü.' },
        { m: 'Overall, lighting became the most important use of energy by 2020.', dogru: false, neden: 'Yanlış: aydınlatma 2020\'de %6 ile en küçük pay.' }
      ],
      model: [
        [{ c: 'The two pie charts illustrate the proportion of energy that an average household in one country used for five different purposes in 1990 and 2020.', v: null }],
        [{ c: 'Overall, heating accounted for the largest share of household energy in both years, although its proportion fell, while the share used by appliances more than doubled.', v: { dilim: [0, 2] } }],
        [{ c: 'In 1990, just over half of all energy (52%) was used for heating, but by 2020 this figure had dropped to 41%.', v: { dilim: 0 } }, { c: 'Water heating remained the second largest category, with its share falling only slightly from 20% to 18%.', v: { dilim: 1 } }, { c: 'The proportion used for lighting, meanwhile, halved from 12% to 6%.', v: { dilim: 3 } }],
        [{ c: 'In contrast, appliances accounted for a quarter of household energy in 2020, compared with just a tenth in 1990.', v: { dilim: 2 } }, { c: 'The share used for cooking also rose, from 6% to 10%, making it the only category apart from appliances to grow.', v: { dilim: 4 } }, { c: 'As a result, appliances moved from fourth place in 1990 to second place in 2020, overtaking both lighting and water heating.', v: { dilim: [2, 1, 3] } }]
      ],
      dil: ['accounted for the largest share', 'just over half', 'a quarter / a tenth', 'halved', 'more than doubled', 'the proportion of', 'fell only slightly', 'meanwhile']
    }
  },
  {
    id: 'task1-tablo', bolum: 'task1', baslik: 'Tablo · Dört şehirde toplu taşıma', sira: 4,
    veri: {
      tur: 'tablo', soru: 'The table below shows the number of passenger journeys made by bus and by rail in four cities in 2010 and 2020. ' + ISTEM,
      grafik: { baslik: 'Passenger journeys by bus and rail (millions)', birim: 'millions', satirlar: ['Northport', 'Eastvale', 'Weston', 'Southbay'],
        sutunlar: ['Bus 2010', 'Bus 2020', 'Rail 2010', 'Rail 2020'],
        d: [[120, 95, 60, 110], [80, 85, 20, 25], [150, 100, 90, 150], [40, 70, 10, 12]] },
      ozellikler: [
        { tr: 'Tren yolculukları dört şehrin hepsinde artıyor.', v: { sutun: [2, 3] } },
        { tr: 'Otobüs iki büyük şehirde (Northport, Weston) düşüyor, iki küçük şehirde (Eastvale, Southbay) artıyor.', v: { sutun: [0, 1] } },
        { tr: 'Weston en yoğun şehir; 2020\'de orada tren otobüsü geçiyor.', v: { satir: 2 } }
      ],
      overview: [
        { m: 'Overall, rail journeys increased in all four cities, whereas bus use followed different patterns, falling in the two largest cities and rising in the two smaller ones.', dogru: true, neden: 'Tablodaki ortak eğilimi ve şehirleri gruplayarak farkı veriyor; tek tek sayı yok.' },
        { m: 'Overall, bus travel became more popular than rail in every city.', dogru: false, neden: 'Yanlış: Northport ve Weston\'da otobüs düştü, tren arttı.' },
        { m: 'Overall, Southbay had the highest number of passenger journeys.', dogru: false, neden: 'Yanlış: Southbay en düşük; en yüksek Weston.' }
      ],
      model: [
        [{ c: 'The table compares the number of bus and rail journeys, in millions, that passengers made in four cities in 2010 and 2020.', v: null }],
        [{ c: 'Overall, rail journeys increased in all four cities, whereas bus use followed different patterns, falling in the two largest cities and rising in the two smaller ones.', v: { sutun: [0, 1, 2, 3] } }],
        [{ c: 'Weston and Northport recorded the highest figures and showed a clear shift from bus to rail.', v: { satir: [0, 2] } }, { c: 'In Weston, bus journeys fell from 150 million to 100 million, while rail journeys rose from 90 million to 150 million, overtaking the bus.', v: { satir: 2 } }, { c: 'Northport followed a similar pattern, with rail use almost doubling from 60 million to 110 million.', v: { satir: 0 } }],
        [{ c: 'In the smaller cities, by contrast, both forms of transport grew.', v: { satir: [1, 3] } }, { c: 'Bus journeys in Southbay increased significantly from 40 million to 70 million, and Eastvale saw a slight rise from 80 million to 85 million, while rail use in both cities rose only marginally and remained far below bus use.', v: { satir: [1, 3] } }]
      ],
      dil: ['recorded the highest figures', 'a clear shift from … to …', 'overtaking', 'followed a similar pattern', 'almost doubling', 'by contrast', 'rose only marginally', 'remained far below']
    }
  },
  {
    id: 'task1-surec', bolum: 'task1', baslik: 'Süreç · Cam şişe geri dönüşümü', sira: 5,
    veri: {
      tur: 'surec', soru: 'The diagram below shows how glass bottles are recycled. ' + ISTEM,
      grafik: { baslik: 'Recycling glass bottles', dongu: true, adimlar: [
        { ad: 'Collection', alt: 'used bottles from homes and recycling banks', ikon: 'kutu' },
        { ad: 'Transport', alt: 'by lorry to a recycling plant', ikon: 'kamyon' },
        { ad: 'Sorting', alt: 'by colour: clear, green, brown', ikon: 'renk' },
        { ad: 'Washing', alt: 'labels and dirt removed', ikon: 'su' },
        { ad: 'Crushing', alt: 'into small pieces called cullet', ikon: 'kirma' },
        { ad: 'Melting', alt: 'in a furnace at about 1,500°C', ikon: 'ates' },
        { ad: 'Moulding', alt: 'molten glass shaped into new bottles', ikon: 'kalip' },
        { ad: 'Filling and delivery', alt: 'new bottles filled and sent to shops', ikon: 'sise' }
      ] },
      ozellikler: [
        { tr: 'Süreç sekiz aşamalı ve bir döngü: başladığı yere, yani kullanılan şişelere dönüyor.', v: { adim: [0, 7] } },
        { tr: 'İlk aşamalar toplama ve hazırlık (taşıma, renge göre ayırma, yıkama).', v: { adim: [1, 2, 3] } },
        { tr: 'Asıl üretim kırma, eritme ve kalıplama ile gerçekleşiyor.', v: { adim: [4, 5, 6] } }
      ],
      overview: [
        { m: 'Overall, the process consists of eight stages, beginning with the collection of used bottles and ending with new bottles being delivered to shops, which makes it a continuous cycle.', dogru: true, neden: 'Aşama sayısını, başlangıcı, bitişi ve döngü olduğunu söylüyor. Süreç grafiğinde overview budur.' },
        { m: 'Overall, the diagram shows how glass bottles are produced from sand.', dogru: false, neden: 'Yanlış: kum hiç yok; süreç kullanılmış şişelerle başlıyor.' },
        { m: 'Overall, people melt the old glass at home before taking it to shops.', dogru: false, neden: 'Yanlış: eritme fabrikada, fırında yapılıyor.' }
      ],
      model: [
        [{ c: 'The diagram illustrates the stages involved in recycling used glass bottles so that the material can be made into new containers.', v: null }],
        [{ c: 'Overall, the process consists of eight stages, beginning with the collection of used bottles and ending with new bottles being delivered to shops, which makes it a continuous cycle.', v: { adim: [0, 7] } }],
        [{ c: 'First, used bottles are collected from homes and recycling banks and transported by lorry to a recycling plant.', v: { adim: [0, 1] } }, { c: 'There, the glass is sorted according to its colour, and it is then washed in order to remove labels and dirt.', v: { adim: [2, 3] } }, { c: 'Next, the clean glass is crushed into small pieces known as cullet.', v: { adim: 4 } }],
        [{ c: 'Once this stage is complete, the cullet is melted in a furnace at a temperature of about 1,500°C.', v: { adim: 5 } }, { c: 'The molten glass is then moulded into new bottles of various shapes and sizes.', v: { adim: 6 } }, { c: 'Finally, these bottles are filled and delivered to shops, where they are sold to consumers, used and eventually collected again, so the cycle begins once more.', v: { adim: 7 } }]
      ],
      dil: ['are collected / is crushed (passive)', 'first, next, then, finally', 'once this stage is complete', 'in order to remove', 'known as', 'which are finally', 'a continuous cycle']
    }
  },
  {
    id: 'task1-harita', bolum: 'task1', baslik: 'Harita · Riverside köyü', sira: 6,
    veri: {
      tur: 'harita', soru: 'The maps below show the village of Riverside in 2000 and today. ' + ISTEM,
      grafik: { baslik: 'Riverside village', x: ['2000', 'Today'], ogeler: [
        { id: 'nehir', ad: 'River', tip: 'nehir', d: [1, 1] },
        { id: 'tarla', ad: 'Farmland', tip: 'tarla', d: [1, 0] },
        { id: 'konut', ad: 'Housing estate', tip: 'konut', d: [0, 1] },
        { id: 'yol', ad: 'Main road', tip: 'yol', d: [1, 1], degisim: 'widened' },
        { id: 'kopru', ad: 'Footbridge', tip: 'kopru', d: [1, 0] },
        { id: 'yolkopru', ad: 'Road bridge', tip: 'yolkopru', d: [0, 1] },
        { id: 'dukkan', ad: 'Small shop', tip: 'dukkan', d: [1, 0] },
        { id: 'market', ad: 'Supermarket + car park', tip: 'market', d: [0, 1] },
        { id: 'okul', ad: 'Primary school', tip: 'okul', d: [1, 1], degisim: 'extended' },
        { id: 'orman', ad: 'Woodland', tip: 'orman', d: [1, 1] },
        { id: 'park', ad: 'Park', tip: 'park', d: [0, 1] }
      ] },
      ozellikler: [
        { tr: 'Nehrin kuzeyindeki tarım arazisi konut sitesine dönüşmüş.', v: { oge: ['tarla', 'konut'] } },
        { tr: 'Ulaşım gelişmiş: ana yol genişletilmiş, yaya köprüsünün yerine araç köprüsü yapılmış.', v: { oge: ['yol', 'kopru', 'yolkopru'] } },
        { tr: 'Küçük dükkân süpermarkete dönüşmüş, okul genişletilmiş, yeni park açılmış; orman değişmemiş.', v: { oge: ['dukkan', 'market', 'okul', 'park', 'orman'] } }
      ],
      overview: [
        { m: 'Overall, Riverside has changed from a small farming village into a more developed residential area, with new housing, better transport links and larger facilities, although the woodland has been preserved.', dogru: true, neden: 'Genel dönüşümü ve değişmeyen önemli öğeyi (orman) söylüyor. Haritada değişmeyeni de belirtmek puan kazandırır.' },
        { m: 'Overall, the village has hardly changed since 2000.', dogru: false, neden: 'Yanlış: konut, köprü, market ve park gibi büyük değişiklikler var.' },
        { m: 'Overall, the woodland was cleared to make way for new housing.', dogru: false, neden: 'Yanlış: konutlar tarım arazisine yapıldı; orman olduğu gibi duruyor.' }
      ],
      model: [
        [{ c: 'The two maps show how the village of Riverside has developed between 2000 and the present day.', v: null }],
        [{ c: 'Overall, Riverside has changed from a small farming village into a more developed residential area, with new housing, better transport links and larger facilities, although the woodland has been preserved.', v: { oge: ['konut', 'yolkopru', 'market', 'orman'] } }],
        [{ c: 'The most significant change has taken place to the north of the river, where the farmland has been replaced by a large housing estate.', v: { oge: ['tarla', 'konut'] } }, { c: 'To connect this new area with the rest of the village, the old footbridge has been demolished and a road bridge has been built in its place.', v: { oge: ['kopru', 'yolkopru'] } }, { c: 'The main road running along the southern bank has also been widened.', v: { oge: 'yol' } }],
        [{ c: 'In the village centre, the small shop has been converted into a supermarket with its own car park, and the primary school has been extended.', v: { oge: ['dukkan', 'market', 'okul'] } }, { c: 'A park has been created next to the school, while the woodland on the eastern side of the village remains unchanged.', v: { oge: ['park', 'orman'] } }]
      ],
      dil: ['has been replaced by', 'has been converted into', 'has been extended / widened', 'has been demolished', 'has been built in its place', 'to the north of the river', 'on the eastern side', 'remains unchanged']
    }
  }
];

module.exports = { satirlar: [READING_1].concat(TASK1) };
