/* ==========================================================================
   ACADINGO · YDS · kelime stüdyosu + dil bilgisi haritası (assets/yd-kelime.js), 16.12.2026
   #kelime                   deste kutuları (8 tema × 10 + phrasal), tekrar sayacı
   #kelime/deste/<i>         kart çevirme: ön yüz sözcük, arka yüz anlam · aile · kalıp · eşanlam · örnek
   #kelime/tekrar            vakti gelen kartlar (Leitner: ARALIK gün)
   #kelime/test/<i>          10 soruluk karma test (anlam seç / örnek cümlede boşluk)
   #kelime/eslestir          phrasal verb ↔ anlam eşleştirme (6'lı turlar, süre)
   #dilbilgisi[/<konu>]      8 konu haritası; konu sayfasında kural kartları + 3 soru (yds_anahtar 'dilbilgisi-1')
   İlerleme: s.kelime.kutu[sözcük] = {k: 0–5, son: zaman}; s.dilbilgisi[konu] = {cevap: {n: {s, ok}}}
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;
  var ARALIK = [0, 1, 2, 4, 8, 16];   /* kutu → kaç gün sonra tekrar */
  var GUN = 864e5;

  function veri() { var r = YD.bul('kelime-1'); return r ? r.veri : { desteler: [], phrasal: [] }; }
  function kartlar(i) {
    var v = veri();
    if (i === 'phrasal') return v.phrasal.map(function (p) { return { w: p.pv, t: 'phr. v.', tr: p.tr, aile: [], kalip: [], es: p.es.split(/,\s*/), en: p.en, trc: p.trc }; });
    return (v.desteler[i] || { kelimeler: [] }).kelimeler;
  }
  function kutu(st) { st.kelime.kutu = st.kelime.kutu || {}; return st.kelime.kutu; }
  function vakti(x, simdi) { return x && (simdi || Date.now()) >= x.son + ARALIK[x.k] * GUN; }
  function tekrarListe(st, simdi) {
    var k = kutu(st), v = veri(), l = [];
    v.desteler.forEach(function (d) { d.kelimeler.forEach(function (w) { if (k[w.w] && k[w.w].k < 5 && vakti(k[w.w], simdi)) l.push(w); }); });
    return l;
  }
  function tekrarSay(st) { return tekrarListe(st).length; }
  function notla(st, w, bildi, zor) {
    var k = kutu(st), x = k[w] || { k: 0, son: 0 };
    x.k = bildi ? Math.min(5, x.k + 1) : zor ? Math.max(1, x.k) : 1; x.son = Date.now(); k[w] = x;
    return x;
  }
  /* örnek cümlede sözcüğü boşluğa çevir (çekimli biçimleri de: analysed, declined, emerges…) */
  function bosalt(en, w) {
    var kok = w.split(' ')[0], govde = kok.length > 5 ? kok.slice(0, kok.length - (/[e]$/.test(kok) ? 1 : 2)) : kok;
    var re = new RegExp('\\b' + govde.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*' + (w.indexOf(' ') > 0 ? '(\\s+' + w.split(' ').slice(1).join('\\s+') + ')?' : ''), 'i');
    return re.test(en) ? en.replace(re, '----') : null;
  }
  function karistir(a, tohum) { var b = a.slice(), s = tohum || Math.random() * 1e9; for (var i = b.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  /* test soruları (saf): deste kelimelerinden 10 soru; yarısı anlam, yarısı boşluk */
  function testUret(liste, tohum) {
    var ks = karistir(liste, tohum).slice(0, 10);
    return ks.map(function (w, i) {
      var diger = karistir(liste.filter(function (x) { return x.w !== w.w; }), (tohum || 7) + i).slice(0, 4);
      var bos = i % 2 ? bosalt(w.en, w.w) : null;
      var secs = karistir([w].concat(diger), (tohum || 3) * (i + 2));
      return bos ? { tur: 'bosluk', govde: bos, ipucu: w.trc, secenekler: secs.map(function (x) { return x.w; }), dogru: secs.indexOf(w), w: w.w }
                 : { tur: 'anlam', govde: w.w, ipucu: w.t, secenekler: secs.map(function (x) { return x.tr; }), dogru: secs.indexOf(w), w: w.w };
    });
  }

  function kartHtml(w, ters) {
    return '<div class="yk-kart' + (ters ? ' ters' : '') + '" data-yk-cevir tabindex="0" role="button" aria-label="Kartı çevir">' +
      '<div class="yk-on"><span class="yk-tur mono">' + esc(w.t) + '</span><b>' + esc(w.w) + '</b><small>çevirmek için dokun · boşluk</small></div>' +
      '<div class="yk-arka"><b>' + esc(w.w) + '</b><p class="yk-tr">' + esc(w.tr) + '</p>' +
        (w.aile && w.aile.length ? '<div class="yk-aile"><span class="etiket">aile</span>' + w.aile.map(function (a) { return '<span><em>' + esc(a[0]) + '</em> <small>' + esc(a[1]) + '</small> ' + esc(a[2]) + '</span>'; }).join('') + '</div>' : '') +
        (w.kalip && w.kalip.length ? '<div class="yk-kalip"><span class="etiket">kalıp</span>' + w.kalip.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="yk-es"><span class="etiket">≈</span>' + w.es.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' +
        '<p class="yk-ornek">' + esc(w.en) + '<br><small>' + esc(w.trc) + '</small></p></div></div>';
  }

  /* ---------- kutular ---------- */
  function lobi(kok) {
    var st = YD.durum(), k = kutu(st), v = veri(), tk = tekrarSay(st);
    var desteler = v.desteler.map(function (d, i) { return { i: i, ad: d.ad, renk: d.renk, l: d.kelimeler }; }).concat([{ i: 'phrasal', ad: 'Phrasal verbs', renk: '#1A2A5C', l: kartlar('phrasal') }]);
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">kelime stüdyosu</span><h1 class="disp">Sözcüğü ailesiyle, <span class="yd-alt">kalıbıyla öğren.</span></h1>' +
      '<p class="giris">YDS kelime sorusu çoğu zaman edatla ya da birlikte gelen sözcükle çözülür. Her kart: anlam, sözcük ailesi, kalıp, eşanlamlılar ve örnek cümle. Bildiğin kart kutu atlar; unuttuğun başa döner.</p>' +
      '<div class="yd-bas-d">' + (tk ? '<a class="btn ana" href="#kelime/tekrar">' + tk + ' kart tekrarda →</a>' : '<span class="yk-bos">Bugün tekrar bekleyen kart yok.</span>') + '<a class="btn" href="#kelime/eslestir">Phrasal eşleştirme</a><a class="btn" href="#dilbilgisi">Dil bilgisi haritası</a></div></div></section>' +
      '<section class="wrap yk-raf">' + desteler.map(function (d, j) {
        var gor = d.l.filter(function (w) { return k[w.w]; }).length, usta = d.l.filter(function (w) { return k[w.w] && k[w.w].k >= 4; }).length;
        return '<article class="yk-kutu" style="--t:' + d.renk + ';--i:' + j + '" data-gir="yukari">' +
          '<div class="yk-kapak" aria-hidden="true">' + d.l.slice(0, 3).map(function (w, x) { return '<span style="--x:' + x + '">' + esc(w.w) + '</span>'; }).join('') + '</div>' +
          '<b>' + esc(d.ad) + '</b><small>' + d.l.length + ' kart · ' + gor + ' görüldü · ' + usta + ' usta</small>' +
          '<span class="yk-cubuk" aria-hidden="true"><i style="--w:' + (d.l.length ? usta / d.l.length * 100 : 0) + '%"></i><i class="g" style="--w:' + (d.l.length ? (gor - usta) / d.l.length * 100 : 0) + '%"></i></span>' +
          '<div class="yk-d"><a class="btn ana" href="#kelime/deste/' + d.i + '">Çalış</a>' + (d.i !== 'phrasal' ? '<a class="btn" href="#kelime/test/' + d.i + '">Test</a>' : '') + '</div></article>';
      }).join('') + '</section>';
  }

  /* ---------- kart akışı (deste ya da tekrar) ---------- */
  function akis(kok, liste, baslik, donus) {
    var i = 0, ters = false, bildi = 0;
    if (!liste.length) { kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yd-yuk">Burada şu an kart yok. 🎉</div></section>'; return; }
    function ciz() {
      if (i >= liste.length) {
        kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yk-bitti" data-gir="dus"><b>' + bildi + '/' + liste.length + '</b><p>kartı bildin. Bilmediklerin yarın yeniden gelecek.</p><div class="yd-bas-d"><a class="btn ana" href="#kelime">Kutulara dön</a>' + (donus ? '<a class="btn" href="' + donus + '">Teste geç</a>' : '') + '</div></div></section>';
        if (W.ACX && W.ACX.girisler) W.ACX.girisler(kok); return;
      }
      var w = liste[i];
      kok.innerHTML = '<section class="wrap yk-akis"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">' + esc(baslik) + ' · ' + (i + 1) + '/' + liste.length + '</span></div>' +
        '<div class="yk-sahne">' + kartHtml(w, ters) + '</div>' +
        '<div class="yk-not"' + (ters ? '' : ' hidden') + '><button type="button" class="btn yk-n0" data-yk-not="0">Bilmiyordum <kbd>1</kbd></button><button type="button" class="btn yk-n1" data-yk-not="1">Zordu <kbd>2</kbd></button><button type="button" class="btn ana yk-n2" data-yk-not="2">Bildim <kbd>3</kbd></button></div></section>';
    }
    function cevir() { ters = !ters; var k = YD.el('.yk-kart', kok); if (k) k.classList.toggle('ters', ters); var n = YD.el('.yk-not', kok); if (n) n.hidden = !ters; }
    function not(v) { if (!ters) return; var s = YD.durum(); notla(s, liste[i].w, v === 2, v === 1); if (v === 2) bildi++; YD.gunlukEkle(s, 1); YD.durumYaz(s); i++; ters = false; ciz(); }
    kok.onclick = function (e) { if (e.target.closest('[data-yk-cevir]')) cevir(); var n = e.target.closest('[data-yk-not]'); if (n) not(+n.getAttribute('data-yk-not')); };
    function tus(e) { if (e.key === ' ' || e.key === 'Enter') { if (D.activeElement && D.activeElement.tagName === 'BUTTON' && !D.activeElement.hasAttribute('data-yk-cevir')) return; e.preventDefault(); cevir(); } else if (/^[123]$/.test(e.key)) not(+e.key - 1); }
    D.addEventListener('keydown', tus);
    YD.ayril = function () { D.removeEventListener('keydown', tus); kok.onclick = null; };
    ciz();
  }

  /* ---------- test ---------- */
  function test(kok, di) {
    var liste = kartlar(di); if (!liste.length) return lobi(kok);
    var sorular = testUret(liste), i = 0, dogru = 0, secim = null;
    function ciz() {
      if (i >= sorular.length) {
        kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yk-bitti" data-gir="dus"><b>' + dogru + '/10</b><p>' + (dogru >= 8 ? 'Bu deste oturuyor.' : 'Kaçırdıkların tekrar kutusuna düştü.') + '</p><div class="yd-bas-d"><a class="btn ana" href="#kelime/test/' + di + '">Yeni test</a><a class="btn" href="#kelime/deste/' + di + '">Kartlara dön</a></div></div></section>';
        if (W.ACX && W.ACX.girisler) W.ACX.girisler(kok); return;
      }
      var q = sorular[i];
      kok.innerHTML = '<section class="wrap yk-akis"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">test · ' + (i + 1) + '/10 · ' + dogru + ' doğru</span></div>' +
        '<div class="ys-kart yk-test" style="--t:#E3A80F"><div class="ys-ust"><span class="ys-tip">' + (q.tur === 'anlam' ? 'Anlamı hangisi?' : 'Boşluğa hangisi gelir?') + '</span></div>' +
        (q.tur === 'anlam' ? '<p class="yk-tw"><b>' + esc(q.govde) + '</b> <small>' + esc(q.ipucu) + '</small></p>' : '<p class="ys-govde">' + esc(q.govde).replace('----', '<span class="ys-bos"></span>') + '</p><p class="yk-tip-ipucu">' + esc(q.ipucu) + '</p>') +
        '<div class="ys-sec">' + q.secenekler.map(function (s, j) {
          var c = 'ys-s'; if (secim != null) { if (j === q.dogru) c += ' dogru'; else if (j === secim) c += ' yanlis'; }
          return '<div class="' + c + '"><button type="button" class="ys-sb" data-yk-sec="' + j + '"' + (secim != null ? ' disabled' : '') + '><i class="ys-balon">' + YD.HARF[j] + '</i><span class="ys-st">' + esc(s) + '</span></button></div>';
        }).join('') + '</div>' +
        (secim != null ? '<div class="yl-alt-d"><span></span><button type="button" class="btn ana" data-yk-ileri>' + (i < 9 ? 'Sonraki →' : 'Sonuç') + '</button></div>' : '') + '</div></section>';
      var b = YD.el('[data-yk-ileri]', kok); if (b) b.focus({ preventScroll: true });
    }
    kok.onclick = function (e) {
      var s = e.target.closest('[data-yk-sec]');
      if (s && secim == null) { secim = +s.getAttribute('data-yk-sec'); var q = sorular[i], ok = secim === q.dogru; if (ok) dogru++; var st = YD.durum(); notla(st, q.w, ok, false); YD.gunlukEkle(st, 1); YD.durumYaz(st); ciz(); return; }
      if (e.target.closest('[data-yk-ileri]')) { i++; secim = null; ciz(); }
    };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
  }

  /* ---------- phrasal eşleştirme ---------- */
  function eslestir(kok) {
    var tum = veri().phrasal; if (!tum.length) return lobi(kok);
    var tur = 0, puan = 0, t0 = Date.now(), sol = null;
    function yeniTur() { return karistir(tum, Date.now() % 9973).slice(0, 6); }
    var set = yeniTur(), sag = karistir(set, 31), bitti = {};
    function ciz() {
      kok.innerHTML = '<section class="wrap yk-oyun"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">phrasal eşleştirme · tur ' + (tur + 1) + ' · ' + puan + ' eşleşme</span></div>' +
        '<p class="giris">Soldan bir fiil, sağdan anlamını seç.</p><div class="yk-oyun-ic"><div class="yk-oyun-sut">' +
        set.map(function (p) { return '<button type="button" class="yk-oyun-k' + (bitti[p.pv] ? ' bitti' : '') + (sol === p.pv ? ' sec' : '') + '" data-yk-sol="' + esc(p.pv) + '"' + (bitti[p.pv] ? ' disabled' : '') + '>' + esc(p.pv) + '</button>'; }).join('') +
        '</div><div class="yk-oyun-sut">' + sag.map(function (p) { return '<button type="button" class="yk-oyun-k sag' + (bitti[p.pv] ? ' bitti' : '') + '" data-yk-sag="' + esc(p.pv) + '"' + (bitti[p.pv] ? ' disabled' : '') + '>' + esc(p.tr) + '</button>'; }).join('') + '</div></div></section>';
    }
    kok.onclick = function (e) {
      var a = e.target.closest('[data-yk-sol]'); if (a) { sol = a.getAttribute('data-yk-sol'); ciz(); return; }
      var b = e.target.closest('[data-yk-sag]'); if (!b || !sol) return;
      var hedef = b.getAttribute('data-yk-sag');
      if (hedef === sol) { bitti[sol] = 1; puan++; sol = null; if (W.ACX && W.ACX.sevin) W.ACX.sevin(); }
      else { b.classList.add('salla'); setTimeout(function () { b.classList.remove('salla'); }, 400); return; }
      if (Object.keys(bitti).length === set.length) { tur++; set = yeniTur(); sag = karistir(set, 31 + tur); bitti = {}; var st = YD.durum(); YD.gunlukEkle(st, 6); st.kelime.eslestir = Math.max(st.kelime.eslestir || 0, puan); YD.durumYaz(st); YD.soyle('Tur bitti: ' + Math.round((Date.now() - t0) / 1000) + ' sn'); t0 = Date.now(); }
      ciz();
    };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
  }

  YD.sayfa.kelime = function (kok, p) {
    if (p[0] === 'deste') { var i = p[1] === 'phrasal' ? 'phrasal' : +p[1] || 0, l = kartlar(i), ad = i === 'phrasal' ? 'Phrasal verbs' : (veri().desteler[i] || {}).ad || 'deste'; return akis(kok, l, ad, i === 'phrasal' ? null : '#kelime/test/' + i); }
    if (p[0] === 'tekrar') return akis(kok, tekrarListe(YD.durum()), 'tekrar');
    if (p[0] === 'test') return test(kok, +p[1] || 0);
    if (p[0] === 'eslestir') return eslestir(kok);
    lobi(kok);
  };

  /* ---------- dil bilgisi haritası ---------- */
  function dbVeri() { var r = YD.bul('dilbilgisi-1'); return r ? r.veri.konular : []; }
  YD.sayfa.dilbilgisi = function (kok, p) {
    var konular = dbVeri(), st = YD.durum();
    var konu = konular.filter(function (k) { return k.id === p[0]; })[0];
    if (!konu) {
      kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap"><span class="etiket">dil bilgisi haritası</span><h1 class="disp">Sekiz durak, <span class="yd-alt">bütün dil bilgisi soruları.</span></h1>' +
        '<p class="giris">Soru 7–16 ve cloze\'un yarısı bu konulardan gelir. Her durakta kurallar ve üç soru.</p></div></section>' +
        '<section class="wrap yg-harita">' + konular.map(function (k, i) {
          var c = (st.dilbilgisi[k.id] || {}).cevap || {}, d = Object.keys(c).filter(function (x) { return c[x].ok; }).length, n = Object.keys(c).length;
          return '<a class="yg-durak' + (n === k.sorular.length ? ' bitti' : '') + '" href="#dilbilgisi/' + k.id + '" style="--i:' + i + '" data-gir="yukari"><span class="yg-no mono">' + (i + 1) + '</span><b>' + esc(k.ad) + '</b><small>' + (n ? d + '/' + k.sorular.length + ' doğru' : k.kurallar.length + ' kural · ' + k.sorular.length + ' soru') + '</small></a>';
        }).join('') + '</section>';
      return;
    }
    var cev = (st.dilbilgisi[konu.id] || {}).cevap || {}, anah = null;
    function ciz() {
      kok.innerHTML = '<section class="wrap yg-konu"><a class="yd-geri" href="#dilbilgisi">← harita</a>' +
        '<h1 class="disp">' + esc(konu.ad) + '</h1><p class="giris">' + esc(konu.ozet) + '</p>' +
        '<div class="yg-kurallar">' + konu.kurallar.map(function (r, i) { return '<div class="kagit yg-kural" data-gir="dus" style="--r:' + (i % 2 ? .6 : -.6) + 'deg;--d:' + (i * .06) + 's"><b>' + esc(r[0]) + '</b><p>' + esc(r[1]) + '</p><p class="yg-orn">' + esc(r[2]) + '</p></div>'; }).join('') + '</div>' +
        '<h2 class="yg-h">Üç soru</h2><div class="yg-sorular">' + konu.sorular.map(function (q) {
          var c = cev[q.no], ak = konu.id + '-' + q.no;
          return '<div class="yg-soru" data-yg-no="' + q.no + '">' + YD.soru.html(q, { no: q.no, secim: c ? c.s : null, sonuc: c && anah ? { dogru: anah.cevap[ak], aciklama: anah.aciklama[ak] } : null }) + '</div>';
        }).join('') + '</div>' +
        '<div class="yl-alt-d"><span></span>' + (function () { var j = konular.indexOf(konu); return j < konular.length - 1 ? '<a class="btn ana" href="#dilbilgisi/' + konular[j + 1].id + '">Sonraki durak: ' + esc(konular[j + 1].ad) + ' →</a>' : '<a class="btn ana" href="#lab/dilbilgisi">Dil bilgisi laboratuvarı →</a>'; })() + '</div></section>';
    }
    async function sec(no, h) {
      if (cev[no]) return;
      anah = anah || await YD.anahtar('dilbilgisi-1'); if (!anah) { YD.soyle('Cevap anahtarı alınamadı.'); return; }
      var ok = anah.cevap[konu.id + '-' + no] === h, s = YD.durum();
      s.dilbilgisi[konu.id] = s.dilbilgisi[konu.id] || { cevap: {} }; s.dilbilgisi[konu.id].cevap[no] = { s: h, ok: ok };
      cev = s.dilbilgisi[konu.id].cevap; YD.gunlukEkle(s, 1); YD.durumYaz(s); ciz();
    }
    kok.onclick = function (e) { var b = e.target.closest('[data-yd-sec]'); if (!b || b.disabled) return; var q = b.closest('[data-yg-no]'); sec(+q.getAttribute('data-yg-no'), b.getAttribute('data-yd-sec')); };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
    if (Object.keys(cev).length) YD.anahtar('dilbilgisi-1').then(function (a) { anah = a; if (a) ciz(); });
  };

  YD.kelime = { ARALIK: ARALIK, notla: notla, vakti: vakti, tekrarListe: tekrarListe, tekrarSay: tekrarSay, testUret: testUret, bosalt: bosalt, karistir: karistir };
})();
