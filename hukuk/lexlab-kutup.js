/* ===================== LexLab · HUKUK FAKÜLTESİ KATALOĞU 2 (08.12.2026) =====================
   Kütüphane sahneli üst bölüm, ders başına animasyonlu çizimli kartlar, ilerleme halkası ve açılan ders paneli.
   Kaynak /tmp/hk/kutup/js → lexlab-kutup.js. Çekirdek katalogu çizdikten sonra DOM'u zenginleştirir; arama ve veriler aynen çalışır. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.kutuphane) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X;

/* çizimler: viewBox 120×80 · c=çizgi (ders rengi) f=açık dolgu a=altın b=beyaz */
var IL = {
  medeni: '<path class="f" d="M30 44 L60 20 L90 44 V72 H30 Z"/><path class="c" d="M26 46 L60 18 L94 46 M34 42 V72 H86 V42"/><path class="a parla" d="M60 38 c-6 -8 -16 0 0 12 c16 -12 6 -20 0 -12z"/><circle class="b" cx="48" cy="60" r="4"/><circle class="b" cx="72" cy="60" r="4"/><circle class="b" cx="60" cy="63" r="3"/>',
  borclar: '<rect class="f" x="30" y="12" width="52" height="62" rx="4"/><path class="c" d="M38 24 h36 M38 32 h36 M38 40 h28"/><path class="a yaz" d="M40 60 c6 -8 10 6 16 -2 s8 4 14 -2"/><g class="kalem"><path class="c" d="M80 44 l14 -14 l4 4 l-14 14 z"/><path class="a" d="M80 44 l-3 7 l7 -3z"/></g>',
  borclarozel: '<rect class="f" x="18" y="22" width="44" height="52" rx="4"/><path class="c" d="M26 34 h28 M26 42 h28 M26 50 h20"/><g class="sallan"><circle class="a" cx="86" cy="34" r="10"/><path class="c" d="M86 44 V70 M86 58 h8 M86 66 h6"/></g>',
  ticaret: '<path class="f" d="M18 34 H62 V72 H18Z"/><path class="c" d="M14 34 L22 18 H58 L66 34 Z M18 34 V72 H62 V34 M32 72 V50 H48 V72"/><path class="a" d="M14 34 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 16 0"/><g class="cub"><rect class="c1" x="76" y="52" width="8" height="20"/><rect class="c2" x="88" y="40" width="8" height="32"/><rect class="c3" x="100" y="28" width="8" height="44"/></g>',
  hmk: '<path class="f" d="M24 30 H96 V68 H24Z"/><path class="c" d="M20 30 L60 12 L100 30 Z M24 68 H96 M30 34 V64 M44 34 V64 M58 34 V64 M72 34 V64 M86 34 V64 M20 72 H100"/><g class="vur"><rect class="a" x="92" y="40" width="20" height="9" rx="2"/><rect class="c" x="100" y="48" width="4" height="18" rx="2"/></g>',
  ceza: '<g class="vur"><rect class="a" x="40" y="14" width="40" height="16" rx="4"/><rect class="c" x="57" y="28" width="6" height="30" rx="3"/></g><rect class="f" x="30" y="64" width="60" height="8" rx="2"/><g class="sallan"><circle class="c" cx="22" cy="46" r="9"/><circle class="c" cx="98" cy="46" r="9"/><path class="c" d="M31 46 H89"/></g>',
  cmk: '<rect class="f" x="22" y="18" width="46" height="56" rx="4"/><path class="c" d="M30 30 h30 M30 38 h30 M30 46 h20"/><g class="kay"><circle class="b" cx="74" cy="42" r="16"/><circle class="c" cx="74" cy="42" r="16"/><path class="c" d="M85 54 L100 70"/><path class="a" d="M68 38 c4 -6 12 0 6 6 c-4 4 -8 -2 -4 -4"/></g>',
  cezaozel: '<path class="f" d="M60 10 L92 22 V42 C92 60 76 70 60 76 C44 70 28 60 28 42 V22 Z"/><path class="c" d="M60 10 L92 22 V42 C92 60 76 70 60 76 C44 70 28 60 28 42 V22 Z"/><path class="a parla" d="M54 30 h12 l-4 14 h8 l-16 20 l4 -14 h-8 z"/>',
  anayasa: '<path class="f" d="M30 36 H90 V70 H30Z"/><path class="c" d="M36 36 A24 20 0 0 1 84 36 Z M30 36 H90 M34 40 V66 M46 40 V66 M60 40 V66 M74 40 V66 M86 40 V66 M26 70 H94"/><path class="c" d="M60 16 V6"/><path class="a sallan" d="M60 6 h14 l-4 4 l4 4 h-14z"/>',
  aym: '<path class="f" d="M28 40 H92 V70 H28Z"/><path class="c" d="M34 40 A26 22 0 0 1 86 40 Z M28 40 H92 M24 70 H96 M36 44 V66 M84 44 V66"/><g transform="translate(60 56)"><g class="sallan"><path class="a" d="M0 -12 V8 M-6 8 H6 M-14 -8 H14 M-14 -8 L-18 0 Q-14 3 -10 0 Z M14 -8 L10 0 Q14 3 18 0 Z"/></g></g>',
  idare: '<path class="f" d="M22 30 H74 V70 H22Z"/><path class="c" d="M18 30 L48 14 L78 30 Z M22 70 H74 M30 34 V66 M42 34 V66 M54 34 V66 M66 34 V66"/><g class="vur"><rect class="a" x="84" y="30" width="22" height="14" rx="3"/><rect class="c" x="91" y="20" width="8" height="12" rx="2"/></g><rect class="b" x="82" y="56" width="26" height="12" rx="2"/>',
  iyuk: '<rect class="f" x="26" y="12" width="52" height="62" rx="4"/><path class="c" d="M34 24 h36 M34 32 h36 M34 40 h24"/><g class="damga"><rect class="iz" x="40" y="50" width="44" height="16" rx="3" transform="rotate(-10 62 58)"/><text class="iz-t" x="62" y="62" text-anchor="middle" transform="rotate(-10 62 58)">İPTAL</text></g>',
  icra: '<rect class="f" x="18" y="38" width="44" height="34" rx="3"/><path class="c" d="M18 38 h44 v34 h-44 z M18 48 h44"/><g class="vur"><rect class="c" x="80" y="14" width="10" height="20" rx="3"/><rect class="a" x="72" y="32" width="26" height="10" rx="2"/></g><g class="damga"><rect class="iz" x="70" y="52" width="38" height="14" rx="2"/><text class="iz-t" x="89" y="62" text-anchor="middle">HACİZ</text></g>',
  is: '<path class="a" d="M30 50 C30 28 70 28 70 50 Z"/><path class="c" d="M24 52 H76 M50 28 V22 M38 32 V40 M62 32 V40"/><g transform="translate(92 50)"><g class="don"><circle class="f" r="14"/><path class="c" d="M0 -18 V-12 M0 12 V18 M-18 0 H-12 M12 0 H18 M-13 -13 l4 4 M9 9 l4 4 M-13 13 l4 -4 M9 -9 l4 -4"/><circle class="c" r="6"/></g></g>',
  vergi: '<rect class="f" x="22" y="14" width="44" height="60" rx="5"/><rect class="b" x="28" y="20" width="32" height="12" rx="2"/><g class="c">' + [0, 1, 2].map(function (r) { return [0, 1, 2].map(function (c) { return '<rect x="' + (29 + c * 11) + '" y="' + (38 + r * 11) + '" width="8" height="8" rx="2"/>'; }).join(''); }).join('') + '</g><g class="yuzer"><circle class="a" cx="88" cy="34" r="10"/><circle class="a" cx="98" cy="54" r="8"/><path class="b" d="M86 30 v8 M84 34 h4"/></g>',
  vuk: '<g class="uzun"><path class="f" d="M36 10 H84 V74 l-6 -4 l-6 4 l-6 -4 l-6 4 l-6 -4 l-6 4 l-6 -4 l-6 4 Z"/><path class="c" d="M44 22 h32 M44 30 h32 M44 38 h20 M44 52 h32"/></g><text class="a-t" x="62" y="64" text-anchor="middle">₺</text>',
  avukatlik: '<rect class="f" x="26" y="32" width="68" height="40" rx="5"/><path class="c" d="M26 32 h68 v40 h-68 z M48 32 v-8 h24 v8 M26 46 h68"/><rect class="a" x="56" y="42" width="8" height="8" rx="1"/><path class="b sallan" d="M44 16 l16 10 l16 -10"/>',
  felsefe: '<path class="f" d="M24 26 C40 20 52 22 60 28 C68 22 80 20 96 26 V70 C80 64 68 66 60 72 C52 66 40 64 24 70 Z"/><path class="c" d="M60 28 V72"/><g class="parla"><circle class="a" cx="60" cy="14" r="8"/><path class="a" d="M60 2 v-2 M48 8 l-2 -2 M72 8 l2 -2"/></g>',
  tarih: '<g class="ac-k"><rect class="f" x="26" y="20" width="68" height="44" rx="2"/><path class="c" d="M34 30 h52 M34 38 h52 M34 46 h36"/></g><rect class="a" x="18" y="14" width="12" height="56" rx="6"/><rect class="a" x="90" y="14" width="12" height="56" rx="6"/><circle class="c-dol parla" cx="78" cy="54" r="6"/>',
  mil: '<g class="don-y"><circle class="f" cx="60" cy="42" r="28"/><path class="c" d="M32 42 H88 M60 14 C46 28 46 56 60 70 C74 56 74 28 60 14 M38 26 H82 M38 58 H82"/></g><circle class="c" cx="60" cy="42" r="28"/>',
  mohuk: '<circle class="f" cx="40" cy="44" r="20"/><path class="c" d="M20 44 H60 M40 24 C32 34 32 54 40 64 C48 54 48 34 40 24"/><circle class="c" cx="40" cy="44" r="20"/><g class="kay"><path class="a" d="M72 34 l26 -10 l4 4 l-18 14 l4 14 l-4 2 l-8 -12 l-8 4 l-2 -2z"/></g>',
  kamu: '<rect class="f" x="36" y="36" width="48" height="36" rx="3"/><path class="c" d="M36 36 h48 v36 h-48 z M50 36 v-4 h20 v4"/><g class="yuzer"><rect class="b" x="52" y="12" width="16" height="22" rx="2"/><path class="c" d="M56 20 l3 3 l6 -6"/></g>',
  giris: '<path class="f" d="M20 24 C36 18 50 20 60 26 C70 20 84 18 100 24 V68 C84 62 70 64 60 70 C50 64 36 62 20 68 Z"/><path class="c" d="M60 26 V70"/><g class="sayfa"><path class="b" d="M60 26 C70 20 84 18 100 24 V68 C84 62 70 64 60 70 Z"/></g><text class="a-t" x="40" y="52" text-anchor="middle">§</text>',
  roma: '<rect class="f" x="48" y="22" width="24" height="46"/><path class="c" d="M44 22 h32 M44 16 h32 v6 h-32z M42 68 h36 v6 h-36z M54 26 V64 M60 26 V64 M66 26 V64"/><path class="a sallan" d="M24 54 c-6 -10 -2 -24 8 -30 M96 54 c6 -10 2 -24 -8 -30"/>',
  fikri: '<g class="parla"><path class="a" d="M60 12 C44 12 36 24 38 36 C40 46 48 50 50 58 H70 C72 50 80 46 82 36 C84 24 76 12 60 12 Z"/></g><path class="c" d="M50 62 h20 M52 68 h16"/><text class="c-t" x="60" y="42" text-anchor="middle">©</text>',
  tuketici: '<path class="f" d="M30 30 H70 L66 72 H34 Z"/><path class="c" d="M30 30 H70 L66 72 H34 Z M40 30 C40 18 60 18 60 30"/><g class="sallan"><path class="a" d="M86 30 L100 36 V48 C100 58 92 64 86 66 C80 64 72 58 72 48 V36 Z"/><path class="b" d="M80 48 l4 4 l8 -8"/></g>',
  rekabet: '<path class="f" d="M20 70 H100"/><path class="c" d="M20 70 H100"/><g class="kay"><path class="a" d="M24 60 L44 40 L58 50 L82 22"/><path class="a" d="M74 22 H84 V32"/></g><path class="c" d="M24 64 L46 50 L60 58 L96 36" opacity=".55"/>',
  insan: '<g class="yuzer"><path class="b" d="M40 44 C50 30 70 30 80 40 C90 36 98 38 102 44 C92 46 86 50 80 56 C66 66 46 62 40 44 Z"/><path class="c" d="M40 44 C50 30 70 30 80 40 C90 36 98 38 102 44 C92 46 86 50 80 56 C66 66 46 62 40 44 Z"/><path class="a" d="M58 40 C62 30 72 26 80 28"/></g><path class="f" d="M18 70 C30 60 44 62 54 70Z"/>',
  ab: '<circle class="f" cx="60" cy="42" r="30"/><g class="don">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var a = i * Math.PI / 6; return '<circle class="a" cx="' + (60 + 22 * Math.cos(a)).toFixed(1) + '" cy="' + (42 + 22 * Math.sin(a)).toFixed(1) + '" r="3"/>'; }).join('') + '</g>',
  kriminoloji: '<g class="c">' + [0, 1, 2, 3, 4].map(function (i) { return '<path d="M' + (34 + i * 12) + ' 14 V70"/>'; }).join('') + '<path d="M28 14 H90 M28 70 H90"/></g><g class="parla"><path class="a" d="M60 30 c-10 0 -14 8 -14 14 M60 36 c-6 0 -8 4 -8 8 M60 30 c10 0 14 8 14 14 M60 36 c6 0 8 4 8 8 M60 42 v14"/></g>',
  bilisim: '<rect class="f" x="26" y="18" width="68" height="42" rx="4"/><path class="c" d="M26 18 h68 v42 h-68 z M18 66 h84 l-6 6 h-72 z"/><g class="parla"><rect class="a" x="52" y="36" width="16" height="14" rx="2"/><path class="c" d="M55 36 v-4 a5 5 0 0 1 10 0 v4"/></g>',
  sigorta: '<g class="sallan"><path class="a" d="M30 50 H90 L80 62 H40 Z"/><path class="c" d="M60 50 V20 M60 22 L80 44 H60"/><path class="b" d="M60 22 L80 44 H60 Z"/></g><path class="c dalga" d="M12 68 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0"/>',
  mali: '<ellipse class="f" cx="56" cy="50" rx="30" ry="20"/><path class="c" d="M26 50 C26 36 40 30 56 30 C72 30 86 36 86 50 C86 62 74 70 56 70 C40 70 26 62 26 50 Z M86 46 l8 -2 M40 70 v4 M72 70 v4"/><g class="yuzer"><circle class="a" cx="58" cy="18" r="8"/></g><path class="c" d="M50 30 h12"/>',
  esya: '<path class="f" d="M24 44 L48 26 L72 44 V72 H24Z"/><path class="c" d="M20 46 L48 24 L76 46 M28 42 V72 H68 V42"/><g class="sallan"><circle class="a" cx="92" cy="36" r="8"/><path class="a" d="M92 44 V68 M92 56 h7 M92 64 h5"/></g>',
  miras: '<path class="c" d="M60 72 V40 M60 52 L44 40 M60 46 L76 34"/><g class="yuzer"><circle class="f" cx="60" cy="28" r="18"/><circle class="f" cx="40" cy="38" r="12"/><circle class="f" cx="80" cy="34" r="12"/></g><circle class="a" cx="60" cy="28" r="4"/><circle class="a" cx="40" cy="38" r="3"/><circle class="a" cx="80" cy="34" r="3"/>',
  islam: '<path class="f" d="M22 26 C38 20 50 22 60 28 C70 22 82 20 98 26 V70 C82 64 70 66 60 72 C50 66 38 64 22 70 Z"/><path class="c" d="M60 28 V72"/><g transform="translate(40 46)"><g class="don"><path class="a" d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z"/></g></g><g transform="translate(80 46)"><g class="don"><path class="a" d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z"/></g></g>',
  tip: '<path class="c" d="M36 14 V34 C36 48 60 48 60 34 V14 M60 40 C60 58 76 62 84 52"/><circle class="a parla" cx="86" cy="48" r="7"/><g class="sallan"><rect class="f" x="18" y="50" width="24" height="24" rx="3"/><path class="b" d="M30 54 v16 M22 62 h16"/></g>',
  cevre: '<path class="f" d="M18 72 V44 L32 52 V44 L46 52 V30 H58 V72 Z"/><path class="c" d="M18 72 H102"/><g class="yuzer"><circle class="b" cx="52" cy="20" r="6"/><circle class="b" cx="60" cy="12" r="5"/></g><g class="sallan"><path class="a" d="M86 72 V54 M86 54 C70 52 70 30 86 22 C102 30 102 52 86 54 Z"/></g>',
  tahkim: '<rect class="f" x="30" y="44" width="60" height="8" rx="2"/><path class="c" d="M38 52 V70 M82 52 V70"/><g transform="translate(60 26)"><g class="sallan"><path class="a" d="M0 -14 V10 M-8 10 H8 M-18 -10 H18 M-18 -10 L-23 0 Q-18 4 -13 0 Z M18 -10 L13 0 Q18 4 23 0 Z"/></g></g>'
};
var cizim = function (d) {
  var ic = IL[d.id] || '<path class="f" d="M30 20 h50 v52 h-50z"/><text class="a-t" x="55" y="54" text-anchor="middle">§</text>';
  return '<svg class="kt-il" viewBox="0 0 120 80" aria-hidden="true">' + ic + '</svg>';
};

/* ---------------- yardımcılar ---------------- */
var dersBul = function (id) { return (L.DERS2 || []).filter(function (d) { return d.id === id; })[0]; };
var konular = function (d) { var r = []; (d.kitap || []).forEach(function (b) { (b.k || []).forEach(function (k) { r.push(k); }); }); return r; };
var kut = function () { return K.kut || G.ls.get('kut', { ok: {}, tekrar: {} }); };
var okundu = function (id) { var k = kut(); return !!(k.ok && k.ok[id]); };
var KISI = function (o) { return window.LXKISI ? window.LXKISI.kisi(o) : ''; };
var sayac = function (el, hedef, ek) {
  if (!el) return; var t0 = performance.now(), dur = 1100;
  var f = function (t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(hedef * e) + (ek || ''); if (p < 1 && el.isConnected) requestAnimationFrame(f); };
  if (G.RM) el.textContent = hedef + (ek || ''); else requestAnimationFrame(f);
};

/* ---------------- kütüphane sahnesi ---------------- */
var sahne = function () {
  var D2 = (L.DERS2 || []).slice(0, 26), s = '<svg class="kt-sahne lxk" viewBox="0 0 560 280" role="img" aria-label="Fakülte kütüphanesi: raflarda ders kitapları, masada kitap okuyan öğrenci, yanan masa lambası">';
  s += '<defs><linearGradient id="ktDuv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A20"/><stop offset="1" stop-color="#2A1E16"/></linearGradient><radialGradient id="ktLamba" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFE7A6" stop-opacity=".75"/><stop offset="1" stop-color="#FFE7A6" stop-opacity="0"/></radialGradient><linearGradient id="ktMasa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A5A3A"/><stop offset="1" stop-color="#5A3A26"/></linearGradient></defs>';
  s += '<rect width="560" height="280" rx="18" fill="url(#ktDuv)"/>';
  /* pencere ve ay/güneş */
  s += '<rect x="404" y="26" width="120" height="120" rx="60" fill="#27375E"/><circle class="kt-yildiz" cx="440" cy="60" r="2" fill="#fff"/><circle class="kt-yildiz y2" cx="486" cy="80" r="1.6" fill="#fff"/><circle cx="494" cy="54" r="12" fill="#FFF4C8"/><path d="M404 86 H524 M464 26 V146" stroke="#5A3A26" stroke-width="6"/><rect x="404" y="26" width="120" height="120" rx="60" fill="none" stroke="#6E4A30" stroke-width="8"/>';
  /* raflar */
  [40, 112].forEach(function (y, r) {
    s += '<rect x="22" y="' + (y + 56) + '" width="360" height="8" rx="2" fill="#6E4A30"/>';
    var x = 30; D2.slice(r * 13, r * 13 + 13).forEach(function (d, i) { var h = 40 + (i * 7 + r * 5) % 16, w = 18 + (i % 3) * 4; s += '<g class="kt-kitap" style="--i:' + (i + r * 13) + '"><rect x="' + x + '" y="' + (y + 56 - h) + '" width="' + w + '" height="' + h + '" rx="2" fill="' + d.renk + '"/><rect x="' + (x + 2) + '" y="' + (y + 62 - h) + '" width="' + (w - 4) + '" height="3" fill="#E2B53C" opacity=".8"/><rect x="' + (x + 2) + '" y="' + (y + 56 - 12) + '" width="' + (w - 4) + '" height="2" fill="#E2B53C" opacity=".6"/></g>'; x += w + 3; if (i === 6) { s += '<rect x="' + x + '" y="' + (y + 22) + '" width="16" height="34" rx="2" fill="#C99A2E" transform="rotate(14 ' + (x + 8) + ' ' + (y + 56) + ')"/>'; x += 24; } });
  });
  /* masa, lamba, açık kitap */
  s += '<rect x="250" y="210" width="290" height="16" rx="4" fill="url(#ktMasa)"/><rect x="270" y="226" width="12" height="54" fill="#5A3A26"/><rect x="510" y="226" width="12" height="54" fill="#5A3A26"/>';
  s += '<path class="kt-isik" d="M468 150 L520 210 H400 Z" fill="url(#ktLamba)"/><path d="M462 210 h24 l-6 -6 h-12 z M474 204 V166 L456 150" stroke="#C99A2E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M444 140 l26 -8 l6 18 l-26 8 z" fill="#2F5A46"/><circle class="kt-ampul" cx="462" cy="152" r="4" fill="#FFF4C8"/>';
  s += '<g transform="translate(400 206)"><path d="M-44 0 C-30 -8 -14 -8 0 -2 C14 -8 30 -8 44 0 V4 C30 -4 14 -4 0 2 C-14 -4 -30 -4 -44 4 Z" fill="#FBF6EA" stroke="#C9B48C"/><path class="kt-sayfa" d="M0 -2 C14 -8 30 -8 44 0 V4 C30 -4 14 -4 0 2 Z" fill="#fff" stroke="#C9B48C"/><path d="M-36 -2 h28 M8 -3 h28" stroke="#C9B48C" stroke-width="1"/></g>';
  s += '<g transform="translate(310 210)"><rect x="-22" y="-14" width="44" height="14" rx="2" fill="#7A1F2B"/><rect x="-20" y="-24" width="40" height="10" rx="2" fill="#2E5A88"/></g>';
  /* okuyan öğrenci */
  s += '<g class="kt-ogr">' + KISI({ x: 336, y: 272, olcek: .5, poz: 'otur', sevimli: true, cins: 'K', gorunum: 'genc', ten: '#F0CBA8', sac: '#5A3A22', sacTip: 'uzun', kiyafet: '#7A1F2B', ifade: 'rahat' }) + '</g>';
  s += '<g class="kt-toz" fill="#FFE7A6">' + [[430, 190], [450, 170], [490, 186], [470, 160], [500, 196]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (1.2 + i % 2) + '" style="--i:' + i + '"/>'; }).join('') + '</g>';
  return s + '</svg>';
};

/* ---------------- katalogu zenginleştir ---------------- */
var zengin = function (M) {
  var bas = $('.lx-kut-bas', M); if (!bas || bas.classList.contains('kt') || bas.closest('.lx-da')) return;   /* dilekçe atölyesinin kendi başlığı var */
  var g = $('.lx-kut-bas', M).parentNode;
  /* sayılar */
  var T = 0, OK = 0; (L.DERS2 || []).forEach(function (d) { konular(d).forEach(function (k) { T++; if (okundu(k.id)) OK++; }); });
  var dk = 0, m = /(\d+)\s*dk/.exec(bas.textContent || ''); if (m) dk = +m[1];
  var tk = 0; var kb = D.querySelector('[data-ks="tekrar"]'); if (kb) { var mm = /(\d+)/.exec(kb.textContent.replace('Tekrar zamanı', '')); if (mm) tk = +mm[1]; }
  var son = null; try { var hs = (K.hikaye || G.ls.get('hikaye', {})).son; if (hs && hs.k && G.hikayeKonuBul) { var r = G.hikayeKonuBul(hs.k); if (r) son = r; } } catch (e) { }
  bas.classList.add('kt');
  bas.innerHTML = '<div class="kt-hero-y"><span class="k">ders kütüphanesi</span><h2>Bütün dersler, <em>tek yerde</em></h2><p>' + (L.DERS2 || []).length + ' ders, ' + T + ' konu. Her konuda anlatım, kilit maddeler, kavramlar, örnek olay ve animasyonlu ders var.</p>' +
    '<div class="kt-say"><div><b data-kts="' + OK + '">0</b><span>/ ' + T + ' konu okundu</span></div><div><b data-kts="' + dk + '" data-ek=" dk">0</b><span>bugün salonda</span></div><div><b data-kts="' + tk + '">0</b><span>tekrar bekliyor</span></div></div>' +
    (son ? '<button type="button" class="kt-devam" data-ktdevam><span class="kt-dv-i" style="--dr:' + son.d.renk + '">▶</span><span><small>Kaldığın yer · ' + X(son.d.ad) + '</small><b>' + X(son.k.ad) + '</b></span><i>Devam et →</i></button>' : '') +
    '</div><div class="kt-hero-s">' + sahne() + '</div>';
  $$('[data-kts]', bas).forEach(function (b) { sayac(b, +b.getAttribute('data-kts'), b.getAttribute('data-ek') || ''); });
  var dv = $('[data-ktdevam]', bas); if (dv) dv.onclick = function () { G.hikaye(son.k.id); };
  /* sınıf başlıkları */
  $$('.lx-kut-y', g).forEach(function (h, i) {
    var kap = h.nextElementSibling, kartlar = kap ? $$('.lx-dkart', kap) : [], top = 0, ok = 0;
    kartlar.forEach(function (b) { var d = dersBul(b.getAttribute('data-dg')); if (!d) return; konular(d).forEach(function (k) { top++; if (okundu(k.id)) ok++; }); });
    var o = top ? Math.round(100 * ok / top) : 0;
    h.classList.add('kt-y'); h.innerHTML = '<span class="kt-y-n">' + X(h.textContent) + '</span><span class="kt-y-b"><i style="width:' + o + '%"></i></span><span class="kt-y-o">%' + o + ' · ' + kartlar.length + ' ders</span>';
  });
  /* kartlar */
  $$('.lx-dkart', g).forEach(function (b, i) {
    var d = dersBul(b.getAttribute('data-dg')); if (!d) return;
    var u = $('.lx-dk-u', b), sm = $('small', b), a = $('.lx-dk-a', b), bar = $('.lx-dk-bar i', b);
    var oran = bar ? parseFloat(bar.style.width) || 0 : 0, at = a ? a.textContent : '', bas2 = /başlanmadı/.test(at), bitti = oran >= 100;
    var R = 17, C = 2 * Math.PI * R;
    b.classList.add('kt-kart'); b.style.setProperty('--i', i);
    b.innerHTML = '<span class="kt-ust">' + cizim(d) + '<span class="kt-halka" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="' + R + '" class="z"/><circle cx="22" cy="22" r="' + R + '" class="d" style="stroke-dasharray:' + C.toFixed(1) + ';--o:' + (C * (1 - oran / 100)).toFixed(1) + '"/></svg><b>' + Math.round(oran) + '%</b></span></span>' +
      '<span class="kt-alt"><span class="kt-u">' + X(u ? u.textContent : '') + '</span><b class="kt-ad">' + X(d.ad) + '</b><small>' + X(sm ? sm.textContent : '') + '</small>' +
      '<span class="kt-ay"><span class="kt-dr ' + (bitti ? 'bit' : bas2 ? '' : 'dv') + '">' + X(bas2 ? 'Başlanmadı' : at) + '</span><span class="kt-cta">' + (bitti ? 'Tekrar et' : bas2 ? 'Başla' : 'Devam et') + ' <i>→</i></span></span></span>';
    b.setAttribute('aria-label', d.ad + ', ' + (sm ? sm.textContent : '') + ', ' + (bas2 ? 'başlanmadı' : at) + '. Ders panelini aç');
    b.onclick = function () { panel(d, b); };
  });
};

/* ---------------- açılan ders paneli ---------------- */
var panel = function (d, kaynak) {
  var eski = $('.kt-pn'); if (eski) eski.remove();
  var K2 = konular(d), ok = K2.filter(function (k) { return okundu(k.id); }).length, o = K2.length ? Math.round(100 * ok / K2.length) : 0;
  var ilk = K2.filter(function (k) { return !okundu(k.id); })[0] || K2[0];
  var p = D.createElement('div'); p.className = 'kt-pn'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', d.ad + ' ders paneli'); p.style.setProperty('--dr', d.renk);
  p.innerHTML = '<div class="kt-pn-k"><button type="button" class="kt-pn-x" aria-label="Kapat">×</button>' +
    '<header class="kt-pn-b"><div class="kt-pn-il">' + cizim(d) + '</div><div><span class="kt-u">' + X((d.kanun || []).filter(function (x) { return x !== 'DOKTRİN'; }).join(' · ') || 'öğreti') + '</span><h3>' + X(d.ad) + '</h3><p>' + X(d.ozet || '') + '</p><div class="kt-pn-il2"><span class="kt-y-b"><i style="width:' + o + '%"></i></span><em>%' + o + ' · ' + ok + '/' + K2.length + ' konu okundu</em></div></div></header>' +
    '<div class="kt-pn-ey"><button type="button" class="lx-btn pri" data-ktp="hikaye">▶ Animasyonlu dersi başlat</button><button type="button" class="lx-btn" data-ktp="ders">Ders sayfası</button>' + (G.hmgs ? '<button type="button" class="lx-btn" data-ktp="hmgs">HMGS testi</button>' : '') + '</div>' +
    '<ol class="kt-pn-u">' + (d.kitap || []).map(function (b, i) {
      var bo = b.k.filter(function (k) { return okundu(k.id); }).length, ac = b.k.some(function (k) { return ilk && k.id === ilk.id; });
      return '<li class="' + (ac ? 'ac' : '') + '" style="--i:' + i + '"><button type="button" class="kt-un" aria-expanded="' + ac + '"><span>' + (i + 1) + '. Ünite</span><b>' + X(b.b) + '</b><em>' + bo + '/' + b.k.length + '</em></button><ul>' +
        b.k.map(function (k) { var kk = okundu(k.id), sr = ilk && k.id === ilk.id; return '<li class="' + (kk ? 'ok' : sr ? 'sira' : '') + '"><i aria-hidden="true">' + (kk ? '✓' : sr ? '▶' : '') + '</i><span>' + X(k.ad) + '</span><button type="button" data-kth="' + X(k.id) + '" aria-label="' + X(k.ad) + ': animasyonlu ders">▶ İzle</button><button type="button" data-ktk="' + X(k.id) + '" aria-label="' + X(k.ad) + ': konu sayfası">Oku</button></li>'; }).join('') + '</ul></li>';
    }).join('') + '</ol></div>';
  ($('#lx-sim') || D.body).appendChild(p);
  var kapat = function () { p.classList.add('kap'); D.removeEventListener('keydown', esc); setTimeout(function () { p.remove(); if (kaynak && kaynak.isConnected) kaynak.focus(); }, 260); };
  var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } }; D.addEventListener('keydown', esc);
  p.onclick = function (e) { if (e.target === p) kapat(); }; $('.kt-pn-x', p).onclick = kapat;
  var git = function (f) { return function () { p.remove(); D.removeEventListener('keydown', esc); f(); }; };
  $('[data-ktp="hikaye"]', p).onclick = git(function () { if (ilk) G.hikaye(ilk.id); });
  $('[data-ktp="ders"]', p).onclick = git(function () { G.dersGit(d.id); });
  var hm = $('[data-ktp="hmgs"]', p); if (hm) hm.onclick = git(function () { G.hmgs('test'); });
  $$('[data-kth]', p).forEach(function (b) { b.onclick = git(function () { G.hikaye(b.getAttribute('data-kth')); }); });
  $$('[data-ktk]', p).forEach(function (b) { b.onclick = git(function () { G.dersGit(d.id, b.getAttribute('data-ktk')); }); });
  $$('.kt-un', p).forEach(function (b) { b.onclick = function () { var li = b.parentNode, a = !li.classList.contains('ac'); li.classList.toggle('ac', a); b.setAttribute('aria-expanded', a); }; });
  setTimeout(function () { $('.kt-pn-x', p).focus(); var s = $('.sira', p); if (s) s.scrollIntoView({ block: 'nearest' }); }, 60);
};

var eskiKut = G.kutuphane;
G.kutuphane = function (sekme) {
  var r = eskiKut.apply(this, arguments);
  if (!sekme || sekme === 'katalog') { var M = $('#lx-kut-g') || $('#lx-sim-g'); if (M) try { zengin(M); } catch (e) { if (window.console) console.error(e); } }
  return r;
};
var izle = function () { var b = D.querySelector('.lx-kut-bas:not(.kt)'); if (b) try { zengin(b.parentNode); } catch (e) { } };
new MutationObserver(function () { if (D.querySelector('.lx-kut-bas:not(.kt)')) izle(); }).observe(D.body, { childList: true, subtree: true });
G.dersPanel = function (id) { var d = dersBul(id); if (d) panel(d); };
})();
