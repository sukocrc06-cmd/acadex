/* ==========================================================================
   ACADIA · yerel sunucu (tools/acadia/sunucu.js), 22.12.2026
   Yönetim paneli › IELTS içerik › Motor: "Acadia (bu bilgisayar)" bu adresi çağırır:
     GET  http://127.0.0.1:8765/durum  → { acadia, ollama, modeller, hizli, guclu, mesgul }
     POST http://127.0.0.1:8765/uret   → gövde bulut fonksiyonuyla aynı ({islem, bolum, parca, …}) + motor:'guclu'
   Güvenlik: yalnız 127.0.0.1'i dinler, Host başlığı denetlenir (DNS rebinding), /uret yalnız
   yönetici oturum belirteciyle (Authorization: Bearer …, Supabase'de is_admin). Servis anahtarı
   yalnız ortam değişkeninde; yanıtlara ve günlüğe yazılmaz. GPU tek: işler sırayla.
   Başlatma: tools\acadia\acadia-baslat.bat (çift tık) ya da node tools/acadia/sunucu.js
   ========================================================================== */
'use strict';
const http = require('http');
const { AYAR, ollamaDurum, acadia } = require('./cekirdek.js');
const PORT = Number(process.env.ACADIA_PORT || 8765);

function basliklar(origin) {
  return { 'Access-Control-Allow-Origin': origin || '*', 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Private-Network': 'true', 'Access-Control-Max-Age': '600', 'Content-Type': 'application/json; charset=utf-8' };
}
const hostTamam = (h, port) => ['127.0.0.1:' + port, 'localhost:' + port].includes(String(h || '').toLowerCase());

/* istek işleyici (testte sahte Acadia ile de çağrılır) */
function islemci(A, port, durumAl) {
  let sira = Promise.resolve(), bekleyen = 0;
  return async function (req, res) {
    const h = basliklar(req.headers.origin);
    const ver = (kod, o) => { res.writeHead(kod, h); res.end(JSON.stringify(o)); };
    if (!hostTamam(req.headers.host, port)) return ver(403, { error: 'yalnız bu bilgisayardan' });
    if (req.method === 'OPTIONS') { res.writeHead(204, h); return res.end(); }
    const yol = String(req.url || '').split('?')[0];
    if (req.method === 'GET' && yol === '/durum') {
      const d = await durumAl();
      return ver(200, { acadia: true, ollama: d.calisiyor, modeller: d.modeller, hizli: AYAR.hizli, guclu: AYAR.guclu,
        hazir: d.modeller.some((m) => m === AYAR.hizli || m.indexOf(AYAR.hizli + '-') === 0), gucluHazir: d.modeller.includes(AYAR.guclu), mesgul: bekleyen });
    }
    if (req.method === 'POST' && yol === '/uret') {
      const jwt = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!jwt) return ver(401, { error: 'oturum yok' });
      let govde = '';
      for await (const p of req) { govde += p; if (govde.length > 20000) return ver(413, { error: 'istek çok büyük' }); }
      let b; try { b = JSON.parse(govde || '{}'); } catch (e) { return ver(400, { error: 'geçersiz istek' }); }
      const uid = await A.db.yonetici(jwt);
      if (!uid) return ver(403, { error: 'yetki yok (yönetici hesabıyla giriş yap)' });
      if (bekleyen >= 8) return ver(429, { error: 'Acadia meşgul: ' + bekleyen + ' iş sırada' });
      bekleyen++;
      /* tarayıcı yanıt başlığını en çok ~5 dk bekler: başlık hemen, iş sürerken boşluk gider (JSON başında boşluk geçerli).
         Bu yüzden iş hatası da 200 ile { error } olarak döner. */
      res.writeHead(200, h); res.write(' '); const nabiz = setInterval(() => res.write(' '), 15000);
      const t0 = Date.now();
      const is = sira.then(async () => {
        console.log('[acadia] ' + b.islem + ' ' + (b.bolum || '') + (b.parca ? ' ' + b.parca : '') + (b.motor === 'guclu' ? ' (güçlü)' : '') + ' başladı');
        return A.istek(b, uid, { arastir: true });
      });
      sira = is.catch(() => {});
      try { const r = await is; console.log('[acadia] bitti: ' + Math.round((Date.now() - t0) / 1000) + ' sn'); res.end(JSON.stringify(r)); }
      catch (e) { console.log('[acadia] HATA: ' + (e && e.message || e)); res.end(JSON.stringify({ error: String(e && e.message || 'Acadia hatası').slice(0, 300) })); }
      finally { clearInterval(nabiz); bekleyen--; }
      return;
    }
    ver(404, { error: 'bilinmeyen adres' });
  };
}

async function baslat() {
  let A; try { A = acadia(); } catch (e) { console.error('Acadia başlatılamadı: ' + e.message); process.exit(1); }
  const d = await ollamaDurum();
  if (!d.calisiyor) console.log('UYARI: Ollama çalışmıyor (' + AYAR.ollama + '). Ollama uygulamasını aç.');
  else if (!d.modeller.some((m) => m === AYAR.hizli || m.indexOf(AYAR.hizli + '-') === 0)) console.log('UYARI: model yok: ' + AYAR.hizli + '. Çalıştır: ollama pull ' + AYAR.hizli);
  const s = http.createServer(islemci(A, PORT, ollamaDurum));
  s.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'Acadia zaten çalışıyor (port ' + PORT + ').' : e.message); process.exit(1); });
  s.listen(PORT, '127.0.0.1', () => console.log('Acadia hazır: http://127.0.0.1:' + PORT + ' · hızlı ' + AYAR.hizli + ' · güçlü ' + AYAR.guclu + '\nYönetim paneli › IELTS içerik › Motor: "Acadia (bu bilgisayar)". Kapatmak için bu pencereyi kapat.'));
}
module.exports = { islemci, hostTamam, basliklar };
if (require.main === module) baslat();
