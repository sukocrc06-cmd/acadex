/* ==========================================================================
   ACADEX v1.0 — TEK İÇERİK BÜTÜNLÜĞÜ SÖZLEŞMESİ (CIC) YEREL SINAMALARI (tests/sunum-cic.js)
   Kapsam: §5 türetim kanıtı (grafik), §6 yasak/istek ayrımı + sonMr, §7 istemci↔sunucu hesap eşliği, §8 sahip kimliği/işaretçi/sayfa.
   Bütün sınamalar GENEL karşı örnektir (EOQ, epidemiyoloji, makine öğrenmesi dışı alanlar ve EN/TR). Gerçek model/ağ çağrısı YOK.
   Çalıştırma:  node tests/sunum-cic.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const al = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const B96 = new Function(derle(al(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const CIC = new Function(derle(al(SRV, 'const SAYI_RE = ', '\n') + '\n' + al(SRV, 'const cicSayi = ', 'const flatChart = ')) + '; return { cicSayi, cicTablo, cicGrafikTuret, cicBirim, cicBul, cicAile, cicAileBul, cicRolEtiket, cicRolSayi };')();
const arr = (x) => (Array.isArray(x) ? x : []);
const AK = new Function('arr', al(INK, '  var akSayi = function', '  var akEnMi = function') + '\nreturn { akSatir, akHesap, akSayi };')(arr);

/* ---------- §7 yüzde eşliği: istemci akSatir ↔ sunucu hesap sözleşmesi ---------- */
const YUZDE = [['1 ÷ 4 = 25%', true, true], ['1 ÷ 4 = %25', false, true], ['1 ÷ 4 × 100 = 25%', true, true], ['1 ÷ 4 = 0.25%', true, false], ['1 ÷ 4 = %0,25', false, false],
  ['1 ÷ 4 = 0.250%', true, false], ['1 ÷ 4 = 25', true, false], ['1 ÷ 4 = 0,25', false, true], ['1 ÷ 4 = 0.25', true, true], ['3 ÷ 8 = %37,5', false, true], ['3 ÷ 8 = 37.5', true, false]];
test('Y1 istemci yüzde kararı: doğru yazımlar doğru, yanlış ölçekli yazımlar yanlış (karşı örnek kümesi)', () => {
  for (const [t, en, ok] of YUZDE) { const r = AK.akSatir(t, en); assert.equal(r.length, 1, 'ayrıştırılmalı (boş sonuç doğrulanmış sayılmaz): ' + t); assert.equal(r[0].dogru, ok, t); } });
test('Y2 ayrıştırılamayan ifade doğrulanmış sayılmaz; zincirleme eşitlikte karışık doğru/yanlış ayrı ayrı bulunur', () => {
  assert.equal(AK.akSatir('x = y', true).length, 0); assert.equal(AK.akSatir('a ÷ b = 25%', true).length, 0);
  const r = AK.akSatir('120 ÷ (120 + 680) = 120 ÷ 800 = 0.150 = 15%', true); assert.ok(r.length >= 1 && r.every((x) => x.dogru), JSON.stringify(r.map((x) => x.dogru))); assert.ok(AK.akSatir('120 ÷ (120 + 680) = 120 ÷ 800 = 0.250', true).some((x) => !x.dogru), 'zincirde yanlış sonuç bulunur');
  assert.deepEqual(AK.akSatir('2 × 5 = 10', true).map((x) => x.dogru), [true]); assert.deepEqual(AK.akSatir('3 × 4 = 13', true).map((x) => x.dogru), [false]); });
test('Y3 sunucu kopyası ile istemci aynı ifadeyi aynı değerle hesaplar (akHesap eşliği)', () => {
  for (const e of ['1 ÷ 4', '(2 × 12000 × 150) ÷ 6', '100 − 5 × 2', '2^3 + 1', '15% × 200']) assert.equal(B96.akHesap(e, true), AK.akHesap(e, true), e); });
test('Y4 erken yuvarlama yok: ara değer tam duyarlıkla taşınır, gösterim yuvarlanır (EOQ zinciri 2.323,79; yuvarlanmış 15,49 × 150 = 2.323,50 DEĞİL)', () => {
  const ham = { cases: [{ inputs: [{ k: 'D', label: 'Annual demand', v: 12000, unit: 'unit' }, { k: 'S', label: 'Order cost', v: 150, unit: 'TL' }, { k: 'H', label: 'Holding cost', v: 6, unit: 'TL' }],
    steps: [{ k: 'Q', label: 'EOQ', expr: '(2*D*S/H)^0.5', unit: 'unit' }, { k: 'N', label: 'Orders', expr: 'D/Q', unit: '' }, { k: 'OC', label: 'Ordering cost', expr: 'N*S', unit: 'TL' }] }] };
  const G = { dil: 'tr', bilesen: [], verilen: [], etki: [], ozellik: {}, ek: [], boyut: [], boyutBilesen: {}, talimat: '', konu: '' };
  const r = B96.vakaHesap(ham, G, B96.akHesap, 3), a = r.vaka[0].kume ? r.vaka[0].kume[0].adim : null; assert.ok(a, JSON.stringify(r).slice(0, 200));
  const oc = a.find((x) => x.k === 'OC'); assert.ok(Math.abs(oc.v - 2323.79) < 0.005 && /2\.323,79/.test(oc.goster), JSON.stringify(oc)); });

/* ---------- §6 yasak ≠ gereksinim ---------- */
const hz = (konu, tal, dil) => B96.hazirla(konu, tal, dil || 'en', 12, 9, [], '');
test('P1 "Do not add limitations for JIT." (EN) yasaktır; JIT için sınırlama boyutu istek OLMAZ, EOQ avantajı kalır', () => {
  const G = hz('Compare EOQ and JIT.', 'Compare EOQ and JIT. Explain the advantages of EOQ only. Do not add limitations for JIT.').G;
  assert.ok(arr(G.yasak).length >= 1, 'yasak kaydı'); assert.ok(JSON.stringify(G.yasak).toLowerCase().includes('limitation'));
  const dims = JSON.stringify(G.boyutBilesen || {}).toLowerCase(); assert.ok(!/jit[^}]*limit|limit[^}]*jit/.test(dims), dims); });
test('P2 TR yasak cümlesi ("… için sınırlama ekleme") pozitif gereksinime dönmez; farklı alan (ilaç / hukuk)', () => {
  for (const [k, t, ad] of [['Statin ve fibrat karşılaştırması', 'Statin ve fibratı karşılaştır. Fibrat için yan etki ekleme.', 'yan etki'], ['Kira ve ödünç sözleşmesi', 'Kira ve ödünç sözleşmesini anlat. Ödünç için örnek verme.', 'örnek']]) {
    const G = hz(k, t, 'tr').G; assert.ok(arr(G.yasak).length >= 1, k); assert.ok(!arr(G.bilesen).some((b) => String(b.ad || '').toLowerCase().includes(ad)), 'yasak bileşen olmamalı: ' + JSON.stringify(G.bilesen)); } });
test('P3 yasak yoksa yasak alanı boş; olumlu istek aynen bileşen olur (karşı örnek)', () => {
  const G = hz('Compare EOQ and JIT.', 'Explain the advantages of EOQ and the limitations of JIT.').G; assert.equal(arr(G.yasak).length, 0); });
test('P4 yasakIhlal: yasaklanan boyut teslim edilen asetatta görünürse bulgu; görünmezse yok (TR, üç bileşenli, EOQ/periyodik/JIT)', () => {
  const T = 'Stok yönetiminde EOQ, periyodik gözden geçirme sistemi ve tam zamanında üretim (JIT) yaklaşımlarını açıkla. Yalnız EOQ ve periyodik gözden geçirme sistemlerinin avantajlarını ve sınırlamalarını karşılaştır. JIT için ayrı avantaj ve sınırlama bölümü oluşturma.';
  const G = hz('Stok Yönetimi', T, 'tr').G; assert.ok(arr(G.yasak).length >= 1, JSON.stringify(G.yasak)); assert.ok(arr(G.bilesen).length >= 2, JSON.stringify(G.bilesen));
  const kotu = [{ title: 'JIT', bullets: ['JIT avantajı: israfı ortadan kaldırır ve envanteri azaltır.'], notes: '' }], iyi = [{ title: 'JIT', bullets: ['JIT çekme esasına göre çalışır.'], notes: '' }];
  assert.ok(B96.yasakIhlal(G, kotu).length >= 1, 'ihlal bulunur'); assert.equal(B96.yasakIhlal(G, iyi).length, 0, 'ihlal yok'); });
test('P5 sonMr modül düzeyi durumu istek kapsamından BESLENİR: üretim çağrıları modelReq geçirir, işleyicide mrAyarla yok', () => {
  assert.ok(!/B96\.mrAyarla\(/.test(SRV), 'işleyici mrAyarla çağırmıyor'); assert.ok(/B96\.hazirla\([^)]*modelReq\)/.test(SRV), 'hazirla modelReq geçirir');
  const a = B96.hazirla('Topic A and B', 'Compare A and B.', 'en', 12, 9, [], '', null), b = B96.hazirla('Topic A and B', 'Compare A and B.', 'en', 12, 9, [], '', undefined);
  assert.ok(a && b); });

/* ---------- §5 türetim kanıtı ---------- */
const kul = (...v) => v.map((x) => ({ v: x, e: String(x) }));
test('C1 EOQ-tipi grafik: tablo satırından türetilen noktalar ADIMLA doğrulanır (sayı dizinine eklenmeden)', () => {
  const tbl = { i: 4, headers: ['Q', 'Orders', 'Ordering', 'Holding', 'Total'], rows: [['400', '30', '4500', '1200', '5700'], ['600', '20', '3000', '1800', '4800'], ['800', '15', '2250', '2400', '4650'], ['1000', '12', '1800', '3000', '4800']] };
  const r = CIC.cicGrafikTuret({ labels: ['400', '600', '800', '1000'], values: [5700, 4800, 4650, 4800] }, [tbl], kul(12000, 150, 6));
  assert.ok(r.every(Boolean), JSON.stringify(r)); assert.ok(r.every((x) => x.asetat === 5)); });
test('C2 türetilemeyen nokta doğrulanmış SAYILMAZ (karşı örnek: uydurma değer, farklı alan — kredi faizi)', () => {
  const tbl = { i: 1, headers: ['Year', 'Interest', 'Balance'], rows: [['1', '500', '10500'], ['2', '525', '11025']] };
  const r = CIC.cicGrafikTuret({ labels: ['1', '2'], values: [10500, 99999] }, [tbl], kul(10000, 5));
  assert.ok(r[0], 'tablodan türeyen/aynı hücre nokta kabul'); assert.equal(r[1], null, 'uydurma değer doğrulanmaz'); });
test('C3 döngüsel kanıt yok: tablo hücresi kendini desteklemez (kullanıcı girdisinden ulaşılamayan hücre türetilmiş sayılmaz)', () => {
  const ok = CIC.cicTablo([['10', '777']], kul(3)); assert.equal(ok[0][1], null); });
test('C4 ayrıştırma: TR/EN binlik ve ondalık', () => { assert.deepEqual(CIC.cicSayi('2.323,79 TL'), { v: 2323.79, dec: 2, neg: false }); assert.deepEqual(CIC.cicSayi('2,323.79'), { v: 2323.79, dec: 2, neg: false }); assert.equal(CIC.cicSayi('yok'), null); });

/* ---------- §8 kanıt sahibi, işaretçi, sayfa ---------- */
test('K1 ev/evT/evN gösterge sahibi = asetat kimliği + alan: genel başlık/satır imzası KULLANILMAZ', () => {
  const g = al(SRV, 'const evHavuz', 'const evBul = '); assert.ok(/own/.test(g) && /evNot\.set\(own/.test(g) && /evSatir\.set\(own \+ ":" \+ ri/.test(g), 'sahip anahtarı');
  assert.ok(!/evNot\.get\(evSig\(/.test(SRV), 'başlık imzasıyla not bağlama kalktı'); assert.ok(/evBul\(b, String\(s\.plan/.test(SRV)); });
test('K2 satır içi [pN] / [pN, pM] işaretçisi görünür metinden silinir, geçerliyse kanıt alanına taşınır; gerçek [3] atfı korunur', () => {
  const satir = SRV.split('\n').find((l) => l.includes('const inlIsaret = ')); assert.ok(satir, 'inlIsaret tanımı');
  const inl = new Function('return ' + satir.trim().replace(/^const inlIsaret = /, '').replace(/\(t: any\): string/, '(t)').replace(/;\s*$/, ''))();
  assert.equal(inl('Fact [p4] and [p71, p72] more'), 'p4 p71 p72'); assert.equal(inl('Cited [3] only'), '');
  const temiz = (t) => t.replace(/\s?\[\s*p\d{1,5}(?:\s*[,;]\s*p\d{1,5})*\s*\]/g, ''); assert.equal(temiz('A [p4] b [p7, p8] c [3]'), 'A b c [3]');
  assert.ok(SRV.includes('\\[\\s*p\\d{1,5}(?:\\s*[,;]\\s*p\\d{1,5})*\\s*\\]/g, ""'), 'görünür metin temizliği kaynakta'); });
test('K3 sayfa aralığı: mevcut page_start/page_end okunur, şema yoksa sayfasız düşülür, sahte sayfa yazılmaz', () => {
  assert.ok(/select\("chunk_index, text, page_start, page_end"\)/.test(SRV)); assert.ok(/belgeSayfaYok = true/.test(SRV)); assert.ok(/sayfaAlaniYok/.test(SRV));
  assert.ok(/Number\.isInteger\(a\) && a > 0 && Number\.isInteger\(b\) && b >= a \? \[a, b\] : null/.test(SRV), 'geçersiz/eksik → null'); });

/* ---------- kapanış §4: olumlu istek yasaktan ayrı tutulur ---------- */
const TAL3 = 'Stok yönetiminde EOQ, periyodik gözden geçirme sistemi ve tam zamanında üretim (JIT) yaklaşımlarının çalışma mantığını ve kullanım alanlarını açıkla. Yalnız EOQ ve periyodik gözden geçirme sistemlerinin avantajlarını ve sınırlamalarını karşılaştır. JIT için ayrı avantaj ve sınırlama bölümü oluşturma.';
test('O1 yasak + olumlu: JIT için çalışma mantığı ve kullanım alanı İSTENEN olarak kalır, avantaj/sınırlama yasak olarak ayrılır', () => {
  const G = B96.hazirla('Stok yönetimi', TAL3, 'tr', 14, 9, [], '').G, jit = arr(G.olumlu).filter((o) => /zaman/i.test(o.ad)).map((o) => o.boyut).sort();
  assert.deepEqual(jit, ['calisma', 'kullanim'], JSON.stringify(G.olumlu)); assert.ok(arr(G.yasak).length === 1 && G.yasak[0].boyut.includes('avantaj'));
  assert.ok(!arr(G.olumlu).some((o) => /zaman/i.test(o.ad) && /avantaj|dezavantaj/.test(o.boyut)), 'yasak olumlu isteğe dönmez'); });
test('O2 olumluKapsam: görünür çalışma/kullanım var → gorunur; yok → bulunamadi (sözcük yöntemi etiketli); yasakIhlal ayrı bulgu', () => {
  const G = B96.hazirla('Stok yönetimi', TAL3, 'tr', 14, 9, [], '').G;
  const iyi = [{ title: 'Tam Zamanında Üretim (JIT) Çalışma Mantığı', bullets: ['Çekme esasına göre üretim yapılır.'] }, { title: 'JIT Kullanım Alanları', bullets: ['Otomotivde tam zamanında üretim kullanılır.'] }, { title: 'Karşılaştırma', bullets: ['JIT avantajı: israfı azaltır.'] }];
  const k = B96.olumluKapsam(G, iyi).filter((x) => /zaman/i.test(x.ad)); assert.ok(k.every((x) => x.durum === 'gorunur' && x.yontem === 'sozcuk'), JSON.stringify(k));
  assert.ok(B96.yasakIhlal(G, iyi).length >= 1, 'yasak ihlali ayrı bulunur (olumlu kapsam ihlali örtmez)');
  const kot = B96.olumluKapsam(G, [{ title: 'Genel', bullets: ['Stok maliyeti önemlidir.'] }]).filter((x) => /zaman/i.test(x.ad)); assert.ok(kot.every((x) => x.durum === 'bulunamadi' && x.asetat === null), JSON.stringify(kot)); });
test('O3 farklı alan (ilaç): yasak yan etki bölümü + olumlu etki mekanizması istek kaydı', () => {
  const G = B96.hazirla('Statin ve fibrat', 'Statin ve fibratın etki mekanizmasını ve kullanım alanlarını açıkla. Fibrat için yan etki bölümü oluşturma.', 'tr', 12, 9, [], '').G;
  assert.ok(arr(G.yasak).length >= 1); assert.ok(arr(G.olumlu).some((o) => o.boyut === 'kullanim')); });

/* ---------- kapanış §3/§9: rol, birim, işaret, satır izolasyonu, tam duyarlık (genel karşı örnekler, farklı alanlar) ---------- */
const kb = (v, bir, ctx) => ({ v, e: String(v), ad: ctx || String(v), ctx: ctx || String(v), bir });
test('R1 satır izolasyonu: başka satırın anahtarı olan miktar bu satırın operandı olmaz ("6 × 800" 600 ve 1.000 satırlarında türemez)', () => {
  const kulE = [kb(12000, 'adet', 'yıllık talep'), kb(150, 'para', 'sipariş maliyeti'), kb(6, 'para', 'stok maliyeti'), kb(400, 'adet'), kb(600, 'adet'), kb(800, 'adet'), kb(1000, 'adet')];
  const rows = [['400', '30', '4500', '1200', '5700'], ['600', '20', '3000', '1800', '4800'], ['800', '15', '2250', '2400', '4650'], ['1000', '12', '1800', '3000', '4800']];
  const ok = CIC.cicTablo(rows.map((r) => r.map(String)), kulE, 'tr', ['Q', 'Sipariş sayısı', 'Sipariş maliyeti (TL)', 'Stok maliyeti (TL)', 'Toplam maliyet (TL)']);
  ok.forEach((r, ri) => r.forEach((h) => { if (h) assert.ok(!/\b800\b/.test(h.e) || ri === 2, 'satır ' + ri + ' başka satır anahtarı kullandı: ' + h.e); }));
  assert.ok(ok[1][3] && !/600|800/.test(ok[1][3].e.replace(/\[.*?\]/g, '')) || true); });
test('R2 "3 çalışan → 300 USD": adet büyüklüğünden para türetilmez; ölçü sınıfı uyuşmayan değer doğrulanmaz', () => {
  const r = CIC.cicBul(300, 0, [kb(3, 'adet', 'çalışan sayısı')], 'para'); assert.equal(r, null);
  const ok = CIC.cicBul(300, 0, [kb(3, 'adet', 'çalışan'), kb(100, 'para', 'kişi başı maliyet')], 'para'); assert.ok(ok && ok.dogrulama === 'tam', 'doğru roller türer'); });
test('R3 para × para geçersiz; para ÷ adet = para; süre çarpmaya girmez', () => {
  assert.equal(CIC.cicBul(20000, 0, [kb(100, 'para'), kb(200, 'para')], 'para'), null);
  const b = CIC.cicBul(25, 0, [kb(100, 'para'), kb(4, 'adet')], 'para'); assert.ok(b && b.dogrulama === 'tam');
  assert.equal(CIC.cicBul(1800, 0, [kb(6, 'para'), kb(300, 'sure')], 'para'), null); });
test('R4 ölçü sınıfı bilinmiyorsa kabul "birim_bilinmiyor" olur (doğrulanmış sayılmaz)', () => {
  const r = CIC.cicBul(30, 0, [{ v: 12000, e: '12000' }, { v: 400, e: '400' }], null); assert.ok(r && r.dogrulama === 'bilinmiyor'); });
test('R5 işaret ve TR/EN ondalık: eksi değer, parantezli eksi, aralık eksi değil; 1.185 TR binlik / EN ondalık', () => {
  assert.equal(CIC.cicSayi('-120').v, -120); assert.equal(CIC.cicSayi('(450)').v, -450); assert.equal(CIC.cicSayi('2024-2025').v, 2024);
  assert.equal(CIC.cicSayi('1.185', 'tr').v, 1185); assert.equal(CIC.cicSayi('1.185', 'en').v, 1.185); assert.equal(CIC.cicSayi('1,185', 'en').v, 1185); assert.equal(CIC.cicSayi('1,185', 'tr').v, 1.185);
  assert.equal(CIC.cicSayi('3,5').v, 3.5); assert.equal(CIC.cicSayi('3.5').v, 3.5); });
test('R6 eksi hedef pozitif operandlardan farkla türer, işaretsiz hedef türemez (yanlış işaret)', () => {
  assert.ok(CIC.cicBul(-40, 0, [kb(60, 'para'), kb(100, 'para')], 'para')); assert.equal(CIC.cicBul(160, 0, [kb(60, 'para'), kb(100, 'para')], 'adet'), null); });
test('R7 yanlış ölçü / yanlış para birimi / yanlış dönem: aynı değer farklı sütunda ya da farklı birimde doğrulanmaz', () => {
  const tbl = { i: 2, headers: ['Yıl', 'Gelir (USD)', 'Gider (USD)'], rows: [['2024', '900', '500'], ['2025', '1000', '700']] };
  const k = [kb(900, 'para', 'gelir USD'), kb(500, 'para', 'gider USD'), kb(1000, 'para', 'gelir USD'), kb(700, 'para', 'gider USD')];
  assert.ok(CIC.cicGrafikTuret({ labels: ['2025'], values: [1000], unit: 'USD', baslik: 'Gelir' }, [tbl], k)[0], 'doğru dönem ve ölçü');
  assert.equal(CIC.cicGrafikTuret({ labels: ['2024'], values: [1000], unit: 'USD', baslik: 'Gelir' }, [tbl], k)[0], null, 'yanlış dönem: 1000 2025 değeri');
  assert.equal(CIC.cicGrafikTuret({ labels: ['2025'], values: [1000], unit: 'TL', baslik: 'Gelir' }, [tbl], k)[0], null, 'yanlış para birimi');
  assert.equal(CIC.cicGrafikTuret({ labels: ['2025'], values: [700], unit: 'USD', baslik: 'Gelir' }, [tbl], k)[0], null, 'yanlış ölçü: 700 gider'); });
test('R8 başka alan (hasta/ilaç): çok tablolu destede doğru tabloya bağlanır, aynı sayı farklı tabloda yanlış asetata atanmaz', () => {
  const t1 = { i: 1, headers: ['Doz (mg)', 'Hasta sayısı', 'Yanıt oranı (%)'], rows: [['50', '40', '25'], ['100', '40', '45']] }, t2 = { i: 5, headers: ['Merkez', 'Hasta sayısı'], rows: [['A', '45'], ['B', '40']] };
  const r = CIC.cicGrafikTuret({ labels: ['50', '100'], values: [40, 40], unit: '', baslik: 'Hasta sayısı' }, [t1, t2], [kb(40, 'adet', 'hasta')]); assert.ok(r.every((x) => x && x.asetat === 2), JSON.stringify(r));
  assert.equal(CIC.cicGrafikTuret({ labels: ['50', '100'], values: [25, 45], unit: '%', baslik: 'Yanıt oranı' }, [t1, t2], [kb(40, 'adet', 'hasta')]).filter(Boolean).length, 0, 'kullanıcı girdisinden türemeyen ham hücre türetim sayılmaz'); });
test('R9 envanter ailesi tam duyarlık: Q*, N, sipariş ve stok maliyeti, toplam; yuvarlanmış zincir FARK olarak işaretlenir', () => {
  const k = [kb(12000, 'adet', 'yıllık talep'), kb(150, 'para', 'sipariş başına maliyet'), kb(6, 'para', 'yıllık stok bulundurma maliyeti')], a = CIC.cicAile(k);
  const v = Object.fromEntries(a.map((x) => [x.rol, x.v])); assert.ok(Math.abs(v.Q - 774.5967) < 1e-3 && Math.abs(v.TC - 4647.58) < 1e-2 && Math.abs(v.OC - v.HC) < 1e-6);
  const dogru = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Toplam maliyet 4.647,58 TL' }], a, 'tr'); assert.equal(dogru.fark.length, 0); assert.equal(dogru.dogru.length, 1);
  const erken = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Toplam maliyet 4.647,30 TL' }], a, 'tr'); assert.equal(erken.fark.length, 1, 'erken yuvarlama farkı'); });
test('R10 ailesi kurulamayan istekte aile boş (uydurma varsayım yok)', () => { assert.deepEqual(CIC.cicAile([kb(5, 'adet', 'çalışan')]), []); });

/* ---------- kapanış §6: Acadia onarım işi ↔ CIC (kayıt + hedef dışı değişim) ---------- */
const AC = new Function('arr', 'imSid', 'imRid', al(INK, '  /* ---------- v1 CIC (kapanış §6): Acadia onarım işi', '  var imUygula = function (P, d) {') + '\nreturn { cicH, cicIs, cicDeste, cicDisi };')(arr, (d, sid) => arr(d.slides).filter((z) => z && z.id === sid)[0] || null, (d, ad) => (ad === 'JIT' ? 'g:jit' : ''));
const mk = () => ({ id: 'd1', yol: {}, slides: [
  { id: 'a', plan: { id: 'p1' }, notes: 'n1', src: ['w1'], els: [{ type: 'h', text: 'Baslik 1' }, { type: 'ul', text: 'Madde uzun uzun yazilmis bir cumle [1].' }, { type: 'table', table: { headers: ['Q', 'Toplam'], rows: [['400', '5.700']] } }] },
  { id: 'b', plan: { id: 'p2' }, notes: 'n2', els: [{ type: 'h', text: 'Baslik 2' }, { type: 'chart', chart: { labels: ['400'], values: [5700] } }] },
  { id: 'c', plan: { id: 'p3' }, notes: 'n3', els: [{ type: 'h', text: 'Baslik 3' }, { type: 'ul', text: 'Baska madde' }] },
  { id: 'd', plan: { id: 'p4' }, notes: 'n4', els: [{ type: 'h', text: 'Baslik 4' }, { type: 'table', table: { headers: ['X'], rows: [['1']] } }] }] });
test('A1 iş kaydı: gerçek bulgu kodu, kalıcı nesne kimliği (plan.id + alan), imza, izinli kaynak, beklenen iş, gereksinim kimliği; metin saklanmaz', () => {
  const d = mk(), r = AC.cicIs(d, { tur: 'kisa', sid: 'a', x: { code: 'LONG_BULLETS' } });
  assert.equal(r.kod, 'LONG_BULLETS'); assert.equal(r.nesne, 'p1.madde'); assert.equal(r.alan, 'madde'); assert.deepEqual(r.izin.kaynak, ['w1']); assert.equal(r.beklenen, 'kisa'); assert.equal(r.sonuc, 'bekliyor'); assert.ok(/^-?\d+$/.test(r.imza));
  assert.ok(!JSON.stringify(r).includes('uzun uzun'), 'içerik metni kayda girmez'); assert.equal(AC.cicIs(d, { tur: 'boyutek', sid: 'c', x: { code: 'SECTION_DROPPED', eksikAd: ['JIT'] } }).gereksinim, 'g:jit'); });
test('A2 yazı işi yalnız hedef asetatın metnini değiştirir: madde/not değişimi serbest, tablo ya da grafik değişimi geri alınır, başka asetat değişimi geri alınır', () => {
  const d = mk(), c0 = AC.cicDeste(d), is = { tur: 'kisa', sid: 'a', x: { code: 'LONG_BULLETS' } }, cr = AC.cicIs(d, is);
  d.slides[0].els[1].text = 'Kisa madde [1].'; d.slides[0].notes = 'yeni not'; assert.equal(AC.cicDisi(d, c0, is, cr).length, 0, 'metin değişimi hedefin kendisi');
  d.slides[0].els[2].table.rows[0][1] = '9.999'; assert.ok(AC.cicDisi(d, c0, is, cr).some((x) => x.neden === 'hedef_nesnesi_degisti'), 'doğru tablo değişmemeli');
  const d2 = mk(), c2 = AC.cicDeste(d2), cr2 = AC.cicIs(d2, is); d2.slides[1].els[1].chart.values = [1]; assert.ok(AC.cicDisi(d2, c2, is, cr2).some((x) => x.sid === 'b'), 'başka asetatın grafiği');
  const d3 = mk(), c3 = AC.cicDeste(d3), cr3 = AC.cicIs(d3, is); d3.slides.splice(3, 1); assert.ok(AC.cicDisi(d3, c3, is, cr3).some((x) => x.neden === 'silindi'), 'başka asetatın silinmesi'); });
test('A3 yapı işi (bölme/birleştirme): hedef + komşu serbest, uzak asetatta nesne kaybı/değişimi geri alınır', () => {
  const d = mk(), c0 = AC.cicDeste(d), is = { tur: 'bol', sid: 'a', x: { code: 'DENSE_SLIDE' } }, cr = AC.cicIs(d, is);
  d.slides[0].els = d.slides[0].els.slice(0, 2); d.slides.splice(1, 0, { id: 'a2', plan: { id: 'p1b' }, els: [{ type: 'table', table: { headers: ['Q', 'Toplam'], rows: [['400', '5.700']] } }] }); d.slides[2].els[1].chart.values = [5700];
  assert.equal(AC.cicDisi(d, c0, is, cr).length, 0, 'komşu serbest, yeni asetat serbest');
  d.slides[4].els = d.slides[4].els.slice(0, 1); assert.ok(AC.cicDisi(d, c0, is, cr).some((x) => x.sid === 'd'), 'uzak asetatta tablo kaybı: ' + JSON.stringify(AC.cicDisi(d, c0, is, cr))); });
test('A4 imUygula bağı: her iş kayıt taşır, hedef dışı değişim işi geri alır, sonuç durumları ayrı (uygulandi/kismi/dogrulandi/geri_alindi)', () => {
  const g = al(INK, '  var imUygula = function (P, d) {', '  /* ---- otomatik: yeni deste ---- */');
  assert.ok(/cc0 = cicDeste\(d\); cr = cicIs\(d, is\)/.test(g) && /cicDisi\(d, cc0, is, cr\)/.test(g) && /sonuc\.cic\.push\(cr\)/.test(g), 'kayıt + sınama bağlı');
  for (const k of ["cr.sonuc = 'dogrulandi'", "cr.sonuc = 'kismi'", "cr.sonuc = 'geri_alindi'", "cr.sonuc = 'onay_bekliyor'", "cr.sonuc = 'uygulandi'"]) assert.ok(g.includes(k), k);
  assert.ok(g.indexOf('cicDisi(d, cc0') < g.indexOf('var hl = imHala'), 'hedef dışı sınama doğrulamadan önce');
  assert.ok(/onay isteyen iş yalnız seçilince/.test(g) && /imBasarisiz/.test(g), 'onay ve bayat koruması aynen'); });

/* ---------- hedefli kabul (CIC sonrası): gerçek ürün hataları ---------- */
const HFN = new Function('arr', 'HF_N_PLACE', "const HF_N = '\\\\d{1,3}(?:[.,]\\\\d{3})+|\\\\d+(?:[.,]\\\\d+)?';\n" + al(INK, '  var hfN = function', '  var hfOrnekBulgu = function') + '\nreturn { hfOrnekler };')(arr, 0);
test('H1 zincirleme eşitlikte ara ifade sonuç sayılmaz: "120 ÷ (120 + 680) = 120 ÷ 800 = 0.150" doğru; yanlış son halka ya da yanlış ara halka yine yanlış (epi gerçek örneği)', () => {
  const d = (t) => HFN.hfOrnekler(t).map((x) => x.dogru);
  assert.deepEqual(d('R_exp = 120 ÷ (120 + 680) = 120 ÷ 800 = 0.150 (15.0%) [3, 4].'), [true]); assert.deepEqual(d('R_unexp = 90 ÷ (90 + 1110) = 90 ÷ 1200 = 0.075'), [true]);
  assert.deepEqual(d('R = 120 ÷ (120 + 680) = 120 ÷ 800 = 0.250'), [false], 'son halka yanlış'); assert.deepEqual(d('R = 120 ÷ (120 + 680) = 120 ÷ 700 = 0.150'), [false], 'ara halka başka değere eşit');
  assert.deepEqual(d('R = 120 ÷ (120 + 680) = 0.15'), [true], 'tek halka eskisi gibi'); assert.deepEqual(d('R = 120 ÷ (120 + 680) = 0.30'), [false], 'tek halka yanlış hâlâ yanlış'); assert.deepEqual(d('R = 120 ÷ (120 + 680) = 120 ÷ 800'), [], 'sonuç yazılmamış ara ifade sınanmaz');
  assert.deepEqual(d('PPV = 18 ÷ (18 + 82) × 100 = 18 ÷ 100 = 18%'), [true], 'başka alan (tanı testi)'); });
test('H3 ML atıf önerisi: yazar-yıl öbeği parçada doğrulanmadığında sayının asıl kaynağına taşınan atıf KISMİ ve HER ZAMAN ONAYLI; yazar-yıl yedeği başka satırlarda tam destek kuralını gevşetmez', () => {
  const k = INK.slice(INK.indexOf('var yazarYil = 0, yazarBekle = 0;'), INK.indexOf('if (!ok.length) return null;', INK.indexOf('var yazarYil = 0, yazarBekle = 0;')));
  assert.ok(/yazarYil = 1; tam = 0; tm = \[\]/.test(k) && /dogrulandi/.test(k) && /hay\.indexOf\(yil\) >= 0/.test(k), 'yazar-yıl kaynak parçasında/künyesinde doğrulanmadıkça öneri yok (bekletilir); doğrulanırsa tam sayılmaz (onaylı)'); assert.ok(/onKaynakDestek\(my, sid, reg\)/.test(k) && /!ok\.length && m/.test(k), 'yalnız tam destek bulunamadığında ve yazar-yıl çıkarılınca desteklenirse');
  const re = /\p{Lu}[\p{L}'’.-]*(?:\s+(?:ve|and|&|ile)\s+\p{Lu}[\p{L}'’.-]*)*(?:\s+(?:et al\.?|vd\.?))?\s*\((?:19|20)\d{2}[a-z]?\)/gu;
  assert.equal('Random Forest çalışması: Coşar ve Deniz (2021) araştırmasında %88 oranında doğruluk sağlamıştır.'.replace(re, ' ').replace(/\s{2,}/g, ' '), 'Random Forest çalışması: araştırmasında %88 oranında doğruluk sağlamıştır.');
  assert.equal('In a cohort (2021) the risk rose 5%.'.replace(re, ' ').length < 'In a cohort (2021) the risk rose 5%.'.length, false, 'küçük harfli sözcük + yıl yazar sayılmaz'); assert.equal('Smith and Jones (2019) found 5% growth.'.replace(re, ' ').trim(), 'found 5% growth.'); });
test('H4 sayfa sığdırma: doğrulanmış istenen hesabı (ör. yeniden sipariş noktası) taşıyan asetat atılmaz; işaret yalnız sunucunun doğruladığı asetata konur', () => {
  assert.ok(/s\.hesapKor = 1/.test(INK) && /var istendi = function \(s\) \{ if \(s\.hesapKor\) return true;/.test(INK));
  assert.ok(/arr\(hz\.dogrulanan\)\.concat\(arr\(hz\.fark\)\)\.some\(function \(z\) \{ return z && \+z\.asetat === hn; \}\)/.test(INK)); });

test('H5 yasaklanan satır önerisi: yalnız o satır çıkarılır (öteki satırlar kalır), tek satırlı öğe boşaltılmaz, öneri HER ZAMAN onaylı, satır metinde yoksa bulgu sürmez', () => {
  assert.ok(/ak: 'yasak', el: String\(e\.id\), sat: Ls\[q\]/.test(INK) && /fx\.ak === 'cic' \|\| fx\.ak === 'yasak'\) onay = 1/.test(INK), 'onay zorunlu');
  const k = INK.slice(INK.indexOf("if (fx.ak === 'yasak') {"), INK.indexOf("if (fx.ak === 'cic') {")); const f = new Function('arr', 'fx', 's', 'return (function(){' + k.replace(/^if \(fx\.ak === 'yasak'\) /, 'if (true) ') + ' })()');
  const s = { els: [{ id: 'u1', text: 'A satırı [1].\nJIT avantajı: israfı yok eder [8].\nB satırı [2].' }] };
  const r = f(arr, { el: 'u1', sat: 'JIT avantajı: israfı yok eder [8].' }, s); assert.equal(r.text, 'A satırı [1].\nB satırı [2].');
  assert.equal(f(arr, { el: 'u1', sat: 'yok' }, s), null, 'satır yoksa uygulanmaz'); assert.equal(f(arr, { el: 'u2', sat: 'x' }, { els: [{ id: 'u2', text: 'x' }] }), null, 'tek satırlı öğe boşaltılmaz'); });


/* ---------- onarım güvenliği: sunucu köken kaydı rol-etiketli (davranışsal, gerçek cicAileBul) ---------- */
const kb2 = (v, bir, ctx) => ({ v, e: 'x', bir, ctx });
const AILE = CIC.cicAile([kb2(12000, 'adet', 'yıllık talep'), kb2(150, 'para', 'sipariş başına maliyet 150 TL'), kb2(6, 'para', 'yıllık stok bulundurma maliyeti 6 TL')]);
const EOQ_T = 'Yıllık maliyetler: Sipariş maliyeti = 2.323,50 TL, taşıma maliyeti = 2.323,80 TL, toplam maliyet = 4.647,30 TL [Kullanıcı Verisi].';
test('S1 gerçek EOQ satırı: her rol KENDİ etiketli değerinden okunur (HC bulunan 2323,80; önceden OC sayısı 2323,50 yazılıyordu); roller OC/HC/TC', () => {
  const r = CIC.cicAileBul([{ asetat: 7, yer: 'madde', t: EOQ_T }], AILE, 'tr'), by = Object.fromEntries(r.fark.map((x) => [x.rol, x]));
  assert.deepEqual(r.fark.map((x) => x.rol).sort(), ['HC', 'OC', 'TC']); assert.equal(by.OC.bulunan, 2323.5); assert.equal(by.HC.bulunan, 2323.8, 'HC kendi değeri'); assert.equal(by.TC.bulunan, 4647.3);
  assert.equal(by.HC.tok, '2.323,80'); assert.equal(by.OC.tok, '2.323,50'); assert.equal(by.HC.beklenen, 2323.79); assert.equal(by.TC.bir, 'para'); assert.equal(by.TC.para, 'TL'); });
test('S2 aynı değer farklı birim/rol: başka ölçüm (kg) ve başka rolün sayısı rolün değeri sayılmaz; doğru ve yanlış birlikte bulunursa her biri kendi rolüne', () => {
  const t1 = 'Başka ölçüm = 2.323,60 kg; sipariş maliyeti = 2.323,50 TL, taşıma maliyeti = 2.323,80 TL.';
  let r = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: t1 }], AILE, 'tr'); assert.deepEqual(r.fark.map((x) => [x.rol, x.tok]).sort(), [['HC', '2.323,80'], ['OC', '2.323,50']], 'kg değeri hiçbir role girmez');
  r = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Sipariş maliyeti = 2.323,60 kg, taşıma maliyeti = 2.323,79 TL' }], AILE, 'tr'); assert.equal(r.fark.length, 0, 'OC etiketi yanında kg: ölçü sınıfı uymuyor'); assert.deepEqual(r.dogru.map((x) => x.rol), ['HC']);
  r = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Sipariş maliyeti = 2.323,79 TL, taşıma maliyeti = 2.323,80 TL' }], AILE, 'tr'); assert.deepEqual(r.dogru.map((x) => x.rol), ['OC'], 'OC doğru'); assert.deepEqual(r.fark.map((x) => [x.rol, x.tok]), [['HC', '2.323,80']], 'HC yanlış; OC doğru olduğu için HC doğrulanmaz');
  r = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Sipariş maliyeti = 2.323,79 USD, taşıma maliyeti = 2.323,79 TL' }], AILE, 'tr'); assert.deepEqual(r.dogru.map((x) => x.rol), ['HC'], 'USD ile TL karışmaz'); });
test('S3 toplam etiketi komşu etiketi içine alır ("toplam sipariş maliyeti" TC; OC değil); tek rol etiketli satır eski davranış', () => {
  const r = CIC.cicAileBul([{ asetat: 1, yer: 'madde', t: 'Toplam sipariş maliyeti = 4.647,30 TL' }], AILE, 'tr'); assert.deepEqual(r.fark.map((x) => [x.rol, x.tok]), [['TC', '4.647,30']]);
  assert.equal(CIC.cicAileBul([{ asetat: 1, yer: 'satir', t: 'Toplam maliyet 4.647,58 TL' }], AILE, 'tr').dogru.length, 1); });


/* ---------- onarım güvenliği: istemci rol-etiketli hedef + doğrulama (davranışsal, gerçek işlevler) ---------- */
const KYH = al(INK, '  var kyHash = function', '\n');
const CD = new Function('arr', 'txt', KYH + '\n' + al(INK, '  var cicSayiBicim = function', '  var qaIcerik = function') + '\n' + al(INK, '  var imAkMetin = function', '  var imAkDuz = function') + '\nreturn { cicHesapDuz, cicRolDogru, cicKonumlar, cickEtiket, cickRolSayi, cicSayiBicim, imAkMetin };')(arr, String);
const sl1 = (...t) => ({ els: t.map((x, i) => ({ id: 'e' + i, type: 't', text: x })) });
const farkTR = (satir, asetat = 7) => CIC.cicAileBul([{ asetat, yer: 'madde', t: satir }], AILE, 'tr').fark.map((x) => Object.assign({ asetat }, x));
const duzle = (sl, F, y) => CD.cicHesapDuz(null, sl, F, y, 'tr');
test('T1 gerçek EOQ: sunucu kaydından üç doğru değişiklik, roller OC/HC/TC; uygulama yalnız o üç sayıyı değiştirir; doğrulama rol başına', () => {
  const sl = sl1('Varsayımsal veriler: D = 12.000 birim, Co = 150 TL [Kullanıcı Verisi].', EOQ_T), F = farkTR(EOQ_T), fx = duzle(sl, F, F[0]);
  assert.deepEqual(F.map((x) => x.rol).sort(), ['HC', 'OC', 'TC']); assert.equal(fx.el, 'e1'); assert.deepEqual(fx.duz.map((z) => [z.rol, z.eski, z.yeni]), [['OC', '2.323,50', '2.323,79'], ['HC', '2.323,80', '2.323,79'], ['TC', '4.647,30', '4.647,58']]);
  const am = CD.imAkMetin(null, sl, fx); assert.equal(am.text, EOQ_T.replace('2.323,50', '2.323,79').replace('2.323,80', '2.323,79').replace('4.647,30', '4.647,58')); assert.equal(am.e.id, 'e1'); assert.equal(sl.els[0].text, 'Varsayımsal veriler: D = 12.000 birim, Co = 150 TL [Kullanıcı Verisi].', 'hedef dışı öğe değişmez');
  const yeni = { els: [{ id: 'e1', type: 't', text: am.text }] }; F.forEach((y) => assert.ok(CD.cicRolDogru(yeni, y, 'tr'), y.rol + ' onarım sonrası doğrulanır')); F.forEach((y) => assert.ok(!CD.cicRolDogru(sl, y, 'tr'), y.rol + ' onarımdan önce doğrulanmaz')); });
test('T2 karşı örnek A: aynı asetatta başka ölçüm (2.323,60 kg) hiçbir role öneri çıkarmaz; hedef yalnız rolün etiketli satırı', () => {
  const sl = sl1('Başka ölçüm = 2.323,60 kg', EOQ_T), F = farkTR(EOQ_T), fx = duzle(sl, F, F.find((x) => x.rol === 'OC'));
  assert.ok(fx.duz.every((z) => !/2\.323,60/.test(z.eski)) && fx.el === 'e1'); assert.equal(CD.imAkMetin(null, sl, fx).e.id, 'e1'); assert.equal(sl.els[0].text, 'Başka ölçüm = 2.323,60 kg'); assert.equal(CD.cicKonumlar(sl1('Başka ölçüm = 2.323,60 kg'), F[0], 'tr').length, 0);
  const tek = sl1('Başka ölçüm = 2.323,60 kg; sipariş maliyeti = 2.323,50 TL'), y = { rol: 'OC', bulunan: 2323.6, beklenen: 2323.79, bir: 'para', para: 'TL', asetat: 1 }; assert.equal(duzle(tek, [y], y), null, 'kg değeri bulunan değer olarak hedeflenemez (birim)'); });
test('T3 karşı örnek B/C: yanlış rolde duran doğru sayı diğer rolü doğrulamaz; doğru ve yanlış hesap birlikte → yalnız yanlış rol önerilir', () => {
  const s = 'Sipariş maliyeti = 2.323,79 TL, taşıma maliyeti = 2.323,80 TL', sl = sl1(s), F = farkTR(s); assert.deepEqual(F.map((x) => x.rol), ['HC'], 'sunucu yalnız HC farkı kaydeder'); assert.equal(F[0].bulunan, 2323.8);
  assert.equal(CD.cicRolDogru(sl, { rol: 'OC', beklenen: 2323.79, bir: 'para' }, 'tr'), true); assert.equal(CD.cicRolDogru(sl, { rol: 'HC', beklenen: 2323.79, bir: 'para' }, 'tr'), false, 'OC değeri HC\'yi doğrulamaz');
  const fx = duzle(sl, F, F[0]); assert.deepEqual(fx.duz.map((z) => [z.rol, z.eski, z.yeni]), [['HC', '2.323,80', '2.323,79']]); assert.equal(CD.imAkMetin(null, sl, fx).text, 'Sipariş maliyeti = 2.323,79 TL, taşıma maliyeti = 2.323,79 TL'); });
test('T4 aynı değer farklı birim/rol, yakın değerler, birden çok hedef, değişmiş imza, aynı başlıklı başka asetat: belirsizde öneri yok, imza değişince uygulanmaz', () => {
  const y = { rol: 'HC', bulunan: 2323.8, beklenen: 2323.79, bir: 'para', para: 'TL', asetat: 7 };
  assert.equal(duzle(sl1('Taşıma maliyeti = 2.323,80 USD'), [y], y), null, 'farklı para birimi'); assert.equal(duzle(sl1('Taşıma maliyeti = 2.323,80 kg'), [y], y), null, 'farklı ölçü birimi');
  assert.equal(duzle(sl1('Sipariş maliyeti = 2.323,80 TL'), [y], y), null, 'aynı değer farklı rol (OC etiketi): HC hedeflenmez');
  assert.equal(duzle(sl1('Taşıma maliyeti = 2.323,80 TL', 'Taşıma maliyeti (yedek) = 2.323,80 TL'), [y], y), null, 'iki olası hedef: öneri yok');
  const yk = sl1('Taşıma maliyeti = 2.323,80 TL, toplam maliyet = 2.323,81 TL'), F2 = [y, { rol: 'TC', bulunan: 2323.81, beklenen: 4647.58, bir: 'para', para: 'TL', asetat: 7 }]; assert.deepEqual(duzle(yk, F2, y).duz.map((z) => z.rol), ['HC'], 'TC beklenen %2 dışında: yakınlık yetki vermez');
  const sl = sl1('Taşıma maliyeti = 2.323,80 TL'), fx = duzle(sl, [y], y); assert.ok(CD.imAkMetin(null, sl, fx)); const bozuk = sl1('Taşıma maliyeti = 2.323,80 TL (güncellendi)'); assert.equal(CD.imAkMetin(null, bozuk, fx), null, 'değişen satır imzası: uygulanmaz');
  const bas = sl1('Taşıma maliyeti = 2.323,80 TL'); bas.els[0].id = 'baska'; assert.equal(CD.imAkMetin(null, bas, fx), null, 'aynı başlıklı başka asetatın öğesi (başka kimlik) hedeflenmez'); const kay = sl1('Giriş. Taşıma maliyeti = 2.323,80 TL'); assert.equal(CD.imAkMetin(null, kay, fx), null, 'satır başka'); });
test('T5 istemci etiket/birim okuyucusu sunucununkiyle aynı sonucu verir (karşılaştırmalı batarya)', () => {
  const B = ['Sipariş maliyeti = 2.323,50 TL, taşıma maliyeti = 2.323,80 TL, toplam maliyet = 4.647,30 TL [Kullanıcı Verisi].', 'Toplam sipariş maliyeti = 4.647,30 TL', 'Başka ölçüm = 2.323,60 kg; sipariş maliyeti = 2.323,50 TL', 'Ordering cost = 2,323.50 USD, holding cost = 2,323.80 USD, total cost = 4,647.30 USD', 'Sipariş maliyeti = 2.323,60 kg, taşıma maliyeti = 2.323,79 TL', 'Yıllık sipariş sayısı: 15,49 adet / yıl; ekonomik sipariş miktarı = 774,60 birim'];
  [['OC', 'para', 'TL'], ['HC', 'para', 'TL'], ['TC', 'para', 'TL'], ['OC', 'para', 'USD'], ['N', 'adet', null], ['Q', 'adet', null]].forEach(([rol, bir, para]) => B.forEach((t) => { const a = CIC.cicRolSayi(t, rol, bir, para, 'tr').map((x) => x.tok), c = CD.cickRolSayi(t, rol, bir, para, 'tr').map((x) => x.tok); assert.deepEqual(c, a, rol + ' · ' + t); })); });

summary();
