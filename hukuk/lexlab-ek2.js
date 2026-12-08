/* ===================== LexLab EK 2 (02.12.2026): animasyonlar, hol ve rapor =====================
   · 1.1 Terfi ve başarım töreni (G.basarimBak sarılır)  · 1.2 Holde canlı adliye panosu (split-flap satırlar, saat)
   · 1.3 Panel geçişleri (ekran değişiminde giriş, kartların sırayla gelişi; perde ve pencere animasyonu CSS'te)
   · 1.4 Sonuç animasyonları: damga sayacı, puan sayacı, konfeti, HMGS ders radarı
   · 4.3 Kapı kartları: Öğren / Uygula / Sına grupları, ikon, ilerleme halkası, "devam et" etiketi
   · 2.4 İlerleme raporu: özet, sınıf ilerlemesi, XP kaynakları, HMGS gelişimi, çalışma takvimi, zayıf konular, ders tablosu
   lexlab-ek.js'den sonra yüklenir (EK.gozlem, EK.veri, EK.gunler, EK.seri). */
(function () {
'use strict';
var G = window.LX; if (!G || !G.EK) return;
var L = G.L, K = G.K, D = document, W = window, $ = G.$, $$ = G.$$, X = G.X, EK = G.EK;
var ayar = function () { return EK.veri.ayar; };
var hareketYok = function () { return G.RM || D.body.classList.contains('ek-az'); };
var oran = function (a, b) { return b ? Math.max(0, Math.min(1, a / b)) : 0; };
var yuzde = function (a, b) { return Math.round(oran(a, b) * 100); };

/* ---------------- yardımcılar: konfeti, sayaç ---------------- */
var RENKLER = ['#C99A2E', '#7A1F2B', '#2E7D4F', '#2F6BFF', '#E9B84A', '#B23A3A', '#6A4FA8'];
EK.konfeti = function (x, y, n, yay) {
  if (hareketYok()) return;
  var k = D.createElement('div'); k.className = 'ek-konfeti'; k.setAttribute('aria-hidden', 'true');
  n = n || 60; yay = yay || 1; var h = '';
  for (var i = 0; i < n; i++) {
    var a = (Math.random() * Math.PI) + Math.PI, r = (160 + Math.random() * 260) * yay, dx = Math.cos(a) * r, dy = Math.sin(a) * r * .9;
    h += '<i style="background:' + RENKLER[i % RENKLER.length] + ';--x0:' + x + 'px;--y0:' + y + 'px;--x1:' + Math.round(x + dx) + 'px;--y1:' + Math.round(y + dy + 380 * yay) + 'px;--r:' + Math.round(Math.random() * 900 - 450) + 'deg;--t:' + (1.3 + Math.random() * 1.1).toFixed(2) + 's;--g:' + (Math.random() * .15).toFixed(2) + 's;' + (i % 3 ? '' : 'border-radius:50%;width:8px;height:8px;') + '"></i>';
  }
  k.innerHTML = h; D.body.appendChild(k); setTimeout(function () { k.remove(); }, 3000);
};
EK.say = function (el, hedef, ms, bicim) {
  if (!el) return; bicim = bicim || function (v) { return String(Math.round(v)); };
  if (hareketYok()) { el.textContent = bicim(hedef); return; }
  var t0 = performance.now(); ms = ms || 900;
  var adim = function (t) { var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = bicim(hedef * e); if (p < 1 && el.isConnected) requestAnimationFrame(adim); };
  el.textContent = bicim(0); requestAnimationFrame(adim);
};

/* ---------------- 1.1 terfi ve başarım töreni ---------------- */
var torenAcik = null;
var torenKapat = function () { if (!torenAcik) return; var t = torenAcik; torenAcik = null; t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); D.removeEventListener('keydown', torenTus, true); };
var torenTus = function (e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); torenKapat(); } };
var kisiSVG = function (o) { return window.LXKISI ? window.LXKISI.kisi(Object.assign({ x: 0, y: 0, olcek: 1, kollar: true, ifade: 'rahat' }, o)) : ''; };
var vbAyarla = function (svg) { try { var g = svg.querySelector('g'), b = g.getBBox(); svg.setAttribute('viewBox', (b.x - 10) + ' ' + (b.y - 10) + ' ' + (b.width + 20) + ' ' + (b.height + 20)); } catch (e) { } };
EK.toren = function (o) {
  if (torenAcik) torenKapat();
  var rol = K.rol || 'ogrenci', U = L.UNVAN[rol] || L.UNVAN.ogrenci, t = D.createElement('div');
  t.className = 'ek-toren'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-modal', 'true'); t.setAttribute('aria-labelledby', 'ek-toren-t');
  var bas = o.basarim || [], ic;
  if (o.tur === 'terfi') {
    var c = L.RENK[o.sira] || '#C99A2E', gorunus = { cins: 'K', ten: '#E7BD98', sac: '#4A3426', sacTip: 'topuz' };
    var once = kisiSVG(Object.assign({ kiyafet: '#5B6C8F' }, gorunus)), sonra = kisiSVG(Object.assign(rol === 'aday' ? { cubbe: o.sira >= 4 ? 'hukuk' : 'ceza' } : rol === 'stajyer' ? { cubbe: 'avukat' } : { kiyafet: '#2C3E5C', kravat: c }, gorunus, { ifade: 'mutlu' }));
    ic = '<div class="ek-toren-sv"><svg class="lxk ek-t1" aria-hidden="true">' + once + '</svg><svg class="lxk ek-t2 ek-cubbe" aria-hidden="true">' + sonra + '</svg><div class="ek-muhur" aria-hidden="true"><span>TERFİ<b>' + (o.sira + 1) + '</b>BASAMAK</span></div></div>' +
      '<span class="k">acadex adliyesi · terfi</span><h2 id="ek-toren-t" style="color:color-mix(in srgb,' + c + ' 45%,#fff)">' + X(U[o.sira]) + '</h2><p>' + X(L.ROL[rol] ? L.ROL[rol].ad : '') + ' olarak bir basamak yükseldin.' + (U[o.sira + 1] ? ' Sıradaki unvan: ' + X(U[o.sira + 1]) + '.' : ' Kariyerin zirvesindesin.') + (bas.length ? ' Ayrıca: ' + bas.map(function (b) { return b[1]; }).join(', ') + '.' : '') + '</p>';
  } else {
    var b0 = bas[0];
    ic = '<svg class="ek-madalya" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 2h8l4 14h-8z" fill="#7A1F2B"/><path d="M34 2h-8l-4 14h8z" fill="#9C3442"/><circle cx="24" cy="30" r="15" fill="#E9B84A"/><circle cx="24" cy="30" r="11" fill="#C99A2E"/><text x="24" y="34.5" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="' + (b0[3].length > 2 ? 8 : 12) + '" fill="#FFF6DA">' + X(b0[3]) + '</text></svg>' +
      '<span class="k">başarım kazandın</span><h2 id="ek-toren-t">' + X(bas.map(function (b) { return b[1]; }).join(' · ')) + '</h2><p>' + X(b0[2]) + '</p>';
  }
  t.innerHTML = '<div class="ek-toren-k">' + ic + '<div class="lx-row"><button type="button" class="lx-btn pri" data-t-ok>Devam</button><button type="button" class="lx-btn" data-t-kar>Kariyer vitrinine bak</button></div></div>';
  D.body.appendChild(t); torenAcik = t;
  $$('svg.ek-t1, svg.ek-t2', t).forEach(vbAyarla);
  var t1 = $('.ek-t1', t); if (t1) { t1.style.transition = 'opacity .5s 1.1s'; requestAnimationFrame(function () { t1.style.opacity = '0'; }); }
  $('[data-t-ok]', t).onclick = torenKapat;
  $('[data-t-kar]', t).onclick = function () { torenKapat(); G.kariyer(); };
  t.addEventListener('click', function (e) { if (e.target === t) torenKapat(); });
  D.addEventListener('keydown', torenTus, true);
  setTimeout(function () { var bt = $('[data-t-ok]', t); if (bt) bt.focus({ preventScroll: true }); }, 60);
  setTimeout(function () { if (torenAcik === t) EK.konfeti(W.innerWidth / 2, W.innerHeight * .42, o.tur === 'terfi' ? 110 : 60, o.tur === 'terfi' ? 1.2 : .9); }, o.tur === 'terfi' ? 1300 : 700);
};
var asilBB = G.basarimBak;
G.basarimBak = function () {
  var eskiS = G.ls.get('sira', null), eskiB = {}, ilk = !Object.keys(K.basarim).length;
  Object.keys(K.basarim).forEach(function (k) { eskiB[k] = 1; });
  var r = asilBB.apply(this, arguments);
  try {
    var yeniS = G.ls.get('sira', null), yeni = L.BASARIM.filter(function (b) { return K.basarim[b[0]] && !eskiB[b[0]]; });
    if (ayar().toren && !hareketYok()) {
      if (eskiS != null && yeniS > eskiS) EK.toren({ tur: 'terfi', sira: yeniS, basarim: yeni });
      else if (yeni.length && !(ilk && yeni.length > 2)) EK.toren({ tur: 'basarim', basarim: yeni });
    }
  } catch (e) { setTimeout(function () { throw e; }); }
  return r;
};

/* ---------------- ortak ilerleme hesapları ---------------- */
var tumKonular = function () { var o = []; (L.DERS2 || []).forEach(function (d) { d.kitap.forEach(function (b) { b.k.forEach(function (k) { o.push({ d: d, k: k }); }); }); }); return o; };
var ilerle = function () {
  var KUT = K.kut || { ok: {}, test: {}, tekrar: {} }, KH = K.hikaye || { puan: {}, izl: {} }, T = tumKonular();
  var okunan = T.filter(function (r) { return KUT.ok[r.k.id]; }).length, izl = T.filter(function (r) { return KH.puan[r.k.id]; }).length;
  var HM = K.hm || { gorulen: {} }, banka = L.HMGS2 || [];
  return {
    T: T, okunan: okunan, izl: izl, konu: T.length,
    sure: L.SURE.filter(function (s) { return K.sure[s.id] === 1; }).length, gorev: L.GOREV.filter(function (g) { return K.gorev[g.id] === 1; }).length,
    dil: Object.keys((K.dil && K.dil.puan) || {}).length, dilT: (L.ATOLYE || []).length,
    moot: Object.keys((K.moot && K.moot.puan) || {}).length, mootT: G.mootVakalar ? G.mootVakalar().length : 0,
    hmGor: banka.filter(function (q) { return HM.gorulen && HM.gorulen[q.id]; }).length, hmT: banka.length,
    yk: G.yolculukDurum ? G.yolculukDurum() : []
  };
};
EK.ilerle = ilerle;

/* ---------------- 4.3 kapı kartları ---------------- */
var KS = function (p) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
var KAPI = {
  'f:katalog': { g: 'ogren', c: '#2F5A46', i: KS('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6M9 11h6"/>'), p: function (I) { return [I.okunan, I.konu, 'konu okundu']; } },
  'f:tahta': { g: 'ogren', c: '#3E7A6A', i: KS('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M10 8l4 2-4 2z M8 20h8M12 16v4"/>'), p: function (I) { return [I.izl, I.konu, 'ders izlendi']; } },
  'yk': { g: 'ogren', c: '#7A1F2B', i: KS('<path d="M4 19c4-1 3-6 8-7s5-6 8-7"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/>'), p: function (I) { var y = I.yk; return [y.reduce(function (s, x) { return s + x[1]; }, 0), y.length * 100, 'yol tamam', true]; } },
  'a:ag': { g: 'ogren', c: '#6A4FA8', i: KS('<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7l7.5 0M7 8l4 8M17 9l-4 7"/>'), p: function () { return null; } },
  'a:dilekce': { g: 'uygula', c: '#5A3E1E', i: KS('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'), p: function (I) { return [I.dil, I.dilT, 'dilekçe puanlandı']; } },
  'a:sure': { g: 'uygula', c: '#B9821F', i: KS('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v3l2 1"/>'), p: function (I) { return [I.sure, L.SURE.length, 'senaryo doğru']; } },
  'a:gorev': { g: 'uygula', c: '#2E5E4A', i: KS('<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5M8 12h1M15 12h1"/>'), p: function (I) { return [I.gorev, L.GOREV.length, 'olay çözüldü']; } },
  'a:moot': { g: 'uygula', c: '#8E2F4F', i: KS('<path d="M14 3l7 7-3 3-7-7zM11 9l-8 8 3 3 8-8M3 21h10"/>'), p: function (I) { return [I.moot, I.mootT, 'vaka puanlandı']; } },
  'a:hmgs': { g: 'sina', c: '#3E3A7A', i: KS('<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 17h8"/>'), p: function (I) { return [I.hmGor, I.hmT, 'soru görüldü']; } },
  'ek:rapor': { g: 'sina', c: '#2F6BFF', i: KS('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'), p: function () { var p = G.xpHesap(); return [Math.round(p.oran * 100), 100, 'sonraki unvana', true]; } }
};
var GRUPLAR = [['ogren', 'Öğren', 'konu, hikâye, kavram'], ['uygula', 'Uygula', 'dilekçe, süre, görev, duruşma'], ['sina', 'Sına', 'sınav ve ilerleme']];
var kapiAnahtar = function (b) { if (b.hasAttribute('data-fakulte')) return 'f:' + b.getAttribute('data-fakulte'); if (b.hasAttribute('data-yk-lobi')) return 'yk'; if (b.hasAttribute('data-arac')) return 'a:' + b.getAttribute('data-arac'); if (b.hasAttribute('data-ek-kapi')) return 'ek:' + b.getAttribute('data-ek-kapi'); return ''; };
var kapilariYenile = function (m) {
  var kap = $('.lx-kapilar', m); if (!kap || kap.classList.contains('ek-kapi')) return;
  var rp = D.createElement('button'); rp.type = 'button'; rp.className = 'lx-kapi'; rp.setAttribute('data-ek-kapi', 'rapor'); rp.innerHTML = '<b>İlerleme raporu</b><span>Bütün modüllerin istatistiği, zayıf konular, çalışma takvimi ve yazdırılabilir karne.</span>'; kap.appendChild(rp);
  var I = ilerle(), kutu = {}, s = 0;
  GRUPLAR.forEach(function (g) { var d = D.createElement('section'); d.className = 'ek-kg'; d.innerHTML = '<h3>' + g[1] + ' <small>' + g[2] + '</small></h3><div class="ek-kg-l"></div>'; kutu[g[0]] = d; });
  $$('.lx-kapi', kap).forEach(function (b) {
    var a = kapiAnahtar(b), o = KAPI[a]; if (!o) return;
    var p = o.p(I), r = p ? oran(p[0], p[1]) : 0;
    b.classList.add('ek-kk'); b.style.setProperty('--c', o.c); b.style.setProperty('--s', s++); b.style.setProperty('--p', '0');
    b.insertAdjacentHTML('afterbegin', '<span class="ek-hk" aria-hidden="true"><svg class="h" viewBox="0 0 52 52"><circle class="zemin" cx="26" cy="26" r="22"/><circle class="dolu" cx="26" cy="26" r="22"/></svg>' + o.i + '</span>');
    var et = !p ? 'keşfet' : r >= 1 ? 'tamam ✓' : r > 0 ? 'devam et · %' + Math.round(r * 100) : 'başla';
    b.insertAdjacentHTML('beforeend', '<span class="ek-et' + (p && r > 0 && r < 1 ? ' devam' : '') + '">' + et + (p && !p[3] ? ' · ' + p[0] + '/' + p[1] : '') + '</span>');
    if (p) b.setAttribute('aria-label', $('b', b).textContent + ': ' + (p[3] ? '%' + Math.round(r * 100) : p[0] + ' / ' + p[1]) + ' ' + p[2]);
    $('.ek-kg-l', kutu[o.g]).appendChild(b);
    requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.setProperty('--p', String(r)); }); });
  });
  kap.innerHTML = ''; kap.classList.add('ek-kapi'); GRUPLAR.forEach(function (g) { kap.appendChild(kutu[g[0]]); });
};
D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ek-kapi="rapor"]')) EK.rapor(); });

/* ---------------- 1.2 holde canlı pano ---------------- */
var panoT = null;
var panoSatirlar = function () {
  var R = [], KUT = K.kut || { ok: {}, tekrar: {} }, KH = K.hikaye || { izl: {}, puan: {} }, n = Date.now();
  var tk = Object.keys(KUT.tekrar || {}).filter(function (id) { return KUT.tekrar[id].t <= n; }).length;
  R.push(['TEKRAR', tk ? tk + ' konu bugün tekrar bekliyor' : 'Bugün bekleyen tekrar yok', tk ? 'aç →' : 'kütüphane →', function () { G.kutuphane(tk ? 'tekrar' : 'katalog'); }]);
  var s = EK.seri(); R.push(['SERİ', s.n ? s.n + ' gün üst üste çalıştın' + (s.bugun ? '' : ' · bugün sürdür') : 'Bugün bir etkinlikle seriyi başlat', 'rapor →', function () { EK.rapor(); }]);
  var yarim = Object.keys(KH.izl || {}).filter(function (id) { return !(KH.puan || {})[id] && KH.izl[id] >= 2 && G.hikayeKonuBul(id); }).pop();
  if (yarim) { var yr = G.hikayeKonuBul(yarim); R.push(['DEVAM', yr.d.ad + ' · ' + yr.k.ad, KH.izl[yarim] + '. sahne →', function () { G.hikaye(yarim, KH.izl[yarim] - 1); }]); }
  else { var son = null; Object.keys(KUT.ok || {}).forEach(function (id) { if (!son || KUT.ok[id] > KUT.ok[son]) son = id; });
    var T = tumKonular(), i = son ? T.map(function (r) { return r.k.id; }).indexOf(son) : -1, sr = T[i + 1] || T[0];
    if (sr) R.push(['SIRADAKİ', sr.d.ad + ' · ' + sr.k.ad, 'oku →', function () { G.dersGit(sr.d.id, sr.k.id, 'konu'); }]); }
  var hm = (K.hmgs || []).slice(-1)[0], df = Object.keys((K.hm && K.hm.kutu) || {}).filter(function (id) { return K.hm.kutu[id].t <= n; }).length;
  R.push(['HMGS', hm ? 'Son deneme %' + yuzde(hm.d, hm.n) + ' · ' + hm.d + '/' + hm.n + ' doğru' + (df ? ' · defterde ' + df : '') : 'İlk denemeni yap: kısa prova 40 soru', hm ? 'merkez →' : 'başla →', function () { G.hmgs(df ? 'defter' : 'genel'); }]);
  var dos = L.DOSYA.filter(function (d) { return !d.uret; }), d = dos[Math.floor(n / 6e4) % dos.length];
  if (d) { var k = L.KAT.filter(function (x) { return x.id === d.kat; })[0]; R.push(['DURUŞMA', (k ? k.no + '. kat · ' : '') + d.esas + ' · ' + d.baslik, 'dosya →', function () { G.dosyaAc(d.id); }]); }
  return R;
};
var panoKur = function (m) {
  var sk = $('.lx-sahne-k', m); if (!sk || $('.ek-pano', m)) return;
  var p = D.createElement('section'); p.className = 'ek-pano'; p.setAttribute('aria-label', 'Adliye panosu');
  p.innerHTML = '<div class="ek-pano-b"><b>ADLİYE PANOSU</b><span class="ek-saat">--:--</span><small class="ek-tarih"></small></div><ul class="ek-pano-l" aria-live="polite"></ul><div class="ek-pano-n" aria-hidden="true"></div>';
  sk.parentNode.insertBefore(p, sk.nextSibling);
  var R = panoSatirlar(), bas = 0, GOR = 3, ul = $('.ek-pano-l', p), nk = $('.ek-pano-n', p), sayfa = Math.ceil(R.length / GOR);
  nk.innerHTML = Array(sayfa + 1).join('<i></i>');
  var saat = function () { var t = new Date(); $('.ek-saat', p).textContent = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); $('.ek-tarih', p).textContent = t.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }).toLocaleUpperCase('tr'); };
  var ciz = function () {
    var S = []; for (var i = 0; i < GOR; i++) { var r = R[(bas + i) % R.length]; if (S.indexOf(r) < 0) S.push(r); }
    ul.innerHTML = S.map(function (r, i) { return '<li><button type="button" data-pr="' + R.indexOf(r) + '"><span class="et ek-flap" style="--i:' + (i * 3) + '">' + X(r[0]) + '</span><span class="m ek-flap" style="--i:' + (i * 3 + 1) + '">' + X(r[1]) + '</span><span class="d ek-flap" style="--i:' + (i * 3 + 2) + '">' + X(r[2]) + '</span></button></li>'; }).join('');
    $$('i', nk).forEach(function (x, j) { x.classList.toggle('on', j === Math.floor(bas / GOR) % sayfa); });
  };
  ul.addEventListener('click', function (e) { var b = e.target.closest('[data-pr]'); if (b) R[+b.getAttribute('data-pr')][3](); });
  p.addEventListener('mouseenter', function () { p.dataset.dur = '1'; }); p.addEventListener('mouseleave', function () { delete p.dataset.dur; });
  p.addEventListener('focusin', function () { p.dataset.dur = '1'; }); p.addEventListener('focusout', function () { delete p.dataset.dur; });
  saat(); ciz(); clearInterval(panoT); var tik = 0;
  panoT = setInterval(function () {
    if (!p.isConnected) { clearInterval(panoT); return; }
    tik++; if (tik % 4 === 0) saat();
    if (tik % 6 === 0 && !p.dataset.dur && R.length > GOR && !hareketYok()) { bas = (bas + GOR) % R.length; ciz(); }
    if (tik % 30 === 0) { R = panoSatirlar(); }
  }, 1000);
};

/* ---------------- 1.3 ekran geçişi + hol geliştirmeleri ---------------- */
var asilCiz = G.ciz;
G.ciz = function () {
  var r = asilCiz.apply(this, arguments), m = $('#lx-main');
  try {
    if (G.S && G.S.ekran === 'lobi') { panoKur(m); kapilariYenile(m); }
    m.classList.remove('ek-gir'); void m.offsetWidth; m.classList.add('ek-gir');
  } catch (e) { setTimeout(function () { throw e; }); }
  return r;
};
if (G.S && G.S.ekran === 'lobi') { var m0 = $('#lx-main'); panoKur(m0); kapilariYenile(m0); }
EK.gozlem(function (R) {
  ['.lx-dkartlar', '.lx-hm-ozet', '.lx-hyk-g'].forEach(function (s) { $$(s + ':not([data-ek-s])', R).forEach(function (k) { k.setAttribute('data-ek-s', ''); Array.prototype.forEach.call(k.children, function (c, i) { c.style.setProperty('--s', i); }); }); });
});

/* ---------------- 1.4 sonuç animasyonları ---------------- */
var hmgsAcik = function () { var t = $('#lx-sim-t'); return t && !$('#lx-sim').hidden && t.textContent === 'HMGS Merkezi'; };
var radarHTML = function (eks, baslik, alt) {
  /* eks: [[ad, oran 0–1, d, n]] — tek seri; okunurluk için en çok 8 eksen */
  eks = eks.slice(0, 8); var N = eks.length, R = 110, cx = 150, cy = 140;
  var nokta = function (i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / N; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  var s = '<svg viewBox="-80 -6 460 300" role="img" aria-label="' + X(baslik) + ': ' + eks.map(function (e) { return e[0] + ' yüzde ' + Math.round(e[1] * 100); }).join(', ') + '">';
  [.25, .5, .75, 1].forEach(function (f) { s += '<polygon class="izgara" points="' + eks.map(function (e, i) { return nokta(i, R * f).join(','); }).join(' ') + '"/>'; });
  eks.forEach(function (e, i) { var p = nokta(i, R), t = nokta(i, R + 18); s += '<line class="eksen" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/><text x="' + t[0] + '" y="' + (t[1] + 4) + '" text-anchor="' + (Math.abs(t[0] - cx) < 8 ? 'middle' : t[0] > cx ? 'start' : 'end') + '">' + X(e[0].length > 16 ? e[0].slice(0, 15) + '…' : e[0]) + '</text>'; });
  var pts = eks.map(function (e, i) { return nokta(i, Math.max(.04, e[1]) * R); }), uz = 0;
  pts.forEach(function (p, i) { var q = pts[(i + 1) % N]; uz += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  s += '<polygon class="alan ciz" style="--l:' + Math.ceil(uz) + '" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/>';
  pts.forEach(function (p, i) { s += '<circle class="n" style="--i:' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="4.5"><title>' + X(eks[i][0]) + ': %' + Math.round(eks[i][1] * 100) + ' (' + eks[i][2] + '/' + eks[i][3] + ')</title></circle>'; });
  s += '</svg>';
  return '<div class="ek-radar"><div>' + s + '</div><div><span class="k">' + X(baslik) + '</span><p class="lx-not" style="margin:4px 0 10px">' + X(alt) + '</p><ul>' + eks.map(function (e) { return '<li><span>' + X(e[0]) + '</span><b>%' + Math.round(e[1] * 100) + ' · ' + e[2] + '/' + e[3] + '</b></li>'; }).join('') + '</ul></div></div>';
};
var hmgsRadar = function () {
  var HM = K.hm; if (!HM || !HM.gecmis.length) return '';
  var son = HM.gecmis[HM.gecmis.length - 1]; if (Date.now() - son.t > 20000) return '';
  var B = {}; (L.HMGS2 || []).forEach(function (q) { B[q.id] = q; });
  var ad = (L.HMGS_AYAR && L.HMGS_AYAR.ad) || {};
  var top = function (liste) { var d = {}; liste.forEach(function (c) { var q = B[c.id]; if (!q) return; var k = d[q.ders] = d[q.ders] || [0, 0]; k[1]++; if (c.s === q.d) k[0]++; }); return d; };
  var bu = top(son.c), genel = false;
  if (Object.keys(bu).length < 3) { var hepsi = []; HM.gecmis.forEach(function (g) { hepsi = hepsi.concat(g.c); }); bu = top(hepsi); genel = true; }
  var eks = Object.keys(bu).map(function (k) { return [ad[k] || k, bu[k][0] / bu[k][1], bu[k][0], bu[k][1]]; }).sort(function (a, b) { return b[3] - a[3]; });
  if (eks.length < 3) return '';
  return radarHTML(eks, genel ? 'genel ders haritası' : 'bu denemenin ders haritası', genel ? 'Bu denemede üçten az ders vardı; şimdiye kadar çözdüğün bütün soruların ders dağılımı.' : 'Her eksen bir ders: merkezden uzaklık o dersteki doğru oranın.');
};
EK.radarHTML = radarHTML;
EK.gozlem(function (R) {
  $$('.lx-damga:not([data-ek])', R).forEach(function (dm) {
    dm.setAttribute('data-ek', ''); var b = $('b', dm), v = b ? parseInt(b.textContent, 10) : NaN; if (isNaN(v)) return;
    b.classList.add('ek-sayac'); setTimeout(function () { EK.say(b, v, 900); }, 150);
    if (v >= 85) setTimeout(function () { if (!dm.isConnected) return; var r = dm.getBoundingClientRect(); EK.konfeti(r.left + r.width / 2, r.top + r.height / 2, 46, .7); }, 750);
  });
  $$('.lx-karne > h3:not([data-ek]), .lx-analiz > h3:not([data-ek])', R).forEach(function (h) {
    h.setAttribute('data-ek', ''); var t = h.firstChild; if (!t || t.nodeType !== 3) return; var mm = /^(\d+)/.exec(t.nodeValue); if (!mm) return;
    var sp = D.createElement('span'); sp.className = 'ek-sayac'; t.nodeValue = t.nodeValue.slice(mm[1].length); h.insertBefore(sp, t); EK.say(sp, +mm[1], 800);
    if (hmgsAcik() && !$('.ek-radar', h.parentNode)) { var rh = hmgsRadar(); if (rh) h.insertAdjacentHTML('afterend', rh); }
  });
});

/* ---------------- 2.4 ilerleme raporu ---------------- */
var ipucu = null;
var ipGoster = function (x, y, html) { if (!ipucu) { ipucu = D.createElement('div'); ipucu.className = 'ek-ipucu'; ipucu.setAttribute('role', 'tooltip'); D.body.appendChild(ipucu); } ipucu.innerHTML = html; ipucu.style.left = x + 'px'; ipucu.style.top = y + 'px'; ipucu.hidden = false; };
var ipGizle = function () { if (ipucu) ipucu.hidden = true; };
D.addEventListener('scroll', ipGizle, true); D.addEventListener('pointerdown', ipGizle, true);
var trendHTML = function (H) {
  var w = 560, h = 210, pl = 34, pr = 10, pt = 12, pb = 26, n = H.length;
  var x = function (i) { return pl + (n === 1 ? (w - pl - pr) / 2 : i * (w - pl - pr) / (n - 1)); }, y = function (v) { return pt + (1 - v / 100) * (h - pt - pb); };
  var s = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="HMGS denemelerinde doğru oranı: ' + H.map(function (v) { return '%' + v.p; }).join(', ') + '">';
  [0, 25, 50, 75, 100].forEach(function (v) { s += '<line class="gr" x1="' + pl + '" x2="' + (w - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (pl - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end">' + v + '</text>'; });
  s += '<line class="bar70" x1="' + pl + '" x2="' + (w - pr) + '" y1="' + y(70) + '" y2="' + y(70) + '"/><text class="ax" x="' + (w - pr) + '" y="' + (y(70) - 5) + '" text-anchor="end">baraj 70</text>';
  var P = H.map(function (v, i) { return [x(i), y(v.p)]; }), uz = 0; P.forEach(function (p, i) { if (i) uz += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); });
  s += '<path class="ar" d="M' + P[0][0] + ' ' + y(0) + ' L' + P.map(function (p) { return p.join(' '); }).join(' L') + ' L' + P[n - 1][0] + ' ' + y(0) + ' Z"/>';
  s += '<path class="ln" style="--l:' + Math.ceil(uz + 1) + '" d="M' + P.map(function (p) { return p.join(' '); }).join(' L') + '"/>';
  var son = P[n - 1]; s += '<circle class="pt" cx="' + son[0] + '" cy="' + son[1] + '" r="4.5"/>';
  s += '<line class="cx" x1="0" x2="0" y1="' + pt + '" y2="' + (h - pb) + '" visibility="hidden"/><circle class="pt hov" r="5" visibility="hidden"/>';
  H.forEach(function (v, i) { var bw = (w - pl - pr) / Math.max(1, n - 1); s += '<rect class="hit" data-i="' + i + '" x="' + (x(i) - bw / 2) + '" y="' + pt + '" width="' + bw + '" height="' + (h - pt - pb) + '"/>'; });
  s += '<text class="ax" x="' + pl + '" y="' + (h - 6) + '">' + X(H[0].tar) + '</text><text class="ax" x="' + (w - pr) + '" y="' + (h - 6) + '" text-anchor="end">' + X(H[n - 1].tar) + '</text>';
  return s + '</svg>';
};
var trendBagla = function (kap, H) {
  var svg = $('svg', kap); if (!svg) return; var cx = $('.cx', svg), hv = $('.hov', svg);
  svg.addEventListener('mousemove', function (e) { var r = e.target.closest && e.target.closest('.hit'); if (!r) return; var i = +r.getAttribute('data-i'), v = H[i];
    var w = 560, pl = 34, pr = 10, n = H.length, xx = pl + (n === 1 ? (w - pl - pr) / 2 : i * (w - pl - pr) / (n - 1)), yy = 12 + (1 - v.p / 100) * (210 - 12 - 26);
    cx.setAttribute('x1', xx); cx.setAttribute('x2', xx); cx.setAttribute('visibility', 'visible'); hv.setAttribute('cx', xx); hv.setAttribute('cy', yy); hv.setAttribute('visibility', 'visible');
    var sr = svg.getBoundingClientRect(), k = sr.width / 560;
    ipGoster(sr.left + xx * k, sr.top + yy * k, '<b>%' + v.p + '</b> · ' + v.d + '/' + v.n + ' doğru<br>' + X(v.tar)); });
  svg.addEventListener('mouseleave', function () { cx.setAttribute('visibility', 'hidden'); hv.setAttribute('visibility', 'hidden'); ipGizle(); });
};
var isiHTML = function () {
  var g = EK.gunler(), H = 17, bugun = new Date(); bugun.setHours(12, 0, 0, 0);
  var bas = new Date(bugun.getTime() - ((H - 1) * 7 + ((bugun.getDay() + 6) % 7)) * 864e5), s = '', top = 0, aktif = 0;
  for (var i = 0; i < H * 7; i++) { var t = new Date(bas.getTime() + i * 864e5); if (t > bugun) { s += '<i style="visibility:hidden"></i>'; continue; }
    var a = EK.gunAnahtar(t.getTime()), v = g[a] || 0; top += v; if (v) aktif++;
    s += '<i class="' + (v ? 's' + Math.min(4, v >= 12 ? 4 : v >= 6 ? 3 : v >= 3 ? 2 : 1) : '') + '" data-g="' + a + '" data-v="' + v + '" title="' + t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ': ' + v + ' etkinlik"></i>'; }
  return { html: '<div class="ek-isi" role="img" aria-label="Son ' + H + ' haftada ' + aktif + ' gün etkinlik">' + s + '</div><div class="ek-isi-a">az <i style="background:var(--line)"></i><i class="s1" style="background:#C9E3D3"></i><i style="background:#8CC5A3"></i><i style="background:#4E9A6F"></i><i style="background:#2A6646"></i> çok · ' + aktif + ' aktif gün</div>', aktif: aktif };
};
EK.rapor = function () {
  G.paketHepsi(function () {
    var g = G.simAc('İlerleme raporu', 'Bütün modüller · ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), '#2F4FA8');
    var I = ilerle(), p = G.xpHesap(), rol = K.rol || 'ogrenci', U = L.UNVAN[rol] || L.UNVAN.ogrenci, KUT = K.kut || { ok: {}, test: {} }, KH = K.hikaye || { puan: {} }, SAL = K.salon || { oturum: [] };
    var nb = L.BASARIM.filter(function (b) { return K.basarim[b[0]]; }).length, s = EK.seri(), salDk = (SAL.oturum || []).reduce(function (a, o) { return a + o.dk; }, 0);
    var hm = K.hmgs || [], hmOrt = hm.length ? Math.round(hm.reduce(function (a, h) { return a + h.d / h.n; }, 0) / hm.length * 100) : null;
    var Y = L.DERS2_YIL || {}, sin = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], 5: [0, 0] };
    I.T.forEach(function (r) { var y = Y[r.d.id] ? Y[r.d.id][0] : 5; var o = sin[y] || sin[5]; o[1]++; if (KUT.ok[r.k.id] || KH.puan[r.k.id]) o[0]++; });
    var tile = function (v, et, bic) { return '<div><b data-say="' + v + '"' + (bic ? ' data-bic="' + bic + '"' : '') + '>0</b><span>' + et + '</span></div>'; };
    var XK = [['dosya', 'Dosyalar'], ['ders', 'Ders salonu'], ['kutuphane', 'Kütüphane'], ['salon', 'Çalışma salonu'], ['hmgs', 'HMGS'], ['sure', 'Süre'], ['gorev', 'Görev-yetki'], ['dilekce', 'Dilekçe'], ['moot', 'Moot court']];
    var xmax = Math.max.apply(0, XK.map(function (x) { return p.kaynak[x[0]] || 0; }).concat([1]));
    var dersSat = (L.DERS2 || []).map(function (d) { var ks = [], ok = 0, iz = 0, tt = []; d.kitap.forEach(function (b) { b.k.forEach(function (k) { ks.push(k); if (KUT.ok[k.id]) ok++; if (KH.puan[k.id]) iz++; if (KUT.test[k.id] != null) tt.push(KUT.test[k.id]); }); });
      return { d: d, n: ks.length, ok: ok, iz: iz, test: tt.length ? Math.round(tt.reduce(function (a, b) { return a + b; }, 0) / tt.length) : null, y: Y[d.id] ? Y[d.id][0] : 5 }; });
    var zayif = I.T.filter(function (r) { return KUT.test[r.k.id] != null && KUT.test[r.k.id] < 70; }).sort(function (a, b) { return KUT.test[a.k.id] - KUT.test[b.k.id]; }).slice(0, 8);
    var HH = hm.slice().sort(function (a, b) { return a.t - b.t; }).slice(-20).map(function (h) { return { p: yuzde(h.d, h.n), d: h.d, n: h.n, tar: new Date(h.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) }; });
    var isi = isiHTML();
    var h = '<div class="ek-rp"><div class="ek-rp-u"><div><span class="k">ilerleme raporu · ' + X(L.ROL[rol] ? L.ROL[rol].ad : 'Rol seçilmedi') + '</span><h2>' + X(U[p.sira]) + '</h2></div><div class="lx-row"><button type="button" class="lx-btn" data-rp-kar>Kariyer vitrini</button><button type="button" class="lx-btn pri" data-rp-yaz>Karneyi yazdır</button></div></div>' +
      '<div class="ek-rp-t">' + tile(p.xp, 'XP · ' + (p.sonraki ? G.nf(p.sonraki - p.xp) + ' XP sonra ' + X(U[p.sira + 1]) : 'en üst basamak'), 'nf') + tile(I.okunan, 'okunan konu / ' + I.konu) + tile(I.izl, 'izlenen animasyonlu ders') + '<div><b>' + (hmOrt == null ? '—' : '<em class="ek-n" data-say="' + hmOrt + '">0</em>%') + '</b><span>HMGS ortalaması · ' + hm.length + ' deneme</span></div>' + tile(Math.round(salDk / 6) / 10, 'saat çalışma salonu', 'ond') + tile(nb, 'başarım / ' + L.BASARIM.length) + tile(s.n, 'günlük seri' + (s.bugun ? ' · bugün ✓' : '')) + '</div>' +
      '<div class="ek-rp-2"><section class="ek-rp-k"><h3>Sınıflara göre ilerleme</h3><p class="lx-not">Okunan ya da animasyonlu dersi izlenen konuların oranı.</p><ul class="ek-cb">' + [1, 2, 3, 4, 5].filter(function (y) { return sin[y][1]; }).map(function (y, i) { var o = sin[y]; return '<li style="--i:' + i + '"><span>' + (y === 5 ? 'Seçmeli' : y + '. sınıf') + ' <small class="lx-not">(' + o[0] + '/' + o[1] + ')</small></span><i style="--w:' + yuzde(o[0], o[1]) + '%"></i><b>%' + yuzde(o[0], o[1]) + '</b></li>'; }).join('') + '</ul></section>' +
      '<section class="ek-rp-k"><h3>XP nereden geldi?</h3><p class="lx-not">Toplam ' + G.nf(p.xp) + ' XP; her çubuk bir modül.</p><ul class="ek-cb">' + XK.map(function (x, i) { var v = Math.round(p.kaynak[x[0]] || 0); return '<li style="--i:' + i + ';--c:#2F4FA8"><span>' + x[1] + '</span><i style="--w:' + Math.round(v / xmax * 100) + '%"></i><b>' + G.nf(v) + '</b></li>'; }).join('') + '</ul></section></div>' +
      '<div class="ek-rp-2"><section class="ek-rp-k ek-trend"><h3>HMGS gelişimi</h3><p class="lx-not">Son ' + HH.length + ' deneme ve testte doğru oranı; kesikli çizgi 70 barajı. Noktanın üstüne gel.</p>' + (HH.length >= 2 ? trendHTML(HH) : '<p class="ek-bos">Gelişim çizgisi için en az iki HMGS denemesi gerekiyor.' + (HH.length ? ' Şu ana kadar bir deneme: %' + HH[0].p + '.' : '') + '</p><div class="lx-row" style="justify-content:center"><button type="button" class="lx-btn" data-rp-hm>HMGS Merkezi</button></div>') + '</section>' +
      '<section class="ek-rp-k"><h3>Çalışma takvimi</h3><p class="lx-not">Son 17 hafta; her kare bir gün, koyulaştıkça etkinlik artar (konu okuma, ders izleme, test, salon oturumu, başarım).</p>' + isi.html + '</section></div>' +
      '<div class="ek-rp-2"><section class="ek-rp-k"><h3>Tekrar etmen gereken konular</h3><p class="lx-not">Kontrol sorularında %70\'in altında kalan konular, en zayıftan başlayarak.</p>' + (zayif.length ? '<ul class="ek-zayif">' + zayif.map(function (r) { return '<li><button type="button" data-rp-k="' + r.k.id + '"><span>' + X(r.k.ad) + ' <small class="lx-not">' + X(r.d.ad) + '</small></span><em>%' + KUT.test[r.k.id] + '</em></button></li>'; }).join('') + '</ul>' : '<p class="ek-bos">Zayıf konu görünmüyor. Konu sayfalarındaki kontrol sorularını çözdükçe burası dolar.</p>') + '</section>' +
      '<section class="ek-rp-k"><h3>Modüller</h3><p class="lx-not">Uygulama araçlarındaki tamamlanma.</p><ul class="ek-cb">' + [['Süre senaryoları', I.sure, L.SURE.length], ['Adliye şehri olayları', I.gorev, L.GOREV.length], ['Dilekçe atölyesi', I.dil, I.dilT], ['Moot court vakaları', I.moot, I.mootT], ['HMGS bankası (görülen)', I.hmGor, I.hmT]].map(function (x, i) { return '<li style="--i:' + i + ';--c:#8E2F4F"><span>' + x[0] + '</span><i style="--w:' + yuzde(x[1], x[2]) + '%"></i><b>' + x[1] + '/' + x[2] + '</b></li>'; }).join('') + '</ul></section></div>' +
      '<section class="ek-rp-k"><h3>Ders ders</h3><p class="lx-not">Tablo görünümü: bütün dersler, sınıf sırasıyla. Ders adına tıklayınca ders sayfası açılır.</p><div style="overflow-x:auto"><table class="ek-tbl"><thead><tr><th>Ders</th><th>Sınıf</th><th>Okunan</th><th>İzlenen</th><th>Test ort.</th></tr></thead><tbody>' +
      dersSat.sort(function (a, b) { return a.y - b.y; }).map(function (r) { return '<tr><td><button type="button" data-rp-d="' + r.d.id + '">' + X(r.d.ad) + '</button></td><td>' + (r.y === 5 ? 'seçmeli' : r.y + '.') + '</td><td class="s"><span class="ek-mini" style="--w:' + yuzde(r.ok, r.n) + '%"></span>' + r.ok + '/' + r.n + '</td><td class="s">' + r.iz + '/' + r.n + '</td><td class="s">' + (r.test == null ? '—' : '%' + r.test) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<p class="lx-not">Rapor bu tarayıcıdaki kayıtlardan hesaplanır. Acadex LexLab eğitim amaçlıdır; içerik hukuki danışmanlık değildir.</p></div>';
    g.innerHTML = h;
    $$('[data-say]', g).forEach(function (el, i) { var v = +el.getAttribute('data-say'), b = el.getAttribute('data-bic'); setTimeout(function () { EK.say(el, v, 1000, b === 'nf' ? function (x) { return G.nf(x); } : b === 'ond' ? function (x) { return (Math.round(x * 10) / 10).toLocaleString('tr-TR'); } : null); }, i * 70); });
    if (HH.length >= 2) trendBagla($('.ek-trend', g), HH);
    $('[data-rp-yaz]', g).onclick = function () { W.print(); };
    $('[data-rp-kar]', g).onclick = function () { G.kariyer(); };
    var hb = $('[data-rp-hm]', g); if (hb) hb.onclick = function () { G.hmgs('genel'); };
    g.addEventListener('click', function (e) { var k = e.target.closest('[data-rp-k]'); if (k) { var id = k.getAttribute('data-rp-k'); G.dersGit(id.split('-')[0], id, 'konu'); return; } var d = e.target.closest('[data-rp-d]'); if (d) G.dersGit(d.getAttribute('data-rp-d')); });
    var sk = G.simDur; G.simDur = function () { ipGizle(); if (sk) { G.simDur = sk; sk(); } };
  });
};
})();
