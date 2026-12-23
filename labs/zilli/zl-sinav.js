/* ==========================================================================
   ANATOMİ ZİLLİSİ · sınav mantığı (labs/zilli/zl-sinav.js), 24.12.2026. DOM'suz, Node'da da koşar.
   ZSINAV.kur(ayar, tohum, yanlis) → istasyonlar · degerlendir(soru, cevap, katilik) → {durum, oran, karisan}
   puanla(istasyon, cevap, katilik) → 0–10 · karne(sinav) · ikinci(soru, rnd) → şıklı ikinci soru (bilgi kartından)
   Kurallar gerçek zilliden: tek cevap (iki cevap yazılırsa biri doğru olsa bile yanlış), kısaltma (m., a., n., v.) puana girer,
   düşünme masasında soru yoktur. ========================================================================== */
(function (W) {
  'use strict';
  var Z = W.AXZILLI;
  /* ---------- tohumlu rastgele ---------- */
  function tohumla(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function karistir(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- Latince karşılaştırma ---------- */
  var KIS = { m: 'musculus', mm: 'musculi', musc: 'musculus', n: 'nervus', nn: 'nervi', a: 'arteria', aa: 'arteriae', v: 'vena', vv: 'venae', r: 'ramus', lig: 'ligamentum', proc: 'processus', gl: 'glandula', gld: 'glandula', tuberc: 'tuberculum', inc: 'incisura', for: 'foramen' };
  var ONEK = { musculus: 'm.', musculi: 'mm.', nervus: 'n.', arteria: 'a.', vena: 'v.', ramus: 'r.', ligamentum: 'lig.', os: 'os' };
  /* işaret adında kemiğin tamlaması yazılabilir de yazılmayabilir de; ama yalnız KENDİ kemiğininki */
  var KEMIK_GEN = { Clavicle: 'claviculae', Scapula: 'scapulae', Humerus: 'humeri', Radius: 'radii', Ulna: 'ulnae', 'Hamate bone': 'ossis hamati', 'Hip bone': 'ossis coxae ilium ischii pubis', Femur: 'femoris ossis', Tibia: 'tibiae', Fibula: 'fibulae', Talus: 'tali ossis', Calcaneus: 'calcanei', 'Navicular bone': 'ossis navicularis', 'Temporal bone': 'ossis temporalis', Mandible: 'mandibulae', 'Occipital bone': 'ossis occipitalis', 'Sphenoid bone': 'ossis sphenoidalis', 'Axis (C2)': 'axis', 'Atlas (C1)': 'atlantis', Sacrum: 'ossis sacri', 'Manubrium of sternum': 'sterni manubrii', 'Vertebra L3': 'vertebrae lumbalis' };
  function sade(s) { return String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/æ/g, 'ae').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function sozcuk(s) { return sade(s).split(' ').filter(Boolean).map(function (t) { return KIS[t] || t; }); }
  function lev(a, b) { if (a === b) return 0; var m = a.length, n = b.length, p = [], i, j; for (j = 0; j <= n; j++) p[j] = j; for (i = 1; i <= m; i++) { var c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  function esler(o) {   /* kabul edilen bütün yazılışlar */
    if (o._es) return o._es; var L = [o.la].concat(o.es || []), ek = [];
    L.forEach(function (s) { if (/fibular/i.test(s)) ek.push(s.replace(/fibularis/gi, 'peroneus'), s.replace(/fibularis/gi, 'peronea'), s.replace(/fibularis/gi, 'peronealis')); if (/coeliac/i.test(s)) ek.push(s.replace(/coeliac/gi, 'celiac')); if (/thyroid/i.test(s)) ek.push(s.replace(/thyroid/gi, 'thyreoid')); if (/coxae/i.test(s)) ek.push('os coxa'); });
    return o._es = L.concat(ek).map(sozcuk);
  }
  var DAGAR = null; function dagarcik() { if (DAGAR) return DAGAR; DAGAR = {}; Z.LISTE.forEach(function (o) { esler(o).forEach(function (t) { t.forEach(function (w) { DAGAR[w] = 1; }); }); }); 'inferior superior anterior posterior medialis lateralis medius internus externus interna externa major minor maximus longus brevis dexter sinister dextra sinistra profundus superficialis communis proprius'.split(' ').forEach(function (w) { DAGAR[w] = 1; }); return DAGAR; }
  function kokAyni(a, b) { var n = Math.min(a.length, b.length), k = Math.max(3, n - 3); return Math.abs(a.length - b.length) <= 2 && a.slice(0, k) === b.slice(0, k); }
  /* sözcük sözcük: 0 aynı · n yazım hatası sayısı · -1 başka sözcük */
  function sozcukFark(c, h) {
    if (c === h) return 0; if (dagarcik()[c] && !kokAyni(c, h)) return -1;
    var d = lev(c, h); return d <= Math.max(1, Math.floor(h.length * .3)) ? d : -1;
  }
  function esle(C, H) {   /* sıra serbest eşleme */
    if (C.length !== H.length) return -1; var kul = {}, t = 0;
    for (var i = 0; i < H.length; i++) { var en = -1, k = -1; for (var j = 0; j < C.length; j++) { if (kul[j]) continue; var d = sozcukFark(C[j], H[i]); if (d >= 0 && (en < 0 || d < en)) { en = d; k = j; } } if (k < 0) return -1; kul[k] = 1; t += en; } return t;
  }
  function atGen(T, kemik) { var g = (KEMIK_GEN[kemik] || '').split(' '), s = T.filter(function (w) { return g.indexOf(w) < 0; }); return s.length ? s : T; }
  function enIyi(o, C) {   /* → {fark, onek} */
    var en = null; esler(o).forEach(function (H) {
      var p = ONEK[H[0]] ? H[0] : null, dene = [[C, H, 0]]; if (o.kemik) { dene.push([atGen(C, o.kemik), atGen(H, o.kemik), 0]); }
      if (p && ONEK[C[0]] !== undefined && C[0] === p) { /* önek yazılmış */ } else if (p && !ONEK[C[0]]) dene.push([C, H.slice(1), 1]);
      dene.forEach(function (d) { var f = esle(d[0], d[1]); if (f >= 0 && (!en || f + d[2] * .5 < en.fark + (en.onek ? .5 : 0))) en = { fark: f, onek: !!d[2] }; });
    }); return en;
  }
  var ORAN = { standart: { tam: 1, kisaltma: .75, yazim: .5, turkce: .25 }, hosgoru: { tam: 1, kisaltma: 1, yazim: .75, turkce: .5 }, kati: { tam: 1, kisaltma: .5, yazim: 0, turkce: 0 } };
  function degerlendir(o, cevap, katilik) {
    var O = ORAN[katilik] || ORAN.standart, ham = String(cevap || '').trim(); if (!sade(ham)) return { durum: 'bos', oran: 0 };
    var parca = ham.split(/\s*(?:\/|\bveya\b|\bya da\b|\bor\b|;|\n)\s*/i).filter(function (x) { return sade(x); });
    if (parca.length > 1 && !(o.la.indexOf(',') > 0 && parca.length < 2)) return { durum: 'iki', oran: 0 };
    var C = sozcuk(ham), e = enIyi(o, C);
    if (e) { if (!e.fark) return e.onek ? { durum: 'kisaltma', oran: O.kisaltma } : { durum: 'tam', oran: O.tam };
      /* yazım hatası sayılmadan önce: aynı cevap başka bir yapıya daha yakın mı? */
      for (var i = 0; i < Z.LISTE.length; i++) { var b = Z.LISTE[i]; if (b === o || b.la === o.la) continue; var q = enIyi(b, C); if (q && q.fark < e.fark) return { durum: 'yanlis', oran: 0, karisan: b.id }; }
      return { durum: 'yazim', oran: e.onek ? Math.min(O.yazim, O.kisaltma) * .8 : O.yazim, fark: e.fark }; }
    var tr = sade(o.tr.replace(/\(.*?\)/g, '')), cs = sade(ham); if (cs === tr || (tr.length > 5 && lev(cs, tr) <= 1)) return { durum: 'turkce', oran: O.turkce };
    var kar = null, kf = 9; Z.LISTE.forEach(function (b) { if (b === o || b.la === o.la) return; var q = enIyi(b, C); if (q && q.fark < kf && q.fark <= 1) { kf = q.fark; kar = b.id; } });
    return { durum: 'yanlis', oran: 0, karisan: kar };
  }

  /* ---------- ikinci soru ---------- */
  function kisa(t) { t = String(t || '').replace(/\s+/g, ' ').trim(); var k = t.replace(/\b(lig|proc|vent|tub|lat|med|ant|post)\.\s/g, '$1.\u00a0').split(/(?<=[^\s.]{3})\.\s(?!\d)|;\s/)[0].replace(/\.$/, ''); if (k.length > 130) k = k.slice(0, 130).replace(/[\s,(][^\s,]*$/, '') + '…'; return k; }
  var SORU2 = { kas: [['İnervasyon', 'Bu kasın siniri hangisi?'], ['Origo', 'Bu kasın başlangıç (origo) yeri neresi?'], ['İnsersiyo', 'Bu kasın yapışma (insersiyo) yeri neresi?'], ['Fonksiyon', 'Bu kasın işlevi hangisi?']], damar: [['Köken', 'Bu damar nereden başlar ya da neyin devamıdır?'], ['Besledikleri', 'Bu damar nereyi besler?'], ['Seyir', 'Bu damarın seyri hangisi?']], sinir: [['Köken', 'Bu yapının kökeni hangisi?'], ['İnerve ettikleri', 'Bu sinir neyi uyarır?'], ['İşlev', 'Bu yapının işlevi hangisi?'], ['Konum', 'Bu yapının konumu hangisi?']], organ: [['İşlev', 'Bu yapının işlevi hangisi?'], ['Konum', 'Bu yapının konumu hangisi?']], kemik: [['Konum', 'Bu kemiğin konumu hangisi?'], ['Klinik', 'Bu kemikle ilgili klinik bilgi hangisi?']] };
  var KEMIK_LA = { Clavicle: 'Clavicula', Scapula: 'Scapula', Humerus: 'Humerus', Radius: 'Radius', Ulna: 'Ulna', 'Hamate bone': 'Os hamatum', 'Hip bone': 'Os coxae', Femur: 'Femur', Tibia: 'Tibia', Fibula: 'Fibula', Talus: 'Talus', Calcaneus: 'Calcaneus', 'Navicular bone': 'Os naviculare', 'Temporal bone': 'Os temporale', Mandible: 'Mandibula', 'Occipital bone': 'Os occipitale', 'Sphenoid bone': 'Os sphenoidale', 'Axis (C2)': 'Axis', 'Atlas (C1)': 'Atlas', Sacrum: 'Os sacrum', 'Manubrium of sternum': 'Manubrium sterni', 'Vertebra L3': 'Vertebra lumbalis' };
  function satir(id, et) { var k = Z.KART && Z.KART[id]; if (!k) return null; for (var i = 0; i < k.r.length; i++) if (k.r[i][0] === et) return kisa(k.r[i][1]); return null; }
  function sinirAdi(t) { var m = sade(t).match(/\bn ([a-z]+(?: (?!ve|ile|den|dan)[a-z]{5,})?)/); return m ? m[1] : sade(t).slice(0, 18); }
  /* cevabı ele veren sözcükler (yapının kendi adı) gizlenir */
  function maskele(o, t) { sozcuk(o.la).concat(sozcuk(o.tr)).filter(function (w) { return w.length > 5 && !/^(muscul|anterior|posterior|superior|inferior|medial|lateral|longus|brevis|externus|internus)/.test(w); }).forEach(function (w) { t = t.replace(new RegExp('[\\wçğıöşüâîû]*' + w.slice(0, Math.max(6, w.length - 2)) + '[\\wçğıöşüâîû]*', 'gi'), '…'); }); return t.replace(/…(\s*…)+/g, '…'); }
  function ikinci(o, r) {
    if (o.tip === 'isaret') { var d = KEMIK_LA[o.kemik], B = Object.keys(KEMIK_LA).map(function (k) { return KEMIK_LA[k]; }).filter(function (x) { return x !== d; }), y = Object.keys(KEMIK_LA).filter(function (k) { return k !== o.kemik && Z.LISTE.some(function (q) { return q.kemik === k && q.bolge === o.bolge; }); }).map(function (k) { return KEMIK_LA[k]; });
      var s = karistir(y, r).slice(0, 3); karistir(B, r).forEach(function (x) { if (s.length < 3 && s.indexOf(x) < 0) s.push(x); }); return { et: 'Kemik', soru: 'Masadaki kemiğin adı nedir?', sec: karistir([d].concat(s), r), dogru: d }; }
    var L = karistir(SORU2[o.tip] || [], r); if (o.tip === 'kas') L.sort(function (a, b) { return (a[0] === 'İnervasyon' ? 0 : 1) - (b[0] === 'İnervasyon' ? 0 : 1) + (r() - .5) * 2.4; });
    for (var i = 0; i < L.length; i++) {
      var et = L[i][0], dg = satir(o.id, et); if (!dg || dg.length < 6) continue; dg = maskele(o, dg); if (dg.replace(/…/g, '').trim().length < 8) continue; var gor = {}, ay = et === 'İnervasyon' ? sinirAdi : function (t) { return sade(t).slice(0, 34); }; gor[ay(dg)] = 1; var c = [];
      var ad = karistir(Z.LISTE.filter(function (b) { return b.tip === o.tip && b.id !== o.id && b.la.split(',')[0] !== o.la.split(',')[0]; }), r); ad.sort(function (a, b) { return (a.bolge === o.bolge ? 0 : 1) - (b.bolge === o.bolge ? 0 : 1); });
      for (var j = 0; j < ad.length && c.length < 3; j++) { var t = satir(ad[j].id, et); if (!t || t.length < 6) continue; t = maskele(ad[j], t); if (t.indexOf('…') >= 0 && t.slice(-1) !== '…') continue; if (t.replace(/…/g, '').trim().length < 8 || gor[ay(t)]) continue; gor[ay(t)] = 1; c.push(t); }
      if (c.length === 3) return { et: et, soru: L[i][1], sec: karistir([dg].concat(c), r), dogru: dg };
    } return null;
  }

  /* ---------- sınav kurma ---------- */
  var CIFT_KEMIK = ['Clavicle', 'Scapula', 'Humerus', 'Radius', 'Ulna', 'Hip bone', 'Femur', 'Tibia', 'Fibula', 'Talus', 'Calcaneus'];
  var VARSAYILAN = { bolge: [], tip: [], n: 10, sure: 45, zorluk: 2, ikinci: true, taraf: true, dusunme: 0, katilik: 'standart', tekrar: true, mod: 'kisa' };
  function havuz(a) { return Z.LISTE.filter(function (o) { return (!a.bolge || !a.bolge.length || a.bolge.indexOf(o.bolge) >= 0) && (!a.tip || !a.tip.length || a.tip.indexOf(o.tip) >= 0) && o.z <= (a.zorluk || 3); }); }
  function kur(ayar, tohum, yanlis) {
    var a = Object.assign({}, VARSAYILAN, ayar), r = tohumla(tohum), H = havuz(a), sec = [], var_ = {}, say = {};
    function al(o) { if (var_[o.id] || sec.length >= a.n) return false; var_[o.id] = 1; sec.push(o); var k = o.kemik || o.grup; say[k] = (say[k] || 0) + 1; return true; }
    if (a.tekrar && yanlis) karistir(H.filter(function (o) { return yanlis[o.id]; }), r).slice(0, Math.ceil(a.n * .3)).forEach(al);
    /* tür dengesi: sırayla her türden bir tane; aynı preparat/kemik üst üste yığılmasın */
    var T = {}; karistir(H, r).forEach(function (o) { (T[o.tip] = T[o.tip] || []).push(o); }); var tk = karistir(Object.keys(T), r), tavan = Math.max(1, Math.ceil(a.n / 9)), bos = 0, i = 0;
    while (sec.length < a.n && tk.length && bos < tk.length * 2) { var t = tk[i++ % tk.length], L = T[t], bul = -1; for (var j = 0; j < L.length; j++) if (!var_[L[j].id] && (say[L[j].kemik || L[j].grup] || 0) < tavan) { bul = j; break; } if (bul < 0) { bos++; if (bos >= tk.length && tavan < 40) { tavan++; bos = 0; if (!L.some(function (o) { return !var_[o.id]; }) && Object.keys(T).every(function (k) { return T[k].every(function (o) { return var_[o.id]; }); })) break; } continue; } bos = 0; al(L.splice(bul, 1)[0]); }
    sec = karistir(sec, r); for (i = 1; i < sec.length; i++) { var kk = function (o) { return o.kemik || o.grup; }; if (kk(sec[i]) === kk(sec[i - 1])) for (j = i + 1; j < sec.length; j++) if (kk(sec[j]) !== kk(sec[i - 1])) { var g = sec[i]; sec[i] = sec[j]; sec[j] = g; break; } }
    var ist = sec.map(function (o, k) { var s2 = a.ikinci ? ikinci(o, r) : null, tr = a.taraf && o.tip === 'isaret' && CIFT_KEMIK.indexOf(o.kemik) >= 0; return { no: k + 1, id: o.id, ikinci: s2, taraf: tr ? (r() < .5 ? 'dexter' : 'sinister') : null }; });
    /* düşünme masaları eşit aralıkla */
    if (a.dusunme > 0 && ist.length) { var out = [], ara = ist.length / (a.dusunme + 1), kac = 0; ist.forEach(function (s, k) { out.push(s); if (kac < a.dusunme && k + 1 >= Math.round(ara * (kac + 1)) && k + 1 < ist.length) { out.push({ dusunme: true }); kac++; } }); while (kac++ < a.dusunme) out.push({ dusunme: true }); ist = out; }
    return { ayar: a, tohum: tohum, ist: ist };
  }
  function gunluk(gun) { return kur({ mod: 'gun', n: 10, sure: 45, zorluk: 2, tekrar: false, ikinci: true, taraf: true }, 'gun-' + gun); }
  function agirlik(s) { return s.ikinci && s.taraf ? [5, 4, 1] : s.ikinci ? [6, 4, 0] : s.taraf ? [8, 0, 2] : [10, 0, 0]; }
  function puanla(s, c, kat) {
    if (s.dusunme) return null; c = c || {}; var o = Z.ILE[s.id], d = degerlendir(o, c.ad, kat), w = agirlik(s), p2 = s.ikinci ? c.ikinci === s.ikinci.dogru : null, pt = s.taraf ? c.taraf === s.taraf : null;
    return { ad: d, ikinci: p2, taraf: pt, puan: Math.round((w[0] * d.oran + (p2 ? w[1] : 0) + (pt ? w[2] : 0)) * 100) / 100, en: 10 };
  }
  function karne(sinav, cevap) {
    var k = { n: 0, puan: 0, tam: 0, bolge: {}, tip: {}, hata: { yazim: 0, kisaltma: 0, turkce: 0, iki: 0, taraf: 0, bos: 0, yanlis: 0 }, satir: [] };
    sinav.ist.forEach(function (s, i) { if (s.dusunme) return; var o = Z.ILE[s.id], p = puanla(s, cevap[i], sinav.ayar.katilik); k.n++; k.puan += p.puan; if (p.ad.oran >= 1) k.tam++; if (k.hata[p.ad.durum] != null) k.hata[p.ad.durum]++; if (p.taraf === false) k.hata.taraf++;
      [['bolge', o.bolge], ['tip', o.tip]].forEach(function (x) { var q = k[x[0]][x[1]] = k[x[0]][x[1]] || { n: 0, p: 0 }; q.n++; q.p += p.puan; }); k.satir.push({ i: i, no: s.no, id: s.id, c: cevap[i] || {}, p: p }); });
    k.not = k.n ? Math.round(k.puan / k.n * 10) : 0; return k;
  }
  /* ---------- kayıt (yalnız bu tarayıcı; MedLab profili bu anahtarlardan XP hesaplar) ---------- */
  function kaydet(depo, sinav, k, gun) {
    var b = depo.al('bildi', {}), y = depo.al('yanlis', {}), g = depo.al('gecmis', []);
    k.satir.forEach(function (s) { if (s.p.ad.oran >= .75) { b[s.id] = (b[s.id] || 0) + 1; if (y[s.id]) { y[s.id]--; if (y[s.id] <= 0) delete y[s.id]; } } else y[s.id] = Math.min(3, (y[s.id] || 0) + 2); });
    g.unshift({ t: gun, m: sinav.ayar.mod, n: k.n, p: k.not, b: Object.keys(k.bolge) }); depo.yaz('bildi', b); depo.yaz('yanlis', y); depo.yaz('gecmis', g.slice(0, 60));
    if (sinav.ayar.mod === 'gun') { var d = depo.al('gunler', {}); if (d[gun] == null) d[gun] = k.not; depo.yaz('gunler', d); }
  }
  function gunAd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function seri(gunler, bugun) { var d = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()), n = 0; if (gunler[gunAd(d)] == null) d.setDate(d.getDate() - 1); while (gunler[gunAd(d)] != null) { n++; d.setDate(d.getDate() - 1); } return n; }
  W.ZSINAV = { kur: kur, gunluk: gunluk, havuz: havuz, degerlendir: degerlendir, puanla: puanla, karne: karne, ikinci: ikinci, kaydet: kaydet, seri: seri, gunAd: gunAd, tohumla: tohumla, karistir: karistir, agirlik: agirlik, VARSAYILAN: VARSAYILAN, sade: sade, KEMIK_LA: KEMIK_LA };
})(typeof window !== 'undefined' ? window : globalThis);
