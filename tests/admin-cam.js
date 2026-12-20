/* ==========================================================================
   tests/admin-cam.js — Yönetim paneli cam tema + yeni Genel bakış + komut paleti (21.12.2026)
   NEDEN VAR: admin.html'in görünümü ayrı bir katmanda (css/admin-cam.css, js/admin-cam.js); işlevler admin-app.js'te kalır.
   Yeni Genel bakış verisi admin_dashboard(p_gun) (supabase/migrations/20261221_admin_dashboard.sql) yalnız okur ve
   yönetici + iki adımlı doğrulama ister. Fonksiyon kurulmadıysa panel eski admin_overview ile sınırlı çalışmalı.
   Tarayıcı ucu (iki tema, 20 sayfa, palet, telefon 390 px, fonksiyon yokken) sahte Supabase ile Playwright'ta denendi.
   Çalıştır: node tests/admin-cam.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0;
const t = async (ad, fn) => { try { await fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message).split('\n').join('\n        ')); } };

(async () => {
  await t('admin.html: tema ilk boyamadan önce (head), cam css diğerlerinden sonra, admin-cam.js en son; varsayılan cam', () => {
    const h = read('admin.html'), bas = h.indexOf('data-tema'), css = h.indexOf('css/admin.css');
    assert.ok(bas > 0 && bas < css, 'tema betiği stillerden önce'); assert.match(h, /localStorage\.getItem\('acadex\.admin\.tema'\)==='kagit'\?'kagit':'cam'/);
    assert.ok(h.indexOf('css/admin-cam.css') > h.indexOf('css/admin-gorev.css')); assert.ok(h.indexOf('<script src="js/admin-cam.js">') > h.indexOf('<script src="js/admin-gorev.js">'));
    assert.match(read('js/admin-app.js'), /counts: function \(\) \{ return COUNTS; \}, test: function \(\) \{ return TEST; \}, refreshCounts: refreshCounts/);
  });
  await t('admin-cam.css: yalnız html[data-tema=cam] altında boyar (kâğıt tema değişmez), otomatik bölüm dolu ve el kurallarından önce, saydamlık/hareket tercihleri', () => {
    const c = read('css/admin-cam.css'), bas = c.indexOf('/* === OTOMATİK BAŞI'), son = c.indexOf('/* === OTOMATİK SONU === */');
    assert.ok(bas > 0 && son > bas && son < c.indexOf('/* --- cam yüzeyler --- */'), 'otomatik bölüm el kurallarından önce olmalı (el kuralları ezer)');
    const oto = c.slice(bas, son); assert.ok((oto.match(/\{/g) || []).length > 60, 'otomatik kural az'); assert.doesNotMatch(oto, /\.qr\{|switch i::after/, 'QR ve anahtar topuzu beyaz kalır');
    const yalin = c.replace(/\/\*[\s\S]*?\*\//g, '');
    /* tema dışı kurallar yalnız yeni bileşenler (cg-, kp-, tema-b) ve :root renkleri */
    yalin.replace(/@media[^{]*\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean).forEach((sec) => {
      sec.split(',').map((x) => x.trim()).forEach((x) => { if (!x || /^(from|to|\d+%|50%)$/.test(x)) return; assert.ok(/^html\[data-tema(=(cam|kagit))?\]|^\.(cg|kp|tema-b)|^:root|^@keyframes|^@supports/.test(x), 'tema dışı seçici: ' + x); });
    });
    assert.match(c, /prefers-reduced-transparency:reduce/); assert.match(c, /prefers-reduced-motion:reduce/); assert.match(c, /@supports not/);
  });
  await t('admin_dashboard SQL: yalnız okur, admin_guard, security definer + search_path, anon kapalı, tekrar çalıştırılabilir', () => {
    const q = read('supabase/migrations/20261221_admin_dashboard.sql'), g = q.replace(/--.*$/gm, '');
    assert.match(g, /create or replace function public\.admin_dashboard\(p_gun integer default 30\)/); assert.match(g, /security definer set search_path = public/);
    assert.match(g, /perform public\.admin_guard\(\);/); assert.match(g, /least\(greatest\(coalesce\(p_gun, 30\), 7\), 180\)/);
    assert.doesNotMatch(g, /\b(insert|update|delete|truncate|alter|drop)\b/i, 'veri değiştiren deyim var');
    assert.match(g, /revoke all on function public\.admin_dashboard\(integer\) from public, anon;/); assert.match(g, /grant execute on function public\.admin_dashboard\(integer\) to authenticated;/);
    for (const k of ["'seri'", "'modul'", "'huni'", "'aktiflik'", "'isi'", "'akis'", "'saglik'"]) assert.ok(g.includes(k), k);
    assert.match(g, /order by u\.t desc limit 30/, 'akış 30 olayla sınırlı');
  });

  /* admin-cam.js: en küçük DOM taslağıyla yükle */
  const el = () => ({ innerHTML: '', hidden: false, style: {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, appendChild() {}, insertBefore() {}, querySelector: () => null, querySelectorAll: () => [], remove() {}, classList: { add() {}, remove() {}, toggle() {} } });
  const ls = {};
  const yap = (rpc) => {
    const H = { attrs: {}, getAttribute(k) { return this.attrs[k] || null; }, setAttribute(k, v) { this.attrs[k] = v; } };
    const ctx = { console, Math, JSON, Date, Number, String, Array, Object, Error, RegExp, Promise, setTimeout, clearTimeout, performance: { now: () => 0 }, requestAnimationFrame: () => 0,
      localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
      document: { documentElement: H, readyState: 'complete', createElement: el, addEventListener() {}, removeEventListener() {}, body: el(), activeElement: null } };
    ctx.window = ctx; ctx.matchMedia = () => ({ matches: false });
    const VIEWS = {}, gidilen = [];
    ctx.AXADM = { VIEWS, $: () => null, $$: () => [], X: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), NF: (n) => Number(n || 0).toLocaleString('tr-TR'), AGO: () => '1 sa önce', rpc, go: (k) => gidilen.push(k),
      me: () => ({ name: 'Şükrü Çelik' }), counts: () => ({ support_unread: 1, test_open_hata: 36, open_reports: 0, gorev_gecikti: 0, kids_istek: 0 }), refreshCounts: async () => null, dept: (d) => d || 'seçilmedi', NAV: [{ g: 'MASA' }, { k: 'overview', t: 'Genel bakış' }, { k: 'users', t: 'Kullanıcılar' }], IC: {}, finOnly: () => false, userDetail() {} };
    vm.createContext(ctx); vm.runInContext(read('js/admin-cam.js'), ctx, { filename: 'admin-cam.js' });
    return { ctx, VIEWS, H, gidilen };
  };
  const OV = { users_total: 83, active_7d: 9, active_today: 2, docs_total: 62, docs_stuck: 0, cards_total: 134, cards_shared: 3, pages_month: 268, google_users: 3, incomplete: 57, open_reports: 0, unread_messages: 0, by_department: [{ d: 'Business Administration', n: 23 }, { d: '(seçilmedi)', n: 15 }], series: [{ d: '2026-12-20', signups: 1, docs: 2, cards: 3 }, { d: '2026-12-21', signups: 0, docs: 1, cards: 0 }] };
  const gun = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const DASH = (g) => ({ gun: g, seri: gun(2 * g, (i) => ({ d: '2026-12-' + String(1 + (i % 28)).padStart(2, '0'), kayit: i < g ? 1 : 2, belge: i < g ? 0 : 1, ozet: 1, sinav: 0, aktif: i < g ? 4 : 5 })), modul: [{ k: 'belge', n: 16, once: 39, kisi: 6 }, { k: 'cad', n: 19, once: 0, kisi: 2 }], huni: { kayit: 83, profil: 26, belge: 9, ozet: 9, sinav: 5 }, aktiflik: { bugun: 2, hafta: 9, ay: 18, uyuyan: 2, hic: 52 }, isi: [{ g: 1, s: 22, n: 9 }, { g: 3, s: 10, n: 2 }], akis: [{ tur: 'kayit', kim: '<b>x</b>', ne: 'Business Administration', ref: 'u1', t: '2026-12-21T10:00:00Z' }], saglik: { belge_takili: 0, push_hata_24s: 2, push_bekleyen: 0, belge_islenen: 0 } });

  await t('tema: kayıt yoksa cam; kâğıt seçimi hatırlanır; düğmeyle değişir', () => {
    let y = yap(async () => null); assert.equal(y.H.getAttribute('data-tema'), 'cam');
    y.ctx.AXADM.cam.temaDegis(); assert.equal(y.H.getAttribute('data-tema'), 'kagit'); assert.equal(ls['acadex.admin.tema'], 'kagit');
    y = yap(async () => null); assert.equal(y.H.getAttribute('data-tema'), 'kagit'); y.ctx.AXADM.cam.temaDegis(); assert.equal(ls['acadex.admin.tema'], 'cam');
  });
  await t('çizim yardımcıları: tekdüze eğri değerlerin dışına taşmaz; % değişim (yeni, eşit, artış, azalış)', () => {
    const { ctx } = yap(async () => null), C = ctx.AXADM.cam;
    const P = [[0, 100], [10, 100], [20, 0], [30, 100], [40, 100], [50, 50]], d = C.egri(P), ys = (d.match(/-?\d+\.?\d*/g) || []).map(Number).filter((_, i) => i % 2 === 1);
    assert.ok(Math.min(...ys) >= 0 - 1e-9 && Math.max(...ys) <= 100 + 1e-9, 'eğri taştı: ' + Math.min(...ys) + ' ' + Math.max(...ys));
    assert.equal(C.degisim(5, 0).t, 'yeni'); assert.equal(C.degisim(0, 0).t, '—'); assert.equal(C.degisim(12, 10).t, '↑ 20%'); assert.equal(C.degisim(5, 10).s, 'az'); assert.equal(C.degisim(10, 10).s, 'es');
    assert.equal(C.eskiVeri(OV).seri[0].kayit, 1); assert.equal(C.eskiVeri(OV).seri[1].belge, 1);
  });
  await t('Genel bakış (admin_dashboard var): dönem, önceki döneme göre %, huni, halka, modül, ısı, sağlık, akış; adlar kaçışlı', async () => {
    let istenen = null; const y = yap(async (n, a) => { if (n === 'admin_overview') return OV; if (n === 'admin_dashboard') { istenen = a.p_gun; return DASH(a.p_gun); } return null; });
    const m = el(); await y.VIEWS.overview(m); const h = m.innerHTML;
    assert.equal(istenen, 30); assert.match(h, /İyi (geceler|akşamlar|günler)|Günaydın/); assert.match(h, /<em>Şükrü<\/em>/);
    assert.match(h, /data-say="60"/, '30 günde 60 kayıt'); assert.match(h, /↑ 100%/, 'kayıt: 60 ← 30 (önceki dönem)'); assert.match(h, /Etkinleşme hunisi/); assert.match(h, /İlk sınavını çözdü/);
    assert.match(h, /30 günde aktif/); assert.match(h, /CAD projesi/); assert.match(h, /yeni<\/small>/); assert.match(h, /En yoğun: <b>Pazartesi 22:00/);
    assert.match(h, /1 kritik uyarı var/, 'hatalı bildirim kırmızı'); assert.match(h, /data-go="test"[^>]*><span class="isik sari"><\/span><span>Açık test hatası/);
    assert.match(h, /&#60;b&#62;x&#60;\/b&#62;/, 'akışta ad kaçışlı'); assert.doesNotMatch(h, /<b>x<\/b>/); assert.doesNotMatch(h, /kurulmamış/);
    ls['acadex.admin.donem'] = '90'; const y2 = yap(async (n, a) => (n === 'admin_overview' ? OV : DASH(a.p_gun))); const m2 = el(); await y2.VIEWS.overview(m2); assert.match(m2.innerHTML, /son 90 gün/); delete ls['acadex.admin.donem'];
  });
  await t('Genel bakış (admin_dashboard kurulmamış): kurulum notu + admin_overview ile 30 gün; başka hata gizlenmez', async () => {
    const y = yap(async (n) => { if (n === 'admin_overview') return OV; throw { message: 'Could not find the function public.admin_dashboard(p_gun) in the schema cache', code: 'PGRST202' }; });
    const m = el(); await y.VIEWS.overview(m); assert.match(m.innerHTML, /20261221_admin_dashboard\.sql/); assert.match(m.innerHTML, /Bölümlere göre öğrenci/); assert.doesNotMatch(m.innerHTML, /class="cg-huni"/);
    const y2 = yap(async (n) => { if (n === 'admin_overview') return OV; throw { message: 'Yetki yok', code: '42501' }; });
    await assert.rejects(() => y2.VIEWS.overview(el()));
  });
  console.log(`\n${gec} geçti, ${kal} kaldı`); if (kal) process.exitCode = 1;
})();
