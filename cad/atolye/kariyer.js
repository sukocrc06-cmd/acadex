/* ===================== KARİYER YOLU · PROFESYONEL GÖREVLER (02.12.2026) =====================
   Okul yıllarından (eski yedi duraklı kampanya) sonra büro hayatı: stajyer mimar → yardımcı mimar → proje mimarı →
   proje yöneticisi → büro ortağı. Her rütbede gerçek büro işlerinden görevler: rölöve, belediye düzeltme notu,
   yangın ve erişilebilirlik kontrolü, metraj, maliyet, koordinasyon, hakediş, iskân, teklif. Her görevde belgeler
   (e-posta, tablo, çizim) ve adım adım sorular (seçmeli, sayısal, çoklu seçim, sıralama) vardır; cevap anında açıklanır.
   Rütbe açılır: önceki rütbede en az 3 görev %70+. Puan K.pratik['kariyer:' + id].p → XP.
   Mevzuat değerleri görev belgesinde "kabul" olarak verilir; gerçek projede güncel yönetmelik ve belediye esas alınır. */
(function () {
'use strict';
var A = window.ATL, U = A.U, $ = A.$, $$ = A.$$, X = A.X, K = A.K;

U.css(`
.kr-ust{display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;padding:18px 20px;border-radius:20px;background:var(--kart);border:1.5px solid var(--line);margin-bottom:18px}
.kr-ust svg.av{width:84px;height:auto}
.kr-ust h3{margin:0;color:var(--lac);font-size:24px}.kr-ust p{margin:2px 0 0;color:var(--muted)}
.kr-rut{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.kr-rut span{font:600 11px var(--mono);padding:3px 10px;border-radius:999px;background:var(--kag2);color:var(--muted)}.kr-rut span.on{background:var(--lac);color:#fff}.kr-rut span.ok{background:#E4F3EA;color:var(--yes)}
.kr-bol{margin:22px 0 10px;display:flex;align-items:baseline;gap:10px}.kr-bol h3{margin:0;color:var(--lac)}.kr-bol span{color:var(--muted);font-size:13.5px}
.kr-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.kr-k{position:relative;display:grid;grid-template-columns:54px 1fr;gap:12px;text-align:left;padding:14px;border-radius:16px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);transition:transform .2s var(--spring),box-shadow .2s}
.kr-k:hover:not(:disabled){transform:translateY(-3px);box-shadow:0 12px 28px rgba(14,33,64,.12)}
.kr-k:disabled{opacity:.55;cursor:not-allowed}
.kr-k svg{width:54px;height:auto}
.kr-k b{display:block;font:700 15.5px/1.25 var(--bas);color:var(--lac)}.kr-k small{display:block;color:var(--muted);font-size:12.5px;margin-top:3px}
.kr-k em{position:absolute;top:10px;right:12px;font:700 11px var(--mono);font-style:normal}
.kr-k .tg{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}.kr-k .tg i{font:600 10px var(--mono);font-style:normal;padding:2px 7px;border-radius:999px;background:var(--kag2);color:var(--muted)}
.kr-okul{border-radius:16px;border:1.5px dashed var(--line);padding:4px 14px;background:var(--kart)}
.kr-okul summary{cursor:pointer;font-weight:700;color:var(--lac);padding:10px 0}
.kr-p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;max-width:1300px;margin:0 auto;align-items:start}
.kr-belge{display:grid;gap:12px}
.kr-mail{border-radius:16px;background:#fff;border:1px solid var(--line);overflow:hidden;box-shadow:0 8px 24px rgba(14,33,64,.08)}
.kr-mail header{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;padding:12px 14px;background:#F4F6FA;border-bottom:1px solid var(--line)}
.kr-mail header svg{width:44px;height:auto}.kr-mail header b{display:block}.kr-mail header small{color:var(--muted)}
.kr-mail .ic{padding:14px 16px;font-size:14.5px;line-height:1.6}.kr-mail .ic p{margin:0 0 8px}
.kr-tab{width:100%;border-collapse:collapse;font-size:13.5px;background:#fff;border-radius:12px;overflow:hidden;border:1px solid var(--line)}
.kr-tab th,.kr-tab td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:left}.kr-tab th{background:#F4F6FA;font:600 12px var(--mono);text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.kr-tab td:last-child{font-family:var(--mono)}
.kr-not{padding:10px 14px;border-radius:12px;background:#FFF8E2;border-left:4px solid var(--sari);font-size:13.5px}
.kr-adim{padding:16px;border-radius:16px;background:var(--kart);border:1.5px solid var(--line)}
.kr-adim .s{font-weight:700;font-size:15px;margin:0 0 10px}
.kr-adim button.o{display:block;width:100%;text-align:left;margin:5px 0;padding:9px 12px;border-radius:10px;border:1.5px solid var(--line);background:#fff;font-size:14px}
.kr-adim button.o[aria-pressed=true]{border-color:var(--lac);background:#E8EEF7}
.kr-adim button.o.iyi{border-color:var(--yes);background:#E4F3EA}.kr-adim button.o.zay{border-color:var(--kir);background:#FBE6E0}
.kr-adim .ac{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#F4F6FA;font-size:14px}
.kr-adim .sira{display:grid;gap:6px}.kr-adim .sira div{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:#fff;border:1.5px solid var(--line);font-size:14px}
.kr-adim .sira i{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--kag2);font:700 12px var(--mono);font-style:normal}
.kr-adim .sira button{border:1px solid var(--line);background:#fff;border-radius:7px;min-width:30px;min-height:28px}
.kr-ilerle{display:flex;gap:4px;margin-bottom:10px}.kr-ilerle span{flex:1;height:6px;border-radius:6px;background:var(--kag2)}.kr-ilerle span.ok{background:var(--yes)}.kr-ilerle span.no{background:var(--kir)}.kr-ilerle span.on{background:var(--lac)}
@media (max-width:980px){.kr-p{grid-template-columns:1fr}.kr-ust{grid-template-columns:1fr}}
`);

var RUT = [
  { id: 'stajyer', ad: 'Stajyer mimar', alt: 'ölçmek, düzenlemek, öğrenmek', renk: '#2E8A5A', kisi: { cins: 'K', ten: '#EBC29E', sac: '#4A3426', kiyafet: '#3E6A8A' } },
  { id: 'yardimci', ad: 'Yardımcı mimar', alt: 'ruhsat dosyası ve kontrol', renk: '#2E5E78', kisi: { cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', kiyafet: '#2E5E78' } },
  { id: 'proje', ad: 'Proje mimarı', alt: 'revizyon, koordinasyon, maliyet', renk: '#7A4A7A', kisi: { cins: 'K', ten: '#E7BD98', sac: '#1E1A18', sacTip: 'topuz', kiyafet: '#7A4A7A' } },
  { id: 'yonetici', ad: 'Proje yöneticisi', alt: 'şantiye, hakediş, iskân', renk: '#C8573A', kisi: { cins: 'E', ten: '#E2B48C', sac: '#5A3A22', sakal: true, kiyafet: '#C8573A' } },
  { id: 'ortak', ad: 'Büro ortağı', alt: 'teklif, ekip, sözleşme', renk: '#16325C', kisi: { cins: 'K', ten: '#D49A6A', sac: '#A8A8A8', sacTip: 'topuz', gozluk: true, kiyafet: '#16325C' } }
];
var KIM = {
  sef: { ad: 'Selin Akar · büro şefi', kisi: { cins: 'K', ten: '#EBC29E', sac: '#3A2A22', sacTip: 'topuz', gozluk: true, kiyafet: '#2E4A6B' } },
  isveren: { ad: 'Murat Demir · işveren', kisi: { cins: 'E', ten: '#E2B48C', sac: '#2A2A2A', kiyafet: '#5A5A5A' } },
  belediye: { ad: 'İmar Müdürlüğü · kontrol mimarı', kisi: { cins: 'E', ten: '#D9A57C', sac: '#A8A8A8', gozluk: true, kiyafet: '#3A3A3A' } },
  statik: { ad: 'Ozan Ilgaz · statik müellif', kisi: { cins: 'E', ten: '#F0C8A4', sac: '#7A4A2A', kiyafet: '#4E7A4A' } },
  santiye: { ad: 'Hasan Usta · şantiye şefi', kisi: { cins: 'E', ten: '#B97E52', sac: '#2E241C', sakal: true, kiyafet: '#D9A23A' } },
  jüri: { ad: 'Yarışma raportörlüğü', kisi: { cins: 'K', ten: '#D49A6A', sac: '#1E1A18', kiyafet: '#7A4A7A' } }
};
/* adım tipleri: sec { s, o, d, ac } · sayi { s, v, tol, birim, ac } · coklu { s, o, d: [doğrular], ac } · sira { s, o (doğru sırada), ac } */
var G = [
  /* ---------- stajyer ---------- */
  { id: 'k01', r: 0, ad: 'Rölöve günü', kim: 'sef', sure: '1 gün', ozet: 'Eski bir dairenin odasını ölç, krokiye işle, köşegenle kontrol et.',
    belge: [{ t: 'mail', m: ['Günaydın! Bugün Moda’daki dairenin rölövesine gidiyorsun. Salonun ölçülerini aldın: 4,20 × 3,60 m. Köşegeni de ölçtün: 5,58 m.', 'Krokiyi büroya getirmeden önce birkaç şeyi kontrol et; rölövede yapılan hata projenin tamamına taşınır.'] }, { t: 'cizim', vb: '0 0 400 260', s: [['R', 60, 40, 280, 180, 'k'], ['L', 60, 220, 340, 40, 'y'], ['D', 60, 220, 340, 220, '4,20', 16], ['D', 60, 220, 60, 40, '3,60', 16], ['T', 210, 120, 'köşegen 5,58', 12]] }],
    adim: [
      { tip: 'sayi', s: 'Odanın alanı kaç m²?', v: 15.12, tol: .02, birim: 'm²', ac: '4,20 × 3,60 = 15,12 m².' },
      { tip: 'sayi', s: 'Oda tam dik olsaydı köşegen kaç m olurdu? (iki ondalık)', v: 5.53, tol: .01, birim: 'm', ac: '√(4,20² + 3,60²) = √30,60 ≈ 5,53 m.' },
      { tip: 'sec', s: 'Ölçülen köşegen 5,58 m. Ne yapmalısın?', o: ['Oda gönyesinde değil; ikinci köşegeni de ölç, farkı krokiye yaz', 'Fark küçük, yok say', 'Ölçüleri 5,53’e uyacak biçimde düzelt', 'Lazer metre bozuk, ölçüyü sil'], d: 0, ac: '5 cm fark odanın paralelkenar olduğunu gösterir. İki köşegeni de ölçüp nirengi (üçgenleme) ile çizersin.' },
      { tip: 'sira', s: 'Rölöve ölçü sırasını doğru diz.', o: ['Krokiyi elle çiz (oranlı)', 'Zincir ölçüleri al (duvar boyunca)', 'Köşegenleri ölç', 'Yükseklik, pencere parapeti ve lentoyu ölç', 'Fotoğrafla belgele'], ac: 'Önce kroki, sonra zincir ölçü, köşegen, yükseklikler ve fotoğraf. Fotoğrafsız rölöve eksiktir.' }
    ], ders: 'Rölöve, “neredeyse dik” köşeleri yakalamakla ilgilidir. Eski yapılarda hiçbir köşe 90° değildir.' },
  { id: 'k02', r: 0, ad: 'Katman standardına uydur', kim: 'sef', sure: '2 saat', ozet: 'Taşeron çizimini büro katman standardına göre düzelt.',
    belge: [{ t: 'mail', m: ['Taşerondan gelen kat planı karışık. Büro standardımız tabloda. Hangi nesneler yanlış katmanda, bul ve düzelt.'] }, { t: 'tablo', b: ['Nesne', 'Şu anki katman'], r: [['Kesilen duvar', 'A-DUVAR'], ['Ölçü zinciri', 'A-DUVAR'], ['Mobilya', '0'], ['Aks', 'A-AKS'], ['Mahal yazısı', 'A-YAZI'], ['Kolon taraması', 'A-MOBILYA']] }],
    adim: [
      { tip: 'coklu', s: 'Hangileri yanlış katmanda?', o: ['Ölçü zinciri (A-DUVAR)', 'Mobilya (0)', 'Kolon taraması (A-MOBILYA)', 'Kesilen duvar (A-DUVAR)', 'Aks (A-AKS)'], d: [0, 1, 2], ac: 'Ölçü A-OLCU’ya, mobilya A-MOBILYA’ya, kolon taraması S-KOLON ya da A-TARAMA’ya gider. 0 katmanına çizim yapılmaz.' },
      { tip: 'sec', s: 'Çizgi kalınlığını en doğru nereden yönetirsin?', o: ['Katmandan (her katmana çıktı kalınlığı)', 'Her nesneye tek tek', 'PDF’te sonradan', 'Renk tablosundan, katmana bakmadan'], d: 0, ac: 'Katmana bağlı kalınlık; tek yerden değişir, bütün paftaya yansır.' },
      { tip: 'sec', s: 'Hangi araç yanlış katmandaki bütün ölçüleri tek seferde seçer?', o: ['Hızlı seçim (QSELECT): tür = ölçü', 'Her ölçüye tek tek tıklamak', 'ZOOM', 'EXPLODE'], d: 0, ac: 'QSELECT ile türe ve katmana göre süzersin; sonra katmanını değiştirirsin.' }
    ], ders: 'Standart, ekibin ortak dilidir. Standart dışı çizim, en iyi tasarımı bile kullanılamaz kılar.' },
  { id: 'k03', r: 0, ad: 'Teknik föyden yalıtım seçimi', kim: 'sef', sure: '3 saat', ozet: 'Ters teras çatı için doğru yalıtımı ve kalınlığı bul.',
    belge: [{ t: 'mail', m: ['Ters teras çatı detayını çiziyoruz. Isı yalıtımı su yalıtımının üstünde, yani yağmura ve neme açık kalacak. Hedef: yalıtım katmanının ısıl direnci R ≥ 2,50 m²K/W.'] }, { t: 'tablo', b: ['Ürün', 'λ (W/mK)', 'Su emme', 'Yangın'], r: [['EPS levha', '0,036', 'orta', 'E'], ['XPS levha', '0,034', 'çok düşük', 'E'], ['Taş yünü sert', '0,038', 'yüksek (korumasız)', 'A1'], ['Cam yünü şilte', '0,040', 'yüksek', 'A1']] }],
    adim: [
      { tip: 'sec', s: 'Ters teras çatıda hangi ürün?', o: ['XPS levha', 'Cam yünü şilte', 'Taş yünü sert', 'EPS levha'], d: 0, ac: 'Ters çatıda yalıtım suya açıktır; su emmesi en düşük ürün XPS’tir.' },
      { tip: 'sayi', s: 'R = 2,50 için gereken XPS kalınlığı (cm, bir ondalık)?', v: 8.5, tol: .1, birim: 'cm', ac: 'd = R × λ = 2,50 × 0,034 = 0,085 m = 8,5 cm.' },
      { tip: 'sec', s: 'Piyasada 6, 8 ve 10 cm var. Hangisini yazarsın?', o: ['10 cm', '8 cm', '6 + 2 cm iki kat', '8 cm, hesap yaklaşık zaten'], d: 0, ac: 'Hesap 8,5 cm; bir üst kalınlık seçilir. 8 cm hedefin altında kalır.' }
    ], ders: 'Teknik föy, mimarın en çok okuduğu belgedir: λ, yangın sınıfı ve su davranışı birlikte değerlendirilir.' },
  { id: 'k04', r: 0, ad: 'İlk şantiye ziyareti', kim: 'santiye', sure: 'yarım gün', ozet: 'Kalıp ve donatı kontrolünde neye bakılır?',
    belge: [{ t: 'mail', m: ['Hocam yarın 2. kat döşeme betonunu dökeceğiz. Kalıp ve demir hazır, bir bakın da dökelim.'] }, { t: 'not', m: 'Döküm öncesi denetimi yapı denetim kuruluşu yapar; büronun temsilcisi olarak sen mimari projeye uygunluğa ve görünür hatalara bakarsın.' }],
    adim: [
      { tip: 'coklu', s: 'Döküm öncesi mimar olarak neleri kontrol edersin?', o: ['Döşeme boşlukları (şaft, merdiven) projedeki yerde mi', 'Pas payı takozları konmuş mu', 'Tesisat boruları ve kutuları yerinde mi', 'Kalıp yağı markası', 'Betonun rengi'], d: [0, 1, 2], ac: 'Boşluk, pas payı ve gömülü tesisat dökümden sonra düzeltilemez; kırmak pahalıdır.' },
      { tip: 'sec', s: 'Şaft boşluğu projeden 20 cm kaymış. Ne yaparsın?', o: ['Dökümü durdurur, statik müellif ve şefle düzeltirsin', 'Sonra kırarız der geçersin', 'Kendin kalıbı söküp taşırsın', 'Fotoğraf çekip yalnız büroya bildirirsin'], d: 0, ac: 'Hata dökümden önce düzeltilir; karar yetkilisi statik müellif ve yapı denetimdir, sen süreci başlatırsın.' },
      { tip: 'sira', s: 'Şantiye ziyaretini sırala.', o: ['Projeyi ve son revizyonu yanına al', 'Şantiye şefiyle durumu konuş', 'Yerinde ölç ve kontrol et', 'Şantiye defterine / tutanağa işle', 'Büroya rapor yaz'], ac: 'Belgesiz ziyaret yapılmamış sayılır: tutanak ve rapor şart.' }
    ], ders: 'Şantiyede “sonra hallederiz” en pahalı cümledir.' },
  { id: 'k05', r: 0, ad: 'Mahal listesi ve alan tablosu', kim: 'sef', sure: '2 saat', ozet: 'Daire mahal alanlarını topla, net ve brütü ayır.',
    belge: [{ t: 'tablo', b: ['Mahal', 'Net alan (m²)'], r: [['Salon', '28,40'], ['Mutfak', '9,60'], ['Yatak odası 1', '14,20'], ['Yatak odası 2', '11,50'], ['Banyo', '5,30'], ['WC', '2,10'], ['Hol', '8,90']] }, { t: 'not', m: 'Dış duvar dış yüzünden ölçülen daire alanı (brüt) 96,50 m².' }],
    adim: [
      { tip: 'sayi', s: 'Toplam net alan (m²)?', v: 80, tol: .01, birim: 'm²', ac: '28,40 + 9,60 + 14,20 + 11,50 + 5,30 + 2,10 + 8,90 = 80,00 m².' },
      { tip: 'sayi', s: 'Duvarların kapladığı alan (brüt − net)?', v: 16.5, tol: .01, birim: 'm²', ac: '96,50 − 80,00 = 16,50 m².' },
      { tip: 'sec', s: 'Satış sözleşmesinde “daire 96 m²” yazıyor; alıcı “içeride 80 m² var” diyor. Kim haklı?', o: ['İkisi de: 96,5 brüt, 80 net; sözleşmede hangisinin yazıldığı belirtilmeli', 'Yalnız alıcı', 'Yalnız satıcı', 'Hiçbiri'], d: 0, ac: 'Brüt ve net farklı ölçümlerdir; belgede açıkça yazılmalıdır.' }
    ], ders: 'Alan tablosu hem ruhsatın hem satışın temelidir; hangi alanın yazıldığını her zaman belirt.' },
  /* ---------- yardımcı mimar ---------- */
  { id: 'k06', r: 1, ad: 'Belediye düzeltme notu', kim: 'belediye', sure: '2 gün', ozet: 'Ruhsat dosyası düzeltmeye döndü; notları değerlendir.',
    belge: [{ t: 'mail', m: ['Sayın müellif, dosyanız aşağıdaki gerekçelerle düzeltmeye iade edilmiştir:', '1) Ön bahçe mesafesi 4,50 m çizilmiş; imar durumu 5,00 m. 2) Ortak merdivende rıht 19 cm. 3) Otopark hesabı eksik. 4) Pafta antetinde müellif imzası yok.'] }, { t: 'not', m: 'Bu görev için kabuller: kat yüksekliği 3,04 m, ortak merdivende rıht ≤ 18 cm; konutta her daire için 1 otopark (belediyenin otopark yönetmeliğine göre değişir). Bina 8 dairelik.' }],
    adim: [
      { tip: 'coklu', s: 'Hangi notlar projeyi değiştirmeyi gerektirir?', o: ['Ön bahçe 4,50 → 5,00 m', 'Rıht 19 cm', 'Otopark hesabı', 'Antet imzası'], d: [0, 1, 2], ac: 'İmza dosya eksiğidir; diğer üçü tasarım değişikliği ister.' },
      { tip: 'sayi', s: '3,04 m kat yüksekliğinde rıht ≤ 18 cm için en az kaç rıht gerekir?', v: 17, tol: 0, birim: 'rıht', ac: '304 ÷ 18 = 16,9 → 17 rıht; r = 304 / 17 ≈ 17,9 cm.' },
      { tip: 'sayi', s: 'Gereken otopark sayısı?', v: 8, tol: 0, birim: 'araç', ac: '8 daire × 1 = 8 araç (kabul).' },
      { tip: 'sec', s: 'Ön bahçe 50 cm artınca blok derinliği azalıyor. İlk ne yaparsın?', o: ['Kütleyi geri çek, emsali ve planı yeniden kontrol et', 'Balkonu ön bahçeye taşı', 'Belediyeye itiraz et, beklemeye al', 'Notu yok say'], d: 0, ac: 'Çekme mesafesi pazarlık konusu değildir; tasarım yeni sınıra uydurulur.' }
    ], ders: 'Düzeltme notu bir eleştiri değil, kontrol listesidir. Her maddeye yazılı cevap ver.' },
  { id: 'k07', r: 1, ad: 'Erişilebilir giriş revizyonu', kim: 'isveren', sure: '1 gün', ozet: 'Girişe rampa ekle: uzunluk ve sahanlık hesabı.',
    belge: [{ t: 'mail', m: ['Hocam, giriş merdiveninin yanına engelli rampası eklemek istiyoruz. Giriş kotu bahçeden 75 cm yukarıda. Bahçede 15 m yerimiz var.'] }, { t: 'not', m: 'Büro rehberindeki kabul (TS 9111’in güncel tablosundan kontrol edilir): yükseklik 50 cm’yi aşan rampalarda eğim en çok %6; rampa kolu 9 m’yi aşmaz, kollar arasında en az 150 cm sahanlık.' }],
    adim: [
      { tip: 'sayi', s: '%6 eğimle toplam yatay rampa uzunluğu (m)?', v: 12.5, tol: .05, birim: 'm', ac: '0,75 ÷ 0,06 = 12,5 m.' },
      { tip: 'sayi', s: 'En az kaç ara sahanlık gerekir?', v: 1, tol: 0, birim: 'adet', ac: '12,5 m, 9 m’lik iki kola bölünür (ör. 6,25 + 6,25): arada 1 sahanlık.' },
      { tip: 'sayi', s: 'Rampa + ara sahanlık + baş ve sondaki 150 cm’lik sahanlıklar toplam kaç m yer kaplar (düz rampa)?', v: 17, tol: .05, birim: 'm', ac: '12,5 + 1,5 + 1,5 + 1,5 = 17 m; 15 m’ye sığmaz, rampa U dönüşlü yapılmalı.' },
      { tip: 'sec', s: '15 m yere en iyi çözüm?', o: ['İki kollu, U dönüşlü rampa (sahanlıkta dönüş)', 'Eğimi %10’a çıkarmak', 'Rampayı arka kapıya almak', 'Rampa yerine yalnız merdiven'], d: 0, ac: 'Eğimi artırmak yasaya aykırı; arka kapı ayrımcı. Dönüşlü rampa yeri kısaltır.' }
    ], ders: 'Erişilebilir giriş ana giriştir; sonradan eklenen rampa bile ön cepheye yakışmalıdır.' },
  { id: 'k08', r: 1, ad: 'Yangın kaçış kontrolü', kim: 'sef', sure: '1 gün', ozet: 'Ofis katında kullanıcı yükü ve çıkış sayısı.',
    belge: [{ t: 'not', m: 'Görev kabulleri (gerçek değerler Binaların Yangından Korunması Hakkında Yönetmelik tablolarından alınır): ofiste kişi başı 10 m²; kullanıcı yükü 50’yi aşan katta en az iki çıkış; iki çıkış birbirinden yeterince uzak olmalı.' }, { t: 'tablo', b: ['Kat', 'Brüt alan'], r: [['Zemin', '620 m²'], ['1. kat', '800 m²'], ['2. kat', '800 m²']] }],
    adim: [
      { tip: 'sayi', s: '1. katın kullanıcı yükü (kişi)?', v: 80, tol: 0, birim: 'kişi', ac: '800 ÷ 10 = 80 kişi.' },
      { tip: 'sec', s: 'Bu kat için kaç çıkış gerekir (kabule göre)?', o: ['En az 2', '1 yeter', 'Asansör çıkış sayılırsa 1', '3'], d: 0, ac: '80 > 50 → en az iki çıkış.' },
      { tip: 'coklu', s: 'Hangileri kaçış yolu olarak sayılamaz?', o: ['Asansör', 'Kilitli arşiv odasından geçen yol', 'Korunumlu merdiven', 'Mutfaktan geçen yol (tek çıkış)'], d: [0, 1, 3], ac: 'Kaçış yolu kilitsiz, sürekli ve korunumlu olmalı; asansör kaçış yolu değildir.' }
    ], ders: 'Yangın kaçışı planın ilk kararlarından biridir; en sona bırakılırsa plan baştan çizilir.' },
  { id: 'k09', r: 1, ad: 'Metraj: sıva ve boya', kim: 'sef', sure: '3 saat', ozet: 'Bir odanın duvar sıvası ve boya metrajı.',
    belge: [{ t: 'tablo', b: ['Kalem', 'Ölçü'], r: [['Oda', '5,00 × 4,00 m'], ['Net yükseklik', '2,80 m'], ['Kapı', '0,90 × 2,10 m (1 adet)'], ['Pencere', '1,50 × 1,40 m (1 adet)']] }, { t: 'not', m: 'Metraj kuralı (öğretim için): açıklıklar duvar alanından düşülür; tavan ayrı kalemdir.' }],
    adim: [
      { tip: 'sayi', s: 'Açıklıklar düşülmeden duvar alanı (m²)?', v: 50.4, tol: .01, birim: 'm²', ac: 'Çevre 18 m × 2,80 = 50,40 m².' },
      { tip: 'sayi', s: 'Açıklıklar düşüldükten sonra duvar sıva alanı (m², iki ondalık)?', v: 46.41, tol: .02, birim: 'm²', ac: '50,40 − (1,89 + 2,10) = 46,41 m².' },
      { tip: 'sayi', s: 'Tavan dahil toplam boya alanı (m²)?', v: 66.41, tol: .02, birim: 'm²', ac: '46,41 + 20,00 = 66,41 m².' }
    ], ders: 'Metraj, çizimin parasal karşılığıdır; her kalemi kural ve birimiyle yaz.' },
  { id: 'k10', r: 1, ad: 'Doğrama listesi', kim: 'sef', sure: '2 saat', ozet: 'Kapı ve pencereleri tipine göre say ve adlandır.',
    belge: [{ t: 'tablo', b: ['Doğrama', 'Ölçü', 'Adet'], r: [['Oda kapısı', '90 × 210', '4'], ['Islak hacim kapısı', '80 × 210', '2'], ['Daire giriş kapısı', '100 × 210', '1'], ['Pencere', '150 × 140', '3'], ['Banyo penceresi', '60 × 60', '1']] }],
    adim: [
      { tip: 'sayi', s: 'Toplam kapı adedi?', v: 7, tol: 0, birim: 'adet', ac: '4 + 2 + 1 = 7.' },
      { tip: 'sayi', s: 'Kaç farklı kapı tipi (K1, K2…) tanımlarsın?', v: 3, tol: 0, birim: 'tip', ac: 'Ölçü ve işlev farkı: 90, 80 ve 100 cm → K1, K2, K3.' },
      { tip: 'sec', s: 'Doğrama listesinde her tip için hangisi mutlaka yazılır?', o: ['Ölçü, açılış yönü, malzeme ve adet', 'Yalnız adet', 'Yalnız renk', 'Yalnız fiyat'], d: 0, ac: 'Üretici listeden imalat yapar: ölçü, yön, malzeme, aksesuar, adet.' }
    ], ders: 'Doğrama listesi, planla üretim arasındaki köprüdür.' },
  /* ---------- proje mimarı ---------- */
  { id: 'k11', r: 2, ad: 'İşveren revizyonu', kim: 'isveren', sure: '1 hafta', ozet: '3+1 daireyi 2+1 + çalışma odasına dönüştür.',
    belge: [{ t: 'mail', m: ['Merhaba, eşimle evden çalışıyoruz. Üçüncü yatak odası (10,5 m²) yerine çalışma odası ve misafir WC istiyoruz. Islak hacim komşu duvarda. Mümkün mü?'] }],
    adim: [
      { tip: 'sec', s: 'Misafir WC’yi nereye koymak en doğru?', o: ['Mevcut banyonun yanına, ortak tesisat duvarına', 'Salonun ortasına', 'Dış duvara, tesisattan uzağa', 'Balkona'], d: 0, ac: 'Islak hacimler ortak tesisat şaftında toplanır.' },
      { tip: 'sayi', s: 'WC 2,0 m² olursa çalışma odasına kaç m² kalır?', v: 8.5, tol: .01, birim: 'm²', ac: '10,5 − 2,0 = 8,5 m².' },
      { tip: 'coklu', s: 'Revizyonda hangi belgeler güncellenmeli?', o: ['Mimari plan ve alan tablosu', 'Sıhhi tesisat projesi', 'Elektrik projesi (priz/aydınlatma)', 'Statik proje (taşıyıcı değişmiyorsa)'], d: [0, 1, 2], ac: 'Taşıyıcıya dokunulmuyorsa statik değişmez; diğer disiplinler güncellenir, gerekirse tadilat ruhsatı alınır.' }
    ], ders: 'İşveren isteği bir tasarım sorusudur; her revizyonun bütün disiplinlere etkisini düşün.' },
  { id: 'k12', r: 2, ad: 'Kiriş pencereyi kesiyor', kim: 'statik', sure: '2 gün', ozet: 'Statik ve mimari kesit çakışması.',
    belge: [{ t: 'mail', m: ['Cephe aksında kirişi 30 × 60 yapmam gerekiyor; açıklık büyük. Döşeme üst kotu +3,00. Mimari kesitte pencere lentosu +2,40 görünüyor.'] }, { t: 'cizim', vb: '0 0 400 260', s: [['R', 40, 30, 320, 20, 'k'], ['R', 300, 50, 30, 60, 'v'], ['L', 20, 230, 380, 230, 'k'], ['R', 300, 140, 30, 90, 'i'], ['T', 315, 125, 'pencere?', 10], ['T', 200, 22, 'döşeme +3,00', 11], ['T', 255, 85, 'kiriş 60', 10]] }],
    adim: [
      { tip: 'sayi', s: 'Kirişin alt kotu kaç m?', v: 2.4, tol: .001, birim: 'm', ac: '+3,00 − 0,60 = +2,40.' },
      { tip: 'sayi', s: 'Parapet 0,90 m ve lento payı 0,10 m ise en yüksek pencere boyu (m)?', v: 1.4, tol: .001, birim: 'm', ac: '2,40 − 0,10 − 0,90 = 1,40 m.' },
      { tip: 'coklu', s: 'Hangi çözümler mimari ve statik açıdan konuşulabilir?', o: ['Pencereyi 140 cm’ye indirmek', 'Statikçiyle ters kiriş ya da yassı kiriş seçeneğini değerlendirmek', 'Kirişi pencere için kesmek', 'Aks aralığını azaltıp kirişi küçültmek'], d: [0, 1, 3], ac: 'Kiriş kesilmez; tasarım ya da strüktür birlikte değiştirilir.' }
    ], ders: 'Koordinasyon, iki müellifin aynı kesitte buluşmasıdır. Kesiti erken çiz.' },
  { id: 'k13', r: 2, ad: 'Ön maliyet tahmini', kim: 'isveren', sure: '1 gün', ozet: 'Birim fiyatla yaklaşık maliyet.',
    belge: [{ t: 'not', m: 'Öğretim amaçlı örnek: brüt inşaat alanı 1800 m², büronun güncel örnek birim maliyeti 20.000 TL/m² (gerçek değer yıl, sınıf ve bölgeye göre değişir). Beklenmeyen giderler için %10 pay.' }],
    adim: [
      { tip: 'sayi', s: 'Yapım maliyeti (milyon TL)?', v: 36, tol: .01, birim: 'milyon TL', ac: '1800 × 20.000 = 36.000.000 TL.' },
      { tip: 'sayi', s: '%10 pay ile toplam (milyon TL)?', v: 39.6, tol: .01, birim: 'milyon TL', ac: '36 × 1,10 = 39,6 milyon TL.' },
      { tip: 'sec', s: 'İşveren bütçesi 35 milyon. İlk önerin?', o: ['Alan ve malzeme seçeneklerini birlikte gözden geçiren bir değer mühendisliği toplantısı', 'Deprem donatısını azaltmak', 'Yalıtımı tamamen çıkarmak', 'Hiçbir şey; sonra bakarız'], d: 0, ac: 'Güvenlikten kısılmaz; alan, biçim ve bitiş malzemeleri üzerinden seçenek sunulur.' }
    ], ders: 'Maliyet, tasarımın bir boyutudur; ilk eskizden itibaren takip et.' },
  { id: 'k14', r: 2, ad: 'Enerji: duvarı iyileştir', kim: 'isveren', sure: '2 gün', ozet: 'Mevcut duvarın U değerini hesapla, iyileştirme seç.',
    belge: [{ t: 'tablo', b: ['Katman', 'd (m)', 'λ (W/mK)'], r: [['İç sıva', '0,02', '0,87'], ['Tuğla', '0,19', '0,45'], ['Dış sıva', '0,03', '0,87']] }, { t: 'not', m: 'Rsi + Rse = 0,17 m²K/W. Hedef U ≤ 0,40 W/m²K (görev kabulü; bölgenin TS 825 değerini kontrol et).' }],
    adim: [
      { tip: 'sayi', s: 'Mevcut duvarın U değeri (iki ondalık)?', v: 1.53, tol: .02, birim: 'W/m²K', ac: 'R = 0,17 + 0,023 + 0,422 + 0,034 = 0,649 → U ≈ 1,54. (1,53–1,55 kabul)' },
      { tip: 'sayi', s: 'U ≤ 0,40 için eklenecek EPS (λ 0,036) en az kaç cm (bir ondalık)?', v: 6.7, tol: .2, birim: 'cm', ac: 'Gereken R = 2,50; eksik 2,50 − 0,65 = 1,85 → d = 1,85 × 0,036 ≈ 0,067 m → 8 cm seçilir.' },
      { tip: 'sec', s: 'Yalıtımı nereye koyarsın?', o: ['Dışa (mantolama): ısı köprülerini örter', 'İçe: daha ucuz, köprüler kalır ama uygundur', 'Tuğlanın ortasına', 'Yalnız çatıya'], d: 0, ac: 'Dıştan kesintisiz yalıtım kolon-kiriş köprülerini de örter ve yoğuşma riskini azaltır.' }
    ], ders: 'Enerji iyileştirmesi hesapla başlar, detayla biter.' },
  { id: 'k15', r: 2, ad: 'Yarışma teslimi', kim: 'jüri', sure: '3 hafta', ozet: 'Şartnameye uygunluk ve anonimlik.',
    belge: [{ t: 'mail', m: ['Şartname özeti: en çok 3 adet A1 yatay pafta; her paftanın sağ üstünde 5 haneli rumuz; paftalarda ve raporda kimliği belli eden hiçbir işaret olmayacak; rapor en çok 2 sayfa.'] }, { t: 'tablo', b: ['Hazırlanan', 'Durum'], r: [['Pafta', '4 adet A1'], ['Rumuz', '4 haneli: 2718'], ['Rapor', '2 sayfa'], ['Antet', 'büro logosu var']] }],
    adim: [
      { tip: 'coklu', s: 'Hangileri şartnameye aykırı?', o: ['4 pafta', '4 haneli rumuz', 'Büro logosu', '2 sayfalık rapor'], d: [0, 1, 2], ac: 'Pafta sayısı, rumuz biçimi ve anonimlik ihlali eleme nedenidir.' },
      { tip: 'sec', s: 'Logo paftada kalırsa ne olur?', o: ['Proje elenebilir (anonimlik ihlali)', 'Puan düşer ama değerlendirilir', 'Jüri fark etmez', 'Ödül artar'], d: 0, ac: 'Mimarlık yarışmaları anonimdir; kimlik belirten işaret değerlendirme dışı bırakılma nedenidir.' }
    ], ders: 'Yarışmada ilk jüri şartnamedir: teslimi kontrol listesiyle yap.' },
  /* ---------- proje yöneticisi ---------- */
  { id: 'k16', r: 3, ad: 'İş programı', kim: 'santiye', sure: '1 gün', ozet: 'Kritik yol ve toplam süre.',
    belge: [{ t: 'tablo', b: ['İş', 'Süre', 'Önceki iş'], r: [['Kazı', '2 hafta', '—'], ['Temel', '3 hafta', 'Kazı'], ['Kaba inşaat', '16 hafta', 'Temel'], ['Çatı', '3 hafta', 'Kaba inşaat'], ['İnce işler', '14 hafta', 'Çatı'], ['Peyzaj', '3 hafta', 'Çatı (ince işlerle paralel)']] }],
    adim: [
      { tip: 'sira', s: 'İşleri doğru sıraya koy.', o: ['Kazı', 'Temel', 'Kaba inşaat', 'Çatı', 'İnce işler'], ac: 'Her iş bir öncekinin bitmesine bağlı.' },
      { tip: 'sayi', s: 'Toplam süre (hafta)?', v: 38, tol: 0, birim: 'hafta', ac: '2 + 3 + 16 + 3 + 14 = 38; peyzaj ince işlerle paralel ve daha kısa, süreyi uzatmaz.' },
      { tip: 'sec', s: 'Kaba inşaat 2 hafta gecikirse bitiş?', o: ['2 hafta gecikir (kritik yol)', 'Değişmez', '1 hafta gecikir', 'Peyzaj kısalır, telafi olur'], d: 0, ac: 'Kaba inşaat kritik yoldadır; gecikme doğrudan bitişe yansır.' }
    ], ders: 'Kritik yolu bilmeyen yönetici, nereye kaynak koyacağını da bilmez.' },
  { id: 'k17', r: 3, ad: 'Hakediş kontrolü', kim: 'santiye', sure: '1 gün', ozet: 'Yüklenicinin hakedişinde metraj farkı.',
    belge: [{ t: 'tablo', b: ['Kalem', 'Proje metrajı', 'Hakediş'], r: [['İç sıva', '1240 m²', '1385 m²'], ['Seramik', '310 m²', '308 m²']] }, { t: 'not', m: 'İç sıva birim fiyatı (örnek): 450 TL/m².' }],
    adim: [
      { tip: 'sayi', s: 'İç sıvada fazla istenen alan (m²)?', v: 145, tol: 0, birim: 'm²', ac: '1385 − 1240 = 145 m².' },
      { tip: 'sayi', s: 'Fazla istenen tutar (TL)?', v: 65250, tol: 1, birim: 'TL', ac: '145 × 450 = 65.250 TL.' },
      { tip: 'sec', s: 'Ne yaparsın?', o: ['Yerinde ortak ölçüm (tespit tutanağı) yapar, farkı belgeyle çözersin', 'Hakedişi olduğu gibi onaylarsın', 'Yükleniciyi işten atarsın', 'Fazlayı seramikten düşersin'], d: 0, ac: 'Metraj farkları yerinde ortak ölçümle ve tutanakla çözülür.' }
    ], ders: 'Hakediş, güvenin değil ölçümün belgesidir.' },
  { id: 'k18', r: 3, ad: 'Şantiye sorusu: denizlik', kim: 'santiye', sure: '1 gün', ozet: 'Detay sorusuna cevap (RFI).',
    belge: [{ t: 'mail', m: ['Hocam denizliği düz mü koyalım? Taş ustası duvar hizasında kesmek istiyor, damlalığa gerek yok diyor.'] }],
    adim: [
      { tip: 'coklu', s: 'Cevabında hangileri olmalı?', o: ['Denizlik dışa eğimli olmalı', 'Duvardan en az 3–4 cm taşmalı', 'Altında damlalık bulunmalı', 'Duvar hizasında kesilmeli'], d: [0, 1, 2], ac: 'Eğim, taşma ve damlalık suyu cepheden uzaklaştırır; hizada kesilen denizlik cepheyi kirletir.' },
      { tip: 'sec', s: 'Cevabı nasıl verirsin?', o: ['Yazılı, detay çizimiyle ve tarihli', 'Telefonda sözlü', 'Ustaya bırakırım', 'Bir sonraki ziyarette'], d: 0, ac: 'Şantiye soruları yazılı ve çizimle cevaplanır; sorumluluk böyle izlenir.' }
    ], ders: 'İyi detay, şantiyede tekrar sorulmayan detaydır.' },
  { id: 'k19', r: 3, ad: 'Bütçe aşımı toplantısı', kim: 'isveren', sure: '1 toplantı', ozet: '%12 aşımda değer mühendisliği.',
    belge: [{ t: 'mail', m: ['Teklifler geldi, bütçeyi %12 aşıyoruz. Toplantıda ne önereceksiniz?'] }],
    adim: [
      { tip: 'coklu', s: 'Hangi öneriler kabul edilebilir?', o: ['Cephe kaplamasında eş performanslı daha ekonomik malzeme', 'Doğrama bölünmelerini standart ölçülere çekmek', 'Deprem perdelerini azaltmak', 'Isı yalıtımını kaldırmak', 'Bazı ince işleri ikinci etaba bırakmak'], d: [0, 1, 4], ac: 'Taşıyıcı güvenlik ve enerji performansından kısılmaz; malzeme, standartlaşma ve etaplama konuşulur.' },
      { tip: 'sec', s: 'Toplantıdan sonra ilk iş?', o: ['Kararları tutanağa yazıp taraflara göndermek', 'Hemen çizimi değiştirmek', 'Beklemek', 'Yükleniciye telefon'], d: 0, ac: 'Karar tutanaksız uygulanmaz.' }
    ], ders: 'Değer mühendisliği, kaliteyi koruyarak maliyeti düşürmektir; kalite düşürmek değil.' },
  { id: 'k20', r: 3, ad: 'İskân öncesi kontrol', kim: 'sef', sure: '1 hafta', ozet: 'Yapı kullanma izni dosyası.',
    belge: [{ t: 'not', m: 'Belgeler belediyeye ve yapının türüne göre değişir; dosya hazırlanmadan önce ilgili belediyenin güncel listesi alınır.' }],
    adim: [
      { tip: 'coklu', s: 'Yapı kullanma izni dosyasında genellikle hangileri istenir?', o: ['Yapı denetim kuruluşunun iş bitirme / tamamlama belgeleri', 'Enerji kimlik belgesi', 'Varsa asansör tescil belgesi', 'Mimarın lise diploması', 'Yeniden zemin etüdü'], d: [0, 1, 2], ac: 'Denetim, enerji ve donanım belgeleri istenir; diploma ve yeniden etüt istenmez.' },
      { tip: 'sec', s: 'Yerinde ruhsat projesinden farklı bir balkon kapaması görüldü. Ne olur?', o: ['Aykırılık giderilmeden ya da projesi onaylanmadan izin verilmez', 'İzin verilir, sonra düzeltilir', 'Para cezası öder, iskân alırsın', 'Fark etmez'], d: 0, ac: 'Projeye aykırılık yapı kullanma iznini engeller.' }
    ], ders: 'İskân, projenin söz verdiği yapının gerçekten yapıldığının belgesidir.' },
  /* ---------- büro ortağı ---------- */
  { id: 'k21', r: 4, ad: 'Hizmet teklifi', kim: 'isveren', sure: '2 gün', ozet: 'Mimarlık hizmet bedelini hesapla.',
    belge: [{ t: 'not', m: 'Öğretim amaçlı örnek: yaklaşık yapı maliyeti 36 milyon TL; büro bu iş için maliyetin %5’ini teklif ediyor (meslek odasının en az ücret esasları ve sözleşme koşulları ayrıca kontrol edilir).' }],
    adim: [
      { tip: 'sayi', s: 'Hizmet bedeli (milyon TL)?', v: 1.8, tol: .001, birim: 'milyon TL', ac: '36 × 0,05 = 1,8 milyon TL.' },
      { tip: 'sira', s: 'Ödemeyi aşamalara böl (sıraya koy).', o: ['Avan proje', 'Ruhsat projesi', 'Uygulama projesi', 'Şantiye müellif denetimi'], ac: 'Hizmet aşamaları projeyle ilerler; ödeme planı da öyle.' },
      { tip: 'sec', s: 'Teklifte mutlaka ne olmalı?', o: ['Hizmet kapsamı, aşamalar, revizyon sayısı ve süre', 'Yalnız toplam fiyat', 'Yalnız logo', 'Rakip büroların fiyatı'], d: 0, ac: 'Kapsamı yazılmamış teklif, bitmeyen revizyon demektir.' }
    ], ders: 'İyi teklif, işin sınırlarını çizer.' },
  { id: 'k22', r: 4, ad: 'Ekip planlama', kim: 'sef', sure: 'yarım gün', ozet: 'Adam-saat ve süre hesabı.',
    belge: [{ t: 'tablo', b: ['Aşama', 'Tahmini adam-saat'], r: [['Avan', '300'], ['Ruhsat', '400'], ['Uygulama', '500']] }, { t: 'not', m: 'Ekip 3 kişi, kişi başı haftada 40 saat bu projeye ayrılabiliyor.' }],
    adim: [
      { tip: 'sayi', s: 'Toplam adam-saat?', v: 1200, tol: 0, birim: 'saat', ac: '300 + 400 + 500 = 1200.' },
      { tip: 'sayi', s: 'Kaç haftada biter?', v: 10, tol: 0, birim: 'hafta', ac: '1200 ÷ (3 × 40) = 10 hafta.' },
      { tip: 'sec', s: 'İşveren 8 hafta istiyor. Doğru cevap?', o: ['Ek ekip üyesi ya da kapsamın etaplanması; aksi hâlde süre gerçekçi değil', 'Fazla mesaiyle hallederiz', 'Kabul ederiz, bakarız', 'Kaliteyi düşürürüz'], d: 0, ac: 'Kaynak ya da kapsam değişmeden süre kısalmaz.' }
    ], ders: 'Süre sözü vermeden önce adam-saati hesapla.' },
  { id: 'k23', r: 4, ad: 'Hizmet sözleşmesi', kim: 'isveren', sure: '1 gün', ozet: 'Sözleşmede olması gereken maddeler.',
    belge: [{ t: 'mail', m: ['Sözleşme taslağını hazırlar mısınız? Hızlı olsun, iki maddelik bir şey yeter.'] }],
    adim: [
      { tip: 'coklu', s: 'Hangi maddeler mimarlık hizmet sözleşmesinde yer almalı?', o: ['Hizmetin kapsamı ve aşamaları', 'Bedel ve ödeme planı', 'Revizyon sınırı ve ek iş tanımı', 'Fikrî haklar (proje kimin?)', 'Müellifin yapı malzemesi satma zorunluluğu'], d: [0, 1, 2, 3], ac: 'Kapsam, bedel, revizyon ve fikrî haklar olmazsa olmaz; malzeme satışı mimarlık hizmeti değildir.' },
      { tip: 'sec', s: '“İki maddelik” sözleşme önerisine cevabın?', o: ['Kapsamlı bir sözleşmenin iki tarafı da koruduğunu açıklayıp taslağı gönderirim', 'Kabul ederim', 'Sözleşmesiz başlarım', 'İşi bırakırım'], d: 0, ac: 'Sözleşme, iş bozulduğunda değil, iş başlarken önemlidir.' }
    ], ders: 'Mimarlık bir hizmettir; hizmetin sınırı sözleşmede yazar.' }
];
A.KARIYER_G = G;
/* "65.250" → 65250 · "15,12" → 15.12 · "1.234,5" → 1234.5 */
var sayiCoz = function (s) { s = String(s || '').replace(/\s/g, ''); if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s); };
var puan = function (id) { var r = K.pratik['kariyer:' + id]; return r ? r.p : null; };
var rutbeAcik = function (i) { return i === 0 || G.filter(function (g) { return g.r === i - 1 && puan(g.id) >= 70; }).length >= 3; };
var mevcutRutbe = function () { var r = 0; RUT.forEach(function (x, i) { if (rutbeAcik(i)) r = i; }); return r; };
var kisiSVG = function (o, vb) { return '<svg class="av" viewBox="' + (vb || '-70 -340 140 210') + '" aria-hidden="true">' + A.kisi(Object.assign({ x: 0, y: 0, ifade: 'rahat' }, o)) + '</svg>'; };

/* ---------------- ekran ---------------- */
A.kariyerEkran = function (kap, okul) {
  var mr = mevcutRutbe(), bit = G.filter(function (g) { return puan(g.id) >= 70; }).length;
  kap.innerHTML = '<div class="kr-ust">' + kisiSVG(RUT[mr].kisi) + '<div><span class="k">kariyer · ' + bit + ' / ' + G.length + ' görev</span><h3>' + X(RUT[mr].ad) + '</h3><p>' + X(RUT[mr].alt) + '. Bir sonraki rütbe için bu rütbede en az üç görevi %70 ile bitir.</p><div class="kr-rut">' + RUT.map(function (r, i) { return '<span class="' + (i === mr ? 'on' : rutbeAcik(i + 1) && i < mr ? 'ok' : '') + '">' + X(r.ad) + '</span>'; }).join('') + '</div></div>' + U.halka(bit / G.length, 70, '#2E8A5A', bit + '/' + G.length) + '</div>' +
    '<details class="kr-okul"><summary>Okul yılları: yedi duraklı ders ve alıştırma yolu</summary><div class="kr-okul-ic"></div></details>' +
    RUT.map(function (r, i) { var ac = rutbeAcik(i); return '<div class="kr-bol"><h3 style="color:' + r.renk + '">' + (ac ? '' : '🔒 ') + X(r.ad) + '</h3><span>' + X(r.alt) + '</span></div><div class="kr-g">' + G.filter(function (g) { return g.r === i; }).map(function (g) { var p = puan(g.id), k = KIM[g.kim]; return '<button type="button" class="kr-k" data-kg="' + g.id + '"' + (ac ? '' : ' disabled') + '>' + kisiSVG(k.kisi) + '<span><b>' + X(g.ad) + '</b><small>' + X(g.ozet) + '</small><span class="tg"><i>' + X(k.ad.split(' · ')[1] || k.ad) + '</i><i>' + X(g.sure) + '</i><i>' + g.adim.length + ' adım</i></span></span>' + (p != null ? '<em style="color:' + (p >= 70 ? 'var(--yes)' : 'var(--kir)') + '">%' + p + '</em>' : '') + '</button>'; }).join('') + '</div>'; }).join('');
  var oi = $('.kr-okul-ic', kap); if (okul) okul(oi); var h = $('.at-bas', oi); if (h) h.remove();
  $$('[data-kg]', kap).forEach(function (b) { b.onclick = function () { gorevAc(b.getAttribute('data-kg')); }; });
};

/* ---------------- görev ---------------- */
var belgeHTML = function (b, g) {
  if (b.t === 'mail') { var k = KIM[g.kim]; return '<article class="kr-mail"><header>' + kisiSVG(k.kisi) + '<span><b>' + X(k.ad) + '</b><small>Konu: ' + X(g.ad) + ' · süre ' + X(g.sure) + '</small></span></header><div class="ic">' + b.m.map(function (x) { return '<p>' + X(x) + '</p>'; }).join('') + '</div></article>'; }
  if (b.t === 'tablo') return '<table class="kr-tab"><thead><tr>' + b.b.map(function (x) { return '<th>' + X(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.r.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + X(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  if (b.t === 'not') return '<div class="kr-not">' + X(b.m) + '</div>';
  if (b.t === 'cizim') return '<div class="cz-oy">' + A.cizimSVG([{ s: b.s }], 1, b.vb) + '</div>';
  return '';
};
var gorevAc = function (id) {
  var g = G.filter(function (x) { return x.id === id; })[0], r = RUT[g.r], kap = A.simAc('Kariyer · ' + g.ad, r.ad + ' · ' + KIM[g.kim].ad, r.renk), i = 0, sonuc = [];
  kap.innerHTML = '<div class="kr-p"><div class="kr-belge">' + g.belge.map(function (b) { return belgeHTML(b, g); }).join('') + '</div><div><div class="kr-ilerle">' + g.adim.map(function () { return '<span></span>'; }).join('') + '</div><div class="kr-adim"></div></div></div>';
  var ciz = function () {
    $$('.kr-ilerle span', kap).forEach(function (s, j) { s.className = j < sonuc.length ? (sonuc[j] >= 1 ? 'ok' : 'no') : j === i ? 'on' : ''; });
    var ad = $('.kr-adim', kap);
    if (i >= g.adim.length) { var p = Math.round(sonuc.reduce(function (a, b) { return a + b; }, 0) / g.adim.length * 100), key = 'kariyer:' + g.id, eski = K.pratik[key]; if (!(eski && eski.p >= p)) K.pratik[key] = { p: p }; A.kaydet(); A.ustCiz(); A.puanYaz('%' + p); if (p >= 70 && !(eski && eski.p >= 70)) A.damga('Görev tamam');
      ad.innerHTML = '<div style="display:flex;gap:14px;align-items:center">' + U.halka(p / 100, 80, p >= 70 ? '#2E8A5A' : '#C8573A') + '<div><span class="k">görev bitti</span><h3 style="margin:2px 0;color:var(--lac)">%' + p + '</h3><p style="margin:0">' + (p >= 70 ? 'İyi iş. Bu görev kariyerinde sayıldı.' : 'Bir kez daha dene; açıklamaları oku.') + '</p></div></div><p class="kr-not" style="margin-top:12px"><b>Mentor notu:</b> ' + X(g.ders) + '</p><div class="at-row"><button type="button" class="at-btn" data-yine>Yeniden dene</button><button type="button" class="at-btn pri" data-liste>Görev panosu</button></div>';
      $('[data-yine]', ad).onclick = function () { gorevAc(g.id); }; $('[data-liste]', ad).onclick = function () { A.simKapat(); }; return; }
    var a = g.adim[i], sec = a.tip === 'coklu' ? {} : null, cev = null, sira = a.tip === 'sira' ? A.karistir(a.o.map(function (x, j) { return j; })) : null;
    var tamOk = false;
    while (sira && sira.every(function (v, j) { return v === j; }) && a.o.length > 1) sira = A.karistir(sira);
    var govde = function () {
      if (a.tip === 'sec' || a.tip === 'coklu') return a.o.map(function (o, j) { return '<button type="button" class="o" data-o="' + j + '" aria-pressed="false">' + (a.tip === 'coklu' ? '☐ ' : '') + X(o) + '</button>'; }).join('') + (a.tip === 'coklu' ? '<p class="at-not">Birden çok doğru olabilir.</p>' : '');
      if (a.tip === 'sayi') return '<div style="display:flex;gap:8px;align-items:center"><input class="ax-inp" style="width:160px" inputmode="decimal" data-in placeholder="cevap"><b>' + X(a.birim || '') + '</b></div><p class="at-not">Ondalık için virgül ya da nokta kullanabilirsin.</p>';
      return '<div class="sira">' + sira.map(function (v, j) { return '<div data-sr="' + j + '"><i>' + (j + 1) + '</i><span>' + X(a.o[v]) + '</span><span><button type="button" data-yk="' + j + '" aria-label="yukarı">↑</button> <button type="button" data-as="' + j + '" aria-label="aşağı">↓</button></span></div>'; }).join('') + '</div>';
    };
    ad.innerHTML = '<span class="k">adım ' + (i + 1) + ' / ' + g.adim.length + '</span><p class="s">' + X(a.s) + '</p><div class="gv">' + govde() + '</div><div class="at-row"><button type="button" class="at-btn pri" data-kon>Cevapla</button></div><div class="ac" hidden></div>';
    var bagla = function () {
      $$('[data-o]', ad).forEach(function (b) { b.onclick = function () { if (tamOk) return; var j = +b.getAttribute('data-o'); if (a.tip === 'sec') { cev = j; $$('[data-o]', ad).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); } else { sec[j] = !sec[j]; b.setAttribute('aria-pressed', !!sec[j]); b.textContent = (sec[j] ? '☑ ' : '☐ ') + a.o[j]; } }; });
      $$('[data-yk],[data-as]', ad).forEach(function (b) { b.onclick = function () { if (tamOk) return; var j = +(b.getAttribute('data-yk') || b.getAttribute('data-as')), k2 = b.hasAttribute('data-yk') ? j - 1 : j + 1; if (k2 < 0 || k2 >= sira.length) return; var t = sira[j]; sira[j] = sira[k2]; sira[k2] = t; $('.gv', ad).innerHTML = govde(); bagla(); }; });
    };
    bagla();
    $('[data-kon]', ad).onclick = function () {
      var p = 0, acx = $('.ac', ad);
      if (a.tip === 'sec') { if (cev == null) { A.toast('Bir seçenek seç.'); return; } p = cev === a.d ? 1 : 0; $$('[data-o]', ad).forEach(function (b, j) { if (j === a.d) b.classList.add('iyi'); else if (j === cev) b.classList.add('zay'); }); }
      else if (a.tip === 'coklu') { var dg = 0, yn = 0; a.o.forEach(function (o, j) { var dog = a.d.indexOf(j) >= 0; if (!!sec[j] === dog) dg++; else yn++; var b = $('[data-o="' + j + '"]', ad); if (dog) b.classList.add('iyi'); else if (sec[j]) b.classList.add('zay'); }); p = yn === 0 ? 1 : Math.max(0, dg / a.o.length - .25); }
      else if (a.tip === 'sayi') { var v = sayiCoz($('[data-in]', ad).value); if (!isFinite(v)) { A.toast('Bir sayı yaz.'); return; } p = Math.abs(v - a.v) <= (a.tol || 0) + 1e-9 ? 1 : 0; $('[data-in]', ad).classList.add(p ? 'iyi' : 'zay'); }
      else { var dz = sira.filter(function (v2, j) { return v2 === j; }).length; p = dz === sira.length ? 1 : dz / sira.length * .5; $$('[data-sr]', ad).forEach(function (el, j) { el.style.borderColor = sira[j] === j ? 'var(--yes)' : 'var(--kir)'; }); }
      tamOk = true; sonuc.push(p); this.textContent = i < g.adim.length - 1 ? 'Sonraki adım →' : 'Sonucu gör →';
      acx.hidden = false; acx.innerHTML = '<b class="' + (p >= 1 ? 'iyi' : 'zay') + '">' + (p >= 1 ? 'Doğru.' : p > 0 ? 'Kısmen.' : 'Olmadı.') + '</b> ' + X(a.ac) + (a.tip === 'sira' && p < 1 ? '<br><small>Doğru sıra: ' + a.o.map(X).join(' → ') + '</small>' : '');
      this.onclick = function () { i++; ciz(); };
    };
  };
  ciz();
};
})();
