/* ==========================================================================
   ACADEX KIDS · çizgi film ses efektleri (kids/ses/efektler.js), 13.11.2026
   05.12.2026: hayvan tanıtım efektleri kaldırıldı (ses tanıtım cümlesinde, kids-konusan.js); burada evcil hayvan paneli ve hikâye eşyaları (taşıt, oyuncak, zil) kaldı. Bu sesler ElevenLabs'in
   "ses efekti" servisiyle (metinden efekt) bir kez üretilir:  node kids/ses/uret.js efekt
   Dosyalar kids/ses/fx/<id>.mp3; liste.json'a "fx:<id>" anahtarıyla yazılır.
   Dosya yoksa site tarayıcıda sentezlenen yedek efekti çalar (kids-ses.js HAYVAN).
   Bir sesi beğenmezsen metnini değiştir ve:  node kids/ses/uret.js efekt --hepsi
   ========================================================================== */
'use strict';
const STIL = ', cute cartoon style for a preschool children\'s animation, friendly and gentle, clean studio recording, no music, no background noise';
const e = (id, metin, sure) => ({ id, metin: metin + STIL, sure: sure || 1.5 });
module.exports = [
  e('cat', 'A kitten meowing twice, high and sweet'), e('dog', 'A small puppy barking twice, happy woof woof'),
  /* evcil hayvanım paneli */
  e('rabbit', 'A bunny making tiny sniffing and soft squeak sounds', 1), e('purr', 'A cat purring contentedly, close up', 2), e('munch', 'Comic crunchy eating sound, nom nom nom', 1.5),
  e('splash', 'Water splashing and bubbles popping in a bath, playful', 2), e('snore', 'A tiny cute snore with a soft whistle', 2),
  /* taşıtlar: hikâyede (otobüs durur, itfaiye su sıkar…) */
  e('bus', 'A friendly bus horn, beep beep, and doors opening hiss', 2), e('plane', 'An airplane flying overhead, smooth jet whoosh', 2), e('ship', 'A big ship horn, long and low, toot', 2),
  e('bike', 'A bicycle bell ringing twice, ring ring', 1), e('helicopter', 'A helicopter rotor chop chop chop taking off', 2), e('taxi', 'A car horn honking twice, honk honk', 1),
  e('tractor', 'A tractor engine putt putt putt', 2), e('truck', 'A big truck engine rumbling and a short horn', 2), e('rocket', 'A rocket countdown rumble and blast off whoosh', 3),
  e('motorbike', 'A motorbike revving vroom vroom', 2), e('ambulance', 'An ambulance siren nee naw nee naw, short', 2), e('fireengine', 'A fire engine siren and water hose spraying', 2),
  e('policecar', 'A police car siren wee woo wee woo, short', 2), e('scooter', 'A kick scooter rolling on the pavement', 1.5), e('submarine', 'A submarine sonar ping ping underwater', 2),
  e('hotairballoon', 'A hot air balloon burner whooshing flame', 1.5), e('tram', 'A tram bell clang clang and wheels on rails', 2), e('van', 'A delivery van horn beep and engine', 1.5),
  e('sailboat', 'Wind filling a sail and gentle waves', 2), e('canoe', 'A paddle splashing in the water twice', 1.5), e('jeep', 'A jeep bumping over rocks, engine and bumps', 2),
  e('digger', 'A digger engine and a scoop of earth', 2),
  /* oyuncaklar ve okul zili */
  e('ball', 'A rubber ball bouncing three times, boing', 1.5), e('car', 'A toy car vroom with tiny wheels', 1.5), e('train', 'A toy train choo choo whistle and chugging', 2),
  e('robot', 'A toy robot beep boop with a whirring motor', 1.5), e('drum', 'A children\'s drum boom boom boom', 1.5), e('balloon', 'A balloon being let go, fluttering away', 1.5),
  e('yoyo', 'A yo-yo whirring down and up', 1), e('dinosaur', 'A cute baby dinosaur roar, silly not scary', 1.5), e('bubbles', 'Soap bubbles popping, pop pop pop', 1.5),
  e('dice', 'Dice rolling on a wooden table', 1), e('marbles', 'Glass marbles clinking together', 1), e('piano', 'A child playing do re mi on a piano', 2),
  e('whistle', 'A sports whistle, one short tweet', 1), e('spintop', 'A spinning top whirring', 1.5), e('rockinghorse', 'A wooden rocking horse creaking back and forth', 1.5),
  e('xylophone', 'A xylophone playing four rising notes', 1.5), e('guitar', 'An acoustic guitar strum, happy chord', 1.5), e('trumpet', 'A toy trumpet tooting twice', 1.5),
  e('bell', 'A school bell ringing ding dong', 1.5)
];
