/* ==========================================================================
   tests/surum-kapsami-duzenleme.js — EASY CLOSURE (21.12.2026) Görev B: model destekli düzenleme düğmeleri (Kısalt, Zenginleştir, Konuşmacı notu yaz, Soru ekle)
   bu sürümde KAPSAM DIŞI (son canlı kabul 2/8). Kanıt: (A) kaynak sözleşmesi, (B) gerçek Chrome: kapalıyken düğmeler öğrenciye sunulmaz, başka yoldan tıklansa da
   hiçbir generate-slide-content çağrısı ve yerel yedek yok, fn() kapısı dört eylemi ağa çıkarmaz, ilk üretim doldurma (işaretli enrich) geçer, "maddeye çevir" yerel
   çalışır; kapı AÇIKKEN (model: true) aynı düğmeler çağrı yapar (kablolama bozuk değil: mutasyon). Sağlayıcı yok: functions.invoke taklidi yalnız çağrı kaydeder.
   Çalıştırma: node tests/surum-kapsami-duzenleme.js   (Chrome yoksa B ATLANDI, geçti sayılmaz)
   ========================================================================== */
'use strict';
delete process.env.ACADIA_MODEL_ACIK;      /* bu test SÜRÜMDEKİ (kapalı) durumu sınar; açık varyant kaynak mutasyonuyla kurulur */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac5-surucu.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const DASH = fs.readFileSync(path.join(__dirname, '..', 'dashboard.html'), 'utf8').replace(/\r\n/g, '\n');
const ACIK_INK = INK.replace('var ACADIA_SURUM_KAPSAMI = { model: false };', 'var ACADIA_SURUM_KAPSAMI = { model: true };');
const DORT = ['short', 'rich', 'note', 'q'], EYLEM = { short: 'shorten', rich: 'enrich', note: 'notes', q: 'question' };

/* ---------------- A: kaynak sözleşmesi ---------------- */
test('A1 aynı kapsam sabiti (model: false) dört düğmeyi de kapatır; İKİNCİ bayrak yok; çalışma zamanı açma bayrağı yok', () => {
  assert.equal((SRC.match(/var ACADIA_SURUM_KAPSAMI = \{ model: false \};/g) || []).length, 1);
  assert.equal((SRC.match(/ACADIA_SURUM_[A-Z_]+ = \{/g) || []).length, 1, 'tek kapsam sabiti (ikinci bayrak yok)');
  assert.match(SRC, /var dugmeKapali = function \(b\) \{ return kapsamDisi\(\) && MODEL_DUGME\.test\(b\.getAttribute\('data-ai'\) \|\| ''\); \};/);
  assert.doesNotMatch(SRC.slice(SRC.indexOf('var ACADIA_SURUM_KAPSAMI'), SRC.indexOf('var fn = function (name, body, ms, ac)')), /window\.|localStorage|location\./, 'kapıyı açan çalışma zamanı kanalı yok'); });
test('A2 arayüz: dört model düğmesi dashboard.html işaretlemesinde durur (kod silinmedi), "maddeye çevir" (list) yerel kalır ve kapı dışındadır', () => {
  DORT.forEach((k) => assert.ok(DASH.includes('<button type="button" data-ai="' + k + '">'), k + ' düğmesi işaretlemede'));
  assert.match(SRC, /var MODEL_DUGME = \/\^\(\?:short\|rich\|note\|q\)\$\/;/);
  assert.ok(!/\^\(\?:[a-z|]*list/.test(SRC.slice(SRC.indexOf('var MODEL_DUGME'), SRC.indexOf('var MODEL_DUGME') + 200)), 'list kapıya dahil değil'); });
test('A3 REMOTE (düğme model yolu) hâlâ yalnız dört düğmeyi besler ve yerel AI[k] yedeği kaldırılmadı (geri açılabilir)', () => {
  const i = SRC.indexOf('var REMOTE = '); assert.ok(i > 0); const blok = SRC.slice(i, i + 4200);
  ['rich: function', 'short: function', 'note: function', 'q: function'].forEach((x) => assert.ok(blok.includes(x), x));
  ['shorten', 'enrich', 'notes', 'question'].forEach((a) => assert.ok(blok.includes("action: '" + a + "'"), a)); });

/* ---------------- B: gerçek Chrome ---------------- */
const SL1 = { id: 's1', lay: 'list', notes: '', plan: { id: 'p1', amac: 'evidence' }, src: [], els: [
  { id: 'e1', type: 'h', x: 70, y: 46, w: 820, h: 74, text: 'Karar süreçleri', size: 34, color: '#0D1838', align: 'left' },
  { id: 'e2', type: 'ul', x: 70, y: 150, w: 820, h: 300, text: 'Birinci madde kısa bir cümledir.\nİkinci madde de kısadır.\nÜçüncü madde sade kalır.', size: 22, color: '#222222', align: 'left' }] };
const deste = () => ({ id: 'd-ek', title: 'EK', lang: 'tr', slides: [JSON.parse(JSON.stringify(SL1))], kaynaklar: [], yol: { k: 'research', tam: 1, ekCagri: 0 } });
const kos = async (ad, adimlar, ink) => { const R = await calistir({ deste: deste(), slayt: 0, adimlar, kayit: false, geri: false, sure: 120000, ink }, ad); assert.equal(R.hata, undefined, ad + ' sayfa hatası: ' + String(R.hata).slice(0, 300)); assert.ok(R.o, ad + ': sonuç yok'); return R.o; };
const HAZIR = `(function () { var f = window.supabaseClient && window.supabaseClient.functions; window.__gsc = []; if (!f) return 'YOK-istemci'; var o = f.invoke; f.invoke = function (name, opt) { window.__gsc.push(name + ':' + ((opt && opt.body && opt.body.action) || '')); return Promise.resolve({ data: { content: '• bir\\n• iki', notes: 'Not.', question: 'Soru?' }, error: null }); }; return 'ok'; })()`;
const DUGME = `(function () { var r = {}; ['short','rich','list','note','q'].forEach(function (k) { var b = document.querySelector('#sunum [data-ai="' + k + '"], [data-ai="' + k + '"]'); r[k] = b ? { hidden: !!b.hidden, disabled: !!b.disabled, display: b.style.display, aria: b.getAttribute('aria-hidden'), kapsam: b.getAttribute('data-kapsam'), tab: b.tabIndex } : null; }); return JSON.stringify(r); })()`;
/* sürücü adımlarda Promise beklemez: eylem senkron başlar, sonuç window.__t[ad]'a yazılır, ardından {bekle} + toplu okuma */
const TIKLA = (k) => `(function () { window.__t = window.__t || {}; var b = document.querySelector('#sunum [data-ai="${k}"], [data-ai="${k}"]'); var s0 = JSON.stringify(deck.slides), n0 = window.__gsc.length; b.click(); setTimeout(function () { window.__t['t_${k}'] = { cagri: window.__gsc.slice(n0), degisti: JSON.stringify(deck.slides) !== s0 }; }, 700); return 'ok'; })()`;
const FN = (ad, eylem, ek) => `(function () { window.__t = window.__t || {}; var n0 = window.__gsc.length, p, cagri; try { p = fn('generate-slide-content', Object.assign({ action: '${eylem}' }, ${JSON.stringify(ek || {})})); cagri = window.__gsc.slice(n0); p.then(function () { window.__t['${ad}'] = { sonuc: 'cozuldu', cagri: cagri }; }, function (e) { window.__t['${ad}'] = { sonuc: 'RED:' + String(e && e.message || e), cagri: cagri }; }); } catch (e) { window.__t['${ad}'] = { sonuc: 'ATTI:' + e.message, cagri: [] }; } return 'ok'; })()`;      /* çağrı kaydı fn() çağrısından hemen sonra alınır (invoke eşzamanlı): eşzamanlı başlatılan çağrılar birbirinin kaydını taşımaz */
const OKU = { eval: 'JSON.stringify(window.__t)' };

test('B1 KAPALI: dört model düğmesi öğrenciye SUNULMAZ (gizli, devre dışı, odaklanamaz); "maddeye çevir" görünür ve açık', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const o = await kos('ek-b1', [{ eval: HAZIR }, { eval: DUGME }]); assert.equal(o.adim[0].v, 'ok'); const D = JSON.parse(o.adim[1].v);
  DORT.forEach((k) => { assert.ok(D[k], k + ' var'); assert.equal(D[k].hidden, true, k + ' hidden'); assert.equal(D[k].disabled, true, k + ' disabled'); assert.equal(D[k].display, 'none', k + ' display'); assert.equal(D[k].aria, 'true'); assert.equal(D[k].kapsam, 'kapali'); assert.equal(D[k].tab, -1, k + ' odaklanamaz'); });
  assert.equal(D.list.hidden, false); assert.equal(D.list.disabled, false); assert.equal(D.list.display, ''); assert.equal(D.list.kapsam, null, 'list kapıdan etkilenmez'); });
test('B2 KAPALI: düğmeler başka yoldan tetiklense bile (programatik tıklama) generate-slide-content ÇAĞRISI 0, yerel yedek yok, asetat değişmez, hata ileti sızıntısı yok', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const adim = [{ eval: HAZIR }].concat(DORT.map((k) => ({ eval: TIKLA(k) }))).concat([{ bekle: 1200 }, OKU]); const o = await kos('ek-b2', adim); const T = JSON.parse(o.adim[adim.length - 1].v);
  DORT.forEach((k) => { const R = T['t_' + k]; assert.ok(R, k + ' sonucu okundu'); assert.deepEqual(R.cagri, [], k + ': hiçbir işlev çağrısı yok'); assert.equal(R.degisti, false, k + ': asetat değişmedi (yerel yedek de çalışmadı)'); }); });
test('B3 KAPALI: fn() kapısı dört eylemi AĞA ÇIKARMAZ; ilk üretim doldurma (enrich + kaynak:uretim-doldur) geçer; işaret başka eylemi açmaz', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const dort = ['shorten', 'enrich', 'notes', 'question'];
  const adim = [{ eval: HAZIR }].concat(dort.map((a) => ({ eval: FN('k_' + a, a) }))).concat([{ eval: FN('uretim', 'enrich', { kaynak: 'uretim-doldur' }) }, { eval: FN('yanlis_eylem', 'shorten', { kaynak: 'uretim-doldur' }) }, { eval: FN('yanlis_isaret', 'enrich', { kaynak: 'baska' }) }, { bekle: 800 }, OKU]);
  const o = await kos('ek-b3', adim); const T = JSON.parse(o.adim[adim.length - 1].v);
  dort.forEach((a) => { assert.match(T['k_' + a].sonuc, /^RED:kapsam dışı/, a + ' fn() içinde reddedildi'); assert.deepEqual(T['k_' + a].cagri, [], a + ' ağa çıkmadı'); });
  assert.equal(T.uretim.sonuc, 'cozuldu'); assert.deepEqual(T.uretim.cagri, ['generate-slide-content:enrich'], 'ilk üretim doldurma iletildi');
  assert.match(T.yanlis_eylem.sonuc, /^RED:kapsam dışı/, 'işaret yalnız enrich içindir'); assert.deepEqual(T.yanlis_eylem.cagri, []);
  assert.match(T.yanlis_isaret.sonuc, /^RED:kapsam dışı/, 'yanlış işaret'); assert.deepEqual(T.yanlis_isaret.cagri, []); });
test('B4 AÇIK (model: true, mutasyon): dört düğme görünür ve tıklanınca generate-slide-content çağrılır; fn() dört eylemi iletir — kapı tutuyor, kablolama bozuk değil', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const dort = ['shorten', 'enrich', 'notes', 'question'];
  const adim = [{ eval: HAZIR }, { eval: DUGME }].concat(DORT.map((k) => ({ eval: TIKLA(k) }))).concat(dort.map((a) => ({ eval: FN('fn_' + a, a) }))).concat([{ bekle: 1500 }, OKU]);
  const o = await kos('ek-b4', adim, ACIK_INK); const D = JSON.parse(o.adim[1].v); const T = JSON.parse(o.adim[adim.length - 1].v); DORT.forEach((k) => { assert.equal(D[k].hidden, false, k + ' açıkken görünür'); assert.equal(D[k].disabled, false); });
  DORT.forEach((k) => { const R = T['t_' + k]; assert.ok(R && R.cagri.indexOf('generate-slide-content:' + EYLEM[k]) >= 0, k + ' açıkken ' + EYLEM[k] + ' çağırır: ' + JSON.stringify(R)); });
  dort.forEach((a) => assert.deepEqual(T['fn_' + a].cagri, ['generate-slide-content:' + a], a + ' açıkken fn() iletir')); });

summary();
