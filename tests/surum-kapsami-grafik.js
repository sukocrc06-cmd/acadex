/* ==========================================================================
   tests/surum-kapsami-grafik.js — RELEASE SCOPE FREEZE · grafik açıklamasının GÖRÜNÜR olması (K6).
   Sözleşme: açıklama ÖNCE asetatta görünür yazılır (grafik en çok ~%26 kısalır, yükseklik ≥ 220 px; veri, eksen, kategori, kaynak, notlar aynı);
   görünür yer yoksa "konuşmacı notuna ekleyeyim mi?" diye SORULUR ve not YALNIZ açık tıklamayla eklenir (tam başarı sayılmaz, öyle söylenir).
   Eski davranış (a01/a02): 40 px yetmeyince açıklama kendiliğinden notlara gidiyordu. Gerçek Chrome sohbeti, sağlayıcı yok.
   Çalıştırma: node tests/surum-kapsami-grafik.js   (Chrome yoksa ATLANDI)
   ========================================================================== */
'use strict';
/* Bu test SÜRÜMDEKİ (kapalı) durumu sınar: dışarıdan gelen ACADIA_MODEL_ACIK ortam bayrağı kapalı koşuları bozmasın. Açık varyant testte kaynak mutasyonuyla (model: true) kurulur. */
delete process.env.ACADIA_MODEL_ACIK;

const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac5-surucu.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'acadia-ac4b.json'), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const UY = '[data-sh-yo-uygula]', NOT = '[data-sh-yo-notekle]';
const sagN = (o) => (o.sonInv || []).slice((o.inv0 || []).length).filter((n) => /asetat_uret|toplu_onar|sohbet_duzenle|icerik_onar/.test(n)).length;
const kutu = (e) => ({ x: e.x, y: e.y, w: e.w, h: e.h }), kes = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const YAZI = /^(?:t|ul)$/;
const kos = async (ad, g, adimlar, ek) => { const R = await calistir(Object.assign({ deste: g.deste, slayt: 0, adimlar, kayit: true, geri: true, pptx: true, sure: 240000 }, ek || {}), ad);
  assert.equal(R.hata, undefined, ad + ' sayfa hatası: ' + String(R.hata).slice(0, 300)); assert.ok(R.o, ad + ': sonuç yok'); assert.equal((R.o.hata || []).filter((h) => !/Failed to load resource|favicon|net::/i.test(h)).length, 0, ad + ' konsol hatası'); return R.o; };
const chartOf = (s) => (s.els.find((e) => e.type === 'chart') || {});
/* görünür başarı: açıklama asetatta, grafik verisi/kutusu korunur, çakışma yok, notlar aynı */
const gorunurBasari = (o, ad, mn) => { const a = JSON.parse(o.once), b = JSON.parse(o.sonra), ca = chartOf(a), cb = chartOf(b);
  assert.equal(sagN(o), 0, ad + ': sağlayıcı 0'); assert.equal(o.hak0, o.hak1, ad + ': hak aynı');
  assert.doesNotMatch(JSON.stringify(o.adim || []), /hak düşmedi|hak harcanmadı|no action counted|nothing was counted/i, ad + ': kapalı sürümde "hak" sözü öğrenciye görünmez (önizleme/sonuç iletileri)'); assert.equal(o.undo1 - o.undo0, 1, ad + ': tek geri al adımı');
  assert.equal(b.notes, a.notes, ad + ': konuşmacı notu DEĞİŞMEDİ (açıklama asetatta görünür)'); assert.deepEqual(cb.chart, ca.chart, ad + ': grafik verisi/etiket/birim/kaynak BİREBİR');
  assert.deepEqual([cb.x, cb.y, cb.w], [ca.x, ca.y, ca.w], ad + ': grafik konumu/genişliği aynı'); assert.ok(cb.h >= 220 && cb.h >= ca.h * 0.74 - 0.5 && cb.h <= ca.h, ad + ': grafik yüksekliği sınır içinde ' + ca.h + '→' + cb.h);
  const yeniler = b.els.filter((e) => YAZI.test(e.type)).filter((e) => !a.els.some((z) => z.id === e.id) || a.els.find((z) => z.id === e.id).text !== e.text); assert.ok(yeniler.length >= 1, ad + ': görünür metin eklendi/uzadı');
  const eklenen = yeniler.map((e) => e.text).join(' '); assert.ok(new RegExp(mn).test(eklenen), ad + ': açıklama grafiğin değerini söylüyor: ' + eklenen.slice(0, 200));
  b.els.forEach((e) => { if (typeof e.x !== 'number' || e.type === 'rect' || e.type === 'mark') return; assert.ok(e.x >= 0 && e.x + e.w <= 960 && e.y >= 0 && e.y + e.h <= 540, ad + ': ' + e.type + ' slayt sınırları içinde ' + JSON.stringify(kutu(e))); });
  const yz = b.els.filter((e) => YAZI.test(e.type) && e.y > cb.y + 40); yz.forEach((e, i) => { assert.ok(!kes(kutu(e), kutu(cb)), ad + ': yazı grafikle çakışmıyor'); yz.slice(i + 1).forEach((f) => assert.ok(!kes(kutu(e), kutu(f)), ad + ': yazılar birbiriyle çakışmıyor')); });
  assert.equal(o.geriSonra, o.once, ad + ': geri al özgün asetat'); assert.equal(o.yinele, o.sonra, ad + ': yinele aynı sonuç'); assert.equal(o.gidisDonus, true, ad + ': kaydet → yeniden aç aynı çizim'); assert.ok(o.pptxN >= 1, ad + ': PPTX üretildi'); return { yeniler, ca, cb }; };
const mk = (taban, f) => { const g = kopya(FX[taban]); f(g.deste.slides[0], g); return g; };
const ENDEGER = 'Value|highest|lowest|difference|percentage'; const TRDEGER = 'Değer|en yüksek|en düşük|fark';

test('G1 künyeli çubuk grafik (a01/a02 ailesi: künye 470 px\'te): açıklama ASETATTA görünür; eski yol 40 px yetmeyince notlara kaçıyordu', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const g = mk('grafikEN', (s) => { const k = s.els.find((e) => e.type === 't' && e.y === 470); k.text = '(%) [2, 3]'; k.size = 18; delete k.iddia; (s.els.find((e) => e.type === 'chart').iddia = undefined, delete s.els.find((e) => e.type === 'chart').iddia); s.els.find((e) => e.type === 'chart').chart = { type: 'pie', labels: ['Lithium-ion', 'Vanadium flow', 'Other'], data: [72, 2, 26], unit: '%' }; });
  const o = await kos('g1', g, [{ m: 'please add a sentence beneath the plot that tells readers what they are looking at', ms: 500 }, { tikla: UY, ms: 800 }]); const { yeniler, cb } = gorunurBasari(o, 'G1', ENDEGER);
  assert.ok(cb.h < 316 && cb.h >= 220, 'grafik ölçülü kısaldı (a01 çözümü): ' + cb.h); assert.equal((o.adim[0].yoSon || {}).durum, 'pv'); assert.match((o.adim[0].yoSon || {}).metin || '', /Grafik \d+ px kısaldı/, 'kısalma önizlemede söylenir'); assert.ok(yeniler.some((e) => e.y >= cb.y + cb.h - 1), 'açıklama grafiğin ALTINDA'); });
test('G2 TR çubuk grafik, künye kısa ("Kaynak: [1]"): görünür; yeni kutu grafiğin altında', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const g = mk('grafikTR2', (s) => { s.els.find((e) => e.type === 'h').size = 30; const t = s.els.find((e) => e.type === 't' && e.y === 470); t.text = 'Kaynak: [1]'; delete t.iddia; (s.els.find((e) => e.type === 'chart').iddia = undefined, delete s.els.find((e) => e.type === 'chart').iddia); s.els.find((e) => e.type === 'chart').chart = { type: 'bar', labels: ['Adım 1', 'Adım 2', 'Adım 3', 'Adım 4'], data: [1, 2, 3, 4], unit: '' }; });
  const o = await kos('g2', g, [{ m: 'bu grafiğin altına okuyana ne gördüğünü anlatan kısa bir yorum ekler misin?', ms: 500 }, { tikla: UY, ms: 800 }]); gorunurBasari(o, 'G2', TRDEGER); });
test('G3 künyesiz çubuk grafik: görünür, yalnız gereken kadar (≤ 40 px) kısalır', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const g = mk('grafikTR', (s) => { s.els = s.els.filter((e) => !(e.type === 't' && e.y === 470)); });
  const o = await kos('g3', g, [{ m: 'grafiğin altına okuyucunun ne gördüğünü anlatan bir cümle ekle', ms: 500 }, { tikla: UY, ms: 800 }]); const { cb, ca } = gorunurBasari(o, 'G3', TRDEGER); assert.ok(cb.h >= ca.h - 40, 'yalnız gereken kadar kısaldı (alt kenar boşluğu 40 px): ' + ca.h + '→' + cb.h); });
test('G4 uzun künye metni olan grafik (mevcut açıklamayı uzatma yolu): görünür, metin eski açıklamayla başlar', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const g = kopya(FX.grafikEN); const o = await kos('g4', g, [{ m: 'write a short note under the chart saying what it shows', ms: 500 }, { tikla: UY, ms: 800 }]); const { yeniler } = gorunurBasari(o, 'G4', ENDEGER);
  const eski = JSON.parse(o.once).els.find((e) => e.type === 't' && e.y === 470).text; assert.ok(yeniler.some((e) => e.text.indexOf(eski.replace(/\s+$/, '')) === 0), 'eski açıklama aynen başta'); });
/* görünür yer YOK: grafik 222 px (kısaltma sınırı), altında dar bir metin ve hemen onun altında başka öğe */
const darDeste = () => mk('grafikEN', (s) => { const c = s.els.find((e) => e.type === 'chart'); c.h = 222; const t = s.els.find((e) => e.type === 't'); delete t.iddia; t.y = 372; t.h = 26; t.size = 14; t.text = 'Küresel aşı kapsamı üç göstergede aynı grafikte özetlenmiştir.';
  s.els.push({ id: 'alt', type: 't', x: 90, y: 402, w: 780, h: 96, text: 'Kaynak: WHO ve UNICEF tahminleri, ulusal bildirimler (ayrıntılar ekte).', size: 14, color: '#0D1838', align: 'left' }); });
test('G5 K6 görünür yer YOK: açıklama kendiliğinden NOTA GİTMEZ; kart "görünür yer bulamadım" der ve açık düğme sunar; sunum, not, hak aynı', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const o = await kos('g5a', darDeste(), [{ m: 'write a short note under the chart saying what it shows', ms: 700 }], { geri: false, kayit: false, pptx: false }); const k = o.adim[0].yoSon || {};
  assert.equal(o.once, o.sonra, 'kullanıcı onaylamadan hiçbir şey değişmedi (not dahil)'); assert.equal(sagN(o), 0); assert.equal(o.hak0, o.hak1); assert.equal(o.undo1, o.undo0, 'geri al adımı yok');
  assert.equal(k.durum, 'red', 'önizleme/uygula kartı DEĞİL: kullanıcıya soru kartı'); assert.ok(/acik_yer|görünür yer/.test(JSON.stringify(o.adim[0])), 'kart gerçek nedeni söyler: ' + JSON.stringify(k).slice(0, 300));
  const dugme = await kos('g5b', darDeste(), [{ m: 'write a short note under the chart saying what it shows', ms: 700 }, { eval: "!!document.querySelector('[data-sh-yo-notekle]')" }], { geri: false, kayit: false, pptx: false }); assert.equal(dugme.adim[1].v, true, 'açık "konuşmacı notuna ekle" düğmesi var'); assert.equal(dugme.once, dugme.sonra); });
test('G6 K6 not yolu YALNIZ açık tıklamayla: önizleme "asetatta görünmez" der; uygulanınca not uzar, asetat öğeleri/grafik aynı, sonuç "notuna eklendi" (tam başarı değil), geri al + yinele', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const o = await kos('g6', darDeste(), [{ m: 'write a short note under the chart saying what it shows', ms: 700 }, { tikla: NOT, ms: 900 }, { tikla: UY, ms: 800 }], { kayit: true, pptx: false });
  const a = JSON.parse(o.once), b = JSON.parse(o.sonra); assert.equal(sagN(o), 0); assert.equal(o.hak0, o.hak1); assert.equal(o.undo1 - o.undo0, 1, 'tek adım');
  assert.ok(b.notes.length > a.notes.length && b.notes.indexOf(a.notes) === 0, 'not eskisini koruyarak uzadı'); assert.match(b.notes, /Value|highest|difference/);
  assert.deepEqual(b.els, a.els, 'asetat öğeleri (grafik dahil) BİREBİR aynı'); assert.match(JSON.stringify(o.adim[1].yoSon || o.adim[1]), /konuşmacı notu|speaker notes/i, 'önizleme notu söyler');
  assert.match(JSON.stringify(o.adim[2].yoSon || o.adim[2]), /konuşmacı notuna eklendi|speaker notes/i, 'sonuç tam başarı gibi sunulmaz: not'); assert.match(JSON.stringify(o.adim[2].yoSon || o.adim[2]), /görünmez|not visible/i, 'asetatta görünmediği söylenir');
  assert.equal(o.geriSonra, o.once, 'geri al'); assert.equal(o.yinele, o.sonra, 'yinele'); assert.equal(o.gidisDonus, true); });
test('M1 mutasyon: yerleşim aralığı eski [0,20,40]\'a dönerse a01 türü grafikte görünür yer bulunmaz (onaysız hiçbir şey yazılmaz); G1 bu yüzden 60/80 px\'e bağlıdır', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const a = 'var KS = [0, 20, 40, 60, 80];'; assert.ok(INK.indexOf(a) > 0, 'KS satırı'); const ink = INK.replace(a, 'var KS = [0, 20, 40];');
  const g = mk('grafikEN', (s) => { const k = s.els.find((e) => e.type === 't' && e.y === 470); k.text = '(%) [2, 3]'; delete k.iddia; (s.els.find((e) => e.type === 'chart').iddia = undefined, delete s.els.find((e) => e.type === 'chart').iddia); s.els.find((e) => e.type === 'chart').chart = { type: 'pie', labels: ['Lithium-ion', 'Vanadium flow', 'Other'], data: [72, 2, 26], unit: '%' }; });
  const o = await kos('m1', g, [{ m: 'please add a sentence beneath the plot that tells readers what they are looking at', ms: 500 }, { tikla: UY, ms: 700 }], { ink, geri: false, kayit: false, pptx: false }); assert.equal(o.once, o.sonra, 'eski aralıkta açıklama görünür yer bulamaz (bu yüzden 60/80 gerekli); onaysız hiçbir şey yazılmaz'); });
test('M3 mutasyon: "hak" sözünü gizleyen kapalı-sürüm süzgeci kalkarsa yerel önizleme/sonuç iletilerinde ", hak düşmedi" görünür (G1-G6 bunu yakalar)', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const a = "typeof kapsamDisi === 'function' && kapsamDisi() ? m.replace(HAK_SOZ_TR, '').replace(HAK_SOZ_EN, '') : m"; assert.ok(INK.indexOf(a) > 0, 'süzgeç satırı bulunamadı'); const ink = INK.replace(a, 'm');
  const g = mk('grafikEN', (s) => { const k = s.els.find((e) => e.type === 't' && e.y === 470); k.text = '(%) [2, 3]'; k.size = 18; delete k.iddia; (s.els.find((e) => e.type === 'chart').iddia = undefined, delete s.els.find((e) => e.type === 'chart').iddia); s.els.find((e) => e.type === 'chart').chart = { type: 'pie', labels: ['Lithium-ion', 'Vanadium flow', 'Other'], data: [72, 2, 26], unit: '%' }; });
  const o = await kos('m3', g, [{ m: 'please add a sentence beneath the plot that tells readers what they are looking at', ms: 500 }, { tikla: UY, ms: 800 }], { ink, kayit: false, pptx: false }); assert.match(JSON.stringify(o.adim || []), /hak düşmedi|no action counted/, 'mutasyonda hak sözü görünür (süzgeç gerçekten bağlı)'); });
test('M2 mutasyon: "onaysız not yazma" kapısı kalkarsa eski davranış döner (kart kendiliğinden not önizlemesi açar) — G5 bunu yakalar', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; } const a = "if (!dz && !(opt && opt.notIzin)) return { red: 'acik_yer'"; assert.ok(INK.indexOf(a) > 0, 'kapı satırı bulunamadı'); const ink = INK.replace(a, "if (false) return { red: 'acik_yer'");
  const o = await kos('m2', darDeste(), [{ m: 'write a short note under the chart saying what it shows', ms: 700 }], { ink, geri: false, kayit: false, pptx: false }); assert.equal((o.adim[0].yoSon || {}).durum, 'pv', 'mutasyonda kart doğrudan not önizlemesi açar (G5 bunu kırmızıya çevirir)'); });
summary();
