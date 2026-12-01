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

const S = loadFromSource('supabase/functions/acadia-mimar/index.ts', ['kes', 'ARAC_TUR', 'SONUC_MAX', 'ARACLAR', 'araclarFor', 'yonlendir', 'kapiCoz', 'akisMesaj', 'cevapCoz', 'kimlikler']);
const istemci = read('cad/acadia-ajan.js');

/* --- A --- */
t('A1 kapı: yalnız {acik:true} açık; günlük sınır 1–1000, varsayılan 80; gemini yalnız false ile kapanır', () => {
  assert.equal(S.kapiCoz(null), null); assert.equal(S.kapiCoz({}), null); assert.equal(S.kapiCoz({ acik: 'true' }), null); assert.equal(S.kapiCoz({ acik: false }), null);
  assert.deepEqual(S.kapiCoz({ acik: true }), { gunluk: 80, gemini: true });
  assert.deepEqual(S.kapiCoz({ acik: true, gunluk: 5000, gemini: false }), { gunluk: 1000, gemini: false });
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

console.log('\n' + gec + ' test gecti' + (kal ? ' (' + kal + ' BASARISIZ)' : ''));
if (kal) process.exit(1);
