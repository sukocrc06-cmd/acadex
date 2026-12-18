/* ==========================================================================
   Acadex SEM · program düzenleyici (sem-program.js), Faz 6+ · 18.12.2026
   AMOS'un Program Editor'ünün (VB.NET/C#) karşılığı: JavaScript betiği. Betik tarayıcıda, AYRI bir Web Worker'da çalışır;
   uygulamanın durumuna, sayfaya (DOM), çerezlere ve ağa erişemez (fetch/XMLHttpRequest/WebSocket/importScripts betikten önce
   kaldırılır). Verinin yalnız bir kopyası gönderilir. Süre sınırı aşılırsa Worker sonlandırılır.
   Betiğe verilen nesne `acx`:
     acx.degiskenler            → veri sütun adları
     acx.veri[ad]               → sütun (sayı ya da null; özet veride yok)
     acx.model(sozdizimi)       → lavaan sözdiziminden model (=~, ~, ~~, := , ~ 1)
     acx.kestir(model, ayar?)   → { chi2, df, p, N, uyum: {cfi, tli, rmsea, srmr, aic, bic, ...}, tahmin: [...], ham }
                                   ayar: { olabilirlik: 'wishart'|'normal', yontem: 'ml'|'gls'|'uls'|'sls'|'adf' }
     acx.fark(kisitli, serbest) → iç içe modeller için χ² fark testi { dchi2, ddf, p }
     acx.yaz(...)               → metin satırı;  acx.tablo(baslik, sutunlar, satirlar) → tablo
   Çıktı (yazılar ve tablolar) uygulamada "Program" kartına eklenebilir; Word/Excel raporuna girer.
   Test: node tests/analiz-sem.js (K bölümü: Worker kodu vm içinde çalıştırılır)
   ========================================================================== */
const PROG = (() => {
  'use strict';
  /* Worker gövdesi: SEMM_KAYNAK + SM_KAYNAK'tan SONRA eklenir */
  const ISCI = `
(() => {
  const yasak = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel'];
  const sayiMi = (x) => typeof x === 'number' && isFinite(x);
  function hazirla(d) {
    const cikti = [], ad = d.veri.ad, ozet = d.veri.ozet || null, veri = {};
    if (!ozet) ad.forEach((a, i) => { veri[a] = d.veri.cols[i].slice(); });
    const yaz = (...x) => { if (cikti.length > 2000) throw new Error('Çıktı sınırı (2000 öğe) aşıldı.'); cikti.push({ tur: 'metin', metin: x.map((v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(3)) : typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' ').slice(0, 2000) }); };
    const tablo = (baslik, sutun, satir) => { if (!Array.isArray(sutun) || !Array.isArray(satir)) throw new Error('acx.tablo(başlık, sütunlar[], satırlar[][]) biçiminde çağırın.'); if (cikti.length > 2000) throw new Error('Çıktı sınırı aşıldı.'); cikti.push({ tur: 'tablo', baslik: String(baslik || ''), sutun: sutun.slice(0, 30).map(String), satir: satir.slice(0, 500).map((r) => (Array.isArray(r) ? r : [r]).slice(0, 30).map((v) => (v === null || v === undefined ? '' : typeof v === 'number' ? (isFinite(v) ? (Number.isInteger(v) ? String(v) : v.toFixed(3)) : '') : String(v).slice(0, 200)))) }); };
    const model = (soz) => { if (typeof soz !== 'string' || !soz.trim()) throw new Error('acx.model sözdizimi (metin) ister.'); const ir = SM.sozdizimiOku(soz, ad), m = SM.derle(ir); const yok = m.gozlenen.filter((g) => !ad.includes(m.veriAdi[g])); if (yok.length) throw new Error('Veride olmayan değişken: ' + yok.join(', ')); return m; };
    const momentOf = (m) => { if (!ozet) { const cols = m.gozlenen.map((g) => veri[m.veriAdi[g]].map((x) => (sayiMi(x) ? x : null))); return { mom: SEMM.momentler(cols), cols }; } const ix = m.gozlenen.map((g) => ozet.ad.indexOf(m.veriAdi[g])); return { mom: { N: ozet.N, kare: ix.map((i) => ix.map((j) => ozet.S[i][j] * (ozet.N - 1))), dusen: 0, ort: null }, cols: null }; };
    const kestir = (m, ayar = {}) => { if (!m || !m.gozlenen) throw new Error('acx.kestir ilk argüman olarak acx.model(...) sonucunu ister.'); const { mom, cols } = momentOf(m), lik = ayar.olabilirlik === 'normal' ? 'normal' : ayar.olabilirlik === 'wishart' ? 'wishart' : d.olabilirlik === 'normal' ? 'normal' : 'wishart', y = ayar.yontem || 'ml';
      if (y === 'adf' && !cols) throw new Error('ADF ham veri ister.');
      const r = y === 'ml' ? SEMM.kestir(m, mom, { olabilirlik: lik }) : SEMM.kestirYontem(m, mom, { yontem: y, cols, olabilirlik: lik });
      const u = r.uyum || {};
      return { chi2: r.chi2, df: r.df, p: r.p !== undefined ? r.p : u.p, N: r.N, yakinsadi: r.yakinsadi, uyum: { cfi: u.cfi, tli: u.tli, rmsea: u.rmsea, rmseaLo: u.rmseaLo, rmseaHi: u.rmseaHi, srmr: u.srmr, gfi: u.gfi, agfi: u.agfi, aic: u.aic, bic: u.bicLL, ecvi: u.ecvi }, tahmin: (r.satir || []).filter((s) => !(s.tur === 'yol' && m.hata && m.hata[s.k])).map((s) => ({ tur: s.tur, h: s.h, k: s.k, deger: s.deger, se: s.se, z: s.z, p: s.p, std: s.std, sabit: s.sabit, etiket: s.etiket })), uyari: (r.uyari || []).map((w) => w.metin), ham: r }; };
    const fark = (a, b) => { if (!a || !b || a.df == null || b.df == null) throw new Error('acx.fark iki kestirim sonucu ister.'); const [k, s] = a.df >= b.df ? [a, b] : [b, a], dchi2 = k.chi2 - s.chi2, ddf = k.df - s.df; return { dchi2, ddf, p: ddf > 0 ? 1 - SEMM.pchisq(Math.max(0, dchi2), ddf) : null }; };
    return { cikti, acx: Object.freeze({ degiskenler: ad.slice(), veri: Object.freeze(veri), ozet: !!ozet, N: ozet ? ozet.N : (d.veri.cols[0] || []).length, model, kestir, fark, yaz, tablo }) };
  }
  function calistir(d) { const t0 = Date.now(), { cikti, acx } = hazirla(d); let hata = null;
    try { const golge = yasak.map(() => undefined); const f = new Function('acx', 'console', ...yasak, '"use strict";\\n' + d.kod); f(acx, { log: acx.yaz }, ...golge); }
    catch (e) { const st = String((e && e.stack) || ''), m = st.match(/<anonymous>:(\\d+)/); hata = (e && e.message ? e.message : String(e)) + (m ? ' (satır ' + Math.max(1, +m[1] - 3) + ')' : ''); }
    return { cikti, hata, ms: Date.now() - t0 }; }
  self.PROG_CALISTIR = calistir;
  if (typeof onmessage !== 'undefined' || typeof postMessage === 'function') self.onmessage = (e) => { for (const k of yasak) { try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (_) {} } postMessage(calistir(e.data)); };
})();`;
  const ORNEK_PROG = {
    faktor: { ad: 'Tek faktör mü, üç faktör mü? (iç içe model karşılaştırması)', kod: `// Holzinger-Swineford örneğiyle çalışır (Dosya › Örnek veri).
const tek = acx.kestir(acx.model('g =~ x1 + x2 + x3 + x4 + x5 + x6 + x7 + x8 + x9'));
const uc = acx.kestir(acx.model('gorsel =~ x1 + x2 + x3\\nsozel =~ x4 + x5 + x6\\nhiz =~ x7 + x8 + x9'));
acx.tablo('Model uyumu', ['Model', 'χ²', 'sd', 'CFI', 'RMSEA', 'AIC'], [
  ['Tek faktör', tek.chi2, tek.df, tek.uyum.cfi, tek.uyum.rmsea, tek.uyum.aic],
  ['Üç faktör', uc.chi2, uc.df, uc.uyum.cfi, uc.uyum.rmsea, uc.uyum.aic],
]);
const f = acx.fark(tek, uc);
acx.yaz('χ² farkı =', f.dchi2, '; sd =', f.ddf, '; p', f.p < .001 ? '< .001' : '= ' + f.p.toFixed(3));` },
    dongu: { ad: 'Her göstergeyi sırayla çıkar (döngü)', kod: `// Bir göstergeyi çıkarınca uyum nasıl değişiyor?
const faktor = { gorsel: ['x1', 'x2', 'x3'], sozel: ['x4', 'x5', 'x6'], hiz: ['x7', 'x8', 'x9'] };
const yaz = (f) => Object.entries(f).map(([g, x]) => g + ' =~ ' + x.join(' + ')).join('\\n');
const satir = [];
for (const [g, xs] of Object.entries(faktor)) for (const x of xs) {
  const f2 = JSON.parse(JSON.stringify(faktor)); f2[g] = f2[g].filter((v) => v !== x);
  const r = acx.kestir(acx.model(yaz(f2)));
  satir.push([x + ' çıkarıldı', r.chi2, r.df, r.uyum.cfi, r.uyum.rmsea]);
}
acx.tablo('Gösterge çıkarma analizi', ['Model', 'χ²', 'sd', 'CFI', 'RMSEA'], satir);` },
    esit: { ad: 'Yük eşitliği testi (etiketlerle)', kod: `const serbest = acx.kestir(acx.model('sozel =~ x4 + x5 + x6'));
const esit = acx.kestir(acx.model('sozel =~ x4 + a*x5 + a*x6'));
const f = acx.fark(esit, serbest);
acx.yaz('x5 ve x6 yükleri eşit mi? Δχ²(' + f.ddf + ') =', f.dchi2, '; p', f.p < .001 ? '< .001' : '= ' + f.p.toFixed(3));
acx.tablo('Serbest model yükleri', ['Yol', 'Tahmin', 'S.H.', 'Std.'], serbest.tahmin.filter((t) => t.tur === 'yol').map((t) => [t.h + ' ← ' + t.k, t.deger, t.se, t.std]));` },
  };
  return { ISCI, ORNEK_PROG };
})();
if (typeof module !== 'undefined') module.exports = PROG;
