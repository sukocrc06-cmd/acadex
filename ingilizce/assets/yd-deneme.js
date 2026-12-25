/* ==========================================================================
   ORBIS (eski Acadingo) · YDS · tam deneme (assets/yd-deneme.js), 16.12.2026 · 18.12.2026 üç zarf · 25.12.2026 zarf başına 1–25
   #deneme                         üç mühürlü zarf (orta · sınav · zor) → açılınca kompakt kartlar, son puanlar, yarım kalan
   #deneme/<id>/sinav[/<n>]        180 dk; süre taslak.bitis'ten (yenilense de sürer, dolunca kendiliğinden biter)
                                   yanda optik form (sinav kipi), bayrak = "sonra dön", eleme ✕, klavye A–E / ← →
   #deneme/<id>/sonuc              puan sayarak (doğru × 1,25), tip dökümü, önceki denemeyle fark, form (sonuç kipi)
   #deneme/<id>/incele/<n>         son denemenin cevabı + doğru + açıklama
   Cevap anahtarı yds_anahtar(id) ile ancak bitirince istenir (taslakta hiç yok).
   İlerleme: s.deneme[id] = { taslak: {cevap, bayrak, elenen, bitis, n, bas}, gecmis: [{t, d, y, b, puan, tip, cevap, sn}] }
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc, SURE = 180 * 60 * 1000;

  function kayit(st, id) { st.deneme[id] = st.deneme[id] || {}; st.deneme[id].gecmis = st.deneme[id].gecmis || []; return st.deneme[id]; }
  function cevapSay(c) { return Object.keys(c || {}).filter(function (k) { return c[k]; }).length; }

  /* ---------- lobi ---------- */
  /* 18.12.2026: 30 deneme. Künye (meta) yds_icerik.veri->meta: no, zorluk (orta · sinav · zor), temalar.
     Lobi iki katlı: önce üç mühürlü zarf (seviye), zarf açılınca o seviyenin kompakt kartları.
     Açık zarf ACX.ls'te değil, oturumda: YD.denemeKat (sonuçtan "← denemeler" ile aynı zarfa dönülür).
     Geçiş: mühür kırılır, kapak açılır, kartlar yelpaze gibi iner; hareket azaltmada doğrudan çizilir. */
  var ZOR = { orta: ['Orta', 'ısınma · ~60–70 puan seviyesi'], sinav: ['Sınav ayarı', 'gerçek YDS zorluğu'], zor: ['Zor', 'sınavdan zor · 85+ hedefi'] };
  var KATLAR = ['orta', 'sinav', 'zor'], KAT_HARF = { orta: 'O', sinav: 'S', zor: 'Z' };
  function enIyi(k) { return k.gecmis.reduce(function (mx, g) { return Math.max(mx, g.puan); }, -1); }
  function aralik(dz) { return dz.length > 1 ? '1–' + dz.length : dz.length ? '1' : ''; }

  function lobi(kok, gecis) {
    var st = YD.durum(), ler = YD.bolum('deneme'), kat = YD.denemeKat;
    if (kat && KATLAR.indexOf(kat) < 0) kat = YD.denemeKat = null;
    ler = ler.slice().sort(function (a, b) { return KATLAR.indexOf((a.meta || {}).zorluk) - KATLAR.indexOf((b.meta || {}).zorluk) || a.sira - b.sira; });   /* sıradaki öneri zarf sırasıyla */
    var coz = ler.filter(function (d) { return kayit(st, d.id).gecmis.length; }), en = -1, oneri = null;
    ler.forEach(function (d) { var k = kayit(st, d.id); k.gecmis.forEach(function (g) { en = Math.max(en, g.puan); }); if (!oneri && !k.gecmis.length && !(k.taslak && k.taslak.bitis)) oneri = d; });
    var ust = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">tam deneme · sınav salonu</span><h1 class="disp">Mührü kır, <span class="yd-alt">saati başlat.</span></h1>' +
      '<p class="giris">80 soru, 180 dakika, ÖSYM sırası. Saat sayfayı yenilesen de işler. Her doğru 1,25 puan; yanlış götürmez, o yüzden boş bırakma.</p>' +
      (ler.length ? '<div class="yn-ozet"><span><b>' + ler.length + '</b> deneme</span><span><b>' + coz.length + '</b> çözüldü</span>' + (en >= 0 ? '<span><b>' + YD.puanYaz(en) + '</b> en iyi puan</span>' : '') +
        (oneri ? '<button type="button" class="btn ana" data-yn-basla="' + esc(oneri.id) + '">Sıradaki: ' + esc(YD.denemeAd(oneri)) + '</button>' : '') + '</div>' : '') +
      '</div></section>';
    kok.innerHTML = ust + (!ler.length ? '<section class="wrap"><div class="yd-yuk kagit">Henüz deneme yok.</div></section>' : kat ? katCiz(st, ler, kat, gecis) : zarfCiz(st, ler, gecis));
    if (W.ACX && W.ACX.girisler) W.ACX.girisler(kok);   /* yeniden çizilince data-gir öğeleri görünür olsun */

    YD.els('[data-yn-zarf]', kok).forEach(function (z) {
      z.addEventListener('click', function () {
        var k = z.getAttribute('data-yn-zarf'); if (kok.querySelector('.yn-zarflar.aciliyor')) return;
        YD.denemeKat = k;
        if (YD.sakin()) { lobi(kok, 'ac'); return; }
        var mh = z.querySelector('.yn-muhur'); if (mh) mh.classList.add('kirik');
        z.classList.add('acik'); kok.querySelector('.yn-zarflar').classList.add('aciliyor');
        setTimeout(function () { if (location.hash.replace(/^#/, '').split('/')[0] === 'deneme') lobi(kok, 'ac'); }, 560);
      });
    });
    var geri = YD.el('[data-yn-katlar]', kok);
    if (geri) geri.addEventListener('click', function () { var eski = YD.denemeKat; YD.denemeKat = null; lobi(kok, 'don'); var z = YD.el('[data-yn-zarf="' + eski + '"]', kok); if (z) z.focus(); });
    if (gecis === 'ac' && geri) { geri.focus({ preventScroll: true }); var r = YD.el('.yn-kat', kok); if (r && r.getBoundingClientRect().top < 70) r.scrollIntoView({ block: 'start', behavior: YD.sakin() ? 'auto' : 'smooth' }); }

    YD.els('[data-yn-basla]', kok).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-yn-basla'), s = YD.durum(), k = kayit(s, id);
        k.taslak = { cevap: {}, bayrak: {}, elenen: {}, n: 1, bas: Date.now(), bitis: Date.now() + SURE }; YD.durumYaz(s);
        var kt = b.closest('.yn-kart'), m = kt && kt.querySelector('.yn-muhur'); if (m) m.classList.add('kirik');
        setTimeout(function () { YD.git('deneme/' + id + '/sinav/1'); }, YD.sakin() || !m ? 0 : 650);
      });
    });
  }

  /* üç mühürlü zarf: seviye adı, deneme aralığı, kaç deneme, ilerleme çubuğu */
  function zarfCiz(st, ler, gecis) {
    return '<section class="wrap yn-zarflar' + (gecis === 'don' ? ' donus' : '') + '" aria-label="Deneme seviyeleri">' + KATLAR.map(function (kt, i) {
      var dz = ler.filter(function (d) { return (d.meta || {}).zorluk === kt; }); if (!dz.length) return '';
      var cz = dz.filter(function (d) { return kayit(st, d.id).gecmis.length; }).length, yarim = dz.some(function (d) { var k = kayit(st, d.id); return k.taslak && k.taslak.bitis; });
      var en = dz.reduce(function (mx, d) { return Math.max(mx, enIyi(kayit(st, d.id))); }, -1);
      return '<button type="button" class="yn-zarf kagit" data-yn-zarf="' + kt + '" data-zorluk="' + kt + '"' + (gecis === 'don' ? '' : ' data-gir="dus"') + ' style="--r:' + [-1.2, .6, -.4][i] + 'deg;--k:' + i + '" aria-label="' + ZOR[kt][0] + ' seviyesi, ' + dz.length + ' deneme, ' + cz + ' çözüldü. Zarfı aç">' +
        '<span class="yn-z-kapak" aria-hidden="true"></span>' +
        '<span class="yn-muhur yn-z-muhur" aria-hidden="true"><i>' + KAT_HARF[kt] + '</i></span>' +
        '<span class="yn-z-ic">' +
          '<span class="mono yn-z-no">DENEME ' + aralik(dz) + '</span>' +
          '<b class="yn-z-ad">' + ZOR[kt][0] + '</b>' +
          '<span class="yn-z-acik">' + esc(ZOR[kt][1]) + '</span>' +
          '<span class="yn-z-bil"><span><b>' + dz.length + '</b> deneme</span>' + (en >= 0 ? '<span><b>' + YD.puanYaz(en) + '</b> en iyi</span>' : '') + (yarim ? '<span class="yn-z-yarim">yarım kalan var</span>' : '') + '</span>' +
          '<span class="yn-z-cubuk" aria-hidden="true"><i style="--w:' + (cz / dz.length * 100) + '%"></i></span>' +
          '<span class="yn-z-say"><b>' + cz + '</b>/' + dz.length + ' çözüldü</span>' +
          '<span class="yn-z-ac">Zarfı aç →</span>' +
        '</span></button>';
    }).join('') + '</section>' +
      '<section class="wrap"><aside class="kagit yn-kural" data-gir="yukari"><span class="etiket">salon kuralları</span><ul>' +
        '<li>Soruları istediğin sırayla çöz; takıldığına <b>bayrak</b> koy, sonra dön.</li>' +
        '<li>Seçeneğin yanındaki <b>✕</b> ile yanlışları ele; elemek cevap sayılmaz.</li>' +
        '<li>Okuma 20 soru: süreyi oraya sakla. Önerilen dağılım YDS\'yi tanı sayfasında.</li>' +
        '<li>Zarflar kolaydan zora: ' + KATLAR.map(function (kt) { var s = ler.filter(function (d) { return (d.meta || {}).zorluk === kt; }).length; return s ? '<b>' + ZOR[kt][0].toLocaleLowerCase('tr') + '</b> ' + s : ''; }).filter(Boolean).join(', ') + ' deneme.</li>' +
        '<li>Süre dolunca kâğıt kendiliğinden toplanır.</li></ul></aside></section>';
  }

  /* açık zarf: o seviyenin kompakt kartları (yelpaze gibi iner) */
  function katCiz(st, ler, kat, gecis) {
    var dz = ler.filter(function (d) { return (d.meta || {}).zorluk === kat; });
    var cz = dz.filter(function (d) { return kayit(st, d.id).gecmis.length; }).length, n = dz.length;
    return '<section class="wrap yn-kat' + (gecis === 'ac' ? ' yelpaze' : '') + '" data-zorluk="' + kat + '">' +
      '<div class="yn-kat-bas"><button type="button" class="btn yn-kat-geri" data-yn-katlar>← Seviyeler</button>' +
        '<h2 class="yn-kat-ad"><span class="yn-zor">' + ZOR[kat][0] + '</span> Deneme ' + aralik(dz) + '</h2>' +
        '<span class="yn-kat-say"><b>' + cz + '</b>/' + n + ' çözüldü</span>' +
        '<span class="yn-z-cubuk yn-kat-cubuk" aria-hidden="true"><i style="--w:' + (n ? cz / n * 100 : 0) + '%"></i></span></div>' +
      '<div class="yn-raf kompakt">' + dz.map(function (d, i) {
        var m = d.meta || {}, k = kayit(st, d.id), son = k.gecmis[k.gecmis.length - 1], enD = enIyi(k), yarim = k.taslak && k.taslak.bitis;
        var kalan = yarim ? Math.max(0, k.taslak.bitis - Date.now()) : 0, orta = (n - 1) / 2;
        return '<article class="yn-kart kagit" data-zorluk="' + kat + '" style="--i:' + i + ';--fr:' + ((i - orta) * Math.min(4, 40 / n)).toFixed(1) + 'deg;--fx:' + ((i - orta) * -Math.min(26, 260 / n)).toFixed(0) + 'px">' +
          '<div class="yn-kart-bas"><span class="mono">NO ' + String(i + 1).padStart(2, '0') + '</span><b>' + esc(YD.denemeAd(d)) + '</b>' +
            '<span class="yn-muhur' + (k.gecmis.length || yarim ? ' kirik' : '') + '" aria-hidden="true"><i>A</i></span></div>' +
          (m.temalar && m.temalar.length ? '<p class="yn-tema">' + m.temalar.map(esc).join(' · ') + '</p>' : '') +
          '<p class="yn-kart-bil">80 soru · 180 dk' + (k.gecmis.length ? ' · <b>' + k.gecmis.length + '</b>× çözüldü' : '') + (enD >= 0 ? ' · en iyi <b>' + YD.puanYaz(enD) + '</b>' : '') + '</p>' +
          (son ? '<p class="yn-son">Son: <b>' + YD.puanYaz(son.puan) + '</b> · ' + son.d + 'D ' + son.y + 'Y ' + son.b + 'B</p>' : '') +
          '<div class="yn-d">' + (yarim ? '<a class="btn ana" href="#deneme/' + d.id + '/sinav">Devam · ' + YD.sure(kalan / 1000) + '</a>' : '<button type="button" class="btn ana" data-yn-basla="' + esc(d.id) + '">' + (k.gecmis.length ? 'Yeniden çöz' : 'Mührü kır, başla') + '</button>') +
            (son ? '<a class="btn" href="#deneme/' + d.id + '/sonuc">Sonuç</a>' : '') + '</div></article>';
      }).join('') + '</div></section>';
  }

  /* ---------- sınav ---------- */
  function sinav(kok, id, n) {
    var d = YD.bul(id); if (!d) return lobi(kok);
    var st = YD.durum(), k = kayit(st, id);
    if (!k.taslak || !k.taslak.bitis) { YD.git('deneme'); return; }
    var tas = k.taslak, sorular = d.veri.sorular, top = sorular.length;
    n = Math.max(1, Math.min(top, n || tas.n || 1));
    D.body.classList.add('yd-sinav');
    var formAcik = W.innerWidth > 1400, saat = null, bitiyor = false;
    function kaydet() { var s = YD.durum(), kk = kayit(s, id); kk.taslak = tas; YD.durumYaz(s); }
    function ciz() {
      var q = sorular[n - 1], parca = q.parca ? d.veri.parcalar[q.parca] : null, cs = cevapSay(tas.cevap);
      kok.innerHTML = '<div class="yn-sinav' + (formAcik ? ' form-acik' : '') + '">' +
        '<div class="yn-bar"><div class="wrap yn-bar-ic">' +
          '<span class="yn-saat mono" data-yn-saat role="timer" aria-live="off">--:--:--</span>' +
          '<span class="yn-say"><b>' + cs + '</b>/80 işaretli</span>' +
          '<button type="button" class="btn yn-fbtn" data-yn-form aria-expanded="' + formAcik + '">Optik form</button>' +
          '<button type="button" class="btn ana" data-yn-bitir>Kâğıdı teslim et</button></div></div>' +
        '<div class="wrap yn-govde">' +
          '<div class="yn-soru">' + YD.soru.html(q, { no: n, secim: tas.cevap[n] || null, elenen: tas.elenen[n] || [], parca: parca,
              ust: '<button type="button" class="yn-bayrak' + (tas.bayrak[n] ? ' on' : '') + '" data-yn-bayrak aria-pressed="' + !!tas.bayrak[n] + '">⚑ sonra dön</button>' }) +
            '<div class="yn-gez">' + (n > 1 ? '<button type="button" class="btn" data-yn-git="' + (n - 1) + '">← ' + (n - 1) + '</button>' : '<span></span>') +
              (n < top ? '<button type="button" class="btn ana" data-yn-git="' + (n + 1) + '">' + (n + 1) + ' →</button>' : '<button type="button" class="btn ana" data-yn-bitir>Teslim et</button>') + '</div></div>' +
          '<aside class="yn-form" aria-label="Optik form">' + YD.form.html({ kip: 'sinav', dolu: tas.cevap, aktif: n, bayrak: tas.bayrak, kod: YD.denemeAd(d) }) + '</aside>' +
        '</div></div>';
      var akt = kok.querySelector('.yf-s.aktif'); if (akt && formAcik && akt.scrollIntoView) akt.scrollIntoView({ block: 'nearest' });
      tikla();
    }
    function tikla() {
      var el = YD.el('[data-yn-saat]', kok); if (!el) return;
      var kalan = tas.bitis - Date.now();
      el.textContent = YD.sure(kalan / 1000);
      el.classList.toggle('az', kalan < 15 * 60 * 1000);
      if (kalan <= 0 && !bitiyor) { bitir(true); }
    }
    function git(m) { n = Math.max(1, Math.min(top, m)); tas.n = n; kaydet(); history.replaceState(null, '', '#deneme/' + id + '/sinav/' + n); ciz(); var s = YD.el('.yn-soru', kok); if (s && s.scrollIntoView && W.scrollY > 120) W.scrollTo(0, 0); }
    function onay() {
      var bos = top - cevapSay(tas.cevap), bay = Object.keys(tas.bayrak).filter(function (x) { return tas.bayrak[x]; });
      var p = D.createElement('div'); p.className = 'yn-onay'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-labelledby', 'yn-onay-b');
      p.innerHTML = '<div class="kagit"><h2 id="yn-onay-b">Kâğıdı teslim ediyor musun?</h2><p>' + (bos ? '<b>' + bos + ' soru boş.</b> Yanlış cevap puan götürmez: boşlara bir tahmin koymak yararına.' : 'Bütün sorular işaretli.') + (bay.length ? ' Bayraklı: ' + bay.join(', ') + '.' : '') + '</p><div class="yn-onay-d"><button type="button" class="btn" data-yn-vazgec>Sınava dön</button><button type="button" class="btn ana" data-yn-evet>Teslim et</button></div></div>';
      D.body.appendChild(p); p.querySelector('[data-yn-vazgec]').focus();
      function kapat() { p.remove(); D.removeEventListener('keydown', esc_); }
      function esc_(e) { if (e.key === 'Escape') kapat(); }
      D.addEventListener('keydown', esc_);
      p.addEventListener('click', function (e) { if (e.target === p || e.target.closest('[data-yn-vazgec]')) kapat(); else if (e.target.closest('[data-yn-evet]')) { kapat(); bitir(false); } });
    }
    async function bitir(sureDoldu) {
      if (bitiyor) return; bitiyor = true; clearInterval(saat);
      kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>' + (sureDoldu ? 'Süre doldu. Kâğıtlar toplanıyor…' : 'Optik okuyucu kâğıdını okuyor…') + '</div>';
      var a = await YD.anahtar(id);
      if (!a) { bitiyor = false; kok.innerHTML = '<div class="yd-yuk kagit"><b>Cevap anahtarı alınamadı.</b> Cevapların bu cihazda duruyor; bağlantını kontrol edip yeniden teslim et. <a class="btn" href="#deneme/' + id + '/sinav/' + n + '">Sınava dön</a></div>'; return; }
      var p = YD.puanla(sorular, a, tas.cevap), s = YD.durum(), kk = kayit(s, id);
      kk.gecmis.push({ t: Date.now(), d: p.dogru, y: p.yanlis, b: p.bos, puan: p.puan, tip: p.tip, cevap: tas.cevap, sn: Math.round((Math.min(Date.now(), tas.bitis) - tas.bas) / 1000) });
      if (YD.tekrar) YD.tekrar.denemeAktar(s, id, p.soru, kk.gecmis[kk.gecmis.length - 1].t);   /* 21.12.2026: yanlışlar laboratuvardaki tekrar kutusuna */
      kk.gecmis = kk.gecmis.slice(-12); delete kk.taslak;
      kk.gecmis.slice(0, -1).forEach(function (g) { delete g.cevap; });   /* 75 deneme 1 MB ilerleme sınırına sığsın: işaretler yalnız son turda (inceleme onu okur) */
      YD.gunlukEkle(s, cevapSay(tas.cevap)); YD.durumYaz(s);
      YD.git('deneme/' + id + '/sonuc');
    }
    kok.onclick = function (e) {
      var g = e.target.closest('[data-yn-git]'); if (g) { git(+g.getAttribute('data-yn-git')); return; }
      var f = e.target.closest('[data-yf-no]'); if (f) { git(+f.getAttribute('data-yf-no')); if (W.innerWidth <= 1400) { formAcik = false; ciz(); } return; }
      if (e.target.closest('[data-yn-bayrak]')) { tas.bayrak[n] = !tas.bayrak[n]; kaydet(); ciz(); return; }
      if (e.target.closest('[data-yn-form]')) { formAcik = !formAcik; ciz(); return; }
      if (e.target.closest('[data-yn-bitir]')) onay();
    };
    var cozBagla = YD.soru.bagla(kok, {
      sec: function (h) { tas.cevap[n] = tas.cevap[n] === h ? null : h; if (tas.cevap[n] && tas.elenen[n]) tas.elenen[n] = tas.elenen[n].filter(function (x) { return x !== h; }); kaydet(); ciz(); var b = kok.querySelector('.yf-s.aktif .yf-b.dol'); if (b && !YD.sakin()) b.classList.add('ciz'); },
      ele: function (h) { var e = tas.elenen[n] = tas.elenen[n] || [], i = e.indexOf(h); if (i >= 0) e.splice(i, 1); else { e.push(h); if (tas.cevap[n] === h) tas.cevap[n] = null; } kaydet(); ciz(); }
    });
    function ok(e) { if (/input|textarea|select/i.test((e.target || {}).tagName || '') || D.querySelector('.yn-onay')) return; if (e.key === 'ArrowRight') { e.preventDefault(); git(n + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); git(n - 1); } }
    D.addEventListener('keydown', ok);
    ciz(); saat = setInterval(tikla, 1000);
    YD.ayril = function () { clearInterval(saat); cozBagla(); D.removeEventListener('keydown', ok); kok.onclick = null; D.body.classList.remove('yd-sinav'); };
  }

  /* ---------- sonuç ---------- */
  function sonuc(kok, id) {
    var d = YD.bul(id), st = YD.durum(), k = kayit(st, id), g = k.gecmis[k.gecmis.length - 1], once = k.gecmis[k.gecmis.length - 2];
    if (!d || !g) { YD.git('deneme'); return; }
    var sr = {}; d.veri.sorular.forEach(function (q) { var v = g.cevap[q.no] || null; sr[q.no] = { ver: v, dogru: null, r: v ? 'y' : 'b' }; });
    var hedef = st.hedef.puan;
    kok.innerHTML = '<section class="wrap yn-sonuc">' +
      '<a class="yd-geri" href="#deneme">← denemeler</a>' +
      '<div class="yn-s-ust">' +
        '<div class="kagit yn-s-puan" data-gir="dus" style="--r:-1deg"><span class="etiket">' + esc(YD.denemeAd(d)) + ' · sonuç belgesi</span>' +
          '<b class="yn-s-b" data-yn-puan>0</b><span class="yn-s-alt">puan · 100 üzerinden</span>' +
          '<ul class="yn-s-dyb"><li class="d"><b>' + g.d + '</b> doğru</li><li class="y"><b>' + g.y + '</b> yanlış</li><li class="b"><b>' + g.b + '</b> boş</li><li><b>' + YD.sure(g.sn) + '</b> süre</li></ul>' +
          (once ? '<p class="yn-s-fark ' + (g.puan >= once.puan ? 'iyi' : '') + '">Önceki denemeye göre ' + (g.puan >= once.puan ? '+' : '−') + YD.puanYaz(Math.abs(g.puan - once.puan)) + '</p>' : '') +
          (hedef ? '<p class="yn-s-fark ' + (g.puan >= hedef ? 'iyi' : '') + '">' + (g.puan >= hedef ? 'Hedefin (' + hedef + ') geçildi!' : 'Hedefe ' + Math.ceil((hedef - g.puan) / 1.25) + ' doğru var.') + '</p>' : '') +
          (g.b ? '<p class="yn-s-not">Boş bıraktığın ' + g.b + ' soruda tahmin koysaydın, şans eseri yaklaşık ' + Math.round(g.b / 5) + ' doğru daha gelebilirdi.</p>' : '') +
        '</div>' +
        '<div class="kagit yn-s-tip" data-gir="yukari"><span class="etiket">soru tipi dökümü</span><ul>' + YD.SIRA.map(function (t) {
          var x = g.tip[t] || { d: 0, y: 0, b: 0, n: YD.tipSay(t) }, tip = YD.TIP[t];
          return '<li style="--t:' + tip.renk + '"><a href="#lab/' + t + '"><span class="yn-t-ad">' + esc(tip.ad) + '</span><span class="yn-t-c" aria-hidden="true"><i class="d" style="--w:' + (x.d / x.n * 100) + '%"></i><i class="y" style="--w:' + (x.y / x.n * 100) + '%"></i></span><span class="mono">' + x.d + '/' + x.n + '</span></a></li>';
        }).join('') + '</ul><small>Bir tipe dokun: o tipin laboratuvarı açılır.</small></div>' +
      '</div>' +
      '<div class="yn-s-form" data-gir="yukari"><div class="yn-s-fb"><h2>Kâğıdın</h2><a class="btn ana" href="#deneme/' + id + '/incele/1">Soru soru incele →</a><button type="button" class="btn" data-yn-tekrar>Yeniden çöz</button></div><div data-yn-sform>' + YD.form.html({ kip: 'sonuc', sonuc: sr, adres: '#deneme/' + id + '/incele/', kod: 'OKUNUYOR…' }) + '</div></div>' +
      '</section>';
    YD.say(YD.el('[data-yn-puan]', kok), g.puan, 1400, g.puan % 1 ? 2 : 0);
    YD.anahtar(id).then(function (a) {
      if (!a) return; var p = YD.puanla(d.veri.sorular, a, g.cevap), yer = YD.el('[data-yn-sform]', kok); if (!yer) return;
      yer.innerHTML = YD.form.html({ kip: 'sonuc', sonuc: p.soru, adres: '#deneme/' + id + '/incele/', kod: p.dogru + ' DOĞRU' });
      if (g.puan >= (st.hedef.puan || 101) && W.ACX && W.ACX.odul) try { W.ACX.odul('Hedef puan!'); } catch (e) { /* ödül yok */ }
    });
    YD.el('[data-yn-tekrar]', kok).addEventListener('click', function () { var s = YD.durum(), kk = kayit(s, id); kk.taslak = { cevap: {}, bayrak: {}, elenen: {}, n: 1, bas: Date.now(), bitis: Date.now() + SURE }; YD.durumYaz(s); YD.git('deneme/' + id + '/sinav/1'); });
  }

  /* ---------- inceleme ---------- */
  function incele(kok, id, n) {
    var d = YD.bul(id), st = YD.durum(), k = kayit(st, id), g = k.gecmis[k.gecmis.length - 1];
    if (!d || !g) { YD.git('deneme'); return; }
    var top = d.veri.sorular.length; n = Math.max(1, Math.min(top, n || 1));
    var q = d.veri.sorular[n - 1], parca = q.parca ? d.veri.parcalar[q.parca] : null;
    kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>Çözüm getiriliyor…</div>';
    YD.anahtar(id).then(function (a) {
      if (!a) { kok.innerHTML = '<div class="yd-yuk kagit">Cevap anahtarı alınamadı.</div>'; return; }
      var p = YD.puanla(d.veri.sorular, a, g.cevap);
      kok.innerHTML = '<section class="wrap yn-incele"><div class="yn-govde-i">' +
        '<div><a class="yd-geri" href="#deneme/' + id + '/sonuc">← sonuç</a>' +
        YD.soru.html(q, { no: n, secim: g.cevap[n] || null, sonuc: { dogru: a.cevap[n], aciklama: a.aciklama[n] }, parca: parca }) +
        '<div class="yn-gez">' + (n > 1 ? '<a class="btn" href="#deneme/' + id + '/incele/' + (n - 1) + '">← ' + (n - 1) + '</a>' : '<span></span>') +
          '<a class="btn" href="#lab/' + YD.tipAna(q.tip) + '">Bu tipin laboratuvarı</a>' +
          (n < top ? '<a class="btn ana" href="#deneme/' + id + '/incele/' + (n + 1) + '">' + (n + 1) + ' →</a>' : '<span></span>') + '</div></div>' +
        '<aside class="yn-form acik">' + YD.form.html({ kip: 'sonuc', sonuc: p.soru, adres: '#deneme/' + id + '/incele/', kod: p.dogru + ' DOĞRU' }) + '</aside>' +
        '</div></section>';
      var akt = kok.querySelector('.yf-s[href$="/' + n + '"]'); if (akt) akt.classList.add('aktif');
    });
  }

  YD.sayfa.deneme = function (kok, p) {
    var id = p[0], kip = p[1];
    if (!id) return lobi(kok);
    /* sorular ilk açılışta istenir (lobi yalnız künyeyi bilir) */
    var d = YD.bul(id);
    if (d && !d.veri && (kip === 'sinav' || kip === 'sonuc' || kip === 'incele')) {
      kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>Kitapçık getiriliyor…</div>';
      YD.denemeVeri(id).then(function (v) {
        if (location.hash.indexOf('#deneme/' + id) !== 0) return;
        if (!v) { kok.innerHTML = '<div class="yd-yuk kagit"><b>Kitapçık alınamadı.</b> Bağlantını kontrol et. <a class="btn" href="#deneme">Salona dön</a></div>'; return; }
        YD.sayfa.deneme(kok, p);
      });
      return;
    }
    if (kip === 'sinav') return sinav(kok, id, parseInt(p[2], 10));
    if (kip === 'sonuc') return sonuc(kok, id);
    if (kip === 'incele') return incele(kok, id, parseInt(p[2], 10));
    lobi(kok);
  };
})();
