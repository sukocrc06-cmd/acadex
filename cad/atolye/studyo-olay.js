/* ===================== PROJE STÜDYOSU · SÜRPRİZ OLAYLAR VE AKILLI JÜRİ (studyo-olay.js), 26.12.2026 =====================
   Saf veri ve hesap (DOM yok; Node'da koşar). studyo-geo.js ve studyo-plan.js'ten sonra, studyo.js'ten önce yüklenir.
   Olay türleri: 'karar' (üç seçenek, her birinin puanı ve gerekçesi projenin kendi verisine göre) ve 'gorev' (bir evreyi yeniden yaptıran koşul;
   gecti(p) sağlanınca kendiliğinden kapanır, istemeyen "böyle bırak" diyebilir). Kayıt: p.olay = { plan: [kimlik], d: { kimlik: { s, k, p, v } } }.
   y: studyo.js'in verdiği hesaplar { taban, insaat, katSay, bloklar, brut, kh, sis, tr, olc(p) → cephe ölçüleri }. İçerik özgündür; yasal sınır değer yazılmaz. */
(function (W) {
'use strict';
var G = W.STGEO || (typeof require === 'function' ? require('./studyo-geo.js') : null), P = W.STPLAN || (typeof require === 'function' ? require('./studyo-plan.js') : null), O = W.STOLAY = {};
var kesis = function (a, b) { return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > .01 && Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y) > .01; };
O.kalintiCak = function (B, k) { return !!k && B.some(function (b) { return kesis(b, k); }); };
var camOrani = function (p, y) { var Y = P.kur(p, { kh: y.kh(p) }), c = 0, d = 0; Y.katlar.forEach(function (T) { d += T.m2; T.dis.forEach(function (k) { k.pen.forEach(function (w) { c += (w.b - w.a) * (w.y1 - w.y0); }); }); }); return { cam: c, oran: c / d }; };

O.LISTE = {
  kalinti: { tur: 'gorev', sonra: 'kutle', evre: 'kutle', ad: 'Kazıda tarihî duvar çıktı', kim: 'Şantiye şefi',
    kosul: function (p, y) { return !!O.kalintiYeri(p, y.bloklar(p)); },
    hazirla: function (p, y) { p.arsa.kalinti = O.kalintiYeri(p, y.bloklar(p)); return { x: p.arsa.kalinti.x }; },
    metin: function (p, y) { var k = p.arsa.kalinti; return 'Temel kazısında eski bir duvar kalıntısı bulundu (' + y.tr(k.w, 1) + ' × ' + y.tr(k.d, 1) + ' m). Müze müdürlüğü alanın açık kalmasını istedi. Kütleni kalıntının üstünden çek; istersen onu bahçenin parçası yap.'; },
    gecti: function (p, y) { return !O.kalintiCak(y.bloklar(p), p.arsa.kalinti); }, tamam: 'Kalıntı açıkta kaldı; kütle ona saygılı bir mesafede.', birak: 'Kalıntının üstüne yapı yapmak koruma kurulu kararı olmadan mümkün değildir; bu projede şantiye durur.' },
  oda: { tur: 'karar', sonra: 'kutle', ad: 'İşveren yeni bir mekân istiyor', kim: 'İşveren',
    kosul: function (p) { return !p.ev.ilis; }, hazirla: function (p, y) { var m = Math.max(8, Math.round(p.prog.reduce(function (s, x) { return s + x.m; }, 0) * .04)); return { m: m, ek: Math.round(m * 1.2), pay: Math.round(y.insaat(y.bloklar(p)) - y.brut(p)) }; },
    metin: function (p, y, v) { return 'İşveren programa ' + v.m + ' m²’lik bir bisiklet ve bebek arabası odası eklenmesini istiyor. Dolaşımla birlikte yaklaşık ' + v.ek + ' m² demek. Kütlen programdan şu an ' + (v.pay >= 0 ? v.pay + ' m² fazla.' : -v.pay + ' m² eksik.'); },
    sec: function (p, y, v) { var sig = v.pay >= v.ek * .6; return [
      { ad: 'Programa ekle, kütleye dokunma', p: sig ? 100 : 45, a: sig ? 'Kütlende yeterli pay var; yeni mekân sığar. İlişki ve plan şemasında onu da yerleştireceksin.' : 'Kütlende yeterli pay yok: mekân eklenir ama plan sıkışır. Önce alanı hesaplamak gerekirdi.', etki: 'ekle' },
      { ad: 'Önce alan hesabını göster, mevcut payı kullanacak yeri birlikte seç', p: sig ? 85 : 100, a: 'İşverene sayı göstermek doğru yöntem. ' + (sig ? 'Payın zaten yettiği için doğrudan ekleyebilirdin.' : 'Payın yetmediği için ortak karar şart; mekân küçültülerek eklendi.'), etki: sig ? 'ekle' : 'kucuk' },
      { ad: 'Reddet: program kesinleşti', p: 40, a: 'Program değişikliği tasarımın doğal parçası; gerekçesiz ret ilişkiyi zorlar. Yine de kütle büyümedi.' }]; } },
  komsu: { tur: 'karar', sonra: 'kutle', ad: 'Komşudan gölge itirazı', kim: 'Komşu parsel',
    hazirla: function (p, y) { var B = y.bloklar(p), h = y.katSay(B) * y.kh(p), g = G.gunes(G.ENLEM[p.sehir] || 39, 12, 12); return { h: h, g: Math.round(h / Math.tan(g.yukseklik * Math.PI / 180)), a: Math.round(g.yukseklik) }; },
    metin: function (p, y, v) { return 'Kuzeydeki komşu, yapının bahçesini gölgede bırakacağını söylüyor. Yapın ' + y.tr(v.h, 1) + ' m. 21 Aralık öğlesinde güneş ' + v.a + '° yükseklikte; gölgen kuzeye yaklaşık ' + v.g + ' m uzanıyor.'; },
    sec: function () { return [
      { ad: '21 Aralık gölge çizimini göster, gerekirse üst katı kuzeyden geri çek', p: 100, a: 'En uzun öğle gölgesi 21 Aralık’tadır. Tartışmayı çizimle yürütmek ve kuzey kenarı alçaltmak iki tarafa da yarar.' },
      { ad: '21 Haziran gölgesini göster: gölge çok kısa', p: 30, a: 'Haziranda gölge en kısadır; kış durumunu gizlemek itirazı cevaplamaz.' },
      { ad: 'İmar hakkım var, cevap verme', p: 45, a: 'İmar hakkı doğru bir dayanak ama komşuluk ilişkisini ve olası davayı yönetmez.' }]; } },
  zemin: { tur: 'karar', sonra: 'plan', ad: 'Zemin etüdü geldi', kim: 'Jeoteknik mühendisi',
    kosul: function (p) { return !p.ev.aks; }, hazirla: function (p, y) { return { kat: y.katSay(y.bloklar(p)) }; },
    metin: function (p, y, v) { return 'Etüde göre üst tabaka gevşek dolgu, taşıma gücü düşük; sağlam tabaka daha derinde. Yapın ' + v.kat + ' katlı. Temel için hangi yolu önerirsin?'; },
    sec: function (p, y, v) { var y4 = v.kat >= 4; return [
      { ad: 'Radye temel: yükü bütün tabana yay', p: y4 ? 75 : 100, a: y4 ? 'Radye yükü yayar; ancak bu kat sayısında ve gevşek dolguda kazıkla birlikte değerlendirilmesi gerekir.' : 'Az katlı yapıda radye yükü yayar ve farklı oturmayı azaltır; ekonomik çözümdür.' },
      { ad: 'Her kolona ayrı tekil temel', p: 20, a: 'Zayıf zeminde tekil temeller farklı oturur; yapı çatlar. Bu etüde uygun değil.' },
      { ad: 'Kazıklı temel: yükü derindeki sağlam tabakaya indir', p: y4 ? 100 : 60, a: y4 ? 'Yük yüksek, üst tabaka zayıf: kazık yükü sağlam zemine taşır.' : 'Güvenli ama bu yükte pahalı kalır; önce radye hesaplanmalı.' }]; } },
  sel: { tur: 'karar', sonra: 'kesit', ad: 'Sokağı su bastı', kim: 'Belediye',
    hazirla: function (p) { return { e: p.arsa.egim }; },
    metin: function (p, y, v) { return 'Dünkü sağanakta sokakta 30 cm su birikti. Arsanın eğimi %' + v.e + '. Giriş kotunu ve çevreyi nasıl düzenlersin?'; },
    sec: function () { return [
      { ad: 'Zemini sokaktan yükselt, girişe rampa ve basamağı birlikte koy', p: 100, a: 'Su içeri girmez ve tekerlekli sandalye girişi korunur. Rampa eğimi ve boyu imar evresindeki hesabın.' },
      { ad: 'Zemini yükselt, yalnız basamak yap', p: 45, a: 'Su sorunu çözülür ama giriş erişilebilir olmaktan çıkar.' },
      { ad: 'Kotu değiştirme, kapıya eşik koy', p: 25, a: '30 cm suyu eşik tutmaz; ayrıca eşik erişimi engeller.' }]; } },
  butce: { tur: 'gorev', sonra: 'cephe', evre: 'cephe', ad: 'Bütçe kesildi', kim: 'İşveren',
    kosul: function (p, y) { return camOrani(p, y).oran > .15; }, hazirla: function (p, y) { var c = camOrani(p, y); return { c0: c.cam, h: c.cam * .85 }; },
    metin: function (p, y, v) { return 'Cephe bütçesi kesildi. Cam doğramanın toplam alanını ' + Math.round(v.c0) + ' m²’den en çok ' + Math.round(v.h) + ' m²’ye indir. Gün ışığı sınırının (döşemenin 1/10’u) altına düşme. Önce hangi yönden kısacağını düşün.'; },
    gecti: function (p, y, v) { var c = camOrani(p, y); return c.cam <= v.h * 1.005 && c.oran >= .095; }, tamam: 'Cam alanı hedefin altında, gün ışığı yeterli.', birak: 'Bütçe aşıldı; işveren doğramayı kalitesiz bir ürünle değiştirmek isteyebilir.' },
  gurultu: { tur: 'karar', sonra: 'cephe', ad: 'Yola yeni otobüs hattı geldi', kim: 'Belediye',
    hazirla: function () { return {}; }, metin: function (p) { return { G: 'Güney', K: 'Kuzey', D: 'Doğu', B: 'Batı' }[p.arsa.yol] + ' cephenin önünden artık dakikada bir otobüs geçecek. Bu cephe için ne yaparsın?'; },
    sec: function () { return [
      { ad: 'Yol cephesinde akustik cam ve sızdırmaz doğrama; sessiz mekânları arkaya al', p: 100, a: 'Gürültü önce planla, sonra doğramayla azaltılır. Farklı kalınlıkta camlar sesi daha iyi keser.' },
      { ad: 'Bütün yol cephesini sağır duvar yap', p: 45, a: 'Ses kesilir ama sokakla ilişki ve gün ışığı kaybolur.' },
      { ad: 'Öne ağaç dik, yeter', p: 30, a: 'Seyrek ağaç dizisi gürültüyü çok az azaltır; daha çok görsel etki yapar.' }]; } },
  enerji: { tur: 'karar', sonra: 'imar', ad: 'Güneş enerjisi hibesi çıktı', kim: 'Kalkınma ajansı',
    hazirla: function (p, y) { var B = y.bloklar(p), h = G.gunesHarita(p, B, y.kh(p), 6, { boy: 2.5, adim: 1 }); return { c: P.cephe(p).cati, s: Math.round(h.cati * 10) / 10 }; },
    metin: function (p, y, v) { return 'Çatına panel koyarsan hibe alabilirsin. Haziranda çatın günde ortalama ' + y.tr(v.s, 1) + ' saat doğrudan güneş alıyor; çatın ' + { duz: 'düz teras', yesil: 'yeşil çatı', besik: 'beşik', kirma: 'kırma' }[v.c] + '. Panelleri nasıl yerleştirirsin?'; },
    sec: function (p, y, v) { var eg = v.c === 'besik' || v.c === 'kirma'; return [
      { ad: eg ? 'Güneye bakan çatı yüzeyine, yüzeye paralel' : 'Güneye eğik sehpalarla, sıra aralarını gölge için açarak', p: 100, a: eg ? 'Eğimli çatının güney yüzü hazır açı verir; ek taşıyıcı azalır.' : 'Düz çatıda sehpa açısı verim sağlar; sıralar birbirine gölge düşürmemeli.' },
      { ad: eg ? 'Kuzey yüzüne, sokaktan görünmesin' : 'Yatay ve bitişik, en çok panel sığsın', p: 40, a: eg ? 'Kuzey yüzü yıl boyu çok daha az ışık alır.' : 'Yatay panel kışın az üretir, kirlenir; bakım yolu da kalmaz.' },
      { ad: 'Cepheye, pencerelerin önüne', p: 25, a: 'Gün ışığını keser; hesaplanmadan yapılan gölgeleme verim de vermez.' }]; } }
};
/* kalıntı yeri: en büyük bloğun, başka bloğa değmeyen bir köşesinde 3 × 2,5 m; kütle çekilince boşta kalabilecek kadar kenarda */
O.kalintiYeri = function (p, B) {
  var a = p.arsa, en = null; B.slice().sort(function (x, y) { return y.w * y.d - x.w * x.d; }).slice(0, 1).forEach(function (b) { if (b.w < 7 || b.d < 7) return; [[0, 0], [1, 0], [0, 1], [1, 1]].sort(function (c, d) { var n = { G: [0, 1], K: [0, -1], D: [1, 0], B: [-1, 0] }[a.yol]; return (d[0] * n[0] + d[1] * n[1]) - (c[0] * n[0] + c[1] * n[1]); }).forEach(function (c) {   /* önce yoldan görünen köşeler */
     var k = { x: c[0] ? b.x + b.w - 1.5 : b.x - 1.5, y: c[1] ? b.y + b.d - 1.5 : b.y - 1, w: 3, d: 2.5 }; if (k.x < 0 || k.y < 0 || k.x + k.w > a.G || k.y + k.d > a.D) return; if (B.some(function (q) { return q !== b && kesis(q, k); })) return; if (a.agac && Math.hypot(a.agac.x - k.x - 1.5, a.agac.y - k.y - 1.25) < a.agac.r + 1.5) return; if (!en) en = k; }); });
  return en;
};
/* proje açılırken hangi olayların geleceği: farklı evrelere dağılır (kolay 1, orta 2, zor 3) */
O.sec = function (r, zorluk) {
  var n = { kolay: 1, orta: 2, zor: 3 }[zorluk] || 2, GR = [['oda', 'komsu', 'kalinti'], ['zemin'], ['sel'], ['butce', 'gurultu'], ['enerji']], S = [];
  if (zorluk === 'kolay') GR[0] = ['oda', 'komsu']; while (S.length < n && GR.length) { var g = GR.splice(Math.floor(r() * GR.length), 1)[0]; S.push(g[Math.floor(r() * g.length)]); }
  return S;
};
/* evre kaydedilince: açılacak olay var mı; görevler tamamlandı mı */
O.bak = function (p, evre, y) {
  var L = { acilan: null, biten: [] }; if (!p.olay) return L; var d = p.olay.d;
  Object.keys(d).forEach(function (id) { var o = O.LISTE[id], k = d[id]; if (o && o.tur === 'gorev' && k.s === 'acik' && p.ev[o.evre] && o.gecti(p, y, k.v || {})) { k.s = 'bitti'; k.p = 100; L.biten.push(id); } });
  p.olay.plan.forEach(function (id) { var o = O.LISTE[id]; if (L.acilan || !o || d[id] || o.sonra !== evre || (o.kosul && !o.kosul(p, y))) return; d[id] = { s: 'acik', v: o.hazirla ? o.hazirla(p, y) : {} }; L.acilan = id; });
  return L;
};
O.acik = function (p) { return p.olay ? Object.keys(p.olay.d).filter(function (id) { return p.olay.d[id].s === 'acik' && O.LISTE[id]; }) : []; };
O.puan = function (p) { var L = p.olay ? Object.keys(p.olay.d).map(function (k) { return p.olay.d[k]; }).filter(function (k) { return k.s === 'bitti'; }) : []; return L.length ? Math.round(L.reduce(function (s, k) { return s + (k.p || 0); }, 0) / L.length) : null; };
/* karar verildi → seçenek; programı değiştiren kararlar burada uygulanır */
O.karar = function (p, id, k, y) {
  var o = O.LISTE[id], d = p.olay.d[id], s = o.sec(p, y, d.v)[k]; d.s = 'bitti'; d.k = k; d.p = s.p;
  if (id === 'oda' && s.etki && !p.ev.ilis) p.prog.push({ ad: 'Bisiklet odası', m: s.etki === 'kucuk' ? Math.max(6, Math.round(d.v.m * .6)) : d.v.m, z: 'servis', f: '' });
  return s;
};
O.birak = function (p, id) { var d = p.olay.d[id]; d.s = 'bitti'; d.p = 20; d.birak = 1; return O.LISTE[id].birak; };

/* ---------------- akıllı jüri: sorular projenin kendi sayılarından kurulur ----------------
   [{ t: konu, q: soru, s: [doğru, yanlış…], a: açıklama, ip: ipucu, o: öncelik }] */
O.sorular = function (p, y) {
  var L = [], tr = y.tr, B = y.bloklar(p), kh = y.kh(p), c = P.cephe(p), ek = function (o, t, q, s, ip, a) { L.push({ o: o, t: t, q: q, s: s, ip: ip, a: a || s[0] }); }, pay = { cam: {}, dv: {} }, Y = p.ev.plan ? P.kur(p, { kh: kh }) : null;
  if (Y && p.ev.cephe) {
    'GKDB'.split('').forEach(function (k) { pay.cam[k] = pay.dv[k] = 0; }); Y.katlar.forEach(function (T) { T.dis.forEach(function (k) { pay.dv[k.yon] += k.L * kh; k.pen.forEach(function (w) { pay.cam[k.yon] += (w.b - w.a) * (w.y1 - w.y0); }); }); });
    var b = pay.dv.B ? Math.round(pay.cam.B / pay.dv.B * 100) : 0, kt = c.kir.B === 'dusey' || c.kir.B === 'kepenk', iyi = b <= 20 || (kt && b <= 41);
    ek(iyi ? 5 : 9, 'Batı cephesi', 'Batı cephende cam oranı %' + b + (kt ? ', önünde ' + (c.kir.B === 'dusey' ? 'düşey kanat' : 'kepenk') + ' var' : ', güneş kırıcı yok') + '. Temmuzda saat 18’de ne olur?', [
      iyi ? 'Akşam güneşi alçaktan gelir; ' + (kt ? 'kanat ya da kepenk onu yandan keser' : 'cam az olduğu için') + ' ve içerisi fazla ısınmaz.' : 'Akşam güneşi alçaktan içeri girer ve ısıtır; düşey kanat eklemem ya da camı azaltmam gerekir.',
      'Güneş o saatte tepededir; küçük bir yatay saçak bütün camı gölgeler.', 'Batı cephesi yazın öğleden sonra gölgede kalır; cam oranı fark etmez.', 'Cam güneş ısısını geçirmez, yalnız ışığı geçirir; ısınma olmaz.'], 'Akşam güneşinin yüksekliğini düşün: tepede mi, ufka yakın mı?');
    var g = pay.dv.G ? Math.round(pay.cam.G / pay.dv.G * 100) : 0;
    ek(4, 'Güney cephesi', 'Güneyde cam oranın %' + g + '. Neden güneyde yatay saçak işe yarar da batıda yaramaz?', ['Güney güneşi yazın yüksekten gelir, saçak keser; kışın alçalır ve içeri girer. Batı güneşi yazın da alçaktır.', 'Güney cephesi rüzgâr almadığı için saçak orada daha uzun ömürlü olur; batıda çabuk bozulur.', 'Saçak yalnız yağmur içindir; güneyde yağmur daha çok yağdığı için gerekir, batıda gerekmez.', 'Güney güneşi kışın yüksek, yazın alçaktır; saçak bu yüzden yalnız kışın gölge verir.'], 'Yaz öğlesinde güneşin yüksekliğini, akşamki yüksekliğiyle karşılaştır.');
  }
  if (Y) {
    var m = Y.merdiven, bos = 0; Y.katlar.forEach(function (T) { T.oda.forEach(function (o) { if (o.ad === 'Boş alan') bos += o.m2; }); });
    if (m && m.oyulan.length) ek(8, 'Merdiven', 'Planında merdivene yer ayrılmamıştı; ' + p.prog[m.oyulan[0].i].ad + ' mekânından alındı. Merdivenin yerini ne belirler?', ['Bütün katlarda üst üste gelmesi, girişe yakınlığı ve kaçış yolu; bu yüzden plana ilk konan elemanlardan biridir.', 'Boş kalan yer; mekânlar bittikten sonra her katta ayrı bir köşeye konabilir.', 'Cephedeki görünüşü; plan içindeki yeri önemli değildir, sonradan çözülür.', 'Yalnız basamak ölçüsü; doğru rıht ve basamakla her yere sığar.'], 'Birinci kattaki merdivenin zemin kattakiyle ilişkisini düşün.');
    else if (m) ek(3, 'Merdiven', 'Merdivenin ' + Y.n + ' rıht, rıht ' + tr(kh / Y.n * 100, 1) + ' cm, basamak ' + Y.a + ' cm. Bu sayıları nasıl denetlersin?', ['2 rıht + 1 basamak toplamı yaklaşık 60–64 cm olmalı; benimki ' + tr(2 * kh / Y.n * 100 + Y.a, 1) + ' cm.', 'Rıht ile basamağın çarpımı kat yüksekliğine eşit olmalı; sonuç tutuyorsa merdiven rahattır.', 'Basamak sayısının kat sayısına tam bölünmesi yeterlidir; ölçüler serbesttir.', 'Rıht ne kadar yüksekse merdiven o kadar kısa ve rahat olur; üst sınırı yoktur.'], 'Bir adımın boyu ile bacağın kalktığı yükseklik arasındaki bağıntıyı hatırla.');
    if (bos > 8) ek(7, 'Boş alan', 'Planında ' + Math.round(bos) + ' m² alan hiçbir mekâna ait değil ve dolaşıma katılmıyor. Ne yaparsın?', ['Kütleyi küçültür ya da alanı bir mekâna katarım; sahipsiz alan emsal ve maliyet harcar.', 'Olduğu gibi bırakırım; boş alan emsale sayılmaz, maliyeti de yoktur.', 'Üstünü kapatmam; içeride kalan her boşluk kendiliğinden avlu olur.', 'Dolaşım sayarım; ulaşılamasa da koridor alanına eklenmesi yeterlidir.'], 'Bu alanın döşemesini, çatısını ve emsaldeki yerini düşün.');
    var enU = 0; Y.katlar.forEach(function (T) { var h = T.giris ? [T.giris.x, T.giris.y] : m ? [m.x + m.w / 2, m.y + m.d / 2] : null; if (h) T.oda.forEach(function (o) { enU = Math.max(enU, Math.abs(o.c[0] - h[0]) + Math.abs(o.c[1] - h[1])); }); });
    if (enU > 0) ek(4, 'Kaçış', 'Yapında en uzak mekân, katın çıkışına kuş uçuşu değil köşeli ölçüyle yaklaşık ' + Math.round(enU) + ' m. Bu ölçü neden sorulur?', ['Yangında kaçış uzaklığı yürünen yol boyunca ölçülür; sınırı kullanım türüne göre yönetmelikten alınır.', 'Asansör hızını hesaplamak için; yangında kaçış asansörle yapılır.', 'Yalnız temizlik ve ısıtma maliyeti için; güvenlikle ilgisi yoktur.', 'Kaçış kuş uçuşu ölçülür; duvarlar ve mobilya hesaba katılmaz.'], 'Dumanlı bir koridorda insan duvarların içinden geçemez.');
  }
  if (B.length) {
    var o_ = G.ozet(B, kh), h12 = G.gunesHarita(p, B, kh, 12, { boy: 2.5, adim: 1 }), dg = Math.round(h12.bahce * 10) / 10;
    ek(dg < 2 ? 6 : 3, 'Bahçe ve güneş', '21 Aralık’ta bahçen ortalama ' + tr(dg, 1) + ' saat doğrudan güneş alıyor. Bahçeye kışın daha çok güneş için kütleyi nereye koyarsın?', ['Kütleyi arsanın kuzeyine; açık alan güneyde kalır ve yapının gölgesi üstüne düşmez.', 'Kütleyi arsanın güneyine; böylece yapı güneşi bahçeye yansıtır.', 'Fark etmez; kışın güneş tepede olduğu için gölge çok kısadır.', 'Kütleyi ortaya; dört yanda eşit bahçe her zaman eşit güneş alır.'], 'Kışın öğlen gölge hangi yöne ve ne kadar uzanır?');
    ek(2, 'Kompaktlık', 'Kütlenin dış yüzeyi hacmine göre ' + tr(o_.kompakt, 2) + ' m²/m³. Bu oran küçülürse ne değişir?', ['Aynı hacim daha az yüzeyden ısı kaybeder; ama derin plan gün ışığını azaltabilir.', 'Isı kaybı artar; çünkü küçük yüzeyde duvarlar daha ince olmak zorundadır.', 'Yalnız cephe boyası azalır; enerjiyle bir ilgisi yoktur.', 'Kat alanı kendiliğinden artar; emsal hakkı büyür.'], 'Isı duvardan, çatıdan ve camdan kaçar: yüzey azalırsa?');
  }
  if (p.alt && p.alt.L && p.alt.L.filter(function (q) { return q && q.B && q.B.length; }).length > 1 && B.length) ek(8, 'Seçenekler', 'Kütle için birden çok seçenek denedin. Jüri: "Seçimini hangi yöntemle yaptın?"', ['Aynı ölçütlerle karşılaştırdım: imar, program, kompaktlık ve bahçenin kış güneşi; sonra önceliğime göre seçtim.', 'İlk çizdiğimi seçtim; sonrakiler yalnız sayıyı tamamlamak içindi.', 'En yüksek olanı seçtim; yükseklik her zaman daha iyi mimarlık demektir.', 'Rastgele seçtim; kütle kararı sonradan cepheyle düzeltilir.'], 'Karşılaştırma için bütün seçeneklere aynı soruları sormak gerekir.');
  if (p.olay) Object.keys(p.olay.d).forEach(function (id) { var e = O.LISTE[id], d = p.olay.d[id]; if (!e || d.s !== 'bitti') return; if (e.tur === 'karar') { var S = e.sec(p, y, d.v), iyi = S.slice().sort(function (a, b) { return b.p - a.p; })[0], z = S.filter(function (q) { return q !== iyi; }); ek(d.p >= 80 ? 5 : 9, e.ad, 'Süreçte "' + e.ad + '" yaşandı ve "' + S[d.k].ad + '" dedin. Bugün olsa hangi karar en sağlamı?', [iyi.ad].concat(z.map(function (q) { return q.ad; })), 'Kararın hem teknik sonucunu hem de insanlara etkisini düşün.', iyi.a); } });
  return L.sort(function (a, b) { return b.o - a.o; });
};
/* güçlü ve geliştirilecek yanlar: evre puanları ve cephe ölçülerinden */
O.rapor = function (p, EV, y) {
  var L = EV.filter(function (e) { return p.ev[e.id] && e.id !== 'juri'; }).map(function (e) { return { ad: e.ad, p: p.ev[e.id].p, id: e.id }; }), op = O.puan(p); if (op != null) L.push({ ad: 'Sürpriz olaylara verilen cevap', p: op });
  if (p.ev.cephe && p.ev.plan && y.olc) y.olc(p).forEach(function (r) { if (!r[2]) L.push({ ad: 'Cephe: ' + r[0].toLocaleLowerCase('tr') + ' ' + r[1], p: Math.min(59, Math.round(r[5] * 60)), id: 'cephe', not: r[3] }); });
  L.sort(function (a, b) { return b.p - a.p; }); var iyi = L.filter(function (q) { return q.p >= 75; }).slice(0, 3); return { iyi: iyi, zayif: L.filter(function (q) { return q.p < 75; }).reverse().slice(0, 3) };
};
if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof window !== 'undefined' ? window : {});
