/* ==========================================================================
   ACADEX — AC-1 KART V2 · gerçek Chrome önizleme dili (tests/acadia-ac1-v2-chrome.js)  ·  19.12.2026
   Kart önizlemesinin GERÇEK DOM çizimi (imYoSecKur/imYoDegisim/imYoKartNot): temiz kart işaretli, şüpheli ('incele' / 'denetlenmedi' / 'dilbilgisi' / 'geri') kart İŞARETSİZ ve nedeni öğrenciye söylenir,
   'geri_temiz' işaretli + geri konan ayrıntı bildirilir, uzun kart (>640) gerçek nedeni söyler, 'değişiklik az' satırı; EN dilinde aynı. Ağ ve model isteği 0 (çizim yerel).
   Çalıştırma:  node tests/acadia-ac1-chrome.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, yeniSunucu, duzenek } = (() => { try { return require('./_capraz-duzenek.js'); } catch (e) { return {}; } })();
const MERMAID = [process.env.MERMAID_JS, path.join(__dirname, '../node_modules/mermaid/dist/mermaid.min.js'), path.join(os.homedir(), 'Documents/acadex-bplus-96/ac1/sonda/mermaid.min.js'), '/private/tmp/acadex-acceptance.FrNUVM/mermaid.min.js'].filter(Boolean).find((p) => { try { return fs.statSync(p).size > 1e6; } catch (e) { return false; } });
const kaynak = fs.readFileSync(path.join(__dirname, 'sunum-sohbet-editor.js'), 'utf8');
const BAS = 'const govde = (lang) => `', i0 = kaynak.indexOf(BAS) + BAS.length, i1 = kaynak.indexOf("    await sakin(); d.querySelector('[data-newdeck]')"), PRE = kaynak.slice(i0, i1), PSON = PRE.indexOf("${lang === 'en'");
const PRELUDE = PSON < 0 ? PRE : PRE.slice(0, PSON);
const SON = '  if (me()) boot();\n\n  })();', INK = readSource('js/acadex-ink.js').replace(SON, "  window.__X = { ic: function (src) { return eval(src); } };\n" + SON);
const PM = { title: 'AC1', sub: 't', lang: 'en', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 4 };
const SL = [{ k: 'cover', t: 'AC1', b: [] }, { k: 'list', t: 'Diagram 1', b: ['a', 'b', 'c'] }, { k: 'list', t: 'Diagram 2', b: ['a', 'b', 'c'] }, { k: 'end', t: 'Thanks', b: [] }];

const govde = () => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(1500);
  var X = window.__X, ag0 = window.__ag.length, inv0 = window.__inv.length;
  var yap = function (dil) { try { localStorage.setItem('acadexUILang', dil); } catch (e) {} var h = { eskiY: [{ i: 0, metin: 'Eski bir.' }, { i: 1, metin: 'Eski iki.' }, { i: 2, metin: 'Eski uc.' }, { i: 3, metin: 'Eski dort.' }, { i: 4, metin: 'Eski bes.' }, { i: 5, metin: 'Eski alti.' }],
      yuva: [{ i: 0, metin: 'Yeni temiz.' }, { i: 1, metin: 'Yeni geri.', ad: 'geri_temiz', ky: ['only when'] }, { i: 2, metin: 'Yeni incele.', agir: 1, ad: 'denetlenmedi', ky: ['may'] }, { i: 3, metin: 'Yeni dil.', agir: 1, ad: 'dilbilgisi' }, { i: 4, metin: 'Yeni geri-isaretsiz.', agir: 1, ad: 'geri', ky: ['except'] }],
      kartlar: [{ i: 0, durum: 'koru' }, { i: 1, durum: 'koru' }, { i: 2, durum: 'koru' }, { i: 3, durum: 'koru' }, { i: 4, durum: 'koru' }, { i: 5, durum: 'zaten', neden: 'degisiklik_az' }], uzunKilit: 2 };
    var sec = X.ic('imYoSecKur')(h), html = X.ic('imYoDegisim')({ h: h, sec: sec, notEski: '' }), b = d.createElement('div'); b.innerHTML = '<ul>' + html + '</ul>';
    var secKut = [].map.call(b.querySelectorAll('[data-yo-sec]'), function (c) { return [+c.getAttribute('data-yo-sec'), c.hasAttribute('checked')]; });
    return { sec: sec, kutu: secKut, ad: [].map.call(b.querySelectorAll('[data-yo-ad]'), function (e) { return e.getAttribute('data-yo-ad'); }), agirSay: b.querySelectorAll('[data-yo-agir]').length, uzun: (b.querySelector('[data-yo-d="uzun"]') || {}).textContent || '', zaten: (b.querySelector('[data-yo-d="zaten"]') || {}).textContent || '', metin: b.textContent.replace(/\\s+/g, ' ') }; };
  R.tr = yap('tr'); R.en = yap('en');
  R.agFark = window.__ag.length - ag0; R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;`;
const kos = (W, sayfa, dosya, port) => new Promise((res, rej) => { fs.writeFileSync(path.join(W, dosya), sayfa('ok', port, 0, govde()));
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=120000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href];
  execFile(CHROME, arg, { maxBuffer: 64 << 20, timeout: 200000 }, (e, out) => { if (e) return rej(e);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
test('V2-C1 gerçek DOM: yalnız temiz ve geri_temiz kart işaretli; denetlenmedi / dilbilgisi / geri kartı işaretsiz ve nedeni söylenir; uzun kart (640) gerçek nedeni ve "değişiklik az" satırı görünür; TR ve EN; ağ/model 0', async () => {
  if (!CHROME) { console.log('    · ATLANDI (Chrome yok) — GEÇTİ sayılmadı'); return; }
  const { W, sayfa, temizle } = duzenek({ ink: INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'ac1v2-c1.html', H.srv.address().port); if (process.env.AC1_DBG) console.log('DBG ' + JSON.stringify([R.tr, R.en], null, 1).slice(0, 5000));
    assert.equal(R.hata, undefined, 'sayfa betiği hatasız: ' + R.hata); assert.equal(R.agFark, 0, 'ağ isteği yok'); assert.deepEqual(R.inv, [], 'model/RPC isteği yok');
    for (const D of [R.tr, R.en]) {
      assert.deepEqual(D.kutu.map((k) => k[1]), [true, true, false, false, false], 'işaret: temiz + geri_temiz işaretli; denetlenmedi/dilbilgisi/geri işaretsiz: ' + JSON.stringify(D.kutu));
      assert.deepEqual(D.ad, ['geri_temiz', 'denetlenmedi', 'dilbilgisi', 'geri'], 'kart başına durum etiketi'); assert.equal(D.agirSay, 3, 'üç işaretsiz kartın ikazı görünür');
      assert.match(D.uzun, /640/, 'uzun kart nedeni sayıyla söylenir: ' + D.uzun); assert.ok(D.zaten.length > 20, '"değişiklik az" satırı görünür: ' + D.zaten); }
    assert.match(R.tr.metin, /Anlamın aynı kaldığı kontrol edilemedi/); assert.match(R.en.metin, /could not check that the meaning is unchanged/i); assert.ok(!/Anlamın aynı kaldığı kontrol edilemedi/.test(R.en.metin), 'EN çizimde Türkçe ikaz yok');
    assert.deepEqual(R.hataK, [], 'konsol hatası yok');
  } finally { H.srv.close(); temizle(); } });
summary();
