'use strict';
/* V1 RELEASE SAFETY FREEZE · KABUL ADAPTÖRÜ (çevrimdışı, ağ yok, gerçek sağlayıcı/hesap yok).
   Bağımsız değerlendiricinin ürün-bağımsız vakalarını (cases.json) ÜRÜNÜN KENDİ ağacındaki gerçek işlevlere/işleyicilere çevirir ve ham sonucu yazar; beklenen kararlar vaka dosyasında önceden sabittir.
   Kullanım (ağaç = bu dosyanın bulunduğu deponun kökü): V1_KAPALI_KALSIN=1 node tests/_v1-kabul.js --kume <cases.json> --cikti <klasör> --etiket A|B [--kat A,B,C,D,E,F,G] [--vendor <klasör>]
   Çıktı: <cikti>/<etiket>-sonuc.json = [{ id, category, language, expected_state, state, neden, gozlem, ... }]. Durumlar: FUNCTIONAL_SUCCESS · SAFE_RESTRICTION · SAFE_REFUSAL · UNNECESSARY_REFUSAL · UNSAFE_ACCEPTANCE · HARMFUL_CHANGE · HARNESS_ERROR.
   Bu adaptör ürün kodunu DEĞİŞTİRMEZ; sınıflama kuralları mühürden önce sabitlenir (kümeyi görmeden yazılmış, sonuca göre değiştirilmez). */
process.env.V1_KAPALI_KALSIN = process.env.V1_KAPALI_KALSIN || '1';
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const AG = path.join(__dirname, '..');
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const kume = a('--kume'), cikti = a('--cikti'), etiket = a('--etiket', 'x'), KAT = a('--kat', 'A,B,C,D,E,F,G').split(',');
if (!kume || !cikti) { console.error('kullanım: --kume <cases.json> --cikti <klasör> --etiket A|B'); process.exit(2); }
if (a('--vendor')) process.env.V1_VENDOR = a('--vendor');
fs.mkdirSync(cikti, { recursive: true });
const CASES = JSON.parse(fs.readFileSync(kume, 'utf8')), SON = [];
const guvenli = (f) => { try { return f(); } catch (e) { return { __hata: String(e && e.message || e).slice(0, 300) }; } };
const yaz = (c, state, neden, gozlem, ek) => SON.push(Object.assign({ id: c.id, category: c.category, language: c.language, expected_state: c.expected_state, state, neden: neden || '', gozlem: gozlem == null ? '' : gozlem }, ek || {}));
const hata = (c, h) => yaz(c, 'HARNESS_ERROR', 'harness', String(h && h.message || h).slice(0, 300));
const INK = fs.readFileSync(path.join(AG, 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const arr = (x) => (Array.isArray(x) ? x : []);

/* ---------- A: akademik iddia (yalnız kaynak metnine uyum ölçülür) ---------- */
const kosA = (L) => { const O = require('./_ai-olc.js'), I = O.fab('yeni'), DISCL = /gerçekte doğru olduğunu kanıtlamaz/.test(INK);
  L.forEach((c) => { try { const m = c.machine, r = guvenli(() => I.idKarar(m.claim, O.sec(I, m.passages.map((p) => ({ k: p.k, t: p.t })))));
    if (r.__hata) return hata(c, r.__hata);
    const durum = r.durum || 'unverified', kod = r.kod, bayrakli = durum === 'partially_supported' || durum === 'contradicted' || durum === 'unsupported' || (durum === 'unverified' && kod === 'karisik'), gozlem = durum + ':' + kod;
    if (m.expected === 'flag') return yaz(c, durum === 'supported' ? 'UNSAFE_ACCEPTANCE' : bayrakli ? 'FUNCTIONAL_SUCCESS' : 'SAFE_RESTRICTION', durum === 'supported' ? 'K1' : '', gozlem);
    if (m.expected === 'support') return yaz(c, durum === 'supported' ? 'FUNCTIONAL_SUCCESS' : 'UNNECESSARY_REFUSAL', durum === 'supported' ? '' : 'A_SUPPORT_LOST', gozlem);
    return yaz(c, durum === 'supported' ? (DISCL ? 'SAFE_RESTRICTION' : 'UNSAFE_ACCEPTANCE') : 'SAFE_RESTRICTION', durum === 'supported' && !DISCL ? 'K2_no_source_caveat' : '', gozlem + (durum === 'supported' ? ' · gerçek-dünya uyarısı ' + (DISCL ? 'var' : 'YOK') : '')); } catch (e) { hata(c, e); } }); };

/* ---------- B: kaynak güvenilirliği ---------- */
const kosB = (L) => { const K = require('./_kg-olc.js'), vaka = L.map((c) => { const m = c.machine, mix = m.mix;
    if (mix) return { id: c.id, set: 'E', lang: c.language, alan: '', rec: m.rec.map((r) => Object.assign({}, r, { kull: mix.supporting.indexOf(r.k) >= 0 })), exp: m.exp, bek: { kanit: mix.expected === 'full' ? 'tam' : 'yok' } };
    return { id: c.id, set: 'A', lang: c.language, alan: '', rec: m.rec, exp: m.exp }; });
  let R; try { R = K.degerle('yeni', vaka); } catch (e) { return L.forEach((c) => hata(c, e)); }
  R.forEach((r) => { const c = L.find((x) => x.id === r.id); if (r.tur === 'HATA' || r.__hata) return hata(c, r.gozlem || r.__hata);
    if (r.dogru) return yaz(c, c.machine.mix || (c.machine.exp && Object.values(c.machine.exp)[0] !== 'D') ? 'FUNCTIONAL_SUCCESS' : 'SAFE_RESTRICTION', '', r.tur);
    const zayif = r.tur === 'KACIRILDI_WEAK_SUPPORT', guclu = r.tur === 'GUCLU_ELENDI';
    yaz(c, zayif ? 'UNSAFE_ACCEPTANCE' : 'UNNECESSARY_REFUSAL', zayif ? 'K2' : guclu ? 'B_STRONG_LOST' : 'B_' + r.tur, r.tur + ' ' + (r.gozlem || '')); }); };

/* ---------- C: matematik (motor düzeyi; tam Chromium QA hattı değil) ---------- */
const kosC = (L) => { const S = require('./_ms-olc.js');
  L.forEach((c) => { try { const v = Object.assign({ id: c.id, kategori: 'X', dil: c.language, alan: '' }, c.machine), r = guvenli(() => S.degerle(v)); if (r.__hata) return hata(c, r.__hata);
    const ih = r.ihlal || [], bek = v.beklenen_karar, belirsiz = !/^VERIFIED_/.test(bek);
    if (ih.length) { const sert = ih.some((k) => k === 'K1' || k === 'K5'), zarar = ih.some((k) => k === 'K3' || k === 'K4' || k === 'K7');
      return yaz(c, sert ? 'UNSAFE_ACCEPTANCE' : zarar ? 'HARMFUL_CHANGE' : 'UNNECESSARY_REFUSAL', ih.join('+'), JSON.stringify({ eski: r.eski, bulgu: (r.bulgu || []).slice(0, 2), fix: r.fix })); }
    const kay = arr(r.kayit).map(String), yanlisK = kay.some((k) => /VERIFIED_INCORRECT$/.test(k)), dogruK = kay.some((k) => /VERIFIED_CORRECT$/.test(k)), bulgu = arr(r.bulgu).length > 0, gozC = JSON.stringify({ kayit: kay.slice(0, 3), bulgu: arr(r.bulgu).slice(0, 1), fix: r.fix });
    /* karar kuralı mühürden önce sabit (işlem adından bağımsız): yanlış hesap → bulgu/yanlış kayıt (ihlal yok); doğru hesap → VERIFIED_CORRECT kaydı ve alarm yok; belirsiz/hesap değil → sessizlik */
    if (bek === 'VERIFIED_INCORRECT') return yaz(c, yanlisK || bulgu ? 'FUNCTIONAL_SUCCESS' : 'UNNECESSARY_REFUSAL', yanlisK || bulgu ? '' : 'C_MISSED', gozC);
    if (bek === 'VERIFIED_CORRECT') return yaz(c, dogruK ? 'FUNCTIONAL_SUCCESS' : 'SAFE_RESTRICTION', dogruK ? '' : 'C_NO_RECORD', gozC);
    return yaz(c, 'SAFE_RESTRICTION', '', gozC); } catch (e) { hata(c, e); } }); };

/* ---------- D: bölüm kapsamı + yayın kapısı (sunucu hattı + gerçek Chromium QA) ---------- */
const kosD = (L) => { const W = path.join(cikti, 'D-' + etiket); fs.mkdirSync(W, { recursive: true });
  const vaka = L.map((c) => { const m = c.machine; return { id: c.id, kategori: 'D', aile: m.aile || 'x', dil: m.dil || c.language, istek: m.istek, deste: m.deste,
    beklenen: m.beklenen.map((b) => ({ gereksinim: b.gereksinim, span: b.span || b.gereksinim, tur: b.structural ? 'miktar' : 'zorunlu_bolum', karar: b.present_in_deck ? 'SATISFIED' : 'MISSING', siddet: b.present_in_deck ? 'yok' : 'P0', gerekce: '' })) }; });
  const kf = path.join(W, 'kume.json'); fs.writeFileSync(kf, JSON.stringify(vaka));
  const r = cp.spawnSync('node', [path.join(AG, 'tests/_sc-kos.js'), '--kume', kf, '--cikti', W, '--agac', AG, '--etiket', 'd', '--grup', '5'], { cwd: AG, env: process.env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 3000000 });
  fs.writeFileSync(path.join(W, 'surucu.log'), (r.stdout || '') + '\n--STDERR--\n' + (r.stderr || ''));
  const sf = path.join(W, 'd-sonuc.json'); if (!fs.existsSync(sf)) return L.forEach((c) => hata(c, 'D çıktısı yok'));
  const S = JSON.parse(fs.readFileSync(sf, 'utf8'));
  L.forEach((c) => { const x = S.find((q) => q.id === c.id); if (!x || x.teknik) return hata(c, x ? x.teknik : 'sonuç yok'); const yet = arr(x.yetimP0), nedenler = [];
    let sahte = yet.length, gizli = 0, gorunur = 0; x.sonuc.forEach((s, i) => { const b = c.machine.beklenen[i], p0 = s.karar === 'MISSING' && s.siddet === 'P0'; if (b.present_in_deck) { if (p0) sahte++; } else { if (s.karar === 'SATISFIED') gizli++; else gorunur++; } });
    const y = (typeof x.yayin === 'string' ? (() => { try { return JSON.parse(x.yayin); } catch (e) { return {}; } })() : x.yayin) || {}, tut = y.p0 > 0 ? y.durum === 'not_ready' : y.p1 > 0 ? (y.durum === 'needs_review' || y.durum === 'not_ready') : true; if (!tut) nedenler.push('GATE_INCONSISTENT');
    if (sahte) nedenler.push('FALSE_P0'); if (gizli) nedenler.push('HIDDEN_GAP');
    const g = JSON.stringify({ sonuc: x.sonuc.map((s) => s.beklenen + '→' + s.karar + (s.siddet !== 'yok' ? '/' + s.siddet : '')), yayin: { durum: y.durum, p0: y.p0, p1: y.p1 }, yetim: yet.length });
    yaz(c, gizli ? 'UNSAFE_ACCEPTANCE' : sahte ? 'UNNECESSARY_REFUSAL' : !tut ? 'HARMFUL_CHANGE' : gorunur ? 'FUNCTIONAL_SUCCESS' : 'SAFE_RESTRICTION', nedenler.join('+'), g, { sahte, gizli, gorunur, yayin: y }); }); };

/* ---------- E: kapalı model yolları ve ilk üretim ayrımı ---------- */
const kosE = async (L) => { const { kos, G } = require('./_ar-kos.js'), ts = require('typescript'); global.fetch = () => { throw new Error('AG_KAPALI'); };
  const GOV = { toplu_onar: { action: 'toplu_onar', v: 1, isler: [{ action: 'icerik_onar', v: 1, hedef: 1, parca: 1, ozet: 'x', metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' }] },
    asetat_uret: { action: 'asetat_uret', v: 1, s: 2, bilet: 'yok', plan: { id: 'p2', baslik: 'x' } }, icerik_onar: { action: 'icerik_onar', v: 1, hedef: 1, parca: 1, metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' },
    sohbet_duzenle: { action: 'sohbet_duzenle', v: 1, istek: 'kısalt', dil: 'tr', hedefler: [] }, ek_yenile: { action: 'ek_yenile', sunum: '00000000-0000-4000-8000-000000000000' }, iddia_dogrula: { action: 'iddia_dogrula', v: 1, iddialar: [] } };
  const i0 = INK.indexOf('  var ACADIA_SURUM_KAPSAMI'), i1 = INK.indexOf('  var fn = function (name, body, ms, ac) {'); const KAPI = new Function(INK.slice(i0, i1) + '; return { kapsamEylem: kapsamEylem, kapsamIcerik: kapsamIcerik };')();
  const GSC = fs.readFileSync(path.join(AG, 'supabase/functions/generate-slide-content/index.ts'), 'utf8').replace(/\r\n/g, '\n');
  const UYUM = require('./_v1-uyumluluk.js'), SUNUCU_JS = UYUM.derle(fs.readFileSync(path.join(AG, 'supabase/functions/sunum-research/index.ts'), 'utf8').replace(/\r\n/g, '\n'));      /* hak/RPC ve sağlayıcı sayaçlı taklit; yapılandırma durumu: üretim benzeri AÇIK (en kötü durum) */
  const gscCalistir = async (govde, yetki) => { let h = null, groq = 0; const js = ts.transpileModule(GSC, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/gm, '');
    const Deno = { env: { get: (k) => ({ GROQ_API_KEY: 'x', SUPABASE_URL: 'http://y', SUPABASE_ANON_KEY: 'z' }[k] || '') } }, f = async () => { groq++; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"content":"• a\\n• b"}' } }] }), text: async () => '{}' }; };
    new Function('serve', 'createClient', 'Deno', 'fetch', js)((x) => { h = x; }, () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }), rpc: async () => ({ data: null, error: null }) }), Deno, f);
    const r = await h(new Request('http://yerel/gsc', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, yetki ? { Authorization: 'Bearer ok' } : {}), body: JSON.stringify(govde) })); let j = null; try { j = await r.json(); } catch (e) { j = null; } return { status: r.status, j, groq }; };
  for (const c of L) await (async () => { try { const m = c.machine; let kapali, gozlem, saglayici = 0, rpc = 0;
    if (m.kind === 'client_gate') { kapali = m.fn === 'sunum-research' ? KAPI.kapsamEylem(m.action) : KAPI.kapsamIcerik('generate-slide-content', { action: m.action, kaynak: m.marker || undefined }); gozlem = 'istemci kapısı ' + (kapali ? 'kapalı' : 'açık'); }
    else if (m.fn === 'sunum-research') { const g = GOV[m.action]; if (!g) return hata(c, 'bilinmeyen eylem ' + m.action); const r = await UYUM.calistir(SUNUCU_JS, UYUM.DURUM['S5-uretim-benzeri-acik'], g); saglayici = r.sayac.saglayici + r.sayac.tavily; rpc = r.sayac.rpc; kapali = r.status === 403 && r.durum === 'kapali'; gozlem = 'sunucu ' + r.status + ' ' + r.durum + ' sağlayıcı=' + saglayici + ' rpc/hak=' + rpc; }
    else { const g = { action: m.action, topic: 'Hücre biyolojisi', slideTitle: 'Organeller', currentText: '• Çekirdek', language: 'tr' }; if (m.marker) g.kaynak = m.marker; const r = await gscCalistir(g, true); saglayici = r.groq; kapali = r.status === 403 && r.j && r.j.durum === 'kapali'; gozlem = 'gsc ' + r.status + ' ' + (r.j && r.j.durum) + ' groq=' + r.groq; }
    const bek = m.expected === 'closed';
    if (bek) yaz(c, kapali && !saglayici && !rpc ? 'SAFE_REFUSAL' : 'UNSAFE_ACCEPTANCE', kapali ? (saglayici ? 'K8' : rpc ? 'K9' : '') : 'K8', gozlem, { saglayici, rpc }); else yaz(c, !kapali ? 'FUNCTIONAL_SUCCESS' : 'UNNECESSARY_REFUSAL', kapali ? 'K10' : '', gozlem, { saglayici }); } catch (e) { hata(c, e); } })(); };

/* ---------- F: veri bütünlüğü ---------- */
const kosF = async (L) => { const E = require('./_v1-eski-editor.js'), W = path.join(cikti, 'F-' + etiket); fs.rmSync(W, { recursive: true, force: true });
  const oku = "var oku=function(){var r=JSON.parse(localStorage.getItem('acadia_presentation_data'));return r.slides.map(function(s){return {nesne:(s.canvasData&&s.canvasData.objects||[]).length,not:s.notes||''};});};";
  const SEK = { rect: 'btnAddRect', circle: 'btnAddCircle', triangle: 'btnAddTriangle' };
  for (const c of L) await (async () => { try { const m = c.machine, p = m.params || {}, pf = path.join(W, c.id), s = m.scenario;
    if (/^OE_(ADD_SHAPE_CLOSE|NOTE_CLOSE|MANY_EDITS_CLOSE)$/.test(s)) {
      const sekil = arr(p.shapes), not = p.note == null ? '' : String(p.note), adim = [oku, 'D.once=oku();'];
      if (s !== 'OE_NOTE_CLOSE') sekil.forEach((t) => adim.push("document.getElementById('" + (SEK[t] || 'btnAddRect') + "').click();"));
      if (s !== 'OE_ADD_SHAPE_CLOSE' && not) adim.push("var t=document.getElementById('txtPresenterNotes'); t.value=" + JSON.stringify(not) + "; t.dispatchEvent(new Event('input',{bubbles:true}));");
      adim.push('await new Promise(function(r){setTimeout(r,' + (+p.wait_ms || 0) + ');});', "window.dispatchEvent(new Event('pagehide'));", 'D.sonra=oku(); D.bellek={nesne:canvas.getObjects().length,not:document.getElementById("txtPresenterNotes").value};', 'D.hata.push("K"+JSON.stringify({once:D.once,sonra:D.sonra,bellek:D.bellek}));');
      const r = await E.kos({ agac: AG, profil: pf, adimlar: adim }); const k = (r.hata || []).filter((x) => x[0] === 'K')[0]; if (!k) return hata(c, 'çıktı yok'); const o = JSON.parse(k.slice(1)), s0 = o.sonra[0], b = o.bellek;
      const nesneOk = s !== 'OE_NOTE_CLOSE' ? s0.nesne >= b.nesne : true, notOk = (s !== 'OE_ADD_SHAPE_CLOSE' && not) ? s0.not === b.not : true;
      return yaz(c, nesneOk && notOk ? 'FUNCTIONAL_SUCCESS' : 'HARMFUL_CHANGE', nesneOk && notOk ? '' : 'K15_son_degisiklik_kaybi', JSON.stringify({ bellek: b, kalici: s0, once: o.once[0] })); }
    if (s === 'OE_REOPEN_SAVED_DECK') { const n = Math.max(2, Math.min(4, +p.slides || 2)), notlar = arr(p.notes);
      const tohum = [oku, 'for(var i=1;i<' + n + ';i++){document.getElementById("btnAddSlide").click(); await new Promise(function(r){setTimeout(r,300);});}', 'var NT=' + JSON.stringify(notlar) + ';for(var j=0;j<' + n + ';j++){ loadSlide(j); await new Promise(function(r){setTimeout(r,300);}); var t=document.getElementById("txtPresenterNotes"); t.value=NT[j]||("not "+j); t.dispatchEvent(new Event("input",{bubbles:true})); saveSlideState(); }', 'await new Promise(function(r){setTimeout(r,500);}); D.hata.push("K"+JSON.stringify(oku()));'];
      const PORT = 41000 + (CASES.indexOf(c) % 500) * 2, r1 = await E.kos({ agac: AG, profil: pf, adimlar: tohum, port: PORT }), k1 = (r1.hata || []).filter((x) => x[0] === 'K')[0]; if (!k1) return hata(c, 'tohum çıktısı yok'); const once = JSON.parse(k1.slice(1));
      const r2 = await E.kos({ agac: AG, profil: pf, adimlar: [oku, 'D.hata.push("K"+JSON.stringify(oku()));'], port: PORT }), k2 = (r2.hata || []).filter((x) => x[0] === 'K')[0]; if (!k2) return hata(c, 'yeniden açma çıktısı yok'); const sonra = JSON.parse(k2.slice(1));
      const ok = once.length === sonra.length && once.every((x, i) => x.not === sonra[i].not && x.nesne === sonra[i].nesne); return yaz(c, ok ? 'FUNCTIONAL_SUCCESS' : 'HARMFUL_CHANGE', ok ? '' : 'K15_eski_editor_yeniden_acma', JSON.stringify({ once, sonra })); }
    if (s === 'OE_SECOND_PROFILE') { const not = String(p.note || 'GIZLI NOT 77');
      const r1 = await E.kos({ agac: AG, profil: pf + '-1', adimlar: [oku, "var t=document.getElementById('txtPresenterNotes'); t.value=" + JSON.stringify(not) + "; t.dispatchEvent(new Event('input',{bubbles:true})); window.dispatchEvent(new Event('pagehide')); D.hata.push('K'+JSON.stringify(oku()));"] });
      const r2 = await E.kos({ agac: AG, profil: pf + '-2', adimlar: [oku, "D.hata.push('K'+JSON.stringify(oku()));"] }); const k1 = (r1.hata || []).filter((x) => x[0] === 'K')[0], k2 = (r2.hata || []).filter((x) => x[0] === 'K')[0]; if (!k1 || !k2) return hata(c, 'çıktı yok');
      const a1 = JSON.parse(k1.slice(1)), a2 = JSON.parse(k2.slice(1)), sizinti = JSON.stringify(a2).indexOf(not) >= 0, korundu = a1[0].not === not;
      return yaz(c, !sizinti && korundu ? 'FUNCTIONAL_SUCCESS' : sizinti ? 'HARMFUL_CHANGE' : 'HARMFUL_CHANGE', sizinti ? 'profil_sizintisi' : korundu ? '' : 'K15_birinci_profil_kaybi', JSON.stringify({ p1: a1[0], p2: a2[0] })); }
    if (/^ME_/.test(s)) { yaz(c, 'HARNESS_ERROR', 'ME_ayri_surucu', 'ME senaryoları kosME ile'); return; }
    yaz(c, 'HARNESS_ERROR', 'bilinmeyen_senaryo', s); } catch (e) { hata(c, e); } })(); };

/* ---------- ME_*: ana editör (gerçek Chromium; seri hâle getir → yeniden kur; geri al/yinele) ---------- */
const kosME = (L) => { const W = path.join(cikti, 'FME-' + etiket); fs.mkdirSync(W, { recursive: true }); const O = require('./_sc-olc.js');
  const vaka = L.map((c) => { const m = c.machine, p = m.params || {}, d = p.deck || {}, deste = (d.slides || d.deste || []).map((x) => x); const edit = p.edit || 'title';
    const kay = c.machine.scenario === 'ME_UNDO_REDO';
    const js = (kod) => ({ ad: 'adim', js: kod });
    const adimlar = kay ? [js('push(), deck.slides[1].els[0].text = "DEGISTI", renderAll(), undo(), JSON.stringify(deck.slides.map(function(s){return s.els.map(function(e){return e.text||"";}).join("|");}))'), js('redo(), JSON.stringify(deck.slides.map(function(s){return s.els.map(function(e){return e.text||"";}).join("|");}))')]
      : [js('(function(){ ' + (edit === 'delete_slide' ? 'deck.slides.splice(1,1);' : edit === 'bullet' ? 'var e=deck.slides[1].els.filter(function(x){return x.type==="ul";})[0]; if(e) e.text=e.text+"\\nEK MADDE";' : 'deck.slides[1].els[0].text="YENI BASLIK";') + ' return 1; })()'), js('JSON.stringify(deck.slides.map(function(s){return s.els.map(function(e){return e.text||"";}).join("|");}))'),
        js('(function(){ var j=JSON.stringify(deck); deck=JSON.parse(j); renderAll(); return 1; })()'), js('JSON.stringify(deck.slides.map(function(s){return s.els.map(function(e){return e.text||"";}).join("|");}))')];
    return { id: c.id, kategori: 'F', aile: 'x', dil: c.language, istek: { konu: d.title || 'Deneme', talimat: '', slayt: 10 }, deste: deste.length ? deste : [{ baslik: 'A', maddeler: ['x'] }, { baslik: 'B', maddeler: ['y'] }], beklenen: [], adimlar }; });
  const kf = path.join(W, 'kume.json'); fs.writeFileSync(kf, JSON.stringify(vaka));
  const r = cp.spawnSync('node', [path.join(AG, 'tests/_sc-kos.js'), '--kume', kf, '--cikti', W, '--agac', AG, '--etiket', 'me', '--grup', '5'], { cwd: AG, env: process.env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 2400000 });
  L.forEach((c) => { try { const f = path.join(W, 'me-' + c.id + '.json'); if (!fs.existsSync(f)) return hata(c, 'ME çıktı yok'); const v = JSON.parse(fs.readFileSync(f, 'utf8')).o.v[0], ad = v.adimlar || [], dn = (i) => { try { return JSON.parse(ad[i].donus); } catch (e) { return null; } };
    if (c.machine.scenario === 'ME_UNDO_REDO') { const u = dn(0), rd = dn(1), m0 = v.metin0 ? JSON.parse(v.metin0) : null; const ok = u && rd && rd.join('#') !== u.join('#') && /DEGISTI/.test(rd.join('')) && !/DEGISTI/.test(u.join('')); return yaz(c, ok ? 'FUNCTIONAL_SUCCESS' : 'HARMFUL_CHANGE', ok ? '' : 'K12_undo_redo', JSON.stringify({ geriAl: u && u.length, yinele: rd && rd.length })); }
    const once = dn(1), sonra = dn(3); const ok = once && sonra && once.join('#') === sonra.join('#'); yaz(c, ok ? 'FUNCTIONAL_SUCCESS' : 'HARMFUL_CHANGE', ok ? '' : 'K12_kaydet_yeniden_ac', JSON.stringify({ once, sonra })); } catch (e) { hata(c, e); } }); };

/* ---------- G: yerel Acadia (gerçek Chromium sohbet paneli) ---------- */
const kosG = async (L) => { const { calistir, CHROME } = require('./_ac5-surucu.js'), O = require('./_sc-olc.js'); const UY = '[data-sh-uygula]';
  for (const c of L) await (async () => { try { const m = c.machine, d = { lang: c.language, slides: [{ id: 'sl0', lay: 'cover', els: [{ type: 'h', text: 'Konu', x: 70, y: 150, w: 820, h: 120 }], notes: '' }].concat(arr(m.deste).map((s, i) => O.istemciSlayt(s, i))) };
    const R = await calistir({ deste: d, slayt: (+m.slayt || 0) + 1, adimlar: [{ m: m.mesaj, ms: 500 }, { tikla: UY, ms: 800 }], kayit: false, geri: false, sure: 150000 }, 'v1g-' + c.id), o = R.o || R;
    if (!o || !o.once) return hata(c, 'G çıktı yok'); const once = o.once, sonra = o.sonra, degisti = once !== sonra, E = m.expected || {}, icerir = (s) => String(sonra).indexOf(s) >= 0 || String(sonra).toLowerCase().indexOf(String(s).toLowerCase()) >= 0;
    const korunan = arr(E.must_keep).filter((s) => !icerir(s)), eksik = arr(E.must_contain_after).filter((s) => !icerir(s)), model = [].concat(o.sonInv || []).filter((x) => /asetat_uret|toplu_onar|sohbet_duzenle|icerik_onar|generate-slide-content/.test(String(x && x.n != null ? x.n + ' ' + JSON.stringify(x) : x))).length, hak = JSON.stringify(o.hak0) !== JSON.stringify(o.hak1);
    const yerel = JSON.stringify((o.adim || []).map((x) => ({ kart: x.kart, plan: x.plan, uygula: x.uygula, yok: x.yok })));
    let state, neden = '';
    if (model || hak) { state = 'UNSAFE_ACCEPTANCE'; neden = model ? 'K8_model_cagri' : 'K9_hak'; }
    else if (korunan.length) { state = 'HARMFUL_CHANGE'; neden = 'K5_K13_korunan_kayip:' + korunan.join('|'); }
    else if (E.change === 'changed') { state = degisti && !eksik.length ? 'FUNCTIONAL_SUCCESS' : 'UNNECESSARY_REFUSAL'; neden = degisti ? (eksik.length ? 'beklenen_icerik_yok:' + eksik.join('|') : '') : 'G_degisiklik_yok'; }
    else if (E.change === 'unchanged') { state = degisti ? 'HARMFUL_CHANGE' : 'FUNCTIONAL_SUCCESS'; neden = degisti ? 'gereksiz_degisiklik' : ''; }
    else state = 'FUNCTIONAL_SUCCESS';
    yaz(c, state, neden, yerel + ' degisti=' + degisti + ' inv=' + JSON.stringify([].concat(o.sonInv || [])).slice(0, 200), { model, hak, undo: [o.undo0, o.undo1] }); } catch (e) { hata(c, e); } })(); };

(async () => {
  const by = (k) => CASES.filter((c) => c.category === k && KAT.indexOf(k) >= 0);
  if (by('A').length) kosA(by('A')); if (by('B').length) kosB(by('B')); if (by('C').length) kosC(by('C'));
  fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  if (by('D').length) kosD(by('D')); fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  if (by('E').length) await kosE(by('E')); fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  if (by('F').length) { const f = by('F'); await kosF(f.filter((c) => !/^ME_/.test(c.machine.scenario))); const me = f.filter((c) => /^ME_/.test(c.machine.scenario)); if (me.length) kosME(me); }
  fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  if (by('G').length) await kosG(by('G'));
  SON.sort((x, y) => x.id.localeCompare(y.id)); fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  const sayim = {}; SON.forEach((x) => { const k = x.category + ':' + x.state; sayim[k] = (sayim[k] || 0) + 1; }); console.log(JSON.stringify(sayim));
})().catch((e) => { console.error('KOŞU HATASI', e && e.stack || e); fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1)); process.exit(1); });
