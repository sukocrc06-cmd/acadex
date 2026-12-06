/* ==========================================================================
   ACADEX FİNANS 2.0 · MOTOR · muhasebe (finans/motor/muhasebe.js), 06.12.2026
   Hesap planı (Tekdüzen Hesap Planı'ndan seçilmiş hesaplar + sadeleştirilmiş banka hesapları),
   yevmiye fişi doğrulama (borç = alacak), ters kayıt, büyük defter, mizan, bilanço ve gelir tablosu.
   Kayıtlar değiştirilmez: düzeltme = ters kayıt + yeni kayıt.
   window.AXF.muhasebe = { HESAP, fisDogrula, defter, tersKayit, mizan, tablolar, karsilastir }
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF = W.AXF || {};
  /* tur: A aktif, P pasif, O özkaynak, G gelir, M gider/maliyet; nb: normal bakiye (B/A) */
  var HESAP = {
    100: ['Kasa', 'A', 'B'], 101: ['Alınan Çekler', 'A', 'B'], 102: ['Bankalar', 'A', 'B'], 120: ['Alıcılar', 'A', 'B'], 150: ['İlk Madde ve Malzeme', 'A', 'B'],
    153: ['Ticari Mallar', 'A', 'B'], 159: ['Verilen Sipariş Avansları', 'A', 'B'], 190: ['Devreden KDV', 'A', 'B'], 191: ['İndirilecek KDV', 'A', 'B'], 253: ['Tesis, Makine ve Cihazlar', 'A', 'B'],
    300: ['Banka Kredileri', 'P', 'A'], 320: ['Satıcılar', 'P', 'A'], 335: ['Personele Borçlar', 'P', 'A'], 360: ['Ödenecek Vergi ve Fonlar', 'P', 'A'], 361: ['Ödenecek Sosyal Güvenlik Kesintileri', 'P', 'A'],
    391: ['Hesaplanan KDV', 'P', 'A'], 500: ['Sermaye', 'O', 'A'], 600: ['Yurt İçi Satışlar', 'G', 'A'], 611: ['Satış İskontoları', 'G', 'B'], 642: ['Faiz Gelirleri', 'G', 'A'],
    621: ['Satılan Ticari Mallar Maliyeti', 'M', 'B'], 760: ['Pazarlama Satış ve Dağıtım Giderleri', 'M', 'B'], 770: ['Genel Yönetim Giderleri', 'M', 'B'], 780: ['Finansman Giderleri', 'M', 'B'],
    /* banka bakış açısı (eğitim için sadeleştirilmiş adlar; bankaların kendi tekdüzen planı ayrıdır) */
    B10: ['Tüketici Kredileri', 'A', 'B'], B20: ['Müşteri Vadesiz Mevduatı', 'P', 'A'], B30: ['Ücret ve Komisyon Gelirleri', 'G', 'A'], B40: ['Ödenecek Vergiler (BSMV)', 'P', 'A'], B50: ['Kredi Faiz Gelirleri', 'G', 'A']
  };
  var ad = function (k) { return HESAP[k] ? HESAP[k][0] : String(k); };
  /* fiş: { no, tarih, aciklama, satirlar: [{ h, b?: kuruş, a?: kuruş }] } */
  var fisDogrula = function (f) {
    var hata = [], b = 0, a = 0;
    if (!f || !Array.isArray(f.satirlar) || f.satirlar.length < 2) hata.push('Fişte en az iki satır olmalı.');
    (f && f.satirlar || []).forEach(function (s, i) {
      if (!HESAP[s.h]) hata.push((i + 1) + '. satır: hesap planında olmayan hesap (' + s.h + ').');
      var sb = s.b || 0, sa = s.a || 0;
      if (!Number.isSafeInteger(sb) || !Number.isSafeInteger(sa) || sb < 0 || sa < 0) hata.push((i + 1) + '. satır: tutar kuruş cinsinden pozitif tam sayı olmalı.');
      if ((sb > 0) === (sa > 0)) hata.push((i + 1) + '. satır: ya borç ya alacak tutarı olmalı.');
      b += sb; a += sa;
    });
    if (b !== a) hata.push('Borç (' + b + ') ve alacak (' + a + ') toplamı eşit değil.');
    return { gecerli: hata.length === 0, hata: hata, borc: b, alacak: a };
  };
  var tersKayit = function (f, no, aciklama) { return { no: no, tarih: f.tarih, aciklama: aciklama || ('Ters kayıt: ' + f.no), ters: f.no, satirlar: f.satirlar.map(function (s) { return { h: s.h, b: s.a || 0, a: s.b || 0 }; }).map(function (s) { if (!s.b) delete s.b; if (!s.a) delete s.a; return s; }) }; };
  /* büyük defter: hesap → { b, a, bakiye (normal yönde +), hareket[] } */
  var defter = function (fisler) {
    var D = {};
    fisler.forEach(function (f) { f.satirlar.forEach(function (s) { var d = D[s.h] || (D[s.h] = { h: s.h, ad: ad(s.h), b: 0, a: 0, hareket: [] }); d.b += s.b || 0; d.a += s.a || 0; d.hareket.push({ no: f.no, b: s.b || 0, a: s.a || 0 }); }); });
    Object.keys(D).forEach(function (k) { var nb = HESAP[k] ? HESAP[k][2] : 'B'; D[k].bakiye = nb === 'B' ? D[k].b - D[k].a : D[k].a - D[k].b; D[k].tur = HESAP[k] ? HESAP[k][1] : '?'; });
    return D;
  };
  var mizan = function (fisler) {
    var D = defter(fisler), satir = Object.keys(D).sort().map(function (k) { return D[k]; }), tb = 0, ta = 0;
    satir.forEach(function (d) { tb += d.b; ta += d.a; });
    return { satirlar: satir, borc: tb, alacak: ta, denk: tb === ta };
  };
  /* basit tablolar: aktif = pasif + özkaynak + (gelir − gider) */
  var tablolar = function (fisler) {
    var D = defter(fisler), t = { A: 0, P: 0, O: 0, G: 0, M: 0 };
    Object.keys(D).forEach(function (k) { var d = D[k]; if (t[d.tur] != null) t[d.tur] += d.bakiye; });
    var kar = t.G - t.M;
    return { aktif: t.A, borclar: t.P, ozkaynak: t.O, gelir: t.G, gider: t.M, donemKari: kar, denklik: t.A === t.P + t.O + kar };
  };
  /* öğrencinin fişi ile beklenen fişi karşılaştır (satır sırası önemsiz) */
  var karsilastir = function (ogr, bek) {
    var key = function (s) { return s.h + '|' + (s.b ? 'B' : 'A') + '|' + (s.b || s.a); };
    var o = ogr.satirlar.map(key).sort(), b = bek.satirlar.map(key).sort(), dogru = 0;
    var kalan = o.slice(); b.forEach(function (k) { var i = kalan.indexOf(k); if (i >= 0) { dogru++; kalan.splice(i, 1); } });
    return { dogru: dogru, toplam: b.length, fazla: kalan.length, tam: dogru === b.length && kalan.length === 0 };
  };
  AXF.muhasebe = { HESAP: HESAP, ad: ad, fisDogrula: fisDogrula, tersKayit: tersKayit, defter: defter, mizan: mizan, tablolar: tablolar, karsilastir: karsilastir };
})(typeof window !== 'undefined' ? window : globalThis);
