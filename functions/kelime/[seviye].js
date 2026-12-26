/* ==========================================================================
   ORBIS · Kilit ekranına günün kelimesi (functions/kelime/[seviye].js), 26.12.2026
   Cloudflare Pages Function. Adres sabit, görsel her gün değişir:
     /kelime/kolay  /kelime/orta  /kelime/ileri   (sonuna .jpg yazılırsa da çalışır)
     /kelime/kolay-bar  /kelime/orta-bar  /kelime/ileri-bar: gökyüzünde, saatin altında kart (JPEG)
     /kelime/kolay-foto  /kelime/orta-foto  /kelime/ileri-foto: aynı kelime, saydam PNG kart (kendi fotoğrafının üstüne biner;
     fotoğraf telefonda kalır, sunucuya hiç gelmez)
   iPhone'daki Kestirmeler otomasyonu her sabah bu adresi açar, gelen görseli kilit ekranına koyar.
   Gün Türkiye saatiyle 00:00'da döner; kelimeler bitince başa döner. Veri toplanmaz, çerez yok.
   Aynı gün hesabı ingilizce/kilit.html içinde de var; ikisi tests/kilit-ekrani.js ile karşılaştırılır.
   ========================================================================== */
const ADET = { kolay: 120, orta: 60, ileri: 120 };
const BAS = 20814; /* 27.12.2026: listenin ilk günü (1970'ten beri gün) */

export const sira = (seviye, ms) => {
  const n = ADET[seviye], g = Math.floor((ms + 3 * 36e5) / 864e5) - BAS;
  return ((g % n) + n) % n + 1;
};

export async function onRequest({ request, params, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Yalnız GET', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const ad = String(params.seviye || '').toLowerCase().replace(/\.(jpe?g|png)$/, ''), foto = /-foto$/.test(ad), s = ad.replace(/-(foto|bar)$/, ''), uz = foto ? '.png' : '.jpg';
  if (!Object.prototype.hasOwnProperty.call(ADET, s)) return new Response('Böyle bir seviye yok. Seçenekler: kolay, orta, ileri; sonuna -bar ya da -foto eklenebilir', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const no = String(sira(s, Date.now())).padStart(3, '0');
  const g = await env.ASSETS.fetch(new URL('/ingilizce/gunun/' + ad + '/' + no + uz, request.url));
  /* dosya yoksa Pages 404 ya da ana sayfayı döndürebilir; telefona HTML gitmesin */
  if (!g.ok || !/^image\//.test(g.headers.get('Content-Type') || '')) return new Response('Bugünün görseli bulunamadı', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  return new Response(request.method === 'HEAD' ? null : g.body, { headers: {
    'Content-Type': foto ? 'image/png' : 'image/jpeg', 'Content-Disposition': 'inline; filename="orbis-' + ad + '-' + no + uz + '"', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
