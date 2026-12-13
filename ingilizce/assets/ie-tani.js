/* ==========================================================================
   ACADINGO · IELTS · IELTS'i tanı (assets/ie-tani.js), 12.12.2026
   1) Gün çizelgesi (kâğıt / bilgisayar: Listening aktarma süresi farkı)
   2) Dört bölüm kartı   3) Band merdiveni   4) Genel band hesaplayıcı (yuvarlama canlandırması)
   5) Ham puan → band (Reading / Listening, YAKLAŞIK)   6) Academic ve General Training farkı
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc;

  var GUN = {
    kagit: [['Listening', 30, 'var(--listening)', 'kayıt bir kez çalar'], ['aktarma', 10, 'var(--listening)', 'cevapları kâğıda aktar'], ['Reading', 60, 'var(--reading)', 'ek süre yok'], ['Writing', 60, 'var(--writing)', 'Task 1 ~20 · Task 2 ~40']],
    bilgisayar: [['Listening', 30, 'var(--listening)', 'kayıt bir kez çalar'], ['kontrol', 2, 'var(--listening)', 'cevapları gözden geçir'], ['Reading', 60, 'var(--reading)', 'ek süre yok'], ['Writing', 60, 'var(--writing)', 'Task 1 ~20 · Task 2 ~40']]
  };
  var BOLUM = [
    { ad: 'Listening', renk: 'var(--listening)', ikon: '🎧', ust: '4 bölüm · 40 soru', m: ['1. bölüm: gündelik iki kişilik konuşma (kayıt, rezervasyon)', '2. bölüm: gündelik tek kişi (tur, duyuru)', '3. bölüm: eğitim ortamında 2–4 kişi', '4. bölüm: akademik tek kişilik ders'], ipucu: 'Kayıt bir kez çalar. Soruyu önceden okuyup boşluğun kelime türünü tahmin et.' },
    { ad: 'Reading', renk: 'var(--reading)', ikon: '📖', ust: '3 metin · 40 soru · 60 dk', m: ['Metinler kitap, dergi, gazeteden; giderek zorlaşır', 'Toplam yaklaşık 2.150–2.750 kelime', 'Cevaplar 60 dakikanın içinde yazılır, ek aktarma süresi yok', 'Doğru başına 1 puan, yanlış puan götürmez'], ipucu: 'Boş bırakma: yanlış cevap puan düşürmez.' },
    { ad: 'Writing', renk: 'var(--writing)', ikon: '✍️', ust: '2 görev · 60 dk', m: ['Task 1: grafik, tablo, süreç ya da harita; en az 150 kelime, ~20 dk', 'Task 2: görüş/tartışma yazısı; en az 250 kelime, ~40 dk', 'Task 2 puanın iki katı ağırlığa sahip', '4 ölçüt: görevi karşılama, tutarlılık, kelime, dil bilgisi'], ipucu: 'Task 1\'de kendi görüşünü yazma; yalnız veriyi özetle ve karşılaştır.' },
    { ad: 'Speaking', renk: 'var(--speaking)', ikon: '🗣️', ust: '3 bölüm · 11–14 dk', m: ['Part 1: tanıdık konular, 4–5 dk', 'Part 2: konu kartı, 1 dk hazırlık + 2 dk konuşma', 'Part 3: Part 2\'nin konusunda soyut tartışma, 4–5 dk', 'Sınav görevlisiyle yüz yüze; kayıt alınır'], ipucu: 'Ezber cevap fark edilir ve puan götürür; doğal konuş.' }
  ];

  IE.sayfa.tani = function (kok) {
    var s = IE.durum(); if (!s.taniGordu) { s.taniGordu = Date.now(); IE.durumYaz(s); }
    var hedef = W.ACX && W.ACX.ls.al('sinavHedef', null), hb = hedef && hedef.s === 'ielts' ? +hedef.h : null;
    kok.innerHTML =
      '<section class="it-bas"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<h1 class="disp" data-gir="yukari">IELTS\'i <span class="alt">tanı</span></h1>' +
        '<p class="giris" data-gir="yukari" style="--d:.08s">Sınav günü nasıl akar, puan nasıl hesaplanır, hangi band neyi anlatır. Hepsi beş dakikada.</p>' +
      '</div></section>' +

      '<section class="bolum it-gun"><div class="wrap"><div class="kagit it-kutu" data-gir="yukari">' +
        '<header class="it-kb"><span class="etiket">1 · gün çizelgesi</span><div class="it-sec" role="radiogroup" aria-label="Sınav türü">' +
          '<button role="radio" aria-checked="true" data-tur="kagit">Kâğıt</button><button role="radio" aria-checked="false" data-tur="bilgisayar">Bilgisayar</button></div></header>' +
        '<p class="it-acik">Listening, Reading ve Writing aynı oturumda, arada mola yok. Speaking aynı gün ya da birkaç gün önce/sonra.</p>' +
        '<div class="it-serit" data-it-serit></div>' +
        '<div class="it-konusma"><span class="it-k-ikon" aria-hidden="true">🗣️</span><b>Speaking</b><span>11–14 dk · aynı gün ya da ±7 gün içinde</span></div>' +
      '</div></div></section>' +

      '<section class="bolum"><div class="wrap"><span class="etiket">2 · dört bölüm</span><div class="it-bolumler">' + BOLUM.map(function (b, i) {
        return '<article class="kagit it-b" style="--t:' + b.renk + ';--d:' + (i * .07) + 's" data-gir="yukari"><header><span class="it-ikon" aria-hidden="true">' + b.ikon + '</span><b>' + esc(b.ad) + '</b><small class="mono">' + esc(b.ust) + '</small></header>' +
          '<ul>' + b.m.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="it-ipucu">' + esc(b.ipucu) + '</p></article>';
      }).join('') + '</div></div></section>' +

      '<section class="bolum"><div class="wrap"><div class="kagit it-kutu" data-gir="yukari">' +
        '<header class="it-kb"><span class="etiket">3 · band merdiveni</span><small class="mono">bir basamağa dokun</small></header>' +
        '<div class="it-merdiven" data-it-merdiven>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (b) {
          return '<button class="it-basamak' + (hb != null && Math.floor(hb) === b ? ' hedef' : '') + '" style="--b:' + b + '" data-band="' + b + '"><b>' + b + '</b></button>';
        }).join('') + '<span class="it-adam" aria-hidden="true">' + (W.ACX && W.ACX.acadiaSvg ? W.ACX.acadiaSvg() : '') + '</span></div>' +
        '<div class="it-band-ac" data-it-band-ac aria-live="polite"></div>' +
      '</div></div></section>' +

      '<section class="bolum"><div class="wrap it-iki">' +
        '<div class="kagit it-kutu" data-gir="yukari"><header class="it-kb"><span class="etiket">4 · genel band</span></header>' +
          '<p class="it-acik">Genel band dört becerinin ortalaması. Ortalama <b>.25</b> ile bitiyorsa bir üst yarım banda, <b>.75</b> ile bitiyorsa bir üst tam banda yuvarlanır; ötekiler aşağı.</p>' +
          '<div class="it-kaydir">' + ['Listening', 'Reading', 'Writing', 'Speaking'].map(function (a, i) {
            return '<label style="--t:var(--' + a.toLowerCase() + ')"><span>' + a + '</span><input type="range" min="0" max="9" step=".5" value="' + [6.5, 6.5, 5.5, 6][i] + '" data-it-b="' + i + '"><b data-it-bv="' + i + '"></b></label>';
          }).join('') + '</div>' +
          '<div class="it-yuvarla" data-it-yuvarla><svg viewBox="0 0 300 70" aria-hidden="true"><line x1="20" y1="40" x2="280" y2="40"/>' +
            [0, 1, 2, 3, 4].map(function (k) { return '<line class="ct" x1="' + (20 + k * 65) + '" y1="' + (k % 2 ? 34 : 30) + '" x2="' + (20 + k * 65) + '" y2="' + (k % 2 ? 46 : 50) + '"/>'; }).join('') +
            '<text class="ty0" x="20" y="66"></text><text class="ty1" x="150" y="66"></text><text class="ty2" x="280" y="66"></text>' +
            '<g class="ort"><circle r="7" cy="40"/></g><g class="hed"><path d="M-8 18 L8 18 L0 30 Z"/></g></svg>' +
            '<p data-it-sonuc></p></div>' +
        '</div>' +
        '<div class="kagit it-kutu" data-gir="yukari" style="--d:.08s"><header class="it-kb"><span class="etiket">5 · ham puan → band</span><div class="it-sec" role="radiogroup" aria-label="Bölüm">' +
          '<button role="radio" aria-checked="true" data-ham="reading">Reading</button><button role="radio" aria-checked="false" data-ham="listening">Listening</button></div></header>' +
          '<div class="it-ham"><input type="range" min="0" max="40" value="30" data-it-ham aria-label="Doğru sayısı"><div class="it-ham-s"><span><b data-it-hv>30</b>/40 doğru</span><span class="it-ok" aria-hidden="true">→</span><span>band <b data-it-hb>7.0</b></span></div></div>' +
          '<div class="it-tablo" data-it-tablo></div>' +
          '<p class="it-not">Yaklaşık tablo: resmî eşikler sınav sürümüne göre bir iki soru oynar. Academic Reading\'de resmî örnek eşikler: 15 doğru ≈ 5, 23 ≈ 6, 30 ≈ 7, 35 ≈ 8.</p>' +
        '</div>' +
      '</div></section>' +

      '<section class="bolum"><div class="wrap"><div class="kagit it-kutu it-ag" data-gir="yukari"><span class="etiket">6 · Academic mı, General Training mi?</span>' +
        '<div class="it-ag-g"><div><b>Academic</b><p>Üniversite, yüksek lisans, mesleki kayıt (tıp, hemşirelik). Reading metinleri akademik; Writing Task 1 grafik/süreç/harita.</p></div>' +
        '<div><b>General Training</b><p>Göç, iş, lise düzeyi eğitim. Reading gündelik ve iş metinleri; Writing Task 1 bir mektup.</p></div></div>' +
        '<p class="it-acik">Listening ve Speaking iki türde aynı. Bu panel <b>Academic</b> sınavına hazırlar.</p>' +
        '<a class="btn ana" href="#reading">Reading denemesine geç →</a></div></div></section>';

    gunCiz(kok, 'kagit');
    IE.els('[data-tur]', kok).forEach(function (b) { b.onclick = function () { IE.els('[data-tur]', kok).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); gunCiz(kok, b.getAttribute('data-tur')); }; });
    merdiven(kok, hb);
    hesap(kok);
    ham(kok);
  };

  function gunCiz(kok, tur) {
    var L = GUN[tur], top = L.reduce(function (s, x) { return s + x[1]; }, 0), el = IE.el('[data-it-serit]', kok), dk = 0;
    el.innerHTML = L.map(function (x, i) {
      var bas = dk; dk += x[1];
      return '<div class="it-par' + (x[1] < 12 ? ' ince' : '') + '" style="--w:' + (x[1] / top).toFixed(4) + ';--t:' + x[2] + ';--i:' + i + '"><b>' + esc(x[0]) + '</b><small>' + x[1] + ' dk</small><span>' + esc(x[3]) + '</span><i class="mono">' + saat(bas) + '</i></div>';
    }).join('') + '<div class="it-bit mono">' + saat(dk) + '<small>' + Math.floor(dk / 60) + ' sa ' + (dk % 60) + ' dk</small></div>';
    el.classList.remove('oyna'); void el.offsetWidth; el.classList.add('oyna');
    function saat(d) { var t = 9 * 60 + d; return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
  }

  function merdiven(kok, hb) {
    var ac = IE.el('[data-it-band-ac]', kok), adam = IE.el('.it-adam', kok);
    function sec(b) {
      IE.els('.it-basamak', kok).forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-band') === b); x.classList.toggle('alt', +x.getAttribute('data-band') < b); });
      var a = IE.BAND_AD[b]; ac.innerHTML = '<b>Band ' + b + ' · ' + esc(a[0]) + '</b><span>' + esc(a[1]) + '</span>' + (b >= 7 ? '<small>Birçok üniversite yüksek lisans için genel 6.5–7 ister; bölüme göre değişir.</small>' : '');
      var btn = IE.el('.it-basamak[data-band="' + b + '"]', kok);
      if (adam && btn) { adam.style.transform = 'translate(' + (btn.offsetLeft + btn.offsetWidth / 2) + 'px,' + btn.offsetTop + 'px)';   /* offset*: büyüme animasyonundaki ölçek yanıltmasın */ adam.classList.remove('zipla'); void adam.offsetWidth; adam.classList.add('zipla'); }
    }
    IE.els('.it-basamak', kok).forEach(function (x) { x.onclick = function () { sec(+x.getAttribute('data-band')); }; });
    requestAnimationFrame(function () { sec(hb != null ? Math.max(1, Math.floor(hb)) : 6); });
  }

  function hesap(kok) {
    var inp = IE.els('[data-it-b]', kok), svg = IE.el('[data-it-yuvarla] svg', kok), son = IE.el('[data-it-sonuc]', kok);
    function g() {
      var b = inp.map(function (x) { return +x.value; });
      inp.forEach(function (x, i) { IE.el('[data-it-bv="' + i + '"]', kok).textContent = (+x.value).toFixed(1); });
      var r = IE.genelBand(b), t = r.taban;
      svg.querySelector('.ty0').textContent = t; svg.querySelector('.ty1').textContent = t + .5; svg.querySelector('.ty2').textContent = t + 1;
      var xo = 20 + r.kesir * 260, xh = 20 + (r.band - t) * 260;
      svg.querySelector('.ort').style.transform = 'translateX(' + xo + 'px)';
      svg.querySelector('.hed').style.transform = 'translateX(' + xh + 'px)';
      var neden = r.kesir === 0 ? 'tam sayı, yuvarlama yok' : r.kesir === .5 ? 'yarım band, yuvarlama yok' : r.kesir < .25 ? 'aşağı yuvarlanır' : r.kesir < .5 ? '.25 ve üstü: yarım banda çıkar' : r.kesir < .75 ? 'yarım banda iner' : '.75 ve üstü: tam banda çıkar';
      son.innerHTML = '(' + b.map(function (x) { return x.toFixed(1); }).join(' + ') + ') ÷ 4 = <b>' + r.ort.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + '</b> → <em>' + neden + '</em> → genel band <strong>' + r.band.toFixed(1) + '</strong>';
    }
    inp.forEach(function (x) { x.oninput = g; }); g();
  }

  function ham(kok) {
    var tur = 'reading', inp = IE.el('[data-it-ham]', kok), tb = IE.el('[data-it-tablo]', kok);
    function tablo() { return tur === 'reading' ? IE.OKUMA : IE.DINLEME; }
    function ciz() {
      var T = tablo(), v = +inp.value, b = IE.hamBand(v, T);
      IE.el('[data-it-hv]', kok).textContent = v; IE.el('[data-it-hb]', kok).textContent = b.toFixed(1);
      tb.innerHTML = T.slice(0, 13).map(function (x, i) { var ust = i ? T[i - 1][0] - 1 : 40; return '<span class="' + (x[1] === b ? 'on' : '') + '"><b>' + x[1].toFixed(1) + '</b><small>' + x[0] + (ust > x[0] ? '–' + ust : '') + '</small></span>'; }).join('');
    }
    inp.oninput = ciz;
    IE.els('[data-ham]', kok).forEach(function (b) { b.onclick = function () { tur = b.getAttribute('data-ham'); IE.els('[data-ham]', kok).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); ciz(); }; });
    ciz();
  }
})();
