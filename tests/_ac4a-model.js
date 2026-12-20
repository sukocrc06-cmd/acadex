/* ==========================================================================
   tests/_ac4a-model.js — AC-4A kabul düzeneği (MODEL DESTEKLİ işlemler: B ve gerekirse D): kayıtlı desteyi gerçek istemciye koyar,
   gerçek sunum-research işleyicisi (yerel HTTP köprüsü) + PGlite üstünde gerçek defter göçleri; SAĞLAYICI olarak yalnız `asetat_uret` aşamasında
   GERÇEK Gemini/Groq (anahtar ortamdan, hiçbir yere yazılmaz); üretim (bilet alma) aşaması taklit. Ücretli paket yok.

   DÜZENEK NOTU (rapora yazılır): kayıtlı desteler hesaptan açılmış, bileti olmayan destelerdir (eski deste: hak yok). Bu düzenek her işlem için, kayıtlı
   desteden alınan GERÇEK kaynak metinleriyle taklit bir araştırma çalıştırır; sunucunun döndürdüğü kaynak parçaları ve biletle (kayıtla) kayıtlı deste
   asetatı kurulur. Tablo/asetat içeriği kayıtlı desteninkidir; yalnız kaynak parçaları sunucunun kayıt biçimindedir.
   ========================================================================== */
'use strict';
const http = require('node:http');
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const K = require('./_ek-kos.js');
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const kyH = new Function(read('js/acadex-ink.js').match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const INKK = read('js/acadex-ink.js').replace(SON, KANCA + SON);
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const kaynakKur = (j) => j.sources.map((s) => { const sid = 'w' + kyH(s.url); return { sid, n: s.id, kid: s.id, tur: 'web', url: s.url, baslik: s.title, site: s.site, tarih: s.date, erisim: '2026', apa: 'APA ' + s.id, ref: null, kalite: { guvenilir: true, sendika: null },
  parca: (s.parca || []).map((p) => ({ pid: 'p' + kyH(sid + '|' + p.metin), metin: p.metin, yer: null, tur: 'pasaj' })) }; });
const baslikOf = (s) => ((s.els || []).find((e) => e && e.type === 'h') || {}).text || '';

/* kayıtlı desteden taklit araştırma girdileri: kaynaklar (gerçek metinler) ve hedef asetatın başlığı/kaynak sırası */
const girdi = (D, I) => { const KY = (D.kaynaklar || []).filter((k) => k && k.parca && k.parca.length), sl = D.slides[I], atf = new Set((sl.src || []).map(String));
  const sr = KY.map((k, i) => ({ id: i + 1, title: k.baslik || ('Kaynak ' + (i + 1)), url: k.url || ('https://ornek.invalid/' + (k.sid || i)), site: k.site || 'ornek.invalid', date: String(k.tarih || '2024'), text: k.parca.map((p) => p.metin || p.text || '').join(' '), snippet: String((k.parca[0] && (k.parca[0].metin || k.parca[0].text)) || '').slice(0, 220), _sid: k.sid }));
  const kullanilan = sr.filter((x) => atf.has(String(x._sid))).map((x) => x.id), ul = (sl.els || []).find((e) => e && e.type === 'ul' && String(e.text || '').trim());
  const yta = { title: baslikOf(D.slides[0]) || 'Deste', cover_image: { q: '', entity: '' }, slides: [{ title: baslikOf(sl), kind: 'list', bullets: String((ul && ul.text) || 'Kısa bir açıklama [1]').split('\n').filter(Boolean).slice(0, 3), notes: 'n', src: kullanilan.length ? kullanilan : [1], role: 'evidence' }, { title: 'Ek asetat', kind: 'list', bullets: ['Ek bir madde [1]'], notes: 'n', src: [1], role: 'evidence' }] };
  return { sr, yta }; };

const kopru = (inst, uid, pg, CTL) => http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end(); let g = null; try { g = JSON.parse(b); } catch (e) { g = null; } if (!g) return res.end('{}');
  const yaz = (st, j) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); };
  if (g.ctl === 'probe') { const s = (await pg.kok('select harcanan, fiziksel, ops from public.sunum_ek_bilet where id = $1', [g.id]))[0] || null; return yaz(200, s); }
  const act = String(g.g && g.g.action || 'research'); CTL.say[act] = (CTL.say[act] || 0) + 1; const r = await inst.bir(uid, g.g); CTL.son = r.j && r.j.onay || CTL.son; yaz(r.status, r.j); }); });

/* op: { ad, deste, slayt, istek, uygula:true|false } → { o } */
const modelKos = async (op) => {
  const P = await K.pg(); if (!P) return { atla: 'PGlite yok' };
  const uid = '4444' + String(Math.floor(Math.random() * 1e4)).padStart(4, '0') + '-4444-4444-8444-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0');
  await P.kok('insert into auth.users(id) values ($1)', [uid]);
  const D = JSON.parse(JSON.stringify(op.deste)), I = op.slayt, G = girdi(D, I);
  const inst = K.sunucu({ ornek: 'ac4a-' + op.ad, sr: G.sr, yta: G.yta, gercek: true, env: { GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'yok', GROQ_API_KEY: process.env.GROQ_API_KEY || 'yok' } });
  const j = await inst.uret(uid), KA = kaynakKur(j), plan = (j.slides.find((x) => x.title === baslikOf(D.slides[I])) || j.slides[0]).plan;
  /* kayıtlı desteden kurulan asetatlar: hedef asetat kendi içeriğiyle, plan kimliği sunucunun kayıtlısı, kaynak kimlikleri sunucunun kayıt biçiminde */
  D.slides[I].plan = Object.assign({}, D.slides[I].plan || {}, { id: plan.id, amac: plan.amac || (D.slides[I].plan || {}).amac || 'evidence' }); D.slides[I].src = KA.map((k) => k.sid).slice(0, (D.slides[I].src || []).length || KA.length);
  D.kaynaklar = KA; D.yol = { k: 'research', tam: 1, istek: D.slides.length + 1, uret: D.slides.map((s) => String(s.id)), dusen: j.engine.sayi.dusen, ekBilet: j.engine.ek }; D.id = 'd-ac4a'; D.title = D.title || 'AC4A';
  const dbId = 'b4a40000-0000-4000-8000-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0'); await P.kok("insert into public.presentations(id, user_id, title) values ($1, $2, 'AC4A')", [dbId, uid]); await P.kok('insert into public.presentation_slides(presentation_id, order_index, content) values ($1, 0, $2::jsonb)', [dbId, JSON.stringify({ surum: 's-1' })]); D.dbId = dbId;
  const CTL = { say: {}, son: null }, srv = kopru(inst, uid, P, CTL); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const { W, sayfa, temizle } = duzenek({ ink: INKK });
  const govde = `var X = window.__X, port = ${port};
    var xhr = function (body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
    window.__inv = []; window.supabaseClient.functions.invoke = function (name, opt) { if (name !== 'sunum-research') return Promise.resolve({ data: null, error: new Error('yok') }); var bd = (opt && opt.body) || {}; window.__inv.push(bd.action || 'research');
      return xhr({ g: bd }).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : { data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError', context: { status: r.st || 503 } }) }; }); };
    var probe = function () { return xhr({ ctl: 'probe', id: ${JSON.stringify(D.yol.ekBilet && JSON.parse(D.yol.ekBilet.p).id || '')} }).then(function (r) { return r.j; }); };
    var MODEL = ['asetat_uret', 'toplu_onar', 'kanit_ara', 'icerik_onar', 'iddia_dogrula', 'sohbet_duzenle', 'final_qa', 'plan', 'research'], modelSay = function () { return window.__inv.filter(function (a) { return MODEL.indexOf(a) >= 0; }).length; };
    await sakin(); X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(D))}) + '); renderAll(); 1'); await bekle(800); X.ic('ekBagla(deck); 1'); await bekle(700);
    var I = ${I}, ozet = function () { return X.ic('JSON.stringify(deck.slides[' + I + '])'); }, tum = function () { return X.ic('JSON.stringify(deck.slides)'); }; var o = {}; R.o = o;
    o.once = ozet(); o.tumOnce = tum(); o.p0 = await probe(); o.hak0 = X.ic('imYoKalanHak(deck)'); d.querySelector('[data-thumbs] [data-go="' + I + '"]').click(); await bekle(600); o.undo0 = X.ic('undoS.length');
    d.querySelector('[data-yo-ac]').click(); await bekle(600); var g = d.querySelector('[data-yo]'); o.form = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 400); var ta = g.querySelector('[data-yo-ist]');
    if (!ta) { o.hata = 'istek alanı yok'; } else { ta.value = ${JSON.stringify(op.istek)}; ta.dispatchEvent(new Event('input', { bubbles: true })); await bekle(3500); o.inv0 = modelSay(); g.querySelector('[data-yo-git]').click(); o.t0 = Date.now();
      for (var k = 0; k < 600; k++) { await bekle(250); if (X.ic('YO && YO.durum') !== 'bekle') break; } o.sure = Date.now() - o.t0; g = d.querySelector('[data-yo]'); o.durum = X.ic('YO && YO.durum'); o.dlg = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 1800);
      o.redBilgi = X.ic('JSON.stringify(YO && YO.yo && YO.yo.tablo || null)'); o.redKod = g.querySelector('[data-yo-red]') ? g.querySelector('[data-yo-red]').getAttribute('data-yo-red') : null; o.red = X.ic('(YO && YO.yo && YO.yo.red) || ""'); o.istekModel = modelSay() - o.inv0; o.degismedi = ozet() === o.once; o.p1 = await probe(); o.hak1 = X.ic('imYoKalanHak(deck)');
      o.oneri = X.ic('JSON.stringify(YO && YO.yo && YO.yo.h ? { yuva: (YO.yo.h.yuva || []).map(function (y) { return y.metin; }), ek: (YO.yo.h.ek || []).map(function (y) { return y.metin; }), not: YO.yo.h.not || null, model: YO.yo.h.model } : null)'); o.pvHtml = d.querySelectorAll('[data-yo] .sx-tb').length;
      ${op.uygula === false ? '' : `var u = g.querySelector('[data-yo-uygula]'); if (u && !u.disabled) { o.oncesiUygula = ozet(); u.click(); await bekle(1500); for (var q = 0; q < 80 && (X.ic('(deck.yol.ekBekle || []).length')); q++) await bekle(100); o.sonuc = X.ic('YO && YO.durum'); o.sonra = ozet(); o.tumSonra = tum(); o.undo1 = X.ic('undoS.length'); o.p2 = await probe(); o.hak2 = X.ic('imYoKalanHak(deck)');
        o.tasmaSonra = X.ic('imTasar(deck.slides[' + I + '])'); g = d.querySelector('[data-yo]'); var gb = g.querySelector('[data-yo-geri]'); if (gb) { gb.click(); await bekle(900); o.geri = ozet(); } X.ic('redo && redo(); 1'); await bekle(500); o.yinele = ozet(); o.undo2 = X.ic('undoS.length');
        o.html = X.ic('slideHTML(deck.slides[' + I + '])'); var jd = X.ic('JSON.stringify(deck)'), h0 = o.html; X.ic('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(500); o.gidisDonus = X.ic('slideHTML(deck.slides[' + I + '])') === h0;
        try { var P0 = window.PptxGenJS; window.__pptx = []; if (P0) P0.prototype.writeFile = function (q) { var me = this; return me.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push({ ad: q && q.fileName, b64: b }); return q && q.fileName; }); }; await X.ic('exportPptx')(null); if (!window.__pptx.length) await X.ic('exportPptx')(null); o.pptx = window.__pptx.length ? window.__pptx[window.__pptx.length - 1].b64 : null; } catch (ep) { o.pptxHata = String(ep && ep.message || ep); } } else { o.uygulaYok = true; }`} }
    o.sonInv = window.__inv.slice(); R.hataK = window.__hata;`;
  let h0 = sayfa('ok', port, 0, govde); const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((q) => fs.existsSync(q)); if (BUNDLE) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); fs.writeFileSync(path.join(W, 'ac4a-m-' + op.ad + '.html'), h0);
  const sonuc = await new Promise((res, rej) => { execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + op.ad), '--allow-file-access-from-files', '--virtual-time-budget=240000', '--dump-dom', pathToFileURL(path.join(W, 'ac4a-m-' + op.ad + '.html')).href], { maxBuffer: 64 << 20, timeout: 400000 }, (e, out) => { if (e) return rej(e);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok')); res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
  srv.close(); temizle(); sonuc.say = CTL.say; sonuc.saglayici = inst.S.say; return sonuc; };
module.exports = { modelKos, CHROME };
