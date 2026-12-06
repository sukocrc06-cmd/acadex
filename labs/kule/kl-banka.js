/* ==========================================================================
   ACADEX FİNANS · KARİYER KULESİ · Kat 1: Banka şubesi (labs/kule/kl-banka.js), 06.12.2026
   Mesailer: gise (gişe ve kasa) · bireysel (bireysel kredi) · kobi (KOBİ kredi tahsisi)
             hazine (hazine masası, günlük likidite) · teftis (teftiş: belge avı)
   Kurlar, faizler, limitler ve vergi oranları kurgusal/sadeleştirilmiş ders değerleridir.
   ========================================================================== */
(function () {
  'use strict';
  var KL = window.KL, C = KL.core, X = C.X, nf = C.nf, tl = C.tl;
  var iso = C.iso, kutu = C.kutu, duz = C.duz, insan = C.insan, silindir = C.silindir;
  var sahneAc = function (api, en, boy, ox, oy) { C.ISO.ox = ox; C.ISO.oy = oy; return function (ic) { api.sahne.innerHTML = '<svg viewBox="0 0 ' + en + ' ' + boy + '" class="sahne-svg">' + ic + '</svg>'; return api.sahne.querySelector('svg'); }; };
  var adimlar = function (L, i) { return '<ol class="adimlar">' + L.map(function (t, j) { return '<li class="' + (j < i ? 'ok' : j === i ? 'on' : '') + '">' + X(t) + '</li>'; }).join('') + '</ol>'; };

  /* ======================= GİŞE VE KASA ======================= */
  var KUR = { USD: { al: 41.20, sat: 42.10, s: '$' }, EUR: { al: 47.80, sat: 48.90, s: '€' } };
  var FAST_LIMIT = 100000;
  var MUSTERI = ['Ayşe Hanım', 'Mehmet Bey', 'Zeynep', 'Kemal Usta', 'Elif', 'Hasan Bey', 'Deniz', 'Fatma Teyze', 'Burak', 'Selin'];
  var ISLEM = [['yatir', 'Para yatırma'], ['cek', 'Para çekme'], ['havale', 'Havale'], ['eft', 'EFT'], ['fast', 'FAST'], ['dsat', 'Müşteriye döviz sat'], ['dal', 'Müşteriden döviz al']];
  var talepUret = function () {
    var t = C.sec(['yatir', 'cek', 'havale', 'eft', 'fast', 'fastbuyuk', 'dsat', 'dal']), ad = C.sec(MUSTERI), m;
    var saat = C.sec(['10:15', '11:40', '13:05', '14:30', '15:50']);
    if (t === 'yatir') { m = C.yuvarla(C.rnd(2000, 40000), 50); return { ad: ad, t: 'yatir', soz: 'Kendi hesabıma ' + tl(m) + ' nakit yatıracağım.', tut: m, kasa: +m, saat: saat }; }
    if (t === 'cek') { m = C.yuvarla(C.rnd(1000, 20000), 50); return { ad: ad, t: 'cek', soz: 'Hesabımdan ' + tl(m) + ' çekmek istiyorum.', tut: m, kasa: -m, saat: saat }; }
    if (t === 'havale') { m = C.yuvarla(C.rnd(1000, 60000), 100); return { ad: ad, t: 'havale', soz: 'Oğlumun bu bankadaki hesabına ' + tl(m) + ' gönderin.', tut: m, kasa: 0, saat: saat }; }
    if (t === 'eft') { m = C.yuvarla(C.rnd(150000, 900000), 1000); return { ad: ad, t: 'eft', soz: 'Tedarikçimin başka bankadaki hesabına ' + tl(m) + ' göndereceğim.', tut: m, kasa: 0, saat: saat, not: 'Tutar şube FAST limitinin üstünde; mesai saati içinde.' }; }
    if (t === 'fast' || t === 'fastbuyuk') { m = C.yuvarla(C.rnd(500, 40000), 50); return { ad: ad, t: 'fast', soz: 'Başka bankadaki kardeşime ' + tl(m) + ', hemen geçsin lütfen.', tut: m, kasa: 0, saat: saat }; }
    var cur = C.sec(['USD', 'EUR']), K = KUR[cur];
    if (t === 'dsat') { m = C.yuvarla(C.rnd(100, 1500), 50); return { ad: ad, t: 'dsat', soz: 'Tatile gidiyorum, ' + m + ' ' + K.s + ' alacağım. Kaç lira tutar?', tut: m, cur: cur, tlTut: +(m * K.sat).toFixed(2), kasa: +(m * K.sat).toFixed(2), saat: saat }; }
    m = C.yuvarla(C.rnd(100, 1500), 50); return { ad: ad, t: 'dal', soz: 'Elimde ' + m + ' ' + K.s + ' var, bozdurmak istiyorum. Bana kaç lira verirsiniz?', tut: m, cur: cur, tlTut: +(m * K.al).toFixed(2), kasa: -(m * K.al).toFixed(2), saat: saat };
  };
  var gise = {
    k: 'gise', ad: 'Gişe ve kasa', kisa: 'Kuyruktaki müşterilerin işlemini doğru seç, döviz tutarını hesapla, gün sonunda kasayı say.', sure: '~7 dk', xp: 1, ekran: 'GİŞE',
    sinav: ['Banka MT', 'Gişe yetkilisi'],
    giris: 'Kuyrukta altı müşteri var. Havale aynı bankanın hesaplarına; FAST 7/24 ve hızlı ama tutar limiti var; büyük tutarlar mesai saatinde EFT ile gider. Döviz kurunda <b>alış</b> bankanın aldığı, <b>satış</b> bankanın sattığı fiyattır.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1, 1.1, '#2F6FB0', { s: s }) + '<polygon points="' + C.pts([[x, y + 0.1, 1.1], [x + 2.4, y + 0.1, 1.1], [x + 2.4, y + 0.1, 2.1], [x, y + 0.1, 2.1]], s) + '" fill="rgba(200,230,255,.55)" stroke="#0D1838" stroke-width="1.2"/>' + kutu(x + 0.3, y + 0.2, 1.1, 0.6, 0.5, 0.35, '#E0A526', { s: s }); },
    sorular: ['Havale, EFT ve FAST farkı ne?', 'Döviz alış ve satış kuru neden farklı?'],
    kur: function (api) {
      var Q = []; for (var i = 0; i < 6; i++) Q.push(talepUret());
      if (!Q.some(function (q) { return q.t === 'dsat' || q.t === 'dal'; })) Q[2] = (function () { var q; do { q = talepUret(); } while (q.t !== 'dal' && q.t !== 'dsat'); return q; })();
      var S = { i: 0, kasa: C.yuvarla(C.rnd(60000, 90000), 50), dogru: 0, doviz: 0, dovizD: 0, gecmis: [], bitti: false };
      S.kasa0 = S.kasa;
      var ciz = sahneAc(api, 640, 300, 300, 40);
      var sahne = function (gel) {
        var s = 28, g = '<rect width="640" height="300" fill="#E6EFF8"/>' + duz(-1, -1, 0, 12, 9, '#EEF3F8', { s: s, st: '#0D1838' });
        g += '<polygon points="' + C.pts([[-1, -1, 0], [11, -1, 0], [11, -1, 4], [-1, -1, 4]], s) + '" fill="#D8E5F2" stroke="#0D1838" stroke-width="1.4"/>';
        g += '<g class="tabela-sube"><rect x="230" y="18" width="180" height="26" rx="6" fill="#2F6FB0"/><text x="320" y="36" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="13" fill="#fff">MAVİ LİMAN BANK · ŞUBE</text></g>';
        g += kutu(1, 1.5, 0, 6, 1.2, 1.2, '#2F6FB0', { s: s }) + '<polygon points="' + C.pts([[1, 1.6, 1.2], [7, 1.6, 1.2], [7, 1.6, 2.4], [1, 1.6, 2.4]], s) + '" fill="rgba(200,230,255,.5)" stroke="#0D1838" stroke-width="1.2"/>';
        g += insan(3.2, 0.8, '#0D1838', { s: s, cls: 'vezne' }) + kutu(4.4, 1.6, 1.2, 1, 0.7, 0.3, '#E0A526', { s: s, cls: 'kasa-k' });
        /* sayaç ekranı */
        g += '<g transform="translate(470 70)"><rect width="120" height="44" rx="8" fill="#0D2440" stroke="#0D1838" stroke-width="1.5"/><text x="60" y="18" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="#9FB8D3">SIRA</text><text x="60" y="36" text-anchor="middle" font-family="JetBrains Mono" font-size="16" fill="#7FE0C2">A' + (101 + S.i) + '</text></g>';
        /* kuyruk */
        var kq = '';
        for (var j = S.i; j < Math.min(Q.length, S.i + 4); j++) { var k = j - S.i; kq += insan(3.4 + k * 0.2, 3.4 + k * 1.15, ['#C8553D', '#1F8A7A', '#6B4FB3', '#E0A526', '#3E8E5B', '#B84A6B'][j % 6], { s: s, cls: 'kuyruk' + (k === 0 && gel ? ' gel' : '') }); }
        g += kq;
        var q = Q[S.i];
        if (q) { g += '<g class="balon" transform="translate(338 132)"><rect x="0" y="-28" width="250" height="56" rx="12" fill="#fff" stroke="#0D1838" stroke-width="1.4"/><path d="M8 26 L-6 40 L22 26Z" fill="#fff" stroke="#0D1838" stroke-width="1.4"/><foreignObject x="8" y="-24" width="236" height="50"><div xmlns="http://www.w3.org/1999/xhtml" class="balon-t">' + X(q.soz) + '</div></foreignObject></g>'; }
        ciz(g);
      };
      var panel = function () {
        if (S.i >= Q.length) { sayim(); return; }
        var q = Q[S.i];
        api.el.innerHTML = adimlar(['Müşteri ' + (S.i + 1) + '/' + Q.length, 'Gün sonu kasa sayımı'], 0) +
          '<div class="kart"><div class="satir"><b>' + X(q.ad) + '</b><span class="mono saat">🕑 ' + q.saat + '</span></div><p class="soz">“' + X(q.soz) + '”</p>' +
          (q.cur ? '<div class="kur-tab"><span>Kurgusal kur</span><b>' + q.cur + '</b><span>alış <b class="mono">' + nf(KUR[q.cur].al, 2) + '</b></span><span>satış <b class="mono">' + nf(KUR[q.cur].sat, 2) + '</b></span></div>' : '') +
          '<p class="k">İşlem türü</p><div class="secim" data-islem>' + ISLEM.map(function (x) { return '<button type="button" data-is="' + x[0] + '">' + X(x[1]) + '</button>'; }).join('') + '</div>' +
          (q.cur ? '<label class="alan"><span>Müşterinin ' + (q.t === 'dsat' ? 'ödeyeceği' : 'alacağı') + ' TL tutarı</span><input inputmode="decimal" data-tltut placeholder="ör. 12.345,67"></label>' : '') +
          '<div class="dug"><button type="button" class="btn" data-onayla>İşlemi yap</button></div><div class="geri-b" data-geri></div></div>' +
          '<div class="kasa-gost"><span>Vezne kasası</span><b class="mono" data-kasa>' + tl(S.kasa) + '</b><small>FAST şube limiti (kurgusal): ' + tl(FAST_LIMIT) + '</small></div>';
        var sec = null;
        api.el.querySelector('[data-islem]').addEventListener('click', function (e) { var b = e.target.closest('[data-is]'); if (!b) return; sec = b.getAttribute('data-is'); api.el.querySelectorAll('[data-is]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
        api.el.querySelector('[data-onayla]').addEventListener('click', function () {
          if (!sec) { api.hesi('Önce işlem türünü seç.'); return; }
          var ok = sec === q.t, tOk = true, gTl = null;
          if (q.cur) { gTl = C.sayi(api.el.querySelector('[data-tltut]').value); tOk = C.yakin(gTl, q.tlTut, 0.05); S.doviz++; if (tOk) S.dovizD++; }
          if (ok) S.dogru++;
          var dogruAd = ISLEM.filter(function (x) { return x[0] === q.t; })[0][1];
          var neden = { yatir: 'Nakit kasaya girer, hesaba alacak kaydı.', cek: 'Nakit kasadan çıkar.', havale: 'Alıcı aynı bankada: havale.', eft: 'Tutar FAST limitinin üstünde; mesai saatinde EFT.', fast: 'Başka banka, limit altında ve hemen: FAST (7/24).', dsat: 'Banka döviz SATAR: satış kuru (' + nf(KUR[q.cur || 'USD'].sat, 2) + ') × ' + q.tut + ' = ' + tl(q.tlTut, 2), dal: 'Banka döviz ALIR: alış kuru (' + nf(KUR[q.cur || 'USD'].al, 2) + ') × ' + q.tut + ' = ' + tl(q.tlTut, 2) }[q.t];
          S.gecmis.push([ok && tOk, X(q.ad) + ': ' + X(dogruAd) + (q.cur ? ' · ' + tl(q.tlTut, 2) : '')]);
          var gb = api.el.querySelector('[data-geri]'); gb.className = 'geri-b ' + (ok && tOk ? 'ok' : 'no');
          gb.innerHTML = (ok && tOk ? '<b>Doğru.</b> ' : '<b>Doğrusu: ' + X(dogruAd) + '.</b> ') + X(neden);
          var once = S.kasa; S.kasa = +(S.kasa + q.kasa).toFixed(2);
          var kEl = api.el.querySelector('[data-kasa]'); kEl.setAttribute('data-v', once); C.akit(kEl, S.kasa, function (v) { return tl(v, 2); });
          if (q.kasa) { var src = api.sahne.querySelector('.kuyruk'), dst = api.sahne.querySelector('.kasa-k'); if (src && dst) (q.kasa > 0 ? C.uc(src, dst, '<span class="para-d">₺</span>') : C.uc(dst, src, '<span class="para-d">₺</span>')); }
          api.el.querySelector('[data-onayla]').disabled = true;
          setTimeout(function () { S.i++; sahne(true); panel(); }, C.RM ? 0 : 1500);
        });
      };
      /* gün sonu: kasadaki deste sayımı (bir müşteriye fazla ödeme yapılmış olabilir) */
      var sayim = function () {
        var acik = Math.random() < 0.5 ? C.sec([100, 200, 50]) : 0, fiili = S.kasa - acik;
        var kup = [200, 100, 50, 20, 10], adet = {}, kalan = Math.round(fiili);
        kup.forEach(function (k, i) { var n = i === kup.length - 1 ? Math.floor(kalan / k) : Math.floor(kalan * (i === 0 ? 0.55 : 0.5) / k); adet[k] = n; kalan -= n * k; });
        var bozuk = +(fiili - kup.reduce(function (a, k) { return a + k * adet[k]; }, 0)).toFixed(2);
        api.hesi('Gün bitti. Sistemdeki kasa bakiyesi ile çekmecedeki parayı karşılaştır: desteleri say, toplamı yaz. Fark varsa <b>kasa açığı</b> tutanağı tutulur.', 'SAYIM');
        var s = 26, g = '<rect width="640" height="300" fill="#E6EFF8"/>' + duz(-1, -1, 0, 12, 8, '#EEF3F8', { s: s, st: '#0D1838' }) + kutu(1, 1, 0, 9, 3.5, 0.9, '#B98B5B', { s: s });
        C.ISO.ox = 280; C.ISO.oy = 50;
        kup.forEach(function (k, i) { var h = Math.min(2.2, adet[k] / 60); for (var j = 0; j < 2; j++) g += '<g class="deste" style="--d:' + (i * 0.12) + 's">' + kutu(1.5 + i * 1.6, 1.8 + j * 1.2, 0.9, 1.1, 0.6, Math.max(0.12, h / 2), ['#9C6BB8', '#5E9BD1', '#E0A526', '#3E8E5B', '#C8553D'][i], { s: s }) + '</g>'; var p = iso(2 + i * 1.6, 3.9, 0.9, s); g += '<text x="' + p[0] + '" y="' + (p[1] + 22) + '" text-anchor="middle" font-family="JetBrains Mono" font-size="11" fill="#0D1838">' + k + '₺ × ' + adet[k] + '</text>'; });
        api.sahne.innerHTML = '<svg viewBox="0 0 640 300" class="sahne-svg">' + g + '</svg>';
        api.el.innerHTML = adimlar(['Müşteriler', 'Gün sonu kasa sayımı'], 1) + '<div class="kart"><p>Sistem bakiyesi: <b class="mono">' + tl(S.kasa, 2) + '</b> · bozuk para kutusu: <b class="mono">' + tl(bozuk, 2) + '</b></p>' +
          '<label class="alan"><span>Çekmecedeki toplam (desteler + bozuk)</span><input inputmode="decimal" data-sayim placeholder="ör. 81.234,50"></label>' +
          '<p class="k">Sonuç</p><div class="secim" data-sonuc><button type="button" data-s="denk">Kasa denk</button><button type="button" data-s="acik">Kasa açığı var</button><button type="button" data-s="fazla">Kasa fazlası var</button></div>' +
          '<div class="dug"><button type="button" class="btn" data-bitir>Kasayı kapat</button></div></div>';
        var sonuc = null; api.el.querySelector('[data-sonuc]').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; sonuc = b.getAttribute('data-s'); api.el.querySelectorAll('[data-s]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
        api.el.querySelector('[data-bitir]').addEventListener('click', function () {
          var v = C.sayi(api.el.querySelector('[data-sayim]').value), sOk = C.yakin(v, fiili, 0.5), dOk = sonuc === (acik ? 'acik' : 'denk');
          var p = S.dogru / Q.length * 55 + (S.doviz ? S.dovizD / S.doviz * 15 : 15) + (sOk ? 18 : 0) + (dOk ? 12 : 0);
          api.bitir(p, 'Gişe ve kasa', S.gecmis.concat([[sOk, 'Sayım: çekmecede ' + tl(fiili, 2)], [dOk, acik ? 'Kasa açığı ' + tl(acik) + ': bir müşteriye fazla ödeme yapılmış; tutanak tutulur, açık kapatılır.' : 'Kasa denk.']]),
            'İşlemlerin ' + S.dogru + '/' + Q.length + ' doğru. Bankalarda gün sonu kasa sayımı çift imzayla yapılır; açık ya da fazla mutlaka tutanağa geçer.');
        });
      };
      sahne(false); panel();
      return { ctx: function () { var q = Q[S.i]; return { rows: q ? [['Müşteri', q.ad], ['Talep', q.soz]] : [], about: 'gişede ' + (S.i + 1) + '. müşteri' }; } };
    }
  };
  KL.gorev('banka', gise);

  /* ======================= BİREYSEL KREDİ ======================= */
  var VERGI = 0.30;   /* KKDF %15 + BSMV %15, faize eklenir (sadeleştirilmiş ders değeri) */
  var taksit = function (P, r, n) { return r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n)); };
  KL.calc.taksit = taksit;
  var BASVURU = [
    { ad: 'Selin K.', meslek: 'Hemşire', yas: 29 }, { ad: 'Murat D.', meslek: 'Serbest elektrikçi', yas: 41 }, { ad: 'Ece T.', meslek: 'Yazılımcı', yas: 26 },
    { ad: 'Hakan Y.', meslek: 'Eczacı', yas: 47 }, { ad: 'Gül A.', meslek: 'Kafe sahibi', yas: 35 }, { ad: 'Onur B.', meslek: 'Lojistik şoförü', yas: 38 }
  ];
  var bireysel = {
    k: 'bireysel', ad: 'Bireysel kredi', kisa: 'Başvuru dosyasını oku, taksiti hesapla, borç/gelir oranına bak, onay ya da red ver.', sure: '~8 dk', xp: 1.2, ekran: 'KRD',
    sinav: ['Banka MT', 'Uzman yrd.'],
    giris: 'Üç müşteri ihtiyaç kredisi istiyor. Taksit annüite formülüyle: <b>P·r / (1 − (1+r)<sup>−n</sup>)</b>. Tüketici kredisinde faize KKDF ve BSMV eklenir (burada toplam %30 alalım). Şube politikası: kredi notu en az 1.100, gecikme yok, toplam taksitler gelirin en çok %50\'si.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.2, 1.2, 0.85, '#C9A27A', { s: s }) + kutu(x + 0.4, y + 0.3, 0.85, 0.7, 0.5, 0.18, '#E0A526', { s: s }) + kutu(x + 1.3, y + 0.25, 0.85, 0.5, 0.4, 0.55, '#24345C', { s: s }); },
    sorular: ['Taksit formülü neden böyle?', 'Borç/gelir oranı neden önemli?'],
    kur: function (api) {
      var faiz = 0.032, L = C.karistir(BASVURU).slice(0, 3).map(function (b, i) {
        var gelir = C.yuvarla(C.rnd(28000, 95000), 500), mevcut = C.yuvarla(gelir * C.rnd(0.05, 0.35), 100), not = i === 2 && Math.random() < 0.5 ? C.tam(820, 1080) : C.tam(1120, 1780);
        var tut = C.yuvarla(C.rnd(80000, 400000), 5000), vade = C.sec([12, 24]);
        var gec = not < 1100 && Math.random() < 0.6;
        return Object.assign({ gelir: gelir, mevcut: mevcut, not: not, tut: tut, vade: vade, gec: gec }, b);
      });
      var re = faiz * (1 + VERGI);
      var karar = function (b) {
        if (b.not < 1100 || b.gec) return { k: 'red', m: b.not < 1100 ? 'Kredi notu 1.100\'ün altında.' : 'Aktif gecikme kaydı var.' };
        var t = taksit(b.tut, re, b.vade); if ((b.mevcut + t) / b.gelir <= 0.5) return { k: 'onay', m: 'Borç/gelir %' + nf((b.mevcut + t) / b.gelir * 100, 1) + ', sınırın altında.' };
        var t36 = taksit(b.tut, re, 36); if ((b.mevcut + t36) / b.gelir <= 0.5) return { k: 'vade', m: '36 ay vadede taksit ' + tl(t36) + ', oran %' + nf((b.mevcut + t36) / b.gelir * 100, 1) + '.' };
        var maxT = b.gelir * 0.5 - b.mevcut, maxP = maxT > 0 ? maxT * (1 - Math.pow(1 + re, -b.vade)) / re : 0;
        if (maxP >= b.tut * 0.3) return { k: 'dusur', m: 'Ödeme gücü en çok ≈ ' + tl(C.yuvarla(maxP, 1000)) + ' kredi taşıyor.', max: maxP };
        return { k: 'red', m: 'Ödeme gücü talebin çok altında.' };
      };
      var S = { i: 0, puan: 0, gecmis: [] };
      var ciz = sahneAc(api, 640, 300, 320, 70);
      var sahne = function (b, damga) {
        var s = 30, g = '<rect width="640" height="300" fill="#EAF2FA"/>' + duz(-2, -2, 0, 12, 9, '#EEF3F8', { s: s, st: '#0D1838' });
        g += kutu(1, 1, 0, 4, 2, 1, '#C9A27A', { s: s }) + kutu(1.4, 1.3, 1, 1.5, 1.1, 0.12, '#FFFDF8', { s: s, cls: 'dosya' }) + kutu(3.2, 1.2, 1, 1, 0.7, 0.8, '#24345C', { s: s });
        g += insan(3, -0.2, '#0D1838', { s: s }) + insan(3, 3.8, ['#C8553D', '#1F8A7A', '#6B4FB3'][S.i % 3], { s: s, cls: 'basvuran gel' });
        if (damga) { var p = iso(2.1, 1.8, 1.2, s); g += '<g class="damga" transform="translate(' + p[0] + ' ' + p[1] + ')"><rect x="-58" y="-20" width="116" height="40" rx="6" fill="none" stroke="' + (damga === 'RED' ? '#C9483B' : '#2E8E5B') + '" stroke-width="4"/><text x="0" y="9" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="24" fill="' + (damga === 'RED' ? '#C9483B' : '#2E8E5B') + '">' + damga + '</text></g>'; if (damga !== 'RED') g += '<g class="para-yigin">' + silindir(5.6, 2.5, 0, 0.5, 0.6, '#3E8E5B', { s: s }) + silindir(6.4, 2.2, 0, 0.5, 0.9, '#3E8E5B', { s: s }) + '</g>'; }
        ciz(g);
      };
      var panel = function () {
        if (S.i >= L.length) { api.bitir(S.puan / L.length, 'Bireysel kredi masası', S.gecmis, 'Kredi kararı tek bir sayıya değil üçüne bakar: kredi notu (geçmiş davranış), borç/gelir (ödeme gücü) ve teminat/vade yapısı. Banka sınavlarında annüite ve efektif faiz soruları her yıl çıkar.'); return; }
        var b = L[S.i], K = karar(b), tGercek = taksit(b.tut, re, b.vade);
        sahne(b);
        api.el.innerHTML = adimlar(['Dosya ' + (S.i + 1) + '/3', 'Taksit', 'Borç/gelir', 'Karar'], 1) +
          '<div class="dosya-kart"><div class="dk-bas"><b>' + X(b.ad) + '</b><span>' + X(b.meslek) + ' · ' + b.yas + ' yaş</span></div><dl class="dl">' +
          '<dt>Aylık net gelir</dt><dd class="mono">' + tl(b.gelir) + '</dd><dt>Mevcut aylık taksitler</dt><dd class="mono">' + tl(b.mevcut) + '</dd>' +
          '<dt>Kredi notu</dt><dd class="mono"><span class="not-bar"><i style="width:' + (b.not / 1900 * 100) + '%;background:' + (b.not >= 1100 ? '#3E8E5B' : '#C9483B') + '"></i></span>' + b.not + ' / 1.900</dd>' +
          '<dt>Gecikme kaydı</dt><dd>' + (b.gec ? '<b class="kirmizi">var (60 gün)</b>' : 'yok') + '</dd>' +
          '<dt>Talep</dt><dd class="mono">' + tl(b.tut) + ' · ' + b.vade + ' ay</dd><dt>Aylık faiz</dt><dd class="mono">%' + nf(faiz * 100, 2) + ' + vergiler %30 → efektif %' + nf(re * 100, 3) + '</dd></dl></div>' +
          '<div class="kart" data-adim><label class="alan"><span>1 · Aylık taksit (₺)</span><input inputmode="decimal" data-tak placeholder="ör. 12.345"></label><div class="dug"><button type="button" class="btn" data-a1>Hesapla ve göster</button></div><div class="geri-b" data-g1></div></div>';
        api.el.querySelector('[data-a1]').addEventListener('click', function () {
          var v = C.sayi(api.el.querySelector('[data-tak]').value), ok = C.yakin(v, tGercek, Math.max(5, tGercek * 0.01));
          var g1 = api.el.querySelector('[data-g1]'); g1.className = 'geri-b ' + (ok ? 'ok' : 'no');
          g1.innerHTML = (ok ? '<b>Doğru.</b> ' : '<b>Doğrusu ' + tl(tGercek, 2) + '.</b> ') + 'r = ' + nf(re, 5) + ', n = ' + b.vade + '. İlk aylarda taksitin büyük kısmı faizdir:' + amortiGrafik(b.tut, re, b.vade);
          this.disabled = true; S.p1 = ok ? 1 : 0; adim2();
        });
        var adim2 = function () {
          var oran = (b.mevcut + tGercek) / b.gelir;
          var d = document.createElement('div'); d.className = 'kart';
          d.innerHTML = '<label class="alan"><span>2 · Borç/gelir oranı (yeni taksit dahil, %)</span><input inputmode="decimal" data-bg placeholder="ör. 42,5"></label><div class="dug"><button type="button" class="btn" data-a2>Kontrol et</button></div><div class="olcer" data-olc><i style="--o:0"></i><span class="esik" style="left:50%">%50</span></div><div class="geri-b" data-g2></div>';
          api.el.appendChild(d);
          d.querySelector('[data-a2]').addEventListener('click', function () {
            var v = C.sayi(d.querySelector('[data-bg]').value), ok = C.yakin(v, oran * 100, 0.6);
            d.querySelector('[data-olc] i').style.setProperty('--o', Math.min(1, oran).toFixed(3)); d.querySelector('[data-olc]').classList.toggle('asti', oran > 0.5);
            var g2 = d.querySelector('[data-g2]'); g2.className = 'geri-b ' + (ok ? 'ok' : 'no'); g2.innerHTML = (ok ? '<b>Doğru.</b> ' : '<b>Doğrusu %' + nf(oran * 100, 1) + '.</b> ') + '(' + tl(b.mevcut) + ' + ' + tl(tGercek) + ') / ' + tl(b.gelir);
            this.disabled = true; S.p2 = ok ? 1 : 0; adim3();
          });
        };
        var adim3 = function () {
          var d = document.createElement('div'); d.className = 'kart';
          d.innerHTML = '<p class="k">3 · Karar</p><div class="secim" data-krr><button type="button" data-kr="onay">Onayla</button><button type="button" data-kr="vade">36 aya uzatarak onayla</button><button type="button" data-kr="dusur">Tutarı düşürerek onayla</button><button type="button" data-kr="red">Reddet</button></div><div class="geri-b" data-g3></div>';
          api.el.appendChild(d);
          d.querySelector('[data-krr]').addEventListener('click', function (e) {
            var bt = e.target.closest('[data-kr]'); if (!bt || d.querySelector('[data-kr][disabled]')) return;
            var k = bt.getAttribute('data-kr'), ok = k === K.k; d.querySelectorAll('[data-kr]').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-kr') === K.k) x.classList.add('dogru'); }); if (!ok) bt.classList.add('yanlis');
            sahne(b, K.k === 'red' ? 'RED' : 'ONAY');
            var p = (S.p1 * 30 + S.p2 * 25 + (ok ? 45 : 0)); S.puan += p; S.gecmis.push([ok, X(b.ad) + ': ' + ({ onay: 'onay', vade: 'vade uzatma', dusur: 'tutar düşürme', red: 'red' })[K.k] + ' · ' + X(K.m)]);
            var g3 = d.querySelector('[data-g3]'); g3.className = 'geri-b ' + (ok ? 'ok' : 'no'); g3.innerHTML = (ok ? '<b>Doğru karar.</b> ' : '<b>Doğrusu: ' + bt.parentNode.querySelector('[data-kr="' + K.k + '"]').textContent + '.</b> ') + X(K.m) + '<div class="dug"><button type="button" class="btn" data-sonraki>' + (S.i < 2 ? 'Sıradaki başvuru →' : 'Mesaiyi bitir') + '</button></div>';
            g3.querySelector('[data-sonraki]').addEventListener('click', function () { S.i++; panel(); });
          });
        };
      };
      var amortiGrafik = function (P, r, n) {
        var t = taksit(P, r, n), bak = P, w = 300, h = 90, bw = w / n, g = '<svg class="amorti" viewBox="0 0 ' + w + ' ' + (h + 16) + '">';
        for (var i = 0; i < n; i++) { var fz = bak * r, an = t - fz; bak -= an; var hf = fz / t * h, ha = an / t * h; g += '<rect class="ab" style="--d:' + (i * 0.025) + 's" x="' + (i * bw + 1) + '" y="' + (h - ha) + '" width="' + (bw - 2) + '" height="' + ha + '" fill="#2F6FB0"/><rect class="ab" style="--d:' + (i * 0.025) + 's" x="' + (i * bw + 1) + '" y="' + (h - ha - hf) + '" width="' + (bw - 2) + '" height="' + hf + '" fill="#C8553D"/>'; }
        return g + '<text x="0" y="' + (h + 13) + '" font-size="9" font-family="JetBrains Mono" fill="#C8553D">■ faiz+vergi</text><text x="90" y="' + (h + 13) + '" font-size="9" font-family="JetBrains Mono" fill="#2F6FB0">■ anapara</text></svg>';
      };
      panel();
      return { ctx: function () { var b = L[S.i]; return { rows: b ? [['Başvuran', b.ad], ['Gelir', tl(b.gelir)], ['Talep', tl(b.tut) + ' / ' + b.vade + ' ay'], ['Kredi notu', b.not]] : [], about: 'bireysel kredi dosyası' }; } };
    }
  };
  KL.gorev('banka', bireysel);

  /* ======================= KOBİ KREDİ TAHSİSİ ======================= */
  var FIRMA = [
    { ad: 'Kıyı Lokantası Ltd.', sek: 'Lokanta', ikon: '🍽' }, { ad: 'Örnek Tekstil Atölyesi', sek: 'Tekstil', ikon: '🧵' },
    { ad: 'Bulut Yazılım A.Ş.', sek: 'Yazılım', ikon: '💻' }, { ad: 'Demir Yapı Market', sek: 'İnşaat malzemesi', ikon: '🧱' }
  ];
  var firmaUret = function () {
    var f = C.sec(FIRMA), tip = C.sec(['saglam', 'orta', 'zayif']);
    var DV = C.yuvarla(C.rnd(6, 14), 0.1) * 1e6, stok = DV * C.rnd(0.2, 0.45), KV = DV / (tip === 'saglam' ? C.rnd(1.6, 2.2) : tip === 'orta' ? C.rnd(1.15, 1.45) : C.rnd(0.75, 0.98));
    var DUR = C.rnd(5, 12) * 1e6, UV = C.rnd(1, 5) * 1e6, OZ = DV + DUR - KV - UV;
    if (tip === 'zayif') { UV += OZ * 0.45; OZ *= 0.55; }
    var satis = (DV + DUR) * C.rnd(1.1, 1.8), favok = satis * (tip === 'saglam' ? C.rnd(0.16, 0.22) : tip === 'orta' ? C.rnd(0.09, 0.13) : C.rnd(0.04, 0.07)), faizG = (KV + UV) * 0.38 * C.rnd(0.35, 0.5);
    var r = function (v) { return Math.round(v / 1000) * 1000; };
    return { f: f, tip: tip, DV: r(DV), stok: r(stok), DUR: r(DUR), KV: r(KV), UV: r(UV), OZ: r(OZ), satis: r(satis), favok: r(favok), faiz: r(faizG), talep: r(C.rnd(2, 6) * 1e6) };
  };
  var ORAN = [
    { k: 'cari', ad: 'Cari oran', f: 'Dönen varlıklar / KVYK', h: function (F) { return F.DV / F.KV; }, iyi: 1.5, kot: 1.0, b: 2 },
    { k: 'asit', ad: 'Asit-test oranı', f: '(Dönen varlıklar − Stok) / KVYK', h: function (F) { return (F.DV - F.stok) / F.KV; }, iyi: 1.0, kot: 0.7, b: 2 },
    { k: 'kaldirac', ad: 'Borç / Özkaynak', f: '(KVYK + UVYK) / Özkaynak', h: function (F) { return (F.KV + F.UV) / F.OZ; }, iyi: 1.5, kot: 3, b: 2, ters: true },
    { k: 'fko', ad: 'Faiz karşılama', f: 'FAVÖK / Faiz gideri', h: function (F) { return F.favok / F.faiz; }, iyi: 3, kot: 1.5, b: 1 }
  ];
  var kobi = {
    k: 'kobi', ad: 'KOBİ kredi tahsisi', kisa: 'Firmanın bilançosundan dört oranı hesapla, risk ışıklarını yak, teminat ve limit kararı ver.', sure: '~9 dk', xp: 1.3, ekran: 'TAHSİS',
    sinav: ['Banka MT', 'Müfettiş yrd.', 'SMMM staj'],
    giris: 'Ticari müşteri limit istiyor. Tahsis uzmanı önce <b>likidite</b> (cari, asit-test), sonra <b>kaldıraç</b> (borç/özkaynak) ve <b>borç ödeme gücüne</b> (faiz karşılama) bakar. Sonuca göre teminat ve limit önerir.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.3, 1.2, 0.85, '#8C6E4E', { s: s }) + kutu(x + 0.2, y + 0.2, 0.85, 0.9, 0.7, 0.3, '#FFFDF8', { s: s }) + kutu(x + 1.3, y + 0.2, 0.85, 0.8, 0.6, 0.6, '#2F6FB0', { s: s }); },
    sorular: ['Cari oran ile asit-test farkı ne?', 'KGF kefaleti ne işe yarar?'],
    kur: function (api) {
      var F = firmaUret(), S = { dogru: 0, isik: {}, gecmis: [] };
      var ciz = sahneAc(api, 640, 300, 300, 60);
      var sahne = function () {
        var s = 26, g = '<rect width="640" height="300" fill="#EAF2FA"/>' + duz(-2, -1, 0, 13, 9, '#EEF3F8', { s: s, st: '#0D1838' });
        g += kutu(0, 0, 0, 4, 3, 3, '#F3E3C8', { s: s }) + '<polygon points="' + C.pts([[0.3, 3, 1.8], [3.7, 3, 1.8], [3.7, 3.7, 1.4], [0.3, 3.7, 1.4]], s) + '" fill="#C8553D" stroke="#0D1838" stroke-width="1.2"/>';
        var t = iso(2, 3, 2.6, s); g += '<text x="' + t[0] + '" y="' + t[1] + '" text-anchor="middle" font-size="20">' + F.f.ikon + '</text>';
        g += '<g class="isiklar">' + ORAN.map(function (o, i) { var c = S.isik[o.k] || '#CBD5E1'; var p = iso(7 + i * 1.2, 1, 0, s); return '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><rect x="-10" y="-64" width="20" height="64" fill="#24345C" stroke="#0D1838"/><circle class="isik" cx="0" cy="-50" r="7" fill="' + c + '"/><text x="0" y="14" text-anchor="middle" font-size="9" font-family="JetBrains Mono" fill="#0D1838">' + o.k + '</text></g>'; }).join('') + '</g>';
        g += '<g class="belge-uc">' + kutu(4.6, 1.2, 1.5, 0.8, 0.6, 0.05, '#FFFDF8', { s: s }) + '</g>';
        ciz(g);
      };
      var isikRenk = function (o, v) { var iyi = o.ters ? v <= o.iyi : v >= o.iyi, kot = o.ters ? v >= o.kot : v <= o.kot; return iyi ? '#3E8E5B' : kot ? '#C9483B' : '#E0A526'; };
      sahne();
      var b = function (v) { return '<td class="mono">' + nf(v) + '</td>'; };
      api.el.innerHTML = '<div class="dosya-kart"><div class="dk-bas"><b>' + X(F.f.ad) + '</b><span>' + X(F.f.sek) + ' · limit talebi ' + tl(F.talep) + '</span></div>' +
        '<table class="mini-tab"><tr><th colspan="2">Bilanço (₺)</th><th colspan="2">Gelir tablosu (₺)</th></tr>' +
        '<tr><td>Dönen varlıklar</td>' + b(F.DV) + '<td>Net satışlar</td>' + b(F.satis) + '</tr><tr><td>· içinde stoklar</td>' + b(F.stok) + '<td>FAVÖK</td>' + b(F.favok) + '</tr>' +
        '<tr><td>Duran varlıklar</td>' + b(F.DUR) + '<td>Faiz gideri</td>' + b(F.faiz) + '</tr><tr><td>KVYK</td>' + b(F.KV) + '<td></td><td></td></tr><tr><td>UVYK</td>' + b(F.UV) + '<td></td><td></td></tr><tr><td>Özkaynak</td>' + b(F.OZ) + '<td></td><td></td></tr></table></div>' +
        '<div class="kart"><p class="k">1 · Oranları hesapla (2 ondalık)</p><div class="oranlar">' + ORAN.map(function (o) { return '<label class="alan oran"><span><b>' + X(o.ad) + '</b><small>' + X(o.f) + '</small></span><input inputmode="decimal" data-or="' + o.k + '"></label>'; }).join('') + '</div><div class="dug"><button type="button" class="btn" data-hesap>Işıkları yak</button></div><div class="geri-b" data-g1></div></div>';
      api.el.querySelector('[data-hesap]').addEventListener('click', function () {
        var sat = []; ORAN.forEach(function (o) { var v = C.sayi(api.el.querySelector('[data-or="' + o.k + '"]').value), g = o.h(F), ok = C.yakin(v, g, 0.02); if (ok) S.dogru++; S.isik[o.k] = isikRenk(o, g); sat.push((ok ? '✓ ' : '✗ ') + o.ad + ' = ' + nf(g, 2)); S.gecmis.push([ok, o.ad + ': ' + nf(g, 2)]); });
        sahne(); var g1 = api.el.querySelector('[data-g1]'); g1.className = 'geri-b'; g1.innerHTML = sat.join(' · ') + '<br><small>Eşikler (şube politikası, kurgusal): cari ≥1,5 iyi · asit ≥1 iyi · borç/özkaynak ≤1,5 iyi, ≥3 kötü · faiz karşılama ≥3 iyi, ≤1,5 kötü.</small>';
        this.disabled = true; karar();
      });
      var karar = function () {
        var kirmizi = ORAN.filter(function (o) { return S.isik[o.k] === '#C9483B'; }).length, yesil = ORAN.filter(function (o) { return S.isik[o.k] === '#3E8E5B'; }).length;
        var dLimit = kirmizi >= 2 ? 'red' : yesil >= 3 ? 'tam' : 'kismi', dTem = kirmizi >= 2 ? 'yok' : yesil >= 3 ? 'cek' : 'kgf';
        var d = document.createElement('div'); d.className = 'kart';
        d.innerHTML = '<p class="k">2 · Teminat paketi</p><div class="secim" data-tem><button type="button" data-t="cek">Müşteri çeki temliki + şahsi kefalet</button><button type="button" data-t="kgf">KGF kefaleti + ipotek</button><button type="button" data-t="yok">Teminat yeterli değil</button></div>' +
          '<p class="k">3 · Limit önerisi</p><div class="secim" data-lim><button type="button" data-l="tam">Talebin tamamı (' + tl(F.talep) + ')</button><button type="button" data-l="kismi">Talebin %60\'ı (' + tl(F.talep * 0.6) + ')</button><button type="button" data-l="red">Ret</button></div><div class="dug"><button type="button" class="btn" data-kom>Kredi komitesine sun</button></div><div class="geri-b" data-g2></div>';
        api.el.appendChild(d);
        var tSec = null, lSec = null;
        d.addEventListener('click', function (e) { var t = e.target.closest('[data-t]'), l = e.target.closest('[data-l]'); if (t) { tSec = t.getAttribute('data-t'); d.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); }); } if (l) { lSec = l.getAttribute('data-l'); d.querySelectorAll('[data-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === l)); }); } });
        d.querySelector('[data-kom]').addEventListener('click', function () {
          if (!tSec || !lSec) { api.hesi('Teminat ve limiti seç.'); return; }
          var tOk = tSec === dTem, lOk = lSec === dLimit;
          var p = S.dogru / 4 * 50 + (tOk ? 20 : 0) + (lOk ? 30 : 0);
          var aciklama = dLimit === 'red' ? 'İki ya da daha çok kırmızı ışık: firma kısa vadeli borcunu çeviremeyecek ve faizini kazancıyla karşılayamıyor.' : dLimit === 'tam' ? 'Oranlar sağlam: nakde yakın teminat (çek temliki) yeter, talebin tamamı verilebilir.' : 'Karışık tablo: limit kısılır, devlet destekli KGF kefaleti ve ipotekle risk paylaşılır.';
          api.bitir(p, 'KOBİ kredi tahsisi · ' + F.f.ad, S.gecmis.concat([[tOk, 'Teminat: ' + d.querySelector('[data-t="' + dTem + '"]').textContent], [lOk, 'Limit: ' + d.querySelector('[data-l="' + dLimit + '"]').textContent]]), aciklama + ' Tahsis raporlarında oranlar tek başına değil, sektör ortalaması ve trendle birlikte okunur.');
        });
      };
      return { ctx: function () { return { rows: [['Firma', F.f.ad], ['Dönen varlık', tl(F.DV)], ['KVYK', tl(F.KV)], ['Talep', tl(F.talep)]], about: 'KOBİ kredi tahsis dosyası' }; } };
    }
  };
  KL.gorev('banka', kobi);

  /* ======================= HAZİNE MASASI ======================= */
  var ORAN_H = { borcAl: 0.38, borcVer: 0.32, piyasa: 0.36, repo: 0.35 };
  var hazine = {
    k: 'hazine', ad: 'Hazine masası', kisa: 'Beş günlük likidite: zorunlu karşılığı tuttur, açığı en ucuz yoldan kapat, fazlayı değerlendir.', sure: '~8 dk', xp: 1.3, ekran: 'TLREF',
    sinav: ['Banka MT', 'Uzman yrd.', 'SPK D1'],
    giris: 'Bankanın Merkez Bankası hesabında her gün en az <b>zorunlu karşılık</b> kadar para durmalı. Açık varsa: bankalararası piyasadan ya da Merkez Bankası repo ihalesinden borçlan (en pahalısı O/N borç alma). Fazla varsa piyasaya borç ver. Faizler yıllık; günlük maliyet = tutar × faiz / 365.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1.1, 0.85, '#3A4A72', { s: s }) + kutu(x + 0.2, y + 0.2, 0.85, 0.6, 0.12, 0.6, '#0D2440', { s: s }) + kutu(x + 0.9, y + 0.2, 0.85, 0.6, 0.12, 0.6, '#0D2440', { s: s }) + kutu(x + 1.6, y + 0.2, 0.85, 0.6, 0.12, 0.6, '#0D2440', { s: s }); },
    sorular: ['Zorunlu karşılık nedir?', 'Repo ile O/N borç alma farkı?'],
    kur: function (api) {
      var mevduat = 2000, zk = 0.08, gun = 0, hesap = 190, kz = 0, gecmis = [], ihlal = 0, gereksiz = 0;
      var OLAY = []; for (var i = 0; i < 5; i++) OLAY.push({ ad: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'][i], net: C.sec([-60, -45, -30, 25, 40, -70, 55, -20]), not: '' });
      OLAY.forEach(function (o) { o.not = o.net < 0 ? C.sec(['Maaş günü öncesi mevduat çekilişi', 'Büyük KOBİ kredisi kullandırıldı', 'Vergi ödemeleri hesaplardan çıktı']) : C.sec(['Vadesi gelen DİBS kupon ve anaparası', 'Kurumsal müşteri mevduat getirdi', 'Kredi taksit tahsilatları']); });
      var ciz = sahneAc(api, 640, 300, 0, 0);
      var tank = function (an) {
        var gerek = mevduat * zk, h = Math.max(0, Math.min(1, hesap / 300)), y = 250 - h * 190, gy = 250 - gerek / 300 * 190;
        var g = '<rect width="640" height="300" fill="#0F1E3A"/>';
        for (var k = 0; k < 14; k++) g += '<rect x="' + (20 + k * 44) + '" y="20" width="36" height="14" rx="3" fill="#1C2E55"/><text x="' + (38 + k * 44) + '" y="31" text-anchor="middle" font-family="JetBrains Mono" font-size="8" fill="' + (k % 3 ? '#7FE0C2' : '#F08A7A') + '">' + (k % 3 ? '▲' : '▼') + nf(C.rnd(0.1, 2.5), 2) + '</text>';
        g += '<g transform="translate(250 0)"><rect x="0" y="60" width="140" height="190" rx="10" fill="#132649" stroke="#9FB8D3" stroke-width="2"/>' +
          '<rect class="su" x="4" y="' + y + '" width="132" height="' + (250 - y - 4) + '" rx="6" fill="' + (hesap >= gerek ? '#2C77B0' : '#C9483B') + '" opacity=".85"/>' +
          '<path class="dalga" d="M4 ' + y + ' q16 -6 33 0 t33 0 t33 0 t33 0" stroke="#9FD0FF" stroke-width="2" fill="none"/>' +
          '<path d="M-10 ' + gy + 'H150" stroke="#F2C230" stroke-width="2.5" stroke-dasharray="6 4"/><text x="152" y="' + (gy + 4) + '" font-family="JetBrains Mono" font-size="10" fill="#F2C230">ZK ' + nf(gerek) + ' mn</text>' +
          '<text x="70" y="285" text-anchor="middle" font-family="JetBrains Mono" font-size="12" fill="#fff">TCMB hesabı: ' + nf(hesap) + ' mn ₺</text></g>';
        g += '<g class="boru"><path d="M120 150H250" stroke="#4A5E8A" stroke-width="12"/><path class="akis' + (an === 'gir' ? ' on' : '') + '" d="M120 150H250" stroke="#7FE0C2" stroke-width="4" stroke-dasharray="8 10"/><text x="60" y="140" font-family="Instrument Sans" font-weight="700" font-size="12" fill="#C9D7EA">piyasa / TCMB</text></g>';
        g += '<g class="boru"><path d="M390 200H520" stroke="#4A5E8A" stroke-width="12"/><path class="akis' + (an === 'cik' ? ' on' : '') + '" d="M390 200H520" stroke="#F08A7A" stroke-width="4" stroke-dasharray="8 10"/><text x="470" y="190" font-family="Instrument Sans" font-weight="700" font-size="12" fill="#C9D7EA">müşteri akışı</text></g>';
        ciz(g);
      };
      var panel = function () {
        if (gun >= 5) {
          var p = Math.max(0, 100 - ihlal * 22 - gereksiz * 8 - Math.max(0, -kz - 0.6) * 25);
          api.bitir(p, 'Hazine masası · 5 gün', gecmis.concat([[ihlal === 0, 'Zorunlu karşılık ihlali: ' + ihlal + ' gün'], [kz >= -0.6, 'Fonlama net sonucu: ' + nf(kz, 2) + ' mn ₺']]), 'Hazine, likiditeyi en düşük maliyetle yönetir: önce piyasa (bankalararası, repo), son çare Merkez Bankası\'nın O/N borç alma penceresi. Fazla likidite boş durmaz, borç verilir.');
          return;
        }
        var o = OLAY[gun], gerek = mevduat * zk;
        hesap += o.net; tank(o.net < 0 ? 'cik' : 'gir');
        var acik = gerek - hesap;
        api.el.innerHTML = adimlar(OLAY.map(function (x) { return x.ad; }), gun) +
          '<div class="kart"><div class="satir"><b>' + o.ad + ' sabahı</b><span class="mono ' + (o.net < 0 ? 'kirmizi' : 'yesil') + '">' + (o.net > 0 ? '+' : '') + o.net + ' mn ₺</span></div><p>' + X(o.not) + '.</p>' +
          '<dl class="dl"><dt>TCMB hesabı</dt><dd class="mono">' + nf(hesap) + ' mn ₺</dd><dt>Zorunlu karşılık (%8 × ' + nf(mevduat) + ')</dt><dd class="mono">' + nf(gerek) + ' mn ₺</dd><dt>' + (acik > 0 ? 'Açık' : 'Fazla') + '</dt><dd class="mono ' + (acik > 0 ? 'kirmizi' : 'yesil') + '">' + nf(Math.abs(acik)) + ' mn ₺</dd></dl>' +
          '<p class="k">Kurgusal faizler (yıllık)</p><div class="faizler"><span>Repo ihalesi <b>%' + ORAN_H.repo * 100 + '</b></span><span>Bankalararası <b>%' + ORAN_H.piyasa * 100 + '</b></span><span>TCMB O/N borç alma <b>%' + ORAN_H.borcAl * 100 + '</b></span><span>O/N borç verme <b>%' + ORAN_H.borcVer * 100 + '</b></span></div>' +
          '<label class="alan"><span>Tutar (mn ₺)</span><input inputmode="decimal" data-tut value="' + Math.abs(Math.round(acik)) + '"></label>' +
          '<div class="secim" data-isl><button type="button" data-h="repo">Repo ihalesinden borçlan</button><button type="button" data-h="piyasa">Bankalararasından borçlan</button><button type="button" data-h="borcAl">TCMB O/N borç al</button><button type="button" data-h="ver">Fazlayı piyasaya borç ver</button><button type="button" data-h="bos">Bir şey yapma</button></div><div class="geri-b" data-g></div></div>';
        api.el.querySelector('[data-isl]').addEventListener('click', function (e) {
          var b = e.target.closest('[data-h]'); if (!b) return; var h = b.getAttribute('data-h'), t = Math.max(0, C.sayi(api.el.querySelector('[data-tut]').value) || 0);
          api.el.querySelectorAll('[data-h]').forEach(function (x) { x.disabled = true; });
          var maliyet = 0, msj = '', geri = 0;
          if (h === 'repo' || h === 'piyasa' || h === 'borcAl') { hesap += t; geri = t; maliyet = -t * ORAN_H[h] / 365; msj = 'Borçlandın: ' + nf(t) + ' mn ₺, günlük maliyet ' + nf(-maliyet, 3) + ' mn ₺.'; if (acik <= 0) { gereksiz++; msj += ' Açık yoktu: gereksiz borç.'; } else if (h === 'borcAl') { gereksiz++; msj += ' Repo ihalesi daha ucuzdu.'; } }
          else if (h === 'ver') { var v = Math.min(t, Math.max(0, hesap - gerek)); hesap -= v; geri = -v; maliyet = v * ORAN_H.piyasa / 365; msj = 'Piyasaya ' + nf(v) + ' mn ₺ borç verdin, günlük getiri ' + nf(maliyet, 3) + ' mn ₺.' + (v < t ? ' Karşılığın altına inmemek için tutar kısıldı.' : ''); }
          else msj = 'Pozisyon aynen bırakıldı.';
          var ok = hesap >= gerek - 0.5; if (!ok) ihlal++;
          if (h === 'bos' && acik <= 0 && hesap - gerek > 30) { gereksiz++; msj += ' Atıl fazla likidite getiri kaybettirdi.'; }
          kz += maliyet; tank(h === 'ver' ? 'cik' : h !== 'bos' ? 'gir' : null);
          gecmis.push([ok && !/gereksiz|ucuz|kaybettir/.test(msj), o.ad + ': ' + msj]);
          var g = api.el.querySelector('[data-g]'); g.className = 'geri-b ' + (ok ? 'ok' : 'no'); g.innerHTML = msj + (ok ? '' : ' <b>Gün sonu karşılık tutmadı: ceza faizi!</b>') + '<div class="dug"><button type="button" class="btn" data-ileri>Ertesi gün →</button></div>';
          g.querySelector('[data-ileri]').addEventListener('click', function () { hesap -= geri; gun++; panel(); });   /* gecelik işlemler ertesi sabah kapanır */
        });
      };
      panel();
      return { ctx: function () { return { rows: [['Gün', gun + 1], ['TCMB hesabı', nf(hesap) + ' mn'], ['Zorunlu karşılık', nf(mevduat * zk) + ' mn']], about: 'hazine masasında günlük likidite' }; } };
    }
  };
  KL.gorev('banka', hazine);

  /* ======================= TEFTİŞ: BELGE AVI ======================= */
  var teftis = {
    k: 'teftis', ad: 'Teftiş: belge avı', kisa: 'Şube dosyasındaki üç belgede usulsüzlükleri bul; büyüteçle tara, bulguyu işaretle.', sure: '~7 dk', xp: 1.2, ekran: 'TEFTİŞ',
    sinav: ['Müfettiş yrd.', 'İç kontrol'],
    giris: 'Müfettiş yardımcısı olarak şubedesin. Üç belgede toplam dört usulsüzlük var. Şüpheli alana tıkla; yanlış alarm puan düşürür. İpucu: tarih, yazı-rakam uyumu, IBAN uzunluğu (TR + 24 hane = 26 karakter) ve <b>yetki limiti</b>.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.2, 1.3, 0.8, '#5A4A3A', { s: s }) + kutu(x + 0.3, y + 0.3, 0.8, 1.2, 0.8, 0.06, '#FFFDF8', { s: s }) + C.silindir(x + 1.8, y + 0.7, 0.8, 0.22, 0.05, '#9FD0FF', { s: s }); },
    sorular: ['Müfettiş neye bakar?', 'Yetki limiti neden önemli?'],
    kur: function (api) {
      var tutar = C.sec([45000, 72500, 38000]), yazi = { 45000: 'kırk bin', 72500: 'yetmiş iki bin beş yüz', 38000: 'otuz sekiz bin' }[tutar];
      var krediT = C.sec([750000, 900000]);
      var B = [
        { id: 'dekont', ad: 'Para transferi dekontu', alan: [
          { k: 'tarih', t: 'İşlem tarihi: 14.09.2026 Pazar 11:20 (şube işlemi)', s: true, bul: 'Şube pazar günü kapalıdır; gişe işlemi pazar tarihli olamaz.' },
          { k: 'tutar', t: 'Tutar: ' + nf(tutar) + ',00 ₺ · Yazıyla: ' + (yazi === 'kırk bin' ? 'otuz bin' : 'kırk iki bin') + ' Türk lirası', s: true, bul: 'Rakamla ve yazıyla tutar uyuşmuyor; yazıyla tutar esas alınır, belge geçersizdir.' },
          { k: 'iban', t: 'Alıcı IBAN: TR33 0006 1005 1978 6457 8413 26', s: false },
          { k: 'imza', t: 'Gişe yetkilisi imzası ✓  ·  Müşteri imzası ✓', s: false }] },
        { id: 'kredi', ad: 'Ticari kredi onay formu', alan: [
          { k: 'musteri', t: 'Müşteri: Kıyı Lokantası Ltd. · vergi no 4810029371', s: false },
          { k: 'tutar', t: 'Onaylanan limit: ' + nf(krediT) + ' ₺', s: false },
          { k: 'onay', t: 'Onay: Şube Müdürü (tek imza) · şube müdürü yetki limiti: 500.000 ₺', s: true, bul: 'Limit şube müdürünün yetkisini aşıyor; bölge kredi komitesi onayı gerekir (yetki aşımı).' },
          { k: 'teminat', t: 'Teminat: 1. derece ipotek, ekspertiz raporu ekli', s: false }] },
        { id: 'havale', ad: 'Müşteri talimatı (havale)', alan: [
          { k: 'iban2', t: 'Alıcı IBAN: TR12 0001 2009 4420 0058 1234', s: true, bul: 'IBAN 26 karakter değil (24); hatalı ya da eksik hesap numarası, talimat işleme alınmamalıydı.' },
          { k: 'ad', t: 'Alıcı: Deniz Kaya', s: false },
          { k: 'tarih2', t: 'Talimat tarihi: 15.09.2026 · işlem tarihi: 15.09.2026', s: false },
          { k: 'kimlik', t: 'Kimlik: T.C. kimlik kartı görüldü, fotokopi ekli', s: false }] }
      ];
      var top = 4, bulunan = 0, yanlis = 0, gecmis = [];
      var ciz = sahneAc(api, 640, 300, 320, 60);
      var s = 28, g = '<rect width="640" height="300" fill="#F4EEE4"/>' + duz(-2, -2, 0, 12, 9, '#EFE6D6', { s: s, st: '#0D1838' }) + kutu(0, 0, 0, 6, 3, 1, '#5A4A3A', { s: s });
      [0, 1, 2].forEach(function (i) { g += '<g class="kagit" style="--d:' + (i * 0.15) + 's">' + kutu(0.4 + i * 1.9, 0.5, 1, 1.5, 2, 0.04, '#FFFDF8', { s: s }) + '</g>'; });
      g += '<g class="buyutec">' + C.silindir(4.2, 2.6, 1.05, 0.5, 0.06, '#BFE3FF', { s: s }) + '</g>' + insan(2.8, 4.2, '#0D1838', { s: s, ek: '<rect x="-10" y="-30" width="8" height="12" fill="#FFFDF8" stroke="#0D1838"/>' });
      ciz(g);
      api.el.innerHTML = '<div class="bulgu-say"><b data-bs>0</b>/' + top + ' bulgu · <span data-ys>0</span> yanlış alarm</div>' +
        '<div class="belgeler">' + B.map(function (b) { return '<div class="belge"><div class="b-bas"><b>' + X(b.ad) + '</b><span class="mono">MAVİ LİMAN BANK</span></div>' + b.alan.map(function (a) { return '<button type="button" class="b-alan" data-b="' + b.id + '.' + a.k + '">' + X(a.t) + '</button>'; }).join('') + '</div>'; }).join('') + '</div>' +
        '<div class="dug"><button type="button" class="btn" data-rapor>Teftiş raporunu kapat</button></div><div class="geri-b" data-g></div>';
      var bul = function (id) { var p = id.split('.'); var b = B.filter(function (x) { return x.id === p[0]; })[0]; return b.alan.filter(function (a) { return a.k === p[1]; })[0]; };
      api.el.querySelector('.belgeler').addEventListener('click', function (e) {
        var b = e.target.closest('[data-b]'); if (!b || b.disabled) return; var a = bul(b.getAttribute('data-b')); b.disabled = true;
        if (a.s) { bulunan++; b.classList.add('bulgu'); b.insertAdjacentHTML('beforeend', '<span class="damga-k">BULGU</span><small class="b-acik">' + X(a.bul) + '</small>'); gecmis.push([true, a.bul]); api.hesi('İyi yakaladın. ' + a.bul, 'BULGU'); }
        else { yanlis++; b.classList.add('temiz'); api.hesi('Bu alan usule uygun. Yanlış alarmlar müfettişin güvenilirliğini düşürür.', 'TEMİZ'); }
        api.el.querySelector('[data-bs]').textContent = bulunan; api.el.querySelector('[data-ys]').textContent = yanlis;
        if (bulunan === top) rapor();
      });
      var rapor = function () {
        B.forEach(function (b) { b.alan.forEach(function (a) { if (a.s && !api.el.querySelector('[data-b="' + b.id + '.' + a.k + '"].bulgu')) gecmis.push([false, 'Kaçan bulgu: ' + a.bul]); }); });
        api.bitir(Math.max(0, bulunan / top * 100 - yanlis * 8), 'Teftiş raporu', gecmis, 'Teftişte bulgu; ölçüt (mevzuat ya da talimat), tespit, etki ve öneri olarak yazılır. Yetki aşımı ve belge tutarsızlığı en sık raporlanan bulgulardandır.');
      };
      api.el.querySelector('[data-rapor]').addEventListener('click', rapor);
      return { ctx: function () { return { rows: [['Bulunan', bulunan + '/' + top]], about: 'teftişte belge incelemesi' }; } };
    }
  };
  KL.gorev('banka', teftis);
})();
