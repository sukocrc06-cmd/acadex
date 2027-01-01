/* ==========================================================================
   FORMULO · çözümlü vakalar (formulo/assets/formulo-vaka.js), 01.01.2027. Önek fvk-.
   Motor ve BF307 vakası (şirket değerleme, 8 adım); BF202 vakası formulo-vaka-fm.js. Her adımda öğrenci
   önce kendi hesaplar; doğru yazınca ya da çözümü açınca sonraki adım gelir. Sayılar hesap()
   içinde tek yerden üretilir, "Yeni sayılarla" hepsini değiştirir. Yol: #/vaka/<ders>.
   Yeni vaka: FORMULO_VAKA.D[ders] = { ilk, yeni, hesap, adimlar, dosya, son }.
   Şirket ve rakamlar gerçek değildir; yatırım tavsiyesi değildir.
   ========================================================================== */
(function (W) {
  'use strict';
  var pw = Math.pow, v0 = { rf: 20, mrp: 6, bk: 1.5, dk: 40, bd: .1, dv: 25, rd: 22, t: 25, g: 10, S: [1000, 1200, 1380, 1518], m: 20, A: [40, 48, 55, 60], Y: [80, 84, 83, 75], W: [20, 20, 18, 14], C: 60, N: 20, pz: .89 };
  var D = {};
  function en() { return !!W.FORMULO_APP && W.FORMULO_APP.dil() === 'en'; }
  function L(a, b) { return en() ? b : a; }
  function alt(s) { return s.replace(/_([A-Za-z]+)/g, '<sub>$1</sub>'); }   /* β_U → β alt U */
  function f(n, d) { return n.toLocaleString(en() ? 'en-GB' : 'tr-TR', { maximumFractionDigits: d == null ? 2 : d }); }
  function hesap(v) {
    var r = {}, d = v.dv / 100, k = v.dk / 100;
    r.bu = (1 - k) * v.bk + k * v.bd;
    r.be = r.bu + d / (1 - d) * (r.bu - v.bd);
    r.re = v.rf + r.be * v.mrp;
    r.w = (1 - d) * r.re + d * v.rd * (1 - v.t / 100);
    r.E = v.S.map(function (s) { return s * v.m / 100; });
    r.F = r.E.map(function (e, i) { return e * (1 - v.t / 100) + v.A[i] - v.Y[i] - v.W[i]; });
    var deg = function (w, g) { var T = r.F[3] * (1 + g / 100) / ((w - g) / 100), s = T / pw(1 + w / 100, 4); r.F.forEach(function (x, i) { s += x / pw(1 + w / 100, i + 1); }); return { T: T, V: s }; };
    var z = deg(r.w, v.g); r.T = z.T; r.V = z.V; r.D = Math.round(r.V * d / 5) * 5; r.Q = r.V + v.C - r.D; r.P = r.Q / v.N; r.pz = Math.round(r.P * v.pz);
    r.hisse = function (w, g) { return (deg(w, g).V + v.C - r.D) / v.N; };
    return r;
  }
  function sec(a, b, s) { return a + Math.round(Math.random() * (b - a) / s) * s; }   /* a ile b arasında, s adımlı */
  function yeni() {
    var z = sec, k = z(.8, 1.6, .1), o = {};
    for (var i in v0) o[i] = v0[i];
    o.rf = z(16, 28, 1); o.mrp = z(5, 8, .5); o.bk = +z(1.2, 1.8, .1).toFixed(1); o.dk = z(30, 50, 5); o.dv = z(20, 35, 5); o.rd = o.rf + z(1, 3, 1); o.g = z(6, 10, 1); o.m = z(18, 24, 1); o.pz = [.85, .9, 1.12, 1.18][z(0, 3, 1)];
    ['S', 'A', 'Y', 'W'].forEach(function (x) { o[x] = v0[x].map(function (q) { return Math.round(q * k / (x === 'S' ? 10 : 1)) * (x === 'S' ? 10 : 1); }); });
    return o;
  }
  /* adım: [başlık, açıklama, sonucun adı, birim, doğru, çözüm satırı, formül kartı ('#st1-se' başka dersin kartı), ek] */
  function adimlar(v, r) {
    var y = '%', M = L('milyon TL', 'million TL'), d = v.dv / 100;
    return [
      [L('Benzer şirketin betasını borçtan arındır', 'Unlever the comparable firm’s beta'), L('Toros borsada yeni; kendi betası güvenilir değil. Aynı işi yapan şirketin betasından borcun etkisini ayıkla.', 'Toros is newly listed, so its own beta is unreliable. Strip the effect of debt from a comparable firm’s beta.'), 'β_U', '', r.bu, 'β_U = ' + f(1 - v.dk / 100) + ' × ' + f(v.bk) + ' + ' + f(v.dk / 100) + ' × ' + f(v.bd) + ' = <b>' + f(r.bu, 3) + '</b>', 'bu'],
      [L('Betayı Toros’un borcuna göre yeniden kur', 'Relever beta for Toros’s own debt'), L('Toros’un borç oranı farklı. Aynı denklemi özkaynak betası için çöz: β_E = β_U + (D/E)(β_U − β_D).', 'Toros has a different debt ratio. Solve the same equation for equity beta: β_E = β_U + (D/E)(β_U − β_D).'), 'β_E', '', r.be, 'D/E = ' + f(d) + ' ÷ ' + f(1 - d) + ' = ' + f(d / (1 - d), 4) + '<br>β_E = ' + f(r.bu, 3) + ' + ' + f(d / (1 - d), 4) + ' × (' + f(r.bu, 3) + ' − ' + f(v.bd) + ') = <b>' + f(r.be, 3) + '</b>', 'bu'],
      [L('Özkaynak maliyetini bul (CAPM)', 'Find the cost of equity (CAPM)'), L('Ortaklar bu risk için yılda ne kadar getiri ister?', 'What annual return do shareholders require for this risk?'), 'r_E', y, r.re, 'r_E = ' + f(v.rf) + ' + ' + f(r.be, 3) + ' × ' + f(v.mrp) + ' = <b>' + f(r.re) + ' %</b>', 'capm'],
      [L('WACC’yi hesapla', 'Compute the WACC'), L('Borcun faizi gider yazıldığı için vergi kadar ucuzlar.', 'Interest is deductible, so debt is cheaper by the tax rate.'), 'r_wacc', y, r.w, 'r_wacc = ' + f(1 - d) + ' × ' + f(r.re) + ' + ' + f(d) + ' × ' + f(v.rd) + ' × (1 − ' + f(v.t / 100) + ') = <b>' + f(r.w) + ' %</b>', 'wacc'],
      [L('Serbest nakit akışlarını çıkar', 'Work out the free cash flows'), L('Tahmin tablosundan her yılın FCF’sini bul. Kutuya 1. yılınkini yaz.', 'Use the forecast to find each year’s FCF. Enter year 1 in the box.'), 'FCF₁', M, r.F[0], 'FCF₁ = ' + f(r.E[0]) + ' × (1 − ' + f(v.t / 100) + ') + ' + f(v.A[0]) + ' − ' + f(v.Y[0]) + ' − ' + f(v.W[0]) + ' = <b>' + f(r.F[0]) + '</b><br>' + L('Diğer yıllar', 'Other years') + ': ' + r.F.slice(1).map(function (x) { return f(x); }).join(' · '), 'fcf'],
      [L('Devam değerini bul', 'Find the terminal value'), L('4. yıldan sonra nakit akışı her yıl ' + f(v.g) + ' % büyüyor sayılıyor. O yılların 4. yıl sonundaki değeri kaç?', 'After year 4, cash flow is assumed to grow ' + f(v.g) + '% a year. What are those years worth at the end of year 4?'), 'V₄', M, r.T, 'V₄ = ' + f(r.F[3]) + ' × ' + f(1 + v.g / 100) + ' ÷ (' + f(r.w / 100, 4) + ' − ' + f(v.g / 100) + ') = <b>' + f(r.T, 1) + '</b>', 'devam'],
      [L('Hepsini bugüne getir', 'Discount everything to today'), L('Dört yılın nakit akışını ve devam değerini WACC ile iskonto et, topla.', 'Discount the four cash flows and the terminal value at the WACC, then add.'), 'V₀', M, r.V, 'V₀ = ' + r.F.map(function (x, i) { return f(x + (i === 3 ? r.T : 0), 1) + ' ÷ ' + f(1 + r.w / 100, 4) + ['', '²', '³', '⁴'][i]; }).join(' + ') + ' = <b>' + f(r.V, 1) + '</b><br>' + L('Devam değerinin payı', 'Terminal value’s share') + ': ' + f(100 * r.T / pw(1 + r.w / 100, 4) / r.V, 0) + ' %', 'dcf'],
      [L('Hisse değerine geç ve karar ver', 'Get to the share value and decide'), L('Nakdi ekle, borcu çıkar, hisse sayısına böl. Çıkan değeri piyasa fiyatıyla karşılaştır.', 'Add cash, subtract debt, divide by shares. Compare the result with the market price.'), 'P₀', 'TL', r.P, 'P₀ = (' + f(r.V, 1) + ' + ' + f(v.C) + ' − ' + f(r.D) + ') ÷ ' + f(v.N) + ' = <b>' + f(r.P) + ' TL</b><br>' + (r.P > r.pz ? L('Piyasa fiyatı ' + f(r.pz) + ' TL. Bu varsayımlarla hisse değerinin altında fiyatlanıyor.', 'The market price is ' + f(r.pz) + ' TL. Under these assumptions the share trades below its value.') : L('Piyasa fiyatı ' + f(r.pz) + ' TL. Bu varsayımlarla hisse değerinin üstünde fiyatlanıyor.', 'The market price is ' + f(r.pz) + ' TL. Under these assumptions the share trades above its value.')), 'hisse', 1]
    ];
  }
  function duyar(v, r) {
    var w = [-2, 0, 2], g = [-2, 0, 2];
    return '<p>' + L('Varsayımlar iki puan oynarsa hisse değeri ne olur? Satırlar WACC, sütunlar büyüme.', 'What if the assumptions move two points? Rows are WACC, columns are growth.') + '</p><div class="fh-tab" tabindex="0"><table><thead><tr><th scope="col">WACC</th>' + g.map(function (x) { return '<th scope="col">g = ' + f(v.g + x) + ' %</th>'; }).join('') + '</tr></thead><tbody>' + w.map(function (a) { return '<tr><th scope="row">' + f(r.w + a) + ' %</th>' + g.map(function (b) { return '<td' + (!a && !b ? ' class="fvk-orta"' : '') + '>' + f(r.hisse(r.w + a, v.g + b)) + ' TL</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><p>' + L('Aynı şirket, küçük varsayım farkları, çok farklı değerler. Raporda tek sayı değil, aralık ver.', 'Same firm, small changes in assumptions, very different values. Report a range, not one number.') + '</p>';
  }
  function sat(a, b) { return '<dt>' + a + '</dt><dd>' + b + '</dd>'; }
  function dosya(v, r) {
    var M = L(' mn TL', ' mn TL');
    var tab = '<div class="fh-tab" tabindex="0"><table><thead><tr><th scope="col">' + L('milyon TL', 'million TL') + '</th>' + [1, 2, 3, 4].map(function (i) { return '<th scope="col">' + L(i + '. yıl', 'Year ' + i) + '</th>'; }).join('') + '</tr></thead><tbody>' + [[L('Satışlar', 'Sales'), v.S], ['EBIT', r.E], [L('Amortisman', 'Depreciation'), v.A], ['CapEx', v.Y], ['ΔNWC', v.W]].map(function (s) { return '<tr><th scope="row">' + s[0] + '</th>' + s[1].map(function (x) { return '<td>' + f(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return { ust: L('BF307 · 13. hafta vakası', 'BF307 · Week 13 case'), bas: L('Toros Bisiklet kaç lira eder?', 'What is Toros Bicycles worth?'),
      oz: L('Toros Bisiklet uydurma bir şirkettir. Elektrikli bisiklet üretiyor, borsaya yeni girdi. Hissesinin gerçek değerini bulacaksın.', 'Toros Bicycles is a made-up company. It makes electric bikes and has just gone public. You will find what its share is really worth.'),
      kalem:sat(L('Risksiz faiz', 'Risk-free rate'), f(v.rf) + ' %') + sat(L('Piyasa risk primi', 'Market risk premium'), f(v.mrp) + ' %') + sat(L('Benzer şirket: özkaynak betası', 'Comparable: equity beta'), f(v.bk)) + sat(L('Benzer şirket: D/(D+E)', 'Comparable: D/(D+E)'), f(v.dk) + ' %') + sat(L('Borç betası (ikisinde de)', 'Debt beta (both firms)'), f(v.bd)) + sat('Toros: D/(D+E)', f(v.dv) + ' %') + sat(L('Borç maliyeti', 'Cost of debt'), f(v.rd) + ' %') + sat(L('Vergi oranı', 'Tax rate'), f(v.t) + ' %') + sat(L('Uzun dönem büyüme', 'Long-run growth'), f(v.g) + ' %') + sat(L('Nakit', 'Cash'), f(v.C) + M) + sat(L('Borç', 'Debt'), f(r.D) + M) + sat(L('Hisse sayısı', 'Shares'), f(v.N) + L(' mn adet', ' mn')) + sat(L('Piyasa fiyatı', 'Market price'), f(r.pz) + ' TL'),
      tabBas: L('Dört yıllık tahmin', 'Four-year forecast'), tab: tab };
  }
  D.cf = { ilk: v0, yeni: yeni, hesap: hesap, adimlar: adimlar, dosya: dosya, son: duyar };

  /* ---------- motor ---------- */
  function html(id) {
    var X = D[id], v = X.v || (X.v = X.ilk), r = X.hesap(v), T = X.adimlar(v, r), d = X.dosya(v, r), ders = W.FORMULO.dersler.filter(function (q) { return q.id === id; })[0];
    return '<nav class="fo-yol"><a href="#/' + id + '">← ' + L(ders.tr, ders.en) + '</a></nav><header class="fo-ders-bas"><div><span class="fo-eyb">' + d.ust + '</span><h1 class="fo-h1 fo-h1-k">' + d.bas + '</h1></div></header>' +
      '<div class="fvk" style="--c:' + ders.renk + '"><aside class="fvk-dosya"><h2>' + L('Dosya', 'The file') + '</h2><p>' + d.oz + '</p><dl>' + d.kalem + '</dl><button type="button" class="fo-btn" data-fvk-yeni>' + L('Yeni sayılarla', 'New numbers') + '</button></aside>' +
      '<div class="fvk-adimlar"><section class="fvk-adim"><h2>' + d.tabBas + '</h2>' + d.tab + '</section>' +
      T.map(function (a, i) { return '<section class="fvk-adim" data-fvk="' + i + '"' + (i ? ' hidden' : '') + '><h2 tabindex="-1"><i>' + (i + 1) + '/' + T.length + '</i>' + a[0] + '</h2><p>' + alt(a[1]) + '</p><form><label class="fvk-gir"><span>' + alt(a[2]) + ' =</span><input type="text" inputmode="decimal" autocomplete="off" aria-label="' + a[2] + '">' + (a[3] ? '<span>' + a[3] + '</span>' : '') + '</label><button type="submit" class="fo-btn">' + L('Kontrol et', 'Check') + '</button><button type="button" class="fo-btn fo-btn-ince" data-fvk-coz>' + L('Çözümü göster', 'Show solution') + '</button><a class="fo-btn fo-btn-ince" href="#/' + (a[6][0] === '#' ? a[6].slice(1).split('-')[0] + '/' + a[6].slice(1) : id + '/' + id + '-' + a[6]) + '">' + L('Formül kartı', 'Formula card') + '</a></form><p class="fo-dene-c" aria-live="polite"></p><div class="fvk-coz" hidden>' + alt(a[5]) + '</div>' + (a[7] ? '<div data-fvk-son hidden>' + X.son(v, r) + '</div>' : '') + '</section>'; }).join('') + '</div></div>';
  }
  function kur(app, id) {
    var X = D[id], T = X.adimlar(X.v, X.hesap(X.v));
    app.querySelector('[data-fvk-yeni]').addEventListener('click', function () { X.v = X.yeni(); app.innerHTML = html(id); kur(app, id); W.scrollTo(0, 0); var b = app.querySelector('[data-fvk-yeni]'); if (b) b.focus({ preventScroll: true }); });
    T.forEach(function (a, i) {
      var s = app.querySelector('[data-fvk="' + i + '"]'), form = s.querySelector('form'), c = s.querySelector('.fo-dene-c');
      function ac(git) { s.querySelector('.fvk-coz').hidden = false; var q = s.querySelector('[data-fvk-son]'); if (q) q.hidden = false; var n = app.querySelector('[data-fvk="' + (i + 1) + '"]'); if (n && n.hidden) { n.hidden = false; if (git) n.querySelector('input').focus({ preventScroll: true }); } }
      form.addEventListener('submit', function (e) {
        e.preventDefault(); var x = W.FORMULO_HESAP.sayi(form.querySelector('input').value), ok = isFinite(x) && Math.abs(x - a[4]) <= Math.abs(a[4]) * .01;
        c.className = 'fo-dene-c ' + (ok ? 'fo-ok' : 'fo-no');
        c.textContent = ok ? '✓ ' + L('Doğru!', 'Correct!') : !isFinite(x) ? L('Bir sayı yaz.', 'Enter a number.') : a[3] === '%' && Math.abs(x * 100 - a[4]) <= Math.abs(a[4]) * .01 ? L('Hesabın doğru, yüzde olarak yaz: ' + f(a[4]) + '.', 'Right idea; write it as a percentage: ' + f(a[4]) + '.') : '✗ ' + L('Olmadı. Bir daha dene ya da çözümü aç.', 'Not quite. Try again or open the solution.');
        if (ok) ac(true);
      });
      s.querySelector('[data-fvk-coz]').addEventListener('click', function () { ac(false); });
    });
  }
  W.FORMULO_VAKA = { D: D, html: html, kur: kur, L: L, f: f, sat: sat, sec: sec };
})(window);
