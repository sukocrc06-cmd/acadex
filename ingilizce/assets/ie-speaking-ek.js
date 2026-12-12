/* ==========================================================================
   ACADINGO · IELTS · Speaking sahnesi, canlı göstergeler, görsel rapor, arşiv, gölge konuşma
   (assets/ie-speaking-ek.js), 12.12.2026 — ie-speaking.js'den ÖNCE yüklenir; IE.spk:
     sahne()                 sınav odası SVG'si: görevli (göz kırpar, konuşurken ağız, dinlerken baş
                             sallar, not alır, Part 2 sonunda el kaldırır), saat, kayıt ışığı, masa.
                             Durum .so-sahne sınıflarıyla: konusuyor | dinliyor | not | el | kayitta
     gosterge(el)            canlı dalga çubukları, kelime/dk, dolgu sözcük balonları, sessizlik uyarısı;
                             bitir() → { ornek (200 ms'lik konuşma/sessizlik dizisi), duraklar, enUzun, dolgu, wpm }
     radar(band) / serit(ornek) / kelimeler(metinler) / egri(gecmis)   rapor görselleri (SVG/HTML)
     TAKIP / takipSor(adim, metin, sayac)   kısa cevaba görevlinin takip sorusu (yapay zekâsız)
     arsiv                   ses kayıtları YALNIZ bu cihazda (IndexedDB 'acadingo-ielts' › 'kayit', en çok 60)
     golge(kok, v)           gölge konuşma: örnek cümleyi dinle, tekrarla, kelime kelime karşılaştır
   Dolgu sözcükleri konuşma tanımanın yazdığı kadar görülebilir (Chrome "um/uh"u çoğu zaman yazmaz).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SESSIZ = .07, ORNEK_MS = 200, DURAK_SN = 2.5;

  /* ---------- A · sınav odası ---------- */
  function sahne() {
    return '<svg class="so-svg" viewBox="0 0 640 280" role="img" aria-label="Sınav odası: görevli masada">' +
      '<rect class="so-duvar" x="0" y="0" width="640" height="214"/><rect class="so-zemin" x="0" y="214" width="640" height="66"/>' +
      '<g class="so-pencere"><rect x="40" y="34" width="120" height="96" rx="6"/><path d="M100 34 V130 M40 82 H160"/></g>' +
      '<g class="so-saat" transform="translate(560 64)"><circle r="30"/><path class="so-akrep" d="M0 0 V-15"/><path class="so-yelkovan" d="M0 0 V-22"/><path class="so-saniye" d="M0 4 V-25"/><circle r="3"/></g>' +
      '<g class="so-bitki" transform="translate(600 170)"><path d="M-14 44 h28 l-4 30 h-20 z"/><path class="so-yaprak" d="M0 44 C -26 20 -20 -4 -2 -16 C -6 8 2 26 0 44 M0 44 C 24 16 30 0 16 -10 C 12 14 4 28 0 44"/></g>' +
      /* görevli */
      '<g class="so-gorevli">' +
        '<path class="so-govde" d="M262 214 C262 168 282 150 320 150 C358 150 378 168 378 214 Z"/>' +
        '<path class="so-yaka" d="M306 152 L320 172 L334 152"/>' +
        '<g class="so-bas">' +
          '<rect class="so-boyun" x="311" y="128" width="18" height="26" rx="6"/>' +
          '<ellipse class="so-yuz" cx="320" cy="106" rx="31" ry="35"/>' +
          '<path class="so-sac" d="M288 104 C286 72 304 62 322 62 C344 62 356 76 352 104 C346 86 334 80 318 82 C304 84 294 92 288 104 Z"/>' +
          '<g class="so-gozler"><ellipse class="so-goz" cx="308" cy="106" rx="3.4" ry="4"/><ellipse class="so-goz" cx="332" cy="106" rx="3.4" ry="4"/></g>' +
          '<g class="so-gozluk"><circle cx="308" cy="106" r="9"/><circle cx="332" cy="106" r="9"/><path d="M317 106 h6"/></g>' +
          '<path class="so-kas" d="M300 93 q8 -4 15 0 M325 93 q8 -4 15 0"/>' +
          '<ellipse class="so-agiz" cx="320" cy="124" rx="7" ry="3"/>' +
        '</g>' +
        '<g class="so-kol"><path d="M286 178 C276 196 286 210 304 212 L332 210"/><path class="so-kalem" d="M330 212 l16 -20"/></g>' +
        '<g class="so-kol2"><path d="M356 176 C374 160 384 140 386 116"/><circle cx="386" cy="110" r="8"/></g>' +
      '</g>' +
      /* masa: kâğıt, kayıt cihazı */
      '<rect class="so-masa" x="150" y="206" width="370" height="20" rx="5"/><path class="so-ayak" d="M176 226 V280 M494 226 V280"/>' +
      '<rect class="so-kagit" x="300" y="196" width="58" height="12" rx="2" transform="rotate(-4 329 202)"/>' +
      '<g class="so-cihaz" transform="translate(436 184)"><rect width="46" height="24" rx="5"/><circle class="so-isik" cx="12" cy="12" r="4.5"/><path d="M24 8 h14 M24 13 h14 M24 18 h10"/></g>' +
    '</svg>';
  }

  /* ---------- C · canlı göstergeler ---------- */
  var DOLGU = /\b(um+|uh+|erm+|er|hmm+|ehm+|you know)\b/gi;
  function gosterge(el) {
    el.innerHTML = '<div class="sg-dalga" aria-hidden="true">' + '<i></i>'.repeat(32) + '</div>' +
      '<div class="sg-olc"><span class="sg-hiz" data-sg-hiz><b>—</b><small>kelime/dk</small><i class="sg-ibre" aria-hidden="true"></i></span>' +
        '<span class="sg-dol"><b data-sg-dol>0</b><small>um / uh</small></span>' +
        '<span class="sg-ses"><b data-sg-sus>0</b><small>uzun duraksama</small></span></div>' +
      '<div class="sg-balonlar" aria-hidden="true"></div><p class="sg-uyari" data-sg-uyari role="status" hidden></p>';
    var cubuk = [].slice.call(el.querySelectorAll('.sg-dalga i')), gecmis = [], ornek = [], olcer = null, raf = 0, t0 = 0, son = 0, susBas = 0, duraklar = [], dolgu = 0, kelime = 0, aktif = false, sonOrnek = 0, uyariT = null;
    var hizEl = el.querySelector('[data-sg-hiz]'), dolEl = el.querySelector('[data-sg-dol]'), susEl = el.querySelector('[data-sg-sus]'), uyari = el.querySelector('[data-sg-uyari]'), balonlar = el.querySelector('.sg-balonlar');
    function balon(t) { var b = D.createElement('span'); b.className = 'sg-balon'; b.textContent = t; b.style.left = (10 + Math.random() * 70) + '%'; balonlar.appendChild(b); setTimeout(function () { b.remove(); }, 2200); }
    function dongu(t) {
      if (!aktif) return;
      var s = olcer ? olcer.oku() : 0;
      gecmis.push(s); if (gecmis.length > cubuk.length) gecmis.shift();
      cubuk.forEach(function (c, i) { var v = gecmis[gecmis.length - cubuk.length + i] || 0; c.style.transform = 'scaleY(' + Math.max(.08, Math.min(1, v * 1.4)).toFixed(3) + ')'; c.classList.toggle('ses', v > SESSIZ); });
      if (olcer && t - sonOrnek >= ORNEK_MS) {
        sonOrnek = t; var konus = s > SESSIZ; ornek.push(konus ? 1 : 0);
        if (konus) { if (susBas) { var d = (t - susBas) / 1000; if (d >= DURAK_SN) { duraklar.push(Math.round(d * 10) / 10); susEl.textContent = duraklar.length; } susBas = 0; } uyari.hidden = true; }
        else if (!susBas) susBas = t;
        else if ((t - susBas) / 1000 > 3 && uyari.hidden && (t - t0) > 4000) { uyari.hidden = false; uyari.textContent = 'Sessizlik uzadı: "Let me think…" ya da "That\'s an interesting question…" ile devam et.'; }
      }
      raf = requestAnimationFrame(dongu);
    }
    return {
      baslat: function (o) { olcer = o; aktif = true; t0 = performance.now(); sonOrnek = t0; el.classList.add('acik'); raf = requestAnimationFrame(dongu); },
      metin: function (yazi) {
        var k = (String(yazi || '').match(/[A-Za-z']+/g) || []).length, d = (String(yazi || '').match(DOLGU) || []).length, sn = (performance.now() - t0) / 1000;
        if (d > dolgu) { for (var j = dolgu; j < d; j++) balon((String(yazi).match(DOLGU) || [])[j] || 'um'); dolgu = d; dolEl.textContent = d; }
        kelime = k;
        if (sn > 8 && k > 4) { var w = Math.round(k / (sn / 60)); hizEl.querySelector('b').textContent = w; hizEl.dataset.bolge = w < 90 ? 'yavas' : w > 165 ? 'hizli' : 'iyi'; hizEl.style.setProperty('--h', Math.max(0, Math.min(1, (w - 50) / 170)).toFixed(3)); }
      },
      bitir: function () {
        aktif = false; cancelAnimationFrame(raf); clearTimeout(uyariT); el.classList.remove('acik'); uyari.hidden = true;
        var sn = (performance.now() - t0) / 1000;
        if (susBas) { var d = (performance.now() - susBas) / 1000; if (d >= DURAK_SN) duraklar.push(Math.round(d * 10) / 10); }
        return { ornek: ornek.slice(), duraklar: duraklar.slice(), enUzun: duraklar.length ? Math.max.apply(null, duraklar) : 0, dolgu: dolgu, sn: sn, wpm: sn > 5 && kelime ? Math.round(kelime / (sn / 60)) : 0, olcum: !!olcer };
      }
    };
  }

  /* ---------- D · rapor görselleri ---------- */
  var EKSEN = [['akici', 'Akıcılık'], ['kelime', 'Kelime'], ['dogru', 'Dil bilgisi'], ['telaffuz', 'Telaffuz']];
  function radar(band, onceki) {
    var c = 110, r = 80, nok = function (v, i) { var a = -Math.PI / 2 + i * Math.PI / 2, k = r * Math.max(0, Math.min(9, v || 0)) / 9; return [c + Math.cos(a) * k, c + Math.sin(a) * k]; };
    var cokgen = function (b) { return EKSEN.map(function (e, i) { return nok(b[e[0]], i).map(function (x) { return x.toFixed(1); }).join(','); }).join(' '); };
    var izgara = [3, 5, 7, 9].map(function (v) { return '<polygon class="sr-iz" points="' + EKSEN.map(function (e, i) { return nok(v, i).join(','); }).join(' ') + '"/>'; }).join('');
    return '<svg class="sr-radar" viewBox="0 0 220 220" role="img" aria-label="Dört ölçüt: ' + EKSEN.map(function (e) { return e[1] + ' ' + (+band[e[0]] || 0).toFixed(1); }).join(', ') + '">' + izgara +
      EKSEN.map(function (e, i) { var p = nok(9, i); return '<path class="sr-ek" d="M' + c + ' ' + c + ' L' + p.join(' ') + '"/>'; }).join('') +
      (onceki ? '<polygon class="sr-once" points="' + cokgen(onceki) + '"/>' : '') +
      '<polygon class="sr-alan" points="' + cokgen(band) + '"/>' +
      EKSEN.map(function (e, i) { var p = nok(10.6, i); return '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle">' + e[1] + ' ' + (+band[e[0]] || 0).toFixed(1) + '</text>'; }).join('') + '</svg>';
  }
  /* konuşma/sessizlik şeridi: 200 ms örnekler birleştirilir */
  function serit(ornek) {
    if (!ornek || !ornek.length) return '<div class="sr-serit bos"><span>ses ölçümü yok</span></div>';
    var p = [], n = ornek.length, bas = 0;
    for (var i = 1; i <= n; i++) if (i === n || ornek[i] !== ornek[bas]) { p.push('<i class="' + (ornek[bas] ? 'k' : 's') + '" style="width:' + ((i - bas) / n * 100).toFixed(2) + '%"></i>'); bas = i; }
    var oran = Math.round(ornek.filter(Boolean).length / n * 100);
    return '<div class="sr-serit" role="img" aria-label="Konuşma oranı yüzde ' + oran + '">' + p.join('') + '</div><small class="sr-oran">%' + oran + ' konuşma</small>';
  }
  var DUR = 'the a an and or but so to of in on at for with from by about as is are was were be been being it its this that these those i me my we our you your he she they them their there here have has had do does did will would can could should may might must not no yes very really just also then than when what which who how why if because like think know get got go going one some any more most much many lot lots thing things people time well good kind sort quite maybe actually something really yeah okay'.split(' ');
  function kelimeler(metinler) {
    var say = {}, uzun = {};
    metinler.forEach(function (m) { (String(m || '').toLowerCase().match(/[a-z']+/g) || []).forEach(function (w) { if (DUR.indexOf(w) >= 0 || w.length < 4) return; say[w] = (say[w] || 0) + 1; if (w.length >= 8) uzun[w] = 1; }); });
    var tekrar = Object.keys(say).filter(function (w) { return say[w] >= 3; }).sort(function (a, b) { return say[b] - say[a]; }).slice(0, 8).map(function (w) { return [w, say[w]]; });
    return { tekrar: tekrar, guclu: Object.keys(uzun).slice(0, 12) };
  }
  function egri(gecmis) {
    var L = (gecmis || []).slice(-10); if (L.length < 2) return '';
    var w = 300, h = 90, x = function (i) { return 14 + i * (w - 28) / (L.length - 1); }, y = function (b) { return h - 12 - (b / 9) * (h - 24); };
    return '<svg class="sr-egri" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Son ' + L.length + ' konuşmanın bandı">' +
      '<polyline points="' + L.map(function (g, i) { return x(i).toFixed(1) + ',' + y(g.band).toFixed(1); }).join(' ') + '"/>' +
      L.map(function (g, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(g.band).toFixed(1) + '" r="' + (i === L.length - 1 ? 5.5 : 3.5) + '"' + (i === L.length - 1 ? ' class="son"' : '') + '><title>' + IE.bandYaz(g.band) + '</title></circle>'; }).join('') +
      '<text x="' + x(L.length - 1).toFixed(1) + '" y="' + (y(L[L.length - 1].band) - 9).toFixed(1) + '" text-anchor="end">' + IE.bandYaz(L[L.length - 1].band) + '</text></svg>';
  }

  /* ---------- E · takip soruları ----------
     Kısa cevaptan sonra görevli bir kez ister (sınavdaki gibi). Part 1'de < 12, Part 3'te < 25 kelime;
     takip sorusunun kendisine takip yok; oturumda Part 1 ve Part 3 için en çok ikişer. */
  var TAKIP = { 1: ['Why is that?', 'Can you tell me a bit more about that?', 'Why do you say that?'], 3: ['Why do you think that is?', 'Can you give me an example?', 'Do you think that will change in the future?', 'How about in your country?'] };
  var TAKIP_SINIR = { 1: 12, 3: 25 }, TAKIP_EN_COK = 2;
  function takipSor(adim, metin, sayac) {
    if (!adim || adim.takip || !TAKIP[adim.part]) return null;
    sayac[adim.part] = sayac[adim.part] || 0;
    if (sayac[adim.part] >= TAKIP_EN_COK) return null;
    var k = IE.kelimeSay ? IE.kelimeSay(metin || '') : (String(metin || '').match(/\S+/g) || []).length;
    if (!metin || k >= TAKIP_SINIR[adim.part]) return null;
    var liste = TAKIP[adim.part], soru = liste[(sayac[adim.part] + (adim.soru || '').length) % liste.length];
    sayac[adim.part]++;
    return { part: adim.part, soru: soru, giris: '', takip: true, sure: adim.part === 1 ? 25 : 40, enaz: adim.part === 1 ? 8 : 12, konu: adim.konu };
  }

  /* ---------- H · kayıt arşivi (yalnız bu cihaz) ---------- */
  var DB = 'acadingo-ielts', ST = 'kayit', ARSIV_EN_COK = 60;
  function vt() {
    return new Promise(function (ok, no) {
      if (!W.indexedDB) return no(new Error('indexedDB yok'));
      var r = W.indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { var s = r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true }); s.createIndex('t', 't'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function islem(mod, f) { return vt().then(function (db) { return new Promise(function (ok, no) { var tx = db.transaction(ST, mod), s = tx.objectStore(ST), sonuc = f(s); tx.oncomplete = function () { ok(sonuc && sonuc.result !== undefined ? sonuc.result : sonuc); db.close(); }; tx.onerror = function () { no(tx.error); db.close(); }; }); }); }
  var arsiv = {
    ekle: function (meta, blob) {
      if (!blob || !blob.size) return Promise.resolve(null);
      return islem('readwrite', function (s) { return s.add(Object.assign({ t: Date.now() }, meta, { blob: blob })); })
        .then(function () { return arsiv.liste(); })
        .then(function (l) { var fazla = l.slice(ARSIV_EN_COK); return fazla.length ? islem('readwrite', function (s) { fazla.forEach(function (x) { s.delete(x.id); }); }) : null; })
        .catch(function () { return null; });
    },
    liste: function () { return islem('readonly', function (s) { return s.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return b.t - a.t || b.id - a.id; }); }).catch(function () { return []; }); },
    sil: function (id) { return islem('readwrite', function (s) { s.delete(id); }).catch(function () { return null; }); },
    temizle: function () { return islem('readwrite', function (s) { s.clear(); }).catch(function () { return null; }); }
  };
  function arsivSayfa(kok) {
    kok.innerHTML = '<section class="ir-lobi"><div class="wrap"><a class="ie-geri" href="#speaking">← Speaking odası</a><h1 class="disp">Kayıt <span class="alt">arşivi</span></h1>' +
      '<p class="giris">Konuşmalarının ses kayıtları. Yalnız bu cihazda ve bu tarayıcıda saklanır; hesaba ya da sunucuya gönderilmez. En yeni ' + ARSIV_EN_COK + ' kayıt tutulur.</p><div class="sa-liste" data-sa><p class="sub">Yükleniyor…</p></div></div></section>';
    var urller = [];
    IE.ayril = function () { urller.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { /* yok */ } }); };
    function ciz() {
      arsiv.liste().then(function (l) {
        var el = kok.querySelector('[data-sa]'); if (!el) return;
        urller.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { /* yok */ } }); urller = [];
        if (!l.length) { el.innerHTML = '<div class="kagit sa-bos">Henüz kayıt yok. Konuşma odasında mikrofonla cevap verdiğinde kayıtların burada birikir.</div>'; return; }
        var gr = {}; l.forEach(function (x) { var k = x.oturum || x.t; (gr[k] = gr[k] || []).push(x); });
        el.innerHTML = Object.keys(gr).sort(function (a, b) { return b - a; }).map(function (k) {
          var g = gr[k], ilk = g[g.length - 1];
          return '<div class="kagit sa-oturum"><div class="sa-ust"><b>' + esc({ tam: 'Tam sınav', part1: 'Part 1', part2: 'Part 2', part3: 'Part 3', hizli: 'Hızlı tur' }[ilk.kip] || ilk.kip || 'Konuşma') + '</b><small class="mono">' + new Date(+k).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' · ' + g.length + ' kayıt</small></div>' +
            g.slice().reverse().map(function (x) { var u = URL.createObjectURL(x.blob); urller.push(u); return '<div class="sa-k"><small>Part ' + esc(x.part) + ' · ' + Math.round(x.sn || 0) + ' sn' + (x.takip ? ' · takip sorusu' : '') + '</small><b>' + esc(x.soru) + '</b>' + (x.metin ? '<p>' + esc(String(x.metin).slice(0, 220)) + (String(x.metin).length > 220 ? '…' : '') + '</p>' : '') + '<div class="sa-d"><audio controls preload="none" src="' + u + '"></audio><button type="button" class="btn sm" data-sa-sil="' + x.id + '">sil</button></div></div>'; }).join('') + '</div>';
        }).join('') + '<p><button type="button" class="btn sm" data-sa-hepsi>Bütün kayıtları sil</button></p>';
      });
    }
    kok.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sa-sil]'); if (b) { arsiv.sil(+b.getAttribute('data-sa-sil')).then(ciz); return; }
      if (e.target.closest('[data-sa-hepsi]') && W.confirm('Bu cihazdaki bütün Speaking kayıtları silinsin mi?')) arsiv.temizle().then(ciz);
    });
    ciz();
  }

  /* ---------- H · gölge konuşma ---------- */
  var norm = function (t) { return String(t || '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean); };
  /* hedef kelimeler sırayla aranır (atlanan kelime eksik sayılır, fazlası önemsenmez) */
  function karsilastir(hedef, soylenen) {
    var h = norm(hedef), s = norm(soylenen), j = 0, sonuc = h.map(function (w) { var k = s.indexOf(w, j); if (k >= 0 && k - j <= 3) { j = k + 1; return [w, true]; } return [w, false]; });
    return { kelime: sonuc, oran: h.length ? Math.round(sonuc.filter(function (x) { return x[1]; }).length / h.length * 100) : 0 };
  }
  function golgeCumleler(v) {
    var l = [];
    (v.deyim || []).forEach(function (d) { if (d[2] && /[a-z]/i.test(d[2]) && d[2].split(' ').length >= 5) l.push(d[2]); });
    (v.kalip || []).forEach(function (k) { (k[1] || []).forEach(function (x) { if (x.split(' ').length >= 4 && !/…|\.\.\./.test(x)) l.push(x); }); });
    return l.filter(function (x, i) { return l.indexOf(x) === i; }).slice(0, 30);
  }
  function golge(kok, v, soyle) {
    var L = golgeCumleler(v), SR = W.SpeechRecognition || W.webkitSpeechRecognition, i = 0, dinleyici = null, skor = [];
    kok.innerHTML = '<section class="ir-lobi"><div class="wrap sg-golge"><a class="ie-geri" href="#speaking">← Speaking odası</a><h1 class="disp">Gölge <span class="alt">konuşma</span></h1>' +
      '<p class="giris">Örnek cümleyi dinle, aynı ritim ve vurguyla tekrarla. Konuşma tanıma söylediğini kelime kelime karşılaştırır: yeşil duyuldu, gri duyulmadı. Telaffuzu ancak tanımanın anlayıp anlamadığı kadar ölçer.</p>' +
      (L.length ? '<div class="kagit gg-kart"><small class="mono" data-gg-no></small><p class="gg-cumle" data-gg-c lang="en"></p><div class="gg-sonuc" data-gg-s aria-live="polite"></div>' +
        '<div class="dugmeler"><button type="button" class="btn" data-gg-dinle>▶ Dinle</button><button type="button" class="btn ana" data-gg-tekrar' + (SR ? '' : ' disabled') + '>🎙️ Tekrarla</button><button type="button" class="btn" data-gg-sonraki>Sonraki →</button></div>' +
        (SR ? '' : '<p class="sub">Bu tarayıcıda konuşma tanıma yok (Chrome ya da Edge gerekir): cümleleri dinleyip sesli tekrarlayabilirsin, karşılaştırma yapılamaz.</p>') + '</div><p class="gg-ozet" data-gg-o></p>'
        : '<div class="kagit">Gölge konuşma için örnek cümle bulunamadı.</div>') + '</div></section>';
    if (!L.length) return;
    var $ = function (s) { return kok.querySelector(s); };
    IE.ayril = function () { if (dinleyici) { try { dinleyici.dur(); } catch (e) { /* yok */ } } };
    function goster() {
      $('[data-gg-no]').textContent = (i + 1) + ' / ' + L.length; $('[data-gg-c]').textContent = L[i]; $('[data-gg-s]').innerHTML = '';
      $('[data-gg-o]').textContent = skor.length ? 'Ortalama eşleşme: %' + Math.round(skor.reduce(function (a, b) { return a + b; }, 0) / skor.length) + ' (' + skor.length + ' cümle)' : '';
    }
    $('[data-gg-dinle]').onclick = function () { soyle(L[i]); };
    $('[data-gg-sonraki]').onclick = function () { i = (i + 1) % L.length; goster(); };
    $('[data-gg-tekrar]').onclick = async function () {
      var b = this, S = W.SINAV; if (!S || !S.dinle) return;
      if (dinleyici) { b.textContent = '…'; var r = await dinleyici.dur(); dinleyici = null; b.textContent = '🎙️ Tekrarla'; b.classList.remove('dinliyor'); sonuc(r && r.metin); return; }
      await S.mikrofon();
      dinleyici = S.dinle(function (x) { if (x === null) { $('[data-gg-s]').textContent = 'Mikrofon izni yok.'; } else $('[data-gg-s]').textContent = typeof x === 'string' ? x : ''; });
      if (!dinleyici) return;
      b.textContent = '■ Bitir'; b.classList.add('dinliyor');
      var bekle = 2500 + L[i].split(' ').length * 650;
      setTimeout(function () { if (dinleyici && b.classList.contains('dinliyor')) b.click(); }, bekle);
    };
    function sonuc(metin) {
      var k = karsilastir(L[i], metin || ''); skor.push(k.oran);
      $('[data-gg-s]').innerHTML = '<div class="gg-k">' + k.kelime.map(function (x) { return '<span class="' + (x[1] ? 'ok' : 'yok') + '">' + esc(x[0]) + '</span>'; }).join(' ') + '</div><b class="gg-oran">%' + k.oran + '</b>' + (metin ? '' : ' <small>konuşma duyulmadı</small>');
      $('[data-gg-o]').textContent = 'Ortalama eşleşme: %' + Math.round(skor.reduce(function (a, b) { return a + b; }, 0) / skor.length) + ' (' + skor.length + ' cümle)';
    }
    goster();
  }

  IE.spk = { sahne: sahne, gosterge: gosterge, radar: radar, serit: serit, kelimeler: kelimeler, egri: egri, TAKIP: TAKIP, TAKIP_SINIR: TAKIP_SINIR, TAKIP_EN_COK: TAKIP_EN_COK, takipSor: takipSor, arsiv: arsiv, arsivSayfa: arsivSayfa, golge: golge, golgeCumleler: golgeCumleler, karsilastir: karsilastir, SESSIZ: SESSIZ, ORNEK_MS: ORNEK_MS };
})();
