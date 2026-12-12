/* ==========================================================================
   ACADINGO · IELTS · Speaking odası (assets/ie-speaking.js), 12.12.2026
   #speaking                     lobi: üç bölüm, konu kartları, kalıp ve deyim bankası, mikrofon denemesi
   #speaking/oda/<kip>[/<kart>]  kip: part1 | part2 | part3 | tam (Part 1 → 2 → 3, 11–14 dk)
   Görevli soruyu sesli sorar (tarayıcı sesi, en-GB). Cevap: konuşma tanıma + ses kaydı
   (SINAV.dinle / SINAV.kaydet, assets/sinav.js; kayıt yalnız bu cihazda). Tanıma yoksa yazarak.
   Part 2: kart çevrilir, 1 dk hazırlık (not alanı), 2 dk konuşma.
   Rapor: SINAV.olc + SINAV.kriterYerel('orta') → dört ölçüt (akıcılık, kelime, dil bilgisi,
   telaffuz) band; genel band IE.genelBand. Kaba bir yerel ölçümdür, resmî puan değildir.
   Konu kartları özgündür (kitaplar yalnız tema şablonu).
   12.12.2026 genişletme (IE.spk, assets/ie-speaking-ek.js): çizim sınav odası ve görevli karakteri,
   bölüm geçiş kartları, Part 2 sahnesi (kart masaya kayar, 2 dk halkası, 1:00 işareti, süre sonunda el
   kaldırır), canlı göstergeler (dalga, kelime/dk, dolgu, sessizlik), görsel rapor (radar, konuşma şeridi,
   kelimeler, gidişat eğrisi), takip soruları (kısa cevapta), hızlı tur (#speaking/oda/hizli), gölge
   konuşma (#speaking/golge), kayıt arşivi (#speaking/arsiv; yalnız bu cihaz).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var SS = W.speechSynthesis, sesVar = !!(SS && W.SpeechSynthesisUtterance);
  var SR = W.SpeechRecognition || W.webkitSpeechRecognition;
  var KRITER = [['akici', 'Akıcılık ve tutarlılık'], ['kelime', 'Kelime zenginliği'], ['dogru', 'Dil bilgisi'], ['telaffuz', 'Telaffuz']];

  /* bütün Speaking satırları tek bankada (yönetim panelinde üretilip yayınlanan kartlar dahil) */
  function kayit() {
    var L = IE.bolum('speaking'); if (!L.length) return null; if (L.length === 1) return L[0];
    var v0 = L[0].veri, v = { part1: [], part2: [], ipucu: Object.assign({}, v0.ipucu), kalip: v0.kalip || [], deyim: v0.deyim || [], deyimNot: v0.deyimNot || '' }, gor = {};
    L.forEach(function (r) { var x = r.veri || {}; v.part1 = v.part1.concat(x.part1 || []); (x.part2 || []).forEach(function (c) { if (!gor[c.id]) { gor[c.id] = 1; v.part2.push(c); } }); });
    return { id: L[0].id, bolum: 'speaking', baslik: L[0].baslik, sira: L[0].sira, veri: v };
  }
  function karistir(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  IE.sayfa.speaking = function (kok, p) {
    var r = kayit();
    if (!r) { kok.innerHTML = '<div class="ie-yuk kagit">Speaking içeriği bulunamadı. Yönetici içerik SQL\'ini çalıştırınca burada açılır.</div>'; return; }
    if (p[0] === 'oda') return oda(kok, r.veri, p[1] || 'tam', p[2]);
    if (p[0] === 'golge' && IE.spk) return IE.spk.golge(kok, r.veri, soyle);
    if (p[0] === 'arsiv' && IE.spk) return IE.spk.arsivSayfa(kok);
    lobi(kok, r.veri);
  };

  /* ================= LOBİ ================= */
  function lobi(kok, v) {
    var s = IE.durum(), gec = (s.speaking.gecmis || []);
    kok.innerHTML =
      '<section class="ir-lobi is-lobi"><div class="wrap">' +
        '<a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="ir-lobi-g">' +
          '<div data-gir="yukari"><span class="yer"><span class="saat" style="background:var(--speaking)">Speaking</span><span>3 bölüm · 11–14 dk · yüz yüze</span></span>' +
            '<h1 class="disp">Konuşma <span class="alt">odası</span></h1>' +
            '<p class="giris">Görevli soruyu sesli sorar, sen konuşursun. Kayıt bu cihazda kalır. Sonunda dört ölçütte tahmini band ve renkli transkript.</p>' +
            '<div class="dugmeler"><a class="btn ana" href="#speaking/oda/tam">Tam sınav · 11–14 dk</a></div>' +
            '<p class="is-mik" data-is-mik>' + (SR ? '🎙️ Konuşma tanıma hazır (en iyi Chrome ve Edge\'de).' : '⌨️ Bu tarayıcıda konuşma tanıma yok: cevaplarını yazarak verebilirsin. Ses kaydı yine alınır.') + '</p>' +
          '</div>' +
          '<div class="is-uc" data-gir="dus">' + [
            ['part1', 'Part 1', 'Tanıdık konular', '4–5 dk · kısa cevaplar', 'var(--listening)'],
            ['part2', 'Part 2', 'Konu kartı', '1 dk hazırlık + 2 dk konuşma', 'var(--speaking)'],
            ['part3', 'Part 3', 'Tartışma', '4–5 dk · soyut, derin', 'var(--writing)']
          ].map(function (x, i) { return '<a class="kagit is-p" href="#speaking/oda/' + x[0] + '" style="--t:' + x[4] + ';--i:' + i + '"><span class="mono">' + x[1] + '</span><b>' + x[2] + '</b><small>' + x[3] + '</small><p>' + esc(v.ipucu[x[0]]) + '</p></a>'; }).join('') + '</div>' +
        '</div>' +
        (gec.length > 1 && IE.spk ? '<div class="kagit is-egri" data-gir="yukari"><span class="etiket">gidişat · son ' + Math.min(10, gec.length) + ' konuşma</span>' + IE.spk.egri(gec) + '</div>' : '') +
        (gec.length ? '<div class="ir-gecmis" data-gir="yukari"><span class="etiket">konuşmaların</span><div class="ir-cubuk is-cubuk">' + gec.slice(-8).map(function (g) { return '<span style="--b:' + (g.band / 9).toFixed(3) + '"><b>' + IE.bandYaz(g.band) + '</b><small>' + esc(g.kip) + '</small></span>'; }).join('') + '</div></div>' : '') +
      '</div></section>' +
      '<section class="bolum"><div class="wrap"><span class="etiket">pratik</span><div class="is-pratik">' + [
        ['#speaking/oda/hizli', '⚡', 'Hızlı tur', '10 Part 1 sorusu · 20\'şer saniye', 'var(--listening)'],
        ['#speaking/golge', '🗣️', 'Gölge konuşma', 'örnek cümleyi dinle, tekrarla, karşılaştır', 'var(--writing)'],
        ['#speaking/arsiv', '🎧', 'Kayıt arşivi', 'eski kayıtlarını dinle · yalnız bu cihazda', 'var(--ink2)']
      ].map(function (x, i) { return '<a class="kagit is-pr" href="' + x[0] + '" style="--t:' + x[4] + ';--i:' + i + '" data-gir="yukari"><i aria-hidden="true">' + x[1] + '</i><b>' + x[2] + '</b><small>' + x[3] + '</small></a>'; }).join('') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap"><span class="etiket">Part 2 konu kartları</span><div class="is-kartlar">' + v.part2.map(function (c, i) {
        return '<a class="is-kart" href="#speaking/oda/part2/' + c.id + '" style="--i:' + i + '"><span class="is-on"><b>' + esc(c.baslik) + '</b><small>You should say:</small><ul>' + c.madde.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul><small>' + esc(c.son) + '</small></span><span class="is-arka">Kartı çevir<br><b>1 dk hazırlık</b></span></a>';
      }).join('') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap is-banka">' +
        '<div class="kagit it1-k" data-gir="yukari"><span class="etiket">kalıp bankası</span><div class="is-kalip">' + v.kalip.map(function (k) { return '<div><b>' + esc(k[0]) + '</b>' + k[1].map(function (x) { return '<button data-is-oku="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; }).join('') + '</div></div>' +
        '<div class="kagit it1-k" data-gir="yukari" style="--d:.08s"><span class="etiket">doğal deyimler · yalnız Speaking</span><div class="is-deyim">' + v.deyim.map(function (d) { return '<div><b>' + esc(d[0]) + '</b><small>' + esc(d[1]) + '</small><em>' + esc(d[2]) + '</em></div>'; }).join('') + '</div><p class="it1-ip">' + esc(v.deyimNot) + '</p></div>' +
      '</div></section>';
    IE.els('[data-is-oku]', kok).forEach(function (b) { b.onclick = function () { soyle(b.getAttribute('data-is-oku')); }; });
  }

  function soyle(t, bitti) {
    if (!sesVar) { if (bitti) setTimeout(bitti, 400); return; }
    try { SS.cancel(); } catch (e) { /* yok */ }
    var u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .95;
    var v = SS.getVoices().filter(function (x) { return /^en-GB/i.test(x.lang); })[0]; if (v) u.voice = v;
    var tamam = false, guv = setTimeout(function () { if (!tamam) { tamam = true; if (bitti) bitti(); } }, 3000 + t.length * 90);
    u.onend = u.onerror = function () { if (tamam) return; tamam = true; clearTimeout(guv); if (bitti) bitti(); };
    try { SS.speak(u); } catch (e) { tamam = true; clearTimeout(guv); if (bitti) setTimeout(bitti, 300); }
  }

  /* ================= PLAN ================= */
  function planKur(v, kip, kartId) {
    var kart = kartId ? v.part2.filter(function (c) { return c.id === kartId; })[0] : null; kart = kart || karistir(v.part2)[0];
    var P = [];
    if (kip === 'hizli') {   /* hızlı tur: bütün konulardan karışık 10 Part 1 sorusu, 20'şer sn, giriş yok */
      var hepsi = []; v.part1.forEach(function (t) { t.sorular.forEach(function (q) { hepsi.push({ part: 1, soru: q, giris: '', sure: 20, enaz: 8, konu: t.konu }); }); });
      return karistir(hepsi).slice(0, 10);
    }
    if (kip === 'part1' || kip === 'tam') {
      var konular = karistir(v.part1).slice(0, kip === 'tam' ? 2 : 3);
      konular.forEach(function (t, i) { (kip === 'tam' ? t.sorular.slice(0, i ? 2 : 3) : t.sorular).forEach(function (q, j) { P.push({ part: 1, soru: q, giris: j === 0 ? (i === 0 ? 'Let\'s talk about ' : 'Now let\'s talk about ') + t.konu.toLowerCase() + '.' : '', sure: 30, enaz: 10, konu: t.konu }); }); });
    }
    if (kip === 'part2' || kip === 'tam') P.push({ part: 2, kart: kart, soru: kart.baslik, giris: 'Now I\'m going to give you a topic, and I\'d like you to talk about it for one to two minutes. You have one minute to prepare.', hazirlik: 60, sure: 120, enaz: 60 });
    if (kip === 'part3' || kip === 'tam') kart.part3.forEach(function (q, j) { P.push({ part: 3, soru: q, giris: j === 0 ? 'We\'ve been talking about ' + kart.baslik.replace(/^Describe /, '').replace(/\.$/, '') + '. Now I\'d like to ask you some more general questions.' : '', sure: 45, enaz: 15 }); });
    return P;
  }

  /* ================= ODA ================= */
  function oda(kok, v, kip, kartId) {
    var P = planKur(v, kip, kartId), i = -1, cevaplar = [], olcer = null, dinleyici = null, kaydedici = null, tik = null, raf = 0, t0 = 0, aktif = true;
    var SP = IE.spk, gost = null, takipSayac = {}, oncekiPart = 0, oturum = Date.now();
    var S = W.SINAV;
    D.body.classList.add('ie-sinav');
    kok.innerHTML =
      '<div class="is-oda" data-kip="' + kip + '">' +
        '<div class="ir-ust"><div class="ir-ust-g"><a class="ir-cik" href="#speaking" title="Çık">✕</a><b class="ir-ad">IELTS Speaking · ' + ({ part1: 'Part 1', part2: 'Part 2', part3: 'Part 3', tam: 'tam sınav', hizli: 'hızlı tur' }[kip] || '') + '</b>' +
          '<ol class="is-ray">' + [1, 2, 3].filter(function (n) { return P.some(function (x) { return x.part === n; }); }).map(function (n) { return '<li data-is-ray="' + n + '">Part ' + n + '</li>'; }).join('') + '</ol>' +
          '<span class="ir-saat mono" data-is-sayac>0:00</span></div></div>' +
        '<div class="is-govde">' +
          '<div class="so-sahne" data-is-yuz><div class="so-oda">' + (SP ? SP.sahne() : '') + '<span class="so-aday" data-so-aday aria-hidden="true">' + (A.acadiaSvg ? A.acadiaSvg('speaking') : '') + '</span>' +
            '<div class="so-gecis" data-so-gecis hidden><small></small><b></b><span></span></div></div>' +
            '<div class="is-balon so-balon"><small data-is-part>hazır</small><p data-is-soru>' + (kip === 'hizli' ? 'Hızlı tur: 10 soru, her birine 20 saniye. Mikrofona izin ver ve başla.' : 'Mikrofona izin ver ve başla. Görevli soruyu sesli soracak.') + '</p><button class="is-yazi" data-is-yazi hidden>soruyu yeniden dinle</button></div></div>' +
          '<div class="is-kartyer" data-is-kartyer hidden></div>' +
          '<div class="is-sen">' +
            '<div class="is-mikrofon" data-is-mikro><span class="is-dalga" data-is-dalga></span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></div>' +
            '<div class="is-canli"><div class="is-sure"><i data-is-bar></i></div><div class="spg" data-sg></div><p data-is-canli class="is-tr">…</p>' +
              '<textarea data-is-yaz rows="4" placeholder="' + (SR ? 'Mikrofon çalışmıyorsa cevabını buraya yaz.' : 'Konuşma tanıma yok: cevabını buraya yaz.') + '" hidden></textarea></div>' +
            '<div class="dugmeler"><button class="btn ana" data-is-bas>🎙️ Başla</button><button class="btn" data-is-bitir hidden>Cevabı bitir →</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="is-rapor" data-is-rapor hidden></div>' +
      '</div>';
    var $ = function (s) { return kok.querySelector(s); };
    var genelT0 = Date.now(), genelTik = setInterval(function () { var el = $('[data-is-sayac]'); if (!el) { clearInterval(genelTik); return; } el.textContent = IE.sure((Date.now() - genelT0) / 1000); }, 1000);
    IE.ayril = function () { aktif = false; clearInterval(genelTik); clearInterval(tik); cancelAnimationFrame(raf); kapat(); try { if (sesVar) SS.cancel(); } catch (e) { /* yok */ } D.body.classList.remove('ie-sinav'); };

    function kapat() { if (olcer) { try { olcer.kapat(); } catch (e) { /* yok */ } olcer = null; } }
    function yuzKonus(var_) { $('[data-is-yuz]').classList.toggle('konusuyor', var_); }
    function sahneDurum(ad, var_) { var el = $('[data-is-yuz]'); if (el) el.classList.toggle(ad, var_); }
    /* bölüm geçiş kartı: Part değişince 2,2 sn (hareket azaltılınca kısa) */
    var PART_AD = { 1: ['Part 1', 'Introduction & interview', 'tanıdık konular · kısa ve doğal cevaplar'], 2: ['Part 2', 'Long turn', '1 dakika hazırlık · 2 dakika konuşma'], 3: ['Part 3', 'Discussion', 'soyut sorular · görüş, neden, örnek'] };
    function gecis(part, bitti) {
      var g = $('[data-so-gecis]'); if (!g || kip === 'hizli') return bitti();
      var a = PART_AD[part]; g.querySelector('small').textContent = a[0]; g.querySelector('b').textContent = a[1]; g.querySelector('span').textContent = a[2];
      g.hidden = false; g.classList.remove('git'); void g.offsetWidth; g.classList.add('gel');
      setTimeout(function () { g.classList.add('git'); setTimeout(function () { g.hidden = true; g.classList.remove('gel', 'git'); if (aktif) bitti(); }, IE.sakin() ? 0 : 380); }, IE.sakin() ? 600 : 2200);
    }
    function sor(metin, bitti) { yuzKonus(true); soyle(metin, function () { yuzKonus(false); if (bitti) bitti(); }); }

    $('[data-is-bas]').onclick = async function () {
      $('[data-is-bas]').disabled = true;
      if (S && (SR || W.MediaRecorder)) await S.mikrofon();
      sor(kip === 'hizli' ? 'Quick round. Ten short questions, about twenty seconds each. Here we go.' : kip === 'tam' || kip === 'part1' ? 'Good morning. My name is Alex, and I will be your examiner today. In this first part, I\'d like to ask you some questions about yourself.' : 'Good morning. Let\'s begin.', sonraki);
      $('[data-is-bas]').hidden = true;
    };
    $('[data-is-yazi]').onclick = function () { var a = P[i]; if (a) sor(a.soru); };
    $('[data-is-bitir]').onclick = function () { bitirCevap(); };

    function sonraki() {
      if (!aktif) return;
      i++;
      if (i >= P.length) return rapor();
      var a = P[i];
      IE.els('[data-is-ray]', kok).forEach(function (li) { var n = +li.getAttribute('data-is-ray'); li.classList.toggle('on', n === a.part); li.classList.toggle('gecti', n < a.part); });
      $('[data-is-part]').textContent = 'Part ' + a.part + (a.konu ? ' · ' + a.konu : '');
      $('[data-is-yazi]').hidden = true;
      var yap = function () {
        if (a.part === 2) return kartAc(a);
        $('[data-is-kartyer]').hidden = true;
        $('[data-is-soru]').textContent = a.soru;
        var once = a.giris ? a.giris + ' ' : '';
        sor(once + a.soru, function () { $('[data-is-yazi]').hidden = false; cevapBasla(a); });
      };
      if (a.part !== oncekiPart) { oncekiPart = a.part; gecis(a.part, yap); } else yap();
    }

    function kartAc(a) {
      var c = a.kart, ky = $('[data-is-kartyer]'); ky.hidden = false;
      $('[data-is-soru]').textContent = 'Konu kartın geliyor. 1 dakika hazırlan; kısa notlar al.';
      ky.innerHTML = '<div class="is-buyukkart so-kart"><div class="is-on"><b>' + esc(c.baslik) + '</b><small>You should say:</small><ul>' + c.madde.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul><small>' + esc(c.son) + '</small></div></div>' +
        '<div class="is-hazir"><div class="is-halka" data-is-halka><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="ih-z"/><circle cx="20" cy="20" r="17" class="ih-d" pathLength="1"/></svg><b data-is-hk>60</b></div>' +
        '<textarea data-is-not rows="5" placeholder="notlar: her madde için 2–3 anahtar kelime"></textarea><button class="btn" data-is-hazirim>Hazırım, konuşmaya başla</button></div>';
      sor(a.giris + ' ' + c.baslik, function () {
        var kal = a.hazirlik, h = $('[data-is-halka]'); h.classList.add('oyna'); sahneDurum('not', true);
        clearInterval(tik);
        var basla = function () { clearInterval(tik); sahneDurum('not', false); ky.querySelector('.is-hazir').classList.add('bitti'); a.not = (ky.querySelector('[data-is-not]') || {}).value || '';
          var hz = ky.querySelector('.is-hazir'); if (hz) hz.innerHTML = '<div class="so-halka2" data-so-h2><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="ih-z"/><circle cx="20" cy="20" r="17" class="ih-d" pathLength="1"/></svg><b data-so-h2s>0:00</b><i class="so-bir" hidden>1 dakika ✓</i></div>' +
            (a.not.trim() ? '<div class="so-notlar"><small>notların</small><p>' + esc(a.not) + '</p></div>' : ''); sor('All right. Remember you have one to two minutes for this. I\'ll tell you when the time is up. Can you start speaking now, please?', function () { cevapBasla(a); }); };
        tik = setInterval(function () { kal--; var el = $('[data-is-hk]'); if (!el) { clearInterval(tik); return; } el.textContent = kal; if (kal <= 0) basla(); }, 1000);
        ky.querySelector('[data-is-hazirim]').onclick = basla;
      });
    }

    function cevapBasla(a) {
      if (!aktif) return;
      t0 = Date.now();
      if (a.part === 2) $('[data-is-soru]').textContent = 'Konuşma zamanı: 1–2 dakika. Kartın sırasını izle; son madde en uzun kısım olsun.';
      var canli = $('[data-is-canli]'), yaz = $('[data-is-yaz]'); canli.textContent = '…';
      $('[data-is-bitir]').hidden = false; $('[data-is-mikro]').classList.add('dinliyor'); sahneDurum('dinliyor', true); sahneDurum('el', false);
      if (S) { kaydedici = S.kaydet(); dinleyici = SR ? S.dinle(function (x) { if (x === null) { canli.textContent = 'Mikrofon izni yok; yazarak cevap ver.'; if (yaz) { yaz.hidden = false; yaz.focus(); } return; } var m = x && typeof x === 'object' ? ((x.son || []).join(' ') + ' ' + (x.gecici || '')).trim() : typeof x === 'string' ? x : ''; canli.textContent = m || '…'; if (gost) gost.metin(m); }) : null; olcer = S.seviyeOlcer ? S.seviyeOlcer() : null; }
      sahneDurum('kayitta', !!kaydedici);
      if (SP && $('[data-sg]')) { gost = SP.gosterge($('[data-sg]')); gost.baslat(olcer); }
      var h2 = $('[data-so-h2]'), h2s = $('[data-so-h2s]'), birIsaret = false;
      if (!dinleyici && yaz) { yaz.hidden = false; yaz.value = ''; yaz.focus(); }
      var bar = $('[data-is-bar]'), dalga = $('[data-is-dalga]');
      clearInterval(tik);
      tik = setInterval(function () {
        var sn = (Date.now() - t0) / 1000; bar.style.transform = 'scaleX(' + Math.min(1, sn / a.sure).toFixed(3) + ')'; bar.classList.toggle('az', sn >= a.enaz);
        if (h2 && a.part === 2) { h2.style.setProperty('--p', Math.min(1, sn / a.sure).toFixed(3)); if (h2s) h2s.textContent = IE.sure(sn).replace(/^0/, ''); if (sn >= 60 && !birIsaret) { birIsaret = true; h2.classList.add('bir'); var bi = h2.querySelector('.so-bir'); if (bi) bi.hidden = false; } }
        if (sn >= a.sure) { clearInterval(tik); if (a.part === 2) { sahneDurum('el', true); sor('Thank you.'); } bitirCevap(); }
      }, 250);
      cancelAnimationFrame(raf);
      var aday = $('[data-so-aday]');
      (function ciz() { if (!aktif || !olcer) return; var s = olcer.oku(); dalga.style.transform = 'scale(' + (1 + s * 1.6).toFixed(3) + ')'; dalga.style.opacity = (.25 + s).toFixed(2); if (aday) aday.style.transform = 'scale(' + (1 + Math.min(.25, s * .35)).toFixed(3) + ')'; raf = requestAnimationFrame(ciz); })();
    }

    async function bitirCevap() {
      var a = P[i]; if (!a || !t0) return;
      clearInterval(tik); cancelAnimationFrame(raf); kapat();
      var sn = (Date.now() - t0) / 1000; t0 = 0;
      $('[data-is-bitir]').hidden = true; $('[data-is-mikro]').classList.remove('dinliyor'); sahneDurum('dinliyor', false); sahneDurum('kayitta', false);
      var olc = gost ? gost.bitir() : null; gost = null; var aday = $('[data-so-aday]'); if (aday) aday.style.transform = '';
      var tanima = dinleyici ? await dinleyici.dur() : null, url = kaydedici ? await kaydedici.dur() : '';
      dinleyici = null; kaydedici = null;
      var yaz = $('[data-is-yaz]'), metin = tanima && tanima.metin ? tanima.metin : (yaz && !yaz.hidden && yaz.value.trim() ? yaz.value.trim() : '');
      if (yaz) yaz.hidden = true;
      var yazili = !(tanima && tanima.metin) && !!metin;
      if (yazili) sn = Math.max(sn, IE.kelimeSay(metin) / 2.2);   /* yazılı cevap: hız ölçülemez, doğal konuşma hızı (~130 kelime/dk) varsayılır */
      cevaplar.push({ adim: a, metin: metin, sn: sn, guven: tanima ? tanima.guven : 0, url: url, yazili: yazili, olc: olc });
      /* ses kaydı yalnız bu cihazın arşivine (IndexedDB) */
      if (url && SP && SP.arsiv && W.fetch) fetch(url).then(function (x) { return x.blob(); }).then(function (blob) { return SP.arsiv.ekle({ oturum: oturum, kip: kip, part: a.part, soru: a.soru, sn: Math.round(sn), metin: metin, takip: !!a.takip }, blob); }).catch(function () { /* arşiv olmadan sürer */ });
      /* kısa cevap: görevli bir takip sorusu sorar (hızlı turda değil) */
      var tk = kip !== 'hizli' && SP ? SP.takipSor(a, metin, takipSayac) : null;
      if (tk) P.splice(i + 1, 0, tk);
      setTimeout(sonraki, 500);
    }

    function rapor() {
      aktif = false; clearInterval(genelTik); kapat(); D.body.classList.remove('ie-sinav');
      var el = $('[data-is-rapor]'); $('.is-govde').hidden = true; el.hidden = false;
      var sonuc = puanla(cevaplar);
      var s = IE.durum(), onceki = (s.speaking.gecmis || []).filter(function (g) { return g.kriter; }).slice(-1)[0];
      s.speaking.gecmis = (s.speaking.gecmis || []).concat([{ t: Date.now(), kip: kip, band: sonuc.genel, kriter: sonuc.band }]).slice(-20); IE.durumYaz(s);
      var kel = SP ? SP.kelimeler(cevaplar.map(function (c) { return c.metin; })) : null;
      if (A.bitir) A.bitir('ielts', 'speaking-' + kip);
      var denemede = IE.deneme && IE.deneme.speakingBitti(sonuc.genel, kip);   /* tam deneme sürüyorsa karneye işlenir */
      el.innerHTML = '<div class="wrap">' +
        '<div class="ir-s-g is-rg"><div class="kagit ir-kadran"><svg viewBox="0 0 220 130" aria-hidden="true"><path class="ka-z" d="M20 115 A90 90 0 0 1 200 115" pathLength="1"/><path class="ka-d is-kd" d="M20 115 A90 90 0 0 1 200 115" pathLength="1" style="--p:' + (sonuc.genel / 9).toFixed(3) + '"/></svg>' +
          '<div class="ka-ic"><small>Speaking band (tahmini)</small><b data-is-band>0.0</b><span>' + cevaplar.length + ' cevap · ' + sonuc.kelime + ' kelime</span></div>' +
          '<p class="ka-not">Yerel ölçüm: hız, duraksama, dolgu sesi, kelime çeşitliliği, bağlaç ve dil bilgisi. Resmî IELTS puanı değildir.' + (sonuc.az ? ' Cevapların kısa olduğu için tahmin düşük güvenli.' : '') + (sonuc.yazili ? ' Yazarak verilen cevaplarda akıcılık ve telaffuz ölçülemez; bu iki ölçüt yaklaşık.' : '') + '</p></div>' +
          '<div class="kagit ir-s-k"><span class="etiket">dört ölçüt</span>' + (SP ? '<div class="sr-radar-k">' + SP.radar(sonuc.band, onceki && onceki.kriter) + (onceki ? '<small class="sr-lejant"><i class="sr-l1"></i>bu konuşma <i class="sr-l2"></i>bir önceki</small>' : '') + '</div>' : '') + KRITER.map(function (k, j) { return '<div class="ir-bar" style="--v:' + (sonuc.band[k[0]] / 9).toFixed(3) + ';--d:' + (j * .12) + 's"><span>' + k[1] + '</span><i></i><b>' + sonuc.band[k[0]].toFixed(1) + '</b></div>'; }).join('') +
            '<div class="is-ozet"><span><b>' + (sonuc.yazili ? '—' : sonuc.wpm) + '</b> kelime/dk</span><span><b>' + sonuc.dolgu + '</b> um/uh</span><span><b>' + Math.round(sonuc.cesit * 100) + '%</b> çeşitlilik</span></div>' +
            '<p class="ir-oneri">' + esc(oneri(sonuc)) + '</p></div></div>' +
        (SP ? '<div class="sr-g">' +
          '<div class="kagit sr-k"><span class="etiket">kelimelerin</span>' + (kel.guclu.length ? '<p><small>öne çıkanlar</small>' + kel.guclu.map(function (w) { return '<span class="sr-c iyi">' + esc(w) + '</span>'; }).join('') + '</p>' : '') +
            (kel.tekrar.length ? '<p><small>en çok tekrar ettiklerin · eş anlamlısını dene</small>' + kel.tekrar.map(function (w) { return '<span class="sr-c">' + esc(w[0]) + ' <b>×' + w[1] + '</b></span>'; }).join('') + '</p>' : '') +
            (!kel.guclu.length && !kel.tekrar.length ? '<p class="sub">Kelime analizi için tanınan konuşma gerekir.</p>' : '') + '</div>' +
          (s.speaking.gecmis.length > 1 ? '<div class="kagit sr-k"><span class="etiket">gidişat</span>' + SP.egri(s.speaking.gecmis) + '</div>' : '') + '</div>' : '') +
        '<div class="kagit is-cevaplar"><span class="etiket">cevapların</span>' + (W.SINAV && SINAV.renkle ? '<div class="t-anahtar"><span class="t-bag">bağlaç</span><span class="t-guclu">güçlü kelime</span><span class="t-dolgu">um / uh</span></div>' : '') +
          cevaplar.map(function (c) { var o = c.olc; return '<div class="is-cv' + (c.adim.takip ? ' takip' : '') + '"><small>Part ' + c.adim.part + (c.adim.takip ? ' · takip sorusu' : '') + ' · ' + Math.round(c.sn) + ' sn' + (o && o.wpm && !c.yazili ? ' · ' + o.wpm + ' kelime/dk' : '') + (o && o.duraklar.length ? ' · ' + o.duraklar.length + ' uzun duraksama (en uzun ' + o.enUzun.toFixed(1) + ' sn)' : '') + '</small>' + (SP && o && o.olcum ? SP.serit(o.ornek) : '') + '<b>' + esc(c.adim.soru) + '</b><p>' + (c.metin ? (W.SINAV && SINAV.renkle ? SINAV.renkle(c.metin) : esc(c.metin)) : '<em>tanınan konuşma yok</em>') + '</p>' + (c.url ? '<audio controls preload="none" src="' + c.url + '"></audio>' : '') + '</div>'; }).join('') + '</div>' +
        '<div class="dugmeler is-son">' + (denemede ? '<a class="btn ana" href="#deneme">Tam deneme karnesini gör →</a>' : '') + '<a class="btn' + (denemede ? '' : ' ana') + '" href="#speaking/oda/' + kip + '">Yeniden dene</a><a class="btn" href="#speaking">Speaking odasına dön</a></div></div>';
      IE.say(IE.el('[data-is-band]', el), sonuc.genel, 1200, 1);
      if (A.girisler) A.girisler(el);
    }
  }

  /* puan: SINAV ölçümü varsa onu kullan; yoksa basit yerel ölçüm */
  function puanla(cevaplar) {
    var S = W.SINAV, ozet = { kelime: 0, sn: 0, dolgu: 0, cesitT: 0, n: 0 }, kr;
    var liste = cevaplar.map(function (c) {
      var a = { soru: c.adim.soru, sure: c.adim.sure, enaz: c.adim.enaz, tip: 'soru' };
      var o = S && W.HOCA ? S.olc({ metin: c.metin, sn: c.sn, guven: c.guven }, a) : basitOlc(c);
      ozet.kelime += o.kelime; ozet.sn += o.sn; ozet.dolgu += o.dolgu; ozet.cesitT += o.cesit * o.kelime; ozet.n++;
      return { olcum: o, adim: a, duraks: 0, ipucu: false };
    });
    if (S && S.kriterYerel && W.HOCA) kr = S.kriterYerel('orta', liste);
    else { var x = Math.min(1, ozet.kelime / Math.max(1, cevaplar.length * 40)); kr = { akici: x * .8, kelime: x * .7, dogru: x * .7, telaffuz: .6 }; }
    var cevir = S && S.OLCEK ? S.OLCEK.orta.cevir : function (y) { return Math.max(1, Math.min(9, Math.round((2.5 + 6.5 * y) * 2) / 2)); };
    var band = {}; KRITER.forEach(function (k) { band[k[0]] = cevaplar.length ? cevir(kr[k[0]] || 0) : 0; });
    var genel = cevaplar.length ? IE.genelBand(KRITER.map(function (k) { return band[k[0]]; })).band : 0;
    return { yazili: cevaplar.some(function (c) { return c.yazili; }), band: band, genel: genel, kelime: ozet.kelime, wpm: ozet.sn ? Math.round(ozet.kelime / (ozet.sn / 60)) : 0, dolgu: ozet.dolgu, cesit: ozet.kelime ? ozet.cesitT / ozet.kelime : 0, az: ozet.kelime < cevaplar.length * 15 };
  }
  function basitOlc(c) { var k = String(c.metin || '').toLowerCase().match(/[a-z']+/g) || []; var u = {}; k.forEach(function (w) { u[w] = 1; }); return { kelime: k.length, sn: Math.round(c.sn || 1), dolgu: (String(c.metin).match(/\b(um+|uh+|erm+)\b/gi) || []).length, cesit: k.length ? Object.keys(u).length / k.length : 0 }; }
  function oneri(s) {
    var en = KRITER.slice().sort(function (a, b) { return s.band[a[0]] - s.band[b[0]]; })[0];
    if (s.az) return 'Cevaplarını uzat: Part 1\'de 2–3 cümle, Part 3\'te görüş + neden + örnek. Kısa cevap dil aralığını gösteremez.';
    return { akici: 'En zayıf ölçüt akıcılık: duraksamaları "Let me think…" gibi kalıplarla doldur, um/uh yerine kısa bir sessizlik bırak.', kelime: 'En zayıf ölçüt kelime: aynı kelimeyi tekrarlama, konuya özgü kelimeler kullan (kelime destelerine bak).', dogru: 'En zayıf ölçüt dil bilgisi: karmaşık cümleler kur (because, although, which) ve zaman uyumuna dikkat et.', telaffuz: 'En zayıf ölçüt telaffuz: tanıma güveni düşük; kelimeleri net, cümle vurgusuyla söyle.' }[en[0]];
  }

  IE.speaking = { planKur: planKur, puanla: puanla, KRITER: KRITER };
})();
