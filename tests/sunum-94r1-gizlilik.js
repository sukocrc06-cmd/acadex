/* ==========================================================================
   ACADEX — #94-R1 §3: inceleme bağlantısı notlar gizliyken not cümlesi sızdırmaz (tests/sunum-94r1-gizlilik.js)  (08.12.2026)

   Göç supabase/migrations/20261210_review_open_not_gizliligi.sql (yalnız review_open'ın `if not l.notlar` dalı), geri dönüş
   supabase/rollback/20261210_review_open_not_gizliligi_geri.sql (göç zincirinin DIŞINDA; sızıntıyı geri getirir). PGLite (WASM Postgres),
   canlı veritabanı DEĞİL: canlıya uygulama ayrı ve açık kullanıcı onayı ister. PGlite yoksa B bölümü ATLANDI (geçti sayılmaz).

   A1  göç yalnız review_open'ı değiştirir: tek `create or replace function`, yetkiler 20261128b ile birebir, tablo/RLS/politika/başka işlev yok;
       20261128b'deki tanımla fark yalnız not dalındaki tek satır; geri dönüş dosyası 20261128b tanımının birebir kopyası
   B1  ÖNCE (20261128 + 20261128b, canlıdaki tanım): notlar gizli bağlantıda guvW yer:'not' cümlesi sızar (sızıntının kanıtı)
   B2  SONRA (+20261210): görüntünün HİÇBİR yerinde not cümlesi yok (gerçekçi asetat: plan, vaat, gündem, iddia, kaynak, tablo, grafik);
       guvW yer:'tablo' girdisi kalır; notes alanı yok; öteki alanlar ÖNCE ile birebir
   B3  notlar açık bağlantı: görüntü önce/sonra birebir
   B4  yetki: anon / misafir 42501, sahte belirteç 22023, sahip 'owner', inceleyici 'reviewer' — önce/sonra aynı
   B5  mutasyon: süzgeç `is distinct from 'not'` etkisizleşirse sızıntı geri gelir
   B6  geri dönüş dosyası uygulanınca sızıntı geri gelir (dosya başlığındaki uyarının kanıtı)
   Kayıt/paylaşım/sürüm/rol yolları: tests/sunum-surum-isbirligi.js B ve 59 bölümleri bu göçle birlikte koşar (MIG listesinde).
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { pgKur } = require('./_pglite-taban.js');

const ROOT = path.join(__dirname, '..');
const oku = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const GOC = oku('supabase/migrations/20261210_review_open_not_gizliligi.sql'), GERI = oku('supabase/rollback/20261210_review_open_not_gizliligi_geri.sql'), B = oku('supabase/migrations/20261128b_sunum_inceleme.sql');
const fnGovde = (s) => { const i = s.indexOf('create or replace function public.review_open'); assert.ok(i >= 0); const j = s.indexOf('$$;', i); return s.slice(i, j + 3); };
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const SUZGEC = "where g.value->>'yer' is distinct from 'not'";

test('A1 göç yalnız review_open\'ı değiştirir; fark tek satır (not dalı); yetkiler aynı; geri dönüş = 20261128b tanımı birebir', () => {
  const k = kod(GOC); assert.equal((k.match(/create\s+or\s+replace\s+function/gi) || []).length, 1); assert.equal(/create\s+(table|policy|index|trigger|role)|alter\s+|drop\s+|insert\s+into|delete\s+from|update\s+public|security\s+invoker/i.test(k.replace(/insert into public\.presentation_members[\s\S]*?excluded\.link_id end;/, '')), false, 'başka nesne değişmez');
  const yetki = (s) => (kod(s).match(/^(?:revoke|grant)[^;]*review_open[^;]*;/gim) || []).map((x) => x.replace(/\s+/g, ' ')); assert.deepEqual(yetki(GOC), yetki(B)); assert.deepEqual(yetki(GERI), yetki(B));
  assert.equal(fnGovde(GERI), fnGovde(B), 'geri dönüş eski tanımın birebir kopyası');
  const a = fnGovde(B).split('\n').filter((l) => !/^\s*--/.test(l)), y = fnGovde(GOC).split('\n').filter((l) => !/^\s*--/.test(l)); const fark = y.filter((l) => a.indexOf(l) < 0), dus = a.filter((l) => y.indexOf(l) < 0);
  assert.equal(dus.length, 1, 'yalnız not dalı satırı: ' + dus.join('|')); assert.match(dus[0], /s\.value - 'notes'/); assert.equal(fark.join('\n'), [      /* incelenen fark birebir: yalnız guvW dizisi süzülür, gerisi eski ifade */
    "      v_snap := jsonb_set(v_snap, '{deste,slides}', coalesce((select jsonb_agg(",
    "        case when jsonb_typeof(s.value->'guvW') = 'array'",
    "          then (s.value - 'notes') || jsonb_build_object('guvW', coalesce((select jsonb_agg(g.value order by g.ordinality)",
    "                 from jsonb_array_elements(s.value->'guvW') with ordinality g where g.value->>'yer' is distinct from 'not'), '[]'::jsonb))",
    "          else s.value - 'notes' end order by s.ordinality) from jsonb_array_elements(v_snap->'deste'->'slides') with ordinality s), '[]'::jsonb));"].join('\n'));
  assert.ok(GOC.includes(SUZGEC)); assert.match(GERI, /UYARI: bunu çalıştırmak #94 gizlilik açığını YENİDEN AÇAR/, 'geri dönüş dosyası uyarı taşır'); assert.equal(fs.existsSync(path.join(ROOT, 'supabase/migrations/20261210_review_open_not_gizliligi_geri.sql')), false, 'geri dönüş göç zincirinde değil');
});

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222', U4 = '44444444-4444-4444-8444-444444444444', UM = '55555555-5555-4555-8555-555555555555';
const NOT1 = 'GIZLI NOT: CPR hızı dakikada 140 bası olmalı ve göğüs 7 cm bastırılır.', NOT3 = 'Üçüncü notta sunucu kişisel bir hasta öyküsü anlatır.';
const SNAP = { v: 1, deste: { title: 'Sağlık', lang: 'tr', kaynaklar: [{ sid: 'k1', n: 1, title: 'AHA', url: 'https://cpr.heart.org/x', parca: [{ pid: 'p1', metin: 'Rate 100-120/min.' }] }], kitle: { amac: 'egitim', not: 'gizli kitle notu' },
  slides: [
    { id: 's1', lay: 'list', notes: NOT1, guvW: [{ yer: 'not', metin: NOT1, why: 'yetkili kaynak yok' }, { yer: 'tablo', metin: 'Tablo: 100–120/dk', why: 'kontrol' }], plan: { id: 'p1', amac: 'CPR hızı', tur: 'list' }, vaat: { istenen: 3 }, src: ['k1'],
      els: [{ id: 'e1', type: 'h', text: 'CPR' }, { id: 'e2', type: 'ul', text: 'Hız 100–120/dk [1]\nDerinlik 5–6 cm [1]', iddia: [{ cid: 'c1', text: 'Hız 100–120/dk', durum: 'unverified', kanit: [] }] }] },
    { id: 's2', lay: 'list', notes: 'İkinci asetatın notu.', gundem: ['CPR', 'Sonuç'], els: [{ id: 'e3', type: 'h', text: 'Gündem' }] },
    { id: 's3', lay: 'list', notes: NOT3, guvW: [{ yer: 'not', metin: NOT3, why: 'y' }], els: [{ id: 'e4', type: 'chart', chart: { kind: 'bar', labels: ['A', 'B'], data: [1, 2] } }] },
    { id: 's4', lay: 'list', notes: 'Dördüncü not.', guvW: 'bozuk', els: [] }] } };

const kur = async (ek, degistir) => {
  const P = await pgKur(['20261128_sunum_marka_kiti.sql', '20261128b_sunum_inceleme.sql']); if (!P) return null;
  for (const f of ek) await P.db.exec(degistir ? degistir(oku(f)) : oku(f));
  await P.kok(`insert into auth.users values ('${U1}'),('${U2}'),('${U4}'),('${UM}')`);
  const a = P.kim(U1), rev = P.kim(U2), yab = P.kim(U4), mis = P.kim(UM, { misafir: true }), an = P.kim(null, { anon: true });
  const p1 = (await a(`insert into public.presentations (user_id, title) values ('${U1}', 'S') returning id`)).rows[0].id;
  const v1 = (await a(`insert into public.presentation_versions (presentation_id, version_no, snapshot, name) values ('${p1}', 1, $1, 'v') returning id`, [JSON.stringify(SNAP)])).rows[0].id;
  const tok = async (notlar) => (await a(`select public.review_link_create('${p1}', 'reviewer', '${v1}', 7, ${notlar}) r`)).rows[0].r.token;
  const gizli = await tok(false), acik = await tok(true);
  const ro = async (q, t) => { const r = await q('select public.review_open($1) o', [t]); return r.hata ? { hata: r.hata } : r.rows[0].o; };
  return { g: await ro(rev, gizli), ac: await ro(rev, acik), yetki: { anon: (await an('select public.review_open($1)', [gizli])).hata, misafir: (await mis('select public.review_open($1)', [gizli])).hata, sahte: (await yab('select public.review_open($1)', ['b'.repeat(48)])).hata, sahip: (await ro(a, gizli)).role, inceleyici: (await ro(rev, gizli)).role } };
};
const notVar = (o) => { const j = JSON.stringify(o); return [NOT1, NOT3, 'GIZLI NOT', 'hasta öyküsü', 'İkinci asetatın notu', 'Dördüncü not'].filter((t) => j.includes(t)); };
const notsuz = (snap) => JSON.parse(JSON.stringify(snap, (k, v) => (k === 'guvW' ? undefined : v)));
let CACHE = null;
const durum = async () => CACHE || (CACHE = { once: await kur([]), sonra: await kur(['supabase/migrations/20261210_review_open_not_gizliligi.sql']) });
const atla = (ad) => { console.log('  ATLANDI  ' + ad + ' (PGlite yok: PGLITE_DIR verin). GEÇTİ sayılmadı.'); };

test('B1 ÖNCE (canlıdaki tanım): notlar gizli bağlantıda guvW yer:not cümlesi sızar; notes alanı yok', async () => {
  const D = await durum(); if (!D.once) return atla('B1'); const S = D.once.g.version.snapshot.deste.slides;
  assert.deepEqual(S.map((s) => 'notes' in s), [false, false, false, false]); assert.deepEqual(notVar(D.once.g), [NOT1, NOT3, 'GIZLI NOT', 'hasta öyküsü'], 'sızıntı var (kanıt)');
});
test('B2 SONRA: görüntünün hiçbir yerinde not cümlesi yok; tablo girdisi kalır; guvW dizi değilse dokunulmaz; öteki alanlar ÖNCE ile birebir', async () => {
  const D = await durum(); if (!D.sonra) return atla('B2'); const g = D.sonra.g, S = g.version.snapshot.deste.slides;
  assert.deepEqual(notVar(g), [], 'not metni sızmaz'); assert.deepEqual(S.map((s) => 'notes' in s), [false, false, false, false]);
  assert.deepEqual(S[0].guvW, [{ yer: 'tablo', metin: 'Tablo: 100–120/dk', why: 'kontrol' }]); assert.deepEqual(S[2].guvW, []); assert.equal(S[3].guvW, 'bozuk'); assert.equal('guvW' in S[1], false);
  assert.deepEqual(notsuz(g.version.snapshot), notsuz(D.once.g.version.snapshot), 'guvW dışında görüntü aynı'); assert.equal('kitle' in g.version.snapshot.deste, false, 'kitle profili yine çıkar');
  assert.deepEqual(Object.keys(g).sort(), Object.keys(D.once.g).sort());
});
test('B3 notlar açık bağlantı: görüntü önce/sonra birebir (notlar ve guvW not girdisi görünür)', async () => {
  const D = await durum(); if (!D.sonra) return atla('B3'); assert.deepEqual(D.sonra.ac.version.snapshot, D.once.ac.version.snapshot); assert.equal(D.sonra.ac.version.snapshot.deste.slides[0].notes, NOT1);
});
test('B4 yetki önce/sonra aynı: anon ve misafir 42501, sahte belirteç 22023, sahip owner, inceleyici reviewer', async () => {
  const D = await durum(); if (!D.sonra) return atla('B4'); const Y = { anon: '42501', misafir: '42501', sahte: '22023', sahip: 'owner', inceleyici: 'reviewer' };
  assert.deepEqual(D.once.yetki, Y); assert.deepEqual(D.sonra.yetki, Y);
});
test('B5 mutasyon: süzgeç etkisizse (yer koşulu hiç tutmaz) sızıntı geri gelir', async () => {
  const M = await kur(['supabase/migrations/20261210_review_open_not_gizliligi.sql'], (s) => { assert.equal(s.split(SUZGEC).length, 2); return s.split(SUZGEC).join("where g.value->>'yer' is distinct from 'hic'"); }); if (!M) return atla('B5');
  assert.deepEqual(notVar(M.g), [NOT1, NOT3, 'GIZLI NOT', 'hasta öyküsü']);
});
test('B6 geri dönüş dosyası uygulanınca sızıntı geri gelir', async () => {
  const R = await kur(['supabase/migrations/20261210_review_open_not_gizliligi.sql', 'supabase/rollback/20261210_review_open_not_gizliligi_geri.sql']); if (!R) return atla('B6');
  assert.deepEqual(notVar(R.g), [NOT1, NOT3, 'GIZLI NOT', 'hasta öyküsü']); const D = await durum(); assert.deepEqual(R.g.version.snapshot, D.once.g.version.snapshot);
});
summary();
