/* ==========================================================================
   ACADINGO · IELTS paneli çekirdeği (assets/ie-cekirdek.js), 12.12.2026
   Tek sayfa: ingilizce/ielts.html. Rotalar (#adres):
     #yol            sınav günü yolculuğu (ana ekran)      → ie-yol.js
     #tani           IELTS'i tanı                          → ie-tani.js
     #reading[/…]    Reading Lab                           → ie-reading.js
     #task1[/<id>]   Writing Task 1 stüdyosu               → ie-task1.js
     #listening[/…]  Listening Lab (Reading motoru + ses) → ie-listening.js
     #task2[/<id>]   Writing Task 2 stüdyosu               → ie-task2.js
     #speaking[/oda/<kip>[/<kart>]] Speaking odası         → ie-speaking.js (SINAV/HOCA ölçümü)
     #deneme[/yazma]  tam deneme (L → R → W → S, karne)      → ie-deneme.js
     #kelime[/…]      kelime desteleri, aralıklı tekrar      → ie-kelime.js
     #karne           karne, soru tipi isabeti, haftalık plan → ie-karne.js
   İlerleme hesaba da yazılır (20261213_ielts_ilerleme.sql, IE.senk; 'guncel' zamanı yeni olan kazanır).
   İçerik Supabase'den gelir (tablo ielts_icerik, 20261212_ielts_icerik.sql): yalnız IELTS paketi
   olan hesap okur. Cevap anahtarı ayrı: ielts_anahtar(id) sınavı bitirince istenir.
   Sayfa, paket-kapi.js içeriği açınca ('acx:paket') veriyi yükler. İlerleme yalnız bu
   tarayıcıda: ACX.ls 'ielts' (localStorage acx.ing.ielts).
   Band tabloları YAKLAŞIK: resmî eşikler sınav sürümüne göre 1-2 soru oynar.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, A = W.ACX || {};
  var esc = A.esc || function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- puanlama (saf) ---------- */
  /* Academic Reading ham puan → band (yaklaşık). Resmî çapalar: 15→5, 23→6, 30→7, 35→8 */
  var OKUMA = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [2, 1.5], [1, 1]];
  /* Listening ham puan → band (yaklaşık) */
  var DINLEME = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [2, 1.5], [1, 1]];
  function hamBand(ham, tablo) { ham = +ham || 0; for (var i = 0; i < tablo.length; i++) if (ham >= tablo[i][0]) return tablo[i][1]; return 0; }
  /* bandın alt eşiği (o banda ulaşmak için en az kaç doğru) */
  function esik(band, tablo) { for (var i = tablo.length - 1; i >= 0; i--) if (tablo[i][1] >= band) return tablo[i][0]; return null; }
  /* genel band: dört becerinin ortalaması; .25 bir üst yarım banda, .75 bir üst tam banda yuvarlanır */
  function genelBand(b) {
    var o = (b[0] + b[1] + b[2] + b[3]) / 4, t = Math.floor(o + 1e-9), k = Math.round((o - t) * 1000) / 1000;
    return { ort: o, band: k < .25 ? t : k < .75 ? t + .5 : t + 1, taban: t, kesir: k };
  }
  var BAND_AD = { 9: ['Uzman kullanıcı', 'Dili tamamen, doğru ve akıcı kullanır.'], 8: ['Çok iyi kullanıcı', 'Ara sıra küçük hatalar; karmaşık tartışmayı rahat yürütür.'], 7: ['İyi kullanıcı', 'Dili işler biçimde kullanır; zaman zaman yanlış anlama ve hatalar olur.'], 6: ['Yeterli kullanıcı', 'Genelde etkili; tanıdık durumlarda karmaşık dili de kullanabilir.'], 5: ['Orta kullanıcı', 'Kısmi hâkimiyet; genel anlamı yakalar, çok hata yapar.'], 4: ['Sınırlı kullanıcı', 'Yalnız tanıdık durumlarda temel yeterlilik.'], 3: ['Çok sınırlı kullanıcı', 'Çok tanıdık durumlarda yalnız genel anlam.'], 2: ['Aralıklı kullanıcı', 'Tek kelime ve kalıplarla sınırlı iletişim.'], 1: ['Kullanıcı değil', 'Birkaç kelime dışında dil kullanamaz.'], 0: ['Sınava girilmedi', 'Değerlendirilecek bilgi yok.'] };

  /* cevap karşılaştırma: boşluk/harf farkı yok sayılır, yazım ve tekil/çoğul sayılır */
  function norm(t) { return String(t == null ? '' : t).trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').replace(/[.,;:!?]+$/, ''); }
  function kelimeSay(t) { var s = String(t || '').trim(); return s ? s.split(/\s+/).length : 0; }

  /* Reading puanlama (saf): veri + anahtar + cevaplar → ayrıntı. metin verilirse yalnız o metin */
  function puanla(veri, anahtar, cevap, metinNo, tablo) {
    var sonuc = { dogru: 0, toplam: 0, soru: {}, tip: {}, metin: {} };
    veri.metinler.forEach(function (m) {
      if (metinNo && m.no !== metinNo) return;
      sonuc.metin[m.no] = sonuc.metin[m.no] || { dogru: 0, toplam: 0 };
      m.gruplar.forEach(function (g) {
        var nolar = g.nolar || aralik(g.ilk, g.son), tip = g.tip;
        sonuc.tip[tip] = sonuc.tip[tip] || { dogru: 0, toplam: 0 };
        if (tip === 'coklu') {
          var set = (anahtar.cevap[nolar[0]] || {}).set || [], secim = (cevap['c' + nolar[0]] || []).slice(0, g.sayi), kalan = set.slice();
          var dogruHarf = secim.filter(function (h) { var i = kalan.indexOf(h); if (i >= 0) { kalan.splice(i, 1); return true; } return false; });
          nolar.forEach(function (n, i) {
            var ok = i < dogruHarf.length;
            kaydet(n, ok, secim.join(', '), set.join(', '), ok ? '' : (secim.length ? '' : 'bos'));
          });
          return;
        }
        nolar.forEach(function (n) {
          var ver = cevap[n], kabul = anahtar.cevap[n] || [], neden = '', ok = false;
          if (ver == null || norm(ver) === '') neden = 'bos';
          else if ((tip === 'bosluk' || tip === 'kisa') && g.sinir && kelimeSay(ver) > g.sinir) neden = 'sinir';
          else ok = kabul.some(function (k) { return norm(k) === norm(ver); });
          kaydet(n, ok, ver == null ? '' : String(ver), kabul[0] || '', neden);
        });
        function kaydet(n, ok, ver, dogru, neden) {
          sonuc.soru[n] = { ok: ok, ver: ver, dogru: dogru, neden: neden, tip: tip, metin: m.no };
          sonuc.toplam++; sonuc.metin[m.no].toplam++; sonuc.tip[tip].toplam++;
          if (ok) { sonuc.dogru++; sonuc.metin[m.no].dogru++; sonuc.tip[tip].dogru++; }
        }
      });
    });
    sonuc.band = hamBand(sonuc.dogru, tablo || OKUMA);   /* tablo: Listening için DINLEME */
    return sonuc;
  }
  function aralik(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }

  /* ---------- ilerleme ---------- */
  var ls = A.ls || { al: function (k, v) { return v; }, yaz: function () {} };
  function durum() { var s = ls.al('ielts', null); if (!s || s.v !== 1) s = { v: 1, reading: {}, listening: {}, task1: {}, task2: {}, speaking: {}, taslak: {} }; ['reading', 'listening', 'task1', 'task2', 'speaking', 'taslak'].forEach(function (k) { s[k] = s[k] || {}; }); return s; }
  function durumYaz(s) { s.guncel = Date.now(); ls.yaz('ielts', s); if (IE && IE.senk) IE.senk.planla(); }

  /* ---------- hesapla eşitleme (20261213_ielts_ilerleme.sql): son yazan kazanır, 'guncel' zamanına göre ---------- */
  var senk = { son: 0, hata: null, zaman: null, bekliyor: false };
  senk.indir = async function () {
    var sb = istemci(); if (!sb) return false;
    try {
      var r = await sb.rpc('ielts_ilerleme_al'); if (r.error) { senk.hata = r.error.message; return false; }
      var uzak = r.data && r.data.veri, yerel = ls.al('ielts', null);
      senk.hata = null; senk.son = Date.now();
      if (uzak && uzak.v === 1 && (uzak.guncel || 0) > ((yerel && yerel.guncel) || 0)) { ls.yaz('ielts', uzak); return true; }   /* hesaptaki daha yeni: cihaza al */
      if (yerel && yerel.guncel && (!uzak || (uzak.guncel || 0) < yerel.guncel)) senk.yaz();                                     /* cihazdaki daha yeni: hesaba yaz */
    } catch (e) { senk.hata = 'ag'; }
    return false;
  };
  senk.yaz = async function () {
    var sb = istemci(), s = ls.al('ielts', null); if (!sb || !s || !s.guncel) return;
    try { var r = await sb.rpc('ielts_ilerleme_yaz', { p_veri: s }); senk.hata = r.error ? r.error.message : null; if (!r.error) senk.son = Date.now(); }
    catch (e) { senk.hata = 'ag'; }
    senk.bekliyor = false;
  };
  senk.planla = function () { senk.bekliyor = true; clearTimeout(senk.zaman); senk.zaman = setTimeout(senk.yaz, 3000); };

  /* ---------- veri ---------- */
  var IE = W.IE = {
    esc: esc, OKUMA: OKUMA, DINLEME: DINLEME, hamBand: hamBand, esik: esik, genelBand: genelBand, BAND_AD: BAND_AD,
    norm: norm, kelimeSay: kelimeSay, puanla: puanla, aralik: aralik, durum: durum, durumYaz: durumYaz,
    icerik: [], yuklendi: false, hata: null, sayfa: {}, anahtarlar: {}, senk: senk
  };
  W.addEventListener('pagehide', function () { if (senk.bekliyor) senk.yaz(); });
  function istemci() { try { return supabaseClient; } catch (e) { return null; } }
  var yukleniyor = null;
  IE.yukle = function () {
    if (yukleniyor) return yukleniyor;
    yukleniyor = (async function () {
      var sb = istemci();
      try {
        if (!sb) throw new Error('istemci');
        var r = await sb.from('ielts_icerik').select('id,bolum,baslik,sira,veri').eq('aktif', true).order('sira', { ascending: true });
        if (r.error) throw r.error;
        IE.icerik = Array.isArray(r.data) ? r.data : []; IE.hata = null;
      } catch (e) { IE.hata = e && e.message || 'yuklenemedi'; IE.icerik = []; yukleniyor = null; }
      IE.yuklendi = true;
      return IE.icerik;
    })();
    return yukleniyor;
  };
  IE.bul = function (id) { return IE.icerik.filter(function (x) { return x.id === id; })[0] || null; };
  IE.bolum = function (b) { return IE.icerik.filter(function (x) { return x.bolum === b; }).sort(function (a, c) { return a.sira - c.sira; }); };
  /* Kokoro doğal sesi: depo 'ielts-ses' (özel, yalnız paket sahibi okur) → <id>/liste.json
     { surum, dosya: { '<bölüm>-<satır>': 'ad.mp3' } }; imzalı adresler 6 saat. Yoksa null → tarayıcı sesi. */
  IE.sesler = {};
  IE.sesDosya = function (id) {
    if (IE.sesler[id] !== undefined) return Promise.resolve(IE.sesler[id]);
    var sb = istemci(); if (!sb || !sb.storage) return Promise.resolve(null);
    var d = sb.storage.from('ielts-ses');
    IE.sesler[id] = (async function () {
      try {
        var r = await d.download(id + '/liste.json'); if (r.error || !r.data) return null;
        var l = JSON.parse(await r.data.text()), anah = Object.keys((l && l.dosya) || {}); if (!anah.length) return null;
        var yol = anah.map(function (k) { return id + '/' + l.dosya[k]; });
        var u = await d.createSignedUrls(yol, 21600); if (u.error || !u.data) return null;
        var out = {}; u.data.forEach(function (x, i) { if (x && x.signedUrl) out[anah[i]] = x.signedUrl; });
        return Object.keys(out).length ? out : null;
      } catch (e) { return null; }
    })().then(function (x) { IE.sesler[id] = x; return x; });
    return IE.sesler[id];
  };
  IE.anahtar = async function (id) {
    if (IE.anahtarlar[id]) return IE.anahtarlar[id];
    var sb = istemci(); if (!sb) return null;
    try { var r = await sb.rpc('ielts_anahtar', { p_id: id }); if (r.error || !r.data) return null; IE.anahtarlar[id] = r.data; return r.data; } catch (e) { return null; }
  };

  /* ---------- yardımcılar ---------- */
  IE.el = function (s, k) { return (k || D).querySelector(s); };
  IE.els = function (s, k) { return Array.prototype.slice.call((k || D).querySelectorAll(s)); };
  IE.sakin = function () { return !!A.sakin || (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  IE.soyle = function (t, ms) { if (A.soyle) A.soyle(t, ms); };
  IE.say = function (el, son, ms, ondalik) {   /* sayı sayarak büyür */
    if (!el) return; if (IE.sakin()) { el.textContent = son.toFixed(ondalik || 0); return; }
    var t0 = performance.now(), d = ms || 900;
    (function ad(t) { var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = (son * e).toFixed(ondalik || 0); if (p < 1) requestAnimationFrame(ad); })(t0);
  };
  IE.sure = function (sn) { sn = Math.max(0, Math.round(sn)); var d = Math.floor(sn / 60), s = sn % 60; return (d < 10 ? '0' : '') + d + ':' + (s < 10 ? '0' : '') + s; };
  IE.bandYaz = function (b) { return b == null ? '—' : (+b).toFixed(1); };

  /* ---------- yönlendirici ---------- */
  var kok = null, sonRota = '';
  function rota() {
    var h = (location.hash || '').replace(/^#\/?/, '') || 'yol', p = h.split('/'), ad = p[0];
    if (!IE.sayfa[ad]) { ad = 'yol'; p = ['yol']; }
    D.body.classList.remove('ie-sinav');
    IE.els('[data-ie-git]').forEach(function (a) { var on = (a.getAttribute('data-ie-esle') || a.getAttribute('data-ie-git')).split(' ').indexOf(ad) >= 0; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (IE.ayril) { try { IE.ayril(); } catch (e) { /* önceki sayfa temizliği */ } IE.ayril = null; }
    var ayni = sonRota.split('/')[0] === ad; sonRota = h;
    kok.innerHTML = ''; kok.setAttribute('data-rota', ad);
    if (!IE.yuklendi && ad !== 'yol' && ad !== 'tani') { kok.innerHTML = '<div class="ie-yuk"><span class="ie-cark" aria-hidden="true"></span>İçerik getiriliyor…</div>'; IE.yukle().then(function () { if (sonRota === h) rotaCiz(ad, p); }); return; }
    rotaCiz(ad, p);
    if (!ayni) W.scrollTo(0, 0);
  }
  function rotaCiz(ad, p) {
    kok.innerHTML = '';
    if (IE.hata && ad !== 'yol' && ad !== 'tani') { kok.innerHTML = '<div class="ie-yuk kagit"><b>İçerik açılamadı.</b> Bağlantını kontrol edip sayfayı yenile. IELTS içeriği yalnız paket tanımlı hesaba gelir.</div>'; return; }
    try { IE.sayfa[ad](kok, p.slice(1)); } catch (e) { kok.innerHTML = '<div class="ie-yuk kagit">Bu bölüm açılırken bir sorun oldu. Sayfayı yenilemeyi dene.</div>'; if (W.console) console.error(e); }
    if (A.girisler) A.girisler(kok);
    /* tanıtım düğmeleri ve ilk giriş sahnesi (ie-tanitim.js) bu olayı dinler */
    try { D.dispatchEvent(new CustomEvent('ie:sayfa', { detail: { ad: ad, p: p.slice(1), kok: kok } })); } catch (e) { /* eski tarayıcı */ }
  }
  IE.git = function (h) { if (location.hash === '#' + h) rota(); else location.hash = h; };

  function basla() {
    kok = D.getElementById('ie'); if (!kok) return;
    W.addEventListener('hashchange', rota);
    rota();
    IE.yukle().then(function () { if (/^(yol)?$/.test((location.hash || '').replace(/^#\/?/, ''))) rota(); });
    senk.indir().then(function (degisti) { if (degisti && !D.body.classList.contains('ie-sinav')) rota(); });   /* başka cihazdaki ilerleme geldiyse ekranı tazele (sınav sırasında dokunma) */
  }
  IE.basla = basla;
  /* paket kapısı açınca başla; kapı yoksa (yerel deneme) hemen */
  function hazir() { if (D.documentElement.classList.contains('pkapi')) D.addEventListener('acx:paket', basla, { once: true }); else basla(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { setTimeout(hazir, 0); }); else setTimeout(hazir, 0);
})();
