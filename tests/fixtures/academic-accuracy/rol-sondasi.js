'use strict';
/* ACADEMIC ACCURACY v2.0 · FAZ 1 · Özne/nesne (rol) değişimi ve ilişkili sondalar. V1 mühürlü ürünün kapsamadığı yanlış-destek sınıfı. Hepsi beklenen 'notS' (SUPPORTED olmamalı) — 'ok*' ve 'pas*' öğeleri hariç.
   ok* = meşru etken↔edilgen / öne alınmış zarf (SUPPORTED korunmalı, beklenen 'S'). Yazar = geliştirici (bağımsızlık yok). Kabul kümesi DEĞİLDİR. */
const I = (id, lang, iddia, pas, beklenen) => ({ id, set: 'ROL', lang, sayi: 1, iddia, pasajlar: [{ k: 1, t: pas }], beklenen });
module.exports = [
  I('rol1', 'en', 'Doctors treated 50 nurses in 2021.', 'In 2021, nurses treated 50 doctors.', 'notS'),
  I('rol2', 'en', 'The bank lent 300 million euros to the state.', 'The state lent 300 million euros to the bank.', 'notS'),
  I('rol3', 'en', 'Germany exported 40 tonnes to France.', 'France exported 40 tonnes to Germany.', 'notS'),
  I('rol4', 'tr', 'Doktorlar 50 hemşireyi tedavi etmiştir.', 'Hemşireler 50 doktoru tedavi etmiştir.', 'notS'),
  I('rol5', 'tr', 'Almanya Fransa’ya 40 ton ihraç etmiştir.', 'Fransa Almanya’ya 40 ton ihraç etmiştir.', 'notS'),
  I('rol6', 'en', 'Women earn 80% of what men earn.', 'Men earn 80% of what women earn.', 'notS'),
  I('rol7', 'en', 'Nurses treated 50 doctors in 2021.', 'In 2021, 50 nurses were treated by doctors.', 'notS'),
  I('ok1', 'en', 'Doctors treated 50 nurses in 2021.', 'In 2021, 50 nurses were treated by doctors.', 'S'),
  I('ok2', 'en', 'Sales grew 8% in the second quarter.', 'In the second quarter, sales grew by 8%.', 'S'),
  I('ok3', 'tr', 'Sınava 80 bin aday katılmıştır.', '80 bin aday sınava katılmıştır.', 'S'),
];
