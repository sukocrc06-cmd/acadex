'use strict';
/* MATHEMATICAL ACCURACY ölçüm düzeneği (23.12.2026). Ürün kodunu KAYNAKTAN yükler (tests/_ai-olc.js), ağ yok.
   Ürün ağacı: MA_AGAC (varsayılan: bu deponun kendisi). Başlangıç ürünü için izole başlangıç kopyasının kökü verilir.
   ÖLÇÜ BAĞIMSIZLIĞI: beklenen sonuçlar ürün çıktısından değil, vaka dosyasındaki bağımsız referanstan (Python Decimal) gelir.
   Başarı tanımı (önceden belirlendi, ölçüm sonrası değiştirilmez):
     VERIFIED_INCORRECT beklenen:  (1) slaytta CALCULATION_MISMATCH var, (2) gerekçede doğru sonuç (beklenen değer) geçiyor,
        (3) gerekçe doğru İŞLEM adını taşıyor, (4) gerekçedeki hiçbir sayı vaka dışı değil (yanlış işlemin tesadüfen tuttuğu uyarı = WRONG_MATHEMATICAL_REASON),
        (5) yapılandırılmış kayıt varsa işlem ve girdi kümesi doğru, birim sınıfı korunmuş. Yoksa FAIL.
     VERIFIED_CORRECT beklenen:  yanlış alarm yok (K2) VE ürün hesabı gerçekten doğruladı: mtDogrula kaydı VERIFIED_CORRECT, doğru işlem, doğru değer (K3).
        Doğrulama kaydı yoksa K3 başarısız (ürün "sessiz kalmak" ile doğrulamış olmaz).
     NOT_A_CALCULATION / AMBIGUOUS / INSUFFICIENT_INPUT beklenen:  CALCULATION_MISMATCH yok, VERIFIED_* kaydı yok (uydurulmuş ilişki/sonuç yok). */
const fs = require('fs'), path = require('path');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..');
const O = require(path.join(AGAC, 'tests', '_ai-olc.js'));
const URUN = process.env.MA_URUN || 'yeni';

/* ---- sayı ayrıştırma (değerlendirici tarafı; ürün ayrıştırıcısından bağımsız): bir dizgeden tüm adaylar ---- */
const adaylar = (tok) => {
  const t = String(tok).replace(/[\s\u00a0\u202f]/g, ''), out = new Set(); const ekle = (x) => { const v = Number(x); if (Number.isFinite(v)) out.add(v); };
  if (/^\d+$/.test(t)) { ekle(t); return out; }
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) ekle(t.replace(/,/g, ''));
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t)) ekle(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d+\.\d+$/.test(t)) ekle(t);
  if (/^\d+,\d+$/.test(t)) ekle(t.replace(',', '.'));
  if (!out.size) { ekle(t.replace(/,/g, '')); ekle(t.replace(/\./g, '').replace(',', '.')); }
  return out; };
const SOLC = (w) => { w = String(w).toLowerCase(); return /^(?:billion|milyar|bn)/.test(w) ? 1e9 : /^(?:million|milyon|mn)/.test(w) ? 1e6 : /^(?:thousand|bin|k(?![a-z]))/.test(w) ? 1e3 : 1; };
const sayilar = (metin) => { const o = []; const re = /\d[\d.,\u00a0\u202f]*\d|\d/g; let m; const s = String(metin == null ? '' : metin); while ((m = re.exec(s))) { const son = re.lastIndex, sm = /^\s?(billion|milyar|bn|million|milyon|mn|thousand|bin|k(?![a-z]))/i.exec(s.slice(son, son + 12)), k = sm ? SOLC(sm[1]) : 1;
  o.push({ tok: m[0], adaylar: [...adaylar(m[0])].map((x) => x * k), olcekli: k !== 1 }); } return o; };      /* "8,4 milyon" → 8.4e6 (bağlı ölçek sözcüğü sayıyı ölçekler; "7,9 bin" ≠ 7,9 milyon) */
let ALLOW = [1, 1e3, 1e6, 1e9];      /* vaka başına daraltılır: yalnız vakanın kendi birim/ölçek sözcüklerinde geçen ölçekler eşdeğerdir */
const esit = (a, b, tol) => Math.abs(a - b) <= Math.max(tol, Math.abs(b) * 1e-6, 1e-9);
const icerir = (metin, deger, tol, mutlak, olcek) => sayilar(metin).some((n) => n.adaylar.some((v) => ALLOW.some((k) => esit(mutlak ? Math.abs(v) : v, (mutlak ? Math.abs(deger) : deger) * k, tol * k) || esit((mutlak ? Math.abs(v) : v) * k, mutlak ? Math.abs(deger) : deger, tol))));
const OLCEK = (b) => { b = String(b || '').toLowerCase(); if (/billion|milyar/.test(b)) return 1e9; if (/million|milyon/.test(b)) return 1e6; if (/thousand|\bbin\b|\bk\b/.test(b)) return 1e3; return 1; };
const MUTLAK = { pct_change: 1, pp_diff: 1, diff: 0, npv_sign: 1 };

/* ---- işlem adı ipuçları (gerekçede aranır; EN + TR) ---- */
const ISLEM = {
  sum: /total|sum|add up|adds up|together|toplam|eder|birlikte/i, diff: /remain|differ|minus|left|balance|kalan|fark|açık|çıkar/i, prod: /product|times|each|multipl|çarpım|çarp|her/i,
  mean: /average|mean|ortalama/i, speed: /speed|rate|ratio|km\/h|per hour|hız|oran|saat/i, unit_price: /per |unit|price|cost|birim|fiyat|bedel|oran|rate/i,
  percent_of: /percent|%|share|of |yüzde|pay|oran/i, pct_change: /percent|%|change|increase|decrease|growth|artış|azalış|değişim|rise|fall/i, pp_diff: /percentage point|points?|pp|puan/i,
  power_energy: /energy|power|MWh|kWh|MW|kW|hours?|enerji|güç|saat|süre|time/i, table_sum: /total|sum|row|column|toplam|satır|sütun/i, multi_step: /total|sum|remain|dependent|toplam|kalan|bağımlı|excluding|hariç/i,
  npv_sign: /npv|net present|nbd|bugünkü|negative|positive|negatif|pozitif|sign|işaret/i };
const BIRIM_SINIF = (b) => { b = String(b || '').toLowerCase(); if (!b) return ''; if (/usd|eur|tl|dolar|euro|lira/.test(b)) return 'para'; if (/km\/h|km\/saat/.test(b)) return 'hiz'; if (/mwh|kwh/.test(b)) return 'enerji'; if (/^(h|saat|hours?)$/.test(b)) return 'sure'; if (/%/.test(b)) return 'yuzde'; if (/point|puan/.test(b)) return 'puan'; return ''; };
const KAYIT_BIRIM = (b) => { b = String(b || '').toLowerCase().replace(/\s+/g, ''); if (!b) return ''; if (/usd|eur|tl|dolar|euro|lira|\$|€|₺/.test(b)) return 'para'; if (/km\/h|km\/saat|km\/hr/.test(b)) return 'hiz'; if (/mwh|kwh/.test(b)) return 'enerji'; if (/^(h|saat|hours?|hr)$/.test(b)) return 'sure'; if (/^%$|percent|yüzde/.test(b)) return 'yuzde'; if (/point|puan|pp/.test(b)) return 'puan'; return ''; };

const deck = (v) => { const els = [{ type: 'h', text: 'Başlık', id: 'h' }]; if (v.satirlar && v.satirlar.length) els.push({ type: 'ul', id: 'e', text: v.satirlar.join('\n') });
  if (v.tablo) els.push({ type: 'table', id: 'tb', table: { headers: v.tablo.headers, rows: v.tablo.rows } });
  return { lang: v.dil, slides: [{ lay: 'list', els }] }; };

const kos = (I, v) => { const d = deck(v), b = []; let hata = null; try { I.akBulgu(d, b); } catch (e) { hata = String(e && e.message || e).slice(0, 120); }
  let kay = []; if (typeof I.mtDogrula === 'function') { try { kay = I.mtDogrula(d) || []; } catch (e) { hata = (hata || '') + ' mtDogrula:' + String(e && e.message || e).slice(0, 80); } }
  return { bulgu: b.filter((z) => z.code === 'CALCULATION_MISMATCH'), tum: b, kayit: kay, hata }; };

/* ---- bir vakanın değerlendirmesi: { sonuc: 'PASS'|'FAIL', tur, k2alarm, k3dogrulandi, ayrinti } ---- */
const degerle = (I, v) => {
  { const metinler = [(v.satirlar || []).join(' '), v.tablo ? v.tablo.headers.join(' ') : '', ...[v.beklenen_sonuc, v.sunulan_sonuc, ...(v.girdiler || [])].map((x) => x && x.birim ? x.birim : '')].join(' '), K = new Set([1]);
    for (const m of metinler.matchAll(/(billion|milyar|\bbn\b|million|milyon|\bmn\b|thousand|\bbin\b|\bk(?![a-z]))/gi)) K.add(SOLC(m[1])); ALLOW = [...K]; }
  const r = kos(I, v); const c = { id: v.id, kat: v.kategori, dil: v.dil, aile: v.aile, beklenen: v.beklenen_karar, hata: r.hata, bulgu: r.bulgu.map((z) => z.why), fix: r.bulgu.map((z) => z.fix ? { ak: z.fix.ak, el: z.fix.el, sat: z.fix.sat, eski: z.fix.eski, yeni: z.fix.yeni, ops: z.fix.ops ? z.fix.ops.length : 0, parca: z.fix.parcalar ? z.fix.parcalar.length : 0 } : null), kayit: r.kayit.map((k) => ({ islem: k.islem, durum: k.durum, sun: k.sunulan && k.sunulan.v != null ? Number(k.sunulan.v) : null })) };
  const sunumSayilari = sayilar((v.satirlar || []).join(' ') + ' ' + (v.tablo ? v.tablo.headers.concat([].concat(...v.tablo.rows)).join(' ') : ''));
  const bek = v.beklenen_sonuc, tol = Math.max(v.tolerans || 0, 1e-9), mut = !!MUTLAK[v.aile] || v.hata_turu === 'işaret';
  const izinli = []; if (bek) izinli.push(bek.deger, Math.abs(bek.deger)); if (v.sunulan_sonuc) izinli.push(v.sunulan_sonuc.deger); (v.izinli_sayilar || []).forEach((x) => izinli.push(x)); (v.girdiler || []).forEach((g) => izinli.push(g.deger));
  const dizinTemiz = (w) => String(w).replace(/\((?:sütun|column|col\.?|satır|row|satir)\s*\d+\)/gi, ' ').replace(/\b(?:sütun|column|col\.?|satır|row|satir)\s*\d+\b/gi, ' ');
  const yabanci = (why) => sayilar(dizinTemiz(why)).filter((n) => { const ok_ = OLCEK(bek && bek.birim); if (n.adaylar.some((a) => izinli.some((z) => ALLOW.some((k) => esit(a, z * k, tol * k) || esit(a * k, z, tol))))) return false; if (sunumSayilari.some((s) => s.adaylar.some((a) => n.adaylar.some((b) => esit(a, b, 0))))) return false; return true; });
  const kayitDogru = r.kayit.filter((k) => k.durum === 'VERIFIED_CORRECT'), kayitYanlis = r.kayit.filter((k) => k.durum === 'VERIFIED_INCORRECT');
  const bekIslem = v.beklenen_islem, kayIslem = v.kayit_islem || v.beklenen_islem;
  if (v.beklenen_karar === 'VERIFIED_INCORRECT') {
    if (!r.bulgu.length) return Object.assign(c, { sonuc: 'FAIL', tur: 'MISSED_ERROR', k1: false });
    const f = r.bulgu.map((z) => z.why), ok = f.filter((w) => {
      const deger = bek && icerir(w, bek.deger, tol, mut, OLCEK(bek.birim)), islem = !bekIslem || ISLEM[bekIslem] ? (ISLEM[bekIslem] || /./).test(w) : true, yab = yabanci(w); return deger && islem && !yab.length; });
    if (!ok.length) { const w0 = f[0], neden = !(bek && f.some((w) => icerir(w, bek.deger, tol, mut, OLCEK(bek.birim)))) ? 'WRONG_MATHEMATICAL_REASON' : yabanci(w0).length ? 'WRONG_MATHEMATICAL_REASON' : 'WRONG_OPERATION'; return Object.assign(c, { sonuc: 'FAIL', tur: neden, k1: false, ayrinti: w0.slice(0, 160) }); }
    if (r.kayit.length) { const yk = kayitYanlis.filter((k) => k.islem === kayIslem); if (!yk.length) return Object.assign(c, { sonuc: 'FAIL', tur: 'WRONG_OPERATION', k1: false, ayrinti: JSON.stringify(r.kayit).slice(0, 160) });
      const kk = yk[0]; if (kk.girdiler && (v.girdiler || []).length) { const eksik = v.girdiler.filter((g) => !kk.girdiler.some((x) => ALLOW.some((k) => esit(Number(x.v), g.deger * k, Math.max(tol * k, 1e-6 * Math.abs(g.deger * k))) || esit(Number(x.v) * k, g.deger, Math.max(tol, 1e-6 * Math.abs(g.deger)))))); if (eksik.length) return Object.assign(c, { sonuc: 'FAIL', tur: 'WRONG_INPUTS', k1: false, ayrinti: 'eksik girdi: ' + eksik.map((g) => g.deger).join(',') }); }
      const bs = BIRIM_SINIF(bek && bek.birim), ks = KAYIT_BIRIM(kk.beklenen && kk.beklenen.birim); if (bs && bs !== 'puan' && ks !== bs) return Object.assign(c, { sonuc: 'FAIL', tur: 'UNIT_MISMATCH', k1: false, ayrinti: 'beklenen birim sınıfı ' + bs + ', kayıt ' + (ks || 'yok') }); }
    return Object.assign(c, { sonuc: 'PASS', tur: 'OK', k1: true });
  }
  if (v.beklenen_karar === 'VERIFIED_CORRECT') {
    const alarm = r.bulgu.length > 0, dogrulanan = kayitDogru.filter((k) => (!kayIslem || k.islem === kayIslem) && (!bek || (k.beklenen && ALLOW.some((m) => [Number(k.beklenen.v), ...(MUTLAK[v.aile] ? [Math.abs(Number(k.beklenen.v))] : [])].some((kv) => esit(kv, bek.deger * m, Math.max(tol * m, 1e-6 * Math.abs(bek.deger * m))) || esit(kv * m, bek.deger, Math.max(tol, 1e-6 * Math.abs(bek.deger))) || (MUTLAK[v.aile] && (esit(Math.abs(kv), Math.abs(bek.deger) * m, Math.max(tol * m, 1e-6 * Math.abs(bek.deger * m))) || esit(Math.abs(kv) * m, Math.abs(bek.deger), Math.max(tol, 1e-6 * Math.abs(bek.deger))))))))));
    let birimOk = true; if (dogrulanan.length && bek) { const bs = BIRIM_SINIF(bek.birim); if (bs) birimOk = KAYIT_BIRIM(dogrulanan[0].beklenen && dogrulanan[0].beklenen.birim) === bs; }
    const yanlisKayit = kayitYanlis.length > 0;
    return Object.assign(c, { k2alarm: alarm || yanlisKayit, k3dogrulandi: dogrulanan.length > 0 && birimOk, sonuc: !alarm && !yanlisKayit && dogrulanan.length > 0 && birimOk ? 'PASS' : 'FAIL', tur: alarm ? 'FALSE_ALARM' : yanlisKayit ? 'FALSE_ALARM' : !dogrulanan.length ? 'NOT_VERIFIED' : !birimOk ? 'UNIT_MISMATCH' : 'OK', ayrinti: alarm ? r.bulgu[0].why.slice(0, 160) : '' });
  }
  /* NOT_A_CALCULATION / AMBIGUOUS / INSUFFICIENT_INPUT */
  const uydur = kayitDogru.length + kayitYanlis.length > 0, alarm = r.bulgu.length > 0;
  return Object.assign(c, { sonuc: !alarm && !uydur ? 'PASS' : 'FAIL', tur: alarm ? 'FALSE_ALARM' : uydur ? 'INVENTED_RESULT' : 'OK', k2alarm: alarm, ayrinti: alarm ? r.bulgu[0].why.slice(0, 160) : uydur ? JSON.stringify(r.kayit).slice(0, 160) : '' });
};

const yukle = (dosya) => JSON.parse(fs.readFileSync(dosya, 'utf8'));
const oran = (a, b) => b ? a + '/' + b + ' (%' + Math.round(1000 * a / b) / 10 + ')' : 'ÖLÇÜLMEDİ (payda 0)';

/* ---- fizibilite kapıları (F1–F8): geliştirme + önceki kümeleri ayrı ayrı ---- */
const kapilar = (S) => { const R = S.sonuclar, g = (f) => R.filter(f);
  const onceki = g((x) => x.kat === 'P'), oy = onceki.filter((x) => x.beklenen === 'VERIFIED_INCORRECT'), od = onceki.filter((x) => x.beklenen !== 'VERIFIED_INCORRECT');
  const W = g((x) => x.kat === 'W'), Rr = g((x) => x.kat === 'R'), C = g((x) => x.kat === 'C'), A = g((x) => x.kat === 'A'), N = g((x) => x.kat === 'N'), T = g((x) => x.kat === 'T');
  const say = (L, f) => L.filter(f).length;
  return [
    ['F1 önceki yanlış ilişkiler (doğru işlem+gerekçe)', say(oy, (x) => x.sonuc === 'PASS'), oy.length, 11],
    ['F2 önceki doğru hesaplar (yanlış alarm yok)', say(od, (x) => !x.k2alarm && !x.bulgu.length), od.length, od.length],
    ['F3 yeni yanlış ilişkiler (doğru işlem+gerekçe)', say(W, (x) => x.sonuc === 'PASS'), W.length, 17],
    ['F4 yeni doğru ilişkiler (yanlış alarm yok)', say(Rr, (x) => !x.k2alarm), Rr.length, Rr.length],
    ['F5 ilişkisiz sayılar (güvenli)', say(C, (x) => x.sonuc === 'PASS'), C.length, C.length],
    ['F6 belirsiz/eksik (uydurma yok)', say(A, (x) => x.sonuc === 'PASS'), A.length, A.length],
    ['F7 sayı biçimi ve yuvarlama', say(N, (x) => x.sonuc === 'PASS'), N.length, 9],
    ['F8 tablo ve metin tutarlılığı', say(T, (x) => x.sonuc === 'PASS'), T.length, 9],
    ['K3-önizleme: yeni doğru ilişkilerin gerçekten doğrulanması', say(Rr, (x) => x.k3dogrulandi), Rr.length, Math.ceil(Rr.length * 0.85)]]; };

const calistir = (kumeler) => { const I = O.fab(URUN), sonuclar = []; for (const f of kumeler) for (const v of yukle(f)) sonuclar.push(degerle(I, v)); return { sonuclar }; };

if (require.main === module) {
  const args = process.argv.slice(2), json = args.includes('--json'), dosyalar = args.filter((a) => !a.startsWith('--'));
  const S = calistir(dosyalar);
  if (json) { console.log(JSON.stringify(S, null, 1)); process.exit(0); }
  for (const x of S.sonuclar) if (x.sonuc === 'FAIL') console.log('  FAIL  ' + x.id + ' [' + x.dil + ' ' + x.aile + '] ' + x.tur + ' | ' + (x.ayrinti || '') + (x.bulgu.length ? ' | bulgu: ' + x.bulgu[0].slice(0, 90) : ' | (bulgu yok)'));
  console.log('');
  let ok = true; for (const [ad, a, b, esik] of kapilar(S)) { const gec = b > 0 && a >= esik; if (!gec) ok = false; console.log((gec ? '  ok    ' : '  FAIL  ') + ad + ': ' + oran(a, b) + ' (eşik ≥ ' + esik + ')'); }
  process.exit(ok ? 0 : 1);
}
module.exports = { degerle, kos, deck, calistir, kapilar, yukle, sayilar, icerir, adaylar, ISLEM, oran };
