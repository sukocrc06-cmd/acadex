/* ===================== LexLab · ADLİYE ŞEHRİ 2 (08.12.2026) =====================
   Canlı şehir, Karakter 2.0 kurye, sinematik bina girişi, 4. adım YETKİ (Türkiye haritası),
   her adımda gerekçe kartı + madde penceresi, "Nöbet günü" zamanlı vaka modu.
   Kaynak: /tmp/hk/sehir/js/0*.js → `cat js/0*.js > lexlab-sehir.js`. Çekirdekteki G.gorevHaritasi'nı değiştirir.
   Yetki soruları yalnızca kuralı net olan olay türlerine eklenir (taslak · hukuk editörü onayı bekliyor). */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.L.GOREV || !window.LXKISI) return;
var L = G.L, K = G.K, X = G.X, $ = G.$, $$ = G.$$, D = document;
var KISI = function (o) { return window.LXKISI.kisi(o); };

/* ---------------- şehirler (boylam, enlem → harita) ---------------- */
var SEHIR = {
  'İstanbul': [29.0, 41.02, 'İstanbul\'da'], 'Ankara': [32.85, 39.93, 'Ankara\'da'], 'İzmir': [27.14, 38.42, 'İzmir\'de'], 'Bursa': [29.06, 40.18, 'Bursa\'da'],
  'Antalya': [30.71, 36.89, 'Antalya\'da'], 'Konya': [32.49, 37.87, 'Konya\'da'], 'Kayseri': [35.48, 38.73, 'Kayseri\'de'], 'Trabzon': [39.72, 41.0, 'Trabzon\'da'],
  'Samsun': [36.33, 41.29, 'Samsun\'da'], 'Eskişehir': [30.52, 39.78, 'Eskişehir\'de'], 'Gaziantep': [37.38, 37.07, 'Gaziantep\'te'], 'Diyarbakır': [40.23, 37.91, 'Diyarbakır\'da'],
  'Erzurum': [41.27, 39.9, 'Erzurum\'da'], 'Adana': [35.32, 37.0, 'Adana\'da'], 'Edirne': [26.56, 41.68, 'Edirne\'de'], 'Van': [43.38, 38.5, 'Van\'da'],
  'Kocaeli': [29.92, 40.77, 'Kocaeli\'nde'], 'Denizli': [29.09, 37.78, 'Denizli\'de'], 'Malatya': [38.31, 38.35, 'Malatya\'da'], 'Mersin': [34.64, 36.8, 'Mersin\'de']
};
var ADLAR = Object.keys(SEHIR).filter(function (s) { return s !== 'Ankara'; });
var hx = function (s) { return Math.round((SEHIR[s][0] - 25.6) * 40); }, hy = function (s) { return Math.round((42.3 - SEHIR[s][1]) * 50); };
var de = function (s) { return SEHIR[s][2]; };
var TR = 'M136 55 L184 55 L232 50 L276 25 L316 15 L372 15 L384 30 L420 35 L452 50 L496 70 L564 65 L596 65 L636 40 L676 40 L712 55 L724 85 L768 130 L752 145 L744 170 L756 200 L748 220 L768 255 L696 250 L668 260 L604 260 L556 280 L504 270 L456 280 L444 305 L424 320 L412 285 L376 285 L348 300 L296 310 L268 295 L216 275 L196 295 L160 305 L120 280 L72 265 L64 235 L28 205 L48 180 L52 140 L24 140 L40 110 L76 100 L132 95 L152 75 L138 62ZM134 57 L96 40 L96 15 L56 10 L32 25 L20 50 L24 85 L48 85 L68 70 L96 66 L132 62Z';

/* olay kimliğinden kararlı üç farklı şehir */
var uc = function (id) {
  var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  var a = ADLAR.slice(), r = [];
  for (var j = 0; j < 3; j++) { h = (h * 1103515245 + 12345) >>> 0; r.push(a.splice(h % a.length, 1)[0]); }
  return r;
};

/* ---------------- yetki kuralları ----------------
   Her kural: s (soru), o ([metin, doğru mu]), madde, g (gerekçe), dogru (haritada vurgulanacak şehir/şehirler). */
var KURAL = {
  ceza: function (A, B, C) { return { s: 'Fiil ' + de(A) + ' işlendi; sanık ' + de(B) + ' yakalandı, ' + de(C) + ' oturuyor. Davaya hangi yerin mahkemesi bakar?', o: [[A + ': suçun işlendiği yer', 1], [B + ': sanığın yakalandığı yer', 0], [C + ': sanığın yerleşim yeri', 0]], madde: 'CMK 12', g: 'Ceza davalarında genel kural suçun işlendiği yer mahkemesidir. İşlendiği yer belli değilse yakalandığı yer, o da yoksa yerleşim yeri mahkemesi yetkilidir (CMK 13).', dogru: [A], diger: [B, C] }; },
  is: function (A, B, C) { return { s: 'İşçi ' + de(A) + ' çalıştı; işveren şirketin merkezi ' + de(B) + '; işçi şimdi ' + de(C) + ' oturuyor. Dava nerede açılabilir?', o: [[B + ' ya da ' + A + ': davalının yerleşim yeri ya da işin yapıldığı yer', 1], ['Yalnız ' + C + ': işçinin yerleşim yeri', 0], ['Yalnız ' + B + ': şirket merkezi', 0]], madde: '7036 s.K. m.6', g: 'İş davaları davalının yerleşim yeri mahkemesinde ya da işin veya işlemin yapıldığı yer mahkemesinde açılır.', dogru: [B, A], diger: [C] }; },
  tuketici: function (A, B) { return { s: 'Tüketici ' + de(A) + ' oturuyor; karşı tarafın merkezi ' + de(B) + '. Tüketici davayı nerede açabilir?', o: [[A + ' ya da ' + B + ': tüketici kendi yerleşim yerinde de açabilir', 1], ['Yalnız ' + B + ': davalının yerleşim yeri', 0], ['Yalnız ' + A + ': tüketici mahkemesi kesin yetkilidir', 0]], madde: '6502 s.K. m.73', g: 'Genel yetki (davalının yerleşim yeri) korunur; tüketiciye ayrıca kendi yerleşim yerinde dava açma imkânı tanınmıştır.', dogru: [A, B], diger: [] }; },
  tasinmaz: function (A, B, C) { return { s: 'Taşınmaz ' + de(A) + '; davalı ' + de(B) + ', davacı ' + de(C) + ' oturuyor. Hangi yer mahkemesi yetkili?', o: [['Yalnız ' + A + ': taşınmazın bulunduğu yer (kesin yetki)', 1], [B + ': davalının yerleşim yeri', 0], [C + ' ya da ' + B + ': davacı seçer', 0]], madde: 'HMK 12', g: 'Taşınmaz üzerindeki ayni hakka ilişkin davalarda taşınmazın bulunduğu yer mahkemesi kesin yetkilidir; taraflar başka yer seçemez, hâkim kendiliğinden gözetir.', dogru: [A], diger: [B, C] }; },
  haksiz: function (A, B, C) { return { s: 'Olay ' + de(A) + ' oldu; davalı ' + de(B) + ', zarar gören ' + de(C) + ' oturuyor. Tazminat davası nerede açılabilir?', o: [[A + ', ' + B + ' ya da ' + C + ': davacı seçebilir', 1], ['Yalnız ' + B + ': davalının yerleşim yeri', 0], ['Yalnız ' + A + ': olay yeri kesin yetkilidir', 0]], madde: 'HMK 16', g: 'Haksız fiilde genel yetkili mahkemenin (davalının yerleşim yeri, HMK 6) yanında fiilin işlendiği ya da zararın doğduğu yer ve zarar görenin yerleşim yeri mahkemesi de yetkilidir.', dogru: [A, B, C], diger: [] }; },
  icra: function (A, B, C) { return { s: 'Takip ' + A + ' İcra Dairesinde yürüyor; borçlu ' + de(B) + ', alacaklı ' + de(C) + ' oturuyor. Hangi icra mahkemesine gidilir?', o: [[A + ': icra dairesinin bağlı olduğu icra mahkemesi', 1], [B + ': borçlunun yerleşim yeri', 0], [C + ': alacaklının yerleşim yeri', 0]], madde: 'İİK 4', g: 'Takipten doğan şikâyet ve itirazlara, takibi yürüten icra dairesinin bağlı olduğu yerdeki icra mahkemesi bakar.', dogru: [A], diger: [B, C] }; },
  infaz: function (A, B, C) { return { s: 'Hükümlü ' + A + ' Ceza İnfaz Kurumunda; hükmü ' + B + ' Ağır Ceza Mahkemesi verdi; ailesi ' + de(C) + ' oturuyor. Başvuru nereye?', o: [[A + ': kurumun bulunduğu yer infaz hâkimliği', 1], [B + ': hükmü veren mahkeme', 0], [C + ': ailenin yerleşim yeri', 0]], madde: '4675 s.K.', g: 'Kurum işlemlerine karşı başvuruları, hükümlünün bulunduğu ceza infaz kurumunun bulunduğu yerdeki infaz hâkimliği inceler.', dogru: [A], diger: [B, C] }; },
  idtas: function (A, B, C) { return { s: 'Yapı ' + de(A) + '; malik ' + de(B) + ' oturuyor, avukatı ' + de(C) + '. Hangi idare mahkemesi?', o: [[A + ': taşınmazın bulunduğu yer', 1], [B + ': malikin yerleşim yeri', 0], [C + ': avukatın bürosu', 0]], madde: 'İYUK 34', g: 'İmar, kamulaştırma gibi taşınmaza ilişkin idari uyuşmazlıklarda taşınmazın bulunduğu yer idare mahkemesi yetkilidir.', dogru: [A], diger: [B, C] }; },
  idmemur: function (A, B) { return { s: 'Memur ' + A + ' Belediyesinde görev yapıyor; ' + de(B) + ' oturuyor. Dava hangi idare mahkemesinde?', o: [[A + ': ilgilinin görev yeri', 1], [B + ': memurun yerleşim yeri', 0], ['Ankara: idare merkezde', 0]], madde: 'İYUK 33', g: 'Kamu görevlilerinin bu sıfatla ilgili uyuşmazlıklarında ilgilinin görev yaptığı yer idare mahkemesi yetkilidir.', dogru: [A], diger: [B] }; },
  idgenel: function (A, B, C) { return { s: 'İşlemi ' + de(A) + 'ki idare yaptı; ilgili ' + de(B) + ' doğdu, ' + de(C) + ' oturuyor. Hangi idare mahkemesi?', o: [[A + ': işlemi yapan idari merciin bulunduğu yer', 1], [B + ': doğum yeri', 0], [C + ': ilgilinin yerleşim yeri', 0]], madde: 'İYUK 32', g: 'Özel bir yetki kuralı yoksa dava konusu işlemi yapan idari merciin bulunduğu yer idare mahkemesi yetkilidir.', dogru: [A], diger: [B, C] }; },
  vergi: function (A, B, C) { return { s: 'İşlemi ' + de(A) + 'ki vergi idaresi yaptı; mükellef ' + de(B) + ' oturuyor, işyeri ' + de(C) + '. Hangi vergi mahkemesi?', o: [[A + ': işlemi yapan dairenin bulunduğu yer', 1], [B + ': mükellefin yerleşim yeri', 0], [C + ': işyerinin bulunduğu yer', 0]], madde: 'İYUK 37', g: 'Vergi, resim, harç ve benzeri mali yükümlülüklerde uyuşmazlık konusu işlemi yapan dairenin bulunduğu yer vergi mahkemesi yetkilidir.', dogru: [A], diger: [B, C] }; },
  ankaraId: function (A, B, madde) { return { s: 'Şirket ' + de(A) + ' faaliyet gösteriyor, avukatı ' + de(B) + '. Kurul kararına karşı dava nerede açılır?', o: [['Ankara idare mahkemeleri: kanun özel yetki öngörür', 1], [A + ': şirketin bulunduğu yer', 0], ['Danıştay (ilk derece)', 0]], madde: madde, g: 'Bu kurul kararlarına karşı davalar için kanun Ankara idare mahkemelerini yetkili kılar.', dogru: ['Ankara'], diger: [A, B] }; },
  katm: function (A, B) { return { s: 'Apartman ' + de(A) + '; davalı kat maliki ' + de(B) + ' oturuyor. Hangi sulh hukuk mahkemesi?', o: [[A + ': ana gayrimenkulün bulunduğu yer', 1], [B + ': kat malikinin yerleşim yeri', 0], ['Yöneticinin seçeceği yer', 0]], madde: '634 s.K. m.33', g: 'Kat mülkiyetinden doğan uyuşmazlıklara ana gayrimenkulün bulunduğu yerdeki sulh hukuk hâkimi bakar.', dogru: [A], diger: [B] }; },
  miras: function (A, B, C) { return { s: 'Anne son olarak ' + de(A) + ' oturuyordu; ' + de(B) + ' vefat etti; mirasçı ' + de(C) + ' oturuyor. Ret beyanı nereye?', o: [[A + ': mirasbırakanın son yerleşim yeri sulh mahkemesi', 1], [B + ': ölüm yeri', 0], [C + ': mirasçının yerleşim yeri', 0]], madde: 'TMK 606', g: 'Ret, mirasbırakanın son yerleşim yeri sulh mahkemesine sözlü ya da yazılı beyanla yapılır.', dogru: [A], diger: [B, C] }; },
  tenkis: function (A, B, C) { return { s: 'Baba son olarak ' + de(A) + ' oturuyordu; bağışlanan ev ' + de(B) + ', davalı kardeş ' + de(C) + ' oturuyor. Tenkis davası nerede?', o: [[A + ': mirasbırakanın son yerleşim yeri (kesin yetki)', 1], [B + ': evin bulunduğu yer', 0], [C + ': davalının yerleşim yeri', 0]], madde: 'HMK 11', g: 'Tenkis, paylaşma, vasiyetnamenin iptali ve terekeye ilişkin diğer davalarda mirasbırakanın son yerleşim yeri mahkemesi kesin yetkilidir.', dogru: [A], diger: [B, C] }; }
};
/* olay → kural (kapsanmayan olaylarda yetki adımı yok) */
var ESLE = {
  ceza: 'g3 g4 g13 ac3 ac4 ac5 ac6 g17 g18 g19 g20 g21 cc1 cc2 cc3 p4 p5', is: 'g6 i1', tuketici: 'g9 t2 t3 t4 x5',
  tasinmaz: 'a4 k2 d8', haksiz: 'a2 a8 x2 x3 x7', icra: 'g11 h1 h2 h3 h4', infaz: 'n1 n2 n3', idtas: 'g7 d10', idmemur: 'i5',
  idgenel: 'd2 d7', vergi: 'g8 v1 v3 v4', katm: 's2', miras: 's5', tenkis: 'a7'
};
var KUR = {}; Object.keys(ESLE).forEach(function (k) { ESLE[k].split(' ').forEach(function (id) { KUR[id] = k; }); });
var ANKARA = { aym: ['Anayasa Mahkemesi', 'AY 146', 'Bireysel başvuru dilekçesi başka bir mahkeme ya da yurt dışı temsilcilik aracılığıyla da verilebilir (6216 s.K. m.47).'], danistay: ['Danıştay', 'AY 155', ''], 'um-h': ['Uyuşmazlık Mahkemesi', 'AY 158', ''], 'um-c': ['Uyuşmazlık Mahkemesi', 'AY 158', ''] };

var yetkiAl = function (O) {
  if (O.yetki) return { tur: 'soru', s: O.yetki.s, o: O.yetki.o, madde: O.yetki.madde, g: '', dogru: [], diger: [] };
  if (ANKARA[O.yol[1]]) { var a = ANKARA[O.yol[1]]; return { tur: 'ankara', ad: a[0], madde: a[1], g: a[2] }; }
  var c = uc(O.id);
  if (O.id === 'd11') return P(KURAL.ankaraId(c[0], c[1], '4734 s.K. m.57'));
  if (O.id === 'd12') return P(KURAL.ankaraId(c[0], c[1], '4054 s.K.'));
  var k = KUR[O.id]; if (!k) return null;
  return P(KURAL[k](c[0], c[1], c[2]));
  function P(r) { r.tur = 'soru'; return r; }
};

/* ---------------- binalar (1600 × 600 sahne) ---------------- */
var BINA = {
  adli: { ad: 'Adalet Sarayı', alt: 'Adli yargı', x: 90, w: 500, kapi: 340, renk: '#7A1F2B' },
  idari: { ad: 'İdari Yargı', alt: 'İdare, vergi, Danıştay', x: 660, w: 250, kapi: 785, renk: '#1F5A7A' },
  anayasa: { ad: 'Anayasa Mahkemesi', alt: 'Norm denetimi, bireysel başvuru', x: 980, w: 290, kapi: 1125, renk: '#7A2E2E' },
  uyusmazlik: { ad: 'Uyuşmazlık Mahkemesi', alt: 'Yargı kolları arası', x: 1330, w: 210, kapi: 1435, renk: '#5A4A2A' }
};
var KURYE0 = 40, YER = 488;
var ton = function (c, a) { return window.LXKISI2 && window.LXKISI2.ton ? window.LXKISI2.ton(c, a) : c; };
var R = function (a, b) { return a + Math.random() * (b - a); };

var kuryeSvg = function () {
  return KISI({ x: 0, y: 0, olcek: .36, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E7BD98', sac: '#4A3020', sacTip: 'kivircik', kiyafet: '#3E6A9A', esya: 'evrak', ifade: 'normal' });
};
var yayaSvg = function (i) {
  var T = [['K', '#F0C9A6', '#2B1D14', '#8E2433', 'uzun'], ['E', '#D9A57E', '#3A2A1E', '#26324E', 'kisa'], ['K', '#C68B62', '#1E1410', '#2E6B52', 'topuz'], ['E', '#E8C0A0', '#6A6A6A', '#5A4A2A', 'kisa'], ['E', '#B9845C', '#1A120E', '#4E4E6A', 'kivircik'], ['K', '#EBC4A2', '#7A4A22', '#3E6A9A', 'atkuyrugu']][i % 6];
  return KISI({ x: 0, y: 0, olcek: .22, cins: T[0], ten: T[1], sac: T[2], kiyafet: T[3], sacTip: T[4], esya: i % 3 === 0 ? 'canta' : (i % 3 === 1 ? 'evrak' : ''), cubbe: i === 4 ? 'avukat' : '' });
};

var sehirSvg = function () {
  var s = '<svg class="sh-svg" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' +
    '<linearGradient id="shGok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FCBEA"/><stop offset=".6" stop-color="#D7EAF3"/><stop offset="1" stop-color="#F6E9D2"/></linearGradient>' +
    '<linearGradient id="shTas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6EEDF"/><stop offset="1" stop-color="#D8C8AC"/></linearGradient>' +
    '<linearGradient id="shCam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ACBE2"/><stop offset=".6" stop-color="#4C86A6"/><stop offset="1" stop-color="#2E5E78"/></linearGradient>' +
    '<linearGradient id="shBeyaz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E4E0D6"/></linearGradient>' +
    '<radialGradient id="shGunes" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".5" stop-color="#FFE38A" stop-opacity=".7"/><stop offset="1" stop-color="#FFE38A" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="shGolge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="1600" height="600" fill="url(#shGok)"/>' +
    '<g class="sh-gunes"><circle cx="1460" cy="90" r="90" fill="url(#shGunes)"/><circle cx="1460" cy="90" r="30" fill="#FFF3B0"/></g>';
  /* bulutlar: üç katman, farklı hızlar */
  var bulut = function (x, y, k, o) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 30 q14-30 46-16 q16-26 48-8 q30-4 28 24 z" fill="#fff" opacity="' + o + '"/>'; };
  s += '<g class="sh-bulut b1">' + bulut(100, 60, 1.4, .9) + bulut(820, 40, 1.1, .8) + bulut(1700, 80, 1.3, .85) + '</g>' +
    '<g class="sh-bulut b2">' + bulut(420, 110, .8, .65) + bulut(1180, 130, .7, .6) + bulut(1900, 100, .8, .6) + '</g>';
  /* kuşlar */
  s += '<g class="sh-kus"><path d="M0 0 q6-6 12 0 q6-6 12 0" stroke="#3A4A5A" stroke-width="2" fill="none"/><path d="M30 12 q5-5 10 0 q5-5 10 0" stroke="#3A4A5A" stroke-width="1.6" fill="none"/></g>';
  /* uzak silüet: Ankara siluetini andıran kuleler, tepe */
  s += '<path d="M0 360 V300 h40 v-30 h30 v40 h50 v-60 h24 v60 h60 v-24 h40 v34 h70 v-80 l14 -16 l14 16 v80 h60 v-40 h40 v50 h90 v-30 h50 v-50 h30 v50 h70 v-20 h60 v40 h80 v-70 h20 v-20 h8 v20 h20 v70 h70 v-30 h50 v40 h90 v-50 h40 v50 h70 v-36 h60 v30 h80 v-44 h30 v44 h60 V360 Z" fill="#B8CCDA" opacity=".75"/>';
  s += '<path d="M0 400 q160-70 340-40 t360 -16 t340 12 t320 -24 t240 10 V470 H0z" fill="#B9D0B0" opacity=".8"/>';
  /* ---- Adalet Sarayı ---- */
  var A = BINA.adli;
  s += '<g class="sh-b" data-gb="adli"><rect x="' + (A.x - 20) + '" y="470" width="' + (A.w + 40) + '" height="16" fill="url(#shGolge)"/>' +
    '<rect x="' + A.x + '" y="214" width="' + A.w + '" height="256" fill="url(#shTas)" stroke="#B9A88C"/>' +
    '<path d="M' + (A.x - 16) + ' 214 L' + (A.x + A.w / 2) + ' 128 L' + (A.x + A.w + 16) + ' 214 z" fill="#EADFCB" stroke="#B9A88C"/>' +
    '<path d="M' + (A.x + 40) + ' 206 L' + (A.x + A.w / 2) + ' 146 L' + (A.x + A.w - 40) + ' 206 z" fill="#F3EADA"/>' +
    '<rect x="' + (A.x - 16) + '" y="208" width="' + (A.w + 32) + '" height="12" fill="#D6C6AA"/>' +
    '<text x="' + (A.x + A.w / 2) + '" y="198" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" letter-spacing="4" fill="#6A4A2A">ADALET SARAYI</text>' +
    '<g transform="translate(' + (A.x + A.w / 2) + ' 166)"><circle r="15" fill="#C8A050"/><path d="M-9 -2 h18 M0 -9 v16 M-9 -2 l-4 8 h8z M9 -2 l-4 8 h8z" stroke="#6A4A1A" stroke-width="1.6" fill="none"/></g>' +
    '<line x1="' + (A.x + A.w / 2) + '" y1="128" x2="' + (A.x + A.w / 2) + '" y2="58" stroke="#8A8A8A" stroke-width="3.5"/>' +
    '<g transform="translate(' + (A.x + A.w / 2 + 2) + ' 60)"><g class="sh-bayrak"><path d="M0 0 h52 v34 h-52z" fill="#E30A17"/><circle cx="20" cy="17" r="9" fill="#fff"/><circle cx="23" cy="17" r="7.2" fill="#E30A17"/><path d="M32 17 l4.6 -1.5 -2.8 3.9 0 -4.8 2.8 3.9z" fill="#fff"/></g></g>';
  for (var i = 0; i < 10; i++) { var cx = A.x + 24 + i * 48; s += '<rect x="' + cx + '" y="232" width="22" height="196" fill="#FBF6EC" stroke="#CDBDA0"/><rect x="' + (cx - 4) + '" y="226" width="30" height="8" fill="#E6D8BF"/><rect x="' + (cx - 4) + '" y="426" width="30" height="6" fill="#E6D8BF"/><rect x="' + (cx + 4) + '" y="236" width="3" height="188" fill="#fff" opacity=".7"/>'; }
  s += '<g class="sh-kapi"><rect x="' + (A.kapi - 42) + '" y="340" width="84" height="88" rx="4" fill="#4A3020"/><rect class="kl" x="' + (A.kapi - 38) + '" y="344" width="37" height="84" fill="#7E5A3E"/><rect class="kr" x="' + (A.kapi + 1) + '" y="344" width="37" height="84" fill="#7E5A3E"/><circle cx="' + (A.kapi - 6) + '" cy="388" r="2.4" fill="#E8C36A"/><circle cx="' + (A.kapi + 6) + '" cy="388" r="2.4" fill="#E8C36A"/></g>' +
    '<path d="M' + (A.x - 10) + ' 432 h' + (A.w + 20) + ' v12 h-' + (A.w + 20) + 'z M' + (A.x - 24) + ' 444 h' + (A.w + 48) + ' v13 h-' + (A.w + 48) + 'z M' + (A.x - 38) + ' 457 h' + (A.w + 76) + ' v13 h-' + (A.w + 76) + 'z" fill="#E7DBC5" stroke="#C8B798"/></g>';
  /* ---- İdari Yargı: cam kule ---- */
  var I = BINA.idari;
  s += '<g class="sh-b" data-gb="idari"><rect x="' + (I.x - 10) + '" y="470" width="' + (I.w + 20) + '" height="16" fill="url(#shGolge)"/><rect x="' + (I.x + 10) + '" y="152" width="' + (I.w - 20) + '" height="318" fill="url(#shCam)" stroke="#2E5E78"/>' +
    '<rect x="' + I.x + '" y="136" width="' + I.w + '" height="18" fill="#2E5E78"/><text x="' + (I.x + I.w / 2) + '" y="150" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="3" fill="#fff">İDARİ YARGI</text>' +
    '<rect x="' + (I.x + I.w / 2 - 3) + '" y="96" width="6" height="40" fill="#2E5E78"/><circle class="sh-isik" cx="' + (I.x + I.w / 2) + '" cy="94" r="5" fill="#FF5A4A"/>';
  for (var r = 0; r < 12; r++) for (var c = 0; c < 7; c++) s += '<rect class="' + ((r * 5 + c * 3) % 7 === 0 ? 'sh-pc' : '') + '" style="animation-delay:' + ((r * 7 + c * 13) % 23) / 3 + 's" x="' + (I.x + 22 + c * 30) + '" y="' + (164 + r * 22) + '" width="22" height="14" fill="#DDF0FA" opacity="' + ((r * 7 + c * 3) % 5 ? .42 : .86) + '"/>';
  s += '<g class="sh-kapi"><rect x="' + (I.kapi - 36) + '" y="420" width="72" height="50" fill="#BFE0F0" stroke="#2E5E78"/><rect class="kl" x="' + (I.kapi - 34) + '" y="422" width="33" height="48" fill="#D8EEF8" opacity=".9"/><rect class="kr" x="' + (I.kapi + 1) + '" y="422" width="33" height="48" fill="#D8EEF8" opacity=".9"/></g></g>';
  /* ---- Anayasa Mahkemesi: beyaz, ince sütunlu ---- */
  var Y = BINA.anayasa;
  s += '<g class="sh-b" data-gb="anayasa"><rect x="' + (Y.x - 10) + '" y="470" width="' + (Y.w + 20) + '" height="16" fill="url(#shGolge)"/><rect x="' + (Y.x + 8) + '" y="236" width="' + (Y.w - 16) + '" height="234" fill="url(#shBeyaz)" stroke="#C9C2B4"/>' +
    '<rect x="' + Y.x + '" y="218" width="' + Y.w + '" height="22" fill="#ECE7DD" stroke="#C9C2B4"/><text x="' + (Y.x + Y.w / 2) + '" y="234" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#7A2E2E">ANAYASA MAHKEMESİ</text>';
  for (var j = 0; j < 9; j++) s += '<rect x="' + (Y.x + 18 + j * 30) + '" y="246" width="12" height="224" fill="#fff" stroke="#D8D2C6"/>';
  s += '<g class="sh-kapi"><rect x="' + (Y.kapi - 32) + '" y="398" width="64" height="72" fill="#5A4030"/><rect class="kl" x="' + (Y.kapi - 30) + '" y="400" width="29" height="70" fill="#8A6A4A"/><rect class="kr" x="' + (Y.kapi + 1) + '" y="400" width="29" height="70" fill="#8A6A4A"/></g><path d="M' + (Y.x + 70) + ' 470 h' + (Y.w - 140) + ' v-8 h-' + (Y.w - 140) + 'z" fill="#DDD6C8"/></g>';
  /* ---- Uyuşmazlık Mahkemesi ---- */
  var U = BINA.uyusmazlik;
  s += '<g class="sh-b" data-gb="uyusmazlik"><rect x="' + (U.x - 10) + '" y="470" width="' + (U.w + 20) + '" height="16" fill="url(#shGolge)"/><rect x="' + (U.x + 10) + '" y="290" width="' + (U.w - 20) + '" height="180" fill="url(#shTas)" stroke="#BFAE90"/>' +
    '<path d="M' + U.x + ' 290 L' + (U.x + U.w / 2) + ' 240 L' + (U.x + U.w) + ' 290z" fill="#E2D4BA" stroke="#BFAE90"/><text x="' + (U.x + U.w / 2) + '" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="700" letter-spacing="1" fill="#5A4A2A">UYUŞMAZLIK</text>';
  for (var m = 0; m < 6; m++) s += '<rect x="' + (U.x + 24 + m * 30) + '" y="300" width="12" height="170" fill="#FBF5EA" stroke="#D2C4A8"/>';
  s += '<g class="sh-kapi"><rect x="' + (U.kapi - 22) + '" y="414" width="44" height="56" fill="#4A3020"/><rect class="kl" x="' + (U.kapi - 20) + '" y="416" width="19" height="54" fill="#6B4A32"/><rect class="kr" x="' + (U.kapi + 1) + '" y="416" width="19" height="54" fill="#6B4A32"/></g></g>';
  /* ağaçlar, lambalar, banklar */
  [30, 625, 945, 1300, 1580].forEach(function (x, k) { s += '<g class="sh-agac" style="animation-delay:' + (-k * .7) + 's"><rect x="' + (x - 3) + '" y="420" width="6" height="52" fill="#6B4A32"/><circle cx="' + x + '" cy="410" r="22" fill="#5E8E4C"/><circle cx="' + (x + 10) + '" cy="398" r="15" fill="#76A862"/><circle cx="' + (x - 10) + '" cy="402" r="12" fill="#6A9C56"/></g>'; });
  [620, 940, 1290].forEach(function (x) { s += '<g><rect x="' + (x + 22) + '" y="400" width="4" height="72" fill="#3E4650"/><path d="M' + (x + 16) + ' 400 h16 l-3 -10 h-10z" fill="#3E4650"/><circle class="sh-lamba" cx="' + (x + 24) + '" cy="404" r="5" fill="#FFE9A0"/></g>'; });
  /* kaldırım ve yol */
  s += '<rect y="470" width="1600" height="34" fill="#DCD5C7"/><path d="M0 470 h1600" stroke="#C9C0AE" stroke-width="2"/>';
  for (var t = 0; t < 40; t++) s += '<path d="M' + t * 40 + ' 470 v34" stroke="#CFC6B4" stroke-width="1"/>';
  s += '<rect y="504" width="1600" height="96" fill="#5B5E66"/><rect y="504" width="1600" height="4" fill="#45484F"/>';
  for (var q = 0; q < 20; q++) s += '<rect x="' + (q * 84 + 14) + '" y="549" width="46" height="5" rx="2" fill="#ECE6D8"/>';
  /* yaya geçidi Adalet Sarayı önünde */
  for (var z = 0; z < 6; z++) s += '<rect x="' + (300 + z * 14) + '" y="508" width="8" height="88" fill="#ECE6D8" opacity=".85"/>';
  /* araçlar: iki şerit, iki yön */
  var araba = function (renk, cls, y, d, g, ters) { return '<g class="sh-arac ' + cls + (ters ? ' ters' : '') + '" style="--d:' + d + 's;--g:' + g + 's"><g transform="translate(0 ' + y + ')' + (ters ? ' scale(-1 1)' : '') + '"><rect x="0" y="0" width="86" height="24" rx="8" fill="' + renk + '"/><path d="M16 0 l10 -15 h32 l12 15z" fill="' + renk + '"/><path d="M22 -1 l7 -11 h12 v11z M45 -1 v-11 h11 l8 11z" fill="#CFE8F5"/><circle cx="20" cy="26" r="8" fill="#222"/><circle cx="66" cy="26" r="8" fill="#222"/><circle cx="20" cy="26" r="3" fill="#999"/><circle cx="66" cy="26" r="3" fill="#999"/><rect x="80" y="6" width="6" height="5" fill="#FFE08A"/></g></g>'; };
  s += araba('#C8573A', 'a1', 522, 13, 0) + araba('#2E6B9E', 'a2', 522, 13, -6.5) + araba('#E8B23A', 'a3', 560, 10, -2, true) + araba('#3E8A5A', 'a4', 560, 10, -7, true);
  s += '<g class="sh-arac otobus ters" style="--d:19s;--g:-11s"><g transform="translate(0 552) scale(-1 1)"><rect x="0" y="-18" width="170" height="44" rx="8" fill="#E7E2D6"/><rect x="0" y="12" width="170" height="8" fill="#2F5A46"/>' + [0, 1, 2, 3, 4].map(function (w) { return '<rect x="' + (12 + w * 30) + '" y="-10" width="22" height="16" rx="2" fill="#BFDDEE"/>'; }).join('') + '<circle cx="30" cy="28" r="9" fill="#222"/><circle cx="140" cy="28" r="9" fill="#222"/></g></g>';
  /* kaldırımda yürüyen yayalar (Karakter 2.0) */
  for (var p = 0; p < 6; p++) {
    var ters = p % 2 === 1, d = R(26, 40), g = -R(0, d);
    s += '<g class="sh-yaya' + (ters ? ' ters' : '') + ' yuruk" style="--d:' + d.toFixed(1) + 's;--g:' + g.toFixed(1) + 's;--a:1.05s"><g transform="translate(0 ' + (494 + (p % 3) * 4) + ')' + (ters ? ' scale(-1 1)' : '') + '">' + yayaSvg(p) + '</g></g>';
  }
  /* kurye */
  s += '<g class="sh-kurye" style="transform:translateX(' + KURYE0 + 'px)"><g class="sh-ky"><g transform="translate(0 ' + YER + ')">' + kuryeSvg() + '</g></g></g>';
  return s + '</svg>';
};

/* ---------------- iç mekânlar (HTML + SVG kapılar) ---------------- */
var kapiSvg = function (renk, cam) {
  return '<svg class="sh-kp-s" viewBox="0 0 100 150" aria-hidden="true"><rect x="2" y="2" width="96" height="146" rx="4" fill="' + ton(renk, -.35) + '"/>' +
    '<g class="sh-kp-y"><rect x="8" y="8" width="84" height="140" rx="2" fill="' + ton(renk, .12) + '"/><rect x="16" y="18" width="68" height="' + (cam ? 46 : 52) + '" rx="2" fill="' + (cam ? '#CFE6F2' : ton(renk, -.1)) + '" opacity=".9"/><rect x="16" y="80" width="68" height="56" rx="2" fill="' + ton(renk, -.1) + '"/><circle cx="80" cy="78" r="3.4" fill="#E8C36A"/></g></svg>';
};
var dekorSvg = function (dz) {
  var s = '<svg class="sh-dekor" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">';
  for (var i = 0; i < 7; i++) s += '<rect x="' + (i * 200 - 14) + '" y="0" width="28" height="256" fill="#fff" opacity=".22"/><rect x="' + (i * 200 - 20) + '" y="246" width="40" height="10" fill="#000" opacity=".06"/>';
  s += '<rect x="0" y="206" width="1200" height="50" fill="#000" opacity=".05"/><rect x="0" y="204" width="1200" height="3" fill="#fff" opacity=".35"/>';
  [180, 1020].forEach(function (x) { s += '<g class="sh-avize" style="transform-origin:' + x + 'px 0"><line x1="' + x + '" y1="0" x2="' + x + '" y2="40" stroke="#6A5A4A" stroke-width="2"/><path d="M' + (x - 26) + ' 40 h52 l-10 18 h-32z" fill="#C8A050"/><ellipse class="sh-lamba" cx="' + x + '" cy="64" rx="22" ry="8" fill="#FFF0B8" opacity=".8"/></g>'; });
  if (dz === 1) {
    s += '<g transform="translate(110 150)"><circle r="34" fill="#C8A050" opacity=".85"/><circle r="28" fill="none" stroke="#fff" stroke-width="2"/><path d="M-16 -4 h32 M0 -16 v28 M-16 -4 l-7 13 h14z M16 -4 l-7 13 h14z M-8 12 h16" stroke="#fff" stroke-width="2.4" fill="none"/></g>';
    s += '<g transform="translate(60 360)"><rect x="0" y="-26" width="150" height="10" rx="4" fill="#8A6A4A"/><rect x="6" y="-16" width="6" height="16" fill="#6B4A32"/><rect x="138" y="-16" width="6" height="16" fill="#6B4A32"/></g>';
    s += '<g transform="translate(96 334)">' + KISI({ x: 0, y: 0, olcek: .28, poz: 'otur', cins: 'K', ten: '#E9C2A0', sac: '#5A3A22', sacTip: 'uzun', kiyafet: '#7A6A9A', ifade: 'endise' }) + '</g>';
    s += '<g transform="translate(170 334)">' + KISI({ x: 0, y: 0, olcek: .28, poz: 'otur', cins: 'E', ten: '#C68B62', sac: '#6A6A6A', kiyafet: '#4E5A3A', ifade: 'normal', esya: 'evrak' }) + '</g>';
  } else {
    s += '';
  }
  [30, 1170].forEach(function (x) { s += '<g transform="translate(' + x + ' 392)"><path d="M-16 0 h32 l-5 -30 h-22z" fill="#9A6A4A"/><g class="sh-bitki"><path d="M0 -30 C-20 -60 -26 -80 -10 -96 M0 -30 C14 -60 26 -76 18 -100 M0 -30 C-4 -70 2 -96 0 -120" stroke="#4E7A3E" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-12" cy="-90" rx="10" ry="5" fill="#6E9A5A"/><ellipse cx="18" cy="-96" rx="10" ry="5" fill="#6E9A5A"/><ellipse cx="0" cy="-118" rx="8" ry="5" fill="#6E9A5A"/></g></g>'; });
  return s + '</svg>';
};
var memurSvg = function () {
  return '<svg class="sh-memur" viewBox="-60 -330 120 340" aria-hidden="true">' + KISI({ x: 0, y: 0, cins: 'K', ten: '#E9C2A0', sac: '#3A2418', sacTip: 'topuz', kiyafet: '#26324E', gozluk: true, kol: 'kaldir', ifade: 'mutlu' }) + '</svg>';
};
var danismaSvg = function () {
  return '<svg class="sh-danisma" viewBox="0 0 240 200" aria-hidden="true"><g transform="translate(120 150)">' + KISI({ x: 0, y: 0, olcek: .42, cins: 'E', ten: '#D9A57E', sac: '#2E241C', kiyafet: '#26324E', ifade: 'mutlu', kol: 'isaret' }) + '</g><rect x="20" y="120" width="200" height="80" rx="6" fill="#8A6A4A"/><rect x="20" y="114" width="200" height="12" rx="4" fill="#A88664"/><text x="120" y="168" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#F4E4C1">DANIŞMA</text></svg>';
};
var kuryeHtml = function () { return '<svg class="sh-ik" viewBox="-70 -340 140 350" aria-hidden="true"><g class="sh-ky">' + KISI({ x: 0, y: 0, sevimli: true, cins: 'E', gorunum: 'genc', ten: '#E7BD98', sac: '#4A3020', sacTip: 'kivircik', kiyafet: '#3E6A9A', esya: 'evrak' }) + '</g></svg>'; };

/* ---------------- Türkiye haritası (yetki) ---------------- */
var haritaSvg = function (y) {
  var s = '<svg class="sh-harita" viewBox="0 0 790 330" role="img" aria-label="Türkiye haritası"><defs><linearGradient id="shDeniz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE6F2"/><stop offset="1" stop-color="#A9D0E6"/></linearGradient></defs>' +
    '<rect width="790" height="330" fill="url(#shDeniz)"/><g class="sh-dalga"><path d="M0 300 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-opacity=".5" fill="none"/><path d="M500 310 q20 -6 40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-opacity=".5" fill="none"/></g>' +
    '<path d="' + TR + '" fill="#F3EAD6" stroke="#B9A88C" stroke-width="2" stroke-linejoin="round"/>';
  Object.keys(SEHIR).forEach(function (n) { s += '<circle cx="' + hx(n) + '" cy="' + hy(n) + '" r="3" fill="#B9A88C"/>'; });
  var vurgu = [];
  if (y.tur === 'ankara') vurgu = [['Ankara', 'd']];
  else if (y.dogru && y.dogru.length) { y.dogru.forEach(function (n) { vurgu.push([n, 'd']); }); (y.diger || []).forEach(function (n) { vurgu.push([n, 'y']); }); }
  else Object.keys(SEHIR).forEach(function (n) { if (y.s && y.s.indexOf(n) >= 0) vurgu.push([n, 'n']); });
  var gor = {};
  vurgu.forEach(function (v, i) {
    var n = v[0]; if (gor[n] || !SEHIR[n]) return; gor[n] = 1;
    var x = hx(n), yy = hy(n), sol = x > 640;
    s += '<g class="sh-pin ' + v[1] + '" data-pin="' + X(n) + '" style="--i:' + i + '"><g transform="translate(' + x + ' ' + yy + ')"><circle class="dalga" r="10"/><path d="M0 0 C-10 -12 -12 -18 -12 -24 A12 12 0 0 1 12 -24 C12 -18 10 -12 0 0Z" class="ig"/><circle cy="-24" r="4.5" fill="#fff"/>' +
      '<text x="' + (sol ? -16 : 16) + '" y="-20" text-anchor="' + (sol ? 'end' : 'start') + '">' + X(n) + '</text></g></g>';
  });
  if (y.tur === 'ankara') s += '<g transform="translate(' + hx('Ankara') + ' ' + (hy('Ankara') - 52) + ')"><g class="sh-yildiz"><path d="M0 -14 L4 -4 L14 -4 L6 2 L9 12 L0 6 L-9 12 L-6 2 L-14 -4 L-4 -4Z" fill="#C8A050"/></g></g>';
  return s + '</svg>';
};

/* ---------------- ağaç yardımcıları ---------------- */
var IPUCU = {
  adli: 'Özel hukuk uyuşmazlığı ya da suç isnadı var; idarenin kamu gücüyle yaptığı bir işlem tartışılmıyor.',
  idari: 'Tartışılan, idarenin kamu gücüyle yaptığı bir işlem ya da eylem: görev kusuru, vergi, ruhsat, atama, disiplin…',
  anayasa: 'Kanunun kendisi, tüketilmiş yollardan sonra bir hak ihlali ya da yüksek bir makamın yargılanması söz konusu.',
  uyusmazlik: 'İki yargı kolu aynı konuda çelişti ya da ikisi de görevsizlik verdi.',
  hukuk: 'Ortada suç isnadı yok; tarafların özel hukuk uyuşmazlığı var.',
  ceza: 'Bir suç, bir koruma tedbiri ya da ceza infazıyla ilgili bir işlem söz konusu.',
  'idari-ilk': 'Ülke çapında düzenleyici işlem ya da imtiyaz sözleşmesi yok; ilk derece mahkemesine gidilir.',
  danistay: 'Ülke çapında uygulanacak düzenleyici işlem, Cumhurbaşkanı kararı ya da imtiyaz sözleşmesi var.',
  aym: 'Anayasa Mahkemesinin görevlerinden biri: norm denetimi, bireysel başvuru, Yüce Divan, parti davaları.',
  'um-h': 'Uyuşmazlık bir hukuk davasından doğuyor.', 'um-c': 'Uyuşmazlık bir ceza davasından doğuyor.',
  mahkeme: 'Özel görevli bir mahkeme var mı? Konuya (kira, aile, iş, tüketici, ticaret, icra, fikri hak) ya da cezanın üst sınırına bak.'
};
var secenek = function (dz, yol) {
  if (dz === 0) return L.AGAC.map(function (k) { return k.id; });
  var k = L.AGAC.filter(function (x) { return x.id === yol[0]; })[0];
  if (dz === 1) return k.c.map(function (b) { return b.id; });
  return k.c.filter(function (b) { return b.id === yol[1]; })[0].c.slice();
};
var dugumAd = function (dz, id, yol) {
  if (dz === 0) return BINA[id] ? BINA[id].ad : id;
  if (dz === 1) return L.AGAC.filter(function (k) { return k.id === yol[0]; })[0].c.filter(function (b) { return b.id === id; })[0].ad;
  return L.MAHKEME[id] || id;
};
var maddeBtn = function (m) { return m ? '<button type="button" class="sh-md" data-d3m="' + X(m) + '">§ ' + X(m) + '</button>' : ''; };

/* ---------------- kalıcı durum ---------------- */
var ST = G.ls.get('sehir') || { en: 0, gun: 0, son: 0 };
var NB = null, TOK = 0, SAAT = null;
var hiz = function () { return G.RM ? 0 : (NB ? .55 : 1); };

/* ---------------- ana ekran ---------------- */
G.gorevHaritasi = function (secId, nobetDevam) {
  if (!nobetDevam && NB) NB = null;
  var tok = ++TOK; if (SAAT) { clearInterval(SAAT); SAAT = null; }
  var canli = function () { return tok === TOK && D.contains(g); };
  var bek = function (ms, fn) { var h = hiz(); if (!h) { fn(); return; } setTimeout(function () { if (canli()) fn(); }, ms * h); };
  var cozulen = function () { return L.GOREV.filter(function (x) { return K.gorev[x.id] === 1; }).length; };
  var hatali = L.GOREV.filter(function (x) { return K.gorev[x.id] === 0; });
  var g = G.simAc('Adliye şehri', 'Görev ve yetki · dosyayı doğru binaya, doğru kapıya ve doğru şehre götür · ' + cozulen() + ' / ' + L.GOREV.length, '#2E5E4A');
  var O = L.GOREV.filter(function (x) { return x.id === secId; })[0] || L.GOREV.filter(function (x) { return K.gorev[x.id] !== 1; })[0] || L.GOREV[0];
  var no = L.GOREV.indexOf(O) + 1, yol = [], hata = 0, kilit = false, Y = yetkiAl(O), t0 = Date.now();
  var ADIM = ['Yargı kolu', 'Bölüm', 'Mahkeme', 'Yetki'];

  g.innerHTML = '<div class="sh' + (NB ? ' nobet' : '') + '">' +
    '<nav class="sh-l" aria-label="Olaylar"><div class="sh-ilk"><b>' + cozulen() + ' / ' + L.GOREV.length + '</b><span>olay çözüldü</span><i style="--p:' + (cozulen() / L.GOREV.length * 100) + '%"></i></div>' +
    '<div class="sh-mod"><button type="button" class="lx-btn pri" data-sh-nobet><span aria-hidden="true">⏱</span> Nöbet günü · 10 dosya</button>' +
    (hatali.length ? '<button type="button" class="lx-btn ince" data-sh-hata>Hatalıları tekrar et (' + hatali.length + ')</button>' : '') +
    '<button type="button" class="lx-btn ince" data-sh-rast>Rastgele olay</button></div>' +
    (ST.gun ? '<p class="sh-rek">En iyi nöbet: <b>' + ST.en + '</b> puan · ' + ST.gun + ' nöbet</p>' : '') +
    '<div class="lx-gs-no sh-no">' + L.GOREV.map(function (x, i) { return '<button type="button" data-o="' + x.id + '"' + (x.id === O.id ? ' aria-current="true"' : '') + ' class="' + (K.gorev[x.id] === 1 ? 'ok' : K.gorev[x.id] === 0 ? 'hata' : '') + '" aria-label="Olay ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div></nav>' +
    '<section class="sh-a">' +
    (NB ? '<div class="sh-nb"><b>Nöbet günü</b><span>Dosya <em>' + (NB.i + 1) + ' / ' + NB.l.length + '</em></span><span>Puan <em class="sh-nbp">' + NB.puan + '</em></span><span>Seri <em>' + NB.seri + '</em></span><span>Süre <em class="sh-sure">0:00</em></span><button type="button" class="lx-btn ince" data-sh-nbbitir>Nöbeti bitir</button></div>' : '') +
    '<div class="sh-olay"><span class="k">dosya ' + no + ' · olay</span><p>' + X(O.olay) + '</p><div class="sh-muhur" hidden></div></div>' +
    '<ol class="sh-adim">' + ADIM.map(function (a, i) { return '<li data-ad="' + i + '"' + (i === 3 && !Y ? ' class="yok"' : '') + '><i>' + (i + 1) + '</i><span>' + a + '</span><b></b></li>'; }).join('') + '</ol>' +
    '<div class="sh-sahne"><button type="button" class="sh-atla" hidden>Atla ›</button></div>' +
    '<p class="sh-soru" aria-live="polite"></p><div class="sh-sec" role="group" aria-label="Seçenekler"></div>' +
    '<div class="sh-gk" aria-live="polite"></div><div class="sh-son"></div></section></div>';
  var S = $('.sh-sahne', g), SQ = $('.sh-soru', g), SEC = $('.sh-sec', g), GK = $('.sh-gk', g), SON = $('.sh-son', g), OK = $('.sh-olay', g), ATLA = $('.sh-atla', g);
  var cur = $('[aria-current]', g); if (cur && cur.scrollIntoView) try { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
  if (NB) { var sx = $('.sh-sure', g); SAAT = setInterval(function () { if (!canli()) { clearInterval(SAAT); return; } var s = Math.floor((Date.now() - NB.t0) / 1000); sx.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 1000); }

  var adimYaz = function () { $$('.sh-adim li', g).forEach(function (li, i) { li.classList.toggle('ok', i < yol.length); li.classList.toggle('aktif', i === yol.length); var b = $('b', li); b.textContent = i < yol.length ? (i < 3 ? dugumAd(i, yol[i], yol) : yol[3]) : ''; }); };
  var gk = function (tur, bas, metin, madde) {
    var d = D.createElement('div'); d.className = 'sh-gk-k ' + tur;
    d.innerHTML = '<i aria-hidden="true">' + (tur === 'zay' ? '!' : tur === 'bilgi' ? 'i' : '✓') + '</i><div><b>' + X(bas) + '</b><p>' + X(metin) + '</p>' + maddeBtn(madde) + '</div>';
    GK.appendChild(d); if (GK.children.length > 4) GK.removeChild(GK.firstChild);
  };
  /* sinematik adımlar Atla ile hemen biter */
  var sinema = null;
  var sinemaBas = function (fn) { sinema = fn; if (!G.RM && !NB) ATLA.hidden = false; };
  var sinemaBit = function () { ATLA.hidden = true; var f = sinema; sinema = null; if (f) f(); };
  ATLA.onclick = function () { sinemaBit(); };

  var sahneKur = function (dz) {
    var st = D.createElement('div'); st.className = 'sh-st gir sz' + dz;
    var ids = dz < 3 ? secenek(dz, yol) : [];
    if (dz === 0) {
      st.innerHTML = '<div class="sh-kay"><div class="sh-ic0">' + sehirSvg() + ids.map(function (id) { var b = BINA[id]; return '<button type="button" class="sh-bb" data-n="' + id + '" style="left:' + (b.x / 16) + '%;width:' + (b.w / 16) + '%;--r:' + b.renk + '"><span><b>' + X(b.ad) + '</b><small>' + X(b.alt) + '</small></span></button>'; }).join('') + '</div></div>';
    } else if (dz < 3) {
      var bn = BINA[yol[0]];
      st.style.setProperty('--r', bn.renk);
      st.innerHTML = '<div class="sh-ic ' + (dz === 1 ? 'lobi' : 'koridor') + '"><div class="sh-tab">' + X(dz === 1 ? bn.ad + ' · giriş holü' : dugumAd(1, yol[1], yol) + ' · koridor') + '</div>' +
        dekorSvg(dz) + (dz === 1 ? danismaSvg() : '') +
        '<div class="sh-kapilar n' + Math.min(ids.length, 9) + '">' + ids.map(function (id) { return '<button type="button" class="sh-kp" data-n="' + id + '"><span class="sh-kp-l">' + X(dugumAd(dz, id, yol)) + '</span>' + kapiSvg(bn.renk, yol[0] === 'idari') + '</button>'; }).join('') + '</div>' +
        '<div class="sh-ikw">' + kuryeHtml() + '</div></div>';
    } else {
      st.innerHTML = '<div class="sh-ic harita-k">' + haritaSvg(Y) + '<div class="sh-ikw yetki">' + kuryeHtml() + '</div></div>';
    }
    var eski = $('.sh-st', S);
    var koy = function () { if (eski) eski.remove(); S.classList.toggle('ic', dz > 0); S.appendChild(st); setTimeout(function () { st.classList.remove('gir'); }, 30); if (dz === 0) kayKurye(KURYE0, false); };
    if (eski && !G.RM) { eski.classList.add('cik'); setTimeout(function () { if (canli()) koy(); }, 380 * (hiz() || 1)); } else koy();
    if (dz < 3) {
      SQ.textContent = ['Dosya hangi binaya gitmeli? (yargı kolu)', 'Binanın hangi kanadına? (bölüm)', 'Hangi kapıdan girmeli? (görevli mahkeme)'][dz];
      SEC.innerHTML = ids.map(function (id) { return '<button type="button" class="lx-btn sec" data-n="' + id + '">' + X(dugumAd(dz, id, yol)) + '</button>'; }).join('');
    } else if (Y.tur === 'ankara') {
      SQ.textContent = 'Yetki: hangi şehrin mahkemesi?';
      SEC.innerHTML = '<button type="button" class="lx-btn pri" data-sh-ank>Ankara · tek mahkeme, devam →</button>';
    } else {
      SQ.innerHTML = '<span class="k">yetki · hangi yer mahkemesi?</span> ' + X(Y.s);
      SEC.innerHTML = G.karistir(Y.o).map(function (o) { return '<button type="button" class="lx-btn sec" data-y="' + o[1] + '">' + X(o[0]) + '</button>'; }).join('');
    }
    kilit = false; adimYaz();
  };

  /* ---- kurye hareketleri ---- */
  var kuryeX = KURYE0;
  var kayKurye = function (x, kaydir) {
    var k = $('.sh-kurye', S); if (!k) return 0;
    var ms = Math.min(1600, Math.abs(x - kuryeX) / .32) * (hiz() || 0);
    $('.sh-ky', k).classList.toggle('ters', x < kuryeX);
    k.style.transitionDuration = ms + 'ms'; k.classList.toggle('yuruyor', ms > 0); k.style.transform = 'translateX(' + x + 'px)';
    kuryeX = x;
    var kay = $('.sh-kay', S); if (kay && kaydir !== false && kay.scrollWidth > kay.clientWidth) { var hedef = x / 1600 * kay.scrollWidth - kay.clientWidth / 2; try { kay.scrollTo({ left: hedef, behavior: G.RM ? 'auto' : 'smooth' }); } catch (e) { kay.scrollLeft = hedef; } }
    setTimeout(function () { if (k) k.classList.remove('yuruyor'); }, ms);
    return ms;
  };
  var icKurye = function (hedef, yan) {
    var w = $('.sh-ikw', S); if (!w) return 0; var ic = $('.sh-ic', S);
    var r = hedef.getBoundingClientRect(), a = ic.getBoundingClientRect();
    var x = (r.left + r.width / 2 - (yan ? r.width * .85 : 0) - a.left) / a.width * 100, eskiX = parseFloat(w.style.left) || 6;
    var ms = Math.min(1300, Math.abs(x - eskiX) * 22) * (hiz() || 0);
    $('.sh-ky', w).classList.toggle('ters', x < eskiX);
    w.style.transitionDuration = ms + 'ms'; w.classList.toggle('yuruyor', ms > 0); w.style.left = x + '%';
    setTimeout(function () { w.classList.remove('yuruyor'); }, ms);
    return ms;
  };
  var ifade = function (ad) { $$('.sh-ky', S).forEach(function (k) { if (G.ifadeYap) G.ifadeYap(k, ad); }); };
  var damga = function (el, metin) {
    if (!el) return; var d = D.createElement('span'); d.className = 'sh-damga'; d.textContent = metin; el.appendChild(d);
    setTimeout(function () { d.remove(); }, 1900);
  };
  var ucur = function (kaynak, hedef, bitince) {
    if (!hiz() || !kaynak || !hedef || !kaynak.animate) { bitince(); return; }
    var a = kaynak.getBoundingClientRect(), b = hedef.getBoundingClientRect();
    var el = D.createElement('div'); el.className = 'sh-ucan'; el.setAttribute('aria-hidden', 'true');
    el.style.left = (a.left + a.width / 2 - 20) + 'px'; el.style.top = (a.top + a.height / 2 - 14) + 'px'; D.body.appendChild(el);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * .45 - (a.top + a.height / 2);
    var an = el.animate([{ transform: 'translate(0,0) rotate(0) scale(1)' }, { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 110) + 'px) rotate(-16deg) scale(1.2)', offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(8deg) scale(.4)', opacity: .2 }], { duration: 850 * hiz(), easing: 'cubic-bezier(.4,.1,.3,1)' });
    an.onfinish = function () { el.remove(); bitince(); };
  };

  /* ---- yanlış ---- */
  var yanlis = function (dz, n) {
    hata++; if (NB) NB.seri = 0;
    $$('[data-n="' + n + '"]', g).forEach(function (b) { b.classList.add('zay'); b.disabled = true; });
    ifade('uzgun');
    if (dz === 0) {
      var b = BINA[n], gb = $('[data-gb="' + n + '"]', S), bb = $('.sh-bb[data-n="' + n + '"]', S);
      kilit = true; var ms = kayKurye(b.kapi - 30);
      bek(ms + 60, function () { if (gb) { gb.classList.remove('sars'); void gb.getBoundingClientRect(); gb.classList.add('sars'); } damga(bb, 'GÖREVSİZLİK'); var k = $('.sh-kurye', S); if (k) { k.classList.add('geri'); setTimeout(function () { k.classList.remove('geri'); }, 700); } kilit = false; bek(900, function () { ifade('normal'); }); });
    } else {
      var kp = $('.sh-kp[data-n="' + n + '"]', S);
      if (kp) { kp.classList.remove('sars'); void kp.offsetWidth; kp.classList.add('sars'); damga(kp, 'GÖREVSİZLİK'); icKurye(kp); }
      bek(900, function () { ifade('normal'); });
    }
    var ip = dz === 2 ? IPUCU.mahkeme : (IPUCU[O.yol[dz]] || IPUCU.mahkeme);
    gk('zay', 'Görevsizlik kararı: ' + dugumAd(dz, n, yol), ip);
    if (G.toast && !NB) G.toast('Görevsizlik! Dosya geri döndü.');
  };
  /* ---- doğru ---- */
  var dogru = function (dz, n) {
    kilit = true;
    $$('[data-n]', SEC).forEach(function (b) { b.disabled = true; if (b.getAttribute('data-n') === n) b.classList.add('iyi'); });
    ifade('mutlu');
    if (dz === 0) {
      var b = BINA[n], gb = $('[data-gb="' + n + '"]', S), ic0 = $('.sh-ic0', S);
      gk('iyi', 'Doğru bina: ' + b.ad, IPUCU[n]);
      $$('.sh-bb', S).forEach(function (x) { x.classList.toggle('sec', x.getAttribute('data-n') === n); });
      var ms = kayKurye(b.kapi);
      var git = function () { yol.push(n); sahneKur(1); };
      sinemaBas(git);
      bek(ms + 80, function () {
        if (!sinema) return; if (gb) gb.classList.add('acik');
        if (ic0) { ic0.style.transformOrigin = (b.kapi / 16) + '% 70%'; ic0.classList.add('zoom'); }
        bek(900, function () { if (sinema) sinemaBit(); });
      });
      return;
    }
    var kp = $('.sh-kp[data-n="' + n + '"]', S);
    if (dz === 1) {
      gk('iyi', 'Doğru bölüm: ' + dugumAd(1, n, yol), IPUCU[n] || '');
      var ms1 = kp ? icKurye(kp) : 0; sinemaBas(function () { yol.push(n); sahneKur(2); });
      bek(ms1 + 60, function () { if (kp) kp.classList.add('acik'); bek(650, function () { if (sinema) sinemaBit(); }); });
      return;
    }
    var ms2 = kp ? icKurye(kp, true) : 0;
    bek(ms2 + 60, function () {
      if (kp) { kp.classList.add('acik'); kp.insertAdjacentHTML('beforeend', memurSvg() + '<span class="sh-balon">Dosya teslim alındı</span>'); }
      bek(450, function () {
        ucur($('.sh-ikw', S) || $('.sh-olay p', g), kp || S, function () {
          if (!canli()) return;
          yol.push(n); adimYaz();
          gk('iyi', L.MAHKEME[O.yol[2]] + ' görevli', O.t, O.madde);
          var M = $('.sh-muhur', OK); M.hidden = false; M.className = 'sh-muhur ' + (hata ? 'orta' : 'iyi'); M.innerHTML = '<b>GÖREVLİ</b><span>' + X(L.MAHKEME[O.yol[2]]) + '</span>';
          if (Y) bek(700, function () { sahneKur(3); }); else bitir();
        });
      });
    });
  };
  /* ---- yetki ---- */
  var yetkiCevap = function (t) {
    $$('[data-y]', SEC).forEach(function (b) { b.disabled = true; });
    var ok = t.getAttribute('data-y') === '1'; if (!ok) { hata++; if (NB) NB.seri = 0; }
    t.classList.add(ok ? 'iyi' : 'zay'); if (!ok) { var d = $('[data-y="1"]', SEC); if (d) d.classList.add('iyi'); }
    var dogruMetin = Y.o.filter(function (x) { return x[1]; })[0][0];
    $$('.sh-pin', S).forEach(function (p) { p.classList.add('acik'); });
    ifade(ok ? 'mutlu' : 'uzgun');
    gk(ok ? 'iyi' : 'zay', (ok ? 'Doğru yer: ' : 'Yetkili yer: ') + dogruMetin, Y.g || dogruMetin, Y.madde);
    yol.push((Y.dogru && Y.dogru[0]) || 'yetki'); adimYaz();
    bitir();
  };
  var bitir = function () {
    SQ.textContent = ''; SEC.innerHTML = ''; kilit = true;
    var sn = Math.round((Date.now() - t0) / 1000);
    if (K.gorev[O.id] !== 1) K.gorev[O.id] = hata === 0 ? 1 : 0; G.kaydet(); if (G.basarimBak) G.basarimBak(); if (G.ustCiz) G.ustCiz();
    var nb = $('[data-o="' + O.id + '"]', g); if (nb) nb.className = K.gorev[O.id] === 1 ? 'ok' : 'hata';
    var ozet = '<div class="sh-ozet ' + (hata ? 'orta' : 'iyi') + '"><b>' + (hata ? hata + ' hata ile tamamlandı' : 'Tek seferde, hatasız!') + '</b><span>' + sn + ' sn</span></div>';
    if (NB) {
      var p = hata === 0 ? 100 : hata === 1 ? 50 : 20; if (!hata) { NB.seri++; NB.maxSeri = Math.max(NB.maxSeri, NB.seri); p += (NB.seri - 1) * 20; } p += Math.max(0, 60 - sn);
      NB.puan += p; NB.kayit.push({ id: O.id, hata: hata, sn: sn, p: p });
      var pe = $('.sh-nbp', g); if (pe) pe.textContent = NB.puan;
      ozet = ozet.replace('</span></div>', '</span><em>+' + p + ' puan</em></div>');
      SON.innerHTML = ozet + '<div class="lx-row">' + (NB.i + 1 < NB.l.length ? '<button type="button" class="lx-btn pri" data-sh-nbsira>Sıradaki dosya →</button>' : '<button type="button" class="lx-btn pri" data-sh-nbbitir>Nöbeti bitir · rapor</button>') + '</div>';
      var bb = $('.lx-btn.pri', SON); if (bb) bb.focus();
      return;
    }
    var son = L.GOREV.slice(L.GOREV.indexOf(O) + 1).concat(L.GOREV.slice(0, L.GOREV.indexOf(O))).filter(function (x) { return K.gorev[x.id] !== 1; })[0];
    SON.innerHTML = ozet + '<div class="lx-row">' + (son ? '<button type="button" class="lx-btn pri" data-o="' + son.id + '">Sıradaki dosya →</button>' : '<button type="button" class="lx-btn pri" data-kapat-sim>Bütün dosyalar tamam · bitir</button>') + '<button type="button" class="lx-btn" data-o="' + O.id + '">Bu olayı tekrar oyna</button></div>';
    var k = $('[data-kapat-sim]', SON); if (k) k.onclick = G.simKapat;
  };

  /* ---- nöbet raporu ---- */
  var rapor = function () {
    if (SAAT) { clearInterval(SAAT); SAAT = null; }
    var R2 = NB; NB = null; if (!R2 || !R2.kayit.length) { G.gorevHaritasi(O.id); return; }
    var dg = R2.kayit.filter(function (k) { return !k.hata; }).length, sure = Math.round((Date.now() - R2.t0) / 1000);
    var rekor = R2.puan > (ST.en || 0); ST.en = Math.max(ST.en || 0, R2.puan); ST.gun = (ST.gun || 0) + 1; ST.son = R2.puan; G.ls.set('sehir', ST);
    var A = $('.sh-a', g); var nbb = $('.sh-nb', g); if (nbb) nbb.remove();
    A.innerHTML = '<div class="sh-rapor"><span class="k">nöbet günü raporu</span><h3>' + R2.puan + ' puan' + (rekor ? ' <i>yeni rekor!</i>' : '') + '</h3>' +
      '<div class="sh-rp-s"><div><b>' + dg + ' / ' + R2.kayit.length + '</b><span>hatasız dosya</span></div><div><b>' + Math.floor(sure / 60) + ':' + ('0' + sure % 60).slice(-2) + '</b><span>toplam süre</span></div><div><b>' + R2.maxSeri + '</b><span>en uzun seri</span></div><div><b>' + Math.round(sure / R2.kayit.length) + ' sn</b><span>dosya başına</span></div></div>' +
      '<ol class="sh-rp-l">' + R2.kayit.map(function (k) { var o = L.GOREV.filter(function (x) { return x.id === k.id; })[0]; return '<li class="' + (k.hata ? 'zay' : 'iyi') + '"><i>' + (k.hata ? '!' : '✓') + '</i><span>' + X(o.olay) + '<small>' + X(L.MAHKEME[o.yol[2]]) + ' · ' + X(o.madde || '') + '</small></span><em>+' + k.p + '</em>' + (k.hata ? '<button type="button" class="lx-btn ince" data-o="' + k.id + '">Tekrar çalış</button>' : '') + '</li>'; }).join('') + '</ol>' +
      '<p class="lx-not">Hatalı dosyalar soldaki listede kırmızı görünür; "Hatalıları tekrar et" ile yeniden çalışabilirsin.</p>' +
      '<div class="lx-row"><button type="button" class="lx-btn pri" data-sh-nobet>Yeni nöbet</button><button type="button" class="lx-btn" data-o="' + O.id + '">Serbest oyuna dön</button></div></div>';
  };
  var nobetBas = function (havuz) {
    var a = G.karistir(havuz.length ? havuz : L.GOREV), b = G.karistir(L.GOREV.filter(function (x) { return K.gorev[x.id] !== 1; }));
    var l = []; a.concat(b, G.karistir(L.GOREV)).forEach(function (x) { if (l.length < 10 && l.indexOf(x.id) < 0) l.push(x.id); });
    NB = { l: l, i: 0, puan: 0, seri: 0, maxSeri: 0, kayit: [], t0: Date.now() };
    G.gorevHaritasi(l[0], true);
  };

  g.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t || !g.contains(t) || t.hasAttribute('data-d3m')) return;
    if (t.hasAttribute('data-sh-nobet')) { nobetBas(L.GOREV.filter(function (x) { return K.gorev[x.id] !== 1; })); return; }
    if (t.hasAttribute('data-sh-hata')) { nobetBas(L.GOREV.filter(function (x) { return K.gorev[x.id] === 0; })); return; }
    if (t.hasAttribute('data-sh-rast')) { var y = L.GOREV.filter(function (x) { return K.gorev[x.id] !== 1 && x.id !== O.id; }); var a = y.length ? y : L.GOREV; G.gorevHaritasi(a[Math.floor(Math.random() * a.length)].id); return; }
    if (t.hasAttribute('data-sh-nbsira')) { NB.i++; G.gorevHaritasi(NB.l[NB.i], true); return; }
    if (t.hasAttribute('data-sh-nbbitir')) { rapor(); return; }
    if (t.hasAttribute('data-o')) { G.gorevHaritasi(t.getAttribute('data-o')); return; }
    if (t.hasAttribute('data-sh-ank')) {
      t.disabled = true; $$('.sh-pin', S).forEach(function (p) { p.classList.add('acik'); });
      gk('bilgi', Y.ad + ' tektir: Ankara', 'Bu mahkemenin ülkede tek dairesi vardır; yer bakımından seçim yapılmaz.' + (Y.g ? ' ' + Y.g : ''), Y.madde);
      yol.push('Ankara'); adimYaz(); bitir(); return;
    }
    if (t.hasAttribute('data-y')) { yetkiCevap(t); return; }
    if (!t.hasAttribute('data-n') || kilit || yol.length >= 3) return;
    var dz = yol.length, n = t.getAttribute('data-n');
    if (n !== O.yol[dz]) yanlis(dz, n); else dogru(dz, n);
  });
  sahneKur(0);
};
G.sehirIc = { yetkiAl: yetkiAl, KUR: KUR, SEHIR: SEHIR };
})();
