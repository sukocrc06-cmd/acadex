/* ==========================================================================
   ACADEX FİNANS · KARİYER KULESİ · Kat 3: Holding finans koordinatörlüğü (labs/kule/kl-holding.js), 06.12.2026
   Mesailer: grup (grup şeması: bağlı ortaklık / iştirak / iş ortaklığı / finansal yatırım, etkin pay)
             konsol (konsolidasyon: şerefiye, kontrol gücü olmayan paylar, grup içi eliminasyon)
             sermaye (sermaye tahsisi: NBD, bütçe kısıtı) · kur (kur riski: net pozisyon, forward, opsiyon)
             yk (yönetim kurulu sunumu: konsolide göstergeler)
   Standart adları TFRS 10/11, TMS 28, TFRS 9. Şirketler ve tutarlar kurgusaldır.
   ========================================================================== */
(function () {
  'use strict';
  var KL = window.KL, C = KL.core, X = C.X, nf = C.nf, tl = C.tl;
  var iso = C.iso, kutu = C.kutu, duz = C.duz, insan = C.insan;
  var sahneAc = function (api, en, boy, ox, oy) { C.ISO.ox = ox; C.ISO.oy = oy; return function (ic) { api.sahne.innerHTML = '<svg viewBox="0 0 ' + en + ' ' + boy + '" class="sahne-svg">' + ic + '</svg>'; return api.sahne.querySelector('svg'); }; };
  var adimlar = function (L, i) { return '<ol class="adimlar">' + L.map(function (t, j) { return '<li class="' + (j < i ? 'ok' : j === i ? 'on' : '') + '">' + X(t) + '</li>'; }).join('') + '</ol>'; };
  var mn = function (v, n) { return nf(v, n == null ? 1 : n) + ' mn ₺'; };

  /* ======================= GRUP ŞEMASI ======================= */
  var TUR = { bagli: ['Bağlı ortaklık', 'tam konsolidasyon (TFRS 10)', '#6B4FB3'], istirak: ['İştirak', 'özkaynak yöntemi (TMS 28)', '#2F6FB0'], is: ['İş ortaklığı', 'özkaynak yöntemi (TFRS 11)', '#1F8A7A'], fin: ['Finansal yatırım', 'gerçeğe uygun değer (TFRS 9)', '#B9821F'] };
  var grup = {
    k: 'grup', ad: 'Grup şeması', kisa: 'Holdingin şirketlerini kontrol ve etki derecesine göre sınıfla; dolaylı sahiplikte etkin payı hesapla.', sure: '~7 dk', xp: 1.3, ekran: '%60',
    sinav: ['SMMM staj', 'Holding finans', 'Denetim'],
    giris: 'Kontrol (çoğunlukla oyların yarısından fazlası) varsa <b>bağlı ortaklık</b>; önemli etki (genelde %20–50) varsa <b>iştirak</b>; bir ortakla sözleşmeye dayalı ortak kontrol varsa <b>iş ortaklığı</b>; daha azı <b>finansal yatırımdır</b>. Kontrol ettiğin şirketin oyları da senin oyundur; ama <b>etkin pay</b> oranlar çarpılarak bulunur.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1.3, 0.85, '#3B2F63', { s: s }) + kutu(x + 0.3, y + 0.3, 0.85, 1.4, 0.8, 0.05, '#FFFDF8', { s: s }) + C.silindir(x + 1.9, y + 0.7, 0.85, 0.2, 0.5, '#BBA9EE', { s: s }); },
    sorular: ['Kontrol ile önemli etki farkı ne?', 'Etkin pay nasıl hesaplanır?'],
    kur: function (api) {
      var a = C.sec([55, 60, 70]), c1 = C.sec([10, 15]), c2 = 51 - c1 + C.sec([0, 4]), f = C.sec([60, 70, 80]);
      var S = [
        { id: 'A', ad: 'Liman Enerji A.Ş.', p: [['H', a]], dogru: 'bagli', yer: [2, 4] },
        { id: 'B', ad: 'Ege Gıda A.Ş.', p: [['H', C.sec([25, 35, 40])]], dogru: 'istirak', yer: [6, 4] },
        { id: 'Cc', ad: 'Kuzey Lojistik A.Ş.', p: [['H', c1], ['A', c2]], dogru: 'bagli', yer: [4, 8], not: 'Holding ' + c1 + '% + kontrol ettiği Liman Enerji ' + c2 + '% = %' + (c1 + c2) + ' oy: kontrol var.' },
        { id: 'D', ad: 'Mavi-Atlas Liman İşletmesi', p: [['H', 50]], dogru: 'is', yer: [8, 8], not: 'Atlas Group ile %50-%50 ve kararlar oybirliğiyle: ortak kontrol.' },
        { id: 'E', ad: 'Teknoloji fonu payı', p: [['H', C.sec([8, 12, 15])]], dogru: 'fin', yer: [10, 4] },
        { id: 'F', ad: 'Liman Enerji Dağıtım', p: [['A', f]], dogru: 'bagli', yer: [0, 8], not: 'Holding kontrol ettiği Liman Enerji üzerinden kontrol eder (dolaylı bağlı ortaklık).' }
      ];
      var etkinF = a * f / 100, etkinC = c1 + a * c2 / 100;
      var ciz = sahneAc(api, 640, 340, 330, 44), cevap = {};
      var sema = function () {
        var s = 25, g = '<rect width="640" height="340" fill="#F1EDF9"/>' + duz(-2, -1, 0, 15, 11, '#ECE8F4', { s: s, st: '#0D1838', sw: 1 });
        var poz = { H: [5, 0] }; S.forEach(function (x) { poz[x.id] = x.yer; });
        S.forEach(function (x) { x.p.forEach(function (q) { var p1 = iso(poz[q[0]][0] + 0.7, poz[q[0]][1] + 0.7, 1, s), p2 = iso(x.yer[0] + 0.7, x.yer[1] + 0.7, 1, s); g += '<path class="bag" d="M' + p1[0] + ' ' + p1[1] + 'L' + p2[0] + ' ' + p2[1] + '" stroke="' + (cevap[x.id] ? TUR[cevap[x.id]][2] : '#6A7593') + '" stroke-width="2.5" stroke-dasharray="' + (q[0] === 'H' ? '0' : '6 4') + '"/><g transform="translate(' + ((p1[0] + p2[0]) / 2) + ' ' + ((p1[1] + p2[1]) / 2) + ')"><rect x="-17" y="-10" width="34" height="18" rx="5" fill="#fff" stroke="#0D1838"/><text y="3" text-anchor="middle" font-family="JetBrains Mono" font-size="10.5" fill="#0D1838">%' + q[1] + '</text></g>'; }); });
        g += '<g class="dugum h">' + kutu(5, 0, 0, 1.4, 1.4, 2.6, '#3B2F63', { s: s, sol: '#55478A', sag: '#2C2350' }) + '</g>';
        var ht = iso(5.7, 1.4, 3, s); g += '<text x="' + ht[0] + '" y="' + (ht[1] - 4) + '" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="11" fill="#3B2F63">MAVİ LİMAN HOLDİNG</text>';
        S.forEach(function (x, i) { var c = cevap[x.id] ? TUR[cevap[x.id]][2] : '#C9C3D9'; g += '<g class="dugum" style="--d:' + (i * 0.08) + 's" data-dg="' + x.id + '">' + kutu(x.yer[0], x.yer[1], 0, 1.4, 1.4, 1.2, c, { s: s }) + '</g>'; var t = iso(x.yer[0] + 0.7, x.yer[1] + 1.4, 0, s); g += '<text x="' + t[0] + '" y="' + (t[1] + 14) + '" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="10" fill="#0D1838">' + X(x.ad) + '</text>'; });
        ciz(g);
      };
      sema();
      api.el.innerHTML = '<div class="kart"><p class="k">1 · Her şirketi sınıfla</p>' + S.map(function (x) {
        return '<div class="sinif" data-sn="' + x.id + '"><div class="sn-bas"><b>' + X(x.ad) + '</b><small class="mono">' + x.p.map(function (q) { return (q[0] === 'H' ? 'Holding' : 'Liman Enerji') + ' %' + q[1]; }).join(' + ') + (x.id === 'D' ? ' · ortak: Atlas Group %50, oybirliği' : '') + '</small></div><div class="secim kucuk">' + Object.keys(TUR).map(function (k) { return '<button type="button" data-tur="' + k + '">' + TUR[k][0] + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>' +
        '<div class="kart"><p class="k">2 · Etkin (ekonomik) pay</p><label class="alan"><span>Holdingin Liman Enerji Dağıtım\'daki etkin payı (%)</span><input inputmode="decimal" data-ef></label><label class="alan"><span>Holdingin Kuzey Lojistik\'teki etkin payı (%)</span><input inputmode="decimal" data-ec></label><div class="dug"><button type="button" class="btn" data-tamam>Şemayı onayla</button></div></div>';
      api.el.addEventListener('click', function (e) { var b = e.target.closest('[data-tur]'); if (!b) return; var sn = b.closest('[data-sn]'); cevap[sn.getAttribute('data-sn')] = b.getAttribute('data-tur'); sn.querySelectorAll('[data-tur]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); sema(); });
      api.el.querySelector('[data-tamam]').addEventListener('click', function () {
        var d = 0, it = [];
        S.forEach(function (x) { var ok = cevap[x.id] === x.dogru; if (ok) d++; it.push([ok, X(x.ad) + ': ' + TUR[x.dogru][0] + ' → ' + TUR[x.dogru][1] + (x.not ? '. ' + X(x.not) : '')]); });
        var ef = C.sayi(api.el.querySelector('[data-ef]').value), ec = C.sayi(api.el.querySelector('[data-ec]').value), eo1 = C.yakin(ef, etkinF, 0.2), eo2 = C.yakin(ec, etkinC, 0.2);
        it.push([eo1, 'Dağıtım etkin payı: %' + a + ' × %' + f + ' = %' + nf(etkinF, 1) + ' (kontrol var ama ekonomik pay %' + nf(etkinF, 1) + '; kalan kısım kontrol gücü olmayan paylardır)']);
        it.push([eo2, 'Kuzey Lojistik etkin payı: %' + c1 + ' + %' + a + ' × %' + c2 + ' = %' + nf(etkinC, 1)]);
        S.forEach(function (x) { if (!cevap[x.id]) cevap[x.id] = x.dogru; }); sema();
        api.bitir(d / S.length * 70 + eo1 * 15 + eo2 * 15, 'Grup şeması', it, 'Kontrol "oyla", etkin pay "parayla" ölçülür. Bir şirkette %42 ekonomik payın olsa da kontrol ediyorsan tamamını konsolide edersin; ortakların payı ayrı gösterilir.');
      });
      return { ctx: function () { return { rows: S.map(function (x) { return [x.ad, x.p.map(function (q) { return q[0] + ' %' + q[1]; }).join('+')]; }), about: 'grup şemasını sınıflıyor' }; } };
    }
  };
  KL.gorev('holding', grup);

  /* ======================= KONSOLİDASYON ======================= */
  var konsol = {
    k: 'konsol', ad: 'Konsolidasyon', kisa: 'Ana ortaklık ile bağlı ortaklığın bilançosunu birleştir: yatırımı ele, şerefiyeyi ve azınlık payını bul, grup içi borcu sil.', sure: '~9 dk', xp: 1.5, ekran: 'TFRS10',
    sinav: ['SMMM staj', 'YMM', 'Denetim'],
    giris: 'Konsolidasyonda kalemler satır satır toplanır, sonra çift saymalar silinir: (1) ana ortaklığın "bağlı ortaklık yatırımı" ile bağlı ortaklığın özkaynağı elenir, aradaki fark <b>şerefiye</b>; (2) ortağın payı <b>kontrol gücü olmayan paylar</b> olarak gösterilir; (3) grup içi alacak-borç silinir.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1.3, 0.85, '#3B2F63', { s: s }) + kutu(x + 0.2, y + 0.3, 0.85, 0.9, 0.7, 0.05, '#FFFDF8', { s: s }) + kutu(x + 1.2, y + 0.3, 0.85, 0.9, 0.7, 0.05, '#FFFDF8', { s: s }); },
    sorular: ['Şerefiye neden oluşur?', 'Grup içi borç neden silinir?'],
    kur: function (api) {
      var pay = C.sec([0.6, 0.7, 0.8]), oz = C.yuvarla(C.rnd(80, 160), 5), bedel = C.yuvarla(oz * pay * C.rnd(1.15, 1.45), 1), gi = C.yuvarla(C.rnd(8, 25), 1);
      var H = { nakit: 60, alacak: 90, gialacak: gi, yat: bedel, duran: 300, borc: 160, uzun: 140 }; H.oz = H.nakit + H.alacak + H.gialacak + H.yat + H.duran - H.borc - H.uzun;
      var B = { nakit: 25, alacak: 70, borc: 40, giborc: gi, uzun: 50, oz: oz }; B.duran = oz + B.borc + B.giborc + B.uzun - B.nakit - B.alacak;
      var seref = bedel - pay * oz, kgop = (1 - pay) * oz;
      var top = { nakit: H.nakit + B.nakit, alacak: H.alacak + B.alacak, duran: H.duran + B.duran };
      var konsAktif = top.nakit + top.alacak + top.duran + seref + H.gialacak - gi;
      var ciz = sahneAc(api, 640, 300, 0, 0);
      var sutunlar = function (asama) {
        var g = '<rect width="640" height="300" fill="#F1EDF9"/>', sk = 225 / Math.max(konsAktif, H.nakit + H.alacak + H.gialacak + H.yat + H.duran), taban = 262;
        var blok = function (x, L, w) { var y = taban, h = ''; L.forEach(function (p) { var hh = p[1] * sk; y -= hh; h += '<g class="blk' + (p[3] ? ' ' + p[3] : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="' + p[2] + '" stroke="#0D1838" stroke-width="1.2"/>' + (hh > 13 ? '<text x="' + (x + w / 2) + '" y="' + (y + hh / 2 + 4) + '" text-anchor="middle" font-family="JetBrains Mono" font-size="9.5" fill="#fff">' + X(p[0]) + ' ' + nf(p[1]) + '</text>' : '') + '</g>'; }); return h; };
        var HA = [['nakit', H.nakit, '#2F6FB0'], ['alacak', H.alacak, '#5E9BD1'], ['GI alacak', H.gialacak, '#C8553D', asama >= 3 ? 'sil' : ''], ['yatırım', H.yat, '#6B4FB3', asama >= 1 ? 'sil' : ''], ['duran', H.duran, '#1F8A7A']];
        var BA = [['nakit', B.nakit, '#2F6FB0'], ['alacak', B.alacak, '#5E9BD1'], ['duran', B.duran, '#1F8A7A']];
        if (asama < 4) {
          var dx = asama >= 1 ? 40 : 0;
          g += '<g class="kol-h" style="transform:translateX(' + dx + 'px)">' + blok(110, HA, 110) + '<text x="165" y="282" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="12" fill="#3B2F63">Holding · aktif</text></g>';
          g += '<g class="kol-b" style="transform:translateX(' + (-dx) + 'px)">' + blok(420, BA, 110) + '<text x="475" y="282" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="12" fill="#3B2F63">Bağlı ortaklık · aktif</text></g>';
          if (asama >= 2) g += '<g class="seref-k">' + '<rect x="285" y="' + (taban - seref * sk) + '" width="70" height="' + (seref * sk) + '" fill="#F2C230" stroke="#0D1838"/><text x="320" y="' + (taban - seref * sk - 6) + '" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="#0D1838">şerefiye ' + nf(seref, 1) + '</text></g>';
        } else {
          var K = [['nakit', top.nakit, '#2F6FB0'], ['alacak', top.alacak, '#5E9BD1'], ['duran', top.duran, '#1F8A7A'], ['şerefiye', seref, '#F2C230']];
          g += '<g class="kons">' + blok(250, K, 140) + '<text x="320" y="282" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="12" fill="#3B2F63">Konsolide aktif · ' + nf(konsAktif, 1) + ' mn ₺</text></g>';
        }
        ciz(g);
      };
      sutunlar(0);
      var row = function (ad, h, b) { return '<tr><td>' + ad + '</td><td class="mono">' + (h == null ? '' : nf(h)) + '</td><td class="mono">' + (b == null ? '' : nf(b)) + '</td></tr>'; };
      api.el.innerHTML = '<div class="kart"><p class="k">Holding, Kuzey Lojistik\'in %' + Math.round(pay * 100) + '\'ini ' + mn(bedel, 0) + ' ödeyerek aldı (bugün, edinim tarihi; gerçeğe uygun değer = defter değeri)</p><table class="mini-tab"><tr><th>mn ₺</th><th>Holding</th><th>Kuzey Lojistik</th></tr>' +
        row('Nakit', H.nakit, B.nakit) + row('Ticari alacaklar', H.alacak, B.alacak) + row('Grup içi alacak (Kuzey\'den)', H.gialacak, null) + row('Bağlı ortaklık yatırımı', H.yat, null) + row('Duran varlıklar', H.duran, B.duran) +
        row('Kısa vadeli borçlar', H.borc, B.borc) + row('Grup içi borç (Holding\'e)', null, B.giborc) + row('Uzun vadeli borçlar', H.uzun, B.uzun) + row('<b>Özkaynak</b>', H.oz, B.oz) + '</table></div>' +
        '<div class="kart" data-adimlar>' + adimlar(['Yatırımı ele', 'Şerefiye', 'Azınlık payı', 'Grup içi', 'Konsolide'], 0) +
        '<label class="alan"><span>1 · Şerefiye = bedel − (pay × özkaynak)</span><input inputmode="decimal" data-s></label>' +
        '<label class="alan"><span>2 · Kontrol gücü olmayan paylar = (1 − pay) × özkaynak</span><input inputmode="decimal" data-k></label>' +
        '<label class="alan"><span>3 · Silinecek grup içi alacak/borç</span><input inputmode="decimal" data-g></label>' +
        '<label class="alan"><span>4 · Konsolide toplam aktif</span><input inputmode="decimal" data-t></label><div class="dug"><button type="button" class="btn" data-birlestir>Bilançoları birleştir</button></div></div>';
      api.el.querySelector('[data-birlestir]').addEventListener('click', function () {
        var v = ['s', 'k', 'g', 't'].map(function (k) { return C.sayi(api.el.querySelector('[data-' + k + ']').value); });
        var ok = [C.yakin(v[0], seref, 0.15), C.yakin(v[1], kgop, 0.15), C.yakin(v[2], gi, 0.15), C.yakin(v[3], konsAktif, 0.3)];
        this.disabled = true; var as = 0;
        var ilerle = function () { as++; sutunlar(as); if (as < 4) setTimeout(ilerle, C.RM ? 0 : 750); else bitir(); };
        setTimeout(ilerle, 200);
        var bitir = function () {
          api.bitir(ok[0] * 30 + ok[1] * 25 + ok[2] * 20 + ok[3] * 25, 'Konsolidasyon · Kuzey Lojistik', [
            [ok[0], 'Şerefiye: ' + nf(bedel) + ' − ' + nf(pay, 1) + ' × ' + nf(oz) + ' = ' + mn(seref)],
            [ok[1], 'Kontrol gücü olmayan paylar: ' + nf(1 - pay, 1) + ' × ' + nf(oz) + ' = ' + mn(kgop) + ' (özkaynakta ayrı satır)'],
            [ok[2], 'Grup içi alacak/borç ' + mn(gi, 0) + ' iki taraftan silinir: grup kendine borçlu olamaz.'],
            [ok[3], 'Konsolide aktif: nakit ' + nf(top.nakit) + ' + alacak ' + nf(top.alacak) + ' + duran ' + nf(top.duran) + ' + şerefiye ' + nf(seref, 1) + ' = ' + mn(konsAktif)]],
            'Yatırım hesabı ile bağlı ortaklığın özkaynağı aynı serveti iki kez gösterir; konsolidasyon bu çift sayımı siler. Holding finans ekiplerinin her çeyrek yaptığı iş budur.');
        };
      });
      return { ctx: function () { return { rows: [['Pay', '%' + Math.round(pay * 100)], ['Bedel', mn(bedel, 0)], ['Bağlı ortaklık özkaynağı', mn(oz, 0)]], about: 'konsolidasyon yapıyor' }; } };
    }
  };
  KL.gorev('holding', konsol);

  /* ======================= SERMAYE TAHSİSİ ======================= */
  var nbd = function (I, cf, r) { return cf.reduce(function (a, c, t) { return a + c / Math.pow(1 + r, t + 1); }, -I); };
  KL.calc.nbd = nbd;
  KL.calc.forward = function (spot, iTL, iUSD, gun) { return spot * (1 + iTL * gun / 360) / (1 + iUSD * gun / 360); };
  var sermaye = {
    k: 'sermaye', ad: 'Sermaye tahsisi', kisa: 'Grup şirketlerinden gelen beş projeyi değerle, bütçeyi en çok değer yaratacak şekilde dağıt.', sure: '~8 dk', xp: 1.4, ekran: 'NBD',
    sinav: ['İşletme', 'İktisat', 'SPK D3', 'Banka MT'],
    giris: 'Her şirket kendi projesini en iyi sanar. Holding finansı projeleri aynı ölçüyle karşılaştırır: <b>net bugünkü değer</b> (NBD), her sektörün kendi risk primli iskonto oranıyla. Bütçe kısıtlı olduğunda toplam NBD\'yi en yükseğe çıkaran seti seçersin; en büyük tek projeyi değil.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1.2, 0.85, '#3B2F63', { s: s }) + C.silindir(x + 0.6, y + 0.6, 0.85, 0.3, 0.7, '#F2C230', { s: s }) + C.silindir(x + 1.4, y + 0.6, 0.85, 0.3, 0.45, '#F2C230', { s: s }); },
    sorular: ['NBD neden geri ödeme süresinden iyi?', 'Neden her şirkete farklı iskonto oranı?'],
    kur: function (api) {
      var P = [
        { id: 'p1', ad: 'Güneş santrali', sir: 'Liman Enerji', r: 0.30, I: 60 }, { id: 'p2', ad: 'Soğuk hava deposu', sir: 'Ege Gıda', r: 0.34, I: 35 },
        { id: 'p3', ad: 'Elektrikli kamyon filosu', sir: 'Kuzey Lojistik', r: 0.36, I: 45 }, { id: 'p4', ad: 'Mobil uygulama', sir: 'Mavi Dijital', r: 0.42, I: 20 }, { id: 'p5', ad: 'Yeni şube ağı', sir: 'Mavi Perakende', r: 0.38, I: 40 }
      ];
      P.forEach(function (p) { var k = C.rnd(0.85, 1.5); p.cf = [0, 1, 2, 3, 4].map(function (t) { return Math.round(p.I * k * [0.3, 0.42, 0.48, 0.5, 0.5][t] * C.rnd(0.9, 1.1)); }); p.n = nbd(p.I, p.cf, p.r); });
      var butce = Math.round(P.reduce(function (a, p) { return a + p.I; }, 0) * 0.55 / 5) * 5;
      var en = { v: -1e9, set: [] }; for (var m = 0; m < 32; m++) { var ii = 0, v = 0, set = []; P.forEach(function (p, i) { if (m & (1 << i)) { ii += p.I; v += p.n; set.push(p.id); } }); if (ii <= butce && v > en.v) en = { v: v, set: set }; }
      var hedef = P[C.tam(0, 4)], secili = {};
      var ciz = sahneAc(api, 640, 300, 330, 92);
      var sahne = function (akit) {
        var s = 22, g = '<rect width="640" height="300" fill="#F1EDF9"/>' + duz(-6, -2, 0, 18, 12, '#ECE8F4', { s: s, st: '#0D1838', sw: 1 });
        g += kutu(-0.5, -0.5, 0, 2.4, 2.4, 3, '#3B2F63', { s: s, sol: '#55478A', sag: '#2C2350' }) + '<g class="kasa-h">' + C.silindir(0.7, 0.7, 3, 0.7, 0.4, '#F2C230', { s: s }) + '</g>';
        P.forEach(function (p, i) { var x = -4 + i * 2.6, y = 7; var on = secili[p.id]; g += '<g class="pj' + (on ? ' on' : '') + '">' + kutu(x, y, 0, 1.6, 1.6, on ? 1.6 : 0.9, on ? '#6B4FB3' : '#C9C3D9', { s: s }) + '</g>'; var t = iso(x + 0.8, y + 1.6, 0, s); g += '<text x="' + t[0] + '" y="' + (t[1] + 14) + '" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="9.5" fill="#0D1838">' + X(p.sir) + '</text>'; if (on && akit) { var a = iso(0.7, 0.7, 3.4, s), b = iso(x + 0.8, y + 0.8, 1.8, s); g += '<circle class="jeton" r="6" fill="#F2C230" stroke="#0D1838"><animateMotion dur="0.9s" repeatCount="1" fill="freeze" path="M' + a[0] + ' ' + a[1] + ' Q' + ((a[0] + b[0]) / 2) + ' ' + (Math.min(a[1], b[1]) - 60) + ' ' + b[0] + ' ' + b[1] + '"/></circle>'; } });
        ciz(g);
      };
      sahne();
      api.el.innerHTML = '<div class="kart"><table class="mini-tab"><tr><th>Proje</th><th>Yatırım</th><th>1. yıl</th><th>2</th><th>3</th><th>4</th><th>5</th><th>İsk.</th><th>NBD</th></tr>' + P.map(function (p) { return '<tr' + (p === hedef ? ' class="vurgu"' : '') + '><td><b>' + X(p.ad) + '</b><small> · ' + X(p.sir) + '</small></td><td class="mono">' + p.I + '</td>' + p.cf.map(function (c) { return '<td class="mono">' + c + '</td>'; }).join('') + '<td class="mono">%' + Math.round(p.r * 100) + '</td><td class="mono" data-nbd="' + p.id + '">' + (p === hedef ? '?' : nf(p.n, 1)) + '</td></tr>'; }).join('') + '</table><small>mn ₺ · nakit akışları yıl sonunda · bütçe: <b>' + butce + ' mn ₺</b></small></div>' +
        '<div class="kart"><label class="alan"><span>1 · Vurgulu projenin (' + X(hedef.ad) + ') NBD\'si (mn ₺, 1 ondalık)</span><input inputmode="decimal" data-n></label><div class="dug"><button type="button" class="btn" data-n1>Analist raporunu tamamla</button></div><div class="geri-b" data-g></div></div>';
      api.el.querySelector('[data-n1]').addEventListener('click', function () {
        var v = C.sayi(api.el.querySelector('[data-n]').value), ok = C.yakin(v, hedef.n, 0.2); this.disabled = true;
        api.el.querySelector('[data-nbd="' + hedef.id + '"]').textContent = nf(hedef.n, 1);
        var g = api.el.querySelector('[data-g]'); g.className = 'geri-b ' + (ok ? 'ok' : 'no'); g.innerHTML = (ok ? '<b>Doğru.</b> ' : '<b>Doğrusu ' + mn(hedef.n) + '.</b> ') + '−' + hedef.I + ' + Σ CF<sub>t</sub> / (1+' + nf(hedef.r, 2) + ')<sup>t</sup>';
        var d = document.createElement('div'); d.className = 'kart';
        d.innerHTML = '<p class="k">2 · Bütçeyi dağıt (' + butce + ' mn ₺)</p><div class="aletler">' + P.map(function (p) { return '<label class="alet"><input type="checkbox" data-pj="' + p.id + '"><span><b>' + X(p.ad) + '</b><small>' + X(p.sir) + ' · yatırım ' + p.I + ' · NBD ' + nf(p.n, 1) + ' · KE ' + nf((p.n + p.I) / p.I, 2) + '</small></span></label>'; }).join('') + '</div><div class="ozet"><span>Kullanılan <b class="mono" data-kul>0</b> / ' + butce + '</span><span>Toplam NBD <b class="mono" data-top>0</b></span></div><div class="dug"><button type="button" class="btn" data-onay>Yönetim kuruluna öner</button></div>';
        api.el.appendChild(d);
        d.addEventListener('change', function (e) { var c = e.target.closest('[data-pj]'); if (!c) return; secili[c.getAttribute('data-pj')] = c.checked; c.closest('.alet').classList.toggle('on', c.checked); var I = 0, N = 0; P.forEach(function (p) { if (secili[p.id]) { I += p.I; N += p.n; } }); var ku = d.querySelector('[data-kul]'); ku.textContent = I; ku.classList.toggle('kirmizi', I > butce); d.querySelector('[data-top]').textContent = nf(N, 1); sahne(c.checked); });
        d.querySelector('[data-onay]').addEventListener('click', function () {
          var I = 0, N = 0, set = []; P.forEach(function (p) { if (secili[p.id]) { I += p.I; N += p.n; set.push(p.id); } });
          if (I > butce) { api.hesi('Bütçeyi aştın: ' + I + ' > ' + butce + '. Bir projeyi çıkar.'); return; }
          var oran = en.v > 0 ? N / en.v : 0, negatif = set.some(function (id) { return P.filter(function (p) { return p.id === id; })[0].n < 0; });
          api.bitir((ok ? 30 : 0) + (oran >= 0.999 ? 70 : oran >= 0.9 ? 55 : oran >= 0.75 ? 40 : 20) - (negatif ? 15 : 0), 'Sermaye tahsisi', [[ok, X(hedef.ad) + ' NBD ' + mn(hedef.n)], [oran >= 0.999, 'Senin setin: NBD ' + mn(N) + ' · en iyi set (' + en.set.map(function (id) { return P.filter(function (p) { return p.id === id; })[0].ad; }).join(', ') + '): ' + mn(en.v)], [!negatif, negatif ? 'NBD\'si negatif bir proje seçtin: değer yok eder.' : 'Negatif NBD\'li proje yok.']], 'Bütçe kısıtında karlılık endeksi (KE = bugünkü değer / yatırım) iyi bir ilk sıralamadır ama son karar toplam NBD\'ye göre verilir. Her şirketin iskonto oranı kendi riskini yansıtır.');
        });
      });
      return { ctx: function () { return { rows: P.map(function (p) { return [p.ad, 'I ' + p.I + ' · r %' + Math.round(p.r * 100)]; }), about: 'sermaye tahsisi yapıyor, bütçe ' + butce + ' mn' }; } };
    }
  };
  KL.gorev('holding', sermaye);

  /* ======================= KUR RİSKİ ======================= */
  var kur = {
    k: 'kur', ad: 'Kur riski', kisa: 'İhracatçı ve ithalatçı şirketlerin döviz pozisyonunu netle, forward kuru hesapla, korunma stratejisini seç ve senaryolarda sına.', sure: '~8 dk', xp: 1.4, ekran: 'USD',
    sinav: ['Uluslararası ticaret', 'SPK Türev', 'Banka MT'],
    giris: 'Grubun bir şirketi 90 gün sonra dolar tahsil edecek, diğeri dolar ödeyecek. Önce grup içinde <b>doğal korunma</b>: pozisyonları netle. Kalan net pozisyonu forward ile sabitleyebilirsin. Faiz paritesi: <b>F = S × (1 + i<sub>TL</sub>·g/360) / (1 + i<sub>USD</sub>·g/360)</b>.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.4, 1.2, 0.85, '#3B2F63', { s: s }) + kutu(x + 0.3, y + 0.2, 0.85, 1.8, 0.15, 0.7, '#0D2440', { s: s }); },
    sorular: ['Forward kur neden spottan yüksek?', 'Opsiyon ile forward farkı ne?'],
    kur: function (api) {
      var spot = C.sec([41.6, 42.0, 42.4]), iTL = C.sec([0.34, 0.36, 0.38]), iUSD = 0.05, gun = 90, alacak = C.sec([6, 7, 8]), borc = C.sec([3, 4, 5]), net = alacak - borc;
      var F = KL.calc.forward(spot, iTL, iUSD, gun), prim = +(spot * 0.025).toFixed(2), K = +(F).toFixed(2);
      var SEN = [{ ad: 'TL değer kazanır', k: +(spot * 0.94).toFixed(2) }, { ad: 'Beklenen yol', k: +(F * 1.005).toFixed(2) }, { ad: 'TL sert değer kaybeder', k: +(spot * 1.18).toFixed(2) }];
      var sonuc = function (str, Sk) {
        var acik = net * Sk;
        if (str === 'yok') return acik;
        if (str === 'fnet') return net * F;
        if (str === 'ftum') return alacak * F - borc * Sk;
        if (str === 'put') return net * Math.max(Sk, K) - net * prim;
        return acik;
      };
      var STR = { yok: 'Korunma yok', fnet: 'Net pozisyon kadar forward sat (' + net + ' mn $)', ftum: 'Alacağın tamamını forward sat (' + alacak + ' mn $)', put: 'Net pozisyon kadar satım opsiyonu al (K=' + nf(K, 2) + ', prim ' + nf(prim, 2) + ' ₺/$)' };
      var ciz = sahneAc(api, 640, 300, 0, 0);
      var grafik = function (yol) {
        var g = '<rect width="640" height="300" fill="#0F1E3A"/>', x0 = 50, x1 = 600, y = function (k) { return 250 - (k - spot * 0.88) / (spot * 0.4) * 200; };
        g += '<path d="M' + x0 + ' 250H' + x1 + '" stroke="#3A4A72"/><text x="' + x0 + '" y="272" font-family="JetBrains Mono" font-size="10" fill="#9FB8D3">bugün</text><text x="' + (x1 - 40) + '" y="272" font-family="JetBrains Mono" font-size="10" fill="#9FB8D3">90. gün</text>';
        g += '<path d="M' + x0 + ' ' + y(F) + 'H' + x1 + '" stroke="#F2C230" stroke-dasharray="6 5"/><text x="' + (x1 - 4) + '" y="' + (y(F) - 6) + '" text-anchor="end" font-family="JetBrains Mono" font-size="10" fill="#F2C230">forward ' + nf(F, 2) + '</text>';
        (yol || []).forEach(function (sn, j) {
          var p = 'M' + x0 + ' ' + y(spot), n = 30; for (var i = 1; i <= n; i++) { var u = i / n, k = spot + (sn.k - spot) * u + Math.sin(i * (j + 2.3)) * spot * 0.01 * (1 - u); p += 'L' + (x0 + (x1 - x0) * u) + ' ' + y(k); }
          g += '<path class="kur-yol" style="--d:' + (j * 0.3) + 's" d="' + p + '" stroke="' + ['#7FE0C2', '#9FD0FF', '#F08A7A'][j] + '" stroke-width="2.5" fill="none" pathLength="1"/><text x="' + (x1 + 4) + '" y="' + (y(sn.k) + 4) + '" font-family="JetBrains Mono" font-size="10" fill="' + ['#7FE0C2', '#9FD0FF', '#F08A7A'][j] + '">' + nf(sn.k, 2) + '</text>';
        });
        g += '<circle cx="' + x0 + '" cy="' + y(spot) + '" r="5" fill="#fff"/><text x="' + (x0 + 8) + '" y="' + (y(spot) - 8) + '" font-family="JetBrains Mono" font-size="10" fill="#fff">spot ' + nf(spot, 2) + '</text>';
        ciz(g);
      };
      grafik();
      api.el.innerHTML = '<div class="kart"><dl class="dl"><dt>Kuzey İhracat: 90 gün sonra tahsilat</dt><dd class="mono yesil">+' + alacak + ' mn $</dd><dt>Liman Enerji: 90 gün sonra ithalat ödemesi</dt><dd class="mono kirmizi">−' + borc + ' mn $</dd><dt>Spot USD/TRY</dt><dd class="mono">' + nf(spot, 2) + '</dd><dt>TL faizi / USD faizi (yıllık)</dt><dd class="mono">%' + Math.round(iTL * 100) + ' / %' + Math.round(iUSD * 100) + '</dd></dl></div>' +
        '<div class="kart"><label class="alan"><span>1 · Grubun net döviz pozisyonu (mn $, uzun +)</span><input inputmode="decimal" data-net></label><label class="alan"><span>2 · 90 günlük forward kur (2 ondalık)</span><input inputmode="decimal" data-f></label>' +
        '<p class="k">3 · Strateji</p><div class="secim dikey" data-str>' + Object.keys(STR).map(function (k) { return '<button type="button" data-s="' + k + '">' + X(STR[k]) + '</button>'; }).join('') + '</div><div class="dug"><button type="button" class="btn" data-sim>Senaryoları çalıştır</button></div><div class="geri-b" data-g></div></div>';
      var str = null; api.el.querySelector('[data-str]').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; str = b.getAttribute('data-s'); api.el.querySelectorAll('[data-s]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
      api.el.querySelector('[data-sim]').addEventListener('click', function () {
        if (!str) { api.hesi('Bir strateji seç.'); return; }
        var nv = C.sayi(api.el.querySelector('[data-net]').value), fv = C.sayi(api.el.querySelector('[data-f]').value), nOk = C.yakin(nv, net, 0.01), fOk = C.yakin(fv, F, 0.03);
        this.disabled = true; grafik(SEN);
        var tab = '<table class="mini-tab"><tr><th>Senaryo (kur)</th>' + Object.keys(STR).map(function (k) { return '<th' + (k === str ? ' class="vurgu"' : '') + '>' + X(STR[k].split(' (')[0]) + '</th>'; }).join('') + '</tr>' + SEN.map(function (sn) { return '<tr><td>' + X(sn.ad) + ' (' + nf(sn.k, 2) + ')</td>' + Object.keys(STR).map(function (k) { return '<td class="mono' + (k === str ? ' vurgu' : '') + '">' + nf(sonuc(k, sn.k), 1) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table><small>net TL karşılığı, mn ₺</small>';
        var g = api.el.querySelector('[data-g]'); g.className = 'geri-b'; g.innerHTML = tab;
        var sPuan = { fnet: 40, put: 32, yok: 8, ftum: 12 }[str];
        var ac = { fnet: 'Net pozisyonu forward ile sabitledin: her senaryoda aynı TL tutarı, belirsizlik sıfır.', put: 'Opsiyon kötü senaryoda korur, iyi senaryoda kazancı bırakır; bedeli prim.', yok: 'Korunmasız: TL değer kazanırsa grup kaybeder, sonuç kura kalır.', ftum: 'Alacağın tamamını sattın ama ödeme dolarla: ' + borc + ' mn $ açık pozisyon yarattın (aşırı korunma).' }[str];
        setTimeout(function () { api.bitir(nOk * 30 + fOk * 30 + sPuan, 'Kur riski', [[nOk, 'Net pozisyon: ' + alacak + ' − ' + borc + ' = ' + net + ' mn $ (uzun)'], [fOk, 'Forward: ' + nf(spot, 2) + ' × (1 + ' + nf(iTL, 2) + '×90/360) / (1 + 0,05×90/360) = ' + nf(F, 2)], [str === 'fnet' || str === 'put', STR[str] + ': ' + ac]], 'Forward kurun spottan yüksek olması "beklenti" değil faiz farkıdır. Holdingde önce grup içi netleştirme yapılır, sonra yalnız kalan pozisyon için türev kullanılır.'); }, C.RM ? 0 : 1600);
      });
      return { ctx: function () { return { rows: [['Alacak', alacak + ' mn $'], ['Borç', borc + ' mn $'], ['Spot', nf(spot, 2)]], about: 'kur riski yönetiyor' }; } };
    }
  };
  KL.gorev('holding', kur);

  /* ======================= YÖNETİM KURULU SUNUMU ======================= */
  var yk = {
    k: 'yk', ad: 'Yönetim kurulu sunumu', kisa: 'Konsolide sonuçlardan FAVÖK marjı, net borç/FAVÖK ve özkaynak kârlılığını çıkar; kurulun üç sorusunu yanıtla.', sure: '~7 dk', xp: 1.5, ekran: 'YK',
    sinav: ['Holding finans', 'SPK D2', 'Banka MT'],
    giris: 'CFO ofisi olarak sunumu sen hazırlıyorsun. Kurul üç şey sorar: büyüyor muyuz (gelir, FAVÖK), borcumuzu taşıyabiliyor muyuz (net borç/FAVÖK; kredi sözleşmesindeki sınır 3,0), ortaklara değer yaratıyor muyuz (özkaynak kârlılığı).',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.8, 1.4, 0.8, '#5A4A3A', { s: s }) + kutu(x + 0.2, y + 0.1, 0.8, 2.4, 0.08, 1.1, '#0D2440', { s: s }); },
    sorular: ['Net borç/FAVÖK neden önemli?', 'Özkaynak kârlılığı nasıl yorumlanır?'],
    kur: function (api) {
      var SEG = [{ ad: 'Enerji', g: C.tam(380, 520), m: C.rnd(0.22, 0.3) }, { ad: 'Gıda', g: C.tam(300, 420), m: C.rnd(0.1, 0.14) }, { ad: 'Lojistik', g: C.tam(200, 300), m: C.rnd(0.12, 0.16) }, { ad: 'Perakende', g: C.tam(250, 350), m: C.rnd(-0.03, 0.03) }];
      SEG.forEach(function (s) { s.f = Math.round(s.g * s.m); });
      var gelir = SEG.reduce(function (a, s) { return a + s.g; }, 0), favok = SEG.reduce(function (a, s) { return a + s.f; }, 0), netBorc = Math.round(favok * C.sec([2.1, 2.6, 3.4])), ozk = C.tam(700, 1000), netKar = Math.round(favok * C.rnd(0.32, 0.45));
      var marj = favok / gelir, kald = netBorc / favok, roe = netKar / ozk, kotu = SEG.slice().sort(function (a, b) { return a.m - b.m; })[0];
      var ciz = sahneAc(api, 640, 300, 300, 70);
      var salon = function (n) {
        var s = 24, g = '<rect width="640" height="300" fill="#EDE8F6"/>' + duz(-3, -2, 0, 14, 9, '#E2DCEF', { s: s, st: '#0D1838' });
        g += '<polygon points="' + C.pts([[-3, -2, 0], [11, -2, 0], [11, -2, 5], [-3, -2, 5]], s) + '" fill="#D9D1EA" stroke="#0D1838"/>';
        var e = iso(1, -2, 4.5, s); g += '<g transform="translate(' + (e[0] - 30) + ' ' + (e[1] - 4) + ') skewY(30)"><rect width="180" height="90" fill="#0D2440" stroke="#0D1838" stroke-width="2"/>' + SEG.map(function (sg, i) { var h = Math.max(2, sg.f / 160 * 70) * (n ? 1 : 0.05); return '<rect class="ykbar" style="--d:' + (i * 0.12) + 's" x="' + (16 + i * 40) + '" y="' + (82 - Math.max(0, h)) + '" width="26" height="' + Math.abs(h) + '" fill="' + (sg.f < 0 ? '#F08A7A' : ['#BBA9EE', '#7FE0C2', '#9FD0FF', '#F2C230'][i]) + '"/><text x="' + (29 + i * 40) + '" y="12" text-anchor="middle" font-family="JetBrains Mono" font-size="7" fill="#9FB8D3">' + X(sg.ad) + '</text>'; }).join('') + '</g>';
        g += kutu(1, 2.5, 0, 6, 2.2, 0.85, '#6B4A2E', { s: s });
        [[1.5, 1.8], [3.5, 1.8], [5.5, 1.8], [1.5, 5.4], [3.5, 5.4], [5.5, 5.4]].forEach(function (p, i) { g += insan(p[0], p[1], ['#0D1838', '#3B2F63', '#6B4FB3', '#24345C', '#0D1838', '#55478A'][i], { s: s, cls: 'uye' }); });
        g += insan(8, 3.6, '#C8553D', { s: s, cls: 'sunucu' });
        ciz(g);
      };
      salon(0);
      api.el.innerHTML = '<div class="kart"><p class="k">Konsolide sonuçlar · 2026 (mn ₺)</p><table class="mini-tab"><tr><th>Segment</th><th>Gelir</th><th>FAVÖK</th><th>Marj</th></tr>' + SEG.map(function (s) { return '<tr><td>' + s.ad + '</td><td class="mono">' + nf(s.g) + '</td><td class="mono' + (s.f < 0 ? ' kirmizi' : '') + '">' + nf(s.f) + '</td><td class="mono">%' + nf(s.m * 100, 1) + '</td></tr>'; }).join('') + '<tr class="top"><td>Grup</td><td class="mono">' + nf(gelir) + '</td><td class="mono">' + nf(favok) + '</td><td>?</td></tr></table>' +
        '<dl class="dl"><dt>Net borç</dt><dd class="mono">' + nf(netBorc) + '</dd><dt>Ana ortaklığa ait net kâr</dt><dd class="mono">' + nf(netKar) + '</dd><dt>Ana ortaklığa ait özkaynak</dt><dd class="mono">' + nf(ozk) + '</dd></dl></div>' +
        '<div class="kart"><label class="alan"><span>1 · Grup FAVÖK marjı (%)</span><input inputmode="decimal" data-m></label><label class="alan"><span>2 · Net borç / FAVÖK (kat)</span><input inputmode="decimal" data-k></label><label class="alan"><span>3 · Özkaynak kârlılığı (%)</span><input inputmode="decimal" data-r></label><div class="dug"><button type="button" class="btn" data-sun>Sunumu yansıt</button></div><div class="geri-b" data-g></div></div>';
      api.el.querySelector('[data-sun]').addEventListener('click', function () {
        var v = ['m', 'k', 'r'].map(function (k) { return C.sayi(api.el.querySelector('[data-' + k + ']').value); }), ok = [C.yakin(v[0], marj * 100, 0.15), C.yakin(v[1], kald, 0.03), C.yakin(v[2], roe * 100, 0.2)];
        this.disabled = true; salon(1);
        var Q = [
          { s: 'Kurul üyesi: "Grubun kârlılığını en çok hangi segment aşağı çekiyor?"', o: SEG.map(function (s) { return s.ad; }), d: kotu.ad },
          { s: 'Bankalar temsilcisi: "Kredi sözleşmesindeki net borç/FAVÖK ≤ 3,0 şartı sağlanıyor mu?"', o: ['Evet, sağlanıyor', 'Hayır, sınır aşıldı'], d: kald <= 3 ? 'Evet, sağlanıyor' : 'Hayır, sınır aşıldı' },
          { s: 'Başkan: "Bu yıl temettü dağıtalım mı?"', o: ['Evet, net kârın %40\'ı', 'Hayır, önce borç azaltılmalı'], d: kald <= 3 ? 'Evet, net kârın %40\'ı' : 'Hayır, önce borç azaltılmalı' }
        ];
        var qi = 0, qd = 0, it = [[ok[0], 'FAVÖK marjı: ' + nf(favok) + ' / ' + nf(gelir) + ' = %' + nf(marj * 100, 1)], [ok[1], 'Net borç/FAVÖK: ' + nf(netBorc) + ' / ' + nf(favok) + ' = ' + nf(kald, 2) + ' kat'], [ok[2], 'Özkaynak kârlılığı: ' + nf(netKar) + ' / ' + nf(ozk) + ' = %' + nf(roe * 100, 1)]];
        var g = api.el.querySelector('[data-g]');
        var soru = function () {
          if (qi >= Q.length) { api.bitir(ok[0] * 15 + ok[1] * 15 + ok[2] * 15 + qd / Q.length * 55, 'Yönetim kurulu sunumu', it, 'Kurula sayı değil hikâye sunulur: hangi segment büyütüyor, hangisi değer yok ediyor, borç taşınabilir mi, ortağa ne kalıyor. Kredi sözleşmesi şartı (covenant) aşılırsa bankalar faiz artırabilir ya da krediyi geri çağırabilir.'); return; }
          var q = Q[qi]; g.className = 'geri-b'; g.innerHTML = '<p><b>' + X(q.s) + '</b></p><div class="secim">' + q.o.map(function (o) { return '<button type="button" data-q="' + X(o) + '">' + X(o) + '</button>'; }).join('') + '</div>';
          g.querySelector('.secim').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (!b) return; var y = b.getAttribute('data-q') === q.d; if (y) qd++; it.push([y, q.s.split(':')[0] + ' → ' + q.d]); g.querySelectorAll('[data-q]').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-q') === q.d) x.classList.add('dogru'); }); if (!y) b.classList.add('yanlis'); qi++; setTimeout(soru, C.RM ? 0 : 900); });
        };
        soru();
      });
      return { ctx: function () { return { rows: [['Gelir', nf(gelir)], ['FAVÖK', nf(favok)], ['Net borç', nf(netBorc)]], about: 'yönetim kurulu sunumu hazırlıyor' }; } };
    }
  };
  KL.gorev('holding', yk);
})();
