/* ==========================================================================
   tests/cad-bulut.js — Acadex CAD + Atölye bulut kaydı (02.12.2026)
   A) Atölye birleştirmesi ilerleme kaybetmez (cad/atolye/atolye-bulut.js → ABULUT.birlestir)
   B) Migration: RLS yalnız sahip, misafir yazamaz, iyimser kilit, kova klasörü kullanıcıya ait
   C) Sayfalar: supabase-js + supabase-config + bulut modülü doğru sırada; acadia-mimar fonksiyonu repoda
   Çalıştır: node tests/cad-bulut.js
   ========================================================================== */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8');
let gec = 0, kal = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };

/* --- A: birleştirme --- */
const ABULUT = (() => {
  const win = { ATL: {}, addEventListener() {}, console };
  win.window = win;
  win.document = { addEventListener() {}, hidden: false };
  win.localStorage = { length: 0, key: () => null, getItem: () => null, setItem() {} };
  win.sessionStorage = { getItem: () => null, setItem() {} };
  win.supabaseClient = { auth: { getSession: () => new Promise(() => {}), onAuthStateChange() {} } };
  vm.createContext(win);
  vm.runInContext('var supabaseClient = window.supabaseClient;' + read('cad/atolye/atolye-bulut.js'), win);
  return win.ABULUT;
})();

t('A1 okunan/izlenen konular birleşir, test puanında en iyisi kalır', () => {
  const b = ABULUT.birlestir(
    { ders: { ok: { 'yapi-0-0': 5 }, izl: {}, test: { 'yapi-0-0': 40, 'kent-0-1': 90 } } },
    { ders: { ok: { 'tarih-1-2': 9 }, izl: { 'yapi-0-0': 3 }, test: { 'yapi-0-0': 80 } } });
  assert.deepEqual(Object.keys(b.ders.ok).sort(), ['tarih-1-2', 'yapi-0-0']);
  assert.equal(b.ders.izl['yapi-0-0'], 3);
  assert.equal(b.ders.test['yapi-0-0'], 80);
  assert.equal(b.ders.test['kent-0-1'], 90);
});
t('A2 alıştırma/jüri/CAD puanlarında en iyisi; yalnız bir tarafta olan korunur', () => {
  const b = ABULUT.birlestir({ juri: { p1: 60 }, cadak: { m1: 100 } }, { juri: { p1: 85, p2: 70 }, alis: { a: 50 } });
  assert.deepEqual(JSON.parse(JSON.stringify(b.juri)), { p1: 85, p2: 70 });
  assert.equal(b.cadak.m1, 100);
  assert.equal(b.alis.a, 50);
});
t('A3 notlar ve tekrar kartları kayıt kayıt en yenisi; günlük XP gün gün en büyüğü, taban sıfırlanır', () => {
  const b = ABULUT.birlestir(
    { 'ek.not': { k1: { n: 'eski', t: 1 }, k2: { n: 'yerel', t: 5 } }, 'ek.srs': { k: { q1: { kutu: 3, son: 10 } } }, 'ek.gunluk': { gun: { '2026-12-01': 20 }, sonXp: 700, hedef: 50, rekor: 3 } },
    { 'ek.not': { k1: { n: 'yeni', t: 9 } }, 'ek.srs': { k: { q1: { kutu: 1, son: 4 }, q2: { kutu: 2, son: 2 } } }, 'ek.gunluk': { gun: { '2026-12-01': 35, '2026-11-30': 10 }, sonXp: 900, hedef: 30, rekor: 7 } });
  assert.equal(b['ek.not'].k1.n, 'yeni'); assert.equal(b['ek.not'].k2.n, 'yerel');
  assert.equal(b['ek.srs'].k.q1.kutu, 3); assert.equal(b['ek.srs'].k.q2.kutu, 2);
  assert.equal(b['ek.gunluk'].gun['2026-12-01'], 35); assert.equal(b['ek.gunluk'].gun['2026-11-30'], 10);
  assert.equal(b['ek.gunluk'].sonXp, null, 'birleşimden gelen XP bugünün kazancı sayılmamalı');
  assert.equal(b['ek.gunluk'].hedef, 50, 'yerel hedef tercihi korunur');
  assert.equal(b['ek.gunluk'].rekor, 7);
});
t('A4 stüdyo projeleri kimliğe göre birleşir (son güncellenen)', () => {
  const b = ABULUT.birlestir({ studyo: [{ id: 's1', ad: 'eski', t: 1 }, { id: 's2', ad: 'yalnız yerel', t: 1 }] }, { studyo: [{ id: 's1', ad: 'yeni', t: 5 }, { id: 's3', ad: 'yalnız bulut', t: 2 }] });
  const m = Object.fromEntries(b.studyo.map((p) => [p.id, p.ad]));
  assert.deepEqual(m, { s1: 'yeni', s2: 'yalnız yerel', s3: 'yalnız bulut' });
});
t('A5 birleştirme idempotent (aynı veriyle ikinci kez değişmez: yenileme döngüsü yok)', () => {
  const y = { ders: { ok: { a: 1 }, izl: {}, test: { a: 50 } }, juri: { p: 70 }, 'ek.gunluk': { gun: { d: 5 }, sonXp: null, hedef: 30, rekor: 1 } };
  const u = { ders: { ok: { b: 2 }, izl: {}, test: { a: 60 } }, juri: { p: 90 } };
  const b1 = ABULUT.birlestir(y, u), b2 = ABULUT.birlestir(b1, u);
  assert.deepEqual(JSON.parse(JSON.stringify(b2)), JSON.parse(JSON.stringify(b1)));
});

/* --- B: migration --- */
const sql = read('supabase/migrations/20261202_cad_bulut.sql');
t('B1 iki tabloda da RLS açık, politika yalnız sahip (auth.uid())', () => {
  for (const tb of ['cad_projeler', 'atolye_ilerleme']) {
    assert.match(sql, new RegExp('alter table public\\.' + tb + ' enable row level security'));
    assert.match(sql, new RegExp('create policy ' + tb + '_sahip on public\\.' + tb + ' for all to authenticated\\s+using \\(user_id = auth\\.uid\\(\\)\\) with check \\(user_id = auth\\.uid\\(\\)\\)'));
  }
});
t('B2 misafir (anonim) oturum yazamaz: ekle/değiştir/sil kısıtlayıcı politikaları ve kova', () => {
  for (const tb of ['cad_projeler', 'atolye_ilerleme']) for (const p of ['ekleyemez', 'degistiremez', 'silemez'])
    assert.match(sql, new RegExp('create policy zz_misafir_' + p + ' on public\\.' + tb + ' as restrictive'));
  assert.equal((sql.match(/not public\.misafir_mi\(\)/g) || []).length >= 9, true);
});
t('B3 iyimser kilit: sürümsüz ya da eski sürümlü yazma var olan satırı ezmez; silinmiş satır canlanır', () => {
  assert.match(sql, /if r\.silindi is null and \(p_surum is null or p_surum <> r\.surum\) then/);
  assert.match(sql, /'cakisma', true/);
  assert.match(sql, /new\.surum := old\.surum \+ 1/);
  assert.match(sql, /grant execute on function public\.cad_proje_yaz\([^)]*\) to authenticated/);
  assert.match(sql, /revoke all on function public\.cad_proje_yaz\([^)]*\) from public, anon/);
});
t('B4 kova özel ve klasör kullanıcıya ait (<uid>/...)', () => {
  assert.match(sql, /values \('cad', 'cad', false/);
  assert.equal((sql.match(/\(storage\.foldername\(name\)\)\[1\] = auth\.uid\(\)::text/g) || []).length, 4);
});
t('B5 boyut ve sayı sınırları var (6 MB satır, 200 proje, 1 MB ilerleme)', () => {
  assert.match(sql, /octet_length\(veri::text\) <= 6291456/);
  assert.match(sql, />= 200 then/);
  assert.match(sql, /octet_length\(veri::text\) <= 1048576/);
});

/* --- C: sayfalar --- */
t('C1 CAD: supabase-js → supabase-config → cad-bulut sırası; istemci aynı satır sınırını kullanır', () => {
  const h = read('cad/index.html'), a = h.indexOf('supabase-js@2'), b = h.indexOf('../js/supabase-config.js'), c = h.indexOf('cad-bulut.js');
  assert.ok(a > 0 && a < b && b < c, 'yükleme sırası');
  const js = read('cad/cad-bulut.js');
  assert.match(js, /rpc\('cad_proje_yaz'/); assert.match(js, /MAX_SATIR = 5500000/);
  assert.ok(5500000 < 6291456, 'istemci sınırı sunucu sınırının altında');
});
t('C2 Atölye: supabase-js → ../../js/supabase-config.js → atolye-bulut', () => {
  const h = read('cad/atolye/index.html'), a = h.indexOf('supabase-js@2'), b = h.indexOf('../../js/supabase-config.js'), c = h.indexOf('atolye-bulut.js');
  assert.ok(a > 0 && a < b && b < c);
});
t('C3 acadia-mimar fonksiyonu repoda; oturum zorunlu, anahtar sunucuda', () => {
  const f = read('supabase/functions/acadia-mimar/index.ts');
  assert.match(f, /auth\.getUser\(\)/); assert.match(f, /Deno\.env\.get\('GROQ_API_KEY'\)/);
  assert.match(read('cad/index.html'), /functions\/v1\/acadia-mimar/);
});
t('C4 yan menüde CAD · Atölye ve bölüm eşlemesi (Mimarlık → cad)', () => {
  assert.match(read('dashboard.html'), /id="side-cad"><a href="cad\/atolye\/"/);
  assert.match(read('js/acadex-bolumler.js'), /var LABS = \['medlab', 'finans', 'cad'\]/);
});

/* --- D: Cloudflare Pages --- */
t('D1 Cloudflare paketi cad/ klasörünü yayına alır; bulut ve eklenti dosyaları dışlanmaz', () => {
  const { neden, KOK_KLASOR } = require(path.join(kok, 'tools', 'cloudflare-paketle.js'));
  assert.ok(KOK_KLASOR.has('cad'));
  for (const f of ['cad/index.html', 'cad/cad-ek.js', 'cad/cad-ek2.js', 'cad/cad-bulut.js', 'cad/atolye/index.html', 'cad/atolye/atolye-ek.js', 'cad/atolye/atolye-bulut.js', 'cad/atolye/dersler/yapi.js'])
    assert.equal(neden(f, () => read(f)), null, f + ' yayına girmeli');
});
t('D2 giriş dönüşü izin listesinde (?sonra=cad); CAD önbelleği yeniden doğrulanır', () => {
  assert.match(read('js/auth.js'), /cad: 'cad\/', atolye: 'cad\/atolye\/'/);
  assert.match(read('cad/cad-bulut.js'), /login\.html\?sonra=cad/);
  assert.match(read('_headers'), /\/cad\/\*\r?\n\s+Cache-Control: no-cache, must-revalidate/);
});

console.log('\n' + gec + ' test gecti' + (kal ? ' (' + kal + ' BASARISIZ)' : ''));
if (kal) process.exit(1);
