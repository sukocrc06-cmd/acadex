/* ==========================================================================
   FORMULO · BF202 vakası (formulo/assets/formulo-vaka-fm.js), 01.01.2027
   Uydurma bir mobilya üreticisi: oranlardan nakit dönüşüm süresine, oradan gereken dış kaynağa
   ve borç mu hisse mi kararına 8 adım. Motor: formulo-vaka.js.
   Şirket ve rakamlar gerçek değildir; yatırım tavsiyesi değildir.
   ========================================================================== */
(function (W) {
  'use strict';
  var K = W.FORMULO_VAKA, L = K.L, f = K.f, sat = K.sat, z = K.sec;
  var v0 = { S: 1200, C: 840, inv: 140, rec: 150, pay: 92, acc: 28, cash: 40, fix: 470, g: 25, m: 9, b: 60, hd: 36, is: 3, idg: 10, vd: 45, rb: 28, N: 40, I: 30, P: 12, t: 25 };
  function hesap(v) {
    var r = {};
    r.dso = v.rec / v.S * 365; r.icp = v.inv / v.C * 365; r.pdp = v.pay / v.C * 365; r.ccc = r.icp + r.dso - r.pdp;
    r.ser = (r.dso - v.hd) * v.S / 365;
    r.A = v.cash + v.rec + v.inv + v.fix; r.Lk = v.pay + v.acc; r.S1 = v.S * (1 + v.g / 100);
    r.ni = r.S1 * v.m / 100; r.afn = (r.A - r.Lk) * v.g / 100 - r.ni * v.b / 100;
    r.tc = v.is / (1 - v.is / 100) * 365 / (v.vd - v.idg);
    r.F = Math.round(r.afn - r.ser); r.Ns = v.N + r.F / v.P; r.Id = v.I + r.F * v.rb / 100;
    r.e = (r.Ns * r.Id - v.N * v.I) / (r.Ns - v.N); r.E = Math.round(r.ni / (1 - v.t / 100) + v.I);
    r.eD = function (x) { return (x - r.Id) * (1 - v.t / 100) / v.N; }; r.eS = function (x) { return (x - v.I) * (1 - v.t / 100) / r.Ns; };
    return r;
  }
  function yeni() {
    for (var i = 0; i < 200; i++) {
      var o = {}, k; for (k in v0) o[k] = v0[k];
      o.S = z(900, 2400, 50); o.C = Math.round(o.S * z(62, 74, 1) / 100); o.inv = Math.round(o.C * z(50, 85, 5) / 365); o.rec = Math.round(o.S * z(42, 65, 1) / 365); o.pay = Math.round(o.C * z(28, 42, 1) / 365); o.acc = Math.round(o.S * z(15, 30, 5) / 1000); o.cash = Math.round(o.S * .03); o.fix = Math.round(o.S * z(36, 46, 1) / 100);
      o.g = z(20, 35, 5); o.m = z(6, 10, 1); o.b = z(50, 70, 10); o.hd = z(30, 38, 1); o.is = z(2, 3, .5); o.vd = z(40, 60, 5); o.rb = z(22, 34, 1); o.N = z(30, 80, 5); o.I = z(20, 50, 5); o.P = z(8, 22, 1);
      var r = hesap(o); if (r.F >= 20 && r.ser > 5 && r.e > 0 && r.eD(r.E) > .2) return o;
    }
    return v0;
  }
  function adimlar(v, r) {
    var M = L('milyon TL', 'million TL'), G = L('gün', 'days'), y = '%', bor = r.eD(r.E) > r.eS(r.E);
    return [
      [L('Müşteriden para kaç günde geliyor?', 'How long do customers take to pay?'), L('Ortalama tahsil süresini (DSO) bul.', 'Find days sales outstanding (DSO).'), 'DSO', G, r.dso, 'DSO = ' + f(v.rec) + ' ÷ (' + f(v.S) + ' ÷ 365) = <b>' + f(r.dso, 1) + '</b><br>' + L('Sektör ortalaması ' + v.hd + ' gün: Kuzey parasını geç topluyor.', 'The industry average is ' + v.hd + ' days: Kuzey collects slowly.'), 'dso'],
      [L('Mal depoda kaç gün bekliyor?', 'How long does stock sit in the warehouse?'), L('Stokta kalma süresi, stokların günlük satılan mal maliyetine bölümüdür.', 'Divide inventory by daily cost of goods sold.'), 'ICP', G, r.icp, 'ICP = ' + f(v.inv) + ' ÷ (' + f(v.C) + ' ÷ 365) = <b>' + f(r.icp, 1) + '</b>', 'stok'],
      [L('Nakit dönüşüm süresini bul', 'Find the cash conversion cycle'), L('Önce satıcılara kaç günde ödediğini hesapla, sonra üç süreyi birleştir.', 'First find how long the firm takes to pay suppliers, then combine the three periods.'), 'CCC', G, r.ccc, 'PDP = ' + f(v.pay) + ' ÷ (' + f(v.C) + ' ÷ 365) = ' + f(r.pdp, 1) + '<br>CCC = ' + f(r.icp, 1) + ' + ' + f(r.dso, 1) + ' − ' + f(r.pdp, 1) + ' = <b>' + f(r.ccc, 1) + '</b>', 'ccc'],
      [L('Tahsilatı hızlandırırsan ne kadar nakit çıkar?', 'How much cash would faster collection free?'), L('DSO sektör ortalamasına inerse alacaklara bağlı paranın bir kısmı serbest kalır.', 'If DSO falls to the industry average, part of the money tied up in receivables is released.'), L('Serbest nakit', 'Cash freed'), M, r.ser, L('Serbest nakit', 'Cash freed') + ' = (' + f(r.dso, 2) + ' − ' + f(v.hd) + ') × ' + f(v.S) + ' ÷ 365 = <b>' + f(r.ser, 1) + '</b>', 'alacak'],
      [L('Büyüme için ne kadar dış kaynak gerekiyor?', 'How much outside money does growth need?'), L('Bütün varlıklar tam kapasitede, satışla birlikte büyüyor. AFN formülünü kullan.', 'All assets are at full capacity and grow with sales. Use the AFN formula.'), 'AFN', M, r.afn, 'A* = ' + f(r.A) + ', L* = ' + f(r.Lk) + '<br>AFN = (' + f(r.A) + ' − ' + f(r.Lk) + ') × ' + f(v.g / 100) + ' − ' + f(v.m / 100) + ' × ' + f(r.S1) + ' × ' + f(v.b / 100) + ' = <b>' + f(r.afn, 1) + '</b>', 'afn'],
      [L('Satıcının iskontosunu kaçırmak kaça mal oluyor?', 'What does skipping the supplier discount cost?'), L('Satıcı ' + v.idg + ' gün içinde ödemeye ' + f(v.is) + ' % iskonto veriyor, vade ' + v.vd + ' gün. Nominal yıllık maliyeti bul.', 'The supplier offers ' + f(v.is) + '% off for payment within ' + v.idg + ' days; the full term is ' + v.vd + ' days. Find the nominal annual cost.'), L('Maliyet', 'Cost'), y, r.tc, f(v.is) + ' ÷ ' + f(100 - v.is) + ' × 365 ÷ (' + v.vd + ' − ' + v.idg + ') = <b>' + f(r.tc, 1) + ' %</b><br>' + (r.tc > v.rb ? L('Banka faizi ' + v.rb + ' %. Krediyle peşin ödemek daha ucuz.', 'The bank charges ' + v.rb + '%. Borrowing to pay early is cheaper.') : L('Banka faizi ' + v.rb + ' %. Vadeyi sonuna kadar kullanmak daha ucuz.', 'The bank charges ' + v.rb + '%. Using the full term is cheaper.')), 'satici'],
      [L('Borç mu, hisse mi? Kayıtsızlık noktası', 'Debt or stock? The indifference point'), L('Serbest kalan nakit düşülünce ' + f(r.F) + ' milyon TL kalıyor. Bu para ya ' + v.rb + ' % faizle borçlanılacak ya da ' + f(v.P) + ' TL’den hisse satılacak. İki planın EPS’sini eşitleyen EBIT’i bul.', 'After using the freed cash, ' + f(r.F) + ' million TL is still needed. Borrow it at ' + v.rb + '% or sell shares at ' + f(v.P) + ' TL. Find the EBIT at which both plans give the same EPS.'), 'EBIT*', M, r.e, L('Hisse planı', 'Stock plan') + ': N = ' + f(v.N) + ' + ' + f(r.F) + ' ÷ ' + f(v.P) + ' = ' + f(r.Ns, 2) + '<br>' + L('Borç planı', 'Debt plan') + ': Int = ' + f(v.I) + ' + ' + f(r.F) + ' × ' + f(v.rb / 100) + ' = ' + f(r.Id, 2) + '<br>EBIT* = (' + f(r.Ns, 2) + ' × ' + f(r.Id, 2) + ' − ' + f(v.N) + ' × ' + f(v.I) + ') ÷ ' + f(r.Ns - v.N, 2) + ' = <b>' + f(r.e, 1) + '</b>', 'kayitsiz'],
      [L('Borç planında EPS kaç olur? Karar ver', 'What is EPS under debt? Decide'), L('Gelecek yıl beklenen EBIT ' + f(r.E) + ' milyon TL.', 'Expected EBIT for next year is ' + f(r.E) + ' million TL.'), 'EPS', 'TL', r.eD(r.E), L('Borç', 'Debt') + ': (' + f(r.E) + ' − ' + f(r.Id, 2) + ') × ' + f(1 - v.t / 100) + ' ÷ ' + f(v.N) + ' = <b>' + f(r.eD(r.E)) + ' TL</b><br>' + L('Hisse', 'Stock') + ': (' + f(r.E) + ' − ' + f(v.I) + ') × ' + f(1 - v.t / 100) + ' ÷ ' + f(r.Ns, 2) + ' = ' + f(r.eS(r.E)) + ' TL<br>' + (bor ? L('Beklenen EBIT kayıtsızlık noktasının üstünde: borç daha yüksek EPS veriyor.', 'Expected EBIT is above the indifference point: debt gives higher EPS.') : L('Beklenen EBIT kayıtsızlık noktasının altında: hisse daha yüksek EPS veriyor.', 'Expected EBIT is below the indifference point: stock gives higher EPS.')), 'eps', 1]
    ];
  }
  function son(v, r) {
    return '<p>' + L('EBIT beklendiği gibi gelmezse ne olur?', 'What if EBIT does not turn out as expected?') + '</p><div class="fh-tab" tabindex="0"><table><thead><tr><th scope="col">EBIT</th><th scope="col">' + L('EPS, borç', 'EPS, debt') + '</th><th scope="col">' + L('EPS, hisse', 'EPS, stock') + '</th></tr></thead><tbody>' + [-40, -20, 0, 20, 40].map(function (k) { var x = r.E * (1 + k / 100); return '<tr><th scope="row">' + f(x, 0) + ' (' + (k > 0 ? '+' : '') + k + ' %)</th><td>' + f(r.eD(x)) + ' TL</td><td>' + f(r.eS(x)) + ' TL</td></tr>'; }).join('') + '</tbody></table></div><p>' + L('Borç, iyi yılda kazancı, kötü yılda düşüşü büyütür. Yüksek EPS’ye bakıp karar verme; şirketin kötü bir yılı kaldırıp kaldıramayacağını da sor.', 'Debt magnifies gains in good years and falls in bad ones. Do not decide on EPS alone; ask whether the firm could survive a bad year.') + '</p>';
  }
  function dosya(v, r) {
    var mn = ' mn TL', satir = function (a, b) { return '<tr><th scope="row">' + a + '</th><td>' + f(b) + '</td></tr>'; };
    return { ust: L('BF202 · çözümlü vaka', 'BF202 · worked case'), bas: L('Kuzey Mobilya büyüyebilir mi?', 'Can Kuzey Furniture grow?'),
      oz: L('Kuzey Mobilya uydurma bir şirkettir. Siparişleri artıyor ama kasası hep dar. Paranın nerede takıldığını bulacak, büyümeyi nasıl finanse edeceğine karar vereceksin.', 'Kuzey Furniture is a made-up company. Orders are rising but cash is always tight. Find where the money is stuck and decide how to finance growth.'),
      kalem: sat(L('Satış büyümesi', 'Sales growth'), f(v.g) + ' %') + sat(L('Net kâr marjı', 'Profit margin'), f(v.m) + ' %') + sat(L('Dağıtılmayan kâr', 'Retention ratio'), f(v.b) + ' %') + sat(L('Sektörün DSO’su', 'Industry DSO'), v.hd + L(' gün', ' days')) + sat(L('Satıcının koşulu', 'Supplier terms'), f(v.is) + '/' + v.idg + ', net ' + v.vd) + sat(L('Banka faizi', 'Bank rate'), v.rb + ' %') + sat(L('Hisse sayısı', 'Shares'), f(v.N) + L(' mn adet', ' mn')) + sat(L('Hisse fiyatı', 'Share price'), f(v.P) + ' TL') + sat(L('Mevcut faiz gideri', 'Current interest'), f(v.I) + mn) + sat(L('Vergi oranı', 'Tax rate'), f(v.t) + ' %'),
      tabBas: L('Bu yılın tabloları (milyon TL)', 'This year’s statements (million TL)'), tab: '<div class="fh-tab" tabindex="0"><table><tbody>' + satir(L('Satışlar', 'Sales'), v.S) + satir(L('Satılan malın maliyeti', 'Cost of goods sold'), v.C) + satir(L('Nakit', 'Cash'), v.cash) + satir(L('Ticari alacaklar', 'Receivables'), v.rec) + satir(L('Stoklar', 'Inventory'), v.inv) + satir(L('Duran varlıklar', 'Fixed assets'), v.fix) + satir(L('Ticari borçlar', 'Payables'), v.pay) + satir(L('Tahakkuk eden giderler', 'Accruals'), v.acc) + '</tbody></table></div>' };
  }
  K.D.fm = { ilk: v0, yeni: yeni, hesap: hesap, adimlar: adimlar, dosya: dosya, son: son };
})(window);
