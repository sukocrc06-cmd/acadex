/* ===================== LexLab EK 1 (02.12.2026): çekirdek eklentiler =====================
   index.html'deki motorlara dokunmadan, LX (window.LX) fonksiyonlarını sararak çalışır.
   · 2.3 Ayarlar: tema, hareket, panel geçişleri, terfi töreni, yazı boyutu, ses ve konuşma hızı, yedek / geri yükle / sıfırla
   · 4.1 Karanlık mod (body.ek-koyu) · 4.2 Üst çubuk: XP çubuğu, seri alevi, arama, kaydettiklerim, bildirim, ayarlar; dar ekranda alt sekme
   · 2.2 Genel arama (Ctrl+K ya da /) · 3.2 Bildirim çanı · 3.3 Kaydettiklerim (yıldız)
   · 3.1 Hikâye dersi düzeltmeleri: kavram kartı arka başlığı, olay mekânı, kaldığın sahneden devam
   Kayıt: acadex.lex.ek { ayar{}, kayit[], okundu, gun{}, son[] }
   EK.gozlem(fn): DOM'a yeni öğe eklendiğinde çalışacak geliştiriciler (lexlab-ek2.js de kullanır). */
(function () {
'use strict';
var G = window.LX; if (!G) return;
var L = G.L, K = G.K, D = document, W = window, $ = G.$, $$ = G.$$, X = G.X;
var EK = G.EK = G.EK || {};
var VARS = { tema: 'acik', hareket: 'sistem', gecis: true, toren: true, zoom: 100, hiz: 1 };
var ek = G.ls.get('ek', {}) || {};
ek.ayar = Object.assign({}, VARS, ek.ayar || {}); ek.kayit = ek.kayit || []; ek.gun = ek.gun || {}; ek.son = ek.son || []; ek.okundu = ek.okundu || 0;
var ekKaydet = function () { G.ls.set('ek', ek); };
EK.veri = ek; EK.kaydet = ekKaydet;
var GUN = 864e5;
var gunAnahtar = function (t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
EK.gunAnahtar = gunAnahtar;
var mq = function (q) { return !!(W.matchMedia && W.matchMedia(q).matches); };
var RM0 = G.RM;

/* ---------------- gözlemci: yeni öğelerde geliştiriciler ---------------- */
var GOZ = [];
EK.gozlem = function (fn) { GOZ.push(fn); try { fn(D); } catch (e) { setTimeout(function () { throw e; }); } };
var gozCalis = function () { GOZ.forEach(function (fn) { try { fn(D); } catch (e) { setTimeout(function () { throw e; }); } }); };
new MutationObserver(function (ms) {
  for (var i = 0; i < ms.length; i++) { var a = ms[i].addedNodes; for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1) { gozCalis(); return; } }
}).observe(D.body, { childList: true, subtree: true });

/* ---------------- etkinlik günleri ve seri ---------------- */
var asilKaydet = G.kaydet;
G.kaydet = function () { var r = asilKaydet.apply(this, arguments); var g = gunAnahtar(Date.now()); if (!ek.gun[g]) { ek.gun[g] = 1; ekKaydet(); if (EK.ustGuncelle) EK.ustGuncelle(); } return r; };
EK.gunler = function () {
  var s = {}, ekle = function (t) { if (t) s[gunAnahtar(t)] = (s[gunAnahtar(t)] || 0) + 1; };
  Object.keys(ek.gun).forEach(function (g) { s[g] = (s[g] || 0) + 1; });
  var KUT = K.kut || {}, SAL = K.salon || {}, HM = K.hm || {}, KH = K.hikaye || {};
  Object.keys(KUT.ok || {}).forEach(function (k) { ekle(KUT.ok[k]); });
  (SAL.oturum || []).forEach(function (o) { ekle(o.t); });
  (HM.gecmis || []).forEach(function (h) { ekle(h.t); });
  Object.keys(KH.puan || {}).forEach(function (k) { ekle(KH.puan[k].t); });
  Object.keys(K.basarim || {}).forEach(function (k) { ekle(K.basarim[k]); });
  (K.hmgs || []).forEach(function (h) { ekle(h.t); });
  return s;
};
EK.seri = function () {
  var s = EK.gunler(), t = new Date(); t.setHours(12, 0, 0, 0); var n = 0, bugun = !!s[gunAnahtar(t.getTime())];
  if (!bugun) t = new Date(t.getTime() - GUN);
  while (s[gunAnahtar(t.getTime())]) { n++; t = new Date(t.getTime() - GUN); }
  return { n: n, bugun: bugun };
};

/* ---------------- 2.3 ayarların uygulanması ---------------- */
var uygula = function () {
  var a = ek.ayar, koyu = a.tema === 'koyu' || (a.tema === 'sistem' && mq('(prefers-color-scheme: dark)'));
  D.body.classList.toggle('ek-koyu', koyu);
  var az = a.hareket === 'az' || (a.hareket === 'sistem' && RM0);
  D.body.classList.toggle('ek-az', az); G.RM = az;
  D.body.classList.toggle('ek-gy', !a.gecis);
  D.documentElement.style.setProperty('--ek-zoom', String((a.zoom || 100) / 100));
  var mt = $('meta[name="theme-color"]'); if (!mt) { mt = D.createElement('meta'); mt.name = 'theme-color'; D.head.appendChild(mt); } mt.content = koyu ? '#1C171A' : '#FFFDF8';
};
EK.uygula = uygula;
if (W.matchMedia) try { W.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', uygula); } catch (e) { }
/* mübaşir sesinin hızı: konuşma motoru çağrılarını ayara göre ayarla */
if ('speechSynthesis' in W) { try { var asilKonus = W.speechSynthesis.speak.bind(W.speechSynthesis); W.speechSynthesis.speak = function (u) { try { if (u && u.rate === 1) u.rate = ek.ayar.hiz || 1; } catch (e) { } return asilKonus(u); }; } catch (e) { } }
uygula();

/* ---------------- simgeler ---------------- */
var SV = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
var IC = {
  ara: SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2"/>'),
  can: SV('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  yildiz: SV('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
  ayar: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  hol: SV('<path d="M3 10l9-6 9 6M5 10v10h14V10M10 20v-6h4v6"/>'),
  kitap: SV('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>'),
  rapor: SV('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  alev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-3.9 2.3-5 .2 1.6.9 2.6 1.9 3C11 8 11.5 4.6 12 2z" fill="#F08A24"/><path d="M12 12c.6 1.8 2.5 2.4 2.5 4.6a2.5 2.5 0 0 1-5 0c0-1.3.7-2 1.3-2.6.1.8.5 1.2 1 1.4-.1-1.4 0-2.4.2-3.4z" fill="#FFD25A"/></svg>'
};
EK.IC = IC;

/* ---------------- 4.2 üst çubuk ---------------- */
var tbDugme = function (id, cls, ic, et, aria) { var b = D.createElement('button'); b.type = 'button'; b.id = id; b.className = 'lx-tb ' + cls; b.setAttribute('aria-label', aria); b.innerHTML = ic + (et ? '<span>' + et + '</span>' : ''); return b; };
var ust = $('.lx-top-r'), rolB = $('#lx-rol');
var araB = tbDugme('ek-ara-b', 'ek-ara-b', IC.ara, 'Ara', 'Genel arama (Ctrl+K)'); araB.insertAdjacentHTML('beforeend', '<kbd>Ctrl K</kbd>');
var xp = D.createElement('div'); xp.className = 'ek-xp'; xp.title = 'Unvan ilerlemesi'; xp.innerHTML = '<div class="ek-xp-u"><b></b><span></span></div><div class="ek-xp-c" role="progressbar" aria-label="Sonraki unvana ilerleme" aria-valuemin="0" aria-valuemax="100"><i></i></div>';
var seriB = D.createElement('button'); seriB.type = 'button'; seriB.className = 'ek-seri'; seriB.innerHTML = IC.alev + '<b>0</b>';
var kayB = tbDugme('ek-kay-b', 'ek-ib ek-kay-b', IC.yildiz, '', 'Kaydettiklerim');
var canB = tbDugme('ek-can-b', 'ek-ib cal0', IC.can, '', 'Bildirimler'); canB.insertAdjacentHTML('beforeend', '<span class="ek-rozet"></span>');
var ayarB = tbDugme('ek-ayar-b', 'ek-ib', IC.ayar, '', 'Ayarlar');
ust.insertBefore(araB, ust.firstChild); ust.insertBefore(xp, araB.nextSibling); ust.insertBefore(seriB, xp.nextSibling);
ust.insertBefore(kayB, rolB); ust.insertBefore(canB, rolB); ust.insertBefore(ayarB, rolB);
var alt = D.createElement('nav'); alt.className = 'ek-alt'; alt.setAttribute('aria-label', 'Hızlı geçiş');
alt.innerHTML = [['hol', 'Hol', IC.hol], ['fak', 'Fakülte', IC.kitap], ['ara', 'Ara', IC.ara], ['kay', 'Kayıtlı', IC.yildiz], ['ayar', 'Ayarlar', IC.ayar]].map(function (x) { return '<button type="button" data-ek-alt="' + x[0] + '">' + x[2] + x[1] + '</button>'; }).join('');
D.body.appendChild(alt);
alt.addEventListener('click', function (e) { var b = e.target.closest('[data-ek-alt]'); if (!b) return; var t = b.getAttribute('data-ek-alt');
  if (t === 'hol') { G.kapat(true); G.simKapat(); G.ekran('lobi'); } else if (t === 'fak') G.kutuphane('katalog'); else if (t === 'ara') EK.ara(); else if (t === 'kay') EK.kayitlar(); else EK.ayarlar(); });

EK.ustGuncelle = function () {
  var p = G.xpHesap(), U = L.UNVAN[K.rol || 'ogrenci'] || L.UNVAN.ogrenci, o = Math.round(p.oran * 100);
  xp.style.setProperty('--ur', L.RENK[p.sira]); $('.ek-xp-c i', xp).style.setProperty('--o', o + '%'); $('.ek-xp-c', xp).setAttribute('aria-valuenow', String(o));
  $('.ek-xp-u b', xp).textContent = p.sonraki ? U[p.sira + 1] : 'En üst basamak';
  $('.ek-xp-u span', xp).textContent = p.sonraki ? G.nf(p.sonraki - p.xp) + ' XP' : G.nf(p.xp) + ' XP';
  var s = EK.seri(); $('b', seriB).textContent = s.n; seriB.classList.toggle('yan', s.bugun && s.n > 0);
  seriB.title = s.n ? s.n + ' günlük seri' + (s.bugun ? ' · bugün çalıştın' : ' · bugün çalışırsan seri sürer') : 'Bugün bir etkinlik yap, seri başlasın';
  seriB.setAttribute('aria-label', seriB.title);
  var n = EK.bildirimSay ? EK.bildirimSay() : 0, rz = $('.ek-rozet', canB), eski = +rz.textContent || 0;
  rz.textContent = n ? (n > 9 ? '9+' : String(n)) : ''; canB.setAttribute('aria-label', 'Bildirimler' + (n ? ' (' + n + ' yeni)' : ''));
  if (n > eski) { canB.classList.remove('cal'); void canB.offsetWidth; canB.classList.add('cal'); }
  kayB.setAttribute('aria-label', 'Kaydettiklerim (' + ek.kayit.length + ')');
};
var asilUst = G.ustCiz;
G.ustCiz = function () { var r = asilUst.apply(this, arguments); try { EK.ustGuncelle(); } catch (e) { setTimeout(function () { throw e; }); } return r; };
seriB.onclick = function () { if (EK.rapor) EK.rapor(); };
araB.onclick = function () { EK.ara(); };
kayB.onclick = function () { EK.kayitlar(); };
canB.onclick = function (e) { e.stopPropagation(); EK.bildirim(canB); };
ayarB.onclick = function () { EK.ayarlar(); };

/* ---------------- 3.2 bildirimler ---------------- */
var tekrarKut = function () { var n = Date.now(), T = (K.kut && K.kut.tekrar) || {}; return Object.keys(T).filter(function (id) { return T[id].t <= n; }).length; };
var tekrarHm = function () { var n = Date.now(), B = (K.hm && K.hm.kutu) || {}; return Object.keys(B).filter(function (id) { return B[id].t <= n; }).length; };
var yeniBasarim = function () { return L.BASARIM.filter(function (b) { return K.basarim[b[0]] && K.basarim[b[0]] > ek.okundu; }); };
var yarimHikaye = function () { var KH = K.hikaye || { izl: {}, puan: {} }; return Object.keys(KH.izl || {}).filter(function (id) { return !(KH.puan || {})[id] && KH.izl[id] >= 2 && G.hikayeKonuBul && G.hikayeKonuBul(id); }).slice(-2); };
var bugunDk = function () { var b = new Date(); b.setHours(0, 0, 0, 0); return ((K.salon && K.salon.oturum) || []).filter(function (o) { return o.t >= b.getTime(); }).reduce(function (s, o) { return s + o.dk; }, 0); };
EK.bildirimSay = function () { return (tekrarKut() ? 1 : 0) + (tekrarHm() ? 1 : 0) + yeniBasarim().length; };
EK.bildirimler = function () {
  var B = [], a = tekrarKut(), h = tekrarHm(), yb = yeniBasarim();
  if (!K.rol) B.push({ i: '?', c: '#7A1F2B', b: 'Rolünü seç', s: 'Giriş holünde öğrenci, stajyer ya da aday olarak başla.', git: function () { G.simKapat(); G.ekran('lobi'); } });
  if (a) B.push({ yeni: 1, i: '↻', c: '#2F5A46', b: a + ' konu tekrar bekliyor', s: 'Aralıklı tekrar: hatırlıyorsan aralık uzar.', git: function () { G.kutuphane('tekrar'); } });
  if (h) B.push({ yeni: 1, i: '✎', c: '#3E3A7A', b: h + ' HMGS sorusu yanlış defterinde', s: 'Bugün tekrar sırası gelen sorular.', git: function () { G.hmgs('defter'); } });
  yb.forEach(function (b) { B.push({ yeni: 1, i: b[3].slice(0, 3), c: '#C99A2E', b: 'Başarım: ' + b[1], s: b[2], z: K.basarim[b[0]], git: function () { G.kariyer(); } }); });
  yarimHikaye().forEach(function (id) { var r = G.hikayeKonuBul(id); B.push({ i: '▶', c: r.d.renk || '#2F5A46', b: 'Yarım kalan ders: ' + r.k.ad, s: r.d.ad + ' · ' + (K.hikaye.izl[id]) + '. sahnede kaldın', git: function () { G.hikaye(id, Math.max(0, K.hikaye.izl[id] - 1)); } }); });
  if (K.salon && (K.salon.oturum || []).length) { var dk = bugunDk(), hd = K.salon.hedef || 60; B.push({ i: dk >= hd ? '✓' : '⏱', c: '#5A4632', b: 'Günlük hedef: ' + dk + ' / ' + hd + ' dk', s: dk >= hd ? 'Bugünün hedefi tamam.' : 'Çalışma salonunda ' + (hd - dk) + ' dakika kaldı.', git: function () { G.kutuphane('salon'); } }); }
  return B;
};
var acik = null;
var acilirKapat = function () { if (acik) { acik.remove(); acik = null; D.removeEventListener('click', disTik, true); } };
var disTik = function (e) { if (acik && !acik.contains(e.target) && !canB.contains(e.target)) acilirKapat(); };
EK.bildirim = function (b) {
  if (acik) { acilirKapat(); return; }
  var L2 = EK.bildirimler(), r = (b || canB).getBoundingClientRect(), z = parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--ek-zoom')) || 1;
  acik = D.createElement('div'); acik.className = 'ek-acilir'; acik.setAttribute('role', 'dialog'); acik.setAttribute('aria-label', 'Bildirimler');
  acik.innerHTML = '<h3>Bildirimler <small>' + L2.filter(function (x) { return x.yeni; }).length + ' yeni</small></h3>' + (L2.length ? '<ul class="ek-bl">' + L2.map(function (x, i) { return '<li class="' + (x.yeni ? 'yeni' : '') + '" style="--c:' + x.c + '"><button type="button" data-i="' + i + '"><i>' + X(x.i) + '</i><span><b>' + X(x.b) + '</b><small>' + X(x.s) + '</small></span><em>' + (x.z ? new Date(x.z).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '') + '</em></button></li>'; }).join('') + '</ul>' : '<p class="ek-bos">Her şey yolunda; bekleyen bir şey yok.</p>');
  D.body.appendChild(acik);
  var w = acik.offsetWidth; acik.style.top = Math.round(r.bottom / z + 8) + 'px'; acik.style.left = Math.max(10, Math.min(W.innerWidth / z - w - 10, r.right / z - w)) + 'px';
  $$('[data-i]', acik).forEach(function (x) { x.onclick = function () { var it = L2[+x.getAttribute('data-i')]; acilirKapat(); it.git(); }; });
  setTimeout(function () { D.addEventListener('click', disTik, true); var f = $('button', acik); if (f) f.focus({ preventScroll: true }); }, 0);
  ek.okundu = Date.now(); ekKaydet(); EK.ustGuncelle();
};

/* ---------------- 3.3 kaydettiklerim ---------------- */
var TUR = { konu: ['Konular', '#2F5A46', 'K'], ders: ['Dersler', '#7A1F2B', 'D'], dosya: ['Dosyalar', '#B23A3A', '§'], madde: ['Maddeler', '#5A3E1E', 'M'], moot: ['Moot vakaları', '#6A4FA8', 'MC'] };
var kayitVar = function (t, id) { return ek.kayit.some(function (x) { return x.t === t && x.id === id; }); };
EK.kayitVar = kayitVar;
EK.kayitDegis = function (o) {
  var i = -1; ek.kayit.forEach(function (x, j) { if (x.t === o.t && x.id === o.id) i = j; });
  if (i >= 0) ek.kayit.splice(i, 1); else ek.kayit.unshift({ t: o.t, id: o.id, ad: o.ad, alt: o.alt || '', z: Date.now() });
  ekKaydet(); EK.ustGuncelle(); return i < 0;
};
var dersBul = function (id) { return (L.DERS2 || []).filter(function (d) { return d.id === id; })[0]; };
EK.kayitGit = function (x) {
  G.kapat(true);
  if (x.t === 'konu') G.dersGit(x.id.split('-')[0], x.id, 'konu');
  else if (x.t === 'ders') G.dersGit(x.id);
  else if (x.t === 'dosya') { G.simKapat(); G.dosyaAc(x.id); }
  else if (x.t === 'madde') G.maddeKart(x.id);
  else if (x.t === 'moot') G.moot(x.id);
};
var yildiz = function (o) {
  var b = D.createElement('button'); b.type = 'button'; b.className = 'ek-yildiz'; b.setAttribute('data-ek-yildiz', '');
  var yaz = function () { var v = kayitVar(o.t, o.id); b.setAttribute('aria-pressed', String(v)); b.textContent = v ? '★' : '☆'; b.title = v ? 'Kaydettiklerimden çıkar' : 'Kaydettiklerime ekle'; b.setAttribute('aria-label', b.title + ': ' + o.ad); };
  b.onclick = function (e) { e.stopPropagation(); var v = EK.kayitDegis(o); yaz(); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); G.toast(v ? 'Kaydettiklerine eklendi: ' + o.ad : 'Kaydettiklerinden çıkarıldı.'); };
  yaz(); return b;
};
EK.yildiz = yildiz;
EK.gozlem(function (R) {
  /* konu sayfası */
  $$('.lx-konu > h3:not([data-ek])', R).forEach(function (h) { h.setAttribute('data-ek', ''); var c = $('.lx-toc [aria-current="true"][data-kn]', h.closest('.lx-ds-ic') || R); if (!c) return; var id = c.getAttribute('data-kn'), d = dersBul(id.split('-')[0]); h.appendChild(yildiz({ t: 'konu', id: id, ad: h.firstChild ? h.firstChild.textContent : h.textContent, alt: d ? d.ad : '' })); });
  /* ders sayfası */
  $$('.lx-ds-b h2:not([data-ek])', R).forEach(function (h) { h.setAttribute('data-ek', ''); var d = (L.DERS2 || []).filter(function (x) { return x.ad === h.textContent; })[0]; if (d) h.appendChild(yildiz({ t: 'ders', id: d.id, ad: d.ad, alt: d.konuSay + ' konu' })); });
  /* pencereler: kaynak kartı (madde) ve dosya */
  $$('.lx-mk:not([data-ek])', R).forEach(function (m) {
    var h = $('h2#lx-mt', m); if (!h) return; m.setAttribute('data-ek', '');
    if ($('.lx-kaynak', m)) h.appendChild(yildiz({ t: 'madde', id: h.textContent, ad: h.textContent, alt: 'kaynak kartı' }));
    else if ($('.lx-dos', m)) { var es = ($('.k', m) || {}).textContent || '', d = L.DOSYA.filter(function (x) { return x.baslik === h.textContent && es.indexOf(x.esas) === 0; })[0]; if (d) h.appendChild(yildiz({ t: 'dosya', id: d.id, ad: d.baslik, alt: d.esas + ' · ' + d.mahkeme })); }
  });
});
EK.kayitlar = function () {
  var gr = {}; ek.kayit.forEach(function (x) { (gr[x.t] = gr[x.t] || []).push(x); });
  var md = G.modal('<span class="k">kaydettiklerim</span><h2 id="lx-mt">Yıldızladıkların</h2>' + (ek.kayit.length ? '<div class="ek-kay-g">' + Object.keys(TUR).filter(function (t) { return gr[t]; }).map(function (t) {
    return '<section><h3>' + TUR[t][0] + ' <small>' + gr[t].length + '</small></h3><ul class="ek-kay-l">' + gr[t].map(function (x) { return '<li><button type="button" data-ac="' + X(x.t + '|' + x.id) + '"><b>' + X(x.ad) + '</b><small>' + X(x.alt) + ' · ' + new Date(x.z).toLocaleDateString('tr-TR') + '</small></button><button type="button" class="sil" data-sil="' + X(x.t + '|' + x.id) + '" aria-label="' + X(x.ad) + ' kaydını sil">×</button></li>'; }).join('') + '</ul></section>';
  }).join('') + '</div>' : '<p class="ek-bos">Henüz bir şey kaydetmedin. Konu ve ders başlıklarında, dosya pencerelerinde ve madde kaynak kartlarında ☆ düğmesine dokun.</p>'), 'genis');
  var bul = function (v) { var p = v.split('|'); return ek.kayit.filter(function (x) { return x.t === p[0] && x.id === p.slice(1).join('|'); })[0]; };
  md.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ac]'); if (a) { EK.kayitGit(bul(a.getAttribute('data-ac'))); return; }
    var s = e.target.closest('[data-sil]'); if (s) { var x = bul(s.getAttribute('data-sil')); EK.kayitDegis(x); EK.kayitlar(); }
  });
};

/* ---------------- 2.2 genel arama ---------------- */
var norm = function (s) { return String(s || '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' }[c]; }).replace(/\s+/g, ' '); };
EK.norm = norm;
var GRUP = [['panel', 'Paneller ve araçlar'], ['ders', 'Dersler'], ['konu', 'Konular'], ['madde', 'Maddeler'], ['kavram', 'Kavramlar'], ['dosya', 'Dosyalar'], ['olay', 'Görev-yetki olayları'], ['moot', 'Moot court vakaları'], ['sure', 'Süre senaryoları'], ['kisa', 'Ders salonu']];
var INDEKS = null, INDEKS_IMZA = '';
var indeksKur = function () {
  var I = [], ekle = function (t, ad, alt, ek2, git, c, i, anahtar) { I.push({ t: t, ad: ad, alt: alt || '', n: norm(ad), m: norm(ad + ' ' + (alt || '') + ' ' + (ek2 || '')), git: git, c: c, i: i, a: anahtar || (t + ':' + ad) }); };
  var holGit = function (f) { return function () { G.kapat(true); f(); }; };
  ekle('panel', 'Giriş holü', 'Rehber, rol seçimi ve kapılar', 'lobi ana sayfa', holGit(function () { G.simKapat(); G.ekran('lobi'); }), '#7A1F2B', 'G');
  L.KAT.forEach(function (k) { ekle('panel', k.no + '. kat · ' + k.ad, k.alt, 'kat asansör ' + k.mentor, holGit(function () { G.simKapat(); G.asansor(k.id); }), k.renk, String(k.no), 'kat:' + k.id); });
  [['katalog', 'Hukuk Fakültesi · ders kütüphanesi', 'Bütün dersler, konular ve animasyonlu dersler', 'fakulte kutuphane hikaye animasyon'], ['salon', 'Çalışma salonu', 'Odak sayacı, günlük hedef, seri', 'pomodoro zamanlayici'], ['tekrar', 'Tekrar zamanı', 'Aralıklı tekrar listesi', 'tekrar']].forEach(function (x) { ekle('panel', x[1], x[2], x[3], holGit(function () { G.kutuphane(x[0]); }), '#2F5A46', 'F', 'kut:' + x[0]); });
  [['genel', 'HMGS Merkezi', 'Genel bakış'], ['ogren', 'HMGS · Öğrenerek çöz', 'Açıklamalı sorular'], ['test', 'HMGS · Konu / karma test', 'Filtreli test'], ['sinav', 'HMGS · Sınav simülatörü', 'Tam ve kısa prova'], ['defter', 'HMGS · Yanlış defteri', 'Aralıklı tekrar'], ['plan', 'HMGS · Çalışma planı', 'Plan'], ['kaynak', 'HMGS · Kaynak ve kapsam', 'Kapsam matrisi']].forEach(function (x) { ekle('panel', x[1], x[2], 'hmgs sinav', holGit(function () { G.hmgs(x[0]); }), '#3E3A7A', 'H', 'hm:' + x[0]); });
  [['Usul masası', 'Süre hesaplayıcı, görev-yetki, kanun yolu, dilekçe örnekleri', 'usul sure hesaplayici gorev yetki mahkeme kanun yolu istinaf temyiz dilekce stajyer', function () { if (G.usul) G.usul('sure'); }, '#3E5C88', 'U'], ['Süre hesaplama', 'Son günü takvimde bul', 'sure takvim tebligat adli tatil', function () { G.sureOyunu(); }, '#5A4632', 'S'], ['Adliye şehri', 'Görev ve yetki', 'gorev yetki mahkeme', function () { G.gorevHaritasi(); }, '#2E5E4A', 'A'],
    ['Dilekçe atölyesi', 'Olaydan dilekçeye', 'dilekce', function () { G.atolye(); }, '#5A3E1E', 'Dİ'], ['Kavram ve ilke ağı', 'Kavramlar arasındaki bağlar', 'ag ilke', function () { G.kavramAg(); }, '#6A4FA8', 'Ağ'], ['Moot court', 'Kurgusal duruşma', 'moot durusma yarisma', function () { G.moot(); }, '#7A1F2B', 'MC'],
    ['Fakülteden cübbeye', 'Hikâye kampanyası haritası', 'kampanya yolculuk harita', function () { G.yolculuk(); }, '#7A1F2B', 'Y'], ['Ders salonu', 'Kısa tahta dersleri', 'ders salonu', function () { G.simKapat(); G.ekran('ders'); }, '#2F5A46', 'DS'],
    ['Kariyer ve başarımlar', 'Unvan basamakları, başarım vitrini', 'kariyer unvan xp basarim', function () { G.kariyer(); }, '#C99A2E', 'K'], ['İlerleme raporu', 'Bütün modüllerin istatistiği, karne', 'rapor istatistik karne ilerleme', function () { EK.rapor(); }, '#2F6BFF', 'R'],
    ['Kaydettiklerim', 'Yıldızladığın konular, dosyalar, maddeler', 'favori yildiz kayit', function () { EK.kayitlar(); }, '#C99A2E', '★'], ['Ayarlar', 'Tema, hareket, yazı boyutu, ses, yedek', 'ayar tema karanlik koyu', function () { EK.ayarlar(); }, '#56484C', '⚙']].forEach(function (x) { ekle('panel', x[0], x[1], x[2], holGit(x[3]), x[4], x[5]); });
  var MAD = {};
  (L.DERS2 || []).forEach(function (d) {
    ekle('ders', d.ad, d.konuSay + ' konu · ' + (d.kanun || []).join(' · '), d.ozet, holGit(function () { G.dersGit(d.id); }), d.renk, 'D', 'ders:' + d.id);
    d.kitap.forEach(function (b) { b.k.forEach(function (k) {
      ekle('konu', k.ad, d.ad + ' · ' + b.b, (k.kv || []).map(function (v) { return v[0]; }).join(' ') + ' ' + (k.m || []).map(function (m) { return m[0]; }).join(' '), holGit(function () { G.dersGit(d.id, k.id, 'konu'); }), d.renk, 'K', 'konu:' + k.id);
      (k.kv || []).forEach(function (v) { ekle('kavram', v[0], d.ad + ' · ' + k.ad, v[1], holGit(function () { G.dersGit(d.id, k.id, 'konu'); }), d.renk, 'Kv', 'kv:' + d.id + ':' + v[0]); });
      (k.m || []).forEach(function (m) { var a = String(m[0]).trim(); if (!MAD[a] && L.atifCoz && L.atifCoz(a)) MAD[a] = [m[1], d.ad + ' · ' + k.ad]; });
    }); });
  });
  Object.keys(MAD).forEach(function (a) { ekle('madde', a, MAD[a][1], MAD[a][0], holGit(function () { G.maddeKart(a); }), '#5A3E1E', '§', 'madde:' + a); });
  L.DOSYA.forEach(function (d) { var k = L.KAT.filter(function (x) { return x.id === d.kat; })[0]; ekle('dosya', d.baslik, d.esas + ' · ' + d.mahkeme, d.ozet + ' ' + d.sevk + ' ' + d.dal, holGit(function () { G.simKapat(); G.dosyaAc(d.id); }), k ? k.renk : '#7A1F2B', 'Dş', 'dosya:' + d.id); });
  L.GOREV.forEach(function (g, i) { ekle('olay', g.olay, 'Adliye şehri · olay ' + (i + 1) + (g.madde ? ' · ' + g.madde : ''), g.t, holGit(function () { G.gorevHaritasi(g.id); }), '#2E5E4A', String(i + 1), 'gorev:' + g.id); });
  if (G.mootVakalar) G.mootVakalar().forEach(function (v) { ekle('moot', v.ad, v.mahkeme + ' · ' + v.taraf, v.olay, holGit(function () { G.moot(v.id); }), v.renk || '#6A4FA8', 'MC', 'moot:' + v.id); });
  L.SURE.forEach(function (s) { ekle('sure', s.ad, s.madde, s.olay, holGit(function () { G.sureOyunu(s.id); }), '#5A4632', 'S', 'sure:' + s.id); });
  (L.DERS || []).forEach(function (dr) { ekle('kisa', dr.ad, dr.alan + ' · ' + dr.hoca.ad, '', holGit(function () { G.dersAc(dr.id); }), '#2F5A46', 'DS', 'kisa:' + dr.id); });
  return I;
};
var imza = function () { return (L.DERS2 || []).reduce(function (s, d) { return s + d.konuSay; }, 0) + ':' + L.DOSYA.length; };
var vurgu = function (t, q) { var s = X(t); if (!q) return s; var nt = norm(t), ws = q.split(' ').filter(function (w) { return w.length > 1; }); var isaret = []; ws.forEach(function (w) { var i = nt.indexOf(w); if (i >= 0) isaret.push([i, i + w.length]); });
  if (!isaret.length) return s; isaret.sort(function (a, b) { return a[0] - b[0]; }); var o = '', p = 0; isaret.forEach(function (r) { if (r[0] < p) return; o += X(t.slice(p, r[0])) + '<mark>' + X(t.slice(r[0], r[1])) + '</mark>'; p = r[1]; }); return o + X(t.slice(p)); };
var araAcik = null;
EK.araAra = function (q, filtre) {
  if (!INDEKS || INDEKS_IMZA !== imza()) { INDEKS = indeksKur(); INDEKS_IMZA = imza(); }
  q = norm(q).trim(); var ws = q.split(' ').filter(Boolean), sonuc = {};
  if (!ws.length) return null;
  INDEKS.forEach(function (it) {
    if (filtre && it.t !== filtre) return;
    for (var i = 0; i < ws.length; i++) if (it.m.indexOf(ws[i]) < 0) return;
    var p = it.n === q ? 5 : it.n.indexOf(q) === 0 ? 4 : it.n.indexOf(q) >= 0 ? 3 : ws.every(function (w) { return it.n.indexOf(w) >= 0; }) ? 2 : 1;
    (sonuc[it.t] = sonuc[it.t] || []).push({ it: it, p: p });
  });
  Object.keys(sonuc).forEach(function (t) { sonuc[t].sort(function (a, b) { return b.p - a.p || a.it.ad.length - b.it.ad.length; }); });
  return sonuc;
};
EK.ara = function (ilk) {
  if (araAcik) { $('input', araAcik).focus(); return; }
  G.paketHepsi(function () {
    if (araAcik) return;
    var o = D.createElement('div'); o.className = 'ek-ara-o'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Genel arama');
    o.innerHTML = '<div class="ek-ara-k"><div class="ek-ara-g">' + IC.ara + '<input type="search" placeholder="Konu, madde (TMK 166), kavram, dosya, olay, araç…" aria-label="Ara" aria-controls="ek-ara-l" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>' +
      '<div class="ek-ara-f" role="group" aria-label="Sonuç türü"><button type="button" data-f="" aria-pressed="true">Hepsi</button>' + GRUP.map(function (g) { return '<button type="button" data-f="' + g[0] + '" aria-pressed="false">' + g[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ek-ara-l" id="ek-ara-l" role="listbox" aria-label="Sonuçlar"></div><div class="ek-ara-a"><span><kbd>↑</kbd> <kbd>↓</kbd> gez</span><span><kbd>Enter</kbd> aç</span><span><kbd>Ctrl K</kbd> ya da <kbd>/</kbd> her yerden aç</span></div></div>';
    D.body.appendChild(o); araAcik = o;
    var inp = $('input', o), lis = $('.ek-ara-l', o), filtre = '', sec = 0, duz = [], onceki = D.activeElement;
    var kapat = function () { if (!araAcik) return; o.remove(); araAcik = null; try { if (onceki) onceki.focus({ preventScroll: true }); } catch (e) { } };
    EK.araKapat = kapat;
    var ac = function (it) { ek.son = [it.a].concat(ek.son.filter(function (a) { return a !== it.a; })).slice(0, 6); ekKaydet(); kapat(); it.git(); };
    var ciz = function () {
      var q = inp.value, r = EK.araAra(q, filtre); duz = [];
      var h = '';
      if (!r) {
        var son = ek.son.map(function (a) { return INDEKS.filter(function (x) { return x.a === a; })[0]; }).filter(Boolean);
        var pan = INDEKS.filter(function (x) { return x.t === 'panel' && (!filtre || filtre === 'panel'); });
        if (filtre && filtre !== 'panel') pan = INDEKS.filter(function (x) { return x.t === filtre; }).slice(0, 40);
        if (son.length && !filtre) { h += '<h4>Son açtıkların</h4><ul>' + son.map(function (it) { duz.push(it); return satir(it, '', duz.length - 1); }).join('') + '</ul>'; }
        h += '<h4>' + (filtre && filtre !== 'panel' ? GRUP.filter(function (g) { return g[0] === filtre; })[0][1] : 'Paneller ve araçlar') + '</h4><ul>' + pan.map(function (it) { duz.push(it); return satir(it, '', duz.length - 1); }).join('') + '</ul>';
      } else {
        var top = 0;
        var sirali = GRUP.slice().sort(function (a, b) { var pa = r[a[0]] ? r[a[0]][0].p : 0, pb = r[b[0]] ? r[b[0]][0].p : 0; return (pb >= 4 ? pb : 0) - (pa >= 4 ? pa : 0) || GRUP.indexOf(a) - GRUP.indexOf(b); });
        sirali.forEach(function (g) { var L2 = r[g[0]]; if (!L2 || !L2.length) return; top += L2.length; var lim = filtre ? 60 : 6;
          h += '<h4>' + g[1] + ' · ' + L2.length + '</h4><ul>' + L2.slice(0, lim).map(function (x) { duz.push(x.it); return satir(x.it, norm(q).trim(), duz.length - 1); }).join('') + '</ul>'; });
        if (!top) h = '<p class="ek-bos">"' + X(q) + '" için sonuç yok. Daha kısa bir kelime dene ya da madde numarasını "TMK 166" gibi yaz.</p>';
      }
      lis.innerHTML = h; sec = Math.min(sec, Math.max(0, duz.length - 1)); isaretle();
    };
    var satir = function (it, q, i) { return '<li><button type="button" role="option" id="ek-ar-' + i + '" data-i="' + i + '" style="--c:' + it.c + '"><i>' + X(it.i) + '</i><span><b>' + vurgu(it.ad, q) + '</b><small>' + vurgu(it.alt, q) + '</small></span><em>' + X((GRUP.filter(function (g) { return g[0] === it.t; })[0] || ['', ''])[1].split(' ')[0]) + '</em></button></li>'; };
    var isaretle = function () { $$('[data-i]', lis).forEach(function (b) { var on = +b.getAttribute('data-i') === sec; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); if (on) { inp.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } }); };
    inp.addEventListener('input', function () { sec = 0; ciz(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sec = Math.min(duz.length - 1, sec + 1); isaretle(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sec = Math.max(0, sec - 1); isaretle(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (duz[sec]) ac(duz[sec]); }
    });
    lis.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) ac(duz[+b.getAttribute('data-i')]); });
    lis.addEventListener('mousemove', function (e) { var b = e.target.closest('[data-i]'); if (b && +b.getAttribute('data-i') !== sec) { sec = +b.getAttribute('data-i'); isaretle(); } });
    $$('[data-f]', o).forEach(function (b) { b.onclick = function () { filtre = b.getAttribute('data-f'); $$('[data-f]', o).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); sec = 0; ciz(); inp.focus(); }; });
    o.addEventListener('mousedown', function (e) { if (e.target === o) kapat(); });
    if (ilk) inp.value = ilk;
    ciz(); inp.focus();
  });
};

/* ---------------- 2.3 ayarlar paneli ---------------- */
var dugmeGrup = function (ad, secenek, deger) { return '<div class="ek-sg" role="group" aria-label="' + X(ad) + '" data-ay="' + ad + '">' + secenek.map(function (s) { return '<button type="button" data-v="' + s[0] + '" aria-pressed="' + (String(deger) === String(s[0])) + '">' + X(s[1]) + '</button>'; }).join('') + '</div>'; };
var anahtar = function (ad, deger) { return '<button type="button" class="ek-sw" role="switch" data-sw="' + ad + '" aria-checked="' + !!deger + '" aria-label="' + ad + '"></button>'; };
EK.yedekVeri = function () { var o = { uygulama: 'Acadex LexLab', surum: 1, tarih: new Date().toISOString(), veri: {} }; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('acadex.lex.') === 0) o.veri[k] = localStorage.getItem(k); } return o; };
EK.yedekYukle = function (o) {
  if (!o || o.uygulama !== 'Acadex LexLab' || !o.veri || typeof o.veri !== 'object') throw new Error('Bu dosya bir LexLab yedeği değil.');
  var ks = Object.keys(o.veri).filter(function (k) { return k.indexOf('acadex.lex.') === 0 && typeof o.veri[k] === 'string'; });
  ks.forEach(function (k) { JSON.parse(o.veri[k]); });
  EK.sifirla(true); ks.forEach(function (k) { localStorage.setItem(k, o.veri[k]); }); return ks.length;
};
EK.sifirla = function (sessiz) { var s = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('acadex.lex.') === 0) s.push(k); } s.forEach(function (k) { localStorage.removeItem(k); }); if (!sessiz) location.reload(); return s.length; };
EK.ayarlar = function () {
  var a = ek.ayar, ses = !!G.ses;
  var md = G.modal('<span class="k">ayarlar</span><h2 id="lx-mt">LexLab ayarları</h2><div class="ek-ay">' +
    '<section><h3>Görünüm</h3><div class="ek-ay-s"><span><b>Tema</b><small>Koyu tema gece çalışması için; sahneler hafifçe loşlaşır.</small></span>' + dugmeGrup('tema', [['acik', 'Açık'], ['koyu', 'Koyu'], ['sistem', 'Sistem']], a.tema) +
    '<span><b>Yazı ve arayüz boyutu</b><small id="ek-zoom-d">%' + a.zoom + '</small></span><input type="range" min="85" max="130" step="5" value="' + a.zoom + '" data-zoom aria-label="Arayüz boyutu"></div></section>' +
    '<section><h3>Hareket ve animasyon</h3><div class="ek-ay-s"><span><b>Hareket</b><small>Azaltılmış: animasyonlar ve geçişler kapanır, metinler hemen görünür.</small></span>' + dugmeGrup('hareket', [['normal', 'Normal'], ['az', 'Azaltılmış'], ['sistem', 'Sistem']], a.hareket) +
    '<span><b>Panel geçişleri</b><small>Pencere ve simülasyon açılışında perde, kartların sırayla gelişi.</small></span>' + anahtar('gecis', a.gecis) +
    '<span><b>Terfi ve başarım töreni</b><small>Unvan atlayınca ve başarım alınca tam ekran tören.</small></span>' + anahtar('toren', a.toren) + '</div></section>' +
    '<section><h3>Ses</h3><div class="ek-ay-s"><span><b>Mübaşir çağrıları</b><small>Katlarda çağrıları tarayıcının Türkçe sesiyle okur.</small></span>' + anahtar('ses', ses) +
    '<span><b>Konuşma hızı</b><small id="ek-hiz-d">' + (a.hiz || 1).toFixed(1) + '×</small></span><input type="range" min="0.7" max="1.5" step="0.1" value="' + (a.hiz || 1) + '" data-hiz aria-label="Konuşma hızı"></div></section>' +
    '<section><h3>Veri</h3><p class="lx-not">İlerlemen yalnız bu tarayıcıda saklanır. Yedeği indirip başka bir cihazda geri yükleyebilirsin.</p><div class="lx-row"><button type="button" class="lx-btn" data-yedek>Yedeği indir (.json)</button><button type="button" class="lx-btn" data-yukle>Yedekten geri yükle</button><button type="button" class="lx-btn tehlike" data-sifirla>İlerlemeyi sıfırla</button></div><input type="file" accept="application/json,.json" data-dosya hidden></section>' +
    '</div>', 'genis');
  $$('[data-ay]', md).forEach(function (g) { g.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; a[g.getAttribute('data-ay')] = b.getAttribute('data-v'); $$('[data-v]', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); ekKaydet(); uygula(); }); });
  $$('[data-sw]', md).forEach(function (s) { s.onclick = function () { var k = s.getAttribute('data-sw'), v = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', String(v));
    if (k === 'ses') { if (!!G.ses !== v) { var sb = $('#lx-ses'); if (sb) sb.click(); } } else { a[k] = v; ekKaydet(); uygula(); } }; });
  var z = $('[data-zoom]', md); z.oninput = function () { a.zoom = +z.value; $('#ek-zoom-d', md).textContent = '%' + a.zoom; uygula(); }; z.onchange = ekKaydet;
  var hz = $('[data-hiz]', md); hz.oninput = function () { a.hiz = +hz.value; $('#ek-hiz-d', md).textContent = a.hiz.toFixed(1) + '×'; }; hz.onchange = function () { ekKaydet(); if (G.ses && 'speechSynthesis' in W) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance('Duruşma salonuna buyurun.'); u.lang = 'tr-TR'; u.rate = 1; speechSynthesis.speak(u); } catch (e) { } } };
  $('[data-yedek]', md).onclick = function () { var o = EK.yedekVeri(), bl = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(bl), l = D.createElement('a'); l.href = u; l.download = 'lexlab-yedek-' + gunAnahtar(Date.now()) + '.json'; D.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); G.toast(Object.keys(o.veri).length + ' kayıt yedeklendi.'); };
  var fi = $('[data-dosya]', md); $('[data-yukle]', md).onclick = function () { fi.click(); };
  fi.onchange = function () { var f = fi.files && fi.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var o = JSON.parse(r.result); var n = Object.keys((o && o.veri) || {}).length;
    onay('Yedekten geri yükle', 'Bu cihazdaki LexLab ilerlemesi silinip yedekteki ' + n + ' kayıt yüklenecek (' + X(o.tarih ? new Date(o.tarih).toLocaleString('tr-TR') : 'tarih yok') + ').', 'Geri yükle', function () { try { EK.yedekYukle(o); location.reload(); } catch (e) { G.toast(e.message); } }); } catch (e) { G.toast('Dosya okunamadı: geçerli bir LexLab yedeği değil.'); } }; r.readAsText(f); };
  $('[data-sifirla]', md).onclick = function () { onay('İlerlemeyi sıfırla', 'Rol, XP, dosya puanları, okunan konular, notlar, HMGS geçmişi ve ayarlar dahil bütün LexLab kayıtları bu tarayıcıdan silinecek. Bu işlem geri alınamaz; önce yedek indirmeni öneririm.', 'Hepsini sil', function () { EK.sifirla(); }); };
};
var onay = function (baslik, metin, evet, fn) {
  var md = G.modal('<span class="k">onay</span><h2 id="lx-mt">' + X(baslik) + '</h2><p>' + metin + '</p><div class="lx-row"><button type="button" class="lx-btn pri" data-e>' + X(evet) + '</button><button type="button" class="lx-btn" data-h>Vazgeç</button></div>');
  $('[data-e]', md).onclick = function () { G.kapat(true); fn(); }; $('[data-h]', md).onclick = function () { EK.ayarlar(); };
};

/* ---------------- 3.1 hikâye dersi düzeltmeleri ---------------- */
EK.gozlem(function (R) {
  $$('.lx-hy-kart .arka:not([data-ek])', R).forEach(function (a) { a.setAttribute('data-ek', ''); var b = $('.on b', a.parentNode); if (b) a.insertAdjacentHTML('afterbegin', '<b class="ek-kb">' + X(b.textContent) + '</b>'); });
});
var MEKAN_DERS = { medeni: 'ev', miras: 'ev', esya: 'ev', borclar: 'ofis', borclarozel: 'ofis', ticaret: 'ofis', sigorta: 'ofis', fikri: 'ofis', rekabet: 'ofis', tuketici: 'ofis', is: 'ofis', bilisim: 'ofis', tahkim: 'ofis', mohuk: 'ofis', avukatlik: 'adliye', hmk: 'adliye', icra: 'adliye', cmk: 'adliye', idare: 'kamu', iyuk: 'kamu', vergi: 'kamu', vuk: 'kamu', mali: 'kamu', anayasa: 'kamu', aym: 'kamu', kamu: 'kamu', insan: 'kamu', ab: 'kamu', mil: 'kamu', cevre: 'kamu', tip: 'ofis', ceza: 'sokak', cezaozel: 'sokak', kriminoloji: 'sokak' };
EK.mekanDuzelt = function (d, k) {
  if (!k || k.y || !k.o) return k && k.y;
  var o = (k.o[0] || '') + ' ' + d.id;
  /* index.html'deki sıra: ev → ofis → kamu → sokak (suç) → adliye; hiçbiri tutmazsa "sokak". Yalnız bu son durumu düzeltiyoruz. */
  var R = [/kira|ev\b|daire|konut|komşu|bahçe|aile|eş|boşan|çocuk|miras|nişan/i, /işçi|işveren|şirket|fabrika|mağaza|banka|ticari|tacir|ortak|sigorta|iş yeri|işyeri/i, /belediye|idare|bakanlık|memur|valilik|kamulaştırma|ihale|vergi/i, /suç|sanık|şüpheli|gece|hırsız|yağma|yaral|öldür|polis|gözaltı|tutuk/i, /dava|mahkeme|hâkim|icra|takip|ödeme emri/i];
  if (R.some(function (r) { return r.test(o); })) return null;
  k.y = /dernek|vakıf|kooperatif|tüzük|sözleşme|kurul/i.test(o) ? 'ofis' : (MEKAN_DERS[d.id] || 'adliye'); k.yEk = true; return k.y;
};
var asilHikaye = G.hikaye;
G.hikaye = function (konuId, sahneNo) {
  var r = G.hikayeKonuBul && G.hikayeKonuBul(konuId);
  if (!r) { var t = this, a = arguments; return asilHikaye.apply(t, a); }
  EK.mekanDuzelt(r.d, r.k);
  var KH = K.hikaye || { izl: {}, puan: {} }, kal = (KH.izl || {})[konuId] || 0, bitti = !!(KH.puan || {})[konuId];
  var sonuc = asilHikaye.apply(this, arguments);
  if (sahneNo == null && kal >= 3 && !bitti) setTimeout(function () {
    var hy = $('.lx-hy'), top = G.hikayeSahneSay ? G.hikayeSahneSay(konuId) : 0; if (!hy || kal >= top) return;
    hy.style.position = 'relative';
    var b = D.createElement('div'); b.className = 'ek-devam'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>Bu derste ' + kal + '. sahnede kalmıştın.</span><button type="button" data-d>Kaldığın yerden devam</button><button type="button" class="ince" data-x>Baştan</button>';
    hy.appendChild(b);
    $('[data-d]', b).onclick = function () { b.remove(); G.hikaye(konuId, kal - 1); };
    $('[data-x]', b).onclick = function () { b.remove(); };
    setTimeout(function () { if (b.parentNode) b.remove(); }, 12000);
  }, 120);
  return sonuc;
};

/* ---------------- klavye ---------------- */
W.addEventListener('keydown', function (e) {
  var yaz = e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopImmediatePropagation(); if (araAcik) EK.araKapat(); else EK.ara(); return; }
  if (e.key === 'Escape') {
    if (araAcik) { e.preventDefault(); e.stopImmediatePropagation(); EK.araKapat(); return; }
    if (acik) { e.preventDefault(); e.stopImmediatePropagation(); acilirKapat(); canB.focus(); return; }
  }
  if (e.key === '/' && !yaz && !araAcik && !$('.lx-modal')) { e.preventDefault(); EK.ara(); }
}, true);

/* ilk çizim */
EK.ustGuncelle();
gozCalis();
})();
