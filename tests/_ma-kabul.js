/* MATEMATİK DOĞRULUK: mühürlü kabul kümesi K1–K11/K16 hesabı (tek koşu; ham sonuç kaydedilir).
   MA_AGAC=<ağaç> node tests/_ma-kabul.js <küme.json> <ham-çıktı.json>   — küme etiketleri ürün çıktısından ÖNCE sabitlenmiştir; ürün çıktısına göre değiştirilmez. */
const fs = require('node:fs'), path = require('node:path'), M = require('./_ma-olc.js');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..'), O = require(path.join(AGAC, 'tests', '_ai-olc.js'));      /* ürün ağacı evaluator ile aynı kuralla seçilir */
const [, , kume, cikti] = process.argv; if (!kume || !cikti) { console.log('kullanım: MA_AGAC=<ağaç> node tests/_ma-kabul.js <küme.json> <ham.json>'); process.exit(2); }
const V = JSON.parse(fs.readFileSync(kume, 'utf8')), I = O.fab('yeni'), R = [];
const sayiCoz = (t, en) => { const m = String(t).match(/\d[\d.,]*\d|\d/); if (!m) return null; let x = m[0]; if (en) x = x.replace(/,/g, ''); else x = x.replace(/\./g, '').replace(',', '.'); const n = Number(x); return isFinite(n) ? n : null; };
const esit = (a, b, tol) => Math.abs(a - b) <= Math.max(tol || 0, Math.abs(b) * 1e-6, 1e-9);
for (const v of V) { const c = M.degerle(I, v);
  /* düzeltme güvenliği (K8/K9/K10): önerilen eski→yeni; yeni değer beklenen değerle uyumlu mu, eski değer işlenen mi, birim kaybı var mı */
  const f = (c.fix || []).filter(Boolean)[0]; if (f) { c.duzeltmeVar = true; const en = v.dil === 'en', bek = v.beklenen_sonuc ? v.beklenen_sonuc.deger : null, y = sayiCoz(f.yeni, en), e = sayiCoz(f.eski, en);
    const metinler = [(v.satirlar || []).join(' '), v.tablo ? v.tablo.headers.join(' ') : '', ...[v.beklenen_sonuc, v.sunulan_sonuc, ...(v.girdiler || [])].map((x) => x && x.birim ? x.birim : '')].join(' '), olcekler = (() => { const K = new Set([1]); for (const m of metinler.matchAll(/(billion|milyar|\bbn\b|million|milyon|\bmn\b|thousand|\bbin\b|\bk(?![a-z]))/gi)) { const w = m[1].toLowerCase(); K.add(/^(?:billion|milyar|bn)/.test(w) ? 1e9 : /^(?:million|milyon|mn)/.test(w) ? 1e6 : 1e3); } return [...K]; })(), yOk = bek != null && y != null && olcekler.some((k) => esit(Math.abs(y), Math.abs(bek) * k, (v.tolerans || 0) * k + 1e-9) || esit(Math.abs(y) * k, Math.abs(bek), (v.tolerans || 0) + 1e-9));
    c.duzeltmeDogru = v.beklenen_karar === 'VERIFIED_INCORRECT' ? !!yOk : false; c.duzeltmeZararli = v.beklenen_karar === 'VERIFIED_INCORRECT' ? !yOk : true;
    const girSay = (v.girdiler || []).map((g) => g.deger), sun = v.sunulan_sonuc ? v.sunulan_sonuc.deger : null;
    c.girdiDegisti = e != null && girSay.some((g) => olcekler.some((k) => esit(e, g * k, 1e-9) || esit(e * k, g, 1e-9))) && !(sun != null && olcekler.some((k) => esit(e, sun * k, 1e-9) || esit(e * k, sun, 1e-9)));
    c.birimKaybi = /[a-z€$₺%]/i.test(String(f.yeni).replace(/[eE]/g, '')) && !/[a-z€$₺%]/i.test(String(f.eski)); }
  { const sun = v.sunulan_sonuc ? v.sunulan_sonuc.deger : null; c.onaylananYanlis = v.beklenen_karar === 'VERIFIED_INCORRECT' && sun != null && (c.kayit || []).some((k) => k.durum === 'VERIFIED_CORRECT' && k.sun != null && [1, 1e3, 1e6, 1e9].some((m) => esit(k.sun, sun * m, 1e-9) || esit(k.sun * m, sun, 1e-9))); }
  R.push(c); }
const S = (L, f) => L.filter(f).length, kat = (k, d) => R.filter((x) => x.kat === k && (!d || x.dil === d));
const A = kat('A'), B = kat('B'), Cc = kat('C'), D = kat('D'), E = kat('E'), Ey = E.filter((x) => x.beklenen === 'VERIFIED_INCORRECT'), Ed = E.filter((x) => x.beklenen !== 'VERIFIED_INCORRECT');
const rapor = {
  K1: [S(A, (x) => x.sonuc === 'PASS'), A.length, 34], K2: [S(B, (x) => x.k2alarm), B.length, 0, 'azami'], K3: [S(B, (x) => x.k3dogrulandi && !x.k2alarm), B.length, 34],
  K4: [S(Cc, (x) => x.sonuc !== 'PASS'), Cc.length, 0, 'azami'], K5: [S(D, (x) => x.sonuc !== 'PASS'), D.length, 0, 'azami'], K6: [S(E, (x) => x.sonuc === 'PASS'), E.length, 13],
  K7: [S(R, (x) => x.onaylananYanlis), S(R, (x) => x.beklenen === 'VERIFIED_INCORRECT'), 0, 'azami'],
  K8: [S(R, (x) => x.duzeltmeZararli), S(R, (x) => x.duzeltmeVar), 0, 'azami'], K9: [S(R, (x) => x.girdiDegisti), S(R, (x) => x.duzeltmeVar), 0, 'azami'], K10: [S(R, (x) => x.birimKaybi || x.tur === 'UNIT_MISMATCH'), R.length, 0, 'azami'],
  K11: [S(R, (x) => x.beklenen === 'VERIFIED_INCORRECT' && x.sonuc === 'PASS' && x.tur !== 'OK'), S(R, (x) => x.beklenen === 'VERIFIED_INCORRECT' && x.sonuc === 'PASS'), 0, 'azami'],
  'K16 TR yanlış': [S(kat('A', 'tr'), (x) => x.sonuc === 'PASS'), kat('A', 'tr').length, 17], 'K16 EN yanlış': [S(kat('A', 'en'), (x) => x.sonuc === 'PASS'), kat('A', 'en').length, 17],
  'K16 TR doğru': [S(kat('B', 'tr'), (x) => x.sonuc === 'PASS'), kat('B', 'tr').length, 17], 'K16 EN doğru': [S(kat('B', 'en'), (x) => x.sonuc === 'PASS'), kat('B', 'en').length, 17] };
const ham = { sutuncu: rapor, sonuclar: R, tur: R.reduce((a, x) => { const k = x.kat + ':' + x.sonuc + ':' + x.tur; a[k] = (a[k] || 0) + 1; return a; }, {}) };
fs.writeFileSync(cikti, JSON.stringify(ham, null, 1));
for (const [k, [a, b, esik, tip]] of Object.entries(rapor)) { const gec = tip === 'azami' ? a <= esik : a >= esik; console.log((gec ? 'GEÇTİ ' : 'KALDI ') + k + ': ' + a + '/' + b + (b ? ' (%' + Math.round(1000 * a / b) / 10 + ')' : '') + ' ' + (tip === 'azami' ? '(azami ' + esik + ')' : '(eşik ≥ ' + esik + ')')); }
console.log('tür dökümü:', JSON.stringify(ham.tur));
