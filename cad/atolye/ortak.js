/* ===================== ACADEX ATÖLYE · ORTAK KATMAN (01.12.2026) =====================
   Proje stüdyosu, tasarım alıştırmaları, CAD Akademi ve derinleştirme katmanının ortak parçaları:
   stil, tohumlu rastgele, izometrik çizim, SVG nokta, ilerleme halkası, bitiş kartı ve panel giriş sahneleri (hero). */
(function () {
'use strict';
var A = window.ATL, X = A.X;
var U = A.U = {};

/* ---------------- stil ---------------- */
var CSS = `
/* ortak: sahne başlığı (hero) */
.ax-hero{position:relative;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:22px;align-items:center;margin:0 0 26px;padding:28px 30px;border-radius:22px;background:linear-gradient(135deg,var(--h1,#16325C),var(--h2,#0E2140));color:#EAF0F8;overflow:hidden;box-shadow:0 18px 50px rgba(14,33,64,.28)}
.ax-hero::before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:24px 24px;pointer-events:none}
.ax-hero::after{content:'';position:absolute;inset:0;background:radial-gradient(600px 300px at 85% 10%,rgba(255,255,255,.14),transparent 70%);pointer-events:none}
.ax-hero>*{position:relative;z-index:1}
.ax-hero .k{color:var(--hk,#F2C26B)}
.ax-hero h1{font-size:clamp(30px,4.4vw,50px);color:#fff;margin:0 0 .3em}
.ax-hero h1 em{font-family:var(--el);font-style:normal;font-weight:400;color:var(--hk,#F2C26B)}
.ax-hero p{margin:0;color:#C9D6E8;font-size:16px;max-width:560px}
.ax-hero .at-btn{border-color:rgba(255,255,255,.5);background:rgba(255,255,255,.1);color:#fff}
.ax-hero .at-btn.pri{background:var(--hk,#F2C26B);border-color:var(--hk,#F2C26B);color:#14233D}
.ax-hero-s{width:100%;height:auto;max-height:280px;display:block}
.ax-hero-st{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.ax-hero-st span{display:grid;padding:8px 14px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);min-width:96px}
.ax-hero-st b{font:800 22px/1.1 var(--bas);color:#fff}.ax-hero-st small{font:600 10.5px var(--mono);letter-spacing:.06em;text-transform:uppercase;opacity:.75}
.ax-ciz{stroke-dasharray:1;stroke-dashoffset:1;animation:axCiz 2.4s var(--ease) forwards;animation-delay:calc(var(--d,0) * .18s)}
@keyframes axCiz{to{stroke-dashoffset:0}}
.ax-belir{opacity:0;animation:axBelir .7s var(--ease) forwards;animation-delay:calc(var(--d,0) * .18s)}
@keyframes axBelir{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.ax-yuz{animation:axYuz 5s ease-in-out infinite alternate}
@keyframes axYuz{to{transform:translateY(-6px)}}
.ax-imlec{animation:axImlec 6s ease-in-out infinite}
@keyframes axImlec{0%{transform:translate(0,0)}25%{transform:translate(120px,0)}50%{transform:translate(120px,-70px)}75%{transform:translate(40px,-70px)}100%{transform:translate(0,0)}}
.ax-yanson{animation:axYan 1.1s steps(2) infinite}@keyframes axYan{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.ax-ciz,.ax-belir{animation:none;stroke-dashoffset:0;opacity:1}.ax-yuz,.ax-imlec,.ax-yanson{animation:none}}
@media (max-width:820px){.ax-hero{grid-template-columns:1fr;padding:22px}.ax-hero-s{max-height:200px}}

/* ilerleme halkası */
.ax-halka{display:block}.ax-halka circle{fill:none;stroke-width:6}.ax-halka .z{stroke:rgba(127,127,127,.22)}.ax-halka .o{stroke:var(--hr,#2E8A5A);stroke-linecap:round;transition:stroke-dashoffset .8s var(--ease)}
.ax-halka text{font:800 15px var(--bas);fill:currentColor}

/* sekmeler (kart üstü) */
.ax-sek{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 18px}
.ax-sek button{border:1.5px solid var(--line);background:var(--kart);border-radius:999px;padding:8px 16px;font-weight:600;color:var(--muted)}
.ax-sek button[aria-selected=true]{background:var(--lac);border-color:var(--lac);color:#fff}

/* genel kart ızgarası */
.ax-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.ax-kart{position:relative;display:flex;flex-direction:column;gap:6px;text-align:left;padding:18px;border-radius:18px;background:var(--kart);border:1.5px solid var(--line);color:var(--ink);transition:transform .25s var(--spring),box-shadow .25s,border-color .2s;overflow:hidden}
.ax-kart:hover{transform:translateY(-4px);box-shadow:0 14px 34px rgba(14,33,64,.14);border-color:var(--kr,var(--lac))}
.ax-kart b{font:700 17px/1.25 var(--bas)}.ax-kart small{color:var(--muted);font-size:13px}
.ax-kart .ax-et{position:absolute;top:12px;right:12px;font:600 10.5px var(--mono);text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:999px;background:var(--kag2);color:var(--muted)}
.ax-kart .ax-et.ok{background:#E4F3EA;color:var(--yes)}.ax-kart .ax-et.yeni{background:var(--kr,var(--lac));color:#fff}
.ax-bar{display:block;height:5px;border-radius:5px;background:rgba(127,127,127,.2);overflow:hidden;margin-top:auto}
.ax-bar::after{content:'';display:block;height:100%;width:var(--p,0%);background:var(--kr,var(--sari));border-radius:inherit;transition:width .6s var(--ease)}

/* bitiş kartı (yeni alıştırmalar) */
.ax-son{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:20px;background:rgba(239,234,224,.94);animation:axBelir .4s var(--ease)}
.ax-son .in{max-width:460px;text-align:center;background:var(--kart);border-radius:20px;padding:24px;box-shadow:0 20px 50px rgba(14,33,64,.2)}
.ax-son svg.h{width:110px;height:auto;margin:-60px auto 0;display:block}
.ax-son h3{font-size:44px;color:var(--lac);margin:4px 0}

/* alıştırma çalışma alanı */
.ax-w{max-width:980px;margin:0 auto;display:grid;gap:12px}
.ax-yon{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;background:var(--kart);border:1px solid var(--line)}
.ax-yon b{color:var(--lac)}
.ax-tuval{width:100%;height:auto;display:block;background:#FBF8F0;border-radius:14px;border:1.5px solid var(--line);touch-action:none;user-select:none}
.ax-tuval .gr{stroke:#E4DCC8;stroke-width:.6}
.ax-sec4{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.ax-sec4 button{padding:8px;border-radius:14px;border:2px solid var(--line);background:#FBF8F0;transition:transform .2s var(--spring),border-color .2s}
.ax-sec4 button:hover{transform:translateY(-3px);border-color:var(--lac)}
.ax-sec4 button.iyi{border-color:var(--yes);background:#E4F3EA}.ax-sec4 button.zay{border-color:var(--kir);background:#FBE6E0}
.ax-sec4 svg{width:100%;height:auto;display:block}
.ax-geri{min-height:24px;font-size:14.5px}
.ax-geri .iyi,.ax-geri .zay{font-weight:700}
.ax-sl{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 14px;border-radius:12px;background:var(--kart);border:1px solid var(--line)}
.ax-sl input[type=range]{width:100%;accent-color:var(--lac)}
.ax-sl output{font:700 15px var(--mono);color:var(--lac);min-width:70px;text-align:right}
.ax-olc{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.ax-olc div{padding:10px 12px;border-radius:12px;background:var(--kart);border:1.5px solid var(--line)}
.ax-olc div.ok{border-color:var(--yes);background:#F1F8F3}.ax-olc div.no{border-color:var(--kir);background:#FDF1EC}
.ax-olc small{display:block;font:600 10.5px var(--mono);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.ax-olc b{font:800 18px var(--bas)}
.ax-inp{width:90px;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line);background:#fff;font:600 15px var(--mono)}
.ax-inp.iyi{border-color:var(--yes);background:#E4F3EA}.ax-inp.zay{border-color:var(--kir);background:#FBE6E0}
`;
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
U.css = function (c) { var s = document.createElement('style'); s.textContent = c; document.head.appendChild(s); };

/* ---------------- yardımcılar ---------------- */
U.rng = function (tohum) { var h = 0; String(tohum).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) | 0; }); h = Math.abs(h) || 1; return function () { h = (h * 48271) % 2147483647; return h / 2147483647; }; };
U.R = function (a, b) { return a + Math.random() * (b - a); };
U.RI = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
U.sec = function (a, r) { return a[Math.floor((r || Math.random)() * a.length)]; };
U.yuv = function (v, n) { var k = Math.pow(10, n == null ? 2 : n); return Math.round(v * k) / k; };
U.tr = function (v, n) { return String(U.yuv(v, n == null ? 2 : n)).replace('.', ','); };
U.nokta = function (svg, e) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; var m = svg.getScreenCTM(); if (!m) return [0, 0]; var q = p.matrixTransform(m.inverse()); return [q.x, q.y]; };
U.bugun = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
U.halka = function (oran, boy, renk, yazi) {
  var r = 26, c = 2 * Math.PI * r, o = Math.max(0, Math.min(1, oran || 0));
  return '<svg class="ax-halka" viewBox="0 0 64 64" width="' + (boy || 64) + '" height="' + (boy || 64) + '" style="--hr:' + (renk || '#2E8A5A') + '" aria-hidden="true"><circle class="z" cx="32" cy="32" r="' + r + '"/><circle class="o" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - o)).toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">' + (yazi != null ? X(yazi) : Math.round(o * 100)) + '</text></svg>';
};
/* sürükleme: el(DOM) üzerinde pointer ile; f(dx,dy,olay,başlangıç) */
U.surukle = function (svg, el, bas, hareket, bit) {
  el.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation(); var p0 = U.nokta(svg, e), b = bas ? bas(e) : null; el.setPointerCapture(e.pointerId);
    var mv = function (e2) { var p = U.nokta(svg, e2); hareket(p[0] - p0[0], p[1] - p0[1], b, p); };
    var up = function () { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (bit) bit(b); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
};

/* ---------------- izometrik çizim ---------------- */
/* iso(x,y,z): plan koordinatı (m) → ekran; ölçek s, merkez (ox,oy). x sağ-aşağı, y sol-aşağı, z yukarı. */
U.isoP = function (o) { var s = o.s || 10, ox = o.ox || 0, oy = o.oy || 0; return function (x, y, z) { return [ox + (x - y) * 0.866 * s, oy + (x + y) * 0.5 * s - (z || 0) * s]; }; };
var pts = function (a) { return a.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
U.isoPts = pts;
/* kutu: üst, +y yüzü (sol), +x yüzü (sağ). renk: {ust, sol, sag, kenar}; ek: { sinif, opak, pencere: kat yüksekliği } */
U.isoKutu = function (P, x, y, z, w, d, h, r, ek) {
  ek = ek || {}; r = r || {};
  var a = P(x, y + d, z), b = P(x + w, y + d, z), c = P(x + w, y, z), at = P(x, y + d, z + h), bt = P(x + w, y + d, z + h), ct = P(x + w, y, z + h), dt = P(x, y, z + h);
  var k = r.kenar || '#16325C', sw = ek.sw || 1.2, op = ek.opak != null ? ' fill-opacity="' + ek.opak + '"' : '';
  var s = '<g class="' + (ek.sinif || '') + '">';
  s += '<polygon points="' + pts([a, b, bt, at]) + '" fill="' + (r.sol || '#D9CFBC') + '"' + op + ' stroke="' + k + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
  s += '<polygon points="' + pts([b, c, ct, bt]) + '" fill="' + (r.sag || '#BFB39A') + '"' + op + ' stroke="' + k + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
  s += '<polygon points="' + pts([at, bt, ct, dt]) + '" fill="' + (r.ust || '#F1EBDD') + '"' + op + ' stroke="' + k + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
  if (ek.pencere && h > 1) {
    var kh = ek.pencere, nk = Math.max(1, Math.round(h / kh)), pw = '';
    for (var i = 0; i < nk; i++) {
      var z0 = z + i * kh + kh * .35, z1 = z + i * kh + kh * .8;
      for (var j = 0.6; j < w - 0.6; j += Math.max(1.6, w / Math.max(1, Math.round(w / 2.4)))) { var p1 = P(x + j, y + d, z0), p2 = P(x + Math.min(w - .4, j + 1), y + d, z0), p3 = P(x + Math.min(w - .4, j + 1), y + d, z1), p4 = P(x + j, y + d, z1); pw += '<polygon points="' + pts([p1, p2, p3, p4]) + '"/>'; }
      for (var q = 0.6; q < d - 0.6; q += Math.max(1.6, d / Math.max(1, Math.round(d / 2.4)))) { var r1 = P(x + w, y + q, z0), r2 = P(x + w, y + Math.min(d - .4, q + 1), z0), r3 = P(x + w, y + Math.min(d - .4, q + 1), z1), r4 = P(x + w, y + q, z1); pw += '<polygon points="' + pts([r1, r2, r3, r4]) + '"/>'; }
      if (i > 0) s += '<polyline points="' + pts([P(x, y + d, z + i * kh), P(x + w, y + d, z + i * kh), P(x + w, y, z + i * kh)]) + '" fill="none" stroke="' + k + '" stroke-width=".6" opacity=".5"/>';
    }
    s += '<g fill="' + (ek.camRenk || '#8DB8D8') + '" stroke="' + k + '" stroke-width=".5" opacity=".9">' + pw + '</g>';
  }
  return s + '</g>';
};
U.isoSirala = function (L) { return L.slice().sort(function (p, q) { return (p.x + p.w / 2 + p.y + p.d / 2 + (p.z || 0) * .01) - (q.x + q.w / 2 + q.y + q.d / 2 + (q.z || 0) * .01); }); };
U.isoAgac = function (P, x, y, s) { var t = P(x, y, 0), u = P(x, y, 2.2 * (s || 1)); return '<g class="ax-agac"><path d="M' + t[0].toFixed(1) + ' ' + t[1].toFixed(1) + 'V' + (u[1] + 4).toFixed(1) + '" stroke="#6B4A2E" stroke-width="2"/><circle cx="' + u[0].toFixed(1) + '" cy="' + u[1].toFixed(1) + '" r="' + (9 * (s || 1)).toFixed(1) + '" fill="#6E9A5A" stroke="#3E6A3A" stroke-width="1"/><circle cx="' + (u[0] - 3).toFixed(1) + '" cy="' + (u[1] - 3).toFixed(1) + '" r="' + (3.5 * (s || 1)).toFixed(1) + '" fill="#9CC07E" opacity=".7"/></g>'; };

/* ---------------- bitiş kartı ---------------- */
U.bitir = function (o) {
  /* o: { g (kap), id, puan, ad, tekrar(), liste(), kayit: 'alis'|'cad' } */
  var K = A.K, p = Math.max(0, Math.min(100, Math.round(o.puan))), dep = o.kayit === 'cad' ? K.cad : K.alis, eski = dep[o.id];
  if (!(eski >= p)) dep[o.id] = p;
  if (o.gunluk && p >= 50) { var b = U.bugun(); if (K.gun.son !== b) { var d = new Date(); d.setDate(d.getDate() - 1); var dun = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); K.gun.seri = K.gun.son === dun ? K.gun.seri + 1 : 1; K.gun.son = b; A.toast('Günün alıştırması tamam · seri ' + K.gun.seri + ' gün'); } }
  A.kaydet(); A.ustCiz(); A.puanYaz('%' + p);
  var s = document.createElement('div'); s.className = 'ax-son';
  s.innerHTML = '<div class="in"><svg class="h lxk talk" viewBox="-70 -330 140 345" aria-hidden="true">' + A.kisi({ x: 0, y: 0, cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', sakal: true, kiyafet: '#6B4A2E', kol: p >= 70 ? 'kaldir' : 'isaret', ifade: p >= 85 ? 'rahat' : p >= 70 ? 'normal' : 'endise' }) + '</svg><span class="k">' + X(o.ad || 'bitti') + '</span><h3>%' + p + '</h3><p>' + X(o.yorum || (p >= 85 ? 'Çok iyi. Bu beceri artık elinde.' : p >= 70 ? 'İyi. Kampanyada sayıldı; bir tur daha dene, otursun.' : 'Biraz daha çalışma gerek. İpuçlarını okuyup yeniden dene.')) + (eski != null ? ' (önceki en iyi %' + eski + ')' : '') + '</p><div class="at-row" style="justify-content:center"><button type="button" class="at-btn pri" data-yine>Yeni sorularla tekrar</button><button type="button" class="at-btn" data-liste>Listeye dön</button></div></div>';
  o.g.style.position = 'relative'; o.g.appendChild(s);
  s.querySelector('[data-yine]').onclick = o.tekrar; s.querySelector('[data-liste]').onclick = o.liste || function () { A.simKapat(); };
  if (p >= 70) A.damga('%' + p);
};

/* ---------------- panel giriş sahneleri ---------------- */
var HERO = {
  /* proje stüdyosu: eskiz çizgileri yapıya dönüşür */
  studyo: function () {
    var P = U.isoP({ s: 13, ox: 250, oy: 70 }), s = '<svg class="ax-hero-s" viewBox="0 0 500 300" aria-hidden="true">';
    s += '<g stroke="#F2C26B" stroke-width="1.6" fill="none" stroke-linecap="round">' + ['M40 250 q30 -60 70 -40 t60 -30', 'M48 228 q18 -20 40 -8', 'M70 262 q50 -14 90 -4'].map(function (d, i) { return '<path class="ax-ciz" style="--d:' + i + '" pathLength="1" d="' + d + '"/>'; }).join('') + '</g>';
    s += '<text x="40" y="285" font-family="Architects Daughter,cursive" font-size="15" fill="#F2C26B" class="ax-belir" style="--d:3">eskiz → kütle → yapı</text>';
    var B = [[0, 0, 0, 8, 6, 3], [8, 0, 0, 5, 6, 6], [2, 6, 0, 6, 5, 3]];
    s += '<polygon points="' + pts([P(-2, -2, 0), P(16, -2, 0), P(16, 14, 0), P(-2, 14, 0)]) + '" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-dasharray="4 4"/>';
    U.isoSirala(B.map(function (b) { return { x: b[0], y: b[1], z: b[2], w: b[3], d: b[4], h: b[5] }; })).forEach(function (b, i) {
      s += '<g class="ax-belir" style="--d:' + (4 + i * 2) + '">' + U.isoKutu(P, b.x, b.y, b.z, b.w, b.d, b.h, { ust: '#F4F0E4', sol: '#C9D6E8', sag: '#8FA6C4', kenar: '#0E2140' }, { pencere: 3, camRenk: '#F2C26B' }) + '</g>';
    });
    s += U.isoAgac(P, 15, 11, 1) + U.isoAgac(P, -1, 12, .8);
    s += '<g class="ax-yuz"><path d="M430 40V200" stroke="#F2C26B" stroke-width="5"/><path d="M430 44H320" stroke="#F2C26B" stroke-width="5"/><path d="M335 44v40" stroke="#fff" stroke-width="1.2"/><rect x="328" y="84" width="14" height="10" fill="#fff"/></g>';
    return s + '</svg>';
  },
  /* alıştırmalar: pergel daire çizer, gönye ve T cetvel */
  alistirma: function () {
    var s = '<svg class="ax-hero-s" viewBox="0 0 500 300" aria-hidden="true">';
    s += '<rect x="40" y="40" width="420" height="230" rx="10" fill="#F4F0E4" stroke="#C9B48A" stroke-width="2"/><g stroke="#E2D8C2" stroke-width=".7">';
    for (var i = 60; i < 460; i += 20) s += '<path d="M' + i + ' 42V268"/>'; for (var j = 60; j < 270; j += 20) s += '<path d="M42 ' + j + 'H458"/>';
    s += '</g><g fill="none" stroke="#16325C" stroke-width="2.4" stroke-linecap="round">';
    s += '<circle class="ax-ciz" style="--d:0" pathLength="1" cx="170" cy="150" r="60"/><path class="ax-ciz" style="--d:2" pathLength="1" d="M300 220V110L360 80 420 110V220Z"/><path class="ax-ciz" style="--d:4" pathLength="1" d="M300 110L360 140 420 110M360 140V250"/>';
    s += '<path class="ax-ciz" style="--d:6" pathLength="1" d="M90 240H250" stroke="#C8573A" stroke-dasharray=""/></g>';
    s += '<g class="ax-yuz"><path d="M170 150L150 60M170 150L215 70" stroke="#3A3A3A" stroke-width="4" stroke-linecap="round"/><circle cx="160" cy="58" r="8" fill="#3A3A3A"/></g>';
    s += '<path d="M260 268L460 268 460 238Z" fill="rgba(141,184,216,.45)" stroke="#16325C" stroke-width="1.5"/>';
    s += '<text x="300" y="72" font-family="Architects Daughter,cursive" font-size="15" fill="#C8573A" class="ax-belir" style="--d:6">gör · çiz · kur</text>';
    return s + '</svg>';
  },
  /* CAD Akademi: karanlık ekran, aks ve duvar çizilir, komut satırı yazar */
  cad: function () {
    var s = '<svg class="ax-hero-s" viewBox="0 0 500 300" aria-hidden="true"><rect x="20" y="20" width="460" height="250" rx="14" fill="#0F1724" stroke="#2C4D7A" stroke-width="2"/>';
    s += '<rect x="20" y="20" width="460" height="26" rx="14" fill="#1A2638"/><circle cx="40" cy="33" r="4" fill="#FF6B5F"/><circle cx="54" cy="33" r="4" fill="#F2C26B"/><circle cx="68" cy="33" r="4" fill="#41D98C"/>';
    s += '<g stroke="#1E2C40" stroke-width=".7">'; for (var i = 40; i < 480; i += 20) s += '<path d="M' + i + ' 48V238"/>'; for (var j = 60; j < 240; j += 20) s += '<path d="M22 ' + j + 'H478"/>'; s += '</g>';
    s += '<g stroke="#F2C26B" stroke-width="1" stroke-dasharray="8 3 2 3" fill="none">' + [120, 220, 320, 400].map(function (x, i) { return '<path class="ax-ciz" pathLength="1" style="--d:' + i + '" d="M' + x + ' 56V230"/>'; }).join('') + '<path class="ax-ciz" pathLength="1" style="--d:2" d="M90 90H430M90 200H430"/></g>';
    s += '<g fill="none" stroke="#E8EEF7" stroke-width="5" stroke-linejoin="miter"><path class="ax-ciz" pathLength="1" style="--d:6" d="M120 90H400V200H120Z"/></g><g fill="none" stroke="#E8EEF7" stroke-width="3"><path class="ax-ciz" pathLength="1" style="--d:9" d="M220 90V200M320 90V145"/></g>';
    s += '<g fill="none" stroke="#41D98C" stroke-width="1.4"><path class="ax-ciz" pathLength="1" style="--d:11" d="M248 200a28 28 0 0 0 -28 -28M248 200V172"/></g>';
    s += '<rect x="22" y="240" width="456" height="28" fill="#0B111B"/><text x="34" y="259" font-family="JetBrains Mono,monospace" font-size="12" fill="#41D98C">Komut: <tspan fill="#E8EEF7">DUVAR  kalınlık=20  @560,0</tspan><tspan class="ax-yanson" fill="#41D98C"> ▌</tspan></text>';
    s += '<g class="ax-imlec"><path d="M150 150l0 14 4 -4 4 8 3 -1 -4 -8 6 0z" fill="#fff" stroke="#0F1724"/></g>';
    return s + '</svg>';
  },
  /* dersler: kara tahta + kitap yığını */
  dersler: function () {
    var s = '<svg class="ax-hero-s" viewBox="0 0 500 300" aria-hidden="true"><rect x="40" y="30" width="330" height="200" rx="8" fill="#1F3A2E" stroke="#8A6A4A" stroke-width="8"/>';
    s += '<g fill="none" stroke="#E8EEF7" stroke-width="2" stroke-linecap="round"><path class="ax-ciz" pathLength="1" style="--d:0" d="M80 190H330"/><path class="ax-ciz" pathLength="1" style="--d:1" d="M100 190V110L205 60 310 110V190"/><path class="ax-ciz" pathLength="1" style="--d:3" d="M100 110H310"/>';
    s += '<path class="ax-ciz" pathLength="1" style="--d:4" d="M130 110V190M170 110V190M240 110V190M280 110V190"/></g>';
    s += '<text x="205" y="98" text-anchor="middle" font-family="Architects Daughter,cursive" font-size="14" fill="#F2C26B" class="ax-belir" style="--d:6">oran · düzen · yük</text>';
    [['#C8573A', 0], ['#2E5E78', 1], ['#4E7A4A', 2], ['#D9A23A', 3], ['#7A4A7A', 4]].forEach(function (k) { s += '<rect x="' + (392 - k[1] * 3) + '" y="' + (246 - k[1] * 22) + '" width="92" height="20" rx="3" fill="' + k[0] + '" class="ax-belir" style="--d:' + (k[1] + 2) + '"/>'; });
    s += '<rect x="30" y="236" width="460" height="10" fill="#8A6A4A"/>';
    return s + '</svg>';
  }
};
U.hero = function (tur, o) {
  /* o: { k, h1 (HTML), p, renk:[h1,h2,hk], btn: HTML, stat: [[değer, etiket]] } */
  var r = o.renk || [];
  return '<section class="ax-hero" style="' + (r[0] ? '--h1:' + r[0] + ';' : '') + (r[1] ? '--h2:' + r[1] + ';' : '') + (r[2] ? '--hk:' + r[2] : '') + '"><div><span class="k">' + X(o.k || '') + '</span><h1>' + o.h1 + '</h1><p>' + X(o.p || '') + '</p>' + (o.stat ? '<div class="ax-hero-st">' + o.stat.map(function (x) { return '<span><b>' + X(x[0]) + '</b><small>' + X(x[1]) + '</small></span>'; }).join('') + '</div>' : '') + (o.btn ? '<div class="at-row" style="margin-top:18px">' + o.btn + '</div>' : '') + '</div><div>' + (HERO[tur] ? HERO[tur]() : '') + '</div></section>';
};

/* dersler ekranına giriş sahnesi (mevcut katalog korunur) */
var dEski = A.EKRAN.dersler;
A.EKRAN.dersler = function (M) {
  dEski(M);
  var bas = M.querySelector('.at-bas'); if (!bas) return;
  var n = Object.keys(A.PAKET_LISTE || {}).length, dr = Object.keys(window.ATL_DERIN || {}).length;
  var h = document.createElement('div');
  h.innerHTML = U.hero('dersler', { k: 'çizim salonu · ' + n + ' ders', h1: 'Dersler, <em>derinlemesine</em>.', p: 'Her konu adım adım çizilir. Konuların çoğunda "Derinleş" katmanı da var: ileri bölüm, çözümlü örnek, sık yapılan hatalar ve gerçek bir yapı üzerinden vaka analizi.', renk: ['#1F3A2E', '#12261D', '#F2C26B'], stat: [[n, 'ders'], [dr, 'derin konu'], ['3', 'seviye']] });
  bas.replaceWith(h.firstChild);
};
})();
