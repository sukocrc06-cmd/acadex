/* ==========================================================================
   ACADEX · IELTS içerik kaynağı 3 (supabase/ielts/icerik-3.js), 12.12.2026
   Reading deneme 2 (yeni tipler: başlık eşleme, cümle sonu, özellik eşleme, kısa cevap),
   Listening deneme 2, Task 1 karma grafik + doğrusal süreç, Speaking ek konular, kelime desteleri.
   YAYINA GİRMEZ: tools/ielts-veri.js SQL'e çevirir. İÇERİK ÖZGÜNDÜR. Kurum, kişi ve yer adları
   (tarihî kişiler hariç) kurgusaldır; grafik verileri kurgusaldır.
   ========================================================================== */
'use strict';

/* ============================================================ READING 2 */
const R2P1 = [
  'At the beginning of the twentieth century, trams were a familiar sight in cities across Europe, North America and Australia. The earliest services had been pulled by horses, but from the 1880s onwards electric trams spread rapidly, drawing power from overhead wires. For several decades they were the backbone of urban transport, carrying workers, shoppers and schoolchildren along fixed routes through the heart of the city.',
  'In the middle of the century, however, the tram fell out of favour. As buses became cheaper and more reliable, and as private car ownership grew, many city authorities came to see trams as old-fashioned. Their tracks were costly to maintain, and because trams could not move out of the way, they were blamed for holding up other traffic. One city after another tore up its rails and replaced its trams with buses. A few cities resisted this trend: Melbourne in Australia, for example, never removed its network, which is today one of the largest in the world.',
  'From the 1980s, the picture began to change again. Faced with growing congestion and concerns about air quality, a number of cities decided to bring trams back, often under the new name of "light rail". The modern versions bear little resemblance to their ancestors. Low floors allow passengers with pushchairs or wheelchairs to board without steps, and the vehicles are smooth and far quieter than the trams of the past.',
  'Supporters point to several advantages. Because they run on electricity, trams produce no exhaust fumes in the street, which improves air quality in busy centres. A single tram can carry many more passengers than a bus, and the permanent nature of the tracks gives businesses confidence that the service will remain, which tends to attract investment to the areas along the route. Surveys in several cities suggest that people who would never take a bus are often willing to use a tram.',
  'There are, nevertheless, significant drawbacks. Building a new line is extremely expensive, often costing several times as much as an equivalent bus service. Construction can cause months of disruption, with roads closed and shops along the route losing customers. And once the tracks are laid, a tram cannot easily change its route if the city develops in unexpected ways, or simply go around an obstacle as a bus can.',
  'Whether the tram revival will continue is uncertain. Battery-powered buses now offer many of the same environmental benefits at a lower cost, and some transport planners argue that dedicated bus lanes can provide much of the speed and reliability of a tram for a fraction of the price. For now, though, the sight of a modern tram gliding through a pedestrian street has become, for many cities, a symbol of their ambition to be cleaner and more liveable.'
];

const R2P2 = [
  'Coral reefs cover less than one per cent of the ocean floor, yet they support roughly a quarter of all known marine species. They protect coastlines from storms and waves, provide food for millions of people and attract visitors from around the world. For these reasons, scientists often describe reefs as the rainforests of the sea.',
  'Reefs are, however, under severe pressure. The most serious threat is rising sea temperatures. When the water becomes too warm, corals expel the tiny algae that live inside their tissues and provide them with most of their food. Without the algae the corals turn white, a process known as bleaching, and if high temperatures continue for long enough, they die. Pollution from farms and cities, damaging fishing methods and coastal construction add to the stress.',
  'In response, a growing number of projects are attempting to restore damaged reefs. The most widely used method is often called coral gardening. Small fragments are broken off healthy corals and grown in underwater nurseries, frequently hanging from frames that look rather like washing lines. Once the fragments have grown large enough, divers attach them to the damaged reef, much as a gardener might plant seedlings in a bed.',
  'Researchers are also testing more ambitious techniques. During mass spawning events, when corals release enormous numbers of eggs and sperm on the same night, teams collect the young coral larvae and later release them over damaged areas. Others are trying to identify corals that are naturally better at coping with heat, in the hope of breeding more resistant populations. These approaches are promising, but most are still at an experimental stage.',
  'Not everyone is convinced that restoration is worthwhile. Critics point out that even the largest projects cover only a few hectares, a tiny fraction of the reefs that are being lost each year. Restoration is also expensive and labour-intensive. Above all, they argue, planting new corals does nothing to address the underlying causes of decline, and newly planted corals may simply bleach again during the next heatwave.',
  'Supporters respond that restoration brings benefits beyond the reef itself. Dive companies in several regions have helped to pay for coral nurseries, recognising that healthy reefs attract tourists. In some coastal villages, residents have been trained to plant and monitor corals, providing a source of income, and local fishermen report seeing more fish around restored areas. Scientists involved in the work, meanwhile, warn that some methods remain unproven and must be carefully monitored.',
  'Most experts agree on one point. Restoration can buy time for particular reefs and help to preserve valuable genetic diversity, but it cannot save reefs on its own. Unless the rise in ocean temperatures is slowed by reducing greenhouse gas emissions, even the most successful projects will be fighting a losing battle.'
];

const R2P3 = [
  'Few people would list boredom among life\'s pleasures. We tend to treat it as an unpleasant waste of time, a feeling to be escaped as quickly as possible. Yet a growing number of psychologists have begun to suggest that boredom may serve a purpose, and I have come to believe that we dismiss it too readily.',
  'Consider what boredom actually feels like. It is not simply the absence of activity; it is a restless dissatisfaction, a sense that what we are doing is not worth our attention. In this respect, boredom functions much like hunger or pain: it is a signal, telling us that something needs to change. A person who never felt bored might remain in an unrewarding situation indefinitely.',
  'Many people find this signal surprisingly hard to tolerate. In one frequently cited series of experiments, participants were asked to sit alone in a room with nothing to do for around fifteen minutes. They had the option of giving themselves a mild electric shock, and a considerable number chose to do so rather than simply sit with their thoughts. Whatever else this tells us, it suggests that being alone with our own minds is, for many of us, deeply uncomfortable.',
  'This discomfort may help to explain our relationship with smartphones. Whenever a moment of boredom threatens, whether in a queue or on a bus, a phone offers instant relief. The problem is that, if every empty moment is filled, we may never experience boredom for long enough to discover what it might lead to.',
  'And what might it lead to? Some researchers believe the answer is creativity. In one widely reported study, people who first spent time on a dull copying task later came up with more ideas in a creative thinking test than those who had not been bored. I find this intriguing, but the study was small, and it would be unwise to build grand theories on a single result. Nevertheless, it matches the experience of many writers and scientists, who describe ideas arriving during walks, long journeys or idle afternoons, and I am persuaded that boredom can, at least sometimes, push us towards original thought.',
  'It is important to distinguish boredom from depression, with which it is sometimes confused. A depressed person may lose interest in everything, whereas a bored person still wants to be engaged; they simply cannot find anything worth engaging with. Boredom, in other words, contains a desire for meaning, which is why it can be a starting point rather than a dead end. This does not mean that boredom is always harmless: prolonged boredom has been linked to poor decisions and risky behaviour. But occasional boredom is a very different matter.',
  'It is often claimed that people today are more bored than ever before, although there is little reliable evidence either way. What does seem to have changed is how children spend their free time. Many now move from school to organised clubs and screens with scarcely a gap in between. Children who are never given unstructured time may find it harder to entertain themselves, and some teachers report that pupils struggle to concentrate when no stimulation is provided. For this reason, I would argue against filling school break times with ever more organised activities.',
  'None of this is a case for deliberately making life tedious. But it may be worth resisting the urge to reach for a phone at the first sign of boredom. Adults, as much as children, might benefit from allowing themselves the occasional period of doing nothing at all, and seeing what emerges.'
];

const READING_2 = {
  id: 'reading-2', bolum: 'reading', baslik: 'Academic Reading · Deneme 2', sira: 2,
  veri: {
    sure: 60, soru: 40,
    metinler: [
      { no: 1, baslik: 'The return of the tram', sure: 20, harfli: false, paragraflar: R2P1, ilk: 1, son: 13,
        gruplar: [
          { tip: 'kisa', ilk: 1, son: 4, sinir: 2, yonerge: 'Answer the questions below. Choose NO MORE THAN TWO WORDS from the passage for each answer.', maddeler: [
            { no: 1, m: 'What pulled the earliest trams?' },
            { no: 2, m: 'Which form of public transport replaced trams in many cities?' },
            { no: 3, m: 'What feature of modern trams helps passengers in wheelchairs?' },
            { no: 4, m: 'What new name is often given to modern tram systems?' }
          ] },
          { tip: 'bosluk', ilk: 5, son: 9, sinir: 1, bicim: 'not', yonerge: 'Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.',
            baslik: 'Modern trams', satirlar: [
              'Advantages: no exhaust fumes; carry more {5} than buses',
              'Permanent tracks attract {6} to areas along the route',
              'Disadvantages: very high building costs',
              'Months of {7} during construction',
              'Cannot easily change their {8}',
              'Competition: buses powered by {9} offer similar benefits'
            ] },
          { tip: 'tfng', ilk: 10, son: 13, yonerge: 'Do the following statements agree with the information given in Reading Passage 1? Write TRUE, FALSE or NOT GIVEN.', maddeler: [
            { no: 10, m: 'Melbourne removed its trams in the middle of the twentieth century.' },
            { no: 11, m: 'Most cities that removed their trams now regret the decision.' },
            { no: 12, m: 'Modern trams do not release exhaust fumes in city streets.' },
            { no: 13, m: 'Tram tickets are generally cheaper than bus tickets.' }
          ] }
        ] },
      { no: 2, baslik: 'Restoring coral reefs', sure: 20, harfli: true, paragraflar: R2P2, ilk: 14, son: 26,
        gruplar: [
          { tip: 'baslik', ilk: 14, son: 20, yonerge: 'Reading Passage 2 has seven paragraphs, A–G. Choose the correct heading for each paragraph from the list of headings below.',
            basliklar: [['i', 'Why a small area matters so much'], ['ii', 'The main causes of damage'], ['iii', 'Growing corals like plants'], ['iv', 'Experimental techniques for the future'], ['v', 'Doubts about the value of restoration'], ['vi', 'Benefits for people who live nearby'], ['vii', 'Not a substitute for wider action'], ['viii', 'The history of reef science'], ['ix', 'Laws to protect marine areas']],
            maddeler: [{ no: 14, m: 'Paragraph A' }, { no: 15, m: 'Paragraph B' }, { no: 16, m: 'Paragraph C' }, { no: 17, m: 'Paragraph D' }, { no: 18, m: 'Paragraph E' }, { no: 19, m: 'Paragraph F' }, { no: 20, m: 'Paragraph G' }] },
          { tip: 'ozellik', ilk: 21, son: 24, yonerge: 'Look at the following statements and the list of groups below. Match each statement with the correct group, A–E. NB You may use any letter more than once.',
            kutuBaslik: 'List of groups', secenekler: [['A', 'scientists'], ['B', 'dive companies'], ['C', 'local fishermen'], ['D', 'coastal residents'], ['E', 'government officials']],
            maddeler: [{ no: 21, m: 'have helped to fund coral nurseries' }, { no: 22, m: 'have noticed more fish near restored reefs' }, { no: 23, m: 'have warned that some methods are not yet proven' }, { no: 24, m: 'have been trained to plant and monitor corals' }] },
          { tip: 'bosluk', ilk: 25, son: 26, sinir: 1, bicim: 'ozet', yonerge: 'Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.', baslik: 'Bleaching', satirlar: [
            'When sea temperatures rise, corals expel the {25} that provide most of their food. The corals then turn white, which is known as {26}.'
          ] }
        ] },
      { no: 3, baslik: 'The value of boredom', sure: 20, harfli: false, paragraflar: R2P3, ilk: 27, son: 40,
        gruplar: [
          { tip: 'mcq', ilk: 27, son: 30, yonerge: 'Choose the correct letter, A, B, C or D.', maddeler: [
            { no: 27, soru: 'In the first paragraph, the writer suggests that boredom', secenekler: [['A', 'is becoming less common.'], ['B', 'may be more useful than people think.'], ['C', 'is a sign of laziness.'], ['D', 'has been studied for centuries.']] },
            { no: 28, soru: 'The writer compares boredom with hunger because both', secenekler: [['A', 'are physically painful.'], ['B', 'can be avoided easily.'], ['C', 'indicate that something should change.'], ['D', 'are more common in young people.']] },
            { no: 29, soru: 'What does the writer conclude from the experiment with electric shocks?', secenekler: [['A', 'Many people find it hard to be alone with their thoughts.'], ['B', 'People enjoy taking risks when they are bored.'], ['C', 'The experiment was badly designed.'], ['D', 'Boredom makes people more creative.']] },
            { no: 30, soru: 'What is the writer\'s view of the study involving a copying task?', secenekler: [['A', 'It proves that boredom causes creativity.'], ['B', 'It is interesting but should be treated with caution.'], ['C', 'It contradicts the experience of writers.'], ['D', 'It was repeated many times with the same result.']] }
          ] },
          { tip: 'sonek', ilk: 31, son: 35, yonerge: 'Complete each sentence with the correct ending, A–H, below.',
            kutuBaslik: 'List of endings', secenekler: [['A', 'may never be bored for long enough to benefit from it.'], ['B', 'still want to be engaged in something.'], ['C', 'may find it harder to entertain themselves.'], ['D', 'say that pupils find it difficult to concentrate without stimulation.'], ['E', 'might gain from occasionally doing nothing at all.'], ['F', 'should avoid using phones completely.'], ['G', 'are usually more creative than adults.'], ['H', 'need more organised activities.']],
            maddeler: [{ no: 31, m: 'People who fill every empty moment with their phone' }, { no: 32, m: 'Unlike depressed people, bored people' }, { no: 33, m: 'Children who are never given unstructured time' }, { no: 34, m: 'Some teachers' }, { no: 35, m: 'According to the writer, adults' }] },
          { tip: 'ynng', ilk: 36, son: 40, yonerge: 'Do the following statements agree with the claims of the writer in Reading Passage 3? Write YES, NO or NOT GIVEN.', maddeler: [
            { no: 36, m: 'People today are more bored than people in the past.' },
            { no: 37, m: 'Most people are comfortable being alone with their thoughts.' },
            { no: 38, m: 'Any amount of boredom is harmful to mental health.' },
            { no: 39, m: 'Schools should organise more activities during break times.' },
            { no: 40, m: 'Boredom can sometimes encourage original thinking.' }
          ] }
        ] }
    ]
  },
  anahtar: {
    cevap: {
      1: ['horses'], 2: ['buses'], 3: ['low floors', 'low floor'], 4: ['light rail'],
      5: ['passengers'], 6: ['investment'], 7: ['disruption'], 8: ['route'], 9: ['battery', 'batteries'],
      10: ['FALSE'], 11: ['NOT GIVEN'], 12: ['TRUE'], 13: ['NOT GIVEN'],
      14: ['i'], 15: ['ii'], 16: ['iii'], 17: ['iv'], 18: ['v'], 19: ['vi'], 20: ['vii'],
      21: ['B'], 22: ['C'], 23: ['A'], 24: ['D'], 25: ['algae'], 26: ['bleaching'],
      27: ['B'], 28: ['C'], 29: ['A'], 30: ['B'],
      31: ['A'], 32: ['B'], 33: ['C'], 34: ['D'], 35: ['E'],
      36: ['NOT GIVEN'], 37: ['NO'], 38: ['NO'], 39: ['NO'], 40: ['YES']
    },
    kanit: {
      1: { m: 1, s: 'The earliest services had been pulled by horses' }, 2: { m: 1, s: 'replaced its trams with buses' },
      3: { m: 1, s: 'Low floors allow passengers with pushchairs or wheelchairs to board without steps' }, 4: { m: 1, s: 'often under the new name of "light rail"' },
      5: { m: 1, s: 'A single tram can carry many more passengers than a bus' }, 6: { m: 1, s: 'which tends to attract investment to the areas along the route' },
      7: { m: 1, s: 'Construction can cause months of disruption' }, 8: { m: 1, s: 'a tram cannot easily change its route' }, 9: { m: 1, s: 'Battery-powered buses now offer many of the same environmental benefits' },
      10: { m: 1, s: 'Melbourne in Australia, for example, never removed its network' }, 11: { m: 1, s: 'One city after another tore up its rails' },
      12: { m: 1, s: 'trams produce no exhaust fumes in the street' }, 13: { m: 1, s: 'Building a new line is extremely expensive' },
      14: { m: 2, s: 'Coral reefs cover less than one per cent of the ocean floor, yet they support roughly a quarter of all known marine species.' },
      15: { m: 2, s: 'The most serious threat is rising sea temperatures.' }, 16: { m: 2, s: 'much as a gardener might plant seedlings in a bed' },
      17: { m: 2, s: 'most are still at an experimental stage' }, 18: { m: 2, s: 'Not everyone is convinced that restoration is worthwhile.' },
      19: { m: 2, s: 'restoration brings benefits beyond the reef itself' }, 20: { m: 2, s: 'it cannot save reefs on its own' },
      21: { m: 2, s: 'Dive companies in several regions have helped to pay for coral nurseries' }, 22: { m: 2, s: 'local fishermen report seeing more fish around restored areas' },
      23: { m: 2, s: 'Scientists involved in the work, meanwhile, warn that some methods remain unproven' }, 24: { m: 2, s: 'residents have been trained to plant and monitor corals' },
      25: { m: 2, s: 'corals expel the tiny algae that live inside their tissues' }, 26: { m: 2, s: 'a process known as bleaching' },
      27: { m: 3, s: 'I have come to believe that we dismiss it too readily' }, 28: { m: 3, s: 'it is a signal, telling us that something needs to change' },
      29: { m: 3, s: 'being alone with our own minds is, for many of us, deeply uncomfortable' }, 30: { m: 3, s: 'it would be unwise to build grand theories on a single result' },
      31: { m: 3, s: 'we may never experience boredom for long enough to discover what it might lead to' }, 32: { m: 3, s: 'a bored person still wants to be engaged' },
      33: { m: 3, s: 'Children who are never given unstructured time may find it harder to entertain themselves' }, 34: { m: 3, s: 'some teachers report that pupils struggle to concentrate when no stimulation is provided' },
      35: { m: 3, s: 'might benefit from allowing themselves the occasional period of doing nothing at all' },
      36: { m: 3, s: 'although there is little reliable evidence either way' }, 37: { m: 3, s: 'Many people find this signal surprisingly hard to tolerate.' },
      38: { m: 3, s: 'But occasional boredom is a very different matter.' }, 39: { m: 3, s: 'I would argue against filling school break times with ever more organised activities' },
      40: { m: 3, s: 'I am persuaded that boredom can, at least sometimes, push us towards original thought' }
    },
    aciklama: {
      1: 'Kısa cevapta kelime metinden alınır: "pulled by horses".', 2: '"replaced its trams with buses": tek kelime yeter.',
      3: '"Low floors": iki kelime sınırı içinde; tekil "low floor" da kabul.', 4: '"light rail": tırnaksız yaz.',
      5: '"carry many more passengers than a bus".', 6: '"attract investment": kalıcı raylar yatırımcıya güven verir.',
      7: '"months of disruption".', 8: '"cannot easily change its route": notta "their" çoğul, cevap yine "route".',
      9: '"Battery-powered buses": boşluk "buses powered by ___" kalıbında: battery (ya da batteries).',
      10: 'TUZAK: Melbourne raylarını hiç sökmedi ("never removed"); ifade tersini söylüyor.',
      11: 'Şehirlerin söktüğü yazıyor ama pişmanlık hiç geçmiyor.', 12: '"no exhaust fumes in the street" = sokakta egzoz yok.',
      13: 'Bilet fiyatından hiç söz edilmiyor; maliyet hattın yapımıyla ilgili.',
      14: 'A: okyanus tabanının %1\'inden azı ama türlerin dörtte biri, yani küçük alan büyük önem (i).',
      15: 'B: ısınma, kirlilik, avcılık: zararın nedenleri (ii).', 16: 'C: fidan diker gibi mercan yetiştirmek (iii).',
      17: 'D: "experimental stage": gelecek için deneysel yöntemler (iv).', 18: 'E: eleştiriler, restorasyonun değerine şüphe (v).',
      19: 'F: dalış şirketleri, köylüler, balıkçılar: yakında yaşayanlara faydalar (vi).', 20: 'G: tek başına yetmez, emisyon azalmalı (vii). viii ve ix çeldirici.',
      21: 'Dalış şirketleri fidanlık masraflarına katkı yapmış (B).', 22: 'Balıkçılar restore edilen alanlarda daha çok balık görüyor (C).',
      23: 'Bilim insanları bazı yöntemlerin kanıtlanmadığını söylüyor (A).', 24: 'Kıyı köylerindeki sakinler eğitilmiş (D). E hiç geçmiyor.',
      25: '"expel the tiny algae": algae çoğul.', 26: '"a process known as bleaching".',
      27: 'Yazar boredom\'ı çok çabuk küçümsediğimizi düşünüyor: sanılandan faydalı (B).', 28: 'Açlık ve acı gibi bir sinyal: bir şeyin değişmesi gerektiğini söylüyor (C).',
      29: 'Deneyden çıkan sonuç: insanlar düşünceleriyle yalnız kalmayı rahatsız edici buluyor (A).', 30: '"intriguing, but the study was small": ilginç ama temkinli (B).',
      31: 'Her boşluğu telefonla dolduranlar yeterince uzun sıkılmaz (A).', 32: 'Depresyondan farkı: sıkılan kişi hâlâ bir şeyle meşgul olmak ister (B).',
      33: 'Serbest zamanı olmayan çocuklar kendilerini oyalamakta zorlanabilir (C).', 34: 'Bazı öğretmenler, uyaran olmadan öğrencilerin odaklanamadığını söylüyor (D).',
      35: 'Yazar yetişkinlerin de ara sıra hiçbir şey yapmamasını öneriyor (E). F, G, H çeldirici.',
      36: 'Yazar "little reliable evidence either way" diyor: görüşü belirsiz, NOT GIVEN.', 37: 'Şok deneyi tam tersini gösteriyor: NO.',
      38: 'Yazar ara sıra sıkılmanın farklı olduğunu söylüyor; "her miktar zararlı" demiyor: NO.', 39: 'Teneffüsleri organize etkinlikle doldurmaya karşı: NO.',
      40: '"push us towards original thought": YES.'
    }
  }
};

/* ============================================================ LISTENING 2 */
const ANL = 'anlatici';
function bek(sn, n) { return { bekle: sn, n: n || '' }; }
const LL1 = [
  { k: ANL, t: 'Part 1. You will hear a woman phoning to book a holiday cottage. First, you have some time to look at questions 1 to 10.' }, bek(25, 'Questions 1–10'),
  { k: ANL, t: 'Now listen carefully and answer questions 1 to 10.' },
  { k: 'erkek', t: 'Good afternoon, Lakeview Cottages. This is Sam. How can I help?' },
  { k: 'kadin', t: 'Hi, I\'d like to book one of your cottages for a short break in the summer.' },
  { k: 'erkek', t: 'Of course. Could I have your surname first?' },
  { k: 'kadin', t: 'Yes, it\'s Brennan. B-R-E-N-N-A-N.', s: 'Yes, it\'s Brennan. B. R. E. N. N. A. N.' },
  { k: 'erkek', t: 'Thank you, Mrs Brennan. And how many people will be staying?' },
  { k: 'kadin', t: 'Four adults. Oh, sorry, my sister is bringing her son as well, so that makes five of us altogether.' },
  { k: 'erkek', t: 'Five, fine. And when would you like to arrive?' },
  { k: 'kadin', t: 'On the twenty-second of July, if possible. We were hoping to stay for four nights.' },
  { k: 'erkek', t: 'Let me look. I\'m afraid the fourth night is already booked, but I can offer you three nights, from the twenty-second.' },
  { k: 'kadin', t: 'That\'s a shame, but three nights will be fine.' },
  { k: 'erkek', t: 'Good. Now, for five people I\'d recommend the cottage called Heron. It\'s our largest, right by the water.' },
  { k: 'kadin', t: 'Heron, lovely. How much is it per night?' },
  { k: 'erkek', t: 'It\'s usually £160, but in July it\'s £140, because we\'re running a summer offer.', s: 'It\'s usually a hundred and sixty pounds, but in July it\'s a hundred and forty, because we\'re running a summer offer.' },
  { k: 'kadin', t: 'Great. Does it have a kitchen?' },
  { k: 'erkek', t: 'Yes, a fully equipped kitchen, and there\'s also a barbecue in the garden, so you can cook outside if the weather\'s nice.' },
  { k: 'kadin', t: 'Perfect. Is there anything we need to bring?' },
  { k: 'erkek', t: 'We provide bed linen, but not towels, so please bring your own towels.' },
  { k: 'kadin', t: 'OK. And where do we pick up the keys? At the village shop?' },
  { k: 'erkek', t: 'The shop closes at five, so it\'s better to collect them from the farmhouse at the end of the lane. Someone is there until ten at night.' },
  { k: 'kadin', t: 'The farmhouse. Got it. Do you need a deposit?' },
  { k: 'erkek', t: 'Yes, we ask for twenty per cent of the total now, and the rest when you arrive.' },
  { k: ANL, t: 'That is the end of Part 1.' }, bek(15, 'Part 1 cevaplarını gözden geçir')
];
const LL2 = [
  { k: ANL, t: 'Part 2. You will hear a radio presenter talking about a town festival. First, you have some time to look at questions 11 to 20.' }, bek(25, 'Questions 11–20'),
  { k: ANL, t: 'Now listen and answer questions 11 to 20.' },
  { k: 'sunucu', t: 'And now, some news about the Seabrook Summer Festival, which returns next month for its fifteenth year. Many people assume it began as a music event, but in fact the very first festival was organised to raise money for the local hospital, and charity is still at the heart of it today.' },
  { k: 'sunucu', t: 'This year there\'s one big change. For the first time, the festival is moving away from Grange Park, which simply became too small, to the harbour area, where there\'s much more space and, of course, a wonderful view of the sea. The opening hours stay the same: from midday until eleven at night.' },
  { k: 'sunucu', t: 'Now, tickets. You can buy them at the gate, and there\'s a family pass, which sounds like good value. But the cheapest way by far is to book online before the end of this month, when each ticket costs just eight pounds.' },
  { k: 'sunucu', t: 'A word of advice from the organisers: there\'s very little parking near the harbour, so they strongly recommend taking the bus or the train. Extra services will run all weekend. And don\'t worry about bringing cash; every stall accepts cards.' },
  { k: 'sunucu', t: 'So what\'s on? The festival opens on Friday evening with the lantern parade, which starts at the town hall and finishes at the harbour. Friday night also features a jazz concert on the main stage.' },
  { k: 'sunucu', t: 'Saturday is the busiest day. In the morning there\'s a children\'s workshop where young visitors can make their own kites, and in the afternoon the street theatre groups take over the harbour front. The day ends with the fireworks over the water at ten o\'clock.' },
  { k: 'sunucu', t: 'Sunday is a little quieter. Many people come for the cookery demonstration, where local chefs show how to prepare fish caught that morning. Originally this was planned for Saturday, but it\'s been moved to Sunday lunchtime to avoid clashing with the street theatre.' },
  { k: ANL, t: 'That is the end of Part 2.' }, bek(15, 'Part 2 cevaplarını gözden geçir')
];
const LL3 = [
  { k: ANL, t: 'Part 3. You will hear two students, Leo and Hana, talking about their work placements. First, you have some time to look at questions 21 to 30.' }, bek(25, 'Questions 21–30'),
  { k: ANL, t: 'Now listen and answer questions 21 to 30.' },
  { k: 'leo', t: 'So, Hana, how did your placement at the newspaper go?' },
  { k: 'hana', t: 'Really well, thanks. The most useful thing was learning to work to deadlines. Every article had to be finished by four o\'clock, no excuses.' },
  { k: 'leo', t: 'That sounds stressful. For me, at the engineering firm, the best part was being given my own project. I had to design a small part for a bridge, and they actually used it.' },
  { k: 'hana', t: 'That\'s impressive. I also learned a lot from presenting my ideas at the weekly meetings. I was terrified at first, but it got easier.' },
  { k: 'leo', t: 'I didn\'t have to do any presentations, which I suppose is a pity. And the pay was quite low, so that wasn\'t a highlight.' },
  { k: 'hana', t: 'Same here. Now, for the report, what do you think our tutor wants most?' },
  { k: 'leo', t: 'She said she isn\'t interested in a long description of the company. What she really wants is reflection: what we learned and how we\'d do things differently.' },
  { k: 'hana', t: 'Right. And how long should it be? I thought five thousand words.' },
  { k: 'leo', t: 'That was last year. This year it\'s three thousand, but we can add appendices.' },
  { k: 'hana', t: 'Good. Did you ask your supervisor for a reference?' },
  { k: 'leo', t: 'Not yet. I was going to email her, but I think it\'s better to phone, because she rarely answers emails.' },
  { k: 'hana', t: 'Sensible. So, what should the report include? We need a timeline of the main tasks, I think.' },
  { k: 'leo', t: 'Yes, and a section on the skills we developed, with examples.' },
  { k: 'hana', t: 'And we should include feedback from our supervisors, ideally in their own words.' },
  { k: 'leo', t: 'Finally, the tutor wants a short list of goals for our next placement.' },
  { k: ANL, t: 'That is the end of Part 3.' }, bek(15, 'Part 3 cevaplarını gözden geçir')
];
const LL4 = [
  { k: ANL, t: 'Part 4. You will hear a lecture on the history of the umbrella. First, you have some time to look at questions 31 to 40.' }, bek(30, 'Questions 31–40'),
  { k: ANL, t: 'Now listen and answer questions 31 to 40.' },
  { k: 'hoca', t: 'Today we\'re looking at an object so ordinary that we rarely think about it: the umbrella. Its history, however, tells us a surprising amount about technology, fashion and social status.' },
  { k: 'hoca', t: 'The earliest umbrellas, found in ancient Egypt, China and elsewhere, were not used against rain at all. They were designed to provide shade from the sun. In China, people later discovered that paper treated with oil would keep out water, and so the umbrella began to be used in wet weather too.' },
  { k: 'hoca', t: 'In many ancient societies, umbrellas were far more than practical objects. They were symbols of status, carried over kings and important officials by servants. The more layers an umbrella had, the more powerful its owner was considered to be.' },
  { k: 'hoca', t: 'In Europe, umbrellas were long regarded as accessories for women. In eighteenth-century London, a man carrying an umbrella risked being laughed at, partly because it suggested that he could not afford a carriage. The traveller Jonas Hanway, who carried one through the streets for many years, was frequently mocked by passers-by, and cab drivers in particular saw umbrellas as a threat to their business. Gradually, though, attitudes changed, and the umbrella became a standard item for gentlemen.' },
  { k: 'hoca', t: 'Early European umbrellas were heavy. Their frames were made of whalebone or wood, and the covers were often oiled cotton. A major improvement came in the eighteen-fifties, when ribs made of steel were introduced, making umbrellas much lighter and stronger.' },
  { k: 'hoca', t: 'In the twentieth century, the key development was the folding umbrella, small enough to fit in a handbag or briefcase. At the same time, new materials replaced cotton and silk, and today most canopies are made of nylon or polyester.' },
  { k: 'hoca', t: 'This brings us to a modern problem. Because umbrellas are cheap, enormous numbers are thrown away every year, often after a single storm. They are difficult to recycle, since they combine metal, plastic and fabric that are hard to separate. Some designers are now working on umbrellas made from a single material, so that they can be recycled more easily.' },
  { k: ANL, t: 'That is the end of Part 4. You now have two minutes to check your answers.' }
];

const LISTENING_2 = {
  id: 'listening-2', bolum: 'listening', baslik: 'Listening · Deneme 2', sira: 2,
  veri: {
    soru: 40,
    roller: {
      anlatici: { ad: 'Anlatıcı', cins: 'e', aksan: 'en-GB', perde: .95, hiz: .95 },
      erkek: { ad: 'Sam', cins: 'e', aksan: 'en-GB', perde: .92, hiz: 1 },
      kadin: { ad: 'Mrs Brennan', cins: 'k', aksan: 'en-IE', perde: 1.08, hiz: 1 },
      sunucu: { ad: 'Presenter', cins: 'k', aksan: 'en-GB', perde: 1.12, hiz: 1.02 },
      leo: { ad: 'Leo', cins: 'e', aksan: 'en-US', perde: .9, hiz: 1 },
      hana: { ad: 'Hana', cins: 'k', aksan: 'en-AU', perde: 1.15, hiz: 1 },
      hoca: { ad: 'Lecturer', cins: 'e', aksan: 'en-GB', perde: 1, hiz: .95 }
    },
    metinler: [
      { no: 1, baslik: 'Booking a holiday cottage', ilk: 1, son: 10, senaryo: LL1, gruplar: [
        { tip: 'bosluk', ilk: 1, son: 10, sinir: 2, bicim: 'not', yonerge: 'Complete the booking form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.', baslik: 'Lakeview Cottages · Booking form', satirlar: [
          'Surname: {1}', 'Number of guests: {2}', 'Arrival: {3} July', 'Length of stay: {4} nights', 'Cottage name: {5}',
          'Price per night in July: £{6}', 'Outdoor facility: a {7}', 'Guests must bring: {8}', 'Collect keys from the {9}', 'Deposit: {10} % of total'
        ] }
      ] },
      { no: 2, baslik: 'Seabrook Summer Festival', ilk: 11, son: 20, senaryo: LL2, gruplar: [
        { tip: 'mcq', ilk: 11, son: 14, yonerge: 'Choose the correct letter, A, B or C.', maddeler: [
          { no: 11, soru: 'The first festival was organised to', secenekler: [['A', 'celebrate local music.'], ['B', 'raise money for a hospital.'], ['C', 'attract tourists to the harbour.']] },
          { no: 12, soru: 'What is different about this year\'s festival?', secenekler: [['A', 'its location'], ['B', 'its opening hours'], ['C', 'its ticket prices']] },
          { no: 13, soru: 'The cheapest way to buy tickets is', secenekler: [['A', 'at the gate.'], ['B', 'with a family pass.'], ['C', 'online in advance.']] },
          { no: 14, soru: 'The organisers advise visitors to', secenekler: [['A', 'bring cash.'], ['B', 'use public transport.'], ['C', 'arrive before midday.']] }
        ] },
        { tip: 'eslestir', ilk: 15, son: 20, yonerge: 'On which day does each event take place? Write the correct letter, A, B or C, next to Questions 15–20.', kutuBaslik: 'Days', secenekler: [['A', 'Friday'], ['B', 'Saturday'], ['C', 'Sunday']],
          maddeler: [{ no: 15, m: 'lantern parade' }, { no: 16, m: 'jazz concert' }, { no: 17, m: 'children\'s workshop' }, { no: 18, m: 'street theatre' }, { no: 19, m: 'fireworks' }, { no: 20, m: 'cookery demonstration' }] }
      ] },
      { no: 3, baslik: 'Work placements', ilk: 21, son: 30, senaryo: LL3, gruplar: [
        { tip: 'coklu', nolar: [21, 22], sayi: 2, yonerge: 'Choose TWO letters, A–E.', soru: 'Which TWO things did Hana find most useful on her placement?', secenekler: [['A', 'working to deadlines'], ['B', 'designing her own project'], ['C', 'presenting at meetings'], ['D', 'the pay'], ['E', 'travelling for interviews']] },
        { tip: 'mcq', ilk: 23, son: 26, yonerge: 'Choose the correct letter, A, B or C.', maddeler: [
          { no: 23, soru: 'Leo enjoyed his placement most because he', secenekler: [['A', 'earned good money.'], ['B', 'was given his own project.'], ['C', 'gave several presentations.']] },
          { no: 24, soru: 'The tutor mainly wants the report to', secenekler: [['A', 'describe the company in detail.'], ['B', 'reflect on what the students learned.'], ['C', 'compare different placements.']] },
          { no: 25, soru: 'How long should the report be?', secenekler: [['A', '3,000 words'], ['B', '5,000 words'], ['C', 'no limit, if appendices are included']] },
          { no: 26, soru: 'Leo plans to contact his supervisor by', secenekler: [['A', 'email.'], ['B', 'phone.'], ['C', 'visiting her office.']] }
        ] },
        { tip: 'bosluk', ilk: 27, son: 30, sinir: 1, bicim: 'not', yonerge: 'Complete the notes below. Write ONE WORD ONLY for each answer.', baslik: 'Placement report: contents', satirlar: [
          'a {27} of the main tasks', 'the {28} developed, with examples', '{29} from supervisors, in their own words', 'a list of {30} for the next placement'
        ] }
      ] },
      { no: 4, baslik: 'The history of the umbrella', ilk: 31, son: 40, senaryo: LL4, gruplar: [
        { tip: 'bosluk', ilk: 31, son: 40, sinir: 1, bicim: 'not', yonerge: 'Complete the notes below. Write ONE WORD ONLY for each answer.', baslik: 'The umbrella', satirlar: [
          'First used for protection from the {31}', 'In China, paper was treated with {32} to make it waterproof', 'Often a symbol of {33} in ancient societies',
          '18th-century London: suggested a man could not afford a {34}', 'Jonas Hanway was often {35} in the street', 'Early frames: whalebone or {36}',
          '1850s: ribs made of {37}', '20th century: the {38} umbrella fitted in a bag', 'Most modern canopies: {39} or polyester', 'Problem: difficult to {40} because materials are mixed'
        ] }
      ] }
    ]
  },
  anahtar: {
    cevap: {
      1: ['Brennan'], 2: ['5', 'five'], 3: ['22', '22nd', 'twenty-second'], 4: ['3', 'three'], 5: ['Heron'], 6: ['140'], 7: ['barbecue'], 8: ['towels'], 9: ['farmhouse'], 10: ['20', 'twenty'],
      11: ['B'], 12: ['A'], 13: ['C'], 14: ['B'], 15: ['A'], 16: ['A'], 17: ['B'], 18: ['B'], 19: ['B'], 20: ['C'],
      21: { set: ['A', 'C'], nolar: [21, 22] }, 22: { set: ['A', 'C'], nolar: [21, 22] },
      23: ['B'], 24: ['B'], 25: ['A'], 26: ['B'], 27: ['timeline'], 28: ['skills'], 29: ['feedback'], 30: ['goals'],
      31: ['sun'], 32: ['oil'], 33: ['status'], 34: ['carriage'], 35: ['mocked'], 36: ['wood'], 37: ['steel'], 38: ['folding'], 39: ['nylon'], 40: ['recycle']
    },
    kanit: {
      1: { m: 1, s: 'Yes, it\'s Brennan. B-R-E-N-N-A-N.' }, 2: { m: 1, s: 'so that makes five of us altogether' }, 3: { m: 1, s: 'On the twenty-second of July' },
      4: { m: 1, s: 'I can offer you three nights' }, 5: { m: 1, s: 'the cottage called Heron' }, 6: { m: 1, s: 'in July it\'s £140' },
      7: { m: 1, s: 'there\'s also a barbecue in the garden' }, 8: { m: 1, s: 'please bring your own towels' }, 9: { m: 1, s: 'collect them from the farmhouse at the end of the lane' }, 10: { m: 1, s: 'we ask for twenty per cent of the total now' },
      11: { m: 2, s: 'organised to raise money for the local hospital' }, 12: { m: 2, s: 'the festival is moving away from Grange Park' }, 13: { m: 2, s: 'the cheapest way by far is to book online before the end of this month' },
      14: { m: 2, s: 'they strongly recommend taking the bus or the train' }, 15: { m: 2, s: 'The festival opens on Friday evening with the lantern parade' }, 16: { m: 2, s: 'Friday night also features a jazz concert' },
      17: { m: 2, s: 'In the morning there\'s a children\'s workshop' }, 18: { m: 2, s: 'in the afternoon the street theatre groups take over the harbour front' }, 19: { m: 2, s: 'The day ends with the fireworks over the water' },
      20: { m: 2, s: 'it\'s been moved to Sunday lunchtime' },
      21: { m: 3, s: 'The most useful thing was learning to work to deadlines.' }, 22: { m: 3, s: 'I also learned a lot from presenting my ideas at the weekly meetings.' },
      23: { m: 3, s: 'the best part was being given my own project' }, 24: { m: 3, s: 'What she really wants is reflection' }, 25: { m: 3, s: 'This year it\'s three thousand' },
      26: { m: 3, s: 'I think it\'s better to phone' }, 27: { m: 3, s: 'We need a timeline of the main tasks' }, 28: { m: 3, s: 'a section on the skills we developed' },
      29: { m: 3, s: 'we should include feedback from our supervisors' }, 30: { m: 3, s: 'a short list of goals for our next placement' },
      31: { m: 4, s: 'They were designed to provide shade from the sun.' }, 32: { m: 4, s: 'paper treated with oil would keep out water' }, 33: { m: 4, s: 'They were symbols of status' },
      34: { m: 4, s: 'it suggested that he could not afford a carriage' }, 35: { m: 4, s: 'was frequently mocked by passers-by' }, 36: { m: 4, s: 'Their frames were made of whalebone or wood' },
      37: { m: 4, s: 'ribs made of steel were introduced' }, 38: { m: 4, s: 'the key development was the folding umbrella' }, 39: { m: 4, s: 'most canopies are made of nylon or polyester' }, 40: { m: 4, s: 'They are difficult to recycle' }
    },
    aciklama: {
      1: 'Harf harf söylenen soyadı: iki N var.', 2: 'TUZAK: önce "four adults", sonra kız kardeşinin oğluyla beş.', 3: '"twenty-second": 22 ya da 22nd.',
      4: 'TUZAK: dört gece istiyor ama dördüncü gece dolu; üç gece.', 5: 'Kulübenin adı Heron.', 6: 'TUZAK: normalde 160, temmuzda 140.',
      7: 'Bahçede barbekü var.', 8: 'Çarşaf veriliyor, havlu verilmiyor: "towels".', 9: 'TUZAK: dükkân 5\'te kapanıyor; anahtar çiftlik evinden.', 10: '"twenty per cent": 20 yaz.',
      11: 'Müzik sanılıyor ama ilk festival hastane için para toplamak amacıyla yapılmış (B).', 12: 'Parktan limana taşınıyor: yer değişti (A). Saatler aynı.',
      13: 'Aile kartı "iyi görünüyor" ama en ucuzu ay sonundan önce internetten (C).', 14: 'Otopark az; otobüs ya da tren öneriliyor (B). Nakit gerekmiyor.',
      15: 'Fener alayı cuma akşamı (A).', 16: 'Caz konseri cuma gecesi (A).', 17: 'Çocuk atölyesi cumartesi sabahı (B).', 18: 'Sokak tiyatrosu cumartesi öğleden sonra (B).',
      19: 'Havai fişek cumartesi saat 10\'da (B).', 20: 'TUZAK: aşçılık gösterisi önce cumartesiye planlanmış, pazara alınmış (C).',
      21: 'Hana: teslim saatine yetişmek en faydalısı (A).', 22: 'Haftalık toplantılarda sunum yapmak (C). B Leo\'nun deneyimi; ücret düşük.',
      23: 'Leo kendi projesini almış (B).', 24: 'Hoca şirket tanıtımı değil "reflection" istiyor (B).', 25: 'TUZAK: 5000 geçen yıldı; bu yıl 3000 (A).',
      26: 'E-posta düşünmüş ama telefon etmeye karar veriyor (B).', 27: '"a timeline of the main tasks".', 28: '"the skills we developed".', 29: '"feedback from our supervisors".', 30: '"a short list of goals".',
      31: 'İlk şemsiyeler güneşten korunmak içinmiş.', 32: 'Yağlanmış kâğıt suyu geçirmiyor: "oil".', 33: '"symbols of status".', 34: 'Arabası (carriage) olmadığı düşünülürmüş.',
      35: '"frequently mocked": alay edilmiş.', 36: '"whalebone or wood".', 37: '1850\'lerde çelik teller.', 38: '"the folding umbrella".', 39: '"nylon or polyester".', 40: '"difficult to recycle".'
    }
  }
};

/* ============================================================ TASK 1 · ek */
const ISTEM = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.';
const TASK1_EK = [
  {
    id: 'task1-karma', bolum: 'task1', baslik: 'Karma grafik · Sahil kasabası turizmi', sira: 7,
    veri: {
      tur: 'karma', soru: 'The bar chart shows the number of international visitors to a coastal town in each season in 2010 and 2020, and the line graph shows the average amount each visitor spent per day between 2010 and 2020. ' + ISTEM,
      grafik: { baslik: 'Coastal town tourism', parcalar: [
        { tur: 'sutun', baslik: 'International visitors by season', birim: 'visitors (thousands)', x: ['Winter', 'Spring', 'Summer', 'Autumn'], seriler: [{ ad: '2010', d: [10, 25, 60, 20] }, { ad: '2020', d: [14, 30, 55, 28] }] },
        { tur: 'cizgi', baslik: 'Average daily spending per visitor', birim: '£', x: ['2010', '2012', '2014', '2016', '2018', '2020'], seriler: [{ ad: 'Spending', d: [70, 72, 78, 85, 90, 96] }] }
      ] },
      ozellikler: [
        { tr: 'Yaz her iki yılda da en kalabalık mevsim ama yazın ziyaretçi azalan tek mevsim (60 → 55 bin).', v: { parca: 0, kategori: 2 } },
        { tr: 'Diğer üç mevsimde ziyaretçi artmış; en büyük artış sonbaharda (20 → 28 bin).', v: { parca: 0, kategori: 3 } },
        { tr: 'Kişi başı günlük harcama on yılda istikrarla yükselmiş: 70 → 96 sterlin.', v: { parca: 1, seri: 0 } }
      ],
      overview: [
        { m: 'Overall, summer remained the busiest season, but visitor numbers became more evenly spread across the year, while the amount each visitor spent per day rose steadily.', dogru: true, neden: 'İki grafiğin ana eğilimini birlikte veriyor: mevsimsel dağılım ve harcama artışı. Karma grafikte overview iki grafiği de kapsamalı.' },
        { m: 'Overall, the number of visitors increased in every season, and spending fell.', dogru: false, neden: 'Yanlış: yazın ziyaretçi azaldı, harcama arttı.' },
        { m: 'Overall, the line graph shows that tourism was most popular in 2016.', dogru: false, neden: 'Yanlış: çizgi grafik ziyaretçi sayısını değil harcamayı gösteriyor.' }
      ],
      model: [
        [{ c: 'The bar chart compares the number of international tourists who visited a coastal town in each of the four seasons in 2010 and 2020, while the line graph illustrates how much the average visitor spent per day over the same decade.', v: null }],
        [{ c: 'Overall, summer remained by far the busiest season, but visitor numbers became more evenly spread across the year, and daily spending per visitor rose steadily.', v: { parca: 0, kategori: 2 } }],
        [{ c: 'In 2010, the town received 60,000 visitors in summer, compared with only 10,000 in winter, 20,000 in autumn and 25,000 in spring.', v: { parca: 0, seri: 0 } }, { c: 'By 2020, the summer figure had fallen slightly to 55,000, whereas numbers in the other three seasons had all increased.', v: { parca: 0, seri: 1 } }, { c: 'The most significant growth was in autumn, where visitor numbers rose by 8,000 to 28,000, while the figures for spring and winter went up to 30,000 and 14,000 respectively.', v: { parca: 0, kategori: 3 } }],
        [{ c: 'Turning to spending, the average visitor spent £70 per day in 2010.', v: { parca: 1, nokta: [0, 0] } }, { c: 'This figure increased only marginally to £72 over the next two years, but then climbed more quickly, reaching £85 in 2016 and £96 by the end of the period, an overall rise of more than a third.', v: { parca: 1, seri: 0 } }]
      ],
      dil: ['while the line graph illustrates', 'by far the busiest', 'more evenly spread', 'had fallen slightly', 'respectively', 'Turning to …', 'increased only marginally', 'more than a third']
    }
  },
  {
    id: 'task1-surec2', bolum: 'task1', baslik: 'Süreç · Zeytinyağı üretimi', sira: 8,
    veri: {
      tur: 'surec', soru: 'The diagram below shows the stages in the production of olive oil. ' + ISTEM,
      grafik: { baslik: 'Producing olive oil', dongu: false, adimlar: [
        { ad: 'Harvesting', alt: 'olives picked in autumn', ikon: 'zeytin' },
        { ad: 'Transport', alt: 'taken to the mill within 24 hours', ikon: 'kamyon' },
        { ad: 'Washing', alt: 'leaves and dirt removed', ikon: 'su' },
        { ad: 'Crushing', alt: 'olives ground into a paste', ikon: 'kirma' },
        { ad: 'Mixing', alt: 'paste stirred slowly for 30–40 minutes', ikon: 'karis' },
        { ad: 'Separating', alt: 'oil separated from water and solids', ikon: 'ayir' },
        { ad: 'Storing', alt: 'kept in steel tanks to settle', ikon: 'tank' },
        { ad: 'Bottling', alt: 'filled into dark glass bottles', ikon: 'sise' }
      ] },
      ozellikler: [
        { tr: 'Süreç doğrusal (döngü değil): sekiz aşama, ağaçtan şişeye.', v: { adim: [0, 7] } },
        { tr: 'İlk yarı hazırlık: hasat, taşıma, yıkama.', v: { adim: [0, 1, 2] } },
        { tr: 'Asıl üretim: ezme, karıştırma, ayırma; sonra depolama ve şişeleme.', v: { adim: [3, 4, 5] } }
      ],
      overview: [
        { m: 'Overall, the production of olive oil is a linear process involving eight stages, from the harvesting of the olives to the bottling of the finished oil.', dogru: true, neden: 'Aşama sayısı, başlangıç, bitiş ve doğrusal olduğu: süreçte overview budur.' },
        { m: 'Overall, olive oil is produced in a continuous cycle in which waste is turned back into olives.', dogru: false, neden: 'Yanlış: süreç döngü değil, doğrusal.' },
        { m: 'Overall, the most important stage is washing, which takes the longest time.', dogru: false, neden: 'Yanlış: diyagram aşamaların süresini karşılaştırmıyor; görüş ekleme.' }
      ],
      model: [
        [{ c: 'The diagram illustrates the various stages involved in turning freshly harvested olives into bottled olive oil.', v: null }],
        [{ c: 'Overall, the production of olive oil is a linear process involving eight stages, from the harvesting of the olives to the bottling of the finished oil.', v: { adim: [0, 7] } }],
        [{ c: 'First, the olives are picked in autumn and are then transported to a mill, ideally within twenty-four hours.', v: { adim: [0, 1] } }, { c: 'On arrival, they are washed in order to remove leaves and dirt.', v: { adim: 2 } }, { c: 'After this, the clean olives are crushed until they form a thick paste.', v: { adim: 3 } }, { c: 'This paste is then stirred slowly for between thirty and forty minutes, a stage which allows small drops of oil to join together.', v: { adim: 4 } }],
        [{ c: 'Next, the oil is separated from the water and solid material that remain in the paste.', v: { adim: 5 } }, { c: 'Once this has been done, the oil is kept in large steel tanks so that any remaining particles can settle at the bottom.', v: { adim: 6 } }, { c: 'Finally, the oil is poured into dark glass bottles, which protect it from light, and it is ready to be sold to consumers.', v: { adim: 7 } }]
      ],
      dil: ['are picked / is crushed (passive)', 'First, … After this, … Next, … Finally, …', 'On arrival,', 'in order to remove', 'a stage which allows', 'Once this has been done,', 'so that …']
    }
  }
];

/* ============================================================ SPEAKING · ek */
const SPEAKING_EK = {
  part1: [
    { konu: 'Transport', sorular: ['How do you usually travel to work or school?', 'Is public transport good where you live?', 'Do you enjoy long journeys?', 'Would you like to cycle more often?'] },
    { konu: 'Sport', sorular: ['Do you play any sports?', 'What sports are popular in your country?', 'Did you do much sport at school?', 'Do you prefer watching or playing sport?'] },
    { konu: 'Friends', sorular: ['Do you have a lot of friends?', 'How often do you meet your friends?', 'What do you usually do together?', 'Is it easy to make new friends as an adult?'] },
    { konu: 'Shopping', sorular: ['Do you enjoy shopping?', 'Do you prefer shopping online or in shops?', 'What was the last thing you bought?', 'Are there any shops you visit regularly?'] }
  ],
  part2: [
    { id: 'seyahat', baslik: 'Describe a journey you remember well.', madde: ['where you were going', 'who you were with', 'what happened on the way'], son: 'and explain why you remember it so well.',
      part3: ['Why do people enjoy travelling?', 'Has tourism had a positive effect on your country?', 'Will people travel more or less in the future?', 'Is it better to travel alone or with others?'], not: [] },
    { id: 'ev', baslik: 'Describe your ideal home.', madde: ['where it would be', 'what it would look like', 'who you would live with'], son: 'and explain why it would be ideal for you.',
      part3: ['Is it better to rent or buy a home?', 'Why are houses so expensive in many cities?', 'How have homes changed over the last fifty years?', 'Should governments build more housing?'], not: [] },
    { id: 'karar', baslik: 'Describe a difficult decision you had to make.', madde: ['what the decision was', 'when you made it', 'how you decided'], son: 'and explain how you feel about the decision now.',
      part3: ['Do young people today have more choices than in the past?', 'Who should help young people make important decisions?', 'Why do some people find it hard to make decisions?', 'Is it ever right to change your mind?'], not: [] },
    { id: 'uygulama', baslik: 'Describe an app or website you use often.', madde: ['what it is', 'how you found it', 'what you use it for'], son: 'and explain why you find it useful.',
      part3: ['How has the internet changed the way people shop?', 'Should children\'s time online be limited?', 'Do you think people share too much personal information online?', 'What new technology will be important in the future?'], not: [] }
  ]
};

/* ============================================================ KELİME */
/* [kelime, tür, Türkçe, İngilizce tanım (özgün), örnek (özgün)] */
const DESTE = [
  { id: 'insan', ad: 'People', tr: 'İnsanlar ve kişilik', k: [
    ['ambitious', 'adj', 'hırslı, azimli', 'having a strong wish to succeed', 'She is ambitious and hopes to run her own company one day.'],
    ['reliable', 'adj', 'güvenilir', 'able to be trusted to do what is expected', 'He is the most reliable person on the team.'],
    ['outgoing', 'adj', 'dışa dönük, cana yakın', 'friendly and enjoying meeting new people', 'Outgoing students often make friends quickly.'],
    ['stubborn', 'adj', 'inatçı', 'refusing to change your opinion', 'My brother is too stubborn to admit he is wrong.'],
    ['considerate', 'adj', 'düşünceli, saygılı', 'careful not to upset or harm others', 'It was considerate of you to call before visiting.'],
    ['resilient', 'adj', 'dirençli, çabuk toparlanan', 'able to recover quickly from difficulties', 'Children are often more resilient than adults think.'],
    ['upbringing', 'n', 'yetiştirilme, terbiye', 'the way a child is cared for and taught', 'Her strict upbringing made her very disciplined.'],
    ['role model', 'n', 'örnek alınan kişi', 'a person whose behaviour others copy', 'Teachers can be powerful role models.'],
    ['generation gap', 'n', 'kuşak çatışması', 'differences in attitudes between young and old people', 'Technology has widened the generation gap.'],
    ['peer pressure', 'n', 'akran baskısı', 'influence from people of your own age', 'Teenagers may start smoking because of peer pressure.']
  ] },
  { id: 'saglik', ad: 'Health & Medicine', tr: 'Sağlık ve tıp', k: [
    ['sedentary', 'adj', 'hareketsiz', 'involving a lot of sitting and little exercise', 'A sedentary lifestyle increases the risk of heart disease.'],
    ['obesity', 'n', 'obezite', 'the state of being extremely overweight', 'Obesity rates have risen in many countries.'],
    ['diagnosis', 'n', 'teşhis', 'the identification of an illness', 'Early diagnosis makes treatment more effective.'],
    ['prevention', 'n', 'önleme', 'action taken to stop something from happening', 'Prevention is cheaper than cure.'],
    ['chronic', 'adj', 'kronik, süreğen', 'lasting for a long time', 'He suffers from chronic back pain.'],
    ['life expectancy', 'n', 'ortalama yaşam süresi', 'the average number of years a person is expected to live', 'Life expectancy has increased thanks to better healthcare.'],
    ['side effect', 'n', 'yan etki', 'an unwanted result of a medicine', 'Headaches are a common side effect of this drug.'],
    ['well-being', 'n', 'esenlik, iyi olma hâli', 'the state of being healthy and happy', 'Exercise improves both physical and mental well-being.'],
    ['nutritious', 'adj', 'besleyici', 'containing substances that help the body grow and stay healthy', 'Schools should provide nutritious meals.'],
    ['epidemic', 'n', 'salgın', 'a disease that spreads quickly among many people', 'The government acted quickly to stop the epidemic.']
  ] },
  { id: 'sosyal', ad: 'Social & Leisure', tr: 'Sosyal hayat ve boş zaman', k: [
    ['leisure', 'n', 'boş zaman', 'time when you are not working', 'People have less leisure time than they expected.'],
    ['pastime', 'n', 'hobi, eğlence', 'an activity done for pleasure', 'Gardening is a popular pastime among older people.'],
    ['community', 'n', 'topluluk', 'the people living in one area', 'The festival brings the whole community together.'],
    ['volunteer', 'v', 'gönüllü olarak çalışmak', 'to offer to do work without being paid', 'Many students volunteer at local charities.'],
    ['isolation', 'n', 'yalnızlık, yalıtılmışlık', 'the state of being alone or separated from others', 'Social isolation can harm mental health.'],
    ['spectator', 'n', 'seyirci', 'a person who watches an event', 'Thousands of spectators watched the final.'],
    ['unwind', 'v', 'gevşemek, rahatlamak', 'to relax after a period of work', 'I like to unwind by reading in the evening.'],
    ['socialise', 'v', 'sosyalleşmek', 'to spend time with other people for pleasure', 'Working from home leaves fewer chances to socialise.'],
    ['amenity', 'n', 'olanak, tesis', 'a useful or pleasant facility in a place', 'The town has excellent amenities, including a pool and a library.'],
    ['sociable', 'adj', 'girişken, arkadaş canlısı', 'enjoying being with other people', 'Dogs are sociable animals.']
  ] },
  { id: 'egitim', ad: 'Education', tr: 'Eğitim', k: [
    ['curriculum', 'n', 'müfredat', 'the subjects taught in a school or course', 'Coding has been added to the national curriculum.'],
    ['tuition', 'n', 'öğretim, okul ücreti', 'teaching, or the fee paid for it', 'University tuition fees have risen sharply.'],
    ['literacy', 'n', 'okuryazarlık', 'the ability to read and write', 'Adult literacy programmes help people find work.'],
    ['vocational', 'adj', 'mesleki', 'relating to skills for a particular job', 'Vocational courses prepare students for specific careers.'],
    ['assessment', 'n', 'değerlendirme', 'the process of judging a student\'s work', 'Continuous assessment reduces exam stress.'],
    ['discipline', 'n', 'disiplin', 'the practice of making people obey rules', 'Good discipline helps pupils learn.'],
    ['rote learning', 'n', 'ezberci öğrenme', 'learning by repeating something until it is memorised', 'Rote learning does not encourage critical thinking.'],
    ['critical thinking', 'n', 'eleştirel düşünme', 'the ability to analyse information and form judgements', 'Universities aim to develop critical thinking.'],
    ['drop out', 'v', 'okulu bırakmak', 'to leave school or a course before finishing', 'Some students drop out because of financial problems.'],
    ['scholarship', 'n', 'burs', 'money given to a student to pay for education', 'She won a scholarship to study abroad.']
  ] },
  { id: 'reklam', ad: 'Advertising', tr: 'Reklam', k: [
    ['consumer', 'n', 'tüketici', 'a person who buys goods or services', 'Consumers are increasingly concerned about the environment.'],
    ['persuade', 'v', 'ikna etmek', 'to make someone agree to do something', 'Advertisements try to persuade us to buy things we do not need.'],
    ['brand', 'n', 'marka', 'a product name made by a particular company', 'Young people are often loyal to certain brands.'],
    ['target', 'v', 'hedeflemek', 'to aim something at a particular group', 'Many adverts target children.'],
    ['misleading', 'adj', 'yanıltıcı', 'giving the wrong idea', 'Some health claims in adverts are misleading.'],
    ['endorse', 'v', 'desteklemek, reklamını yapmak', 'to publicly support a product', 'Famous athletes often endorse sports drinks.'],
    ['materialistic', 'adj', 'maddiyatçı', 'caring too much about money and possessions', 'Critics say advertising makes society materialistic.'],
    ['commercial', 'n', 'reklam filmi', 'an advertisement on television or radio', 'The commercial was shown during the football match.'],
    ['impulse buying', 'n', 'plansız alışveriş', 'buying something suddenly without planning', 'Supermarkets place sweets near the tills to encourage impulse buying.'],
    ['regulate', 'v', 'düzenlemek, denetlemek', 'to control something using rules', 'Governments should regulate advertising aimed at children.']
  ] },
  { id: 'seyahat', ad: 'Travel & places', tr: 'Seyahat ve yerler', k: [
    ['destination', 'n', 'varış yeri', 'the place someone is travelling to', 'Spain is a popular holiday destination.'],
    ['itinerary', 'n', 'gezi planı', 'a detailed plan of a journey', 'Our itinerary includes three cities in five days.'],
    ['landmark', 'n', 'simge yapı', 'a famous building or place that is easy to recognise', 'The tower is the city\'s best-known landmark.'],
    ['picturesque', 'adj', 'pitoresk, resim gibi', 'very pretty, especially in an old-fashioned way', 'We stayed in a picturesque village by the sea.'],
    ['overcrowded', 'adj', 'aşırı kalabalık', 'containing too many people', 'Popular beaches become overcrowded in August.'],
    ['ecotourism', 'n', 'ekoturizm', 'tourism that aims to protect the natural environment', 'Ecotourism can bring income to rural areas.'],
    ['off the beaten track', 'phr', 'turistik olmayan, sapa', 'far from the places most visitors go', 'We prefer places that are off the beaten track.'],
    ['accommodation', 'n', 'konaklama', 'a place to stay', 'Accommodation in the city centre is expensive.'],
    ['jet lag', 'n', 'saat farkı yorgunluğu', 'tiredness after a long flight across time zones', 'I always suffer from jet lag after flying to Asia.'],
    ['heritage', 'n', 'miras', 'buildings and traditions from the past', 'The old town is part of the country\'s cultural heritage.']
  ] },
  { id: 'hayvan', ad: 'Animals', tr: 'Hayvanlar', k: [
    ['habitat', 'n', 'yaşam alanı', 'the natural home of an animal or plant', 'Deforestation destroys the habitat of many species.'],
    ['endangered', 'adj', 'nesli tükenmekte olan', 'at risk of disappearing completely', 'The tiger is an endangered species.'],
    ['extinct', 'adj', 'nesli tükenmiş', 'no longer existing', 'Dinosaurs became extinct millions of years ago.'],
    ['predator', 'n', 'yırtıcı hayvan', 'an animal that hunts others', 'Foxes are natural predators of rabbits.'],
    ['captivity', 'n', 'esaret, kafes hayatı', 'the state of being kept in a closed space', 'Some animals live longer in captivity.'],
    ['domesticated', 'adj', 'evcilleştirilmiş', 'kept by humans as a pet or on a farm', 'Dogs were among the first domesticated animals.'],
    ['poaching', 'n', 'kaçak avcılık', 'illegal hunting of animals', 'Poaching is a major threat to elephants.'],
    ['conservation', 'n', 'koruma', 'the protection of nature', 'Conservation projects have saved several species.'],
    ['biodiversity', 'n', 'biyolojik çeşitlilik', 'the variety of living things in an area', 'Rainforests have extremely high biodiversity.'],
    ['migrate', 'v', 'göç etmek', 'to move to another region at a particular time of year', 'Many birds migrate south for the winter.']
  ] },
  { id: 'teknoloji', ad: 'Technology', tr: 'Teknoloji', k: [
    ['innovation', 'n', 'yenilik', 'a new idea, method or product', 'Innovation is essential for economic growth.'],
    ['automation', 'n', 'otomasyon', 'the use of machines to do work previously done by people', 'Automation may replace many factory jobs.'],
    ['obsolete', 'adj', 'modası geçmiş, kullanılmayan', 'no longer used because something newer exists', 'Fax machines are almost obsolete.'],
    ['user-friendly', 'adj', 'kullanımı kolay', 'easy to use or understand', 'The new app is very user-friendly.'],
    ['cutting-edge', 'adj', 'en son, en ileri', 'the most advanced available', 'The hospital uses cutting-edge equipment.'],
    ['privacy', 'n', 'gizlilik', 'the right to keep personal information secret', 'Social media raises concerns about privacy.'],
    ['addictive', 'adj', 'bağımlılık yapan', 'making people unable to stop doing something', 'Some games are designed to be addictive.'],
    ['breakthrough', 'n', 'çığır açan gelişme', 'an important discovery', 'Scientists have made a breakthrough in battery technology.'],
    ['rely on', 'v', 'güvenmek, bağımlı olmak', 'to need something in order to work or survive', 'We rely on our phones for almost everything.'],
    ['digital divide', 'n', 'dijital uçurum', 'the gap between people who have access to technology and those who do not', 'The digital divide affects poorer rural areas.']
  ] },
  { id: 'moda', ad: 'Fashion', tr: 'Moda', k: [
    ['trend', 'n', 'eğilim, moda', 'a general direction in which something is changing', 'Sustainable clothing is a growing trend.'],
    ['fast fashion', 'n', 'hızlı moda', 'cheap clothes produced quickly to follow trends', 'Fast fashion creates huge amounts of waste.'],
    ['outfit', 'n', 'kıyafet takımı', 'a set of clothes worn together', 'She bought a new outfit for the wedding.'],
    ['self-expression', 'n', 'kendini ifade etme', 'showing your personality through what you do', 'For many teenagers, clothes are a form of self-expression.'],
    ['second-hand', 'adj', 'ikinci el', 'previously owned by someone else', 'Second-hand clothes are becoming more popular.'],
    ['designer', 'adj', 'ünlü markalı', 'made by a famous fashion company', 'Designer handbags can cost thousands of pounds.'],
    ['conform', 'v', 'uymak', 'to behave in the same way as most people', 'Some students feel they must conform to fashion.'],
    ['textile', 'n', 'tekstil, kumaş', 'cloth or fabric', 'The textile industry uses a lot of water.'],
    ['uniform', 'n', 'üniforma', 'special clothes worn by members of a group', 'School uniforms reduce competition over clothes.'],
    ['timeless', 'adj', 'zamansız, eskimeyen', 'not affected by changes in fashion', 'A simple white shirt is timeless.']
  ] },
  { id: 'sehir', ad: 'City Life', tr: 'Şehir hayatı', k: [
    ['urbanisation', 'n', 'kentleşme', 'the movement of people from rural areas to cities', 'Rapid urbanisation puts pressure on housing.'],
    ['congestion', 'n', 'trafik sıkışıklığı', 'too much traffic in one place', 'Congestion is worst during rush hour.'],
    ['infrastructure', 'n', 'altyapı', 'basic systems such as roads, water and power', 'The city needs to invest in its infrastructure.'],
    ['commute', 'v', 'işe gidip gelmek', 'to travel regularly between home and work', 'I commute for an hour every morning.'],
    ['suburb', 'n', 'banliyö', 'an area on the edge of a city where people live', 'Many families move to the suburbs for more space.'],
    ['affordable', 'adj', 'uygun fiyatlı', 'cheap enough for most people to buy', 'There is a shortage of affordable housing.'],
    ['vibrant', 'adj', 'canlı, hareketli', 'full of energy and activity', 'The city has a vibrant nightlife.'],
    ['high-rise', 'adj', 'çok katlı', 'very tall, with many floors', 'High-rise flats now dominate the skyline.'],
    ['pedestrian', 'n', 'yaya', 'a person walking in the street', 'The centre has been closed to cars to protect pedestrians.'],
    ['anonymity', 'n', 'anonimlik, tanınmamak', 'the state of not being known by others', 'Some people enjoy the anonymity of big cities.']
  ] },
  { id: 'cevre', ad: 'Environment', tr: 'Çevre', k: [
    ['emissions', 'n', 'salımlar, emisyon', 'gases released into the air', 'Cars are a major source of carbon emissions.'],
    ['renewable', 'adj', 'yenilenebilir', 'able to be replaced naturally', 'Solar and wind are renewable sources of energy.'],
    ['deforestation', 'n', 'ormansızlaşma', 'the cutting down of large areas of forest', 'Deforestation contributes to climate change.'],
    ['sustainable', 'adj', 'sürdürülebilir', 'able to continue without harming the environment', 'We need more sustainable ways of farming.'],
    ['pollutant', 'n', 'kirletici', 'a substance that makes air, water or soil dirty', 'Factories release pollutants into rivers.'],
    ['carbon footprint', 'n', 'karbon ayak izi', 'the amount of carbon dioxide a person or activity produces', 'Flying less reduces your carbon footprint.'],
    ['drought', 'n', 'kuraklık', 'a long period without rain', 'The drought destroyed most of the crops.'],
    ['landfill', 'n', 'çöp sahası', 'a place where waste is buried', 'Most plastic ends up in landfill.'],
    ['depletion', 'n', 'tükenme', 'the reduction of something until little remains', 'The depletion of fish stocks worries scientists.'],
    ['mitigate', 'v', 'hafifletmek', 'to make something less harmful', 'Planting trees can help to mitigate climate change.']
  ] },
  { id: 'medya', ad: 'Media', tr: 'Medya', k: [
    ['broadcast', 'v', 'yayınlamak', 'to send out a programme on television or radio', 'The match was broadcast live around the world.'],
    ['censorship', 'n', 'sansür', 'the control of what can be published or shown', 'Censorship limits freedom of speech.'],
    ['bias', 'n', 'taraflılık, ön yargı', 'unfair support for one side', 'Readers should watch out for bias in news reports.'],
    ['coverage', 'n', 'haber kapsamı', 'the reporting of an event in the media', 'The election received wide coverage.'],
    ['tabloid', 'n', 'magazin gazetesi', 'a newspaper with short stories and many pictures', 'Tabloids often focus on celebrities.'],
    ['misinformation', 'n', 'yanlış bilgi', 'false information spread without being checked', 'Misinformation spreads quickly on social media.'],
    ['journalist', 'n', 'gazeteci', 'a person who writes news stories', 'Journalists must check their sources carefully.'],
    ['influencer', 'n', 'sosyal medya fenomeni', 'a person who affects others\' opinions online', 'Brands pay influencers to promote their products.'],
    ['headline', 'n', 'manşet', 'the title of a newspaper story', 'The headline was deliberately shocking.'],
    ['objective', 'adj', 'tarafsız, nesnel', 'based on facts rather than feelings', 'News reports should be objective.']
  ] }
];
const DEYIM = [
  ['a piece of cake', 'çok kolay', 'The interview was a piece of cake.'],
  ['once in a blue moon', 'çok nadiren', 'I only go to the cinema once in a blue moon.'],
  ['hit the books', 'sıkı ders çalışmak', 'I have to hit the books this weekend.'],
  ['under the weather', 'keyifsiz, biraz hasta', 'I stayed at home because I was under the weather.'],
  ['break the ice', 'buzları eritmek', 'A joke can help to break the ice.'],
  ['on the go', 'sürekli koşturmaca', 'Nurses are on the go all day.'],
  ['cost an arm and a leg', 'çok pahalı olmak', 'Concert tickets cost an arm and a leg.'],
  ['get the hang of', 'bir şeyin inceliğini kapmak', 'It took me a while to get the hang of driving.'],
  ['in the long run', 'uzun vadede', 'Learning a language pays off in the long run.'],
  ['keep in touch', 'iletişimi sürdürmek', 'We keep in touch through video calls.'],
  ['a breath of fresh air', 'ferahlatıcı bir yenilik', 'The new teacher was a breath of fresh air.'],
  ['call it a day', 'günü bitirmek, paydos etmek', 'We were tired, so we decided to call it a day.']
];
const KELIME = { id: 'kelime-1', bolum: 'kelime', baslik: 'Kelime desteleri · 12 konu', sira: 1, veri: { desteler: DESTE, deyim: DEYIM, not: 'Tanımlar ve örnek cümleler Acadex\'in kendi yazımıdır. Deyimler yalnız Speaking\'de doğal kullanılırsa puana katkı yapar.' } };

module.exports = { satirlar: [READING_2, LISTENING_2].concat(TASK1_EK, [KELIME]), SPEAKING_EK };
