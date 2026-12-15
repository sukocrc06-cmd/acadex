/* ==========================================================================
   ACADINGO · sınav dosyası (assets/dosya.js, assets/dosya.css), 11.12.2026
   Hub'ın yeni ilk sahnesi: üç sekmeli dosya. Kaydırınca kapak açılır, sol sayfa
   içindekiler (YDS · IELTS · TOEFL), sağda 12 sayfa sırayla çevrilir: her sınavın
   dört bölümü, sınavdaki gerçek sırasıyla. Adım 0 kapak; adım 1–12 = sınav k × bölüm j.
   Kapakta sınav seçimi + hedef puan; yalnız bu tarayıcıda (ACX.ls 'sinavHedef').
   Sınava özel paneller henüz yok: her sayfa en yakın genel panele götürür.
   Kaynaklar: YDS dağılımı 2026-YDS/1 İngilizce kitapçığı; TOEFL iBT 21.01.2026 biçimi (ETS,
   okuma/dinleme uyarlamalı, süreler "en çok"); IELTS Academic.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = W.document;
  var SINAV = [
    { id: 'yds', ad: 'YDS', renk: '#E3A80F', yazi: 'var(--ink)', alt: 'ÖSYM · 80 soru · 180 dk', olcek: '0–100', min: 0, max: 100, adim: 1.25, yol: 'yds.html',   /* panel sayfası: yalnız YDS paketi (assets/paket-kapi.js) */
      bolum: [
        { ad: 'Kelime ve dil bilgisi', olcu: '1–16. sorular · 16 soru', w: 16, renk: 'var(--vocab)', panel: 'vocab', git: 'lab/kelime', el: '"despite · although · however"',
          tip: ['Kelime: isim, fiil, sıfat, zarf', 'Dil bilgisi: zaman, edat, bağlaç', 'Beş seçenekten tek doğru'] },
        { ad: 'Cloze ve cümle tamamlama', olcu: '17–36. sorular · 20 soru', w: 20, renk: 'var(--listening)', panel: 'reading', git: 'lab/cloze', el: '"…, whereas the latter"',
          tip: ['Cloze test: boşluklu paragraf', 'Cümle tamamlama', 'Bağlaç ve zaman uyumu'] },
        { ad: 'Okuma ve paragraf', olcu: '43–62 ve 72–80 · 29 soru', w: 29, renk: 'var(--reading)', panel: 'reading', git: 'lab/okuma', el: '"Which is NOT mentioned?"',
          tip: ['Paragraf soruları: ana fikir, çıkarım', 'Paragraf tamamlama', 'Anlam bütünlüğünü bozan cümle'] },
        { ad: 'Çeviri ve anlam', olcu: '37–42 ve 63–71 · 15 soru', w: 15, renk: 'var(--mavi)', panel: 'reading', git: 'lab/ceviri', el: '"en yakın anlamlı cümle"',
          tip: ['İngilizce–Türkçe çeviri', 'Diyalog tamamlama', 'Anlamca en yakın cümle'] }
      ] },
    { id: 'ielts', ad: 'IELTS', renk: '#C93B2B', yazi: '#fff', alt: 'Academic · ~2 sa 45 dk · band 0–9', olcek: '0–9', min: 0, max: 9, adim: .5, yol: 'ielts.html',   /* panel sayfası: yalnız IELTS paketi (assets/paket-kapi.js) */
      bolum: [
        { ad: 'Listening', olcu: '4 bölüm · 40 soru · ~30 dk', w: 30, renk: 'var(--listening)', panel: 'listening', el: '"the seminar has moved to room 4B"',
          tip: ['Form, not ve tablo tamamlama', 'Harita ve plan etiketleme', 'Çoktan seçmeli, eşleştirme'] },
        { ad: 'Reading', olcu: '3 pasaj · 40 soru · 60 dk', w: 60, renk: 'var(--reading)', panel: 'reading', el: '"NOT GIVEN ≠ FALSE"',
          tip: ['True / False / Not Given', 'Başlık eşleştirme', 'Özet ve cümle tamamlama'] },
        { ad: 'Writing', olcu: '2 görev · 60 dk', w: 60, renk: 'var(--writing)', panel: 'writing', el: '"The chart illustrates…"',
          tip: ['Task 1: grafiği en az 150 kelimeyle anlat', 'Task 2: en az 250 kelimelik deneme', 'Dört ölçüt: görev, tutarlılık, kelime, dil bilgisi'] },
        { ad: 'Speaking', olcu: '3 bölüm · 11–14 dk', w: 13, renk: 'var(--speaking)', panel: 'speaking', el: '"I\'d like to talk about…"',
          tip: ['Part 1: kendin hakkında kısa sorular', 'Part 2: konu kartı, 1 dk hazırlık, 2 dk konuşma', 'Part 3: konu üzerine tartışma'] }
      ] },
    { id: 'toefl', ad: 'TOEFL', renk: '#2D5BD3', yazi: '#fff', alt: 'iBT 2026 · ~1,5 sa · 1–6', olcek: '1–6', min: 1, max: 6, adim: .5,
      bolum: [
        { ad: 'Reading', olcu: 'uyarlamalı · en çok ~30 dk', w: 30, renk: 'var(--reading)', panel: 'reading', el: '"Complete the Words"',
          tip: ['Complete the Words', 'Read in Daily Life', 'Read an Academic Passage'] },
        { ad: 'Listening', olcu: 'uyarlamalı · en çok ~29 dk', w: 29, renk: 'var(--listening)', panel: 'listening', el: '"Listen to an Announcement"',
          tip: ['Listen and Choose a Response', 'Conversation ve Announcement', 'Academic Talk'] },
        { ad: 'Writing', olcu: '3 görev · en çok ~23 dk', w: 23, renk: 'var(--writing)', panel: 'writing', el: '"Build a Sentence"',
          tip: ['Build a Sentence', 'Write an Email', 'Write for an Academic Discussion'] },
        { ad: 'Speaking', olcu: '2 görev · en çok ~8 dk', w: 8, renk: 'var(--speaking)', panel: 'speaking', el: '"Take an Interview"',
          tip: ['Listen and Repeat', 'Take an Interview'] }
      ] }
  ];
  var P = 4, N = 1 + SINAV.length * P;   /* 13 adım */
  var PANEL_AD = { vocab: 'Vocab', listening: 'Listening', reading: 'Reading', speaking: 'Speaking', writing: 'Writing' };

  /* hedef puan: aralığa sıkıştır, sınavın adımına yuvarla; geçersizse null */
  function hedefTemiz(id, v) {
    var s = SINAV.filter(function (x) { return x.id === id; })[0]; if (!s) return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.'));
    if (!isFinite(n)) return null;
    n = Math.min(s.max, Math.max(s.min, n));
    return Math.round(Math.round(n / s.adim) * s.adim * 100) / 100;
  }
  function hedefYaz(id, v) { var s = SINAV.filter(function (x) { return x.id === id; })[0]; if (v == null || !s) return ''; return s.adim < 1 ? v.toFixed(1) : String(v).replace('.', ','); }
  /* adım a → { k: sınav (-1 kapak), j: bölüm } */
  function konum(a) { return a <= 0 ? { k: -1, j: -1 } : { k: Math.floor((a - 1) / P), j: (a - 1) % P }; }
  W.DOSYA = { SINAV: SINAV, N: N, P: P, hedefTemiz: hedefTemiz, hedefYaz: hedefYaz, konum: konum };
  var el = D && D.getElementById && D.getElementById('dosya'); if (!el) return;

  /* ====================================================================== ekran */
  var A = W.ACX || {}, esc = A.esc || function (t) { return String(t); }, sakin = !!A.sakin;
  var ls = A.ls || { al: function (k, v) { return v; }, yaz: function () {} };
  var secim = ls.al('sinavHedef', null) || {}; if (!SINAV.some(function (s) { return s.id === secim.s; })) secim = {};

  function serit(s, j) {   /* sınavın dört bölümü, ağırlığa göre genişlik; şimdiki bölüm öne çıkar */
    return '<ol class="ds-serit" aria-hidden="true">' + s.bolum.map(function (b, i) {
      return '<li class="' + (i === j ? 'on' : i < j ? 'gecti' : '') + '" style="--w:' + b.w + ';--t:' + b.renk + '"><b>' + (i + 1) + '</b><span>' + esc(b.ad.split(' ')[0]) + '</span></li>';
    }).join('') + '</ol>';
  }
  function sayfa(s, k, b, j) {
    return '<article class="ac-sayfa ds-sayfa" data-k="' + k + '" data-j="' + j + '" style="--t:' + b.renk + '">' +
      '<header><span class="mono">' + s.ad + ' · ' + (j + 1) + '/' + P + ' · ' + esc(b.olcu) + '</span><b>' + esc(b.ad) + '</b><span class="el">' + esc(b.el) + '</span></header>' +
      '<div class="ds-govde">' + serit(s, j) + '<ul class="ds-tip">' + b.tip.map(function (t) { return '<li><i aria-hidden="true"></i>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      (s.yol
        /* panel sayfası var: paket sahibine açık (paket.js data-pk-gerek'i kilitler), genel panel ikinci yol */
        ? '<footer><span class="ds-hk" data-hk="' + s.id + '"></span><a class="ds-genel" href="' + b.panel + '.html">genel ' + PANEL_AD[b.panel] + ' →</a>' +
          '<a class="btn sm ana ds-panel" href="' + s.yol + '#' + (b.git || b.ad.toLowerCase()) + '" data-pk-gerek="' + s.id + '" style="background:' + b.renk + ';color:' + (b.panel === 'vocab' ? 'var(--ink)' : '#fff') + '">' + s.ad + ' paneli →</a></footer></article>'
        : '<footer><span class="ds-hk" data-hk="' + s.id + '"></span><span class="ds-yakinda">sınav paneli hazırlanıyor</span>' +
          '<a class="btn sm ana" href="' + b.panel + '.html" style="background:' + b.renk + ';color:' + (b.panel === 'vocab' ? 'var(--ink)' : '#fff') + '">Şimdilik genel ' + PANEL_AD[b.panel] + ' →</a></footer></article>');
  }
  var sol = el.querySelector('.ac-ici'), sag = el.querySelector('.ac-sag'), sek = el.querySelector('.ds-sekmeler');
  sol.innerHTML = SINAV.map(function (s, k) { return '<li style="--t:' + s.renk + '" data-k="' + k + '"><button type="button"><b>' + s.ad + '</b><span data-hk="' + s.id + '"></span><small>' + esc(s.alt) + '</small><i style="--d:0"></i></button></li>'; }).join('');
  sag.innerHTML = SINAV.map(function (s, k) { return s.bolum.map(function (b, j) { return sayfa(s, k, b, j); }).join(''); }).join('');
  if (sek) sek.innerHTML = SINAV.map(function (s, k) { return '<button type="button" data-k="' + k + '" style="--t:' + s.renk + ';--y:' + s.yazi + '">' + s.ad + '</button>'; }).join('');
  var sayfalar = [].slice.call(sag.querySelectorAll('.ds-sayfa')), solLi = [].slice.call(sol.querySelectorAll('li')), sekB = sek ? [].slice.call(sek.querySelectorAll('button')) : [];

  function ciz(a) {
    var o = konum(a), i = a - 1;
    el.dataset.k = o.k;
    sayfalar.forEach(function (p, n) { p.classList.toggle('on', n === i); p.classList.toggle('gecti', n < i); p.setAttribute('aria-hidden', n === i ? 'false' : 'true'); });
    solLi.forEach(function (li, k) { li.classList.toggle('on', k === o.k); li.querySelector('i').style.setProperty('--d', o.k > k ? 1 : o.k === k ? (o.j + 1) / P : 0); });
    sekB.forEach(function (b, k) { b.classList.toggle('on', k === o.k); b.setAttribute('aria-pressed', k === o.k ? 'true' : 'false'); });
  }
  el.addEventListener('adim', function (e) { ciz(e.detail); });
  ciz(+(el.dataset.a || 0));

  /* sınavın ilk sayfasına kaydır (ing.js sahne formülüyle aynı) */
  function git(k) {
    var top = el.getBoundingClientRect().top + W.scrollY, boy = el.offsetHeight - W.innerHeight * .9;
    W.scrollTo({ top: top + boy * (1 + k * P + .5) / N, behavior: sakin ? 'auto' : 'smooth' });
  }
  var kOf = function (id) { for (var k = 0; k < SINAV.length; k++) if (SINAV[k].id === id) return k; return 0; };
  sol.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) git(+li.dataset.k); });
  if (sek) sek.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) git(+b.dataset.k); });
  D.querySelectorAll('[data-sinav-git]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); var id = a.dataset.sinavGit || secim.s || 'yds'; git(kOf(id)); });
  });

  /* ---------- kapak: sınav seçimi + hedef puan ---------- */
  var secEl = D.querySelector('[data-ds-sec]'), hedefIn = D.querySelector('[data-ds-hedef]'), ipucu = D.querySelector('[data-ds-olcek]'), acBtn = D.querySelector('[data-ds-ac]');
  function boya() {
    var s = SINAV[kOf(secim.s)], var_ = !!secim.s;
    D.body.dataset.sinav = var_ ? s.id : '';
    if (var_) D.body.style.setProperty('--c', s.renk); else D.body.style.removeProperty('--c');
    if (secEl) secEl.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.s === secim.s ? 'true' : 'false'); });
    if (hedefIn) {
      hedefIn.disabled = !var_; hedefIn.min = s.min; hedefIn.max = s.max; hedefIn.step = s.adim;
      hedefIn.placeholder = var_ ? s.olcek : 'önce sınavı seç';
      if (D.activeElement !== hedefIn) hedefIn.value = secim.h != null ? hedefYaz(s.id, secim.h) : '';
    }
    if (ipucu) ipucu.textContent = var_ ? s.ad + ' · ' + s.olcek + (s.adim < 1 ? ' · 0,5 adım' : '') : 'YDS 0–100 · IELTS 0–9 · TOEFL 1–6';
    if (acBtn) acBtn.textContent = var_ ? s.ad + ' dosyasını aç' : 'Dosyayı aç';
    D.querySelectorAll('[data-ds-cikartma]').forEach(function (c) { c.innerHTML = var_ ? esc(s.ad) + (secim.h != null ? '<br>→ ' + esc(hedefYaz(s.id, secim.h)) : '<br>seçildi') : 'hedef<br>?'; });
    D.querySelectorAll('[data-hk]').forEach(function (h) {
      var benim = var_ && h.dataset.hk === s.id && secim.h != null;
      h.innerHTML = benim ? '<small>hedefin</small> <b>' + esc(hedefYaz(s.id, secim.h)) + '</b>' : '';
      h.classList.toggle('dolu', benim);
    });
  }
  function kaydet() { ls.yaz('sinavHedef', secim.s ? { s: secim.s, h: secim.h == null ? null : secim.h } : null); }
  if (secEl) secEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-s]'); if (!b) return;
    if (secim.s !== b.dataset.s) secim = { s: b.dataset.s, h: null };
    kaydet(); boya(); if (hedefIn) hedefIn.focus();
  });
  if (secEl) secEl.addEventListener('keydown', function (e) {   /* radyo grubu: oklarla gez */
    var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
    e.preventDefault(); var k = (kOf(secim.s || 'yds') + d + SINAV.length) % SINAV.length;
    secim = { s: SINAV[k].id, h: secim.s === SINAV[k].id ? secim.h : null }; kaydet(); boya();
    var b = secEl.querySelector('[data-s="' + SINAV[k].id + '"]'); if (b) b.focus();
  });
  if (hedefIn) {
    hedefIn.addEventListener('change', function () { if (!secim.s) return; secim.h = hedefIn.value === '' ? null : hedefTemiz(secim.s, hedefIn.value); kaydet(); boya(); });
    hedefIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); hedefIn.blur(); } });
  }
  boya();
  /* paket şeridi (assets/paket.js) için: sınavı seç (hedef başka sınavınsa silinir) ve o sınava kaydır */
  W.DOSYA.sec = function (id) { if (!SINAV.some(function (s) { return s.id === id; }) || secim.s === id) return; secim = { s: id, h: null }; kaydet(); boya(); };
  W.DOSYA.git = function (id) { git(kOf(id)); };
  W.DOSYA.secili = function () { return secim.s || null; };
})();
