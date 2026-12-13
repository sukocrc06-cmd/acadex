/* ===================== ACADEX CAD · ACADIA KOMUT AJANI (13.12.2026) =====================
   Öğrenci tek satır yazar, Acadia CAD'de yapar: "salonun kuzey duvarını kaldır", "mutfağa 2 pencere ekle",
   "pencereyi 150 yap", "kapının yönünü çevir", "duvarları 25 cm yap", "salonu doğuya 1 m büyüt",
   "bütün kapıları seç", "MOBILYA katmanını gizle", "salonu ölçülendir", "kaydet", "3B aç"…
   - DİL: Türkçe katlama (ı→i, ş→s…), yazım hatası düzeltme (pncere → pencere), zincir ("…, sonra …", "… ve …").
   - HEDEF ÇÖZÜCÜ: tür (duvar/kapı/pencere/kolon/mahal/…) + yer (salonun / salondaki / salona / X ile Y arasındaki)
     + yön (kuzey…batı, sağdaki…) + seçili / son / bunu / bütün / 2. / en uzun / kimlik (DUVAR-12).
     Duvar "parçası": kapalı kabuk duvarının yalnız o odaya bakan bölümü (oda sınırı kenarıyla örtüşen aralık).
   - EYLEMLER: sil · ekle · taşı · kopyala · döndür · aynala · ölçekle · boyut (genişlik/kalınlık/uzunluk) · oda büyüt
     (duvar parçasını öteler, bağlı duvarlar uzar) · tür/malzeme/renk/çizgi tipi · adlandır · tara · ölçülendir · yazı
     · seç · katman · görünüm · mod · kaydet/dışa aktar · pafta · 3B · kontrol · bilgi (kaç, alan) · bütün komutlar.
   - GÜVENLİK: çizimi yalnız yerel motor değiştirir (C.islem, tek adım geri alınır). Toplu ya da yıkıcı iş (6+ nesne silme,
     30+ nesne, bütün çizim) önce yeşil/kırmızı önizleme + Uygula/Vazgeç. Bulut yalnız serbest cümleyi bu motorun anladığı
     kalıp cümlelere ÇEVİRİR (acadia-mimar action 'komut'); çevrilen cümleler yine yerel denetimden geçer.
   - Anlaşılmayan istek diğer katmanlara geçer: çizim ajanı (acadia-ciz), doğrama bilgisi, detay motoru, çekirdek, bulut.
   Komut satırına da doğrudan yazılabilir (K.ozel): "salona pencere ekle". Test: tests/acadia-komut.js (300+ cümle). */
(function () {
'use strict';
var W = window, C = W.CAD, U = W.CUI, K = W.CKOM, A = W.CAPP || {}, D = W.document;
if (!C || !U || !K || !C.duvarNokta || !C.duvarAg) return;
var G = C.G, KM = W.CAKOMUT = { surum: 1 };
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1]]; }, add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, mul = function (a, k) { return [a[0] * k, a[1] * k]; };
var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1]; }, cross = function (a, b) { return a[0] * b[1] - a[1] * b[0]; }, len = function (a) { return Math.hypot(a[0], a[1]); };
var unit = function (a) { var l = len(a) || 1; return [a[0] / l, a[1] / l]; };
var cmB = function (x) { return C.cmBirim(U.d, x); }, bCm = function (x) { return C.birimCm(U.d, x); };
var yuvar = function (x) { return Math.round(x * 10) / 10; };
var fcm = function (x) { var c = bCm(x); return c >= 100 ? String(yuvar(c / 100)).replace('.', ',') + ' m' : Math.round(c) + ' cm'; };

/* =============================== 1. DİL =============================== */
var katla = function (s) { return String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/û/g, 'u').replace(/[’`´]/g, "'"); };
KM.katla = katla;
/* sözlük: yazım hatası düzeltmede hedef kökler (önce önek eşleşmesi aranır, sonra 1 harf uzaklık) */
var SOZ = ['pencere', 'kapi', 'duvar', 'kolon', 'mahal', 'merdiven', 'katman', 'olcu', 'yazi', 'cizgi', 'tarama', 'kaldir', 'ekle', 'yerlestir', 'tasi', 'kaydir',
  'kopyala', 'dondur', 'aynala', 'buyut', 'kucult', 'genislet', 'daralt', 'uzat', 'kisalt', 'kalinlastir', 'incelt', 'olculendir', 'degistir', 'adlandir',
  'gizle', 'goster', 'kilitle', 'yakinlas', 'uzaklas', 'salon', 'mutfak', 'banyo', 'yatak', 'koridor', 'kuzey', 'guney', 'dogu', 'bati', 'secili', 'hepsini',
  'butun', 'buyuk', 'kucuk', 'uzun', 'kisa', 'kalinlik', 'yatay', 'dikey', 'genislik', 'olustur', 'temizle', 'ortasina', 'arasindaki', 'sectigim', 'tumunu',
  'sagdaki', 'soldaki', 'ustteki', 'alttaki', 'yukari', 'asagi', 'disari', 'iceri', 'derece', 'santim', 'metre', 'olcekle', 'cevir', 'menteseyi', 'mentese',
  'surgulu', 'kanatli', 'tugla', 'gazbeton', 'betonarme', 'alcipan', 'kaydet', 'katmanini', 'katmana', 'yonetmelik', 'kontrol', 'pafta', 'goruntule',
  'yakinlastir', 'uzaklastir', 'kopyasini', 'acilis', 'giris', 'balkon', 'antre', 'ebeveyn', 'cocuk', 'calisma', 'yemek', 'oturma', 'lavabo', 'tuvalet',
  'cizdigim', 'cizilen', 'cizim', 'doldur', 'ekledigim', 'kopyalayarak', 'aynalayarak', 'acilir', 'dondurerek', 'yanina', 'kose', 'garaj', 'depo', 'ofis', 'kiler', 'teras', 'olmali'];
var lev = function (a, b) { var m = a.length, n = b.length, r = [], i, j; for (j = 0; j <= n; j++) r[j] = j; for (i = 1; i <= m; i++) { var p = r[0]; r[0] = i; for (j = 1; j <= n; j++) { var t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return r[n]; };
var duzelt = function (tok) {
  if (tok.length < 5 || /\d/.test(tok)) return tok;
  for (var i = 0; i < SOZ.length; i++) if (tok.indexOf(SOZ[i]) === 0 || SOZ[i].indexOf(tok) === 0) return tok;
  for (var j = 0; j < SOZ.length; j++) { var w = SOZ[j]; if (w.length < 5 || tok[0] !== w[0]) continue;
    var yum = { k: 'g', t: 'd', p: 'b', c: 'c' }[w[w.length - 1]]; if (yum && tok.slice(0, w.length - 1) === w.slice(0, -1) && tok[w.length - 1] === yum) return tok; /* ünsüz yumuşaması: mutfağı, kalınlığı */
    if (tok.length >= w.length && lev(tok.slice(0, w.length), w) <= 1) return w + tok.slice(w.length);
    if (tok.length >= w.length - 1 && lev(tok.slice(0, w.length - 1), w) <= 1) return w + tok.slice(w.length - 1);
    if (lev(tok.slice(0, w.length + 1), w) <= 1 && tok.length > w.length) return w + tok.slice(w.length + 1); }
  return tok;
};
var normal = function (metin) {
  var ham = String(metin || '').trim(), t = katla(ham).replace(/["“”«»]/g, '"').replace(/\s+/g, ' ');
  /* tırnak içi korunur (yazı/ad) */
  var tir = []; t = t.replace(/"([^"]*)"|'([^']{2,})'/g, function (m, a, b) { tir.push(a != null ? a : b); return ' __t' + String.fromCharCode(96 + tir.length) + ' '; });
  t = t.split(' ').map(function (w) { var m = /^([a-z]+)(.*)$/.exec(w); return m ? duzelt(m[1]) + m[2] : w; }).join(' ').replace(/\s+/g, ' ').trim();
  var hamTir = []; String(metin || '').replace(/["“”«»]([^"“”«»]*)["“”«»]|'([^']{2,})'/g, function (m, a, b) { hamTir.push(a != null ? a : b); });
  return { ham: ham, t: t, tir: hamTir.length ? hamTir : tir };
};
KM.normal = normal;
/* sayılar: değer + birim (m, cm, mm, derece, kat, yüzde) */
var SAYI_RE = /(-?\d+(?:[.,]\d+)?)\s*(metre|mt|m(?![a-z])|santim|cm|mm|derece|°|kat(?:i|ina|la)?\b|x\b)?/g;
var sayilar = function (t) {
  var out = [], m, s = t.replace(/(\d)\s*[x×*]\s*(\d)/g, '$1 x $2').replace(/%\s*(\d+(?:[.,]\d+)?)/g, '$1 yuzde ').replace(/(-?\d+(?:[.,]\d+)?)\s*;\s*(-?\d+(?:[.,]\d+)?)/g, ' ');
  s = s.replace(/\b(\d+)\.\s*(?=[a-z])/g, ' '); /* sıra sayısı (2. pencere) sayı değildir */
  s = s.replace(/(\d)\s*\+\s*(\d)/g, ' ');
  SAYI_RE.lastIndex = 0;
  while ((m = SAYI_RE.exec(s))) {
    var v = parseFloat(m[1].replace(',', '.')), b = m[2] || '', son = s.slice(m.index + m[0].length, m.index + m[0].length + 8);
    if (/^yuzde/.test(son.trim())) b = 'yuzde';
    b = /^(metre|mt|m)$/.test(b) ? 'm' : /^(santim|cm)$/.test(b) ? 'cm' : b === 'mm' ? 'mm' : /derece|°/.test(b) ? 'derece' : /^kat/.test(b) ? 'kat' : b === 'x' ? 'x' : b;
    out.push({ v: v, b: b || null });
  }
  return out;
};
var uzCm = function (n) { if (!n) return null; if (n.b === 'm') return n.v * 100; if (n.b === 'mm') return n.v / 10; if (n.b === 'cm') return n.v; return Math.abs(n.v) < 10 ? n.v * 100 : n.v; };
var koordinatlar = function (t) { var out = [], m, re = /(-?\d+(?:[.,]\d+)?)\s*;\s*(-?\d+(?:[.,]\d+)?)/g; while ((m = re.exec(t))) out.push([parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))]); return out; };
KM.sayilar = sayilar;

/* =============================== 2. SÖZLÜK =============================== */
/* nesne türleri (katlanmış metinde kök) */
var TUR = [
  ['pencere', /\bpencere/], ['kapi', /\bkapi(?!t)/], ['duvar', /\bduvar/], ['kolon', /\bkolon/], ['merdiven', /\bmerdiven/], ['aks', /\baks(?:\b|l|i\b|in|a\b)/],
  ['kot', /\bkot(?:\b|u\b|lar|un)/], ['mahal', /\b(?:mahal|oda(?!k)|odalar|hacim|mekan)/], ['olcu', /\bolcu(?!len|lendir|ye)|\bolculer/], ['yazi', /\byazi(?!m)/],
  ['tarama', /\btarama/], ['cizgi', /\bcizgi/], ['daire', /\b(?:daire(?!\s*tasla)|cember)/], ['blok', /\bblok/], ['yay', /\byay(?:\b|i\b|lar)/]
];
var TUR_TIP = { pencere: ['pencere'], kapi: ['kapi'], duvar: ['duvar'], kolon: ['kolon'], merdiven: ['merdiven'], aks: ['aks'], kot: ['kot'], mahal: ['mahal'], olcu: ['dim'],
  yazi: ['text', 'mtext'], tarama: ['hatch'], cizgi: ['line', 'pline'], daire: ['circle'], blok: ['insert'], yay: ['arc'] };
var TUR_AD = { pencere: 'pencere', kapi: 'kapı', duvar: 'duvar', kolon: 'kolon', merdiven: 'merdiven', aks: 'aks', kot: 'kot', mahal: 'mahal', olcu: 'ölçü', yazi: 'yazı', tarama: 'tarama', cizgi: 'çizgi', daire: 'daire', blok: 'blok', yay: 'yay' };
var YON = { kuzey: [0, 1], guney: [0, -1], dogu: [1, 0], bati: [-1, 0] };
/* hareket yönü (yönelme hâli): sağa, kuzeye… */
var HAREKET = [[/\b(saga|sag tarafa|doguya|ileri)\b/, [1, 0]], [/\b(sola|sol tarafa|batiya)\b/, [-1, 0]], [/\b(yukari|yukariya|kuzeye|uste)\b/, [0, 1]], [/\b(asagi|asagiya|guneye|alta)\b/, [0, -1]]];
/* konum yönü: kuzey duvarı, sağdaki, üstteki… */
var KONUM = [[/\bkuzey(?!e)|\bust(?:teki|\b)|\barka(?:daki)?\b/, [0, 1]], [/\bguney(?!e)|\balt(?:taki|\b)|\bondeki\b|\bon cephe/, [0, -1]], [/\bdogu(?!ya)|\bsag(?:daki|\b)(?!a)/, [1, 0]], [/\bbati(?!ya)|\bsol(?:daki|\b)(?!a)/, [-1, 0]]];
var RENK = { kirmizi: '#E5544A', mavi: '#2F6BFF', yesil: '#1F9D63', sari: '#F2C94C', turuncu: '#F2994A', mor: '#9B51E0', beyaz: '#FFFFFF', siyah: '#000000', gri: '#9AA3B2', pembe: '#EB6FA8', kahverengi: '#8D5A3B', lacivert: '#1E2A78', turkuaz: '#2EC4C9' };
var DESEN = [[/parke|ahsap|lamine/, 'AHSAP'], [/seramik|fayans|karo|granit/, 'ANSI37'], [/beton(?!arme)/, 'BETON'], [/betonarme/, 'BETONARME'], [/tugla/, 'TUGLA'], [/gazbeton|bims/, 'GAZBETON'],
  [/yalitim|izolasyon/, 'YALITIM'], [/toprak|zemin/, 'TOPRAK'], [/dolu|kati|siyah/, 'KATI'], [/yatay/, 'YATAY'], [/capraz/, 'ANSI37']];
var ODA_KOK = ['garaj', 'balkon', 'koridor', 'antre', 'depo', 'ofis', 'kiler', 'teras', 'calisma odasi', 'ebeveyn', 'cocuk odasi', 'yemek odasi', 'oturma odasi', 'lavabo', 'tuvalet', 'giyinme', 'camasir', 'salon', 'mutfak', 'banyo', 'yatak odasi', 'hol'];
var SIRA = { birinci: 1, ilk: 1, ikinci: 2, ucuncu: 3, dorduncu: 4, besinci: 5, altinci: 6, yedinci: 7, sekizinci: 8, dokuzuncu: 9, onuncu: 10 };
var SAYI_SOZ = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10 };

/* =============================== 3. GEOMETRİ =============================== */
var gorunur = function (d, v) { var k = C.katman(d, v.k); return !k || k.gorunur !== false; };
var kutu = function (v, d) { try { return G.kutu(v, d); } catch (e) { return null; } };
var kutuBirlesik = function (L, d) { var b = null; L.forEach(function (v) { var q = kutu(v, d); if (!q) return; b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] : q.slice(); }); return b; };
var merkez = function (b) { return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
var poliIc = function (P, p) { var ic = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1] + 1e-30) + a[0])) ic = !ic; } return ic; };
var poliMerkez = function (P) { var a = 0, x = 0, y = 0; for (var i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; } if (Math.abs(a) < 1e-12) return P[0]; return [x / (3 * a), y / (3 * a)]; };
var mahaller = function (d) { return d.v.filter(function (v) { return v.tip === 'mahal' && gorunur(d, v); }); };
var mahalMerkez = function (m) { return m.sinir && m.sinir.length > 2 ? poliMerkez(m.sinir) : [m.x, m.y]; };
var aciklikMerkez = function (d, o) { var r = C.duvarNokta(d, o.duvar, o.s); return r ? r.p : null; };
/* duvar parçaları (kalınlık ekseni) */
var agTazele = function () { if (C.duvarAgSifirla) C.duvarAgSifirla(); };
/* oda sınırlarını yeniden bul; kapanmayan odaları bildir */
var mahalTazele = function (dd) { agTazele(); var acik = [], n = 0; dd.v.forEach(function (m) { if (m.tip !== 'mahal') return; var s = C.odaSinir ? C.odaSinir(dd, m.x, m.y) : null; if (s) { m.sinir = s; n++; } else acik.push(m.ad); }); var L = dd.v.filter(function (m) { return m.tip === 'mahal' && m.sinir; }), bir = [];
  L.forEach(function (a, i) { L.slice(i + 1).forEach(function (b) { if (Math.abs(C.mahalAlan(dd, a) - C.mahalAlan(dd, b)) < 1e-6 && poliIc(a.sinir, [b.x, b.y])) bir.push(a.ad + ' + ' + b.ad); }); });
  return (acik.length ? ' Dikkat: ' + acik.join(', ') + ' artık kapalı değil (alanı hesaplanamıyor).' : '') + (bir.length ? ' ' + bir.join(', ') + ' tek hacim oldu (' + C.alanMetin(C.mahalAlan(dd, L.filter(function (m) { return bir[0].indexOf(m.ad) === 0; })[0])) + '); fazla etiketi sil ya da adlandır.' : ''); };
var parcalar = function (d) { return C.duvarAg(d).filter(function (q) { return gorunur(d, q.v); }); };
/* parça q'nun mahal m'ye bakan aralığı: [t1,t2] (parça başından), dış normal (odadan duvara) */
var mahalParcalari = function (d, m) {
  var P = m.sinir; if (!P || P.length < 3) return [];
  var out = [], S = parcalar(d), tol = cmB(4);
  S.forEach(function (q) {
    var en = null;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length], e = sub(b, a), el = len(e); if (el < cmB(5)) continue;
      if (Math.abs(cross(q.u, e)) / el > .03) continue;
      var uz = Math.abs(dot(sub(a, q.c0), q.n)); if (Math.abs(uz - q.h) > tol + q.h * .2) continue;
      var t1 = dot(sub(a, q.c0), q.u), t2 = dot(sub(b, q.c0), q.u); if (t1 > t2) { var z = t1; t1 = t2; t2 = z; }
      var s1 = Math.max(0, t1), s2 = Math.min(q.l, t2); if (s2 - s1 < Math.min(cmB(20), el * .5)) continue;
      var dis = mul(q.n, dot(sub(q.c0, a), q.n) >= 0 ? 1 : -1);
      if (!en || s2 - s1 > en.t2 - en.t1) en = { q: q, t1: s1, t2: s2, dis: dis, m: m };
    }
    if (en) out.push(en);
  });
  return out;
};
var kapaliDuvarlar = function (d) { return d.v.filter(function (v) { return v.tip === 'duvar' && v.kapali && v.p && v.p.length > 2; }); };
var disMi = function (d, pr) {
  var orta = add(pr.q.c0, mul(pr.q.u, (pr.t1 + pr.t2) / 2)), p = add(orta, mul(pr.dis, pr.q.h + cmB(40)));
  var kd = kapaliDuvarlar(d);
  if (kd.length) return !kd.some(function (w) { return poliIc(w.p, p); });
  return !mahaller(d).some(function (m) { return m !== pr.m && m.sinir && poliIc(m.sinir, p); });
};
var parcaMerkez = function (pr) { return add(pr.q.c0, mul(pr.q.u, (pr.t1 + pr.t2) / 2)); };
/* açıklık hangi parçada, hangi mahalde */
var aciklikParcada = function (d, o, pr) { if (o.duvar !== pr.q.v.id) return false; var t = o.s - pr.q.s0; return t >= pr.t1 - cmB(2) && t <= pr.t2 + cmB(2); };
var mahalAciklik = function (d, m, tip) { var P = mahalParcalari(d, m); return d.v.filter(function (o) { return (tip ? o.tip === tip : (o.tip === 'kapi' || o.tip === 'pencere')) && gorunur(d, o) && P.some(function (pr) { return aciklikParcada(d, o, pr); }); }); };
var aciklikYon = function (d, o, m) { var P = mahalParcalari(d, m); for (var i = 0; i < P.length; i++) if (aciklikParcada(d, o, P[i])) return P[i].dis; return null; };
/* bir duvardaki açıklıklar (parça başından aralık) */
var bosAralik = function (d, pr, gen, pay) {
  var dolu = [], q = pr.q; pay = pay == null ? cmB(10) : pay;
  d.v.forEach(function (o) { if ((o.tip === 'kapi' || o.tip === 'pencere') && o.duvar === q.v.id) { var t = o.s - q.s0; if (t > -o.gen && t < q.l + o.gen) dolu.push([t - o.gen / 2 - pay, t + o.gen / 2 + pay]); } });
  var a0 = pr.t1 + pay, a1 = pr.t2 - pay, iv = [[a0, a1]];
  dolu.forEach(function (r) { var y = []; iv.forEach(function (q2) { if (r[1] <= q2[0] || r[0] >= q2[1]) { y.push(q2); return; } if (r[0] > q2[0]) y.push([q2[0], r[0]]); if (r[1] < q2[1]) y.push([r[1], q2[1]]); }); iv = y; });
  return iv.filter(function (r) { return r[1] - r[0] >= gen - 1e-9; }).sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); });
};
/* iki odanın ortak duvarı: aynı parça, karşılıklı yüzler, gerçek örtüşme */
var ortakParcalar = function (d, m1, m2) {
  var P1 = mahalParcalari(d, m1), P2 = mahalParcalari(d, m2), out = [];
  P1.forEach(function (a) { P2.forEach(function (b) { if (b.q !== a.q || dot(a.dis, b.dis) > -.5) return; var t1 = Math.max(a.t1, b.t1), t2 = Math.min(a.t2, b.t2); if (t2 - t1 < cmB(20)) return; out.push({ q: a.q, t1: t1, t2: t2, dis: a.dis, m: m1 }); }); });
  return out;
};
var tumParca = function (q) { return { q: q, t1: 0, t2: q.l, dis: q.n, m: null }; };
KM._geo = { mahalParcalari: mahalParcalari, disMi: disMi, mahalAciklik: mahalAciklik, bosAralik: bosAralik };

/* ---------- duvar düzenleme (yol üzerinde) ---------- */
/* açıklıkların dünya konumlarını sakla → düzenlemeden sonra yeniden duvara oturt */
var aciklikSakla = function (d, ids) { var o = []; d.v.forEach(function (x) { if ((x.tip === 'kapi' || x.tip === 'pencere') && ids.indexOf(x.duvar) >= 0) { var p = aciklikMerkez(d, x); if (p) o.push({ v: x, p: p }); } }); return o; };
var aciklikOturt = function (d, sakli, adaylar, silBolge) {
  var sil = [];
  sakli.forEach(function (s) {
    if (silBolge && silBolge(s.p)) { sil.push(s.v.id); return; }
    var en = null; C.duvarAg(d).forEach(function (q) { if (adaylar.indexOf(q.v.id) < 0) return; var r = sub(s.p, q.c0), t = Math.max(0, Math.min(q.l, dot(r, q.u))), m = len(sub(s.p, add(q.c0, mul(q.u, t)))); if (!en || m < en.m) en = { q: q, t: t, m: m }; });
    if (!en || en.m > en.q.h + cmB(30)) { sil.push(s.v.id); return; }
    s.v.duvar = en.q.v.id; s.v.s = en.q.s0 + en.t;
  });
  sil.forEach(function (id) { C.sil(d, id); });
  return sil.length;
};
/* duvarın i. parçasının [t1,t2] aralığını kaldır (köşe noktaları üzerinden) */
var aralikKaldir = function (d, w, i, t1, t2) {
  var p = w.p, n = p.length, a = p[i], b = p[(i + 1) % n], u = unit(sub(b, a)), l = len(sub(b, a)), e = cmB(1);
  var P1 = add(a, mul(u, t1)), P2 = add(a, mul(u, t2)), bas = t1 <= e, son = t2 >= l - e, yeni = [];
  if (w.kapali) {
    var yol = []; if (!son) yol.push(P2); for (var k = 1; k <= n; k++) yol.push(p[(i + k) % n]); if (!bas) yol.push(P1);
    w.p = yol.filter(function (q, j) { return !j || len(sub(q, yol[j - 1])) > e; }); w.kapali = false;
    if (w.p.length < 2) { C.sil(d, w.id); return []; }
    return [w.id];
  }
  var A1 = p.slice(0, i + 1), B1 = p.slice(i + 1); if (!bas) A1.push(P1); if (!son) B1.unshift(P2);
  var kalan = [];
  if (A1.length >= 2 && !(A1.length === 2 && len(sub(A1[1], A1[0])) < e)) { w.p = A1; kalan.push(w.id); }
  if (B1.length >= 2 && !(B1.length === 2 && len(sub(B1[1], B1[0])) < e)) {
    if (kalan.length) { var y = C.kopya(w); delete y.id; y.p = B1; C.ekle(d, y); kalan.push(y.id); yeni.push(y.id); }
    else { w.p = B1; kalan.push(w.id); }
  }
  if (!kalan.length) C.sil(d, w.id);
  return kalan;
};
/* parça ötele: duvarın i. parçasının iki köşesi + bu eksen üstünde ucu olan öteki duvar köşeleri δ kadar kayar */
var parcaOtele = function (d, w, i, delta, kuru) {
  var p = w.p, n = p.length, a = p[i].slice(), b = p[(i + 1) % n].slice(), u = unit(sub(b, a)), l = len(sub(b, a)), nn = [-u[1], u[0]], tol = cmB(2), ids = [];
  d.v.forEach(function (v) { if (v.tip !== 'duvar' || !v.p) return; var deg = false;
    v.p.forEach(function (q, j) { var r = sub(q, a), t = dot(r, u), m = Math.abs(dot(r, nn)), h = (v.t || 0) / 2 + tol;
      if (m <= tol && t >= -h && t <= l + h) { if (!kuru) v.p[j] = add(q, delta); deg = true; } });
    if (deg) ids.push(v.id); });
  return ids;
};
/* öteleme + açıklıkların korunması: ötelenen parçadakiler parçayla gider, ötekiler dünyadaki yerinde kalır */
var oteleUygula = function (dd, plan) {
  var dokunan = [];
  plan.forEach(function (p) { var w = C.bul(dd, p.w); if (w) parcaOtele(dd, w, p.i, p.delta, true).forEach(function (id) { if (dokunan.indexOf(id) < 0) dokunan.push(id); }); });
  var S0 = C.duvarAg(dd), kayit = [];
  dd.v.forEach(function (o) { if ((o.tip !== 'kapi' && o.tip !== 'pencere') || dokunan.indexOf(o.duvar) < 0) return;
    var q = null; S0.forEach(function (x) { if (x.v.id === o.duvar && o.s >= x.s0 - 1e-9 && o.s <= x.s0 + x.l + 1e-9 && !q) q = x; });
    var p0 = aciklikMerkez(dd, o); kayit.push({ o: o, i: q ? q.i : -1, t: q ? o.s - q.s0 : 0, p: p0, tasinan: plan.some(function (pl) { return pl.w === o.duvar && q && pl.i === q.i; }) }); });
  plan.forEach(function (p) { var w = C.bul(dd, p.w); if (w) parcaOtele(dd, w, p.i, p.delta); });
  agTazele(); var S1 = C.duvarAg(dd);
  kayit.forEach(function (k) {
    if (k.tasinan) { var q1 = S1.filter(function (x) { return x.v.id === k.o.duvar && x.i === k.i; })[0]; if (q1) k.o.s = q1.s0 + Math.max(k.o.gen / 2, Math.min(q1.l - k.o.gen / 2, k.t)); return; }
    if (!k.p) return; var en = null; S1.forEach(function (x) { if (x.v.id !== k.o.duvar) return; var r = sub(k.p, x.c0), t = Math.max(0, Math.min(x.l, dot(r, x.u))), m = len(sub(k.p, add(x.c0, mul(x.u, t)))); if (!en || m < en.m) en = { x: x, t: t, m: m }; });
    if (en) k.o.s = en.x.s0 + en.t;
  });
  dokunan.uyari = mahalTazele(dd);
  return dokunan;
};

/* =============================== 4. ÇÖZÜMLEME =============================== */
/* cümleyi yan cümlelere böl */
var FIIL = /\b(sil|kaldir|yok et|temizle|ekle|koy|yerlestir|olustur|ac\b|ciz\b|tasi|kaydir|kopyala|cogalt|dondur|cevir|aynala|olcekle|buyut|kucult|genislet|daralt|uzat|kisalt|kalinlastir|incelt|yap|olsun|ayarla|degistir|getir|al|adlandir|tara|olculendir|yaz|sec|gizle|goster|kapat|kilitle|kaydet|yakinlas|uzaklas|dondur)\w*/;
var bol = function (t) {
  var parca = t.split(/\s*(?:,(?!\d)|;(?=\s)|\.(?=\s|$)(?<=[a-z]\.)|\bsonra\b|\bardindan\b|\bdaha sonra\b|\bayrica\b|\bbir de\b)\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
  var out = [];
  parca.forEach(function (s) {
    var ve = s.split(/\s+ve\s+/); if (ve.length < 2) { out.push(s); return; }
    var biriken = ve[0];
    for (var i = 1; i < ve.length; i++) { if (FIIL.test(biriken) && FIIL.test(ve[i])) { out.push(biriken); biriken = ve[i]; } else biriken += ' ve ' + ve[i]; }
    out.push(biriken);
  });
  return out;
};
KM.bol = bol;
/* sözcük kökünden sonra gelen ek */
var turlerBul = function (t) {
  var out = [];
  TUR.forEach(function (tr) { var re = new RegExp(tr[1].source, 'g'), m; while ((m = re.exec(t))) { var j = m.index; while (j < t.length && /[a-z]/.test(t[j])) j++; var kel = t.slice(m.index, j);
    if (tr[0] === 'cizgi' && (/^\s*(kalinl|tip|ren)/.test(t.slice(j)) || /(eksen|kesik|kesikli|surekli)\s*$/.test(t.slice(0, m.index)))) continue; /* özellik adı, nesne değil */
    out.push({ tur: tr[0], kelime: kel, i: m.index }); } });
  return out.sort(function (a, b) { return a.i - b.i; });
};
var yonelmeMi = function (kel, kok) { var ek = kel.slice(kok.length); return /^(?:lar|ler)?(?:i|ı|u|ü|si|in|un)?(?:n)?(?:a|e|ya|ye)$/.test(ek) || /^(?:a|e|ya|ye|na|ne|sina|sine|ina|ine|una|une)$/.test(ek); };
var KOK = { pencere: 'pencere', kapi: 'kapi', duvar: 'duvar', kolon: 'kolon', merdiven: 'merdiven', aks: 'aks', kot: 'kot', mahal: 'oda', olcu: 'olcu', yazi: 'yazi', tarama: 'tarama', cizgi: 'cizgi', daire: 'daire', blok: 'blok', yay: 'yay' };

/* mahal adları: metindeki geçişler */
var mahalEslestir = function (d, t) {
  var L = mahaller(d), out = [];
  L.forEach(function (m) {
    var ad = katla(m.ad || '').replace(/\s+/g, ' ').trim(); if (!ad) return;
    var kel = ad.split(' ').filter(function (w) { return !/^\d+$/.test(w) && w.length > 1; }), no = (/(\d+)\s*$/.exec(ad) || [])[1];
    var hepsi = kel.every(function (w) { var k = w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w.length > 3 ? w.slice(0, w.length - 1) : w; return new RegExp('\\b' + k).test(t); });
    if (!hepsi || !kel.length) return;
    var i = t.search(new RegExp('\\b' + (kel[0].length > 5 ? kel[0].slice(0, kel[0].length - 2) : kel[0].length > 3 ? kel[0].slice(0, kel[0].length - 1) : kel[0])));
    var j = i; while (j < t.length && /[a-z]/.test(t[j])) j++; var kelime = t.slice(i, j);
    var sonra = t.slice(j, j + 30), noM = /^\s*(?:odasi|odasin\w*|odasi\w*|odalar\w*)?\s*(\d+)/.exec(sonra);
    out.push({ m: m, i: i, kelime: kelime, no: no, istenenNo: noM ? noM[1] : null, cogul: /lar|ler/.test(kelime) || /^\s*odalar/.test(sonra) });
  });
  /* aynı ada sahip numaralı mahaller: numara verildiyse süz */
  var noVar = out.some(function (o) { return o.istenenNo; });
  if (noVar) out = out.filter(function (o) { return !o.no || o.no === o.istenenNo || !o.istenenNo; });
  return out;
};
KM.mahalEslestir = mahalEslestir;

var EYLEM = [
  ['geri', /\b(geri al|undo|son islemi geri)\b/], ['yinele', /\b(yinele|ileri al|redo)\b/],
  ['bilgi', /\b(kac\b|toplam alan|alani\b|alanini (soyle|hesapla|ver|yaz))/],
  ['ogret', /\b(nasil (yapilir|cizilir|kullanilir|yaparim|cizerim)|ne ise yarar|nedir\b)/],
  ['onay', /^(evet|tamam|olur|uygula|onayla)$/], ['vazgec', /^(hayir|vazgec|iptal|bosver)$/],
  ['adlandir', /\b(adlandir|adini|adi |ismini|isim ver|olarak (degistir|ad))/],
  ['olculendir', /\b(olculendir|olcu (ekle|koy|ver|at)|olcu cizgisi)/],
  ['tara', /\b(tara\b|taramala|tarama (ekle|yap|koy|uygula)|ile doldur|doldur\b)/],
  ['sec', /\b(sec\b|secin\b|secer misin|secsene|isaretle|vurgula)\b/],
  ['yakinlas', /\b(yakinlas|yakinlastir|zoom|odaklan|uzaklas|uzaklastir|tumunu goster|hepsini goster|tamamini goster|ekrana sigdir|kapsama git|planin tamamini|cizimin tamamini)/],
  ['sil', /\b(sil|kaldir|yok et|temizle|sok|kes at|at\b)/],
  ['aynala', /\b(aynala|simetri|ayna)/],
  ['kopyala', /\b(kopyala|cogalt|kopyasini|kopya)/],
  ['dondur', /\b(dondur|cevir)/],
  ['olcekle', /\b(olcekle|\d+(?:[.,]\d+)?\s*kat (buyut|kucult)|kat buyut|kat kucult|yuzde \d+|\d+ yuzde)/],
  ['buyut', /\b(buyut|genislet|uzat|kalinlastir|arttir|artir)/], ['kucult', /\b(kucult|daralt|kisalt|incelt|azalt)/],
  ['tasi', /\b(tasi|kaydir|surukle|ote(?!le)|it\b|cek\b|al\b)/],
  ['ekle', /\b(ekle|koy|yerlestir|olustur|ac\b|ciz\b|cizer|cizin\b|yaz\b|getir|kur\b)/],
  ['ayarla', /\b(yap\b|yapin|yapar misin|olsun|ayarla|degistir|getir|cevir)/]
];
var eylemBul = function (t) { for (var i = 0; i < EYLEM.length; i++) if (EYLEM[i][1].test(t)) return EYLEM[i][0]; return null; };
KM.eylemBul = eylemBul;

/* =============================== 5. HEDEF =============================== */
var secili = function (d) { return (U.sec || []).map(function (id) { return C.bul(d, id); }).filter(Boolean); };
var sonListe = function (d) { return (KM.son || []).map(function (id) { return C.bul(d, id); }).filter(Boolean); };
var tipVar = function (tur, v) { return TUR_TIP[tur].indexOf(v.tip) >= 0; };
var hedefBul = function (d, c) {
  /* c: { t, tur, mahal[], konum, ordinal, ust (en …), secili, son, hepsi, cogul, ids, ara } → { L: [nesne | parça], hata, soru } */
  var tur = c.tur, t = c.t;
  if (c.ids.length) return { L: c.ids.map(function (id) { return C.bul(d, id); }).filter(Boolean).map(function (v) { return { v: v }; }) };
  var sec = secili(d), son = sonListe(d);
  if (c.secili || c.bunu) { var kay = c.bunu && son.length ? son : sec.length ? sec : son; var L0 = kay.filter(function (v) { return !tur || tipVar(tur, v) || (tur === 'mahal' && v.tip === 'mahal'); });
    if (!L0.length) return { hata: c.secili ? 'Seçili ' + (tur ? TUR_AD[tur] : 'nesne') + ' yok. Önce tıklayarak seç ya da "salonun kuzey duvarı" gibi yaz.' : 'Hangi nesneyi kastettiğini bulamadım; seç ya da adını yaz.' };
    return { L: L0.map(function (v) { return { v: v }; }) }; }
  if (!tur) { if (c.hepsi) return { L: d.v.filter(function (v) { return gorunur(d, v); }).map(function (v) { return { v: v }; }), tumu: true }; if (sec.length) return { L: sec.map(function (v) { return { v: v }; }) }; return { hata: 'Neyi? Bir nesne seç ya da türünü yaz (duvar, kapı, pencere, kolon, oda…).' }; }
  var M = c.mahal.map(function (x) { return x.m; });
  var L = [];
  if (tur === 'duvar') {
    if (M.length) {
      var P = mahalParcalari(d, M[0]);
      if (c.ara && M.length > 1) { P = ortakParcalar(d, M[0], M[1]).map(function (a) { a.t1 = Math.max(0, a.t1 - a.q.h * 2); a.t2 = Math.min(a.q.l, a.t2 + a.q.h * 2); return a; });
        if (!P.length) return { hata: M[0].ad + ' ile ' + M[1].ad + ' arasında ortak duvar bulamadım.' }; }
      if (c.dis) P = P.filter(function (pr) { return disMi(d, pr); }); if (c.ic) P = P.filter(function (pr) { return !disMi(d, pr); });
      if (c.konum) { var en = P.map(function (pr) { return { pr: pr, s: dot(pr.dis, c.konum) }; }).filter(function (x) { return x.s > .7; }).sort(function (a, b) { return (b.pr.t2 - b.pr.t1) - (a.pr.t2 - a.pr.t1); });
        if (!en.length) return { hata: M[0].ad + ' odasının o yönde duvarı yok.' }; P = c.cogul ? en.map(function (x) { return x.pr; }) : [en[0].pr]; }
      if (!P.length) return { hata: M[0].ad + ' için duvar bulamadım (oda sınırı güncel mi? MAHALGUNCELLE).' };
      if (!c.konum && !c.cogul && !c.hepsi && !c.ara && P.length > 1 && c.eylem !== 'ekle') return { soru: M[0].ad + ' odasının ' + P.length + ' duvarı var. Hangisi? "kuzey", "güney", "doğu", "batı" ya da "hepsi" yaz.', bekle: true };
      return { L: P.map(function (pr) { return { v: pr.q.v, pr: pr }; }) };
    }
    var W0 = d.v.filter(function (v) { return v.tip === 'duvar' && gorunur(d, v); });
    if (!W0.length) return { hata: 'Çizimde duvar yok.' };
    if (c.konum) { var S = parcalar(d).filter(function (q) { return Math.abs(dot(q.u, c.konum)) < .3; }); var mx = -Infinity; S.forEach(function (q) { mx = Math.max(mx, dot(add(q.c0, mul(q.u, q.l / 2)), c.konum)); });
      var S2 = S.filter(function (q) { return dot(add(q.c0, mul(q.u, q.l / 2)), c.konum) >= mx - cmB(5); }); return { L: S2.map(function (q) { var pr = tumParca(q); pr.dis = c.konum; return { v: q.v, pr: pr }; }) }; }
    L = W0;
  } else if (tur === 'pencere' || tur === 'kapi') {
    var tip = tur;
    if (M.length) { L = []; M.forEach(function (m) { mahalAciklik(d, m, tip).forEach(function (o) { if (L.indexOf(o) < 0) L.push(o); }); });
      if (c.ara && M.length > 1) { var Lb = mahalAciklik(d, M[1], tip); L = mahalAciklik(d, M[0], tip).filter(function (o) { return Lb.indexOf(o) >= 0; }); }
      if (c.konum) L = L.filter(function (o) { var y = aciklikYon(d, o, M[0]); return y && dot(y, c.konum) > .7; });
      if (!L.length) return { hata: M.map(function (m) { return m.ad; }).join(' ve ') + ' için ' + TUR_AD[tur] + ' bulamadım.' }; }
    else { L = d.v.filter(function (v) { return v.tip === tip && gorunur(d, v); });
      if (c.konum && L.length) { var mx2 = -Infinity, pz = {}; L.forEach(function (o) { var p = aciklikMerkez(d, o); pz[o.id] = p ? dot(p, c.konum) : -Infinity; mx2 = Math.max(mx2, pz[o.id]); }); L = L.filter(function (o) { return pz[o.id] >= mx2 - cmB(30); }); } }
  } else if (tur === 'mahal') {
    L = M.length ? M : mahaller(d);
    if (c.konum && !M.length) { var mx3 = -Infinity; L.forEach(function (m) { mx3 = Math.max(mx3, dot(mahalMerkez(m), c.konum)); }); L = L.filter(function (m) { return dot(mahalMerkez(m), c.konum) >= mx3 - cmB(50); }); }
  } else {
    L = d.v.filter(function (v) { return tipVar(tur, v) && gorunur(d, v); });
    if (M.length) L = L.filter(function (v) { var b = kutu(v, d); if (!b) return false; var p = merkez(b); return M.some(function (m) { return m.sinir && poliIc(m.sinir, p); }); });
    if (c.konum && L.length) { var mx4 = -Infinity, pz2 = {}; L.forEach(function (v) { var b = kutu(v, d); pz2[v.id] = b ? dot(merkez(b), c.konum) : -Infinity; mx4 = Math.max(mx4, pz2[v.id]); }); var sp = Math.max(cmB(30), 1e-9); L = L.filter(function (v) { return pz2[v.id] >= mx4 - sp; }); }
  }
  if (!L.length) return { hata: (M.length ? M.map(function (m) { return m.ad; }).join(', ') + ' içinde ' : 'Çizimde ') + TUR_AD[tur] + ' yok.' };
  /* sıra / en … / son */
  if (c.ust) { var olc = function (v) { if (v.gen) return v.gen; if (v.tip === 'mahal') return C.mahalAlan(d, v) || 0; if (v.tip === 'duvar') return C.duvarAg(d).filter(function (q) { return q.v === v; }).reduce(function (a, q) { return a + q.l; }, 0); var b = kutu(v, d); return b ? Math.max(b[2] - b[0], b[3] - b[1]) : 0; };
    L = L.slice().sort(function (a, b) { return olc(b) - olc(a); }); if (c.ust < 0) L.reverse(); L = [L[0]]; }
  else if (c.ordinal) { if (c.ordinal > L.length) return { hata: L.length + ' ' + TUR_AD[tur] + ' var; ' + c.ordinal + '. yok.' }; L = [L[c.ordinal - 1]]; }
  else if (c.son && !c.bunu) { var sonId = null, sonN = -1; L.forEach(function (v) { var n = +(/(\d+)$/.exec(v.id) || [0, 0])[1]; if (n > sonN) { sonN = n; sonId = v; } }); L = [sonId]; }
  else if (!c.hepsi && !c.cogul && L.length > 1) {
    var sec2 = L.filter(function (v) { return (U.sec || []).indexOf(v.id) >= 0; }); if (sec2.length) L = sec2;
    else if (c.eylem !== 'bilgi' && c.eylem !== 'sec' && c.eylem !== 'yakinlas' && (tur !== 'mahal' || !M.length))
      return { soru: (M.length ? M[0].ad + ' içinde ' : 'Çizimde ') + L.length + ' ' + TUR_AD[tur] + ' var. Hangisi? "kuzeydeki", "2.", "en büyük", "seçili" ya da "hepsi" yaz' + (tur === 'duvar' ? '' : '') + '.', bekle: true, aday: L.map(function (v) { return v.id; }) };
  }
  return { L: L.map(function (v) { return { v: v }; }) };
};

/* yan cümle → çözümlenmiş istek */
var coz1 = function (d, metin) {
  var N = normal(metin), t = N.t, c = { t: t, ham: N.ham, tir: N.tir };
  c.eylem = eylemBul(t); c.koor = koordinatlar(t);
  c.turler = turlerBul(t); c.mahal = mahalEslestir(d, t);
  c.sayi = sayilar(t.replace(/\b(odasi\w*|oda)\s+(\d+)\b(?!\s*(?:cm|m\b|mm|metre|derece|kat|tane|adet))/g, '$1').replace(/\b[a-z]+-\d+\b/g, ' '));
  c.ids = []; (t.match(/\b[a-z]+-\d+\b/g) || []).forEach(function (k) { var v = C.bul(d, k.toUpperCase()); if (v && c.ids.indexOf(v.id) < 0) c.ids.push(v.id); });
  c.secili = /\b(secili|secilen|sectigim|secim(deki|i)?)\b/.test(t);
  c.bunu = /\b(bunu|bunlari|onu|onlari|bunun|onun|bunlarin|son ekledigin|az once|demin)\b/.test(t);
  c.son = /\b(son (cizdigim|ekledigim|eklenen|cizilen)|en son)\b/.test(t);
  c.hepsi = /\b(butun|tum|tumu|hepsi|hepsini|her|herbir|her bir|tamami|tamamini|bu katin tum)\b/.test(t);
  c.ara = /\b(arasi|arasindaki|arasina|arasinda)\b/.test(t) || /\s(ile|ve)\s/.test(t) && c.mahal.length > 1;
  c.dis = /\bdis (duvar|cephe)|\bdis\b(?!ari)|\bcephe/.test(t); c.ic = /\bic (duvar|bolme)|\bbolme duvar/.test(t);
  var sm = /\b(\d+)\.\s*(?=[a-z])/.exec(t); c.ordinal = sm ? +sm[1] : null; Object.keys(SIRA).forEach(function (k) { if (!c.ordinal && new RegExp('\\b' + k + '\\b').test(t)) c.ordinal = SIRA[k]; });
  c.ust = /\ben (buyuk|uzun|genis|kalin|yuksek)\b/.test(t) ? 1 : /\ben (kucuk|kisa|dar|ince)\b/.test(t) ? -1 : 0;
  c.hareket = null; HAREKET.forEach(function (h) { if (!c.hareket && h[0].test(t)) c.hareket = h[1]; });
  if (/\bdisari\b|\bdisa dogru\b/.test(t)) c.hareketDis = 1; if (/\biceri\b|\bice dogru\b/.test(t)) c.hareketDis = -1;
  c.konum = null; KONUM.forEach(function (h) { if (!c.konum && h[0].test(t)) c.konum = h[1]; });
  /* nesne türü: yönelme hâlindeki ad yer bildirir (salona, duvarına), öteki nesnedir */
  var nesne = null, yer = null;
  c.turler.forEach(function (x) { var kok = KOK[x.tur], kel = x.kelime;
    if (x.tur === 'mahal' && c.mahal.length && !/^(oda|odalar|mahal)/.test(kel)) return;
    var yo = kel.indexOf(kok) === 0 && yonelmeMi(kel, kok);
    if (x.tur === 'mahal' && /^oda/.test(kel)) yo = /^oda(?:lar)?(?:in)?(?:a|ya)$|^odasina$|^odalarina$/.test(kel);
    if (yo) { if (!yer) yer = x; } else if (!nesne || nesne.tur === 'mahal' || x.tur !== 'mahal') nesne = x; });
  c.yer = yer ? yer.tur : null; c.yerKelime = yer ? yer.kelime : null;
  c.tur = nesne ? nesne.tur : null; c.turKelime = nesne ? nesne.kelime : null;
  if (!c.tur && c.mahal.length && !(c.eylem === 'ekle' && c.yer)) { c.tur = 'mahal'; c.turKelime = c.mahal[0].kelime; }
  if (c.tur === 'mahal' && c.mahal.length && c.yer && c.eylem === 'ekle') { c.tur = null; }
  c.cogul = !!(c.turKelime && /lar|ler/.test(c.turKelime)) || c.mahal.some(function (m) { return m.cogul; }) && c.tur === 'mahal';
  /* sayı sözcükleri: "iki pencere" */
  Object.keys(SAYI_SOZ).forEach(function (k) { var re = new RegExp('\\b' + k + '\\s+(pencere|kapi|kolon|duvar)'); if (re.test(t)) c.adetSoz = SAYI_SOZ[k]; });
  return c;
};
KM.coz1 = function (metin) { return coz1(U.d, metin); };

/* =============================== 6. EYLEMLER =============================== */
var RISK_SIL = 6, RISK_N = 30;
var sonuc = function (o) { return o; };
var hata = function (m) { return { hata: m }; };
var soruR = function (m, ek) { var r = { soru: m }; if (ek) for (var k in ek) r[k] = ek[k]; return r; };
var bagimli = function (d, ids) { var s = {}; ids.forEach(function (id) { s[id] = 1; }); var ek = []; d.v.forEach(function (v) { if (s[v.id]) return; if ((v.tip === 'kapi' || v.tip === 'pencere') && s[v.duvar]) ek.push(v.id); else if (v.ref && v.ref.id && s[v.ref.id]) ek.push(v.id); }); return ek; };
var komutSatir = function (ad) { var tn = K.TANIM && K.TANIM[ad]; return tn ? tn.satir : null; };
var mahalAdlari = function (L) { var a = []; L.forEach(function (x) { if (x.pr && x.pr.m && a.indexOf(x.pr.m.ad) < 0) a.push(x.pr.m.ad); }); return a; };
var kimAd = function (L, tur) { var n = L.length, tr = TUR_AD[tur] || 'nesne'; return n === 1 ? tr : n + ' ' + tr; };

var E = {};
/* ---- SİL ---- */
E.sil = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h;
  var parcali = h.L.filter(function (x) { return x.pr && (x.pr.t1 > cmB(1) || x.pr.t2 < x.pr.q.l - cmB(1) || x.v.p.length > 2 || x.v.kapali); });
  if (c.tur === 'duvar' && parcali.length) {
    var islem = parcali.map(function (x) { var q = x.pr.q, w = x.v, a = w.p[q.i], u = unit(sub(w.p[(q.i + 1) % w.p.length], a)); var e0 = q.c0, P1 = add(e0, mul(q.u, x.pr.t1)), P2 = add(e0, mul(q.u, x.pr.t2)); return { w: w.id, P1: P1, P2: P2, u: u }; });
    var wids = []; islem.forEach(function (s) { if (wids.indexOf(s.w) < 0) wids.push(s.w); });
    return { ad: (mahalAdlari(parcali).length ? mahalAdlari(parcali).join(', ') + ' · ' : '') + kimAd(parcali, 'duvar') + ' kaldır', komut: 'ERASE', n: parcali.length,
      fn: function (dd) {
        var tum = wids.slice(), sakli = aciklikSakla(dd, tum), silinen = 0, kalan = tum.slice();
        islem.forEach(function (s) {
          /* bu aralığı içeren güncel parça */
          var en = null; C.duvarAg(dd).forEach(function (q) { if (kalan.indexOf(q.v.id) < 0) return; var a = dot(sub(s.P1, q.c0), q.u), b = dot(sub(s.P2, q.c0), q.u), m1 = Math.abs(dot(sub(s.P1, q.c0), q.n)), m2 = Math.abs(dot(sub(s.P2, q.c0), q.n));
            if (m1 < cmB(2) && m2 < cmB(2) && Math.min(a, b) > -cmB(2) && Math.max(a, b) < q.l + cmB(2) && Math.abs(cross(q.u, s.u)) < .02) en = { q: q, a: Math.max(0, Math.min(a, b)), b: Math.min(q.l, Math.max(a, b)) }; });
          if (!en) return; var w = C.bul(dd, en.q.v.id), ofs = en.q.c0, kos = w.p[en.q.i], tk = dot(sub(ofs, kos), en.q.u);
          var yeni = aralikKaldir(dd, w, en.q.i, en.a + tk, en.b + tk); agTazele(); kalan = kalan.filter(function (id) { return id !== w.id; }).concat(yeni); silinen++;
        });
        var bolge = function (p) { return islem.some(function (s) { var r = sub(p, s.P1), L0 = len(sub(s.P2, s.P1)), uu = unit(sub(s.P2, s.P1)), t = dot(r, uu); return t > cmB(1) && t < L0 - cmB(1) && Math.abs(cross(uu, r)) < cmB(60); }); };
        /* başka duvarın kalınlığı içinde kalan kısa artıkları temizle */
        agTazele(); var S2 = C.duvarAg(dd);
        kalan = kalan.filter(function (id) { var w = C.bul(dd, id); if (!w || w.p.length !== 2 || len(sub(w.p[1], w.p[0])) > cmB(35)) return true;
          var icte = w.p.every(function (p) { return S2.some(function (q) { if (q.v.id === id) return false; var r = sub(p, q.c0), t = dot(r, q.u); return t >= -q.h && t <= q.l + q.h && Math.abs(dot(r, q.n)) <= q.h + cmB(1); }); });
          if (icte) { C.sil(dd, id); return false; } return true; });
        agTazele();
        var sa = aciklikOturt(dd, sakli, kalan, bolge), uy = mahaller(dd).length ? mahalTazele(dd) : '';
        return { mesaj: silinen + ' duvar parçası kaldırıldı' + (sa ? ', üstündeki ' + sa + ' açıklık da silindi' : '') + '.' + uy, ids: kalan };
      } };
  }
  var ids = h.L.map(function (x) { return x.v.id; }), ek = bagimli(d, ids), tum = ids.concat(ek), duvarVar = h.L.some(function (x) { return x.v.tip === 'duvar'; });
  var ops = tum.map(function (id) { return { op: 'sil', id: id }; });
  return { ad: kimAd(h.L, c.tur) + ' sil', ops: ops, sonra: duvarVar ? function (dd) { mahalTazele(dd); } : null, n: tum.length, risk: tum.length >= RISK_SIL || h.tumu, komut: 'ERASE',
    mesaj: (h.L.length === 1 ? (TUR_AD[c.tur] || C.TIP_ADLARI && C.TIP_ADLARI[h.L[0].v.tip] || 'Nesne') + ' silindi' : h.L.length + ' nesne silindi') + (ek.length ? ' (bağlı ' + ek.length + ' nesne de: açıklık/ölçü)' : '') + '.' };
};
/* ---- EKLE ---- */
var aciklikEkleFn = function (d, tip, hedefler, gen, adet, opt) {
  /* hedefler: [{pr}] her biri bir duvar parçası aralığı; adet: parça başına */
  var plan = [], hatalar = [];
  hedefler.forEach(function (pr) {
    var iv = bosAralik(d, pr, gen, cmB(opt.pay != null ? opt.pay : 15));
    if (!iv.length) { var enb = bosAralik(d, pr, cmB(30), cmB(opt.pay != null ? opt.pay : 15)).reduce(function (m, r) { return Math.max(m, r[1] - r[0]); }, 0); hatalar.push((pr.m ? pr.m.ad + ': ' : '') + 'bu duvarda ' + Math.round(bCm(gen)) + ' cm için boş yer yok' + (enb >= cmB(30) ? ' (en çok ' + (Math.floor(bCm(enb) / 5) * 5) + ' cm sığar)' : '')); return; }
    var n = adet;
    if (opt.konum != null) { var t0 = pr.t1 + opt.konum + gen / 2; if (iv.some(function (r) { return t0 - gen / 2 >= r[0] - 1e-6 && t0 + gen / 2 <= r[1] + 1e-6; })) { plan.push({ pr: pr, t: t0 }); return; } hatalar.push('istenen konumda yer yok'); return; }
    var r = iv[0], bos = r[1] - r[0];
    if (n * gen > bos) { var sigan = iv.reduce(function (a, q) { return a + Math.floor((q[1] - q[0] + cmB(20)) / (gen + cmB(20))); }, 0); if (sigan < n) { hatalar.push((pr.m ? pr.m.ad + ': ' : '') + 'en çok ' + sigan + ' tane sığar'); n = sigan; if (!n) return; } }
    if (n === 1) { plan.push({ pr: pr, t: (r[0] + r[1]) / 2 }); return; }
    var ara = (bos - n * gen) / (n + 1); if (ara < cmB(20)) { var kalanN = n; iv.forEach(function (q) { var k = Math.min(kalanN, Math.floor((q[1] - q[0] + cmB(20)) / (gen + cmB(20)))); var a2 = (q[1] - q[0] - k * gen) / (k + 1); for (var j = 0; j < k; j++) plan.push({ pr: pr, t: q[0] + a2 * (j + 1) + gen * (j + .5) }); kalanN -= k; }); return; }
    for (var i = 0; i < n; i++) plan.push({ pr: pr, t: r[0] + ara * (i + 1) + gen * (i + .5) });
  });
  return { plan: plan, hatalar: hatalar };
};
var varsayilanGen = function (tip, c, m) { var ad = katla(m && m.ad || ''); if (tip === 'pencere') return /banyo|wc|tuvalet|lavabo|dus/.test(ad) ? 60 : /salon|oturma|yasam/.test(ad) ? 180 : 120; return /giris|dis kapi|daire kapi/.test(c.t) ? 100 : /banyo|wc|tuvalet|lavabo/.test(ad) ? 80 : 90; };
E.ekle = function (d, c) {
  var tur = c.tur;
  if (/\byaz\b/.test(c.t) && c.tir.length) return ekleYazi(d, c);
  if (!tur && c.yer && /pencere|kapi/.test(c.t)) tur = /pencere/.test(c.t) ? 'pencere' : 'kapi';
  if (tur === 'pencere' || tur === 'kapi') return ekleAciklik(d, c, tur);
  if (tur === 'kolon') return ekleKolon(d, c);
  if (tur === 'yazi' || (/\byaz\b/.test(c.t) && c.tir.length)) return ekleYazi(d, c);
  if (tur === 'olcu') return E.olculendir(d, c);
  if (tur === 'tarama') return E.tara(d, c);
  if (tur === 'duvar' && (c.koor.length >= 2 || c.sayi.length)) return ekleDuvar(d, c);
  if (tur === 'mahal' && c.koor.length && c.tir.length) return ekleMahal(d, c);
  if (/\bkatman/.test(c.t)) return E.katman(d, c);
  return null; /* oda/taslak/kolon ızgarası: çizim ajanı; diğerleri: genel komut */
};
var ekleAciklik = function (d, c, tip) {
  var nBul = c.sayi.filter(function (n) { return !n.b && Number.isInteger(n.v) && n.v > 0 && n.v <= 12; }), adet = c.adetSoz || (nBul.length && c.sayi.length > 1 ? nBul[0].v : (nBul.length && nBul[0].v <= 6 && !/\bcm\b/.test(c.t) ? nBul[0].v : 1));
  var olcu = c.sayi.filter(function (n) { var cm = uzCm(n); return (n.b === 'cm' || n.b === 'm' || n.b === 'mm' || (!n.b && n.v >= 30)) && cm >= 30 && cm <= 600; });
  var M = c.mahal.map(function (x) { return x.m; }), hedef = [], neden = '';
  var tur = /cift|iki kanat/.test(c.t) ? 'cift' : /surgu|surme/.test(c.t) && tip === 'kapi' ? 'surgu' : 'tek';
  var konumCm = null, km = /(?:koseden|bastan|kenardan|soldan|sagdan)\s*(\d+(?:[.,]\d+)?)\s*(cm|m)?/.exec(c.t) || /(\d+(?:[.,]\d+)?)\s*(cm|m)?\s*(?:iceri(?:den)?|koseden|uzaga)/.exec(c.t);
  if (km) konumCm = uzCm({ v: parseFloat(km[1].replace(',', '.')), b: km[2] || 'cm' });
  if (km) olcu = olcu.filter(function (n) { return Math.abs(uzCm(n) - konumCm) > 1e-6; });
  var gen0 = olcu.length ? uzCm(olcu[0]) : null;
  var hepsiOda = c.hepsi && (/\boda|mahal/.test(c.t)) && !M.length;
  if (hepsiOda) M = mahaller(d);
  if (M.length) {
    M.forEach(function (m) {
      var P = mahalParcalari(d, m); if (!P.length) { neden = m.ad + ' odasının sınırı yok (MAHALGUNCELLE)'; return; }
      var gen = cmB(gen0 || varsayilanGen(tip, c, m));
      if (c.ara && M.length > 1) { if (m !== M[0]) return; P = ortakParcalar(d, M[0], M[1]); if (!P.length) { neden = M[0].ad + ' ile ' + M[1].ad + ' arasında ortak duvar yok'; return; } }
      else if (c.konum) P = P.filter(function (pr) { return dot(pr.dis, c.konum) > .7; });
      else if (tip === 'pencere' || c.dis || /giris/.test(c.t)) { var Pd = P.filter(function (pr) { return disMi(d, pr); }); if (Pd.length) P = Pd; else if (tip === 'pencere') { neden = m.ad + ' odasının dış duvarı yok; yön yaz ("kuzey duvarına")'; return; } }
      else { var Pi = P.filter(function (pr) { return !disMi(d, pr); }); if (Pi.length) P = Pi; }
      if (!P.length) { neden = m.ad + ' odasının o yönde duvarı yok'; return; }
      P = P.map(function (pr) { return { pr: pr, iv: bosAralik(d, pr, gen) }; }).sort(function (a, b) { var la = a.iv.length ? a.iv[0][1] - a.iv[0][0] : -1, lb = b.iv.length ? b.iv[0][1] - b.iv[0][0] : -1; return lb - la; });
      hedef.push({ pr: P[0].pr, gen: gen });
    });
  } else {
    var sec = secili(d).filter(function (v) { return v.tip === 'duvar'; }), son = sonListe(d).filter(function (v) { return v.tip === 'duvar'; });
    var w = (c.bunu && son[0]) || sec[0];
    var S = parcalar(d);
    if (c.konum) { var S1 = S.filter(function (q) { return Math.abs(dot(q.u, c.konum)) < .3; }), mx = -Infinity; S1.forEach(function (q) { mx = Math.max(mx, dot(add(q.c0, mul(q.u, q.l / 2)), c.konum)); }); S1 = S1.filter(function (q) { return dot(add(q.c0, mul(q.u, q.l / 2)), c.konum) >= mx - cmB(5); }); if (S1.length) { var pr0 = tumParca(S1.sort(function (a, b) { return b.l - a.l; })[0]); pr0.dis = c.konum; hedef.push({ pr: pr0, gen: cmB(gen0 || varsayilanGen(tip, c)) }); } }
    else if (c.ids.length) { var wv = C.bul(d, c.ids[0]); if (wv && wv.tip === 'duvar') w = wv; }
    if (!hedef.length) {
      if (!w) { var W0 = d.v.filter(function (v) { return v.tip === 'duvar'; }); if (W0.length === 1) w = W0[0]; }
      if (!w) return hata(d.v.some(function (v) { return v.tip === 'duvar'; }) ? 'Hangi duvara? Duvarı seç ya da "salona", "mutfağın kuzey duvarına" gibi yaz.' : 'Çizimde duvar yok. Önce duvar çiz (ör. "6x4 m oda çiz").');
      var Sw = S.filter(function (q) { return q.v === w; }).map(function (q) { return tumParca(q); }), gen1 = cmB(gen0 || varsayilanGen(tip, c));
      Sw.sort(function (a, b) { var ia = bosAralik(d, a, gen1), ib = bosAralik(d, b, gen1); return (ib.length ? ib[0][1] - ib[0][0] : -1) - (ia.length ? ia[0][1] - ia[0][0] : -1); });
      if (Sw.length) hedef.push({ pr: Sw[0], gen: gen1 });
    }
  }
  if (!hedef.length) return hata(neden ? neden[0].toLocaleUpperCase('tr') + neden.slice(1) + '.' : 'Uygun duvar bulamadım.');
  var plan = [], hatalar = [];
  hedef.forEach(function (h) { var r = aciklikEkleFn(d, tip, [h.pr], h.gen, adet, { konum: konumCm != null ? cmB(konumCm) : null }); r.plan.forEach(function (p) { p.gen = h.gen; plan.push(p); }); hatalar = hatalar.concat(r.hatalar); });
  if (!plan.length) return hata((hatalar[0] || 'Yer yok') + '. Daha dar ' + TUR_AD[tip] + ' dene ya da başka duvar seç.');
  var ops = [], katmanVar = !!C.katman(d, tip === 'kapi' ? 'KAPI' : 'PENCERE');
  if (!katmanVar) ops.push({ op: 'katmanEkle', ad: tip === 'kapi' ? 'KAPI' : 'PENCERE', renk: tip === 'kapi' ? '#E8A14A' : '#4FC3E8' });
  plan.forEach(function (p) {
    var q = p.pr.q, v = { tip: tip, k: tip === 'kapi' ? 'KAPI' : 'PENCERE', duvar: q.v.id, s: q.s0 + p.t, gen: p.gen, tur: tur };
    if (tip === 'kapi') { var ice = mul(p.pr.dis, -1); v.yon = dot(ice, q.n) >= 0 ? 1 : -1; v.mt = /sag mentese|menteseyi saga|sagdan acil/.test(c.t) ? 'sag' : 'sol'; }
    ops.push({ op: 'ekle', v: v });
  });
  var odalar = []; plan.forEach(function (p) { if (p.pr.m && odalar.indexOf(p.pr.m.ad) < 0) odalar.push(p.pr.m.ad); });
  return { ad: (odalar.length ? odalar.join(', ') + ' · ' : '') + plan.length + ' ' + TUR_AD[tip] + ' ekle', ops: ops, n: plan.length, risk: plan.length > RISK_N, komut: tip === 'kapi' ? 'KAPI' : 'PENCERE',
    mesaj: (odalar.length ? odalar.join(', ') + ': ' : '') + plan.length + ' ' + TUR_AD[tip] + ' eklendi (' + Math.round(bCm(plan[0].gen)) + ' cm' + (tur !== 'tek' ? ', ' + (tur === 'cift' ? 'çift kanat' : 'sürme') : '') + ').' + (hatalar.length ? ' Not: ' + hatalar[0] + '.' : '') };
};
var ekleKolon = function (d, c) {
  var bo = /(\d{2,3})\s*[x×*]\s*(\d{2,3})/.exec(c.t), cap = /(?:o|ø|cap)\s*(\d{2,3})|(\d{2,3})\s*(?:cm)?\s*capli/.exec(c.t);
  var b = cmB(bo ? +bo[1] : cap ? +(cap[1] || cap[2]) : 40), h2 = cmB(bo ? +bo[2] : cap ? +(cap[1] || cap[2]) : 40), yuv = !!cap;
  var noktalar = [];
  if (/kose/.test(c.t)) { var W0 = (c.mahal.length ? [] : d.v.filter(function (v) { return v.tip === 'duvar'; })); W0.forEach(function (w) { (w.p || []).forEach(function (p) { if (!noktalar.some(function (q) { return len(sub(p, q)) < cmB(5); })) noktalar.push(p); }); });
    if (c.mahal.length) c.mahal[0].m.sinir.forEach(function (p) { noktalar.push(p); }); }
  else if (c.koor.length) noktalar = c.koor;
  else return null;
  if (!noktalar.length) return hata('Kolon koyacak köşe bulamadım.');
  var ops = []; if (!C.katman(d, 'KOLON')) ops.push({ op: 'katmanEkle', ad: 'KOLON', renk: '#F2F4F7' });
  noktalar.forEach(function (p) { var v = { tip: 'kolon', k: 'KOLON', x: p[0], y: p[1], b: b, h2: h2, a: 0 }; if (yuv) v.yuv = 1; ops.push({ op: 'ekle', v: v }); });
  return { ad: noktalar.length + ' kolon ekle', ops: ops, n: noktalar.length, risk: noktalar.length > RISK_N, komut: 'KOLON', mesaj: noktalar.length + ' kolon eklendi (' + (yuv ? 'Ø' + Math.round(bCm(b)) : Math.round(bCm(b)) + '×' + Math.round(bCm(h2))) + ' cm).' };
};
var ekleYazi = function (d, c) {
  var m = (/\b(?:yaz|ekle|koy)\b/.test(c.t) && c.tir[0]) || null;
  if (!m) { var mm = /(?:yazi(?:si)?|not)\s*:\s*(.+)$/.exec(c.ham); if (mm) m = mm[1]; }
  if (!m) return hata('Ne yazayım? Metni tırnak içinde yaz: salona "PARKE" yaz.');
  var p = c.koor[0] || (c.mahal.length ? (function () { var x = c.mahal[0].m, h = x.h || C.yaziVars(d); return [x.x, x.y - h * 4.2]; })() : null);
  if (!p) { var sec = secili(d); if (sec.length) { var b = kutuBirlesik(sec, d); p = [b[0], b[3] + C.yaziVars(d)]; } else p = [U.gor.x, U.gor.y]; }
  var h = cmB(/\bbuyuk\b/.test(c.t) ? 25 : /\bkucuk\b/.test(c.t) ? 10 : 15) * (d.profil === 'mimari' ? 1 : .25);
  var kat = C.katman(d, 'YAZI') ? 'YAZI' : d.aktif;
  return { ad: 'Yazı ekle', ops: [{ op: 'ekle', v: { tip: 'text', k: kat, x: p[0], y: p[1], h: h, m: String(m).slice(0, 200), a: 0, hz: 'o' } }], n: 1, komut: 'TEXT', mesaj: '"' + String(m).slice(0, 40) + '" yazısı eklendi.' };
};
var ekleDuvar = function (d, c) {
  var kal = /(\d{1,2})\s*(?:cm)?\s*(?:kalinlig|kalin)/.exec(c.t), t = cmB(kal ? +kal[1] : (K.ayar && K.ayar.mimari ? K.ayar.mimari.t : 20)), p;
  if (c.koor.length >= 2) p = c.koor.slice(0, 12);
  else { var Lc = uzCm(c.sayi.filter(function (n) { return n !== (kal && n); })[0]); if (!Lc) return null; var son = d.v.filter(function (v) { return v.tip === 'duvar'; }).pop(), b0 = son ? son.p[son.p.length - 1] : (c.koor[0] || [0, 0]), yn = c.hareket || c.konum || [1, 0];
    p = [b0, add(b0, mul(yn, cmB(Lc)))]; }
  var ops = []; if (!C.katman(d, 'DUVAR')) ops.push({ op: 'katmanEkle', ad: 'DUVAR', renk: '#F2F4F7' });
  var malz = malzBul(c.t);
  ops.push({ op: 'ekle', v: { tip: 'duvar', k: 'DUVAR', p: p, t: t, hiza: 'o', kapali: /kapat|kapali/.test(c.t) && p.length > 2, malz: malz || 'bos' } });
  return { ad: 'Duvar ekle', ops: ops, n: 1, komut: 'DUVAR', mesaj: 'Duvar eklendi: ' + fcm(len(sub(p[p.length - 1], p[0]))) + (p.length > 2 ? ' (' + (p.length - 1) + ' parça)' : '') + ', ' + Math.round(bCm(t)) + ' cm kalınlık.' };
};
var ekleMahal = function (d, c) {
  var p = c.koor[0], ad = c.tir[0]; if (!C.odaSinir) return null; var s = C.odaSinir(d, p[0], p[1]);
  var ops = []; if (!C.katman(d, 'MAHAL')) ops.push({ op: 'katmanEkle', ad: 'MAHAL', renk: '#C9A0F0' });
  var v = { tip: 'mahal', k: 'MAHAL', x: p[0], y: p[1], ad: String(ad).toLocaleUpperCase('tr').slice(0, 40) }; if (s) v.sinir = s; ops.push({ op: 'ekle', v: v });
  return { ad: 'Mahal ekle', ops: ops, n: 1, komut: 'MAHAL', mesaj: ad + ' mahali eklendi' + (s ? ' (' + C.alanMetin(C.mahalAlan(d, v)) + ').' : '; kapalı oda sınırı bulunamadı, alan hesaplanmadı.') };
};
var malzBul = function (t) { var M = C.DUVAR_MALZ || {}, en = null; Object.keys(M).forEach(function (k) { if (k === 'bos') return; var a = katla(M[k].ad || k).split(/[ /(]/)[0]; if (new RegExp('\\b' + k).test(t) || (a.length > 3 && new RegExp('\\b' + a.slice(0, Math.max(4, a.length - 1))).test(t))) { if (!en || k.length > en.length) en = k; } }); if (/\bbims\b/.test(t)) en = 'gazbeton'; return en; };
/* ---- ölçü/dönüşüm yardımcıları ---- */
var degistirOps = function (d, L, fn) { var ops = []; L.forEach(function (v) { var y = C.kopya(v); fn(y); var alan = {}, deg = false; (C.TIPLER[v.tip] || []).concat(C.ORTAK).forEach(function (k) { if (JSON.stringify(y[k]) !== JSON.stringify(v[k])) { alan[k] = y[k]; deg = true; } }); if (deg) ops.push({ op: 'guncelle', id: v.id, alan: alan }); }); return ops; };
var mesafe = function (c, varsay) { var n = c.sayi.filter(function (x) { return x.b !== 'derece' && x.b !== 'kat' && x.b !== 'yuzde' && x.b !== 'x'; })[0]; var cm = n ? uzCm(n) : varsay; return cm == null ? null : cmB(cm); };
var aciklikKaydir = function (d, o, dv) { var r = C.duvarNokta(d, o.duvar, o.s); if (!r) return null; var ds = dot(dv, r.u); var w = C.bul(d, o.duvar), Lt = C.duvarAg(d).filter(function (q) { return q.v === w; }).reduce(function (a, q) { return a + q.l; }, 0); var s = Math.max(o.gen / 2, Math.min(Lt - o.gen / 2, o.s + ds)); return s; };
/* ---- TAŞI ---- */
E.tasi = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h;
  var hedefNokta = c.koor[0];
  var yn = c.hareket, dist = mesafe(c, null);
  if (h.L[0].pr && (yn || c.hareketDis)) { /* duvar parçası ötele */
    if (dist == null) return hata('Ne kadar? "50 cm" ya da "1 m" yaz.');
    return parcaOteleE(d, c, h.L, dist, yn);
  }
  if (!hedefNokta && !yn) return hata('Nereye? "1 m sağa", "50 cm kuzeye" ya da "100;200 noktasına" yaz.');
  if (!hedefNokta && dist == null) return hata('Ne kadar? Örn. "1 m sağa" ya da "50 cm yukarı".');
  var L = h.L.map(function (x) { return x.v; }), b = kutuBirlesik(L, d), dv = hedefNokta ? sub(hedefNokta, merkez(b)) : mul(yn, dist);
  var ac = L.filter(function (v) { return v.tip === 'kapi' || v.tip === 'pencere'; }), diger = L.filter(function (v) { return ac.indexOf(v) < 0; }), ops = [];
  ac.forEach(function (o) { var s = aciklikKaydir(d, o, dv); if (s != null) ops.push({ op: 'guncelle', id: o.id, alan: { s: s } }); });
  if (diger.length) ops.push({ op: 'tasi', ids: diger.map(function (v) { return v.id; }), dx: dv[0], dy: dv[1] });
  return { ad: kimAd(L, c.tur) + ' taşı', ops: ops, n: L.length, risk: L.length > RISK_N, komut: 'MOVE', mesaj: kimAd(L, c.tur).replace(/^./, function (x) { return x.toLocaleUpperCase('tr'); }) + ' ' + fcm(len(dv)) + ' taşındı' + (ac.length ? ' (açıklık duvar boyunca kaydı)' : '') + '.' };
};
var parcaOteleE = function (d, c, L, dist, yn) {
  var plan = L.map(function (x) { var pr = x.pr, dis = pr.dis, n = yn ? (dot(yn, dis) >= 0 ? 1 : -1) : (c.hareketDis || 1); if (yn && Math.abs(dot(yn, dis)) < .5) return null; return { w: x.v.id, i: pr.q.i, delta: mul(dis, n * dist), m: pr.m }; }).filter(Boolean);
  if (!plan.length) return hata('Bu duvar o yönde ötelenemez (duvar o yöne paralel). Dik bir yön yaz.');
  return { ad: 'Duvar ötele', komut: 'STRETCH', n: plan.length, fn: function (dd) {
    var once = {}; mahaller(dd).forEach(function (m) { once[m.id] = C.mahalAlan(dd, m); });
    var dokunan = oteleUygula(dd, plan), odalar = mahaller(dd).filter(function (m) { var a = C.mahalAlan(dd, m); return once[m.id] != null && a != null && Math.abs(a - once[m.id]) > .01; }).map(function (m) { return m.ad + ' ' + C.alanMetin(once[m.id]) + ' → ' + C.alanMetin(C.mahalAlan(dd, m)); });
    return { mesaj: 'Duvar ' + fcm(dist) + ' ötelendi' + (dokunan.length > 1 ? '; bağlı ' + (dokunan.length - 1) + ' duvar uzadı/kısaldı' : '') + '.' + (odalar.length ? ' ' + odalar.join(' · ') + '.' : '') + (dokunan.uyari || ''), ids: dokunan };
  } };
};
/* ---- ODA BÜYÜT ---- */
var odaBoyut = function (d, c, yon) {
  var M = c.mahal.map(function (x) { return x.m; }); if (!M.length) M = secili(d).filter(function (v) { return v.tip === 'mahal'; }); if (!M.length) return hata('Hangi oda?');
  var m0 = M[0], dist = mesafe(c, null); if (dist == null) return hata('Ne kadar? Örn. "' + m0.ad.toLocaleLowerCase('tr') + ' odasını doğuya 1 m büyüt".');
  var y = c.hareket || c.konum; if (!y) return soruR('Hangi yöne? "kuzeye", "güneye", "doğuya" ya da "batıya" yaz (o yöndeki duvarı öteleyeceğim).', { bekle: true });
  var P = mahalParcalari(d, m0).filter(function (pr) { return dot(pr.dis, y) > .7; }); if (!P.length) return hata(m0.ad + ' odasının o yönde duvarı yok.');
  P.sort(function (a, b) { return (b.t2 - b.t1) - (a.t2 - a.t1); });
  var pr = P[0], once = C.mahalAlan(d, m0), plan = [{ w: pr.q.v.id, i: pr.q.i, delta: mul(pr.dis, yon * dist), m: m0 }];
  var komsu0 = mahaller(d).filter(function (m) { return m.id !== m0.id && mahalParcalari(d, m).some(function (x) { return x.q === pr.q; }); }).map(function (m) { return m.ad; });
  return { ad: m0.ad + ' ' + (yon > 0 ? 'büyüt' : 'küçült'), komut: 'STRETCH', n: 1, fn: function (dd) {
    var ids = oteleUygula(dd, plan), m2 = C.bul(dd, m0.id), son = m2 ? C.mahalAlan(dd, m2) : null;
    return { mesaj: m0.ad + ': ' + C.alanMetin(once) + ' → ' + C.alanMetin(son) + ' (' + fcm(dist) + ' ' + (yon > 0 ? 'dışa' : 'içe') + ').' + (komsu0.length ? ' Aynı duvarı paylaşan: ' + komsu0.join(', ') + ' da değişti.' : '') + (ids.uyari || ''), ids: ids.concat([m0.id]) }; } };
};
/* ---- KOPYALA ---- */
E.kopyala = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h;
  var am = /(\d+)\s*(?:tane|adet|kez|kere|kopya)/.exec(c.t), adet = am ? Math.min(50, +am[1]) : 1;
  var L = h.L.map(function (x) { return x.v; }), b = kutuBirlesik(L, d) || [0, 0, 0, 0], yn = c.hareket || [1, 0], dist = mesafe(am ? Object.assign({}, c, { sayi: sayilar(c.t.replace(am[0], ' ')) }) : c, null);
  var dv = c.koor[0] ? sub(c.koor[0], merkez(b)) : mul(yn, dist != null ? dist : (Math.abs(yn[0]) ? (b[2] - b[0]) : (b[3] - b[1])) + cmB(50));
  if (c.tur === 'mahal') return hata('Odayı kopyalamak için duvarlarını seçip "seçili olanları 5 m sağa kopyala" yaz.');
  var ops = [];
  for (var k = 1; k <= adet; k++) L.forEach(function (v) { var y = C.kopya(v); delete y.id; if (v.tip === 'kapi' || v.tip === 'pencere') { var s = aciklikKaydir(d, v, mul(dv, k)); if (s == null) return; y.s = s; } else C.tasi(y, dv[0] * k, dv[1] * k); ops.push({ op: 'ekle', v: y }); });
  return { ad: kimAd(L, c.tur) + ' kopyala', ops: ops, n: ops.length, risk: ops.length > RISK_N, komut: 'COPY', mesaj: ops.length + ' kopya eklendi (' + fcm(len(dv)) + ' öteye).' };
};
/* ---- DÖNDÜR / ÇEVİR ---- */
E.dondur = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h; var L = h.L.map(function (x) { return x.v; });
  if (L.every(function (v) { return v.tip === 'kapi'; }) && (/yon|ters|ice|disa|acilis|mentese/.test(c.t) || !c.sayi.length)) {
    var ment = /mentese/.test(c.t), sag = /mentese\w*\s+(saga|sag)/.test(c.t) ? 'sag' : /mentese\w*\s+(sola|sol)/.test(c.t) ? 'sol' : null;
    if (ment && sag) return { ad: 'Kapı menteşesi', ops: degistirOps(d, L, function (y) { y.mt = sag; }), n: L.length, mesaj: L.length + ' kapının menteşesi ' + (sag === 'sag' ? 'sağa' : 'sola') + ' alındı.' }; return { ad: 'Kapı ' + (ment ? 'menteşesi' : 'açılışı') + ' çevir', ops: degistirOps(d, L, function (y) { if (ment) y.mt = y.mt === 'sag' ? 'sol' : 'sag'; else y.yon = -(y.yon || 1); }), n: L.length, mesaj: L.length + ' kapının ' + (ment ? 'menteşe tarafı' : 'açılış yönü') + ' çevrildi.' };
  }
  var a = (c.sayi.filter(function (n) { return n.b === 'derece'; })[0] || c.sayi[0] || { v: 90 }).v; if (/saat yonunde(?!n tersine)/.test(c.t)) a = -Math.abs(a);
  var b = kutuBirlesik(L, d), m = c.koor[0] || merkez(b);
  return { ad: kimAd(L, c.tur) + ' döndür', ops: degistirOps(d, L.filter(function (v) { return v.tip !== 'kapi' && v.tip !== 'pencere'; }), function (y) { C.dondur(y, m[0], m[1], a); }), n: L.length, risk: L.length > RISK_N, komut: 'ROTATE', mesaj: kimAd(L, c.tur).replace(/^./, function (x) { return x.toLocaleUpperCase('tr'); }) + ' ' + a + '° döndürüldü.' };
};
/* ---- AYNALA ---- */
E.aynala = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h; var L = h.L.map(function (x) { return x.v; }).filter(function (v) { return v.tip !== 'kapi' && v.tip !== 'pencere'; });
  if (!L.length) return hata('Kapı/pencere duvara bağlı; aynalamak için duvarla birlikte seç ya da kapı için "yönünü çevir" yaz.');
  var b = kutuBirlesik(L, d), m = merkez(b), yatay = /\byatay\b|yukari|asagi|ust|alt/.test(c.t), kopya = /kopya|koru|kalsin|cogalt/.test(c.t);
  var ax = yatay ? [b[0], m[1], b[2], m[1]] : [m[0], b[1], m[0], b[3]];
  if (kopya) { var ofs = yatay ? [0, (b[3] - b[1])] : [(b[2] - b[0]), 0]; ax = yatay ? [b[0], b[3], b[2], b[3]] : [b[2], b[1], b[2], b[3]]; void ofs; }
  var ops = kopya ? L.map(function (v) { var y = C.kopya(v); delete y.id; C.aynala(y, ax[0], ax[1], ax[2], ax[3]); return { op: 'ekle', v: y }; }) : degistirOps(d, L, function (y) { C.aynala(y, ax[0], ax[1], ax[2], ax[3]); });
  return { ad: kimAd(L, c.tur) + ' aynala', ops: ops, n: L.length, risk: L.length > RISK_N, komut: 'MIRROR', mesaj: kimAd(L, c.tur).replace(/^./, function (x) { return x.toLocaleUpperCase('tr'); }) + ' ' + (yatay ? 'yatay' : 'düşey') + ' eksene göre aynalandı' + (kopya ? ' (asıl korundu)' : '') + '.' };
};
/* ---- ÖLÇEKLE ---- */
E.olcekle = function (d, c) {
  var h = hedefBul(d, c); if (!h.L) return h; var L = h.L.map(function (x) { return x.v; });
  var n = c.sayi.filter(function (x) { return x.b === 'kat' || x.b === 'yuzde' || !x.b; })[0]; if (!n) return hata('Kaç kat? Örn. "2 kat büyüt" ya da "%50 küçült".');
  var k = n.b === 'yuzde' ? (/kucult|azalt/.test(c.t) ? 1 - n.v / 100 : 1 + n.v / 100) : (/kucult/.test(c.t) && n.v > 1 ? 1 / n.v : n.v);
  if (!(k > 0 && k < 100)) return hata('Ölçek katsayısı geçersiz.');
  var b = kutuBirlesik(L, d), m = c.koor[0] || merkez(b);
  return { ad: kimAd(L, c.tur) + ' ölçekle', ops: [{ op: 'olcekle', ids: L.map(function (v) { return v.id; }), k: k, bx: m[0], by: m[1] }], n: L.length, risk: L.length > RISK_N, komut: 'SCALE', mesaj: kimAd(L, c.tur).replace(/^./, function (x) { return x.toLocaleUpperCase('tr'); }) + ' ×' + String(yuvar(k)).replace('.', ',') + ' ölçeklendi.' };
};
/* ---- BOYUT / AYAR (yap, olsun, büyüt N cm, kalınlaştır …) ---- */
E.boyut = function (d, c, yon) {
  if (c.tur === 'mahal' || (!c.tur && c.mahal.length)) return odaBoyut(d, c, yon || 1);
  if (c.sayi.some(function (n) { return n.b === 'kat' || n.b === 'yuzde'; })) return E.olcekle(d, c);
  var h = hedefBul(d, c); if (!h.L) return h; var L = h.L.map(function (x) { return x.v; });
  var nn = c.sayi.filter(function (n) { return n.b !== 'derece'; }), boy = /(\d{2,3})\s*x\s*(\d{2,3})/.exec(c.t);
  var tip = L[0].tip;
  if (tip === 'kolon') { if (!nn.length) return hata('Kaç cm? Örn. "kolonları 50x50 yap".'); var b1 = cmB(boy ? +boy[1] : uzCm(nn[0])), b2 = cmB(boy ? +boy[2] : uzCm(nn[0])); return { ad: 'Kolon boyutu', ops: degistirOps(d, L, function (y) { if (yon) { y.b += yon * b1; y.h2 = (y.h2 || y.b) + yon * b1; } else { y.b = b1; y.h2 = b2; } }), n: L.length, komut: 'KOLON', mesaj: L.length + ' kolon ' + (yon ? (yon > 0 ? 'büyütüldü' : 'küçültüldü') : Math.round(bCm(b1)) + '×' + Math.round(bCm(b2)) + ' cm yapıldı') + '.' }; }
  if (tip === 'kapi' || tip === 'pencere') {
    if (!nn.length) return hata('Kaç cm? Örn. "pencereyi 150 yap".');
    var g = cmB(uzCm(nn[0])), ops = [], sorun = [];
    L.forEach(function (o) { var ng = yon ? o.gen + yon * g : g; if (ng < cmB(30)) { sorun.push('çok dar'); return; } var w = C.bul(d, o.duvar), Lt = C.duvarAg(d).filter(function (q) { return q.v === w; }).reduce(function (a, q) { return a + q.l; }, 0);
      var digerleri = d.v.filter(function (x) { return x !== o && (x.tip === 'kapi' || x.tip === 'pencere') && x.duvar === o.duvar; });
      var cak = digerleri.some(function (x) { return Math.abs(x.s - o.s) < (x.gen + ng) / 2 + cmB(5); }); if (cak || ng > Lt) { sorun.push(cak ? 'komşu açıklığa çarpıyor' : 'duvardan uzun'); return; }
      ops.push({ op: 'guncelle', id: o.id, alan: { gen: ng } }); });
    if (!ops.length) return hata('Yapamadım: ' + sorun[0] + '. Önce yanındaki açıklığı kaydır ya da daha küçük değer ver.');
    return { ad: TUR_AD[tip] + ' genişliği', ops: ops, n: ops.length, komut: tip === 'kapi' ? 'KAPI' : 'PENCERE', mesaj: ops.length + ' ' + TUR_AD[tip] + ' ' + (yon ? (yon > 0 ? 'genişletildi' : 'daraltıldı') : Math.round(bCm(g)) + ' cm yapıldı') + '.' + (sorun.length ? ' ' + sorun.length + ' tanesi atlandı (' + sorun[0] + ').' : '') };
  }
  if (tip === 'duvar') {
    var uzun = /\buzat|\bkisalt|\buzunlug|\bboyunu/.test(c.t), kal = /kalin|incel|\bkalinlig/.test(c.t) || (!uzun && nn.length && uzCm(nn[0]) <= 80);
    var malz = malzBul(c.t);
    if (malz && !nn.length) return { ad: 'Duvar malzemesi', ops: degistirOps(d, L, function (y) { y.malz = malz; }), n: L.length, mesaj: L.length + ' duvar: ' + ((C.DUVAR_MALZ[malz] || {}).ad || malz) + '.' };
    if (!nn.length) return hata('Kaç cm? Örn. "duvarı 25 cm yap" (kalınlık) ya da "duvarı 1 m uzat".');
    var v0 = cmB(uzCm(nn[0]));
    if (kal && !uzun) { var tt = function (y) { y.t = yon ? Math.max(cmB(5), y.t + yon * v0) : v0; if (malz) y.malz = malz; }; var kabuk = h.L.some(function (x) { return x.pr && (x.v.kapali || x.v.p.length > 2); });
      return { ad: 'Duvar kalınlığı', ops: degistirOps(d, L, tt), n: L.length, komut: 'DUVAR', mesaj: L.length + ' duvar ' + (yon ? (yon > 0 ? 'kalınlaştırıldı' : 'inceltildi') : Math.round(bCm(v0)) + ' cm yapıldı') + (malz ? ', malzeme ' + ((C.DUVAR_MALZ[malz] || {}).ad || malz) : '') + '.' + (kabuk ? ' Not: bu duvar tek parça bir kabuğun bölümü; kalınlık bütün kabuğa uygulandı.' : '') }; }
    var ops2 = degistirOps(d, L.filter(function (w) { return !w.kapali && w.p.length >= 2; }), function (y) { var n = y.p.length, a = y.p[n - 2], b = y.p[n - 1], u = unit(sub(b, a)), l = len(sub(b, a)), yeni = yon ? l + yon * v0 : v0; if (yeni < cmB(10)) return; y.p[n - 1] = add(a, mul(u, yeni)); });
    if (!ops2.length) return hata('Kapalı duvarın boyu değiştirilemez; odayı büyütmek için "salonu doğuya 1 m büyüt" yaz.');
    return { ad: 'Duvar boyu', ops: ops2, n: ops2.length, komut: 'STRETCH', mesaj: ops2.length + ' duvarın boyu ' + (yon ? (yon > 0 ? fcm(v0) + ' uzatıldı' : fcm(v0) + ' kısaltıldı') : fcm(v0) + ' yapıldı') + ' (son ucundan).' };
  }
  if (tip === 'text' || tip === 'mtext') { var hh = nn.length ? cmB(uzCm(nn[0])) : null; return { ad: 'Yazı boyu', ops: degistirOps(d, L, function (y) { y.h = hh != null && !yon ? hh : y.h * (yon > 0 ? 1.5 : 1 / 1.5); }), n: L.length, mesaj: L.length + ' yazının boyu değişti.' }; }
  if (tip === 'circle') { if (!nn.length) return E.olcekle(d, c); var r = cmB(uzCm(nn[0])) / (/cap/.test(c.t) ? 2 : 1); return { ad: 'Daire boyu', ops: degistirOps(d, L, function (y) { y.r = yon ? Math.max(1e-6, y.r + yon * r) : r; }), n: L.length, mesaj: L.length + ' daire güncellendi.' }; }
  return E.olcekle(d, c);
};
/* ---- AYARLA: tür, malzeme, renk, çizgi tipi, kalınlık, katman ---- */
E.ayarla = function (d, c) {
  var katmana0 = /([a-z0-9_\-]+)\s+katmanina\s+(?:al|tasi|koy|gonder)/.exec(c.t); if (katmana0) return E.katmanaAl(d, c, katmana0[1]);
  if (/\bkatman/.test(c.t) && !c.tur) return E.katman(d, c);
  if (c.tur === 'kapi' && /\b(ice|iceri|iceriye|disa|disari|disariya)\s*(dogru\s*)?acil/.test(c.t)) return kapiAcilis(d, c, /\bic/.test(c.t) ? 1 : -1);
  if (c.tur === 'mahal' && (c.tir.length || /\badi|adini|ismini/.test(c.t))) return E.adlandir(d, c);
  var renk = null; Object.keys(RENK).forEach(function (k) { if (new RegExp('\\b' + k).test(c.t)) renk = RENK[k]; });
  var ct = /\bkesik|\bkesikli/.test(c.t) ? 'kesik' : /\beksen (cizgisi|tipi)|\beksen yap/.test(c.t) ? 'eksen' : /\bsurekli|\bduz cizgi/.test(c.t) ? null : undefined;
  var malz = malzBul(c.t), turK = /cift kanat|cift cam|cift kanatli/.test(c.t) ? 'cift' : /surgulu|surme|surgu/.test(c.t) ? 'surgu' : /tek kanat|tek cam|tek kanatli/.test(c.t) ? 'tek' : null;
  var kalM = /(\d+(?:[.,]\d+)?)\s*mm\s*(?:kalin|cizgi)|cizgi kalinligi(?:ni)?\s*(\d+(?:[.,]\d+)?)/.exec(c.t);
  var katmana = /([a-z0-9_\-]+)\s+katmanina\s+(?:al|tasi|koy|gonder)/.exec(c.t);
  if (katmana) return E.katmanaAl(d, c, katmana[1]);
  if (malz && c.sayi.length) return E.boyut(d, c, 0);
  if (!renk && ct === undefined && !malz && !turK && !kalM) {
    if (c.sayi.length || /\b(buyuk|kucuk|genis|dar|kalin|ince|uzun|kisa)\b/.test(c.t)) return E.boyut(d, c, /\bbuyuk|genis|kalin|uzun\b/.test(c.t) && !c.sayi.length ? 1 : 0);
    return null;
  }
  var h = hedefBul(d, c); if (!h.L) return h; var L = h.L.map(function (x) { return x.v; }), ops, ne;
  if (turK) { var uy = L.filter(function (v) { return v.tip === 'kapi' || v.tip === 'pencere'; }); if (!uy.length) return hata('Tür yalnız kapı/pencere için değişir.'); if (turK === 'surgu' && uy.some(function (v) { return v.tip === 'pencere'; })) turK = 'cift';
    ops = degistirOps(d, uy, function (y) { y.tur = turK; }); ne = 'tür: ' + ({ tek: 'tek', cift: 'çift', surgu: 'sürme' })[turK]; }
  else if (malz) { var dv = L.filter(function (v) { return v.tip === 'duvar'; }); if (!dv.length) return hata('Malzeme yalnız duvara verilir.'); ops = degistirOps(d, dv, function (y) { y.malz = malz; }); ne = 'malzeme: ' + ((C.DUVAR_MALZ[malz] || {}).ad || malz); }
  else { /* ortak görünüm alanları (renk, ct, kal) güncelle işleminde izinli değil: doğrudan işlem */
    var kv = kalM ? Math.min(2.11, parseFloat((kalM[1] || kalM[2]).replace(',', '.'))) : null, ids0 = L.map(function (v) { return v.id; }); ne = [renk ? 'renk' : '', ct !== undefined ? 'çizgi tipi' : '', kalM ? 'çizgi kalınlığı' : ''].filter(Boolean).join(', ');
    if (renk && !/^#[0-9a-f]{6}$/i.test(renk)) return hata('Renk geçersiz.');
    return { ad: 'Özellik: ' + ne, n: L.length, risk: L.length > RISK_N, komut: 'MATCHPROP', fn: function (dd) { ids0.forEach(function (id) { var y = C.bul(dd, id); if (!y) return; if (renk) y.renk = renk; if (ct !== undefined) { if (ct) y.ct = ct; else delete y.ct; } if (kv != null) y.kal = kv; }); return { mesaj: L.length + ' nesnede ' + ne + ' değişti.', ids: ids0 }; } }; }
  if (!ops.length) return hata('Zaten öyle; değişecek bir şey yok.');
  return { ad: 'Özellik: ' + ne, ops: ops, n: ops.length, risk: ops.length > RISK_N, komut: 'MATCHPROP', mesaj: ops.length + ' nesnede ' + ne + ' değişti.' };
};
E.katmanaAl = function (d, c, ad) {
  var A0 = ad.toLocaleUpperCase('tr'), kat = d.katman.filter(function (k) { return katla(k.ad) === katla(ad); })[0];
  var c2 = Object.assign({}, c); c2.t = c.t.replace(/[a-z0-9_\-]+\s+katmanina.*$/, ''); var h = hedefBul(d, c2); if (!h.L) return h;
  var ops = []; if (!kat) ops.push({ op: 'katmanEkle', ad: A0 });
  ops.push({ op: 'katman', ids: h.L.map(function (x) { return x.v.id; }), katman: kat ? kat.ad : A0 });
  return { ad: 'Katmana al', ops: ops, n: h.L.length, risk: h.L.length > RISK_N, mesaj: h.L.length + ' nesne ' + (kat ? kat.ad : A0) + ' katmanına alındı' + (kat ? '' : ' (katman yeni oluşturuldu)') + '.' };
};
/* kapı içe / dışa açılsın (odaya göre) */
var kapiAcilis = function (d, c, ice) {
  var h = hedefBul(d, c); if (!h.L) return h; var M = c.mahal.map(function (x) { return x.m; });
  var ops = degistirOps(d, h.L.map(function (x) { return x.v; }), function (y) { var g = C.duvarNokta(d, y.duvar, y.s); if (!g) return; var yon = null;
    if (M.length && M[0].sinir) { var ic = poliIc(M[0].sinir, add(g.p, mul(g.n, g.h + cmB(30)))); yon = (ic ? 1 : -1) * ice; }
    else { var kd = kapaliDuvarlar(d)[0]; if (kd) { var ic2 = poliIc(kd.p, add(g.p, mul(g.n, g.h + cmB(30)))); yon = (ic2 ? 1 : -1) * ice; } }
    y.yon = yon == null ? -(y.yon || 1) : yon; });
  if (!ops.length) return hata('Kapı zaten ' + (ice > 0 ? 'içe' : 'dışa') + ' açılıyor.');
  return { ad: 'Kapı açılışı', ops: ops, n: ops.length, komut: 'KAPI', mesaj: ops.length + ' kapı ' + (ice > 0 ? 'içe' : 'dışa') + ' açılacak şekilde çevrildi.' };
};
/* ---- ADLANDIR ---- */
E.adlandir = function (d, c) {
  var M = c.mahal.map(function (x) { return x.m; }); var m = M[0] || secili(d).filter(function (v) { return v.tip === 'mahal'; })[0];
  if (!m) return hata('Hangi odanın adı? Örn. salonun adını "OTURMA ODASI" yap.');
  var yeni = c.tir[0];
  if (!yeni) { var r = /(?:adini|adi|ismini)\s+(.+?)\s+(?:yap|olsun|koy|degistir)/.exec(katla(c.ham)) || /\s(.+?)\s+olarak\s+(?:adlandir|degistir)/.exec(katla(c.ham)); if (r) { var hamK = katla(c.ham), i = hamK.indexOf(r[1]); yeni = c.ham.slice(i, i + r[1].length); } }
  if (!yeni) return hata('Yeni adı tırnak içinde yaz: salonun adını "YAŞAM ALANI" yap.');
  yeni = String(yeni).trim().toLocaleUpperCase('tr').slice(0, 40);
  return { ad: 'Mahal adı', ops: [{ op: 'guncelle', id: m.id, alan: { ad: yeni } }], n: 1, komut: 'MAHAL', mesaj: m.ad + ' → ' + yeni + '.' };
};
/* ---- TARA ---- */
E.tara = function (d, c) {
  var M = c.mahal.map(function (x) { return x.m; }); if (!M.length && c.hepsi) M = mahaller(d); if (!M.length) M = secili(d).filter(function (v) { return v.tip === 'mahal'; });
  var sinirlar = M.filter(function (m) { return m.sinir && m.sinir.length > 2; }).map(function (m) { return { m: m, s: [m.sinir] }; });
  if (!sinirlar.length) { var kp = secili(d).filter(function (v) { return v.tip === 'pline' && v.kapali; }); kp.forEach(function (v) { sinirlar.push({ m: null, s: [v.p] }); }); }
  if (!sinirlar.length) return hata('Neyi tarayayım? "salonu parke ile tara" ya da kapalı bir polyline seç.');
  var desen = 'ANSI31'; DESEN.forEach(function (x) { if (x[0].test(c.t) && desen === 'ANSI31') desen = x[1]; }); if (!C.DESEN[desen]) desen = 'ANSI31';
  var ops = []; if (!C.katman(d, 'TARAMA')) ops.push({ op: 'katmanEkle', ad: 'TARAMA', renk: '#8C96A8' });
  sinirlar.forEach(function (s) { ops.push({ op: 'ekle', v: { tip: 'hatch', k: 'TARAMA', sinir: s.s, desen: desen, aci: 0, olcek: C.taramaOlcek ? C.taramaOlcek(d, s.s) : 1 } }); });
  return { ad: 'Tarama', ops: ops, n: sinirlar.length, komut: 'HATCH', mesaj: sinirlar.map(function (s) { return s.m ? s.m.ad : 'seçili alan'; }).join(', ') + ': ' + desen + ' taraması eklendi.' };
};
/* ---- ÖLÇÜLENDİR ---- */
E.olculendir = function (d, c) {
  var M = c.mahal.map(function (x) { return x.m; }); if (!M.length && c.hepsi && /oda/.test(c.t)) M = mahaller(d);
  var kutular = [];
  if (M.length) M.forEach(function (m) { if (m.sinir) kutular.push({ ad: m.ad, b: kutuBirlesik([{ tip: 'pline', p: m.sinir, kapali: true }], d) }); });
  else { var L = secili(d); if (!L.length) L = d.v.filter(function (v) { return v.tip === 'duvar' && gorunur(d, v); }); if (!L.length) return hata('Ölçülendirecek bir şey yok.'); kutular.push({ ad: secili(d).length ? 'seçim' : 'plan', b: kutuBirlesik(L, d) }); }
  kutular = kutular.filter(function (k) { return k.b; }); if (!kutular.length) return hata('Oda sınırı yok; önce MAHALGUNCELLE.');
  var ops = []; if (!C.katman(d, 'OLCU')) ops.push({ op: 'katmanEkle', ad: 'OLCU', renk: '#7ED69A' });
  var ofs = cmB(M.length ? 40 : 120);
  kutular.forEach(function (k) { var b = k.b; ops.push({ op: 'ekle', v: { tip: 'dim', k: 'OLCU', t: 'lin', p1: [b[0], b[1]], p2: [b[2], b[1]], off: -ofs, yon: 'y' } }); ops.push({ op: 'ekle', v: { tip: 'dim', k: 'OLCU', t: 'lin', p1: [b[2], b[1]], p2: [b[2], b[3]], off: ofs, yon: 'd' } }); });
  return { ad: 'Ölçülendir', ops: ops, n: kutular.length * 2, komut: 'DIMLIN', mesaj: kutular.map(function (k) { return k.ad + ' ' + fcm(k.b[2] - k.b[0]) + ' × ' + fcm(k.b[3] - k.b[1]); }).join(' · ') + ' ölçüleri eklendi.' };
};
/* ---- SEÇ / YAKINLAŞ ---- */
E.sec = function (d, c) { var h = hedefBul(d, c); if (!h.L) return h; var ids = h.L.map(function (x) { return x.v.id; }); return { ad: 'Seç', gorsel: true, n: ids.length, calis: function () { U.sec = ids.slice(); if (A.secimDegisti) A.secimDegisti(); U.ciz(); return ids.length + ' ' + (TUR_AD[c.tur] || 'nesne') + ' seçildi. Şimdi "sil", "taşı", "kırmızı yap" gibi yazabilirsin.'; } }; };
E.yakinlas = function (d, c) {
  if (/uzaklas/.test(c.t) && !c.tur && !c.mahal.length) return { ad: 'Uzaklaş', gorsel: true, calis: function () { U.gor.z /= 1.6; U.ciz(); return 'Uzaklaştım.'; } };
  if (/tumunu|hepsini goster|tamamini|sigdir|kapsama/.test(c.t) || (!c.tur && !c.mahal.length && !c.secili && !/yakinlas/.test(c.t))) return { ad: 'Tümünü göster', gorsel: true, calis: function () { U.kapsamaGit(); return 'Çizimin tamamı ekranda.'; } };
  if (!c.tur && !c.mahal.length && !c.secili) return { ad: 'Yakınlaş', gorsel: true, calis: function () { U.gor.z *= 1.6; U.ciz(); return 'Yakınlaştım.'; } };
  var h = hedefBul(d, Object.assign({}, c, { hepsi: c.hepsi || !c.ordinal })); if (!h.L) return h; var b = kutuBirlesik(h.L.map(function (x) { return x.v; }), d); if (!b) return hata('Kutu bulunamadı.');
  return { ad: 'Yakınlaş', gorsel: true, calis: function () { U.yakinlas(b, 1.5); vurgula(h.L.map(function (x) { return x.v.id; })); return 'Odaklandım: ' + (c.mahal.length ? c.mahal.map(function (x) { return x.m.ad; }).join(', ') : kimAd(h.L, c.tur)) + '.'; } };
};
/* ---- KATMAN ---- */
E.katman = function (d, c) {
  var tk = /([a-z0-9_\-]+)\s+katman(?:i|ini|in|inin)?\b/.exec(c.t), adK = tk ? tk[1] : null, kat = adK ? d.katman.filter(function (k) { return katla(k.ad) === adK; })[0] : null;
  var hepsi = /\b(butun|tum)\s+katman/.test(c.t), Lk = hepsi ? d.katman : kat ? [kat] : [];
  if (/(olustur|ekle|yeni|ac\b(?=.*yeni))/.test(c.t) && /katman/.test(c.t) && !kat) { var yeniAd = (c.tir[0] || (adK && adK !== 'yeni' ? adK : '')).toLocaleUpperCase('tr').replace(/[^A-Z0-9_ÇĞİÖŞÜ-]/g, '').slice(0, 24); if (!yeniAd) return hata('Katmanın adı ne olsun? Örn. MOBILYA katmanı oluştur.');
    return { ad: 'Katman oluştur', ops: [{ op: 'katmanEkle', ad: yeniAd }], n: 1, mesaj: yeniAd + ' katmanı oluşturuldu.' + (/aktif|gec/.test(c.t) ? '' : ' Aktif yapmak için "' + yeniAd + ' katmanını aktif yap".'), sonra: /aktif|gec/.test(c.t) ? function (dd) { dd.aktif = yeniAd; } : null }; }
  if (!Lk.length) return hata(adK ? '"' + adK.toLocaleUpperCase('tr') + '" adlı katman yok. Katmanlar: ' + d.katman.map(function (k) { return k.ad; }).join(', ') + '.' : 'Hangi katman? Örn. "MOBILYA katmanını gizle".');
  var ne = null, fn = null, renk = null; Object.keys(RENK).forEach(function (k) { if (new RegExp('\\b' + k).test(c.t)) renk = RENK[k]; });
  if (/gizle|kapat|sakla|gorunmez/.test(c.t)) { ne = 'gizlendi'; fn = function (k) { k.gorunur = false; }; }
  else if (/goster|\bac\b|acil|gorunur/.test(c.t)) { ne = 'gösteriliyor'; fn = function (k) { k.gorunur = true; }; }
  else if (/kilidini ac|kilidi ac|coz\b/.test(c.t)) { ne = 'kilidi açıldı'; fn = function (k) { k.kilit = false; }; }
  else if (/kilitle/.test(c.t)) { ne = 'kilitlendi'; fn = function (k) { k.kilit = true; }; }
  else if (/aktif|gec|varsayilan|cizim katmani yap/.test(c.t)) { var k0 = Lk[0]; return { ad: 'Aktif katman', fn: function (dd) { dd.aktif = k0.ad; return { mesaj: 'Aktif katman: ' + k0.ad + '.' }; }, n: 1 }; }
  else if (renk) { ne = 'rengi değişti'; fn = function (k) { k.renk = renk; }; }
  else if (/sil\b|kaldir/.test(c.t)) { var bos = Lk.filter(function (k) { return k.ad !== '0' && !d.v.some(function (v) { return v.k === k.ad; }); }); if (!bos.length) return hata('Katman boş değil (ya da 0 katmanı); önce nesnelerini sil ya da başka katmana al.'); return { ad: 'Katman sil', fn: function (dd) { dd.katman = dd.katman.filter(function (k) { return !bos.some(function (b) { return b.ad === k.ad; }); }); if (bos.some(function (b) { return b.ad === dd.aktif; })) dd.aktif = '0'; return { mesaj: bos.map(function (k) { return k.ad; }).join(', ') + ' katmanı silindi.' }; }, n: bos.length }; }
  if (!fn) return hata('Katmana ne yapayım? gizle, göster, kilitle, aktif yap, renk ver ya da sil.');
  var adlar = Lk.map(function (k) { return k.ad; });
  return { ad: 'Katman: ' + ne, n: Lk.length, fn: function (dd) { dd.katman.forEach(function (k) { if (adlar.indexOf(k.ad) >= 0) fn(k); }); return { mesaj: (hepsi ? 'Bütün katmanlar' : adlar.join(', ') + ' katmanı') + ' ' + ne + '.' }; } };
};
/* ---- BİLGİ ---- */
E.bilgi = function (d, c) {
  if (/alan/.test(c.t)) {
    var M = c.mahal.length ? c.mahal.map(function (x) { return x.m; }) : mahaller(d); if (!M.length) return hata('Çizimde mahal yok; alan için önce MAHAL ile odaları etiketle.');
    var top = 0, sat = M.map(function (m) { var a = C.mahalAlan(d, m); top += a || 0; return m.ad + ': ' + C.alanMetin(a); });
    return { ad: 'Alan', gorsel: true, calis: function () { return sat.join(' · ') + (M.length > 1 ? ' · <b>toplam net ' + C.alanMetin(top) + '</b>' : ''); }, html: true };
  }
  if (c.tur) { var h = hedefBul(d, Object.assign({}, c, { hepsi: true })); var n = h.L ? h.L.length : 0;
    return { ad: 'Sayım', gorsel: true, calis: function () { return (c.mahal.length ? c.mahal.map(function (x) { return x.m.ad; }).join(', ') + ' içinde ' : 'Çizimde ') + n + ' ' + TUR_AD[c.tur] + ' var.'; } }; }
  var say = {}; d.v.forEach(function (v) { say[v.tip] = (say[v.tip] || 0) + 1; });
  return { ad: 'Özet', gorsel: true, calis: function () { return Object.keys(say).map(function (k) { return ((C.TIP_ADLARI && C.TIP_ADLARI[k]) || k) + ': ' + say[k]; }).join(' · ') || 'Çizim boş.'; } };
};

/* ---- GENEL: görünüm, mod, dosya, komutlar ---- */
var MODAD = { grid: /\bizgara|\bgrid/, snap: /^(?!.*nesne).*(\byakala|\bsnap)/, ortho: /\borto|\bortho|\bdik mod/, polar: /\bpolar/, osnap: /\bnesne yakala|\bosnap|\bnesne kenet/ };
var genel = function (d, c) {
  var t = c.t;
  if (c.eylem === 'geri' || /^(geri al|undo)$/.test(t)) { var n = (/(\d+)\s*(adim|kez|kere|islem)/.exec(t) || [0, 1])[1]; return { ad: 'Geri al', gorsel: true, calis: function () { for (var i = 0; i < +n; i++) A.geriAl(); return +n + ' adım geri alındı.'; } }; }
  if (c.eylem === 'yinele') return { ad: 'Yinele', gorsel: true, calis: function () { A.yinele(); return 'Yinelendi.'; } };
  var mk = null; Object.keys(MODAD).forEach(function (k) { if (MODAD[k].test(t)) mk = k; });
  if (mk && /\b(ac|kapat|aktif|pasif|goster|gizle|ac\w*)\b/.test(t)) { var on = !/kapat|pasif|gizle/.test(t); return { ad: 'Mod', gorsel: true, calis: function () { U.mod[mk] = on; if (mk === 'ortho' && on) U.mod.polar = false; if (mk === 'polar' && on) U.mod.ortho = false; if (A.modYaz) A.modYaz(); U.ciz(); return mk.toLocaleUpperCase('tr') + ' ' + (on ? 'açık' : 'kapalı') + '.'; } }; }
  if (/\b(koyu|acik) (tema|mod)|temayi (degistir|ac|koyu|acik)/.test(t)) { var koyu = /koyu/.test(t) || (/degistir/.test(t) && U.tema !== 'koyu'); return { ad: 'Tema', gorsel: true, calis: function () { U.tema = koyu ? 'koyu' : 'acik'; D.body.classList.toggle('acik', !koyu); try { localStorage.setItem('acadex.cad.tema', U.tema); } catch (e) { } U.ciz(); return (koyu ? 'Koyu' : 'Açık') + ' tema.'; } }; }
  if (/\bdxf\b/.test(t) && /(aktar|indir|kaydet|ver|al)/.test(t)) return { ad: 'DXF', gorsel: true, calis: function () { C.indir(C.dosyaAdi(d, 'dxf'), C.dxfYaz(d), 'application/dxf'); return 'DXF indirildi (AutoCAD\'de açılır).'; } };
  if (/\b(pdf|cikti|yazdir|plot)\b/.test(t)) return { ad: 'Çıktı', gorsel: true, calis: function () { if (A.disaAktar) A.disaAktar(); return 'Dışa aktarma penceresini açtım: PDF/PNG/SVG/DXF seç.'; } };
  if (/\bdisa aktar|export\b/.test(t)) return { ad: 'Dışa aktar', gorsel: true, calis: function () { if (A.disaAktar) A.disaAktar(); return 'Dışa aktarma penceresi açık.'; } };
  if (/\b(kaydet|surum al|yedekle)\b/.test(t)) return { ad: 'Kaydet', gorsel: true, calis: function () { var ok = C.otoKayit ? C.otoKayit(d) : false; if (/surum|yedek/.test(t) && A.surumAc) A.surumAc(); return ok ? 'Kaydedildi (bu cihazda). Sürüm/bulut için Kaydet menüsü.' : 'Kaydetme penceresini açtım.'; } };
  if (/\b(pafta|layout|antet)\b/.test(t)) return { ad: 'Pafta', gorsel: true, calis: function () { if (A.pafta) A.pafta(); return 'Pafta düzeni açık: kâğıt boyutu, ölçek ve antet.'; } };
  if (/\b(3b|3d|maket\w*|gezinti\w*|ucboyut|uc boyut)\b/.test(t)) return { ad: '3B', gorsel: true, calis: function () { K.basla('3B'); return '3B maket açıldı; içeride gezmek için "İçeride gez".'; } };
  if (/\b(yonetmelik|imar)\b/.test(t) && /(kontrol|denetle|bak|uygun)/.test(t)) return { ad: 'Yönetmelik', gorsel: true, calis: function () { K.basla('YONETMELIK'); return 'Yönetmelik kontrolünü başlattım.'; } };
  if (/\b(kontrol et|hatalari bul|denetle|hata var mi|incele)\b/.test(t)) return { ad: 'Kontrol', gorsel: true, calis: function () { if (A.kontrol) A.kontrol(); return 'Kontrol bitti: ' + (A.ozet ? A.ozet(A.bulgular) : '') + '. Ayrıntılar Inspector sekmesinde.'; } };
  if (/\brapor\b/.test(t)) return { ad: 'Rapor', gorsel: true, calis: function () { if (A.rapor) A.rapor(); return 'Proje raporu açıldı.'; } };
  if (/oda alanlarini guncelle|mahalleri guncelle|alanlari guncelle/.test(t)) return { ad: 'Mahal güncelle', fn: function (dd) { var n = C.mahalGuncelle ? C.mahalGuncelle(dd) : 0; return { mesaj: n + ' mahal alanı güncellendi.' }; }, n: 1 };
  if (/\bbirim(i)?\b/.test(t)) { var b = /\b(mm|cm|m|metre|santim|inch)\b/.exec(t.replace(/birim(i)?/, '')); if (b) { var bb = { metre: 'm', santim: 'cm' }[b[1]] || b[1]; return { ad: 'Birim', ops: [{ op: 'birim', deger: bb }], n: 1, mesaj: 'Birim etiketi ' + bb + ' oldu (geometri ölçeklenmedi; gerekirse "hepsini 10 kat küçült").' }; } }
  return null;
};
/* bilinen komut adı ya da Türkçe karşılığı geçiyorsa komutu başlat, sayı/koordinatları sırayla gir */
var komutAdi = function (t) {
  var T = K.TANIM || {}, en = null, enL = 0;
  Object.keys(T).forEach(function (k) { var tn = T[k], adlar = [k].concat(tn.kisa || []).concat([tn.tr]);
    adlar.forEach(function (a) { var ka = katla(a); if (ka.length < 3) return; if (new RegExp('(^|\\s)' + ka.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$|[a-z]{0,4}\\b)').test(t) && ka.length > enL) { en = k; enL = ka.length; } }); });
  return en;
};
var genelKomut = function (d, c) {
  var ad = komutAdi(c.t); if (!ad) return null;
  var tn = K.TANIM[ad], girdi = [];
  c.koor.forEach(function (p) { girdi.push(p[0] + ';' + p[1]); });
  if (!c.koor.length) c.sayi.forEach(function (n) { girdi.push(String(n.b === 'm' && d.birim === 'cm' ? n.v * 100 : n.v)); });
  return { ad: tn.tr, gorsel: true, calis: function () {
    K.basla(ad); var gir = 0; girdi.forEach(function (g) { if (K.aktif) { K.girdi(g); gir++; } });
    var ist = K.aktif && K.aktif.metin; var gEl = D.getElementById && D.getElementById('cd-girdi'); if (gEl && K.aktif) gEl.focus();
    return '<b>' + X(tn.tr) + '</b> komutunu başlattım' + (gir ? ' ve ' + gir + ' değeri girdim' : '') + '. ' + (K.aktif ? 'Şimdi: <i>' + X(ist || '') + '</i>' : 'Tamamlandı.') + '<br><span class="cd-not">Komut satırı: <code>' + X(tn.satir || ad) + '</code></span>'; }, html: true };
};

/* yan cümleyi plana çevir */
var GECIR = /\b(nasil|nedir|neden|nicin|ne ise yarar|ogret|anlat|acikla|oner|tavsiye|hangisi|karsilastir|detay|kesit(?! isaret)|taslak|plan(i)? ciz|oda ciz|kat plani|daire tasla|kolon izgara|izgara olustur|olmali|olmasi gerek|gerekir|yeterli mi|uygun mu|aralikla)|\d\s*\+\s*1|\b\d\s*x\s*\d\s*kolon/;
var planla = function (d, metin, oncekiC) {
  var c = coz1(d, metin);
  if (oncekiC) { ['tur', 'mahal', 'konum', 'ids'].forEach(function (k) { if ((!c[k] || (Array.isArray(c[k]) && !c[k].length)) && oncekiC[k] && c.eylem !== 'geri') { if (k !== 'konum' || !c.hareket) c[k] = oncekiC[k]; } }); if (!c.tur && !c.mahal.length && KM.son && KM.son.length && c.eylem !== 'geri') c.bunu = true; }
  c.planCoz = true;
  var bilinmeyen = ODA_KOK.filter(function (k) { return new RegExp('\\b' + k + '[a-z]*\\b').test(c.t) && !c.mahal.some(function (x) { return katla(x.m.ad).indexOf(k) >= 0; }); });
  if (bilinmeyen.length && !c.mahal.length && mahaller(d).length && !GECIR.test(c.t)) return { c: c, p: hata('Çizimde "' + bilinmeyen[0].toLocaleUpperCase('tr') + '" adlı oda yok. Odalar: ' + mahaller(d).map(function (m) { return m.ad; }).join(', ') + '.') };
  var g = genel(d, c); if (g) return { c: c, p: g };
  if (GECIR.test(c.t) && !/\b(sil|kaldir|tasi|kaydir|kopyala|dondur|aynala)\b/.test(c.t)) return { c: c, p: null, gecir: true };
  if (/\b(oda|mekan|hacim)\b.*\bciz\b|\bciz\b.*\b(oda|mekan)\b/.test(c.t) && !c.mahal.length) return { c: c, p: null, gecir: true };
  var e = c.eylem, p = null;
  if (/\bmentese/.test(c.t) && e !== 'sil') { if (!c.tur || c.tur === 'mahal') c.tur = 'kapi'; return { c: c, p: E.dondur(d, Object.assign(c, { t: c.t + ' mentese' })) }; }
  if (e === 'bilgi') p = E.bilgi(d, c);
  else if (e === 'ogret') return { c: c, p: null, gecir: true };
  else if (e === 'adlandir') p = E.adlandir(d, c);
  else if (e === 'olculendir') p = E.olculendir(d, c);
  else if (e === 'tara') p = E.tara(d, c);
  else if (e === 'sec') p = E.sec(d, c);
  else if (e === 'yakinlas') p = E.yakinlas(d, c);
  else if (/\bkatman/.test(c.t) && !/katmanina/.test(c.t) && (!c.tur || /[a-z0-9_\-]+\s+katman(?:i|ini|in|inin)?\b/.test(c.t))) p = E.katman(d, c);
  else if (e === 'sil') p = E.sil(d, c);
  else if (e === 'kopyala') p = E.kopyala(d, c);
  else if (e === 'aynala') p = E.aynala(d, c);
  else if (e === 'dondur') p = (/\bcevir/.test(c.t) && /olarak|\b(cift|tek|surgu|surme)\w*/.test(c.t) && !/yon|ters|mentese/.test(c.t)) ? E.ayarla(d, c) : E.dondur(d, c);
  else if (e === 'olcekle') p = E.olcekle(d, c);
  else if (e === 'buyut' || e === 'kucult') { var yn = e === 'buyut' ? 1 : -1; p = (c.tur === 'mahal' || (!c.tur && c.mahal.length)) ? odaBoyut(d, c, yn) : E.boyut(d, c, yn); }
  else if (e === 'tasi') p = /katmanina/.test(c.t) ? E.ayarla(d, c) : E.tasi(d, c);
  else if (e === 'ekle') p = E.ekle(d, c);
  else if (e === 'ayarla') p = E.ayarla(d, c);
  if (!p && (e === 'ekle' || /\b(baslat|calistir|komutu\w*|kullan)\b/.test(c.t) || (!e && c.t.split(' ').length <= 3 && !c.tur))) p = genelKomut(d, c);
  return { c: c, p: p };
};
KM.planla = function (metin) { return planla(U.d, metin); };

/* =============================== 7. UYGULAYICI =============================== */
var mesajF = function () { var Y = W.CACADIA; return Y && (Y.mesaj || (Y.hibrit && Y.hibrit.mesaj)); };
var vurgula = function (ids) { if (!ids || !ids.length) return; U.vurgu = ids.slice(0, 400); U.ciz(); clearTimeout(KM._vt); KM._vt = setTimeout(function () { U.vurgu = []; U.ciz(); }, 1500); };
var uygula = function (p) {
  var d = U.d, s0 = C.surum || 0, sonucM = null, ids = [];
  if (p.calis) { var r0 = p.calis(); return { mesaj: r0, html: p.html }; }
  if (p.ops) {
    var h = C.denetle(d, p.ops); if (h.length) return { hata: 'Güvenlik denetimi reddetti: ' + h[0] };
    C.islem(d, 'Acadia: ' + p.ad, function (dd) { var y = C.uygula(dd, p.ops); ids = y.concat(p.ops.reduce(function (a, o) { return a.concat(o.ids || (o.id ? [o.id] : [])); }, [])); if (p.sonra) p.sonra(dd); });
    sonucM = p.mesaj;
  } else if (p.fn) {
    C.islem(d, 'Acadia: ' + p.ad, function (dd) { var r = p.fn(dd) || {}; sonucM = r.mesaj; ids = r.ids || []; });
  }
  if (A.yenile) A.yenile(); U.ciz();
  KM.son = ids.filter(function (id) { return C.bul(U.d, id); }); vurgula(KM.son);
  return { mesaj: sonucM || 'Tamam.', degisti: (C.surum || 0) - s0 };
};
/* önizleme: kopyada çalıştır, farkı göster */
var onizle = function (p) {
  var d = U.d;
  if (p.ops) { var s = C.dene(d, p.ops); if (!s.ok) return { hata: s.hata.join('; ') }; var yeni = s.d.v.filter(function (v) { return s.yeni.indexOf(v.id) >= 0; }); var eski = p.ops.reduce(function (a, o) { return a.concat(o.ids || (o.id ? [o.id] : [])); }, []).map(function (id) { return C.bul(d, id); }).filter(Boolean); U.hayalet = { sil: eski, yeni: yeni }; U.ciz(); return { ok: true, bulgu: s.yeniBulgu || [] }; }
  if (p.fn && C.kl) { var k = C.kl(d); p.fn(k); var M0 = {}; d.v.forEach(function (v) { M0[v.id] = v; }); var M1 = {}; k.v.forEach(function (v) { M1[v.id] = v; }); var sil = d.v.filter(function (v) { return !M1[v.id] || (C.esit && !C.esit(v, M1[v.id])); }); var yeni2 = k.v.filter(function (v) { return !M0[v.id] || (C.esit && !C.esit(v, M0[v.id])); }); U.hayalet = { sil: sil, yeni: yeni2 }; U.ciz(); return { ok: true, bulgu: [] }; }
  return { ok: true, bulgu: [] };
};
KM.onizle = onizle; KM.uygula = uygula;

/* sohbet */
var stil = function () { if (!D.getElementById || D.getElementById('km-stil')) return; var s = D.createElement('style'); s.id = 'km-stil';
  s.textContent = '.cd-m.a{color:#1E2433}.cd-m.a code{color:#3B2FA0}.km-k{display:grid;gap:4px}.km-s{display:flex;gap:6px;align-items:baseline;font-size:12.5px;line-height:1.45}.km-s i{font-style:normal;font-weight:800;width:14px;flex:none}.km-s.ok i{color:#1F9D63}.km-s.ok i::before{content:"✓"}.km-s.hata i{color:#E5544A}.km-s.hata i::before{content:"!"}.km-s.soru i{color:#2F6BFF}.km-s.soru i::before{content:"?"}.km-s.bekle i{color:#F2994A}.km-s.bekle i::before{content:"…"}.km-s code{font-size:11px;opacity:.75}.km-ip{font-size:11.5px;opacity:.72;margin-top:2px}';
  D.head.appendChild(s); };
var satir = function (kim, html) { return '<div class="km-s ' + kim + '"><i></i><span>' + html + '</span></div>'; };
/* zincirli istek: her yan cümle sırayla planlanıp uygulanır */
KM.yurut = function (metin, o) {
  o = o || {}; stil();
  var mesaj = o.mesaj || mesajF(), hamParca = bolHam(metin);
  var kart = mesaj ? mesaj('a', '<div class="km-k"></div>') : null, kk = kart && kart.querySelector ? kart.querySelector('.km-k') : null;
  var ekle = function (kim, html) { if (kk) { kk.insertAdjacentHTML('beforeend', satir(kim, html)); var l = kart.parentNode; if (l) l.scrollTop = l.scrollHeight; } if (o.log) o.log(kim, html); };
  var ogret = [], i = 0, onceki = null, rapor = [];
  var sonraki = function () {
    if (i >= hamParca.length) { if (ogret.length && kk) kk.insertAdjacentHTML('beforeend', '<div class="km-ip">Kendin yapmak istersen: ' + ogret.slice(0, 3).map(function (s) { return '<code>' + X(s) + '</code>'; }).join(' · ') + ' · Ctrl+Z geri alır</div>'); if (o.bitti) o.bitti(rapor); return; }
    var parca = hamParca[i++], r = planla(U.d, parca, onceki);
    onceki = r.c;
    if (!r.p) { if (r.gecir && hamParca.length === 1) { if (kart && kart.remove) kart.remove(); if (o.gecir) o.gecir(); rapor.push({ gecir: true }); return; }
      ekle('hata', 'Bunu anlayamadım: <i>' + X(parca) + '</i>'); rapor.push({ hata: 'anlasilmadi' }); if (o.anlasilmadi) o.anlasilmadi(parca); sonraki(); return; }
    var p = r.p;
    if (p.hata) { ekle('hata', X(p.hata)); rapor.push({ hata: p.hata }); return; }
    if (p.soru) { ekle('soru', X(p.soru)); KM.bekleyen = { metin: parca, kalan: hamParca.slice(i) }; rapor.push({ soru: p.soru }); return; }
    if (p.risk && !o.onaysiz) {
      var on = onizle(p); if (on.hata) { ekle('hata', 'Plan denetimden geçmedi: ' + X(on.hata)); return; }
      ekle('bekle', '<b>' + X(p.ad) + '</b> · ' + p.n + ' nesne etkilenecek. Tuvalde kırmızı: silinecek, yeşil: yeni. <span class="cd-row" style="display:inline-flex;gap:6px;margin-left:4px"><button type="button" class="cd-btn pri" data-km="u">Uygula</button><button type="button" class="cd-btn ince" data-km="v">Vazgeç</button></span>');
      var bt = kk && kk.querySelectorAll('[data-km]'); rapor.push({ onay: p.ad });
      KM.bekleyenOnay = function (evet) { KM.bekleyenOnay = null; U.hayalet = null; if (bt) [].forEach.call(bt, function (b) { b.disabled = true; }); if (!evet) { U.ciz(); ekle('hata', 'Vazgeçildi; çizim değişmedi.'); return; } var u = uygula(p); ekle(u.hata ? 'hata' : 'ok', u.html ? u.mesaj : X(u.hata || u.mesaj)); if (p.komut && komutSatir(p.komut)) ogret.push(komutSatir(p.komut)); sonraki(); };
      if (bt) [].forEach.call(bt, function (b) { b.onclick = function () { if (KM.bekleyenOnay) KM.bekleyenOnay(b.getAttribute('data-km') === 'u'); }; });
      return;
    }
    var u = uygula(p); rapor.push(u.hata ? { hata: u.hata } : { ok: p.ad, mesaj: u.mesaj });
    ekle(u.hata ? 'hata' : 'ok', u.html ? u.mesaj : X(u.hata || u.mesaj));
    if (u.hata) return;
    if (p.komut && komutSatir(p.komut) && ogret.indexOf(komutSatir(p.komut)) < 0) ogret.push(komutSatir(p.komut));
    sonraki();
  };
  sonraki();
  return rapor;
};
/* ham metni de aynı yerlerden böl (tırnak içi ve büyük harfler korunsun) */
var bolHam = function (metin) {
  var ham = String(metin), kat = katla(ham), parca = bol(kat); if (parca.length <= 1) return [ham.trim()];
  /* katlama uzunluğu korur (tek karakter eşlemeleri) → konumla böl */
  var out = [], i0 = 0; parca.forEach(function (p) { var j = kat.indexOf(p.split(' ')[0], i0); if (j < 0) j = i0; out.push(j); i0 = j + 1; });
  return out.map(function (j, k) { var son = k + 1 < out.length ? out[k + 1] : ham.length; return ham.slice(j, son).replace(/^[\s,;.]+|[\s,;.]+$/g, '').replace(/\s*(?:,|;|\bsonra\b|\bardından\b|\bve\b)\s*$/i, '').trim(); }).filter(Boolean);
};
KM.bolHam = bolHam;

/* =============================== 8. BULUT (serbest cümle → kalıp cümle) =============================== */
var KALIP = ['{oda}nın {yön} duvarını kaldır', '{oda}ya {n} pencere ekle', '{oda} ile {oda} arasına kapı ekle', 'pencereyi {cm} cm yap', 'seçili duvarları {cm} cm yap',
  '{oda}yı {yön}ya {m} m büyüt', 'seçili nesneleri {m} m sağa taşı', 'kapının yönünü çevir', '{oda}nın adını "{AD}" yap', '{oda}yı parke ile tara', '{oda}yı ölçülendir',
  'bütün pencereleri seç', '{KATMAN} katmanını gizle', 'seçili duvarları tuğla yap', 'kaydet', '3B aç', 'yönetmelik kontrol et'];
KM.bulut = function (metin, cb) {
  var Y = W.CACADIA, B = Y && Y.hibrit && Y.hibrit.bulut; if (!B || !W.fetch) { cb(null); return; }
  var tk = null; try { var r = localStorage.getItem(B.oturum); var o = r && JSON.parse(r); tk = o && (o.access_token || (o.currentSession && o.currentSession.access_token)); } catch (e) { tk = null; }
  if (!tk) { cb(null, 'giris'); return; }
  var d = U.d, say = {}; d.v.forEach(function (v) { say[v.tip] = (say[v.tip] || 0) + 1; });
  var govde = { action: 'komut', soru: String(metin).slice(0, 400), kalip: KALIP, baglam: { mahaller: mahaller(d).map(function (m) { return m.ad; }).slice(0, 40), katmanlar: d.katman.map(function (k) { return k.ad; }).slice(0, 40), sayilar: say, secili: (U.sec || []).length, komutlar: Object.keys(K.TANIM || {}).slice(0, 120) } };
  var bitti = false, zt = setTimeout(function () { if (!bitti) { bitti = true; cb(null, 'zaman'); } }, 12000);
  W.fetch(B.url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk, apikey: B.anahtar }, body: JSON.stringify(govde) })
    .then(function (r) { return r.json().catch(function () { return null; }); })
    .then(function (j) { if (bitti) return; bitti = true; clearTimeout(zt); cb(j && Array.isArray(j.cumleler) ? j : null, j && j.error); })
    .catch(function () { if (bitti) return; bitti = true; clearTimeout(zt); cb(null, 'ag'); });
};

/* =============================== 9. ACADIA BAĞLANTISI =============================== */
var ORNEK = 'Örnekler: "salonun kuzey duvarını kaldır", "mutfağa 2 pencere ekle", "pencereyi 150 yap", "salonu doğuya 1 m büyüt", "bütün kapıları seç", "MOBILYA katmanını gizle".';
var gonder = function (t, gec) {
  var mesaj = mesajF(); if (W.CACW && W.CACW.ac && W.CACW.acikMi && !W.CACW.acikMi()) W.CACW.ac(false);
  var N = normal(t);
  if (KM.bekleyenOnay && /^(evet|tamam|uygula|olur|onayla|hayir|vazgec|iptal)\b/.test(N.t)) { if (mesaj) mesaj('o', X(t)); KM.bekleyenOnay(/^(evet|tamam|uygula|olur|onayla)/.test(N.t)); return; }
  var metin = t;
  if (KM.bekleyen) { var b = KM.bekleyen; KM.bekleyen = null; if (/^(vazgec|iptal|bosver|bos ver)/.test(N.t)) { if (mesaj) { mesaj('o', X(t)); mesaj('a', 'Tamam, bıraktım.'); } return; } metin = b.metin + ' ' + t + (b.kalan && b.kalan.length ? ', ' + b.kalan.join(', ') : ''); }
  if (mesaj) mesaj('o', X(t));
  var anlasilmayan = [];
  KM.yurut(metin, { mesaj: mesaj, gecir: gec, anlasilmadi: function (p) { anlasilmayan.push(p); }, bitti: function () {
    if (!anlasilmayan.length) return;
    KM.bulut(anlasilmayan.join(', '), function (j, neden) {
      if (j && j.cumleler.length) { if (mesaj) mesaj('a', '<span class="cd-ac-kay">bulut çeviri</span> Şöyle anladım: ' + j.cumleler.map(function (s) { return '<code>' + X(s) + '</code>'; }).join(' · ')); KM.yurut(j.cumleler.join(', '), { mesaj: mesaj }); return; }
      if (j && j.soru && mesaj) { mesaj('a', X(j.soru)); return; }
      if (mesaj) mesaj('a', (neden === 'giris' ? 'Serbest cümleleri çözmek için bulut gerekiyor (giriş yap). ' : '') + ORNEK);
    });
  } });
};
KM.gonder = gonder;
/* Acadia'ya gelen metin bu ajanın işi mi? (değilse zincirdeki sonraki katmana: çizim ajanı, doğrama, detay, çekirdek, bulut) */
var bizim = function (t) {
  var N = normal(t); if (KM.bekleyen || KM.bekleyenOnay) return true;
  if (/\?\s*$/.test(N.ham) && !/\b(kac|alani)\b/.test(N.t)) return false;
  var parca = bolHam(t);
  if (parca.length === 1) { var r = planla(U.d, parca[0]); if (r.gecir) return false; if (r.p) return true; return FIIL.test(N.t) && !GECIR.test(N.t) && turlerBul(N.t).length > 0; }
  return parca.some(function (p) { var r = planla(U.d, p); return r.p && !r.gecir; });
};
KM.bizim = bizim;
var bagla = function () {
  var Y = W.CACADIA; if (!Y || !Y.gonder || Y._km) return; Y._km = true; var g0 = Y.gonder;
  Y.gonder = function (t) {
    if (Y.bekleyen) return g0.apply(Y, arguments);
    var args = arguments; if (!bizim(t)) return g0.apply(Y, args);
    gonder(t, function () { g0.apply(Y, args); });
  };
};
/* komut satırı: bilinmeyen komut yerine cümle yazılırsa Acadia çalıştırır */
var kSar = function () { if (K._km) return; K._km = true; var oz = K.ozel;
  K.ozel = function (t) { if (oz && oz.call(K, t)) return true; if (!/\s/.test(String(t).trim())) return false; var r = planla(U.d, bolHam(t)[0]); if (!r.p) return false;
    K.logCb && K.logCb('Acadia › ' + t, 'komut'); KM.yurut(t, { mesaj: mesajF(), log: function (kim, html) { var tx = String(html).replace(/<[^>]+>/g, ''); K.logCb && K.logCb(tx, kim === 'ok' ? 'ok' : kim === 'hata' ? 'hata' : 'bilgi'); } }); return true; }; };
var TN = (K.ic && K.ic.tanimla) || K.tanimla; if (TN) TN({ ad: 'ACADIA', tr: 'Acadia\'ya yaptır', kisa: ['AC', 'YAPTIR', 'ASISTAN'], grup: 'mimari', aciklama: 'Tek satırla iste, Acadia CAD\'de yapsın: duvar kaldır, pencere ekle, oda büyüt, katman gizle, ölçülendir… Komut satırına doğrudan cümle de yazabilirsin.', satir: 'ACADIA → salona 2 pencere ekle', adimlar: ['İsteğini yaz', 'Acadia uygular (toplu işlerde önce önizleme)', 'Ctrl+Z ile geri al'],
  basla: function (c) { c.istem('Ne yapayım? (ör. salonun kuzey duvarını kaldır · mutfağa pencere ekle · pencereyi 150 yap)'); c.serbestMetin = function () { return true; }; c.deger = function (t) { c.bitir(); setTimeout(function () { var Y = W.CACADIA; if (Y && Y.gonder) Y.gonder(t); else KM.yurut(t, {}); }, 0); return true; }; } });
bagla(); kSar(); setTimeout(function () { bagla(); kSar(); }, 0);
})();
