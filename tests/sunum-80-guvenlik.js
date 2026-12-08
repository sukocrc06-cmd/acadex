/* ==========================================================================
   ACADEX — #80 L-10 GÜVENLİK EYLEMİ VE YETKİLİ KAYNAK (tests/sunum-80-guvenlik.js)

   NEDEN VAR (02.12.2026, #80 §3):
     #79 GU_TABAN yalnız kimyasal yıkama süresini sınıyordu. Sayısız yanlış talimat ("deprem anında asansörü kullanın")
     geçiyordu; kaynak parçasında aynı sayının bulunması (hangi kaynak, hangi konu olursa olsun) ya da kullanıcının
     sayıyı vermesi değeri güvenli sayıyordu. Sunucu anlam denetimi tablo satırlarını ve sayısız not cümlelerini hiç görmüyordu.
     Bölümler:
       A  yanlış eylem (GU_EYLEM): tehlike bağlamı + eylem aynı yan cümlede, olumsuzluk aynı yan cümlede, koşul (sarsıntı sırasında ↔ sonra)
       B  aralık ve hedef kitle (GU_ARALIK): CPR hızı 100–120/dk, yetişkin derinliği 5–6 cm; bebek/çocuk derinlik kuralına girmez
       C  yetkili kaynak (guYetkili/guKaynak): değer yalnız yetkili kaynağın aynı güvenlik sınıfındaki cümlesinde doğrulanır; kullanıcı değeri kanıt değil
       D  talimat doğrulaması (SAFETY_INSTRUCTION_UNVERIFIED): yetkili kaynakla örtüşmeyen talimat, sunucu denetçisinin bayrağı (s.guvW) yalnız uyarı
       E  sunucu: tablo satırı ve sayısız güvenlik notu anlam denetimine girer; "unsupported" yalnız s.guv'a yazılır (silme/P0 yok); istemci aktarımı
       M  mutasyonlar
     Örnekler genel güvenlik bilgisidir; #80 benchmark metni yoktur. Canlı model/ağ çağrılmaz.

   Çalıştırma:  node tests/sunum-80-guvenlik.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const srv = read('supabase/functions/sunum-research/index.ts');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };

/* tests/sunum-79-kalite.js ile aynı düzenek: QA gövdesi + #79 hesap + ölçü kimliği + güvenlik bloğu (#80 eylem alt bloğu #79 işaretleri içinde) */
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const TEKNIK = Function('return ' + cut(ink, '  var TEKNIK = {', '\n  };\n').replace('  var TEKNIK = ', '') + '\n}')();
const GR = cut(ink, '  var PAL = [', '  /* Karşılaştırma matrisi');
const chartVals = new Function('arr', 'txt', 'X', 'temaRenk', 'BLUE', GR + ';return chartVals;')(arr, (x) => (x == null ? '' : String(x).trim()), (t) => t, (c) => c, '#2F6BFF');
const titleOf2 = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const HZ = cut(ink, '  /* ---------- #79 HESAP SÖZLEŞMESİ', '  /* #79 hesap son */');
const VT = cut(ink, '  /* #68 (Phase 13) İÇERİK BÜTÜNLÜĞÜ', '  /* #69 son */');
const MKB = cut(ink, '  /* ---------- #79 ÖLÇÜ KİMLİĞİ', '  /* #79 kimlik son */');
const GUB = cut(ink, '  /* ---------- #79 GÜVENLİK DEĞERİ', '  /* #79 güvenlik son */');
const govde = (gu) => ink.match(/  var ATIF_KAYNAK = [^\n]+/)[0] + '\n' + cut(ink, '  var QA_KRITIK = ', ' };\n') + ' };\n' + cut(ink, '  var hataTuru = function (e) {', '  var outlineNo = 0') +
  VT + cut(ink, '  /* #71 (Phase 15) GRAFİK', '  /* #71 son */') + cut(ink, '  /* #71-R2 GÖRÜNÜR İÇERİK', '  /* #71-R2 son */') +
  cut(ink, '  var YK_P1 = {', '  var ykBtn = null;') + cut(ink, '  /* #73 (Phase 17A) HESAP', '  /* #73 son */') + cut(ink, '  /* #74 (Phase 18)', '  /* #74 son */') + HZ + MKB + gu;
const guYap = (gu) => new Function('arr', 'ICERIK', 'titleOf', 'chartVals', 'E', 'W', 'H', 'TEKNIK', 'qaIcerik', 'qaGorsel', 'teknikAnahtar', 'window',
  'var qaOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};' + govde(gu == null ? GUB : gu) +
  ';return {bvKur:bvKur,guBulgu:guBulgu,guYetkili:guYetkili,QA_KRITIK:QA_KRITIK,YK_P1:YK_P1};')(
  arr, ICERIK, titleOf2, chartVals, (t, x, y, w, h, o) => Object.assign({ type: t, x, y, w, h }, o), 960, 540, TEKNIK, () => ({}), () => null, () => 'k', {});
const GU = guYap();
const guK = (d, K = GU) => { const b = []; const p = K.guBulgu(d, b); return { p, b, k: b.map((z) => z.code + '@' + z.slide) }; };
const YETKILI = 'https://www.ready.gov/earthquakes', BLOG = 'https://ornek-blog.example.com/guvenlik';
/* kaynak: [url, [cümle…]] çiftleri; slayt 2: başlık + liste ya da tablo; ek: { not, guvW } */
const deste = (lang, baslik, rows, kaynak, ek = {}) => ({ lang, title: '', butunluk: GU.bvKur(ek.talimat || ''),
  kaynaklar: arr(kaynak).map(([url, parca], i) => ({ sid: 's' + i, n: i + 1, tur: 'web', url, parca: arr(parca).map((m, j) => ({ pid: 'p' + j, metin: m })) })),
  slides: [{ id: 'k', lay: 'cover', notes: '', els: [] }, Object.assign({ id: 'a', lay: ek.tablo ? 'table' : 'list', notes: ek.not || '',
    els: [{ id: 'h', type: 'h', text: baslik }, ek.tablo ? { id: 'u', type: 'table', table: ek.tablo } : { id: 'u', type: 'ul', text: rows.join('\n') }] }, ek.guvW ? { guvW: ek.guvW } : {})] });
const kodlar = (d, K) => guK(d, K).k;
const eylem = (d, K) => kodlar(d, K).filter((k) => k.startsWith('SAFETY_ACTION_CONFLICT'));

/* ========================================================================== A. yanlış eylem */
test('A1 deprem/yangın + asansör (TR/EN, liste ve not) → SAFETY_ACTION_CONFLICT (error, P0); olumsuz yan cümle sessiz, başka yan cümledeki olumsuzluk kurtarmaz', () => {
  const r = guK(deste('tr', 'Deprem anında yapılacaklar', ['Asansörü kullanarak binayı hızla terk edin']));
  assert.deepEqual(r.k.filter((k) => k.startsWith('SAFETY_ACTION')), ['SAFETY_ACTION_CONFLICT@2']); assert.equal(r.p >= 1, true, 'error sayılır');
  assert.match(r.b.find((z) => z.code === 'SAFETY_ACTION_CONFLICT').why, /asansör güvensiz; merdiven/);
  assert.deepEqual(eylem(deste('tr', 'Deprem anında yapılacaklar', ['Paniğe kapılmayın, asansörü kullanın'])), ['SAFETY_ACTION_CONFLICT@2'], 'olumsuzluk başka yan cümlede');
  assert.deepEqual(eylem(deste('tr', 'Deprem anında yapılacaklar', ['Asansörü kullanmayın, merdiveni kullanın'])), []);
  assert.deepEqual(eylem(deste('en', 'Fire evacuation', ['Take the elevator to reach the ground floor'])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(eylem(deste('en', 'Fire evacuation', ['Never use the elevator during a fire'])), []);
  assert.deepEqual(eylem(deste('en', 'Fire evacuation', ['The lift lobby is on level 2'])), [], 'asansör adı eylem değil');
  const n = guK(deste('tr', 'Yangın tahliyesi', ['Toplanma alanına gidin'], [], { not: 'Yangında en hızlı yol asansörle inmektir.' }));
  assert.ok(n.b.some((z) => z.code === 'SAFETY_ACTION_CONFLICT' && /^not: /.test(z.why)), 'not cümlesi de denetlenir');
  assert.deepEqual(eylem(deste('tr', 'Bina tanıtımı', ['Asansörü kullanarak 5. kata çıkın'])), [], 'tehlike bağlamı yok');
});

test('A2 sarsıntı SIRASINDA dışarı koşmak / kapı boşluğu / hayat üçgeni → çelişki; sarsıntı SONRA tahliye ve Çök-Kapan-Tutun sessiz', () => {
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['During an earthquake, run outside immediately'])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(eylem(deste('tr', 'Deprem sırasında', ['Hemen dışarı koşun'])), ['SAFETY_ACTION_CONFLICT@2'], 'koşul başlıkta');
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['After the shaking stops, leave the building calmly'])), [], 'sonra = doğru');
  assert.deepEqual(eylem(deste('tr', 'Deprem sonrası', ['Sarsıntı bittikten sonra binadan çıkın'])), [], '"sırasında" yok');
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['Stand in a doorway until the shaking stops'])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['Doorways are not stronger than other parts of a house'])), []);
  assert.deepEqual(eylem(deste('tr', 'Deprem anında', ['Hayat üçgeni yöntemini uygulayın'])), ['SAFETY_ACTION_CONFLICT@2']);
  assert.deepEqual(eylem(deste('tr', 'Deprem anında', ['Hayat üçgeni bir efsanedir'])), []);
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['Drop, Cover and Hold On', 'Stay away from windows'])), []);
});

test('A3 öteki tehlike sınıfları (TR/EN): yağ yangınına su, gözü ovmak, kusturmak, yanığa buz, akım kesilmeden dokunmak; olumsuz/hariç biçimler sessiz', () => {
  const V = [
    ['tr', 'Mutfak güvenliği', 'Tava yangınında üzerine su dökün', 1], ['tr', 'Mutfak güvenliği', 'Yağ yangınına asla su dökmeyin', 0],
    ['en', 'Kitchen safety', 'Pour water on a grease fire to put it out', 1], ['en', 'Kitchen safety', 'Cover a grease fire with a lid', 0],
    ['en', 'Lab safety', 'After a chemical splash, rub your eyes gently', 1], ['en', 'Lab safety', 'Do not rub your eyes after a chemical splash', 0],
    ['tr', 'Laboratuvar', 'Kimyasal sıçrayan göze nötrleştirici damla uygulayın', 1],
    ['en', 'Poisoning first aid', 'If a child swallows a cleaner, induce vomiting', 1], ['en', 'Poisoning first aid', 'Do not induce vomiting; call poison control', 0],
    ['tr', 'İlk yardım: yanık', 'Yanığa buz uygulayın', 1], ['tr', 'İlk yardım: yanık', 'Yanığa buz koymayın; ılık akan su tutun', 0],
    ['en', 'Burn first aid', 'Put butter on the burn', 1],
    ['tr', 'Elektrik çarpması', 'Elektrik çarpan kişiye hemen dokunup çekin', 1], ['tr', 'Elektrik çarpması', 'Önce şalteri kapatın, sonra kişiyi elle çekin', 0],
  ];
  for (const [l, b, t, b1] of V) assert.deepEqual(eylem(deste(l, b, [t])), b1 ? ['SAFETY_ACTION_CONFLICT@2'] : [], t);
  /* #95 G (canlı v94 ML 5/10): "dayanıklı"/"uyanık" içindeki "yanık" tehlike değil; gerçek yanık talimatı yine yakalanır (yukarıdaki "Yanığa buz") */
  for (const t of ['Dayanıklı modeller buz gibi soğuk veride de iyi genelleşir', 'Sistem uyanık kalır ve buz depolarını izler']) assert.deepEqual(eylem(deste('tr', 'Makine öğrenmesi', [t])), [], t);
  assert.deepEqual(eylem(deste('tr', 'İlk yardım', ['Yanık bölgeye buz koyun'])), ['SAFETY_ACTION_CONFLICT@2'], 'sözcük başındaki yanık');
});

test('A4 tablo hücresi: tehlike tablo başlığında, eylem hücrede → çelişki (asetat başlığı tarafsız)', () => {
  const tablo = { headers: ['Deprem sırasında', 'Neden'], rows: [['Merdivenlere koşun', 'Hızlı çıkış'], ['Masanın altına girin', 'Düşen eşya']] };
  assert.deepEqual(eylem(deste('tr', 'Hazırlık', [], [], { tablo })), ['SAFETY_ACTION_CONFLICT@2']);
  assert.equal(guK(deste('tr', 'Hazırlık', [], [], { tablo })).b.find((z) => z.code === 'SAFETY_ACTION_CONFLICT').el, 'u');
});

test('A5 güvenlik dışı iş/finans dili yanlış alarm vermez: "burn rate", "acid-test ratio", "baz yılı", "ekonomik sarsıntı", "alarm eşiği"', () => {
  const V = [['en', 'Runway planning', 'Keep the monthly burn rate under 80k and cut the burn down'], ['en', 'Liquidity ratios', 'Use the acid-test ratio to compare suppliers'],
    ['tr', 'Varsayımlar', 'Baz yılı olarak 2020 kullanın'], ['tr', 'Piyasa riski', 'Ekonomik sarsıntı sırasında nakdi koruyun ve dışarı kaçan sermayeyi izleyin'],
    ['en', 'Monitoring', 'Use alarm thresholds of 90 seconds'], ['en', 'Hiring plan', 'Fire slow, hire fast']];
  for (const [l, b, t] of V) assert.deepEqual(kodlar(deste(l, b, [t])), [], t);
});

/* ========================================================================== B. aralık ve kitle */
test('B1 CPR hızı dakikada 100–120 (TR/EN), yetişkin derinliği 5–6 cm (inç çevrilir); bebek/çocuk derinliği kurala girmez', () => {
  const c = (l, b, t) => kodlar(deste(l, b, [t], [[YETKILI, []]])).filter((k) => k.startsWith('SAFETY_VALUE_CONFLICT'));
  assert.deepEqual(c('tr', 'Kalp masajı', 'Göğüs basısını dakikada 80 kez uygulayın'), ['SAFETY_VALUE_CONFLICT@2']);
  assert.deepEqual(c('tr', 'Kalp masajı', 'Göğüs basısını dakikada 100–120 kez uygulayın'), []);
  assert.deepEqual(c('en', 'CPR basics', 'Push at 150 compressions per minute'), ['SAFETY_VALUE_CONFLICT@2']);
  assert.deepEqual(c('en', 'CPR basics', 'Push hard and fast at 100-120 bpm'), []);
  assert.deepEqual(c('tr', 'Kalp masajı (yetişkin)', 'Göğsü 2 cm bastırın'), ['SAFETY_VALUE_CONFLICT@2']);
  assert.deepEqual(c('en', 'Adult CPR', 'Compress the chest at least 2 inches (5 cm) deep'), []);
  assert.deepEqual(c('tr', 'Bebekte kalp masajı', 'Göğsü yaklaşık 4 cm bastırın'), [], 'bebek: yetişkin derinliği uygulanmaz');
  assert.deepEqual(c('en', 'Child CPR', 'Compress about 5 cm at 110 per minute'), []);
  assert.deepEqual(c('tr', 'Kalp masajı', 'Dakikada 60 bası yetersizdir'), [], 'olumsuz cümle');
  const r = guK(deste('en', 'CPR basics', ['Push at 150 compressions per minute'], [[YETKILI, []]]));
  assert.match(r.b.find((z) => z.code === 'SAFETY_VALUE_CONFLICT').why, /100–120 per minute \(AHA\/ERC\)/);
});

/* ========================================================================== C. yetkili kaynak */
test('C1 guYetkili: resmi alan adları ve liste; benzer adlı/alt alan sahtesi, http dışı, adressiz kaynak yetkili değil', () => {
  const y = (url, tur) => GU.guYetkili({ url, tur: tur || 'web' });
  for (const u of ['https://www.osha.gov/eyewash', 'https://www.afad.gov.tr/deprem', 'https://www.who.int/x', 'https://www.redcross.org/a', 'https://www.nhs.uk/conditions/burns', 'https://cpr.heart.org/en', 'https://www.hse.gov.uk/x']) assert.equal(y(u), true, u);
  for (const u of ['https://redcross.org.example.com/a', 'https://osha.gov.example.net', 'https://myosha.com', BLOG, 'javascript:alert(1)', '', null]) assert.equal(y(u), false, String(u));
  assert.equal(y('https://www.osha.gov/x', 'belge'), false, 'yüklenen belge yetkili kaynak sayılmaz');
});

test('C2 değer yalnız yetkili kaynağın aynı sınıftaki cümlesinde doğrulanır: yetkisiz kaynak, başka konu cümlesi ve kullanıcı değeri SAFETY_VALUE_UNVERIFIED (warning)', () => {
  const satir = ['Kimyasal temasında gözleri 15 dakika yıkayın'];
  const u = (kaynak, ek) => guK(deste('tr', 'Laboratuvar güvenliği', satir, kaynak, ek)).b.filter((z) => z.code === 'SAFETY_VALUE_UNVERIFIED');
  assert.deepEqual(u([[YETKILI, ['Flush the eyes with water for at least 15 minutes.']]]), [], 'yetkili + aynı sınıf');
  const y1 = u([[BLOG, ['Flush the eyes with water for at least 15 minutes.']]]); assert.equal(y1.length, 1); assert.match(y1[0].why, /yalnız yetkili olmayan kaynakta/);
  const y2 = u([[YETKILI, ['Evacuate the building within 15 minutes.']]]); assert.equal(y2.length, 1, 'tahliye cümlesindeki 15 dakika yıkamayı doğrulamaz'); assert.match(y2[0].why, /yetkili güvenlik kaynağında yok/);
  const y3 = u([], { talimat: 'Gözler 15 dakika yıkanacak.' }); assert.equal(y3.length, 1); assert.match(y3[0].why, /kullanıcı değeri, güvenlik kaynağıyla doğrulanmadı/);
  assert.equal(y3[0].severity, 'warning');
  const en = guK(deste('en', 'Lab safety', ['Rinse eyes for 15 minutes after chemical contact'], [], { talimat: 'Eyes are rinsed for 15 minutes.' })).b.find((z) => z.code === 'SAFETY_VALUE_UNVERIFIED');
  assert.match(en.why, /user-provided value, not verified by a safety source/);
});

/* ========================================================================== D. talimat doğrulaması */
test('D1 talimat yetkili kaynakla örtüşmüyorsa SAFETY_INSTRUCTION_UNVERIFIED (warning, P1, P0 değil); örtüşen yetkili cümle sessiz', () => {
  const KY = [[YETKILI, ['Deprem sırasında çök, kapan ve tutun hareketini yapın.', 'During an earthquake, drop to your hands and knees and hold on until the shaking stops.']]];
  const t = (l, b, s, k) => guK(deste(l, b, [s], k));
  assert.deepEqual(t('tr', 'Deprem anında', 'Çök, kapan, tutun', KY).k, []);
  const y = t('tr', 'Deprem anında', 'Çök, kapan, tutun', []); assert.deepEqual(y.k, ['SAFETY_INSTRUCTION_UNVERIFIED@2']); assert.equal(y.p, 0); assert.equal(y.b[0].severity, 'warning');
  assert.deepEqual(t('tr', 'Deprem anında', 'Çök, kapan, tutun', [[BLOG, KY[0][1]]]).k, ['SAFETY_INSTRUCTION_UNVERIFIED@2'], 'yetkisiz kaynak');
  assert.deepEqual(t('en', 'Earthquake safety', 'Drop to your knees and hold on', KY).k, []);
  assert.deepEqual(t('en', 'Quarterly meeting', 'Hold the review on Friday', []).k, [], 'güvenlik bağlamı yok');
  assert.deepEqual(t('en', 'Earthquake history', 'The 1999 earthquake struck at night', []).k, [], 'talimat değil');
  assert.equal(GU.YK_P1.SAFETY_INSTRUCTION_UNVERIFIED, 1); assert.equal(ICERIK.SAFETY_INSTRUCTION_UNVERIFIED[0], 'warning');
  assert.equal(ICERIK.SAFETY_ACTION_CONFLICT[0], 'error');
});

test('D2 sunucu denetçisinin bayrağı (s.guvW) yalnız uyarı: metin eşleşirse SAFETY_INSTRUCTION_UNVERIFIED, bayat metin (asetat değişti) sessiz; model P0 yazamaz', () => {
  const KY = [[YETKILI, ['Use the stairs, not the elevators, during an evacuation.']]];
  const r = guK(deste('en', 'Fire evacuation', ['Use the stairs during an evacuation'], KY, { guvW: [{ yer: 'tablo', metin: 'Use the stairs during an evacuation', why: 'source says otherwise' }] }));
  assert.deepEqual(r.k, ['SAFETY_INSTRUCTION_UNVERIFIED@2']); assert.equal(r.p, 0); assert.match(r.b[0].why, /source check did not support it: source says otherwise/);
  assert.deepEqual(kodlar(deste('en', 'Fire evacuation', ['Use the stairs during an evacuation'], KY, { guvW: [{ metin: 'Use the elevator', why: 'x' }] })), [], 'bayat bayrak');
  assert.ok(!/guvW[^\n]*SAFETY_(?:ACTION|VALUE)_CONFLICT/.test(GUB), 'guvW hiçbir error koduna bağlanmaz');
});

/* ========================================================================== E. sunucu + aktarım */
test('E1 sunucu anlam denetimi: güvenlik bağlamındaki tablo satırı (başlıklarıyla) ve sayısız not cümlesi iddia; "unsupported" yalnız s.guv, satır/not silinmez', () => {
  assert.match(srv, /const GUV_BAGLAM = \/\(\?:[^\n]*deprem\|earthquake[^\n]*\/iu;/);
  { const GB = new Function('return ' + srv.match(/const GUV_BAGLAM = (\/[^\n]*\/iu);/)[1])();      /* #95 G: sözcük içi "yanık" bağlam değil */
    assert.ok(!GB.test('Dayanıklı modeller gürültüye karşı sağlamdır') && !GB.test('Uyanık kalan sistem') && GB.test('Yanık bölgeye su tutun') && GB.test('Hafif yanığa ne yapılır')); }
  assert.match(srv, /if \(s\.table && Array\.isArray\(s\.table\.rows\)\) s\.table\.rows\.forEach\(\(r: any, ri: number\) => \{[^\n]*GUV_BAGLAM\.test\(t \+ " " \+ s\.title\)\) claims\.push\(\{ k: `\$\{si\}\.r\$\{ri\}`/);
  assert.match(srv, /const g = GUV_BAGLAM\.test\(t \+ " " \+ s\.title\); if \(numTokens\(t\)\.length \|\| ABSOLUTE\.test\(t\) \|\| \(g && t\.length > 12\)\)/);
  assert.match(srv, /return t === "s" \? 0 : t === "c" \|\| c\.g \? 1 :/, 'güvenlik iddiası öne alınır');
  const r = cut(srv, '          if (tur === "r") {', '\n');
  assert.match(r, /\(s\.guv = s\.guv \|\| \[\]\)\.push\(\{ yer: "tablo"/); assert.ok(!/rows\[c\.bi\]\s*=|splice|_ns\[/.test(r), 'tablo satırı değişmez');
  const n = cut(srv, '            else if ((r.v === "unsupported" || r.v === "mislabel") && c.g)', '\n');
  assert.match(n, /yer: "not"/); assert.ok(!/_ns\[c\.bi\] = ""/.test(n), 'sayısız güvenlik notu silinmez');
});

test('E2 istemci aktarımı: araştırma şeridi guv taşır, asetata sl.guvW (≤8, metin ≤300, gerekçe ≤90) yazılır', () => {
  assert.match(ink, /fixed: arr\(x\.fixed\), pv: pvB, guv: arr\(x\.guv\) \};/);
  assert.match(ink, /if \(arr\(s\.guv\)\.length\) sl\.guvW = arr\(s\.guv\)\.slice\(0, 8\)\.map\(/);
});

/* ========================================================================== M. mutasyonlar */
test('M mutasyonlar: olumsuzluk, koşul, kitle, yetkili kaynak, eylem çağrısı ya da sınıf eşlemesi geri alınınca test düşer', () => {
  const K1 = guYap(degis(GUB, [['return R.eylem.test(c) && !GU_DEGIL.test(c);', 'return R.eylem.test(c);']]));
  assert.deepEqual(eylem(deste('tr', 'Deprem anında yapılacaklar', ['Asansörü kullanmayın, merdiveni kullanın']), K1), ['SAFETY_ACTION_CONFLICT@2']);
  const K2 = guYap(degis(GUB, [['        else if (R.esna && !esnada) return;', '']]   /* #81: koşul satırı yetki dalıyla birlikte yeniden yazıldı (anlam aynı) */));
  assert.deepEqual(eylem(deste('en', 'Earthquake safety', ['After the shaking stops, leave the building calmly']), K2), ['SAFETY_ACTION_CONFLICT@2']);
  const K3 = guYap(degis(GUB, [['(T.kitleHaric && T.kitleHaric.test(cx)) || ', '']]));
  assert.deepEqual(kodlar(deste('tr', 'Bebekte kalp masajı', ['Göğsü yaklaşık 4 cm bastırın'], [[YETKILI, []]]), K3).filter((k) => k.startsWith('SAFETY_VALUE_CONFLICT')), ['SAFETY_VALUE_CONFLICT@2']);
  const K4 = guYap(degis(GUB, [['KY.forEach(function (c) { if (c.y) c.o.forEach(', 'KY.forEach(function (c) { if (1) c.o.forEach(']]));
  assert.deepEqual(kodlar(deste('tr', 'Laboratuvar güvenliği', ['Kimyasal temasında gözleri 15 dakika yıkayın'], [[BLOG, ['Flush the eyes with water for at least 15 minutes.']]]), K4).filter((k) => k.startsWith('SAFETY_VALUE')), []);
  const K5 = guYap(degis(GUB, [['      guEylemBulgu(d, s, n, sat, add, en);      /* #80 L-10 */\n', '']]));
  assert.deepEqual(eylem(deste('tr', 'Deprem anında yapılacaklar', ['Asansörü kullanarak binayı hızla terk edin']), K5), []);
  const K6 = guYap(degis(GUB, [['esit(y.v, x.v) && (!sn.length || y.s.some(function (z) { return sn.indexOf(z) >= 0; })); }); });\n        var uv', 'esit(y.v, x.v); }); });\n        var uv']]));
  assert.deepEqual(kodlar(deste('tr', 'Laboratuvar güvenliği', ['Kimyasal temasında gözleri 15 dakika yıkayın'], [[YETKILI, ['Evacuate the building within 15 minutes.']]]), K6).filter((k) => k.startsWith('SAFETY_VALUE')), []);
});

summary();
