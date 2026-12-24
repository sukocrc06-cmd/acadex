/* Acadex · Sentry hata izleme (tarayıcı) — 24.12.2026
   Sayfada İLK script olarak yüklenir: <script src="js/acadex-sentry.js"></script>
   SDK Sentry'nin yükleyicisiyle (loader) CDN'den async gelir; site açılışını bekletmez.
   Yükleyici ayarı Sentry'de proje "acadex-frontend" › Client Keys: izleme + günlük AÇIK, Session Replay KAPALI
   (öğrenci belgeleri ve sınav içeriği kaydedilmesin). DSN/anahtar kamuya açıktır, yalnız olay gönderir. */
(function () {
  if (window.__axSentry) return;
  window.__axSentry = 1;
  var KEY = 'ff380e82b60e10860043340db014e830';
  var h = location.hostname;
  var yerel = h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || location.protocol === 'file:';

  /* Adres temizliği: oturum/inceleme belirteçleri hash ve sorguda gelebilir (#access_token=…, ?inceleme=…),
     Supabase isteklerinin sorgusunda e-posta süzgeci olabilir → sorgu ve hash hiç gitmesin. */
  function kok(u) { return typeof u === 'string' ? u.split('#')[0].split('?')[0] : u; }
  function sorguMu(k) { return /query|fragment|search|hash/i.test(k); }

  window.sentryOnLoad = function () {
    Sentry.init({
      environment: yerel ? 'development' : 'production',
      /* yerelde her iz, canlıda %10 */
      tracesSampleRate: yerel ? 1.0 : 0.1,
      enableLogs: true,
      sendDefaultPii: false,
      ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications.'],
      beforeSend: function (ev) {
        if (ev && ev.request) {
          ev.request.url = kok(ev.request.url);
          delete ev.request.query_string;
          delete ev.request.cookies;
          if (ev.request.headers && ev.request.headers.Referer) ev.request.headers.Referer = kok(ev.request.headers.Referer);
        }
        return ev;
      },
      beforeBreadcrumb: function (b) {
        if (b && b.data) {
          ['url', 'from', 'to'].forEach(function (k) { if (b.data[k]) b.data[k] = kok(b.data[k]); });
        }
        return b;
      },
      beforeSendSpan: function (span) {
        if (!span) return span;
        if (typeof span.name === 'string') span.name = span.name.replace(/\?[^\s]*/g, '');
        if (typeof span.description === 'string') span.description = span.description.replace(/\?[^\s]*/g, '');
        [span.attributes, span.data].forEach(function (a) {
          if (!a) return;
          Object.keys(a).forEach(function (k) {
            if (sorguMu(k)) delete a[k];
            else if (/url/i.test(k) && typeof a[k] === 'string') a[k] = kok(a[k]);
          });
        });
        return span;
      }
    });
  };

  var s = document.createElement('script');
  s.src = 'https://js.sentry-cdn.com/' + KEY + '.min.js';
  s.crossOrigin = 'anonymous';
  s.async = true;
  document.head.appendChild(s);
})();
