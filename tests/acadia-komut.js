/* ==========================================================================
   ACADEX CAD — ACADIA KOMUT AJANI (tests/acadia-komut.js), 13.12.2026

   NEDEN VAR: "Acadia CAD'de her şeyi tek satırla yapabilmeli: duvarı kaldır, pencere ekle…" isteği. cad/acadia-komut.js
   Türkçe cümleyi çözer (tür + oda + yön + seçim + değer), çizimi yalnız yerel motorla (C.islem) değiştirir.
   A) Statik: yükleme sırası, güvenlik (bulut çizime dokunmaz, kota harcamayan çeviri), önbellek API'si
   B) Saf (vm): Türkçe katlama, yazım düzeltme, ünsüz yumuşaması, sayı/birim, zincir bölme, eylem
   C) Gerçek Chrome (yoksa ATLANDI): 3+1 taslakta 300+ cümlelik banka uçtan uca (planla + uygula + tutarlılık),
      geometri (duvar parçası kaldırma, oda büyütme, pencere yerleşimi), toplu işte onay, geri alma, komut satırı, Acadia sohbeti
   Çalıştır: node tests/acadia-komut.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0; const bekleyen = [];
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const ta = (ad, fn) => bekleyen.push([ad, fn]);
const js = read('cad/acadia-komut.js'), html = read('cad/index.html');

/* --- cümle bankası: [cümle, beklenen, ön koşul]
   beklenen: plan adında geçen parça | '!' anlaşılır hata | '?' soru sorar | '>' başka katmana geçer | '0' bu ajanın işi değil | 'zincir' bütün yan cümleler uygulanır
   ön koşul: 'sec:tür[:n]' o türden ilk n nesneyi seç ('acikduvar': kapalı olmayan duvar) --- */
const B = [];

const ek = (c, b, o) => B.push([c, b, o || null]);
const ODA = [['salon', 'salonun', 'salona', 'salondaki', 'salonu'], ['mutfak', 'mutfağın', 'mutfağa', 'mutfaktaki', 'mutfağı'], ['banyo', 'banyonun', 'banyoya', 'banyodaki', 'banyoyu'],
  ['yatak odası 1', 'yatak odası 1 in', 'yatak odası 1 e', 'yatak odası 1 deki', 'yatak odası 1 i']];
const YON = [['kuzey', 'kuzeye'], ['güney', 'güneye'], ['doğu', 'doğuya'], ['batı', 'batıya']];
/* 1. duvar sil (oda + yön) */
ODA.forEach((o) => YON.forEach((y) => ek(`${o[1]} ${y[0]} duvarını kaldır`, /duvar kaldır|!/.source)));
ek('salonun kuzey duvarını sil', 'duvar kaldır'); ek('salonun kuzey duvarını yok et', 'duvar kaldır'); ek('salonun üst duvarını kaldır', 'duvar kaldır');
ek('salon ile mutfak arasındaki duvarı kaldır', 'duvar kaldır'); ek('salonla mutfak arasındaki duvarı sil', 'duvar kaldır'); ek('mutfak ve salon arasındaki duvarı kaldır', 'duvar kaldır');
ek('yatak odası 1 ile yatak odası 2 arasındaki duvarı kaldır', 'duvar kaldır'); ek('banyo ile yatak odası 3 arasındaki duvarı yık', '0|duvar kaldır|!');
ek('salonun dış duvarını kaldır', '?|duvar kaldır'); ek('salonun duvarını kaldır', '?');
ek('seçili duvarı sil', 'sil', 'sec:duvar'); ek('seçili duvarları kaldır', 'sil', 'sec:duvar:2'); ek('bunu sil', 'sil', 'sec:duvar');
ek('{DUVAR} i sil', 'sil'); ek('en uzun duvarı sil', 'sil'); ek('son çizdiğim duvarı sil', 'sil');
ek('salonun kuzey duvrını kaldır', 'duvar kaldır'); ek('salonun kuzy duvarını kaldır', 'duvar kaldır|?'); ek('SALONUN KUZEY DUVARINI KALDIR', 'duvar kaldır');
ek('kuzey duvarı kaldır', 'sil|duvar kaldır'); ek('en kuzeydeki duvarı sil', 'sil|duvar kaldır');
/* 2. pencere / kapı ekle */
ODA.forEach((o) => { ek(`${o[2]} pencere ekle`, 'pencere ekle|!'); ek(`${o[2]} kapı ekle`, 'kapı ekle|!'); ek(`${o[2]} 60 cm pencere koy`, 'pencere ekle|!'); });
ODA.forEach((o) => YON.forEach((y) => ek(`${o[1]} ${y[0]} duvarına pencere ekle`, 'pencere ekle|!')));
ek('mutfağa 2 pencere ekle', '2 pencere ekle'); ek('mutfağa iki pencere ekle', '2 pencere ekle'); ek('salona 3 tane 80 cm pencere ekle', 'pencere ekle');
ek('salona 2 m pencere ekle', 'pencere ekle'); ek('salona 150 cm çift kanatlı pencere aç', 'pencere ekle'); ek('salona pencere aç', 'pencere ekle');
ek('salon ile mutfak arasına kapı ekle', 'kapı ekle'); ek('salonla mutfak arasına 100 cm sürgülü kapı koy', 'kapı ekle'); ek('mutfak ve salon arasına kapı yerleştir', 'kapı ekle');
ek('yatak odası 1 ile yatak odası 2 arasına kapı ekle', 'kapı ekle'); ek('her odaya pencere ekle', 'pencere ekle'); ek('bütün odalara pencere koy', 'pencere ekle');
ek('seçili duvara pencere ekle', 'pencere ekle', 'sec:duvar'); ek('bu duvara kapı ekle', 'kapı ekle', 'sec:duvar'); ek('seçili duvara köşeden 50 cm içeride 90 cm kapı ekle', 'kapı ekle|!', 'sec:duvar');
ek('kuzey duvarına pencere ekle', 'pencere ekle'); ek('güney cephesine pencere koy', 'pencere ekle|!'); ek('salona pncere ekle', 'pencere ekle'); ek('salona pencre ekle', 'pencere ekle');
ek('mutfağa kapi ekle', 'kapı ekle'); ek('banyoya küçük pencere ekle', 'pencere ekle|!'); ek('salona giriş kapısı ekle', 'kapı ekle|!');
ek('salonun doğu duvarına 2 pencere ekle', 'pencere ekle|!'); ek('mutfağın kuzey duvarına 120 cm pencere ekle', 'pencere ekle|!');
/* 3. pencere / kapı düzenle */
ek('pencereyi 150 yap', 'genişliği', 'sec:pencere'); ek('pencereyi 150 cm yap', 'genişliği', 'sec:pencere'); ek('seçili pencereyi 1,5 m yap', 'genişliği', 'sec:pencere');
ek('pencereyi 20 cm genişlet', 'genişliği', 'sec:pencere'); ek('pencereyi 20 cm daralt', 'genişliği', 'sec:pencere'); ek('kapıyı 100 yap', 'genişliği', 'sec:kapi');
ek('salonun penceresini 200 yap', 'genişliği|!'); ek('banyonun penceresini 50 cm yap', 'genişliği'); ek('mutfağın kapısını 100 cm yap', 'genişliği');
ek('bütün pencereleri 140 cm yap', 'genişliği'); ek('tüm kapıları 90 yap', 'genişliği'); ek('pencereyi 150 yap', '?');
ek('kapının yönünü çevir', 'açılışı çevir', 'sec:kapi'); ek('kapıyı ters çevir', 'açılışı çevir', 'sec:kapi'); ek('kapının menteşesini değiştir', '0|menteşe|açılışı', 'sec:kapi');
ek('menteşeyi sağa al', '0|menteşe|açılışı|!', 'sec:kapi'); ek('banyo kapısının yönünü çevir', 'açılışı çevir|?'); ek('salonun kapısını içe açılır yap', '0|açılışı|!|?');
ek('pencereyi çift kanatlı yap', 'Özellik', 'sec:pencere'); ek('kapıyı sürgülü yap', 'Özellik', 'sec:kapi'); ek('kapıyı çift kanatlı yap', 'Özellik', 'sec:kapi'); ek('kapıyı sürgülüye çevir', 'Özellik', 'sec:kapi');
ek('pencereyi 50 cm sağa kaydır', 'taşı', 'sec:pencere'); ek('pencereyi 30 cm sola kaydır', 'taşı', 'sec:pencere'); ek('kapıyı 40 cm kuzeye taşı', 'taşı', 'sec:kapi');
ek('salonun penceresini 50 cm sağa kaydır', 'taşı|!'); ek('mutfağın kapısını 20 cm sola al', 'taşı'); ek('pencereyi sil', 'sil', 'sec:pencere'); ek('banyonun penceresini sil', 'sil');
ek('salondaki pencereleri sil', 'sil'); ek('bütün pencereleri sil', 'sil'); ek('tüm kapıları kaldır', 'sil'); ek('mutfaktaki kapıyı sil', 'sil'); ek('2. pencereyi sil', 'sil');
ek('ikinci kapıyı sil', 'sil'); ek('en büyük pencereyi sil', 'sil'); ek('en küçük kapıyı sil', 'sil'); ek('kuzeydeki pencereyi sil', 'sil|?'); ek('{PENCERE} i sil', 'sil');
/* 4. oda büyüt / küçült, duvar ötele */
ODA.forEach((o) => YON.forEach((y) => ek(`${o[4]} ${y[1]} 1 m büyüt`, 'büyüt|!')));
ek('salonu doğuya 50 cm küçült', 'küçült'); ek('mutfağı kuzeye 30 cm genişlet', 'büyüt'); ek('banyoyu batıya 50 cm daralt', 'küçült'); ek('salonu 1 m büyüt', '?');
ek('salonu büyüt', '!|?'); ek('salonun kuzey duvarını 50 cm dışarı al', 'ötele'); ek('salonun kuzey duvarını 50 cm kuzeye taşı', 'ötele'); ek('mutfağın doğu duvarını 30 cm içeri al', 'ötele');
ek('salonun güney duvarını 20 cm aşağı kaydır', 'ötele'); ek('salonun kuzey duvarını taşı', '!');
/* 5. duvar özellikleri */
ek('duvarları 25 cm yap', 'kalınlığı'); ek('bütün duvarları 20 cm yap', 'kalınlığı'); ek('seçili duvarı 30 cm yap', 'kalınlığı', 'sec:duvar'); ek('duvarı 5 cm kalınlaştır', 'kalınlığı', 'sec:duvar');
ek('duvarı 5 cm incelt', 'kalınlığı', 'sec:duvar'); ek('seçili duvarın kalınlığını 15 yap', 'kalınlığı', 'sec:duvar'); ek('duvarları tuğla yap', 'malzeme'); ek('seçili duvarı gazbeton yap', 'malzeme', 'sec:duvar');
ek('duvarları betonarme yap', 'malzeme'); ek('bütün duvarları alçıpan yap', 'malzeme'); ek('duvarı 1 m uzat', 'boyu', 'sec:acikduvar'); ek('duvarı 50 cm kısalt', 'boyu', 'sec:acikduvar'); ek('kabuk duvarını 1 m uzat', '!', 'sec:duvar');
ek('salonun kuzey duvarını 30 cm yap', 'kalınlığı'); ek('dış duvarları 30 cm yap', 'kalınlığı|?'); ek('duvarları 25 cm tuğla yap', 'kalınlığı');
/* 6. taşı / kopyala / döndür / aynala / ölçekle */
const SEC = ['seçili nesneleri', 'seçili olanları', 'bunları', 'seçimi'];
SEC.forEach((s) => { ek(`${s} 1 m sağa taşı`, 'taşı', 'sec:kolon:2'); ek(`${s} 2 m yukarı kopyala`, 'kopyala', 'sec:kolon:2'); ek(`${s} 45 derece döndür`, 'döndür', 'sec:kolon:2'); ek(`${s} aynala`, 'aynala', 'sec:kolon:2'); ek(`${s} 2 kat büyüt`, 'ölçekle', 'sec:kolon:2'); });
ek('kolonu 50 cm sola taşı', 'taşı', 'sec:kolon'); ek('kolonu 100;200 noktasına taşı', 'taşı', 'sec:kolon'); ek('kolonu 3 tane sağa kopyala', 'kopyala', 'sec:kolon'); ek('kolonu kopyala', 'kopyala', 'sec:kolon');
ek('seçili olanları 90 derece saat yönünde döndür', 'döndür', 'sec:kolon'); ek('seçimi yatay aynala', 'aynala', 'sec:kolon:2'); ek('seçimi aynalayarak kopyala', 'aynala', 'sec:kolon:2');
ek('seçili nesneleri %50 küçült', 'ölçekle', 'sec:kolon'); ek('seçili nesneleri 0,5 kat ölçekle', 'ölçekle', 'sec:kolon'); ek('seçili olanları 2 kat küçült', 'ölçekle', 'sec:kolon');
ek('taşı', '!'); ek('seçiliyi taşı', '!', 'sec:kolon'); ek('pencereyi kopyala 1 m sağa', 'kopyala', 'sec:pencere');
/* 7. kolon */
ek('köşelere kolon koy', 'kolon ekle'); ek('duvar köşelerine 40x40 kolon ekle', 'kolon ekle'); ek('100;100 noktasına 30x50 kolon ekle', 'kolon ekle'); ek('0;0 a ø40 kolon koy', 'kolon ekle');
ek('kolonları 50x50 yap', 'Kolon boyutu'); ek('seçili kolonu 60 yap', 'Kolon boyutu', 'sec:kolon'); ek('bütün kolonları sil', 'sil'); ek('kolonları 10 cm büyüt', 'Kolon boyutu');
/* 8. mahal */
ek('salonun adını "YAŞAM ALANI" yap', 'Mahal adı'); ek("mutfağın adını 'AÇIK MUTFAK' yap", 'Mahal adı'); ek('banyonun ismini "ISLAK HACİM" olarak değiştir', 'Mahal adı');
ek('salonu "OTURMA ODASI" olarak adlandır', 'Mahal adı'); ek('salonun adını değiştir', '!'); ek('yatak odası 2 nin adını "ÇOCUK ODASI" yap', 'Mahal adı');
ek('salonu parke ile tara', 'Tarama'); ek('banyoyu seramik tara', 'Tarama'); ek('mutfağı fayans ile doldur', 'Tarama'); ek('bütün odaları tara', 'Tarama'); ek('salona tarama ekle', 'Tarama');
ek('salonu ölçülendir', 'Ölçülendir'); ek('mutfağı ölçülendir', 'Ölçülendir'); ek('planı ölçülendir', 'Ölçülendir'); ek('bütün odaları ölçülendir', 'Ölçülendir'); ek('seçili olanları ölçülendir', 'Ölçülendir', 'sec:duvar');
ek('salona "PARKE" yaz', 'Yazı ekle'); ek('mutfağa "GRANİT TEZGAH" yazısı ekle', 'Yazı ekle'); ek('100;100 e "GİRİŞ" yaz', 'Yazı ekle'); ek('yaz', '!|0');
ek('salonu sil', 'sil'); ek('salon etiketini sil', 'sil'); ek('100;150 noktasına "DEPO" mahali ekle', 'Mahal ekle');
/* 9. seç / yakınlaş / bilgi */
['pencereleri', 'kapıları', 'duvarları', 'kolonları', 'odaları'].forEach((x) => { ek(`bütün ${x} seç`, 'Seç'); ek(`tüm ${x} seç`, 'Seç'); });
ek('salondaki pencereleri seç', 'Seç'); ek('mutfağın kapısını seç', 'Seç'); ek('en büyük odayı seç', 'Seç'); ek('salonun kuzey duvarını seç', 'Seç');
ek('salona yakınlaş', 'Yakınlaş'); ek('mutfağa odaklan', 'Yakınlaş'); ek('tümünü göster', 'Tümünü göster'); ek('çizimin tamamını göster', 'Tümünü göster'); ek('yakınlaştır', 'Yakınlaş'); ek('uzaklaştır', 'Uzaklaş'); ek('ekrana sığdır', 'Tümünü göster');
ek('kaç pencere var', 'Sayım'); ek('kaç kapı var', 'Sayım'); ek('salonda kaç pencere var', 'Sayım'); ek('çizimde kaç duvar var', 'Sayım'); ek('kaç oda var', 'Sayım');
ek('salonun alanı kaç', 'Alan'); ek('mutfağın alanı ne', 'Alan'); ek('toplam alan', 'Alan'); ek('odaların alanını söyle', 'Alan'); ek('salonun alanı kaç?', 'Alan');
/* 10. katman */
['DUVAR', 'MAHAL', 'PENCERE', 'KAPI'].forEach((k) => { ek(`${k} katmanını gizle`, 'Katman'); ek(`${k} katmanını göster`, 'Katman'); ek(`${k} katmanını kilitle`, 'Katman'); ek(`${k} katmanını aktif yap`, 'Aktif katman'); });
ek('MOBILYA katmanı oluştur', 'Katman oluştur'); ek('yeni katman ekle "PEYZAJ"', 'Katman oluştur'); ek('DUVAR katmanını kırmızı yap', 'Katman'); ek('bütün katmanları göster', 'Katman');
ek('OLMAYAN katmanını gizle', '!'); ek('pencereleri MAHAL katmanına al', 'Katmana al'); ek('seçili nesneleri YENI katmanına taşı', 'Katmana al', 'sec:kolon');
/* 11. renk / çizgi */
ek('seçili duvarı kırmızı yap', 'Özellik', 'sec:duvar'); ek('pencereleri mavi yap', 'Özellik'); ek('seçili nesneleri kesikli yap', 'Özellik', 'sec:kolon'); ek('seçili çizgiyi eksen çizgisi yap', 'Özellik|!', 'sec:kolon');
ek('kapıları turuncu yap', 'Özellik'); ek('seçili nesnelerin çizgi kalınlığını 0,5 yap', 'Özellik', 'sec:kolon');
/* 12. genel */
ek('kaydet', 'Kaydet'); ek('projeyi kaydet', 'Kaydet'); ek('sürüm al', 'Kaydet'); ek('dxf olarak dışa aktar', 'DXF'); ek('pdf çıktı al', 'Çıktı'); ek('yazdır', 'Çıktı'); ek('dışa aktar', 'Dışa aktar');
ek('pafta aç', 'Pafta'); ek('layout oluştur', 'Pafta'); ek('3B aç', '3B'); ek('3d göster', '3B'); ek('maketi aç', '3B'); ek('yönetmelik kontrol et', 'Yönetmelik'); ek('imar kontrolü yap', '0|Yönetmelik|Kontrol');
ek('çizimimi kontrol et', 'Kontrol'); ek('hata var mı', 'Kontrol|0'); ek('rapor al', 'Rapor'); ek('geri al', 'Geri al'); ek('3 adım geri al', 'Geri al'); ek('yinele', 'Yinele');
ek('ızgarayı aç', 'Mod'); ek('ızgarayı kapat', 'Mod'); ek('ortho aç', 'Mod'); ek('orto modunu kapat', 'Mod'); ek('polar aç', 'Mod'); ek('nesne yakalamayı aç', 'Mod'); ek('koyu tema', 'Tema'); ek('açık tema', 'Tema');
ek('oda alanlarını güncelle', 'Mahal güncelle'); ek('birimi cm yap', 'Birim');
/* 13. genel komutlar */
ek('çizgi çiz', 'Çizgi'); ek('daire çiz', 'Daire'); ek('dikdörtgen çiz', 'Dikdörtgen'); ek('fillet komutunu başlat', 'Köşe yuvarla'); ek('buda komutunu çalıştır', 'Buda'); ek('merdiven ekle', 'Merdiven');
ek('aks sistemi kur', 'Aks'); ek('kot işareti koy', 'Kot'); ek('ötele komutunu kullan', 'Ötele'); ek('tablo ekle', 'Tablo'); ek('polyline çiz', 'Polyline'); ek('elips çiz', 'Elips'); ek('kesit işareti ekle', 'Kesit');
/* 14. zincir */
ek('salona 2 pencere ekle, sonra salonu ölçülendir', 'zincir'); ek('mutfağın kuzey duvarını kaldır ve salonu doğuya 50 cm büyüt', 'zincir'); ek('bütün kapıları seç ve kırmızı yap', 'zincir');
ek('salonun adını "YAŞAM" yap, sonra parke ile tara, ardından ölçülendir', 'zincir'); ek('mutfağa pencere ekle sonra kaydet', 'zincir'); ek('DUVAR katmanını kilitle; MAHAL katmanını gizle', 'zincir');
/* 15. başka katmana geçen (soru, taslak, detay) */
ek('pencere detayı çiz', '>'); ek('giydirme cephe detayı', '>'); ek('3+1 110 m² daire taslağı çiz', '>'); ek('6x4 m oda çiz', '>'); ek('ötele ne işe yarar', '>'); ek('duvar nasıl çizilir', '>');
ek('salon kaç m² olmalı?', '>'); ek('hangi pencere sistemi daha iyi', '>'); ek('merhaba', '0'); ek('bu projeyi nasıl geliştiririm', '>'); ek('cam modelleri nelerdir', '>|0'); ek('neden hata veriyor', '>');
ek('4x3 kolon 5 m aralıkla yerleştir', '>'); ek('kesit çiz', '>'); ek('döner kapı detayı', '>');
/* 16. anlamsız/eksik → anlaşılır hata ya da soru */
ek('sil', '!'); ek('kaldır', '!'); ek('pencere ekle', 'pencere ekle|!'); ek('büyüt', '!|0'); ek('salonu', '0|!'); ek('duvarı kaldır', '?|!'); ek('kapıyı sil', '?'); ek('olmayan odaya pencere ekle', '!|pencere ekle');
ek('garajın kuzey duvarını kaldır', '!|?'); ek('salonun batı duvarına 900 cm pencere ekle', '!|pencere ekle');

/* --- A: statik --- */
t('A1 index.html acadia-komut.js\'i çekirdek, çizim ajanı ve doğrama bilgisinden SONRA yükler (Acadia zincirinde ilk o bakar)', () => {
  const a = html.indexOf('acadia-ciz.js'), b = html.indexOf('acadia-dograma.js'), c = html.indexOf('acadia-komut.js');
  assert.ok(a > 0 && b > a && c > b);
});
t('A2 çizimi yalnız yerel motor değiştirir: C.islem + C.denetle; bulut yalnız cümle çevirir (action komut), eval/Function yok', () => {
  assert.match(js, /C\.islem\(d, 'Acadia: '/); assert.match(js, /C\.denetle\(d, p\.ops\)/);
  assert.match(js, /action: 'komut'/); assert.doesNotMatch(js, /\beval\(|new Function/);
  const ts = read('supabase/functions/acadia-mimar/index.ts'), i = ts.indexOf("b.action === 'komut'"), j = ts.indexOf('4. aşama eylemleri');
  assert.ok(i > 0 && j > i, 'kenar fonksiyonunda komut çevirisi var'); const dal = ts.slice(i, j);
  assert.doesNotMatch(dal, /acadia_kota_al/, 'çeviri kota harcamaz'); assert.match(dal, /slice\(0, 6\)/); assert.match(dal, /response_format/);
});
t('A3 toplu/yıkıcı iş onaylı: 6+ silme ya da 30+ nesne → önizleme + Uygula/Vazgeç; duvar önbelleği aynı işlem içinde tazelenir', () => {
  assert.match(js, /RISK_SIL = 6, RISK_N = 30/); assert.match(js, /data-km="u">Uygula/); assert.match(js, /C\.duvarAgSifirla/);
  assert.match(html, /C\.duvarAgSifirla = function/);
});
t('A4 komut ACADIA (AC, YAPTIR) ve komut satırına doğrudan cümle (K.ozel)', () => {
  assert.match(js, /ad: 'ACADIA'/); assert.match(js, /K\.ozel = function/);
});

/* --- B: saf (taklit CAD ile vm) --- */
const KM = (() => {
  const C = { duvarNokta() {}, duvarAg() { return []; }, G: {}, cmBirim: (d, x) => x, birimCm: (d, x) => x };
  const win = { CAD: C, CUI: { d: { v: [], katman: [] }, sec: [] }, CKOM: { TANIM: {} }, CAPP: {}, document: { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } }, setTimeout: () => 0, clearTimeout() {}, console, Math, JSON, RegExp, String, Object, Array };
  win.window = win; vm.createContext(win); vm.runInContext(js, win); return win.CAKOMUT;
})();
t('B1 Türkçe katlama ve yazım düzeltme: pncere → pencere; mutfağı/kalınlığı yumuşaması bozulmaz; çizdiğim çizgi olmaz', () => {
  assert.equal(KM.katla('SALONUN KUZEY DUVARINI KALDIR'), 'salonun kuzey duvarini kaldir');
  assert.match(KM.normal('salona pncere ekle').t, /salona pencere ekle/); assert.match(KM.normal('salonun kuzey duvrını kaldır').t, /duvarini/);
  assert.match(KM.normal('mutfağı fayans ile doldur').t, /mutfagi .* doldur/); assert.match(KM.normal('çizgi kalınlığını 0,5 yap').t, /kalinligini/);
  assert.match(KM.normal('son çizdiğim duvarı sil').t, /cizdigim/);
});
t('B2 sayı ve birim: 1,5 m · 150 cm · 45 derece · 2 kat · %50; sıra sayısı (2. pencere) ve 3+1 sayı değildir', () => {
  const s = (x) => JSON.parse(JSON.stringify(KM.sayilar(KM.katla(x)).map((n) => n.v + (n.b || ''))));
  assert.deepEqual(s('1,5 m sağa'), ['1.5m']); assert.deepEqual(s('150 cm yap'), ['150cm']); assert.deepEqual(s('45 derece döndür'), ['45derece']);
  assert.deepEqual(s('2 kat büyüt'), ['2kat']); assert.deepEqual(s('%50 küçült'), ['50yuzde']); assert.deepEqual(s('2. pencereyi sil'), []); assert.deepEqual(s('3+1 daire'), []);
});
t('B3 zincir bölme: virgül, "sonra", "ardından", fiilli "ve"; "salon ve mutfak arasındaki" bölünmez; 1,5 virgülü bölünmez', () => {
  assert.equal(KM.bol(KM.katla('salona 2 pencere ekle, sonra salonu ölçülendir')).length, 2);
  assert.equal(KM.bol(KM.katla('bütün kapıları seç ve kırmızı yap')).length, 2);
  assert.equal(KM.bol(KM.katla('salon ve mutfak arasındaki duvarı kaldır')).length, 1);
  assert.equal(KM.bol(KM.katla('pencereyi 1,5 m sağa kaydır')).length, 1);
  assert.equal(KM.bol(KM.katla('adını yap, sonra tara, ardından ölçülendir')).length, 3);
});
t('B4 eylem: kaldır→sil, koy→ekle, kaydır→taşı, genişlet→büyüt, daralt→küçült, aynalayarak kopyala→aynala, kaç→bilgi', () => {
  const e = (x) => KM.eylemBul(KM.normal(x).t);
  assert.equal(e('salonun duvarını kaldır'), 'sil'); assert.equal(e('salona pencere koy'), 'ekle'); assert.equal(e('pencereyi kaydır'), 'tasi');
  assert.equal(e('mutfağı genişlet'), 'buyut'); assert.equal(e('banyoyu daralt'), 'kucult'); assert.equal(e('seçimi aynalayarak kopyala'), 'aynala'); assert.equal(e('kaç pencere var'), 'bilgi');
  assert.equal(e('kapının yönünü çevir'), 'dondur'); assert.equal(e('salonu ölçülendir'), 'olculendir'); assert.equal(e('seçili çizgiyi eksen çizgisi yap'), 'ayarla');
});

/* --- C: gerçek Chrome --- */
const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const kos = (govde) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'km-')); let c = null, zt = 0;
  const bit = (f, v) => { clearTimeout(zt); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    if (u === '/banka') { y.writeHead(200, { 'content-type': 'application/json' }); return y.end(JSON.stringify(B)); }
    const dosya = path.join(kok, u); if (!dosya.startsWith(kok) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) { y.writeHead(404); return y.end(); }
    let veri = fs.readFileSync(dosya);
    if (u === '/cad/index.html') veri = Buffer.from(veri.toString('utf8').replace('</body>', `<script>
var R = {}, HATA = [], bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
addEventListener('error', function (e) { if (e.message && !/supabase/i.test(e.message)) HATA.push(e.message); });
(async function () { try { await bekle(400); ${KUR} ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body>`));
    y.writeHead(200, { 'content-type': TUR[path.extname(u)] || 'application/octet-stream' }); y.end(veri);
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--window-size=1400,900', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/cad/index.html'], { stdio: 'ignore' });
    zt = setTimeout(() => bit(rej, new Error('240 sn içinde sonuç yok')), 240000);
  });
});
/* 3+1 taslak (çizim ajanı ile) + 3 kolon; başlangıç kopyası D0; sıfırla(önKoşul) */
const KUR = `var C = CAD, U = CUI, KM = CAKOMUT; if (CAPP.kapat) CAPP.kapat(); CAPP.belgeAc(C.yeniBelge({ profil: 'mimari' }));
  await new Promise(function (r) { CACIZ.oynat(CACIZ.planTaslak(3, 110, 0, 0), { hiz: 2, bitti: r }); }); if (CAPP.kapat) CAPP.kapat();
  C.islem(U.d, 'kolon', function (dd) { [[-300, -300], [-300, -100], [1500, -300]].forEach(function (q) { C.ekle(dd, { tip: 'kolon', k: C.mimariKatman(dd, 'KOLON'), x: q[0], y: q[1], b: 40, h2: 40, a: 0 }); }); });
  var D0 = JSON.stringify(U.d);
  var sifirla = function (on) { CAPP.belgeAc(JSON.parse(D0)); U.sec = []; KM.son = []; KM.bekleyen = null; KM.bekleyenOnay = null; if (on) { var m = /^sec:(\\w+)(?::(\\d+))?/.exec(on), tip = m[1] === 'acikduvar' ? 'duvar' : m[1]; U.sec = U.d.v.filter(function (v) { return v.tip === tip && (m[1] !== 'acikduvar' || !v.kapali); }).slice(0, +(m[2] || 1)).map(function (v) { return v.id; }); } };
  var say = function (tip) { return U.d.v.filter(function (v) { return v.tip === tip; }).length; };
  var mahal = function (ad) { return U.d.v.filter(function (v) { return v.tip === 'mahal' && v.ad === ad; })[0]; };
  var tutarli = function () { var d = U.d, h = []; d.v.forEach(function (v) { if (/NaN|Infinity/.test(JSON.stringify(v))) h.push('NaN ' + v.id); if (v.tip === 'kapi' || v.tip === 'pencere') { var g = C.duvarNokta(d, v.duvar, v.s); if (!C.bul(d, v.duvar)) h.push('sahipsiz ' + v.id); else if (!g || g.t - v.gen / 2 < -1 || g.t + v.gen / 2 > g.q.l + 1) h.push('duvardan taşan ' + v.id); } if (v.tip === 'duvar' && (!v.p || v.p.length < 2)) h.push('duvar ' + v.id); }); return h; };`;
if (!CHROME) console.log('  ATLANDI  C Chrome testleri (Chrome yok)');
else {
  ta('C1 cümle bankası (' + B.length + ' cümle) uçtan uca: beklenen plan, uygulanınca çizim tutarlı (açıklık duvarda, NaN yok)', async () => {
    const r = await kos(`var B = await (await fetch('/banka')).json(); R.o = [];
      B.forEach(function (x) { var t = x[0], on = x[2]; sifirla(on); t = t.replace('{PENCERE}', (U.d.v.filter(function (v) { return v.tip === 'pencere'; })[0] || {}).id).replace('{DUVAR}', (U.d.v.filter(function (v) { return v.tip === 'duvar' && !v.kapali; })[0] || {}).id);
        var sonuc, ad = '', hata = null;
        try { if (!KM.bizim(t)) sonuc = '>'; else { var parca = KM.bolHam(t);
          if (parca.length > 1) { var rp = KM.yurut(t, { onaysiz: true, mesaj: null }); sonuc = rp.length === parca.length && rp.every(function (q) { return q.ok; }) ? 'zincir' : 'zincir-kirik'; ad = rp.map(function (q) { return q.ok || ('HATA:' + (q.hata || q.soru || '')); }).join(' + '); }
          else { var p = KM.planla(t); if (p.gecir) sonuc = '>'; else if (!p.p) sonuc = '0'; else if (p.p.hata) { sonuc = '!'; ad = p.p.hata; } else if (p.p.soru) { sonuc = '?'; ad = p.p.soru; }
            else { sonuc = 'ad'; ad = p.p.ad; if (!p.p.calis || !/Kaydet|DXF|Çıktı|Dışa|Pafta|3B|Yönetmelik|Kontrol|Rapor|Tema/.test(p.p.ad)) { var u = KM.uygula(p.p); if (u.hata) hata = u.hata; } } } } }
        catch (e) { hata = 'istisna: ' + e.message; }
        if (CAPP.kapat) CAPP.kapat(); if (K_aktif()) CKOM.iptal(true);
        R.o.push({ t: t, bek: x[1], sonuc: sonuc, ad: ad, hata: hata, tu: tutarli() }); });
      function K_aktif() { return !!CKOM.aktif; }`);
    const kat = (s) => s.toLocaleLowerCase('tr'), kotu = [];
    r.o.forEach((x) => { const ok = !x.hata && !x.tu.length && x.bek.split('|').some((a) => {
      if (a === '>' || a === '0') return x.sonuc === '>' || x.sonuc === '0'; if (a === '!' || a === '?') return x.sonuc === a; if (a === 'zincir') return x.sonuc === 'zincir';
      return x.sonuc === 'ad' && kat(x.ad).indexOf(kat(a)) >= 0; }); if (!ok) kotu.push(x.t + ' → ' + x.sonuc + ' ' + x.ad + ' ' + (x.hata || '') + ' ' + x.tu.join(',')); });
    assert.ok(B.length >= 300, 'banka en az 300 cümle'); assert.deepEqual(kotu, []);
  });
  ta('C2 geometri: kuzey duvar parçası kaldırılır (yalnız o odanın penceresi gider), oda büyütme alanı doğru değiştirir, pencereler boş yere oturur', async () => {
    const r = await kos(`sifirla(); var p0 = say('pencere'), w0 = say('duvar'); KM.yurut('salonun kuzey duvarını kaldır', { onaysiz: true }); R.a = { pencere: say('pencere') - p0, duvar: say('duvar') - w0, mutfakKapali: !!C.odaSinir(U.d, mahal('MUTFAK').x, mahal('MUTFAK').y), salonKapali: !!C.odaSinir(U.d, mahal('SALON').x, mahal('SALON').y), tu: tutarli() };
      sifirla(); var s0 = C.mahalAlan(U.d, mahal('SALON')), m0 = C.mahalAlan(U.d, mahal('MUTFAK')), sb = C.G.kapsam(U.d, [{ tip: 'pline', p: mahal('SALON').sinir, kapali: true }]);
      KM.yurut('salonu doğuya 1 m büyüt', { onaysiz: true }); R.b = { ds: C.mahalAlan(U.d, mahal('SALON')) - s0, dm: C.mahalAlan(U.d, mahal('MUTFAK')) - m0, beklenen: (sb[3] - sb[1]) / 100, tu: tutarli() };
      sifirla(); var once = U.d.v.filter(function (v) { return v.tip === 'pencere'; }).map(function (v) { return v.id; }); KM.yurut('mutfağa 2 pencere ekle', { onaysiz: true });
      var yeni = U.d.v.filter(function (v) { return v.tip === 'pencere' && once.indexOf(v.id) < 0; }); R.c = { n: yeni.length, tu: tutarli(), cakisma: U.d.v.filter(function (a) { return (a.tip === 'pencere' || a.tip === 'kapi'); }).some(function (a, i, L) { return L.some(function (b, j) { return j > i && a.duvar === b.duvar && Math.abs(a.s - b.s) < (a.gen + b.gen) / 2; }); }) };`);
    assert.deepEqual([r.a.pencere, r.a.duvar, r.a.mutfakKapali, r.a.salonKapali, r.a.tu.length], [-1, 0, true, false, 0], JSON.stringify(r.a));
    assert.ok(Math.abs(r.b.ds - r.b.beklenen) < .3 && Math.abs(r.b.dm + r.b.beklenen) < .3, JSON.stringify(r.b)); assert.equal(r.b.tu.length, 0);
    assert.deepEqual([r.c.n, r.c.tu.length, r.c.cakisma], [2, 0, false]);
  });
  ta('C3 güvenlik: 6+ silme önizleme bekler (çizim değişmez), Vazgeç değiştirmez, Uygula siler; zincir tek tek geri alınır', async () => {
    const r = await kos(`sifirla(); var n0 = U.d.v.length; var rp = KM.yurut('bütün pencereleri sil', {}); R.bekle = !!rp[0].onay && U.d.v.length === n0 && !!U.hayalet; KM.bekleyenOnay(false); R.vazgec = U.d.v.length === n0 && !U.hayalet;
      KM.yurut('bütün pencereleri sil', {}); KM.bekleyenOnay(true); R.sildi = say('pencere');
      sifirla(); var j0 = JSON.stringify(U.d.v); var rp2 = KM.yurut('mutfağa pencere ekle, sonra salonu ölçülendir, ardından MAHAL katmanını gizle', { onaysiz: true }); R.zincir = rp2.map(function (q) { return !!q.ok; });
      for (var i = 0; i < 3; i++) CAPP.geriAl(); R.geri = JSON.stringify(U.d.v) === j0;`);
    assert.deepEqual([r.bekle, r.vazgec, r.sildi], [true, true, 0]); assert.deepEqual(r.zincir, [true, true, true]); assert.equal(r.geri, true);
  });
  ta('C4 komut satırı ve Acadia sohbeti: cümle doğrudan çalışır; soru/detay/taslak başka katmana gider', async () => {
    const r = await kos(`sifirla(); var p0 = say('pencere'); CKOM.girdi('salona pencere ekle'); R.satir = say('pencere') - p0;
      sifirla(); CACADIA.gonder('banyoya küçük pencere ekle'); await bekle(50); var kartlar = document.querySelectorAll('.km-k'); R.kart = kartlar.length > 0 && /pencere/i.test(kartlar[kartlar.length - 1].textContent);
      CACADIA.gonder('salonun duvarını kaldır'); await bekle(50); R.soru = !!KM.bekleyen; CACADIA.gonder('kuzey'); await bekle(50); R.cevap = !KM.bekleyen;
      R.bizimDegil = ['pencere detayı çiz', '3+1 110 m² daire taslağı çiz', 'ötele ne işe yarar', 'salon kaç m² olmalı?', 'merhaba'].map(function (x) { return KM.bizim(x); });
      CKOM.basla('ACADIA'); R.komut = !!CKOM.aktif && CKOM.aktif.ad === 'ACADIA'; CKOM.iptal(true);`);
    assert.equal(r.satir, 1); assert.equal(r.kart, true); assert.deepEqual([r.soru, r.cevap], [true, true]);
    assert.deepEqual(r.bizimDegil, [false, false, false, false, false]); assert.equal(r.komut, true);
  });
}

(async () => {
  for (const [ad, fn] of bekleyen) { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 30).join('\n        ')); } }
  console.log('\n' + gec + ' test gecti' + (kal ? ' (' + kal + ' BASARISIZ)' : ''));
  process.exitCode = kal ? 1 : 0;
})();
