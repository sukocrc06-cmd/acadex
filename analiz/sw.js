/* Acadex Analiz servis çalışanı (26.12.2026), kapsam /analiz/. Yalnız çevrimdışı çalışma; bildirim yok (o kökteki /sw.js).
   Kural: sayfa ve betikte ÖNCE AĞ (güncelleme hemen görünür), ağ yoksa ya da 6 sn cevap vermezse saklanan kopya. Yazı tipi ve sürümü sabit CDN dosyası önce saklanandan.
   Supabase, kimlik ve başka hiçbir adres saklanmaz; yalnız GET. Veri dosyaları zaten sunucuya gitmez. */
'use strict';
const DEPO = 'acadex-analiz-1', ESKI = /^acadex-analiz-/;
const KOK = new URL('./', self.location).pathname;
const PROGRAM = ['', 'stat/', 'sem/', 'pls/', 'power/', 'ekonometri/', 'karar/', 'nitel/', 'convert/'], EK = ['logo.svg', 'analiz.webmanifest', 'ortak/kurulum.js'];
const CDN = ['https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'];
const sabitMi = (u) => u.origin === 'https://fonts.gstatic.com' || u.origin === 'https://fonts.googleapis.com' || (u.origin === 'https://cdn.jsdelivr.net' && /^\/npm\/(gsap|lenis|xlsx)@\d/.test(u.pathname));
const bizdenMi = (u) => u.origin === self.location.origin && u.pathname.startsWith(KOK) && u.pathname !== KOK + 'sw.js' && !/\/convert\/motor\/ofis\/[^/]+\.bin$/.test(u.pathname); /* ofis motorunun 41 MB'lık parçalarını Convert kendi deposunda saklar */
const anahtar = (u) => u.origin + u.pathname.replace(/index\.html$/, '');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => ESKI.test(x) && x !== DEPO).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const koy = async (ad, y) => { try { const c = await caches.open(DEPO); await c.put(ad, y); } catch (e) { /* depolama dolu ya da kapalı */ } };
const getir = async (adres, sec) => { try { const y = await fetch(adres, sec); if (y && y.ok && !y.redirected) await koy(anahtar(new URL(adres, self.location)), y); } catch (e) { /* sonra yeniden denenir */ } };
self.addEventListener('message', (e) => { const d = e.data || {}; if (d.tip !== 'sakla') return; const L = new Set(EK.map((x) => KOK + x)); if (typeof d.yol === 'string' && d.yol.startsWith(KOK)) L.add(d.yol.replace(/index\.html$/, '')); if (d.hepsi) for (const p of PROGRAM) L.add(KOK + p);
  const uygulama = d.hepsi || /\/(stat|sem|pls)\/$/.test(String(d.yol)); e.waitUntil(Promise.all([...[...L].map((u) => getir(u, { cache: 'no-cache' })), ...(uygulama ? CDN.map((u) => getir(u, { mode: 'cors' })) : [])])); });
self.addEventListener('fetch', (e) => { const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (sabitMi(u)) { e.respondWith((async () => { const v = await caches.match(u.href, { cacheName: DEPO }) || await caches.match(anahtar(u), { cacheName: DEPO, ignoreVary: true }); if (v) return v; const y = await fetch(r); if (y.ok && y.type !== 'opaque') e.waitUntil(koy(u.href, y.clone())); return y; })()); return; }
  if (!bizdenMi(u)) return;
  e.respondWith((async () => { const ad = anahtar(u), sakli = () => caches.match(ad, { cacheName: DEPO, ignoreVary: true });
    const ag = fetch(r).then((y) => { if (y.ok && !y.redirected && y.type === 'basic') { const k = y.clone(); koy(ad, k); } return y; }); ag.catch(() => { /* aşağıda ele alınır */ });
    const v = await sakli(); if (!v) { try { return await ag; } catch (x) { if (r.mode === 'navigate') { return new Response('<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bağlantı yok</title><body style="font:17px/1.6 system-ui;max-width:32em;margin:18vh auto;padding:0 20px"><h1 style="font-size:1.4em">İnternet bağlantısı yok</h1><p>Bu sayfa cihazınızda henüz saklanmamış. Bağlantı gelince bir kez açın, sonra internetsiz de çalışır.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); } throw x; } }
    return Promise.race([ag.catch(() => v), new Promise((ok) => setTimeout(() => ok(v), 6000))]); })()); });
