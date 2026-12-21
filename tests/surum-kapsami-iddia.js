/* RELEASE BLOCKER FIX (21.12.2026) P1-02: TABLO DÖNÜŞÜMÜNDE KANIT BÜTÜNLÜĞÜ.
   Bağımsız denetim (k03): iki sütun tabloya dönüşünce dört kaynaklı iddiadan ikisi aynı SATIR karmasını paylaştığı için iddiaTazele ikincisini bayat yapıyor, idPlan onu denetim planından düşürüyordu (4/4 → 2/4).
   Kök neden: tablo satırı tek çapa sayılıyor; iki sütundan gelen sol ve sağ iddia aynı satıra düşüyor. Düzeltme: dönüşümde her iddia KENDİ HÜCRESİNE bağlanır (r.hc); iddiaTazele hc'li iddiayı hücreye göre değerlendirir.
   Ölçülen (GERÇEK Chromium + gerçek ürün işlevleri; sağlayıcı yok): dönüşüm öncesi/sonrası plan 4/4, kanıt/atıf/cid korunur, tek hücre değişince YALNIZ o iddia bayatlar, geri al/yinele/yeniden açma, eski satır kuralı (hc'siz iddia) aynen,
   mutasyon (düzeltme kalkarsa 2/4). Chrome yoksa ATLANDI (geçti sayılmaz). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac4a-surucu.js');
const FX = (a) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', a), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const el = (id, type, x, y, w, h, o) => Object.assign({ id, type, x, y, w, h, size: 19, color: '#0D1838', align: 'left', bold: false, text: '' }, o || {});

/* iki sütunlu, dört maddeli (iki satır × iki taraf) kaynaklı asetat — denetimdeki k03 ile aynı yapı */
const deste = () => { const d = kopya(FX('sunum-79-hesap.json').S06.deste), s = d.slides[2]; d.lang = 'en'; s.lay = 'two'; s.src = ['x1', 'x2'];
  s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Electric versus diesel buses', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Electric Buses', size: 22 }),
    el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Operating cost: Electricity is cheaper than diesel per km [1].\nMaintenance: Fewer moving parts reduce service visits [2].' }),
    el('c-t2', 't', 500, 160, 390, 40, { text: 'Diesel Buses', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Maintenance: Engines need frequent servicing [2].\nOperating cost: Fuel prices vary a lot between years [1].' })]; return d; };

/* sayfa içi işlevler (gerçek ürün işlevlerini çağırır; Node'da çalıştırılmaz) */
const KUR = function () { var s = deck.slides[2], k = [2, 3, 1, 2], n = 0;      /* kanıt parça sayıları k03 ile aynı: 2+3+1+2 */
  s.els.forEach(function (e) { if (e.type !== 'ul') return; e.iddia = e.text.split('\n').map(function (l, i) { var kn = []; for (var q = 0; q < k[n]; q++) kn.push({ sid: 'x' + (i % 2 + 1), pid: 'p' + n + '_' + q }); n++; return { cid: 'c' + kyHash(s.id + '|' + e.id + '|' + i), text: l.replace(/\s*\[\d+(?:,\s*\d+)*\]\s*$/, '').trim(), h: kyHash(kyNorm(l)), tur: 'madde', durum: 'unverified', kanit: kn }; }); });
  iddiaTazele(s); var say = 0, cids = []; s.els.forEach(function (e) { say += arr(e.iddia).filter(function (r) { return r.bayat; }).length; arr(e.iddia).forEach(function (r) { cids.push(r.cid); }); }); return JSON.stringify({ plan: idPlan(deck).L.length, bayat: say, cids: cids.sort() }); };
const DONUS = function () { var s = deck.slides[2], r = ac4Iki(deck, s); if (!r || !r.h) return JSON.stringify({ red: r && r.red });
  var res = imYoUygula(deck, { sid: s.id, imza: imYoImza(s), h: r.h }), t = s.els.filter(function (e) { return e.type === 'table'; })[0];
  return JSON.stringify({ ok: res.ok || null, red: res.red || null, plan: idPlan(deck).L.length, rows: t ? t.table.rows : null, claims: t ? arr(t.iddia).map(function (q) { return { text: q.text, h: q.h, hc: q.hc || null, bayat: !!q.bayat, kanit: q.kanit, cid: q.cid }; }) : [] }); };
const HUCRE = function () { var s = deck.slides[2], t = s.els.filter(function (e) { return e.type === 'table'; })[0], o = t.table.rows[0][1], ad = function () { return t.iddia.filter(function (q) { return q.bayat; }).map(function (q) { return q.text; }); };
  t.table.rows[0][1] = o + ' (edited)'; iddiaTazele(s); var a = { bayat: ad(), plan: idPlan(deck).L.length }; t.table.rows[0][1] = o; iddiaTazele(s); a.geri = { bayat: ad().length, plan: idPlan(deck).L.length }; return JSON.stringify(a); };
const GERI_YINELE = function () { var p = function () { var sl = deck.slides[2], tab = sl.els.filter(function (e) { return e.type === 'table'; })[0], say = 0; sl.els.forEach(function (e) { say += arr(e.iddia).filter(function (r) { return r.bayat; }).length; }); return { tablo: !!tab, bayat: say, plan: idPlan(deck).L.length, hc: tab ? arr(tab.iddia).filter(function (q) { return q.hc; }).length : 0 }; };
  var o = { once: p() }; undo(); o.geri = p(); redo(); o.yinele = p(); return JSON.stringify(o); };
const YENIDEN_AC = function () { var j = JSON.stringify(deck); deck = JSON.parse(j); renderAll(); deck.slides.forEach(function (sl) { iddiaTazele(sl); }); var sl = deck.slides[2], tab = sl.els.filter(function (e) { return e.type === 'table'; })[0], say = 0; sl.els.forEach(function (e) { say += arr(e.iddia).filter(function (r) { return r.bayat; }).length; }); return JSON.stringify({ bayat: say, plan: idPlan(deck).L.length, hc: arr(tab && tab.iddia).filter(function (q) { return q.hc; }).length }); };
const ESKI_KURAL = function () { var s = deck.slides.filter(function (z) { return z.els.some(function (e) { return e.type === 'table' && e !== deck.slides[2].els[0]; }); }).filter(function (z) { return z !== deck.slides[2]; })[0]; if (!s) return JSON.stringify({ yok: 1 });
  var t = s.els.filter(function (e) { return e.type === 'table'; })[0], cap = kyCapa(t); t.iddia = t.table.rows.map(function (r, i) { return { cid: 'e' + i, text: String(r.join(' · ')), h: kyHash(cap[i]), tur: 'tablo', durum: 'unverified', kanit: [] }; }); iddiaTazele(s);
  var b0 = t.iddia.filter(function (q) { return q.bayat; }).length, o = t.table.rows[1][1]; t.table.rows[1][1] = o + ' x'; iddiaTazele(s); var b1 = t.iddia.map(function (q) { return !!q.bayat; }); return JSON.stringify({ satir: t.iddia.length, b0: b0, b1: b1 }); };
const BAYAT_KORU = function () { var s = deck.slides[2], u = s.els.filter(function (e) { return e.type === 'ul'; })[0], son = u.text.split('\n');
  son[0] = son[0] + ' Extra detail added later.'; u.text = son.join('\n');      /* öğrenci maddeyi kaynak kaydından SONRA değiştirdi; iddia metni hâlâ maddede geçiyor */
  iddiaTazele(s); var once = { bayat: arr(u.iddia).filter(function (r) { return r.bayat; }).length, plan: idPlan(deck).L.length };
  var r = ac4Iki(deck, s); if (!r || !r.h) return JSON.stringify({ red: r && r.red, once: once }); var res = imYoUygula(deck, { sid: s.id, imza: imYoImza(s), h: r.h }), t = s.els.filter(function (e) { return e.type === 'table'; })[0];
  return JSON.stringify({ once: once, ok: res.ok || null, sonra: { bayat: arr(t && t.iddia).filter(function (q) { return q.bayat; }).length, plan: idPlan(deck).L.length, toplam: arr(t && t.iddia).length } }); };
const ev = (f) => '(' + f.toString() + ')()';
const ort = (R, ad) => { assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, ad + ' konsol hatası'); assert.ok(R.o && R.o.ev, ad + ': sonuç yok'); R.o.ev.forEach((x, i) => assert.ok(!/^HATA/.test(String(x)), ad + ' adım ' + i + ': ' + x)); return R.o.ev.map((x) => (x == null ? x : JSON.parse(x))); };
const SIRA = [KUR, DONUS, HUCRE, GERI_YINELE, YENIDEN_AC, ESKI_KURAL].map(ev), SIRA_BAYAT = [KUR, BAYAT_KORU].map(ev);

const kos = async (ad, ink) => { const R = await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: SIRA, ink }, ad);
  if (process.env.RBF_KANIT && R.o && R.o.ev) fs.writeFileSync(path.join(process.env.RBF_KANIT, 'p1-02-' + ad + '.json'), JSON.stringify(R.o.ev.map((x) => (x == null ? x : JSON.parse(x))), null, 1)); return R; };      /* RBF_KANIT=<klasör>: ham ölçümü kanıt klasörüne yazar */

test('K1 iki sütun → tablo: dönüşüm ÖNCESİ 4/4, SONRASI 4/4 iddia denetim planında; iddia kimliği/metin/kanıt/atıf aynen, her iddia KENDİ hücresinde (hc ayrı)', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)');
  const [kur, don] = ort(await kos('i1'), 'K1'); assert.deepEqual({ plan: kur.plan, bayat: kur.bayat }, { plan: 4, bayat: 0 }, 'dönüşüm öncesi 4/4 plan');
  assert.equal(don.ok, 1, JSON.stringify(don).slice(0, 400)); assert.equal(don.plan, 4, 'dönüşüm sonrası 4/4 plan (denetimde 2/4 idi)'); assert.equal(don.claims.length, 4);
  assert.equal(don.claims.filter((q) => q.bayat).length, 0, 'hiçbir iddia bayat değil'); assert.deepEqual(don.claims.map((q) => q.cid).sort(), kur.cids, 'iddia kimlikleri (cid) dönüşümde AYNEN korunur'); assert.equal(new Set(don.claims.map((q) => q.cid)).size, 4, 'kimlikler ayrı');
  assert.equal(new Set(don.claims.map((q) => q.hc)).size, 4, 'her iddia ayrı hücreye bağlı'); assert.equal(new Set(don.claims.map((q) => q.h)).size, 2, 'satır çapası (h) hâlâ satır başına: öteki tüketiciler değişmedi');
  const sayilar = don.claims.map((q) => q.kanit.length).sort(); assert.deepEqual(sayilar, [1, 2, 2, 3], 'kanıt parça sayıları 2+3+1+2 aynen');
  don.claims.forEach((q) => { const cell = don.rows.flat().find((c) => c.indexOf(q.text.replace(/^[^:]{1,60}:\s*/, '')) >= 0); assert.ok(cell, 'iddia metni tabloda: ' + q.text); assert.match(cell, /\[[12]\]/, 'atıf hücrede kaldı'); }); });
test('K2 tek hücre değişince YALNIZ o hücrenin iddiası bayatlar (3/4 plan); eski hâline dönünce 4/4; zorla güncel işaretleme yok', async () => {
  if (!CHROME) return; const o = ort(await kos('i2'), 'K2')[2]; assert.equal(o.bayat.length, 1, 'tek iddia bayat: ' + o.bayat); assert.match(o.bayat[0], /Electricity is cheaper|Fuel prices|Fewer moving|Engines need/); assert.equal(o.plan, 3);
  assert.deepEqual(o.geri, { bayat: 0, plan: 4 }, 'metin geri gelince bayatlık kalkar'); });
test('K3 geri al → yinele → yeniden açma: kanıt kapsamı 4/4 korunur (hc kayıttan sonra da var)', async () => {
  if (!CHROME) return; const R = ort(await kos('i3'), 'K3'), g = R[3], y = R[4];
  assert.deepEqual(g.once, { tablo: true, bayat: 0, plan: 4, hc: 4 }); assert.equal(g.geri.tablo, false, 'geri al iki sütuna döner'); assert.equal(g.geri.plan, 4, 'geri alınmış iki sütunda 4/4'); assert.equal(g.geri.bayat, 0);
  assert.deepEqual(g.yinele, { tablo: true, bayat: 0, plan: 4, hc: 4 }, 'yinele tabloda 4/4'); assert.deepEqual(y, { bayat: 0, plan: 4, hc: 4 }, 'yeniden açma (JSON gidiş-dönüş + tazeleme) 4/4'); });
test('K4 eski kural aynen: hücre çapasız (üretimde satır başına tek iddia) tabloda satır değişince YALNIZ o satırın iddiası bayatlar', async () => {
  if (!CHROME) return; const k = ort(await kos('i4'), 'K4')[5]; if (k.yok) return console.log('    · (fixture tablosu yok)'); assert.equal(k.b0, 0); assert.equal(k.b1.filter(Boolean).length, 1); assert.equal(k.b1[1], true, 'değişen satır (1) bayat'); });
test('K6 doğal bayatlık korunur: kaynak kaydından SONRA değiştirilen maddenin iddiası dönüşümde zorla güncel işaretlenmez (bayat kalır, plan 3/4); öteki üç iddia güncel', async () => {
  if (!CHROME) return; const R = await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: SIRA_BAYAT }, 'i6'), k = ort(R, 'K6')[1]; assert.deepEqual(k.once, { bayat: 1, plan: 3 }, 'dönüşüm öncesi: bir iddia doğal olarak bayat'); assert.equal(k.ok, 1, JSON.stringify(k));
  assert.deepEqual(k.sonra, { bayat: 1, plan: 3, toplam: 4 }, 'dönüşüm sonrası da yalnız o iddia bayat: zorla güncel işaretleme yok, öteki üçü güncel'); });
test('K5 mutasyon: hücre çapası kuralı kalkarsa 4/4 → 2/4 (denetimin bulgusu yeniden üretilir; test düzeltmeye duyarlı)', async () => {
  if (!CHROME) return; const a = "else if (r.hc && e.type === 'table' && e.table) {"; assert.equal(INK.split(a).length, 2, 'mutasyon tek yerde'); const bozuk = INK.split(a).join('else if (false) {');
  const don = ort(await kos('i5', bozuk), 'K5')[1]; assert.equal(don.ok, 1); assert.equal(don.plan, 2, 'düzeltme yokken 2/4 (P1-02)'); assert.equal(don.claims.filter((q) => q.bayat).length, 2); });

summary();
