/* ==========================================================================
   ACADEX — #90 §8 SAYI VE KANIT (tests/sunum-90-sayi.js)

   NEDEN VAR (05.12.2026, #90 §8):
     - idKimlik büyük harfli kimliği yalnız harfleriyle alıyordu ("5G" → "g", "DSG2" → "dsg", "CO2" → "co"); idKarar ve kkCapraz kimliği
       [^a-z0-9] sınırıyla aradığı için rakama yapışık harf hiç bulunmuyordu: "5G subscriptions reached 40% in 2024." kaynakta birebir
       varken karar_yok, "5G"siz aynı cümle supported. Kimlik artık harf+rakam dizgisinin tamamı (5g, dsg2, co2, q4, h5n1).
     - Sayı ayrıştırıcıları ayrı kurallar kullanıyordu: numKey "20 398"i iki sayı, edSayiTok "2023 300"ü tek sayı okuyordu; atıf [12],
       COVID-19, DSC2/CO2/H5N1, Industry 4.0 rakamları numKey/edSayiTok/gpOlcumSay'da sayı sayılıyordu. Tek yer: sayiDiz (sayiKimlik +
       harfe yapışık kuralı, sayiCoz/bvSayilar ile aynı).
     - Kanıt durumları ayrı: bekliyor (kota/sıklık/bütçe) ≠ kontrol yapılamadı (sağlayıcı hatası, dönmeyen sonuç) ≠ model sonucu reddedildi
       (sunucu şeması 'red', istemci bekçisi 'bekci'); hiçbiri "desteklenmiyor/kanıt yok" görünmez. Satır, rozet kanıt payı ve İyileştirme
       Merkezi özeti aynı sınıflandırmayı (idSinif) kullanır.
     - Sunucu: reddedilen iddia 'red', hiç dönmeyen 'donmedi', okunamayan yanıt 'yanit'; günlükte ret kategorileri (yalnız sayı). Groq 429
       geri çekilmesi birincil Gemini yolunu kapatmaz (canlı "n:2 istek:0 durum:kota"). Sonuç dönmeyen iddiaların nedeni (atlanan: kota/zaman/
       hata/yanit/red/donmedi) ve sığmayan iddia sayısı günlükte (canlı "n:20 sonuc:10 durum:kismi" nedeni görünmüyordu); yalnız sayı.
     - sayiCoz birimi iki uçta yinelenen aralığı ("%15–%22", "yüzde 15 ila yüzde 22", "15%–22%", "between 15% and 22%") iki ayrı değer
       okuyordu; "%15-22" ise aralıktı: aynı aralık iddiası kaynağın yazımına göre "kısmen" kalıyordu.
     - Onarım (şüpheci doğrulama): (1) harf+rakam kimliği birebir arandığında yazım çeşidi kaçıyordu (CO₂/CO2, FY 2024/FY2024, SDG 3, PM 2.5,
       3-D, G-20, 15 GB): idAlt alt simge rakamı çevirir, idKimVar harf↔rakam geçişinde ayraca hoşgörülü arar, idKimAnah öneri denetiminde
       (onKayip, onDenetle) yazım çeşidini ad değişikliği saymaz; 5G ↔ 4G, DSG2 ↔ DSC2, H5N1 ↔ H5N2, CO2 → CO yine ayrı. (2) Birimi yinelenen
       üç uçlu dizi ("%10-%20-%30", "$1-$2-$3") aralık değil, seri değerleri. (3) Kimlikten hemen sonra gelen sayı ("CO2 450 ppm", "Q1 250",
       "COVID-19 120 000") boşluklu binlik diye kimliğin rakamıyla birlikte atlanıyordu: atlanan eşleşme ilk boşluktan yeniden taranır
       (sayiDiz ve sayiCoz; sayiCoz'da yamadan önce de vardı).
   Canlı sağlayıcı çağrısı yok; bütün yanıtlar sahte. Sahte yanıtla geçen test canlı başarı değildir.
   Çalıştırma:  node tests/sunum-90-sayi.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource, sliceDeclaration, makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const srv = read(SRV_PATH);
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();

/* ---------- istemci dilimleri ---------- */
const SK = cut(ink, '  var ID_SAYI_ON = ', '  /* metin → ölçü');      /* ID_SAYI_ON/ID_SURUM_ON + sayiKimlik + sayiDiz */
const BVM = satir(ink, '  var bvM = function');
const BVS = cut(ink, '  var bvSayilar = function (t, kural) {', '  var bvBirim = ');
const VT = cut(ink, '  var vtSayi = function', '  var vtBaslik = ');
const P = new Function(SK + BVM + '\n' + BVS + VT + satir(ink, '  var ON_ATIF = ') + '\n' + satir(ink, '  var onSayilar = function') + '\n' + cut(ink, '  var onDegerler = function', '  var onTip = ') +
  satir(ink, '  var numKey = function') + '\n' + satir(ink, '  var edSayiTok = function') + '\n' + satir(ink, '  var gpOlcumSay = function') + '\n' + ink.split('\n')[ink.split('\n').findIndex((l) => l.startsWith('  var gpOlcumSay = function')) + 1] +
  '\nreturn { sayiDiz, bvSayilar, vtSayi, onDegerler, onSayiYeni, numKey, edSayiTok, gpOlcumSay };')();

const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') +
  satir(ink, '  var bvK = function') + '\n' + BVM + '\n' + cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ADLAR = ['sayiCoz', 'sayiDiz', 'idKimlik', 'idKarar', 'idSinif', 'idSatirDurum', 'kontrolSatir', 'kontrolBolum', 'kontrolSozluk', 'ID_KOD', 'kyHash', 'kyCapa', 'kyKayit', 'iddiaKontrol', 'idGuncel', 'idK'];
const fabrika = (IBx) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB + IBx + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + ' };');
const FAB = fabrika(IB);
const kur = (o) => { o = o || {}; return (o.fab || FAB)(arr, txt, titleOf, { mark: 1 }, kunyeSahibi, o.deck || { slides: [] }, o.fn || (() => Promise.reject(new Error('ağ yok'))), () => {}, () => o.dil || 'tr', X, o.window || {}); };
const C = kur();
const sec = (F, ps) => ({ parcalar: ps.map((m, i) => { const sid = 'w' + F.kyHash('kaynak' + i); return { sid, pid: 'p' + F.kyHash(sid + '|' + m), metin: m, tur: 'web' }; }), tam: true });
const karar = (F, m, ps) => { const r = F.idKarar(m, sec(F, ps)); return (r.durum || '-') + ' ' + r.kod; };
const desteKur = (F, satirlar) => {
  const kay = {}, sl = { id: 's1', lay: 'text', els: [] };
  satirlar.forEach((s, i) => {
    const e = { id: 'e' + i, type: 't', text: s.metin }, h = F.kyHash(F.kyCapa(e)[0]);
    const kanit = s.parcalar.map((m, j) => { const sid = 'w' + F.kyHash('kaynak' + (i * 10 + j)); const k = kay[sid] = kay[sid] || { sid, n: Object.keys(kay).length + 1, tur: 'web', baslik: 'Kaynak', url: 'https://ornek.org/' + i, site: 'ornek.org', parca: [] };
      const pid = 'p' + F.kyHash(sid + '|' + m); if (!k.parca.some((x) => x.pid === pid)) k.parca.push({ pid, metin: m, yer: null, tur: 'pasaj' }); return { sid, pid, rol: 'aday' }; });
    e.iddia = [{ cid: 'c' + F.kyHash('s1|' + e.id + '|' + h + '|0'), text: s.metin, h, tur: 't', durum: 'unverified', kanit }];
    sl.els.push(e);
  });
  return { slides: [sl], kaynaklar: Object.values(kay) };
};
const iddiaOf = (d) => d.slides[0].els.map((e) => e.iddia[0]);
const sahteFn = (cevap) => { const f = (ad, g) => { f.n++; return Promise.resolve().then(() => cevap(g)); }; f.n = 0; return f; };

/* ---------- sunucu (iddia-dogrulama ile aynı dilim) ---------- */
const SRV_AD = ['GUVENSIZ', 'ID_MAX_IDDIA', 'ID_MAX_ISTEK', 'ID_ISTEK_IDDIA', 'ID_MAX_PARCA', 'ID_PARCA_BOY', 'ID_MAX_BAYT', 'ID_METIN_BOY', 'ID_MODEL', 'ID_UC', 'ID_ZAMAN_MS', 'ID_MAX_YANIT', 'ID_NEDEN',
  'ID_KULLANICI_N', 'ID_KULLANICI_MS', 'ID_GERI_MS', 'ID_KARAR', 'ID_ILISKI', 'ID_KONTROL', 'idHash', 'idAcik', 'ID_SISTEM', 'idIstekTemizle', 'idGovde', 'idBayt', 'idPaketle', 'idDogrula', 'idDurum', 'GROQ_GERIDE', 'iddiaIsle'];
const SRV_JS = ts.transpileModule(readSource(SRV_PATH), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const SRV_BAS = SRV_AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(SRV_JS));
const sunucu = () => new Function(SRV_BAS.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n') + '\nreturn { ' + SRV_AD.join(', ') + ' };')();
const S0 = sunucu();
const sParca = (sid, m) => ({ sid, pid: 'p' + S0.idHash(sid + '|' + m), metin: m });
const sIddia = (i, metin, ps) => ({ cid: 'c' + S0.idHash('iddia' + i), metin, parcalar: ps.map((m, j) => sParca('w' + S0.idHash('k' + i + '.' + j), m)) });
const govde = (iddialar) => ({ action: 'iddia_dogrula', v: 1, dil: 'tr', iddialar });
const sahteFetch = (yanit) => { const f = async (url, init) => { f.n++; const g = JSON.parse(init.body); const y = yanit(JSON.parse(g.messages[1].content));
  if (y && typeof y === 'object' && y.status) return { ok: false, status: y.status, text: async () => 'x' };
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: y } }] }) }; }; f.n = 0; return f; };
const ortam = (fetch, o) => Object.assign({ env: (k) => (k === 'GROQ_API_KEY' ? 'test-anahtar' : undefined), fetch, acik: async () => true, simdi: Date.now, rid: () => 'rid000000001' }, o || {});
const yanitla = (fnc) => (girdi) => JSON.stringify({ results: girdi.claims.map(fnc).filter(Boolean) });

/* ------------------------------ A: ayrıştırıcı eşliği ------------------------------ */
test('A1 kimlik dizgileri hiçbir ayrıştırıcıda sayı değil: DSC2, DSG2, 5G, CO2, H5N1, COVID-19, IL-6, SARS-CoV-2, Industry 4.0, [3, 5]', () => {
  ['DSC2 ve DSG2 genleri', '5G ağları', 'CO2 salımı', 'H5N1 virüsü', 'COVID-19 dönemi', 'IL-6 düzeyi', 'SARS-CoV-2', 'Industry 4.0', 'Kaynak [3, 5]'].forEach((t) => {
    assert.deepEqual(C.sayiCoz(t), [], 'sayiCoz ' + t); assert.deepEqual(P.bvSayilar(t), [], 'bvSayilar ' + t);
    assert.deepEqual(P.numKey(t), [], 'numKey ' + t); assert.deepEqual(P.edSayiTok(t), [], 'edSayiTok ' + t); assert.equal(P.gpOlcumSay(t), 0, 'gpOlcumSay ' + t);
  });
});
test('A2 boşluklu ve noktalı binlik aynı değer: "20 398" tek sayı her yerde; 20.398/20,398 belirsiz yazım tahmin edilmez (sayiCoz/vtSayi) ama karşılaştırmada iki okuma da izinli', () => {
  const t = '20 398 kişi';
  assert.equal(C.sayiCoz(t)[0].deger, 20398); assert.deepEqual(P.bvSayilar(t).map((x) => x.v), [20398]);
  assert.deepEqual(P.numKey(t), ['20398'], 'numKey önce "20","398" okuyordu'); assert.deepEqual(P.edSayiTok(t), ['20398']); assert.equal(P.gpOlcumSay(t), 1, 'gp önce 2 sayıyordu');
  ['20.398', '20,398'].forEach((y) => { assert.equal(C.sayiCoz(y)[0].belirsiz, 1, y); assert.deepEqual(C.sayiCoz(y)[0].adaylar.slice().sort(), [20.398, 20398], y); assert.equal(P.vtSayi(y).v, null, y); assert.deepEqual(P.numKey(y), ['20398']); });
  assert.equal(P.onSayiYeni('Başvuru 20 398 kişi.', 'Başvuru 20.398 kişi.'), false, 'onSayiYeni değerle karşılaştırır');
  assert.equal(P.onSayiYeni('Başvuru 20,398 kişi.', 'Başvuru 20 398 kişi.'), false);
  assert.deepEqual(P.edSayiTok('2023 300 otobüs'), ['2023', '300'], 'edSayiTok önce "2023300" tek sayı okuyordu');
});
test('A3 aralık, yüzde, birim, para, yıl aralığı: sayiCoz türü/boyutu, öteki ayrıştırıcılar aynı değerler', () => {
  ['yüzde 15 ila yüzde 22', '%15–%22', 'yüzde 15 ila 22', '%15-22', '15%–22%', 'between 15% and 22%'].forEach((t) => { assert.deepEqual(C.sayiCoz(t).map((o) => [o.tur, o.deger, o.alt, o.ust]), [['yuzde', undefined, 15, 22]], t); assert.deepEqual(P.numKey(t), ['15', '22']); assert.equal(P.gpOlcumSay(t), 2); });
  assert.deepEqual(C.sayiCoz('%1-%1-%1').map((o) => o.deger), [1, 1, 1], 'ikinci uç büyük değil: seri değerleri aralık değil');
  assert.deepEqual(C.sayiCoz('%5 - %3').map((o) => o.deger), [5, 3]); assert.deepEqual(C.sayiCoz('15% – 22 kişi').map((o) => o.tur), ['yuzde', 'kisi'], 'sonek % ikinci uçta yoksa aralık değil');
  assert.deepEqual(C.sayiCoz('$1–$2 million').map((o) => [o.para, o.alt, o.ust, o.olcek]), [['USD', 1, 2, 1e6]]); assert.deepEqual(C.sayiCoz('$1–€2').map((o) => o.para), ['USD', 'EUR'], 'farklı birim aralık değil');
  assert.deepEqual(C.sayiCoz('1 MW + 2 MWh').map((o) => [o.deger, o.boyut]), [[1, 'guc'], [2, 'enerji']]); assert.deepEqual(P.edSayiTok('1 MW + 2 MWh'), ['1', '2']);
  assert.deepEqual(C.sayiCoz('500 kWh – 1 MWh').map((o) => [o.deger, o.boyut]), [[500, 'enerji'], [1, 'enerji']]); assert.deepEqual(P.bvSayilar('500 kWh – 1 MWh').map((x) => x.v), [500, 1]);
  const d = C.sayiCoz('$100,000')[0]; assert.equal(d.para, 'USD'); assert.ok(d.adaylar.includes(100000)); assert.deepEqual(P.bvSayilar('$100,000').map((x) => x.v), [100000]); assert.deepEqual(P.numKey('$100,000'), ['100000']);
  const y = C.sayiCoz('1508–1511')[0]; assert.deepEqual([y.tur, y.alt, y.ust], ['yil', 1508, 1511]); assert.equal(P.gpOlcumSay('1508–1511 yılları'), 0);
});
test('A4 sıra numarası: "01 Giriş 02 Yöntem 03 Bulgular" gündemi ölçüm yüklü asetat sayılmaz; "3. adım" ve gerçek ölçümler sayılır', () => {
  assert.equal(P.gpOlcumSay('01 Giriş 02 Yöntem 03 Bulgular'), 0, 'önce 3 → gpSayi veri asetatı');
  assert.equal(P.gpOlcumSay('Gelir 120, 450 ve 300 bin TL'), 3); assert.equal(P.gpOlcumSay('3. adım'), 0);
  assert.equal(P.gpOlcumSay('Q4 2024 geliri'), 0, 'Q4 çeyrek adı, 2024 yıl');
});
test('A5 sayiDiz atıf ve harfe yapışık rakamı atlar, konum taşır; edSayiSuz cümle tarafı da aynı ayrıştırıcıyı kullanır', () => {
  assert.deepEqual(P.sayiDiz('CO2 %4 düştü [3].').map((x) => [x.ham, x.n]), [['4', '4']]);
  assert.deepEqual(P.sayiDiz('Alan 1 250 cm² ve 1.250 cm².').map((x) => x.n), ['1250', '1250']);
  const EDB = cut(ink, '  /* #79 L-38: Acadia not/soru', '  var REMOTE = {');
  assert.match(EDB, /var yok = \(typeof sayiDiz === 'function' \? sayiDiz\(c\)/);
  const E = new Function('arr', 'deck', 'titleOf', 'bodyOf', SK + EDB + '\nreturn { edSayiSuz: edSayiSuz, edKaynakYazi: edKaynakYazi };')(arr, { kaynaklar: [] }, () => '', (s) => (s.els || []).map((e) => e.text).join('\n'));
  const kay = E.edKaynakYazi({ notes: '', els: [{ type: 'ul', text: 'COVID-19 döneminde Industry 4.0 yatırımı %12 arttı [14]' }] });
  assert.equal(E.edSayiSuz('COVID-19 sonrası Industry 4.0 yatırımı %12 arttı [14].', kay).at, 0, 'önce COVID-19 / 4.0 / [14] kaynaksız sayı diye atılıyordu');
  assert.equal(E.edSayiSuz('Yatırım %45 arttı.', kay).at, 1, 'uydurma %45 yine atılır');
});

test('A6 kimlikten hemen sonra gelen sayı kaybolmaz: "CO2 450 ppm", "Q1 250 units", "H5N1 300 cases", "COVID-19 120 000 cases" (önce "2 450" kimlik diye bütünüyle atlanıyordu); mutasyon', () => {
  [['CO2 450 ppm', '450'], ['Q1 250 units', '250'], ['H5N1 300 cases', '300'], ['COVID-19 120 000 cases', '120000']].forEach(([t, n]) => {
    assert.deepEqual(P.sayiDiz(t).map((x) => x.n), [n], 'sayiDiz ' + t); assert.deepEqual(P.numKey(t), [n], 'numKey ' + t); assert.deepEqual(P.edSayiTok(t), [n], 'edSayiTok ' + t);
    assert.deepEqual(C.sayiCoz(t).map((o) => String(o.deger)), [n], 'sayiCoz ' + t); assert.deepEqual(P.bvSayilar(t).map((x) => String(x.v)), [n], 'bvSayilar ' + t);
  });
  assert.equal(P.sayiDiz('CO2 450 ppm')[0].bas, 4, 'konum yeniden taranan sayının kendisi');
  ['DSC2 ve 5G', 'Industry 4.0', 'Kaynak [3, 5]'].forEach((t) => { assert.deepEqual(P.numKey(t), [], t); assert.deepEqual(C.sayiCoz(t), [], t); });
  assert.deepEqual(P.numKey('20 398 kişi'), ['20398']); assert.deepEqual(P.edSayiTok('2023 300 otobüs'), ['2023', '300']);
  const SKM = degis(SK, [['if (bo > 0) re.lastIndex = a + bo; ', '']]);
  assert.deepEqual(new Function(SKM + 'return sayiDiz;')()('CO2 450 ppm'), [], 'mutasyon: yeniden tarama yoksa 450 kaybolur');
});

/* ------------------------------ B: idKarar kimlik ------------------------------ */
test('B1 kök neden: "5G subscriptions reached 40% in 2024." kaynakta birebir varken supported (önce karar_yok); 5G ↔ 4G desteklenmez', () => {
  const k5 = 'In 2024, 5G subscriptions reached 40% of mobile users.';
  assert.deepEqual(C.idKimlik('5G subscriptions reached 40% in 2024.'), ['5g']);
  assert.equal(karar(C, '5G subscriptions reached 40% in 2024.', [k5]), 'supported eslesti');
  assert.equal(karar(C, 'Subscriptions reached 40% in 2024.', ['In 2024, subscriptions reached 40% of mobile users.']), 'supported eslesti');
  assert.notEqual(karar(C, '5G subscriptions reached 40% in 2024.', ['In 2024, 4G subscriptions reached 40% of mobile users.']).split(' ')[0], 'supported');
});
test('B2 harf+rakam adları: DSG2, CO2, Q4, H5N1 birebir parçada desteklenir; DSG2 ↔ DSC2 desteklenmez; birim ve ölçek eki kimlik değil', () => {
  assert.equal(karar(C, 'DSG2 variants were found in 12% of patients.', ['DSG2 variants were found in 12% of patients.']), 'supported eslesti');
  assert.notEqual(karar(C, 'DSG2 variants were found in 12% of patients.', ['DSC2 variants were found in 12% of patients.']).split(' ')[0], 'supported');
  assert.equal(karar(C, 'CO2 emissions fell 4% in 2020.', ['In 2020, CO2 emissions fell 4%.']), 'supported eslesti');
  assert.equal(karar(C, 'Q4 revenue rose 12% in 2024.', ['In 2024, Q4 revenue rose 12%.']), 'supported eslesti');
  assert.equal(karar(C, 'H5N1 cases rose 20% in 2023.', ['In 2023, H5N1 cases rose 20%.']), 'supported eslesti');
  assert.deepEqual(C.idKimlik('Plants produced 1500MW and 10M users joined.'), [], '500MW birim, 10M ölçek');
  assert.deepEqual(C.idKimlik('AB ülkeleri'), ['ab']); assert.deepEqual(C.idKimlik("Kent M.Ö. 300'de kuruldu."), []);
  assert.equal(karar(C, 'Mid-size systems span 500 kWh – 1 MWh [3].', ['Mid-size systems span 500 kWh to 1 MWh.']), 'supported eslesti', 'atıf sayı değil');
  assert.equal(karar(C, 'The grant was $100,000 in 2023.', ['In 2023 the grant was $100,000.']), 'supported eslesti');
});
test('B3 mutasyon: idKimlik eski desene dönünce 5G ve DSG2 yeniden karar_yok', () => {
  const eski = degis(IB, [["(\\d*[A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜ0-9]*(?:\\.\\d+(?![\\d.]))?)(?![A-Za-zÇĞİÖŞÜçğıöşü0-9])", '([A-ZÇĞİÖŞÜ]{1,6})(?![A-Za-zÇĞİÖŞÜçğıöşü])'], ["(^|[^A-Za-zÇĞİÖŞÜçğıöşü0-9])(", '(^|[^A-Za-zÇĞİÖŞÜçğıöşü])(']]);
  const M = kur({ fab: fabrika(eski) });
  assert.equal(karar(M, '5G subscriptions reached 40% in 2024.', ['In 2024, 5G subscriptions reached 40% of mobile users.']), '- karar_yok');
  assert.equal(karar(M, 'DSG2 variants were found in 12% of patients.', ['DSG2 variants were found in 12% of patients.']), '- karar_yok');
});

test('B2b kimlik yazım çeşidi (onarım): CO₂/CO2, FY 2024/FY2024, SDG 3/SDG3, PM 2.5/PM2.5, 3-D/3D, G-20/G20, 15 GB/15GB kaynağıyla supported; 5G ↔ 4G, DSG2 ↔ DSC2, H5N1 ↔ H5N2 desteklenmez; mutasyon', () => {
  const ok = [['CO2 salımı 2023’te %5 düştü.', '2023’te CO₂ salımı bir önceki yıla göre %5 düştü.'], ['Revenue rose 10% in FY2024.', 'In FY 2024, revenue rose 10% year on year.'],
    ['SDG3 funding rose 15% in 2022.', 'In 2022, SDG 3 funding rose 15%.'], ['PM2.5 levels fell 20% in 2023.', 'In 2023, PM 2.5 levels fell 20% in the city.'],
    ['The 3D printing market grew 20% in 2023.', 'In 2023, the 3-D printing market grew 20%.'], ['G20 trade rose 4% in 2022.', 'In 2022, G-20 trade rose 4%.'],
    ['15GB plans rose 10% in 2023.', 'In 2023, 15 GB plans rose 10%.'], ['5G subscriptions reached 40% in 2024.', 'In 2024, 5G subscriptions reached 40% of mobile users.']];
  ok.forEach(([m, p]) => assert.equal(karar(C, m, [p]), 'supported eslesti', m + ' ← ' + p));
  [['4G subscriptions reached 40% in 2024.', 'In 2024, 5G subscriptions reached 40% of mobile users.'], ['DSG2 sales rose 4% in 2022.', 'In 2022, DSC2 sales rose 4%.'],
    ['H5N1 caused 240 deaths in 2023.', 'In 2023, H5N2 caused 240 deaths worldwide.']].forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  assert.deepEqual(C.idKimlik('CO₂ salımı'), ['co2'], 'alt simge rakam');
  assert.equal(ink.split('kim.some(function (x) { return !idKimVar(x, ki); })').length, 3, 'idKarar ve kkCapraz aynı süzgeç');
  assert.ok(!ink.includes("new RegExp('(^|[^a-z0-9])' + x + '([^a-z0-9]|$)')"), 'birebir kimlik araması kalmadı');
  const M = kur({ fab: fabrika(degis(IB, [[".replace(/[a-z](?=\\d)|\\d(?=[a-z])/g, function (m) { return m + '[\\\\s-]?'; })", '']])) });
  assert.equal(karar(M, 'Revenue rose 10% in FY2024.', ['In FY 2024, revenue rose 10% year on year.']), '- karar_yok', 'mutasyon: ayraç hoşgörüsü yoksa FY 2024 kaçar');
  const M2 = kur({ fab: fabrika(degis(IB, [["    var out = [], s0 = idAlt(t || '');", "    var out = [], s0 = String(t || '');"]])) });
  assert.notEqual(karar(M2, 'CO₂ salımı 2023’te %5 düştü.', ['2023’te CO2 salımı bir önceki yıla göre %5 düştü.']), 'supported eslesti', 'mutasyon: alt simge çevrilmezse CO₂ ≠ CO2');
  assert.equal(karar(C, 'CO₂ salımı 2023’te %5 düştü.', ['2023’te CO2 salımı bir önceki yıla göre %5 düştü.']), 'supported eslesti');
});
test('B2c Acadia öneri denetimi (onKayip, onDenetle) yazım çeşidini kimlik kaybı saymaz: CO2 → CO₂, FY2024 → FY 2024, G-20 → G20, 3-D → 3D; 5G → 4G, CO2 → CO, DSC → DSC2, H5N1 → H5N2 yine kayıp/yeni', () => {
  const OK = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB + IB + satir(ink, '  var ON_ATIF = ') + '\n' + satir(ink, '  var onAdlar = function') + '\n' +
    satir(ink, '  var onSozcuk = function') + '\n' + satir(ink, '  var onSayilar = function') + '\n' + cut(ink, '  var onKayip = function', '  var onKayGecerli = ') + ';return { onKayip, idKimAnah, idKimlik };')(arr, txt, titleOf, { mark: 1 }, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', X, {});
  const yeni = (a, b) => OK.idKimlik(b).filter((w) => OK.idKimAnah(a).indexOf(w) < 0);
  [['CO2 salımı %5 düştü.', 'CO₂ salımı %5 düştü.'], ['FY2024 geliri %10 arttı.', 'FY 2024 geliri %10 arttı.'], ['G-20 ülkeleri %4 büyüdü.', 'G20 ülkeleri %4 büyüdü.'], ['3-D baskı %20 büyüdü.', '3D baskı %20 büyüdü.'],
    ['ABD 2023’te %3 büyüdü.', '2023’te ABD %3 büyüdü.']].forEach(([a, b], i) => { assert.deepEqual(yeni(a, b), [], a + ' → ' + b); assert.deepEqual(yeni(b, a), [], b + ' → ' + a);
    if (i !== 0 && i !== 2) { assert.equal(OK.onKayip(a, b), false, a + ' → ' + b); assert.equal(OK.onKayip(b, a), false, b + ' → ' + a); } });      /* onKayip'in kimlik dışı tarafları değişmedi, yamadan önce de: CO2 → CO₂'de onSayilar "2"yi, G-20 → G20'de onAdlar "G-"yi kayıp sayar */
  assert.equal(OK.onKayip('5G aboneliği %40.', '4G aboneliği %40.'), true); assert.deepEqual(yeni('5G aboneliği %40.', '4G aboneliği %40.'), ['4g']);
  assert.equal(OK.onKayip('CO2 salımı %5 düştü.', 'CO salımı %5 düştü.'), true, 'CO2 → CO kayıp');
  assert.deepEqual(yeni('DSC geni %12.', 'DSC2 geni %12.'), ['dsc2'], 'DSC → DSC2 yeni kimlik'); assert.equal(OK.onKayip('H5N1 virüsü %3.', 'H5N2 virüsü %3.'), true);
  const od = cut(ink, '  var onDenetle = function (P, T, d) {', "return 'ad';");
  assert.match(od, /kbA = idKimAnah\((?:artSil\()?y\)?\), kaA = idKimAnah\((?:artSil\()?eski\)?\), kp = idKimAnah\(pm\)/); assert.match(od, /ka\.some\(function \(w\) \{ return kbA\.indexOf\(w\) < 0(?: && acK\.eski\.indexOf\(w\) < 0)?; \}\)/);      /* 18.12 Acadia çözüm motoru: bağlamda tanımlı kısaltma (acK) ek koşulu; yazım çeşidi kuralı aynı */ assert.match(od, /kb\.some\(function \(w\) \{ return kaA\.indexOf\(w\) < 0 &&/);
});
/* ------------------------------ C: kanıt durumları ------------------------------ */
const NEDENLER = ['butce', 'kota', 'sinir', 'zaman', 'hata', 'yanit', 'red', 'donmedi'];
const kosu = async (atl) => {
  const AD = ['Ankara', 'Bursa', 'Çorum', 'Denizli', 'Edirne', 'Giresun', 'Hatay', 'Isparta', 'Kars'];      /* sayısız iddia: yerel karar yok, modele gider */
  const F0 = kur(), d = desteKur(F0, AD.map((a) => ({ metin: a + ' gölge planı uyguluyor.', parcalar: [a + ' gölge planı uyguluyor.'] })));
  const cid = iddiaOf(d).map((r) => r.cid);
  const fn = sahteFn((g) => ({ v: 1, durum: 'kismi', sonuc: [{ cid: cid[8], karar: 'supported', neden: 'tutuyor', kanit: [{ sid: g.iddialar.find((x) => x.cid === cid[8]).parcalar[0].sid, pid: g.iddialar.find((x) => x.cid === cid[8]).parcalar[0].pid, iliski: 'qualifies' }] }],
    sigmadi: [], atlanan: (atl || NEDENLER).map((n, i) => ({ cid: cid[i], neden: n })) }));
  const F = kur({ deck: d, fn }); await F.iddiaKontrol(true);
  return { F, d, reg: F.kyKayit(d), R: iddiaOf(d) };
};
test('B5 denetim (06.12): x.0 yalnız "alan 4.0"/sürüm adından sonra kimlik; cümle başındaki ölçü ("Deprem 7.0", "Magnitude 7.0", "Rating 4.0", "Ortalama 3.0") sayı kalır ve farklı kaynakla çelişir; Industry/Endüstri/Pazarlama 4.0 kimlik', () => {
  [['Deprem 7.0 büyüklüğünde ölçüldü ve 2023 yılında oldu.', '2023 yılında meydana gelen deprem 6.0 büyüklüğünde ölçüldü.'], ['Ortalama 3.0 oldu ve 2022 yılında ölçüldü.', '2022 yılında ortalama 2.0 oldu.'],
    ['Magnitude 7.0 was recorded in 2023.', 'In 2023, magnitude 6.0 was recorded.'], ['Rating 4.0 stars in 2021 for the app.', 'In 2021 the app had a rating of 3.0 stars.']]
    .forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  assert.ok(P.numKey('Ortalama 4.0 oldu').length === 1 && P.numKey('Magnitude 7.0 earthquake').length === 1, 'ölçü sayı');
  ['Industry 4.0', 'Endüstri 4.0', 'Pazarlama 4.0 stratejisi', 'industry 4.0 yatırımları', 'Web 3.0', 'Society 5.0'].forEach((t) => assert.deepEqual(C.sayiCoz(t), [], 'kimlik ' + t));
  assert.equal(karar(C, 'Industry 4.0 spending reached 40% in 2024.', ['In 2024, Industry 4.0 spending reached 40% of capex.']), 'supported eslesti');
  /* doğrulama turu: çift anlamlı genel ad (üretim/education) ve birimli x.0 ölçüdür; büyük İ */
  [['2023 yılında üretim 3.0 ton arttı.', '2023 yılında üretim 3.5 ton arttı.'], ['In 2020, average education 12.0 years.', 'In 2020, average education 9.0 years.']]
    .forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  assert.deepEqual(C.sayiCoz('İnşaat 4.0 dönüşümü'), []); assert.deepEqual(C.sayiCoz('Construction 4.0 transformation'), []);
});
test('B6 denetim (06.12): dönem önekindeki yıl sayıdır (Post-2008, Pre-2020, Mid-2024: yanlış dönem desteklenmez); küçük harfli kimlik büyük harfliyle aynı (covid-19 = COVID-19, il-6 = IL-6); "top-10", "under-18", "yaş-65" sayı kalır', () => {
  [['Post-2008 unemployment rose 30%.', 'Post-2010 unemployment rose 30%.'], ['Mid-2024 sales fell 5%.', 'Mid-2023 sales fell 5%.'], ['Pre-2020 ihracat %12 arttı.', 'Pre-2019 ihracat %12 arttı.']]
    .forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  assert.equal(karar(C, 'covid-19 sonrası 2021 yılında turizm %5 düştü.', ['2021 yılında COVID-19 sonrası turizm %5 düştü.']), 'supported eslesti');
  assert.equal(karar(C, 'After covid-19, tourism fell 5% in 2021.', ['In 2021, after COVID-19, tourism fell 5%.']), 'supported eslesti');
  assert.deepEqual(P.sayiDiz('covid-19 sonrası 12').map((x) => x.ham || x), P.sayiDiz('COVID-19 sonrası 12').map((x) => x.ham || x));
  assert.deepEqual(C.sayiCoz('il-6 düzeyi'), []); assert.deepEqual(C.sayiCoz('sars-cov-2 varyantı'), []);
  ['top-10 firmalar', 'under-18 users', 'yaş-65 üstü'].forEach((t) => assert.ok(C.sayiCoz(t).length === 1, 'sayı kalır: ' + t));
  assert.notEqual(karar(C, '10 firma 2023 yılında %40 pay aldı.', ['2023 yılında top-10 firma %40 pay aldı.']).split(' ')[0], 'supported', 'ilk 10 ile belirsiz 10 firma aynı kapsam değildir');
});
test('B7 denetim (06.12): kimlik rakamı kimliğe girer: GPT-4 ↔ GPT-3.5, Web 3.0 ↔ Web 2.0, Industry 4.0 ↔ 5.0, IL-6 ↔ IL-8, SARS-CoV-2 ↔ SARS-CoV-1 desteklenmez; birebir aynısı desteklenir (TR/EN); mutasyon', () => {
  const ayni = [['In 2023, GPT-4 scored 86% on MMLU.', 'In 2023, GPT-4 scored 86% on MMLU.'], ['GPT-3.5 modeli 2023 yılında %70 doğruluk elde etti.', '2023 yılında GPT-3.5 modeli %70 doğruluk elde etti.'],
    ['Web 3.0 pazarı 2023 yılında 5 milyar dolara ulaştı.', '2023 yılında Web 3.0 pazarı 5 milyar dolara ulaştı.'], ['IL-6 levels rose 20% in 2022.', 'In 2022, IL-6 levels rose 20%.'],
    ['SARS-CoV-2 cases rose 15% in 2021.', 'In 2021, SARS-CoV-2 cases rose 15%.']];
  ayni.forEach(([m, p]) => assert.equal(karar(C, m, [p]), 'supported eslesti', m + ' ← ' + p));
  const fark = [['In 2023, GPT-4 scored 86% on MMLU.', 'In 2023, GPT-3.5 scored 86% on MMLU.'], ['GPT-4 modeli 2023 yılında %86 doğruluk elde etti.', '2023 yılında GPT-3 modeli %86 doğruluk elde etti.'],
    ['Web 3.0 pazarı 2023 yılında 5 milyar dolara ulaştı.', '2023 yılında Web 2.0 pazarı 5 milyar dolara ulaştı.'], ['Industry 4.0 spending reached 40% in 2024.', 'In 2024, Industry 5.0 spending reached 40% of capex.'],
    ['IL-6 levels rose 20% in 2022.', 'In 2022, IL-8 levels rose 20%.'], ['SARS-CoV-2 cases rose 15% in 2021.', 'In 2021, SARS-CoV-1 cases rose 15%.']];
  fark.forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  /* doğrulama turu: boşluklu 5G/3D önceki sözcüğe yapışmaz; ondalık sürüm ayrı kimlik */
  [['In 2024, the 5G network covered 40% of users.', 'In 2024, the 5G network covered 40% of users.'], ['Yeni 5G şebekesi 2024 yılında nüfusun %40ını kapsadı.', 'Yeni 5G şebekesi 2024 yılında nüfusun %40ını kapsadı.'],
    ['PM2.5 levels fell 20% in 2023.', 'In 2023, PM 2.5 levels fell 20% in the city.']].forEach(([m, p]) => assert.equal(karar(C, m, [p]), 'supported eslesti', m));
  [['In 2025, GPT-4 scored 90% on MMLU.', 'In 2025, GPT-4.5 scored 90% on MMLU.'], ['In 2024, Llama-3 reached 70% accuracy.', 'In 2024, Llama-3.1 reached 70% accuracy.'],
    ['Gemini-1 modeli 2024 yılında %80 doğruluk elde etti.', '2024 yılında Gemini-1.5 modeli %80 doğruluk elde etti.']].forEach(([m, p]) => assert.notEqual(karar(C, m, [p]).split(' ')[0], 'supported', m + ' ← ' + p));
  assert.ok(!C.idKimlik('In 2024, the 5G network').includes('the5'));
  assert.ok(C.idKimlik('GPT-4 scored').includes('gpt4') && C.idKimlik('Web 3.0 pazarı').includes('web3') && C.idKimlik('GPT-3.5').includes('gpt3.5'));
  const M = kur({ fab: fabrika(degis(IB, [["if (typeof sayiKimlik === 'function') s0.replace(", "if (false) s0.replace("]])) });
  assert.equal(karar(M, 'In 2023, GPT-4 scored 86% on MMLU.', ['In 2023, GPT-3.5 scored 86% on MMLU.']), 'supported eslesti', 'mutasyon: kimlik rakamı kimliğe girmezse GPT-3.5 GPT-4\'ü destekler');
});
test('B4 birimi iki uçta yinelenen aralık: "%15–%22" iddiası "yüzde 15 ila 22" kaynağıyla supported (önce iki değer → kısmen); aralık dışı değer desteklemez; mutasyon', () => {
  assert.equal(karar(C, 'Oran %15–%22 arasında.', ['Oran yüzde 15 ila 22 arasında.']), 'supported eslesti');
  assert.equal(karar(C, 'Oran yüzde 15 ila yüzde 22 arasında.', ['Oran %15-22 arasında.']), 'supported eslesti');
  assert.equal(karar(C, 'The rate is between 15% and 22%.', ['The rate ranges 15–22%.']), 'supported eslesti');
  assert.notEqual(karar(C, 'Oran %15–%22 arasında.', ['Oran %30 oldu.']).split(' ')[0], 'supported', 'aralık dışı değer desteklemez (aralık içindeki tek değer #50 kuralıyla destekler: olcuKarsi c.alt dalı, değişmedi)');
  const ESKI = degis(IB, [["(%\\s*|yuzde\\s+|percent\\s+|[$€₺£]\\s*)?(\\d+(?:[.,]\\d+)*)/)", "()(\\d+(?:[.,]\\d+)*)/)"]]);
  assert.notEqual(karar(kur({ fab: fabrika(ESKI) }), 'Oran %15–%22 arasında.', ['Oran yüzde 15 ila 22 arasında.']), 'supported eslesti', 'mutasyon: yinelenen birim kabul edilmezse eski "kısmen"');
});
test('B4b üç uçlu dizi aralık değil (onarım): "%10-%20-%30", "10%-20%-30%", "$1-$2-$3" seri değerleri; "%15–%22", "yüzde 15 ila yüzde 22", "$1–$2", "5% - 7%" aralık kalır; mutasyon', () => {
  const d = (t) => C.sayiCoz(t).filter((o) => !['yil', 'tarih'].includes(o.tur)).map((o) => (o.deger != null ? o.deger : o.alt + '-' + o.ust));
  assert.deepEqual(d('Paylar sırasıyla %10-%20-%30 oldu.'), [10, 20, 30]); assert.deepEqual(d('Shares were 10%-20%-30% in 2021-2023.'), [10, 20, 30]);
  assert.deepEqual(d('%10 - %20 - %30'), [10, 20, 30]); assert.deepEqual(d('$1-$2-$3 billion'), [1, 2, 3]);
  ['%15–%22', 'yüzde 15 ila yüzde 22', '$1–$2 billion', 'Growth was 5% - 7% higher', '15%–22%'].forEach((t) => assert.equal(d(t).length, 1, t));
  assert.deepEqual(d('A: %12 – %18, B: %20 – %25'), ['12-18', '20-25']);
  assert.equal(karar(C, 'Paylar 2021–2023’te sırasıyla %10, %20 ve %30 oldu.', ['2021–2023 döneminde paylar %10-%20-%30 olarak gerçekleşti.']), 'supported eslesti', 'önce "kısmen" (yakin)');
  const M = kur({ fab: fabrika(degis(IB, [["/.test(on))) r2 = null;      /* üç uçlu dizi", "/.test(on))) r2 = r2;      /* üç uçlu dizi"]])) });
  assert.deepEqual(M.sayiCoz('Paylar sırasıyla %10-%20-%30 oldu.').map((o) => (o.deger != null ? o.deger : o.alt + '-' + o.ust)), ['10-20', 30], 'mutasyon: denetim yoksa 10–20 aralığı');
});
test('C1 satır durumu: bütçe/kota/sıklık "Bekliyor", sağlayıcı hatası ve dönmeyen sonuç "Kontrol yapılamadı", şema reddi ve bekçi reddi "Model sonucu reddedildi"; hiçbiri desteklenmiyor değil', async () => {
  const { F, reg, R } = await kosu();
  const c = R.map((r) => F.idSatirDurum(r, reg).c);
  assert.deepEqual(c.slice(0, 8), ['pending', 'pending', 'pending', 'failed', 'failed', 'failed', 'rejected', 'failed']);
  assert.equal(R[8].kontrol.kod, 'bekci', 'qualifies kanıtıyla "supported" bekçiden geçmez'); assert.equal(c[8], 'rejected');
  R.forEach((r) => { assert.notEqual(r.kontrol.durum, 'unsupported'); const s = F.kontrolSatir(r, reg); assert.doesNotMatch(s, /Desteklenmiyor|kanıt yok/i); });
  assert.match(F.kontrolSatir(R[0], reg), /data-kk-st="pending">Bekliyor<.*bekliyor \(sonraki kontrolde gider\)/s);
  assert.match(F.kontrolSatir(R[6], reg), /data-kk-st="rejected">Model sonucu reddedildi<.*biçim denetiminden geçmedi/s);
  assert.match(F.kontrolSatir(R[7], reg), /data-kk-st="failed">Kontrol yapılamadı<.*sonuç döndürmedi/s);
  assert.match(F.kontrolBolum(), /data-kk-lejant/);
});
test('C1b denetim (06.12): sunucu bütün isteği reddedince (kota/sinir, atlanan boş) satır "Bekliyor" (önce "yanıt geçersizdi"); zaman/hata "Kontrol yapılamadı"; TR/EN; mutasyon', async () => {
  const tek = async (durum, dil, IBx) => { const F0 = kur(), d = desteKur(F0, [{ metin: 'Rize çay planı uyguluyor.', parcalar: ['Rize çay planı uyguluyor.'] }]);
    const F = kur({ deck: d, fn: sahteFn(() => ({ v: 1, durum, sonuc: [], atlanan: [] })), dil, fab: IBx ? fabrika(IBx) : undefined }); await F.iddiaKontrol(true); const r = iddiaOf(d)[0]; return { kod: r.kontrol.kod, c: F.idSatirDurum(r, F.kyKayit(d)).c }; };
  for (const dil of ['tr', 'en']) {
    assert.deepEqual(await tek('kota', dil), { kod: 'kota', c: 'pending' }, 'kota ' + dil); assert.deepEqual(await tek('sinir', dil), { kod: 'sinir', c: 'pending' }, 'sinir ' + dil);
    assert.equal((await tek('zaman', dil)).c, 'failed'); assert.equal((await tek('hata', dil)).c, 'failed');
  }
  const M = degis(IB, [["kod: at[x.r.cid] || dv }, 'groq', '', at[x.r.cid] || dv)", "kod: at[x.r.cid] || 'yanit' }, 'groq', '', at[x.r.cid] || 'yanit')"]]);
  assert.deepEqual(await tek('kota', 'tr', M), { kod: 'yanit', c: 'failed' }, 'mutasyon: eski yol kota yanıtını "yanıt geçersiz" yazar');
});
test('C2 EN: yeni etiket, lejant ve neden metinlerinin karşılığı var', async () => {
  const W = { AX_EN: { t: {} } }, F = kur({ window: W }); F.kontrolSozluk(); const A = W.AX_EN.t;
  ['Bekliyor', 'Model sonucu reddedildi', F.ID_KOD.red, F.ID_KOD.donmedi, F.ID_KOD.bekci].forEach((k) => assert.ok(A[k] && A[k] !== k, k));
  const lej = /<small>(Bekliyor: [^<]+)<\/small>/.exec(F.kontrolBolum())[1]; assert.ok(A[lej], 'lejant EN');
});
test('C3 rozet kanıt payı: bakılmadı alt kümeleri ayrı yazılır; hiçbiri yokken metin birebir eskisi', async () => {
  const BP = new Function('arr', cut(ink, '  var BY_KANIT = ', '  var boyutOzet = ') + 'return boyutParca;')(arr);
  const bo = (k) => ({ kanit: Object.assign({ durum: 'eksik', toplam: 5, destek: 1, kismi: 1, celiski: 1, desteksiz: 0, bakilmadi: 2, kullanici: 0, olguDegil: 0 }, k), kapsam: { durum: 'istek_yok' } });
  const eski = BP(bo({})); assert.equal(eski[0], 'kanıt: 1/5 iddia kaynak metniyle uyumlu · 1 çelişki · 2 bakılmadı'); assert.ok(!eski.some((x) => /bekliyor|reddedildi|yapılamadı/.test(x)), 'alt küme yokken bileşenler aynı');
  const yeni = BP(bo({ bekliyor: 1, yapilamadi: 0, reddedildi: 1 })); assert.equal(yeni[0], eski[0], 'kanıt satırı aynı (S4)');
  assert.deepEqual(yeni.filter((x) => /bekliyor|reddedildi|yapılamadı/.test(x)), ['1 iddia bekliyor (kota, sıklık ya da bütçe; sonraki kontrolde gider)', '1 iddiada model sonucu reddedildi (yanlış demek değildir)']);
  assert.ok(BP(bo({ bakilmadi: 3, yapilamadi: 1 })).includes('1 iddiada kontrol yapılamadı (hizmet hatası)'));
  ['{#} iddia bekliyor (kota, sıklık ya da bütçe; sonraki kontrolde gider)', '{#} iddiada kontrol yapılamadı (hizmet hatası)', '{#} iddiada model sonucu reddedildi (yanlış demek değildir)'].forEach((k) => assert.ok(ink.includes("'" + k + "': '"), 'EN ' + k));
  const { F, d, reg } = await kosu();
  const BO = new Function('arr', 'kyKayit', 'idGuncel', 'idK', 'idSinif', 'idDurumOlguDegil', cut(ink, '  var boyutlar = function', '  var BY_KANIT = ') + 'var BY_KAPSAM = {}; return boyutlar;')(arr, F.kyKayit, F.idGuncel, F.idK, F.idSinif, (x) => x === 'not_applicable');
  const k = BO(d, null, null).kanit;
  assert.deepEqual([k.toplam, k.destek, k.bakilmadi, k.bekliyor, k.yapilamadi, k.reddedildi], [9, 0, 9, 3, 4, 2], JSON.stringify(k));
  assert.equal(k.durum, 'olculmedi', 'durum kuralı aynı: hepsi bakılmadı kümesinde → ölçülmedi (puan yok)');
});
test('C4 İyileştirme Merkezi özeti: kaynakta yok / bekliyor / kontrol yapılamadı / model sonucu reddedildi ayrı kovada (önce hepsi "doğrulanamadı")', async () => {
  const { F, d } = await kosu();
  const IK = new Function('arr', 'kyKayit', 'idGuncel', 'idK', 'idSinif', cut(ink, '  var imKanit = function', '  /* #90: toplu onarım durumu') + 'return imKanit;')(arr, F.kyKayit, F.idGuncel, F.idK, F.idSinif);
  const o = IK(d); assert.deepEqual([o.bekliyor, o.yapilamadi, o.reddedildi, o.dogrulanamadi, o.kanitYok, o.destek, o.bakilmadi], [3, 4, 2, 0, 0, 0, 0], JSON.stringify(o));
  const imB = cut(ink, '    var kz = imKanit(d), top = ', '    if (Pt.oto.length');
  assert.match(imB, /kz\.bekliyor \+ ' bekliyor/); assert.match(imB, /kz\.reddedildi \+ ' model sonucu reddedildi/); assert.match(imB, /kz\.kanitYok \+ ' kaynakta yok/);
  ['{#} kaynakta yok', '{#} bekliyor', '{#} kontrol yapılamadı', '{#} model sonucu reddedildi'].forEach((k) => assert.ok(ink.split("'" + k + "':").length >= 2, 'EN ' + k));
});

/* ------------------------------ D: sunucu ------------------------------ */
test('D1 idDogrula ret kategorisi ve reddedilen iddia: alan/cid/tekrar/karar/gerekce/kanit/iliski; kural aynı (sonuç kabul edilmez)', () => {
  const parti = [sIddia(1, 'Satış %12 arttı.', ['Satış %12 arttı.']), sIddia(2, 'Gelir 5 milyon.', ['Gelir 5 milyon.'])], [a, b] = parti;
  const ev = (c, rel) => ({ sid: c.parcalar[0].sid, pid: c.parcalar[0].pid, relation: rel || 'supports' });
  const v = (rs) => S0.idDogrula(parti, JSON.stringify({ results: rs }));
  const durumlar = [
    [{ cid: a.cid, decision: 'supported', evidence: [ev(a)], confidence: 1 }, 'alan', a.cid], [{ cid: 'cyokyokyok', decision: 'supported', evidence: [] }, 'cid', null],
    [{ cid: a.cid, decision: 'true', evidence: [] }, 'karar', a.cid], [{ cid: a.cid, decision: 'unverified', reason: 5 }, 'gerekce', a.cid],
    [{ cid: a.cid, decision: 'supported', evidence: [{ sid: a.parcalar[0].sid, pid: 'puydurma1', relation: 'supports' }] }, 'kanit', a.cid],
    [{ cid: a.cid, decision: 'partially_supported', evidence: [] }, 'iliski', a.cid]];
  durumlar.forEach(([r, kat, cid]) => { const s = v([r]); assert.equal(s.gecerli, true); assert.deepEqual(s.sonuc, {}); assert.equal(s.red, 1); assert.deepEqual(s.redNeden, { [kat]: 1 }, kat); assert.deepEqual(s.redCid, cid ? [cid] : [], kat); });
  const t = v([{ cid: b.cid, decision: 'unverified' }, { cid: b.cid, decision: 'supported', evidence: [ev(b)] }]); assert.equal(t.red, 2); assert.deepEqual(t.redNeden, { tekrar: 2 }); assert.deepEqual(t.redCid, [b.cid]);
});
test('D2 iddiaIsle: reddedilen "red", hiç dönmeyen "donmedi", okunamayan yanıt "yanit"; günlükte yalnız ret kategorisi sayıları', async () => {
  const S = sunucu(), I = [sIddia(1, 'Satış %12 arttı.', ['Satış %12 arttı.']), sIddia(2, 'Gelir %5 düştü.', ['Gelir %5 düştü.']), sIddia(3, 'GIZLI kâr %3 arttı.', ['GIZLI kâr %3 arttı.'])];
  const f = sahteFetch(yanitla((x) => x.cid === I[0].cid ? { cid: x.cid, decision: 'supported', reason: 'r', evidence: [{ sid: x.passages[0].sid, pid: x.passages[0].pid, relation: 'supports' }] }
    : x.cid === I[1].cid ? { cid: x.cid, decision: 'supported', reason: 'r', evidence: [] } : null));
  const r = await S.iddiaIsle(govde(I), 'u1', ortam(f));
  assert.equal(r.yanit.durum, 'kismi'); assert.equal(r.yanit.sonuc.length, 1);
  assert.deepEqual(r.yanit.atlanan, [{ cid: I[1].cid, neden: 'red' }, { cid: I[2].cid, neden: 'donmedi' }]);
  assert.deepEqual(r.log.redNeden, { iliski: 1 }); assert.equal(r.log.red, 1); const lj = JSON.stringify(r.log); [I[1].cid, 'GIZLI', 'Satış'].forEach((k) => assert.ok(!lj.includes(k), k));
  const S2 = sunucu(), r2 = await S2.iddiaIsle(govde([I[0]]), 'u1', ortam(sahteFetch(() => 'bu json değil'))); assert.equal(r2.yanit.atlanan[0].neden, 'yanit'); assert.ok(!('redNeden' in r2.log), 'ret yokken günlük alanları aynı');
  assert.deepEqual(r.log.atlanan, { red: 1, donmedi: 1 }, 'kismi nedeni günlükte (yalnız kategori sayısı)'); assert.deepEqual(r2.log.atlanan, { yanit: 1 });
});
test('D5 canlı "n:20 sonuc:10 durum:kismi" günlükte açıklanır: ikinci istek kota/zaman → atlanan kategorisi; 12 KB/2 isteğe sığmayan iddia sayısı; tam koşuda alanlar eskisi', async () => {
  const uzun = (i) => ('Kent ' + i + ' güneş paneli kurulumunda %' + (10 + i) + ' artış bildirdi ve bu artış bölgesel teşvik programıyla açıklandı. ').repeat(3).slice(0, 290);
  const I = Array.from({ length: 20 }, (_, i) => sIddia(i, 'Kent ' + i + ' kurulumu %' + (10 + i) + ' arttı.', [uzun(i), uzun(i) + ' A', uzun(i) + ' B']));
  let n = 0; const S = sunucu(), f = sahteFetch((g) => (++n === 1 ? JSON.stringify({ results: g.claims.map((x) => ({ cid: x.cid, decision: 'unverified', reason: 'r', evidence: [] })) }) : { status: 429 }));
  const r = await S.iddiaIsle(govde(I), 'u1', ortam(f));
  assert.equal(r.yanit.durum, 'kismi'); assert.equal(r.log.istek, 2);
  const say = r.yanit.atlanan.length, sig = r.yanit.sigmadi.length; assert.ok(say > 0);
  assert.deepEqual(r.log.atlanan, { kota: say }); assert.equal(r.log.sigmadi || 0, sig); assert.equal(r.log.sonuc + say + sig, 20, 'her iddia bir kovada');
  const lj = JSON.stringify(r.log); [I[0].cid, 'Kent', 'güneş'].forEach((k) => assert.ok(!lj.includes(k), k));
  const S2 = sunucu(), r2 = await S2.iddiaIsle(govde([I[0]]), 'u2', ortam(sahteFetch(yanitla((x) => ({ cid: x.cid, decision: 'unverified', reason: 'r', evidence: [] })))));
  assert.deepEqual(Object.keys(r2.log).sort(), ['durum', 'ev', 'istek', 'ms', 'n', 'red', 'rid', 'sonuc'], 'tam koşuda günlük alanları değişmedi');
});
test('D3 Groq 429 geri çekilmesi: birincil (Gemini) yol açıkken iddia isteği yine gider; birincil yoksa istek yok, "kota"', async () => {
  const S = sunucu(), I = [sIddia(1, 'Satış %12 arttı.', ['Satış %12 arttı.'])];
  const tamam = yanitla((x) => ({ cid: x.cid, decision: 'supported', reason: 'r', evidence: [{ sid: x.passages[0].sid, pid: x.passages[0].pid, relation: 'supports' }] }));
  const k = await S.iddiaIsle(govde(I), 'u1', ortam(sahteFetch(() => ({ status: 429 })))); assert.equal(k.yanit.durum, 'kota'); assert.ok(S.idDurum.geriCekilme > Date.now());
  const f1 = sahteFetch(tamam), r1 = await S.iddiaIsle(govde(I), 'u2', ortam(f1)); assert.equal(f1.n, 0); assert.equal(r1.yanit.durum, 'kota'); assert.equal(r1.log.istek, 0, 'eski davranış: birincil bilgisi yoksa');
  const f2 = sahteFetch(tamam), r2 = await S.iddiaIsle(govde(I), 'u3', ortam(f2, { birincil: () => true })); assert.equal(f2.n, 1); assert.equal(r2.yanit.durum, 'tamam');
  const f3 = sahteFetch(tamam), r3 = await S.iddiaIsle(govde(I), 'u4', ortam(f3, { birincil: () => false })); assert.equal(f3.n, 0); assert.equal(r3.yanit.durum, 'kota');
});
test('D6 denetim (06.12): motorFetch\'in sahte "groq_geride" 429\'u geri çekilmeyi yenilemez (pencere biter, Groq yedeği geri gelir); gerçek Groq 429\'u yeniler; mutasyon', async () => {
  const I = [sIddia(1, 'Satış %12 arttı.', ['Satış %12 arttı.'])];
  const sahte = () => { const f = async () => { f.n++; return { ok: false, status: 429, text: async () => JSON.stringify({ error: 'groq_geride' }) }; }; f.n = 0; return f; };
  const kos = async (Sx) => { let t = 1e6; Sx.idDurum.geriCekilme = t + 120000; const bitis = Sx.idDurum.geriCekilme;
    for (let k = 0; k < 4; k++) { t += 30000; const r = await Sx.iddiaIsle(govde(I), 'u' + k, ortam(sahte(), { birincil: () => true, simdi: () => t })); assert.equal(r.yanit.durum, 'kota'); }
    return bitis === Sx.idDurum.geriCekilme; };
  assert.equal(await kos(sunucu()), true, 'sahte 429 geri çekilmeyi uzatmamalı');
  assert.match(cut(srv, 'const motorFetch = ', '\nasync function yzMetin'), /JSON\.stringify\(\{ error: GROQ_GERIDE \}\)/, 'üretici ve tanıyıcı aynı sabit');
  assert.match(srv, /res\.status === 429 && !metin\.includes\(GROQ_GERIDE\)/);
  const S2 = sunucu(); S2.idDurum.geriCekilme = 0; await S2.iddiaIsle(govde(I), 'g', ortam(sahteFetch(() => ({ status: 429 })), { birincil: () => true })); assert.ok(S2.idDurum.geriCekilme > Date.now(), 'gerçek 429 yine geri çekilme kurar');
  const M = new Function(degis(SRV_BAS.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n'), [[' && !metin.includes(GROQ_GERIDE)', '']]) + '\nreturn { ' + SRV_AD.join(', ') + ' };')();
  assert.equal(await kos(M), false, 'mutasyon: sahte 429 geri çekilmeyi her seferinde yeniler');
});
test('D4 bağlantı: çağrı yeri birincil yolu ve Groq geri çekilmesini motorFetch\'e verir; motorFetch geri çekilmede Groq yedeğini çağırmaz', () => {
  assert.match(srv, /fetch: motorFetch\(fetch, "iddia_dogrula", \(\) => Date\.now\(\) < idDurum\.geriCekilme\)/);
  assert.match(srv, /birincil: \(\) => \{ const e = \(k: string\) => Deno\.env\.get\(k\); return motorModu\(e\) === "gemini" && !!String\(e\("GEMINI_API_KEY"\) \|\| ""\)\.trim\(\) && !aiGeride\(Date\.now\(\)\); \}/);
  const mf = cut(srv, 'const motorFetch = ', '\nasync function yzMetin');
  assert.ok(!/return f\(u, init\)/.test(mf), 'Groq yedeği yalnız groq() üzerinden'); assert.match(mf, /groqGeride && groqGeride\(\) \? Promise\.resolve\(new Response\(/);
});

summary();
