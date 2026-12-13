/* ==========================================================================
   ACADINGO · IELTS · karne ve çalışma planı (assets/ie-karne.js), 12.12.2026
   #karne: dört bölümün en iyi/son bandı ve gidişat çizgisi, tahmini genel band, hedefe uzaklık,
   soru tipi zayıflıkları (Reading/Listening geçmişindeki tip istatistiği), Speaking'in en zayıf
   ölçütü, kelime durumu ve "bu hafta" planı (saf: IE.karne.plan). Eşitleme durumu (IE.senk).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc;
  var BOL = [['listening', 'Listening', 'var(--listening)'], ['reading', 'Reading', 'var(--reading)'], ['writing', 'Writing', 'var(--writing)'], ['speaking', 'Speaking', 'var(--speaking)']];
  var KR_AD = { akici: 'akıcılık', kelime: 'kelime', dogru: 'dil bilgisi', telaffuz: 'telaffuz' };

  /* bölüm başına band geçmişi (zamana göre) */
  function gecmis(s) {
    var out = { listening: [], reading: [], writing: [], speaking: [] };
    ['listening', 'reading'].forEach(function (b) { Object.keys(s[b] || {}).forEach(function (id) { (s[b][id].gecmis || []).forEach(function (g) { out[b].push({ t: g.t, band: g.band, id: id, tip: g.tip }); }); }); });
    Object.keys(s.task2 || {}).forEach(function (id) { var d = s.task2[id]; if (d.band && d.bitti) out.writing.push({ t: d.bitti, band: IE.genelBand(d.band).band, id: id }); });
    (s.denemeler || []).forEach(function (d) { if (d.W != null) out.writing.push({ t: d.t, band: d.W, id: 'deneme', yerel: !!d.wYerel }); });
    (s.speaking.gecmis || []).forEach(function (g) { out.speaking.push({ t: g.t, band: g.band, kriter: g.kriter }); });
    Object.keys(out).forEach(function (k) { out[k].sort(function (a, b) { return a.t - b.t; }); });
    return out;
  }
  /* soru tipi isabeti: Reading + Listening tip istatistiklerinin toplamı */
  function tipler(G) {
    var top = {};
    ['listening', 'reading'].forEach(function (b) { G[b].forEach(function (g) { Object.keys(g.tip || {}).forEach(function (k) { var x = top[b + ':' + k] = top[b + ':' + k] || { b: b, tip: k, d: 0, t: 0 }; x.d += g.tip[k][0]; x.t += g.tip[k][1]; }); }); });
    return Object.keys(top).map(function (k) { var x = top[k]; x.oran = x.t ? x.d / x.t : 0; return x; }).filter(function (x) { return x.t >= 3; }).sort(function (a, b) { return a.oran - b.oran; });
  }
  /* bu haftanın planı (saf) */
  function plan(s, G, T) {
    var P = [], enIyi = function (b) { return G[b].length ? Math.max.apply(null, G[b].map(function (g) { return g.band; })) : null; };
    var cozulmemis = function (b) { return IE.bolum(b).filter(function (r) { return !((s[b] || {})[r.id] && s[b][r.id].gecmis && s[b][r.id].gecmis.length); })[0]; };
    BOL.forEach(function (x) { if (!G[x[0]].length) P.push({ oncelik: 0, git: x[0] === 'writing' ? 'task2' : x[0], metin: x[1] + ' için henüz bandın yok: ilk denemeni yap.' }); });
    var zayif = BOL.filter(function (x) { return G[x[0]].length; }).sort(function (a, b) { return enIyi(a[0]) - enIyi(b[0]); })[0];
    if (zayif) P.push({ oncelik: 1, git: zayif[0] === 'writing' ? 'task2' : zayif[0], metin: 'En zayıf bölümün ' + zayif[1] + ' (' + IE.bandYaz(enIyi(zayif[0])) + '). Bu hafta ona iki oturum ayır.' });
    T.slice(0, 2).forEach(function (t) { P.push({ oncelik: 2, git: t.b, metin: (t.b === 'reading' ? 'Reading' : 'Listening') + ' · ' + (IE.reading ? IE.reading.TIP_AD[t.tip] : t.tip) + ': isabetin %' + Math.round(t.oran * 100) + '. Rehberdeki taktiği oku, pratik kipinde bu tipe odaklan.' }); });
    ['listening', 'reading'].forEach(function (b) { var r = cozulmemis(b); if (r && G[b].length) P.push({ oncelik: 3, git: b + '/sinav/' + r.id, metin: 'Çözmediğin deneme var: ' + r.baslik + '.' }); });
    var sp = (s.speaking.gecmis || []).slice(-1)[0];
    if (sp && sp.kriter) { var k = Object.keys(sp.kriter).sort(function (a, b) { return sp.kriter[a] - sp.kriter[b]; })[0]; P.push({ oncelik: 2, git: 'speaking', metin: 'Speaking\'de en zayıf ölçütün ' + KR_AD[k] + ' (' + IE.bandYaz(sp.kriter[k]) + '). Kalıp bankasından üç kalıbı Part 3\'te kullan.' }); }
    var t2 = IE.bolum('task2').filter(function (r) { return !((s.task2 || {})[r.id] || {}).bitti; })[0];
    if (t2) P.push({ oncelik: 3, git: 'task2/' + t2.id, metin: 'Task 2 · ' + t2.veri.turAd + ' yazmadın; 40 dakikada bir tane yaz.' });
    var vade = 0, simdi = Date.now(); Object.keys(s.kelime || {}).forEach(function (w) { var h = s.kelime[w]; if (h.k > 0 && h.t <= simdi) vade++; });
    P.push({ oncelik: vade ? 1 : 4, git: 'kelime/tekrar', metin: vade ? vade + ' kelime kartının tekrar zamanı geldi.' : 'Her gün 10 kelime kartı: Bugünkü tekrar.' });
    if (!(s.denemeler || []).length && G.listening.length && G.reading.length) P.push({ oncelik: 2, git: 'deneme', metin: 'Bölümleri denedin; şimdi bir tam deneme ile genel bandını gör.' });
    return P.sort(function (a, b) { return a.oncelik - b.oncelik; }).slice(0, 6);
  }
  function cizgi(L, renk) {
    if (L.length < 2) return '';
    var w = 160, h = 44, x = function (i) { return 4 + i * (w - 8) / (L.length - 1); }, y = function (b) { return h - 4 - (b / 9) * (h - 8); };
    return '<svg class="ik-cz" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + L.map(function (g, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(g.band).toFixed(1); }).join(' ') + '" style="stroke:' + renk + '" pathLength="1"/>' + L.map(function (g, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(g.band).toFixed(1) + '" r="3" style="fill:' + renk + '"/>'; }).join('') + '</svg>';
  }

  IE.sayfa.karne = function (kok) {
    var s = IE.durum(), G = gecmis(s), T = tipler(G), P = plan(s, G, T);
    var hedef = W.ACX && W.ACX.ls.al('sinavHedef', null), hb = hedef && hedef.s === 'ielts' ? +hedef.h : null;
    var en = BOL.map(function (x) { return G[x[0]].length ? Math.max.apply(null, G[x[0]].map(function (g) { return g.band; })) : null; });
    var genel = en.every(function (b) { return b != null; }) ? IE.genelBand(en).band : null;
    var sk = IE.senk || {};
    kok.innerHTML =
      '<section class="it-bas"><div class="wrap"><a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="kr-bas"><div data-gir="yukari"><h1 class="disp">Karne <span class="alt">ve plan</span></h1><p class="giris">Dört bölümün bandı, gidişatın ve bu hafta neye çalışacağın.</p>' +
          '<p class="kr-senk">' + (sk.son ? '☁️ İlerlemen hesabına kaydedildi · ' + new Date(sk.son).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : sk.hata ? '⚠️ İlerleme şu an yalnız bu cihazda (hesaba yazılamadı).' : '☁️ İlerleme hesabına kaydediliyor.') + '</p></div>' +
          '<div class="kagit kr-genel" data-gir="dus" style="--r:1deg"><small>tahmini genel band</small><b data-kr-g>' + (genel != null ? '0.0' : '—') + '</b><span>' + (genel == null ? 'dört bölümün de bandı gerek' : hb != null ? 'hedefin ' + hb.toFixed(1) + (genel >= hb ? ' · tuttu 🎯' : ' · ' + (hb - genel).toFixed(1) + ' kaldı') : 'en iyi bandlardan') + '</span>' + (hb == null ? '<a href="index.html#dosya">hedef belirle</a>' : '') + '</div></div>' +
      '</div></section>' +
      '<section class="bolum"><div class="wrap"><div class="kr-dort">' + BOL.map(function (x, i) {
        var L = G[x[0]], son = L.slice(-1)[0];
        return '<div class="kagit kr-b" style="--t:' + x[2] + ';--i:' + i + '" data-gir="yukari"><small>' + x[1] + '</small><b>' + IE.bandYaz(en[i]) + '</b><span>' + (L.length ? 'son ' + IE.bandYaz(son.band) + ' · ' + L.length + ' kayıt' : 'henüz yok') + '</span>' + cizgi(L.slice(-8), x[2]) +
          (hb != null && en[i] != null ? '<i class="kr-hb" style="--v:' + Math.min(1, en[i] / hb).toFixed(3) + '"></i>' : '') + '</div>';
      }).join('') + '</div></div></section>' +
      '<section class="bolum"><div class="wrap kr-iki">' +
        '<div class="kagit it-kutu" data-gir="yukari"><span class="etiket">bu hafta</span><ol class="kr-plan">' + P.map(function (x, i) { return '<li style="--i:' + i + '"><a href="#' + x.git + '">' + esc(x.metin) + '<i aria-hidden="true">→</i></a></li>'; }).join('') + '</ol></div>' +
        '<div class="kagit it-kutu" data-gir="yukari" style="--d:.08s"><span class="etiket">soru tiplerinde isabet</span>' + (T.length ? T.slice(0, 8).map(function (t, i) {
          return '<div class="ir-bar" style="--v:' + t.oran.toFixed(3) + ';--d:' + (i * .07) + 's"><span>' + (t.b === 'reading' ? 'R' : 'L') + ' · ' + esc(IE.reading ? IE.reading.TIP_AD[t.tip] : t.tip) + '</span><i></i><b>%' + Math.round(t.oran * 100) + '</b></div>';
        }).join('') : '<p class="it-acik">Reading ya da Listening denemesi çözünce burada soru tipi isabetin çıkar.</p>') + '</div>' +
      '</div></section>' +
      ((s.denemeler || []).length ? '<section class="bolum"><div class="wrap"><span class="etiket">tam denemeler</span><div class="dn-gecmis">' + s.denemeler.slice().reverse().map(function (g) {
        return '<div class="kagit dn-g"><small class="mono">' + new Date(g.t).toLocaleDateString('tr-TR') + '</small><b>' + IE.bandYaz(g.genel) + '</b><span>L ' + IE.bandYaz(g.L) + ' · R ' + IE.bandYaz(g.R) + ' · W ' + IE.bandYaz(g.W) + (g.wYerel ? '*' : '') + ' · S ' + IE.bandYaz(g.S) + '</span></div>'; }).join('') + '</div></div></section>' : '');
    if (genel != null) IE.say(IE.el('[data-kr-g]', kok), genel, 1200, 1);
  };

  IE.karne = { gecmis: gecmis, tipler: tipler, plan: plan };
})();
