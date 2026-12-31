/* Acadex Çeviri: internetsiz açılış. Önce ağ, ağ yoksa bu cihazdaki kopya. Model dosyalarını işçi kendi saklar (acadex-ceviri-model-1). Belge metni buradan geçmez. */
var AD = 'acadex-ceviri-kabuk-6';
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(AD).then(function (c) { return c.addAll(['./', 'motor/isci.js?v=1', 'motor/bergamot.js', 'latince/motor.js?v=2', 'latince/turkce.js?v=2', 'tarih/motor.js?v=3', 'tarih/sozluk.js?v=3', 'tarih/bol.js?v=1', 'tarih/arac.js?v=1', 'tarih/metinler.js?v=1', 'saglik/motor.js?v=1', 'saglik/veri.js?v=1', 'osr/isci.js?v=3', 'osr/ort.wasm.bundle.min.mjs', 'osr/sayfa.js?v=3', 'osr/harf.json']); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (L) { return Promise.all(L.filter(function (k) { return /^acadex-ceviri-kabuk-/.test(k) && k !== AD; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/ceviri\/model\/|bergamot-wasm|\/ceviri\/osr\/.*\.gz\.bin/.test(u.pathname)) return;
  if (!/^\/(ceviri\/|analiz\/convert\/motor\/(pdf|ocr\/|mammoth)|js\/supabase-config)/.test(u.pathname)) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var k = r.clone(); e.waitUntil(caches.open(AD).then(function (c) { return c.put(e.request, k); }).catch(function () { /* yer yok */ })); } return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (r) { return r || (e.request.mode === 'navigate' ? caches.match('./') : null) || Response.error(); }); }));
});
