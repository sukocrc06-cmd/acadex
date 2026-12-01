/* ===================== ACADEX CAD · ACADIA AJANI (1. aşama, 03.12.2026) =====================
   Bulut Acadia'yı projeyi OKUYAN ve ARAÇ KULLANAN bir ajana çevirir. Sunucu: supabase/functions/acadia-mimar (v2).
   - projeModeli(): çizimin yapısal özeti (mahaller + net alan, duvarlar, kapı/pencere genişlikleri, kolonlar, katmanlar,
     ölçü/yazı sayıları, Inspector bulguları, seçim). Dosyanın kendisi gitmez. ≤24 KB.
   - ARAC: modelin çağırdığı araçlar burada, CAD çekirdeğinde çalışır (kesin sayı çekirdekten gelir, model uydurmaz).
   - Döngü: soru → {tur:'arac'} → araçlar çalışır → sonuçlar `akis` ile geri → … → {tur:'cevap'} (en çok 4 tur).
   - İzin: proje özeti yalnız öğrenci izin verdiyse gider (localStorage 'acadex.cad.acadia.izin', kullanıcı başına).
     İzin yoksa soru proje modelsiz gider; model projeye dair kesin yargı vermez. Geri almak: komut satırına BULUTIZIN.
   - Projeyle ilgili sorular (oda, alan, kapı, yönetmelik, hata…) yerel bilgi tabanını atlayıp doğrudan ajana gider.
   Çekirdek bağlantıları: CACADIA.hibrit.{bulutCevap, gecmis, mesaj, ara}; bulutSor → ACADIA_AJAN.sor; cevap → ACADIA_AJAN.sonra. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, Y = window.CACADIA, D = document, W = window;
if (!C || !U || !Y || !Y.hibrit) return;
var G = C.G, X = U.esc;
var UC = 'https://yrcdvcsowblzmkpbmkut.supabase.co/functions/v1/acadia-mimar', ANAHTAR = 'sb_publishable_W_DZnHPY-I51nioiWOTJmw_FCnyFjxm', OTURUM = 'sb-yrcdvcsowblzmkpbmkut-auth-token';
var IZIN_A = 'acadex.cad.acadia.izin', PROJE_MAX = 24000, SONUC_MAX = 5500, ARAC_TUR = 4, ZAMAN = 25000;

/* ---------------- oturum ---------------- */
var oturum = function () { try { var o = JSON.parse(localStorage.getItem(OTURUM) || 'null'); var s = o && (o.access_token ? o : o.currentSession); if (!s || !s.access_token) return null; var u = s.user || {}; return { tk: s.access_token, uid: u.id || '', misafir: !!u.is_anonymous }; } catch (e) { return null; } };
var izinVar = function () { var o = oturum(); if (!o) return false; try { return !!(JSON.parse(localStorage.getItem(IZIN_A) || '{}')[o.uid]); } catch (e) { return false; } };
var izinYaz = function (v) { var o = oturum(); if (!o) return; var m = {}; try { m = JSON.parse(localStorage.getItem(IZIN_A) || '{}'); } catch (e) { m = {}; } if (v) m[o.uid] = Date.now(); else delete m[o.uid]; try { localStorage.setItem(IZIN_A, JSON.stringify(m)); } catch (e) { } };

/* ---------------- birimler ---------------- */
var mmK = function (d) { return (C.BIRIM[(d || U.d).birim] || C.BIRIM.mm).k; };     /* 1 birim = k mm */
var m = function (v, d) { return Math.round(v * mmK(d) / 1000 * 1000) / 1000; };     /* birim → m (3 basamak) */
var m2 = function (a, d) { var k = mmK(d) / 1000; return Math.round(a * k * k * 100) / 100; };
var cm = function (v, d) { return Math.round(v * mmK(d) / 10 * 10) / 10; };
var kes = function (s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
var km = function (d) { var o = {}; d.katman.forEach(function (k) { o[k.ad] = k; }); return o; };
var gorunur = function (d) { var k = km(d); return d.v.filter(function (v) { var t = k[v.k]; return !(t && !t.gorunur); }); };
var alanP = function (p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
var cevreP = function (p, kapali) { var s = 0; for (var i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (kapali && p.length > 2) s += Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]); return s; };
var kutu = function (v, d) { try { return G.kutu(v, d); } catch (e) { return null; } };
/* net mahal alanı m² cinsinden: C.mahalAlan zaten m² döner (birim çevrili); yoksa sınırdan hesapla */
var mahalM2 = function (d, v) { try { var a = C.mahalAlan(d, v); if (typeof a === 'number' && isFinite(a)) return Math.round(a * 100) / 100; } catch (e) { } return v.sinir && v.sinir.length > 2 ? m2(alanP(v.sinir), d) : 0; };
var uzunluk = function (v) {
  if (v.tip === 'line') return Math.hypot(v.x2 - v.x1, v.y2 - v.y1);
  if (v.tip === 'circle') return 2 * Math.PI * v.r;
  if (v.tip === 'arc') { try { return v.r * G.arcAci(v) * Math.PI / 180; } catch (e) { return 0; } }
  if ((v.tip === 'pline' || v.tip === 'duvar') && v.p) return cevreP(v.p, v.kapali);
  return 0;
};

/* tek nesnenin model için yalın özeti */
var nesneOzet = function (v, d) {
  var o = { id: v.id, tur: v.tip, katman: v.k }, b = kutu(v, d);
  switch (v.tip) {
    case 'line': o.uzunluk_m = m(uzunluk(v), d); try { o.aci = Math.round(G.ac(v.x2 - v.x1, v.y2 - v.y1) * 10) / 10; } catch (e) { } break;
    case 'circle': o.yaricap_m = m(v.r, d); break;
    case 'arc': o.yaricap_m = m(v.r, d); o.uzunluk_m = m(uzunluk(v), d); break;
    case 'pline': o.uzunluk_m = m(uzunluk(v), d); o.kapali = !!v.kapali; if (v.kapali && v.p && v.p.length > 2) o.alan_m2 = m2(alanP(v.p), d); break;
    case 'text': case 'mtext': o.metin = kes(v.m, 60); break;
    case 'duvar': o.uzunluk_m = m(uzunluk(v), d); o.kalinlik_cm = cm(v.t || 0, d); if (v.malz) o.malzeme = v.malz; break;
    case 'kapi': case 'pencere': o.genislik_cm = cm(v.gen || 0, d); if (v.duvar) o.duvar = v.duvar; break;
    case 'kolon': o.kesit_cm = v.yuv ? 'Ø' + cm(v.b, d) : cm(v.b, d) + 'x' + cm(v.h2 || v.b, d); break;
    case 'mahal': o.ad = v.ad || ''; o.no = v.no || ''; o.alan_m2 = mahalM2(d, v); if (v.zemin) o.zemin = v.zemin; break;
    case 'kot': o.deger = v.deger; break;
  }
  if (b && ['text', 'mtext', 'dim', 'hatch', 'insert', 'kot'].indexOf(v.tip) >= 0) o.kutu_m = [m(b[2] - b[0], d), m(b[3] - b[1], d)];
  return o;
};

/* ---------------- proje modeli ---------------- */
var projeModeli = function () {
  var d = U.d, V = gorunur(d), say = {}, kat = {};
  V.forEach(function (v) { say[v.tip] = (say[v.tip] || 0) + 1; kat[v.k] = (kat[v.k] || 0) + 1; });
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  V.forEach(function (v) { var b = kutu(v, d); if (!b) return; if (b[0] < x0) x0 = b[0]; if (b[1] < y0) y0 = b[1]; if (b[2] > x1) x1 = b[2]; if (b[3] > y1) y1 = b[3]; });
  var duvar = V.filter(function (v) { return v.tip === 'duvar'; }), kapi = V.filter(function (v) { return v.tip === 'kapi'; }), pen = V.filter(function (v) { return v.tip === 'pencere'; });
  var gruplu = function (L, f) { var g = {}; L.forEach(function (v) { var k = f(v); g[k] = (g[k] || 0) + 1; }); return Object.keys(g).map(function (k) { return k + ' ×' + g[k]; }); };
  var mahaller = V.filter(function (v) { return v.tip === 'mahal'; }).slice(0, 40).map(function (v) { return nesneOzet(v, d); });
  var prof = C.PROFIL && C.PROFIL[d.profil];
  var M = {
    ad: kes(d.ad, 80), ders: kes(d.ders || '', 60), birim: d.birim, profil: prof ? prof.ad : d.profil,
    nesne_sayisi: V.length, turler: say,
    katmanlar: d.katman.slice(0, 30).map(function (k) { return { ad: k.ad, nesne: kat[k.ad] || 0, gorunur: k.gorunur !== false }; }),
    kapsam_m: isFinite(x0) ? { genislik: m(x1 - x0, d), yukseklik: m(y1 - y0, d) } : null,
    mahaller: mahaller, mahal_toplam_m2: Math.round(mahaller.reduce(function (s, x) { return s + (x.alan_m2 || 0); }, 0) * 100) / 100,
    duvarlar: duvar.length ? { adet: duvar.length, toplam_uzunluk_m: Math.round(duvar.reduce(function (s, v) { return s + m(uzunluk(v), d); }, 0) * 100) / 100, kalinliklar_cm: gruplu(duvar, function (v) { return cm(v.t || 0, d); }) } : null,
    kapilar: kapi.length ? gruplu(kapi, function (v) { return cm(v.gen || 0, d) + ' cm'; }) : null,
    pencereler: pen.length ? gruplu(pen, function (v) { return cm(v.gen || 0, d) + ' cm'; }) : null,
    kolonlar: say.kolon ? gruplu(V.filter(function (v) { return v.tip === 'kolon'; }), function (v) { return v.yuv ? 'Ø' + cm(v.b, d) : cm(v.b, d) + 'x' + cm(v.h2 || v.b, d); }) : null,
    kotlar: V.filter(function (v) { return v.tip === 'kot'; }).slice(0, 12).map(function (v) { return v.deger; }),
    yazilar: V.filter(function (v) { return v.tip === 'text' || v.tip === 'mtext'; }).slice(0, 15).map(function (v) { return kes(v.m, 50); }),
    paftalar: (d.paftalar || []).slice(0, 6).map(function (p) { return kes(p.ad || p.kagit || '', 30) + (p.olcek ? ' 1/' + p.olcek : ''); }),
    bulgular: (A.bulgular || []).slice(0, 14).map(function (b) { return { kural: b.kural, baslik: kes(b.baslik, 90), seviye: b.seviye || b.onem || '' , nesne: (b.ids || []).slice(0, 3) }; }),
    kontrol_edildi: !!A.kontrolEdildi,
    secili: (U.sec || []).slice(0, 12).map(function (id) { var v = C.bul(d, id); return v ? nesneOzet(v, d) : null; }).filter(Boolean)
  };
  /* sığmazsa kırp */
  var s = JSON.stringify(M), sira = ['yazilar', 'kotlar', 'paftalar', 'katmanlar', 'bulgular', 'mahaller'];
  while (s.length > PROJE_MAX && sira.length) { var k = sira.shift(); if (Array.isArray(M[k])) M[k] = M[k].slice(0, Math.ceil(M[k].length / 3)); s = JSON.stringify(M); }
  return M;
};

/* ---------------- araçlar (sunucudaki ARACLAR ile aynı adlar) ---------------- */
var bul = function (id) { return id ? C.bul(U.d, String(id)) : null; };
var noktalar = function (v) {
  var P = [];
  try { (G.uclar(v) || []).forEach(function (u) { P.push(u); }); } catch (e) { }
  if (v.p) v.p.forEach(function (p) { P.push([p[0], p[1]]); });
  if (v.tip === 'circle') [0, 90, 180, 270].forEach(function (a) { P.push([v.cx + v.r * Math.cos(a * Math.PI / 180), v.cy + v.r * Math.sin(a * Math.PI / 180)]); });
  if (v.x != null && v.y != null) P.push([v.x, v.y]);
  if ((v.tip === 'kapi' || v.tip === 'pencere') && v.duvar) { var ac = acikNokta(v); if (ac) P.push([ac[0], ac[1]]); }   /* açıklık: duvar üzerindeki konumu */
  if (v.tip === 'mahal' && v.sinir) v.sinir.forEach(function (p) { P.push([p[0], p[1]]); });
  /* kenar boyunca örnek */
  var seg = v.tip === 'line' ? [[v.x1, v.y1, v.x2, v.y2]] : (v.p || []).map(function (p, i, a) { var q = a[(i + 1) % a.length]; return i < a.length - 1 || v.kapali ? [p[0], p[1], q[0], q[1]] : null; }).filter(Boolean);
  seg.forEach(function (s) { for (var t = 1; t < 10; t++) P.push([s[0] + (s[2] - s[0]) * t / 10, s[1] + (s[3] - s[1]) * t / 10]); });
  return P;
};
var mesafe = function (a, b) {
  var d = U.d;
  /* nokta gibi davranan nesneler (kapı/pencere konumu): örnek noktalar arası en kısa uzaklık */
  var nokta = function (v) { return v.tip === 'kapi' || v.tip === 'pencere'; };
  if (nokta(a) || nokta(b)) { var en0 = Infinity, A2 = noktalar(a), B2 = noktalar(b); A2.forEach(function (p) { if (!nokta(b)) { try { var x0 = G.noktaVarlik(p[0], p[1], b, d); if (x0 < en0) en0 = x0; } catch (e) { } } B2.forEach(function (q) { var x1 = Math.hypot(p[0] - q[0], p[1] - q[1]); if (x1 < en0) en0 = x1; }); }); return en0; }
  try { if (G.kesVarlik(a, b).length) return 0; } catch (e) { }
  var en = Infinity;
  noktalar(a).forEach(function (p) { try { var x = G.noktaVarlik(p[0], p[1], b, d); if (x < en) en = x; } catch (e) { } });
  noktalar(b).forEach(function (p) { try { var x = G.noktaVarlik(p[0], p[1], a, d); if (x < en) en = x; } catch (e) { } });
  return en;
};
var mahalBul = function (s) {
  var d = U.d, v = bul(s); if (v && v.tip === 'mahal') return v;
  var q = String(s || '').toLocaleLowerCase('tr').trim();
  return d.v.filter(function (x) { return x.tip === 'mahal'; }).filter(function (x) { return String(x.ad || '').toLocaleLowerCase('tr') === q || String(x.no || '').toLocaleLowerCase('tr') === q; })[0]
    || d.v.filter(function (x) { return x.tip === 'mahal' && String(x.ad || '').toLocaleLowerCase('tr').indexOf(q) >= 0; })[0] || null;
};
var icinde = function (p, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };
var acikNokta = function (o) { var d = U.d; try { var S = C.duvarAg(d).filter(function (q) { return q.v.id === o.duvar; }); for (var i = 0; i < S.length; i++) { var q = S[i], s0 = q.s0 || 0; if (o.s >= s0 - 1e-9 && o.s <= s0 + q.l + 1e-9 || i === S.length - 1) { var t = Math.max(0, Math.min(q.l, o.s - s0)); return [q.c0[0] + q.u[0] * t, q.c0[1] + q.u[1] * t, q.h]; } } } catch (e) { } return null; };
var MALZ = { eps: .04, xps: .035, 'taş yünü': .04, 'tas yunu': .04, 'cam yünü': .04, gazbeton: .13, bims: .3, tuğla: .45, tugla: .45, betonarme: 2.5, beton: 2.5, sıva: .87, siva: .87, ahşap: .13, ahsap: .13, şap: 1.6, sap: 1.6 };
var IL = { istanbul: 41.01, ankara: 39.93, izmir: 38.42, bursa: 40.19, antalya: 36.9, adana: 37, konya: 37.87, gaziantep: 37.07, kayseri: 38.72, eskişehir: 39.78, samsun: 41.29, trabzon: 41, erzurum: 39.9, diyarbakır: 37.91, van: 38.5, edirne: 41.68 };
var r2 = function (x, n) { var k = Math.pow(10, n == null ? 2 : n); return Math.round(x * k) / k; };
var ARAC = {
  proje_detay: function (g) {
    var d = U.d, V = gorunur(d), b = g.bolum, L;
    var tur = { mahaller: 'mahal', duvarlar: 'duvar', kolonlar: 'kolon', merdivenler: 'merdiven', kotlar: 'kot' }[b];
    if (tur) L = V.filter(function (v) { return v.tip === tur; });
    else if (b === 'aciklik') L = V.filter(function (v) { return v.tip === 'kapi' || v.tip === 'pencere'; });
    else if (b === 'olculer') L = V.filter(function (v) { return v.tip === 'dim'; });
    else if (b === 'yazilar') L = V.filter(function (v) { return v.tip === 'text' || v.tip === 'mtext'; });
    else if (b === 'katmanlar') return { katmanlar: d.katman.map(function (k) { return { ad: k.ad, renk: k.renk, kalinlik: k.kal, tip: k.tip, gorunur: k.gorunur !== false, kilitli: !!k.kilit, nesne: V.filter(function (v) { return v.k === k.ad; }).length }; }) };
    else if (b === 'bulgular') return { kontrol_edildi: !!A.kontrolEdildi, bulgular: (A.bulgular || []).slice(0, 40).map(function (x) { return { kural: x.kural, baslik: kes(x.baslik, 120), kanit: kes(x.kanit || '', 120), nesne: (x.ids || []).slice(0, 5) }; }) };
    else return { hata: 'bilinmeyen bölüm' };
    return { adet: L.length, liste: L.slice(0, 60).map(function (v) { return nesneOzet(v, d); }) };
  },
  nesne_ara: function (g) {
    var d = U.d, q = String(g.metin || '').toLocaleLowerCase('tr'), n = Math.max(1, Math.min(40, +g.en_cok || 20));
    var L = gorunur(d).filter(function (v) { return (!g.tur || v.tip === g.tur) && (!g.katman || String(v.k).toLocaleLowerCase('tr') === String(g.katman).toLocaleLowerCase('tr')) && (!q || String(v.m || v.ad || v.no || '').toLocaleLowerCase('tr').indexOf(q) >= 0); });
    return { adet: L.length, liste: L.slice(0, n).map(function (v) { return nesneOzet(v, d); }) };
  },
  olc: function (g) {
    var d = U.d, a = bul(g.id); if (!a) return { hata: 'nesne yok: ' + g.id };
    if (g.islem === 'mesafe') { var b = bul(g.id2); if (!b) return { hata: 'ikinci nesne yok: ' + g.id2 }; return { mesafe_m: m(mesafe(a, b), d), not: 'en kısa mesafe; kesişiyorlarsa 0' }; }
    if (g.islem === 'kutu') { var k = kutu(a, d); return k ? { genislik_m: m(k[2] - k[0], d), yukseklik_m: m(k[3] - k[1], d) } : { hata: 'kutu yok' }; }
    if (g.islem === 'alan') {
      if (a.tip === 'mahal') return { alan_m2: mahalM2(d, a), not: 'net (duvar iç yüzlerinden)' };
      if (a.tip === 'circle') return { alan_m2: m2(Math.PI * a.r * a.r, d) };
      if (a.tip === 'pline' && a.kapali && a.p && a.p.length > 2) return { alan_m2: m2(alanP(a.p), d) };
      if (a.tip === 'ellipse') return { alan_m2: m2(Math.PI * a.rx * a.ry, d) };
      return { hata: 'bu nesnenin alanı yok (kapalı değil)' };
    }
    return { uzunluk_m: m(uzunluk(a), d) };
  },
  mahal_analiz: function (g) {
    var d = U.d, v = mahalBul(g.mahal); if (!v) return { hata: 'mahal bulunamadı: ' + g.mahal, mahaller: d.v.filter(function (x) { return x.tip === 'mahal'; }).map(function (x) { return x.ad; }).slice(0, 30) };
    var s = v.sinir || [], kapilar = [], pencereler = [];
    d.v.forEach(function (o) {
      if ((o.tip !== 'kapi' && o.tip !== 'pencere') || !s.length) return;
      var p = acikNokta(o); if (!p) return;
      var ic = [[p[0] + p[2] * 1.5, p[1]], [p[0] - p[2] * 1.5, p[1]], [p[0], p[1] + p[2] * 1.5], [p[0], p[1] - p[2] * 1.5]].some(function (q) { return icinde(q, s); });
      if (ic) (o.tip === 'kapi' ? kapilar : pencereler).push({ id: o.id, genislik_cm: cm(o.gen || 0, d) });
    });
    var bx = s.length ? s.reduce(function (b, p) { return [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }, [Infinity, Infinity, -Infinity, -Infinity]) : null;
    var penAlan = pencereler.reduce(function (t, p) { return t + p.genislik_cm / 100 * 1.2; }, 0), a2 = mahalM2(d, v);
    return { id: v.id, ad: v.ad, no: v.no, net_alan_m2: a2, cevre_m: m(cevreP(s, true), d), en_dar_kenar_m: bx ? m(Math.min(bx[2] - bx[0], bx[3] - bx[1]), d) : null, kapilar: kapilar, pencereler: pencereler,
      pencere_zemin_orani: a2 ? r2(penAlan / a2, 3) : null, not: 'Pencere alanı 1,20 m pencere yüksekliği varsayımıyla; en dar kenar sınır kutusundan (dikdörtgen olmayan odada yaklaşık).' };
  },
  kontrol_calistir: function () {
    try { if (A.kontrol) A.kontrol(); } catch (e) { }
    var y = null; try { if (C.yonetmelikDenetle) y = C.yonetmelikDenetle(U.d); } catch (e) { y = null; }
    return { bulgular: (A.bulgular || []).slice(0, 30).map(function (x) { return { kural: x.kural, baslik: kes(x.baslik, 120), nesne: (x.ids || []).slice(0, 5) }; }),
      yonetmelik: Array.isArray(y) ? y.slice(0, 20).map(function (x) { return typeof x === 'object' ? { baslik: kes(x.baslik || x.ad || x.metin || '', 120), durum: x.durum || x.sonuc || x.seviye || '' } : kes(x, 120); }) : null };
  },
  merdiven_hesap: function (g) {
    var H = +g.kat_yuksekligi_cm; if (!(H >= 100 && H <= 800)) return { hata: 'kat yüksekliği 100–800 cm olmalı' };
    var n = Math.ceil(H / 17.5 - 1e-9), h = H / n, b = 63 - 2 * h;
    return { riht_sayisi: n, riht_cm: r2(h, 1), basamak_cm: r2(b, 1), blondel_2h_b: r2(2 * h + b, 1), tek_kol_yatay_m: r2((n - 1) * b / 100), u_merdiven_kol_m: r2(Math.ceil((n - 1) / 2) * b / 100),
      konut_ortak_sinir: 'h ≤ 18 cm, b ≥ 27 cm, kol ≥ 1,20 m, sahanlık ≥ 1,30 m', uygun: h <= 18 && b >= 27 };
  },
  imar_hesap: function (g) {
    var P = +g.parsel_m2, t = g.taks != null ? +g.taks : null, k = g.kaks != null ? +g.kaks : null; if (!(P > 0)) return { hata: 'parsel alanı gerekli' };
    var o = { parsel_m2: P }; if (t) o.taban_alani_m2 = r2(t * P, 1); if (k) o.emsal_alani_m2 = r2(k * P, 1);
    if (t && k) o.gereken_kat = Math.ceil(k / t - 1e-9); if (t && k && g.kat) o.kullanilabilir_m2 = r2(Math.min(k * P, t * P * g.kat), 1);
    o.not = 'Taban alanı ayrıca çekme mesafelerinden kalan yapı yaklaşma alanıyla sınırlıdır.'; return o;
  },
  u_degeri: function (g) {
    var R = .17, sat = [];
    (Array.isArray(g.katmanlar) ? g.katmanlar : []).slice(0, 10).forEach(function (x) { var ad = String(x.malzeme || '').toLocaleLowerCase('tr').trim(), l = MALZ[ad]; if (l == null) { var k = Object.keys(MALZ).filter(function (a) { return ad.indexOf(a) >= 0; })[0]; l = k ? MALZ[k] : null; } if (l == null || !(x.kalinlik_cm > 0)) { sat.push({ malzeme: ad, hata: 'λ bilinmiyor' }); return; } var r = x.kalinlik_cm / 100 / l; R += r; sat.push({ malzeme: ad, kalinlik_cm: x.kalinlik_cm, lambda: l, R: r2(r, 3) }); });
    return { katmanlar: sat, R_toplam: r2(R, 3), U: r2(1 / R, 3), not: 'Rsi+Rse=0,17; λ tipik değer, projede ürün beyanı ve TS 825 esas.' };
  },
  gunes: function (g) {
    var il = String(g.il || '').toLocaleLowerCase('tr'), lat = g.enlem != null ? +g.enlem : IL[il]; if (!(lat > -66 && lat < 66)) return { hata: 'il ya da enlem gerekli', iller: Object.keys(IL) };
    var bu = new Date(), gun = +g.gun || bu.getDate(), ay = +g.ay || bu.getMonth() + 1;
    var n = Math.round((new Date(2026, ay - 1, gun) - new Date(2026, 0, 0)) / 864e5), dek = 23.44 * Math.sin((360 / 365) * (284 + n) * Math.PI / 180), alfa = 90 - lat + dek, tn = Math.tan(alfa * Math.PI / 180);
    var o = { enlem: lat, tarih: gun + '.' + ay, sapma_derece: r2(dek, 1), ogle_yukseklik_derece: r2(alfa, 1), saçak_m_1m_pencere: r2(1 / tn) };
    if (g.yukseklik_m) o.golge_m = r2(+g.yukseklik_m / tn); return o;
  },
  kiris_onboyut: function (g) {
    var l = +g.aciklik_m; if (!(l > 0 && l <= 40)) return { hata: 'açıklık 0–40 m' };
    return { betonarme_surekli_cm: Math.round(l / 12 * 100), betonarme_basit_cm: Math.round(l * 10), celik_I_cm: Math.round(l * 5), lamine_ahsap_cm: Math.round(l / 17 * 100), doseme_cm: 'kısa açıklık/30, en az 10–12', not: 'Ön boyut; TBDY 2018 ve TS 500 ile statik projede doğrulanır.' };
  },
  olcek: function (g) {
    var p = +g.payda, v = +g.deger; if (!(p > 0 && v >= 0)) return { hata: 'payda ve değer gerekli' };
    return g.yon === 'paftadan_gercege' ? { pafta_cm: v, gercek_m: r2(v * p / 100, 3) } : { gercek_m: v, pafta_cm: r2(v * 100 / p, 2) };
  },
  kunye_guncelle: function (g) {
    if (!hafiza.pid) return { hata: 'proje hafızası kapalı' };
    var degisti = [];
    KUNYE_ALAN.forEach(function (a) { var v = g[a[0]]; if (typeof v === 'string' && v.trim()) { hafiza.kunye[a[0]] = kes(v, 300); degisti.push(a[0]); } });
    if (degisti.length) hafizaKaydet();
    return { guncellenen: degisti, kunye: hafiza.kunye };
  }
};
var aracCalistir = function (c) {
  var f = ARAC[c.ad]; if (!f) return { hata: 'bilinmeyen araç' };
  try { var r = f(c.girdi || {}); var s = JSON.stringify(r); return s.length > SONUC_MAX ? JSON.parse(JSON.stringify(r, function (k, v) { return Array.isArray(v) && v.length > 15 ? v.slice(0, 15) : v; })) : r; } catch (e) { return { hata: 'araç çalışmadı: ' + (e && e.message || e) }; }
};

/* ---------------- proje hafızası (2. aşama; public.acadia_hafiza, yalnız izinliyken) ---------------- */
var sb = function () { return typeof supabaseClient !== 'undefined' ? supabaseClient : null; };
var KUNYE_ALAN = [['konsept', 'Konsept'], ['program', 'Program'], ['arsa', 'Arsa / yer'], ['olcek', 'Ölçek'], ['ders', 'Ders / stüdyo'], ['hedef', 'Hedef / teslim'], ['not', 'Not']];
var MESAJ_SINIR = 20, OZET_DILIM = 12;
var hafiza = { pid: null, kunye: {}, ozet: '', mesajlar: [], yuklendi: false, tablo: true };
var hafizaYukle = function (cb) {
  var pid = C.depo && C.depo.aktif, s = sb();
  if (!izinVar() || !s || !pid || !hafiza.tablo || !/^[A-Za-z0-9_-]{3,40}$/.test(pid)) { hafiza.pid = null; cb(null); return; }
  if (hafiza.pid === pid && hafiza.yuklendi) { cb(hafiza); return; }
  hafiza = { pid: pid, kunye: {}, ozet: '', mesajlar: [], yuklendi: false, tablo: true };
  s.from('acadia_hafiza').select('kunye, ozet, mesajlar').eq('proje_id', pid).maybeSingle().then(function (r) {
    if (r.error) { if (/acadia_hafiza|does not exist|schema cache/i.test(r.error.message || '')) hafiza.tablo = false; hafiza.pid = null; cb(null); return; }
    if (r.data) { hafiza.kunye = r.data.kunye || {}; hafiza.ozet = r.data.ozet || ''; hafiza.mesajlar = Array.isArray(r.data.mesajlar) ? r.data.mesajlar : []; }
    hafiza.yuklendi = true; cb(hafiza);
  }, function () { hafiza.pid = null; cb(null); });
};
var hafizaKaydet = function () {
  var s = sb(); if (!s || !hafiza.pid) return;
  s.from('acadia_hafiza').upsert({ proje_id: hafiza.pid, kunye: hafiza.kunye, ozet: hafiza.ozet, mesajlar: hafiza.mesajlar.slice(-40) }, { onConflict: 'user_id,proje_id' })
    .then(function (r) { if (r.error && W.console) console.warn('[acadia hafıza]', r.error.message); });
};
var hafizaEkle = function (soru, cevap) {
  if (!hafiza.pid) return;
  hafiza.mesajlar.push({ rol: 'ogrenci', metin: kes(soru, 500) }, { rol: 'acadia', metin: kes(cevap, 600) });
  if (hafiza.mesajlar.length <= MESAJ_SINIR) { hafizaKaydet(); return; }
  var eski = hafiza.mesajlar.slice(0, OZET_DILIM), pid = hafiza.pid;
  istek({ action: 'ozetle', ozet: hafiza.ozet, mesajlar: eski }, function (x) {
    if (hafiza.pid !== pid) return;
    if (x.ok && x.j && typeof x.j.ozet === 'string') { hafiza.ozet = x.j.ozet.slice(0, 2900); hafiza.mesajlar = hafiza.mesajlar.slice(OZET_DILIM); }
    else hafiza.mesajlar = hafiza.mesajlar.slice(-MESAJ_SINIR);
    hafizaKaydet();
  });
};
var hafizaKart = function () {
  var l = D.getElementById('cd-sohbet'); if (!l) return;
  if (!oturum()) { K.logCb('Proje hafızası için Acadex hesabınla giriş yapmalısın.', 'uyari'); return; }
  if (!izinVar()) { K.logCb('Proje hafızası, çizim özetine izin verdiğinde açılır (komut satırı: BULUTIZIN).', 'uyari'); return; }
  hafizaYukle(function (h) {
    if (!h) { K.logCb(hafiza.tablo ? 'Proje hafızası şu an okunamadı.' : 'Proje hafızası tablosu henüz kurulmamış (20261204_acadia_bilgi_hafiza.sql).', 'uyari'); return; }
    var p = D.createElement('div'); p.className = 'cd-m a cd-ac-hafiza';
    p.innerHTML = '<b>🧠 Bu projenin hafızası</b><p class="cd-not">Acadia bu proje için hatırladıklarını her cevapta kullanır. Düzeltebilir ya da silebilirsin.</p>' +
      KUNYE_ALAN.map(function (a) { return '<label><span>' + a[1] + '</span><input data-ky="' + a[0] + '" maxlength="300" value="' + X(h.kunye[a[0]] || '') + '"></label>'; }).join('') +
      (h.ozet ? '<details><summary>Eski konuşmaların özeti</summary><p>' + X(h.ozet) + '</p></details>' : '') +
      '<p class="cd-not">' + h.mesajlar.length / 2 + ' soru-cevap hatırlanıyor.</p><div class="cd-ac-tak"><button type="button" data-hf="kaydet">Kaydet</button><button type="button" data-hf="sil">Hafızayı temizle</button></div>';
    l.appendChild(p); l.scrollTop = l.scrollHeight;
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hf]'); if (!b) return;
      if (b.getAttribute('data-hf') === 'kaydet') {
        [].forEach.call(p.querySelectorAll('[data-ky]'), function (i) { var v = i.value.trim(); if (v) hafiza.kunye[i.getAttribute('data-ky')] = v.slice(0, 300); else delete hafiza.kunye[i.getAttribute('data-ky')]; });
        hafizaKaydet(); b.textContent = 'Kaydedildi ✓';
      } else {
        var s = sb(); if (s && hafiza.pid) s.from('acadia_hafiza').delete().eq('proje_id', hafiza.pid).then(function () { });
        hafiza.kunye = {}; hafiza.ozet = ''; hafiza.mesajlar = [];
        p.querySelector('.cd-ac-tak').innerHTML = '<span class="cd-not">Hafıza temizlendi.</span>';
      }
    });
  });
};

/* ---------------- izin kartı ---------------- */
var izinSor = function (cb) {
  var l = D.getElementById('cd-sohbet'); if (!l) { cb(false); return; }
  var p = D.createElement('div'); p.className = 'cd-m a cd-ac-izin';
  p.innerHTML = '<b>Çizimine bakmam için izin verir misin?</b><p>Bu soruyu doğru cevaplamak için çiziminin <b>özeti</b> Acadex sunucusuna gider: oda adları ve alanları, duvar/kapı/pencere ölçüleri, katmanlar, kontrol bulguları. Yerleşim ya da anlatım sorularında çiziminin bir <b>görüntüsü</b> de gider. Dosyanın kendisi gitmez, saklanmaz; model gerektiğinde ölçümü senin tarayıcında yaptırır.</p><div class="cd-ac-tak"><button type="button" data-iz="1">İzin ver</button><button type="button" data-iz="0">Şimdilik hayır</button></div><p class="cd-not">İzni istediğin zaman komut satırına BULUTIZIN yazarak geri alabilirsin.</p>';
  l.appendChild(p); l.scrollTop = l.scrollHeight;
  p.addEventListener('click', function (e) { var b = e.target.closest('[data-iz]'); if (!b) return; var ok = b.getAttribute('data-iz') === '1'; if (ok) izinYaz(true); p.querySelector('.cd-ac-tak').remove(); p.insertAdjacentHTML('beforeend', '<p class="cd-not">' + (ok ? 'Teşekkürler; çizim özetini kullanacağım.' : 'Tamam; çizimine bakmadan genel bilgiyle cevaplayacağım.') + '</p>'); cb(ok); });
};

/* ---------------- ajan döngüsü ---------------- */
var durumYaz = function (t) { var x = D.querySelector('#cd-sohbet .cd-m.a.yaziyor'); if (x) { var s = x.querySelector('.cd-ac-arac'); if (!s) { s = D.createElement('small'); s.className = 'cd-ac-arac'; x.appendChild(s); } s.textContent = t; } };
var ARAC_AD = { proje_detay: 'proje ayrıntısı', nesne_ara: 'nesne arama', olc: 'ölçüm', mahal_analiz: 'mahal analizi', kontrol_calistir: 'çizim kontrolü', merdiven_hesap: 'merdiven hesabı', imar_hesap: 'imar hesabı', u_degeri: 'U değeri', gunes: 'güneş açısı', kiris_onboyut: 'kiriş ön boyutu', olcek: 'ölçek' };
var istek = function (govde, cb) {
  var o = oturum(); if (!o) { cb({ yok: true }); return; }
  var ctl = W.AbortController ? new AbortController() : null, z = setTimeout(function () { if (ctl) ctl.abort(); }, ZAMAN);
  fetch(UC, { method: 'POST', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + o.tk, apikey: ANAHTAR }, body: JSON.stringify(govde) })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, st: r.status, j: j }; }); })
    .then(function (x) { clearTimeout(z); cb(x); }, function () { clearTimeout(z); cb({ ag: true }); });
};
var sor = function (soru, konular, gecmis, cb) {
  var o = oturum(); if (!o) { cb({ yok: true }); return; }
  if (o.misafir) { cb({ hata: 'Misafir girişinde bulut Acadia kapalı; tam hesapla giriş yaparsan projene bakabilirim.' }); return; }
  var basla = function (izinli) { if (izinli) hafizaYukle(function (h) { devam(izinli, h); }); else devam(false, null); };
  var devam = function (izinli, h) {
    var proje = null; if (izinli) { try { proje = projeModeli(); } catch (e) { proje = null; } }
    var gecmis2 = h && h.mesajlar.length ? h.mesajlar.slice(-8) : (gecmis || []).slice(-8), haf = h ? { kunye: h.kunye, ozet: h.ozet } : null;
    /* 3. aşama: odak nesneler (seçim + @ad) ve gerekiyorsa çizim görüntüsü (yalnız izinliyken) */
    var odak = izinli ? odakAl(soru) : [], gorsel = null, gozlem = '';
    if (izinli && (gorselIstek || gorselSorusu(soru))) { try { gorsel = goruntuAl(); } catch (e) { gorsel = null; } }
    gorselIstek = false; odakCiz();
    var konu = (konular || []).map(function (x) { var k = x.t.k; return { id: x.t.id, ders: x.t.ders, ad: k.ad, metin: String(k.a || '').slice(0, 700), kavram: (k.kv || []).slice(0, 4).map(function (v) { return v[0] + ': ' + v[1]; }), kural: (k.m || []).slice(0, 4).map(function (v) { return v[0] + ': ' + v[1]; }) }; });
    var akis = [], kullanilan = [], atlaBu = false;
    var tur = function () {
      var profil = izinli && W.ACADIA_COZUM && W.ACADIA_COZUM.profilOzet ? W.ACADIA_COZUM.profilOzet() : null;   /* 5. aşama */
      if (!akis.length && W.ACADIA_COZUM && W.ACADIA_COZUM.atlaAl && W.ACADIA_COZUM.atlaAl()) atlaBu = true;
      istek({ soru: soru, gecmis: gecmis2, proje: proje, hafiza: haf, profil: profil, onbellek_atla: atlaBu, konular: konu, akis: akis, odak: odak, gorsel: akis.length || gozlem ? null : gorsel, gozlem: gozlem }, function (x) {
        if (x.ag) { cb({ hata: 'Bulut şu an ulaşılamıyor.' }); return; }
        if (!x.ok) { cb({ hata: (x.j && x.j.error) || 'Bulut cevap vermedi.', kapali: x.j && x.j.kapali }); return; }
        var j = x.j || {};
        if (j.tur === 'arac' && Array.isArray(j.cagrilar) && j.cagrilar.length && (j.adim || 0) < ARAC_TUR) {
          var adim = (j.adim || 0);
          if (j.gozlem) gozlem = String(j.gozlem).slice(0, 1200);   /* görsel gözlem ilk turda bir kez hesaplanır */
          durumYaz('🔧 ' + j.cagrilar.map(function (c) { return ARAC_AD[c.ad] || c.ad; }).join(', ') + '…');
          j.cagrilar.forEach(function (c) { kullanilan.push(c.ad); akis.push({ adim: adim, id: c.id, ad: c.ad, girdi: c.girdi, sonuc: aracCalistir(c) }); });
          tur(); return;
        }
        if (j.cevap) { j.yerelAraclar = kullanilan; j.soru = soru; if (h) hafizaEkle(soru, j.cevap); cb(j); return; }
        cb({ hata: 'Bulut cevap vermedi.' });
      });
    };
    tur();
  };
  var projeLazim = projeSorusu(soru);
  if (izinVar()) basla(true);
  else if (projeLazim) izinSor(basla);
  else basla(false);
};

/* ---------------- cevap sonrası: kaynak etiketi + "göster" ---------------- */
var goster = function (ids) {
  var d = U.d, L = ids.filter(function (id) { return C.bul(d, id); }); if (!L.length) return;
  U.sec = L.slice(); if (A.secimDegisti) A.secimDegisti();
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  L.forEach(function (id) {
    var v = C.bul(d, id), b = v.tip === 'mahal' && v.sinir && v.sinir.length > 2   /* mahal: etiketi değil odanın sınırını çerçevele */
      ? v.sinir.reduce(function (k, p) { return [Math.min(k[0], p[0]), Math.min(k[1], p[1]), Math.max(k[2], p[0]), Math.max(k[3], p[1])]; }, [Infinity, Infinity, -Infinity, -Infinity]) : kutu(v, d);
    if (!b) return; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  });
  if (isFinite(x0)) U.yakinlas([x0, y0, x1, y1], 1.35); else U.ciz();
};
var sonra = function (el, r) {
  if (!el || !r) return;
  var ar = (r.yerelAraclar || []).filter(function (x, i, a) { return a.indexOf(x) === i; });
  var kay = el.querySelector('.cd-ac-kay.bulut'); if (kay && (ar.length || (r.kaynak && r.kaynak.model))) kay.title = 'model: ' + ((r.kaynak && r.kaynak.model) || '?') + (ar.length ? ' · araçlar: ' + ar.join(', ') : '');
  if (ar.length) { var s = D.createElement('p'); s.className = 'cd-not cd-ac-araclar'; s.textContent = 'Kullandığım ölçümler: ' + ar.map(function (a) { return ARAC_AD[a] || a; }).join(', ') + ' (çiziminden, kesin).'; el.appendChild(s); }
  /* 2. aşama: kaynaklar (Atölye konusuna bağlantı) ve doğrulama etiketi */
  if (Array.isArray(r.kaynaklar) && r.kaynaklar.length) {
    var ky = D.createElement('p'); ky.className = 'cd-ac-kaynak';
    ky.innerHTML = 'Kaynaklar: ' + r.kaynaklar.map(function (k) { return '<a href="atolye/index.html#konu/' + encodeURIComponent(k.konu_id) + '" target="_blank" rel="noopener" title="' + X(k.ders_ad + ' · ' + k.konu_ad + (k.baslik ? ' · ' + k.baslik : '')) + '">[' + X(k.no) + '] ' + X(k.konu_ad) + ' ↗</a>'; }).join(' · ');
    el.appendChild(ky);
  }
  /* 3. aşama: tuval işaretleri + görsel okuma notu */
  if ((r.isaretler && r.isaretler.length) || (r.olculer && r.olculer.length)) {
    isaretKur(r);
    var il = D.createElement('div'); il.className = 'cd-ac-isaret';
    il.innerHTML = (r.isaretler || []).map(function (s) { return '<button type="button" data-is-id="' + X(s.id) + '" class="' + X(s.tur) + '"><b>' + s.no + '</b>' + X(s.not || s.id) + '</button>'; }).join('') +
      isaret.O.map(function (o) { return '<span class="olc">↔ ' + String(m(o.d)).replace('.', ',') + ' m</span>'; }).join('');
    il.addEventListener('click', function (e) { var b = e.target.closest('[data-is-id]'); if (!b) return; isaretKur(r); goster([b.getAttribute('data-is-id')]); });
    el.appendChild(il);
  }
  if (W.ACADIA_COZUM && W.ACADIA_COZUM.sonra) W.ACADIA_COZUM.sonra(el, r);   /* 4. aşama: önizlemeli düzeltmeler */
  if (r.gorsel) { var gv = D.createElement('p'); gv.className = 'cd-not'; gv.textContent = '👁 Çiziminin görüntüsüne de baktım.'; el.appendChild(gv); }
  var dg = r.dogrulama;
  if (dg && dg.durum === 'uyari' && dg.desteksiz && dg.desteksiz.length) {
    var u = D.createElement('p'); u.className = 'cd-ac-dg uyari'; u.textContent = '⚠ Kaynakla doğrulanamayan değer: ' + dg.desteksiz.join(', ') + ' — güncel yönetmelik ve proje ölçüleriyle kontrol et.'; el.appendChild(u);
  } else if (dg && dg.durum === 'tamam' && /\d/.test(r.cevap || '')) {
    var t2 = D.createElement('p'); t2.className = 'cd-ac-dg tamam'; t2.textContent = '✓ Sayılar çiziminden, ölçümlerden ve kaynaklardan doğrulandı' + (dg.onarildi ? ' (bir değer düzeltildi)' : '') + '.'; el.appendChild(t2);
  }
  var ids = (r.nesneler || []).filter(function (id) { return C.bul(U.d, id); });
  if (ids.length) {
    var w = D.createElement('div'); w.className = 'cd-ac-tak';
    var b = D.createElement('button'); b.type = 'button'; b.textContent = 'Tuvalde göster (' + ids.length + ')'; b.onclick = function () { goster(ids); };
    w.appendChild(b); el.appendChild(w);
  }
};

/* ================= 3. aşama: görsel okuma, işaretleyerek sorma, tuvalde görsel cevap ================= */
var gorselIstek = false;
/* çizimin temiz görüntüsü: ekran dışı tuval, açık zemin, bütün görünür nesneler (≤1280 px, JPEG ≤1,5 MB) */
var goruntuAl = function () {
  var d = U.d, V = gorunur(d); if (!V.length) return null;
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  V.forEach(function (v) { var b = kutu(v, d); if (!b) return; if (b[0] < x0) x0 = b[0]; if (b[1] < y0) y0 = b[1]; if (b[2] > x1) x1 = b[2]; if (b[3] > y1) y1 = b[3]; });
  if (!isFinite(x0)) return null;
  var gw = Math.max(x1 - x0, 1e-6), gh = Math.max(y1 - y0, 1e-6), W2 = 1280, H2 = Math.round(Math.max(480, Math.min(1000, W2 * gh / gw)));
  var z = Math.min(W2 / (gw * 1.08), H2 / (gh * 1.08)), cv = D.createElement('canvas'); cv.width = W2; cv.height = H2;
  var x = cv.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W2, H2);
  var g0 = U.gor, w0 = U.w, h0 = U.h, t0 = U.tema;
  try { U.gor = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: z }; U.w = W2; U.h = H2; U.tema = 'acik'; U.cizVarlik(x, V, {}); }
  finally { U.gor = g0; U.w = w0; U.h = h0; U.tema = t0; }
  var q = .85, s = cv.toDataURL('image/jpeg', q);
  while (s.length > 1500000 && q > .4) { q -= .15; s = cv.toDataURL('image/jpeg', q); }
  return s.length <= 1500000 ? s : null;
};
var gorselSorusu = function (t) { return /bak(ar mısın|abilir|\b)|görün(üyor|üm)|nasıl duruyor|kompozisyon|sirkülasyon|yerleşim|düzen(i|im)?\b|estetik|anlatım|çizim(im)? (nasıl|iyi|doğru|okunaklı)|pafta|eleştir|değerlendir|jüri|yorumla|genel olarak/.test(tr(t)); };
/* odak: seçim + "@ad" (mahal adı/no ya da nesne kimliği) */
var odakAl = function (soru) {
  var d = U.d, ids = (U.sec || []).slice(0, 8), re = /@([^\s,.;:!?@]+)/g, m;
  while ((m = re.exec(String(soru || ''))) && ids.length < 8) {
    var a = m[1].toLocaleLowerCase('tr'), v = C.bul(d, m[1]) || d.v.filter(function (x) { return x.tip === 'mahal' && (String(x.ad || '').toLocaleLowerCase('tr').indexOf(a) === 0 || String(x.no || '').toLocaleLowerCase('tr') === a); })[0];
    if (v && ids.indexOf(v.id) < 0) ids.push(v.id);
  }
  return ids.map(function (id) { var v = C.bul(d, id); return v ? nesneOzet(v, d) : null; }).filter(Boolean);
};
/* odak çipi: Acadia formunun üstünde seçili nesneler, 🎯 seç-sor ve 📷 çizimi göster */
var odakBar = null, secBekle = false;
var odakCiz = function () {
  if (!odakBar) { var f = D.querySelector('#cd-p-acadia .cd-sor'); if (!f) return; odakBar = D.createElement('div'); odakBar.className = 'cd-ac-odak'; f.parentNode.insertBefore(odakBar, f); odakBar.addEventListener('click', odakTik); }
  var d = U.d, L = (U.sec || []).map(function (id) { return C.bul(d, id); }).filter(Boolean), ad = function (v) { return v.tip === 'mahal' ? (v.ad || v.no || 'mahal') : ({ duvar: 'duvar', kapi: 'kapı', pencere: 'pencere', kolon: 'kolon', line: 'çizgi', pline: 'polyline', circle: 'daire', text: 'yazı' }[v.tip] || v.tip); };
  odakBar.innerHTML = (L.length ? '<span class="od" title="Sorun bu nesneler hakkında sayılır">🎯 ' + X(L.slice(0, 3).map(ad).join(', ') + (L.length > 3 ? ' +' + (L.length - 3) : '')) + ' <button type="button" data-od="temizle" aria-label="Odağı temizle">×</button></span>' : '<button type="button" data-od="sec">🎯 Nesne seç ve sor</button>') +
    '<button type="button" data-od="gorsel" aria-pressed="' + gorselIstek + '" title="Bir sonraki soruda çiziminin görüntüsünü de gönder">📷 Çizimi göster</button>' +
    (isaret.L.length || isaret.O.length ? '<button type="button" data-od="isaret">' + (isaret.gorunur ? 'İşaretleri gizle' : 'İşaretleri göster') + '</button>' : '') +
    (W.ACADIA_COZUM && W.ACADIA_COZUM.odakDugme ? W.ACADIA_COZUM.odakDugme() : '');   /* 4. aşama: tara, jüri */
};
var odakTik = function (e) {
  var b = e.target.closest('[data-od]'); if (!b) return; var t = b.getAttribute('data-od');
  if (t === 'temizle') { U.sec = []; if (A.secimDegisti) A.secimDegisti(); U.ciz(); }
  else if (t === 'sec') { secBekle = true; K.logCb('Tuvalde soru sormak istediğin nesneye tıkla (oda için oda etiketine). Shift ile birden çok seçebilirsin.', 'bilgi'); }
  else if (t === 'gorsel') { if (!izinVar()) { izinSor(function (ok) { if (ok) { gorselIstek = true; odakCiz(); } }); return; } gorselIstek = !gorselIstek; }
  else if (t === 'isaret') { isaret.gorunur = !isaret.gorunur; U.ciz(); }
  else if (W.ACADIA_COZUM && W.ACADIA_COZUM.odakTik) W.ACADIA_COZUM.odakTik(t);
  odakCiz();
};
var sd0 = A.secimDegisti;
A.secimDegisti = function () { var r = sd0 ? sd0.apply(this, arguments) : undefined; odakCiz(); if (secBekle && (U.sec || []).length) { secBekle = false; var i = D.getElementById('cd-sor'); if (i) { if (W.CACW && CACW.ac) CACW.ac(false); setTimeout(function () { i.focus(); }, 30); } } return r; };

/* tuval işaretleri: numaralı işaretler (sorun kırmızı, iyi yeşil, not mavi) ve iki nesne arası ölçü (değer çizimden) */
var isaret = { L: [], O: [], gorunur: true };
var IS_RENK = { sorun: '#E5484D', iyi: '#2E9E62', not: '#3B82F6' };
var merkez = function (v, d) {
  if (v.tip === 'mahal' && v.sinir && v.sinir.length > 2) { var sx = 0, sy = 0; v.sinir.forEach(function (p) { sx += p[0]; sy += p[1]; }); return [sx / v.sinir.length, sy / v.sinir.length]; }
  var b = kutu(v, d); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null;
};
/* iki nesnenin en yakın nokta çifti (çizgi yeri için örnekleme; değer `mesafe` ile kesin) */
var enYakin = function (a, b) {
  var d = U.d, en = null;
  noktalar(a).forEach(function (p) { noktalar(b).forEach(function (q) { var m2_ = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); if (!en || m2_ < en.m) en = { p: p, q: q, m: m2_ }; }); });
  return en ? { p: en.p, q: en.q, d: mesafe(a, b) } : null;
};
var isaretKur = function (r) {
  var d = U.d;
  isaret.L = (r.isaretler || []).filter(function (x) { return C.bul(d, x.id); });
  isaret.O = (r.olculer || []).map(function (o) { var a = C.bul(d, o.id), b = C.bul(d, o.id2); if (!a || !b) return null; var e = enYakin(a, b); return e ? { id: o.id, id2: o.id2, p: e.p, q: e.q, d: e.d } : null; }).filter(Boolean);
  isaret.gorunur = true; odakCiz(); U.ciz();
};
U.ekUst.push(function (x) {
  if (!isaret.gorunur || (!isaret.L.length && !isaret.O.length)) return;
  var d = U.d;
  isaret.L.forEach(function (s) {
    var v = C.bul(d, s.id); if (!v) return; var c = IS_RENK[s.tur] || IS_RENK.not;
    x.save(); x.globalAlpha = .9; try { U.cizVarlik(x, [v.tip === 'mahal' && v.sinir ? { tip: 'pline', p: v.sinir, kapali: true, k: v.k } : v], { renk: c, sw: 3.2, da: '' }, c); } catch (e) { } x.restore();
    var m = merkez(v, d); if (!m) return; var px = U.sx(m[0]), py = U.sy(m[1]);
    x.save(); x.beginPath(); x.arc(px, py, 12, 0, Math.PI * 2); x.fillStyle = c; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 6; x.fill(); x.shadowBlur = 0;
    x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 13px "Instrument Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(s.no), px, py + .5);
    if (s.not) { x.font = '600 12px "Instrument Sans", sans-serif'; var tw = x.measureText(s.not).width + 16; x.fillStyle = 'rgba(17,21,29,.88)'; U.yuvarlak(x, px + 16, py - 11, tw, 22, 7); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(s.not, px + 24, py + .5); }
    x.restore();
  });
  isaret.O.forEach(function (o) {
    var ax = U.sx(o.p[0]), ay = U.sy(o.p[1]), bx = U.sx(o.q[0]), by = U.sy(o.q[1]);
    x.save(); x.strokeStyle = '#F5A524'; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.setLineDash([]);
    [[ax, ay], [bx, by]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 3.5, 0, Math.PI * 2); x.fillStyle = '#F5A524'; x.fill(); });
    var t = String(m(o.d, d)).replace('.', ',') + ' m'; x.font = '700 12px "JetBrains Mono", monospace'; var tw = x.measureText(t).width + 14, mx = (ax + bx) / 2, my = (ay + by) / 2;
    x.fillStyle = '#F5A524'; U.yuvarlak(x, mx - tw / 2, my - 11, tw, 22, 6); x.fill(); x.fillStyle = '#1B1405'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, mx, my + .5); x.restore();
  });
});
D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !K.aktif && isaret.gorunur && (isaret.L.length || isaret.O.length)) { isaret.gorunur = false; odakCiz(); U.ciz(); } });

/* ---------------- yönlendirme: proje soruları doğrudan ajana ---------------- */
var tr = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
var projeSorusu = function (t) {
  var s = tr(t);
  return /projem|projede|çizimim|çizimde|çizimimde|planım|planımda|planda|benim (oda|plan|proje)|odam|odalar|mahal|salon|mutfak|banyo|yatak odası|wc|koridor|hol|kapı(lar|m|nın|ları)?|pencere(ler|m)?|duvar(lar|ım)?|kolon(lar)?|merdivenim|kaç m2|kaç m²|kaç metrekare|alanı kaç|genişliği|uygun mu|yeterli mi|yönetmeliğe|hata(m|larım|lar)?|sorun(um|lar)?|eksik|neden kırmızı|bulgu|kontrol sonucu|seçtiğim|seçili|şu (oda|duvar|kapı|nesne)|bu (oda|duvar|kapı|nesne)|@[^\s]|\bplan(ın|ı|ımı|daki)\b/.test(s) || (gorselSorusu(t) && (U.d.v || []).length > 0) || ((U.sec || []).length > 0 && /\b(bu|şu|burası|bunu|bunun|bunlar)\b/.test(s)) || (gorselIstek && gorselSorusu(t));
};
var cizimKomutu = function (t) { return /^(çiz|oluştur|ekle|sil|taşı|kopyala|döndür|ölçekle|aynala)\b|\b(çiz|oluştur)\s*$/.test(tr(t).trim()); };
var g0 = Y.gonder;
Y.gonder = function (t) {
  var H = Y.hibrit, o = oturum();
  if (Y.bekleyen || !o || o.misafir || !H.bulutCevap || !H.ara || !projeSorusu(t) || cizimKomutu(t)) return g0.apply(Y, arguments);
  H.mesaj('o', X(t)); H.gecmis.push({ rol: 'ogrenci', metin: String(t).slice(0, 500) });
  H.ara(t, function (L) { H.bulutCevap(t, L || [], false); });
};

/* izin geri alma komutu */
var oz0 = K.ozel;
K.ozel = function (t) {
  var u = tr(t).replace(/[^a-zçğıöşü]/g, '');
  if (u === 'hafiza' || u === 'projehafizasi') { hafizaKart(); if (A.sekmeAc) A.sekmeAc('acadia'); return true; }
  if (u === 'bulutizin') { var v = izinVar(); izinYaz(!v); K.logCb('Acadia bulut izni ' + (v ? 'geri alındı: çizim özeti artık gönderilmeyecek.' : 'verildi: proje sorularında çizim özeti kullanılacak.'), 'bilgi'); return true; }
  return oz0 ? oz0.apply(this, arguments) : false;
};

/* stil */
var css = D.createElement('style');
css.textContent = '.cd-ac-arac{display:block;margin-top:6px;opacity:.75;font-size:12px}.cd-ac-izin p{margin:6px 0}.cd-ac-araclar{margin-top:8px}' +
  '.cd-ac-kaynak{margin:8px 0 0;font-size:12.5px}.cd-ac-kaynak a{text-decoration:none;font-weight:600}' +
  '.cd-ac-dg{margin:8px 0 0;padding:6px 9px;border-radius:8px;font-size:12.5px}.cd-ac-dg.tamam{background:rgba(31,157,99,.12);color:#1F9D63}.cd-ac-dg.uyari{background:rgba(201,133,18,.14);color:#B26F00}' +
  '.cd-ac-hafiza label{display:grid;grid-template-columns:96px 1fr;gap:8px;align-items:center;margin:5px 0;font-size:12.5px}.cd-ac-hafiza input{min-width:0;padding:5px 7px;border-radius:6px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit}.cd-ac-hafiza details{margin:6px 0;font-size:12.5px}' +
  '[data-acw="hafiza"] svg{width:18px;height:18px}' +
  '.cd-ac-odak{display:flex;flex-wrap:wrap;gap:6px;padding:6px 10px 0}.cd-ac-odak button,.cd-ac-odak .od{border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;border-radius:999px;padding:3px 10px;font:600 12px "Instrument Sans",sans-serif;cursor:pointer}' +
  '.cd-ac-odak .od{background:rgba(59,130,246,.14);border-color:#3B82F6;cursor:default}.cd-ac-odak .od button{border:0;padding:0 0 0 4px;font-weight:700}.cd-ac-odak [aria-pressed="true"]{background:#3B82F6;border-color:#3B82F6;color:#fff}' +
  '.cd-ac-isaret{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cd-ac-isaret button{display:flex;gap:6px;align-items:center;border:1px solid rgba(127,127,127,.3);background:transparent;color:inherit;border-radius:8px;padding:3px 8px;font:500 12px "Instrument Sans",sans-serif;cursor:pointer;text-align:left}' +
  '.cd-ac-isaret button b{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;color:#fff;font-size:11px;background:#3B82F6}.cd-ac-isaret .sorun b{background:#E5484D}.cd-ac-isaret .iyi b{background:#2E9E62}.cd-ac-isaret .olc{font:700 12px "JetBrains Mono",monospace;color:#B26F00;padding:3px 6px}';
setTimeout(odakCiz, 0);
D.head.appendChild(css);
/* Acadia penceresi başlığına "Proje hafızası" düğmesi */
(function () {
  var bas = D.querySelector('#cd-acw .cd-acw-u'), ref = bas && bas.querySelector('[data-acw="buyut"]'); if (!bas || !ref) return;
  var b = D.createElement('button'); b.type = 'button'; b.setAttribute('data-acw', 'hafiza'); b.setAttribute('aria-label', 'Proje hafızası'); b.title = 'Proje hafızası (HAFIZA)';
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/></svg>';
  b.onclick = hafizaKart; bas.insertBefore(b, ref);
})();

W.ACADIA_AJAN = { sor: sor, sonra: sonra, projeModeli: projeModeli, ARAC: ARAC, aracCalistir: aracCalistir, projeSorusu: projeSorusu, izin: function (v) { if (v != null) izinYaz(!!v); return izinVar(); }, hafiza: function () { return hafiza; }, hafizaKart: hafizaKart,
  /* 4. aşama (cad/acadia-cozum.js) için iç yardımcılar */
  ic: { oturum: oturum, istek: istek, izinVar: izinVar, izinSor: izinSor, hafizaYukle: hafizaYukle, hafizaEkle: hafizaEkle, goruntuAl: goruntuAl, goster: goster, nesneOzet: nesneOzet, odakCiz: odakCiz, gorunur: gorunur, kutu: kutu } };
})();
