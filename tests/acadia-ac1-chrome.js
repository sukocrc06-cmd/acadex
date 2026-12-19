/* ==========================================================================
   ACADEX — AC-1 ŞEMA OKUNURLUĞU OPERATÖRÜ · gerçek Chrome (tests/acadia-ac1-chrome.js)  ·  19.12.2026
   Modelsiz yerel operatör (ac1SemaYerlesim): yön belirteci, aralık ayarı ve etiket sarması denenir; kod yeniden sentezlenmez. Burada GERÇEK Mermaid ve gerçek DOM ölçümü:
     C1 gerçek sorunlu şemalar (çok adımlı doğrusal, dallanan, döngülü): DEĞİŞTİ; etkin yazı ≥ +%10; düğüm/ok/metin kümesi birebir aynı; kodun normal biçimi aynı; ağ ve model isteği 0
     C2 zaten okunur şema: ZATEN_UYGUN (hiçbir şey değişmez); C3 sorunlu ama iyileştirilemeyen şema: İYİLEŞTİRİLEMEDİ (başarısız işlem, "uygun" denmez)
     C4 arayüz: düğmeyle aç → yaz → önizleme (yalnız şema) → uygula → geri al birebir; hak sayacı ve ağ günlüğü 0
   Mermaid yerelde aranır (MERMAID_JS ya da bilinen yollar); yoksa ya da Chrome yoksa ATLANDI (geçti sayılmaz).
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
const KOD = {
  dogrusal: 'graph TD\n  A[User submits a research question] --> B[Query is rewritten and expanded]\n  B --> C[Retriever searches the document index]\n  C --> D[Top passages are ranked by relevance]\n  D --> E[Language model drafts an answer from the passages]\n  E --> F[Citation checker verifies each claim]\n  F --> G[Final answer is returned to the user]',
  dallanan: 'graph TD\n  A[Patient presents with symptoms] --> B{Is the screening test positive?}\n  B -->|Yes| C[Order a confirmatory diagnostic test]\n  B -->|No| D[Continue routine screening schedule]\n  C --> E{Is the diagnosis confirmed?}\n  E -->|Yes| F[Start treatment and follow-up]\n  E -->|No| D',
  dongulu: 'graph TD\n  A[Customer reports a problem] --> B[Support triages the ticket]\n  B --> C[Engineers reproduce the issue]\n  C --> D[A fix is developed and reviewed]\n  D --> E[The fix is deployed to production]\n  E --> F[Customer confirms the resolution]\n  F -->|Not resolved| B',
  uygun: 'graph LR\n  A[Input] --> B[Process] --> C[Output]',
  yogun1: 'graph LR\n' + [0, 1, 2, 3, 4].map((k) => [0, 1, 2, 3].map((j) => '  L' + k + 'N' + j + '[Heterogeneity_estimate_' + k + j + ']').join('\n')).join('\n') + '\n' + [0, 1, 2, 3].map((k) => [0, 1, 2, 3].map((j) => [0, 1, 2, 3].map((q) => '  L' + k + 'N' + j + ' --> L' + (k + 1) + 'N' + q).join('\n')).join('\n')).join('\n').replace(/L5N\d/g, 'L4N0'),
  sikisik: ['graph LR'].concat(Array.from({ length: 15 }, (_, i) => '  n' + i + '[Stage ' + (i + 1) + '] --> n' + (i + 1) + '[Stage ' + (i + 2) + ']')).join('\n'),
};
const govde = (kodlar, op) => PRELUDE + `
  await new Promise(function (ok) { var sc = document.createElement('script'); sc.src = ${JSON.stringify(pathToFileURL(MERMAID || '/yok').href)}; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });
  window.mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose', suppressErrorRendering: true });
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(SL)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
  var X = window.__X, K = ${JSON.stringify(kodlar)};
  var ag0 = window.__ag.length, inv0 = window.__inv.length;
  /* asetatı gerçek bir şema asetatı yap: başlık + mmd (LAY.diagram ile aynı kutu 38,140,884×316), çizim ürünün kendi renderMmd'iyle */
  var kur = async function (i, kod) { var svg = await X.ic('renderMmd')(kod); X.ic('(function (i, kod, svg) { var s = deck.slides[i]; s.lay = "diagram"; s.els = s.els.filter(function (e) { return e && e.type === "h"; }).slice(0, 1).concat([{ id: "mm" + i, type: "mmd", x: 38, y: 140, w: 884, h: 316, code: kod, svg: svg }]); renderAll(); })')(i, kod, svg); await bekle(300); return svg.length; };
  /* BAĞIMSIZ ölçüm (ürünün ölçüsünü kullanmaz): svg'yi slaytta olduğu gibi bir kutuya koy; en küçük metin puntosu × ölçek */
  var olc = function (svg, w, h) { var b = d.createElement('div'); b.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + w + 'px;height:' + h + 'px;display:flex;align-items:center;justify-content:center'; b.innerHTML = svg; var sv = b.querySelector('svg'); sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%'); d.body.appendChild(b);
    var vb = sv.getAttribute('viewBox').split(/[ ,]+/).map(Number), sc = Math.min(w / vb[2], h / vb[3]), fs = 99, ts = [];
    [].forEach.call(sv.querySelectorAll('text'), function (t) { var x = (t.textContent || '').replace(/\\s+/g, ''); if (!x) return; ts.push(x); fs = Math.min(fs, parseFloat(getComputedStyle(t).fontSize)); });
    var nd = [].map.call(sv.querySelectorAll('g.node'), function (g) { return g.getBoundingClientRect(); }), cak = 0; for (var i = 0; i < nd.length; i++) for (var j = i + 1; j < nd.length; j++) if (nd[i].left < nd[j].right - 1 && nd[j].left < nd[i].right - 1 && nd[i].top < nd[j].bottom - 1 && nd[j].top < nd[i].bottom - 1) cak++;
    var km = 999; [].forEach.call(sv.querySelectorAll('path.flowchart-link'), function (p) { var L = p.getTotalLength() * sc; if (L > 0 && L < km) km = L; });
    var r = { eff: Math.round(fs * sc * 100) / 100, kmin: Math.round(km * 10) / 10, cak: cak, dugum: nd.length, kenar: sv.querySelectorAll('path.flowchart-link').length, metin: ts.sort().join('|') }; b.remove(); return r; };
  var norm = function (k) { return String(k).replace(/^\\s*%%\\{init[\\s\\S]*?\\}%%\\s*/i, '').replace(/<br\\s*\\/?>/gi, ' ').replace(/^(\\s*(?:graph|flowchart))\\s+(?:TD|TB|LR|RL|BT)/i, '$1').replace(/\\s+/g, ' ').trim(); };
  var ozet = function (i) { return JSON.stringify(X.ic('deck.slides[' + i + ']')); };
  R.mermaid = !!window.mermaid && typeof window.mermaid.render === 'function';
  R.op = {};
  ${op === 'api' ? `
  var adlar = Object.keys(K), sirala = 0;
  for (var a = 0; a < adlar.length; a++) { var ad = adlar[a], i = 1; await kur(i, K[ad]); var s0 = ozet(i), e0 = X.ic('deck.slides[1].els.filter(function (e) { return e.type === "mmd"; })[0]'), olc0 = olc(e0.svg, 884, 316);
    var h = await X.ic('imYoIste')(X.ic('deck'), X.ic('deck.slides[1].id'), { istek: 'Make the diagram easier to read' }); var o = { ad: ad, ham: olc0, red: h.red || null, yerel: h.yerel || 0, ned: X.ic('imYoUygun(deck, deck.slides[1])'), degismedi: ozet(i) === s0 };
    ${process.env.AC1_SVG ? "o.svg0 = e0.svg; if (h.h && h.h.sema) o.svg1 = h.h.sema.svg;" : ''}
    if (h.h && h.h.sema) { var S = h.h.sema, yeniOlc = olc(S.svg, 884, 316); o.sema = { eff0: S.eff0, eff1: S.eff1, cak0: S.cak0, cak1: S.cak1, yon: S.yon, aralik: S.aralik, sar: S.sar }; o.bagimsiz = { eff: yeniOlc.eff, kmin: yeniOlc.kmin, cak: yeniOlc.cak, dugum: yeniOlc.dugum, kenar: yeniOlc.kenar, metinAyni: yeniOlc.metin === olc0.metin, normAyni: norm(S.kod) === norm(S.kodOnce) };
      var pv = X.ic('imYoOnSlayt')(X.ic('deck.slides[1]'), h.h); o.pvHtml = !!pv.html && pv.html.length > 200; o.pvTas = !!pv.tas; o.pvDegismedi = ozet(i) === s0;
      var u0 = X.ic('undoS.length'), r = X.ic('imYoUygula')(X.ic('deck'), h); o.uyg = { ok: !!r.ok, sema: !!r.sema, red: r.red || null, undo: X.ic('undoS.length') - u0, yeniKod: X.ic('deck.slides[1].els.filter(function (e) { return e.type === "mmd"; })[0].code') === S.kod, yeniSvg: X.ic('deck.slides[1].els.filter(function (e) { return e.type === "mmd"; })[0].svg') === S.svg, hakSay: X.ic('deck.yol && deck.yol.ekCagri || 0') };
      X.ic('undo()'); o.geriBirebir = ozet(i) === s0; }
    else if (h.sema) o.bilgi = h.sema;
    R.op[ad] = o; }
  ` : ''}
  ${op === 'ui' ? `
  var ui = async function (ad, istek) { await kur(1, K[ad]); d.querySelector('[data-thumbs] [data-go="1"]').click(); await bekle(500); var o = { ad: ad, once: ozet(1), undo0: X.ic('undoS.length') }; d.querySelector('[data-yo-ac]').click(); await bekle(400); var g = d.querySelector('[data-yo]');
    o.yerelVar = g.querySelector('[data-yo-yerelvar]') ? g.querySelector('[data-yo-yerelvar]').getAttribute('data-yo-yerelvar') : null; o.ipucu = !!g.querySelector('[data-yo-sema-ipucu]'); o.dugme = (g.querySelector('[data-yo-git]') || {}).textContent;
    var ta = g.querySelector('[data-yo-ist]'); if (!ta) { o.durum = 'form'; o.formYok = true; o.deg = []; o.red = null; o.degismedi = ozet(1) === o.once; o.metin = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 400); var kp0 = g.querySelector('[data-yo-x]'); if (kp0) kp0.click(); await bekle(300); return o; } ta.value = istek; ta.dispatchEvent(new Event('input', { bubbles: true })); g.querySelector('[data-yo-git]').click(); o.bekleSema = !!d.querySelector('[data-yo-bekle-sema]') && X.ic('YO.sema') === true;
    for (var k = 0; k < 200; k++) { await bekle(200); if (X.ic('YO && YO.durum') !== 'bekle') break; } g = d.querySelector('[data-yo]'); o.durum = X.ic('YO && YO.durum'); o.red = X.ic('YO && YO.yo && YO.yo.red || null'); o.deg = [].map.call(g.querySelectorAll('[data-yo-deg] li'), function (li) { return li.getAttribute('data-yo-d'); });
    o.punto = g.querySelector('[data-yo-punto]') ? g.querySelector('[data-yo-punto]').getAttribute('data-yo-punto') : null; o.zaten = !!g.querySelector('[data-yo-sema-zaten]'); o.iyilesmedi = !!g.querySelector('[data-yo-sema-iyilesmedi]'); o.metin = (g.textContent || '').replace(/\\s+/g, ' ').slice(0, 700);
    o.degismedi = ozet(1) === o.once; o.ag = window.__ag.length - ag0; o.inv = window.__inv.slice(inv0).filter(function (x) { return !/^sunum-research:ek_(yenile|bagla|onayla|vazgec)$/.test(x); }).length; o.defter = window.__inv.slice(inv0).length - o.inv;      /* AC-3: kayıtlı sunumun pencere açılışı hak DEFTERİNE bakar (ek_yenile; sağlayıcı/model çağırmaz); model/sağlayıcı isteği 0 kalır */
    var u = g.querySelector('[data-yo-uygula]'); if (u) { u.click(); await bekle(900); g = d.querySelector('[data-yo]'); o.sonuc = X.ic('YO && YO.durum'); o.sonucSema = !!g.querySelector('[data-yo-sonuc]') && /şema|diagram/i.test(g.textContent); o.undo1 = X.ic('undoS.length'); o.degisti = ozet(1) !== o.once;
      var gb = g.querySelector('[data-yo-geri]'); if (gb) { gb.click(); await bekle(900); } o.geri = ozet(1) === o.once; o.undo2 = X.ic('undoS.length'); }
    var kp = d.querySelector('[data-yo] [data-yo-x]'); if (kp) kp.click(); await bekle(300); return o; };
  R.ui1 = await ui('dogrusal', 'Şemayı daha okunabilir hale getir'); R.ui2 = await ui('uygun', 'Make the diagram easier to read'); R.ui3 = await ui('yogun1', 'Şemadaki yazı çok küçük, büyüt');
  window.AC1_KAPALI = true; R.ui4 = await ui('dogrusal', 'Şemayı daha okunabilir hale getir'); window.AC1_KAPALI = false;
  ` : ''}
  R.agFark = window.__ag.length - ag0; R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;`;
const kos = (W, sayfa, dosya, port, kodlar, op) => new Promise((res, rej) => { fs.writeFileSync(path.join(W, dosya), sayfa('ok', port, 0, govde(kodlar, op)));
  const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + path.join(W, 'prof-' + dosya), '--allow-file-access-from-files', '--virtual-time-budget=180000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href];
  execFile(CHROME, arg, { maxBuffer: 64 << 20, timeout: 280000 }, (e, out) => { if (e) return rej(e);
    const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); });
const hazir = () => { if (!CHROME || !MERMAID) { console.log('    · ATLANDI (' + (!CHROME ? 'Chrome' : 'Mermaid (MERMAID_JS)') + ' yok) — GEÇTİ sayılmadı'); return false; } return true; };
test('C1 gerçek Mermaid + gerçek DOM: sorunlu şemalar DEĞİŞTİ (etkin yazı ≥ +%10, düğüm/ok/metin birebir, kod normal biçimi aynı), zaten okunur şema ZATEN_UYGUN, sıkışık ama iyileşmeyen şema İYİLEŞTİRİLEMEDİ; ağ ve model isteği 0; uygula → geri al birebir', async () => {
  if (!hazir()) return; const { W, sayfa, temizle } = duzenek({ ink: INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'ac1-c1.html', H.srv.address().port, KOD, 'api'); if (process.env.AC1_DBG) console.log('DBG ' + JSON.stringify(R.op, null, 1).slice(0, 6000));
    assert.equal(R.hata, undefined, 'sayfa betiği hatasız: ' + R.hata); assert.equal(R.mermaid, true, 'Mermaid yüklendi'); assert.equal(R.agFark, 0, 'ağ isteği yok'); assert.deepEqual(R.inv, [], 'model/RPC isteği yok');
    if (process.env.AC1_SVG) { fs.mkdirSync(process.env.AC1_SVG, { recursive: true }); for (const ad of Object.keys(R.op)) { const o = R.op[ad]; fs.writeFileSync(path.join(process.env.AC1_SVG, ad + '-once.svg'), o.svg0 || ''); if (o.svg1) fs.writeFileSync(path.join(process.env.AC1_SVG, ad + '-sonra.svg'), o.svg1); fs.writeFileSync(path.join(process.env.AC1_SVG, ad + '.json'), JSON.stringify({ ham: o.ham, sema: o.sema || null, red: o.red || null, bagimsiz: o.bagimsiz || null })); } }
    for (const ad of ['dogrusal', 'dallanan', 'dongulu']) { const o = R.op[ad]; assert.ok(o.sema, ad + ' → DEĞİŞTİ beklenir: ' + JSON.stringify(o)); assert.ok(o.ham.eff < 12 || o.ham.cak > 0 || o.ham.eff < 20, ad + ' gerçekten sorunlu');
      assert.ok(Math.min(o.bagimsiz.eff, 20) >= Math.min(o.ham.eff, 20) * 1.1 - 0.05, ad + ' bağımsız ölçümle kazanç ≥ %10: ' + o.ham.eff + ' → ' + o.bagimsiz.eff); assert.ok(o.bagimsiz.cak <= o.ham.cak, ad + ' çakışma artmadı');
      assert.equal(o.bagimsiz.dugum, o.ham.dugum); assert.equal(o.bagimsiz.kenar, o.ham.kenar); assert.equal(o.bagimsiz.metinAyni, true, ad + ' metinler birebir'); assert.equal(o.bagimsiz.normAyni, true, ad + ' kod normal biçimi aynı');
      assert.equal(o.degismedi, true, 'öneri üretmek asetatı değiştirmez'); assert.ok(o.pvHtml && !o.pvTas && o.pvDegismedi, 'önizleme çizilir, asetat değişmez'); assert.ok(o.uyg.ok && o.uyg.sema && o.uyg.undo === 1 && o.uyg.yeniKod && o.uyg.yeniSvg, ad + ' uygulama: ' + JSON.stringify(o.uyg)); assert.equal(o.uyg.hakSay, 0, 'hak sayacı değişmez'); assert.equal(o.geriBirebir, true, 'geri al birebir'); }
    const u = R.op.uygun; assert.equal(u.red, 'sema_zaten', 'zaten okunur şema: ' + JSON.stringify(u)); assert.equal(u.degismedi, true); assert.ok(u.bilgi.eff >= 12 && u.bilgi.cak === 0);
    const sk = R.op.sikisik; assert.equal(sk.red, 'sema_iyilesmedi', '16 aşamalı tek satır zincir: en sıkı aralık okları yutar (en kısa ok < 16 px) → kazanç kabul edilmez; "zaten uygun" DENMEZ: ' + JSON.stringify(sk)); assert.equal(sk.degismedi, true); assert.ok(sk.bilgi.eff < 12);
    for (const ad of ['dogrusal', 'dallanan', 'dongulu']) assert.ok(R.op[ad].bagimsiz.kmin >= 16 || R.op[ad].bagimsiz.kmin >= R.op[ad].ham.kmin, ad + ' ok görünürlüğü: en kısa ok ' + R.op[ad].bagimsiz.kmin + ' px');
    const yg = R.op.yogun1; assert.equal(yg.red, 'sema_iyilesmedi', 'sorunlu ama iyileşmeyen şema "zaten uygun" DENMEZ, başarısız işlem: ' + JSON.stringify(yg)); assert.equal(yg.degismedi, true, 'şema olduğu gibi duruyor'); assert.ok(yg.bilgi.eff < 12, 'ölçülen sorun: ' + JSON.stringify(yg.bilgi)); assert.equal(R.op.uygun.red === 'sema_iyilesmedi', false);
    assert.deepEqual(R.hataK, [], 'konsol hatası yok');
  } finally { H.srv.close(); temizle(); } });
test('C4 arayüz: düğmeyle aç → yaz → bekleme "hiçbir şey gönderilmiyor" → önizleme yalnız şema → uygula (tek adım) → geri al birebir; zaten uygun / iyileşmeyen şemada dürüst ileti; kapalı anahtarda operatör yok; ağ ve model 0', async () => {
  if (!hazir()) return; const { W, sayfa, temizle } = duzenek({ ink: INK }); const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { const R = await kos(W, sayfa, 'ac1-c4.html', H.srv.address().port, KOD, 'ui'); if (process.env.AC1_DBG) console.log('DBG ' + JSON.stringify([R.ui1, R.ui2, R.ui3, R.ui4].map((u) => Object.assign({}, u, { once: undefined })), null, 1).slice(0, 7000));
    assert.equal(R.hata, undefined, 'sayfa betiği hatasız: ' + R.hata); const a = R.ui1;
    assert.equal(a.yerelVar, 'sema', 'bilet yokken pencere yerel şema işini sunar: ' + a.metin); assert.equal(a.bekleSema, true, 'bekleme iletisi: hiçbir şey gönderilmiyor'); assert.equal(a.durum, 'pv', a.metin); assert.deepEqual(a.deg, ['sema']); assert.ok(a.degismedi, 'önizleme asetatı değiştirmez');
    const [e0, e1] = a.punto.split('-').map(Number); assert.ok(e1 >= e0 * 1.1, 'yazı ' + a.punto); assert.equal(a.ag, 0); assert.equal(a.inv, 0); assert.equal(a.sonuc, 'sonuc'); assert.ok(a.sonucSema && a.degisti, 'uygulandı: ' + a.sonuc); assert.equal(a.undo1, a.undo0 + 1, 'tek geri al adımı'); assert.equal(a.geri, true, 'geri al birebir');
    const b = R.ui2; assert.equal(b.durum, 'red'); assert.equal(b.red, 'sema_zaten'); assert.equal(b.zaten, true); assert.equal(b.iyilesmedi, false); assert.ok(b.degismedi); assert.ok(!/oluşturulamadı|Could not/.test(b.metin), 'başarısızlık dili yok: ' + b.metin);
    const c = R.ui3; assert.equal(c.durum, 'red'); assert.equal(c.red, 'sema_iyilesmedi'); assert.equal(c.iyilesmedi, true); assert.equal(c.zaten, false, '"zaten uygun" DENMEZ'); assert.ok(c.degismedi); assert.match(c.metin, /okunurluğu düşük|hard to read/);
    const k = R.ui4; assert.ok(!k.bekleSema && k.yerelVar !== 'sema' && k.formYok === true && k.degismedi, 'kapalı anahtar: şema operatörü sunulmaz (bilet yok → form yok): ' + JSON.stringify([k.durum, k.yerelVar, k.metin]));
    assert.deepEqual(R.hataK, [], 'konsol hatası yok');
  } finally { H.srv.close(); temizle(); } });
summary();
