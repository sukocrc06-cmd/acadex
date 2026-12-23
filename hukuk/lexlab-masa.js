/* ===================== LexLab · MODERN ADLİYE + ÇALIŞMA MASAM (22.12.2026) =====================
   lexlab-tam.js'ten SONRA yüklenir; çekirdeğe ve öteki modüllere dokunmaz, G işlevlerini sarar.
   · Sahne: üç katmanlı (gök / salon / insanlar) yeni hol; saate göre sabah, gündüz, akşam, gece ışığı;
     fareyle hafif derinlik, salınan terazi, ışık hüzmeleri. Eski svg.hl gizlenir (silinmez).
   · Çalışma masam: solda bugünün planı (gerçek ilerlemeden işaretlenir; tıklamak "tamam" saymaz),
     holün altında haftam, zayıf dersler, süre ajandası, HMGS tahmini, karne ve günün sorusu.
   · Üç yol kartı: Hukuk Fakültesi Öğrencisi · Stajyer Avukat · HMGS Merkezi (gerçek ilerleme sayılarıyla).
   · Geçişler: modül açılışında kapı, katlar arasında asansör. Hareket azaltmada yok.
   Kayıt: acadex.lex.masa { g: gün, baz: gün başı sayaçları }. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.K) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X, GUN = 864e5;
var KISI = function (o) { return window.LXKISI && window.LXKISI.kisi ? window.LXKISI.kisi(o) : ''; };
var gunKey = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var say = function (o) { return Object.keys(o || {}).length; };
var oran = function (a, b) { return b ? Math.max(0, Math.min(1, a / b)) : 0; };
var IK = {
  ders: '<path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/><path d="M12 6v14"/>',
  soru: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12l2 2 4-4M9 17h6"/>',
  tekrar: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9"/><path d="M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15"/><path d="M4 20v-5h5"/>',
  uygula: '<path d="M12 4v16M7 20h10M4 7h16M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>',
  sure: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  tik: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  ok: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  fakulte: '<path d="M3 21h18M4 10h16M12 3l9 5v2H3V8z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  canta: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18M12 12v3"/>',
  hedef: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
};
var ik = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IK[k] + '</svg>'; };
var sakin = function () { return !!G.RM || D.body.classList.contains('ek-az'); };

/* ===================== VERİ ===================== */
var dersAd = function (id) { var d = (L.DERS2 || []).filter(function (x) { return x.id === id; })[0]; return (L.HMGS_AYAR && L.HMGS_AYAR.ad && L.HMGS_AYAR.ad[id]) || (d && d.ad) || id; };
var sayac = function () {
  var KU = K.kut || {}, HM = K.hm || {}, dos = 0, n = Date.now(), bek = 0;
  Object.keys(K.dosya || {}).forEach(function (i) { var o = K.dosya[i] || {}; dos += say(o) + say(o.durusma); });
  Object.keys(KU.tekrar || {}).forEach(function (i) { if (KU.tekrar[i].t <= n) bek++; });
  Object.keys(HM.kutu || {}).forEach(function (i) { if (HM.kutu[i].t <= n) bek++; });
  return { ders: say(KU.ok) + say((K.hikaye || {}).puan), soru: (HM.seri || {})[gunKey()] || 0, bekleyen: bek, dosya: dos,
    moot: say((K.moot || {}).puan), dilekce: say((K.dil || {}).puan), gorev: say(K.gorev), sure: ((G.ls.get('usul', {}) || {}).gecmis || []).length };
};
/* gün başı sayaçları: planın "tamam" işareti bunlardaki artışa bakar */
var baz = function () {
  var m = G.ls.get('masa', null), g = gunKey();
  if (!m || m.g !== g || !m.baz) { m = { g: g, baz: sayac() }; m.baz.soru = 0; G.ls.set('masa', m); }
  return m.baz;
};
var sonDers = function () {
  var KH = K.hikaye || {}, KU = K.kut || {}, son = KH.son, r = son && G.hikayeKonuBul ? G.hikayeKonuBul(son.k) : null;
  if (r && !(KH.puan && KH.puan[son.k])) { var iz = (KH.izl || {})[son.k] || 0; return { b: r.k.ad, s: r.d.ad + (iz ? ' · ' + iz + '. sahne' : ' · animasyonlu ders'), devam: true, git: function () { G.hikaye(son.k, Math.max(0, iz - 1)); } }; }
  /* en son okunan dersin sıradaki konusu, yoksa ilk ders */
  var ds = L.DERS2 || [], enT = 0, d0 = r ? r.d : null;
  if (!d0) ds.forEach(function (d) { d.kitap.forEach(function (b) { b.k.forEach(function (k) { var t = (KU.ok || {})[k.id] || 0; if (t > enT) { enT = t; d0 = d; } }); }); });
  var d = d0 || ds[0]; if (!d) return null;
  var ks = []; d.kitap.forEach(function (b) { ks = ks.concat(b.k); });
  var k = ks.filter(function (x) { return !(KU.ok || {})[x.id] && !((KH.puan || {})[x.id]); })[0] || ks[0];
  return { b: k.ad, s: d.ad + ' · konu sayfası', devam: !!d0, git: function () { G.dersGit(d.id, k.id, 'konu'); } };
};
var UYG = {
  moot: { b: 'Bir moot vakası savun', s: 'Moot court · hâkim soruyor, sen savunuyorsun', git: function () { G.moot(); } },
  gorev: { b: 'Bir dosyayı doğru mahkemeye götür', s: 'Adliye şehri · görev ve yetki', git: function () { G.gorevHaritasi(); } },
  dosya: { b: 'Bir dosyada adım at', s: 'Ceza adliyesi · görüşme, dilekçe ya da duruşma', git: function () { G.asansor('ceza'); } },
  sure: { b: 'Bir süre hesapla ve takibe al', s: 'Usul Masası · resmî ve adli tatil hesaba katılır', git: function () { G.usul('sure'); } },
  dilekce: { b: 'Bir dilekçe yaz ve denetlet', s: 'Dilekçe atölyesi · zorunlu unsur kontrolü', git: function () { G.atolye(); } }
};
var ROLUYG = { ogrenci: ['moot', 'gorev', 'dosya'], stajyer: ['sure', 'dilekce', 'dosya', 'moot'], aday: ['gorev', 'dosya', 'moot'] };
var planYap = function () {
  var s = sayac(), b = baz(), P = [], sd = sonDers(), gunNo = Math.floor(Date.now() / GUN), hedef = Math.min(20, ((K.hm || {}).ayar || {}).gunluk || 20);
  var dOk = s.ders > b.ders; if (sd) P.push({ k: 'ders', b: dOk ? 'Bugünün konusu bitti' : sd.b, s: dOk ? 'Sıradaki: ' + sd.b : sd.s, ok: dOk, git: sd.git });
  P.push({ k: 'soru', b: hedef + ' HMGS sorusu çöz', s: Math.min(s.soru, hedef) + ' / ' + hedef + ' · çözümü anında görürsün', ok: s.soru >= hedef, git: function () { G.hmgs('ogren'); } });
  if (s.bekleyen || b.bekleyen > 0) P.push({ k: 'tekrar', b: s.bekleyen ? s.bekleyen + ' tekrar bekliyor' : 'Tekrarlar bitti', s: 'Unutmadan önce kısa bir geri dönüş', ok: !s.bekleyen, git: function () { var KU = K.kut || {}, n = Date.now(), kn = Object.keys(KU.tekrar || {}).some(function (i) { return KU.tekrar[i].t <= n; }); if (kn) G.kutuphane('tekrar'); else G.hmgs('defter'); } });
  var liste = ROLUYG[K.rol] || ROLUYG.ogrenci, u = liste[gunNo % liste.length];
  P.push({ k: 'uygula', b: UYG[u].b, s: UYG[u].s, ok: s[u] > b[u], git: UYG[u].git });
  return P;
};
var sureler = function () {
  var t0 = new Date(gunKey() + 'T00:00:00').getTime();
  return ((G.ls.get('usul', {}) || {}).gecmis || []).map(function (x) { return { ad: x.ad, d: x.d, son: x.son, f: Math.round((new Date(x.son + 'T00:00:00').getTime() - t0) / GUN) }; })
    .filter(function (x) { return x.f >= 0; }).sort(function (a, b) { return a.f - b.f; });
};
var kalan = function (f) { return f === 0 ? 'bugün son gün' : f === 1 ? 'yarın' : f + ' gün'; };
var tarih = function (k) { return new Date(k + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); };
var hafta = function () { var s = (K.hm || {}).seri || {}, o = []; for (var i = 6; i >= 0; i--) { var t = Date.now() - i * GUN; o.push({ n: s[gunKey(t)] || 0, a: new Date(t).toLocaleDateString('tr-TR', { weekday: 'short' }), b: i === 0 }); } return o; };
var karne = function () {
  var KU = K.kut || {}, KH = K.hikaye || {}, T = 0, O = 0;
  (L.DERS2 || []).forEach(function (d) { var pl = (L.PAKET_LISTE || {})[d.id]; T += Math.max(d.konuSay || 0, pl ? pl.konu : 0); d.kitap.forEach(function (b) { b.k.forEach(function (k) { if ((KU.ok || {})[k.id] || (KH.puan || {})[k.id]) O++; }); }); });
  var dA = (L.DOSYA || []).filter(function (d) { return !d.uret; }), mV = G.mootVakalar ? G.mootVakalar().length : (L.MOOT || []).length, s = sayac();
  return { konu: [O, T], dosya: [dA.filter(function (d) { return say(K.dosya[d.id]); }).length, dA.length], dilekce: [s.dilekce, (L.ATOLYE || []).length], moot: [s.moot, mV], gorev: [s.gorev, (L.GOREV || []).length] };
};

/* ===================== SAHNE ===================== */
var svgAc = function (c) { return '<svg class="mz-kat ' + c + '" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'; };
var kemer = function (x, w, y, a) { var r = w / 2; return 'M' + x + ' ' + a + ' V' + (y + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + r) + ' V' + a + ' Z'; };
var PENCERE = [[430, 150, 268], [645, 310, 236], [1020, 150, 268]];
var sutun = function (x, w, y0, y1) {
  var b = w * .34, h = w * .28;
  return '<g><rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + (y1 - y0) + '" fill="url(#mzSut)"/>' +
    [.2, .4, .6, .8].map(function (k) { return '<path d="M' + (x + w * k) + ' ' + (y0 + h) + ' V' + (y1 - h) + '" stroke="#8C6F52" stroke-opacity=".22" stroke-width="' + (w * .035) + '"/>'; }).join('') +
    '<rect x="' + (x - b / 2) + '" y="' + (y0 - 2) + '" width="' + (w + b) + '" height="' + h + '" rx="' + (h * .2) + '" fill="url(#mzAlt)"/><rect x="' + (x - b / 2) + '" y="' + (y1 - h) + '" width="' + (w + b) + '" height="' + (h * 1.2) + '" rx="' + (h * .15) + '" fill="url(#mzKaide)"/></g>';
};
var aplik = function (x, y, k) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><circle class="mz-isik" r="120" fill="url(#mzHale)"/><path d="M-13 -20 h26 l-6 34 h-14z" fill="#FFF0C4" stroke="#B8872E" stroke-width="3"/><path d="M0 14 v22 M-9 36 h18" stroke="#B8872E" stroke-width="5" stroke-linecap="round"/></g>'; };
var flama = function (x, y, w, h) { return '<g class="mz-flama"><path d="M' + x + ' ' + y + ' h' + w + ' v' + h + ' l-' + (w / 2) + ' ' + (w * .32) + ' l-' + (w / 2) + ' -' + (w * .32) + 'z" fill="url(#mzBordo)" stroke="#D9AE52" stroke-width="2.5"/><g transform="translate(' + (x + w / 2) + ' ' + (y + h * .42) + ') scale(' + (w / 90) + ')" fill="none" stroke="#E8C46E" stroke-width="3" stroke-linecap="round"><path d="M0 -26 V28 M-15 28 H15 M-26 -16 H26 M-26 -16 l-10 24 q10 9 20 0z M26 -16 l-10 24 q10 9 20 0z"/></g></g>'; };
var gokSVG = function () {
  var bina = function (x, w, h) { var s = '<rect x="' + x + '" y="' + (566 - h) + '" width="' + w + '" height="' + h + '"/>'; return s; };
  var cam = ''; [[452, 500], [470, 520], [668, 470], [690, 500], [712, 470], [868, 455], [892, 485], [914, 455], [1050, 505], [1078, 485], [1130, 515]].forEach(function (p, i) { cam += '<rect x="' + p[0] + '" y="' + p[1] + '" width="7" height="10" style="--i:' + (i % 5) + '"/>'; });
  return svgAc('mz-gok') + '<defs><linearGradient id="mzGok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mz-g1"/><stop offset="1" class="mz-g2"/></linearGradient></defs><rect x="300" y="120" width="1000" height="520" fill="url(#mzGok)"/>' +
    '<circle class="mz-gunes" cx="720" cy="330" r="34"/><g class="mz-yildiz" fill="#fff"><circle cx="690" cy="290" r="1.8"/><circle cx="880" cy="310" r="2.2"/><circle cx="830" cy="270" r="1.5"/><circle cx="480" cy="330" r="1.8"/><circle cx="1090" cy="320" r="2"/><circle cx="920" cy="370" r="1.4"/></g>' +
    '<g class="mz-bulut"><path d="M660 380 q14 -26 42 -18 q18 -22 44 -4 q26 -6 30 22z"/><path d="M1030 350 q12 -20 34 -12 q18 -16 36 2 q18 0 18 16z"/></g>' +
    '<g class="mz-sehir">' + bina(420, 40, 88) + bina(462, 30, 120) + bina(494, 60, 70) + bina(640, 64, 130) + bina(706, 40, 100) + bina(748, 60, 60) + bina(812, 44, 84) + bina(858, 70, 138) + bina(930, 40, 96) + bina(1030, 60, 90) + bina(1092, 34, 116) + bina(1128, 50, 74) + '</g><g class="mz-camlar">' + cam + '</g></svg>';
};
var salonSVG = function () {
  var duvar = 'M0 0 H1600 V900 H0 Z ' + PENCERE.map(function (p) { return kemer(p[0], p[1], p[2], 566); }).join(' ');
  var s = svgAc('mz-salon') + '<defs>' +
    '<linearGradient id="mzDuvar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9D8BE"/><stop offset=".6" stop-color="#F7ECD9"/><stop offset="1" stop-color="#EAD7BB"/></linearGradient>' +
    '<linearGradient id="mzYanL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A98964"/><stop offset="1" stop-color="#E3CDAC"/></linearGradient>' +
    '<linearGradient id="mzYanR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#A98964"/><stop offset="1" stop-color="#E3CDAC"/></linearGradient>' +
    '<linearGradient id="mzSut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#CDB391"/><stop offset=".3" stop-color="#FFF7E8"/><stop offset=".62" stop-color="#EBD9BE"/><stop offset="1" stop-color="#AE8F6A"/></linearGradient>' +
    '<linearGradient id="mzAlt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5DB95"/><stop offset=".5" stop-color="#C9973A"/><stop offset="1" stop-color="#8E6420"/></linearGradient>' +
    '<linearGradient id="mzAltY" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8E6420"/><stop offset=".35" stop-color="#FBE7AE"/><stop offset=".6" stop-color="#D3A244"/><stop offset="1" stop-color="#7C5518"/></linearGradient>' +
    '<linearGradient id="mzKaide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2E2C8"/><stop offset="1" stop-color="#B7976F"/></linearGradient>' +
    '<linearGradient id="mzBordo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9C3442"/><stop offset=".5" stop-color="#7A1F2B"/><stop offset="1" stop-color="#4E101A"/></linearGradient>' +
    '<linearGradient id="mzZemin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAD6B8"/><stop offset="1" stop-color="#A98459"/></linearGradient>' +
    '<linearGradient id="mzHali" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E2433"/><stop offset="1" stop-color="#5A121D"/></linearGradient>' +
    '<linearGradient id="mzTavan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B4730"/><stop offset="1" stop-color="#B08A62"/></linearGradient>' +
    '<radialGradient id="mzHale"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="mzHuzme" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".62"/><stop offset="1" stop-color="#FFF6D8" stop-opacity="0"/></linearGradient></defs>';
  s += '<path d="' + duvar + '" fill="url(#mzDuvar)" fill-rule="evenodd"/>';
  /* pencere kasaları ve çıtaları */
  PENCERE.forEach(function (p) { var c = p[0] + p[1] / 2, r = p[1] / 2; s += '<path d="' + kemer(p[0], p[1], p[2], 566) + '" fill="none" stroke="#FFF9EC" stroke-width="16"/><path d="' + kemer(p[0], p[1], p[2], 566) + '" fill="none" stroke="#B48B4E" stroke-width="5"/>' +
    '<path d="M' + c + ' ' + p[2] + ' V566 M' + p[0] + ' ' + (p[2] + r) + ' H' + (p[0] + p[1]) + ' M' + p[0] + ' ' + (p[2] + r + 105) + ' H' + (p[0] + p[1]) + ' M' + (p[0] + p[1] * .25) + ' ' + (p[2] + r) + ' V566 M' + (p[0] + p[1] * .75) + ' ' + (p[2] + r) + ' V566" stroke="#C7A468" stroke-width="4"/>'; });
  /* tavan */
  s += '<path d="M0 0 H1600 L1240 130 H360 Z" fill="url(#mzTavan)"/>';
  [.12, .3, .5, .7, .88].forEach(function (k) { s += '<path d="M' + (1600 * k) + ' 0 L' + (360 + 880 * k) + ' 130" stroke="#F0D9B0" stroke-opacity=".45" stroke-width="5"/>'; });
  [28, 66, 104].forEach(function (y) { var d = 360 * y / 130; s += '<path d="M' + d + ' ' + y + ' H' + (1600 - d) + '" stroke="#F0D9B0" stroke-opacity=".45" stroke-width="' + (6 - y / 30) + '"/>'; });
  /* yan duvarlar */
  s += '<path d="M0 0 L360 130 V612 L0 760 Z" fill="url(#mzYanL)"/><path d="M1600 0 L1240 130 V612 L1600 760 Z" fill="url(#mzYanR)"/>';
  /* zemin: mermer, tek kaçış noktası (800, 400) */
  s += '<path d="M360 612 H1240 L1600 760 V900 H0 V760 Z" fill="url(#mzZemin)"/><g stroke="#FFF4DD" stroke-opacity=".5" stroke-width="2">';
  for (var i = -9; i <= 9; i++) { var x0 = 800 + i * 58; s += '<path d="M' + x0 + ' 612 L' + (800 + i * 58 * 2.36) + ' 900"/>'; }
  [630, 655, 690, 738, 800, 876].forEach(function (y) { s += '<path d="M0 ' + y + ' H1600"/>'; });
  s += '</g><path d="M700 612 H900 L1036 900 H564 Z" fill="url(#mzHali)"/><path d="M709 612 L585 900 M891 612 L1015 900" stroke="#D9AE52" stroke-width="4" fill="none"/>';
  /* saçak ve ad */
  s += '<rect x="340" y="128" width="920" height="84" fill="url(#mzBordo)"/><rect x="332" y="120" width="936" height="12" fill="url(#mzAlt)"/><rect x="332" y="206" width="936" height="10" fill="url(#mzAlt)"/>' +
    '<text x="800" y="182" text-anchor="middle" class="mz-ad" fill="url(#mzAlt)">ACADEX ADLİYESİ</text>' +
    '<g stroke="#D9AE52" stroke-width="2" opacity=".8"><path d="M400 170 H560 M1040 170 H1200"/></g>';
  /* sütunlar, flamalar, aplikler */
  s += sutun(592, 34, 216, 612) + sutun(974, 34, 216, 612);
  s += sutun(352, 44, 216, 618) + sutun(1204, 44, 216, 618) + sutun(222, 62, 88, 668) + sutun(1316, 62, 88, 668) + sutun(40, 92, 28, 748) + sutun(1468, 92, 28, 748);
  s += flama(300, 190, 44, 190) + flama(1256, 190, 44, 190) + flama(150, 150, 60, 270) + flama(1390, 150, 60, 270);
  s += aplik(609, 380, .5) + aplik(991, 380, .5) + aplik(374, 400, .62) + aplik(1226, 400, .62) + aplik(253, 400, .85) + aplik(1347, 400, .85);
  /* ışık hüzmeleri */
  s += '<g class="mz-huzme"><path d="M650 260 L955 260 L820 900 L330 900 Z" fill="url(#mzHuzme)"/><path d="M1022 300 L1168 300 L1040 880 L760 880 Z" fill="url(#mzHuzme)" opacity=".7"/></g>';
  /* terazi anıtı */
  s += '<g class="mz-anit"><rect x="742" y="560" width="116" height="60" fill="url(#mzKaide)"/><rect x="730" y="552" width="140" height="14" rx="3" fill="url(#mzAlt)"/><path d="M790 552 L795 330 H805 L810 552 Z" fill="url(#mzAltY)"/><path d="M766 552 q34 -26 68 0z" fill="url(#mzAlt)"/><circle cx="800" cy="318" r="15" fill="url(#mzAlt)"/>' +
    '<g class="mz-kol"><path d="M662 342 Q800 306 938 342 L938 350 Q800 322 662 350Z" fill="url(#mzAlt)"/><circle cx="666" cy="346" r="6" fill="#F7E2A6"/><circle cx="934" cy="346" r="6" fill="#F7E2A6"/>' +
    [666, 934].map(function (x) { return '<g class="mz-kefe" style="transform-origin:' + x + 'px 346px"><path d="M' + x + ' 346 L' + (x - 40) + ' 436 M' + x + ' 346 L' + (x + 40) + ' 436 M' + x + ' 346 V436" stroke="#C9973A" stroke-width="2.5"/><path d="M' + (x - 48) + ' 434 H' + (x + 48) + ' Q' + (x + 34) + ' 466 ' + x + ' 466 Q' + (x - 34) + ' 466 ' + (x - 48) + ' 434Z" fill="url(#mzAlt)"/></g>'; }).join('') + '</g></g>';
  return s + '<rect class="mz-gece" width="1600" height="900"/><g class="mz-gecelamba">' + [[609, 380, .7], [991, 380, .7], [374, 400, .9], [1226, 400, .9], [253, 400, 1.3], [1347, 400, 1.3]].map(function (a) { return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + (120 * a[2]) + '" fill="url(#mzHale)"/>'; }).join('') + '</g></svg>';
};
var insanSVG = function () {
  var golge = function (x, y, w) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + (w * .16) + '" fill="#3A1A12" opacity=".28"/>'; };
  var s = svgAc('mz-insan');
  s += '<g class="mz-yuru" style="--t:34s"><g class="yuruyor" style="--a:1.1s">' + KISI({ x: 0, y: 634, olcek: .36, sevimli: true, cins: 'E', ten: '#E0B08A', sac: '#3A2A1E', cubbe: 'avukat', esya: 'evrak' }) + '</g></g>';
  s += '<g class="mz-yuru ters" style="--t:41s"><g class="yuruyor" style="--a:1.15s">' + KISI({ x: 0, y: 644, olcek: .38, sevimli: true, cins: 'K', ten: '#F1C7A1', sac: '#8A3E24', sacTip: 'uzun', cubbe: 'avukat', esya: 'canta', flip: true }) + '</g></g>';
  s += golge(532, 690, 44) + golge(606, 694, 44) + golge(1072, 692, 46);
  s += KISI({ x: 532, y: 690, olcek: .57, sevimli: true, cins: 'E', ten: '#E0B08A', sac: '#2A1E18', kiyafet: '#26304A', alt: '#1D2638', esya: 'evrak', ifade: 'rahat' });
  s += KISI({ x: 606, y: 694, olcek: .55, sevimli: true, cins: 'K', ten: '#D9A27E', sac: '#2A1E18', sacTip: 'topuz', cubbe: 'avukat', ifade: 'rahat', flip: true });
  s += KISI({ x: 1072, y: 692, olcek: .56, sevimli: true, cins: 'K', gorunum: 'genc', ten: '#F0CBA8', sac: '#6A3E22', sacTip: 'uzun', cubbe: 'ogrenci', esya: 'kitap', ifade: 'rahat', flip: true });
  /* danışma */
  s += '<g class="mz-defne" data-mz="asistan" role="button" tabindex="0" aria-label="Danışma: Av. Defne ile konuş">' + KISI({ x: 800, y: 712, olcek: .62, sevimli: true, cins: 'K', ten: '#EDC4A2', sac: '#3A241A', sacTip: 'topuz', cubbe: 'avukat', ifade: 'rahat' }) +
    golge(800, 716, 190) + '<path d="M632 612 Q800 590 968 612 L952 716 Q800 734 648 716 Z" fill="url(#mzMasa)"/><path d="M652 632 Q800 612 948 632 L938 704 Q800 720 662 704 Z" fill="url(#mzMasaB)" stroke="#D9AE52" stroke-width="2.5"/><path d="M618 606 Q800 580 982 606 L978 622 Q800 598 622 622 Z" fill="url(#mzMasaU)"/>' +
    '<g transform="translate(690 590)"><path d="M0 -30 h54 v36 h-54z" fill="#20283C"/><path d="M4 -26 h46 v28 h-46z" fill="#8FC4E8"/><path d="M22 6 h10 v8 h-10z" fill="#20283C"/></g><text x="800" y="678" text-anchor="middle" class="mz-dan">DANIŞMA</text></g>' +
    '<defs><linearGradient id="mzMasa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4A2F"/><stop offset="1" stop-color="#3E2216"/></linearGradient><linearGradient id="mzMasaB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E2433"/><stop offset="1" stop-color="#56111C"/></linearGradient><linearGradient id="mzMasaU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5DB95"/><stop offset="1" stop-color="#A67626"/></linearGradient></defs>';
  s += '<g class="mz-toz" fill="#FFF3CC">' + [[620, 480], [700, 420], [760, 520], [860, 460], [930, 530], [560, 560], [1010, 470], [820, 380], [680, 600], [900, 610]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (1.4 + i % 3 * .7) + '" style="--i:' + i + '"/>'; }).join('') + '</g>';
  return s + '</svg>';
};

/* ===================== HOL KATMANI ===================== */
var SELAM = { sabah: 'Günaydın', gunduz: 'İyi günler', aksam: 'İyi akşamlar', gece: 'İyi geceler' };
var masaHTML = function () {
  var P = planYap(), n = P.filter(function (p) { return p.ok; }).length, ilk = P.filter(function (p) { return !p.ok; })[0], S = sureler()[0], p = G.xpHesap(), rol = K.rol || 'ogrenci';
  var c = 2 * Math.PI * 20;
  return '<section class="mz-panel" aria-label="Çalışma masam"><header><div><span class="mz-k">çalışma masam</span><h1>' + SELAM[G.vakit()] + '</h1><small>' + X(((L.UNVAN || {})[rol] || [''])[p.sira] || '') + ' · ' + G.nf(p.xp) + ' XP</small></div>' +
    '<svg class="mz-hlk" viewBox="0 0 48 48" role="img" aria-label="Bugünkü plan: ' + n + ' / ' + P.length + '"><circle cx="24" cy="24" r="20"/><circle class="y" cx="24" cy="24" r="20" style="stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + (c * (1 - n / P.length)).toFixed(1) + '"/><text x="24" y="29" text-anchor="middle">' + n + '/' + P.length + '</text></svg></header>' +
    '<ol class="mz-plan">' + P.map(function (x, i) { return '<li' + (x === (ilk || P[0]) ? ' class="ilk"' : '') + ' style="--i:' + i + '"><button type="button" data-mz-plan="' + i + '"' + (x.ok ? ' class="ok"' : '') + '><i>' + ik(x.ok ? 'tik' : x.k) + '</i><span><b>' + X(x.b) + '</b><small>' + X(x.s) + '</small></span></button></li>'; }).join('') + '</ol>' +
    (S ? '<button type="button" class="mz-uyari' + (S.f <= 3 ? ' acil' : '') + '" data-mz="sure">' + ik('sure') + '<span><b>' + X(S.ad) + '</b> · ' + X(tarih(S.son)) + '</span><em>' + X(kalan(S.f)) + '</em></button>' : '') +
    '<button type="button" class="mz-cta" data-mz-plan="' + (ilk ? P.indexOf(ilk) : 0) + '">' + (ilk ? (n ? 'Plana devam et' : 'Bugüne başla') : 'Plan bitti, bir tur daha') + ik('ok') + '</button></section>';
};
var kartHTML = function () {
  var k = karne(), son = (K.hmgs || []).slice(-1)[0];
  var T = [
    { g: 'ogrenci', c: '#8E2433', i: 'fakulte', t: 'Hukuk Fakültesi Öğrencisi', s: 'Dersler, pratik çalışmalar, kavram ağı', v: k.konu[0] + ' / ' + k.konu[1] + ' konu', o: oran(k.konu[0], k.konu[1]) },
    { g: 'stajyer', c: '#2B3558', i: 'canta', t: 'Stajyer Avukat', s: 'Süre, dilekçe, dosya ve duruşma', v: k.dosya[0] + ' dosya · ' + k.dilekce[0] + ' dilekçe', o: oran(k.dosya[0] + k.dilekce[0], k.dosya[1] + k.dilekce[1]) },
    { g: 'hmgs', c: '#8A621C', i: 'hedef', t: 'HMGS Merkezi', s: 'Deneme, analiz, yanlış defteri', v: son ? son.d + ' / ' + son.n + ' son çalışma' : 'Henüz deneme yok', o: son ? oran(son.d, son.n) : 0 }
  ];
  return T.map(function (x, i) { return '<button type="button" class="mz-kart" data-mz-kart="' + x.g + '" style="--c:' + x.c + ';--i:' + i + '"><i class="mz-mdl">' + ik(x.i) + '</i><span class="mz-km"><b>' + X(x.t) + '</b><small>' + X(x.s) + '</small><span class="mz-cb"><i style="width:' + Math.round(x.o * 100) + '%"></i></span><em>' + X(x.v) + '</em></span><span class="mz-git">' + ik('ok') + '</span></button>'; }).join('');
};
var HEDEF = {
  asistan: function () { G.tamEkran.GIT.asistan(); }, sure: function () { G.usul('sure'); }, hmgs: function () { G.hmgs('pano'); }, analiz: function () { G.hmgs('analiz'); },
  rapor: function () { G.tamEkran.GIT.analiz(); }, kart: { ogrenci: function () { G.tamEkran.GIT.ders(); }, stajyer: function () { G.tamEkran.GIT.stajyer(); }, hmgs: function () { G.hmgs('pano'); } }
};
var bagla = function (kok) {
  kok.addEventListener('click', function (e) {
    var a = e.target.closest('[data-mz-plan]'); if (a) { var p = planYap()[+a.getAttribute('data-mz-plan')]; if (p) p.git(); return; }
    var k = e.target.closest('[data-mz-kart]'); if (k) { HEDEF.kart[k.getAttribute('data-mz-kart')](); return; }
    var z = e.target.closest('[data-mz-ders]'); if (z) { G.hmgs('ogren', z.getAttribute('data-mz-ders')); return; }
    var h = e.target.closest('[data-mz]'); if (h && HEDEF[h.getAttribute('data-mz')]) HEDEF[h.getAttribute('data-mz')]();
  });
  kok.addEventListener('keydown', function (e) { var h = e.target.closest && e.target.closest('g[data-mz]'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); HEDEF[h.getAttribute('data-mz')](); } });
};

/* ===================== HOLÜN ALTI: ÇALIŞMA MASASI ===================== */
var altMasa = function () {
  var H = hafta(), top = H.reduce(function (s, x) { return s + x.n; }, 0), mx = Math.max.apply(null, H.map(function (x) { return x.n; }).concat([10])), S = sureler(), k = karne(), sr = G.EK && G.EK.seri ? G.EK.seri() : { n: 0 };
  var AD = [['konu', 'Konu', 'okunan ya da izlenen'], ['gorev', 'Görev ve yetki', 'çözülen olay'], ['dosya', 'Dosya', 'adım atılan'], ['dilekce', 'Dilekçe', 'denetlenen'], ['moot', 'Moot court', 'savunulan']];
  return '<section class="mz-masa" aria-label="Çalışma durumum"><h2>Çalışma durumum</h2><div class="mz-izg">' +
    '<div class="mz-kutu mz-hf"><h3>Son yedi gün</h3><p>' + (top ? '<b>' + top + '</b> soru çözdün' + (sr.n > 1 ? ' · ' + sr.n + ' gün seri' : '') : 'Bu hafta henüz soru çözmedin.') + '</p><div class="mz-cub" role="img" aria-label="' + X(H.map(function (x) { return x.a + ' ' + x.n; }).join(', ')) + '">' + H.map(function (x) { return '<span' + (x.b ? ' class="b"' : '') + '><em>' + (x.n || '') + '</em><i style="height:' + Math.round(x.n / mx * 100) + '%"></i><small>' + X(x.a) + '</small></span>'; }).join('') + '</div></div>' +
    '<div class="mz-kutu mz-zy"><h3>Güçlendirmen gerekenler</h3><div data-mz-zayif><p>' + ((K.hm || {}).gecmis && K.hm.gecmis.length ? 'Cevapların inceleniyor…' : 'Her dersten birkaç soru çözünce zayıf derslerin burada sıralanır.') + '</p>' + ((K.hm || {}).gecmis && K.hm.gecmis.length ? '' : '<button type="button" class="mz-ince" data-mz="hmgs">HMGS Merkezi\'ne git</button>') + '</div></div>' +
    '<div class="mz-kutu mz-sr"><h3>Süre ajandası</h3>' + (S.length ? '<ul>' + S.slice(0, 4).map(function (x) { return '<li' + (x.f <= 3 ? ' class="acil"' : '') + '><b>' + X(tarih(x.son)) + '</b><span>' + X(x.ad) + (x.d ? ' <small>' + X(x.d) + '</small>' : '') + '</span><em>' + X(kalan(x.f)) + '</em></li>'; }).join('') + '</ul>' : '<p>Usul Masası\'nda hesaplayıp takibe aldığın süreler burada sıralanır.</p>') + '<button type="button" class="mz-ince" data-mz="sure">Süre hesapla</button></div>' +
    '<div class="mz-kutu mz-kr"><h3>Karnem</h3><dl>' + AD.map(function (a) { var v = k[a[0]]; return '<div><dt>' + a[1] + '</dt><dd><span class="mz-cb"><i style="width:' + Math.round(oran(v[0], v[1]) * 100) + '%"></i></span><span><b>' + v[0] + '</b> / ' + v[1] + '</span></dd></div>'; }).join('') + '</dl><button type="button" class="mz-ince" data-mz="rapor">Ayrıntılı rapor</button></div>' +
    '<div class="mz-gs"></div></div></section>';
};
var zayifYaz = function (m) {
  var y = $('[data-mz-zayif]', m); if (!y || !G.hmgsOzet || !((K.hm || {}).gecmis || []).length) return;
  G.hmgsOzet(function (o) {
    if (!y.isConnected) return;
    var Z = Object.keys(o.st).filter(function (d) { return o.st[d].n >= 3; }).map(function (d) { return { d: d, n: o.st[d].n, o: o.st[d].d / o.st[d].n }; }).sort(function (a, b) { return a.o - b.o; }), hep = Z.length; Z = Z.filter(function (z) { return z.o < .7; }).slice(0, 3);
    y.innerHTML = Z.length ? '<ul>' + Z.map(function (z) { return '<li><button type="button" data-mz-ders="' + X(z.d) + '"><span><b>' + X(dersAd(z.d)) + '</b><small>' + z.n + ' soruda</small></span><em class="' + (z.o >= .7 ? 'iyi' : z.o >= .5 ? 'orta' : 'zay') + '">%' + Math.round(z.o * 100) + '</em>' + ik('ok') + '</button></li>'; }).join('') + '</ul>' : hep ? '<p>Çalıştığın ' + hep + ' dersin hepsinde %70 ve üstündesin. Yeni bir derse geçebilirsin.</p><button type="button" class="mz-ince" data-mz="hmgs">HMGS Merkezi\'ne git</button>' : '<p>Bir dersten en az üç soru çözünce sıralama başlar.</p>';
  });
};

/* ===================== KURULUM ===================== */
var kur = function (m) {
  var h = $('.lt-hero', m); if (!h || h.classList.contains('mz')) return;
  baz(); h.classList.add('mz'); h.setAttribute('data-vakit', G.vakit());
  var s = D.createElement('div'); s.className = 'mz-sahne'; s.innerHTML = gokSVG() + salonSVG() + insanSVG(); h.insertBefore(s, h.firstChild);
  var u = $('.lt-ust', h), alt = $('.lt-alt', u);
  u.insertAdjacentHTML('afterbegin', masaHTML());
  if (alt) { alt.classList.add('mz-alt'); alt.innerHTML = kartHTML(); }
  u.insertAdjacentHTML('beforeend', '<button type="button" class="mz-balon" data-mz="asistan"><b>Av. Defne</b>Nereden başlayalım?</button>');
  bagla(h);
  /* fareyle derinlik */
  if (!sakin() && window.matchMedia && matchMedia('(hover:hover)').matches) {
    var K2 = $$('.mz-kat', s), Dr = [5, 0, 12], ist = 0, mx = 0, my = 0;
    h.addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (!ist) ist = requestAnimationFrame(function () { ist = 0; K2.forEach(function (q, i) { if (Dr[i]) q.style.transform = 'translate3d(' + (-mx * Dr[i] * 2).toFixed(1) + 'px,' + (-my * Dr[i] * .5).toFixed(1) + 'px,0)'; }); }); }, { passive: true });
  }
  var kap = $('.lx-kapilar', m), bg = $('.an-bugun', m);
  if (kap && !$('.mz-masa', m)) {
    kap.insertAdjacentHTML('beforebegin', altMasa()); var ms = $('.mz-masa', m); bagla(ms);
    var gs = bg && $('.an-gs', bg); if (gs) $('.mz-gs', ms).appendChild(gs); if (bg) bg.hidden = true;
    var pano = $('.ek-pano', m); if (pano) kap.insertAdjacentElement('afterend', pano);
    zayifYaz(ms);
  }
  /* kanatlar görünüme girince */
  if (!sakin() && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('mz-gor'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.mz-masa,.lt-kanat', m).forEach(function (x) { x.classList.add('mz-bek'); io.observe(x); });
  }
};
var asilCiz = G.ciz;
G.ciz = function () { var r = asilCiz.apply(this, arguments); try { if (G.S && G.S.ekran === 'lobi') kur($('#lx-main')); } catch (e) { setTimeout(function () { throw e; }); } return r; };
if (G.S && G.S.ekran === 'lobi') kur($('#lx-main'));

/* ===================== GEÇİŞLER ===================== */
var kapiE = null, mesgul = false;
var kapi = function (ust, alt, asn) {
  if (!kapiE) { kapiE = D.createElement('div'); kapiE.id = 'mz-kapi'; kapiE.setAttribute('aria-hidden', 'true'); D.body.appendChild(kapiE); }
  kapiE.className = asn ? 'asn' : ''; kapiE.innerHTML = '<i class="l"></i><i class="r"></i><div><b>' + X(ust) + '</b><span>' + X(alt || '') + '</span></div>'; kapiE.hidden = false; void kapiE.offsetWidth; kapiE.classList.add('kap'); return kapiE;
};
var kapiAc = function () { kapiE.classList.remove('kap'); kapiE.classList.add('ac'); setTimeout(function () { kapiE.hidden = true; mesgul = false; D.body.classList.remove('mz-gec'); }, 460); };
var asilSim = G.simAc;
G.simAc = function (baslik, alt) {
  var kapali = $('#lx-sim').hidden, r;
  if (!kapali || sakin() || mesgul) return asilSim.apply(this, arguments);
  mesgul = true; D.body.classList.add('mz-gec'); kapi(baslik, 'Acadex LexLab');
  r = asilSim.apply(this, arguments);
  setTimeout(kapiAc, 430);
  return r;
};
G.asansor = function (katId) {
  var k = katId ? L.KAT.filter(function (x) { return x.id === katId; })[0] : null, git = function () { G.ekran(katId ? 'kat' : 'lobi', katId); window.scrollTo(0, 0); };
  if (sakin() || mesgul) { git(); return; }
  mesgul = true; var su = G.S.ekran === 'kat' ? (L.KAT.filter(function (x) { return x.id === G.S.kat; })[0] || {}).no || 0 : 0, he = k ? k.no : 0, e = kapi(su || 'G', k ? k.ad : 'Giriş holü', true), b = $('b', e), n = su, yon = he > su ? 1 : -1, ara = Math.min(150, 700 / Math.max(1, Math.abs(he - su)));
  setTimeout(function adim() { if (n !== he) { n += yon; b.textContent = n || 'G'; b.classList.remove('d'); void b.offsetWidth; b.classList.add('d'); setTimeout(adim, ara); return; } git(); setTimeout(kapiAc, 200); }, 380);
};
G.masa = { sayac: sayac, baz: baz, planYap: planYap, sureler: sureler, karne: karne, hafta: hafta, sonDers: sonDers, kalan: kalan };
})();
