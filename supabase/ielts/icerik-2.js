/* ==========================================================================
   ACADEX · IELTS içerik kaynağı 2 (supabase/ielts/icerik-2.js), 12.12.2026
   Listening deneme 1 (4 bölüm, 40 soru), Writing Task 2 (5 yazı tipi), Speaking (Part 1/2/3).
   YAYINA GİRMEZ: tools/ielts-veri.js SQL'e çevirir. İÇERİK ÖZGÜNDÜR; kişi, yer, kurum adları
   kurgusaldır. Kitaplar (Cambridge 19, Makkar, IELTSMaterial, 30 Cards) yalnız biçim şablonu.
   Listening senaryosu: { k: rol, t: transkriptte görünen metin, s?: sesli okunacak biçim } ya da
   { bekle: saniye, n?: ekranda not }. Roller veri.roller'de (cins, aksan, perde, hiz).
   ========================================================================== */
'use strict';

const ANL = 'anlatici';
function bek(sn, n) { return { bekle: sn, n: n || '' }; }

/* ============================================================ LISTENING */
const L1 = [
  { k: ANL, t: 'Part 1. You will hear a man phoning a community centre to ask about a course. First, you have some time to look at questions 1 to 10.' },
  bek(25, 'Questions 1–10 · soruları oku'),
  { k: ANL, t: 'Now listen carefully and answer questions 1 to 10.' },
  { k: 'kadin', t: 'Good morning, Riverside Community Centre, Helen speaking. How can I help you?' },
  { k: 'erkek', t: 'Oh, hello. I saw a leaflet about your photography courses and I\'d like to find out a bit more.' },
  { k: 'kadin', t: 'Of course. We run two at the moment: one for people who already have some experience, and one for beginners.' },
  { k: 'erkek', t: 'I\'ve only ever taken pictures on my phone, so I think the course for beginners would be the right one for me.' },
  { k: 'kadin', t: 'That\'s fine. I\'ll fill in an enquiry form for you, then. Can I take your name?' },
  { k: 'erkek', t: 'Yes, it\'s Daniel Hartley. That\'s H-A-R-T-L-E-Y.', s: 'Yes, it\'s Daniel Hartley. That\'s H. A. R. T. L. E. Y.' },
  { k: 'kadin', t: 'Thank you. And which day would suit you? The beginners\' group meets on Sunday mornings.' },
  { k: 'erkek', t: 'Sunday? Oh, I usually visit my parents on Sundays. Is there another option?' },
  { k: 'kadin', t: 'Let me check. Ah, yes, actually, from next term the beginners\' group is moving to Saturday mornings instead.' },
  { k: 'erkek', t: 'Saturday is much better, thanks. When does it start?' },
  { k: 'kadin', t: 'The first session is on the fourteenth of March, and the course lasts for six weeks.' },
  { k: 'erkek', t: 'Great. And how much does it cost? The leaflet said a hundred and twenty pounds.' },
  { k: 'kadin', t: 'That\'s the standard price, yes. But if you\'re a member of the centre, it\'s ninety-five pounds.' },
  { k: 'erkek', t: 'I joined the centre last year for the yoga classes, so I am a member.' },
  { k: 'kadin', t: 'Perfect, so ninety-five pounds for you. You\'ll need to bring your own camera, of course. A basic one is fine; you don\'t need anything expensive.' },
  { k: 'erkek', t: 'Should I bring anything else? A memory card, or a laptop?' },
  { k: 'kadin', t: 'No, we\'ll provide everything for editing the photos. Just bring a notebook, because the tutor gives quite a lot of tips that you\'ll want to write down.' },
  { k: 'erkek', t: 'OK. And where exactly do the classes take place?' },
  { k: 'kadin', t: 'In the art room. It used to be on the ground floor, but it\'s now on the second floor, next to the lift.' },
  { k: 'erkek', t: 'And is there anywhere to park? I\'ll probably come by car.' },
  { k: 'kadin', t: 'The car park at the front is quite small and fills up quickly, so I\'d suggest the larger one behind the library. It\'s free at weekends.' },
  { k: 'erkek', t: 'Behind the library. Got it.' },
  { k: 'kadin', t: 'Finally, can I have your postcode so that we can send you a confirmation letter?' },
  { k: 'erkek', t: 'Yes, it\'s BS4 7QJ.', s: 'Yes, it\'s B. S. four, seven. Q. J.' },
  { k: 'kadin', t: 'BS4 7QJ. Lovely. You should receive the letter within a week.', s: 'B. S. four, seven. Q. J. Lovely. You should receive the letter within a week.' },
  { k: ANL, t: 'That is the end of Part 1.' },
  bek(20, 'Part 1 cevaplarını gözden geçir')
];

const L2 = [
  { k: ANL, t: 'Part 2. You will hear a guide talking to a group of visitors at a wetland centre. First, you have some time to look at questions 11 to 20.' },
  bek(25, 'Questions 11–20 · soruları ve planı incele'),
  { k: ANL, t: 'Now listen and answer questions 11 to 20.' },
  { k: 'rehber', t: 'Good morning, everyone, and welcome to Hollow Marsh Wetland Centre. My name\'s Chris and I\'m one of the wardens here. Before you set off, I\'d like to tell you a little about the centre and how to find your way around.' },
  { k: 'rehber', t: 'Many visitors assume that this land was always farmland, and it\'s true that there were farms all around the area. But the site you\'re standing on was actually a gravel quarry until about thirty years ago. When the digging stopped, the pits filled with water, and that\'s how our lakes were formed.' },
  { k: 'rehber', t: 'People often ask me what the best thing to see is. A lot of visitors hope to spot otters, and we do have a family living here, but they\'re very shy and you\'d be lucky to see one. What really brings the crowds at this time of year is the thousands of geese that arrive from the north to spend the winter on our lakes.' },
  { k: 'rehber', t: 'As a charity, we depend a great deal on volunteers. We already have plenty of people helping to repair the paths, and our school groups are well looked after by our education team. What we\'re really short of at the moment is people to help with our weekly bird counts, so if you\'re interested, please speak to someone at the visitor centre.' },
  { k: 'rehber', t: 'Just a couple of rules. You\'re welcome to take as many photographs as you like, and dogs are allowed as long as they stay on a lead on the outer path. But please don\'t feed the birds. Bread, in particular, is very bad for them.' },
  { k: 'rehber', t: 'Now, if you look at the plan, I\'ll show you where everything is. You came in through the main entrance at the bottom, and the visitor centre is right in front of you.' },
  { k: 'rehber', t: 'If you need a coffee, the café is just behind the visitor centre, on the path that leads up to the lake, so you can\'t miss it.' },
  { k: 'rehber', t: 'The shop is immediately to the left of the entrance as you come in. And directly opposite the shop, on the right-hand side of the entrance, you\'ll find the first aid room.' },
  { k: 'rehber', t: 'For families, the children\'s play area is about halfway along the path on the left, the one that runs up the western side of the site.' },
  { k: 'rehber', t: 'If your children enjoy looking for insects and tiny water creatures, there\'s a pond-dipping platform at the north-west corner of the lake.' },
  { k: 'rehber', t: 'And finally, the best place to watch the geese is the bird hide. Follow the path all the way around to the far side of the lake. The hide is right in the middle of the northern shore, looking back across the water.' },
  { k: ANL, t: 'That is the end of Part 2.' },
  bek(20, 'Part 2 cevaplarını gözden geçir')
];

const L3 = [
  { k: ANL, t: 'Part 3. You will hear two students, Maya and Tom, discussing a research project on food waste. First, you have some time to look at questions 21 to 30.' },
  bek(25, 'Questions 21–30 · soruları oku'),
  { k: ANL, t: 'Now listen and answer questions 21 to 30.' },
  { k: 'maya', t: 'So, Tom, we need to decide which sources we\'re actually going to use for the food waste project.' },
  { k: 'tom', t: 'Right. Let\'s start with the government report. I think that should be our main source. It\'s recent and it has figures for every region.' },
  { k: 'maya', t: 'I agree. It\'s much more reliable than anything else we\'ve found.' },
  { k: 'tom', t: 'What about the supermarket website? They claim they\'ve cut their waste by forty per cent.' },
  { k: 'maya', t: 'Hmm, that sounds impressive, but they don\'t explain how they measured it. I think we need to check those figures against another source before we use them.' },
  { k: 'tom', t: 'Fair enough. Then there\'s the newspaper article about restaurants.' },
  { k: 'maya', t: 'It\'s interesting, but it was written in 2009. Things have changed so much since then that I don\'t think it\'s useful any more.' },
  { k: 'tom', t: 'OK, we\'ll leave that out. And the survey we did of our classmates?' },
  { k: 'maya', t: 'The results are a bit too detailed for the main text, but I\'d like to put the full tables in an appendix at the end.' },
  { k: 'tom', t: 'Good idea. Last one: the documentary we watched.' },
  { k: 'maya', t: 'Honestly, I\'m not sure whether we\'re allowed to cite a TV programme. Let\'s ask our tutor about that on Thursday.' },
  { k: 'tom', t: 'Fine. Now, about the survey itself. I think we had a couple of problems with it.' },
  { k: 'maya', t: 'Definitely. The main one was that only thirty-two people replied, which isn\'t very many.' },
  { k: 'tom', t: 'And some of the questions were confusing. Several people misunderstood what we meant by "waste", and included things like packaging.' },
  { k: 'maya', t: 'At least it didn\'t take long to collect the answers. Doing it online was really quick.' },
  { k: 'tom', t: 'True. And cost wasn\'t an issue either, since the software was free. So, what should we focus on in the presentation?' },
  { k: 'maya', t: 'I think we should spend less time on statistics and more on practical solutions. People remember examples better than numbers.' },
  { k: 'tom', t: 'Agreed. And who should we aim it at? I was thinking of local councils.' },
  { k: 'maya', t: 'Maybe, but our tutor said the audience would mainly be first-year students, so it makes more sense to aim it at people like them, at ordinary households.' },
  { k: 'tom', t: 'Good point. And how long do we have? Twenty minutes?' },
  { k: 'maya', t: 'Fifteen, actually, plus five minutes for questions. So we\'ll need to be strict about timing.' },
  { k: ANL, t: 'That is the end of Part 3.' },
  bek(20, 'Part 3 cevaplarını gözden geçir')
];

const L4 = [
  { k: ANL, t: 'Part 4. You will hear part of a lecture on bioluminescence. First, you have some time to look at questions 31 to 40.' },
  bek(30, 'Questions 31–40 · notları oku'),
  { k: ANL, t: 'Now listen and answer questions 31 to 40.' },
  { k: 'hoca', t: 'Good afternoon. Today I\'m going to talk about one of the most beautiful phenomena in the natural world: bioluminescence, or the ability of living things to produce their own light.' },
  { k: 'hoca', t: 'Let\'s begin with how it works. Bioluminescence is not like the light from a bulb, which comes from heat. Instead, the light is produced by a chemical reaction inside the organism. The key substance is usually called luciferin. When luciferin combines with oxygen, it gives off light, but this only happens efficiently with the help of an enzyme, which speeds the process up.' },
  { k: 'hoca', t: 'If you\'ve ever seen photographs of glowing sea creatures, you\'ll have noticed that most of them glow blue, or sometimes green. There\'s a simple reason for this. Blue light travels further through seawater than other colours, which are absorbed much more quickly. So for an animal living in the ocean, blue is the most useful colour to produce.' },
  { k: 'hoca', t: 'So why do animals produce light at all? The first reason is hunting. The best-known example is the anglerfish, which lives in the deep sea. It has a long spine on its head with a glowing lure at the end. Small fish swim towards the light, thinking it might be food, and are quickly eaten.' },
  { k: 'hoca', t: 'The second reason is defence, and here the methods are rather clever. Some squid have light-producing organs on their underside. When a predator looks up at them from below, the squid\'s light matches the faint sunlight coming from above, so its silhouette effectively disappears. This is known as counter-illumination.' },
  { k: 'hoca', t: 'Other animals take a more dramatic approach. Certain deep-sea shrimp, when attacked, release a glowing cloud into the water. The predator is confused by the sudden flash, and the shrimp escapes in the darkness.' },
  { k: 'hoca', t: 'The third use is communication. Tiny crustaceans called ostracods, for instance, produce patterns of light in the water, and scientists believe the males do this in order to attract a mate, rather like fireflies do on land.' },
  { k: 'hoca', t: 'Now, you don\'t need to visit the deep ocean to see bioluminescence. In some coastal areas, the water itself seems to glow at night. This is usually caused by microscopic organisms called dinoflagellates, which light up whenever the water is disturbed, for example by breaking waves, a boat, or even someone swimming.' },
  { k: 'hoca', t: 'On a much larger scale, sailors have reported for centuries seeing huge areas of glowing sea, which they called milky seas. For a long time scientists were sceptical, but these areas, caused by vast numbers of bacteria, have now been detected by satellites, some covering thousands of square kilometres.' },
  { k: 'hoca', t: 'Finally, bioluminescence has become an important tool in research. Genes for light-producing proteins, originally found in jellyfish, can be inserted into other organisms. This allows scientists to track cells as they move and divide, which has been extremely valuable in medical research.' },
  { k: ANL, t: 'That is the end of Part 4. You now have two minutes to check your answers.' }
];

const LISTENING_1 = {
  id: 'listening-1', bolum: 'listening', baslik: 'Listening · Deneme 1', sira: 1,
  veri: {
    soru: 40,
    roller: {
      anlatici: { ad: 'Anlatıcı', cins: 'e', aksan: 'en-GB', perde: .95, hiz: .95 },
      kadin: { ad: 'Helen', cins: 'k', aksan: 'en-GB', perde: 1.1, hiz: 1 },
      erkek: { ad: 'Daniel', cins: 'e', aksan: 'en-GB', perde: .9, hiz: 1 },
      rehber: { ad: 'Chris', cins: 'e', aksan: 'en-AU', perde: 1, hiz: 1 },
      maya: { ad: 'Maya', cins: 'k', aksan: 'en-US', perde: 1.15, hiz: 1.02 },
      tom: { ad: 'Tom', cins: 'e', aksan: 'en-GB', perde: .85, hiz: 1 },
      hoca: { ad: 'Lecturer', cins: 'k', aksan: 'en-GB', perde: 1, hiz: .95 }
    },
    metinler: [
      { no: 1, baslik: 'A course enquiry', ilk: 1, son: 10, senaryo: L1,
        gruplar: [
          { tip: 'bosluk', ilk: 1, son: 10, sinir: 2, bicim: 'not', yonerge: 'Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.',
            baslik: 'Riverside Community Centre · Course enquiry form', satirlar: [
              'Name: Daniel {1}',
              'Course: Photography for {2}',
              'Day: {3} mornings',
              'Start date: {4} March',
              'Length of course: {5} weeks',
              'Price for members: £{6}',
              'Bring: own camera and a {7}',
              'Room: art room, on the {8} floor',
              'Parking: car park behind the {9}',
              'Postcode: {10}'
            ] }
        ] },
      { no: 2, baslik: 'Hollow Marsh Wetland Centre', ilk: 11, son: 20, senaryo: L2,
        gruplar: [
          { tip: 'mcq', ilk: 11, son: 14, yonerge: 'Choose the correct letter, A, B or C.', maddeler: [
            { no: 11, soru: 'Before it became a wetland centre, the site was', secenekler: [['A', 'a farm.'], ['B', 'a quarry.'], ['C', 'an airfield.']] },
            { no: 12, soru: 'What attracts most visitors at this time of year?', secenekler: [['A', 'otters'], ['B', 'geese'], ['C', 'dragonflies']] },
            { no: 13, soru: 'The centre especially needs volunteers to', secenekler: [['A', 'guide school groups.'], ['B', 'repair the paths.'], ['C', 'count birds.']] },
            { no: 14, soru: 'Visitors are asked not to', secenekler: [['A', 'bring dogs.'], ['B', 'feed the birds.'], ['C', 'take photographs.']] }
          ] },
          { tip: 'plan', ilk: 15, son: 20, harfler: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], yonerge: 'Label the plan below. Write the correct letter, A–H, next to Questions 15–20.',
            plan: { baslik: 'Hollow Marsh Wetland Centre',
              sabit: [
                { ad: 'Lake', tip: 'su', x: 120, y: 40, w: 180, h: 110 },
                { ad: 'Visitor centre', tip: 'bina', x: 158, y: 214, w: 104, h: 34 },
                { ad: 'Entrance', tip: 'giris', x: 185, y: 278, w: 50, h: 18 },
                { ad: '', tip: 'yol', d: 'M210 278 V250 M210 214 V160 M60 270 H360 M60 270 V30 H360 V270' }
              ],
              harf: [
                { h: 'A', x: 120, y: 266 }, { h: 'B', x: 300, y: 266 }, { h: 'C', x: 40, y: 150 }, { h: 'D', x: 380, y: 150 },
                { h: 'E', x: 104, y: 46 }, { h: 'F', x: 316, y: 46 }, { h: 'G', x: 210, y: 22 }, { h: 'H', x: 210, y: 186 }
              ] },
            maddeler: [
              { no: 15, m: 'Café' }, { no: 16, m: 'Shop' }, { no: 17, m: 'First aid room' },
              { no: 18, m: 'Children\'s play area' }, { no: 19, m: 'Pond-dipping platform' }, { no: 20, m: 'Bird hide' }
            ] }
        ] },
      { no: 3, baslik: 'A food waste project', ilk: 21, son: 30, senaryo: L3,
        gruplar: [
          { tip: 'eslestir', ilk: 21, son: 25, yonerge: 'What do the students decide about each source? Choose FIVE answers from the box and write the correct letter, A–F, next to Questions 21–25.',
            kutuBaslik: 'Decisions', secenekler: [['A', 'use it as the main source'], ['B', 'check the figures first'], ['C', 'it is out of date'], ['D', 'put it in an appendix'], ['E', 'ask the tutor about it'], ['F', 'it is too expensive to access']],
            maddeler: [{ no: 21, m: 'the government report' }, { no: 22, m: 'the supermarket website' }, { no: 23, m: 'the newspaper article' }, { no: 24, m: 'the class survey' }, { no: 25, m: 'the documentary' }] },
          { tip: 'coklu', nolar: [26, 27], sayi: 2, yonerge: 'Choose TWO letters, A–E.', soru: 'Which TWO problems did the students have with their survey?', secenekler: [
            ['A', 'It took too long to collect the answers.'], ['B', 'Not enough people responded.'], ['C', 'The software was expensive.'], ['D', 'Some questions were unclear.'], ['E', 'Too many people gave the same answers.']] },
          { tip: 'mcq', ilk: 28, son: 30, yonerge: 'Choose the correct letter, A, B or C.', maddeler: [
            { no: 28, soru: 'In the presentation, the students will focus mainly on', secenekler: [['A', 'statistics.'], ['B', 'practical solutions.'], ['C', 'the history of the problem.']] },
            { no: 29, soru: 'The presentation will be aimed at', secenekler: [['A', 'local councils.'], ['B', 'supermarkets.'], ['C', 'ordinary households.']] },
            { no: 30, soru: 'How long will the presentation itself last?', secenekler: [['A', '15 minutes'], ['B', '20 minutes'], ['C', '25 minutes']] }
          ] }
        ] },
      { no: 4, baslik: 'Bioluminescence', ilk: 31, son: 40, senaryo: L4,
        gruplar: [
          { tip: 'bosluk', ilk: 31, son: 40, sinir: 1, bicim: 'not', yonerge: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
            baslik: 'Bioluminescence', satirlar: [
              'Light is produced by a chemical {31} inside the organism.',
              'Luciferin gives off light with oxygen, helped by an {32}.',
              'Most marine light is {33}, because this colour travels furthest in water.',
              'Hunting: the anglerfish uses a glowing {34} to attract small fish.',
              'Defence: some squid produce light underneath to hide their {35}.',
              'Some deep-sea shrimp release a glowing {36} to confuse predators.',
              'Communication: male ostracods produce light to attract a {37}.',
              'Dinoflagellates glow when the water is {38}.',
              'Huge "milky seas" have been detected by {39}.',
              'Research: light-producing genes help scientists {40} cells.'
            ] }
        ] }
    ]
  },
  anahtar: {
    cevap: {
      1: ['Hartley'], 2: ['beginners'], 3: ['Saturday'], 4: ['14', '14th', 'fourteenth'], 5: ['6', 'six'], 6: ['95', 'ninety-five'],
      7: ['notebook'], 8: ['second', '2nd'], 9: ['library'], 10: ['BS4 7QJ', 'BS47QJ'],
      11: ['B'], 12: ['B'], 13: ['C'], 14: ['B'], 15: ['H'], 16: ['A'], 17: ['B'], 18: ['C'], 19: ['E'], 20: ['G'],
      21: ['A'], 22: ['B'], 23: ['C'], 24: ['D'], 25: ['E'],
      26: { set: ['B', 'D'], nolar: [26, 27] }, 27: { set: ['B', 'D'], nolar: [26, 27] },
      28: ['B'], 29: ['C'], 30: ['A'],
      31: ['reaction'], 32: ['enzyme'], 33: ['blue'], 34: ['lure'], 35: ['silhouette'], 36: ['cloud'], 37: ['mate'], 38: ['disturbed'], 39: ['satellites'], 40: ['track']
    },
    kanit: {
      1: { m: 1, s: 'Daniel Hartley. That\'s H-A-R-T-L-E-Y' }, 2: { m: 1, s: 'the course for beginners would be the right one for me' },
      3: { m: 1, s: 'from next term the beginners\' group is moving to Saturday mornings instead' }, 4: { m: 1, s: 'The first session is on the fourteenth of March' },
      5: { m: 1, s: 'the course lasts for six weeks' }, 6: { m: 1, s: 'if you\'re a member of the centre, it\'s ninety-five pounds' },
      7: { m: 1, s: 'Just bring a notebook' }, 8: { m: 1, s: 'it\'s now on the second floor' }, 9: { m: 1, s: 'the larger one behind the library' }, 10: { m: 1, s: 'Yes, it\'s BS4 7QJ.' },
      11: { m: 2, s: 'was actually a gravel quarry until about thirty years ago' }, 12: { m: 2, s: 'the thousands of geese that arrive from the north' },
      13: { m: 2, s: 'people to help with our weekly bird counts' }, 14: { m: 2, s: 'please don\'t feed the birds' },
      15: { m: 2, s: 'the café is just behind the visitor centre, on the path that leads up to the lake' }, 16: { m: 2, s: 'The shop is immediately to the left of the entrance' },
      17: { m: 2, s: 'on the right-hand side of the entrance, you\'ll find the first aid room' }, 18: { m: 2, s: 'halfway along the path on the left, the one that runs up the western side' },
      19: { m: 2, s: 'there\'s a pond-dipping platform at the north-west corner of the lake' }, 20: { m: 2, s: 'The hide is right in the middle of the northern shore' },
      21: { m: 3, s: 'I think that should be our main source' }, 22: { m: 3, s: 'we need to check those figures against another source before we use them' },
      23: { m: 3, s: 'it was written in 2009' }, 24: { m: 3, s: 'I\'d like to put the full tables in an appendix at the end' }, 25: { m: 3, s: 'Let\'s ask our tutor about that on Thursday' },
      26: { m: 3, s: 'only thirty-two people replied' }, 27: { m: 3, s: 'some of the questions were confusing' },
      28: { m: 3, s: 'spend less time on statistics and more on practical solutions' }, 29: { m: 3, s: 'aim it at people like them, at ordinary households' }, 30: { m: 3, s: 'Fifteen, actually, plus five minutes for questions' },
      31: { m: 4, s: 'the light is produced by a chemical reaction inside the organism' }, 32: { m: 4, s: 'with the help of an enzyme' }, 33: { m: 4, s: 'Blue light travels further through seawater than other colours' },
      34: { m: 4, s: 'a glowing lure at the end' }, 35: { m: 4, s: 'its silhouette effectively disappears' }, 36: { m: 4, s: 'release a glowing cloud into the water' },
      37: { m: 4, s: 'in order to attract a mate' }, 38: { m: 4, s: 'light up whenever the water is disturbed' }, 39: { m: 4, s: 'have now been detected by satellites' }, 40: { m: 4, s: 'This allows scientists to track cells' }
    },
    aciklama: {
      1: 'İsimler harf harf söylenir: H-A-R-T-L-E-Y. Yazım hatası puan götürür; harfleri duyarken yaz.',
      2: '"for beginners": konuşmada önce iki kurs sayılıyor, Daniel deneyimsiz olduğu için başlangıç kursunu seçiyor.',
      3: 'TUZAK: önce Sunday deniyor, sonra "moving to Saturday mornings instead" diye düzeltiliyor. Düzeltilen bilgiyi yaz.',
      4: '"the fourteenth of March": 14 ya da 14th kabul. Tarihlerde sayı yazmak hem hızlı hem güvenli.',
      5: '"six weeks": rakamla 6 yazmak kelime sınırını korur.',
      6: 'TUZAK: 120 sterlin standart fiyat; üyeler 95 ödüyor ve Daniel üye.',
      7: 'Hafıza kartı ve dizüstü sayılıyor ama gerekmiyor; getirilecek tek şey "notebook".',
      8: 'TUZAK: oda eskiden zemin kattaydı ("used to be on the ground floor"), şimdi ikinci katta.',
      9: 'Ön otopark küçük; önerilen büyük otopark kütüphanenin arkasında.',
      10: 'Posta kodu harf ve rakam karışık söylenir: BS4 7QJ. Boşluklu ya da boşluksuz kabul.',
      11: 'TUZAK: çiftlikten söz ediliyor (çevrede çiftlikler var) ama alan bir çakıl ocağıymış (quarry).',
      12: 'Su samurlarını (otters) görmek zor; asıl kalabalığı kışlamaya gelen kazlar (geese) getiriyor.',
      13: 'Yol onarımı ve okul grupları için yeterince kişi var; eksik olan kuş sayımı gönüllüleri.',
      14: 'Fotoğraf serbest, köpek tasmalıysa serbest; yasak olan kuşları beslemek.',
      15: 'Kafe, ziyaretçi merkezinin hemen arkasında, göle çıkan yolun üzerinde: H.',
      16: 'Dükkân, girişten girince hemen solda: A.',
      17: 'İlk yardım, dükkânın tam karşısında, girişin sağında: B.',
      18: 'Çocuk oyun alanı, sol (batı) yolun yarısında: C.',
      19: 'Su canlısı inceleme platformu gölün kuzeybatı köşesinde: E.',
      20: 'Kuş gözlem kulübesi gölün kuzey kıyısının tam ortasında: G.',
      21: 'Hükümet raporu güncel ve güvenilir: ana kaynak (A).',
      22: 'Süpermarketin %40 iddiası ölçüm yöntemi belirsiz: önce rakamları doğrula (B).',
      23: '2009\'da yazılmış, artık geçerli değil: eski (C).',
      24: 'Anket tabloları ana metin için fazla ayrıntılı: ek bölüme (D).',
      25: 'Belgeselin kaynak gösterilip gösterilemeyeceğini bilmiyorlar: hocaya sor (E). F hiç söylenmiyor.',
      26: 'Yalnız 32 kişi cevap verdi: yeterli katılım yok (B).',
      27: 'Bazı sorular kafa karıştırıcıydı ("waste" yanlış anlaşıldı): sorular belirsiz (D). A ve C için tersi söyleniyor.',
      28: '"less time on statistics and more on practical solutions": pratik çözümler (B).',
      29: 'TUZAK: Tom yerel yönetimleri öneriyor ama Maya dinleyicilerin öğrenci olduğunu söyleyip sıradan hane halklarını seçiyor (C).',
      30: 'Tom 20 diyor; Maya düzeltiyor: 15 dakika + 5 dakika soru. Sunumun kendisi 15 dakika (A).',
      31: '"chemical reaction": "chemical" notta verilmiş, eksik kelime "reaction".',
      32: '"with the help of an enzyme": boşluktan önceki "an" sesli harfle başlayan kelimeyi işaret ediyor.',
      33: 'Mavi ışık deniz suyunda en uzağa gidiyor.',
      34: '"a glowing lure": "glowing" notta var, boşluğa "lure" (yem).',
      35: '"its silhouette effectively disappears": karşı aydınlatma ile siluet gizlenir.',
      36: '"release a glowing cloud": parlayan bir bulut.',
      37: '"to attract a mate": eş çekmek için.',
      38: '"whenever the water is disturbed": su hareketlendiğinde (dalga, tekne, yüzücü).',
      39: '"detected by satellites": çoğul eki önemli; "satellite" yanlış sayılır.',
      40: '"to track cells": hücreleri izlemek. Not "help scientists ___ cells" fiil istiyor.'
    }
  }
};

/* ============================================================ TASK 2 */
const ROL = { giris: 'Giriş', tez: 'Tez', konu: 'Konu cümlesi', aciklama: 'Açıklama', ornek: 'Örnek', sonuc: 'Sonuç', karsi: 'Karşı görüş' };
const TASK2 = [
  {
    id: 'task2-gorus', bolum: 'task2', baslik: 'Görüş · Uzaktan çalışma', sira: 1,
    veri: {
      tur: 'gorus', turAd: 'Görüş (agree/disagree)',
      soru: 'Some people believe that working from home will soon replace working in an office for most employees. To what extent do you agree or disagree?',
      cozum: { konu: 'working from home', gorev: 'To what extent do you agree or disagree?', anahtar: ['working from home', 'replace', 'office', 'most employees', 'soon'],
        not: '"To what extent" senden net bir pozisyon ister: tamamen katılıyorum, tamamen katılmıyorum ya da kısmen. Pozisyonu girişte söyle ve sonuna kadar değiştirme. "most" ve "soon" kelimeleri iddiayı güçlendiriyor; bunlara karşı çıkmak kolay.' },
      fikir: { lehte: ['Video görüşme ve bulut yazılımları ofisi gereksiz kılıyor', 'Şirketler kira masrafından tasarruf ediyor', 'Çalışanlar yol süresinden kurtuluyor'], aleyhte: ['Birçok iş fiziksel (sağlık, üretim, perakende)', 'Yüz yüze iş birliği ve yeni çalışanların öğrenmesi', 'Evde yalnızlık ve iş-özel hayat sınırının kaybolması'] },
      pozisyon: 'Kısmen katılmıyorum: uzaktan çalışma büyüyecek ama ofisin yerini alamayacak.',
      model: [
        [{ c: 'Since the pandemic, many companies have allowed their staff to work remotely, and some commentators predict that the traditional office will soon disappear.', r: 'giris' }, { c: 'While I accept that working from home will continue to grow, I disagree that it will replace the office for most employees.', r: 'tez' }],
        [{ c: 'Admittedly, there are strong reasons why remote work has become popular.', r: 'konu' }, { c: 'Video calls and cloud-based software mean that many office tasks can now be completed anywhere, and employees save the time and money they once spent commuting.', r: 'aciklama' }, { c: 'Employers also benefit, since a smaller office means lower rent, and they can recruit talented staff who live too far away to travel to the office every day.', r: 'aciklama' }, { c: 'For instance, several large technology firms have reduced their office space significantly in recent years.', r: 'ornek' }],
        [{ c: 'However, there are several reasons why the office is unlikely to disappear.', r: 'konu' }, { c: 'Firstly, a large proportion of jobs, such as those in healthcare, manufacturing and retail, simply cannot be done from a kitchen table.', r: 'aciklama' }, { c: 'Secondly, even in office-based professions, face-to-face contact remains valuable: new employees learn far more quickly by watching experienced colleagues, and creative ideas often emerge from informal conversations.', r: 'aciklama' }, { c: 'Finally, many people who work alone at home report feeling isolated and find it difficult to separate their working life from their private life, which can eventually lead to stress and lower productivity.', r: 'aciklama' }],
        [{ c: 'In conclusion, although remote working is here to stay, I believe that the most likely future is a hybrid model in which employees divide their time between home and the office, rather than one in which the office is abandoned altogether.', r: 'sonuc' }]
      ],
      dil: ['While I accept that …, I disagree that …', 'Admittedly, …', 'However, there are several reasons why …', 'Firstly, … Secondly, … Finally, …', 'such as …', 'For instance, …', 'In conclusion, although …, I believe that …']
    }
  },
  {
    id: 'task2-tartisma', bolum: 'task2', baslik: 'Tartışma · Üniversite ve meslek', sira: 2,
    veri: {
      tur: 'tartisma', turAd: 'Tartışma (discuss both views)',
      soru: 'Some people think that the main purpose of university education is to prepare students for employment. Others believe that university should help students develop their knowledge and thinking for its own sake. Discuss both views and give your own opinion.',
      cozum: { konu: 'the purpose of university education', gorev: 'Discuss both views and give your own opinion.', anahtar: ['main purpose', 'prepare for employment', 'knowledge and thinking', 'for its own sake', 'both views', 'own opinion'],
        not: 'Üç iş var: birinci görüşü anlat, ikinci görüşü anlat, kendi görüşünü söyle. Görüşünü yalnız sonuçta değil girişte de belirt. Her görüşe ayrı paragraf ver.' },
      fikir: { lehte: ['Öğrenim pahalı, öğrenci iş bekliyor', 'İşverenler hazır beceri istiyor', 'Ekonomi nitelikli iş gücü istiyor'], aleyhte: ['Eleştirel düşünme her meslekte işe yarar', 'Meslekler değişiyor; bugünün becerisi yarın eskir', 'Bilgi kendi başına değerli; toplum için araştırma'] },
      pozisyon: 'İkisi de gerekli; ama eleştirel düşünme uzun vadede daha değerli.',
      model: [
        [{ c: 'People hold different views about what universities are for.', r: 'giris' }, { c: 'In this essay, I will discuss both the idea that higher education should prepare students for work and the idea that it should develop knowledge for its own sake, before explaining why I believe the second aim is ultimately more important, although the two are closely connected.', r: 'tez' }],
        [{ c: 'On the one hand, there are clear arguments for focusing on employment.', r: 'konu' }, { c: 'University study is expensive, and many students and their families expect a good job at the end of it.', r: 'aciklama' }, { c: 'Employers, too, often complain that graduates lack practical skills, and countries need well-trained engineers, nurses and teachers in order to grow.', r: 'aciklama' }, { c: 'From this perspective, courses that include work placements and industry projects are simply a sensible use of time and money.', r: 'aciklama' }],
        [{ c: 'On the other hand, others argue that a university should be more than a training centre.', r: 'konu' }, { c: 'Subjects such as history or philosophy teach students to analyse evidence, question assumptions and express complex ideas clearly.', r: 'aciklama' }, { c: 'These abilities are useful in almost any profession, and they are less likely to become outdated than specific technical skills, which can be replaced by new technology within a few years.', r: 'aciklama' }, { c: 'Moreover, much of the research that has transformed society began as curiosity rather than as a plan to make money.', r: 'ornek' }],
        [{ c: 'In conclusion, while preparing students for work is a legitimate goal, I believe that the development of independent thinking should remain at the heart of university education, because it is this that best prepares graduates for a working world that is constantly changing.', r: 'sonuc' }]
      ],
      dil: ['People hold different views about …', 'In this essay, I will discuss …', 'On the one hand, …', 'On the other hand, others argue that …', 'From this perspective, …', 'Moreover, …', 'In conclusion, while …, I believe that …']
    }
  },
  {
    id: 'task2-avantaj', bolum: 'task2', baslik: 'Avantaj/dezavantaj · Yaşlı nüfus', sira: 3,
    veri: {
      tur: 'avantaj', turAd: 'Avantaj ve dezavantaj',
      soru: 'In many countries, people are living longer than ever before. Do the advantages of this development outweigh the disadvantages?',
      cozum: { konu: 'people living longer', gorev: 'Do the advantages outweigh the disadvantages?', anahtar: ['living longer', 'advantages', 'outweigh', 'disadvantages'],
        not: '"Outweigh" sorusu bir karar ister: avantajlar mı ağır basıyor, dezavantajlar mı? Hem avantajları hem dezavantajları yaz ama cevabını girişte ve sonuçta açıkça ver.' },
      fikir: { lehte: ['Daha çok aile zamanı, torunlarla ilişki', 'Deneyim ve bilgi topluma aktarılıyor', 'Gönüllülük ve uzun çalışma hayatı'], aleyhte: ['Emeklilik ve sağlık harcamaları artıyor', 'Bakım yükü ailelere düşüyor', 'Çalışan nüfus oranı azalıyor'] },
      pozisyon: 'Avantajlar ağır basıyor, yeter ki politikalar uyum sağlasın.',
      model: [
        [{ c: 'Thanks to improvements in medicine and living standards, average life expectancy has risen considerably in most parts of the world.', r: 'giris' }, { c: 'Although this trend creates some serious economic challenges, I believe that its advantages are greater, provided that societies adapt sensibly.', r: 'tez' }],
        [{ c: 'The main disadvantage of an ageing population is financial.', r: 'konu' }, { c: 'As people live longer, governments must pay pensions for more years, and spending on healthcare increases, since older people tend to need more medical treatment.', r: 'aciklama' }, { c: 'At the same time, the proportion of people of working age, whose taxes fund these services, is falling, so each worker has to support a growing number of retired people.', r: 'aciklama' }, { c: 'Families may also come under pressure if adult children have to care for elderly parents while raising their own children, often at the same time as working full-time.', r: 'aciklama' }],
        [{ c: 'Nevertheless, the benefits of longer lives are considerable.', r: 'konu' }, { c: 'Most obviously, people have more time to spend with their families, and grandparents often play an important role in raising grandchildren, which allows parents to work.', r: 'aciklama' }, { c: 'Older people also have a wealth of experience, and many continue to contribute to society through part-time work or volunteering.', r: 'aciklama' }, { c: 'For example, retired doctors and teachers frequently mentor younger professionals, passing on knowledge that would otherwise be lost.', r: 'ornek' }, { c: 'Many of the economic problems, moreover, can be reduced by gradually raising the retirement age as people stay healthy for longer.', r: 'karsi' }],
        [{ c: 'In conclusion, while an ageing population puts pressure on public finances, these difficulties can be managed, and the social and personal benefits of longer, healthier lives clearly outweigh them.', r: 'sonuc' }]
      ],
      dil: ['Thanks to …', 'Although this trend creates …, I believe that …', 'provided that …', 'The main disadvantage of … is …', 'Nevertheless, the benefits of … are considerable.', 'Most obviously, …', '… clearly outweigh them.']
    }
  },
  {
    id: 'task2-sorun', bolum: 'task2', baslik: 'Sorun/çözüm · Şehir trafiği', sira: 4,
    veri: {
      tur: 'sorun', turAd: 'Sorun ve çözüm',
      soru: 'Traffic congestion is becoming a serious problem in many large cities. What are the main causes of this problem, and what measures could be taken to solve it?',
      cozum: { konu: 'traffic congestion in large cities', gorev: 'What are the main causes, and what measures could be taken?', anahtar: ['traffic congestion', 'large cities', 'main causes', 'measures', 'solve'],
        not: 'İki soru var: nedenler ve çözümler. Biri nedenlere, biri çözümlere iki gövde paragrafı yaz. En iyi yazılarda her çözüm bir nedene karşılık gelir.' },
      fikir: { lehte: ['Nüfus artışı ve banliyöler', 'Yetersiz toplu taşıma', 'Araba sahipliğinin ucuzlaması'], aleyhte: ['Toplu taşımaya yatırım', 'Yoğun saat ücreti (congestion charge)', 'Esnek çalışma saatleri, bisiklet yolları'] },
      pozisyon: 'Sorun-çözüm yazısında görüş zorunlu değil; ama en etkili çözümü belirtmek iyi olur.',
      model: [
        [{ c: 'In many major cities, roads are increasingly crowded, and journeys that once took minutes can now take hours.', r: 'giris' }, { c: 'This essay will examine the main reasons for this problem and suggest some practical measures that could reduce it.', r: 'tez' }],
        [{ c: 'There are two principal causes of traffic congestion.', r: 'konu' }, { c: 'The first is rapid urban growth: as cities attract more residents and jobs, more people need to travel, and many live in suburbs far from where they work.', r: 'aciklama' }, { c: 'The second is a lack of good alternatives to the car.', r: 'aciklama' }, { c: 'Where buses are slow and unreliable, and trains do not reach outer districts, people have little choice but to drive, so the number of vehicles on the roads continues to rise.', r: 'aciklama' }],
        [{ c: 'Several measures could help to tackle this problem.', r: 'konu' }, { c: 'Most importantly, governments should invest in fast, frequent and affordable public transport, such as metro lines and dedicated bus lanes, so that leaving the car at home becomes a realistic option.', r: 'aciklama' }, { c: 'In addition, charging drivers to enter the city centre at peak times can discourage unnecessary journeys.', r: 'aciklama' }, { c: 'For example, cities that have introduced such charges have seen significant falls in central traffic and noticeable improvements in air quality.', r: 'ornek' }, { c: 'Finally, encouraging flexible working hours and safe cycle lanes would spread journeys more evenly across the day and give people a healthy alternative to driving for short trips.', r: 'aciklama' }],
        [{ c: 'In conclusion, congestion is largely caused by growing urban populations and poor public transport, and the most effective solution is to combine better transport services with measures that make driving into the centre less attractive.', r: 'sonuc' }]
      ],
      dil: ['This essay will examine … and suggest …', 'There are two principal causes of …', 'The first is … The second is …', 'have little choice but to …', 'Several measures could help to tackle …', 'Most importantly, … should …', 'In addition, …']
    }
  },
  {
    id: 'task2-ikili', bolum: 'task2', baslik: 'İki soru · Okuma alışkanlığı', sira: 5,
    veri: {
      tur: 'ikili', turAd: 'İki soruluk (two-part question)',
      soru: 'Nowadays, fewer young people read books for pleasure than in the past. Why is this happening? Is this a positive or negative development?',
      cozum: { konu: 'young people reading fewer books for pleasure', gorev: 'Why is this happening? Is this positive or negative?', anahtar: ['fewer young people', 'read books', 'for pleasure', 'why', 'positive or negative'],
        not: 'İki ayrı soru, iki ayrı gövde paragrafı. İlki nedenleri açıklar, ikincisi değerlendirme yapar (olumlu mu olumsuz mu). İkinci soruya net cevap ver.' },
      fikir: { lehte: ['Telefon, sosyal medya, video oyunları', 'Ders yükü ve sınav baskısı', 'Kısa içeriğe alışma'], aleyhte: ['Derin okuma ve odaklanma kaybı', 'Kelime dağarcığı ve empati', 'Ama gençler başka biçimlerde çok okuyor'] },
      pozisyon: 'Çoğunlukla olumsuz, çünkü uzun metinle kazanılan beceriler kayboluyor.',
      model: [
        [{ c: 'It is often said that young people today spend far less time reading books for enjoyment than previous generations did.', r: 'giris' }, { c: 'In my view, this change is mainly the result of digital technology, and it is, on balance, a negative development.', r: 'tez' }],
        [{ c: 'The most significant reason for this trend is the competition from screens.', r: 'konu' }, { c: 'Smartphones offer an endless supply of short videos, games and social media, all of which provide instant entertainment and require far less effort than a novel.', r: 'aciklama' }, { c: 'In addition, many teenagers face heavy academic workloads, so when they finally have free time, they prefer activities that feel relaxing and social.', r: 'aciklama' }, { c: 'As a result, reading a long book can seem slow and old-fashioned by comparison, especially to children who have grown up with a phone in their hand.', r: 'aciklama' }],
        [{ c: 'Some would argue that this is not a problem, since young people still read a great deal online, from news articles to messages and blogs.', r: 'karsi' }, { c: 'However, I believe the decline is worrying, for two main reasons.', r: 'konu' }, { c: 'Reading books develops the ability to concentrate for long periods and to follow complex arguments, skills that short online texts do not build.', r: 'aciklama' }, { c: 'Books also expose readers to a richer vocabulary and, in the case of fiction, help them understand the feelings and experiences of people very different from themselves.', r: 'aciklama' }],
        [{ c: 'In conclusion, young people are reading fewer books mainly because digital entertainment is more immediate and accessible, and although they still read in other forms, the loss of sustained reading is likely to have negative effects on their concentration and understanding.', r: 'sonuc' }]
      ],
      dil: ['It is often said that …', 'In my view, this change is mainly the result of …', 'The most significant reason for this trend is …', 'As a result, …', 'Some would argue that …, since …', 'However, I believe …', 'In conclusion, … mainly because …']
    }
  }
];

/* ============================================================ SPEAKING */
const SPEAKING = {
  id: 'speaking-1', bolum: 'speaking', baslik: 'Speaking · Konu bankası 1', sira: 1,
  veri: {
    part1: [
      { konu: 'Hometown', sorular: ['Where is your hometown?', 'What do you like most about it?', 'Has your hometown changed much in recent years?', 'Would you like to live there in the future?'] },
      { konu: 'Work or study', sorular: ['Do you work or are you a student?', 'Why did you choose this subject or job?', 'What is the most difficult part of it?', 'What would you like to do in the future?'] },
      { konu: 'Weekends', sorular: ['What do you usually do at the weekend?', 'Do you prefer to stay at home or go out?', 'Did you do anything special last weekend?', 'Are weekends different now from when you were a child?'] },
      { konu: 'Music', sorular: ['What kind of music do you like?', 'Do you listen to music while you study or work?', 'Have you ever learned to play an instrument?', 'Is live music popular in your country?'] },
      { konu: 'Food', sorular: ['What is your favourite food?', 'Do you prefer eating at home or in restaurants?', 'Can you cook?', 'Has your diet changed since you were younger?'] },
      { konu: 'Mobile phones', sorular: ['How often do you use your phone?', 'What do you mainly use it for?', 'Do you think you use it too much?', 'Would you find it difficult to live without a phone?'] },
      { konu: 'Weather', sorular: ['What is the weather usually like where you live?', 'What is your favourite season?', 'Does the weather affect your mood?', 'Do you check the weather forecast?'] },
      { konu: 'Reading', sorular: ['Do you enjoy reading?', 'What kinds of things do you read?', 'Do you prefer paper books or e-books?', 'Did you read a lot as a child?'] }
    ],
    part2: [
      { id: 'yer', baslik: 'Describe a place you visited that was very peaceful.', madde: ['where it was', 'when you went there', 'what you did there'], son: 'and explain why it felt so peaceful.',
        part3: ['Why do many people find cities stressful?', 'Is it important for cities to have green spaces? Why?', 'Do you think people today have less free time than in the past?', 'How can people reduce stress in their daily lives?'],
        not: ['dağ evi / sahil / kütüphane', 'geçen yaz, arkadaşlarla', 'yürüyüş, kitap, telefon yok', 'sessizlik, doğa sesi, acele yok'] },
      { id: 'beceri', baslik: 'Describe a skill you learned that took a long time to master.', madde: ['what the skill was', 'how you learned it', 'what difficulties you had'], son: 'and explain how you feel about it now.',
        part3: ['What skills are most important for young people today?', 'Is it better to learn from a teacher or teach yourself?', 'Why do some people give up learning new things?', 'Will technology change the skills people need in the future?'],
        not: [] },
      { id: 'kisi', baslik: 'Describe a person who has had a positive influence on you.', madde: ['who this person is', 'how you know them', 'what they did'], son: 'and explain why they influenced you so much.',
        part3: ['What qualities make someone a good role model?', 'Do celebrities have a responsibility to set a good example?', 'Are older people respected as much as in the past?', 'Who influences young people more: parents or friends?'],
        not: [] },
      { id: 'teknoloji', baslik: 'Describe a piece of technology you find very useful.', madde: ['what it is', 'when you started using it', 'how often you use it'], son: 'and explain why it is so useful to you.',
        part3: ['How has technology changed the way people communicate?', 'Do older people find it difficult to use new technology?', 'Is there any technology you think we rely on too much?', 'Should children be allowed to use smartphones?'],
        not: [] },
      { id: 'olay', baslik: 'Describe a time when you helped someone.', madde: ['who you helped', 'when and where it happened', 'how you helped them'], son: 'and explain how you felt afterwards.',
        part3: ['Why do some people volunteer to help others?', 'Should schools teach children to help in their community?', 'Are people less helpful to strangers than they used to be?', 'What can governments do to encourage volunteering?'],
        not: [] },
      { id: 'kitap', baslik: 'Describe a book or film that made you think.', madde: ['what it was', 'when you read or watched it', 'what it was about'], son: 'and explain why it made you think.',
        part3: ['Why do people enjoy stories?', 'Are films more influential than books?', 'Should governments support the arts?', 'How might entertainment change in the future?'],
        not: [] },
      { id: 'hedef', baslik: 'Describe an important goal you hope to achieve.', madde: ['what the goal is', 'when you decided on it', 'what you are doing to achieve it'], son: 'and explain why it is important to you.',
        part3: ['Is it important for young people to have long-term goals?', 'Do people today change careers more often than in the past?', 'What makes some people more successful than others?', 'Should success be measured by money?'],
        not: [] },
      { id: 'cevre', baslik: 'Describe something you do to help the environment.', madde: ['what you do', 'when you started doing it', 'how difficult it is'], son: 'and explain why you think it is important.',
        part3: ['Whose responsibility is it to protect the environment: individuals or governments?', 'Why do some people not care about environmental problems?', 'Will electric cars solve the problem of air pollution?', 'How can schools teach children about the environment?'],
        not: [] }
    ],
    ipucu: {
      part1: 'Part 1: 2–3 cümle yeter. Cevap + neden + küçük bir ayrıntı. Tek kelimelik cevap verme, uzun konuşma da yapma.',
      part2: 'Part 2: 1 dakika hazırlıkta tam cümle yazma; her madde için 2–3 anahtar kelime not al. Kartın sırasını izle; son madde ("explain why") en uzun kısım olsun.',
      part3: 'Part 3: Soyut ve genel konuş. Görüş + neden + örnek + karşı görüş. "In my country…", "Generally speaking…", "On the other hand…".'
    },
    kalip: [
      ['Zaman kazan', ['That\'s an interesting question.', 'Let me think about that for a moment.', 'I\'ve never really thought about that, but…']],
      ['Görüş', ['Personally, I think…', 'As far as I\'m concerned…', 'I\'d say that…']],
      ['Neden ve örnek', ['The main reason is that…', 'For example, …', 'A good example of this is…']],
      ['Karşı görüş', ['On the other hand, …', 'Having said that, …', 'Some people might argue that…']],
      ['Genelleme (Part 3)', ['Generally speaking, …', 'In my country, most people…', 'It depends on…']],
      ['Toparlama', ['So overall, …', 'That\'s why…', 'All in all, …']]
    ],
    deyim: [
      ['a piece of cake', 'çok kolay', 'The first exam was a piece of cake.'],
      ['once in a blue moon', 'çok nadiren', 'I only eat fast food once in a blue moon.'],
      ['hit the books', 'sıkı ders çalışmak', 'I need to hit the books before my exam.'],
      ['under the weather', 'biraz hasta, keyifsiz', 'I was feeling under the weather that day.'],
      ['break the ice', 'buzları eritmek', 'We played a game to break the ice.'],
      ['on the go', 'sürekli meşgul, koşturmaca', 'I\'m always on the go during the week.']
    ],
    deyimNot: 'Deyimler Speaking\'de doğal kullanılırsa kelime puanına katkı yapar; Writing\'de kullanma. Cümleye zorla sokulan deyim ezber gibi görünür ve puan götürür.'
  }
};

module.exports = { satirlar: [LISTENING_1].concat(TASK2, [SPEAKING]), ROL };
