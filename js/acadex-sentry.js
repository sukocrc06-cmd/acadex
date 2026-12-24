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
  /* ortam: yerel geliştirme / Cloudflare önizleme (*.pages.dev) / canlı. Önizleme canlı sayılmaz (gürültü karışmasın). */
  var ORTAM = yerel ? 'development' : (/\.pages\.dev$/i.test(h) ? 'preview' : 'production');
  /* sürüm etiketi: Sentry'li her yayında elle artırılır (derleme adımı sayfa dosyasını değiştirmez) */
  var SURUM = 'acadex-web@2026-12-24';
  /* sayfa etiketi YALNIZ bu kapalı listeden gelir (adres parçası/sorgu etikete girmez) */
  var SAYFALAR = { dashboard: 'dashboard', 'acadex-sunum': 'sunum', login: 'giris', register: 'kayit', odeme: 'odeme', admin: 'yonetim' };
  var SAYFA = SAYFALAR[String(location.pathname || '').split('/').pop().replace(/\.html$/i, '')] || 'diger';

  /* Adres temizliği: oturum/inceleme belirteçleri hash ve sorguda gelebilir (#access_token=…, ?inceleme=…),
     Supabase isteklerinin sorgusunda e-posta süzgeci olabilir → sorgu ve hash hiç gitmesin. */
  function kok(u) { return typeof u === 'string' ? u.split('#')[0].split('?')[0] : u; }
  function sorguMu(k) { return /query|fragment|search|hash/i.test(k); }

  /* Metin temizliği (#sentry-final): olaya giren her serbest metin buradan geçer. Kalıp temelli, cümle okumaz:
     adres sorgusu/hash, JWT, Bearer, sağlayıcı anahtarları, anahtar=değer sırları, e-posta, UUID, Postgres "Key (x)=(değer)",
     uzun sayı dizileri (kart/T.C. no), boşluklu tırnaklı doğal metin (belge/soru/cevap parçası) ve 32+ karakterlik belirteçler.
     Sonra en çok `sinir` karaktere kırpılır. tests/sentry-final.js sentetik hassas verilerle sınar. */
  var RE_URL = /(https?:\/\/[^\s"'<>?#)]*)[?#][^\s"'<>)]*/gi;
  var RE_YOLQ = /(\/[A-Za-z0-9._~\-\/]+)\?[^\s"'<>)]*/g;
  var RE_JWT = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*/g;
  var RE_BEARER = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+\/=-]{8,}/gi;
  var RE_ANAHTAR = /\b(?:sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|tvly-[A-Za-z0-9_-]{12,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}|sbp_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|sntry[su]_[A-Za-z0-9]{10,}|[sr]k_(?:live|test)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,})/g;
  var RE_KV = /\b(access_token|refresh_token|id_token|provider_token|token|apikey|api_key|secret|client_secret|password|passwd|pwd|authorization|jwt|inceleme|email|eposta|otp|cvv)\b["']?\s*[:=]\s*["']?[^\s"'&,;)}\]]+/gi;
  var RE_POSTA = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  var RE_UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
  var RE_PG = /\(([^()]*)\)=\(([^()]*)\)/g;
  var RE_SAYI = /\b(?:\d[ -]?){11,19}\b/g;
  var RE_METIN = /(["'])[^"'\n]*\s[^"'\n]*\1/g;
  var RE_UZUN = /[A-Za-z0-9_-]{32,}/g;
  function temizle(v, sinir) {
    if (v === null || v === undefined) return v;
    var s = String(v)
      .replace(RE_URL, '$1').replace(RE_YOLQ, '$1')
      .replace(RE_JWT, '[belirteç]').replace(RE_BEARER, '$1 [gizli]').replace(RE_ANAHTAR, '[anahtar]')
      .replace(RE_KV, function (m, k) { return k + '=[gizli]'; })
      .replace(RE_POSTA, '[e-posta]').replace(RE_UUID, '[kimlik]')
      .replace(RE_PG, '($1)=([gizli])').replace(RE_SAYI, '[sayı]')
      .replace(RE_METIN, '$1[metin]$1').replace(RE_UZUN, '[gizli]');
    var n = sinir || 200;
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  /* Aynı hata bir sayfa oturumunda en çok 3 kez, toplam en çok 25 hata olayı gider (döngüdeki hata Sentry'yi doldurmasın). */
  var gonderilen = 0, imza = {};
  function sinirAsildi(ev) {
    var v = ev.exception && ev.exception.values && ev.exception.values[0];
    var f = v && v.stacktrace && v.stacktrace.frames && v.stacktrace.frames[v.stacktrace.frames.length - 1];
    var a = v ? (v.type || '') + '|' + (v.value || '') + '|' + (f ? (f.filename || '') + ':' + (f.lineno || 0) : '') : (ev.message || '');
    imza[a] = (imza[a] || 0) + 1;
    return imza[a] > 3 || ++gonderilen > 25;
  }

  function istekTemizle(r) {
    if (!r) return;
    if (r.url) r.url = temizle(kok(r.url), 300);
    delete r.query_string; delete r.cookies; delete r.data;
    if (r.headers) Object.keys(r.headers).forEach(function (k) {
      if (/^referer$/i.test(k)) r.headers[k] = temizle(kok(r.headers[k]), 300);
      else if (!/^user-agent$/i.test(k)) delete r.headers[k];
    });
  }
  function kirintiTemizle(b) {
    if (!b) return b;
    if (b.category === 'console') return null;            // konsol günlükleri uygulama içeriği taşıyabilir: hiç gitmesin
    if (b.message) b.message = temizle(b.message);
    if (b.data) {
      ['url', 'from', 'to'].forEach(function (k) { if (b.data[k]) b.data[k] = temizle(kok(b.data[k]), 300); });
      Object.keys(b.data).forEach(function (k) { if (!/^(url|from|to|method|status_code|reason|type|category|level)$/.test(k)) delete b.data[k]; });
    }
    return b;
  }
  function spanTemizle(span) {
    if (!span) return span;
    if (typeof span.name === 'string') span.name = temizle(span.name.replace(/\?[^\s]*/g, ''), 300);
    if (typeof span.description === 'string') span.description = temizle(span.description.replace(/\?[^\s]*/g, ''), 300);
    [span.attributes, span.data].forEach(function (a) {
      if (!a) return;
      Object.keys(a).forEach(function (k) {
        if (sorguMu(k)) delete a[k];
        else if (/url/i.test(k) && typeof a[k] === 'string') a[k] = kok(a[k]);
      });
    });
    return span;
  }
  function olayTemizle(ev, islem) {
    if (!ev) return ev;
    istekTemizle(ev.request);
    delete ev.user; delete ev.extra; delete ev.server_name;
    if (ev.message) ev.message = temizle(ev.message);
    if (ev.logentry && ev.logentry.message) ev.logentry.message = temizle(ev.logentry.message);
    if (ev.transaction) ev.transaction = temizle(kok(ev.transaction), 200);
    if (ev.exception && ev.exception.values) ev.exception.values.forEach(function (v) {
      if (v.value) v.value = temizle(v.value);
      if (v.stacktrace && v.stacktrace.frames) v.stacktrace.frames.forEach(function (f) {
        if (f.filename) f.filename = temizle(kok(f.filename), 300);
        delete f.vars; delete f.pre_context; delete f.post_context; delete f.context_line;
      });
    });
    var kirintilar = Array.isArray(ev.breadcrumbs) ? ev.breadcrumbs : (ev.breadcrumbs && Array.isArray(ev.breadcrumbs.values) ? ev.breadcrumbs.values : null);
    if (kirintilar) ev.breadcrumbs = kirintilar.map(kirintiTemizle).filter(Boolean);
    if (ev.contexts) Object.keys(ev.contexts).forEach(function (k) { if (!/^(trace|browser|os|device|culture)$/.test(k)) delete ev.contexts[k]; });
    if (islem) {
      if (ev.contexts && ev.contexts.trace) spanTemizle(ev.contexts.trace);
      if (Array.isArray(ev.spans)) ev.spans.forEach(spanTemizle);
    }
    return ev;
  }

  window.sentryOnLoad = function () {
    /* Başlatma hatası siteyi etkilemez: SDK başlamazsa Acadex eskisi gibi çalışır (uygulama kodu Sentry'ye hiç bağlı değil). */
    try {
    Sentry.init({
      environment: ORTAM,
      release: SURUM,
      initialScope: { tags: { layer: 'frontend', sayfa: SAYFA, surum: SURUM } },
      /* yerelde her iz, canlıda %10 */
      tracesSampleRate: yerel ? 1.0 : 0.1,
      /* Edge Function CORS izin listesi sentry-trace/baggage başlıklarını içermez: başlık eklenirse tarayıcı isteği reddeder.
         Dağıtık izleme istenmiyor → hiçbir isteğe iz başlığı eklenmez. */
      tracePropagationTargets: [],
      enableLogs: true,
      sendDefaultPii: false,
      /* Oturum (release health) zarfları beforeSend'den GEÇMEZ ve kullanıcı kimliği (did) taşıyabilir; ayrıca her sayfa yüklemesinde
         bir zarf demektir. İstenmeyen özellik: kapalı → gereksiz hacim yok, kimlik taşıma yolu yok. */
      integrations: function (varsayilan) { return varsayilan.filter(function (i) { return i && i.name !== 'BrowserSession'; }); },
      ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications.', 'Script error.', 'Script error'],
      denyUrls: [/^chrome-extension:\/\//i, /^moz-extension:\/\//i, /^safari-(web-)?extension:\/\//i],
      beforeSend: function (ev) {
        try { return !ev || sinirAsildi(ev) ? null : olayTemizle(ev, false); } catch (e) { return null; }   // temizlenemeyen olay gönderilmez
      },
      beforeSendTransaction: function (ev) {
        try { return olayTemizle(ev, true); } catch (e) { return null; }
      },
      beforeSendLog: function (log) {
        try {
          if (!log) return log;
          if (log.message) log.message = temizle(log.message);
          /* Uygulama günlüğe hiç yazmıyor; yazarsa serbest metin öznitelikleri (kalıpla yakalanamayan belge/soru adı) GİTMEZ:
             yalnız SDK'nın kendi (sentry.*, browser.*, os.*, device.*, url.*) öznitelikleri ve sayı/mantıksal değerler kalır. */
          if (log.attributes) Object.keys(log.attributes).forEach(function (k) {
            var d = log.attributes[k], v = d && typeof d === 'object' && 'value' in d ? d.value : d;
            var sdk = /^(sentry|browser|os|device|url|http|user_agent)\b/.test(k);
            if (typeof v === 'number' || typeof v === 'boolean') return;
            if (!sdk) { delete log.attributes[k]; return; }
            if (typeof d === 'string') log.attributes[k] = temizle(d, 200);
            else if (d && typeof d === 'object' && typeof d.value === 'string') d.value = temizle(d.value, 200);
          });
          return log;
        } catch (e) { return null; }
      },
      beforeBreadcrumb: function (b) {
        try { return kirintiTemizle(b); } catch (e) { return null; }
      },
      beforeSendSpan: function (span) {
        try { return spanTemizle(span); } catch (e) { return null; }
      }
    });
    } catch (e) { /* Sentry başlatılamadı: sessizce vazgeç */ }
  };

  /* Yükleyici betiği engellenirse (reklam engelleyici, CDN erişilemiyor) hiçbir şey olmaz: Sentry'ye bağlı uygulama kodu yok.
     Betik etiketi dinamik ve async eklenir; hata/yükleme olayı sayfa hata dinleyicilerine kabarmaz. */
  try {
    var s = document.createElement('script');
    s.src = 'https://js.sentry-cdn.com/' + KEY + '.min.js';
    s.crossOrigin = 'anonymous';
    s.async = true;
    document.head.appendChild(s);
  } catch (e) { /* belge hazır değil/engelli: yut */ }
})();
