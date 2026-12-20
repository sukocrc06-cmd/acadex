/* ==========================================================================
   ACADEX — AC-2/AC-3 HEDEFLİ KAPANIŞ (tests/acadia-ac2-ac3-kapanis.js)  ·  20.12.2026
   Bağımsız inceleme: (A) sunum_ek_bitir süresi dolmuş 'r'yi 'p' yapıp tutmayı yeniden başlatabiliyordu; (B) istemci gecersiz/bilinmiyor onayı sessizce siliyordu;
   60 dk'lık terk edilmiş önizleme tutması. Bu dosya SQL tarafını (PGlite) ve sunucu aynasını sınar; istemci uzlaşması tests/acadia-ac2-ac3-chrome.js (S15).
     K1 SQL SÖZLEŞMESİ: bitir dönüş tipi boolean KALDI (imza değişmez); tüm sunum_ek_* imzaları temiz kurulum = yükseltme (pg_proc), anon/public yetkisi yok
     K2 YÜKSELTME: 20261215 → 19 → ESKİ 20 (commit fd38520b) + açık işlemler (r/p/c) → YENİ 20: veri korunur, imzalar temiz kurulumla aynı
     K3 KARŞI ÖRNEK (A): ESKİ göçte süresi dolmuş 'r' bitir('p') ile canlanır ve etkin tutma 3'e çıkar (hata kanıtı); YENİ göçte canlanamaz (false, 'v'), etkin tutma ≤ 2
     K4 geç onay: tutması dolmuş 'p' kapasite varsa onaylanır, yoksa gecersiz; harcanan hiçbir yolda 2'yi aşmaz; ikinci onay tek hak
     K5 salma: kapasite yalnız ≥10 dk boşta 'p' ile doluysa en eskisi salınır (hak iadesi değil); genç 'p' salınmaz; 'r' salınmaz
     K6 sunucu aynası: süresi dolmuş 'r' ile gelen sağlayıcı yanıtı TESLİM EDİLMEZ (durum sure), hak harcanmaz; bellek yolu aynı
     K7 ESKİ sunucu kodu (fd38520b) + YENİ SQL birlikte çalışır (üretim → tutma → onay)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const K = require('./_ek-kos.js');
const { MIGS, U1, U2, MISAFIR, SRV_K, EK_HAK, gm, TA_OK, TA, bilgi, sunucu, derle, degis, pg, atla, cagir, getP } = K;
const { pgKur } = require('./_pglite-taban.js');
const ESKI_SQL = fs.readFileSync(path.join(__dirname, 'fixtures/sunum-ek-defter-fd38520b.sql'), 'utf8').replace(/\r\n/g, '\n');
const YENI_SQL = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261220_sunum_ek_defter.sql'), 'utf8').replace(/\r\n/g, '\n');
const TEMEL = MIGS.slice(0, 2), ID = (n) => 'abcd' + String(n).padStart(12, '0'), OP = (n) => 'ee' + String(n).padStart(14, '0');
const KAYIT = { j: '{}', s: 'a'.repeat(64) };
const yeniDb = async (sqls) => { const E = await pgKur(TEMEL); if (!E) return null; await E.kok('insert into auth.users(id) values ($1), ($2), ($3)', [U1, U2, MISAFIR]); for (const q of sqls) await E.db.exec(q); return E; };
const imza = async (E) => (await E.kok(`select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') -> ' || pg_get_function_result(p.oid) || ' ' || p.prosecdef::text || ' anon=' || has_function_privilege('anon', p.oid, 'execute') || ' public=' || has_function_privilege('public', p.oid, 'execute') as s from pg_proc p where p.proname like 'sunum_ek_%' order by 1`)).map((x) => x.s);
const T = (dk) => Date.now() - dk * 60000;
const satirKur = async (E, id, uid, harcanan, ops) => { await E.kok('insert into public.sunum_ek_bilet (id, user_id, exp_ms, kayit, kayit_exp, harcanan) values ($1, $2, $3, $4::jsonb, $3, $5)', [id, uid, Date.now() + 3 * 3600000, JSON.stringify(KAYIT), harcanan]);
  const ops_ = {}, tut = {}; for (const [op, st, dk] of ops) { ops_[op] = st; tut[op] = T(dk); } await E.kok('update public.sunum_ek_bilet set ops = $2::jsonb, tut = $3::jsonb where id = $1', [id, JSON.stringify(ops_), JSON.stringify(tut)]); };
const durum = async (E, id) => (await E.kok('select harcanan, fiziksel, ops, tut, public.sunum_ek_rezerv(ops, tut, (extract(epoch from now()) * 1000)::bigint) as rez from public.sunum_ek_bilet where id = $1', [id]))[0];

test('K1 SQL sözleşmesi: bitir boolean kaldı; imzalar temiz kurulumda ve yükseltmede AYNI; anon/public yetkisi yok', async () => {
  const T1 = await yeniDb([ESKI_SQL.replace(/\r/g, '')]); if (!T1) return atla('K1');
  const temiz = await yeniDb([YENI_SQL]), yuk = await yeniDb([ESKI_SQL, YENI_SQL]);
  const a = await imza(temiz), b = await imza(yuk), eski = await imza(T1);
  assert.deepEqual(a, b, 'temiz kurulum = yükseltme (imza, dönüş tipi, security definer, yetki)');
  assert.deepEqual(a.map((x) => x.replace(/ anon=.*/, '')), eski.map((x) => x.replace(/ anon=.*/, '')), 'ESKİ 20 ile aynı imzalar (dönüş tipleri değişmedi)');
  assert.ok(a.some((x) => /^sunum_ek_bitir\(p_id text, p_op text, p_sonuc text\) -> boolean true anon=false public=false$/.test(x)), 'bitir: boolean, security definer, anon/public yok: ' + a.filter((x) => /bitir/.test(x)));
  assert.ok(a.every((x) => /anon=false public=false$/.test(x)), 'hiçbir sunum_ek_* anon/public çalıştıramaz');
  assert.ok(!/drop function/i.test(YENI_SQL.replace(/^--.*$/gm, '')), 'yürütülen satırlarda drop function yok (dönüş tipi değişmedi)'); });

test('K2 yükseltme: eski göç + açık işlemler (r/p/c) üstüne yeni göç → veri korunur', async () => {
  const E = await yeniDb([ESKI_SQL]); if (!E) return atla('K2');
  await satirKur(E, ID(1), U1, 1, [[OP(1), 'c', 30], [OP(2), 'p', 20], [OP(3), 'r', 1], [OP(4), 'v', 5]]);
  const once = await durum(E, ID(1)); await E.db.exec(YENI_SQL); const sonra = await durum(E, ID(1));
  assert.deepEqual([sonra.harcanan, sonra.fiziksel, sonra.ops, sonra.tut], [once.harcanan, once.fiziksel, once.ops, once.tut], 'yükseltme veriyi değiştirmez');
  await E.db.exec(YENI_SQL); const iki = await durum(E, ID(1)); assert.deepEqual(iki.ops, once.ops, 'yeniden çalıştırmak güvenli (idempotent)'); });

test('K3 KARŞI ÖRNEK: ESKİ göçte süresi dolmuş r bitir(p) ile canlanır ve etkin tutma 3 olur; YENİ göçte canlanamaz', async () => {
  const dene = async (sqls) => { const E = await yeniDb(sqls); const q = E.kim(U1);
    await satirKur(E, ID(1), U1, 0, [[OP(1), 'r', 61], [OP(2), 'r', 1], [OP(3), 'p', 10]]);      /* r1 61 dk önce başladı (ölü), r2 ve p3 etkin: harcanan 0 + 2 = sınır */
    const r = await cagir(q, 'sunum_ek_bitir', { p_id: ID(1), p_op: OP(1), p_sonuc: 'p' }); const d = await durum(E, ID(1));
    const etkin = Object.entries(d.ops).filter(([k, v]) => (v === 'r' || v === 'p') && d.tut[k] > Date.now() - (v === 'r' ? 300000 : 3600000)).length; return { r: r.data, etkin, ops: d.ops, harcanan: d.harcanan }; };
  if (!(await pg())) return atla('K3');
  const eski = await dene([ESKI_SQL]); assert.equal(eski.r, true, 'ESKİ: bitir canlandırdı'); assert.equal(eski.ops[OP(1)], 'p'); assert.equal(eski.etkin, 3, 'ESKİ: harcanan 0 + etkin tutma 3 > 2 (sınır aşıldı: hata doğrulandı)');
  const yeni = await dene([ESKI_SQL, YENI_SQL]); assert.notEqual(yeni.r, true, 'YENİ: canlandırma reddedildi'); assert.equal(yeni.ops[OP(1)], 'v', 'süresi dolmuş r hak harcamadan v olur'); assert.ok(yeni.etkin <= 2, 'etkin tutma ≤ 2: ' + yeni.etkin); assert.equal(yeni.harcanan, 0);
  const temiz = await dene([YENI_SQL]); assert.deepEqual([temiz.r, temiz.ops[OP(1)], temiz.etkin], [yeni.r, yeni.ops[OP(1)], yeni.etkin], 'temiz kurulum aynı');
  /* canlı r (≤5 dk) normal 'p' olur; v isteği hep true */
  const E = await yeniDb([YENI_SQL]), q = E.kim(U1); await satirKur(E, ID(2), U1, 0, [[OP(5), 'r', 2], [OP(6), 'r', 2]]);
  assert.equal((await cagir(q, 'sunum_ek_bitir', { p_id: ID(2), p_op: OP(5), p_sonuc: 'p' })).data, true); assert.equal((await cagir(q, 'sunum_ek_bitir', { p_id: ID(2), p_op: OP(6), p_sonuc: 'v' })).data, true);
  const x = await durum(E, ID(2)); assert.deepEqual([x.ops[OP(5)], x.ops[OP(6)]], ['p', 'v']); });

test('K4 geç onay: dolmuş p kapasite varsa tamam, yoksa gecersiz; harcanan ≤ 2; ikinci onay tek hak', async () => {
  const E = await yeniDb([YENI_SQL]); if (!E) return atla('K4'); const q = E.kim(U1), on = (id, op) => cagir(q, 'sunum_ek_onayla', { p_id: id, p_op: op });
  await satirKur(E, ID(1), U1, 0, [[OP(1), 'p', 70]]); const a = await on(ID(1), OP(1)); assert.equal(a.data.durum, 'tamam', 'tutması dolmuş p kapasite varken onaylanır'); assert.equal(a.data.harcanan, 1);
  assert.equal((await on(ID(1), OP(1))).data.durum, 'zaten'); assert.equal((await durum(E, ID(1))).harcanan, 1, 'ikinci onay tek hak');
  await satirKur(E, ID(2), U1, 1, [[OP(2), 'p', 70], [OP(3), 'p', 5]]);      /* harcanan 1 + etkin p3 = 2: kapasite yok */
  const b = await on(ID(2), OP(2)); assert.equal(b.data.durum, 'gecersiz', 'kapasite yokken dolmuş p onaylanmaz'); assert.equal((await durum(E, ID(2))).harcanan, 1);
  assert.equal((await on(ID(2), OP(3))).data.durum, 'tamam'); assert.equal((await durum(E, ID(2))).harcanan, 2); assert.equal((await on(ID(2), OP(2))).data.durum, 'gecersiz', 'harcanan 2: hiçbiri aşamaz');
  assert.ok((await durum(E, ID(2))).harcanan <= 2);
  await satirKur(E, ID(3), U1, 2, [[OP(4), 'p', 70]]); assert.equal((await on(ID(3), OP(4))).data.durum, 'gecersiz'); assert.equal((await durum(E, ID(3))).harcanan, 2);
  await satirKur(E, ID(4), U1, 0, [[OP(5), 'r', 1]]); assert.equal((await on(ID(4), OP(5))).data.durum, 'gecersiz', 'r (sağlayıcı çalışıyor) onaylanamaz');
  const q2 = E.kim(U2); assert.equal((await cagir(q2, 'sunum_ek_onayla', { p_id: ID(1), p_op: OP(1) })).data, null, 'başka kullanıcı: yok'); });

test('K5 salma: yalnız ≥10 dk boşta p salınır (en eskisi), hak iadesi değil; genç p ve r salınmaz; harcanan + etkin tutma ≤ 2 hep', async () => {
  const E = await yeniDb([YENI_SQL]); if (!E) return atla('K5'); const q = E.kim(U1), ay = (id, op) => cagir(q, 'sunum_ek_ayir', { p_id: id, p_max: 2, p_op: op });
  await satirKur(E, ID(1), U1, 0, [[OP(1), 'p', 30], [OP(2), 'p', 15]]);      /* ikisi de ≥10 dk: tam dolu */
  const a = await ay(ID(1), OP(3)); assert.ok(a.data >= 1, 'yeni işlem kabul: en eski terk edilmiş p salındı'); let d = await durum(E, ID(1)); assert.equal(d.ops[OP(1)], 'p', 'salınan p durumunu korur (geç onay mümkün)'); assert.equal(d.tut[OP(1)], 0, 'salındı (tut = 0)'); assert.ok(d.tut[OP(2)] > 0, 'ikincisi tutulu kaldı');
  assert.ok(d.harcanan + d.rez <= 2, 'etkin tutma sınırı: ' + (d.harcanan + d.rez)); assert.equal(d.harcanan, 0, 'salma hak iadesi/harcaması değil');
  await satirKur(E, ID(2), U1, 0, [[OP(4), 'p', 3], [OP(5), 'p', 5]]); assert.equal((await ay(ID(2), OP(6))).data, null, 'genç p salınmaz: yeni işlem reddedilir (kullanıcı önce uygular/vazgeçer)');
  await satirKur(E, ID(3), U1, 0, [[OP(7), 'r', 4], [OP(8), 'r', 4]]); assert.equal((await ay(ID(3), OP(9))).data, null, 'çalışan r salınmaz');
  await satirKur(E, ID(4), U1, 1, [[OP(10), 'p', 30]]); assert.ok((await ay(ID(4), OP(11))).data >= 1, 'harcanan 1 + terk edilmiş p: salınır, yeni işlem kabul'); d = await durum(E, ID(4)); assert.ok(d.harcanan + d.rez <= 2);
  assert.equal((await cagir(q, 'sunum_ek_onayla', { p_id: ID(4), p_op: OP(10) })).data.durum, 'gecersiz', 'kapasite doluyken salınan geç onayı reddedilir; yeni işlem önceliklidir (harcanan 1 + yeni r)');
  await satirKur(E, ID(5), U1, 0, [[OP(12), 'p', 30], [OP(13), 'p', 5]]); await ay(ID(5), OP(14)); const q3 = E.kim(U1); assert.equal((await cagir(q3, 'sunum_ek_vazgec', { p_id: ID(5), p_op: OP(12) })).data.durum, 'tamam', 'salınan p vazgeçilebilir'); });

test('K6 sunucu aynası: süresi dolmuş r ile gelen sağlayıcı yanıtı teslim edilmez (sure), hak harcanmaz (bellek yolu ve depo yolu)', async () => {
  if (!(await pg())) return atla('K6');
  const ek = { ek2: 1 };
  /* bellek yolu: sağlayıcı çağrısı 'r' ömrünü aşar → bitir 'p' olamaz */
  const A = sunucu({ ornek: 'c6c6c6c6c6c6c6c6', env: { SUNUM_EK_DEPO: 'kapali' }, kaynak: degis(SRV_K, 'const EK_R_MS = 300_000,', 'const EK_R_MS = 0,'), gemini: () => gm(TA_OK) });
  const j = await A.uret(U1), r = await A.bir(U1, TA(j, ek)); assert.equal(r.j.durum, 'sure', 'teslim edilmedi: ' + JSON.stringify(r.j).slice(0, 160)); assert.ok(!r.j.slide, 'öneri yok'); assert.equal(r.j.hak, 'iade'); assert.ok(!r.j.onay);
  const iyi = sunucu({ ornek: 'c6c6c6c6c6c6c6c7', env: { SUNUM_EK_DEPO: 'kapali' }, gemini: () => gm(TA_OK) }), ji = await iyi.uret(U1), ri = await iyi.bir(U1, TA(ji, ek)); assert.equal(ri.j.hak, 'tutuldu', 'normal koşul değişmedi'); assert.ok(ri.j.onay);
  /* depo yolu: sağlayıcı yanıtı gelmeden işlem kaydı 10 dk öncesine çekilir (ölü r) → bitir false → teslim yok, hak yok */
  const P = getP(); let b0 = null;
  const B = sunucu({ ornek: 'd6d6d6d6d6d6d6d6', gemini: async () => { await P.kok("update public.sunum_ek_bilet set tut = (select coalesce(jsonb_object_agg(k, (extract(epoch from now()) * 1000)::bigint - 600000), '{}'::jsonb) from jsonb_object_keys(ops) k) where id = $1", [b0]); return gm(TA_OK); } });
  const jb = await B.uret(U1); b0 = bilgi(jb).id; const rb = await B.bir(U1, TA(jb, ek)); assert.equal(rb.j.durum, 'sure', 'depo: teslim yok: ' + JSON.stringify(rb.j).slice(0, 140)); assert.ok(!rb.j.slide);
  const d = await durum(P, b0); assert.equal(d.harcanan, 0, 'hak harcanmadı'); assert.ok(Object.values(d.ops).every((x) => x === 'v'), 'işlem v: ' + JSON.stringify(d.ops));
  const z = await B.bir(U1, TA(jb, ek)); assert.ok(z.j.durum === 'tamam' || z.j.durum === 'sure', 'yeni işlem açılabilir: ' + z.j.durum); });

test('K7 ESKİ sunucu kodu (fd38520b) + YENİ SQL birlikte çalışır: üretim → tutma → onay', async () => {
  if (!(await pg())) return atla('K7');
  const eski = fs.readFileSync(path.join(__dirname, 'fixtures/sunum-research-index-fd38520b.ts'), 'utf8').replace(/\r\n/g, '\n');
  const A = sunucu({ ornek: 'f7f7f7f7f7f7f7f7', kaynak: eski, gemini: () => gm(TA_OK) }), j = await A.uret(U1), r = await A.bir(U1, TA(j, { ek2: 1 }));
  assert.equal(r.j.durum, 'tamam'); assert.equal(r.j.hak, 'tutuldu'); const on = r.j.onay; assert.ok(on && on.op);
  const o = await A.bir(U1, { action: 'ek_onayla', v: 1, id: on.id, op: on.op }); assert.equal(o.j.durum, 'tamam'); });

summary();
