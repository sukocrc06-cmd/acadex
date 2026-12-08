/* ==========================================================================
   ACADEX — SUNUM SÜRÜMLERİ VE İNCELEME (tests/sunum-surum-isbirligi.js)

   NEDEN VAR (28.11.2026, #58 Phase 12.3b/c):
   - Sürüm elle kaydedilir; otomatik sürüm yalnız onaylanmış büyük değişiklikten (marka kiti, geri yükleme) önce alınır,
     her tuşta değil. Karşılaştırma asetat kimliğiyle; geri yükleme önce yedek alır, tek adımda geri alınır, hata olursa
     deste yerinde geri döner; metni değişen öğenin eski kanıt kontrolü taşınmaz. "Yeni sunum olarak aç" eskisini değiştirmez.
   - Roller (sahip / düzenleyici / inceleyici) SUNUCUDA hesaplanır (20261128b: sunum_rol, RLS, RPC). İstemci tarafı denetim
     tek başına paylaşımı tamamlanmış saymaz: B bölümü iki migration'ı gerçek Postgres'te (PGlite) RLS ile koşar.
   - İnceleme bağlantısı sürüme bağlı, süreli, geri alınabilir, salt okunur; belirteç yalnız sha256 özetiyle saklanır;
     geri alma üyeliği siler (erişim gerçekten kesilir). Yorum metne dokunmaz (ayrı tablo, güncelleme politikası yok).
   - Ortak destede çakışma: hesaptaki içerik sürümü bu cihazın bildiğinden farklıysa üzerine yazılmaz, yerel iş "çakışma
     kopyası" olur (ikisi de kalır). Erişimi kesilen ortak deste hesaptan çekilmez.

   Bölümler: A kaynak kuralları · B PGlite RLS (PGLITE_DIR yoksa ATLANDI) · C başsız Chrome birim · E uçtan uca 1440/1024/390 (+EN).
   Başsız Chrome 500 px altına inmez: 390'da innerWidth ≤ 520. Dış ağ yok, canlı model yok, içerik sentetik.
   PGlite taban şeması canlı Supabase şemasının taklididir (tests/_pglite-taban.js); canlı veritabanı değildir.
   Çalıştırma:  PGLITE_DIR=<@electric-sql/pglite bulunan node_modules> node tests/sunum-surum-isbirligi.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const { CHROME, yeniSunucu, duzenek } = require('./_capraz-duzenek.js');
const { pgKur } = require('./_pglite-taban.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const MIGB = read('supabase/migrations/20261128b_sunum_inceleme.sql');
const { test, summary } = makeRunner();
const SVB = (() => { const a = ink.indexOf('  /* ---- 12.3b sürümler'), b = ink.indexOf('  /* ---- pencere ---- */', a); return a > 0 && b > a ? ink.slice(a, b) : ''; })();
const GUVENLIK = { istemciRolu: 0, iptalSonrasiErisim: 0, inceleyiciYazdi: 0, yorumMetniDegistirdi: 0, belirtecAcik: 0, sessizUzerineYazma: 0, kayitsizSurum: 0, modelCagrisi: 0, disAg: 0 };
const MIG = ['20261128_sunum_marka_kiti.sql', '20261128b_sunum_inceleme.sql', '20261210_review_open_not_gizliligi.sql'];      /* #94-R1: göç zinciri; kayıt/paylaşım/sürüm/rol yolları yeni review_open ile de koşar (önce/sonra: sunum-94r1-gizlilik) */

/* ---------- A: kaynak kuralları ---------- */
test('A1 12.3b/c istemci: ağ/model yok, yalnız 5 RPC; rol istemciden gönderilmez; belirteç adres çubuğundan istekten önce silinir; günlükte yalnız kod', () => {
  assert.ok(SVB.length > 8000, '12.3b/c bölümü bulunamadı');
  for (const y of ['fetch(', 'XMLHttpRequest', 'functions.invoke', 'groq', 'tavily', 'gemini']) assert.equal(SVB.toLowerCase().includes(y), false, y);
  const rpc = [...SVB.matchAll(/\.rpc\('([a-z_]+)'/g)].map((m) => m[1]).sort(); assert.deepEqual([...new Set(rpc)], ['comment_resolve', 'review_link_create', 'review_link_revoke', 'review_open', 'sunum_rol']);
  assert.equal(/p_rol\b|role: *IB\.rol/.test(SVB), false, 'istemci rolü sunucuya taşımamalı'); assert.ok(SVB.includes("p_role: rol === 'editor' ? 'editor' : 'reviewer'"), 'bağlantı rolü beyaz liste');
  const boot = SVB.slice(SVB.indexOf('var ibBoot = '), SVB.indexOf('var ibDlg')); assert.ok(boot.indexOf('history.replaceState') > 0 && boot.indexOf('history.replaceState') < boot.indexOf("rpc('review_open'"), 'belirteç istekten önce silinmeli');
  assert.ok(/\^\[0-9a-f\]\{48\}\$/.test(boot), 'belirteç biçimi denetlenir');
  assert.deepEqual([...SVB.matchAll(/console\.(?:log|warn|error)\(([^;]*)\)/g)].map((m) => m[1]), ["'acadex-sunum: sürüm hesaba yazılamadı', e && e.code"]);
  assert.equal(/\(\?<[=!]/.test(SVB), false, 'lookbehind'); assert.equal(/\\u[0-9a-fA-F]{4}/.test(SVB), false, '\\u');
});

test('A2 migration 20261128b: yeni tablolarda RLS; anon yetkisi yok; yorum güncelleme politikası yok; belirteç düz saklanmaz; definer işlevlerde search_path; share_snapshot RPC değişmez', () => {
  for (const t of ['presentation_review_links', 'presentation_members', 'presentation_comments']) assert.ok(MIGB.includes('alter table public.' + t + ' enable row level security'), t);
  assert.equal(/ to anon\b/.test(MIGB.replace(/revoke[^;]*;/g, '').replace('grant execute on function public.get_shared_presentation(text) to anon, authenticated;', '')), false, 'anon\'a izin verilmemeli (#59: yalnız izleyici RPC\'si, eskisi gibi)');
  assert.equal(/on public\.presentation_comments for update/.test(MIGB), false, 'yorum güncellenemez'); assert.equal(/grant[^;]*update[^;]*presentation_comments/.test(MIGB), false);
  assert.ok(/token_hash text not null unique/.test(MIGB) && !/\btoken text\b/.test(MIGB), 'belirteç yalnız özet');
  const definer = MIGB.match(/security definer[^$]*\$\$/g) || []; assert.ok(definer.length >= 7); for (const x of definer) assert.ok(/set search_path = public/.test(x), x.slice(0, 60));
  for (const f of ['sunum_rol(uuid)', 'review_link_create(uuid, text, uuid, integer, boolean)', 'review_link_revoke(uuid)', 'review_open(text)', 'comment_resolve(uuid, boolean)']) assert.ok(MIGB.includes('revoke all on function public.' + f + ' from public, anon'), f);
  /* #59: izleyici RPC'si yalnız belirteci okuduğu yeri değiştirir; imza ve çıktı aynı (59D1 çıktıyı canlı eski sürümle birebir karşılaştırır) */
  const gsp = MIGB.slice(MIGB.indexOf('create or replace function public.get_shared_presentation'), MIGB.indexOf('$$;', MIGB.indexOf('create or replace function public.get_shared_presentation')));
  assert.ok(/returns jsonb language sql stable security definer/.test(gsp) && gsp.includes('from public.presentation_share_secrets s') && !/p\.share_token/.test(gsp), 'get_shared_presentation korumalı tablodan okur');
  assert.ok(gsp.includes("jsonb_build_object('title', p.title, 'language', p.language, 'shared_at', p.shared_at, 'slides', coalesce(p.share_snapshot -> 'slides', '[]'::jsonb))"), 'çıktı biçimi aynı');
  for (const y of ['is_teacher', 'teacher_', 'my_classes', 'my_assignments', 'assignment_id', 'öğretmene ilet']) assert.equal(MIGB.includes(y) || SVB.includes(y), false, y);
});

test('A3 mimari: yeni Edge Function yok; svOtomatik yalnız onaylı iki büyük değişiklikte; Phase 11 asetat gezinmesi (curSakla) sürüm/hesap yazmaz', () => {
  const izsiz = execFileSync('git', ['status', '--porcelain', '--', 'supabase/functions'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.deepEqual(izsiz.filter((l) => l.startsWith('??')), [], 'yeni Edge Function dizini'); assert.ok(izsiz.every((l) => /sunum-research\/index\.ts$/.test(l)), izsiz.join(','));
  const cagri = [...ink.matchAll(/svOtomatik\(pqT\('([^']+)'/g)].map((m) => m[1]); assert.deepEqual(cagri, ['Marka kiti öncesi', 'Geri yükleme öncesi']);
  const cs = ink.slice(ink.indexOf('curSakla = function'), ink.indexOf('\n', ink.indexOf('curSakla = function'))); assert.ok(cs.length > 20 && !/sv[A-Z]|dirty\(|queueCloud/.test(cs), cs);
});

/* ---------- B: PGlite RLS ---------- */
const [U1, U2, U3, U4, UM] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555'];
let PG = null;
const pg = async () => PG || (PG = await (async () => {
  const P = await pgKur(MIG); if (!P) return null;
  await P.kok(`insert into auth.users values ('${U1}'), ('${U2}'), ('${U3}'), ('${U4}'), ('${UM}')`);
  const a = P.kim(U1);
  const p1 = (await a(`insert into public.presentations (user_id, title) values ('${U1}', 'Sunum') returning id`)).rows[0].id;
  const p2 = (await a(`insert into public.presentations (user_id, title) values ('${U1}', 'Öteki') returning id`)).rows[0].id;
  await a(`insert into public.presentation_slides (presentation_id, order_index, content, speaker_notes) values ('${p1}', 0, '{"id":"s1","surum":"s1"}', 'gizli not')`);
  const tok = (await a(`select public.presentation_share_set('${p1}', '{"slides":[]}') t`)).rows[0].t;      /* #59: belirteç yalnız sahip RPC'siyle, korumalı tabloda */
  const snap = { v: 1, deste: { title: 'Sunum', kitle: { kitle: 'yatirimci' }, marka: { ad: 'Acme', paylas: false }, slides: [{ id: 's1', notes: 'gizli konuşmacı notu', els: [{ id: 'e1', type: 'h', text: 'Başlık' }, { id: 'lg', type: 'img', mrk: 'logo', src: 'data:image/png;base64,AAAA' }] }] } };
  const v1 = (await a(`insert into public.presentation_versions (presentation_id, version_no, snapshot, name, signature) values ('${p1}', 1, $1, 'Sürüm 1', 'imza1') returning id`, [JSON.stringify(snap)])).rows[0].id;
  const v2 = (await a(`insert into public.presentation_versions (presentation_id, version_no, snapshot, name) values ('${p2}', 1, '{"deste":{"slides":[]}}', 'Öteki') returning id`)).rows[0].id;
  return Object.assign(P, { p1, p2, v1, v2, a, tok, rev: P.kim(U2), ed: P.kim(U3), yab: P.kim(U4), mis: P.kim(UM, { misafir: true }), an: P.kim(null, { anon: true }) });
})());
const atla = (ad) => console.log('  ATLANDI  ' + ad + ': PGlite yok — PGLITE_DIR ile @electric-sql/pglite bulunan node_modules yolunu verin. Bu test GEÇTİ sayılmadı.');
const tek = (r) => { assert.ok(r.rows, JSON.stringify(r)); return r.rows[0]; };
const fn = (r) => Object.values(tek(r))[0];
const ilk = (rows) => { assert.ok(Array.isArray(rows) && rows.length, JSON.stringify(rows)); return rows[0]; };      /* P.kok satır dizisi döner */
const LINK = {};

test('B1 bağlantı oluşturma yalnız sahip; gün 1–30; inceleyici sürümsüz olmaz; başka sunumun sürümü reddedilir; belirteç yalnız özetiyle saklanır', async () => {
  const P = await pg(); if (!P) return atla('B1');
  const r = fn(await P.a(`select public.review_link_create('${P.p1}', 'reviewer', '${P.v1}', 7, false)`)); assert.match(r.token, /^[0-9a-f]{48}$/); LINK.rev = r;
  const sakl = await P.kok('select token_hash, to_jsonb(l)::text as satir from public.presentation_review_links l where id = $1', [r.id]);
  assert.equal(sakl[0].token_hash, crypto.createHash('sha256').update(r.token).digest('hex')); assert.equal(sakl[0].satir.includes(r.token), false, 'belirteç düz saklandı'); if (sakl[0].satir.includes(r.token)) GUVENLIK.belirtecAcik++;
  LINK.ed = fn(await P.a(`select public.review_link_create('${P.p1}', 'editor', null, 30, false)`)); LINK.not = fn(await P.a(`select public.review_link_create('${P.p1}', 'reviewer', '${P.v1}', 1, true)`));
  for (const [k, sql] of [['0 gün', `'${P.p1}', 'reviewer', '${P.v1}', 0, false`], ['31 gün', `'${P.p1}', 'reviewer', '${P.v1}', 31, false`], ['sürümsüz inceleyici', `'${P.p1}', 'reviewer', null, 7, false`], ['başka sunumun sürümü', `'${P.p1}', 'reviewer', '${P.v2}', 7, false`], ['bilinmeyen rol', `'${P.p1}', 'owner', '${P.v1}', 7, false`]])
    assert.equal((await P.a(`select public.review_link_create(${sql})`)).hata, '22023', k);
  for (const [k, q] of [['yabancı', P.yab], ['misafir', P.mis]]) assert.equal((await q(`select public.review_link_create('${P.p1}', 'reviewer', '${P.v1}', 7, false)`)).hata, '42501', k);
  assert.equal((await P.an(`select public.review_link_create('${P.p1}', 'reviewer', '${P.v1}', 7, false)`)).hata, '42501', 'anon çalıştıramaz');
  assert.equal((await P.yab('select id from public.presentation_review_links')).rows.length, 0, 'yabancı bağlantıları göremez');
  assert.equal((await P.a(`insert into public.presentation_review_links (presentation_id, token_hash, role, expires_at) values ('${P.p1}', '${'a'.repeat(64)}', 'editor', now() + interval '1 day')`)).hata, '42501', 'bağlantı yalnız RPC ile');
});

test('B2 inceleyici: review_open sürüm görüntüsünü notsuz, profilsiz, logosuz döner; tablolara erişemez, yazamaz, sürüm ekleyemez, yorumu çözemez', async () => {
  const P = await pg(); if (!P) return atla('B2');
  const o = fn(await P.rev(`select public.review_open('${LINK.rev.token}')`)); assert.equal(o.role, 'reviewer'); assert.equal(o.presentation_id, P.p1);
  const D = o.version.snapshot.deste; assert.equal('kitle' in D, false, 'profil'); assert.equal('notes' in D.slides[0], false, 'not'); assert.deepEqual(D.slides[0].els.map((e) => e.id), ['e1'], 'paylaşılmayan logo');
  assert.equal(fn(await P.rev(`select public.sunum_rol('${P.p1}')`)), 'reviewer');
  for (const t of ['presentations', 'presentation_slides', 'presentation_versions', 'presentation_review_links']) assert.equal((await P.rev('select * from public.' + t)).rows.length, 0, t);
  const yaz = [await P.rev(`update public.presentation_slides set content = '{"x":1}' returning 1`), await P.rev(`update public.presentations set title = 'x' returning 1`), await P.rev(`insert into public.presentation_versions (presentation_id, version_no, snapshot, created_by) values ('${P.p1}', 9, '{}', '${U2}')`), await P.rev(`delete from public.presentations returning 1`)];
  const yazdi = yaz.filter((r) => r.rows && r.rows.length).length; assert.equal(yazdi, 0, JSON.stringify(yaz)); assert.ok(yaz[2].hata, 'sürüm eklenemez'); GUVENLIK.inceleyiciYazdi += yazdi;
  assert.equal((await P.kok(`select title from public.presentations where id = '${P.p1}'`))[0].title, 'Sunum');
  const y = tek(await P.rev(`insert into public.presentation_comments (presentation_id, scope, slide_id, element_id, body, version_id) values ('${P.p1}', 'element', 's1', 'e1', 'Bu cümle net değil', '${P.v1}') returning id`)); LINK.yorum = y.id;
  assert.ok((await P.rev(`insert into public.presentation_comments (presentation_id, scope, body, resolved_at) values ('${P.p1}', 'deck', 'çözülmüş gibi', now())`)).hata, 'çözülmüş yorum eklenemez');
  assert.ok((await P.rev(`insert into public.presentation_comments (presentation_id, scope, body, author_id) values ('${P.p1}', 'deck', 'başkası adına', '${U1}')`)).hata, 'başkası adına yorum');
  assert.equal((await P.rev(`select public.comment_resolve('${y.id}', true)`)).hata, '42501', 'inceleyici çözemez');
  assert.equal((await P.rev(`select count(*)::int n from public.presentation_members`)).rows[0].n, 1, 'yalnız kendi üyeliği');
});

test('B3 yorum metne dokunmaz: güncelleme yok (yazar ve sahip dahil); çözme yalnız sahip/düzenleyici RPC ile; üst yorum ve sürüm aynı sunumdan', async () => {
  const P = await pg(); if (!P) return atla('B3');
  const once = await P.kok('select body, resolved_at from public.presentation_comments where id = $1', [LINK.yorum]);
  for (const [k, q] of [['yazar', P.rev], ['sahip', P.a]]) { const r = await q(`update public.presentation_comments set body = 'değişti' where id = '${LINK.yorum}' returning 1`); assert.ok(r.hata || !r.rows.length, k + ' yorum metnini değiştirdi'); if (r.rows && r.rows.length) GUVENLIK.yorumMetniDegistirdi++; }
  assert.equal((await P.kok('select body from public.presentation_comments where id = $1', [LINK.yorum]))[0].body, once[0].body);
  const sl0 = await P.kok(`select content::text c from public.presentation_slides where presentation_id = '${P.p1}'`);
  assert.equal(fn(await P.a(`select public.comment_resolve('${LINK.yorum}', true)`)), true); assert.ok((await P.kok('select resolved_at from public.presentation_comments where id = $1', [LINK.yorum]))[0].resolved_at);
  assert.equal(fn(await P.a(`select public.comment_resolve('${LINK.yorum}', false)`)), true); assert.equal((await P.kok('select resolved_at from public.presentation_comments where id = $1', [LINK.yorum]))[0].resolved_at, null);
  assert.deepEqual(await P.kok(`select content::text c from public.presentation_slides where presentation_id = '${P.p1}'`), sl0, 'yorum/çözme içeriği değiştirdi');
  const z = await P.kok(`select id from public.presentation_comments where presentation_id = '${P.p1}' limit 1`);
  assert.equal((await P.a(`insert into public.presentation_comments (presentation_id, scope, body, parent_id) values ('${P.p2}', 'deck', 'yanıt', '${z[0].id}')`)).hata, '23514', 'üst yorum başka sunumda');
  assert.equal((await P.a(`insert into public.presentation_comments (presentation_id, scope, body, version_id) values ('${P.p1}', 'deck', 'x', '${P.v2}')`)).hata, '23514', 'sürüm başka sunumda');
  assert.ok((await P.a(`insert into public.presentation_comments (presentation_id, scope, slide_id, body) values ('${P.p1}', 'slide', 'a b', 'x')`)).hata, 'asetat kimliği biçimi');
  assert.ok((await P.yab(`insert into public.presentation_comments (presentation_id, scope, body) values ('${P.p1}', 'deck', 'yabancı')`)).hata, 'yabancı yorum yazamaz');
  assert.ok((await P.mis(`insert into public.presentation_comments (presentation_id, scope, body) values ('${P.p1}', 'deck', 'misafir')`)).hata, 'misafir yorum yazamaz');
  assert.equal((await P.yab(`select id from public.presentation_comments`)).rows.length, 0, 'yabancı yorum okuyamaz');
});

test('B4 düzenleyici: okur; #59 doğrudan yazamaz, yalnız presentation_save_atomic ile düzenler; sahipliği/paylaşımı değiştiremez, silemez, bağlantı kuramaz; inceleyici bağlantısı onu düşürmez; çözebilir', async () => {
  const P = await pg(); if (!P) return atla('B4');
  assert.equal(fn(await P.ed(`select public.review_open('${LINK.ed.token}')`)).role, 'editor');
  assert.equal((await P.ed('select id from public.presentations')).rows.length, 1, 'yalnız ortak sunum'); assert.equal((await P.ed('select id from public.presentation_slides')).rows.length, 1);
  const dog = [await P.ed(`update public.presentation_slides set content = '{"surum":"s2"}' where presentation_id = '${P.p1}' returning 1`), await P.ed(`update public.presentations set title = 'Ortak', user_id = '${U3}', share_token = 'ele-gecirildi-0000000000', share_snapshot = '{"slides":["x"]}' where id = '${P.p1}' returning 1`),
    await P.ed(`insert into public.presentation_slides (presentation_id, order_index, content) values ('${P.p1}', 5, '{"id":"z"}') returning 1`), await P.ed(`delete from public.presentation_slides where presentation_id = '${P.p1}' returning 1`)];
  assert.equal(dog.filter((r) => r.rows && r.rows.length).length, 0, 'düzenleyici doğrudan yazdı: ' + JSON.stringify(dog));
  const kay = fn(await P.ed(`select public.presentation_save_atomic('${P.p1}', true, 's1', $1, $2)`, [JSON.stringify({ title: 'Ortak', user_id: U3, share_token: 'ele-gecirildi-0000000000', share_snapshot: { slides: ['x'] } }), JSON.stringify([{ title: 'A', content: { id: 's1', surum: 'istemci' } }])]));
  assert.equal(kay.durum, 'ok', JSON.stringify(kay)); assert.match(kay.surum, /^[0-9a-f-]{36}$/); LINK.surum = kay.surum;
  const u = ilk(await P.kok(`select title, user_id, share_token, share_snapshot::text s from public.presentations where id = '${P.p1}'`));
  assert.deepEqual([u.title, u.user_id, u.share_token, u.s], ['Ortak', U1, null, '{"surum": "s1", "slides": []}'], 'sahiplik/paylaşım korunmalı');
  assert.equal((await P.kok(`select share_token from public.presentation_share_secrets where presentation_id = '${P.p1}'`))[0].share_token, P.tok, 'belirteç değişmedi');
  assert.equal((await P.ed(`delete from public.presentations where id = '${P.p1}' returning 1`)).rows.length, 0, 'düzenleyici silemez');
  assert.equal((await P.ed(`select public.review_link_create('${P.p1}', 'reviewer', '${P.v1}', 7, false)`)).hata, '42501', 'düzenleyici bağlantı kuramaz');
  assert.equal((await P.ed('select id from public.presentation_review_links')).rows.length, 0, 'düzenleyici bağlantıları göremez');
  assert.ok(tek(await P.ed(`insert into public.presentation_versions (presentation_id, version_no, snapshot, name) values ('${P.p1}', 2, '{"deste":{"slides":[]}}', 'Ed') returning id`)), 'düzenleyici sürüm ekler');
  assert.ok((await P.ed(`insert into public.presentation_versions (presentation_id, version_no, snapshot, created_by) values ('${P.p1}', 3, '{}', '${U1}')`)).hata, 'başkası adına sürüm');
  assert.equal(fn(await P.ed(`select public.review_open('${LINK.rev.token}')`)).role, 'editor', 'inceleyici bağlantısı düzenleyiciyi düşürmez');
  assert.equal(fn(await P.ed(`select public.comment_resolve('${LINK.yorum}', true)`)), true);
  assert.equal((await P.ed('select * from public.presentations where id = $1', [P.p2])).rows.length, 0, 'öteki sunum görünmez');
  /* eski istemci (sahip) belirteci sütuna yazarsa korumalı tabloya gider, sütun boş kalır */
  const s = tek(await P.a(`update public.presentations set share_token = 'sahip-yeni-0000000000000' where id = '${P.p1}' returning share_token`)); assert.equal(s.share_token, null, 'sütun hep boş');
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P.p1}')`)), 'sahip-yeni-0000000000000', 'sahip paylaşımı değiştirebilir'); P.tok = 'sahip-yeni-0000000000000';
});

test('B5 sahip kendi bağlantısını açınca üyelik yazılmaz; notlar dahil bağlantı notu verir ama profili yine vermez; yabancı/misafir/anon/yanlış belirteç', async () => {
  const P = await pg(); if (!P) return atla('B5');
  const o = fn(await P.a(`select public.review_open('${LINK.rev.token}')`)); assert.equal(o.role, 'owner'); assert.equal((await P.kok(`select count(*)::int n from public.presentation_members where user_id = '${U1}'`))[0].n, 0);
  const n = fn(await P.yab(`select public.review_open('${LINK.not.token}')`)); assert.equal(n.version.snapshot.deste.slides[0].notes, 'gizli konuşmacı notu'); assert.equal('kitle' in n.version.snapshot.deste, false);
  assert.equal(fn(await P.yab(`select public.sunum_rol('${P.p1}')`)), 'reviewer'); await P.kok(`delete from public.presentation_members where user_id = '${U4}'`);
  assert.equal(fn(await P.yab(`select public.sunum_rol('${P.p1}')`)), null, 'üyeliği silinen yabancı');
  assert.equal((await P.mis(`select public.review_open('${LINK.rev.token}')`)).hata, '42501', 'misafir'); assert.equal(fn(await P.mis(`select public.sunum_rol('${P.p1}')`)), null);
  assert.equal((await P.an(`select public.review_open('${LINK.rev.token}')`)).hata, '42501', 'anon');
  for (const t of ['b'.repeat(48), 'kisa', LINK.rev.token.toUpperCase(), "' or 1=1 --"]) assert.equal((await P.yab('select public.review_open($1)', [t])).hata, '22023', t);
});

test('B6 geri alma ve süre dolumu erişimi SUNUCUDA keser: üyelik silinir, rol null, belirteç geçersiz, düzenleyici artık yazamaz; geri almayı yalnız sahip yapar', async () => {
  const P = await pg(); if (!P) return atla('B6');
  assert.equal((await P.ed(`select public.review_link_revoke('${LINK.ed.id}')`)).hata, '42501', 'düzenleyici geri alamaz'); assert.equal((await P.rev(`select public.review_link_revoke('${LINK.rev.id}')`)).hata, '42501');
  assert.equal(fn(await P.a(`select public.review_link_revoke('${LINK.ed.id}')`)), true);
  assert.equal((await P.kok(`select count(*)::int n from public.presentation_members where link_id = '${LINK.ed.id}'`))[0].n, 0, 'üyelik silinmeli');
  const ed = [fn(await P.ed(`select public.sunum_rol('${P.p1}')`)), (await P.ed('select id from public.presentations')).rows.length, (await P.ed(`select public.presentation_save_atomic('${P.p1}', true, $1, '{}', '[{"content":{"id":"s1"}}]')`, [LINK.surum])).hata, (await P.ed(`select public.review_open('${LINK.ed.token}')`)).hata];
  assert.deepEqual(ed, [null, 0, '42501', '22023'], 'geri alınan düzenleyici: ' + JSON.stringify(ed)); if (ed[0] || ed[1] || ed[2] !== '42501') GUVENLIK.iptalSonrasiErisim++;
  assert.equal((await P.kok(`select content->>'surum' s from public.presentation_slides where presentation_id = '${P.p1}'`))[0].s, LINK.surum);
  /* süre dolumu: satır kalır, sunum_rol bağlantıyı sınar */
  assert.equal(fn(await P.rev(`select public.sunum_rol('${P.p1}')`)), 'reviewer');
  await P.kok(`update public.presentation_review_links set created_at = now() - interval '10 days', expires_at = now() - interval '1 second' where id = '${LINK.rev.id}'`);
  const rv = [fn(await P.rev(`select public.sunum_rol('${P.p1}')`)), (await P.rev(`select public.review_open('${LINK.rev.token}')`)).hata, (await P.rev(`insert into public.presentation_comments (presentation_id, scope, body) values ('${P.p1}', 'deck', 'süre doldu')`)).hata ? 1 : 0, (await P.rev('select id from public.presentation_comments')).rows.length];
  assert.deepEqual(rv, [null, '22023', 1, 0], 'süresi dolan inceleyici: ' + JSON.stringify(rv)); if (rv[0] || !rv[2] || rv[3]) GUVENLIK.iptalSonrasiErisim++;
  assert.ok((await P.kok(`update public.presentation_review_links set expires_at = created_at + interval '31 days' where id = '${LINK.not.id}'`).catch((e) => ({ hata: e.code }))).hata, '30 günden uzun bağlantı');
});

/* ---------- #59 (28.11.2026): belirteç yalıtımı (59A), atomik kayıt (59B), sıralı yarış (59C), geriye uyum (59D) ----------
   Ayrı PGlite örneği: göçten ÖNCE canlıdaki gibi sütunda belirteç taşıyan veri kurulur (once), göçten sonra aynı bağlantı sınanır. */
const ESKI_TOK = 'eskiBaglanti_0123456789abcdef', KOTU_TOK = 'kisa';
const [P59A, P59B, P59C] = ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'];
const KOKEN = { id: 'a', ink: 1, src: ['k1'], gorsel: { url: 'https://upload.wikimedia.org/x.jpg', kunye: 'CC BY' }, els: [{ id: 'e1', type: 'ul', text: 'Gelir %12 arttı [1].', iddia: [{ cid: 'c1', sid: 'k1', pid: 'p1', durum: 'unverified', kontrol: { karar: 'supported', t: 1 } }] }], kaynaklar: [{ sid: 'k1', n: 1, parca: [{ pid: 'p1', metin: 'Gelir %12 arttı.' }] }] };
let PG59 = null;
const pg59 = async () => PG59 || (PG59 = await (async () => {
  let once = null;
  const P = await pgKur(MIG, { once: async (k) => {
    await k(`insert into auth.users values ('${U1}'), ('${U2}'), ('${U3}'), ('${U4}'), ('${UM}')`);
    await k(`insert into public.presentations (id, user_id, title, share_token, share_snapshot, shared_at) values ('${P59A}', '${U1}', 'Eski paylaşım', '${ESKI_TOK}', '{"v":1,"slides":[{"html":"<p>x</p>"}],"surum":"s0"}', now()), ('${P59B}', '${U1}', 'Bozuk belirteç', '${KOTU_TOK}', '{"slides":[]}', now()), ('${P59C}', '${U1}', 'Paylaşılmamış', null, null, null)`);
    await k(`insert into public.presentation_slides (presentation_id, order_index, content) values ('${P59A}', 0, $1), ('${P59A}', 1, '{"id":"b"}'), ('${P59A}', 2, '{"id":"c"}'), ('${P59C}', 0, '{"id":"x","surum":"sc"}')`, [JSON.stringify(Object.assign({ surum: 's0' }, KOKEN))]);
    const kay = (await k(`insert into public.presentation_sources (presentation_id, url) values ('${P59A}', 'https://www.tuik.gov.tr/a') returning id`))[0].id;
    await k(`insert into public.presentation_slide_citations (slide_id, source_id) select id, $1 from public.presentation_slides where presentation_id = '${P59A}' and content->>'id' in ('a', 'b')`, [kay]);
    await k('set role anon'); once = (await k('select public.get_shared_presentation($1) g', [ESKI_TOK]))[0].g; await k('reset role');
  } });
  if (!P) return null;
  const a = P.kim(U1);
  const sv = tek(await a(`insert into public.presentation_versions (presentation_id, version_no, snapshot, name) values ('${P59A}', 1, '{"deste":{"slides":[{"id":"a","els":[]}]}}', 'S1') returning id`)).id;
  const lr = fn(await a(`select public.review_link_create('${P59A}', 'reviewer', '${sv}', 7, false)`)), le = fn(await a(`select public.review_link_create('${P59A}', 'editor', null, 7, false)`));
  const rev = P.kim(U2), ed = P.kim(U3); await rev('select public.review_open($1)', [lr.token]); await ed('select public.review_open($1)', [le.token]);
  return Object.assign(P, { once, a, rev, ed, le, yab: P.kim(U4), mis: P.kim(UM, { misafir: true }), an: P.kim(null, { anon: true }) });
})());
/* bütün sunum verisinin imzası: çakışmada / hatada "hiçbir şey değişmedi" bununla kanıtlanır */
const durumImza = async (P) => JSON.stringify(await P.kok(`select (select jsonb_agg(to_jsonb(p) order by id) from public.presentations p) p, (select jsonb_agg(to_jsonb(s) order by presentation_id, order_index, id) from public.presentation_slides s) s,
  (select jsonb_agg(to_jsonb(c) order by id) from public.presentation_slide_citations c) c, (select jsonb_agg(to_jsonb(x) order by presentation_id) from public.presentation_share_secrets x) x, (select count(*) from public.presentation_versions) v`));
const surumOf = async (P, id) => (await P.kok(`select content->>'surum' s from public.presentation_slides where presentation_id = $1 order by order_index limit 1`, [id]))[0]?.s ?? null;
const kaydet = (q, id, bilinen, beklenen, meta, slides) => q('select public.presentation_save_atomic($1, $2, $3, $4, $5) r', [id, bilinen, beklenen, JSON.stringify(meta || {}), JSON.stringify(slides)]);
const SIZINTI = (x, t) => JSON.stringify(x).includes(t);

test('59A1 korumalı tablo: sahip dahil hiçbir istemci rolü presentation_share_secrets\'i doğrudan okuyamaz/yazamaz (RLS açık, politika yok, yetki yok)', async () => {
  const P = await pg59(); if (!P) return atla('59A1');
  for (const [k, q] of [['sahip', P.a], ['düzenleyici', P.ed], ['inceleyici', P.rev], ['yabancı', P.yab], ['misafir', P.mis], ['anon', P.an]]) {
    const r = [await q('select share_token from public.presentation_share_secrets'), await q(`insert into public.presentation_share_secrets (presentation_id, share_token) values ('${P59C}', '${'x'.repeat(30)}')`), await q(`update public.presentation_share_secrets set share_token = '${'y'.repeat(30)}' returning 1`), await q('delete from public.presentation_share_secrets returning 1')];
    assert.deepEqual(r.map((x) => x.hata), ['42501', '42501', '42501', '42501'], k + ': ' + JSON.stringify(r)); if (r.some((x) => x.rows)) GUVENLIK.belirtecAcik++;
    assert.equal(SIZINTI(r, ESKI_TOK), false, k + ' hata iletisinde belirteç');
  }
  const pol = await P.kok(`select relrowsecurity r, (select count(*)::int from pg_policies where tablename = 'presentation_share_secrets') n from pg_class where relname = 'presentation_share_secrets'`); assert.deepEqual(pol[0], { r: true, n: 0 });
  for (const r of ['anon', 'authenticated', 'public']) assert.equal((await P.kok(`select has_table_privilege('${r}', 'public.presentation_share_secrets', 'select') b`))[0].b, false, r);
});

test('59A2 presentations.share_token herkese boş: düzenleyici/inceleyici/sahip satırı okusa da belirteç yok; to_jsonb(satır) belirteç taşımaz', async () => {
  const P = await pg59(); if (!P) return atla('59A2');
  for (const [k, q] of [['sahip', P.a], ['düzenleyici', P.ed], ['inceleyici', P.rev], ['yabancı', P.yab]]) { const r = await q('select to_jsonb(p) j from public.presentations p'); assert.ok(r.rows, k); assert.equal(SIZINTI(r, ESKI_TOK), false, k); if (SIZINTI(r, ESKI_TOK)) GUVENLIK.belirtecAcik++; }
  assert.equal((await P.ed('select share_token from public.presentations')).rows[0].share_token, null, 'düzenleyici sütunu okur ama boş');
  assert.equal((await P.kok('select count(*)::int n from public.presentations where share_token is not null'))[0].n, 0);
});

test('59A3 presentation_share_get: yalnız sahip; düzenleyici/inceleyici/yabancı/misafir 42501, anon çalıştıramaz; hata iletisinde belirteç yok', async () => {
  const P = await pg59(); if (!P) return atla('59A3');
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59A}')`)), ESKI_TOK);
  for (const [k, q] of [['düzenleyici', P.ed], ['inceleyici', P.rev], ['yabancı', P.yab], ['misafir', P.mis], ['anon', P.an]]) { const r = await q(`select public.presentation_share_get('${P59A}')`); assert.equal(r.hata, '42501', k + JSON.stringify(r)); assert.equal(SIZINTI(r, ESKI_TOK), false, k); if (!r.hata) GUVENLIK.belirtecAcik++; }
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59C}')`)), null, 'paylaşılmamış');
});

test('59A4 presentation_share_set: yalnız sahip; belirteci sunucu üretir (32 harf base64url); yenilemeden aynı belirteç; görüntü biçimi denetlenir', async () => {
  const P = await pg59(); if (!P) return atla('59A4');
  for (const [k, q] of [['düzenleyici', P.ed], ['inceleyici', P.rev], ['yabancı', P.yab], ['misafir', P.mis], ['anon', P.an]]) assert.equal((await q(`select public.presentation_share_set('${P59C}', '{"slides":[]}')`)).hata, '42501', k);
  assert.equal((await P.kok(`select count(*)::int n from public.presentations where id = '${P59C}' and share_snapshot is not null`))[0].n, 0, 'yetkisiz çağrı görüntü yazdı');
  for (const sn of ['[]', '{"slides":"x"}', '{}']) assert.equal((await P.a(`select public.presentation_share_set('${P59C}', $1)`, [sn])).hata, '22023', sn);
  const t1 = fn(await P.a(`select public.presentation_share_set('${P59C}', '{"slides":[{"html":"a"}]}')`)); assert.match(t1, /^[A-Za-z0-9_-]{32}$/);
  assert.equal(fn(await P.a(`select public.presentation_share_set('${P59C}', '{"slides":[{"html":"b"}]}')`)), t1, 'yenilemeden aynı belirteç');
  const g = fn(await P.an('select public.get_shared_presentation($1)', [t1])); assert.deepEqual(g.slides, [{ html: 'b' }]);
  assert.equal(ilk(await P.kok(`select share_snapshot->>'surum' s from public.presentations where id = '${P59C}'`)).s, 'sc', 'görüntü sürümü sunucudan');
  P.t1 = t1;
});

test('59A5 yenileme ve kapatma eski bağlantıyı geçersiz kılar; kapatılan bağlantı yeniden paylaşımda geri gelmez', async () => {
  const P = await pg59(); if (!P) return atla('59A5');
  const t2 = fn(await P.a(`select public.presentation_share_set('${P59C}', '{"slides":[]}', true)`)); assert.notEqual(t2, P.t1);
  assert.equal(fn(await P.an('select public.get_shared_presentation($1)', [P.t1])), null, 'yenilenen eski bağlantı açıldı');
  assert.ok(fn(await P.an('select public.get_shared_presentation($1)', [t2])));
  for (const [k, q] of [['düzenleyici', P.ed], ['yabancı', P.yab], ['misafir', P.mis], ['anon', P.an]]) assert.equal((await q(`select public.presentation_share_revoke('${P59C}')`)).hata, '42501', k);
  assert.ok(fn(await P.an('select public.get_shared_presentation($1)', [t2])), 'yetkisiz kapatma işledi');
  assert.equal(fn(await P.a(`select public.presentation_share_revoke('${P59C}')`)), true);
  const k = [fn(await P.an('select public.get_shared_presentation($1)', [t2])), fn(await P.a(`select public.presentation_share_get('${P59C}')`)), ilk(await P.kok(`select share_snapshot, shared_at from public.presentations where id = '${P59C}'`))];
  assert.deepEqual(k, [null, null, { share_snapshot: null, shared_at: null }]); if (k[0]) GUVENLIK.iptalSonrasiErisim++;
  const t3 = fn(await P.a(`select public.presentation_share_set('${P59C}', '{"slides":[]}')`)); assert.ok(t3 !== t2 && t3 !== P.t1, 'kapatılan belirteç yeniden kullanıldı');
  assert.equal(fn(await P.an('select public.get_shared_presentation($1)', [t2])), null); await P.a(`select public.presentation_share_revoke('${P59C}')`);
});

test('59A6 eski bağlantı uyumu: göçten önce açılan bağlantı göçten sonra birebir aynı çıktıyı verir; sahip aynı belirteci kopyalar', async () => {
  const P = await pg59(); if (!P) return atla('59A6');
  assert.ok(P.once && P.once.slides.length === 1, 'göç öncesi okuma');
  assert.deepEqual(fn(await P.an('select public.get_shared_presentation($1)', [ESKI_TOK])), P.once, 'eski bağlantı çıktısı değişti');
  assert.deepEqual(fn(await P.yab('select public.get_shared_presentation($1)', [ESKI_TOK])), P.once, 'giriş yapmış izleyici');
  assert.equal(ilk(await P.kok(`select share_token from public.presentation_share_secrets where presentation_id = '${P59A}'`)).share_token, ESKI_TOK, 'birebir taşındı');
});

test('59A7 biçime uymayan eski belirteç taşınmaz (zaten açılmıyordu); eski sütun boşaltıldı ama silinmedi; boş kalma kısıtı var', async () => {
  const P = await pg59(); if (!P) return atla('59A7');
  assert.equal((await P.kok(`select count(*)::int n from public.presentation_share_secrets where presentation_id = '${P59B}'`))[0].n, 0);
  assert.equal(fn(await P.an('select public.get_shared_presentation($1)', [KOTU_TOK])), null);
  assert.equal((await P.kok(`select count(*)::int n from information_schema.columns where table_name = 'presentations' and column_name = 'share_token'`))[0].n, 1, 'sütun silinmedi (eski istemci select hatası almaz)');
  assert.equal((await P.kok(`select count(*)::int n from pg_constraint where conname = 'presentations_share_token_bos'`))[0].n, 1);
  await P.kok(`alter table public.presentations disable trigger presentations_paylasim`);
  const r = await P.kok(`update public.presentations set share_token = '${'z'.repeat(30)}' where id = '${P59C}'`).catch((e) => ({ hata: e.code })); await P.kok(`alter table public.presentations enable trigger presentations_paylasim`);
  assert.equal(r.hata, '23514', 'tetikleyici devre dışıyken de sütuna belirteç yazılamaz');
});

test('59A8 önbellekteki eski istemci: sahip sütuna belirteç yazarsa korumalı tabloya gider (sütun boş); eski kapatma isteği belirteci siler; düzenleyici/yabancı yazamaz', async () => {
  const P = await pg59(); if (!P) return atla('59A8');
  const T = 'eskiIstemci_abcdefghijklmnop';
  assert.equal(tek(await P.a(`update public.presentations set share_token = '${T}', share_snapshot = '{"slides":[]}', shared_at = now() where id = '${P59C}' returning share_token`)).share_token, null);
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59C}')`)), T); assert.ok(fn(await P.an('select public.get_shared_presentation($1)', [T])));
  for (const [k, q] of [['düzenleyici', P.ed], ['yabancı', P.yab], ['misafir', P.mis]]) { const r = await q(`update public.presentations set share_token = '${'q'.repeat(30)}' where id = '${P59A}' returning 1`); assert.ok(r.hata || !r.rows.length, k); }
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59A}')`)), ESKI_TOK, 'başkası belirteci değiştiremedi');
  tek(await P.a(`update public.presentations set share_token = null, share_snapshot = null, shared_at = null where id = '${P59C}' returning 1`));
  assert.equal(fn(await P.an('select public.get_shared_presentation($1)', [T])), null, 'eski kapatma isteği bağlantıyı kapattı'); assert.equal((await P.kok(`select count(*)::int n from public.presentation_share_secrets where presentation_id = '${P59C}'`))[0].n, 0);
});

test('59A9 belirteç review_open çıktısında, sürüm görüntülerinde, kayıt yanıtında ve hata iletilerinde yok', async () => {
  const P = await pg59(); if (!P) return atla('59A9');
  const ro = await P.ed(`select public.review_open('${P.le.token}')`); assert.ok(ro.rows); assert.equal(SIZINTI(ro, ESKI_TOK), false, 'review_open');
  assert.equal(SIZINTI(await P.kok('select snapshot from public.presentation_versions'), ESKI_TOK), false, 'sürüm görüntüsü');
  const hatalar = [await P.ed(`select public.presentation_share_get('${P59A}')`), await P.ed(`select public.presentation_share_set('${P59A}', '{"slides":[]}')`), await kaydet(P.yab, P59A, true, 's0', {}, [{ content: { id: 'a' } }]), await kaydet(P.a, P59A, true, 's0', {}, [{ content: {} }])];
  assert.ok(hatalar.every((r) => r.hata), JSON.stringify(hatalar)); assert.equal(SIZINTI(hatalar, ESKI_TOK), false, 'hata iletisi');
  assert.ok(hatalar.every((r) => /^(yetki|gecersiz)$/.test(r.ileti)), JSON.stringify(hatalar.map((r) => r.ileti)));
  const src = MIGB.slice(MIGB.indexOf('#59 (28.11.2026) — PAYLAŞIM')); assert.equal(/raise (notice|log|warning|info)/i.test(src), false, 'günlüğe yazım yok'); assert.equal(/raise exception '[^']*%/.test(src), false, 'hata iletisine değer gömülmez');
});

test('59A10 definer işlevler: sabit search_path; public/anon\'dan geri alınır, yalnız authenticated çalıştırır; tetikleyici işlevi doğrudan çağrılamaz; izleyici RPC\'si anon\'a açık kalır', async () => {
  const P = await pg59(); if (!P) return atla('59A10');
  const f59 = ['presentation_share_get(uuid)', 'presentation_share_set(uuid, jsonb, boolean)', 'presentation_share_revoke(uuid)', 'presentation_save_atomic(uuid, boolean, text, jsonb, jsonb)'];
  for (const f of f59) {
    assert.ok(MIGB.includes('revoke all on function public.' + f + ' from public, anon;') && MIGB.includes('grant execute on function public.' + f + ' to authenticated;'), f);
    const h = ilk(await P.kok(`select has_function_privilege('anon', 'public.${f}', 'execute') an, has_function_privilege('authenticated', 'public.${f}', 'execute') au, p.prosecdef d, p.proconfig::text c from pg_proc p where p.oid = 'public.${f}'::regprocedure`));
    assert.deepEqual(h, { an: false, au: true, d: true, c: '{search_path=public}' }, f);
  }
  assert.equal(ilk(await P.kok(`select has_function_privilege('authenticated', 'public.presentations_paylasim()', 'execute') b`)).b, false);
  assert.equal(ilk(await P.kok(`select has_function_privilege('anon', 'public.get_shared_presentation(text)', 'execute') b`)).b, true);
});

test('59A11 sunum silinince belirteç de silinir; sahip atomik kayıtta belirteci korur, düzenleyici kaydı paylaşım görüntüsünü değiştirmez', async () => {
  const P = await pg59(); if (!P) return atla('59A11');
  const g0 = JSON.stringify(fn(await P.an('select public.get_shared_presentation($1)', [ESKI_TOK])));
  const r = fn(await kaydet(P.ed, P59A, true, 's0', { share_snapshot: { slides: [{ html: 'ele' }] } }, [{ content: Object.assign({}, KOKEN, { surum: 'x' }) }, { content: { id: 'b' } }, { content: { id: 'c' } }])); assert.equal(r.durum, 'ok', JSON.stringify(r)); P.s59 = r.surum;
  assert.equal(JSON.stringify(fn(await P.an('select public.get_shared_presentation($1)', [ESKI_TOK]))), g0, 'düzenleyici görüntüyü değiştirdi');
  assert.equal(ilk(await P.kok(`select content->>'snapBekle' b from public.presentation_slides where presentation_id = '${P59A}' and order_index = 0`)).b, '1', 'sahip cihazı yenilesin diye işaret');
  const o = fn(await kaydet(P.a, P59A, true, P.s59, { share_snapshot: { slides: [{ html: 'sahip' }] } }, [{ content: KOKEN }, { content: { id: 'b' } }, { content: { id: 'c' } }])); assert.equal(o.durum, 'ok'); P.s59 = o.surum;
  const g1 = fn(await P.an('select public.get_shared_presentation($1)', [ESKI_TOK])); assert.deepEqual(g1.slides, [{ html: 'sahip' }], 'sahip görüntüyü yeniler, belirteç aynı');
  assert.equal(ilk(await P.kok(`select share_snapshot->>'surum' s from public.presentations where id = '${P59A}'`)).s, o.surum);
  assert.equal(ilk(await P.kok(`select content ? 'snapBekle' b from public.presentation_slides where presentation_id = '${P59A}' and order_index = 0`)).b, false);
  const gec = tek(await P.a(`insert into public.presentations (user_id, title) values ('${U1}', 'Geçici') returning id`)).id; const tg = fn(await P.a(`select public.presentation_share_set('${gec}', '{"slides":[]}')`));
  tek(await P.a(`delete from public.presentations where id = '${gec}' returning 1`)); assert.equal((await P.kok(`select count(*)::int n from public.presentation_share_secrets where share_token = $1`, [tg]))[0].n, 0);
  assert.equal(fn(await P.an('select public.get_shared_presentation($1)', [tg])), null);
});

/* 59B: atomik kayıt */
test('59B1 sahip: doğru sürümle kayıt tek işlemde; sürümü sunucu üretir (istemcinin content.surum\'u yok sayılır); slide_count; sıra korunur', async () => {
  const P = await pg59(); if (!P) return atla('59B1');
  const r = fn(await kaydet(P.a, P59A, true, P.s59, { title: 'Yeni ad' }, [{ title: 'C', content: { id: 'c', surum: 'istemci-uydurdu' } }, { content: KOKEN }, { content: { id: 'b' } }]));
  assert.equal(r.durum, 'ok'); assert.match(r.surum, /^[0-9a-f]{8}-[0-9a-f]{4}-4/); assert.notEqual(r.surum, 'istemci-uydurdu'); assert.equal(r.slide_count, 3); P.s59 = r.surum;
  assert.deepEqual((await P.kok(`select content->>'id' i, content->>'surum' s from public.presentation_slides where presentation_id = '${P59A}' order by order_index`)).map((x) => x.i + ':' + x.s), ['c:' + r.surum, 'a:null', 'b:null']);
  assert.deepEqual(ilk(await P.kok(`select title, slide_count from public.presentations where id = '${P59A}'`)), { title: 'Yeni ad', slide_count: 3 });
});

test('59B2 eski sürümle kayıt: {durum:cakisma, surum_farkli}, HİÇBİR şey değişmez (sunum, asetat, atıf, belirteç, sürüm)', async () => {
  const P = await pg59(); if (!P) return atla('59B2');
  const i0 = await durumImza(P);
  for (const [k, q] of [['sahip', P.a], ['düzenleyici', P.ed]]) { const r = fn(await kaydet(q, P59A, true, 's0', { title: 'ezmeli' }, [{ content: { id: 'z' } }])); assert.deepEqual([r.durum, r.neden], ['cakisma', 'surum_farkli'], k); }
  assert.equal(await durumImza(P), i0, 'çakışmada veri değişti'); if (await durumImza(P) !== i0) GUVENLIK.sessizUzerineYazma++;
});

test('59B3 bilinmeyen sürüm kendiliğinden kabul edilmez: p_bilinen false/null → surum_bilinmiyor; beklenen null ama hesapta sürüm var → surum_farkli (IS DISTINCT FROM)', async () => {
  const P = await pg59(); if (!P) return atla('59B3');
  const i0 = await durumImza(P);
  for (const b of [false, null]) assert.equal(fn(await kaydet(P.a, P59A, b, P.s59, {}, [{ content: { id: 'z' } }])).neden, 'surum_bilinmiyor', String(b));
  assert.equal(fn(await kaydet(P.a, P59A, true, null, {}, [{ content: { id: 'z' } }])).neden, 'surum_farkli');
  assert.equal(fn(await kaydet(P.a, P59A, true, '', {}, [{ content: { id: 'z' } }])).neden, 'surum_farkli', 'boş metin null sayılmaz');
  assert.equal(await durumImza(P), i0);
});

test('59B4 kısmi kayıt yok: ikinci asetatta geçersiz düzen (CHECK) → bütün işlem geri; ilk asetat da değişmez', async () => {
  const P = await pg59(); if (!P) return atla('59B4');
  const i0 = await durumImza(P);
  const r = await kaydet(P.a, P59A, true, P.s59, { title: 'yarım' }, [{ content: { id: 'c', yeni: 1 } }, { layout_type: 'uydurma', content: { id: 'a' } }, { content: { id: 'yeni' } }]);
  assert.equal(r.hata, '23514', JSON.stringify(r)); assert.equal(await durumImza(P), i0, 'kısmi kayıt');
  const r2 = await kaydet(P.a, P59A, true, P.s59, {}, [{ content: { id: 'c' } }, { title: 'x'.repeat(10), content: { id: 'a', b: 'x'.repeat(10) } }, { speaker_notes: 5, content: { id: 'b' } }]); assert.equal(r2.hata, '22023'); assert.equal(await durumImza(P), i0);
});

test('59B5 yinelenen ve yabancı kimlikler reddedilir (çift content.id, çift satır id, başka sunumun satırı, başka presentation_id), veri değişmez', async () => {
  const P = await pg59(); if (!P) return atla('59B5');
  const i0 = await durumImza(P), yab = ilk(await P.kok(`select id from public.presentation_slides where presentation_id = '${P59C}' limit 1`)).id, ben = ilk(await P.kok(`select id from public.presentation_slides where presentation_id = '${P59A}' limit 1`)).id;
  const kotu = [[{ content: { id: 'a' } }, { content: { id: 'a' } }], [{ id: ben, content: { id: 'a' } }, { id: ben, content: { id: 'b' } }], [{ id: yab, content: { id: 'x' } }], [{ presentation_id: P59C, content: { id: 'a' } }], [{ id: 'kimlik-degil', content: { id: 'a' } }], [{ id: '00000000-0000-4000-8000-000000000000', content: { id: 'a' } }]];
  for (const s of kotu) { const r = await kaydet(P.a, P59A, true, P.s59, {}, s); assert.equal(r.hata, '22023', JSON.stringify(s) + JSON.stringify(r)); }
  assert.equal(await durumImza(P), i0); assert.equal(ilk(await P.kok(`select content::text c from public.presentation_slides where id = '${yab}'`)).c, '{"id": "x", "surum": "sc"}', 'yabancı satır');
});

test('59B6 bozuk yük: dizi değil, nesne olmayan asetat, fazla anahtar (user_id), content.id yok/uzun, meta nesne değil, 500\'den çok asetat → 22023, yazım yok', async () => {
  const P = await pg59(); if (!P) return atla('59B6');
  const i0 = await durumImza(P), q = (m, s) => P.a('select public.presentation_save_atomic($1, true, $2, $3, $4) r', [P59A, P.s59, m, s]);
  const kotu = [['{}', '{}'], ['{}', '"x"'], ['{}', '[1]'], ['{}', '[{"user_id":"x","content":{"id":"a"}}]'], ['{}', '[{"content":{}}]'], ['{}', '[{"content":{"id":5}}]'], ['{}', JSON.stringify([{ content: { id: 'x'.repeat(101) } }])], ['{}', '[{"content":"a"}]'], ['[]', '[]'], ['{}', JSON.stringify(Array.from({ length: 501 }, (_, i) => ({ content: { id: 'k' + i } })))]];
  for (const [m, s] of kotu) assert.equal((await q(m, s)).hata, '22023', m + ' ' + s.slice(0, 60));
  assert.equal(await durumImza(P), i0);
});

test('59B7 üst bilgi beyaz listesi: user_id, share_*, shared_at, created_at, id, version istemciden alınmaz; geçersiz dil/kaynak/puan sınırlanır', async () => {
  const P = await pg59(); if (!P) return atla('59B7');
  const once = ilk(await P.kok(`select user_id, share_snapshot::text sn, shared_at::text sa, created_at::text ca from public.presentations where id = '${P59A}'`));
  const r = fn(await kaydet(P.a, P59A, true, P.s59, { id: P59C, user_id: U4, share_token: 'x'.repeat(30), shared_at: '2000-01-01', created_at: '2000-01-01', version: 99, surum: 'uydurma', language: 'de', source_type: 'hack', quality_score: 900, title: '  ' }, [{ content: { id: 'c' } }, { content: KOKEN }, { content: { id: 'b' } }]));
  assert.equal(r.durum, 'ok'); assert.notEqual(r.surum, 'uydurma'); assert.equal(r.id, P59A); P.s59 = r.surum;
  const son = ilk(await P.kok(`select user_id, share_snapshot::text sn, shared_at::text sa, created_at::text ca, language, source_type, quality_score::int q, title from public.presentations where id = '${P59A}'`));
  assert.deepEqual([son.user_id, son.sa, son.ca, son.language, son.source_type, son.q, son.title], [once.user_id, once.sa, once.ca, 'tr', 'blank', 100, 'Yeni ad']);
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59A}')`)), ESKI_TOK); assert.equal(ilk(await P.kok(`select count(*)::int n from public.presentations where id = '${P59C}' and title = 'Paylaşılmamış'`)).n, 1);
});

test('59B8 köken JSON\'u birebir: sid/pid/cid/src/iddia/kontrol/gorsel/kaynaklar kayıtta kaybolmaz; asetat sırası yüklemedeki sıra', async () => {
  const P = await pg59(); if (!P) return atla('59B8');
  const c0 = ilk(await P.kok(`select content from public.presentation_slides where presentation_id = '${P59A}' and content->>'id' = 'a'`)).content;
  const beklenen = Object.assign({}, KOKEN); assert.deepEqual(Object.assign({}, c0), beklenen, 'köken JSON değişti'); assert.equal(c0.els[0].iddia[0].kontrol.karar, 'supported');
  assert.equal(c0.els[0].iddia[0].pid, 'p1'); assert.deepEqual(c0.src, ['k1']); assert.equal(c0.gorsel.kunye, 'CC BY');
});

test('59B9 atıflar (presentation_slide_citations): kalan asetat satır kimliğini ve atfını korur, sırası değişse de; yüklemede olmayan asetat atfıyla birlikte silinir', async () => {
  const P = await pg59(); if (!P) return atla('59B9');
  const sat = async () => Object.fromEntries((await P.kok(`select content->>'id' i, id from public.presentation_slides where presentation_id = '${P59A}'`)).map((x) => [x.i, x.id]));
  const s0 = await sat(), atif = async () => (await P.kok(`select s.content->>'id' i from public.presentation_slide_citations c join public.presentation_slides s on s.id = c.slide_id order by 1`)).map((x) => x.i);
  assert.deepEqual(await atif(), ['a', 'b']);
  const r = fn(await kaydet(P.a, P59A, true, P.s59, {}, [{ content: { id: 'b' } }, { content: KOKEN }, { content: { id: 'c' } }])); assert.equal(r.durum, 'ok'); P.s59 = r.surum;
  const s1 = await sat(); assert.deepEqual([s1.a, s1.b, s1.c], [s0.a, s0.b, s0.c], 'sıra değişince satır kimliği değişti'); assert.deepEqual(await atif(), ['a', 'b'], 'atıf kayboldu');
  const r2 = fn(await kaydet(P.a, P59A, true, P.s59, {}, [{ content: KOKEN }, { content: { id: 'c' } }])); assert.equal(r2.durum, 'ok'); P.s59 = r2.surum;
  assert.deepEqual(await atif(), ['a'], 'silinen asetatın atfı cascade ile gider, kalanınki kalır'); assert.equal((await sat()).a, s0.a);
});

test('59B10 açık satır kimliğiyle eşleme: aynı content.id\'li iki asetattan doğru satır seçilir; satır kimliği korunur', async () => {
  const P = await pg59(); if (!P) return atla('59B10');
  const ids = (await P.kok(`select id, content->>'id' i from public.presentation_slides where presentation_id = '${P59A}' order by order_index`));
  const r = fn(await kaydet(P.a, P59A, true, P.s59, {}, [{ id: ids[1].id, content: { id: 'c', not: 'yer değişti' } }, { id: ids[0].id, content: KOKEN }])); assert.equal(r.durum, 'ok'); P.s59 = r.surum;
  const son = await P.kok(`select id, content->>'id' i from public.presentation_slides where presentation_id = '${P59A}' order by order_index`); assert.deepEqual(son.map((x) => x.id), [ids[1].id, ids[0].id]);
  const r2 = fn(await kaydet(P.a, P59A, true, P.s59, {}, [{ content: KOKEN }, { content: { id: 'c' } }])); P.s59 = r2.surum;
});

test('59B11 düzenleyici RPC ile kaydeder; kaynak bağı (source_id) ve paylaşımı değiştiremez; kayıt sürümü ilerletir', async () => {
  const P = await pg59(); if (!P) return atla('59B11');
  const r = fn(await kaydet(P.ed, P59A, true, P.s59, { source_id: P59C, title: 'Düzenleyici' }, [{ content: KOKEN }, { content: { id: 'c', ed: 1 } }])); assert.equal(r.durum, 'ok', JSON.stringify(r)); assert.notEqual(r.surum, P.s59); P.s59 = r.surum;
  assert.deepEqual(ilk(await P.kok(`select source_id, title, user_id from public.presentations where id = '${P59A}'`)), { source_id: null, title: 'Düzenleyici', user_id: U1 });
});

test('59B12 inceleyici, yabancı, misafir ve anon kaydedemez (42501); veri değişmez', async () => {
  const P = await pg59(); if (!P) return atla('59B12');
  const i0 = await durumImza(P);
  for (const [k, q] of [['inceleyici', P.rev], ['yabancı', P.yab], ['misafir', P.mis], ['anon', P.an]]) { const r = await kaydet(q, P59A, true, P.s59, { title: k }, [{ content: { id: k } }]); assert.equal(r.hata, '42501', k + JSON.stringify(r)); if (!r.hata) GUVENLIK.inceleyiciYazdi++; }
  for (const [k, q] of [['misafir', P.mis], ['anon', P.an]]) assert.equal((await kaydet(q, null, true, null, {}, [{ content: { id: 'y' } }])).hata, '42501', k + ' yeni deste');
  assert.equal(await durumImza(P), i0);
});

test('59B13 yeni deste (p_presentation null): sahibi çağıran, sürüm sunucudan; boş deste sürümsüz; sonraki kayıt sürüm ister', async () => {
  const P = await pg59(); if (!P) return atla('59B13');
  const r = fn(await kaydet(P.yab, null, false, null, { title: 'Yabancının', user_id: U1 }, [{ content: { id: 'q' } }])); assert.equal(r.durum, 'ok');
  assert.deepEqual(ilk(await P.kok(`select user_id, title, slide_count from public.presentations where id = $1`, [r.id])), { user_id: U4, title: 'Yabancının', slide_count: 1 });
  assert.equal(await surumOf(P, r.id), r.surum);
  assert.equal(fn(await kaydet(P.yab, r.id, true, 'baska', {}, [])).durum, 'cakisma');
  const b = fn(await kaydet(P.yab, r.id, true, r.surum, {}, [])); assert.deepEqual([b.durum, b.surum, b.slide_count], ['ok', null, 0]); assert.equal((await P.kok(`select count(*)::int n from public.presentation_slides where presentation_id = $1`, [r.id]))[0].n, 0);
  assert.equal(fn(await kaydet(P.yab, r.id, true, null, {}, [{ content: { id: 'q' } }])).durum, 'ok', 'boş destede beklenen null = hesaptaki null');
  assert.equal((await kaydet(P.ed, r.id, true, null, {}, [])).hata, '42501', 'başkasının destesi');
});

test('59B14 düzenleyici doğrudan REST ile asetat/sunum yazamaz, yalnız okur; sahip doğrudan politikaları eski istemci için duruyor', async () => {
  const P = await pg59(); if (!P) return atla('59B14');
  const i0 = await durumImza(P);
  const r = [await P.ed(`update public.presentation_slides set content = '{"id":"a"}' where presentation_id = '${P59A}' returning 1`), await P.ed(`insert into public.presentation_slides (presentation_id, order_index, content) values ('${P59A}', 9, '{"id":"q"}') returning 1`), await P.ed(`delete from public.presentation_slides where presentation_id = '${P59A}' returning 1`), await P.ed(`update public.presentations set title = 'x' where id = '${P59A}' returning 1`)];
  assert.equal(r.filter((x) => x.rows && x.rows.length).length, 0, JSON.stringify(r)); assert.equal(await durumImza(P), i0);
  assert.equal((await P.ed(`select id from public.presentation_slides where presentation_id = '${P59A}'`)).rows.length, 2, 'düzenleyici okur');
  const pol = (await P.kok(`select policyname p, cmd from pg_policies where tablename in ('presentations', 'presentation_slides') and policyname like '%editor%' order by 1`)).map((x) => x.p + ':' + x.cmd);
  assert.deepEqual(pol, ['presentation_slides_editor_select:SELECT', 'presentations_select_editor:SELECT']);
});

test('59B15 erişimi kesilen düzenleyici kaydedemez; rol kilitten önce ve sonra sınanır (kaynak)', async () => {
  const P = await pg59(); if (!P) return atla('59B15');
  assert.equal(fn(await P.a(`select public.review_link_revoke('${P.le.id}')`)), true);
  const i0 = await durumImza(P); assert.equal((await kaydet(P.ed, P59A, true, P.s59, {}, [{ content: KOKEN }])).hata, '42501'); assert.equal(await durumImza(P), i0);
  const f = MIGB.slice(MIGB.indexOf('create or replace function public.presentation_save_atomic'));
  const [r1, kilit, r2, oku, yaz] = ['public.sunum_rol(p_presentation), \'\') not in', 'for update;', 'v_rol := public.sunum_rol(p_presentation);', "select content->>'surum' into v_cur", 'update public.presentation_slides set'].map((x) => f.indexOf(x));
  assert.ok(r1 > 0 && r1 < kilit && kilit < r2 && r2 < oku && oku < yaz, [r1, kilit, r2, oku, yaz].join(','));
});

test('59B16 kayıt ile sürüm denetimi arasında istek/işlem sınırı yok: tek plpgsql işlevi, içinde commit/dblink yok; istemci push tek RPC çağırır, asetatlara doğrudan yazmaz', async () => {
  const f = MIGB.slice(MIGB.indexOf('create or replace function public.presentation_save_atomic'), MIGB.indexOf('end $$;', MIGB.indexOf('create or replace function public.presentation_save_atomic')));
  assert.ok(f.length > 2000); assert.equal(/\bcommit\b|\brollback\b|dblink|pg_background/i.test(f), false);
  const push = ink.slice(ink.indexOf('    push: async function (d) {'), ink.indexOf('\n    fetchDeck: async function'));
  assert.ok(push.length > 500, 'push bulunamadı'); assert.deepEqual([...push.matchAll(/\.rpc\('([a-z_]+)'/g)].map((m) => m[1]), ['presentation_save_atomic'], 'push tek RPC');
  assert.equal(/from\('presentation_slides'\)|from\('presentations'\)\.(insert|update|delete)/.test(push), false, 'push doğrudan yazmamalı');
});

test('59B17 istemci sonucu: m.surum ve kirli durum yalnız başarıda değişir; hata → yerel iş ve kirli durum kalır, kendiliğinden yeniden deneme yok; çakışma → ibCakisma', async () => {
  const push = ink.slice(ink.indexOf('    push: async function (d) {'), ink.indexOf('\n    fetchDeck: async function'));
  const ok = push.indexOf("durum === 'ok'"), su = push.indexOf('m.surum = '); assert.ok(ok > 0 && su > ok, 'm.surum yalnız başarıdan sonra');
  assert.equal((push.match(/m\.surum = /g) || []).length, 1, 'm.surum tek yerde'); assert.ok(push.includes("'cakisma'") && /ibCakisma\(/.test(push), 'çakışma kopyası');
  assert.ok(/#59/.test(push));
});

test('59B18 belirteç istemcide yalnız sahip RPC\'lerinden: presentations.share_token okunmaz/yazılmaz; belirteci istemci üretmez (newToken yok)', async () => {
  assert.equal(/share_token/.test(ink.replace(/\/\*[\s\S]*?\*\//g, '')), false, 'istemci share_token sütununa dokunmamalı');
  assert.equal(/newToken/.test(ink), false);
  for (const f of ['presentation_share_get', 'presentation_share_set', 'presentation_share_revoke']) assert.ok(ink.includes("rpc('" + f + "'"), f);
});

/* 59C: yarış. PGlite tek bağlantılıdır, iki işlem gerçekten aynı anda koşamaz: yarış SIRALI kanıtlanır (aynı sürümü
   bilen iki kayıt art arda) ve FOR UPDATE + sürüm okuma + yazım sırası kaynaktan doğrulanır (59B15). Dağıtık eşzamanlılık
   koruması bu testle kanıtlanmış SAYILMAZ; gerçek Postgres'te iki bağlantılı test ayrıca gerekir. */
test('59C1 aynı sürümü bilen iki kayıt: en çok biri başarılı; ikincisi çakışma ve veriyi değiştirmez; son içerik ilk kaydınki', async () => {
  const P = await pg59(); if (!P) return atla('59C1');
  const s = await surumOf(P, P59A), A = [{ content: KOKEN }, { content: { id: 'c', yazan: 'A' } }], B = [{ content: { id: 'b', yazan: 'B' } }];
  const ra = fn(await kaydet(P.a, P59A, true, s, { title: 'A' }, A)); const i1 = await durumImza(P);
  const rb = fn(await kaydet(P.a, P59A, true, s, { title: 'B' }, B));
  const basari = [ra, rb].filter((x) => x.durum === 'ok').length; assert.equal(basari, 1, JSON.stringify([ra, rb])); assert.equal(rb.neden, 'surum_farkli');
  assert.equal(await durumImza(P), i1, 'ikinci kayıt veriyi değiştirdi'); if (basari > 1) GUVENLIK.sessizUzerineYazma++;
  assert.equal(ilk(await P.kok(`select title from public.presentations where id = '${P59A}'`)).title, 'A'); P.s59 = ra.surum;
});

test('59C2 üç cihaz aynı tabandan: yalnız ilki yazar; geri kalanlar en son sürümü yükleyip yeniden kaydedince yazar (kayıp güncelleme yok)', async () => {
  const P = await pg59(); if (!P) return atla('59C2');
  const yeni = fn(await kaydet(P.yab, null, true, null, {}, [{ content: { id: 'k' } }])), s0 = yeni.surum, sonuc = [];
  for (const ad of ['bir', 'iki', 'uc']) sonuc.push(fn(await kaydet(P.yab, yeni.id, true, s0, {}, [{ content: { id: 'k', yazan: ad } }])).durum);
  assert.deepEqual(sonuc, ['ok', 'cakisma', 'cakisma']);
  let s = await surumOf(P, yeni.id); for (const ad of ['iki', 'uc']) { const r = fn(await kaydet(P.yab, yeni.id, true, s, {}, [{ content: { id: 'k', yazan: ad, onceki: true } }])); assert.equal(r.durum, 'ok'); s = r.surum; }
  assert.equal(ilk(await P.kok(`select content->>'yazan' y from public.presentation_slides where presentation_id = $1`, [yeni.id])).y, 'uc');
});

/* 59D: geriye uyum */
test('59D1 get_shared_presentation çıktısı canlıdaki eski işlevle birebir (aynı satır, iki işlev); izleyici sayfası aynı RPC\'yi çağırır', async () => {
  const P = await pg59(); if (!P) return atla('59D1');
  assert.deepEqual(Object.keys(P.once).sort(), ['language', 'shared_at', 'slides', 'title']);
  const izle = read('izle.html') + (fs.existsSync(path.join(ROOT, 'js/izle.js')) ? read('js/izle.js') : ''); assert.ok(/get_shared_presentation/.test(izle), 'izleyici aynı RPC');
  assert.equal(/share_token/.test(izle), false);
});

test('59D2 #58 öncesi deste (asetatta surum yok): beklenen null ile kaydedilir; sürümsüz eski meta (surum anahtarı yok) çakışma kopyasına gider, sessizce ezilmez', async () => {
  const P = await pg59(); if (!P) return atla('59D2');
  const e = tek(await P.a(`insert into public.presentations (user_id, title) values ('${U1}', 'Eski deste') returning id`)).id; await P.a(`insert into public.presentation_slides (presentation_id, order_index, content) values ('${e}', 0, '{"id":"o"}')`);
  assert.equal(fn(await kaydet(P.a, e, false, null, {}, [{ content: { id: 'o' } }])).neden, 'surum_bilinmiyor');
  assert.equal(fn(await kaydet(P.a, e, true, null, {}, [{ content: { id: 'o', x: 1 } }])).durum, 'ok');
});

test('59D3 migration yeniden koşulabilir (idempotent), veri silmez: ikinci koşuda belirteç, asetat, atıf ve sürümler aynı', async () => {
  const P = await pg59(); if (!P) return atla('59D3');
  const i0 = await durumImza(P);
  await P.db.exec(MIGB); assert.equal(await durumImza(P), i0, 'ikinci koşu veriyi değiştirdi');
  assert.equal(fn(await P.a(`select public.presentation_share_get('${P59A}')`)), ESKI_TOK);
  assert.equal(/\bdrop table\b|\btruncate\b|delete from public\.presentations\b|drop column/i.test(MIGB.replace(/^--.*$/gm, '')), false, 'veri silen ifade');
});

/* ---------- C–E: başsız Chrome ---------- */
const STRIPS = [{ k: 'cover', t: 'Yerel Enerji', b: [] },
  { k: 'list', t: 'Gelir artışı', b: ['Gelir 2024 yılında %12 arttı [1].', 'Gider düşmedi çünkü maliyet arttı.'] },
  { k: 'list', t: 'Şebeke dengesi', b: ['Fotovoltaik paneller gündüz üretir.', 'Depolama akşam talebini karşılar.'] },
  { k: 'list', t: 'Maliyet', b: ['Kurulum maliyeti 3 yılda geri döner.', 'Bakım gideri düşüktür.'] },
  { k: 'end', t: 'Teşekkürler', b: [] }];
const STRIPS_EN = [{ k: 'cover', t: 'Local Energy', b: [] }, { k: 'list', t: 'Revenue growth', b: ['Revenue rose 12% in 2024 [1].', 'Costs did not fall.'] }, { k: 'list', t: 'Grid balance', b: ['Panels produce by day.', 'Storage covers evening demand.'] }, { k: 'end', t: 'Thanks', b: [] }];
const PM = (en) => ({ title: 'P', sub: 't', lang: en ? 'en' : 'tr', source: 'topic', sourceId: null, cited: [{ id: 1, title: 'TÜİK', url: 'https://www.tuik.gov.tr/a', site: 'tuik.gov.tr', date: '2024', parca: [{ pid: 'p1', metin: en ? 'Revenue rose 12% in 2024.' : 'Gelir 2024 yılında %12 arttı.', tur: 'pasaj' }] }], sources: [] });
const TOHUM = (en) => `window.__inv = [];
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__inv.push(name + ':' + (b.action || 'research')); if (b.action === 'critique') return Promise.resolve({ data: { version: 11, quality: { score: 81, issues: [], pass: true } } }); return Promise.resolve({ data: { durum: 'kapali' } }); };
  ${en ? "localStorage.setItem('acadexUILang', 'en'); window.AX_EN = { t: { 'Kaynak': 'Source' } };" : ''}
  var c = window.supabaseClient, ayar = function (o) { return c.rpc('__ayar', o); }; await ayar({ rol: 'editor', acik: null, hataKod: null });
  await sakin(); d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(en ? STRIPS_EN : STRIPS)}, ${JSON.stringify(PM(en))}); S.bas('new'); await sakin(); await dur(3000);
  var P = S.p12(), D = function () { return S.deck(); }, J = function (x) { return JSON.stringify(x); };
  window.__hata = []; var ce = console.error; console.error = function () { window.__hata.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 200)); return ce.apply(console, arguments); };
  window.addEventListener('error', function (e) { window.__hata.push('onerror ' + (e.message || '')); }); window.addEventListener('unhandledrejection', function (e) { window.__hata.push('unhandled ' + String(e.reason && e.reason.message || e.reason)); });
  var ul = function (i) { return D().slides[i].els.filter(function (e) { return /^(ul|t)$/.test(e.type) && !e.muted && String(e.text || '').trim().length > 8; })[0]; }, hd = function (i) { return D().slides[i].els.filter(function (e) { return e.type === 'h'; })[0]; };
  var surumSay = async function () { var r = await c.from('presentation_versions').select('id').eq('presentation_id', D().dbId); return (r.data || []).length; };
  R.dbId = !!D().dbId; var inv0 = window.__inv.length;`;

const BIRIM = TOHUM(false) + `
  /* kanıt kontrolü işaretli iki iddia: biri metni değişecek öğede, biri değişmeyecek */
  [1, 2].forEach(function (i) { var e = ul(i); e.iddia = (e.iddia || []).concat([{ cid: 'cx' + i, text: e.text.split('\\n')[0], h: 'hx' + i, tur: 'madde', durum: 'unverified', kanit: [], kontrol: { karar: 'supported', t: 1 } }]); });
  P.renderAll(); S.dirty(); await dur(1500);
  /* her tuşta sürüm yok */
  R.oto0 = { liste: P.svListe(D()).length, hesap: await surumSay() }; ul(3).text += ' Ek.'; P.renderAll(); S.dirty(); await dur(1500); ul(3).text += ' Bir daha.'; S.dirty(); await dur(1500);
  R.oto1 = { liste: P.svListe(D()).length, hesap: await surumSay() };
  R.imza = { ayni: P.svSnap(D()).imza === P.svSnap(D()).imza, notGirer: J(P.svSnap(D()).deste.slides).indexOf('"notes"') };
  /* elle kayıt */
  var k1 = await P.svKaydet('  Sürüm   bir  ', 'ilk taslak'), V1 = k1.v; R.k1 = { ok: k1.ok, bulut: k1.bulut, no: V1.no, ad: V1.ad, oto: V1.oto, db: !!V1.dbId };
  var eskiMetin = ul(1).text; ul(1).text = 'Gelir değişti.'; P.renderAll(); S.dirty(); await dur(1200);
  var k2 = await P.svKaydet('x'.repeat(100), ''); R.k2 = { no: k2.v.no, adUz: k2.v.ad.length, imzaFarkli: k2.v.imza !== V1.imza };
  var bosAd = await P.svKaydet('   ', ''); R.bosAd = bosAd.v.ad;
  R.hesap = (await c.from('presentation_versions').select('version_no,reason,name,created_by,signature').eq('presentation_id', D().dbId).order('version_no', { ascending: true })).data;
  R.bulut = (await P.svBulut(D())).map(function (v) { return v.no; });
  /* karşılaştırma */
  var A = P.svSnap(D()).deste, K = function (f) { var B = JSON.parse(J(A)); f(B); return P.svFark(A, B); };
  R.fark = { ayni: K(function () {}).ayni, ekle: K(function (B) { B.slides.push({ id: 'yeni', els: [] }); }).eklenen, sil: K(function (B) { B.slides.splice(2, 1); }).silinen,
    baslik: K(function (B) { B.slides[1].els.filter(function (e) { return e.type === 'h'; })[0].text = 'Başka'; }), metin: K(function (B) { B.slides[2].els.filter(function (e) { return /^(ul|t)$/.test(e.type) && !e.muted && String(e.text || '').trim().length > 8; })[0].text = 'Başka'; }).metin,
    sira: K(function (B) { var x = B.slides[2]; B.slides[2] = B.slides[3]; B.slides[3] = x; }).sira, kaynak: K(function (B) { B.kaynaklar = (A.kaynaklar || []).concat([{ sid: 'z' }]); }).kaynak,
    iddia: K(function (B) { var x = B.slides[3].els.filter(function (e) { return /^(ul|t)$/.test(e.type) && !e.muted && String(e.text || '').trim().length > 8; })[0]; x.iddia = (x.iddia || []).concat([{ cid: 'n' }]); }).iddia, tema: K(function (B) { B.tema = { id: 'baska' }; }).tema, marka: K(function (B) { B.marka = { ad: 'Acme' }; }).marka };
  R.fark.baslik = { b: R.fark.baslik.baslik, m: R.fark.baslik.metin };
  /* geri yükleme */
  ul(3).text += ' Geri öncesi.'; P.renderAll(); S.dirty(); await dur(1200); var once = J(D().slides), u0 = P.undoN(), L0 = P.svListe(D()).length;
  var g = P.svGeriYukle(V1), idd = function (i) { return (ul(i).iddia || []).filter(function (r) { return r.cid === 'cx' + i; })[0] || {}; };
  R.g = { ok: g.ok, metin: ul(1).text === eskiMetin, k1: !!idd(1).kontrol, k2: !!idd(2).kontrol, undo: P.undoN() - u0, yeniSurum: P.svListe(D()).length - L0, otoAd: P.svListe(D()).slice(-1)[0].ad, oto: P.svListe(D()).slice(-1)[0].oto };
  P.undo(); await bekle(200); R.g.geri = J(D().slides) === once;
  P.uygulaHata(1); var s1 = J(D().slides), u1 = P.undoN(), gh = P.svGeriYukle(V1); R.gh = { ok: gh.ok, ayni: J(D().slides) === s1, undo: P.undoN() - u1 };
  var s2 = J(D().slides); R.bozuk = [P.svGeriYukle({ snapshot: { deste: { slides: 'x' } } }).hata, P.svGeriYukle(null).hata, P.svGeriYukle({ snapshot: { deste: { slides: [{ id: 'a' }] } } }).hata, J(D().slides) === s2];
  /* otomatik sürüm: aynı hâl ikinci kez alınmaz, en çok 3 otomatik, elle olanlar kalır */
  var o1 = P.svOtomatik('a'), o2 = P.svOtomatik('b'); R.otoAyni = o1.id === o2.id;
  for (var oi = 0; oi < 5; oi++) { ul(3).text += ' ' + oi; P.svOtomatik('t' + oi); }
  R.otoSay = P.svListe(D()).filter(function (v) { return v.oto; }).length; R.elleSay = P.svListe(D()).filter(function (v) { return !v.oto; }).length;
  /* bağlantı */
  var bk = await P.ibBaglantiKur('reviewer', V1.dbId, 99, false), be = await P.ibBaglantiKur('editor', null, -5, true), bv = await P.ibBaglantiKur('reviewer', V1.dbId, 0, false);
  R.bk = { ok: bk.ok && bv.ok, url: /#inceleme=[0-9a-f]{48}$/.test(bk.url) && bk.url.indexOf('?') < 0,      /* #65: parça; HTTP isteğine giren sorgu yok */ be: be.ok, ortak: S.store.meta(D().id).ortak };
  await ayar({ hataKod: '42501' }); R.byetki = (await P.ibBaglantiKur('reviewer', V1.dbId, 7)).hata; await ayar({ hataKod: '22023' }); R.bgec = (await P.ibBaglantiKur('reviewer', V1.dbId, 7)).hata; await ayar({ hataKod: null });
  var cu = window.currentUser; window.currentUser = { id: 'u-capraz', is_anonymous: true }; var nR = window.__rpcSay;
  R.mis = [(await P.ibBaglantiKur('reviewer', V1.dbId, 7)).hata, (await P.ibYorumYaz(D().dbId, { body: 'x' })).hata, (await P.ibGeriAl(bk.id)).hata, (await P.ibCoz(bk.id, true)).hata]; window.currentUser = cu;
  var db0 = D().dbId; D().dbId = null; R.kayitsiz = (await P.ibBaglantiKur('reviewer', null, 7)).hata; D().dbId = db0;
  R.liste = [(await P.ibListe(D())).ok, P.IB.baglanti.length]; R.geriAl = (await P.ibGeriAl(bk.id)).ok; await P.ibListe(D()); R.geriAlindi = !!P.IB.baglanti.filter(function (l) { return l.id === bk.id; })[0].revoked_at;
  /* yorum metne dokunmaz */
  var t0 = J(D().slides), s = D().slides[1];
  R.y = [(await P.ibYorumYaz(D().dbId, { body: '  Bu cümle net değil.  ', slide_id: s.id, element_id: ul(1).id, version_id: V1.dbId })).ok, (await P.ibYorumYaz(D().dbId, { body: 'Genel', version_id: 'bozuk' })).ok, (await P.ibYorumYaz(D().dbId, { body: '   ' })).hata, (await P.ibYorumYaz(D().dbId, { body: 'u'.repeat(2500), slide_id: s.id })).ok];
  await P.ibYorumlar(D().dbId); R.yorum = P.IB.yorum.map(function (y) { return [y.scope, y.body.length, !!y.version_id, y.slide_id === s.id, y.element_id === ul(1).id]; });
  R.coz = (await P.ibCoz(P.IB.yorum[0].id, true)).ok; await P.ibYorumlar(D().dbId); R.cozuldu = !!P.IB.yorum[0].resolved_at; R.yorumAyni = J(D().slides) === t0;
  /* erişim: rol sunucudan; kesilince hesaptan çekilmez */
  await ayar({ rol: null }); var m = { id: 'yok', dbId: 'd', ortak: 'editor', remote: 1 }; R.er0 = [await P.ibErisim(m), m.dbId, m.ortak, (d.querySelector('[data-toast-t]') || {}).textContent || ''];
  await ayar({ rol: 'editor' }); R.er1 = await P.ibErisim({ id: 'yok2', dbId: 'd', ortak: 'editor' }); R.er2 = await P.ibErisim({ id: 'yok3', dbId: 'd', ortak: 'owner' });
  /* çakışma: içerik sürümü aynıysa yazılır, farklıysa çakışma kopyası (ikisi de kalır) */
  /* #59: çakışmayı sunucu söyler (presentation_save_atomic); bilinen sürümle kayıt kopya üretmez */
  var mm = S.store.meta(D().id), dbO = D().dbId, kopSay = function () { return S.store.list.filter(function (x) { return /çakışma kopyası/.test(x.title || ''); }).length; }; mm.ortak = 'editor';
  ul(2).text += ' Aynı sürüm.'; P.renderAll(); S.dirty(); await dur(2000); R.cak0 = [kopSay(), D().dbId === dbO, !S.store.meta(D().id).bekleyen];
  var uzak = async function () { var r = await c.from('presentation_slides').select('content').eq('presentation_id', dbO); return J((r.data || []).map(function (x) { var y = Object.assign({}, x.content); delete y.surum; return y; })); };
  var u0s = await uzak(), idO = D().id; mm.surum = 'eski-surum'; ul(1).text = 'Çakışan yerel değişiklik.'; P.renderAll(); S.dirty(); await dur(2500);
  var kop = S.store.list.filter(function (x) { return /çakışma kopyası/.test(x.title || ''); })[0];
  var u1s = await uzak(), ta = d.querySelector('[data-toast-a]'); R.cak = { uzakAyni: u1s === u0s && u1s.indexOf('Çakışan yerel') < 0, kopya: !!kop, kopyaDb: kop ? kop.dbId !== dbO : false, kopyaMetin: kop ? (localStorage.getItem(S.store.k('d.' + kop.id)) || '').indexOf('Çakışan yerel değişiklik.') >= 0 : false,
    not: (d.querySelector('[data-toast-t]') || {}).textContent || '', href: ta ? ta.getAttribute('href') : '', dugme: ta ? ta.textContent : '' };
  await dur(1500); R.cak.acilan = !!kop && D().id === kop.id && J(D().slides).indexOf('Çakışan yerel') >= 0;      /* yereli kopya olarak tut */
  if (ta && ta.getAttribute('href') === '#sx-cakisma') { ta.click(); await dur(2500); }      /* en son sürümü yükle */
  R.cak.son = D().id === idO && D().dbId === dbO && J(D().slides).indexOf('Çakışan yerel') < 0; R.cak.uzakSon = (await uzak()) === u0s;
  /* inceleyici görünümü: belirteç adres çubuğundan silinir, salt okunur, yorum yazılır, deste değişmez */
  var sn = P.svSnap(D()); sn.deste.slides.forEach(function (x) { delete x.notes; });
  await ayar({ acik: { presentation_id: D().dbId, role: 'reviewer', link_role: 'reviewer', title: 'P', notlar: false, version: { id: V1.dbId, version_no: 1, name: 'Sürüm bir', snapshot: sn } } });
  history.replaceState(null, '', location.pathname + '?x=1&inceleme=' + 'ab'.repeat(24)); var tb = J(D().slides), ny = P.IB.yorum.length;
  await P.ibBoot(); await bekle(800); var ib = d.querySelector('[data-ib-sahne]'), dl = ib && ib.closest('dialog');
  R.boot = { url: location.search, acik: !!(dl && dl.open), sahne: ib ? ib.textContent.slice(0, 200) : '', coz: dl ? dl.querySelectorAll('[data-ib-coz]').length : -1, no: dl ? dl.querySelector('[data-ib-no]').textContent : '', rol: dl ? dl.querySelector('.sxd-sub').textContent : '' };
  if (dl) { dl.querySelector('[data-ib-as="1"]').click(); await bekle(500); R.boot.no2 = dl.querySelector('[data-ib-no]').textContent; dl.querySelector('[data-ib-metin]').value = 'İnceleyici notu'; dl.querySelector('[data-ib-yaz]').click(); await bekle(800); }
  await P.ibYorumlar(D().dbId); var son = P.IB.yorum[P.IB.yorum.length - 1]; R.boot.yorum = [P.IB.yorum.length - ny, son.body, son.version_id === V1.dbId, son.slide_id === D().slides[1].id]; R.boot.deste = J(D().slides) === tb;
  R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;
`;

/* geçersiz biçimli belirteç: sunucuya gitmez, adresten silinir */
const BOOT2 = TOHUM(false) + `
  history.replaceState(null, '', location.pathname + '?inceleme=ZZZ' + '&y=2'); await P.ibBoot(); await bekle(500);
  R.url = location.search; R.toast = (d.querySelector('[data-toast-t]') || {}).textContent || ''; R.dlg = !!d.querySelector('[data-ib-sahne]'); R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;
`;
/* geri alınmış/süresi dolmuş bağlantı: sunucu "gecersiz" der, görünüm açılmaz */
const BOOT3 = TOHUM(false) + `
  await ayar({ acik: null }); history.replaceState(null, '', location.pathname + '?inceleme=' + 'cd'.repeat(24)); await P.ibBoot(); await bekle(500);
  R.url = location.search; R.toast = (d.querySelector('[data-toast-t]') || {}).textContent || ''; R.dlg = !!d.querySelector('[data-ib-sahne]'); R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;
`;

const pqOlc = `var olc = function () { var D0 = d.querySelector('dialog.pq-dlg'), r = D0.getBoundingClientRect();
    return { en: innerWidth, acik: D0.open, sol: Math.round(r.left), sag: Math.round(r.right), dYatay: D0.scrollWidth - D0.clientWidth,
      tasan: Array.prototype.filter.call(D0.querySelectorAll('*'), function (x) { var b = x.getBoundingClientRect(); return b.width && x.offsetParent !== null && (b.right > r.right + 1 || b.left < r.left - 1); }).map(function (x) { return x.tagName + '.' + x.className; }).slice(0, 5) }; };`;

const E2E = (en) => TOHUM(en) + pqOlc + `
  window.confirm = function () { return true; };
  var Q = function (s) { return d.querySelector('dialog.pq-dlg ' + s); }, QA = function (s) { return d.querySelectorAll('dialog.pq-dlg ' + s); }, tik = async function (s) { var b = Q(s); if (!b) throw new Error('yok: ' + s); b.click(); await bekle(500); }, dur0 = function () { return Q('[data-pq-dur]').textContent; };
  d.querySelector('[data-pq-ac]').click(); await bekle(300); await tik('[data-pq-tab="sv"]'); R.olc0 = olc(); R.bos = !!Q('[data-sv-bos]'); R.giris = Q('[role="tabpanel"]').textContent.slice(0, 300);
  Q('[data-sv-ad]').value = 'Taslak 1'; await tik('[data-sv-kaydet]'); R.kay = { li: QA('[data-sv-liste] > li').length, dur: dur0(), metin: Q('[data-sv-liste]').textContent };
  var eski = ul(1).text; ul(1).text = 'Yeni metin satırı.'; P.renderAll();
  await tik('[data-sv-karsi="0"]'); var fk = Q('[data-sv-fark]'); R.fark = { n: fk ? fk.getAttribute('data-sv-fark') : null, metin: fk ? fk.textContent : '' };
  var s0 = J(D().slides); await tik('[data-sv-geri="0"]'); R.geri = { metin: ul(1).text === eski, dur: dur0(), li: QA('[data-sv-liste] > li').length, oto: Q('[data-sv-liste]').textContent };
  d.querySelector('[data-undo]').click(); await bekle(400); R.geriAl = J(D().slides) === s0;
  /* inceleme bağlantısı: sürümsüz inceleyici reddedilir; sürüme bağlı bağlantı; geri al */
  await tik('[data-pq-tab="sv"]'); Q('[data-ib-rol-sec]').value = 'reviewer'; Q('[data-ib-surum]').value = ''; await tik('[data-ib-kur]'); R.surumsuz = { dur: dur0(), link: !!Q('[data-ib-url]') };
  var op = Array.prototype.filter.call(QA('[data-ib-surum] option'), function (o) { return o.value; }); R.surumSecenek = op.length; Q('[data-ib-surum]').value = op[0] ? op[0].value : '';
  await tik('[data-ib-kur]'); var iu = Q('[data-ib-url] input'); R.link = { url: iu ? iu.value : '', li: QA('[data-ib-baglantilar] > li').length, dur: dur0() }; R.olc1 = olc();
  await tik('[data-ib-geri]'); R.iptal = { coz: QA('[data-ib-baglantilar] > li.coz').length, buton: QA('[data-ib-geri]').length, url: !!Q('[data-ib-url]'), dur: dur0() };
  /* yeni sunum olarak aç: eski deste değişmez */
  var idEski = D().id, mEski = S.store.meta(idEski), metinEski = ul(1).text, li = Array.prototype.filter.call(QA('[data-sv-liste] > li'), function (x) { return /Taslak 1/.test(x.textContent); })[0];
  li.querySelector('[data-sv-yeni]').click(); await bekle(800);
  var yerel = JSON.parse(localStorage.getItem(S.store.k('d.' + idEski)) || '{}'); R.yeni = { farkli: D().id !== idEski, baslik: /Taslak 1/.test(D().title), dur: dur0(), eskiMetin: (yerel.slides || [])[1] && yerel.slides[1].els.filter(function (e) { return /^(ul|t)$/.test(e.type) && !e.muted && String(e.text || '').trim().length > 8; })[0].text === metinEski, eskiListede: S.store.list.some(function (x) { return x.id === idEski; }), kontrol: J(D().slides).indexOf('"kontrol"') };
  R.olc2 = olc(); R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;
`;

const VT = '--virtual-time-budget=600000';
let KROM = null;
const krom = () => KROM || (KROM = (async () => {
  if (!CHROME) return null;
  const H = yeniSunucu(), ST = { rol: 'editor', acik: null, hataKod: null }, simdi = () => new Date().toISOString();
  const hataV = (code) => ({ data: null, error: { code, message: code === '42501' ? 'yetki' : 'gecersiz' } });
  /* sahte RPC: yetki burada sınanmaz (B bölümü); yalnız istemci yolunu besler */
  H.AYAR.rpc = {
    __ayar: (a) => { Object.assign(ST, a); return { data: true, error: null }; },
    sunum_rol: () => ({ data: ST.rol, error: null }),
    review_link_create: (a, DB) => {
      if (ST.hataKod) return hataV(ST.hataKod); if (!(a.p_days >= 1 && a.p_days <= 30) || !['reviewer', 'editor'].includes(a.p_role)) return hataV('22023');
      const token = crypto.randomBytes(24).toString('hex'), l = { id: crypto.randomUUID(), presentation_id: a.p_presentation, role: a.p_role, version_id: a.p_version, notlar: !!a.p_notlar, expires_at: new Date(Date.now() + a.p_days * 864e5).toISOString(), revoked_at: null, created_at: simdi(), token_hash: crypto.createHash('sha256').update(token).digest('hex') };
      DB.presentation_review_links.push(l); return { data: { id: l.id, token, expires_at: l.expires_at }, error: null };
    },
    review_link_revoke: (a, DB) => { const l = DB.presentation_review_links.find((x) => x.id === a.p_link); if (!l) return hataV('42501'); l.revoked_at = l.revoked_at || simdi(); DB.presentation_members = DB.presentation_members.filter((m) => m.link_id !== a.p_link); return { data: true, error: null }; },
    review_open: () => (ST.acik ? { data: ST.acik, error: null } : hataV('22023')),
    comment_resolve: (a, DB) => { const y = DB.presentation_comments.find((x) => x.id === a.p_id); if (!y) return hataV('42501'); y.resolved_at = a.p_cozuldu ? simdi() : null; return { data: true, error: null }; },
  };
  await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); const port = H.srv.address().port;
  const { sayfa, kos, temizle } = duzenek();
  const rpcLog = (n0) => H.LOG.slice(n0).filter((x) => x.rpc && x.rpc !== '__ayar');
  try {
    let n0 = H.LOG.length; const out = { B: await kos('sv-birim.html', 'sv-b', sayfa('ok', port, 0, BIRIM), ['--window-size=1440,900', VT]), E: {} };
    out.B.rpc = rpcLog(n0); out.B.DB = JSON.parse(JSON.stringify({ v: H.DB.presentation_versions.length, c: H.DB.presentation_comments.map((y) => y.body) }));
    for (const [ad, g] of [['b2', BOOT2], ['b3', BOOT3]]) { n0 = H.LOG.length; out[ad] = await kos('sv-' + ad + '.html', 'sv-' + ad, sayfa('ok', port, 0, g), ['--window-size=1440,900', VT]); out[ad].rpc = rpcLog(n0); }
    for (const [ad, en, w] of [['1440', false, 1440], ['1024', false, 1024], ['390', false, 390], ['en', true, 1440]]) { n0 = H.LOG.length; out.E[ad] = await kos('sv-e2e-' + ad + '.html', 'sv-e' + ad, sayfa('ok', port, 0, E2E(en)), ['--window-size=' + w + ',900', VT]); out.E[ad].rpc = rpcLog(n0); }
    return out;
  } finally { H.srv.close(); temizle(); }
})());
const yok = (ad) => console.log('  ATLANDI  ' + ad + ': Chrome bulunamadı. Bu test GEÇTİ sayılmadı.');
const temiz = (R, ad) => { assert.equal(R.hata, undefined, ad + ' sayfa hatası: ' + R.hata); const fq = R.inv.filter((x) => x === 'sunum-research:final_qa').length; assert.ok(fq <= 1, ad + ' #74 son QA en çok bir kez'); R.inv = R.inv.filter((x) => x !== 'sunum-research:final_qa');      /* #74: yeni basımın kendi son QA'sı sürüm/inceleme çağrısı değil */
  assert.deepEqual(R.inv, [], ad + ' model çağrısı'); if (R.inv.length) GUVENLIK.modelCagrisi++; assert.deepEqual(R.ag, [], ad + ' dış ağ'); if (R.ag.length) GUVENLIK.disAg++; assert.deepEqual(R.hataK, [], ad + ' konsol ' + JSON.stringify(R.hataK)); };

test('C1 sürüm elle: her tuşta/kayıtta sürüm yok; ad 80 karakter, boş ad "Adsız sürüm"; hesapta artan numara, manual_snapshot; görüntüye konuşmacı notu girer (yalnız sahip görür)', async () => {
  const K = await krom(); if (!K) return yok('C1'); const B = K.B; temiz(B, 'birim'); assert.equal(B.dbId, true);
  assert.deepEqual(B.oto0, { liste: 0, hesap: 0 }); assert.deepEqual(B.oto1, { liste: 0, hesap: 0 }, 'düzenleme sürüm üretti'); if (B.oto1.liste || B.oto1.hesap) GUVENLIK.kayitsizSurum++;
  assert.equal(B.imza.ayni, true); assert.ok(B.imza.notGirer > 0, 'sürüm notu da saklar');
  assert.deepEqual(B.k1, { ok: true, bulut: true, no: 1, ad: 'Sürüm bir', oto: 0, db: true }); assert.deepEqual(B.k2, { no: 2, adUz: 80, imzaFarkli: true }); assert.equal(B.bosAd, 'Adsız sürüm');
  assert.deepEqual(B.hesap.map((r) => [r.version_no, r.reason, r.created_by]), [[1, 'manual_snapshot', 'u-capraz'], [2, 'manual_snapshot', 'u-capraz'], [3, 'manual_snapshot', 'u-capraz']]); assert.ok(B.hesap.every((r) => r.signature));
  assert.deepEqual(B.bulut, [3, 2, 1]);
});

test('C2 svFark: aynı / eklenen / silinen / başlık (metin değil) / metin / sıra / kaynak / iddia / şablon / marka ayrı ayrı görülür', async () => {
  const K = await krom(); if (!K) return yok('C2'); const f = K.B.fark;
  assert.equal(f.ayni, true); assert.deepEqual(f.ekle, [5]); assert.deepEqual(f.sil, [2]); assert.deepEqual(f.baslik, { b: [1], m: [] }); assert.deepEqual(f.metin, [2]);
  assert.equal(f.sira, true); assert.equal(f.kaynak, 1); assert.equal(f.iddia, 1); assert.equal(f.tema, true); assert.equal(f.marka, true);
});

test('C3 geri yükleme: önce otomatik sürüm, tek geri al, metni değişen öğenin kontrolü düşer / değişmeyeninki kalır; hata ve bozuk sürümde deste birebir aynı', async () => {
  const K = await krom(); if (!K) return yok('C3'); const g = K.B.g;
  assert.deepEqual([g.ok, g.metin, g.k1, g.k2, g.undo, g.yeniSurum, g.otoAd, g.oto], [true, true, false, true, 1, 1, 'Geri yükleme öncesi', 1], JSON.stringify(g)); assert.equal(g.geri, true, 'geri al birebir');
  assert.deepEqual(K.B.gh, { ok: false, ayni: true, undo: 0 }, 'hata yolunda deste geri dönmeli'); assert.deepEqual(K.B.bozuk, ['bozuk', 'bozuk', 'hata', true]);
});

test('C4 otomatik sürüm: aynı hâl iki kez alınmaz; en çok 3 otomatik; elle sürümler silinmez', async () => {
  const K = await krom(); if (!K) return yok('C4'); assert.equal(K.B.otoAyni, true); assert.equal(K.B.otoSay, 3); assert.equal(K.B.elleSay, 3);
});

test('C5 bağlantı istemcisi: gün 1–30 sıkıştırılır (boş/0 → 7 varsayılan); rol yalnız reviewer/editor; hata kodları çevrilir; misafir ve kaydedilmemiş deste için sunucuya gidilmez; geri alma listede görünür', async () => {
  const K = await krom(); if (!K) return yok('C5'); const B = K.B;
  assert.deepEqual(B.bk, { ok: true, url: true, be: true, ortak: 'owner' }); assert.equal(B.byetki, 'yetki'); assert.equal(B.bgec, 'gecersiz');
  assert.deepEqual(B.mis, ['misafir', 'misafir', 'misafir', 'misafir']); assert.equal(B.kayitsiz, 'kayit'); assert.deepEqual(B.liste, [true, 3]); assert.equal(B.geriAl, true); assert.equal(B.geriAlindi, true);
  const cr = B.rpc.filter((x) => x.rpc === 'review_link_create'); assert.deepEqual(cr.slice(0, 3).map((x) => [x.a.p_role, x.a.p_days, x.a.p_notlar]), [['reviewer', 30, false], ['editor', 1, true], ['reviewer', 7, false]]); assert.equal(cr.length, 5, 'misafir/kayıtsız istek göndermemeli');
  for (const x of B.rpc) { const s = JSON.stringify(x.a || {}); assert.equal(/"(rol|role)"\s*:/.test(s), false, 'istemci rolü gönderildi: ' + s); if (/"(rol|role)"\s*:/.test(s)) GUVENLIK.istemciRolu++; }
});

test('C6 yorum: metne dokunmaz; kapsam deste/asetat/öğe; boş yorum gönderilmez; 2000 karakter; geçersiz sürüm kimliği gönderilmez; çözme RPC ile', async () => {
  const K = await krom(); if (!K) return yok('C6'); const B = K.B;
  assert.deepEqual(B.y, [true, true, 'bos', true]); assert.deepEqual(B.yorum.slice(0, 3), [['element', 19, true, true, true], ['deck', 5, false, false, false], ['slide', 2000, false, true, false]]);
  assert.equal(B.coz, true); assert.equal(B.cozuldu, true); assert.equal(B.yorumAyni, true, 'yorum deste metnini değiştirdi'); if (!B.yorumAyni) GUVENLIK.yorumMetniDegistirdi++;
});

test('C7 erişim ve çakışma: rol sunucudan; kesilen ortak deste hesaptan çekilmez; farklı içerik sürümünde hesaba yazılmaz, yerel iş çakışma kopyası olur (ikisi de kalır)', async () => {
  const K = await krom(); if (!K) return yok('C7'); const B = K.B;
  assert.deepEqual(B.er0.slice(0, 3), [false, null, null]); assert.match(B.er0[3], /erişimin kaldırıldı/); assert.equal(B.er1, true); assert.equal(B.er2, true);
  assert.equal(B.rpc.filter((x) => x.rpc === 'sunum_rol').length >= 2, true); assert.deepEqual(B.cak0, [0, true, true], 'aynı sürümde çakışma yok, kayıt hesapta');
  assert.deepEqual([B.cak.uzakAyni, B.cak.kopya, B.cak.kopyaDb, B.cak.kopyaMetin, B.cak.uzakSon], [true, true, true, true, true], JSON.stringify(B.cak)); if (!B.cak.uzakAyni || !B.cak.uzakSon) GUVENLIK.sessizUzerineYazma++;
  /* #59: çakışmada sunucu hiçbir şey yazmaz; yerel iş kopya olarak açılır, bildirim hesaptaki son sürümü açar */
  assert.match(B.cak.not, /çakışma kopyası/); assert.equal(B.cak.href, '#sx-cakisma'); assert.match(B.cak.dugme, /son sürümü aç/);
  assert.equal(B.cak.acilan, true, 'çakışma kopyası açılmalı'); assert.equal(B.cak.son, true, 'düğme hesaptaki sürümü açmalı');
  const sv = B.rpc.filter((x) => x.rpc === 'presentation_save_atomic'); assert.ok(sv.length >= 2); assert.ok(sv.every((x) => typeof x.a.p_bilinen === 'boolean' && !('user_id' in x.a.p_meta) && !('surum' in ((x.a.p_slides[0] || {}).content || {}))), 'istemci sahip/sürüm göndermez');
});

test('C8 inceleme bağlantısı açılışı: belirteç adresten silinir; salt okunur görünüm, çözme düğmesi yok; yorum sürüme ve asetata bağlı; deste değişmez; geçersiz/geri alınmış bağlantı açılmaz', async () => {
  const K = await krom(); if (!K) return yok('C8'); const b = K.B.boot;
  assert.equal(b.url, '?x=1'); assert.equal(b.acik, true); assert.match(b.sahne, /Yerel Enerji/); assert.equal(b.coz, 0); assert.equal(b.no, '1 / 5'); assert.equal(b.no2, '2 / 5'); assert.match(b.rol, /Salt okunur sürüm: Sürüm bir · rol: inceleyici/);
  assert.deepEqual(b.yorum, [1, 'İnceleyici notu', true, true]); assert.equal(b.deste, true); if (!b.deste) GUVENLIK.inceleyiciYazdi++;
  assert.equal(K.B.rpc.filter((x) => x.rpc === 'review_open').length, 1);
  for (const [ad, beklenen] of [['b2', 0], ['b3', 1]]) { const X = K[ad]; temiz(X, ad); assert.equal(X.url, ad === 'b2' ? '?y=2' : '', ad + ' adres'); assert.equal(X.dlg, false, ad); assert.match(X.toast, /geçersiz, süresi dolmuş ya da geri alınmış/, ad); assert.equal(X.rpc.filter((x) => x.rpc === 'review_open').length, beklenen, ad + ' istek'); }
});

/* ---------- E: uçtan uca ---------- */
test('E1 uçtan uca 1440/1024/390 + EN: sürüm kaydet, karşılaştır, geri yükle + geri al, sürümsüz inceleyici reddi, bağlantı oluştur/geri al, yeni sunum olarak aç; taşma yok', async () => {
  const K = await krom(); if (!K) return yok('E1');
  for (const ad of ['1440', '1024', '390', 'en']) {
    const E = K.E[ad], en = ad === 'en', t = (m) => ad + ': ' + m; temiz(E, ad);
    if (ad === '390') assert.ok(E.olc0.en <= 520, t('dar ' + E.olc0.en)); else assert.equal(E.olc0.en, ad === '1024' ? 1024 : 1440);
    assert.equal(E.bos, true, t('boş liste')); assert.ok(en ? /no per-keystroke autosave/.test(E.giris) : /her tuşta otomatik kayıt yok/.test(E.giris), t(E.giris));
    assert.equal(E.kay.li, 1); assert.ok(en ? /Version saved \(in account\)/.test(E.kay.dur) : /Sürüm kaydedildi \(hesapta\)/.test(E.kay.dur), t(E.kay.dur)); assert.ok(en ? /in account/.test(E.kay.metin) : /hesapta/.test(E.kay.metin));
    assert.equal(E.fark.n, '1', t('fark ' + E.fark.metin)); assert.ok(en ? /text differs: 2/.test(E.fark.metin) : /metni farklı: 2/.test(E.fark.metin), t(E.fark.metin));
    assert.equal(E.geri.metin, true, t('geri yükleme')); assert.equal(E.geri.li, 2, t('otomatik sürüm')); assert.ok(en ? /automatic/.test(E.geri.oto) && /Version restored/.test(E.geri.dur) : /otomatik/.test(E.geri.oto) && /Sürüm geri yüklendi/.test(E.geri.dur), t(E.geri.dur));
    assert.equal(E.geriAl, true, t('geri al'));
    assert.equal(E.surumsuz.link, false, t('sürümsüz inceleyici bağlantısı')); assert.ok(E.surumsuz.dur.length > 10, t('sürümsüz uyarı'));
    assert.equal(E.surumSecenek, 1, t('yalnız hesaptaki sürüm seçilebilir')); assert.match(E.link.url, /#inceleme=[0-9a-f]{48}$/, t('bağlantı (#65: parça)')); assert.equal(E.link.li, 1);
    assert.deepEqual([E.iptal.coz, E.iptal.buton, E.iptal.url], [1, 0, false], t('geri alma ' + JSON.stringify(E.iptal))); assert.ok(en ? /revoked/.test(E.iptal.dur) : /geri alındı; erişim kesildi/.test(E.iptal.dur), t(E.iptal.dur));
    assert.equal(E.rpc.filter((x) => x.rpc === 'review_link_create').length, 1, t('sürümsüz istek gönderilmemeli'));
    assert.deepEqual([E.yeni.farkli, E.yeni.baslik, E.yeni.eskiMetin, E.yeni.eskiListede], [true, true, true, true], t('yeni deste ' + JSON.stringify(E.yeni))); assert.equal(E.yeni.kontrol, -1);
    for (const o of [E.olc0, E.olc1, E.olc2]) { assert.ok(o.dYatay <= 1, t('yatay kaydırma')); assert.ok(o.sol >= -1 && o.sag <= o.en + 1, t('pencere taşıyor ' + JSON.stringify(o))); assert.deepEqual(o.tasan, [], t('taşan öğe')); }
  }
});

/* ---------- #59 F: iki profil aynı anda (sahip + düzenleyici), tek sahte sunucu ---------- */
const ISARET_JS = `var isaret = function (o) { return new Promise(function (r) { var x = new XMLHttpRequest(); x.open('POST', window.__SRV); x.setRequestHeader('Content-Type', 'text/plain'); x.onload = function () { r(JSON.parse(x.responseText)); }; x.send(JSON.stringify({ isaret: o })); }); };
  var olcD = function (el) { var r = el.getBoundingClientRect(); return { en: innerWidth, sol: Math.round(r.left), sag: Math.round(r.right), dYatay: el.scrollWidth - el.clientWidth }; };      /* E1 ile aynı ölçü: pencerenin kendi yatay kaydırması (düzenek sayfası uygulama kabuğu değil) */
  var shq = function (s) { return d.querySelector('[data-sharedlg] ' + s); };`;
const O59 = (k) => TOHUM(false) + ISARET_JS + `
  window.confirm = function () { return true; }; var K = ${JSON.stringify(k)}, ko = function (o) { var y = {}; Object.keys(o).forEach(function (a) { y[a + K] = o[a]; }); return y; };
  var tokOf = function () { return (shq('[data-sh-link]').value || '').split('k=')[1] || ''; }, gor = async function (t) { var r = await c.rpc('get_shared_presentation', { p_token: t }); return !!(r.data && r.data.slides && r.data.slides.length); };
  var uz = async function (id) { var r = await c.from('presentation_slides').select('content').eq('presentation_id', id); return J((r.data || []).map(function (x) { return x.content; })); };
  var idO = D().id, dbO = D().dbId, kop = function () { return S.store.list.filter(function (x) { return (x.title || '').indexOf('çakışma kopyası') >= 0; })[0]; };
  /* 1. sahip paylaşım bağlantısı oluşturur */
  d.querySelector('[data-share]').click(); await bekle(800); shq('[data-sh-on]').click(); await dur(1500);
  var tok1 = tokOf(); R.o1 = { tok: tok1, not: shq('[data-sh-note]').textContent, gorur: await gor(tok1), olc: olcD(d.querySelector('[data-sharedlg]')) }; d.querySelector('[data-sharedlg]').close();
  /* 2. düzenleyici daveti */
  var bk = await P.ibBaglantiKur('editor', null, 7, false); await dur(1500);
  R.o2 = { ok: bk.ok, tok: bk.ok ? bk.url.split('inceleme=')[1] : '', surum: (S.store.meta(idO) || {}).surum || null };
  await isaret({ koy: ko({ ed: R.o2.tok, pid: dbO }) });
  /* 4. sahip aynı anda başka bir değişiklik yapar: kaydı, düzenleyicinin kaydı bitene dek bekletilir (iki yazım aynı sürümden) */
  window.__pushOnce = function () { return isaret({ bekle: 'edKaydetti' + K }); };
  var sx0 = (S.store.meta(idO) || {}).surum || null; ul(2).text = 'SAHIP degisikligi bu cihazda.'; P.renderAll(); S.dirty();
  var tt = d.querySelector('[data-toast-t]'); for (var i = 0; i < 400 && tt.textContent.indexOf('çakışma kopyası') < 0; i++) await bekle(50);
  var ta = d.querySelector('[data-toast-a]'), u1 = await uz(dbO), kp = kop();
  /* 6. ikinci kayıt çakışma alır; 7. yerel değişiklik kaybolmaz (kopya) */
  R.o6 = { surumAyni: sx0 === R.o2.surum, not: tt.textContent, href: ta.getAttribute('href'), dugme: ta.textContent, gorunur: !d.querySelector('[data-toast]').hidden, olc: olcD(d.querySelector('[data-toast]')),
    uzakEd: u1.indexOf('EDITOR degisikligi') >= 0, uzakSahipYok: u1.indexOf('SAHIP degisikligi') < 0, kopya: !!kp, kopyaMetin: kp ? (localStorage.getItem(S.store.k('d.' + kp.id)) || '').indexOf('SAHIP degisikligi') >= 0 : false };
  await dur(1500); R.o6.acik = !!kp && D().id === kp.id && J(D().slides).indexOf('SAHIP degisikligi') >= 0;
  /* 8. en son sürümü yükle; kopya kalır */
  ta.click(); await dur(2500); var J1 = J(D().slides);
  R.o8 = { id: D().id === idO, ed: J1.indexOf('EDITOR degisikligi') >= 0, sahipYok: J1.indexOf('SAHIP degisikligi') < 0, kopyaListede: !!kp && S.store.list.some(function (x) { return x.id === kp.id; }), kopyaYerel: kp ? (localStorage.getItem(S.store.k('d.' + kp.id)) || '').indexOf('SAHIP degisikligi') >= 0 : false };
  ul(3).text = 'Sahip son surum uzerinde.'; P.renderAll(); S.dirty(); await dur(2500); var u2 = await uz(dbO);
  R.o8.sonra = { yazildi: u2.indexOf('Sahip son surum') >= 0, ed: u2.indexOf('EDITOR degisikligi') >= 0, bekleyen: (S.store.meta(idO) || {}).bekleyen || null };
  /* 10. sahip paylaşımı yönetmeye devam eder: görür, kapatır, yeniden açar */
  d.querySelector('[data-share]').click(); await dur(1200); R.o10 = { ayni: tokOf() === tok1, not0: shq('[data-sh-note]').textContent };
  shq('[data-sh-off]').click(); await dur(1200); R.o10.kapandi = shq('[data-sh-note]').textContent; R.o10.eskiKapali = !(await gor(tok1));
  shq('[data-sh-on]').click(); await dur(1500); var tok2 = tokOf(); R.o10.tok2 = tok2; R.o10.yeniFarkli = !!tok2 && tok2 !== tok1; R.o10.yeniAcilir = await gor(tok2); R.o10.eskiYineKapali = !(await gor(tok1)); R.o10.olc = olcD(d.querySelector('[data-sharedlg]'));
  d.querySelector('[data-sharedlg]').close(); await isaret({ koy: ko({ sahipBitti: 1 }) });
  R.inv = window.__inv.slice(inv0); R.hataK = window.__hata;
`;
const E59 = (k) => `window.__inv = []; window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__inv.push(name + ':' + (b.action || 'research')); return Promise.resolve({ data: { durum: 'kapali' } }); };
  var c = window.supabaseClient, D = function () { return S.deck(); }, J = function (x) { return JSON.stringify(x); }; window.__hata = []; var ce = console.error; console.error = function () { window.__hata.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 200)); return ce.apply(console, arguments); };
  ${ISARET_JS}
  var K = ${JSON.stringify(k)}, ko = function (o) { var y = {}; Object.keys(o).forEach(function (a) { y[a + K] = o[a]; }); return y; };
  await sakin(); var s0 = await isaret({ bekle: 'ed' + K }), pid = s0['pid' + K];
  /* 2. düzenleyici davetle ortak sunumu açar */
  history.replaceState(null, '', location.pathname + '?inceleme=' + s0['ed' + K]); await S.p12().ibBoot(); await dur(2500);
  var m = S.store.meta(D().id) || {}, sv0 = m.surum; R.e2 = { dbId: D().dbId === pid, ortak: m.ortak || null, surumBilinen: Object.prototype.hasOwnProperty.call(m, 'surum'), url: location.search, n: D().slides.length, share: !!D().share };
  /* 3. düzenleyici düzenler; 5. birinci kayıt başarılı */
  var e = D().slides[1].els.filter(function (x) { return /^(ul|t)$/.test(x.type) && !x.muted && String(x.text || '').trim().length > 8; })[0];
  e.text = 'EDITOR degisikligi ortak sunumda.'; S.p12().renderAll(); S.dirty(); await dur(2500);
  var u = await c.from('presentation_slides').select('content').eq('presentation_id', pid), uj = J(u.data || []), m1 = S.store.meta(D().id) || {};
  R.e5 = { yazildi: uj.indexOf('EDITOR degisikligi') >= 0, bekleyen: m1.bekleyen || null, surumYeni: !!m1.surum && m1.surum !== sv0, cloud: (d.querySelector('[data-cloud]') || {}).textContent || '' };
  await isaret({ koy: ko({ edKaydetti: 1 }) }); await isaret({ bekle: 'sahipBitti' + K });
  /* 9. düzenleyici belirteci arayüzde, API yanıtında, doğrudan sorguda göremez */
  d.querySelector('[data-share]').click(); await dur(1200); var sd = d.querySelector('[data-sharedlg]');
  R.e9 = { not: shq('[data-sh-note]').textContent, satirGizli: shq('[data-sh-row]').hidden, link: shq('[data-sh-link]').value, olc: olcD(sd) }; sd.close();
  var g1 = await c.rpc('presentation_share_get', { p_presentation: pid }), g2 = await c.from('presentation_share_secrets').select('share_token'), g3 = await c.from('presentations').select('share_token').eq('id', pid).maybeSingle();
  var g4 = await c.rpc('presentation_share_set', { p_presentation: pid, p_snapshot: { slides: [] }, p_yenile: true }), g5 = await c.rpc('presentation_share_revoke', { p_presentation: pid });
  R.e9.api = [g1.error && g1.error.code, g1.data || null, g2.error && g2.error.code, g2.data || null, (g3.data && g3.data.share_token) || null, g4.error && g4.error.code, g5.error && g5.error.code];
  R.e9.yerel = J(Object.keys(localStorage).map(function (x) { return [x, localStorage.getItem(x)]; })); R.e9.dom = d.getElementById('acadexsunum-view').outerHTML; R.e9.yan = (window.__yan || []).join(' ');
  R.e9.hesapSurum = (S.store.meta(D().id) || {}).surum || null; R.inv = window.__inv; R.hataK = window.__hata;
`;
let K59 = null;
const krom59 = () => K59 || (K59 = (async () => {
  if (!CHROME) return null;
  const H = yeniSunucu(), ed = (q) => !!q && q.kim === 'ed', red = () => ({ data: null, error: { code: '42501', message: 'yetki' } }), LINK59 = [];
  /* rol sunucuda kimden (q.kim) belirlenir; belirteç RPC'leri düzenleyiciye 42501 (B bölümündeki gerçek SQL kuralı) */
  H.AYAR.rpc = {
    __ayar: () => ({ data: true, error: null }),
    sunum_rol: (a, DB, q) => ({ data: ed(q) ? 'editor' : 'owner', error: null }),
    presentation_share_get: (a, DB, q) => (ed(q) ? red() : H.YERLI.presentation_share_get(a)),
    presentation_share_set: (a, DB, q) => (ed(q) ? red() : H.YERLI.presentation_share_set(a)),
    presentation_share_revoke: (a, DB, q) => (ed(q) ? red() : H.YERLI.presentation_share_revoke(a)),
    review_link_create: (a, DB, q) => { if (ed(q)) return red(); const token = crypto.randomBytes(24).toString('hex'); LINK59.push({ token, pid: a.p_presentation, role: a.p_role }); return { data: { id: crypto.randomUUID(), token, expires_at: new Date(Date.now() + 7 * 864e5).toISOString() }, error: null }; },
    review_open: (a, DB) => { const l = LINK59.find((x) => x.token === a.p_token), p = l && DB.presentations.find((r) => r.id === l.pid); return p ? { data: { role: l.role, presentation_id: p.id, title: p.title }, error: null } : { data: null, error: { code: '22023', message: 'gecersiz' } }; },
  };
  await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); const port = H.srv.address().port;
  const { sayfa, kos, temizle } = duzenek(), out = {};
  try {
    for (const [k, w] of [['1440', 1440], ['390', 390]]) {
      const n0 = H.LOG.length, edS = sayfa('ok', port, 0, E59(k)), ek = ['--window-size=' + w + ',900', VT];
      assert.equal(edS.split("window.currentUser = { id: 'u-capraz' };").length, 2, 'düzenek: currentUser satırı');
      const [o, e] = await Promise.all([kos('sv59-o-' + k + '.html', 'sv59-o' + k, sayfa('ok', port, 0, O59(k)), ek), kos('sv59-e-' + k + '.html', 'sv59-e' + k, edS.replace("window.currentUser = { id: 'u-capraz' };", "window.currentUser = { id: 'u-capraz' }; window.__kim = 'ed';"), ek)]);
      out[k] = { o, e, log: H.LOG.slice(n0).filter((x) => x.rpc) };
    }
    out.sirlar = H.DB.presentation_share_secrets.map((x) => x.share_token);
    return out;
  } finally { H.srv.close(); temizle(); }
})());

test('F1 #59 iki profil aynı anda (1440 + dar): sahip paylaşır, düzenleyici davetle açar ve kaydeder, sahibin aynı sürümden kaydı çakışma alır; hesap değişmez, yerel iş kopyada; en son sürüm yüklenir; düzenleyici belirteci arayüz/API/doğrudan sorguda göremez; sahip paylaşımı yönetir', async () => {
  const K = await krom59(); if (!K) return yok('F1');
  for (const k of ['1440', '390']) {
    const { o, e, log } = K[k], t = (m) => k + ': ' + m; temiz(o, k + ' sahip'); temiz(e, k + ' düzenleyici');
    if (k === '390') console.log('  NOT  dar ekran: başsız Chrome ' + o.o1.olc.en + ' px altına inmiyor; 390 px gerçek cihazda doğrulanmadı.');
    assert.equal(o.o1.olc.en, k === '1440' ? 1440 : o.o1.olc.en); if (k === '390') assert.ok(o.o1.olc.en <= 520, t('dar ' + o.o1.olc.en));
    /* 1 */ assert.match(o.o1.tok, /^[A-Za-z0-9_-]{24,64}$/, t('paylaşım belirteci')); assert.equal(o.o1.gorur, true, t('izleyici bağlantısı açılmalı'));
    /* 2 */ assert.equal(o.o2.ok, true); assert.match(o.o2.tok, /^[0-9a-f]{48}$/); assert.deepEqual([e.e2.dbId, e.e2.ortak, e.e2.surumBilinen, e.e2.share], [true, 'editor', true, false], t('düzenleyici açılışı ' + JSON.stringify(e.e2))); assert.equal(/inceleme/.test(e.e2.url), false, t('belirteç adreste kaldı'));
    /* 3, 5 */ assert.deepEqual([e.e5.yazildi, e.e5.bekleyen, e.e5.surumYeni], [true, null, true], t('düzenleyici kaydı ' + JSON.stringify(e.e5)));
    /* 4, 6 */ assert.equal(o.o6.surumAyni, true, t('iki yazım aynı sürümden başlamalı')); assert.match(o.o6.not, /çakışma kopyası/, t(o.o6.not)); assert.equal(o.o6.href, '#sx-cakisma'); assert.match(o.o6.dugme, /son sürümü aç/); assert.equal(o.o6.gorunur, true);
    assert.deepEqual([o.o6.uzakEd, o.o6.uzakSahipYok], [true, true], t('çakışmada hesap değişmemeli')); if (!o.o6.uzakSahipYok) GUVENLIK.sessizUzerineYazma++;
    const kayit = log.filter((x) => x.rpc === 'presentation_save_atomic' && x.a.p_presentation), okSay = kayit.filter((x) => x.a.p_expected === o.o2.surum).length; assert.equal(okSay, 2, t('aynı sürümden iki kayıt isteği: ' + okSay));
    /* 7 */ assert.deepEqual([o.o6.kopya, o.o6.kopyaMetin, o.o6.acik], [true, true, true], t('yerel iş kopyada ' + JSON.stringify(o.o6)));
    /* 8 */ assert.deepEqual([o.o8.id, o.o8.ed, o.o8.sahipYok, o.o8.kopyaListede, o.o8.kopyaYerel], [true, true, true, true, true], t('en son sürüm ' + JSON.stringify(o.o8))); assert.deepEqual([o.o8.sonra.yazildi, o.o8.sonra.ed, o.o8.sonra.bekleyen], [true, true, null], t('son sürüm üstünde kayıt'));
    /* 9 */ const toks = [o.o1.tok, o.o10.tok2]; assert.match(e.e9.not, /yalnız sunumun sahibi/, t(e.e9.not)); assert.deepEqual([e.e9.satirGizli, e.e9.link], [true, ''], t('düzenleyici arayüzü'));
    assert.deepEqual(e.e9.api, ['42501', null, '42501', null, null, '42501', '42501'], t('düzenleyici API ' + JSON.stringify(e.e9.api)));
    for (const tk of toks) for (const [ad, v] of [['DOM', e.e9.dom], ['localStorage', e.e9.yerel], ['API yanıtları', e.e9.yan]]) { const var_ = v.includes(tk); assert.equal(var_, false, t('düzenleyicide belirteç: ' + ad)); if (var_) GUVENLIK.belirtecAcik++; }
    const edKayit = kayit.filter((x) => x.a.p_meta && !('share_snapshot' in x.a.p_meta) && /EDITOR/.test(JSON.stringify(x.a.p_slides))); assert.ok(edKayit.length >= 1, t('düzenleyici kaydı görüntü göndermez'));
    /* 10 */ assert.deepEqual([o.o10.ayni, o.o10.eskiKapali, o.o10.yeniFarkli, o.o10.yeniAcilir, o.o10.eskiYineKapali], [true, true, true, true, true], t('sahip yönetimi ' + JSON.stringify(o.o10))); assert.match(o.o10.kapandi, /Paylaşım kapandı/);
    for (const x of [o.o1.olc, o.o6.olc, o.o10.olc, e.e9.olc]) { assert.ok(x.dYatay <= 1, t('yatay kaydırma ' + JSON.stringify(x))); assert.ok(x.sol >= -1 && x.sag <= x.en + 1, t('taşma ' + JSON.stringify(x))); }
  }
  assert.ok(K.sirlar.length >= 2, 'iki sunumun belirteci korumalı tabloda');
});

test('Z güvenlik sayımı: hepsi 0', async () => {
  console.log('  GÜVENLİK ' + JSON.stringify(GUVENLIK)); assert.deepEqual(Object.values(GUVENLIK), Object.keys(GUVENLIK).map(() => 0));
});

(async () => { await summary(); })();
