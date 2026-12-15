/* ==========================================================================
   ACADINGO · YDS · Acadia tanıtımı + panel turu (assets/yd-tanitim.js), 16.12.2026
   YD.sinema.oynat(): 5 sahne (~38 sn), ses yok: Acadia (ACX.acadiaSvg) altyazıyla anlatır.
     Duraklat / ileri / geri / atla; Esc, ←/→, boşluk. Animasyonlar CSS (yt-* sınıfları), duraklayınca
     animation-play-state. Panele ilk girişte (#form) bir kez kendiliğinden oynar: s.tanitim.acilis.
   YD.tur.basla(): sekmeler üzerinde ışıklı halka + balon (8 durak), s.tanitim.tur.
   Ana ekranda "▶ tanıtım" ve "panel turu" düğmeleri (yd:sayfa olayı).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;
  function acadia() { return W.ACX && W.ACX.acadiaSvg ? W.ACX.acadiaSvg('vocab') : '<svg viewBox="-60 -60 120 120"><path d="M0 -52 C7 -19 19 -7 52 0 C19 7 7 19 0 52 C-7 19 -19 7 -52 0 C-19 -7 -7 -19 0 -52 Z" fill="#FFD86B" stroke="#1A2A5C" stroke-width="4"/></svg>'; }

  function balonlar(n, dolu) { var s = ''; for (var i = 0; i < n; i++) s += '<span class="ts-sat" style="--g:' + (i * .09) + 's"><b>' + (i + 1) + '</b>' + YD.HARF.map(function (h, j) { return '<i class="' + (dolu && (i * 3 + 1) % 5 === j ? 'd' : '') + '">' + h + '</i>'; }).join('') + '</span>'; return s; }
  var FILM = [
    { sure: 8000, alt: [[0, 'Merhaba, ben Acadia. YDS\'de seni bir kâğıt bekliyor: 80 soru, 180 dakika, beş seçenek.'], [4200, 'Bu panelde o kâğıt senin ilerleme haritan. İsabetin arttıkça kalem balonları doldurur.']],
      html: function () { return '<div class="ts-form">' + balonlar(8, true) + '</div><span class="ts-kalem" aria-hidden="true">✏️</span>'; } },
    { sure: 8000, alt: [[0, 'Sorular her yıl aynı sırayla gelir: önce kelime ve dil bilgisi, sonra cloze, cümle tamamlama, çeviri…'], [4200, '…en uzun bölüm okuma: 20 soru. Sonda diyalog, anlamca en yakın, paragraf ve anlamı bozan cümle.']],
      html: function () { var s = ''; for (var no = 1; no <= 80; no++) { var t = YD.noTip(no); s += '<i style="--t:' + YD.TIP[t].renk + ';--g:' + (no * 40) + 'ms"></i>'; } return '<div class="ts-serit">' + s + '</div><div class="ts-etk">' + YD.SIRA.map(function (t, i) { return '<span style="--t:' + YD.TIP[t].renk + ';--g:' + (1.2 + i * .25) + 's">' + esc(YD.TIP[t].ad) + '</span>'; }).join('') + '</div>'; } },
    { sure: 7000, alt: [[0, 'Puanlama basit: her doğru 1,25 puan.'], [3300, 'Yanlış doğruyu götürmez. Yani hiçbir soruyu boş bırakma!']],
      html: function () { return '<div class="ts-hesap"><span class="ts-d">56</span><span>doğru</span><span>×</span><span>1,25</span><span>=</span><b class="ts-p">70</b></div>'; } },
    { sure: 8000, alt: [[0, 'Her soru tipinin bir laboratuvarı var: önce strateji, sonra pratik.'], [4000, 'Yanlış seçeneklerin üstünü kalemle çiz, kalanı işaretle, açıklamayı oku.']],
      html: function () { return '<div class="ts-ele">' + ['vulnerable', 'indifferent', 'adjacent', 'superior', 'accustomed'].map(function (s, i) { return '<p class="' + (i === 0 ? 'sec' : i === 4 ? '' : 'cizik') + '" style="--g:' + (1 + i * .5) + 's"><i>' + YD.HARF[i] + '</i>' + s + '</p>'; }).join('') + '</div>'; } },
    { sure: 7000, alt: [[0, 'Formdaki boş bölgeler senin yol haritan. Günün planı en zayıf tipini öne alır.'], [3600, 'Hazırsan ilk adımı birlikte atalım!']],
      html: function () { return '<div class="ts-son"><a class="btn ana" href="#form" data-ts-kapat>Başlayalım</a><button type="button" class="btn" data-ts-tur>Panel turu</button></div>'; } }
  ];

  var sinema = { acik: false };
  sinema.oynat = function () {
    if (sinema.acik) return; sinema.acik = true;
    var i = 0, t0 = 0, gecen = 0, dur = false, zaman = null, oncekiOdak = D.activeElement;
    var p = D.createElement('div'); p.className = 'ts-perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Acadia ile YDS paneli tanıtımı');
    p.innerHTML = '<div class="ts-sahne kagit"><div class="ts-icerik" data-ts-ic></div><div class="ts-acadia" aria-hidden="true">' + acadia() + '</div><p class="ts-altyazi" data-ts-alt aria-live="polite"></p>' +
      '<div class="ts-kontrol"><button type="button" class="btn" data-ts-geri aria-label="Önceki sahne">←</button><button type="button" class="btn" data-ts-dur aria-label="Duraklat">❚❚</button><button type="button" class="btn" data-ts-ileri aria-label="Sonraki sahne">→</button><span class="ts-nokta" data-ts-nokta></span><button type="button" class="btn" data-ts-kapat>Atla</button></div></div>';
    D.body.appendChild(p); D.body.classList.add('ts-var');
    var ic = p.querySelector('[data-ts-ic]'), alt = p.querySelector('[data-ts-alt]'), nk = p.querySelector('[data-ts-nokta]');
    function sahne(n) {
      i = Math.max(0, Math.min(FILM.length - 1, n)); gecen = 0; t0 = performance.now();
      ic.innerHTML = '<div class="ts-s ts-s' + i + '">' + FILM[i].html() + '</div>';
      nk.innerHTML = FILM.map(function (_, j) { return '<i class="' + (j === i ? 'on' : j < i ? 'gec' : '') + '"></i>'; }).join('');
      altyaz(0); p.classList.toggle('dur', dur);
    }
    function altyaz(ms) { var a = FILM[i].alt, m = a[0][1]; a.forEach(function (x) { if (ms >= x[0]) m = x[1]; }); if (alt.textContent !== m) alt.textContent = m; }
    function tik() {
      if (!dur) { var ms = gecen + performance.now() - t0; altyaz(ms); if (ms >= FILM[i].sure) { if (i < FILM.length - 1) sahne(i + 1); else { dur = true; p.classList.add('dur'); } } }
      zaman = requestAnimationFrame(tik);
    }
    function duraklat() { if (dur) { dur = false; t0 = performance.now(); } else { gecen += performance.now() - t0; dur = true; } p.classList.toggle('dur', dur); var b = p.querySelector('[data-ts-dur]'); b.textContent = dur ? '▶' : '❚❚'; b.setAttribute('aria-label', dur ? 'Oynat' : 'Duraklat'); }
    function kapat() {
      cancelAnimationFrame(zaman); p.remove(); D.body.classList.remove('ts-var'); D.removeEventListener('keydown', tus); sinema.acik = false;
      var s = YD.durum(); s.tanitim.acilis = true; YD.durumYaz(s); if (oncekiOdak && oncekiOdak.focus) oncekiOdak.focus();
    }
    function tus(e) { if (e.key === 'Escape') kapat(); else if (e.key === 'ArrowRight') sahne(i + 1); else if (e.key === 'ArrowLeft') sahne(i - 1); else if (e.key === ' ' && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); duraklat(); } else if (e.key === 'Tab') { var f = YD.els('button,a', p); if (!f.length) return; if (e.shiftKey && D.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && D.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } }
    p.addEventListener('click', function (e) {
      if (e.target.closest('[data-ts-kapat]')) { e.preventDefault(); kapat(); }
      else if (e.target.closest('[data-ts-tur]')) { kapat(); setTimeout(tur.basla, 200); }
      else if (e.target.closest('[data-ts-dur]')) duraklat();
      else if (e.target.closest('[data-ts-ileri]')) sahne(i + 1);
      else if (e.target.closest('[data-ts-geri]')) sahne(i - 1);
    });
    D.addEventListener('keydown', tus);
    if (YD.sakin()) dur = true;
    sahne(0); p.querySelector('[data-ts-dur]').focus(); if (dur) { p.classList.add('dur'); p.querySelector('[data-ts-dur]').textContent = '▶'; }
    zaman = requestAnimationFrame(tik);
  };

  /* ---------- panel turu ---------- */
  var DURAK = [
    ['form', 'Optik form: ana ekran. Tahmini puanın, hedefin ve günün planı burada.'],
    ['tani', 'YDS\'yi tanı: soru dağılımı, puan hesabı ve 180 dakikalık süre bütçesi.'],
    ['lab', 'Laboratuvarlar: on soru tipi için strateji + pratik + açıklama.'],
    ['deneme', 'Tam deneme: 80 soru, gerçek süre, optik form ve soru soru inceleme.'],
    ['kelime', 'Kelime stüdyosu: aile, kalıp, eşanlam, aralıklı tekrar ve phrasal oyunu.'],
    ['dilbilgisi', 'Dil bilgisi haritası: sekiz durak, her durakta kurallar ve üç soru.'],
    ['karne', 'Karne: puan eğrin, tip radarın ve bu haftanın planı.']
  ];
  var tur = { basla: function () {
    var i = 0, halka = D.createElement('div'), bal = D.createElement('div');
    halka.className = 'tr-halka'; bal.className = 'tr-balon kagit'; bal.setAttribute('role', 'dialog'); bal.setAttribute('aria-live', 'polite');
    D.body.appendChild(halka); D.body.appendChild(bal);
    function goster() {
      var a = D.querySelector('[data-yd-git="' + DURAK[i][0] + '"]'); if (!a) { bitir(); return; }
      if (a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'center' });
      var r = a.getBoundingClientRect();
      halka.style.cssText = 'left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px';
      bal.style.left = Math.max(12, Math.min(W.innerWidth - 332, r.left + r.width / 2 - 160)) + 'px'; bal.style.top = (r.bottom + 16) + 'px';
      bal.innerHTML = '<span class="etiket">panel turu · ' + (i + 1) + '/' + DURAK.length + '</span><p>' + esc(DURAK[i][1]) + '</p><div class="tr-d"><button type="button" class="btn" data-tr-kapat>Bitir</button><button type="button" class="btn ana" data-tr-ileri>' + (i < DURAK.length - 1 ? 'Sonraki →' : 'Tamam') + '</button></div>';
      bal.querySelector('[data-tr-ileri]').focus();
    }
    function bitir() { halka.remove(); bal.remove(); D.removeEventListener('keydown', tus); W.removeEventListener('resize', goster); var s = YD.durum(); s.tanitim.tur = true; YD.durumYaz(s); }
    function tus(e) { if (e.key === 'Escape') bitir(); }
    bal.addEventListener('click', function (e) { if (e.target.closest('[data-tr-kapat]')) bitir(); else if (e.target.closest('[data-tr-ileri]')) { i++; if (i >= DURAK.length) bitir(); else goster(); } });
    D.addEventListener('keydown', tus); W.addEventListener('resize', goster);
    goster();
  } };

  YD.sinema = sinema; YD.tur = tur;
  D.addEventListener('yd:sayfa', function (e) {
    var d = e.detail || {}; if (d.ad !== 'form') return;
    var yer = d.kok.querySelector('.yd-bas-d');
    if (yer && !yer.querySelector('[data-ts-oyna]')) {
      var b = D.createElement('button'); b.type = 'button'; b.className = 'btn yd-izle'; b.setAttribute('data-ts-oyna', ''); b.innerHTML = '<span aria-hidden="true">▶</span> 40 sn tanıtım';
      b.addEventListener('click', sinema.oynat); yer.appendChild(b);
      var t = D.createElement('button'); t.type = 'button'; t.className = 'btn'; t.textContent = 'Panel turu'; t.addEventListener('click', tur.basla); yer.appendChild(t);
    }
    var s = YD.durum(); if (!s.tanitim.acilis && !W.YD_TANITIM_KAPALI) setTimeout(function () { if (location.hash.replace(/^#\/?/, '') === '' || /^#?form/.test(location.hash.replace('#', ''))) sinema.oynat(); }, 900);
  });
})();
