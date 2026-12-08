/* ===================== LexLab · USUL MASASI (08.12.2026) =====================
   Stajyer avukat ve hâkim-savcı adayı için iş araçları: süre hesaplayıcı (tebliğ, resmî tatil, adli tatil),
   görev ve yetkili mahkeme bulucu, kanun yolu sihirbazı, dilekçe atölyesi (animasyonlu örnek, hatalı dilekçeyi düzelt).
   Kaynak: /tmp/hk/usul/js/01..04 → `cat js/0*.js > lexlab-usul.js`. Çekirdeğe dokunmaz; G.usul(sekme) ile açılır.
   Yıldan yıla değişen tutarlar (harç, parasal sınırlar) bilerek yoktur. Taslak, hukuk editörü onayı bekliyor. */
(function () {
'use strict';
var G = window.LX; if (!G) return;
var L = G.L, X = G.X, $ = G.$, $$ = G.$$, D = document;
var ls = G.ls || { get: function (k, d) { return d; }, set: function () { } };

/* ---------------- takvim ---------------- */
var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
var GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
var SABIT = L.TATIL || { '01-01': 'Yılbaşı', '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı', '05-01': 'Emek ve Dayanışma Günü', '05-19': 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı', '07-15': 'Demokrasi ve Millî Birlik Günü', '08-30': 'Zafer Bayramı', '10-29': 'Cumhuriyet Bayramı' };
/* dinî bayramlar (Diyanet takvimi); arife günleri yarım gün */
var BAYRAM = {
  '2026-03-20': 'Ramazan Bayramı 1. gün', '2026-03-21': 'Ramazan Bayramı 2. gün', '2026-03-22': 'Ramazan Bayramı 3. gün',
  '2026-05-27': 'Kurban Bayramı 1. gün', '2026-05-28': 'Kurban Bayramı 2. gün', '2026-05-29': 'Kurban Bayramı 3. gün', '2026-05-30': 'Kurban Bayramı 4. gün',
  '2027-03-09': 'Ramazan Bayramı 1. gün', '2027-03-10': 'Ramazan Bayramı 2. gün', '2027-03-11': 'Ramazan Bayramı 3. gün',
  '2027-05-16': 'Kurban Bayramı 1. gün', '2027-05-17': 'Kurban Bayramı 2. gün', '2027-05-18': 'Kurban Bayramı 3. gün', '2027-05-19': 'Kurban Bayramı 4. gün'
};
var ARIFE = { '2026-03-19': 'Ramazan Bayramı arifesi', '2026-05-26': 'Kurban Bayramı arifesi', '2027-03-08': 'Ramazan Bayramı arifesi', '2027-05-15': 'Kurban Bayramı arifesi' };
var BAYRAM_YIL = [2026, 2027];
var iki = function (n) { return ('0' + n).slice(-2); };
var key = function (t) { return t.getFullYear() + '-' + iki(t.getMonth() + 1) + '-' + iki(t.getDate()); };
var ekle = function (t, n) { var x = new Date(t.getFullYear(), t.getMonth(), t.getDate()); x.setDate(x.getDate() + n); return x; };
var ayEkle = function (t, n) {
  var y = t.getFullYear(), m = t.getMonth() + n, d = t.getDate();
  var son = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d, son));
};
var tatilAd = function (t) {
  var k = key(t), md = k.slice(5);
  if (BAYRAM[k]) return BAYRAM[k];
  if (SABIT[md]) return SABIT[md];
  if (t.getDay() === 0) return 'Pazar'; if (t.getDay() === 6) return 'Cumartesi';
  return '';
};
var arifeAd = function (t) { var k = key(t); if (ARIFE[k]) return ARIFE[k]; if (k.slice(5) === '10-28') return 'Cumhuriyet Bayramı arifesi'; return ''; };
var adliTatilde = function (t) { var m = t.getMonth(), d = t.getDate(); return (m === 6 && d >= 20) || m === 7; };
var yaz = function (t) { return t.getDate() + ' ' + AY[t.getMonth()] + ' ' + t.getFullYear() + ' ' + GUN[t.getDay()]; };
var kisa = function (t) { return iki(t.getDate()) + '.' + iki(t.getMonth() + 1) + '.' + t.getFullYear(); };
var bugun = function () { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
var gunFark = function (a, b) { return Math.round((b - a) / 864e5); };
var oku = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

/* ---------------- süre kalıpları ----------------
   kol: hukuk (HMK 92-93, 102-104) · idari (İYUK 8, 61) · ceza (CMK 39, 331/4) · icra (İİK 19; adli tatil yok) · aym */
var KOL = {
  hukuk: { ad: 'Hukuk yargılaması', renk: '#2E7D4F', tatil: 7, tatilDay: 'HMK 104', son: 'HMK 93', hesap: 'HMK 92' },
  idari: { ad: 'İdari yargı', renk: '#2F6FA8', tatil: 7, tatilDay: 'İYUK 61', son: 'İYUK 8', hesap: 'İYUK 8' },
  ceza: { ad: 'Ceza yargılaması', renk: '#B3262E', tatil: 3, tatilDay: 'CMK 331/4', son: 'CMK 39', hesap: 'CMK 39' },
  icra: { ad: 'İcra ve iflas', renk: '#8A5A2B', tatil: 0, tatilDay: '', son: 'İİK 19', hesap: 'İİK 19' },
  aym: { ad: 'Anayasa Mahkemesi', renk: '#4F7D63', tatil: 0, tatilDay: '', son: '6216 s.K. / İçtüzük', hesap: '6216 s.K. 47/5' }
};
var KALIP = [
  { id: 'hmk-cevap', kol: 'hukuk', ad: 'Cevap dilekçesi', n: 2, b: 'hafta', d: 'HMK 127', bas: 'Dava dilekçesinin tebliği' },
  { id: 'hmk-cc', kol: 'hukuk', ad: 'Cevaba cevap / ikinci cevap', n: 2, b: 'hafta', d: 'HMK 136', bas: 'Önceki dilekçenin tebliği' },
  { id: 'hmk-istinaf', kol: 'hukuk', ad: 'İstinaf (hukuk)', n: 2, b: 'hafta', d: 'HMK 345', bas: 'Kararın tebliği' },
  { id: 'hmk-temyiz', kol: 'hukuk', ad: 'Temyiz (hukuk)', n: 1, b: 'ay', d: 'HMK 361', bas: 'BAM kararının tebliği' },
  { id: 'hmk-iade', kol: 'hukuk', ad: 'Yargılamanın iadesi', n: 3, b: 'ay', d: 'HMK 377', bas: 'İade sebebinin öğrenilmesi (10 yıllık üst sınır)' },
  { id: 'is-arb', kol: 'hukuk', ad: 'İşe iade: arabulucuya başvuru', n: 1, b: 'ay', d: 'İş K. 20', bas: 'Fesih bildiriminin tebliği', tatilYok: true },
  { id: 'is-dava', kol: 'hukuk', ad: 'İşe iade: arabuluculuk sonrası dava', n: 2, b: 'hafta', d: 'İş K. 20', bas: 'Son tutanağın düzenlenmesi', tatilYok: true },
  { id: 'iyuk-idare', kol: 'idari', ad: 'İptal / tam yargı davası (idare mahkemesi)', n: 60, b: 'gun', d: 'İYUK 7', bas: 'İşlemin yazılı bildirimi' },
  { id: 'iyuk-vergi', kol: 'idari', ad: 'Vergi mahkemesinde dava', n: 30, b: 'gun', d: 'İYUK 7', bas: 'İhbarnamenin tebliği' },
  { id: 'iyuk-ivedi', kol: 'idari', ad: 'İvedi yargılama davası', n: 30, b: 'gun', d: 'İYUK 20/A', bas: 'İşlemin tebliği' },
  { id: 'iyuk-istinaf', kol: 'idari', ad: 'İstinaf (idari yargı)', n: 30, b: 'gun', d: 'İYUK 45', bas: 'Kararın tebliği' },
  { id: 'iyuk-temyiz', kol: 'idari', ad: 'Temyiz (Danıştay)', n: 30, b: 'gun', d: 'İYUK 46', bas: 'Kararın tebliği' },
  { id: 'iyuk-yd', kol: 'idari', ad: 'Yürütmenin durdurulması kararına itiraz', n: 7, b: 'gun', d: 'İYUK 27/7', bas: 'Kararın tebliği' },
  { id: 'cmk-istinaf', kol: 'ceza', ad: 'İstinaf (ceza)', n: 2, b: 'hafta', d: 'CMK 273', bas: 'Hükmün gerekçesiyle tebliği', not: '1.6.2024 ve sonrasında verilen kararlar için (7499 s.K.). Eski kararlarda tefhimden 7 gün.' },
  { id: 'cmk-temyiz', kol: 'ceza', ad: 'Temyiz (ceza)', n: 2, b: 'hafta', d: 'CMK 291', bas: 'BAM hükmünün gerekçesiyle tebliği', not: '1.6.2024 ve sonrasında verilen kararlar için (7499 s.K.). Eski kararlarda 15 gün.' },
  { id: 'tck-sikayet', kol: 'ceza', ad: 'Şikâyet süresi (şikâyete bağlı suç)', n: 6, b: 'ay', d: 'TCK 73', bas: 'Fiilin ve failin öğrenilmesi (dava zamanaşımı içinde)', tatilYok: true },
  { id: 'iik-itiraz', kol: 'icra', ad: 'Ödeme emrine itiraz', n: 7, b: 'gun', d: 'İİK 62', bas: 'Ödeme emrinin tebliği' },
  { id: 'iik-sikayet', kol: 'icra', ad: 'İcra memuru işlemine şikâyet', n: 7, b: 'gun', d: 'İİK 16', bas: 'İşlemin öğrenilmesi' },
  { id: 'iik-iptal', kol: 'icra', ad: 'İtirazın iptali davası', n: 1, b: 'yil', d: 'İİK 67', bas: 'İtirazın alacaklıya tebliği' },
  { id: 'iik-kaldirma', kol: 'icra', ad: 'İtirazın kaldırılması', n: 6, b: 'ay', d: 'İİK 68', bas: 'İtirazın alacaklıya tebliği' },
  { id: 'aym-bb', kol: 'aym', ad: 'Bireysel başvuru', n: 30, b: 'gun', d: '6216 s.K. 47/5', bas: 'Başvuru yollarının tüketildiği kararın öğrenilmesi' }
];
var KA = {}; KALIP.forEach(function (k) { KA[k.id] = k; });
var BIRIM = { gun: 'gün', hafta: 'hafta', ay: 'ay', yil: 'yıl' };

/* ---------------- hesaplama ---------------- */
var hesapla = function (o) {
  /* o: { bas: Date, n, b, kol, adliTabi (bool), tutuklu (bool) } → { son, adim[], uyari[], bitis } */
  var kol = KOL[o.kol] || KOL.hukuk, adim = [], uyari = [], t;
  adim.push({ t: o.bas, k: 'bas', m: 'Başlangıç: ' + yaz(o.bas) + '. Süre ertesi günden işlemeye başlar (' + kol.hesap + ').' });
  if (o.b === 'gun') { t = ekle(o.bas, o.n); adim.push({ t: t, k: 'hes', m: o.n + ' gün sayıldı → ' + yaz(t) + '.' }); }
  else if (o.b === 'hafta') { t = ekle(o.bas, 7 * o.n); adim.push({ t: t, k: 'hes', m: o.n + ' hafta: başlangıç gününe karşılık gelen gün → ' + yaz(t) + '.' }); }
  else {
    var ay = o.b === 'yil' ? 12 * o.n : o.n; t = ayEkle(o.bas, ay);
    adim.push({ t: t, k: 'hes', m: o.n + ' ' + BIRIM[o.b] + ': başlangıca karşılık gelen gün' + (t.getDate() !== o.bas.getDate() ? ' (o ayda bu gün yok, ayın son günü)' : '') + ' → ' + yaz(t) + '.' });
  }
  var kaydir = function (neden) {
    var n = 0, ilk = t;
    while (tatilAd(t) && n < 20) { t = ekle(t, 1); n++; }
    if (n) adim.push({ t: t, k: 'tat', m: 'Son gün ' + yaz(ilk) + ' (' + tatilAd(ilk) + ') tatile rastladı → izleyen ilk iş günü ' + yaz(t) + ', mesai bitimi (' + kol.son + ').' + (neden ? ' ' + neden : '') });
  };
  kaydir();
  if (kol.tatil && o.adliTabi && !o.tutuklu && adliTatilde(t)) {
    var y = t.getFullYear(), bit = new Date(y, 7, 31), yeni = ekle(bit, kol.tatil), eski = t;
    t = yeni;
    adim.push({ t: t, k: 'adli', m: 'Son gün ' + kisa(eski) + ' adli tatile (20 Temmuz–31 Ağustos) rastladı → süre tatilin bitiminden itibaren ' + (kol.tatil === 7 ? 'bir hafta' : 'üç gün') + ' uzar: ' + yaz(t) + ' (' + kol.tatilDay + ').' });
    kaydir();
  } else if (kol.tatil && adliTatilde(t) && (!o.adliTabi || o.tutuklu)) {
    uyari.push(o.tutuklu ? 'Tutuklu işlerde adli tatil uzaması uygulanmaz (CMK 331/4).' : 'Dosya adli tatile tabi değil işaretlendi; uzama uygulanmadı (ör. HMK 103 sayılan acele işler).');
  }
  if (!kol.tatil && adliTatilde(t) && o.kol === 'icra') uyari.push('İcra ve iflas işlerinde adli tatil uzaması yoktur; İİK\'daki tatil günleri ayrıca kontrol edilmelidir.');
  var ar = arifeAd(t); if (ar) uyari.push('Son gün ' + ar + ' (yarım gün). Uygulamadaki tartışma nedeniyle işlemi öğleden önce yapın.');
  var yil = t.getFullYear(); if (BAYRAM_YIL.indexOf(yil) < 0 || BAYRAM_YIL.indexOf(o.bas.getFullYear()) < 0) uyari.push(yil + ' yılının dinî bayram tarihleri bu takvimde yok; bayram günlerini Diyanet takviminden ayrıca kontrol edin.');
  uyari.push('Hükûmetçe ilan edilen idari izin günleri resmî tatil sayılmaz; süreler işlemeye devam eder.');
  return { son: t, adim: adim, uyari: uyari, kol: kol };
};

/* ---------------- görev ve yetki bulucu ----------------
   alan: kategori; g: görevli merci; y: yetki; ys: yetki kesin mi; d: dayanak; arb: dava şartı arabuluculuk; n: notlar; sure: ilgili süre kalıbı */
var GY_KAT = [['ozel', 'Kira, taşınmaz, miras'], ['aile', 'Aile'], ['is', 'İş ve tüketici'], ['ticaret', 'Ticaret ve tazminat'], ['icra', 'İcra'], ['idari', 'İdari ve vergi'], ['ceza', 'Ceza ve anayasa']];
var GY = [
  { id: 'kira', k: 'ozel', ad: 'Kira alacağı veya kiralananın tahliyesi', g: 'Sulh hukuk mahkemesi', gd: 'HMK 4/1-a', y: 'Davalının yerleşim yeri (HMK 6) veya sözleşmenin ifa yeri (HMK 10).', arb: 'Kira uyuşmazlıklarında dava şartı (HUAK 18/B); icra yoluyla tahliye hariç.', n: 'Kira bedelinin tespiti ve uyarlama davaları da sulh hukukta görülür.' },
  { id: 'ortaklik', k: 'ozel', ad: 'Ortaklığın giderilmesi (izale-i şuyu)', g: 'Sulh hukuk mahkemesi', gd: 'HMK 4/1-b', y: 'Taşınmazın bulunduğu yer.', ys: true, yd: 'HMK 12', arb: 'Dava şartı (HUAK 18/B).', n: 'Bütün paydaşların davada yer alması gerekir.' },
  { id: 'kat', k: 'ozel', ad: 'Kat mülkiyetinden doğan uyuşmazlık', g: 'Sulh hukuk mahkemesi', gd: 'KMK Ek m. 1', y: 'Taşınmazın bulunduğu yer.', arb: 'Dava şartı (HUAK 18/B).', n: 'Aidat, ortak gider ve yönetim uyuşmazlıkları bu kapsamdadır.' },
  { id: 'tapu', k: 'ozel', ad: 'Tapu iptali ve tescil', g: 'Asliye hukuk mahkemesi', gd: 'HMK 2', y: 'Taşınmazın bulunduğu yer.', ys: true, yd: 'HMK 12', n: 'Muris muvazaası iddiasına dayanan davalar da asliye hukukta görülür.' },
  { id: 'veraset', k: 'ozel', ad: 'Mirasçılık belgesi (veraset ilamı)', g: 'Sulh hukuk mahkemesi (çekişmesiz) veya noter', gd: 'TMK 598; HMK 383', y: 'Herhangi bir sulh hukuk mahkemesi veya noter.', n: 'Mirasçılık belgesine karşı her zaman iptal davası açılabilir.' },
  { id: 'miras', k: 'ozel', ad: 'Tenkis, miras paylaşımı, mirasın reddi dışındaki miras davaları', g: 'Asliye hukuk mahkemesi', gd: 'HMK 2', y: 'Miras bırakanın son yerleşim yeri.', ys: true, yd: 'HMK 11', n: 'Mirasın reddi ve tereke işlemleri sulh hukukta görülür.' },
  { id: 'bosanma', k: 'aile', ad: 'Boşanma', g: 'Aile mahkemesi', gd: '4787 s.K. 4', y: 'Eşlerden birinin yerleşim yeri veya davadan önce son altı ay birlikte oturdukları yer.', yd: 'TMK 168', n: 'Aile mahkemesi kurulmayan yerlerde asliye hukuk mahkemesi aile mahkemesi sıfatıyla bakar.' },
  { id: 'nafaka', k: 'aile', ad: 'Nafaka, velayet, kişisel ilişki', g: 'Aile mahkemesi', gd: '4787 s.K. 4', y: 'Genel yetki; nafakada alacaklının yerleşim yeri de düşünülmelidir.', n: 'Çocuğun üstün yararı re\'sen gözetilir.' },
  { id: 'isci', k: 'is', ad: 'İşçilik alacakları (kıdem, ihbar, fazla mesai)', g: 'İş mahkemesi', gd: '7036 s.K. 5', y: 'Davalının yerleşim yeri veya işin yapıldığı yer.', yd: '7036 s.K. 6', arb: 'Dava şartı (7036 s.K. 3).', n: 'İş mahkemesi olmayan yerlerde asliye hukuk mahkemesi iş mahkemesi sıfatıyla bakar.' },
  { id: 'iseiade', k: 'is', ad: 'İşe iade', g: 'İş mahkemesi', gd: '7036 s.K. 5', y: 'Davalının yerleşim yeri veya işin yapıldığı yer.', yd: '7036 s.K. 6', arb: 'Dava şartı; fesih bildiriminden itibaren bir ay içinde arabulucuya başvuru, son tutanaktan itibaren iki hafta içinde dava (İş K. 20).', sure: 'is-arb' },
  { id: 'tuketici', k: 'is', ad: 'Tüketici işleminden doğan uyuşmazlık', g: 'Tüketici mahkemesi (değer sınırının altında tüketici hakem heyeti)', gd: '6502 s.K. 68, 73', y: 'Genel yetkiye ek olarak tüketicinin yerleşim yeri.', yd: '6502 s.K. 73/5', arb: 'Belirli uyuşmazlıklarda dava şartı (6502 s.K. 73/A).', n: 'Hakem heyeti parasal sınırları her yıl güncellenir; güncel tutarı kontrol edin.' },
  { id: 'ticari', k: 'ticaret', ad: 'Ticari dava: alacak veya tazminat', g: 'Asliye ticaret mahkemesi', gd: 'TTK 4, 5', y: 'Davalının yerleşim yeri; sözleşmeden doğanlarda ifa yeri.', yd: 'HMK 6, 10', arb: 'Konusu bir miktar paranın ödenmesi olan alacak ve tazminat davalarında dava şartı (TTK 5/A).', n: 'Tacirler arasında yazılı yetki sözleşmesi yapılabilir (HMK 17).' },
  { id: 'haksiz', k: 'ticaret', ad: 'Haksız fiilden tazminat (genel)', g: 'Asliye hukuk mahkemesi', gd: 'HMK 2', y: 'Haksız fiilin işlendiği yer, zararın meydana geldiği veya gelme ihtimali olan yer ya da zarar görenin yerleşim yeri.', yd: 'HMK 16', n: 'Taraflardan biri tacir ve iş ticari işletmesiyle ilgiliyse ticari dava olabilir.' },
  { id: 'trafik', k: 'ticaret', ad: 'Trafik kazasından tazminat', g: 'Sürücü ve işletene karşı asliye hukuk; sigorta şirketine karşı asliye ticaret mahkemesi', gd: 'HMK 2; TTK 4', y: 'Kaza yeri, davalının yerleşim yeri; sigortacıya karşı ayrıca KTK 110.', yd: 'HMK 16; KTK 110', n: 'Sigorta Tahkim Komisyonuna başvuru da bir seçenektir. Önce sigortacıya yazılı başvuru şartını kontrol edin (KTK 97).' },
  { id: 'fikri', k: 'ticaret', ad: 'Marka, patent, telif hakkı', g: 'Fikrî ve sınai haklar hukuk mahkemesi', gd: 'SMK 156; FSEK 76', y: 'Davacının yerleşim yeri, fiilin işlendiği yer veya etkisinin görüldüğü yer.', yd: 'SMK 156', n: 'İhtisas mahkemesi bulunmayan yerlerde asliye hukuk mahkemesi bakar.' },
  { id: 'itirazkal', k: 'icra', ad: 'İtirazın kaldırılması, icra işlemine şikâyet', g: 'İcra hukuk mahkemesi', gd: 'İİK 4, 16, 68', y: 'Takibin yapıldığı icra dairesinin bağlı olduğu yer.', n: 'Şikâyet süresi işlemin öğrenilmesinden itibaren yedi gündür.', sure: 'iik-sikayet' },
  { id: 'itirazip', k: 'icra', ad: 'İtirazın iptali', g: 'Genel mahkeme (alacağın niteliğine göre sulh, asliye, ticaret, iş, tüketici)', gd: 'İİK 67', y: 'Genel hükümler; takibin yapıldığı yer de yetkili kabul edilir.', arb: 'Alacağın niteliğine göre (ör. ticari alacakta TTK 5/A) dava şartı arabuluculuk aranır.', n: 'İtirazın tebliğinden itibaren bir yıl içinde açılır.', sure: 'iik-iptal' },
  { id: 'iptal', k: 'idari', ad: 'İdari işlemin iptali', g: 'İdare mahkemesi', gd: '2576 s.K. 5; İYUK 2', y: 'İşlemi yapan idari merciin bulunduğu yer.', yd: 'İYUK 32', n: 'Kamu görevlilerinin özlük davalarında görev yeri (İYUK 33).', sure: 'iyuk-idare' },
  { id: 'tamyargi', k: 'idari', ad: 'İdari eylemden doğan zarar (tam yargı)', g: 'İdare mahkemesi', gd: 'İYUK 2/1-b', y: 'Zarara yol açan eylemin yapıldığı yer.', yd: 'İYUK 34', n: 'Eylemden doğan zararda önce idareye başvuru yapılır (İYUK 13).', sure: 'iyuk-idare' },
  { id: 'vergi', k: 'idari', ad: 'Vergi/ceza ihbarnamesine karşı dava', g: 'Vergi mahkemesi', gd: '2576 s.K. 6', y: 'Uyuşmazlık konusu işlemi yapan vergi dairesinin bulunduğu yer.', yd: 'İYUK 37', n: 'Tarhiyat sonrası uzlaşma talebi dava süresini durdurur (VUK Ek 1).', sure: 'iyuk-vergi' },
  { id: 'kamulastirma', k: 'idari', ad: 'Kamulaştırma bedelinin tespiti ve tescil', g: 'Asliye hukuk mahkemesi', gd: '2942 s.K. 10', y: 'Taşınmazın bulunduğu yer.', n: 'Kamulaştırma işleminin iptali ise idare mahkemesinde görülür.' },
  { id: 'sucduyuru', k: 'ceza', ad: 'Suç duyurusu / şikâyet', g: 'Cumhuriyet başsavcılığı veya kolluk', gd: 'CMK 158', y: 'Suçun işlendiği yer başsavcılığı; başka yere verilen dilekçe yetkili yere gönderilir.', n: 'Şikâyete bağlı suçlarda altı aylık süreye dikkat (TCK 73).', sure: 'tck-sikayet' },
  { id: 'bb', k: 'ceza', ad: 'Temel hak ihlali (bireysel başvuru)', g: 'Anayasa Mahkemesi', gd: 'AY 148/3; 6216 s.K. 45', y: 'Başvuru herhangi bir mahkeme veya yurt dışı temsilcilik aracılığıyla da yapılabilir.', n: 'Olağan kanun yollarının tüketilmesi şarttır.', sure: 'aym-bb' }
];

/* ---------------- kanun yolu sihirbazı ---------------- */
var KY = [
  { id: 'hukuk1', ad: 'Hukuk mahkemesinin nihai kararı', alt: 'Sulh, asliye hukuk, aile, iş, ticaret, tüketici', yol: 'İstinaf', merci: 'Bölge adliye mahkemesi hukuk dairesi', sure: 'hmk-istinaf', d: 'HMK 341, 345', n: 'Kanunda belirlenen parasal sınırın altındaki malvarlığı davalarında karar kesindir; sınır her yıl yeniden değerlenir.', sonra: 'hukuk2' },
  { id: 'hukuk2', ad: 'Bölge adliye mahkemesi hukuk dairesi kararı', alt: 'İstinaf incelemesi sonucu', yol: 'Temyiz', merci: 'Yargıtay', sure: 'hmk-temyiz', d: 'HMK 361, 362', n: 'HMK 362\'de sayılan kararlar ve parasal sınırın altında kalanlar temyiz edilemez.', sonra: 'aym' },
  { id: 'idari1', ad: 'İdare veya vergi mahkemesinin nihai kararı', alt: 'İlk derece idari yargı', yol: 'İstinaf', merci: 'Bölge idare mahkemesi', sure: 'iyuk-istinaf', d: 'İYUK 45', n: 'Kanunda belirtilen parasal sınırın altındaki uyuşmazlıklarda kararlar kesindir.', sonra: 'idari2' },
  { id: 'idari2', ad: 'Bölge idare mahkemesi kararı', alt: 'Sayılı kararlar', yol: 'Temyiz', merci: 'Danıştay', sure: 'iyuk-temyiz', d: 'İYUK 46', n: 'Yalnız İYUK 46\'da sayılan kararlar temyiz edilebilir (ör. düzenleyici işlemler, belirli tutarı aşan vergi ve tam yargı davaları).', sonra: 'aym' },
  { id: 'yd', ad: 'Yürütmenin durdurulması istemi hakkındaki karar', alt: 'İdari yargı', yol: 'İtiraz', merci: 'Kararı veren mahkemenin bağlı olduğu bölge idare mahkemesi (veya Danıştay İDDK/VDDK)', sure: 'iyuk-yd', d: 'İYUK 27/7', n: 'Bir defaya mahsustur. İvedi yargılama usulünde YD kararlarına itiraz yolu yoktur.' },
  { id: 'ceza1', ad: 'Asliye veya ağır ceza mahkemesi hükmü', alt: 'Mahkûmiyet, beraat, düşme vb.', yol: 'İstinaf', merci: 'Bölge adliye mahkemesi ceza dairesi', sure: 'cmk-istinaf', d: 'CMK 272, 273', n: 'CMK 272/3\'te sayılan hükümler kesindir. HAGB kararlarında kanun yolu 7499 s.K. ile değişmiştir; güncel metni kontrol edin.', sonra: 'ceza2' },
  { id: 'ceza2', ad: 'Bölge adliye mahkemesi ceza dairesi kararı', alt: 'İstinaf incelemesi sonucu', yol: 'Temyiz', merci: 'Yargıtay', sure: 'cmk-temyiz', d: 'CMK 286, 291', n: 'CMK 286/2\'de sayılan kararlar temyiz edilemez.', sonra: 'aym' },
  { id: 'odeme', ad: 'Ödeme emri', alt: 'İlamsız icra takibi', yol: 'İtiraz', merci: 'Takibi yapan icra dairesi', sure: 'iik-itiraz', d: 'İİK 62', n: 'İtiraz takibi durdurur; alacaklı itirazın kaldırılması veya iptali yoluna gidebilir.' },
  { id: 'memur', ad: 'İcra memurunun işlemi veya işlem yapmaması', alt: 'Haciz, satış, tebligat vb.', yol: 'Şikâyet', merci: 'İcra hukuk mahkemesi', sure: 'iik-sikayet', d: 'İİK 16', n: 'Hakkın sürüncemede bırakılması ve yapılmaması şikâyeti süreye bağlı değildir.' },
  { id: 'aym', ad: 'Kesinleşmiş karar ve temel hak ihlali iddiası', alt: 'Olağan yollar tükendi', yol: 'Bireysel başvuru', merci: 'Anayasa Mahkemesi', sure: 'aym-bb', d: 'AY 148/3; 6216 s.K. 45-47', n: 'Hak hem Anayasada hem AİHS\'te güvence altında olmalıdır.' }
];
var KYA = {}; KY.forEach(function (k) { KYA[k.id] = k; });

/* ---------------- dilekçe: animasyonlu örnekler ----------------
   Kişiler ve olaylar kurgusaldır. Her bölüm: [başlık, metin, neden bu bölüm, dayanak] */
var ORNEK = [
  { id: 'dava', ad: 'Dava dilekçesi', alt: 'Kira alacağı ve tahliye', d: 'HMK 119', renk: '#2E7D4F', b: [
    ['Mahkeme', 'ANKARA NÖBETÇİ SULH HUKUK MAHKEMESİ\'NE', 'Görevli ve yetkili mahkeme başa yazılır. Kira ilişkisinden doğan davalarda görev sulh hukuktadır.', 'HMK 4/1-a, 119/1-a'],
    ['Taraflar', 'DAVACI: Selin Akay (T.C. …), Çankaya/Ankara\nVEKİLİ: Av. … (Ankara Barosu)\nDAVALI: Murat Kılıç (T.C. …), Çankaya/Ankara', 'Tarafların ad, soyad, adres ve T.C. kimlik numarası; varsa vekil.', 'HMK 119/1-b, c'],
    ['Konu ve değer', 'KONU: Ödenmeyen 3 aylık kira bedelinin tahsili ile kiralananın tahliyesi.\nDEĞER: … TL (kira alacağı)', 'Davanın konusu ve malvarlığı davalarında değeri; harç ve kanun yolu sınırı buna göre belirlenir.', 'HMK 119/1-ç'],
    ['Açıklamalar', '1. Taraflar arasında 1.1.2025 başlangıçlı yazılı kira sözleşmesi bulunmaktadır.\n2. Davalı Ağustos, Eylül ve Ekim 2026 kiralarını ödememiştir.\n3. Noter ihtarnamesiyle verilen 30 günlük süre sonuçsuz kalmıştır.', 'Vakıalar numaralı ve kısa olmalı; her vakıanın hangi delille ispatlanacağı anlaşılmalı.', 'HMK 119/1-e'],
    ['Arabuluculuk', 'Dava şartı arabuluculuk görüşmeleri anlaşmazlıkla sonuçlanmış olup son tutanak ekte sunulmuştur.', 'Kira uyuşmazlıklarında arabuluculuk dava şartıdır; son tutanak eklenmezse bir haftalık kesin süre verilir.', 'HUAK 18/B; 6325 s.K.'],
    ['Hukuki sebepler', 'TBK 315, HMK ve ilgili mevzuat.', 'Hukuki nitelendirme hâkimi bağlamaz ama gösterilmelidir.', 'HMK 119/1-f, 33'],
    ['Deliller', 'Kira sözleşmesi, noter ihtarnamesi ve tebliğ şerhi, banka kayıtları, arabuluculuk son tutanağı, tanık, bilirkişi ve her türlü yasal delil.', 'Deliller tek tek ve hangi vakıa için olduğu belli olacak şekilde gösterilir; "her türlü delil" ifadesi tek başına yetmez.', 'HMK 119/1-f, 194'],
    ['Sonuç ve istem', 'Yukarıda açıklanan nedenlerle; … TL kira alacağının temerrüt tarihinden itibaren işleyecek faiziyle davalıdan tahsiline, kiralananın tahliyesine, yargılama giderleri ile vekâlet ücretinin davalıya yükletilmesine karar verilmesini saygıyla arz ederim.', 'Talep sonucu açık ve belirli olmalı; hâkim talepten fazlasına karar veremez.', 'HMK 26, 119/1-ğ'],
    ['İmza', 'Davacı Vekili\nAv. … (e-imza)', 'Dilekçe davacının veya vekilinin imzasını taşır.', 'HMK 119/1-g']
  ] },
  { id: 'cevap', ad: 'Cevap dilekçesi', alt: 'Alacak davasına cevap', d: 'HMK 129', renk: '#2F6FA8', b: [
    ['Mahkeme ve dosya', 'İSTANBUL 4. ASLİYE TİCARET MAHKEMESİ\'NE\nDOSYA NO: 2026/… Esas', 'Cevap, davanın görüldüğü mahkemeye ve dosya numarasıyla verilir.', 'HMK 129/1-a'],
    ['Taraflar', 'DAVALI: Deniz Lojistik A.Ş. — VEKİLİ: Av. …\nDAVACI: Kaya Tekstil Ltd. Şti.', 'Cevap veren taraf önce yazılır.', 'HMK 129/1-b'],
    ['İlk itirazlar', 'Davada taraflar arasındaki sözleşmenin 14. maddesi uyarınca İzmir mahkemeleri münhasıran yetkilidir; yetki itirazımız vardır.', 'Yetki itirazı ve iş bölümü itirazı gibi ilk itirazlar cevap dilekçesinde ileri sürülmezse kaybedilir.', 'HMK 116, 117'],
    ['Cevaplar', '1. Davacının iddia ettiği teslimat eksik değildir; teslim tutanakları imzalıdır.\n2. Alacak muaccel olmadığından temerrüt doğmamıştır.', 'Her iddiaya ayrı ayrı ve açık cevap verilir; açıkça inkâr edilmeyen vakıa ikrar sayılabilir.', 'HMK 129/1-d'],
    ['Deliller', 'Teslim tutanakları, ticari defterler, e-fatura kayıtları, bilirkişi incelemesi.', 'Davalı da delillerini cevapta gösterir.', 'HMK 129/1-e'],
    ['Sonuç ve istem', 'Öncelikle yetki itirazımızın kabulü ile dosyanın yetkili İzmir mahkemelerine gönderilmesine; aksi hâlde davanın esastan reddine karar verilmesini arz ederiz.', 'Usule ilişkin istem önce, esasa ilişkin istem sonra yazılır.', 'HMK 129/1-f'],
    ['Süre notu', 'Cevap süresi dava dilekçesinin tebliğinden itibaren iki haftadır; mahkeme bir defaya mahsus en fazla bir ay ek süre verebilir.', 'Süre geçerse davalı davacının bütün vakıalarını inkâr etmiş sayılır.', 'HMK 127, 128']
  ] },
  { id: 'istinaf', ad: 'İstinaf dilekçesi', alt: 'Hukuk dairesine başvuru', d: 'HMK 342', renk: '#7A1F2B', b: [
    ['Mahkeme', 'ANKARA 9. ASLİYE HUKUK MAHKEMESİ\'NE\ngönderilmek üzere\nANKARA BÖLGE ADLİYE MAHKEMESİ İLGİLİ HUKUK DAİRESİ\'NE', 'İstinaf dilekçesi kararı veren mahkemeye verilir; dosya oradan bölge adliye mahkemesine gönderilir.', 'HMK 343'],
    ['Dosya ve karar', 'Esas: 2026/… · Karar: 2026/… · Karar tarihi: … · Tebliğ tarihi: …', 'Kararın kimliği ve tebliğ tarihi; süre tebliğden itibaren iki haftadır.', 'HMK 342/2-c, 345'],
    ['Kararın özeti', 'İlk derece mahkemesi, kusur oranını bilirkişi raporuna aykırı biçimde belirleyerek davayı kısmen reddetmiştir.', 'Kararın neyi hükme bağladığı kısaca özetlenir.', 'HMK 342/2-ç'],
    ['İstinaf sebepleri', '1. Bilirkişi raporuna itirazlarımız karşılanmadan hüküm kurulmuştur.\n2. Kusur oranı somut delillere dayanmamaktadır.\n3. Faiz başlangıcı hatalı belirlenmiştir.', 'Sebepler ve gerekçe ayrıntılı yazılır; bölge adliye mahkemesi kural olarak ileri sürülen sebeplerle sınırlı inceleme yapar.', 'HMK 342/2-d, 355'],
    ['Sonuç ve istem', 'Kararın kaldırılarak davanın tümden kabulüne, olmadığı takdirde dosyanın yeniden görülmek üzere ilk derece mahkemesine gönderilmesine karar verilmesini arz ederim.', 'Kaldırma ve yeniden esas hakkında karar istemi açıkça belirtilir.', 'HMK 342/2-e, 353']
  ] },
  { id: 'itiraz', ad: 'Ödeme emrine itiraz', alt: 'İlamsız takip', d: 'İİK 62', renk: '#8A5A2B', b: [
    ['İcra dairesi', 'İSTANBUL 12. İCRA DAİRESİ\'NE\nDOSYA NO: 2026/… Esas', 'İtiraz mahkemeye değil, takibi yapan icra dairesine yapılır.', 'İİK 62'],
    ['Taraflar', 'BORÇLU (İTİRAZ EDEN): Ece Yalçın (T.C. …)\nALACAKLI: Akdeniz Yapı Ltd. Şti.', 'Borçlu ve alacaklı belirtilir.', 'İİK 62'],
    ['İtiraz', 'Borca, faize, faiz oranına ve bütün ferilerine itiraz ediyorum. Ayrıca takibe dayanak belgedeki imza bana ait değildir; imzaya da itiraz ediyorum.', 'Borcun tamamına mı kısmına mı itiraz edildiği açık yazılır; imzaya itiraz ayrıca ve açıkça belirtilmelidir, aksi hâlde imza kabul edilmiş sayılır.', 'İİK 62'],
    ['Süre', 'Ödeme emri 3.12.2026 tarihinde tebliğ edilmiş olup itiraz yedi günlük süre içindedir.', 'Süre ödeme emrinin tebliğinden itibaren yedi gündür.', 'İİK 62/1'],
    ['Sonuç', 'Takibin durdurulmasına karar verilmesini talep ederim.', 'Süresinde yapılan itiraz takibi kendiliğinden durdurur.', 'İİK 66'],
    ['İmza', 'Borçlu Ece Yalçın (imza) · Tarih: …', 'İtiraz dilekçeyle veya icra dairesine sözlü beyanla yapılabilir.', 'İİK 62']
  ] },
  { id: 'iptal', ad: 'İptal davası dilekçesi', alt: 'İdari işleme karşı', d: 'İYUK 3', renk: '#2F6FA8', b: [
    ['Mahkeme', 'ANKARA NÖBETÇİ İDARE MAHKEMESİ\'NE', 'Görev: idare mahkemesi; yetki: işlemi yapan merciin bulunduğu yer.', 'İYUK 3, 32'],
    ['Taraflar', 'DAVACI: Ayla Er (T.C. …) — VEKİLİ: Av. …\nDAVALI: … Bakanlığı / Ankara', 'Davalı kişi değil, işlemi yapan kamu tüzel kişisidir.', 'İYUK 3/2-a'],
    ['Dava konusu işlem', '… tarih ve … sayılı atama işlemi. Tebliğ tarihi: …', 'İşlemin tarih ve sayısı ile tebliğ tarihi yazılır; süre buna göre hesaplanır.', 'İYUK 3/2-b, 7'],
    ['Olaylar ve hukuki nedenler', 'İşlem, kamu yararı ve hizmet gerekleri gösterilmeden, aile birliğinin korunması ilkesi gözetilmeden tesis edilmiştir; sebep ve amaç yönlerinden hukuka aykırıdır.', 'İşlemin yetki, şekil, sebep, konu ve amaç unsurlarından hangisinin hukuka aykırı olduğu gösterilir.', 'İYUK 2/1-a'],
    ['Yürütmenin durdurulması', 'İşlemin uygulanması hâlinde telafisi güç zararlar doğacağından ve işlem açıkça hukuka aykırı olduğundan yürütmenin durdurulmasını talep ederiz.', 'YD istemi gerekçeli olarak ayrıca yazılır.', 'İYUK 27'],
    ['Deliller ve istem', 'Atama işlemi, aile durum belgeleri, hizmet belgesi. Dava konusu işlemin iptaline ve yargılama giderlerinin davalı idareye yükletilmesine karar verilmesini arz ederiz.', 'Deliller ve açık istem.', 'İYUK 3']
  ] }
];

/* ---------------- hatalı dilekçeyi düzelt ----------------
   p: parçalar; [metin] düz, [metin, açıklama, dayanak] hatalı bölüm */
var HATALI = [
  { id: 'h-kira', ad: 'Kira davası dilekçesi', alt: '5 hata saklı', ipucu: 'Görev, kimlik, değer, istem, dava şartı', p: [
    ['ANKARA NÖBETÇİ '], ['ASLİYE HUKUK MAHKEMESİ\'NE', 'Kira ilişkisinden doğan davalarda görevli mahkeme sulh hukuk mahkemesidir; görev dava şartıdır.', 'HMK 4/1-a, 114'], ['\n\nDAVACI: Selin Akay (T.C. …), Çankaya/Ankara\n'],
    ['DAVALI: Murat Kılıç, Ankara', 'Davalının açık adresi ve (biliniyorsa) T.C. kimlik numarası yazılmalıdır.', 'HMK 119/1-b, c'], ['\nKONU: Kira alacağı ve tahliye.\n'], ['DEĞER: Belirtilmemiştir.', 'Malvarlığı davalarında değer gösterilmelidir; harç, görev ve kanun yolu sınırı buna bağlıdır.', 'HMK 119/1-ç'],
    ['\n\nAÇIKLAMALAR: Davalı üç aylık kirayı ödemedi; ihtarname sonuçsuz kaldı.\n\nDELİLLER: Kira sözleşmesi, ihtarname, banka kayıtları.\n\n'], ['Dava açılmadan önce arabulucuya başvurulmamıştır.', 'Kira uyuşmazlıklarında arabuluculuk dava şartıdır; başvurulmadan açılan dava usulden reddedilir.', 'HUAK 18/B'],
    ['\n\nSONUÇ: '], ['Gereğinin yapılmasını arz ederim.', 'Talep sonucu belirsiz: hangi tutarın tahsili ve tahliye istendiği açıkça yazılmalıdır.', 'HMK 119/1-ğ'], ['\n\nAv. … (e-imza)']
  ] },
  { id: 'h-iptal', ad: 'İptal davası dilekçesi', alt: '4 hata saklı', ipucu: 'Mahkeme, davalı, tarih, süre', p: [
    ['ANKARA '], ['ASLİYE HUKUK MAHKEMESİ\'NE', 'İdari işlemlerin iptali idare mahkemesinin görevindedir.', '2576 s.K. 5; İYUK 2'], ['\n\nDAVACI: Kaan Demir (T.C. …)\n'],
    ['DAVALI: İl Milli Eğitim Müdürü Ahmet Bey', 'Davalı, işlemi yapan kamu tüzel kişisidir (ör. Millî Eğitim Bakanlığı); kişi olarak görevli gösterilmez.', 'İYUK 3/2-a, 15/1-c'],
    ['\n\nDAVA KONUSU İŞLEM: Hakkımda verilen disiplin cezası. '], ['Tebliğ tarihi hatırlanmamaktadır.', 'İşlemin tarih ve sayısı ile tebliğ tarihi yazılmalıdır; süre denetimi buna göre yapılır.', 'İYUK 3/2-b'],
    ['\n\nAÇIKLAMALAR: Ceza, savunmam alınmadan verilmiştir.\n\n'], ['NOT: İşlem 75 gün önce tebliğ edilmiştir; idareye başka başvuru yapılmamıştır.', 'İdare mahkemesinde dava süresi 60 gündür; idareye başvuru da yoksa süre geçmiştir ve dava reddedilir.', 'İYUK 7, 15/1-b'],
    ['\n\nSONUÇ: İşlemin iptaline karar verilmesini arz ederim.\nKaan Demir (imza)']
  ] },
  { id: 'h-icra', ad: 'Ödeme emrine itiraz', alt: '4 hata saklı', ipucu: 'Merci, dosya, imza itirazı, süre', p: [
    ['İSTANBUL 3. '], ['İCRA HUKUK MAHKEMESİ\'NE', 'Ödeme emrine itiraz mahkemeye değil, takibi yapan icra dairesine yapılır.', 'İİK 62'], ['\n'], ['DOSYA NO: —', 'Takip dosyasının numarası yazılmalıdır.', 'İİK 62'],
    ['\n\nBORÇLU: Ece Yalçın (T.C. …)\nALACAKLI: Akdeniz Yapı Ltd. Şti.\n\n'], ['Borca itiraz ediyorum.', 'Takip belgesindeki imza borçluya ait değilse imzaya ayrıca ve açıkça itiraz edilmelidir; aksi hâlde imza kabul edilmiş sayılır.', 'İİK 62'],
    ['\n\n'], ['Ödeme emri 1.12.2026\'da tebliğ edildi; itirazımı 11.12.2026\'da sunuyorum.', 'İtiraz süresi tebliğden itibaren yedi gündür; 8.12.2026 geçmiştir.', 'İİK 62/1'], ['\n\nTakibin durdurulmasını talep ederim.\nEce Yalçın (imza)']
  ] }
];

/* ===================== ARAYÜZ ===================== */
var SEKME = [['sure', 'Süre hesapla', '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'], ['gorev', 'Görev ve yetki', '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>'], ['yol', 'Kanun yolu', '<path d="M5 20V4M5 4h10l-2 4 2 4H5"/><circle cx="18" cy="18" r="2.5"/>'], ['dilekce', 'Dilekçe atölyesi', '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 15.5h6M9.5 9h3"/>']];
var ik = function (p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
var DURUM = ls.get('usul', { kol: 'hukuk', kalip: 'hmk-cevap', gecmis: [], hata: {} });
var kaydet = function () { ls.set('usul', DURUM); };
var kaydir = function (e) { if (e && window.innerWidth < 860 && e.scrollIntoView) e.scrollIntoView({ behavior: G.RM ? 'auto' : 'smooth', block: 'start' }); };

G.usul = function (sekme, arg) {
  var g = G.simAc('Usul Masası', 'Stajyer avukat ve hâkim adayı araçları · süre · görev-yetki · kanun yolu · dilekçe', '#3E5C88');
  sekme = SEKME.some(function (s) { return s[0] === sekme; }) ? sekme : 'sure';
  g.innerHTML = '<div class="us"><nav class="us-nav" role="tablist" aria-label="Usul Masası">' + SEKME.map(function (s) { return '<button type="button" role="tab" data-us="' + s[0] + '" aria-selected="' + (s[0] === sekme) + '">' + ik(s[2]) + '<span>' + s[1] + '</span></button>'; }).join('') + '</nav><div class="us-g" id="us-g"></div>' +
    '<p class="us-taslak">Taslak, hukuk editörü onayı bekliyor. Araçlar öğretim amaçlıdır; gerçek dosyada süreyi mevzuatın güncel metninden ve resmî takvimden ayrıca doğrulayın.</p></div>';
  $$('[data-us]', g).forEach(function (b) { b.onclick = function () { G.usul(b.getAttribute('data-us')); }; });
  var M = $('#us-g', g);
  ({ sure: sureSekme, gorev: gorevSekme, yol: yolSekme, dilekce: dilekceSekme })[sekme](M, arg || {});
};

/* ---------------- SÜRE ---------------- */
var sureSekme = function (M, arg) {
  if (arg.kalip && KA[arg.kalip]) { DURUM.kalip = arg.kalip; DURUM.kol = KA[arg.kalip].kol; }
  var S = { kol: DURUM.kol || 'hukuk', kalip: DURUM.kalip, ozel: { n: 15, b: 'gun' }, bas: arg.bas || key(bugun()), adli: true, tutuklu: false };
  M.innerHTML = '<section class="us-iki">' +
    '<div class="us-kart us-form"><span class="us-k">1 · Yargı kolu</span><div class="us-cip" id="us-kol"></div>' +
    '<span class="us-k">2 · Süre</span><div class="us-kal" id="us-kal"></div>' +
    '<div class="us-ozel" id="us-ozel" hidden><label>Süre<input type="number" min="1" max="999" id="us-on" value="15"></label><label>Birim<select id="us-ob"><option value="gun">gün</option><option value="hafta">hafta</option><option value="ay">ay</option><option value="yil">yıl</option></select></label></div>' +
    '<span class="us-k">3 · Başlangıç</span><label class="us-tarih"><span id="us-basad">Tebliğ tarihi</span><input type="date" id="us-bas" value="' + S.bas + '"></label>' +
    '<label class="us-onay"><input type="checkbox" id="us-adli" checked> Dosya adli tatile tabi</label><label class="us-onay" id="us-tutw" hidden><input type="checkbox" id="us-tut"> Tutuklu iş</label></div>' +
    '<div class="us-kart us-sonuc" id="us-sonuc" aria-live="polite"></div></section>' +
    '<section class="us-kart us-gecmis" id="us-gecmis"></section>';
  var ciz = function () {
    $('#us-kol', M).innerHTML = Object.keys(KOL).map(function (k) { return '<button type="button" data-kol="' + k + '" style="--c:' + KOL[k].renk + '" aria-pressed="' + (S.kol === k) + '">' + KOL[k].ad + '</button>'; }).join('');
    var liste = KALIP.filter(function (k) { return k.kol === S.kol; });
    if (!KA[S.kalip] || KA[S.kalip].kol !== S.kol) { if (S.kalip !== 'ozel') S.kalip = liste[0].id; }
    $('#us-kal', M).innerHTML = liste.map(function (k) { return '<button type="button" data-kal="' + k.id + '" aria-pressed="' + (S.kalip === k.id) + '"><b>' + X(k.ad) + '</b><span>' + k.n + ' ' + BIRIM[k.b] + ' · ' + X(k.d) + '</span></button>'; }).join('') + '<button type="button" data-kal="ozel" aria-pressed="' + (S.kalip === 'ozel') + '"><b>Özel süre</b><span>hâkimin verdiği kesin süre vb.</span></button>';
    $('#us-ozel', M).hidden = S.kalip !== 'ozel';
    $('#us-tutw', M).hidden = S.kol !== 'ceza';
    var k = KA[S.kalip]; $('#us-basad', M).textContent = k ? k.bas : 'Sürenin başladığı olay';
    $$('[data-kol]', M).forEach(function (b) { b.onclick = function () { S.kol = b.getAttribute('data-kol'); S.kalip = ''; ciz(); }; });
    $$('[data-kal]', M).forEach(function (b) { b.onclick = function () { S.kalip = b.getAttribute('data-kal'); var kk = KA[S.kalip]; $('#us-adli', M).checked = !(kk && kk.tatilYok); ciz(); }; });
    hesap();
  };
  var hesap = function () {
    var bas = oku($('#us-bas', M).value); if (!bas) return;
    var k = KA[S.kalip], n = k ? k.n : Math.max(1, +$('#us-on', M).value || 1), b = k ? k.b : $('#us-ob', M).value;
    var r = hesapla({ bas: bas, n: n, b: b, kol: S.kol, adliTabi: $('#us-adli', M).checked && !!KOL[S.kol].tatil, tutuklu: $('#us-tut', M).checked });
    DURUM.kol = S.kol; DURUM.kalip = S.kalip; kaydet();
    sonucCiz($('#us-sonuc', M), r, { ad: k ? k.ad : 'Özel süre', n: n, b: b, d: k ? k.d : '', not: k && k.not, tatilYok: k && k.tatilYok, bas: bas });
    var gl = $('#us-kaydet', M); if (gl) gl.onclick = function () { DURUM.gecmis.unshift({ ad: k ? k.ad : 'Özel süre (' + n + ' ' + BIRIM[b] + ')', bas: key(bas), son: key(r.son), d: k ? k.d : '' }); DURUM.gecmis = DURUM.gecmis.slice(0, 8); kaydet(); gecmisCiz(); G.toast && G.toast('Süre listeye eklendi.'); };
  };
  var gecmisCiz = function () {
    var e = $('#us-gecmis', M), L2 = DURUM.gecmis || [], t0 = bugun();
    e.innerHTML = '<div class="us-bas"><h3>Takip ettiğim süreler</h3><span class="us-alt">Bu cihazda saklanır.</span></div>' + (L2.length ? '<ul class="us-gl">' + L2.map(function (x, i) { var s = oku(x.son), f = gunFark(t0, s); return '<li class="' + (f < 0 ? 'gec' : f <= 3 ? 'acil' : '') + '"><b>' + X(x.ad) + '</b><span>' + kisa(oku(x.bas)) + ' → <strong>' + kisa(s) + '</strong> ' + X(x.d) + '</span><em>' + (f < 0 ? 'geçti' : f === 0 ? 'bugün son gün' : f + ' gün') + '</em><button type="button" data-sil="' + i + '" aria-label="Sil">×</button></li>'; }).join('') + '</ul>' : '<p class="us-alt">Hesapladığın süreyi "Takibe al" ile buraya ekleyebilirsin.</p>');
    $$('[data-sil]', e).forEach(function (b) { b.onclick = function () { DURUM.gecmis.splice(+b.getAttribute('data-sil'), 1); kaydet(); gecmisCiz(); }; });
  };
  ['#us-bas', '#us-adli', '#us-tut', '#us-on', '#us-ob'].forEach(function (s) { $(s, M).addEventListener('input', hesap); $(s, M).addEventListener('change', hesap); });
  ciz(); gecmisCiz();
};

var takvimCiz = function (son, bas) {
  var y = son.getFullYear(), m = son.getMonth(), ilk = new Date(y, m, 1), bos = (ilk.getDay() + 6) % 7, gs = new Date(y, m + 1, 0).getDate(), h = '';
  h += '<div class="us-tk"><div class="us-tk-b">' + AY[m] + ' ' + y + '</div><div class="us-tk-g">' + ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(function (x) { return '<i>' + x + '</i>'; }).join('');
  for (var i = 0; i < bos; i++) h += '<span></span>';
  for (var d = 1; d <= gs; d++) {
    var t = new Date(y, m, d), c = [], ta = tatilAd(t);
    if (ta) c.push(BAYRAM[key(t)] || SABIT[key(t).slice(5)] ? 'rt' : 'ht');
    if (adliTatilde(t)) c.push('at'); if (arifeAd(t)) c.push('ar');
    if (key(t) === key(son)) c.push('son'); if (key(t) === key(bas)) c.push('ilk');
    h += '<span class="' + c.join(' ') + '"' + (ta || arifeAd(t) ? ' title="' + X(ta || arifeAd(t)) + '"' : '') + '>' + d + '</span>';
  }
  return h + '</div><div class="us-tk-l"><span class="son">son gün</span><span class="rt">resmî tatil</span><span class="ht">hafta sonu</span><span class="at">adli tatil</span></div></div>';
};
var cizelge = function (r, bas) {
  var son = r.son, top = Math.max(1, gunFark(bas, son)), W = 560, x = function (t) { return 20 + (W - 40) * Math.max(0, Math.min(1, gunFark(bas, t) / top)); };
  var s = '<svg class="us-cz" viewBox="0 0 ' + W + ' 92" role="img" aria-label="Süre çizelgesi: ' + X(kisa(bas)) + ' ile ' + X(kisa(son)) + ' arası ' + top + ' gün">';
  var y0 = new Date(bas.getFullYear(), 6, 20), y1 = new Date(bas.getFullYear(), 7, 31);
  [0, 1].forEach(function (o) { var a = new Date(y0.getFullYear() + o, 6, 20), b = new Date(y1.getFullYear() + o, 7, 31); if (b >= bas && a <= son) s += '<rect x="' + x(a) + '" y="30" width="' + Math.max(2, x(b) - x(a)) + '" height="16" rx="3" class="us-cz-at"/><text x="' + ((x(a) + x(b)) / 2) + '" y="24" class="us-cz-tt">adli tatil</text>'; });
  s += '<line x1="20" y1="38" x2="' + (W - 20) + '" y2="38" class="us-cz-z"/><line x1="20" y1="38" x2="' + (W - 20) + '" y2="38" class="us-cz-d" pathLength="1"/>';
  r.adim.forEach(function (a, i) { if (a.k === 'bas') return; s += '<circle cx="' + x(a.t) + '" cy="38" r="' + (i === r.adim.length - 1 ? 8 : 5) + '" class="us-cz-n us-cz-' + a.k + '" style="--i:' + i + '"/>'; });
  s += '<circle cx="20" cy="38" r="6" class="us-cz-n us-cz-bas"/><text x="20" y="66" class="us-cz-y" text-anchor="start">' + X(kisa(bas)) + '</text><text x="' + (W - 20) + '" y="66" class="us-cz-y" text-anchor="end">' + X(kisa(son)) + '</text><text x="' + (W / 2) + '" y="84" class="us-cz-o" text-anchor="middle">' + top + ' takvim günü</text>';
  return s + '</svg>';
};
var sonucCiz = function (E, r, k) {
  var t0 = bugun(), f = gunFark(t0, r.son);
  var durum = f < 0 ? ['gec', 'Süre ' + (-f) + ' gün önce doldu'] : f === 0 ? ['acil', 'Bugün son gün'] : f <= 3 ? ['acil', f + ' gün kaldı'] : ['ok', f + ' gün kaldı'];
  E.innerHTML = '<div class="us-sn-bas" style="--c:' + r.kol.renk + '"><span class="us-k">' + X(k.ad) + ' · ' + k.n + ' ' + BIRIM[k.b] + (k.d ? ' · ' + X(k.d) : '') + '</span>' +
    '<div class="us-buyuk"><small>Son gün</small><strong>' + r.son.getDate() + ' ' + AY[r.son.getMonth()] + ' ' + r.son.getFullYear() + '</strong><em>' + GUN[r.son.getDay()] + ', mesai bitimine kadar</em></div>' +
    '<span class="us-rozet ' + durum[0] + '">' + durum[1] + '</span></div>' +
    cizelge(r, k.bas) +
    '<ol class="us-adim">' + r.adim.map(function (a, i) { return '<li class="us-ad-' + a.k + '" style="--i:' + i + '">' + X(a.m) + '</li>'; }).join('') + '</ol>' +
    (k.not ? '<p class="us-not">' + X(k.not) + '</p>' : '') + (k.tatilYok ? '<p class="us-not">Bu süre bakımından adli tatil uzamasının uygulanıp uygulanmayacağı tartışmalıdır; varsayılan olarak uygulanmadı.</p>' : '') +
    '<ul class="us-uy">' + r.uyari.map(function (u) { return '<li>' + X(u) + '</li>'; }).join('') + '</ul>' +
    '<div class="us-iki2">' + takvimCiz(r.son, k.bas) + '<div class="us-eyl"><button type="button" class="us-btn pri" id="us-kaydet">Takibe al</button><button type="button" class="us-btn" id="us-ics">Takvime ekle (.ics)</button><button type="button" class="us-btn" id="us-kop">Notu kopyala</button></div></div>';
  var metin = k.ad + ' (' + k.n + ' ' + BIRIM[k.b] + (k.d ? ', ' + k.d : '') + '): başlangıç ' + kisa(k.bas) + ', son gün ' + yaz(r.son) + '.';
  $('#us-kop', E).onclick = function () { try { navigator.clipboard.writeText(metin); G.toast && G.toast('Not panoya kopyalandı.'); } catch (e) { } };
  $('#us-ics', E).onclick = function () {
    var d = key(r.son).replace(/-/g, ''), d2 = key(ekle(r.son, 1)).replace(/-/g, '');
    var ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Acadex LexLab//Usul Masasi//TR\r\nBEGIN:VEVENT\r\nUID:' + d + '-' + Math.random().toString(36).slice(2) + '@acadex\r\nDTSTAMP:' + key(bugun()).replace(/-/g, '') + 'T000000Z\r\nDTSTART;VALUE=DATE:' + d + '\r\nDTEND;VALUE=DATE:' + d2 + '\r\nSUMMARY:Son gün: ' + k.ad + '\r\nDESCRIPTION:' + metin.replace(/,/g, '\\,') + '\r\nBEGIN:VALARM\r\nTRIGGER:-P2D\r\nACTION:DISPLAY\r\nDESCRIPTION:Süre bitiyor\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
    var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'sure-' + d + '.ics'; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
};

/* ---------------- GÖREV VE YETKİ ---------------- */
var gorevSekme = function (M, arg) {
  var S = { kat: '', q: '', sec: arg.id || '' };
  M.innerHTML = '<section class="us-kart"><div class="us-bas"><h3>Hangi mahkeme, hangi yer?</h3><span class="us-alt">Uyuşmazlığı seç; görevli merci, yetkili yer, dava şartı ve dayanaklar akış olarak gelir.</span></div>' +
    '<div class="us-ara"><input type="search" id="us-q" placeholder="Ara: kira, boşanma, işe iade, vergi…" aria-label="Uyuşmazlık ara"></div><div class="us-cip" id="us-kat"></div></section>' +
    '<section class="us-iki us-gy"><div class="us-kart us-gyl" id="us-gyl"></div><div class="us-kart us-gyd" id="us-gyd" aria-live="polite"></div></section>';
  var norm = function (s) { return String(s).toLocaleLowerCase('tr').replace(/[ıi̇]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c'); };
  var liste = function () {
    $('#us-kat', M).innerHTML = '<button type="button" data-kat="" aria-pressed="' + !S.kat + '">Tümü</button>' + GY_KAT.map(function (k) { return '<button type="button" data-kat="' + k[0] + '" aria-pressed="' + (S.kat === k[0]) + '">' + k[1] + '</button>'; }).join('');
    var q = norm(S.q), L2 = GY.filter(function (x) { return (!S.kat || x.k === S.kat) && (!q || norm(x.ad + ' ' + x.g + ' ' + (x.n || '')).indexOf(q) >= 0); });
    $('#us-gyl', M).innerHTML = L2.length ? L2.map(function (x) { return '<button type="button" data-gy="' + x.id + '" aria-pressed="' + (S.sec === x.id) + '"><b>' + X(x.ad) + '</b><span>' + X(x.g) + '</span></button>'; }).join('') : '<p class="us-alt">Sonuç yok. Daha genel bir kelime dene.</p>';
    $$('[data-kat]', M).forEach(function (b) { b.onclick = function () { S.kat = b.getAttribute('data-kat'); liste(); }; });
    $$('[data-gy]', M).forEach(function (b) { b.onclick = function () { S.sec = b.getAttribute('data-gy'); liste(); detay(); kaydir($('#us-gyd', M)); }; });
  };
  var detay = function () {
    var x = GY.filter(function (y) { return y.id === S.sec; })[0] || GY[0]; S.sec = x.id;
    var adim = [['Uyuşmazlık', x.ad, '', 'u']];
    if (x.arb) adim.push(['Dava şartı', 'Arabuluculuk', x.arb, 'a']);
    adim.push(['Görevli merci', x.g, x.gd, 'g']);
    adim.push(['Yetkili yer', x.y, (x.ys ? 'Kesin yetki · ' : '') + (x.yd || ''), 'y']);
    $('#us-gyd', M).innerHTML = '<ol class="us-akis">' + adim.map(function (a, i) { return '<li class="us-ak-' + a[3] + '" style="--i:' + i + '"><span class="us-k">' + a[0] + '</span><b>' + X(a[1]) + '</b>' + (a[2] ? '<em>' + X(a[2]) + '</em>' : '') + '</li>'; }).join('') + '</ol>' +
      (x.ys ? '<p class="us-not">Kesin yetki: taraflar başka yer kararlaştıramaz, hâkim yetkiyi kendiliğinden gözetir.</p>' : '') +
      (x.n ? '<p class="us-not">' + X(x.n) + '</p>' : '') +
      '<div class="us-eyl">' + (x.sure ? '<button type="button" class="us-btn pri" data-git-sure="' + x.sure + '">İlgili süreyi hesapla</button>' : '') + '<button type="button" class="us-btn" data-git-dil>Dilekçe örneklerine git</button></div>';
    var b = $('[data-git-sure]', M); if (b) b.onclick = function () { G.usul('sure', { kalip: b.getAttribute('data-git-sure') }); };
    $('[data-git-dil]', M).onclick = function () { G.usul('dilekce'); };
  };
  $('#us-q', M).addEventListener('input', function () { S.q = this.value; liste(); });
  liste(); detay();
};

/* ---------------- KANUN YOLU ---------------- */
var yolSekme = function (M, arg) {
  var sec = arg.id || '';
  M.innerHTML = '<section class="us-kart"><div class="us-bas"><h3>Elimdeki karar ne?</h3><span class="us-alt">Kararı seç; başvurulacak yol, merci, süre ve sonraki basamak zincir olarak açılır.</span></div><div class="us-ky" id="us-ky"></div></section><section class="us-kart" id="us-kyd" aria-live="polite"></section>';
  var ciz = function () {
    $('#us-ky', M).innerHTML = KY.map(function (k) { return '<button type="button" data-ky="' + k.id + '" aria-pressed="' + (sec === k.id) + '"><b>' + X(k.ad) + '</b><span>' + X(k.alt) + '</span></button>'; }).join('');
    $$('[data-ky]', M).forEach(function (b) { b.onclick = function () { sec = b.getAttribute('data-ky'); ciz(); kaydir($('#us-kyd', M)); }; });
    var E = $('#us-kyd', M); if (!sec) { E.innerHTML = '<p class="us-alt">Bir karar türü seç.</p>'; return; }
    var zin = [], k = KYA[sec], g = 0; while (k && g < 5) { zin.push(k); k = k.sonra && KYA[k.sonra] !== zin[zin.length - 1] ? KYA[k.sonra] : null; g++; }
    E.innerHTML = '<div class="us-zin">' + zin.map(function (z, i) { var kl = KA[z.sure]; return '<div class="us-zh" style="--i:' + i + '"><div class="us-zk"><span class="us-k">' + (i ? 'Sonra' : 'Karar') + '</span><b>' + X(z.ad) + '</b></div><div class="us-zo" aria-hidden="true"></div><div class="us-zy"><span class="us-yol">' + X(z.yol) + '</span><b>' + X(z.merci) + '</b><em>' + (kl ? kl.n + ' ' + BIRIM[kl.b] + ' · başlangıç: ' + X(kl.bas.toLocaleLowerCase('tr')) : '') + ' · ' + X(z.d) + '</em><p>' + X(z.n) + '</p>' + (kl ? '<button type="button" class="us-btn" data-ks="' + z.sure + '">Son günü hesapla</button>' : '') + '</div></div>'; }).join('') + '</div>';
    $$('[data-ks]', E).forEach(function (b) { b.onclick = function () { G.usul('sure', { kalip: b.getAttribute('data-ks') }); }; });
  };
  ciz();
};

/* ---------------- DİLEKÇE ---------------- */
var dilekceSekme = function (M, arg) {
  var alt = arg.alt || 'ornek';
  M.innerHTML = '<div class="us-cip us-alt-nav"><button type="button" data-da="ornek" aria-pressed="' + (alt === 'ornek') + '">Animasyonlu örnekler</button><button type="button" data-da="hata" aria-pressed="' + (alt === 'hata') + '">Hatalı dilekçeyi düzelt</button><button type="button" data-da="yaz">Olaydan dilekçe yaz (puanlı)</button></div><div id="us-dg"></div>';
  $$('[data-da]', M).forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-da'); if (v === 'yaz') { if (G.atolye) G.atolye(); return; } G.usul('dilekce', { alt: v }); }; });
  (alt === 'hata' ? hataCiz : ornekCiz)($('#us-dg', M), arg);
};
var ornekCiz = function (E, arg) {
  var sec = arg.id || ORNEK[0].id, o = ORNEK.filter(function (x) { return x.id === sec; })[0] || ORNEK[0];
  E.innerHTML = '<div class="us-cip">' + ORNEK.map(function (x) { return '<button type="button" data-or="' + x.id + '" style="--c:' + x.renk + '" aria-pressed="' + (x.id === o.id) + '">' + X(x.ad) + '</button>'; }).join('') + '</div>' +
    '<section class="us-iki us-dil"><div class="us-kagit-w"><article class="us-kagit oyna" id="us-kg" style="--c:' + o.renk + '" aria-label="' + X(o.ad) + ' örneği">' +
    '<header><span>' + X(o.ad) + '</span><em>' + X(o.alt) + ' · ' + X(o.d) + '</em></header>' +
    o.b.map(function (b, i) { return '<button type="button" class="us-bl" data-bl="' + i + '" style="--i:' + i + '"><i>' + (i + 1) + '</i><span class="us-bl-b">' + X(b[0]) + '</span><span class="us-bl-m">' + X(b[1]).replace(/\n/g, '<br>') + '</span></button>'; }).join('') +
    '<div class="us-muhur" aria-hidden="true">ÖRNEK</div></article></div>' +
    '<aside class="us-kart us-not-p" id="us-np" aria-live="polite"><span class="us-k">Bölümün neden orada?</span><p class="us-alt">Kâğıttaki bir bölüme dokun; açıklaması ve dayanağı burada görünür.</p></aside></section>' +
    '<div class="us-eyl"><button type="button" class="us-btn" id="us-tekrar">Baştan oynat</button><button type="button" class="us-btn" id="us-kopya">Metni kopyala</button></div>';
  $$('[data-or]', E).forEach(function (b) { b.onclick = function () { ornekCiz(E, { id: b.getAttribute('data-or') }); }; });
  var sec2 = function (i) {
    var b = o.b[i]; $$('.us-bl', E).forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-bl') === i); });
    $('#us-np', E).innerHTML = '<span class="us-k">' + (i + 1) + ' · ' + X(b[0]) + '</span><p>' + X(b[2]) + '</p><span class="us-day">' + X(b[3]) + '</span>' + (i < o.b.length - 1 ? '<button type="button" class="us-btn" id="us-sonr">Sonraki bölüm →</button>' : '');
    var n = $('#us-sonr', E); if (n) n.onclick = function () { sec2(i + 1); };
  };
  $$('.us-bl', E).forEach(function (b) { b.onclick = function () { sec2(+b.getAttribute('data-bl')); }; });
  $('#us-tekrar', E).onclick = function () { var k = $('#us-kg', E); k.classList.remove('oyna'); void k.offsetWidth; k.classList.add('oyna'); };
  $('#us-kopya', E).onclick = function () { try { navigator.clipboard.writeText(o.b.map(function (b) { return b[1]; }).join('\n\n')); G.toast && G.toast('Örnek metin kopyalandı.'); } catch (e) { } };
};
var hataCiz = function (E, arg) {
  var sec = arg.id || HATALI[0].id, h = HATALI.filter(function (x) { return x.id === sec; })[0] || HATALI[0];
  var top = h.p.filter(function (p) { return p[1]; }).length, bul = {};
  E.innerHTML = '<div class="us-cip">' + HATALI.map(function (x) { var r = DURUM.hata[x.id]; return '<button type="button" data-hd="' + x.id + '" aria-pressed="' + (x.id === h.id) + '">' + X(x.ad) + (r != null ? ' · ' + r + '%' : '') + '</button>'; }).join('') + '</div>' +
    '<section class="us-iki us-dil"><div class="us-kagit-w"><article class="us-kagit us-hk" id="us-hk"><header><span>' + X(h.ad) + '</span><em>' + X(h.alt) + ' · hatalı olduğunu düşündüğün yere dokun</em></header><div class="us-hm">' +
    h.p.map(function (p, i) { var m = X(p[0]).replace(/\n/g, '<br>'); return p[1] ? '<button type="button" class="us-hs" data-hs="' + i + '">' + m + '</button>' : '<span class="us-hs-d" data-yanlis>' + m + '</span>'; }).join('') + '</div></article></div>' +
    '<aside class="us-kart us-not-p" id="us-hp" aria-live="polite"></aside></section>';
  var yan = 0, bitti = false;
  var panel = function (msg) {
    var n = Object.keys(bul).length;
    $('#us-hp', E).innerHTML = '<span class="us-k">Bulunan hata</span><div class="us-say"><b>' + n + '</b>/' + top + '</div><div class="us-bar"><i style="width:' + Math.round(100 * n / top) + '%"></i></div>' + (msg || '<p class="us-alt">İpucu: ' + X(h.ipucu) + '</p>') +
      '<ul class="us-hl">' + Object.keys(bul).map(function (i) { var p = h.p[i]; return '<li><b>' + X(p[0].trim().slice(0, 48)) + (p[0].trim().length > 48 ? '…' : '') + '</b><span>' + X(p[1]) + '</span><em>' + X(p[2]) + '</em></li>'; }).join('') + '</ul>' +
      '<div class="us-eyl">' + (bitti ? '<button type="button" class="us-btn pri" id="us-yeni">Sonraki alıştırma</button>' : '<button type="button" class="us-btn" id="us-goster">Çözümü göster</button>') + '</div>';
    var g = $('#us-goster', E); if (g) g.onclick = function () { h.p.forEach(function (p, i) { if (p[1] && !bul[i]) { bul[i] = 1; var b = $('[data-hs="' + i + '"]', E); b.classList.add('ac'); } }); bitir(true); };
    var y = $('#us-yeni', E); if (y) y.onclick = function () { var j = HATALI.indexOf(h); hataCiz(E, { id: HATALI[(j + 1) % HATALI.length].id }); };
  };
  var bitir = function (goster) {
    bitti = true; var puan = goster ? 0 : Math.max(0, Math.round(100 * (top - Math.min(top, yan * .5)) / top));
    if (!goster) { DURUM.hata[h.id] = Math.max(DURUM.hata[h.id] || 0, puan); kaydet(); }
    panel('<p class="us-ok">' + (goster ? 'Çözüm gösterildi. Bir dahaki sefere kendin bulmayı dene.' : 'Hepsini buldun. Puan: ' + puan + (yan ? ' (' + yan + ' yanlış dokunuş)' : '') + '.') + '</p>');
  };
  $$('.us-hs', E).forEach(function (b) { b.onclick = function () { if (bitti) return; var i = b.getAttribute('data-hs'); if (bul[i]) return; bul[i] = 1; b.classList.add('ok'); if (Object.keys(bul).length === top) bitir(false); else panel('<p class="us-ok">Doğru: ' + X(h.p[i][1]) + '</p>'); }; });
  $$('[data-yanlis]', E).forEach(function (s) { s.onclick = function () { if (bitti) return; yan++; s.classList.remove('salla'); void s.offsetWidth; s.classList.add('salla'); }; });
  $$('[data-hd]', E).forEach(function (b) { b.onclick = function () { hataCiz(E, { id: b.getAttribute('data-hd') }); }; });
  panel();
};

G.usulIc = { hesapla: hesapla, KALIP: KALIP, GY: GY, KY: KY, tatilAd: tatilAd, oku: oku, key: key };
})();
