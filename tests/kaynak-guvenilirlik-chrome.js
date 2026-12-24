'use strict';
/* KAYNAK GÜVENİLİRLİĞİ v3.0 · GERÇEK CHROMIUM, ÇEVRİMDIŞI ÖĞRENCİ DENEYİMİ (S1–S6 kayıtlı desteleri).
   Kullanım: node tests/kaynak-guvenilirlik-chrome.js --deste-dizin <S1..S6/ilk-deste.json klasörü> --cikti <klasör> [--ink <acadex-ink.js>] [--etiket once|sonra] [--sunum S1,S5] [--png]
   Gerçek acadex-ink.js (verilen sürüm) başsız Chrome'da gerçek sunum işaretlemesiyle çalışır; sunucu 127.0.0.1'de sahte, dış ağ yok (sayfa fetch'i engellenir ve sayılır, tarayıcı DNS'i yalnız yerel ada izin verir).
   Her deste için: kayıtlı kaynak kalitesi ↔ güncel karar, kaynakça arayüzü (kaynakBolum), iddia–kaynak destek kararı (idPlan: V1 kapısı dahil), kaydet+yeniden aç, geri al, PPTX kaynakça içeriği.
   Gerçek hesap, gerçek kullanıcı destesi, sağlayıcı, üretim kaynağı YOK; kayıtlı desteler yalnız yerel kopyadır. Çevrimdışı gerçek ürün doğrulamasıdır, canlı üretim doğrulaması değildir. */
const fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process'), { pathToFileURL } = require('node:url');
const { CHROME, INK, PRELUDE, PPTX_EV, BUNDLE, SL, PM } = require('./_ac5-surucu.js');
const { yeniSunucu, duzenek } = require('./_capraz-duzenek.js');
const { readSource } = require('./_ts-extract.js');
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const dizin = a('--deste-dizin'), cikti = a('--cikti'), inkYol = a('--ink', ''), etiket = a('--etiket', 'sonra'), png = arg.indexOf('--png') >= 0;
const hedef = (a('--sunum', 'S1,S2,S3,S4,S5,S6')).split(',');
if (!dizin || !cikti) { console.error('kullanım: --deste-dizin <klasör> --cikti <klasör> [--ink <yol>] [--etiket once|sonra] [--sunum S1,S5] [--png]'); process.exit(2); }
fs.mkdirSync(cikti, { recursive: true });
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const ink = inkYol ? fs.readFileSync(inkYol, 'utf8').replace(/\r\n/g, '\n').replace(SON, KANCA + SON) : INK;
if (ink.indexOf('window.__X') < 0) { console.error('ink kancası yok'); process.exit(2); }

const ADIM = (png2) => `
  var X = window.__X, ev = function (s) { try { return X.ic(s); } catch (e) { return 'HATA:' + String(e && e.message || e); } };
  var o = {}; R.o = o; o.etiket = ${JSON.stringify(etiket)};
  var KAYNAK = 'JSON.stringify(deck.kaynaklar.map(function (k) { var q = kkKalite(k); return { sid: k.sid, n: k.n, tur: k.tur, url: (k.url || "").replace(/^https?:\\\\/\\\\//, "").slice(0, 60), kayitliTur: k.kalite && k.kalite.tur, kayitliSurum: k.kalite && k.kalite.surum, tur2: q.tur, durum: q.durum, guv: q.guvenilir, surum: q.surum }; }))';
  var KAPI = 'JSON.stringify(idPlan(deck).L.map(function (x) { return { cid: x.r.cid, durum: x.det.durum, kod: x.det.kod, kaynak: (x.det.kullanilan || []).map(function (u) { return u.sid; }) }; }))';
  var UI = '(function () { var out = []; for (var i = 0; i < deck.slides.length; i++) { kyAs = i; var h = kaynakBolum(), t = document.createElement("div"); t.innerHTML = h; out.push({ s: i, kq: [].map.call(t.querySelectorAll("[data-kq-durum]"), function (e) { return e.getAttribute("data-kq-durum") + "|" + (e.textContent || "").replace(/\\\\s+/g, " ").trim().slice(0, 150); }) }); } kyAs = null; return JSON.stringify(out); })()';
  var ICERIK = 'JSON.stringify({ slayt: deck.slides.map(function (s) { return (s.els || []).map(function (e) { return e.text || ""; }).join("|"); }), kaynak: deck.kaynaklar.map(function (k) { return [k.sid, k.n, k.url, k.baslik]; }), atif: deck.slides.map(function (s) { return s.src || []; }) })';
  o.refs = ev('JSON.stringify(refsSatir(deck.kaynaklar))'); o.refsSlayt = ev('JSON.stringify(deck.slides.filter(function (s) { return s.refs || s.role === "refs" || s.kind === "refs"; }).map(function (s) { return slideHTML ? String(slideHTML(s)).replace(/\\s+/g, " ").slice(0, 1500) : ""; }))');
  o.kaynak0 = ev(KAYNAK); o.kapi0 = ev(KAPI); o.ui0 = ev(UI); o.icerik0 = ev(ICERIK);
  o.qa = ev('(function () { try { var r = teknikRapor(deck, false), b = (qaIcerik(deck).bulgu || []).map(function (z) { return [z.code, z.severity, z.slide]; }); return JSON.stringify({ puan: r.score, gecti: r.pass, yayin: r.yayin && (r.yayin.durum || r.yayin.d), boyut: r.boyut, bulgu: b }); } catch (e) { return "HATA:" + e.message; } })()');
  /* geri al: kaynak kayıtlarına dokunmayan bir değişiklik + geri al → kaynaklar aynı */
  o.geriAl = ev('(function () { var ka = JSON.stringify(deck.kaynaklar); push(); deck.title = deck.title + " X"; undo(); return JSON.stringify({ kaynakAyni: ka === JSON.stringify(deck.kaynaklar), baslikGeri: !/ X$/.test(deck.title) }); })()');
  /* kaydet + yeniden aç (JSON gidiş-dönüş) + tekrar aç */
  ev('(function () { var jd = JSON.stringify(deck); deck = JSON.parse(jd); renderAll(); return 1; })()'); await bekle(500);
  o.kaynak1 = ev(KAYNAK); o.kapi1 = ev(KAPI); o.icerik1 = ev(ICERIK);
  ev('(function () { var jd = JSON.stringify(deck); deck = JSON.parse(jd); renderAll(); return 1; })()'); await bekle(300);
  o.kaynak2 = ev(KAYNAK); o.kapi2 = ev(KAPI); o.icerik2 = ev(ICERIK);
  o.ag = (window.__ag || []).slice(); o.hata = window.__hata;
  o.disKaynak = JSON.stringify(performance.getEntriesByType('resource').map(function (r) { return r.name; }).filter(function (n) { return !/^(file:|blob:|data:|http:\\/\\/127\\.0\\.0\\.1)/.test(n); }).slice(0, 20));
  ${png2 ? `
  document.querySelectorAll('body > *').forEach(function (e) { if (e.id !== 'ks-gor') e.style.display = 'none'; });
  var kab = document.createElement('div'); kab.id = 'ks-gor'; kab.style.cssText = 'background:#fff;color:#111;padding:20px;font:14px system-ui;width:1360px'; document.body.appendChild(kab);
  var bas = document.createElement('h2'); bas.textContent = ${JSON.stringify(etiket)} + ' · kaynak niteliği (gerçek kaynakBolum çizimi)'; kab.appendChild(bas);
  var ui = JSON.parse(o.ui0); for (var i = 0; i < ui.length; i++) { if (!ui[i].kq.length) continue; X.ic('kyAs = ' + i); var h2 = document.createElement('div'); h2.style.cssText = 'border-top:1px solid #ccc;margin:10px 0;padding-top:6px'; h2.innerHTML = '<b>Asetat ' + (i + 1) + '</b>' + X.ic('kaynakBolum()'); kab.appendChild(h2); }
  X.ic('kyAs = null'); await bekle(400);` : ''}
`;
const govde = (op, png2) => PRELUDE + `
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X0 = window.__X, DS = ${JSON.stringify(JSON.stringify(op.deste))}; X0.ic('(function (s) { var j = JSON.parse(s); deck.slides = j.slides; deck.lang = j.lang || deck.lang; if (j.kaynaklar) deck.kaynaklar = j.kaynaklar; if (j.butunluk) deck.butunluk = j.butunluk; deck.yol = j.yol || deck.yol; deck.title = j.title || deck.title; deck.cur = 0; renderAll(); })')(DS); await bekle(1500);
  ${ADIM(png2)}
  ${op.pptx ? PPTX_EV : ''}`;
const kos = (W, sayfa, dosya, port, op, pngYol) => new Promise((res, rej) => {
  let h0 = sayfa('ok', port, 0, govde(op, !!pngYol)); if (BUNDLE && op.pptx) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
  fs.writeFileSync(path.join(W, dosya), h0);
  const kosul = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,' + (pngYol ? 3200 : 900), '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--virtual-time-budget=' + (op.sure || 120000)];
  if (pngYol) kosul.push('--screenshot=' + pngYol); else kosul.push('--dump-dom'); kosul.push(pathToFileURL(path.join(W, dosya)).href);
  execFile(CHROME, kosul, { maxBuffer: 256 << 20, timeout: 420000 }, (e, out) => { if (e) return rej(e); if (pngYol) return res(null);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const calis = async (op, ad, pngYol) => { const { W, sayfa, temizle } = duzenek({ ink }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return await kos(W, sayfa, 'ks-' + ad + '.html', H.srv.address().port, op, pngYol); } finally { H.srv.close(); temizle(); } };

(async () => {
  const toplam = {};
  for (const s of hedef) {
    const f = path.join(dizin, s, 'ilk-deste.json'); if (!fs.existsSync(f)) { console.log('ATLANDI ' + s + ' (kayıtlı deste yok)'); continue; }
    const deste = JSON.parse(fs.readFileSync(f, 'utf8'));
    const R = await calis({ deste, pptx: s === 'S1' || s === 'S5' }, etiket + '-' + s);
    fs.writeFileSync(path.join(cikti, etiket + '-' + s + '.json'), JSON.stringify(R, null, 1));
    const o = (R && R.o) || {}; toplam[s] = { ok: !!o.kaynak0, hata: R && R.o && R.o.hata, ag: o.ag, pptxN: o.pptxN || 0, disKaynak: o.disKaynak };
    if (o.pptx) fs.writeFileSync(path.join(cikti, etiket + '-' + s + '.pptx'), Buffer.from(o.pptx, 'base64'));
    if (png && (s === 'S1' || s === 'S5')) await calis({ deste }, etiket + '-' + s + '-png', path.join(cikti, etiket + '-' + s + '-kaynaklar.png'));
    console.log(etiket, s, o.kaynak0 ? 'ölçüldü' : 'ÖLÇÜLEMEDİ', 'dış ağ denemesi:', (o.ag || []).length, 'dış kaynak:', o.disKaynak);
  }
  fs.writeFileSync(path.join(cikti, etiket + '-ozet.json'), JSON.stringify(toplam, null, 1));
})().catch((e) => { console.error('HATA', e && e.message); process.exit(1); });
