/* ==========================================================================
   tests/_ac4a-surucu.js — AC-4A gerçek Chrome sürücüsü: kayıtlı desteyi gerçek istemciye koyar, "Acadia ile yeniden oluştur" düğmesiyle isteği yazar, önizlemeyi,
   uygulamayı, geri alı/yinelemeyi ve kaydet/yeniden açı ölçer. Model çağrısı gerekmeyen (yerel) yollar için: tüm ağ çağrıları sayılır (window.__inv).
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
const SON = '  if (me()) boot();\n\n  })();', INK = readSource('js/acadex-ink.js').replace(SON, "  window.__X = { ic: function (src) { return eval(src); } };\n" + SON);
const PM = { title: 'AC4A', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 4 };
const SL = [{ k: 'cover', t: 'AC4A', b: [] }, { k: 'list', t: 'Yer tutucu', b: ['a', 'b', 'c'] }, { k: 'end', t: 'Teşekkürler', b: [] }];
const PPTX_EV = ` try { var P0 = window.PptxGenJS; window.__pptx = []; if (P0) P0.prototype.writeFile = function (q) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: q && q.fileName, b64: b }); return q && q.fileName; }); }; await X.ic('exportPptx')(null); if (!window.__pptx.length) await X.ic('exportPptx')(null); o.pptx = window.__pptx.length ? window.__pptx[window.__pptx.length - 1].b64 : null; o.pptxN = window.__pptx.length; } catch (ep) { o.pptxHata = String(ep && ep.message || ep); }`;      /* eval kipinde de PPTX alınabilsin (AC-4B kapanış: eksen testleri) */
/* op: { deste, slayt, istek, ekran } → tek sayfada tek işlem */
const govde = (op) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X = window.__X, DS = ${JSON.stringify(JSON.stringify(op.deste))}; X.ic('(function (s) { var j = JSON.parse(s); deck.slides = j.slides; deck.lang = j.lang || deck.lang; if (j.kaynaklar) deck.kaynaklar = j.kaynaklar; if (j.butunluk) deck.butunluk = j.butunluk; deck.yol = j.yol || deck.yol; deck.title = j.title || deck.title; deck.cur = ' + ${op.slayt} + '; renderAll(); })')(DS); await bekle(1500);
  X.ic('ekGecD(deck).yok = 1; 1');
  var I = ${op.slayt}, ozet = function () { return X.ic('JSON.stringify(deck.slides[' + I + '])'); }, tum = function () { return X.ic('JSON.stringify(deck.slides)'); }, ua = function () { return window.__inv.filter(function (x) { return /asetat_uret|toplu_onar|sohbet_duzenle|kanit_ara|icerik_onar|iddia_dogrula/.test(x); }).length; };
  var ol = function () { var el = X.ic('deck.slides[' + I + '].els.filter(function (e) { return e && e.type === "table"; })[0]'); return el; };
  d.querySelector('[data-thumbs] [data-go="' + I + '"]').click(); await bekle(600);
  var o = {}; o.once = ozet(); o.tumOnce = tum(); o.undo0 = X.ic('undoS.length'); var olc = function () { return X.ic('(function () { var e = ac4TabloEl(deck.slides[' + I + ']); return e ? JSON.stringify(ac4Olc(e, deck.slides[' + I + '])) : null; })()'); }; o.olc0 = (function () { try { return olc(); } catch (e) { return null; } })();
  ${op.eval ? `var ev = ${JSON.stringify(op.eval)}, evS = []; for (var q = 0; q < ev.length; q++) { try { if (ev[q] === '@bekle') { await bekle(3000); evS.push(null); continue; } evS.push(X.ic(ev[q])); } catch (ee) { evS.push('HATA ' + (ee && ee.message)); } } o.ev = evS;${op.pptx ? PPTX_EV : ''}` : ''}
  if (!o.ev) {
  d.querySelector('[data-yo-ac]').click(); await bekle(500); var g = d.querySelector('[data-yo]'); o.form = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 500);
  var ta = g.querySelector('[data-yo-ist]'); if (!ta) { o.hata = 'istek alanı yok'; R.o = o; } else {
    ta.value = ${JSON.stringify(op.istek)}; ta.dispatchEvent(new Event('input', { bubbles: true })); var git = g.querySelector('[data-yo-git]'); if (!git || git.disabled) { o.hata = 'düğme kapalı'; } else { await bekle(3500); o.inv0 = ua(); git.click();      /* yükleme sonrası arka plan kanıt kontrolleri (iddia_dogrula) önce oturur; işleme atfedilen çağrı = fark */
    for (var k = 0; k < 100; k++) { await bekle(200); if (X.ic('YO && YO.durum') !== 'bekle') break; }
    g = d.querySelector('[data-yo]'); o.durum = X.ic('YO && YO.durum'); o.red = X.ic('(YO && YO.o && YO.o.red) || (YO && YO.red) || ""'); o.dlg = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 1400); o.deg = [].map.call(g.querySelectorAll('[data-yo-deg] li'), function (li) { return li.getAttribute('data-yo-d') + ':' + (li.textContent || '').slice(0, 160); });
    o.redKod = g.querySelector('[data-yo-red]') ? g.querySelector('[data-yo-red]').getAttribute('data-yo-red') : null; o.pvHtml = !!g.querySelector('.sx-slide, [data-yo-pv], .sx-tb'); o.pvTablo = g.querySelectorAll('.sx-tb').length; o.istekModel = ua() - o.inv0; o.degismedi = ozet() === o.once; o.undoOnizleme = X.ic('undoS.length');
    ${op.ekran ? '' : `var u = g.querySelector('[data-yo-uygula]'); if (u && !u.disabled) { o.oncesiUygula = ozet(); u.click();      /* geri al tabanı: uygulamadan hemen önceki durum (açılış/gezinme ev işleri bunun öncesinde) */ await bekle(900); o.sonuc = X.ic('YO && YO.durum'); o.sonra = ozet(); o.tumSonra = tum(); o.undo1 = X.ic('undoS.length'); o.istekModel2 = ua() - o.inv0; o.tasmaSonra = X.ic('imTasar(deck.slides[' + I + '])');
      o.olc1 = olc(); o.tabloSonra = X.ic('JSON.stringify((deck.slides[' + I + '].els.filter(function (e) { return e && e.type === "table"; })[0] || {}).table || null)'); o.html = X.ic('slideHTML(deck.slides[' + I + '])');
      ${op.pptx ? `try { var P0 = window.PptxGenJS; window.__pptx = []; if (P0) P0.prototype.writeFile = function (q) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: q && q.fileName, b64: b }); return q && q.fileName; }); }; await X.ic('exportPptx')(null); if (!window.__pptx.length) await X.ic('exportPptx')(null); o.pptx = window.__pptx.length ? window.__pptx[window.__pptx.length - 1].b64 : null; o.pptxN = window.__pptx.length; } catch (ep) { o.pptxHata = String(ep && ep.message || ep); }` : ''}
      o.kayit = X.ic('JSON.stringify(JSON.parse(JSON.stringify(deck.slides[' + I + '])))'); var jd = X.ic('JSON.stringify(deck)'), h0 = X.ic('slideHTML(deck.slides[' + I + '])'); X.ic('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(500); o.gidisDonus = X.ic('slideHTML(deck.slides[' + I + '])') === h0 && ozet() === o.sonra;      /* kaydet → yeniden aç: serileştirme gidiş-dönüşü */ g = d.querySelector('[data-yo]'); var gb = g.querySelector('[data-yo-geri]'); if (gb) { gb.click(); await bekle(800); o.geri = ozet(); } X.ic('redo && redo(); 1'); await bekle(500); o.yinele = ozet(); o.undo2 = X.ic('undoS.length'); } else { o.uygulaYok = true; }`}
  } } }
  R.o = o; o.sonInv = window.__inv.slice(); R.hataK = window.__hata;`;
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const kos = (W, sayfa, dosya, port, op, png) => new Promise((res, rej) => { let h0 = sayfa('ok', port, 0, govde(op)); if (BUNDLE && op.pptx) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); fs.writeFileSync(path.join(W, dosya), h0);
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=120000'];
  if (png) arg.push('--screenshot=' + png); else arg.push('--dump-dom'); arg.push(pathToFileURL(path.join(W, dosya)).href);
  execFile(CHROME, arg, { maxBuffer: 64 << 20, timeout: 240000 }, (e, out) => { if (e) return rej(e); if (png) return res(null);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const calistir = async (op, ad, png) => { const { W, sayfa, temizle } = duzenek({ ink: op.ink || INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'ac4a-' + ad + '.html', H.srv.address().port, op, png); return R; } finally { H.srv.close(); temizle(); } };
const zlib = require('node:zlib'), os = require('node:os');
const unzip = (buf) => { const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('ZIP sonu yok'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs); out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl; } return out; };
/* PPTX: i. asetatın tablosu → { cols:[EMU], hucre:[metin], sagHiza:bool, kalin1:bool } */
const pptxTablo = (b64, i) => { const z = unzip(Buffer.from(b64, 'base64')), sl = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/(\d+)/)[1] - +b.match(/(\d+)/)[1]); const x = z[sl[i]].toString('utf8');
  const un = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  return { n: sl.length, cols: [...x.matchAll(/<a:gridCol w="(\d+)"/g)].map((m) => +m[1]), hucre: [...x.matchAll(/<a:tc>([\s\S]*?)<\/a:tc>/g)].map((m) => un([...m[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((q) => q[1]).join(''))), sagHiza: /algn="r"/.test(x), tc: (x.match(/<a:tc>/g) || []).length }; };
/* PDF: aynı slaytın gerçek yazdırma HTML'i → Chrome PDF → pdftotext */
const pdfMetin = (html) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ac4a-pdf-')), h = path.join(dir, 'a.html'), pdf = path.join(dir, 'a.pdf'); try { fs.writeFileSync(h, '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://' + path.join(__dirname, '..', 'css', 'acadex-ink.css') + '"><style>@page{size:960px 540px;margin:0}html,body{margin:0}</style></head><body class="axu-print"><div id="axu-layer"><div class="axu-l"><div class="sx-print">' + html + '</div></div></div></body></html>');
  require('node:child_process').execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(dir, 'prof'), '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + h], { stdio: 'ignore', timeout: 120000 }); return require('node:child_process').execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }); } finally { fs.rmSync(dir, { recursive: true, force: true }); } };
module.exports = { CHROME, calistir, INK, BUNDLE, pptxTablo, pdfMetin, unzip };
