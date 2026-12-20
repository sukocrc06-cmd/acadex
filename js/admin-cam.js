/* ==========================================================================
   Acadex · Yönetim paneli · CAM TEMA + YENİ GENEL BAKIŞ + KOMUT PALETİ (js/admin-cam.js), 21.12.2026
   - Tema: html[data-tema=cam|kagit] (admin.html <head> ilk boyamadan önce okur), düğme üst çubukta; localStorage 'acadex.admin.tema'.
   - Genel bakış (AXADM.VIEWS.overview yerine): dönem 7/30/90 gün, trendli sayı kartları (önceki döneme göre %),
     alan grafiği (seri aç/kapa, üzerine gelince değerler), aktiflik halkası, etkinleşme hunisi, modül kullanımı,
     gün × saat ısı haritası, sistem sağlığı, son hareketler akışı, bölümlere göre öğrenci.
     Veri: admin_dashboard(p_gun) (supabase/migrations/20261221_admin_dashboard.sql; yalnız okur) + admin_overview.
     admin_dashboard yoksa eski admin_overview ile sınırlı görünüm ve kurulum notu.
   - Komut paleti: Ctrl/⌘+K ya da "/" → sayfa, işlem, öğrenci (admin_users) arama.
   Çizimler bağımlılıksız SVG; renkler CSS değişkenlerinden (iki temada da doğru).
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var D = document, H = D.documentElement, $ = A.$, $$ = A.$$, X = A.X, NF = A.NF;
  var TEMA_K = 'acadex.admin.tema', DONEM_K = 'acadex.admin.donem';
  var ls = { al: function (k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }, yaz: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* gizli pencere */ } } };
  var sakin = function () { return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var W = window;

  /* ---------------- tema ---------------- */
  if (!H.getAttribute('data-tema')) H.setAttribute('data-tema', ls.al(TEMA_K, 'cam') === 'kagit' ? 'kagit' : 'cam');
  var tema = function () { return H.getAttribute('data-tema') === 'kagit' ? 'kagit' : 'cam'; };
  var IK = {
    ay: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    gunes: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    ara: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    kayit: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5 2 0 3.7.7 4.9 2M18 14v6M15 17h6"/>',
    aktif: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    belge: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>',
    ozet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>',
    sinav: '<path d="M9 11l2 2 4-4M5 4h14v16H5z"/>',
    yonetim: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>',
    destek: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/>',
    iletisim: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',
    isle: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IK[k] || '') + '</svg>'; };
  function temaDugmesi() {
    var b = $('#tema-b'); if (!b) return;
    var cam = tema() === 'cam';
    b.innerHTML = svg(cam ? 'gunes' : 'ay') + (cam ? 'Kâğıt' : 'Cam');
    b.setAttribute('aria-label', cam ? 'Kâğıt temaya geç' : 'Cam temaya geç'); b.title = b.getAttribute('aria-label');
  }
  function temaDegis() { var t = tema() === 'cam' ? 'kagit' : 'cam'; H.setAttribute('data-tema', t); ls.yaz(TEMA_K, t); temaDugmesi(); }
  function ustDugmeler() {
    var r = $('.top-r'); if (!r || $('#tema-b')) return;
    var kp = D.createElement('button'); kp.type = 'button'; kp.className = 'kp-b'; kp.id = 'kp-b'; kp.setAttribute('aria-label', 'Ara ve git (Ctrl+K)');
    kp.innerHTML = svg('ara') + '<span>Ara</span><kbd>Ctrl K</kbd>'; kp.addEventListener('click', paletAc);
    var b = D.createElement('button'); b.type = 'button'; b.className = 'tema-b'; b.id = 'tema-b'; b.addEventListener('click', temaDegis);
    r.insertBefore(b, r.firstChild); r.insertBefore(kp, r.firstChild); temaDugmesi();
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', ustDugmeler); else ustDugmeler();

  /* ---------------- yardımcılar ---------------- */
  var RENK = { kayit: 'var(--c1)', aktif: 'var(--c2)', belge: 'var(--c4)', ozet: 'var(--c3)', sinav: 'var(--c5)' };
  var AD = { kayit: 'Yeni kayıt', aktif: 'Aktif öğrenci', belge: 'Belge', ozet: 'Özet kartı', sinav: 'Sınav' };
  var MODUL = { belge: 'Belge yükleme', ozet: 'Özet kartı', sunum: 'Sunum', sinav: 'Sınav', soru: 'Soru çözümü', calisma: 'Çalışma lab', cad: 'CAD projesi', kids: 'Kids oturumu', yds: 'YDS', ielts: 'IELTS', slayt: 'Özet slaytı', proje: 'Proje vitrini', acadia: 'Acadia' };
  var MODUL_RENK = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
  var GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], GUN_UZUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  var topla = function (a, k) { return a.reduce(function (t, x) { return t + (+x[k] || 0); }, 0); };
  var tarih = function (d, uzun) { var x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('tr-TR', uzun ? { day: 'numeric', month: 'long', weekday: 'short' } : { day: 'numeric', month: 'short' }); };
  function degisim(simdi, once) {
    if (!once && !simdi) return { s: 'es', t: '—' };
    if (!once) return { s: 'art', t: 'yeni' };
    var p = Math.round((simdi - once) / once * 100);
    return { s: p > 0 ? 'art' : p < 0 ? 'az' : 'es', t: (p > 0 ? '↑ ' : p < 0 ? '↓ ' : '') + Math.abs(p) + '%' };
  }
  /* tekdüze kübik (Fritsch–Carlson): eğri sıfırın altına taşmaz */
  function egri(P) {
    var n = P.length; if (n < 2) return n ? 'M' + P[0][0] + ' ' + P[0][1] : '';
    var dx = [], dy = [], m = [], t = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; dy[i] = P[i + 1][1] - P[i][1]; m[i] = dy[i] / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (i = 0; i < n - 1; i++) { if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; } var a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b; if (s > 9) { var k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; } }
    var d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) d += 'C' + (P[i][0] + dx[i] / 3).toFixed(1) + ' ' + (P[i][1] + t[i] * dx[i] / 3).toFixed(1) + ' ' + (P[i + 1][0] - dx[i] / 3).toFixed(1) + ' ' + (P[i + 1][1] - t[i + 1] * dx[i] / 3).toFixed(1) + ' ' + P[i + 1][0].toFixed(1) + ' ' + P[i + 1][1].toFixed(1);
    return d;
  }
  var sid = 0;
  function kivilcim(dizi, renk) {
    var W2 = 160, H2 = 58, n = dizi.length, mx = Math.max.apply(null, dizi.concat([1])), id = 'cgsp' + (++sid);
    var P = dizi.map(function (v, i) { return [n > 1 ? i / (n - 1) * W2 : W2 / 2, H2 - 6 - v / mx * (H2 - 14)]; }), d = egri(P);
    return '<svg class="sp" viewBox="0 0 ' + W2 + ' ' + H2 + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + renk + ';stop-opacity:.38"/><stop offset="1" style="stop-color:' + renk + ';stop-opacity:0"/></linearGradient></defs>' +
      (d ? '<path d="' + d + 'L' + W2 + ' ' + H2 + 'L0 ' + H2 + 'Z" style="fill:url(#' + id + ')"/><path d="' + d + '" style="fill:none;stroke:' + renk + ';stroke-width:2;vector-effect:non-scaling-stroke"/>' : '') + '</svg>';
  }

  /* ---------------- Genel bakış ---------------- */
  var DURUM = { gun: +ls.al(DONEM_K, 30) || 30, gizli: {}, akis: 'hepsi' };
  if ([7, 30, 90].indexOf(DURUM.gun) < 0) DURUM.gun = 30;
  function selam() { var h = new Date().getHours(); return h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : h < 22 ? 'İyi akşamlar' : 'İyi geceler'; }

  A.VIEWS.overview = async function (m) {
    var o = (A.refreshCounts && await A.refreshCounts()) || await A.rpc('admin_overview'), d = null, eksik = false;
    try { d = await A.rpc('admin_dashboard', { p_gun: DURUM.gun }); } catch (e) { eksik = /admin_dashboard|does not exist|not find|schema cache|PGRST202/i.test(String((e && (e.message || e.code)) || e)); if (!eksik) throw e; }
    if (!d) d = eskiVeri(o);
    ciz(m, o, d, eksik);
  };
  /* admin_dashboard yoksa: admin_overview'dan 30 günlük sınırlı görünüm */
  function eskiVeri(o) { return { gun: 30, eski: true, seri: (o.series || []).map(function (s) { return { d: s.d, kayit: s.signups, belge: s.docs, ozet: s.cards, sinav: 0, aktif: 0 }; }) }; }

  function ciz(m, o, d, eksik) {
    var g = d.eski ? d.seri.length : d.gun, seri = d.seri || [], simdi = seri.slice(-g), once = d.eski ? [] : seri.slice(0, Math.max(0, seri.length - g));
    var c = (A.counts && A.counts()) || {}, ad = ((A.me && A.me() || {}).name || '').split(/\s+/)[0];
    var ort = function (a, k) { return a.length ? topla(a, k) / a.length : 0; };
    var kart = function (k, baslik, deger, alt, git, ik, renk, dizi, deg) {
      return '<div class="cg-k cg-kpi" data-go="' + git + '" role="button" tabindex="0" style="--r1:' + renk + '"><span class="k"><i>' + svg(ik) + '</i>' + X(baslik) + '</span>' +
        '<span class="v" data-say="' + deger + '"' + (String(deger).indexOf('.') >= 0 ? ' data-ond="1"' : '') + '>0</span>' + (deg ? '<span class="d ' + deg.s + '" title="önceki ' + g + ' güne göre">' + deg.t + '</span>' : '') + '<span class="s">' + alt + '</span>' + kivilcim(dizi, renk) + '</div>';
    };
    var aktOrt = ort(simdi, 'aktif'), aktOnce = ort(once, 'aktif');
    var ust = '<div class="cg-ust"><div><h2 class="cg-selam">' + selam() + (ad ? ', <em>' + X(ad) + '</em>' : '') + '</h2><p class="cg-alt">' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · son ' + g + ' gün' + (d.eski ? '' : ', önceki ' + g + ' günle karşılaştırmalı') + '</p></div>' +
      '<div class="cg-donem" role="group" aria-label="Dönem">' + [7, 30, 90].map(function (x) { return '<button type="button" data-donem="' + x + '" aria-pressed="' + (x === DURUM.gun) + '"' + (d.eski && x !== 30 ? ' disabled title="admin_dashboard kurulunca"' : '') + '>' + x + ' gün</button>'; }).join('') + '</div></div>';
    var not = eksik ? '<div class="cg-not">' + svg('isle') + '<div><b>Yeni grafiklerin verisi henüz kurulmamış.</b> Etkinleşme hunisi, aktiflik halkası, modül kullanımı, ısı haritası, son hareketler ve sistem sağlığı için <code>supabase/migrations/20261221_admin_dashboard.sql</code> dosyasını Supabase SQL Editor\'da çalıştır (yalnız okuyan bir fonksiyon ekler). O zamana kadar son 30 günlük özet gösteriliyor.</div></div>' : '';
    var kpi = '<div class="cg-sat cg-s4">' +
      kart('kayit', 'Yeni kayıt', topla(simdi, 'kayit'), 'toplam ' + NF(o.users_total) + ' öğrenci', 'users', 'kayit', RENK.kayit, simdi.map(function (x) { return x.kayit; }), d.eski ? null : degisim(topla(simdi, 'kayit'), topla(once, 'kayit'))) +
      (d.eski ? kart('aktif', 'Aktif (7 gün)', o.active_7d, NF(o.active_today) + ' bugün', 'users', 'aktif', RENK.aktif, [], null)
        : kart('aktif', 'Günlük aktif (ort.)', Math.round(aktOrt * 10) / 10, 'bugün ' + NF(o.active_today) + ' · son 7 günde ' + NF(o.active_7d), 'users', 'aktif', RENK.aktif, simdi.map(function (x) { return x.aktif; }), degisim(aktOrt, aktOnce))) +
      kart('belge', 'Yüklenen belge', topla(simdi, 'belge'), 'toplam ' + NF(o.docs_total) + (o.docs_stuck ? ' · <b style="color:var(--red)">' + o.docs_stuck + ' takılı</b>' : ''), 'content', 'belge', RENK.belge, simdi.map(function (x) { return x.belge; }), d.eski ? null : degisim(topla(simdi, 'belge'), topla(once, 'belge'))) +
      kart('ozet', 'Özet kartı', topla(simdi, 'ozet'), NF(o.cards_shared) + ' kart bölüm akışında', 'content', 'ozet', RENK.ozet, simdi.map(function (x) { return x.ozet; }), d.eski ? null : degisim(topla(simdi, 'ozet'), topla(once, 'ozet'))) + '</div>';
    var mini = '<div class="cg-mini">' +
      (d.eski ? '' : '<span><small>Sınav denemesi</small><b>' + NF(topla(simdi, 'sinav')) + '</b></span>') +
      '<span><small>Bu ay özetlenen sayfa</small><b>' + NF(o.pages_month) + '</b></span>' +
      '<a href="#users" data-go="users"><small>Google ile gelen</small><b>' + NF(o.google_users) + '</b></a>' +
      '<a href="#users" data-go="users"><small>Profili eksik</small><b>' + NF(o.incomplete) + '</b></a>' +
      '<a href="#reports" data-go="reports"><small>Açık şikâyet</small><b>' + NF(o.open_reports) + '</b></a>' +
      '<a href="#inbox" data-go="inbox"><small>Okunmamış mesaj</small><b>' + NF(o.unread_messages) + '</b></a></div>';
    var anahtarlar = d.eski ? ['kayit', 'belge', 'ozet'] : ['kayit', 'aktif', 'belge', 'ozet', 'sinav'];
    var alan = '<div class="cg-k cg-alan"><h2>Hareket</h2><p class="sub">Günlük ' + anahtarlar.map(function (k) { return AD[k].toLocaleLowerCase('tr'); }).join(', ') + '</p><div class="cg-alan-ic" style="position:relative">' + alanSvg(simdi, anahtarlar) + '</div>' +
      '<div class="cg-lej" role="group" aria-label="Seriler">' + anahtarlar.map(function (k) { return '<button type="button" data-seri="' + k + '" aria-pressed="' + !DURUM.gizli[k] + '" style="--r1:' + RENK[k] + '"><i></i>' + AD[k] + ' <b>' + NF(topla(simdi, k)) + '</b></button>'; }).join('') + '</div></div>';
    var sag = d.eski ? bolumKart(o) : halka(d.aktiflik || {}, o.users_total);
    var html = '<div class="cg">' + ust + not + kpi + mini + '<div class="cg-sat cg-s21">' + alan + sag + '</div>';
    if (!d.eski) {
      html += '<div class="cg-sat cg-s11">' + huni(d.huni || {}) + modul(d.modul || [], g) + '</div>' +
        '<div class="cg-sat cg-s21">' + isi(d.isi || []) + saglik(d.saglik || {}, c, o) + '</div>' +
        '<div class="cg-sat cg-s21">' + akis(d.akis || []) + bolumKart(o) + '</div>';
    } else html += '<div class="cg-sat cg-s11">' + saglik({}, c, o) + '</div>';
    m.innerHTML = html + '</div>';
    baglaGenel(m, simdi, anahtarlar, d);
  }

  /* alan grafiği */
  function alanSvg(dizi, anahtarlar) {
    var W2 = 760, H2 = 250, L = 34, R = 10, T = 14, B = 28, n = dizi.length || 1;
    var acik = anahtarlar.filter(function (k) { return !DURUM.gizli[k]; });
    var mx = Math.max(1, Math.max.apply(null, dizi.map(function (s) { return Math.max.apply(null, acik.map(function (k) { return +s[k] || 0; }).concat([0])); })));
    var adim = Math.max(1, Math.ceil(mx / 4)), ust = adim * 4;
    var x = function (i) { return L + (n > 1 ? i / (n - 1) : .5) * (W2 - L - R); }, y = function (v) { return T + (H2 - T - B) * (1 - v / ust); };
    var izg = ''; for (var i = 0; i <= 4; i++) { var gy = y(i * adim); izg += '<line x1="' + L + '" x2="' + (W2 - R) + '" y1="' + gy + '" y2="' + gy + '"/><text x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + NF(i * adim) + '</text>'; }
    var her = Math.max(1, Math.round(n / 7)), eks = dizi.map(function (s, i) { return (i % her === 0 && n - 1 - i >= her * .6) || i === n - 1 ? '<text x="' + x(i) + '" y="' + (H2 - 8) + '" text-anchor="middle">' + tarih(s.d) + '</text>' : ''; }).join('');
    var defs = '', yol = '';
    acik.forEach(function (k) {
      var id = 'cga' + (++sid), P = dizi.map(function (s, i) { return [x(i), y(+s[k] || 0)]; }), e = egri(P);
      defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + RENK[k] + ';stop-opacity:.32"/><stop offset="1" style="stop-color:' + RENK[k] + ';stop-opacity:0"/></linearGradient>';
      yol += '<path d="' + e + 'L' + x(n - 1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z" style="fill:url(#' + id + ')"/><path class="cg-cizgi" d="' + e + '" style="fill:none;stroke:' + RENK[k] + ';stroke-width:2.4;stroke-linecap:round;filter:drop-shadow(0 0 6px ' + RENK[k] + ')"/>';
    });
    return '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="Son ' + n + ' günün günlük sayıları"><defs>' + defs + '</defs><g class="izg">' + izg + '</g><g class="eks">' + eks + '</g>' + yol +
      '<line class="cg-imlec" x1="0" x2="0" y1="' + T + '" y2="' + y(0) + '" style="stroke:var(--ink2);stroke-dasharray:3 4;opacity:0"/><rect class="cg-ort" x="' + L + '" y="' + T + '" width="' + (W2 - L - R) + '" height="' + (H2 - T - B) + '" fill="transparent"/></svg>';
  }

  /* aktiflik halkası */
  function halka(a, toplam) {
    var P = [['bugun', 'Bugün', 'var(--c5)'], ['hafta', 'Son 7 gün', 'var(--c2)'], ['ay', 'Son 30 gün', 'var(--c1)'], ['uyuyan', '30 günden uzun', 'var(--c4)'], ['hic', 'Hiç girmedi', 'rgba(150,160,200,.45)']];
    var T2 = P.reduce(function (t, p) { return t + (+a[p[0]] || 0); }, 0) || 1, r = 64, C = 2 * Math.PI * r, bas = 0;
    var dil = P.map(function (p) { var v = +a[p[0]] || 0, u = v / T2 * C; var s = '<circle cx="85" cy="85" r="' + r + '" style="fill:none;stroke:' + p[2] + ';stroke-width:18;stroke-dasharray:' + Math.max(0, u - 2).toFixed(1) + ' ' + C.toFixed(1) + ';stroke-dashoffset:' + (-bas).toFixed(1) + '" transform="rotate(-90 85 85)"><title>' + p[1] + ': ' + v + '</title></circle>'; bas += u; return s; }).join('');
    var aktif = (+a.bugun || 0) + (+a.hafta || 0) + (+a.ay || 0);
    return '<div class="cg-k"><h2>Aktiflik</h2><p class="sub">Öğrencilerin son girişine göre</p><div class="cg-halka"><svg viewBox="0 0 170 170" role="img" aria-label="Aktiflik dağılımı"><circle cx="85" cy="85" r="' + r + '" style="fill:none;stroke:rgba(127,127,160,.12);stroke-width:18"/>' + dil +
      '<text x="85" y="84" text-anchor="middle" class="orta">' + Math.round(aktif / T2 * 100) + '%</text><text x="85" y="104" text-anchor="middle" class="orta2">30 günde aktif</text></svg>' +
      '<ul class="cg-lis">' + P.map(function (p) { var v = +a[p[0]] || 0; return '<li style="--r1:' + p[2] + '"><i></i><span>' + p[1] + '</span><b>' + NF(v) + '<small>%' + Math.round(v / T2 * 100) + '</small></b></li>'; }).join('') + '</ul></div></div>';
  }
  /* etkinleşme hunisi */
  function huni(h) {
    var S = [['kayit', 'Kayıt oldu'], ['profil', 'Profilini tamamladı'], ['belge', 'İlk belgesini yükledi'], ['ozet', 'İlk özet kartını aldı'], ['sinav', 'İlk sınavını çözdü']], k0 = +h.kayit || 0;
    return '<div class="cg-k"><h2>Etkinleşme hunisi</h2><p class="sub">Kayıttan ilk sınava: her adıma ulaşan öğrenci</p><div class="cg-huni">' + S.map(function (s, i) {
      var v = +h[s[0]] || 0, onc = i ? +h[S[i - 1][0]] || 0 : v, oran = k0 ? v / k0 * 100 : 0, gecis = onc ? Math.round(v / onc * 100) : 0;
      return '<div class="cg-h"><span>' + s[1] + '</span><span class="t"><i data-w="' + oran.toFixed(1) + '" style="opacity:' + (1 - i * .12) + '"></i><span>' + NF(v) + '</span></span><em>' + (i ? '<b>%' + gecis + '</b><span class="kayip">−' + NF(Math.max(0, onc - v)) + '</span>' : '<b>%100</b>tabanı') + '</em></div>';
    }).join('') + '</div></div>';
  }
  /* modül kullanımı */
  function modul(L, g) {
    var mx = Math.max(1, Math.max.apply(null, L.map(function (x) { return +x.n || 0; }).concat([0])));
    var dolu = L.filter(function (x) { return x.n || x.once; });
    return '<div class="cg-k"><h2>Modül kullanımı</h2><p class="sub">Son ' + g + ' gündeki işlem sayısı · önceki döneme göre</p><div class="cg-mod">' + (dolu.length ? dolu.map(function (x, i) {
      var dg = degisim(+x.n || 0, +x.once || 0);
      return '<div class="cg-m" style="--r1:' + MODUL_RENK[i % MODUL_RENK.length] + '" title="' + X((MODUL[x.k] || x.k) + ': ' + x.n + ' işlem, ' + (x.kisi || 0) + ' kişi') + '"><span>' + X(MODUL[x.k] || x.k) + '</span><span class="t"><i data-w="' + ((+x.n || 0) / mx * 100).toFixed(1) + '"></i></span><b>' + NF(x.n) + '</b><small class="' + dg.s + '">' + dg.t + '</small></div>';
    }).join('') : '<div class="cg-bos">Bu dönemde işlem yok.</div>') + '</div></div>';
  }
  /* gün × saat ısı haritası */
  function isi(L) {
    var M = {}, mx = 0, enc = null; L.forEach(function (x) { M[x.g + '-' + x.s] = +x.n || 0; if (x.n > mx) { mx = x.n; enc = x; } });
    var h = '<span></span>' + Array.from({ length: 24 }, function (_, s) { return '<span>' + (s % 3 === 0 ? s : '') + '</span>'; }).join('');
    for (var g = 1; g <= 7; g++) { h += '<b>' + GUNLER[g - 1] + '</b>'; for (var s = 0; s < 24; s++) { var v = M[g + '-' + s] || 0, a = mx ? v / mx : 0; h += '<i title="' + GUN_UZUN[g - 1] + ' ' + (s < 10 ? '0' : '') + s + ':00 · ' + v + ' işlem"' + (v ? ' style="background:color-mix(in srgb,var(--c1) ' + Math.round(15 + a * 85) + '%,transparent);box-shadow:' + (a > .6 ? '0 0 10px color-mix(in srgb,var(--c1) 60%,transparent)' : 'none') + '"' : '') + '></i>'; } }
    return '<div class="cg-k"><h2>Ne zaman çalışıyorlar?</h2><p class="sub">Son 90 gün · kayıt, belge, özet, sınav, sunum ve çalışma işlemleri (Türkiye saati)</p><div class="cg-isi" role="img" aria-label="Haftanın günü ve saate göre etkinlik">' + h + '</div>' +
      '<div class="cg-isi-alt"><span>' + (enc ? 'En yoğun: <b>' + GUN_UZUN[enc.g - 1] + ' ' + (enc.s < 10 ? '0' : '') + enc.s + ':00</b> · bildirim ve duyuru için iyi saat' : 'Henüz veri yok.') + '</span><span class="cg-isi-olc">az ' + [15, 40, 65, 100].map(function (p) { return '<i style="background:color-mix(in srgb,var(--c1) ' + p + '%,transparent)"></i>'; }).join('') + ' çok</span></div></div>';
  }
  /* sistem sağlığı */
  function saglik(s, c, o) {
    var L = [
      ['Takılı belge (30 dk+)', s.belge_takili != null ? s.belge_takili : o.docs_stuck, 'kirmizi', 'content'],
      ['Hatalı bildirim (24 sa)', s.push_hata_24s, 'kirmizi', 'push'],
      ['Gecikmiş bildirim kuyruğu', s.push_bekleyen, 'sari', 'push'],
      ['Okunmamış canlı destek', c.support_unread, 'sari', 'support'],
      ['Açık şikâyet', c.open_reports != null ? c.open_reports : o.open_reports, 'sari', 'reports'],
      ['Açık test hatası', c.test_open_hata, 'sari', 'test'],
      ['Gecikmiş görev', c.gorev_gecikti, 'sari', 'gorev'],
      ['Bekleyen Kids isteği', c.kids_istek, 'sari', 'kids'],
      ['İşlenmekte olan belge', s.belge_islenen, 'bilgi', 'content']
    ].filter(function (x) { return x[1] != null; });
    var kotu = L.filter(function (x) { return x[2] === 'kirmizi' && x[1] > 0; }).length, dikkat = L.filter(function (x) { return x[2] === 'sari' && x[1] > 0; }).length;
    var oz = kotu ? ['kotu', kotu + ' kritik uyarı var'] : dikkat ? ['dikkat', dikkat + ' konu ilgini bekliyor'] : ['iyi', 'Her şey yolunda'];
    return '<div class="cg-k"><h2>Sistem sağlığı</h2><p class="sub">Kuyruklar, hatalar ve bekleyen işler</p><p class="cg-sag-ozet ' + oz[0] + '">' + oz[1] + '</p><ul class="cg-sag-l">' + L.map(function (x) {
      var v = +x[1] || 0, cls = !v ? '' : x[2] === 'kirmizi' ? 'kirmizi' : x[2] === 'sari' ? 'sari' : '';
      return '<li class="go" data-go="' + x[3] + '" role="button" tabindex="0"><span class="isik ' + cls + '"></span><span>' + x[0] + '</span><b>' + NF(v) + '</b></li>';
    }).join('') + '</ul></div>';
  }
  /* son hareketler */
  var AKIS = { kayit: ['Yeni kayıt', 'kayit', 'var(--c1)'], belge: ['Belge yükledi', 'belge', 'var(--c4)'], sinav: ['Sınav çözdü', 'sinav', 'var(--c5)'], yonetim: ['Yönetici işlemi', 'yonetim', 'var(--c2)'], destek: ['Canlı destek', 'destek', 'var(--c3)'], iletisim: ['İletişim formu', 'iletisim', 'var(--c6)'] };
  function akis(L) {
    var suz = [['hepsi', 'Tümü'], ['kayit', 'Kayıt'], ['belge', 'Belge'], ['sinav', 'Sınav'], ['yonetim', 'Yönetim'], ['destek', 'Destek']];
    return '<div class="cg-k"><h2>Son hareketler</h2><p class="sub">Panelin canlı akışı</p><div class="cg-suz" role="group" aria-label="Süz">' + suz.map(function (x) { return '<button type="button" data-akis="' + x[0] + '" aria-pressed="' + (DURUM.akis === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<ul class="cg-akis">' + (L.length ? L.map(function (a) {
        var t = AKIS[a.tur] || ['Olay', 'isle', 'var(--c2)'], gizle = DURUM.akis !== 'hepsi' && !(DURUM.akis === a.tur || (DURUM.akis === 'destek' && a.tur === 'iletisim'));
        return '<li data-tur="' + X(a.tur) + '" data-ref="' + X(a.ref || '') + '"' + (gizle ? ' hidden' : '') + ' style="--r1:' + t[2] + '"' + (a.ref || a.tur === 'yonetim' ? ' role="button" tabindex="0" class="go"' : '') + '><span class="ik">' + svg(t[1]) + '</span><span><b>' + X(a.kim || '—') + '</b><small>' + X(t[0]) + (a.ne ? ' · ' + X(a.tur === 'kayit' ? A.dept ? A.dept(a.ne) : a.ne : a.ne) : '') + '</small></span><time datetime="' + X(a.t) + '">' + X(A.AGO(a.t)) + '</time></li>';
      }).join('') : '<li class="cg-bos">Henüz hareket yok.</li>') + '</ul></div>';
  }
  function bolumKart(o) {
    var tot = Math.max(1, o.users_total);
    return '<div class="cg-k"><h2>Bölümlere göre öğrenci</h2><p class="sub">' + NF(o.users_total) + ' öğrenci</p><div class="bars">' + (o.by_department || []).map(function (b) { var ad2 = A.dept ? A.dept(b.d === '(seçilmedi)' ? '' : b.d) : b.d; return '<div class="bar"><span title="' + X(ad2) + '">' + X(ad2) + '</span><span class="t"><i data-w="' + Math.round(b.n / tot * 100) + '"></i></span><b>' + b.n + '</b></div>'; }).join('') + '</div></div>';
  }

  function baglaGenel(m, simdi, anahtarlar, d) {
    requestAnimationFrame(function () {
      $$('[data-w]', m).forEach(function (el) { el.style.width = el.getAttribute('data-w') + '%'; });
      $$('[data-say]', m).forEach(function (el) {
        var to = +el.getAttribute('data-say'), ond = el.hasAttribute('data-ond'), yaz = function (v) { el.textContent = ond ? v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : NF(Math.round(v)); };
        if (sakin()) { yaz(to); return; } var t0 = performance.now(); (function f(t) { var p = Math.min(1, (t - t0) / 800); yaz(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
      });
    });
    $$('[data-donem]', m).forEach(function (b) { b.addEventListener('click', function () { DURUM.gun = +b.getAttribute('data-donem'); ls.yaz(DONEM_K, DURUM.gun); A.go('overview'); }); });
    $$('[data-seri]', m).forEach(function (b) { b.addEventListener('click', function () {
      var k = b.getAttribute('data-seri'); DURUM.gizli[k] = !DURUM.gizli[k]; if (anahtarlar.every(function (x) { return DURUM.gizli[x]; })) DURUM.gizli[k] = false;
      b.setAttribute('aria-pressed', String(!DURUM.gizli[k])); var ic = $('.cg-alan-ic', m); ic.innerHTML = alanSvg(simdi, anahtarlar); ipucu(ic, simdi, anahtarlar);
    }); });
    var ic = $('.cg-alan-ic', m); if (ic) ipucu(ic, simdi, anahtarlar);
    $$('[data-akis]', m).forEach(function (b) { b.addEventListener('click', function () {
      DURUM.akis = b.getAttribute('data-akis'); $$('[data-akis]', m).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $$('.cg-akis li[data-tur]', m).forEach(function (li) { var t = li.getAttribute('data-tur'); li.hidden = !(DURUM.akis === 'hepsi' || DURUM.akis === t || (DURUM.akis === 'destek' && t === 'iletisim')); });
    }); });
    var ac = function (li) {
      var t = li.getAttribute('data-tur'), r = li.getAttribute('data-ref');
      if ((t === 'kayit' || t === 'belge' || t === 'sinav') && r && A.userDetail) A.userDetail(r);
      else if (t === 'destek') A.go('support'); else if (t === 'iletisim') A.go('inbox'); else if (t === 'yonetim') A.go('audit');
    };
    $$('.cg-akis li.go', m).forEach(function (li) { li.addEventListener('click', function () { ac(li); }); li.addEventListener('keydown', function (e) { if (e.key === 'Enter') ac(li); }); });
    $$('[role=button][data-go]', m).forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.go(el.getAttribute('data-go')); } }); });
  }
  function ipucu(ic, dizi, anahtarlar) {
    var svgEl = $('svg', ic), ort = $('.cg-ort', ic), im = $('.cg-imlec', ic); if (!svgEl || !ort) return;
    var kutu = D.createElement('div'); kutu.className = 'cg-ipucu'; kutu.hidden = true; ic.appendChild(kutu);
    var n = dizi.length, L = 34, R = 10, W2 = 760;
    var goster = function (e) {
      var r = svgEl.getBoundingClientRect(), olc = W2 / r.width, vx = (e.clientX - r.left) * olc, i = Math.round((vx - L) / (W2 - L - R) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i)); var s = dizi[i]; if (!s) return; var px = L + (n > 1 ? i / (n - 1) : .5) * (W2 - L - R);
      im.setAttribute('x1', px); im.setAttribute('x2', px); im.style.opacity = '.6';
      kutu.innerHTML = '<b>' + tarih(s.d, true) + '</b>' + anahtarlar.filter(function (k) { return !DURUM.gizli[k]; }).map(function (k) { return '<div><i style="background:' + RENK[k] + '"></i>' + AD[k] + ': <b style="display:inline">' + NF(s[k]) + '</b></div>'; }).join('');
      kutu.hidden = false; kutu.style.left = (px / olc) + 'px'; kutu.style.top = Math.max(60, e.clientY - r.top) + 'px';
    };
    ort.addEventListener('mousemove', goster); ort.addEventListener('mouseleave', function () { kutu.hidden = true; im.style.opacity = '0'; });
  }

  /* ---------------- komut paleti ---------------- */
  var PAL = null;
  function paletAc() {
    if (PAL) return; var onceOdak = D.activeElement;
    var nav = (A.NAV || []).filter(function (n) { return n.k && (!A.finOnly || !A.finOnly() || { finans: 1, ekip: 1, gorev: 1 }[n.k]); });
    var ISLEM = [['tema', 'Temayı değiştir (cam / kâğıt)', 'gunes', temaDegis], ['yenile', 'Verileri yenile', 'aktif', function () { var b = $('#btn-refresh'); if (b) b.click(); }], ['panel', 'Öğrenci paneline git', 'isle', function () { location.href = 'dashboard.html'; }]];
    var k = D.createElement('div'); k.className = 'kp'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', 'Ara ve git');
    k.innerHTML = '<div class="kp-k"><input type="search" placeholder="Sayfa, işlem ya da öğrenci (ad, e-posta)…" aria-label="Ara" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="kp-l"><ul class="kp-l" id="kp-l" role="listbox"></ul><div class="kp-alt"><span><kbd>↑</kbd><kbd>↓</kbd> seç</span><span><kbd>Enter</kbd> aç</span><span><kbd>Esc</kbd> kapat</span></div></div>';
    D.body.appendChild(k); PAL = k;
    var inp = $('input', k), ul = $('ul', k), sec = 0, ogeler = [], kisiler = [], zaman = 0, son = '';
    var kapat = function () { if (!PAL) return; PAL.remove(); PAL = null; D.removeEventListener('keydown', tus, true); if (onceOdak && onceOdak.focus) try { onceOdak.focus(); } catch (e) { /* yok */ } };
    var norm = function (s) { return String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); };
    var ciz2 = function () {
      var q = norm(inp.value.trim());
      var sayfa = nav.filter(function (n) { return !q || norm(n.t).indexOf(q) >= 0 || norm(n.k).indexOf(q) >= 0; }).map(function (n) { return { g: 'Sayfalar', ad: n.t, alt: '', ik: '<svg viewBox="0 0 24 24" aria-hidden="true">' + ((A.IC || {})[n.k] || '') + '</svg>', f: function () { A.go(n.k); } }; });
      var isl = ISLEM.filter(function (x) { return !q || norm(x[1]).indexOf(q) >= 0; }).map(function (x) { return { g: 'İşlemler', ad: x[1], alt: '', ik: svg(x[2]), f: x[3] }; });
      var kis = kisiler.map(function (u) { return { g: 'Öğrenciler', ad: u.full_name || '(adsız)', alt: u.email || '', ik: svg('kayit'), f: function () { if (A.userDetail) A.userDetail(u.id); } }; });
      ogeler = sayfa.concat(isl, kis); sec = Math.min(sec, Math.max(0, ogeler.length - 1));
      var g0 = ''; ul.innerHTML = ogeler.length ? ogeler.map(function (o, i) { var b = o.g !== g0 ? '<li class="g" role="presentation">' + o.g + '</li>' : ''; g0 = o.g; return b + '<li role="presentation"><button type="button" role="option" data-i="' + i + '" aria-selected="' + (i === sec) + '">' + o.ik + '<span>' + X(o.ad) + (o.alt ? ' <small>' + X(o.alt) + '</small>' : '') + '</span><small>' + (i === sec ? '↵' : '') + '</small></button></li>'; }).join('') : '<li class="cg-bos">Sonuç yok' + (q.length >= 2 ? ' · öğrenciler aranıyor…' : '') + '</li>';
      $$('button[data-i]', ul).forEach(function (b) { b.addEventListener('click', function () { calistir(+b.getAttribute('data-i')); }); b.addEventListener('mousemove', function () { if (sec !== +b.getAttribute('data-i')) { sec = +b.getAttribute('data-i'); ciz2(); } }); });
      var s2 = $('[aria-selected=true]', ul); if (s2) s2.scrollIntoView({ block: 'nearest' });
    };
    var calistir = function (i) { var o = ogeler[i]; if (!o) return; kapat(); o.f(); };
    var ara = function () {
      clearTimeout(zaman); var q = inp.value.trim();
      if (q.length < 2 || (A.finOnly && A.finOnly())) { kisiler = []; ciz2(); return; }
      zaman = setTimeout(async function () { son = q; try { var r = await A.rpc('admin_users', { p_q: q, p_dept: '', p_provider: '', p_status: '', p_limit: 6, p_offset: 0 }); if (son === q && PAL) { kisiler = (r && r.rows) || []; ciz2(); } } catch (e) { /* arama yoksa sayfa/işlem yeter */ } }, 220);
    };
    var tus = function (e) {
      if (!PAL) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sec = Math.min(ogeler.length - 1, sec + 1); ciz2(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sec = Math.max(0, sec - 1); ciz2(); }
      else if (e.key === 'Enter') { e.preventDefault(); calistir(sec); }
      else if (e.key === 'Tab') { e.preventDefault(); inp.focus(); }
    };
    inp.addEventListener('input', function () { sec = 0; ciz2(); ara(); });
    k.addEventListener('mousedown', function (e) { if (e.target === k) kapat(); });
    D.addEventListener('keydown', tus, true); ciz2(); setTimeout(function () { inp.focus(); }, 20);
  }
  D.addEventListener('keydown', function (e) {
    if (PAL) return; var t = e.target, yazi = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) || (e.key === '/' && !yazi)) {
      if ($('#app') && $('#app').hidden) return; e.preventDefault(); paletAc();
    }
  });
  A.cam = { tema: tema, temaDegis: temaDegis, paletAc: paletAc, egri: egri, degisim: degisim, eskiVeri: eskiVeri };
})();
