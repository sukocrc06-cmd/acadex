/* ==========================================================================
   Acadex Analiz · kurulabilir uygulama ve çevrimdışı (analiz/ortak/kurulum.js), 26.12.2026 — tanıtım sayfası + dört program ortak
   Servis çalışanı analiz/sw.js (kapsam /analiz/; kökteki /sw.js bildirim içindir, ona dokunulmaz). Açılan sayfa çevrimdışı için saklanır;
   uygulama olarak kurulursa dört programın hepsi saklanır. Kurma penceresi yalnız kullanıcı "Kur" deyince açılır.
   ========================================================================== */
const KURULUM = (() => {
  'use strict';
  const D = { istek: null, kurulu: false }; if (typeof window === 'undefined' || typeof navigator === 'undefined') return D;
  const kok = () => { const m = location.pathname.match(/^(.*?\/analiz\/)/); return m ? m[1] : null; };
  const tekPencere = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  const bildir = () => document.dispatchEvent(new CustomEvent('kurulum'));
  const sakla = (hepsi) => { if (!('serviceWorker' in navigator) || !kok()) return; navigator.serviceWorker.ready.then((r) => { if (r.active) r.active.postMessage({ tip: 'sakla', hepsi: !!hepsi, yol: location.pathname }); }).catch(() => { /* çevrimdışı saklama yok */ }); };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); D.istek = e; bildir(); });
  addEventListener('appinstalled', () => { D.istek = null; D.kurulu = true; sakla(true); bildir(); });
  if (tekPencere()) D.kurulu = true;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && kok()) addEventListener('load', () => { navigator.serviceWorker.register(kok() + 'sw.js', { scope: kok() }).then(() => sakla(D.kurulu)).catch(() => { /* site yine çalışır */ }); });
  D.kur = async () => { if (!D.istek) return 'elle'; const i = D.istek; D.istek = null; i.prompt(); const c = await i.userChoice; bildir(); return c.outcome === 'accepted' ? 'kuruldu' : 'vazgecti'; };
  /* tarayıcı pencere açamıyorsa elle yol */
  D.yol = () => { const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); if (D.kurulu) return 'Uygulama bu cihazda kurulu.'; if (ios) return 'Safari\'de Paylaş düğmesine dokunun, sonra "Ana Ekrana Ekle"yi seçin.'; if (/Android/.test(u)) return 'Tarayıcı menüsünü (⋮) açın, "Ana ekrana ekle" ya da "Uygulamayı yükle"yi seçin.'; if (/Firefox/.test(u)) return 'Firefox bilgisayarda kurmayı desteklemeyebilir. Chrome ya da Edge ile açıp adres çubuğundaki yükle simgesine tıklayın.'; if (/Macintosh/.test(u) && /Safari/.test(u) && !/Chrome|Edg/.test(u)) return 'Safari\'de Dosya menüsünden "Dock\'a Ekle"yi seçin.'; return 'Adres çubuğunun sağındaki yükle simgesine tıklayın ya da tarayıcı menüsünden "Uygulamayı yükle"yi seçin.'; };
  return D;
})();
