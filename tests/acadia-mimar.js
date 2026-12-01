/* ==========================================================================
   tests/acadia-mimar.js — Acadia mimar v2, 1. aşama (03.12.2026)
   A) sunucu saf parçaları (supabase/functions/acadia-mimar/index.ts): kapı, yönlendirme, akış → mesaj, cevap süzme
   B) sunucu araç listesi = istemci araçları (cad/acadia-ajan.js ARAC); proje araçları proje yokken verilmez
   C) migration: kapı satırı, kota fonksiyonu (misafir -2, dolu -1), RLS yalnız okuma
   D) bağlantılar: çekirdek ajana devreder, izin olmadan proje gitmez, 16 ders, baglam() tür alanı düzeldi
   Çalıştır: node tests/acadia-mimar.js
   ========================================================================== */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadFromSource } = require('./_ts-extract.js');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8');
let gec = 0, kal = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };

const S = loadFromSource('supabase/functions/acadia-mimar/index.ts', ['kes', 'ARAC_TUR', 'SONUC_MAX', 'ARACLAR', 'araclarFor', 'yonlendir', 'kapiCoz', 'akisMesaj', 'cevapCoz', 'isaretCoz', 'GORSEL_MAX', 'gorselCoz', 'DUZ_TUR', 'duzeltmeCoz', 'KOSUL_TUR', 'rehberCoz', 'JURI_EKSEN', 'juriSoruCoz', 'juriPuanCoz', 'kimlikler', 'SAYI_RE', 'sayiDeger', 'sayilar', 'havuzSayilari', 'destekli', 'dogrula']);
const istemci = read('cad/acadia-ajan.js');

/* --- A --- */
t('A1 kapı: yalnız {acik:true} açık; günlük sınır 1–1000, varsayılan 80; gemini yalnız false ile kapanır', () => {
  assert.equal(S.kapiCoz(null), null); assert.equal(S.kapiCoz({}), null); assert.equal(S.kapiCoz({ acik: 'true' }), null); assert.equal(S.kapiCoz({ acik: false }), null);
  assert.deepEqual(S.kapiCoz({ acik: true }), { gunluk: 80, gemini: true, gorsel: true, juri: 8 });
  assert.deepEqual(S.kapiCoz({ acik: true, gunluk: 5000, gemini: false, gorsel: false, juri: 500 }), { gunluk: 1000, gemini: false, gorsel: false, juri: 100 });
  assert.equal(S.kapiCoz({ acik: true, gunluk: 0 }).gunluk, 1);
});
t('A2 yönlendirme: eleştiri/yönetmelik/proje sorusu 120b önce; kısa basit soru 20b önce; her zaman iki model', () => {
  assert.deepEqual(S.yonlendir('Projemi jüri gibi eleştirir misin?', true), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
  assert.deepEqual(S.yonlendir('Salon yönetmeliğe uygun mu', false)[0], 'openai/gpt-oss-120b');
  assert.deepEqual(S.yonlendir('kapı genişliği', true)[0], 'openai/gpt-oss-120b');
  assert.deepEqual(S.yonlendir('Aks nedir?', false), ['openai/gpt-oss-20b', 'openai/gpt-oss-120b']);
});
t('A3 akış → OpenAI mesajları: adım başına bir assistant(tool_calls) + her çağrıya tool; sıralı; bilinmeyen araç/kimlik atılır; en çok ARAC_TUR adım', () => {
  const akis = [
    { adim: 1, id: 'b1', ad: 'olc', girdi: { islem: 'alan', id: 'MAHAL-7' }, sonuc: { alan_m2: 12.04 } },
    { adim: 0, id: 'a1', ad: 'mahal_analiz', girdi: { mahal: 'Salon' }, sonuc: { net_alan_m2: 12.04 } },
    { adim: 0, id: 'a2', ad: 'merdiven_hesap', girdi: { kat_yuksekligi_cm: 306 }, sonuc: { riht_sayisi: 18 } },
    { adim: 0, id: 'kotu', ad: 'rm_rf', girdi: {}, sonuc: 'x' },
    { adim: 0, id: 'bad id!', ad: 'olc', girdi: {}, sonuc: 'x' },
  ];
  const r = S.akisMesaj(akis);
  assert.equal(r.tur, 2);
  assert.deepEqual(r.mesajlar.map((m) => m.role), ['assistant', 'tool', 'tool', 'assistant', 'tool']);
  assert.deepEqual(r.mesajlar[0].tool_calls.map((c) => c.function.name), ['mahal_analiz', 'merdiven_hesap']);
  assert.equal(r.mesajlar[1].tool_call_id, 'a1');
  assert.ok(!JSON.stringify(r).includes('rm_rf'));
  const cok = Array.from({ length: 9 }, (_, i) => ({ adim: i, id: 'x' + i, ad: 'olcek', girdi: {}, sonuc: {} }));
  assert.equal(S.akisMesaj(cok).tur, S.ARAC_TUR);
  assert.ok(S.akisMesaj([{ adim: 0, id: 'z', ad: 'olcek', girdi: {}, sonuc: 'y'.repeat(20000) }]).mesajlar[1].content.length <= S.SONUC_MAX);
});
t('A4 cevap süzme: JSON çıkarılır; düz metin de cevap olur; konu_id ve nesneler yalnız bilinen kimliklerden (uydurma kimlik atılır)', () => {
  const k = new Set(['yapi-0-0']), n = new Set(['MAHAL-7', 'KAPI-3']);
  const r = S.cevapCoz('Tamam: {"cevap":"Salon **12,04 m²**","konu_id":"yapi-0-0","oneriler":["a","b","c","d"],"nesneler":["MAHAL-7","UYDURMA-9"]}', k, n);
  assert.equal(r.cevap, 'Salon **12,04 m²**'); assert.equal(r.konu_id, 'yapi-0-0'); assert.equal(r.oneriler.length, 3); assert.deepEqual(r.nesneler, ['MAHAL-7']);
  assert.equal(S.cevapCoz('{"cevap":"x","konu_id":"uydurma"}', k, n).konu_id, null);
  assert.equal(S.cevapCoz('Düz metin cevap.', k, n).cevap, 'Düz metin cevap.');
});
t('A5 kimlikler: proje modelinden ve araç sonuçlarından "id" alanları toplanır', () => {
  const s = S.kimlikler(JSON.stringify({ mahaller: [{ id: 'MAHAL-7' }] }), JSON.stringify([{ sonuc: { kapilar: [{ id: 'KAPI-3' }] } }]));
  assert.ok(s.has('MAHAL-7') && s.has('KAPI-3'));
});

/* --- B --- */
t('B1 sunucunun her aracı istemcide var, istemcide fazlası yok', () => {
  const sunucu = S.ARACLAR.map((a) => a.ad).sort();
  const blok = istemci.slice(istemci.indexOf('var ARAC = {'), istemci.indexOf('var aracCalistir'));
  const ist = [...blok.matchAll(/^  ([a-z_]+): function/gm)].map((m) => m[1]).sort();
  assert.deepEqual(ist, sunucu);
});
t('B2 proje araçları yalnız proje modeli varken verilir; hesap araçları her zaman', () => {
  const yok = S.araclarFor(false).map((x) => x.function.name), var_ = S.araclarFor(true).map((x) => x.function.name);
  for (const a of ['proje_detay', 'nesne_ara', 'olc', 'mahal_analiz', 'kontrol_calistir']) { assert.ok(!yok.includes(a)); assert.ok(var_.includes(a)); }
  for (const a of ['merdiven_hesap', 'imar_hesap', 'u_degeri', 'gunes', 'kiris_onboyut', 'olcek']) assert.ok(yok.includes(a));
  for (const f of S.araclarFor(true)) assert.equal(f.function.parameters.type, 'object');
});

/* --- C --- */
const sql = read('supabase/migrations/20261203_acadia_mimar.sql');
t('C1 kapı satırı açık eklenir ama var olan ayarı ezmez', () => {
  assert.match(sql, /values \('acadia_mimar', '\{"acik": true, "gunluk": 80, "gemini": true\}'::jsonb, now\(\)\)\s+on conflict \(key\) do nothing/);
});
t('C2 kota: misafir/oturumsuz -2, dolu -1, sınır 1–1000; yalnız authenticated çağırır; tablo yalnız okunur', () => {
  assert.match(sql, /if u is null or public\.misafir_mi\(\) then return -2/);
  assert.match(sql, /if n is null then return -1/);
  assert.match(sql, /greatest\(1, least\(coalesce\(p_sinir, 80\), 1000\)\)/);
  assert.match(sql, /revoke all on function public\.acadia_kota_al\(text, integer\) from public, anon/);
  assert.match(sql, /create policy acadia_kullanim_oku on public\.acadia_kullanim for select to authenticated using \(user_id = auth\.uid\(\)\)/);
  assert.ok(!/acadia_kullanim for (insert|update|delete|all)/.test(sql), 'kullanıcı sayacı yazamaz');
});
t('C3 sunucu kota yalnız ilk istekte alınır, kapı kapalıysa 503 kapali, misafir 403', () => {
  const f = read('supabase/functions/acadia-mimar/index.ts');
  assert.match(f, /if \(!ak\.tur\) \{\s*const \{ data: kalan, error: kErr \} = await uc\.rpc\('acadia_kota_al'/);
  assert.match(f, /kapali: true \}, 503\)/);
  assert.match(f, /is_anonymous\) return json\(\{ error: [^}]+\}, 403\)/);
  assert.match(f, /tool_choice: sonTur \? 'none' : 'auto'/);
});

/* --- D --- */
const html = read('cad/index.html');
t('D1 çekirdek bulut çağrısını ajana devreder, cevap sonrası kancayı çağırır, hibrit API açık', () => {
  assert.match(html, /if \(window\.ACADIA_AJAN\) \{ window\.ACADIA_AJAN\.sor\(soru, konular, gecmis, cb\); return; \}/);
  assert.match(html, /window\.ACADIA_AJAN\.sonra\(el, r\)/);
  assert.match(html, /bulutCevap: bulutCevap, gecmis: gecmis, mesaj: mesaj/);
  assert.ok(html.indexOf('<script src="cad-bulut.js') > 0 && html.indexOf('<script src="cad-bulut.js') < html.indexOf('<script src="acadia-ajan.js'), 'ajan bulut modülünden sonra yüklenir');
});
t('D2 izin yoksa proje modeli gitmez; proje sorusunda izin kartı sorulur', () => {
  assert.match(istemci, /var proje = null; if \(izinli\) \{ try \{ proje = projeModeli\(\);/);
  assert.match(istemci, /if \(izinVar\(\)\) basla\(true\);\s*else if \(projeLazim\) izinSor\(basla\);\s*else basla\(false\);/);
  assert.match(istemci, /u === 'bulutizin'/);
});
t('D3 bilgi tabanı 16 dersin tamamı; baglam() nesne türünü `tip`ten okur', () => {
  const m = html.match(/var PAKET = \[([^\]]+)\]/); assert.ok(m);
  assert.equal(m[1].split(',').length, 16);
  assert.match(html, /var o = \{ tur: e\.tip \|\| '\?', katman: e\.k \}/);
});
t('D4 mahal alanı m² olarak bir kez çevrilir (C.mahalAlan zaten m² döner)', () => {
  assert.match(istemci, /var mahalM2 = function \(d, v\) \{ try \{ var a = C\.mahalAlan\(d, v\); if \(typeof a === 'number' && isFinite\(a\)\) return Math\.round\(a \* 100\) \/ 100;/);
  assert.ok(!/m2\(mahal/.test(istemci));
});

/* --- E: 2. aşama --- */
t('E1 doğrulama: destekli sayı geçer (biçim, yuvarlama, birim dönüşümü); uydurma sayı ve madde yakalanır; birimsiz tam sayı ve yıl sınanmaz', () => {
  const destek = '{"mahaller":[{"id":"MAHAL-7","alan_m2":12.04}],"en_dar_kenar_m":2.8} kapı 90 cm, U 0,335';
  assert.deepEqual(S.dogrula('Salon 12,04 m², en dar kenar 280 cm, kapı 0,9 m genişlikte. U ≈ 0,34 W/m²K.', destek), { desteksiz: [], madde: [] });
  assert.deepEqual(S.dogrula('Salon yaklaşık 12 m².', destek).desteksiz, []);
  const r = S.dogrula('Salon 18,5 m² olmalı; Madde 25 gereği kapı 110 cm.', destek);
  assert.deepEqual(r.desteksiz, ['18,5 m²', '110 cm']); assert.deepEqual(r.madde, ['Madde 25']);
  assert.deepEqual(S.dogrula('2 sorun var, 3 adımda çöz. 1958 tarihli yapı.', destek), { desteksiz: [], madde: [] });
  assert.deepEqual(S.dogrula('Kaynaktaki Madde 25 burada.', 'Planlı Alanlar madde 25 ...').madde, []);
});
t('E2 sayı ayrıştırma: TR/EN ondalık ve binlik iki anlamlı olarak denenir', () => {
  assert.deepEqual(S.sayilar('12,04 m²')[0].degerler, [12.04]);
  assert.deepEqual(S.sayilar('2.8 m')[0].degerler, [2.8]);
  assert.deepEqual(S.sayilar('1.200 m²')[0].degerler.sort((a, b) => a - b), [1.2, 1200]);
  assert.equal(S.sayilar('12 mahal').length, 0, '"m" birimi sözcüğün başı değil');
});
t('E3 cevap kaynakları: yalnız verilen [B..] numaraları kalır, tekrar atılır', () => {
  const r = S.cevapCoz('{"cevap":"x","kaynaklar":["B1","[B2]","b1","B9"]}', new Set(), new Set(), new Set(['B1', 'B2']));
  assert.deepEqual(r.kaynaklar, ['B1', 'B2']);
});
t('E4 kunye_guncelle yalnız proje hafızası varken verilir; istemcide de var', () => {
  assert.ok(!S.araclarFor(true, false).some((f) => f.function.name === 'kunye_guncelle'));
  assert.ok(S.araclarFor(true, true).some((f) => f.function.name === 'kunye_guncelle'));
  assert.ok(!S.araclarFor(false, true).some((f) => f.function.name === 'kunye_guncelle'));
  assert.match(istemci, /kunye_guncelle: function \(g\)/);
});
t('E5 bilgi üretici: 16 ders, kimlikler tekil ve kararlı, parçalar sınırda; SQL dosyası güncel (yeniden üretilince aynı)', () => {
  const B = require(path.join(kok, 'tools', 'acadia-bilgi.js'));
  const L = B.parcala(), L2 = B.parcala();
  assert.equal(B.PAKETLER.length, 16);
  assert.equal(new Set(L.map((x) => x.ders)).size, 16);
  assert.ok(L.length > 1000, 'parça sayısı: ' + L.length);
  assert.equal(new Set(L.map((x) => x.id)).size, L.length);
  assert.deepEqual(L.map((x) => x.id + x.ozet_hash), L2.map((x) => x.id + x.ozet_hash));
  assert.ok(L.every((x) => x.metin.length <= 2400 && x.metin.length >= 12));
  for (const tur of ['anlatim', 'kavram', 'kural', 'soru', 'ornek', 'hata']) assert.ok(L.some((x) => x.tur === tur), tur);
  assert.equal(read('supabase/migrations/20261204b_acadia_bilgi_veri.sql'), B.sqlYaz(L), 'node tools/acadia-bilgi.js ile yeniden üret');
});
const sql2 = read('supabase/migrations/20261204_acadia_bilgi_hafiza.sql');
t('E6 bilgi tablosu: herkes (oturumlu) okur, kimse yazamaz; arama VEYA ile, gömme yoksa tam metin', () => {
  assert.match(sql2, /create policy acadia_bilgi_oku on public\.acadia_bilgi for select to authenticated using \(true\)/);
  assert.ok(!/on public\.acadia_bilgi for (insert|update|delete|all)/.test(sql2));
  assert.match(sql2, /replace\(plainto_tsquery\('turkish', coalesce\(p_sorgu, ''\)\)::text, '&', '\|'\)::tsquery/);
  assert.match(sql2, /where p_gomme is not null and b\.gomme is not null/);
  assert.match(sql2, /grant execute on function public\.acadia_bilgi_ara\(text, extensions\.vector, integer\) to authenticated, service_role/);
});
t('E7 hafıza tablosu: yalnız sahibi, misafir yazamaz, boy sınırları; istemci yalnız izinliyken okur/yazar', () => {
  assert.match(sql2, /create policy acadia_hafiza_sahip on public\.acadia_hafiza for all to authenticated\s+using \(user_id = auth\.uid\(\)\) with check \(user_id = auth\.uid\(\)\)/);
  for (const p of ['ekleyemez', 'degistiremez', 'silemez']) assert.match(sql2, new RegExp('zz_misafir_' + p + ' on public\\.acadia_hafiza as restrictive'));
  assert.match(sql2, /jsonb_array_length\(mesajlar\) <= 40/);
  assert.match(istemci, /if \(!izinVar\(\) \|\| !s \|\| !pid/);
  assert.match(istemci, /if \(h\) hafizaEkle\(soru, j\.cevap\)/);
});

/* --- F: 3. aşama --- */
t('F1 tuval işaretleri: yalnız bilinen kimlik, numara 1–9 tekil (çakışan yeniden numaralanır), tür üç değerden biri, en çok 6, sıralı', () => {
  const n = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
  const r = S.isaretCoz([{ no: 2, id: 'A', tur: 'sorun', not: 'x' }, { no: 2, id: 'B', tur: 'kötü' }, { no: 1, id: 'UYDURMA' }, { no: 99, id: 'C' }, { id: 'D' }, { id: 'E' }, { id: 'F' }, { id: 'G' }], n);
  assert.equal(r.length, 6); assert.ok(!r.some((x) => x.id === 'UYDURMA'));
  assert.equal(new Set(r.map((x) => x.no)).size, r.length);
  assert.deepEqual(r.map((x) => x.no), [...r.map((x) => x.no)].sort((a, b) => a - b));
  assert.equal(r.find((x) => x.id === 'B').tur, 'not');
  const c = S.cevapCoz('{"cevap":"x","olculer":[{"id":"A","id2":"B"},{"id":"A","id2":"A"},{"id":"A","id2":"YOK"}]}', new Set(), n);
  assert.deepEqual(c.olculer, [{ id: 'A', id2: 'B' }]);
});
t('F2 görsel girdi: yalnız PNG/JPEG base64 data URL, boy sınırlı; kapı gorsel:false ile kapanır', () => {
  assert.deepEqual(S.gorselCoz('data:image/png;base64,QUJD'), { mime: 'image/png', veri: 'QUJD' });
  assert.equal(S.gorselCoz('data:image/svg+xml;base64,QUJD'), null);
  assert.equal(S.gorselCoz('data:image/png;base64,<script>'), null);
  assert.equal(S.gorselCoz('https://x/y.png'), null);
  assert.equal(S.gorselCoz('data:image/png;base64,' + 'A'.repeat(S.GORSEL_MAX)), null);
  assert.equal(S.kapiCoz({ acik: true, gorsel: false }).gorsel, false);
});
t('F3 sunucu: gözlem yalnız ilk turda ve proje modeliyle hesaplanır, araç yanıtında geri döner, doğrulama havuzuna girmez', () => {
  const f = read('supabase/functions/acadia-mimar/index.ts');
  assert.match(f, /if \(!gozlem && !ak\.tur && projeMetin && kapi\.gorsel\)/);
  assert.match(f, /return json\(\{ tur: 'arac', cagrilar, adim: ak\.tur, gozlem \}\)/);
  const destek = f.match(/const destek = \[([^\]]+)\]/)[1];
  assert.ok(!/gozlem/.test(destek), 'gözlem kanıt değildir');
  assert.match(f, /const nesneIds = kimlikler\(projeMetin \+ odakMetin/);
});
t('F4 istemci: görüntü yalnız izinliyken ve ilk turda gider; gözlem geri yollanır; @ad ve seçim odağa girer; ölçü değeri çizimden', () => {
  assert.match(istemci, /if \(izinli && \(gorselIstek \|\| gorselSorusu\(soru\)\)\) \{ try \{ gorsel = goruntuAl\(\);/);
  assert.match(istemci, /gorsel: akis\.length \|\| gozlem \? null : gorsel, gozlem: gozlem/);
  assert.match(istemci, /if \(j\.gozlem\) gozlem = String\(j\.gozlem\)/);
  assert.match(istemci, /var odak = izinli \? odakAl\(soru\) : \[\]/);
  assert.match(istemci, /return e \? \{ id: o\.id, id2: o\.id2, p: e\.p, q: e\.q, d: e\.d \}/);
  assert.match(istemci, /var e = enYakin\(a, b\)/);
  assert.match(istemci, /s\.length > 1500000/);
});

/* --- G: 4. aşama --- */
t('G1 düzeltme önerileri: yalnız beyaz liste türleri, bilinen kimlik, değer sınırları; en çok 3; ham işlem kabul edilmez', () => {
  const n = new Set(['KAPI-3', 'MAHAL-7', 'DUVAR-1', 'LINE-9']);
  const r = S.duzeltmeCoz([
    { tur: 'kapi_genislik', id: 'KAPI-3', cm: 90, baslik: 'Kapıyı 90 cm yap' },
    { tur: 'kapi_genislik', id: 'KAPI-3', cm: 5 },                    /* sınır dışı */
    { tur: 'sil', id: 'LINE-9' },                                       /* ham işlem: reddedilir */
    { tur: 'mahal_ad', id: 'UYDURMA', ad: 'Mutfak' },                  /* bilinmeyen kimlik */
    { tur: 'katman_tasi', ids: ['LINE-9', 'YOK'], katman: 'DUVAR' },
    { tur: 'duvar_kalinlik', id: 'DUVAR-1', cm: 25 },
  ], n);
  assert.deepEqual(r.map((x) => x.tur), ['kapi_genislik', 'katman_tasi', 'duvar_kalinlik']);
  assert.deepEqual(r[1].ids, ['LINE-9']);
  assert.ok(!S.DUZ_TUR.includes('sil') && !S.DUZ_TUR.includes('ekle'));
  assert.deepEqual(S.cevapCoz('{"cevap":"x","duzeltmeler":[{"tur":"mahal_ad","id":"MAHAL-7","ad":"Salon"}]}', new Set(), n).duzeltmeler[0].ad, 'Salon');
});
t('G2 rehber: en çok 8 adım; bilinmeyen koşul manuel olur; komut büyük harf; sayılar sınırlı', () => {
  const r = S.rehberCoz({ baslik: 'Kesit', adimlar: [
    { metin: 'Kesit çizgisini koy', komut: 'KESITIS', kosul: { tur: 'nesne_var', tip: 'kesitis', en_az: 1 } },
    { metin: 'Ölçüle', komut: 'rm -rf', kosul: { tur: 'olcu_var', en_az: 9999 } },
    { metin: 'Kontrol', kosul: { tur: 'kod_calistir', js: 'alert(1)' } },
    { metin: '', kosul: { tur: 'manuel' } },
  ] });
  assert.equal(r.adimlar.length, 3);
  assert.equal(r.adimlar[0].komut, 'KESITIS'); assert.equal(r.adimlar[1].komut, null);
  assert.equal(r.adimlar[1].kosul.en_az, 200);
  assert.deepEqual(r.adimlar[2].kosul, { tur: 'manuel' });
  assert.equal(S.rehberCoz({ adimlar: Array.from({ length: 12 }, (_, i) => ({ metin: 'a' + i })) }).adimlar.length, 8);
});
t('G3 jüri: 5 eksen, en çok 5 soru, eksen yoksa sırayla; puan 0–100 dışı reddedilir', () => {
  const s = S.juriSoruCoz({ sorular: [{ eksen: 'kavram', soru: 'Avlu kavramın plana nasıl yansıyor?' }, { eksen: 'uydurma', soru: 'Salonun kuzeye bakması bilinçli mi?' }, { soru: 'kısa' }] });
  assert.deepEqual(s.map((x) => x.eksen), ['kavram', 'fonksiyon']);
  assert.equal(S.juriPuanCoz({ puan: 140 }), null);
  assert.deepEqual(S.juriPuanCoz({ puan: 72.4, guclu: 'g', gelistir: 'x', ornek: 'o' }), { puan: 72, guclu: 'g', gelistir: 'x', ornek: 'o' });
});
t('G4 sunucu: jüri ayrı kota, değerlendirme kota harcamaz, rehber soru hakkından düşer', () => {
  const f = read('supabase/functions/acadia-mimar/index.ts');
  assert.match(f, /await kota\('acadia_juri', kapi\.juri\)/);
  assert.match(f, /if \(b\.action === 'rehber'\) \{[\s\S]*?await kota\('acadia_mimar', kapi\.gunluk\)/);
  const deg = f.slice(f.indexOf('/* juri_degerlendir'), f.indexOf("return json({ tur: 'juri_puan'"));
  assert.ok(!/kota\(/.test(deg), 'değerlendirme kota almaz');
});

const cozum = read('cad/acadia-cozum.js');
t('G5 istemci düzeltme: yalnız C.dene ile önizlenir, uygulamadan önce yeniden denetlenir, C.islem ile tek adım; yeni kritik bulgu engeller', () => {
  assert.match(cozum, /var r = C\.dene\(U\.d, ops\);/);
  assert.match(cozum, /var h = C\.denetle\(U\.d, b\.ops\); if \(h\.length\)/);
  assert.match(cozum, /C\.islem\(U\.d, 'Acadia düzeltmesi: ' \+ b\.z\.baslik, function \(dd\) \{ C\.uygula\(dd, b\.ops\); \}\)/);
  assert.match(cozum, /kritik \? ' disabled/);
  for (const tur of S.DUZ_TUR) assert.ok(cozum.includes("case '" + tur + "'"), 'istemci opsKur: ' + tur);
});
t('G6 rehber koşulları: sunucu beyaz listesi = istemci sınayıcısı; jüri cevabı yalnız prova açıkken yakalanır', () => {
  for (const k of S.KOSUL_TUR.filter((x) => x !== 'manuel')) assert.ok(cozum.includes("case '" + k + "'"), 'kosulSina: ' + k);
  assert.match(cozum, /if \(juri && juri\.aktif && !Y\.bekleyen\) \{ juriCevap\(s\); return; \}/);
  assert.match(cozum, /I\.izinSor\(function \(ok\) \{ if \(ok\) basla\(\);/);
});
t('G7 sağlık taraması yereldir (ağ yok): Inspector + yönetmelik + anlatım; çekirdek ajandan sonra yüklenir', () => {
  const tara = cozum.slice(cozum.indexOf('var saglikTara'), cozum.indexOf('var saglikKart'));
  assert.ok(/C\.dogrula\(d\)/.test(tara) && /C\.yonetmelikDenetle/.test(tara));
  assert.ok(!/istek\(|fetch\(/.test(tara), 'tarama buluta gitmez');
  const html = read('cad/index.html');
  assert.ok(html.indexOf('<script src="acadia-ajan.js') < html.indexOf('<script src="acadia-cozum.js'));
});

console.log('\n' + gec + ' test gecti' + (kal ? ' (' + kal + ' BASARISIZ)' : ''));
if (kal) process.exit(1);
