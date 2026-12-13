/* ==========================================================================
   ACADINGO · IELTS · Writing Task 2 stüdyosu (assets/ie-task2.js), 12.12.2026
   #task2          beş yazı tipi + 40 dk zaman planı + dört paragraf iskeleti
   #task2/<id>     6 adım: soruyu çözümle → fikir → plan → model (cümle rolleri renkli,
                   cümle cümle kurulur) → dil → kendin yaz (40 dk, 250 kelime, yerel denetim;
                   ACX.yz('kompozisyon', {tur:'task2'}) açıksa tahmini band)
   Task 2, Writing puanının üçte ikisi. İçerik özgündür.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var ADIM = ['Çözümle', 'Fikir', 'Plan', 'Model', 'Dil', 'Kendin yaz'];
  var ROL = { giris: ['Giriş', 'var(--ink3)'], tez: ['Tez', 'var(--writing)'], konu: ['Konu cümlesi', 'var(--listening)'], aciklama: ['Açıklama', 'var(--reading)'], ornek: ['Örnek', 'var(--vocab)'], karsi: ['Karşı görüş', 'var(--speaking)'], sonuc: ['Sonuç', 'var(--mavi)'] };
  var IKON = { gorus: '⚖️', tartisma: '🗣️', avantaj: '➕', sorun: '🧩', ikili: '❓' };
  var FIKIR_AD = { sorun: ['Nedenler', 'Çözümler'], ikili: ['Nedenler', 'Değerlendirme'], avantaj: ['Avantajlar', 'Dezavantajlar'], gorus: ['Lehte', 'Aleyhte'], tartisma: ['Birinci görüş', 'İkinci görüş'] };
  var PAR = ['Giriş', 'Gövde 1', 'Gövde 2', 'Sonuç'];

  function ilerle(id) { var s = IE.durum(); return (s.task2 || {})[id] || {}; }
  function ilerleYaz(id, ek) { var s = IE.durum(); s.task2 = s.task2 || {}; s.task2[id] = Object.assign({}, s.task2[id] || {}, ek); IE.durumYaz(s); }

  IE.sayfa.task2 = function (kok, p) {
    var liste = IE.bolum('task2');
    if (!liste.length) { kok.innerHTML = '<div class="ie-yuk kagit">Task 2 içeriği bulunamadı. Yönetici içerik SQL\'ini çalıştırınca burada açılır.</div>'; return; }
    if (p[0]) { var r = IE.bul(p[0]); if (r && r.bolum === 'task2') return studyo(kok, r, liste); }
    galeri(kok, liste);
  };

  function galeri(kok, liste) {
    kok.innerHTML =
      '<section class="it1-bas"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="it1-bas-g">' +
          '<div data-gir="yukari"><span class="yer"><span class="saat" style="background:var(--writing)">Writing</span><span>Task 2 · 40 dk · en az 250 kelime</span></span>' +
            '<h1 class="disp">Task 2 <span class="alt">stüdyosu</span></h1>' +
            '<p class="giris">Writing puanının üçte ikisi buradan gelir. Beş yazı tipi var; hepsinin iskeleti aynı: net bir tez, iki gövde paragrafı, sonuç.</p>' +
            '<div class="dugmeler"><a class="btn" href="#task1">← Task 1 stüdyosu</a></div></div>' +
          '<div class="kagit it2-zaman" data-gir="dus" style="--r:-1.2deg"><span class="etiket">40 dakikayı böl</span>' +
            '<div class="it2-zs">' + [['Planla', 5, 'soruyu çözümle, tez ve iki ana fikir'], ['Yaz', 30, 'giriş, iki gövde, sonuç'], ['Kontrol et', 5, 'dil bilgisi, yazım, kelime sayısı']].map(function (x, i) { return '<div style="--w:' + x[1] + ';--i:' + i + '"><b>' + x[0] + '</b><small>' + x[1] + ' dk</small><span>' + x[2] + '</span></div>'; }).join('') + '</div>' +
            '<div class="it2-isk">' + PAR.map(function (p, i) { return '<div style="--i:' + i + '"><b>' + p + '</b><span>' + ['bağlam + tez (pozisyonun)', 'konu cümlesi + açıklama + örnek', 'konu cümlesi + açıklama + örnek', 'tezi yeniden söyle, yeni fikir yok'][i] + '</span></div>'; }).join('') + '</div>' +
          '</div>' +
        '</div>' +
      '</div></section>' +
      '<section class="bolum"><div class="wrap"><span class="etiket">beş yazı tipi</span><div class="it2-galeri">' + liste.map(function (r, i) {
        var ilr = ilerle(r.id), adim = ilr.adim || 0;
        return '<a class="kagit it2-kart' + (ilr.bitti ? ' bitti' : '') + '" href="#task2/' + r.id + '" style="--d:' + (i * .06) + 's" data-gir="yukari">' +
          '<span class="it2-ik" aria-hidden="true">' + (IKON[r.veri.tur] || '✍️') + '</span><span class="mono">' + esc(r.veri.turAd) + '</span><b>' + esc(r.baslik.split('·').pop().trim()) + '</b>' +
          '<p>' + esc(r.veri.soru.length > 120 ? r.veri.soru.slice(0, 117) + '…' : r.veri.soru) + '</p>' +
          '<span class="it1-nokta">' + ADIM.map(function (_, k) { return '<i class="' + (k < adim ? 'on' : '') + '"></i>'; }).join('') + '</span>' + (ilr.bitti ? '<span class="damga it1-damga">yazıldı</span>' : '') + '</a>';
      }).join('') + '</div></div></section>';
  }

  function studyo(kok, r, liste) {
    var v = r.veri, ilr = ilerle(r.id), adim = Math.min(5, ilr.adimAc || 0), sira = liste.indexOf(r), sonraki = liste[sira + 1], saat = null, zaman = null;
    kok.innerHTML =
      '<section class="it1-st it2-st"><div class="wrap">' +
        '<a class="ie-geri" href="#task2">← Task 2 stüdyosu</a>' +
        '<header class="it1-st-b"><span class="mono">' + esc(v.turAd) + ' · ' + (sira + 1) + '/' + liste.length + '</span><h1 class="disp">' + esc(r.baslik.split('·').pop().trim()) + '</h1></header>' +
        '<div class="kagit it2-soru"><span class="etiket">sınav kâğıdı · 40 dk</span><p data-it2-soru>' + esc(v.soru) + '</p><small>Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.</small></div>' +
        '<ol class="it1-ray" role="tablist">' + ADIM.map(function (a, i) { return '<li><button role="tab" data-adim="' + i + '"><i>' + (i + 1) + '</i>' + a + '</button></li>'; }).join('') + '</ol>' +
        '<div class="it2-panel" data-panel aria-live="polite"></div>' +
      '</div></section>';
    var panel = IE.el('[data-panel]', kok), soruEl = IE.el('[data-it2-soru]', kok);
    IE.ayril = function () { clearInterval(saat); clearTimeout(zaman); };

    function git(i) {
      clearTimeout(zaman); adim = i; soruEl.innerHTML = esc(v.soru);
      var en = Math.max(ilerle(r.id).adim || 0, i + 1); ilerleYaz(r.id, { adim: en, adimAc: i });
      IE.els('[data-adim]', kok).forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.classList.toggle('gecti', k < en); });
      panel.classList.remove('gir'); void panel.offsetWidth; panel.classList.add('gir');
      [cozumle, fikir, plan, model, dil, yaz][i]();
    }
    IE.els('[data-adim]', kok).forEach(function (b) { b.onclick = function () { git(+b.getAttribute('data-adim')); }; });
    function ileri(t) { return '<div class="it1-ileri">' + (adim < 5 ? '<button class="btn ana" data-ileri>' + (t || 'Sonraki adım') + ' →</button>' : '') + '</div>'; }
    function ileriBag() { var b = IE.el('[data-ileri]', panel); if (b) b.onclick = function () { git(adim + 1); }; }

    /* 1. çözümle: anahtar kelimeler soruda sırayla yanar */
    function cozumle() {
      var h = esc(v.soru);
      v.cozum.anahtar.forEach(function (k, i) { var re = new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'); h = h.replace(re, '<mark class="it2-mk" style="--i:' + i + '">$1</mark>'); });
      soruEl.innerHTML = h;
      panel.innerHTML = '<div class="it2-iki"><div class="kagit it1-k"><span class="etiket">konu</span><p class="it2-buyuk">' + esc(v.cozum.konu) + '</p><span class="etiket">görev</span><p class="it2-buyuk gorev">' + esc(v.cozum.gorev) + '</p></div>' +
        '<div class="kagit it1-k"><span class="etiket">neye dikkat?</span><p>' + esc(v.cozum.not) + '</p><p class="it1-ip">Soruda sarıyla yanan kelimelerin hepsine cevap vermezsen "görevi karşılama" puanı düşer.</p></div></div>' + ileri('Fikir üret');
      ileriBag();
    }
    /* 2. fikir: kartları seç, plana taşınır */
    function fikir() {
      var ad = FIKIR_AD[v.tur] || ['Lehte', 'Aleyhte'], sec = ilerle(r.id).fikir || [];
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">beyin fırtınası · 2 dk</span><p class="it1-ip">Her şeyi yazma; en güçlü iki fikri seç. Seçtiklerin plana taşınır.</p>' +
        '<div class="it2-fk">' + [v.fikir.lehte, v.fikir.aleyhte].map(function (L, j) { return '<div><b>' + ad[j] + '</b>' + L.map(function (f, i) { var id = j + ':' + i; return '<button class="it2-f' + (sec.indexOf(id) >= 0 ? ' on' : '') + '" data-f="' + id + '" style="--i:' + (i + j * 3) + '">' + esc(f) + '</button>'; }).join('') + '</div>'; }).join('') + '</div>' +
        '<div class="it2-poz"><span class="etiket">modelin pozisyonu</span><p>' + esc(v.pozisyon) + '</p></div></div>' + ileri('Planı kur');
      IE.els('[data-f]', panel).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-f'), i = sec.indexOf(id); if (i >= 0) sec.splice(i, 1); else sec.push(id); b.classList.toggle('on', i < 0); ilerleYaz(r.id, { fikir: sec }); }; });
      ileriBag();
    }
    /* 3. plan: dört kutu sırayla dolar */
    function plan() {
      /* seçilen fikir kendi sütununun gövdesine gider; avantaj yazısında model önce dezavantajı işler */
      var ilk = v.tur === 'avantaj' ? 1 : 0, secim = ilerle(r.id).fikir || [];
      function kol(j) { return secim.filter(function (id) { return +id.split(':')[0] === j; }).map(function (id) { return (j ? v.fikir.aleyhte : v.fikir.lehte)[+id.split(':')[1]]; }).filter(Boolean); }
      var gov = [kol(ilk), kol(1 - ilk)];
      var konu = v.model.map(function (p) { var k = p.filter(function (x) { return x.r === 'tez' || x.r === 'konu' || x.r === 'sonuc'; })[0]; return k ? k.c : p[0].c; });
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">dört paragraf planı</span><div class="it2-plan">' + PAR.map(function (p, i) {
        return '<div class="it2-pk" style="--i:' + i + '"><b>' + p + '</b><p>' + esc(konu[i] || '') + '</p>' + (i === 1 || i === 2 ? '<ul>' + (gov[i - 1].map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') || '<li class="bos">fikir adımında seç</li>') + '</ul>' : '') + '</div>';
      }).join('') + '</div><p class="it1-ip">Her gövde paragrafı tek bir ana fikir taşır: konu cümlesi → açıklama → örnek. Sonuçta yeni fikir açma.</p></div>' + ileri('Model yazıyı izle');
      ileriBag();
    }
    /* 4. model: cümle rolleri */
    function model() {
      var tum = []; v.model.forEach(function (p, pi) { p.forEach(function (x) { tum.push({ c: x.c, r: x.r, p: pi }); }); });
      var k = IE.kelimeSay(tum.map(function (x) { return x.c; }).join(' '));
      panel.innerHTML = '<div class="kagit it1-k it2-model"><header><span class="etiket">model yazı · ' + k + ' kelime</span><div class="dugmeler"><button class="btn" data-oyna>▶ Cümle cümle kur</button><label class="it2-rolac"><input type="checkbox" data-rolac checked> rolleri göster</label></div></header>' +
        '<div class="it2-lej">' + Object.keys(ROL).map(function (x) { return '<span style="--c:' + ROL[x][1] + '"><i></i>' + ROL[x][0] + '</span>'; }).join('') + '</div>' +
        '<div data-yazi class="rol">' + v.model.map(function (p, pi) { return '<div class="it2-mp"><small>' + PAR[pi] + '</small><p>' + p.map(function (x) { var n = tum.findIndex(function (t) { return t.c === x.c; }); return '<span class="it2-c" data-c="' + n + '" style="--c:' + ROL[x.r][1] + '" title="' + ROL[x.r][0] + '"><em>' + ROL[x.r][0] + '</em>' + esc(x.c) + '</span>'; }).join(' ') + '</p></div>'; }).join('') + '</div>' +
        '<p class="it1-ip">Model özgün bir örnektir; ezberleme. Yapıya bak: her paragraf bir konu cümlesiyle açılıyor, örnekler açıklamayı destekliyor.</p></div>' + ileri('Dil kutusuna geç');
      IE.el('[data-rolac]', panel).onchange = function (e) { IE.el('[data-yazi]', panel).classList.toggle('rol', e.target.checked); };
      var cs = IE.els('.it2-c', panel);
      IE.el('[data-oyna]', panel).onclick = function () {
        clearTimeout(zaman); cs.forEach(function (x) { x.classList.add('gizli'); x.classList.remove('yaz'); });
        var i = 0; (function sonraki() { if (!panel.isConnected || i >= cs.length) return; cs[i].classList.remove('gizli'); cs[i].classList.add('yaz'); i++; zaman = setTimeout(sonraki, IE.sakin() ? 250 : Math.max(1400, tum[i - 1].c.length * 22)); })();
      };
    }
    /* 5. dil */
    function dil() {
      var tum = v.model.map(function (p) { return p.map(function (x) { return x.c; }).join(' '); }).join('\n');
      panel.innerHTML = '<div class="kagit it1-k"><span class="etiket">bu yazının dili</span><p class="it1-ip">Bağlaçlar ve kalıplar tutarlılık puanını taşır. Bir kalıba dokun: modelde nerede kullanıldığını gör.</p><div class="it1-dil">' +
        v.dil.map(function (d, i) { return '<button data-dil="' + i + '" style="--i:' + i + '">' + esc(d) + '</button>'; }).join('') + '</div><blockquote class="it1-ornek" data-ornek>…</blockquote>' +
        '<div class="it2-resmi"><b>Resmî yazı kuralları</b><ul><li>Kısaltma yok: don\'t → do not, it\'s → it is</li><li>"You" ile okura hitap etme; "people", "individuals" kullan</li><li>Madde işareti, başlık yok; yalnız paragraf</li><li>Deyim ve argo Writing\'de puan götürür</li></ul></div></div>' + ileri('Kendin yaz');
      IE.els('[data-dil]', panel).forEach(function (b) {
        b.onclick = function () {
          IE.els('[data-dil]', panel).forEach(function (x) { x.classList.toggle('on', x === b); });
          var parca = v.dil[+b.getAttribute('data-dil')].split('…')[0].replace(/[,.]\s*$/, '').trim().toLowerCase();
          var cumle = tum.replace(/([.!?])\s+/g, '$1\n').split('\n').filter(function (c) { return c.toLowerCase().indexOf(parca) >= 0; })[0];
          IE.el('[data-ornek]', panel).innerHTML = cumle ? esc(cumle).replace(new RegExp('(' + parca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'), '<mark>$1</mark>') : 'Bu kalıbı kendi yazında dene.';
        };
      });
      ileriBag();
    }
    /* 6. yaz */
    function yaz() {
      var metin = ilerle(r.id).yazi || '';
      panel.innerHTML = '<div class="kagit it1-k it1-yaz"><header><span class="etiket">sıra sende · 40 dk</span><span class="it1-saat mono" data-ys>40:00</span><button class="btn" data-ys-bas>Süreyi başlat</button></header>' +
        '<textarea data-yt rows="18" spellcheck="false" placeholder="It is often argued that …">' + esc(metin) + '</textarea>' +
        '<div class="it1-say it2-say"><div class="it1-sb"><i data-sb></i><span class="it1-150" style="left:76.9%"></span></div><b data-sk>0</b><span>/ 250 kelime</span></div>' +
        '<ul class="it1-kontrol" data-kl></ul>' +
        '<div class="dugmeler"><button class="btn ana" data-teslim>Kontrol et ve kaydet</button><button class="btn" data-model-ac>Modelle yan yana</button></div><div data-sonuc></div></div>' +
        '<div class="it1-ileri">' + (sonraki ? '<a class="btn" href="#task2/' + sonraki.id + '">Sonraki soru: ' + esc(sonraki.baslik.split('·').pop().trim()) + ' →</a>' : '<a class="btn" href="#task2">Galeriye dön</a>') + '</div>';
      var ta = IE.el('[data-yt]', panel), kl = IE.el('[data-kl]', panel);
      function denet() {
        var t = ta.value, k = IE.kelimeSay(t), d = denetle(t, v);
        IE.el('[data-sk]', panel).textContent = k; IE.el('[data-sb]', panel).style.setProperty('--v', Math.min(1, k / 325).toFixed(3)); IE.el('.it1-say', panel).classList.toggle('tamam', k >= 250);
        kl.innerHTML = d.map(function (x) { return '<li class="' + (x.ok ? 'ok' : 'yok') + '"><i aria-hidden="true">' + (x.ok ? '✓' : '·') + '</i>' + esc(x.ad) + (x.ok || !x.ip ? '' : '<small>' + esc(x.ip) + '</small>') + '</li>'; }).join('');
        ilerleYaz(r.id, { yazi: t }); return { k: k, d: d };
      }
      ta.oninput = denet; denet();
      IE.el('[data-ys-bas]', panel).onclick = function (e) {
        var bit = Date.now() + 40 * 60e3; e.currentTarget.disabled = true; clearInterval(saat);
        saat = setInterval(function () { var el = IE.el('[data-ys]', panel); if (!el) { clearInterval(saat); return; } var kal = (bit - Date.now()) / 1000; el.textContent = IE.sure(kal); el.classList.toggle('az', kal < 300); if (kal <= 0) { clearInterval(saat); IE.soyle('40 dakika doldu. Sınavda kâğıtlar şimdi toplanırdı.', 5000); } }, 1000);
        ta.focus();
      };
      IE.el('[data-model-ac]', panel).onclick = function () { var m = IE.el('.it1-yy', panel); if (m) { m.remove(); return; } var d = D.createElement('div'); d.className = 'it1-yy kagit'; d.innerHTML = '<span class="etiket">model</span>' + v.model.map(function (p) { return '<p>' + esc(p.map(function (x) { return x.c; }).join(' ')) + '</p>'; }).join(''); IE.el('.it1-yaz', panel).appendChild(d); };
      IE.el('[data-teslim]', panel).onclick = async function (e) {
        var b = e.currentTarget, o = denet(), son = IE.el('[data-sonuc]', panel), tamam = o.d.filter(function (x) { return x.ok; }).length;
        if (o.k < 60) { IE.soyle('Önce en az giriş ve bir gövde paragrafı yaz.', 3500); return; }
        b.disabled = true; b.textContent = 'okunuyor…';
        var yz = A.yz ? await A.yz('kompozisyon', { gorev: v.soru, tur: 'task2', sev: 'C1', metin: ta.value.slice(0, 5000) }, 25000) : null;
        var bnd = yz && yz.band ? ['tr', 'cc', 'lr', 'gra'].map(function (k) { var x = +yz.band[k]; return x >= 1 && x <= 9 ? Math.round(x * 2) / 2 : null; }) : null;
        var bandOk = bnd && bnd.every(function (x) { return x != null; });
        ilerleYaz(r.id, { bitti: Date.now(), kelime: o.k, kontrol: tamam + '/' + o.d.length, band: bandOk ? bnd : null });
        son.innerHTML = '<div class="it1-sonuc"><b>' + tamam + '/' + o.d.length + '</b> yapı ölçütü tuttu · ' + o.k + ' kelime' +
          (bandOk ? '<div class="it1-band">' + ['Görevi karşılama', 'Tutarlılık', 'Kelime', 'Dil bilgisi'].map(function (a, i) { return '<span style="--v:' + (bnd[i] / 9).toFixed(3) + '"><small>' + a + '</small><i></i><b>' + bnd[i].toFixed(1) + '</b></span>'; }).join('') + '</div>' + (yz.yorum_tr ? '<p>' + esc(yz.yorum_tr) + '</p>' : '') + '<small>Yapay zekâ tahmini; resmî IELTS puanı değildir.</small>'
            : '<p class="it1-ip">Yapay zekâ değerlendirmesi şu an kapalı; ölçütler yerel denetim. Modelle yan yana koyup paragraf paragraf karşılaştır.</p>') + '</div>';
        b.disabled = false; b.textContent = 'Yeniden kontrol et';
        if (tamam >= o.d.length - 1 && A.sevin) A.sevin();
        if (A.bitir) A.bitir('ielts', 'task2-' + r.id);
      };
    }
    git(adim);
  }

  /* yazı denetimi (saf, yerel; kesin değil) */
  var POZ = /\b(i (strongly |partly |completely )?(agree|disagree|believe|think|feel)|in my (view|opinion)|i would argue|this essay will|it is my (view|belief)|i am convinced)\b/i;
  var GOVDE = /^(firstly|first of all|first|secondly|second|on the one hand|on the other hand|however|admittedly|another|one (reason|advantage|disadvantage|cause|solution)|the (main|first|second|most)|in addition|moreover|furthermore|nevertheless|finally|there are|several|some|others)\b/i;
  var ORNEK = /\b(for example|for instance|such as|a good example|to illustrate|in the case of)\b/i;
  var SONUC = /\b(in conclusion|to conclude|to sum up|in summary|overall|all things considered)\b/i;
  var KISALTMA = /\b(don't|doesn't|can't|won't|isn't|aren't|it's|i'm|they're|we're|wouldn't|shouldn't|didn't|haven't|hasn't)\b/i;
  var SEN = /\b(you|your)\b/i;
  function paragraflar(t) { return String(t).split(/\n\s*\n|\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function denetle(t, v) {
    var k = IE.kelimeSay(t), P = paragraflar(t), gov = P.slice(1, -1), gorusGerek = v.tur !== 'sorun';
    var kopya = IE.task1 ? IE.task1.kopya(v.soru, t) : 0;
    return [
      { ad: 'En az 250 kelime', ok: k >= 250, ip: '250\'nin altı görevi karşılama puanını düşürür.' },
      { ad: '4 ya da 5 paragraf', ok: P.length >= 4 && P.length <= 6, ip: 'Giriş, iki gövde, sonuç: paragraflara böl.' },
      { ad: gorusGerek ? 'Girişte net pozisyon' : 'Girişte yazının yönü', ok: P.length > 0 && POZ.test(P[0]), ip: gorusGerek ? 'Girişin sonunda görüşünü söyle: "I believe…", "In my view…"' : '"This essay will examine…" gibi bir yön cümlesi ekle.' },
      { ad: 'Gövdeler konu cümlesiyle açılıyor', ok: gov.length >= 2 && gov.every(function (p) { return GOVDE.test(p) || p.split(/[.!?]/)[0].split(/\s+/).length <= 18; }), ip: 'Her gövdeyi o paragrafın ana fikrini söyleyen bir cümleyle aç.' },
      { ad: 'Örnek var', ok: ORNEK.test(t), ip: '"For example…", "such as…" ile fikrini somutlaştır.' },
      { ad: 'Sonuç paragrafı', ok: P.length >= 3 && SONUC.test(P[P.length - 1]), ip: 'Son paragrafı "In conclusion…" ile aç, tezini yeniden söyle.' },
      { ad: 'Resmî dil (kısaltma, "you" yok)', ok: k > 0 && !KISALTMA.test(t) && !SEN.test(t), ip: 'don\'t → do not; "you" yerine "people".' },
      { ad: 'Soru kopyalanmamış', ok: k >= 8 && kopya < .35, ip: 'Girişte soruyu kendi kelimelerinle yeniden yaz.' }
    ];
  }

  IE.task2 = { denetle: denetle, paragraflar: paragraflar, ROL: ROL };
})();
