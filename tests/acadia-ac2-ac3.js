/* ==========================================================================
   ACADEX — AC-2 + AC-3: ACADIA HAKKI = ONAYLI UYGULAMA, KAYITLI SUNUMDA KALICI DÜZENLEME YETKİSİ (tests/acadia-ac2-ac3.js)

   AC-2  Öğrenci hakkı yalnız modelin önerisi GERÇEKTEN uygulandığında düşer. Önizleme, vazgeçme, hata/ret, bayat ve yerel işler hak harcamaz. Sunucu öneriyi teslim
         ederken hakkı TUTAR (tutma 60 dk), istemci uygulamadan sonra ek_onayla, olmazsa ek_vazgec gönderir. Onay idempotent; fiziksel çağrı sayacı AYRI (iade edilmez, tavan 8).
   AC-3  Hak sunuma bağlı kalıcı DEFTERDE (sunum_ek_bilet + 20261220): ilk kayıttan sonra ek_bagla (sunum kimliği + gerçek sahip), bilet (HMAC, 3 sa) süresi dolunca ya da başka
         tarayıcıda/yeniden başlatmada ek_yenile aynı kimlikle YENİ bilet verir (yeni hak yok). Deftersiz (eski) deste: kayit_yok, hak uydurulmaz.

   A  göç/sunucu sözleşmesi   B  PGlite: durum makinesi, sahiplik, bağlama/yenileme, temizlik   C  gerçek işleyici + PGlite (iki işlem örneği = yeniden başlatma / başka işçi)
   Sağlayıcılar taklittir; canlı Supabase/model çağrısı YOK. PGlite yoksa B ve C ATLANDI (geçti sayılmaz).
   Çalıştırma: PGLITE_DIR=<@electric-sql/pglite bulunan node_modules> node tests/acadia-ac2-ac3.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const K = require('./_ek-kos.js');
const { U1, U2, U3, MISAFIR, SRV_K, INK, EK_HAK, gm, hataY, TA_OK, TA, TAY, TOP, bilgi, sunucu, degis, pg, atla, cagir } = K;
const { test, summary } = makeRunner();
const SQL = readSource('supabase/migrations/20261220_sunum_ek_defter.sql').replace(/--[^\n]*/g, '');
const P = () => K.getP();
const PID1 = 'a1a10000-0000-4000-8000-000000000001', PID2 = 'a1a10000-0000-4000-8000-000000000002', PID3 = 'a1a10000-0000-4000-8000-000000000003', PIDU2 = 'a1a10000-0000-4000-8000-0000000000b2';
const H16 = /^[0-9a-f]{16}$/;
const sun = async (id, uid, surum) => { await P().kok("insert into public.presentations(id, user_id, title) values ($1, $2, 'AC test')", [id, uid]); await P().kok("insert into public.presentation_slides(presentation_id, order_index, content) values ($1, 0, $2::jsonb)", [id, JSON.stringify({ surum: surum || 's-1' })]); };
const satirD = async (id) => (await P().kok('select user_id, harcanan, fiziksel, ops, tut, kalici, sunum_id, exp_ms, kayit_exp from public.sunum_ek_bilet where id = $1', [id]))[0] || null;
let hazir = null;
const kur = async () => { if (hazir) return hazir; if (!(await pg())) return (hazir = false); await P().kok('insert into public.presentations(id, user_id, title) values ($1, $2, $3) on conflict do nothing', [PIDU2, U2, 'U2']).catch(() => {}); return (hazir = true); };

/* ---------------- A: kaynak sözleşmesi ---------------- */
test('A1 göç: yalnız yeni işlev/sütun; hepsi security definer + sunum_ek_kim (auth.uid, misafir/anon yok); anon/public çalıştıramaz; kalıcı satır temizlenmez; sunum silinince defter silinir; bir sunuma tek defter', () => {
  const fn = [...SQL.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)/g)].map((m) => m[1]).sort();
  assert.deepEqual(fn, ['sunum_ek_al', 'sunum_ek_ayir', 'sunum_ek_bagla', 'sunum_ek_bitir', 'sunum_ek_cagri', 'sunum_ek_kaydet', 'sunum_ek_onayla', 'sunum_ek_rezerv', 'sunum_ek_sonuc', 'sunum_ek_vazgec', 'sunum_ek_yenile']);
  ['bagla', 'onayla', 'vazgec', 'yenile', 'bitir', 'ayir', 'al'].forEach((ad) => { const m = new RegExp('create or replace function public\\.sunum_ek_' + ad + '\\([^)]*\\)[\\s\\S]*?\\$\\$').exec(SQL); assert.ok(m && /security definer set search_path = public/.test(m[0]), ad); assert.ok(/sunum_ek_kim\(\)/.test(SQL.slice(m.index, m.index + 1800)), ad + ' çağıranı auth.uid ile bulur'); });
  assert.ok(!/grant execute[^;]*\bto\s+(anon|public)\b/i.test(SQL) && !/\bservice_role\b/.test(SQL), 'anon/public/service_role yok'); assert.ok(!/p_uid/.test(SQL), 'kullanıcı kimliği parametreyle alınmaz');
  assert.match(SQL, /sunum_id uuid references public\.presentations\(id\) on delete cascade/); assert.match(SQL, /create unique index if not exists sunum_ek_bilet_sunum on public\.sunum_ek_bilet \(sunum_id\) where sunum_id is not null/);
  assert.match(SQL, /where exp_ms < t - 3600000 and not kalici;/); assert.match(SQL, /and not kalici and id in \(/);
  assert.match(SQL, /p\.user_id|x\.user_id = u|x\.user_id = auth\.uid\(\)/, 'bağlama/yenilemede sunumun gerçek sahibi sınanır'); assert.match(SQL, /for update/, 'onay satır kilidiyle');
  assert.match(SQL, /lim int := least\(greatest\(coalesce\(p_max, 0\), 0\), 2\)/); assert.match(SQL, /if b\.harcanan \+ r >= lim then return null; end if;/, 'tutmalar hakkı aşamaz'); assert.match(SQL, /b\.fiziksel >= 8/, 'fiziksel tavan ayrı');      /* AC-4A kapanış: ayır plpgsql (tutma salma) */
  assert.ok([...SQL.matchAll(/set fiziksel = ([^\n]{0,30})/g)].every((m) => /^b\.fiziksel \+ 1/.test(m[1])) && !/fiziksel\s*=\s*(0|least|greatest)/.test(SQL), 'fiziksel sayaç hiçbir yerde azaltılmaz/sıfırlanmaz');
});
test('A2 sunucu: ek_onayla / ek_vazgec / ek_bagla / ek_yenile misafire kapalı (403) ve hafif sınırlı; asetat_uret + toplu_onar yalnız ek2:1 gelince tutar (eski istemci eski davranış); onay yanıtta yalnız kimlik; istemci ek2 gönderir', () => {
  assert.match(SRV_K, /action === "ek_yenile" \|\| action === "ek_bagla" \|\| action === "ek_onayla" \|\| action === "ek_vazgec"/); assert.match(SRV_K, /ek2 = Number\(body && body\.ek2\) === 1;/); assert.match(SRV_K, /ek2 = Number\(body\.ek2\) === 1;/);
  assert.match(SRV_K, /EK_HAFIF_N = 120/); assert.match(SRV_K, /ekHafifSinir\(kimlik, o\.simdi\(\)\)/);
  assert.match(INK, /gv\.bilet = y\.ekBilet; gv\.ek2 = 1;/); assert.match(INK, /gv\.butce = ekAy; gv\.ek2 = 1; \}/);
  assert.equal((INK.match(/ekOnayla\(d, on[,)]/g) || []).length >= 3, true, 'onay yalnız uygulama başarısından sonra çağrılır (ekYoUygula, ekBolumSon, ekPSon)');
  assert.match(INK, /if \(r && r\.ok\) ekOnayla\(d, on, r\.before\); else ekVazgec\(d, on\);/); assert.match(INK, /if \(m\) ekOnayla\(d, on, m && m\.before\); else ekVazgec\(d, on\);/);
  assert.match(INK, /sonuc\.modelUyg > 0\) \{ P\.onay = null; ekOnayla\(d, on\); \} else if \(!sonuc\.bekleyen\) \{ P\.onay = null; ekVazgec\(d, on\); \}/);
  assert.match(INK, /var ISTEMCI_DERLEME = '96-ac23'/); assert.match(SRV_K, /const SUNUM_DERLEME = "96-ac23"/);
});
test('A3 istemci: kart sadeleştirme (sade/kisa) yazımları HİÇBİR kartı varsayılan işaretli getirmez; öteki niyetler eski gibi; uygula düğmesi seçim yokken kapalı', () => {
  const A = (x) => (Array.isArray(x) ? x : []); const imYoSecKur = new Function('arr', INK.match(/  var imYoSecKur = function[^\n]+/)[0] + '; return imYoSecKur;')(A), imYoKartOneri = new Function('arr', INK.match(/  var imYoKartOneri = function[^\n]+/)[0] + '; return imYoKartOneri;')(A);
  const yuva = [{ i: 0, agir: false }, { i: 1, agir: true }, { i: 2 }];
  assert.deepEqual(imYoSecKur({ kartlar: [1, 2, 3], yuva, niyet: { t: ['sade'] } }), { 0: false, 1: false, 2: false }); assert.deepEqual(imYoSecKur({ kartlar: [1], yuva, niyet: { t: ['kisa', 'okunur'] } }), { 0: false, 1: false, 2: false });
  assert.deepEqual(imYoSecKur({ kartlar: [1, 2, 3], yuva, niyet: { t: ['hesap'] } }), { 0: true, 1: false, 2: true }, 'kart yazımı olmayan niyet etkilenmez'); assert.deepEqual(imYoSecKur({ yuva, niyet: { t: ['sade'] } }), { 0: true, 1: false, 2: true }, 'kartsız asetat (düz liste) etkilenmez');
  assert.equal(imYoKartOneri({ kartlar: [1], niyet: { t: ['detay'] } }), false);
  assert.match(INK, /!imYoKartSay\(o, YO\.sec\)\.sec && !o\.h\.not && !arr\(o\.h\.sil\)\.length && !arr\(o\.h\.ek\)\.length/, 'seçili kart yokken uygula düğmesi kapalı');
});

/* ---------------- B: gerçek Postgres (PGlite): durum makinesi ---------------- */
const IMZ = { j: '{"rev":1,"dusen":[],"uret":[],"parca":[]}', s: 'a'.repeat(64) };
const id16 = (n) => 'd' + n.toString(16).padStart(15, '0'), op16 = (n) => 'e' + n.toString(16).padStart(15, '0');
test('B1 durum makinesi: ayır tutar (hak düşmez), 3. ayırma tutma varken reddedilir; bitir p→onay = 1 hak; onay idempotent (iki kez = bir hak); vazgeç tutmayı açar; c geri alınmaz; r onaylanamaz; hak ≤ 2', async () => {
  if (!(await kur())) return atla('B1'); const q1 = P().kim(U1), t = Date.now() + 3600000, id = id16(1);
  assert.equal((await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: t, p_kayit: IMZ })).data, true);
  const al0 = (await cagir(q1, 'sunum_ek_al', { p_id: id })).data; assert.deepEqual([al0.harcanan, al0.rezerv, al0.defter, al0.tavan], [0, 0, 1, 8]);
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 9, p_op: op16(1) })).data, 1); assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 9, p_op: op16(2) })).data, 2);
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 9, p_op: op16(3) })).data, null, 'tutmalar hakkı aşamaz (p_max 9 da 2\'yi geçemez)');
  let al = (await cagir(q1, 'sunum_ek_al', { p_id: id })).data; assert.deepEqual([al.harcanan, al.rezerv], [0, 2], 'iki tutma, harcanan 0');
  assert.equal((await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).data.durum, 'gecersiz', 'r (sağlayıcı çalışıyor) onaylanamaz: istemci uyduramaz');
  assert.equal((await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'p' })).data, true); assert.equal((await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'p' })).data, null, 'bitir yalnız r → p/v (ikinci kez yok)');
  assert.equal((await satirD(id)).harcanan, 0, 'öneri teslimi hak harcamaz');
  let o = (await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).data; assert.deepEqual([o.durum, o.harcanan], ['tamam', 1]);
  o = (await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).data; assert.deepEqual([o.durum, o.harcanan], ['zaten', 1], 'aynı öneri iki kez = tek hak');
  o = (await cagir(q1, 'sunum_ek_vazgec', { p_id: id, p_op: op16(1) })).data; assert.deepEqual([o.durum, o.harcanan], ['harcandi', 1], 'harcanan hak istemciyle iade edilemez');
  assert.equal((await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(2), p_sonuc: 'v' })).data, true); o = (await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(2) })).data; assert.deepEqual([o.durum, o.harcanan], ['gecersiz', 1], 'geçersiz öneri onaylanamaz');
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(4) })).data, 2, 'harcanan 1 + tutma 1');
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(5) })).data, null); assert.equal((await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(4), p_sonuc: 'p' })).data, true);
  o = (await cagir(q1, 'sunum_ek_vazgec', { p_id: id, p_op: op16(4) })).data; assert.deepEqual([o.durum, o.harcanan], ['tamam', 1], 'terk edilen önizleme hak harcamaz'); o = (await cagir(q1, 'sunum_ek_vazgec', { p_id: id, p_op: op16(4) })).data; assert.equal(o.durum, 'zaten');
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(6) })).data, 2); assert.equal((await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(6), p_sonuc: 'p' })).data, true);
  o = (await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(6) })).data; assert.deepEqual([o.durum, o.harcanan], ['tamam', 2]); assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(7) })).data, null, 'hak 0: yeni hak oluşmaz');
  assert.equal((await satirD(id)).harcanan, 2);
});
test('B2 fiziksel çağrı sayacı AYRI: yalnız r işlemi için artar, hiçbir yolla (vazgeç, v, onay, yenileme) azalmaz, tavan 8; önizleme sınırsız model çağrısına dönüşmez', async () => {
  if (!(await kur())) return atla('B2'); const q1 = P().kim(U1), t = Date.now() + 3600000, id = id16(2);
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: t, p_kayit: IMZ }); let say = 0;
  for (let i = 1; i <= 12; i++) { const op = op16(100 + i); const a = (await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op })).data; if (a == null) break; const c = (await cagir(q1, 'sunum_ek_cagri', { p_id: id, p_op: op })).data; if (c != null) say = c;
    await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op, p_sonuc: 'p' }); await cagir(q1, 'sunum_ek_vazgec', { p_id: id, p_op: op }); assert.ok((await satirD(id)).fiziksel >= say, 'fiziksel azalmadı'); }
  const s = await satirD(id); assert.equal(s.fiziksel, 8, 'önizle-vazgeç döngüsü 8 sağlayıcı çağrısıyla biter (hak 2 olsa da)'); assert.equal(s.harcanan, 0);
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(300) })).data, null, 'fiziksel tavan dolunca hak olsa da yeni öneri yok');
  assert.equal((await cagir(q1, 'sunum_ek_cagri', { p_id: id, p_op: op16(101) })).data, null, 'r olmayan işleme çağrı sayılmaz');
});
test('B3 tutma süresi: 60 dk sonra tutma düşer (yeni öneri alınabilir), süresi dolmuş tutma onaylanamaz; takılı r işlemi ölünce hakkı sonsuza kadar kilitlemez', async () => {
  if (!(await kur())) return atla('B3'); const q1 = P().kim(U1), t = Date.now() + 3600000, id = id16(3);
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: t, p_kayit: IMZ }); await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(1) }); await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(2) });
  await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'p' });
  assert.equal((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(3) })).data, null);
  await P().kok("update public.sunum_ek_bilet set tut = (select jsonb_object_agg(k, (v::text::bigint - 3700000)) from jsonb_each(tut) as x(k, v)) where id = $1", [id]);      /* 61 dk geçti */
  const o = (await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).data; assert.deepEqual([o.durum, o.harcanan], ['tamam', 1], 'AC-4A kapanış: süresi dolmuş tutma, kapasite varsa GEÇ ONAYLANIR (ağ kesintisi); kapasite yoksa gecersiz → tests/acadia-ac2-ac3-kapanis.js K4'); assert.equal((await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(2) })).data.durum, 'gecersiz', 'ölü r (hiç p olmamış) onaylanamaz');
  assert.equal((await cagir(q1, 'sunum_ek_al', { p_id: id })).data.rezerv, 0); assert.ok((await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(3) })).data >= 1, 'tutma düştü, yeni öneri alınabilir');
});
test('B4 sahiplik: başka kullanıcı/misafir/anon hiçbir RPC ile sayaca dokunamaz (onayla, vazgeç, bitir, ayır, bağla, yenile); tabloya doğrudan yetki yok; işlem kimliği tahmin edilse bile', async () => {
  if (!(await kur())) return atla('B4'); const q1 = P().kim(U1), q2 = P().kim(U2), qm = P().kim(MISAFIR, { misafir: true }), qa = P().kim(U1, { anon: true }), t = Date.now() + 3600000, id = id16(4);
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: t, p_kayit: IMZ }); await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(1) }); await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'p' });
  for (const [kim, q] of [['U2', q2], ['misafir', qm]]) { assert.equal((await cagir(q, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).data, null, kim + ' onaylayamaz'); assert.equal((await cagir(q, 'sunum_ek_vazgec', { p_id: id, p_op: op16(1) })).data, null);
    assert.equal((await cagir(q, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(9) })).data, null); assert.equal((await cagir(q, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'v' })).data, null); assert.equal((await cagir(q, 'sunum_ek_bagla', { p_id: id, p_sunum: PID1 })).data, kim === 'U2' ? 'sahip_degil' : 'gecersiz'); }
  assert.equal((await cagir(qa, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) })).error.code, '42501', 'anon çalıştıramaz');
  for (const s of ['select * from public.sunum_ek_bilet', 'update public.sunum_ek_bilet set harcanan = 0', "update public.sunum_ek_bilet set ops = '{}'", 'delete from public.sunum_ek_bilet']) assert.equal((await q1(s)).hata, '42501', s);
  const x = await satirD(id); assert.deepEqual([x.harcanan, x.ops[op16(1)]], [0, 'p'], 'saldırı sayaçları değiştirmedi');
});
test('B5 bağlama/yenileme: yalnız sunumun GERÇEK sahibi bağlar; bir sunuma tek defter, bir deftere tek sunum; yenileme AYNI satırı uzatır ve sayacı değiştirmez; deftersiz sunum null; kalıcı satır temizlenmez; sunum silinince defter gider', async () => {
  if (!(await kur())) return atla('B5'); const q1 = P().kim(U1), q2 = P().kim(U2), t = Date.now() + 3600000, id = id16(5), id2 = id16(6);
  await sun(PID1, U1, 's-1'); await sun(PID2, U1, 's-2');
  await cagir(q1, 'sunum_ek_kaydet', { p_id: id, p_exp: t, p_kayit: IMZ }); await cagir(q1, 'sunum_ek_kaydet', { p_id: id2, p_exp: t, p_kayit: IMZ });
  assert.equal((await cagir(q2, 'sunum_ek_bagla', { p_id: id, p_sunum: PID1 })).data, 'sahip_degil', 'başkasının sunumuna bağlanamaz'); assert.equal((await cagir(q1, 'sunum_ek_bagla', { p_id: id16(77), p_sunum: PID1 })).data, 'bilet_yok');
  assert.equal((await cagir(q1, 'sunum_ek_bagla', { p_id: id, p_sunum: PID1 })).data, 'tamam'); assert.equal((await cagir(q1, 'sunum_ek_bagla', { p_id: id, p_sunum: PID1 })).data, 'tamam', 'idempotent');
  assert.equal((await cagir(q1, 'sunum_ek_bagla', { p_id: id, p_sunum: PID2 })).data, 'baska_sunum', 'bir defter iki sunuma bağlanmaz (kopya sunumla hak çoğaltılamaz)'); assert.equal((await cagir(q1, 'sunum_ek_bagla', { p_id: id2, p_sunum: PID1 })).data, 'sunum_dolu', 'bir sunuma ikinci defter bağlanmaz');
  assert.equal((await cagir(q2, 'sunum_ek_yenile', { p_sunum: PID1, p_exp: t })).data, null, 'başkası yenileyemez'); assert.equal((await cagir(q1, 'sunum_ek_yenile', { p_sunum: PID2, p_exp: t })).data, null, 'deftersiz sunum: null (hak uydurulmaz)');
  await cagir(q1, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op16(1) }); await cagir(q1, 'sunum_ek_bitir', { p_id: id, p_op: op16(1), p_sonuc: 'p' }); await cagir(q1, 'sunum_ek_onayla', { p_id: id, p_op: op16(1) });
  const once = await satirD(id); const y1 = (await cagir(q1, 'sunum_ek_yenile', { p_sunum: PID1, p_exp: t + 3 * 3600000 })).data, y2 = (await cagir(q1, 'sunum_ek_yenile', { p_sunum: PID1, p_exp: t + 3 * 3600000 })).data;
  assert.deepEqual([y1.id, y1.harcanan, y2.harcanan, y2.surum], [id, 1, 1, 's-1'], 'yenileme hak üretmez, sürümü bildirir'); const son = await satirD(id); assert.deepEqual([son.harcanan, son.fiziksel, son.kayit_exp], [once.harcanan, once.fiziksel, once.kayit_exp], 'sayaç ve imza bitişi değişmedi'); assert.ok(+son.exp_ms > +once.exp_ms);
  assert.equal((await cagir(q1, 'sunum_ek_yenile', { p_sunum: PID1, p_exp: Date.now() + 7 * 3600000 })).data, null, 'bitiş penceresi 6 saati geçemez'); assert.equal((await cagir(q1, 'sunum_ek_yenile', { p_sunum: PID1, p_exp: Date.now() - 1 })).data, null);
  await P().kok('update public.sunum_ek_bilet set exp_ms = exp_ms - $2 where id = any($1)', [[id, id2], 10 * 3600000 * 1]); await cagir(q1, 'sunum_ek_kaydet', { p_id: id16(78), p_exp: t, p_kayit: IMZ });
  assert.ok(await satirD(id), 'KALICI satır süresi çok geçse de temizlenmez'); assert.equal(await satirD(id2), null, 'bağlanmamış satır eski kuralla temizlenir');
  await P().kok('delete from public.presentations where id = $1', [PID1]); assert.equal(await satirD(id), null, 'sunum silinince defteri de gider (hesap silme / sunum silme)');
});

/* ---------------- C: gerçek sunum-research işleyicisi + PGlite ---------------- */
const mem = (ornek) => ({ ornek, gemini: () => gm(TA_OK) });
const kayitli = async (A, uid, pid, sahip) => { const j = await A.uret(uid); const b = bilgi(j); assert.equal(b.o, 'db', 'depo bileti'); assert.match(b.id, H16); await sun(pid, sahip || uid, 's-1');
  const r = await A.bir(uid, { action: 'ek_bagla', v: 1, bilet: j.engine.ek, sunum: pid }); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); return { j, id: b.id, pid }; };
test('C1 ÖNİZLEME hak harcamaz: ek2 ile öneri teslimi hak TUTAR (hakKalan 2, onay kimliği), vazgeç tutmayı açar; hak yalnız ek_onayla ile 2→1; aynı öneriyi tekrar onaylamak hak düşürmez; eski istemci (ek2 yok) eski davranış', async () => {
  if (!(await kur())) return atla('C1'); const A = sunucu(mem('c1c1c1c1c1c1c1c1')), { j, id } = await kayitli(A, U1, PID3);
  let r = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 300)); assert.deepEqual([r.j.hak, r.j.hakKalan], ['tutuldu', 2], 'öneri geldi ama hak harcanmadı'); assert.match(r.j.onay.op, H16); assert.equal(r.j.onay.id, id);
  assert.equal((await satirD(id)).harcanan, 0); let v = await A.bir(U1, { action: 'ek_vazgec', v: 1, id, op: r.j.onay.op }); assert.equal(v.j.durum, 'tamam'); assert.equal(v.j.hak, 2, 'önizleme-terk: hak aynı');
  r = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(r.j.hak, 'tutuldu'); let o = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.deepEqual([o.j.durum, o.j.hak, o.j.kalan], ['tamam', 1, 1], 'uygulama onayı: tam bir hak düşer');
  o = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.deepEqual([o.j.durum, o.j.hak], ['zaten', 1], 'aynı öneri iki kez uygulanırsa tek hak');
  const eski = await A.bir(U1, TAY(j)); assert.equal(eski.j.durum, 'tamam'); assert.ok(eski.j.hak !== 'tutuldu' && !eski.j.onay, 'ek2 göndermeyen (eski) istemci: teslimde harcanır'); assert.equal((await satirD(id)).harcanan, 2, 'eski istemci eski kuralla hakkı harcadı (geri uyum)');
});
test('C2 başarısız / reddedilen öneri hak harcamaz: sağlayıcı hatası ve içerik reddi → hak iade/yok, tutma yok, hakKalan aynı; yerel işlem sunucuya hiç gitmez (istemci ağ çağrısı 0)', async () => {
  if (!(await kur())) return atla('C2'); const A = sunucu({ ornek: 'c2c2c2c2c2c2c2c2', gemini: () => gm(TA_OK) }), HATA = sunucu({ ornek: 'c3c3c3c3c3c3c3c3', gemini: () => hataY(500) }), RED = sunucu({ ornek: 'c4c4c4c4c4c4c4c4', gemini: () => gm(JSON.stringify({ ok: false })) });
  const { j, id } = await kayitli(A, U1, 'a1a10000-0000-4000-8000-0000000000c2');
  for (const [ad, S] of [['sağlayıcı hatası', HATA], ['içerik reddi', RED]]) { const r = await S.bir(U1, TAY(j, { ek2: 1 })); assert.notEqual(r.j.durum, 'tamam', ad); assert.ok(r.j.hak !== 'tutuldu' && !r.j.onay, ad + ': tutma yok'); assert.equal(r.j.hakKalan, 2, ad + ': hak aynı'); }
  const s = await satirD(id); assert.equal(s.harcanan, 0); assert.ok(s.fiziksel >= 2, 'fiziksel çağrı sayıldı (iade yok)'); assert.equal((await cagir(P().kim(U1), 'sunum_ek_al', { p_id: id })).data.rezerv, 0, 'başarısız işlem tutma bırakmaz');
  assert.match(INK, /if \(YV && !YV\.acik && !\(notMod && \(YV\.yuva\.length \|\| BG\.yapi\.length\)\)\) return Promise\.resolve\(\{ red: YV\.tbYer \? 'tablo_yer' : 'yuva' \}\);/, 'yerel/modelsiz yol: istek gitmeden döner'); assert.match(INK, /if \(hsA\) return Promise\.resolve\(\{ sid: sid, imza: imYoImza\(s\), h: hsA,[^}]*hak: null, kalan: null, yerel: 1 \}\);/, 'yerel hesap önerisi sunucuya gitmez ve onay kimliği taşımaz');
});
test('C3 açık önizleme + eşzamanlılık: iki işlem örneği (iki tarayıcı/işçi) aynı anda 6 öneri ister → en çok 2 tutma, kalanı "onizleme" ile reddedilir; onaylar toplamı 2\'yi AŞAMAZ; hak 0 iken yeni hak oluşmaz', async () => {
  if (!(await kur())) return atla('C3'); const A = sunucu(mem('c5c5c5c5c5c5c5c5')), B = sunucu(mem('c6c6c6c6c6c6c6c6')), { j, id } = await kayitli(A, U1, 'a1a10000-0000-4000-8000-0000000000c3');
  const rs = await Promise.all([A, B, A, B, A, B].map((S) => S.bir(U1, TAY(j, { ek2: 1 })))); const tut = rs.filter((x) => x.j.hak === 'tutuldu');
  assert.ok(tut.length <= 2 && tut.length >= 1, 'tutma sayısı ' + tut.length); rs.filter((x) => x.j.hak !== 'tutuldu').forEach((x) => assert.ok(x.j.durum !== 'tamam', 'tutma dışı yanıt öneri vermez: ' + x.j.durum));
  assert.ok(rs.some((x) => x.j.durum === 'butce' && x.j.neden === 'onizleme') || tut.length === 2 || rs.every((x) => x.j.durum !== 'butce'), 'tutma doluyken neden "onizleme"');
  const on = await Promise.all(tut.flatMap((x) => [A, B].map((S) => S.bir(U1, { action: 'ek_onayla', v: 1, id, op: x.j.onay.op })))); assert.ok(on.filter((x) => x.j.durum === 'tamam').length === tut.length, 'her öneri bir kez onaylandı'); assert.ok((await satirD(id)).harcanan <= EK_HAK, 'hak aşılmadı: ' + (await satirD(id)).harcanan);
  if (tut.length < 2) { const r = await A.bir(U1, TAY(j, { ek2: 1 })); const o2 = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.equal(o2.j.hak, 0); }
  const son = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(son.j.durum, 'butce', 'hak 0: yeni öneri yok'); assert.equal(son.j.hakKalan, 0); assert.ok(!son.j.neden, 'neden "onizleme" değil: gerçekten hak bitti');
  const y = await A.bir(U1, { action: 'ek_yenile', v: 1, sunum: 'a1a10000-0000-4000-8000-0000000000c3' }); assert.equal(y.j.hak, 0, 'bilet yenileme hak üretmez');
});
test('C4 AC-3: bilet süresi dolunca kayıtlı sunum yeniden yetki alır — aynı kimlik, kalan hak aynı; yeniden başlatma (yeni EK_ORNEK) ve süre sonrası düzenleme sürer; hak iki katına çıkmaz; "3 saat" EK_MS kaynak mutasyonuyla 1,5 sn\'ye indirilir (kod yolu aynı)', async () => {
  if (!(await kur())) return atla('C4'); const hizli = degis(SRV_K, 'EK_MS = 3 * 3600_000', 'EK_MS = 1500'), A = sunucu({ ornek: 'c7c7c7c7c7c7c7c7', kaynak: hizli, gemini: () => gm(TA_OK) }), PIDx = 'a1a10000-0000-4000-8000-0000000000c4';
  const { j, id } = await kayitli(A, U1, PIDx); let r = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(r.j.hak, 'tutuldu'); const o = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.equal(o.j.hak, 1);
  await new Promise((ok) => setTimeout(ok, 1700)); const eski = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(eski.j.durum, 'bilet', 'süresi dolan bilet reddedilir (zarf kısa ömürlü)');
  const y = await A.bir(U1, { action: 'ek_yenile', v: 1, sunum: PIDx }); assert.equal(y.j.durum, 'tamam', JSON.stringify(y.j)); assert.equal(y.j.id, id, 'aynı defter'); assert.deepEqual([y.j.hak, y.j.kalan], [1, 1], 'kalan hak aynı: yenileme hak üretmedi'); assert.equal(bilgi({ engine: { ek: y.j.bilet } }).id, id);
  const B = sunucu({ ornek: 'c8c8c8c8c8c8c8c8', gemini: () => gm(TA_OK) }), yeni = await B.bir(U1, TAY(Object.assign({}, j, { engine: Object.assign({}, j.engine, { ek: y.j.bilet }) }), { ek2: 1 })); assert.equal(yeni.j.durum, 'tamam', 'başka işlem örneği (yeniden başlatma) yenilenmiş biletle öneri verir: ' + JSON.stringify(yeni.j).slice(0, 200)); assert.equal(yeni.j.hakKalan, 1);
  const o2 = await B.bir(U1, { action: 'ek_onayla', v: 1, id, op: yeni.j.onay.op }); assert.equal(o2.j.hak, 0); for (let i = 0; i < 3; i++) { const yy = await B.bir(U1, { action: 'ek_yenile', v: 1, sunum: PIDx }); assert.equal(yy.j.hak, 0, 'tekrar tekrar yenileme hak üretmez'); }
  const bit = await B.bir(U1, TAY(Object.assign({}, j, { engine: Object.assign({}, j.engine, { ek: (await B.bir(U1, { action: 'ek_yenile', v: 1, sunum: PIDx })).j.bilet }) }), { ek2: 1 })); assert.equal(bit.j.durum, 'butce', 'hak 0 iken yenilenmiş biletle de öneri yok');
});
test('C5 yetki sınırı: başka kullanıcının sunum/defter/bilet/işlem kimliği yetki vermez; deftersiz (eski) sunuma hak uydurulmaz; kopya sunumla ikinci defter bağlanmaz; depo kapalı bellek bileti bağlanmaz; misafir ve oturumsuz 403/401', async () => {
  if (!(await kur())) return atla('C5'); const A = sunucu(mem('c9c9c9c9c9c9c9c9')), B = sunucu(mem('cacacacacacacaca')), PIDy = 'a1a10000-0000-4000-8000-0000000000c5', PIDeski = 'a1a10000-0000-4000-8000-0000000000e5', PIDkopya = 'a1a10000-0000-4000-8000-0000000000c6';
  const { j, id } = await kayitli(A, U1, PIDy); const r = await A.bir(U1, TAY(j, { ek2: 1 })); const op = r.j.onay.op; await sun(PIDeski, U1, 'eski'); await sun(PIDkopya, U1, 'kopya');
  assert.equal((await B.bir(U2, { action: 'ek_yenile', v: 1, sunum: PIDy })).j.durum, 'kayit_yok', 'başka kullanıcı yenileyemez'); assert.equal((await B.bir(U2, { action: 'ek_bagla', v: 1, bilet: j.engine.ek, sunum: PIDU2 })).j.durum, 'bilet', 'başkasının bileti (uid uyuşmaz)');
  for (const g of [{ id, op }, { bilet: j.engine.ek, op }]) { const o = await B.bir(U2, Object.assign({ action: 'ek_onayla', v: 1 }, g)); assert.ok(['bilinmiyor', 'bilet', 'gecersiz'].includes(o.j.durum), 'U2 başkasının işlemini onaylayamaz: ' + o.j.durum); const w = await B.bir(U2, Object.assign({ action: 'ek_vazgec', v: 1 }, g)); assert.notEqual(w.j.durum, 'tamam'); }
  assert.equal((await satirD(id)).ops[op], 'p', 'U2 saldırısı tutmayı bozmadı'); assert.equal((await B.bir(U1, { action: 'ek_yenile', v: 1, sunum: PIDeski })).j.durum, 'kayit_yok', 'deftersiz eski sunum: hak uydurulmaz');
  assert.equal((await B.bir(U1, { action: 'ek_bagla', v: 1, bilet: j.engine.ek, sunum: PIDkopya })).j.durum, 'baska_sunum', 'kopya sunum aynı defteri alamaz (hak çoğaltma yok)'); assert.equal((await B.bir(U1, { action: 'ek_yenile', v: 1, sunum: PIDkopya })).j.durum, 'kayit_yok');
  assert.equal((await B.bir(U1, { action: 'ek_onayla', v: 1, id, op: 'f'.repeat(16) })).j.durum, 'bilinmiyor', 'tahmin edilen işlem kimliği'); assert.equal((await B.bir(U1, { action: 'ek_onayla', v: 1, id, op: 'x' })).j.durum, 'gecersiz');
  assert.equal((await B.bir(MISAFIR, { action: 'ek_yenile', v: 1, sunum: PIDy })).status, 403); assert.equal((await B.bir(MISAFIR, { action: 'ek_onayla', v: 1, id, op })).status, 403); { const an = await B.bir('', { action: 'ek_yenile', v: 1, sunum: PIDy }), an2 = await B.bir('', { action: 'ek_onayla', v: 1, id, op }); assert.ok(an.j.durum !== 'tamam' && an2.j.durum !== 'tamam', 'oturumsuz istek yetki almaz'); assert.equal((await satirD(id)).ops[op], 'p'); }
  const m = sunucu({ ornek: 'cbcbcbcbcbcbcbcb', env: {}, gemini: () => gm(TA_OK) }); void m;
  const KAPALI = sunucu({ ornek: 'cdcdcdcdcdcdcdcd', kaynak: degis(SRV_K, 'const ekDepoSec = (sb: any) => (String(Deno.env.get("SUNUM_EK_DEPO") || "").trim().toLowerCase() === "kapali" ? null : sb || null);', 'const ekDepoSec = (sb: any) => null;'), gemini: () => gm(TA_OK) });
  const jm = await KAPALI.uret(U1); assert.equal(bilgi(jm).o !== 'db', true, 'depo kapalı: örneğe bağlı bellek bileti'); assert.equal((await KAPALI.bir(U1, { action: 'ek_bagla', v: 1, bilet: jm.engine.ek, sunum: PIDy })).j.durum, 'depo_yok', 'bellek bileti kalıcı deftere bağlanamaz');
});
test('C6 geri uyum: ESKİ göç (20261220 yok) ile yeni sunucu — ek2 gelse de teslimde harcanır (eski kural), yeni eylemler "depo_yok" döner ve hiçbir şeyi bozmaz', async () => {
  const { pgKur } = require('./_pglite-taban.js'); const E = await pgKur(['20261215_sunum_ek_bilet.sql', '20261219_sunum_ek_fiziksel.sql']); if (!E) return atla('C6');
  const eskiRpc = (say) => (uid, ad, arg) => { say.rpc[ad] = (say.rpc[ad] || 0) + 1; if (!/^sunum_ek_/.test(ad)) return Promise.resolve({ data: null, error: null }); return E.kim(uid, { misafir: uid === MISAFIR })('select public.' + ad + '(' + Object.keys(arg).map((x, i) => x + ' => $' + (i + 1) + '::' + ({ p_sunum: 'uuid', p_sonuc: 'text', p_id: 'text', p_exp: 'bigint', p_kayit: 'jsonb', p_max: 'int', p_ms: 'int', p_op: 'text', p_iade: 'boolean' })[x]).join(', ') + ') as r', Object.keys(arg).map((x) => (x === 'p_kayit' ? JSON.stringify(arg[x]) : arg[x]))).then((r) => (r.hata ? { data: null, error: { code: r.hata.includes('does not exist') || /42883/.test(r.hata) ? 'PGRST202' : r.hata, message: 'yok' } } : { data: r.rows[0].r, error: null })); };
  await E.kok('insert into auth.users(id) values ($1)', [U1]); const A = sunucu({ ornek: 'cecececececececece'.slice(0, 16), depo: eskiRpc, gemini: () => gm(TA_OK) }), j = await A.uret(U1);
  const r = await A.bir(U1, TAY(j, { ek2: 1 })); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 200)); assert.ok(r.j.hak !== 'tutuldu' && !r.j.onay, 'göç yoksa tutma yok: eski kural (teslimde harcanır)'); assert.equal(r.j.hakKalan, 1);
  const y = await A.bir(U1, { action: 'ek_yenile', v: 1, sunum: PID1 }); assert.ok(['depo_yok', 'kayit_yok'].includes(y.j.durum), y.j.durum); const bg = await A.bir(U1, { action: 'ek_bagla', v: 1, bilet: j.engine.ek, sunum: PID1 }); assert.ok(['depo_yok', 'hata'].includes(bg.j.durum), bg.j.durum);
});

test('C7 toplu_onar (otomatik / Acadia ile düzelt) aynı sözleşme: ek2 ile kabul edilen öneri hakkı TUTAR (hak:tutuldu + onay), vazgeç açar, onay bir hak; öneri yok/ret → hak yok; eski istemci eski kural; fiziksel tavan önizleme döngüsünde de bağlar', async () => {
  if (!(await kur())) return atla('C7'); const is = K.TO_IS(), TOok = K.TO_OK, A = sunucu({ ornek: 'd7d7d7d7d7d7d7d7', gemini: () => gm(TOok(is)) }), { j, id } = await kayitli(A, U1, 'a1a10000-0000-4000-8000-0000000000c7');
  let r = await A.bir(U1, TOP(j, { ek2: 1 })); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j).slice(0, 300)); assert.deepEqual([r.j.hak, r.j.hakKalan], ['tutuldu', 2]); assert.match(r.j.onay.op, H16); assert.equal((await satirD(id)).harcanan, 0, 'öneri geldi, hak harcanmadı');
  let v = await A.bir(U1, { action: 'ek_vazgec', v: 1, id, op: r.j.onay.op }); assert.deepEqual([v.j.durum, v.j.hak], ['tamam', 2]);
  r = await A.bir(U1, TOP(j, { ek2: 1 })); let o = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.deepEqual([o.j.durum, o.j.hak], ['tamam', 1]); o = await A.bir(U1, { action: 'ek_onayla', v: 1, id, op: r.j.onay.op }); assert.deepEqual([o.j.durum, o.j.hak], ['zaten', 1]);
  const N = sunucu({ ornek: 'd8d8d8d8d8d8d8d8', gemini: () => gm('{"repairs":[]}') }); const nn = await N.bir(U1, TOP(j, { ek2: 1 })); assert.ok(nn.j.hak !== 'tutuldu' && !nn.j.onay, 'kabul edilen öneri yoksa tutma yok: ' + JSON.stringify(nn.j).slice(0, 160)); assert.equal((await satirD(id)).harcanan, 1);
  const eski = await A.bir(U1, TOP(j)); assert.equal(eski.j.durum, 'tamam'); assert.equal((await satirD(id)).harcanan, 2, 'eski istemci toplu onarımda da teslimde harcar (geri uyum)');
});
test('C8 kötüye kullanım sınırı: kullanıcı sınırı (6 sağlayıcıya giden işlem / 10 dk) önizleme-vazgeç döngüsünde de geçerlidir; hak harcanmasa da döngü sınırsız model çağrısına dönüşmez', async () => {
  if (!(await kur())) return atla('C8'); const A = sunucu(mem('d9d9d9d9d9d9d9d9')), { j, id } = await kayitli(A, U3 === U1 ? U2 : U3, 'a1a10000-0000-4000-8000-0000000000c8'); const uid = U3; let sinirda = 0, bitti = 0, calisan = 0;
  for (let i = 0; i < 14; i++) { const r = await A.bir(uid, TAY(j, { ek2: 1 })); if (r.j.durum === 'tamam') { calisan++; await A.bir(uid, { action: 'ek_vazgec', v: 1, id, op: r.j.onay.op }); } else if (r.j.durum === 'sinir') sinirda++; else bitti++; }
  const s = await satirD(id); assert.equal(s.harcanan, 0, 'vazgeç döngüsü hak harcamadı'); assert.ok(s.fiziksel <= 8, 'fiziksel tavan ' + s.fiziksel); assert.ok(calisan <= 8, 'çalışan önizleme ' + calisan); assert.ok(bitti + sinirda >= 14 - calisan, 'kalanı sınır/bütçe ile durdu (sinir ' + sinirda + ', butce ' + bitti + ')');
  assert.equal(A.S.say.g, calisan, 'sağlayıcı çağrısı = çalışan önizleme sayısı: sınırsız model çağrısı yok');
});

summary();
