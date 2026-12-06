/* ==========================================================================
   ACADEX FİNANS 2.0 · SENARYO · İthalat maliyeti (finans/senaryo/ithalat.js), 06.12.2026
   Business World › Global Trade. Uçtan uca: dört teklifte Incoterms 2020 sorumlulukları →
   gümrük kıymeti, vergiler ve KDV → teslim süresi kısıtıyla tedarikçi seçimi → ödeme yöntemi ve
   kur riski → ithalat muhasebe kaydı. Kur, vergi oranları ve masraflar kurgusal ders değerleridir.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, P = AXF.para, M = AXF.muhasebe;
  var KALEM = [['ihracat', 'Çıkış ülkesinde yükleme ve ihracat gümrüklemesi'], ['navlun', 'Ana taşıma (navlun)'], ['sigorta', 'Taşıma sigortası'], ['ithalat', 'Varış gümrüklemesi ve ithalat vergileri'], ['ic', 'Türkiye içi taşıma (limandan depoya)']];
  var RISK = [['tesis', 'Satıcının tesisinde, malı alıcıya hazır ettiğinde'], ['yukleme', 'Çıkış limanında mal gemiye yüklendiğinde'], ['varis', 'Varış yerinde, boşaltmaya hazır teslim edildiğinde']];
  /* Incoterms 2020: alıcının ödediği kalemler ve riskin geçtiği yer */
  var INCO = {
    EXW: { alici: ['ihracat', 'navlun', 'sigorta', 'ithalat', 'ic'], risk: 'tesis' },
    FOB: { alici: ['navlun', 'sigorta', 'ithalat', 'ic'], risk: 'yukleme' },
    CIF: { alici: ['ithalat', 'ic'], risk: 'yukleme' },
    DAP: { alici: ['ithalat'], risk: 'varis' }
  };
  var baslangic = function (r) {
    var kur = { USD: r.adim(41.6, 42.6, 0.05), EUR: r.adim(48.2, 49.4, 0.05) }, adet = r.sec([300, 400, 500]);
    var f = function (v) { return Math.round(v * r.arasi(0.94, 1.06) * 100); };   /* döviz kuruşu (cent) */
    var T = [
      { id: 'A', ulke: 'Almanya', bayrak: '🇩🇪', yer: 'Stuttgart fabrika', liman: 'Hamburg', inco: 'EXW', para: 'EUR', birim: f(182), sure: 26, mense: 'AB', iliski: 'yeni', masraf: { ihracat: f(2250 / adet * adet) , navlun: f(3900), sigortaOran: 0.003 } },
      { id: 'B', ulke: 'Çin', bayrak: '🇨🇳', yer: 'Ningbo limanı', liman: 'Ningbo', inco: 'FOB', para: 'USD', birim: f(148), sure: r.sec([45, 48]), mense: 'Çin', iliski: 'yeni', masraf: { navlun: f(6200), sigortaOran: 0.003 } },
      { id: 'C', ulke: 'İtalya', bayrak: '🇮🇹', yer: 'Mersin limanı', liman: 'Genova', inco: 'CIF', para: 'EUR', birim: f(198), sure: 31, mense: 'AB', iliski: 'eski', masraf: {} },
      { id: 'D', ulke: 'Almanya', bayrak: '🇩🇪', yer: 'İstanbul depo', liman: 'Hamburg', inco: 'DAP', para: 'EUR', birim: f(214), sure: 22, mense: 'AB', iliski: 'eski', masraf: {} }
    ];
    return { firma: 'Liman Makine Ltd.', urun: 'Hidrolik pompa (GTİP 8413)', adet: adet, kur: kur, teklif: T, ihtiyacGun: 40,
      tr: { gumrukleme: P.kr(18000), icNakliye: P.kr(24000) }, vergi: { AB: { gv: 0, igv: 0 }, 'Çin': { gv: 0.027, igv: 0.10 } }, kdv: 0.20, akreditifOran: 0.0025, secim: null, odeme: null };
  };
  /* ---- motor hesapları ---- */
  var tlOf = function (s, cent, para) { return P.yuvarla(cent * s.kur[para]); };          /* döviz cent → TL kuruş */
  var malBedeli = function (s, t) { return t.birim * s.adet; };                          /* döviz cent */
  var kiymet = function (s, t) {
    /* gümrük kıymeti (CIF, Türkiye sınırına kadar): mal + alıcının ödediği navlun ve sigorta; CIF/DAP fiyatı bu masrafları içerir */
    var mal = malBedeli(s, t), nav = t.masraf.navlun || 0, sig = t.masraf.sigortaOran ? P.yuvarla(mal * t.masraf.sigortaOran) : 0, ihr = t.masraf.ihracat || 0;
    var cifD = mal + nav + sig + (t.inco === 'EXW' ? ihr : 0), cifTL = tlOf(s, cifD, t.para), v = s.vergi[t.mense];
    var gv = P.carp(cifTL, v.gv), igv = P.carp(cifTL, v.igv), matrah = cifTL + gv + igv, kdv = P.carp(matrah, s.kdv);
    return { cifD: cifD, cifTL: cifTL, gv: gv, igv: igv, kdvMatrah: matrah, kdv: kdv, nav: nav, sig: sig, ihr: ihr };
  };
  /* depoya teslim maliyeti (KDV hariç: KDV indirilebilir, maliyete girmez) */
  var maliyet = function (s, t) {
    var k = kiymet(s, t), A = INCO[t.inco].alici, mal = tlOf(s, malBedeli(s, t), t.para), kal = [['Mal bedeli', mal]];
    if (A.indexOf('ihracat') >= 0 && k.ihr) kal.push(['İhracat gümrükleme ve yükleme', tlOf(s, k.ihr, t.para)]);
    if (A.indexOf('navlun') >= 0 && k.nav) kal.push(['Navlun', tlOf(s, k.nav, t.para)]);
    if (A.indexOf('sigorta') >= 0 && k.sig) kal.push(['Sigorta', tlOf(s, k.sig, t.para)]);
    kal.push(['Varış gümrüklemesi', s.tr.gumrukleme]);
    if (k.gv) kal.push(['Gümrük vergisi', k.gv]); if (k.igv) kal.push(['İlave gümrük vergisi', k.igv]);
    if (A.indexOf('ic') >= 0) kal.push(['Türkiye içi taşıma', s.tr.icNakliye]);
    var top = kal.reduce(function (a, x) { return a + x[1]; }, 0);
    return { kalem: kal, toplam: top, birim: P.yuvarla(top / s.adet), kdv: k.kdv, kiymet: k, mal: mal };
  };
  var enIyi = function (s) { var L = s.teklif.filter(function (t) { return t.sure <= s.ihtiyacGun; }).map(function (t) { return { id: t.id, m: maliyet(s, t).toplam }; }).sort(function (a, b) { return a.m - b.m; }); return L[0] ? L[0].id : null; };
  var bulT = function (s, id) { return s.teklif.filter(function (t) { return t.id === id; })[0]; };
  var beklenenOdeme = function (s) { var t = bulT(s, s.secim); return t && t.iliski === 'eski' ? 'mal' : 'akreditif'; };
  var beklenenFis = function (s) {
    var t = bulT(s, s.secim), m = maliyet(s, t), toplam = m.toplam + (s.odeme && s.odeme.yontem === 'akreditif' ? akreditifMasraf(s) : 0);
    return { no: 'I-1', aciklama: 'İthalatın maliyete alınması', satirlar: [{ h: 153, b: toplam }, { h: 191, b: m.kdv }, { h: 320, a: m.mal }, { h: 102, a: toplam - m.mal + m.kdv }] };
  };
  var akreditifMasraf = function (s) { var t = bulT(s, s.secim); return t ? P.carp(maliyet(s, t).mal, s.akreditifOran) : 0; };
  var jaccard = function (a, b) { var A = {}, u = {}, k = 0; a.forEach(function (x) { A[x] = 1; u[x] = 1; }); b.forEach(function (x) { if (A[x]) k++; u[x] = 1; }); var n = Object.keys(u).length; return n ? k / n : 1; };
  var yakin = function (v, h) { return isFinite(v) && Math.abs(v - h) <= Math.max(200, Math.abs(h) * 0.003); };
  var ODEME = { pesin: 'Peşin ödeme', mal: 'Mal mukabili (açık hesap)', vesaik: 'Vesaik mukabili', akreditif: 'Akreditif' };

  var gorevler = [
    { id: 'inco', ad: 'Teslim şekilleri', kisa: 'Dört teklifte hangi masrafları senin ödediğini ve riskin nerede sana geçtiğini işaretle (Incoterms 2020).', beceri: ['incoterms'],
      dogrula: function (s, c) {
        var dk = 0, dr = 0, geri = [];
        s.teklif.forEach(function (t) { var I = INCO[t.inco], sec = (c.alici && c.alici[t.id]) || [], j = jaccard(sec, I.alici), rOk = c.risk && c.risk[t.id] === I.risk; dk += j; if (rOk) dr++;
          geri.push((j === 1 && rOk ? '✓ ' : '✗ ') + t.id + ' · ' + t.inco + ': alıcı öder → ' + I.alici.map(function (a) { return KALEM.filter(function (x) { return x[0] === a; })[0][1].split(' (')[0].toLowerCase(); }).join(', ') + '; risk: ' + RISK.filter(function (x) { return x[0] === I.risk; })[0][1].toLowerCase() + '.'); });
        geri.push('Dikkat: CIF\'te navlunu ve sigortayı satıcı öder ama risk, mal çıkış limanında gemiye yüklenince alıcıya geçer.');
        return { puan: { dogruluk: dk / 4, surec: dk / 4, gerekce: dr / 4, risk: dr / 4 }, geri: geri };
      } },
    { id: 'kiymet', ad: 'Gümrük kıymeti ve vergiler', kisa: 'Çin teklifinin (FOB Ningbo) gümrük kıymetini, vergilerini ve KDV\'sini hesapla.', onkosul: ['inco'], beceri: ['gumruk-kiymeti'],
      dogrula: function (s, c) {
        var t = bulT(s, 'B'), k = kiymet(s, t), L = [['cifTL', 'Gümrük kıymeti (CIF, ₺)', k.cifTL], ['gv', 'Gümrük vergisi', k.gv], ['igv', 'İlave gümrük vergisi', k.igv], ['kdvMatrah', 'KDV matrahı', k.kdvMatrah], ['kdv', 'KDV', k.kdv]], d = 0, geri = [];
        L.forEach(function (x) { var ok = yakin(c[x[0]], x[2]); if (ok) d++; geri.push((ok ? '✓ ' : '✗ ') + x[1] + ': ' + P.bicim(x[2])); });
        geri.unshift('CIF = FOB ' + P.bicim(malBedeli(s, t), { birim: '$' }) + ' + navlun ' + P.bicim(k.nav, { birim: '$' }) + ' + sigorta ' + P.bicim(k.sig, { birim: '$' }) + ' = ' + P.bicim(k.cifD, { birim: '$' }) + ' × ' + s.kur.USD.toFixed(2).replace('.', ',') + ' ₺');
        return { puan: { dogruluk: d / 5, surec: (yakin(c.cifTL, k.cifTL) ? 0.5 : 0) + (yakin(c.kdvMatrah, k.kdvMatrah) ? 0.5 : 0), gerekce: d / 5, risk: d / 5 }, geri: geri, sonuc: k };
      } },
    { id: 'secim', ad: 'Tedarikçi seçimi', kisa: 'Müşterinin malı ' + 40 + ' gün içinde istediğini unutma. Depoya teslim birim maliyeti (KDV hariç) en düşük ve süresi uyan teklifi seç.', onkosul: ['kiymet'], beceri: ['birim-maliyet', 'incoterms'],
      dogrula: function (s, c) {
        var e = enIyi(s), t = bulT(s, c.secim), m = t ? maliyet(s, t) : null, sOk = c.secim === e, bOk = m && yakin(c.birim, m.birim);
        var tab = s.teklif.map(function (x) { var mm = maliyet(s, x); return x.id + ' ' + x.inco + ': ' + P.bicim(mm.birim) + '/adet · ' + x.sure + ' gün' + (x.sure > s.ihtiyacGun ? ' (süre uymuyor)' : ''); });
        return { puan: { dogruluk: sOk ? 1 : 0, surec: bOk ? 1 : 0.3, gerekce: sOk ? 1 : 0.3, risk: t && t.sure <= s.ihtiyacGun ? 1 : 0 }, olaylar: [{ tip: 'secim', veri: { id: c.secim } }],
          geri: tab.concat([(sOk ? '✓' : '✗') + ' En uygun teklif: ' + e + '. KDV maliyete girmez; ithalatta ödenen KDV 191\'e alınıp indirilir. AB menşeli mal A.TR belgesiyle gümrük vergisinden muaftır.']), sonuc: { enIyi: e } };
      } },
    { id: 'odeme', ad: 'Ödeme yöntemi ve kur', kisa: 'Seçtiğin tedarikçiyle ödeme yöntemini belirle; ödeme 60 gün sonra dövizle: kur riskine karşı ne yaparsın?', onkosul: ['secim'], beceri: ['dis-ticaret-odeme', 'kur-riski'],
      dogrula: function (s, c) {
        var b = beklenenOdeme(s), t = bulT(s, s.secim), yOk = c.yontem === b, kab = c.yontem === 'vesaik' ? 0.6 : 0, fOk = c.forward === true;
        return { puan: { dogruluk: yOk ? 1 : kab, surec: yOk ? 1 : kab, gerekce: fOk ? 1 : 0.3, risk: c.yontem === 'pesin' ? 0 : fOk ? 1 : 0.4 }, olaylar: [{ tip: 'odeme', veri: { yontem: c.yontem, forward: !!c.forward } }],
          geri: [(yOk ? '✓ ' : '✗ ') + (t.iliski === 'eski' ? 'Yıllardır çalıştığın güvenilir tedarikçi: mal mukabili (açık hesap) en ucuz ve alıcı lehine.' : 'İlk kez çalışılan tedarikçi ve büyük tutar: akreditif iki tarafı da korur (bedeli ≈ ' + P.bicim(akreditifMasraf(s)) + ').'), 'Peşin ödeme bütün riski alıcıya yükler.', (fOk ? '✓' : '✗') + ' Bütçe TL ile yapıldı ve ödeme 60 gün sonra dövizle: forward alım kuru sabitler.'] };
      } },
    { id: 'kayit', ad: 'İthalat kaydı', kisa: 'Malın depoya girişini kaydet: maliyet unsurları 153\'e, ödenen KDV 191\'e.', onkosul: ['odeme'], beceri: ['yevmiye'],
      dogrula: function (s, c) {
        var f = { no: 'I-1', satirlar: c.satirlar || [] }, v = M.fisDogrula(f), bek = beklenenFis(s), k = M.karsilastir(f, bek);
        return { puan: { dogruluk: k.dogru / k.toplam, surec: v.gecerli ? 1 : 0, gerekce: k.tam ? 1 : 0.5, risk: v.gecerli ? 1 : 0.3 }, olaylar: [{ tip: 'kayit', veri: bek }],
          geri: [v.gecerli ? '✓ Fiş dengeli.' : '✗ ' + v.hata.join(' '), 'Beklenen: ' + bek.satirlar.map(function (x) { return (x.b ? 'B ' : 'A ') + x.h + ' ' + M.ad(x.h) + ' ' + P.bicim(x.b || x.a); }).join(' · '), 'Gerçekte maliyet unsurları önce 159 Verilen Sipariş Avansları\'nda (ithalat dosyası) toplanır, dosya kapanınca 153\'e aktarılır.'] };
      } }
  ];
  var uygula = function (s, ol) { if (ol.tip === 'secim') s.secim = ol.veri.id; if (ol.tip === 'odeme') s.odeme = ol.veri; if (ol.tip === 'kayit') s.kayit = ol.veri; return s; };
  var rapor = function (s, ot, e) {
    var t = bulT(s, s.secim), m = t ? maliyet(s, t) : null;
    return { baslik: 'İthalat maliyet raporu · ' + s.urun.split(' (')[0], ozet: t ? t.id + ' · ' + t.ulke + ' (' + t.inco + ')' : '—',
      bolumler: [
        { b: 'Sipariş', s: [['Ürün', s.urun], ['Adet', String(s.adet)], ['Kurlar (kurgusal)', 'USD ' + s.kur.USD.toFixed(2) + ' · EUR ' + s.kur.EUR.toFixed(2)]] },
        { b: 'Teklif karşılaştırması', s: s.teklif.map(function (x) { var mm = maliyet(s, x); return [x.id + ' · ' + x.ulke + ' ' + x.inco, P.bicim(mm.birim) + '/adet · ' + x.sure + ' gün']; }) },
        { b: 'Seçilen teklif', s: m ? m.kalem.map(function (k) { return [k[0], P.bicim(k[1])]; }).concat([['Toplam (KDV hariç)', P.bicim(m.toplam)], ['Birim maliyet', P.bicim(m.birim)], ['Ödenen KDV (indirilir)', P.bicim(m.kdv)]]) : [] },
        { b: 'Ödeme', s: [['Yöntem', s.odeme ? ODEME[s.odeme.yontem] : '—'], ['Kur riski', s.odeme && s.odeme.forward ? 'Forward ile sabitlendi' : 'Açık']] },
        { b: 'Değerlendirme', s: [['Genel', '%' + e.genel], ['Doğruluk / süreç / gerekçe / risk', ['dogruluk', 'surec', 'gerekce', 'risk'].map(function (x) { return '%' + Math.round(e.olcut[x] * 100); }).join(' · ')]] }
      ] };
  };
  AXF.senaryo.kaydet({
    id: 'ithalat-maliyeti', surum: '1.0.0', dunya: 'sirket', lab: 'trade', ad: 'İthalat maliyeti', kisa: 'Dört ülkeden dört teklif: teslim şekli, gümrük kıymeti, vergiler, süre, ödeme yöntemi ve kur riskiyle depoya teslim maliyetini bul.', sure: '15–20 dk', seviye: 'Orta',
    roller: ['dis-ticaret-uzmani', 'finans-analisti'], sinav: ['Uluslararası ticaret', 'Gümrük müşavir yrd.', 'Banka MT'],
    kaynaklar: [{ kurum: 'Ticaret Bakanlığı', konu: 'Gümrük kıymeti, A.TR, ithalat vergileri', kontrol: 'Kasım 2026' }, { kurum: 'ICC', konu: 'Incoterms® 2020', kontrol: 'Kasım 2026' }, { kurum: 'GİB', konu: 'İthalde KDV matrahı', kontrol: 'Kasım 2026' }],
    not: 'Kurlar, gümrük ve ilave gümrük vergisi oranları, masraflar kurgusaldır; KDV matrahı sadeleştirilmiştir (gümrük kıymeti + vergiler).',
    baslangic: baslangic, gorevler: gorevler, uygula: uygula, rapor: rapor,
    yardimci: { KALEM: KALEM, RISK: RISK, INCO: INCO, ODEME: ODEME, kiymet: kiymet, maliyet: maliyet, enIyi: enIyi, beklenenFis: beklenenFis, akreditifMasraf: akreditifMasraf, malBedeli: malBedeli, tlOf: tlOf }
  });
})(typeof window !== 'undefined' ? window : globalThis);
