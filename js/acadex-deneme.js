/* ==========================================================================
   ACADEX · SÜRELİ DENEME HESABI, kullanıcı tarafı (js/acadex-deneme.js) — 23.12.2026
   js/acadex-erisim.js yükler (panel, giriş ve Acadingo sayfaları). Oturum deneme hesabıysa:
     - ilk çağrıda süre başlar (deneme_durumum), köşede kalan süre görünür;
     - süre bitince ya da yönetici kapatınca "deneme süren doldu" ekranı gelir, oturum kapanır.
   Asıl kilit sunucuda: supabase/migrations/20261223_deneme_hesaplari.sql (giriş yasağı + oturum silme).
   SQL çalıştırılmadıysa ya da hesap normalse hiçbir şey yapmaz.
   ========================================================================== */
(function () {
  'use strict';
  /* ---------- saf ---------- */
  var kalanYazi = function (sn) {
    sn = Math.max(0, Math.floor(sn));
    if (sn >= 172800) return Math.floor(sn / 86400) + ' gün';
    if (sn >= 86400) { var s = Math.floor((sn - 86400) / 3600); return '1 gün' + (s ? ' ' + s + ' saat' : ''); }
    if (sn >= 3600) { var d = Math.floor(sn % 3600 / 60); return Math.floor(sn / 3600) + ' saat' + (d ? ' ' + d + ' dk' : ''); }
    return sn >= 60 ? Math.floor(sn / 60) + ' dakika' : '1 dakikadan az';
  };
  var bitisMetni = function (k) {
    return k === 'yonetici' ? ['Deneme hesabın kapatıldı', 'Bu deneme hesabı Acadex ekibi tarafından kapatıldı. Çalışmaların silinmedi; devam etmek istersen bize yazman yeterli.']
      : ['Deneme süren doldu', 'Acadex\'i denediğin için teşekkür ederiz. Çalışmaların silinmedi; süreni uzatmak ya da görüşünü paylaşmak istersen bize yaz.'];
  };
  window.AXDENEME = { kalanYazi: kalanYazi, bitisMetni: bitisMetni };
  if (typeof supabaseClient === 'undefined' || typeof document === 'undefined' || !document.body) return;

  var giris = /\/login(\.html)?$/.test(location.pathname), kok = /\/ingilizce\//.test(location.pathname) ? '../' : '';
  var CSS = '.axd-rozet{position:fixed;left:50%;top:0;z-index:9000;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:92vw;padding:5px 14px 6px;border-radius:0 0 12px 12px;background:#0D1838;color:#F1F4FA;font:600 13px/1.3 "Instrument Sans",system-ui,sans-serif;white-space:nowrap;box-shadow:0 8px 20px -10px rgba(13,24,56,.7)}' +
    '.axd-rozet i{width:8px;height:8px;border-radius:50%;background:#FFD86B}.axd-rozet.az{background:#8E1B25}.axd-rozet.az i{background:#fff}' +
    '.axd-son{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:20px;background:#FBF8F0;color:#0D1838;font:400 16px/1.55 "Instrument Sans",system-ui,sans-serif}' +
    '.axd-son div{max-width:460px;padding:30px 28px;border:1.5px solid #0D1838;border-radius:18px;background:#fff;box-shadow:5px 5px 0 #0D1838}' +
    '.axd-son h1{margin:0 0 8px;font:800 27px/1.15 "Bricolage Grotesque",system-ui,sans-serif;color:#0D1838}.axd-son p{margin:0 0 20px;color:#3A4362}' +
    '.axd-son a{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:999px;font-weight:700;text-decoration:none;color:#0D1838}.axd-son a.b{background:#2F6BFF;color:#fff}' +
    '@media (max-width:640px){.axd-rozet{font-size:12px;padding:3px 11px 4px}}@media print{.axd-rozet{display:none}}';
  var stil = function () { if (document.getElementById('axd-css')) return; var s = document.createElement('style'); s.id = 'axd-css'; s.textContent = CSS; document.head.appendChild(s); };
  var bitisAn = 0, roz = null, tik = 0, yok = 0, bitti = false;

  var kapat = async function (neden) {
    if (bitti) return; bitti = true; clearInterval(tik); clearInterval(yok); stil(); if (roz) roz.remove();
    try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (e) { /* oturum zaten silinmiş */ }
    var m = bitisMetni(neden), d = document.createElement('section'); d.className = 'axd-son'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'axd-b');
    d.innerHTML = '<div><h1 id="axd-b"></h1><p></p><a class="b" href="' + kok + 'index.html">Ana sayfaya dön</a><a href="' + kok + 'login.html">Başka hesapla gir</a></div>';
    d.querySelector('h1').textContent = m[0]; d.querySelector('p').textContent = m[1];
    document.body.appendChild(d); d.querySelector('a').focus();
  };
  var yaz = function () {
    var sn = (bitisAn - Date.now()) / 1000;
    if (sn <= 0) { sor(); return; }
    if (!roz) { stil(); roz = document.createElement('div'); roz.className = 'axd-rozet'; roz.setAttribute('role', 'status'); roz.innerHTML = '<i aria-hidden="true"></i><span></span>'; document.body.appendChild(roz); }
    var t = 'Deneme hesabı · ' + kalanYazi(sn) + ' kaldı', s = roz.querySelector('span'); if (s.textContent !== t) s.textContent = t;
    roz.classList.toggle('az', sn < 86400);
  };
  var soruyor = false;
  var sor = async function () {
    if (soruyor || bitti) return; soruyor = true;
    try {
      var r = await supabaseClient.rpc('deneme_durumum');
      if (r.error || !r.data || !r.data.deneme) { if (!r.error && bitisAn) { clearInterval(tik); clearInterval(yok); if (roz) roz.remove(); } return; }   /* kalıcı hesaba çevrildi */
      if (!r.data.acik) { await kapat(r.data.kapanma); return; }
      bitisAn = Date.now() + r.data.kalan_sn * 1000;                    /* cihaz saatine güvenilmez */
      yaz();
      if (!tik) { tik = setInterval(yaz, 20000); yok = setInterval(sor, 120000); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') sor(); }); }
    } catch (e) { /* bağlantı yok: sonra yeniden */ }
    finally { soruyor = false; }
  };
  (async function () {
    try { var s = await supabaseClient.auth.getSession(), u = s && s.data && s.data.session && s.data.session.user; if (u && !u.is_anonymous && !giris) sor(); } catch (e) { /* oturum okunamadı */ }
  })();
})();
