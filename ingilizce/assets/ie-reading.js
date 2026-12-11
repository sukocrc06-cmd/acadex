/* ==========================================================================
   ACADINGO · IELTS · Reading Lab (assets/ie-reading.js), 12.12.2026
   Rotalar: #reading (lobi + denemeler + soru tipi rehberi) · #reading/sinav[/<id>] (60 dk) ·
            #reading/pratik[/<id>] (süresiz, metin metin kontrol) · #reading/sonuc[/<id>] ·
            #reading/incele[/<id>][/<soru>]. id yoksa önerilen (yarım kalan > çözülmemiş > ilk) ya da son çözülen.
   İçerik: IE.bul('reading-1').veri; anahtar sınav bitince IE.anahtar(id) (RPC ielts_anahtar).
   Taslak (cevaplar, bitiş zamanı) ACX.ls 'ielts' → taslak[id]: sayfa yenilense de sürer.
   Vurgulama: metinde seç → sarı kalem; vurguya dokun → silinir (yalnız bu oturum).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var TIP_AD = { tfng: 'True / False / Not Given', ynng: 'Yes / No / Not Given', bosluk: 'Not ve özet tamamlama', paragraf: 'Paragraf eşleme', coklu: 'İki seçenek seç', mcq: 'Çoktan seçmeli', kutu: 'Kutudan özet tamamlama', plan: 'Plan / harita etiketleme', eslestir: 'Eşleştirme', kisa: 'Kısa cevap', baslik: 'Başlık eşleme', sonek: 'Cümle sonu eşleme', ozellik: 'Özellik eşleme' };
  var SURE = 60 * 60;
  var o = null, tik = null;
  /* aynı sınav motoru iki bölüm için: Reading (metin, 60 dk) ve Listening (ses, ie-listening.js) */
  var TUR = {
    reading: { bolum: 'reading', ad: 'Reading', parca: 'Passage', PARCA: 'PASSAGE', tablo: IE.OKUMA, renk: 'var(--reading)' },
    listening: { bolum: 'listening', ad: 'Listening', parca: 'Part', PARCA: 'PART', tablo: IE.DINLEME, renk: 'var(--listening)' }
  };

  function kayit(b) { return IE.bolum(b || 'reading')[0] || null; }
  function kayitDurum(s, b) { s[b] = s[b] || {}; return s[b]; }

  /* ================= LOBİ ================= */
  /* birden çok deneme: adres #<bölüm>/<kip>/<id>[/<soru>]; id yoksa önerilen deneme */
  function oneriDeneme(b, liste) {
    var s = IE.durum(), kd = kayitDurum(s, b);
    return liste.filter(function (r) { return s.taslak[r.id]; })[0] || liste.filter(function (r) { return !(kd[r.id] && kd[r.id].gecmis && kd[r.id].gecmis.length); })[0] || liste[0];
  }
  function sonYapilan(b, liste) {
    var kd = kayitDurum(IE.durum(), b), en = null;
    liste.forEach(function (r) { var k = kd[r.id]; if (k && k.son && (!en || k.son.t > kd[en.id].son.t)) en = r; });
    return en || liste[0];
  }
  function sayfaGenel(b, lobiFn) {
    return function (kok, p) {
      var liste = IE.bolum(b);
      if (!liste.length) { kok.innerHTML = '<div class="ie-yuk kagit">' + TUR[b].ad + ' içeriği bulunamadı. Yönetici içerik SQL\'ini çalıştırınca burada açılır.</div>'; return; }
      var alt = p[0] || '', bul = function (id) { return liste.filter(function (r) { return r.id === id; })[0]; };
      if (alt === 'sinav' || alt === 'pratik') return sinav(kok, bul(p[1]) || oneriDeneme(b, liste), alt);
      if (alt === 'sonuc') return sonuc(kok, bul(p[1]) || sonYapilan(b, liste));
      if (alt === 'incele') { var r0 = bul(p[1]); return incele(kok, r0 || sonYapilan(b, liste), r0 ? +p[2] || 0 : +p[1] || 0); }
      lobiFn(kok, oneriDeneme(b, liste), liste);
    };
  }
  /* lobide deneme listesi (Reading ve Listening ortak) */
  function denemeler(c, liste) {
    if (liste.length < 2) return '';
    var s = IE.durum(), kd = kayitDurum(s, c.bolum);
    return '<section class="bolum ir-denemeler"><div class="wrap"><span class="etiket">denemeler</span><div class="ir-dl">' + liste.map(function (r, i) {
      var k = kd[r.id], g = k && k.gecmis || [], en = g.length ? Math.max.apply(null, g.map(function (x) { return x.band; })) : null, t = s.taslak[r.id];
      return '<div class="kagit ir-dk" style="--i:' + i + '" data-gir="yukari"><span class="mono">' + esc(r.baslik.split('·').pop().trim()) + '</span>' +
        '<b>' + r.veri.metinler.map(function (m) { return esc(m.baslik); }).join(' · ') + '</b>' +
        '<span class="ir-dk-d">' + (en != null ? 'en iyi ' + IE.bandYaz(en) + ' · ' + g.length + ' deneme' : t ? 'yarım kaldı' : 'henüz çözülmedi') + '</span>' +
        '<div class="dugmeler"><a class="btn ana" href="#' + c.bolum + '/' + (t ? t.mod : 'sinav') + '/' + r.id + '">' + (t ? 'Sürdür' : 'Sınav') + '</a><a class="btn" href="#' + c.bolum + '/pratik/' + r.id + '">Pratik</a>' + (g.length ? '<a class="btn" href="#' + c.bolum + '/sonuc/' + r.id + '">Sonuç</a>' : '') + '</div></div>';
    }).join('') + '</div></div></section>';
  }
  IE.sayfa.reading = sayfaGenel('reading', function (kok, r, liste) { lobi(kok, r, liste); });

  function lobi(kok, r, liste) {
    var s = IE.durum(), t = (s.taslak || {})[r.id], gec = (kayitDurum(s, 'reading')[r.id] || {}).gecmis || [], v = r.veri;
    kok.innerHTML =
      '<section class="ir-lobi"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="ir-lobi-g">' +
          '<div data-gir="yukari"><span class="yer"><span class="saat" style="background:var(--reading)">Reading</span><span>Academic · 60 dk · 40 soru</span></span>' +
            '<h1 class="disp">Reading <span class="alt">Lab</span></h1>' +
            '<p class="giris">Üç metin, giderek zorlaşır. Gerçek sınavdaki gibi soru tipleri, süre ve puanlama. Sonunda her cevabın metindeki kanıtını görürsün.</p>' +
            '<div class="dugmeler">' +
              (t ? '<a class="btn ana" href="#reading/' + t.mod + '/' + r.id + '">Kaldığın yerden sürdür (' + (t.mod === 'sinav' ? 'sınav' : 'pratik') + ')</a>' : '<a class="btn ana" href="#reading/sinav/' + r.id + '">' + esc(r.baslik.split('·').pop().trim()) + ' · sınava başla</a>') +
              '<a class="btn" href="#reading/pratik/' + r.id + '">Pratik kipi</a>' +
              (gec.length ? '<a class="btn" href="#reading/sonuc/' + r.id + '">Son sonucun</a>' : '') +
            '</div>' +
            (t ? '<button class="ir-sil" data-ir-sil>taslağı sil, baştan başla</button>' : '') +
          '</div>' +
          '<div class="ir-kitapcik" data-gir="dus" style="--r:-2deg">' + v.metinler.map(function (m, i) {
            return '<div class="kagit ir-kapak" style="--i:' + i + '"><span class="mono">PASSAGE ' + m.no + ' · ' + m.ilk + '–' + m.son + '</span><b>' + esc(m.baslik) + '</b><small>' + m.gruplar.map(function (g) { return TIP_AD[g.tip]; }).filter(function (x, j, a) { return a.indexOf(x) === j; }).join(' · ') + '</small><i class="ir-zorluk" style="--z:' + (i + 1) + '"></i></div>';
          }).join('') + '</div>' +
        '</div>' +
        (gec.length ? '<div class="ir-gecmis" data-gir="yukari"><span class="etiket">denemelerin</span><div class="ir-cubuk">' + gec.slice(-8).map(function (g) { return '<span style="--b:' + (g.band / 9).toFixed(3) + '"><b>' + IE.bandYaz(g.band) + '</b><small>' + g.dogru + '/40</small></span>'; }).join('') + '</div></div>' : '') +
      '</div></section>' + denemeler(TUR.reading, liste || [r]) + rehber();
    var sil = IE.el('[data-ir-sil]', kok); if (sil) sil.onclick = function () { var s2 = IE.durum(); delete s2.taslak[r.id]; IE.durumYaz(s2); lobi(kok, r, liste); };
    rehberKur(kok);
  }

  /* --------- soru tipi rehberi (özgün örnekler) --------- */
  var TF_ORNEK = { metin: 'The library opens at 9 a.m. on weekdays and at 11 a.m. at weekends.', ifade: [
    ['The library opens at 9 a.m. on Tuesdays.', 'TRUE', 'Salı hafta içi günü; metinle aynı anlam.'],
    ['The library opens at the same time every day.', 'FALSE', 'Metin hafta sonu 11\'de açıldığını söylüyor: ters bilgi.'],
    ['The library is busier at weekends.', 'NOT GIVEN', 'Kalabalık hakkında hiçbir şey yazmıyor.']] };
  function rehber() {
    return '<section class="bolum ir-rehber"><div class="wrap"><span class="etiket">soru tipi rehberi</span><h2 class="disp">Yedi soru tipi, yedi taktik</h2>' +
      '<div class="ir-r-g">' +
        '<div class="kagit ir-tf" data-gir="yukari"><header><b>True / False / Not Given</b><small>bilgi mi?</small></header>' +
          '<p class="ir-tf-m"><span class="mono">metin</span>' + esc(TF_ORNEK.metin) + '</p>' +
          '<div class="ir-tf-sahne" data-ir-tf><p class="ir-tf-i"></p><span class="damga ir-tf-d"></span><p class="ir-tf-n"></p></div>' +
          '<ul class="ir-tf-k"><li><b>TRUE</b> metin aynı şeyi başka kelimelerle söylüyor</li><li><b>FALSE</b> metin tersini söylüyor</li><li><b>NOT GIVEN</b> metinde bu bilgi yok</li></ul></div>' +
        '<div class="ir-r-k">' + [
          ['Yes / No / Not Given', 'Bilgiyi değil yazarın görüşünü sorar. "I find", "in my view", "unconvincing" gibi görüş kelimelerini ara.'],
          ['Not / özet tamamlama', 'Kelime sınırını oku: ONE WORD ONLY ise iki kelime yanlış sayılır. Cevap metinden birebir alınır; yazım ve tekil/çoğul önemli.'],
          ['Paragraf eşleme', 'Önce kısa ifadeyi anla (a reason, a reference to…), sonra paragrafları tara. Bir harf birden fazla kullanılabilir.'],
          ['İki seçenek seç', 'İki doğru da metinde ayrı ayrı geçer. Her doğru harf ayrı puan; sıra önemli değil.'],
          ['Çoktan seçmeli', 'Sorular metindeki sırayla gelir. Metinde geçen kelimeyi taşıyan seçenek genelde tuzaktır; anlamı karşılaştır.'],
          ['Kutudan özet', 'Kutudaki kelimeler metindekinin eş anlamlısıdır. Boşluğun kelime türünü (isim, sıfat, fiil) önce tahmin et.']
        ].map(function (x, i) { return '<div class="kagit" data-gir="yukari" style="--d:' + (i * .05) + 's"><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('') +
        '<div class="kagit ir-zaman-k" data-gir="yukari"><b>Zaman planı</b><div class="ir-zp"><span style="--w:.3">Passage 1 · 17 dk</span><span style="--w:.33">Passage 2 · 20 dk</span><span style="--w:.37">Passage 3 · 23 dk</span></div><p>Metinler zorlaşır; ilkinde zaman kazan. Takıldığın soruyu işaretle, sona bırak.</p></div>' +
        '</div></div></div></section>';
  }
  function rehberKur(kok) {
    var s = IE.el('[data-ir-tf]', kok); if (!s) return; var i = 0;
    function goster() {
      var x = TF_ORNEK.ifade[i % 3];
      s.querySelector('.ir-tf-i').textContent = x[0]; s.querySelector('.ir-tf-n').textContent = x[2];
      var d = s.querySelector('.ir-tf-d'); d.textContent = x[1]; d.className = 'damga ir-tf-d ' + (x[1] === 'TRUE' ? 'yesil' : x[1] === 'FALSE' ? 'kirmizi' : 'gri');
      s.classList.remove('oyna'); void s.offsetWidth; s.classList.add('oyna'); i++;
    }
    goster(); var t = setInterval(goster, 4200);
    IE.ayril = function () { clearInterval(t); };
  }

  /* ================= SINAV / PRATİK ================= */
  function sinav(kok, r, mod) {
    var s = IE.durum(); s.taslak = s.taslak || {};
    var t = s.taslak[r.id];
    var c = TUR[r.bolum];
    if (!t || t.mod !== mod) { t = { mod: mod, cevap: {}, isaret: {}, basla: Date.now(), bitis: mod === 'sinav' && c.bolum === 'reading' ? Date.now() + SURE * 1000 : null, metin: 1, kontrol: {} }; s.taslak[r.id] = t; IE.durumYaz(s); }
    o = { r: r, v: r.veri, t: t, kok: kok, anahtar: null, c: c };
    D.body.classList.add('ie-sinav');
    kok.innerHTML = gorunum(o, mod);
    kur(o, mod);
  }

  function gorunum(o, mod) {
    var v = o.v, c = o.c, dinle = c.bolum === 'listening';
    function sol() {
      var metinler = v.metinler.map(function (m) { var goster = mod === 'incele' || (o.t && o.t.kontrol && o.t.kontrol[m.no]); return dinle && !goster ? '' : metinHtml(m, goster ? o.anahtar : null, v.roller); }).join('');
      return dinle && mod !== 'incele' ? '<div class="il-oynat" data-il-oynat></div>' + metinler : metinler;
    }
    return '<div class="ir-sinav" data-mod="' + mod + '" data-b="' + c.bolum + '">' +
      '<div class="ir-ust"><div class="ir-ust-g">' +
        '<a class="ir-cik" href="#' + c.bolum + '" title="Çık (cevaplar saklanır)">✕</a>' +
        '<b class="ir-ad">IELTS ' + c.ad + (mod === 'pratik' ? ' · pratik' : mod === 'incele' ? ' · inceleme' : '') + '</b>' +
        '<div class="ir-sekmeler" role="tablist">' + v.metinler.map(function (m) { return '<button role="tab" data-ir-m="' + m.no + '">' + c.parca + ' ' + m.no + '<small>' + m.ilk + '–' + m.son + '</small></button>'; }).join('') + '</div>' +
        (mod !== 'incele' ? '<span class="ir-saat mono" data-ir-saat aria-live="off">' + (mod === 'sinav' && !dinle ? '60:00' : '00:00') + '</span>' : '') +
        (mod === 'sinav' ? '<button class="btn ana ir-bitir" data-ir-bitir>Bitir</button>' : mod === 'pratik' ? '<button class="btn ir-bitir" data-ir-bitir>Bitir ve puanla</button>' : '<a class="btn" href="#' + c.bolum + '/sonuc/' + o.r.id + '">Sonuca dön</a>') +
      '</div></div>' +
      '<div class="ir-mobil" role="tablist"><button data-ir-yuz="metin" aria-selected="true">' + (dinle ? (mod === 'incele' ? 'Transkript' : 'Ses') : 'Metin') + '</button><button data-ir-yuz="soru" aria-selected="false">Sorular</button></div>' +
      '<div class="ir-govde" data-yuz="metin">' +
        '<article class="ir-metin" data-ir-metin>' + sol() + '</article>' +
        '<div class="ir-ayrac" aria-hidden="true"></div>' +
        '<aside class="ir-sorular" data-ir-sorular>' + v.metinler.map(function (m) { return sorularHtml(m, o, mod); }).join('') + '</aside>' +
      '</div>' +
      '<nav class="ir-gezgin" aria-label="Sorular">' + v.metinler.map(function (m) {
        return '<div class="ir-gz-g"><span class="mono">P' + m.no + '</span>' + IE.aralik(m.ilk, m.son).map(function (n) { return '<button data-ir-git="' + n + '">' + n + '</button>'; }).join('') + '</div>';
      }).join('') + '</nav>' +
      '<dialog class="ir-onay kagit" data-ir-onay><p></p><div class="dugmeler"><button class="btn" value="iptal" data-ir-iptal>Geri dön</button><button class="btn ana" data-ir-evet>Bitir</button></div></dialog>' +
    '</div>';
  }

  /* metin: kanıt verilirse (inceleme) kanıt parçaları işaretlenir */
  function metinHtml(m, anahtar, roller) {
    var kanit = [];
    if (anahtar) Object.keys(anahtar.kanit).forEach(function (n) { var k = anahtar.kanit[n]; if (k.m === m.no) kanit.push({ s: k.s, n: +n }); });
    if (m.senaryo) return '<section class="ir-pas il-tr" data-ir-pas="' + m.no + '" hidden><header><span class="mono">TRANSKRİPT · PART ' + m.no + '</span><h2>' + esc(m.baslik) + '</h2></header>' +
      m.senaryo.filter(function (z) { return z.t; }).map(function (z) { var rl = (roller || {})[z.k] || {}; return '<p class="il-sat' + (z.k === 'anlatici' ? ' anl' : '') + '" data-rol="' + esc(z.k) + '"><b>' + esc(rl.ad || z.k) + '</b><span class="ir-mt">' + isaretli(z.t, kanit) + '</span></p>'; }).join('') + '</section>';
    return '<section class="ir-pas" data-ir-pas="' + m.no + '" hidden>' +
      '<header><span class="mono">READING PASSAGE ' + m.no + '</span><p class="ir-yon">You should spend about ' + m.sure + ' minutes on Questions ' + m.ilk + '–' + m.son + ', which are based on Reading Passage ' + m.no + ' below.</p>' +
      '<h2>' + esc(m.baslik) + '</h2>' + (m.alt ? '<p class="ir-alt">' + esc(m.alt) + '</p>' : '') + '</header>' +
      m.paragraflar.map(function (pr, i) {
        return '<p class="ir-p" data-p="' + i + '">' + (m.harfli ? '<span class="ir-harf">' + String.fromCharCode(65 + i) + '</span>' : '') + '<span class="ir-mt">' + isaretli(pr, kanit) + '</span></p>';
      }).join('') + '</section>';
  }
  function isaretli(metin, kanit) {
    var ar = [];
    kanit.forEach(function (k) { var a = metin.indexOf(k.s); if (a >= 0) ar.push({ a: a, b: a + k.s.length, n: [k.n] }); });
    ar.sort(function (x, y) { return x.a - y.a || y.b - x.b; });
    var kabul = [];
    ar.forEach(function (x) { var son = kabul[kabul.length - 1]; if (son && x.a < son.b) { son.n = son.n.concat(x.n); son.b = Math.max(son.b, x.b); } else kabul.push(x); });
    var out = '', i = 0;
    kabul.forEach(function (x) { out += esc(metin.slice(i, x.a)) + '<mark class="ir-kanit" data-k="' + x.n.join(' ') + '"><sup>' + x.n.join(',') + '</sup>' + esc(metin.slice(x.a, x.b)) + '</mark>'; i = x.b; });
    return out + esc(metin.slice(i));
  }

  function sorularHtml(m, o, mod) {
    var sonuc = mod === 'incele' ? o.sonuc : o.t.kontrol && o.t.kontrol[m.no] ? o.t.kontrol[m.no] : null, salt = !!sonuc;
    return '<section class="ir-qs" data-ir-qs="' + m.no + '" hidden>' + m.gruplar.map(function (g) { return grupHtml(g, o.t.cevap, salt, sonuc, o.anahtar); }).join('') +
      (mod === 'pratik' && !sonuc ? '<button class="btn ana ir-kontrol" data-ir-kontrol="' + m.no + '">' + o.c.parca + ' ' + m.no + '\'i kontrol et</button>' : '') +
      (mod === 'pratik' && sonuc ? '<p class="ir-kontrol-s"><b>' + sonuc.metin[m.no].dogru + '/' + sonuc.metin[m.no].toplam + '</b> doğru. Kanıtlar metinde sarı; numaraya dokun.</p>' : '') +
    '</section>';
  }

  function grupHtml(g, cevap, salt, sonuc, anahtar) {
    var nolar = g.nolar || IE.aralik(g.ilk, g.son), bas = 'Questions ' + nolar[0] + (nolar.length > 1 ? '–' + nolar[nolar.length - 1] : '');
    var h = '<div class="ir-grup" data-tip="' + g.tip + '"><header><b>' + bas + '</b><span class="ir-tipad">' + TIP_AD[g.tip] + '</span></header><p class="ir-yon">' + esc(g.yonerge) + '</p>';
    function dur(n) { if (!sonuc || !sonuc.soru[n]) return ''; return sonuc.soru[n].ok ? ' dogru' : ' yanlis'; }
    function ac(n) {
      if (!sonuc || !sonuc.soru[n] || !anahtar) return '';
      var q = sonuc.soru[n];
      return '<div class="ir-ac">' + (q.ok ? '' : '<span class="ir-dc">Doğru: <b>' + esc(q.dogru) + '</b>' + (q.neden === 'sinir' ? ' · kelime sınırı aşıldı' : q.neden === 'bos' ? ' · boş' : '') + '</span>') +
        '<p>' + esc(anahtar.aciklama[n] || '') + '</p><button class="ir-kg" data-ir-kanit="' + n + '">kanıtı göster ↗</button></div>';
    }
    function no(n) { return '<span class="ir-no" data-ir-no="' + n + '">' + n + '</span>'; }
    if (g.tip === 'tfng' || g.tip === 'ynng') {
      var sec = g.tip === 'tfng' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.m) + '</p><div class="ir-secim" role="group" aria-label="Soru ' + x.no + '">' +
          sec.map(function (c) { return '<button type="button" data-c="' + c + '" aria-pressed="' + (cevap[x.no] === c) + '"' + (salt ? ' disabled' : '') + '>' + c + '</button>'; }).join('') + '</div>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'bosluk') {
      var satir = function (t) { return esc(t).replace(/\{(\d+)\}/g, function (_, n) { return '<label class="ir-bos' + dur(+n) + '" data-no="' + n + '">' + no(n) + '<input type="text" data-in="' + n + '" value="' + esc(cevap[n] || '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Soru ' + n + '"' + (salt ? ' disabled' : '') + '></label>'; }); };
      h += '<div class="ir-not' + (g.bicim === 'ozet' ? ' ozet' : '') + '"><b>' + esc(g.baslik) + '</b>' + (g.bicim === 'ozet' ? '<p>' + g.satirlar.map(satir).join(' ') + '</p>' : '<ul>' + g.satirlar.map(function (x) { return '<li>' + satir(x) + '</li>'; }).join('') + '</ul>') + '</div>';
      if (sonuc) h += IE.aralik(g.ilk, g.son).map(function (n) { return '<div class="ir-s ince' + dur(n) + '" data-no="' + n + '">' + no(n) + ac(n) + '</div>'; }).join('');
    } else if (g.tip === 'paragraf') {
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.m) + '</p><div class="ir-secim harf" role="group" aria-label="Soru ' + x.no + '">' +
          g.harfler.map(function (c) { return '<button type="button" data-c="' + c + '" aria-pressed="' + (cevap[x.no] === c) + '"' + (salt ? ' disabled' : '') + '>' + c + '</button>'; }).join('') + '</div>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'coklu') {
      var sc = cevap['c' + g.nolar[0]] || [];
      h += '<div class="ir-s coklu' + (sonuc ? (sonuc.soru[g.nolar[0]].ok && sonuc.soru[g.nolar[1]].ok ? ' dogru' : ' yanlis') : '') + '" data-no="' + g.nolar[0] + '" data-c-grup="' + g.nolar[0] + '" data-sayi="' + g.sayi + '">' + no(g.nolar.join('–')) + '<p>' + esc(g.soru) + '</p><ul class="ir-sec">' +
        g.secenekler.map(function (x) { return '<li><button type="button" data-cc="' + x[0] + '" aria-pressed="' + (sc.indexOf(x[0]) >= 0) + '"' + (salt ? ' disabled' : '') + '><i>' + x[0] + '</i>' + esc(x[1]) + '</button></li>'; }).join('') + '</ul>' +
        (sonuc && anahtar ? '<div class="ir-ac"><span class="ir-dc">Doğru: <b>' + esc(sonuc.soru[g.nolar[0]].dogru) + '</b> · ' + ((sonuc.soru[g.nolar[0]].ok ? 1 : 0) + (sonuc.soru[g.nolar[1]].ok ? 1 : 0)) + '/2 puan</span><p>' + esc(anahtar.aciklama[g.nolar[0]]) + ' ' + esc(anahtar.aciklama[g.nolar[1]]) + '</p><button class="ir-kg" data-ir-kanit="' + g.nolar[0] + '">kanıtı göster ↗</button></div>' : '') + '</div>';
    } else if (g.tip === 'mcq') {
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.soru) + '</p><ul class="ir-sec">' +
          x.secenekler.map(function (c) { return '<li><button type="button" data-c="' + c[0] + '" aria-pressed="' + (cevap[x.no] === c[0]) + '"' + (salt ? ' disabled' : '') + '><i>' + c[0] + '</i>' + esc(c[1]) + '</button></li>'; }).join('') + '</ul>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'kisa') {
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.m) + '</p><label class="ir-bos ir-kisa">' + '<input type="text" data-in="' + x.no + '" value="' + esc(cevap[x.no] || '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Soru ' + x.no + '"' + (salt ? ' disabled' : '') + '></label>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'baslik') {
      h += '<div class="ir-kutu il-kutu ir-bl"><b class="il-kb">List of Headings</b>' + g.basliklar.map(function (k) { return '<span><b>' + k[0] + '</b>' + esc(k[1]) + '</span>'; }).join('') + '</div>';
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.m) + '</p><label class="ir-bos sec ir-blsec"><select data-in="' + x.no + '" aria-label="Soru ' + x.no + '"' + (salt ? ' disabled' : '') + '><option value="">–</option>' +
          g.basliklar.map(function (k) { return '<option value="' + k[0] + '"' + (cevap[x.no] === k[0] ? ' selected' : '') + '>' + k[0] + '</option>'; }).join('') + '</select></label>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'eslestir' || g.tip === 'plan' || g.tip === 'sonek' || g.tip === 'ozellik') {
      var harfler = g.tip === 'plan' ? g.harfler : g.secenekler.map(function (x) { return x[0]; });
      if (g.tip === 'plan') h += planSvg(g.plan);
      else h += '<div class="ir-kutu il-kutu"><b class="il-kb">' + esc(g.kutuBaslik || '') + '</b>' + g.secenekler.map(function (k) { return '<span><b>' + k[0] + '</b>' + esc(k[1]) + '</span>'; }).join('') + '</div>';
      h += g.maddeler.map(function (x) {
        return '<div class="ir-s' + dur(x.no) + '" data-no="' + x.no + '">' + no(x.no) + '<p>' + esc(x.m) + '</p><div class="ir-secim harf" role="group" aria-label="Soru ' + x.no + '">' +
          harfler.map(function (c) { return '<button type="button" data-c="' + c + '" aria-pressed="' + (cevap[x.no] === c) + '"' + (salt ? ' disabled' : '') + '>' + c + '</button>'; }).join('') + '</div>' + ac(x.no) + '</div>';
      }).join('');
    } else if (g.tip === 'kutu') {
      var harf = g.kutu.map(function (k) { return k[0]; });
      h += '<div class="ir-not ozet"><b>' + esc(g.baslik) + '</b><p>' + esc(g.metin).replace(/\{(\d+)\}/g, function (_, n) {
        return '<label class="ir-bos sec' + dur(+n) + '" data-no="' + n + '">' + no(n) + '<select data-in="' + n + '" aria-label="Soru ' + n + '"' + (salt ? ' disabled' : '') + '><option value="">–</option>' + harf.map(function (c) { return '<option' + (cevap[n] === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label>';
      }) + '</p></div><div class="ir-kutu">' + g.kutu.map(function (k) { return '<span><b>' + k[0] + '</b>' + esc(k[1]) + '</span>'; }).join('') + '</div>';
      if (sonuc) h += IE.aralik(g.ilk, g.son).map(function (n) { return '<div class="ir-s ince' + dur(n) + '" data-no="' + n + '">' + no(n) + ac(n) + '</div>'; }).join('');
    }
    return h + '</div>';
  }

  /* plan / harita (Listening): sabit öğeler + harfli noktalar */
  function planSvg(p) {
    var s = '<figure class="il-plan"><svg viewBox="0 0 420 300" role="img" aria-label="' + esc(p.baslik) + '"><rect class="ilp-zemin" width="420" height="300" rx="10"/>';
    p.sabit.forEach(function (x) {
      if (x.tip === 'yol') { s += '<path class="ilp-yol" d="' + x.d + '"/>'; return; }
      s += x.tip === 'su' ? '<ellipse class="ilp-su" cx="' + (x.x + x.w / 2) + '" cy="' + (x.y + x.h / 2) + '" rx="' + x.w / 2 + '" ry="' + x.h / 2 + '"/>' : '<rect class="ilp-' + x.tip + '" x="' + x.x + '" y="' + x.y + '" width="' + x.w + '" height="' + x.h + '" rx="5"/>';
      if (x.ad) s += '<text class="ilp-ad" x="' + (x.x + x.w / 2) + '" y="' + (x.y + x.h / 2 + 4) + '">' + esc(x.ad) + '</text>';
    });
    p.harf.forEach(function (x, i) { s += '<g class="ilp-h" style="--i:' + i + '"><circle cx="' + x.x + '" cy="' + x.y + '" r="12"/><text x="' + x.x + '" y="' + (x.y + 5) + '">' + x.h + '</text></g>'; });
    return s + '<g class="ilp-k"><text x="398" y="20">N</text><path d="M398 24 V40"/></g></svg><figcaption>' + esc(p.baslik) + '</figcaption></figure>';
  }

  function kur(o, mod) {
    var kok = o.kok, v = o.v, c = o.c;
    function metinSec(n, odak) {
      o.t.metin = n; kaydet();
      IE.els('[data-ir-m]', kok).forEach(function (b) { b.setAttribute('aria-selected', +b.getAttribute('data-ir-m') === n ? 'true' : 'false'); });
      IE.els('[data-ir-pas]', kok).forEach(function (s) { s.hidden = +s.getAttribute('data-ir-pas') !== n; });
      IE.els('[data-ir-qs]', kok).forEach(function (s) { s.hidden = +s.getAttribute('data-ir-qs') !== n; });
      if (!odak) { IE.el('[data-ir-metin]', kok).scrollTop = 0; IE.el('[data-ir-sorular]', kok).scrollTop = 0; }
    }
    o.metinSec = metinSec;
    IE.els('[data-ir-m]', kok).forEach(function (b) { b.onclick = function () { metinSec(+b.getAttribute('data-ir-m')); }; });
    IE.els('[data-ir-yuz]', kok).forEach(function (b) { b.onclick = function () { IE.el('.ir-govde', kok).setAttribute('data-yuz', b.getAttribute('data-ir-yuz')); IE.els('[data-ir-yuz]', kok).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); }; });
    metinSec(o.t.metin || 1);

    function kaydet() { if (mod === 'incele') return; var s = IE.durum(); s.taslak = s.taslak || {}; s.taslak[o.r.id] = o.t; IE.durumYaz(s); gezgin(); }
    o.kaydet = kaydet;

    /* cevaplar */
    var sor = IE.el('[data-ir-sorular]', kok);
    sor.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      var kutu = b.closest('[data-no]');
      if (b.hasAttribute('data-c')) {
        var n = +kutu.getAttribute('data-no'), c = b.getAttribute('data-c');
        o.t.cevap[n] = o.t.cevap[n] === c ? '' : c;
        IE.els('[data-c]', kutu).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-c') === o.t.cevap[n] ? 'true' : 'false'); });
        kaydet();
      } else if (b.hasAttribute('data-cc')) {
        var g = kutu.getAttribute('data-c-grup'), say = +kutu.getAttribute('data-sayi'), k = 'c' + g, l = o.t.cevap[k] = (o.t.cevap[k] || []).slice(), h = b.getAttribute('data-cc'), i = l.indexOf(h);
        if (i >= 0) l.splice(i, 1); else if (l.length < say) l.push(h); else { IE.soyle('Yalnız ' + say + ' harf seçebilirsin; önce birini bırak.', 3000); return; }
        l.sort(); IE.els('[data-cc]', kutu).forEach(function (x) { x.setAttribute('aria-pressed', l.indexOf(x.getAttribute('data-cc')) >= 0 ? 'true' : 'false'); });
        kaydet();
      } else if (b.hasAttribute('data-ir-kontrol')) kontrol(+b.getAttribute('data-ir-kontrol'));
      else if (b.hasAttribute('data-ir-kanit')) kanitGit(+b.getAttribute('data-ir-kanit'));
    });
    sor.addEventListener('input', function (e) { var x = e.target; if (!x.hasAttribute('data-in')) return; o.t.cevap[+x.getAttribute('data-in')] = x.value; kaydet(); });
    sor.addEventListener('change', function (e) { var x = e.target; if (x.tagName === 'SELECT' && x.hasAttribute('data-in')) { o.t.cevap[+x.getAttribute('data-in')] = x.value; kaydet(); } });
    /* numaraya dokun: işaretle (sona bırak) */
    sor.addEventListener('dblclick', function (e) { var n = e.target.closest('[data-ir-no]'); if (!n || mod === 'incele') return; var no = parseInt(n.getAttribute('data-ir-no'), 10); o.t.isaret[no] = !o.t.isaret[no]; kaydet(); });

    /* gezgin */
    function cevapli(n) {
      var c = o.t.cevap[n]; if (c != null && String(c).trim() !== '') return true;
      var grup = Object.keys(o.t.cevap).filter(function (k) { return k[0] === 'c'; });
      for (var i = 0; i < grup.length; i++) { var bas = +grup[i].slice(1), l = o.t.cevap[grup[i]] || []; if (n >= bas && n < bas + 2 && l.length > n - bas) return true; }
      return false;
    }
    function gezgin() {
      IE.els('[data-ir-git]', kok).forEach(function (b) {
        var n = +b.getAttribute('data-ir-git');
        b.classList.toggle('dolu', cevapli(n)); b.classList.toggle('isaret', !!o.t.isaret[n]);
        if (o.sonuc && o.sonuc.soru[n]) { b.classList.toggle('dogru', o.sonuc.soru[n].ok); b.classList.toggle('yanlis', !o.sonuc.soru[n].ok); }
        else if (o.t.kontrol) { var ks = Object.keys(o.t.kontrol).map(function (k) { return o.t.kontrol[k]; }).filter(function (k) { return k.soru[n]; })[0]; if (ks) { b.classList.toggle('dogru', ks.soru[n].ok); b.classList.toggle('yanlis', !ks.soru[n].ok); } }
      });
      IE.els('[data-ir-no]', kok).forEach(function (s) { s.classList.toggle('isaret', !!o.t.isaret[parseInt(s.getAttribute('data-ir-no'), 10)]); });
    }
    o.cevapli = cevapli; o.gezgin = gezgin; gezgin();
    IE.els('[data-ir-git]', kok).forEach(function (b) { b.onclick = function () { soruGit(+b.getAttribute('data-ir-git')); }; });
    function soruGit(n) {
      var m = v.metinler.filter(function (x) { return n >= x.ilk && n <= x.son; })[0]; if (!m) return;
      if (o.t.metin !== m.no) metinSec(m.no, true);
      IE.el('.ir-govde', kok).setAttribute('data-yuz', 'soru'); IE.els('[data-ir-yuz]', kok).forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-ir-yuz') === 'soru' ? 'true' : 'false'); });
      var el = IE.el('[data-ir-qs="' + m.no + '"] [data-no="' + n + '"]', kok) || IE.els('[data-ir-qs="' + m.no + '"] [data-c-grup]', kok).filter(function (x) { var g = +x.getAttribute('data-c-grup'); return n >= g && n < g + 2; })[0];
      if (el) { el.scrollIntoView({ block: 'center', behavior: IE.sakin() ? 'auto' : 'smooth' }); el.classList.remove('parla'); void el.offsetWidth; el.classList.add('parla'); var inp = el.querySelector('input,select'); if (inp && !inp.disabled) inp.focus({ preventScroll: true }); }
    }
    o.soruGit = soruGit;

    /* kanıt: metinde işaretli parçaya git */
    function kanitGit(n) {
      var m = v.metinler.filter(function (x) { return n >= x.ilk && n <= x.son; })[0]; if (!m) return;
      if (o.t.metin !== m.no) metinSec(m.no, true);
      IE.el('.ir-govde', kok).setAttribute('data-yuz', 'metin'); IE.els('[data-ir-yuz]', kok).forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-ir-yuz') === 'metin' ? 'true' : 'false'); });
      var mk = IE.els('[data-ir-pas="' + m.no + '"] mark.ir-kanit', kok).filter(function (x) { return (' ' + x.getAttribute('data-k') + ' ').indexOf(' ' + n + ' ') >= 0; })[0];
      IE.els('mark.ir-kanit.on', kok).forEach(function (x) { x.classList.remove('on'); });
      if (mk) { mk.classList.add('on'); mk.scrollIntoView({ block: 'center', behavior: IE.sakin() ? 'auto' : 'smooth' }); }
    }
    o.kanitGit = kanitGit;
    IE.el('[data-ir-metin]', kok).addEventListener('click', function (e) {
      var mk = e.target.closest('mark.ir-kanit'); if (mk) { soruGit(parseInt(mk.getAttribute('data-k'), 10)); return; }
      var vu = e.target.closest('mark.ir-vurgu'); if (vu) { var p = vu.parentNode; while (vu.firstChild) p.insertBefore(vu.firstChild, vu); p.removeChild(vu); p.normalize(); }
    });

    /* vurgulama (yalnız sınav/pratik) */
    if (mod !== 'incele' && c.bolum === 'reading') {
      var metinEl = IE.el('[data-ir-metin]', kok);
      var vurgula = function () {
        var sel = W.getSelection && W.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        var rg = sel.getRangeAt(0); if (!metinEl.contains(rg.commonAncestorContainer)) return;
        if (String(rg).trim().length < 2) return;
        try { var mk = D.createElement('mark'); mk.className = 'ir-vurgu'; rg.surroundContents(mk); sel.removeAllRanges(); }
        catch (e) { IE.soyle('Tek paragraf içinde seçince vurgulanır.', 2500); }
      };
      metinEl.addEventListener('mouseup', vurgula); metinEl.addEventListener('touchend', function () { setTimeout(vurgula, 30); });
    }

    /* saat */
    if (mod !== 'incele') {
      var saatEl = IE.el('[data-ir-saat]', kok), uyardi = false;
      var tikla = function () {
        if (!saatEl.isConnected) { clearInterval(tik); return; }
        if (mod === 'sinav' && o.t.bitis) {
          var kalan = (o.t.bitis - Date.now()) / 1000; saatEl.textContent = IE.sure(kalan);
          saatEl.classList.toggle('az', kalan < 600);
          if (kalan < 600 && !uyardi) { uyardi = true; IE.soyle('Son 10 dakika. Boş soru bırakma: yanlış puan götürmez.', 5000); }
          if (kalan <= 0) { clearInterval(tik); bitir(true); }
        } else saatEl.textContent = IE.sure((Date.now() - o.t.basla) / 1000);
      };
      clearInterval(tik); tik = setInterval(tikla, 1000); tikla();
      IE.ayril = function () { clearInterval(tik); D.body.classList.remove('ie-sinav'); if (o.oynatici) o.oynatici.dur(); };
      IE.el('[data-ir-bitir]', kok).onclick = function () { onayla(); };
      if (c.bolum === 'listening' && IE.dinle) o.oynatici = IE.dinle.kur(o, IE.el('[data-il-oynat]', kok), mod, { bitti: function () { bitir(true); } });
    }

    function onayla() {
      var bos = IE.aralik(1, 40).filter(function (n) { return !cevapli(n); }).length;
      var dlg = IE.el('[data-ir-onay]', kok);
      dlg.querySelector('p').innerHTML = bos ? '<b>' + bos + ' soru boş.</b> Yanlış cevap puan götürmez; boş bırakmak yerine tahmin et. Yine de bitirmek istiyor musun?' : 'Bütün soruları cevapladın. Sınavı bitirip puanını görelim mi?';
      if (dlg.showModal) dlg.showModal(); else if (W.confirm(dlg.querySelector('p').textContent)) bitir(false);
      dlg.querySelector('[data-ir-iptal]').onclick = function () { dlg.close(); };
      dlg.querySelector('[data-ir-evet]').onclick = function () { dlg.close(); bitir(false); };
    }

    async function bitir(zamanDoldu) {
      clearInterval(tik);
      var an = await IE.anahtar(o.r.id);
      if (!an) { IE.soyle('Cevap anahtarı alınamadı; cevapların saklı. Bağlantıyı kontrol edip yeniden "Bitir"e bas.', 6000); return; }
      if (o.oynatici) o.oynatici.dur();
      var sn = IE.puanla(v, an, o.t.cevap, null, c.tablo), s = IE.durum(), kd = kayitDurum(s, c.bolum), kay = kd[o.r.id] = kd[o.r.id] || { gecmis: [] };
      var tipOzet = {}; Object.keys(sn.tip).forEach(function (k) { tipOzet[k] = [sn.tip[k].dogru, sn.tip[k].toplam]; });
      kay.gecmis = (kay.gecmis || []).concat([{ t: Date.now(), dogru: sn.dogru, band: sn.band, mod: mod, sure: Math.round((Date.now() - o.t.basla) / 1000), tip: tipOzet, zaman: !!zamanDoldu }]).slice(-20);
      kay.son = { cevap: o.t.cevap, t: Date.now(), mod: mod, zaman: !!zamanDoldu };
      delete s.taslak[o.r.id]; IE.durumYaz(s);
      if (A.bitir) A.bitir('ielts', c.bolum);
      if (IE.deneme && IE.deneme.bolumBitti(c.bolum, o.r.id, sn)) return;   /* tam deneme sürüyorsa sıradaki bölüme */
      IE.git(c.bolum + '/sonuc/' + o.r.id);
    }

    /* pratik: metin metin kontrol */
    async function kontrol(n) {
      var an = await IE.anahtar(o.r.id); if (!an) { IE.soyle('Cevap anahtarı alınamadı; biraz sonra yeniden dene.', 4000); return; }
      o.anahtar = an; o.t.kontrol = o.t.kontrol || {}; o.t.kontrol[n] = IE.puanla(v, an, o.t.cevap, n, c.tablo); kaydet();
      var m = v.metinler.filter(function (x) { return x.no === n; })[0];
      pasYaz(n, metinHtml(m, an, v.roller));
      IE.el('[data-ir-qs="' + n + '"]', kok).outerHTML = sorularHtml(m, o, 'pratik');
      metinSec(n, true); gezgin();
      var k = o.t.kontrol[n].metin[n]; if (k.dogru / k.toplam >= .7) { if (A.sevin) A.sevin(); } else if (A.uz) A.uz();
    }
    /* metin/transkript yerine koy (Listening'de kontrolden önce transkript hiç yok: sona eklenir) */
    function pasYaz(n, html) { var el = IE.el('[data-ir-pas="' + n + '"]', kok); if (el) el.outerHTML = html; else IE.el('[data-ir-metin]', kok).insertAdjacentHTML('beforeend', html); }
    /* pratik kipinde daha önce kontrol edilmiş metinler: anahtarı yeniden çek ve kanıtları çiz */
    if (mod === 'pratik' && o.t.kontrol && Object.keys(o.t.kontrol).length) IE.anahtar(o.r.id).then(function (an) {
      if (!an || !kok.isConnected) return; o.anahtar = an;
      Object.keys(o.t.kontrol).forEach(function (k) { var m = v.metinler.filter(function (x) { return x.no === +k; })[0]; pasYaz(+k, metinHtml(m, an, v.roller)); IE.el('[data-ir-qs="' + k + '"]', kok).outerHTML = sorularHtml(m, o, 'pratik'); });
      metinSec(o.t.metin || 1, true); gezgin();
    });
  }

  /* ================= SONUÇ ================= */
  async function sonuc(kok, r) {
    var c = TUR[r.bolum], s = IE.durum(), kay = kayitDurum(s, c.bolum)[r.id];
    if (!kay || !kay.son) { kok.innerHTML = '<div class="ie-yuk kagit">Henüz bitmiş bir denemen yok. <a href="#' + c.bolum + '">' + c.ad + ' Lab\'e dön</a></div>'; return; }
    kok.innerHTML = '<div class="ie-yuk"><span class="ie-cark" aria-hidden="true"></span>Kâğıdın okunuyor…</div>';
    var an = await IE.anahtar(r.id);
    if (!an) { kok.innerHTML = '<div class="ie-yuk kagit">Cevap anahtarı alınamadı. Bağlantını kontrol edip yenile.</div>'; return; }
    var sn = IE.puanla(r.veri, an, kay.son.cevap, null, c.tablo), gec = kay.gecmis || [], once = gec.length > 1 ? gec[gec.length - 2] : null;
    var hedef = W.ACX && W.ACX.ls.al('sinavHedef', null), hb = hedef && hedef.s === 'ielts' ? +hedef.h : null;
    var gerek = hb != null ? IE.esik(hb, c.tablo) : null;
    var yanlisTip = Object.keys(sn.tip).map(function (k) { return [k, sn.tip[k].dogru / sn.tip[k].toplam]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    kok.innerHTML =
      '<section class="ir-sonuc" data-b="' + c.bolum + '"><div class="wrap">' +
        '<a class="ie-geri" href="#' + c.bolum + '">← ' + c.ad + ' Lab</a>' +
        '<div class="ir-s-g">' +
          '<div class="kagit ir-kadran" data-gir="dus" style="--r:-1deg">' +
            '<svg viewBox="0 0 220 130" aria-hidden="true"><path class="ka-z" d="M20 115 A90 90 0 0 1 200 115" pathLength="1"/><path class="ka-d" d="M20 115 A90 90 0 0 1 200 115" pathLength="1" style="--p:' + (sn.band / 9).toFixed(3) + '"/>' +
              (hb != null ? '<g class="ka-h" style="--a:' + (-90 + hb / 9 * 180) + 'deg"><line x1="110" y1="20" x2="110" y2="34"/></g>' : '') + '</svg>' +
            '<div class="ka-ic"><small>' + c.ad + ' band (yaklaşık)</small><b data-ir-band>0.0</b><span><b data-ir-ham>0</b>/40 doğru</span></div>' +
            '<p class="ka-not">' + (kay.son.zaman ? 'Süre doldu, sınav kendiliğinden bitti. ' : '') + (hb != null ? (sn.band >= hb ? 'Hedefin ' + hb.toFixed(1) + ' tuttu. 🎯' : 'Hedefin ' + hb.toFixed(1) + ' için yaklaşık ' + gerek + ' doğru gerekiyor; ' + Math.max(0, gerek - sn.dogru) + ' eksik.') : '') + (once ? ' Önceki deneme: ' + IE.bandYaz(once.band) + ' (' + once.dogru + '/40).' : '') + '</p>' +
          '</div>' +
          '<div class="ir-s-sag">' +
            '<div class="kagit ir-s-k" data-gir="yukari"><span class="etiket">' + (c.bolum === 'listening' ? 'bölüm bölüm' : 'metin metin') + '</span>' + r.veri.metinler.map(function (m, i) {
              var x = sn.metin[m.no]; return '<div class="ir-bar" style="--v:' + (x.dogru / x.toplam).toFixed(3) + ';--d:' + (i * .12) + 's"><span>' + c.parca + ' ' + m.no + ' · ' + esc(m.baslik) + '</span><i></i><b>' + x.dogru + '/' + x.toplam + '</b></div>';
            }).join('') + '</div>' +
            '<div class="kagit ir-s-k" data-gir="yukari" style="--d:.08s"><span class="etiket">soru tipine göre</span>' + Object.keys(sn.tip).map(function (k, i) {
              var x = sn.tip[k]; return '<div class="ir-bar" style="--v:' + (x.dogru / x.toplam).toFixed(3) + ';--d:' + (.3 + i * .08) + 's"><span>' + TIP_AD[k] + '</span><i></i><b>' + x.dogru + '/' + x.toplam + '</b></div>';
            }).join('') + (yanlisTip && yanlisTip[1] < 1 ? '<p class="ir-oneri">En çok zorlandığın tip: <b>' + TIP_AD[yanlisTip[0]] + '</b>. Rehberdeki taktiğe bak, sonra inceleme ekranında kanıtları oku.</p>' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="kagit ir-izgara-k" data-gir="yukari"><header><span class="etiket">40 soru</span><a class="btn ana" href="#' + c.bolum + '/incele/' + r.id + '">Cevapları ve ' + (c.bolum === 'listening' ? 'transkripti' : 'kanıtları') + ' incele →</a></header>' +
          '<div class="ir-izgara">' + IE.aralik(1, 40).map(function (n, i) { var q = sn.soru[n]; return '<a href="#' + c.bolum + '/incele/' + r.id + '/' + n + '" class="' + (q.ok ? 'dogru' : 'yanlis') + '" style="--i:' + i + '" title="' + esc(q.ok ? 'doğru' : 'senin: ' + (q.ver || 'boş') + ' · doğru: ' + q.dogru) + '"><b>' + n + '</b><small>' + (q.ok ? '✓' : esc(q.ver ? q.ver : '—')) + '</small></a>'; }).join('') + '</div>' +
          '<div class="dugmeler"><a class="btn" href="#' + c.bolum + '/sinav/' + r.id + '">Bu denemeyi yeniden çöz</a><a class="btn" href="#' + c.bolum + '">Diğer denemeler</a><a class="btn" href="#tani">Band tablosu</a></div>' +
        '</div>' +
      '</div></section>';
    if (A.girisler) A.girisler(kok);   /* sonuç geç çizildi: rotanın giriş taraması onu görmedi */
    IE.say(IE.el('[data-ir-band]', kok), sn.band, 1300, 1); IE.say(IE.el('[data-ir-ham]', kok), sn.dogru, 1100, 0);
    if (sn.band >= 6.5 && A.sevin) setTimeout(A.sevin, 900);
  }

  /* ================= İNCELEME ================= */
  async function incele(kok, r, soruNo) {
    var c = TUR[r.bolum], s = IE.durum(), kay = kayitDurum(s, c.bolum)[r.id];
    if (!kay || !kay.son) { IE.git(c.bolum); return; }
    kok.innerHTML = '<div class="ie-yuk"><span class="ie-cark" aria-hidden="true"></span>Kanıtlar işaretleniyor…</div>';
    var an = await IE.anahtar(r.id); if (!an) { kok.innerHTML = '<div class="ie-yuk kagit">Cevap anahtarı alınamadı.</div>'; return; }
    o = { r: r, v: r.veri, t: { cevap: kay.son.cevap, isaret: {}, metin: 1 }, kok: kok, anahtar: an, c: c };
    o.sonuc = IE.puanla(r.veri, an, kay.son.cevap, null, c.tablo);
    D.body.classList.add('ie-sinav');
    kok.innerHTML = gorunum(o, 'incele');
    kur(o, 'incele');
    IE.ayril = function () { D.body.classList.remove('ie-sinav'); };
    if (soruNo) setTimeout(function () { o.soruGit(soruNo); setTimeout(function () { o.kanitGit(soruNo); IE.el('.ir-govde', kok).setAttribute('data-yuz', W.innerWidth > 900 ? 'metin' : 'soru'); }, 350); }, 80);
  }

  IE.reading = { TIP_AD: TIP_AD, isaretli: isaretli, sayfaGenel: sayfaGenel, planSvg: planSvg, TUR: TUR, denemeler: denemeler, oneriDeneme: oneriDeneme };
})();
