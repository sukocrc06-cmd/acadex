/* ==========================================================================
   ACADINGO · YDS · soru tipi laboratuvarları (assets/yd-lab.js), 16.12.2026 · genişletme 21.12.2026
   #lab                       kitapçık sekmeleri: 10 tip, isabet halkası, çözülen/toplam + karışık pratik, tekrar kutusu
   #lab/<tip>                 strateji kartı + setler (10'arlı, zorluk) + konu süzgeci (dil bilgisi, cümle tamamlama)
   #lab/<tip>/<n>             pratik: setin noktaları; seç → anında kontrol (yds_anahtar), açıklama, süre halkası
   #lab/<tip>/<n>/<konu>      pratik, yalnız o konudaki sorular arasında gezinerek
   #lab/karisik[/<i>]         karışık pratik: sınav ağırlığına göre 10 tipten 20 soru, karışık sırada
   #lab/tekrar[/sira]         tekrar kutusu: yanlış yapılan lab ve deneme soruları 1 → 3 → 7 gün aralıkla
   İlerleme: s.lab['lab-<tip>'] = { cozum: { no: {s, ok, tip, sn} }, gecmis: [{t, d, n}] }
             s.karisik = { liste: [{id, n}], cevap: { i: {s, ok} }, t }
             s.tekrar = { kutu: { 'lab-kelime#3' | 'deneme-5#12': {t, k, v, e} }, ogrenildi, aktar: { deneme-id: t } }
   Araştırma notu: karışık (interleaved) pratik ve aralıklı tekrar, tek tipi art arda çalışmaya göre son testte
   daha iyi sonuç veriyor (Brunmair ve Richter, 2019; Latimier ve ark., 2021). Setler zorluk sırasıyla yazılır.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc, GUN = 864e5;

  /* ---------- sabitler ---------- */
  var KONU = { zaman: 'Zamanlar', edilgen: 'Edilgen yapı', kosul: 'Koşul ve dilek', baglac: 'Bağlaçlar ve geçişler', iliskili: 'Sıfat cümlecikleri', isim: 'İsim cümlecikleri', modal: 'Kiplik (modal)', fiilimsi: 'Fiilimsiler (-ing / to)', edat: 'Edatlar', karsilastirma: 'Karşılaştırma ve nicelik', devrik: 'Devrik yapılar', uyum: 'Özne-fiil uyumu' };
  var ZOR = { orta: 'orta', sinav: 'sınav', zor: 'zor' };
  /* karışık set: ÖSYM ağırlığına yakın 20 soru (okuma 20/80 → 3 …) */
  var KARISIK = { kelime: 2, dilbilgisi: 3, cloze: 2, tamamlama: 3, ceviri: 2, okuma: 3, diyalog: 1, anlam: 1, paragraf: 1, bozan: 2 };
  var ARALIK = [1, 3, 7];   /* tekrar kutusu: gün; üçüncü doğrudan sonra öğrenildi */
  var KUTU_SINIR = 400;

  function halka(oran, renk, boy) {
    var r = 22, c = 2 * Math.PI * r, p = oran == null ? 0 : oran;
    return '<svg class="yl-halka" viewBox="0 0 56 56" width="' + (boy || 56) + '" height="' + (boy || 56) + '" aria-hidden="true"><circle cx="28" cy="28" r="' + r + '" class="z"/><circle cx="28" cy="28" r="' + r + '" class="d" style="stroke:' + renk + ';stroke-dasharray:' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '"/><text x="28" y="33" text-anchor="middle">' + (oran == null ? '·' : Math.round(oran * 100)) + '</text></svg>';
  }
  function labVeri(t) { return YD.bul('lab-' + t); }
  function kayit(st, t) { var id = 'lab-' + t; st.lab[id] = st.lab[id] || { cozum: {}, gecmis: [] }; st.lab[id].cozum = st.lab[id].cozum || {}; st.lab[id].gecmis = st.lab[id].gecmis || []; return st.lab[id]; }

  /* ---------- setler (saf): aynı parçanın soruları bölünmez, en çok 10 soru ---------- */
  function setler(v) {
    var bloklar = [], S = [];
    (v && v.sorular || []).forEach(function (q, i) { var son = bloklar[bloklar.length - 1]; if (q.parca && son && son.p === q.parca) son.n.push(i + 1); else bloklar.push({ p: q.parca || null, n: [i + 1] }); });
    bloklar.forEach(function (b) { var s = S[S.length - 1]; if (!s || s.nolar.length + b.n.length > 10) S.push(s = { nolar: [] }); s.nolar = s.nolar.concat(b.n); });
    return S.map(function (s, i) {
      var say = {}; s.nolar.forEach(function (n) { var z = v.sorular[n - 1].z || 'orta'; say[z] = (say[z] || 0) + 1; });
      var z = Object.keys(say).sort(function (a, b) { return say[b] - say[a] || Object.keys(ZOR).indexOf(b) - Object.keys(ZOR).indexOf(a); })[0];
      return { i: i + 1, nolar: s.nolar, z: z };
    });
  }
  function setBul(v, n) { var S = setler(v); for (var i = 0; i < S.length; i++) if (S[i].nolar.indexOf(n) >= 0) return { set: S[i], top: S.length, sonraki: S[i + 1] || null }; return null; }
  function konular(v) { var o = {}; (v && v.sorular || []).forEach(function (q, i) { if (q.konu) (o[q.konu] = o[q.konu] || []).push(i + 1); }); return o; }

  /* ---------- tekrar kutusu (saf) ---------- */
  function gunBasi(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function tk(st) { st.tekrar = st.tekrar || {}; st.tekrar.kutu = st.tekrar.kutu || {}; st.tekrar.aktar = st.tekrar.aktar || {}; st.tekrar.ogrenildi = st.tekrar.ogrenildi || 0; return st.tekrar; }
  var tekrar = {
    ekle: function (st, a, tip, simdi) {
      var T = tk(st), s = simdi || Date.now(), x = T.kutu[a];
      if (x) { x.k = 0; x.v = gunBasi(s) + GUN; return x; }
      T.kutu[a] = x = { t: YD.tipAna(tip), k: 0, v: gunBasi(s) + GUN, e: s };
      var L = Object.keys(T.kutu); if (L.length > KUTU_SINIR) { L.sort(function (p, q) { return T.kutu[q].k - T.kutu[p].k || T.kutu[p].e - T.kutu[q].e; }); delete T.kutu[L[0]]; }
      return x;
    },
    sonuc: function (st, a, ok, simdi) {
      var T = tk(st), s = simdi || Date.now(), x = T.kutu[a]; if (!x) return null;
      if (ok) { x.k++; if (x.k >= ARALIK.length) { delete T.kutu[a]; T.ogrenildi++; return 'ogrenildi'; } x.v = gunBasi(s) + ARALIK[x.k] * GUN; }
      else { x.k = 0; x.v = gunBasi(s) + GUN; }
      return x;
    },
    vadeli: function (st, simdi) { var T = tk(st), s = simdi || Date.now(); return Object.keys(T.kutu).filter(function (a) { return T.kutu[a].v <= s; }).sort(function (p, q) { return T.kutu[p].v - T.kutu[q].v || T.kutu[p].e - T.kutu[q].e; }); },
    /* teslim edilen denemenin yanlışları (boşlar değil) → kutu; aynı deneme denemesi bir kez */
    denemeAktar: function (st, id, soru, t, simdi) {
      var T = tk(st); if (T.aktar[id] && T.aktar[id] >= t) return 0; var n = 0;
      Object.keys(soru || {}).forEach(function (no) { var r = soru[no]; if (r && r.r === 'y') { tekrar.ekle(st, id + '#' + no, r.tip || YD.noTip(+no), simdi); n++; } });
      T.aktar[id] = t; return n;
    },
    ARALIK: ARALIK
  };

  /* ---------- karışık set (saf; rnd verilebilir) ---------- */
  function karisikKur(st, rnd) {
    rnd = rnd || Math.random; var liste = [];
    YD.SIRA.forEach(function (t) {
      var l = labVeri(t); if (!l) return; var c = kayit(st, t).cozum, top = l.veri.sorular.length, coz = [], yan = [], bos = [];
      for (var n = 1; n <= top; n++) (c[n] ? (c[n].ok ? coz : yan) : bos).push(n);
      var havuz = karistir(bos, rnd).concat(karistir(yan, rnd), karistir(coz, rnd));
      havuz.slice(0, KARISIK[t]).forEach(function (n) { liste.push({ id: l.id, n: n }); });
    });
    return { liste: karistir(liste, rnd), cevap: {}, t: Date.now() };
  }
  function karistir(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  /* ---------- ortak: tek soru oyna ---------- */
  /* c = { id, n, q, parca, renk, no, ust (html), alt: {onceki, sonraki, sonEtiket}, eski: {s}|null, kaydet(h, ok, sn) } */
  function tekSoru(kok, c) {
    var tip = YD.TIP[YD.tipAna(c.q.tip)] || { sn: 90, renk: 'var(--ink)' };
    var durum = { secim: c.eski ? c.eski.s : null, elenen: [], sonuc: null, t0: Date.now() };
    function ciz() {
      kok.innerHTML = '<section class="wrap yl-pr" style="--t:' + tip.renk + '">' +
        '<div class="yl-pr-ust">' + c.ust + '<span class="yl-sayac" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="z"/><circle cx="18" cy="18" r="15" class="d" pathLength="100" style="--s:' + tip.sn + 's"/></svg><b>' + tip.sn + '</b></span></div>' +
        YD.soru.html(c.q, { no: c.no, secim: durum.secim, elenen: durum.elenen, sonuc: durum.sonuc, parca: c.parca }) +
        '<div class="yl-alt-d">' + (c.alt.onceki ? '<a class="btn" href="' + c.alt.onceki + '">← önceki</a>' : '<span></span>') +
          (durum.sonuc ? '<a class="btn ana" href="' + c.alt.sonraki + '" data-yl-sonraki>' + esc(c.alt.sonEtiket || 'Sonraki →') + '</a>' : '<span class="yl-ip">Seçeneğe dokununca kontrol edilir.</span>') +
        '</div></section>';
      if (durum.sonuc) { var x = YD.el('[data-yl-sonraki]', kok); if (x) { x.focus({ preventScroll: true }); x.addEventListener('click', function (e) { if (x.getAttribute('href') === location.hash) { e.preventDefault(); YD.yenile(); } }); } }
    }
    async function kontrol(h) {
      durum.secim = h; ciz();
      var a = await YD.anahtar(c.id);
      if (!a) { YD.soyle('Cevap anahtarı alınamadı; bağlantını kontrol et.'); return; }
      var dog = a.cevap[c.n], ok = h === dog;
      durum.sonuc = { dogru: dog, aciklama: a.aciklama[c.n] };
      if (!c.eski) c.kaydet(h, ok, Math.round((Date.now() - durum.t0) / 1000));
      if (W.ACX) { if (ok && W.ACX.sevin) W.ACX.sevin(); else if (!ok && W.ACX.uz) W.ACX.uz(); }
      ciz();
    }
    if (c.eski) YD.anahtar(c.id).then(function (a) { if (a) { durum.sonuc = { dogru: a.cevap[c.n], aciklama: a.aciklama[c.n] }; ciz(); } });
    ciz();
    YD.ayril = YD.soru.bagla(kok, {
      sec: function (h) { if (durum.sonuc) return; kontrol(h); },
      ele: function (h) { if (durum.sonuc) return; var i = durum.elenen.indexOf(h); if (i >= 0) durum.elenen.splice(i, 1); else durum.elenen.push(h); if (durum.secim === h) durum.secim = null; ciz(); }
    });
  }
  function noktalar(liste, aktif, href, sinif) {
    return '<nav class="yl-nokta" aria-label="Sorular">' + liste.map(function (x, i) { return '<a href="' + href(x, i) + '" class="' + (x === aktif ? 'on ' : '') + (sinif(x, i) || '') + '" aria-label="' + (i + 1) + '. soru"></a>'; }).join('') + '</nav>';
  }
  /* lab cevabını yaz: ilk cevap sayılır; yanlışsa tekrar kutusuna */
  function labKaydet(t, n, q, h, ok, sn) {
    var s = YD.durum(), kk = kayit(s, t);
    if (!kk.cozum[n]) { kk.cozum[n] = { s: h, ok: ok, tip: q.tip, sn: sn }; YD.gunlukEkle(s, 1); }
    if (!ok) tekrar.ekle(s, 'lab-' + t + '#' + n, q.tip);
    YD.durumYaz(s);
  }

  /* ---------- lobi ---------- */
  function lobi(kok) {
    var st = YD.durum(), is = YD.tipIsabet(st), T = tk(st), vade = tekrar.vadeli(st).length, kutuSay = Object.keys(T.kutu).length, k = st.karisik;
    var kBitti = k && k.liste && Object.keys(k.cevap || {}).length >= k.liste.length;
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">soru tipi laboratuvarları</span><h1 class="disp">On soru tipi, <span class="yd-alt">on ayrı tezgâh.</span></h1>' +
      '<p class="giris">YDS soruları her yıl aynı on kalıpta gelir. Her tezgâhta önce stratejiyi gör, sonra 10 soruluk setlerle pratik yap: seçeneğin üstünü kalemle çizerek ele, işaretle, açıklamayı oku.</p></div></section>' +
      '<section class="wrap yl-ozel">' +
        '<a class="kagit yl-oz" href="#lab/karisik" data-gir="yukari" style="--t:#E3A80F"><span class="yl-oz-ik" aria-hidden="true">⤨</span><b>Karışık pratik</b><small>' + (k && k.liste && !kBitti ? 'Yarım set: ' + Object.keys(k.cevap || {}).length + '/' + k.liste.length + ' · devam et' : 'On tipten 20 soru, sınav ağırlığında ve karışık sırada. Tipleri ayırt etmeyi öğretir.') + '</small></a>' +
        '<a class="kagit yl-oz" href="#lab/tekrar" data-gir="yukari" style="--t:#C93B2B;--d:.06s"><span class="yl-oz-ik" aria-hidden="true">↻</span><b>Tekrar kutusu</b><small>' + (vade ? '<em class="yl-rozet">' + vade + '</em> soru bugün tekrar bekliyor' : kutuSay ? 'Bugün tekrar yok · kutuda ' + kutuSay + ' soru' : 'Lab ve denemede yanlış yaptığın sorular 1, 3 ve 7 gün sonra yeniden gelir.') + (T.ogrenildi ? ' · ' + T.ogrenildi + ' öğrenildi' : '') + '</small></a>' +
      '</section>' +
      '<section class="wrap yl-raf">' + YD.SIRA.map(function (t, i) {
        var tip = YD.TIP[t], a = YD.tipAralik(t), l = labVeri(t), kk = kayit(st, t), coz = Object.keys(kk.cozum).length, top = l ? l.veri.sorular.length : 0, sn = l ? setler(l.veri).length : 0;
        return '<a class="yl-kitap" href="#lab/' + t + '" style="--t:' + tip.renk + ';--i:' + i + '" data-gir="yukari">' +
          '<span class="yl-sirt mono">' + a[0] + '–' + a[1] + (sn ? ' · ' + sn + ' set' : '') + '</span>' +
          '<span class="yl-ik" aria-hidden="true">' + esc(tip.ikon) + '</span>' +
          '<b>' + esc(tip.ad) + '</b><small>' + esc(tip.soru) + '</small>' +
          '<span class="yl-alt">' + halka(is[t].oran, tip.renk, 46) + '<span>' + (top ? coz + '/' + top + ' çözüldü' : 'içerik yok') + '<br><em>' + YD.tipSay(t) + ' soru sınavda</em></span></span></a>';
      }).join('') + '</section>';
  }

  /* ---------- strateji + setler ---------- */
  function strateji(kok, t) {
    var tip = YD.TIP[t], a = YD.tipAralik(t), l = labVeri(t), st = YD.durum(), k = kayit(st, t), coz = Object.keys(k.cozum).length, top = l ? l.veri.sorular.length : 0;
    var dogru = Object.keys(k.cozum).filter(function (n) { return k.cozum[n].ok; }).length;
    var ilk = 1; while (k.cozum[ilk] && ilk <= top) ilk++;
    var S = l ? setler(l.veri) : [], K = l ? konular(l.veri) : {};
    var setHtml = S.length ? '<section class="wrap yl-setler-k" style="--t:' + tip.renk + '"><h2 class="yl-bh">Setler <small>' + S.length + ' set · ' + top + ' soru</small></h2><div class="yl-setler">' + S.map(function (s, i) {
      var c = s.nolar.filter(function (n) { return k.cozum[n]; }), d = c.filter(function (n) { return k.cozum[n].ok; }).length, bas = s.nolar.filter(function (n) { return !k.cozum[n]; })[0] || s.nolar[0];
      var bitti = c.length === s.nolar.length;
      return '<a class="kagit yl-set' + (bitti ? ' bitti' : c.length ? ' yarim' : '') + '" href="#lab/' + t + '/' + bas + '" data-gir="yukari" style="--d:' + (i * .03).toFixed(2) + 's"><span class="mono">SET ' + s.i + '</span><b>' + s.nolar.length + ' soru</b><span class="yl-zor z-' + s.z + '">' + ZOR[s.z] + '</span>' +
        '<span class="yl-set-c" aria-label="' + c.length + ' çözüldü, ' + d + ' doğru">' + (bitti ? '✓ ' + d + '/' + s.nolar.length : c.length ? c.length + '/' + s.nolar.length : 'başla') + '</span></a>';
    }).join('') + '</div>' +
      (Object.keys(K).length ? '<h2 class="yl-bh">Konuya göre <small>yalnız seçtiğin konunun soruları</small></h2><p class="yl-konu">' + Object.keys(KONU).filter(function (x) { return K[x]; }).map(function (x) {
        var L = K[x], cz = L.filter(function (n) { return k.cozum[n]; }).length, bas = L.filter(function (n) { return !k.cozum[n]; })[0] || L[0];
        return '<a href="#lab/' + t + '/' + bas + '/' + x + '">' + esc(KONU[x]) + ' <em>' + cz + '/' + L.length + '</em></a>';
      }).join('') + '</p>' : '') + '</section>' : '';
    kok.innerHTML = '<section class="wrap yl-tez" style="--t:' + tip.renk + '">' +
      '<a class="yd-geri" href="#lab">← bütün tipler</a>' +
      '<div class="yl-tez-ic">' +
        '<div class="kagit yl-str" data-gir="dus" style="--r:-.6deg">' +
          '<span class="yl-damga mono">SORU ' + a[0] + '–' + a[1] + ' · ' + YD.tipSay(t) + ' SORU</span>' +
          '<h1 class="disp"><span aria-hidden="true">' + esc(tip.ikon) + '</span> ' + esc(tip.ad) + '</h1><p class="yl-soru">' + esc(tip.soru) + '</p>' +
          '<h2>Çözüm sırası</h2><ol class="yl-adim">' + tip.adim.map(function (x, i) { return '<li style="--g:' + (i * .18 + .3) + 's"><span class="yl-tik" aria-hidden="true"></span>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<h2>Tuzaklar</h2><ul class="yl-tuzak">' + tip.tuzak.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h2>Sinyal sözcükler</h2><p class="yl-sinyal">' + tip.sinyal.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p>' +
        '</div>' +
        '<aside class="yl-yan">' +
          '<div class="kagit yl-sure" data-gir="yukari"><small>önerilen süre</small><b>' + tip.sn + ' sn</b><span>soru başına · toplam ' + Math.round(tip.sn * YD.tipSay(t) / 60) + ' dk</span></div>' +
          '<div class="kagit yl-bas" data-gir="yukari" style="--d:.08s">' + halka(coz ? dogru / coz : null, tip.renk, 74) +
            '<p>' + (top ? coz + '/' + top + ' soru çözüldü' + (coz ? ' · ' + dogru + ' doğru' : '') : 'Bu tezgâhta henüz soru yok.') + '</p>' +
            (top ? (coz < top ? '<a class="btn ana" href="#lab/' + t + '/' + ilk + '">' + (coz ? 'Kaldığın yerden: ' + ilk + '. soru' : 'Pratiğe başla') + ' →</a>' : '<a class="btn ana" href="#lab/' + t + '/1">Çözümleri incele</a>') : '') +
            (coz ? '<button type="button" class="btn yl-sifir" data-yl-sifir>Baştan çöz</button>' : '') +
            '<small class="yl-kl">Klavye: <kbd>A</kbd>–<kbd>E</kbd> seç · <kbd>Shift</kbd>+harf ele</small>' +
          '</div>' +
        '</aside>' +
      '</div></section>' + setHtml;
    var sf = YD.el('[data-yl-sifir]', kok);
    if (sf) sf.addEventListener('click', function () {
      var s = YD.durum(), kk = kayit(s, t), c = kk.cozum, n = Object.keys(c).length;
      if (n) kk.gecmis.push({ t: Date.now(), d: Object.keys(c).filter(function (x) { return c[x].ok; }).length, n: n });
      kk.cozum = {}; YD.durumYaz(s); YD.yenile();
    });
  }

  /* ---------- pratik: set ya da konu içinde ---------- */
  function pratik(kok, t, n, konu) {
    var l = labVeri(t); if (!l) { kok.innerHTML = '<div class="yd-yuk kagit">Bu laboratuvarın içeriği yok.</div>'; return; }
    var sorular = l.veri.sorular, top = sorular.length; n = Math.max(1, Math.min(top, n));
    var q = sorular[n - 1], tip = YD.TIP[t], st = YD.durum(), k = kayit(st, t), K = konular(l.veri);
    if (konu && !(K[konu] && K[konu].indexOf(n) >= 0)) konu = null;
    var liste, baslik, sonraki, sonEtiket, ek = konu ? '/' + konu : '';
    if (konu) { liste = K[konu]; baslik = '<span class="yl-set-et">' + esc(KONU[konu]) + ' · ' + (liste.indexOf(n) + 1) + '/' + liste.length + '</span>'; }
    else { var sb = setBul(l.veri, n); liste = sb.set.nolar; baslik = '<span class="yl-set-et">Set ' + sb.set.i + '/' + sb.top + ' · <i class="yl-zor z-' + sb.set.z + '">' + ZOR[sb.set.z] + '</i></span>'; }
    var j = liste.indexOf(n), sonra = liste[j + 1], once = liste[j - 1];
    if (sonra) { sonraki = '#lab/' + t + '/' + sonra + ek; sonEtiket = 'Sonraki →'; }
    else if (!konu && setBul(l.veri, n).sonraki) { sonraki = '#lab/' + t + '/' + setBul(l.veri, n).sonraki.nolar[0]; sonEtiket = 'Set bitti · sonraki set →'; }
    else { sonraki = '#lab/' + t; sonEtiket = 'Tezgâha dön · özet'; }
    var ust = '<a class="yd-geri" href="#lab/' + t + '">← ' + esc(tip.ad) + '</a>' + baslik +
      noktalar(liste, n, function (x) { return '#lab/' + t + '/' + x + ek; }, function (x) { var z = kayit(YD.durum(), t).cozum[x]; return z ? (z.ok ? 'ok' : 'yan') : ''; });
    tekSoru(kok, { id: l.id, n: n, q: q, parca: q.parca && l.veri.parcalar ? l.veri.parcalar[q.parca] : null, no: n + '/' + top, ust: ust, eski: k.cozum[n] || null,
      alt: { onceki: once ? '#lab/' + t + '/' + once + ek : null, sonraki: sonraki, sonEtiket: sonEtiket },
      kaydet: function (h, ok, sn) { labKaydet(t, n, q, h, ok, sn); } });
  }

  /* ---------- karışık pratik ---------- */
  function karisik(kok, p) {
    var st = YD.durum(), k = st.karisik;
    if (p[0] === 'yeni') { st.karisik = karisikKur(st); YD.durumYaz(st); return YD.git('lab/karisik/1'); }
    var i = parseInt(p[0], 10);
    if (!i || !k || !k.liste || !k.liste.length) {
      var bit = k && k.liste && k.liste.length && Object.keys(k.cevap || {}).length >= k.liste.length, oz = '';
      if (k && k.liste && k.liste.length) {
        var tipD = {}; k.liste.forEach(function (x, j) { var c = k.cevap[j + 1], t = x.id.replace(/^lab-/, ''); tipD[t] = tipD[t] || { d: 0, n: 0 }; if (c) { tipD[t].n++; if (c.ok) tipD[t].d++; } });
        var d = Object.keys(k.cevap).filter(function (x) { return k.cevap[x].ok; }).length;
        oz = '<div class="kagit yl-kz"><h2>' + (bit ? 'Son karışık set: ' + d + '/' + k.liste.length + ' doğru' : 'Yarım set: ' + Object.keys(k.cevap).length + '/' + k.liste.length + ' cevaplandı') + '</h2><p class="yl-kz-t">' +
          YD.SIRA.filter(function (t) { return tipD[t]; }).map(function (t) { var x = tipD[t]; return '<span style="--t:' + YD.TIP[t].renk + '"><b>' + esc(YD.TIP[t].kisa) + '</b> ' + x.d + '/' + x.n + '</span>'; }).join('') + '</p>' +
          (bit ? '' : '<a class="btn ana" href="#lab/karisik/' + ilkBos(k) + '">Kaldığın yerden →</a>') + '</div>';
      }
      kok.innerHTML = '<section class="wrap yl-tez"><a class="yd-geri" href="#lab">← bütün tipler</a><div class="kagit yl-str" style="--t:#E3A80F"><span class="yl-damga mono">KARIŞIK · 20 SORU</span><h1 class="disp">Karışık pratik</h1>' +
        '<p>Sınavda sorular karışık gelir: her soruda önce "bu hangi tip, hangi strateji?" diye karar vermen gerekir. Karışık set, on tipten sınav ağırlığına göre 20 soru seçer (okuma ve dil bilgisi daha çok) ve sırayı karıştırır. Önce çözmediğin, sonra yanlış yaptığın sorular gelir.</p>' +
        '<p class="yl-ip">Araştırma: tipleri karıştırarak çalışmak, tek tipi art arda çalışmaya göre son testte daha iyi sonuç verir. Cevapların laboratuvar ilerlemene de yazılır; yanlışlar tekrar kutusuna düşer.</p>' +
        '<a class="btn ana" href="#lab/karisik/yeni">' + (k && k.liste && k.liste.length ? 'Yeni karışık set' : 'Karışık seti başlat') + ' →</a></div>' + oz + '</section>';
      return;
    }
    i = Math.max(1, Math.min(k.liste.length, i));
    var x = k.liste[i - 1], l = YD.bul(x.id); if (!l || !l.veri.sorular[x.n - 1]) { kok.innerHTML = '<div class="yd-yuk kagit">Bu soru artık yok. <a class="btn" href="#lab/karisik/yeni">Yeni set</a></div>'; return; }
    var q = l.veri.sorular[x.n - 1], t = l.veri.tip, eski = k.cevap[i] || null;
    var ust = '<a class="yd-geri" href="#lab/karisik">← karışık pratik</a><span class="yl-set-et">Karışık · ' + i + '/' + k.liste.length + '</span>' +
      noktalar(k.liste.map(function (_, j) { return j + 1; }), i, function (j) { return '#lab/karisik/' + j; }, function (j) { var c = YD.durum().karisik.cevap[j]; return c ? (c.ok ? 'ok' : 'yan') : ''; });
    tekSoru(kok, { id: l.id, n: x.n, q: q, parca: q.parca && l.veri.parcalar ? l.veri.parcalar[q.parca] : null, no: i + '/' + k.liste.length, ust: ust, eski: eski,
      alt: { onceki: i > 1 ? '#lab/karisik/' + (i - 1) : null, sonraki: i < k.liste.length ? '#lab/karisik/' + (i + 1) : '#lab/karisik', sonEtiket: i < k.liste.length ? 'Sonraki →' : 'Seti bitir · özet' },
      kaydet: function (h, ok, sn) { var s = YD.durum(); if (s.karisik) { s.karisik.cevap[i] = { s: h, ok: ok }; YD.durumYaz(s); } labKaydet(t, x.n, q, h, ok, sn); } });
  }
  function ilkBos(k) { for (var j = 1; j <= k.liste.length; j++) if (!k.cevap[j]) return j; return 1; }

  /* ---------- tekrar kutusu ---------- */
  async function denemeleriAktar() {
    var s = YD.durum(), T = tk(s), degisti = false;
    for (var id in (s.deneme || {})) {
      var g = (s.deneme[id].gecmis || []).slice(-1)[0]; if (!g || !g.cevap || (T.aktar[id] && T.aktar[id] >= g.t)) continue;
      var a = await YD.anahtar(id); if (!a) continue;
      var soru = {}; Object.keys(g.cevap).forEach(function (no) { var v = g.cevap[no]; if (v) soru[no] = { r: v === a.cevap[no] ? 'd' : 'y', tip: YD.noTip(+no) }; });
      tekrar.denemeAktar(s, id, soru, g.t); degisti = true;
    }
    if (degisti) YD.durumYaz(s);
    return degisti;
  }
  async function tekrarSoru(a) {
    var m = /^(.+)#(\d+)$/.exec(a); if (!m) return null; var id = m[1], n = +m[2], v;
    if (/^lab-/.test(id)) { var l = YD.bul(id); v = l && l.veri; } else v = await YD.denemeVeri(id);
    if (!v || !v.sorular || !v.sorular[n - 1]) return null;
    var q = v.sorular[n - 1]; return { id: id, n: n, q: q, parca: q.parca && v.parcalar ? v.parcalar[q.parca] : null, kaynak: /^lab-/.test(id) ? 'laboratuvar' : (YD.bul(id) || {}).baslik || id };
  }
  function tekrarSayfa(kok, p) {
    var st = YD.durum(), T = tk(st), V = tekrar.vadeli(st);
    if (p[0] !== 'sira' || !V.length) {
      var say = [0, 0, 0]; Object.keys(T.kutu).forEach(function (a) { say[Math.min(2, T.kutu[a].k)]++; });
      var yarin = Object.keys(T.kutu).filter(function (a) { var v = T.kutu[a].v; return v > Date.now() && v <= gunBasi(Date.now()) + 2 * GUN; }).length;
      kok.innerHTML = '<section class="wrap yl-tez"><a class="yd-geri" href="#lab">← bütün tipler</a><div class="kagit yl-str" style="--t:#C93B2B"><span class="yl-damga mono">TEKRAR KUTUSU</span><h1 class="disp">Tekrar kutusu</h1>' +
        '<p>Laboratuvarda ya da teslim ettiğin denemede yanlış yaptığın her soru buraya düşer ve ertesi gün yeniden gelir. Doğru bilirsen 3 gün, sonra 7 gün sonra tekrar sorulur; üçüncü doğrudan sonra "öğrenildi" sayılır. Yanlış yaparsan kutunun başına döner.</p>' +
        '<div class="yl-kutular">' + ['1 gün', '3 gün', '7 gün'].map(function (x, i) { return '<span class="kagit"><b>' + say[i] + '</b><small>' + x + ' kutusu</small></span>'; }).join('') + '<span class="kagit iyi"><b>' + T.ogrenildi + '</b><small>öğrenildi</small></span></div>' +
        (V.length ? '<a class="btn ana" href="#lab/tekrar/sira">Bugünün tekrarı: ' + V.length + ' soru →</a>' : '<p class="yl-ip">' + (Object.keys(T.kutu).length ? 'Bugün tekrar bekleyen soru yok.' + (yarin ? ' Yarın ' + yarin + ' soru gelecek.' : '') : 'Kutu boş. Laboratuvarda ya da denemede yanlış yaptığın sorular buraya gelecek.') + '</p>') +
        '<p class="yl-ip" data-yl-aktar></p></div></section>';
      denemeleriAktar().then(function (d) { if (d && sonRota() === 'lab/tekrar') YD.yenile(); });
      return;
    }
    var a = V[0];
    kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>Soru getiriliyor…</div>';
    tekrarSoru(a).then(function (x) {
      if (sonRota() !== 'lab/tekrar/sira') return;
      if (!x) { var s = YD.durum(); delete tk(s).kutu[a]; YD.durumYaz(s); YD.yenile(); return; }
      var kutu = T.kutu[a], ust = '<a class="yd-geri" href="#lab/tekrar">← tekrar kutusu</a><span class="yl-set-et">Tekrar · kalan ' + V.length + ' · ' + esc(x.kaynak) + ' · kutu ' + (kutu.k + 1) + '/3</span>';
      tekSoru(kok, { id: x.id, n: x.n, q: x.q, parca: x.parca, no: 'T', ust: ust, eski: null,
        alt: { onceki: null, sonraki: '#lab/tekrar/sira', sonEtiket: V.length > 1 ? 'Sonraki tekrar →' : 'Tekrarı bitir' },
        kaydet: function (h, ok) { var s = YD.durum(), r = tekrar.sonuc(s, a, ok); YD.gunlukEkle(s, 1); YD.durumYaz(s); if (r === 'ogrenildi') YD.soyle('Öğrenildi: bu soru kutudan çıktı.'); } });
    });
  }
  function sonRota() { return (location.hash || '').replace(/^#\/?/, ''); }

  YD.sayfa.lab = function (kok, p) {
    var t = p[0];
    if (t === 'karisik') return karisik(kok, p.slice(1));
    if (t === 'tekrar') return tekrarSayfa(kok, p.slice(1));
    if (!t || !YD.TIP[t]) return lobi(kok);
    if (p[1]) return pratik(kok, t, parseInt(p[1], 10) || 1, p[2] || null);
    strateji(kok, t);
  };
  YD.tekrar = tekrar;
  YD.lab = { halka: halka, kayit: kayit, setler: setler, setBul: setBul, konular: konular, karisikKur: karisikKur, KONU: KONU, ZOR: ZOR, KARISIK: KARISIK };
})();
