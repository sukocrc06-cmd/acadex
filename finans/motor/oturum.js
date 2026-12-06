/* ==========================================================================
   ACADEX FİNANS 2.0 · MOTOR · senaryo, oturum, olay günlüğü, değerlendirme, ilerleme
   (finans/motor/oturum.js), 06.12.2026

   Senaryo tanımı (finans/senaryo/*.js → AXF.senaryo.kaydet):
     { id, surum, dunya, lab, ad, kisa, sure, roller[], kaynaklar[{kurum, konu, kontrol}],
       baslangic(rnd) → durum (JSON; tutarlar kuruş),
       gorevler: [{ id, ad, kisa, onkosul[], beceri[], dogrula(durum, cevap) → { puan:{dogruluk,surec,gerekce,risk}, olaylar[], geri[] } }],
       uygula(durum, olay) → durum   (olay günlüğünü yeniden oynatan saf indirgeyici),
       rapor(durum, oturum) → { baslik, ozet, bolumler[] } }
   Oturum: { id, senaryo, surum, tohum, olaylar[{n, tip, gorev?, veri, anahtar, t}], bitti }
     - durum her zaman başlangıç + olayların yeniden oynanmasıyla bulunur (geçmiş değiştirilmez)
     - aynı idempotency anahtarı ikinci kez işlenmez; önceki sonuç döner
     - oturum, başladığı senaryo sürümüne sabitlenir
   Kayıt: localStorage 'acadex.finans2.v1'. Sunucuya geçişte bu dosya aynen Edge Function'da çalışabilir
   (saf fonksiyonlar; puan istemciden güvenilir kabul edilmez — bkz. finans/sql/finans2_taslak.sql).
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {};
  var KEY = 'acadex.finans2.v1';
  var kopya = function (o) { return JSON.parse(JSON.stringify(o)); };
  var depoOku = function () {
    try { var o = JSON.parse((W.localStorage && W.localStorage.getItem(KEY)) || 'null'); if (o && o.oturumlar) return o; } catch (e) { }
    return { surum: 1, profil: { bolum: null, rota: null, ad: null }, oturumlar: {}, portfoy: [], beceri: {}, son: null };
  };
  var depoYaz = function (d) { try { W.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } if (AXF.olay) AXF.olay('depo', d); };

  /* ---------------- senaryo kataloğu ---------------- */
  var SENARYO = {};
  var kaydet = function (def) {
    ['id', 'surum', 'dunya', 'ad'].forEach(function (k) { if (!def[k]) throw new Error('senaryo: ' + k + ' eksik'); });
    if (typeof def.baslangic !== 'function' || typeof def.uygula !== 'function' || !Array.isArray(def.gorevler)) throw new Error('senaryo: baslangic/uygula/gorevler eksik (' + def.id + ')');
    var ids = {}; def.gorevler.forEach(function (g) { if (ids[g.id]) throw new Error('senaryo: yinelenen görev ' + g.id); ids[g.id] = 1; (g.onkosul || []).forEach(function (o) { if (!ids[o]) throw new Error('senaryo: ön koşul önce tanımlanmalı ' + o); }); });
    SENARYO[def.id + '@' + def.surum] = def; SENARYO[def.id] = def; return def;
  };
  var bul = function (id, surum) { return SENARYO[surum ? id + '@' + surum : id] || null; };

  /* ---------------- oturum ---------------- */
  var yeniId = function () { return 'o' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); };
  var baslat = function (senaryoId, o) {
    var def = bul(senaryoId); if (!def) throw new Error('senaryo yok: ' + senaryoId);
    o = o || {};
    var ot = { id: o.id || yeniId(), senaryo: def.id, surum: def.surum, tohum: o.tohum == null ? Math.floor(Math.random() * 2147483647) : o.tohum, olaylar: [], basladi: Date.now(), bitti: false };
    if (o.kaydet !== false) { var d = depoOku(); d.oturumlar[ot.id] = ot; d.son = ot.id; depoYaz(d); }
    return ot;
  };
  var durum = function (ot) {
    var def = bul(ot.senaryo, ot.surum); if (!def) throw new Error('senaryo sürümü bulunamadı: ' + ot.senaryo + '@' + ot.surum);
    var s = def.baslangic(AXF.hesap.tohum(ot.tohum));
    s._tamam = {}; s._puan = {};
    ot.olaylar.forEach(function (ol) { s = uygulaOlay(def, s, ol); });
    return s;
  };
  var uygulaOlay = function (def, s, ol) {
    if (ol.tip === 'gorev') { s._tamam[ol.gorev] = true; s._puan[ol.gorev] = ol.veri.puan; s._cevap = s._cevap || {}; s._cevap[ol.gorev] = ol.veri.cevap; return s; }
    return def.uygula(s, ol) || s;
  };
  var acikGorevler = function (ot) {
    var def = bul(ot.senaryo, ot.surum), s = durum(ot);
    return def.gorevler.filter(function (g) { return !s._tamam[g.id] && (g.onkosul || []).every(function (o) { return s._tamam[o]; }); }).map(function (g) { return g.id; });
  };
  /* görev cevabı: doğrula → olayları ekle → kaydet. Aynı anahtar ikinci kez işlenmez. */
  var gonder = function (ot, gorevId, cevap, anahtar) {
    var def = bul(ot.senaryo, ot.surum), g = def.gorevler.filter(function (x) { return x.id === gorevId; })[0];
    if (!g) throw new Error('görev yok: ' + gorevId);
    anahtar = anahtar || (gorevId + ':' + JSON.stringify(cevap));
    var once = ot.olaylar.filter(function (o) { return o.anahtar === anahtar && o.tip === 'gorev'; })[0];
    if (once) return { tekrar: true, puan: once.veri.puan, geri: once.veri.geri, sonuc: once.veri.sonuc };
    var s = durum(ot);
    if (s._tamam[gorevId]) return { hata: 'Bu görev tamamlandı; düzeltme için senaryoyu yeniden başlat.' };
    var eksik = (g.onkosul || []).filter(function (o) { return !s._tamam[o]; });
    if (eksik.length) return { hata: 'Önce şu görev(ler): ' + eksik.join(', ') };
    var r = g.dogrula(kopya(s), kopya(cevap)) || {};
    var puan = normal(r.puan);
    var n = ot.olaylar.length;
    (r.olaylar || []).forEach(function (ol, i) { ot.olaylar.push({ n: n + i, tip: ol.tip, veri: ol.veri || {}, anahtar: anahtar + '#' + i, t: Date.now() }); });
    ot.olaylar.push({ n: ot.olaylar.length, tip: 'gorev', gorev: gorevId, veri: { cevap: cevap, puan: puan, geri: r.geri || [], sonuc: r.sonuc || null }, anahtar: anahtar, t: Date.now() });
    if (def.gorevler.every(function (x) { return x.id === gorevId || s._tamam[x.id]; })) ot.bitti = true;
    kaydetOturum(ot);
    if (ot.bitti) bitir(ot);
    return { puan: puan, geri: r.geri || [], sonuc: r.sonuc || null, bitti: ot.bitti };
  };
  var normal = function (p) { p = p || {}; var k = function (v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }; return { dogruluk: k(p.dogruluk), surec: k(p.surec == null ? p.dogruluk : p.surec), gerekce: k(p.gerekce == null ? p.dogruluk : p.gerekce), risk: k(p.risk == null ? p.dogruluk : p.risk) }; };
  var kaydetOturum = function (ot) { var d = depoOku(); d.oturumlar[ot.id] = ot; d.son = ot.id; depoYaz(d); };

  /* ---------------- değerlendirme: doğruluk, süreç, gerekçe, risk farkındalığı ---------------- */
  var AGIRLIK = { dogruluk: 0.45, surec: 0.25, gerekce: 0.15, risk: 0.15 };
  var degerlendir = function (ot) {
    var def = bul(ot.senaryo, ot.surum), s = durum(ot), top = { dogruluk: 0, surec: 0, gerekce: 0, risk: 0 }, n = 0, gorev = [];
    def.gorevler.forEach(function (g) { var p = s._puan[g.id]; if (!p) return; n++; Object.keys(top).forEach(function (k) { top[k] += p[k]; }); gorev.push({ id: g.id, ad: g.ad, puan: Math.round(genel(p) * 100), beceri: g.beceri || [] }); });
    Object.keys(top).forEach(function (k) { top[k] = n ? top[k] / n : 0; });
    return { olcut: top, genel: Math.round(genel(top) * 100), gorev: gorev, tamam: n, toplam: def.gorevler.length };
  };
  var genel = function (p) { return Object.keys(AGIRLIK).reduce(function (a, k) { return a + AGIRLIK[k] * (p[k] || 0); }, 0); };

  /* ---------------- bitiş: rapor portföye, beceriler ilerlemeye ---------------- */
  var bitir = function (ot) {
    var def = bul(ot.senaryo, ot.surum), d = depoOku(), e = degerlendir(ot), s = durum(ot);
    var rapor = def.rapor ? def.rapor(s, ot, e) : { baslik: def.ad, ozet: '', bolumler: [] };
    d.portfoy = d.portfoy.filter(function (p) { return p.oturum !== ot.id; });
    d.portfoy.unshift({ id: 'p' + ot.id, oturum: ot.id, senaryo: def.id, surum: def.surum, dunya: def.dunya, baslik: rapor.baslik, tarih: Date.now(), puan: e.genel, olcut: e.olcut, rapor: rapor });
    e.gorev.forEach(function (g) { g.beceri.forEach(function (b) { var r = d.beceri[b] || (d.beceri[b] = { en: 0, n: 0 }); r.n++; r.en = Math.max(r.en, g.puan); }); });
    d.oturumlar[ot.id] = ot; depoYaz(d);
    return e;
  };

  AXF.senaryo = { kaydet: kaydet, bul: bul, hepsi: function () { return Object.keys(SENARYO).filter(function (k) { return k.indexOf('@') < 0; }).map(function (k) { return SENARYO[k]; }); } };
  AXF.oturum = { baslat: baslat, durum: durum, gonder: gonder, acikGorevler: acikGorevler, degerlendir: degerlendir, AGIRLIK: AGIRLIK, genel: genel };
  AXF.depo = { oku: depoOku, yaz: depoYaz, KEY: KEY,
    profil: function (p) { var d = depoOku(); if (p) { Object.assign(d.profil, p); depoYaz(d); } return d.profil; },
    oturum: function (id) { var d = depoOku(); return d.oturumlar[id] || null; },
    sil: function (id) { var d = depoOku(); delete d.oturumlar[id]; if (d.son === id) d.son = null; depoYaz(d); } };
})(typeof window !== 'undefined' ? window : globalThis);
