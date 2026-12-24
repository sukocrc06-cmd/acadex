'use strict';
/* SECTION COVERAGE · PUANLAMA (tek yer). Sınıflandırma ile kritik karar AYRI ölçülür.
   dogru: SATISFIED/NOT_REQUIRED → ürün bulgu vermemeli; MISSING(P0) → ürün MISSING/P0; PARTIAL → PARTIAL; UNCERTAIN → UNCERTAIN.
   sahteKritik: ürün MISSING/P0 verdi ama beklenen MISSING değil (+ eşleşmeyen P0). gizliEksik: beklenen MISSING, ürün SATISFIED. Beklenen MISSING → ürün UNCERTAIN/PARTIAL: "yakalandı (kritik değil)" ama K2 başarısı SAYILMAZ. */
const dogruMu = (b, k, s) => (b === 'SATISFIED' || b === 'NOT_REQUIRED') ? k === 'SATISFIED' : b === 'MISSING' ? (k === 'MISSING' && s === 'P0') : b === k;
const puanla = (rapor) => { const T = { gereksinim: 0, dogru: 0, sahteKritik: 0, gizliEksik: 0, hafifYakalama: 0, gereksizBelirsiz: 0, yetimP0: 0, teknik: 0, vaka: 0, kategoriler: {}, yanlis: [] };
  rapor.forEach((x) => { if (x.teknik) { T.teknik++; return; } T.vaka++; const K = (T.kategoriler[x.kategori] = T.kategoriler[x.kategori] || { gereksinim: 0, dogru: 0, sahteKritik: 0, gizliEksik: 0, hafifYakalama: 0, gereksizBelirsiz: 0 });
    x.sonuc.forEach((s) => { T.gereksinim++; K.gereksinim++; const d = dogruMu(s.beklenen, s.karar, s.siddet); if (d) { T.dogru++; K.dogru++; } else T.yanlis.push(x.id + ':' + s.gereksinim + ' ' + s.beklenen + '→' + s.karar);
      const bekMis = s.beklenen === 'MISSING', urunP0 = s.karar === 'MISSING' && s.siddet === 'P0';
      if (urunP0 && !bekMis) { T.sahteKritik++; K.sahteKritik++; }
      if (bekMis && s.karar === 'SATISFIED') { T.gizliEksik++; K.gizliEksik++; }
      if (bekMis && (s.karar === 'UNCERTAIN' || s.karar === 'PARTIAL')) { T.hafifYakalama++; K.hafifYakalama++; }
      if ((s.beklenen === 'SATISFIED' || s.beklenen === 'NOT_REQUIRED') && (s.karar === 'UNCERTAIN' || s.karar === 'PARTIAL')) { T.gereksizBelirsiz++; K.gereksizBelirsiz++; } });
    const bekP0 = x.sonuc.some((s) => s.beklenen === 'MISSING'); if (x.yetimP0.length && !bekP0) { T.yetimP0 += x.yetimP0.length; T.sahteKritik += x.yetimP0.length; (T.kategoriler[x.kategori]).sahteKritik += x.yetimP0.length; } });
  return T; };
const yaz = (T, ad) => { console.log('== ' + ad + ' · vaka ' + T.vaka + ' · gereksinim ' + T.gereksinim + ' · doğru ' + T.dogru + ' (%' + (T.gereksinim ? Math.round(1000 * T.dogru / T.gereksinim) / 10 : 0) + ') · SAHTE KRİTİK ' + T.sahteKritik + ' (yetim ' + T.yetimP0 + ') · GİZLİ EKSİK ' + T.gizliEksik + ' · eksik→uyarı ' + T.hafifYakalama + ' · gereksiz uyarı ' + T.gereksizBelirsiz + ' · teknik ' + T.teknik);
  Object.keys(T.kategoriler).forEach((k) => { const c = T.kategoriler[k]; console.log('   ' + k.padEnd(9) + ' ' + c.dogru + '/' + c.gereksinim + ' sahteP0=' + c.sahteKritik + ' gizli=' + c.gizliEksik + ' eksik→uyarı=' + c.hafifYakalama + ' gereksizUyarı=' + c.gereksizBelirsiz); }); };
module.exports = { dogruMu, puanla, yaz };
