/* ===== Acadex Nitel · örnek proje (nt-ornek.js) — görüşmeler kurgudur, Acadex için yazıldı ===== */
const NT_ORNEK = () => {
  const M = [
    ['K1 · Elif', { Cinsiyet: 'Kadın', Deneyim: 4, Sektör: 'Yazılım' }, `Görüşmeci: Evden çalışmaya geçtiğinizde günlük düzeniniz nasıl değişti?
K1: İlk aylarda çok rahattım. Yolda geçen iki saat bana kaldı, sabahları yürüyüş yapmaya başladım. Ama bir süre sonra işin nerede bittiğini anlayamaz oldum. Akşam yemeğinden sonra bile bilgisayarı açıyordum.
Görüşmeci: Bu durum sizi nasıl etkiledi?
K1: Yoruldum. Sanki hep mesaideydim. Telefon çaldığında içim sıkışıyordu. Eşim de fark etti, odanın kapısını kapatmaya karar verdik. Kapı kapanınca iş bitiyor.
Görüşmeci: Ekibinizle ilişkiniz ne durumda?
K1: İşler yürüyor ama kahve molalarını özlüyorum. Yeni gelen arkadaşı ekrandan tanıdım, hâlâ yüz yüze görüşmedik. İnsan kendini biraz yalnız hissediyor.
Görüşmeci: Yöneticiniz bu süreçte nasıl davrandı?
K1: Bana güvendi. Saat saat hesap sormadı, sonuca baktı. Bu güven beni daha çok çalıştırdı diyebilirim.`],
    ['K2 · Murat', { Cinsiyet: 'Erkek', Deneyim: 12, Sektör: 'Bankacılık' }, `Görüşmeci: Evden çalışmaya geçtiğinizde günlük düzeniniz nasıl değişti?
K2: Benim iki çocuğum var, evde sessiz bir köşe bulmak zordu. Mutfak masasında çalıştım aylarca. Toplantı sırasında çocuk ağlayınca utanıyordum.
Görüşmeci: Bu durum sizi nasıl etkiledi?
K2: Hem işe hem eve yetişemiyorum duygusu ağır bastı. Akşamları tükenmiş oluyordum. Öte yandan çocukların ilk adımını gördüm, bunu ofiste kaçırırdım.
Görüşmeci: Ekibinizle ilişkiniz ne durumda?
K2: Eskiden bir soru sormak için başımı çevirirdim. Şimdi toplantı ayarlamak gerekiyor. Küçük şeyler büyüyor, yanlış anlaşılmalar arttı.
Görüşmeci: Yöneticiniz bu süreçte nasıl davrandı?
K2: Her saat başı rapor istediler. Ekranımı izleyen bir program kurdular. Kendimi gözetim altında hissettim, işe olan bağlılığım azaldı.`],
    ['K3 · Zeynep', { Cinsiyet: 'Kadın', Deneyim: 7, Sektör: 'Eğitim' }, `Görüşmeci: Evden çalışmaya geçtiğinizde günlük düzeniniz nasıl değişti?
K3: Kendi saatimi kendim kurdum. Sabah insanı değilim, öğleden sonra daha verimliyim. Yolda harcadığım zamanı uykuya ayırdım, bu bana iyi geldi.
Görüşmeci: Bu durum sizi nasıl etkiledi?
K3: Genel olarak olumlu. Yalnız hafta sonu ile hafta içi birbirine karıştı. Pazar günü ödev okurken buldum kendimi. Şimdi takvime kapanış saati yazıyorum.
Görüşmeci: Ekibinizle ilişkiniz ne durumda?
K3: Haftada bir gün kamerasız sohbet saati yapıyoruz. İşten konuşmak yasak. O saat ekibi ayakta tuttu bence.
Görüşmeci: Yöneticiniz bu süreçte nasıl davrandı?
K3: Destek oldu ama bilgisayarım eskiydi, yenisini istemek aylar sürdü. İnternet faturasını da kendim ödedim.`],
    ['K4 · Kerem', { Cinsiyet: 'Erkek', Deneyim: 2, Sektör: 'Yazılım' }, `Görüşmeci: Evden çalışmaya geçtiğinizde günlük düzeniniz nasıl değişti?
K4: İşe evden başladım, ofis düzenini hiç bilmiyorum. Tek odalı bir evde yaşıyorum, yatağım ile masam arasında bir adım var. Uyanır uyanmaz mesajlara bakıyorum.
Görüşmeci: Bu durum sizi nasıl etkiledi?
K4: Gün boyu kimseyle konuşmadığım oluyor. Bazen markete sırf insan görmek için gidiyorum. İşten çok yalnızlık yoruyor beni.
Görüşmeci: Ekibinizle ilişkiniz ne durumda?
K4: Soru sormaya çekiniyorum, yazınca kaba mı oldu diye düşünüyorum. Yan masada biri olsa daha hızlı öğrenirdim.
Görüşmeci: Yöneticiniz bu süreçte nasıl davrandı?
K4: Her pazartesi yarım saat benimle konuşuyor. O görüşme olmasa çoktan ayrılmıştım. Güvendiğini hissettiriyor.`]];
  const P = NTL.yeni('Evden çalışma görüşmeleri (örnek)', 'Kodlayıcı 1'); P.guid = 'a0000000-0000-4000-8000-000000000001'; P.not = 'Kurgu görüşmelerden oluşan örnek proje. Araştırma sorusu: Evden çalışanlar iş ve özel yaşam sınırını nasıl kuruyor?'; const k2 = { id: NTL.kimlik(), ad: 'Kodlayıcı 2' }; P.kisiler.push(k2); M.forEach(([a, o, m]) => NTL.belgeEkle(P, a, m, o));
  const K = (s) => NTL.kodYol(P, s).id, al = (s, L, kim) => { const k = K(s); L.forEach((t) => { for (const b of P.belgeler) { const i = b.metin.indexOf(t); if (i >= 0) { NTL.kodla(P, b.id, i, i + t.length, k, kim); return; } } throw new Error('örnek: ' + t); }); };
  const A = [['Sınırlar › İşin bitmemesi', ['bir süre sonra işin nerede bittiğini anlayamaz oldum. Akşam yemeğinden sonra bile bilgisayarı açıyordum.', 'Sanki hep mesaideydim.', 'Yalnız hafta sonu ile hafta içi birbirine karıştı. Pazar günü ödev okurken buldum kendimi.', 'Uyanır uyanmaz mesajlara bakıyorum.']], ['Sınırlar › Sınır koyma', ['odanın kapısını kapatmaya karar verdik. Kapı kapanınca iş bitiyor.', 'Şimdi takvime kapanış saati yazıyorum.']], ['Sınırlar › Çalışma mekânı', ['evde sessiz bir köşe bulmak zordu. Mutfak masasında çalıştım aylarca.', 'Tek odalı bir evde yaşıyorum, yatağım ile masam arasında bir adım var.']],
    ['Duygular › Tükenme', ['Yoruldum. Sanki hep mesaideydim. Telefon çaldığında içim sıkışıyordu.', 'Hem işe hem eve yetişemiyorum duygusu ağır bastı. Akşamları tükenmiş oluyordum.']], ['Duygular › Yalnızlık', ['kahve molalarını özlüyorum.', 'İnsan kendini biraz yalnız hissediyor.', 'Gün boyu kimseyle konuşmadığım oluyor. Bazen markete sırf insan görmek için gidiyorum. İşten çok yalnızlık yoruyor beni.']],
    ['Yönetim › Güven', ['Bana güvendi. Saat saat hesap sormadı, sonuca baktı.', 'Her pazartesi yarım saat benimle konuşuyor. O görüşme olmasa çoktan ayrılmıştım. Güvendiğini hissettiriyor.']], ['Yönetim › Gözetim', ['Her saat başı rapor istediler. Ekranımı izleyen bir program kurdular. Kendimi gözetim altında hissettim, işe olan bağlılığım azaldı.']], ['Yönetim › Donanım desteği', ['bilgisayarım eskiydi, yenisini istemek aylar sürdü. İnternet faturasını da kendim ödedim.']],
    ['İletişim › Kopukluk', ['Eskiden bir soru sormak için başımı çevirirdim. Şimdi toplantı ayarlamak gerekiyor. Küçük şeyler büyüyor, yanlış anlaşılmalar arttı.', 'Soru sormaya çekiniyorum, yazınca kaba mı oldu diye düşünüyorum.']], ['İletişim › Bağ kurma', ['Haftada bir gün kamerasız sohbet saati yapıyoruz. İşten konuşmak yasak. O saat ekibi ayakta tuttu bence.']], ['Kazanımlar', ['Yolda geçen iki saat bana kaldı, sabahları yürüyüş yapmaya başladım.', 'çocukların ilk adımını gördüm, bunu ofiste kaçırırdım.', 'Yolda harcadığım zamanı uykuya ayırdım, bu bana iyi geldi.']]];
  A.forEach(([k, L]) => al(k, L));
  [['Sınırlar › İşin bitmemesi', ['bir süre sonra işin nerede bittiğini anlayamaz oldum. Akşam yemeğinden sonra bile bilgisayarı açıyordum.', 'Yalnız hafta sonu ile hafta içi birbirine karıştı. Pazar günü ödev okurken buldum kendimi.']], ['Sınırlar › Sınır koyma', ['Kapı kapanınca iş bitiyor.', 'Şimdi takvime kapanış saati yazıyorum.']], ['Sınırlar › Çalışma mekânı', ['Mutfak masasında çalıştım aylarca.', 'Tek odalı bir evde yaşıyorum, yatağım ile masam arasında bir adım var.']], ['Duygular › Tükenme', ['Yoruldum. Sanki hep mesaideydim. Telefon çaldığında içim sıkışıyordu.', 'Akşamları tükenmiş oluyordum.']], ['Duygular › Yalnızlık', ['İnsan kendini biraz yalnız hissediyor.', 'Gün boyu kimseyle konuşmadığım oluyor. Bazen markete sırf insan görmek için gidiyorum. İşten çok yalnızlık yoruyor beni.', 'Yan masada biri olsa daha hızlı öğrenirdim.']], ['Yönetim › Güven', ['Bana güvendi. Saat saat hesap sormadı, sonuca baktı.', 'Güvendiğini hissettiriyor.']], ['Yönetim › Gözetim', ['Her saat başı rapor istediler. Ekranımı izleyen bir program kurdular. Kendimi gözetim altında hissettim, işe olan bağlılığım azaldı.']], ['İletişim › Kopukluk', ['Şimdi toplantı ayarlamak gerekiyor. Küçük şeyler büyüyor, yanlış anlaşılmalar arttı.', 'Soru sormaya çekiniyorum, yazınca kaba mı oldu diye düşünüyorum.']], ['Kazanımlar', ['Yolda geçen iki saat bana kaldı, sabahları yürüyüş yapmaya başladım.', 'Yolda harcadığım zamanı uykuya ayırdım, bu bana iyi geldi.']]].forEach(([k, L]) => al(k, L, k2.id));
  NTL.kod(P, K('Sınırlar › İşin bitmemesi')).not = 'Tanım: Çalışma saatinin belirsizleşmesi, işin dinlenme zamanına taşması.\nÖrnek: "Sanki hep mesaideydim."'; P.notlar.push({ id: NTL.kimlik(), baslik: 'İlk izlenim', metin: 'Sınırı fiziksel bir işaretle (kapı, takvim) kuranlar daha az tükenmiş görünüyor. Gözetim ile bağlılık ilişkisi ayrıca incelenmeli.', tur: 'proje', bag: null, t: Date.now() }); return P;
};
if (typeof module !== 'undefined') module.exports = NT_ORNEK;
