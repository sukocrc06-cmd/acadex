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
   - Kayıt kaybolmaz: görüntü yüklenemezse kayıt görüntüsüz gider (haber verilir); bağlantı ya
     da oturum yoksa kayıt bu cihazda bekler, düğmede "1 bekliyor" yazar, ilk fırsatta gider.
   - Hatalar Türkçe ve ne yapılacağını söyler.
   02.12.2026 (test ekibi: "düğme bazen kayboluyor", "telefonda/tablette hiç çıkmıyor", "giden her kayıt panele düşsün"):
   - Düğme her katmanın üstünde (BUTON_Z): MedLab/Kids tam ekran katmanları, pencereler artık örtmez. Bir şeyi
     örterse testçi düğmeyi sürükleyip kenara taşır; yer cihazda hatırlanır (LS_YER), ekran dönünce ekrana sığdırılır.
   - Özet kartında ve sınav salonunda gizlenmez, küçük yuvarlak düğmeye döner.
   - Açılış tek denemelik değil: Supabase kütüphanesi geç yüklenirse, oturum o an okunamazsa ya da ağ yoksa
     yeniden denenir (yeniden()); oturum açılınca / bağlantı gelince / sekmeye dönünce yine bakılır. Bu cihazda
     daha önce doğrulanmış ekip üyesine düğme ağ beklemeden çıkar (LS_EKIP); sunucu "ekipte değil" derse kalkar.
   - Bekçi (bekci): sayfa düğmeyi DOM'dan silerse ya da stil kaybolursa geri koyar.
   - Kayıt önce cihaza yazılır, sonra gönderilir (önce kuyruk): sekme kapansa da kaybolmaz. Her kaydın kendi
     kimliği (id) var; yeniden gönderimde ikinci kopya açılmaz ("duplicate key" = zaten gitti). Gidemeyen bir kayıt
     kuyruğun geri kalanını tıkamaz.
   ========================================================================== */
(function () {
  'use strict';
  var BUCKET = 'test-panel';
  var PANEL_URL = 'panel.html';
  var TAB_PAGE = { home: 'Bugün', planner: 'Çalışma planlayıcı', notebook: 'Çalışma defteri', cards: 'Bilgi kartları', sourcehub: 'Kaynakla çalış', studylab: 'Study Lab', medlab: 'MedLab', docs: 'Belgelerim', feed: 'Bölüm akışı', acadexsunum: 'Acadex sunum', exams: 'Sınav platformu', settings: 'Ayarlar', sandbox: 'Genel', 'sandbox-interaction': 'Genel' };
  var PAGES = ['Bugün', 'Çalışma planlayıcı', 'Çalışma defteri', 'Bilgi kartları', 'Özet kartı', 'Kaynakla çalış', 'Study Lab', 'MedLab', 'Belgelerim', 'Bölüm akışı', 'Acadex sunum', 'Sınav platformu', 'Ayarlar', 'Acadia', 'Menü / üst bar', 'Genel'];
  var KIND = {
    hata: { l: 'Hata', ph: 'ör. "Çevir" düğmesine basınca kart açılmıyor', f: [['olan', 'Ne oldu?', 'ör. Ekran bir saniye donuyor, kart dönmüyor.'], ['beklenen', 'Ne olmalıydı?', 'ör. Kartın arka yüzü açılmalıydı.']] },
    tasarim: { l: 'Tasarım eksiği', ph: 'ör. Başlık telefonda düğmenin altında kalıyor', f: [['aciklama', 'Ne eksik ya da yanlış görünüyor?', ''], ['olmali', 'Nasıl olmalı? (fikrin varsa)', '']] },
    oneri: { l: 'Öneri', ph: 'ör. Zamanlayıcı bitince ses çalsın', f: [['aciklama', 'Önerin ne?', ''], ['neden', 'Neden işe yarar?', '']] }
  };

  var sb = function () { try { return supabaseClient; } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ME = null, USER = null, root = null, st = null, EKIP = [];
  var LS_BILDIREN = 'axt-bildiren', LS_KUYRUK = 'axt-kuyruk', LS_EKIP = 'axt-ekip', LS_YER = 'axt-yer';
  var BUTON_Z = 2147482000;   /* sayfadaki her katmanın üstü; Kids test girişi (2147483000) yine üstte */
  var lsAl = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var lsKoy = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  function uye(email) { email = String(email || '').toLowerCase(); for (var i = 0; i < EKIP.length; i++) if (EKIP[i].email === email) return EKIP[i]; return null; }
  function bildiren() { var e = st && st.bildiren || lsAl(LS_BILDIREN, '') || (ME && ME.email); return uye(e) || ME; }
  /* teknik hata → Türkçe, ne yapılacağını söyleyen cümle */
  function turkce(e) {
    var m = String((e && (e.message || e.error_description || e.error)) || e || '');
    if (/Failed to fetch|NetworkError|network|Load failed|ERR_INTERNET|timeout/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor. Kayıt bu cihazda bekliyor; bağlantı gelince kendiliğinden gönderilecek.';
    if (/row-level security|violates row|permission denied|42501|not authorized|Unauthorized|JWT|jwt|token/i.test(m)) return 'Oturum doğrulanamadı (bu tarayıcıda giriş süresi dolmuş ya da hesap değişmiş olabilir). Kayıt bu cihazda bekliyor; acadex.com.tr\'de yeniden giriş yapınca kendiliğinden gönderilecek.';
    if (/Payload too large|413|exceeded the maximum|too large/i.test(m)) return 'Görüntü çok büyük. Daha küçük bir görüntü seç ya da görüntüsüz gönder.';
    if (/duplicate key/i.test(m)) return 'Bu kayıt zaten gönderilmiş.';
    return 'Gönderilemedi: ' + m + '. Kayıt bu cihazda bekliyor, tekrar denenecek.';
  }

  /* 20.11.2026: Acadex Kids da aynı düğmeyi kullanır (kids/assets/kids-test.js). Kids kendi sayfa
     listesini, o anki sayfayı ve adresi window.ACADEX_TEST_SAYFA ile verir: { liste, bul(), adres() } */
  var DIS = window.ACADEX_TEST_SAYFA || null;
  if (DIS && DIS.liste && DIS.liste.length) PAGES = DIS.liste.slice();
  function curPage() {
    if (DIS && DIS.bul) { try { var p = DIS.bul(); if (p) return p; } catch (e) {} }
    if (document.querySelector('#axa-layer .axa.in')) return 'Acadia';
    var r = document.querySelector('.axr-card'); if (r && r.getClientRects().length) return 'Özet kartı';
    var t = 'home'; try { t = currentActiveTab || 'home'; } catch (e) {}
    return TAB_PAGE[t] || 'Genel';
  }
  function env() {
    var ua = navigator.userAgent || '', touch = navigator.maxTouchPoints > 1, w = Math.min(screen.width || innerWidth, screen.height || innerHeight);
    var kind = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && touch) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : (/Mobi|iPhone|Android/i.test(ua) || (touch && w < 600)) ? 'telefon' : 'bilgisayar';
    var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    var br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
    return { kind: kind, ortam: [os, br].filter(Boolean).join(' · '), ekran: innerWidth + '×' + innerHeight, adres: DIS && DIS.adres ? (function () { try { return DIS.adres(); } catch (e) { return location.pathname + location.hash; } })() : (location.pathname.split('/').pop() || '/') + (function () { try { return currentActiveTab ? '#' + currentActiveTab : location.hash; } catch (e) { return location.hash; } })() };
  }

  /* ---------- görüntü ---------- */
  function shrinkCanvas(src, w, h) {
    var sc = Math.min(1, 1800 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * sc); c.height = Math.round(h * sc); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    var webp = c.toDataURL('image/webp', .1).indexOf('data:image/webp') === 0, type = webp ? 'image/webp' : 'image/jpeg';
    return new Promise(function (res) { c.toBlob(function (b) { res({ blob: b, type: type, ext: webp ? 'webp' : 'jpg' }); }, type, .86); });
  }
  function fromFile(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { shrinkCanvas(im, im.naturalWidth, im.naturalHeight).then(function (x) { URL.revokeObjectURL(u); res(x); }); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Görüntü okunamadı')); };
      im.src = u;
    });
  }
  var canCapture = function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && matchMedia('(pointer:fine)').matches; };
  async function captureScreen() {
    root.hidden = true;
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
      root.hidden = false;
    }
  }

  /* ---------- arayüz ---------- */
  var CSS = '' +
    '#axt{--ink:#1A2A5C;--navy:#0D1838;--paper:#FBF8F0;--card:#FFFDF8;--line:#D9D3C3;--soft:#6A7593;--hata:#D64545;--hata-d:#A92F2F;--tas:#2F6BFF;--tas-d:#1F4FCC;--one:#1E8A55;--one-d:#156B41;font-family:"Instrument Sans",system-ui,sans-serif;color:var(--navy)}' +
    '#axt [hidden]{display:none!important}' +
    '#axt .fab{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:' + BUTON_Z + ';touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 16px 8px 12px;border:1.5px solid var(--ink);border-radius:999px;background:var(--card);box-shadow:2px 2px 0 var(--ink);font:700 14px/1 "Instrument Sans",system-ui,sans-serif;color:var(--navy);cursor:pointer}' +
    '#axt .fab:hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 var(--ink)}' +
    '#axt .dots{display:inline-flex;gap:3px}#axt .dots i{width:8px;height:8px;border-radius:50%}' +
    '#axt .dots i:nth-child(1){background:var(--hata)}#axt .dots i:nth-child(2){background:var(--tas)}#axt .dots i:nth-child(3){background:var(--one)}' +
    '@media (max-width:760px){#axt .fab{right:12px;bottom:calc(77px + env(safe-area-inset-bottom,0px));min-height:40px;padding:6px 12px 6px 10px;font-size:13px}}' +
    /* özet kartı / sınav salonu: gizlenmez, yalnız küçülür */
    'body.axr-open #axt .fab,body.axs-hall-on #axt .fab{gap:0;width:44px;padding:0;justify-content:center;font-size:0;opacity:.85}' +
    '#axt .fab.tut{cursor:grabbing;opacity:.9;box-shadow:4px 4px 0 var(--ink)}' +
    '#axt .veil{position:fixed;inset:0;z-index:' + (BUTON_Z + 10) + ';background:rgba(13,24,56,.4)}' +
    '#axt .box{position:fixed;left:50%;top:50%;z-index:' + (BUTON_Z + 11) + ';width:min(560px,calc(100% - 24px));max-height:calc(100dvh - 24px);display:flex;flex-direction:column;transform:translate(-50%,-50%);background:var(--paper);border:1.5px solid var(--ink);border-radius:18px;box-shadow:5px 5px 0 var(--ink)}' +
    '#axt .hd{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 18px;border-bottom:1px solid #E4DECF;background:var(--card);border-radius:16px 16px 0 0}' +
    '#axt .hd h3{margin:0;font:800 18px "Bricolage Grotesque",system-ui,sans-serif}#axt .hd small{color:var(--soft);font-size:12.5px}' +
    '#axt .x{margin-left:auto;width:40px;height:40px;border:0;border-radius:10px;background:none;font-size:24px;line-height:1;color:var(--navy);cursor:pointer}' +
    '#axt .bd{overflow:auto;padding:16px 18px;overscroll-behavior:contain}' +
    '#axt .ft{display:flex;align-items:center;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #E4DECF;background:var(--card);border-radius:0 0 16px 16px}' +
    '#axt .ft .m{margin-right:auto;font-size:12.5px;color:var(--soft)}' +
    '#axt .kim{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 14px}#axt .kim>span{width:100%;font-weight:700;font-size:13.5px}' +
    '#axt .kc{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 12px 4px 4px;border:2px solid var(--line);border-radius:999px;background:var(--card);font:700 14px "Instrument Sans",system-ui,sans-serif;color:var(--navy);cursor:pointer}' +
    '#axt .kc i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--c);color:#fff;font:800 14px/1 "Bricolage Grotesque",system-ui,sans-serif;font-style:normal}' +
    '#axt .kc[aria-pressed="true"]{border-color:var(--c);box-shadow:2px 2px 0 var(--c);background:#fff}' +
    '#axt .fab .bek{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--hata);color:#fff;font-size:12px}' +
    '#axt .kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}' +
    '#axt .k{min-height:46px;border:2px solid var(--line);border-radius:12px;background:var(--card);font:800 14.5px "Bricolage Grotesque",system-ui,sans-serif;color:var(--navy);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px}' +
    '#axt .k i{width:10px;height:10px;border-radius:50%;background:var(--c)}' +
    '#axt .k.hata{--c:var(--hata);--b:#FDEDEB}#axt .k.tasarim{--c:var(--tas);--b:#EAF0FF}#axt .k.oneri{--c:var(--one);--b:#E5F4EC}' +
    '#axt .k[aria-pressed="true"]{border-color:var(--c);background:var(--b);box-shadow:2px 2px 0 var(--c)}' +
    '#axt label.f{display:block;margin:0 0 12px}#axt label.f>span{display:block;margin:0 0 5px;font-weight:700;font-size:13.5px}' +
    '#axt .in{width:100%;min-height:44px;padding:9px 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;font:16px/1.4 "Instrument Sans",system-ui,sans-serif;color:var(--navy);box-sizing:border-box}' +
    '#axt textarea.in{min-height:70px;resize:vertical}#axt .in:focus{outline:none;border-color:var(--ink);box-shadow:0 0 0 3px rgba(47,107,255,.15)}' +
    '#axt .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '#axt .ctx{margin:0 0 12px;padding:8px 12px;border:1px dashed var(--line);border-radius:10px;font:500 12px "JetBrains Mono",ui-monospace,monospace;color:var(--soft);overflow-wrap:anywhere}' +
    '#axt .shots{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '#axt .shot{position:relative;width:92px;height:70px;border:1px solid var(--line);border-radius:9px;overflow:hidden;background:#EEE}' +
    '#axt .shot img{width:100%;height:100%;object-fit:cover;object-position:top}' +
    '#axt .shot button{position:absolute;right:3px;top:3px;width:26px;height:26px;border:0;border-radius:50%;background:rgba(13,24,56,.8);color:#fff;font-weight:800;cursor:pointer}' +
    '#axt .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:8px 14px;border:1.5px solid var(--ink);border-radius:999px;background:var(--card);box-shadow:2px 2px 0 var(--ink);font:700 14px "Instrument Sans",system-ui,sans-serif;color:var(--navy);cursor:pointer;white-space:nowrap}' +
    '#axt .btn.go{background:var(--navy);color:#fff}#axt .btn.go.hata{background:var(--hata);border-color:var(--hata-d);box-shadow:2px 2px 0 var(--hata-d)}#axt .btn.go.tasarim{background:var(--tas);border-color:var(--tas-d);box-shadow:2px 2px 0 var(--tas-d)}#axt .btn.go.oneri{background:var(--one);border-color:var(--one-d);box-shadow:2px 2px 0 var(--one-d)}' +
    '#axt .btn.gh{box-shadow:none;border-color:var(--line)}#axt .btn[disabled]{opacity:.55;pointer-events:none}' +
    '#axt .err{margin:0 0 12px;padding:9px 12px;border-radius:10px;background:#FDEDEB;color:#A92F2F;font-size:14px}' +
    '#axt .ok{padding:26px 10px 10px;text-align:center}#axt .ok b{display:block;font:800 22px "Bricolage Grotesque",system-ui,sans-serif;margin-bottom:6px}#axt .ok p{margin:0 0 16px;color:#4B5675}' +
    '#axt .ok .acts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}' +
    '@media (max-width:760px){#axt .box{left:0;top:auto;bottom:0;width:100%;max-height:92dvh;transform:none;border-radius:18px 18px 0 0;border-width:1.5px 0 0;box-shadow:0 -10px 40px -10px rgba(13,24,56,.5)}#axt .row{grid-template-columns:1fr}#axt .ft .m{display:none}}';

  /* ---------- düğmenin yeri: sürükle, hatırla, ekrana sığdır ---------- */
  var surukleBitti = 0;
  function yerUygula() {
    var f = root && root.querySelector('.fab'), y = lsAl(LS_YER, null); if (!f) return;
    if (!y || typeof y.x !== 'number' || typeof y.y !== 'number') { ['left', 'top', 'right', 'bottom'].forEach(function (k) { f.style.removeProperty(k); }); return; }
    var w = f.offsetWidth || 96, h = f.offsetHeight || 44, vw = innerWidth, vh = innerHeight;
    var x = Math.max(4, Math.min(vw - w - 4, y.x * vw - w / 2)), t = Math.max(4, Math.min(vh - h - 4, y.y * vh - h / 2));
    f.style.setProperty('left', Math.round(x) + 'px', 'important'); f.style.setProperty('top', Math.round(t) + 'px', 'important');
    f.style.setProperty('right', 'auto', 'important'); f.style.setProperty('bottom', 'auto', 'important');
  }
  function surukle(f) {
    var bas = null;
    f.addEventListener('pointerdown', function (e) { if (e.button > 0) return; var r = f.getBoundingClientRect(); bas = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, oyna: false }; });
    f.addEventListener('pointermove', function (e) {
      if (!bas || e.pointerId !== bas.id) return;
      if (!bas.oyna) { if (Math.abs(e.clientX - bas.x) + Math.abs(e.clientY - bas.y) < 8) return; bas.oyna = true; f.classList.add('tut'); try { f.setPointerCapture(e.pointerId); } catch (er) { } }
      e.preventDefault();
      var w = f.offsetWidth, h = f.offsetHeight, x = Math.max(4, Math.min(innerWidth - w - 4, e.clientX - bas.dx)), t = Math.max(4, Math.min(innerHeight - h - 4, e.clientY - bas.dy));
      f.style.setProperty('left', x + 'px', 'important'); f.style.setProperty('top', t + 'px', 'important'); f.style.setProperty('right', 'auto', 'important'); f.style.setProperty('bottom', 'auto', 'important');
    });
    var birak = function (e) {
      if (!bas || (e && e.pointerId !== bas.id)) return;
      if (bas.oyna) { var r = f.getBoundingClientRect(); lsKoy(LS_YER, { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }); surukleBitti = Date.now(); f.classList.remove('tut'); }
      bas = null;
    };
    f.addEventListener('pointerup', birak); f.addEventListener('pointercancel', birak);
    f.addEventListener('dblclick', function () { lsKoy(LS_YER, null); yerUygula(); });   /* çift tık: varsayılan yere dön */
  }
  /* bekçi: sayfa düğmeyi silerse ya da stil kaybolursa geri koyar (Kids ekran değiştirirken, SPA yeniden çizerken) */
  function bekci() {
    if (!ME || !root) return;
    if (!document.getElementById('axt-css')) { var s = document.createElement('style'); s.id = 'axt-css'; s.textContent = CSS; document.head.appendChild(s); }
    if (!root.isConnected && document.body) document.body.appendChild(root);
    if (!root.querySelector('.fab')) { root.insertAdjacentHTML('afterbegin', FAB); surukle(root.querySelector('.fab')); rozet(); }
    if (!st) yerUygula();
  }
  var FAB = '<button type="button" class="fab" data-axt-open title="Test Paneline bildir (sürükleyerek taşıyabilirsin)"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>Bildir</button>';
  function mount() {
    if (root && root.isConnected) return;
    if (root) { bekci(); return; }
    var eski = document.getElementById('axt'); if (eski) eski.remove();
    var s = document.getElementById('axt-css'); if (!s) { s = document.createElement('style'); s.id = 'axt-css'; s.textContent = CSS; document.head.appendChild(s); }
    root = document.createElement('div'); root.id = 'axt';
    root.innerHTML = FAB;
    document.body.appendChild(root);
    surukle(root.querySelector('.fab')); yerUygula();
    window.addEventListener('resize', function () { if (!st) yerUygula(); });
    setInterval(bekci, 2500);
    root.addEventListener('click', onClick);
    root.addEventListener('change', function (e) { if (e.target.matches('[data-axt-file]')) { addFiles(e.target.files); e.target.value = ''; } });
    root.addEventListener('input', function (e) { if (st && e.target.matches('[data-k]')) st.v[e.target.getAttribute('data-k')] = e.target.value; });
    document.addEventListener('paste', function (e) {
      if (!st || st.done) return;
      var fl = []; Array.prototype.forEach.call((e.clipboardData && e.clipboardData.items) || [], function (i) { if (i.kind === 'file' && /^image\//.test(i.type)) { var f = i.getAsFile(); if (f) fl.push(f); } });
      if (fl.length) { e.preventDefault(); addFiles(fl); }
    });
    document.addEventListener('keydown', function (e) { if (st && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
  }

  function open() {
    var e = env();
    st = { kind: '', page: curPage(), device: e.kind, env: e, v: { title: '', ortam: e.ortam }, shots: [], err: '', saving: false, done: null };
    paint();
  }
  function close() {
    if (!st) return; st.shots.forEach(function (x) { URL.revokeObjectURL(x.url); }); st = null;
    var v = root.querySelector('.veil'), b = root.querySelector('.box'); if (v) v.remove(); if (b) b.remove();
    var f = root.querySelector('.fab'); if (f) f.focus();
  }
  function paint() {
    var old = root.querySelector('.box .bd'), sc = old ? old.scrollTop : 0;
    var v = root.querySelector('.veil'), b = root.querySelector('.box');
    if (!v) { v = document.createElement('div'); v.className = 'veil'; v.setAttribute('data-axt-close', ''); root.appendChild(v); }
    if (!b) { b = document.createElement('div'); b.className = 'box'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Test Paneline bildir'); root.appendChild(b); }
    if (st.done) {
      if (st.done.bekliyor) { b.innerHTML = '<div class="hd"><h3>Kaydedildi, bekliyor</h3><button type="button" class="x" data-axt-close aria-label="Kapat">×</button></div><div class="bd"><div class="ok"><b>Kayıt kaybolmadı</b><p>' + esc(st.done.neden) + '</p><div class="acts"><button type="button" class="btn go" data-axt-again>Bir tane daha</button></div></div></div>'; return; }
      b.innerHTML = '<div class="hd"><h3>Gönderildi</h3><button type="button" class="x" data-axt-close aria-label="Kapat">×</button></div><div class="bd"><div class="ok"><b>#' + st.done.no + ' Test Paneline eklendi</b><p>' + esc(st.done.title) + (st.done.kim ? ' · ' + esc(st.done.kim) + ' adına' : '') + '</p>' + (st.done.eksik ? '<p class="err">' + st.done.eksik + ' görüntü yüklenemedi; kayıt görüntüsüz gönderildi. Panelde kayda görüntü ekleyebilirsin.</p>' : '') + '<div class="acts"><a class="btn" href="' + PANEL_URL + '#k-' + st.done.no + '" target="_blank" rel="noopener">Panelde aç</a><button type="button" class="btn go" data-axt-again>Bir tane daha</button></div></div></div>';
      return;
    }
    var k = st.kind, K = k ? KIND[k] : null;
    var bk = bildiren();
    var h = (st.err ? '<p class="err" role="alert">' + esc(st.err) + '</p>' : '') +
      (EKIP.length > 1 ? '<div class="kim" role="radiogroup" aria-label="Kim bildiriyor?"><span>Kim bildiriyor?</span>' + EKIP.map(function (m) { var on = bk && m.email === bk.email; return '<button type="button" class="kc" data-axt-kim="' + esc(m.email) + '" role="radio" aria-checked="' + on + '" aria-pressed="' + on + '" style="--c:' + esc(m.color || '#1A2A5C') + '"><i>' + esc((m.name || m.email).charAt(0).toLocaleUpperCase('tr')) + '</i>' + esc(m.name || m.email) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="kinds" role="radiogroup" aria-label="Tür">' + Object.keys(KIND).map(function (x) { return '<button type="button" class="k ' + x + '" data-axt-kind="' + x + '" role="radio" aria-pressed="' + (k === x) + '" aria-checked="' + (k === x) + '"><i></i>' + (x === 'tasarim' ? 'Tasarım' : KIND[x].l) + '</button>'; }).join('') + '</div>';
    if (K) {
      h += '<label class="f"><span>Başlık</span><input class="in" data-k="title" maxlength="160" placeholder="' + esc(K.ph) + '" value="' + esc(st.v.title) + '"></label>' +
        K.f.map(function (f) { return '<label class="f"><span>' + f[1] + '</span><textarea class="in" data-k="' + f[0] + '" maxlength="3000" placeholder="' + esc(f[2]) + '">' + esc(st.v[f[0]] || '') + '</textarea></label>'; }).join('') +
        '<div class="row"><label class="f"><span>Sayfa</span><select class="in" data-axt-page>' + PAGES.map(function (p) { return '<option' + (p === st.page ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>Cihaz</span><select class="in" data-axt-dev>' + [['telefon', 'Telefon'], ['tablet', 'Tablet'], ['bilgisayar', 'Bilgisayar']].map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === st.device ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label></div>' +
        '<p class="ctx" title="Kayda kendiliğinden eklenir">' + esc([st.env.ortam, 'ekran ' + st.env.ekran, st.env.adres].filter(Boolean).join(' · ')) + '</p>' +
        '<div class="f"><span style="display:block;margin:0 0 6px;font-weight:700;font-size:13.5px">Ekran görüntüsü</span><div class="shots">' +
          st.shots.map(function (x, i) { return '<div class="shot"><img alt="" src="' + x.url + '"><button type="button" data-axt-rm="' + i + '" aria-label="Kaldır">×</button></div>'; }).join('') +
          (st.shots.length < 6 ? (canCapture() ? '<button type="button" class="btn" data-axt-cap>Ekranı yakala</button>' : '') + '<label class="btn gh">Görüntü seç<input type="file" accept="image/*" multiple hidden data-axt-file></label>' : '') +
        '</div></div>';
    }
    b.innerHTML = '<div class="hd"><div><h3>Test Paneline bildir</h3><small>' + esc((bk || ME).name) + ' adına' + (bk && ME && bk.email !== ME.email ? ' · ' + esc(ME.name) + ' hesabından' : '') + '</small></div><button type="button" class="x" data-axt-close aria-label="Kapat">×</button></div>' +
      '<div class="bd">' + h + '</div>' +
      '<div class="ft"><span class="m">' + (kuyruk().length ? kuyruk().length + ' kayıt bu cihazda bekliyor' : canCapture() ? 'Ctrl+V ile görüntü yapıştırabilirsin' : '') + '</span><button type="button" class="btn gh" data-axt-close>Vazgeç</button>' +
      '<button type="button" class="btn go' + (k ? ' ' + k : '') + '" data-axt-save' + (!k || st.saving ? ' disabled' : '') + '>' + (st.saving ? 'Gönderiliyor…' : 'Gönder') + '</button></div>';
    var bd = b.querySelector('.bd'); if (bd) bd.scrollTop = sc;
    var sp = b.querySelector('[data-axt-page]'); if (sp) sp.addEventListener('change', function () { st.page = this.value; });
    var sd = b.querySelector('[data-axt-dev]'); if (sd) sd.addEventListener('change', function () { st.device = this.value; });
  }
  async function addFiles(list) {
    if (!st) return;
    var arr = Array.prototype.filter.call(list || [], function (f) { return /^image\//.test(f.type); });
    for (var i = 0; i < arr.length && st && st.shots.length < 6; i++) {
      try { var x = await fromFile(arr[i]); x.url = URL.createObjectURL(x.blob); st.shots.push(x); } catch (e) { st.err = e.message; }
    }
    if (st) paint();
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
  function blobUrl(b) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { ok(null); }; r.readAsDataURL(b); }); }
  function urlBlob(u) { try { var p = u.split(','), m = /data:([^;]+)/.exec(p[0]), bin = atob(p[1]), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: m ? m[1] : 'image/jpeg' }); } catch (e) { return null; } }
  function kuyruk() { var k = lsAl(LS_KUYRUK, []); return Array.isArray(k) ? k : []; }
  /* kaydın kendi kimliği: yeniden gönderimde ikinci kopya açılmaz */
  function kimlik() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { }
    var b = new Uint8Array(16); try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 16; i++) b[i] = Math.random() * 256 | 0; }
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function kuyrukSil(id) { var k = kuyruk().filter(function (x) { return !(x.kayit && x.kayit.id === id); }); lsKoy(LS_KUYRUK, k); rozet(); }
  var AKTIF = {};   /* şu an gönderilen kayıt kimlikleri: kuyruk boşaltılırken ikinci kez gönderilmez */
  /* bağlantı ya da oturum hatası: beklemek gerekir; ötekiler (bozuk alan vb.) kuyruğu tıkamamalı */
  function gecici(e) { return /Failed to fetch|NetworkError|network|Load failed|ERR_INTERNET|timeout|row-level security|violates row|permission denied|42501|not authorized|Unauthorized|JWT|jwt|token|ekipte değil/i.test(String((e && (e.message || e.error_description)) || e || '')); }
  function rozet() { var f = root && root.querySelector('.fab'); if (!f) return; var n = kuyruk().length, b = f.querySelector('.bek'); if (n && !b) { b = document.createElement('span'); b.className = 'bek'; f.appendChild(b); } if (b) { if (n) { b.textContent = n; f.title = n + ' kayıt bu cihazda bekliyor'; } else { b.remove(); f.title = 'Test Paneline bildir'; } } }
  /* bir kaydı gönder: görüntü yüklenemezse görüntüsüz gider; satır eklenemezse hata fırlatır */
  async function gonder(c, kayit, gorseller) {
    var s1 = await oturum(c); if (!s1) throw new Error('JWT oturum yok');
    var email = String(s1.user.email || '').toLowerCase();
    if (!uye(email) && !(ME && ME.email === email)) { var mr = await c.from('tp_members').select('email').eq('email', email).maybeSingle(); if (!mr.data) throw new Error('permission denied: ekipte değil'); }
    var up = [], eksik = 0;
    for (var i = 0; i < gorseller.length; i++) {
      var x = gorseller[i], path = s1.user.id + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + (x.ext || 'jpg');
      try { var r = await c.storage.from(BUCKET).upload(path, x.blob, { contentType: x.type, upsert: false, cacheControl: '31536000' }); if (r.error) throw r.error; up.push(path); }
      catch (e) { eksik++; if (/Failed to fetch|network/i.test(e.message || '')) { if (up.length) c.storage.from(BUCKET).remove(up).catch(function () {}); throw e; } }
    }
    var row = Object.assign({}, kayit, { shots: up }), res = await c.from('tp_items').insert(row).select('no,title').single();
    /* veritabanı henüz güncellenmediyse (reporter_email yok): bildiren detaya yazılır */
    if (res.error && /reporter_email/.test(res.error.message || '')) { delete row.reporter_email; row.detail = Object.assign({}, row.detail, { bildiren: kayit.reporter_email }); res = await c.from('tp_items').insert(row).select('no,title').single(); }
    if (res.error && /source/.test(res.error.message || '')) { delete row.source; res = await c.from('tp_items').insert(row).select('no,title').single(); }
    /* aynı kimlikle daha önce gitmiş (yanıt yolda kaybolmuştu): ikinci kopya açılmaz, var olan kayıt döner */
    if (res.error && row.id && (res.error.code === '23505' || /duplicate key/i.test(res.error.message || ''))) {
      if (up.length) c.storage.from(BUCKET).remove(up).catch(function () {});
      var var_ = await c.from('tp_items').select('no,title').eq('id', row.id).maybeSingle();
      if (var_.data) return { no: var_.data.no, title: var_.data.title, eksik: 0 };
    }
    if (res.error) { if (up.length) c.storage.from(BUCKET).remove(up).catch(function () {}); throw res.error; }
    return { no: res.data.no, title: res.data.title, eksik: eksik };
  }
  /* bekleyenler: bağlantı/oturum gelince sırayla gider */
  var bosaltiyor = false;
  async function bosalt() {
    if (bosaltiyor) return; var k = kuyruk(); if (!k.length) return rozet();
    var c = sb(); if (!c) return; bosaltiyor = true;
    try {
      /* her kayda bu turda bir kez bakılır; kimliği olmayan eski kayda kimlik verilir (sonraki denemeler kopya açmasın) */
      var ids = k.map(function (x) { if (x.kayit && !x.kayit.id) x.kayit.id = kimlik(); return x.kayit && x.kayit.id; }); lsKoy(LS_KUYRUK, k);
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i], x = kuyruk().filter(function (q) { return q.kayit && q.kayit.id === id; })[0];
        if (!x || AKTIF[id]) continue;
        AKTIF[id] = 1;
        try { await gonder(c, x.kayit, (x.gorsel || []).map(function (g) { var b = urlBlob(g.url); return b ? { blob: b, type: g.type, ext: g.ext } : null; }).filter(Boolean)); kuyrukSil(id); }
        catch (e) {
          if (gecici(e)) break;   /* ağ / oturum: sonra yine denenir */
          var kk = kuyruk(); kk.forEach(function (q) { if (q.kayit && q.kayit.id === id) { q.deneme = (q.deneme || 0) + 1; q.hata = String((e && e.message) || e).slice(0, 200); } }); lsKoy(LS_KUYRUK, kk);
        } finally { delete AKTIF[id]; }
      }
    } finally { bosaltiyor = false; rozet(); if (st && !st.done) paint(); }
  }
  async function beklet(kayit, gorseller) {
    var g = [];
    for (var i = 0; i < gorseller.length; i++) { var u = await blobUrl(gorseller[i].blob); if (u) g.push({ url: u, type: gorseller[i].type, ext: gorseller[i].ext }); }
    var k = kuyruk(); k.push({ kayit: kayit, gorsel: g, t: Date.now() });
    if (!lsKoy(LS_KUYRUK, k)) { k[k.length - 1].gorsel = []; if (!lsKoy(LS_KUYRUK, k)) return false; }   /* yer yoksa görüntüsüz sakla */
    rozet(); return true;
  }
  async function save() {
    if (!st || st.saving) return;
    var title = String(st.v.title || '').trim();
    st.err = title.length < 3 ? 'Kısa bir başlık yaz (en az 3 harf).' : '';
    if (st.err) { paint(); return; }
    st.saving = true; paint();
    var c = sb(), bk = bildiren();
    var d = { ortam: st.v.ortam || st.env.ortam, ekran: st.env.ekran, adres: st.env.adres };
    KIND[st.kind].f.forEach(function (f) { var v = String(st.v[f[0]] || '').trim(); if (v) d[f[0]] = v; });
    var kayit = { id: kimlik(), kind: st.kind, title: title, page: st.page, device: st.device, detail: d, source: 'uygulama', reporter_email: bk ? bk.email : null };
    /* önce cihaza yaz: gönderim sürerken sekme kapanır / telefon uygulamadan çıkarsa kayıt kaybolmaz */
    var sakli = await beklet(kayit, st.shots);
    AKTIF[kayit.id] = 1;
    try {
      if (!c) throw new Error('Failed to fetch: Supabase yüklenmedi');
      var sonuc = await gonder(c, kayit, st.shots);
      kuyrukSil(kayit.id);
      st.shots.forEach(function (s) { URL.revokeObjectURL(s.url); });
      st.done = { no: sonuc.no, title: sonuc.title, eksik: sonuc.eksik, kim: bk && ME && bk.email !== ME.email ? bk.name : '' }; st.saving = false; paint();
      delete AKTIF[kayit.id]; bosalt();
    } catch (e) {
      delete AKTIF[kayit.id];
      var neden = turkce(e);
      st.saving = false;
      if (sakli) { st.shots.forEach(function (s) { URL.revokeObjectURL(s.url); }); st.done = { bekliyor: true, neden: neden }; }
      else st.err = neden.replace(/Kayıt bu cihazda bekliyor[^.]*\./, 'Cihazda yer olmadığı için saklanamadı; tekrar dene.');
      paint();
    }
  }
  async function onClick(e) {
    var t = e.target, x;
    if (t.closest('[data-axt-open]')) { if (Date.now() - surukleBitti < 400) return; open(); setTimeout(function () { var k = root.querySelector('.k'); if (k) k.focus(); }, 30); return; }
    if (!st) return;
    if (t.closest('[data-axt-close]')) { close(); return; }
    if (t.closest('[data-axt-again]')) { open(); return; }
    if ((x = t.closest('[data-axt-kim]'))) { st.bildiren = x.getAttribute('data-axt-kim'); lsKoy(LS_BILDIREN, st.bildiren); paint(); return; }
    if ((x = t.closest('[data-axt-kind]'))) { st.kind = x.getAttribute('data-axt-kind'); st.err = ''; paint(); var ti = root.querySelector('[data-k="title"]'); if (ti && !ti.value) ti.focus(); return; }
    if ((x = t.closest('[data-axt-rm]'))) { var r = st.shots.splice(+x.getAttribute('data-axt-rm'), 1)[0]; if (r) URL.revokeObjectURL(r.url); paint(); return; }
    if (t.closest('[data-axt-cap]')) {
      try { var s = await captureScreen(); if (st && s && s.blob) { s.url = URL.createObjectURL(s.blob); st.shots.push(s); paint(); } }
      catch (er) { if (st && er && er.name !== 'NotAllowedError' && er.name !== 'AbortError') { st.err = 'Ekran yakalanamadı; görüntüyü seçerek ekleyebilirsin.'; paint(); } }
      return;
    }
    if (t.closest('[data-axt-save]')) save();
  }

  /* ---------- kimlik: yalnız test ekibi ---------- */
  /* 02.12.2026: tek deneme yetmiyordu (telefonda Supabase geç yüklenir, oturum o an tazelenir, ağ gidip gelir;
     düğme o oturum boyunca hiç çıkmıyordu). Kesin "ekipte değil" cevabına kadar yeniden bakılır. */
  var deneme = 0, sayac = 0, dinliyor = false, kuyrukSaat = 0;
  function yeniden() { clearTimeout(sayac); if (deneme >= 8) return; sayac = setTimeout(init, Math.min(60000, 1500 * Math.pow(2, deneme++))); }
  function kur(me, ekip) {
    ME = me; EKIP = ekip || [];
    if (!uye(ME.email)) EKIP.unshift({ email: ME.email, name: ME.name, color: ME.color });
    mount(); bekci(); rozet(); bosalt();
    if (!kuyrukSaat) kuyrukSaat = setInterval(function () { if (kuyruk().length) bosalt(); }, 45000);
  }
  function kaldir() { ME = null; if (root) root.remove(); root = null; st = null; var s = document.getElementById('axt-css'); if (s) s.remove(); }
  function dinle(c) {
    if (dinliyor) return; dinliyor = true;
    window.addEventListener('online', function () { deneme = 0; if (ME) bosalt(); else init(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (ME) { bekci(); bosalt(); } else { deneme = 0; init(); } });
    try { c.auth.onAuthStateChange(function (ev, ses) { if (ev === 'SIGNED_OUT') { kaldir(); return; } if (ses && ses.user && (!ME || String(ses.user.email || '').toLowerCase() !== ME.email)) { deneme = 0; setTimeout(init, 300); } }); } catch (e) { }
  }
  var calisiyor = false;
  async function init() {
    if (calisiyor) return; calisiyor = true;
    try {
      var c = sb(); if (!c) return yeniden();   /* Supabase kütüphanesi henüz yüklenmedi */
      dinle(c);
      var s1 = await oturum(c), u = s1 && s1.user; if (!u) return yeniden();
      var email = String(u.email || '').toLowerCase();
      /* bu cihazda daha önce doğrulanmış üye: düğme ağ beklemeden çıkar */
      var onb = lsAl(LS_EKIP, null);
      if (!ME && onb && onb.email === email && onb.me && onb.me.email === email) { USER = u; kur(onb.me, onb.ekip); }
      var r = await c.from('tp_members').select('email,name,color').eq('email', email).maybeSingle();
      if (r.error) return yeniden();   /* ağ ya da sunucu hatası: düğme (varsa) kalır, sonra yine bakılır */
      if (!r.data) { lsKoy(LS_EKIP, null); kaldir(); return; }   /* ekipte değil: sessiz */
      USER = u;
      var ek = await c.from('tp_members').select('email,name,color').order('name');
      var ekip = (ek.data || []).map(function (m) { return { email: String(m.email).toLowerCase(), name: m.name, color: m.color }; });
      if (!ekip.length && onb && onb.email === email) ekip = onb.ekip || [];
      var me = { email: String(r.data.email).toLowerCase(), name: r.data.name, color: r.data.color };
      lsKoy(LS_EKIP, { email: email, me: me, ekip: ekip, t: Date.now() });
      deneme = 0; kur(me, ekip);
    } catch (e) { yeniden(); }
    finally { calisiyor = false; }
  }
  window.acadexTest = { open: function () { if (ME) { mount(); open(); } }, yenile: function () { deneme = 0; init(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 1200); });
  else setTimeout(init, 1200);
})();
