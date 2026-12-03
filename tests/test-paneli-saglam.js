/* ==========================================================================
   tests/test-paneli-saglam.js · 08.12.2026 Test Paneli: kayıp olmayan gönderim, panelde veri koruma, göç
   NEDEN VAR: Bildir penceresi bazı durumlarda kaydı sessizce kaybediyordu. Her biri gerçek Chrome'da yeniden üretildi:
     K1 "Gönderiliyor…" iken pencere kapatılıp bağlantı koparsa kayıt ne sunucuda ne cihazda kalıyordu
     K2 gönderirken açılan ikinci form eziliyor, görüntüleri birinci kayda yapışıyordu
     K3 bekleyenler boşalırken beklemeye alınan yeni kayıt siliniyordu ("Kayıt kaybolmadı" derken)
     K4 yanıt kaybolunca ya da iki sekme açıkken aynı hata iki kez açılıyordu
     K5 localStorage dolunca bütün görüntüler haber verilmeden atılıyordu
     K6 sunucunun reddettiği tek kayıt arkasındakileri sonsuza dek tutuyordu
     K7 sunucu susarsa pencere "Gönderiliyor…"da kalıyordu
     K8 Esc / perdeye dokunma yazılanı siliyordu
   Panelde: ekran boyutu ve adres hiç görünmüyor, kaydı düzenleyince siliniyordu; tür değişince yazı gidiyordu.
   Bölümler:
     A kaynak ve saf işlevler (ağ yok)
     B göç gerçek Postgres'te (PGLITE_DIR = @electric-sql/pglite bulunan node_modules; yoksa ATLANDI, geçti sayılmaz)
     C pencere gerçek Chrome'da, Supabase istemcisi TAKLİT (Chrome yoksa ATLANDI). Canlı sunucu ve gerçek iOS sınanmaz.
   Çalıştırma:  node tests/test-paneli-saglam.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const js = read('js/acadex-test.js'), yuk = read('js/acadex-test-yukle.js'), panel = read('panel.html'), GOC = 'supabase/migrations/20261208_test_paneli_3.sql', sql = read(GOC);

function saf() {
  const D = { currentScript: { src: 'https://acadex.com.tr/js/acadex-test.js' }, readyState: 'loading', addEventListener() {}, documentElement: {}, querySelector: () => null };
  const W = { document: D, location: { href: 'https://acadex.com.tr/kids/', origin: 'https://acadex.com.tr', pathname: '/kids/' }, navigator: {}, addEventListener() {}, URL, console, setTimeout() {}, localStorage: { getItem: () => null } };
  W.window = W; vm.createContext(W); vm.runInContext(js, W); return W.acadexTest._;
}

test('A1 hata türü: bağlantı, oturum, red', () => {
  const S = saf();
  for (const m of ['TypeError: Failed to fetch', 'Load failed', 'timeout', 'NetworkError when attempting']) assert.equal(S.hataTuru(new Error(m)), 'ag', m);
  for (const m of ['new row violates row-level security policy', 'JWT expired', 'permission denied: ekipte değil']) assert.equal(S.hataTuru({ message: m }), 'oturum', m);
  assert.equal(S.hataTuru({ message: 'new row for relation "tp_items" violates check constraint' }), 'red', 'check hatası kuyruğu tutmaz');
});
test('A2 teknik kayıttan e-posta, anahtar ve adres belirteci ayıklanır', () => {
  const S = saf(), t = S.ayikla('x a.b@c.com eyJhbGci.eyJzdWIi.abc ?access_token=123&y=1 ?inceleme=' + 'a1'.repeat(24));
  assert.doesNotMatch(t, /a\.b@c|eyJ|123|a1a1/); assert.match(t, /y=1/);
});
test('A3 benzer kayıt: nadir sözcük tek başına yeter, yaygın yetmez; açıklama da sayılır ama tek başına şişirmez', () => {
  const S = saf(), B = (b, a, s) => [...S.benzerler(b, a || '', s || 'Bugün', L)].map((x) => x.no);
  const L = [
    { no: 1, title: 'Çevir düğmesine basınca kart dönmüyor', page: 'Bilgi kartları', detail: { olan: 'Flashcard takılıyor, arka yüz gelmiyor.', teknik: { hatalar: [{ m: 'zamanlayıcı mikrofon' }] }, adres: 'formulo' } },
    { no: 2, title: 'PDF ikinci sayfa boş', page: 'Belgelerim', detail: { olan: 'İndirince ekran görüntüsü gibi boş sayfa geliyor.' } },
    { no: 3, title: 'Ekran açılmıyor', page: 'MedLab', detail: { olan: 'Siyah ekran kalıyor, sayfa yenilenmiyor.' } },
    { no: 4, title: 'Başlık telefonda kayıyor', page: 'Ayarlar', detail: { aciklama: 'Yazı düğmenin altında kalıyor.' } }
  ].concat(Array.from({ length: 20 }, (_, i) => ({ no: 100 + i, title: 'Kart rengi ' + ['soluk', 'koyu', 'mor', 'gri', 'sarı'][i % 5], page: 'Study Lab', detail: {} })));
  assert.deepEqual(B('kart çevir düğmesi dönmüyor'), [1]); assert.deepEqual(B('kart dönmüyor'), [1]);
  assert.deepEqual(B('pdf bozuk'), [2], 'tek nadir sözcük'); assert.deepEqual(B('flashcard takılıyor'), [1], 'sözcük kaydın açıklamasında');
  assert.deepEqual(B('tuhaf bir şey', 'kart dönmüyor, flashcard takılıyor', 'Bilgi kartları')[0], 1, 'yazılan açıklama');
  for (const b of ['hata var olmuyor', 'ekran', 'düğme açılmıyor', 'kart', 'telefonda sayfa', 'zamanlayıcı', 'formulo', '']) assert.equal(B(b, '', 'Study Lab').filter((n) => n < 100 && !(b === 'düğme açılmıyor' && n === 3)).length, 0, 'alakasız öneri: ' + b);
  assert.deepEqual(B('yeni tema', 'Ekran açılınca sayfa kalıyor, düğme yazısı altında kalıyor, başlık görünmüyor'), [], 'yaygın sözcüklü uzun açıklama');
  assert.equal(B('kart rengi soluk').length, 3, 'en çok 3');
});
test('A4 göçsüz veritabanı: eksik sütun tanınır, başka hata sayılmaz', () => {
  const S = saf();
  assert.equal(S.eksikSutun({ message: "Could not find the 'client_id' column of 'tp_items' in the schema cache" }), 'client_id');
  assert.equal(S.eksikSutun({ message: 'duplicate key value violates unique constraint "tp_items_client_idx"' }), '');
});
test('A5 "Panelde aç" alt klasörde de doğru adres (Kids\'te /kids/panel.html açılıyordu)', () => {
  assert.match(js, /var PANEL_URL = new URL\('\.\.\/panel\.html', TABAN\)\.href;/); assert.doesNotMatch(js, /PANEL_URL = 'panel\.html'/);
});
test('A6 Kids ile sınıf çakışması yok', () => {
  assert.match(read('kids/assets/kids.css'), /^\.kc\{/m); assert.doesNotMatch(js, /#axt \.kc|class="kc"/);
});
test('A7 yükleyici: iframe\'de ve oturumsuz çalışmaz; sayfalar bağlı', () => {
  assert.match(yuk, /if \(W\.top !== W\.self\) return;/);
  let istek = 0; const W = { document: { currentScript: { src: 'https://x/js/acadex-test-yukle.js', getAttribute: () => 'X' }, head: { appendChild() { istek++; } }, createElement: () => ({}) }, localStorage: { getItem: () => null, setItem() {} }, location: {}, fetch() { istek++; return Promise.resolve({}); }, setTimeout: (f) => f(), URL };
  W.window = W.top = W.self = W; vm.createContext(W); vm.runInContext(yuk, W); assert.equal(istek, 0, 'oturum yokken ağ isteği yok');
  for (const [p, ad] of [['cad/index.html', 'Acadex CAD'], ['cad/atolye/index.html', 'CAD Atölye'], ['formulo/index.html', 'Formulo'], ['ingilizce/index.html', 'Acadingo'], ['labs/anatomi/index.html', 'Anatomi Lab'], ['index.html', 'Tanıtım sayfası']]) {
    assert.ok(read(p).includes('<script defer src="' + (p.startsWith('labs/') ? '../../' : '/') + 'js/acadex-test-yukle.js" data-sayfa="' + ad + '"></script>'), p); /* lab'lar tek başına kopyalanabilir: göreli yol (tests/medlab.js) */
    assert.ok(panel.includes("'" + ad + "'"), 'panel sayfa listesinde yok: ' + ad);
  }
  for (const l of Object.values(vm.runInNewContext('(' + /var LAB = (\{[^}]+\});/.exec(js)[1] + ')'))) assert.ok(panel.includes("'" + l + "'"), 'panelde yok: ' + l);
});
test('A9 eşleştirme kuralı pencerede ve panelde birebir aynı', () => {
  const al = (s) => s.slice(s.indexOf('/* BENZER başı'), s.indexOf('/* BENZER sonu */')); assert.ok(al(js).length > 1500); assert.equal(al(panel), al(js), 'biri değişirse öteki de');
  assert.match(js, /olan:detail->>olan/, 'liste ayrıntının tamamını indirmez');
});
test('A8 panel: ayrıntının tamamı korunur, ekran/adres/teknik görünür, liste 1000 satırda kesilmez', () => {
  assert.match(panel, /Object\.keys\(fs\.detail\)\.forEach\(function \(k\)/); assert.doesNotMatch(panel, /keep = FIELDS\[fs\.kind\]/);
  assert.match(panel, /'Ortam ve teknik kayıt'/); assert.match(panel, /\.range\(i \* 1000, i \* 1000 \+ 999\)/);
  assert.match(panel, /from\('tp_comments'\)\.insert/); assert.match(panel, /from\('tp_votes'\)\.insert/);
});

/* ---------- B: göç ---------- */
const pgDizin = [process.env.PGLITE_DIR, path.join(ROOT, 'node_modules')].filter(Boolean).find((d) => fs.existsSync(path.join(d, '@electric-sql/pglite/package.json')));
const TABAN = `create schema extensions; create extension pgcrypto schema extensions; create role authenticated nologin; create role anon nologin; create role service_role nologin; create schema auth; create schema storage; create schema vault; create schema net;
create table auth.users(id uuid primary key, email text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
grant usage on schema auth, extensions, storage to authenticated, anon;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security; grant all on storage.objects to authenticated;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$; grant execute on function storage.foldername(text) to authenticated;
create table public.profiles(id uuid primary key, full_name text, notification_prefs jsonb);
create table public.exams(id uuid primary key default gen_random_uuid(), title text, questions jsonb);
create function public.admin_guard() returns void language plpgsql as $$ begin if coalesce(auth.jwt()->>'yonetici','') <> 'evet' then raise exception 'yetki' using errcode='42501'; end if; end $$;
create table public.giden(uid uuid, baslik text, govde text, url text, dedupe text);
create function public.push_enqueue_user(p_uid uuid, p_kind text, p_title text, p_body text, p_url text default '', p_dedupe text default null, p_tag text default null) returns int language plpgsql security definer as $$ begin insert into public.giden values (p_uid, p_title, p_body, p_url, p_dedupe); return 1; end $$;
alter default privileges in schema public grant all on tables to authenticated; alter default privileges in schema public grant execute on functions to authenticated;`;
const K = { sahip: ['10000000-0000-4000-8000-000000000001', 'suko.crc06@gmail.com'], sev: ['10000000-0000-4000-8000-000000000002', 'sevval@t.dev'], asu: ['10000000-0000-4000-8000-000000000003', 'asude@t.dev'], yab: ['10000000-0000-4000-8000-000000000009', 'ogrenci@t.dev'] };
async function pg() {
  const { PGlite } = await import(pathToFileURL(path.join(pgDizin, '@electric-sql/pglite/dist/index.js')).href), { pgcrypto } = await import(pathToFileURL(path.join(pgDizin, '@electric-sql/pglite/dist/contrib/pgcrypto.js')).href);
  const db = new PGlite({ extensions: { pgcrypto } }); await db.exec(TABAN);
  const g = (f) => db.exec(read('supabase/migrations/' + f));
  await g('20261024c_test_paneli.sql'); await g('20261024d_test_paneli_2.sql'); await g('20261127_tp_bildiren.sql'); await g('20261022_exam_question_feedback.sql'); await g('20261028_canli_destek.sql');
  for (const k in K) await db.query('insert into auth.users values ($1,$2)', K[k]);
  await db.exec("insert into tp_members(email,name) values ('sevval@t.dev','Şevval'),('asude@t.dev','Asude')");
  /* göçten önceki kayıt */
  await db.exec("select set_config('request.jwt.claims','{\"sub\":\"" + K.sev[0] + "\",\"email\":\"sevval@t.dev\"}',false)"); await db.exec("insert into tp_items(kind,title) values ('hata','eski kayıt')");
  await db.exec(sql); await db.exec(sql); /* iki kez çalıştırmak zarar vermez */ await db.exec('delete from giden');
  const kim = async (k, q, p, ek) => { await db.exec('reset role'); await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify(Object.assign({ sub: K[k][0], email: K[k][1] }, ek))]); await db.exec('set role authenticated'); try { return { rows: (await db.query(q, p || [])).rows }; } catch (e) { return { hata: e.code, m: e.message }; } finally { await db.exec('reset role'); } };
  const kok = async (q, p) => (await db.query(q, p || [])).rows; return { db, kim, kok };
}
const CID = '20000000-0000-4000-8000-000000000001';
if (!pgDizin) console.log('  ATLANDI  B göç testleri (PGLITE_DIR yok)');
else {
  test('B1 aynı client_id ikinci kez eklenemez; kimliksiz eski istemci çalışır; varsayılanlar', async () => {
    const { kim, kok } = await pg(); const Q = "insert into tp_items(kind,title,client_id,reporter_email,priority,source) values ('hata','tek kayıt',$1,'asude@t.dev','acil','uygulama') returning no,reporter_email,author_email,priority,status";
    const a = await kim('sev', Q, [CID]); assert.deepEqual([a.rows[0].reporter_email, a.rows[0].author_email, a.rows[0].priority, a.rows[0].status], ['asude@t.dev', 'sevval@t.dev', 'acil', 'yeni']);
    const b = await kim('sev', Q, [CID]); assert.equal(b.hata, '23505');
    const C = "insert into tp_items(id,kind,title) values ($1,'hata','kimlikli') returning id"; assert.equal((await kim('sev', C, [CID])).rows[0].id, CID, 'kimliği istemci verir'); assert.equal((await kim('asu', C, [CID])).hata, '23505');
    for (let i = 0; i < 2; i++) assert.ok((await kim('sev', "insert into tp_items(kind,title) values ('hata','eski istemci') returning no")).rows);
    assert.equal((await kok("select priority from tp_items where title='eski kayıt'"))[0].priority, 'normal');
    assert.equal((await kim('yab', "insert into tp_items(kind,title) values ('hata','dışarıdan')")).hata, '42501', 'ekip dışı ekleyemez'); assert.equal((await kim('yab', 'select * from tp_items')).rows.length, 0);
  });
  test('B2 durum/önem/atama herkes; içerik yalnız bildiren, yazan, sahip; geçmişe ayrı satır', async () => {
    const { kim, kok } = await pg(); const id = (await kim('sev', "insert into tp_items(kind,title,client_id) values ('hata','kayıt',$1) returning id", [CID])).rows[0].id;
    assert.equal((await kim('asu', "update tp_items set title='başka' where id=$1", [id])).hata, '42501');
    const r = await kim('asu', "update tp_items set status='tekrar', tekrar_no=1, priority='yuksek', assignee_email='ASUDE@t.dev' where id=$1 returning *", [id]); assert.deepEqual([r.rows[0].status, Number(r.rows[0].tekrar_no), r.rows[0].priority, r.rows[0].assignee_email], ['tekrar', 1, 'yuksek', 'asude@t.dev']);
    assert.deepEqual((await kok('select action from tp_history where item_id=$1 order by id', [id])).map((x) => x.action), ['olusturdu', 'durum', 'oncelik', 'atama']);
    const s = (await kim('sev', "update tp_items set status='yeni', title='düzeltilmiş', assignee_email='yabanci@x.com', client_id=null where id=$1 returning *", [id])).rows[0]; assert.deepEqual([s.tekrar_no, s.assignee_email, s.client_id], [null, null, CID], 'tekrar bağı düşer, yabancı atanamaz, kimlik değişmez');
    assert.deepEqual((await kok('select action from tp_history where item_id=$1 order by id desc limit 3', [id])).map((x) => x.action).sort(), ['atama', 'durum', 'duzenledi'], 'durumla birlikte yapılan düzenleme de geçmişte');
    assert.equal((await kim('asu', "update tp_items set status='uydurma' where id=$1", [id])).hata, '23514');
  });
  test('B3 bildirim: yeni → sahip, durum → bildiren, atama → atanan, yorum → ilgililer; kendine gitmez; hata kaydı bozmaz', async () => {
    const { kim, kok, db } = await pg(); const g = async () => { const r = await kok('select uid, baslik, url from giden order by baslik'); await db.exec('delete from giden'); return r.map((x) => [Object.keys(K).find((k) => K[k][0] === x.uid), x.baslik]); };
    const it = (await kim('sev', "insert into tp_items(kind,title,priority) values ('hata','çöküyor','acil') returning id,no")).rows[0]; assert.deepEqual(await g(), [['sahip', 'ACİL · Yeni hata #' + it.no]]);
    await kim('asu', "update tp_items set status='duzeltildi' where id=$1", [it.id]); assert.deepEqual(await g(), [['sev', '#' + it.no + ' → Düzeltildi']]);
    await kim('sev', "update tp_items set status='dogrulandi' where id=$1", [it.id]); assert.deepEqual(await g(), [], 'kendi yaptığı');
    await kim('sahip', "update tp_items set assignee_email='asude@t.dev' where id=$1", [it.id]); assert.deepEqual(await g(), [['asu', '#' + it.no + ' sana atandı']]);
    await kim('sahip', "insert into tp_comments(item_id,body) values ($1,'bakıyorum')", [it.id]); assert.deepEqual((await g()).map((x) => x[0]).sort(), ['asu', 'sev']);
    await db.exec('drop table giden'); assert.ok((await kim('sev', "insert into tp_items(kind,title) values ('hata','push bozuk') returning no")).rows, 'bildirim hatası kaydı düşürmez');
    assert.equal((await kim('sev', "select tp_bildir('asude@t.dev','a','b',1,'c')")).hata, '42501', 'doğrudan çağrılamaz');
  });
  test('B4 görüntü deposu: kayda bağlı görüntü silinemez, sahipsizi ekip siler, dışarıdan kimse', async () => {
    const { kim, kok } = await pg(); const y = K.sev[0] + '/a-0.webp', z = K.sev[0] + '/b-0.webp'; await kok("insert into storage.objects(bucket_id,name) values ('test-panel',$1),('test-panel',$2)", [y, z]);
    await kim('sev', "insert into tp_items(kind,title,shots) values ('hata','görüntülü',array[$1])", [y]);
    const sil = async (k, n) => { await kim(k, 'delete from storage.objects where name=$1', [n]); return (await kok('select count(*)::int n from storage.objects where name=$1', [n]))[0].n === 0; };
    assert.equal(await sil('yab', z), false); assert.equal(await sil('asu', y), false, 'başkasının kullanılan görüntüsü'); assert.equal(await sil('asu', z), true);
  });
  test('B5 yönetim özeti bildirene göre sayar; kapalılar açık sayılmaz; yetkisiz okuyamaz', async () => {
    const { kim } = await pg(); await kim('sev', "insert into tp_items(kind,title,reporter_email) values ('hata','asude adına','asude@t.dev')"); const id = (await kim('sev', "insert into tp_items(kind,title) values ('oneri','olmayacak') returning id")).rows[0].id; await kim('sev', "update tp_items set status='yapilmayacak' where id=$1", [id]);
    assert.equal((await kim('sev', 'select admin_test_overview()')).hata, '42501'); const o = (await kim('sahip', 'select admin_test_overview() o', [], { yonetici: 'evet' })).rows[0].o;
    assert.deepEqual([o.total, o.open, o.open_oneri], [3, 2, 0]); const p = (n) => o.people.find((x) => x.name === n); assert.deepEqual([p('Asude').opened, p('Şevval').opened, p('Şevval').open], [1, 2, 1]);
  });
  test('B6 sınav sorusu bildirimleri: yönetici görür ve kapatır; itirazlar karışmaz', async () => {
    const { kim, kok } = await pg(); const e = (await kok("insert into exams(title,questions) values ('Vize',$1) returning id", [JSON.stringify([{ id: 3, type: 'multiple_choice', question: 'Hangisi?', options: ['a', 'b'] }])]))[0].id;
    await kok("insert into exam_question_feedback(exam_id,question_id,user_id,kind,category,reason) values ($1,3,$2,'report','wrong_key','b olmalı'),($1,3,$2,'appeal',null,'itiraz')", [e, K.yab[0]]);
    assert.equal((await kim('yab', "select admin_exam_reports('open')")).hata, '42501'); const Y = { yonetici: 'evet' }; assert.equal((await kim('sahip', 'select admin_test_overview() o', [], Y)).rows[0].o.open_soru, 1, 'menü rozeti'); const r = (await kim('sahip', "select admin_exam_reports('open') o", [], Y)).rows[0].o; assert.equal(r.length, 1); assert.deepEqual([r[0].category, r[0].soru.question, r[0].exam_title], ['wrong_key', 'Hangisi?', 'Vize']);
    await kim('sahip', "select admin_exam_report_set($1,'resolved')", [r[0].id], Y); assert.equal((await kim('sahip', "select admin_exam_reports('open') o", [], Y)).rows[0].o.length, 0); assert.equal((await kok("select status from exam_question_feedback where kind='appeal'"))[0].status, 'open');
  });
  test('B7 canlı destek sınırı: ziyaretçi 6, giriş yapmış 60, misafir oturum 6', async () => {
    const { kim, db } = await pg(); const ac = (k, n, ek) => kim(k, 'select support_open($1)', [('x' + n).padEnd(40, '0')], ek); let i = 0;
    await db.exec("select set_config('request.headers','{\"x-forwarded-for\":\"1.2.3.4\"}',false)"); for (; i < 6; i++) assert.ok((await ac('yab', i)).rows); assert.match((await ac('yab', 99, { is_anonymous: true })).m, /DESTEK_SINIR/); assert.ok((await ac('yab', 100)).rows, 'kampüs ağında yedinci öğrenci');
  });
}

/* ---------- C: gerçek Chrome, taklit istemci ---------- */
const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const SAYFA = (govde, once) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"></head><body><p>sayfa</p><script>
window.ACADEX_TEST_SAYFA = { liste: ['Deneme'], bul: function () { return 'Deneme'; }, adres: function () { return 'deneme'; } };
var D = { items: [], mod: 'ok', gec: 0, yuk: [] }, U = { id: 'u1', email: 'a@t.dev' }, M = [{ email: 'a@t.dev', name: 'Ayşe', color: '#1A2A5C' }, { email: 'b@t.dev', name: 'Bora', color: '#E06AA0' }];
var bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function sorgu(t) { var f = {}, ekle = null, tek = false, q = { select: function () { return q; }, order: function () { return q; }, limit: function () { return q; }, in: function () { return q; }, eq: function (k, v) { f[k] = v; return q; }, insert: function (r) { ekle = JSON.parse(JSON.stringify(r)); return q; }, single: function () { tek = true; return q; }, maybeSingle: function () { tek = true; return q; },
  then: function (ok, no) { return (async function () {
    if (t === 'tp_members') { var L = M.filter(function (m) { return !f.email || m.email === f.email; }); return { data: tek ? L[0] || null : L, error: null }; }
    if (!ekle) { var S = D.items.filter(function (x) { return !f.id || x.id === f.id; }); return { data: tek ? S[0] || null : S, error: null }; }
    var mod = D.mod; await bekle(D.gec); if (mod === 'ag') return { data: null, error: { message: 'TypeError: Failed to fetch' } };
    if (ekle.title === 'bozuk') return { data: null, error: { code: '23514', message: 'violates check constraint' } };
    if (D.items.some(function (x) { return x.id === ekle.id; })) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "tp_items_pkey"' } };
    ekle.no = D.items.length + 1; D.items.push(ekle); return mod === 'yanitkayip' ? { data: null, error: { message: 'TypeError: Failed to fetch' } } : { data: ekle, error: null };
  })().then(ok, no); } }; return q; }
window.supabaseClient = { auth: { getSession: async function () { return { data: { session: { user: U, expires_at: 4102444800 } } }; } }, from: sorgu, storage: { from: function () { return { upload: async function (p) { if (D.mod === 'ag') return { error: { message: 'Failed to fetch' } }; D.yuk.push(p); return { error: null }; }, remove: async function () { return {}; } }; } } };
${once || ''}
</script><script src="/js/acadex-test.js"></script><script>
var $ = function (s) { return document.querySelector('#axt ' + s); }, R = {}, HATA = [];
addEventListener('error', function (e) { HATA.push(e.message); }); addEventListener('unhandledrejection', function (e) { HATA.push(String(e.reason)); });
var olana = async function (f, ms) { for (var t = 0; t < (ms || 6000); t += 40) { if (f()) return true; await bekle(40); } return false; };
var yaz = function (s) { var e = $('[data-k=title]'); e.value = s; e.dispatchEvent(new Event('input', { bubbles: true })); };
var ac = function (b) { $('.fab').click(); $('[data-axt-kind=hata]').click(); if (b) yaz(b); };
var kapat = function () { $('[data-axt-close]').click(); }, gonder = function () { $('[data-axt-save]').click(); };
var gorsel = async function (n) { var dt = new DataTransfer(); for (var i = 0; i < n; i++) { var c = document.createElement('canvas'); c.width = c.height = 40; var b = await new Promise(function (r) { c.toBlob(r); }); dt.items.add(new File([b], i + '.png', { type: 'image/png' })); } var f = $('[data-axt-file]'); f.files = dt.files; f.dispatchEvent(new Event('change', { bubbles: true })); await olana(function () { return document.querySelectorAll('#axt .shot').length === n; }); };
var kuyruk = function () { return new Promise(function (ok) { var r = indexedDB.open('axt', 1); r.onsuccess = function () { var g = r.result.transaction('kuyruk').objectStore('kuyruk').getAll(); g.onsuccess = function () { ok(g.result.map(function (x) { return x.kayit.title + ':' + x.gorsel.length; }).sort()); }; }; }); };
var cevrim = function () { dispatchEvent(new Event('online')); }, ad = function () { return D.items.map(function (x) { return x.title; }).sort(); };
(async function () { try { if (!await olana(function () { return $('.fab'); })) throw new Error('düğme yok'); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script></body></html>`;
/* gerçek saat: sayfa yerel sunucudan açılır, sonucu POST eder (sanal saat IndexedDB ile çalışmıyor) */
const kos = (ad, govde, once) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'axt-')); let c = null, t = 0;
  const bit = (f, v) => { clearTimeout(t); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); if (c) { c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); } else f(v); };
  const srv = http.createServer((q, y) => {
    if (q.url === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    if (q.url === '/') { y.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return y.end(SAYFA(govde, once)); }
    if (q.url === '/js/acadex-test.js') { y.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }); return y.end(js); }
    y.writeHead(404); y.end();
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--window-size=1000,800', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/'], { stdio: 'ignore' });
    t = setTimeout(() => bit(rej, new Error(ad + ': 60 sn içinde sonuç yok')), 60000);
  });
});
if (!CHROME) console.log('  ATLANDI  C Chrome testleri (Chrome yok)');
else {
  test('C1 gönderirken kapatma ve ikinci form (K1, K2): kayıt beklemede, ikinci form ve görüntüleri kendinde', async () => {
    const r = await kos('c1', `D.mod = 'ag'; D.gec = 300; ac('BIRINCI'); gonder(); await bekle(60); kapat(); ac('IKINCI'); await gorsel(2); await bekle(900);
      R.kuyruk = await kuyruk(); R.form = $('[data-k=title]').value; R.gorsel = document.querySelectorAll('#axt .shot').length; D.mod = 'ok'; D.gec = 0; cevrim(); await olana(function () { return D.items.length; }); await bekle(200); R.son = await kuyruk(); R.sunucu = ad();`);
    assert.deepEqual([r.kuyruk, r.form, r.gorsel, r.son, r.sunucu], [['BIRINCI:0'], 'IKINCI', 2, [], ['BIRINCI']]);
  });
  test('C2 kuyruk boşalırken yeni kayıt (K3) ve yanıtı kaybolan gönderim (K4)', async () => {
    const r = await kos('c2', `D.mod = 'ag'; ac('A kaydı'); gonder(); await olana(function () { return $('.ok'); }); D.mod = 'ok'; D.gec = 700; cevrim(); await bekle(150); $('[data-axt-again]').click(); $('[data-axt-kind=hata]').click(); yaz('B kaydı'); D.mod = 'ag'; gonder(); await bekle(1800); R.ara = await kuyruk();
      D.mod = 'yanitkayip'; D.gec = 0; cevrim(); await bekle(500); R.kayip = [ad(), await kuyruk()]; D.mod = 'ok'; cevrim(); await bekle(500); R.son = [ad(), await kuyruk()];`);
    assert.deepEqual(r.ara, ['B kaydı:0']); assert.deepEqual(r.kayip, [['A kaydı', 'B kaydı'], ['B kaydı:0']]); assert.deepEqual(r.son, [['A kaydı', 'B kaydı'], []], 'ikinci kopya açılmaz');
  });
  test('C3 görüntü çevrimdışı saklanır (K5); reddedilen kayıt ötekini tutmaz (K6)', async () => {
    const r = await kos('c3', `D.mod = 'ag'; ac('bozuk'); gonder(); await olana(function () { return $('.ok'); }); $('[data-axt-again]').click(); $('[data-axt-kind=hata]').click(); yaz('saglam'); await gorsel(3); gonder(); await olana(function () { return $('.ok'); }); R.ara = await kuyruk(); D.mod = 'ok'; cevrim(); await bekle(900); R.son = await kuyruk(); R.sunucu = ad(); R.g = D.items[0].shots.length; R.yol = D.items[0].shots[0].indexOf(D.items[0].client_id) > 0;`);
    assert.deepEqual([r.ara, r.son, r.sunucu, r.g, r.yol], [['bozuk:0', 'saglam:3'], ['bozuk:0'], ['saglam'], 3, true]);
  });
  test('C4 sunucu susarsa zaman aşımı (K7); Esc taslağı korur (K8)', async () => {
    const r = await kos('c4', `ac('taslak'); await gorsel(1); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })); R.kapandi = !$('.box'); ac(); R.geri = [$('[data-k=title]').value, document.querySelectorAll('#axt .shot').length]; D.gec = 200000; gonder(); R.susta = await olana(function () { return $('.ok'); }, 40000); R.kuyruk = await kuyruk();`);
    assert.deepEqual([r.kapandi, r.geri, r.susta, r.kuyruk], [true, ['taslak', 1], true, ['taslak:1']]);
  });
  test('C5 canlıdaki #100 sürümünün cihazda bıraktıkları: kayıt, görüntü, kimlik ve düğmenin yeri korunur; gitmiş kayıt çoğalmaz', async () => {
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const once = `var E = function (id, t, g) { var k = { kind: 'hata', title: t, page: 'Genel', device: 'telefon', detail: {}, source: 'uygulama', reporter_email: 'b@t.dev' }; if (id) k.id = id; return { kayit: k, gorsel: g ? [{ url: '${PNG}', type: 'image/png', ext: 'png' }] : [], t: 1 }; };
      localStorage.setItem('axt-kuyruk', JSON.stringify([E('30000000-0000-4000-8000-000000000001', 'gitmisti'), E('30000000-0000-4000-8000-000000000002', 'bekliyordu', 1), E('', 'kimliksiz 27.11')]));
      localStorage.setItem('axt-yer', JSON.stringify({ x: .5, y: .25 })); D.items.push({ id: '30000000-0000-4000-8000-000000000001', no: 1, title: 'gitmisti' });`;
    const r = await kos('c5', `await olana(function () { return D.items.length === 3; }); await bekle(400); R.ad = ad(); R.k = await kuyruk(); R.ls = localStorage.getItem('axt-kuyruk'); var b = D.items.filter(function (x) { return x.title === 'bekliyordu'; })[0]; R.b = [b.id, b.shots.length, b.reporter_email]; var q = $('.fab').getBoundingClientRect(); R.yer = [Math.round((q.left + q.width / 2) / innerWidth * 100), Math.round((q.top + q.height / 2) / innerHeight * 100)]; R.ekip = Object.keys(JSON.parse(localStorage.getItem('axt-ekip'))).sort().join();`, once);
    assert.deepEqual([r.ad, r.k, r.ls], [['bekliyordu', 'gitmisti', 'kimliksiz 27.11'], [], null]); assert.deepEqual(r.b, ['30000000-0000-4000-8000-000000000002', 1, 'b@t.dev']); assert.deepEqual(r.yer, [50, 25]); assert.equal(r.ekip, 'ekip,email,me,t', 'axt-ekip biçimi #100 ile aynı');
  });
}

summary();
