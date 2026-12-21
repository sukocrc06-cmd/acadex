/* ==========================================================================
   tests/_ac5-surucu.js — AC-5 gerçek Chrome sürücüsü (SOHBET): kayıtlı desteyi gerçek istemciye koyar, Acadia sohbet panelini açar ve ÖĞRENCİ GİBİ mesaj yazıp gönderir
   (`[data-sh-in]` + `[data-sh-gonder]`; operatör işlevini doğrudan çağıran işlem kabul sayılmaz). Her adımdan sonra durum anlık görüntüsü: panel durumu, son iletiler,
   kart türleri, sağlayıcıya giden istek sayısı (window.__inv), kalan hak, geri al uzunluğu, hedef asetat değişti mi. Bu sürücü SAĞLAYICI KULLANMAZ (yerel grup / taban);
   modelli gruplar `_ac5-model.js` ile gerçek sağlayıcıya bağlanır.
   adım: { m:'mesaj' } | { tikla:'[data-sh-uygula]' } | { asetat:n } | { bekle:ms } | { eval:'js' } | { yaz:'metin' } (yazar, göndermez)
   ========================================================================== */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { readSource } = require('./_ts-extract.js');
const { CHROME, yeniSunucu, duzenek } = (() => { try { return require('./_capraz-duzenek.js'); } catch (e) { return {}; } })();
const kaynak = fs.readFileSync(path.join(__dirname, 'sunum-sohbet-editor.js'), 'utf8');
const BAS = 'const govde = (lang) => `', i0 = kaynak.indexOf(BAS) + BAS.length, i1 = kaynak.indexOf("    await sakin(); d.querySelector('[data-newdeck]')"), PRE = kaynak.slice(i0, i1), PSON = PRE.indexOf("${lang === 'en'");
const PRELUDE = PSON < 0 ? PRE : PRE.slice(0, PSON);
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const INK = readSource('js/acadex-ink.js').replace(SON, KANCA + SON);
const PM = { title: 'AC5', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 4 };
const SL = [{ k: 'cover', t: 'AC5', b: [] }, { k: 'list', t: 'Yer tutucu', b: ['a', 'b', 'c'] }, { k: 'end', t: 'Teşekkürler', b: [] }];
const os = require('node:os');
const MERMAID = [process.env.MERMAID_JS, path.join(__dirname, '../node_modules/mermaid/dist/mermaid.min.js'), path.join(os.homedir(), 'Documents/acadex-bplus-96/ac1/sonda/mermaid.min.js')].filter(Boolean).find((p) => { try { return fs.statSync(p).size > 1e5; } catch (e) { return false; } }) || null;
const PPTX_EV = ` try { var P0 = window.PptxGenJS; window.__pptx = []; if (P0) P0.prototype.writeFile = function (q) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: q && q.fileName, b64: b }); return q && q.fileName; }); }; await X.ic('exportPptx')(null); if (!window.__pptx.length) await X.ic('exportPptx')(null); o.pptx = window.__pptx.length ? window.__pptx[window.__pptx.length - 1].b64 : null; o.pptxN = window.__pptx.length; } catch (ep) { o.pptxHata = String(ep && ep.message || ep); }`;

/* sayfa içi ortak parçalar (model sürücüsü de kullanır): panel yardımcıları + anlık görüntü + adım yürütücü */
const PANEL_JS = `
  var P = function () { return d.querySelector('[data-sh]'); }, st = function () { var p = P(); return p ? p.getAttribute('data-sh-st') : null; };
  var inv = function () { return window.__inv.slice(); };
  var MODELA = /asetat_uret|toplu_onar|sohbet_duzenle|kanit_ara|icerik_onar|iddia_dogrula|final_qa|plan|research|kanit/; var modelSay = function () { return window.__inv.filter(function (x) { return MODELA.test(x); }).length; };
  var hakOku = function () { try { return X.ic('imYoKalanHak(deck)'); } catch (e) { return null; } };
  var metin = function (el) { return (el && el.textContent || '').replace(/\\s+/g, ' ').trim(); };
  var snap = function (ad) { var p = P(), lg = p ? p.querySelector('[data-sh-log]') : null, L = lg ? [].slice.call(lg.children) : [];
    var son = L.slice(-3).map(function (li) { return { m: li.getAttribute('data-sh-m'), t: metin(li).slice(0, 700) }; });
    var A = function (s) { return p ? !!p.querySelector(s) : false; };
    return { ad: ad, st: st(), son: son, nLog: L.length, kart: L.map(function (li) { return li.getAttribute('data-sh-m'); }).join(','),
      plan: A('[data-sh-plan]'), onay: A('[data-sh-onay]'), uygula: A('[data-sh-uygula]'), yok: (p && p.querySelector('[data-sh-yok]') ? p.querySelector('[data-sh-yok]').getAttribute('data-sh-yok') : null),
      soru: A('[data-sh-soru]'), yerelBos: A('[data-sh-yerel-bos]'), hataKod: (p && p.querySelector('[data-sh-hata]') ? p.querySelector('[data-sh-hata]').getAttribute('data-sh-hata') : null),
      yoKart: A('[data-sh-yo]'), yoSon: (function () { var k = P().querySelectorAll('[data-sh-yo]'), z = k[k.length - 1]; return z ? { durum: z.getAttribute('data-sh-yo-durum'), tur: z.getAttribute('data-sh-yo-tur'), metin: metin(z).slice(0, 700) } : null; })(), yoUygula: A('[data-sh-yo-uygula]'), yoGeri: A('[data-sh-yo-geri]'), yoOnay: A('[data-sh-yo-onay]'), yoRed: A('[data-sh-yo-red]'),
      inv: inv(), modelN: modelSay(), hak: hakOku(), undo: X.ic('undoS.length'), cur: X.ic('deck.cur') }; };
  var yerles = async function (ms) { for (var k = 0; k < 160; k++) { await bekle(250); if (!/^(sending|thinking|applying)$/.test(st() || '')) break; } await bekle(ms || 300); };
  var adimYap = async function (a) { var r = {};
    if (a.m != null) { var ta = P().querySelector('[data-sh-in]'); ta.value = a.m; ta.dispatchEvent(new Event('input', { bubbles: true })); P().querySelector('[data-sh-gonder]').click(); await bekle(250); await yerles(a.ms); r = snap('m:' + a.m); }
    else if (a.yaz != null) { var tb = P().querySelector('[data-sh-in]'); tb.value = a.yaz; tb.dispatchEvent(new Event('input', { bubbles: true })); r = snap('yaz'); }
    else if (a.tikla) { var b = P().querySelector(a.tikla); r = { yokDugme: !b }; if (b && !b.disabled) { b.click(); await bekle(250); await yerles(a.ms); } r = Object.assign(snap('tikla:' + a.tikla), { yokDugme: !b, kapali: !!(b && b.disabled) }); }
    else if (a.asetat != null) { d.querySelector('[data-thumbs] [data-go="' + a.asetat + '"]').click(); await bekle(700); r = snap('asetat:' + a.asetat); }
    else if (a.bekle) { await bekle(a.bekle); r = snap('bekle'); }
    else if (a.eval) { try { r = { v: X.ic(a.eval), ...snap('eval') }; } catch (e) { r = { hata: String(e && e.message || e) }; } }
    else if (a.yo != null) { /* REFERANS: mevcut "Acadia ile yeniden oluştur" penceresi (operatörün kendi sonucu; sohbet DEĞİL) */
      d.querySelector('[data-yo-ac]').click(); await bekle(500); var g = d.querySelector('[data-yo]'), ta2 = g.querySelector('[data-yo-ist]'); ta2.value = a.yo; ta2.dispatchEvent(new Event('input', { bubbles: true })); await bekle(1500);
      var git = g.querySelector('[data-yo-git]'); if (git && !git.disabled) { git.click(); for (var k2 = 0; k2 < 120; k2++) { await bekle(250); if (X.ic('YO && YO.durum') !== 'bekle') break; } }
      g = d.querySelector('[data-yo]'); r = { yoDurum: X.ic('YO && YO.durum'), yoRed: X.ic('(YO && YO.yo && YO.yo.red) || ""'), yoDeg: [].map.call(g.querySelectorAll('[data-yo-deg] li'), function (li) { return metin(li).slice(0, 160); }), yoMetin: metin(g).slice(0, 900), yoHak: hakOku() };
      if (a.uygula) { var u = g.querySelector('[data-yo-uygula]'); if (u && !u.disabled) { u.click(); await bekle(900); r.yoSonuc = X.ic('YO && YO.durum'); } } var xb = g.querySelector('[data-yo-x]'); if (xb && a.kapat !== false && !a.uygula) { xb.click(); await bekle(300); } }
    else if (a.kapat) { var kb = d.querySelector('[data-sh-kapat]'); if (kb) { kb.click(); await bekle(400); } r = snap('kapat'); }
    else if (a.ac) { var ab = d.querySelector('[data-sh-ac]'); if (ab && P().hidden) { ab.click(); await bekle(400); } r = snap('ac'); }
    r.adim = a; r.slayt = X.ic('JSON.stringify(deck.slides[' + I + '])'); return r; };`;

/* op: { deste, slayt, adimlar:[...], bilet?:bool, pptx?:bool, kayit?:bool } */
const govde = (op) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  ${MERMAID ? "await new Promise(function (ok) { var sc = document.createElement('script'); sc.src = " + JSON.stringify(pathToFileURL(MERMAID).href) + "; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });" : ''}
  var X = window.__X, DS = ${JSON.stringify(JSON.stringify(op.deste))}; X.ic('(function (s) { var j = JSON.parse(s); deck.slides = j.slides; deck.lang = j.lang || deck.lang; if (j.kaynaklar) deck.kaynaklar = j.kaynaklar; if (j.butunluk) deck.butunluk = j.butunluk; deck.yol = j.yol || deck.yol; deck.title = j.title || deck.title; deck.cur = ' + ${op.slayt} + '; renderAll(); })')(DS); await bekle(1500);
  ${op.bilet ? '' : "X.ic('ekGecD(deck).yok = 1; 1');"}
  var I = ${op.slayt}; ${PANEL_JS}
  var ozet = function () { return X.ic('JSON.stringify(deck.slides[' + I + '])'); }, tum = function () { return X.ic('JSON.stringify(deck.slides)'); };
  d.querySelector('[data-thumbs] [data-go="' + I + '"]').click(); await bekle(600);
  var o = {}; R.o = o; o.once = ozet(); o.tumOnce = tum(); o.undo0 = X.ic('undoS.length'); o.hak0 = hakOku(); o.inv0 = inv();
  var ab = d.querySelector('[data-sh-ac]'); o.panelVar = !!ab; if (ab) { ab.click(); await bekle(500); }
  o.adim = []; var AD = ${JSON.stringify(op.adimlar || [])};
  for (var q = 0; q < AD.length; q++) { var r1; try { r1 = await adimYap(AD[q]); } catch (e) { r1 = { hata: String(e && e.message || e), adim: AD[q] }; } o.adim.push(r1); }
  o.sonra = ozet(); o.tumSonra = tum(); o.undo1 = X.ic('undoS.length'); o.hak1 = hakOku(); o.sonInv = inv(); o.modelN = modelSay();
  try { o.html = X.ic('slideHTML(deck.slides[' + I + '])'); } catch (e) { o.htmlHata = String(e && e.message || e); }
  ${op.geri ? `var gb = d.querySelector('[data-sh-geri], [data-sh-yo-geri]'); o.geriDugme = !!gb; if (gb) { gb.click(); await bekle(900); o.geriSonra = ozet(); o.undo2 = X.ic('undoS.length'); X.ic('redo && redo(); 1'); await bekle(500); o.yinele = ozet(); o.undo3 = X.ic('undoS.length'); }` : ''}
  ${op.kayit ? `var jd = X.ic('JSON.stringify(deck)'), h0 = o.html; X.ic('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(500); o.gidisDonus = X.ic('slideHTML(deck.slides[' + I + '])') === h0;` : ''}
  ${op.pptx ? PPTX_EV : ''}
  o.hata = window.__hata; o.sonInv2 = inv();`;

const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const kos = (W, sayfa, dosya, port, op, png) => new Promise((res, rej) => { let h0 = sayfa('ok', port, 0, govde(op)); if (BUNDLE && op.pptx) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); fs.writeFileSync(path.join(W, dosya), h0);
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=' + (op.sure || 180000)];
  if (png) arg.push('--screenshot=' + png); else arg.push('--dump-dom'); arg.push(pathToFileURL(path.join(W, dosya)).href);
  execFile(CHROME, arg, { maxBuffer: 128 << 20, timeout: 420000 }, (e, out) => { if (e) return rej(e); if (png) return res(null);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const calistir = async (op, ad, png) => { const { W, sayfa, temizle } = duzenek({ ink: op.ink || INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return await kos(W, sayfa, 'ac5-' + ad + '.html', H.srv.address().port, op, png); } finally { H.srv.close(); temizle(); } };
module.exports = { CHROME, calistir, INK, KANCA, SON, PRELUDE, PANEL_JS, PPTX_EV, BUNDLE, SL, PM, MERMAID_YOL: MERMAID };
