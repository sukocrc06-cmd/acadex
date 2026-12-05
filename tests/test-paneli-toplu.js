/* ==========================================================================
   ACADEX — TEST PANELİ: TOPLU DURUM DEĞİŞTİRME (tests/test-paneli-toplu.js), 05.12.2026

   NEDEN VAR: bir seferde 40+ hata düzeltilince her kaydı tek tek açıp "Düzeltildi" demek gerekiyordu. panel.html'de
   "Toplu seç": "125, 126, 130-136" yazılır ya da kartlara dokunulur, hepsi tek seferde değişir. Korunanlar:
     - kapanmış kayıt yanlış numarayla geri açılmaz; olmayan numara yazılınca uygulanmadan söylenir
     - ekranda görülen durumdan farklıysa (o arada başkası değiştirdiyse) satıra dokunulmaz
     - bağlantı yarıda koparsa yazılmayanlar seçili kalır; son işlem geri alınabilir
     - bildirene 40 ayrı telefon bildirimi değil tek bildirim gider (20261209_test_paneli_toplu.sql)
   Çalıştırma:  node tests/test-paneli-toplu.js      (B bölümü PGLITE_DIR, C bölümü Chrome ister; yoksa ATLANDI)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const panel = read('panel.html'), GOC = 'supabase/migrations/20261209_test_paneli_toplu.sql';

/* ---------- A: numara okuma ---------- */
const blok = panel.slice(panel.indexOf('/* TOPLU NO başı */'), panel.indexOf('/* TOPLU NO sonu */'));
const { noCoz, noYaz } = new Function(blok + '; return { noCoz: noCoz, noYaz: noYaz };')();
test('A1 numaralar: virgül, boşluk, satır, #, aralık; yineleme ve ters aralık', () => {
  assert.deepEqual(noCoz('125,126,127'), [125, 126, 127]); assert.deepEqual(noCoz('#127 126\n125;125'), [125, 126, 127]);
  assert.deepEqual(noCoz('130-133, 140'), [130, 131, 132, 133, 140]); assert.deepEqual(noCoz('133 – #130'), [130, 131, 132, 133]);
  assert.deepEqual(noCoz('- 107\n- 110'), [107, 110], 'madde işareti aralık sayılmaz'); assert.deepEqual(noCoz('merhaba'), []); assert.deepEqual(noCoz(null), []);
  assert.deepEqual(noCoz('1-999999'), [1, 999999], 'dev aralık açılmaz');
});
test('A2 özet yazısı aralıklı, yeniden okununca aynı', () => {
  const L = [97, 98, 99, 110, 112, 113, 170]; assert.equal(noYaz(L), '97–99, 110, 112, 113, 170'); assert.deepEqual(noCoz(noYaz(L)), L); assert.equal(noYaz([]), '');
});

/* ---------- B: göç ---------- */
const pgDizin = [process.env.PGLITE_DIR, path.join(ROOT, 'node_modules')].filter(Boolean).find((d) => fs.existsSync(path.join(d, '@electric-sql/pglite/package.json')));
if (!pgDizin) console.log('  ATLANDI  B göç testleri (PGLITE_DIR yok)');
else test('B1 toplu değişiklikte kişi başına tek bildirim; üçe kadar tek tek; yeni kayıt, atama ve geçmiş aynı', async () => {
  const s = read('tests/test-paneli-saglam.js'), T = /const TABAN = `([\s\S]*?)`;/.exec(s)[1], K = new Function(/const K = \{[^\n]*\};/.exec(s)[0] + ' return K;')();
  const { PGlite } = await import(pathToFileURL(path.join(pgDizin, '@electric-sql/pglite/dist/index.js')).href), { pgcrypto } = await import(pathToFileURL(path.join(pgDizin, '@electric-sql/pglite/dist/contrib/pgcrypto.js')).href);
  const db = new PGlite({ extensions: { pgcrypto } }); await db.exec(T);
  for (const f of ['20261024c_test_paneli.sql', '20261024d_test_paneli_2.sql', '20261127_tp_bildiren.sql', '20261022_exam_question_feedback.sql', '20261028_canli_destek.sql', '20261208_test_paneli_3.sql']) await db.exec(read('supabase/migrations/' + f));
  await db.exec(read(GOC)); await db.exec(read(GOC));
  for (const k in K) await db.query('insert into auth.users values ($1,$2)', K[k]);
  await db.exec("insert into tp_members(email,name) values ('sevval@t.dev','Şevval'),('asude@t.dev','Asude')");
  const kim = async (k, q, p) => { await db.exec('reset role'); await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ sub: K[k][0], email: K[k][1] })]); await db.exec('set role authenticated'); try { return (await db.query(q, p || [])).rows; } finally { await db.exec('reset role'); } };
  const g = async () => { const r = (await db.query('select uid, baslik, govde from giden order by baslik')).rows; await db.exec('delete from giden'); return r.map((x) => [Object.keys(K).find((k) => K[k][0] === x.uid), x.baslik, x.govde]); };
  await kim('sev', "insert into tp_items(kind,title) select 'hata','kayıt '||i from generate_series(1,40) i"); assert.equal((await g()).length, 40, 'yeni kayıt sahibe tek tek');
  await kim('asu', "insert into tp_items(kind,title) values ('hata','asudenin')"); await g();
  const r = await kim('asu', "update tp_items set status='duzeltildi' where status='yeni' returning no"); assert.equal(r.length, 41);
  let b = await g(); assert.equal(b.length, 1, 'asude kendi yaptığını almaz'); assert.deepEqual(b[0].slice(0, 2), ['sev', '40 kayıt → Düzeltildi']); assert.match(b[0][2], /^Tekrar bakar mısın\? #1, #2, /);
  assert.equal((await db.query("select count(*)::int n from tp_history where action='durum' and to_status='duzeltildi'")).rows[0].n, 41, 'geçmiş kayıt başına');
  await kim('asu', "update tp_items set status='inceleniyor' where no in (1,2)"); b = await g(); assert.deepEqual(b.map((x) => x[1]), ['#1 → İnceleniyor', '#2 → İnceleniyor']);
  await kim('asu', "update tp_items set priority='acil' where no < 20"); assert.deepEqual(await g(), [], 'durum değişmediyse bildirim yok');
  await kim('sahip', "update tp_items set assignee_email='asude@t.dev' where no=3"); assert.deepEqual((await g()).map((x) => x.slice(0, 2)), [['asu', '#3 sana atandı']]);
  await db.exec('drop table giden'); assert.equal((await kim('asu', "update tp_items set status='yeni' where no < 11 returning no")).length, 10, 'bildirim hatası kaydı düşürmez');
});

/* ---------- C: gerçek Chrome, taklit sunucu ---------- */
const CHROME = [process.env.CHROME_PATH, '/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const TAKLIT = `<script>
var bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
/* 1-96 kapalı, 97-172 açık; #150 inceleniyor */
var D = { kop: 0, cagri: 0, items: Array.from({ length: 172 }, function (x, i) { var n = i + 1; return { id: 'id-' + n, no: n, kind: 'hata', title: 'Kayıt ' + n, status: n < 97 ? 'dogrulandi' : n === 150 ? 'inceleniyor' : 'yeni', page: n < 97 ? 'Bugün' : 'Kids · Oyunlar', device: '', detail: {}, shots: [], priority: 'normal', author_email: 'b@t.dev', reporter_email: 'b@t.dev', created_at: '2026-12-01T10:00:00Z' }; }) };
var M = [{ email: 'a@t.dev', name: 'Ayşe', color: '#1A2A5C', role: 'owner' }, { email: 'b@t.dev', name: 'Bora', color: '#E06AA0', role: 'tester' }];
function sorgu(t) { var f = [], y = null, a = 0, b = 1e9, q = { select: function () { return q; }, order: function () { return q; }, limit: function () { return q; }, single: function () { return q; }, range: function (x, z) { a = x; b = z; return q; }, eq: function (k, v) { f.push(function (o) { return o[k] === v; }); return q; }, in: function (k, L) { f.push(function (o) { return L.indexOf(o[k]) >= 0; }); return q; }, update: function (v) { y = v; return q; },
  then: function (ok, no) { return (async function () {
    if (t === 'tp_members') return { data: M, error: null }; if (t !== 'tp_items') return { data: [], error: null };
    var L = D.items.filter(function (o) { return f.every(function (g) { return g(o); }); });
    if (y) { D.cagri++; await bekle(30); if (D.kop && D.cagri >= D.kop) return { data: null, error: { message: 'TypeError: Failed to fetch' } }; L.forEach(function (o) { Object.assign(o, y); }); }
    return { data: JSON.parse(JSON.stringify(L.slice(a, b + 1))), error: null };
  })().then(ok, no); } }; return q; }
var ses = { user: { id: 'u1', email: 'a@t.dev' } }, kanal = { on: function () { return kanal; }, subscribe: function () { return kanal; } };
window.supabase = { createClient: function () { return { from: sorgu, channel: function () { return kanal; }, removeChannel: function () {}, storage: { from: function () { return {}; } }, auth: { getSession: async function () { return { data: { session: ses } }; }, onAuthStateChange: function () {}, signOut: async function () {} } }; } };
</script>`;
const SUR = (govde) => `<script>
var $ = function (s) { return document.querySelector(s); }, R = {}, HATA = [], SOR = []; window.confirm = function (m) { SOR.push(m); return true; };
addEventListener('error', function (e) { HATA.push(e.message); }); addEventListener('unhandledrejection', function (e) { HATA.push(String(e.reason)); });
var olana = async function (f) { for (var t = 0; t < 6000; t += 30) { if (f()) return true; await bekle(30); } throw new Error('olmadı: ' + f); };
var yaz = function (s) { $('#tno').value = s; $('#tform').requestSubmit(); }, sec = function () { return parseInt($('.tp-ozet b').textContent, 10); }, not = function () { return ($('.tp-not') || {}).textContent || ''; }, dur = function (s) { return D.items.filter(function (x) { return x.status === s; }).map(function (x) { return x.no; }); };
(async function () { try { await olana(function () { return $('#ftoplu') && $('.it[data-id]'); }); $('#ftoplu').click(); ${govde} } catch (e) { R.hata = String(e && e.stack || e); } R.js = HATA; R.sor = SOR; if (!/goster/.test(location.hash)) fetch('/sonuc', { method: 'POST', body: JSON.stringify(R) }); })();
</script>`;
const sayfa = (govde) => panel.replace(/<script src="https:\/\/cdn\.jsdelivr[^>]*><\/script>/, () => TAKLIT).replace('</body>', () => SUR(govde) + '</body>');
const kos = (govde) => new Promise((res, rej) => {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'tpt-')); let c = null, t = 0;
  const bit = (f, v) => { clearTimeout(t); srv.close(); srv.closeAllConnections(); c.once('exit', () => { try { fs.rmSync(W, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (x) {} f(v); }); c.kill(); };
  const srv = http.createServer((q, y) => {
    if (q.url === '/sonuc') { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => { y.end(); const r = JSON.parse(b); if (r.hata || r.js.length) bit(rej, new Error(r.hata || r.js.join(' | '))); else bit(res, r); }); return; }
    if (q.url === '/') { y.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return y.end(sayfa(govde)); }
    y.writeHead(404); y.end();
  });
  srv.listen(0, '127.0.0.1', () => {
    c = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--window-size=1200,900', '--user-data-dir=' + path.join(W, 'prof'), 'http://127.0.0.1:' + srv.address().port + '/'], { stdio: 'ignore' });
    t = setTimeout(() => bit(rej, new Error('60 sn içinde sonuç yok')), 60000);
  });
});
module.exports = { sayfa };
if (!CHROME) console.log('  ATLANDI  C Chrome testleri (Chrome yok)');
else {
  test('C1 yazarak seçim: bulunmayan söylenir, kapalı atlanır, hepsi tek seferde; geri alınır', async () => {
    const r = await kos(`yaz('97-107, 110 #111, 150, 12, 999'); R.sec = sec(); R.not = not(); R.kart = document.querySelectorAll('.it.sec').length; $('#tno').value = '112'; $('#tuyg').click();
      await olana(function () { return $('#tgeri'); }); R.duz = dur('duzeltildi'); R.on2 = D.items[11].status; R.kalan = sec(); R.cagri = D.cagri; R.sutun = document.querySelectorAll('[data-col=duzeltildi] .it').length;
      $('#tgeri').click(); await olana(function () { return !$('#tgeri'); }); R.geri = dur('duzeltildi'); R.inc = dur('inceleniyor');`);
    assert.equal(r.sec, 15); assert.equal(r.kart, 15); assert.match(r.not, /Böyle kayıt yok: #999/);
    assert.deepEqual(r.duz, [97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 110, 111, 112, 150]); assert.equal(r.on2, 'dogrulandi', 'kapalı kayıt açılmaz'); assert.equal(r.sutun, 15); assert.equal(r.cagri, 2, 'yeni + inceleniyor: iki istek');
    assert.match(r.sor[0], /^15 kayıt "Düzeltildi" yapılacak:\n#97–107, 110–112, 150\n\nKapalı olduğu için atlanacak: #12$/); assert.equal(r.kalan, 0);
    assert.deepEqual(r.geri, []); assert.deepEqual(r.inc, [150], 'geri alınca eski durumuna');
  });
  test('C2 dokunarak seçim ayrıntıyı açmaz; o arada değişene dokunulmaz; kapatınca panel eskisi gibi', async () => {
    const r = await kos(`$('[data-id=id-120]').click(); $('[data-id=id-121]').click(); $('[data-id=id-122]').click(); $('[data-id=id-122]').click(); R.sec = sec(); R.pencere = !!$('.drawer'); D.items[120].status = 'dogrulandi';
      $('#tuyg').click(); await olana(function () { return /Bu arada/.test(not()); }); R.not = not(); R.d = [D.items[119].status, D.items[120].status];
      $('#tsil').click(); $('#thep').click(); R.hep = sec(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); R.bar = !!$('.toplu'); $('[data-id=id-130]').click(); await olana(function () { return $('.drawer'); });`);
    assert.equal(r.sec, 2); assert.equal(r.pencere, false); assert.match(r.not, /dokunulmadı: #121/); assert.deepEqual(r.d, ['duzeltildi', 'dogrulandi']); assert.equal(r.hep, 75, 'yalnız açık kayıtlar'); assert.equal(r.bar, false);
  });
  test('C3 bağlantı yarıda koparsa yazılmayanlar seçili kalır, yeniden uygulanınca tamamlanır', async () => {
    const r = await kos(`yaz('97-172'); D.kop = 2; $('#tuyg').click(); await olana(function () { return not(); }); R.not = not(); R.yazilan = dur('duzeltildi').length; R.kalan = sec(); D.kop = 0; $('#tuyg').click(); await olana(function () { return sec() === 0; }); R.son = dur('duzeltildi').length;`);
    assert.equal(r.yazilan, 50); assert.equal(r.kalan, 26); assert.match(r.not, /50 kayıt yazıldı, kalan 26/); assert.equal(r.son, 76);
  });
  test('C4 ayrıntıda sayfa adı o sayfayı yeni sekmede açan bağlantı', async () => {
    const r = await kos(`$('#tsil') && $('#tsil').click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); $('[data-id=id-130]').click(); await olana(function () { return $('.drawer .syol'); }); var a = $('.drawer .syol'); R.a = [a.getAttribute('href'), a.target, a.rel, a.textContent, a.getBoundingClientRect().height];`);
    assert.deepEqual(r.a.slice(0, 4), ['/kids/#oyna', '_blank', 'noopener', 'Kids · Oyunlar']); assert.ok(r.a[4] >= 36, 'parmakla dokunulur');
  });
}
summary();
