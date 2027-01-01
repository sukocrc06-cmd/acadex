/* ==========================================================================
   FORMULO · hesap tabloları (formulo/assets/formulo-hesap.js), 01.01.2027. Önek fh-.
   Çok adımlı hesaplar: kredi planı, proje nakit akışı ve NPV, WACC, şirket değerleme. Yol: #/hesap ve #/hesap/<kimlik>. Her şey tarayıcıda hesaplanır,
   hiçbir veri gönderilmez. Tanım: alan satırı 'anahtar|tr|en|birim|başlangıç', metin kutusu m.
   hesap(v, L) → { oz: [[ad, değer]], bas: [...], sat: [[...]], not, vurgu: satır no listesi }.
   ========================================================================== */
(function (W) {
  'use strict';
  var D = W.document, FO = W.FORMULO, pw = Math.pow;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function dil() { return (W.FORMULO_APP && W.FORMULO_APP.dil()) || 'tr'; }
  function L(a, b) { return dil() === 'en' ? b : a; }
  function f(n, d) { if (n == null || !isFinite(n)) return '—'; if (Math.abs(n) < 5e-10) n = 0; return n.toLocaleString(dil() === 'en' ? 'en-GB' : 'tr-TR', { maximumFractionDigits: d == null ? 2 : d, minimumFractionDigits: d == null && Math.abs(n) >= 100 ? 2 : 0 }); }
  /* sayı okuma: 1.234,5 · 1234.5 · 1,5 · −3 */
  function sayi(s) {
    s = String(s).trim().replace(/[−–]/g, '-').replace(/[\s\u202f%₺$]/g, ''); if (!s) return NaN;
    if (/,/.test(s) && /\./.test(s)) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (/,/.test(s)) s = s.replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s) && dil() !== 'en') s = s.replace(/\./g, '');
    return /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? +s : NaN;
  }
  function satirlar(m) { return String(m).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function parca(s) { return s.split(/[\s;|\t]+/).filter(Boolean); }
  function dizi(m) { return String(m).split(/[\s;]+/).filter(Boolean).map(function (s) { return sayi(s.replace(/,$/, '')); }); }
  function hata(tr, en) { throw { soyle: L(tr, en) }; }
  function ivo(A) { var g = function (r) { return A.reduce(function (t, x, i) { return t + x / pw(1 + r, i); }, 0); }, a = -.9, b = 10, n = 400, s = null, o = g(a), K = []; for (var i = 1; i <= n; i++) { var x = a + (b - a) * i / n, y = g(x); if (o * y < 0) { var lo = a + (b - a) * (i - 1) / n, hi = x; for (var j = 0; j < 80; j++) { s = (lo + hi) / 2; if (g(lo) * g(s) <= 0) hi = s; else lo = s; } K.push(s); } o = y; } return K; }

  var T = [
    { id: 'kredi', d: ['cf'], tr: 'Kredi ödeme planı', en: 'Loan schedule', ac: ['Taksit, faiz, vergi ve kalan anapara ay ay.', 'Payment, interest, tax and balance month by month.'],
      al: ['K|Kredi tutarı|Loan amount|TL|100000', 'r|Aylık faiz|Monthly rate|%|3', 'n|Vade|Term|ay/months|12', 'v|Faiz üzerindeki vergi ve fon (BSMV + KKDF)|Tax and levy on interest|%|0'], sec: ['y', ['esit', 'Eşit taksit', 'Equal payment'], ['ana', 'Eşit anapara', 'Equal principal']],
      hesap: function (v) {
        var n = Math.round(v.n), r = v.r / 100, e = r * (1 + v.v / 100), k = v.K, S = [], tf = 0, tv = 0, tt = 0; if (!(n >= 1 && n <= 480)) hata('Vade 1 ile 480 ay arasında olmalı.', 'The term must be 1 to 480 months.'); if (!(v.K > 0) || r < 0) hata('Kredi tutarı ve faiz artı olmalı.', 'Loan and rate must be positive.');
        var q = e ? v.K * e / (1 - pw(1 + e, -n)) : v.K / n;
        for (var i = 1; i <= n; i++) { var fa = k * r, ve = fa * v.v / 100, an = v.y === 'ana' ? v.K / n : q - fa - ve; k -= an; tf += fa; tv += ve; tt += an + fa + ve; S.push([i, f(an + fa + ve), f(an), f(fa), f(ve), f(Math.abs(k) < .005 ? 0 : k)]); }
        return { oz: [[v.y === 'ana' ? L('İlk taksit', 'First payment') : L('Aylık taksit', 'Monthly payment'), S[0][1] + ' TL'], [L('Toplam ödeme', 'Total paid'), f(tt) + ' TL'], [L('Toplam faiz', 'Total interest'), f(tf) + ' TL'], [L('Toplam vergi', 'Total tax'), f(tv) + ' TL'], [L('Yıllık maliyet (bileşik)', 'Annual cost (compound)'), f(100 * (pw(1 + e, 12) - 1)) + ' %']],
          bas: [L('Ay', 'Month'), L('Taksit', 'Payment'), L('Anapara', 'Principal'), L('Faiz', 'Interest'), L('Vergi', 'Tax'), L('Kalan', 'Balance')], sat: S, not: L('Vergi oranları kredi türüne göre değişir; bankanın verdiği oranı gir. Dosya masrafı ve sigorta içermez.', 'Tax rates depend on the loan type; enter your bank’s figures. Fees and insurance are excluded.') };
      } },
    { id: 'proje', d: ['cf'], tr: 'Proje nakit akışı ve NPV', en: 'Project cash flow and NPV', ac: ['Yatırımdan serbest nakit akışına, oradan NPV ve IRR’ye yıl yıl.', 'From investment to free cash flow, NPV and IRR, year by year.'],
      al: ['I|Yatırım tutarı|Initial investment|bin TL/thousand TL|3000', 'n|Proje ömrü|Project life|yıl/years|5', 'S|1. yıl satışları|Year 1 sales|bin TL/thousand TL|4000', 'g|Satışların yıllık artışı|Annual sales growth|%|10', 'c|Nakit maliyetler (satışların yüzdesi)|Cash costs (% of sales)|%|60', 'F|Yıllık sabit gider|Annual fixed cost|bin TL/thousand TL|500', 'w|İşletme sermayesi (gelecek yıl satışlarının yüzdesi)|Working capital (% of next year’s sales)|%|10', 'H|Son yıl hurda satışı|Salvage in the last year|bin TL/thousand TL|200', 't|Vergi oranı|Tax rate|%|25', 'r|Sermaye maliyeti|Cost of capital|%|20'],
      hesap: function (v) {
        var n = Math.round(v.n), t = v.t / 100, q = 1 + v.r / 100, dep = v.I / n, S = [], A = [], b = 0, sat = function (i) { return i < 1 || i > n ? 0 : v.S * pw(1 + v.g / 100, i - 1); };
        if (!(n >= 1 && n <= 30)) hata('Proje ömrü 1 ile 30 yıl arasında olmalı.', 'Project life must be 1 to 30 years.'); if (!(v.I > 0) || q <= 0) hata('Yatırım ve sermaye maliyeti artı olmalı.', 'Investment and cost of capital must be positive.');
        for (var i = 0; i <= n; i++) { var s = sat(i), e = i ? s * (1 - v.c / 100) - v.F - dep : 0, dn = v.w / 100 * (sat(i + 1) - s), h = i === n ? v.H * (1 - t) : 0, x = e * (1 - t) + (i ? dep : -v.I) - dn + h, p = x / pw(q, i); b += p; A.push(x); S.push([i, f(s), f(e), f(e * (1 - t)), i ? f(dep) : '', i ? '' : f(-v.I), f(-dn), h ? f(h) : '', f(x), f(p)]); }
        var K = ivo(A), o = 0, pg = null; A.forEach(function (x, i) { var eo = o; o += x; if (i && eo < 0 && o >= 0 && pg == null) pg = i - eo / x - 1; });
        return { oz: [['NPV', f(b) + L(' bin TL', ' thousand TL')], ['IRR', K.length ? K.map(function (x) { return f(100 * x) + ' %'; }).join(' · ') : '—'], [L('Geri ödeme', 'Payback'), pg == null ? '—' : f(pg) + L(' yıl', ' years')], [L('Karar', 'Decision'), b > 0 ? L('kabul', 'accept') : L('ret', 'reject')]],
          bas: [L('Yıl', 'Year'), L('Satış', 'Sales'), 'EBIT', 'EBIT(1−τ)', L('+ Amortisman', '+ Depreciation'), 'CapEx', '−ΔNWC', L('Hurda', 'Salvage'), 'FCF', 'PV'], sat: S, not: L('Amortisman normal yöntemle sıfıra iner, hurda satışının tamamı vergilenir, işletme sermayesi son yıl geri döner. Zarar yılında vergi tasarrufu oluştuğu varsayılır (şirketin başka kârı vardır). Faiz giderini ekleme: o sermaye maliyetinin içinde.', 'Straight-line depreciation to zero, salvage fully taxed, working capital recovered in the last year. Losses are assumed to save tax elsewhere in the firm. Leave out interest: it is in the cost of capital.') };
      } },
    { id: 'wacc', d: ['cf'], tr: 'WACC hesabı', en: 'WACC calculation', ac: ['CAPM’den özkaynak maliyetine, oradan ağırlıklı ortalamaya.', 'From CAPM to the cost of equity, then the weighted average.'],
      al: ['E|Özkaynağın piyasa değeri|Market value of equity|milyon TL/million TL|1200', 'D|Borcun piyasa değeri|Market value of debt|milyon TL/million TL|800', 'f|Risksiz faiz|Risk-free rate|%|20', 'b|Beta|Beta||1,2', 'm|Piyasa risk primi|Market risk premium|%|8', 'd|Borç maliyeti|Cost of debt|%|24', 't|Vergi oranı|Tax rate|%|25'],
      hesap: function (v) { var V = v.E + v.D, e = v.f + v.b * v.m, d = v.d * (1 - v.t / 100), a = v.E / V, c = v.D / V, w = a * e + c * d; if (!(V > 0) || v.E < 0 || v.D < 0) hata('Özkaynak ve borç eksi olamaz, toplamı artı olmalı.', 'Equity and debt cannot be negative and must sum to a positive value.');
        return { oz: [['WACC', f(w) + ' %'], [L('Özkaynak maliyeti (CAPM)', 'Cost of equity (CAPM)'), f(e) + ' %'], [L('Vergi öncesi WACC', 'Pretax WACC'), f(a * e + c * v.d) + ' %'], [L('Vergi kalkanının etkisi', 'Tax shield effect'), '−' + f(c * (v.d - d)) + L(' puan', ' points')]], bas: [L('Kaynak', 'Source'), L('Değer', 'Value'), L('Ağırlık', 'Weight'), L('Maliyet', 'Cost'), L('Vergi sonrası', 'After tax'), L('Katkı', 'Contribution')], sat: [[L('Özkaynak', 'Equity'), f(v.E), f(100 * a) + ' %', f(e) + ' %', f(e) + ' %', f(a * e) + ' %'], [L('Borç', 'Debt'), f(v.D), f(100 * c) + ' %', f(v.d) + ' %', f(d) + ' %', f(c * d) + ' %'], [L('Toplam', 'Total'), f(V), '100 %', '', '', f(w) + ' %']], vurgu: [2], not: L('Ağırlıklar piyasa değeriyle alınır. WACC yalnızca şirketin ortalama riskindeki projeler için kullanılır.', 'Use market-value weights. WACC suits only projects with the firm’s average risk.') }; } },
    { id: 'degerleme', d: ['cf'], tr: 'Şirket değerleme (DCF)', en: 'Firm valuation (DCF)', ac: ['Serbest nakit akışlarından firma değerine ve hisse fiyatına.', 'From free cash flows to enterprise value and share price.'],
      al: ['k|WACC|WACC|%|25', 'g|Uzun dönem büyüme|Long-run growth|%|10', 'C|Nakit|Cash|milyon TL/million TL|300', 'D|Borç|Debt|milyon TL/million TL|800', 'N|Hisse sayısı|Shares outstanding|milyon adet/million shares|50'], m: ['a', 'Serbest nakit akışları (1. yıldan başla, boşlukla ya da alt alta)', 'Free cash flows (from year 1, separated by spaces or lines)', '250 300 345 380'],
      hesap: function (v) { var A = dizi(v.a), n = A.length; if (!n || A.some(isNaN)) hata('En az bir serbest nakit akışı gir.', 'Enter at least one free cash flow.'); if (!(v.k > v.g)) hata('WACC, uzun dönem büyümeden büyük olmalı.', 'WACC must exceed long-run growth.'); if (!(v.N > 0)) hata('Hisse sayısı artı olmalı.', 'Shares must be positive.');
        var dg = function (k, g) { var q = 1 + k / 100, s = 0; A.forEach(function (x, i) { s += x / pw(q, i + 1); }); var T = A[n - 1] * (1 + g / 100) / ((k - g) / 100); return { T: T, PT: T / pw(q, n), V: s + T / pw(q, n) }; }, r = dg(v.k, v.g), P = function (x) { return (x.V + v.C - v.D) / v.N; }, S = A.map(function (x, i) { return [i + 1, f(x), f(1 / pw(1 + v.k / 100, i + 1), 4), f(x / pw(1 + v.k / 100, i + 1))]; }); S.push([L('Devam değeri', 'Terminal value'), f(r.T), f(1 / pw(1 + v.k / 100, n), 4), f(r.PT)]); S.push([L('Firma değeri', 'Enterprise value'), '', '', f(r.V)]);
        var u = [[-2, 0], [2, 0], [0, -2], [0, 2]].map(function (z) { var k = v.k + z[0], g = v.g + z[1]; return k > g ? f(P(dg(k, g))) : '—'; });
        return { oz: [[L('Firma değeri', 'Enterprise value'), f(r.V) + L(' milyon TL', ' million TL')], [L('Özkaynak değeri', 'Equity value'), f(r.V + v.C - v.D) + L(' milyon TL', ' million TL')], [L('Hisse değeri', 'Share value'), f(P(r)) + ' TL'], [L('Devam değerinin payı', 'Terminal value share'), f(100 * r.PT / r.V, 1) + ' %'], [L('WACC −2 / +2 puan', 'WACC −2 / +2 points'), u[0] + ' / ' + u[1] + ' TL'], [L('g −2 / +2 puan', 'g −2 / +2 points'), u[2] + ' / ' + u[3] + ' TL']], bas: [L('Yıl', 'Year'), 'FCF', L('Çarpan', 'Factor'), 'PV'], sat: S, vurgu: [S.length - 1], not: L('Sonuç varsayımlara çok duyarlıdır; son iki kutu bunu gösterir. Ders çalışmasıdır, yatırım tavsiyesi değildir.', 'The result is very sensitive to assumptions, as the last two boxes show. This is study material, not investment advice.') }; } }
  ];
  function bul(id) { return T.filter(function (x) { return x.id === id; })[0]; }
  function ad(x) { return L(x.tr, x.en); }
  function kartHTML(x) { var d = FO.dersler.filter(function (q) { return q.id === x.d[0]; })[0]; return '<a class="fh-kart" href="#/hesap/' + x.id + '" style="--c:' + (d ? d.renk : '#0E6F7C') + '"><b>' + esc(ad(x)) + '</b><span>' + esc(L(x.ac[0], x.ac[1])) + '</span></a>'; }
  function dersIcin(id) { return T.filter(function (x) { return x.d.indexOf(id) > -1; }); }
  function html(id) {
    var x = bul(id), yol = '<nav class="fo-yol"><a href="#/' + (x ? 'hesap' : '') + '">' + (x ? '← ' + L('Hesap tabloları', 'Calculators') : L('← Masa', '← Desk')) + '</a></nav>';
    if (!x) return yol + '<header class="fo-ders-bas"><h1 class="fo-h1 fo-h1-k">' + L('Hesap tabloları', 'Calculators') + ' <span>' + L('çok adımlı hesaplar, satır satır', 'multi-step calculations, line by line') + '</span></h1></header><div class="fh-liste">' + T.map(kartHTML).join('') + '</div>';
    return yol + '<header class="fo-ders-bas"><h1 class="fo-h1 fo-h1-k">' + esc(ad(x)) + ' <span>' + esc(L(x.ac[0], x.ac[1])) + '</span></h1></header>' +
      '<div class="fh" data-fh="' + x.id + '"><form class="fh-form" data-fh-form>' + (x.sec ? '<div class="fh-sec" role="group">' + x.sec.slice(1).map(function (s, i) { return '<button type="button" data-fh-sec="' + s[0] + '" aria-pressed="' + (i === 0) + '">' + esc(L(s[1], s[2])) + '</button>'; }).join('') + '</div>' : '') +
      x.al.map(function (s) { var p = s.split('|'), b = p[3].split('/'); if (p[3] === 'TL/$') b = [p[3]]; return '<label class="fh-al"><span>' + esc(L(p[1], p[2])) + '</span><span class="fh-gir"><input type="text" inputmode="decimal" autocomplete="off" name="' + p[0] + '" value="' + esc(dil() === 'en' ? p[4].replace(',', '.') : p[4]) + '"><em>' + esc(L(b[0], b[1] || b[0])) + '</em></span></label>'; }).join('') +
      (x.m ? '<label class="fh-al fh-metin"><span>' + esc(L(x.m[1], x.m[2])) + '</span><textarea name="' + x.m[0] + '" rows="' + Math.max(3, x.m[3].split('\n').length + 1) + '" spellcheck="false">' + esc(dil() === 'en' ? x.m[3].replace(/(\d),(\d)/g, '$1.$2') : x.m[3]) + '</textarea></label>' : '') +
      '<p class="fh-hata" data-fh-hata role="alert" hidden></p></form><div class="fh-son"><div class="fh-oz" data-fh-oz aria-live="polite"></div><div class="fh-tab" data-fh-tab tabindex="0"></div><p class="fo-not" data-fh-not hidden></p><div class="fo-kart-alt"><button type="button" class="fo-btn" data-fh-kopya>' + L('Tabloyu kopyala', 'Copy table') + '</button><button type="button" class="fo-btn fo-btn-ince" data-fh-yaz>' + L('Yazdır / PDF', 'Print / PDF') + '</button></div></div></div>' +
      '<section class="fh-ilgili"><h2>' + L('İlgili dersler', 'Related courses') + '</h2>' + x.d.map(function (i) { var d = FO.dersler.filter(function (q) { return q.id === i; })[0]; return d ? '<a class="fo-btn fo-btn-ince" href="#/' + i + '">' + esc(L(d.tr, d.en)) + '</a>' : ''; }).join('') + '</section>';
  }
  function kur(app, id) {
    var x = bul(id); if (!x) return; var form = app.querySelector('[data-fh-form]'), son = null, sec = x.sec ? x.sec[1][0] : null, q = function (s) { return app.querySelector(s); };
    function hesapla() {
      var v = {}, h = q('[data-fh-hata]'); x.al.forEach(function (s) { var k = s.split('|')[0]; v[k] = sayi(form.elements[k].value); }); if (x.m) v[x.m[0]] = form.elements[x.m[0]].value; if (x.sec) v[x.sec[0]] = sec;
      try { x.al.forEach(function (s) { var p = s.split('|'); if (isNaN(v[p[0]])) hata('Sayı gir: ' + p[1], 'Enter a number: ' + p[2]); }); son = x.hesap(v); h.hidden = true; }
      catch (e) { if (!e || !e.soyle) { if (W.console) W.console.error(e); } h.textContent = (e && e.soyle) || L('Hesaplanamadı; girdileri denetle.', 'Could not compute; check the inputs.'); h.hidden = false; app.querySelector('.fh-son').classList.add('fh-soluk'); return; }
      app.querySelector('.fh-son').classList.remove('fh-soluk');
      q('[data-fh-oz]').innerHTML = son.oz.map(function (o) { return '<span><small>' + esc(o[0]) + '</small><b>' + esc(o[1]) + '</b></span>'; }).join('');
      q('[data-fh-tab]').innerHTML = '<table><thead><tr>' + son.bas.map(function (b) { return '<th scope="col">' + esc(b) + '</th>'; }).join('') + '</tr></thead><tbody>' + son.sat.map(function (r, i) { return '<tr' + (son.vurgu && son.vurgu.indexOf(i) > -1 ? ' class="fh-v"' : '') + '>' + r.map(function (c, j) { return (j ? '<td>' : '<th scope="row">') + esc(c) + (j ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</tbody></table>';
      var n = q('[data-fh-not]'); n.hidden = !son.not; n.textContent = son.not || '';
    }
    form.addEventListener('input', hesapla); form.addEventListener('submit', function (e) { e.preventDefault(); });
    app.querySelectorAll('[data-fh-sec]').forEach(function (b) { b.addEventListener('click', function () { sec = b.getAttribute('data-fh-sec'); app.querySelectorAll('[data-fh-sec]').forEach(function (y) { y.setAttribute('aria-pressed', y === b); }); hesapla(); }); });
    q('[data-fh-kopya]').addEventListener('click', function () { if (!son) return; var m = [son.bas].concat(son.sat).map(function (r) { return r.join('\t'); }).join('\n'), b = this, es = b.textContent, t = function () { b.textContent = L('Kopyalandı', 'Copied'); setTimeout(function () { b.textContent = es; }, 1600); }; if (W.navigator.clipboard) W.navigator.clipboard.writeText(m).then(t, function () {}); });
    q('[data-fh-yaz]').addEventListener('click', function () { W.print(); });
    hesapla();
  }
  W.FORMULO_HESAP = { T: T, bul: bul, html: html, kur: kur, dersIcin: dersIcin, kartHTML: kartHTML, sayi: sayi, ivo: ivo };
})(window);
