/* ==========================================================================
   ACADEX FARMAKOPE · sinematik anlatım (labs/farmakope/fk-film.js), 04.12.2026
   1) Vücuttaki yolculuk: ilacın kendi verisinden (pk.yol; met; atılım; t½) otomatik kurulan film.
      Yola göre dallanır: ağızdan (yutma → mide → ince bağırsak → karaciğer ilk geçiş), damar içi,
      kas içi/deri altı depo, inhalasyon, dil altı, transdermal bant, rektal, lokal (deri/göz/burun).
      Ortak devam: dolaşım (albümin bağlanması) → hedef organ → atılım (böbrek/safra/akciğer, t½).
      Köşede kandaki göreli düzey eğrisi filmle eşzamanlı çizilir (doz yok, göreli birim).
   2) Etki mekanizması: organ → doku → hücre → hedef (fk-mekanizma.js sahnesi) → sonuç yakınlaşması.
   Anlatım yalnız altyazı (ses yok). Animasyon JS ile karede hesaplanır: durdur, geri sar, bölüme atla.
   ========================================================================== */
(function (W) {
  'use strict';
  var D = W.document;
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cl = function (a, b, c) { return Math.max(b, Math.min(c, a)); };
  var ar = function (p, a, b) { return cl((p - a) / (b - a), 0, 1); };
  var ez = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  var lr = function (a, b, t) { return a + (b - a) * t; };
  var hex = function (r) { var p = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  var rs = function (n) { var s = n * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
  var buyuk = function (t) { t = String(t || ''); return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1); };
  var cumle = function (t) { return String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean); };
  var mol = function (renk, r, ek) { return '<g class="mol"' + (ek || '') + '><polygon points="' + hex(r || 8) + '" fill="' + renk + '" stroke="#FFF7E6" stroke-width="1.8"/></g>'; };
  var tasi = function (el, x, y, s, o) { el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (s != null ? ' scale(' + s.toFixed(3) + ')' : '')); if (o != null) el.setAttribute('opacity', cl(o, 0, 1).toFixed(2)); };
  var hepsi = function (g, s) { return [].slice.call(g.querySelectorAll(s)); };
  var yolda = function (path, f) { var L = path.getTotalLength(); return path.getPointAtLength(L * cl(f, 0, 1)); };
  var etiket = function (x, y, t, renk, boy, anc) { return '<text x="' + x + '" y="' + y + '" fill="' + (renk || '#F4EAD5') + '" font-size="' + (boy || 17) + '" font-weight="700" text-anchor="' + (anc || 'middle') + '" font-family="Instrument Sans,system-ui,sans-serif">' + X(t) + '</text>'; };
  var zemin = function (r1, r2) { return '<rect width="960" height="540" fill="url(#fm-z)"/><radialGradient id="fm-z" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="' + r1 + '"/><stop offset="1" stop-color="' + r2 + '"/></radialGradient>'; };
  var DOKU = ['#3A1A14', '#170A07'];

  /* ---------------- organ simgeleri (0,0 merkezli, ≈120 px) ---------------- */
  var ORGAN = {
    kv: '<path d="M0 50C-70 0-60-55-25-55-8-55 0-40 0-30 0-40 8-55 25-55 60-55 70 0 0 50z" fill="#C9483B" stroke="#FFD9CF" stroke-width="4"/><path d="M-6-40c4-20 18-24 24-20" stroke="#FFD9CF" stroke-width="7" fill="none" stroke-linecap="round"/>',
    kan: '<path d="M-70 0h140" stroke="#9E2B3A" stroke-width="40" stroke-linecap="round"/><g fill="#E5544A"><ellipse cx="-40" cy="0" rx="13" ry="8"/><ellipse cx="0" cy="-6" rx="13" ry="8"/><ellipse cx="38" cy="4" rx="13" ry="8"/></g><circle cx="20" cy="10" r="5" fill="#F2D27A"/>',
    ots: '<path d="M-60 0C-30-30 30 30 60 0" stroke="#3B7DD8" stroke-width="10" fill="none"/><circle cx="-62" cy="0" r="18" fill="#3B7DD8"/><g stroke="#3B7DD8" stroke-width="5"><path d="M-62-18v-20M-78 8l-16 10M-46 8l14 14"/></g><circle cx="62" cy="0" r="10" fill="#9CC0FF"/>',
    sss: '<path d="M-56 20C-80-20-50-62-10-58 10-74 52-62 60-30 80 0 60 40 20 42-10 56-44 48-56 20z" fill="#B48ACF" stroke="#EBDDF7" stroke-width="4"/><path d="M-30-30c10 10 30-10 40 0M-36 6c14 10 30-6 46 4M0-58v96" stroke="#EBDDF7" stroke-width="4" fill="none"/>',
    agri: '<rect x="-14" y="-70" width="28" height="56" rx="12" fill="#F4EAD5"/><rect x="-14" y="14" width="28" height="56" rx="12" fill="#F4EAD5"/><ellipse cx="0" cy="0" rx="34" ry="20" fill="#D9822B" opacity=".85"/><path d="M-10-4l8-14 4 12 8-10" stroke="#FFF" stroke-width="3" fill="none"/>',
    sol: '<path d="M-8-60v40M8-60v40M-8-20C-20-14-30 0-30 20M8-20C20-14 30 0 30 20" stroke="#F4EAD5" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-14-30C-70-40-80 40-50 60-24 72-12 40-14-30zM14-30C70-40 80 40 50 60 24 72 12 40 14-30z" fill="#E59A8A" stroke="#FFDCD2" stroke-width="3" opacity=".92"/>',
    gis: '<path d="M-30-60c0 30 10 40 40 44 40 6 50 40 20 64-30 22-80 10-70-30 6-26 0-40-10-50" fill="#D9A26B" stroke="#FFE7C7" stroke-width="5"/>',
    end: '<path d="M-60-10C-60-40-20-40-6-20h12C20-40 60-40 60-10 60 26 30 34 10 20h-20C-30 34-60 26-60-10z" fill="#9A6FC0" stroke="#EAD8F7" stroke-width="4"/>',
    bob: '<path d="M-10-60C-60-60-60 60-10 60 10 60 0 20 0 0S10-60-10-60z" fill="#B55A4A" stroke="#FFD1C6" stroke-width="4"/><path d="M20-60C70-60 70 60 20 60 0 60 10 20 10 0S0-60 20-60z" fill="#B55A4A" stroke="#FFD1C6" stroke-width="4" transform="translate(16 0)"/>',
    uro: '<path d="M-40-30C-40-70 40-70 40-30 44 10 20 40 0 40S-44 10-40-30z" fill="#D45E8C" stroke="#FFD9E6" stroke-width="4"/><path d="M0 40v26" stroke="#D45E8C" stroke-width="10"/>',
    enf: '<g fill="#3F7F5F" stroke="#9CE2C3" stroke-width="4"><rect x="-60" y="-26" width="70" height="30" rx="15"/><rect x="0" y="6" width="64" height="28" rx="14" transform="rotate(-20)"/><circle cx="-10" cy="-50" r="16"/></g><g stroke="#9CE2C3" stroke-width="2"><path d="M-60-12h-18M10-12h16M64 8l14-4"/></g>',
    onk: '<circle r="54" fill="#6B5A88" stroke="#C9B8E8" stroke-width="5"/><circle r="22" cx="8" cy="-4" fill="#3A2C4E"/><g fill="#C9B8E8"><circle cx="-30" cy="24" r="5"/><circle cx="28" cy="30" r="4"/><circle cx="-26" cy="-30" r="4"/></g>',
    acil: '<rect x="-56" y="-56" width="112" height="112" rx="22" fill="#E5544A"/><path d="M0-34v68M-34 0h68" stroke="#FFF" stroke-width="20"/>',
    der: '<path d="M-70-10q35-30 70 0t70 0v50h-140z" fill="#E7B98A" stroke="#FFE7C7" stroke-width="4"/><path d="M-70 20h140" stroke="#C96B5C" stroke-width="4"/><ellipse cx="0" cy="-40" rx="42" ry="22" fill="#FFF" stroke="#8A6A3E" stroke-width="4"/><circle cx="0" cy="-40" r="13" fill="#3B5C8C"/><circle cx="0" cy="-40" r="6" fill="#0D1838"/>'
  };
  /* gövde üzerindeki organ konumu (gövde silueti 960×540 içinde) */
  var KONUM = { kv: [500, 205], kan: [420, 300], ots: [480, 255], sss: [480, 78], agri: [445, 455], sol: [480, 195], gis: [505, 265], end: [480, 140], bob: [520, 290], uro: [480, 345], enf: [470, 200], onk: [490, 250], acil: [480, 230], der: [400, 270] };
  var GOVDE = '<g fill="#5A3324" stroke="#B98A6A" stroke-width="3" opacity=".9"><circle cx="480" cy="78" r="44"/><path d="M430 128h100q40 6 46 50l14 140q2 20-14 22l-24 2-8-110v300h-46l-8-180-8 180h-46V232l-8 110-24-2q-16-2-14-22l14-140q6-44 46-50z"/></g>';

  /* ---------------- oynatıcı ---------------- */
  var Oynatici = function (el, sahneler, ek) {
    ek = ek || {};
    var T = 0; sahneler.forEach(function (s) { s.bas = T; T += s.sure; });
    el.innerHTML = '<div class="fm"><div class="fm-ekran"><svg viewBox="0 0 960 540" role="img" aria-label="' + X(ek.ad || 'Animasyon') + '"><g class="fm-g"></g><g class="fm-ust"></g></svg>' +
      '<div class="fm-alt" aria-live="polite"></div><div class="fm-bol-ad"></div><button type="button" class="fm-buyuk" aria-label="Filmi oynat">▶</button></div>' +
      '<div class="fm-kont"><button type="button" class="fm-b" data-fm="oy" aria-label="Oynat">▶</button><button type="button" class="fm-b" data-fm="geri" aria-label="Önceki bölüm">⏮</button><button type="button" class="fm-b" data-fm="ileri" aria-label="Sonraki bölüm">⏭</button>' +
      '<div class="fm-cizgi"><input type="range" min="0" max="' + Math.round(T * 10) + '" value="0" aria-label="Film konumu"><div class="fm-bol">' +
      sahneler.map(function (s, i) { return '<button type="button" data-bolum="' + i + '" style="left:' + (s.bas / T * 100).toFixed(2) + '%;width:' + (s.sure / T * 100).toFixed(2) + '%" title="' + X(s.ad) + '"><span>' + X(s.ad) + '</span></button>'; }).join('') +
      '</div></div><button type="button" class="fm-b fm-hiz" data-fm="hiz" aria-label="Hız">1×</button></div></div>';
    var root = el.querySelector('.fm'), g = el.querySelector('.fm-g'), ust = el.querySelector('.fm-ust'), alt = el.querySelector('.fm-alt'), bolAd = el.querySelector('.fm-bol-ad');
    var cubuk = el.querySelector('input[type=range]'), oyB = el.querySelector('[data-fm="oy"]'), buyukB = el.querySelector('.fm-buyuk'), hizB = el.querySelector('[data-fm="hiz"]');
    var t = 0, oyn = false, hiz = 1, cur = -1, gun = null, son = 0, raf = 0, sonAlt = '';
    var ustG = ek.ust ? ek.ust(ust) : null;
    var kur = function (i) {
      cur = i; var s = sahneler[i]; g.innerHTML = ''; gun = s.kur(g) || function () {};
      hepsi(el, '.fm-bol button').forEach(function (b, j) { b.classList.toggle('on', j === i); b.classList.toggle('gecti', j < i); });
      bolAd.textContent = (i + 1) + '/' + sahneler.length + ' · ' + s.ad; bolAd.classList.remove('gor'); void bolAd.offsetWidth; bolAd.classList.add('gor');
    };
    var ciz = function () {
      var i = 0; while (i < sahneler.length - 1 && t >= sahneler[i].bas + sahneler[i].sure) i++;
      if (i !== cur) kur(i);
      var s = sahneler[i], p = cl((t - s.bas) / s.sure, 0, 1), y = s.sure * p, kalan = s.sure * (1 - p);
      g.setAttribute('opacity', (i === 0 ? 1 : cl(y / 0.45, 0, 1)) * (i === sahneler.length - 1 ? 1 : cl(kalan / 0.45, 0, 1)));
      gun(p, y);
      var a = typeof s.alt === 'function' ? s.alt(p) : s.alt;
      if (a !== sonAlt) { sonAlt = a; alt.innerHTML = a ? '<span>' + a + '</span>' : ''; }
      if (ustG) ustG(t / T, t);
      cubuk.value = Math.round(t * 10);
    };
    var dongu = function (ts) {
      if (!el.isConnected) { oyn = false; return; }
      var dt = son ? Math.min(0.1, (ts - son) / 1000) : 0; son = ts;
      if (oyn) { t += dt * hiz; if (t >= T) { t = T; dur(); root.classList.add('bitti'); buyukB.textContent = '↻'; buyukB.setAttribute('aria-label', 'Yeniden oynat'); } ciz(); }
      if (oyn) raf = requestAnimationFrame(dongu);
    };
    var oynat = function () { if (t >= T) t = 0; buyukB.textContent = '▶'; oyn = true; son = 0; root.classList.add('oynuyor'); root.classList.remove('dur', 'bitti'); oyB.textContent = '❚❚'; oyB.setAttribute('aria-label', 'Durdur'); cancelAnimationFrame(raf); raf = requestAnimationFrame(dongu); };
    var dur = function () { oyn = false; root.classList.remove('oynuyor'); root.classList.add('dur'); oyB.textContent = '▶'; oyB.setAttribute('aria-label', 'Oynat'); cancelAnimationFrame(raf); };
    var git = function (z) { t = cl(z, 0, T - 0.001); cur = -1; ciz(); };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fm],[data-bolum],.fm-buyuk'); if (!b) return;
      if (b.classList.contains('fm-buyuk')) { oynat(); return; }
      if (b.hasAttribute('data-bolum')) { git(sahneler[+b.getAttribute('data-bolum')].bas + 0.01); if (!oyn) oynat(); return; }
      var a = b.getAttribute('data-fm');
      if (a === 'oy') { if (oyn) dur(); else oynat(); }
      else if (a === 'hiz') { hiz = hiz === 1 ? 1.5 : hiz === 1.5 ? 0.75 : 1; b.textContent = String(hiz).replace('.', ',') + '×'; }
      else if (a === 'geri') git(sahneler[Math.max(0, cur - (t - sahneler[cur].bas < 1 ? 1 : 0))].bas + 0.01);
      else if (a === 'ileri') git(sahneler[Math.min(sahneler.length - 1, cur + 1)].bas + 0.01);
    });
    cubuk.addEventListener('input', function () { git(+cubuk.value / 10); });
    el.querySelector('.fm-ekran').addEventListener('click', function (e) { if (!e.target.closest('button,a')) { if (oyn) dur(); else oynat(); } });
    el.addEventListener('keydown', function (e) { if (e.key === ' ' && !e.target.closest('input')) { e.preventDefault(); if (oyn) dur(); else oynat(); } });
    root.classList.add('dur'); git(0);
    if (ek.otomatik) setTimeout(function () { if (el.isConnected) oynat(); }, 350);
    return { oynat: oynat, dur: dur, git: git, sure: T, yokEt: function () { dur(); } };
  };

  /* ---------------- veri okuma ---------------- */
  var bilgi = function (d, s, sis) {
    var met = d.pk.met || '', ati = d.pk.ati || '';
    var cyp = (met.match(/CYP\s?[0-9A-Z]+/g) || []).slice(0, 2).join(', ');
    return {
      renk: sis.renk, ad: d.ad.replace(/\s*\(.*?\)/g, ''),
      biyo: s.tip === 'antikor' || /proteoliz/.test(met),
      onilac: /ön ilaç|aktifle|→|aktif metabolit/i.test(met),
      ilkGecis: /yüksek ilk geçiş/i.test(met) ? 0.65 : /metabolize olmaz|az metabolize|metabolize olmaz/i.test(met) ? 0.06 : 0.3,
      degismez: /metabolize olmaz|az metabolize/i.test(met),
      cyp: cyp, met: met, ati: ati, t12: d.pk.t12 || '',
      atilim: /böbrek/.test(ati) ? 'bobrek' : /safra|feçes/.test(ati) ? 'safra' : /akciğer/.test(ati) ? 'akciger' : 'bobrek'
    };
  };

  /* ---------------- yolculuk sahneleri ---------------- */
  var S = {};
  /* 1. ağızdan: yutma */
  S.yut = function (b, d) {
    return { ad: 'Yutma', sure: 5, alt: function (p) { return p < 0.55 ? X(b.ad) + ' ağızdan alınır; tablet bir yudum suyla yutulur.' : 'Yemek borusundan kayarak birkaç saniyede mideye iner.'; },
      kur: function (g) {
        g.innerHTML = zemin('#3B2117', '#140906') + '<path d="M40 20C150 0 250 50 250 120L272 158Q276 166 262 168L254 170Q262 180 252 184L254 196Q256 212 236 214L206 216Q196 240 200 300H60L54 220Q20 160 40 20z" fill="#5A3324" stroke="#B98A6A" stroke-width="4"/><circle cx="196" cy="110" r="7" fill="#2A1C12"/><path d="M232 186Q244 190 254 186" stroke="#2A1C12" stroke-width="3" fill="none"/>' +
          '<path id="fm-ozo" d="M246 188C200 196 186 236 196 296S300 392 520 395" stroke="#C96B5C" stroke-width="34" fill="none" stroke-linecap="round" opacity=".9"/>' +
          '<path d="M520 330C640 300 760 360 740 440 720 500 560 500 500 450 470 420 490 360 520 330z" fill="#D9A26B" stroke="#FFE7C7" stroke-width="5"/>' +
          etiket(300, 190, 'ağız', '#F4EAD5', 16, 'start') + etiket(250, 330, 'yemek borusu', '#FFD9CF', 15, 'end') + etiket(780, 330, 'mide', '#FFE7C7', 17, 'start') +
          '<g class="tab"><rect x="-20" y="-11" width="40" height="22" rx="11" fill="#FFF7E6" stroke="' + b.renk + '" stroke-width="4"/><path d="M0-11v22" stroke="' + b.renk + '" stroke-width="3"/></g>' +
          '<g class="su"><circle r="6" fill="#9CC0FF"/><circle r="4" cx="12" cy="-6" fill="#9CC0FF"/></g>';
        var yol = g.querySelector('#fm-ozo'), tab = g.querySelector('.tab'), su = g.querySelector('.su');
        return function (p) { var f = ez(ar(p, 0.15, 0.85)), q = yolda(yol, f); var s = f < 1 ? 1 : 1; tasi(tab, q.x, q.y + (p > 0.85 ? (p - 0.85) * 120 : 0), s); var q2 = yolda(yol, cl(f - 0.06, 0, 1)); tasi(su, q2.x, q2.y, 1, f > 0.02 ? 1 - f : 0); };
      } };
  };
  /* 2. mide: çözünme */
  S.mide = function (b) {
    return { ad: 'Çözünme', sure: 6, alt: function (p) { return p < 0.5 ? 'Midede tablet dağılır; ilaç mide sıvısında çözünür. Ancak çözünen ilaç emilebilir.' : 'Mide boşaldıkça çözünmüş moleküller ince bağırsağa geçer.' + (/aç karn/i.test(b.dik || '') ? '' : ''); },
      kur: function (g) {
        var r = rs(3), m = '', k = '';
        for (var i = 0; i < 26; i++) m += mol(b.renk, 7, ' data-a="' + (r() * 6.28).toFixed(2) + '" data-r="' + (60 + r() * 150).toFixed(0) + '"');
        for (var j = 0; j < 14; j++) k += '<circle class="kab" cx="' + (180 + r() * 600).toFixed(0) + '" cy="480" r="' + (3 + r() * 6).toFixed(1) + '" fill="none" stroke="#FFE7C7" stroke-width="2" data-h="' + (r()).toFixed(2) + '"/>';
        g.innerHTML = zemin('#5A3A1F', '#1A0F07') + '<path d="M0 90Q120 40 240 90T480 90T720 90T960 90V0H0zM0 470Q120 520 240 470T480 470T720 470T960 470V540H0z" fill="#B98A5A" opacity=".55"/>' + k +
          '<path d="M900 230h60v80h-60z" fill="#7A3B20"/>' + etiket(880, 220, 'pilor → bağırsak', '#FFE7C7', 14, 'end') +
          '<g class="tab"><rect x="-40" y="-22" width="80" height="44" rx="22" fill="#FFF7E6" stroke="' + b.renk + '" stroke-width="6"/></g>' + m + etiket(130, 130, 'mide asidi', '#FFE7C7', 15);
        var tab = g.querySelector('.tab'), M = hepsi(g, '.mol'), K = hepsi(g, '.kab');
        return function (p) {
          var c = ar(p, 0.08, 0.5); tasi(tab, 480, 270, 1 - c * 0.85, 1 - c);
          M.forEach(function (e, i) { var a = +e.getAttribute('data-a'), rr = +e.getAttribute('data-r') * ez(c), x = 480 + Math.cos(a + p) * rr, y = 270 + Math.sin(a + p) * rr * 0.6, f = ar(p, 0.6 + i * 0.01, 0.98); tasi(e, lr(x, 930, ez(f)), lr(y, 270, ez(f)), 1, c * (1 - ar(p, 0.95, 1))); });
          K.forEach(function (e) { var h = (+e.getAttribute('data-h') + p * 2) % 1; e.setAttribute('transform', 'translate(0 ' + (-h * 380).toFixed(0) + ')'); e.setAttribute('opacity', (1 - h).toFixed(2)); });
        };
      } };
  };
  /* 3. ince bağırsak: emilim */
  S.bagirsak = function (b) {
    return { ad: 'Emilim', sure: 7, alt: function (p) { return p < 0.45 ? 'İnce bağırsağın parmak gibi villusları emilim yüzeyini bir tenis kortu kadar büyütür.' : p < 0.75 ? 'Moleküller bağırsak duvarını geçip villusların içindeki kılcal damarlara girer.' : 'Bu kan önce kapı (portal) veniyle doğrudan karaciğere gider.'; },
      kur: function (g) {
        var v = '', m = '', r = rs(7);
        for (var x = 70; x < 900; x += 110) v += '<path d="M' + (x - 34) + ' 470V300q0-50 34-50t34 50v170" fill="#E59A8A" stroke="#FFDCD2" stroke-width="3"/><path d="M' + (x - 12) + ' 470V300q0-26 12-26t12 26v170" stroke="#C9483B" stroke-width="5" fill="none"/>';
        for (var i = 0; i < 24; i++) m += mol(b.renk, 7, ' data-v="' + (70 + 110 * Math.floor(r() * 8)) + '" data-x="' + (-40 - r() * 260).toFixed(0) + '" data-y="' + (70 + r() * 140).toFixed(0) + '" data-g="' + (r() * 0.25).toFixed(2) + '"');
        g.innerHTML = zemin('#4A2A1A', '#170A07') + '<rect y="470" width="960" height="70" fill="#7E1F17"/><path d="M0 505H960" stroke="#C9483B" stroke-width="18"/>' + v + m +
          etiket(110, 60, 'bağırsak boşluğu', '#FFE7C7', 15, 'start') + etiket(160, 236, 'villus', '#FFDCD2', 15) + etiket(940, 530, 'kapı veni → karaciğer', '#FFD9CF', 15, 'end');
        var M = hepsi(g, '.mol');
        return function (p) {
          M.forEach(function (e) {
            var g0 = +e.getAttribute('data-g'), vx = +e.getAttribute('data-v'), x0 = +e.getAttribute('data-x'), y0 = +e.getAttribute('data-y'), q = ar(p, g0, g0 + 0.75), x, y;
            if (q < 0.45) { var a = ez(q / 0.45); x = lr(x0, vx, a); y = lr(y0, 240, a); }
            else if (q < 0.7) { var c = ez((q - 0.45) / 0.25); x = vx; y = lr(240, 500, c); }
            else { var f = ez((q - 0.7) / 0.3); x = lr(vx, 1000, f); y = 505; }
            tasi(e, x, y, q > 0.45 ? 0.85 : 1, q > 0 ? 1 : 0);
          });
        };
      } };
  };
  /* 4. karaciğer: metabolizma / ilk geçiş / ön ilaç aktivasyonu / proteoliz */
  S.karaciger = function (b, d, ilk) {
    var kes = ilk ? b.ilkGecis : Math.max(0.2, b.ilkGecis);
    var bas = b.biyo ? 'Protein yapılı ilaçlar karaciğer enzimiyle değil, vücuttaki proteazlarla amino asitlerine parçalanır (proteoliz).'
      : b.onilac ? 'Ön ilaç: karaciğer enzimleri molekülü değiştirerek aktif hâle getirir.'
      : b.degismez ? 'Bu ilaç karaciğerde pek değişmez; çoğu olduğu gibi dolaşıma geçer.'
      : 'Karaciğer hücrelerindeki ' + (b.cyp || 'enzimler') + ' molekülleri keserek suda çözünür metabolitlere dönüştürür.';
    var ilkM = ilk && !b.biyo ? (kes > 0.5 ? ' İlk geçiş etkisi büyük: ağızdan alınan dozun önemli kısmı daha dolaşıma girmeden yıkılır.' : kes < 0.1 ? '' : ' Ağızdan alınanda bu “ilk geçiş” dolaşıma ulaşan miktarı azaltır.') : '';
    return { ad: b.biyo ? 'Proteoliz' : 'Karaciğer', sure: 7, alt: function (p) { return p < 0.55 ? bas : X(b.met ? 'Kartta: ' + b.met + '.' : '') + ilkM; },
      kur: function (g) {
        var m = '', r = rs(11);
        for (var i = 0; i < 18; i++) m += '<g class="kc" data-g="' + (i / 18 * 0.55).toFixed(2) + '" data-k="' + (r() < kes ? 1 : 0) + '" data-y="' + (200 + r() * 140).toFixed(0) + '">' + mol(b.renk, 9) + '<g class="par" opacity="0"><circle cx="-6" r="4.5" fill="' + b.renk + '"/><circle cx="7" cy="3" r="3.5" fill="#F2D27A"/></g></g>';
        var enz = b.biyo ? '<g class="enz" transform="translate(470 270)"><circle r="46" fill="#9A6FC0" stroke="#EAD8F7" stroke-width="4"/>' + etiket(0, 6, 'proteaz', '#FFF', 15) + '</g>'
          : '<g class="enz" transform="translate(470 270)"><path d="M0 0L-60-30A66 66 0 1 1-60 30Z" fill="#7FB3A4" stroke="#D6EFE6" stroke-width="4"/>' + etiket(22, 6, b.cyp ? b.cyp.split(',')[0] : 'enzim', '#0D2A22', 16) + '</g>';
        g.innerHTML = zemin('#4A2016', '#160806') + '<path d="M60 160C120 60 420 40 700 80 860 100 900 200 820 300 700 440 300 470 140 400 40 350 20 240 60 160z" fill="#8E3B2A" stroke="#E5967A" stroke-width="5" opacity=".75"/>' +
          '<g fill="#A9503B" stroke="#E5967A" stroke-width="2" opacity=".8"><path d="M300 150l60-30 60 30v60l-60 30-60-30z"/><path d="M560 150l60-30 60 30v60l-60 30-60-30z"/><path d="M300 330l60-30 60 30v60l-60 30-60-30z"/><path d="M560 330l60-30 60 30v60l-60 30-60-30z"/></g>' +
          enz + m + etiket(110, 120, 'karaciğer', '#FFD9CF', 18, 'start') + etiket(900, 250, 'dolaşıma →', '#FFE7C7', 15, 'end') + etiket(470, 470, b.onilac ? 'aktifleşme' : b.biyo ? 'amino asitler' : 'metabolit → safra / böbrek', '#F2D27A', 15);
        var K = hepsi(g, '.kc'), E = g.querySelector('.enz');
        return function (p) {
          E.setAttribute('transform', 'translate(470 270) rotate(' + (Math.sin(p * 30) * 6).toFixed(1) + ')');
          K.forEach(function (e) {
            var g0 = +e.getAttribute('data-g'), q = ar(p, g0, g0 + 0.42), k = e.getAttribute('data-k') === '1', y0 = +e.getAttribute('data-y'), m0 = e.querySelector('.mol'), pa = e.querySelector('.par');
            if (q < 0.5) { tasi(e, lr(-20, 470, ez(q / 0.5)), lr(y0, 270, ez(q / 0.5)), 1, q > 0 ? 1 : 0); m0.setAttribute('opacity', 1); pa.setAttribute('opacity', 0); m0.removeAttribute('transform'); return; }
            var f = ez((q - 0.5) / 0.5);
            if (k && !b.onilac) { tasi(e, 470 + f * 40, 270 + f * 190, 1, 1 - ar(q, 0.9, 1)); m0.setAttribute('opacity', 0); pa.setAttribute('opacity', 1); }
            else { tasi(e, lr(470, 980, f), lr(270, y0, f), 1, 1); if (k && b.onilac) { m0.setAttribute('transform', 'scale(1.4)'); m0.querySelector('polygon').setAttribute('fill', '#FFD27A'); } }
          });
        };
      } };
  };
  /* 5. dolaşım */
  S.dolasim = function (b, d, not) {
    return { ad: 'Dağılım', sure: 7, alt: function (p) { return p < 0.4 ? (not || 'Kalp ilacı bütün vücuda pompalar.') : p < 0.75 ? 'Moleküllerin bir kısmı albümin gibi plazma proteinlerine bağlanır; yalnızca serbest kısım dokuya geçip etki eder.' : 'Kan akımı fazla olan organlara (beyin, böbrek, karaciğer) ilaç daha hızlı ulaşır.'; },
      kur: function (g) {
        var r = rs(5), m = '', k = '';
        for (var i = 0; i < 16; i++) k += '<ellipse class="ery" rx="13" ry="8" fill="#D9483B" stroke="#FF9C8C" stroke-width="2" data-f="' + r().toFixed(3) + '"/>';
        for (var j = 0; j < 14; j++) m += mol(b.renk, 7, ' data-f="' + r().toFixed(3) + '"');
        g.innerHTML = zemin('#3A1210', '#120505') + '<path id="fm-dol" d="M480 90C780 90 860 230 860 290S780 470 480 470 100 410 100 290 180 90 480 90z" fill="none" stroke="#7E1F17" stroke-width="44"/>' +
          '<g class="alb"><ellipse rx="30" ry="18" fill="#F2D27A" stroke="#FFF2C7" stroke-width="2"/>' + mol(b.renk, 7).replace('<g class="mol"', '<g transform="translate(18 -12)"') + etiket(0, 38, 'albümin', '#FFF2C7', 13) + '</g>' +
          k + m + '<g class="kalp" transform="translate(480 290)">' + ORGAN.kv + '</g>' + etiket(480, 390, 'kalp', '#FFD9CF', 16);
        var yol = g.querySelector('#fm-dol'), E = hepsi(g, '.ery'), M = hepsi(g, '.mol').filter(function (e) { return e.hasAttribute('data-f'); }), A = g.querySelector('.alb'), H = g.querySelector('.kalp');
        return function (p, y) {
          var at = 1 + 0.08 * Math.max(0, Math.sin(y * 7.5)); H.setAttribute('transform', 'translate(480 290) scale(' + at.toFixed(3) + ')');
          E.forEach(function (e) { var q = yolda(yol, (+e.getAttribute('data-f') + p * 0.9) % 1); e.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')'); });
          M.forEach(function (e) { var q = yolda(yol, (+e.getAttribute('data-f') + p * 1.1) % 1); tasi(e, q.x, q.y + 8, 1, 1); });
          var qa = yolda(yol, (0.3 + p * 0.6) % 1); tasi(A, qa.x, qa.y, 1, ar(p, 0.3, 0.42));
        };
      } };
  };
  /* 6. hedef organ */
  S.hedef = function (b, d, s, sis, lokal) {
    return { ad: 'Hedef', sure: 6, alt: function (p) { return p < 0.5 ? (lokal ? 'İlaç uygulandığı yerde etki eder: ' : 'Serbest moleküller hedefe ulaşır: ') + X(s.hedef) + '.' : 'Sonuç: ' + X(s.sonuc) + '.'; },
      kur: function (g) {
        var r = rs(9), m = '';
        for (var i = 0; i < 20; i++) { var a = r() * 6.28; m += mol(b.renk, 8, ' data-x="' + (480 + Math.cos(a) * 560).toFixed(0) + '" data-y="' + (270 + Math.sin(a) * 360).toFixed(0) + '" data-a="' + a.toFixed(2) + '"'); }
        g.innerHTML = zemin('#2B1A2E', '#0C070F') + '<circle class="hale" cx="480" cy="250" r="140" fill="' + sis.renk + '" opacity="0"/><g class="org" transform="translate(480 250) scale(1.6)">' + (ORGAN[sis.id] || ORGAN.acil) + '</g>' + m + etiket(480, 450, sis.ad, '#F4EAD5', 18);
        var M = hepsi(g, '.mol'), H = g.querySelector('.hale'), O = g.querySelector('.org');
        return function (p, y) {
          M.forEach(function (e, i) { var a = +e.getAttribute('data-a'), q = ez(ar(p, i * 0.015, 0.55 + i * 0.015)), x = lr(+e.getAttribute('data-x'), 480 + Math.cos(a) * 95, q), yy = lr(+e.getAttribute('data-y'), 250 + Math.sin(a) * 80, q); tasi(e, x, yy, 1, 1); });
          var v = ar(p, 0.5, 0.7); H.setAttribute('opacity', (v * (0.25 + 0.12 * Math.sin(y * 5))).toFixed(2)); H.setAttribute('r', (140 + v * 30).toFixed(0));
          O.setAttribute('transform', 'translate(480 250) scale(' + (1.6 + v * 0.15 + 0.03 * Math.sin(y * 5) * v).toFixed(3) + ')');
        };
      } };
  };
  /* 7. atılım */
  S.atilim = function (b) {
    var t12 = b.t12 ? 'Yarı ömür ' + X(b.t12) + ': her yarı ömürde kandaki miktar yarıya iner; 4–5 yarı ömürde ilaç büyük ölçüde vücuttan temizlenir.' : 'Her yarı ömürde kandaki miktar yarıya iner; 4–5 yarı ömürde ilaç büyük ölçüde temizlenir.';
    var ad = { bobrek: 'Böbrekte süzülür ve idrarla atılır. Böbrek yetmezliğinde birikebilir; doz ayarı bu yüzden gerekir.', safra: 'Safrayla bağırsağa, oradan dışkıyla atılır. Bir kısmı bağırsaktan geri emilip karaciğere dönebilir (enterohepatik dolaşım).', akciger: 'Akciğerden solukla atılır.' }[b.atilim];
    return { ad: 'Atılım', sure: 8, alt: function (p) { return p < 0.5 ? (b.ati ? 'Kartta: ' + X(b.ati) + '. ' : '') + ad : t12; },
      kur: function (g) {
        var r = rs(13), m = '', sahne;
        for (var i = 0; i < 18; i++) m += mol(b.renk, 7, ' data-g="' + (i / 18 * 0.7).toFixed(2) + '" data-o="' + (r() * 30 - 15).toFixed(0) + '"');
        if (b.atilim === 'bobrek') sahne = '<path id="fm-at" d="M60 150C160 150 200 140 240 170 290 210 330 200 360 180 420 140 470 160 480 220 490 300 380 300 400 360 420 420 560 420 600 360 640 300 700 300 720 360V470" fill="none" stroke="#E59A8A" stroke-width="26" stroke-linecap="round" opacity=".85"/>' +
          '<circle cx="250" cy="175" r="58" fill="none" stroke="#FFDCD2" stroke-width="5"/><g stroke="#C9483B" stroke-width="8" fill="none"><path d="M220 170c10-30 40-30 50 0s-40 30-30 0"/></g>' + etiket(250, 100, 'glomerül (süzgeç)', '#FFDCD2', 15) + etiket(560, 460, 'tübül', '#FFDCD2', 15) + etiket(720, 520, 'idrar', '#F2D27A', 16) + '<path d="M690 470q30 40 60 0z" fill="#F2D27A" opacity=".7"/>';
        else if (b.atilim === 'safra') sahne = '<path d="M60 120C140 60 360 60 420 120 460 170 380 220 300 210 200 200 80 200 60 120z" fill="#8E3B2A" opacity=".8"/><ellipse cx="430" cy="250" rx="36" ry="24" fill="#5E8C3A"/>' +
          '<path id="fm-at" d="M300 160C360 180 400 220 430 250S470 330 520 340 620 360 700 330 820 360 860 420 900 470 930 500" fill="none" stroke="#B9821F" stroke-width="22" stroke-linecap="round"/>' + etiket(330, 150, 'karaciğer', '#FFD9CF', 15) + etiket(430, 300, 'safra kesesi', '#CBE6B4', 14) + etiket(760, 460, 'bağırsak → dışkı', '#FFE7C7', 15);
        else sahne = '<path d="M440 60v120M520 60v120" stroke="#F4EAD5" stroke-width="10"/><g transform="translate(480 300) scale(2.4)">' + ORGAN.sol + '</g><path id="fm-at" d="M480 330C480 260 480 200 480 140S480 40 480-40" fill="none" stroke="#9CC0FF" stroke-width="4" stroke-dasharray="6 8"/>' + etiket(600, 80, 'soluk', '#9CC0FF', 16);
        g.innerHTML = zemin('#2E1A12', '#100806') + sahne + m + '<g class="sayac"><rect x="20" y="44" width="250" height="86" rx="14" fill="rgba(0,0,0,.5)"/>' + etiket(40, 76, 'kandaki ilaç', '#C9B48A', 14, 'start') + '<text class="yuz" x="40" y="116" fill="#F4EAD5" font-size="34" font-weight="800" font-family="JetBrains Mono,monospace">%100</text><text class="yo" x="250" y="116" fill="#E2C27A" font-size="15" font-weight="700" text-anchor="end" font-family="JetBrains Mono,monospace"></text></g>';
        var yol = g.querySelector('#fm-at'), M = hepsi(g, '.mol'), Y = g.querySelector('.yuz'), YO = g.querySelector('.yo');
        return function (p) {
          M.forEach(function (e) { var g0 = +e.getAttribute('data-g'), q = ar(p, g0, g0 + 0.3), pt = yolda(yol, ez(q)); tasi(e, pt.x + (+e.getAttribute('data-o')) * (1 - q), pt.y, 1, q > 0 && q < 1 ? 1 : 0); });
          var n = Math.floor(cl(p * 5.5, 0, 5)); Y.textContent = '%' + (n >= 5 ? '≈3' : Math.round(100 / Math.pow(2, n))); YO.textContent = n ? n + '× t½' : '';
        };
      } };
  };
  /* giriş sahneleri (ağız dışı yollar) */
  S.iv = function (b) {
    return { ad: 'Damar içi', sure: 6, alt: function (p) { return p < 0.5 ? 'İlaç doğrudan toplardamara verilir.' : 'Emilim basamağı yoktur: biyoyararlanım %100, etki saniyeler-dakikalar içinde başlar. Hata da aynı hızla yansır; bu yüzden hız ve seyreltme önemlidir.'; },
      kur: function (g) {
        var m = ''; for (var i = 0; i < 20; i++) m += mol(b.renk, 7, ' data-g="' + (i / 20 * 0.4).toFixed(2) + '" data-o="' + ((i % 5) * 6 - 12) + '"');
        g.innerHTML = zemin('#3B2117', '#140906') + '<path d="M0 330C200 300 400 340 960 300v110C400 450 200 420 0 450z" fill="#E7B98A"/><path id="fm-ven" d="M60 385C300 365 520 390 960 355" stroke="#5A6BB0" stroke-width="30" fill="none" stroke-linecap="round"/>' +
          '<g class="enj"><rect x="-210" y="-22" width="170" height="44" rx="6" fill="#EAF6FF" stroke="#9CC0FF" stroke-width="3"/><rect class="pis" x="-196" y="-16" width="120" height="32" fill="' + b.renk + '" opacity=".7"/><rect class="pk" x="-262" y="-8" width="60" height="16" fill="#C9D1DC"/><path d="M-40 0H30" stroke="#C9D1DC" stroke-width="5"/></g>' + m + etiket(820, 300, 'toplardamar', '#C8D2FF', 15);
        var E = g.querySelector('.enj'), P = g.querySelector('.pis'), K = g.querySelector('.pk'), yol = g.querySelector('#fm-ven'), M = hepsi(g, '.mol');
        return function (p) {
          var a = ez(ar(p, 0, 0.25)); E.setAttribute('transform', 'translate(' + lr(130, 250, a) + ' ' + lr(240, 360, a) + ') rotate(18)');
          var it = ar(p, 0.25, 0.6); P.setAttribute('width', (120 * (1 - it)).toFixed(0)); K.setAttribute('x', (-262 + 120 * it).toFixed(0));
          M.forEach(function (e) { var g0 = 0.25 + +e.getAttribute('data-g'), q = ar(p, g0, g0 + 0.45), pt = yolda(yol, 0.27 + q * 0.73); tasi(e, pt.x, pt.y + (+e.getAttribute('data-o')), 1, q > 0 ? 1 : 0); });
        };
      } };
  };
  S.depo = function (b, d, kas) {
    return { ad: kas ? 'Kas içi' : 'Deri altı', sure: 7, alt: function (p) { return p < 0.45 ? 'İğne ' + (kas ? 'kas dokusuna' : 'deri altındaki yağ dokusuna') + ' girer; ilaç orada küçük bir depo oluşturur.' : 'Depodan kılcal damarlara yavaş yavaş geçer: etki ağızdan alınana göre öngörülebilir, damar içine göre yavaş ve uzundur.'; },
      kur: function (g) {
        var m = '', r = rs(17); for (var i = 0; i < 20; i++) m += mol(b.renk, 7, ' data-g="' + (0.35 + r() * 0.5).toFixed(2) + '" data-a="' + (r() * 6.28).toFixed(2) + '" data-c="' + Math.floor(r() * 3) + '"');
        var dy = kas ? 360 : 230;
        g.innerHTML = zemin('#3B2117', '#140906') + '<rect y="80" width="960" height="60" fill="#E7B98A"/><rect y="140" width="960" height="150" fill="#F2D27A" opacity=".55"/><rect y="290" width="960" height="200" fill="#B55A4A"/>' +
          '<g stroke="#C9483B" stroke-width="7" fill="none"><path d="M0 200C200 220 300 180 960 210"/><path d="M0 420C300 400 600 440 960 410"/><path d="M200 470C260 300 700 300 760 470"/></g>' +
          etiket(20, 115, 'deri', '#5A3324', 15, 'start') + etiket(20, 175, 'yağ dokusu', '#5A3324', 15, 'start') + etiket(20, 330, 'kas', '#FFDCD2', 15, 'start') +
          '<g class="ig"><path d="M0 0V-240" stroke="#C9D1DC" stroke-width="5"/><rect x="-20" y="-330" width="40" height="100" rx="6" fill="#EAF6FF" stroke="#9CC0FF" stroke-width="3"/></g><ellipse class="dep" cx="480" cy="' + dy + '" rx="70" ry="38" fill="' + b.renk + '" opacity="0"/>' + m;
        var I = g.querySelector('.ig'), Dp = g.querySelector('.dep'), M = hepsi(g, '.mol'), hed = [[300, 205], [700, 205], [480, 425]];
        return function (p) {
          var a = ez(ar(p, 0, 0.22)) - ez(ar(p, 0.32, 0.42)); I.setAttribute('transform', 'translate(480 ' + lr(-40, dy, a).toFixed(0) + ')'); I.setAttribute('opacity', p < 0.42 ? 1 : 0);
          var dv = ar(p, 0.2, 0.3) * (1 - ar(p, 0.4, 1) * 0.75); Dp.setAttribute('opacity', (dv * 0.75).toFixed(2)); Dp.setAttribute('rx', (30 + 40 * dv).toFixed(0));
          M.forEach(function (e) { var q = ar(p, +e.getAttribute('data-g'), +e.getAttribute('data-g') + 0.22), h = hed[+e.getAttribute('data-c') % (kas ? 3 : 2)], a2 = +e.getAttribute('data-a'); tasi(e, lr(480 + Math.cos(a2) * 30, h[0] + Math.cos(a2) * 40, ez(q)), lr(dy + Math.sin(a2) * 20, h[1], ez(q)), 1, q > 0 ? 1 : 0); });
        };
      } };
  };
  S.inh = function (b) {
    return { ad: 'İnhalasyon', sure: 7, alt: function (p) { return p < 0.4 ? 'İnhalerden çıkan ince damlacıklar derin bir nefesle soluk borusuna çekilir.' : p < 0.75 ? 'Partiküller bronşların duvarına yapışır ve ilaç tam hedefte, düşük dozla etki eder.' : 'Yutulan kısım ve akciğerden emilen az miktar dolaşıma geçer; sistemik yan etki bu yüzden azdır. Ağız çalkalamak ağızda kalan ilacı temizler.'; },
      kur: function (g) {
        var dal = ['M480 90V230', 'M480 230C440 260 380 280 330 330', 'M480 230C520 260 580 280 630 330', 'M330 330C300 360 260 380 230 430', 'M330 330C350 370 360 400 370 450', 'M630 330C610 370 600 400 590 450', 'M630 330C660 360 700 380 730 430'];
        var m = '', r = rs(23); for (var i = 0; i < 26; i++) m += mol(b.renk, 5, ' data-g="' + (r() * 0.35).toFixed(2) + '" data-d="' + (3 + Math.floor(r() * 4)) + '" data-s="' + (0.5 + r() * 0.5).toFixed(2) + '"');
        g.innerHTML = zemin('#1E2A33', '#0A0F14') + '<g transform="translate(480 300) scale(3.4)" opacity=".35">' + ORGAN.sol + '</g>' + dal.map(function (d, i) { return '<path id="fm-b' + i + '" d="' + d + '" stroke="#F4EAD5" stroke-width="' + (i ? 16 : 24) + '" fill="none" stroke-linecap="round" opacity=".8"/>'; }).join('') +
          '<g class="inh" transform="translate(480 40)"><rect x="-26" y="-30" width="52" height="44" rx="10" fill="#3B7DD8"/><rect x="-16" y="-58" width="32" height="34" rx="6" fill="#9CC0FF"/></g>' + m + etiket(560, 160, 'soluk borusu', '#F4EAD5', 15, 'start') + etiket(760, 470, 'bronşlar', '#F4EAD5', 15);
        var B = dal.map(function (d, i) { return g.querySelector('#fm-b' + i); }), M = hepsi(g, '.mol');
        return function (p) {
          M.forEach(function (e) {
            var q = ar(p, +e.getAttribute('data-g'), +e.getAttribute('data-g') + 0.55), dd = +e.getAttribute('data-d'), s = +e.getAttribute('data-s'), ust = dd <= 4 ? 1 : 2, pt;
            if (q < 0.35) pt = yolda(B[0], q / 0.35); else if (q < 0.65) pt = yolda(B[ust], (q - 0.35) / 0.3); else pt = yolda(B[dd], ((q - 0.65) / 0.35) * s);
            tasi(e, pt.x, pt.y, 1, q > 0 ? 1 : 0);
          });
        };
      } };
  };
  S.sl = function (b) {
    return { ad: 'Dil altı', sure: 6, alt: function (p) { return p < 0.5 ? 'Tablet dilin altında erir; buradaki ince mukoza ve zengin damar ağı hızlı emilim sağlar.' : 'Kan doğrudan kalbe döner: karaciğerin ilk geçişi atlanır, etki dakikalar içinde başlar.'; },
      kur: function (g) {
        var m = '', r = rs(29); for (var i = 0; i < 18; i++) m += mol(b.renk, 6, ' data-g="' + (0.2 + r() * 0.4).toFixed(2) + '" data-a="' + (r() * 3.14).toFixed(2) + '"');
        g.innerHTML = zemin('#3B1A1A', '#140707') + '<path d="M140 120C300 60 700 60 840 140 900 200 860 330 760 360 600 400 360 400 220 360 100 330 60 200 140 120z" fill="#6E2A2A"/>' +
          '<path d="M220 250C320 180 640 180 760 250 700 330 300 330 220 250z" fill="#D9737A" stroke="#FFC2C2" stroke-width="4"/><g stroke="#5A6BB0" stroke-width="10" fill="none"><path d="M360 330C380 380 400 430 480 470"/><path d="M600 330C580 380 560 430 480 470V540"/></g>' +
          '<rect class="tab" x="455" y="320" width="50" height="22" rx="11" fill="#FFF7E6" stroke="' + b.renk + '" stroke-width="4"/>' + m + etiket(480, 240, 'dil', '#FFF', 18) + etiket(560, 520, 'kalbe', '#C8D2FF', 15, 'start');
        var T = g.querySelector('.tab'), M = hepsi(g, '.mol');
        return function (p) {
          var c = ar(p, 0.1, 0.6); T.setAttribute('opacity', (1 - c).toFixed(2));
          M.forEach(function (e) { var q = ar(p, +e.getAttribute('data-g'), +e.getAttribute('data-g') + 0.4), a = +e.getAttribute('data-a'); var x0 = 480 + Math.cos(a) * 40, y0 = 332 + Math.sin(a) * 10; tasi(e, q < 0.5 ? lr(x0, 480 + (a > 1.57 ? -100 : 100), q * 2) : lr(480 + (a > 1.57 ? -100 : 100), 480, (q - 0.5) * 2), q < 0.5 ? lr(y0, 380, q * 2) : lr(380, 560, (q - 0.5) * 2), 1, q > 0 ? 1 : 0); });
        };
      } };
  };
  S.td = function (b) {
    return { ad: 'Transdermal bant', sure: 7, alt: function (p) { return p < 0.5 ? 'Banttaki rezervuardan ilaç deriye sabit hızla geçer.' : 'Deri altındaki kılcallardan saatler, günler boyu düzenli emilir; karaciğer ilk geçişi atlanır ve kan düzeyi dalgalanmaz.'; },
      kur: function (g) {
        var m = '', r = rs(31); for (var i = 0; i < 22; i++) m += mol(b.renk, 6, ' data-g="' + (r() * 0.8).toFixed(2) + '" data-x="' + (330 + r() * 300).toFixed(0) + '"');
        g.innerHTML = zemin('#3B2117', '#140906') + '<rect y="170" width="960" height="40" fill="#C9A06B"/><rect y="210" width="960" height="140" fill="#E7B98A"/><rect y="350" width="960" height="190" fill="#F2D27A" opacity=".5"/><path d="M0 330C300 310 600 350 960 320" stroke="#C9483B" stroke-width="12" fill="none"/>' +
          '<rect x="300" y="110" width="360" height="62" rx="16" fill="#EAF6FF" stroke="#9CC0FF" stroke-width="3"/><rect class="rez" x="316" y="122" width="328" height="38" rx="8" fill="' + b.renk + '" opacity=".75"/>' + m +
          etiket(680, 100, 'bant', '#EAF6FF', 15, 'start') + etiket(20, 196, 'boynuz tabaka', '#5A3324', 14, 'start') + etiket(20, 300, 'deri', '#5A3324', 14, 'start') + etiket(900, 312, 'kılcal', '#FFD9CF', 14, 'end');
        var R = g.querySelector('.rez'), M = hepsi(g, '.mol');
        return function (p) { R.setAttribute('width', (328 * (1 - p * 0.6)).toFixed(0)); M.forEach(function (e) { var q = ar(p, +e.getAttribute('data-g') * 0.7, +e.getAttribute('data-g') * 0.7 + 0.3), x = +e.getAttribute('data-x'); tasi(e, x + Math.sin(q * 6) * 8, lr(150, 330, ez(q)), 1, q > 0 && q < 1 ? 1 : 0); }); };
      } };
  };
  S.rek = function (b) {
    return { ad: 'Rektal', sure: 6, alt: function (p) { return p < 0.5 ? 'Fitil rektumda erir; kusan ya da yutamayan hastada iyi bir yoldur.' : 'Alt rektum toplardamarları kanı kısmen karaciğeri atlayarak kalbe taşır; emilim kişiden kişiye değişir.'; },
      kur: function (g) {
        var m = ''; for (var i = 0; i < 16; i++) m += mol(b.renk, 6, ' data-g="' + (0.2 + i * 0.03).toFixed(2) + '" data-s="' + (i % 2) + '"');
        g.innerHTML = zemin('#3B2117', '#140906') + '<path d="M380 40C380 200 400 300 480 360 560 300 580 200 580 40z" fill="#C96B5C"/><path d="M430 60C430 200 450 290 480 320 510 290 530 200 530 60z" fill="#5A2A1A"/>' +
          '<path id="fm-r1" d="M470 300C400 330 300 330 200 300 120 270 100 200 90 60" stroke="#5A6BB0" stroke-width="12" fill="none"/><path id="fm-r2" d="M490 300C560 320 640 260 700 180 760 100 800 60 860 40" stroke="#9E2B3A" stroke-width="12" fill="none"/>' +
          '<path class="fit" d="M480 300l-16-40q16-30 32 0z" fill="#FFF7E6" stroke="' + b.renk + '" stroke-width="4"/>' + m + etiket(90, 40, 'kalbe (karaciğeri atlar)', '#C8D2FF', 14, 'start') + etiket(860, 30, 'kapı veni → karaciğer', '#FFD9CF', 14, 'end');
        var F = g.querySelector('.fit'), P = [g.querySelector('#fm-r1'), g.querySelector('#fm-r2')], M = hepsi(g, '.mol');
        return function (p) { F.setAttribute('opacity', (1 - ar(p, 0.1, 0.45)).toFixed(2)); M.forEach(function (e) { var q = ar(p, +e.getAttribute('data-g'), +e.getAttribute('data-g') + 0.45), pt = yolda(P[+e.getAttribute('data-s')], q); tasi(e, pt.x, pt.y, 1, q > 0 && q < 1 ? 1 : 0); }); };
      } };
  };
  S.lokal = function (b, d, tur) {
    var goz = tur === 'göz' || tur === 'goz', ad = goz ? 'Göz damlası' : tur === 'in' ? 'Burun spreyi' : tur === 'vajinal' ? 'Vajinal' : 'Topikal';
    return { ad: ad, sure: 7, alt: function (p) { return p < 0.5 ? (goz ? 'Damla gözün yüzeyine yayılır ve korneadan içeri geçer.' : 'İlaç uygulandığı yüzeye yayılır ve üst katmanlarda etki eder.') : (goz ? 'Gözyaşı kanalından burna akan kısım kana emilebilir: damladan sonra iç köşeye bastırmak sistemik etkiyi azaltır.' : 'Küçük bir kısmı kılcallara emilir; geniş alana, kapalı pansumanla ya da uzun süre uygulanırsa sistemik yan etki görülebilir.'); },
      kur: function (g) {
        var m = '', r = rs(37); for (var i = 0; i < 24; i++) m += mol(b.renk, 6, ' data-x="' + (260 + r() * 440).toFixed(0) + '" data-d="' + (r() < 0.2 ? 1 : 0) + '" data-g="' + (r() * 0.3).toFixed(2) + '"');
        g.innerHTML = zemin('#3B2117', '#140906') + (goz ? '<ellipse cx="480" cy="300" rx="330" ry="150" fill="#FFF7E6"/><circle cx="480" cy="300" r="110" fill="#3B5C8C"/><circle cx="480" cy="300" r="46" fill="#0D1838"/><path d="M150 300Q480 60 810 300" stroke="#8A6A3E" stroke-width="10" fill="none"/><path d="M150 300C120 330 110 380 120 470" stroke="#5A6BB0" stroke-width="10" fill="none"/>' + etiket(130, 500, 'gözyaşı kanalı', '#C8D2FF', 14, 'start')
          : '<rect y="190" width="960" height="60" fill="#C9A06B"/><rect y="250" width="960" height="150" fill="#E7B98A"/><rect y="400" width="960" height="140" fill="#F2D27A" opacity=".5"/><path d="M0 390C300 370 600 410 960 380" stroke="#C9483B" stroke-width="12" fill="none"/>' + etiket(20, 225, 'yüzey', '#5A3324', 15, 'start') + etiket(900, 372, 'kılcal', '#FFD9CF', 14, 'end')) +
          '<g class="dmlc" transform="translate(480 40)"><path d="M0-30C16 0 20 14 0 26-20 14-16 0 0-30z" fill="' + b.renk + '"/></g>' + m;
        var Dm = g.querySelector('.dmlc'), M = hepsi(g, '.mol');
        return function (p) {
          Dm.setAttribute('transform', 'translate(480 ' + lr(40, goz ? 230 : 180, ez(ar(p, 0, 0.2))).toFixed(0) + ')'); Dm.setAttribute('opacity', (1 - ar(p, 0.18, 0.24)).toFixed(2));
          M.forEach(function (e) { var q = ar(p, 0.2 + +e.getAttribute('data-g'), 0.55 + +e.getAttribute('data-g')), x = +e.getAttribute('data-x'), dp = e.getAttribute('data-d') === '1'; var y1 = goz ? 280 : 215, y2 = dp ? (goz ? 470 : 385) : (goz ? 320 : 260); var xx = goz && dp ? lr(lr(480, x, ez(ar(q, 0, 0.4))), 120, ar(q, 0.5, 1)) : lr(480, x, ez(ar(q, 0, 0.4))); tasi(e, xx, lr(y1, y2, ez(ar(q, 0.4, 1))), 1, q > 0 ? 1 : 0); });
        };
      } };
  };
  S.ozet = function (b, adimlar) {
    return { ad: 'Özet', sure: 5, alt: 'Yolculuk tamam: ' + adimlar.map(X).join(' → ') + '.',
      kur: function (g) {
        var n = adimlar.length, w = Math.min(150, 860 / n), x0 = 480 - (n - 1) * w / 2;
        g.innerHTML = zemin('#2E1A12', '#100806') + '<path d="M' + x0 + ' 260H' + (x0 + (n - 1) * w) + '" stroke="#B8893A" stroke-width="4" stroke-dasharray="8 8"/>' +
          adimlar.map(function (a, i) { return '<g class="oz" data-i="' + i + '" transform="translate(' + (x0 + i * w) + ' 260)"><circle r="34" fill="#FFFDF7" stroke="' + b.renk + '" stroke-width="5"/>' + etiket(0, 8, i + 1, '#2A1C12', 22) + '<text y="66" text-anchor="middle" fill="#F4EAD5" font-size="' + (n > 6 ? 13 : 15) + '" font-weight="700" font-family="Instrument Sans,sans-serif">' + X(a) + '</text></g>'; }).join('') + etiket(480, 120, b.ad, '#F4EAD5', 34);
        var O = hepsi(g, '.oz');
        return function (p) { O.forEach(function (e, i) { var q = ar(p, i / n * 0.7, i / n * 0.7 + 0.15); e.setAttribute('opacity', (0.25 + 0.75 * q).toFixed(2)); e.querySelector('circle').setAttribute('fill', q >= 1 ? b.renk : '#FFFDF7'); }); };
      } };
  };

  /* ---------------- kandaki göreli düzey eğrisi (köşe) ---------------- */
  var egri = function (yol, t12) {
    var ka = { iv: 40, it: 40, sl: 6, inh: 5, o: 2.4, rek: 2, im: 1.6, sc: 1.2, td: 0.6 }[yol] || 2, ke = 0.55, lok = /^(top|göz|goz|in|vajinal)$/.test(yol);
    var C = function (x) { var t = x * 6; if (ka > 30) return Math.exp(-ke * t); return (ka / (ka - ke)) * (Math.exp(-ke * t) - Math.exp(-ka * t)); };
    var mx = 0, i; for (i = 0; i <= 60; i++) mx = Math.max(mx, C(i / 60)); var amp = lok ? 0.3 : (yol === 'inh' ? 0.45 : 1);
    var pt = function (x) { return [20 + x * 240, 120 - C(x) / mx * 90 * amp]; };
    var d = 'M' + pt(0).join(' '); for (i = 1; i <= 60; i++) d += 'L' + pt(i / 60).map(function (v) { return v.toFixed(1); }).join(' ');
    return function (ust) {
      ust.innerHTML = '<g transform="translate(676 14)"><rect width="270" height="148" rx="12" fill="rgba(10,6,4,.72)" stroke="rgba(226,194,122,.4)"/><rect x="20" y="' + (120 - 90 * 0.62) + '" width="240" height="' + (90 * 0.3) + '" fill="#2E8E5B" opacity=".22"/>' +
        '<text x="22" y="' + (120 - 90 * 0.62 + 12) + '" fill="#9CE2C3" font-size="10" font-family="JetBrains Mono,monospace">etki penceresi</text><path d="M20 30V120H262" stroke="#7A6A55" stroke-width="1.5" fill="none"/>' +
        '<path d="' + d + '" stroke="#7A6A55" stroke-width="2" fill="none" stroke-dasharray="3 4"/><path class="eg" d="' + d + '" stroke="#E2C27A" stroke-width="3" fill="none"/><circle class="eg-n" r="5" fill="#E2C27A"/>' +
        '<text x="22" y="22" fill="#F4EAD5" font-size="11.5" font-weight="700" font-family="Instrument Sans,sans-serif">Kandaki düzey (göreli)</text><text x="262" y="138" fill="#C9B48A" font-size="10" text-anchor="end" font-family="JetBrains Mono,monospace">zaman →' + (t12 ? ' · t½ ' + X(String(t12).slice(0, 14)) : '') + '</text></g>';
      var E = ust.querySelector('.eg'), N = ust.querySelector('.eg-n'), L = E.getTotalLength(); E.style.strokeDasharray = L; E.style.strokeDashoffset = L;
      return function (f) { var x = cl(f, 0, 1), q = pt(x); E.style.strokeDashoffset = (L * (1 - x)).toFixed(1); N.setAttribute('cx', q[0].toFixed(1)); N.setAttribute('cy', q[1].toFixed(1)); };
    };
  };

  /* ---------------- yolculuk filmi kurgusu ---------------- */
  var YOLAD = { o: 'Ağızdan', iv: 'Damar içi', im: 'Kas içi', sc: 'Deri altı', inh: 'İnhalasyon', sl: 'Dil altı', top: 'Topikal', 'göz': 'Göz', goz: 'Göz', td: 'Bant', rek: 'Rektal', in: 'Burun', it: 'İntratekal', vajinal: 'Vajinal' };
  var kurgu = function (d, s, sis, yol) {
    var b = bilgi(d, s, sis); b.dik = d.dik;
    var L = [], lokal = /^(top|göz|goz|in|vajinal)$/.test(yol);
    if (yol === 'o') L.push(S.yut(b, d), S.mide(b), S.bagirsak(b), S.karaciger(b, d, true), S.dolasim(b, d));
    else if (yol === 'iv' || yol === 'it') L.push(S.iv(b), S.dolasim(b, d, 'Kalp ilacı saniyeler içinde bütün vücuda dağıtır.'), S.karaciger(b, d, false));
    else if (yol === 'im' || yol === 'sc') L.push(S.depo(b, d, yol === 'im'), S.dolasim(b, d), S.karaciger(b, d, false));
    else if (yol === 'inh') L.push(S.inh(b));
    else if (yol === 'sl') L.push(S.sl(b), S.dolasim(b, d, 'Kalpten bütün vücuda dağılır.'), S.karaciger(b, d, false));
    else if (yol === 'td') L.push(S.td(b), S.dolasim(b, d), S.karaciger(b, d, false));
    else if (yol === 'rek') L.push(S.rek(b), S.dolasim(b, d), S.karaciger(b, d, false));
    else L.push(S.lokal(b, d, yol));
    L.push(S.hedef(b, d, s, sis, lokal || yol === 'inh'));
    if (!lokal) L.push(S.atilim(b));
    L.push(S.ozet(b, L.map(function (x) { return x.ad; })));
    return { sahne: L, egri: egri(yol, b.t12) };
  };
  var yolculuk = function (el, d, s, sis, ek) {
    ek = ek || {};
    var yollar = d.pk.yol.filter(function (y, i, a) { return a.indexOf(y) === i; }); if (!yollar.length) yollar = ['o'];
    var sec = ek.yol && yollar.indexOf(ek.yol) >= 0 ? ek.yol : yollar[0], oy = null;
    el.innerHTML = (yollar.length > 1 ? '<div class="fm-yol" role="group" aria-label="Uygulama yolu">' + yollar.map(function (y) { return '<button type="button" data-yol="' + y + '" aria-pressed="' + (y === sec) + '">' + X(YOLAD[y] || y) + '</button>'; }).join('') + '</div>' : '') + '<div class="fm-yer"></div>';
    var yer = el.querySelector('.fm-yer');
    var ac = function (y, oto) { if (oy) oy.yokEt(); sec = y; var k = kurgu(d, s, sis, y); oy = Oynatici(yer, k.sahne, { ad: d.ad + ' vücuttaki yolculuğu (' + (YOLAD[y] || y) + ')', ust: k.egri, otomatik: oto }); hepsi(el, '[data-yol]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-yol') === y); }); };
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-yol]'); if (b) ac(b.getAttribute('data-yol'), true); });
    ac(sec, ek.otomatik);
    return { yokEt: function () { if (oy) oy.yokEt(); }, oyn: function () { return oy; } };
  };

  /* ---------------- mekanizma: hücreye yakınlaşma ---------------- */
  var mekanizma = function (el, d, s, sis, ek) {
    ek = ek || {}; var b = bilgi(d, s, sis), K = KONUM[sis.id] || [480, 230], mik = /^(enf)$/.test(sis.id) || /duvar|ribozom/.test(s.tip), tum = sis.id === 'onk' && !/antikor|nukleer/.test(s.tip);
    var mc = cumle(s.mek);
    var L = [
      { ad: 'Organ', sure: 5, alt: X(b.ad) + ' · ' + X(s.ad) + '. ' + (mik ? 'Hedefi bizim hücrelerimiz değil, mikroorganizmadır.' : 'Etki alanı: ' + X(sis.ad).toLocaleLowerCase('tr') + '.') + ' Yakınlaşalım…',
        kur: function (g) {
          g.innerHTML = zemin('#22161E', '#09060A') + '<g class="z">' + GOVDE + '<circle class="hl" cx="' + K[0] + '" cy="' + K[1] + '" r="34" fill="' + sis.renk + '" opacity=".35"/><g transform="translate(' + K[0] + ' ' + K[1] + ') scale(.42)">' + (ORGAN[sis.id] || ORGAN.acil) + '</g></g>';
          var Z = g.querySelector('.z'), H = g.querySelector('.hl');
          return function (p, y) { var z = 1 + 3.2 * ez(ar(p, 0.35, 1)); Z.setAttribute('transform', 'translate(480 270) scale(' + z.toFixed(3) + ') translate(' + (-lr(480, K[0], ar(p, 0.35, 1))).toFixed(1) + ' ' + (-lr(270, K[1], ar(p, 0.35, 1))).toFixed(1) + ')'); H.setAttribute('r', (30 + 6 * Math.sin(y * 4)).toFixed(1)); };
        } },
      { ad: mik ? 'Enfeksiyon odağı' : 'Doku', sure: 5, alt: mik ? 'Dokuda bakteri ya da mantar çoğalıyor; ilaç kandan bu odağa dağılır.' : tum ? 'Tümör dokusunda hücreler kontrolsüz bölünür; ilaç kanla bu hücrelere ulaşır.' : 'Doku düzeyinde ilaç kandan hücrelerin arasına dağılır ve hedef hücreyi bulur.',
        kur: function (g) {
          var h = '', r = rs(41), m = '';
          for (var yy = 0; yy < 7; yy++) for (var xx = 0; xx < 12; xx++) { var cx = xx * 86 + (yy % 2) * 43, cy = yy * 80 + 20, hed = xx === 5 && yy === 3; h += '<g transform="translate(' + cx + ' ' + cy + ')"><polygon points="' + hex(40) + '" fill="' + (hed ? sis.renk : (tum && r() < 0.3 ? '#6B5A88' : '#7A4A3C')) + '" stroke="#C99A85" stroke-width="2" opacity="' + (hed ? 1 : 0.65) + '"/><circle r="' + (tum ? 15 : 10) + '" fill="#3A2420" opacity=".7"/></g>'; }
          if (mik) for (var i = 0; i < 9; i++) h += '<rect class="bk" x="' + (380 + r() * 200).toFixed(0) + '" y="' + (220 + r() * 120).toFixed(0) + '" width="34" height="14" rx="7" fill="#3F7F5F" stroke="#9CE2C3" stroke-width="2" transform="rotate(' + (r() * 180).toFixed(0) + ' 480 280)"/>';
          for (var j = 0; j < 14; j++) m += mol(b.renk, 7, ' data-x="' + (r() * 960).toFixed(0) + '" data-y="' + (r() < 0.5 ? -20 : 560) + '"');
          g.innerHTML = zemin('#2A1614', '#0E0706') + '<g class="z">' + h + '<path d="M0 300C300 260 600 340 960 290" stroke="#9E2B3A" stroke-width="26" fill="none" opacity=".75"/>' + m + '</g>';
          var Z = g.querySelector('.z'), M = hepsi(g, '.mol');
          return function (p) { var z = 1 + 2.4 * ez(ar(p, 0.45, 1)); Z.setAttribute('transform', 'translate(480 280) scale(' + z.toFixed(3) + ') translate(-473 -260)'); M.forEach(function (e, i) { var q = ez(ar(p, i * 0.02, 0.5 + i * 0.02)); tasi(e, lr(+e.getAttribute('data-x'), 450 + (i % 5) * 14, q), lr(+e.getAttribute('data-y'), 240 + (i % 4) * 14, q), 1, 1); }); };
        } },
      { ad: mik ? 'Mikrop hücresi' : 'Hücre', sure: 6, alt: function (p) { return p < 0.5 ? 'Hedef: ' + X(s.hedef) + '.' : 'Normalde burada ' + X(s.dogal) + ' iş görür. İlaç tam bu noktaya bağlanacak.'; },
        kur: function (g) {
          var rec = '', ic = /nukleer|dna/.test(s.tip), ri = /ribozom|mikrotubul|enzim/.test(s.tip);
          for (var i = 0; i < 16; i++) { var a = i / 16 * 6.283; rec += '<g transform="translate(' + (480 + Math.cos(a) * 200).toFixed(0) + ' ' + (270 + Math.sin(a) * 160).toFixed(0) + ') rotate(' + (a * 57.3 + 90).toFixed(0) + ')"><path d="M-7 0v-14M7 0v-14M-7-14h14" stroke="' + (i === 12 && !ic && !ri ? '#FFD27A' : '#6FA8DC') + '" stroke-width="' + (i === 12 ? 6 : 4) + '" fill="none"/></g>'; }
          var odak = ic ? [480, 280] : ri ? [400, 330] : [480, 110];
          g.innerHTML = zemin('#1D1424', '#08060B') + '<g class="z"><ellipse cx="480" cy="270" rx="206" ry="166" fill="' + (mik ? '#2F5F47' : '#4A3040') + '" stroke="' + (mik ? '#9CE2C3' : '#E2C27A') + '" stroke-width="' + (mik ? 14 : 6) + '"' + (mik ? ' stroke-dasharray="20 6"' : '') + '/>' +
            (mik ? '<path d="M380 270c40-40 80 40 120 0s60 30 90 0" stroke="#D6EFE6" stroke-width="4" fill="none"/>' : '<circle cx="480" cy="280" r="58" fill="#3A2C4E" stroke="#B98BD6" stroke-width="4"/><path d="M450 285c10-12 20 12 30 0s20 12 30 0" stroke="#9CE2C3" stroke-width="3" fill="none"/>') +
            '<g fill="#B98BD6" opacity=".7"><circle cx="390" cy="330" r="6"/><circle cx="410" cy="340" r="5"/><circle cx="560" cy="210" r="6"/><circle cx="575" cy="220" r="5"/></g><ellipse cx="570" cy="330" rx="26" ry="12" fill="#C96B5C" opacity=".7"/>' + (mik ? '' : rec) +
            '<circle class="od" cx="' + odak[0] + '" cy="' + odak[1] + '" r="26" fill="none" stroke="#FFD27A" stroke-width="4"/></g>' + mol(b.renk, 11);
          var Z = g.querySelector('.z'), O = g.querySelector('.od'), M = g.querySelector('.mol');
          return function (p, y) { var f = ez(ar(p, 0.5, 1)), z = 1 + 2.2 * f; Z.setAttribute('transform', 'translate(480 270) scale(' + z.toFixed(3) + ') translate(' + (-lr(480, odak[0], f)).toFixed(1) + ' ' + (-lr(270, odak[1], f)).toFixed(1) + ')'); O.setAttribute('r', (24 + 6 * Math.sin(y * 5)).toFixed(1)); tasi(M, lr(900, 600, ez(ar(p, 0, 0.6))), lr(40, 140, ez(ar(p, 0, 0.6))), 1, 1 - ar(p, 0.75, 0.9)); };
        } },
      { ad: 'Etki anı', sure: Math.max(9, mc.length * 3.4), alt: function (p) { return X(mc[Math.min(mc.length - 1, Math.floor(p * mc.length))] || s.mek); },
        kur: function (g) { var svg = (W.FKMEK ? W.FKMEK.tiyatro(s, d, sis.renk) : '').replace('<svg ', '<svg x="0" y="0" width="960" height="480" preserveAspectRatio="xMidYMid meet" '); g.innerHTML = zemin('#160D07', '#160D07') + svg; return function () {}; } },
      { ad: 'Sonuç', sure: 6, alt: function (p) { return p < 0.5 ? 'Sonuç: ' + X(s.sonuc) + '.' : (d.ipucu ? 'Akılda tut: ' + X(d.ipucu) : 'Bu etkinin bedeli de var: yan etkileri ilaç sayfasında.'); },
        kur: function (g) {
          g.innerHTML = zemin('#1A2A22', '#07100C') + '<circle class="hl" cx="480" cy="230" r="150" fill="' + sis.renk + '" opacity=".22"/><g transform="translate(480 230) scale(1.7)">' + (ORGAN[sis.id] || ORGAN.acil) + '</g><path class="ok" d="M690 120l26 26 52-60" stroke="#9CE2C3" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>' + etiket(480, 450, buyuk(s.sonuc).slice(0, 70), '#F4EAD5', 18);
          var H = g.querySelector('.hl'), O = g.querySelector('.ok');
          return function (p, y) { H.setAttribute('r', (150 + 10 * Math.sin(y * 3)).toFixed(1)); O.setAttribute('stroke-dashoffset', (1 - ez(ar(p, 0.15, 0.5))).toFixed(3)); };
        } }
    ];
    return Oynatici(el, L, { ad: d.ad + ' etki mekanizması', otomatik: ek.otomatik });
  };

  W.FKFILM = { Oynatici: Oynatici, yolculuk: yolculuk, mekanizma: mekanizma, kurgu: kurgu, bilgi: bilgi, ORGAN: ORGAN, YOLAD: YOLAD };
})(window);
