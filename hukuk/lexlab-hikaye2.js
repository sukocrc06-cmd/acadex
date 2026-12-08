/* ===================== LexLab EK 4 (07.12.2026): HİKÂYE DERSLERİ 2 · yaşayan sınıf, mekân ve kamera, tek fikirlik sahneler =====================
   index.html MOTOR 10 (G.hikaye) ve lexlab-ek3.js kancalarını kullanır; çekirdeğe dokunmaz.
   · Tahta sahneleri tek fikirlik kısa sahnelere bölünür ve içeriğe göre biçim alır:
       sinif (hoca tahtaya yazar, anahtar kavramın altını çizer) · soru (öğrenci el kaldırıp sorar, hoca cevaplar)
       kitap (kanun kitabından madde kartı çıkar) · sure (kum saati, süre büyük yazılır) · mekan (konunun mekânında anlatıcı, kamera hareketi)
   · Her 5 anlatım sahnesinde bir mini görev (doğru/yanlış ya da boşluğa kavram seç).
   · "Sence?" sahnesi karar kartına dönüşür (olay → karar → duruşmada sonuç). Ders sonunda "Sınavda dikkat" (tuzak, sık hata, ipucu).
   · Oynatıcı: hız (0,75–1,5x), sahneyi baştan oynat, sahne listesi, yazı boyutu, tam ekran, klavye kısayolları.
   · Katalog: kaldığın yerden devam, konu ilerleme çubukları, filtre; koyu tema okunabilirlik düzeltmesi.
   Hareket azaltma tercihinde (G.RM / ek-az) animasyonlar kapanır, metin anında görünür. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.hikayeCiz || !G.hikayeIc) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X;
var HI = function () { return G.hikayeIc; };
var RM = function () { return !!(G.RM || D.body.classList.contains('ek-az')); };
var KH = function () { return K.hikaye || (K.hikaye = G.ls.get('hikaye', { izl: {}, puan: {} })); };
var AYAR = G.ls.get('hy2', { hiz: 1, yazi: 1 });
var ayarKaydet = function () { G.ls.set('hy2', AYAR); };
var hiz = function () { return AYAR.hiz || 1; };
var kisalt = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
var esc = function (s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
var tohum = function (s) { var h = 7; String(s).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); return h; };

/* ---------------- içerik çözümleme ---------------- */
var MADDE_RE = /(?:^|[\s(;,])((?:TMK|TBK|TCK|CMK|HMK|İİK|TTK|AY|İK|İYUK|VUK|GVK|KVK|KDVK|ÖTVK|Av\.K\.|MÖHUK|AİHS|BMŞ|VAHS|UADS)\s?\d+(?:\/\d+)?(?:-[a-zç])?)/;
var SAYI = '(?:\\d+|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|on beş|yirmi|otuz|kırk beş|altmış|doksan)';
var SURE_RE = new RegExp('(?:^|[\\s(])((' + SAYI + ')\\s(?:iş günü|gün|hafta|ay|yıl))(?![a-zçğıöşü])', 'i');
var SAYILAR = ['bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on beş', 'yirmi', 'otuz', 'altmış'];
var terimBul = function (c, kv) {
  var lc = c.toLocaleLowerCase('tr');
  for (var i = 0; i < (kv || []).length; i++) { var t = String(kv[i][0] || ''); if (t.length >= 3 && lc.indexOf(t.toLocaleLowerCase('tr')) >= 0) return t; }
  return null;
};
var gruplar = function (metin) {
  var H = HI(), a = H.cumleler(metin), g = [], cur = [], n = 0;
  a.forEach(function (c) { c = c.trim(); if (!c) return; if (cur.length && (cur.length >= 2 || n + c.length > 190)) { g.push(cur); cur = []; n = 0; } cur.push(c); n += c.length; });
  if (cur.length) g.push(cur); return g;
};
/* öğrencinin sorusu: cümlenin içeriğine göre */
var SORU_GENEL = ['Hocam, burada kilit nokta ne?', 'Bunu sınavda nasıl hatırlarız hocam?', 'Pratikte bu ne anlama geliyor?', 'Peki bunun mantığı ne hocam?'];
var ogrSoru = function (c, terim, sorulan, i) {
  if (terim && !sorulan[terim]) { sorulan[terim] = 1; return 'Hocam, “' + terim + '” tam olarak ne demek?'; }
  if (SURE_RE.test(c)) return 'Bunun bir süresi var mı hocam?';
  if (/(ancak|istisna|dışında|hariç|saklıdır)/i.test(c)) return 'Bunun bir istisnası var mı?';
  if (/(hâlinde|durumunda|olursa| ise\b)/i.test(c)) return 'Peki hocam, bu durumda ne olur?';
  if (/(sorumlu|tazmin)/i.test(c)) return 'Peki kim, neden sorumlu oluyor?';
  if (/(dava|mahkeme)/i.test(c)) return 'Hangi davayı, nerede açıyoruz hocam?';
  return SORU_GENEL[i % SORU_GENEL.length];
};
var HOCA_GIRIS = ['Güzel soru. ', 'Şöyle düşün: ', 'Kısaca: ', 'Dikkat et: '];

/* ---------------- sahne listesi dönüşümü ---------------- */
var eskiEk = G.hikayeSahneEk;
G.hikayeSahneEk = function (S, d, k) {
  S = (eskiEk ? eskiEk(S, d, k) : S) || S;
  var kv = k.kv || [], sorulan = {}, out = [], anl = 0, mg = 0, modSira = 0, MODLAR = ['sinif', 'soru', 'sinif', 'mekan', 'soru'];
  var mgEkle = function (c) {
    if (mg >= 3) return;
    var m = c.match(SURE_RE), terim = terimBul(c, kv), digerTerim = kv.filter(function (q) { return q[0] !== terim && String(q[0]).length < 40; });
    if (m) { mg++; out.push({ t: 'h2mg', ad: 'Mini görev', tur: 'dy', c: c, m: m[2], gr: m[1] }); }
    else if (terim && digerTerim.length >= 2) { mg++; out.push({ t: 'h2mg', ad: 'Mini görev', tur: 'sec', c: c, terim: terim, sec: [terim].concat(digerTerim.slice(0, 2).map(function (q) { return q[0]; })) }); }
  };
  var tahtaSonuSayac = 0, sonKitap = -9;
  S.forEach(function (s) {
    if (s.t === 'tahta') {
      var metin = s.c.join(' ');
      gruplar(metin).forEach(function (g) {
        var c = g.join(' '), mm = c.match(MADDE_RE), sm = c.match(SURE_RE), terim = terimBul(c, kv), mod;
        if (mm && anl - sonKitap >= 3) { mod = 'kitap'; sonKitap = anl; } else if (sm && !s.sureVar) { mod = 'sure'; s.sureVar = 1; } else { mod = MODLAR[modSira % MODLAR.length]; modSira++; }
        if (mod === 'mekan' && !(k.c && k.c.length >= 2)) mod = 'sinif';
        var sc = { t: 'h2', ad: mod === 'soru' ? 'Soru-cevap · ' + kisalt(c, 26) : mod === 'kitap' ? 'Kanun kitabı · ' + mm[1] : mod === 'sure' ? 'Süre · ' + sm[1] : mod === 'mekan' ? 'Sahne · ' + kisalt(c, 28) : kisalt(c, 36), mod: mod, c: c, terim: terim, madde: mm ? mm[1] : null, sure: sm ? sm[1] : null, baslik: s.b || null };
        if (mod === 'soru') { sc.soru = ogrSoru(c, terim, sorulan, anl); sc.giris = HOCA_GIRIS[anl % HOCA_GIRIS.length]; }
        out.push(sc); anl++; tahtaSonuSayac++;
        if (tahtaSonuSayac >= 5) { tahtaSonuSayac = 0; mgEkle(c); }
      });
      return;
    }
    if (s.t === 'tahmin') { out.push({ t: 'h2karar', ad: 'Karar senin' }); return; }
    if (s.t === 'soru' && !out.some(function (x) { return x.t === 'h2dikkat'; }) && ((k.tuzak && k.tuzak.length) || (k.ipucu && k.ipucu.length))) out.push({ t: 'h2dikkat', ad: 'Sınavda dikkat' });
    if (s.t === 'ozet' && !out.some(function (x) { return x.t === 'h2dikkat'; }) && ((k.tuzak && k.tuzak.length) || (k.ipucu && k.ipucu.length))) out.push({ t: 'h2dikkat', ad: 'Sınavda dikkat' });
    out.push(s);
  });
  /* süre çizelgesi: konuda en az iki farklı süre geçiyorsa (ek3 zaman çizelgesi yoksa) */
  if (!(k.zc && k.zc.length)) {
    var sureler = sureTopla(k);
    if (sureler.length >= 2) { var ik = -1; out.forEach(function (x, j) { if (ik < 0 && /^(kavram|sema|madde)$/.test(x.t)) ik = j; }); var tsc = { t: 'h2takvim', ad: 'Süre çizelgesi', c: sureler }; if (ik >= 0) out.splice(ik, 0, tsc); else out.push(tsc); }
  }
  /* ilişki şeması: olay karakterleri ve IRAC varsa, duruşma ya da çözümden sonra */
  if (k.c && k.c.length >= 2 && k.irac) { var id2 = -1; out.forEach(function (x, j) { if (/^(durusma|cozum)$/.test(x.t)) id2 = j; }); var isc = { t: 'h2iliski', ad: 'İlişki şeması' }; if (id2 >= 0) out.splice(id2 + 1, 0, isc); else { var io = -1; out.forEach(function (x, j) { if (x.t === 'ozet') io = j; }); out.splice(io >= 0 ? io : out.length, 0, isc); } }
  return out;
};
/* konudaki süreleri gün karşılığıyla topla */
var SAYI_DEG = { bir: 1, iki: 2, 'üç': 3, 'dört': 4, 'beş': 5, 'altı': 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, 'on beş': 15, yirmi: 20, otuz: 30, 'kırk beş': 45, 'altmış': 60, doksan: 90 };
var BIRIM = { 'gün': 1, 'iş günü': 1.4, hafta: 7, ay: 30, 'yıl': 365 };
var sureTopla = function (k) {
  var H = HI(), metin = [k.a || ''].concat((k.alt || []).map(function (x) { return x[1]; })).join(' '), gor = {}, out = [];
  var re = new RegExp('(?:^|[\\s(])((' + SAYI + ')\\s(iş günü|gün|hafta|ay|yıl))(?![a-zçğıöşü])', 'gi');
  H.cumleler(metin).forEach(function (c) {
    var m; re.lastIndex = 0;
    while ((m = re.exec(c)) && out.length < 6) {
      var sayi = String(m[2]).toLocaleLowerCase('tr'), n = /^\d+$/.test(sayi) ? +sayi : SAYI_DEG[sayi], br = String(m[3]).toLocaleLowerCase('tr'), gun = n * (BIRIM[br] || 1);
      if (!n || gor[m[1].toLocaleLowerCase('tr')]) continue; gor[m[1].toLocaleLowerCase('tr')] = 1;
      var once = c.slice(0, m.index + 1).trim().split(/\s+/).slice(-5).join(' '), sonra = c.slice(m.index + m[0].length).trim().split(/\s+/).slice(0, 4).join(' ');
      out.push({ ifade: m[1], gun: gun, etiket: kisalt((once + ' ' + m[1] + ' ' + sonra).replace(/^[,;:.\s]+/, ''), 90) });
    }
  });
  return out.sort(function (a, b) { return a.gun - b.gun; });
};

/* ---------------- çizim yardımcıları ---------------- */
var hocaGor = function (d) { var H = HI(), id = String(d.id), h = 0; id.split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return H.HOCALAR[h % H.HOCALAR.length]; };
var OGR = [
  { ad: 'Elif', cins: 'K', ten: '#F2C7A1', sac: '#5A3A22', sacTip: 'topuz', kiyafet: '#7A5BA8' },
  { ad: 'Can', cins: 'E', ten: '#D49A6A', sac: '#1A1A1A', kiyafet: '#2E5E4A', gozluk: true },
  { ad: 'Zeynep', cins: 'K', ten: '#E8B48A', sac: '#1A1A1A', kiyafet: '#B06A3A' },
  { ad: 'Mert', cins: 'E', ten: '#F2C7A1', sac: '#8A5A2B', kiyafet: '#3E5C88' },
  { ad: 'Ayşe', cins: 'K', ten: '#B97E52', sac: '#2B1D14', sacTip: 'topuz', kiyafet: '#7A3E3E' }
];
var OGR_YER = [[760, 332, .44], [880, 332, .44], [712, 470, .5], [830, 470, .5], [948, 470, .5]];
var sinifSVG = function (d, soran) {
  var H = HI(), h = hocaGor(d), s = '<svg class="h2-svg lxk" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  s += '<defs><linearGradient id="h2dv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEE5D2"/><stop offset="1" stop-color="#DCCDB1"/></linearGradient><linearGradient id="h2th" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F5A46"/><stop offset="1" stop-color="#1D3B2D"/></linearGradient><radialGradient id="h2isik" cx=".3" cy=".2" r=".8"><stop offset="0" stop-color="#FFF6DA" stop-opacity=".55"/><stop offset="1" stop-color="#FFF6DA" stop-opacity="0"/></radialGradient></defs>';
  s += '<rect width="1000" height="520" fill="url(#h2dv)"/><rect y="370" width="1000" height="150" fill="#B79A74"/><path d="M0 370 H1000" stroke="#8E7254" stroke-width="3"/>';
  for (var i = 0; i < 10; i++) s += '<path d="M' + (i * 120 - 40) + ' 370 L' + (i * 150 - 200) + ' 520" stroke="#8E7254" stroke-width="1" opacity=".3"/>';
  /* pencere ışığı ve raf */
  s += '<rect x="660" y="40" width="120" height="150" rx="6" fill="#CFE3EE" stroke="#8E7254" stroke-width="6"/><path d="M720 40 V190 M660 115 H780" stroke="#8E7254" stroke-width="4"/><rect x="800" y="70" width="170" height="10" fill="#8A6340"/>' +
    [0, 1, 2, 3, 4, 5, 6].map(function (j) { var c = ['#7A1F2B', '#2F5A46', '#3E3A7A', '#C99A2E', '#8A5A2B', '#2F6FA8', '#5D6B4E'][j]; return '<rect x="' + (808 + j * 22) + '" y="' + (30 + (j % 3) * 4) + '" width="18" height="' + (40 - (j % 3) * 4) + '" rx="2" fill="' + c + '"/>'; }).join('');
  s += '<rect width="1000" height="520" fill="url(#h2isik)"/>';
  /* tahta */
  s += '<rect x="34" y="30" width="572" height="290" rx="8" fill="#6B4A32"/><rect x="46" y="40" width="548" height="268" rx="4" fill="url(#h2th)"/><path d="M60 64 q90 -12 180 6 M420 290 q70 -8 160 4" stroke="#fff" stroke-width="10" opacity=".045" fill="none"/>';
  s += '<rect x="70" y="310" width="500" height="8" rx="3" fill="#8A6A4A"/><rect x="110" y="305" width="24" height="6" rx="2" fill="#fff"/><rect x="142" y="305" width="16" height="6" rx="2" fill="#FFE7A0"/><rect x="480" y="303" width="40" height="9" rx="2" fill="#C9A06A"/>';
  /* hoca */
  s += '<g class="h2-hoca yuruyor">' + H.KISI(Object.assign({ x: 0, y: 0, olcek: .64, kollar: true, kol: 'isaret', flip: true, ifade: 'rahat' }, h)) + '</g>';
  /* öğrenciler ve sıralar */
  OGR_YER.forEach(function (p, j) {
    var o = OGR[j];
    s += '<g class="h2-ogr' + (j === soran ? ' soran' : '') + '" data-o="' + j + '" style="--i:' + j + '">' + H.KISI(Object.assign({ x: p[0], y: p[1], olcek: p[2], poz: 'otur', flip: true, kollar: true, kol: j === soran ? 'kaldir' : 'normal', ifade: j === soran ? 'saskin' : 'normal' }, o)) + '</g>';
    s += '<rect x="' + (p[0] - 92 * p[2] / .5) + '" y="' + (p[1] - 70 * p[2] / .5) + '" width="' + (78 * p[2] / .5) + '" height="' + (12 * p[2] / .5) + '" rx="3" fill="#8A6340"/><rect x="' + (p[0] - 86 * p[2] / .5) + '" y="' + (p[1] - 58 * p[2] / .5) + '" width="' + (8 * p[2] / .5) + '" height="' + (58 * p[2] / .5) + '" fill="#6E4A34"/>';
  });
  return s + '</svg>';
};
/* tahta metni: kavramın altı çizilir, süre ve madde daire içine alınır */
var tahtaMetin = function (c, sc) {
  var t = X(c);
  if (sc.terim) t = t.replace(new RegExp('(' + esc(X(sc.terim)) + ')', 'i'), '<span class="h2-alti">$1</span>');
  if (sc.sure) t = t.replace(new RegExp('(' + esc(X(sc.sure)) + ')', 'i'), '<span class="h2-daire">$1</span>');
  if (sc.madde) t = t.replace(new RegExp('(' + esc(X(sc.madde)) + ')'), '<span class="h2-daire m">$1</span>');
  return t;
};
/* tahtada kelime kelime yazım: etiketler korunur */
var kelimeSar = function (html) {
  var n = 0, out = html.split(/(<[^>]+>|\s+)/).map(function (p) { if (!p || /^</.test(p) || /^\s+$/.test(p)) return p; return '<span class="w" style="--w:' + (n++) + '">' + p + '</span>'; }).join('');
  return { h: out, n: n };
};
var alt = function (kim, metin, cls) { return '<div class="h2-alt ' + (cls || '') + '"><b>' + X(kim) + '</b><p class="h2-yz" data-yz="' + X(metin) + '">' + (RM() ? X(metin) : '') + '</p></div>'; };
var CIZ = G.hikayeCiz;

CIZ.h2 = function (d, k, sc) {
  var H = HI(), h = hocaGor(d), kam = sc.mod === 'soru' ? 'kam-ogr' : sc.mod === 'mekan' ? 'kam-mekan' : 'kam-tahta';
  if (sc.mod === 'mekan') {
    var yer = k.y || H.mekan(k, d), kis = (k.c || []).slice(0, 2).map(function (q, i) { return '<g class="h2-gir h2-gir' + i + ' yuruyor"><g class="lx-hy-kisi h2-mk' + i + '" data-k="' + i + '">' + H.KISI(Object.assign({ x: i ? 730 : 270, y: 470, olcek: .86, kollar: true, flip: !!i, ifade: 'normal' }, H.gorunus(q, i))) + '</g></g>'; }).join('');
    return '<div class="h2 h2-mekan"><div class="h2-kapi" aria-hidden="true"><i></i><i></i></div><div class="h2-ekran"><div class="h2-kam ' + kam + '">' + H.sahneSVG(yer, kis) + '<div class="h2-anlatici"><span class="k">' + X(sc.baslik || k.ad) + '</span><p>' + tahtaMetin(sc.c, sc) + '</p></div></div></div>' + alt('Anlatıcı', sc.c) + '</div>';
  }
  var soran = sc.mod === 'soru' ? tohum(sc.c) % OGR.length : -1;
  var tahta = '<div class="h2-tahta">' + (sc.baslik ? '<span class="h2-tb">' + X(kisalt(sc.baslik, 60)) + '</span>' : '') + (function () { var w = kelimeSar(tahtaMetin(sc.c, sc)); return '<p class="h2-tebesir" style="--n:' + w.n + '">' + w.h + '</p>'; })() + '</div>';
  var ek = '';
  if (sc.mod === 'kitap') {
    var mad = (k.m || []).filter(function (m) { var a = Array.isArray(m) ? m[0] : m; return sc.madde && String(a).replace(/\s/g, '').indexOf(sc.madde.replace(/\s/g, '')) === 0; })[0];
    var mt = mad ? (Array.isArray(mad) ? mad[1] : '') : '';
    ek = '<div class="h2-kitap" aria-hidden="true"><svg viewBox="0 0 200 120"><path d="M100 30 C70 14 30 14 10 22 V108 C30 100 70 100 100 116 Z" fill="#F7EFD9" stroke="#7A5034" stroke-width="3"/><path d="M100 30 C130 14 170 14 190 22 V108 C170 100 130 100 100 116 Z" fill="#FBF5E4" stroke="#7A5034" stroke-width="3"/><path d="M24 40 h56 M24 52 h50 M24 64 h56 M120 40 h56 M120 52 h50 M120 64 h56" stroke="#C9B38A" stroke-width="3"/></svg></div>' +
      '<div class="h2-mkart"><span>' + X(sc.madde) + '</span><p>' + X(mt || 'Madde metninin güncel hâlini mevzuat.gov.tr\'den kontrol et.') + '</p></div>';
  }
  if (sc.mod === 'sure') ek = '<div class="h2-kum" aria-hidden="true"><svg viewBox="0 0 80 120"><path d="M10 6 H70 M10 114 H70" stroke="#6B4A32" stroke-width="7" stroke-linecap="round"/><path d="M16 10 C16 46 38 50 38 60 C38 70 16 74 16 110 H64 C64 74 42 70 42 60 C42 50 64 46 64 10 Z" fill="rgba(255,255,255,.55)" stroke="#6B4A32" stroke-width="3"/><path class="h2-kum-u" d="M20 14 H60 C60 40 42 48 40 56 C38 48 20 40 20 14 Z" fill="#E2B76A"/><path class="h2-kum-a" d="M20 108 H60 C60 92 48 84 40 82 C32 84 20 92 20 108 Z" fill="#E2B76A"/><path class="h2-kum-d" d="M40 58 V100" stroke="#E2B76A" stroke-width="2.5"/></svg><b>' + X(sc.sure) + '</b></div>';
  var konusan = sc.mod === 'soru' ? alt(OGR[soran].ad + ' · öğrenci', sc.soru, 'ogr') : alt(h.ad, sc.c);
  return '<div class="h2 h2-sinif h2m-' + sc.mod + '"><div class="h2-ekran"><div class="h2-kam ' + kam + '">' + sinifSVG(d, soran) + tahta + ek + (sc.mod === 'soru' ? '<div class="h2-balon" style="--x:' + (OGR_YER[soran][0] / 10) + '%;--y:' + (OGR_YER[soran][1] / 5.2 - 30) + '%">' + X(sc.soru) + '</div>' : '') + '</div></div>' + konusan + '</div>';
};
CIZ.h2mg = function (d, k, sc) {
  var dogruGoster = tohum(sc.c) % 2 === 0, metin = sc.c;
  if (sc.tur === 'dy') {
    if (!dogruGoster) { var yeni = SAYILAR.filter(function (x) { return x !== String(sc.m).toLocaleLowerCase('tr'); }); var r = yeni[tohum(sc.c + 'x') % yeni.length]; if (/^\d+$/.test(sc.m)) r = String(+sc.m === 30 ? 60 : +sc.m * 2 || 2); metin = sc.c.replace(sc.gr, sc.gr.replace(sc.m, r)); }
    sc.dogru = dogruGoster;
    return '<div class="h2 h2-mg"><div class="h2-mg-k"><span class="k">mini görev · doğru mu, yanlış mı?</span><h3>' + X(metin) + '</h3><div class="h2-mg-b"><button type="button" class="lx-btn" data-mg="1">Doğru</button><button type="button" class="lx-btn" data-mg="0">Yanlış</button></div><div class="h2-mg-s" hidden></div></div></div>';
  }
  var sec = sc.sec.slice().sort(function (a, b) { return tohum(a + sc.c) - tohum(b + sc.c); });
  var bos = X(sc.c).replace(new RegExp(esc(X(sc.terim)), 'i'), '<span class="h2-bos">?</span>');
  return '<div class="h2 h2-mg"><div class="h2-mg-k"><span class="k">mini görev · boşluğa hangi kavram gelir?</span><h3>' + bos + '</h3><div class="h2-mg-b">' + sec.map(function (t) { return '<button type="button" class="lx-btn" data-mgs="' + X(t) + '">' + X(t) + '</button>'; }).join('') + '</div><div class="h2-mg-s" hidden></div></div></div>';
};
CIZ.h2karar = function (d, k) {
  var H = HI(), soru = (k.irac && k.irac.i) || 'Sence bu olayda hukuken bir hak ya da sorumluluk doğar mı?', yer = k.y || H.mekan(k, d);
  var kis = (k.c || []).slice(0, 2).map(function (q, i) { return '<g class="lx-hy-kisi" data-k="' + i + '">' + H.KISI(Object.assign({ x: i ? 760 : 240, y: 470, olcek: .8, kollar: true, flip: !!i, ifade: 'endise' }, H.gorunus(q, i))) + '</g>'; }).join('');
  return '<div class="h2 h2-karar"><div class="h2-kam kam-mekan">' + H.sahneSVG(yer, kis) + '</div><div class="h2-karar-k"><span class="k">karar senin · sen hâkim olsan?</span><h3>' + X(soru) + '</h3><div class="h2-karar-b"><button type="button" data-th="evet" data-k2="evet"><b>Evet</b><small>bir hak / sorumluluk doğar</small></button><button type="button" data-th="hayir" data-k2="hayir"><b>Hayır</b><small>hak / sorumluluk yok</small></button><button type="button" data-th="bilmem" data-k2="bilmem"><b>Koşullara bağlı</b><small>emin değilim</small></button></div><p class="h2-alt-not">Kararını ver; duruşma sahnesinde hâkimin kararıyla karşılaştıracağız.</p></div></div>';
};
CIZ.h2dikkat = function (d, k) {
  var tz = (k.tuzak || []).slice(0, 3), hk = (k.hata || []).slice(0, 2), ip = (k.ipucu || [])[0];
  return '<div class="h2 h2-dikkat"><div class="h2-alarm" aria-hidden="true"><i></i><i></i></div><div class="h2-dk-g"><section class="h2-dk-t"><span class="k">sınavda dikkat</span><h3>Bu konuda en çok buradan kaybediliyor</h3><ul>' +
    tz.map(function (t, i) { return '<li style="--i:' + i + '"><i>!</i><span>' + X(t) + '</span></li>'; }).join('') + hk.map(function (h, i) { return '<li style="--i:' + (tz.length + i) + '"><i>✗</i><span><b>' + X(h[0]) + '</b> ' + X(h[1] || '') + '</span></li>'; }).join('') + '</ul></section>' +
    (ip ? '<section class="h2-dk-i" style="--i:' + (tz.length + hk.length) + '"><span class="k">akılda tut</span><p>' + X(ip) + '</p></section>' : '') + '</div></div>';
};

CIZ.h2takvim = function (d, k, sc) {
  var S2 = sc.c, max = S2[S2.length - 1].gun, lg = max > 60, poz = function (g) { var x = lg ? 6 + 84 * Math.log(1 + g) / Math.log(1 + max) : 6 + 84 * g / max; return Math.max(14, Math.min(88, x)); };
  var gun = '<div class="h2-tk-sayac"><span>gün</span><b data-tk-say>0</b></div>';
  return '<div class="h2 h2-takvim"><div class="h2-tk-k"><span class="k">süre çizelgesi · ' + X(k.ad) + '</span><h3>Süreler takvimde</h3>' + gun +
    '<div class="h2-tk-c"><div class="h2-tk-hat"><i class="h2-tk-dol"></i><b class="h2-tk-isaret"></b></div><span class="h2-tk-bas" style="--x:6%">başlangıç<br><small>olay / tebliğ / öğrenme</small></span>' +
    S2.map(function (x, i) { return '<div class="h2-tk-n ' + (i % 2 ? 'alt' : 'ust') + '" style="--x:' + poz(x.gun).toFixed(1) + '%;--i:' + i + '" data-gun="' + x.gun + '"><i></i><b>' + X(x.ifade) + '</b><small>' + X(x.etiket) + '</small></div>'; }).join('') +
    '</div><p class="h2-alt-not">' + (lg ? 'Ölçek logaritmiktir: kısa süreler ayrıntılı, uzun süreler sıkıştırılmış gösterilir. ' : '') + 'Süre hesabında tatil ve iş günü kurallarını ayrıca kontrol et.</p></div></div>';
};
CIZ.h2iliski = function (d, k) {
  var H = HI(), c = k.c.slice(0, 2), r = k.irac, mad = (k.unsur && k.unsur.m) || ((k.m || [])[0] ? (Array.isArray(k.m[0]) ? k.m[0][0] : k.m[0]) : '');
  var bas = function (q, i) { return '<svg viewBox="-60 -340 120 120" class="lxk" aria-hidden="true">' + H.KISI(Object.assign({ x: 0, y: 0, olcek: 1, ifade: 'normal' }, H.gorunus(q, i))) + '</svg>'; };
  return '<div class="h2 h2-iliski"><span class="k h2-il-u">ilişki şeması · kim, kime, neye dayanarak?</span><div class="h2-il-g">' +
    '<div class="h2-il-d d0">' + bas(c[0], 0) + '<b>' + X(c[0].ad) + '</b><small>' + X(c[0].rol || '') + '</small></div>' +
    '<div class="h2-il-o"><svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path class="o1" d="M10 40 C100 0 200 0 290 40"/><path class="o2" d="M290 80 C200 120 100 120 10 80"/><path class="u1" d="M278 30 l12 10 -15 4"/><path class="u2" d="M22 90 l-12 -10 15 -4"/></svg>' +
      '<span class="h2-il-e e1">' + X(kisalt(r.i, 90)) + '</span>' + (mad ? '<span class="h2-il-e e2">dayanak: ' + X(mad) + '</span>' : '') + '</div>' +
    '<div class="h2-il-d d1">' + bas(c[1], 1) + '<b>' + X(c[1].ad) + '</b><small>' + X(c[1].rol || '') + '</small></div></div>' +
    '<div class="h2-il-s"><span>sonuç</span><p>' + X(r.c) + '</p></div></div>';
};

/* ---------------- bağlama ve zamanlama ---------------- */
var yaz = function (el, tam, ctx, bitti) {
  if (!el) { if (bitti) bitti(); return; }
  if (RM()) { el.textContent = tam; if (bitti) bitti(); return; }
  var i = 0, adim = Math.max(1, Math.round(2 * hiz()));
  var t = setInterval(function () { i += adim; el.textContent = tam.slice(0, i); if (i >= tam.length) { clearInterval(t); if (bitti) bitti(); } }, 24);
  var sahne = el.closest('.lx-hy-sahne'); if (sahne) { var o = new MutationObserver(function () { if (!el.isConnected) { clearInterval(t); o.disconnect(); } }); o.observe(sahne, { childList: true }); }
};
var sure = function (metin) { return (2400 + String(metin).length * 52) / hiz(); };
var otomatik = function (ctx, ms) { var f = function () { ctx.bekle(ctx.ileri, ms); }; ctx.devam(f); if (ctx.oyna()) f(); };
var eskiBag = G.hikayeBagla;
var BAG = {
  h2: function (s, kap, ctx) {
    var h = $('.h2-hoca', kap), yz = $('.h2-yz', kap);
    setTimeout(function () { $$('.yuruyor', kap).forEach(function (g) { g.classList.remove('yuruyor'); }); }, RM() ? 0 : 1500);

    if (s.mod === 'soru') {
      /* önce öğrenci sorar, sonra hoca cevaplar */
      var og = $('.h2-ogr.soran', kap); if (og) og.classList.add('talk');
      yaz(yz, s.soru, ctx, function () {
        setTimeout(function () {
          if (!kap.contains(yz)) return; if (og) { og.classList.remove('talk'); G.kolYap(og, 'normal'); G.ifadeYap(og, 'rahat'); }
          var kam = $('.h2-kam', kap); kam.classList.remove('kam-ogr'); kam.classList.add('kam-tahta');
          var hk = hocaGor(ctx.d), b = $('.h2-alt b', kap); b.textContent = hk.ad; $('.h2-alt', kap).classList.remove('ogr');
          var bal = $('.h2-balon', kap); if (bal) bal.classList.add('git');
          if (h) h.classList.add('talk');
          kap.querySelector('.h2-tahta').classList.add('on');
          yaz(yz, s.giris + s.c, ctx, function () { if (h) h.classList.remove('talk'); otomatik(ctx, 1600 / hiz()); });
        }, RM() ? 0 : 900 / hiz());
      });
      return;
    }
    if (h) h.classList.add('talk');
    var th = $('.h2-tahta', kap); if (th) th.classList.add('on');
    yaz(yz, s.c, ctx, function () { if (h) h.classList.remove('talk'); otomatik(ctx, Math.max(1400, sure(s.c) - s.c.length * 30) ); });
    if (s.mod === 'mekan') { var kk = $$('.lx-hy-kisi', kap), j = 0; var tt = setInterval(function () { if (!kap.contains(kk[0])) { clearInterval(tt); return; } kk.forEach(function (q, x) { q.classList.toggle('talk', x === j % 2); }); j++; }, 1800); }
  },
  h2mg: function (s, kap, ctx) {
    var S2 = $('.h2-mg-s', kap), KHv = KH(); KHv.mg = KHv.mg || {};
    var sonuc = function (ok, ek) {
      $$('.h2-mg-b button', kap).forEach(function (b) { b.disabled = true; });
      var r = KHv.mg[ctx.k.id] = KHv.mg[ctx.k.id] || { d: 0, n: 0 }; r.n++; if (ok) r.d++; G.ls.set('hikaye', KHv);
      S2.hidden = false; S2.innerHTML = '<b class="' + (ok ? 'iyi' : 'zay') + '">' + (ok ? 'Doğru!' : 'Olmadı.') + '</b> ' + ek;
      otomatik(ctx, (ok ? 2600 : 4600) / hiz());
    };
    $$('[data-mg]', kap).forEach(function (b) { b.onclick = function () { var sec = b.getAttribute('data-mg') === '1', ok = sec === s.dogru; b.classList.add(ok ? 'iyi' : 'zay'); sonuc(ok, s.dogru ? 'İfade doğruydu.' : 'Doğrusu: ' + X(s.c)); }; });
    $$('[data-mgs]', kap).forEach(function (b) { b.onclick = function () { var ok = b.getAttribute('data-mgs') === s.terim; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $$('[data-mgs]', kap).forEach(function (x) { if (x.getAttribute('data-mgs') === s.terim) x.classList.add('iyi'); }); sonuc(ok, X(s.c)); }; });
  },
  h2karar: function (s, kap, ctx) {
    $$('[data-k2]', kap).forEach(function (b) { b.onclick = function () { $$('[data-k2]', kap).forEach(function (x) { x.classList.toggle('on', x === b); x.disabled = true; }); $('.h2-alt-not', kap).textContent = 'Kararın kaydedildi. Şimdi hukuki çözümü izleyelim.'; ctx.bekle(ctx.ileri, 900 / hiz()); }; });
  },
  h2takvim: function (s, kap, ctx) {
    var n = $$('.h2-tk-n', kap), say = $('[data-tk-say]', kap), dol = $('.h2-tk-dol', kap), isr = $('.h2-tk-isaret', kap), j = 0, cur = 0;
    var adim = function () {
      if (!kap.contains(say)) return;
      if (j >= n.length) { otomatik(ctx, 2600 / hiz()); return; }
      var el = n[j], hedef = +el.getAttribute('data-gun'), x = el.style.getPropertyValue('--x');
      dol.style.width = x; isr.style.left = x;
      var bas = cur, t0 = performance.now(), dur = RM() ? 0 : 1100 / hiz();
      var tik = function (t) { var p = dur ? Math.min(1, (t - t0) / dur) : 1; say.textContent = Math.round(bas + (hedef - bas) * p); if (p < 1 && kap.contains(say)) requestAnimationFrame(tik); else { cur = hedef; el.classList.add('on'); j++; ctx.bekle(adim, (RM() ? 300 : 1500) / hiz()); } };
      requestAnimationFrame(tik);
    };
    ctx.devam(adim); ctx.bekle(adim, 700 / hiz());
  },
  h2iliski: function (s, kap, ctx) { otomatik(ctx, (5200 + String(ctx.k.irac.c).length * 40) / hiz()); },
  h2dikkat: function (s, kap, ctx) { var n = $$('.h2-dk-t li', kap).length + 1; otomatik(ctx, (3500 + n * 2600) / hiz()); }
};
G.hikayeBagla = function (s, kap, ctx) { if (BAG[s.t]) BAG[s.t](s, kap, ctx); else if (eskiBag) eskiBag(s, kap, ctx); };

/* ---------------- oynatıcı eklentileri ---------------- */
var HIZLAR = [0.75, 1, 1.25, 1.5];
var eskiHikaye = G.hikaye;
G.hikaye = function (konuId, sahneNo) {
  var KHv = KH(); KHv.son = { k: konuId, t: Date.now() }; G.ls.set('hikaye', KHv);
  eskiHikaye.apply(this, arguments);
  var g = $('#lx-sim-g .lx-hy'); if (!g) return;
  g.style.setProperty('--hy-yazi', AYAR.yazi || 1);
  var kont = $('.lx-hy-kont', g);
  var ek = D.createElement('div'); ek.className = 'h2-kont';
  ek.innerHTML = '<button type="button" class="lx-btn ince" data-h2="bas" title="Sahneyi baştan oynat (R)" aria-label="Sahneyi baştan oynat">↺</button>' +
    '<button type="button" class="lx-btn ince" data-h2="hiz" title="Oynatma hızı" aria-label="Oynatma hızı">' + hiz() + 'x</button>' +
    '<button type="button" class="lx-btn ince" data-h2="liste" aria-expanded="false" title="Sahne listesi (M)">☰ Sahneler</button>' +
    '<button type="button" class="lx-btn ince" data-h2="yk" aria-label="Yazıyı küçült">A−</button><button type="button" class="lx-btn ince" data-h2="yb" aria-label="Yazıyı büyüt">A+</button>' +
    '<button type="button" class="lx-btn ince" data-h2="tam" title="Tam ekran (F)" aria-label="Tam ekran">⛶</button>' +
    '<span class="h2-kb">Boşluk: oynat/durdur · ← →: sahne · M: liste · F: tam ekran</span>';
  kont.parentNode.insertBefore(ek, kont.nextSibling);
  var menu = D.createElement('div'); menu.className = 'h2-menu'; menu.hidden = true; g.appendChild(menu);
  var menuCiz = function () {
    var nok = $$('[data-hn]', g);
    menu.innerHTML = '<ol>' + nok.map(function (b, j) { return '<li><button type="button" data-h2git="' + j + '" class="' + (b.classList.contains('on') ? 'on' : b.classList.contains('gecti') ? 'gecti' : '') + '"><span>' + (j + 1) + '</span>' + X((b.getAttribute('title') || '')) + '</button></li>'; }).join('') + '</ol>';
    $$('[data-h2git]', menu).forEach(function (b) { b.onclick = function () { nok[+b.getAttribute('data-h2git')].click(); menu.hidden = true; $('[data-h2="liste"]', ek).setAttribute('aria-expanded', 'false'); }; });
  };
  $$('[data-h2]', ek).forEach(function (b) { b.onclick = function () {
    var t = b.getAttribute('data-h2');
    if (t === 'bas') { var on = $('[data-hn].on', g); if (on) on.click(); }
    else if (t === 'hiz') { var i = HIZLAR.indexOf(hiz()); AYAR.hiz = HIZLAR[(i + 1) % HIZLAR.length]; ayarKaydet(); b.textContent = AYAR.hiz + 'x'; }
    else if (t === 'liste') { menu.hidden = !menu.hidden; b.setAttribute('aria-expanded', !menu.hidden); if (!menu.hidden) { menuCiz(); var o = $('.on', menu); if (o) o.scrollIntoView({ block: 'nearest' }); } }
    else if (t === 'yk' || t === 'yb') { AYAR.yazi = Math.max(.85, Math.min(1.45, (AYAR.yazi || 1) + (t === 'yb' ? .15 : -.15))); ayarKaydet(); g.style.setProperty('--hy-yazi', AYAR.yazi); }
    else if (t === 'tam') { try { if (D.fullscreenElement) D.exitFullscreen(); else g.requestFullscreen(); } catch (e) { } }
  }; });
};
D.addEventListener('keydown', function (e) {
  var g = $('#lx-sim-g .lx-hy'); if (!g || !g.isConnected || $('#lx-sim').hidden) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]') || D.querySelector('.lx-modal')) return;
  var b = null;
  if (e.key === ' ' || e.key === 'k' || e.key === 'K') b = $('[data-ho]', g);
  else if (e.key === 'ArrowRight') b = $('[data-hi]', g);
  else if (e.key === 'ArrowLeft') b = $('[data-hg]', g);
  else if (e.key === 'm' || e.key === 'M') b = $('[data-h2="liste"]', g);
  else if (e.key === 'f' || e.key === 'F') b = $('[data-h2="tam"]', g);
  else if (e.key === 'r' || e.key === 'R') b = $('[data-h2="bas"]', g);
  if (b) { e.preventDefault(); b.click(); }
});

/* ---------------- katalog ---------------- */
var eskiKatalog = G.hikayeKatalog;
var FILTRE = 'hepsi';
G.hikayeKatalog = function (M, arg) {
  eskiKatalog.apply(this, arguments);
  var KHv = KH(), son = KHv.son, r = son && G.hikayeKonuBul ? G.hikayeKonuBul(son.k) : null;
  var bas = $('.lx-hyk > header', M);
  if (r && bas) {
    var n = G.hikayeSahneSay(son.k), izl = Math.min(n, KHv.izl[son.k] || 0), bitti = !!KHv.puan[son.k];
    bas.insertAdjacentHTML('afterend', '<button type="button" class="h2-devam" data-h2devam style="--dr:' + r.d.renk + ';--p:' + (n ? izl / n * 100 : 0) + '%"><span class="k">' + (bitti ? 'son izlediğin' : 'kaldığın yerden devam et') + '</span><b>' + X(r.k.ad) + '</b><small>' + X(r.d.ad) + ' · ' + izl + ' / ' + n + ' sahne</small><i></i><em>▶</em></button>');
    $('[data-h2devam]', M).onclick = function () { G.hikaye(son.k, bitti ? 0 : Math.max(0, izl - 1)); };
  }
  var kk = $('.lx-hyk-k', M); if (!kk) return;
  var dur = function (id) { var p = KHv.puan[id], i = KHv.izl[id] || 0; return p ? 'bitti' : i > 0 ? 'devam' : 'yeni'; };
  kk.insertAdjacentHTML('beforebegin', '<div class="h2-filtre" role="radiogroup" aria-label="Konu filtresi">' + [['hepsi', 'Tümü'], ['yeni', 'Başlanmamış'], ['devam', 'Devam eden'], ['bitti', 'Biten']].map(function (f) { return '<label><input type="radio" name="h2f" value="' + f[0] + '"' + (FILTRE === f[0] ? ' checked' : '') + '><span>' + f[1] + '</span></label>'; }).join('') + '</div>');
  $$('[data-hkk]', kk).forEach(function (b) {
    var id = b.getAttribute('data-hkk'), n = G.hikayeSahneSay(id), i = Math.min(n, KHv.izl[id] || 0), du = dur(id);
    b.setAttribute('data-h2d', du); b.style.setProperty('--p', (n ? i / n * 100 : 0) + '%'); b.insertAdjacentHTML('beforeend', '<em class="h2-ilr" aria-hidden="true"></em>');
    if (du === 'devam') { var sm = $('small', b); if (sm) sm.insertAdjacentHTML('beforeend', ' · kaldığın yer: ' + i + '. sahne'); b.onclick = function () { G.hikaye(id, Math.max(0, i - 1)); }; }
  });
  var uygula = function () { $$('[data-hkk]', kk).forEach(function (b) { b.parentNode.hidden = FILTRE !== 'hepsi' && b.getAttribute('data-h2d') !== FILTRE; }); };
  $$('input[name="h2f"]', M).forEach(function (x) { x.onchange = function () { FILTRE = x.value; uygula(); }; });
  uygula();
};
})();
