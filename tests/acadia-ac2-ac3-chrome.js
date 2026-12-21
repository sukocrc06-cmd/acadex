/* ==========================================================================
   ACADEX — AC-2 + AC-3 · GERÇEK CHROME: hak yalnız ONAYLI UYGULAMADA düşer, kayıtlı sunumda düzenleme yetkisi kalıcıdır (tests/acadia-ac2-ac3-chrome.js)

   Gerçek acadex-ink.js (Chrome) → yerel HTTP köprüsü → GERÇEK sunum-research işleyicisi (Deno.serve taklidi) → PGlite üstünde GERÇEK göçler (20261215 → 19 → 20).
   Taklit olan yalnız sağlayıcılardır (Gemini/Groq/Tavily); canlı çağrı yok. Her senaryo kendi sunum + defteriyle koşar; sunucu sayacı köprüdeki `probe` ile DB'den okunur.
     S1  önizle + vazgeç → hak aynı, tutma açılır     S2  başarısız öneri (503) → hak aynı     S3  uygulama → tam bir hak düşer, onay sunucuda
     S4  aynı öneriyi tekrar onayla (istemci + sunucu) → ikinci düşüş yok     S5  yerel/modelsiz iş (otomatik onarım) → model isteği 0, hak aynı
     S6  3 saat sonra (EK_MS kaynak mutasyonuyla 1,5 sn; bilet süresi dolmuş) → yenileme, aynı kimlik, kalan hak aynı, düzenleme sürer
     S7  ikinci tarayıcı + sunucu yeniden başlatma (başka işlem örneği): bilet yok → yenileme → hak aynı     S8  eşzamanlı üç tarayıcı → en çok 2 uygulama
     S9  başka kullanıcının sunum/bilet/işlem kimliği ve deftersiz (eski) sunum yetki vermez     S10 bayat önizleme uygulanmaz, hak yok; tutarlılık değişmezi
     S11 sunucu yeniden başlatma     S12 hak 0 → yeni hak oluşmaz     S13 ağ hatası → deste ve hak tutarlı, bekleyen onay sonra gider (tek kez)     S14 geri al / yinele → çağrı yok, hak aynı
   Chrome ya da PGlite yoksa ATLANDI (geçti sayılmaz).
   Çalıştırma: PGLITE_DIR=<@electric-sql/pglite bulunan node_modules> node tests/acadia-ac2-ac3-chrome.js
   ========================================================================== */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const http = require('node:http');
const { makeRunner } = require('./_ts-extract.js');
const K = require('./_ek-kos.js');
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const { U1, U2, SRV_K, gm, gq, hataY, TA, bilgi, sunucu, degis, pg, atla, getP } = K;
const { test, summary } = makeRunner();
const bekleNode = (ms) => new Promise((ok) => setTimeout(ok, ms));
const kyH = new Function(read('js/acadex-ink.js').match(/  var kyHash = function[^\n]+/)[0] + ';return kyHash;')();
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const INKK = read('js/acadex-ink.js').replace(SON, KANCA + SON);
const TA_CH = JSON.stringify({ ok: true, bullets: ['Screening tests can produce false positives, which lead to unnecessary follow-up procedures [1]', 'Overdiagnosis finds conditions that would never cause symptoms in a patient lifetime [2]'], notes: 'Explain why screening has limits even when the tests themselves work well.' });
const UX = (n) => '33333333-3333-4333-8333-' + String(n).padStart(12, '0');      /* her senaryo kendi kullanıcısı: kullanıcı sınırı (6/10 dk) senaryolar arasında karışmaz */
const PIDL = (n) => 'b2b20000-0000-4000-8000-' + String(n).padStart(12, '0');
const sunSatir = async (id, uid, surum) => { await getP().kok("insert into public.presentations(id, user_id, title) values ($1, $2, 'AC chrome')", [id, uid]); await getP().kok('insert into public.presentation_slides(presentation_id, order_index, content) values ($1, 0, $2::jsonb)', [id, JSON.stringify({ surum: surum || 's-1' })]); };
const satirD = async (id) => (await getP().kok('select user_id, harcanan, fiziksel, ops, tut, sunum_id, kalici from public.sunum_ek_bilet where id = $1', [id]))[0] || null;
const probeSatir = async (id) => { const s = await satirD(id); if (!s) return null; const now = Date.now(), tut = s.tut || {}; return { harcanan: s.harcanan, fiziksel: s.fiziksel, ops: s.ops, sunum: s.sunum_id, rezerv: Object.keys(s.ops || {}).filter((k) => (s.ops[k] === 'r' || s.ops[k] === 'p') && Number(tut[k] || 0) > now - 3600000).length }; };

/* deste: gerçek üretimin kaynakları (sunucunun döndürdüğü parça metni) + düşen plan öğesi + bilet (sunumlar tests/sunum-95r4-b02.js ile aynı yapı) */
const H = (id, t) => ({ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 40 });
const desteKur = (j, dbId, bilet) => { const kaynaklar = j.sources.map((s) => { const sid = 'w' + kyH(s.url); return { sid, n: s.id, kid: s.id, tur: 'web', url: s.url, baslik: s.title, site: s.site, tarih: s.date, erisim: '2026', apa: 'APA ' + s.id, ref: null, kalite: { guvenilir: true, sendika: null },
    parca: (s.parca || []).map((p) => ({ pid: 'p' + kyH(sid + '|' + p.metin), metin: p.metin, yer: null, tur: 'pasaj' })) }; });
  const L = (id, t, b) => ({ id, lay: 'list', v: 0, notes: 'This slide explains ' + t.toLowerCase() + ' for the audience in plain words.', els: [H(id, t), { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] });
  const S = [{ id: 'k', lay: 'cover', notes: '', els: [H('k', 'Medical screening')] },
    L('m2', 'Organised programmes', ['Organised screening programmes invite people at regular intervals [2]', 'Programmes need trained staff']),
    L('m3', 'Sensitivity defined', ['Sensitivity is the share of sick people who test positive', 'High sensitivity rules disease out when negative']),
    { id: 'kc', lay: 'refs', notes: '', els: [H('kc', 'References'), { id: 'kcu', type: 'ul', text: '[1] APA 1\n[2] APA 2', x: 70, y: 150, w: 820, h: 340, size: 18 }] },
    { id: 'son', lay: 'end', notes: '', els: [H('son', 'Thank you')] }];
  const y = { k: 'research', tam: 1, istek: S.length + 1, uret: S.map((s) => String(s.id)), dusen: j.engine.sayi.dusen };
  if (bilet) y.ekBilet = j.engine.ek;
  return { id: 'd-ac23', dbId, title: 'Medical screening', lang: 'en', cur: 0, kaynaklar, slides: S, yol: y }; };

/* köprü: sayfa → işleyici örneği (iç sunucu), kontrol uçları (probe/mod/ag/son) */
const kopruKur = (INST, KIP) => {
  const CTL = { ag: [], son: null, say: {} };
  const srv = http.createServer((req, res) => { let b = ''; req.setEncoding('utf8'); req.on('data', (c) => { b += c; }); req.on('end', async () => {
    res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end();
    let g = null; try { g = JSON.parse(b); } catch (e) { g = null; } if (!g) return res.end('{}');
    const yaz = (st, j) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ st, j })); };
    if (g.ctl) { if (g.ctl === 'probe') return yaz(200, await probeSatir(g.id)); if (g.ctl === 'mod') { KIP.mod = g.mod; return yaz(200, { mod: KIP.mod }); } if (g.ctl === 'ag') { CTL.ag = g.actions || []; return yaz(200, { ag: CTL.ag }); } if (g.ctl === 'zorla') { CTL.zorla = g.durum || null; return yaz(200, { zorla: CTL.zorla }); } if (g.ctl === 'son') return yaz(200, CTL.son); return yaz(400, null); }
    const act = String(g.g && g.g.action || '?'); CTL.say[act] = (CTL.say[act] || 0) + 1;
    if (CTL.ag.includes(act)) { req.socket.destroy(); return; }
    if (act === 'ek_onayla' && CTL.zorla) return yaz(200, { v: 1, durum: CTL.zorla, rid: 'zorla', hak: 1, kalan: 1, fiziksel: 1 });      /* AC-4A kapanış S15: sunucu onayı kabul etmedi (kapasite/süre) */      /* ağ kesintisi: istek sunucuya hiç ulaşmaz */
    const S = INST[g.inst || 'A']; const r = await S.bir(g.uid, g.g); if (r.j && r.j.onay) CTL.son = r.j.onay; return yaz(r.status, r.j); }); });
  return { srv, CTL };
};

/* sayfa betiği: ortak yardımcılar + senaryo gövdesi */
const govde = (port, uid, inst, D, LID, faz) => `var X = window.__X, port = ${port}, LID = ${JSON.stringify(LID)};
  var xhr = function (body) { return new Promise(function (res) { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:' + port + '/'); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { res(JSON.parse(x.responseText)); }; x.onerror = function () { res({ st: 0, j: null }); }; x.send(JSON.stringify(body)); }); };
  window.__inv = [];
  window.supabaseClient.functions.invoke = function (name, opt) { if (name !== 'sunum-research') return Promise.resolve({ data: null, error: new Error('yok') }); var bd = (opt && opt.body) || {}; window.__inv.push(bd.action || 'research');
    return xhr({ uid: ${JSON.stringify(uid)}, inst: ${JSON.stringify(inst)}, g: bd }).then(function (r) { return r.st >= 200 && r.st < 300 ? { data: r.j, error: null } : { data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError', context: { status: r.st || 503 } }) }; }); };
  var ctl = function (o) { return xhr(Object.assign({ ctl: o.ctl }, o)).then(function (r) { return r.j; }); }, probe = function () { return ctl({ ctl: 'probe', id: LID }); };
  var MODEL = ['asetat_uret', 'toplu_onar', 'kanit_ara', 'icerik_onar', 'iddia_dogrula', 'sohbet_duzenle', 'final_qa', 'plan', 'research'];
  var modelSay = function () { return window.__inv.filter(function (a) { return MODEL.indexOf(a) >= 0; }).length; };
  var acik = false;
  var tikEk = async function () { if (!acik) { X.ic('openAudit(); 1'); acik = true; await bekle(400); } else { X.ic('imPaint && imPaint(); 1'); await bekle(200); }
    var b = document.querySelector('[data-im-ek="0"]'); if (!b) return { dugme: null };
    b.click(); for (var k = 0; k < 240 && !document.querySelector('[data-im-ek-pv], [data-im-ek-red]'); k++) await bekle(50);
    var rd = document.querySelector('[data-im-ek-red]'); return { dugme: b.textContent, pv: !!document.querySelector('[data-im-ek-pv]'), red: rd ? rd.getAttribute('data-im-ek-red') : null }; };
  var bitene = async function (kosul, ms) { for (var k = 0; k < (ms || 6000) / 50 && !X.ic(kosul); k++) await bekle(50); await bekle(150); };
  var uygula = async function () { var u = document.querySelector('[data-im-yo-uygula]'); if (!u) return false; u.click(); await bekle(500); await bitene('!(deck.yol.ekBekle && deck.yol.ekBekle.length)', 8000); return true; };
  var hak = function () { return X.ic('deck.yol.ekHak'); }, n = function () { return X.ic('deck.slides.length'); };
  await sakin(); X.ic('deck = JSON.parse(' + JSON.stringify(${JSON.stringify(JSON.stringify(D))}) + '); renderAll(); 1'); await bekle(600);
  var o = { faz: ${JSON.stringify(faz)} }; R.o = o; var yerel = async function () { X.ic('imOtoBasla(deck); 1'); for (var k = 0; k < 600 && X.ic('imOtoIs'); k++) await bekle(50); await bekle(300); };
  ${FAZ[faz]}
  o.sonInv = window.__inv.slice(); R.o = o;`;

const FAZ = {
  /* S1–S5 + S14: aynı defterde sırayla */
  g1: `await yerel(); o.invOto = modelSay(); o.n0 = n();
  X.ic('ekBagla(deck); 1'); await bekle(600); o.p0 = await probe();
  o.t1 = await tikEk(); o.p1 = await probe(); var vz = document.querySelector('[data-im-vazgec]'); if (vz) vz.click(); await bekle(700); o.p1b = await probe(); o.hak1 = hak();
  await ctl({ ctl: 'mod', mod: '503' }); o.t2 = await tikEk(); o.p2 = await probe(); o.hak2 = hak(); await ctl({ ctl: 'mod', mod: 'ok' });
  o.t3 = await tikEk(); o.p3a = await probe(); o.uyg = await uygula(); o.p3 = await probe(); o.hak3 = hak(); o.n3 = n(); o.bekle3 = X.ic('(deck.yol.ekBekle || []).length'); o.son = await ctl({ ctl: 'son' });
  var inv0 = window.__inv.length; X.ic('ekOnayla(deck, ' + JSON.stringify(o.son) + '); 1'); await bekle(500); o.tekrarIst = window.__inv.length - inv0; o.p4 = await probe();
  inv0 = window.__inv.length; await yerel(); o.yerelIst = window.__inv.slice(inv0).filter(function (a) { return a !== 'ek_yenile'; }); o.p5 = await probe(); o.n5 = n();
  inv0 = window.__inv.length; var adim = X.ic('undoS.length'), n6 = n(); for (var i = 0; i < adim; i++) X.ic('undo(); 1'); o.n6 = n(); for (var j = 0; j < adim; j++) X.ic('redo(); 1'); o.n7 = n(); await bekle(400);
  o.uIst = window.__inv.length - inv0; o.p6 = await probe(); o.adim = adim; o.hak6 = hak();
  o.teslim = X.ic('JSON.stringify(typeof teslimOzet === "function" ? teslimOzet(deck) : null)'); o.html = X.ic('deck.slides.map(slideHTML).join(" ")'); o.yoHak = X.ic('imYoKalanHak(deck)');`,
  /* S6: süresi dolmuş bilet (3 sa sonrası) → ek_yenile → uygula */
  g2: `X.ic('ekBagla(deck); 1'); await bekle(400); o.bilet0 = X.ic('ekBiletDurum(deck.yol)'); o.p0 = await probe(); o.t = await tikEk(); o.inv1 = window.__inv.slice(); o.gec = X.ic('JSON.stringify({ yok: !!ekGecD(deck).yok, red: ekGecD(deck).red || null, yenilenebilir: ekYenilenebilir(deck) })'); o.yenile = window.__inv.filter(function (a) { return a === 'ek_yenile'; }).length; o.p1 = await probe();
  o.uyg = await uygula(); o.p2 = await probe(); o.hak = hak(); o.n = n(); o.bilet1 = X.ic('ekBiletDurum(deck.yol)'); o.yoHak = X.ic('imYoKalanHak(deck)');`,
  /* S7/S11: bilet yok (hesaptan açılmış), başka işlem örneği; açılışta yenile, kalan hak, sonra uygula */
  g3: `X.ic('ekAcilis(deck); 1'); await bekle(1200); o.yenile = window.__inv.filter(function (a) { return a === 'ek_yenile'; }).length; o.hakAcilis = hak(); o.yoHak0 = X.ic('imYoKalanHak(deck)'); o.biletVar = !!X.ic('deck.yol.ekBilet'); o.p0 = await probe();
  o.t = await tikEk(); o.uyg = await uygula(); o.p1 = await probe(); o.hak1 = hak(); o.n = n();`,
  /* S12: hak 0 → açılışta yenile; yeni hak yok, düğme yok, model isteği yok */
  g4: `X.ic('ekAcilis(deck); 1'); await bekle(1200); o.hakAcilis = hak(); o.p0 = await probe(); o.t = await tikEk(); o.p1 = await probe(); o.modelIst = modelSay(); o.yoHak = X.ic('imYoKalanHak(deck)');`,
  /* S8: eşzamanlı tarayıcılar: önizle + uygula */
  g5: `await bekle(Math.floor(Math.random() * 120)); o.t = await tikEk(); o.uyg = o.t.pv ? await uygula() : false; o.hak = hak(); o.n = n(); o.p = await probe();`,
  /* S9: başka kullanıcı / deftersiz */
  g6: `X.ic('ekAcilis(deck); 1'); await bekle(1000); o.yok = X.ic('!!(ekGecD(deck).yok)'); o.t = await tikEk(); o.modelIst = modelSay(); o.p = await probe();
  var yen = await xhr({ uid: ${JSON.stringify(U2)}, inst: 'A', g: { action: 'ek_yenile', v: 1, sunum: X.ic('deck.dbId') } }); o.yenKim = yen.j && yen.j.durum;`,
  /* S10: bayat önizleme */
  g7: `await yerel(); X.ic('ekBagla(deck); 1'); await bekle(500); o.t = await tikEk(); o.p1 = await probe(); var on = X.ic('imS && imS.yo && imS.yo.h && imS.yo.h.onay || null'); o.onVar = !!on; var n0 = n();
  if (on) X.ic('(function () { var on = imS.yo.h.onay; on.t = Date.now() - 56 * 60 * 1000; })()'); o.uyg = await uygula(); await bekle(900); o.p2 = await probe(); o.n0 = n0; o.n1 = n(); o.hak = hak();`,
  /* S10b: elle düzenleme sonrası: değişmez harcanan === (asetat eklendi ? 1 : 0) */
  g8: `await yerel(); X.ic('ekBagla(deck); 1'); await bekle(500); o.t = await tikEk(); var n0 = n(); X.ic('(function () { deck.slides[1].els[1].text = "Edited by the student after the preview"; })()'); o.uyg = await uygula(); await bekle(900);
  o.p = await probe(); o.n0 = n0; o.n1 = n(); o.eklendi = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; }).length');`,
  /* S13: ağ hatası: onay gitmez, bekleyen kalır, sonra gider */
  g9: `await yerel(); X.ic('ekBagla(deck); 1'); await bekle(500); await ctl({ ctl: 'ag', actions: ['ek_onayla'] }); o.t = await tikEk(); var u = document.querySelector('[data-im-yo-uygula]'); if (u) u.click(); await bekle(1500);
  o.p1 = await probe(); o.eklendi = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; }).length'); o.bekle = X.ic('(deck.yol.ekBekle || []).length'); o.teslim = X.ic('JSON.stringify(typeof teslimOzet === "function" ? teslimOzet(deck) : null)'); o.hak1 = hak();
  await ctl({ ctl: 'ag', actions: [] }); window.dispatchEvent(new Event('online')); await bitene('!(deck.yol.ekBekle && deck.yol.ekBekle.length)', 8000); o.p2 = await probe(); o.bekle2 = X.ic('(deck.yol.ekBekle || []).length'); o.hak2 = hak();
  window.dispatchEvent(new Event('online')); await bekle(900); o.p3 = await probe();`,
  /* S15 (AC-4A kapanış): onay gecersiz → içerik kalır (uygulanmış), bekleyen onay SİLİNMEZ (uzlaşma), panelde dürüst iletişim; hak sayacı istemcide değişmez; Böyle kalsın = yerel onay */
  g10: `await yerel(); X.ic('ekBagla(deck); 1'); await bekle(500); await ctl({ ctl: 'zorla', durum: 'gecersiz' }); o.t = await tikEk(); o.hakOnce = hak(); var u = document.querySelector('[data-im-yo-uygula]'); if (u) u.click(); await bekle(1500);
  await bitene('(deck.yol.ekBekle || []).some(function (z) { return z.red; })', 8000); o.eklendi = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; }).length'); o.bekle = X.ic('(deck.yol.ekBekle || []).length'); o.red = X.ic('(deck.yol.ekBekle || []).map(function (z) { return z.red || ""; }).join(",")');
  o.teslim = X.ic('JSON.stringify(typeof teslimOzet === "function" ? teslimOzet(deck) : null)'); o.p1 = await probe(); o.hak1 = hak(); o.invOnay = window.__inv.filter(function (a) { return a === 'ek_onayla'; }).length;
  X.ic('imPaint && imPaint(); 1'); await bekle(300); var uz = document.querySelector('[data-im-ekuz]'); o.uzVar = !!uz; o.uzMetin = uz ? uz.textContent.replace(/\\s+/g, ' ').slice(0, 300) : ''; o.geriDugme = !!document.querySelector('[data-im-ekgeri]');
  window.dispatchEvent(new Event('online')); await bekle(900); o.invOnay2 = window.__inv.filter(function (a) { return a === 'ek_onayla'; }).length;      /* uzlaşma bekleyeni yeniden GÖNDERİLMEZ */
  var gd = document.querySelector('[data-im-ekgeri]'); if (gd) { gd.click(); await bekle(600); } o.gerideSonra = X.ic('deck.slides.filter(function (s) { return s.plan && s.plan.id === "p2"; }).length'); o.bekle3 = X.ic('(deck.yol.ekBekle || []).length'); o.uzVar3 = !!document.querySelector('[data-im-ekuz]'); o.p2 = await probe();`,
};

const calistir = async (Z, kip, port, uid, inst, D, LID, faz) => {
  const sayfa = Z.sayfa('ok', 1, 0, govde(port, uid, inst, D, LID, faz));
  const r = await Z.kos('ac23-' + faz + '.html', 'p' + Math.random().toString(36).slice(2, 8), sayfa, ['--virtual-time-budget=240000']);
  assert.ok(!r.hata, faz + ': ' + r.hata + ' · kısmi sonuç: ' + JSON.stringify(r.o).slice(0, 900)); return r.o; };

const TAY2 = (j, bilet) => Object.assign(K.TAY(j, { ek2: 1 }), { bilet });
const ortam = async () => {
  if (!CHROME) { console.log('  ATLANDI  AC-2/AC-3 Chrome testleri: gerçek Chrome yok. Bu testler GEÇTİ sayılmadı.'); return null; }
  if (!(await pg())) { atla('AC-2/AC-3 Chrome'); return null; }
  for (let i = 1; i <= 12; i++) await getP().kok('insert into auth.users(id) values ($1) on conflict do nothing', [UX(i)]);
  const KIP = { mod: 'ok' }, gem = () => (KIP.mod === 'ok' ? gm(TA_CH) : KIP.mod === '503' ? hataY(503) : gm('{"ok":false}')), grq = () => (KIP.mod === 'ok' ? gq(TA_CH) : KIP.mod === '503' ? hataY(503) : gq('{"ok":false}'));
  const hizli = degis(SRV_K, 'EK_MS = 3 * 3600_000', 'EK_MS = 1500');
  const INST = { A: sunucu({ ornek: 'e1e1e1e1e1e1e1e1', gemini: gem, groq: grq }), B: sunucu({ ornek: 'e2e2e2e2e2e2e2e2', gemini: gem, groq: grq }), AH: sunucu({ ornek: 'e3e3e3e3e3e3e3e3', kaynak: hizli, gemini: gem, groq: grq }) };
  const KO = kopruKur(INST, KIP); await new Promise((ok) => KO.srv.listen(0, '127.0.0.1', ok)); return { KIP, INST, KO, port: KO.srv.address().port, kapat: () => KO.srv.close() };
};
let ORT = undefined; const ort = async () => { if (ORT === undefined) ORT = await ortam(); return ORT; };
const yeniDefter = async (O, ad, uid, pidN, ek) => { const j = await O.INST[ad].uret(uid), b = bilgi(j), pid = PIDL(pidN); await sunSatir(pid, uid); const r = await O.INST[ad].bir(uid, { action: 'ek_bagla', v: 1, bilet: j.engine.ek, sunum: pid }); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); void ek; return { j, id: b.id, pid }; };

test('S1–S5 + S14 (tek defter, sırayla): önizle-vazgeç hak aynı · başarısız öneri hak aynı · uygulama tam bir hak · aynı öneri tekrar = ikinci düşüş yok · yerel iş model 0 · geri al/yinele çağrı yok', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(1), 1), D = desteKur(L.j, L.pid, true); const o = await calistir(Z, O.KIP, O.port, UX(1), 'A', D, L.id, 'g1');
    assert.equal(o.invOto, 0, 'yerel otomatik onarım model isteği atmadı (S5)'); assert.deepEqual([o.p0.sunum, o.p0.harcanan, o.p0.rezerv], [L.pid, 0, 0], 'istemci ek_bagla ile defteri sunuma bağladı');
    assert.ok(o.t1.pv, 'öneri önizlemesi geldi: ' + JSON.stringify(o.t1)); assert.deepEqual([o.p1.harcanan, o.p1.rezerv], [0, 1], 'önizleme hakkı TUTAR, harcamaz'); assert.deepEqual([o.p1b.harcanan, o.p1b.rezerv], [0, 0], 'S1: vazgeçince tutma açıldı, hak aynı'); assert.equal(o.hak1, 2, 'S1: öğrenciye görünen hak 2');
    assert.ok(o.t2.red, 'S2: başarısız öneri: ' + JSON.stringify(o.t2)); assert.deepEqual([o.p2.harcanan, o.p2.rezerv], [0, 0], 'S2: hata hak harcamadı, tutma bırakmadı'); assert.ok(o.p2.fiziksel > o.p1.fiziksel, 'fiziksel sağlayıcı çağrısı AYRI sayılır (iade yok)');
    assert.ok(o.t3.pv && o.uyg, 'S3: uygulandı'); assert.deepEqual([o.p3a.harcanan, o.p3a.rezerv], [0, 1], 'uygulamadan önce hak düşmemişti'); assert.deepEqual([o.p3.harcanan, o.p3.rezerv], [1, 0], 'S3: uygulamada TAM BİR hak düştü'); assert.equal(o.hak3, 1); assert.equal(o.n3, o.n0 + 1, 'asetat eklendi'); assert.equal(o.bekle3, 0, 'onay gitti, bekleyen yok');
    assert.equal(o.tekrarIst, 0, 'S4: istemci aynı öneriyi ikinci kez onaylamaz (istek yok)'); assert.equal(o.p4.harcanan, 1);
    assert.deepEqual(o.yerelIst, [], 'S5: yerel/modelsiz iş sunucuya (ek_yenile dışında) hiçbir şey göndermedi: ' + JSON.stringify(o.yerelIst)); assert.equal(o.p5.harcanan, 1); assert.equal(o.n5, o.n3);
    assert.ok(o.adim >= 1, 'geri alınacak adım var'); assert.equal(o.uIst, 0, 'S14: geri al/yinele sunucuya istek atmadı'); assert.equal(o.p6.harcanan, 1, 'S14: geri al/yinele hakkı değiştirmedi'); assert.equal(o.n7, o.n3, 'yinele aynı duruma döndü'); assert.ok(o.n6 < o.n3, 'geri al asetatı kaldırdı');
    assert.ok(!/ekBilet|"sig"/.test(o.html) && !new RegExp(o.son.op).test(o.html), 'PDF/ekran HTML\'inde bilet/işlem kimliği yok'); assert.ok(o.yoHak === 1, 'pencerede kalan hak 1: ' + o.yoHak);
    assert.ok(!o.teslim.includes(L.j.engine.ek.sig) && !o.teslim.includes(o.son.op), 'kayıt özeti (teslim) bileti ve işlem kimliğini taşımaz'); 
    /* sunucu tarafı tekrar: aynı önerinin ikinci onayı */ const Z2 = await O.INST.B.bir(UX(1), { action: 'ek_onayla', v: 1, id: L.id, op: o.son.op }); assert.deepEqual([Z2.j.durum, Z2.j.hak], ['zaten', 1], 'S4: sunucu aynı öneriyi tekrar onaylayınca zaten'); assert.equal((await probeSatir(L.id)).harcanan, 1);
  } finally { Z.temizle(); } });

test('S6 üç saat sonra (EK_MS kaynak mutasyonuyla 1,5 sn): süresi dolmuş biletle devam — ek_yenile aynı kimlik, hak aynı, düzenleme sürer; yenileme hak üretmez', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'AH', UX(2), 2), D = desteKur(L.j, L.pid, true); await bekleNode(1900);
    const o = await calistir(Z, O.KIP, O.port, UX(2), 'A', D, L.id, 'g2');      /* eski bilet AH'ta (1,5 sn) üretildi; yenileme/öneri A'da (başka işlem örneği, 3 sa): sanal saat 1,5 sn'lik yenilenmiş bileti de bozar */
    assert.equal(o.bilet0, 'sure', 'bilet süresi dolmuş'); assert.ok(o.t.pv, 'süresi dolmuş biletle de önizleme geldi (otomatik yenileme): ' + JSON.stringify(o)); assert.ok(o.yenile >= 1, 'ek_yenile gönderildi'); assert.deepEqual([o.p0.harcanan, o.p1.rezerv], [0, 1]);
    assert.ok(o.uyg); assert.deepEqual([o.p2.harcanan, o.p2.rezerv], [1, 0], 'uygulama tam bir hak'); assert.equal(o.hak, 1); assert.equal(o.yoHak, 1);
    const ek2 = await O.INST.A.bir(UX(2), { action: 'ek_yenile', v: 1, sunum: L.pid }); assert.deepEqual([ek2.j.durum, ek2.j.id, ek2.j.hak], ['tamam', L.id, 1], 'yeniden yenileme hak üretmez');
  } finally { Z.temizle(); } });

test('S7 + S11 ikinci tarayıcı + sunucu yeniden başlatma: bilet yok → açılışta yenile → kalan hak aynı; başka işlem örneğiyle uygulanır; hak 0 olunca yeni hak oluşmaz (S12), düğme/model isteği yok', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(3), 3), D = desteKur(L.j, L.pid, false);
    /* birinci tarayıcı (örnek A) bir hakkı kullandı */ const r1 = await O.INST.A.bir(UX(3), K.TAY(L.j, { ek2: 1 })); assert.equal(r1.j.hak, 'tutuldu'); assert.equal((await O.INST.A.bir(UX(3), { action: 'ek_onayla', v: 1, id: L.id, op: r1.j.onay.op })).j.hak, 1);
    const o = await calistir(Z, O.KIP, O.port, UX(3), 'B', D, L.id, 'g3');
    assert.ok(o.yenile >= 1 && o.biletVar, 'S7: bilet yokken açılışta defterden yenilendi'); assert.equal(o.hakAcilis, 1, 'S7: ikinci tarayıcıda kalan hak AYNI (1)'); assert.equal(o.yoHak0, 1); assert.equal(o.p0.harcanan, 1, 'açılış hak harcamadı/üretmedi');
    assert.ok(o.t.pv && o.uyg, 'S11: başka işlem örneğiyle (yeniden başlatma) öneri alındı ve uygulandı: ' + JSON.stringify(o.t)); assert.deepEqual([o.p1.harcanan, o.p1.rezerv], [2, 0]); assert.equal(o.hak1, 0);
    const Z0 = duzenek({ ink: INKK }); let o0; try { o0 = await calistir(Z0, O.KIP, O.port, UX(3), 'A', D, L.id, 'g4'); } finally { Z0.temizle(); }
    assert.equal(o0.hakAcilis, 0, 'S12: hak 0 görünür'); assert.deepEqual([o0.p0.harcanan, o0.p1.harcanan, o0.p1.rezerv], [2, 2, 0], 'S12: yeniden açma/yenileme yeni hak üretmedi'); assert.equal(o0.t.dugme, null, 'hak 0: eksik bölüm düğmesi yok'); assert.equal(o0.modelIst, 0); assert.equal(o0.yoHak, 0);
    const yy = await O.INST.A.bir(UX(3), { action: 'ek_yenile', v: 1, sunum: L.pid }); const zz = await O.INST.B.bir(UX(3), TAY2(L.j, yy.j.bilet)); assert.deepEqual([zz.j.durum, zz.j.hakKalan], ['butce', 0], 'hak 0: sunucu yeni öneri vermez');
  } finally { Z.temizle(); } });

test('S8 eşzamanlılık: aynı defterde üç tarayıcı aynı anda önizle + uygula → en çok 2 uygulama, harcanan = uygulananlar, tutma kalmaz', async () => {
  const O = await ort(); if (!O) return;
  const L = await yeniDefter(O, 'A', UX(4), 4), D = desteKur(L.j, L.pid, true), Zs = [duzenek({ ink: INKK }), duzenek({ ink: INKK }), duzenek({ ink: INKK })];
  try { const rs = await Promise.all(Zs.map((Z, i) => calistir(Z, O.KIP, O.port, UX(4), i === 1 ? 'B' : 'A', D, L.id, 'g5'))); const uyg = rs.filter((r) => r.uyg).length, pv = rs.filter((r) => r.t && r.t.pv).length;
    assert.ok(pv <= 2 && uyg <= 2 && uyg >= 1, 'önizleme ' + pv + ', uygulama ' + uyg + ': ' + JSON.stringify(rs.map((r) => [r.t && r.t.pv, r.t && r.t.red, r.uyg])));
    const p = await probeSatir(L.id); assert.deepEqual([p.harcanan, p.rezerv], [uyg, 0], 'hak aşılmadı, tutma kalmadı (uygulanmayan önizlemeler de bırakıldı: sayfa kapanışında bırakılmayanlar 60 dk sonra düşer)');
  } catch (e) { const p = await probeSatir(L.id); if (p && p.rezerv > 0) console.log('        not: kapatılmayan önizleme tutması (60 dk sonra düşer): ' + JSON.stringify(p)); throw e; } finally { Zs.forEach((Z) => Z.temizle()); } });

test('S9 yetki sınırı: başka kullanıcı (U2) UX(5)\'in bileti/sunumu/işlemiyle hiçbir şey yapamaz; deftersiz (eski) sunuma hak uydurulmaz, yerel yollar çalışır; model çağrısı yok', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(5), 5); const r = await O.INST.A.bir(UX(5), K.TAY(L.j, { ek2: 1 })); assert.equal(r.j.hak, 'tutuldu'); const g0 = O.INST.A.S.say.g + O.INST.A.S.say.q;
    const D1 = desteKur(L.j, L.pid, true), oA = await calistir(Z, O.KIP, O.port, U2, 'A', D1, L.id, 'g6');
    assert.ok(oA.t.dugme === null || oA.t.red, 'U2 başkasının bileti/sunumuyla öneri alamaz: ' + JSON.stringify(oA.t)); assert.equal(O.INST.A.S.say.g + O.INST.A.S.say.q, g0, 'sağlayıcı çağrısı yok'); assert.equal(oA.yenKim, 'kayit_yok', 'başka kullanıcı defteri yenileyemez');
    for (const eylem of ['ek_onayla', 'ek_vazgec']) { const x = await O.INST.A.bir(U2, { action: eylem, v: 1, id: L.id, op: r.j.onay.op }); assert.ok(!['tamam', 'zaten'].includes(x.j.durum), eylem + ' U2: ' + x.j.durum); const y = await O.INST.A.bir(U2, { action: eylem, v: 1, bilet: L.j.engine.ek, op: r.j.onay.op }); assert.ok(!['tamam', 'zaten'].includes(y.j.durum), eylem + ' U2 + bilet: ' + y.j.durum); }
    assert.deepEqual([(await probeSatir(L.id)).harcanan, (await probeSatir(L.id)).ops[r.j.onay.op]], [0, 'p'], 'saldırı sayaç/durumu değiştirmedi');
    /* deftersiz (eski) sunum: sahibi UX(5) ama ledger yok */ const PE = PIDL(6); await sunSatir(PE, UX(5)); const DE = desteKur(L.j, PE, false); const Z2 = duzenek({ ink: INKK }); const oE = await calistir(Z2, O.KIP, O.port, UX(5), 'A', DE, PE, 'g6'); Z2.temizle();
    assert.equal(oE.yok, true, 'deftersiz sunum: kayit_yok işaretlendi'); assert.equal(oE.t.dugme, null, 'model destekli düğme yok'); assert.equal(oE.modelIst, 0); assert.equal(oE.p, null, 'sunum için defter uydurulmadı'); assert.equal((await getP().kok('select count(*)::int as c from public.sunum_ek_bilet where sunum_id = $1', [PE]))[0].c, 0, 'eski sunuma hak/defter oluşmadı');
  } finally { Z.temizle(); } });

test('S10 bayat önizleme: 55 dk\'dan eski öneri uygulanmaz ve hak düşmez, tutma bırakılır; elle düzenleme sonrası değişmez: harcanan = (asetat eklendi ? 1 : 0)', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK }), Z2 = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(6), 7), D = desteKur(L.j, L.pid, true), o = await calistir(Z, O.KIP, O.port, UX(6), 'A', D, L.id, 'g7');
    assert.ok(o.t.pv && o.onVar, 'önizleme açık'); assert.equal(o.p1.rezerv, 1); assert.equal(o.n1, o.n0, 'bayat öneri deste değiştirmedi'); assert.deepEqual([o.p2.harcanan, o.p2.rezerv], [0, 0], 'bayat öneri hak harcamadı, tutma bırakıldı');
    const L2 = await yeniDefter(O, 'A', UX(7), 8), o2 = await calistir(Z2, O.KIP, O.port, UX(7), 'A', desteKur(L2.j, L2.pid, true), L2.id, 'g8');
    assert.equal(o2.p.harcanan, o2.eklendi ? 1 : 0, 'değişmez: uygulama yalnızca asetat gerçekten eklendiyse hak düşürür ' + JSON.stringify([o2.p, o2.eklendi, o2.n0, o2.n1]));
  } finally { Z.temizle(); Z2.temizle(); } });

test('S13 ağ hatası: onay gönderilemezse deste uygulanmış kalır, hak DÜŞMEZ ama bekleyen onay saklanır (kayda taşınır); ağ gelince tek kez gider; ikinci online olayı ikinci düşüş yapmaz', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(8), 9), D = desteKur(L.j, L.pid, true), o = await calistir(Z, O.KIP, O.port, UX(8), 'A', D, L.id, 'g9');
    assert.equal(o.eklendi, 1, 'içerik uygulandı (deste tutarlı)'); assert.deepEqual([o.p1.harcanan, o.p1.rezerv], [0, 1], 'onay ulaşmadı: hak henüz düşmedi (tutma duruyor)'); assert.equal(o.bekle, 1, 'bekleyen onay kuyrukta'); assert.match(o.teslim, /"bekle"/, 'bekleyen onay kayda (teslim özeti) taşınır: ' + o.teslim);
    assert.deepEqual([o.p2.harcanan, o.p2.rezerv], [1, 0], 'ağ gelince onay gitti: tam bir hak'); assert.equal(o.bekle2, 0); assert.equal(o.hak2, 1); assert.equal(o.p3.harcanan, 1, 'ikinci online olayı ikinci düşüş yapmadı');
  } finally { Z.temizle(); O.KO.CTL.ag = []; } });

/* Mutasyon: testin kendisi ısırır mı? (1) vazgeçme gönderilmezse terk edilen önizleme hakkı tutmada bırakır → S1 denetimi düşer; (2) bilet yenileme kapatılırsa süresi dolmuş biletle devam edilemez → S6 denetimi düşer */
test('M mutasyon: istemcide ek_vazgec kalkarsa S1\'in "vazgeçince tutma açılır" denetimi düşer; ek_yenile kalkarsa S6\'nın "süresi dolmuş biletle devam" denetimi düşer', async () => {
  const O = await ort(); if (!O) return;
  const m1 = degis(INKK, "var ekVazgec = function (d, on) { if (!d || !d.yol || !on || ekIsl[on.op]) return;", "var ekVazgec = function (d, on) { return; if (!d || !d.yol || !on || ekIsl[on.op]) return;");
  const Z1 = duzenek({ ink: m1 }); try { const L = await yeniDefter(O, 'A', UX(9), 11), o = await calistir(Z1, O.KIP, O.port, UX(9), 'A', desteKur(L.j, L.pid, true), L.id, 'g1');
    assert.equal(o.p1b.rezerv, 1, 'mutasyon ısırdı: vazgeçilmeyen önizleme tutmada kaldı (gerçek istemcide 0 olmalı)'); } finally { Z1.temizle(); }
  const m2 = degis(INKK, "var ekHazir = function (d) { var y = d && d.yol, g = ekGecD(d), bos = function (red) { return Promise.resolve({ tamam: false, red: red }); };", "var ekHazir = function (d) { var y = d && d.yol, g = ekGecD(d), bos = function (red) { return Promise.resolve({ tamam: false, red: red }); }; return bos('ag');");
  const Z2 = duzenek({ ink: m2 }); try { const L = await yeniDefter(O, 'AH', UX(10), 12), D = desteKur(L.j, L.pid, true); await bekleNode(1900); const o = await calistir(Z2, O.KIP, O.port, UX(10), 'A', D, L.id, 'g2');
    assert.ok(!o.t.pv && o.t.red, 'mutasyon ısırdı: yenileme olmadan süresi dolmuş biletle öneri alınamadı: ' + JSON.stringify(o.t)); } finally { Z2.temizle(); }
});
test('S15 onay gecersiz (AC-4A kapanış): içerik sessizce kaybolmaz, bekleyen onay silinmez, panelde dürüst iletişim; hak istemcide değişmez; yeniden gönderilmez; Geri al ekleneni geri alır, öğe kalkar', async () => {
  const O = await ort(); if (!O) return; const Z = duzenek({ ink: INKK });
  try { const L = await yeniDefter(O, 'A', UX(11), 15), D = desteKur(L.j, L.pid, true), o = await calistir(Z, O.KIP, O.port, UX(11), 'A', D, L.id, 'g10'); assert.ok(o.t && o.t.pv, 'önizleme: ' + JSON.stringify(o.t));
    assert.equal(o.eklendi, 1, 'içerik uygulandı (kaybolmadı)'); assert.equal(o.bekle, 1, 'bekleyen onay silinmedi'); assert.equal(o.red, 'gecersiz', 'uzlaşma durumunda'); assert.match(o.teslim || '', /"red":"gecersiz"/, 'hesapla taşınır (red dahil)');
    assert.deepEqual([o.p1.harcanan, o.p1.rezerv], [0, 1], 'hak sayacı sunucuda değişmedi (istemci iade/düşüş yapmadı): ' + JSON.stringify(o.p1)); assert.ok(o.uzVar, 'dürüst ileti görünür'); assert.match(o.uzMetin, /hak sayacına işlenemedi|could not be recorded/); assert.doesNotMatch(o.uzMetin, /başarı|başarılı|success/i, 'başarı gibi gösterilmez');
    assert.ok(o.geriDugme, 'geri al sunulur (içerik ekledikten sonra değişmedi)'); assert.equal(o.invOnay2, o.invOnay, 'uzlaşma bekleyeni yeniden gönderilmez'); assert.equal(o.gerideSonra, 0, 'geri al eklenen asetatı kaldırdı'); assert.equal(o.bekle3, 0, 'öğe kalktı'); assert.ok(!o.uzVar3); assert.equal(o.p2.harcanan, 0);
  } finally { Z.temizle(); } });
test('kapanış', async () => { const O = await ort(); if (O) O.kapat(); });
summary();
