/* ==========================================================================
   ACADEX TEST · öteki sayfalar için yükleyici (js/acadex-test-yukle.js) · 08.12.2026
   "Bildir" düğmesini (js/acadex-test.js) panelin dışındaki sayfalara taşır: CAD, Atölye, Formulo,
   Acadingo, tanıtım sayfası ve yeni sekmede açılan lab'lar.
     <script defer src="/js/acadex-test-yukle.js" data-sayfa="Acadex CAD"></script>
   Ekipte olmayan kullanıcıya yük getirmez: oturum yoksa hiçbir şey yapmaz; varsa tek küçük istekle
   tp_members'a sorar (yanıt cihazda 12 saat saklanır) ve ekipteyse düğmeyi yükler.
   Panelin içindeki iframe'de çalışmaz; orada panelin kendi düğmesi var.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, b = D.currentScript, SAYFA = (b && b.getAttribute('data-sayfa')) || 'Genel';
  var URL_ = 'https://yrcdvcsowblzmkpbmkut.supabase.co', ANAHTAR = 'sb_publishable_W_DZnHPY-I51nioiWOTJmw_FCnyFjxm', LS = 'sb-yrcdvcsowblzmkpbmkut-auth-token', LS_EKIP = 'axt-ekip';
  try { if (W.top !== W.self) return; } catch (e) { return; }
  if (W.acadexTest || W.ACADEX_TEST_SAYFA) return;
  var al = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var o = al(LS), s = o && (o.currentSession || o); if (!s || !s.user || !s.user.email) return;
  var email = String(s.user.email).toLowerCase(), TABAN = (b && b.src) || '/js/acadex-test-yukle.js';
  var yukle = function (src) { return new Promise(function (ok, no) { var x = D.createElement('script'); x.src = src; x.onload = ok; x.onerror = no; D.head.appendChild(x); }); };
  function kur() {
    W.ACADEX_TEST_SAYFA = { ad: SAYFA, liste: [SAYFA, 'Genel'], bul: function () { return SAYFA; }, adres: function () { return location.pathname.replace(/^\//, '') + location.search + location.hash; } };
    var ist = null; try { ist = supabaseClient; } catch (e) { ist = W.supabaseClient; }
    (ist ? Promise.resolve() : (W.supabase && W.supabase.createClient ? Promise.resolve() : yukle('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js')).then(function () { W.supabaseClient = W.supabase.createClient(URL_, ANAHTAR); }))
      .then(function () { return yukle(new URL('acadex-test.js', TABAN).href); }).catch(function () { /* çevrimdışı: sessiz */ });
  }
  function bak() {
    var e = al(LS_EKIP), taze = e && e.e === email && Date.now() - e.t < 432e5;
    if (taze) { if (e.v) kur(); return; }
    fetch(URL_ + '/rest/v1/tp_members?select=email&email=eq.' + encodeURIComponent(email), { headers: { apikey: ANAHTAR, Authorization: 'Bearer ' + s.access_token } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (L) { var v = L.length ? 1 : 0; try { localStorage.setItem(LS_EKIP, JSON.stringify({ e: email, v: v, t: Date.now() })); } catch (x) {} if (v) kur(); })
      /* oturum süresi dolmuş ya da çevrimdışı: daha önce ekipte olduğu biliniyorsa yine yükle (düğme oturumu kendisi tazeler) */
      .catch(function () { if (e && e.e === email && e.v) kur(); });
  }
  if (W.requestIdleCallback) W.requestIdleCallback(bak, { timeout: 4000 }); else setTimeout(bak, 1500);
})();
