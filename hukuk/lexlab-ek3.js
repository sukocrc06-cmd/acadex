/* ===================== LexLab EK 3 (03.12.2026): içerik derinliği · konu sayfası · zengin hikâye sahneleri =====================
   Ders paketleri (dersler/<id>.js) yeni alanlar taşır: hdf, on, ozet, hata, tuzak, ipucu, kar, unsur, zc, ag, irac, c, y, dy.
   Medeni Hukuk için bu alanlar dersler/medeni-ek*.js dosyalarında (window.LEX_PAKET_EK.medeni['Konu adı']).
   · Konu sayfası: ansiklopedi başlığı (hedefler, ön koşullar, okuma süresi, bu sayfada), madde-unsur analizi, şema, karşılaştırma,
     zaman çizelgesi, karar ağacı, sınav kutuları (sık hata, tuzak, ipucu), konu sonu seti (1 dk özet, kartlar, IRAC adım adım)
   · Hikâye dersi: diyalog (olay), zaman çizelgesi, karar ağacı, karşılaştırma, unsur kontrolü, sık hatalar, IRAC çöz (etkileşimli),
     mini duruşma (çözüm yerine), eşleştir (sürükle-bırak / tıkla), boşluk doldur. index.html MOTOR 10'daki kancaları kullanır. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.EK) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X, EK = G.EK;
var HI = function () { return G.hikayeIc; };
var hareketYok = function () { return G.RM || D.body.classList.contains('ek-az'); };
var kisalt = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
var norm = EK.norm;

/* ---------------- ek alan dosyaları ve zenginleştirme ---------------- */
var EKL = L.PAKET_EK_LISTE || {};
Object.keys(EKL).forEach(function (id) { (EKL[id] || []).forEach(function (f) { var s = D.createElement('script'); s.src = 'dersler/' + f + '.js?v=' + ((L.PAKET_LISTE[id] || {}).v || ''); s.async = true; D.head.appendChild(s); }); });
var ALAN = ['hdf', 'on', 'ozet', 'hata', 'tuzak', 'ipucu', 'kar', 'unsur', 'zc', 'ag', 'irac', 'c', 'y', 'dy'];
var zen = function (d, k) {
  if (!d || !k) return k; var E = window.LEX_PAKET_EK && window.LEX_PAKET_EK[d.id] && window.LEX_PAKET_EK[d.id][k.ad];
  if (E && !k._ek3) { ALAN.forEach(function (f) { if (k[f] == null && E[f] != null) k[f] = E[f]; }); k._ek3 = 1; }
  return k;
};
EK.zen = zen;
var dersBul = function (id) { return (L.DERS2 || []).filter(function (d) { return d.id === id; })[0] || null; };
var konuBul = function (id) { var p = String(id).split('-'), d = dersBul(p[0]); if (!d) return null; var b = d.kitap[+p[1]], k = b && b.k[+p[2]]; return k ? { d: d, b: b, k: zen(d, k) } : null; };
EK.konuBul = konuBul;
var asilKB = G.hikayeKonuBul;
G.hikayeKonuBul = function (id) { var r = asilKB.apply(this, arguments); if (r) zen(r.d, r.k); return r; };
var karistir = function (a, tohum) { a = a.slice(); var h = 7; String(tohum || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); h = h || 1; for (var r = 0; r < 3; r++) h = (h * 48271) % 2147483647; for (var i = a.length - 1; i > 0; i--) { h = (h * 48271) % 2147483647; var j = Math.floor(h / 2147483647 * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
var digerKonular = function (d, k) { var o = []; d.kitap.forEach(function (b) { b.k.forEach(function (x) { if (x !== k) o.push(zen(d, x)); }); }); return o; };

/* ======================= HİKÂYE DERSİ: yeni sahneler ======================= */
var boslukVeri = function (d, k) {
  if (!k.o || !k.o[1] || !(k.kv || []).length) return null;
  var cs = (HI() ? HI().cumleler(k.o[1]) : [k.o[1]]), terim = [], cumle = [];
  for (var i = 0; i < cs.length && terim.length < 2; i++) {
    var c = cs[i], bul = (k.kv || []).map(function (v) { return v[0]; }).filter(function (t) { return t.length > 3 && c.toLocaleLowerCase('tr').indexOf(t.toLocaleLowerCase('tr')) >= 0 && terim.indexOf(t) < 0; })[0];
    if (bul) { terim.push(bul); cumle.push(c); }
  }
  if (!terim.length) return null;
  var celdir = []; digerKonular(d, k).forEach(function (x) { (x.kv || []).forEach(function (v) { if (celdir.length < 6 && v[0].length > 3 && terim.indexOf(v[0]) < 0 && celdir.indexOf(v[0]) < 0) celdir.push(v[0]); }); });
  return { cumle: cumle, terim: terim, sec: karistir(terim.concat(karistir(celdir, k.ad).slice(0, 2)), k.ad + 'b') };
};
G.hikayeSahneEk = function (S, d, k) {
  zen(d, k);
  var at = function (t) { for (var i = 0; i < S.length; i++) if (S[i].t === t) return i; return -1; };
  var once = function (tl, sc) { var i = -1; for (var j = 0; j < tl.length && i < 0; j++) i = at(tl[j]); if (i < 0) i = S.length - 1; S.splice(i, 0, sc); };
  var ANL = ['kavram', 'sema', 'madde', 'gorus', 'ictihat', 'cozum', 'soru', 'ozet'];
  if (k.dy && k.dy.length && k.c && k.c.length >= 2) { var io = at('olay'), sd = { t: 'diyalog', ad: 'Olay' }; if (io >= 0) S[io] = sd; else S.splice(1, 0, sd); }
  if (k.zc && k.zc.length) once(ANL, { t: 'zc', ad: 'Zaman çizelgesi' });
  if (k.ag && k.ag.length) once(ANL, { t: 'agac', ad: 'Karar ağacı' });
  if (k.kar && k.kar.r) once(ANL, { t: 'kar', ad: 'Karşılaştırma' });
  if (k.unsur && k.unsur.u) once(['gorus', 'ictihat', 'cozum', 'soru', 'ozet'], { t: 'unsur', ad: 'Unsurlar' });
  if (k.hata && k.hata.length) once(['cozum', 'soru', 'ozet'], { t: 'hata', ad: 'Sık hatalar' });
  if (k.irac) once(['cozum', 'soru', 'ozet'], { t: 'irac', ad: 'IRAC çöz' });
  if (k.irac && k.c && k.c.length >= 2) { var ic = at('cozum'); if (ic >= 0) S[ic] = { t: 'durusma', ad: 'Duruşma' }; }
  if ((k.kv || []).length >= 3) once(['soru', 'ozet'], { t: 'eslestir', ad: 'Eşleştir' });
  var bv = boslukVeri(d, k); if (bv) once(['soru', 'ozet'], { t: 'bosluk', ad: 'Boşluk doldur', c: bv });
  return S;
};

var kisiler = function (k, xs, olc, ek) {
  var H = HI(); return (k.c || []).slice(0, 2).map(function (q, i) {
    return '<g class="lx-hy-kisi lx-hy-g' + i + '" data-k="' + i + '">' + H.KISI(Object.assign({ x: xs[i], y: 470, olcek: olc || .9, kollar: true, flip: !!i, ifade: 'normal' }, H.gorunus(q, i), ek && ek[i] || {})) + '</g>';
  }).join('');
};
var adlar = function (k) { return (k.c || []).slice(0, 2).map(function (q, i) { return '<span class="lx-hy-ad lx-hy-ad' + i + '">' + X(q.ad) + (q.rol ? ' · ' + X(q.rol) : '') + '</span>'; }).join(''); };
var baslik = function (k2, b, alt) { return '<header class="ek3-sb"><span class="k">' + X(k2) + '</span><h3>' + X(b) + '</h3>' + (alt ? '<p>' + X(alt) + '</p>' : '') + '</header>'; };
var GZ = function (i) { return ' ek3-gz" style="--i:' + i + '"'; };
var CIZ = G.hikayeCiz = {};
CIZ.diyalog = function (d, k) {
  var H = HI();
  return '<div class="lx-hy-dekor">' + H.sahneSVG(k.y || H.mekan(k, d), kisiler(k, [280, 720])) + adlar(k) + '<div class="lx-hy-balon" hidden></div></div><div class="lx-hy-alt"><b>Olay</b><p class="ek3-anlat" aria-live="polite"></p></div>';
};
CIZ.durusma = function (d, k) {
  var H = HI(), hakim = '<g class="ek3-hakim">' + H.KISI({ x: 500, y: 470, olcek: .82, cins: 'E', ten: '#E2B48C', sac: '#5A5A5A', cubbe: 'hukuk', kol: 'tokmak', ifade: 'ciddi' }) + '</g>';
  return '<div class="lx-hy-dekor">' + H.sahneSVG('adliye', kisiler(k, [200, 800], .78) + hakim) + adlar(k) + '<div class="lx-hy-balon" hidden></div></div><div class="lx-hy-alt lx-hy-karar"><b>Mini duruşma</b><p class="ek3-anlat" aria-live="polite"></p></div>';
};
CIZ.zc = function (d, k) {
  var Z = k.zc, n = Z.length;
  return '<div class="ek3-pano">' + baslik('zaman çizelgesi', k.ad, 'Süreç adım adım: her durak bir hukuki sonuç doğurur.') + '<div class="ek3-zc"><i class="ek3-zc-c"></i>' + Z.map(function (z, i) { return '<div class="ek3-zc-n ek3-gz' + (i % 2 ? ' alt' : '') + '" style="--x:' + (n === 1 ? 50 : 6 + i * 88 / (n - 1)) + '%;--i:' + i + '"><b>' + X(z[0]) + '</b><span>' + X(z[1]) + '</span></div>'; }).join('') + '</div></div>';
};
CIZ.agac = function (d, k) {
  return '<div class="ek3-pano">' + baslik('karar ağacı', k.ad, 'Soruları sırayla yanıtla: "evet" bir sonraki adıma götürür.') + '<ol class="ek3-ag">' + k.ag.map(function (a, i) { return '<li><div class="ek3-ag-s' + GZ(i * 2) + '><i>' + (i + 1) + '</i>' + X(a[0]) + '</div><div class="ek3-ag-d' + GZ(i * 2 + 1) + '><span class="e">' + X(a[1]) + '</span><span class="h">' + X(a[2]) + '</span></div></li>'; }).join('') + '</ol></div>';
};
CIZ.kar = function (d, k) {
  var c = k.kar;
  return '<div class="ek3-pano">' + baslik('karşılaştırma', c.b || k.ad) + '<div class="ek3-tw"><table class="ek3-kar"><thead><tr>' + c.s.map(function (s) { return '<th>' + X(s) + '</th>'; }).join('') + '</tr></thead><tbody>' + c.r.map(function (r, i) { return '<tr class="' + GZ(i).slice(1) + '>' + r.map(function (h, j) { return j ? '<td>' + X(h) + '</td>' : '<th>' + X(h) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
};
CIZ.unsur = function (d, k) {
  var u = k.unsur;
  return '<div class="ek3-pano">' + baslik('unsur kontrolü · ' + u.m, 'Kural olaya uygulanıyor', k.o ? kisalt(k.o[0], 170) : '') + '<ul class="ek3-un">' + u.u.map(function (x, i) { return '<li class="' + GZ(i).slice(1) + '><i aria-hidden="true">✓</i><b>' + X(x[0]) + '</b><span>' + HI().vurgula(x[1], k) + '</span></li>'; }).join('') + '<li class="ek3-un-s' + GZ(u.u.length) + '><b>Sonuç</b><span>' + HI().vurgula(u.sonuc, k) + '</span></li></ul></div>';
};
CIZ.hata = function (d, k) {
  return '<div class="ek3-pano">' + baslik('sık yapılan hatalar', 'Yanlış → doğru', 'Kart önce yaygın yanlışı gösterir, sonra çevrilip doğrusunu.') + '<div class="ek3-hk">' + k.hata.map(function (h, i) { return '<div class="ek3-hc' + GZ(i) + '><div class="on"><span class="k">yaygın yanlış</span><p>' + X(h[0]) + '</p><i aria-hidden="true">✗</i></div><div class="arka"><span class="k">doğrusu</span><p>' + HI().vurgula(h[1], k) + '</p></div></div>'; }).join('') + '</div></div>';
};
CIZ.irac = function (d, k) {
  return '<div class="ek3-pano ek3-irac">' + baslik('IRAC ile çöz', 'Olayı adım adım çöz', k.o ? kisalt(k.o[0], 260) : '') + '<ol class="ek3-ir-a">' + [['I', 'Mesele'], ['R', 'Kural'], ['A', 'Uygulama'], ['C', 'Sonuç']].map(function (x, i) { return '<li data-a="' + i + '"><i>' + x[0] + '</i>' + x[1] + '</li>'; }).join('') + '</ol><div class="ek3-ir-g" aria-live="polite"></div></div>';
};
CIZ.eslestir = function (d, k) {
  var kv = karistir(k.kv, k.ad).slice(0, 4), sag = karistir(kv, k.ad + 's');
  return '<div class="ek3-pano">' + baslik('eşleştir', 'Kavramı tanımıyla buluştur', 'Kavramı tanımın üstüne sürükle ya da önce kavrama, sonra tanıma dokun.') + '<div class="ek3-es"><div class="sol">' + kv.map(function (v, i) { return '<button type="button" draggable="true" data-es="' + i + '">' + X(v[0]) + '</button>'; }).join('') + '</div><div class="sag">' + sag.map(function (v) { return '<button type="button" data-hd="' + kv.indexOf(v) + '">' + X(kisalt(v[1], 120)) + '</button>'; }).join('') + '</div></div><p class="ek3-son" aria-live="polite"></p></div>';
};
CIZ.bosluk = function (d, k, s) {
  var v = s.c, n = 0, html = v.cumle.map(function (c) { var t = v.terim[v.cumle.indexOf(c)], i = c.toLocaleLowerCase('tr').indexOf(t.toLocaleLowerCase('tr')); return X(c.slice(0, i)) + '<button type="button" class="ek3-bs" data-bs="' + (n++) + '" aria-label="Boşluk ' + n + '">______</button>' + X(c.slice(i + t.length)); }).join(' ');
  return '<div class="ek3-pano">' + baslik('boşluk doldur', 'Çözümdeki eksik kavram', 'Seçeneğe dokun, ilk boş yere yerleşir; boşluğa dokunursan geri alırsın.') + '<p class="ek3-bm">' + html + '</p><div class="ek3-bsec">' + v.sec.map(function (t) { return '<button type="button" class="lx-btn ince" data-sec="' + X(t) + '">' + X(t) + '</button>'; }).join('') + '</div><p class="ek3-son" aria-live="polite"></p></div>';
};

/* ---------------- sahne davranışları ---------------- */
var yaz = function (ctx, el, metin, bitti) {
  if (!el) return; if (hareketYok()) { el.textContent = metin; if (bitti) bitti(); return; }
  var n = 0; el.textContent = ''; var adim = function () { n += 2; el.textContent = metin.slice(0, n); if (n < metin.length) ctx.bekle(adim, 20); else if (bitti) bitti(); }; adim();
};
var sirala = function (ctx, kap, sonMs) {
  var el = $$('.ek3-gz', kap), i = 0;
  var adim = function () { if (i < el.length) { el[i].classList.add('on'); if (el[i].classList.contains('ek3-hc')) { var c = el[i]; setTimeout(function () { if (c.isConnected) c.classList.add('cevrik'); }, 1300); } i++; if (ctx.oyna()) ctx.bekle(adim, i < el.length ? 1500 : sonMs || 2600); } else if (ctx.oyna()) ctx.ileri(); };
  ctx.devam(adim); kap.addEventListener('click', function (e) { if (e.target.closest('button,a,input')) return; if (i < el.length) { el[i].classList.add('on'); i++; } });
  if (hareketYok() || !ctx.oyna()) { el.forEach(function (x) { x.classList.add('on'); if (x.classList.contains('ek3-hc')) x.classList.add('cevrik'); }); i = el.length; if (ctx.oyna()) ctx.bekle(adim, 6000); else ctx.devam(function () { ctx.bekle(ctx.ileri, 1500); }); return; }
  ctx.bekle(adim, 500);
};
var konusma = function (ctx, kap, satirlar, bitis) {
  var bal = $('.lx-hy-balon', kap), an = $('.ek3-anlat', kap), j = 0;
  var adim = function () {
    if (j >= satirlar.length) { if (bitis) bitis(); return; }
    var s = satirlar[j], kim = s[0];
    $$('.lx-hy-kisi', kap).forEach(function (q) { var on = String(q.getAttribute('data-k')) === String(kim); q.classList.toggle('talk', on); q.classList.toggle('one', on); });
    var hk = $('.ek3-hakim', kap); if (hk) hk.classList.toggle('talk', kim === 'H' || kim === 'K');
    if (kim === 'K' && hk) { hk.classList.add('lx-hy-tokmak'); }
    var el;
    if (kim === 'A') { bal.hidden = true; el = an; }
    else { bal.hidden = false; bal.className = 'lx-hy-balon ' + (kim === 0 || kim === '0' ? 'b0' : kim === 1 || kim === '1' ? 'b1' : 'ek3-bh'); el = bal; an.textContent = kim === 'K' ? 'Hâkim kararı açıklıyor.' : kim === 'H' ? 'Hâkim konuşuyor.' : ((ctx.k.c[kim] || {}).ad || '') + ' konuşuyor.'; }
    yaz(ctx, el, s[1], function () { j++; if (ctx.oyna()) ctx.bekle(adim, 1000 + Math.min(2200, s[1].length * 18)); });
  };
  ctx.devam(adim); adim();
};
var tahminSon = null;
D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-th]'); if (b) tahminSon = b.getAttribute('data-th'); }, true);
var BAG = {
  diyalog: function (s, kap, ctx) { tahminSon = null; konusma(ctx, kap, ctx.k.dy.map(function (x) { return [x[0], x[1]]; }), function () { $$('.lx-hy-kisi', kap).forEach(function (q) { q.classList.remove('talk'); }); if (ctx.oyna()) ctx.bekle(ctx.ileri, 1600); }); },
  durusma: function (s, kap, ctx) {
    var k = ctx.k, r = k.irac, dy = k.dy || [], ilk = function (n) { var x = dy.filter(function (q) { return String(q[0]) === String(n); })[0]; return x ? x[1] : null; };
    var L2 = []; if (ilk(0)) L2.push([0, ilk(0)]); if (ilk(1)) L2.push([1, ilk(1)]);
    L2.push(['H', 'Mesele şu: ' + r.i], ['H', 'Uygulanacak kural: ' + r.r], ['H', r.a], ['K', 'Karar: ' + r.c]);
    konusma(ctx, kap, L2, function () {
      var an = $('.ek3-anlat', kap); an.textContent = r.c;
      if (tahminSon) { var p = D.createElement('p'); p.className = 'lx-hy-th-s'; p.textContent = 'Senin tahminin: ' + ({ evet: 'bir hakkı / sorumluluğu var', hayir: 'hakkı / sorumluluğu yok', bilmem: 'emin değildin' })[tahminSon] + '. Kararla karşılaştır.'; an.parentNode.appendChild(p); }
      if (ctx.oyna()) ctx.bekle(ctx.ileri, 4200);
    });
  },
  zc: function (s, kap, ctx) { var c = $('.ek3-zc-c', kap), n = $$('.ek3-zc-n', kap); var o = new MutationObserver(function () { var son = n.filter(function (x) { return x.classList.contains('on'); }).pop(); if (son) c.style.width = son.style.getPropertyValue('--x'); }); n.forEach(function (x) { o.observe(x, { attributes: true, attributeFilter: ['class'] }); }); sirala(ctx, kap); },
  agac: function (s, kap, ctx) { sirala(ctx, kap); },
  kar: function (s, kap, ctx) { sirala(ctx, kap); },
  unsur: function (s, kap, ctx) { sirala(ctx, kap, 3200); },
  hata: function (s, kap, ctx) { sirala(ctx, kap, 4200); },
  irac: function (s, kap, ctx) {
    var d = ctx.d, k = ctx.k, r = k.irac, dig = digerKonular(d, k).filter(function (x) { return x.irac; }), g = $('.ek3-ir-g', kap), adim = 0, puan = 0;
    var cel = function (alan, yedek) { var o = dig.map(function (x) { return x.irac[alan]; }).filter(Boolean); o = karistir(o, k.ad + alan).slice(0, 2); while (o.length < 2 && yedek.length) o.push(yedek.shift()); return o; };
    var ADIM = [
      { a: 'Mesele (Issue)', s: 'Bu olayda çözülmesi gereken hukuki soru hangisi?', d: r.i, c: cel('i', ['Olayda hukuki bir sorun yoktur.', 'Tarafların ahlaki tutumu nasıl değerlendirilir?']) },
      { a: 'Kural (Rule)', s: 'Hangi kural uygulanır?', d: r.r, c: cel('r', ['Hâkimin hakkaniyet duygusu yeterlidir.', 'Örf ve âdet doğrudan uygulanır.']) },
      { a: 'Uygulama (Application)', g: r.a },
      { a: 'Sonuç (Conclusion)', s: 'Doğru sonuç hangisi?', d: r.c, c: cel('c', (k.hata || []).map(function (h) { return h[0]; }).concat(['Talep reddedilir; olayda hukuki sonuç yoktur.'])) }
    ];
    var isaret = function () { $$('[data-a]', kap).forEach(function (li, i) { li.className = i < adim ? 'tamam' : i === adim ? 'simdi' : ''; }); };
    var goster = function () {
      isaret();
      if (adim >= ADIM.length) { g.innerHTML = '<div class="ek3-ir-ozet">' + [['I', r.i], ['R', r.r], ['A', r.a], ['C', r.c]].map(function (x) { return '<div><i>' + x[0] + '</i><p>' + HI().vurgula(x[1], k) + '</p></div>'; }).join('') + '</div><p class="ek3-son"><b>' + puan + ' / 3</b> adımda doğru seçim.</p><div class="lx-row"><button type="button" class="lx-btn pri" data-ir-ileri>Devam →</button></div>'; $('[data-ir-ileri]', g).onclick = ctx.ileri; if (ctx.oyna()) ctx.bekle(ctx.ileri, 5000); return; }
      var A = ADIM[adim];
      if (A.g) { g.innerHTML = '<div class="ek3-ir-k"><span class="k">' + A.a + '</span><p>' + HI().vurgula(A.g, k) + '</p><div class="lx-row"><button type="button" class="lx-btn pri" data-ir-snr>Sonuca geç →</button></div></div>'; $('[data-ir-snr]', g).onclick = function () { adim++; goster(); }; return; }
      var sec = karistir([A.d].concat(A.c), k.ad + adim);
      g.innerHTML = '<div class="ek3-ir-k"><span class="k">' + A.a + '</span><h4>' + X(A.s) + '</h4><div class="ek3-ir-s">' + sec.map(function (t, i) { return '<button type="button" data-ir="' + i + '"><i>' + 'ABC'[i] + '</i>' + X(t) + '</button>'; }).join('') + '</div><p class="ek3-ir-a2" hidden></p></div>';
      $$('[data-ir]', g).forEach(function (b) { b.onclick = function () { if (g.querySelector('.ek3-ir-s.bitti')) return; $('.ek3-ir-s', g).classList.add('bitti'); var ok = sec[+b.getAttribute('data-ir')] === A.d; if (ok) puan++; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $$('[data-ir]', g)[sec.indexOf(A.d)].classList.add('iyi');
        var p = $('.ek3-ir-a2', g); p.hidden = false; p.innerHTML = (ok ? '<b class="iyi">Doğru.</b> ' : '<b class="zay">Olmadı.</b> ') + '<button type="button" class="lx-btn ince" data-ir-snr>Sonraki adım →</button>'; $('[data-ir-snr]', g).onclick = function () { adim++; goster(); }; }; });
    };
    goster();
  },
  eslestir: function (s, kap, ctx) {
    var secili = null, top = $$('[data-es]', kap).length, ok = 0, hata = 0, son = $('.ek3-son', kap);
    var dene = function (i, hd) { var b = $('[data-es="' + i + '"]', kap); if (!b || b.disabled || hd.disabled) return;
      if (+hd.getAttribute('data-hd') === i) { b.disabled = hd.disabled = true; b.classList.add('iyi'); hd.classList.add('iyi'); ok++; secili = null; $$('[data-es]', kap).forEach(function (x) { x.classList.remove('sec'); });
        if (ok === top) { son.innerHTML = '<b class="iyi">Hepsi eşleşti.</b> ' + (hata ? hata + ' yanlış denemeyle.' : 'Hiç yanlış yapmadan!'); if (ctx.oyna()) ctx.bekle(ctx.ileri, 2200); } }
      else { hata++; hd.classList.remove('zay'); void hd.offsetWidth; hd.classList.add('zay'); setTimeout(function () { hd.classList.remove('zay'); }, 500); } };
    $$('[data-es]', kap).forEach(function (b) { b.onclick = function () { secili = +b.getAttribute('data-es'); $$('[data-es]', kap).forEach(function (x) { x.classList.toggle('sec', x === b); }); };
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', b.getAttribute('data-es')); e.dataTransfer.effectAllowed = 'move'; }); });
    $$('[data-hd]', kap).forEach(function (h) { h.onclick = function () { if (secili != null) dene(secili, h); };
      h.addEventListener('dragover', function (e) { if (!h.disabled) { e.preventDefault(); h.classList.add('ust'); } }); h.addEventListener('dragleave', function () { h.classList.remove('ust'); });
      h.addEventListener('drop', function (e) { e.preventDefault(); h.classList.remove('ust'); dene(+e.dataTransfer.getData('text/plain'), h); }); });
  },
  bosluk: function (s, kap, ctx) {
    var v = s.c, dol = v.terim.map(function () { return null; }), son = $('.ek3-son', kap), bitti = false;
    var yaz2 = function () { $$('[data-bs]', kap).forEach(function (b, i) { b.textContent = dol[i] || '______'; b.classList.toggle('dolu', !!dol[i]); }); $$('[data-sec]', kap).forEach(function (b) { b.disabled = bitti || dol.indexOf(b.getAttribute('data-sec')) >= 0; }); };
    var kontrol = function () { if (dol.indexOf(null) >= 0) return; bitti = true; var n = 0; $$('[data-bs]', kap).forEach(function (b, i) { var ok = dol[i] === v.terim[i]; if (ok) n++; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) b.textContent = dol[i] + ' → ' + v.terim[i]; }); yaz2();
      $$('[data-bs]', kap).forEach(function (b, i) { if (dol[i] !== v.terim[i]) b.textContent = dol[i] + ' → ' + v.terim[i]; });
      son.innerHTML = (n === v.terim.length ? '<b class="iyi">Tam isabet.</b>' : '<b class="zay">' + n + ' / ' + v.terim.length + ' doğru.</b> Doğru kavramlar boşluklarda.') + ' <button type="button" class="lx-btn ince" data-bs-ileri>Devam →</button>'; $('[data-bs-ileri]', kap).onclick = ctx.ileri; if (ctx.oyna()) ctx.bekle(ctx.ileri, 3600); };
    $$('[data-sec]', kap).forEach(function (b) { b.onclick = function () { var i = dol.indexOf(null); if (i < 0 || bitti) return; dol[i] = b.getAttribute('data-sec'); yaz2(); kontrol(); }; });
    $$('[data-bs]', kap).forEach(function (b, i) { b.onclick = function () { if (bitti) return; dol[i] = null; yaz2(); }; });
    yaz2();
  }
};
G.hikayeBagla = function (s, kap, ctx) { if (BAG[s.t]) BAG[s.t](s, kap, ctx); };

/* özet sahnesine 1 dakikalık özet */
EK.gozlem(function (R) {
  $$('.lx-hy-ozet:not([data-ek3])', R).forEach(function (o) {
    o.setAttribute('data-ek3', ''); var du = G.hikayeDurum && G.hikayeDurum(), r = du && konuBul(du.konu); if (!r || !(r.k.ozet || []).length) return;
    var ul = $('ul', o); if (ul) ul.insertAdjacentHTML('afterend', '<div class="ek3-dk"><span class="k">1 dakikada</span><ol>' + r.k.ozet.map(function (x, i) { return '<li class="lx-hy-yaz" style="--i:' + (i + 2) + '">' + X(x) + '</li>'; }).join('') + '</ol></div>');
  });
});

/* ======================= KONU SAYFASI ======================= */
var tablo = function (c) { return '<div class="ek3-tw"><table class="ek3-kar"><thead><tr>' + c.s.map(function (s) { return '<th>' + X(s) + '</th>'; }).join('') + '</tr></thead><tbody>' + c.r.map(function (r) { return '<tr>' + r.map(function (h, j) { return j ? '<td>' + X(h) + '</td>' : '<th>' + X(h) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; };
var derinEk = function (d, k) {
  var h = '';
  if (k.unsur && k.unsur.u) h += '<h4>Madde madde: unsur analizi</h4><div class="ek3-ua"><div class="ek3-ua-m">' + G.maddeHTML(k.unsur.m) + '</div><ol>' + k.unsur.u.map(function (x) { return '<li><b>' + X(x[0]) + '</b><span>' + G.metinHTML(x[1]) + '</span></li>'; }).join('') + '</ol><p class="ek3-ua-s"><b>Sonuç</b> ' + G.metinHTML(k.unsur.sonuc) + '</p></div>';
  if (k.s && k.s.o) h += '<h4>Şema</h4><svg class="ek3-sema lxk" viewBox="0 0 1000 360" role="img" aria-label="' + X(k.ad) + ' şeması"><rect width="1000" height="360" rx="18" fill="#2F5A46"/><g transform="translate(40 0)">' + G.tahta({ b: k.ad, sema: k.s }) + '</g></svg>';
  if (k.kar && k.kar.r) h += '<h4>Karşılaştırma: ' + X(k.kar.b || '') + '</h4>' + tablo(k.kar);
  if (k.zc && k.zc.length) h += '<h4>Zaman çizelgesi</h4><ol class="ek3-zl">' + k.zc.map(function (z) { return '<li><b>' + X(z[0]) + '</b><span>' + G.metinHTML(z[1]) + '</span></li>'; }).join('') + '</ol>';
  if (k.ag && k.ag.length) h += '<h4>Karar ağacı</h4><ol class="ek3-ag statik">' + k.ag.map(function (a, i) { return '<li><div class="ek3-ag-s on"><i>' + (i + 1) + '</i>' + X(a[0]) + '</div><div class="ek3-ag-d on"><span class="e">' + X(a[1]) + '</span><span class="h">' + X(a[2]) + '</span></div></li>'; }).join('') + '</ol>';
  if ((k.hata || []).length || (k.tuzak || []).length || (k.ipucu || []).length) {
    h += '<h4>Sınav kutuları</h4><div class="ek3-sk">';
    if ((k.hata || []).length) h += '<section class="hata"><b>Sık yapılan hatalar</b><ul>' + k.hata.map(function (x) { return '<li><span class="y">✗ ' + X(x[0]) + '</span><span class="d">✓ ' + G.metinHTML(x[1]) + '</span></li>'; }).join('') + '</ul></section>';
    if ((k.tuzak || []).length) h += '<section class="tuzak"><b>Sınav tuzakları</b><ul>' + k.tuzak.map(function (x) { return '<li>' + G.metinHTML(x) + '</li>'; }).join('') + '</ul></section>';
    if ((k.ipucu || []).length) h += '<section class="ipucu"><b>Hafıza ipuçları</b><ul>' + k.ipucu.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul></section>';
    h += '</div>';
  }
  return h;
};
var asilDerin = G.derinHTML;
G.derinHTML = function (k) { var d = k && k.id ? dersBul(String(k.id).split('-')[0]) : null; zen(d, k); return asilDerin.apply(this, arguments) + (d ? derinEk(d, k) : ''); };
var tumKonu = function () { var o = []; (L.DERS2 || []).forEach(function (d) { d.kitap.forEach(function (b) { b.k.forEach(function (k) { o.push({ d: d, k: k }); }); }); }); return o; };
var konuAdla = function (ad, d0) { var p = String(ad).split(':'), dAd = p.length > 1 ? norm(p[0]).trim() : null, kAd = norm(p.length > 1 ? p.slice(1).join(':') : ad).trim();
  var T = tumKonu().filter(function (r) { return !dAd || norm(r.d.ad).indexOf(dAd) >= 0; }); var e = T.filter(function (r) { return norm(r.k.ad) === kAd; })[0] || T.filter(function (r) { return norm(r.k.ad).indexOf(kAd) >= 0 || kAd.indexOf(norm(r.k.ad)) >= 0; }).sort(function (a, b) { return (b.d === d0) - (a.d === d0); })[0]; return e || null; };
var KUT = function () { return K.kut || (K.kut = G.ls.get('kut', { ok: {}, test: {}, not: {}, kv: {}, tekrar: {} })); };
EK.gozlem(function (R) {
  $$('.lx-konu:not([data-ek3])', R).forEach(function (art) {
    art.setAttribute('data-ek3', ''); var c = $('.lx-toc [aria-current="true"][data-kn]', art.closest('.lx-ds-ic') || R); if (!c) return; var r = konuBul(c.getAttribute('data-kn')); if (!r) return; var d = r.d, k = r.k;
    var metin = (k.a || '') + (k.alt || []).map(function (a) { return a[1]; }).join(' '), dk = Math.max(2, Math.round(metin.split(/\s+/).length / 180 + (k.t || []).length * .4));
    var on = (k.on || []).map(function (a) { var e = konuAdla(a, d); return e ? '<button type="button" class="ek3-cip" data-ek3-kg="' + e.k.id + '">' + X(a) + '</button>' : '<span class="ek3-cip yok">' + X(a) + '</span>'; }).join('');
    var ilgili = []; (k.kv || []).slice(0, 4).forEach(function (v) { var a = norm(v[0]); tumKonu().forEach(function (r2) { if (r2.k !== k && ilgili.length < 4 && ilgili.indexOf(r2) < 0 && (r2.k.kv || []).some(function (q) { return norm(q[0]) === a; })) ilgili.push(r2); }); });
    var ans = '<section class="ek3-ans"><div class="ek3-meta"><span>⏱ ~' + dk + ' dk</span><span>' + (k.t || []).length + ' soru</span><span>' + (k.kv || []).length + ' kavram</span>' + ((k.m || []).length ? '<span>' + k.m.length + ' madde</span>' : '') + '</div>' +
      ((k.hdf || []).length ? '<div class="ek3-hdf"><b>Bu konunun sonunda</b><ul>' + k.hdf.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      (on ? '<div class="ek3-on"><b>Önce bilmen gerekenler</b>' + on + '</div>' : '') + (ilgili.length ? '<div class="ek3-on"><b>İlgili konular</b>' + ilgili.map(function (r2) { return '<button type="button" class="ek3-cip" data-ek3-kg="' + r2.k.id + '">' + X(r2.k.ad) + (r2.d !== d ? ' · ' + X(r2.d.ad) : '') + '</button>'; }).join('') + '</div>' : '') +
      '<nav class="ek3-bs-nav" aria-label="Bu sayfada"></nav></section>';
    var hy = $('.lx-hy-git', art) || $('h3', art); hy.insertAdjacentHTML('afterend', ans);
    /* konu sonu seti */
    var notH = $$('h4', art).filter(function (h) { return h.textContent === 'Notum'; })[0];
    var son = '';
    if ((k.ozet || []).length) son += '<h4>1 dakikalık özet</h4><div class="ek3-ozk"><ol>' + k.ozet.map(function (x) { return '<li>' + G.metinHTML(x) + '</li>'; }).join('') + '</ol></div>';
    if ((k.kv || []).length) son += '<h4>Konu kartları</h4><div class="ek3-fk">' + k.kv.map(function (v, i) { var s = (KUT().kv || {})[d.id + ':' + v[0]] || 0; return '<div class="ek3-fc" data-fc="' + i + '"><button type="button" class="ek3-fc-i" aria-label="' + X(v[0]) + ' kartını çevir"><span class="on"><b>' + X(v[0]) + '</b><i>' + ['yeni', 'bir kez', 'biliyorsun'][Math.min(2, s)] + '</i></span><span class="arka">' + X(v[1]) + '</span></button><div class="lx-row"><button type="button" class="lx-btn ince" data-fb="1">Biliyorum</button><button type="button" class="lx-btn ince" data-fb="0">Tekrar</button></div></div>'; }).join('') + '</div>';
    if (k.irac && k.o) son += '<h4>Olayı IRAC ile çöz</h4><div class="ek3-iy"><p class="ek3-iy-o">' + X(k.o[0]) + '</p><ol>' + [['I', 'Mesele', k.irac.i], ['R', 'Kural', k.irac.r], ['A', 'Uygulama', k.irac.a], ['C', 'Sonuç', k.irac.c]].map(function (x, i) { return '<li data-iy="' + i + '"' + (i ? ' hidden' : '') + '><i>' + x[0] + '</i><b>' + x[1] + '</b><p>' + G.metinHTML(x[2]) + '</p></li>'; }).join('') + '</ol><button type="button" class="lx-btn" data-iy-snr>Önce kendin düşün, sonra: sonraki adım →</button></div>';
    if (son) { var w = D.createElement('div'); w.className = 'ek3-sonset'; w.innerHTML = son; if (notH) art.insertBefore(w, notH); else art.appendChild(w); }
    $$('[data-fc]', art).forEach(function (f) { var v = k.kv[+f.getAttribute('data-fc')], key = d.id + ':' + v[0];
      $('.ek3-fc-i', f).onclick = function () { f.classList.toggle('cevrik'); };
      $$('[data-fb]', f).forEach(function (b) { b.onclick = function () { var KU = KUT(); KU.kv = KU.kv || {}; var s = KU.kv[key] || 0; KU.kv[key] = b.getAttribute('data-fb') === '1' ? s + 1 : 0; G.ls.set('kut', KU); $('.on i', f).textContent = ['yeni', 'bir kez', 'biliyorsun'][Math.min(2, KU.kv[key])]; f.classList.remove('cevrik'); f.classList.add(b.getAttribute('data-fb') === '1' ? 'bil' : 'tek'); setTimeout(function () { f.classList.remove('bil', 'tek'); }, 600); }; }); });
    var iy = $('[data-iy-snr]', art); if (iy) iy.onclick = function () { var h2 = $$('[data-iy][hidden]', art)[0]; if (h2) { h2.hidden = false; h2.classList.add('ek3-yeni'); } if (!$$('[data-iy][hidden]', art).length) { iy.disabled = true; iy.textContent = 'Çözüm tamamlandı ✓'; } };
    $$('[data-ek3-kg]', art).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-ek3-kg'); G.dersGit(id.split('-')[0], id, 'konu'); }; });
    /* bu sayfada */
    var nav = $('.ek3-bs-nav', art), hs = $$('h4', art);
    nav.innerHTML = '<b>Bu sayfada</b>' + hs.map(function (h, i) { h.id = 'ek3-b-' + i; return '<button type="button" data-ek3-git="' + i + '">' + X(h.textContent) + '</button>'; }).join('');
    $$('[data-ek3-git]', nav).forEach(function (b) { b.onclick = function () { var h = D.getElementById('ek3-b-' + b.getAttribute('data-ek3-git')); if (h) h.scrollIntoView({ behavior: hareketYok() ? 'auto' : 'smooth', block: 'start' }); }; });
  });
});
})();
