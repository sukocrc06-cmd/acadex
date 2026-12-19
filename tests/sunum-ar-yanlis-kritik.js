/* ==========================================================================
   ACADEX — STUDENT FIRST ARCHITECTURAL RECOVERY · P1-02 SAHTE "EKSİK BÖLÜM" (tests/sunum-ar-yanlis-kritik.js)

   NEDEN VAR (18.12.2026): gerçek kabulde S1/S5 desteleri sahte SECTION_DROPPED aldı: "Tarihsel arka planı" (destede "Tarihsel Arka Plan" başlığı var), "CRM'i tanımla",
   "kullanım amaçları", "İkisini aynı ölçütlere göre", "Akademik kaynaklar (kullan)". Kök nedenler konudan bağımsızdır:
     D1  cümle ortasındaki emir fiili bileşen adında kalıyordu ("CRM'i tanımla");
     D2  modelin çıkardığı YÖNERGE adları ("Akademik kaynaklar kullan", anafora "İkisini …") bölüm sayılıyordu; "kullanım amaçları" bir bölüm değil kullanım BOYUTUdur;
     D3  Türkçe kök eşleşmesi tek ünlülü iyelik/belirtme ekini ("planı" ↔ "plan") tanımıyordu (trGovde / istemci gerekGovde).
   Her düzeltme bir karşı örnekle sınanır: gerçek ikinci konu/gerçek bölüm düşmez, eksik içerik hâlâ eksik sayılır. YENİ API ÇAĞRISI YOK.
   Çalıştırma:  node tests/sunum-ar-yanlis-kritik.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRV = readSource('supabase/functions/sunum-research/index.ts'), INK = readSource('js/acadex-ink.js');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const blok = (() => { const a = SRV.indexOf('const B96: any = (() => {'), b = SRV.indexOf('/* #96 son */', a); assert.ok(a > 0 && b > a, '#96 bloğu'); return SRV.slice(a, b); })();
const B96 = new Function(derle(blok) + '; return B96;')();
const dilim = (kaynak, a, b) => { const i = kaynak.indexOf(a), j = kaynak.indexOf(b, i + 1); assert.ok(i > 0 && j > i, 'dilim: ' + a.slice(0, 40)); return kaynak.slice(i, j); };
const hep = () => 'ok';
const S = (o) => Object.assign({ title: 'x', bullets: [], stats: [], notes: '' }, o);

/* gerçek kabul istekleri (kurgusal öğrenci istekleri; kişisel veri yok) */
const S1 = 'Tarihsel arka planı anlat. Önemli gelişmeleri kronolojik bir zaman çizelgesiyle göster. Neden-sonuç ilişkilerini açıkla. Kentleşmeyi, çalışma hayatındaki dönüşümü ve ekonomik etkileri ayrı başlıklarda işle. Akademik kaynaklar kullan.';
const S5 = 'ERP ve CRM\'i tanımla ve kullanım amaçlarını açıkla. İkisini aynı ölçütlere göre bir tabloda karşılaştır. İş süreçlerini ve ERP-CRM entegrasyonunu bir şemayla göster. Avantajları ve sınırlılıkları ayrı başlıklarda ver. Akademik kaynaklar kullan.';
const ad = (G) => G.bilesen.map((b) => b.ad);

/* ============================ D1: cümle ortasındaki emir fiili ============================ */
test('D1a gerçek S5: "ERP ve CRM\'i tanımla ve kullanım amaçlarını açıkla" → bileşenler ERP ve CRM (fiil adın parçası değil); kullanım amaçları BOYUT', () => {
  const G = B96.gereksinim('ERP ve CRM', S5, 'tr', 10, () => 7);
  assert.deepEqual(ad(G).slice(0, 2), ['ERP', 'CRM'], ad(G).join(' | ')); assert.ok(!ad(G).some((x) => /tan[ıi]mla|ama[çc]/i.test(x)), 'fiil ve boyut ad olmamalı: ' + ad(G).join(' | '));
  assert.ok(G.boyut.includes('kullanim'), 'kullanım boyutu bileşenlere bağlanmalı: ' + JSON.stringify(G.boyutBilesen));
});
test('D1b karşı örnek: iki gerçek konu ("Enflasyonu tanımla ve işsizliğin etkilerini açıkla") ikisi de bileşen kalır — fiil ayıklaması konu düşürmez', () => {
  const G = B96.gereksinim('Makroekonomi', 'Enflasyonu tanımla ve işsizliğin etkilerini açıkla.', 'tr', 10, () => 7), a = ad(G).map((x) => x.toLocaleLowerCase('tr'));
  assert.ok(a.some((x) => /^enflasyon/.test(x)) && a.some((x) => /i[şs]sizli[ğg]in etkileri|i[şs]sizlik/.test(x)), a.join(' | ')); assert.ok(!a.some((x) => /tan[ıi]mla|a[çc][ıi]kla/.test(x)), a.join(' | '));
});
test('D1c karşı örnek: ad içinde GEÇEN fiil sözcüğü ya da fiille biten gerçek ad aynen kalır ("Bilgi tanımlama süreci" ad, "…tanımla" eki yalnız ad SONUNDA emir kipi)', () => {
  const G = B96.gereksinim('Bilgi sistemleri', 'Bilgi tanımlama süreci ve veri modelleme yaklaşımını açıkla.', 'tr', 10, () => 7), a = ad(G).map((x) => x.toLocaleLowerCase('tr'));
  assert.ok(a.some((x) => /tan[ıi]mlama/.test(x)), a.join(' | '));
});

/* ============================ D2: yönerge adları bölüm değildir ============================ */
test('D2a modelin çıkardığı yönerge adları reddedilir: kaynak kalitesi ("Akademik kaynaklar kullan", "Use peer-reviewed sources") ve anafora ("İkisini …", "Both …")', () => {
  const R = (name, quote) => B96.reqDogrula([{ name, quote }], S5 + ' Use peer-reviewed sources. Compare both of them.');
  assert.equal(R('Akademik kaynaklar kullan', 'Akademik kaynaklar kullan.').oge.length, 0); assert.equal(R('İkisini aynı ölçütlere göre', 'İkisini aynı ölçütlere göre bir tabloda karşılaştır.').oge.length, 0);
  assert.equal(R('Use peer-reviewed sources', 'Use peer-reviewed sources.').oge.length, 0); assert.equal(R('Both', 'Compare both of them.').oge.length, 0);
  assert.equal(R('Akademik kaynaklar kullan', 'Akademik kaynaklar kullan.').yonerge, 1, 'sayaç yönerge adedini söyler (ret nedeni görünür)');
});
test('D2b karşı örnek: adında "kaynak"/"referans" geçen GERÇEK konular reddedilmez ("Kaynak yönetimi", "Sources of inflation", "Referans modeli", "Kaynak dağılımı")', () => {
  [['Kaynak yönetimi', 'Kaynak yönetimini açıkla.'], ['Sources of inflation', 'Explain the sources of inflation.'], ['Referans modeli', 'Referans modeli anlat.'], ['Kaynak dağılımı', 'Kaynak dağılımını incele.']]
    .forEach(([n, q]) => assert.equal(B96.reqDogrula([{ name: n, quote: q }], q).oge.length, 1, n));
});
test('D2c karşı örnek: anafora olmayan adlar etkilenmez ("İkinci ölçüt", "Both-sided markets" gibi gerçek adlar)', () => {
  [['İkinci ölçüt', 'İkinci ölçütü anlat.'], ['Both-sided markets', 'Explain both-sided markets.'], ['Onlarca ülke', 'Onlarca ülkeyi karşılaştır.']].forEach(([n, q]) => {
    const r = B96.reqDogrula([{ name: n, quote: q }], q);
    if (n === 'Onlarca ülke') assert.equal(r.oge.length, 0, 'onlarca = anafora kökü ("onlar…") bilinçli kapsam: sayı sözcüğü ad değildir'); else assert.equal(r.oge.length, 1, n);
  });
});

/* ============================ D3: Türkçe kök eşleşmesi ============================ */
const trSrv = new Function(derle('const trGovde = ' + dilim(SRV, 'const trGovde = (k0: string) =>', '\n  /* birim:').replace(/^const trGovde = /, '').replace(/;\s*$/, '') + '; return trGovde;'))();
const trIst = new Function(dilim(INK, '  var gerekGovde = function (k) {', '  var gerekKat = ') + '; return gerekGovde;')();
test('D3a sunucu trGovde ile istemci gerekGovde AYNI sonucu verir (eşlik; 60 sözcük)', () => {
  const W = ['plani', 'plan', 'tarihi', 'sistemi', 'sistem', 'tanimi', 'enflasyonun', 'issizligin', 'amaclari', 'rates', 'class', 'sanayi', 'enerji', 'menu', 'alumni', 'devrimi', 'sorunlari', 'avantajlari', 'sinirliliklari', 'entegrasyonu', 'musteri', 'iliskileri', 'yonetimi', 'kaynaklari', 'denetimli', 'regresyonu', 'agaclari', 'modeli', 'verisi', 'kuru', 'analizi', 'sonucu', 'cevresi', 'surecleri', 'tablosu', 'grafigi', 'maliyeti', 'fiyati', 'oranlari', 'hizmeti', 'uretimi', 'pazari', 'gelisimi', 'toplumu', 'devleti', 'ulkeleri', 'yapisi', 'ekonomisi', 'ticareti', 'isgucu', 'sermayesi', 'teknolojisi', 'fabrikasi', 'kentlesmesi', 'etkileri', 'nedenleri', 'sonuclari', 'bilgisi', 'tarimi'];
  W.forEach((w) => assert.equal(trSrv(w), trIst(w), w));
});
test('D3b gerçek S1: "planı" ↔ başlıkta "Plan", "tarihi" ↔ "Tarih" kökte eşleşir; kök ≥ 4 harf kalır', () => {
  assert.equal(trSrv('plani'), 'plan'); assert.equal(trSrv('tarihi'), 'tarih'); assert.equal(trSrv('sistemi'), 'sistem'); assert.ok(trSrv('plani').length >= 4);
});
test('D3c karşı örnek: kısa/yabancı kökler ve ünlüyle biten çiftler korunur ("menu" 4 harf dokunulmaz; "radii" -ii ünlü+ünlü; "plan" değişmez; ≥5 harf şartı)', () => {
  assert.equal(trSrv('menu'), 'menu'); assert.equal(trSrv('plan'), 'plan'); assert.equal(trSrv('radii'), 'radii'); assert.equal(trSrv('tani'), 'tani'); assert.equal(trSrv('hali'), 'hali');
});
test('D3d gerçek S1 uçtan uca: "Tarihsel arka planı" bileşeni "Tarihsel Arka Plan: …" başlıklı içerikli asetatla KARŞILANIR; bu içerik yoksa hâlâ EKSİK (karşı örnek)', () => {
  const G = B96.gereksinim('Sanayi Devrimi', S1, 'tr', 8, () => 5), tar = ad(G).find((x) => /tarihsel/i.test(x)); assert.ok(tar, ad(G).join(' | '));
  const var_ = S({ title: "Tarihsel Arka Plan: İngiltere'nin Sahip Olduğu Avantajlar", bullets: ['Sanayi Devrimi öncesinde tarım devrimi nüfus artışı ve işgücü sağladı.', 'Sanayi Devrimi kömür ve demir yataklarıyla fabrika üretimini hızlandırdı.', 'Sömürge ticareti Sanayi Devrimi sermaye birikimini destekledi.'] });
  assert.ok(!B96.gerekEksik(G, [var_], hep).includes(tar), 'içerik var: eksik sayılmamalı');
  const yok = S({ title: 'Kentleşme ve Toplumsal Dönüşüm', bullets: ['Şehirler hızla büyüdü ve konut sorunları ortaya çıktı.', 'İşçi sınıfı fabrika çevresinde yoğunlaştı.', 'Kamusal altyapı yetersiz kaldı.'] });
  assert.ok(B96.gerekEksik(G, [yok], hep).includes(tar), 'içerik yok: eksik sayılmalı (gerçek eksik gizlenmez)');
});
test('D3e gerçek S1: "Akademik kaynaklar kullan." deterministik ayrıştırıcıda bileşen değildir (kaynak kuralı özellik olarak kalır)', () => {
  const G = B96.gereksinim('Sanayi Devrimi', S1, 'tr', 8, () => 5); assert.ok(!ad(G).some((x) => /kaynak/i.test(x)), ad(G).join(' | ')); assert.equal(G.ozellik.kaynak, true);
});

/* ============================ istemci eşliği: boyut işareti ============================ */
test('E1 sunucu BOYUT_ISARET.kullanim ile istemci birebir aynı (kullanım amacı boyutu)', () => {
  const al = (k) => { const i = k.indexOf('kullanim: /kullanim alan|kullanim amac'); assert.ok(i > 0, 'kullanim satırı'); return k.slice(i, k.indexOf('/,', i) + 1); };
  assert.equal(al(SRV), al(INK)); assert.match(al(INK), /\\bamac/);
});

/* ============================ GEO: başlık biçimi yer değildir ============================ */
const YER = (() => { const k = dilim(INK, '  var BV_YER_GENEL = ', '  var bvAnar = function'); return new Function(k + '; return { bvYerler: bvYerler };')(); })();
test('G1 gerçek S2/S3: "… in Urban Architecture", "… in Diagnostic Testing" başlık biçimli ifadeler yer SAYILMAZ (sahte GEO_MISMATCH kökü)', () => {
  assert.deepEqual(YER.bvYerler('Role of sensors in Urban Architecture'), []); assert.deepEqual(YER.bvYerler('Smart City Components in Urban Architecture'), []);
  assert.deepEqual(YER.bvYerler('Key Metrics in Diagnostic Testing'), []); assert.deepEqual(YER.bvYerler('Applications in Healthcare'), []);
  assert.deepEqual(YER.bvYerler('IoT data flow at Smart City'), []);
});
test('G2 karşı örnek: gerçek yerler hâlâ yerdir — yer listesindekiler (ülke/şehir, başlıkta bile) ve akan metindeki tek sözcüklü bilinmeyen yerler (Flanders, Harare); Türkçe "-da/-de" ekli adlar', () => {
  assert.deepEqual(YER.bvYerler('Solar Capacity in Turkey'), ['türkiye'], 'listedeki yer başlıkta da yerdir (TR/EN eşdeğeri tek kimlik)');
  assert.ok(YER.bvYerler('In Flanders, around 40 major workshops were active.').includes('flanders'), 'akan metinde bilinmeyen tek sözcüklü yer');
  assert.ok(YER.bvYerler('The measurements were collected in Harare during the dry season.').includes('harare'));
  assert.ok(YER.bvYerler("Kayseri'de kurulu güç arttı").includes('kayseri'), 'Türkçe belirteçli kalıp aynen');
  assert.ok(YER.bvYerler('Workshops in Florence were active').includes('florence') || YER.bvYerler('Workshops in Florence were active').includes('floransa'));
});
test('G3 karşı örnek: iki sözcüklü bilinmeyen başlık öbeği ("in Urban Architecture") akan metinde de yer değildir; iki sözcüklü gerçek yer yer listesindeyse yerdir ("in South Korea")', () => {
  assert.deepEqual(YER.bvYerler('Sensors were deployed widely in Urban Architecture projects across the sector.'), []);
  assert.ok(YER.bvYerler('Sales grew strongly in South Korea last year').length >= 1);
});

/* ============================ P1-03 şema/diyagram ============================ */
const DG = new Function(derle(dilim(SRV, 'const diyagramOf = (x: any', '\n/* #95-R4H B03')) + '; return diyagramOf;')();
const dg0Ifade = (() => { const m = SRV.match(/const dg0 = (.+?);\n/); assert.ok(m, 'çağrı yerinde dg0 normalleştirmesi'); return new Function('s', 'return ' + m[1] + ';'); })();
const tmz = (t) => String(t || '').trim(), hepOk = () => true;
/* gerçek S5 yazım yanıtından (kayıtlı ham model çıktısı): model düğüm/kenarı `diagram` nesnesine DEĞİL slaytın kendisine yazmıştı */
const S5_SLAYT = { title: 'İş Süreçleri ve ERP-CRM Entegrasyon Modeli', kind: 'diagram', nodes: ['Müşteri Etkileşimi (CRM Ön Ofis)', 'Veri Aktarımı ve Entegrasyon', 'Sipariş ve Stok Yönetimi', 'Arka Ofis ve Üretim (ERP)'], edges: [[0, 1, 'müşteri verisi'], [1, 2, 'sipariş aktarımı'], [2, 3, 'süreç koordinasyonu']], dir: 'LR', bullets: ['Ön ve arka ofis köprüsü [1, 5].'] };
test('H1 gerçek S5: düz `nodes/edges/dir` yazılmış şema (kullanıcının açıkça istediği ERP–CRM şeması) sessizce listeye İNMEZ — gerçek diyagram olur', () => {
  const g = DG(dg0Ifade(S5_SLAYT), tmz, hepOk); assert.ok(g, 'diyagram kurulmalı'); assert.equal(g.nodes.length, 4); assert.equal(g.edges.length, 3); assert.equal(g.yon, 'LR');
  assert.equal(DG(S5_SLAYT.diagram, tmz, hepOk), null, 'eski davranış (yalnız s.diagram): null → liste (bu hata kökü)');
});
test('H2 karşı örnek: `diagram` nesnesi varsa o önceliklidir; geçersiz şema (tek düğüm, yinelenen düğüm, 9 düğüm, kaynaksız sayı) hâlâ reddedilir; kenarsız şema düğüm zincirine düşer; uydurma ilişki yok', () => {
  const nested = { diagram: { nodes: ['A1', 'B1'], edges: [[0, 1, 'x']], dir: 'TD' }, nodes: ['Z1', 'Z2', 'Z3'] }; const g = DG(dg0Ifade(nested), tmz, hepOk); assert.deepEqual(g.nodes, ['A1', 'B1']); assert.equal(g.yon, 'TD');
  assert.equal(DG(dg0Ifade({ nodes: ['Tek'] }), tmz, hepOk), null, 'tek düğüm'); assert.equal(DG(dg0Ifade({ nodes: ['A', 'A'] }), tmz, hepOk), null, 'yinelenen düğüm');
  assert.equal(DG(dg0Ifade({ nodes: Array.from({ length: 9 }, (_, i) => 'N' + i) }), tmz, hepOk), null, '9 düğüm'); assert.equal(DG(dg0Ifade({ nodes: ['Pay 45%', 'Ödeme'] }), tmz, () => false), null, 'doğrulanmamış sayı');
  const z = DG(dg0Ifade({ nodes: ['Girdi', 'İşlem', 'Çıktı'] }), tmz, hepOk); assert.deepEqual(z.edges.map((e) => e.slice(0, 2)), [[0, 1], [1, 2]], 'kenar yoksa yalnız doğrusal sıra (yeni ilişki icat edilmez)');
  assert.equal(dg0Ifade({ title: 'x', kind: 'list', bullets: ['a'] }), null, 'şema alanı olmayan slayt: null (liste kalır)');
  const gec = DG(dg0Ifade({ nodes: ['A1', 'B1', 'C1'], edges: [[0, 5, 'x'], [1, 1, 'y'], [0, 1, 'ok']] }), tmz, hepOk); assert.deepEqual(gec.edges, [[0, 1, 'ok']], 'geçersiz kenarlar atılır, geçerli kalır');
});
const mmdTemizle = new Function(dilim(INK, '  var mmdTemizle = function', '  var renderMmd = function') + '; return mmdTemizle;')();
test('H3 gerçek S2: çift kaçışlı "&amp;amp;" tek kaçışa iner (ekranda "&amp;" yazmaz); normal "&amp;", "&lt;" ve kaçışsız metin aynen kalır; renderMmd bu temizliği kullanır', () => {
  assert.equal(mmdTemizle('<tspan>Sensors &amp;amp;Gateways</tspan>'), '<tspan>Sensors &amp;Gateways</tspan>'); assert.equal(mmdTemizle('<tspan>Cloud &amp; API</tspan>'), '<tspan>Cloud &amp; API</tspan>');
  assert.equal(mmdTemizle('a &amp;lt; b &amp;quot;x&amp;quot; &amp;#39;'), 'a &lt; b &quot;x&quot; &#39;'); assert.equal(mmdTemizle('Risk &lt; 5 &gt; 3'), 'Risk &lt; 5 &gt; 3'); assert.equal(mmdTemizle(''), ''); assert.equal(mmdTemizle(null), '');
  assert.match(INK, /return m \? mmdTemizle\(m\[0\]\)\.replace\(/, 'renderMmd SVG çıktısını temizler');
});

summary();
