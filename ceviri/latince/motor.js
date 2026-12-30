/* Acadex Çeviri · Klasik Latince çözümleme motoru (DOM'suz; tarayıcı + node).
   Bütün olası çözümlemeleri döndürür, bağlama göre sıralar; cümle çevirisi ÜRETMEZ. Yapay zekâ kullanmaz. */
(function (g, kur) { if (typeof module !== 'undefined' && module.exports) module.exports = kur(); else g.LATINCE = kur(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var AD = {
  tur: { N: 'İsim', ADJ: 'Sıfat', V: 'Fiil', VPAR: 'Sıfat-fiil', SUPINE: 'Supinum', ADV: 'Zarf', PREP: 'Edat', CONJ: 'Bağlaç', INTERJ: 'Ünlem', PRON: 'Zamir', PACK: 'Zamir', NUM: 'Sayı' },
  hal: { NOM: 'nominativus (yalın)', GEN: 'genitivus (-in)', DAT: 'dativus (-e)', ACC: 'accusativus (-i)', ABL: 'ablativus (-den / ile / -de)', VOC: 'vocativus (seslenme)', LOC: 'locativus (bulunma)' },
  cins: { M: 'eril', F: 'dişil', N: 'nötr', C: 'eril ya da dişil' }, sayi: { S: 'tekil', P: 'çoğul' },
  zaman: { PRES: 'şimdiki / geniş zaman', IMPF: 'imperfectum (sürekli geçmiş)', FUT: 'gelecek zaman', PERF: 'perfectum (geçmiş)', PLUP: 'plusquamperfectum (geçmişin geçmişi)', FUTP: 'futurum perfectum (gelecekte bitmiş)' },
  cati: { ACTIVE: 'etken', PASSIVE: 'edilgen' }, kip: { IND: 'bildirme kipi', SUB: 'coniunctivus (istek / bağlama kipi)', IMP: 'emir kipi', INF: 'mastar', PPL: 'sıfat-fiil' },
  der: { COMP: 'üstünlük derecesi', SUPER: 'en üstünlük derecesi' }
};
function sade(x) { return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/v/g, 'u').replace(/j/g, 'i'); }
var HAL = /^(NOM|GEN|DAT|ACC|ABL|VOC|LOC|X)$/, PUAN = { A: 8, B: 6, C: 4, D: 2, E: 1, F: 0, X: 2 };

function Motor(V, TR) {
  var S = [], KOK = new Map(), EK = new Map(), KUR = new Map(), tr = new Map(), enUzun = 0, TUREK = {};
  String(TR || '').split('\n').forEach(function (l) { l = l.trim(); if (!l || l[0] === '#') return; var i = l.indexOf('='), a = l.slice(0, i).trim().split('/'); tr.set(sade(a[0]) + (a[1] ? '/' + a[1] : ''), l.slice(i + 1).trim()); });
  V.E.split('\n').forEach(function (l) {
    var p = l.split('|'), t = p[0].split(' '), e = { tur: t[0], no: +p[1], ek: p[2], sik: p[3], d: 0, v: 0 }, i = 1;
    if (/^\d$/.test(t[1])) { e.d = +t[1]; e.v = +t[2]; i = 3; }
    t = t.slice(i);
    if (e.tur === 'V') { e.zaman = t[0]; e.cati = t[1]; e.kip = t[2]; e.kisi = +t[3]; e.sayi = t[4]; }
    else if (e.tur === 'VPAR') { e.hal = t[0]; e.sayi = t[1]; e.cins = t[2]; e.zaman = t[3]; e.cati = t[4]; e.kip = 'PPL'; }
    else if (HAL.test(t[0]) && t.length > 1) { e.hal = t[0]; e.sayi = t[1]; e.cins = t[2]; e.der = t[3]; }
    else if (e.tur === 'ADV') e.der = t[0];
    enUzun = Math.max(enUzun, e.ek.length);
    var b = e.tur === 'VPAR' || e.tur === 'SUPINE' ? 'V' : e.tur; (TUREK[b] = TUREK[b] || []).push(e);
    if (!EK.has(e.ek)) EK.set(e.ek, []); EK.get(e.ek).push(e);
  });
  /* WORDS 'sum' fiilini programda tutar, sözlükte yoktur: burada eklenir */
  (V.S + '\ns - fu fut|V 5 1 TO_BEING|XXXAX|be; exist; (also Verb To Be with esse);').split('\n').forEach(function (l, i) {
    var p = l.split('|'), t = p[1].split(' '), m = { i: i, kok: p[0].split(' ').map(function (x) { return x === '-' ? '' : x; }), tur: t[0], d: 0, v: 0, kod: p[2], en: p.slice(3).join('|').replace(/\s+/g, ' ') };
    if (/^\d$/.test(t[1])) { m.d = +t[1]; m.v = +t[2]; t = t.slice(3); } else t = t.slice(1);
    if (m.tur === 'N') { m.cins = t[0]; m.cesit = t[1]; } else if (m.tur === 'ADJ' || m.tur === 'ADV') m.der = t[0]; else if (m.tur === 'PREP') m.hal = t[0]; else m.cesit = t[0];
    S.push(m);
    m.kok.forEach(function (k, n) { if (k && k !== 'zzz') { var a = sade(k); if (!KOK.has(a)) KOK.set(a, []); KOK.get(a).push([m, n + 1]); } });
    if (m.tur === 'V' && m.d === 5) m.kok.forEach(function (k, n) { if (!k) { if (!KOK.has('')) KOK.set('', []); KOK.get('').push([m, n + 1]); } });
  });
  V.U.split('\n').forEach(function (l) {
    var p = l.split('|'), t = p[1].split(' '), a = { kural: true, tur: t[0], en: p[2], ozel: {} }, z = t.slice(3), h = z.filter(function (x) { return HAL.test(x) && x !== 'X'; })[0];
    if (t[0] === 'V') a.ozel = { zaman: z[0], cati: z[1], kip: z[2], kisi: +z[3], sayi: z[4] }; else if (h) a.ozel = { hal: h, sayi: z[z.indexOf(h) + 1], cins: z[z.indexOf(h) + 2] };
    if (!KUR.has(p[0])) KUR.set(p[0], []); KUR.get(p[0]).push(a);
  });

  /* kök no eşleşmesi: tek dereceli / tek türlü maddelerde yalnız ilk kök doludur */
  function kokNo(m, e) {
    if (m.tur === 'ADJ' && (m.der === 'COMP' || m.der === 'SUPER')) return e.der === m.der ? 1 : 0;
    if (m.tur === 'ADJ' && m.der === 'POS') return e.der === 'POS' ? e.no : 0;
    if (m.tur === 'ADV') return m.der === 'X' ? { POS: 1, COMP: 2, SUPER: 3 }[e.der] : (e.der === m.der ? 1 : 0);
    if (m.tur === 'NUM' && m.cesit !== 'X') return e.der === m.cesit ? 1 : 0;
    return e.no;
  }
  function uyar(m, e) {
    var b = e.tur === 'VPAR' || e.tur === 'SUPINE' ? 'V' : e.tur;
    if (b !== m.tur && !(b === 'PRON' && m.tur === 'PACK')) return false;
    if (e.d && m.d !== e.d) return false;
    if (e.d && e.v && m.v !== e.v && !((m.tur === 'PRON' || m.tur === 'PACK') && m.v === 0)) return false;
    if (m.tur === 'PREP') return true;
    if (m.tur === 'N' && e.cins !== 'X' && m.cins !== 'X' && e.cins !== m.cins && !(e.cins === 'C' && /[MF]/.test(m.cins)) && !(m.cins === 'C' && /[MFC]/.test(e.cins))) return false;
    if (m.tur === 'V' && /^(DEP|SEMIDEP|PERFDEF)$/.test(m.cesit)) {
      var bit = /^(PERF|PLUP|FUTP)$/.test(e.zaman);
      if (m.cesit === 'DEP' && e.tur === 'V' && e.cati === 'ACTIVE') return false;
      if (m.cesit === 'PERFDEF' && !bit) return false;
      if (m.cesit === 'SEMIDEP' && e.tur === 'V' && ((bit && e.cati === 'ACTIVE') || (!bit && e.cati === 'PASSIVE'))) return false;
    }
    return true;
  }
  function kokAl(m, e) { var n = kokNo(m, e); return n ? m.kok[n - 1] : null; }
  function yaz(m, sec) { var L = (TUREK[m.tur] || []).filter(function (e) { return uyar(m, e) && sec(e); }).sort(function (a, b) { return a.sik < b.sik ? -1 : a.sik > b.sik ? 1 : 0; }), k; for (var i = 0; i < L.length; i++) { k = kokAl(m, L[i]); if (k !== undefined && k !== null && k !== 'zzz') return k + L[i].ek; } return null; }
  var KANON = { 'PREP a': 'ab', 'PREP abs': 'ab', 'PREP e': 'ex', 'CONJ ac': 'atque', 'CONJ nec': 'neque', 'CONJ seu': 'sive', 'CONJ quom': 'cum', 'V uis': 'volo', 'V uult': 'volo', 'V uol': 'volo' };
  function madde(m) {
    if (m.lemma) return m.lemma; var x = null, kn = KANON[m.tur + ' ' + sade(m.kok[0])]; if (kn) return (m.lemma = kn);
    if (m.tur === 'V') x = m.cesit === 'PERFDEF' ? yaz(m, function (e) { return e.tur === 'V' && e.zaman === 'PERF' && e.kip === 'IND' && e.kisi === 1 && e.sayi === 'S'; })
      : m.d === 5 ? null : yaz(m, function (e) { return e.tur === 'V' && e.zaman === 'PRES' && e.kip === 'IND' && e.kisi === (m.cesit === 'IMPERS' ? 3 : 1) && e.sayi === 'S' && e.cati === (m.cesit === 'DEP' ? 'PASSIVE' : 'ACTIVE'); });
    else if (m.tur === 'N') x = yaz(m, function (e) { return e.hal === 'NOM' && e.sayi === 'S'; }) || yaz(m, function (e) { return e.hal === 'NOM'; });
    else if (m.tur === 'ADJ') x = yaz(m, function (e) { return e.hal === 'NOM' && e.sayi === 'S' && /[MCX]/.test(e.cins); });
    else if (m.tur === 'NUM' && m.d === 1) x = yaz(m, function (e) { return e.hal === 'NOM' && e.der === 'CARD' && /[MCX]/.test(e.cins); });
    if (m.tur === 'V' && m.d === 5) x = m.kok[0] + 'um';
    if (m.tur === 'PRON' || m.tur === 'PACK') x = { 1: 'qui', 3: 'hic', 4: m.v === 2 ? 'idem' : 'is', 6: m.kok[0] + (/^(ips|ill|ist)$/.test(m.kok[0]) ? (m.kok[0] === 'ips' ? 'e' : 'e') : '') }[m.d] || null;
    if (m.tur === 'PRON' && m.d === 1 && m.cesit === 'INTERR') x = 'quis';
    if (m.tur === 'PRON' && m.d === 5) x = { 1: 'ego', 2: 'tu', 3: 'nos', 4: 'se' }[m.v] || m.kok[0];
    return (m.lemma = x || m.kok[0]);
  }
  function turkce(m) { var l = sade(madde(m)); return tr.get(l + '/' + m.tur) || (Array.from(tr.keys()).length && tr.get(l)) || ''; }
  function yas(m) { var y = m.kod && m.kod[0]; return /[EFGH]/.test(y) ? 'klasik dönem sonrası' : y === 'A' ? 'arkaik' : ''; }

  function bir(w) {
    var R = [], gor = {};
    for (var n = 0; n <= Math.min(enUzun, w.length); n++) {
      var ek = w.slice(w.length - n), kok = w.slice(0, w.length - n), EL = EK.get(n ? ek : ''), KL = KOK.get(kok); if (!EL || !KL) continue;
      for (var a = 0; a < KL.length; a++) for (var b = 0; b < EL.length; b++) {
        var m = KL[a][0], e = EL[b]; if (kokNo(m, e) !== KL[a][1] || !uyar(m, e)) continue;
        if (!kok && !(m.tur === 'V' && m.d === 5)) continue;
        var o = { hal: e.hal && e.hal !== 'X' ? e.hal : (m.tur === 'PREP' ? m.hal : null), sayi: e.sayi && e.sayi !== 'X' ? e.sayi : null, cins: m.tur === 'N' ? (m.cins === 'C' && /[MF]/.test(e.cins) ? e.cins : m.cins) : (e.cins && e.cins !== 'X' ? e.cins : null), zaman: e.zaman, cati: e.cati, kip: e.kip, kisi: e.kisi || null, der: /COMP|SUPER/.test(e.der || '') ? e.der : null };
        var k = [m.i, e.tur, o.hal, o.sayi, o.cins, o.zaman, o.cati, o.kip, o.kisi, o.der].join(); if (gor[k]) continue; gor[k] = 1;
        R.push({ m: m, tur: e.tur, ozel: o, sik: e.sik });
      }
    }
    (KUR.get(w) || []).forEach(function (a) { R.push({ kural: a, tur: a.tur, ozel: a.ozel, sik: 'A' }); });
    return R;
  }
  var ZARFEK = [['que', 've (ek: -que)'], ['ne', 'mi? (ek: -ne)'], ['ue', 'ya da (ek: -ve)']], PAK = ['cumque', 'cunque', 'libet', 'lubet', 'piam', 'nam', 'quam', 'dam', 'uis', 'que'];
  /* kısalmış geçmiş zaman (audisti, amarunt, nosse) ve yazım değişkeleri (inm-/imm-, adf-/aff-, -umus/-imus) */
  function degiske(w) {
    var L = [], S1 = 'er(?:unt|am|as|at|amus|atis|ant|o|is|it|imus|itis|int|im)', S2 = '(?:st(?:i|is)|ss(?:e|em|es|et|emus|etis|ent))';
    [[/ii(t|mus|sti|stis)$/, 'iui$1'], [/ii$/, 'iui'], [new RegExp('i(' + S1 + ')$'), 'iu$1'], [new RegExp('i(' + S2 + ')$'), 'iui$1'], [new RegExp('([aeo])(' + S2 + ')$'), '$1ui$2'], [new RegExp('([aeo])(' + S1.slice(1) + ')$'), '$1ue$2']].forEach(function (k) { if (k[0].test(w)) L.push([w.replace(k[0], k[1]), 'kısalmış biçim', function (r) { return r.tur === 'V' && /^(PERF|PLUP|FUTP)$/.test(r.ozel.zaman); }]); });
    [[/^in([mpb])/, 'im$1'], [/^con([mpb])/, 'com$1'], [/^ad([fgclpst])/, 'a$1$1'], [/^inl/, 'ill'], [/^inr/, 'irr'], [/^conl/, 'coll'], [/^ex([aeiou])/, 'exs$1'], [/uo([sml])/, 'uu$1'], [/um(us|um|a|e|o|am|os|as|is|i|ae)$/, 'im$1']].forEach(function (k) { if (k[0].test(w)) L.push([w.replace(k[0], k[1]), 'yazım değişkesi', null]); });
    return L;
  }
  function ara(w) {
    var R = bir(w).filter(PSIZ), bos = !R.length;
    degiske(w).forEach(function (d) { if (d[2] || bos) bir(d[0]).filter(PSIZ).forEach(function (r) { if (!d[2] || d[2](r)) { r.not = d[1] + ': ' + d[0]; R.push(r); } }); });
    if (/dem$/.test(w) && /^[ei]/.test(w) && w.length < 10) {  /* idem, eiusdem, eundem… = is + -dem */
      var g = w.slice(0, -3), h = g === 'i' ? ['is', 'id'] : [g.replace(/n$/, 'm')];
      h.forEach(function (y) { bir(y).forEach(function (r) { if (r.m && r.m.tur === 'PRON' && r.m.d === 4) { r.ad = 'idem'; r.adEn = 'the same;'; R.push(r); } }); });
    }
    return R;
  }
  function PSIZ(r) { return !r.m || r.m.tur !== 'PACK'; }
  function sozcuk(ham) {
    var w = sade(ham), R = ara(w), ek = null;
    PAK.forEach(function (p) {  /* quidam, quisque, quisquam… */
      if (!/^(qu|cu)/.test(w) || w.length <= p.length + 1 || w.slice(-p.length) !== p) return;
      var g = w.slice(0, -p.length); [g, p === 'dam' ? g.replace(/n$/, 'm') : g].filter(function (x, i, L) { return L.indexOf(x) === i; }).forEach(function (y) {
        bir(y).forEach(function (r) { if (r.m && r.m.tur === 'PACK' && r.m.en.indexOf('w/-' + p.replace(/^u/, 'v')) > -1) { r.pak = p; r.ad = (/quis(que|quam|piam|nam)/.test('quis' + p) ? 'quis' : 'qui') + p.replace(/^u/, 'v'); R.push(r); } });
      });
    });
    if (!R.length || w === 'uirumque') ZARFEK.forEach(function (z) { if (!ek && w.length > z[0].length + 1 && w.slice(-z[0].length) === z[0]) { var q = ara(w.slice(0, -z[0].length)); if (q.length) { R = q; ek = z[1]; } } });
    R.forEach(function (r) {
      var k = r.m ? r.m.kod : 'XXXAX', o = r.ozel;
      r.puan = PUAN[k[3]] + (r.sik === 'A' ? 2 : r.sik === 'B' ? 1 : -2) - (/[EFGH]/.test(k[0]) ? 4 : k[0] === 'A' ? 2 : 0) - (o.hal === 'VOC' ? 3 : 0) - (o.hal === 'LOC' ? 3 : 0) - (o.kip === 'IMP' ? 1.5 : 0) - (r.tur === 'SUPINE' ? 3 : 0) - (o.kisi === 2 ? .3 : 0);
      if (r.m && /^[A-Z]/.test(r.m.kok[0])) r.puan += /^[A-ZĀ-Ž]/.test(ham) ? 2 : -4;
      if (r.m && r.m.tur === 'N' && r.m.d === 9 && r.m.v === 8) r.puan -= 8;
      if (r.m && turkce(r.m)) r.puan += 1.5;
      if (r.tur === 'V' && o.cati === 'PASSIVE' && r.m && r.m.cesit === 'INTRANS') r.puan -= 2;
    });
    R.sort(function (a, b) { return b.puan - a.puan; });
    return { yazi: ham, sade: w, ek: ek, L: R };
  }

  /* bağlam: edat + hâl, sıfat–isim uyumu, özne–yüklem sayısı. Puan ekler, çözümleme silmez. */
  var AD_ = function (r) { return /^(N|ADJ|VPAR|PRON|PACK|NUM)$/.test(r.tur) && r.ozel.hal; }, SIF = function (r) { return /^(ADJ|VPAR|PRON|PACK|NUM)$/.test(r.tur) && r.ozel.hal; };
  function uyum(a, b) { return a.ozel.hal === b.ozel.hal && a.ozel.sayi === b.ozel.sayi && (!a.ozel.cins || !b.ozel.cins || a.ozel.cins === b.ozel.cins || (a.ozel.cins === 'C' && b.ozel.cins !== 'N') || (b.ozel.cins === 'C' && a.ozel.cins !== 'N')); }
  function baglam(W) {
    for (var tur = 0; tur < 4; tur++) {
      var E = W.map(function (w) { return w.L[0]; }), F = [];
      E.forEach(function (r, i) { if (r && r.tur === 'V' && r.ozel.kisi) F.push(i); });
      W.forEach(function (w, i) {
        w.L.forEach(function (r) {
          var b = 0, o = r.ozel, j, x;
          if (AD_(r)) {
            for (j = i - 1; j >= Math.max(0, i - 3); j--) { x = E[j]; if (!x) break; if (x.tur === 'PREP') { b += x.ozel.hal === o.hal ? 5 : -3; break; } if (x.tur === 'V' || W[j].ayrac) break; }
            var u = 0; for (j = Math.max(0, i - 3); j <= Math.min(W.length - 1, i + 3); j++) if (j !== i && E[j] && AD_(E[j]) && (SIF(r) !== !!SIF(E[j]) || SIF(r)) && uyum(r, E[j]) && (r.tur === 'N' ? SIF(E[j]) : true)) u = Math.max(u, 3.2 - Math.abs(j - i) * .5); b += u;
            if (o.hal === 'NOM' && F.length) { var y = Math.min.apply(null, F.map(function (f) { return Math.abs(f - i); })), f = F.filter(function (q) { return Math.abs(q - i) === y; })[0]; b += E[f].ozel.kisi === 3 && E[f].ozel.sayi === o.sayi ? 1.6 : E[f].ozel.kisi === 3 ? -.4 : -1.5; }
            if (o.hal === 'ACC' && F.some(function (q) { return E[q].m && !/^(INTRANS|TO_BEING|TO_BE|IMPERS)$/.test(E[q].m.cesit) && E[q].ozel.cati !== 'PASSIVE'; })) b += 1;
            if (o.hal === 'ACC' && r.tur === 'N' && !E.some(function (q, k) { return k !== i && q && q.ozel.hal === 'NOM' && q.tur === 'N'; }) && o.cins === 'N') b -= .4;
            if (o.hal === 'GEN' && ((E[i - 1] && E[i - 1].tur === 'N') || (E[i + 1] && E[i + 1].tur === 'N'))) b += 1;
          }
          if (r.tur === 'PREP') { var s = false; for (j = i + 1; j <= Math.min(W.length - 1, i + 3); j++) if (W[j].L.some(function (q) { return AD_(q) && q.ozel.hal === o.hal; })) { s = true; break; } b += s ? 2.5 : -4; for (j = i + 1; j <= Math.min(W.length - 1, i + 1); j++) if (E[j] && AD_(E[j]) && E[j].ozel.hal === o.hal) b += 1; }
          if (r.tur === 'V' && o.kisi === 3) { var n = E.filter(function (q, k) { return k !== i && q && q.ozel.hal === 'NOM' && q.tur === 'N'; }); if (n.length) b += n.some(function (q) { return q.ozel.sayi === o.sayi; }) ? 1 : -.5; }
          r.top = r.puan + b;
        });
      });
      W.forEach(function (w) { w.L.sort(function (a, b) { return b.top - a.top; }); });
    }
  }
  function ozellik(r) {
    var o = r.ozel, L = [];
    if (r.m && r.m.tur === 'V' && r.tur === 'V') L.push({ 1: 'I. çekim', 2: 'II. çekim', 3: r.m.v === 4 ? 'IV. çekim' : 'III. çekim' }[r.m.d] || 'düzensiz');
    if (r.m && r.m.tur === 'N' && r.m.d < 6) L.push(['', 'I.', 'II.', 'III.', 'IV.', 'V.'][r.m.d] + ' çekim');
    if (o.der) L.push(AD.der[o.der]); if (o.cins && AD.cins[o.cins]) L.push(AD.cins[o.cins]); if (o.kisi) L.push(o.kisi + '. kişi'); if (o.sayi) L.push(AD.sayi[o.sayi]); if (o.hal) L.push(AD.hal[o.hal]);
    if (AD.zaman[o.zaman]) L.push(AD.zaman[o.zaman]); if (AD.cati[o.cati]) L.push(r.m && r.m.cesit === 'DEP' && o.cati === 'PASSIVE' ? 'deponent (biçimi edilgen, anlamı etken)' : AD.cati[o.cati]); if (AD.kip[o.kip]) L.push(AD.kip[o.kip]);
    return L.filter(Boolean);
  }
  function disa(r, w) {
    var m = r.m; return { lemma: r.ad || (m ? madde(m) : w.sade), not: r.not || '', tur: r.tur, turAd: AD.tur[r.tur], ozel: r.ozel, ozellik: ozellik(r), tr: m && !r.ad ? turkce(m) : (r.ad && tr.get(sade(r.ad))) || '', en: r.adEn || (m ? m.en : r.kural.en), donem: m ? yas(m) : '', madde: m ? m.i : -1, puan: +(r.top === undefined ? r.puan : r.top).toFixed(2) };
  }
  function tekil(L) { var g = {}; return L.filter(function (a) { var k = a.lemma + '|' + a.tur + '|' + a.ozellik.join(), b = g[k]; if (!b) { g[k] = a; return true; } if (b.en !== a.en && b.en.indexOf(a.en) < 0 && b.en.length < 400) b.en += ' ' + a.en; if (!b.tr) b.tr = a.tr; return false; }); }
  var ROL = { NOM: 'özne', ACC: 'nesne', DAT: 'dolaylı tümleç', GEN: 'tamlayan', ABL: 'zarf tümleci', VOC: 'seslenme', LOC: 'yer' };
  function cumle(metin) {
    var W = [], re = /([A-Za-zĀ-žÀ-ÿ]+)([^A-Za-zĀ-žÀ-ÿ]*)/g, x; while ((x = re.exec(metin))) { var s = sozcuk(x[1]); s.bas = x.index; s.ayrac = /[,;:()]/.test(x[2]); W.push(s); }
    baglam(W); var E = W.map(function (w) { return w.L[0]; }), es = E.some(function (r) { return r && r.tur === 'V' && r.m && r.m.d === 5 && r.m.kok[0] === 's' && !r.m.kok[1]; });
    W.forEach(function (w, i) {
      var r = E[i], rol = ''; if (!r) { w.rol = ''; return; }
      if (r.tur === 'V') rol = r.ozel.kisi ? 'yüklem' : r.ozel.kip === 'INF' ? 'mastar tümleci' : '';
      else if (AD_(r)) {
        var pr = null; for (var j = i - 1; j >= Math.max(0, i - 3); j--) { if (!E[j] || E[j].tur === 'V' || W[j].ayrac) break; if (E[j].tur === 'PREP') { pr = E[j]; break; } }
        if (pr && pr.ozel.hal === r.ozel.hal) rol = 'edatlı tümleç'; else rol = ROL[r.ozel.hal] || '';
        if (/^(ADJ|VPAR|NUM)$/.test(r.tur)) { var is = [i + 1, i - 1, i + 2, i - 2].some(function (k) { return E[k] && E[k].tur === 'N' && uyum(r, E[k]); }); if (r.ozel.hal === 'NOM' && es) rol = 'yüklem adı'; else if (is) rol = 'niteleyen'; }
      }
      w.rol = rol;
    });
    return { metin: metin.trim(), sozcukler: W.map(function (w) { var L = tekil(w.L.map(function (r) { return disa(r, w); })), f = L.length > 1 ? L[0].puan - L[1].puan : 99, ayni = L.filter(function (a) { return a.madde === (L[0] || {}).madde; }).length === L.length; return { yazi: w.yazi, bas: w.bas, ek: w.ek, rol: w.rol, cozumler: L, durum: !L.length ? 'bulunamadı' : f < 1 ? 'birden fazla çözüm olası' : 'bağlama göre öneri', tekMadde: ayni }; }) };
  }
  function bol(metin) { return (String(metin).replace(/\b([A-Z][a-z]{0,2})\.(?=\s+[A-Z])/g, '$1\u2024').match(/[^.!?]+[.!?]*/g) || []).map(function (s) { return s.replace(/\u2024/g, '.').trim(); }).filter(function (s) { return /[A-Za-z]/.test(s); }); }
  /* çekim tablosu: madde no → biçimler */
  function cekim(no) { var m = S[no], T = {}; (TUREK[m.tur] || []).filter(function (e) { return uyar(m, e) && /[AB]/.test(e.sik); }).sort(function (a, b) { return a.sik < b.sik ? -1 : a.sik > b.sik ? 1 : 0; }).forEach(function (e) { var k = kokAl(m, e); if (k === undefined || k === null || k === 'zzz') return; var a = [e.tur, e.der, e.zaman, e.cati, e.kip, e.kisi, e.cins, e.sayi, e.hal].filter(function (x) { return x && x !== 'X'; }).join(' '); if (T[a] && e.sik !== 'A') return; (T[a] = T[a] || []); if (T[a].indexOf(k + e.ek) < 0) T[a].push(k + e.ek); }); return T; }
  return { sozcuk: function (x) { var w = sozcuk(x); return { yazi: x, ek: w.ek, cozumler: tekil(w.L.map(function (r) { return disa(r, w); })) }; }, cumle: cumle, metin: function (t) { return bol(t).map(cumle); }, cekim: cekim, maddeSayisi: S.length, turkceSayisi: tr.size };
}
return { Motor: Motor, sade: sade, AD: AD };
});
