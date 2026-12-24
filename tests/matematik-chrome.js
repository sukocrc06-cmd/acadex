'use strict';
/* MATEMATİKSEL DOĞRULUK · GERÇEK CHROMIUM, ÇEVRİMDIŞI ÖĞRENCİ DENEYİMİ (12 zorunlu senaryo, doğru + yanlış varyantlar).
   Kullanım: node tests/matematik-chrome.js --senaryo <senaryolar.json> --cikti <klasör> [--ink <acadex-ink.js>] [--etiket once|sonra] [--sen S4,Y10]
   Gerçek acadex-ink.js (verilen sürüm) başsız Chrome'da gerçek sunum işaretlemesiyle çalışır; sunucu 127.0.0.1'de sahte, dış ağ yok (tarayıcı DNS'i yalnız yerel ada izin verir,
   sayfa fetch'leri sayılır). Her varyant: yükleme → gerçek QA (qaListe) → mtDogrula kayıtları → öğrenci yolu (yayın düğmesi → İyileştirme Merkezi → uygula; gerekirse tekrar)
   → görünür metin → geri al / yinele → kaydet + yeniden aç → yazdırma HTML'i (PDF için ayrıca Chrome) → PPTX.
   Gerçek hesap, gerçek kullanıcı destesi, sağlayıcı, üretim kaynağı YOK. Çevrimdışı gerçek ürün doğrulamasıdır, canlı üretim doğrulaması değildir. */
const fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url');
const { CHROME, PRELUDE, BUNDLE, SL, PM, SON, KANCA } = require('./_ac5-surucu.js');
const { yeniSunucu, duzenek } = require('./_capraz-duzenek.js');
const { readSource } = require('./_ts-extract.js');
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const senYol = a('--senaryo'), cikti = a('--cikti'), inkYol = a('--ink', ''), etiket = a('--etiket', 'sonra'), hedef = a('--sen', '').split(',').filter(Boolean);
if (!senYol || !cikti) { console.error('kullanım: --senaryo <json> --cikti <klasör> [--ink <yol>] [--etiket once|sonra] [--sen S4,Y10]'); process.exit(2); }
fs.mkdirSync(cikti, { recursive: true });
const ink = (inkYol ? fs.readFileSync(inkYol, 'utf8').replace(/\r\n/g, '\n') : readSource('js/acadex-ink.js')).replace(SON, KANCA + SON);
if (ink.indexOf('window.__X') < 0) { console.error('ink kancası yok'); process.exit(2); }
const SEN = JSON.parse(fs.readFileSync(senYol, 'utf8')).filter((s) => !hedef.length || hedef.indexOf(s.id) >= 0);

/* senaryo geometrisi: elde yazılan desteler gerçek istemcinin beklediği x/y/w/h ile gelir */
const GEO = { h: [70, 36, 820, 72], ul: [90, 130, 780, 130], t: [90, 130, 780, 130], table: [90, 270, 780, 250] };
const hazirla = (s, v) => ({ lang: s.lang, title: s.ad + ' / ' + v.ad, not: s.not || null, slides: v.slides.map((sl, si) => ({ id: 'sl' + si, lay: 'list', els: sl.els.map((e, i) => { const g = GEO[e.type] || GEO.t; const y = e.type === 'table' && v.slides[0].els.length === 2 ? 160 : g[1]; return Object.assign({ id: 'e' + i, x: g[0], y, w: g[2], h: g[3] }, e); }) })) });

const govde = (V, pptx) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X = window.__X, ev = function (s) { try { return X.ic(s); } catch (e) { return 'HATA:' + String(e && e.message || e); } };
  var o = { etiket: ${JSON.stringify(etiket)}, v: [] }; R.o = o;
  var KOD = /CALCULATION|NUMERIC|REQUIRED_DATA|CLAIM_SCOPE|DATA_TABLE|SERIES_VALUE/;
  var qaOku = function () { var r = ev('JSON.stringify(qaListe(deck).bulgu.filter(function (z) { return ${'/CALCULATION|NUMERIC|REQUIRED_DATA|CLAIM_SCOPE|DATA_TABLE|SERIES_VALUE/'}.test(z.code); }).map(function (z) { return { code: z.code, slide: z.slide, sev: z.severity, why: String(z.why || "").slice(0, 220), fix: !!z.fix }; }))'); try { return JSON.parse(r); } catch (e) { return r; } };
  var metin = function () { return ev('JSON.stringify(deck.slides.map(function (s) { return s.els.map(function (e) { return e.type === "table" ? JSON.stringify(e.table) : (e.text || ""); }).join("\\u0001"); }))'); };
  var pptxAl = async function () { try { var P0 = window.PptxGenJS; window.__pptx = window.__pptx || []; if (P0 && !window.__kanca) { P0.prototype.writeFile = function (q) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: q && q.fileName, b64: b }); return q && q.fileName; }); }; window.__kanca = 1; } var n0 = window.__pptx.length; await X.ic('exportPptx')(null); if (window.__pptx.length === n0) await X.ic('exportPptx')(null); return window.__pptx.length > n0 ? window.__pptx[window.__pptx.length - 1].b64 : null; } catch (e) { return 'HATA:' + String(e && e.message || e); } };
  var panel = function () { var im = d.querySelector('[data-im]'); return im; };
  var duzelt = async function (r) {      /* öğrenci yolu: yayın düğmesi → İyileştirme Merkezi → ilk önerilen düzeltme → uygula */
    var adim = { ac: false, tek: false, onizleme: null, uygula: false, sonuc: null, hata: null };
    try { var yb = d.querySelector('[data-yayin]'); if (!yb) { adim.hata = 'yayın düğmesi yok'; return adim; } yb.click(); await bekle(900); await sakin(); var im = panel(); adim.ac = !!im; if (!im) { adim.hata = 'panel yok'; return adim; }
      var tek = [].slice.call(im.querySelectorAll('[data-im-tek]')).filter(function (b) { return /CALC|calc|hesap|sayi|numeric/i.test(b.getAttribute('data-im-tek') || '') || /hesap|calculation|sayı|numeric/i.test(b.textContent || ''); })[0] || im.querySelector('[data-im-tek]') || im.querySelector('[data-im-hepsi]');
      adim.tekEtiket = tek ? (tek.getAttribute('data-im-tek') || 'hepsi') : null; if (!tek) { adim.hata = 'düğme yok'; adim.panelMetin = (im.innerText || '').slice(0, 600); return adim; }
      tek.click(); for (var k = 0; k < 60; k++) { await bekle(250); var u = (panel() || d).querySelector('[data-im-uygula]'); if (u && !u.disabled) break; } adim.tek = true;
      var pv = panel() || d; adim.onayKutu = [].slice.call(pv.querySelectorAll('[data-im-secim]')).length; [].slice.call(pv.querySelectorAll('[data-im-secim]')).forEach(function (b) { if (b.getAttribute('aria-pressed') !== 'true') b.click(); }); await bekle(500); pv = panel() || d; var u2 = pv.querySelector('[data-im-uygula]'); adim.onizleme = (pv.innerText || '').replace(/\\s+/g, ' ').slice(0, 900); adim.uygulaVar = !!u2 && !u2.disabled;
      if (u2 && !u2.disabled) { u2.click(); await bekle(1200); await sakin(); adim.uygula = true; for (var k2 = 0; k2 < 40; k2++) { await bekle(250); if ((panel() || d).querySelector('[data-im-sonuc]')) break; } adim.sonuc = ((panel() || d).querySelector('[data-im-sonuc]') || { innerText: '' }).innerText.replace(/\\s+/g, ' ').slice(0, 500); }
      var kp = d.querySelector('dialog[open] [data-pq-x], dialog[open] .sx-x, dialog[open] [data-x]'); if (kp) { kp.click(); await bekle(300); } else { try { var dd = d.querySelector('dialog[open]'); if (dd) dd.close(); } catch (e2) { } }
    } catch (e) { adim.hata = String(e && e.message || e); } return adim; };
  var V = ${JSON.stringify(V)};
  for (var vi = 0; vi < V.length; vi++) { var vz = V[vi], r = { id: vz.sid, v: vz.ad, dogru: vz.dogru, beklenen: vz.beklenen || null, desteklenmez: !!vz.desteklenmez }; o.v.push(r);
    ev('(function (s) { var j = JSON.parse(s); deck.slides = j.slides; deck.lang = j.lang; deck.title = j.title; deck.cur = 0; deck.butunluk = j.not ? bvKur(j.not) : null; renderAll(); })')(JSON.stringify(vz.deste)); await bekle(1200); await sakin();
    r.metin0 = metin(); r.qa0 = qaOku(); r.kayit0 = ev('typeof mtDogrula === "function" ? JSON.stringify(mtDogrula(deck)) : "yok"'); r.undo0 = ev('undoS.length'); r.ag0 = (window.__ag || []).length;
    r.adimlar = []; var qa = r.qa0; for (var t = 0; t < 3; t++) { if (!(Array.isArray(qa) && qa.some(function (z) { return z.code === 'CALCULATION_MISMATCH'; }))) break; var ad = await duzelt(r); r.adimlar.push(ad); if (!ad.uygula) break; qa = qaOku(); r.qaAra = r.qaAra || []; r.qaAra.push(qa); }
    r.metin1 = metin(); r.qa1 = qaOku(); r.kayit1 = ev('typeof mtDogrula === "function" ? JSON.stringify(mtDogrula(deck)) : "yok"'); r.undo1 = ev('undoS.length'); r.html1 = ev('slideHTML(deck.slides[0])');
    if (r.adimlar.some(function (x) { return x.uygula; })) { var u0 = ev('undoS.length'); for (var g = 0; g < r.adimlar.filter(function (x) { return x.uygula; }).length; g++) { ev('undo(); 1'); await bekle(500); } r.metinGeri = metin(); for (var g2 = 0; g2 < r.adimlar.filter(function (x) { return x.uygula; }).length; g2++) { ev('redo(); 1'); await bekle(500); } r.metinYinele = metin(); }
    var jd = ev('JSON.stringify(deck)'); ev('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(500); r.metinKayit = metin(); r.qaKayit = qaOku();
    if (${pptx ? 'true' : 'false'} && (vz.pptx !== false)) r.pptx = await pptxAl();
  }
  o.hata = window.__hata; o.ag = (window.__ag || []).slice(0, 12); o.agN = (window.__ag || []).length;`;
const kos = (W, sayfa, dosya, port, V, pptx) => new Promise((res, rej) => {
  let h0 = sayfa('ok', port, 0, govde(V, pptx)); if (BUNDLE && pptx) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); fs.writeFileSync(path.join(W, dosya), h0);
  const kosul = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--virtual-time-budget=400000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href];
  execFile(CHROME, kosul, { maxBuffer: 512 << 20, timeout: 560000 }, (e, out) => { if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const calis = async (V, ad, pptx) => { const { W, sayfa, temizle } = duzenek({ ink }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return await kos(W, sayfa, 'ma-' + ad + '.html', H.srv.address().port, V, pptx); } finally { H.srv.close(); temizle(); } };
(async () => {
  for (const s of SEN) {
    const V = s.varyantlar.map((v) => ({ sid: s.id, ad: v.ad, dogru: v.dogru, beklenen: v.beklenen || null, desteklenmez: !!v.desteklenmez, deste: hazirla(s, v) }));
    try { const R0 = await calis(V, s.id, !!BUNDLE), R = R0.o || R0; fs.writeFileSync(path.join(cikti, etiket + '-' + s.id + '.json'), JSON.stringify(R0, null, 1)); console.log(etiket, s.id, 'ok', (R.v || []).map((x) => x.v + ':' + (Array.isArray(x.qa0) ? x.qa0.length : '?') + '→' + (Array.isArray(x.qa1) ? x.qa1.length : '?')).join(' '), 'ağ:' + R.agN); }
    catch (e) { console.log(etiket, s.id, 'HATA', String(e.message).slice(0, 200)); }
  }
})();
