/* ==========================================================================
   ACADEX ÇEVİRİ · çekirdek (CEV), 30.12.2026. DOM'suz; tarayıcı + node (tests/ceviri-cekirdek.js)
   blok → cümle → koruma (atıf, formül, sayı kümesi, bağlantı, terim yer tutucuya) → [motor] → geri koyma + Türkçe ek uyumu → denetim
   Yer tutucular denemeyle seçildi: cümle içi ad için "X1", ayraçlı ek bilgi için "[1]" (motor bunları bozmuyor).
   ========================================================================== */
const CEV = (() => {
  'use strict';
  /* ---------- cümle bölme ---------- */
  const KIS = { en: /(?:\b(?:et al|e\.g|i\.e|cf|vs|etc|approx|ca|Fig|Figs|Eq|Eqs|Ref|Refs|Tab|No|Nos|Vol|pp|p|Dr|Prof|Mr|Mrs|Ms|St|Jr|Inc|Ltd|Co|ed|eds|Sect|Ch|al|resp|viz|Art|[A-Z])\.)$/, tr: /(?:\b(?:vb|vd|ör|örn|bkz|Dr|Prof|Doç|Yrd|Av|Sn|vs|yy|s|ss|çev|ed|haz|md|No|Nu|Şek|Tab|Fig|Cad|Sok|Ltd|Şti|A\.Ş|M\.Ö|M\.S|age|agm|[A-ZÇĞİÖŞÜ])\.)$/ };
  function cumleler(t, dil) {
    const o = []; let b = 0; const s = String(t).replace(/\s+/g, ' ').trim(), re = /[.!?…]+(?:["”’')\]]|\u2060[^\u2060]*\u2060)*\s+(?=["“‘'(\[]*[\p{Lu}\d])/gu; let m;
    while ((m = re.exec(s))) { const son = m.index + m[0].trimEnd().length, par = s.slice(b, son), ilk = s[m.index + m[0].length];
      if (KIS[dil === 'tr' ? 'tr' : 'en'].test(par.replace(/\u2060[^\u2060]*\u2060/g, '').replace(/["”’')\]]+$/, ''))) continue;
      if (/\d/.test(ilk) && dil === 'tr' && /\d\.$/.test(par)) continue;
      const ac = (par.match(/\(/g) || []).length - (par.match(/\)/g) || []).length; if (ac > 0 && par.length < 400) continue;
      o.push(par.trim()); b = m.index + m[0].length; }
    if (s.slice(b).trim()) o.push(s.slice(b).trim());
    /* çok uzun cümle motoru zorlar: noktalı virgülden böl */
    return o.flatMap((c) => (c.length > 520 && c.includes('; ') ? c.split(/(?<=;)\s+/) : [c]));
  }

  /* ---------- Türkçe ek uyumu ---------- */
  const RAK = { 0: 'sıfır', 1: 'bir', 2: 'iki', 3: 'üç', 4: 'dört', 5: 'beş', 6: 'altı', 7: 'yedi', 8: 'sekiz', 9: 'dokuz' }, ON = { 1: 'on', 2: 'yirmi', 3: 'otuz', 4: 'kırk', 5: 'elli', 6: 'altmış', 7: 'yetmiş', 8: 'seksen', 9: 'doksan' };
  function okunus(w) { const x = w.replace(/[)\]”"’'.\s]+$/, ''), m = x.match(/(\d+)[a-z]?$/); if (!m) return (x.match(/[\p{L}]+$/u) || [''])[0].toLocaleLowerCase('tr'); const n = m[1]; if (n.slice(-1) !== '0') return RAK[n.slice(-1)]; if (n.length > 1 && n.slice(-2, -1) !== '0') return ON[n.slice(-2, -1)]; return n.length > 2 && n.slice(-3) !== '000' ? 'yüz' : n === '0' ? 'sıfır' : 'bin'; }
  const UNL = 'aeıioöuü';
  function ekle(w, ek, ozel) {
    const o = okunus(w), son = [...o].filter((c) => UNL.includes(c)).pop() || 'e', kalin = 'aıou'.includes(son), yuv = 'oöuü'.includes(son), I = kalin ? (yuv ? 'u' : 'ı') : (yuv ? 'ü' : 'i'), A = kalin ? 'a' : 'e', unlu = UNL.includes(o.slice(-1)), sert = 'fstkçşhp'.includes(o.slice(-1)), D = sert ? 't' : 'd';
    /* "etki büyüklüğü" gibi tamlama: iyelikten sonra n girer; tek sözcükte girmez */
    const iye = !ozel && /\s/.test(w.trim()) && /[ıiuü]$/.test(o), e = ek.toLocaleLowerCase('tr').replace(/[ıiuü]/g, 'I').replace(/[ae]/g, 'A').replace(/^y(?=[IA])/, '').replace(/^nIn$/, 'In').replace(/^s?In(?=I$|A$|dA$|dAn$|In$)/, (x) => (iye ? '' : x)).replace(/^sI$/, 'I');
    let r; const t = { In: (unlu ? 'n' : '') + I + 'n', I: (iye ? 'n' : unlu ? 'y' : '') + I, nI: 'n' + I, A: (iye ? 'n' : unlu ? 'y' : '') + A, nA: 'n' + A, dA: (iye ? 'nd' : D) + A, tA: (iye ? 'nd' : D) + A, dAn: (iye ? 'nd' : D) + A + 'n', tAn: (iye ? 'nd' : D) + A + 'n', lA: (unlu ? 'y' : '') + 'l' + A, IlA: (unlu ? 'y' : '') + 'l' + A, dIr: D + I + 'r', tIr: D + I + 'r', lAr: 'l' + A + 'r', dAkI: (iye ? 'nd' : D) + A + 'ki' };
    r = t[e]; if (r === undefined) { r = e.replace(/I/g, I).replace(/A/g, A); if (/^[ıiuüae]/.test(r) && unlu) r = 'y' + r; }
    if (ozel) return w + '’' + r;
    let g = w; if (/^[ıiuüae]/.test(r) && o.length > 3) { if (/k$/.test(g) && [...o].filter((c) => UNL.includes(c)).length > 1 && !/nk$/.test(g)) g = g.slice(0, -1) + 'ğ'; else if (/nk$/.test(g)) g = g.slice(0, -1) + 'g'; else if (/ç$/.test(g)) g = g.slice(0, -1) + 'c'; else if (/p$/.test(g) && [...o].filter((c) => UNL.includes(c)).length > 1) g = g.slice(0, -1) + 'b'; }
    return g + r;
  }
  /* tamlamayı çoğul yap: risk faktörü → risk faktörleri, bağımlı değişken → bağımlı değişkenler */
  function cogul(w) { const o = okunus(w), k = 'aıou'.includes([...o].filter((c) => UNL.includes(c)).pop() || 'e'), l = k ? 'lar' : 'ler', son = w.split(' '); if (son.length > 1 && /[ıiuü]$/.test(w) && !SIFAT.test(w)) { let g = w.replace(/s?[ıiuü]$/, ''); if (/ğ$/.test(g) && !/(?:^|\s)(?:ağ|bağ|dağ|yağ|sağ)$/.test(g)) g = g.slice(0, -1) + 'k'; if (/b$/.test(g)) g = g.slice(0, -1) + 'p'; return g + l + (k ? 'ı' : 'i'); } return w + l; }
  const SIFAT = /(?:ruh sağlığı|yan etki|düzenleyici etki|advers etki|insan hakları|marjinal maliyet|içgörü|gerçek kişi|tüzel kişi|kişisel veri|nitel|deri)$/;

  /* ---------- terim listesi ---------- */
  function terimOku(m) { return String(m || '').split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#' && l.includes('=')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; }).filter((x) => x[0] && x[1]); }
  /* belgenin alanı: paketlerden en çok farklı terimi geçen. Az kanıt varsa ya da iki alan başa başsa boş döner (genel liste kullanılır) */
  function alanBul(m, P) { const S = Object.entries(P).map(([k, L]) => { const G = new Set(), re = terimDerle(L).re; if (re) for (const x of String(m).matchAll(re)) G.add(x[1].toLowerCase().replace(/[\s-]+/g, ' ')); return [k, G.size]; }).sort((a, b) => b[1] - a[1]); return S[0] && S[0][1] >= 3 && S[0][1] >= 1.4 * (S[1] ? S[1][1] : 0) ? S[0][0] : ''; }
  function terimDerle(L) { const M = new Map(); L.forEach(([a, b]) => M.set(a, b)); const k = [...M.keys()].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]").replace(/[\s-]+/g, '[\\s-]+')); return { M, re: k.length ? new RegExp('(?<![\\p{L}\\p{N}])(' + k.join('|') + ')(s|es)?(?![\\p{L}\\p{N}])', 'giu') : null }; }

  /* ---------- koruma ---------- */
  const YIL = '(?:1[6-9]|20)\\d\\d[a-z]?', AD = "\\p{Lu}[\\p{L}'’\\-]+";
  /* sayı + ölçü birimi: motor "45 kNm"yi "45 km" yapabiliyor */
  const BIRIM = /(?<![\p{L}\d])[−–-]?\d[\d.,]*(?:\s?[±×–-]\s?\d[\d.,]*)?\s?(?:k?N[·.]?m|[kM]?N\/m[m²³2]*|[kMG]?Pa|[kM]?N|mmHg|[µμmkn]?g\/(?:[mdkµμ]?L|kg|day|m[²³]|cm[²³])|mm?ol\/(?:m?L|kg)|[µμn]?mol|IU(?:\/m?L)?|[mkµμ]g|[mcdµμnk]m[²³]?|m[²³]|[µμ]?s|ms|[mdµμ]L|kcal|k?J(?:\/mol)?|[kMG]?Hz|[kMGT]?B|[mk]?[VW]|kWh|mA|dB|°\s?C|rpm|ppm|bpm)(?![\p{L}\d])/gu;
  const KUR = [
    ['ek', /\u2060[^\u2060]+\u2060/g],   /* üst simge atıf: anxiety¹² */
    ['ad', /\b(?:https?:\/\/|www\.)[^\s<>]+[^\s<>.,;:)\]]|\b10\.\d{4,}\/[^\s<>]+[^\s<>.,;:)\]]|[\w.+-]+@[\w-]+\.[\w.]+\w/gu],
    ['ek', /\[\d+(?:\s*[,–-]\s*\d+)*\](?:\s*[,–-]\s*\[\d+\])*/g],
    ['ek', new RegExp('\\((?:[^()]|\\([^()]*\\))*\\b' + YIL + '(?:[^()]|\\([^()]*\\))*\\)', 'gu'), (x, once, dil) => !NARR(dil).test(once)],
    ['ad', { en: new RegExp(AD + '(?:,? (?:et al\\.?|and colleagues)|(?:, ' + AD + ')*,? (?:and|&) ' + AD + ')?(?:[\'’]s)? \\(' + YIL + '(?:, p+\\. ?[\\d–-]+)?\\)', 'gu'), tr: new RegExp(AD + '(?: (?:vd|ve ark|ve diğ)\\.?|(?:, ' + AD + ')*,? (?:ve|&) ' + AD + ')? \\(' + YIL + '(?:, s+\\. ?[\\d–-]+)?\\)', 'gu') }],
    ['ek', /\((?:[^()]|\([^()]*\))*[=<>≤≥±](?:[^()]|\([^()]*\))*\)/gu],
    ['ek', /(?:[A-Za-zα-ωΑ-Ωχηβ²]{1,4}|M|SD|SE|CI|OR|HR|RR|df|RMSEA|CFI|TLI|SRMR|Adj\. R²|ΔR²)(?:²|\^2)?(?:\s?\([\d., ]+\))?\s?[=<>≤≥]\s?[−–-]?[\d.,]*\d%?(?:,\s(?:[A-Za-zα-ωΑ-Ωχηβ²]{1,5}|95% CI)(?:²|\^2)?(?:\s?\([\d., ]+\))?\s?[=<>≤≥]?\s?(?:\[[^\]]+\]|[−–-]?[\d.,]*\d%?))*/gu],
    ['ad', /[\p{L}\d()²³₀-₉^/·*.\s]{0,18}[∑∫√∂∆∇∈∀∃≈∞∝][^,;.]{0,40}|\b[A-Za-z]\s?=\s?[A-Za-z0-9²³^+\-−*/· ]{1,24}(?=[,.;)]|\s(?:where|is|and)\b|$)/gu],
    ['ad', BIRIM],
    ['ad', /(?<![\p{L}\p{N}'’\-.(])[b-hj-zB-HJ-Z](?![\p{L}\p{N}'’\-.)])(?!\s(?:value|test|score|statistic|vitamin|değeri|testi|puanı))/gu]
  ];
  const NARR = (dil) => (dil === 'tr' ? new RegExp(AD + '(?: (?:vd|ve ark|ve diğ)\\.?| (?:ve|&) ' + AD + ')? $', 'u') : new RegExp(AD + "(?:,? et al\\.?| (?:and|&) " + AD + ")?(?:['’]s)? $", 'u'));
  /* → { m: yer tutuculu metin, T: { X1: {h, tur}, … } } */
  function koru(c, o = {}) {
    const dil = o.dil || 'en', T = {}; if (dil === 'en') c = String(c).replace(/\b([Nn])either (?!of\b|.*\bnor\b)(?=\p{Ll})/u, (x, n) => (n === 'N' ? 'No ' : 'no ')); const harf = ['X', 'Q', 'Z', 'W'].find((h) => !new RegExp('\\b' + h + '\\d').test(c)) || 'XQ'; let n = 0, k = 0, s = String(c);
    const PR = []; const sakla = (v, tur, ek) => { const i = PR.length; PR.push({ v, tur, ...ek }); return '\uE000' + String.fromCharCode(0xE100 + i) + '\uE001'; };
    KUR.forEach(([tur, re, kos]) => { const r = re.exec ? re : re[dil] || re.en; r.lastIndex = 0; s = s.replace(r, (...a) => { const x = a[0], yer = a.find((q) => typeof q === 'number'), tum = a.filter((q) => typeof q === 'string').pop(); if (/[\uE000\uE001]/.test(x) && tur !== 'ek') return x; if (kos && !kos(x, tum.slice(0, yer), dil)) return x; const bas = x.match(/^\s*/)[0], sn = x.match(/\s*$/)[0]; return bas + sakla(x.trim(), tur) + sn; }); });
    if (o.terim && o.terim.re) s = s.replace(o.terim.re, (x, a, cg) => { const b = o.terim.M.get(a.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ')) || o.terim.M.get([...o.terim.M.keys()].find((q) => q.replace(/[\s-]+/g, ' ') === a.toLowerCase().replace(/[\s-]+/g, ' ').replace(/’/g, "'"))); return b ? sakla(cg && dil === 'en' ? cogul(b) : b, 'terim', { kay: x }) : x; });
    const ac = (v) => v.replace(/\uE000([\uE100-\uEFFF])\uE001/g, (_, q) => ac(PR[q.charCodeAt(0) - 0xE100].v));
    s = s.replace(/\uE000([\uE100-\uEFFF])\uE001/g, (_, q) => { const p = PR[q.charCodeAt(0) - 0xE100]; let ad; if (p.tur === 'ek') { ad = '[' + (++k) + ']'; if (p.v[0] === '\u2060') { T[ad] = { h: p.v, tur: 'ek', bitisik: true }; return ' ' + ad; } } else ad = harf + (++n); T[ad] = { h: ac(p.v), tur: p.tur, kay: p.kay }; return ad; });
    return { m: s, T, harf };
  }
  const yerel = (h, dil) => (dil === 'en' ? h.replace(/\bet al\.?/g, 'vd.').replace(/\band colleagues\b/g, 've arkadaşları').replace(/(\p{Lu}[\p{L}'’-]+),? (?:and|&) (?=\p{Lu})/gu, '$1 ve ').replace(/['’]s(?= \()/g, '').replace(/^\((?:see|e\.g\.),? /, '(bkz. ').replace(/\bpp?\. ?(?=\d)/g, 's. ') : h.replace(/\b(?:vd|ve ark|ve diğ)\.?(?=[ ,)])/g, 'et al.').replace(/(\p{Lu}[\p{L}'’-]+) ve (?=\p{Lu})/gu, '$1 & ').replace(/\bss?\. ?(?=\d)/g, 'p. '));
  function geriKoy(m, K, dil) {
    const kayip = [], virgul = new Set((K.m.match(/, \[\d+\]/g) || []).map((x) => x.slice(2))); let s = m.replace(/\[\s+(\d+)\s*\]/g, '[$1]');
    Object.keys(K.T).sort((a, b) => b.length - a.length).forEach((ad) => { const t = K.T[ad], h = t.tur === 'terim' ? t.h : yerel(t.h, dil); let gor = 0;
      const re = t.tur === 'ek' ? new RegExp('\\s*\\[' + ad.slice(1, -1) + '\\]', 'g') : new RegExp('(?<![\\p{L}\\p{N}])' + ad + "(?:['’]([\\p{Ll}]{1,6}))?(?![\\p{L}\\p{N}])", 'gu');
      const s0 = s; s = s.replace(re, (x, ek, yer) => { gor++; if (gor > 1 && t.tur === 'ek') return ''; if (t.bitisik) return h; if (t.tur === 'ek') return (virgul.has(ad) && !/,\s*$/.test(s0.slice(0, ek)) ? ',' : '') + (/^\s/.test(x) || typeof ek === 'number' && ek > 0 ? ' ' : '') + '\uE010' + h + '\uE011'; const tamlanan = dil === 'en' && t.tur === 'terim' && typeof ek === 'string' && /^s?[ıiuü]$/.test(ek) && /\p{L}n[ıiuü]n[\uE011]? $|\p{L}[ıiuü]n[\uE011]? $/u.test(s0.slice(0, yer)); let v = tamlanan ? (/\s/.test(h) && /[ıiuü]$/.test(h) ? h : ekle(h, 'i')) : ek && typeof ek === 'string' ? (dil === 'en' ? ekle(h, ek, t.tur !== 'terim') : h + "'" + ek) : h; return '\uE010' + v + '\uE011'; });
      if (!gor) kayip.push(ad); });
    s = s.replace(/^([\s"“(]*)\uE010(\p{Ll})/u, (x, a, b) => a + '\uE010' + (Object.values(K.T).some((t) => t.tur === 'terim' && s.startsWith(a + '\uE010' + t.h.slice(0, 3))) ? b.toLocaleUpperCase('tr') : b)).replace(/[\uE010\uE011]/g, '').replace(/\s+([,;:]|\.(?!\d))/g, '$1').replace(/(\p{L})(?=\.\d)/gu, '$1 ').replace(/\.\s*\.$/, '.').replace(/ {2,}/g, ' ').trim();
    return { h: s, kayip };
  }

  /* ---------- sabit düzeltmeler: motorun bilinen yanlışları; kaynakta dayanağı varsa uygulanır ---------- */
  const ISTAT = /\b(?:differen|correlat|associat|effect|predict|relationship|higher|lower|increase|decrease|p\s?[<=>]|statistic|interaction|improve)/i;
  const BASLIK = { abstract: 'Özet', background: 'Arka Plan', introduction: 'Giriş', method: 'Yöntem', methods: 'Yöntem', methodology: 'Yöntem', 'materials and methods': 'Gereç ve Yöntem', participants: 'Katılımcılar', measures: 'Ölçme Araçları', procedure: 'İşlem', results: 'Bulgular', findings: 'Bulgular', discussion: 'Tartışma', 'results and discussion': 'Bulgular ve Tartışma', conclusion: 'Sonuç', conclusions: 'Sonuçlar', limitations: 'Sınırlılıklar', acknowledgements: 'Teşekkür', acknowledgments: 'Teşekkür', references: 'Kaynakça', bibliography: 'Kaynakça', appendix: 'Ek', 'conflict of interest': 'Çıkar Çatışması', 'conflicts of interest': 'Çıkar Çatışması', funding: 'Finansman', keywords: 'Anahtar kelimeler', 'data analysis': 'Veri Analizi', 'literature review': 'Alanyazın Taraması', 'supplementary material': 'Ek Materyal', objective: 'Amaç', objectives: 'Amaçlar', aim: 'Amaç' };
  function duzelt(k, h) {
    if (/significan/i.test(k) && ISTAT.test(k) && !/clinically|significant (?:role|other|figure|digit)/i.test(k)) h = h.replace(/önemli ölçüde|önemli derecede|ciddi (?:ölçüde|şekilde)/g, 'anlamlı düzeyde').replace(/Önemli ölçüde/g, 'Anlamlı düzeyde').replace(/önemli (?=(?:bir )?(?:fark|korelasyon|ilişki|etki|artış|azalma|düşüş|yükseliş))/g, 'anlamlı ');
    if (/normally distributed/i.test(k)) h = h.replace(/normalde dağıtıl(?:dı|mıştır|mış)|normal olarak dağıtıl(?:dı|mıştır)/g, 'normal dağılım gösterdi');
    if (/to the best of our knowledge/i.test(k)) h = h.replace(/[Bb]ilgimizin en iyisi için|[Bb]ildiğimizin en iyisi/g, (x) => (x[0] === 'B' ? 'Bildiğimiz kadarıyla' : 'bildiğimiz kadarıyla'));
    if (/\bpoor(?:er|ly)?\b/i.test(k) && !/poverty|income|poor (?:people|famil|countr|household|communit)|the poor\b/i.test(k)) h = h.replace(/(?<!\p{L})fakir(?!l)/gu, 'kötü').replace(/(?<!\p{L})zayıf (?=(?:uyku|yaşam kalitesi|sağlık|performans|beslenme))/gu, 'kötü ');
    if (/\bconflicts? of interest\b/i.test(k)) h = h.replace(/^İlgisizlik|[Ii]lgi çatışması|[Çç]ıkar çelişkisi/g, 'Çıkar çatışması');
    return h;
  }
  const baslik = (k) => { const m = String(k).trim().match(/^((?:\d+(?:\.\d+)*\.?|[IVX]+\.)\s+)?(.+?)([:.]?)$/); const v = m && BASLIK[m[2].toLowerCase()]; return v ? (m[1] || '') + v + (m[3] === ':' ? ':' : '') : null; };

  /* ---------- denetim ---------- */
  const SAY = /(?<![\p{L}\d])[−–-]?\d*[.,]?\d+(?:[.,]\d+)*/gu;
  const sayilar = (t) => (String(t).match(SAY) || []).map((x) => x.replace(/^[−–-]/, '').replace(/[.,](?=\d)/g, '.').replace(/^\./, '0.').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')).filter(Boolean);
  const YAZI = { en: { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20 }, tr: { iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20 } };
  function sayiFark(k, h, dil) { const a = sayilar(k), b = sayilar(h), y = new Set(Object.entries(YAZI[dil] || {}).filter(([w]) => new RegExp('(?<!\\p{L})' + w + '(?!\\p{L})', 'iu').test(k)).map((x) => String(x[1]))), hy = new Set(Object.entries(YAZI[dil === 'en' ? 'tr' : 'en']).filter(([w]) => new RegExp('(?<!\\p{L})' + w, 'iu').test(h)).map((x) => String(x[1]))); const eksik = a.filter((x) => { const i = b.indexOf(x); if (i >= 0) { b.splice(i, 1); return false; } return !hy.has(x); }), fazla = b.filter((x) => !y.has(x) && !(x === '1')); return { eksik, fazla }; }
  const OLZ = { en: /\b(?:not|no|never|neither|nor|none|without|cannot|unable|failed? to|lack(?:s|ed|ing)?)\b|n['’]t\b/i, tr: /(?<!\p{L})(?:değil\p{L}*|yok\p{L}*|hiçbir\p{L}*|ne|asla|olmadan|eksik\p{L}*)(?!\p{L})|(?:m[ae]z|m[ae]d[ıiuü]|m[ae]m[ıiuü]ş|m[ıiuü]yor|m[ae]y[ae]c|m[ae]yan|m[ae]yen|m[ae]d[ae]n|m[ae]m[ae][sk]|[sz][ıiuü]z(?!l)|s[ıiuü]zl)\p{L}*/iu };
  /* → bayraklar: [{ t:'dikkat'|'uyari', m }]  Yüzde ya da puan ÜRETİLMEZ */
  function denetle(k, h, o) {
    const U = [], d = o.dil, f = sayiFark(k, h, d); if (o.kayip && o.kayip.length) U.push({ t: 'uyari', m: 'Bir atıf, formül ya da terim çeviride kayboldu.' });
    if (f.eksik.length) U.push({ t: 'uyari', m: 'Kaynaktaki sayı çeviride yok: ' + [...new Set(f.eksik)].slice(0, 4).join(', ') }); if (f.fazla.length) U.push({ t: 'uyari', m: 'Çeviride kaynakta olmayan sayı var: ' + [...new Set(f.fazla)].slice(0, 4).join(', ') });
    const bk = birimler(k), bh = birimler(h); if (bk.some((x) => !bh.includes(x))) U.push({ t: 'uyari', m: 'Ölçü birimini denetle: ' + bk.filter((x) => !bh.includes(x))[0] });
    const a = OLZ[d].test(k), b = OLZ[d === 'en' ? 'tr' : 'en'].test(h); if (a && !b) U.push({ t: 'uyari', m: 'Kaynak cümle olumsuz, çeviri olumlu görünüyor.' });
    const w = (t) => (t.match(/\p{L}{2,}/gu) || []).length, x = w(k), y = w(h); if (x > 6 && (y < x * 0.3 || y > x * 2.2)) U.push({ t: 'dikkat', m: y < x ? 'Çeviri kaynağa göre çok kısa; eksik olabilir.' : 'Çeviri kaynağa göre çok uzun.' });
    if (/(\p{L}{3,})(?:\s+\1){2,}/iu.test(h)) U.push({ t: 'uyari', m: 'Çeviride yinelenen sözcükler var.' });
    if (d === 'en') { const kal = (h.match(/\b(?:the|of|and|with|which|were|was|this|that|from)\b/gi) || []).length; if (kal > 1) U.push({ t: 'dikkat', m: 'Bir bölüm çevrilmeden kalmış.' }); }
    const oz = [...new Set((k.slice(1).match(/(?<=[\p{Ll},;]\s)\p{Lu}[\p{Ll}]{3,}(?![\p{L}])/gu) || []))].filter((q) => !o.adsiz || !o.adsiz.test(q)), yk = oz.filter((q) => !h.toLocaleLowerCase('tr').includes(q.slice(0, 4).toLocaleLowerCase('tr')) && !h.toLowerCase().includes(q.slice(0, 4).toLowerCase())); if (yk.length && yk.length === oz.length && oz.length > 1) U.push({ t: 'dikkat', m: 'Özel adları denetle: ' + yk.slice(0, 3).join(', ') });
    if (k.length > 420) U.push({ t: 'dikkat', m: 'Uzun cümle; anlamı kaynaktan denetle.' });
    return U;
  }

  /* çevrilmeyecek parça: harfsiz, yalnız atıf/sayı, kaynakça satırı */
  const cevrilir = (t) => { const s = String(t).replace(/\s+/g, ' ').trim(); if (!/\p{L}{2,}/u.test(s)) return false; const k = koru(s); return /\p{L}{2,}/u.test(k.m.replace(new RegExp('\\b' + k.harf + '\\d+', 'g'), '')); };
  const KAYNAKCA = /^(?:\d+\.?\s*)?(?:references|bibliography|works cited|literature cited|kaynakça|kaynaklar|kaynakça listesi)\s*:?$/i;
  function dilBul(t) { const s = ' ' + String(t).toLowerCase().replace(/[^\p{L}]+/gu, ' ') + ' ', say = (L) => L.reduce((a, w) => a + s.split(' ' + w + ' ').length - 1, 0); const p = { en: say(['the', 'of', 'and', 'in', 'to', 'is', 'was', 'were', 'that', 'with', 'for']), tr: say(['ve', 'bir', 'bu', 'ile', 'için', 'olarak', 'olan', 'de', 'da', 'ise', 'çok']) + (s.match(/[ğış]/g) || []).length / 6, la: say(['et', 'est', 'in', 'non', 'ad', 'cum', 'ut', 'quod', 'sunt', 'esse', 'qui', 'sed']), de: say(['der', 'die', 'und', 'das', 'ist', 'nicht', 'von', 'mit']), fr: say(['le', 'la', 'les', 'des', 'est', 'une', 'dans', 'que', 'et']) }; const L = Object.entries(p).sort((a, b) => b[1] - a[1]); return L[0][1] < 2 ? '' : L[0][0]; }

  /* ---------- toplu çeviri: motor(metinler[]) → Promise<çeviriler[]> ---------- */
  const birimler = (t) => (String(t).match(BIRIM) || []).map((x) => x.replace(/^.*\d\s?/, ''));
  const he = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), hc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  async function cevir(L, o, motor) {
    const dil = o.dil, S = L.map((k) => ({ k, h: null, u: [] })), is = [];
    S.forEach((s) => { const b = dil === 'en' ? baslik(s.k) : null; if (b) s.h = b; else if (!cevrilir(s.k)) { s.h = s.k; s.ayni = true; } else { s.K = koru(s.k, o); is.push(s); } });
    if (is.length) { const r = await motor(is.map((s) => he(s.K.m))); const tek = []; is.forEach((s, i) => { const g = geriKoy(hc(r[i]), s.K, dil); s.h = g.h; s.kayip = g.kayip; if (denetle(s.k, dil === 'en' ? duzelt(s.k, s.h) : s.h, { dil, kayip: s.kayip }).some((x) => x.t === 'uyari')) tek.push(s); });
      /* yer tutucu kaybolduysa ya da sayı/olumsuzluk bozulduysa: önce terimsiz korumayla, olmazsa korumasız dene; en az sorunlu olan kalır */
      if (tek.length) { const A = tek.map((s) => koru(s.k, { dil })), r2 = await motor([...A.map((K) => he(K.m)), ...tek.map((s) => he(s.k))]); tek.forEach((s, i) => { const g = geriKoy(hc(r2[i]), A[i], dil), ham = hc(r2[tek.length + i]), puan = (h, ky) => denetle(s.k, h, { dil, kayip: ky }).filter((x) => x.t === 'uyari').length; const sec = [[s.h, s.kayip], [g.h, g.kayip], [ham, []]].sort((a, b) => puan(...a) - puan(...b))[0]; s.h = sec[0]; s.kayip = sec[1]; }); }
      is.forEach((s) => { if (dil === 'en') s.h = duzelt(s.k, s.h); if (/^\p{Lu}/u.test(s.k)) s.h = s.h.replace(/^\p{Ll}/u, (x) => x.toLocaleUpperCase(dil === 'en' ? 'tr' : 'en')); s.u = denetle(s.k, s.h, { dil, kayip: s.kayip }); delete s.K; delete s.kayip; }); }
    return S;
  }
  return { cumleler, ekle, cogul, terimOku, terimDerle, alanBul, koru, geriKoy, denetle, sayilar, sayiFark, cevrilir, baslik, dilBul, cevir, duzelt, KAYNAKCA };
})();
if (typeof module !== 'undefined') module.exports = CEV;
