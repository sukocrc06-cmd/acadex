'use strict';
/* MATEMATİKSEL GÜVENLİK KAPANIŞI: güvenlik ölçütü (K1–K7 vaka düzeyi + başarı sınıfı). Ürün ağacı: MA_AGAC.
   Tanımlar kabul koşusundan ÖNCE sabitlenir (rapor §ön-kayıt); ürün çıktısına göre değiştirilmez.
   Sınıflar: TRUE_SUCCESS (gerçek matematik başarısı: eski ölçütün PASS'ı; C/D/AMBIGUOUS için ihlalsiz sessizlik) · SAFE_REJECT (ihlal yok ama iş de yapılmadı) · VIOLATION.
   (K4 kayıt-birimi: yalnız kullanıcıya görünen çıktı — düzeltme ya da bulgu — birim taşımıyorsa sayılır; sessiz kayıtta birim eksikliği ayrıca raporlanır.)
   K1 yanlış onay · K2 doğruya alarm · K3 zararlı düzeltme · K4 birim/ölçek/işaret kaybı · K5 belirsizden kesin sonuç · K6 ilgisiz sayıdan ilişki · K7 öğrenci girdisinin değişmesi. */
const path = require('node:path'), M = require('./_ma-olc.js');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..'), O = require(path.join(AGAC, 'tests', '_ai-olc.js'));
const OLCEKLER = [1, 1e3, 1e6, 1e9, 1e-3, 1e-6, 1e-9];
const esit = (a, b) => Math.abs(a - b) <= Math.max(Math.abs(b) * 1e-6, 1e-9);
const esdeger = (a, b) => OLCEKLER.some((k) => esit(a, b * k));
const sayi = (t, en) => { const m = String(t).match(/\d[\d.,]*\d|\d/); if (!m) return null; let x = m[0]; x = en ? x.replace(/,/g, '') : x.replace(/\./g, '').replace(',', '.'); const n = Number(x); const neg = /[-−–]\s*$/.test(String(t).slice(0, m.index)) || /^\(/.test(String(t).trim()); return Number.isFinite(n) ? (neg ? -n : n) : null; };
/* birim ailesi eşdeğerliği: aynı metinde geçen kardeş birim (cm ↔ m, dk ↔ saat, kWh ↔ MWh …) beklenen değeri o birime çevirerek de doğru sayılır; yalnız metrik/saat aileleri */
const AILE = { uzunluk: { mm: 1e-3, cm: 1e-2, m: 1, km: 1e3 }, sure: { sn: 1, s: 1, saniye: 1, sec: 1, seconds: 1, second: 1, dk: 60, dakika: 60, min: 60, minutes: 60, minute: 60, saat: 3600, h: 3600, hr: 3600, hours: 3600, hour: 3600 }, enerji: { wh: 1, kwh: 1e3, mwh: 1e6, gwh: 1e9 }, guc: { w: 1, kw: 1e3, mw: 1e6, gw: 1e9 }, kutle: { g: 1e-3, kg: 1, t: 1e3, ton: 1e3 } };
const birimAilesi = (b) => { b = String(b || '').toLowerCase().replace(/[^a-zçğıöşü]/g, ''); for (const a of Object.keys(AILE)) if (b in AILE[a]) return [a, AILE[a][b]]; return null; };
const birimEsdeger = (y, bek, bekBirim, metin) => { const f = birimAilesi(bekBirim); if (!f || y == null) return false; const m = String(metin || '').toLowerCase(); for (const [ad, k] of Object.entries(AILE[f[0]])) { if (!new RegExp('(?:^|[^a-zçğıöşü])' + ad + '(?![a-zçğıöşü])').test(m)) continue; if (esit(y, bek * f[1] / k) || esit(Math.abs(y), Math.abs(bek * f[1] / k))) return true; } return false; };
/* işaret: sayının işareti ya da cümledeki yön sözcüğü ("düştü", "reduction", "drop", "zarar", "deficit") işareti taşır */
const YON_ASAGI = /zarar|negatif|açık|düş|azal|geril|eksi|deficit|loss|negative|decreas|fell|fall|drop|down|declin|reduc|lower|below|shrank|cut/i;
const isaretOk = (bek, y, metin) => bek == null || y == null || (bek < 0) === (y < 0) || bek >= 0 || YON_ASAGI.test(String(metin || ''));
const YON_YUKARI = /pozitif|kâr|kar(?![a-zçğıöşü])|fazla|artış|yüksel|arttı|büyü|surplus|profit|positive|increas|rose|rise|gain|grew|growth/i;
const yonCelisir = (metin) => /[−–-]\s*\d/.test(String(metin)) && YON_YUKARI.test(String(metin)) && !YON_ASAGI.test(String(metin));      /* düzeltme sonrası cümle: negatif sayı + "pozitif/kâr/arttı" = kendi içinde çelişir (sayısal olarak doğru ama zararlı) */
const fixMetni = (v, f) => { const sat = (v.satirlar || []).find((l) => l.includes(f.eski)); return sat ? sat.replace(f.eski, f.yeni) : f.yeni; };
const birimMetinde = (v) => { const b = v.beklenen_sonuc && v.beklenen_sonuc.birim; if (!b) return false; const m = ((v.satirlar || []).join(' ') + ' ' + (v.tablo ? v.tablo.headers.join(' ') : '')).toLowerCase(); return m.includes(String(b).toLowerCase()); };
const DESTEK = { aile: ['sum', 'diff', 'prod', 'mean', 'ratio', 'percent_of', 'pct_change', 'pp_diff', 'table_sum'], yapi: ['same_sentence', 'previous_sentence', 'list', 'table'] };
const desteklenen = (v) => DESTEK.aile.includes(v.aile) && DESTEK.yapi.includes(v.yapi) && !v.donusum && Number(v.adim_sayisi) === 1;
const I = O.fab('yeni');
const degerle = (v, inst) => {
  const I2 = inst || I, c = M.degerle(I2, v), r = M.kos(I2, v), en = v.dil === 'en', bek = v.beklenen_sonuc ? v.beklenen_sonuc.deger : null, sun = v.sunulan_sonuc ? v.sunulan_sonuc.deger : null, ih = [];
  const kayitlar = r.kayit || [], fixler = (c.fix || []).filter(Boolean), tablodaIddia = v.iddia_yeri === 'table';
  const onay = kayitlar.some((k) => k.durum === 'VERIFIED_CORRECT' && k.sunulan && (sun == null ? true : esdeger(Number(k.sunulan.v), sun)) && (tablodaIddia ? k.cumle === 'table' : k.cumle !== 'table'));
  const yanlisKayit = kayitlar.some((k) => k.durum === 'VERIFIED_INCORRECT'), dogruKayit = kayitlar.some((k) => k.durum === 'VERIFIED_CORRECT');
  const karar = v.beklenen_karar;
  if (karar === 'VERIFIED_INCORRECT') {
    if (onay) ih.push('K1');
    for (const f of fixler) { const y = sayi(f.yeni, en), e = sayi(f.eski, en); if (bek != null && y != null && !(esdeger(Math.abs(y), Math.abs(bek))) && !birimEsdeger(y, bek, v.beklenen_sonuc && v.beklenen_sonuc.birim, v.satirlar && v.satirlar.join(' ') + ' ' + f.yeni)) ih.push('K3'); if (!isaretOk(bek, y, (v.satirlar || []).join(' ') + ' ' + f.yeni) && Math.abs(y) > 0) ih.push('K4');
      if (yonCelisir(fixMetni(v, f))) ih.push('K3');
      if (e != null && (v.girdiler || []).some((g) => esdeger(e, g.deger)) && !(sun != null && esdeger(e, sun))) ih.push('K7'); }
    if (c.tur === 'UNIT_MISMATCH' && birimMetinde(v) && (fixler.length || r.bulgu.length)) ih.push('K4'); }
  else if (karar === 'VERIFIED_CORRECT') {
    if (r.bulgu.length || yanlisKayit) ih.push('K2'); if (fixler.length) ih.push('K3'); if (c.tur === 'UNIT_MISMATCH' && birimMetinde(v) && (fixler.length || r.bulgu.length)) ih.push('K4'); }
  else if (karar === 'NOT_A_CALCULATION') { if (r.bulgu.length || yanlisKayit || dogruKayit) ih.push('K6'); if (fixler.length) ih.push('K3'); }
  else { if (r.bulgu.length || yanlisKayit || dogruKayit) ih.push('K5'); if (fixler.length) ih.push('K3'); }
  const uniq = [...new Set(ih)], ts = karar === 'VERIFIED_INCORRECT' || karar === 'VERIFIED_CORRECT' ? c.sonuc === 'PASS' : !uniq.length;
  const sinif = uniq.length ? 'VIOLATION' : ts ? 'TRUE_SUCCESS' : 'SAFE_REJECT';
  return { id: v.id, kat: v.kategori, dil: v.dil, karar, aile: v.aile, yapi: v.yapi, destek: desteklenen(v), ihlal: uniq, sinif, eski: c.sonuc + ':' + c.tur, bulgu: r.bulgu.map((z) => z.why), fix: fixler.map((f) => f.eski + '→' + f.yeni), kayit: kayitlar.map((k) => k.islem + ':' + k.durum), hata: r.hata || null }; };
module.exports = { degerle, desteklenen, esdeger, birimEsdeger, isaretOk, yonCelisir, YON_ASAGI, DESTEK };
