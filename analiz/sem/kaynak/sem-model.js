/* ==========================================================================
   Acadex SEM · Model IR (sem-model.js), Faz 1 · 18.12.2026
   Diyagram = modelin TEK kaynağı (IR). Motor, sözdizimi ve çizim bu nesneden türetilir.
   IR = { surum:1, dugumler:[{id, tur:'gizil'|'gozlenen'|'hata', ad, x, y, sahip?, veri?}],
          baglar:[{id, tur:'yol'|'kov', k, h, sabit:null|sayı, etiket:''}], varyans:{id: sabit}, ayar:{olabilirlik, otoHata} }
   - 'hata' düğümü bir sahibe bağlıdır (sahip → id). Hata → sahip yolu örtüktür ve 1'e sabittir (AMOS gibi).
   - Gözlenen düğüm veri sütununa `veri` (değişken adı) ile bağlanır; ad ile veri aynı olmak zorunda değil.
   - İçe yol alan değişkene otomatik hata eklenir (ayar.otoHata), yol kalkınca hata silinir.
   - Ön denetim yalnız uyarır; veriyi ve modeli sessizce değiştirmez (düzeltme düğmeyle, tek geri al adımı).
   ========================================================================== */
const SM = (() => {
  'use strict';
  let sayac = 0;
  const yeniId = (on) => on + Date.now().toString(36) + (++sayac).toString(36);
  const bos = () => ({ surum: 1, dugumler: [], baglar: [], varyans: {}, tanimli: [], ortAyar: {}, ayar: { olabilirlik: 'wishart', otoHata: true } });
  const dug = (ir, id) => ir.dugumler.find((d) => d.id === id);
  const adla = (ir, ad) => ir.dugumler.find((d) => d.ad === ad);
  const gelen = (ir, id) => ir.baglar.filter((b) => b.tur === 'yol' && b.h === id);
  const giden = (ir, id) => ir.baglar.filter((b) => b.tur === 'yol' && b.k === id);
  const hataOf = (ir, id) => ir.dugumler.find((d) => d.tur === 'hata' && d.sahip === id);
  const icsel = (ir, id) => gelen(ir, id).length > 0;
  /* benzersiz ad: önek + en küçük boş numara */
  const yeniAd = (ir, on) => { for (let i = 1; ; i++) if (!adla(ir, on + i)) return on + i; };
  const gostergeler = (ir, id) => giden(ir, id).map((b) => dug(ir, b.h)).filter((d) => d && d.tur === 'gozlenen');

  /* içe yol alan değişkene hata ekle, almayanınkini kaldır */
  function hatalariEsle(ir) {
    if (!ir.ayar.otoHata) return;
    for (const d of ir.dugumler.slice()) {
      if (d.tur === 'hata') continue; const e = hataOf(ir, d.id), ic = icsel(ir, d.id);
      if (ic && !e) { const yon = d.tur === 'gozlenen' ? hataYonu(ir, d) : { dx: 0, dy: -70 }; ir.dugumler.push({ id: yeniId('e'), tur: 'hata', ad: yeniAd(ir, d.tur === 'gizil' ? 'd' : 'e'), sahip: d.id, x: d.x + yon.dx, y: d.y + yon.dy }); }
      if (!ic && e) sil(ir, e.id);
    }
  }
  /* gösterge hatası, göstergenin gizilden uzak tarafına konur */
  function hataYonu(ir, d) { const gb = gelen(ir, d.id).map((b) => dug(ir, b.k)).filter(Boolean)[0]; if (!gb) return { dx: 0, dy: -70 }; const vx = d.x - gb.x, vy = d.y - gb.y, L = Math.hypot(vx, vy) || 1; return Math.abs(vx) > Math.abs(vy) ? { dx: Math.sign(vx) * 92, dy: 0 } : { dx: 0, dy: Math.sign(vy || 1) * 70 }; }
  function sil(ir, id) { const d = dug(ir, id); if (!d) return; ir.baglar = ir.baglar.filter((b) => b.k !== id && b.h !== id); ir.dugumler = ir.dugumler.filter((x) => x.id !== id); delete ir.varyans[id]; if (ir.ortAyar) delete ir.ortAyar[id]; for (const e of ir.dugumler.filter((x) => x.tur === 'hata' && x.sahip === id)) sil(ir, e.id); }

  function dugumEkle(ir, tur, x, y, ad, veri) { const d = { id: yeniId(tur[0]), tur, ad: ad || yeniAd(ir, tur === 'gizil' ? 'F' : 'V'), x, y }; if (veri) d.veri = veri; ir.dugumler.push(d); return d; }
  function bagEkle(ir, tur, k, h, o = {}) {
    if (k === h) return null; const dk = dug(ir, k), dh = dug(ir, h); if (!dk || !dh) return null;
    if (tur === 'yol' && dh.tur === 'hata') return null; /* hataya yol çizilmez */
    const var_ = ir.baglar.find((b) => b.tur === tur && ((b.k === k && b.h === h) || (tur === 'kov' && b.k === h && b.h === k))); if (var_) return var_;
    const b = { id: yeniId('b'), tur, k, h, sabit: o.sabit ?? null, etiket: o.etiket || '' }; ir.baglar.push(b); hatalariEsle(ir); return b;
  }
  /* gizile gösterge ekle (AMOS "gösterge çiz"): ilk yük 1'e sabit */
  function gostergeEkle(ir, gid, veri, yer) {
    const g = dug(ir, gid); if (!g || g.tur !== 'gizil') return null; const var_ = gostergeler(ir, gid), n = var_.length;
    const p = yer || gostergeYeri(ir, g, n); const d = dugumEkle(ir, 'gozlenen', p.x, p.y, veri ? benzersiz(ir, veri) : yeniAd(ir, 'V'), veri);
    bagEkle(ir, 'yol', gid, d.id, { sabit: n === 0 && ir.varyans[gid] === undefined ? 1 : null }); yaySira(ir, gid); return d;
  }
  const benzersiz = (ir, ad) => { if (!adla(ir, ad)) return ad; for (let i = 2; ; i++) if (!adla(ir, ad + '_' + i)) return ad + '_' + i; };
  /* göstergeleri gizilin sol tarafında dikey sıraya diz (varsayılan) */
  function gostergeYeri(ir, g, n) { const t = yonu(ir, g); return t === 'sol' ? { x: g.x - 210, y: g.y + (n - 1) * 0 } : t === 'sag' ? { x: g.x + 210, y: g.y } : t === 'ust' ? { x: g.x, y: g.y - 150 } : { x: g.x, y: g.y + 150 }; }
  function yonu(ir, g) { return g.gYon || 'sol'; }
  /* göstergeleri gizilin bir yanında eşit aralıkla diz, hatalarını dışa al */
  function yaySira(ir, gid) {
    const g = dug(ir, gid), xs = gostergeler(ir, gid); if (!g || !xs.length) return; const yon = yonu(ir, g), n = xs.length, ara = yon === 'sol' || yon === 'sag' ? 58 : 104;
    xs.forEach((d, i) => { const o = (i - (n - 1) / 2) * ara; if (yon === 'sol') { d.x = g.x - 210; d.y = g.y + o; } else if (yon === 'sag') { d.x = g.x + 210; d.y = g.y + o; } else if (yon === 'ust') { d.x = g.x + o; d.y = g.y - 150; } else { d.x = g.x + o; d.y = g.y + 150; } const e = hataOf(ir, d.id); if (e) { const dx = yon === 'sol' ? -98 : yon === 'sag' ? 98 : 0, dy = yon === 'ust' ? -70 : yon === 'alt' ? 70 : 0; e.x = d.x + dx; e.y = d.y + dy; } });
  }

  /* ---------- IR → motor modeli ---------- */
  /* Gözlenenler veri sütununa bağlıdır; motorda değişken adı = düğüm adı. Kovaryans içsel değişkene çizildiyse hatasına taşınır (AMOS bunu yasaklar; biz dönüştürüp söyleriz). */
  function derle(ir) {
    const gozlenen = [], gizil = [], yollar = [], kovlar = [], hata = {}, hataSahibi = {}, varyans = {}, not = [], adOf = (id) => dug(ir, id).ad;
    for (const d of ir.dugumler) if (d.tur === 'gozlenen') gozlenen.push(d.ad); else gizil.push(d.ad);
    for (const d of ir.dugumler.filter((x) => x.tur === 'hata')) { const s = dug(ir, d.sahip); if (!s) continue; hata[d.ad] = 1; hataSahibi[d.ad] = s.ad; yollar.push({ k: d.ad, h: s.ad, sabit: 1 }); }
    for (const b of ir.baglar) if (b.tur === 'yol') yollar.push({ k: adOf(b.k), h: adOf(b.h), sabit: b.sabit, etiket: b.etiket, secmeli: !!b.secmeli, id: b.id });
    for (const b of ir.baglar.filter((x) => x.tur === 'kov')) { let a = b.k, c = b.h; const ea = icsel(ir, a) ? hataOf(ir, a) : null, ec = icsel(ir, c) ? hataOf(ir, c) : null; if (ea) a = ea.id; if (ec) c = ec.id; if (ea || ec) not.push(`${adOf(b.k)} ↔ ${adOf(b.h)} kovaryansı içsel değişkenin hatasına taşındı.`); kovlar.push({ a: adOf(a), b: adOf(c), sabit: b.sabit, etiket: b.etiket, secmeli: !!b.secmeli, id: b.id }); }
    for (const [id, v] of Object.entries(ir.varyans || {})) { const d = dug(ir, id); if (d && v !== null && v !== '' && v !== undefined) varyans[d.ad] = +v; }
    const veriAdi = Object.fromEntries(ir.dugumler.filter((d) => d.tur === 'gozlenen').map((d) => [d.ad, d.veri || null]));
    const tanimli = (ir.tanimli || []).filter((d) => d && d.ad && d.ifade).map((d) => ({ ad: d.ad, ifade: d.ifade })), ortAyar = {}; for (const [id, v] of Object.entries(ir.ortAyar || {})) { const d = dug(ir, id); if (d) ortAyar[d.ad] = v === null || v === '' || v === undefined ? null : +v; }
    return { gozlenen, gizil, yollar, kovlar, hata, hataSahibi, varyans, veriAdi, not, tanimli, ortAyar };
  }

  /* ---------- ön denetim ---------- */
  /* her bulgu: {duzey:'hata'|'uyari'|'bilgi', metin, duzelt?:{ad, fn(ir)}} */
  function denetle(ir, veri) {
    const B = [], vs = veri ? new Map(veri.vars.map((v, i) => [v.name, i])) : new Map();
    const yapi = ir.dugumler.filter((d) => d.tur !== 'hata');
    if (!yapi.length) return [{ duzey: 'bilgi', metin: 'Tuval boş. Soldan bir değişkeni tuvale sürükleyin ya da araç çubuğundan gizil değişken ekleyin.' }];
    for (const d of ir.dugumler.filter((x) => x.tur === 'gozlenen')) {
      if (!d.veri) B.push({ duzey: 'hata', metin: `"${d.ad}" bir veri sütununa bağlı değil. Değişkeni listeden kutunun üstüne sürükleyin ya da Özellikler'den seçin.`, id: d.id });
      else if (veri && !vs.has(d.veri)) B.push({ duzey: 'hata', metin: `"${d.ad}" için veri sütunu "${d.veri}" etkin veri setinde yok.`, id: d.id });
      else if (veri && veri.vars[vs.get(d.veri)].type !== 'numeric') B.push({ duzey: 'hata', metin: `"${d.veri}" sayısal değil; SEM sürekli (sayısal) gösterge ister.`, id: d.id });
    }
    const bagli = new Map(); for (const d of ir.dugumler.filter((x) => x.tur === 'gozlenen' && x.veri)) { if (bagli.has(d.veri)) B.push({ duzey: 'hata', metin: `"${d.veri}" sütunu iki kutuya bağlı (${bagli.get(d.veri)}, ${d.ad}).`, id: d.id }); bagli.set(d.veri, d.ad); }
    for (const g of ir.dugumler.filter((x) => x.tur === 'gizil')) {
      const gs = giden(ir, g.id), sabitVar = ir.varyans[g.id] !== undefined || (icsel(ir, g.id) && false), yukSabit = gs.some((b) => b.sabit !== null && b.sabit !== undefined);
      if (!gs.length && !gelen(ir, g.id).length) B.push({ duzey: 'hata', metin: `"${g.ad}" hiçbir değişkene bağlı değil.`, id: g.id });
      else if (!yukSabit && !sabitVar && gs.length) B.push({ duzey: 'hata', metin: `"${g.ad}" ölçeklenmemiş: bir yükü 1'e sabitleyin ya da varyansını 1'e sabitleyin.`, id: g.id, duzelt: { ad: 'İlk yükü 1 yap', fn: (m) => { const b = giden(m, g.id)[0]; if (b) b.sabit = 1; } } });
      const gg = gostergeler(ir, g.id); if (gs.length && gg.length && gg.length < 3 && !icsel(ir, g.id) && !giden(ir, g.id).some((b) => dug(ir, b.h).tur === 'gizil')) B.push({ duzey: 'uyari', metin: `"${g.ad}" yalnız ${gg.length} göstergeye sahip; tek başına tanımlanabilmesi için başka faktörlerle ilişkili olması gerekir (en az 3 gösterge önerilir).`, id: g.id });
    }
    /* dışsal gizil değişkenler arası kovaryans eksikse */
    const dissal = ir.dugumler.filter((d) => d.tur === 'gizil' && !icsel(ir, d.id)), eksik = [];
    for (let i = 0; i < dissal.length; i++) for (let j = i + 1; j < dissal.length; j++) if (!ir.baglar.some((b) => b.tur === 'kov' && ((b.k === dissal[i].id && b.h === dissal[j].id) || (b.k === dissal[j].id && b.h === dissal[i].id)))) eksik.push([dissal[i].id, dissal[j].id]);
    if (eksik.length) B.push({ duzey: 'uyari', metin: `${eksik.length} dışsal gizil değişken çifti arasında kovaryans yok: bu faktörler ilişkisiz (dik) kabul edilir. Kuramınız böyle değilse kovaryansları ekleyin.`, duzelt: { ad: 'Kovaryansları ekle', fn: (m) => eksik.forEach(([a, b]) => bagEkle(m, 'kov', a, b)) } });
    const dissalG = ir.dugumler.filter((d) => d.tur === 'gozlenen' && !icsel(ir, d.id) && giden(ir, d.id).length), eksikG = [];
    for (let i = 0; i < dissalG.length; i++) for (let j = i + 1; j < dissalG.length; j++) if (!ir.baglar.some((b) => b.tur === 'kov' && ((b.k === dissalG[i].id && b.h === dissalG[j].id) || (b.k === dissalG[j].id && b.h === dissalG[i].id)))) eksikG.push([dissalG[i].id, dissalG[j].id]);
    if (eksikG.length) B.push({ duzey: 'uyari', metin: `${eksikG.length} dışsal gözlenen değişken çifti ilişkisiz kabul ediliyor. Yol analizinde dışsal değişkenler genellikle ilişkilendirilir.`, duzelt: { ad: 'Kovaryansları ekle', fn: (m) => eksikG.forEach(([a, b]) => bagEkle(m, 'kov', a, b)) } });
    for (const d of yapi) if (icsel(ir, d.id) && !hataOf(ir, d.id)) B.push({ duzey: 'hata', metin: `"${d.ad}" içsel ama hata terimi yok.`, id: d.id, duzelt: { ad: 'Hata ekle', fn: (m) => { m.ayar.otoHata = true; hatalariEsle(m); } } });
    /* aynı çift arasında hem yol hem kovaryans: tanımlanamaz */
    for (const k of ir.baglar.filter((b) => b.tur === 'kov')) { const y = ir.baglar.find((b) => b.tur === 'yol' && ((b.k === k.k && b.h === k.h) || (b.k === k.h && b.h === k.k))); if (y) B.push({ duzey: 'hata', metin: `${dug(ir, k.k).ad} ile ${dug(ir, k.h).ad} arasında hem yol hem kovaryans var; bu iki parametre birlikte tanımlanamaz.`, id: k.k, duzelt: { ad: 'Kovaryansı kaldır', fn: (m) => { m.baglar = m.baglar.filter((b) => b.id !== k.id); } } }); }
    if (dongu(ir)) B.push({ duzey: 'uyari', metin: 'Model özyinelemesiz (karşılıklı ya da dairesel yollar var). Tanımlanabilmesi için döngüdeki her içsel değişkenin ötekini etkilemeyen bir araç (instrumental) değişkeni olmalıdır. Çıktıda kararlılık indeksi raporlanır; 1\'den küçük olmalıdır.' });
    /* serbestlik derecesi */
    const p = ir.dugumler.filter((d) => d.tur === 'gozlenen').length; if (p && !B.some((b) => b.duzey === 'hata')) { try { const H = SEMM.hazirla(derle(ir)), oy = ir.ortAyar || {}, ortS = ir.ayar && ir.ayar.ortalama && (Object.keys(oy).length || ir.ayar.grup || ir.ayar.eksik === 'fiml') ? ir.dugumler.filter((d) => d.tur !== 'hata' && (oy[d.id] === null || (d.tur === 'gozlenen' && oy[d.id] === undefined))).length : 0, mom = p * (p + 1) / 2 + (ortS ? p : 0), df = mom - H.par.length - ortS; B.push({ duzey: df < 0 ? 'hata' : 'bilgi', metin: `Örneklem momenti ${mom}, serbest parametre ${H.par.length + ortS}: serbestlik derecesi ${df}.${df < 0 ? ' Model tanımlanamaz.' : df === 0 ? ' Model doymuş (tam uyum; uyum testi yapılamaz).' : ''}` }); if ((ir.tanimli || []).length) { try { SEMM.tanimliKur(H, ir.tanimli); } catch (e) { B.push({ duzey: 'hata', metin: 'Tanımlı parametre: ' + e.message }); } } } catch (e) { B.push({ duzey: 'hata', metin: e.message }); } }
    return B;
  }
  function dongu(ir) { const k = new Map(); for (const b of ir.baglar) if (b.tur === 'yol') { if (!k.has(b.k)) k.set(b.k, []); k.get(b.k).push(b.h); } const dur = new Map(); const ziyaret = (u) => { dur.set(u, 1); for (const v of k.get(u) || []) { if (dur.get(v) === 1) return true; if (!dur.get(v) && ziyaret(v)) return true; } dur.set(u, 2); return false; }; return ir.dugumler.some((d) => !dur.get(d.id) && ziyaret(d.id)); }

  /* ---------- lavaan sözdizimi ---------- */
  const sayiYaz = (v) => (Number.isInteger(v) ? String(v) : String(+v.toFixed(6)));
  const terim = (b, ad) => (b.sabit !== null && b.sabit !== undefined ? sayiYaz(b.sabit) + '*' : b.etiket ? b.etiket + '*' : '') + ad;
  function sozdizimi(ir) {
    const L = [], ad = (id) => { const d = dug(ir, id); return d.tur === 'gozlenen' && d.veri ? d.veri : d.ad; }, sahip = (id) => { const d = dug(ir, id); return d.tur === 'hata' ? d.sahip : id; };
    const olcum = [], yapi = [];
    for (const g of ir.dugumler.filter((d) => d.tur === 'gizil')) { const gs = giden(ir, g.id).filter((b) => dug(ir, b.h).tur === 'gozlenen'); if (!gs.length) continue; const ilk = gs[0], varsay = ilk.sabit === 1 && !ilk.etiket && ir.varyans[g.id] === undefined; /* lavaan ilk yükü zaten 1'e sabitler */ olcum.push(`${g.ad} =~ ${gs.map((b, i) => (varsay && i === 0 ? ad(b.h) : i === 0 && ilk.sabit === null && !ilk.etiket ? 'NA*' + ad(b.h) : terim(b, ad(b.h)))).join(' + ')}`); }
    const hed = new Map(); for (const b of ir.baglar.filter((x) => x.tur === 'yol' && !(dug(ir, x.k).tur === 'gizil' && dug(ir, x.h).tur === 'gozlenen'))) { if (!hed.has(b.h)) hed.set(b.h, []); hed.get(b.h).push(b); }
    for (const [h, bs] of hed) yapi.push(`${ad(h)} ~ ${bs.map((b) => terim(b, ad(b.k))).join(' + ')}`);
    const kov = ir.baglar.filter((x) => x.tur === 'kov').map((b) => `${ad(sahip(b.k))} ~~ ${terim(b, ad(sahip(b.h)))}`);
    const vr = Object.entries(ir.varyans || {}).filter(([id]) => dug(ir, id)).map(([id, v]) => `${ad(sahip(id))} ~~ ${sayiYaz(+v)}*${ad(sahip(id))}`);
    const tn = (ir.tanimli || []).filter((d) => d && d.ad && d.ifade).map((d) => `${d.ad} := ${d.ifade}`);
    const oy = Object.entries(ir.ortAyar || {}).filter(([id]) => dug(ir, id)).map(([id, v]) => `${ad(id)} ~ ${v === null || v === undefined ? '' : sayiYaz(+v) + '*'}1`);
    if (olcum.length) L.push('# ölçme modeli', ...olcum); if (yapi.length) L.push((L.length ? '\n' : '') + '# yapısal ilişkiler', ...yapi); if (kov.length) L.push((L.length ? '\n' : '') + '# kovaryanslar', ...kov); if (vr.length) L.push((L.length ? '\n' : '') + '# sabit varyanslar', ...vr); if (oy.length) L.push((L.length ? '\n' : '') + '# ortalamalar ve kesişimler (~ 1)', ...oy); if (tn.length) L.push((L.length ? '\n' : '') + '# tanımlı parametreler', ...tn);
    return L.join('\n');
  }
  /* lavaan sözdizimini IR'ye çevirir. dissalKov: lavaan varsayılanı gibi dışsal gizilleri (ve yol modelinde dışsal gözlenenleri) ilişkilendirir. */
  function sozdizimiOku(metin, veriAdlari, o = {}) {
    const ir = bos(); ir.ayar.otoHata = true; const veri = new Set(veriAdlari || []), satirlar = [];
    for (let s of String(metin).replace(/\r/g, '').split(/\n|;/)) { s = s.replace(/#.*$/, '').trim(); if (s) satirlar.push(s); }
    const gizilAd = new Set(); for (const s of satirlar) { const m = s.match(/^([\p{L}_.][\p{L}\p{N}_.]*)\s*=~/u); if (m) gizilAd.add(m[1]); }
    const terimler = (sag) => sag.split('+').map((t) => t.trim()).filter(Boolean).map((t) => { const m = t.match(/^(?:([^*]+)\*)?\s*([\p{L}_.][\p{L}\p{N}_.]*)$/u); if (!m) throw new Error(`Anlaşılamayan terim: "${t}"`); let sabit = null, etiket = '', on = m[1] ? m[1].trim() : ''; if (on) { if (/^NA$/i.test(on)) sabit = undefined; else if (/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(on)) sabit = +on; else if (/^[\p{L}_.][\p{L}\p{N}_.]*$/u.test(on)) etiket = on; else throw new Error(`Desteklenmeyen değiştirici: "${on}*" (Faz 1: sayı, etiket ya da NA)`); } return { ad: m[2], sabit, etiket }; });
    const al = (ad) => { let d = adla(ir, ad); if (d) return d; const tur = gizilAd.has(ad) ? 'gizil' : 'gozlenen'; if (tur === 'gozlenen' && veri.size && !veri.has(ad)) throw new Error(`"${ad}" veri setinde yok ve bir gizil değişken olarak da tanımlanmamış.`); d = dugumEkle(ir, tur, 0, 0, ad, tur === 'gozlenen' ? ad : undefined); return d; };
    const olcum = []; let satirNo = 0;
    for (const s of satirlar) { satirNo++; let m;
      try {
        if ((m = s.match(/^([\p{L}_.][\p{L}\p{N}_.]*)\s*=~\s*(.+)$/u))) { const g = al(m[1]); const ts = terimler(m[2]), ilkSatir = !ir.baglar.some((b) => b.tur === 'yol' && b.k === g.id); /* lavaan: yalnız gizilin İLK göstergesi 1'e sabitlenir; aynı gizil için sonraki =~ satırları serbest yük ekler */ ts.forEach((t, i) => { const d = al(t.ad); const sabit = t.sabit === undefined ? null : t.sabit !== null ? t.sabit : i === 0 && ilkSatir && !t.etiket && !ts.some((x) => x.sabit === undefined) ? 1 : null; ir.baglar.push({ id: yeniId('b'), tur: 'yol', k: g.id, h: d.id, sabit, etiket: t.etiket }); }); olcum.push(g.id); if (ts[0].sabit === undefined) o.naVar = true; }
        else if ((m = s.match(/^([\p{L}_.][\p{L}\p{N}_.]*)\s*~~\s*(.+)$/u))) { const a = al(m[1]); for (const t of terimler(m[2])) { const b = al(t.ad); if (a.id === b.id) { if (t.sabit !== null && t.sabit !== undefined) ir.varyans[a.id] = t.sabit; } else ir.baglar.push({ id: yeniId('b'), tur: 'kov', k: a.id, h: b.id, sabit: t.sabit ?? null, etiket: t.etiket }); } }
        else if ((m = s.match(/^([\p{L}_.][\p{L}\p{N}_.]*)\s*~\s*(.+)$/u))) { const h = al(m[1]); const parca = m[2].split('+').map((x) => x.trim()), bir = parca.filter((x) => /^(?:[^*]+\*)?\s*1$/.test(x)); for (const x of bir) { const on = x.includes('*') ? x.split('*')[0].trim() : ''; if (on && !/^NA$/i.test(on) && !isFinite(+on)) throw new Error(`Kesişim/ortalama için yalnız sayı ya da NA yazılabilir: "${x}"`); ir.ortAyar[h.id] = on && !/^NA$/i.test(on) ? +on : null; ir.ayar.ortalama = true; } m[2] = parca.filter((x) => !bir.includes(x)).join(' + '); if (!m[2]) continue; for (const t of terimler(m[2])) { const k = al(t.ad); ir.baglar.push({ id: yeniId('b'), tur: 'yol', k: k.id, h: h.id, sabit: t.sabit ?? null, etiket: t.etiket }); } }
        else if ((m = s.match(/^([\p{L}_.][\p{L}\p{N}_.]*)\s*:=\s*(.+)$/u))) { if (ir.tanimli.some((d) => d.ad === m[1])) throw new Error(`"${m[1]}" iki kez tanımlanmış.`); if (typeof SEMM !== 'undefined') SEMM.ifadeCoz(m[2]); ir.tanimli.push({ ad: m[1], ifade: m[2].trim() }); }
        else if (/==|<|>|\|/.test(s)) throw new Error(`Bu işleç desteklenmiyor: "${s}". Eşitlik kısıtı için iki parametreye aynı etiketi verin (ör. a*x1 ve a*x2); eşitsizlik kısıtları yok.`);
        else throw new Error(`Anlaşılamayan satır: "${s}"`);
      } catch (e) { throw new Error(`${satirNo}. satır: ${e.message}`); } }
    /* varyansı sabitlenen gizilde ilk yükü serbest bırak (std.lv yazımı) */
    for (const [id] of Object.entries(ir.varyans)) { const g = dug(ir, id); if (g && g.tur === 'gizil') { const b = giden(ir, id)[0]; if (b && b.sabit === 1 && !o.naVar) b.sabit = null; } }
    hatalariEsle(ir);
    if (o.dissalKov !== false) { const dg = ir.dugumler.filter((d) => d.tur === 'gizil' && !icsel(ir, d.id)); for (let i = 0; i < dg.length; i++) for (let j = i + 1; j < dg.length; j++) bagEkle(ir, 'kov', dg[i].id, dg[j].id); const dx = ir.dugumler.filter((d) => d.tur === 'gozlenen' && !icsel(ir, d.id) && giden(ir, d.id).length); for (let i = 0; i < dx.length; i++) for (let j = i + 1; j < dx.length; j++) bagEkle(ir, 'kov', dx[i].id, dx[j].id); }
    yerlesim(ir); return ir;
  }

  /* ---------- otomatik yerleşim ----------
     Yapısal değişkenler (gizil + gösterge olmayan gözlenen) en uzun yol katmanlarına; göstergeler gizilin dış yanına; hatalar en dışa. */
  function yerlesim(ir) {
    const gost = new Set(); for (const g of ir.dugumler.filter((d) => d.tur === 'gizil')) for (const d of gostergeler(ir, g.id)) if (!gelen(ir, d.id).some((b) => dug(ir, b.k).tur === 'gozlenen')) gost.add(d.id);
    const yapi = ir.dugumler.filter((d) => d.tur !== 'hata' && !gost.has(d.id)), kat = new Map(yapi.map((d) => [d.id, 0]));
    for (let t = 0; t < yapi.length; t++) for (const b of ir.baglar) if (b.tur === 'yol' && kat.has(b.k) && kat.has(b.h) && kat.get(b.h) < kat.get(b.k) + 1) kat.set(b.h, kat.get(b.k) + 1);
    const K = Math.max(0, ...kat.values()), sut = Array.from({ length: K + 1 }, () => []); for (const d of yapi) sut[kat.get(d.id)].push(d);
    const tekKat = K === 0, aralikX = 330;
    sut.forEach((ds, k) => { const yuk = (d) => Math.max(1, gostergeler(ir, d.id).length); let y = 0; const top = ds.reduce((s, d) => s + (d.tur === 'gizil' ? Math.max(150, yuk(d) * 60 + 40) : 110), 0); y = -top / 2;
      ds.forEach((d) => { const h = d.tur === 'gizil' ? Math.max(150, yuk(d) * 60 + 40) : 110; d.x = 420 + k * aralikX; d.y = y + h / 2 + 320; y += h; d.gYon = tekKat ? 'sol' : k === 0 ? 'sol' : k === K ? 'sag' : 'ust'; }); });
    /* orta katmandaki gizillerin göstergelerini üst-alt dönüşümlü koy */
    let sira = 0; for (const d of yapi) if (d.tur === 'gizil' && d.gYon === 'ust') { d.gYon = sira++ % 2 ? 'alt' : 'ust'; }
    for (const d of yapi) if (d.tur === 'gizil') yaySira(ir, d.id);
    for (const d of yapi) { const e = hataOf(ir, d.id); if (e) { e.x = d.x; e.y = d.y - (d.tur === 'gizil' ? 78 : 62); if (d.tur === 'gizil' && d.gYon === 'ust') e.y = d.y + 78; } }
    /* tuvali pozitif alana taşı */
    const xs = ir.dugumler.map((d) => d.x), ys = ir.dugumler.map((d) => d.y); if (xs.length) { const dx = 80 - Math.min(...xs), dy = 70 - Math.min(...ys); for (const d of ir.dugumler) { d.x += dx; d.y += dy; } }
  }

  return { bos, yeniId, yeniAd, dug, adla, gelen, giden, hataOf, icsel, gostergeler, dugumEkle, bagEkle, gostergeEkle, yaySira, sil, hatalariEsle, derle, denetle, sozdizimi, sozdizimiOku, yerlesim };
})();
if (typeof module !== 'undefined') module.exports = SM;
