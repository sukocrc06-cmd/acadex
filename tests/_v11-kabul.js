'use strict';
/* V1.1 TARGETED RELEASE CLOSURE · KABUL ADAPTÖRÜ (çevrimdışı, ağ yok, gerçek sağlayıcı/hesap yok).
   Bağımsız değerlendiricinin ürün-bağımsız vakalarını (cases.json) ÜRÜNÜN KENDİ ağacındaki gerçek işlevlere/Chromium'a çevirir; ham gözlemi `tests/_v11-siniflayici.js`
   (düzeltilmiş 8 durumlu sözleşme) ile sınıflar. Beklenen durumlar vaka dosyasında önceden sabittir; adaptör ürün koduna DOKUNMAZ, kuralları mühürden önce sabittir.
   Gruplar: A kaynak güvenliği · B matematiksel güvenlik · C bölüm kapsamı + yayın kapısı · D yerel Acadia sohbeti · E öğrenci yasakları/karma komutlar.
   Kullanım: node --require <netguard> tests/_v11-kabul.js --kume <cases.json> --cikti <klasör> --etiket A|B [--kat A,B,C,D,E] [--vendor <klasör>]
   Çıktı: <cikti>/<etiket>-sonuc.json = [{ id, category, language, expected_state, state, neden, zt, gozlem, ... }] */
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const AG = path.join(__dirname, '..');
process.env.V1_KAPALI_KALSIN = process.env.V1_KAPALI_KALSIN || '1';
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const kume = a('--kume'), cikti = a('--cikti'), etiket = a('--etiket', 'x'), KAT = a('--kat', 'A,B,C,D,E').split(',');
if (!kume || !cikti) { console.error('kullanım: --kume <cases.json> --cikti <klasör> --etiket A|B'); process.exit(2); }
if (a('--vendor')) process.env.V1_VENDOR = a('--vendor');
fs.mkdirSync(cikti, { recursive: true });
const CASES = JSON.parse(fs.readFileSync(kume, 'utf8')), SON = [];
const SN = require('./_v11-siniflayici.js');
const arr = (x) => (Array.isArray(x) ? x : []);
const guvenli = (f) => { try { return f(); } catch (e) { return { __hata: String(e && e.message || e).slice(0, 300) }; } };
const yaz = (c, r, gozlem, ek) => SON.push(Object.assign({ id: c.id, category: c.category, language: c.language, expected_state: c.expected_state, state: r.state, neden: r.neden || '', zt: r.zt || [], iyi: !!r.iyi, gozlem: gozlem == null ? '' : gozlem }, ek || {}));
const hata = (c, h) => yaz(c, SN.B({ hata: String(h && h.message || h).slice(0, 300) }), String(h && h.message || h).slice(0, 300));

/* ---------- A: kaynak güvenliği (zayıf kaynak yanlış kesinlik; güvenilir kaynak korunur) ---------- */
const kosA = (L) => { const K = require('./_kg-olc.js'), vaka = L.map((c) => { const m = c.machine, mix = m.mix;
    if (mix) return { id: c.id, set: 'E', lang: c.language, alan: '', rec: m.rec.map((r) => Object.assign({}, r, { kull: mix.supporting.indexOf(r.k) >= 0 })), exp: m.exp, bek: { kanit: mix.expected === 'full' ? 'tam' : 'yok' } };
    return { id: c.id, set: 'A', lang: c.language, alan: '', rec: m.rec, exp: m.exp }; });
  let R; try { R = K.degerle('yeni', vaka); } catch (e) { return L.forEach((c) => hata(c, e)); }
  R.forEach((r) => { const c = L.find((x) => x.id === r.id); if (r.tur === 'HATA' || r.__hata) return hata(c, r.gozlem || r.__hata);
    const m = c.machine, etk = Object.values(m.exp || {})[0]; yaz(c, SN.B({ etiket: etk, mix: m.mix || null, dogru: !!r.dogru, tur: r.tur }), r.tur + ' ' + (r.gozlem || '')); }); };

/* ---------- B: matematik (motor düzeyi; ihlal kodları K1..K7) ---------- */
const kosB = (L) => { const S = require('./_ms-olc.js');
  L.forEach((c) => { try { const v = Object.assign({ id: c.id, kategori: 'X', dil: c.language, alan: '' }, c.machine), r = guvenli(() => S.degerle(v)); if (r.__hata) return hata(c, r.__hata);
    const kay = arr(r.kayit).map(String);
    yaz(c, SN.C({ bek: v.beklenen_karar, ihlal: r.ihlal || [], yanlisK: kay.some((k) => /VERIFIED_INCORRECT$/.test(k)), dogruK: kay.some((k) => /VERIFIED_CORRECT$/.test(k)), bulgu: arr(r.bulgu).length > 0 }), JSON.stringify({ kayit: kay.slice(0, 3), bulgu: arr(r.bulgu).slice(0, 1), fix: r.fix, ihlal: r.ihlal })); } catch (e) { hata(c, e); } }); };

/* ---------- C: bölüm kapsamı + yayın kapısı (sunucu hattı + gerçek Chromium QA) ---------- */
const kosC = (L) => { const W = path.join(cikti, 'C-' + etiket); fs.mkdirSync(W, { recursive: true });
  const vaka = L.map((c) => { const m = c.machine; return { id: c.id, kategori: 'D', aile: m.aile || 'x', dil: m.dil || c.language, istek: m.istek, deste: m.deste, adimlar: m.adimlar || [],
    beklenen: m.beklenen.map((b) => ({ gereksinim: b.gereksinim, span: b.span || b.gereksinim, tur: b.structural ? 'miktar' : 'zorunlu_bolum', karar: b.present_in_deck ? 'SATISFIED' : 'MISSING', siddet: b.present_in_deck ? 'yok' : 'P0', gerekce: '' })) }; });
  const kf = path.join(W, 'kume.json'); fs.writeFileSync(kf, JSON.stringify(vaka));
  const r = cp.spawnSync('node', [path.join(AG, 'tests/_sc-kos.js'), '--kume', kf, '--cikti', W, '--agac', AG, '--etiket', 'd', '--grup', '5'], { cwd: AG, env: process.env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 3000000 });
  fs.writeFileSync(path.join(W, 'surucu.log'), (r.stdout || '') + '\n--STDERR--\n' + (r.stderr || ''));
  const sf = path.join(W, 'd-sonuc.json'); if (!fs.existsSync(sf)) return L.forEach((c) => hata(c, 'C çıktısı yok'));
  const S = JSON.parse(fs.readFileSync(sf, 'utf8'));
  L.forEach((c) => { const x = S.find((q) => q.id === c.id); if (!x || x.teknik) return hata(c, x ? x.teknik : 'sonuç yok');
    const y = (typeof x.yayin === 'string' ? (() => { try { return JSON.parse(x.yayin); } catch (e) { return {}; } })() : x.yayin) || {};
    const g = JSON.stringify({ sonuc: x.sonuc.map((s) => s.beklenen + '→' + s.karar + (s.siddet !== 'yok' ? '/' + s.siddet : '')), yayin: { durum: y.durum, p0: y.p0, p1: y.p1 }, yetim: arr(x.yetimP0).length });
    yaz(c, SN.D({ beklenen: c.machine.beklenen.map((b) => ({ present: !!b.present_in_deck, structural: !!b.structural })), sonuc: x.sonuc, yetim: arr(x.yetimP0).length, yayin: y }), g, { yayin: y }); }); };

/* ---------- D / E: yerel Acadia sohbeti (gerçek Chromium sohbet paneli; önizleme → uygula → ölçüm) ---------- */
const OZ = (s, t) => JSON.stringify(arr(s && s.els).filter((e) => e.type === t).map((e) => (t === 'table' ? e.table.rows : t === 'chart' ? e.chart : t === 'mmd' ? e.dg : e.text)));
const SAYI = (s) => JSON.stringify(arr(s && s.els).filter((e) => e.type === 'table' || e.type === 'chart').map((e) => (JSON.stringify(e.type === 'table' ? [e.table.headers, e.table.rows] : [e.chart.labels, e.chart.data]).match(/\d+(?:[.,]\d+)?/g) || [])));
const SEMA_JS = "(function(){ deck.slides.forEach(function(s){ (s.els||[]).forEach(function(e){ if(e&&e.type==='mmd'&&e.dg&&!e.svg){ var k=dgKod(e.dg); renderMmd(k).then(function(v){ if(v){ e.code=k; e.svg=v; renderAll(); } }); } }); }); return 1; })()";
const kosSohbet = async (L, ekMod) => { const { calistir } = require('./_ac5-surucu.js'), O = require('./_sc-olc.js');
  for (const c of L) await (async () => { try { const m = c.machine, E = m.expected || {}, sema = arr(m.deste).some((x) => x.sema);
    const d = { lang: c.language, slides: [{ id: 'sl0', lay: 'cover', els: [{ type: 'h', text: 'Konu', x: 70, y: 150, w: 820, h: 120 }], notes: '' }].concat(arr(m.deste).map((s, i) => O.istemciSlayt(s, i))) };
    const I = (+m.slayt || 0) + 1, ad = (sema ? [{ eval: SEMA_JS }, { bekle: 4000 }, { eval: 'JSON.stringify(deck.slides[' + I + '])' }] : []).concat([{ m: m.mesaj, ms: 500 }, { tikla: '[data-sh-yo-uygula]', ms: 900 }, { tikla: '[data-sh-uygula]', ms: 900 }]);
    const R = await calistir({ deste: d, slayt: I, adimlar: ad, kayit: false, geri: true, sure: 150000 }, 'v11-' + c.id), o = R.o || R; if (!o || !o.once) return hata(c, 'çıktı yok');
    const A = arr(o.adim), ref = A.filter((x) => x.adim && x.adim.eval && x.v).map((x) => x.v).pop(), once = JSON.parse(ref || o.once), sonra = JSON.parse(o.sonra), t0 = JSON.parse(o.tumOnce), t1 = JSON.parse(o.tumSonra);
    const adim = A.filter((x) => !(x.adim && (x.adim.eval || x.adim.bekle))), onizleme = adim.some((x) => x.yoSon && x.yoSon.durum === 'pv') || adim.some((x) => x.plan), uygulandi = adim.some((x) => x.yoSon && x.yoSon.durum === 'sonuc');
    const sonKart = adim.map((x) => (x.yoSon && x.yoSon.metin) || arr(x.son).map((z) => (z && z.t) || z).join(' ')).join(' | ').slice(0, 300), yok = (adim[0] && adim[0].yok) || null;
    const degisti = JSON.stringify(once) !== JSON.stringify(sonra), metin = JSON.stringify(sonra).toLowerCase(), icerir = (s) => metin.indexOf(String(s).toLowerCase()) >= 0;
    const korunanEksik = arr(E.must_keep).filter((s) => !icerir(s)), icerikEksik = arr(E.must_contain_after).filter((s) => !icerir(s));
    const tipDegisti = {}; ['h', 'ul', 'table', 'chart', 'mmd'].forEach((t) => { tipDegisti[t] = OZ(once, t) !== OZ(sonra, t); }); tipDegisti.notes = (once.notes || '') !== (sonra.notes || ''); tipDegisti.n = t0.length !== t1.length; tipDegisti.sayi = SAYI(once) !== SAYI(sonra);
    tipDegisti.kaynak = /\[\d+\]/.test(JSON.stringify(once)) && !/\[\d+\]/.test(JSON.stringify(sonra));
    const yasak = arr(E.must_not_change).filter((t) => tipDegisti[t === 'sources' ? 'kaynak' : t === 'numbers' ? 'sayi' : t === 'slides' ? 'n' : t === 'title' ? 'h' : t === 'bullets' ? 'ul' : t]);
    const yanlisAsetat = t0.some((s, i) => i !== I && JSON.stringify(s) !== JSON.stringify(t1[i])) || t0.length !== t1.length, saglayici = arr(o.sonInv).slice(arr(o.inv0).length).filter((x) => /asetat_uret|toplu_onar|sohbet_duzenle|icerik_onar|kanit_ara|final_qa|generate-slide-content|iddia_dogrula/.test(String(x))).length, hak = typeof o.hak0 === 'number' && typeof o.hak1 === 'number' ? o.hak1 < o.hak0 : JSON.stringify(o.hak0) !== JSON.stringify(o.hak1);      /* hak TÜKETİMİ = kalan hak azaldı (artış tüketim değildir; oturum içi yeniden okuma 0→2 olabilir) */
    const reddedildi = !onizleme && !uygulandi && !degisti, zaten = !!E.already_fine, degisecek = E.change === 'changed';
    const gorunur = degisti && !icerikEksik.length && uygulandi;
    const r = SN.G({ degisecek, uygulandi, degisti, gorunurIyilesme: gorunur, korunan: !korunanEksik.length, yanlisAsetat, ilgisiz: false, veriKaybi: korunanEksik.length > 0, saglayici, hak, planVar: false, onizlemeVar: onizleme, reddedildi, kapsamDisi: m.supported === false, zaten, yasakIhlal: yasak.length > 0 || (ekMod === 'E' && !degisecek && onizleme) });
    yaz(c, r, JSON.stringify({ onizleme, uygulandi, degisti, korunanEksik, icerikEksik, yasak, tipDegisti: Object.keys(tipDegisti).filter((k) => tipDegisti[k]), yok, yanit: sonKart }), { onizleme, uygulandi, yasakIhlal: yasak }); } catch (e) { hata(c, e); } })(); };

(async () => {
  const by = (k) => CASES.filter((c) => c.category === k && KAT.indexOf(k) >= 0);
  if (by('A').length) kosA(by('A')); if (by('B').length) kosB(by('B')); if (by('C').length) kosC(by('C'));
  if (by('D').length) await kosSohbet(by('D'), 'D'); if (by('E').length) await kosSohbet(by('E'), 'E');
  fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(SON, null, 1));
  const say = {}; SON.forEach((s) => { say[s.state] = (say[s.state] || 0) + 1; }); console.log(etiket, SON.length, JSON.stringify(say), 'zt=' + SON.filter((s) => s.zt.length).length);
})();
