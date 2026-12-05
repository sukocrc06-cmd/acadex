/* ==========================================================================
   ACADEX KIDS · test ekibi "Bildir" düğmesi (kids/assets/kids-test.js), 20.11.2026
   Acadex'teki Test Paneli düğmesinin (js/acadex-test.js) aynısı Kids'te de çıkar; kayıtlar
   yine acadex.com.tr/panel'e düşer (tp_items, test-panel deposu; yetki aynı: tp_members).

   Kimlik: test ekibi AYNI TARAYICIDA acadex.com.tr hesabına giriş yapmışsa Kids o oturumu
   (Supabase'in localStorage anahtarı) görür. Oturum yoksa — yani çocukların cihazlarında —
   HİÇBİR ŞEY yüklenmez: ne Supabase kütüphanesi ne test düğmesi. Oturum varsa kütüphane ve
   /js/acadex-test.js yüklenir; o dosya kişi ekipte değilse yine hiçbir şey çizmez.
   Kids sayfaları: ACADEX_TEST_SAYFA (sayfa listesi, o anki ekran, adres + konu/durak).
   29.11.2026: Kids'e acadex.com.tr oturumu olmayan tarayıcıdan (ana ekrana eklenmiş Kids, telefon, giriş
   kartı) giren test ekibi için gizli giriş: adres /kids/#test ya da sol üst köşeye 3 sn içinde 7 dokunuş.
   Giriş penceresi Supabase'e e-posta + şifre ya da e-posta bağlantısıyla girer; hesap tp_members'ta yoksa
   oturum hemen kapatılır. Çocuk cihazında tetiklenmedikçe kütüphane yine yüklenmez.
   02.12.2026 (test ekibi: "düğme bazen kayboluyor", "telefonda/tablette çıkmıyor"):
   - Düğmenin Kids'e özel z-index:70'i kaldırıldı: Tahta (.kh 80), ders penceresi (.ky-ort 90), kreş katmanı (80),
     uçuş (.ku 300) düğmenin üstüne çıkıp onu örtüyordu. Katman artık js/acadex-test.js'in BUTON_Z'si.
   - Supabase kütüphanesi ya da /js/acadex-test.js yavaş ağda yüklenemezse bir daha denenmiyordu (düğme o açılışta hiç
     çıkmıyordu). Artık artan aralıklarla yeniden denenir; bağlantı gelince ve sekmeye dönünce de (yukleDene).
   ========================================================================== */
(function (W) {
  'use strict';
  var D = W.document, URL_ = 'https://yrcdvcsowblzmkpbmkut.supabase.co', ANAHTAR = 'sb_publishable_W_DZnHPY-I51nioiWOTJmw_FCnyFjxm';
  var LS = 'sb-yrcdvcsowblzmkpbmkut-auth-token';
  function oturumVar() {
    try {
      var v = W.localStorage.getItem(LS); if (!v) return false;
      var j = JSON.parse(v), s = j && (j.currentSession || j);
      return !!(s && (s.access_token || s.refresh_token) && s.user && s.user.email);
    } catch (e) { return false; }
  }
  /* 27.11.2026: geliştirmedeki bölümler (Zaman Makinesi Kasabası, galaksinin gramer içeriği) yalnız test ekibine
     (tp_members) açık. Oturum yoksa bayrak da yok; varsa önceki doğrulama hemen kullanılır, sonra yeniden sorulur. */
  var EKIP_LS = 'acadex.kids.ekip';
  function ekipYaz(email) {
    var onceki = !!W.KIDS_EKIP; W.KIDS_EKIP = email ? { email: email } : null;
    try { if (email) W.localStorage.setItem(EKIP_LS, email); else W.localStorage.removeItem(EKIP_LS); } catch (e) { }
    if (!!W.KIDS_EKIP !== onceki) { try { D.dispatchEvent(new CustomEvent('kids:ekip', { detail: W.KIDS_EKIP })); } catch (e) { } }
  }
  function oturumEposta() { try { var j = JSON.parse(W.localStorage.getItem(LS)), s = j && (j.currentSession || j); return s && s.user && s.user.email ? String(s.user.email).toLowerCase() : ''; } catch (e) { return ''; } }
  function yukle(src) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); }
  function istemci() { return (W.supabase && W.supabase.createClient ? Promise.resolve() : yukle('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js')).then(function () { if (!W.supabaseClient) W.supabaseClient = W.supabase.createClient(URL_, ANAHTAR); return W.supabaseClient; }); }

  /* ---------- test ekibi girişi (oturum yokken de açılabilir) ---------- */
  var gp = null;
  function girisKapat() { if (gp) { gp.remove(); gp = null; } if (/^#test$/i.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } } }
  function girisAc() {
    if (gp) return;
    var css = D.createElement('style'); css.textContent = '.kxt{position:fixed;inset:0;z-index:2147483000;background:rgba(15,20,40,.55);display:grid;place-items:center;padding:16px;font:15px/1.45 Nunito,system-ui,sans-serif}.kxt>div{width:min(380px,100%);background:#fff;color:#1E2230;border-radius:18px;padding:20px;box-shadow:0 30px 80px -20px rgba(0,0,0,.5)}.kxt h2{margin:0 0 4px;font:800 19px Baloo\\ 2,Nunito,sans-serif}.kxt p{margin:0 0 12px;color:#5A6175;font-size:13.5px}.kxt label{display:grid;gap:4px;margin:8px 0;font-weight:700;font-size:13px}.kxt input{font:inherit;padding:10px 12px;border:1.5px solid #D8DDE8;border-radius:10px}.kxt .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.kxt button{font:inherit;font-weight:800;border-radius:10px;padding:10px 14px;border:1.5px solid #D8DDE8;background:#fff;cursor:pointer}.kxt button.p{background:#2F6BFF;border-color:#2F6BFF;color:#fff}.kxt .m{min-height:20px;font-size:13px;font-weight:700}.kxt .m.h{color:#C0392B}.kxt .m.o{color:#1F9D63}';
    gp = D.createElement('div'); gp.className = 'kxt'; gp.setAttribute('role', 'dialog'); gp.setAttribute('aria-modal', 'true'); gp.setAttribute('aria-label', 'Test ekibi girişi'); gp.appendChild(css);
    var ic = D.createElement('div'); gp.appendChild(ic); D.body.appendChild(gp);
    var eposta = oturumEposta();
    if (eposta && W.KIDS_EKIP) {
      ic.innerHTML = '<h2>Test ekibi</h2><p>Bu cihazda <b></b> olarak test ekibindesin. Bildir düğmesi sol altta; geliştirmedeki bölümler açık.</p><p>Bu cihaz bir çocuğa verilecekse test oturumunu kapat.</p><div class="r"><button type="button" class="p" data-k>Tamam</button><button type="button" data-cik>Test oturumunu kapat</button></div><div class="m"></div>';
      ic.querySelector('b').textContent = eposta;
    } else {
      ic.innerHTML = '<h2>Test ekibi girişi</h2><p>Acadex hesabınla giriş yap. Yalnızca test ekibindeki hesaplar kabul edilir; Bildir düğmesi ve geliştirmedeki bölümler açılır.</p>' +
        '<form><label>E-posta<input type="email" name="e" autocomplete="username" required></label><label>Şifre<input type="password" name="s" autocomplete="current-password"></label>' +
        '<div class="r"><button class="p" type="submit">Giriş yap</button><button type="button" data-bag>Şifresiz: e-postama bağlantı gönder</button><button type="button" data-k>Vazgeç</button></div></form><div class="m" role="status"></div>';
    }
    var msg = function (t, c) { var m = ic.querySelector('.m'); m.textContent = t; m.className = 'm ' + (c || ''); };
    var acildi = Date.now(); /* açan dokunuşun ardından gelen click arka plana düşüp pencereyi kapatmasın */
    gp.addEventListener('click', function (e) { if ((e.target === gp && Date.now() - acildi > 700) || e.target.closest('[data-k]')) girisKapat(); });
    var oturumKapat = function () { msg('Kapatılıyor…'); istemci().then(function (c) { return c.auth.signOut(); }).catch(function () { }).then(function () { try { W.localStorage.removeItem(LS); } catch (e) { } ekipYaz(''); location.reload(); }); };
    var cik = ic.querySelector('[data-cik]');
    if (cik) cik.onclick = oturumKapat;
    var dogrula = function (c, e) {
      return c.from('tp_members').select('email').eq('email', e).maybeSingle().then(function (r) {
        if (r && r.data) { ekipYaz(e); msg('Hoş geldin! Test ekibi olarak giriş yapıldı.', 'o'); setTimeout(function () { girisKapat(); location.reload(); }, 700); return; }
        /* 03.12.2026 TEST-26: Test Paneli'nde olmayan ama TEST-26 yetki listesindeki hesap (sunucu kids_test_ben) oturumunu korur;
           Bildir düğmesi açılmaz (KIDS_EKIP yazılmaz); geliştirmedeki bölümler yalnız TEST-26 profilinde (W.KIDS_T26, kids-app) açılır. */
        return c.rpc('kids_test_ben').then(function (t) { return !!(t && !t.error && t.data === true); }, function () { return false; }).then(function (t26) {
          if (t26) {
            ic.innerHTML = '<h2>TEST-26</h2><p>Bu cihazda <b></b> olarak TEST-26 test kurumuna giriş yapıldı. Okul kodu olarak TEST-26 yaz.</p><p>Bu cihaz bir çocuğa verilecekse test oturumunu kapat.</p><div class="r"><button type="button" class="p" data-k>Tamam</button><button type="button" data-cik>Test oturumunu kapat</button></div>';
            ic.querySelector('b').textContent = e; ic.querySelector('[data-cik]').onclick = oturumKapat;
            return;
          }
          return c.auth.signOut().catch(function () { }).then(function () { try { W.localStorage.removeItem(LS); } catch (er) { } ekipYaz(''); msg('Bu hesap test ekibinde değil; oturum kapatıldı.', 'h'); });
        });
      });
    };
    var f = ic.querySelector('form');
    if (f && eposta) { msg('Oturum bulundu (' + eposta + '), test ekibi kontrol ediliyor…'); istemci().then(function (c) { return dogrula(c, eposta); }).catch(function () { msg('Kontrol edilemedi; internet bağlantısını dene.', 'h'); }); }
    if (!f) return;
    setTimeout(function () { f.e.focus(); }, 50);
    f.onsubmit = function (ev) {
      ev.preventDefault(); var e = String(f.e.value || '').trim().toLowerCase(), s = f.s.value;
      if (!e || !s) { msg('E-posta ve şifreyi yaz ya da e-posta bağlantısını kullan.', 'h'); return; }
      msg('Giriş yapılıyor…');
      istemci().then(function (c) { return c.auth.signInWithPassword({ email: e, password: s }).then(function (r) { if (r.error) throw r.error; return dogrula(c, e); }); })
        .catch(function (er) { var t = String((er && er.message) || er); msg(/Invalid login|credentials/i.test(t) ? 'E-posta ya da şifre yanlış.' : /fetch|network/i.test(t) ? 'İnternet bağlantısı yok gibi görünüyor.' : (er && er.type === 'error' ? 'Giriş servisine ulaşılamadı; internet bağlantısını dene.' : 'Giriş yapılamadı: ' + t), 'h'); });
    };
    ic.querySelector('[data-bag]').onclick = function () {
      var e = String(f.e.value || '').trim().toLowerCase(); if (!e) { msg('Önce e-postanı yaz.', 'h'); f.e.focus(); return; }
      msg('Gönderiliyor…');
      istemci().then(function (c) { return c.auth.signInWithOtp({ email: e, options: { shouldCreateUser: false, emailRedirectTo: location.origin + '/kids/#test' } }); })
        .then(function (r) { if (r && r.error) throw r.error; msg('Bağlantı gönderildi. E-postadaki bağlantıyı BU cihazda aç.', 'o'); }, function (er) { msg('Gönderilemedi: ' + ((er && er.message) || er), 'h'); });
    };
  }
  /* tetikleyiciler: #test adresi ya da sol üst köşeye 3 sn içinde 7 dokunuş */
  var dok = [];
  W.addEventListener('pointerdown', function (e) { if (e.clientX > 64 || e.clientY > 64) return; var t = Date.now(); dok = dok.filter(function (x) { return t - x < 3000; }); dok.push(t); if (dok.length >= 7) { dok = []; girisAc(); } }, true);
  var hashBak = function () { if (/^#test$/i.test(location.hash)) { if (D.body) girisAc(); else D.addEventListener('DOMContentLoaded', girisAc); } };
  W.addEventListener('hashchange', hashBak);
  /* e-posta bağlantısından dönüş: Supabase belirteci adreste; istemci oturumu kaydeder, sonra ekip kontrolü */
  if (/access_token=|type=magiclink/.test(location.hash)) {
    istemci().then(function (c) { return c.auth.getSession(); }).then(function (r) { var u = r && r.data && r.data.session && r.data.session.user; if (u && u.email) { location.replace(location.pathname + location.search + '#test'); location.reload(); } }).catch(function () { });
    return;
  }
  hashBak();
  W.KIDS_TEST_GIRIS = girisAc;

  if (!oturumVar()) { try { W.localStorage.removeItem(EKIP_LS); } catch (e) { } W.KIDS_EKIP = null; return; }
  (function () { var e = oturumEposta(), k = ''; try { k = W.localStorage.getItem(EKIP_LS) || ''; } catch (er) { } if (e && k === e) W.KIDS_EKIP = { email: e }; })();

  var DURAK = { izle: 'Kids · İzle', sarki: 'Kids · Şarkı', soyle: 'Kids · Söyle', dokun: 'Kids · Oyunlar' };
  var GOR = { giris: 'Kids · Giriş', harita: 'Kids · Harita', sahnekur: 'Kids · Resim yap', sozluk: 'Kids · Kelimelerim', dolap: 'Kids · Dolabım', album: 'Kids · Albüm', daha: 'Kids · Daha fazlası' };
  var LISTE = ['Kids · Giriş', 'Kids · Harita', 'Kids · Konu penceresi', 'Kids · İzle', 'Kids · Şarkı', 'Kids · Oyunlar', 'Kids · Söyle', 'Kids · Kitaplık', 'Kids · Masal', 'Kids · Resim yap', 'Kids · Kelimelerim',
    'Kids · Dolabım', 'Kids · Albüm', 'Kids · Daha fazlası', 'Kids · Veli köşesi', 'Kids · Sesli cevap / komut', 'Kids · Genel'];
  /* haritanın üstünde açılan pencereler: hepsi "Konu penceresi" diye düşüyordu, panelden o sayfaya gidilemiyordu */
  var PEN = { 'ka-dolapk': 'dolap', 'ka-albumk': 'album', 'kp-sozlukk': 'sozluk', 'ka-dahak': 'daha' };
  function durum() { try { return W.KIDS_APP && W.KIDS_APP.durum ? W.KIDS_APP.durum() : null; } catch (e) { return null; } }
  /* o anki durak: konu başlığındaki ".ka-simdi" sırası */
  function durak(S) { var L = [].slice.call(D.querySelectorAll('.ka-duraklar > li')), i = L.findIndex(function (x) { return x.classList.contains('ka-simdi'); }); return S && S.duraklar && i >= 0 ? S.duraklar[i] : null; }
  function bul() {
    var app = D.getElementById('kids-app'), g = app ? app.dataset.gorunum || '' : '';
    var pen = D.querySelector('.ka-ort .ka-pen h2');
    if (pen && /Veli|Büyükler için/.test(pen.textContent)) return 'Kids · Veli köşesi';
    if (D.querySelector('.kd-izin')) return 'Kids · Sesli cevap / komut';
    if (g === 'harita') { var pk = Object.keys(PEN).filter(function (c) { return D.querySelector('.' + c); })[0]; return pk ? GOR[PEN[pk]] : D.querySelector('.ka-ort') ? 'Kids · Konu penceresi' : 'Kids · Harita'; }
    if (g === 'kitap') return D.querySelector('.km-sayfa, [data-kmo]') ? 'Kids · Masal' : 'Kids · Kitaplık';
    if (g === 'konu') { var d = durak(durum()); return (d && DURAK[d.id]) || 'Kids · Oyunlar'; }
    return GOR[g] || 'Kids · Genel';
  }
  /* kayda düşen adres: sayfa + konu + durak + yaş grubu (testçi yazmasa da nerede olduğu belli olsun) */
  function adres() {
    var S = durum(), app = D.getElementById('kids-app'), p = ['kids/' + (location.hash || ''), app && app.dataset.gorunum ? 'ekran=' + app.dataset.gorunum : ''];
    if (S) {
      if (S.konu) p.push('konu=' + S.konu);
      var d = durak(S); if (d && d.id) p.push('durak=' + d.id);
      if (S.sinif && S.sinif.bant) p.push('yaş=' + S.sinif.bant);
      /* panelden aynı oyuna dönülebilsin: paket, madalya ve park durağındaki oyun */
      if (d && d.id) { p.push('paket=' + ((S.paket || 0) + 1), 'madalya=' + (S.seviye || 1)); if (d.id === 'park' && S.parkSecim) p.push('oyun=' + S.parkSecim); }
    }
    return p.filter(Boolean).join(' · ');
  }
  W.ACADEX_TEST_SAYFA = { liste: LISTE, bul: bul, adres: adres };

  /* 05.12.2026 Test Paneli'nden gelen bağlantı (?git=1&ekran=…): ekip doğrulanınca doğrudan o ekran açılır (kids-app.js → testGit) */
  var GIT = null;
  try { if (/[?&]git=1(&|$)/.test(location.search || '')) { GIT = {}; new URLSearchParams(location.search).forEach(function (v, k) { GIT[k] = v; }); } } catch (e) { GIT = null; }
  function gitDene() { if (GIT && W.KIDS_EKIP && W.KIDS_APP && W.KIDS_APP.git && W.KIDS_APP.git(GIT)) GIT = null; }
  if (GIT) { D.addEventListener('kids:ekip', gitDene); D.addEventListener('kids:gorunum', gitDene); setTimeout(gitDene, 0); }

  /* düğme Kids'te sol altta, alt çubuğun ve mikrofonun üstünde kalmasın */
  var st = D.createElement('style');
  st.textContent = '#axt .fab{left:max(12px,env(safe-area-inset-left,0px))!important;right:auto!important;bottom:calc(92px + env(safe-area-inset-bottom,0px))!important}';
  D.head.appendChild(st);

  /* kütüphane + düğme dosyası: yavaş/kopuk ağda yeniden denenir (önce 1,5 sn, sonra 5, 15, 30, 60 sn; bağlantı gelince hemen) */
  var yuklendi = false, yukleniyor = false, denemeK = 0, ARALIK = [5000, 15000, 30000, 60000];
  function yukleDene() {
    if (yuklendi || yukleniyor) return; yukleniyor = true;
    istemci()
      .then(function () {
        var e = oturumEposta();
        if (e) W.supabaseClient.from('tp_members').select('email').eq('email', e).maybeSingle().then(function (r) { if (r && !r.error) ekipYaz(r.data ? e : ''); }, function () { });
        return W.acadexTest ? null : yukle('/js/acadex-test.js');
      })
      .then(function () { yuklendi = true; yukleniyor = false; }, function () {
        yukleniyor = false;
        if (W.acadexTest) { yuklendi = true; return; }
        if (denemeK < ARALIK.length) setTimeout(yukleDene, ARALIK[denemeK++]);
      });
  }
  W.addEventListener('online', function () { denemeK = 0; yukleDene(); });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) yukleDene(); });
  setTimeout(yukleDene, GIT ? 0 : 1500);
})(window);
