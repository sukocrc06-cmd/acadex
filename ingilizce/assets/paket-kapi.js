/* ==========================================================================
   ACADINGO · paket kapısı (assets/paket-kapi.js), 11.12.2026
   Sınav paneli sayfaları yalnız o paketi tanımlı hesaba açılır:
     <html lang="tr" class="kapi pkapi" data-paket="ielts">
   Sıra: kapi.js (oturum + kapalı beta) açtıktan sonra RPC acadex_paketlerim();
   paketler içinde data-paket kodu varsa "pkapi" kalkar, yoksa kilit kartı.
   Kapalı başlar ve kapalı kalır: istemci yok, RPC hatası, oturum yok → içerik görünmez.
   Paket e-postaya bağlı hesaba yönetici tarafından verilir (20261211_acadingo_paketleri.sql);
   yönetici hesabı her paketi görür. Not: bu istemci tarafı bir kapıdır; asıl koruma sunucuda:
   IELTS içeriği Supabase'den RLS ile gelir (ielts_icerik, 20261212_ielts_icerik.sql).
   Kapı açılınca 'acx:paket' olayı yayılır; ie-cekirdek.js içeriği o zaman yükler.
   ========================================================================== */
(function () {
  'use strict';
  var D = document, H = D.documentElement, KOD = H.getAttribute('data-paket');
  var AD = { yds: 'YDS', ielts: 'IELTS', toefl: 'TOEFL', ingilizce: 'Genel İngilizce' };
  /* RPC cevabında bu paket var mı (yönetici için RPC zaten hepsini döner) */
  function sahipMi(d, kod) { return !!(d && Array.isArray(d.paketler) && d.paketler.some(function (p) { return p && p.code === kod; })); }
  window.ACX_PAKET_KAPI = { sahipMi: sahipMi };
  if (!KOD) return;
  var el = null, ad = AD[KOD] || KOD, sorgu = false;
  function istemci() { try { return supabaseClient; } catch (e) { return null; } }
  function goster(baslik, metin) {
    H.classList.add('pkapi');
    if (!el) { el = D.createElement('div'); el.id = 'pkilit'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pkilit-b'); D.body.appendChild(el); }
    el.innerHTML = '<div class="kagit"><span class="kilit-ik" aria-hidden="true">🔒</span><h1 id="pkilit-b"></h1><p></p><div class="dugmeler"><a class="btn ana" href="index.html#paketler">Acadingo paketlerine dön</a><a class="btn" href="index.html">Acadingo</a></div></div>';
    el.querySelector('h1').textContent = baslik; el.querySelector('p').textContent = metin;
    var a = el.querySelector('a'); if (a) a.focus({ preventScroll: true });
  }
  function ac() { if (el) { el.remove(); el = null; } H.classList.remove('pkapi'); D.dispatchEvent(new Event('acx:paket')); }
  async function denetle() {
    if (sorgu) return; sorgu = true;
    var sb = istemci();
    try {
      if (!sb) { goster('Bağlantı kurulamadı', 'Paketini denetleyemedik. Bağlantını kontrol edip sayfayı yenile.'); return; }
      var s = await sb.auth.getSession(), u = s && s.data && s.data.session && s.data.session.user;
      if (!u) return;   /* oturum yoksa kapi.js giriş kartını gösterir; içerik kapalı kalır */
      var r = await sb.rpc('acadex_paketlerim');
      if (!r || r.error) { goster('Paket denetlenemedi', 'Paketini şu an denetleyemedik. Sayfayı yenilemeyi dene.'); return; }
      if (sahipMi(r.data, KOD)) ac();
      else goster(ad + ' paneli paket sahiplerine açık', ad + ' paketi ' + (u.email || 'bu hesap') + ' hesabında tanımlı değil. Ödeme çok yakında açılıyor; şimdilik paketleri Acadex ekibi tanımlıyor.');
    } catch (e) { goster('Paket denetlenemedi', 'Paketini şu an denetleyemedik. Sayfayı yenilemeyi dene.'); }
    finally { sorgu = false; }
  }
  function basla() {
    if (!H.classList.contains('kapi')) denetle(); else D.addEventListener('acx:acik', denetle);
    var sb = istemci(); if (sb && sb.auth && sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (olay) { if (olay === 'SIGNED_OUT') H.classList.add('pkapi'); });
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) { H.classList.add('pkapi'); denetle(); } });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', basla); else basla();
})();
