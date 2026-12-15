/* ==========================================================================
   ACADINGO · YDS · YDS'yi tanı (assets/yd-tani.js), 16.12.2026
   Kitapçık şeridi (80 hücre, tip renkleri), puan hesaplayıcı (doğru × 1,25, sürgü),
   süre bütçesi (tip başına önerilen saniye → dakika, 180'den kalan kontrol payı), tip kartları.
   Genel sınav bilgisi; kurum eşikleri yazılmaz (ilana göre değişir).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;

  function sureButce() {
    var satir = YD.SIRA.map(function (t) { var n = YD.tipSay(t); return { t: t, n: n, dk: n * YD.TIP[t].sn / 60 }; });
    var top = satir.reduce(function (a, x) { return a + x.dk; }, 0);
    return { satir: satir, toplam: top, pay: 180 - top };
  }
  YD.sureButce = sureButce;

  YD.sayfa.tani = function (kok) {
    var st = YD.durum(); if (!st.tani) { st.tani = true; YD.durumYaz(st); }
    var b = sureButce(), hucre = '';
    for (var no = 1; no <= 80; no++) { var t = YD.noTip(no); hucre += '<i style="--t:' + YD.TIP[t].renk + ';--g:' + (no * 12) + 'ms" data-t="' + t + '" title="' + no + ' · ' + esc(YD.TIP[t].ad) + '"></i>'; }
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">YDS\'yi tanı</span><h1 class="disp">Tek oturum, <span class="yd-alt">on soru tipi.</span></h1>' +
      '<p class="giris">YDS (Yabancı Dil Bilgisi Seviye Tespit Sınavı) ÖSYM\'nin kâğıt üzerinde yaptığı, yalnız okuma ve dil bilgisini ölçen bir sınavdır: dinleme, konuşma ve yazma yok. 80 çoktan seçmeli soru, 180 dakika, beş seçenek.</p></div></section>' +
      '<section class="wrap yt-serit-k"><div class="kagit yt-serit" data-gir="dus"><span class="etiket">kitapçık · 1 → 80</span><div class="yt-h">' + hucre + '</div>' +
        '<ul class="yt-lej">' + YD.SIRA.map(function (t) { var a = YD.tipAralik(t); return '<li style="--t:' + YD.TIP[t].renk + '"><a href="#lab/' + t + '"><i></i><b>' + esc(YD.TIP[t].ad) + '</b><span class="mono">' + a[0] + '–' + a[1] + ' · ' + YD.tipSay(t) + '</span></a></li>'; }).join('') + '</ul></div></section>' +
      '<section class="wrap yt-iki">' +
        '<div class="kagit yt-puan" data-gir="yukari"><span class="etiket">puan hesabı</span><h2>Her doğru 1,25 puan.</h2><p>Yanlış cevap doğruyu götürmez: boş bırakmak hiçbir şey kazandırmaz.</p>' +
          '<label class="yt-sur"><span>doğru sayısı <b data-yt-d>56</b></span><input type="range" min="0" max="80" value="56" data-yt-r aria-label="Doğru sayısı"></label>' +
          '<div class="yt-sonuc"><b data-yt-p>70</b><span>puan</span></div><p class="yt-not">Hedef puanı belirlerken başvuracağın kurumun güncel ilanına bak; eşikler kuruma ve yıla göre değişir.</p></div>' +
        '<div class="kagit yt-sure" data-gir="yukari" style="--d:.08s"><span class="etiket">süre bütçesi · 180 dk</span><h2>Okumaya zaman sakla.</h2>' +
          '<ul>' + b.satir.map(function (x) { return '<li style="--t:' + YD.TIP[x.t].renk + ';--w:' + (x.dk / 180 * 100) + '%"><span>' + esc(YD.TIP[x.t].ad) + '</span><i></i><b class="mono">' + Math.round(x.dk) + ' dk</b></li>'; }).join('') +
          '<li class="pay" style="--w:' + (b.pay / 180 * 100) + '%"><span>Kodlama + kontrol</span><i></i><b class="mono">' + Math.round(b.pay) + ' dk</b></li></ul>' +
          '<p class="yt-not">Soru başına önerilen süre her laboratuvarın sayacında. Okuma 20 soru ve en uzun bölüm: ilk saatte kelime ve dil bilgisini hızlı geç.</p></div>' +
      '</section>' +
      '<section class="wrap yt-ipucu"><div class="kagit" data-gir="yukari"><span class="etiket">salon taktikleri</span><ol>' +
        '<li><b>Kolaydan zora.</b> Kelime ve dil bilgisi hızlı puandır; 30. dakikada cloze\'a geçmiş ol.</li>' +
        '<li><b>Eleme kalemi.</b> İki seçeneğe indirdiğin soruyu işaretle, bayrak koy, sonra dön.</li>' +
        '<li><b>Boş yok.</b> Son 10 dakikada boşlara tahmin koy; yanlış puan götürmez.</li>' +
        '<li><b>Kodlamayı biriktirme.</b> Her sayfa bitince optik forma geçir; sona bırakmak süre yer.</li></ol>' +
        '<a class="btn ana" href="#deneme">Tam denemeye geç →</a></div></section>';
    var r = YD.el('[data-yt-r]', kok), d = YD.el('[data-yt-d]', kok), p = YD.el('[data-yt-p]', kok);
    r.addEventListener('input', function () { d.textContent = r.value; p.textContent = YD.puanYaz(YD.puan(+r.value)); });
  };
})();
