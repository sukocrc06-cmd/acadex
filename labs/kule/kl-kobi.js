/* ==========================================================================
   ACADEX FİNANS · KARİYER KULESİ · Kat 2: KOBİ ve mali müşavirlik (labs/kule/kl-kobi.js), 06.12.2026
   Mesailer: fatura (belgeden yevmiyeye, T hesaplar) · kdv (KDV beyannamesi ve mahsup)
             bordro (maaş günü) · nakit (nakit akışı krizi) · maliyet (maliyet, başabaş, fiyat)
   Hesap kodları Tekdüzen Hesap Planı'ndan. Vergi ve SGK oranları sadeleştirilmiş ders değerleridir.
   ========================================================================== */
(function () {
  'use strict';
  var KL = window.KL, C = KL.core, X = C.X, nf = C.nf, tl = C.tl;
  var iso = C.iso, kutu = C.kutu, duz = C.duz, insan = C.insan;
  var sahneAc = function (api, en, boy, ox, oy) { C.ISO.ox = ox; C.ISO.oy = oy; return function (ic) { api.sahne.innerHTML = '<svg viewBox="0 0 ' + en + ' ' + boy + '" class="sahne-svg">' + ic + '</svg>'; return api.sahne.querySelector('svg'); }; };
  var adimlar = function (L, i) { return '<ol class="adimlar">' + L.map(function (t, j) { return '<li class="' + (j < i ? 'ok' : j === i ? 'on' : '') + '">' + X(t) + '</li>'; }).join('') + '</ol>'; };
  var HESAP = { 100: 'Kasa', 101: 'Alınan Çekler', 102: 'Bankalar', 120: 'Alıcılar', 150: 'İlk Madde ve Malzeme', 153: 'Ticari Mallar', 190: 'Devreden KDV', 191: 'İndirilecek KDV', 320: 'Satıcılar', 335: 'Personele Borçlar', 360: 'Ödenecek Vergi ve Fonlar', 361: 'Ödenecek Sosyal Güvenlik Kesintileri', 391: 'Hesaplanan KDV', 600: 'Yurt İçi Satışlar', 770: 'Genel Yönetim Giderleri' };
  var ofisSahne = function (api, ek) {
    var ciz = sahneAc(api, 640, 300, 300, 50), s = 26;
    var g = '<rect width="640" height="300" fill="#FBF1DF"/>' + duz(-2, -2, 0, 13, 9, '#F7EEDF', { s: s, st: '#0D1838' });
    g += '<polygon points="' + C.pts([[-2, -2, 0], [11, -2, 0], [11, -2, 4.2], [-2, -2, 4.2]], s) + '" fill="#F1E2C6" stroke="#0D1838" stroke-width="1.4"/>';
    g += '<g transform="translate(220 22)"><rect width="200" height="26" rx="6" fill="#D9932B"/><text x="100" y="18" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="13" fill="#fff">ÖZEN MALİ MÜŞAVİRLİK</text></g>';
    g += kutu(0.5, 0.6, 0, 4.4, 2, 1, '#B98B5B', { s: s }) + kutu(3.2, 0.9, 1, 1.2, 0.8, 0.9, '#24345C', { s: s }) + insan(2.4, -0.2, '#D9932B', { s: s });
    return ciz(g + (ek || ''));
  };

  /* ======================= BELGEDEN YEVMİYEYE ======================= */
  var belgeler = function () {
    var k = C.sec([1, 1.25, 1.5, 0.8]), r = function (v) { return Math.round(v * k / 100) * 100; };
    var a = r(40000), sat = r(100000), kira = r(25000), el = r(6000);
    return [
      { ad: 'Alış faturası', kim: 'Kumaş tedarikçisi Ege İplik A.Ş.', ac: 'Kumaş, vadeli (30 gün), KDV %20', ikon: '🧾', s: [{ h: 150, b: a }, { h: 191, b: a * 0.2 }, { h: 320, a: a * 1.2 }] },
      { ad: 'Satış faturası', kim: 'Müşteri: Moda Butik Ltd.', ac: 'Tişört satışı, açık hesap, KDV %20', ikon: '🧾', s: [{ h: 120, b: sat * 1.2 }, { h: 600, a: sat }, { h: 391, a: sat * 0.2 }] },
      { ad: 'Kira ödemesi', kim: 'Mal sahibi (şahıs), banka havalesi', ac: 'Brüt kira, %20 stopaj kesilir', ikon: '🏠', s: [{ h: 770, b: kira }, { h: 360, a: kira * 0.2 }, { h: 102, a: kira * 0.8 }] },
      { ad: 'Tedarikçiye ödeme', kim: 'Ege İplik A.Ş.', ac: 'Alış faturasının bedeli bankadan ödendi', ikon: '🏦', s: [{ h: 320, b: a * 1.2 }, { h: 102, a: a * 1.2 }] },
      { ad: 'Müşteri tahsilatı', kim: 'Moda Butik Ltd.', ac: 'Satış bedeli müşteri çekiyle tahsil edildi', ikon: '✍', s: [{ h: 101, b: sat * 1.2 }, { h: 120, a: sat * 1.2 }] },
      { ad: 'Elektrik faturası', kim: 'Dağıtım şirketi, otomatik ödeme', ac: 'Atölye elektriği, KDV %20, bankadan', ikon: '⚡', s: [{ h: 770, b: el }, { h: 191, b: el * 0.2 }, { h: 102, a: el * 1.2 }] }
    ];
  };
  var fatura = {
    k: 'fatura', ad: 'Belgeden yevmiyeye', kisa: 'Atölyenin bir aylık belgeleri masana düşer: her birinin borç ve alacak hesabını seç, tutarlar T hesaplara uçsun.', sure: '~8 dk', xp: 1.2, ekran: '191',
    sinav: ['SMMM staj', 'KPSS A muhasebe'],
    giris: 'Örnek Tekstil Atölyesi\'nin bu ayki altı belgesi geldi. Her satır için Tekdüzen Hesap Planı\'ndan hesabı seç: önce satırı, sonra alttaki hesap kartını tıkla. <b>Borç</b> sol, <b>alacak</b> sağ. Alışta KDV 191\'e, satışta 391\'e gider.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.3, 1.2, 0.85, '#B98B5B', { s: s }) + kutu(x + 0.2, y + 0.2, 0.85, 0.8, 0.6, 0.35, '#FFFDF8', { s: s }) + kutu(x + 1.2, y + 0.2, 0.85, 0.8, 0.5, 0.2, '#C8553D', { s: s }); },
    sorular: ['191 ve 391 neden ayrı hesap?', 'Stopaj neden 360\'a gider?'],
    kur: function (api) {
      var L = belgeler(), i = 0, dogru = 0, top = 0, T = {}, gecmis = [];
      var sahne = function () { var s = 26, g = ''; for (var j = 0; j < L.length - i; j++) g += '<g class="yig" style="--d:' + (j * 0.05) + 's">' + kutu(1, 0.9, 1 + j * 0.06, 1.4, 1, 0.05, '#FFFDF8', { s: s }) + '</g>'; ofisSahne(api, g + kutu(5.5, 0.5, 0, 2.6, 1.6, 0.9, '#8C6E4E', { s: s }) + '<g class="defter">' + kutu(5.9, 0.8, 0.9, 1.6, 1, 0.25, '#2F6FB0', { s: s }) + '</g>'); };
      var tCiz = function () {
        var k = Object.keys(T).sort();
        return '<div class="t-pano">' + (k.length ? k.map(function (h) { var t = T[h], bk = t.b - t.a; return '<div class="t-hesap" data-t="' + h + '"><div class="th-bas"><b class="mono">' + h + '</b> ' + X(HESAP[h]) + '</div><div class="th-g"><div class="th-b">' + t.bL.map(function (v) { return '<i class="mono">' + nf(v) + '</i>'; }).join('') + '</div><div class="th-a">' + t.aL.map(function (v) { return '<i class="mono">' + nf(v) + '</i>'; }).join('') + '</div></div><div class="th-k mono">' + (bk >= 0 ? 'B ' : 'A ') + nf(Math.abs(bk)) + '</div></div>'; }).join('') : '<p class="bos">T hesaplar kayıt geldikçe dolacak.</p>') + '</div>';
      };
      var panel = function () {
        sahne();
        if (i >= L.length) {
          var tb = 0, ta = 0; Object.keys(T).forEach(function (h) { tb += T[h].b; ta += T[h].a; });
          api.el.innerHTML = adimlar(L.map(function (b) { return b.ad; }), L.length) + '<div class="kart"><p class="k">Mizan</p><table class="mini-tab"><tr><th>Hesap</th><th>Borç</th><th>Alacak</th><th>Bakiye</th></tr>' + Object.keys(T).sort().map(function (h) { var t = T[h]; return '<tr><td><b class="mono">' + h + '</b> ' + X(HESAP[h]) + '</td><td class="mono">' + nf(t.b) + '</td><td class="mono">' + nf(t.a) + '</td><td class="mono">' + (t.b >= t.a ? 'B ' : 'A ') + nf(Math.abs(t.b - t.a)) + '</td></tr>'; }).join('') + '<tr class="top"><td>Toplam</td><td class="mono">' + nf(tb) + '</td><td class="mono">' + nf(ta) + '</td><td>' + (Math.abs(tb - ta) < 1 ? '✓ denk' : '✗') + '</td></tr></table></div>';
          setTimeout(function () { api.bitir(dogru / top * 100, 'Belgeden yevmiyeye', gecmis, 'Mizanda borç ve alacak toplamı her zaman eşittir; eşitlik hesap seçiminin doğru olduğunu göstermez. Staja giriş sınavında en çok 191/391, stopaj (360) ve çek-senet hesapları sorulur.'); }, C.RM ? 0 : 1200);
          return;
        }
        var b = L[i], secili = null, atama = b.s.map(function () { return null; });
        api.el.innerHTML = adimlar(L.map(function (x) { return x.ad; }), i) +
          '<div class="belge-k"><span class="bk-ikon">' + b.ikon + '</span><div><b>' + X(b.ad) + '</b><small>' + X(b.kim) + '</small><p>' + X(b.ac) + '</p></div></div>' +
          '<div class="yevmiye"><div class="yv-bas"><span>Hesap</span><span>Borç</span><span>Alacak</span></div>' + b.s.map(function (r, j) { return '<button type="button" class="yv-satir' + (r.a ? ' alacak' : '') + '" data-sat="' + j + '"><span class="yv-h" data-h>— hesap seç —</span><span class="mono">' + (r.b ? nf(r.b) : '') + '</span><span class="mono">' + (r.a ? nf(r.a) : '') + '</span></button>'; }).join('') + '</div>' +
          '<div class="hesaplar">' + Object.keys(HESAP).map(function (h) { return '<button type="button" class="h-kart" data-hk="' + h + '"><b class="mono">' + h + '</b>' + X(HESAP[h]) + '</button>'; }).join('') + '</div>' +
          '<div class="dug"><button type="button" class="btn" data-kaydet>Yevmiyeye kaydet</button></div><div class="geri-b" data-g></div>' + tCiz();
        var satSec = function (j) { secili = j; api.el.querySelectorAll('[data-sat]').forEach(function (x) { x.classList.toggle('sec', +x.getAttribute('data-sat') === j); }); };
        satSec(0);
        api.el.querySelector('.yevmiye').addEventListener('click', function (e) { var r = e.target.closest('[data-sat]'); if (r) satSec(+r.getAttribute('data-sat')); });
        api.el.querySelector('.hesaplar').addEventListener('click', function (e) {
          var k = e.target.closest('[data-hk]'); if (!k || secili == null) return; atama[secili] = +k.getAttribute('data-hk');
          var row = api.el.querySelector('[data-sat="' + secili + '"]'); row.querySelector('[data-h]').innerHTML = '<b class="mono">' + atama[secili] + '</b> ' + X(HESAP[atama[secili]]);
          C.uc(k, row, '<span class="ucan-kart mono">' + atama[secili] + '</span>', { sure: 380, tepe: -30 });
          var sonra = atama.indexOf(null); if (sonra >= 0) satSec(sonra);
        });
        api.el.querySelector('[data-kaydet]').addEventListener('click', function () {
          if (atama.indexOf(null) >= 0) { api.hesi('Her satıra bir hesap seç.'); return; }
          this.disabled = true; var ok = 0;
          b.s.forEach(function (r, j) { top++; var d = atama[j] === r.h; if (d) { ok++; dogru++; } var row = api.el.querySelector('[data-sat="' + j + '"]'); row.classList.add(d ? 'dogru' : 'yanlis'); if (!d) row.querySelector('[data-h]').innerHTML += ' → <b class="mono">' + r.h + '</b> ' + X(HESAP[r.h]); });
          gecmis.push([ok === b.s.length, X(b.ad) + ': ' + b.s.map(function (r) { return (r.b ? 'B ' : 'A ') + r.h; }).join(', ')]);
          var g = api.el.querySelector('[data-g]'); g.className = 'geri-b ' + (ok === b.s.length ? 'ok' : 'no'); g.innerHTML = ok === b.s.length ? '<b>Kayıt doğru.</b> Tutarlar defter-i kebire geçiyor.' : '<b>' + ok + '/' + b.s.length + ' satır doğru.</b> Doğru hesaplarla deftere geçiyor.';
          /* doğru kayıt T hesaplara uçar */
          b.s.forEach(function (r) { var t = T[r.h] || (T[r.h] = { b: 0, a: 0, bL: [], aL: [] }); if (r.b) { t.b += r.b; t.bL.push(r.b); } else { t.a += r.a; t.aL.push(r.a); } });
          var pano = api.el.querySelector('.t-pano'), yeni = document.createElement('div'); yeni.innerHTML = tCiz(); var yp = yeni.firstChild;
          var src = api.el.querySelector('.yevmiye'); var ucanlar = b.s.map(function (r) { return C.uc(src, pano, '<span class="ucan-kart mono">' + nf(r.b || r.a) + '</span>', { sure: 700 }); });
          Promise.all(ucanlar).then(function () { pano.replaceWith(yp); b.s.forEach(function (r) { var el = api.el.querySelector('[data-t="' + r.h + '"]'); if (el) el.classList.add('yeni'); }); });
          setTimeout(function () { g.insertAdjacentHTML('beforeend', '<div class="dug"><button type="button" class="btn" data-ileri>' + (i < L.length - 1 ? 'Sıradaki belge →' : 'Mizanı çıkar') + '</button></div>'); g.querySelector('[data-ileri]').addEventListener('click', function () { i++; panel(); }); }, C.RM ? 0 : 750);
        });
      };
      panel();
      return { ctx: function () { var b = L[i]; return { rows: b ? [['Belge', b.ad], ['Açıklama', b.ac]] : [], about: 'yevmiye kaydı yapıyor' }; } };
    }
  };
  KL.gorev('kobi', fatura);

  /* ======================= KDV BEYANNAMESİ ======================= */
  var kdv = {
    k: 'kdv', ad: 'KDV beyannamesi', kisa: 'Ayın faturalarından hesaplanan ve indirilecek KDV\'yi topla, devreden KDV\'yi hesaba kat, ödenecek mi devreden mi karar ver.', sure: '~6 dk', xp: 1.1, ekran: 'KDV',
    sinav: ['SMMM staj', 'Maliye', 'KPSS A'],
    giris: 'KDV\'de hesap basit: satışta tahsil ettiğin (391) eksi alışta ödediğin (191) ve geçen aydan devreden (190). Sonuç artıysa vergi dairesine ödenir, eksiyse sonraki aya devreder. Beyanname ayı izleyen ayın 28\'ine kadar verilir.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.2, 1.1, 0.85, '#B98B5B', { s: s }) + kutu(x + 0.3, y + 0.25, 0.85, 1.2, 0.6, 0.05, '#FFFDF8', { s: s }) + C.silindir(x + 1.7, y + 0.6, 0.85, 0.25, 0.4, '#E0A526', { s: s }); },
    sorular: ['Devreden KDV ne zaman oluşur?', 'KDV neden şirketin geliri değildir?'],
    kur: function (api) {
      var devir = C.sec([0, 0, C.yuvarla(C.rnd(5000, 40000), 100)]), F = [];
      var nS = C.tam(2, 3), nA = C.tam(2, 3);
      for (var i = 0; i < nS; i++) { var m = C.yuvarla(C.rnd(40000, 180000), 500); F.push({ tur: 'Satış', kim: C.sec(['Moda Butik', 'Kent AVM mağazası', 'İhracatçı Alfa (yurt içi)', 'Online pazar yeri']), m: m, k: m * 0.2 }); }
      for (var j = 0; j < nA; j++) { var n = C.yuvarla(C.rnd(30000, 220000), 500); F.push({ tur: 'Alış', kim: C.sec(['Ege İplik', 'Boya Kimya', 'Makine servisi', 'Kargo firması']), m: n, k: n * 0.2 }); }
      F = C.karistir(F);
      var H = F.filter(function (f) { return f.tur === 'Satış'; }).reduce(function (a, f) { return a + f.k; }, 0), I = F.filter(function (f) { return f.tur === 'Alış'; }).reduce(function (a, f) { return a + f.k; }, 0), net = H - I - devir;
      var ciz = sahneAc(api, 640, 300, 0, 0);
      var terazi = function (sol, sag) {
        var maks = Math.max(sol, sag, 1), ac = Math.max(-14, Math.min(14, (sag - sol) / maks * 14));
        var g = '<rect width="640" height="300" fill="#FBF1DF"/><g transform="translate(320 70)"><path d="M0 0V180M-60 190H60" stroke="#0D1838" stroke-width="5"/><g class="kol" style="transform:rotate(' + ac + 'deg)"><path d="M-190 0H190" stroke="#0D1838" stroke-width="6" stroke-linecap="round"/>' +
          '<g transform="translate(-180 0)"><path d="M0 0V60" stroke="#0D1838" stroke-width="2"/><path d="M-60 60H60L40 90H-40Z" fill="#C8553D" stroke="#0D1838" stroke-width="2"/><text x="0" y="82" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="13" fill="#fff">391 · ' + nf(sol) + '</text></g>' +
          '<g transform="translate(180 0)"><path d="M0 0V60" stroke="#0D1838" stroke-width="2"/><path d="M-60 60H60L40 90H-40Z" fill="#2F6FB0" stroke="#0D1838" stroke-width="2"/><text x="0" y="82" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="13" fill="#fff">191+190 · ' + nf(sag) + '</text></g></g><circle r="9" fill="#E0A526" stroke="#0D1838" stroke-width="2"/></g>' +
          '<text x="140" y="270" font-family="Instrument Sans" font-weight="700" font-size="13" fill="#C8553D">hesaplanan (satışta tahsil edilen)</text><text x="380" y="270" font-family="Instrument Sans" font-weight="700" font-size="13" fill="#2F6FB0">indirilecek + devreden</text>';
        ciz(g);
      };
      terazi(0, 0);
      api.el.innerHTML = '<div class="kart"><p class="k">Ekim ayı faturaları (KDV %20)</p><table class="mini-tab"><tr><th>Tür</th><th>Karşı taraf</th><th>Matrah</th><th>KDV</th></tr>' + F.map(function (f) { return '<tr><td>' + f.tur + '</td><td>' + X(f.kim) + '</td><td class="mono">' + nf(f.m) + '</td><td class="mono">' + nf(f.k) + '</td></tr>'; }).join('') + '</table><p>Eylülden devreden KDV (190): <b class="mono">' + nf(devir) + ' ₺</b></p></div>' +
        '<div class="kart beyan"><div class="by-bas"><b>KDV 1 BEYANNAMESİ</b><span class="mono">Dönem: Ekim 2026</span></div>' +
        '<label class="alan"><span>Hesaplanan KDV toplamı</span><input inputmode="decimal" data-h></label><label class="alan"><span>Bu ay indirilecek KDV</span><input inputmode="decimal" data-i></label>' +
        '<label class="alan"><span>Sonuç tutarı (₺)</span><input inputmode="decimal" data-n></label><div class="secim" data-ns><button type="button" data-x="ode">Ödenecek KDV</button><button type="button" data-x="devir">Sonraki döneme devreden</button></div>' +
        '<div class="dug"><button type="button" class="btn" data-beyan>Beyannameyi onayla</button></div><div class="geri-b" data-g></div></div>';
      var ns = null; api.el.querySelector('[data-ns]').addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; ns = b.getAttribute('data-x'); api.el.querySelectorAll('[data-x]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
      api.el.addEventListener('input', function () { var h = C.sayi(api.el.querySelector('[data-h]').value) || 0, i = C.sayi(api.el.querySelector('[data-i]').value) || 0; terazi(h, i + devir); });
      api.el.querySelector('[data-beyan]').addEventListener('click', function () {
        var h = C.sayi(api.el.querySelector('[data-h]').value), i = C.sayi(api.el.querySelector('[data-i]').value), n = C.sayi(api.el.querySelector('[data-n]').value);
        var hOk = C.yakin(h, H, 1), iOk = C.yakin(i, I, 1), nOk = C.yakin(n, Math.abs(net), 1), sOk = ns === (net > 0 ? 'ode' : 'devir');
        terazi(H, I + devir); this.disabled = true;
        var kayit = net > 0 ? '391 B ' + nf(H) + ' / 191 A ' + nf(I) + (devir ? ' / 190 A ' + nf(devir) : '') + ' / 360 A ' + nf(net) : '391 B ' + nf(H) + ' / 190 B ' + nf(-net) + ' / 191 A ' + nf(I) + (devir ? ' / 190 A ' + nf(devir) : '');
        var g = api.el.querySelector('[data-g]'); g.className = 'geri-b'; g.innerHTML = 'Mahsup kaydı: <span class="mono">' + kayit + '</span>';
        api.bitir(hOk * 25 + iOk * 25 + nOk * 25 + sOk * 25, 'KDV beyannamesi · Ekim', [[hOk, 'Hesaplanan KDV ' + tl(H)], [iOk, 'İndirilecek KDV ' + tl(I)], [nOk && sOk, (net > 0 ? 'Ödenecek KDV ' : 'Devreden KDV ') + tl(Math.abs(net))], [true, 'Ay sonu mahsup: ' + kayit]], 'KDV şirketin geliri değil, devlet adına tahsil edilen vergidir; bu yüzden 600\'e değil 391\'e yazılır. Devreden KDV, alışların yoğun olduğu (yatırım, stok) aylarda oluşur.');
      });
      return { ctx: function () { return { rows: [['Fatura sayısı', F.length], ['Devreden KDV', tl(devir)]], about: 'KDV beyannamesi dolduruyor' }; } };
    }
  };
  KL.gorev('kobi', kdv);

  /* ======================= MAAŞ GÜNÜ: BORDRO ======================= */
  var OR = { sgkI: 0.14, issI: 0.01, gv: 0.15, dv: 0.00759, sgkV: 0.1575, issV: 0.02 };
  var bordro = {
    k: 'bordro', ad: 'Maaş günü: bordro', kisa: 'Brüt maaştan SGK, işsizlik, gelir ve damga vergisini düş; neti ve işverene toplam maliyeti bul.', sure: '~7 dk', xp: 1.1, ekran: 'NET',
    sinav: ['SMMM staj', 'İK ve bordro', 'KPSS A'],
    giris: 'Bu ders örneğinde oranları sadeleştirdik: işçi SGK %14, işsizlik %1; gelir vergisi matrahı = brüt − SGK − işsizlik, vergi %15 (ilk dilim); damga vergisi brütün binde 7,59\'u. İşveren ayrıca SGK %15,75 ve işsizlik %2 öder. Asgari ücret istisnası ve kümülatif dilimler bu alıştırmada yok.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.2, 1.1, 0.85, '#B98B5B', { s: s }) + kutu(x + 0.3, y + 0.25, 0.85, 0.9, 0.6, 0.05, '#FFFDF8', { s: s }) + kutu(x + 1.4, y + 0.3, 0.85, 0.5, 0.5, 0.35, '#3E8E5B', { s: s }); },
    sorular: ['Brüt ile net neden bu kadar farklı?', 'İşverene maliyet neden brütten yüksek?'],
    kur: function (api) {
      var ad = C.sec(['Ayşe (kalıpçı)', 'Mert (dikiş ustası)', 'Elif (muhasebe)', 'Can (depo)']), brut = C.yuvarla(C.rnd(36000, 75000), 500);
      var sgk = brut * OR.sgkI, iss = brut * OR.issI, mat = brut - sgk - iss, gv = mat * OR.gv, dv = brut * OR.dv, net = brut - sgk - iss - gv - dv, isv = brut * (1 + OR.sgkV + OR.issV);
      var ADIM = [['sgk', 'İşçi SGK primi (%14)', sgk], ['iss', 'İşsizlik sigortası işçi payı (%1)', iss], ['mat', 'Gelir vergisi matrahı', mat], ['gv', 'Gelir vergisi (%15)', gv], ['dv', 'Damga vergisi (binde 7,59)', dv], ['net', 'Net ödenecek', net], ['isv', 'İşverene toplam maliyet', isv]];
      var ciz = sahneAc(api, 640, 300, 0, 0);
      var dilim = function (n) {
        var parca = [['net', net, '#3E8E5B', 'çalışana'], ['sgk', sgk + iss, '#2F6FB0', 'SGK'], ['vergi', gv + dv, '#C8553D', 'vergi dairesi'], ['isv', isv - brut, '#6B4FB3', 'işveren payları']];
        var w = 560, top = isv, x = 40, g = '<rect width="640" height="300" fill="#FBF1DF"/><text x="40" y="40" font-family="Bricolage Grotesque" font-weight="800" font-size="15" fill="#0D1838">' + X(ad) + ' · brüt ' + tl(brut) + '</text>';
        parca.forEach(function (p, i) { var pw = p[1] / top * w, gor = i < n; g += '<g class="dilim' + (gor ? ' on' : '') + '" style="--d:' + (i * 0.15) + 's"><rect x="' + x + '" y="70" width="' + pw + '" height="70" fill="' + p[2] + '" stroke="#0D1838" stroke-width="1.5"/><text x="' + (x + pw / 2) + '" y="112" text-anchor="middle" font-family="JetBrains Mono" font-size="11" fill="#fff">' + (pw > 70 ? nf(p[1]) : '') + '</text><text x="' + (x + pw / 2) + '" y="160" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="11" fill="' + p[2] + '">' + (gor ? p[3] : '') + '</text></g>'; x += pw; });
        g += '<path d="M40 190H' + (40 + brut / top * w) + '" stroke="#0D1838" stroke-width="2"/><text x="40" y="208" font-family="JetBrains Mono" font-size="11" fill="#0D1838">◂ brüt maaş ▸</text><path d="M40 225H600" stroke="#6B4FB3" stroke-width="2"/><text x="40" y="243" font-family="JetBrains Mono" font-size="11" fill="#6B4FB3">◂ işverene toplam maliyet ▸</text>';
        g += '<g class="cuzdan" transform="translate(520 255)"><rect x="-30" y="-14" width="60" height="30" rx="6" fill="#8C6E4E" stroke="#0D1838" stroke-width="1.5"/><text x="0" y="6" text-anchor="middle" font-size="14">👛</text></g>';
        ciz(g);
      };
      dilim(0);
      var i = 0, dogru = 0, gecmis = [];
      var panel = function () {
        if (i >= ADIM.length) { dilim(4); api.bitir(dogru / ADIM.length * 100, 'Bordro · ' + ad, gecmis, 'Brüt ' + tl(brut) + ' maaşın çalışana kalan kısmı ' + tl(net, 2) + ', işverene maliyeti ' + tl(isv, 2) + '. Gerçek bordroda asgari ücret istisnası, kümülatif vergi dilimleri ve SGK tavanı da hesaba girer.'); return; }
        var a = ADIM[i];
        api.el.innerHTML = adimlar(ADIM.map(function (x) { return x[1].split(' (')[0]; }), i) + '<div class="kart"><dl class="dl"><dt>Çalışan</dt><dd>' + X(ad) + '</dd><dt>Brüt ücret</dt><dd class="mono">' + tl(brut) + '</dd>' + ADIM.slice(0, i).map(function (x) { return '<dt>' + X(x[1]) + '</dt><dd class="mono">' + tl(x[2], 2) + '</dd>'; }).join('') + '</dl>' +
          '<label class="alan"><span>' + X(a[1]) + '</span><input inputmode="decimal" data-v placeholder="₺"></label><div class="dug"><button type="button" class="btn" data-ok>Hesapla</button></div><div class="geri-b" data-g></div></div>';
        var inp = api.el.querySelector('[data-v]'); inp.focus();
        var gonder = function () {
          var v = C.sayi(inp.value), ok = C.yakin(v, a[2], 1); if (ok) dogru++; gecmis.push([ok, a[1] + ': ' + tl(a[2], 2)]);
          var g = api.el.querySelector('[data-g]'); g.className = 'geri-b ' + (ok ? 'ok' : 'no'); g.innerHTML = (ok ? '<b>Doğru.</b>' : '<b>Doğrusu ' + tl(a[2], 2) + '.</b>');
          dilim(i === 0 || i === 1 ? 2 : i <= 4 ? 3 : 4);
          i++; setTimeout(panel, C.RM ? 0 : 900);
        };
        api.el.querySelector('[data-ok]').addEventListener('click', gonder); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') gonder(); });
      };
      panel();
      return { ctx: function () { return { rows: [['Çalışan', ad], ['Brüt', tl(brut)]], about: 'bordro hesaplıyor' }; } };
    }
  };
  KL.gorev('kobi', bordro);

  /* ======================= NAKİT AKIŞI KRİZİ ======================= */
  var nakit = {
    k: 'nakit', ad: 'Nakit akışı krizi', kisa: 'Sekiz haftalık kasada maaş, SGK ve KDV aynı haftaya denk geldi. Kasayı eksiye düşürmeden en ucuz çözümü bul.', sure: '~8 dk', xp: 1.3, ekran: 'KASA',
    sinav: ['İşletme', 'Banka MT', 'SMMM staj'],
    giris: 'Kârlı bir şirket bile nakitsiz kalırsa batar. Araç kutusunda beş araç var; her birinin bir bedeli var. Hedef: hiçbir hafta kasa eksiye düşmesin ve toplam bedel en düşük olsun.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.3, 1.2, 0.85, '#8C6E4E', { s: s }) + C.silindir(x + 0.6, y + 0.6, 0.85, 0.35, 0.6, '#3E8E5B', { s: s }) + C.silindir(x + 1.5, y + 0.6, 0.85, 0.35, 0.3, '#C9483B', { s: s }); },
    sorular: ['Faktoring nedir?', 'Kârlı şirket neden nakitsiz kalır?'],
    kur: function (api) {
      var k = C.sec([1, 1.2, 0.9]), r = function (v) { return Math.round(v * k / 1000) * 1000; };
      var bas = r(300000), giris = [r(220000), r(210000), r(190000), r(150000), r(260000), r(300000), r(280000), r(300000)], cikis = [r(160000), r(170000), r(150000), r(760000), r(140000), r(150000), r(130000), r(160000)];
      var ALET = {
        fak: { ad: 'Faktoring', ac: '7. haftadaki ' + tl(r(400000)) + ' alacağı bugün sat, %5 iskonto', bedel: r(400000) * 0.05, uygula: function (G, Cx) { G[0] += r(400000) * 0.95; G[6] -= r(400000); } },
        ved: { ad: 'Tedarikçi vadesi', ac: '4. haftadaki ' + tl(r(200000)) + ' kumaş ödemesini 6. haftaya ötele, %2 vade farkı', bedel: r(200000) * 0.02, uygula: function (G, Cx) { Cx[3] -= r(200000); Cx[5] += r(200000) * 1.02; } },
        isk: { ad: 'Erken ödeme iskontosu', ac: '6. haftadaki müşteri tahsilatını (' + tl(r(200000)) + ') %3 iskontoyla 3. haftaya çek', bedel: r(200000) * 0.03, uygula: function (G, Cx) { G[5] -= r(200000); G[2] += r(200000) * 0.97; } },
        rot: { ad: 'Rotatif kredi', ac: '3. hafta kredi çek, 8. hafta geri öde; dönem faizi %4 (tutarı sen seç)', bedel: 0, uygula: function (G, Cx, t) { G[2] += t; Cx[7] += t * 1.04; } },
        yat: { ad: 'Makine peşinatını ertele', ac: '5. haftadaki makine peşinatını (' + tl(r(100000)) + ') sonraki çeyreğe ertele; kapasite artışı gecikir', bedel: r(100000) * 0.04, uygula: function (G, Cx) { Cx[4] -= r(100000); } }
      };
      cikis[4] += r(100000);
      var hesap = function (sec, rotT) {
        var G = giris.slice(), Cx = cikis.slice(), bedel = 0;
        Object.keys(sec).forEach(function (a) { if (!sec[a]) return; ALET[a].uygula(G, Cx, rotT || 0); bedel += a === 'rot' ? (rotT || 0) * 0.04 : ALET[a].bedel; });
        var kasa = [], b = bas; for (var i = 0; i < 8; i++) { b += G[i] - Cx[i]; kasa.push(b); }
        return { kasa: kasa, bedel: bedel, min: Math.min.apply(null, kasa) };
      };
      /* en iyi çözüm: araç kombinasyonları × gereken en küçük rotatif tutar */
      var enIyi = (function () {
        var best = null, A = ['fak', 'ved', 'isk', 'yat'];
        for (var m = 0; m < 16; m++) { var sec = {}; A.forEach(function (a, i) { sec[a] = !!(m & (1 << i)); });
          var h0 = hesap(sec, 0); var rt = h0.min < 0 ? Math.ceil(-h0.min / 1000) * 1000 : 0; if (rt) { sec.rot = true; } var h = hesap(sec, rt); if (h.min < 0) continue; if (!best || h.bedel < best.bedel) best = { sec: sec, rt: rt, bedel: h.bedel }; }
        return best;
      })();
      var sec = {}, rotT = 0;
      var ciz = sahneAc(api, 640, 300, 150, 175);
      var grafik = function (H) {
        var s = 26, g = '<rect width="640" height="300" fill="#FBF1DF"/>', maks = 900000, neg = '', poz = '';
        H.kasa.forEach(function (v, i) {
          var h = Math.max(0.08, Math.abs(v) / maks * 5.2), x = 0.4 + i * 1.75;
          var kut = '<g class="sutun" style="--d:' + (i * 0.06) + 's">' + kutu(x, 0.4, v >= 0 ? 0 : -h, 1.05, 1.05, h, v >= 0 ? '#3E8E5B' : '#C9483B', { s: s }) + '</g>';
          var p = iso(x + 0.5, 1.45, v >= 0 ? h + 0.35 : -h - 0.9, s), q = iso(x + 0.5, 2.4, 0, s);
          var et = '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="600" fill="' + (v >= 0 ? '#0D1838' : '#C9483B') + '">' + nf(v / 1000) + 'b</text><text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 13).toFixed(1) + '" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-weight="700" font-size="10" fill="#6A7593">H' + (i + 1) + '</text>';
          if (v >= 0) poz += kut + et; else neg += kut + et;
        });
        /* sıfır düzlemi: eksiye düşen haftalar camın altında görünür */
        g += neg + '<polygon points="' + C.pts([[0, 0, 0], [14.4, 0, 0], [14.4, 2, 0], [0, 2, 0]], s) + '" fill="rgba(241,226,198,.82)" stroke="#0D1838" stroke-width="1.4"/>' + poz;
        g += '<text x="20" y="24" font-family="Instrument Sans,sans-serif" font-weight="700" font-size="12" fill="#6A7593">hafta sonu kasa bakiyesi · zemin = 0 ₺</text>';
        ciz(g);
      };
      var panel = function () {
        var H = hesap(sec, sec.rot ? rotT : 0); grafik(H);
        api.el.innerHTML = '<div class="kart"><table class="mini-tab nakit-tab"><tr><th></th>' + giris.map(function (v, i) { return '<th>H' + (i + 1) + '</th>'; }).join('') + '</tr><tr><td>Giriş</td>' + giris.map(function (v) { return '<td class="mono">' + nf(v / 1000) + '</td>'; }).join('') + '</tr><tr><td>Çıkış</td>' + cikis.map(function (v, i) { return '<td class="mono' + (i === 3 ? ' kirmizi' : '') + '">' + nf(v / 1000) + '</td>'; }).join('') + '</tr></table><small>bin ₺ · başlangıç kasası ' + tl(bas) + ' · 4. hafta: maaş + SGK + KDV + kira aynı hafta</small></div>' +
          '<div class="kart"><p class="k">Araç kutusu</p><div class="aletler">' + Object.keys(ALET).map(function (a) { return '<label class="alet' + (sec[a] ? ' on' : '') + '"><input type="checkbox" data-al="' + a + '"' + (sec[a] ? ' checked' : '') + '><span><b>' + X(ALET[a].ad) + '</b><small>' + X(ALET[a].ac) + '</small></span><em class="mono">' + (a === 'rot' ? '' : tl(ALET[a].bedel)) + '</em></label>'; }).join('') + '</div>' +
          '<label class="alan" data-rotk' + (sec.rot ? '' : ' hidden') + '><span>Rotatif kredi tutarı (₺)</span><input inputmode="decimal" data-rot value="' + (rotT || '') + '"></label>' +
          '<div class="ozet"><span>En düşük kasa <b class="mono ' + (H.min < 0 ? 'kirmizi' : 'yesil') + '">' + tl(H.min) + '</b></span><span>Toplam bedel <b class="mono">' + tl(H.bedel) + '</b></span></div>' +
          '<div class="dug"><button type="button" class="btn" data-planla>Planı CFO\'ya sun</button></div></div>';
        api.el.querySelectorAll('[data-al]').forEach(function (c) { c.addEventListener('change', function () { sec[c.getAttribute('data-al')] = c.checked; panel(); }); });
        var ri = api.el.querySelector('[data-rot]'); if (ri) ri.addEventListener('change', function () { rotT = Math.max(0, C.sayi(ri.value) || 0); panel(); });
        api.el.querySelector('[data-planla]').addEventListener('click', function () {
          var H2 = hesap(sec, sec.rot ? rotT : 0), ok = H2.min >= 0, oran = enIyi ? H2.bedel / Math.max(1, enIyi.bedel) : 1; if (!enIyi) enIyi = { sec: {}, rt: 0, bedel: H2.bedel };
          var p = !ok ? Math.max(0, 40 + H2.min / 20000) : oran <= 1.05 ? 100 : oran <= 1.3 ? 85 : oran <= 1.8 ? 70 : 55;
          var eniyiAd = Object.keys(enIyi.sec).filter(function (a) { return enIyi.sec[a]; }).map(function (a) { return ALET[a].ad + (a === 'rot' ? ' (' + tl(enIyi.rt) + ')' : ''); }).join(' + ');
          api.bitir(p, 'Nakit akışı planı', [[ok, ok ? 'Kasa hiçbir hafta eksiye düşmedi.' : 'Kasa ' + tl(H2.min) + ' ile eksiye düştü: maaşlar ödenemez.'], [oran <= 1.3, 'Planının bedeli ' + tl(H2.bedel) + '; en ucuz çözüm ' + tl(enIyi.bedel) + ': ' + eniyiAd]], 'Nakit yönetiminde sıra: önce bedava ya da ucuz zamanlama araçları (vade, erteleme), sonra iskonto ve faktoring, en son kredi. Ama kredinin tutarı açığı kapatacak kadar olmalı, fazlası faiz demektir.');
        });
      };
      panel();
      return { ctx: function () { var H = hesap(sec, sec.rot ? rotT : 0); return { rows: [['En düşük kasa', tl(H.min)], ['Bedel', tl(H.bedel)]], about: 'nakit akışı planlıyor' }; } };
    }
  };
  KL.gorev('kobi', nakit);

  /* ======================= MALİYET, BAŞABAŞ, FİYAT ======================= */
  var maliyet = {
    k: 'maliyet', ad: 'Maliyet ve fiyat', kisa: 'Tişörtün birim maliyetini çıkar, başabaş adedini bul, talep eğrisinde kârı en yükseğe çıkaran fiyatı seç.', sure: '~7 dk', xp: 1.1, ekran: 'K/Z',
    sinav: ['İşletme', 'SMMM staj', 'KPSS A'],
    giris: 'Değişken maliyet her tişörtle artar (kumaş, aksesuar, parça başı işçilik); sabit maliyet (kira, maaşlar, amortisman) üretmesen de ödenir. Katkı payı = fiyat − birim değişken maliyet. Başabaş = sabit maliyet / katkı payı.',
    masa: function (x, y, s) { return kutu(x, y, 0, 2.3, 1.2, 0.85, '#8C6E4E', { s: s }) + kutu(x + 0.3, y + 0.3, 0.85, 0.8, 0.6, 0.5, '#D9932B', { s: s }) + kutu(x + 1.3, y + 0.3, 0.85, 0.6, 0.6, 0.25, '#FFFDF8', { s: s }); },
    sorular: ['Katkı payı neden önemli?', 'En yüksek fiyat neden en yüksek kâr değil?'],
    kur: function (api) {
      var kumas = C.tam(70, 110), aks = C.tam(10, 25), isc = C.tam(30, 55), sabit = C.yuvarla(C.rnd(150000, 260000), 5000), fiyat0 = C.yuvarla((kumas + aks + isc) * C.rnd(1.6, 2.1), 5);
      var bdm = kumas + aks + isc, kp = fiyat0 - bdm, bab = sabit / kp;
      var a = C.yuvarla(C.rnd(9000, 13000), 100), b = +(a / (bdm * 3.2)).toFixed(2);   /* talep Q = a − b·P */
      var kar = function (P) { var Q = Math.max(0, a - b * P); return { Q: Q, k: (P - bdm) * Q - sabit }; };
      var Popt = (a / b + bdm) / 2;
      var ciz = sahneAc(api, 640, 300, 190, 96);
      var fabrika = function (P) {
        var K = kar(P), s = 24, g = '<rect width="640" height="300" fill="#FBF1DF"/>' + duz(-1, -1, 0, 10, 8, '#F1E2C6', { s: s, st: '#0D1838' }) + kutu(0, 0, 0, 4, 3, 2.4, '#D9932B', { s: s }) + kutu(0.4, 0.4, 2.4, 0.6, 0.6, 1.4, '#8C6E4E', { s: s });
        g += '<g class="duman"><circle cx="' + iso(0.7, 0.7, 4.2, s)[0] + '" cy="' + iso(0.7, 0.7, 4.2, s)[1] + '" r="8" fill="#fff" opacity=".7"/></g>';
        var n = Math.min(10, Math.round(K.Q / 1000)); for (var i = 0; i < n; i++) g += '<g class="koli" style="--d:' + (i * 0.08) + 's">' + kutu(4.6 + (i % 5) * 0.9, 0.6 + Math.floor(i / 5) * 1, 0, 0.7, 0.7, 0.6, '#C9A27A', { s: s }) + '</g>';
        var by = 210, bx = 430, km = Math.max(1, Math.abs(K.k)) / 600000 * 160;
        g += '<g transform="translate(' + bx + ' ' + by + ')"><path d="M0 0H170" stroke="#0D1838" stroke-width="1.5"/><rect class="kar-bar" x="50" y="' + (K.k >= 0 ? -km : 0) + '" width="70" height="' + km + '" fill="' + (K.k >= 0 ? '#3E8E5B' : '#C9483B') + '" stroke="#0D1838"/><text x="85" y="' + (K.k >= 0 ? -km - 8 : km + 16) + '" text-anchor="middle" font-family="JetBrains Mono" font-size="12" fill="#0D1838">' + (K.k >= 0 ? '+' : '') + nf(K.k / 1000) + 'b ₺</text><text x="85" y="' + (K.k >= 0 ? 18 : -8) + '" text-anchor="middle" font-family="Instrument Sans" font-weight="700" font-size="11" fill="#6A7593">aylık kâr</text></g>';
        g += '<text x="20" y="285" font-family="JetBrains Mono" font-size="12" fill="#0D1838">fiyat ' + tl(P) + ' → talep ' + nf(K.Q) + ' adet/ay</text>';
        ciz(g);
      };
      fabrika(fiyat0);
      var S = { dogru: 0, gecmis: [] };
      api.el.innerHTML = '<div class="kart"><dl class="dl"><dt>Kumaş / adet</dt><dd class="mono">' + tl(kumas) + '</dd><dt>Aksesuar, baskı / adet</dt><dd class="mono">' + tl(aks) + '</dd><dt>Parça başı işçilik</dt><dd class="mono">' + tl(isc) + '</dd><dt>Aylık sabit giderler</dt><dd class="mono">' + tl(sabit) + '</dd><dt>Bugünkü fiyat</dt><dd class="mono">' + tl(fiyat0) + '</dd></dl></div>' +
        '<div class="kart"><label class="alan"><span>1 · Birim değişken maliyet</span><input inputmode="decimal" data-a></label><label class="alan"><span>2 · Katkı payı (bugünkü fiyatla)</span><input inputmode="decimal" data-b></label><label class="alan"><span>3 · Başabaş satış adedi (aylık)</span><input inputmode="decimal" data-c></label><div class="dug"><button type="button" class="btn" data-kont>Kontrol et</button></div><div class="geri-b" data-g></div></div>';
      api.el.querySelector('[data-kont]').addEventListener('click', function () {
        var v1 = C.sayi(api.el.querySelector('[data-a]').value), v2 = C.sayi(api.el.querySelector('[data-b]').value), v3 = C.sayi(api.el.querySelector('[data-c]').value);
        var o1 = C.yakin(v1, bdm, 0.5), o2 = C.yakin(v2, kp, 0.5), o3 = C.yakin(v3, bab, Math.max(2, bab * 0.01)) || Math.ceil(bab) === Math.round(v3);
        S.dogru = o1 + o2 + o3; S.gecmis.push([o1, 'Birim değişken maliyet ' + tl(bdm)], [o2, 'Katkı payı ' + tl(kp)], [o3, 'Başabaş ≈ ' + nf(Math.ceil(bab)) + ' adet']);
        var g = api.el.querySelector('[data-g]'); g.className = 'geri-b'; g.innerHTML = S.gecmis.map(function (x) { return (x[0] ? '✓ ' : '✗ ') + x[1]; }).join('<br>');
        this.disabled = true;
        var d = document.createElement('div'); d.className = 'kart';
        d.innerHTML = '<p class="k">4 · Pazar araştırması: aylık talep ≈ ' + nf(a) + ' − ' + nf(b, 2) + ' × fiyat</p><label class="bc-sl kaydir"><span>Fiyat</span><input type="range" min="' + Math.ceil(bdm) + '" max="' + Math.floor(a / b) + '" step="1" value="' + fiyat0 + '" data-p><output class="mono" data-po>' + tl(fiyat0) + '</output></label><div class="dug"><button type="button" class="btn" data-fiyat>Bu fiyatla çalış</button></div>';
        api.el.appendChild(d);
        var pr = d.querySelector('[data-p]'); pr.addEventListener('input', function () { d.querySelector('[data-po]').textContent = tl(+pr.value); fabrika(+pr.value); });
        d.querySelector('[data-fiyat]').addEventListener('click', function () {
          var P = +pr.value, oran = kar(P).k / kar(Popt).k, fOk = Math.abs(P - Popt) / Popt <= 0.04;
          api.bitir(S.dogru / 3 * 60 + (fOk ? 40 : oran > 0.9 ? 28 : oran > 0.7 ? 15 : 0), 'Maliyet ve fiyat', S.gecmis.concat([[fOk, 'Seçtiğin fiyat ' + tl(P) + ' (kâr ' + tl(kar(P).k) + '); en kârlı fiyat ≈ ' + tl(Math.round(Popt)) + ' (kâr ' + tl(kar(Popt).k) + ')']]), 'Doğrusal talepte en kârlı fiyat, en yüksek fiyatla birim değişken maliyetin ortasındadır: P* = (a/b + bdm) / 2. Fiyatı artırınca birim kâr artar ama satılan adet düşer.');
        });
      });
      return { ctx: function () { return { rows: [['Birim değişken maliyet', '?'], ['Sabit gider', tl(sabit)]], about: 'maliyet ve fiyat hesabı' }; } };
    }
  };
  KL.gorev('kobi', maliyet);
})();
