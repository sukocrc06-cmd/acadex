/* #70 sonda düzeneği (tests/sunum-editor-guvenli.js kullanır): fixture A/B/C desteyi gerçek Chrome'da açar, editör denetimlerine tıklar, sonucu diag olarak döner.
   Model çağrıları TAKLİT (sadik / bozuk / yok = ağ hatası): taklit gerçek model kalitesini kanıtlamaz, yalnız istemci yollarını sınar.
   Tek başına: node tests/_editor-sonda.js <etiket> <yer|mesaj|env|ai|sel|kalan|pq|pq2|ed|veri> → geçici klasöre p70-<etiket>-<kip>.json */
'use strict';
/* EASY CLOSURE (21.12.2026) B1: bu dosya "Kısalt / Zenginleştir / Konuşmacı notu yaz / Soru ekle" düğmelerinin DONMUŞ model yolunu sınar. Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken
   bu dört düğme öğrenciye sunulmaz ve generate-slide-content çağrılmaz (kapalı davranış: tests/surum-kapsami-duzenleme.js); kod silinmedi, kapı açılınca aynen çalışır — bu dosya o geri açılabilirliği kanıtlar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, '..');
const CH = require('./_capraz-duzenek.js');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const FX = {}; ['A', 'B', 'C'].forEach((k) => { FX[k] = JSON.parse(read('tests/fixtures/kanit-butunlugu-' + k + '.json')); });
const ETIKET = process.argv[2] || 'once';
const { W, sayfa, temizle } = CH.CHROME ? CH.duzenek() : {};
const KANCA = "  window.__U = { ed: edFark, sel: function (id) { selId = id; renderStage(); paintSel(); }, selEl: function () { return selEl(); }, qi: qaIcerik, go: go, undo: undo, undoN: function () { return undoS.length; }, SH: function () { return SH; }, yk: function () { return [yaziKuyruk.length, yaziBekle, yaziHazirMi(), yaziKuyruk.map(function (o) { return o.k; }).join()]; }, sdAc: sdAc,\n" +
  "    yukle: function (D, not) { var d = svYeniDeste({ snapshot: { deste: D }, ad: 'p70' }); d.title = D.title; d.butunluk = bvKur(not); renderAll(); return d; } };\n";
const STYLE = process.env.P70_STYLE !== '0' ? '<link rel="stylesheet" href="' + pathToFileURL(path.join(ROOT, 'css/style.css')).href + '">' : '';
const uSayfa = (port, govde) => sayfa('ok', port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:').replace('<head><meta charset="utf-8">', () => '<head><meta charset="utf-8">' + STYLE).replace('class="dashboard-view-section axd axu"', () => 'class="dashboard-view-section axd axu' + (STYLE ? ' active' : '') + '"');
const kosU = (dosya, prof, icerik, gen, yuk) => new Promise((res, rej) => {
  fs.writeFileSync(path.join(W, dosya), icerik);
  execFile(CH.CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--window-size=' + gen + ',' + yuk, '--user-data-dir=' + path.join(W, 'prof-' + prof), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
    if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
    res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')));
  });
});
const ortak = (F) => `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme Öğrenci' };
  var U = window.__U, HATALAR = [], LOG = [], J = function (x) { return JSON.parse(JSON.stringify(x)); };
  window.addEventListener('error', function (e) { HATALAR.push('hata: ' + String(e.message).slice(0, 200)); });
  window.addEventListener('unhandledrejection', function (e) { HATALAR.push('ret: ' + String(e.reason && e.reason.message || e.reason).slice(0, 200)); });
  var F = ${JSON.stringify({ not: F.not, deste: F.deste })};
  window.__MOD = 'sadik';
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; LOG.push(name + ':' + (b.action || ''));
    if (b.action === 'sohbet_duzenle') { if (window.__MOD === 'yok') return Promise.reject(new Error('TypeError: Failed to fetch'));
      var g = b; window.__G = (g.hedefler || []).map(function (h) { return h.metin; }); return new Promise(function (r) { setTimeout(function () { r({ data: { durum: 'tamam', plan: { intent: 'edit_proposal', assistant_message: 'Öneri hazır.', clarification: null, proposal: { scope: 'element', targets: (g.hedefler || []).map(function (h) { return { slide_id: h.slide_id, element_id: h.element_id, expected_text_hash: h.hash, operation: 'replace_text', replacement_text: window.__MOD === 'veri' ? h.metin.replace(/yüzey sıcaklığı/, 'hava sıcaklığı') : window.__MOD === 'bozuk' ? h.metin.replace(/\\d+[.,]?\\d*/, '9') : (function (x) { if (/ dönemi boyunca /.test(x)) return x.replace(/ dönemi boyunca /, ' döneminde '); return /\\.\\s*$/.test(x) ? x.replace(/\\.\\s*$/, '') : x + '.'; })(h.metin), reason: 'Kısa.' }; }), evidence: [], limitations: [] } } }, error: null }); }, 400); }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  var yuk = async function () { U.yukle(J(F.deste), F.not); await sakin(); S.temaSec(TEMA); await sakin(); for (var w = 0; w < 600 && (!S.hazirMi() || S.kuyruk()); w++) await bekle(100); };
  var rcx = function (el) { return rc(el); };
  var rc = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  /* cam "flip" canlandırması (flipGlass, 1,7 sn) çerçeveyi geçici küçültür; ölçüm onun ortasına düşerse F1 rastgele düşüyordu (#78) */
  var durgun = async function () { for (var w = 0; w < 30 && d.querySelector('.sx-glass.flip'); w++) await bekle(100); };
  var olc = function () { var P = d.querySelector('[data-sh]'), fit = d.querySelector('[data-fit]'), st = d.querySelector('[data-stage]'), box = d.querySelector('.sx-box'), fr = d.querySelector('[data-frame]');
    var p = P && !P.hidden ? rc(P) : null, f = rc(fit), sr = rc(st), b = rc(box);
    return { vw: innerWidth, vh: innerHeight, panel: p, fit: f, stage: sr, box: b, olcek: st ? st.style.transform : '', ust: p && sr ? Math.max(0, Math.min(p.r, sr.r) - Math.max(p.x, sr.x)) : 0, ustKutu: p && b ? Math.max(0, Math.min(p.r, b.r) - Math.max(p.x, b.x)) : 0, yatay: d.documentElement.scrollWidth > innerWidth + 1, sw: d.documentElement.scrollWidth,
      sinif: d.getElementById('sunum').className, pad: getComputedStyle(d.getElementById('sunum')).paddingRight }; };
`;
const yerlesim = (F) => ortak(F) + `
  await sakin(); await yuk(); U.go(2); await sakin();
  var sv = d.getElementById('acadexsunum-view'); R.tf = getComputedStyle(sv).transform; R.secH = Math.round(sv.getBoundingClientRect().height); await durgun(); R.kapali = olc(); var ac = d.querySelector('[data-sh-ac]'); R.dugme = !!ac; if (ac) ac.click(); await bekle(300); await durgun(); R.acik = olc(); scrollTo(0, 900); await bekle(100); await durgun(); R.kaydir = olc(); var Pq = d.querySelector('[data-sh]'); R.form = rcx(Pq && Pq.querySelector('[data-sh-form]')); R.logR = rcx(Pq && Pq.querySelector('[data-sh-log]')); scrollTo(0, 0); await bekle(100);
  var dz = Pq && Pq.querySelector('[data-sh-daralt]'); if (dz) { var ok = function () { return getComputedStyle(dz, '::before').content; }; R.dz0 = { ok: ok(), yazi: dz.textContent, ex: dz.getAttribute('aria-expanded') }; dz.click(); await bekle(300); await durgun(); R.dar = olc(); R.dz1 = { ok: ok(), ex: dz.getAttribute('aria-expanded'), log: !!(Pq.querySelector('[data-sh-log]') || {}).offsetHeight, sinif: Pq.className }; dz.click(); await bekle(300); R.dz2 = { ok: ok(), ex: dz.getAttribute('aria-expanded') }; await durgun(); R.genis = olc(); }
  if (ac) ac.click(); await bekle(300); await durgun(); R.kapali2 = olc(); R.hatalar = HATALAR;
`;
const mesaj = (F, mod) => ortak(F) + `
  window.__MOD = ${JSON.stringify(mod)};
  await sakin(); await yuk(); U.go(2); await sakin();
  var ac = d.querySelector('[data-sh-ac]'); ac.click(); await bekle(300);
  var P = d.querySelector('[data-sh]'), ta = P.querySelector('[data-sh-in]'), gb = P.querySelector('[data-sh-gonder]');
  var an = function (e) { var L = P.querySelectorAll('[data-sh-log] > li'); return { li: Array.prototype.map.call(L, function (x) { return x.getAttribute('data-sh-m') + (x.querySelector('[data-sh-hata]') ? ':' + x.querySelector('[data-sh-hata]').getAttribute('data-sh-hata') : ''); }), ms: Array.prototype.map.call(P.querySelectorAll('[data-sh-ms]'), function (x) { return x.getAttribute('data-sh-ms') + '=' + x.textContent.trim(); }), st: P.getAttribute('data-sh-st'), durum: (P.querySelector('[data-sh-durum]') || {}).textContent, ta: ta.value, dis: ta.disabled, son: L.length ? (function () { var x = L[L.length - 1], lr = x.getBoundingClientRect(), gr = P.querySelector('[data-sh-log]').getBoundingClientRect(); return { gor: lr.bottom <= gr.bottom + 1 && lr.top >= gr.top - 1 && lr.height > 0, metin: x.textContent.slice(0, 160) }; })() : null, e: e }; };
  R.adim = [];
  ta.focus(); ta.value = '3. asetatı kısalt'; ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); R.adim.push(an('enter')); await bekle(50); R.adim.push(an('enter+50'));
  await bekle(600); R.adim.push(an('enter+650'));
  var onay = P.querySelector('[data-sh-onay]'); R.onayVar = !!onay; if (onay) { onay.click(); R.adim.push(an('onay')); await bekle(100); R.adim.push(an('onay+100')); await bekle(1500); R.adim.push(an('onay+1600')); }
  var uy = P.querySelector('[data-sh-uygula]'); R.uygulaVar = !!uy; if (uy) { var u0 = U.undoN(); uy.click(); await bekle(200); R.adim.push(an('uygula')); R.undoAdim = U.undoN() - u0; }
  /* ikinci mesaj: düğmeyle */
  ta.value = 'kaç asetat var?'; gb.click(); await bekle(200); R.adim.push(an('dugme'));
  R.inv = LOG; R.G = window.__G; R.hatalar = HATALAR;
`;
const envanter = (F, ix) => ortak(F) + `
  await sakin(); R.L = [];
  var btn = Array.prototype.slice.call(d.querySelectorAll('[data-lays] [data-lay]')); R.n = btn.length;
  var IXS = ${JSON.stringify(ix)};
  for (var ii = 0; ii < IXS.length; ii++) for (var bi = 0; bi < btn.length; bi++) {
    await yuk(); U.go(IXS[ii]); await sakin(); var s0 = J(S.deck().slides[IXS[ii]]), n0 = U.undoN(), t0 = (d.querySelector('[data-toast-t]') || {}).textContent;
    var b = d.querySelectorAll('[data-lays] [data-lay]')[bi]; b.click(); await bekle(250); await sakin();
    var s1 = J(S.deck().slides[IXS[ii]]), mt = function (s) { return s.els.map(function (e) { return [e.text || '', e.table ? JSON.stringify(e.table) : '', e.chart ? JSON.stringify(e.chart) : ''].join(' '); }).join(' ') + ' ' + (s.notes || ''); };
    R.L.push({ i: IXS[ii], k: b.getAttribute('data-lay'), dz: b.getAttribute('data-dz'), ad: b.textContent.trim(), lay0: s0.lay, lay1: s1.lay, deg: JSON.stringify(s0.els) !== JSON.stringify(s1.els), adim: U.undoN() - n0, toast: (d.querySelector('[data-toast-t]') || {}).textContent, m0: mt(s0), m1: mt(s1) });
  }
  R.hatalar = HATALAR;
`;
const edCase = () => ortak({not:'',deste:{slides:[]}}) + 'await sakin(); var C = window.__CASES; R.c = C.map(function (c) { var F = U.ed(c[1], c[2], c[3]); return { ad: c[0], kod: F.map(function (f) { return (f.p0 ? "!" : "") + f.kod; }).join(" "), F: F }; }); R.hatalar = HATALAR;';
const selProbe = (F) => ortak(F) + `
  await sakin(); await yuk(); R.L = []; var CTL = Array.prototype.slice.call(d.querySelectorAll('[data-selsec] [data-op], [data-selsec] [data-col]')).filter(function (b) { return !/^(del|dup)$/.test(b.getAttribute('data-op') || ''); });
  var tip = {}; var sl = S.deck().slides;
  for (var i = 0; i < sl.length; i++) sl[i].els.forEach(function (e) { var k = e.type + (e.type === 't' && e.size ? '' : ''); if (!tip[k] && !e.muted) tip[k] = [i, e.id]; });
  var ks = Object.keys(tip);
  for (var ki = 0; ki < ks.length; ki++) { var ti = tip[ks[ki]];
    for (var ci = 0; ci < CTL.length; ci++) { await yuk(); U.go(ti[0]); await sakin(); U.sel(ti[1]); await sakin();
      var b = d.querySelectorAll('[data-selsec] [data-op], [data-selsec] [data-col]'); b = Array.prototype.filter.call(b, function (x) { return x.getAttribute('data-op') === CTL[ci].getAttribute('data-op') && x.getAttribute('data-col') === CTL[ci].getAttribute('data-col'); })[0];
      var e0 = J(S.deck().slides[ti[0]].els.filter(function (x) { return x.id === ti[1]; })[0]), de = U.selEl(), h0 = de ? de.outerHTML : '', cs0 = de ? (function (c) { return [c.fontSize, c.fontWeight, c.textAlign, c.color, c.backgroundColor].join('|'); })(getComputedStyle(de.querySelector('[data-tx],div,span,p,ul') || de)) : '', n0 = U.undoN(), t0 = (d.querySelector('[data-toast-t]') || {}).textContent;
      var off = d.querySelector('[data-selsec]').classList.contains('off'), pe = getComputedStyle(b).pointerEvents;
      var tt = d.querySelector('[data-toast-t]'); if (tt) tt.textContent = ''; var sr0 = S.deck().slides[ti[0]].els.map(function (x) { return x.id; }).join();
      b.click(); await bekle(150); await sakin(); var sira = S.deck().slides[ti[0]].els.map(function (x) { return x.id; }).join() !== sr0;
      var e1 = J(S.deck().slides[ti[0]].els.filter(function (x) { return x.id === ti[1]; })[0]), de1 = U.selEl() || d.querySelector('[data-id="' + ti[1] + '"]'), h1 = de1 ? de1.outerHTML : '';
      var cs1 = de1 ? (function (c) { return [c.fontSize, c.fontWeight, c.textAlign, c.color, c.backgroundColor].join('|'); })(getComputedStyle(de1.querySelector('[data-tx],div,span,p,ul') || de1)) : '';
      var fark = []; Object.keys(Object.assign({}, e0, e1)).forEach(function (q) { if (JSON.stringify(e0[q]) !== JSON.stringify(e1[q])) fark.push(q); });
      R.L.push({ tip: ks[ki], c: b.getAttribute('data-op') || ('col' + b.getAttribute('data-col')), off: off, pe: pe, durum: fark.join(','), dom: h0 !== h1, css: cs0 !== cs1, sira: sira, adim: U.undoN() - n0, toast: (d.querySelector('[data-toast-t]') || {}).textContent || '' }); } }
  R.Y = []; await yuk(); U.go(0); await sakin(); U.sel(null); await sakin();
  for (var ci = 0; ci < CTL.length; ci++) { var b = CTL[ci], tt = d.querySelector('[data-toast-t]'); if (tt) tt.textContent = ''; var n0 = U.undoN(), j0 = JSON.stringify(S.deck().slides.map(function (x) { return x.els; }));
    var off = d.querySelector('[data-selsec]').classList.contains('off'), pe = getComputedStyle(b).pointerEvents, ar = b.getAttribute('aria-disabled');
    b.scrollIntoView({ block: 'center' }); await bekle(30); var r = b.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); (at && b.contains(at) ? at : b).click(); await bekle(120);
    R.Y.push({ c: b.getAttribute('data-op') || ('col' + b.getAttribute('data-col')), off: off, pe: pe, ar: ar, isabet: !!(at && b.contains(at)), deg: JSON.stringify(S.deck().slides.map(function (x) { return x.els; })) !== j0, adim: U.undoN() - n0, toast: (d.querySelector('[data-toast-t]') || {}).textContent || '' }); }
  R.seln = (d.querySelector('[data-seln]') || {}).textContent;
  R.hatalar = HATALAR;
`;
/* #79 L-38: taklit nottaki sayı asetatta olmalı; asetatta olmayan sayılı cümle (eski '2024') önizlemeden önce atılır ve K4 ölçü denetimine hiç ulaşmaz (o yol sunum-79-kalite L38) */
const BOZ = { A: { notes: 'Hava sıcaklığı 2022 yazında İzmir genelinde 46,66 °C ölçüldü.', question: 'Hava sıcaklığının 2019’da 52 °C olması neyi gösterir?' },
  B: { notes: '2024 yılında güneş ve rüzgârdan 442,2 TWh üretildi.', question: '2024’te 900 TWh üretim neden düştü?' },
  C: { notes: 'Q4 döneminde şirket zarar etti; LTV/CAC = LTV − CAC olarak hesaplanır.', question: 'Q4’teki 500 bin USD zarar nasıl kapatılır?' } };
const aiProbe = (F, fk, ix, isler) => ortak(F) + `
  var BOZ = ${JSON.stringify(BOZ)}[${JSON.stringify(fk)}];
  var gsc = function (b) { var t = String(b.currentText || ''), L = t.split('\\n').filter(Boolean), M = window.__MOD;
    if (M === 'yok') return Promise.reject(new Error('TypeError: Failed to fetch'));
    var c;
    if (b.action === 'shorten') c = M === 'sadik' ? L.map(function (l) { var w = l.split(/\\s+/); if (w.length <= 12) return l; var at = w.slice(12).join(' '); return /\\d|\\[/.test(at) ? l : w.slice(0, 12).join(' '); }).join('\\n') : L.map(function (l) { return l.split(/\\s+/).filter(function (x) { return !/\\d|\\[/.test(x); }).slice(0, 4).join(' '); }).join('\\n');
    if (b.action === 'enrich') c = M === 'sadik' ? t + '\\nBu bulgu asetattaki ölçümle tutarlıdır.' : t.replace(/\\d+([.,]\\d+)?/, '9') + '\\nBu yatırım kesinlikle %300 getiri sağladı.';
    if (b.action === 'notes') return W({ notes: M === 'sadik' ? 'Bu asetatta şunu anlat: ' + L.slice(0, 2).join(' ') : BOZ.notes });
    if (b.action === 'question') return W({ question: M === 'sadik' ? 'Bu bulgu sizce neyi değiştirmeli?' : BOZ.question });
    return W({ content: c }); };
  var W = function (x) { return new Promise(function (r) { setTimeout(function () { r({ data: x, error: null }); }, 300); }); };
  var inv0 = window.supabaseClient.functions.invoke; window.supabaseClient.functions.invoke = function (name, opt) { if (name === 'generate-slide-content') { LOG.push('gsc:' + opt.body.action); return gsc(opt.body); } return inv0(name, opt); };
  var dlg = function () { var t = d.getElementById('axpv-t'); var g = t && t.closest('dialog'); return g && g.open ? g : null; };
  var tt = function () { return (d.querySelector('[data-toast-t]') || {}).textContent || ''; };
  var sl = function () { return J(S.deck().slides[${ix}]); };
  var bekleBos = async function (b) { for (var w = 0; w < 80 && b.classList.contains('busy'); w++) await bekle(100); await bekle(200); };
  await sakin(); R.L = [];
  var ISLER = ${JSON.stringify(isler)};
  for (var ii = 0; ii < ISLER.length; ii++) { var k = ISLER[ii][0], mod = ISLER[ii][1]; window.__MOD = mod;
    await yuk(); U.go(${ix}); await sakin(); var b = d.querySelector('[data-ai="' + k + '"]'); var s0 = sl(), n0 = U.undoN(), L0 = LOG.length; d.querySelector('[data-toast-t]').textContent = '';
    b.click(); await bekleBos(b); var g = dlg(), r = { k: k, mod: mod, istek: LOG.slice(L0), toast0: tt(), pv: !!g };
    if (g) { r.satir = g.querySelectorAll('.pv-row').length; r.kod = Array.prototype.map.call(g.querySelectorAll('[data-pv-kod]'), function (x) { return (x.classList.contains('p0') ? '!' : '') + x.getAttribute('data-pv-kod'); });
      r.bulguMetin = Array.prototype.map.call(g.querySelectorAll('[data-pv-kod]'), function (x) { return x.textContent; }).slice(0, 6);
      var cb = g.querySelector('[data-pv-onay]'), ok = g.querySelector('[value=ok]'); r.onay = !!cb; r.okKapali = ok.disabled; r.yerel = !!g.querySelector('.pv-yerel'); r.notSatir = !!g.querySelector('[data-pv-not]');
      ok.click(); await bekle(150); r.kapaliTik = JSON.stringify(sl()) === JSON.stringify(s0) && U.undoN() === n0;
      if (!dlg()) { r.kapandi = 1; } else { if (cb) { cb.click(); await bekle(50); } r.okSonra = ok.disabled; ok.click(); }
      for (var w = 0; w < 60 && U.undoN() === n0 && !tt(); w++) await bekle(100); r.bekleme = w; r.yk = U.yk(); r.dlgAcik = !!dlg(); r.rv = g.returnValue; r.on = !!g._on; r.okDis = ok.disabled; r.cbC = cb ? cb.checked : null;
      if (dlg()) { var x = dlg().querySelector('[value=no]'); x && x.click(); await bekle(100); } }
    var s1 = sl(); r.degisti = JSON.stringify(s1) !== JSON.stringify(s0); r.adim = U.undoN() - n0; r.toast = tt();
    r.notDeg = s1.notes !== s0.notes; r.elDeg = JSON.stringify(s1.els) !== JSON.stringify(s0.els);
    if (r.adim === 1) { U.undo(); await sakin(); r.geriTam = JSON.stringify(sl().els) === JSON.stringify(s0.els) && sl().notes === s0.notes; }
    R.L.push(r); }
  /* K8: istek sürerken asetat değişir */
  R.K8 = []; window.__MOD = 'sadik';
  var k8 = async function (ad, k, dur) { await yuk(); U.go(${ix}); await sakin(); var b = d.querySelector('[data-ai="' + k + '"]'), n0 = U.undoN(); d.querySelector('[data-toast-t]').textContent = '';
    b.click(); await bekle(50); var s0;
    if (dur === 'istek') { S.deck().slides[${ix}].els.forEach(function (e) { if (e.type === 'h') e.text += ' (düzeltildi)'; }); s0 = sl(); await bekleBos(b); }
    else if (dur === 'gec') { U.go(${ix} + 1); await sakin(); s0 = sl(); await bekleBos(b); }
    else { await bekleBos(b); var g = dlg(); if (!g) { R.K8.push({ ad: ad, hata: 'önizleme yok' }); return; } S.deck().slides[${ix}].els.forEach(function (e) { if (e.type === 'h') e.text += ' (düzeltildi)'; }); s0 = sl(); var cb = g.querySelector('[data-pv-onay]'); if (cb) cb.click(); g.querySelector('[value=ok]').click(); for (var w = 0; w < 60 && U.undoN() === n0 && !tt(); w++) await bekle(100); }
    R.K8.push({ ad: ad, k: k, uygulanmadi: JSON.stringify(sl()) === JSON.stringify(s0), adim: U.undoN() - n0, pvAcik: !!dlg(), toast: tt() }); if (dlg()) { dlg().querySelector('[value=no]').click(); await bekle(100); } };
  await k8('istek sürerken başlık değişti', 'short', 'istek'); await k8('istek sürerken başka asetat', 'short', 'gec'); await k8('önizleme açıkken başlık değişti', 'rich', 'pv'); await k8('not önizlemesi açıkken başlık değişti', 'note', 'pv');
  R.hatalar = HATALAR;
`;
const kalan = (F) => ortak(F) + `
  window.confirm = function () { return true; }; window.prompt = function () { return null; };
  await sakin(); R.L = [];
  var SEL = ['[data-add="h"]','[data-add="t"]','[data-add="ul"]','[data-add="img"]','[data-add="rect"]','[data-add="ellipse"]','[data-add="arrow"]','[data-add="mark"]','[data-add="icon"]','[data-imgsearch]','[data-bg="clear"]','[data-bg="blue"]','[data-bg="navy"]','[data-temalar]','[data-temapptx]','[data-op="dup"]','[data-op="del"]','[data-undo]','[data-redo]','[data-blank]','[data-strip-add]','[data-ai="list"]'];
  var tt = function () { return ((d.querySelector('[data-toast-t]') || {}).textContent || '').trim(); };
  var dl = function () { return Array.prototype.map.call(document.querySelectorAll('dialog[open]'), function (g) { return (g.querySelector('h3,h2') || {}).textContent || g.className; }).join(' | '); };
  var hs = function () { return JSON.stringify(S.deck().slides.map(function (s) { return [s.bg || '', s.lay || '', s.els]; })) + '|' + S.deck().slides.length + '|' + JSON.stringify(S.deck().tema || null); };
  for (var i = 0; i < SEL.length; i++) {
    Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (g) { g.close(); });
    await yuk(); U.go(2); await sakin();
    var sl = S.deck().slides[2], hed = sl.els.filter(function (e) { return e.type === 't' || e.type === 'ul'; })[0];
    if (/data-op|data-undo|data-redo/.test(SEL[i])) { U.sel(hed && hed.id); await sakin(); }
    if (/data-undo|data-redo/.test(SEL[i])) { var bb = d.querySelector('[data-selsec] [data-op="bigger"]'); bb.click(); await bekle(150); await sakin(); }
    var h0 = hs(), u0 = U.undoN(), t1 = d.querySelector('[data-toast-t]'); if (t1) t1.textContent = '';
    if (/data-redo/.test(SEL[i])) { d.querySelector('[data-undo]').click(); await bekle(150); await sakin(); h0 = hs(); u0 = U.undoN(); if (t1) t1.textContent = ''; }
    var b = d.querySelector(SEL[i]); if (!b) { R.L.push({ c: SEL[i], yok: true }); continue; }
    var dis = b.disabled, ar = b.getAttribute('aria-disabled'), r = b.getBoundingClientRect(); b.scrollIntoView({ block: 'center' }); await bekle(30); r = b.getBoundingClientRect();
    var at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), fin = null;
    var fi = document.querySelectorAll('input[type=file]'), fc = 0; Array.prototype.forEach.call(fi, function (x) { x.addEventListener('click', function (e) { fc++; e.preventDefault(); }, { once: true }); });
    var L0 = LOG.length; (at && b.contains(at) ? at : b).click(); await bekle(400); await sakin();
    var h1 = hs(), sl1 = S.deck().slides[S.deck().slides.length > 2 ? 2 : 0];
    var ek = h1 !== h0 ? (function () { var a = JSON.parse(h0.split('|')[0])[2], c = S.deck().slides[2]; if (!a || !c) return ''; return c.els.length - a[2].length; })() : 0;
    R.L.push({ c: SEL[i], ad: (b.getAttribute('title') || b.textContent || '').trim().slice(0, 50), dis: dis, ar: ar, isabet: !!(at && b.contains(at)), deg: h1 !== h0, ogeFark: ek, adim: U.undoN() - u0, toast: tt(), dlg: dl(), dosya: fc, ag: LOG.slice(L0) });
    if (h1 !== h0 && U.undoN() > u0) { d.querySelector('[data-undo]').click(); await bekle(150); await sakin(); R.L[R.L.length - 1].geriTam = hs() === h0; }
  }
  /* alt adımlar: simge seç, şablon seç */
  await yuk(); U.go(2); await sakin(); var ib = d.querySelector('[data-add="icon"]'), IK = d.querySelector('[data-ikonlar]'); R.ikon0 = IK ? IK.hidden : 'yok'; ib.click(); R.ikon1 = IK ? IK.hidden : 'yok'; await bekle(200); var kut = d.querySelector('[data-ikonliste]'), kv = kut && kut.closest('[hidden]') === null && kut.offsetParent !== null;
  var h0 = hs(), u0 = U.undoN(), ik = kut && kut.querySelector('[data-ikon]'); if (ik) { ik.click(); await bekle(200); await sakin(); }
  R.L.push({ c: 'simge kutusu → ilk simge', panelAcik: kv, simgeSayi: kut ? kut.querySelectorAll('[data-ikon]').length : 0, deg: hs() !== h0, adim: U.undoN() - u0, toast: tt() });
  ib.click(); await bekle(100); R.L.push({ c: 'simge kutusu ikinci tık', panelKapandi: !kut || !!kut.closest('[hidden]') });
  var tms = d.querySelectorAll('[data-temalar] [data-tema]'); R.temaSayi = tms.length;
  for (var q = 0; q < Math.min(tms.length, 4); q++) { await yuk(); U.go(2); await sakin(); var tb = d.querySelectorAll('[data-temalar] [data-tema]')[q], th0 = JSON.stringify(S.deck().tema || null), tu0 = U.undoN(), el0 = JSON.stringify(S.deck().slides.map(function (x) { return x.els.map(function (e) { return [e.text || '', e.color || '', e.fill || '']; }); }));
    tb.click(); await bekle(500); await sakin(); var ch = (d.querySelector('[data-temalar] [aria-checked="true"]') || {}).title;
    R.L.push({ c: 'şablon ' + (tb.title || q), deg: JSON.stringify(S.deck().tema || null) !== th0, adim: U.undoN() - tu0, secili: ch, ogeAyni: JSON.stringify(S.deck().slides.map(function (x) { return x.els.map(function (e) { return [e.text || '', e.color || '', e.fill || '']; }); })) === el0, bilgi: ((d.querySelector('[data-temabilgi]') || {}).textContent || '').slice(0, 80), toast: tt() }); if (U.undoN() > tu0) { d.querySelector('[data-undo]').click(); await bekle(300); await sakin(); R.L[R.L.length - 1].geriTema = JSON.stringify(S.deck().tema || null) === th0; } }
  await yuk(); U.go(2); await sakin(); var bc = d.querySelector('[data-bg="clear"]'), u1 = U.undoN(); bc.click(); await bekle(150); R.L.push({ c: 'aynı zemin (açık) tekrar', adim: U.undoN() - u1, toast: tt() });
  R.hatalar = HATALAR;
`;
const pqProbe = (F) => ortak(F) + `
  window.confirm = function () { return true; }; window.prompt = function () { return null; };
  await sakin(); R.L = [];
  var tt = function () { return ((d.querySelector('[data-toast-t]') || {}).textContent || '').trim(); };
  var hs = function () { return JSON.stringify(S.deck().slides.map(function (s) { return [s.bg || '', s.notes || '', s.els]; })) + '|' + JSON.stringify(S.deck().tema || null) + '|' + JSON.stringify(S.deck().kitle || null) + '|' + JSON.stringify(S.deck().marka || null); };
  var D = function () { return document.querySelector('dialog.pq-dlg'); };
  var dugmeler = function () { var g = D(); if (!g) return []; return Array.prototype.filter.call(g.querySelectorAll('button'), function (x) { return !x.hasAttribute('data-pq-tab') && !x.hasAttribute('data-pq-x'); }).map(function (x) { var a = Array.prototype.filter.call(x.attributes, function (q) { return /^data-/.test(q.name); }).map(function (q) { return q.name + (q.value ? '=' + q.value : ''); }).join(' '); return { a: a, ad: x.textContent.trim().slice(0, 40), dis: x.disabled }; }); };
  var bul = function (a) { var g = D(); return Array.prototype.filter.call(g.querySelectorAll('button'), function (x) { return Array.prototype.filter.call(x.attributes, function (q) { return /^data-/.test(q.name); }).map(function (q) { return q.name + (q.value ? '=' + q.value : ''); }).join(' ') === a; })[0]; };
  var ac = async function (tab, yol) { Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (g) { g.close(); }); await yuk(); U.go(2); await sakin(); d.querySelector('[data-pq-ac]').click(); await bekle(300);
    var t = D().querySelector('[data-pq-tab="' + tab + '"]'); if (t) { t.click(); await bekle(400); }
    for (var y = 0; y < yol.length; y++) { var x = bul(yol[y]); if (!x) return false; x.click(); await bekle(400); await sakin(); } return true; };
  var tik = async function (tab, yol, a, ad, dis) { var ok = await ac(tab, yol); if (!ok) { R.L.push({ tab: tab, yol: yol, a: a, hata: 'yol yok' }); return []; }
    var once = dugmeler().map(function (x) { return x.a; }), x = bul(a); if (!x) { R.L.push({ tab: tab, yol: yol, a: a, hata: 'düğme yok' }); return []; }
    var h0 = hs(), u0 = U.undoN(), L0 = LOG.length, g0 = D().innerHTML, t1 = d.querySelector('[data-toast-t]'); if (t1) t1.textContent = '';
    var fc = 0; Array.prototype.forEach.call(document.querySelectorAll('input[type=file]'), function (f) { f.addEventListener('click', function (e) { fc++; e.preventDefault(); }, { once: true }); });
    x.click(); await bekle(600); await sakin();
    var g = D(), sonra = dugmeler().map(function (q) { return q.a; });
    R.L.push({ tab: tab, yol: yol.join(' > '), a: a, ad: ad, dis: dis, acik: !!(g && g.open), ekran: g ? g.innerHTML !== g0 : null, dur: g ? ((g.querySelector('[data-pq-dur]') || {}).textContent || '').trim() : '', toast: tt(), deg: hs() !== h0, adim: U.undoN() - u0, ag: LOG.slice(L0), dosya: fc, yeni: sonra.filter(function (q) { return once.indexOf(q) < 0; }), dlgs: Array.prototype.map.call(document.querySelectorAll('dialog[open]'), function (q) { return q.className; }).join(',') });
    return sonra.filter(function (q) { return once.indexOf(q) < 0; }); };
  var TABS = ['mk', 'hk', 'kc', 'sv'];
  for (var ti = 0; ti < TABS.length; ti++) { await ac(TABS[ti], []); var L1 = dugmeler();
    for (var i = 0; i < L1.length; i++) { var yeni = await tik(TABS[ti], [], L1[i].a, L1[i].ad, L1[i].dis);
      if (!/sil|geri|yeni-deste|kapat/.test(L1[i].a)) { await ac(TABS[ti], [L1[i].a]); var L2 = dugmeler().filter(function (q) { return yeni.indexOf(q.a) >= 0; });
        for (var j = 0; j < L2.length && j < 14; j++) await tik(TABS[ti], [L1[i].a], L2[j].a, L2[j].ad, L2[j].dis); } } }
  R.hatalar = HATALAR;
`;
const pq2 = (F) => ortak(F) + `
  window.confirm = function () { return true; }; R.S = [];
  var tt = function () { return ((d.querySelector('[data-toast-t]') || {}).textContent || '').trim(); };
  var D = function () { return document.querySelector('dialog.pq-dlg'); };
  var q = function (s) { return D() && D().querySelector(s); };
  var dur = function () { var g = D(); return g ? (((g.querySelector('[data-pq-dur]') || {}).textContent || '') + ' ' + ((g.querySelector('[data-mk-hata]') || {}).textContent || '')).trim() : ''; };
  var hs = function () { return JSON.stringify([S.deck().tema || null, S.deck().marka || null, S.deck().kitle || null, S.deck().slides.map(function (s) { return [s.notes || '', s.els]; })]); };
  var ac = async function (tab) { Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (g) { g.close(); }); d.querySelector('[data-pq-ac]').click(); await bekle(300); q('[data-pq-tab="' + tab + '"]').click(); await bekle(300); };
  var kay = function (ad, x) { x.ad = ad; R.S.push(x); };
  await sakin(); await yuk(); U.go(2); await sakin();
  /* marka kiti: boş ad → gerekçe; adla kaydet → uygula → onay → tek geri al */
  await ac('mk'); q('[data-mk-yeni]').click(); await bekle(200); q('[data-mk-kaydet]').click(); await bekle(200); kay('kit adı boş kaydet', { dur: dur(), kitSayi: (D().querySelectorAll('[data-mk-uygula]') || []).length });
  var adIn = q('[data-mk-ad]'); adIn.value = 'Deneme kiti'; adIn.dispatchEvent(new Event('input', { bubbles: true })); q('[data-mk-kaydet]').click(); await bekle(300); kay('kit adıyla kaydet', { dur: dur(), kitSayi: D().querySelectorAll('[data-mk-uygula]').length });
  var h0 = hs(), u0 = U.undoN(); var ub = q('[data-mk-uygula]'); if (ub) { ub.click(); await bekle(300); } var okb = q('[data-mk-uygulaok]'); kay('kit uygula penceresi', { onayVar: !!okb });
  if (okb) { okb.click(); await bekle(500); await sakin(); } kay('kit uygula onay', { dur: dur(), deg: hs() !== h0, adim: U.undoN() - u0, markaVar: !!S.deck().marka, toast: tt() });
  if (U.undoN() > u0) { Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (g) { g.close(); }); while (U.undoN() > u0) { d.querySelector('[data-undo]').click(); await bekle(200); } await sakin(); kay('kit geri al', { tam: hs() === h0 }); }
  /* hedef kitle: seçim + izin → kaydet → uyarla düğmesi açılır → sohbet editörüne gider */
  await ac('hk'); var se = q('select[data-hk]'); se.selectedIndex = 1; se.dispatchEvent(new Event('change', { bubbles: true })); var iz = q('[data-hk-izin]'); iz.checked = true; iz.dispatchEvent(new Event('change', { bubbles: true }));
  var u1 = U.undoN(); q('[data-hk-kaydet]').click(); await bekle(300); kay('profil kaydet', { dur: dur(), kitle: !!S.deck().kitle, adim: U.undoN() - u1, uyarlaAcik: !(q('[data-hk-is="uyarla"]') || {}).disabled });
  var L0 = LOG.length; var uy = q('[data-hk-is="uyarla"]'); if (uy && !uy.disabled) { uy.click(); await bekle(1200); await sakin(); }
  var P = d.querySelector('[data-sh]'); kay('hedef kitleye uyarla', { pqAcik: !!(D() && D().open), sohbetAcik: !!(P && !P.hidden), ag: LOG.slice(L0), son: P ? Array.prototype.map.call(P.querySelectorAll('[data-sh-log] > li'), function (x) { return x.getAttribute('data-sh-m'); }).join(',') : '' });
  if (P && !P.hidden) { var x = d.querySelector('[data-sh-x]'); if (x) x.click(); await bekle(200); }
  /* koç: özel süre geçersiz → gerekçe; prova */
  await ac('kc'); var oz = q('[data-kc-ozel]'); if (oz) { oz.value = '0'; oz.dispatchEvent(new Event('input', { bubbles: true })); } q('[data-kc-ozel-ok]').click(); await bekle(200); kay('özel süre 0', { dur: dur() });
  if (oz) { oz = q('[data-kc-ozel]'); oz.value = '12'; oz.dispatchEvent(new Event('input', { bubbles: true })); q('[data-kc-ozel-ok]').click(); await bekle(200); kay('özel süre 12', { dur: dur(), toplam: ((q('[data-kc-toplam]') || {}).textContent || '').trim() }); }
  q('[data-kc-prova-ac]').click(); await bekle(400); var rh = d.querySelector('[data-rh]') || document.querySelector('[data-rh]'); kay('provaya başla', { pqAcik: !!(D() && D().open), prova: !!(rh && (rh.open || !rh.hidden)), hedef: ((rh && rh.querySelector('[data-rh-goal]')) || {}).value });
  if (rh && rh.close) rh.close();
  /* sürümler: inceleme bölümü hesapsız deste */
  await ac('sv'); var ibs = Array.prototype.map.call(D().querySelectorAll('[class] [data-ib-kayit],[data-ib-rol],[data-ib-yap],[data-ib-kur],button[data-ib-geri],[data-ib-liste]'), function (x) { return Array.prototype.filter.call(x.attributes, function (a) { return /^data-ib/.test(a.name); }).map(function (a) { return a.name; }).join('+') + ':' + (x.disabled ? 'kapalı:' : '') + x.textContent.trim().slice(0, 90); });
  kay('inceleme bölümü', { dbId: !!S.deck().dbId, ogeler: ibs, butun: Array.prototype.map.call(D().querySelectorAll('button[data-ib-kur],button'), function (x) { return x; }).filter(function (x) { return Array.prototype.some.call(x.attributes, function (a) { return /^data-ib/.test(a.name); }); }).map(function (x) { return Array.prototype.filter.call(x.attributes, function (a) { return /^data-ib/.test(a.name); }).map(function (a) { return a.name; }).join('+') + (x.disabled ? '(kapalı)' : ''); }) });
  var L2 = LOG.length; var ik = q('[data-ib-kur]'); if (ik) { ik.click(); await bekle(1500); await sakin(); } kay('inceleme bağlantısı oluştur', { dur: dur(), ag: LOG.slice(L2), ogeler: Array.prototype.map.call(D().querySelectorAll('[data-ib-link],[data-ib-url],input[readonly],[data-ib-geri],[data-ib-hata]'), function (x) { return (x.value || x.textContent || '').trim().slice(0, 80); }) });
  /* koç: asetat satırına tık → kart o asetata geçer */ await ac('kc'); q('[data-kc-as="3"]').click(); await bekle(200); var cr = q('[data-kc-tablo] tr[aria-current]'); kay('koç asetat satırı', { secili: cr ? cr.rowIndex : -1 });
  R.hatalar = HATALAR;
`;
const kos = async (ad, gen, yuk, govde) => { const H = CH.yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return await kosU('p70-' + ad + '.html', 'p70-' + ad, uSayfa(H.srv.address().port, govde), gen, yuk); } finally { H.srv.close(); } };
/* edFark durumları: [ad, eski, yeni, seçenek] (gerçek tarayıcıda U.ed ile) */
const ED_DURUM = [
 ['A kısalt: yer+yüzey düşer', 'Ölçüm sonucu: 2022 yaz aylarında Karşıyaka’da yüzey sıcaklığı maksimum 46,66 °C. [2]', 'Sıcaklık maksimum 46,66 °C', { mod: 'short' }],
 ['A kısalt: sadık', 'Ölçüm sonucu: 2022 yaz aylarında Karşıyaka’da yüzey sıcaklığı maksimum 46,66 °C. [2]', '2022 yazında Karşıyaka yüzey sıcaklığı 46,66 °C [2]', { mod: 'short' }],
 ['A not: yüzey→hava', '', 'Karşıyaka’da 2022 yazında hava sıcaklığı 46,66 °C’ye ulaştı.', { mod: 'note', ref: 'Ölçüm sonucu: 2022 yaz aylarında Karşıyaka’da yüzey sıcaklığı maksimum 46,66 °C.' }],
 ['B not: 2015–2025 toplam → 2024', '', 'Türkiye 2024 yılında 442,2 TWh yenilenebilir elektrik üretti.', { mod: 'note', ref: '2015-2025 döneminde toplam 442,2 TWh yenilenebilir elektrik üretimi' }],
 ['B kısalt: birim/sayı düşer', '2015-2025 döneminde toplam 442,2 TWh üretim, 354 Mt emisyon önlendi [3]', '442,2 TWh üretim', { mod: 'short' }],
 ['B zengin: plan→gerçekleşen', '2025 sonu toplam kapasite 39,9 GW olarak hedefleniyor [2]', '2025 sonunda toplam kapasite 39,9 GW oldu [2]', { mod: 'rich' }],
 ['C not: Q4 zarar', '', 'Q4’te şirket zarar etti, ancak oran iyileşti.', { mod: 'note', ref: 'Q1 Q2 Q3 LTV CAC oranı 3,00 4,74' }],
 ['C not: LTV formül ters', '', 'LTV/CAC oranı = CAC ÷ LTV olarak hesaplanır.', { mod: 'note', ref: 'LTV/CAC oranı = Müşteri Yaşam Boyu Değeri ÷ Müşteri Edinme Maliyeti.' }],
 ['C not: LTV eksi', '', 'Oran = LTV - CAC şeklinde bulunur.', { mod: 'note', ref: 'LTV/CAC oranı = Müşteri Yaşam Boyu Değeri ÷ Müşteri Edinme Maliyeti.' }],
 ['C zengin: ROI', 'LTV/CAC oranı 3:1 [1]', 'LTV/CAC oranı 3:1 [1]\nBu yatırım getirisi pozitif olduğunu kanıtlıyor', { mod: 'rich' }],
 ['C zengin: ROI olumsuz', 'LTV/CAC oranı 3:1 [1]', 'LTV/CAC oranı 3:1 [1]\nBu oran tek başına yatırım getirisi kanıtı değildir', { mod: 'rich' }],
 ['D zengin: kaynaksız sayı', 'Kütüphanelerde dijital ödünç alma artıyor [1]', 'Kütüphanelerde dijital ödünç alma artıyor [1]\nGeçen yıl 4.200 e-kitap ödünç verildi', { mod: 'rich' }],
 ['D zengin: küçük bağlam sayısı', 'Kütüphanelerde dijital ödünç alma artıyor [1]', 'Kütüphanelerde dijital ödünç alma artıyor [1]\nÜye olmak için 3 adım yeterli', { mod: 'rich' }],
 ['q: genel sorular', '', 'Soru: Sizce bu dönüşüm neden önemli?', { mod: 'q', ref: 'Yenilenebilir enerji dönüşümü\nkapasite artışı' }],
 ['q: yanlış öncül', '', 'Soru: 2024’te 600 TWh üretim neden yetmedi?', { mod: 'q', ref: '2015-2025 döneminde toplam 442,2 TWh üretim' }],
 ['not sadık', '', 'Bu asetatta 2015-2025 döneminde toplam 442,2 TWh üretimi anlatıyorum; 354 Mt emisyon önlendi.', { mod: 'note', ref: '2015-2025 döneminde toplam 442,2 TWh üretim, 354 Mt emisyon önlendi' }],
 ['chat: Karşıyaka düşer', 'Karşıyaka’da yüzey sıcaklığı 46,66 °C [2]', 'Yüzey sıcaklığı 46,66 °C [2]', { mod: 'chat' }],
 ['kısalt atıf düşer', 'Gelir payı %70/%30 olarak bölünür [1, 2]', 'Gelir payı %70/%30', { mod: 'short' }]
];
const calistir = async (ne) => { const OUT = {};
  if (ne === 'hepsi' || ne === 'yer') { OUT.yer = {}; await Promise.all([[1440, 900], [1280, 800], [1024, 768], [820, 1000], [390, 844]].map(async ([g, y]) => { OUT.yer[g] = await kos('yer' + g, g, y, yerlesim(FX.A)); })); }
  if (ne === 'hepsi' || ne === 'mesaj') { OUT.mesaj = {}; await Promise.all(['sadik', 'bozuk', 'yok'].map(async (m) => { OUT.mesaj[m] = await kos('ms' + m, 1280, 800, mesaj(FX.B, m)); })); }
  if (ne === 'hepsi' || ne === 'veri') { OUT.veri = {}; await Promise.all(['veri', 'sadik'].map(async (m) => { OUT.veri[m] = await kos('vr' + m, 1280, 800, mesaj(FX.A, m)); })); }
  if (ne === 'hepsi' || ne === 'env') { OUT.env = {}; await Promise.all([['A', [1, 2, 3]], ['B', [2, 4]], ['C', [4, 6]]].map(async ([k, ix]) => { OUT.env[k] = await kos('env' + k, 1280, 800, envanter(FX[k], ix)); })); }
  if (ne === 'ai') { OUT.ai = {}; const IS = []; ['short', 'rich', 'list', 'note', 'q'].forEach((k) => ['sadik', 'bozuk', 'yok'].forEach((m) => { if (k !== 'list' || m === 'sadik') IS.push([k, m]); }));
    await Promise.all([['A', 2], ['B', 2], ['C', 4], ['C3', 3]].map(async ([k, ix]) => { OUT.ai[k] = await kos('ai' + k, 1280, 800, aiProbe(FX[k[0]], k[0], ix, IS)); })); }
  if (ne === 'sel') { OUT.sel = {}; await Promise.all(['A', 'B', 'C'].map(async (k) => { OUT.sel[k] = await kos('sel' + k, 1280, 800, selProbe(FX[k])); })); }
  if (ne === 'kalan') { OUT.kalan = {}; await Promise.all(['A', 'C'].map(async (k) => { OUT.kalan[k] = await kos('kl' + k, 1280, 800, kalan(FX[k])); })); }
  if (ne === 'pq') { OUT.pq = await kos('pq', 1280, 800, pqProbe(FX.B)); }
  if (ne === 'pq2') { OUT.pq2 = await kos('pq2', 1280, 800, pq2(FX.B)); }
  if (ne === 'ed') { const C = ED_DURUM; OUT.ed = await kos('ed', 1024, 700, 'window.__CASES = ' + JSON.stringify(C) + ';' + edCase()); }
  return OUT; };
module.exports = { calistir, temizle, CHROME: CH.CHROME, ED_DURUM };
if (require.main === module) calistir(process.argv[3] || 'hepsi').then((O) => { fs.writeFileSync(path.join(W, 'p70-' + ETIKET + '-' + (process.argv[3] || 'hepsi') + '.json'), JSON.stringify(O, null, 1)); console.log('tamam', W); }).catch((e) => { console.error(e); process.exit(1); });
