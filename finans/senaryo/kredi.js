/* ==========================================================================
   ACADEX FİNANS 2.0 · SENARYO · Banka kredi başvurusu (finans/senaryo/kredi.js), 06.12.2026
   Banking World › Credit Lab. Uçtan uca: karşılama ve KYC → ödeme gücü → risk sınıfı →
   ürün yapılandırma (ödeme planı) → kredi komitesi → kullandırım ve muhasebe kaydı.
   Kurallar saf ve deterministik; arayüz finans/ui/ekran-kredi.js. Müşteri ve banka sentetiktir.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, P = AXF.para, H = AXF.hesap, M = AXF.muhasebe;
  var ADLAR = [['Selin', 'K.'], ['Murat', 'D.'], ['Ece', 'T.'], ['Hakan', 'Y.'], ['Gül', 'A.'], ['Onur', 'B.'], ['Zehra', 'Ç.'], ['Emre', 'S.']];
  var MESLEK = [['Hemşire', 'Özel hastane', 'ucretli'], ['Yazılım geliştirici', 'Teknoloji şirketi', 'ucretli'], ['Elektrik teknisyeni', 'Enerji dağıtım şirketi', 'ucretli'], ['Muhasebe uzmanı', 'Lojistik şirketi', 'ucretli'], ['Eczacı', 'Kendi eczanesi', 'serbest'], ['Satış temsilcisi', 'İlaç firması', 'ucretli']];
  var POLITIKA = { faizAylik: 0.0349, vergi: 0.30, maxDti: 0.50, kartYukOran: 0.03, masrafOran: 0.005, kefilKat: 4, minVade: 6, maxVade: 36 };
  /* puan kartı (şube politikası, kurgusal): her faktör 0–20 puan */
  var KART = {
    gecikme: [[0, 20, 'Son 24 ayda gecikme yok'], [1, 10, '1 kez 30 gün altı gecikme'], [2, 0, '60 gün ve üstü ya da 2+ gecikme']],
    kullanim: [[0, 20, 'Kart limit kullanımı < %30'], [1, 12, '%30–%70'], [2, 4, '> %70']],
    sorgu: [[0, 20, 'Son 6 ayda 0–2 kredi sorgusu'], [1, 10, '3–5 sorgu'], [2, 2, '6+ sorgu']],
    tecrube: [[0, 20, 'En eski kredi hesabı ≥ 5 yıl'], [1, 12, '2–5 yıl'], [2, 5, '< 2 yıl']],
    dti: [[0, 20, 'Mevcut borç/gelir < %20'], [1, 12, '%20–%35'], [2, 4, '> %35']]
  };
  var sinifOf = function (p) { return p >= 80 ? 'A' : p >= 65 ? 'B' : p >= 50 ? 'C' : 'D'; };
  var GEREKCE = {
    'dti-uygun': 'Yeni taksitle borç/gelir politika sınırının altında',
    'dti-asim': 'Borç/gelir oranı politika sınırını aşıyor',
    'kkb-temiz': 'Kredi geçmişi temiz; gecikme yok',
    'gecikme': 'Yakın geçmişte ciddi gecikme kaydı var',
    'kullanim-yuksek': 'Kart limit kullanımı yüksek; nakit sıkışıklığı işareti',
    'gelir-istikrar': 'Gelir düzenli ve belgeli (bordro + SGK dökümü)',
    'teminat-gerek': 'Risk sınıfı ya da tutar nedeniyle kefil gerekli',
    'sorgu-cok': 'Kısa sürede çok sayıda kredi başvurusu yapılmış'
  };

  var baslangic = function (r) {
    var ad = r.sec(ADLAR), ms = r.sec(MESLEK), profil = r.sec(['saglam', 'saglam', 'orta', 'zayif']);
    var gelir = P.kr(r.adim(32000, 98000, 500)), hane = P.carp(gelir, r.arasi(0.32, 0.45));
    var kartLimit = P.kr(r.adim(30000, 160000, 5000)), kartKul = profil === 'saglam' ? r.arasi(0.08, 0.28) : profil === 'orta' ? r.arasi(0.35, 0.65) : r.arasi(0.72, 0.95);
    var kartBorc = P.carp(kartLimit, kartKul), tasit = profil === 'zayif' || r() < 0.5 ? P.kr(r.adim(4000, 14000, 250)) : 0;
    var gec = profil === 'saglam' ? 0 : profil === 'orta' ? (r() < 0.5 ? 1 : 0) : 2, sorgu = profil === 'saglam' ? r.tam(0, 2) : profil === 'orta' ? r.tam(2, 4) : r.tam(5, 8), yil = profil === 'zayif' ? r.tam(1, 3) : r.tam(3, 12);
    var talep = P.kr(r.adim(120000, 520000, 10000)), vade = r.sec([24, 36]);
    /* belgeler: bazen bir sorun (süresi dolmuş kimlik, 3 aydan eski bordro, uyumsuz adres) */
    var sorun = r() < 0.65 ? r.sec(['kimlik', 'gelir', 'adres']) : null;
    var belge = [
      { id: 'kimlik', ad: 'T.C. kimlik kartı', ayrinti: sorun === 'kimlik' ? 'Son geçerlilik: 02.03.2026' : 'Son geçerlilik: 14.08.2031', sorun: sorun === 'kimlik', neden: 'Kimlik belgesinin süresi dolmuş: geçerli kimlikle kimlik tespiti yapılmadan işlem kurulamaz.' },
      { id: 'gelir', ad: 'Maaş bordrosu / gelir belgesi', ayrinti: sorun === 'gelir' ? 'Dönem: Haziran 2026' : 'Dönem: Ekim 2026', sorun: sorun === 'gelir', neden: 'Gelir belgesi güncel değil (3 aydan eski); son ayın belgesi istenir.' },
      { id: 'adres', ad: 'Yerleşim yeri belgesi (e-Devlet)', ayrinti: sorun === 'adres' ? 'Adres: Bornova / İzmir · Başvuru formunda: Kadıköy / İstanbul' : 'Adres başvuru formuyla aynı', sorun: sorun === 'adres', neden: 'Beyan edilen adres ile resmî adres uyuşmuyor; güncel adres teyidi gerekir.' },
      { id: 'sgk', ad: 'SGK hizmet dökümü', ayrinti: ms[2] === 'serbest' ? 'Bağ-Kur: kesintisiz 6 yıl' : 'SGK: aynı işyerinde ' + r.tam(2, 9) + ' yıl', sorun: false }
    ];
    return {
      surumNot: 'Faiz, vergi ve politika oranları kurgusal ders değerleridir.',
      musteri: { ad: ad[0] + ' ' + ad[1], yas: r.tam(24, 55), meslek: ms[0], isyeri: ms[1], gelirTuru: ms[2], gelir: gelir, hane: hane },
      yukum: { kartLimit: kartLimit, kartBorc: kartBorc, tasit: tasit },
      kkb: { gecikme: gec, kullanim: kartKul, sorgu: sorgu, yil: yil },
      talep: { tutar: talep, vade: vade, amac: r.sec(['Ev tadilatı', 'Eğitim masrafı', 'Borç kapama', 'Mobilya ve beyaz eşya']) },
      belge: belge, politika: POLITIKA, belgeTamam: !sorun, yapi: null, karar: null, kullandirim: null
    };
  };
  /* ---- türetilmiş değerler (motorun kendi hesapları) ---- */
  var mevcutYuk = function (s) { return P.carp(s.yukum.kartBorc, s.politika.kartYukOran) + s.yukum.tasit; };
  var serbest = function (s) { return s.musteri.gelir - s.musteri.hane - mevcutYuk(s); };
  var puanKarti = function (s) {
    var k = s.kkb, dti0 = mevcutYuk(s) / s.musteri.gelir;
    var x = { gecikme: k.gecikme >= 2 ? 2 : k.gecikme, kullanim: k.kullanim < 0.3 ? 0 : k.kullanim <= 0.7 ? 1 : 2, sorgu: k.sorgu <= 2 ? 0 : k.sorgu <= 5 ? 1 : 2, tecrube: k.yil >= 5 ? 0 : k.yil >= 2 ? 1 : 2, dti: dti0 < 0.2 ? 0 : dti0 <= 0.35 ? 1 : 2 };
    var p = {}, top = 0; Object.keys(KART).forEach(function (f) { p[f] = KART[f][x[f]][1]; top += p[f]; });
    return { puan: p, toplam: top, sinif: sinifOf(top), satir: x };
  };
  var plan = function (s, tutar, vade) { return H.odemePlani(tutar, s.politika.faizAylik, vade, s.politika.vergi); };
  /* sınıfa göre izin verilen en yüksek tutar ve yapı kısıtı */
  var sinir = function (s) {
    var k = puanKarti(s).sinif, maxT = k === 'D' ? 0 : k === 'C' ? P.carp(s.talep.tutar, 0.7) : s.talep.tutar;
    return { sinif: k, maxTutar: maxT, maxVade: k === 'C' ? 24 : s.politika.maxVade, minVade: s.politika.minVade };
  };
  var yapiUygun = function (s, tutar, vade) {
    var sn = sinir(s); if (sn.sinif === 'D') return { ok: false, neden: 'D sınıfı: politika kredi kullandırmaz.' };
    if (tutar <= 0 || tutar > sn.maxTutar) return { ok: false, neden: 'Tutar sınıf sınırını aşıyor (' + P.bicim(sn.maxTutar, { ondalik: 0 }) + ').' };
    if (vade < sn.minVade || vade > sn.maxVade) return { ok: false, neden: 'Vade ' + sn.minVade + '–' + sn.maxVade + ' ay olmalı.' };
    var t = plan(s, tutar, vade).taksit, dti = (mevcutYuk(s) + t) / s.musteri.gelir;
    if (dti > s.politika.maxDti) return { ok: false, neden: 'Yeni taksitle borç/gelir %' + (dti * 100).toFixed(1) + ' (> %50).', dti: dti, taksit: t };
    return { ok: true, dti: dti, taksit: t };
  };
  /* müşterinin ihtiyacına en yakın uygun yapı: talep vadesi ya da daha uzun vade, sonra tutarı kıs */
  var enIyiYapi = function (s) {
    var sn = sinir(s); if (sn.sinif === 'D') return null;
    var vadeler = [s.talep.vade, 24, 36].filter(function (v, i, a) { return a.indexOf(v) === i && v <= sn.maxVade && v >= sn.minVade; }).sort(function (a, b) { return a - b; });
    var best = null;
    vadeler.forEach(function (v) {
      var lo = 0, hi = sn.maxTutar; if (yapiUygun(s, hi, v).ok) lo = hi; else { for (var i = 0; i < 40; i++) { var m = Math.floor((lo + hi) / 2 / 100000) * 100000; if (m <= lo) break; if (yapiUygun(s, m, v).ok) lo = m; else hi = m; } }
      if (lo > 0 && (!best || lo > best.tutar || (lo === best.tutar && v < best.vade))) best = { tutar: lo, vade: v };
    });
    return best;
  };
  var beklenenKarar = function (s) {
    var sn = sinir(s), y = s.yapi;
    if (sn.sinif === 'D' || !y || !yapiUygun(s, y.tutar, y.vade).ok) return 'red';
    return sn.sinif === 'C' ? 'sartli' : 'onay';
  };
  var kefilGerek = function (s) { var y = s.yapi; return !!y && (sinir(s).sinif === 'C' || y.tutar > s.musteri.gelir * s.politika.kefilKat); };
  var beklenenGerekce = function (s) {
    var L = [], pk = puanKarti(s), y = s.yapi, u = y ? yapiUygun(s, y.tutar, y.vade) : { ok: false };
    L.push(u.ok ? 'dti-uygun' : 'dti-asim');
    L.push(s.kkb.gecikme ? 'gecikme' : 'kkb-temiz');
    if (pk.satir.kullanim === 2) L.push('kullanim-yuksek');
    if (pk.satir.sorgu === 2) L.push('sorgu-cok');
    if (kefilGerek(s) && beklenenKarar(s) !== 'red') L.push('teminat-gerek');
    if (s.kkb.gecikme === 0 && pk.satir.kullanim === 0) L.push('gelir-istikrar');
    return L;
  };
  var beklenenFis = function (s) {
    var t = s.yapi.tutar, m = P.carp(t, s.politika.masrafOran);
    return { no: 'K-1', aciklama: 'Tüketici kredisi kullandırımı', satirlar: [{ h: 'B10', b: t }, { h: 'B20', a: t - m }, { h: 'B30', a: m }] };
  };
  var jaccard = function (a, b) { var A = {}, u = {}, k = 0; a.forEach(function (x) { A[x] = 1; u[x] = 1; }); b.forEach(function (x) { if (A[x]) k++; u[x] = 1; }); var n = Object.keys(u).length; return n ? k / n : 1; };
  var yakin = function (v, h, tol) { return isFinite(v) && Math.abs(v - h) <= Math.max(tol, Math.abs(h) * 0.005); };

  var gorevler = [
    { id: 'kyc', ad: 'Karşılama ve KYC', kisa: 'Belgeleri kontrol et: eksik ya da tutarsız olanı işaretle, işleme devam mı belge mi istenir karar ver.', beceri: ['kyc'],
      dogrula: function (s, c) {
        var sorunlu = s.belge.filter(function (b) { return b.sorun; }).map(function (b) { return b.id; }), isaret = c.isaret || [];
        var dogruIsaret = jaccard(isaret, sorunlu), dogruKarar = c.karar === (sorunlu.length ? 'belge-iste' : 'devam');
        var geri = s.belge.map(function (b) { return (b.sorun ? '✗ ' + b.ad + ': ' + b.neden : '✓ ' + b.ad + ' uygun.'); });
        geri.push(sorunlu.length ? 'Doğru akış: eksik belge tamamlatılır, sonra değerlendirmeye geçilir. Müşteri ertesi gün güncel belgeyle geldi.' : 'Belgeler tam; değerlendirmeye geçilebilir.');
        return { puan: { dogruluk: dogruIsaret, surec: dogruKarar ? 1 : 0, gerekce: dogruIsaret, risk: sorunlu.every(function (x) { return isaret.indexOf(x) >= 0; }) ? 1 : 0 }, olaylar: sorunlu.length ? [{ tip: 'belge-tamam' }] : [], geri: geri, sonuc: { sorunlu: sorunlu } };
      } },
    { id: 'odeme', ad: 'Ödeme gücü', kisa: 'Mevcut aylık yükümlülükleri, serbest geliri ve mevcut borç/gelir oranını hesapla.', onkosul: ['kyc'], beceri: ['odeme-gucu'],
      dogrula: function (s, c) {
        var y = mevcutYuk(s), sg = serbest(s), d = y / s.musteri.gelir * 100;
        var o = [yakin(c.yuk, y, 100), yakin(c.serbest, sg, 100), yakin(c.dti, d, 0.15)], n = o.filter(Boolean).length;
        return { puan: { dogruluk: n / 3, surec: o[0] ? 1 : 0.4, gerekce: n / 3, risk: o[2] ? 1 : 0.3 },
          geri: [(o[0] ? '✓' : '✗') + ' Mevcut aylık yükümlülük: kart borcunun %3\'ü (' + P.bicim(P.carp(s.yukum.kartBorc, 0.03)) + ') + taşıt taksiti (' + P.bicim(s.yukum.tasit) + ') = ' + P.bicim(y),
            (o[1] ? '✓' : '✗') + ' Serbest gelir: gelir − hane gideri − yükümlülük = ' + P.bicim(sg),
            (o[2] ? '✓' : '✗') + ' Mevcut borç/gelir: %' + d.toFixed(1)], sonuc: { yuk: y, serbest: sg, dti: d } };
      } },
    { id: 'risk', ad: 'Risk sınıfı', kisa: 'Kredi bürosu raporunu puan kartıyla değerlendir; her faktörün puanını ve risk sınıfını belirle.', onkosul: ['odeme'], beceri: ['kredi-risk'],
      dogrula: function (s, c) {
        var pk = puanKarti(s), dogru = 0, geri = [];
        Object.keys(KART).forEach(function (f) { var ok = Number(c.puan && c.puan[f]) === pk.puan[f]; if (ok) dogru++; geri.push((ok ? '✓ ' : '✗ ') + KART[f][pk.satir[f]][2] + ' → ' + pk.puan[f] + ' puan'); });
        var sOk = c.sinif === pk.sinif; geri.push((sOk ? '✓' : '✗') + ' Toplam ' + pk.toplam + ' puan → ' + pk.sinif + ' sınıfı (A ≥ 80, B 65–79, C 50–64, D < 50)');
        return { puan: { dogruluk: dogru / 5, surec: dogru / 5, gerekce: sOk ? 1 : 0, risk: sOk ? 1 : (pk.sinif === 'D' || pk.sinif === 'C') ? 0 : 0.5 }, olaylar: [{ tip: 'sinif', veri: { sinif: pk.sinif, toplam: pk.toplam } }], geri: geri, sonuc: pk };
      } },
    { id: 'yapi', ad: 'Ürün yapılandırma', kisa: 'Tutar ve vadeyi ayarla; ödeme planı canlı oluşur. Politika sınırları içinde müşterinin ihtiyacına en yakın yapıyı kur.', onkosul: ['risk'], beceri: ['odeme-plani'],
      dogrula: function (s, c) {
        var sn = sinir(s), eb = enIyiYapi(s);
        if (sn.sinif === 'D') { var redOk = c.tutar === 0 || c.red === true; return { puan: { dogruluk: redOk ? 1 : 0, surec: redOk ? 1 : 0, gerekce: redOk ? 1 : 0, risk: redOk ? 1 : 0 }, olaylar: [{ tip: 'yapi', veri: { tutar: 0, vade: 0 } }], geri: [redOk ? '✓ D sınıfında yapı kurulmaz; doğrudan komiteye ret önerisi gider.' : '✗ D sınıfı müşteriye politika gereği kredi yapılandırılmaz.'] }; }
        var u = yapiUygun(s, c.tutar, c.vade), yakinlik = eb ? Math.min(1, c.tutar / eb.tutar) : 0;
        return { puan: { dogruluk: u.ok ? 1 : 0, surec: u.ok ? yakinlik : 0, gerekce: u.ok ? 1 : 0.3, risk: u.ok ? 1 : 0 }, olaylar: [{ tip: 'yapi', veri: { tutar: c.tutar, vade: c.vade } }],
          geri: [u.ok ? '✓ Yapı politika içinde: taksit ' + P.bicim(u.taksit) + ', borç/gelir %' + (u.dti * 100).toFixed(1) : '✗ ' + u.neden, eb ? 'Müşteriye en yakın uygun yapı: ' + P.bicim(eb.tutar, { ondalik: 0 }) + ' · ' + eb.vade + ' ay' : ''], sonuc: { uygun: u, enIyi: eb } };
      } },
    { id: 'komite', ad: 'Kredi komitesi', kisa: 'Kararı ver, kefil gerekip gerekmediğini belirle ve kararını gerekçelendir.', onkosul: ['yapi'], beceri: ['kredi-komite', 'teminat'],
      dogrula: function (s, c) {
        var k = beklenenKarar(s), kg = kefilGerek(s) && k !== 'red', gb = beklenenGerekce(s), j = jaccard(c.gerekce || [], gb);
        var kOk = c.karar === k, kfOk = !!c.kefil === kg;
        return { puan: { dogruluk: kOk ? 1 : 0, surec: kfOk ? 1 : 0, gerekce: j, risk: kOk && kfOk ? 1 : k === 'red' && c.karar !== 'red' ? 0 : 0.5 }, olaylar: [{ tip: 'karar', veri: { karar: c.karar, kefil: !!c.kefil } }],
          geri: [(kOk ? '✓' : '✗') + ' Karar: ' + ({ onay: 'onay', sartli: 'şartlı onay', red: 'ret' })[k], (kfOk ? '✓' : '✗') + ' Kefil ' + (kg ? 'gerekli' : 'gerekmiyor'), 'Beklenen gerekçeler: ' + gb.map(function (g) { return GEREKCE[g]; }).join('; ')], sonuc: { karar: k, kefil: kg, gerekce: gb } };
      } },
    { id: 'kullandirim', ad: 'Kullandırım ve muhasebe', kisa: 'Kredi hesaba geçiyor: bankanın yevmiye kaydını kur (dosya masrafı kesilir). Ret kararında müşteriye bildirimi hazırla.', onkosul: ['komite'], beceri: ['banka-muhasebe'],
      dogrula: function (s, c) {
        if (beklenenKarar(s) === 'red' || (s.karar && s.karar.karar === 'red')) {
          var dogruMad = ['neden', 'itiraz', 'tekrar'], j = jaccard(c.bildirim || [], dogruMad);
          return { puan: { dogruluk: j, surec: j, gerekce: j, risk: (c.bildirim || []).indexOf('skor-paylas') < 0 ? 1 : 0.4 }, olaylar: [{ tip: 'kapanis', veri: { red: true } }], geri: ['Ret bildiriminde: kararın genel nedeni, itiraz/bilgi alma yolu ve yeniden başvuru zamanı yer alır; iç puan kartı ayrıntısı paylaşılmaz.'] };
        }
        var f = { no: 'K-1', satirlar: c.satirlar || [] }, v = M.fisDogrula(f), bek = beklenenFis(s), kr = M.karsilastir(f, bek);
        return { puan: { dogruluk: kr.dogru / kr.toplam, surec: v.gecerli ? 1 : 0, gerekce: kr.tam ? 1 : 0.5, risk: v.gecerli ? 1 : 0 }, olaylar: [{ tip: 'kullandirim', veri: { fis: bek } }],
          geri: [(v.gecerli ? '✓ Fiş dengeli.' : '✗ ' + v.hata.join(' ')), 'Beklenen kayıt: ' + bek.satirlar.map(function (x) { return (x.b ? 'B ' : 'A ') + M.ad(x.h) + ' ' + P.bicim(x.b || x.a); }).join(' · ')], sonuc: { fis: bek } };
      } }
  ];
  var uygula = function (s, ol) {
    if (ol.tip === 'belge-tamam') { s.belge.forEach(function (b) { if (b.sorun) { b.sorun = false; b.ayrinti += ' → güncel belge getirildi'; b.duzeldi = true; } }); s.belgeTamam = true; }
    if (ol.tip === 'sinif') s.sinif = ol.veri;
    if (ol.tip === 'yapi') s.yapi = ol.veri;
    if (ol.tip === 'karar') s.karar = ol.veri;
    if (ol.tip === 'kullandirim') s.kullandirim = ol.veri;
    return s;
  };
  var rapor = function (s, ot, e) {
    var pk = puanKarti(s), y = s.yapi, pl = y && y.tutar ? plan(s, y.tutar, y.vade) : null, k = s.karar || {};
    return { baslik: 'Kredi tahsis raporu · ' + s.musteri.ad.split(' ')[0].charAt(0) + '. ' + s.musteri.ad.split(' ')[1], ozet: ({ onay: 'Onay', sartli: 'Şartlı onay (kefilli)', red: 'Ret' })[k.karar] || '—',
      bolumler: [
        { b: 'Müşteri', s: [['Meslek', s.musteri.meslek], ['Aylık net gelir', P.bicim(s.musteri.gelir)], ['Talep', P.bicim(s.talep.tutar, { ondalik: 0 }) + ' · ' + s.talep.vade + ' ay · ' + s.talep.amac]] },
        { b: 'Ödeme gücü ve risk', s: [['Mevcut aylık yükümlülük', P.bicim(mevcutYuk(s))], ['Serbest gelir', P.bicim(serbest(s))], ['Puan kartı', pk.toplam + ' puan · ' + pk.sinif + ' sınıfı']] },
        { b: 'Yapı', s: pl ? [['Tutar / vade', P.bicim(y.tutar, { ondalik: 0 }) + ' · ' + y.vade + ' ay'], ['Aylık taksit', P.bicim(pl.taksit)], ['Toplam faiz + vergi', P.bicim(pl.maliyet)]] : [['Yapı', 'Kurulmadı']] },
        { b: 'Karar', s: [['Komite', ({ onay: 'Onay', sartli: 'Şartlı onay', red: 'Ret' })[k.karar] || '—'], ['Kefil', k.kefil ? 'İstendi' : 'İstenmedi']] },
        { b: 'Değerlendirme', s: [['Genel', '%' + e.genel], ['Doğruluk / süreç / gerekçe / risk', ['dogruluk', 'surec', 'gerekce', 'risk'].map(function (x) { return '%' + Math.round(e.olcut[x] * 100); }).join(' · ')]] }
      ] };
  };

  AXF.senaryo.kaydet({
    id: 'kredi-basvurusu', surum: '1.0.0', dunya: 'banka', lab: 'credit', ad: 'Bireysel kredi başvurusu', kisa: 'Şubeye gelen müşterinin ihtiyaç kredisini baştan sona sen yönet: KYC, ödeme gücü, risk sınıfı, ödeme planı, komite ve kullandırım.', sure: '15–20 dk', seviye: 'Başlangıç → orta',
    roller: ['kredi-analisti', 'banka-operasyon'], sinav: ['Banka MT', 'Uzman yardımcılığı', 'Müfettiş yardımcılığı'],
    kaynaklar: [{ kurum: 'BDDK', konu: 'Bankacılık düzenlemeleri, tüketici kredisi uygulamaları', kontrol: 'Kasım 2026' }, { kurum: 'TCMB', konu: 'Faiz istatistikleri', kontrol: 'Kasım 2026' }],
    not: 'Faiz, vergi (KKDF + BSMV toplamı %30 alınmıştır), masraf ve puan kartı eğitim amaçlı kurgusal değerlerdir.',
    baslangic: baslangic, gorevler: gorevler, uygula: uygula, rapor: rapor,
    yardimci: { mevcutYuk: mevcutYuk, serbest: serbest, puanKarti: puanKarti, plan: plan, sinir: sinir, yapiUygun: yapiUygun, enIyiYapi: enIyiYapi, beklenenKarar: beklenenKarar, kefilGerek: kefilGerek, beklenenGerekce: beklenenGerekce, beklenenFis: beklenenFis, KART: KART, GEREKCE: GEREKCE }
  });
})(typeof window !== 'undefined' ? window : globalThis);
