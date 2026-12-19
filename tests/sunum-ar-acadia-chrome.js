/* ==========================================================================
   ACADEX — ACADIA ÇÖZÜM MOTORU · gerçek Chrome (tests/sunum-ar-acadia-chrome.js)  ·  18.12.2026
   Sohbet editörünün YEREL işleri gerçek tarayıcıda: model çağrısı YOK (sohbet_duzenle isteği 0), önizleme → uygula → geri al.
     1 "başlığı tekrar eden maddeyi kaldır"   2 "N. maddeyi sil"   3 kartlı düzende dürüst ret   4 öneri açıkken ekran görüntüsü (ACADIA_EKRAN=<klasör>)
   Sağlayıcı çağrısı yok; sunucu taklit (tests/_capraz-duzenek.js). Chrome yoksa ATLANDI (geçti sayılmaz).
   Çalıştırma:  node tests/sunum-ar-acadia-chrome.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, yeniSunucu, duzenek } = (() => { try { return require('./_capraz-duzenek.js'); } catch (e) { return {}; } })();
const kaynak = fs.readFileSync(path.join(__dirname, 'sunum-sohbet-editor.js'), 'utf8');
const BAS = 'const govde = (lang) => `', i0 = kaynak.indexOf(BAS) + BAS.length, i1 = kaynak.indexOf("    await sakin(); d.querySelector('[data-newdeck]')"), PRE = kaynak.slice(i0, i1), PSON = PRE.indexOf("${lang === 'en'");
const PRELUDE = PSON < 0 ? PRE : PRE.slice(0, PSON);
const PM = { title: 'Gelir', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 4 };
const UZUN = ['Fiyat, kapasiteye ve talebe göre dinamik olarak belirlenir ve her gün yeniden gözden geçirilir', 'Talep tahmini rezervasyon verisiyle yapılır ve haftalık olarak güncellenerek ekiplerle paylaşılır',
  'Aşırı satış sınırı iptal oranlarına bakılarak belirlenir ve sezona göre ayarlanır', 'Kanal bazlı fiyat farkları ölçülür ve doğrudan satış payı üzerinden izlenerek raporlanır', 'Sonuçlar aylık toplantılarda değerlendirilir ve bir sonraki dönemin planına doğrudan yansıtılır'];
const SL = [{ k: 'cover', t: 'Gelir yönetimi', b: [] }, { k: 'list', t: 'Gelir Yönetimi Süreçleri', b: UZUN },
  { k: 'list', t: 'Sonuç', b: ['Fiyat esnekliği ölçülmeli', 'Her karar sonradan izlenmeli', 'Sonuçlar ekiple paylaşılmalı'] }, { k: 'end', t: 'Teşekkürler', b: [] }];
const govde = (ekran) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var P = function () { return d.querySelector('[data-sh]'); }, st = function () { return P().getAttribute('data-sh-st'); }, sh = function () { return window.__inv.filter(function (x) { return /sohbet_duzenle/.test(x); }).length; };
  var gonder = async function (k) { var ta = P().querySelector('[data-sh-in]'); ta.value = k; P().querySelector('[data-sh-gonder]').click(); await bekle(400); };
  var bas = async function (sec) { var b = P().querySelector(sec); if (!b) throw new Error('düğme yok: ' + sec + ' @' + st()); b.click(); await bekle(500); };
  var ulSay = function (i) { return S.deck().slides[i].els.filter(function (e) { return e.type === 'ul'; }).length; };
  var metin = function (i) { return S.deck().slides[i].els.filter(function (e) { return e.type === 'ul'; }).map(function (e) { return e.text; }).join('|'); };
  d.querySelector('[data-sh-ac]').click(); await bekle(300);
  /* üretim hattı düzeni (kart/liste) ve başlığı yineleyen maddeyi kendisi seçer; testte asetat 2 klasik liste + öğrencinin elle yazdığı yankı maddesiyle kurulur */
  (function () { var s = S.deck().slides[1], bas = s.els.filter(function (e) { return e.type === 'h'; })[0], ul = Object.assign({}, bas, { id: 'ulx', type: 'ul', x: 70, y: 150, w: 820, h: 320, size: 22, bold: false, text: ${JSON.stringify(['Gelir yönetimi ve süreçleri'].concat(UZUN).join('\n'))} }); s.els = [bas, ul]; }());
  R.ul = [ulSay(1), ulSay(2)]; R.baslik = S.deck().slides[1].els.map(function (e) { return e.type + ':' + String(e.text || '').slice(0, 30) + '/' + (e.size || '') + '/' + e.y; }).slice(0, 14); R.once = metin(1);
  await gonder('2. asetatta başlığı tekrar eden maddeyi kaldır');
  R.yanki = { st: st(), istek: sh(), onizleme: !!P().querySelector('[data-sh-uygula]'), log: (P().querySelector('[data-sh-log]').textContent || '').replace(/\\s+/g, ' ').slice(-200) };
  ${ekran ? '' : `if (R.yanki.onizleme) { await bas('[data-sh-uygula]'); R.yankiSonra = { st: st(), metin: metin(1), istek: sh() }; await bas('[data-sh-geri]'); R.yankiGeri = { metin: metin(1) };
    await gonder('2. asetatın 3. maddesini sil'); R.sil = { st: st(), istek: sh(), onizleme: !!P().querySelector('[data-sh-uygula]') };
    await bas('[data-sh-uygula]'); R.silSonra = { st: st(), metin: metin(1), istek: sh() }; await bas('[data-sh-geri]'); R.silGeri = { metin: metin(1) };
    await gonder('2. asetatta 1. ve 2. ve 3. ve 4. ve 5. ve 6. maddeyi sil'); R.silTum = { log: (P().querySelector('[data-sh-log]').textContent || '').replace(/\\s+/g, ' ').slice(-160), st: st(), yerelBos: !!P().querySelector('[data-sh-yerel-bos],[data-sh-yok]'), istek: sh(), metin: metin(1) }; }
  await gonder('3. asetatta ikinci maddeyi sil'); R.kart = { st: st(), kartMesaj: !!P().querySelector('[data-sh-yerel-bos="kart-duzen"]'), istek: sh() };`}
  R.hataK = window.__hata;`;
const kos = (W, sayfa, dosya, port, ekran, png) => new Promise((res, rej) => { fs.writeFileSync(path.join(W, dosya), sayfa('ok', port, 0, govde(ekran)));
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=120000'];
  if (png) arg.push('--screenshot=' + png); else arg.push('--dump-dom'); arg.push(pathToFileURL(path.join(W, dosya)).href);
  execFile(CHROME, arg, { maxBuffer: 64 << 20, timeout: 240000 }, (e, out) => { if (e) return rej(e); if (png) return res(null);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
test('C1 gerçek Chrome: yankı kaldır ve madde sil yerelde (model isteği 0), önizleme → uygula → geri al birebir; bütün maddeleri silme reddedilir; kartlı düzende dürüst ret', async () => {
  if (!CHROME) { console.log('    · ATLANDI (Chrome yok; CHROME_BIN ile yol verin) — GEÇTİ sayılmadı'); return; }
  const { W, sayfa, temizle } = duzenek(); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'ar-c1.html', H.srv.address().port, false, null); if (process.env.ACADIA_DBG) console.log('DBG ' + JSON.stringify({ silTum: R.silTum, sil: R.sil, kart: R.kart }));
    assert.equal(R.hata, undefined, 'sayfa betiği hatasız: ' + R.hata);
    assert.equal(R.yanki.st, 'proposal_ready', JSON.stringify(R.yanki)); assert.equal(R.yanki.istek, 0, 'model çağrısı yok'); assert.ok(R.yanki.onizleme);
    assert.ok(!/(^|\|)Gelir yönetimi ve süreçleri(\||$)/.test(R.yankiSonra.metin) && /Fiyat/.test(R.yankiSonra.metin), 'yinelenen madde çıktı: ' + R.yankiSonra.metin); assert.equal(R.yankiGeri.metin, R.once, 'geri al birebir');
    assert.equal(R.sil.st, 'proposal_ready'); assert.equal(R.silSonra.istek, 0); assert.notEqual(R.silSonra.metin, R.yankiGeri.metin); assert.equal(R.silGeri.metin, R.once, 'sil geri alındı birebir');
    assert.equal(R.silTum.yerelBos, true, 'bütün maddeleri silme yerelde reddedildi'); assert.equal(R.silTum.istek, 0);
    assert.equal(R.kart.kartMesaj, true, 'kartlı düzende "bulamadım" yerine düzen yönlendirmesi: ' + JSON.stringify(R.kart)); assert.equal(R.kart.istek, 0);
    assert.deepEqual(R.hataK, [], 'konsol hatası yok');
  } finally { H.srv.close(); temizle(); } });
test('C2 ekran görüntüsü (ACADIA_EKRAN=<klasör>): yankı önerisi açıkken sohbet paneli', async () => {
  const klasor = process.env.ACADIA_EKRAN; if (!CHROME || !klasor) { console.log('    · ATLANDI (ACADIA_EKRAN yok)'); return; }
  const { W, sayfa, temizle } = duzenek(); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { fs.mkdirSync(klasor, { recursive: true }); await kos(W, sayfa, 'ar-c2.html', H.srv.address().port, true, path.join(klasor, 'sohbet-yanki-onizleme.png')); assert.ok(fs.existsSync(path.join(klasor, 'sohbet-yanki-onizleme.png'))); } finally { H.srv.close(); temizle(); } });
summary();
