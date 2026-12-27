/* ==========================================================================
   ACADEX ANALİZ · çıktı dili motoru (analiz/ortak/cikti-dili.js → CIKTIDILI), 27.12.2026
   Stat (stat-dil.js) ve PLS (pls-dil.js) ortak: Türkçe üretilen çıktıyı sözlükle İngilizceye çevirir. Menüler Türkçe kalır.
   Analizler HER ZAMAN Türkçe metinle koşar; çevirme en sonda yapılır. Sabit metin SOZ'dan gelir. Değişken içeren cümleler
   DL`...` etiketiyle yazılır: Türkçe karşılığı birebir aynı döner, İngilizcesi o anki değerlerle REG'e yazılır.
   Kullanıcının değişken adları ve değer etiketleri çevrilmez. Türkçe çıktıda DL yalnız birleştirme yapar.
   ========================================================================== */
const CIKTIDILI = (KEY, SOZ) => {
  'use strict';
  let dil = 'tr'; try { if (localStorage.getItem(KEY) === 'en') dil = 'en'; } catch (e) { /* depolama kapalı */ }
  const HARF = /[\p{L}\p{N}]/u, sahip = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const kalip = new WeakMap(); let REG = new Map(), IDX = null, RIDX = new Map(), KUL = new Set(), KIDX = new Map();
  const ekle = (M, s) => { const c = s[0], L = M.get(c); if (L) L.push(s); else M.set(c, [s]); };
  const sirala = (M) => { for (const L of M.values()) L.sort((a, b) => b.length - a.length); };
  const dizin = () => { if (IDX) return IDX; IDX = new Map(); for (const k of Object.keys(SOZ)) if (k.trim().length > 1 && !/\{\d+\}/.test(k)) ekle(IDX, k); sirala(IDX); return IDX; };
  /* kullanıcının verdiği adlar: değişken adı, etiketi, değer etiketleri */
  function adlar(ds) { KUL = new Set(); KIDX = new Map(); if (!ds) return; const al = (s) => { s = String(s ?? '').trim(); if (s.length > 1 && /\p{L}/u.test(s)) KUL.add(s); }; if (Array.isArray(ds)) ds.forEach(al); else (ds.vars || []).forEach((v) => [v.name, v.label, ...Object.values(v.valueLabels || {})].forEach(al)); for (const s of KUL) ekle(KIDX, s); sirala(KIDX); }
  const sinir = (s, i, f) => !(HARF.test(f[0]) && i > 0 && HARF.test(s[i - 1])) && !(HARF.test(f[f.length - 1]) && i + f.length < s.length && HARF.test(s[i + f.length]));
  const bul = (M, s, i) => { const L = M.get(s[i]); if (L) for (const f of L) if (s.startsWith(f, i) && sinir(s, i, f)) return f; return ''; };
  /* baslik: tablo başlığı/sütun adı gibi yerlerde sözlük kullanıcı adından önce gelir */
  function cevir(x, baslik) {
    if (dil !== 'en' || typeof x !== 'string' || !/\p{L}|%/u.test(x)) return x;
    if (REG.has(x)) return REG.get(x); if (!baslik && KUL.has(x)) return x; if (sahip(SOZ, x)) return SOZ[x];
    const D = dizin(); let o = '', i = 0;
    while (i < x.length) { const r = bul(RIDX, x, i), k = bul(KIDX, x, i), d = bul(D, x, i);
      if (r && r.length >= k.length && r.length >= d.length) { o += REG.get(r); i += r.length; } else if (k && k.length >= d.length) { o += k; i += k.length; } else if (d) { o += SOZ[d]; i += d.length; } else o += x[i++]; }
    return o.replace(/%(\d+(?:[.,]\d+)?)(?![\d;])/g, '$1%');
  }
  /* birleştirilmiş İngilizce metnin son düzeltmesi: cümle başı, artikel, tekil-çoğul, ondalık nokta */
  const SON = [[/(H[₀₁]) lehine ([\w ]+?) kanıt/g, '$2 evidence for $1'], [/(^|[^(\d.,])(\d+),(\d+)(?=%|\)|\.|;|<|\s|$)(?!, )/g, '$1$2.$3'], [/ = ([<>]) /g, ' $1 '], [/\ba (identity|inverse|additive|exchangeable)\b/g, 'an $1'], [/\(GRM\)( model)/g, '(GRM)'], [/\b1 (configuration|stud(?:ie)|row|participant|theme|code|response|observation|dimension|cluster)s\b/g, (m, k) => `1 ${k === 'studie' ? 'study' : k}`], [/\bThere was higher heterogeneity/g, 'There was high heterogeneity'], [/\bThere was lower heterogeneity/g, 'There was low heterogeneity'], [/for the (Independent|Paired|One-way|Correlation|Comparison)/g, (m, k) => 'for the ' + k.toLowerCase()], [/\bar\(1\)/g, 'AR(1)'], [/ hierarchical\. Jumps/g, ' using a linkage method. Jumps'], [/([;.] )block (\d+) was added/g, '$1when block $2 was added'], [/([;.] )(\S+) main effect was /g, '$1the main effect of $2 was '], [/([;.] )(\S+ × \S+) interaction was /g, '$1the $2 interaction was '], [/; For the /g, '; for the '], [/1 row lead /g, '1 row leads '], [/BF₁₀ = (?=[<>])/g, 'BF₁₀ ']];
  const KISA = /(?:^|[\s(])(?:e\.g|i\.e|vs|al|cf|no|approx|Eq|std|Min|Max)\.$/i;
  function cumle(s) { for (const [r, y] of SON) s = s.replace(r, y);
    return s.replace(/(^|<br>|[.!?](?:<\/\w+>)* )((?:<(?!br)\w+>)*)(\p{Ll}[\p{L}\p{N}_-]*)/gu, (m, on, et, k, i) => { const once = s.slice(0, i + on.trimEnd().length).replace(/<[^>]+>/g, ''); return KUL.has(k) || KISA.test(once) || /[\d_\p{Lu}]/u.test(k) || k.length < 2 ? m : on + et + k[0].toUpperCase() + k.slice(1); }); }
  function DL(s, ...v) {
    let tr = s[0]; for (let i = 0; i < v.length; i++) tr += v[i] + s[i + 1];
    if (dil !== 'en' || REG.has(tr)) return tr;
    let en = kalip.get(s); if (en === undefined) { let k = s[0]; for (let i = 0; i < v.length; i++) k += `{${i}}` + s[i + 1]; en = sahip(SOZ, k) ? SOZ[k] : null; kalip.set(s, en); }
    if (en !== null) { const e = en.replace(/\{(\d+)\}/g, (m, j) => { const c = cevir(String(v[+j])); return c; }); REG.set(tr, e); const L = RIDX.get(tr[0]); if (L) { let a = 0; while (a < L.length && L[a].length > tr.length) a++; L.splice(a, 0, tr); } else RIDX.set(tr[0], [tr]); }
    return tr;
  }
  const kisa = (x, b) => { const y = cevir(x, b); return typeof y === 'string' && y !== x ? SON[0][0][Symbol.replace](y, SON[0][1]) : y; };
  const hucre = (c, b) => (c && typeof c === 'object' ? Object.assign({}, c, { v: kisa(c.v, b) }) : kisa(c, b));
  const svg = (s) => { let o = String(s); for (const [k, v] of REG) if (k.includes('<') && o.includes(k)) o = o.split(k).join(v); return o.replace(/>([^<>]+)</g, (m, t) => `>${cevir(t, false)}<`); };
  /* HTML kart gövdesi (PLS): önce etiketli cümleler (içinde <i>, <sub> olanlar bütün hâlde), sonra metin düğümleri */
  const ETIKETLI = Object.keys(SOZ).filter((k) => /[<>]/.test(k) && !/\{\d+\}/.test(k)).sort((a, b) => b.length - a.length);
  function html(s) { let o = String(s ?? ''); if (dil !== 'en') return o; const T = []; const koy = (y) => { T.push(y); return `<!--${T.length - 1}-->`; };
    for (const [k, v] of [...REG].filter(([x]) => /[<>]/.test(x)).sort((a, b) => b[0].length - a[0].length)) if (o.includes(k)) o = o.split(k).join(koy(v));
    for (const k of ETIKETLI) if (o.includes(k)) o = o.split(k).join(koy(SOZ[k]));
    o = o.replace(/(^|>)([^<>]+)(?=<|$)/g, (m, a, t) => a + kisa(cevir(t, false), false)).replace(/(aria-label|title)="([^"]+)"/g, (m, a, t) => `${a}="${cevir(t, false)}"`);
    for (let g = 0; g < 6 && /<!--\d+-->/.test(o); g++) o = o.replace(/<!--(\d+)-->/g, (m, i) => T[+i]); return o; }
  function blok(b) { if (dil !== 'en') return b; const c = Object.assign({}, b);
    if (c.title) { c.trBaslik = c.title; c.title = cevir(c.title, true); } if (c.sub) c.sub = cevir(c.sub); if (typeof c.text === 'string' && b.t !== 'ai') c.text = b.t === 'split' ? cevir(c.text) : cumle(cevir(c.text)); if (c.svg) c.svg = svg(c.svg);
    if (b.head) c.head = b.head.map((r) => r.map((x) => hucre(x, true))); if (b.rows) c.rows = b.rows.map((r) => r.map((x) => hucre(x, false))); if (b.foot) c.foot = b.foot.map((x) => (typeof x === 'string' ? cumle(cevir(x)) : x)); return c; }
  /* runOut'un başında: önceki çıktının cümle kaydı silinir, adlar yenilenir */
  function basla(ds) { if (dil !== 'en') return; REG = new Map(); RIDX = new Map(); adlar(ds); }
  const sec = (d) => { dil = d === 'en' ? 'en' : 'tr'; try { localStorage.setItem(KEY, dil); } catch (e) { /* oturumda geçerli */ } };
  return { cevir, cumle, html, DL, blok, basla, sec, svg, SOZ, get en() { return dil === 'en'; }, get dil() { return dil; }, t: (tr, en) => (dil === 'en' ? en : tr) };
};
if (typeof module !== 'undefined') module.exports = CIKTIDILI;
