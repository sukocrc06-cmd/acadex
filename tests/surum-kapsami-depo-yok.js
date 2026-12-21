/* RELEASE BLOCKER FIX (21.12.2026) · ÜRETİM GERÇEĞİ: migration 20261215/19/20 ÜRETİMDE UYGULANMAMIŞ (salt okunur katalog sorgusuyla doğrulandı: sunum_ek_bilet tablosu ve sunum_ek_… / ek_… RPC'leri yok).
   Sunucu depo yokken `ek_yenile` için `depo_yok` döndürür. Bu test istemcinin o durumda öğrenciye görünür hata/konsol hatası ÜRETMEDİĞİNİ ve yerel işlemlerin çalıştığını ölçer:
   araştırma kökenli (yol.k='research') kayıtlı bir destenin açılışı → ekAcilis → ek_yenile → depo_yok; model seçeneği kapalı sürümde sunulmaz; iki sütun → tablo (yerel) normal çalışır; yeni ek_* eylemi dışında sunucuya çağrı gitmez. Chrome yoksa ATLANDI. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir } = require('./_ac4a-surucu.js');
const FX = (a) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', a), 'utf8')), kopya = (o) => JSON.parse(JSON.stringify(o));
const el = (id, type, x, y, w, h, o) => Object.assign({ id, type, x, y, w, h, size: 19, color: '#0D1838', align: 'left', bold: false, text: '' }, o || {});
const deste = () => { const d = kopya(FX('sunum-79-hesap.json').S06.deste), s = d.slides[2]; d.lang = 'en'; s.lay = 'two'; s.src = ['x1'];
  s.els = [el('c-h', 'h', 70, 46, 820, 74, { text: 'Electric versus diesel buses', size: 34 }), el('c-t1', 't', 70, 160, 390, 40, { text: 'Electric Buses', size: 22 }), el('c-u1', 'ul', 70, 206, 390, 290, { text: 'Operating cost: Electricity is cheaper than diesel per km [1].\nMaintenance: Fewer moving parts reduce service visits [2].' }),
    el('c-t2', 't', 500, 160, 390, 40, { text: 'Diesel Buses', size: 22 }), el('c-u2', 'ul', 500, 206, 390, 290, { text: 'Maintenance: Engines need frequent servicing [2].\nOperating cost: Fuel prices vary a lot between years [1].' })];
  d.yol = { k: 'research', ekCagri: 0 }; d.dbId = '11111111-2222-4333-8444-555555555555'; return d; };
const ev = (f) => '(' + f.toString() + ')()';
const KUR = function () { window.__ekCagri = []; window.supabaseClient.functions.invoke = function (ad, o) { window.__ekCagri.push((o && o.body && o.body.action) || '?'); return Promise.resolve({ data: { durum: 'depo_yok' }, error: null }); }; deck.dbId = '11111111-2222-4333-8444-555555555555'; deck.yol = deck.yol || { k: 'research' }; deck.yol.k = 'research'; delete deck.yol.ekBilet; ekGecD(deck).yok = 0; ekGecD(deck).red = null; ekAcilis(deck); return 1; };      /* sürücü yenilemeyi kapatır (yok = 1); burada üretim gibi AÇIK */
const SONRA = function () { var m = (document.body.innerText || ''), g = ekGecD(deck); return JSON.stringify({ cagri: window.__ekCagri, red: g.red || null, hataMetni: /ek işlem kaydı yok|Yeniden oluşturulamadı|kayıt hatası|hata oluştu|error/i.test(m), kapsamDisi: kapsamDisi() }); };
const DONUS = function () { var s = deck.slides[2], r = ac4Iki(deck, s); if (!r || !r.h) return JSON.stringify({ red: r && r.red }); var res = imYoUygula(deck, { sid: s.id, imza: imYoImza(s), h: r.h }); return JSON.stringify({ ok: res.ok || null, red: res.red || null, tablo: s.els.some(function (e) { return e.type === 'table'; }) }); };

test('D1 üretim gerçeği (depo/RPC yok → ek_yenile depo_yok): açılışta konsol hatası ve görünür hata YOK; sunucuya yalnız ek_yenile gider; model eylemi (asetat_uret/toplu_onar/…) gitmez', async () => {
  if (!CHROME) return console.log('    · ATLANDI (Chrome yok)');
  const R = await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: [ev(KUR), '@bekle', ev(SONRA)] }, 'depo1'); assert.ok(R.o && R.o.ev, JSON.stringify(R).slice(0, 300)); R.o.ev.forEach((x) => assert.ok(!/^HATA/.test(String(x)), String(x)));
  assert.equal(R.hataK && R.hataK.length ? R.hataK.slice(0, 3) : undefined, undefined, 'konsol hatası'); const s = JSON.parse(R.o.ev[2]); if (process.env.RBF_KANIT) fs.writeFileSync(path.join(process.env.RBF_KANIT, 'depo-yok-acilis.json'), JSON.stringify(s, null, 1));
  assert.deepEqual(s.cagri, ['ek_yenile'], 'açılışta ek_yenile GERÇEKTEN tetiklendi (boş geçmesin): ' + s.cagri); assert.equal(s.red, 'depo_yok', 'sunucunun depo_yok yanıtı istemcide nedeni olarak tutuldu'); assert.equal(s.kapsamDisi, true, 'üretim varsayılanı: model kapalı'); assert.ok(s.cagri.every((a) => a === 'ek_yenile'), 'yalnız ek_yenile: ' + s.cagri); assert.ok(!s.cagri.some((a) => /^(asetat_uret|toplu_onar|icerik_onar|sohbet_duzenle)$/.test(a))); assert.equal(s.hataMetni, false, 'ekranda hata metni yok'); });
test('D2 depo yokken yerel işlem (iki sütun → tablo) normal uygulanır; ek hak/bilet gerekmez', async () => {
  if (!CHROME) return; const R = await calistir({ deste: deste(), slayt: 2, istek: 'x', eval: [ev(KUR), '@bekle', ev(DONUS)] }, 'depo2'); assert.ok(R.o && R.o.ev); const d = JSON.parse(R.o.ev[2]); assert.equal(d.ok, 1, JSON.stringify(d)); assert.equal(d.tablo, true); });
summary();
