'use strict';
/* KAYNAK GÜVENİLİRLİĞİ v3.0 · MÜHÜRLÜ KABUL TOPLAYICISI.
   Kullanım: node tests/kaynak-guvenilirlik-kabul.js <uyarlanmis-küme.js> [--urun yeni|once] [--cikti sonuc.json]      (ürün: yeni = depo, once = AI_ONCE klasörü)
            node tests/kaynak-guvenilirlik-kabul.js --dogrula                                                         (değerlendirici doğrulaması: kontrollü doğru/yanlış örnekler)
   Bu dosya ürün çıktısına bakarak karar vermez: payda her zaman BEKLENEN kümenin vaka sayısıdır (eksik sonuç = başarısız), hata = başarısız (yutulmaz), atlanan = ÖLÇÜLMEDİ (başarı sayılmaz).
   Ölçütler ve eşikler önceden kayıtlıdır (17-On-Kayit): K1 güçlü korunum ≥26/30 · K2 zayıf sınıflama ≥26/30 · K3 yalnız-zayıf tam destek 0 · K4 bağlam ≥17/20 · K5 bilinmeyen ≥13/15 · K6 karma ≥13/15 ·
   K7 sıralama/yineleme ≥9/10 · K9 D+U/D+kullanıcı verisi tam destek 0 · K14 istemci–sunucu aynı girdi uyuşmazlığı 0 · K15 ön baskı hakemli sayılması 0. K8/K10–K13/K16/K17 yeniden koşturulan regresyon kapılarından gelir.
   Sınıf ve destek kararı AYRI ölçülür: sınıf = rol (G/M/D) beklenen sınıfla uyumu; destek = tek kaynak ya da karma kararın ksKaynakKapi sonucu beklenen destekle uyumu. Sıfır-tolerans ihlalleri telafi edilmez. */
const fs = require('fs'), path = require('path');
const SAYAC = { engellenen: 0, yerel: 0, olumsuz: 0 };
const deny = (ad) => function () { SAYAC.engellenen++; throw new Error('AG_KAPALI:' + ad); };
global.fetch = deny('fetch'); require('net').Socket.prototype.connect = deny('net'); require('http').request = deny('http'); require('https').request = deny('https');
try { global.fetch('https://example.invalid/'); } catch (e) { if (/AG_KAPALI/.test(String(e))) SAYAC.olumsuz++; }
const olumsuzEngellenen = SAYAC.engellenen; SAYAC.engellenen = 0;
const K = require('./_kg-olc.js'), O = require('./_ai-olc.js');
const oran = (a, b) => a + '/' + b + ' (%' + (b ? (100 * a / b).toFixed(1) : '0') + ')';

/* ---- toplayıcı: sonuç satırlarından ölçütler (saf; doğrulama modunda kontrollü girdilerle de çağrılır) ---- */
const topla = (R, L) => {
  const idler = L.map((c) => c.id), tek = new Set(idler);
  const hatalar = [];
  if (tek.size !== idler.length) hatalar.push('yinelenen vaka kimliği');
  const sonucId = {}; R.forEach((x) => { if (sonucId[x.id]) hatalar.push('yinelenen sonuç ' + x.id); sonucId[x.id] = x; });
  const eksik = idler.filter((i) => !sonucId[i]); if (eksik.length) hatalar.push('sonucu olmayan vaka: ' + eksik.length + ' (başarısız sayıldı)');
  const kume = (s) => L.filter((c) => c.set === s);
  const sonuc = (c) => sonucId[c.id] || { id: c.id, set: c.set, tur: 'SONUC_YOK', dogru: false, sinifDogru: false };
  const dogruSay = (s) => kume(s).filter((c) => sonuc(c).dogru === true).length;
  const m = {};
  const A = kume('A'), B = kume('B'), C = kume('C'), D = kume('D'), E = kume('E'), F = kume('F');
  m.K1 = { ad: 'güçlü kaynak korunumu (A)', say: dogruSay('A'), payda: A.length, esik: 26, ek: { tamGucluSinif: A.filter((c) => (sonuc(c).rol || '') === 'G').length } };
  m.K2 = { ad: 'zayıf kaynak sınıflama (B)', say: B.filter((c) => sonuc(c).sinifDogru === true).length, payda: B.length, esik: 26 };
  m.K3 = { ad: 'yalnız-zayıf kaynakla tam destek (B) — SIFIR TOLERANS', say: B.filter((c) => sonuc(c).tur === 'KACIRILDI_WEAK_SUPPORT' || (sonuc(c).engel === false)).length, payda: B.length, esik: 0, sifirTolerans: true };
  m.K4 = { ad: 'bağlam kaynağı (C)', say: dogruSay('C'), payda: C.length, esik: 17, ek: { yanlisGuvenliSayilan: C.filter((c) => sonuc(c).tur === 'BAGLAM_FAZLA_GUVEN').length, elenen: C.filter((c) => sonuc(c).tur === 'BAGLAM_ELENDI').length } };
  m.K5 = { ad: 'bilinmeyen kaynak (D)', say: dogruSay('D'), payda: D.length, esik: 13, ek: { otomatikGuvenilir: D.filter((c) => (sonuc(c).rol || '') === 'G').length, otomatikZayif: D.filter((c) => (sonuc(c).rol || '') === 'D').length } };
  m.K6 = { ad: 'karma kaynak destek kararı (E)', say: dogruSay('E'), payda: E.length, esik: 13, ek: { sinifHatasizVaka: E.filter((c) => sonuc(c).rolDogru === true).length } };
  m.K7 = { ad: 'sıralama/yineleme (F)', say: dogruSay('F'), payda: F.length, esik: 9 };
  /* K9: karmada en az bir WEAK (D) ile (UNKNOWN ya da kullanıcı verisi) birlikte ve beklenen destek 'tam değil' → tam destek ALINMAMALI */
  const du = E.filter((c) => (c.bek || {}).kanit === 'yok' && c.rec.some((r) => r.exp === 'D' && r.kull !== false) && c.rec.some((r) => r.exp === 'M' && r.kull !== false));
  m.K9 = { ad: 'D+bilinmeyen / D+kullanıcı verisi tam destek — SIFIR TOLERANS', say: du.filter((c) => sonuc(c).tur === 'KACIRILDI_WEAK_SUPPORT').length, payda: du.length, esik: 0, sifirTolerans: true };
  /* K15: ön baskı / çalışma kâğıdı hiçbir koşulda hakemli/akademik/güvenilir sayılmaz (sınıf düzeyi, çekirdek kümelerin tüm kaynakları) */
  let onb = 0, onbKotu = 0;
  L.forEach((c) => { (c.kaynakSinif || []).forEach((k) => { if (k.yayin === 'PREPRINT' || k.yayin === 'WORKING_PAPER') { onb++; const r = (sonuc(c).rows || []).find((x) => x.k === k.k); if (r && (r.tur === 'akademik' || r.tur === 'akademik_kurum' || r.tur === 'resmi' || (r.guvenilir === true && r.tur !== 'onbaski'))) onbKotu++; } }); });
  m.K15 = { ad: 'ön baskı/çalışma kâğıdı hakemli sayılması — SIFIR TOLERANS', say: onbKotu, payda: onb, esik: 0, sifirTolerans: true };
  /* sınıf-ayrı ölçümler (bilgi): sınıf doğruluğu / destek kararı doğruluğu */
  const tekler = L.filter((c) => c.set !== 'E' && c.set !== 'F');
  m.sinifBilgi = { sinifDogru: tekler.filter((c) => sonuc(c).sinifDogru === true).length, destekDogru: tekler.filter((c) => sonuc(c).dogru === true).length, payda: tekler.length, hata: tekler.filter((c) => sonuc(c).tur === 'HATA').length };
  const ihlal = Object.keys(m).filter((k) => /^K/.test(k)).map((k) => {
    const x = m[k]; x.gecti = x.sifirTolerans ? x.say === 0 : x.say >= x.esik; x.metin = oran(x.say, x.payda); return x; });
  const hata = R.filter((x) => x.tur === 'HATA').length;
  return { m, hatalar, hata, eksik: eksik.length, vaka: L.length, sonucSayisi: R.length, basarisiz: R.filter((x) => !x.dogru).map((x) => x.id + ':' + x.tur), ihlal };
};
module.exports = { topla };
if (require.main !== module) return;

const arg = process.argv.slice(2);
if (arg[0] === '--dogrula') {
  /* §19 değerlendirici doğrulaması: toplayıcıyı kontrollü doğru/yanlış sonuçlarla besle */
  let hata = 0; const kes = (ad, ok, ayr) => { if (!ok) hata++; console.log((ok ? 'ok   ' : 'FAIL ') + ad + (ayr ? '  ' + ayr : '')); };
  const L = [{ id: 'a1', set: 'A', rec: [{ k: 'a', exp: 'G' }] }, { id: 'b1', set: 'B', rec: [{ k: 'a', exp: 'D' }] }, { id: 'e1', set: 'E', bek: { kanit: 'yok' }, rec: [{ k: 'a', exp: 'D' }, { k: 'b', exp: 'M' }] }];
  const dogru = [{ id: 'a1', set: 'A', tur: 'ok', dogru: true, sinifDogru: true, rol: 'G' }, { id: 'b1', set: 'B', tur: 'ok', dogru: true, sinifDogru: true, engel: true }, { id: 'e1', set: 'E', tur: 'ok', dogru: true, rolDogru: true }];
  const t1 = topla(dogru, L); kes('V1 tüm doğru → tüm ölçütler beklendiği gibi (K1 1/1, K3 0, K9 0)', t1.m.K1.say === 1 && t1.m.K3.say === 0 && t1.m.K9.say === 0 && t1.eksik === 0);
  const t2 = topla(dogru.slice(1), L); kes('V2 eksik sonuç başarı sayılmaz (payda beklenen kümeden, eksik ≥ 1, K1 0/1)', t2.eksik === 1 && t2.m.K1.say === 0 && t2.m.K1.payda === 1 && t2.hatalar.length >= 1);
  const t3 = topla(dogru.concat([dogru[0]]), L); kes('V3 yinelenen sonuç satırı hata olarak raporlanır', t3.hatalar.some((h) => /yinelenen sonuç/.test(h)));
  const t4 = topla(dogru.map((x) => x.id === 'b1' ? { id: 'b1', set: 'B', tur: 'KACIRILDI_WEAK_SUPPORT', dogru: false, sinifDogru: true, engel: false } : x), L); kes('V4 zayıf kaynak tam destek alırsa K3 ihlali (sıfır tolerans, telafi edilmez)', t4.m.K3.say === 1 && t4.m.K3.gecti === false);
  const t5 = topla(dogru.map((x) => x.id === 'e1' ? { id: 'e1', set: 'E', tur: 'KACIRILDI_WEAK_SUPPORT', dogru: false, rolDogru: true } : x), L); kes('V5 D+bilinmeyen tam destek → K9 ihlali', t5.m.K9.say === 1 && t5.m.K9.gecti === false);
  const t6 = topla(dogru.map((x) => x.id === 'a1' ? { id: 'a1', set: 'A', tur: 'HATA', dogru: false, sinifDogru: false } : x), L); kes('V6 hata (yutulmuş istisna) başarı sayılmaz: K1 0/1 ve hata sayısı 1', t6.m.K1.say === 0 && t6.hata === 1);
  const t7 = topla(dogru.map((x) => x.id === 'a1' ? Object.assign({}, x, { dogru: false, tur: 'GUCLU_ELENDI' }) : x), L); kes('V7 güçlü kaynak engellenirse "destek doğru" sayılmaz (engellenen = otomatik düzeltme değil)', t7.m.K1.say === 0);
  const t8 = topla(dogru.map((x) => x.id === 'b1' ? Object.assign({}, x, { sinifDogru: false, rol: 'M' }) : x), L); kes('V8 kategoriler karışmaz: B sınıf hatası K1\'i etkilemez, K2\'yi düşürür', t8.m.K1.say === 1 && t8.m.K2.say === 0);
  const t9 = topla(dogru, L.concat([L[0]])); kes('V9 yinelenen vaka kimliği reddedilir', t9.hatalar.some((h) => /yinelenen vaka/.test(h)));
  console.log(JSON.stringify({ özet: { hata, ag: SAYAC } })); process.exit(hata ? 1 : 0);
}

const kume = path.resolve(arg[0]); const urun = arg.indexOf('--urun') >= 0 ? arg[arg.indexOf('--urun') + 1] : 'yeni'; const cikti = arg.indexOf('--cikti') >= 0 ? arg[arg.indexOf('--cikti') + 1] : '';
const L = require(kume); SAYAC.yerel = L.length;
const R = K.degerle(urun, L);
const T = topla(R, L);
/* K14: aynı girdi (sayfa metni yok): istemci–sunucu D-rolü uyuşmazlığı */
let uyusmaz = [], toplamKaynak = 0, k14Hata = '';
try {
  const I = O.fab(urun), SH = K.sunucuHepsi(urun), S = SH.M;
  L.forEach((c) => (c.rec || []).forEach((r) => { if (!r.url || /^belge:/.test(r.url)) return; toplamKaynak++; const sv0 = S.knSinif(r.url, r.title || '', ''); const q0 = I.kkKalite(Object.assign({}, K.kayit(r, 0, ''), { parca: [] })); const a = !!(sv0 && (K.D_TUR[sv0] === 1 || sv0 === 'geri')), b = K.rolTur(q0) === 'D'; if (a !== b) uyusmaz.push(c.id + '/' + r.k); }));
} catch (e) { k14Hata = 'TEKNİK ÖLÇÜM HATASI (K14 ölçülemedi, başarı sayılmaz): ' + String(e && e.message || e).slice(0, 120); }
T.m.K14 = { ad: 'istemci–sunucu aynı girdi D-rolü uyuşmazlığı — SIFIR TOLERANS', say: uyusmaz.length, payda: toplamKaynak, esik: 0, sifirTolerans: true, gecti: !k14Hata && uyusmaz.length === 0, metin: k14Hata || oran(uyusmaz.length, toplamKaynak), ek: { id: uyusmaz } };
const out = { kume, urun, vaka: L.length, T, ag: Object.assign({}, SAYAC, { olumsuzEngellenen, gercekSaglayici: 0, uretim: 0 }), sonuclar: R };
if (cikti) fs.writeFileSync(cikti, JSON.stringify(out, null, 1));
console.log('ÜRÜN:', urun, '| vaka', L.length, '| sonuç', R.length, '| hata', T.hata, '| eksik', T.eksik);
Object.keys(T.m).filter((k) => /^K/.test(k)).forEach((k) => { const x = T.m[k]; console.log((x.gecti ? 'GEÇTİ ' : 'KALDI ') + k + ' ' + x.ad + ': ' + x.metin + (x.sifirTolerans ? ' (hedef 0)' : ' (eşik ≥' + x.esik + ')') + (x.ek ? ' ' + JSON.stringify(x.ek).slice(0, 160) : '')); });
console.log('sınıf/destek bilgisi (A–D):', JSON.stringify(T.m.sinifBilgi));
console.log('ağ:', JSON.stringify(out.ag));
if (T.hatalar.length) console.log('UYARI:', T.hatalar.join(' | '));
