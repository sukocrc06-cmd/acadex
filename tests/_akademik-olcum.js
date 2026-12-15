'use strict';
/* v1.0 KLASİK SÖZLEŞME · ölçüm aracı (15.12.2026). ESKİ gorunur.py tarzı "deste genelinde %80 sözcük üyeliği" ölçüsünün YERİNE geçer.
   Birim: istenen bileşen (kimlik = sıra) × yer (ham model yanıtı · görünür asetat · konuşmacı notu). Kanıt türü: yerel saf işlev (sunucu B96.gerekEksik + istemci gerekDegerle).
   Çıktı sınıfları (bileşen başına; yanlış/eksik olanı AYRI söyler):
     GORUNUR              ham yanıtta ve görünür asetatta bileşen var (tam kapsam ölçüsü DEĞİL: yalnız var)
     MODEL_MISSING        ham yanıtta hiç yok (ne görünür ne notta) → model üretmedi
     MODEL_NOTE_ONLY      ham yanıtta yalnız konuşmacı notunda → model görünür üretmedi
     NORMALIZATION_LOSS   ham yanıtta görünür vardı, aynı asetat başlığı destede var ama içerik yok → uygulama kaybetti
     LAYOUT_DEMOTION      ham yanıtta görünür vardı, destede yalnız notta → yerleşim notta taşıdı
     LAYOUT_DROP          ham yanıtta görünür vardı, onu taşıyan asetat destede yok → asetat düştü
     SEMANTIC_EQUIVALENT  başlığı/adı farklı ama kullanıcı ifadesinin ≥2 içerik kökü destede görünür satırda
     SAFE_REMOVAL         ham yanıtta vardı, destede yok, nedeni kayıtlı güvenli çıkarma (elenen listesi verilirse)
     HONEST_GAP           destede "kaynaklar bu konuda bilgi vermiyor" satırı (kaynak kredisi DEĞİL)
     UNKNOWN              yukarıdakilerden hiçbiri kanıtlanamadı
   Akademik doğruluk / yanlış kaynak sahipliği / kaynak destekli doğruluk BU ARAÇLA ÖLÇÜLMEZ (insan ya da bağımsız yargı gerekir): UNKNOWN olarak raporlanır. */
const { readSource } = require('./_ts-extract.js');
const ts = require('typescript');
const derle = (s) => ts.transpileModule(s, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const arr = (x) => (Array.isArray(x) ? x : []);
const yukle = (srvKaynak, inkKaynak) => {
  const SRV = srvKaynak || readSource('supabase/functions/sunum-research/index.ts'), INK = inkKaynak || readSource('js/acadex-ink.js');
  const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a);
  const B96 = new Function(derle(SRV.slice(a, b)) + '; return B96;')();
  const i0 = INK.indexOf('  var gerekGovde = function (k) {'), i1 = INK.indexOf('  var syDusenMetin = function', i0);
  const IST = new Function('var arr = function (x) { return Array.isArray(x) ? x : []; };' + INK.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle, bosBildirim: typeof bosBildirim === "function" ? bosBildirim : null };')();
  return { B96, IST };
};
/* ham model yanıtı (Gemini candidates) → {title, bullets, notes}[] */
const hamAsetatlar = (r) => { const t = (((r.candidates || [])[0] || {}).content || {}).parts; const m = arr(t).map((p) => p.text || '').join(''); let j = null; try { j = JSON.parse(m); } catch { const i = m.indexOf('{'), k = m.lastIndexOf('}'); try { j = JSON.parse(m.slice(i, k + 1)); } catch { j = null; } }
  return j && Array.isArray(j.slides) ? j.slides.map((s) => ({ title: String(s.title || ''), bullets: arr(s.bullets).map(String).concat(arr(s.stats).map((x) => (x && (x.value + ' ' + x.label)) || ''), s.table ? arr(s.table.rows).map((r2) => arr(r2).join(' ')).concat(arr(s.table.headers || s.table.header).join(' ')) : [], s.chart ? [String(s.chart.title || ''), arr(s.chart.labels).join(' ')] : [], s.diagram ? arr(s.diagram.nodes).map(String) : []).filter(Boolean), notes: String(s.notes || ''), cov: arr(s.cov) })) : null; };
/* ürün destesi (istemci kaydı) → aynı biçim; görünür = muted olmayan öğeler, not ayrı */
const deckAsetatlar = (d) => arr(d.slides).map((s) => { const els = arr(s.els).filter((e) => e && !e.muted); const h = els.find((e) => e.type === 'h'); const b = []; els.forEach((e) => { if (e.type === 'h') return; if (typeof e.text === 'string') e.text.split('\n').forEach((l) => l.trim() && b.push(l.trim())); if (e.type === 'table' && e.data) arr(e.data.rows || e.rows).forEach((r) => b.push(arr(r).join(' '))); }); return { title: h ? String(h.text || '') : '', bullets: b, notes: String(s.notes || ''), els: s.els, cov: arr(s.cov) }; });
const siniflandir = (L, o) => { o = o || {}; if (!o.ham) return null;  /* ham yanıt JSON olarak okunamadı: sınıflandırılamaz (UNKNOWN değil, ölçüm yok) */
  const { B96, IST } = L; const g = B96.gereksinim(o.konu || 'x', o.talimat, o.dil || 'en', o.n || 14, () => 10); const srcs = (o.kaynaklar && o.kaynaklar.length) ? o.kaynaklar : [{ id: 1, title: 'S', text: '' }];
  const eks = (sl) => new Set(B96.gerekEksik(g, sl, undefined, srcs)); const notaBullet = (sl) => sl.map((s) => ({ title: s.title, bullets: s.bullets.concat(s.notes ? [s.notes] : []), src: [1] }));
  const rawE = eks(o.ham.map((s) => Object.assign({ src: [1] }, s))), rawN = eks(notaBullet(o.ham)), dkE = eks(o.deste.map((s) => Object.assign({ src: [1] }, s))), dkN = eks(notaBullet(o.deste));
  const dusen = g.bilesen.map((b) => ({ id: null, t: b.ad, neden: 'bos', gerek: 1, cok: 1, boyut: arr(g.boyutBilesen && g.boyutBilesen[b.ad]) , ifade: b.aciklama || '', rid: 'g:' + b.ad.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) }));
  const deg = IST.gerekDegerle({ yol: { dusen }, slides: o.deste.map((s) => ({ els: arr(s.els), notes: s.notes, cov: s.cov })) });
  return g.bilesen.map((b) => { const ad = b.ad; let durum;
    const dkVar = !dkE.has(ad), rawVar = !rawE.has(ad), rawNota = !rawN.has(ad), dkNota = !dkN.has(ad);
    const gap = o.deste.some((s) => s.bullets.some((l) => IST.bosBildirim && IST.bosBildirim(l)) && gerekAnar(g, ad, s));
    if (!rawVar) durum = rawNota ? 'MODEL_NOTE_ONLY' : 'MODEL_MISSING';
    else if (dkVar && !gap) durum = 'GORUNUR';
    else if (gap && deg.kaynakYok.indexOf(ad) >= 0) durum = 'HONEST_GAP';
    else if (dkNota) durum = 'LAYOUT_DEMOTION';
    else if (arr(deg.farkli).some((f) => f.ad === ad)) durum = 'SEMANTIC_EQUIVALENT';
    else if (arr(o.guvenliCikan).indexOf(ad) >= 0) durum = 'SAFE_REMOVAL';
    else { /* asetat başlığı yeniden yazılmış olabilir: ham asetatı İÇERİĞİYLE destede ara (sözcük örtüşmesi ≥ 0,5 = asetat duruyor) */
      const soz = (t) => (String(t).toLowerCase().match(/[a-z0-9çğıöşü]{4,}/g) || []), tasiyan = o.ham.filter((s) => !new Set(B96.gerekEksik(g, [{ src: [1], title: s.title, bullets: s.bullets }], undefined, srcs)).has(ad));
      const ort = (s) => { const A = soz(s.bullets.join(' ')), V = o.deste.map((d) => new Set(soz(d.bullets.join(' ') + ' ' + d.title))); return A.length ? Math.max.apply(null, V.map((v) => A.filter((w) => v.has(w)).length / A.length)) : 0; };
      durum = !tasiyan.length ? 'UNKNOWN' : (tasiyan.some((s) => ort(s) >= 0.5) ? 'NORMALIZATION_LOSS' : 'LAYOUT_DROP'); }
    return { bilesen: ad, durum, rawGorunur: rawVar, rawNotta: rawNota, destedeGorunur: dkVar, destedeNotta: dkNota, boyutEksik: arr((deg.boyut.find((x) => x.ad === ad) || {}).eksik) }; }); };
const gerekAnar = (g, ad, s) => { const b = g.bilesen.find((x) => x.ad === ad); if (!b) return false; const kok = arr(b.kok); const t = (s.title + ' ' + s.bullets.join(' ')).toLowerCase(); return kok.some((k) => t.includes(String(k).slice(0, 5))); };
const ozet = (S) => { const o = {}; S.forEach((x) => { o[x.durum] = (o[x.durum] || 0) + 1; }); return o; };
module.exports = { yukle, hamAsetatlar, deckAsetatlar, siniflandir, ozet };
