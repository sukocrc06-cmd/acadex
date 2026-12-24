/* ===================== ACADEX CAD · 4 KATLI ÖRNEK PROJE (cad/yapi/yapi-ornek.js), 25.12.2026 =====================
   "Çınar Apartmanı": zeminde kafe, kitabevi ve apartman girişi; üstte üç normal kat, kat başına iki 2+1 daire (18 × 13 m).
   Planlar model alanında yan yana durur; d.yapi her planı bir kata bağlar. Mobilyalar 2B sembol bloklarıdır, 3B'de adına göre modele döner. */
(function (W) {
'use strict';
var C = W.CAD; if (!C || !C.uc3b) return;
var R = function (x, y, w, h) { return { tip: 'pline', k: '0', kapali: true, p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }; }, O = function (x, y, r) { return { tip: 'circle', k: '0', cx: x, cy: y, r: r }; }, L = function (a, b, c, d) { return { tip: 'line', k: '0', x1: a, y1: b, x2: c, y2: d }; };
var T0 = { tip: 'line', k: '0' }; void T0;
var S = function (x, y, a) { a = a || 0; var c = Math.cos(a), s = Math.sin(a); return { tip: 'pline', k: '0', kapali: true, p: [[-21, -21], [21, -21], [21, 21], [-21, 21]].map(function (p) { return [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]; }) }; };
/* sembol kütüphanesi (cm; merkez taban noktası, nesnenin SIRTI +y yönünde) */
var BLOK = {
  'KOLTUK-3': [R(-110, -45, 220, 90), R(-110, 22, 220, 23), R(-110, -45, 20, 67), R(90, -45, 20, 67), L(-30, -45, -30, 22), L(30, -45, 30, 22)],
  'KOLTUK-1': [R(-43, -42, 86, 84), R(-43, 20, 86, 22), R(-43, -42, 16, 62), R(27, -42, 16, 62)],
  'SEHPA': [R(-55, -30, 110, 60), R(-50, -25, 100, 50)],
  'TV-UNITE': [R(-90, -20, 180, 40), R(-65, 8, 130, 6)],
  'HALI': [R(-140, -95, 280, 190), R(-130, -85, 260, 170)],
  'YEMEK-MASASI-6': [R(-80, -45, 160, 90), S(-50, 68), S(0, 68), S(50, 68), S(-50, -68), S(0, -68), S(50, -68)],
  'YEMEK-MASASI-4': [R(-60, -40, 120, 80), S(-30, 62), S(30, 62), S(-30, -62), S(30, -62)],
  'YATAK-CIFT': [R(-80, -100, 160, 200), R(-70, 55, 62, 36), R(8, 55, 62, 36), L(-80, 40, 80, 40), R(-132, 58, 46, 40), R(86, 58, 46, 40)],
  'YATAK-TEK': [R(-50, -100, 100, 200), R(-38, 58, 76, 34), L(-50, 40, 50, 40)],
  'GARDIROP-220': [R(-110, -30, 220, 60), L(-110, -30, 110, 30), L(-110, 30, 110, -30)],
  'GARDIROP-160': [R(-80, -30, 160, 60), L(-80, -30, 80, 30), L(-80, 30, 80, -30)],
  'CALISMA-MASASI': [R(-60, -5, 120, 60), S(0, -35)],
  'MUTFAK-TEZGAH-300': [R(-150, -30, 300, 60), R(-95, -18, 55, 38), O(45, -8, 9), O(70, -8, 9), O(45, 14, 9), O(70, 14, 9)],
  'BUZDOLABI': [R(-35, -35, 70, 70), L(-35, -28, 35, -28)],
  'KLOZET': [R(-20, 12, 40, 20), { tip: 'ellipse', k: '0', cx: 0, cy: -10, rx: 18, ry: 23, rot: 0 }],
  'LAVABO': [R(-35, -24, 70, 48), { tip: 'ellipse', k: '0', cx: 0, cy: -2, rx: 24, ry: 16, rot: 0 }],
  'DUS-90': [R(-45, -45, 90, 90), L(-45, -45, 45, 45), L(-45, 45, 45, -45), O(0, 0, 5)],
  'CAMASIR-MAK': [R(-30, -30, 60, 60), O(0, 0, 18)],
  'VESTIYER': [R(-60, -20, 120, 40), L(-60, -20, 60, 20)],
  'KAFE-MASA': [O(0, 0, 35), S(-60, 0), S(60, 0)],
  'KAFE-MASA-4': [R(-40, -40, 80, 80), S(-62, 0), S(62, 0), S(0, 62), S(0, -62)],
  'BAR-TEZGAH-360': [R(-180, -35, 360, 70), L(-180, -10, 180, -10), R(60, -4, 70, 32)],
  'KITAP-RAFI-200': [R(-100, -17, 200, 34), L(-50, -17, -50, 17), L(0, -17, 0, 17), L(50, -17, 50, 17)],
  'KITAP-MASASI': [R(-75, -45, 150, 90), R(-65, -35, 40, 28), R(-15, -35, 40, 28), R(30, -10, 36, 40)],
  'KASA-BANKO-180': [R(-90, -35, 180, 70), R(-30, -5, 40, 30)],
  'POSTA-KUTUSU': [R(-60, -10, 120, 20)],
  'SAKSI': [O(0, 0, 22), O(0, 0, 34)],
  'BALKON-SETI': [O(0, 0, 28), S(-52, 0), S(52, 0)]
};
var yap = function () {
  var d = C.yeniBelge({ ad: 'Çınar Apartmanı · dükkân + konut (4 kat)', profil: 'mimari', ders: 'Mimari Proje IV · örnek', birim: 'cm' }), kat = function (a) { return C.mimariKatman(d, a); }, MOB = 'MOBILYA', BAL = 'BALKON';
  d.katman.push({ ad: MOB, renk: '#9FB4C8', tip: 'surekli', kal: .13, gorunur: true, kilit: false }, { ad: BAL, renk: '#8FD0A8', tip: 'surekli', kal: .25, gorunur: true, kilit: false }, { ad: 'CATI', renk: '#C9A27A', tip: 'surekli', kal: .25, gorunur: true, kilit: false });
  Object.keys(BLOK).forEach(function (a) { d.bloklar[a] = { ad: a, baz: [0, 0], v: C.kopya(BLOK[a]).map(function (e, i) { e.id = 'B' + i; return e; }), att: [] }; });
  var ARA = 2600, mahaller = [], X = 0;                    /* planlar 26 m arayla */
  var P = function (x, y) { return [X + x, y]; }, ay = 1;   /* ay = −1: sağ daire (x → 1800 − x) */
  var m = function (x) { return ay < 0 ? 1800 - x : x; };
  var duvar = function (p, t, kap, malz) { return C.ekle(d, { tip: 'duvar', k: kat('DUVAR'), p: p.map(function (q) { return P(m(q[0]), q[1]); }), t: t, hiza: 'o', kapali: !!kap, malz: malz || 'gazbeton' }); };
  var yer = function (w, x, y) { var s = 0, en = null, n = w.p.length; for (var i = 0; i < (w.kapali ? n : n - 1); i++) { var a = w.p[i], b = w.p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = ((X + x - a[0]) * dx + (y - a[1]) * dy) / l, u = Math.abs((X + x - a[0]) * dy - (y - a[1]) * dx) / l; if (t >= 0 && t <= l && (!en || u < en.u)) en = { u: u, s: s + t, d: [dx / l, dy / l] }; s += l; } return en; };
  /* yon: kapının açıldığı taraf için hedef nokta [x, y]; mente: menteşe tarafı noktası */
  var kapi = function (w, x, y, gen, tar, o) { x = m(x); var e = yer(w, x, y), nx = -e.d[1], ny = e.d[0], hx = m(tar[0]) - x, hy = tar[1] - y; return C.ekle(d, Object.assign({ tip: 'kapi', k: kat('KAPI'), duvar: w.id, s: e.s, gen: gen, yon: nx * hx + ny * hy >= 0 ? 1 : -1, mt: 'sol', tur: 'tek' }, o || {})); };
  var pen = function (w, x, y, gen, den, ust, o) { var e = yer(w, m(x), y); return C.ekle(d, Object.assign({ tip: 'pencere', k: kat('PENCERE'), duvar: w.id, s: e.s, gen: gen, tur: gen > 90 ? 'cift' : 'tek', den: den, ust: ust }, o || {})); };
  var mob = function (b, x, y, a) { C.ekle(d, { tip: 'insert', k: MOB, blok: b, x: X + m(x), y: y, s: 1, a: ay < 0 ? (360 - (a || 0)) % 360 : a || 0 }); };
  var mahal = function (x, y, ad, z) { mahaller.push({ x: X + m(x), y: y, ad: ad, zemin: z }); };
  var kolon = function (x, y, b, h) { C.ekle(d, { tip: 'kolon', k: kat('KOLON'), x: X + m(x), y: y, b: b, h2: h, a: 0 }); };
  var yaziEk = function (x, y, h, t) { C.ekle(d, { tip: 'text', k: 'YAZI', x: X + x, y: y, h: h, m: t, a: 0, hz: 'o' }); };
  var cekirdek = function (n, H) {
    ay = 1; var c = duvar([[700, 1300], [700, 608], [1100, 608], [1100, 1300]], 20, false, 'betonarme'); duvar([[968, 780], [968, 1300]], 15, false, 'betonarme'); var a = duvar([[968, 780], [1100, 780]], 15, false, 'betonarme'); duvar([[968, 965], [1100, 965]], 15, false, 'betonarme');
    kapi(a, 1034, 780, 90, [1034, 700], { cins: 'asansor' }); C.ekle(d, { tip: 'merdiven', k: kat('MERDIVEN'), x: X + 960, y: 780, a: 90, gen: 120, n: n, g: 28, r: H / n, tur: 'u', bos: 10 });
    [[0, 0], [520, 0], [1280, 0], [1800, 0], [0, 470], [520, 470], [1280, 470], [1800, 470], [0, 860], [520, 860], [1280, 860], [1800, 860], [0, 1300], [460, 1300], [1340, 1300], [1800, 1300]].forEach(function (q) { var ic = q[0] > 0 && q[0] < 1800 && q[1] > 0 && q[1] < 1300; kolon(q[0], q[1], ic ? 30 : 25, ic ? 30 : 25); });
    mahal(830, 700, 'Kat holü', 'Mermer'); mahal(1034, 870, 'Asansör', 'Granit'); mahal(1034, 1130, 'Tesisat şaftı', 'Beton'); return c;
  };
  var aks = function (ad) { ['A', 'B', 'C', 'D'].forEach(function (h, i) { var x = [0, 520, 1280, 1800][i]; C.ekle(d, { tip: 'line', k: kat('AKS'), x1: X + x, y1: -330, x2: X + x, y2: 1450 }); C.ekle(d, { tip: 'circle', k: 'AKS', cx: X + x, cy: 1480, r: 30 }); C.ekle(d, { tip: 'text', k: 'AKS', x: X + x, y: 1466, h: 28, m: h, a: 0, hz: 'o' }); }); [0, 470, 860, 1300].forEach(function (y, i) { C.ekle(d, { tip: 'line', k: 'AKS', x1: X - 160, y1: y, x2: X + 1950, y2: y }); C.ekle(d, { tip: 'circle', k: 'AKS', cx: X - 190, cy: y, r: 30 }); C.ekle(d, { tip: 'text', k: 'AKS', x: X - 190, y: y - 14, h: 28, m: String(i + 1), a: 0, hz: 'o' }); }); yaziEk(900, -430, 48, ad); };

  /* ================= ZEMİN KAT (H = 400) ================= */
  aks('ZEMİN KAT PLANI  1/100'); var D0 = duvar([[0, 0], [1800, 0], [1800, 1300], [0, 1300]], 25, true, 'tugla'), c0 = cekirdek(24, 400);
  [1, -1].forEach(function (s) { ay = s; var g = duvar([[780, 0], [780, 608]], 20, false, 'tugla'); void g;
    pen(D0, 190, 0, 300, 20, 300, { cins: 'vitrin' }); pen(D0, 640, 0, 210, 20, 300, { cins: 'vitrin' }); kapi(D0, 445, 0, 105, [445, 200], { cins: 'dukkan', yuk: 240 }); pen(D0, 0, 235, 320, 20, 300, { cins: 'vitrin' }); pen(D0, 0, 665, 270, 20, 300, { cins: 'vitrin' });
    var a = duvar([[0, 860], [700, 860]], 12), b = duvar([[460, 860], [460, 1300]], 12), h = duvar([[460, 1075], [700, 1075]], 10); kapi(a, 300, 860, 90, [300, 1000]); kapi(a, 580, 860, 80, [580, 960]); kapi(b, 460, 1190, 80, [560, 1190]); pen(D0, 0, 1080, 140, 170, 270); pen(D0, 230, 1300, 180, 170, 270); pen(D0, 580, 1300, 60, 200, 270, { tur: 'tek' }); void h; });
  ay = 1; kapi(D0, 900, 0, 190, [900, 200], { tur: 'cift', cins: 'giris', yuk: 270 }); kapi(c0, 900, 608, 160, [900, 700], { tur: 'cift', cins: 'cam', yuk: 240 }); pen(D0, 835, 1300, 130, 200, 320);
  mahal(300, 300, 'Kafe', 'Terrazzo'); mahal(230, 1080, 'Hazırlık mutfağı', 'Seramik'); mahal(580, 960, 'WC', 'Fayans'); mahal(580, 1190, 'Depo', 'Beton'); mahal(900, 300, 'Apartman girişi', 'Mermer');
  mahal(1500, 300, 'Kitabevi', 'Meşe parke'); mahal(1570, 1080, 'Kitap deposu', 'Beton'); mahal(1220, 960, 'WC personel', 'Fayans'); mahal(1220, 1190, 'Ofis', 'Laminat parke');
  mob('BAR-TEZGAH-360', 250, 700, 0); mob('KAFE-MASA-4', 170, 190, 0); mob('KAFE-MASA-4', 170, 440, 0); mob('KAFE-MASA-4', 370, 330, 45); mob('KAFE-MASA', 640, 130, 90); mob('KAFE-MASA', 640, 330, 90); mob('KAFE-MASA', 640, 540, 90); mob('SAKSI', 60, 60, 0); mob('SAKSI', 725, 60, 0); mob('SAKSI', 725, 800, 0);
  mob('MUTFAK-TEZGAH-300', 200, 1252, 0); mob('BUZDOLABI', 410, 1250, 0); mob('KLOZET', 640, 1035, 0); mob('LAVABO', 520, 1040, 0); mob('GARDIROP-160', 600, 1262, 0);
  mob('POSTA-KUTUSU', 1000, 400, 270); mob('SAKSI', 830, 80, 0); mob('SAKSI', 970, 80, 0);
  [1090, 1310].forEach(function (x) { mob('KITAP-RAFI-200', x + 10, 832, 0); }); mob('KITAP-RAFI-200', 1047, 330, 90); mob('KITAP-RAFI-200', 1047, 550, 90); mob('KITAP-MASASI', 1300, 300, 0); mob('KITAP-MASASI', 1520, 300, 0); mob('KITAP-MASASI', 1410, 560, 0); mob('KASA-BANKO-180', 1690, 640, 270); mob('KOLTUK-1', 1690, 160, 215); mob('SAKSI', 1740, 60, 0);
  mob('KITAP-RAFI-200', 1450, 1268, 0); mob('KITAP-RAFI-200', 1690, 1268, 0); mob('KLOZET', 1160, 1035, 0); mob('LAVABO', 1280, 1040, 0); mob('CALISMA-MASASI', 1230, 1230, 0);

  /* ================= NORMAL KATLAR (H = 310) ================= */
  for (var kk = 1; kk <= 3; kk++) { X = ARA * kk; ay = 1; aks(kk + '. KAT PLANI  1/100'); var Dn = duvar([[0, 0], [1800, 0], [1800, 1300], [0, 1300]], 25, true, 'tugla'), cn = cekirdek(18, 310); duvar([[900, 0], [900, 608]], 20, false, 'tugla'); ay = 1; pen(Dn, 835, 1300, 130, 60, 230);
    [1, -1].forEach(function (s) { ay = s; var w1 = duvar([[0, 470], [900, 470]], 12), w2 = duvar([[330, 470], [330, 860]], 10), w3 = duvar([[0, 860], [700, 860]], 12), w4 = duvar([[460, 860], [460, 1300]], 10), w5 = duvar([[520, 0], [520, 470]], 12), n = (kk - 1) * 2 + (s > 0 ? 1 : 2);
      kapi(cn, 700, 695, 95, [600, 695], { cins: 'daire' }); kapi(w1, 425, 470, 90, [425, 300]); kapi(w1, 790, 470, 90, [790, 300]); kapi(w2, 330, 700, 85, [200, 700]); kapi(w3, 392, 860, 85, [392, 1000]); kapi(w3, 580, 860, 80, [580, 1000]);
      kapi(Dn, 250, 0, 260, [250, 200], { tur: 'surgu', cins: 'balkon', yuk: 235 }); pen(Dn, 710, 0, 190, 45, 235); pen(Dn, 0, 235, 150, 90, 235); pen(Dn, 0, 640, 140, 105, 235); pen(Dn, 0, 1080, 150, 90, 235); pen(Dn, 230, 1300, 170, 90, 235); pen(Dn, 580, 1300, 60, 150, 235, { tur: 'tek' });
      C.ekle(d, { tip: 'pline', k: BAL, kapali: true, p: [[40, -12.5], [460, -12.5], [460, -162.5], [40, -162.5]].map(function (q) { return P(m(q[0]), q[1]); }) });
      mahal(250, 230, 'Salon · D' + n, 'Meşe parke'); mahal(710, 230, 'Yatak odası · D' + n, 'Meşe parke'); mahal(160, 660, 'Mutfak · D' + n, 'Seramik'); mahal(230, 1080, 'Çocuk odası · D' + n, 'Meşe parke'); mahal(580, 1080, 'Banyo · D' + n, 'Fayans'); mahal(520, 700, 'Antre · D' + n, 'Mermer');
      mob('HALI', 215, 215, 90); mob('KOLTUK-3', 72, 240, 90); mob('KOLTUK-1', 200, 70, 200); mob('SEHPA', 200, 240, 90); mob('TV-UNITE', 395, 210, 270); mob('SAKSI', 455, 60, 0); mob('YEMEK-MASASI-4', 200, 400, 0);
      mob('YATAK-CIFT', 770, 235, 270); mob('GARDIROP-220', 652, 432, 0); mob('SAKSI', 575, 60, 0); mob('MUTFAK-TEZGAH-300', 175, 822, 0); mob('BUZDOLABI', 285, 515, 270); mob('YEMEK-MASASI-4', 125, 590, 0);
      mob('YATAK-TEK', 75, 1180, 0); mob('CALISMA-MASASI', 230, 1240, 0); mob('GARDIROP-160', 418, 1170, 270); mob('DUS-90', 640, 1240, 0); mob('KLOZET', 500, 1010, 90); mob('LAVABO', 495, 1110, 90); mob('CAMASIR-MAK', 500, 1255, 0); mob('VESTIYER', 520, 832, 0); mob('BALKON-SETI', 150, -90, 0); mob('SAKSI', 430, -130, 0); });
    ay = 1; }
  /* ================= ÇATI PLANI (bilgi) ================= */
  X = ARA * 4; ay = 1; C.ekle(d, { tip: 'pline', k: 'CATI', kapali: true, p: [[-12.5, -12.5], [1812.5, -12.5], [1812.5, 1312.5], [-12.5, 1312.5]].map(function (q) { return P(q[0], q[1]); }) }); C.ekle(d, { tip: 'pline', k: 'CATI', kapali: true, p: [[12.5, 12.5], [1787.5, 12.5], [1787.5, 1287.5], [12.5, 1287.5]].map(function (q) { return P(q[0], q[1]); }) }); C.ekle(d, { tip: 'pline', k: 'CATI', kapali: true, p: [[690, 770], [1110, 770], [1110, 1312], [690, 1312]].map(function (q) { return P(q[0], q[1]); }) }); yaziEk(900, -430, 48, 'ÇATI PLANI  1/100'); yaziEk(900, 1020, 26, 'Merdiven ve asansör kulesi'); yaziEk(300, 640, 24, '%2 eğim'); yaziEk(1500, 640, 24, '%2 eğim');

  /* mahal sınırları: T birleşiminde bulunamayan oda için açık duvarın yönünü çevir (cad-3b.js ornekYap ile aynı çare) */
  var bulunan = function () { return mahaller.filter(function (q) { return C.odaSinir(d, q.x, q.y); }).length; }, uz = function (p) { var s = 0; for (var i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  var cevir = function (w) { var l = uz(w.p); w.p.reverse(); d.v.forEach(function (o) { if (o.duvar === w.id) { o.s = l - o.s; if (o.tip === 'kapi') { o.yon = -(o.yon || 1); o.mt = o.mt === 'sag' ? 'sol' : 'sag'; } } }); C.surum = (C.surum || 0) + 1; };
  void cevir; void bulunan;
  mahaller.forEach(function (q, i) { var s = C.odaSinir(d, q.x, q.y); if (!s) { (d._eksik = d._eksik || []).push(q.ad); return; } C.ekle(d, { tip: 'mahal', k: kat('MAHAL'), x: q.x, y: q.y, sinir: s, no: String(i + 1).padStart(2, '0'), ad: q.ad, zemin: q.zemin, h: 14 }); });
  d.yapi = { katlar: [0, 1, 2, 3].map(function (i) { return { ad: i ? i + '. kat' : 'Zemin kat', bolge: [ARA * i - 260, -400, ARA * i + 2060, 1420], taban: [ARA * i + 900, 650], H: i ? 3.1 : 4, tekrar: 1 }; }), cati: 'duz', malz: {}, sinif: {} };
  d.aktif = 'DUVAR'; return d;
};
var O_ = C.uc3b.ORNEK, eski = {}; Object.keys(O_).forEach(function (k) { eski[k] = O_[k]; delete O_[k]; });
O_.apartman = { ad: 'Örnek proje: Çınar Apartmanı (4 kat, dükkân + 6 daire)', ders: 'Mimari Proje IV · örnek', yap: yap }; Object.keys(eski).forEach(function (k) { O_[k] = eski[k]; });
})(window);
