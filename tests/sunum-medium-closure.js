/* ==========================================================================
   ACADEX — MEDIUM CLOSURE (tests/sunum-medium-closure.js)

   NEDEN VAR (21.12.2026): FINAL STUDENT LIVE kabulünde dört orta düzey engel ölçüldü; kök nedenleri kayıtlı canlı verilerden yeniden üretildi:
     A  sahte SECTION_DROPPED (S1 "Toplumsal dönüşüm", S5 "Research limitations"): ad kökleri başlıklara/aynı asetata dağılmıştı, `varMi` hepsini TEK satırda
        istiyordu; kısmi kanıt "yok" sayılıyordu. Şimdi: bütün kökler görünür başlıklarda (uzun kökler) ya da aynı asetatta geçiyorsa "doğrulanamadı" (uyarı),
        hiçbir kök yoksa ya da tek kök eksikse hâlâ EKSİK. İstenen YAPI (tablo/şema/grafik) gerçek öğe olarak varsa karşılanmış sayılır; başlık/liste karşılamaz.
     B  S4 NBD: senaryo yalnız notta aranıyordu (NBD sözcüğü konuda), "dört yıl boyunca … 120.000 TL" ve "iskonto oranları %8, %12 ve %16" ayrışmıyordu,
        "nakit girişlerinin bugünkü değeri" sütunu eşlenmiyordu. Belirsiz zamanlama (yıl başı) ve karışık para birimi sonuç ÜRETMEZ.
     C  S2 bilgi akışı şeması: CRM/ERP gibi kısaltma düğümleri 4 harf eşiğine takılıp kökü olmayan düğüm sayılıyor, desteklenen kenarlar da düşüyordu (şema listeye indi).
        Etiketi nedensellik bildiren kenar süreç başlığıyla da kanıtsız çizilmez.
     D  Acadia doğal dil: olumsuz buyruk ("altına açıklama yazma") işlem sayılıyordu; açıklama/hesap/okunurluk kök aileleri eksikti (explanation, nereden bulduk, rahat okuyabil…).
   NE SINAMAZ: canlı model davranışı (yeni istem etkisi), gerçek Chrome sohbeti; onlar kabul düzeneğinde ve raporda.
   Çalıştırma:  node tests/sunum-medium-closure.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');
const arr = (x) => (Array.isArray(x) ? x : []);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const derle = (t) => ts.transpileModule(t, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const titleOf = (s) => { const h = arr(s && s.els).find((e) => e && e.type === 'h'); return h ? h.text : ''; };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); return src.replace(a, () => b); };

const inkGerek = (src) => new Function('arr', 'titleOf', cut(src, '  var gerekGovde = function (k) {', '  var syDusenMetin = function') + '; return { gerekDegerle: gerekDegerle };')(arr, titleOf);
const IST = inkGerek(INK);
const B96 = new Function(derle(cut(SRV, 'const B96: any = (() => {', '/* #96 son */')) + '; return B96;')();
const DG = (src) => new Function('arr', 'var deck = { lang: "tr" }; var onDil = function () { return 0; }; var sayiKimlik, sayiSira;' + cut(src, '  var ID_KAT = ', '\n') + '\n' + cut(src, '  var idKat = function', '  var ID_BIRIMKOK') + cut(src, '  var ID_BIRIMKOK', '\n') + '\n' +
  cut(src, '  var idKokler = function', '  /* #90 §8 (onarım)') + cut(src, '  var kokEs = function', '\n') + '\n' + cut(src, '  var SUREC = ', '\n') + '\n' + cut(src, '  var DG_DONGU', '  var dgZincir') + cut(src, '  var dgIliski = function', '  var dgKod = function') + '; return { dgIliski: dgIliski };')(arr);
const G = DG(INK);

/* ---- A ---- */
const deste = (lang, kapak, S, dusen) => ({ lang, yol: { dusen }, slides: [{ lay: 'cover', els: [{ type: 'h', text: kapak, x: 70, y: 40, w: 820, h: 50 }], notes: '' }].concat(S.map(([t, B, ek]) => ({ lay: 'list', els: [{ type: 'h', text: t, x: 70, y: 30, w: 820, h: 50 }, { type: 'ul', text: B.join('\n'), x: 80, y: 120, w: 760, h: 300 }].concat(ek || []), notes: '' }))) });
const D = (t, ifade) => [{ id: null, t, neden: 'bos', gerek: 1, rid: 'g:' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ifade: ifade || '' }];
const sinif = (d) => { const R = IST.gerekDegerle(d); return { eksik: R.eksik, farkli: arr(R.farkli).map((x) => x.ad), kismi: arr(R.farkli).some((x) => x.kismi) }; };

test('A1 başlıklara dağılmış ad (S1/S5 kalıbı): kritik değil, doğrulanamadı (uyarı)', () => {
  const s1 = sinif(deste('tr', 'Sanayi Devrimi ve Avrupa', [['Sanayi Devrimi ve Dönüşümün Adımları', ['Buhar makinesi üretimi hızlandırdı.']], ['Burjuvazi ve Proletarya: Toplumsal Sınıfların Yapı Değişimi', ['Yeni sınıflar doğdu.']]], D('Toplumsal dönüşüm', 'Toplumsal dönüşüm, kentleşme.')));
  assert.deepEqual(s1.eksik, []); assert.ok(s1.farkli.includes('Toplumsal dönüşüm') && s1.kismi);
  const s5 = sinif(deste('en', 'Digital habits', [['Academic Research Evidence', ['Studies report mixed effects.']], ['Methodological Limitations in Digital Behavior Studies', ['Self-report bias is common.']]], D('Research limitations', 'Research limitations and takeaways.')));
  assert.deepEqual(s5.eksik, []); assert.ok(s5.farkli.includes('Research limitations'));
});
test('A2 aynı asetatta farklı satırlarda geçen kökler: doğrulanamadı', () => {
  const r = sinif(deste('en', 'Public health', [['Immunisation Programmes', ['Vaccination campaigns ran in schools.', 'Coverage rose in rural areas.']], ['Challenges', ['Misinformation reduces uptake.']]], D('Vaccination coverage', 'Vaccination coverage.')));
  assert.deepEqual(r.eksik, []); assert.ok(r.farkli.includes('Vaccination coverage'));
});
test('A3 karşı örnek: gerçekten olmayan bölüm EKSİK kalır (kısmi kanıt bile yok / tek kök / kısa kök rastlantısı / dağınık gövde)', () => {
  const yok = (lang, S, ad) => sinif(deste(lang, 'Konu', S, D(ad, ad))).eksik;
  assert.deepEqual(yok('tr', [['Kent Ulaşımı', ['Toplu taşıma yatırımları arttı.']], ['Su Kaynakları', ['Kayıp kaçak oranı düşürüldü.']]], 'Atık yönetimi'), ['Atık yönetimi']);                      /* hiç kök yok */
  assert.deepEqual(yok('en', [['City Transit Plans', ['The community was consulted in two rounds.']], ['Budget', ['The response from banks was positive.']]], 'Community response'), ['Community response']);   /* kökler farklı asetatların gövdesinde */
  assert.deepEqual(yok('tr', [['Hastane Süreçleri', ['Hasta kayıtları dijitalleştirildi.']], ['Güvenlik Önlemleri', ['Bina güvenliği artırıldı.']]], 'Hasta güvenliği'), ['Hasta güvenliği']);      /* hasta ↔ hastane kısa önek rastlantısı */
  assert.deepEqual(yok('en', [['Solar and Wind Basics', ['Capacity doubled in a decade.']], ['Grid Integration', ['Batteries smooth variability.']]], 'Policy incentives'), ['Policy incentives']);
  assert.deepEqual(yok('tr', [['Kanallar', ['Arama motoru reklamları hızlı sonuç verir.']], ['Ölçüm', ['Dönüşüm oranı izlenir.']]], 'Sosyal medya reklamları'), ['Sosyal medya reklamları']);
});
test('A4 mutasyon: kısmi kanıt kuralı kaldırılırsa S1 kalıbı yeniden EKSİK olur', () => {
  const mut = inkGerek(degis(INK, "var kz = b.o.neden === 'dil' ? null : gerekKismi(b); if (kz) {", "var kz = null; if (kz) {"));
  const R = mut.gerekDegerle(deste('tr', 'Sanayi Devrimi', [['Sanayi Devrimi ve Dönüşümün Adımları', ['x.']], ['Burjuvazi ve Proletarya: Toplumsal Sınıfların Yapı Değişimi', ['y.']]], D('Toplumsal dönüşüm', '')));
  assert.deepEqual(R.eksik, ['Toplumsal dönüşüm']);
});
test('A5 istenen YAPI gerçek öğe olarak varsa karşılanır; başlık/liste ya da kenarsız şema karşılamaz', () => {
  const tek = (ad, els, lay) => ({ lang: 'en', yol: { dusen: D(ad, 'x') }, slides: [{ lay: 'cover', els: [{ type: 'h', text: 'Topic', x: 70, y: 40, w: 820, h: 50 }], notes: '' }, { lay: lay || 'list', els: [{ type: 'h', text: ad, x: 70, y: 30, w: 820, h: 50 }].concat(els), notes: '' }] });
  const Z = { x: 80, y: 120, w: 760, h: 300 };
  const tab = { type: 'table', table: { headers: ['Criterion', 'ERP', 'CRM'], rows: [['Focus', 'Operations', 'Customers'], ['Users', 'Finance', 'Sales']] }, ...Z };
  assert.deepEqual(sinif(tek('Comparison table', [tab], 'table')).eksik, []); assert.equal(IST.gerekDegerle(tek('Comparison table', [tab], 'table')).boyut.length, 0);
  assert.ok(IST.gerekDegerle(tek('Comparison table', [{ type: 'ul', text: 'ERP covers finance.\nCRM covers sales.', ...Z }])).boyut.length >= 1, 'yalnız liste yapıyı karşılamaz');
  const dg = (edges) => ({ type: 'mmd', dg: { nodes: ['Sensors', 'Gateway', 'Cloud'], edges }, code: 'x', svg: '<svg/>', ...Z });
  assert.equal(IST.gerekDegerle(tek('Data flow diagram', [dg([[0, 1, 'readings'], [1, 2, 'upload']])], 'diagram')).boyut.length, 0);
  assert.ok(IST.gerekDegerle(tek('Data flow diagram', [dg([])], 'diagram')).boyut.length >= 1, 'kenarsız şema karşılamaz');
  assert.equal(IST.gerekDegerle(tek('Revenue chart', [{ type: 'chart', chart: { type: 'bar', labels: ['2022', '2023'], data: [10, 14] }, ...Z }], 'chart')).boyut.length, 0);
});

/* ---- B ---- bağımsız referans: kesirli (BigInt) iskonto, kuruşa yuvarlama */
const pvRef = (cf, p) => { const S = 10n ** 20n; let t = 0n; cf.forEach((c, k) => { t += (BigInt(Math.round(c * 100)) * S * (100n ** BigInt(k + 1))) / ((100n + BigInt(p)) ** BigInt(k + 1)); }); return Number((t * 2n + S) / (2n * S)) / 100; };      /* kesirli (BigInt) iskonto, TOPLAM tek seferde kuruşa yuvarlanır */
test('B1 S4 kayıtlı senaryo: konu+talimat birlikte okunur, üç oran, yıllık sabit akış ("dört yıl boyunca 120.000 TL")', () => {
  const konu = 'Bir makine yatırımının net bugünkü değer analizi', ins = 'Başlangıç yatırımı 350.000 TL. Yıl sonlarında dört yıl boyunca 120.000 TL net giriş. İskonto oranları %8, %12 ve %16. Vergi ve hurda değeri hariç. Formül, sayısal işlem adımları, duyarlılık tablosu ve sonuçların yorumlanması isteniyor.';
  assert.equal(B96.npvKur(ins), null, 'NBD anahtarı yalnız konuda: talimat tek başına senaryo değildir');
  const P = B96.npvKur(B96.npvMetin(konu, ins)); assert.ok(P); assert.equal(P.projeler[0].i0, 350000); assert.deepEqual(P.projeler[0].cf, [120000, 120000, 120000, 120000]); assert.deepEqual(P.hepsi, [8, 12, 16]);
  const beklenen = { 8: [397455.22, 47455.22], 12: [364481.92, 14481.92], 16: [335781.68, -14218.32] };
  for (const r of [8, 12, 16]) { const t = pvRef([120000, 120000, 120000, 120000], r); assert.equal(t, beklenen[r][0]); assert.equal(Math.round((t - 350000) * 100) / 100, beklenen[r][1]); }
});
test('B2 S4 yanlış tablo (kayıtlı değerler) düzeltilir: üç sütun, dokuz hücre, işaret doğru', () => {
  const konu = 'Bir makine yatırımının net bugünkü değer analizi', ins = 'Başlangıç yatırımı 350.000 TL. Yıl sonlarında dört yıl boyunca 120.000 TL net giriş. İskonto oranları %8, %12 ve %16.';
  const S = [{ title: 'İskonto Oranlarına Göre Duyarlılık Tablosu', bullets: [], notes: '', table: { headers: ['İskonto Oranı', 'Nakit Girişlerinin Bugünkü Değeri', 'Başlangıç Yatırımı', 'Net Bugünkü Değer (NBD)'], rows: [['%8', '397.318 TL', '-350.000 TL', '+47.318 TL'], ['%12', '364.242 TL', '-350.000 TL', '+14.242 TL'], ['%16', '335.253 TL', '-350.000 TL', '-14.747 TL']] } }];
  const iz = B96.npvUygula(B96.npvMetin(konu, ins), S, 'tr'); assert.equal(iz.durum, 'duzeltildi'); assert.equal(iz.eslesmeyen, 0);
  assert.deepEqual(S[0].table.rows.map((r) => [r[1], r[3]]), [['397.455 TL', '+47.455 TL'], ['364.482 TL', '+14.482 TL'], ['335.782 TL', '-14.218 TL']]);
});
const V = (id, metin, i0, cf, rs) => ({ id, metin, i0, cf, rs });
test('B3 sözcük dizilişi/biçim varyantları (TR+EN, sayı sözcükleri, "bin", bugün X\'e mal olur, birden çok oran) bağımsız referansla', () => {
  const L = [
    V('b01', 'NBD analizi. Yatırım maliyeti 90.000 TL. Önümüzdeki on yıl her yıl sonunda 20.000 TL net nakit. İskonto oranı %9.', 90000, Array(10).fill(20000), [9]),
    V('b02', 'NPV evaluation. We invest 75,000 USD today. The project returns 25,000 USD annually for 4 years. Use discount rates of 4%, 8%, 12%.', 75000, Array(4).fill(25000), [4, 8, 12]),
    V('b03', 'Net bugünkü değer. Başlangıç yatırımı 40.000 TL. Nakit girişleri: 1. yıl 10.000 TL, 2. yıl 15.000 TL, 3. yıl 20.000 TL. İskonto oranı %6.', 40000, [10000, 15000, 20000], [6]),
    V('b04', 'NPV of a plant. Initial outlay: 2,000,000 USD. Net cash flow of 600,000 USD at the end of each year over five years. Discount rate 10%.', 2000000, Array(5).fill(600000), [10]),
    V('b05', 'NBD hesabı. İlk yatırım 15 bin TL. Üç yıl boyunca yıllık 6 bin TL net giriş. İskonto oranı %7.', 15000, Array(3).fill(6000), [7]),
    V('b06', 'NBD. Yatırım tutarı 1.000.000 TL; yıl sonlarında 8 yıl süresince 180.000 TL giriş; iskonto oranları %5 ve %10.', 1000000, Array(8).fill(180000), [5, 10]),
    V('b07', 'NPV analysis. The machine costs $150,000 today and generates $48,000 per year for 5 years. Evaluate NPV at 6%, 10% and 15%.', 150000, Array(5).fill(48000), [6, 10, 15]),
    V('b08', 'NBD analizi. İlk yatırım 480.000 TL. Beş yıl boyunca her yıl sonunda 150.000 TL net nakit girişi. İskonto oranları %7, %11 ve %15.', 480000, Array(5).fill(150000), [7, 11, 15]),
  ];
  L.forEach((v) => { const P = B96.npvKur(v.metin); assert.ok(P, v.id + ' ayrışmalı'); assert.equal(P.projeler[0].i0, v.i0, v.id); assert.deepEqual(P.projeler[0].cf, v.cf, v.id); assert.deepEqual(P.hepsi, v.rs.slice().sort((a, b) => a - b), v.id); });
  assert.ok(L.length >= 5, 'en az 5 farklı NBD parametre örneği');
});
test('B4 belirsiz/desteklenmeyen: yıl BAŞI akışı, karışık para birimi, iskonto oranı yok → senaryo kurulmaz (sonuç uydurulmaz)', () => {
  assert.equal(B96.npvKur('NBD hesabı. İlk yatırım 120.000 TL. Her yılın başında 40.000 TL nakit girişi, 4 yıl. İskonto %10.'), null);
  assert.equal(B96.npvKur('NPV. Initial investment 50,000 USD. Annual inflows of 20,000 TL for 3 years. Discount rate 10%.'), null);
  assert.equal(B96.npvKur('NBD. Başlangıç yatırımı 80.000 TL. Her yıl sonunda 30.000 TL, 3 yıl.'), null);
  const S = [{ title: 'NBD', bullets: ['NBD = 5.000 TL'], notes: '', table: { headers: ['a', 'b'], rows: [['x', '1.000 TL']] } }]; const kopya = JSON.stringify(S);
  const iz = B96.npvUygula('NBD hesabı. İlk yatırım 120.000 TL. Her yılın başında 40.000 TL nakit girişi, 4 yıl. İskonto %10.', S, 'tr');
  assert.ok(!iz || iz.durum === 'cozulemedi', 'doğrulandı denmez'); assert.equal(JSON.stringify(S), kopya, 'slayt değişmez');
});
test('B5 aritmetik: bağımsız beklenenler; sıfıra bölme ve desteklenmeyen işleç null (sahte doğrulama yok)', () => {
  [['(1+0.08)^4', 1.36048896], ['120000/(1+0.12)^3', 85413.62973760933], ['(2+3)*4^2/8', 10], ['-5+12/3', -1], ['2^10', 1024], ['((1+0.05)^10-1)/0.05', 12.577892535548828], ['3*(4+5)-6/2', 24], ['(10-15)*(-2)', 10]]
    .forEach(([e, v]) => { const r = B96.akHesap(e, true); assert.ok(r != null && Math.abs(r - v) <= 1e-9 * Math.max(1, Math.abs(v)), e + ' → ' + r); });
  ['1/0', '5/(3-3)', '50 % 8', 'alert(1)'].forEach((e) => assert.equal(B96.akHesap(e, true), null, e));
});
test('B6 mutasyon: konu birleştirmesi (npvMetin) çağrı yerlerinden kalkarsa S4 senaryosu yine kurulmaz', () => {
  ['B96.npvIstem(B96.npvMetin(topic, niyet.talimat), lang)', 'B96.npvUygula(B96.npvMetin(topic, niyet.talimat), slides, lang)', 'B96.npvTemizle(B96.npvMetin(topic, niyet.talimat), slides'].forEach((s) => assert.equal(SRV.split(s).length, 2, 'çağrı yeri: ' + s.slice(0, 60)));
});

/* ---- C ---- */
test('C1 kısaltma düğümleri (CRM, ERP, MES…) kök sayılır: kaynak cümlesi destekliyorsa kenar çizilir, desteksiz kenar düşer (uydurma ilişki yok)', () => {
  const g = { nodes: ['CRM', 'ERP', 'MES', 'Depo'], edges: [[0, 1, 'sipariş'], [1, 2, 'üretim emri'], [1, 3, 'stok hareketi']] };
  const ek = ['Müşteri siparişi CRM üzerinden alınır ve ERP sistemine aktarılır. ERP, onaylanan siparişten üretim emrini MES katmanına iletir.'];
  const r = G.dgIliski(g, 'Bilgi Akışı Şeması', [], '', ek); assert.equal(r.tur, 'kismi'); assert.equal(r.E.length, 2, 'CRM→ERP ve ERP→MES desteklenir; ERP→Depo (cümlede Depo yok) düşer'); assert.equal(r.D.length, 1);
  const hepsi = G.dgIliski(g, 'Bilgi Akışı Şeması', [], '', ek.concat(['ERP depo stok hareketlerini yönetir.'])); assert.equal(hepsi.E.length, 3);
  const yok = G.dgIliski(g, 'Bilgi Akışı Şeması', [], '', ['Şirket bu sistemleri farklı bölümlerde kullanır.']); assert.equal(yok.E.length, 0); assert.equal(yok.tur, 'paralel', 'hiçbir kenar kanıtlı değil: şema listeye iner, ilişki uydurulmaz');
});
test('C2 noktalı virgülle bağlı yan cümleler aynı ilişkiyi taşır', () => {
  const g = { nodes: ['HBYS', 'LIS', 'PACS'], edges: [[0, 1, 'tetkik isteği'], [1, 2, 'görüntü']] };
  const r = G.dgIliski(g, 'Bilgi Akışı', [], '', ['Hekim HBYS üzerinden tetkik isteği verir; istek LIS sistemine düşer.']); assert.equal(r.E.length, 1); assert.equal(r.D.length, 1);
});
test('C3 süreç başlığı ("how …") nedensel etiketli kenarı kanıtsız çizmez; etiketsiz/adım kenarı aynen', () => {
  const nedensel = { nodes: ['Solar capacity', 'Weather variability', 'Grid investment', 'Tariff balance'], edges: [[0, 1, 'effect'], [1, 2, 'requires'], [2, 3, 'determines']] };
  const r = G.dgIliski(nedensel, 'How Variable Renewables Affect the Grid', [], '', ['Weather variability requires additional grid investment, including storage.']); assert.deepEqual(r.E.map((e) => e[2]), ['requires']); assert.equal(r.dusen, 2);
  const adim = { nodes: ['Order received', 'Credit check', 'Shipment'], edges: [[0, 1, ''], [1, 2, '']] };
  const r2 = G.dgIliski(adim, 'Order Fulfilment Steps', ['Step 1: Order received', 'Step 2: Credit check', 'Step 3: Shipment'], '', []); assert.equal(r2.E.length, 2); assert.equal(r2.dusen, 0);
});
test('C4 mutasyon: kısaltma kökü kaldırılırsa S2 kalıbı (CRM/ERP) yeniden kenarsız kalır', () => {
  const mut = DG(degis(INK, 'return k.concat(ks); });', 'return k; });'));
  const g = { nodes: ['CRM', 'ERP'], edges: [[0, 1, 'sipariş']] }; assert.equal(mut.dgIliski(g, 'Bilgi Akışı Şeması', [], '', ['Müşteri siparişi CRM üzerinden alınır ve ERP sistemine aktarılır.']).E.length, 0);
  assert.equal(G.dgIliski(g, 'Bilgi Akışı Şeması', [], '', ['Müşteri siparişi CRM üzerinden alınır ve ERP sistemine aktarılır.']).E.length, 1);
});

/* ---- D ---- */
const DEN = new Function('arr', 'var onYazi = function () { return true; }; var X = function (t) { return t; };' +
  cut(INK, '  var ID_KAT = ', '\n') + '\n' + cut(INK, '  var idKat = function', '  var ID_AY ') + cut(INK, '  var ID_KISA = ', '\n') + '\n' + cut(INK, '  var cleanB = function', '\n') + '\n' +
  cut(INK, '  var sdN = function', '  var sdAyni') + cut(INK, '  var SD_BOL_EK', '  var sdYerel = function') + cut(INK, '  var AC_ORD = ', '  var acSay = function') + cut(INK, '  var SD_IS = [', '  var SD_ACIKLA') +
  cut(INK, '  var AC5_NIYET = ', '  var AC5_DISLA') + cut(INK, '  var AC5_YASAK_OLUMLU', '  var ac5Rota = function') +
  '; return { sdTekrar: sdTekrar, sdTekil: sdTekil, sdBolSatir: sdBolSatir, sdBolUzun: sdBolUzun, acNiyet: acNiyet, ac5Yasak: ac5Yasak, idKat: idKat, SD_IS: SD_IS, ac5AdimGorunur: ac5AdimGorunur };')(arr);
const niyet = (ham) => { const k = DEN.idKat(ham).replace(/\s+/g, ' ').trim(); const a = DEN.acNiyet(k, ham); if (a) return a; for (const [ad, rx] of DEN.SD_IS) if (rx.test(k)) return ad; return null; };
const yasak = (ham) => DEN.ac5Yasak(DEN.idKat(ham).replace(/\s+/g, ' ').trim());
const S1 = 'Türkiye yüksek güneşlenme süresi sayesinde hızlı büyüyen bir güneş enerjisi üretim potansiyeline sahiptir.';
const S2 = '2025 yılı için hedeflenen 18 GW kurulu güç kapasitesi geride bırakılarak 19,6 GW\'a ulaşılmıştır.';
test('D1 madde İÇİNDE tekrar eden cümle kaldırılır; doğrulayıcı kabul eder, sayı/atıf değişmez', () => {
  const eski = [S1, S2 + ' ' + S2 + ' Büyüme lisanssız projelerden gelmektedir. [1]', 'Büyümenin lokomotifi lisanssız projelerdir.'].join('\n');
  const els = [{ id: 'a', type: 'ul', text: eski }]; const o = DEN.sdTekrar({}, els); assert.ok(o.a, 'öneri üretilmeli');
  assert.equal(o.a.split('\n')[1], S2 + ' Büyüme lisanssız projelerden gelmektedir. [1]', 'ilk geçiş kalır, atıf yerinde'); assert.equal(o.a.split('\n').length, 3, 'madde sayısı aynı');
  assert.equal(DEN.sdTekil(eski, o.a, true, []), true); assert.equal(DEN.sdTekil(eski, eski.replace('19,6', '19,7'), true, []), false, 'başka değişiklik doğrulanmaz');
  assert.equal(DEN.sdTekil(eski, o.a.replace('18 GW', '20 GW'), true, []), false, 'sayı oynanırsa doğrulanmaz');
});
test('D2 yineleme karşı örnekleri: farklı atıflı ya da kısa benzer cümle, ilk geçiş korunur; tekrar yoksa öneri yok', () => {
  const b = [{ id: 'a', type: 'ul', text: S1 + ' [1]\n' + S1 + ' [2]' }]; assert.deepEqual(DEN.sdTekrar({}, b), {}, 'atıfı farklı iki madde yineleme değildir');
  assert.deepEqual(DEN.sdTekrar({}, [{ id: 'a', type: 'ul', text: 'Kısa bir. Kısa bir. Başka cümle burada geçer.' }]), {}, 'uzun olmayan cümle yineleme sayılmaz');
  assert.deepEqual(DEN.sdTekrar({}, [{ id: 'a', type: 'ul', text: S1 + '\n' + S2 }]), {});
  const c = DEN.sdTekrar({}, [{ id: 'a', type: 'ul', text: S1 + '\n' + S2 + ' ' + S1 }]); assert.ok(c.a && c.a.split('\n')[1] === S2, 'önceki maddede geçen cümle sonrakinden çıkar');
});
test('D3 uzun madde güvenli noktadan bölünür (cümle sonu, noktalı virgül, ayrıca/ancak); sözcükler ve sayılar korunur', () => {
  const sayi = (t) => (t.match(/\d+(?:[.,]\d+)?/g) || []).join('|'), kel = (t) => t.toLowerCase().replace(/[.,;]/g, '').split(/\s+/).filter(Boolean);
  const a = 'Yüksek Rönesans ideallerine karşı bir tepki olarak daha fazla karmaşıklık ortaya çıkmıştır, ayrıca klasik temaların yeniden kullanımı daha özgür hale gelmiştir [4, 5].';
  const p = DEN.sdBolSatir(a, false); assert.ok(p && p.length === 2); assert.ok(/^Ayrıca klasik temaların/.test(p[1]), 'bağlaç korunur, ikinci parça büyük harfle başlar'); assert.equal(sayi(p.join(' ')), sayi(a)); assert.deepEqual(kel(p.join(' ')), kel(a), 'hiçbir sözcük düşmez');
  const q = DEN.sdBolSatir('The model matches the data well in most cases, however it fails on the tails of the distribution under stress [2].', true); assert.ok(q && /^However it fails/.test(q[1]), 'karşıtlık bağlacı korunur');
  const r = DEN.sdBolSatir('Maliyet yapısı sabit giderlerden oluşur; değişken giderler ise üretim hacmiyle birlikte artış gösterir ve karı belirler.', false); assert.ok(r && r[0].endsWith('.') && /^Değişken giderler/.test(r[1]));
  assert.equal(DEN.sdBolSatir('Kısa bir madde burada.', false), null); assert.equal(DEN.sdBolSatir('Tek parça uzun bir ifade ama bölünecek güvenli bir nokta yok burada gerçekten hiç yok', false), null, 'güvenli nokta yoksa bölünmez');
});
test('D4 madde seçimi: sıra verilmişse o madde, yoksa en uzun madde; öteki maddeler aynı', () => {
  const uzun = 'Kısa bir giriş cümlesi burada geçer. İkinci cümle daha uzun olup konuyu ayrıntılı biçimde açıklar ve örnek verir ayrıca ek bilgi sunar.';
  const e = { type: 'ul', text: ['Kısa madde bir iki üç.', uzun, 'Kısa madde dört beş altı.'].join('\n') };
  const bol = (ham) => DEN.sdBolUzun(e, { ham, k: DEN.idKat(ham), kq: DEN.idKat(ham) }, false);
  const y1 = bol('ikinci maddeyi ikiye böl'); assert.ok(y1); assert.equal(y1.split('\n').length, 4); assert.equal(y1.split('\n')[0], 'Kısa madde bir iki üç.'); assert.equal(y1.split('\n')[3], 'Kısa madde dört beş altı.');
  assert.equal(bol('birinci maddeyi ikiye böl'), null, 'seçilen madde bölünemezse hiçbir şey olmaz'); assert.ok(bol('uzun maddeyi ikiye böl'), 'sıra yok: en uzun');
});
test('D5 doğal dil: eylem ailesi (TR+EN) → doğru niyet; olumsuz buyruk işlem değildir', () => {
  /* geliştirme cümleleri (mühürlü holdout'taki cümleler BURADA YOK) */
  const E = [['altıncı maddeyi listeden kaldırmak istiyorum', 'sil'], ['üçüncü madde gereksiz, listeden at', 'sil'], ['the second bullet has to go, take it out', 'sil'], ['ditch the fourth point', 'sil'], ['remove the sixth bullet please', 'sil'], ['5th point can be removed', 'sil'],
    ['aynı cümle madde içinde iki kez yazılmış', 'yineleme'], ['bu maddede fazlalık var, aynı şeyi tekrar etmiş', 'yineleme'], ['one bullet says the same sentence twice', 'yineleme'], ['this point is redundant and repeats a phrase', 'yineleme'],
    ['şu maddeyi iki parçaya ayıralım', 'bol'], ['uzun maddeyi ikiye bölebilir misin', 'bol'], ['split that long bullet please', 'bol'], ['could you break the last point into two?', 'bol'], ['please separate the long point', 'bol']];
  E.forEach(([c, n]) => assert.equal(niyet(c), n, c));
  ['iki madde ekle', 'add two bullets under it', 'put the list into two columns'].forEach((c) => assert.notEqual(niyet(c), 'bol', 'bölme isteği değil: ' + c));
  ['grafiğin altına açıklama yazma', 'Do not add an explanation under the chart', 'bu maddeyi silme', 'please don\'t delete the third bullet', 'olduğu gibi kalsın', 'leave it as is', 'açıklama eklemeye gerek yok', 'tabloya dokunmayın', 'never change the numbers']
    .forEach((c) => assert.equal(yasak(c), true, 'yasak: ' + c));
  ['grafiğin altına açıklama yaz', 'Add an explanation under the chart', 'bu maddeyi sil', 'delete the third bullet', 'make it readable without changing the numbers', 'sayılara dokunmadan okunur yap', 'don\'t change the data, just explain the chart', 'açıklama ekle ama verileri değiştirme', 'Bu bölüm çok uzun, kısaltma yap']
    .forEach((c) => assert.equal(yasak(c), false, 'olumlu: ' + c));
});
test('D6 mutasyon: yasak koruması, madde içi tekrar ve bölme kaldırılırsa ilgili davranış yeniden bozulur', () => {
  assert.equal(INK.split("if (A.yasak && !A.onceki && !A.hk) return sdBilgi(").length, 2, 'sdIlerle koruması tek yerde (MEDIUM FINAL FIX: A.yasak sdAnla çözümlemesinden gelir)');
  const mut = INK.replace("if (ul) K = K.map(function (b) { var P = sdCumle(b.s);", "if (false) K = K.map(function (b) { var P = sdCumle(b.s);"); assert.notEqual(mut, INK);
  const el = [{ id: 'a', type: 'ul', text: S1 + '\n' + S2 + ' ' + S2 }];
  const M = new Function('arr', 'var onYazi = function () { return true; };' + cut(INK, '  var ID_KAT = ', '\n') + '\n' + cut(INK, '  var idKat = function', '  var ID_AY ') + cut(INK, '  var ID_KISA = ', '\n') + '\n' + cut(INK, '  var cleanB = function', '\n') + '\n' + cut(mut, '  var sdN = function', '  var sdAyni') + '; return sdTekrar;')(arr);
  assert.deepEqual(M({}, el), {}); assert.ok(DEN.sdTekrar({}, el).a);
});
test('D7 hesap adımı zaten görünüyorsa tespit edilir (dürüst iletinin dalı)', () => {
  assert.equal(DEN.ac5AdimGorunur({ els: [{ type: 't', text: 'Yıl 1 PV = 150.000 ÷ 1,15 = 130.435 TL' }] }), true);
  assert.equal(DEN.ac5AdimGorunur({ els: [{ type: 'ul', text: 'Sonuç olumludur.\nTalep arttı.' }] }), false);
});
summary();
