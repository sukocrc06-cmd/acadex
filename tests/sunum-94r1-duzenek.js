/* ==========================================================================
   ACADEX — #94-R1 T8/T10: Chrome düzeneğinin taklit sunucusu çok baytlı harfi bölmez (tests/sunum-94r1-duzenek.js)  (08.12.2026)

   KÖK NEDEN (kanıtlandı, rapor ACADEX_94_R1_RAPOR.md §3): tests/_capraz-duzenek.js → yeniSunucu istek gövdesini `b += c` ile birleştiriyordu.
   Her Buffer parçası ayrı ayrı UTF-8 çözülür; TCP parçası bir Türkçe harfin (ü = C3 BC) ortasından bölünürse iki yarı U+FFFD olur.
   Taklit veritabanına "g��ndüz" yazılır → sunum-teknik-qa T8 (açık ↔ kapalı satırlar farklı) ve T10 (B cihazı bozuk metni açar, kayıtlı
   puan izi tutmaz, rozet doğru biçimde "· bayat" der) düşer. Parça sınırı yüke bağlı: tam koşuda (çok süreç) görülür, tek başına nadir.
   Ürün hatası DEĞİL (gerçek PostgREST gövdeyi bütün çözer; uygulama bozuk içerikte puanı doğru olarak bayat sayar), #94 gerilemesi DEĞİL
   (satır 26.11.2026'dan beri aynı). Düzeltme yalnız düzenekte: req.setEncoding('utf8') (StringDecoder parça sınırını birleştirir).

   D1   gerçek TCP, gövde Türkçe/çok baytlı her harfin ORTASINDAN iki yazıma bölünür → sunucunun sakladığı metin birebir
   D1-M mutasyon: setEncoding kalkarsa (eski satır) aynı istek "g��ndüz" biçiminde bozulur (D1 yakalar)
   Ağ yok (yalnız 127.0.0.1), Chrome yok.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const KAYNAK = fs.readFileSync(path.join(__dirname, '_capraz-duzenek.js'), 'utf8');
const ESKI = "    let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {";
const yukle = (src) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ax94r1-')), '_capraz-duzenek.js'); fs.writeFileSync(f, src); try { return require(f); } finally { /* modül önbellekte kalır */ } };

/* gövdeyi verilen bayt konumundan iki ayrı TCP yazımına böl; sunucu yanıtını (saklanan işaret) döndür */
const gonder = (port, body, kes) => new Promise((ok, red) => {
  const req = http.request({ host: '127.0.0.1', port, method: 'POST', path: '/', headers: { 'Content-Length': body.length } }, (r) => { const P = []; r.on('data', (c) => P.push(c)); r.on('end', () => ok(Buffer.concat(P).toString('utf8'))); });
  req.on('error', red); req.write(body.subarray(0, kes)); setTimeout(() => req.end(body.subarray(kes)), 30);
});
const METIN = 'Asfalt ve beton gündüz ısıyı İzmir’de ğ ş ç ö Ş Ğ Ü € 🌍 sakladı';
const dene = async (M) => {
  const H = M.yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try {
    const port = H.srv.address().port, body = Buffer.from(JSON.stringify({ isaret: { koy: { m: METIN } } }), 'utf8'), o = [];
    /* her çok baytlı harfin her iç bayt sınırı */
    for (let i = 1; i < body.length; i++) if ((body[i] & 0xC0) === 0x80) o.push(JSON.parse(await gonder(port, body, i)).m);
    return o;
  } finally { H.srv.close(); }
};

test('D1 taklit sunucu: gövde çok baytlı harfin ortasından bölünse de saklanan metin birebir (ğ ş ı İ ç ö ü, €, emoji; her iç bayt sınırı)', async () => {
  assert.ok(KAYNAK.includes("req.setEncoding('utf8')"), 'düzeltme düzenekte');
  const M = require('./_capraz-duzenek.js'), o = await dene(M);
  assert.ok(o.length >= 20, 'sınanan bölme sayısı ' + o.length);
  o.forEach((m) => assert.equal(m, METIN));
});
test('D1-M mutasyon: setEncoding kalkarsa (26.11 satırı) bölünen gövde U+FFFD ile saklanır ("g��ndüz", T8/T10 belirtisi)', async () => {
  const sat = KAYNAK.split('\n').filter((l) => l.includes("req.setEncoding('utf8')"));
  assert.equal(sat.length, 1); const M = yukle(KAYNAK.replace(sat[0], ESKI)), o = await dene(M);
  assert.ok(o.some((m) => m.includes('g��ndüz')), 'eski satır bozmalı');
  assert.ok(o.every((m) => m !== METIN || !/�/.test(m)));
  assert.ok(o.filter((m) => /�/.test(m)).length >= 20);
});

summary();
