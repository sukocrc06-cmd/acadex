/* ==========================================================================
   ACADINGO · YDS · soru çizimi (assets/yd-soru.js), 16.12.2026
   Laboratuvar, deneme ve dil bilgisi aynı soru kartını kullanır.
   YD.soru.html(q, o) → kart; o = { no, secim, elenen[], kilit, sonuc:{dogru, aciklama}, parca, tipAd }
     - boşluk "----" kalem çizgisiyle, cloze parçasında etkin numara vurgulu
     - diyalog satırları konuşma balonu, anlamı bozan cümle soruları numaralı cümle şeridi
     - eleme: her seçeneğin yanında ✕ (kalemle üstünü çizer); seçilince balon dolar
   YD.soru.bagla(kok, { sec(h), ele(h) }): tıklama + klavye (A–E seç, Shift+harf ele)
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc, H = YD.HARF;

  function bosluk(t) { return esc(t).replace(/-{4}/g, '<span class="ys-bos" aria-label="boşluk">&nbsp;</span>'); }
  function parcaHtml(p, aktif) {
    if (!p) return '';
    var m = esc(p.metin).replace(/\((\d+)\) -{4}/g, function (_, n) { return '<mark class="ys-cz' + (String(aktif) === n ? ' on' : '') + '" data-cz="' + n + '">(' + n + ')<span class="ys-bos"></span></mark>'; });
    return '<article class="ys-parca kagit"><span class="etiket" lang="en">' + esc(p.baslik || 'parça') + '</span><p>' + m + '</p></article>';
  }
  function govdeHtml(q) {
    var t = YD.tipAna(q.tip);
    if (t === 'cloze') return '<p class="ys-govde ys-czg">Parçada <b>' + esc(q.govde) + '</b> numaralı boşluğa uygun sözcük ya da ifade hangisidir?</p>';
    if (t === 'diyalog') return '<div class="ys-diy">' + String(q.govde).split('\n').map(function (s, i) {
      var m = /^([^:]{1,24}):\s*(.*)$/.exec(s) || [null, '', s];
      return '<p class="ys-konus k' + (i % 2) + '"><b>' + esc(m[1]) + '</b><span>' + bosluk(m[2]) + '</span></p>';
    }).join('') + '</div>';
    if (t === 'bozan') return '<ol class="ys-bzn">' + String(q.govde).split(/\s*\((?=[IV]+\))/).filter(Boolean).map(function (s) {
      var m = /^([IV]+)\)\s*(.*)$/.exec(s); return m ? '<li data-r="' + m[1] + '"><b>' + m[1] + '</b><span>' + esc(m[2]) + '</span></li>' : '';
    }).join('') + '</ol>';
    if (q.tip === 'ceviri-et') return '<p class="ys-govde ys-cev"><span class="ys-dil">EN</span>' + esc(q.govde) + '</p><p class="ys-yon">Bu cümleye anlamca en yakın <b>Türkçe</b> cümle hangisidir?</p>';
    if (q.tip === 'ceviri-te') return '<p class="ys-govde ys-cev"><span class="ys-dil">TR</span>' + esc(q.govde) + '</p><p class="ys-yon">Bu cümleye anlamca en yakın <b>İngilizce</b> cümle hangisidir?</p>';
    if (t === 'anlam') return '<p class="ys-govde ys-cev">' + esc(q.govde) + '</p><p class="ys-yon">Bu cümleye anlamca en yakın cümle hangisidir?</p>';
    return '<p class="ys-govde">' + bosluk(q.govde) + '</p>';
  }

  function html(q, o) {
    o = o || {};
    var t = YD.tipAna(q.tip), tip = YD.TIP[t] || { ad: t, renk: 'var(--ink)' }, sn = o.sonuc, el = o.elenen || [];
    var sec = q.secenekler.map(function (s, i) {
      var h = H[i], c = 'ys-s';
      if (o.secim === h) c += ' sec';
      if (el.indexOf(h) >= 0) c += ' ele';
      if (sn) { if (sn.dogru === h) c += ' dogru'; else if (o.secim === h) c += ' yanlis'; }
      var dis = o.kilit || sn ? ' disabled' : '';
      return '<div class="' + c + '" data-h="' + h + '">' +
        '<button type="button" class="ys-sb" role="radio" aria-checked="' + (o.secim === h) + '" data-yd-sec="' + h + '"' + dis + '><i class="ys-balon">' + h + '</i><span class="ys-st">' + esc(s) + '</span>' + YD.cizgi('M2 10 C50 8 120 13 198 9', 'ys-cizik') + '</button>' +
        (sn ? '' : '<button type="button" class="ys-ele" data-yd-ele="' + h + '" aria-pressed="' + (el.indexOf(h) >= 0) + '" aria-label="' + h + ' seçeneğini ' + (el.indexOf(h) >= 0 ? 'geri al' : 'ele') + '" title="ele (Shift+' + h + ')">✕</button>') +
        '</div>';
    }).join('');
    var aciklama = sn ? '<div class="ys-acik ' + (o.secim === sn.dogru ? 'iyi' : o.secim ? 'kot' : 'bos') + '" role="status"><b>' + (o.secim === sn.dogru ? 'Doğru.' : o.secim ? 'Doğrusu ' + sn.dogru + '.' : 'Boş: doğrusu ' + sn.dogru + '.') + '</b> ' + esc(sn.aciklama || '') + '</div>' : '';
    var kart = '<div class="ys-kart" style="--t:' + tip.renk + '" data-tip="' + t + '">' +
      '<div class="ys-ust"><span class="ys-no mono">' + esc(o.no || q.no) + '</span><span class="ys-tip">' + esc(o.tipAd || tip.ad) + '</span>' + (o.ust || '') + '</div>' +
      govdeHtml(q) +
      '<div class="ys-sec" role="radiogroup" aria-label="Seçenekler">' + sec + '</div>' + aciklama + '</div>';
    return o.parca ? '<div class="ys-iki">' + parcaHtml(o.parca, t === 'cloze' ? String(q.govde).replace(/\D/g, '') : null) + kart + '</div>' : kart;
  }

  function bagla(kok, f) {
    function tik(e) {
      var s = e.target.closest('[data-yd-sec]'); if (s && !s.disabled) { e.preventDefault(); f.sec && f.sec(s.getAttribute('data-yd-sec')); return; }
      var x = e.target.closest('[data-yd-ele]'); if (x) { e.preventDefault(); f.ele && f.ele(x.getAttribute('data-yd-ele')); }
    }
    function tus(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var tg = e.target; if (tg && /input|textarea|select/i.test(tg.tagName)) return;
      var h = (e.key || '').toUpperCase(); if (H.indexOf(h) < 0) return;
      if (!kok.querySelector('[data-yd-sec="' + h + '"]:not([disabled])')) return;
      e.preventDefault();
      if (e.shiftKey) f.ele && f.ele(h); else f.sec && f.sec(h);
    }
    kok.addEventListener('click', tik); D.addEventListener('keydown', tus);
    return function () { kok.removeEventListener('click', tik); D.removeEventListener('keydown', tus); };
  }

  YD.soru = { html: html, bagla: bagla, parcaHtml: parcaHtml, govdeHtml: govdeHtml };
})();
