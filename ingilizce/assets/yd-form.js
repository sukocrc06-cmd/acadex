/* ==========================================================================
   ACADINGO · YDS · optik form (assets/yd-form.js), 16.12.2026
   YD.form.html(o): 80 satırlık cevap kâğıdı (4 sütun × 20, A–E balonları, kenarda zamanlama işaretleri).
     o.kip 'ilerleme' → her tip bölgesinde isabet oranı kadar satır kurşun kalemle dolu (tıklayınca lab)
     o.kip 'sinav'    → öğrencinin işaretleri, etkin soru, bayraklar (tıklayınca soruya gider)
     o.kip 'sonuc'    → doğru yeşil, yanlış kırmızı + doğru harf halkalı
   YD.form.kalem(kok): dolu balonları sırayla dolduran kurşun kalem animasyonu (hareket azaltmada yok).
   Ana ekran #form: tahmini puan, hedef + sınav tarihi, seri, günün planı, form, tip lejantı.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc, H = YD.HARF;

  function harfDesen(no) { return H[(no * 7 + 3) % 5]; }   /* ilerleme kipinde dolu balonun harfi (yalnız görsel) */

  /* tip başına kaç satır dolu: isabet oranı × satır sayısı */
  function doluSatirlar(isabet) {
    var dolu = {};
    YD.DUZEN.forEach(function (d) {
      var o = isabet && isabet[d[2]], n = d[1] - d[0] + 1, k = o && o.oran != null ? Math.round(o.oran * n) : 0;
      for (var i = 0; i < k; i++) dolu[d[0] + i] = harfDesen(d[0] + i);
    });
    return dolu;
  }

  function html(o) {
    o = o || {}; var kip = o.kip || 'ilerleme', dolu = o.dolu || (kip === 'ilerleme' ? doluSatirlar(o.isabet) : {}), out = [];
    for (var s = 0; s < 4; s++) {
      var satirlar = [];
      for (var no = s * 20 + 1; no <= s * 20 + 20; no++) {
        var t = YD.noTip(no), tip = YD.TIP[t], ilk = YD.tipAralik(t)[0] === no, sn = o.sonuc && o.sonuc[no];
        var balon = H.map(function (h) {
          var c = 'yf-b';
          if (kip === 'sonuc' && sn) { if (sn.ver === h) c += sn.r === 'd' ? ' dol ok' : ' dol yan'; if (sn.dogru === h && sn.r !== 'd') c += ' halka'; }
          else if (dolu[no] === h) c += ' dol';
          return '<i class="' + c + '">' + h + '</i>';
        }).join('');
        var cls = 'yf-s' + (ilk ? ' ilk' : '') + (o.aktif === no ? ' aktif' : '') + (o.bayrak && o.bayrak[no] ? ' bayrak' : '') + (kip === 'sonuc' && sn ? ' r-' + sn.r : '');
        var ic = '<span class="yf-no">' + no + '</span>' + balon + (ilk ? '<span class="yf-etk">' + esc(tip.kisa) + '</span>' : '');
        var stil = ' style="--t:' + tip.renk + '"';
        if (kip === 'ilerleme') satirlar.push('<a class="' + cls + '" href="#lab/' + t + '" data-tip="' + t + '"' + stil + ' aria-label="' + no + '. soru · ' + esc(tip.ad) + ' laboratuvarı">' + ic + '</a>');
        else if (kip === 'sinav') satirlar.push('<button type="button" class="' + cls + '" data-yf-no="' + no + '"' + stil + ' aria-label="' + no + '. soru' + (dolu[no] ? ', işaretli: ' + dolu[no] : ', boş') + (o.bayrak && o.bayrak[no] ? ', sonra bakılacak' : '') + '">' + ic + '</button>');
        else satirlar.push('<a class="' + cls + '" href="' + esc((o.adres || '#') + no) + '"' + stil + ' aria-label="' + no + '. soru · ' + (sn ? (sn.r === 'd' ? 'doğru' : sn.r === 'y' ? 'yanlış' : 'boş') : '') + '">' + ic + '</a>');
      }
      out.push('<div class="yf-sut">' + satirlar.join('') + '</div>');
    }
    var iz = ''; for (var k = 0; k < 20; k++) iz += '<b></b>';
    return '<div class="yf yf-' + kip + '" role="group" aria-label="Optik form">' +
      '<div class="yf-ust"><span class="yf-baslik">ORBIS · YDS</span><span class="yf-alt">CEVAP KÂĞIDI · İNGİLİZCE</span><span class="yf-kod mono">' + esc(o.kod || 'FORM 1') + '</span></div>' +
      '<div class="yf-govde"><div class="yf-iz" aria-hidden="true">' + iz + '</div><div class="yf-sutlar">' + out.join('') + '</div></div>' +
      '<div class="yf-dip">Kurşun kalem kullanınız · Silgi izi bırakmayınız · <span class="el">yanlış cevap götürmez</span></div></div>';
  }

  /* kurşun kalem: dolu balonları sırayla doldurur */
  function kalem(kok, ms) {
    var form = kok && kok.querySelector('.yf'); if (!form) return;
    var bs = YD.els('.yf-b.dol', form);
    if (!bs.length || YD.sakin() || !form.animate) { bs.forEach(function (b) { b.classList.add('bitti'); }); return; }
    var adim = Math.max(28, Math.min(70, (ms || 2600) / bs.length)), r0 = form.getBoundingClientRect();
    var k = D.createElement('span'); k.className = 'yf-kalem'; k.setAttribute('aria-hidden', 'true');
    k.innerHTML = '<svg viewBox="0 0 120 22"><path d="M4 11 L24 3 H112 a4 4 0 0 1 4 4 V15 a4 4 0 0 1 -4 4 H24 Z" fill="#F2C94C" stroke="#1A2A5C" stroke-width="2"/><path d="M4 11 L24 3 V19 Z" fill="#F6E3C3" stroke="#1A2A5C" stroke-width="2"/><path d="M4 11 L10 8.6 V13.4 Z" fill="#1A2A5C"/><rect x="100" y="3" width="10" height="16" fill="#C9CED8" stroke="#1A2A5C" stroke-width="2"/><rect x="110" y="3" width="6" height="16" rx="2" fill="#E8858A" stroke="#1A2A5C" stroke-width="2"/></svg>';
    form.appendChild(k);
    var kare = bs.map(function (b, i) {
      var r = b.getBoundingClientRect();
      b.style.animationDelay = (i * adim + 120) + 'ms'; b.classList.add('ciz');
      return { transform: 'translate(' + (r.left - r0.left + r.width / 2 - 2) + 'px,' + (r.top - r0.top + r.height / 2 - 34) + 'px) rotate(-38deg)', offset: bs.length > 1 ? i / (bs.length - 1) : 0 };
    });
    var an = k.animate(kare, { duration: Math.max(400, bs.length * adim), delay: 120, easing: 'linear', fill: 'forwards' });
    an.onfinish = function () { k.classList.add('git'); setTimeout(function () { k.remove(); }, 600); };
  }
  YD.form = { html: html, kalem: kalem, doluSatirlar: doluSatirlar };

  /* ---------- günün planı (saf) ---------- */
  function gunPlan(st, tekrarSay) {
    var is = YD.tipIsabet(st), p = [];
    var zayif = YD.SIRA.slice().sort(function (a, b) {
      var oa = is[a].n ? is[a].oran : -1, ob = is[b].n ? is[b].oran : -1;   /* hiç çalışılmayan önce */
      return oa - ob || YD.tipSay(b) - YD.tipSay(a);
    })[0];
    p.push({ id: 'lab', git: 'lab/' + zayif, ad: YD.TIP[zayif].ad + ' laboratuvarı', alt: is[zayif].n ? 'isabetin %' + Math.round(is[zayif].oran * 100) + ': en zayıf tipin' : 'henüz denemedin', renk: YD.TIP[zayif].renk, ikon: YD.TIP[zayif].ikon });
    var soruTekrar = YD.tekrar ? YD.tekrar.vadeli(st).length : 0;   /* 21.12.2026: laboratuvar/deneme yanlışları (tekrar kutusu) önce */
    if (soruTekrar > 0) p.unshift({ id: 'tekrar', git: 'lab/tekrar', ad: soruTekrar + ' soru tekrar kutusunda', alt: 'yanlış yaptığın sorular: 1 · 3 · 7 gün', renk: '#C93B2B', ikon: '↻' });
    if (tekrarSay > 0) p.push({ id: 'kelime', git: 'kelime/tekrar', ad: tekrarSay + ' kelime tekrarda', alt: 'aralıklı tekrar: unutmadan önce', renk: '#E3A80F', ikon: '🃏' });
    else p.push({ id: 'kelime', git: 'kelime', ad: 'Yeni deste aç', alt: '10 akademik kelime + kalıpları', renk: '#E3A80F', ikon: '🃏' });
    var sonDeneme = 0; Object.keys(st.deneme || {}).forEach(function (id) { (st.deneme[id].gecmis || []).forEach(function (g) { if (g.t > sonDeneme) sonDeneme = g.t; }); });
    var yarim = Object.keys(st.deneme || {}).filter(function (id) { return st.deneme[id].taslak && st.deneme[id].taslak.bitis; })[0];
    if (yarim) p.push({ id: 'deneme', git: 'deneme/' + yarim + '/sinav', ad: 'Yarım kalan denemeye dön', alt: 'süre işlemeye devam ediyor', renk: '#1A2A5C', ikon: '⏱' });
    else if (!sonDeneme || Date.now() - sonDeneme > 7 * 864e5) p.push({ id: 'deneme', git: 'deneme', ad: 'Tam deneme', alt: sonDeneme ? 'son denemenin üzerinden bir hafta geçti' : '80 soru · 180 dk · optik form', renk: '#1A2A5C', ikon: '⏱' });
    else { var dk = ['zaman', 'zitlik', 'sebep', 'kosul', 'relative', 'passive', 'karsilastirma', 'devrik'].filter(function (k) { return !(st.dilbilgisi || {})[k]; })[0] || 'zaman'; p.push({ id: 'dilbilgisi', git: 'dilbilgisi/' + dk, ad: 'Dil bilgisi haritası', alt: 'bir konu + üç soru', renk: '#2D5BD3', ikon: '⚙' }); }
    return p;
  }
  YD.gunPlan = gunPlan;

  var HEDEFLER = [50, 55, 60, 65, 70, 75, 80, 85, 90];

  YD.sayfa.form = function (kok) {
    var st = YD.durum(), th = YD.tahmin(st), tekrar = YD.kelime ? YD.kelime.tekrarSay(st) : 0, plan = gunPlan(st, tekrar);
    var hedef = st.hedef.puan, kalan = YD.kalanGun(st.hedef.tarih), sr = YD.seri(st), bugun = st.gunluk[YD.gunAnahtar()] || 0;
    var fark = th.puan != null && hedef ? th.puan - hedef : null;
    kok.innerHTML =
      '<section class="yd-bas"><div class="wrap">' +
        '<div class="yd-bas-sol" data-gir="yukari">' +
          '<span class="etiket">YDS · ÖSYM düzeni · 80 soru · 180 dk</span>' +
          '<h1 class="disp">80 balon.<br><span class="yd-alt">Her biri bir adım.</span>' + YD.cizgi(null, 'yd-alti') + '</h1>' +
          '<p class="giris">Kâğıttaki her balon sınavdaki bir soru. Laboratuvarlarda ve denemelerde isabetin arttıkça kalem kendi balonunu doldurur. Hangi bölge boş, oradan başla.</p>' +
          '<div class="yd-bas-d"><a class="btn ana" href="#' + esc(plan[0].git) + '">Bugünkü ilk adım →</a><a class="btn" href="#tani">YDS\'yi tanı</a></div>' +
        '</div>' +
        '<div class="kagit yd-puan" data-gir="dus" style="--r:1.2deg">' +
          '<div class="yd-puan-ust"><small>tahmini puan</small><b class="yd-pb" data-son="' + (th.puan != null ? th.puan : '') + '">' + (th.puan != null ? '0' : '—') + '</b>' +
            '<span class="yd-pk">' + (th.kaynak === 'deneme' ? 'son denemenden' : th.kaynak === 'tip' ? th.veriTip + ' soru tipinin isabetinden' : 'en az 5 tipte 3\'er soru ya da bir deneme çöz') + '</span></div>' +
          '<div class="yd-olcek" aria-hidden="true"><i style="--p:' + (th.puan != null ? th.puan : 0) + '%"></i>' + (hedef ? '<em style="--p:' + hedef + '%"><span>hedef ' + hedef + '</span></em>' : '') + '</div>' +
          '<div class="yd-puan-alt">' +
            '<label><small>hedef</small><select data-yd-hedef aria-label="Hedef puan"><option value="">seç</option>' + HEDEFLER.map(function (h) { return '<option' + (h === hedef ? ' selected' : '') + '>' + h + '</option>'; }).join('') + '</select></label>' +
            '<label><small>sınav tarihi</small><input type="date" data-yd-tarih value="' + esc(st.hedef.tarih || '') + '" aria-label="Sınav tarihi"></label>' +
            '<div><small>kalan</small><b>' + (kalan != null ? (kalan >= 0 ? kalan + ' gün' : 'geçti') : '—') + '</b></div>' +
            '<div><small>seri</small><b>' + sr + ' gün</b></div>' +
          '</div>' +
          (fark != null ? '<p class="yd-fark ' + (fark >= 0 ? 'iyi' : '') + '">' + (fark >= 0 ? 'Hedefin ' + YD.puanYaz(fark) + ' puan üstündesin. Koru.' : 'Hedefe ' + YD.puanYaz(-fark) + ' puan var: yaklaşık ' + Math.ceil(-fark / 1.25) + ' doğru daha.') + '</p>' : '') +
        '</div>' +
      '</div></section>' +
      '<section class="yd-masa"><div class="wrap yd-masa-ic">' +
        '<div class="yd-form-kap" data-gir="dus" style="--r:-.5deg">' + html({ kip: 'ilerleme', isabet: th.isabet, kod: 'FORM · ' + (bugun ? bugun + ' soru bugün' : 'bugün boş') }) + '</div>' +
        '<aside class="yd-yan">' +
          '<div class="kagit yd-plan" data-gir="yukari"><span class="etiket">günün planı</span><ol>' + plan.map(function (x, i) {
            return '<li style="--t:' + x.renk + '"><a href="#' + esc(x.git) + '"><span class="yd-pi" aria-hidden="true">' + esc(x.ikon) + '</span><span><b>' + esc(x.ad) + '</b><small>' + esc(x.alt) + '</small></span><span class="yd-pn mono">' + (i + 1) + '</span></a></li>';
          }).join('') + '</ol></div>' +
          '<div class="kagit yd-lejant" data-gir="yukari" style="--d:.1s"><span class="etiket">soru tipleri · isabet</span><ul>' + YD.SIRA.map(function (t) {
            var o = th.isabet[t], a = YD.tipAralik(t), oran = o.oran != null ? Math.round(o.oran * 100) : null;
            return '<li style="--t:' + YD.TIP[t].renk + ';--o:' + (oran || 0) + '%"><a href="#lab/' + t + '"><span class="yd-lk mono">' + a[0] + '–' + a[1] + '</span><span class="yd-la">' + esc(YD.TIP[t].ad) + '</span><span class="yd-lc"><i></i></span><span class="yd-lo mono">' + (oran != null ? '%' + oran : '·') + '</span></a></li>';
          }).join('') + '</ul></div>' +
        '</aside>' +
      '</div></section>';

    var pb = YD.el('.yd-pb', kok); if (th.puan != null) setTimeout(function () { YD.say(pb, th.puan, 1100, th.puan % 1 ? 2 : 0); }, 250);
    setTimeout(function () { kalem(kok); }, 350);
    var sel = YD.el('[data-yd-hedef]', kok), tar = YD.el('[data-yd-tarih]', kok);
    sel.addEventListener('change', function () { var s = YD.durum(); s.hedef.puan = sel.value ? +sel.value : null; YD.durumYaz(s); YD.soyle('Hedef kaydedildi'); YD.yenile(); });
    tar.addEventListener('change', function () { var s = YD.durum(); s.hedef.tarih = tar.value || null; YD.durumYaz(s); YD.yenile(); });
  };
})();
