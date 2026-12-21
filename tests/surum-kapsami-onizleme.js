/* RELEASE BLOCKER FIX (21.12.2026) P1-03: BAYAT ÖNİZLEME ÖĞRENCİ DÜZENLEMESİNİ EZMEMELİ.
   Bağımsız denetim: önizleme → başlığı taşı (x 70→82) → rengini değiştir → eski öneriyi uygula: imza (tür/metin/tablo/not/kaynak) aynı kaldığı için öneri uygulanıyor, ac4Uygula('iki') önizleme anındaki TÜM els
   kopyasını geri yazıyor, başlık x=70'e dönüyor ve rengi siliniyordu. Düzeltme: imYoImza artık görünüm imzasını (kimlik/konum/boyut/yazı boyutu/renk/dolgu/hiza/kalınlık/dikey hiza/arka plan/iddia kimlikleri) kapsar;
   önizlemeden sonraki GERÇEK düzenleme 'degisti' ile reddedilir ve öğrencinin düzenlemesi korunur.
   Ölçülen (GERÇEK Chromium + gerçek ürün işlevleri; sağlayıcı yok): (O1) gerçek sürükleme + gerçek renk düğmesiyle denetimin senaryosu, (O2) aynı senaryo düzeltme yokken (mutasyon) düzenlemeyi ezer,
   (O3) alan alan imza duyarlılığı, (O4) RENDER/önizleme/küçük resim/seçim/iddia tazeleme imzayı DEĞİŞTİRMEZ (gereksiz ret yok), (O5) karşı örnekler: yanlış asetat, yanlış deste, çift tıklama, geri al sonrası aynı kart,
   başka asetattaki düzenleme. Chrome yoksa ATLANDI (geçti sayılmaz). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac4a-surucu.js');
const FX = (a) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', a), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const el = (id, type, x, y, w, h, o) => Object.assign({ id, type, x, y, w, h, size: 19, color: '#0D1838', align: 'left', bold: false, text: '' }, o || {});
const IKI = 'Convert the two columns into a table.';
const deste = () => { const d = kopya(FX('sunum-79-hesap.json').S06.deste), s = d.slides[2]; d.lang = 'en'; s.lay = 'two'; s.src = ['x1', 'x2'];
  s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Electric versus diesel buses', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Electric Buses', size: 22 }),
    el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Operating cost: Electricity is cheaper than diesel per km [1].\nMaintenance: Fewer moving parts reduce service visits [2].' }),
    el('c-t2', 't', 500, 160, 390, 40, { text: 'Diesel Buses', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Maintenance: Engines need frequent servicing [2].\nOperating cost: Fuel prices vary a lot between years [1].' })]; return d; };
const ev = (f) => '(' + f.toString() + ')()';
const ort = (R, ad) => { assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, ad + ' konsol hatası'); assert.ok(R.o, ad + ': sonuç yok'); assert.equal(R.o.hata, undefined, ad + ': ' + JSON.stringify(R.o).slice(0, 600)); return R.o; };
const evOrt = (R, ad) => { assert.ok(R.o && R.o.ev, ad + ': sonuç yok'); R.o.ev.forEach((x, i) => assert.ok(!/^HATA/.test(String(x)), ad + ' adım ' + i + ': ' + x)); return R.o.ev.map((x) => (x == null ? x : JSON.parse(x))); };
const kaydet = (ad, v) => { if (process.env.RBF_KANIT) fs.writeFileSync(path.join(process.env.RBF_KANIT, 'p1-03-' + ad + '.json'), JSON.stringify(v, null, 1)); };

/* ---- sayfa içi: öğrencinin GERÇEK arayüz eylemleri (sürükleme = pointer olayları, renk = renk düğmesi) ---- */
const SURUKLE = function () { var h = deck.slides[2].els.filter(function (e) { return e.type === 'h'; })[0], n = stage.querySelector('[data-id="' + h.id + '"]'); if (!n) return 'yok'; var r = n.getBoundingClientRect(), x = r.left + 8, y = r.top + 8;
  var p = function (t, a, b) { n.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: a, clientY: b, button: 0, pointerId: 7, pointerType: 'mouse', isPrimary: true })); }; p('pointerdown', x, y); p('pointermove', x + 12 * scale, y); p('pointerup', x + 12 * scale, y); return h.x; };
const RENKLE = function () { var h = deck.slides[2].els.filter(function (e) { return e.type === 'h'; })[0]; select(h.id); var b = QA('[data-col]').filter(function (x) { return x.getAttribute('data-col') === '#C9483B'; })[0]; if (!b) return 'düğme yok'; b.click(); return h.color; };

test('O1 GERÇEK arayüz: önizle → başlığı sürükle → rengini değiştir → eski öneriyi UYGULA: öneri uygulanmaz, öğrencinin konumu ve rengi KORUNUR, tablo oluşmaz, ek geri al adımı yok', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)');
  const R = await calistir({ deste: deste(), slayt: 2, istek: IKI, ara: [ev(SURUKLE), ev(RENKLE)] }, 'o1'), o = ort(R, 'O1'); assert.equal(o.durum, 'pv', o.dlg); assert.equal(o.istekModel, 0, 'sağlayıcı yok');
  const once = JSON.parse(o.once), ara = JSON.parse(o.araSonra), son = JSON.parse(o.sonra), bas = (S) => S.els.find((e) => e.type === 'h');
  assert.equal(bas(ara).x, bas(once).x + 12, 'öğrenci başlığı gerçekten taşıdı'); assert.equal(bas(ara).color, '#C9483B', 'öğrenci rengi gerçekten değiştirdi');
  assert.equal(bas(son).x, bas(ara).x, 'uygulamadan sonra konum öğrencinin konumu'); assert.equal(bas(son).color, '#C9483B', 'uygulamadan sonra renk öğrencinin rengi'); assert.equal(JSON.stringify(son), JSON.stringify(ara), 'asetat öğrencinin düzenlenmiş hâliyle BİREBİR aynı (bayat öneri hiçbir şeye dokunmadı)');
  assert.ok(!son.els.some((e) => e.type === 'table'), 'eski öneri tablo oluşturmadı'); assert.match(o.dlgSon, /önizlemeden sonra düzenledin|edited the slide after the preview/, o.dlgSon);
  assert.equal(o.undo1, o.undoAra, 'bayat öneri ek geri al adımı OLUŞTURMADI (öğrencinin kendi iki adımı dışında)'); kaydet('o1-yeni', { ara: { x: bas(ara).x, renk: bas(ara).color }, sonra: { x: bas(son).x, renk: bas(son).color }, mesaj: o.dlgSon.slice(0, 300), undo: [o.undo0, o.undo1] }); });
test('O2 mutasyon (düzeltme yok = denetim bulgusu): aynı gerçek senaryoda eski imzayla öğrencinin konumu/rengi EZİLİR (test düzeltmeye duyarlı)', async () => {
  if (!CHROME) return; const a = ', imYoGor(s)]); };'; assert.equal(INK.split(a).length, 2, 'mutasyon tek yerde'); const bozuk = INK.split(a).join(']); };');
  const R = await calistir({ deste: deste(), slayt: 2, istek: IKI, ara: [ev(SURUKLE), ev(RENKLE)], ink: bozuk }, 'o2'), o = ort(R, 'O2'), once = JSON.parse(o.once), son = JSON.parse(o.sonra), bas = (S) => S.els.find((e) => e.type === 'h');
  assert.ok(son.els.some((e) => e.type === 'table'), 'eski imzayla bayat öneri UYGULANDI (P1-03)'); assert.equal(bas(son).x, bas(once).x, 'öğrencinin konumu ezildi'); assert.notEqual(bas(son).color, '#C9483B', 'öğrencinin rengi silindi');
  kaydet('o2-eski', { sonra: { x: bas(son).x, renk: bas(son).color, tablo: true }, once: { x: bas(once).x } }); });

/* ---- alan alan duyarlılık + render gürültüsü ---- */
const ALANLAR = function () { var s = deck.slides[2], h = s.els.filter(function (e) { return e.type === 'h'; })[0], t0 = imYoImza(s), sonuc = {}, dene = function (ad, a, b) { var eski = h[ad]; h[ad] = b; var degisti = imYoImza(s) !== t0; if (eski === undefined) delete h[ad]; else h[ad] = eski; sonuc[ad] = { degisti: degisti, geri: imYoImza(s) === t0 }; };
  dene('x', 70, 83); dene('y', 46, 52); dene('w', 820, 800); dene('h', 74, 90); dene('size', 34, 30); dene('color', '#0D1838', '#C9483B'); dene('fill', undefined, '#FFE9A8'); dene('align', 'left', 'center'); dene('bold', false, true); dene('va', undefined, 'm');
  var ul = s.els.filter(function (e) { return e.type === 'ul'; })[0]; var m0 = imYoImza(s); ul.text += ' '; sonuc.metin = imYoImza(s) !== m0; ul.text = ul.text.slice(0, -1); var n0 = s.notes, b0 = s.bg; s.notes = (n0 || '') + 'not'; sonuc.not = imYoImza(s) !== m0; s.notes = n0; s.bg = 'navy-x'; sonuc.bg = imYoImza(s) !== m0; if (b0 === undefined) delete s.bg; else s.bg = b0;
  var i0 = ul.iddia; ul.iddia = [{ cid: 'zz', text: 'x', h: 'h', tur: 'madde', durum: 'unverified', kanit: [] }]; sonuc.iddia = imYoImza(s) !== m0; if (i0 === undefined) delete ul.iddia; else ul.iddia = i0; sonuc.son = imYoImza(s) === m0; return JSON.stringify(sonuc); };
const GURULTU = function () { deck.slides.forEach(function (z) { fitSlide(z); }); var h = ac4Iki(deck, deck.slides[2]), say = 0, fark = [], imz = function () { return deck.slides.map(function (z) { return imYoImza(z); }); }, once = imz(), ayni = function (ad) { var s1 = imz(); for (var i = 0; i < once.length; i++) if (s1[i] !== once[i]) fark.push(ad + '@' + i); say++; };
  renderAll(); ayni('renderAll'); deck.slides.forEach(function (z, i) { deck.cur = i; renderAll(); ayni('cur' + i); }); deck.cur = 2; renderAll();
  deck.slides.forEach(function (z) { z.els.forEach(function (e) { if (e && e.id) select(e.id); }); }); ayni('select'); refreshThumb(); ayni('refreshThumb'); paintHist(); ayni('paintHist');
  deck.slides.forEach(function (z) { iddiaTazele(z); }); ayni('iddiaTazele'); idPlan(deck); ayni('idPlan'); if (h && h.h) { imYoOnSlayt(deck.slides[2], h.h); ayni('onizleme'); imYoOnSlayt(deck.slides[2], h.h); ayni('onizleme2'); }
  deck.slides.forEach(function (z) { fitSlide(z); }); ayni('fitTekrar'); deck.slides.forEach(function (z) { yaziFit(z); }); ayni('yaziFit'); var j = JSON.stringify(deck); deck = JSON.parse(j); renderAll(); ayni('jsonGidisDonus'); return JSON.stringify({ kontrol: say, slayt: once.length, fark: fark }); };
test('O3 alan alan duyarlılık: konum/boyut/yazı boyutu/renk/dolgu/hiza/kalınlık/dikey hiza/metin/not/arka plan/iddia kimliği imzayı DEĞİŞTİRİR; eski değer dönünce imza geri gelir', async () => {
  if (!CHROME) return; const [a] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: [ev(ALANLAR)] }, 'o3'), 'O3'); kaydet('o3-alanlar', a);
  Object.keys(a).forEach((k) => { if (k === 'son') return; if (typeof a[k] === 'boolean') assert.equal(a[k], true, k + ' imzayı değiştirmeli'); else { assert.equal(a[k].degisti, true, k + ' imzayı değiştirmeli'); assert.equal(a[k].geri, true, k + ' geri dönünce imza aynı'); } }); assert.equal(a.son, true); });
test('O4 RENDER GÜRÜLTÜSÜ YOK: renderAll, asetat gezme, seçim, küçük resim, geçmiş çizimi, iddia tazeleme, kanıt planı, önizleme açma/kapama, JSON gidiş-dönüş imzayı DEĞİŞTİRMEZ (gereksiz bayat reddi yok)', async () => {
  if (!CHROME) return; const [g] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: [ev(GURULTU)] }, 'o4'), 'O4'); kaydet('o4-gurultu', g); assert.ok(g.kontrol >= 11 && g.slayt >= 4, JSON.stringify(g)); assert.deepEqual(g.fark, [], 'imza değişen işlem: ' + g.fark); });


const DESTELER = () => { const out = []; for (const f of fs.readdirSync(path.join(__dirname, 'fixtures'))) { if (!/^sunum-.*\.json$/.test(f)) continue; let j; try { j = FX(f); } catch (e) { continue; }
  const tara = (o, ad, derin) => { if (!o || typeof o !== 'object' || derin > 4) return; if (Array.isArray(o.slides) && o.slides.length >= 3 && o.slides.every((s) => s && Array.isArray(s.els))) out.push({ ad: f + ':' + ad, d: o }); else Object.keys(o).slice(0, 40).forEach((k) => tara(o[k], ad + '/' + k, derin + 1)); }; tara(j, '', 0); }
  return out.filter((x, i, a) => a.findIndex((y) => JSON.stringify(y.d.slides.map((s) => s.id)) === JSON.stringify(x.d.slides.map((s) => s.id))) === i).slice(0, 6); };
test('O4b çok deste: farklı fixture destelerinde (hesap, tablo, grafik, kaynaklı…) render/küçük resim/seçim/iddia tazeleme/sığdırma imzayı DEĞİŞTİRMEZ', async () => {
  if (!CHROME) return; const L = DESTELER(); assert.ok(L.length >= 3, 'yeterli fixture destesi bulunamadı: ' + L.length); const sonuc = [];
  for (let k = 0; k < L.length; k++) { const d = kopya(L[k].d); d.slides.forEach((s) => { s.els = (s.els || []).filter(Boolean); }); const [g] = evOrt(await calistir({ deste: d, slayt: Math.min(2, d.slides.length - 1), istek: 'x', eval: [ev(GURULTU)] }, 'o4b' + k), 'O4b/' + L[k].ad); sonuc.push({ deste: L[k].ad, slayt: g.slayt, kontrol: g.kontrol, fark: g.fark }); assert.deepEqual(g.fark, [], L[k].ad + ': imza değişen işlem: ' + g.fark); }
  kaydet('o4b-cok-deste', sonuc); });

/* ---- karşı örnekler ---- */
const KART = function () { var s = deck.slides[2], r = ac4Iki(deck, s); window.__kart = { sid: s.id, imza: imYoImza(s), h: r.h }; return JSON.stringify(!!r.h); };
const YANLIS_ASETAT = function () { var k = window.__kart, r1 = imYoUygula(deck, { sid: 'yok-asetat', imza: k.imza, h: k.h }); var ba = Object.assign({}, k, { imza: imYoImza(deck.slides[0]) }); var r2 = imYoUygula(deck, ba); return JSON.stringify({ kayip: r1.red || r1.ok, baskaImza: r2.red || r2.ok, tablo: deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length }); };
const YANLIS_DESTE = function () { var k = window.__kart, baska = JSON.parse(JSON.stringify(deck)), r = imYoUygula(baska, k); return JSON.stringify({ r: r.red || r.ok, tablo: deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length }); };
const CIFT_TIK = function () { var k = window.__kart, u0 = undoS.length, a = imYoUygula(deck, k), u1 = undoS.length, b = imYoUygula(deck, k), u2 = undoS.length; return JSON.stringify({ ilk: a.ok || a.red, ikinci: b.ok || b.red, undo: [u0, u1, u2], tablo: deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length }); };
const GERI_ALINCA = function () { var k = window.__kart; undo(); var tablo0 = deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length, c = imYoUygula(deck, k), u1 = undoS.length; return JSON.stringify({ geriTablo: tablo0, yenidenUygula: c.ok || c.red, tablo: deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length, undoSayisi: u1 }); };
const BASKA_ASETAT = function () { var k = window.__kart; var t0 = deck.slides[0].els.filter(function (e) { return e.type === 'h'; })[0] || deck.slides[0].els[0]; var onceRenk = t0.color; t0.color = '#C9483B'; t0.x = (t0.x || 0) + 9; var a = imYoUygula(deck, k); return JSON.stringify({ r: a.ok || a.red, korundu: t0.color === '#C9483B' && t0.x === t0.x, renk: t0.color, onceRenk: onceRenk, tablo: deck.slides[2].els.filter(function (e) { return e.type === 'table'; }).length }); };
const hazir = (adimlar) => [ev(KART)].concat(adimlar.map(ev));
test('O5a yanlış asetat: bulunamayan asetat kimliği ve başka asetatın imzası → UYGULANMAZ (bayat/degisti), tablo oluşmaz', async () => {
  if (!CHROME) return; const [, r] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: hazir([YANLIS_ASETAT]) }, 'o5a'), 'O5a'); kaydet('o5a', r); assert.equal(r.kayip, 'bayat'); assert.equal(r.baskaImza, 'degisti'); assert.equal(r.tablo, 0); });
test('O5b yanlış deste: önizleme başka deste nesnesine uygulanamaz (bayat); mevcut deste değişmez', async () => {
  if (!CHROME) return; const [, r] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: hazir([YANLIS_DESTE]) }, 'o5b'), 'O5b'); kaydet('o5b', r); assert.equal(r.r, 'bayat'); assert.equal(r.tablo, 0); });
test('O5c çift tıklama: ilk uygulama tek geri al adımıyla uygulanır, ikinci aynı kart REDDEDİLİR (degisti) ve ikinci adım eklenmez', async () => {
  if (!CHROME) return; const [, r] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: hazir([CIFT_TIK]) }, 'o5c'), 'O5c'); kaydet('o5c', r); assert.equal(r.ilk, 1); assert.equal(r.ikinci, 'degisti'); assert.equal(r.undo[1], r.undo[0] + 1, 'tek adım'); assert.equal(r.undo[2], r.undo[1], 'ikinci tıklama adım eklemez'); assert.equal(r.tablo, 1); });
test('O5d geri al sonrası aynı kart: asetat önizleme anındaki duruma döndüğü için GEÇERLİ kalır, tekrar uygulanır ve yine tek adım', async () => {
  if (!CHROME) return; const [, , r] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: hazir([CIFT_TIK, GERI_ALINCA]) }, 'o5d'), 'O5d'); kaydet('o5d', r); assert.equal(r.geriTablo, 0, 'geri al iki sütuna döndü'); assert.equal(r.yenidenUygula, 1); assert.equal(r.tablo, 1); });
test('O5e başka asetattaki öğrenci düzenlemesi: hedef asetat aynıysa öneri uygulanır VE öteki asetattaki düzenleme (renk/konum) korunur', async () => {
  if (!CHROME) return; const [, r] = evOrt(await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: hazir([BASKA_ASETAT]) }, 'o5e'), 'O5e'); kaydet('o5e', r); assert.equal(r.r, 1); assert.equal(r.korundu, true); assert.equal(r.renk, '#C9483B'); assert.equal(r.tablo, 1); });

summary();
