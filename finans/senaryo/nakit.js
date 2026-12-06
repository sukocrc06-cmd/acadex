/* ==========================================================================
   ACADEX FİNANS 2.0 · SENARYO · Şirket nakit akışı (finans/senaryo/nakit.js), 06.12.2026
   Business World › Budget & Cash Flow. Uçtan uca: 30 günlük tahmin → finansman kararları →
   beklenmedik olay → muhasebe kaydı → CFO'ya alternatif karşılaştırmalı sunum.
   Günlük bakiye motorun kendi hesabıdır (kuruş). Şirket ve tutarlar sentetiktir.
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, P = AXF.para, M = AXF.muhasebe;
  var HAFTA = [['H1', 1, 7], ['H2', 8, 14], ['H3', 15, 21], ['H4', 22, 30]];
  var haftaOf = function (g) { for (var i = 0; i < HAFTA.length; i++) if (g >= HAFTA[i][1] && g <= HAFTA[i][2]) return HAFTA[i][0]; return 'H4'; };
  var ARAC = {
    iskonto: { ad: 'Erken ödeme iskontosu', ac: 'Seçili müşteri alacağını %2 iskontoyla 5 gün içinde tahsil et.' },
    faktoring: { ad: 'Faktoring', ac: 'Seçili alacağı bugün faktoring şirketine sat: %4 iskonto + 750 ₺ masraf.' },
    vade: { ad: 'Tedarikçi vadesi', ac: 'Seçili tedarikçi ödemesini 15 gün ötele; %1,5 vade farkı.' },
    rotatif: { ad: 'Rotatif kredi', ac: '1. gün kredi çek, ay kapanınca (31. gün) geri öde; aylık faiz %4.' }
  };
  var TAMPON = P.kr(50000);   /* şirket politikası: banka bakiyesi bu tutarın altına inmesin */

  var baslangic = function (r) {
    var k = r.arasi(0.85, 1.25), t = function (v) { return P.kr(Math.round(v * k / 100) * 100); };
    var alacak = [
      { id: 'a1', kim: 'Moda Butik Ltd.', tutar: t(185000), gun: 8, risk: 'dusuk' },
      { id: 'a2', kim: 'Kent AVM Mağazaları', tutar: t(260000), gun: 12, risk: 'orta' },
      { id: 'a3', kim: 'Online Pazar A.Ş.', tutar: t(140000), gun: 17, risk: 'dusuk' },
      { id: 'a4', kim: 'Ege Konfeksiyon', tutar: t(320000), gun: 24, risk: 'yuksek', not: 'Son iki ödemesini 10 gün geciktirdi.' },
      { id: 'a5', kim: 'İhracat müşterisi (TL fatura)', tutar: t(210000), gun: 29, risk: 'dusuk' }
    ];
    var borc = [
      { id: 'b1', kim: 'Kira (atölye)', tutar: t(65000), gun: 5, tur: 'sabit', oncelik: 'orta' },
      { id: 'b2', kim: 'Ege İplik A.Ş. (kumaş)', tutar: t(280000), gun: 9, tur: 'tedarikci', oncelik: 'orta' },
      { id: 'b3', kim: 'Boya Kimya Ltd.', tutar: t(120000), gun: 19, tur: 'tedarikci', oncelik: 'orta' },
      { id: 'b4', kim: 'KDV ödemesi (ekim)', tutar: t(150000), gun: 28, tur: 'vergi', oncelik: 'yuksek' },
      { id: 'b5', kim: 'Maaşlar (net)', tutar: t(310000), gun: 30, tur: 'maas', oncelik: 'yuksek' },
      { id: 'b6', kim: 'SGK primleri', tutar: t(135000), gun: 30, tur: 'sgk', oncelik: 'yuksek' }
    ];
    var olay = r.sec(['gecikme', 'ariza']);
    return { sirket: 'Örnek Tekstil A.Ş.', donem: 'Kasım 2026 (30 gün)', bakiye: t(120000), alacak: alacak, borc: borc, tampon: TAMPON, olayTur: olay, plan: null, olay: null, mudahale: null, kayit: null };
  };
  /* ---- günlük projeksiyon ----
     plan: { iskonto: alacakId?, faktoring: alacakId?, vade: borcId?, rotatif: kuruş, ek: { rotatif2: kuruş, ertele: borcId } } ; olay: { gecikme: alacakId+gün | ariza: {gun, tutar} } */
  var akislar = function (s, plan, olay) {
    plan = plan || {}; var G = [], maliyet = 0, kalem = [];
    var ekle = function (gun, tutar, ad, tur) { G.push({ gun: Math.max(1, gun), tutar: tutar, ad: ad, tur: tur }); };   /* 30. günden sonraki akışlar dönem dışıdır */
    s.alacak.forEach(function (a) {
      var gun = a.gun, tutar = a.tutar;
      if (olay && olay.gecikme === a.id) gun += olay.gun;
      if (plan.faktoring === a.id) { var fm = P.carp(a.tutar, 0.04) + P.kr(750); ekle(1, a.tutar - fm, a.kim + ' (faktoring)', 'giris'); maliyet += fm; kalem.push(['Faktoring masrafı', fm]); return; }
      if (plan.iskonto === a.id) { var im = P.carp(a.tutar, 0.02); ekle(Math.min(gun, 5), a.tutar - im, a.kim + ' (iskontolu)', 'giris'); maliyet += im; kalem.push(['Satış iskontosu', im]); return; }
      if (gun <= 30) ekle(gun, tutar, a.kim, 'giris');
    });
    s.borc.forEach(function (b) {
      var gun = b.gun;
      if (plan.vade === b.id) { var vm = P.carp(b.tutar, 0.015); gun += 15; maliyet += vm; kalem.push(['Vade farkı', vm]); if (gun <= 30) ekle(gun, -(b.tutar + vm), b.kim + ' (ötelendi)', 'cikis'); return; }
      if (plan.ek && plan.ek.ertele === b.id) { gun += 10; if (gun <= 30) ekle(gun, -b.tutar, b.kim + ' (ertelendi)', 'cikis'); return; }
      ekle(gun, -b.tutar, b.kim, 'cikis');
    });
    if (olay && olay.ariza) ekle(olay.ariza.gun, -olay.ariza.tutar, 'Makine arızası (acil onarım)', 'cikis');
    var rot = (plan.rotatif || 0) + (plan.ek && plan.ek.rotatif2 || 0);
    if (plan.rotatif) ekle(1, plan.rotatif, 'Rotatif kredi kullanımı', 'giris');
    if (plan.ek && plan.ek.rotatif2) ekle(18, plan.ek.rotatif2, 'Ek rotatif kullanımı', 'giris');
    if (rot) { var rf = P.carp(plan.rotatif || 0, 0.04) + P.carp(plan.ek && plan.ek.rotatif2 || 0, 0.04 * 12 / 30); maliyet += rf; kalem.push(['Rotatif faizi', rf]); ekle(31, -(rot + rf), 'Rotatif kapama (anapara + faiz, ay sonrası)', 'cikis'); }
    return { G: G, maliyet: maliyet, kalem: kalem };
  };
  var projeksiyon = function (s, plan, olay) {
    var A = akislar(s, plan, olay), gun = [], b = s.bakiye, min = { gun: 1, bakiye: Infinity };
    for (var d = 1; d <= 30; d++) {
      A.G.filter(function (x) { return x.gun === d; }).sort(function (x, y) { return y.tutar - x.tutar; }).forEach(function (x) { b += x.tutar; });
      gun.push(b); if (b < min.bakiye) min = { gun: d, bakiye: b };
    }
    var alti = gun.filter(function (v) { return v < s.tampon; }).length, eksi = gun.filter(function (v) { return v < 0; }).length;
    var hafta = HAFTA.map(function (h) { return { h: h[0], giris: A.G.filter(function (x) { return x.tutar > 0 && x.gun >= h[1] && x.gun <= h[2]; }).reduce(function (a, x) { return a + x.tutar; }, 0), cikis: A.G.filter(function (x) { return x.tutar < 0 && x.gun >= h[1] && x.gun <= h[2]; }).reduce(function (a, x) { return a - x.tutar; }, 0), son: gun[h[2] - 1] }; });
    return { gun: gun, min: min, tamponAlti: alti, eksiGun: eksi, maliyet: A.maliyet, kalem: A.kalem, hafta: hafta, akis: A.G };
  };
  /* en ucuz güvenli plan: tamponu korur ve riskli müşteri 10 gün gecikse bile kasa eksiye düşmez; araç kombinasyonları × gereken en küçük rotatif (1.000 ₺ adım) */
  var enIyiPlan = function (s) {
    var sec = [null].concat(s.alacak.map(function (a) { return a.id; })), bsec = [null].concat(s.borc.filter(function (b) { return b.tur === 'tedarikci'; }).map(function (b) { return b.id; })), best = null;
    sec.forEach(function (isk) { sec.forEach(function (fak) { if (isk && isk === fak) return; bsec.forEach(function (vd) {
      var p = { iskonto: isk, faktoring: fak, vade: vd, rotatif: 0 }, pr = projeksiyon(s, p);
      if (pr.min.bakiye < s.tampon) { p.rotatif = Math.ceil((s.tampon - pr.min.bakiye) / 100000) * 100000; pr = projeksiyon(s, p); }
      var st = projeksiyon(s, p, { gecikme: 'a4', gun: 10 });
      if (st.min.bakiye < 0) { p.rotatif += Math.ceil(-st.min.bakiye / 100000) * 100000; pr = projeksiyon(s, p); st = projeksiyon(s, p, { gecikme: 'a4', gun: 10 }); }
      if (pr.min.bakiye < s.tampon || st.min.bakiye < 0) return;
      if (!best || pr.maliyet < best.maliyet) best = { plan: p, maliyet: pr.maliyet };
    }); }); });
    return best;
  };
  var olayOf = function (s) { return s.olayTur === 'gecikme' ? { gecikme: 'a4', gun: 10 } : { ariza: { gun: 18, tutar: P.kr(90000) } }; };
  /* olay sonrası doğru müdahale: yasal öncelikli ödemeler (maaş, SGK, vergi) ertelenmez; açığı kredi ya da tedarikçi ertelemesi kapatır */
  var mudahaleSonuc = function (s, m) {
    var plan = JSON.parse(JSON.stringify(s.plan || {})); plan.ek = {};
    if (m.tur === 'rotatif') plan.ek.rotatif2 = m.tutar || 0;
    if (m.tur === 'ertele') plan.ek.ertele = m.borc;
    var pr = projeksiyon(s, plan, s.olay), b = m.tur === 'ertele' ? s.borc.filter(function (x) { return x.id === m.borc; })[0] : null;
    return { pr: pr, yasal: b ? b.oncelik === 'yuksek' : false };
  };
  var beklenenFis = function (s) {
    var p = s.plan || {}, a, b;
    if (p.faktoring) { a = s.alacak.filter(function (x) { return x.id === p.faktoring; })[0]; var fm = P.carp(a.tutar, 0.04) + P.kr(750); return { no: 'N-1', aciklama: 'Alacağın faktoringe devri', satirlar: [{ h: 102, b: a.tutar - fm }, { h: 780, b: fm }, { h: 120, a: a.tutar }] }; }
    if (p.iskonto) { a = s.alacak.filter(function (x) { return x.id === p.iskonto; })[0]; var im = P.carp(a.tutar, 0.02); return { no: 'N-1', aciklama: 'İskontolu erken tahsilat', satirlar: [{ h: 102, b: a.tutar - im }, { h: 611, b: im }, { h: 120, a: a.tutar }] }; }
    if (p.rotatif) return { no: 'N-1', aciklama: 'Rotatif kredi kullanımı', satirlar: [{ h: 102, b: p.rotatif }, { h: 300, a: p.rotatif }] };
    if (p.vade) { b = s.borc.filter(function (x) { return x.id === p.vade; })[0]; var vm = P.carp(b.tutar, 0.015); return { no: 'N-1', aciklama: 'Vade farkı faturası', satirlar: [{ h: 780, b: vm }, { h: 320, a: vm }] }; }
    var a1 = s.alacak[0]; return { no: 'N-1', aciklama: 'Müşteri tahsilatı (banka)', satirlar: [{ h: 102, b: a1.tutar }, { h: 120, a: a1.tutar }] };
  };
  var jaccard = function (a, b) { var A = {}, u = {}, k = 0; a.forEach(function (x) { A[x] = 1; u[x] = 1; }); b.forEach(function (x) { if (A[x]) k++; u[x] = 1; }); var n = Object.keys(u).length; return n ? k / n : 1; };
  var GEREKCE = { tampon: 'Kasa hiçbir gün 50.000 ₺ tamponun altına inmiyor', ucuz: 'Seçilen araçlar en düşük finansman maliyetini veriyor', riskli: 'Gecikme geçmişi olan müşterinin tahsilatına güvenilmedi', yasal: 'Maaş, SGK ve vergi ödemeleri zamanında yapılıyor', buyume: 'Plan satışları artırıyor', faiz: 'Kredi faizi hiç ödenmiyor' };

  var gorevler = [
    { id: 'tahmin', ad: '30 günlük tahmin', kisa: 'Her tahsilatı ve ödemeyi vadesine göre doğru haftaya yerleştir; en düşük bakiyenin hangi gün ve ne kadar olacağını bul.', beceri: ['nakit-tahmin'],
      dogrula: function (s, c) {
        var at = c.atama || {}, dogru = 0, top = 0, pr = projeksiyon(s, {});
        s.alacak.concat(s.borc).forEach(function (x) { top++; if (at[x.id] === haftaOf(x.gun)) dogru++; });
        var gOk = Number(c.minGun) === pr.min.gun, bOk = Math.abs((c.minBakiye || 0) - pr.min.bakiye) <= Math.max(100000, Math.abs(pr.min.bakiye) * 0.01);
        return { puan: { dogruluk: dogru / top, surec: dogru / top, gerekce: gOk ? 1 : 0, risk: bOk ? 1 : 0 },
          geri: ['Yerleştirme: ' + dogru + '/' + top + ' kalem doğru haftada.', (gOk ? '✓' : '✗') + ' En düşük bakiye ' + pr.min.gun + '. gün', (bOk ? '✓' : '✗') + ' Tutar: ' + P.bicim(pr.min.bakiye) + (pr.min.bakiye < 0 ? ' — şirket bu gün ödemelerini yapamaz.' : '')], sonuc: { pr: { min: pr.min, hafta: pr.hafta } } };
      } },
    { id: 'karar', ad: 'Finansman kararı', kisa: 'Araçları seç: iskonto, faktoring, tedarikçi vadesi, rotatif kredi. Hedef: 30 gün boyunca tamponun üstünde, en düşük maliyetle.', onkosul: ['tahmin'], beceri: ['finansman-secimi', 'isletme-sermayesi'],
      dogrula: function (s, c) {
        var plan = { iskonto: c.iskonto || null, faktoring: c.faktoring || null, vade: c.vade || null, rotatif: Math.max(0, c.rotatif || 0) };
        if (plan.iskonto && plan.iskonto === plan.faktoring) plan.iskonto = null;
        var pr = projeksiyon(s, plan), eb = enIyiPlan(s), guvenli = pr.min.bakiye >= s.tampon;
        var oran = eb ? pr.maliyet / Math.max(1, eb.maliyet) : 1, stres = projeksiyon(s, plan, { gecikme: 'a4', gun: 10 });
        return { puan: { dogruluk: guvenli ? 1 : pr.min.bakiye >= 0 ? 0.5 : 0.2, surec: !guvenli ? 0 : oran <= 1.05 ? 1 : oran <= 1.4 ? 0.75 : oran <= 2 ? 0.5 : 0.3, gerekce: guvenli ? 1 : 0, risk: stres.min.bakiye >= 0 ? 1 : 0.4 },
          olaylar: [{ tip: 'plan', veri: plan }],
          geri: [(guvenli ? '✓ Kasa en düşük ' + P.bicim(pr.min.bakiye) + ' (' + pr.min.gun + '. gün): tampon korunuyor.' : '✗ Kasa ' + pr.min.gun + '. gün ' + P.bicim(pr.min.bakiye) + ': tampon (50.000 ₺) delindi.'), 'Planının maliyeti ' + P.bicim(pr.maliyet) + (eb ? ' · en ucuz güvenli plan ' + P.bicim(eb.maliyet) : ''), (stres.min.bakiye >= 0 ? '✓' : '✗') + ' Stres testi: Ege Konfeksiyon 10 gün gecikirse en düşük bakiye ' + P.bicim(stres.min.bakiye)], sonuc: { pr: pr, enIyi: eb } };
      } },
    { id: 'olay', ad: 'Beklenmedik olay', kisa: 'Ay ortasında plan bozuldu. Doğru müdahaleyi seç: hangi ödeme ertelenebilir, hangisi asla?', onkosul: ['karar'], beceri: ['olay-yonetimi'],
      dogrula: function (s, c) {
        var ms = mudahaleSonuc(s, c), guvenli = ms.pr.min.bakiye >= 0, yasalOk = !ms.yasal;
        var geri = [(guvenli ? '✓ Müdahaleden sonra kasa en düşük ' + P.bicim(ms.pr.min.bakiye) : '✗ Kasa yine eksiye düşüyor: ' + P.bicim(ms.pr.min.bakiye))];
        if (!yasalOk) geri.push('✗ Maaş, SGK primi ve vergi ertelenmez: gecikme zammı, ceza ve çalışan hakları söz konusu.');
        else if (c.tur === 'ertele') geri.push('✓ Tedarikçiyle konuşup ödemeyi ötelemek meşru bir nakit aracıdır; ilişkiyi korumak için önceden haber verilir.');
        return { puan: { dogruluk: guvenli ? 1 : 0, surec: yasalOk ? 1 : 0, gerekce: guvenli && yasalOk ? 1 : 0.3, risk: yasalOk ? 1 : 0 }, olaylar: [{ tip: 'mudahale', veri: c }], geri: geri, sonuc: { pr: ms.pr } };
      } },
    { id: 'kayit', ad: 'Muhasebe kaydı', kisa: 'Seçtiğin ilk finansman aracının yevmiye kaydını kur.', onkosul: ['karar'], beceri: ['yevmiye'],
      dogrula: function (s, c) {
        var f = { no: 'N-1', satirlar: c.satirlar || [] }, v = M.fisDogrula(f), bek = beklenenFis(s), k = M.karsilastir(f, bek);
        return { puan: { dogruluk: k.dogru / k.toplam, surec: v.gecerli ? 1 : 0, gerekce: k.tam ? 1 : 0.5, risk: v.gecerli ? 1 : 0.3 }, olaylar: [{ tip: 'kayit', veri: bek }],
          geri: [v.gecerli ? '✓ Fiş dengeli.' : '✗ ' + v.hata.join(' '), bek.aciklama + ': ' + bek.satirlar.map(function (x) { return (x.b ? 'B ' : 'A ') + x.h + ' ' + M.ad(x.h) + ' ' + P.bicim(x.b || x.a); }).join(' · ')], sonuc: { fis: bek } };
      } },
    { id: 'sunum', ad: 'CFO sunumu', kisa: 'Planını iki alternatifle karşılaştır ve CFO\'ya üç doğru gerekçe sun.', onkosul: ['olay', 'kayit'], beceri: ['kpi'],
      dogrula: function (s, c) {
        var pr = projeksiyon(s, s.plan), guv = pr.min.bakiye >= s.tampon, eb = enIyiPlan(s), ucuz = eb && pr.maliyet <= eb.maliyet * 1.05;
        var bek = []; if (guv) bek.push('tampon'); if (ucuz) bek.push('ucuz'); if (projeksiyon(s, s.plan, { gecikme: 'a4', gun: 10 }).min.bakiye >= 0) bek.push('riskli'); if (!s.mudahale || s.mudahale.tur !== 'ertele' || ['b4', 'b5', 'b6'].indexOf(s.mudahale.borc) < 0) bek.push('yasal');
        var j = jaccard(c.gerekce || [], bek), yanlis = (c.gerekce || []).filter(function (g) { return bek.indexOf(g) < 0; });
        return { puan: { dogruluk: j, surec: j, gerekce: j, risk: yanlis.length ? 0.5 : 1 }, geri: ['Planın için doğru gerekçeler: ' + bek.map(function (g) { return GEREKCE[g]; }).join('; ') + '.'].concat(yanlis.map(function (g) { return '✗ "' + GEREKCE[g] + '" bu plan için doğru değil.'; })) };
      } }
  ];
  var uygula = function (s, ol) {
    if (ol.tip === 'plan') { s.plan = ol.veri; s.olay = olayOf(s); }
    if (ol.tip === 'mudahale') { s.mudahale = ol.veri; }
    if (ol.tip === 'kayit') s.kayit = ol.veri;
    return s;
  };
  var rapor = function (s, ot, e) {
    var pr0 = projeksiyon(s, {}), pr = projeksiyon(s, s.plan), eb = enIyiPlan(s), p = s.plan || {};
    var arac = []; if (p.iskonto) arac.push('İskonto'); if (p.faktoring) arac.push('Faktoring'); if (p.vade) arac.push('Tedarikçi vadesi'); if (p.rotatif) arac.push('Rotatif ' + P.bicim(p.rotatif, { ondalik: 0 }));
    return { baslik: 'Nakit akışı planı · ' + s.sirket, ozet: pr.min.bakiye >= s.tampon ? 'Güvenli plan' : 'Tampon delindi',
      bolumler: [
        { b: 'Başlangıç durumu', s: [['Dönem', s.donem], ['Açılış bakiyesi', P.bicim(s.bakiye)], ['Müdahalesiz en düşük bakiye', P.bicim(pr0.min.bakiye) + ' (' + pr0.min.gun + '. gün)']] },
        { b: 'Plan', s: [['Araçlar', arac.join(' + ') || 'Yok'], ['En düşük bakiye', P.bicim(pr.min.bakiye) + ' (' + pr.min.gun + '. gün)'], ['Finansman maliyeti', P.bicim(pr.maliyet)], ['En ucuz güvenli plan', eb ? P.bicim(eb.maliyet) : '—']] },
        { b: 'Olay ve müdahale', s: [['Olay', s.olayTur === 'gecikme' ? 'Ege Konfeksiyon 10 gün gecikti' : '18. gün makine arızası (90.000 ₺)'], ['Müdahale', s.mudahale ? (s.mudahale.tur === 'rotatif' ? 'Ek rotatif ' + P.bicim(s.mudahale.tutar || 0, { ondalik: 0 }) : 'Ödeme erteleme') : '—']] },
        { b: 'Değerlendirme', s: [['Genel', '%' + e.genel], ['Doğruluk / süreç / gerekçe / risk', ['dogruluk', 'surec', 'gerekce', 'risk'].map(function (x) { return '%' + Math.round(e.olcut[x] * 100); }).join(' · ')]] }
      ] };
  };
  AXF.senaryo.kaydet({
    id: 'nakit-akisi', surum: '1.0.0', dunya: 'sirket', lab: 'budget', ad: 'Aylık nakit akışı', kisa: 'Ay sonunda maaş, SGK ve KDV aynı haftaya denk geldi. 30 günlük tahmini kur, finansmanı seç, krizi yönet ve CFO\'ya sun.', sure: '15–20 dk', seviye: 'Orta',
    roller: ['finans-analisti', 'butce-analisti', 'muhasebe-uzman'], sinav: ['SMMM staj', 'İşletme', 'Banka MT'],
    kaynaklar: [{ kurum: 'GİB', konu: 'KDV beyan ve ödeme süreleri', kontrol: 'Kasım 2026' }, { kurum: 'KGK', konu: 'Tekdüzen Hesap Planı', kontrol: 'Kasım 2026' }],
    not: 'Ödeme günleri, faiz ve iskonto oranları eğitim amaçlı kurgusaldır.',
    baslangic: baslangic, gorevler: gorevler, uygula: uygula, rapor: rapor,
    yardimci: { HAFTA: HAFTA, haftaOf: haftaOf, ARAC: ARAC, projeksiyon: projeksiyon, enIyiPlan: enIyiPlan, olayOf: olayOf, mudahaleSonuc: mudahaleSonuc, beklenenFis: beklenenFis, GEREKCE: GEREKCE }
  });
})(typeof window !== 'undefined' ? window : globalThis);
