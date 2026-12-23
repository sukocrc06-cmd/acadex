/* ==========================================================================
   ACADEX — SÜRELİ DENEME HESAPLARI TESTLERİ (tests/deneme-hesap.js), 23.12.2026
   Süre metinleri, arayüzün sayfalara bağlanması ve SQL/fonksiyon güvenlik sözleşmesi.
   Çalıştırma:  node tests/deneme-hesap.js
   ========================================================================== */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
let n = 0, kotu = 0; const test = (ad, f) => { try { f(); n++; console.log('  ok    ' + ad); } catch (e) { kotu++; console.log('  FAIL  ' + ad + '\n        ' + e.message); } };
const SQL = read('supabase/migrations/20261223_deneme_hesaplari.sql'), FN = read('supabase/functions/deneme-hesap/index.ts');

test('kullanıcı: kalan süre ve bitiş metni', () => {
  const sb = {}; sb.window = sb; vm.createContext(sb); vm.runInContext(read('js/acadex-deneme.js'), sb); const D = sb.AXDENEME;
  assert.equal(D.kalanYazi(7 * 86400 - 1), '6 gün'); assert.equal(D.kalanYazi(90000), '1 gün 1 saat'); assert.equal(D.kalanYazi(3660), '1 saat 1 dk'); assert.equal(D.kalanYazi(59), '1 dakikadan az'); assert.equal(D.kalanYazi(-5), '1 dakikadan az');
  assert.match(D.bitisMetni('yonetici')[0], /kapatıldı/); assert.match(D.bitisMetni('sure')[0], /doldu/);
});
test('yönetim: menüye Kullanıcılar\'dan sonra eklenir; süre, kalan ve hazır mesaj', () => {
  const NAV = [{ k: 'users' }, { k: 'reports' }], A = { NAV, TITLES: {}, IC: {}, VIEWS: {}, ACTION: {} };
  const sb = { AXADM: A, document: { getElementById: () => ({}) } }; sb.window = sb; vm.createContext(sb); vm.runInContext(read('js/admin-deneme.js'), sb); const T = sb.AXDENEME_ADMIN_TEST;
  assert.deepEqual(NAV.map((x) => x.k), ['users', 'deneme', 'reports']); assert.equal(typeof A.VIEWS.deneme, 'function'); assert.ok(A.ACTION.deneme_bitti);
  assert.equal(T.sureYaz(1500), '1 gün 1 saat'); assert.equal(T.sureYaz(120), '2 saat'); const s = Date.parse('2027-01-01T00:00:00Z');
  assert.equal(T.kalan('2027-01-08T00:00:00Z', s), '7 gün kaldı'); assert.equal(T.kalan('2027-01-01T05:00:00Z', s), '5 saat kaldı'); assert.equal(T.kalan('2026-12-31T00:00:00Z', s), 'kapanıyor');
  const m = T.mesaj({ ad: 'Ayşe', email: 'a@x.com', password: 'Ab3d-xxxx', dakika: 10080, adres: 'https://x/login.html' }); ['Ayşe', 'a@x.com', 'Ab3d-xxxx', '7 gün', 'https://x/login.html'].forEach((x) => assert.ok(m.includes(x), x));
});
test('sayfa bağlantıları: admin, erişim betiği, giriş hatası', () => {
  const H = read('admin.html'); assert.ok(H.indexOf('js/admin-deneme.js') > H.indexOf('js/admin-app.js'));
  assert.match(read('js/admin-app.js'), /window\.AXADM = \{ ACTION: ACTION,/); assert.match(read('js/acadex-erisim.js'), /'acadex-deneme\.js'/); assert.match(read('js/auth.js'), /msg\.includes\("banned"\)/);
});
test('SQL: tablo dışarıya kapalı, iç fonksiyonlar çağrılamaz, yönetici fonksiyonlarının hepsi yetki sorar', () => {
  assert.match(SQL, /enable row level security/); assert.match(SQL, /revoke all on table public\.deneme_hesaplari from anon, authenticated/); assert.doesNotMatch(SQL, /create policy/);
  for (const f of ['deneme_paket_yaz(uuid)', 'deneme_kapat_ic(uuid, text)', 'deneme_ac_ic(uuid)', 'deneme_baslat_ic(uuid, timestamptz)', 'deneme_tara()']) assert.ok(SQL.match(/revoke all on function public\.deneme_paket_yaz[^;]+from public, anon, authenticated/)[0].includes(f), f);
  const adm = SQL.split('create or replace function public.').filter((x) => x.startsWith('admin_')); assert.equal(adm.length, 6); adm.forEach((x) => assert.match(x.slice(0, 700), /begin\s+perform public\.admin_guard\(\);/, x.slice(0, 30)));
  assert.match(SQL, /banned_until = now\(\) \+ interval '100 years'/); assert.match(SQL, /delete from auth\.sessions/); assert.match(SQL, /cron\.schedule\('deneme-hesap-tara', '\* \* \* \* \*'/);
});
test('sunucu fonksiyonu: yalnız yönetici, var olan hesaba dokunmaz, yarım kalırsa hesabı siler, şifreyi kayda yazmaz', () => {
  assert.match(FN, /if \(!me\?\.is_admin\) return json\([^)]+\}, 403\)/); assert.match(FN, /varOlan\?\.length[\s\S]+409\)/); assert.match(FN, /if \(kurErr\) \{\s+await srv\.auth\.admin\.deleteUser/);
  assert.doesNotMatch(FN, /console\.|p_details: \{[^}]*password/);
});
console.log('\n' + n + ' test gecti' + (kotu ? ' (BASARISIZ olanlar var)' : '')); process.exit(kotu ? 1 : 0);
