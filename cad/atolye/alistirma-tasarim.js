/* ===================== MAKET ATÖLYESİ · TASARIM VE UYGULAMA ALIŞTIRMALARI (01.12.2026) =====================
   Mevcut altı görme/okuma alıştırmasına dokuz tasarım alıştırması eklenir. Her biri turludur, sorular her açılışta
   yeniden üretilir, zorluk (temel / orta / ileri) tolerans ve tur sayısını değiştirir. Günün alıştırması seri tutar.
   plandan kesit · merdiven tasarla · aks yerleştir · engelsiz ıslak hacim · ölçü zinciri · çizgi hiyerarşisi ·
   malzeme taraması · aksonometri okuma · hafızadan eskiz. Puan K.alis[id] (0–100, en iyi) → XP ve kariyer yolu. */
(function () {
'use strict';
var A = window.ATL, U = A.U, $ = A.$, $$ = A.$$, X = A.X, K = A.K, R = U.R, RI = U.RI, tr = U.tr;

U.css(`
.ax-al-ust{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;margin:0 0 22px}
.ax-gun{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;padding:18px 20px;border-radius:18px;background:linear-gradient(120deg,#FFF3D6,#FBE6E0);border:2px solid var(--sari);text-align:left;color:var(--ink);transition:transform .25s var(--spring)}
.ax-gun:hover{transform:translateY(-3px)}
.ax-gun .ik{display:grid;place-items:center;width:60px;height:60px;border-radius:16px;background:var(--kart);box-shadow:0 6px 14px rgba(0,0,0,.08)}
.ax-gun .ik svg{width:38px;height:38px;color:var(--kir)}
.ax-gun b{display:block;font:800 19px var(--bas);color:var(--lac)}.ax-gun small{color:var(--muted)}
.ax-seri{display:grid;place-items:center;min-width:78px;padding:8px;border-radius:14px;background:var(--kart)}
.ax-seri b{font:800 26px var(--bas);color:var(--kir)}.ax-seri small{font:600 10px var(--mono);text-transform:uppercase}
.ax-zor{display:grid;gap:8px;padding:16px;border-radius:18px;background:var(--kart);border:1.5px solid var(--line)}
.ax-zor .st-kat button{flex:1}
.ax-bol{display:flex;align-items:baseline;gap:12px;margin:26px 0 12px}
.ax-bol h2{font-size:24px;color:var(--lac);margin:0}.ax-bol span{color:var(--muted);font-size:14px}
.at-al.yeni::after{content:'yeni';position:absolute;top:10px;right:10px;font:700 10px var(--mono);text-transform:uppercase;padding:3px 8px;border-radius:999px;background:var(--ar);color:#fff}
.at-al{position:relative}
.ax-hz{font:700 15px var(--mono);color:var(--kir)}
@media (max-width:820px){.ax-al-ust{grid-template-columns:1fr}}
`);

var AL = [
  { id: 'kesitsec', ad: 'Plandan kesit', alt: 'kesit hattından geçen duvar ve açıklıkları oku, doğru kesiti seç', renk: '#2E5E78' },
  { id: 'merdiven', ad: 'Merdiven tasarla', alt: 'kat yüksekliğine göre rıht ve basamak: Blondel ve yönetmelik', renk: '#C8573A' },
  { id: 'aksyer', ad: 'Aks yerleştir', alt: 'taşıyıcı sisteme göre ekonomik ve dengeli aks düzeni kur', renk: '#4E7A4A' },
  { id: 'engelsiz', ad: 'Engelsiz ıslak hacim', alt: '150 cm dönüş dairesini engelsiz WC’ye sığdır', renk: '#7A4A7A' },
  { id: 'olcuzincir', ad: 'Ölçü zinciri', alt: 'pencere ve kapı ölçülerinden eksik zincir değerlerini bul', renk: '#D9A23A' },
  { id: 'hiyerarsi', ad: 'Çizgi hiyerarşisi', alt: 'her elemanı doğru kalınlık ve çizgi tipiyle düzelt', renk: '#16325C' },
  { id: 'tarama', ad: 'Malzeme taraması', alt: 'kesitteki taramadan malzemeyi tanı', renk: '#8A6A3E' },
  { id: 'aksono', ad: 'Aksonometri okuma', alt: 'kot planından doğru kütleyi seç', renk: '#5A6B7E' },
  { id: 'hafiza', ad: 'Hafızadan eskiz', alt: 'cepheyi birkaç saniye gör, ezberden çiz', renk: '#C8573A' }
];
A.AL_TASARIM = AL;
var IK = {
  kesitsec: '<svg viewBox="0 0 48 48"><path d="M6 40h36M10 40V18h28v22M10 18l14-10 14 10" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M4 28h40" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 3 2 3"/></svg>',
  merdiven: '<svg viewBox="0 0 48 48"><path d="M6 42h8v-7h8v-7h8v-7h8v-7h6" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  aksyer: '<svg viewBox="0 0 48 48"><path d="M8 4v40M24 4v40M40 4v40M4 12h40M4 36h40" stroke="currentColor" stroke-width="1.6" stroke-dasharray="6 2 2 2"/><path d="M6 10h4v4H6zM22 10h4v4h-4zM38 10h4v4h-4zM6 34h4v4H6zM22 34h4v4h-4zM38 34h4v4h-4z" fill="currentColor"/></svg>',
  engelsiz: '<svg viewBox="0 0 48 48"><rect x="5" y="5" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="26" cy="26" r="12" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><rect x="8" y="8" width="8" height="12" fill="currentColor"/></svg>',
  olcuzincir: '<svg viewBox="0 0 48 48"><path d="M4 30h40M8 26v8M20 26v8M30 26v8M40 26v8M5 33l6-6M17 33l6-6M27 33l6-6M37 33l6-6" fill="none" stroke="currentColor" stroke-width="2"/><text x="14" y="22" font-size="9" fill="currentColor" text-anchor="middle">?</text></svg>',
  hiyerarsi: '<svg viewBox="0 0 48 48"><path d="M4 12h40" stroke="currentColor" stroke-width="5"/><path d="M4 22h40" stroke="currentColor" stroke-width="2.4"/><path d="M4 31h40" stroke="currentColor" stroke-width="2" stroke-dasharray="5 3"/><path d="M4 40h40" stroke="currentColor" stroke-width="1"/></svg>',
  tarama: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6 18 18 6M6 30 30 6M6 42 42 6M18 42 42 18M30 42 42 30" stroke="currentColor" stroke-width="1.6"/></svg>',
  aksono: '<svg viewBox="0 0 48 48"><path d="M24 6 40 15v18L24 42 8 33V15zM8 15l16 9 16-9M24 24v18" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 6v-0" stroke="currentColor"/></svg>',
  hafiza: '<svg viewBox="0 0 48 48"><path d="M8 40V20l16-12 16 12v20z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 3"/><circle cx="36" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M36 9v3l2 2" stroke="currentColor" stroke-width="2"/></svg>'
};
var zor = function () { return A.ls.get('zorluk', 1); };
var gunlukId = function () { var b = U.bugun(), h = 0; b.split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 9973; }); return AL[h % AL.length].id; };

/* ---------------- ekran: eski alıştırmalar + yeni bölüm ---------------- */
var eski = A.EKRAN.alistirma;
A.EKRAN.alistirma = function (M) {
  eski(M);
  var bas = $('.at-bas', M), eskiG = $('.at-al-g', M), say = 6 + AL.length, puanlar = Object.keys(K.alis).map(function (k) { return K.alis[k]; }), o = puanlar.length ? Math.round(puanlar.reduce(function (a, b) { return a + b; }, 0) / puanlar.length) : 0;
  var h = document.createElement('div');
  h.innerHTML = U.hero('alistirma', { k: 'zemin kat · maket atölyesi', h1: 'Gör, çiz, <em>kur</em>.', p: 'Önce görmeyi, sonra kurmayı öğren. Okuma alıştırmalarının yanında artık tasarım alıştırmaları da var: merdiven, aks, kesit, engelsiz mekân, ölçü zinciri ve hafızadan eskiz. Her açılışta yeni sorular gelir.', renk: ['#3A2A1E', '#20160F', '#F2C26B'], stat: [[say, 'alıştırma'], [puanlar.length ? '%' + o : '–', 'ortalama'], [K.gun.seri || 0, 'gün seri']] }).replace('</section>', '</section>');
  bas.replaceWith(h.firstChild);
  var gid = gunlukId(), ga = AL.filter(function (a) { return a.id === gid; })[0], bugunOk = K.gun.son === U.bugun(), z = zor();
  var ust = document.createElement('div'); ust.className = 'ax-al-ust';
  ust.innerHTML = '<button type="button" class="ax-gun" data-gun><span class="ik" style="color:' + ga.renk + '">' + IK[gid] + '</span><span><span class="k">günün alıştırması' + (bugunOk ? ' · bugün tamam ✓' : '') + '</span><b>' + X(ga.ad) + '</b><small>' + X(ga.alt) + '. %50 ve üstü seriyi sürdürür.</small></span><span class="ax-seri"><b>' + (K.gun.seri || 0) + '</b><small>gün seri</small></span></button>' +
    '<div class="ax-zor"><span class="k">zorluk</span><div class="st-kat">' + [['Temel', 0], ['Orta', 1], ['İleri', 2]].map(function (x) { return '<button type="button" data-zr="' + x[1] + '" aria-pressed="' + (z === x[1]) + '">' + x[0] + '</button>'; }).join('') + '</div><small class="at-not" style="margin:0">Zorluk tur sayısını, toleransları ve süreleri değiştirir; tasarım alıştırmalarına uygulanır.</small></div>';
  var bol1 = document.createElement('div'); bol1.className = 'ax-bol'; bol1.innerHTML = '<h2>Görme ve okuma</h2><span>serbest el, perspektif, izdüşüm, ölçek, gölge, sembol</span>';
  eskiG.parentNode.insertBefore(ust, eskiG); eskiG.parentNode.insertBefore(bol1, eskiG);
  var bol2 = document.createElement('div'); bol2.className = 'ax-bol'; bol2.innerHTML = '<h2>Tasarım ve uygulama</h2><span>stüdyoda ve şantiyede her gün kullanacağın beceriler</span>';
  var g2 = document.createElement('div'); g2.className = 'at-al-g';
  g2.innerHTML = AL.map(function (a) { var p = K.alis[a.id]; return '<button type="button" class="at-al' + (p == null ? ' yeni' : '') + '" data-alt="' + a.id + '" style="--ar:' + a.renk + '"><span class="ik">' + IK[a.id] + '</span><b>' + X(a.ad) + '</b><small>' + X(a.alt) + '</small><i style="--p:' + (p || 0) + '%"></i><em>' + (p != null ? 'en iyi %' + p : 'henüz denenmedi') + '</em></button>'; }).join('');
  eskiG.parentNode.appendChild(bol2); eskiG.parentNode.appendChild(g2);
  $$('[data-alt]', M).forEach(function (b) { b.onclick = function () { ac(b.getAttribute('data-alt')); }; });
  $('[data-gun]', M).onclick = function () { ac(gid); };
  $$('[data-zr]', M).forEach(function (b) { b.onclick = function () { A.ls.set('zorluk', +b.getAttribute('data-zr')); $$('[data-zr]', M).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
  $$('.at-al .ik path, .at-al .ik circle, .at-al .ik rect', g2).forEach(function (p) { p.setAttribute('pathLength', '1'); });
};

/* ---------------- tur çerçevesi ---------------- */
var ac = function (id) {
  var a = AL.filter(function (x) { return x.id === id; })[0], g = A.simAc('Alıştırma · ' + a.ad, a.alt + ' · ' + ['temel', 'orta', 'ileri'][zor()], a.renk);
  F[id](g, a, zor());
};
A.alTasarimAc = ac;
var turlu = function (g, a, n, turFn) {
  var t = 0, P = [];
  var son = function (p) { P.push(Math.max(0, Math.min(100, p))); t++; if (t >= n) U.bitir({ g: g, id: a.id, ad: a.ad, puan: P.reduce(function (x, y) { return x + y; }, 0) / P.length, tekrar: function () { ac(a.id); }, gunluk: a.id === gunlukId() }); else ciz(); };
  var ciz = function () { A.puanYaz('tur ' + (t + 1) + '/' + n); g.style.position = 'relative'; turFn(t, son); };
  ciz();
};
/* tur sonu geri bildirim + sonraki düğmesi */
var geri = function (kap, ok, metin, devam) {
  kap.innerHTML = '<span class="' + (ok ? 'iyi' : 'zay') + '">' + (ok === true ? 'Doğru. ' : ok === false ? 'Olmadı. ' : '') + '</span>' + X(metin) + ' <button type="button" class="at-btn pri" style="margin-left:8px" data-dv>Devam →</button>';
  var b = $('[data-dv]', kap); b.onclick = devam; try { b.focus(); } catch (e) { }
};
var yon = function (t, n, html) { return '<div class="ax-yon"><b>Tur ' + (t + 1) + ' / ' + n + '.</b> ' + html + '</div>'; };
var F = {};

/* ================= 1 · PLANDAN KESİT ================= */
/* elemanlar kesit hattı boyunca: [x (m), tür: d dış duvar | i iç duvar, açıklık: p pencere | k kapı | y yok] */
var kesitCiz = function (E, W, o) {
  o = o || {}; var s = o.s || 22, ox = 14, H = 3, gy = 120, h = '<svg viewBox="0 0 ' + (W * s + 28) + ' 140">';
  h += '<rect x="0" y="' + gy + '" width="' + (W * s + 28) + '" height="20" fill="url(#axToprak)"/><defs><pattern id="axToprak" width="8" height="6" patternUnits="userSpaceOnUse"><path d="M0 6l3-3 2 2 3-3" fill="none" stroke="#8A6A3E" stroke-width=".7"/></pattern></defs>';
  h += '<rect x="' + ox + '" y="' + (gy - 5) + '" width="' + W * s + '" height="5" fill="#16325C"/><rect x="' + ox + '" y="' + (gy - H * s - 6) + '" width="' + W * s + '" height="6" fill="#16325C"/>';
  E.forEach(function (e) {
    var x = ox + e.x * s - (e.t === 'd' ? 5 : 3), w = e.t === 'd' ? 10 : 6, top = gy - H * s;
    if (e.a === 'y') h += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + H * s + '" fill="#16325C"/>';
    else if (e.a === 'k') h += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + (H - 2.1) * s + '" fill="#16325C"/>';
    else h += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + (H - 2.3) * s + '" fill="#16325C"/><rect x="' + x + '" y="' + (gy - .9 * s - 5) + '" width="' + w + '" height="' + (.9 * s) + '" fill="#16325C"/><path d="M' + (x + w / 2) + ' ' + (top + (H - 2.3) * s) + 'V' + (gy - .9 * s - 5) + '" stroke="#4A9AC8" stroke-width="2"/>';
  });
  return h + '</svg>';
};
var kesitPlan = function (E, W, D, s) {
  var ox = 20, oy = 20, h = '<svg viewBox="0 0 ' + (W * s + 40) + ' ' + (D * s + 50) + '"><rect x="' + ox + '" y="' + oy + '" width="' + W * s + '" height="' + D * s + '" fill="#fff" stroke="#16325C" stroke-width="7"/>';
  var cy = oy + D * s * .5;
  E.forEach(function (e) {
    var x = ox + e.x * s;
    if (e.t === 'i') h += '<line x1="' + x + '" y1="' + oy + '" x2="' + x + '" y2="' + (oy + D * s) + '" stroke="#16325C" stroke-width="4"/>';
    if (e.a === 'p') h += '<rect x="' + (x - 4) + '" y="' + (cy - 16) + '" width="8" height="32" fill="#fff"/><path d="M' + (x - 2) + ' ' + (cy - 16) + 'v32M' + (x + 2) + ' ' + (cy - 16) + 'v32" stroke="#4A9AC8" stroke-width="1.5"/>';
    if (e.a === 'k') h += '<rect x="' + (x - 4) + '" y="' + (cy - 16) + '" width="8" height="32" fill="#fff"/><path d="M' + x + ' ' + (cy - 16) + 'h28" stroke="#16325C" stroke-width="1.6"/><path d="M' + (x + 28) + ' ' + (cy - 16) + 'A28 28 0 0 1 ' + x + ' ' + (cy + 12) + '" fill="none" stroke="#16325C" stroke-width="1" stroke-dasharray="3 2"/>';
  });
  h += '<path d="M6 ' + cy + 'H' + (W * s + 34) + '" stroke="#C8573A" stroke-width="1.6" stroke-dasharray="14 4 3 4"/><text x="8" y="' + (cy - 6) + '" font-size="12" font-weight="800" fill="#C8573A">A</text><text x="' + (W * s + 26) + '" y="' + (cy - 6) + '" font-size="12" font-weight="800" fill="#C8573A">A</text><path d="M8 ' + (cy + 4) + 'v10M' + (W * s + 32) + ' ' + (cy + 4) + 'v10" stroke="#C8573A" stroke-width="2"/>';
  return h + '<text x="' + (ox + W * s / 2) + '" y="' + (D * s + 44) + '" text-anchor="middle" font-size="11" fill="#5D6675">plan · A-A kesit hattı, bakış aşağı (güneye)</text></svg>';
};
F.kesitsec = function (g, a, z) {
  var n = [3, 4, 5][z];
  turlu(g, a, n, function (t, son) {
    var W = RI(10, 14), D = RI(6, 8), ni = z === 2 ? 2 : RI(1, 2), E = [{ x: 0, t: 'd', a: U.sec(['p', 'k', 'y']) }, { x: W, t: 'd', a: U.sec(['p', 'p', 'y']) }];
    var xs = []; while (xs.length < ni) { var x = RI(3, W - 3); if (xs.every(function (q) { return Math.abs(q - x) >= 3; })) xs.push(x); }
    xs.forEach(function (x) { E.push({ x: x, t: 'i', a: U.sec(['k', 'y', 'k']) }); }); E.sort(function (p, q) { return p.x - q.x; });
    var key = function (L) { return L.map(function (e) { return e.x + e.t + e.a; }).join('|'); };
    var V = [E, E.map(function (e) { return { x: W - e.x, t: e.t, a: e.a }; }).sort(function (p, q) { return p.x - q.x; })];
    var v2 = E.map(function (e) { return Object.assign({}, e); }), j = RI(0, v2.length - 1); v2[j].a = { p: 'k', k: 'y', y: 'p' }[v2[j].a]; V.push(v2);
    var v3 = E.map(function (e) { return Object.assign({}, e); }), ii = v3.filter(function (e) { return e.t === 'i'; })[0]; ii.x = ii.x + (ii.x < W / 2 ? 2 : -2); V.push(v3);
    var v4 = E.map(function (e) { return Object.assign({}, e, { a: e.a === 'p' ? 'k' : e.a === 'k' ? 'p' : 'y' }); }); V.push(v4);
    var seen = {}, S = []; V.forEach(function (v) { var k = key(v); if (!seen[k]) { seen[k] = 1; S.push(v); } }); S = S.slice(0, 4);
    var dogruK = key(E), sira = A.karistir(S);
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Plandaki A-A hattından alınan kesit hangisi? Kesilen duvarlar koyu; pencerede parapet (0,90 m), kapıda boşluk 2,10 m görünür.') + '<div style="background:#FBF8F0;border:1.5px solid var(--line);border-radius:14px;padding:8px;max-width:620px;margin:0 auto;width:100%">' + kesitPlan(E, W, D, 34) + '</div><div class="ax-sec4">' + sira.map(function (v, i) { return '<button type="button" data-v="' + i + '">' + kesitCiz(v, W) + '</button>'; }).join('') + '</div><p class="ax-geri"></p></div>';
    $$('[data-v]', g).forEach(function (b) { b.onclick = function () { if (g.querySelector('.ax-sec4.bitti')) return; $('.ax-sec4', g).classList.add('bitti'); var ok = key(sira[+b.getAttribute('data-v')]) === dogruK; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $$('[data-v]', g).forEach(function (x) { if (key(sira[+x.getAttribute('data-v')]) === dogruK) x.classList.add('iyi'); }); geri($('.ax-geri', g), ok, ok ? 'Kesit hattı boyunca her duvarı ve açıklığı doğru okudun.' : 'Hattı soldan sağa izle: hangi duvar kesiliyor, orada pencere mi kapı mı var? Ayna görüntüsüne dikkat.', function () { son(ok ? 100 : 0); }); }; });
  });
};

/* ================= 2 · MERDİVEN TASARLA ================= */
F.merdiven = function (g, a, z) {
  var n = 3;
  turlu(g, a, n, function (t, son) {
    var H = U.yuv(R(2.7, 3.6), 2), konut = Math.random() < .5, rMax = konut ? 18 : 17, aMin = konut ? 27 : 28, Lmax = U.yuv(R(4.2, 5.8) - z * .3, 1), bl = z === 2 ? [61, 63] : [60, 64];
    var nn = Math.round(H / .17), aa = 28;
    g.innerHTML = '<div class="ax-w">' + yon(t, n, (konut ? 'Konut ortak merdiveni' : 'Genel kullanımlı yapı merdiveni') + '. Kat yüksekliği <b>' + tr(H, 2) + ' m</b>, tek kollu merdiven için yatay yer <b>' + tr(Lmax, 1) + ' m</b>. Rıht ≤ ' + rMax + ' cm, basamak ≥ ' + aMin + ' cm, 2r + a = ' + bl[0] + '–' + bl[1] + ' cm.') + '<svg class="ax-tuval" viewBox="0 0 700 320"></svg><div class="ax-sl"><span>Rıht sayısı</span><input type="range" min="10" max="26" value="' + nn + '" data-n><output data-on></output></div><div class="ax-sl"><span>Basamak genişliği</span><input type="range" min="22" max="36" value="' + aa + '" data-a><output data-oa></output></div><div class="ax-olc"></div><div class="at-row"><button type="button" class="at-btn pri" data-k>Merdiveni onayla</button></div><p class="ax-geri"></p></div>';
    var svg = $('svg', g);
    var olc = function () { var r = H / nn * 100, b = 2 * r + aa, L = (nn - 1) * aa / 100; return [['Rıht', tr(r, 1) + ' cm', r <= rMax + .001 && r >= 14.5], ['Basamak', aa + ' cm', aa >= aMin], ['2r + a', tr(b, 1) + ' cm', b >= bl[0] && b <= bl[1]], ['Kol uzunluğu', tr(L, 2) + ' / ' + tr(Lmax, 1) + ' m', L <= Lmax + .001]]; };
    var ciz = function () {
      var r = H / nn, s = Math.min(560 / Math.max(Lmax, (nn - 1) * aa / 100 + .5), 240 / H), ox = 70, gy = 290, d = 'M' + ox + ' ' + gy;
      for (var i = 0; i < nn; i++) { d += 'v' + (-r * s).toFixed(2); if (i < nn - 1) d += 'h' + (aa / 100 * s).toFixed(2); }
      var h = '<rect width="700" height="320" fill="#FBF8F0"/><rect x="' + ox + '" y="' + gy + '" width="' + (Lmax * s) + '" height="8" fill="rgba(46,138,90,.25)"/><text x="' + (ox + Lmax * s / 2) + '" y="' + (gy + 22) + '" text-anchor="middle" font-size="11" fill="#2E8A5A">kullanılabilir yer ' + tr(Lmax, 1) + ' m</text>';
      h += '<rect x="20" y="' + (gy - H * s - 8) + '" width="660" height="8" fill="#16325C" opacity=".85"/><rect x="20" y="' + gy + '" width="50" height="8" fill="#16325C"/>';
      h += '<path d="' + d + 'h40" fill="none" stroke="#C8573A" stroke-width="3" stroke-linejoin="round"/><path d="M' + (ox) + ' ' + (gy - .9 * s) + 'l' + ((nn - 1) * aa / 100 * s) + ' ' + (-(nn - 1) * r * s) + '" stroke="#16325C" stroke-width="1.4" stroke-dasharray="5 4"/><text x="' + (ox + 8) + '" y="' + (gy - .9 * s - 8) + '" font-size="10" fill="#16325C">korkuluk +0,90</text>';
      h += '<text x="40" y="' + (gy - H * s / 2) + '" font-size="12" text-anchor="middle" transform="rotate(-90 40 ' + (gy - H * s / 2) + ')">' + tr(H, 2) + ' m</text>';
      svg.innerHTML = h; $('[data-on]', g).textContent = nn + ' × ' + tr(r * 100, 1) + ' cm'; $('[data-oa]', g).textContent = aa + ' cm';
      $('.ax-olc', g).innerHTML = olc().map(function (o) { return '<div class="' + (o[2] ? 'ok' : 'no') + '"><small>' + o[0] + '</small><b>' + o[1] + '</b></div>'; }).join('');
    };
    ciz();
    $('[data-n]', g).oninput = function () { nn = +this.value; ciz(); }; $('[data-a]', g).oninput = function () { aa = +this.value; ciz(); };
    $('[data-k]', g).onclick = function () { this.disabled = true; var O = olc(), p = O.filter(function (o) { return o[2]; }).length / O.length * 100; geri($('.ax-geri', g), p === 100 ? true : p >= 50 ? null : false, p === 100 ? 'Rahat ve yönetmeliğe uygun bir merdiven.' : 'Önce rıht sayısını kat yüksekliğine böl (r ≈ 16–17,5 cm), sonra a = 63 − 2r ile basamağı bul; kol sığmıyorsa sahanlıklı (iki kollu) merdiven düşün.', function () { son(p); }); };
  });
};

/* ================= 3 · AKS YERLEŞTİR ================= */
var SISX = [['Betonarme çerçeve', 4, 7.5], ['Çelik çerçeve', 6, 12], ['Ahşap kolon-kiriş', 3, 6]];
F.aksyer = function (g, a, z) {
  var n = 3, oranMax = z === 2 ? 1.3 : 1.5;
  turlu(g, a, n, function (t, son) {
    var S = U.sec(SISX), W = U.yuv(R(S[1] * 2.4, S[2] * 4), 1), L = U.yuv(R(S[1] * 1.6, S[2] * 2.6), 1), nx = 2, ny = 2;
    /* en ekonomik geçerli çözüm: geçerli çiftler arasında en az kolon */
    var best = null; for (var i = 1; i <= 12; i++) for (var j = 1; j <= 12; j++) { var lx = W / i, ly = L / j; if (lx >= S[1] && lx <= S[2] && ly >= S[1] && ly <= S[2] && Math.max(lx, ly) / Math.min(lx, ly) <= oranMax) { var k = (i + 1) * (j + 1); if (!best || k < best.k) best = { i: i, j: j, k: k }; } }
    if (!best) { W = U.yuv(S[1] * 3 + 1, 1); L = U.yuv(S[1] * 2 + 1, 1); best = { i: 3, j: 2, k: 12 }; }
    g.innerHTML = '<div class="ax-w">' + yon(t, n, '<b>' + S[0] + '</b> (ekonomik açıklık ' + tr(S[1], 1) + '–' + tr(S[2], 1) + ' m). Yapının oturumu <b>' + tr(W, 1) + ' × ' + tr(L, 1) + ' m</b>. Açıklıklar aralıkta, oran ≤ ' + tr(oranMax, 1) + ' olsun; geçerli çözümler arasında en az kolonlu olanı bul.') + '<svg class="ax-tuval" viewBox="0 0 700 420"></svg><div class="ax-sl"><span>X yönü açıklık</span><input type="range" min="1" max="12" value="2" data-x><output data-ox></output></div><div class="ax-sl"><span>Y yönü açıklık</span><input type="range" min="1" max="12" value="2" data-y><output data-oy></output></div><div class="ax-olc"></div><div class="at-row"><button type="button" class="at-btn pri" data-k>Aks düzenini onayla</button></div><p class="ax-geri"></p></div>';
    var svg = $('svg', g);
    var olc = function () { var lx = W / nx, ly = L / ny, o = Math.max(lx, ly) / Math.min(lx, ly), ar = (lx >= S[1] && lx <= S[2]) && (ly >= S[1] && ly <= S[2]); return { lx: lx, ly: ly, o: o, ar: ar, k: (nx + 1) * (ny + 1) }; };
    var ciz = function () {
      var s = Math.min(580 / W, 330 / L), ox = (700 - W * s) / 2, oy = (420 - L * s) / 2 + 10, o = olc(), h = '<rect width="700" height="420" fill="#FBF8F0"/><rect x="' + ox + '" y="' + oy + '" width="' + W * s + '" height="' + L * s + '" fill="rgba(22,50,92,.06)" stroke="#16325C" stroke-width="3"/>';
      for (var i = 0; i <= nx; i++) { var x = ox + i * W / nx * s; h += '<line x1="' + x + '" y1="' + (oy - 20) + '" x2="' + x + '" y2="' + (oy + L * s + 8) + '" stroke="#C8573A" stroke-dasharray="14 4 2 4"/><circle cx="' + x + '" cy="' + (oy - 28) + '" r="9" fill="#fff" stroke="#C8573A"/><text x="' + x + '" y="' + (oy - 24) + '" font-size="10" text-anchor="middle" fill="#C8573A">' + (i + 1) + '</text>'; }
      for (var j = 0; j <= ny; j++) { var y = oy + j * L / ny * s; h += '<line x1="' + (ox - 20) + '" y1="' + y + '" x2="' + (ox + W * s + 8) + '" y2="' + y + '" stroke="#C8573A" stroke-dasharray="14 4 2 4"/><circle cx="' + (ox - 28) + '" cy="' + y + '" r="9" fill="#fff" stroke="#C8573A"/><text x="' + (ox - 28) + '" y="' + (y + 4) + '" font-size="10" text-anchor="middle" fill="#C8573A">' + 'ABCDEFGHIJKLM'[j] + '</text>'; }
      for (i = 0; i <= nx; i++) for (j = 0; j <= ny; j++) h += '<rect x="' + (ox + i * W / nx * s - 5) + '" y="' + (oy + j * L / ny * s - 5) + '" width="10" height="10" fill="#16325C"/>';
      svg.innerHTML = h; $('[data-ox]', g).textContent = nx + ' × ' + tr(o.lx) + ' m'; $('[data-oy]', g).textContent = ny + ' × ' + tr(o.ly) + ' m';
      $('.ax-olc', g).innerHTML = [['Açıklıklar aralıkta', o.ar ? 'evet' : 'hayır', o.ar], ['Oran', tr(o.o), o.o <= oranMax], ['Kolon sayısı', o.k, true]].map(function (r) { return '<div class="' + (r[2] ? 'ok' : 'no') + '"><small>' + r[0] + '</small><b>' + r[1] + '</b></div>'; }).join('');
    };
    ciz();
    $('[data-x]', g).oninput = function () { nx = +this.value; ciz(); }; $('[data-y]', g).oninput = function () { ny = +this.value; ciz(); };
    $('[data-k]', g).onclick = function () { this.disabled = true; var o = olc(), p = (o.ar ? 40 : 0) + (o.o <= oranMax ? 30 : 0) + (o.ar && o.o <= oranMax ? (o.k <= best.k ? 30 : Math.max(0, 30 - (o.k - best.k) * 5)) : 0); geri($('.ax-geri', g), p >= 100 ? true : p >= 70 ? null : false, 'En ekonomik geçerli çözüm: ' + best.i + ' × ' + best.j + ' açıklık (' + tr(W / best.i) + ' × ' + tr(L / best.j) + ' m, ' + best.k + ' kolon).', function () { son(p); }); };
  });
};

/* ================= 4 · ENGELSİZ ISLAK HACİM ================= */
F.engelsiz = function (g, a, z) {
  var n = [3, 4, 5][z];
  turlu(g, a, n, function (t, son) {
    var W, D, O, tries = 0, rr = .75;
    var bos = function (cx, cy) { if (cx - rr < 0 || cy - rr < 0 || cx + rr > W || cy + rr > D) return false; return O.every(function (o) { if (o.diz) return true; var qx = Math.max(o.x, Math.min(cx, o.x + o.w)), qy = Math.max(o.y, Math.min(cy, o.y + o.d)); return Math.hypot(cx - qx, cy - qy) >= rr - .001; }); };
    do {
      tries++; W = U.yuv(R(2.1, 3.1 - z * .15), 1); D = U.yuv(R(2.1, 3.0 - z * .15), 1); O = [];
      var kose = RI(0, 3), dx = kose % 2 ? W - .9 : 0, dy = kose > 1 ? D - .9 : 0; O.push({ x: dx, y: dy, w: .9, d: .9, ad: 'duş teknesi' });
      var duvar = RI(0, 3), kx = duvar === 0 ? R(1, W - 1.5) : duvar === 1 ? W - .7 : duvar === 2 ? R(1, W - 1.5) : 0, ky = duvar === 0 ? 0 : duvar === 1 ? R(1, D - 1.5) : duvar === 2 ? D - .7 : R(1, D - 1.5);
      O.push(duvar % 2 ? { x: kx, y: ky, w: .7, d: .4, ad: 'klozet' } : { x: kx, y: ky, w: .4, d: .7, ad: 'klozet' });
      var lv = RI(0, 3); O.push(lv % 2 ? { x: lv === 1 ? W - .5 : 0, y: R(.2, D - .8), w: .5, d: .6, ad: 'lavabo (altı boş)', diz: true } : { x: R(.2, W - .8), y: lv === 0 ? 0 : D - .5, w: .6, d: .5, ad: 'lavabo (altı boş)', diz: true });
      if (z === 2) O.push({ x: R(.2, W - .8), y: Math.random() < .5 ? 0 : D - .6, w: .6, d: .6, ad: 'çamaşır makinesi' });
      var ok = false; for (var cx = rr; cx <= W - rr && !ok; cx += .05) for (var cy = rr; cy <= D - rr && !ok; cy += .05) if (bos(cx, cy)) ok = true;
      var cak = O.some(function (o, i) { return O.some(function (q, j) { return i < j && o.x < q.x + q.w && q.x < o.x + o.w && o.y < q.y + q.d && q.y < o.y + o.d; }); });
    } while ((!ok || cak) && tries < 200);
    var s = Math.min(560 / W, 340 / D), ox = (700 - W * s) / 2, oy = (420 - D * s) / 2, c = [W - .3, D - .3];   /* köşeden taşar: öğrenci sürüklemeden geçerli olmaz */
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Engelsiz WC: <b>Ø150 cm dönüş dairesini</b> sürükleyip tekerlekli sandalyenin döneceği boş alana yerleştir. Lavabonun altı diz boşluğudur; daire oraya girebilir. Oda ' + tr(W, 1) + ' × ' + tr(D, 1) + ' m.') + '<svg class="ax-tuval" viewBox="0 0 700 420"></svg><div class="at-row"><button type="button" class="at-btn pri" data-k>Yerleşimi onayla</button></div><p class="ax-geri"></p></div>';
    var svg = $('svg', g);
    var ciz = function () {
      var iyi = bos(c[0], c[1]), h = '<rect width="700" height="420" fill="#FBF8F0"/><rect x="' + ox + '" y="' + oy + '" width="' + W * s + '" height="' + D * s + '" fill="#fff" stroke="#16325C" stroke-width="8"/>';
      O.forEach(function (o) { h += '<rect x="' + (ox + o.x * s) + '" y="' + (oy + o.y * s) + '" width="' + o.w * s + '" height="' + o.d * s + '" fill="' + (o.diz ? 'rgba(74,154,200,.18)' : '#D9CFBC') + '" stroke="#16325C" stroke-width="1.6"' + (o.diz ? ' stroke-dasharray="5 3"' : '') + '/><text x="' + (ox + (o.x + o.w / 2) * s) + '" y="' + (oy + (o.y + o.d / 2) * s + 4) + '" text-anchor="middle" font-size="10" fill="#1B2433">' + X(o.ad) + '</text>'; });
      h += '<path d="M' + (ox + W * s * .3) + ' ' + (oy + D * s) + 'h' + (.9 * s) + '" stroke="#fff" stroke-width="10"/><path d="M' + (ox + W * s * .3) + ' ' + (oy + D * s) + 'a' + (.9 * s) + ' ' + (.9 * s) + ' 0 0 0 ' + (.9 * s) + ' ' + (.9 * s) + '" fill="none" stroke="#16325C" stroke-dasharray="4 3"/><text x="' + (ox + W * s * .3 + .45 * s) + '" y="' + (oy + D * s + 26) + '" text-anchor="middle" font-size="10" fill="#5D6675">kapı dışa açılır · 90 cm</text>';
      h += '<g data-c style="cursor:grab"><circle cx="' + (ox + c[0] * s) + '" cy="' + (oy + c[1] * s) + '" r="' + rr * s + '" fill="' + (iyi ? 'rgba(46,138,90,.2)' : 'rgba(200,87,58,.18)') + '" stroke="' + (iyi ? '#2E8A5A' : '#C8573A') + '" stroke-width="2.4" stroke-dasharray="8 5"/><text x="' + (ox + c[0] * s) + '" y="' + (oy + c[1] * s + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + (iyi ? '#2E8A5A' : '#C8573A') + '">Ø150</text></g>';
      svg.innerHTML = h;
    };
    ciz();
    var akt = false;
    svg.addEventListener('pointerdown', function (e) { if (!e.target.closest('[data-c]')) return; akt = true; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', function (e) { if (!akt) return; var p = U.nokta(svg, e); c = [(p[0] - ox) / s, (p[1] - oy) / s]; ciz(); });
    svg.addEventListener('pointerup', function () { akt = false; });
    $('[data-k]', g).onclick = function () { this.disabled = true; akt = false; var ok = bos(c[0], c[1]); geri($('.ax-geri', g), ok, ok ? 'Sandalye bu alanda rahatça döner.' : 'Daire bir donatıya ya da duvara çarpıyor. TS 9111’e göre engelsiz WC’de Ø150 cm’lik dönüş alanı boş kalmalı.', function () { son(ok ? 100 : 20); }); };
  });
};

/* ================= 5 · ÖLÇÜ ZİNCİRİ ================= */
F.olcuzincir = function (g, a, z) {
  var n = 4, gizSay = [1, 2, 3][z];
  turlu(g, a, n, function (t, son) {
    var P = [], tip = [], k = RI(3, 4);
    for (var i = 0; i < k; i++) { P.push(RI(6, 24) * 10); tip.push('d'); var ac = U.sec([['p', [90, 120, 140, 160, 180]], ['k', [90, 100]]]); P.push(U.sec(ac[1])); tip.push(ac[0]); }
    P.push(RI(6, 24) * 10); tip.push('d');
    var top = P.reduce(function (x, y) { return x + y; }, 0), gz = A.karistir(P.map(function (x, i) { return i; }).concat(z === 2 ? ['T'] : [])).slice(0, gizSay);
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Duvar boyunca ölçü zinciri (cm). Harfli ölçüleri bul: zincir toplamı genel ölçüye eşit olmalı.') + '<svg class="ax-tuval" viewBox="0 0 760 260"></svg><div class="ax-yon" style="gap:14px">' + gz.map(function (j, q) { return '<label style="display:flex;align-items:center;gap:6px"><b>' + 'abc'[q] + ' =</b><input class="ax-inp" inputmode="numeric" data-gz="' + q + '"> cm</label>'; }).join('') + '<button type="button" class="at-btn pri" data-k>Kontrol et</button></div><p class="ax-geri"></p></div>';
    var s = 680 / top, ox = 40, y = 70, h = '<rect width="760" height="260" fill="#FBF8F0"/>', x = ox;
    P.forEach(function (v, i) { var w = v * s; if (tip[i] === 'd') h += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="24" fill="url(#cz-golge)" stroke="#16325C" stroke-width="2.4"/>'; else if (tip[i] === 'p') h += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="24" fill="#fff" stroke="#16325C" stroke-width="1"/><path d="M' + x + ' ' + (y + 10) + 'h' + w + 'M' + x + ' ' + (y + 14) + 'h' + w + '" stroke="#4A9AC8"/>'; else h += '<path d="M' + x + ' ' + y + 'h' + w + 'M' + x + ' ' + y + 'a' + w + ' ' + w + ' 0 0 0 ' + w + ' -' + w * .0 + '" fill="none" stroke="#16325C"/><path d="M' + x + ' ' + y + 'A' + w + ' ' + w + ' 0 0 1 ' + (x + w) + ' ' + (y - w) + 'V' + y + '" fill="none" stroke="#16325C" stroke-dasharray="4 3"/>'; x += w; });
    var dim = function (x1, x2, yy, lab, giz) { return '<g stroke="#1B2433" stroke-width="1"><line x1="' + x1 + '" y1="' + yy + '" x2="' + x2 + '" y2="' + yy + '"/><line x1="' + x1 + '" y1="' + (yy - 6) + '" x2="' + x1 + '" y2="' + (yy + 6) + '"/><line x1="' + x2 + '" y1="' + (yy - 6) + '" x2="' + x2 + '" y2="' + (yy + 6) + '"/><line x1="' + (x1 - 4) + '" y1="' + (yy + 4) + '" x2="' + (x1 + 4) + '" y2="' + (yy - 4) + '"/><line x1="' + (x2 - 4) + '" y1="' + (yy + 4) + '" x2="' + (x2 + 4) + '" y2="' + (yy - 4) + '"/></g><text x="' + (x1 + x2) / 2 + '" y="' + (yy - 6) + '" text-anchor="middle" font-size="12" font-weight="' + (giz ? 800 : 500) + '" fill="' + (giz ? '#C8573A' : '#1B2433') + '">' + lab + '</text>'; };
    x = ox; P.forEach(function (v, i) { var q = gz.indexOf(i); h += dim(x, x + v * s, 140, q >= 0 ? 'abc'[q] : v, q >= 0); x += v * s; });
    var tq = gz.indexOf('T'); h += dim(ox, ox + top * s, 190, tq >= 0 ? 'abc'[tq] : top, tq >= 0);
    h += '<text x="' + ox + '" y="236" font-size="11" fill="#5D6675">üst: dolu duvar · iki çizgi pencere · yay kapı</text>';
    $('svg', g).innerHTML = h;
    $('[data-k]', g).onclick = function () { this.disabled = true; var d = 0; gz.forEach(function (j, q) { var el = $('[data-gz="' + q + '"]', g), v = parseFloat(el.value.replace(',', '.')), dog = j === 'T' ? top : P[j], ok = Math.abs(v - dog) <= 1; el.classList.add(ok ? 'iyi' : 'zay'); if (!ok) el.value = el.value + ' → ' + dog; if (ok) d++; }); var p = d / gz.length * 100; geri($('.ax-geri', g), p === 100 ? true : p > 0 ? null : false, 'Genel ölçü ' + top + ' cm. Eksik parça = genel ölçü − bilinen parçaların toplamı.', function () { son(p); }); };
  });
};

/* ================= 6 · ÇİZGİ HİYERARŞİSİ ================= */
var TIPLER = [['k', 'Kalın sürekli', 'kesilen eleman'], ['o', 'Orta sürekli', 'görünen kenar'], ['g', 'Kesikli', 'gizli / üstte kalan'], ['e', 'Nokta-çizgi', 'aks, eksen'], ['i', 'İnce sürekli', 'ölçü, tarama, yardımcı']];
var STIL = { k: 'stroke-width="5" stroke="#16325C"', o: 'stroke-width="2" stroke="#16325C"', g: 'stroke-width="1.6" stroke="#16325C" stroke-dasharray="8 5"', e: 'stroke-width="1" stroke="#C8573A" stroke-dasharray="16 4 3 4"', i: 'stroke-width=".8" stroke="#1B2433"', n: 'stroke-width="1.8" stroke="#9AA6B2"' };
var ELM = [
  { ad: 'Kesilen dış duvar', t: 'k', d: 'M80 70H620V350H80Z' },
  { ad: 'Kesilen iç duvar', t: 'k', d: 'M330 70V230M330 290V350' },
  { ad: 'Kesilen kolon', t: 'k', d: 'M470 200h24v24h-24z' },
  { ad: 'Mutfak tezgâhı (görünen)', t: 'o', d: 'M90 80H300V120H90' },
  { ad: 'Yatak ve dolap (mobilya)', t: 'o', d: 'M380 100h120v150H380zM560 80h50v120h-50z' },
  { ad: 'Üst kattaki çıkma', t: 'g', d: 'M60 360H640V410H60Z' },
  { ad: 'Tavandaki kiriş', t: 'g', d: 'M80 212H620' },
  { ad: 'Aks çizgisi', t: 'e', d: 'M482 30V440M40 212H680' },
  { ad: 'Ölçü çizgisi', t: 'i', d: 'M80 30H620M80 22V38M620 22V38M330 22V38' },
  { ad: 'Islak hacim taraması', t: 'i', d: 'M90 250l40 -20M90 270l60 -30M90 290l80 -40M90 310l100 -50M90 330l120 -60M100 345l110 -55' }
];
F.hiyerarsi = function (g, a, z) {
  var L = A.karistir(ELM.slice()).slice(0, [6, 8, 10][z]), n = L.length, durum = {};
  turlu(g, a, n, function (t, son) {
    var el = L[t];
    var sahne = function () { return '<svg class="ax-tuval" viewBox="0 0 700 450"><rect width="700" height="450" fill="#FBF8F0"/>' + ELM.map(function (e) { var st = durum[e.ad] ? STIL[e.t] : STIL.n; return '<path d="' + e.d + '" fill="none" ' + st + (e === el ? ' class="ax-vurgu"' : '') + '/>'; }).join('') + '<path d="' + el.d + '" fill="none" stroke="#F2C26B" stroke-width="14" opacity=".45" stroke-linecap="round"/></svg>'; };
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Bu planda bütün çizgiler aynı. Sarı vurgulu eleman <b>' + X(el.ad) + '</b>: nasıl çizilmeli? Doğru cevapladıkça pafta düzelir.') + sahne() + '<div class="ax-sec4" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' + TIPLER.map(function (q) { return '<button type="button" data-t="' + q[0] + '"><svg viewBox="0 0 140 24"><path d="M6 12H134" fill="none" ' + STIL[q[0]] + '/></svg><b style="display:block;font-size:13px">' + q[1] + '</b><small style="color:var(--muted);font-size:11.5px">' + q[2] + '</small></button>'; }).join('') + '</div><p class="ax-geri"></p></div>';
    $$('[data-t]', g).forEach(function (b) { b.onclick = function () { if ($('.ax-sec4.bitti', g)) return; $('.ax-sec4', g).classList.add('bitti'); var ok = b.getAttribute('data-t') === el.t; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $('[data-t="' + el.t + '"]', g).classList.add('iyi'); durum[el.ad] = 1; var s2 = g.querySelector('svg.ax-tuval'); s2.outerHTML = sahne(); geri($('.ax-geri', g), ok, el.ad + ': ' + TIPLER.filter(function (q) { return q[0] === el.t; })[0][1].toLocaleLowerCase('tr') + ' (' + TIPLER.filter(function (q) { return q[0] === el.t; })[0][2] + ').', function () { son(ok ? 100 : 0); }); }; });
  });
};

/* ================= 7 · MALZEME TARAMASI ================= */
var MLZ = [
  ['Beton (donatısız)', '<pattern id="m0" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1.2"/><circle cx="15" cy="12" r="1"/><path d="M8 16l3-5 3 5z" fill="none"/><circle cx="19" cy="3" r=".8"/></pattern>'],
  ['Betonarme', '<pattern id="m1" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14L14 0" /><circle cx="4" cy="4" r="1"/><circle cx="11" cy="10" r=".9"/></pattern>'],
  ['Tuğla / harman tuğla', '<pattern id="m2" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8"/></pattern>'],
  ['Isı yalıtımı (taş yünü / EPS)', '<pattern id="m3" width="24" height="16" patternUnits="userSpaceOnUse"><path d="M0 8q6-8 12 0t12 0" fill="none"/></pattern>'],
  ['Ahşap (kesitte)', '<pattern id="m4" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M2 15q13-14 26 0q-13 14-26 0M8 15q7-7 14 0q-7 7-14 0" fill="none"/></pattern>'],
  ['Tabii zemin (toprak)', '<pattern id="m5" width="20" height="14" patternUnits="userSpaceOnUse"><path d="M0 14l6-6 4 4 6-8 4 4" fill="none"/></pattern>'],
  ['Blokaj / çakıl', '<pattern id="m6" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.5" fill="none"/><circle cx="15" cy="13" r="4" fill="none"/><circle cx="6" cy="16" r="2" fill="none"/></pattern>'],
  ['Sıva / şap', '<pattern id="m7" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".7"/></pattern>'],
  ['Cam', '<pattern id="m8" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M6 34L34 6M14 36L36 14" stroke-width=".8"/></pattern>'],
  ['Su yalıtımı (membran)', '<pattern id="m9" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 5H10" stroke-width="3"/></pattern>']
];
F.tarama = function (g, a, z) {
  var n = [6, 8, 10][z], S = A.karistir(MLZ.map(function (m, i) { return i; })).concat(A.karistir(MLZ.map(function (m, i) { return i; })));
  turlu(g, a, n, function (t, son) {
    var d = S[t], sec = A.karistir([d].concat(A.karistir(MLZ.map(function (m, i) { return i; }).filter(function (i) { return i !== d; })).slice(0, z === 2 ? 4 : 3)));
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Kesitte bu tarama hangi malzemeyi gösterir? (Yaygın gösterim; büro standardına göre küçük farklar olabilir.)') + '<svg class="ax-tuval" viewBox="0 0 700 300" style="max-width:640px;margin:0 auto"><defs><g stroke="#16325C" fill="#16325C" stroke-width="1.1">' + MLZ[d][1] + '</g></defs><rect width="700" height="300" fill="#FBF8F0"/><rect x="170" y="40" width="360" height="220" fill="url(#m' + d + ')" stroke="#16325C" stroke-width="4"/></svg><div class="ax-sec4" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">' + sec.map(function (i) { return '<button type="button" data-m="' + i + '" style="font-weight:600">' + X(MLZ[i][0]) + '</button>'; }).join('') + '</div><p class="ax-geri"></p></div>';
    var pt = $('pattern', g); if (pt) { pt.setAttribute('stroke', '#16325C'); pt.setAttribute('fill', 'none'); $$('circle', pt).forEach(function (c) { if (!c.getAttribute('fill')) c.setAttribute('fill', '#16325C'); }); }
    $$('[data-m]', g).forEach(function (b) { b.onclick = function () { if ($('.ax-sec4.bitti', g)) return; $('.ax-sec4', g).classList.add('bitti'); var ok = +b.getAttribute('data-m') === d; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $('[data-m="' + d + '"]', g).classList.add('iyi'); geri($('.ax-geri', g), ok, MLZ[d][0] + '.', function () { son(ok ? 100 : 0); }); }; });
  });
};

/* ================= 8 · AKSONOMETRİ OKUMA ================= */
F.aksono = function (g, a, z) {
  var n = [4, 5, 6][z], N = z === 2 ? 4 : 3;
  var isoC = function (H) { var P = U.isoP({ s: 22, ox: 110, oy: 60 }), L = []; for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) if (H[j][i]) L.push({ x: i, y: j, z: 0, w: 1, d: 1, h: H[j][i] }); return '<svg viewBox="0 0 220 200">' + U.isoSirala(L).map(function (b) { return U.isoKutu(P, b.x, b.y, 0, 1, 1, b.h, { ust: '#F4F0E4', sol: '#C9D6E8', sag: '#8FA6C4', kenar: '#16325C' }, { sw: 1 }); }).join('') + '</svg>'; };
  turlu(g, a, n, function (t, son) {
    var H, key = function (M) { return M.map(function (r) { return r.join(''); }).join('/'); }, V;
    do {
      H = []; for (var j = 0; j < N; j++) { H.push([]); for (var i = 0; i < N; i++) H[j].push(Math.random() < .2 ? 0 : RI(1, 3)); }
      var ayna = H.map(function (r) { return r.slice().reverse(); }), don = H[0].map(function (c, i) { return H.map(function (r) { return r[i]; }).reverse(); }), bir = H.map(function (r) { return r.slice(); }), q = RI(0, N - 1), w = RI(0, N - 1); bir[q][w] = bir[q][w] === 3 ? 1 : bir[q][w] + 1;
      V = [H, ayna, don, bir];
    } while (new Set(V.map(key)).size < 4);
    var sira = A.karistir(V), dk = key(H);
    var plan = '<svg viewBox="0 0 ' + (N * 50 + 40) + ' ' + (N * 50 + 50) + '" style="max-width:240px;display:block;margin:0 auto">' + H.map(function (r, j) { return r.map(function (h, i) { return '<rect x="' + (20 + i * 50) + '" y="' + (20 + j * 50) + '" width="50" height="50" fill="' + ['#FBF8F0', '#E8EEF7', '#BFD0E6', '#8FA6C4'][h] + '" stroke="#16325C"/><text x="' + (45 + i * 50) + '" y="' + (51 + j * 50) + '" text-anchor="middle" font-size="18" font-weight="800" fill="#16325C">' + (h || '') + '</text>'; }).join(''); }).join('') + '<path d="M' + (20 + N * 25) + ' ' + (N * 50 + 26) + 'v18" stroke="#C8573A" stroke-width="2" marker-end=""/><text x="' + (20 + N * 25) + ' " y="' + (N * 50 + 48) + '" text-anchor="middle" font-size="10" fill="#C8573A">bakış (sağ alttan)</text></svg>';
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Kot planında her karedeki sayı kütlenin kat yüksekliği. İzometrik bakış planın sağ-alt köşesinden. Doğru kütle hangisi?') + '<div style="background:#FBF8F0;border:1.5px solid var(--line);border-radius:14px;padding:8px">' + plan + '</div><div class="ax-sec4">' + sira.map(function (v, i) { return '<button type="button" data-v="' + i + '">' + isoC(v) + '</button>'; }).join('') + '</div><p class="ax-geri"></p></div>';
    $$('[data-v]', g).forEach(function (b) { b.onclick = function () { if ($('.ax-sec4.bitti', g)) return; $('.ax-sec4', g).classList.add('bitti'); var ok = key(sira[+b.getAttribute('data-v')]) === dk; b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $$('[data-v]', g).forEach(function (x) { if (key(sira[+x.getAttribute('data-v')]) === dk) x.classList.add('iyi'); }); geri($('.ax-geri', g), ok, ok ? 'Planı üç boyutta doğru kurdun.' : 'Önce en yüksek kuleyi bul ve köşeye göre yerini kontrol et; ayna ve döndürülmüş seçenekler tuzaktır.', function () { son(ok ? 100 : 0); }); }; });
  });
};

/* ================= 9 · HAFIZADAN ESKİZ ================= */
var CEPHE = [
  function () { var w = R(180, 240), h = R(110, 140), x = 350 - w / 2, y = 240 - h, rf = R(50, 80); return [[[x, 240], [x, y], [350, y - rf], [x + w, y], [x + w, 240], [x, 240]], [[340, 240], [340, 190], [362, 190], [362, 240]], [[x + 24, y + 30], [x + 64, y + 30], [x + 64, y + 66], [x + 24, y + 66], [x + 24, y + 30]], [[x + w - 64, y + 30], [x + w - 24, y + 30], [x + w - 24, y + 66], [x + w - 64, y + 66], [x + w - 64, y + 30]]]; },
  function () { var w = R(90, 120), x = 350 - w / 2, L = [[[x, 240], [x, 40], [x + w, 40], [x + w, 240]], [[x - 10, 40], [x + w + 10, 40]], [[x + 20, 30], [x + 20, 20], [x + w - 20, 20], [x + w - 20, 30]]]; for (var y = 70; y < 220; y += 40) L.push([[x + 30, y], [x + w - 30, y], [x + w - 30, y + 22], [x + 30, y + 22], [x + 30, y]]); return L; },
  function () { var L = [[[160, 240], [160, 90], [540, 90], [540, 240]]], k = RI(3, 4), w = 380 / k; for (var i = 0; i < k; i++) { var x = 160 + i * w, pts = [[x + 12, 240], [x + 12, 170]]; for (var a2 = 180; a2 >= 0; a2 -= 15) pts.push([x + w / 2 + Math.cos(a2 * Math.PI / 180) * (w / 2 - 12), 170 - Math.sin(a2 * Math.PI / 180) * (w / 2 - 12)]); pts.push([x + w - 12, 240]); L.push(pts); } return L; },
  function () { var L = [[[150, 240], [150, 70], [550, 70], [550, 240]], [[140, 70], [560, 70]]]; for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) { var x = 175 + c * 95, y = 95 + r * 48; L.push([[x, y], [x + 60, y], [x + 60, y + 28], [x, y + 28], [x, y]]); } return L; },
  function () { var L = [[[200, 240], [200, 150], [500, 150], [500, 240]]], d = [[220, 150]]; for (var a2 = 180; a2 >= 0; a2 -= 10) d.push([350 + Math.cos(a2 * Math.PI / 180) * 130, 150 - Math.sin(a2 * Math.PI / 180) * 90]); L.push(d); L.push([[330, 240], [330, 190], [370, 190], [370, 240]]); return L; }
];
F.hafiza = function (g, a, z) {
  var n = 3, sure = [6, 4, 3][z];
  turlu(g, a, n, function (t, son) {
    var T = CEPHE[RI(0, CEPHE.length - 1)](), cizgi = [], cur = null, faz = 'bak', kalan = sure;
    var dT = function (L) { return L.map(function (s) { return '<polyline points="' + s.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#16325C" stroke-width="3" stroke-linejoin="round"/>'; }).join(''); };
    g.innerHTML = '<div class="ax-w">' + yon(t, n, 'Cepheyi <b>' + sure + ' saniye</b> incele; sonra kaybolacak ve ezberden çizeceksin. Oranlara ve açıklıkların yerine dikkat et.') + '<svg class="ax-tuval" viewBox="0 0 700 280"><rect width="700" height="280" fill="#FBF8F0"/><path d="M40 240H660" stroke="#B8AE98"/><g class="h-t">' + dT(T) + '</g><g class="h-c" fill="none" stroke="#C8573A" stroke-width="2.6" stroke-linecap="round"></g><path class="h-a" fill="none" stroke="#C8573A" stroke-width="2.6"/></svg><div class="at-row"><span class="ax-hz" data-hz>' + kalan + ' sn</span><button type="button" class="at-btn ince" data-geri disabled>↶ Geri al</button><button type="button" class="at-btn pri" data-k disabled>Çizimi bitir</button></div><p class="ax-geri"></p></div>';
    var svg = $('svg', g), zam = setInterval(function () { if (!svg.isConnected) { clearInterval(zam); return; } kalan--; if (faz === 'bak') { $('[data-hz]', g).textContent = kalan + ' sn'; if (kalan <= 0) { faz = 'ciz'; kalan = 25 - z * 5; $('.h-t', svg).style.opacity = 0; $('[data-k]', g).disabled = false; $('[data-geri]', g).disabled = false; $('[data-hz]', g).textContent = 'çiz! ' + kalan + ' sn'; } } else if (faz === 'ciz') { $('[data-hz]', g).textContent = 'çiz! ' + kalan + ' sn'; if (kalan <= 0) bitir(); } }, 1000);
    A.simDurAyarla(function () { clearInterval(zam); });
    var yaz = function () { $('.h-c', svg).innerHTML = cizgi.map(function (s) { return '<polyline points="' + s.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>'; }).join(''); };
    svg.addEventListener('pointerdown', function (e) { if (faz !== 'ciz') return; cur = [U.nokta(svg, e)]; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', function (e) { if (!cur) return; cur.push(U.nokta(svg, e)); $('.h-a', svg).setAttribute('d', 'M' + cur.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L')); });
    svg.addEventListener('pointerup', function () { if (cur && cur.length > 1) { cizgi.push(cur); yaz(); } cur = null; $('.h-a', svg).setAttribute('d', ''); });
    $('[data-geri]', g).onclick = function () { cizgi.pop(); yaz(); };
    var ornek = function (L, adim) { var o = []; L.forEach(function (s) { for (var i = 1; i < s.length; i++) { var a1 = s[i - 1], b1 = s[i], l = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), k = Math.max(1, Math.round(l / adim)); for (var q = 0; q < k; q++) o.push([a1[0] + (b1[0] - a1[0]) * q / k, a1[1] + (b1[1] - a1[1]) * q / k]); } }); return o; };
    var yakin = function (p, Q) { var m = 1e9; for (var i = 0; i < Q.length; i++) { var d = (p[0] - Q[i][0]) * (p[0] - Q[i][0]) + (p[1] - Q[i][1]) * (p[1] - Q[i][1]); if (d < m) m = d; } return Math.sqrt(m); };
    var bitir = function () {
      if (faz === 'son') return; faz = 'son'; clearInterval(zam); $('[data-k]', g).disabled = true;
      var Ts = ornek(T, 5), Cs = ornek(cizgi, 5), p = 0;
      if (Cs.length) { var r1 = Ts.reduce(function (s, q) { return s + yakin(q, Cs); }, 0) / Ts.length, r2 = Cs.reduce(function (s, q) { return s + yakin(q, Ts); }, 0) / Cs.length, m = (r1 + r2) / 2; p = Math.max(0, Math.min(100, 100 * (1 - (m - 6) / 34))); }
      var tg = $('.h-t', svg); tg.style.opacity = .35; tg.style.transition = 'opacity .4s';
      geri($('.ax-geri', g), p >= 70 ? true : p >= 40 ? null : false, 'Benzerlik %' + Math.round(p) + '. Soluk çizgiler asıl cephe: oranları ve açıklıkların hizasını karşılaştır.', function () { son(p); });
    };
    $('[data-k]', g).onclick = bitir;
  });
};
})();
