/* ===================== LexLab EK 5 (07.12.2026): GİRİŞ HOLÜ KARTLARI · "Bugün" şeridi · animasyonlu kart illüstrasyonları =====================
   lexlab-ek2.js'in kapı kartlarını (Öğren / Uygula / Sına) üzerine kurar; çekirdeğe dokunmaz.
   · Bugün şeridi: kaldığın yerden devam, günlük hedef ve seri, HMGS durumu, günün sorusu (her gün aynı soru, cevap kaydedilir)
   · Kartlar: eşit yükseklik, renkli rozet, ilerleme çubuğu, tek tip "Başla / Devam et" düğmesi, küçük animasyonlu SVG illüstrasyon
   · Sına grubu 4 karta tamamlanır: HMGS Merkezi, Hâkim-savcı, Günün denemesi, İlerleme raporu
   Hareket azaltma tercihinde illüstrasyonlar durağan kalır. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.K) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X;
var gunKey = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var oran = function (a, b) { return b ? Math.max(0, Math.min(1, a / b)) : 0; };

/* ---------------- illüstrasyonlar (64 × 48) ---------------- */
var IL = {
  'f:katalog': '<rect x="10" y="10" width="44" height="30" rx="3" class="a2"/><path d="M32 12v26" class="c"/><path class="sayfa" d="M32 12 C40 10 48 11 52 13 V38 C48 36 40 36 32 38 Z"/><path d="M15 18h12M15 23h12M15 28h9" class="c"/>',
  'f:tahta': '<rect x="8" y="8" width="48" height="30" rx="3" class="a2"/><path class="oyna" d="M28 16 L40 23 L28 30 Z"/><path d="M24 44h16M32 38v6" class="c"/>',
  'yk': '<path class="yol" d="M8 40 C18 38 16 26 28 24 S44 14 56 8"/><circle cx="8" cy="40" r="3" class="a"/><circle cx="56" cy="8" r="3" class="a"/><circle class="gezen" r="3.2"><animateMotion dur="3.6s" repeatCount="indefinite" path="M8 40 C18 38 16 26 28 24 S44 14 56 8"/></circle>',
  'a:ag': '<path class="bag" d="M14 14 L48 12 M14 14 L30 38 M48 12 L30 38"/><circle cx="14" cy="14" r="5" class="dug d1"/><circle cx="48" cy="12" r="5" class="dug d2"/><circle cx="30" cy="38" r="5" class="dug d3"/>',
  'a:dilekce': '<rect x="14" y="6" width="32" height="38" rx="3" class="a2"/><path class="yazi" d="M19 16h22M19 22h22M19 28h16M19 34h12"/><g class="kalem"><path d="M44 30 l8 -14 l4 2 l-8 14 l-5 2z" class="a"/></g>',
  'a:sure': '<g class="kum"><path d="M20 6h24M20 42h24" class="c"/><path d="M22 8 C22 20 30 22 30 24 C30 26 22 28 22 40 H42 C42 28 34 26 34 24 C34 22 42 20 42 8 Z" class="a2"/><path class="kum-u" d="M24 10 H40 C40 18 33 21 32 23 C31 21 24 18 24 10Z"/><path class="kum-a" d="M24 39 H40 C40 33 35 30 32 29 C29 30 24 33 24 39Z"/></g>',
  'a:gorev': '<path d="M10 42h44M14 42V20l18-12 18 12v22" class="a2"/><rect x="28" y="30" width="8" height="12" class="a"/><rect class="isik i1" x="19" y="24" width="5" height="5"/><rect class="isik i2" x="40" y="24" width="5" height="5"/>',
  'a:moot': '<rect x="10" y="38" width="30" height="5" rx="2" class="a2"/><g class="tokmak"><rect x="30" y="8" width="20" height="9" rx="2" class="a"/><rect x="38" y="16" width="4" height="20" rx="2" class="a"/></g><path class="dalga" d="M16 34 q4 -3 8 0"/>',
  'a:hmgs': '<rect x="14" y="6" width="36" height="38" rx="3" class="a2"/><path class="tik t1" d="M20 16l3 3 6-6"/><path class="tik t2" d="M20 26l3 3 6-6"/><path class="tik t3" d="M20 36l3 3 6-6"/><path d="M33 16h11M33 26h11M33 36h8" class="c"/>',
  'ek:rapor': '<path d="M8 42h48" class="c"/><rect class="cub b1" x="14" y="22" width="7" height="20"/><rect class="cub b2" x="26" y="12" width="7" height="30"/><rect class="cub b3" x="38" y="28" width="7" height="14"/><rect class="cub b4" x="50" y="18" width="5" height="24"/>',
  'an:hsy': '<path d="M32 8v32M20 42h24" class="c"/><g class="terazi"><path d="M12 16h40" class="c"/><path d="M12 16 l-6 12 h12 z M52 16 l-6 12 h12 z" class="a2"/></g><circle cx="32" cy="8" r="3" class="a"/>',
  'an:usul': '<rect x="12" y="10" width="40" height="32" rx="4" class="a2"/><path d="M12 18h40M22 6v8M42 6v8" class="c"/><path class="yazi" d="M18 25h12M18 31h12M18 37h8"/><rect class="a tak" x="36" y="25" width="10" height="10" rx="2.5"/>',
  'an:deneme': '<circle cx="32" cy="26" r="16" class="a2"/><path d="M28 6h8M32 6v4" class="c"/><path class="ibre" d="M32 26 L32 14"/><circle cx="32" cy="26" r="2.5" class="a"/>'
};
var ilSVG = function (k) { return IL[k] ? '<svg class="an-il" viewBox="0 0 64 48" aria-hidden="true">' + IL[k] + '</svg>' : ''; };

/* ---------------- ek kartlar ---------------- */
var EKKART = [
  { k: 'an:usul', g: 'uygula', c: '#3E5C88', b: 'Usul Masası', s: 'Süre hesaplayıcı (resmî ve adli tatil dahil), görev-yetki bulucu, kanun yolu zinciri, animasyonlu dilekçe örnekleri.', ic: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h4"/>', git: function () { if (G.usul) G.usul('sure'); }, p: function () { var u = G.ls && G.ls.get('usul', null); return u && u.gecmis && u.gecmis.length ? [u.gecmis.length, 0, 'takip'] : null; } },
  { k: 'an:hsy', g: 'sina', c: '#7A1F2B', b: 'Hâkim-savcı modu', s: 'Yazılı simülasyon (4 yanlış 1 doğru), 7 kişilik mülakat kurulu ve klasik yazılı olaylar.', ic: '<path d="M12 3v18M6 21h12M4 8h16M4 8l-2 6h6zM20 8l-2 6h6z"/>', git: function () { G.hmgs('hsy'); }, p: function () { var h = K.hm && K.hm.hsy; return h ? [h.deneme.length + h.mulakat.length, 0, 'prova'] : null; } },
  { k: 'an:deneme', g: 'sina', c: '#B9821F', b: 'Günün denemesi', s: 'ÖSYM dağılımına göre 20 soru, 26 dakika. Her gün kısa bir sınav provası.', ic: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', git: function () { G.hmgs('sinav'); }, p: function () { var g = gunKey(), n = ((K.hm && K.hm.gecmis) || []).filter(function (x) { return x.mod === 'sinav' && gunKey(x.t) === g; }).length; return [n ? 1 : 0, 1, 'bugün']; } }
];

/* ---------------- Bugün şeridi ---------------- */
var gununSorusu = function () {
  var B = (L.HMGS2 || []).filter(function (q) { return !q.eski; }).concat(L.HMGS_EK || []); if (!B.length) return null;
  var g = gunKey(), h = 7; g.split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; });
  return B[h % B.length];
};
var devamBul = function () {
  var KH = K.hikaye || {}, son = KH.son, r = son && G.hikayeKonuBul ? G.hikayeKonuBul(son.k) : null;
  if (r) { var izl = (KH.izl || {})[son.k] || 0; return { t: 'Animasyonlu ders', b: r.k.ad, s: r.d.ad + (izl ? ' · ' + izl + '. sahne' : ''), c: r.d.renk, git: function () { G.hikaye(son.k, KH.puan && KH.puan[son.k] ? 0 : Math.max(0, izl - 1)); } };
  }
  var d = (L.DERS2 || [])[0]; if (!d) return null;
  var k = d.kitap[0].k[0];
  return { t: 'İlk adım', b: k.ad, s: d.ad + ' · konu sayfası', c: d.renk, git: function () { G.dersGit(d.id, k.id, 'konu'); } };
};
var bugunHTML = function () {
  var HM = K.hm || {}, seri = HM.seri || {}, bug = seri[gunKey()] || 0, hedef = (HM.ayar && HM.ayar.gunluk) || 40, s = G.EK && G.EK.seri ? G.EK.seri() : { n: 0 };
  var dv = devamBul(), son = (K.hmgs || []).slice(-1)[0], q = gununSorusu(), cev = G.ls.get('anGun', {}), cv = cev.g === gunKey() ? cev.s : null;
  var r = 22, c = 2 * Math.PI * r, o = oran(bug, hedef);
  var h = '<section class="an-bugun" aria-label="Bugün">';
  h += '<div class="an-bt an-dv"' + (dv ? ' style="--c:' + dv.c + '"' : '') + '><span class="k">' + (dv ? X(dv.t) : 'başla') + ' · kaldığın yer</span>' + (dv ? '<b>' + X(dv.b) + '</b><small>' + X(dv.s) + '</small><button type="button" class="an-cta" data-an-dv>Devam et <i>→</i></button>' : '') + '</div>';
  h += '<div class="an-bt an-hd"><svg viewBox="0 0 56 56" class="an-hlk" aria-hidden="true"><circle cx="28" cy="28" r="' + r + '" class="z"/><circle cx="28" cy="28" r="' + r + '" class="y" style="stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + (c * (1 - o)).toFixed(1) + '"/></svg><div><span class="k">günlük hedef</span><b>' + bug + ' / ' + hedef + ' soru</b><small>' + (s.n ? '🔥 ' + s.n + ' gün seri' + (s.bugun ? '' : ' · bugün sürdür') : 'Bugün seriyi başlat') + '</small></div></div>';
  h += '<div class="an-bt an-hm"><span class="k">HMGS</span><b>' + (son ? '%' + Math.round(son.d / Math.max(1, son.n) * 100) + ' son çalışma' : 'Henüz deneme yok') + '</b><small>' + (son ? son.d + ' / ' + son.n + ' doğru' : '120 soru · 155 dk · baraj 70') + '</small><button type="button" class="an-cta ince" data-an-hm>Merkeze git <i>→</i></button></div>';
  if (q) {
    h += '<div class="an-bt an-gs"><span class="k">günün sorusu · ' + X((L.HMGS_AYAR && L.HMGS_AYAR.ad && L.HMGS_AYAR.ad[q.ders]) || q.ders) + '</span><p>' + X(q.s) + '</p><div class="an-gs-o">' + q.o.map(function (t, i) { var cls = cv == null ? '' : i === q.d ? ' iyi' : i === cv ? ' zay' : ''; return '<button type="button" data-an-gs="' + i + '" class="' + cls + '"' + (cv != null ? ' disabled' : '') + '><b>' + 'ABCDE'[i] + '</b>' + X(t) + '</button>'; }).join('') + '</div><small class="an-gs-a"' + (cv == null ? ' hidden' : '') + '>' + X(q.a || '') + '</small></div>';
  }
  return h + '</section>';
};

/* ---------------- kartları yeniden düzenle ---------------- */
var kapiAnahtar = function (b) { if (b.hasAttribute('data-an')) return b.getAttribute('data-an'); if (b.hasAttribute('data-fakulte')) return 'f:' + b.getAttribute('data-fakulte'); if (b.hasAttribute('data-yk-lobi')) return 'yk'; if (b.hasAttribute('data-arac')) return 'a:' + b.getAttribute('data-arac'); if (b.hasAttribute('data-ek-kapi')) return 'ek:' + b.getAttribute('data-ek-kapi'); return ''; };
var duzenle = function (m) {
  var kap = $('.lx-kapilar.ek-kapi', m); if (!kap || kap.classList.contains('an')) return;
  kap.classList.add('an');
  /* Sına grubunu tamamla */
  var gruplar = $$('.ek-kg', kap), sina = gruplar[2] && $('.ek-kg-l', gruplar[2]), uyg = gruplar[1] && $('.ek-kg-l', gruplar[1]);
  if (sina) {
    var rapor = $('[data-ek-kapi="rapor"]', sina);
    EKKART.forEach(function (e, j) {
      if (e.g === 'uygula' && !uyg) return;
      var b = D.createElement('button'); b.type = 'button'; b.className = 'lx-kapi ek-kk'; b.setAttribute('data-an', e.k); b.style.setProperty('--c', e.c);
      var p = e.p();
      b.innerHTML = '<span class="ek-hk" aria-hidden="true"><svg class="h" viewBox="0 0 52 52"><circle class="zemin" cx="26" cy="26" r="22"/><circle class="dolu" cx="26" cy="26" r="22"/></svg><svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + e.ic + '</svg></span><b>' + X(e.b) + '</b><span>' + X(e.s) + '</span><span class="ek-et">' + (p && p[1] ? (p[0] >= p[1] ? 'tamam ✓' : 'başla') : p && p[0] ? 'devam et · ' + p[0] + ' ' + p[2] : 'başla') + '</span>';
      b.style.setProperty('--p', p && p[1] ? String(oran(p[0], p[1])) : '0');
      b.onclick = e.git;
      if (e.g === 'uygula') uyg.insertBefore(b, uyg.firstChild); else if (rapor) sina.insertBefore(b, rapor); else sina.appendChild(b);
    });
  }
  /* her karta illüstrasyon ve tek tip düğme */
  $$('.ek-kk', kap).forEach(function (b, i) {
    var a = kapiAnahtar(b); b.classList.add('an-k'); b.style.setProperty('--s', i);
    if (!$('.an-il', b)) b.insertAdjacentHTML('beforeend', ilSVG(a));
    var et = $('.ek-et', b); if (et && !et.classList.contains('an-et')) {
      var t = et.textContent, m2 = t.match(/·\s*(\d+)\s*\/\s*(\d+)/), pr = t.match(/%(\d+)/), devam = /devam/.test(t), tamam = /tamam/.test(t), kesfet = /keşfet/.test(t);
      et.classList.add('an-et');
      et.innerHTML = '<span class="an-et-b">' + (tamam ? 'Tekrar et' : devam ? 'Devam et' : kesfet ? 'Keşfet' : 'Başla') + ' <i>→</i></span>' + (m2 ? '<span class="an-et-s">' + m2[1] + ' / ' + m2[2] + '</span>' : pr ? '<span class="an-et-s">%' + pr[1] + '</span>' : '');
      if (devam || tamam) et.classList.add('devam');
    }
  });
  /* Bugün şeridi */
  if (!$('.an-bugun', m)) {
    kap.insertAdjacentHTML('beforebegin', bugunHTML());
    var bs = $('.an-bugun', m);
    var dv = devamBul(), bd = $('[data-an-dv]', bs); if (bd && dv) bd.onclick = dv.git;
    var bh = $('[data-an-hm]', bs); if (bh) bh.onclick = function () { G.hmgs('pano'); };
    var q = gununSorusu();
    $$('[data-an-gs]', bs).forEach(function (b) { b.onclick = function () {
      var i = +b.getAttribute('data-an-gs'); G.ls.set('anGun', { g: gunKey(), s: i });
      $$('[data-an-gs]', bs).forEach(function (x) { var j = +x.getAttribute('data-an-gs'); x.disabled = true; if (j === q.d) x.classList.add('iyi'); else if (j === i) x.classList.add('zay'); });
      var a = $('.an-gs-a', bs); a.hidden = false; a.textContent = (i === q.d ? 'Doğru! ' : 'Doğrusu ' + 'ABCDE'[q.d] + '. ') + (q.a || '');
      if (K.hm && K.hm.seri) { var g = gunKey(); K.hm.seri[g] = (K.hm.seri[g] || 0) + 1; G.ls.set('hm', K.hm); }
    }; });
  }
};
var asilCiz = G.ciz;
G.ciz = function () {
  var r = asilCiz.apply(this, arguments);
  try { if (G.S && G.S.ekran === 'lobi') duzenle($('#lx-main')); } catch (e) { setTimeout(function () { throw e; }); }
  return r;
};
if (G.S && G.S.ekran === 'lobi') duzenle($('#lx-main'));
})();
