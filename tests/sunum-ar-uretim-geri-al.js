/* ==========================================================================
   ACADEX — STUDENT FIRST ARCHITECTURAL RECOVERY · P0-01 ÜRETİMİ GERİ ALMA SÖZLEŞMESİ (tests/sunum-ar-uretim-geri-al.js)

   NEDEN VAR (18.12.2026): gerçek kabulde ilk üretim hesaptaki dolu bir destenin üzerine yazıldı (test sürücüsü "+ yeni sunum"u atladı). Ürünün "geri al"ı slaytları ve
   başlığı geri getirdi; deste düzeyindeki KAYITLAR (kaynak kaydı, #68 künyesi, üretim yolu + teslim kapısı, kalite raporu, son denetim) geri gelmedi — üstelik yeni
   üretimin kayıtlarıyla kaldı: eski slaytlar yeni üretimin kaynaklarına/kalite puanına bağlı görünürdü. Kök neden: printDeck (ekleme dışı) bu kayıtları değiştirir, ama
   üretim adımının anlık görüntüsü yalnız slayt/başlık/ölçek taşıyordu. Düzeltme: üretim adımı 'uretim' kipiyle (snap/pushUretim) bu kayıtları da taşır.
   Bu dosya anlık görüntü/geri al/yinele işlevlerini ürün kaynağından dilimleyip çalıştırır (sahte deste + kancalar); yeni API çağrısı yok.
   Çalıştırma:  node tests/sunum-ar-uretim-geri-al.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = readSource('js/acadex-ink.js');
const dilim = (a, b) => { const i = INK.indexOf(a), j = INK.indexOf(b, i + 1); assert.ok(i > 0 && j > i, 'dilim: ' + a.slice(0, 40)); return INK.slice(i, j); };

/* ürünün kendi snap / push / pushUretim / snapKip / restore / undo / redo işlevleri, sahte ortamla */
const kaynak = dilim('  var snap = function (tm) {', '  var paintHist = function');
const kur = (deck0) => new Function('deck0', 'var deck = deck0, fitTaban = null, undoS = [], redoS = [], selId = null, bayrak = { renderAll: 0, dirty: 0, kalite: 0 };'
  + 'var arr = function (x) { return Array.isArray(x) ? x : []; }, yaziIz = function () { return "iz"; }, fitIzKur = function () {}, temaKur = function (d) { return { def: d }; }, yaziFit = function () {},'
  + 'kaliteGeriYukle = function () { bayrak.kalite++; return false; }, paintKalite = function () {}, renderAll = function () { bayrak.renderAll++; }, dirty = function () { bayrak.dirty++; }, paintHist = function () {}, imGeriBildir = null;'
  + kaynak + '; return { get deck() { return deck; }, set deck(v) { deck = v; }, push: push, pushUretim: pushUretim, pushTm: function () { undoS.push(snap(1)); redoS = []; }, undo: undo, redo: redo, undoS: undoS, bayrak: bayrak };')(deck0);

const eskiDeste = () => ({ slides: [{ id: 'a1', els: [{ id: 'e1', type: 'h', text: 'Eski başlık' }] }, { id: 'a2', els: [] }], cur: 1, title: 'Eski sunum', lang: 'tr',
  kaynaklar: [{ sid: 's-eski', url: 'https://example.org/eski', n: 1 }], butunluk: { sentetik: false, talep: ['x'] }, yol: { k: 'research', kaynak: 3, istek: 1, tam: 1, uret: ['a1', 'a2'], kapi: { denetim: 'tamam', iddia: 4 } },
  quality: { puan: 81, icerik: 'eski' }, qualityKey: 'eski-anahtar', sonqa: { durum: 'tamam', h: 'eski' } });
const yeniUretim = (d) => { d.slides = [{ id: 'n1', els: [{ id: 'f1', type: 'h', text: 'Yeni başlık' }] }]; d.cur = 0; d.title = 'Yeni üretim'; d.kaynaklar = [{ sid: 's-yeni', n: 1 }]; d.butunluk = { sentetik: true, talep: ['y'] }; d.yol = { k: 'research', kaynak: 7, istek: 2, tam: 0, uret: ['n1'], kapi: { denetim: 'kismi', iddia: 9 } }; d.quality = { puan: 40, icerik: 'yeni' }; d.qualityKey = 'yeni-anahtar'; d.sonqa = { durum: 'hata', h: 'yeni' }; };
const kayitlar = (d) => JSON.stringify({ k: d.kaynaklar, b: d.butunluk, y: d.yol, q: d.quality, qk: d.qualityKey, s: d.sonqa, sl: d.slides.map((x) => x.id), t: d.title });

test('U1 gerçek S1 kusuru (HEAD davranışı): yalnız slayt/başlık anlık görüntüsü eski deste kayıtlarını geri getirmez ve yeni üretimin kayıtlarını eski slaytlara bırakır', () => {
  const E = kur(eskiDeste()), once = kayitlar(E.deck); E.push(); yeniUretim(E.deck); E.undo();      /* eski davranış: printDeck de push() çağırıyordu */
  assert.deepEqual(E.deck.slides.map((x) => x.id), ['a1', 'a2']); assert.equal(E.deck.title, 'Eski sunum');
  assert.notEqual(kayitlar(E.deck), once, 'push() kayıtları taşımaz: eski slaytlar yeni üretimin kaynak/kalite kaydıyla kalır (kusurun kendisi)'); assert.equal(E.deck.kaynaklar[0].sid, 's-yeni');
});
test('U2 düzeltme: üretim adımı (pushUretim) geri alınınca slaytlar, başlık VE bütün deste düzeyi kayıtlar birebir eskisine döner; yinele yeni üretimi geri getirir', () => {
  const E = kur(eskiDeste()), once = kayitlar(E.deck); E.pushUretim(); yeniUretim(E.deck); const sonra = kayitlar(E.deck);
  E.undo(); assert.equal(kayitlar(E.deck), once, 'geri al: eski kayıtların hepsi'); assert.equal(E.deck.kaynaklar[0].sid, 's-eski'); assert.equal(E.deck.yol.kapi.denetim, 'tamam'); assert.equal(E.deck.quality.puan, 81); assert.equal(E.deck.sonqa.h, 'eski');
  E.redo(); assert.equal(kayitlar(E.deck), sonra, 'yinele: yeni üretim kayıtları da geri gelir (kayıp yok)');
  E.undo(); assert.equal(kayitlar(E.deck), once, 'ikinci geri al aynı');
});
test('U3 karşı örnek: eski destede kayıt YOKSA geri al o kaydı siler (yeni üretimin kaydı sızmaz); sıradan düzenleme adımı (push) deste kayıtlarına dokunmaz', () => {
  const d0 = { slides: [{ id: 'a1', els: [] }], cur: 0, title: 'Boş', lang: 'tr' }, E = kur(d0); E.pushUretim(); yeniUretim(E.deck);
  E.undo(); assert.equal(E.deck.kaynaklar, undefined, 'eski destede kaynak kaydı yoktu: kalmamalı'); assert.equal(E.deck.yol, undefined); assert.equal(E.deck.butunluk, undefined); assert.equal(E.deck.quality, null); assert.equal(E.deck.sonqa, undefined);
  const F = kur(eskiDeste()); F.push(); F.deck.slides[0].els[0].text = 'düzenlendi'; F.deck.quality = { puan: 99 }; F.undo();
  assert.equal(F.deck.slides[0].els[0].text, 'Eski başlık', 'metin düzenlemesi geri alınır'); assert.equal(F.deck.quality.puan, 99, 'sıradan adım deste düzeyi kaydı geri almaz (ölçüm sonradan yapıldı)');
});
test('U4 karşı örnek: tema/marka adımı (pushTm) üretim kayıtlarını taşımaz; üretim adımının yinelemesi de aynı kipte kalır (sıra karışmaz)', () => {
  const E = kur(eskiDeste()); E.pushTm(); assert.ok(!/"ur":1/.test(E.undoS[E.undoS.length - 1]), 'tema adımı üretim kipi değil'); E.deck.quality = { puan: 55 }; E.undo(); assert.equal(E.deck.quality.puan, 55, 'tema geri alınınca ölçüm silinmez');
  const G = kur(eskiDeste()); G.pushUretim(); yeniUretim(G.deck); G.undo(); G.redo(); G.undo(); G.redo(); assert.equal(G.deck.kaynaklar[0].sid, 's-yeni'); assert.ok(G.bayrak.dirty >= 4, 'her geri alma kaydeder');
});
test('U5 bağlantı: printDeck yalnız EKLEME DIŞI üretimde pushUretim çağırır (ekleme normal push); yeni kayıtlar değişmeden ÖNCE', () => {
  assert.match(INK, /if \(mode === 'append'\) push\(\); else pushUretim\(\); var made = strips\.map/);
  const i = INK.indexOf("if (mode === 'append') push(); else pushUretim();"), j = INK.indexOf('deck.kaynaklar = kyR.kaynaklar', i), k = INK.indexOf('deck.quality = plotMeta.quality || null', i);
  assert.ok(i > 0 && j > i && k > j, 'sıra: anlık görüntü → kaynak kaydı → kalite');
});

summary();
