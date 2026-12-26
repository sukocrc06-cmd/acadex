/* ==========================================================================
   ORBIS · Kilit ekranına günün kelimesi (tests/kilit-ekrani.js), 26.12.2026
     1 paketler sağlam: 120/60/120 tam ekran JPEG + aynı sayıda saydam kart PNG, hepsi 1290×2796; derleme adımı onları aynen açar, bozuk paket derlemeyi durdurur
     2 kelimeler.json görsellerle aynı sayıda, kelime havuzundan (kelime-banka.js) birebir
     3 Pages Function: gün Türkiye gece yarısında döner, liste başa sarar, .jpg eki ve HEAD çalışır, bilinmeyen seviye 404, HTML dönerse 503
     4 sayfadaki gün hesabı Function ile aynı; sayfa giriş kapısız, kısa adres ve site haritası var
   Çalıştırma:  node tests/kilit-ekrani.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ADET = { kolay: 120, orta: 60, ileri: 120 }, SEV = { kolay: ['A2', 'B1'], orta: ['B2'], ileri: ['C1', 'C2'] };
const { kilitAc, neden } = require('../tools/cloudflare-paketle.js');
const KLASOR = path.join(ROOT, 'tools/kilit-ekrani');
const olcu = (b) => { let i = 2; while (i < b.length) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + n; } return null; };

let gecti = 0, kaldi = 0;
const test = async (ad, f) => { try { await f(); gecti++; console.log('  ok    ' + ad); } catch (e) { kaldi++; console.log('  FAIL  ' + ad + '\n        ' + (e && e.message)); } };
const gecici = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kilit-'));

(async () => {
  const J = JSON.parse(read('ingilizce/gunun/kelimeler.json')), h = read('ingilizce/kilit.html');
  const M = await import('data:text/javascript;base64,' + Buffer.from(read('functions/kelime/[seviye].js')).toString('base64'));
  const ilk = Date.parse('2026-12-27T00:00:00+03:00'), GUN = 864e5;

  await test('1 paketler derlemede açılır: 900 görsel, 1290×2796, dosya başına 25 MB altında', () => {
    const k = gecici(); assert.equal(kilitAc(KLASOR, k), 900);
    for (const s0 in ADET) for (const s of [s0, s0 + '-bar']) { const L = fs.readdirSync(path.join(k, s)).sort(); assert.equal(L.length, ADET[s0], s); assert.equal(L[0], '001.jpg'); assert.equal(L[L.length - 1], String(ADET[s0]).padStart(3, '0') + '.jpg');
      L.forEach((f) => { const b = fs.readFileSync(path.join(k, s, f)); assert.deepEqual(olcu(b), [1290, 2796], s + '/' + f); assert.ok(b.length > 4e4 && b.length < 6e5, f); });
      if (s !== s0) continue;
      const P = fs.readdirSync(path.join(k, s + '-foto')).sort(); assert.equal(P.length, ADET[s]); assert.equal(P[0], '001.png');
      P.forEach((f) => { const b = fs.readFileSync(path.join(k, s + '-foto', f)); assert.equal(b.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [1290, 2796], f); assert.ok(b[25] === 6 || b.includes('tRNS'), 'saydam: ' + f); assert.ok(b.length < 12e4, f); }); }
    assert.equal(kilitAc(path.join(k, 'yok'), k), 0, 'klasör yoksa derleme sürer');
  });
  await test('1b bozuk ya da yarım paket derlemeyi durdurur', () => {
    const b = fs.readFileSync(path.join(KLASOR, 'orta.paket'));
    for (const x of [b.subarray(0, b.length - 100), Buffer.concat([Buffer.from('XXXX'), b.subarray(4)]), Buffer.concat([b, Buffer.from([1])])]) { const k = gecici(); fs.writeFileSync(path.join(k, 'orta.paket'), x); assert.throws(() => kilitAc(k, gecici()), /bozuk/); }
  });
  await test('2 kelimeler.json: sayı, tekrar yok, havuzla birebir; yayına girer, paketler girmez', () => {
    const w = {}; new Function('window', read('ingilizce/assets/kelime-banka.js'))(w);
    for (const s in ADET) { assert.equal(J[s].length, ADET[s]); const havuz = SEV[s].flatMap((v) => w.KELIME_BANKA.sev[v].map((x) => x + '|' + v)).sort();
      assert.deepEqual(J[s].map(([k, t, a, o, v]) => [k, t, a, o, v].join('|')).sort(), havuz, s + ': havuz değiştiyse görseller yeniden üretilmeli'); }
    assert.equal(neden('ingilizce/gunun/kelimeler.json', () => ''), null); assert.equal(neden('tools/kilit-ekrani/orta.paket', () => ''), 'kok');
  });
  await test('3 gün Türkiye saatiyle 00.00\'da döner, liste başa sarar, eski tarih de geçerli', () => {
    assert.equal(M.sira('orta', ilk), 1); assert.equal(M.sira('orta', ilk - 1), 60); assert.equal(M.sira('orta', ilk + GUN - 1), 1); assert.equal(M.sira('orta', ilk + GUN), 2);
    assert.equal(M.sira('orta', ilk + 60 * GUN), 1); assert.equal(M.sira('kolay', ilk + 119 * GUN), 120); assert.equal(M.sira('kolay', ilk + 120 * GUN), 1); assert.equal(M.sira('ileri', 0) >= 1, true);
  });
  await test('3b Function yanıtları: GET, .jpg, HEAD, 404, 405, HTML gelirse 503', async () => {
    const istek = []; const env = (tur, ok) => ({ ASSETS: { fetch: async (u) => { istek.push(new URL(u).pathname); return new Response('gorsel', { status: ok === false ? 404 : 200, headers: { 'Content-Type': tur || 'image/jpeg' } }); } } });
    const git = (seviye, m, e) => M.onRequest({ request: new Request('https://www.acadex.com.tr/kelime/' + seviye, { method: m || 'GET' }), params: { seviye }, env: e || env() });
    let r = await git('orta'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal(await r.text(), 'gorsel');
    assert.equal(istek[0], '/ingilizce/gunun/orta/' + String(M.sira('orta', Date.now())).padStart(3, '0') + '.jpg');
    assert.equal((await git('ILERI.jpg')).status, 200); r = await git('kolay', 'HEAD'); assert.equal(r.status, 200); assert.equal(await r.text(), '');
    r = await git('orta-foto', 'GET', env('image/png')); assert.equal(r.headers.get('content-type'), 'image/png'); assert.equal(istek[istek.length - 1], '/ingilizce/gunun/orta-foto/' + String(M.sira('orta', Date.now())).padStart(3, '0') + '.png');
    r = await git('ileri-bar'); assert.equal(r.status, 200); assert.equal(istek[istek.length - 1], '/ingilizce/gunun/ileri-bar/' + String(M.sira('ileri', Date.now())).padStart(3, '0') + '.jpg');
    for (const x of ['zor', '', '-foto', 'zor-foto', '__proto__', 'constructor']) assert.equal((await git(x)).status, 404, x);
    assert.equal((await git('orta', 'POST')).status, 405); assert.equal((await git('orta', 'GET', env('text/html'))).status, 503); assert.equal((await git('orta', 'GET', env('image/jpeg', false))).status, 503);
  });
  await test('4 sayfa: gün hesabı Function ile aynı; giriş kapısı yok; üç seviye; adres kopyalanır; hub, kısa adres ve site haritası bağlı', () => {
    const satir = h.match(/var ADET = \{[^\n]+/)[0], fn = h.match(/var sira = function[^\n]+/)[0], S = new Function(satir + '\n' + fn + '\nreturn sira;')();
    for (const s in ADET) for (let g = -5; g < 260; g++) for (const ek of [0, GUN - 1]) assert.equal(S(s, ilk + g * GUN + ek), M.sira(s, ilk + g * GUN + ek));
    assert.doesNotMatch(h, /<script[^>]+src=|class="kapi"/); for (const s in ADET) assert.ok(h.includes('name="sev" value="' + s + '"'));
    assert.match(h, /kok \+ '\/kelime\/' \+ ek\(\)/); assert.match(h, /name="gor" value="foto"/);
    /* fotoğraf telefondan çıkmaz: sayfada gönderen hiçbir çağrı yok, fetch yalnız kendi görselini okur */
    assert.doesNotMatch(h, /XMLHttpRequest|sendBeacon|FormData|WebSocket|method\s*:/); assert.deepEqual([...h.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1]).sort(), ["'gunun/kelimeler.json'", 'u']); assert.match(read('ingilizce/index.html'), /class="kilit-serit" href="kilit\.html"/);
    assert.match(read('_redirects'), /^\/kilit\s+\/ingilizce\/kilit\s+302$/m); assert.ok(read('sitemap.xml').includes('/ingilizce/kilit</loc>'));
  });
  console.log('\n' + gecti + ' test gecti' + (kaldi ? ', ' + kaldi + ' KALDI' : ''));
  if (kaldi) process.exit(1);
})();
