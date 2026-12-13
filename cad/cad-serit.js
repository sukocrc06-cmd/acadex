/* ===================== ACADEX CAD · AUTOCAD DÜZENİ: ŞERİT + ÇALIŞMA ALANI + MODEL/PAFTA (13.12.2026) =====================
   Masaüstünde (≥861 px) AutoCAD benzeri koyu arayüz: üstte hızlı erişim çubuğu, sekmeli şerit (Giriş, Ekle, Açıklama,
   Parametrik, Mimari, Görünüm, Yönet, Çıktı), panel başlıkları altta; altta Model / Pafta sekmeleri ve durum çubuğunda
   çalışma alanı menüsü (Çizim ve açıklama · Mimari · 3B temeller). Acadia sağ altta yüzen düğmede kalır.
   Çekirdeğe dokunmaz: komutlar K.basla(ad) ile, üst çubuk işleri gizli üst çubuk düğmesine tıklanarak çağrılır.
   Simgeler soldaki araç şeridinden (A.kur çizer) kopyalanır; olmayan komut düğmesi hiç çizilmez.
   Kayıt: localStorage acadex.cad.serit.{alan,sekme,kucuk,etiket}. Telefonda (≤860 px) eski düzen kalır. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, D = document, W = window;
if (!C || !U || !K || !A || !K.TANIM) return;
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var q = function (s, k) { return (k || D).querySelector(s); };
var qa = function (s, k) { return [].slice.call((k || D).querySelectorAll(s)); };
var ls = { get: function (k, v) { try { var r = localStorage.getItem('acadex.cad.serit.' + k); return r == null ? v : JSON.parse(r); } catch (e) { return v; } }, set: function (k, v) { try { localStorage.setItem('acadex.cad.serit.' + k, JSON.stringify(v)); } catch (e) { } } };
var S = W.CSERIT = {};

/* ---------------- simgeler ---------------- */
var SV = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; };
var EK = {
  proje: SV('<path d="M3 7h7l2 2h9v10H3z"/>'), kaydet: SV('<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>'),
  geri: SV('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'), ileri: SV('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
  disa: SV('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>'), ice: SV('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 19h16"/>'),
  pafta: SV('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 16h18M14 16v4"/>'), rapor: SV('<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h6M9 16h6M9 8h3"/>'),
  kontrol: SV('<path d="M4 12l5 5L20 6"/>'), sil: SV('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  kapsam: SV('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), tema: SV('<circle cx="12" cy="12" r="5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>'),
  panel: SV('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>'), kat: SV('<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>'),
  ozellik: SV('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>'), b3: SV('<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9"/>'),
  tur: SV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'), acadia: SV('<path d="M12 3 L13.8 10.2 L21 12 L13.8 13.8 L12 21 L10.2 13.8 L3 12 L10.2 10.2 Z"/>'),
  ayar: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 15H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9.6 4.4V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
  ok: SV('<path d="M6 9l6 6 6-6"/>'), arti: SV('<path d="M12 5v14M5 12h14"/>')
};
var komutIk = {};
qa('#cd-araclar [data-komut]').forEach(function (b) { var s = q('svg', b); if (s) komutIk[b.getAttribute('data-komut')] = s.outerHTML; });
var VARSAY_IK = SV('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12h8"/>');

/* ---------------- şerit tanımı ----------------
   düğme: 'KOMUT' (K.TANIM) · {is:'üst-çubuk-işi', ad, ik} · {fn: işlev, ad, ik} · {kat:true} (katman seçici)
   panel: [başlık, [büyük düğmeler…], [küçük düğmeler…]] */
var ust = function (is, ad, ik) { return { is: is, ad: ad, ik: EK[ik || is] }; };
var MIMARI = ((A.aracGrupEkle || []).filter(function (g) { return g[0] === 'Mimari'; })[0] || ['Mimari', []])[1];
var SERIT = {
  giris: ['Giriş', [
    ['Çiz', ['LINE', 'PLINE', 'CIRCLE', 'ARC'], ['RECT', 'ELLIPSE', 'POLYGON', 'HATCH']],
    ['Değiştir', [], ['MOVE', 'ROTATE', 'TRIM', 'COPY', 'MIRROR', 'FILLET', 'STRETCH', 'SCALE', 'ARRAYRECT', 'OFFSET', 'EXTEND', 'CHAMFER', 'ERASE', 'EXPLODE', 'JOIN', 'BREAK']],
    ['Açıklama', ['TEXT', 'DIMLIN'], ['LEADER', 'TABLE', 'MTEXT']],
    ['Katmanlar', [{ fn: function () { panelAc('ozellik'); }, ad: 'Katman özellikleri', ik: EK.kat }], [{ kat: true }, 'MATCHPROP']],
    ['Blok', ['INSERT'], ['BLOCK', 'BLOCKLIB']],
    ['Gruplar', ['GROUP'], ['UNGROUP', 'QSELECT']],
    ['Yardımcılar', ['DIST'], ['AREA', 'ID', 'LIST']]]],
  ekle: ['Ekle', [
    ['Blok', ['INSERT', 'BLOCK'], ['BLOCKLIB']],
    ['Öznitelik', ['BALLOON'], ['BOM']],
    ['Referans', [{ fn: function () { var f = q('#cd-dxf'); if (f) f.click(); }, ad: 'DXF / DWG aç', ik: EK.ice }], []]]],
  aciklama: ['Açıklama', [
    ['Yazı', ['MTEXT'], ['TEXT']],
    ['Ölçüler', ['DIMLIN'], ['DIMALI', 'DIMANG', 'DIMRAD', 'DIMDIA', 'DIMSTYLE']],
    ['Kılavuzlar', ['LEADER'], ['BALLOON']],
    ['Tablolar', ['TABLE'], ['MAHALTABLO']],
    ['İmalat', [], ['DIMTOL', 'TOLERANCE', 'DATUM', 'WELD']]]],
  parametrik: ['Parametrik', [
    ['Geometrik', ['OTOKISIT'], ['KYATAY', 'KDUSEY', 'KPARALEL', 'KDIK', 'KESIT', 'KTEGET', 'KCAKISIK', 'KSABIT']],
    ['Boyutsal', ['KBOYUT'], []],
    ['Yönet', [], ['KSIL']]]],
  mimari: ['Mimari', [
    ['Yapı', MIMARI.filter(function (c) { return /^(DUVAR|KAPI|PENCERE|KOLON)$/.test(c); }), MIMARI.filter(function (c) { return /^(AKS|MERDIVEN|KOT)$/.test(c); })],
    ['Mekân', ['MAHAL'], ['MAHALTABLO', 'MAHALGUNCELLE']],
    ['Görünüş · kesit', ['KESITIS', 'GORUNUS'], ['SUNUM']],
    ['Yönetmelik', ['YONETMELIK'], []]]],
  gorunum: ['Görünüm', [
    ['Gezinme', [ust('kapsam', 'Tümünü göster'), { c3: true, ad: '3B gez', ik: EK.b3 }], []],
    ['Görsel stiller', [ust('tema', 'Açık / koyu')], []],
    ['Paletler', [{ fn: function () { panelAc('ozellik'); }, ad: 'Özellikler', ik: EK.ozellik }, { fn: function () { panelAc(); }, ad: 'Paneller', ik: EK.panel }], []],
    ['Yardım', [ust('tur', 'Tanıtım turu')], []]]],
  yonet: ['Yönet', [
    ['Denetim', [ust('kontrol', 'Çizimimi kontrol et'), ust('rapor', 'Rapor')], ['YONETMELIK']],
    ['Proje', [ust('proje', 'Projeler'), ust('kaydet', 'Kaydet · sürümler')], [ust('sil', 'Projeyi sil')]]]],
  cikti: ['Çıktı', [
    ['Çizdir', [ust('pafta', 'Pafta · çizdir')], ['LAYOUT']],
    ['Dışa aktar', [ust('disa', 'DXF · SVG · PNG · PDF')], ['SUNUM']]]]
};
var ALAN = {
  cizim: { ad: 'Çizim ve açıklama', sekme: ['giris', 'ekle', 'aciklama', 'parametrik', 'gorunum', 'yonet', 'cikti'] },
  mimari: { ad: 'Mimari', sekme: ['giris', 'mimari', 'ekle', 'aciklama', 'gorunum', 'yonet', 'cikti'] },
  b3: { ad: '3B temeller', sekme: ['giris', 'mimari', 'gorunum', 'cikti'] }
};
S.SERIT = SERIT; S.ALAN = ALAN;
/* dışarıdan sekme/panel eklemek için (ör. Acadia detay motoru): S.ekle('detay', 'Detay', [panel…], ['mimari']) */
S.ekle = function (id, ad, paneller, alanlar) { SERIT[id] = [ad, paneller]; (alanlar || Object.keys(ALAN)).forEach(function (a) { if (ALAN[a] && ALAN[a].sekme.indexOf(id) < 0) ALAN[a].sekme.push(id); }); if (S.ciz) S.ciz(); };

/* ---------------- yardımcı işler ---------------- */
var ustTik = function (is) { var b = q('#cd-ust [data-is="' + is + '"]'); if (b) b.click(); };
var panelAc = function (sekme) { if (W.CACW && W.CACW.cekmece) W.CACW.cekmece(true); if (sekme && A.sekmeAc) A.sekmeAc(sekme); };
var komutCalis = function (ad) { if (!K.TANIM[ad]) return; K.basla(ad); var g = q('#cd-girdi'); if (g) g.focus(); };
var varMi = function (x) { return typeof x !== 'string' || !!K.TANIM[x]; };
var dugme = function (x, buyuk) {
  if (typeof x === 'string') { var t = K.TANIM[x]; if (!t) return ''; return '<button type="button" class="sr-d' + (buyuk ? ' b' : '') + '" data-sr-k="' + x + '" title="' + X(t.tr + ' (' + x + (t.kisa && t.kisa[0] ? ' · ' + t.kisa[0] : '') + '): ' + (t.aciklama || '')) + '">' + (komutIk[x] || VARSAY_IK) + '<span>' + X(t.tr) + '</span></button>'; }
  if (x.kat) return '<label class="sr-kat" title="Aktif katman">' + EK.kat + '<select data-sr-kat aria-label="Aktif katman"></select></label>';
  var at = x.is ? ' data-sr-is="' + x.is + '"' : x.c3 ? ' data-sr-c3' : ' data-sr-fn="' + (x.fnId = x.fnId || ('f' + (++fnN))) + '"';
  if (x.fn) FN[x.fnId] = x.fn;
  return '<button type="button" class="sr-d' + (buyuk ? ' b' : '') + '"' + at + ' title="' + X(x.ad) + '">' + (x.ik || VARSAY_IK) + '<span>' + X(x.ad) + '</span></button>';
};
var FN = {}, fnN = 0;

/* ---------------- yerleşim ---------------- */
var B = D.body, ustEl = q('#cd-ust'), ana = q('.cd-ana');
var kok = D.createElement('div'); kok.className = 'sr'; kok.id = 'cd-serit';
kok.innerHTML = '<div class="sr-s" role="tablist" aria-label="Şerit sekmeleri"></div><div class="sr-g"></div>';
ustEl.parentNode.insertBefore(kok, ustEl.nextSibling);
var sekEl = q('.sr-s', kok), govEl = q('.sr-g', kok);
/* hızlı erişim çubuğu (üst çubuğun soluna) */
var hz = D.createElement('div'); hz.className = 'sr-hz'; hz.setAttribute('aria-label', 'Hızlı erişim');
hz.innerHTML = [['proje', 'Projeler'], ['kaydet', 'Kaydet (Ctrl+S)'], ['geri', 'Geri al (Ctrl+Z)'], ['ileri', 'Yinele (Ctrl+Y)'], ['disa', 'Dışa aktar'], ['pafta', 'Çizdir']].map(function (b) { return '<button type="button" data-sr-is="' + b[0] + '" title="' + b[1] + '" aria-label="' + b[1] + '">' + EK[b[0]] + '</button>'; }).join('');
var logo = q('.cd-logo', ustEl); logo.parentNode.insertBefore(hz, logo.nextSibling);
/* Model / Pafta sekmeleri + çalışma alanı */
var durum = q('.cd-durum');
var ml = D.createElement('div'); ml.className = 'sr-ml';
ml.innerHTML = '<button type="button" class="on" data-sr-ml="model">Model</button><button type="button" data-sr-ml="pafta">Pafta</button><button type="button" class="arti" data-sr-ml="yeni" title="Yeni pafta düzeni (LAYOUT)" aria-label="Yeni pafta">' + EK.arti + '</button>';
durum.parentNode.insertBefore(ml, durum);
var ca = D.createElement('div'); ca.className = 'sr-ca';
ca.innerHTML = '<span class="sr-ca-et" data-sr-ca-et></span><button type="button" class="sr-ca-b" aria-haspopup="menu" aria-expanded="false" title="Çalışma alanı">' + EK.ayar + EK.ok + '</button><div class="sr-ca-m" role="menu" hidden></div>';
durum.appendChild(ca);

var alan = ALAN[ls.get('alan', 'mimari')] ? ls.get('alan', 'mimari') : 'mimari', sekme = ls.get('sekme', 'giris'), kucuk = !!ls.get('kucuk', false);
S.ciz = function () {
  var L = ALAN[alan].sekme.filter(function (s) { return SERIT[s]; });
  if (L.indexOf(sekme) < 0) sekme = L[0];
  sekEl.innerHTML = L.map(function (s) { return '<button type="button" role="tab" data-sr-s="' + s + '" aria-selected="' + (s === sekme) + '">' + X(SERIT[s][0]) + '</button>'; }).join('');
  var P = SERIT[sekme][1];
  govEl.innerHTML = P.map(function (p) {
    var b = (p[1] || []).filter(varMi), k = (p[2] || []).filter(varMi); if (!b.length && !k.length) return '';
    return '<section class="sr-p" aria-label="' + X(p[0]) + '"><div class="sr-pi">' + b.map(function (x) { return dugme(x, true); }).join('') +
      (k.length ? '<div class="sr-kk">' + k.map(function (x) { return dugme(x, false); }).join('') + '</div>' : '') + '</div><h4>' + X(p[0]) + '</h4></section>';
  }).join('');
  B.classList.toggle('sr-kucuk', kucuk);
  katDoldur();
  var et = q('[data-sr-ca-et]', ca); et.textContent = ls.get('etiket', true) ? ALAN[alan].ad : '';
  q('.sr-ca-m', ca).innerHTML = Object.keys(ALAN).map(function (a) { return '<button type="button" role="menuitemradio" aria-checked="' + (a === alan) + '" data-sr-alan="' + a + '">' + X(ALAN[a].ad) + '</button>'; }).join('') +
    '<hr><button type="button" role="menuitemcheckbox" aria-checked="' + !!ls.get('etiket', true) + '" data-sr-etiket>Çalışma alanı etiketini göster</button><button type="button" role="menuitemcheckbox" aria-checked="' + kucuk + '" data-sr-kucult>Şeridi küçült</button>';
};
var katDoldur = function () {
  var s = q('[data-sr-kat]', govEl), o = q('#cd-aktif'); if (!s || !o) return;
  s.innerHTML = o.innerHTML; s.value = o.value;
};
var aktifSec = q('#cd-aktif');
if (aktifSec) new MutationObserver(katDoldur).observe(aktifSec, { childList: true, attributes: true, subtree: true });

/* ---------------- olaylar ---------------- */
kok.addEventListener('click', function (e) {
  var t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-sr-s')) { var s = t.getAttribute('data-sr-s'); if (s === sekme && kucuk) { kucuk = false; ls.set('kucuk', false); } sekme = s; ls.set('sekme', s); S.ciz(); return; }
  if (t.hasAttribute('data-sr-k')) { komutCalis(t.getAttribute('data-sr-k')); if (kucuk) B.classList.remove('sr-ac'); return; }
  if (t.hasAttribute('data-sr-is')) { ustTik(t.getAttribute('data-sr-is')); return; }
  if (t.hasAttribute('data-sr-c3')) { var c = q('[data-c3-ac]'); if (c) c.click(); else komutCalis('3B'); return; }
  if (t.hasAttribute('data-sr-fn')) { var f = FN[t.getAttribute('data-sr-fn')]; if (f) f(); }
});
sekEl.addEventListener('dblclick', function (e) { if (!e.target.closest('[data-sr-s]')) return; kucuk = !kucuk; ls.set('kucuk', kucuk); S.ciz(); });
govEl.addEventListener('change', function (e) { var s = e.target.closest('[data-sr-kat]'); if (!s || !aktifSec) return; aktifSec.value = s.value; aktifSec.dispatchEvent(new Event('change', { bubbles: true })); });
hz.addEventListener('click', function (e) { var t = e.target.closest('[data-sr-is]'); if (t) ustTik(t.getAttribute('data-sr-is')); });
ml.addEventListener('click', function (e) {
  var t = e.target.closest('[data-sr-ml]'); if (!t) return; var k = t.getAttribute('data-sr-ml');
  if (k === 'pafta') ustTik('pafta'); else if (k === 'yeni') komutCalis('LAYOUT');
});
var menu = q('.sr-ca-m', ca), mb = q('.sr-ca-b', ca);
var menuKapat = function () { menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
mb.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; mb.setAttribute('aria-expanded', String(!menu.hidden)); });
menu.addEventListener('click', function (e) {
  var t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-sr-alan')) { alan = t.getAttribute('data-sr-alan'); ls.set('alan', alan); }
  else if (t.hasAttribute('data-sr-etiket')) ls.set('etiket', !ls.get('etiket', true));
  else if (t.hasAttribute('data-sr-kucult')) { kucuk = !kucuk; ls.set('kucuk', kucuk); }
  menuKapat(); S.ciz(); if (U.boyutla) U.boyutla(); W.dispatchEvent(new Event('resize'));
});
D.addEventListener('click', function (e) { if (!menu.hidden && !ca.contains(e.target)) menuKapat(); });
D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) menuKapat(); });

B.classList.add('sr-on');
S.ciz();
/* şerit yüksekliği tuvali küçülttü: tuval yeniden ölçülsün */
setTimeout(function () { W.dispatchEvent(new Event('resize')); }, 0);
})();
