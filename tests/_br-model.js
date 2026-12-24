/* ==========================================================================
   tests/_br-model.js — BATCH REPAIR (Acadia "tümünü iyileştir") gerçek-Chrome sürücüsü. Kayıtlı desteyi GERÇEK istemciye koyar, Acadia denetim penceresini açar, öğrenci
   gibi "tümünü iyileştir → (onay) → önizleme → seçim → uygula → geri al → yinele" adımlarını TIKLAR (iç işlev çağrısı başarı sayılmaz). Sunucu tarafı GERÇEK sunum-research
   işleyicisi (yerel HTTP köprüsü); sağlayıcı op.gercek ise GERÇEK Gemini/Groq (anahtar ortamdan; yalnız düzenek işleyicisi dış ağa çıkar, sayfa çıkmaz), değilse op.gemini /
   op.groq taklidi. Ek-bilet defteri (PGlite) yalnız op.bilet ise kurulur. Model kapsamı yalnız bu düzeneğin kaynak kopyasında açılır (ACADIA_MODEL_ACIK=1; yayın dosyası değişmez).
   op: { ad, deste, sec:'hepsi'|'yok'|[idx...], gercek?, gemini?, groq?, env?, siteAyar?, bilet?, sure?, kat?, tek?, geri?, kayit?, pdf?, pptx? }
   ========================================================================== */
'use strict';
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';
const http = require('node:http');
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const K = require('./_br-ek-kos.js');
const { CHROME, duzenek } = require('./_capraz-duzenek.js');
const { INK, PPTX_EV, BUNDLE } = require('./_ac5-surucu.js');
const yokDepo = () => async () => ({ data: null, error: { code: 'PGRST202', message: 'yok' } });
const kopru = (inst, uid, pg, CTL) => http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end(); let g = null; try { g = JSON.parse(b); } catch (e) { g = null; } if (!g) return res.end('{}');
  const yaz = (st, j) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); };
  if (g.ctl === 'probe') { const s = pg ? (await pg.kok('select harcanan, fiziksel, ops from public.sunum_ek_bilet where id = $1', [g.id]))[0] || null : null; return yaz(200, s); }
  const act = String(g.g && g.g.action || 'research');
  if (CTL.kapali && CTL.kapali.indexOf(act) >= 0) { CTL.engel = (CTL.engel || 0) + 1; return yaz(503, { error: 'saglayici_kapali' }); }
  CTL.say[act] = (CTL.say[act] || 0) + 1; CTL.govde = (CTL.govde || []); CTL.govde.push({ act, bayt: JSON.stringify(g.g || {}).length, isler: Array.isArray(g.g && g.g.isler) ? g.g.isler.length : undefined });
  const t0 = Date.now(); const r = await inst.bir(uid, g.g);
  (CTL.log = CTL.log || []).push({ act, st: r.status, ms: Date.now() - t0, j: r.j ? JSON.stringify(Object.assign({}, r.j, { engine: undefined, slides: undefined, sources: undefined })).slice(0, 2400) : null });
  yaz(r.status, r.j); }); });
const biletId = (D) => { try { return (D.yol && D.yol.ekBilet && JSON.parse(D.yol.ekBilet.p).id) || ''; } catch (e) { return ''; } };
const kos = async (op) => {
  const P = op.bilet ? await K.pg() : null; if (op.bilet && !P) return { atla: 'PGlite yok' };
  const uid = '5555' + String(Math.floor(Math.random() * 1e4)).padStart(4, '0') + '-5555-4555-8555-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0');
  if (P) await P.kok('insert into auth.users(id) values ($1)', [uid]);
  const D = JSON.parse(JSON.stringify(op.deste));
  const inst = K.sunucu({ ornek: 'br-' + op.ad, sr: [], yta: null, gercek: !!op.gercek, gemini: op.gemini, groq: op.groq, depo: P ? undefined : yokDepo, kaynak: op.srvKaynak, siteAyar: op.siteAyar || { akilli_editor: { acik: true }, iddia_dogrulama: { acik: true }, icerik_onarim: { acik: true } },
    env: Object.assign({ GEMINI_API_KEY: op.gercek ? (process.env.GEMINI_API_KEY || 'yok') : 'test-gemini', GROQ_API_KEY: op.gercek ? (process.env.GROQ_API_KEY || 'yok') : 'test-groq' }, op.env || {}) });
  D.id = D.id || 'd-br'; D.title = D.title || 'BR'; D.yol = Object.assign({}, D.yol || {}, { k: 'research', tam: 1 });
  if (op.bilet) { const j = await inst.uret(uid); D.yol = Object.assign({}, D.yol, { ekBilet: j.engine.ek }); const dbId = 'b5a50000-0000-4000-8000-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0');
    await P.kok("insert into public.presentations(id, user_id, title) values ($1, $2, 'BR')", [dbId, uid]); await P.kok('insert into public.presentation_slides(presentation_id, order_index, content) values ($1, 0, $2::jsonb)', [dbId, JSON.stringify({ surum: 's-1' })]); D.dbId = dbId; }
  const CTL = { say: {}, kapali: op.kapali || null }, srv = kopru(inst, uid, P, CTL); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const { W, sayfa, temizle } = duzenek({ ink: op.ink || INK });
  const govde = `var X = window.__X, port = ${port};
    var xhr = function (body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
    window.__inv = []; window.__hata = window.__hata || []; window.supabaseClient.functions.invoke = function (name, opt) { if (name !== 'sunum-research') return Promise.resolve({ data: null, error: new Error('yok') }); var bd = (opt && opt.body) || {}; window.__inv.push(bd.action || 'research');
      return xhr({ g: bd }).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : { data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError', context: { status: r.st || 503 } }) }; }); };
    var probe = function () { return xhr({ ctl: 'probe', id: ${JSON.stringify(biletId(D))} }).then(function (r) { return r.j; }); };
    var tx = function (e) { return e ? e.textContent.replace(/\\s+/g, ' ').trim() : null; };
    var dlg = function () { return d.querySelector('dialog[aria-labelledby="axau-t"]'); };
    var ac = async function () { var g = dlg(); if (!g || !g.open) { d.querySelector('[data-audit]').click(); await bekle(500); } return dlg(); };
    var kapat = async function () { var g = dlg(); if (g && g.open) { g.querySelector('[data-au-x]').click(); await bekle(150); } };
    var bul = function () { return X.ic('JSON.stringify(qaListe(deck).bulgu.map(function (x) { return { id: x.id, code: x.code, sev: x.severity, si: x.slideIndex, els: x.els, rep: !!x.repairable, why: String(x.message || "").slice(0, 120) }; }))'); };
    var slaytlar = function () { return X.ic('JSON.stringify(deck.slides.map(function (s) { return { id: s.id, notes: s.notes || "", src: s.src || [], els: arr(s.els).map(function (e) { return { id: e.id, type: e.type, text: e.text, table: e.table || null, chart: e.chart || null, iddia: arr(e.iddia).map(function (r) { return { cid: r.cid, text: r.text, durum: r.durum, kanit: arr(r.kanit).map(function (k) { return k.sid + ":" + k.pid; }) }; }) }; }) }; }))'); };
    var planOzet = function () { return X.ic('imS && imS.P ? JSON.stringify({ oto: imS.P.oto.map(function (p) { return { tur: p.tur, code: p.x && p.x.code, as: p.as != null ? p.as : (p.T && p.T.as != null ? p.T.as : (p.x && p.x.slideIndex)), onay: p.onay ? 1 : 0 }; }), model: imS.P.model.map(function (m) { return { code: m.x.code, as: m.T.as, elId: m.T.elId, parca: m.I.parca, bayt: m.I.bayt, onceMetin: m.I.govde.hedefler[0].metin, red: m.red || null, redNeden: m.redNeden || null, onay: m.onay ? 1 : 0, oneri: m.P ? { tur: m.P.tur, yeni: arr(m.P.hedefler).map(function (h) { return h.replacement_text; }), kanit: arr(m.P.kanit || m.P.evidence).length } : null }; }), elle: imS.P.elle.map(function (x) { return [x.code, x.slideIndex]; }), engel: imS.P.engel, ara: arr(imS.P.ara).length }) : null'); };
    ${op.v2 ? `X.ic('window.ACADIA_BATCH_V2 = 1; 1');` : ''}
    await sakin(); X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(D))}) + '); renderAll(); 1'); await bekle(900); X.ic('ekBagla(deck); 1'); await bekle(700);
    await sakin(); await dur(1500);
    var IZ = 'JSON.stringify([typeof imOtoIs !== "undefined" && imOtoIs ? 1 : 0, typeof fqKos !== "undefined" && fqKos ? 1 : 0, typeof fqIsVar === "function" && fqIsVar(deck) ? 1 : 0, typeof kaliteBusy !== "undefined" && kaliteBusy ? 1 : 0, undoS.length])';
    var stabil = async function () { var once = null; for (var k = 0; k < 120; k++) { var a = X.ic(IZ); if (a === once && /^\\[0,0,0,0,\\d+\\]$/.test(a)) return k; once = a; await bekle(2500); } return 'durulmadi ' + once; };
    var o = {}; R.o = o; o.once = slaytlar(); o.bulgu0 = JSON.parse(bul()); o.undo0 = X.ic('undoS.length'); o.p0 = await probe(); o.inv0 = window.__inv.slice(); o.t0 = Date.now();
    var g = await ac(); o.dlgAcildi = !!(g && g.open); o.stabil1 = await stabil(); await bekle(300); o.bulgu0b = JSON.parse(bul());
    ${op.kontrolHook ? `X.ic('(function () { var q0 = qaListe; window.__q0 = q0; qaListe = function (dd) { var r = q0(dd), ek = [], reg = kyKayit(dd); arr(dd.slides).forEach(function (s) { arr(s.els).forEach(function (e) { arr(e && e.iddia).forEach(function (rr) { if (rr.bayat) return; var x = onSahte("K@" + rr.cid, dd); if (x && x.code !== "KONTROL_CONTRADICTED") ek.push(x); }); }); }); return Object.assign({}, r, { bulgu: r.bulgu.concat(ek) }); }; return 1; })()'); o.kontrolHook = 1; o.bulgu0c = JSON.parse(bul());` : ''} o.oz0 = tx(g.querySelector('[data-im-ozet]'));
    var b = g.querySelector('[data-im-hepsi]'); o.hepsiDugme = !!b;
    if (b) {
      b.click(); await bekle(300); o.plan = JSON.parse(planOzet() || 'null'); o.durum1 = X.ic('imS && imS.durum');
      var gn = g.querySelector('[data-im-gonder]'); o.onayKarti = !!gn; o.onayMetin = tx(g.querySelector('[data-im-onay]'));
      if (${op.planSadece ? 'true' : 'false'}) { o.planSadece = 1; o.plan0 = JSON.parse(planOzet() || 'null'); await kapat(); throw new Error('PLAN_SADECE'); }
      if (gn) { gn.click(); for (var k = 0; k < 4800 && X.ic('imS && imS.durum') !== 'pv'; k++) await bekle(25); await bekle(150); }
      o.mdurum = X.ic('imS ? imS.mdurum || null : null'); o.myedek = X.ic('imS ? !!imS.myedek : null'); o.durum2 = X.ic('imS && imS.durum');
      o.planSon = JSON.parse(planOzet() || 'null'); o.onizMetin = tx(g.querySelector('[data-im-pv]')); o.satirlar = [].slice.call(g.querySelectorAll('[data-im-pv] li')).map(function (li) { return { is: li.getAttribute('data-im-is'), red: li.getAttribute('data-im-red'), onayli: li.hasAttribute('data-im-onayli'), t: tx(li).slice(0, 600) }; });
      o.secimler = [].slice.call(g.querySelectorAll('[data-im-secim]')).map(function (e) { return e.getAttribute('data-im-secim'); });
      var SC = ${JSON.stringify(op.sec == null ? 'hepsi' : op.sec)};
      if (SC !== 'yok') { var sl = [].slice.call(g.querySelectorAll('[data-im-secim]')); sl.forEach(function (e, i) { if (SC === 'hepsi' || (Array.isArray(SC) && SC.indexOf(i) >= 0)) e.click(); }); await bekle(300); }
      var u = g.querySelector('[data-im-uygula]'); o.uyguDisabled = !u || u.disabled; o.once2 = slaytlar();
      if (u && !u.disabled) { u.click(); await bekle(900); }
      o.sure = Date.now() - o.t0; o.sonuc = tx(g.querySelector('[data-im-sonuc]')); o.durum3 = X.ic('imS && imS.durum');
      o.rapor = X.ic('imS && imS.r ? JSON.stringify({ yapilan: arr(imS.r.yapilan).map(function (y) { return typeof y === "string" ? y : (y.msg || y.tur || JSON.stringify(y)).slice(0, 200); }), geriAlinan: imS.r.geriAlinan || 0, cozulmedi: imS.r.cozulmedi || 0, atifKaybi: imS.r.atifKaybi || 0, atlanan: imS.r.atlanan || 0, cozuldu: imS.r.cozuldu != null ? imS.r.cozuldu : null }) : null');
    }
    o.sonra = slaytlar(); o.bulgu1 = JSON.parse(bul()); o.undo1 = X.ic('undoS.length'); o.p1 = await probe(); o.sonInv = window.__inv.slice();
    ${op.geri ? `var gb = d.querySelector('[data-im-geri]'); o.geriDugme = !!gb; if (gb) { gb.click(); await bekle(900); o.geriSonra = slaytlar(); o.undo2 = X.ic('undoS.length'); o.p2 = await probe(); X.ic('redo && redo(); 1'); await bekle(600); o.yinele = slaytlar(); o.undo3 = X.ic('undoS.length'); o.p3 = await probe(); o.invGeri = window.__inv.slice(); }` : ''}
    ${op.kayit ? `var jd = X.ic('JSON.stringify(deck)'); X.ic('deck = JSON.parse(' + JSON.stringify(jd) + '); renderAll(); 1'); await bekle(600); o.yenidenAcildi = slaytlar(); o.bulgu2 = JSON.parse(bul());` : ''}
    ${op.pptx ? PPTX_EV : ''}
    await kapat(); o.hata = window.__hata;`;
  let h0 = sayfa('ok', port, 0, govde); if (BUNDLE && op.pptx) h0 = h0.replace('<pre id="diag"></pre>', '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
  fs.writeFileSync(path.join(W, 'br-' + op.ad + '.html'), h0);
  const sonuc = await new Promise((res, rej) => { execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + op.ad), '--allow-file-access-from-files', '--virtual-time-budget=' + (op.sure || 420000), '--dump-dom', pathToFileURL(path.join(W, 'br-' + op.ad + '.html')).href], { maxBuffer: 128 << 20, timeout: 900000 }, (e, out) => { if (e) return rej(e);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok')); try { res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); } catch (er) { rej(new Error('diag ayrıştırılamadı: ' + er.message)); } }); });
  srv.close(); temizle(); sonuc.say = CTL.say; sonuc.sunucu = CTL.log || []; sonuc.govdeler = CTL.govde || []; sonuc.engel = CTL.engel || 0; sonuc.saglayici = inst.S.say; return sonuc; };
module.exports = { kos, CHROME };
