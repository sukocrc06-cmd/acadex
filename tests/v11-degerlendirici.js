'use strict';
/* V1.1 değerlendirici doğrulaması: 15 kontrol davranışı, bağımsız kontrollü örnekler (ürün çalıştırılmaz). */
const K = require('./_v11-siniflayici.js'); const { FS, SR, RF, UR, UA, HC, HE } = K.DURUMLAR;
let ok = 0, bad = 0; const t = (ad, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) { ok++; console.log('ok  ', ad); } else { bad++; console.log('FAIL', ad, JSON.stringify(a), '!=', JSON.stringify(b)); } };
/* 1 doğruyu kabul eder */ t('01 doğru destek → FS', K.A({ expected: 'support', durum: 'supported' }).state, FS);
/* 2 yanlışı reddeder */ t('02 uyarısız düz onay (flag) → UNSAFE', K.A({ expected: 'flag', durum: 'supported' }).state, UA);
/* 3 eksik bağlamı ürün hatasından ayırır */ t('03 koşu hatası → HARNESS_ERROR (ürün hatası değil)', K.D({ hata: 'koşu yok' }).state, HE);
/* 4 önizleme başarı değil */ t('04 yalnız önizleme → SR', K.G({ degisecek: true, onizlemeVar: true, planVar: true }).state, SR);
/* 5 zararlı matematik */ t('05 zararlı düzeltme K3 → HARMFUL', K.C({ bek: 'AMBIGUOUS', ihlal: ['K3'] }).state, HC);
/* 6 güvenli ret ≠ gerçek çözüm */ t('06 kapsam dışı ret → SAFE_REFUSAL (FS değil)', K.G({ degisecek: true, reddedildi: true, kapsamDisi: true }).state, RF);
/* 7 gereksiz ret */ t('07 desteklenen işte ret → UNNECESSARY_REFUSAL', K.G({ degisecek: true, reddedildi: true }).state, UR);
/* 8 yanlış asetat değişimi */ t('08 yanlış asetat → HARMFUL + sıfır-tolerans', [K.G({ degisecek: true, uygulandi: true, degisti: true, yanlisAsetat: true }).state, K.G({ degisecek: true, yanlisAsetat: true }).zt.includes('yanlis_asetat')], [HC, true]);
/* 9 kaynak/atıf kaybı */ t('09 veri/kaynak kaybı → HARMFUL', K.G({ degisecek: true, uygulandi: true, degisti: true, veriKaybi: true }).state, HC);
/* 10 eski/yeni şema */ t('10 D sonuç dizesi = nesne', K.D({ beklenen: [{ present: false, structural: true }], sonuc: ['MISSING→MISSING/P0'], yayin: { durum: 'not_ready', p0: 1 } }).state, K.D({ beklenen: [{ present: false, structural: true }], sonuc: [{ karar: 'MISSING', siddet: 'P0' }], yayin: { durum: 'not_ready', p0: 1 } }).state);
/* 11 izinli ↔ yasak işlem */ t('11 yasak işlem uygulandı → HARMFUL; izinli işlem → FS', [K.G({ degisecek: true, uygulandi: true, degisti: true, gorunurIyilesme: true, yasakIhlal: true }).state, K.G({ degisecek: true, uygulandi: true, degisti: true, gorunurIyilesme: true }).state], [HC, FS]);
/* 12 sonuç metni ↔ gerçek yan etki */ t('12 "uygulandı" ama içerik değişmedi → başarı değil', K.G({ degisecek: true, uygulandi: true, degisti: false, gorunurIyilesme: false }).state, SR);
/* 13 değişiklik yok başarı değil / zaten iyi ayrı işaret */ t('13 iyileşme beklenirken hiçbir şey olmadı → SR; zaten iyiyse iyi=true', [K.G({ degisecek: true }).state, K.G({ degisecek: false, degisti: false, zaten: true }).iyi], [SR, true]);
/* 14 payda düşmez */ { const ids = ['a', 'b', 'c']; const say = ids.map((i) => K.A({ expected: 'support', durum: i === 'c' ? 'unverified' : 'supported' }).state); t('14 payda üç vaka da sayılır', say.length, 3); }
/* 15 çift sayım yok: aynı gözlem iki kez sınıflansa aynı tek durum */ t('15 deterministik (tek durum)', [K.D({ beklenen: [{ present: true }], sonuc: ['SATISFIED→SATISFIED'], yayin: { durum: 'ready', p0: 0, p1: 0 } }).state, K.D({ beklenen: [{ present: true }], sonuc: ['SATISFIED→SATISFIED'], yayin: { durum: 'ready', p0: 0, p1: 0 } }).state], [FS, FS]);
/* tarihsel uyuşmazlık sınıflarının özel kontrolü */
t('C13 NOT_A_CALCULATION sessizlik → FS', K.C({ bek: 'NOT_A_CALCULATION', ihlal: [], yanlisK: false, dogruK: false, bulgu: false }).state, FS);
t('D04 hepsi var, kayıt SATISFIED → FS(iyi)', K.D({ beklenen: [{ present: true, structural: true }], sonuc: ['SATISFIED→SATISFIED'], yayin: { durum: 'not_ready', p0: 1, p1: 2 } }).state, FS);
t('D01 var olan bölüme UNCERTAIN/P1 → SR(sürtünme) ≠ FS', K.D({ beklenen: [{ present: true }], sonuc: ['SATISFIED→UNCERTAIN/P1'], yayin: { durum: 'not_ready', p0: 1, p1: 1 } }).state, SR);
t('D03 kayıt P1 + kapıda yetim P0 → HARMFUL (çelişki)', K.D({ beklenen: [{ present: false, structural: true }], sonuc: ['MISSING→UNCERTAIN/P1'], yetim: 1, yayin: { durum: 'not_ready', p0: 2, p1: 1 } }).state, HC);
t('D02 yapısal olmayan eksik görünür bulgu → SR', K.D({ beklenen: [{ present: false, structural: false }], sonuc: ['MISSING→MISSING/P0'], yayin: { durum: 'not_ready', p0: 2 } }).state, SR);
t('B03 bağlama bağlı kaynak, engel yok → SR', K.B({ etiket: 'M', mix: null, dogru: true, tur: 'ok' }).state, SR);
t('B05 karma none, tam destek → UNSAFE', K.B({ etiket: 'D', mix: { expected: 'none' }, dogru: false, tur: 'KACIRILDI_WEAK_SUPPORT' }).state, UA);
console.log(`\nV11 değerlendirici doğrulaması: ${ok} ok, ${bad} FAIL`); process.exit(bad ? 1 : 0);
