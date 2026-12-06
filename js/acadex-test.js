/* ==========================================================================
   ACADEX TEST — uygulama içi "Bildir" düğmesi (js/acadex-test.js) · 24.10.2026
   Yalnızca Test Paneli ekibi (tp_members) görür. Uygulamadan çıkmadan hata /
   tasarım eksiği / öneri kaydı açar; sayfa, cihaz, tarayıcı, ekran boyutu ve
   adres kendiliğinden yazılır. Kayıtlar acadex.com.tr/panel'e düşer.
   Veri ve yetki: supabase tp_items + "test-panel" deposu (test-paneli.sql).
   Tablo yoksa ya da kullanıcı ekipte değilse hiçbir şey çizmez.
   27.11.2026:
   - "Kim bildiriyor?": ekipten kişi seçilir (cihaz hatırlar). Kayıt panelde o kişinin adıyla
     görünür (tp_items.reporter_email); gönderen hesap author_email'de kalır. Cihazı paylaşan test
     ekibi (Şevval, Şükrü'nün tabletinde) artık kendi adıyla bildirir.
   - Gönderirken o anki oturum okunur ve tazelenir. Eskiden sayfa açılırken alınan kullanıcı
     kullanılıyordu; tarayıcıda hesap değişmiş ya da oturum düşmüşse görüntü yanlış klasöre
     gidiyor, depo "new row violates row-level security policy" diyerek reddediyordu ve
     görüntü yüklenemeyince BÜTÜN kayıt kayboluyordu.
   - Hatalar Türkçe ve ne yapılacağını söyler.
   02.12.2026 (#100; test ekibi: "düğme bazen kayboluyor", "telefonda/tablette hiç çıkmıyor", "giden her kayıt panele düşsün"):
   - Düğme her katmanın üstünde (BUTON_Z): MedLab/Kids tam ekran katmanları, pencereler artık örtmez. Bir şeyi
     örterse testçi düğmeyi sürükleyip kenara taşır; yer cihazda hatırlanır (LS_YER), ekran dönünce ekrana sığdırılır.
   - Açılış tek denemelik değil: Supabase kütüphanesi geç yüklenirse, oturum o an okunamazsa ya da ağ yoksa
     yeniden denenir (yeniden()); oturum açılınca / bağlantı gelince / sekmeye dönünce yine bakılır. Bu cihazda
     daha önce doğrulanmış ekip üyesine düğme ağ beklemeden çıkar (LS_EKIP); sunucu "ekipte değil" derse kalkar.
   - Bekçi (bekci): sayfa düğmeyi DOM'dan silerse ya da stil kaybolursa geri koyar.
   - Kaydın kimliği (id) cihazda verilir; yeniden gönderimde ikinci kopya açılmaz ("duplicate key" = zaten gitti).
   08.12.2026 (20261208_test_paneli_3.sql; göç çalışmadan da çalışır, yeni alanları atıp dener):
   - Kayıt önce cihaza yazılır (IndexedDB, görüntüsüyle), sonra gönderilir, gidince silinir. Pencereyi kapatmak,
     sekmeyi kapatmak, bağlantının kopması kaydı kaybettirmez; görüntüler de kalır (eskiden localStorage dolunca sessizce atılıyordu).
   - Kimlik tp_items.id ve client_id'ye birlikte yazılır. #100 sürümünün localStorage'da (axt-kuyruk) bıraktığı bekleyen kayıtlar
     AYNI kimlikle IndexedDB'ye taşınır (eskiyiTasi); axt-ekip ve axt-yer biçimleri #100 ile aynıdır.
   - Gönderim kendi formuna bağlı (f): o sırada açılan ikinci form ezilmez, görüntüler karışmaz. 25/60 sn zaman aşımı.
   - Sunucunun reddettiği kayıt arkasındakileri tutmaz; bekleyenler pencerede görünür, silinir, yeniden denenir.
   - Esc, × ya da dışarı dokunmak yazılanı silmez: taslak kalır ("Temizle" siler).
   - Pencere <dialog>: odak içeride kalır; açık başka diyaloğun üstüne de çıkar (o diyaloğun içine küçük düğme konur).
   - Düğme küçük ve sürüklenir (yeri hatırlanır); özet kartı açıkken ve sınav salonunda da var.
   - Teknik kayıt: son JS hataları, başarısız istekler, açık kart/sınav/lab (yalnız ekipte toplanır; e-posta, anahtar, sorgu ayıklanır).
   - Önem, benzer açık kayıt + "bende de oluyor", görüntü üstüne çizme/karartma (js/acadex-test-ciz.js).
   - Benzer kayıt: pencere açılınca o sayfanın açık kayıtları; yazdıkça başlık + açıklamaya göre (benzerler).
   Öteki sayfalar (CAD, Atölye, Formulo, Acadingo, tanıtım, yeni sekmede lab): js/acadex-test-yukle.js.
   ========================================================================== */
(function () {
  'use strict';
  if (window.acadexTest) return;
  var BUCKET = 'test-panel';
  /* adresler bu dosyanın yerinden: Kids (/kids/) ve alt klasörlerde de doğru */
  var TABAN = (document.currentScript && document.currentScript.src) || new URL('/js/acadex-test.js', location.href).href;
  var PANEL_URL = new URL('../panel.html', TABAN).href;
  var TAB_PAGE = { home: 'Bugün', planner: 'Çalışma planlayıcı', notebook: 'Çalışma defteri', cards: 'Bilgi kartları', sourcehub: 'Kaynakla çalış', studylab: 'Study Lab', medlab: 'MedLab', finans: 'Acadex Finans', docs: 'Belgelerim', feed: 'Bölüm akışı', acadexsunum: 'Acadex sunum', exams: 'Sınav platformu', settings: 'Ayarlar', sandbox: 'Genel', 'sandbox-interaction': 'Genel' };
  /* açık lab iframe'i → sayfa adı (labs/<klasör>/) */
  var LAB = { medica: 'Acadex Medica', anatomi: 'Anatomi Lab', fizyo: 'Fizyo Lab', odyoloji: 'Odyoloji Lab', diyet: 'Diyet Lab', dkt: 'DKT Lab', eczacilik: 'Eczacılık Lab', hemsirelik: 'Hemşirelik Lab', depo: 'Cihaz Deposu', finans: 'Acadex Finans', sirket: 'Acadex Şirket', istat: 'Acadex İstatistik', istatistik: 'Acadex İstatistik', farmakope: 'Farmakope', dentis: 'Dentis Lab' };
  var PAGES = ['Bugün', 'Çalışma planlayıcı', 'Çalışma defteri', 'Bilgi kartları', 'Özet kartı', 'Kaynakla çalış', 'Study Lab', 'MedLab', 'Acadex Medica', 'Anatomi Lab', 'Fizyo Lab', 'Odyoloji Lab', 'Diyet Lab', 'DKT Lab', 'Eczacılık Lab', 'Hemşirelik Lab', 'Cihaz Deposu', 'Farmakope', 'Dentis Lab', 'Acadex Finans', 'Acadex Şirket', 'Acadex İstatistik', 'Belgelerim', 'Bölüm akışı', 'Acadex sunum', 'Sınav platformu', 'Ayarlar', 'Acadia', 'Menü / üst bar', 'Genel'];
  var KIND = {
    hata: { l: 'Hata', ph: 'ör. "Çevir" düğmesine basınca kart açılmıyor', f: [['olan', 'Ne oldu?', 'ör. Ekran bir saniye donuyor, kart dönmüyor.'], ['beklenen', 'Ne olmalıydı?', 'ör. Kartın arka yüzü açılmalıydı.']] },
    tasarim: { l: 'Tasarım eksiği', ph: 'ör. Başlık telefonda düğmenin altında kalıyor', f: [['aciklama', 'Ne eksik ya da yanlış görünüyor?', ''], ['olmali', 'Nasıl olmalı? (fikrin varsa)', '']] },
    oneri: { l: 'Öneri', ph: 'ör. Zamanlayıcı bitince ses çalsın', f: [['aciklama', 'Önerin ne?', ''], ['neden', 'Neden işe yarar?', '']] }
  };
  var ONEM = [['dusuk', 'Düşük'], ['normal', 'Normal'], ['yuksek', 'Yüksek'], ['acil', 'Acil']];
  var EN_COK = 6;

  var sb = function () { try { if (supabaseClient) return supabaseClient; } catch (e) {} return window.supabaseClient || null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ME = null, root = null, st = null, EKIP = [], TASLAK = null, BEK = 0;
  var LS_BILDIREN = 'axt-bildiren', LS_KUYRUK = 'axt-kuyruk', LS_TASLAK = 'axt-taslak', LS_YER = 'axt-yer', LS_EKIP = 'axt-ekip';
  var BUTON_Z = 2147482000;   /* sayfadaki her katmanın üstü; Kids test girişi (2147483000) yine üstte */
  var lsAl = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var lsKoy = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var lsSil = function (k) { try { localStorage.removeItem(k); } catch (e) {} };
  var kimlik = function () { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var a = new Uint8Array(16); crypto.getRandomValues(a); a[6] = a[6] & 15 | 64; a[8] = a[8] & 63 | 128; var h = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); };
  var sure = function (p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('timeout')); }, ms); Promise.resolve(p).then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); }); };
  function uye(email) { email = String(email || '').toLowerCase(); for (var i = 0; i < EKIP.length; i++) if (EKIP[i].email === email) return EKIP[i]; return null; }
  function bildiren() { var e = st && st.bildiren || lsAl(LS_BILDIREN, '') || (ME && ME.email); return uye(e) || ME; }
  function gecen(t) { var d = (Date.now() - t) / 1000; return d < 60 ? 'az önce' : d < 3600 ? Math.floor(d / 60) + ' dk önce' : d < 86400 ? Math.floor(d / 3600) + ' sa önce' : Math.floor(d / 86400) + ' gün önce'; }

  /* ag: bağlantı · oturum: yeniden giriş gerekir · red: sunucu bu kaydı kabul etmiyor (arkasındakiler beklemez) */
  var mesaj = function (e) { return String((e && (e.message || e.error_description || e.error)) || e || ''); };
  function hataTuru(e) {
    var m = mesaj(e);
    if (/Failed to fetch|NetworkError|network|Load failed|ERR_INTERNET|timeout|aborted|50[0234]\b/i.test(m)) return 'ag';
    if (/row-level security|permission denied|42501|not authorized|Unauthorized|JWT|jwt|token/i.test(m)) return 'oturum';
    return 'red';
  }
  /* teknik hata → Türkçe, ne yapılacağını söyleyen cümle */
  function turkce(e) {
    var t = hataTuru(e);
    if (t === 'ag') return 'İnternet bağlantısı yok gibi görünüyor ya da sunucu yanıt vermedi. Kayıt bu cihazda bekliyor; bağlantı gelince kendiliğinden gönderilecek.';
    if (t === 'oturum') return 'Oturum doğrulanamadı (bu tarayıcıda giriş süresi dolmuş ya da hesap değişmiş olabilir). Kayıt bu cihazda bekliyor; acadex.com.tr\'de yeniden giriş yapınca kendiliğinden gönderilecek.';
    return 'Sunucu kaydı kabul etmedi: ' + mesaj(e) + '. Kayıt bu cihazda duruyor; "bekleyenler"den yeniden deneyebilir ya da silebilirsin.';
  }

  /* ---------- teknik kayıt ----------
     Dinleyiciler hemen kurulur (açılıştaki hatalar kaçmasın), yalnız bellekte son 15 olay. fetch ve console.error
     sarmalı kullanıcı ekipteyse takılır. E-posta, oturum anahtarı ve adres sorguları ayıklanır; istek gövdesi hiç okunmaz. */
  var OLAY = [];
  function ayikla(s) {
    return String(s == null ? '' : s).replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[anahtar]').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-posta]')
      .replace(/([?&#](?:access_token|refresh_token|token|key|apikey|code|inceleme|paylas)=)[^&\s"']+/gi, '$1…').replace(/\b[0-9a-f]{40,}\b/gi, '[anahtar]');
  }
  function olay(tur, m) {
    m = ayikla(m).replace(/\s+/g, ' ').trim().slice(0, 300); if (!m) return;
    var s = OLAY[OLAY.length - 1]; if (s && s.m === m) { s.n++; s.t = Date.now(); return; }
    OLAY.push({ tur: tur, m: m, t: Date.now(), n: 1 }); if (OLAY.length > 15) OLAY.shift();
  }
  function dinle(w, ad) {
    w.addEventListener('error', function (e) {
      var h = e.target;
      if (h && h !== w && h.tagName) { var u = h.src || h.href || ''; if (u && !/^data:|^blob:/.test(u)) olay('dosya', ad + 'yüklenemedi: ' + u.split('?')[0]); return; }
      olay('js', ad + (e.message || 'hata') + (e.filename ? ' (' + String(e.filename).split('/').pop().split('?')[0] + ':' + e.lineno + ')' : ''));
    }, true);
    w.addEventListener('unhandledrejection', function (e) { olay('js', ad + 'yakalanmamış: ' + mesaj(e.reason)); });
  }
  dinle(window, '');
  /* aynı kökenli lab iframe'lerindeki hatalar */
  document.addEventListener('load', function (e) {
    var f = e.target; if (!f || f.tagName !== 'IFRAME') return;
    try { var w = f.contentWindow; if (!w || w.__axt || !w.location.href || w.location.href === 'about:blank') return; w.__axt = 1; var m = /labs\/(\w+)\//.exec(w.location.pathname); dinle(w, '[' + (m ? m[1] : 'iframe') + '] '); } catch (er) {}
  }, true);
  function sarmala() {
    var f0 = window.fetch;
    if (f0 && !f0.__axt) {
      var f1 = function (g, o) {
        var t0 = Date.now(), u = typeof g === 'string' ? g : (g && (g.url || g.href)) || '', y = String((o && o.method) || (g && g.method) || 'GET').toUpperCase();
        var ad = u.split('?')[0].replace(/^https:\/\/[a-z0-9]+\.supabase\.co/, 'supabase').replace(location.origin, '');
        var p = f0.apply(this, arguments);
        p.then(function (r) { if (r && !r.ok && r.status !== 406) olay('istek', y + ' ' + ad + ' → ' + r.status + ' (' + (Date.now() - t0) + ' ms)'); }, function (e) { if (!e || e.name !== 'AbortError') olay('istek', y + ' ' + ad + ' → ' + mesaj(e)); });
        return p;
      };
      f1.__axt = 1; window.fetch = f1;
    }
    var c0 = console.error;
    if (c0 && !c0.__axt) { var c1 = function () { try { olay('konsol', Array.prototype.map.call(arguments, function (a) { return a instanceof Error ? a.message : typeof a === 'object' ? (a && a.message) || JSON.stringify(a) : String(a); }).join(' ')); } catch (e) {} return c0.apply(console, arguments); }; c1.__axt = 1; console.error = c1; }
  }
  function teknik() {
    var o = { hatalar: OLAY.map(function (x) { return { tur: x.tur, m: x.m + (x.n > 1 ? ' ×' + x.n : ''), once: Math.round((Date.now() - x.t) / 1000) }; }) };
    var d = document.documentElement, v = [];
    Array.prototype.forEach.call(document.scripts, function (s) { var m = /([\w-]+\.js)\?v=([\w.-]+)/.exec(s.src || ''); if (m && /dashboard|acadex-ink|cad|atolye|formulo/.test(m[1]) && v.length < 4) v.push(m[1] + '@' + m[2]); });
    if (v.length) o.surum = v.join(' ');
    o.dil = d.lang || ''; o.tema = d.getAttribute('data-theme') || (document.body.className.match(/\bdark[\w-]*/) || [''])[0] || 'açık'; o.dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    if (navigator.onLine === false) o.cevrimdisi = true;
    try { if (activeModalCardId) o.kart = String(activeModalCardId); } catch (e) {}
    try { if (currentActiveExam && currentActiveExam.id) o.sinav = String(currentActiveExam.id); } catch (e) {}
    return o;
  }

  /* 20.11.2026: Acadex Kids da aynı düğmeyi kullanır (kids/assets/kids-test.js). Kids kendi sayfa
     listesini, o anki sayfayı ve adresi window.ACADEX_TEST_SAYFA ile verir: { liste, bul(), adres() } */
  var DIS = window.ACADEX_TEST_SAYFA || null;
  if (DIS && DIS.liste && DIS.liste.length) PAGES = DIS.liste.slice();
  function labAcik() {
    var L = document.querySelectorAll('iframe[src*="labs/"]');
    for (var i = L.length - 1; i >= 0; i--) {
      var m = /labs\/(\w+)\//.exec(L[i].getAttribute('src') || ''), r = L[i].getBoundingClientRect();
      if (m && LAB[m[1]] && r.width * r.height > innerWidth * innerHeight * .4 && r.bottom > 0 && r.top < innerHeight) return { k: m[1], f: L[i] };
    }
    return null;
  }
  function curPage() {
    if (DIS && DIS.bul) { try { var p = DIS.bul(); if (p) return p; } catch (e) {} }
    if (document.querySelector('#axa-layer .axa.in')) return 'Acadia';
    var r = document.querySelector('.axr-card'); if (r && r.getClientRects().length) return 'Özet kartı';
    var l = labAcik(); if (l) return LAB[l.k];
    var t = 'home'; try { t = currentActiveTab || 'home'; } catch (e) {}
    return TAB_PAGE[t] || 'Genel';
  }
  function adres() {
    var a;
    if (DIS && DIS.adres) { try { a = DIS.adres(); } catch (e) { a = location.pathname + location.hash; } }
    else {
      a = (location.pathname.split('/').pop() || '/') + (function () { try { return currentActiveTab ? '#' + currentActiveTab : location.hash; } catch (e) { return location.hash; } })();
      var l = labAcik(); if (l) { try { var w = l.f.contentWindow.location; a += ' · ' + w.pathname.replace(/^\//, '') + w.search + w.hash; } catch (e) { a += ' · labs/' + l.k; } }
      if (document.body.classList.contains('axs-hall-on')) a += ' · sınav salonu';
    }
    return ayikla(a).slice(0, 300);
  }
  function env() {
    var ua = navigator.userAgent || '', touch = navigator.maxTouchPoints > 1, w = Math.min(screen.width || innerWidth, screen.height || innerHeight);
    var kind = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && touch) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : (/Mobi|iPhone|Android/i.test(ua) || (touch && w < 600)) ? 'telefon' : 'bilgisayar';
    var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    var br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
    return { kind: kind, ortam: [os, br].filter(Boolean).join(' · '), ekran: innerWidth + '×' + innerHeight, adres: adres(), teknik: teknik() };
  }

  /* ---------- görüntü ---------- */
  function shrinkCanvas(src, w, h) {
    var sc = Math.min(1, 1800 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * sc); c.height = Math.round(h * sc); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    var webp = c.toDataURL('image/webp', .1).indexOf('data:image/webp') === 0, type = webp ? 'image/webp' : 'image/jpeg';
    return new Promise(function (res, rej) { c.toBlob(function (b) { if (b) res({ blob: b, type: type, ext: webp ? 'webp' : 'jpg' }); else rej(new Error('Görüntü işlenemedi')); }, type, .86); });
  }
  function fromFile(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { shrinkCanvas(im, im.naturalWidth, im.naturalHeight).then(function (x) { URL.revokeObjectURL(u); res(x); }, rej); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('"' + file.name + '" okunamadı; JPG ya da PNG olarak dene.')); };
      im.src = u;
    });
  }
  var canCapture = function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && matchMedia('(pointer:fine)').matches; };
  async function captureScreen() {
    root.hidden = true; document.documentElement.classList.add('axt-gizle');
    await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    var stream = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
      var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream;
      await v.play();
      await new Promise(function (r) { setTimeout(r, 350); });
      return await shrinkCanvas(v, v.videoWidth, v.videoHeight);
    } finally {
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      root.hidden = false; document.documentElement.classList.remove('axt-gizle');
    }
  }
  /* görüntü üstüne ok / kutu / karartma: yalnız istenince yüklenir */
  function cizici() {
    if (window.AXT_CIZ) return Promise.resolve(window.AXT_CIZ);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = new URL('acadex-test-ciz.js', TABAN).href; s.onload = function () { if (window.AXT_CIZ) ok(window.AXT_CIZ); else no(new Error('çizim aracı')); }; s.onerror = function () { no(new Error('Çizim aracı yüklenemedi; bağlantını kontrol et.')); }; document.head.appendChild(s); });
  }

  /* ---------- bekleyenler (IndexedDB; açılamazsa localStorage, görüntüsüz) ----------
     Kayıt: { id, kayit, gorsel: [{ buf, type, ext }], t, simdi, deneme, hata } */
  var VT = null;
  function vt() {
    return VT || (VT = new Promise(function (ok, no) {
      try {
        var r = indexedDB.open('axt', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kuyruk', { keyPath: 'id' }); };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r.onblocked = function () { no(new Error('idb')); };
      } catch (e) { no(e); }
    }));
  }
  function vtIs(mod, is) {
    return vt().then(function (db) { return new Promise(function (ok, no) { var t = db.transaction('kuyruk', mod), r = is(t.objectStore('kuyruk')); t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { no(t.error || new Error('idb')); }; }); });
  }
  var lsKuyruk = function () { var k = lsAl(LS_KUYRUK, []); return Array.isArray(k) ? k : []; };
  async function kuyruk() {
    var a = []; try { a = (await vtIs('readonly', function (s) { return s.getAll(); })) || []; } catch (e) {}
    var b = lsKuyruk().filter(function (x) { return x.id && !a.some(function (y) { return y.id === x.id; }); });
    a = a.concat(b).sort(function (x, y) { return x.t - y.t; }); BEK = a.filter(function (x) { return !yolda(x); }).length; rozet(); return a;
  }
  /* döner: 'tam' | 'gorselsiz' | '' */
  async function kuyrugaKoy(x) {
    try { await vtIs('readwrite', function (s) { return s.put(x); }); return 'tam'; }
    catch (e) {
      var k = lsKuyruk().filter(function (y) { return y.id !== x.id; }); k.push(Object.assign({}, x, { gorsel: [] }));
      return lsKoy(LS_KUYRUK, k) ? (x.gorsel.length ? 'gorselsiz' : 'tam') : '';
    }
  }
  async function kuyruktanSil(id) {
    try { await vtIs('readwrite', function (s) { return s.delete(id); }); } catch (e) {}
    var k = lsKuyruk(), n = k.filter(function (y) { return y.id !== id; }); if (n.length !== k.length) { if (n.length) lsKoy(LS_KUYRUK, n); else lsSil(LS_KUYRUK); }
  }
  var yolda = function (x) { return x.simdi && Date.now() - x.simdi < 120000; };
  /* bir sekme gönderirken öteki beklesin */
  function kilit(is) { return navigator.locks && navigator.locks.request ? navigator.locks.request('axt-kuyruk', { ifAvailable: true }, function (l) { return l ? is() : null; }) : is(); }
  function urlBlob(u) { try { var p = u.split(','), m = /data:([^;]+)/.exec(p[0]), bin = atob(p[1]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return { buf: a.buffer, type: m ? m[1] : 'image/jpeg' }; } catch (e) { return null; } }
  /* 27.11 ve 02.12 sürümlerinin localStorage'da bıraktığı kayıtlar: { kayit: { id?, … }, gorsel: [{ url: 'data:…' }], t, deneme }.
     02.12'nin kimliği korunur (sunucuya gitmiş ama yanıtı kaybolmuş kayıt ikinci kez açılmaz). Kimlik önce yerinde yazılır,
     kayıt IndexedDB'ye konur, en son eskisi silinir: yarıda kesilse de ne kaybolur ne çoğalır. */
  async function eskiyiTasi() {
    var k = lsKuyruk(), es = k.filter(function (x) { return x && !x.id && x.kayit; }); if (!es.length) return;
    if (es.some(function (x) { return !x.kayit.id; })) { es.forEach(function (x) { if (!x.kayit.id) x.kayit.id = kimlik(); }); lsKoy(LS_KUYRUK, k); }
    for (var i = 0; i < es.length; i++) {
      var id = es[i].kayit.id, g = (es[i].gorsel || []).map(function (y) { var b = urlBlob(y.url); return b ? { buf: b.buf, type: b.type, ext: y.ext || 'jpg' } : null; }).filter(Boolean), ky = Object.assign({}, es[i].kayit); delete ky.id;
      if (!(await varMi(id)) && !(await kuyrugaKoy({ id: id, kayit: ky, gorsel: g, t: es[i].t || Date.now(), deneme: 0 }))) continue;
      var kalan = lsKuyruk().filter(function (x) { return !(x && !x.id && x.kayit && x.kayit.id === id); }); if (kalan.length) lsKoy(LS_KUYRUK, kalan); else lsSil(LS_KUYRUK);
    }
  }

  /* o anki oturum: tarayıcıda hesap değişmiş olabilir, süresi dolmuş olabilir → oku, gerekirse tazele */
  async function oturum(c) {
    var s1 = null;
    try { var a = await c.auth.getSession(); s1 = a && a.data && a.data.session; } catch (e) {}
    if (!s1 || (s1.expires_at && s1.expires_at * 1000 < Date.now() + 30000)) {
      try { var b = await c.auth.refreshSession(); s1 = (b && b.data && b.data.session) || s1; } catch (e) {}
    }
    return s1 && s1.user ? s1 : null;
  }
  /* göçü çalışmamış veritabanında olmayan sütunun adı */
  var SECMELI = ['client_id', 'priority', 'reporter_email', 'source'];
  function eksikSutun(e) { var m = mesaj(e); if (!/column|schema cache/i.test(m)) return ''; for (var i = 0; i < SECMELI.length; i++) if (m.indexOf(SECMELI[i]) >= 0) return SECMELI[i]; return ''; }
  /* Bir kaydı gönder. Görüntü adı kayda bağlı (<kullanıcı>/<kimlik>-<sıra>): yeniden denemede ikinci kopya oluşmaz.
     Görüntü reddedilirse kayıt görüntüsüz gider; bağlantı koparsa hiçbir şey silinmez, hata fırlatılır (kayıt beklemede kalır). */
  async function gonder(c, x) {
    if (!c) throw new Error('network: istemci yok');
    var s1 = await sure(oturum(c), 25000); if (!s1) throw new Error('JWT oturum yok');
    var email = String(s1.user.email || '').toLowerCase();
    if (!uye(email) && !(ME && ME.email === email)) { var mr = await sure(c.from('tp_members').select('email').eq('email', email).maybeSingle(), 25000); if (mr.error) throw mr.error; if (!mr.data) throw new Error('permission denied: ekipte değil'); }
    var up = [], eksik = 0;
    for (var i = 0; i < x.gorsel.length; i++) {
      var g = x.gorsel[i], path = s1.user.id + '/' + x.id + '-' + i + '.' + (g.ext || 'jpg');
      var r; try { r = await sure(c.storage.from(BUCKET).upload(path, g.blob || new Blob([g.buf], { type: g.type }), { contentType: g.type, upsert: false, cacheControl: '31536000' }), 60000); } catch (e) { r = { error: e }; }
      if (!r.error || /exists|duplicate/i.test(mesaj(r.error))) up.push(path);
      else if (hataTuru(r.error) === 'ag') throw r.error;
      else eksik++;
    }
    var row = Object.assign({}, x.kayit, { id: x.id, client_id: x.id, shots: up });
    for (var d = 0; d < 6; d++) {
      var res = await sure(c.from('tp_items').insert(row).select('no,title').single(), 25000);
      if (!res.error) return { no: res.data.no, title: res.data.title, eksik: eksik };
      /* önceki denemede gitmiş, yanıtı kaybolmuş */
      if (res.error.code === '23505' || /duplicate key/i.test(mesaj(res.error))) { var v = await sure(c.from('tp_items').select('no,title').eq('id', x.id).maybeSingle(), 25000); if (v.data) return { no: v.data.no, title: v.data.title, eksik: eksik }; throw v.error || res.error; }
      var k = eksikSutun(res.error); if (!k || !(k in row)) throw res.error;
      delete row[k];
      /* veritabanı henüz güncellenmediyse: bilgi ayrıntıya yazılır */
      if (k === 'reporter_email') row.detail = Object.assign({}, row.detail, { bildiren: x.kayit.reporter_email });
      if (k === 'priority' && x.kayit.priority !== 'normal') row.detail = Object.assign({}, row.detail, { onem: x.kayit.priority });
    }
    throw new Error('kayıt eklenemedi');
  }
  /* bekleyenler: bağlantı/oturum gelince sırayla gider; reddedilen kayıt atlanır (elle denenince yine denenir) */
  var bosaltiyor = false;
  async function bosalt(elle) {
    if (bosaltiyor) return 0; var c = sb(); if (!c) return 0; bosaltiyor = true; var giden = 0;
    try {
      await kilit(async function () {
        await eskiyiTasi();
        var k = await kuyruk();
        for (var i = 0; i < k.length; i++) {
          var x = k[i]; if (yolda(x) || (x.deneme >= 3 && elle !== true)) continue;
          try { await gonder(c, x); await kuyruktanSil(x.id); giden++; }
          catch (e) {
            var t = hataTuru(e); if (t !== 'red') { if (elle === true) { x.hata = turkce(e); if (await varMi(x.id)) await kuyrugaKoy(x); } break; }
            x.deneme = (x.deneme || 0) + 1; x.hata = turkce(e); if (await varMi(x.id)) await kuyrugaKoy(x);
          }
        }
      });
    } catch (e) {} finally { bosaltiyor = false; await kuyruk(); }
    if (giden) soyle(giden + ' bekleyen kayıt gönderildi');
    return giden;
  }
  async function varMi(id) { return (await kuyruk()).some(function (y) { return y.id === id; }); }
  function rozet() {
    var f = root && root.querySelector('.fab'); if (!f) return; var b = f.querySelector('.bek');
    if (BEK && !b) { b = document.createElement('span'); b.className = 'bek'; f.appendChild(b); }
    if (b) { if (BEK) b.textContent = BEK; else b.remove(); }
    f.setAttribute('aria-label', BEK ? 'Test Paneline bildir, ' + BEK + ' kayıt bu cihazda bekliyor' : 'Test Paneline bildir'); f.title = BEK ? BEK + ' kayıt bu cihazda bekliyor' : 'Test Paneline bildir (sürükleyip taşıyabilirsin)';
    var n = root.querySelector('[data-axt-bekn]'); if (n && st && st.gorunum !== 'bekleyen') { n.hidden = !BEK; n.firstChild.textContent = BEK + ' kayıt bu cihazda bekliyor'; }
  }
  var soyT = 0;
  function soyle(m) { if (!root) return; var t = root.querySelector('.tst'); t.textContent = m; t.hidden = false; clearTimeout(soyT); soyT = setTimeout(function () { t.hidden = true; }, 4200); }

  /* ---------- arayüz ---------- */
  var CSS = '' +
    '#axt{--ink:#1A2A5C;--navy:#0D1838;--paper:#FBF8F0;--card:#FFFDF8;--line:#D9D3C3;--soft:#6A7593;--hata:#D64545;--hata-d:#A92F2F;--tas:#2F6BFF;--tas-d:#1F4FCC;--one:#1E8A55;--one-d:#156B41;font-family:"Instrument Sans",system-ui,sans-serif;color:var(--navy)}' +
    /* sayfanın kendi .k / .btn gibi sınıfları sızmasın (CAD düğme yazılarını büyük harfe çeviriyordu) */
    '#axt *{text-transform:none;letter-spacing:normal;float:none}#axt [hidden]{display:none!important}#axt button,#axt .btn,#axt select{cursor:pointer}' +
    /* düğme: Acadia'nın ve önerisinin üstünde durmaz; sürüklenince yeri style ile yazılır */
    '#axt .fab{position:fixed;right:12px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:' + BUTON_Z + ';-webkit-tap-highlight-color:transparent;display:inline-flex;align-items:center;justify-content:center;gap:0;width:auto;min-width:44px;height:44px;margin:0;padding:0 9px;border:1.5px solid var(--ink);border-radius:999px;background:var(--card);box-shadow:2px 2px 0 var(--ink);font:700 14px/1 "Instrument Sans",system-ui,sans-serif;color:var(--navy);touch-action:none;user-select:none;-webkit-user-select:none;transition:box-shadow .12s,transform .12s}' +
    '#axt .fab:focus-visible{outline:3px solid var(--tas);outline-offset:2px}#axt .fab:active{transform:scale(.95)}' +
    '#axt .fab .yz{max-width:0;overflow:hidden;white-space:nowrap;transition:max-width .18s ease-out,margin .18s ease-out}' +
    '@media (hover:hover){#axt .fab:hover{box-shadow:3px 3px 0 var(--ink)}#axt .fab:hover .yz{max-width:60px;margin-left:8px}}#axt .fab:focus-visible .yz{max-width:60px;margin-left:8px}' +
    '#axt .fab.tut{opacity:.85;transition:none;cursor:grabbing}#axt .fab.tut .yz{max-width:0;margin:0}' +
    '#axt .dots{display:inline-flex;gap:3px}#axt .dots i{width:7px;height:7px;border-radius:50%}' +
    '#axt .dots i:nth-child(1){background:var(--hata)}#axt .dots i:nth-child(2){background:var(--tas)}#axt .dots i:nth-child(3){background:var(--one)}' +
    '@media (max-width:760px){#axt .fab{right:8px;bottom:calc(77px + env(safe-area-inset-bottom,0px))}}' +
    'body.axr-open #axt .fab,body.axs-hall-on #axt .fab{right:4px;bottom:46vh}' +
    '#axt .fab .bek{position:absolute;right:-5px;top:-6px;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--hata);color:#fff;font-size:12px}' +
    /* başka bir <dialog> açıkken onun içindeki küçük düğme */
    '.axt-ic{position:fixed!important;right:4px!important;top:46%!important;left:auto!important;bottom:auto!important;z-index:2147483000;display:grid!important;place-items:center;width:40px!important;height:40px!important;min-width:0!important;margin:0!important;padding:0!important;border:1.5px solid #1A2A5C!important;border-radius:50%!important;background:#FFFDF8!important;box-shadow:2px 2px 0 #1A2A5C!important;cursor:pointer;opacity:.82}.axt-ic:hover,.axt-ic:focus-visible{opacity:1}.axt-ic svg{width:22px;height:8px;display:block}.axt-gizle .axt-ic{visibility:hidden}' +
    'html:has(#axt .box[open]){overflow:hidden}' +
    '#axt .box{position:fixed;inset:0;margin:auto;padding:0;z-index:' + (BUTON_Z + 11) + ';width:min(560px,calc(100% - 24px));max-width:none;height:-webkit-fit-content;height:fit-content;max-height:calc(var(--vh,100dvh) - 24px);overflow:hidden;background:var(--paper);color:var(--navy);border:1.5px solid var(--ink);border-radius:18px;box-shadow:5px 5px 0 var(--ink)}' +
    '#axt .box[open]{display:flex;flex-direction:column}#axt .box::backdrop{background:rgba(13,24,56,.42)}' +
    '#axt .hd{flex:none;display:flex;align-items:center;gap:10px;padding:12px 12px 12px 18px;border-bottom:1px solid #E4DECF;background:var(--card)}' +
    '#axt .hd h3{margin:0;font:800 18px "Bricolage Grotesque",system-ui,sans-serif;color:var(--navy)}#axt .hd small{color:var(--soft);font-size:12.5px}' +
    '#axt .x{flex:none;display:grid;place-items:center;margin:0 0 0 auto;padding:0;width:44px;height:44px;border:0;border-radius:10px;background:none;box-shadow:none;font-size:24px;line-height:1;color:var(--navy)}#axt .x:hover{background:rgba(26,42,92,.07)}' +
    '#axt .bd{flex:1 1 auto;min-height:0;overflow:auto;padding:14px 18px;overscroll-behavior:contain}' +
    '#axt .ft{flex:none;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #E4DECF;background:var(--card)}' +
    '#axt .ft .m{margin-right:auto;font-size:12.5px;color:var(--soft)}' +
    '#axt .not{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:6px 6px 6px 12px;border:1px dashed #E2C35C;border-radius:10px;background:#FFF6D8;font-size:13.5px}#axt .not span{flex:1}' +
    '#axt .lk{min-height:40px;margin:0;padding:6px 10px;border:0;border-radius:8px;background:none;box-shadow:none;font:700 13.5px "Instrument Sans",system-ui,sans-serif;color:#1F4FCC;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}#axt .lk:hover{background:rgba(47,107,255,.08)}#axt .lk.kir{color:var(--hata-d)}#axt .lk[disabled]{color:var(--one-d);text-decoration:none;cursor:default}' +
    '#axt .kim{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 14px}#axt .kim>span{width:100%;font-weight:700;font-size:13.5px}' +
    '#axt .kisi{flex:none;display:inline-flex;align-items:center;gap:7px;width:auto;height:auto;min-height:40px;margin:0;padding:4px 12px 4px 4px;border:2px solid var(--line);border-radius:999px;background:var(--card);box-shadow:none;font:700 14px "Instrument Sans",system-ui,sans-serif;color:var(--navy)}' +
    '#axt .kisi i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--c);color:#fff;font:800 14px/1 "Bricolage Grotesque",system-ui,sans-serif;font-style:normal}' +
    '#axt .kisi[aria-checked="true"]{border-color:var(--c);box-shadow:2px 2px 0 var(--c);background:#fff}' +
    '#axt .kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}' +
    '#axt .k{min-height:46px;margin:0;padding:6px;border:2px solid var(--line);border-radius:12px;background:var(--card);box-shadow:none;font:800 14.5px "Bricolage Grotesque",system-ui,sans-serif;color:var(--navy);display:flex;align-items:center;justify-content:center;gap:7px}' +
    '#axt .k i{width:10px;height:10px;border-radius:50%;background:var(--c)}' +
    '#axt .k.hata{--c:var(--hata);--b:#FDEDEB}#axt .k.tasarim{--c:var(--tas);--b:#EAF0FF}#axt .k.oneri{--c:var(--one);--b:#E5F4EC}' +
    '#axt .k:hover,#axt .kisi:hover{border-color:var(--ink)}#axt .k[aria-checked="true"]{border-color:var(--c);background:var(--b);box-shadow:2px 2px 0 var(--c)}' +
    '#axt .k:focus-visible,#axt .kisi:focus-visible,#axt .btn:focus-visible,#axt .lk:focus-visible,#axt .x:focus-visible,#axt .shot button:focus-visible{outline:3px solid var(--tas);outline-offset:2px}' +
    '#axt label.f{display:block;margin:0 0 12px}#axt .f>span{display:block;margin:0 0 5px;font-weight:700;font-size:13.5px;color:var(--navy)}' +
    '#axt .in{display:block;width:100%;min-height:44px;margin:0;padding:9px 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;box-shadow:none;font:16px/1.4 "Instrument Sans",system-ui,sans-serif;color:var(--navy);box-sizing:border-box}' +
    '#axt textarea.in{min-height:70px;resize:vertical}#axt .in:focus{outline:none;border-color:var(--ink);box-shadow:0 0 0 3px rgba(47,107,255,.15)}' +
    '#axt .row{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:10px}' +
    '#axt .benz{margin:0 0 12px;padding:2px 8px 2px 12px;border:1px solid #BFD0F7;border-radius:12px;background:#F2F6FF;font-size:13.5px}#axt .benz b{display:block;margin-bottom:2px}#axt .benz p{display:flex;align-items:center;gap:6px;margin:0}#axt .benz a{flex:1;min-width:0;margin:6px 0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;line-height:1.35;color:var(--navy)}#axt .benz .bb{display:flex;align-items:center;min-height:40px}#axt .benz .bb b{flex:1;margin:0}#axt .benz .kp{width:40px;padding:0;font-size:19px;text-decoration:none;color:var(--soft)}#axt .benz small{display:block;padding:2px 0 8px;color:var(--soft)}#axt .benz small.t{color:var(--one-d);font-weight:700}' +
    '#axt details.ctx{margin:0 0 12px;border:1px dashed var(--line);border-radius:10px;font:500 12px/1.5 "JetBrains Mono",ui-monospace,monospace;color:var(--soft);overflow-wrap:anywhere}#axt .ctx summary{padding:10px 12px;cursor:pointer}#axt .ctx ul{margin:0;padding:0 12px 10px 26px}#axt .ctx label{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 12px}' +
    '#axt .shots{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '#axt .shot{position:relative;width:116px;height:88px;border:1px solid var(--line);border-radius:9px;overflow:hidden;background:#EEE}' +
    '#axt .shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}' +
    '#axt .shot button{position:absolute;display:grid;place-items:center;right:3px;top:3px;width:36px;height:36px;margin:0;padding:0;border:0;border-radius:50%;background:rgba(13,24,56,.82);box-shadow:none;color:#fff;font:800 17px/1 system-ui,sans-serif}#axt .shot .ciz{right:auto;left:3px}#axt .shot .ciz svg{width:17px;height:17px}' +
    '#axt .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;min-height:44px;margin:0;padding:8px 16px;border:1.5px solid var(--ink);border-radius:999px;background:var(--card);box-shadow:2px 2px 0 var(--ink);font:700 14px "Instrument Sans",system-ui,sans-serif;color:var(--navy);white-space:nowrap;text-decoration:none;box-sizing:border-box}' +
    '#axt .btn:hover{transform:translate(-1px,-1px)}#axt .btn:active{transform:translate(1px,1px);box-shadow:none}' +
    '#axt .btn.go{background:var(--navy);color:#fff}#axt .btn.go.hata{background:var(--hata);border-color:var(--hata-d);box-shadow:2px 2px 0 var(--hata-d)}#axt .btn.go.tasarim{background:var(--tas);border-color:var(--tas-d);box-shadow:2px 2px 0 var(--tas-d)}#axt .btn.go.oneri{background:var(--one);border-color:var(--one-d);box-shadow:2px 2px 0 var(--one-d)}' +
    '#axt .btn.gh{box-shadow:none;border-color:var(--line)}#axt .btn[disabled]{opacity:.55;pointer-events:none}' +
    '#axt .err{margin:0 0 12px;padding:9px 12px;border-radius:10px;background:#FDEDEB;color:#A92F2F;font-size:14px}' +
    '#axt .ok{padding:26px 10px 10px;text-align:center}#axt .ok b{display:block;font:800 22px "Bricolage Grotesque",system-ui,sans-serif;margin-bottom:6px}#axt .ok p{margin:0 0 16px;color:#4B5675}#axt .ok p.err{color:#A92F2F}' +
    '#axt .ok .acts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}' +
    '#axt .bl{margin:0;padding:0;list-style:none}#axt .bl li{padding:10px 0;border-bottom:1px dashed var(--line)}#axt .bl b{display:block;overflow-wrap:anywhere}#axt .bl small{display:block;color:var(--soft);font-size:12.5px}#axt .bl small.h{color:var(--hata-d)}#axt .bl .lk{margin-left:-10px}' +
    '#axt .tst{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:' + (BUTON_Z + 12) + ';max-width:calc(100% - 32px);transform:translateX(-50%);padding:11px 18px;border-radius:999px;background:var(--navy);color:#fff;font-weight:600;font-size:14px;text-align:center;box-shadow:0 12px 30px -10px rgba(13,24,56,.6)}' +
    /* telefon: alttan açılır; klavye açılınca --vh / --vb ile görünen alana sığar */
    '@media (max-width:760px){#axt .box{inset:auto 0 var(--vb,0px) 0;margin:0;width:100%;max-height:calc(var(--vh,100dvh)*.94);border-radius:18px 18px 0 0;border-width:1.5px 0 0;box-shadow:0 -10px 40px -10px rgba(13,24,56,.5)}#axt .row{grid-template-columns:1fr 1fr}#axt .row .f:first-child{grid-column:1/-1}#axt .ft .m{display:none}#axt .ft .btn{flex:1}' +
      '#axt .kim{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -18px 12px;padding:0 18px 4px}#axt .kim>span{display:none}}' +
    /* yatay telefon: başlık ve alt çubuk ince, pencere tam boy */
    '@media (max-height:480px) and (min-width:560px){#axt .box{inset:0;margin:0 auto;width:min(860px,100%);height:var(--vh,100dvh);max-height:none;border-radius:0;border-width:0 1.5px;box-shadow:none}#axt .hd{padding:2px 6px 2px 16px}#axt .hd>div{display:flex;align-items:baseline;gap:10px}#axt .hd h3{font-size:16px}#axt .ft{padding:6px 16px}#axt .ft .m{display:block}#axt .ft .btn{flex:none}#axt .bd{padding:10px 16px}' +
      '#axt .kim{flex-wrap:nowrap;overflow-x:auto;margin:0 0 10px;padding:0}#axt .kim>span{display:none}#axt .kinds{margin-bottom:10px}#axt .ikili{display:grid;grid-template-columns:1fr 1fr;gap:10px}#axt .row{grid-template-columns:1.4fr 1fr 1fr}#axt .row .f:first-child{grid-column:auto}}' +
    '@media (prefers-reduced-motion:reduce){#axt *{transition:none!important}}';
  var NOKTA = '<svg viewBox="0 0 22 8" aria-hidden="true"><circle cx="4" cy="4" r="3" fill="#D64545"/><circle cx="11" cy="4" r="3" fill="#2F6BFF"/><circle cx="18" cy="4" r="3" fill="#1E8A55"/></svg>';

  var FAB = '<button type="button" class="fab" data-axt-open><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="yz" aria-hidden="true">Bildir</span></button>';
  function stil() { if (document.getElementById('axt-css')) return; var s = document.createElement('style'); s.id = 'axt-css'; s.textContent = CSS; document.head.appendChild(s); }
  /* bekçi: sayfa düğmeyi silerse ya da stil kaybolursa geri koyar (Kids ekran değiştirirken, SPA yeniden çizerken) */
  var bekciSaat = 0;
  function bekci() {
    if (!ME || !root) return;
    stil();
    if (!root.isConnected && document.body) { document.body.appendChild(root); var b = root.querySelector('.box'); if (b && st && b.showModal) { try { b.removeAttribute('open'); b.showModal(); } catch (e) {} } }
    if (!root.querySelector('.fab')) { root.insertAdjacentHTML('afterbegin', FAB); surukle(root.querySelector('.fab')); rozet(); yerUygula(); }
  }
  var dinlendi = false;
  function mount() {
    if (root) { bekci(); return; }
    var eski = document.getElementById('axt'); if (eski) eski.remove();
    stil();
    root = document.createElement('div'); root.id = 'axt'; root.setAttribute('data-no-i18n', '');
    root.innerHTML = FAB + '<div class="tst" role="status" hidden></div>';
    document.body.appendChild(root);
    surukle(root.querySelector('.fab')); yerUygula();
    if (!bekciSaat) bekciSaat = setInterval(bekci, 2500);
    root.addEventListener('click', onClick);
    root.addEventListener('change', function (e) {
      if (e.target.matches('[data-axt-file]')) { addFiles(e.target.files); e.target.value = ''; return; }
      if (!st) return;
      if (e.target.matches('[data-axt-page]')) { st.page = e.target.value; st.sayKapat = false; benzerAra(true); }
      else if (e.target.matches('[data-axt-dev]')) st.device = e.target.value;
      else if (e.target.matches('[data-axt-onem]')) st.onem = e.target.value;
      else if (e.target.matches('[data-axt-tek]')) st.tekYok = !e.target.checked;
      taslakYaz();
    });
    root.addEventListener('input', function (e) { if (!st || !e.target.matches('[data-k]')) return; var k = e.target.getAttribute('data-k'); st.v[k] = e.target.value; taslakYaz(); benzerAra(); });
    /* sayfanın kısayolları (sınavda 1-5, sunumda Delete…) pencerede yazarken çalışmasın */
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { root.addEventListener(t, function (e) { if (st) e.stopPropagation(); }); });
    /* klavye kapanma canlandırmasından sonra görünen alanı yeniden oku (resize olayına güvenme) */
    root.addEventListener('focusout', function () { setTimeout(gorunen, 350); setTimeout(gorunen, 900); });
    if (dinlendi) { Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), icDugme); return; } dinlendi = true;   /* aşağıdakiler belgeye bağlı: bir kez */
    document.addEventListener('paste', function (e) {
      if (!st || st.done || st.saving || st.gorunum) return;
      var fl = []; Array.prototype.forEach.call((e.clipboardData && e.clipboardData.items) || [], function (i) { if (i.kind === 'file' && /^image\//.test(i.type)) { var f = i.getAsFile(); if (f) fl.push(f); } });
      if (fl.length) { e.preventDefault(); e.stopImmediatePropagation(); addFiles(fl); }
    }, true);
    window.addEventListener('keydown', function (e) { if (st && e.key === 'Escape' && !document.querySelector('.axt-ciz[open]')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    window.addEventListener('resize', function () { yerUygula(); gorunen(); });
    if (window.visualViewport) ['resize', 'scroll'].forEach(function (t) { visualViewport.addEventListener(t, gorunen); });
    /* açılan modal <dialog> sayfanın geri kalanını kapatır: düğmeyi onun içine de koy */
    new MutationObserver(function (L) { L.forEach(function (m) { if (m.target.tagName === 'DIALOG') icDugme(m.target); }); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
    Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), icDugme);
  }
  function icDugme(d) {
    if (!root || root.contains(d) || d.classList.contains('axt-ciz')) return;
    var b = d.querySelector(':scope > .axt-ic'), modal = false; try { modal = d.open && d.matches(':modal'); } catch (e) {}
    if (!modal) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('button'); b.type = 'button'; b.className = 'axt-ic'; b.title = 'Test Paneline bildir'; b.setAttribute('aria-label', 'Test Paneline bildir'); b.tabIndex = -1; b.innerHTML = NOKTA;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(); }); d.appendChild(b);
  }

  /* ---------- düğmenin yeri: sürükle, hatırla, ekrana sığdır ---------- */
  var surukleBitti = 0;
  function yerUygula() {
    var f = root && root.querySelector('.fab'), y = lsAl(LS_YER, null); if (!f) return;
    if (!y || typeof y.x !== 'number' || typeof y.y !== 'number') { ['left', 'top', 'right', 'bottom'].forEach(function (k) { f.style.removeProperty(k); }); return; }
    var w = f.offsetWidth || 47, h = f.offsetHeight || 44, vw = innerWidth, vh = innerHeight;
    var x = Math.max(4, Math.min(vw - w - 4, y.x * vw - w / 2)), t = Math.max(4, Math.min(vh - h - 4, y.y * vh - h / 2));
    f.style.setProperty('left', Math.round(x) + 'px', 'important'); f.style.setProperty('top', Math.round(t) + 'px', 'important');
    f.style.setProperty('right', 'auto', 'important'); f.style.setProperty('bottom', 'auto', 'important');
  }
  function surukle(f) {
    var bas = null;
    /* yakalama basışta: hızlı sürüklemede imleç küçük düğmeden çıkınca hareket kaybolmasın */
    f.addEventListener('pointerdown', function (e) { if (e.button > 0) return; var r = f.getBoundingClientRect(); bas = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, oyna: false }; try { f.setPointerCapture(e.pointerId); } catch (er) {} });
    f.addEventListener('pointermove', function (e) {
      if (!bas || e.pointerId !== bas.id) return;
      if (!bas.oyna) { if (Math.abs(e.clientX - bas.x) + Math.abs(e.clientY - bas.y) < 8) return; bas.oyna = true; f.classList.add('tut'); }
      e.preventDefault();
      var w = f.offsetWidth, h = f.offsetHeight, x = Math.max(4, Math.min(innerWidth - w - 4, e.clientX - bas.dx)), t = Math.max(4, Math.min(innerHeight - h - 4, e.clientY - bas.dy));
      f.style.setProperty('left', x + 'px', 'important'); f.style.setProperty('top', t + 'px', 'important'); f.style.setProperty('right', 'auto', 'important'); f.style.setProperty('bottom', 'auto', 'important');
    });
    var birak = function (e) {
      if (!bas || (e && e.pointerId !== bas.id)) return;
      if (bas.oyna) { f.classList.remove('tut'); var r = f.getBoundingClientRect(); lsKoy(LS_YER, { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }); surukleBitti = Date.now(); yerUygula(); }
      bas = null;
    };
    f.addEventListener('pointerup', birak); f.addEventListener('pointercancel', birak);
  }
  /* klavye kapalıyken (ya da yakınlaştırılmışken) değer tutulmaz: iPad'de klavye kapanınca son resize olayı gelmeyebilir,
     kalan küçük --vh pencereyi başlık + düğmelere ezer (Kids tabletinde görüldü, 05.12).
     06.12: --vh yalnız pencere içindeki bir yazı alanı odaktayken tutulur; odak yoksa (açılışta, kapanışta, klavye
     inince) her zaman silinir. Asıl ezilme Safari'de .bd'nin flex:1 (esas 0%) olmasındandı: içerik yüksekliğine göre
     boyutlanan sütun kutusunda WebKit gövdeyi 0 sayıyordu. .bd artık flex:1 1 auto. */
  function yaziOdakta(b) { var a = document.activeElement; return !!(a && b.contains(a) && (a.isContentEditable || /^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(button|submit|reset|checkbox|radio|file|range|color|image)$/.test(a.type)))); }
  function gorunen() { var b = root && root.querySelector('.box'), v = window.visualViewport; if (!b) return; if (!v || !yaziOdakta(b) || v.scale > 1.05 || innerHeight - v.height < 120) { b.style.removeProperty('--vh'); b.style.removeProperty('--vb'); return; } b.style.setProperty('--vh', v.height + 'px'); b.style.setProperty('--vb', Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'); }

  /* ---------- taslak: kapatınca yazılan kaybolmaz ---------- */
  var dolu = function (f) { return !!f && (f.shots.length > 0 || Object.keys(f.v).some(function (k) { return k !== 'ortam' && String(f.v[k] || '').trim(); })); };
  function taslakYaz() { if (!st || st.done || st.saving) return; if (!dolu(st)) { lsSil(LS_TASLAK); return; } lsKoy(LS_TASLAK, { kind: st.kind, page: st.page, device: st.device, onem: st.onem, v: st.v, env: st.env, yer: YER, g: st.shots.length, t: Date.now() }); }
  var YER = (DIS && DIS.ad) || (DIS ? 'kids' : 'acadex');   /* taslak hangi sitede yazıldı */
  function taslakSil() { TASLAK = null; lsSil(LS_TASLAK); }
  function bosForm() { var e = env(); return { kind: '', page: curPage(), device: e.kind, onem: 'normal', env: e, v: { title: '', ortam: e.ortam }, shots: [], err: '', saving: false, done: null }; }
  function open() {
    if (st) return;
    var t = TASLAK, l = !t && lsAl(LS_TASLAK, null);
    if (t) { st = t; st.geri = 1; st.err = ''; }
    else if (l && l.v && l.yer === YER && Date.now() - l.t < 7 * 864e5) { st = Object.assign(bosForm(), { kind: l.kind, page: l.page, device: l.device, onem: l.onem || 'normal', v: l.v, env: l.env, geri: 1, gKayip: l.g || 0 }); }
    else st = bosForm();
    TASLAK = null; OPENER = document.activeElement; paint(); benzerAra(true);
    setTimeout(function () { var k = st && root.querySelector(st.kind ? '[data-k="title"]' : '.k'); if (k && (!st.kind || matchMedia('(pointer:fine)').matches)) k.focus(); }, 30);
  }
  var OPENER = null;
  function close() {
    if (!st) return; var f = st; taslakYaz();
    if (!f.saving && !f.done) { if (dolu(f)) { TASLAK = f; soyle('Taslak duruyor; Bildir\'e basınca kaldığın yerden devam edersin'); } }
    st = null;
    var b = root.querySelector('.box'); if (b) { try { b.close(); } catch (e) {} b.remove(); }
    if (OPENER && OPENER.isConnected && OPENER.focus) try { OPENER.focus({ preventScroll: true }); } catch (e) {} OPENER = null;
  }
  function pencere() {
    var b = root.querySelector('.box'); if (b) return b;
    b = document.createElement('dialog'); b.className = 'box'; b.setAttribute('aria-label', 'Test Paneline bildir'); root.appendChild(b);
    b.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    b.addEventListener('close', function () { if (st && root.contains(b)) close(); });
    /* dışarı tıklama: yalnız basış da dışarıda başladıysa (metin seçerken kayan fare kapatmasın) */
    var dis = false, dista = function (e) { if (e.target !== b) return false; var r = b.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    b.addEventListener('pointerdown', function (e) { dis = dista(e); }); b.addEventListener('click', function (e) { if (dis && dista(e)) close(); });
    b.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) e.preventDefault(); });
    b.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); e.stopPropagation(); if (st && !st.done && !st.saving && !st.gorunum) addFiles(e.dataTransfer.files); } });
    if (b.showModal) b.showModal(); else b.setAttribute('open', '');
    gorunen(); return b;
  }
  var bas = function (h, alt) { return '<div class="hd"><div><h3>' + h + '</h3>' + (alt ? '<small>' + alt + '</small>' : '') + '</div><button type="button" class="x" data-axt-close aria-label="Kapat">×</button></div>'; };
  function paint() {
    if (!st) return;
    var old = root.querySelector('.box .bd'), sc = old ? old.scrollTop : 0, b = pencere(), od = document.activeElement, odk = od && b.contains(od) && od.getAttribute('data-k');
    if (st.gorunum === 'bekleyen') return bekleyenCiz(b);
    if (st.done) {
      if (st.done.bekliyor) { b.innerHTML = bas('Kaydedildi, bekliyor') + '<div class="bd"><div class="ok"><b>Kayıt kaybolmadı</b><p>' + esc(st.done.neden) + '</p>' + (st.done.gorselsiz ? '<p class="err">Cihazda yer olmadığı için görüntüler saklanamadı; kayıt görüntüsüz bekliyor.</p>' : '') + '<div class="acts"><button type="button" class="btn" data-axt-bekl>Bekleyenler</button><button type="button" class="btn go" data-axt-again>Bir tane daha</button></div></div></div>'; return; }
      b.innerHTML = bas('Gönderildi') + '<div class="bd"><div class="ok"><b>#' + st.done.no + ' Test Paneline eklendi</b><p>' + esc(st.done.title) + (st.done.kim ? ' · ' + esc(st.done.kim) + ' adına' : '') + '</p>' + (st.done.eksik ? '<p class="err">' + st.done.eksik + ' görüntü yüklenemedi; kayıt görüntüsüz gönderildi. Panelde kayda görüntü ekleyebilirsin.</p>' : '') + '<div class="acts"><a class="btn" href="' + esc(PANEL_URL) + '#k-' + st.done.no + '" target="_blank" rel="noopener">Panelde aç</a><button type="button" class="btn go" data-axt-again>Bir tane daha</button></div></div></div>';
      return;
    }
    var k = st.kind, K = k ? KIND[k] : null, kil = st.saving ? ' disabled' : '';
    var bk = bildiren(), tk = st.env.teknik || { hatalar: [] }, hn = tk.hatalar.length;
    var sec = PAGES.indexOf(st.page) < 0 && st.page ? [st.page].concat(PAGES) : PAGES;
    var gorsel = '<div class="f"><span>Ekran görüntüsü' + (st.shots.length ? ' <small style="font-weight:500;color:var(--soft)">' + st.shots.length + '/' + EN_COK + '</small>' : '') + '</span><div class="shots">' +
      st.shots.map(function (x, i) { return '<div class="shot"><img alt="Görüntü ' + (i + 1) + '" src="' + x.url + '"><button type="button" class="ciz" data-axt-ciz="' + i + '" aria-label="Görüntü ' + (i + 1) + ' üstüne çiz ya da karart" title="Üstüne çiz / karart"' + kil + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button><button type="button" data-axt-rm="' + i + '" aria-label="Görüntü ' + (i + 1) + ' kaldır"' + kil + '>×</button></div>'; }).join('') +
      (st.shots.length < EN_COK ? (canCapture() ? '<button type="button" class="btn" data-axt-cap' + kil + '>Ekranı yakala</button>' : '') + '<label class="btn gh" tabindex="-1">Görüntü seç<input type="file" accept="image/*" multiple hidden data-axt-file' + kil + '></label>' : '') + '</div></div>';
    var h = (st.err ? '<p class="err" role="alert">' + esc(st.err) + '</p>' : '') +
      '<div class="not" data-axt-bekn' + (BEK ? '' : ' hidden') + '><span>' + BEK + ' kayıt bu cihazda bekliyor</span><button type="button" class="lk" data-axt-bekl>Gör</button></div>' +
      (st.geri ? '<div class="not"><span>Kaldığın yerden devam ediyorsun' + (st.gKayip ? ' (' + st.gKayip + ' görüntüyü yeniden ekle)' : '') + '</span><button type="button" class="lk" data-axt-temiz>Temizle</button></div>' : '') +
      (EKIP.length > 1 ? '<div class="kim" role="radiogroup" aria-label="Kim bildiriyor?"><span>Kim bildiriyor?</span>' + EKIP.map(function (m) { var on = bk && m.email === bk.email; return '<button type="button" class="kisi" data-axt-kim="' + esc(m.email) + '" role="radio" aria-checked="' + on + '" style="--c:' + esc(m.color || '#1A2A5C') + '"' + kil + '><i>' + esc((m.name || m.email).charAt(0).toLocaleUpperCase('tr')) + '</i>' + esc(m.name || m.email) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="kinds" role="radiogroup" aria-label="Tür">' + Object.keys(KIND).map(function (x) { return '<button type="button" class="k ' + x + '" data-axt-kind="' + x + '" role="radio" aria-checked="' + (k === x) + '"' + kil + '><i></i>' + (x === 'tasarim' ? 'Tasarım' : KIND[x].l) + '</button>'; }).join('') + '</div>';
    if (K) {
      h += '<label class="f"><span>Başlık</span><input class="in" data-k="title" maxlength="160" placeholder="' + esc(K.ph) + '" value="' + esc(st.v.title) + '"' + kil + '></label><div class="benz" data-axt-benz hidden></div>' +
        '<div class="ikili">' + K.f.map(function (f) { return '<label class="f"><span>' + f[1] + '</span><textarea class="in" data-k="' + f[0] + '" maxlength="3000" placeholder="' + esc(f[2]) + '"' + kil + '>' + esc(st.v[f[0]] || '') + '</textarea></label>'; }).join('') + '</div>' + gorsel +
        '<div class="row" style="margin-top:12px"><label class="f"><span>Sayfa</span><select class="in" data-axt-page' + kil + '>' + sec.map(function (p) { return '<option' + (p === st.page ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>Cihaz</span><select class="in" data-axt-dev' + kil + '>' + [['telefon', 'Telefon'], ['tablet', 'Tablet'], ['bilgisayar', 'Bilgisayar']].map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === st.device ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>Önem</span><select class="in" data-axt-onem' + kil + '>' + ONEM.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === st.onem ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label></div>' +
        '<details class="ctx"><summary title="Kayda kendiliğinden eklenir">' + esc([st.env.ortam, 'ekran ' + st.env.ekran, st.env.adres].filter(Boolean).join(' · ')) + (hn ? ' · ' + hn + ' teknik olay' : '') + '</summary>' +
          (hn ? '<ul>' + tk.hatalar.map(function (x) { return '<li>' + esc(x.m) + '</li>'; }).join('') + '</ul>' : '') + '<label><input type="checkbox" data-axt-tek' + (st.tekYok ? '' : ' checked') + kil + '>Teknik bilgiyi kayda ekle</label></details>';
    } else h += '<div class="benz" data-axt-benz hidden></div>' + (st.shots.length ? gorsel : '');
    b.innerHTML = bas('Test Paneline bildir', esc((bk || ME).name) + ' adına' + (bk && ME && bk.email !== ME.email ? ' · ' + esc(ME.name) + ' hesabından' : '')) +
      '<div class="bd">' + h + '</div>' +
      '<div class="ft"><span class="m">' + (st.saving ? 'Kapatabilirsin; gönderim arkada sürer' : canCapture() ? 'Ctrl+V ile görüntü yapıştırabilirsin' : '') + '</span><button type="button" class="btn gh" data-axt-close>Kapat</button>' +
      '<button type="button" class="btn go' + (k ? ' ' + k : '') + '" data-axt-save' + (!k || st.saving ? ' disabled' : '') + '>' + (st.saving ? 'Gönderiliyor…' : 'Gönder') + '</button></div>';
    var bd = b.querySelector('.bd'); if (bd) bd.scrollTop = st.err ? 0 : sc;
    if (odk) { var y = b.querySelector('[data-k="' + odk + '"]'); if (y) { y.focus({ preventScroll: true }); try { y.setSelectionRange(y.value.length, y.value.length); } catch (e) {} } }
    benzerCiz();
  }
  async function bekleyenCiz(b) {
    var f = st, k = await kuyruk(); if (st !== f || f.gorunum !== 'bekleyen') return;
    b.innerHTML = bas('Bu cihazda bekleyenler', k.length ? k.length + ' kayıt' : '') + '<div class="bd">' + (k.length ? '<ul class="bl">' + k.map(function (x) {
      return '<li><b>' + esc(x.kayit.title) + '</b><small>' + esc([KIND[x.kayit.kind] ? KIND[x.kayit.kind].l : '', x.kayit.page, gecen(x.t), x.gorsel.length ? x.gorsel.length + ' görüntü' : ''].filter(Boolean).join(' · ')) + '</small>' + (yolda(x) ? '<small>şu an gönderiliyor…</small>' : (x.hata ? '<small class="h">' + esc(x.hata) + '</small>' : '') + '<button type="button" class="lk kir" data-axt-bsil="' + esc(x.id) + '">' + (f.silOnay === x.id ? 'Emin misin? Silmek için yine bas' : 'Sil') + '</button>') + '</li>';
    }).join('') + '</ul>' : '<div class="ok"><b>Bekleyen yok</b><p>Hepsi Test Panelinde.</p></div>') + '</div><div class="ft"><button type="button" class="btn gh" data-axt-geri>← Forma dön</button>' + (k.length ? '<button type="button" class="btn go" data-axt-dene' + (f.deniyor ? ' disabled' : '') + '>' + (f.deniyor ? 'Deneniyor…' : 'Şimdi dene') + '</button>' : '') + '</div>';
  }

  /* ---------- benzer açık kayıt: aynı hatayı ikinci kez açma, "bende de oluyor" de ---------- */
  var ACIK = null, acikYol = null, benT = 0, OYUM = {};
  /* BENZER başı: js/acadex-test.js ve panel.html'de birebir aynı (tests/test-paneli-saglam.js A9 denetler)
     Sözcüğün ilk 5 harfi karşılaştırılır. Açık kayıtlarda az geçen sözcük çok, sık geçen az puan verir; başlık ↔ başlık tam,
     başlık ↔ açıklama 0,6, açıklama ↔ açıklama 0,35 (toplamı sınırlı: uzun açıklamalar tek başına öneri çıkarmaz).
     BNZ_GENEL sözcükler (ekran, düğme, açılmıyor…) yalnız başlık ↔ başlıkta, az sayılır; tek başına yetmez. */
  var BNZ_BOS = ' bir bu ve ile icin da de gibi var yok cok daha hem ama veya ya ki mi sonra once zaman bazen hala bende the hata sorun problem '.split(' ');
  var BNZ_GENEL = ' ekran sayfa buton dugme tusla basli yazi yazil metin resim gorun gozuk pence bolum kisim alan liste menu uygul site acade telef table bilgi cihaz kart kartl acili acilm aciyo acinc calis kaliy geliy gidiy oluyo olmuy olmad cikiy cikmi yapiy yapin yapmi basin basti tikla tikli degis kapan kapat ekled eklen gonde yukle donuy ustun altin altta ustte sagda solda kucuk buyuk yanli dogru eksik bozuk kotu iyi yeni eski biraz tamam '.split(' ');
  function bnzKok(s) {
    var o = {}; String(s || '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' }[c]; })
      .split(/[^a-z0-9]+/).forEach(function (w) { if (w.length > 2 && BNZ_BOS.indexOf(w) < 0) o[w.slice(0, 5)] = 1; }); return o;
  }
  /* kaydın açıklaması: yalnız kullanıcının yazdığı alanlar (teknik kayıt, adres, ekran sayılmaz) */
  function bnzAcik(d) { d = d || {}; return [d.olan, d.beklenen, d.aciklama, d.olmali, d.neden, Array.isArray(d.adimlar) ? d.adimlar.join(' ') : ''].filter(Boolean).join(' '); }
  /* L: açık kayıtlar [{ title, page, detail }] → en benzer 3'ü */
  function benzerler(baslik, acik, sayfa, L) {
    var qb = bnzKok(baslik), qa = bnzKok(acik), W = Object.keys(Object.assign({}, qa, qb)); if (!W.length || !L.length) return [];
    var R = L.map(function (x) { return { x: x, b: bnzKok(x.title), a: bnzKok(bnzAcik(x.detail)) }; }), df = {}, N = L.length + 20;
    W.forEach(function (w) { df[w] = R.filter(function (r) { return r.b[w] || r.a[w]; }).length; });
    return R.map(function (r) {
      var p = 0, ac = 0;
      W.forEach(function (w) {
        var g = BNZ_GENEL.indexOf(w) >= 0, v = Math.log(N / (df[w] + 1)) / Math.log(N);
        if (qb[w] && r.b[w]) p += g ? v * .4 : v;
        else if (g) return;
        else if ((qb[w] && r.a[w]) || (qa[w] && r.b[w])) p += v * .6;
        else if (qa[w] && r.a[w]) ac += v * .35;
      });
      p += Math.min(ac, .6); return { x: r.x, p: p ? p + (r.x.page === sayfa ? .15 : 0) : 0 };
    }).filter(function (y) { return y.p >= .62; }).sort(function (y, z) { return z.p - y.p; }).slice(0, 3).map(function (y) { return y.x; });
  }
  /* BENZER sonu */
  /* açık kayıtlar ve bu hesabın oyları: 2 dk bellekte. Ayrıntıdan yalnız yazılan metin istenir (teknik kayıt inmez). */
  function acikAl() {
    if (ACIK && Date.now() - ACIK.t < 120000) return Promise.resolve(ACIK.l);
    if (acikYol) return acikYol;
    var al = async function () {
      var c = sb(), r = await sure(c.from('tp_items').select('id,no,title,page,kind,status,olan:detail->>olan,beklenen:detail->>beklenen,aciklama:detail->>aciklama,olmali:detail->>olmali,neden:detail->>neden,adimlar:detail->adimlar').in('status', ['yeni', 'inceleniyor', 'duzeltildi']).order('created_at', { ascending: false }).limit(400), 20000);
      if (r.error) throw r.error;
      var o = await sure(c.from('tp_votes').select('item_id').eq('email', ME.email), 20000).catch(function () { return {}; }); (o.data || []).forEach(function (v) { OYUM[v.item_id] = 1; });
      ACIK = { t: Date.now(), l: (r.data || []).map(function (x) { return { id: x.id, no: x.no, title: x.title, page: x.page, kind: x.kind, detail: { olan: x.olan, beklenen: x.beklenen, aciklama: x.aciklama, olmali: x.olmali, neden: x.neden, adimlar: x.adimlar } }; }) }; return ACIK.l;
    };
    acikYol = al().then(function (l) { acikYol = null; return l; }, function (e) { acikYol = null; throw e; }); return acikYol;
  }
  function benzerAra(hemen) {
    clearTimeout(benT); if (!st || st.done) return;
    var f = st, is = async function () {
      try {
        var L = await acikAl(); if (st !== f || f.done) return;
        var ac = f.kind ? KIND[f.kind].f.map(function (a) { return f.v[a[0]] || ''; }).join(' ') : '';
        f.benzer = f.kind && String(f.v.title || '').trim().length + ac.trim().length >= 4 ? benzerler(f.v.title, ac, f.page, L) : [];
        /* "Genel" her şeyin düştüğü sayfa: oradaki kayıtların bu ekranla ilgisi yok */
        f.sayfada = /Genel$/.test(f.page || '') ? [] : L.filter(function (x) { return x.page === f.page; });
        benzerCiz();
      } catch (e) { /* bağlantı yok: öneri çıkmaz, form çalışır */ }
    };
    if (hemen === true) is(); else benT = setTimeout(is, 300);
  }
  function benzerCiz() {
    var k = root && root.querySelector('[data-axt-benz]'); if (!k || !st) return;
    var f = st, B = f.benzer || [], S = f.sayKapat ? [] : f.sayfada || [], L = B.length ? B : S.slice(0, 3), ac = B.length || !f.kind || f.sayAc; k.hidden = !L.length; if (!L.length) { k.innerHTML = ''; return; }
    k.innerHTML = '<div class="bb"><b>' + (B.length ? 'Bunlardan biri mi?' : 'Bu sayfada ' + S.length + ' açık kayıt var') + '</b>' + (B.length ? '' : (f.kind ? '<button type="button" class="lk" data-axt-sayac aria-expanded="' + !!f.sayAc + '">' + (f.sayAc ? 'Gizle' : 'Göster') + '</button>' : '') + '<button type="button" class="lk kp" data-axt-saykapat aria-label="Bu listeyi kapat">×</button>') + '</div>' +
      (ac ? L.map(function (x) { return '<p><a href="' + esc(PANEL_URL) + '#k-' + esc(x.no) + '" target="_blank" rel="noopener" title="' + esc(x.title) + '">#' + esc(x.no) + ' ' + esc(x.title) + '</a><button type="button" class="lk" data-axt-oy="' + esc(x.id) + '"' + (OYUM[x.id] ? ' disabled' : '') + '>' + (OYUM[x.id] ? '✓ eklendi' : 'Bende de oluyor') + '</button></p>'; }).join('') + (!B.length && S.length > 3 ? '<small>ve ' + (S.length - 3) + ' kayıt daha; yazdıkça en benzeri çıkar</small>' : '') : '') +
      (f.oyVerdi ? '<small class="t" role="status">Oyun eklendi. Aynı hataysa ayrıca göndermene gerek yok.</small>' : '');
  }

  async function addFiles(list) {
    var f = st; if (!f) return; f.err = '';
    var arr = Array.prototype.filter.call(list || [], function (x) { return /^image\//.test(x.type) || /\.(heic|heif)$/i.test(x.name || ''); });
    if (list && list.length && !arr.length) f.err = 'Yalnızca görüntü dosyası eklenebilir.';
    if (f.shots.length + arr.length > EN_COK) f.err = 'En fazla ' + EN_COK + ' görüntü eklenebilir; fazlası alınmadı.';
    for (var i = 0; i < arr.length && f.shots.length < EN_COK; i++) {
      try { var x = await fromFile(arr[i]); x.url = URL.createObjectURL(x.blob); f.shots.push(x); f.gKayip = 0; } catch (e) { f.err = e.message; }
    }
    if (st === f) { taslakYaz(); paint(); }
  }
  /* sonuç, gönderen formun kendisine yazılır; form kapandıysa altta kısa not çıkar */
  function bitti(f, d) {
    f.saving = false; f.done = d; f.shots.forEach(function (s) { URL.revokeObjectURL(s.url); }); f.shots = [];
    if (st === f) { paint(); var g = root.querySelector('.box .go'); if (g) g.focus({ preventScroll: true }); } else soyle(d.bekliyor ? 'Kayıt gönderilemedi, bu cihazda bekliyor' : '#' + d.no + ' Test Paneline eklendi' + (d.eksik ? ' (' + d.eksik + ' görüntü yüklenemedi)' : ''));
  }
  async function save() {
    var f = st; if (!f || f.saving || f.done) return;
    var title = String(f.v.title || '').trim();
    f.err = title.length < 3 ? 'Kısa bir başlık yaz (en az 3 harf).' : '';
    if (f.err) { paint(); return; }
    f.saving = true; paint();
    var bk = bildiren(), d = { ortam: f.v.ortam || f.env.ortam, ekran: f.env.ekran, adres: f.env.adres };
    KIND[f.kind].f.forEach(function (x) { var v = String(f.v[x[0]] || '').trim(); if (v) d[x[0]] = v; });
    if (!f.tekYok && f.env.teknik) d.teknik = f.env.teknik;
    var kayit = { kind: f.kind, title: title, page: f.page, device: f.device, detail: d, source: 'uygulama', reporter_email: bk ? bk.email : null, priority: f.onem || 'normal' };
    var x = { id: kimlik(), kayit: kayit, gorsel: [], t: Date.now(), simdi: Date.now(), deneme: 0 }, yer = '';
    try { for (var i = 0; i < f.shots.length; i++) x.gorsel.push({ buf: await f.shots[i].blob.arrayBuffer(), type: f.shots[i].type, ext: f.shots[i].ext }); } catch (e) {}
    taslakSil(); yer = await kuyrugaKoy(x);
    try {
      var s = await gonder(sb(), x); await kuyruktanSil(x.id); ACIK = null;
      bitti(f, { no: s.no, title: s.title, eksik: s.eksik, kim: bk && ME && bk.email !== ME.email ? bk.name : '' });
      bosalt();
    } catch (e) {
      x.simdi = 0; if (hataTuru(e) === 'red') { x.deneme = 1; x.hata = turkce(e); }
      if (yer) { yer = await kuyrugaKoy(x); await kuyruk(); }
      if (yer) { bitti(f, { bekliyor: true, neden: turkce(e), gorselsiz: yer === 'gorselsiz' }); return; }
      /* cihazda hiç yer yok: form olduğu gibi kalır, yazılan silinmez */
      f.saving = false; f.err = 'Gönderilemedi ve cihazda saklanamadı (depolama kapalı ya da dolu). Pencereyi kapatmadan tekrar dene.';
      if (st === f) paint(); else if (!st && !TASLAK) { TASLAK = f; soyle('Kayıt gönderilemedi; Bildir\'e basıp tekrar dene'); }
    }
  }
  async function onClick(e) {
    var t = e.target, x, f = st;
    if (t.closest('[data-axt-open]')) { if (t.closest('.fab') && Date.now() - surukleBitti < 400) return; open(); return; }
    if (!f) return;
    if (t.closest('[data-axt-close]')) { close(); return; }
    if (t.closest('[data-axt-again]')) { st = bosForm(); paint(); benzerAra(true); return; }
    if (t.closest('[data-axt-temiz]')) { f.shots.forEach(function (s) { URL.revokeObjectURL(s.url); }); taslakSil(); st = bosForm(); paint(); benzerAra(true); return; }
    if (t.closest('[data-axt-sayac]')) { f.sayAc = !f.sayAc; benzerCiz(); var sa = root.querySelector('[data-axt-sayac]'); if (sa) sa.focus(); return; }
    if (t.closest('[data-axt-saykapat]')) { f.sayKapat = true; benzerCiz(); return; }
    if (t.closest('[data-axt-bekl]')) { if (f.done) st = f = bosForm(); f.gorunum = 'bekleyen'; paint(); return; }
    if (t.closest('[data-axt-geri]')) { f.gorunum = ''; f.silOnay = ''; paint(); return; }
    if (t.closest('[data-axt-dene]')) { f.deniyor = true; paint(); await bosalt(true); f.deniyor = false; if (st === f) paint(); return; }
    if ((x = t.closest('[data-axt-bsil]'))) {
      var id = x.getAttribute('data-axt-bsil'); if (f.silOnay !== id) { f.silOnay = id; paint(); return; }
      f.silOnay = ''; var eski = (await kuyruk()).filter(function (y) { return y.id === id; })[0]; await kuyruktanSil(id); await kuyruk(); if (st === f) paint();
      if (eski && eski.gorsel.length) try { var s1 = await oturum(sb()); if (s1) sb().storage.from(BUCKET).remove(eski.gorsel.map(function (g, i) { return s1.user.id + '/' + id + '-' + i + '.' + (g.ext || 'jpg'); })).catch(function () {}); } catch (er) {}
      return;
    }
    if ((x = t.closest('[data-axt-oy]'))) {
      var oid = x.getAttribute('data-axt-oy'); x.disabled = true;
      var r = await sb().from('tp_votes').insert({ item_id: oid }); if (r.error && r.error.code !== '23505') { x.disabled = false; f.err = 'Eklenemedi: ' + mesaj(r.error); if (st === f) paint(); return; }
      OYUM[oid] = 1; f.oyVerdi = true; if (st === f) benzerCiz(); return;
    }
    if (f.saving) return;
    if ((x = t.closest('[data-axt-kim]'))) { f.bildiren = x.getAttribute('data-axt-kim'); lsKoy(LS_BILDIREN, f.bildiren); paint(); var kb = root.querySelector('.kisi[aria-checked="true"]'); if (kb) kb.focus({ preventScroll: true }); return; }
    if ((x = t.closest('[data-axt-kind]'))) { turDegis(f, x.getAttribute('data-axt-kind')); f.err = ''; taslakYaz(); paint(); benzerAra(true); var ti = root.querySelector('[data-k="title"]'); if (ti && !ti.value) ti.focus(); return; }
    if ((x = t.closest('[data-axt-rm]'))) { var rm = f.shots.splice(+x.getAttribute('data-axt-rm'), 1)[0]; if (rm) URL.revokeObjectURL(rm.url); taslakYaz(); paint(); return; }
    if ((x = t.closest('[data-axt-ciz]'))) {
      var sh = f.shots[+x.getAttribute('data-axt-ciz')]; if (!sh) return;
      try { var C = await cizici(), yeni = await C.ac(sh.blob); if (yeni) { URL.revokeObjectURL(sh.url); sh.blob = yeni.blob; sh.type = yeni.type; sh.ext = yeni.ext; sh.url = URL.createObjectURL(yeni.blob); } } catch (er) { f.err = er.message; }
      if (st === f) paint(); return;
    }
    if (t.closest('[data-axt-cap]')) {
      try { var s = await captureScreen(); if (s && s.blob) { s.url = URL.createObjectURL(s.blob); f.shots.push(s); if (st === f) { taslakYaz(); paint(); } } }
      catch (er) { if (er && er.name !== 'NotAllowedError' && er.name !== 'AbortError') { f.err = 'Ekran yakalanamadı; görüntüyü seçerek ekleyebilirsin.'; if (st === f) paint(); } }
      return;
    }
    if (t.closest('[data-axt-save]')) save();
  }
  /* tür değişince yazılan metin yeni türün karşılık gelen kutusuna geçer */
  function turDegis(f, y) {
    var e = f.kind; if (e && e !== y) KIND[e].f.forEach(function (a, i) { var b = KIND[y].f[i]; if (a[0] !== b[0] && f.v[a[0]] && !f.v[b[0]]) { f.v[b[0]] = f.v[a[0]]; delete f.v[a[0]]; } });
    f.kind = y;
  }

  /* ---------- kimlik: yalnız test ekibi ---------- */
  /* 02.12.2026: tek deneme yetmiyordu (telefonda Supabase geç yüklenir, oturum o an tazelenir, ağ gidip gelir;
     düğme o oturum boyunca hiç çıkmıyordu). Kesin "ekipte değil" cevabına kadar yeniden bakılır. */
  var deneme = 0, sayac = 0, dinliyor = false, kuyrukSaat = 0, calisiyor = false, yok = '';
  function yeniden() { clearTimeout(sayac); if (deneme >= 8) return; sayac = setTimeout(init, Math.min(60000, 1500 * Math.pow(2, deneme++))); }
  async function kur(me, ekip) {
    ME = me; EKIP = ekip || []; sarmala();
    if (!uye(ME.email)) EKIP.unshift({ email: ME.email, name: ME.name, color: ME.color });
    mount(); bekci(); if (st && !st.done && !st.saving) paint();
    await eskiyiTasi(); await kuyruk(); bosalt();
    if (!kuyrukSaat) kuyrukSaat = setInterval(function () { if (ME && BEK) bosalt(); }, 45000);
  }
  function kaldir() { if (st) close(); ME = null; if (root) root.remove(); root = null; st = null; Array.prototype.forEach.call(document.querySelectorAll('.axt-ic'), function (b) { b.remove(); }); var s = document.getElementById('axt-css'); if (s) s.remove(); }
  function dinle_(c) {
    if (dinliyor) return; dinliyor = true;
    window.addEventListener('online', function () { deneme = 0; if (ME) bosalt(); else init(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (ME) { bekci(); bosalt(); } else { deneme = 0; init(); } });
    try { c.auth.onAuthStateChange(function (ev, ses) { if (ev === 'SIGNED_OUT') { yok = ''; kaldir(); return; } if (ses && ses.user && (!ME || String(ses.user.email || '').toLowerCase() !== ME.email)) { deneme = 0; setTimeout(init, 300); } }); } catch (e) { }
  }
  async function init() {
    if (calisiyor) return; calisiyor = true;
    try {
      var c = sb(); if (!c) return yeniden();   /* Supabase kütüphanesi henüz yüklenmedi */
      dinle_(c);
      var s1 = await oturum(c), u = s1 && s1.user; if (!u) return yeniden();
      var email = String(u.email || '').toLowerCase();
      if (yok === email) return;   /* bu sayfada sunucu "ekipte değil" dedi: öğrencide her sekme dönüşünde yeniden sorulmaz */
      /* bu cihazda daha önce doğrulanmış üye: düğme ağ beklemeden çıkar */
      var onb = lsAl(LS_EKIP, null);
      if (!ME && onb && onb.email === email && onb.me && onb.me.email === email) kur(onb.me, onb.ekip);
      var r = await c.from('tp_members').select('email,name,color').eq('email', email).maybeSingle();
      if (r.error) return yeniden();   /* ağ ya da sunucu hatası: düğme (varsa) kalır, sonra yine bakılır */
      if (!r.data) { yok = email; lsKoy(LS_EKIP, null); kaldir(); return; }   /* ekipte değil: sessiz */
      var ek = await c.from('tp_members').select('email,name,color').order('name');
      var ekip = (ek.data || []).map(function (m) { return { email: String(m.email).toLowerCase(), name: m.name, color: m.color }; });
      if (!ekip.length && onb && onb.email === email) ekip = onb.ekip || [];
      var me = { email: String(r.data.email).toLowerCase(), name: r.data.name, color: r.data.color };
      lsKoy(LS_EKIP, { email: email, me: me, ekip: ekip, t: Date.now() });
      deneme = 0; await kur(me, ekip);
    } catch (e) { yeniden(); }
    finally { calisiyor = false; }
  }
  window.acadexTest = { open: function () { if (ME) { mount(); open(); } }, yenile: function () { deneme = 0; init(); }, _: { benzerler: benzerler, ayikla: ayikla, hataTuru: hataTuru, eksikSutun: eksikSutun } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 1200); });
  else setTimeout(init, DIS ? 100 : 1200);
})();
