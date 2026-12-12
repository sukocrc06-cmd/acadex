/* ==========================================================================
   ACADINGO · IELTS · Speaking sahnesi, canlı göstergeler, görsel rapor, arşiv, gölge konuşma
   (assets/ie-speaking-ek.js), 12.12.2026 — ie-speaking.js'den ÖNCE yüklenir; IE.spk:
     (sahne, kamera, görevliler ve ses: assets/ie-speaking-sahne.js)
     gosterge(el, sahne)     kelime/dk, dolgu, duraksama sayıları + sessizlik uyarısı; dalga, ibre, çentik ve
                             dolgu balonlarını sahne denetleyicisine iletir;
                             bitir() → { ornek (200 ms'lik konuşma/sessizlik dizisi), duraklar, enUzun, dolgu, wpm }
     radar(band) / serit(ornek) / kelimeler(metinler) / egri(gecmis)   rapor görselleri (SVG/HTML)
     TAKIP / takipSor(adim, metin, sayac)   kısa cevaba görevlinin takip sorusu (yapay zekâsız)
     arsiv                   ses kayıtları YALNIZ bu cihazda (IndexedDB 'acadingo-ielts' › 'kayit', en çok 60)
     golge(kok, v)           gölge konuşma: örnek cümleyi dinle, tekrarla, kelime kelime karşılaştır
     zarf(kap, band, onceki) sonuç zarfı (L) · oynatici/karaokeKur kaydı kelime kelime vurguyla yeniden oynatma (M)
   Dolgu sözcükleri konuşma tanımanın yazdığı kadar görülebilir (Chrome "um/uh"u çoğu zaman yazmaz).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SESSIZ = .07, ORNEK_MS = 200, DURAK_SN = 2.5;

  /* ---------- C · canlı göstergeler ---------- */
  var DOLGU = /\b(um+|uh+|erm+|er|hmm+|ehm+|you know)\b/gi;
  /* gosterge(el, sahne): sayılar kısa bir satırda; dalga, hız ibresi, duraksama çentikleri ve dolgu
     balonları sahnenin içinde (IE.spk.sahneKur denetleyicisi: hiz, centik, dolgu) */
  function gosterge(el, sahne) {
    el.innerHTML = '<div class="spg-kisa"><span class="sg-hiz" data-sg-hiz><b>—</b> kelime/dk</span><span><b data-sg-dol>0</b> um/uh</span><span><b data-sg-sus>0</b> uzun duraksama</span></div>' +
      '<p class="sg-uyari" data-sg-uyari role="status" hidden></p>';
    var ornek = [], olcer = null, raf = 0, t0 = 0, susBas = 0, duraklar = [], dolgu = 0, kelime = 0, aktif = false, sonOrnek = 0;
    var hizEl = el.querySelector('[data-sg-hiz]'), dolEl = el.querySelector('[data-sg-dol]'), susEl = el.querySelector('[data-sg-sus]'), uyari = el.querySelector('[data-sg-uyari]');
    var S = sahne || null;
    function dongu(t) {
      if (!aktif) return;
      if (olcer && t - sonOrnek >= ORNEK_MS) {
        var s = olcer.oku();
        sonOrnek = t; var konus = s > SESSIZ; ornek.push(konus ? 1 : 0);
        if (konus) { if (susBas) { var d = (t - susBas) / 1000; if (d >= DURAK_SN) { duraklar.push(Math.round(d * 10) / 10); susEl.textContent = duraklar.length; if (S) S.centik(duraklar.length); } susBas = 0; } uyari.hidden = true; }
        else if (!susBas) susBas = t;
        else if ((t - susBas) / 1000 > 3 && uyari.hidden && (t - t0) > 4000) { uyari.hidden = false; uyari.textContent = 'Sessizlik uzadı: "Let me think…" ya da "That\'s an interesting question…" ile devam et.'; }
      }
      raf = requestAnimationFrame(dongu);
    }
    return {
      baslat: function (o) { olcer = o; aktif = true; t0 = performance.now(); sonOrnek = t0; el.classList.add('acik'); if (S) { S.centik(0); S.hiz(0); } raf = requestAnimationFrame(dongu); },
      metin: function (yazi) {
        var k = (String(yazi || '').match(/[A-Za-z']+/g) || []).length, bul = String(yazi || '').match(DOLGU) || [], d = bul.length, sn = (performance.now() - t0) / 1000;
        if (d > dolgu) { for (var j = dolgu; j < d; j++) if (S) S.dolgu(bul[j] || 'um'); dolgu = d; dolEl.textContent = d; }
        kelime = k;
        if (sn > 8 && k > 4) { var w = Math.round(k / (sn / 60)); hizEl.querySelector('b').textContent = w; hizEl.dataset.bolge = w < 90 ? 'yavas' : w > 165 ? 'hizli' : 'iyi'; if (S) S.hiz(w); }
      },
      bitir: function () {
        aktif = false; cancelAnimationFrame(raf); el.classList.remove('acik'); uyari.hidden = true;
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


  /* ---------- L · sonuç zarfı ----------
     Rapor açılınca band kartının üstünde zarf açılır, kart yükselir; sonra band sayarak büyür.
     Bir önceki konuşmanın bandı geçildiyse konfeti ve "+0.5" rozeti. Hareket azaltılınca zarf yok. */
  function zarf(kap, band, onceki, bitti) {
    var gecti = onceki != null && band > onceki;
    var rozet = function () { if (!gecti || !kap) return; var r = D.createElement('span'); r.className = 'sz-rozet'; r.textContent = 'bir önceki konuşmandan +' + (band - onceki).toFixed(1); kap.appendChild(r); };
    if (!kap || (IE.sakin && IE.sakin())) { rozet(); if (bitti) bitti(); return; }
    var z = D.createElement('div'); z.className = 'sz-zarf'; z.setAttribute('aria-hidden', 'true');
    z.innerHTML = '<div class="sz-govde"><div class="sz-kart"><small>IELTS Speaking</small><b>' + IE.bandYaz(band) + '</b><span>tahmini band</span></div><div class="sz-on"></div><div class="sz-kapak"></div><i class="sz-muhur">A</i></div>';
    kap.appendChild(z); kap.classList.add('zarfta');
    setTimeout(function () { z.classList.add('ac'); }, 400);
    setTimeout(function () { z.classList.add('cik'); }, 1000);
    setTimeout(function () { z.classList.add('git'); kap.classList.remove('zarfta'); if (bitti) bitti(); rozet(); if (gecti) konfeti(kap); }, 1900);
    setTimeout(function () { z.remove(); }, 2500);
  }
  function konfeti(kap) {
    var R = ['var(--speaking)', 'var(--listening)', 'var(--reading)', 'var(--writing)', 'var(--vocab)', 'var(--mavi)'], k = D.createElement('div'); k.className = 'sz-konfeti'; k.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 34; i++) k.innerHTML += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + R[i % R.length] + ';animation-delay:' + (Math.random() * .35).toFixed(2) + 's;--x:' + ((Math.random() - .5) * 120).toFixed(0) + 'px;--r:' + (Math.random() * 720 - 360).toFixed(0) + 'deg"></i>';
    kap.appendChild(k); setTimeout(function () { k.remove(); }, 3200);
  }

  /* ---------- M · kaydı yeniden oynatma: kelime kelime vurgu ----------
     Kelime zamanı: konuşma tanımanın sonuç anları (cevap.zaman = [[ms, kelime sayısı], …]) varsa onlardan
     (yaklaşık yarım saniye gecikme düşülür); yoksa sesli 200 ms örneklere eşit dağıtılır; o da yoksa düz.
     Şerit üzerinde uzun duraksama (▼) ve um/uh (●) işaretleri; şeride ya da kelimeye tıklayınca oraya atlar. */
  var KELIME = /[A-Za-z']+/g, DOLGU_TEK = /^(um+|uh+|erm+|er|hmm+|ehm+)$/i;
  function zamanlar(c) {
    var w = String(c.metin || '').match(KELIME) || [], n = w.length, top = Math.max(1, +c.sn || 1), o = (c.olc && c.olc.ornek) || [], t = [], k;
    var z = (c.zaman || []).filter(function (x) { return x && x[1] > 0; });
    if (n && !c.yazili && z.length >= 2) {
      for (k = 0; k < n; k++) { var a = z.filter(function (x) { return x[1] > k; })[0]; t.push(a ? Math.max(0, a[0] / 1000 - .5) : top); }
      for (k = 1; k < n; k++) if (t[k] < t[k - 1]) t[k] = t[k - 1];
    } else {
      var V = []; o.forEach(function (x, i) { if (x) V.push(i); });
      for (k = 0; k < n; k++) t.push(V.length ? V[Math.min(V.length - 1, Math.floor((k + .5) / n * V.length))] * ORNEK_MS / 1000 : (k + .5) / n * top);
    }
    return { kelime: w, t: t.map(function (x) { return Math.min(top, Math.round(x * 100) / 100); }), top: top };
  }
  function duraklarYer(ornek) {
    var L = [], bas = -1, esik = Math.ceil(DURAK_SN * 1000 / ORNEK_MS);
    (ornek || []).concat([1]).forEach(function (x, i) { if (!x && bas < 0) bas = i; if (x && bas >= 0) { if (i - bas >= esik) L.push([bas, i - bas]); bas = -1; } });
    return L.map(function (x) { return { t: x[0] * ORNEK_MS / 1000, sn: Math.round(x[1] * ORNEK_MS / 100) / 10 }; });
  }
  function oynatici(c, i) {
    var Z = zamanlar(c), o = (c.olc && c.olc.ornek) || [], top = Z.top, yuz = function (t) { return Math.max(0, Math.min(100, t / top * 100)).toFixed(2) + '%'; };
    var dolg = []; Z.kelime.forEach(function (w, k) { if (DOLGU_TEK.test(w)) dolg.push(Z.t[k]); });
    var seg = '', n = o.length, bas = 0;
    for (var j = 1; j <= n; j++) if (j === n || o[j] !== o[bas]) { seg += '<i class="' + (o[bas] ? 'k' : 's') + '" style="width:' + ((j - bas) / n * 100).toFixed(2) + '%"></i>'; bas = j; }
    var isaret = duraklarYer(o).map(function (d) { return '<b class="kk-d" style="left:' + yuz(d.t) + '" title="' + d.sn + ' sn duraksama"></b>'; }).join('') + dolg.map(function (t) { return '<b class="kk-f" style="left:' + yuz(t) + '" title="um / uh"></b>'; }).join('');
    return '<div class="kk" data-kk="' + i + '">' + (c.url ? '<button type="button" class="kk-oy" data-kk-oy aria-label="Kaydı dinle">▶</button>' : '') +
      '<div class="kk-serit' + (n ? '' : ' bos') + '" data-kk-serit role="' + (c.url ? 'slider' : 'img') + '" aria-label="Konuşma şeridi: ' + (n ? '%' + Math.round(o.filter(Boolean).length / n * 100) + ' konuşma' : 'ses ölçümü yok') + '"' + (c.url ? ' tabindex="0" aria-valuemin="0" aria-valuemax="' + Math.round(top) + '" aria-valuenow="0"' : '') + '>' + seg + isaret + '<i class="kk-imlec"></i></div>' +
      '<span class="kk-sure mono" data-kk-sure>' + (c.url ? '0:00 / ' : '') + IE.sure(top).replace(/^0/, '') + '</span>' + (c.url ? '<audio preload="metadata" src="' + c.url + '"></audio>' : '') + '</div>';
  }
  /* metin paragrafındaki kelimeler (renkli transkriptin içinde de) span.kk-w olur */
  function kelimeSar(p) {
    var say = 0, yur = D.createTreeWalker(p, 4), dugum = [], d;
    while ((d = yur.nextNode())) dugum.push(d);
    dugum.forEach(function (tn) {
      var t = tn.nodeValue; if (!/[A-Za-z]/.test(t)) return;
      var f = D.createDocumentFragment(), son = 0; t.replace(KELIME, function (m, yer) { if (yer > son) f.appendChild(D.createTextNode(t.slice(son, yer))); var s = D.createElement('span'); s.className = 'kk-w'; s.dataset.i = say++; s.textContent = m; f.appendChild(s); son = yer + m.length; return m; });
      if (son < t.length) f.appendChild(D.createTextNode(t.slice(son))); tn.parentNode.replaceChild(f, tn);
    });
    return say;
  }
  function karaokeKur(kok, cevaplar) {
    var oynayan = null;
    IE.els('.kk', kok).forEach(function (el) {
      var c = cevaplar[+el.getAttribute('data-kk')]; if (!c) return;
      var Z = zamanlar(c), a = el.querySelector('audio'), serit = el.querySelector('[data-kk-serit]'), imlec = el.querySelector('.kk-imlec'), sure = el.querySelector('[data-kk-sure]'), dug = el.querySelector('[data-kk-oy]');
      var p = el.parentNode.querySelector('.is-tr-m'), W_ = p ? (kelimeSar(p), IE.els('.kk-w', p)) : [], raf = 0, sonI = -1;
      W_.forEach(function (s) { var k = +s.dataset.i; if (Z.t[k] != null) { s.title = Z.t[k].toFixed(1) + ' sn'; if (DOLGU_TEK.test(s.textContent)) s.classList.add('kk-dolgu'); } });
      if (!a) return;
      function ciz() {
        var t = a.currentTime || 0; imlec.style.left = Math.min(100, t / Z.top * 100).toFixed(2) + '%'; serit.setAttribute('aria-valuenow', Math.round(t));
        sure.textContent = IE.sure(t).replace(/^0/, '') + ' / ' + IE.sure(Z.top).replace(/^0/, '');
        var k = -1; for (var j = 0; j < Z.t.length; j++) { if (Z.t[j] <= t + .05) k = j; else break; }
        if (k !== sonI) { W_.forEach(function (s) { var x = +s.dataset.i; s.classList.toggle('su', x === k); s.classList.toggle('gecti', x < k); }); sonI = k; }
        if (!a.paused) raf = requestAnimationFrame(ciz);
      }
      function atla(t) { try { a.currentTime = Math.max(0, Math.min(Z.top - .05, t)); } catch (e) { /* yok */ } ciz(); }
      dug.onclick = function () { if (a.paused) { if (oynayan && oynayan !== a) oynayan.pause(); oynayan = a; var p_ = a.play(); if (p_ && p_.catch) p_.catch(function () { /* yok */ }); } else a.pause(); };
      a.addEventListener('play', function () { el.classList.add('oynuyor'); dug.textContent = '❚❚'; dug.setAttribute('aria-label', 'Duraklat'); cancelAnimationFrame(raf); raf = requestAnimationFrame(ciz); });
      a.addEventListener('pause', function () { el.classList.remove('oynuyor'); dug.textContent = '▶'; dug.setAttribute('aria-label', 'Kaydı dinle'); ciz(); });
      a.addEventListener('ended', function () { W_.forEach(function (s) { s.classList.remove('su'); }); sonI = -1; });
      serit.addEventListener('click', function (e) { var r = serit.getBoundingClientRect(); atla((e.clientX - r.left) / r.width * Z.top); if (a.paused) dug.click(); });
      serit.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); atla((a.currentTime || 0) + (e.key === 'ArrowRight' ? 2 : -2)); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dug.click(); } });
      W_.forEach(function (s) { s.addEventListener('click', function () { var t = Z.t[+s.dataset.i]; if (t == null) return; atla(t - .2); if (a.paused) dug.click(); }); });
    });
  }

  IE.spk = Object.assign(IE.spk || {}, { gosterge: gosterge, radar: radar, serit: serit, kelimeler: kelimeler, egri: egri, TAKIP: TAKIP, TAKIP_SINIR: TAKIP_SINIR, TAKIP_EN_COK: TAKIP_EN_COK, takipSor: takipSor, arsiv: arsiv, arsivSayfa: arsivSayfa, golge: golge, golgeCumleler: golgeCumleler, karsilastir: karsilastir, zarf: zarf, zamanlar: zamanlar, duraklarYer: duraklarYer, oynatici: oynatici, karaokeKur: karaokeKur, kelimeSar: kelimeSar, SESSIZ: SESSIZ, ORNEK_MS: ORNEK_MS, DURAK_SN: DURAK_SN, DOLGU: DOLGU });
})();
