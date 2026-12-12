/* ===================== LexLab · MOOT COURT GİRİŞİ: DURUŞMA SALONU + DAVA DOSYALARI (12.12.2026) =====================
   G.moot() (vaka seçilmeden) artık bu sayfayı açar; G.moot(id) duruşmanın kendisi, değişmedi.
   · üstte canlı duruşma salonu (G.sahneSalon): hâkim sorular sorar (balon), tokmak vurur; cam kartlarda başlık,
     skor (savunulan / ortalama / en iyi) ve "Rastgele dava"
   · süzgeç: arama, alan, rol (müdafi / katılan / davacı / davalı / başvurucu / borçlu vekili), mahkeme, yalnız savunulmamış
   · davalar dosya klasörü: aynı meselenin üç olgusu (L.MOOT_AILE → vaka.aile) tek klasörde sekme; sekmede kilit olgu
     ve olgu adı, "SAVUNULDU 85" damgası
   · rastgele dava çekilişi: tokmak vurur, dosyalar karışır, biri masaya düşüp açılır (önce savunulmamış)
   Puan/kayıt çekirdekte (K.moot); bu dosya yalnız okur. Hareket azaltmada canlandırma yok.
   Kaynak: acadex tasarım/hukuk/lexlab-moot2.js */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.moot || !G.mootVakalar) return;
var L = G.L, D = document, $ = G.$, $$ = G.$$, X = G.X;
var ALAN = { ceza: 'Ceza', cmk: 'Ceza muhakemesi', ozel: 'Özel hukuk', aile: 'Aile ve miras', is: 'İş hukuku', ticaret: 'Ticaret ve icra', idare: 'İdare ve vergi', anayasa: 'Anayasa ve AİHM' };
var ROL = { mudafi: 'Müdafi', katilan: 'Katılan vekili', davaci: 'Davacı vekili', davali: 'Davalı vekili', basvurucu: 'Başvurucu vekili', borclu: 'Borçlu vekili', diger: 'Diğer' };
var rolOf = function (t) { t = String(t || ''); return /müdafi/i.test(t) ? 'mudafi' : /katılan/i.test(t) ? 'katilan' : /davacı/i.test(t) ? 'davaci' : /davalı/i.test(t) ? 'davali' : /başvurucu/i.test(t) ? 'basvurucu' : /borçlu/i.test(t) ? 'borclu' : 'diger'; };
var RM = function () { return !!G.RM; };
var puan = function () { var m = (G.K && G.K.moot) || {}; return m.puan || {}; };
var filtre = { q: '', alan: '', rol: '', mahkeme: '', yeni: false };
var secili = {};   /* klasör → seçili olgu (vaka id) */

/* aynı meselenin olguları tek klasörde */
var klasorler = function (V) {
  var M = {}, sira = [];
  V.forEach(function (v) {
    var k = v.aile || v.id;
    if (!M[k]) { M[k] = { id: k, ad: v.aile ? v.ad.slice(0, v.ad.lastIndexOf(' · ')) : v.ad, alan: v.alan, mahkeme: v.mahkeme, taraf: v.taraf, renk: v.renk, v: [] }; sira.push(k); }
    M[k].v.push(v);
  });
  return sira.map(function (k) { return M[k]; });
};
var olguAd = function (v) { return v.aile ? v.ad.slice(v.ad.lastIndexOf(' · ') + 3) : ''; };
var uyar = function (v) {
  var q = filtre.q;
  return (!filtre.alan || v.alan === filtre.alan) && (!filtre.rol || rolOf(v.taraf) === filtre.rol) && (!filtre.mahkeme || v.mahkeme === filtre.mahkeme) &&
    (!filtre.yeni || puan()[v.id] == null) && (!q || (v.ad + ' ' + v.olay + ' ' + v.mahkeme + ' ' + v.taraf + ' ' + (v.ek || '')).toLocaleLowerCase('tr').indexOf(q) >= 0);
};
var damga = function (p) { return p == null ? '' : '<span class="mf-damga" data-d="' + (p >= 80 ? 'iyi' : p >= 55 ? 'orta' : 'zay') + '">SAVUNULDU · ' + p + '</span>'; };
var kisaMah = function (m) { return String(m || '').replace(/^Acadex\s+/, '').replace(/ Mahkemesi$/, '').replace(/\(bireysel başvuru\)/, '· bireysel'); };

/* ---------------- salon sahnesi ---------------- */
var SORU = ['Sayın vekil, açılış konuşmanızı alalım.', 'Talebiniz ve dayanağınız nedir?', 'Karşı tarafın itirazına cevabınız?', 'Son sözünüzü alalım, kısa tutun.'];
var salon = function () {
  var d = (L.DOSYA || []).filter(function (x) { return x.kat === 'ceza' && x.kisi && !x.yazili && x.heyet; })[0] || (L.DOSYA || []).filter(function (x) { return x.kisi && !x.yazili; })[0];
  var s = d && G.sahneSalon ? G.sahneSalon(d, 'avukat') : '';
  if (!s) return '';
  var ek = '<g class="mh-tokmak" transform="translate(556 296) scale(.7)"><rect x="-26" y="6" width="40" height="9" rx="3" fill="#5A3421" stroke="#2A1408" stroke-width="1.5"/><g class="mh-tk"><rect x="2" y="-4" width="40" height="5" rx="2.5" fill="#94603F" stroke="#2A1408" stroke-width="1.2"/><rect x="-14" y="-13" width="18" height="22" rx="4" fill="#7A4A2F" stroke="#2A1408" stroke-width="1.5"/></g><ellipse class="mh-dalga" cx="-6" cy="6" rx="14" ry="5" fill="none" stroke="#FFD27A" stroke-width="2.5"/></g>' +
    '<g class="mh-balon" transform="translate(492 92)"><path d="M0 0 h320 a12 12 0 0 1 12 12 v34 a12 12 0 0 1 -12 12 h-282 l-26 18 l8 -18 h-20 a12 12 0 0 1 -12 -12 v-34 a12 12 0 0 1 12 -12z" fill="#FFFDF8" stroke="#2A1A12" stroke-width="2.5"/><text x="18" y="36" font-family="Instrument Sans,system-ui,sans-serif" font-size="17" font-weight="700" fill="#2A1A12">' + X(SORU[0]) + '</text></g>';
  return s.replace(/<\/svg>\s*$/, ek + '</svg>').replace('<svg class="lx-salon', '<svg preserveAspectRatio="xMidYMid slice" class="lx-salon');
};

/* ---------------- sayfa ---------------- */
var ciz = function (g) {
  var V = G.mootVakalar(), P = puan(), biten = V.filter(function (v) { return P[v.id] != null; }), ort = biten.length ? Math.round(biten.reduce(function (t, v) { return t + P[v.id]; }, 0) / biten.length) : 0, enI = biten.reduce(function (m, v) { return Math.max(m, P[v.id]); }, 0);
  var say = function (f) { return V.filter(f).length; };
  var mah = {}; V.forEach(function (v) { mah[v.mahkeme] = (mah[v.mahkeme] || 0) + 1; });
  var mahL = Object.keys(mah).sort(function (a, b) { return mah[b] - mah[a] || a.localeCompare(b, 'tr'); });
  var cip = function (ad, deger, etiket, n) { return '<button type="button" class="mh-cip" data-mf-' + ad + '="' + deger + '" aria-pressed="' + (filtre[ad] === deger) + '">' + X(etiket) + ' <i>' + n + '</i></button>'; };
  g.innerHTML = '<div class="mf">' +
    '<section class="mh" aria-label="Moot court salonu"><div class="mh-sahne">' + salon() + '</div>' +
      '<div class="mh-bas"><span class="k">moot court · TBB kurgusal duruşma biçimi</span><h2>Kürsünün karşısında</h2><p>' + V.length + ' vaka. Açılış, hâkim sorusu, karşı tarafın itirazı ve son söz; her tur 50 saniye. Aynı mesele üç farklı olguyla gelir: olgu değişince doğru savunma da değişir.</p></div>' +
      '<div class="mh-skor"><div><b>' + biten.length + '<small> / ' + V.length + '</small></b><span>savunuldu</span></div><div><b>' + (biten.length ? ort : '—') + '</b><span>ortalama</span></div><div><b>' + (biten.length ? enI : '—') + '</b><span>en iyi</span></div>' +
        '<button type="button" class="mh-rast" data-mf-rast><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h10M14 4l6 6M11 7l6 6M8.5 9.5l6 6M3 16l7-7"/></svg>Rastgele dava</button></div>' +
    '</section>' +
    '<div class="mh-f" role="search">' +
      '<label class="mh-ara"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" data-mf-q placeholder="Vaka ara: kira, meşru savunma, kınama…" value="' + X(filtre.q) + '" aria-label="Vaka ara"></label>' +
      '<label class="mh-sel"><span>Mahkeme</span><select data-mf-mah aria-label="Mahkeme"><option value="">Hepsi (' + V.length + ')</option>' + mahL.map(function (m) { return '<option value="' + X(m) + '"' + (filtre.mahkeme === m ? ' selected' : '') + '>' + X(m) + ' (' + mah[m] + ')</option>'; }).join('') + '</select></label>' +
      '<label class="mh-yeni"><input type="checkbox" data-mf-yeni' + (filtre.yeni ? ' checked' : '') + '> yalnız savunulmamış</label>' +
      '<div class="mh-satir" role="group" aria-label="Alan"><span class="mh-et">alan</span>' + cip('alan', '', 'Hepsi', V.length) + Object.keys(ALAN).map(function (a) { var n = say(function (v) { return v.alan === a; }); return n ? cip('alan', a, ALAN[a], n) : ''; }).join('') + '</div>' +
      '<div class="mh-satir" role="group" aria-label="Rol"><span class="mh-et">rolün</span>' + cip('rol', '', 'Hepsi', V.length) + Object.keys(ROL).map(function (r) { var n = say(function (v) { return rolOf(v.taraf) === r; }); return n ? cip('rol', r, ROL[r], n) : ''; }).join('') + '</div>' +
    '</div>' +
    '<p class="mf-ozet" data-mf-ozet aria-live="polite"></p><div class="mf-g" data-mf-g></div></div>';
  liste(g);
  bagla(g);
  canlan(g);
};
var klasorHTML = function (k, i) {
  var P = puan(), gor = k.v.filter(uyar); if (!gor.length) return '';
  var sec = gor.filter(function (v) { return v.id === secili[k.id]; })[0] || gor.filter(function (v) { return P[v.id] == null; })[0] || gor[0];
  return '<article class="mf-k" data-mf-k="' + X(k.id) + '" style="--dr:' + (k.renk || '#7A1F2B') + ';--i:' + Math.min(i, 20) + '">' +
    '<span class="mf-sekme">' + X(kisaMah(sec.mahkeme)) + '</span><div class="mf-kagit" aria-hidden="true"></div>' +
    '<div class="mf-ic"><span class="mf-u">' + X(ALAN[sec.alan] || '') + ' · ' + X(ROL[rolOf(sec.taraf)]) + '</span><h3>' + X(k.ad) + '</h3><small>' + X(sec.taraf) + '</small>' +
    (k.v.length > 1 ? '<div class="mf-olgu" role="tablist" aria-label="Aynı mesele, farklı olgu">' + k.v.map(function (v, j) {
        var p = P[v.id], on = v.id === sec.id, uy = uyar(v);
        return '<button type="button" role="tab" aria-selected="' + on + '" data-mf-olgu="' + X(v.id) + '"' + (uy ? '' : ' disabled title="süzgece uymuyor"') + '><b>' + 'ABC'[j] + '</b>' + X(olguAd(v)) + (p != null ? '<i class="' + (p >= 80 ? 'iyi' : p >= 55 ? 'orta' : 'zay') + '">' + p + '</i>' : '') + '</button>';
      }).join('') + '</div>' : '') +
    (sec.ek ? '<p class="mf-ek"><b>Kilit olgu</b> ' + X(sec.ek) + '</p>' : '<p class="mf-ek">' + X(String(sec.olay || '').slice(0, 150)) + (String(sec.olay || '').length > 150 ? '…' : '') + '</p>') +
    '<div class="mf-alt"><button type="button" class="mf-savun" data-mt="' + X(sec.id) + '">' + (P[sec.id] != null ? 'Tekrar savun' : 'Savun') + ' <span aria-hidden="true">→</span></button>' + damga(P[sec.id]) + '</div></div></article>';
};
var liste = function (g) {
  var V = G.mootVakalar(), K_ = klasorler(V), h = K_.map(klasorHTML).join(''), n = V.filter(uyar).length, kn = (h.match(/class="mf-k"/g) || []).length;
  $('[data-mf-g]', g).innerHTML = h || '<p class="mf-bos">Süzgece uyan vaka yok.</p>';
  $('[data-mf-ozet]', g).textContent = kn + ' dosya · ' + n + ' vaka' + (n < V.length ? ' (süzüldü)' : '');
};
var bagla = function (g) {
  var ara = $('[data-mf-q]', g);
  ara.oninput = function () { filtre.q = ara.value.trim().toLocaleLowerCase('tr'); liste(g); };
  $('[data-mf-mah]', g).onchange = function () { filtre.mahkeme = this.value; liste(g); };
  $('[data-mf-yeni]', g).onchange = function () { filtre.yeni = this.checked; liste(g); };
  g.addEventListener('click', function (e) {
    var c = e.target.closest('[data-mf-alan],[data-mf-rol]');
    if (c) { var ad = c.hasAttribute('data-mf-alan') ? 'alan' : 'rol'; filtre[ad] = c.getAttribute('data-mf-' + ad); $$('[data-mf-' + ad + ']', g).forEach(function (b) { b.setAttribute('aria-pressed', String(b === c)); }); liste(g); return; }
    var o = e.target.closest('[data-mf-olgu]');
    if (o) { var k = o.closest('[data-mf-k]'), id = k.getAttribute('data-mf-k'); secili[id] = o.getAttribute('data-mf-olgu'); var V = G.mootVakalar(), kl = klasorler(V).filter(function (x) { return x.id === id; })[0]; var t = D.createElement('div'); t.innerHTML = klasorHTML(kl, 0); var y = t.firstChild; y.classList.add('degisti'); k.replaceWith(y); var f = $('[aria-selected="true"]', y); if (f) f.focus(); return; }
    var s = e.target.closest('[data-mt]'); if (s) { G.moot(s.getAttribute('data-mt')); return; }
    if (e.target.closest('[data-mf-rast]')) cekilis();
  });
  g.addEventListener('keydown', function (e) {
    var o = e.target.closest('[data-mf-olgu]'); if (!o || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var L_ = $$('[data-mf-olgu]:not([disabled])', o.parentNode), i = L_.indexOf(o) + (e.key === 'ArrowRight' ? 1 : -1);
    if (L_[i]) { e.preventDefault(); L_[i].click(); }
  });
};
/* hâkimin balonu dönüşümlü soru sorar, tokmak vurur (sim açıkken) */
var zam = null;
var canlan = function (g) {
  clearInterval(zam); if (RM()) return;
  var i = 0, t = $('.mh-balon text', g), b = $('.mh-balon', g), tk = $('.mh-tokmak', g);
  zam = setInterval(function () {
    if (!D.body.contains(g) || $('#lx-sim').hidden) { clearInterval(zam); return; }
    i = (i + 1) % SORU.length; if (b) { b.classList.remove('gel'); void b.getBoundingClientRect(); b.classList.add('gel'); } if (t) t.textContent = SORU[i];
    if (tk && i % 2 === 0) { tk.classList.remove('vur'); void tk.getBoundingClientRect(); tk.classList.add('vur'); }
  }, 4200);
};

/* ---------------- rastgele dava çekilişi ---------------- */
var sonCek = '';
var cekilis = function () {
  var V = G.mootVakalar(), P = puan(), havuz = V.filter(function (v) { return uyar(v) && P[v.id] == null && v.id !== sonCek; });
  if (!havuz.length) havuz = V.filter(function (v) { return uyar(v) && v.id !== sonCek; }); if (!havuz.length) havuz = V;
  var v = havuz[Math.floor(Math.random() * havuz.length)]; sonCek = v.id;
  var eski = $('.mf-cek'); if (eski) eski.remove();
  var o = D.createElement('div'), once = D.activeElement; o.className = 'mf-cek' + (RM() ? ' sakin' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Çekilen dava');
  o.innerHTML = '<div class="mf-cek-i"><svg class="mf-cek-tk" viewBox="0 0 120 80" aria-hidden="true"><rect x="10" y="66" width="70" height="10" rx="3" fill="#5A3421"/><g class="tk"><rect x="40" y="6" width="56" height="22" rx="6" fill="#7A4A2F" stroke="#3A2010" stroke-width="2"/><rect x="62" y="26" width="10" height="44" rx="4" fill="#94603F" stroke="#3A2010" stroke-width="2"/></g></svg>' +
    '<div class="mf-deste" aria-hidden="true"><i></i><i></i><i></i></div>' +
    '<article class="mf-acik" style="--dr:' + (v.renk || '#7A1F2B') + '"><div class="mf-kapak" aria-hidden="true"><span>DOSYA</span></div><div class="mf-icd">' +
      '<span class="mf-u">' + X(v.mahkeme) + '</span><h3>' + X(v.ad) + '</h3><small>' + X(v.taraf) + ' · ' + X(ALAN[v.alan] || '') + '</small>' +
      '<p>' + X(String(v.olay || '').slice(0, 260)) + (String(v.olay || '').length > 260 ? '…' : '') + '</p>' + (v.ek ? '<p class="mf-ek"><b>Kilit olgu</b> ' + X(v.ek) + '</p>' : '') +
      '<div class="mf-cek-d"><button type="button" class="mf-savun" data-cek-git>Duruşmaya gir <span aria-hidden="true">→</span></button><button type="button" class="mf-ince" data-cek-tekrar>Başka çek</button><button type="button" class="mf-ince" data-cek-kapat>Kapat</button></div></div></article></div>';
  D.body.appendChild(o);
  var kapat = function () { o.remove(); D.removeEventListener('keydown', tus, true); if (once && once.focus) once.focus(); };
  var tus = function (e) { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } };
  D.addEventListener('keydown', tus, true);
  o.addEventListener('click', function (e) {
    if (e.target === o || e.target.closest('[data-cek-kapat]')) kapat();
    else if (e.target.closest('[data-cek-tekrar]')) cekilis();
    else if (e.target.closest('[data-cek-git]')) { kapat(); G.moot(v.id); }
  });
  requestAnimationFrame(function () { o.classList.add('gel'); });
  setTimeout(function () { var b = $('[data-cek-git]', o); if (b) b.focus(); }, RM() ? 0 : 1700);
};

/* ---------------- bağlantı: G.moot() vakasız çağrılınca ---------------- */
var asil = G.moot;
G.moot = function (id) {
  if (id) return asil.apply(this, arguments);
  var V = G.mootVakalar();
  var g = G.simAc('Moot court', 'TBB kurgusal duruşma biçimi · ' + V.length + ' vaka', '#7A1F2B');
  ciz(g);
};
G.mootGiris = { klasorler: klasorler, rolOf: rolOf, ROL: ROL, uyar: uyar, filtre: filtre, olguAd: olguAd, kisaMah: kisaMah, damga: damga };
})();
