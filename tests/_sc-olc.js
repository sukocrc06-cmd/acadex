'use strict';
/* SECTION COVERAGE · ÖLÇÜM YARDIMCISI (çevrimdışı, sağlayıcı/ağ yok).
   Vaka biçimi (ürün koduna bağlı değil; kabul kümesini yazan bağımsız değerlendirici yalnız bu sözleşmeyi bilir):
   { id, kategori, aile, dil: 'tr'|'en', istek: { konu, talimat, slayt: 10 },
     deste: [{ baslik, maddeler: [], tablo?: { basliklar: [], satirlar: [[]] }, grafik?: { tur, olcut, etiketler: [], degerler: [] },
               sema?: { dugumler: [], kenarlar: [[0,1,'etiket']] }, zaman?: [['1760','olay']], notlar?: '' }],
     beklenen: [{ gereksinim, span, tur: 'zorunlu_bolum'|'bicim_yonergesi'|'yasak'|'istege_bagli'|'miktar'|'dolayli_baslik',
                  karar: 'SATISFIED'|'MISSING'|'PARTIAL'|'NOT_REQUIRED'|'UNCERTAIN', siddet: 'P0'|'P1'|'yok', gerekce }] }
   `span`: gereksinimin istek metninde (konu + talimat) AYNEN geçen ifadesi; ürünün çıkardığı bileşen adı bu ifadenin sözcüklerinden oluşur (eşleme birebir sözcük üyeliğiyle, kök/önek tahmini YOK).
   Hat: istek → SUNUCU ayrıştırma (B96.gereksinim) → SUNUCU kapsam (B96.gerekEksik) → düşen kayıtlar (dusen) → İSTEMCİ (gerçek Chromium: bvKur + qaListe) → bulgu → karar. */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const arr = (x) => (Array.isArray(x) ? x : []);
const KOK = path.join(__dirname, '..');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;

/* sunucu B96: verilen ağaçtan (depo ya da izole kopya) */
const sunucu = (kok) => { const S = oku(path.join(kok || KOK, 'supabase/functions/sunum-research/index.ts')); const a = S.indexOf('const B96: any = (() => {'), b = S.indexOf('/* #96 son */', a); if (a < 0 || b < a) throw new Error('B96 bloğu bulunamadı');
  return new Function(derle(S.slice(a, b)) + '; return B96;')(); };

const buyuk = (x, dil) => x.charAt(0).toLocaleUpperCase(dil === 'tr' ? 'tr' : 'en') + x.slice(1);
const GEO = { h: [70, 36, 820, 72], ul: [90, 130, 780, 150], t: [90, 130, 780, 150], table: [90, 290, 780, 220], chart: [90, 290, 780, 220], mmd: [90, 290, 780, 220] };
const geo = (t, o) => { const g = GEO[t] || GEO.t; return Object.assign({ x: g[0], y: g[1], w: g[2], h: g[3] }, o || {}); };

/* vaka slaytı → sunucu biçimi */
const sunucuSlayt = (s) => ({ title: s.baslik, kind: s.zaman ? 'time' : s.tablo ? 'table' : s.grafik ? 'chart' : s.sema ? 'diagram' : 'list',
  bullets: s.zaman ? s.zaman.map((z) => z[0] + ' – ' + z[1]) : arr(s.maddeler).slice(), stats: [], notes: s.notlar || '', warn: [], heads: [],
  ...(s.tablo ? { table: { headers: s.tablo.basliklar.slice(), rows: s.tablo.satirlar.map((r) => r.slice()) } } : {}),
  ...(s.grafik ? { chart: { title: s.grafik.olcut || s.baslik, labels: s.grafik.etiketler.slice(), values: s.grafik.degerler.slice(), unit: s.grafik.birim || '' } } : {}),
  ...(s.sema ? { diagram: { nodes: s.sema.dugumler.slice(), edges: arr(s.sema.kenarlar).map((e) => e.slice()), yon: 'LR' } } : {}) });

/* vaka slaytı → istemci biçimi */
const istemciSlayt = (s, i) => { const els = [{ type: 'h', text: s.baslik, ...geo('h') }];
  if (arr(s.maddeler).length) els.push({ type: 'ul', text: s.maddeler.join('\n'), ...geo('ul') });
  if (s.tablo) els.push({ type: 'table', table: { headers: s.tablo.basliklar.slice(), rows: s.tablo.satirlar.map((r) => r.slice()) }, ...geo('table') });
  if (s.grafik) els.push({ type: 'chart', chart: { type: s.grafik.tur || 'bar', labels: s.grafik.etiketler.slice(), data: s.grafik.degerler.slice(), olcut: s.grafik.olcut || '', unit: s.grafik.birim || '' }, ...geo('chart') });
  if (s.sema) els.push({ type: 'mmd', dg: { nodes: s.sema.dugumler.slice(), edges: arr(s.sema.kenarlar).map((e) => e.slice()) }, ...geo('mmd') });
  if (s.zaman) s.zaman.forEach((z, k) => { els.push({ type: 't', text: String(z[0]), x: 90, y: 140 + 46 * k, w: 110, h: 34 }); els.push({ type: 't', text: String(z[1]), x: 215, y: 140 + 46 * k, w: 640, h: 34 }); });
  return { id: 'sl' + (i + 1), lay: s.zaman ? 'time' : 'list', els, notes: s.notlar || '' }; };

/* sunucu işlemi: istek → bileşenler → kapsam → düşen kayıtlar (sunucunun istemciye gönderdiği biçim) */
const sunucuHatti = (B96, c, ek) => { const q = c.istek, n = q.slayt || 10, dil = c.dil === 'tr' ? 'tr' : 'en';
  const G = B96.gereksinim(q.konu, q.talimat, dil, n, () => Math.max(1, n - 2)); const slides = c.deste.map(sunucuSlayt); const onay = (ek && ek.onay) || (() => 'ok');
  const eks = B96.gerekEksik(G, slides, onay, []); const basli = arr(eks.baslikli), bmap = eks.boyut instanceof Map ? eks.boyut : new Map(), dilFark = (b) => !b.alias && B96.istekDil(G) !== dil;
  const T = [q.konu, q.talimat].join('. '), cum = B96.istekCumle(T), ifade = (ad) => { const k = (B96.kokler(ad) || [])[0]; return (cum.find((x) => String(x).toLowerCase().includes(String(ad).toLowerCase())) || cum.find((x) => k && B96.kokler(x).some((w) => w.startsWith(k))) || T).slice(0, 300); };      /* sunucu 3676 ile aynı: ifade = adı İÇEREN istek cümlesi (önce adın kendisi, yoksa ilk kök) */
  const rids = B96.ridler(arr(G.bilesen).map((b) => b.ad)), dusen = [];
  eks.forEach((ad) => { const bi = arr(G.bilesen).findIndex((b) => b.ad === ad), b = arr(G.bilesen)[bi] || {};
    dusen.push({ id: null, rid: rids[bi] || '', t: buyuk(ad, dil), baslik: buyuk(ad, dil), amac: null, neden: basli.includes(ad) ? 'desteksiz' : (dilFark(b) ? 'dil' : 'bos'), gerek: 1, ifade: ifade(ad),
      ...(b.alias ? { alias: String(b.alias).slice(0, 48) } : {}), ...(b.gorev ? { gorev: String(b.gorev).slice(0, 24) } : {}), ...(bmap.has(ad) ? { boyut: bmap.get(ad) } : {}),
      ...(arr(eks.belirsiz).includes(ad) ? { belirsiz: 1 } : {}), ...(eks.cok && eks.cok.has && eks.cok.has(ad) ? { cok: 1 } : {}), ...(arr(eks.es).length ? { es: eks.es } : {}) }); });
  return { G, eks: Array.from(eks), baslikli: basli, belirsiz: arr(eks.belirsiz), bilesen: arr(G.bilesen).map((b) => b.ad), yasak: arr(G.yasak), dusen }; };

/* tam deste (istemci biçimi) */
const deste = (c, sh) => ({ lang: c.dil, title: c.istek.konu, not: c.istek.talimat, cur: 0,
  slides: [{ id: 'sl0', lay: 'cover', els: [{ type: 'h', text: c.istek.konu, x: 70, y: 150, w: 820, h: 120 }], notes: '' }].concat(c.deste.map(istemciSlayt)),
  yol: { k: 'research', yedek: 0, kaynak: 0, istek: n10(c), tam: 1, dusen: sh.dusen, kapi: { denetim: 'tamam', iddia: 0, denetlenen: 0, cikan: 0, notCikan: 0, bos: 0, gereksinim: sh.bilesen.map((ad) => ({ ad, durum: sh.eks.includes(ad) ? 'eksik' : 'karsilandi' })) } },
  kaynaklar: [], butunluk: null });
const n10 = (c) => (c.istek && c.istek.slayt) || 10;

/* ---- ölçüm: bulgu → gereksinim kararı ---- */
const fold = (t) => String(t || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const toks = (t) => fold(t).match(/[a-z0-9]{3,}/g) || [];
/* V1.1 değerlendirici düzeltmesi: Türkçe çekim ekleri ("tablo" ↔ "tablosu", "karşılaştır" ↔ "karşılaştırma") yüzünden bulgu, gereksinime eşleşmiyor ve gerçek bulgu "yetim" okunuyordu.
   İki sözcük, kısa olanın ≥4 harfli kökü diğerinin başında geçiyorsa aynı sözcüktür (yalnız ölçüm; ürün kodu değil). */
const kokEs = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));
const eslesir = (ad, span) => { const S = toks(span); const A = toks(ad); return A.length > 0 && A.some((w) => S.some((x) => kokEs(w, x))); };
/* bulgu listesi + beklenen gereksinim → ürün kararı */
const KOD = { SECTION_DROPPED: ['MISSING', 'P0'], REQUIRED_DIMENSION_MISSING: ['PARTIAL', 'P1'], REQUIREMENT_IDENTITY_UNVERIFIED: ['UNCERTAIN', 'P1'], REQUEST_LANGUAGE_UNVERIFIED: ['UNCERTAIN', 'P1'], SOURCE_GAP_DECLARED: ['SATISFIED', 'yok'], EVIDENCE_CHECK_INCOMPLETE: ['UNCERTAIN', 'P1'], REQUESTED_VISUAL_MISSING: ['MISSING', 'P1'], SECTION_CONTENT_MISSING: ['PARTIAL', 'P1'] };
const SIRA = { MISSING: 4, PARTIAL: 3, UNCERTAIN: 2, SATISFIED: 1, NOT_REQUIRED: 0 };
const kararla = (bulgu, c) => { const sonuc = c.beklenen.map((r) => ({ r, bulgular: [] })), yetim = [];
  arr(bulgu).filter((b) => KOD[b.code]).forEach((b) => { const adlar = arr(b.eksikAd).length ? arr(b.eksikAd) : [String(b.why || '')]; let eslesti = false;
    adlar.forEach((ad) => sonuc.forEach((x) => { if (eslesir(ad, x.r.span || x.r.gereksinim)) { x.bulgular.push(b); eslesti = true; } })); if (!eslesti && (KOD[b.code][1] === 'P0')) yetim.push(b); });
  sonuc.forEach((x) => { let k = 'SATISFIED', s = 'yok'; x.bulgular.forEach((b) => { const [kk, ss] = KOD[b.code]; if (SIRA[kk] > SIRA[k]) { k = kk; s = ss; } else if (kk === k && ss === 'P0') s = 'P0'; }); x.karar = k; x.siddet = s; });
  return { sonuc, yetim }; };
module.exports = { sunucu, sunucuSlayt, istemciSlayt, sunucuHatti, deste, kararla, eslesir, fold, toks, arr, KOK };
