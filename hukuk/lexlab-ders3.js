/* ===================== LexLab · DERS EKRANI 3 (08.12.2026) =====================
   Hikâye derslerine: 5 parçalı ders ekranı (ünite listesi · sahne · ders notları · oynatıcı · sekmeler),
   sahne sahne olay (olay yeri → uyuşmazlık → hukuki sonuç), ders ortası soru ve dallanma,
   akıllı not, madde penceresi ve yazdırılabilir ders notu. Kaynak /tmp/hk/ders3/js → lexlab-ders3.js.
   İçerik konunun kendi verisinden gelir; animasyon hukuki sonucu değiştirmez. Madde özleri resmî metin değildir. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.hikayeCiz || !G.hikayeIc) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X;
var H = function () { return G.hikayeIc; };
var KISI = function (o) { return window.LXKISI.kisi(o); };
var AY = G.ls.get('hy2', { hiz: 1 }); var hiz = function () { AY = G.ls.get('hy2', AY); return AY.hiz || 1; };
var kisalt = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
var cumle = function (t) { return String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []; };
var hs = function (s) { var h = 7; String(s).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); return h; };
var MADDE_RE = /(?:TMK|TBK|TCK|CMK|HMK|İİK|TTK|AY|İş K\.|İK|İYUK|VUK|GVK|KVK|KDVK|Av\.K\.|MÖHUK|AİHS|BMŞ|UADS|HUAK|KMK|6216 s\.K\.|7036 s\.K\.|6502 s\.K\.|2577 s\.K\.|2576 s\.K\.)\s?\d+(?:\/[0-9A-Za-zçğış\-]+)?/g;
var maddeler = function (t) { var m = String(t || '').match(MADDE_RE); return m ? m.filter(function (x, i) { return m.indexOf(x) === i; }) : []; };
var terimVurgu = function (t, k) {
  var s = X(t), terimler = (k.kv || []).map(function (q) { return String(q[0]); }).filter(function (q) { return q.length > 3 && q.length < 40; }).sort(function (a, b) { return b.length - a.length; }).slice(0, 8);
  terimler.forEach(function (q) { var e = X(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); s = s.replace(new RegExp('(^|[^\\wçğıöşüÇĞİÖŞÜ>])(' + e + ')', 'i'), '$1<mark class="d3-terim">$2</mark>'); });
  return s.replace(MADDE_RE, function (m) { return '<button type="button" class="d3-md" data-d3m="' + X(m) + '">' + m + '</button>'; });
};
var KONU = {}; /* son kurulan sahne listesi: konu id → S */

/* ---------------- sahne listesine ekler ---------------- */
var eskiEk = G.hikayeSahneEk;
G.hikayeSahneEk = function (S, d, k) {
  S = (eskiEk ? eskiEk(S, d, k) : S) || S;
  var out = [];
  S.forEach(function (s) {
    var yer = function () { try { return H().mekan ? H().mekan(k, d) : 'ev'; } catch (e) { return 'ev'; } };
    if (s.t === 'diyalog' && k.dy && k.dy.length >= 2 && k.c && k.c.length >= 2) { out.push({ t: 'h3olay', ad: 'Olay · nerede, ne oldu?', c: k.dy.map(function (x) { return { kim: x[0], m: x[1] }; }), oy: k.c.slice(0, 2), yer: yer() }); return; }
    if (s.t === 'olay' && s.oy && s.oy.length >= 2 && s.c && s.c.length) { out.push({ t: 'h3olay', ad: 'Olay · nerede, ne oldu?', c: s.c.map(function (x) { return { kim: 'A', m: x }; }), oy: s.oy, yer: s.yer }); return; }
    if (s.t === 'cozum' && (k.irac || k.unsur || (k.o && k.o[1]))) { out.push({ t: 'h3sonuc', ad: 'Hukuki sonuç', c: s.c, oy: s.oy || (k.c || []).slice(0, 2), yer: s.yer }); return; }
    out.push(s);
    if (s.t === 'durusma' && (k.irac || k.unsur) && !S.some(function (x) { return x.t === 'cozum'; })) out.push({ t: 'h3sonuc', ad: 'Hukuki sonuç', oy: (k.c || []).slice(0, 2) });
  });
  if (!out.some(function (x) { return x.t === 'h3sonuc'; }) && (k.irac || k.unsur) && out.some(function (x) { return x.t === 'h3olay'; })) { var iz = -1; out.forEach(function (x, i) { if (/^(irac|unsur|madde)$/.test(x.t)) iz = i; }); out.splice(iz >= 0 ? iz + 1 : out.length - 1, 0, { t: 'h3sonuc', ad: 'Hukuki sonuç', oy: (k.c || []).slice(0, 2) }); }
  /* ders ortası soru: anlatım sahnelerinin yarısından sonra */
  var t = k.t || [], q = t.length > 3 ? t[3 + hs(k.id) % (t.length - 3)] : t[t.length - 1];
  if (q && q[1] && q[1].length >= 3) {
    var anl = [], j; out.forEach(function (s, i) { if (s.t === 'h2' || s.t === 'tahta') anl.push(i); });
    j = anl.length >= 2 ? anl[Math.floor(anl.length / 2)] + 1 : Math.max(1, Math.floor(out.length / 2));
    out.splice(j, 0, { t: 'h3soru', ad: 'Sıra sende · ara soru', q: q });
  }
  KONU[k.id] = out;
  return out;
};

/* ---------------- çizimler ---------------- */
var gor = function (o, i) { return H().gorunus ? H().gorunus(o, i) : { cins: o.cins }; };
var ekran = function (ic, cls) { return '<div class="d3-ekran ' + (cls || '') + '">' + ic + '</div>'; };
var CIZ = G.hikayeCiz;
CIZ.h3olay = function (d, k, s) {
  var o = s.oy.slice(0, 2), kis = o.map(function (q, i) { return '<g class="d3-k d3-k' + i + '" data-k="' + i + '"><g class="lx-hy-kisi lx-hy-g' + i + '" data-k="' + i + '">' + KISI(Object.assign({ x: i ? 720 : 280, y: 470, olcek: .86, kollar: true, flip: !!i, ifade: 'normal' }, gor(q, i))) + '</g></g>'; }).join('');
  var simsek = '<g class="d3-simsek" transform="translate(500 260)"><circle r="46" fill="#FFE7A0" opacity=".55"/><path d="M8 -38 L-16 4 H2 L-8 38 L18 -6 H0 Z" fill="#E2B53C" stroke="#8A5F10" stroke-width="2"/></g>';
  return ekran('<div class="d3-sahne">' + H().sahneSVG(s.yer, kis + simsek) + o.map(function (q, i) { return '<span class="d3-ad d3-ad' + i + '">' + X(q.ad) + (q.rol ? ' · ' + X(q.rol) : '') + '</span>'; }).join('') +
    '<div class="d3-adimlar"><span class="on">1 Olay yeri</span><span>2 Uyuşmazlık</span><span>3 Hukuki sonuç</span></div>' +
    '<div class="d3-sorun" hidden><b>Hukuki sorun</b><p></p></div></div>' +
    '<div class="d3-alt"><b>Anlatıcı</b><p class="d3-yaz"></p></div>', 'd3-olay');
};
CIZ.h3sonuc = function (d, k, s) {
  var o = (s.oy || []).slice(0, 2), u = (k.unsur && k.unsur.u) || [], md = (k.unsur && k.unsur.m) || (k.m && k.m[0] && k.m[0][0]) || '', oz = '';
  (k.m || []).forEach(function (m) { if (!oz && md && String(md).indexOf(String(m[0]).split(' ').slice(0, 2).join(' ')) >= 0) oz = m[1]; });
  if (!oz && k.m && k.m[0]) oz = k.m[0][1];
  var sonuc = (k.irac && k.irac.c) || (k.unsur && k.unsur.sonuc) || cumle(k.o && k.o[1]).slice(-1)[0] || '';
  var hk = { ceza: 'ceza', cmk: 'ceza', cezaozel: 'ceza', idare: 'idare', iyuk: 'idare', vergi: 'idare', vuk: 'idare' }[d.id] || 'hukuk';
  var salon = '<svg class="d3-salon lxk" viewBox="0 0 420 360" aria-hidden="true"><rect width="420" height="360" fill="#7A4E30"/>' + [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (12 + i * 82) + '" y="14" width="70" height="170" rx="3" fill="none" stroke="#3E2416" stroke-width="2" opacity=".35"/>'; }).join('') +
    '<rect x="110" y="24" width="200" height="34" rx="5" fill="#2A1A14" stroke="#C99A2E"/><text x="210" y="47" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="14" fill="#E2C27A">TÜRK MİLLETİ ADINA</text>' +
    '<rect y="260" width="420" height="100" fill="#8A6040"/>' +
    '<g class="d3-tokmak">' + KISI({ x: 210, y: 236, olcek: .42, kollar: true, kol: 'tokmak', cubbe: hk, cins: hs(k.id) % 2 ? 'K' : 'E', sacTip: hs(k.id) % 2 ? 'topuz' : '', sac: '#3A2418', ten: '#E7BD98', ifade: 'ciddi', gozluk: true }) + '</g>' +
    '<path d="M40 170 H380 V262 H40 Z" fill="#4E3020" stroke="#2A1A10"/><path d="M34 164 H386 V174 H34 Z" fill="#6E4A30"/>' +
    o.map(function (q, i) { return KISI(Object.assign({ x: i ? 340 : 80, y: 352, olcek: .36, flip: !!i, ifade: i ? 'uzgun' : 'rahat' }, gor(q, i))); }).join('') + '</svg>';
  return ekran('<div class="d3-sonuc"><div class="d3-sonuc-s">' + salon + '</div><div class="d3-sonuc-k">' +
    '<div class="d3-adimlar"><span class="ok">1 Olay yeri</span><span class="ok">2 Uyuşmazlık</span><span class="on">3 Hukuki sonuç</span></div>' +
    (md ? '<div class="d3-madde"><span class="d3-kitap" aria-hidden="true"></span><div><button type="button" class="d3-md buyuk" data-d3m="' + X(md) + '">' + X(md) + '</button><p>' + X(kisalt(oz, 200)) + '</p></div></div>' : '') +
    (u.length ? '<ul class="d3-unsur">' + u.map(function (x, i) { return '<li style="--i:' + i + '"><b>' + X(x[0]) + '</b><span>' + X(String(x[1]).replace(/^olayda karşılığı:\s*/i, '')) + '</span></li>'; }).join('') + '</ul>' : '') +
    '<div class="d3-son"><span>Sonuç</span><p>' + terimVurgu(sonuc, k) + '</p></div></div></div>', 'd3-sonuc-e');
};
CIZ.h3soru = function (d, k, s, h) {
  var q = s.q, dogru = q[1][q[2]], yanlis = q[1].filter(function (x, i) { return i !== q[2]; }), r = hs(k.id + q[0]);
  var sec = [dogru, yanlis[r % yanlis.length], yanlis[(r + 1) % yanlis.length]];
  sec = sec.slice(r % 3).concat(sec.slice(0, r % 3));
  var olayMi = q[0].length > 70 || /olay|durumda|hâlinde|halinde/i.test(q[0]);
  var hoca = '<svg class="d3-hoca-svg lxk" viewBox="0 0 300 420" aria-hidden="true"><ellipse cx="150" cy="404" rx="90" ry="12" fill="#000" opacity=".1"/><g class="d3-hoca">' + KISI(Object.assign({ x: 150, y: 400, olcek: 1.02, kollar: true, kol: 'isaret', ifade: 'rahat', flip: true }, h || {})) + '</g></svg>';
  return ekran('<div class="d3-soru"><div class="d3-soru-h">' + hoca + '<div class="d3-balon">' + (olayMi ? 'Şimdi bakalım: bu durumda hukuken hangi sonuca ulaşmalıyız?' : 'Hızlı bir kontrol yapalım. Sence hangisi doğru?') + '</div></div>' +
    '<div class="d3-soru-k"><span class="d3-k-et">Ara soru · dersin ortası</span><p class="d3-soru-m">' + terimVurgu(q[0], k) + '</p>' +
    '<div class="d3-sec">' + sec.map(function (x, i) { return '<button type="button" data-d3s="' + (x === dogru ? 1 : 0) + '" style="--i:' + i + '"><i>' + 'ABC'[i] + '</i><span>' + X(x) + '</span></button>'; }).join('') + '</div>' +
    '<div class="d3-geri" hidden></div></div></div>', 'd3-soru-e');
};

/* ---------------- sahne bağlama (zamanlama, etkileşim) ---------------- */
var yazdir = function (el, metin, bitti) {
  if (!el) return; var n = 0; el.textContent = ''; clearInterval(el.__t);
  el.__t = setInterval(function () { if (!el.isConnected) { clearInterval(el.__t); return; } n += 2; el.textContent = metin.slice(0, n); if (n >= metin.length) { clearInterval(el.__t); if (bitti) bitti(); } }, 22 / hiz());
};
var otomatik = function (ctx, ms) { var f = function () { ctx.bekle(ctx.ileri, ms); }; ctx.devam(f); if (ctx.oyna()) f(); };
var D3 = G.ls.get('d3', { s: {}, not: [] }); var d3Kaydet = function () { G.ls.set('d3', D3); };
var tekrarIsaretle = function (kid) { try { var kut = K.kut || G.ls.get('kut', null); if (!kut) return; kut.tekrar = kut.tekrar || {}; kut.tekrar[kid] = { n: 0, t: Date.now() }; G.ls.set('kut', kut); } catch (e) { } };
var eskiBag = G.hikayeBagla;
var BAG = {
  h3olay: function (s, kap, ctx) {
    var c = s.c, yarim = Math.max(1, Math.ceil(c.length / 2)), el = $('.d3-yaz', kap), ek = $('.d3-ekran', kap), j = 0, adim2 = false;
    var lab = $('.d3-alt b', kap);
    var adim = function () {
      if (!kap.isConnected || !el.isConnected) return;
      if (j >= c.length) {
        var sorun = (ctx.k.irac && ctx.k.irac.i) || '';
        if (sorun) { var b = $('.d3-sorun', kap); b.hidden = false; $('p', b).innerHTML = terimVurgu(sorun, ctx.k); }
        $$('.d3-adimlar span', kap).forEach(function (x, i) { x.classList.toggle('on', i === 2); x.classList.toggle('ok', i < 2); });
        otomatik(ctx, (2600 + sorun.length * 45) / hiz()); return;
      }
      if (j >= yarim && !adim2) {
        adim2 = true; ek.classList.add('adim2');
        $$('.d3-adimlar span', kap).forEach(function (x, i) { x.classList.toggle('on', i === 1); x.classList.toggle('ok', i < 1); });
        if (G.ifadeYap) { G.ifadeYap($('.lx-hy-g0', kap), 'kizgin'); G.ifadeYap($('.lx-hy-g1', kap), 'endise'); }
      }
      var sat = c[j], t = sat.m, kim = sat.kim === 0 || sat.kim === 1 || sat.kim === '0' || sat.kim === '1' ? +sat.kim : -1;
      lab.textContent = kim >= 0 ? String((s.oy[kim] && s.oy[kim].ad) || '') + (s.oy[kim] && s.oy[kim].rol ? ' · ' + s.oy[kim].rol : '') : 'Anlatıcı';
      $('.d3-alt', kap).classList.toggle('kisi', kim >= 0); $('.d3-alt', kap).classList.toggle('k1', kim === 1);
      $$('.lx-hy-kisi', kap).forEach(function (q) { q.classList.toggle('talk', +q.getAttribute('data-k') === kim); q.classList.toggle('one', +q.getAttribute('data-k') === kim); });
      var g0 = kim >= 0 && $('.lx-hy-g' + kim, kap); if (G.kolYap && g0) G.kolYap(g0, /göster|ver|imzal|teslim|öde|uzat/i.test(t) ? 'isaret' : 'normal');
      yazdir(el, t, function () {
        j++;
        var sonra = function () { adim(); };
        if (ctx.oyna()) ctx.bekle(sonra, 900 / hiz()); else ctx.devam(sonra);
      });
    };
    ctx.devam(adim); adim();
  },
  h3sonuc: function (s, kap, ctx) {
    var n = $$('.d3-unsur li', kap).length, t = $('.d3-son p', kap).textContent.length;
    otomatik(ctx, (4200 + n * 1500 + t * 45) / hiz());
  },
  h3soru: function (s, kap, ctx) {
    var q = s.q, k = ctx.k, hoca = $('.d3-hoca', kap), geri = $('.d3-geri', kap), bitti = false;
    $$('[data-d3s]', kap).forEach(function (b) { b.onclick = function () {
      if (bitti) return; bitti = true;
      var ok = b.getAttribute('data-d3s') === '1';
      $$('[data-d3s]', kap).forEach(function (x) { x.disabled = true; if (x.getAttribute('data-d3s') === '1') x.classList.add('iyi'); });
      if (!ok) b.classList.add('zay');
      D3.s[k.id] = { d: ok ? 1 : 0, t: Date.now() }; d3Kaydet();
      if (G.ifadeYap) G.ifadeYap(hoca, ok ? 'rahat' : 'endise');
      if (G.kolYap) G.kolYap(hoca, ok ? 'kaldir' : 'normal');
      $('.d3-soru-h', kap).classList.add(ok ? 'evet' : 'hayir');
      $('.d3-balon', kap).textContent = ok ? 'Aynen öyle! Gerekçesine bir bakalım.' : 'Olmadı, ama tam da burası önemli. Birlikte bakalım.';
      var ac = q[3] || '', md = maddeler(ac)[0] || (k.m && k.m[0] && String(k.m[0][0])) || '', oz = '';
      (k.m || []).forEach(function (m) { if (!oz && md && String(m[0]).split(' ').slice(0, 2).join(' ') === md.split(' ').slice(0, 2).join(' ')) oz = m[1]; });
      var h = '<p class="d3-sonuc-y ' + (ok ? 'iyi' : 'zay') + '"><b>' + (ok ? 'Doğru.' : 'Yanlış.') + '</b> ' + (ok ? '' : 'Doğru cevap: <em>' + X(q[1][q[2]]) + '</em>. ') + terimVurgu(ac, k) + '</p>';
      if (!ok) {
        tekrarIsaretle(k.id);
        var ipucu = (cumle(k.a).filter(function (c) { return md && c.indexOf(md.split(' ')[0]) >= 0; })[0]) || cumle(k.a).filter(function (c) { var w = String(q[1][q[2]]).split(/\s+/).filter(function (x) { return x.length > 4; }); return w.some(function (x) { return c.indexOf(x) >= 0; }); })[0] || cumle(k.a)[0] || '';
        h += (md ? '<div class="d3-madde kucuk"><span class="d3-kitap" aria-hidden="true"></span><div><button type="button" class="d3-md buyuk" data-d3m="' + X(md) + '">' + X(md) + '</button>' + (oz ? '<p>' + X(kisalt(oz, 160)) + '</p>' : '') + '</div></div>' : '') +
          '<div class="d3-tekrar"><span>Kısa tekrar</span><p class="d3-tk-m">' + terimVurgu(ipucu, k) + '</p><button type="button" class="lx-btn ince" data-d3tk>↺ Tekrar izle</button></div><p class="d3-not">Bu konu "Tekrar zamanı" listesine eklendi.</p>';
      }
      h += '<div class="d3-ey"><button type="button" class="lx-btn" data-d3dv>Derse devam ›</button></div>';
      geri.innerHTML = h; geri.hidden = false;
      $('[data-d3dv]', geri).onclick = function () { ctx.ileri(); };
      var tk = $('[data-d3tk]', geri); if (tk) tk.onclick = function () { var p = $('.d3-tk-m', geri), html = p.innerHTML; p.classList.remove('oyna'); void p.offsetWidth; p.classList.add('oyna'); p.innerHTML = html; };
      if (ok && ctx.oyna()) ctx.bekle(ctx.ileri, (4200 + ac.length * 40) / hiz());
    }; });
  }
};
G.hikayeBagla = function (s, kap, ctx) { if (BAG[s.t]) BAG[s.t](s, kap, ctx); else if (eskiBag) eskiBag(s, kap, ctx); };

/* ---------------- 5 parçalı ders ekranı ---------------- */
var okundu = function (id) { var kut = K.kut || G.ls.get('kut', { ok: {} }); return !!(kut.ok && kut.ok[id]); };
var notlar = function (kid) { return (D3.not || []).filter(function (n) { return n.k === kid; }); };
var eskiHikaye = G.hikaye;
G.hikaye = function (konuId, sahneNo) {
  eskiHikaye.apply(this, arguments);
  var hy = $('#lx-sim-g .lx-hy'); if (!hy) return;
  var r = G.hikayeKonuBul(konuId); if (!r) return;
  var d = r.d, k = r.k, S = KONU[k.id] || [];
  var kap = hy.parentNode, w = D.createElement('div'); w.className = 'd3'; w.style.setProperty('--dr', d.renk);
  kap.insertBefore(w, hy);
  var tum = [], tamam = 0; d.kitap.forEach(function (b) { b.k.forEach(function (x) { tum.push(x); if (okundu(x.id)) tamam++; }); });
  var yuzde = tum.length ? Math.round(100 * tamam / tum.length) : 0;
  var sol = '<aside class="d3-sol" aria-label="Üniteler"><div class="d3-ders"><span class="d3-ikon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v18M7 21h10M4 7h16M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/></svg></span><b>' + X(d.ad) + '</b><div class="d3-ilerle"><i style="width:' + yuzde + '%"></i></div><em>%' + yuzde + ' · ' + tamam + '/' + tum.length + ' konu</em></div><ol class="d3-uniteler">' +
    d.kitap.map(function (b, bi) {
      var ac = b.k.some(function (x) { return x.id === k.id; }), bt = b.k.filter(function (x) { return okundu(x.id); }).length;
      return '<li class="' + (ac ? 'ac' : '') + '"><button type="button" class="d3-un" aria-expanded="' + ac + '"><span class="d3-un-n">' + (bi + 1) + '. Ünite</span><b>' + X(kisalt(b.b, 54)) + '</b><em>' + bt + '/' + b.k.length + '</em></button><ul>' +
        b.k.map(function (x) { var cur = x.id === k.id, ok = okundu(x.id); return '<li><button type="button" data-d3k="' + X(x.id) + '" class="' + (cur ? 'cur' : ok ? 'ok' : '') + '"' + (cur ? ' aria-current="true"' : '') + '><i aria-hidden="true">' + (cur ? '▶' : ok ? '✓' : '') + '</i><span>' + X(x.ad) + '</span></button></li>'; }).join('') + '</ul></li>';
    }).join('') + '</ol><div class="d3-rozet"><span aria-hidden="true">🏆</span><p>' + (tamam >= tum.length ? 'Ders tamamlandı, rozet senin!' : 'Bu dersi tamamla, rozet kazan! <b>' + (tum.length - tamam) + '</b> konu kaldı.') + '</p></div></aside>';
  var sag = '<aside class="d3-sag" aria-label="Ders notları"><section class="d3-p"><h4><span aria-hidden="true">📝</span> Ders notları</h4><div class="d3-sahne-not" aria-live="polite"></div><div class="d3-ey"><button type="button" class="lx-btn ince pri" data-d3not>📌 Bu sahneyi not al</button></div></section>' +
    '<section class="d3-p"><h4><span aria-hidden="true">💡</span> Kısa özet</h4><ul class="d3-ozet">' + (k.ozet || []).slice(0, 4).map(function (x) { return '<li>' + terimVurgu(x, k) + '</li>'; }).join('') + '</ul></section>' +
    '<section class="d3-p"><h4><span aria-hidden="true">📌</span> Notlarım</h4><ul class="d3-notlar"></ul></section>' +
    '<section class="d3-p"><h4><span aria-hidden="true">📄</span> Ek kaynaklar</h4><button type="button" class="lx-btn ince" data-d3pdf>⤓ Ders notunu indir (PDF)</button></section></aside>';
  var sek = '<section class="d3-alt-s"><nav role="tablist"><button type="button" role="tab" data-d3t="anl" aria-selected="true">▶ Konu anlatımı</button><button type="button" role="tab" data-d3t="soru" aria-selected="false">? Örnek sorular</button><button type="button" role="tab" data-d3t="ek" aria-selected="false">☆ Ekstra içerik</button></nav><div class="d3-tab"></div></section>';
  w.innerHTML = sol + '<div class="d3-orta"></div>' + sag + sek;
  $('.d3-orta', w).appendChild(hy);
  /* ünite listesi */
  $$('.d3-un', w).forEach(function (b) { b.onclick = function () { var li = b.parentNode, ac = !li.classList.contains('ac'); li.classList.toggle('ac', ac); b.setAttribute('aria-expanded', ac); }; });
  $$('[data-d3k]', w).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-d3k'); if (id !== k.id) G.hikaye(id); }; });
  var cur = $('[data-d3k].cur', w); if (cur) setTimeout(function () { cur.scrollIntoView({ block: 'nearest' }); }, 60);
  /* sekmeler */
  var tabCiz = function (t) {
    $$('[data-d3t]', w).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-d3t') === t); });
    var E = $('.d3-tab', w), h = '';
    if (t === 'anl') h = '<div class="d3-metin">' + cumle(k.a).map(function (c) { return terimVurgu(c, k); }).join(' ') + '</div>' + (k.alt || []).map(function (a) { return '<h5>' + X(a[0]) + '</h5><p class="d3-metin">' + terimVurgu(a[1], k) + '</p>'; }).join('');
    else if (t === 'soru') h = '<ol class="d3-sorular">' + (k.t || []).map(function (q, i) { return '<li data-d3q="' + i + '"><p>' + terimVurgu(q[0], k) + '</p><div class="d3-qs">' + q[1].map(function (o, j) { return '<button type="button" data-d3o="' + j + '"><i>' + 'ABCDE'[j] + '</i>' + X(o) + '</button>'; }).join('') + '</div><p class="d3-qa" hidden></p></li>'; }).join('') + '</ol>';
    else {
      h = '<div class="d3-ek">' + ((k.m || []).length ? '<div><h5>Kanun maddeleri</h5><ul class="d3-ml">' + k.m.map(function (m) { return '<li><button type="button" class="d3-md" data-d3m="' + X(m[0]) + '">' + X(m[0]) + '</button><span>' + X(m[1]) + '</span></li>'; }).join('') + '</ul></div>' : '') +
        ((k.kv || []).length ? '<div><h5>Kavramlar</h5><dl class="d3-kv">' + k.kv.map(function (q) { return '<dt>' + X(q[0]) + '</dt><dd>' + X(q[1]) + '</dd>'; }).join('') + '</dl></div>' : '') +
        (k.irac ? '<div><h5>IRAC</h5><dl class="d3-kv"><dt>Sorun</dt><dd>' + X(k.irac.i) + '</dd><dt>Kural</dt><dd>' + terimVurgu(k.irac.r, k) + '</dd><dt>Uygulama</dt><dd>' + X(k.irac.a) + '</dd><dt>Sonuç</dt><dd>' + X(k.irac.c) + '</dd></dl></div>' : '') +
        (((k.hata || []).length || (k.tuzak || []).length) ? '<div><h5>Sınavda dikkat</h5><ul class="d3-dk">' + (k.hata || []).map(function (x) { return '<li><b>' + X(x[0]) + '</b> → ' + X(x[1]) + '</li>'; }).join('') + (k.tuzak || []).map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + (k.ipucu || []).map(function (x) { return '<li class="ip">' + X(x) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>';
    }
    E.innerHTML = h;
    $$('[data-d3o]', E).forEach(function (b) { b.onclick = function () { var li = b.closest('li[data-d3q]'), q = k.t[+li.getAttribute('data-d3q')], j = +b.getAttribute('data-d3o'); if (li.classList.contains('bitti')) return; li.classList.add('bitti'); $$('[data-d3o]', li)[q[2]].classList.add('iyi'); if (j !== q[2]) b.classList.add('zay'); var a = $('.d3-qa', li); a.hidden = false; a.innerHTML = '<b>' + (j === q[2] ? 'Doğru.' : 'Yanlış.') + '</b> ' + terimVurgu(q[3] || '', k); }; });
  };
  $$('[data-d3t]', w).forEach(function (b) { b.onclick = function () { tabCiz(b.getAttribute('data-d3t')); }; });
  tabCiz('anl');
  /* sahne değişince ders notları */
  var sn = $('.lx-hy-sn', hy), simdi = function () { var m = /^(\d+)\s*\//.exec(sn.textContent || ''); return m ? +m[1] - 1 : 0; };
  var notCiz = function () {
    var i = simdi(), s = S[i] || {}, metin = typeof s.c === 'string' ? s.c : s.t === 'h3soru' ? s.q[0] : (s.c && s.c.join && typeof s.c[0] === 'string') ? s.c.join(' ') : '';
    var md = maddeler(metin), ter = s.terim || ((k.kv || []).filter(function (q) { return metin && metin.indexOf(q[0]) >= 0; })[0] || [])[0];
    $('.d3-sahne-not', w).innerHTML = '<span class="d3-sn">Sahne ' + (i + 1) + ' / ' + S.length + ' · ' + X(s.ad || '') + '</span>' + (metin ? '<p>' + terimVurgu(kisalt(metin, 240), k) + '</p>' : '<p class="d3-sil">Bu sahnede ' + X(String(s.ad || 'görsel anlatım').toLocaleLowerCase('tr')) + ' var.</p>') +
      (ter ? '<div class="d3-ter"><b>' + X(ter) + '</b><span>' + X(kisalt(((k.kv || []).filter(function (q) { return q[0] === ter; })[0] || [0, ''])[1], 120)) + '</span></div>' : '') +
      (md.length ? '<div class="d3-mdl">' + md.map(function (m) { return '<button type="button" class="d3-md" data-d3m="' + X(m) + '">' + X(m) + '</button>'; }).join('') + '</div>' : '');
    $$('[data-d3k].cur', w).forEach(function () { });
  };
  var notListe = function () {
    var L2 = notlar(k.id), E = $('.d3-notlar', w);
    E.innerHTML = L2.length ? L2.map(function (n, j) { return '<li><button type="button" data-d3git="' + n.i + '"><b>Sahne ' + (n.i + 1) + '</b> ' + X(kisalt(n.m, 90)) + '</button><button type="button" class="d3-x" data-d3sil="' + n.t + '" aria-label="Notu sil">×</button></li>'; }).join('') : '<li class="d3-bos">Henüz not yok. Önemli bir sahnede "Bu sahneyi not al" de.</li>';
    $$('[data-d3git]', E).forEach(function (b) { b.onclick = function () { var dot = $$('[data-hn]', hy)[+b.getAttribute('data-d3git')]; if (dot) dot.click(); }; });
    $$('[data-d3sil]', E).forEach(function (b) { b.onclick = function () { var t = +b.getAttribute('data-d3sil'); D3.not = D3.not.filter(function (n) { return n.t !== t; }); d3Kaydet(); notListe(); }; });
  };
  $('[data-d3not]', w).onclick = function () {
    var i = simdi(), s = S[i] || {}, metin = typeof s.c === 'string' ? s.c : s.t === 'h3soru' ? s.q[0] : (s.c && s.c.join && typeof s.c[0] === 'string') ? s.c.join(' ') : (s.ad || '');
    var n = { k: k.id, i: i, ad: s.ad || '', m: metin, md: maddeler(metin).join(', '), t: Date.now() };
    D3.not = (D3.not || []).concat([n]).slice(-300); d3Kaydet();
    try { var kut = K.kut || G.ls.get('kut', { not: {} }); kut.not = kut.not || {}; var sat = '• [Sahne ' + (i + 1) + (n.md ? ' · ' + n.md : '') + '] ' + kisalt(metin, 220); kut.not[k.id] = ((kut.not[k.id] ? kut.not[k.id] + '\n' : '') + sat).slice(0, 4000); G.ls.set('kut', kut); } catch (e) { }
    notListe(); if (G.toast) G.toast('Sahne not defterine eklendi.');
    var b = $('[data-d3not]', w); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  };
  $('[data-d3pdf]', w).onclick = function () { pdf(d, k); };
  new MutationObserver(notCiz).observe(sn, { childList: true, characterData: true, subtree: true });
  notCiz(); notListe();
};

/* ---------------- madde penceresi ---------------- */
var kanunKisa = function (m) { return String(m).split(' ')[0]; };
var numara = function (m) { var x = /(\d+)/.exec(String(m)); return x ? x[1] : ''; };
var maddePencere = function (m) {
  var ac = $('.d3-mp'); if (ac) ac.remove();
  var hy = $('#lx-sim-g .lx-hy'), kid = null; var kutuk = $('[data-d3k].cur'); if (kutuk) kid = kutuk.getAttribute('data-d3k');
  var r = kid ? G.hikayeKonuBul(kid) : null, k = r && r.k;
  var kk = kanunKisa(m), nn = numara(m), oz = '', ilgili = [], baska = [];
  var nz = function (x) { return String(x).replace(/\s+/g, ' ').trim().toLocaleUpperCase('tr'); }, tam = nz(m), ekli = /\//.test(m);
  var esit = function (x) { var y = nz(x); if (y === tam) return true; return !ekli && kanunKisa(x) === kk && numara(x) === nn && !/\//.test(String(x)); };
  if (k) {
    (k.m || []).forEach(function (q) { if (!oz && esit(q[0])) oz = q[1]; });
    ilgili = (k.kv || []).filter(function (q) { return String(q[1]).indexOf(kk + ' ' + nn) >= 0; }).slice(0, 3);
  }
  (L.DERS2 || []).forEach(function (d) { (d.kitap || []).forEach(function (b) { (b.k || []).forEach(function (x) { if (k && x.id === k.id) return; if ((x.m || []).some(function (q) { return esit(q[0]); })) { baska.push({ d: d, k: x }); if (!oz) { var y = (x.m || []).filter(function (q) { return esit(q[0]); })[0]; if (y) oz = y[1]; } } }); }); });
  var kaynak = L.atifCoz && L.atifCoz(m);
  var p = D.createElement('div'); p.className = 'd3-mp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', m + ' madde penceresi');
  p.innerHTML = '<div class="d3-mp-k"><button type="button" class="d3-mp-x" aria-label="Kapat">×</button><span class="d3-kitap buyuk" aria-hidden="true"></span><span class="d3-mp-et">Madde penceresi</span><h3>' + X(m) + '</h3>' +
    (oz ? '<p class="d3-mp-oz">' + X(oz) + '</p><p class="d3-mp-u">Madde özüdür, resmî metin değildir.</p>' : '<p class="d3-mp-oz">Bu madde için kayıtlı bir öz bulunamadı.</p>') +
    (ilgili.length ? '<h5>İlgili kavramlar</h5><dl>' + ilgili.map(function (q) { return '<dt>' + X(q[0]) + '</dt><dd>' + X(kisalt(q[1], 140)) + '</dd>'; }).join('') + '</dl>' : '') +
    (baska.length ? '<h5>Bu madde başka hangi konularda?</h5><ul>' + baska.slice(0, 6).map(function (x) { return '<li><button type="button" data-d3mk="' + X(x.k.id) + '"><b>' + X(x.k.ad) + '</b><span>' + X(x.d.ad) + '</span></button></li>'; }).join('') + '</ul>' : '') +
    '<div class="d3-ey">' + (kaynak && G.maddeKart ? '<button type="button" class="lx-btn ince" data-d3kk>Kaynak kartı</button>' : '') + '<a class="lx-btn ince" href="https://www.mevzuat.gov.tr/" target="_blank" rel="noopener">Resmî metin: mevzuat.gov.tr ↗</a></div></div>';
  (hy ? $('#lx-sim') || D.body : D.body).appendChild(p);
  var kapat = function () { p.classList.add('kap'); setTimeout(function () { p.remove(); }, 200); D.removeEventListener('keydown', esc); };
  var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } }; D.addEventListener('keydown', esc);
  $('.d3-mp-x', p).onclick = kapat; p.onclick = function (e) { if (e.target === p) kapat(); };
  var kb = $('[data-d3kk]', p); if (kb) kb.onclick = function () { kapat(); G.maddeKart(m); };
  $$('[data-d3mk]', p).forEach(function (b) { b.onclick = function () { kapat(); G.hikaye(b.getAttribute('data-d3mk')); }; });
  setTimeout(function () { $('.d3-mp-x', p).focus(); }, 30);
};
D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-d3m]'); if (!b) return; e.preventDefault(); e.stopPropagation(); maddePencere(b.getAttribute('data-d3m')); }, true);
G.maddePencere = maddePencere;

/* ---------------- yazdırılabilir ders notu ---------------- */
var pdf = function (d, k) {
  var n = notlar(k.id), tarih = new Date().toLocaleDateString('tr-TR');
  var css = 'body{font:12pt/1.5 Georgia,serif;color:#1d1a1b;margin:18mm}h1{font:700 20pt/1.2 Arial,sans-serif;margin:0 0 4px;color:' + d.renk + '}h2{font:700 13pt Arial,sans-serif;border-bottom:2px solid ' + d.renk + ';padding-bottom:3px;margin:18px 0 8px}.ust{font:9pt Arial,sans-serif;color:#666;margin-bottom:14px}ul{margin:0;padding-left:18px}li{margin:3px 0}dt{font-weight:700;margin-top:6px}dd{margin:0 0 4px 0}.md{font:700 10pt monospace;color:' + d.renk + '}.not{background:#FFF8E6;border-left:3px solid #E2B53C;padding:6px 10px;margin:6px 0}.alt{font:8.5pt Arial,sans-serif;color:#777;margin-top:24px;border-top:1px solid #ccc;padding-top:6px}';
  var h = '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>' + X(k.ad) + ' · ders notu</title><style>' + css + '</style></head><body>' +
    '<h1>' + X(k.ad) + '</h1><div class="ust">' + X(d.ad) + ' · Acadex LexLab ders notu · ' + tarih + '</div>' +
    ((k.ozet || []).length ? '<h2>Kısa özet</h2><ul>' + k.ozet.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul>' : '') +
    ((k.m || []).length ? '<h2>Kanun maddeleri</h2><ul>' + k.m.map(function (m) { return '<li><span class="md">' + X(m[0]) + '</span> — ' + X(m[1]) + '</li>'; }).join('') + '</ul>' : '') +
    ((k.kv || []).length ? '<h2>Kavramlar</h2><dl>' + k.kv.map(function (q) { return '<dt>' + X(q[0]) + '</dt><dd>' + X(q[1]) + '</dd>'; }).join('') + '</dl>' : '') +
    (k.irac ? '<h2>Örnek olay (IRAC)</h2><dl><dt>Sorun</dt><dd>' + X(k.irac.i) + '</dd><dt>Kural</dt><dd>' + X(k.irac.r) + '</dd><dt>Uygulama</dt><dd>' + X(k.irac.a) + '</dd><dt>Sonuç</dt><dd>' + X(k.irac.c) + '</dd></dl>' : '') +
    (((k.hata || []).length || (k.tuzak || []).length) ? '<h2>Sınavda dikkat</h2><ul>' + (k.hata || []).map(function (x) { return '<li><b>' + X(x[0]) + '</b> → ' + X(x[1]) + '</li>'; }).join('') + (k.tuzak || []).map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul>' : '') +
    (n.length ? '<h2>Notlarım</h2>' + n.map(function (x) { return '<div class="not"><b>Sahne ' + (x.i + 1) + (x.md ? ' · ' + X(x.md) : '') + '</b><br>' + X(x.m) + '</div>'; }).join('') : '') +
    '<div class="alt">Taslak içerik, hukuk editörü onayı bekliyor. Madde özleri resmî metin değildir; resmî metin için mevzuat.gov.tr.</div></body></html>';
  var f = D.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  D.body.appendChild(f);
  var w = f.contentWindow; w.document.open(); w.document.write(h); w.document.close();
  setTimeout(function () { try { w.focus(); w.print(); } catch (e) { } setTimeout(function () { f.remove(); }, 2000); }, 300);
  if (G.toast) G.toast('Yazdırma penceresinde "PDF olarak kaydet"i seç.');
};
})();
