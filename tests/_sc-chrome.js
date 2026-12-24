'use strict';
/* SECTION COVERAGE · GERÇEK CHROMIUM SÜRÜCÜSÜ (çevrimdışı). Gerçek acadex-ink.js başsız Chrome'da gerçek işaretlemeyle çalışır; sunucu 127.0.0.1'de sahte, dış ağ yok.
   Kullanım: node tests/_sc-chrome.js --senaryo <json> --cikti <klasör> [--ink <acadex-ink.js>] [--etiket once|sonra] [--sen A,B]
   Senaryo: [{ id, deste: <tam deste JSON'u (slides, lang, title, yol, butunluk, kaynaklar …)>, adimlar?: [{ ad, js }] }]
   Her senaryo: deste yüklenir → qaListe(deck) (kod/önem/asetat/eksikAd/why) + yayinKarar + görünür metin; adımlar sırayla koşar (örn. asetat sil → undo → yinele → kaydet/yeniden aç) ve her adımdan sonra QA yeniden okunur.
   Sağlayıcı, gerçek hesap, üretim kaynağı YOK; çevrimdışı gerçek ürün doğrulamasıdır, canlı üretim doğrulaması değildir. */
const fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url');
const { CHROME, PRELUDE, SL, PM, SON, KANCA } = require('./_ac5-surucu.js');
const { yeniSunucu, duzenek } = require('./_capraz-duzenek.js');
const { readSource } = require('./_ts-extract.js');
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const senYol = a('--senaryo'), cikti = a('--cikti'), inkYol = a('--ink', ''), etiket = a('--etiket', 'sonra'), hedef = a('--sen', '').split(',').filter(Boolean);
if (!senYol || !cikti) { console.error('kullanım: --senaryo <json> --cikti <klasör> [--ink <yol>] [--etiket once|sonra] [--sen A,B]'); process.exit(2); }
fs.mkdirSync(cikti, { recursive: true });
const ink = (inkYol ? fs.readFileSync(inkYol, 'utf8').replace(/\r\n/g, '\n') : readSource('js/acadex-ink.js')).replace(SON, KANCA + SON);
if (ink.indexOf('window.__X') < 0) { console.error('ink kancası yok'); process.exit(2); }
const SEN = JSON.parse(fs.readFileSync(senYol, 'utf8')).filter((s) => !hedef.length || hedef.indexOf(s.id) >= 0);

const govde = (V) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X = window.__X, ev = function (s) { try { return X.ic(s); } catch (e) { return 'HATA:' + String(e && e.message || e); } };
  var o = { etiket: ${JSON.stringify(etiket)}, v: [] }; R.o = o;
  var qaOku = function () { return JSON.parse(ev('JSON.stringify((function () { var r = qaListe(deck); return { bulgu: r.bulgu.map(function (z) { return { code: z.code, sev: z.severity, pri: z.priority, slide: z.slideIndex == null ? z.slide : z.slideIndex, eksikAd: z.eksikAd || z.eksik || null, msg: String(z.message || "").slice(0, 300), why: String(z.why || z.detail || z.reason || "").slice(0, 400) }; }) }; })())')); };
  var yayin = function () { return ev('(function () { try { var y = yayinKarar(deck, teknikOzet(deck)); return JSON.stringify({ durum: y.durum, p0: y.p0, p1: y.p1, p2: y.p2, kodP0: y.kod && y.kod.p0, kodP1: y.kod && y.kod.p1, eksik: y.eksik }); } catch (e) { return JSON.stringify({ hata: String(e && e.message || e).slice(0, 200) }); } })()'); };
  var metin = function () { return ev('JSON.stringify(deck.slides.map(function (s) { return s.els.filter(function (e) { return !e.muted; }).map(function (e) { return e.type === "table" ? JSON.stringify(e.table) : e.type === "chart" ? JSON.stringify(e.chart) : e.type === "mmd" ? JSON.stringify(e.dg) : (e.text || ""); }).join("\\u0001"); }))'); };
  var V = ${JSON.stringify(V)};
  for (var vi = 0; vi < V.length; vi++) { var vz = V[vi], r = { id: vz.id }; o.v.push(r);
    ev('(function (s) { deck = JSON.parse(s); deck.cur = 0; if (deck.not && !deck.butunluk) deck.butunluk = bvKur(deck.not); renderAll(); })')(JSON.stringify(vz.deste)); await bekle(900); await sakin();
    r.qa0 = qaOku(); r.yayin0 = yayin(); r.metin0 = metin(); r.adimlar = [];
    var ad = vz.adimlar || [];
    for (var k = 0; k < ad.length; k++) { var q = { ad: ad[k].ad }; try { q.donus = ev(ad[k].js); } catch (e) { q.hata = String(e && e.message || e); } await bekle(500); await sakin(); q.qa = qaOku(); q.yayin = yayin(); q.metin = metin(); r.adimlar.push(q); }
  }
  o.hata = window.__hata; o.ag = (window.__ag || []).slice(0, 12); o.agN = (window.__ag || []).length;`;
const kos = (W, sayfa, dosya, port, V) => new Promise((res, rej) => {
  fs.writeFileSync(path.join(W, dosya), sayfa('ok', port, 0, govde(V)));
  const kosul = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href];
  execFile(CHROME, kosul, { maxBuffer: 512 << 20, timeout: 400000 }, (e, out) => { if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const calis = async (V, ad) => { const { W, sayfa, temizle } = duzenek({ ink }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return await kos(W, sayfa, 'sc-' + ad + '.html', H.srv.address().port, V); } finally { H.srv.close(); temizle(); } };
(async () => {
  const GRUP = +a('--grup', 1) || 1;
  for (let i = 0; i < SEN.length; i += GRUP) {
    const G = SEN.slice(i, i + GRUP), ad = G[0].id + (G.length > 1 ? '+' + (G.length - 1) : '');
    try { const R0 = await calis(G, ad), R = R0.o || R0;
      (R.v || []).forEach((v) => { fs.writeFileSync(path.join(cikti, etiket + '-' + v.id + '.json'), JSON.stringify({ o: { etiket, v: [v] }, hata: R0.hata || null, agN: R.agN }, null, 1));
        console.log(etiket, v.id, 'ok', 'kapsam:' + ((v.qa0 && v.qa0.bulgu) || []).filter((x) => /SECTION_DROPPED|REQUIREMENT_IDENTITY|REQUIRED_DIMENSION|SOURCE_GAP|REQUEST_LANGUAGE|SECTION_CONTENT|REQUESTED_VISUAL/.test(x.code)).map((x) => x.code + '/' + x.sev).join(',')); });
      if (R0.hata) console.log('SAYFA HATASI', String(R0.hata).slice(0, 200)); console.log('ağ:' + R.agN);
    } catch (e) { console.log(etiket, ad, 'HATA', String(e.message).slice(0, 200)); }
  }
})();
