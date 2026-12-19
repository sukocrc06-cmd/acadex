/* ==========================================================================
   ACADEX — ACADIA REBUILD 02 · yerel yollar gerçek Chrome'da (tests/acadia-rebuild-02-chrome.js)  ·  19.12.2026
   RECHECK'in gerçek K6 (süreç şeması, çeşit 12, dört dar kutu) ve K4 (değer tablosu + iki veri satırı) asetatları (tests/fixtures/acadia-rebuild-02.json)
   yerel düzeneğe konur; öğrenci normal düğmeyle ("✦ Acadia ile yeniden oluştur") isteğini yazar.
     K6 "Şemayı daha okunabilir hale getir": model isteği 0, önizlemede yalnız yerleşim değişir (metin, sıra, atıf, iddia kayıtları aynı), en küçük gövde
        puntosu ≥ 2 px büyür, taşma yok; uygula → geri al birebir.
     K4 "Hesap adımlarını daha anlaşılır göster": model isteği 0, tablo hücreleri aynen, adımlar veri satırında, yuvarlamasız NBD notta; uygula → geri al birebir.
   Bilet yok (hak/bilet yokken de yerel çözüm çalışmalı: görev "yerel çözümler çalışmaya devam etmeli"). Chrome yoksa ATLANDI (geçti sayılmaz).
   Çalıştırma:  node tests/acadia-rebuild-02-chrome.js      (ekran görüntüsü: R02_EKRAN=<klasör>)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, yeniSunucu, duzenek } = (() => { try { return require('./_capraz-duzenek.js'); } catch (e) { return {}; } })();
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/acadia-rebuild-02.json'), 'utf8'));
const kaynak = fs.readFileSync(path.join(__dirname, 'sunum-sohbet-editor.js'), 'utf8');
const BAS = 'const govde = (lang) => `', i0 = kaynak.indexOf(BAS) + BAS.length, i1 = kaynak.indexOf("    await sakin(); d.querySelector('[data-newdeck]')"), PRE = kaynak.slice(i0, i1), PSON = PRE.indexOf("${lang === 'en'");
const PRELUDE = PSON < 0 ? PRE : PRE.slice(0, PSON);
const SON = '  if (me()) boot();\n\n  })();', INK = readSource('js/acadex-ink.js').replace(SON, "  window.__X = { ic: function (src) { return eval(src); } };\n" + SON);
const PM = { title: 'Rebuild 02', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 4 };
const SL = [{ k: 'cover', t: 'Rebuild 02', b: [] }, { k: 'list', t: 'Yer tutucu 1', b: ['a', 'b', 'c'] }, { k: 'list', t: 'Yer tutucu 2', b: ['a', 'b', 'c'] }, { k: 'end', t: 'Teşekkürler', b: [] }];
const govde = (op) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X = window.__X; X.ic('(function (a) { deck.slides.splice(1, 2, a[0], a[1]); renderAll(); })')(${JSON.stringify([F.k6.asetat, F.k4.asetat])}); await bekle(1500);
  /* AC-3: bu deste hak defteri olmayan (eski) sunumdur: sunucu kayit_yok der → pencere yerel yolları söyler (bilet yokken K6/K4 yerelde çözülür) */ X.ic('ekGecD(deck).yok = 1; 1');
  var ozet = function (i) { return X.ic('JSON.stringify(deck.slides[' + i + '])'); }, ua = function () { return window.__inv.filter(function (x) { return /asetat_uret|toplu_onar|sohbet/.test(x); }).length; };
  var isle = async function (i, istek) { var o = { i: i }; d.querySelector('[data-thumbs] [data-go="' + i + '"]').click(); await bekle(600);
    o.once = ozet(i); o.puntoOnce = X.ic('imYoPunto(deck.slides[' + i + '].els)'); o.iddiaOnce = X.ic('deck.slides[' + i + '].els.reduce(function (n, e) { return n + (e && e.iddia ? e.iddia.length : 0); }, 0)'); o.undo0 = X.ic('undoS.length');
    d.querySelector('[data-yo-ac]').click(); await bekle(500); var g = d.querySelector('[data-yo]'); o.form = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 600);
    o.yerelVar = g.querySelector('[data-yo-yerelvar]') ? g.querySelector('[data-yo-yerelvar]').getAttribute('data-yo-yerelvar') : null;
    var ta = g.querySelector('[data-yo-ist]'); if (!ta) return Object.assign(o, { hata: 'istek alanı yok' }); ta.value = istek; ta.dispatchEvent(new Event('input', { bubbles: true }));
    var git = g.querySelector('[data-yo-git]'); if (!git || git.disabled) return Object.assign(o, { hata: 'düğme kapalı' }); git.click();
    for (var k = 0; k < 100; k++) { await bekle(200); if (X.ic('YO && YO.durum') !== 'bekle') break; }
    g = d.querySelector('[data-yo]'); o.durum = X.ic('YO && YO.durum'); o.dlg = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 1500); o.deg = [].map.call(g.querySelectorAll('[data-yo-deg] li'), function (li) { return li.getAttribute('data-yo-d'); });
    o.punto = g.querySelector('[data-yo-punto]') ? g.querySelector('[data-yo-punto]').getAttribute('data-yo-punto') : null; o.yerel = g.querySelector('[data-yo-yerel]') ? 1 : 0; o.tasma = !!g.querySelector('[data-yo-tasma]'); o.istekModel = ua();
    o.degismedi = ozet(i) === o.once;
    ${op.ekran ? "return o;" : ""}
    var u = g.querySelector('[data-yo-uygula]'); if (!u) return Object.assign(o, { hata: 'uygula yok' }); u.click(); await bekle(900);
    o.sonuc = X.ic('YO && YO.durum'); g = d.querySelector('[data-yo]'); o.sonucDlg = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 600); o.sonucDuzen = !!g.querySelector('[data-yo-sonuc-duzen]');
    o.sonra = ozet(i); o.puntoSonra = X.ic('imYoPunto(deck.slides[' + i + '].els)'); o.iddiaSonra = X.ic('deck.slides[' + i + '].els.reduce(function (n, e) { return n + (e && e.iddia ? e.iddia.length : 0); }, 0)'); o.tasmaSonra = X.ic('imTasar(deck.slides[' + i + '])');
    o.ekUygulanan = X.ic('deck.yol && deck.yol.ekUygulanan || 0'); o.undo1 = X.ic('undoS.length');
    var gb = g.querySelector('[data-yo-geri]'); if (gb) { gb.click(); await bekle(800); } o.geri = ozet(i); o.istekModel2 = ua();
    var kp = g.querySelector('[data-yo-x]'); if (kp) kp.click(); await bekle(300); return o; };
  R.k6 = await isle(1, 'Şemayı daha okunabilir hale getir');
  ${op.ekran ? "" : "R.k4 = await isle(2, 'Hesap adımlarını daha anlaşılır göster');"}
  R.hataK = window.__hata;`;
const kos = (W, sayfa, dosya, port, op, png) => new Promise((res, rej) => { fs.writeFileSync(path.join(W, dosya), sayfa('ok', port, 0, govde(op)));
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=120000'];
  if (png) arg.push('--screenshot=' + png); else arg.push('--dump-dom'); arg.push(pathToFileURL(path.join(W, dosya)).href);
  execFile(CHROME, arg, { maxBuffer: 64 << 20, timeout: 240000 }, (e, out) => { if (e) return rej(e); if (png) return res(null);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const sozler = (S) => { const o = {}; (S.els || []).forEach((e) => { if (e && !e.muted && e.text && /^(t|ul|h)$/.test(e.type) && !(e.type === 'h' && /^\s*\d{1,3}[.)]?\s*$/.test(e.text))) String(e.text).toLocaleLowerCase('tr').split(/[^0-9a-zçğıöşüâîû%]+/i).forEach((w) => { if (w.length > 1) o[w] = (o[w] || 0) + 1; }); }); return o; };
const atif = (S) => JSON.stringify(S).match(/\[\d+(?:\s*[,–-]\s*\d+)*\]/g) || [];
test('C1 gerçek Chrome: K6 okunurluk isteği yerleşimle çözülür (model 0, hak 0, metin/sıra/atıf/iddia aynı, punto ≥ +2, taşma yok); K4 hesap isteği tablo motoruyla (model 0, tablo aynen, NBD notta); ikisinde geri al birebir', async () => {
  if (!CHROME) { console.log('    · ATLANDI (Chrome yok; CHROME_BIN ile yol verin) — GEÇTİ sayılmadı'); return; }
  const { W, sayfa, temizle } = duzenek({ ink: INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'r02-c1.html', H.srv.address().port, {}, null); if (process.env.R02_DBG) console.log('DBG ' + JSON.stringify(R).slice(0, 6000));
    assert.equal(R.hata, undefined, 'sayfa betiği hatasız: ' + R.hata);
    const k6 = R.k6; assert.equal(k6.hata, undefined, JSON.stringify(k6).slice(0, 800)); assert.equal(k6.yerelVar, 'duzen', 'bilet yokken pencere yerel düzeni sunar: ' + k6.form);
    assert.equal(k6.durum, 'pv', k6.dlg); assert.deepEqual(k6.deg, ['duzen']); assert.equal(k6.istekModel, 0, 'model isteği yok'); assert.equal(k6.tasma, false); assert.ok(k6.degismedi, 'önizleme asetatı değiştirmez');
    const O6 = JSON.parse(k6.once), S6 = JSON.parse(k6.sonra);
    assert.equal(S6.v, 2, 'numaralı satırlar'); assert.ok(k6.puntoSonra >= k6.puntoOnce + 2, 'punto ' + k6.puntoOnce + ' → ' + k6.puntoSonra); assert.equal(k6.tasmaSonra, false);
    const a = sozler(O6), b = sozler(S6); for (const w of Object.keys(a)) assert.ok((b[w] || 0) >= a[w], 'sözcük kayboldu: ' + w);
    assert.deepEqual(atif(S6.els.filter((e) => e.text)).sort(), atif(O6.els.filter((e) => e.text)).sort(), 'atıflar aynı'); assert.equal(k6.iddiaSonra, k6.iddiaOnce, 'iddia kayıtları taşındı');
    assert.ok(k6.sonucDuzen, 'sonuç iletisi: ' + k6.sonucDlg); assert.equal(k6.ekUygulanan, 0, 'yerel iş ek yapay zekâ sayacına girmez'); assert.equal(k6.undo1, k6.undo0 + 1, 'tek geri al adımı');
    assert.equal(k6.geri, k6.once, 'geri al birebir');
    const k4 = R.k4; assert.equal(k4.hata, undefined, JSON.stringify(k4).slice(0, 800)); assert.equal(k4.yerelVar, 'hesap'); assert.equal(k4.durum, 'pv', k4.dlg); assert.equal(k4.yerel, 1); assert.equal(k4.istekModel, 0);
    const O4 = JSON.parse(k4.once), S4 = JSON.parse(k4.sonra), tb = (S) => JSON.stringify(S.els.filter((e) => e.type === 'table').map((e) => e.table));
    assert.equal(tb(S4), tb(O4), 'tablo hücreleri aynen'); const ul = S4.els.filter((e) => e.type === 'ul').map((e) => e.text).join('\n');
    assert.match(ul, /Yıl 1-4: Bugünkü Değer = Net Nakit × İskonto Faktörü/); assert.match(ul, /NBD = (?:\(.*\) − 500\.000 = )?507\.168 − 500\.000 = 7\.168 TL/); assert.ok(!/(^|[^\d.])000 TL/.test(ul), 'binlik bozulması yok');
    assert.ok(ul.includes(O4.els.filter((e) => e.type === 'ul')[0].text.split('\n')[0]), 'girdi satırı aynen'); assert.match(S4.notes, /507\.178,47 TL/); assert.equal(k4.tasmaSonra, false);
    assert.equal(k4.geri, k4.once, 'geri al birebir'); assert.equal(k4.istekModel2, 0);
    assert.deepEqual(R.hataK, [], 'konsol hatası yok');
  } finally { H.srv.close(); temizle(); } });
test('C2 ekran görüntüsü (R02_EKRAN=<klasör>): K6 yerleşim önerisi açıkken', async () => {
  const klasor = process.env.R02_EKRAN; if (!CHROME || !klasor) { console.log('    · ATLANDI (R02_EKRAN yok)'); return; }
  const { W, sayfa, temizle } = duzenek({ ink: INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { fs.mkdirSync(klasor, { recursive: true }); await kos(W, sayfa, 'r02-c2.html', H.srv.address().port, { ekran: 1 }, path.join(klasor, 'k6-yerlesim-onizleme.png')); assert.ok(fs.existsSync(path.join(klasor, 'k6-yerlesim-onizleme.png'))); } finally { H.srv.close(); temizle(); } });
summary();
