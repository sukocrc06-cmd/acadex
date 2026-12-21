/* ==========================================================================
   tests/_ac5-model.js — AC-5 SOHBET sürücüsü, MODELLİ işlemler: kayıtlı desteyi gerçek istemciye koyar, Acadia sohbetinde öğrenci gibi mesaj yazar. Sunucu tarafı GERÇEK
   sunum-research işleyicisi (yerel HTTP köprüsü) + PGlite üstünde gerçek ek-bilet defteri göçleri; SAĞLAYICI olarak GERÇEK Gemini/Groq (anahtar ortamdan, hiçbir yere
   yazılmaz). Üretim (bilet alma) aşaması taklit (kayıtlı desteden kaynak metinleriyle). `site_settings.akilli_editor` açık (sohbet kapısı). Ücretli paket yok.
   DÜZENEK NOTU (rapora yazılır): `_ac4a-model.js` ile aynı köprü; yalnız sürücü sohbet adımlarıdır. Canlı Supabase kullanılmaz.
   op: { ad, deste, slayt, adimlar:[...], bilet:true }
   ========================================================================== */
'use strict';
const http = require('node:http');
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const K = require('./_ek-kos.js');
const { CHROME, duzenek } = require('./_capraz-duzenek.js');
const { INK, PANEL_JS, PPTX_EV, BUNDLE, MERMAID_YOL } = require('./_ac5-surucu.js');
const kyH = new Function(fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const baslikOf = (s) => ((s.els || []).find((e) => e && e.type === 'h') || {}).text || '';
const kaynakKur = (j) => j.sources.map((s) => { const sid = 'w' + kyH(s.url); return { sid, n: s.id, kid: s.id, tur: 'web', url: s.url, baslik: s.title, site: s.site, tarih: s.date, erisim: '2026', apa: 'APA ' + s.id, ref: null, kalite: { guvenilir: true, sendika: null },
  parca: (s.parca || []).map((p) => ({ pid: 'p' + kyH(sid + '|' + p.metin), metin: p.metin, yer: null, tur: 'pasaj' })) }; });
const girdi = (D, I) => { const KY = (D.kaynaklar || []).filter((k) => k && k.parca && k.parca.length), sl = D.slides[I], atf = new Set((sl.src || []).map(String));
  const sr = KY.map((k, i) => ({ id: i + 1, title: k.baslik || ('Kaynak ' + (i + 1)), url: k.url || ('https://ornek.invalid/' + (k.sid || i)), site: k.site || 'ornek.invalid', date: String(k.tarih || '2024'), text: k.parca.map((p) => p.metin || p.text || '').join(' '), snippet: String((k.parca[0] && (k.parca[0].metin || k.parca[0].text)) || '').slice(0, 220), _sid: k.sid }));
  const kullanilan = sr.filter((x) => atf.has(String(x._sid))).map((x) => x.id), ul = (sl.els || []).find((e) => e && e.type === 'ul' && String(e.text || '').trim());
  const yta = { title: baslikOf(D.slides[0]) || 'Deste', cover_image: { q: '', entity: '' }, slides: [{ title: baslikOf(sl), kind: 'list', bullets: String((ul && ul.text) || 'Kısa bir açıklama [1]').split('\n').filter(Boolean).slice(0, 3), notes: 'n', src: kullanilan.length ? kullanilan : [1], role: 'evidence' }, { title: 'Ek asetat', kind: 'list', bullets: ['Ek bir madde [1]'], notes: 'n', src: [1], role: 'evidence' }] };
  return { sr, yta }; };
const biletId = (D) => { try { return (D.yol && D.yol.ekBilet && JSON.parse(D.yol.ekBilet.p).id) || ''; } catch (e) { return ''; } };
const kopru = (inst, uid, pg, CTL) => http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end(); let g = null; try { g = JSON.parse(b); } catch (e) { g = null; } if (!g) return res.end('{}');
  const yaz = (st, j) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); };
  if (g.ctl === 'probe') { const s = (await pg.kok('select harcanan, fiziksel, ops from public.sunum_ek_bilet where id = $1', [g.id]))[0] || null; return yaz(200, s); }
  if (CTL.kapali && CTL.kapali.indexOf(String(g.g && g.g.action)) >= 0) { CTL.engel = (CTL.engel || 0) + 1; return yaz(503, { error: 'saglayici_kapali' }); }
  const act = String(g.g && g.g.action || 'research'); CTL.say[act] = (CTL.say[act] || 0) + 1; const r = await inst.bir(uid, g.g); CTL.son = r.j && r.j.onay || CTL.son; (CTL.log = CTL.log || []).push({ act, st: r.status, j: r.j ? JSON.stringify(Object.assign({}, r.j, { onay: undefined, engine: undefined, slides: undefined, sources: undefined })).slice(0, 360) : null }); yaz(r.status, r.j); }); });
const modelKos = async (op) => {
  const P = await K.pg(); if (!P) return { atla: 'PGlite yok' };
  const uid = '5555' + String(Math.floor(Math.random() * 1e4)).padStart(4, '0') + '-5555-4555-8555-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0');
  await P.kok('insert into auth.users(id) values ($1)', [uid]);
  const D = JSON.parse(JSON.stringify(op.deste)), I = op.slayt, G = op.ham ? { sr: [], yta: null } : girdi(D, I);
  const inst = K.sunucu({ ornek: 'ac5-' + op.ad, sr: op.ham ? [] : G.sr, yta: G.yta, gercek: true, siteAyar: { akilli_editor: { acik: true } }, env: { GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'yok', GROQ_API_KEY: process.env.GROQ_API_KEY || 'yok' } });
  /* op.ham: kayıtlı destenin KENDİ kaynak/kanıt kayıtları korunur (sohbetin kaynaklı yolu #50 kanıt kaydına bakar); bilet gerekmez */
  if (op.ham) { D.id = 'd-ac5'; D.title = D.title || 'AC5'; D.yol = Object.assign({}, D.yol || {}, { k: 'research', tam: 1 }); }
  else {
    const j = await inst.uret(uid), KA = kaynakKur(j), plan = (j.slides.find((x) => x.title === baslikOf(D.slides[I])) || j.slides[0]).plan;
    D.slides[I].plan = Object.assign({}, D.slides[I].plan || {}, { id: plan.id, amac: plan.amac || (D.slides[I].plan || {}).amac || 'evidence' }); if (op.kaynakEsle !== false) D.slides[I].src = KA.map((k) => k.sid).slice(0, (D.slides[I].src || []).length || KA.length);
    D.kaynaklar = KA; D.yol = { k: 'research', tam: 1, istek: D.slides.length + 1, uret: D.slides.map((s) => String(s.id)), dusen: j.engine.sayi.dusen, ekBilet: j.engine.ek }; D.id = 'd-ac5'; D.title = D.title || 'AC5'; }
  const dbId = 'b5a50000-0000-4000-8000-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0'); await P.kok("insert into public.presentations(id, user_id, title) values ($1, $2, 'AC5')", [dbId, uid]); await P.kok('insert into public.presentation_slides(presentation_id, order_index, content) values ($1, 0, $2::jsonb)', [dbId, JSON.stringify({ surum: 's-1' })]); D.dbId = dbId;
  const CTL = { say: {}, son: null, kapali: op.kapali || null }, srv = kopru(inst, uid, P, CTL); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const { W, sayfa, temizle } = duzenek({ ink: op.ink || INK });      /* mutasyon denemeleri için */
  const govde = `var X = window.__X, port = ${port};
    var xhr = function (body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
    window.__inv = []; window.__hata = window.__hata || []; window.supabaseClient.functions.invoke = function (name, opt) { if (name !== 'sunum-research') return Promise.resolve({ data: null, error: new Error('yok') }); var bd = (opt && opt.body) || {}; window.__inv.push(bd.action || 'research');
      return xhr({ g: bd }).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : { data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError', context: { status: r.st || 503 } }) }; }); };
    var probe = function () { return xhr({ ctl: 'probe', id: ${JSON.stringify(biletId(D))} }).then(function (r) { return r.j; }); };
    ${MERMAID_YOL ? "await new Promise(function (ok) { var sc = document.createElement('script'); sc.src = " + JSON.stringify(pathToFileURL(MERMAID_YOL).href) + "; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });" : ''}
    await sakin(); X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(D))}) + '); renderAll(); 1'); await bekle(800); X.ic('ekBagla(deck); 1'); await bekle(700);
    var I = ${I}; ${PANEL_JS}
    var ozet = function () { return X.ic('JSON.stringify(deck.slides[' + I + '])'); }, tum = function () { return X.ic('JSON.stringify(deck.slides)'); }; var o = {}; R.o = o;
    o.once = ozet(); o.tumOnce = tum(); o.p0 = await probe(); o.hak0 = hakOku(); d.querySelector('[data-thumbs] [data-go="' + I + '"]').click(); await bekle(600); o.undo0 = X.ic('undoS.length'); o.inv0 = inv();
    var ab = d.querySelector('[data-sh-ac]'); o.panelVar = !!ab; if (ab) { ab.click(); await bekle(500); }
    o.adim = []; var AD = ${JSON.stringify(op.adimlar || [])}; o.t0 = Date.now();
    for (var q = 0; q < AD.length; q++) { var r1; try { r1 = await adimYap(AD[q]); } catch (e) { r1 = { hata: String(e && e.message || e), adim: AD[q] }; } try { r1.probe = await probe(); } catch (e) {} o.adim.push(r1); }
    o.sure = Date.now() - o.t0; o.sonra = ozet(); o.tumSonra = tum(); o.undo1 = X.ic('undoS.length'); o.p1 = await probe(); o.hak1 = hakOku(); o.sonInv = inv();
    try { o.html = X.ic('slideHTML(deck.slides[' + I + '])'); } catch (e) { o.htmlHata = String(e && e.message || e); }
    ${op.geri ? `var gb = d.querySelector('[data-sh-geri], [data-sh-yo-geri]'); o.geriDugme = !!gb; if (gb) { gb.click(); await bekle(900); o.geriSonra = ozet(); o.undo2 = X.ic('undoS.length'); o.p2 = await probe(); X.ic('redo && redo(); 1'); await bekle(500); o.yinele = ozet(); o.undo3 = X.ic('undoS.length'); o.p3 = await probe(); }` : ''}
    ${op.kayit ? `var jd = X.ic('JSON.stringify(deck)'), h0 = o.html; X.ic('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(500); o.gidisDonus = X.ic('slideHTML(deck.slides[' + I + '])') === h0;` : ''}
    ${op.pptx ? PPTX_EV : ''}
    o.hata = window.__hata;`;
  let h0 = sayfa('ok', port, 0, govde); if (BUNDLE) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>'); fs.writeFileSync(path.join(W, 'ac5-m-' + op.ad + '.html'), h0);
  const sonuc = await new Promise((res, rej) => { execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + op.ad), '--allow-file-access-from-files', '--virtual-time-budget=' + (op.sure || 420000), '--dump-dom', pathToFileURL(path.join(W, 'ac5-m-' + op.ad + '.html')).href], { maxBuffer: 128 << 20, timeout: 600000 }, (e, out) => { if (e) return rej(e);
    if (process.env.AC5_HAM) fs.writeFileSync(process.env.AC5_HAM, String(out));
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok')); res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
  srv.close(); temizle(); sonuc.say = CTL.say; sonuc.sunucu = CTL.log || []; sonuc.engel = CTL.engel || 0; sonuc.saglayici = inst.S.say; return sonuc; };
module.exports = { modelKos, CHROME };
