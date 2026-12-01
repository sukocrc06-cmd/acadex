/* ===================== CAD AKADEMİ (01.12.2026) =====================
   Bir 2+1 daireyi (11,00 × 8,60 m) baştan sona Acadex CAD'de çizmeyi öğreten 12 sıralı modül:
   arayüz → katman → aks → duvar → kapı-pencere → düzenleme → mahal → ölçü → tarama-kolon → teras-merdiven → kesit → pafta.
   Her modül: koyu CAD ekranında adım adım komut gösterimi (komut satırı yazılır, çizim birikir), komut kartları,
   komut satırına yazılan ve şıklı görevler, kontrol listesi, usta ipuçları ve "Acadex CAD'de aç" bağlantısı.
   Plan modülleri bitirdikçe ana ekrandaki "senin projen" çizimi büyür. Puan: K.cad[modül] (0–100). Komut adları ve
   kısayollar Acadex CAD'deki tanımlarla aynıdır (cad/index.html → tanimla). */
(function () {
'use strict';
var A = window.ATL, U = A.U, $ = A.$, $$ = A.$$, X = A.X, K = A.K;

U.css(`
.cd-yol{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;counter-reset:md}
.cd-md{position:relative;display:grid;grid-template-columns:52px 1fr;gap:12px;align-items:start;text-align:left;padding:16px;border-radius:18px;background:var(--kart);border:1.5px solid var(--line);color:var(--ink);transition:transform .25s var(--spring),box-shadow .25s,border-color .2s}
.cd-md:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(14,33,64,.14);border-color:#2F6BFF}
.cd-md .n{display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:#0F1724;color:#41D98C;font:800 18px var(--mono)}
.cd-md.ok .n{background:#1F9D63;color:#fff}.cd-md.simdi{border-color:#2F6BFF;box-shadow:0 8px 24px rgba(47,107,255,.18)}
.cd-md b{display:block;font:800 16.5px/1.25 var(--bas);color:var(--lac)}.cd-md small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.cd-md .kc{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.cd-md .kc span{font:600 10.5px var(--mono);padding:2px 7px;border-radius:6px;background:#E8EEF7;color:#1F4FD1}
.cd-md em{position:absolute;top:12px;right:12px;font:700 12px var(--mono);font-style:normal;color:#1F9D63}
.cd-ozet{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;margin:0 0 22px;align-items:stretch}
.cd-plan{padding:14px;border-radius:20px;background:#0F1724;border:1px solid #2C4D7A;color:#C9D6E8}
.cd-plan .k{color:#41D98C}.cd-plan h3{color:#fff;font-size:20px;margin:0 0 6px}
.cd-plan .cz-svg{max-height:340px}
.cd-yan{display:grid;gap:12px;align-content:start}
.cd-kutu{padding:16px;border-radius:18px;background:var(--kart);border:1px solid var(--line)}
.cd-kutu ol{margin:6px 0 0;padding-left:20px;font-size:14px}.cd-kutu li{margin:4px 0}
/* koyu CAD ekranı */
.cad-ekran .cz-zemin{fill:#0F1724}
.cad-ekran .cz{stroke:#E8EEF7;fill:none}
.cad-ekran .cz-k{stroke:#FFFFFF;stroke-width:2.6}.cad-ekran .cz-i{stroke:#9FC2FF}.cad-ekran .cz-g{stroke:#F2C26B}
.cad-ekran .cz-e{stroke:#FF6B5F}.cad-ekran .cz-v{stroke:#41D98C}.cad-ekran .cz-y{stroke:#5E7DA8}.cad-ekran .cz-s{stroke:#3A4A63}
.cad-ekran .cz-t text,.cad-ekran text.cz-t{fill:#E8EEF7;font-family:var(--mono)}
.cad-ekran .cz-d line{stroke:#41D98C}.cad-ekran .cz-d text{fill:#41D98C}
.cad-ekran .cz-h{stroke:#9FC2FF;stroke-width:.8}.cad-ekran .cz-nokta{fill:#F2C26B}
.cd-p{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:16px;max-width:1360px;margin:0 auto;align-items:start}
.cd-ek{border-radius:16px;overflow:hidden;background:#0F1724;border:1px solid #2C4D7A;box-shadow:0 16px 40px rgba(14,33,64,.3)}
.cd-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#1A2638;color:#C9D6E8;font:600 12px var(--mono)}
.cd-bar i{width:10px;height:10px;border-radius:50%;display:inline-block}
.cd-bar b{margin-left:8px;color:#fff;font-weight:700}
.cd-tb{display:flex;gap:4px;flex-wrap:wrap;padding:6px 10px;background:#141E2E;border-bottom:1px solid #22324A}
.cd-tb span{font:600 11px var(--mono);padding:4px 8px;border-radius:6px;background:#1E2C40;color:#9FC2FF;border:1px solid transparent}
.cd-tb span.on{border-color:#41D98C;color:#41D98C;background:rgba(65,217,140,.08)}
.cd-ek .cz-svg{max-height:none;background:#0F1724}
.cd-kom{display:flex;align-items:center;gap:8px;padding:10px 14px;background:#0B111B;color:#41D98C;font:600 13px var(--mono);min-height:42px;border-top:1px solid #22324A}
.cd-kom span{color:#E8EEF7;white-space:pre-wrap}.cd-kom .im{animation:axYan 1.1s steps(2) infinite}
.cd-ac{padding:12px 14px;background:#121B29;color:#C9D6E8;font-size:14.5px;border-top:1px solid #22324A;min-height:64px}
.cd-ac b{color:#F2C26B;font:700 12px var(--mono);margin-right:6px}
.cd-dg{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:10px 14px;background:#0F1724;border-top:1px solid #22324A}
.cd-dg .at-btn{background:#1E2C40;border-color:#2C4D7A;color:#E8EEF7}.cd-dg .at-btn.pri{background:#2F6BFF;border-color:#2F6BFF}
.cd-nok{display:flex;gap:4px;margin-left:auto}.cd-nok button{width:12px;height:12px;border-radius:50%;border:0;background:#2C3A52;padding:0}.cd-nok button.on{background:#41D98C}.cd-nok button.g{background:#2F6BFF}
.cd-sag{display:grid;gap:12px}
.cd-sag .ax-sek{margin:0}
.cd-kart{padding:14px;border-radius:16px;background:var(--kart);border:1px solid var(--line)}
.cd-kart h4{margin:0 0 8px}
.cd-kl{display:grid;gap:6px}
.cd-kl div{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:8px 10px;border-radius:10px;background:#F4F6FA;border:1px solid #E1E6EF}
.cd-kl code{grid-row:span 2;align-self:center;font:700 12.5px var(--mono);color:#fff;background:#1F4FD1;padding:4px 8px;border-radius:7px}
.cd-kl b{font-size:13.5px}.cd-kl small{color:var(--muted);font-size:12px}
.cd-g{display:grid;gap:10px}
.cd-gs{padding:10px 12px;border-radius:12px;background:#F4F6FA;border:1px solid #E1E6EF}
.cd-gs p{margin:0 0 8px;font-weight:600;font-size:14px}
.cd-gs .kl{display:flex;align-items:center;gap:6px;background:#0B111B;border-radius:8px;padding:6px 10px;font:600 13px var(--mono);color:#41D98C}
.cd-gs .kl input{flex:1;min-width:0;border:0;background:transparent;color:#E8EEF7;font:600 13px var(--mono);outline:none;text-transform:uppercase}
.cd-gs.iyi{border-color:#1F9D63;background:#E8F6EE}.cd-gs.zay{border-color:#D9443B;background:#FCEDEA}
.cd-gs .ac{font-size:12.5px;margin:6px 0 0;color:var(--ink)}
.cd-gs button.o{display:block;width:100%;text-align:left;margin:4px 0;padding:7px 10px;border-radius:9px;border:1.5px solid #E1E6EF;background:#fff;font-size:13px}
.cd-gs button.o.iyi{border-color:#1F9D63;background:#E8F6EE}.cd-gs button.o.zay{border-color:#D9443B;background:#FCEDEA}
.cd-kon label{display:flex;gap:8px;align-items:flex-start;padding:6px 0;font-size:14px;border-bottom:1px dashed var(--line)}
.cd-ip li{margin:6px 0;font-size:14px}
.cd-ad{list-style:none;padding:0;margin:0;display:grid;gap:4px;counter-reset:ad}
.cd-ad button{width:100%;display:grid;grid-template-columns:26px 1fr;gap:8px;text-align:left;padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:#fff;font-size:13px}
.cd-ad button[aria-current=true]{border-color:#2F6BFF;background:#EAF0FF}
.cd-ad i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#E8EEF7;font:700 11px var(--mono);font-style:normal;color:#1F4FD1}
.cd-ad code{font:600 11.5px var(--mono);color:#1F4FD1}
@media (max-width:1060px){.cd-p,.cd-ozet{grid-template-columns:1fr}}
`);

/* ---------------- geometri yardımcıları (metre → çizim birimi) ---------------- */
var S = 30, OX = 60, OY = 50, VB = '0 0 440 420';
var px = function (x) { return U.yuv(OX + x * S, 1); }, py = function (y) { return U.yuv(OY + y * S, 1); };
var L = function (x1, y1, x2, y2, st) { return ['L', px(x1), py(y1), px(x2), py(y2), st || 'i']; };
var Rc = function (x, y, w, h, st) { return ['R', px(x), py(y), U.yuv(w * S, 1), U.yuv(h * S, 1), st || 'i']; };
var C = function (x, y, r, st) { return ['C', px(x), py(y), U.yuv(r * S, 1), st || 'i']; };
var Ar = function (x, y, r, a1, a2, st) { return ['A', px(x), py(y), U.yuv(r * S, 1), a1, a2, st || 'i']; };
var T = function (x, y, t, b, h) { return ['T', px(x), py(y), t, b || 10, h || 'middle']; };
var Dm = function (x1, y1, x2, y2, t, o) { return ['D', px(x1), py(y1), px(x2), py(y2), t, o]; };
var H = function (pts, d) { return ['H', pts.map(function (p) { return px(p[0]) + ',' + py(p[1]); }).join(' '), d]; };
var O = function (x, y, t) { return ['O', px(x), py(y), t]; };
var tr = function (v) { return U.tr(v, 2); };

/* duvar: yatay (y1<y2) ya da düşey; yüz uzantıları ayrı (köşe birleşimi temiz kalsın), açıklıklar iki yüzü keser */
var parca = function (a, b, ac) { var s = [], cur = a; ac.slice().sort(function (p, q) { return p[0] - q[0]; }).forEach(function (o) { if (o[0] > cur) s.push([cur, Math.min(b, o[0])]); cur = Math.max(cur, o[1]); }); if (cur < b) s.push([cur, b]); return s; };
var duvarY = function (y1, a1, b1, y2, a2, b2, ac, st) { var s = []; parca(a1, b1, ac).forEach(function (q) { s.push(L(q[0], y1, q[1], y1, st || 'k')); }); parca(a2, b2, ac).forEach(function (q) { s.push(L(q[0], y2, q[1], y2, st || 'k')); }); ac.forEach(function (o) { s.push(L(o[0], y1, o[0], y2, st || 'k'), L(o[1], y1, o[1], y2, st || 'k')); }); return s; };
var duvarX = function (x1, a1, b1, x2, a2, b2, ac, st) { var s = []; parca(a1, b1, ac).forEach(function (q) { s.push(L(x1, q[0], x1, q[1], st || 'k')); }); parca(a2, b2, ac).forEach(function (q) { s.push(L(x2, q[0], x2, q[1], st || 'k')); }); ac.forEach(function (o) { s.push(L(x1, o[0], x2, o[0], st || 'k'), L(x1, o[1], x2, o[1], st || 'k')); }); return s; };
var taraY = function (y1, y2, a, b, ac, d) { return parca(a, b, ac).map(function (q) { return H([[q[0], y1], [q[1], y1], [q[1], y2], [q[0], y2]], d); }); };
var taraX = function (x1, x2, a, b, ac, d) { return parca(a, b, ac).map(function (q) { return H([[x1, q[0]], [x2, q[0]], [x2, q[1]], [x1, q[1]]], d); }); };

/* daire: dış 11,00 × 8,60 m; dış duvar 25 cm, iç duvar 10 cm */
var AC = { K: [[.8, 1.6], [4.8, 6.4], [8.4, 10]], G: [[1, 2.8], [5, 9.5]], B: [[3.6, 4.6]], D: [[5.6, 7.4]], W1: [[3.5, 4.4], [4.75, 5.55]], W2: [[8, 8.9]], W4: [[.6, 1.4], [2.6, 3.3]], W6: [[1.2, 2.1]] };
var AX = [.125, 3.8, 7.4, 10.875], AY = [.125, 4.6, 8.475];
var DIS = [].concat(duvarY(0, 0, 11, .25, .25, 10.75, AC.K), duvarY(8.6, 0, 11, 8.35, .25, 10.75, AC.G), duvarX(0, 0, 8.6, .25, .25, 8.35, AC.B), duvarX(11, 0, 8.6, 10.75, .25, 8.35, AC.D));
var IC = [].concat(duvarX(3.75, .25, 8.35, 3.85, .25, 8.35, AC.W1), duvarY(4.55, 3.85, 10.75, 4.65, 3.85, 10.75, AC.W2), duvarX(7.35, .25, 4.55, 7.45, .25, 4.55, []), duvarY(2.75, .25, 3.75, 2.85, .25, 3.75, AC.W4), duvarX(2.35, .25, 2.75, 2.45, .25, 2.75, []), duvarY(5.55, .25, 3.75, 5.65, .25, 3.75, AC.W6));
/* kapılar: menteşe noktası, kanat yönü */
/* kapı: menteşe (x,y), genişlik w, yay a1→a1+90 (y yukarı açı); kanat yayın sonunda, bas=true ise başında */
var kapi = function (x, y, w, a1, bas) { var r = (bas ? a1 : a1 + 90) * Math.PI / 180; return [L(x, y, x + Math.cos(r) * w, y - Math.sin(r) * w, 'i'), Ar(x, y, w, a1, a1 + 90, 'i')]; };
var KAPILAR = [].concat(kapi(.25, 3.6, 1, 270), kapi(3.85, 3.5, .9, 270), kapi(3.85, 4.75, .8, 270), kapi(8, 4.55, .9, 0), kapi(.6, 2.75, .8, 0), kapi(2.6, 2.75, .7, 0), kapi(1.2, 5.65, .9, 270, true));
var pencY = function (y1, y2, a, b) { var m = (y1 + y2) / 2; return [L(a, m, b, m, 'i'), L(a, m - .04, b, m - .04, 'i')]; };
var pencX = function (x1, x2, a, b) { var m = (x1 + x2) / 2; return [L(m, a, m, b, 'i'), L(m - .04, a, m - .04, b, 'i')]; };
var PENC = [].concat(pencY(0, .25, .8, 1.6), pencY(0, .25, 4.8, 6.4), pencY(0, .25, 8.4, 10), pencY(8.35, 8.6, 1, 2.8), pencY(8.35, 8.6, 5, 9.5), pencX(10.75, 11, 5.6, 7.4));
var AKSLAR = [];
AX.forEach(function (x, i) { AKSLAR.push(L(x, -1.1, x, 9.3, 'e'), C(x, -1.45, .32, 'i'), T(x, -1.33, String(i + 1), 10)); });
AY.forEach(function (y, i) { AKSLAR.push(L(-1.1, y, 11.9, y, 'e'), C(-1.45, y, .32, 'i'), T(-1.45, y + .12, 'ABC'[i], 10)); });
var MOB = [Rc(.25, 7.75, 3.5, .6, 'i'), C(.9, 8.05, .2, 'i'), Rc(1.6, 7.85, .9, .4, 'i'), Rc(.25, 6.2, .6, 1.55, 'i'),
  Rc(4.4, .25, 1.6, 2, 'i'), Rc(4.4, .25, 1.6, .5, 'y'), Rc(6.75, .25, .6, 2.2, 'i'), Rc(8.3, .25, 1.4, 2, 'i'), Rc(10.15, 2.4, .6, 2.15, 'i'),
  Rc(4.4, 7.4, 2.4, .85, 'i'), Rc(7.6, 5.4, 1.4, .9, 'i'), C(7.9, 5.25, .18, 'i'), C(8.7, 5.25, .18, 'i'), C(7.9, 6.45, .18, 'i'), C(8.7, 6.45, .18, 'i'),
  Rc(.25, .25, .9, .9, 'i'), L(.25, .25, 1.15, 1.15, 'y'), Rc(1.6, .25, .45, .65, 'i'), Rc(1.65, 2.2, .6, .5, 'i'), C(1.95, 2.45, .15, 'i')];
var MAHAL = [['Salon', 7.3, 6.5, 6.9 * 3.7], ['Yatak odası 1', 5.6, 3.3, 3.5 * 4.3], ['Yatak odası 2', 9.1, 3.3, 3.3 * 4.3], ['Mutfak', 2, 6.9, 3.5 * 2.7], ['Giriş holü', 2, 4.2, 3.5 * 2.7], ['Banyo', 1.3, 1.6, 2.1 * 2.5], ['Kiler', 3.1, 1.6, 1.3 * 2.5]];
var MAHALP = []; MAHAL.forEach(function (m) { MAHALP.push(T(m[1], m[2], m[0], 10), T(m[1], m[2] + .45, tr(m[3]) + ' m²', 9)); });
var OLCU = [Dm(AX[0], 0, AX[1], 0, '367,5', -18), Dm(AX[1], 0, AX[2], 0, '360', -18), Dm(AX[2], 0, AX[3], 0, '347,5', -18), Dm(0, 0, 11, 0, '1100', -34),
  Dm(0, AY[0], 0, AY[1], '447,5', 18), Dm(0, AY[1], 0, AY[2], '387,5', 18), Dm(0, 0, 0, 8.6, '860', 34)];
var KOTP = [T(6.4, 6.0, '▽ ±0,00', 9, 'start'), T(1.5, 2.45, '▽ −0,02', 8, 'start'), T(6.4, 9.6, '▽ −0,15', 9, 'start')];
var KOLONLAR = []; AX.forEach(function (x) { AY.forEach(function (y) { KOLONLAR.push(H([[x - .15, y - .15], [x + .15, y - .15], [x + .15, y + .15], [x - .15, y + .15]], 'golge'), Rc(x - .15, y - .15, .3, .3, 'k')); }); });
var TARA = [].concat(taraY(0, .25, 0, 11, AC.K, 'tugla'), taraY(8.35, 8.6, 0, 11, AC.G, 'tugla'), taraX(0, .25, .25, 8.35, AC.B, 'tugla'), taraX(10.75, 11, .25, 8.35, AC.D, 'tugla'), [H([[.25, .25], [2.35, .25], [2.35, 2.75], [.25, 2.75]], 'cam')]);
var TERAS = [Rc(5, 8.6, 5, 1.4, 'k'), L(5.15, 8.75, 9.85, 8.75, 'g'), L(7, 10, 7, 10.9, 'i'), L(8.2, 10, 8.2, 10.9, 'i'), L(7, 10.3, 8.2, 10.3, 'i'), L(7, 10.6, 8.2, 10.6, 'i'), L(7, 10.9, 8.2, 10.9, 'i'), L(7.6, 10.05, 7.6, 10.8, 'v'), L(7.6, 10.8, 7.5, 10.6, 'v'), L(7.6, 10.8, 7.7, 10.6, 'v'), T(8.5, 10.6, 'İN 3×15', 8, 'start')];

/* ---------------- modüller ---------------- */
var M = [
  { id: 'arayuz', ad: 'Arayüz, birimler ve yakalama', ozet: 'Çizime başlamadan önce: birim, ızgara, dik çizim, nesne yakalama ve komut satırı.', kom: [['LINE', 'L', 'Çizgi; @dx,dy ile göreli nokta, @uzunluk<açı ile kutupsal'], ['ORTHO', 'F8', 'Yalnız yatay/düşey çizim'], ['NESNE YAKALA', 'F3', 'Uç, orta, kesişim, merkez noktalarına kilitlenir'], ['IZGARA', 'F7', 'Arka plan ızgarası'], ['ERASE', 'E', 'Seçili nesneyi siler'], ['Esc / Enter', '', 'Komuttan çık / son komutu tekrarla']],
    adim: [
      { k: 'Ayarlar → birim: santimetre (1 birim = 1 cm)', t: 'Mimari çizimde 1 birim = 1 cm (ya da 1 mm) seçilir ve proje boyunca değişmez. 11 m’lik daire 1100 birim olur; ölçek yalnız çıktıda (pafta) devreye girer.', s: [O(0, 0, '0,0 orijin'), L(0, 0, 3, 0, 'v'), L(0, 0, 0, 3, 'v'), T(3.2, .1, 'X', 10, 'start'), T(.1, 3.4, 'Y', 10, 'start')] },
      { k: 'F7 → ızgara açık · F8 → ORTHO açık', t: 'Izgara referans verir ama çizime girmez. ORTHO açıkken imleç yalnız yatay ve düşey gider; duvar ve aks gibi dik çizgilerde hatayı önler.', s: [L(0, 4, 11, 4, 'y'), L(0, 6, 11, 6, 'y'), L(4, 0, 4, 9, 'y'), L(8, 0, 8, 9, 'y')] },
      { k: 'LINE → 0,0 → @1100,0 → @0,860 → @-1100,0 → K', t: 'Mutlak koordinat (0,0) başlangıcı verir; sonraki noktalar @ ile göreli yazılır. K (kapat) ilk noktaya döner. Fareyle "aşağı yukarı" değil, klavyeyle tam ölçü ver.', s: [L(0, 0, 11, 0, 'i'), L(11, 0, 11, 8.6, 'i'), L(11, 8.6, 0, 8.6, 'i'), L(0, 8.6, 0, 0, 'i'), T(5.5, -.3, '1100', 9), T(11.3, 4.3, '860', 9, 'start')] },
      { k: 'F3 → nesne yakalama: uç, orta, kesişim', t: 'Yakalama açıkken imleç uç noktaya kare, orta noktaya üçgen, kesişime çarpı işaretiyle kilitlenir. Kopuk ve üst üste binen çizgilerin bir numaralı ilacı budur.', s: [O(11, 0, 'uç'), O(5.5, 8.6, 'orta'), O(11, 8.6, 'uç')] },
      { k: 'ERASE → (yardımcı dikdörtgen) → Enter', t: 'Bu dikdörtgen yalnız alıştırmaydı. Gerçek çizim akslarla başlar; yardımcı çizgileri sil ya da kapalı bir katmanda tut.', s: [] }
    ],
    gorev: [{ s: 'Dik (yalnız yatay/düşey) çizim modunu açan tuş?', c: ['F8'] }, { s: 'Son noktadan 360 cm sağa gitmek için komut satırına ne yazarsın?', c: ['@360,0', '@360<0'] }, { s: 'Çizgi komutunun kısayolu?', c: ['L', 'LINE'] }, { s: 'Mimari projede en doğru birim yaklaşımı hangisi?', o: ['Proje boyunca sabit birim (cm ya da mm); ölçek yalnız çıktıda', 'Her paftada farklı birim', 'Çizimi 1/50 küçültüp çizmek', 'Birim fark etmez, ölçü yazısı yeter'], d: 0 }],
    kon: ['Birim santimetre (ya da mm) olarak ayarlandı', 'ORTHO (F8) ve nesne yakalama (F3) açık', 'Noktaları klavyeden @dx,dy ile verdim', 'Yardımcı çizgileri sildim ya da ayrı katmana aldım'],
    ip: ['Enter boşta basılırsa son komut tekrarlanır: aynı komutu ararken zaman kaybetme.', 'Çizgiyi 1099,7 cm çizdiysen “neredeyse doğru” değildir: ölçüler, alan tabloları ve budama ileride bozulur.', 'Acadex CAD’de “Çizimimi kontrol et”, kopuk uçları ve çakışan çizgileri senin yerine bulur.'] },
  { id: 'katman', ad: 'Katman standardı', ozet: 'Her eleman kendi katmanında: renk, çizgi tipi ve çıktı kalınlığı katmandan gelir.', kom: [['Özellik · Katman', 'panel', 'Katman oluştur, renk / çizgi tipi / kalınlık ata, aç-kapa, kilitle'], ['MATCHPROP', 'MA', 'Bir nesnenin katman ve özelliklerini diğerine aktarır'], ['QSELECT', 'QS', 'Katmana ya da türe göre toplu seçim']],
    adim: [
      { k: 'Katman: A-AKS · kırmızı · nokta-çizgi · 0,13 mm', t: 'Aks katmanı ince ve nokta-çizgidir. Katmanlara önek (A- mimari, S- statik, M- mekanik) vermek dosyalar birleştiğinde karışıklığı önler.', s: [L(.5, .8, 4.5, .8, 'e'), T(5, .9, 'A-AKS        0,13  nokta-çizgi', 9, 'start')] },
      { k: 'Katman: A-DUVAR · beyaz · sürekli · 0,50 mm', t: 'Kesilen duvarlar en kalın çizgidir: 1/50’de 0,50–0,70 mm.', s: [L(.5, 1.8, 4.5, 1.8, 'k'), T(5, 1.9, 'A-DUVAR      0,50  sürekli', 9, 'start')] },
      { k: 'Katman: A-KAPI-PENCERE · sarı · 0,25 mm', t: 'Doğramalar, kapı kanatları ve açılış yayları orta-ince çizilir.', s: [L(.5, 2.8, 4.5, 2.8, 'i'), T(5, 2.9, 'A-KAPI-PENC  0,25  sürekli', 9, 'start')] },
      { k: 'Katman: A-UST · kesikli · 0,18 mm', t: 'Kiriş, çıkma, asma tavan gibi kesit düzleminin üstünde kalanlar kesikli.', s: [L(.5, 3.8, 4.5, 3.8, 'g'), T(5, 3.9, 'A-UST        0,18  kesikli', 9, 'start')] },
      { k: 'Katman: A-MOBILYA 0,18 · A-OLCU 0,13 · A-TARAMA 0,09 · A-YAZI 0,18', t: 'Mobilya ince, ölçü ve tarama en ince. Çizgi hiyerarşisi katman tablosunda bir kez kurulur, bütün paftalara aynı yansır.', s: [L(.5, 4.8, 4.5, 4.8, 'y'), T(5, 4.9, 'A-MOBILYA    0,18', 9, 'start'), Dm(.5, 6, 4.5, 6, '400', -6), T(5, 5.9, 'A-OLCU       0,13', 9, 'start'), H([[.5, 6.8], [4.5, 6.8], [4.5, 7.6], [.5, 7.6]], 'tugla'), T(5, 7.3, 'A-TARAMA     0,09', 9, 'start')] }
    ],
    gorev: [{ s: 'Bir nesnenin katman ve çizgi özelliklerini başka bir nesneye aktaran komut?', c: ['MATCHPROP', 'MA', 'EŞLE', 'ESLE'] }, { s: 'Yalnız A-OLCU katmanındaki nesneleri toplu seçmek için hangi komut?', c: ['QSELECT', 'QS', 'FILTER', 'FİLTRE'] }, { s: 'Çizgi kalınlığını nereden vermek en doğru?', o: ['Katmandan (ByLayer); nesneye tek tek değil', 'Her nesneye tek tek', 'Yalnız renge göre, kalınlık vermeden', 'PDF’e çevirdikten sonra'], d: 0 }, { s: 'Kiriş ve üst kat çıkması hangi katmana ve çizgi tipine gider?', o: ['A-UST · kesikli', 'A-DUVAR · kalın sürekli', 'A-AKS · nokta-çizgi', 'A-TARAMA · ince'], d: 0 }],
    kon: ['Katman adları önekli ve tutarlı (A-AKS, A-DUVAR…)', 'Her katmanın rengi, çizgi tipi ve çıktı kalınlığı tanımlı', 'Nesne özellikleri “katmandan” geliyor', '0 (sıfır) katmanına çizim yapmıyorum'],
    ip: ['Büroya girdiğinde ilk iş büro katman standardını iste; kendi standardını dayatma.', 'Yardımcı çizgiler için “yazdırılmaz” bir katman aç: hem çizimde kalır hem çıktıya girmez.', 'Katman kilitlemek, aksları yanlışlıkla taşımanı önler.'] },
  { id: 'aks', ad: 'Akslar', ozet: 'Taşıyıcı sistemin iskeleti: her şey aksa göre çizilir ve ölçülür.', taban: true, kom: [['AKS', 'GRID', 'Aralıkları yazarak aks sistemi ve balonları kurar'], ['OFFSET', 'O', 'Elle aks çoğaltmak için: mesafe ver, kopyala'], ['TEXT', 'T', 'Aks balonu etiketi']],
    adim: [
      { k: 'Katman: A-AKS · AKS → X aralıkları: 367,5 360 347,5', t: 'Önce düşey akslar. Aralıklar aks merkezinden aks merkezine yazılır; dış duvar ortası ilk ve son akstır.', s: AKSLAR.filter(function (p, i) { return i < 12; }) },
      { k: 'AKS → Y aralıkları: 447,5 387,5', t: 'Sonra yatay akslar. Rakamlar (1, 2, 3…) bir yönde, harfler (A, B, C…) diğer yönde verilir.', s: AKSLAR.filter(function (p, i) { return i >= 12; }) },
      { k: 'Kontrol: aks balonları çizim dışında ve hizalı', t: 'Balonlar planın dışında, aynı hizada durur; plan büyüse bile okunur. Akslar planın her iki ucundan taşar.', s: [O(AX[1], AY[1], '2-B'), O(AX[2], AY[1], '3-B')] }
    ], son: AKSLAR,
    gorev: [{ s: 'Aks sistemini aralık yazarak kuran Acadex CAD komutu?', c: ['AKS', 'GRID', 'AKSLAR'] }, { s: 'Mevcut bir aksı 360 cm öteye kopyalamanın en hızlı yolu?', c: ['OFFSET', 'O', 'ÖTELE', 'OTELE'] }, { s: 'Aks aralıkları nereden nereye ölçülür?', o: ['Aks merkezinden aks merkezine', 'Duvar iç yüzünden iç yüzüne', 'Kolon dış yüzünden', 'Pencere ortasından'], d: 0 }],
    kon: ['Akslar A-AKS katmanında ve kilitli', 'Aralıklar tam sayı ya da yarım santim, “yaklaşık” değil', 'Balonlar numaralı (1,2,3) ve harfli (A,B,C)', 'Akslar planın iki ucundan taşıyor'],
    ip: ['Aksları kilitle: duvar çizerken yanlışlıkla taşımak en sık yapılan hatadır.', 'Taşıyıcı sistem değişirse önce aksı değiştir; duvarlar aksa bağlı olduğu için hızla güncellenir.'] },
  { id: 'duvar', ad: 'Duvarlar', ozet: 'Dış duvar 25 cm, iç duvar 10 cm; açıklıklar bırakılarak temiz birleşimler.', taban: true, kom: [['DUVAR', 'WALL · DV', 'Kalınlık ve hizayla (orta / iç / dış) duvar çizer'], ['PLINE', 'PL', 'Tek nesne kapalı dış kontur'], ['OFFSET', 'O', 'Duvar kalınlığı kadar paralel kopya'], ['TRIM', 'TR', 'Kesişen fazlalıkları budar'], ['FILLET', 'F', 'R=0 ile iki çizgiyi köşede birleştirir']],
    adim: [
      { k: 'Katman: A-DUVAR · DUVAR → kalınlık 25 → hiza: dış', t: 'Dış duvarın dış yüzü yapı sınırıdır. DUVAR komutu iki yüzü birlikte çizer; hiza dış seçilince içe doğru 25 cm kalınlık verir.', s: DIS.slice(0, Math.ceil(DIS.length / 2)) },
      { k: 'DUVAR → kapalı dış kontur tamam · pencere ve kapı boşlukları bırakıldı', t: 'Alternatif yol: PLINE ile dış kontur → OFFSET 25 içe → TRIM ile açıklıklar. İki yol da aynı sonucu verir; DUVAR daha hızlı, PLINE+OFFSET daha esnek.', s: DIS.slice(Math.ceil(DIS.length / 2)) },
      { k: 'DUVAR → kalınlık 10 → hiza: orta → iç bölmeler', t: 'İç bölmeler aks ya da mahal ölçüsüne göre çizilir. T birleşimlerde iç duvar dış duvarın iç yüzüne kadar gider, içine girmez.', s: IC },
      { k: 'TRIM / FILLET R=0 → birleşimleri temizle', t: 'Köşelerde taşan ya da kısa kalan uçları FILLET (R=0) ile birleştir, kesişen fazlalıkları TRIM ile buda. Temiz birleşim, tarama ve alan hesabının ön şartıdır.', s: [O(.25, .25, 'köşe'), O(3.85, 4.65, 'T birleşim')] }
    ], son: [].concat(DIS, IC),
    gorev: [{ s: 'Kalınlık ve hiza vererek duvar çizen komut?', c: ['DUVAR', 'WALL', 'DV', 'DU'] }, { s: 'Dış konturu 25 cm içe paralel kopyalamak için?', c: ['OFFSET', 'O', 'ÖTELE', 'OTELE'] }, { s: 'İki çizgiyi köşede tam birleştirmek (R=0) için?', c: ['FILLET', 'F', 'YUVARLA'] }, { s: 'Kesişen fazla çizgi parçasını silmek için?', c: ['TRIM', 'TR', 'BUDA'] }],
    kon: ['Dış duvar 25 cm, iç duvar 10 cm ve doğru katmanda', 'Köşeler kapalı, uçlar kopuk değil', 'T birleşimlerde çizgiler birbirine girmiyor', 'Açıklık yerleri ölçüsünde boş'],
    ip: ['Duvar uçlarını hep nesne yakalamayla bağla; 1 mm’lik boşluk taramayı bozar.', 'Duvar katmanını en son kontrol et: planın okunurluğunun yarısı kalın duvar çizgisidir.'] },
  { id: 'acik', ad: 'Kapı ve pencere', ozet: 'Açıklıklar duvara yerleşir: kanat, açılış yayı ve doğrama.', taban: true, kom: [['KAPI', 'DOOR · KP', 'Duvara kapı yerleştirir; duvar kendiliğinden kesilir'], ['PENCERE', 'WINDOW · PN', 'Duvara pencere; denizlik ve doğrama çizgileri'], ['BLOCK', 'B', 'Tekrarlayan elemanı blok yap'], ['MIRROR', 'MI', 'Açılış yönünü ters çevir']],
    adim: [
      { k: 'Katman: A-KAPI-PENCERE · KAPI → genişlik 100 → giriş', t: 'Giriş kapısı 100 cm, oda kapıları 80–90 cm, ıslak hacim kapıları 70–80 cm. Kanat açıldığında duvara yaslanmalı, başka bir kapıya çarpmamalı.', s: KAPILAR.slice(0, 2) },
      { k: 'KAPI → 90 → yatak odaları · 80 → salon geçişi', t: 'Kanat duvar dibine yakın menteşelenir; açılış yayı mekânın kullanılmayan köşesine düşmeli.', s: KAPILAR.slice(2, 8) },
      { k: 'KAPI → 80 / 70 → banyo, kiler, mutfak', t: 'Banyo kapısı içeride biri düşerse açılabilsin diye dışa ya da sürgülü tasarlanabilir; burada içe açılan kanatlar kullanıldı.', s: KAPILAR.slice(8) },
      { k: 'PENCERE → yatak odaları ve banyo (kuzey)', t: 'Pencere iki çizgiyle (cam / doğrama) gösterilir. Kuzeydeki yatak odası pencereleri ölçülüdür.', s: PENC.slice(0, 6) },
      { k: 'PENCERE → salon (güney 450 cm), mutfak, doğu', t: 'Salonun güney cephesi geniş açılır; doğu penceresi sabah ışığı verir.', s: PENC.slice(6) }
    ], son: [].concat(KAPILAR, PENC),
    gorev: [{ s: 'Duvarı kendiliğinden keserek kapı yerleştiren komut?', c: ['KAPI', 'DOOR', 'KP'] }, { s: 'Kapı açılış yönünü ters çevirmek için?', c: ['MIRROR', 'MI', 'AYNALA'] }, { s: 'Pencere yerleştiren komut?', c: ['PENCERE', 'WINDOW', 'PN'] }, { s: 'Islak hacim (banyo) kapısı için yaygın genişlik?', o: ['70–80 cm', '120 cm', '50 cm', '100 cm üstü'], d: 0 }],
    kon: ['Her kapının genişliği ve açılış yönü kontrol edildi', 'Kanatlar birbirine ya da dolaba çarpmıyor', 'Pencereler doğru duvarda, ölçülü', 'Tekrarlayan doğramalar blok'],
    ip: ['Kapıyı bloktan yerleştirirsen tek yerden değiştirip bütün planı güncellersin.', 'Kapı yayı ince çizgidir; kalın çizilen yay planı kirletir.'] },
  { id: 'duzen', ad: 'Düzenleme ve donatı', ozet: 'Mutfak tezgâhı, mobilya ve ıslak hacim donatısı: OFFSET, COPY, ARRAYRECT, STRETCH.', taban: true, kom: [['OFFSET', 'O', 'Tezgâh derinliği (60 cm) için duvardan paralel'], ['COPY', 'CO', 'Mobilya çoğaltma'], ['ARRAYRECT', 'AR', 'Sandalye, dolap kapağı gibi dizi'], ['STRETCH', 'S', 'Mobilyayı oranını koruyarak uzat'], ['RECT', 'REC', 'Dikdörtgen mobilya ve donatı']],
    adim: [
      { k: 'Katman: A-MOBILYA · OFFSET 60 → mutfak tezgâhı', t: 'Tezgâh derinliği 60 cm. Duvar iç yüzünden OFFSET ile tezgâh önü çizilir; evye ve ocak tezgâh üstüne yerleşir. Buzdolabı 60 × 60.', s: MOB.slice(0, 4) },
      { k: 'RECT → yatak 160 × 200 · STRETCH → 140 × 200', t: 'Yatak odası 1’de çift kişilik yatak ve 60 cm derin dolap. Yatak iki yanında en az 60 cm geçiş kalmalı.', s: MOB.slice(4, 10) },
      { k: 'RECT → kanepe 240 × 85 · masa 140 × 90 · ARRAYRECT → 4 sandalye', t: 'Salonda oturma ve yemek bölümü. Sandalyeler ARRAYRECT ile tek hamlede dizilir.', s: MOB.slice(10, 15) },
      { k: 'RECT / CIRCLE → duş 90 × 90, klozet, lavabo', t: 'Islak hacim donatısı ölçülü çizilir: duş 90 × 90, klozet önünde 60 cm boşluk, lavabo 60 × 50.', s: MOB.slice(15) }
    ], son: MOB,
    gorev: [{ s: 'Dört sandalyeyi tek hamlede satır-sütun dizen komut?', c: ['ARRAYRECT', 'AR', 'ARRAY', 'DİZİ', 'DIZI'] }, { s: 'Yatağı 160’tan 140 cm’ye, bir kenarını çekerek daraltmak için?', c: ['STRETCH', 'S', 'ESNET'] }, { s: 'Tezgâh önünü duvardan 60 cm paralel çizmek için?', c: ['OFFSET', 'O'] }, { s: 'Mutfak tezgâhının standart derinliği?', o: ['60 cm', '40 cm', '90 cm', '120 cm'], d: 0 }],
    kon: ['Mobilya ayrı katmanda ve ince', 'Geçiş genişlikleri (60–90 cm) korunuyor', 'Islak hacim donatısı ölçülü', 'Kapı kanatları mobilyaya çarpmıyor'],
    ip: ['Mobilyayı çizmek tasarımı sınamaktır: kanepe sığmıyorsa salon küçüktür.', 'Hazır mobilya blokları kullan; ölçüsünü yine de kontrol et.'] },
  { id: 'mahal', ad: 'Mahal ve alan', ozet: 'Mahal etiketleri, net alanlar ve alan tablosu.', taban: true, kom: [['MAHAL', 'ROOM · MH', 'Kapalı alana tıkla: ad ve net alanı yazar'], ['AREA', 'AA', 'Alan ölç'], ['MAHALTABLO', 'MT2', 'Bütün mahallerden alan tablosu'], ['MAHALGUNCELLE', 'MAHALG', 'Duvar değişince alanları güncelle']],
    adim: [
      { k: 'Katman: A-YAZI · MAHAL → salon içine tıkla', t: 'MAHAL kapalı sınırı bulur ve net alanı (duvar iç yüzleri arası) yazar. Sınır açıksa alan bulunamaz: duvar birleşimlerinin neden temiz olması gerektiği burada çıkar.', s: MAHALP.slice(0, 2) },
      { k: 'MAHAL → yatak odaları, mutfak, hol', t: 'Yatak odası 1 en az 9–12 m², mutfak 5–10 m² gibi tasarım ölçütleri alan yazısında hemen kontrol edilir.', s: MAHALP.slice(2, 10) },
      { k: 'MAHAL → banyo, kiler · MAHALTABLO', t: 'Alan tablosu bütün mahalleri ve toplam net alanı listeler. Duvar taşınırsa MAHALGUNCELLE ile tablo yenilenir.', s: MAHALP.slice(10).concat([Rc(-.2, 9.15, 4.6, 2.85, 'i'), T(0, 9.45, 'ALAN TABLOSU (net m²)', 8, 'start')], MAHAL.map(function (m, i) { return T(0, 9.8 + i * .28, m[0] + '  ' + tr(m[3]), 7.5, 'start'); }), [T(0, 9.8 + MAHAL.length * .28 + .05, 'TOPLAM  ' + tr(MAHAL.reduce(function (s, m) { return s + m[3]; }, 0)), 8, 'start')]) }
    ], son: MAHALP,
    gorev: [{ s: 'Kapalı alana tıklayınca adı ve net alanı yazan komut?', c: ['MAHAL', 'ROOM', 'ODA', 'MH'] }, { s: 'Bütün mahallerin alan tablosunu oluşturan komut?', c: ['MAHALTABLO', 'ALANTABLO', 'MT2', 'MAHALLISTESI'] }, { s: 'MAHAL bir odanın alanını bulamıyor. En olası neden?', o: ['Duvar birleşiminde boşluk var; sınır kapalı değil', 'Oda çok büyük', 'Katman rengi yanlış', 'Ölçü stili tanımlı değil'], d: 0 }],
    kon: ['Her mahalde ad ve net alan var', 'Alan yazıları okunur, mobilyanın üstüne binmiyor', 'Alan tablosu planla uyumlu', 'Duvar değişikliğinden sonra alanlar güncellendi'],
    ip: ['Net alan duvar iç yüzünden, brüt alan duvar dış yüzünden hesaplanır; ruhsatta ikisi de istenir.'] },
  { id: 'olcu', ad: 'Ölçülendirme ve kotlar', ozet: 'Üç sıralı dış ölçü zinciri, ölçü stili ve kot işaretleri.', taban: true, kom: [['DIMSTYLE', 'D · DST', 'Yazı boyu, ok tipi (eğik çizgi), uzatma çizgisi'], ['DIMLIN', 'DLI · DIM', 'Doğrusal ölçü; art arda zincir'], ['KOT', 'LEVEL · KT', 'Döşeme kotu işareti'], ['DIMALI', 'DAL', 'Eğik kenarın gerçek boyu']],
    adim: [
      { k: 'DIMSTYLE → yazı 2,5 mm (çıktıda) · ok: eğik çizgi', t: 'Mimari ölçüde ok yerine 45° eğik çizgi kullanılır. Yazı boyu çıktıdaki boyutuyla düşünülür: 1/50’de 2,5 mm.', s: [] },
      { k: 'Katman: A-OLCU · DIMLIN → aks aralıkları (iç sıra)', t: 'İlk sıra aks ölçüleri: taşıyıcı sistemin ölçüsü. Zincir boyunca tek tek tıkla, sayılar kendiliğinden toplanır.', s: OLCU.slice(0, 3).concat(OLCU.slice(4, 6)) },
      { k: 'DIMLIN → toplam ölçü (dış sıra)', t: 'En dış sıra toplam yapı ölçüsüdür. Zincirin toplamı genel ölçüye eşit olmalı: 367,5 + 360 + 347,5 = 1075 aks + 2 × 12,5 duvar = 1100.', s: [OLCU[3], OLCU[6]] },
      { k: 'KOT → salon ±0,00 · banyo −0,02 · teras −0,15', t: 'Islak hacim 2 cm aşağıda (su eşiği), teras 15 cm aşağıda. Kotlar plan ve kesitte aynı olmalı.', s: KOTP.slice(0, 2) }
    ], son: OLCU.concat(KOTP.slice(0, 2)),
    gorev: [{ s: 'Ölçü yazısı boyu ve ok tipini ayarlayan komut?', c: ['DIMSTYLE', 'D', 'DST', 'DIMSTY'] }, { s: 'Art arda doğrusal ölçü zinciri için?', c: ['DIMLIN', 'DLI', 'DIM', 'ÖLÇÜ', 'OLCU'] }, { s: 'Döşeme kot işareti koyan komut?', c: ['KOT', 'LEVEL', 'KT'] }, { s: 'Dış ölçü zincirlerinin doğru sırası (içten dışa)?', o: ['Açıklıklar → akslar → toplam', 'Toplam → akslar → açıklıklar', 'Yalnız toplam yeter', 'Akslar → toplam → mobilya'], d: 0 }],
    kon: ['Ölçü stili tanımlı, yazılar okunur boyda', 'Zincir toplamı genel ölçüye eşit', 'Ölçüler A-OLCU katmanında', 'Kotlar plan ve kesitte aynı'],
    ip: ['Ölçüyü elle yazma (override): duvar taşınınca ölçü yalan söyler.', 'Ölçü çizgileri birbirini kesmesin; sıralar arası eşit aralık bırak.'] },
  { id: 'tarama', ad: 'Tarama ve kolonlar', ozet: 'Kesilen duvarlara malzeme taraması, kolonlar ve ıslak hacim zemini.', taban: true, kom: [['HATCH', 'H · BH', 'Kapalı alana desen; malzeme ve ölçek seç'], ['KOLON', 'COLUMN · KL', 'Aks kesişimine kolon'], ['MATCHPROP', 'MA', 'Taramayı başka alana aynı desenle aktar']],
    adim: [
      { k: 'Katman: S-KOLON · KOLON → 30 × 30 → aks kesişimleri', t: 'Kolonlar aks kesişimlerine oturur ve koyu (dolu) gösterilir: betonarme kesildiğinde en koyu eleman odur.', s: KOLONLAR },
      { k: 'Katman: A-TARAMA · HATCH → tuğla (45°) → dış duvarlar', t: 'Kesilen dış duvarlara malzeme taraması. Tarama ölçeği çıktı ölçeğine göre ayarlanır; çok sık tarama pafta üstünde gri leke olur.', s: TARA.slice(0, TARA.length - 1) },
      { k: 'HATCH → seramik → banyo zemini', t: 'Islak hacim zemini ayrı desenle gösterilir; malzeme ve kot farkı bir bakışta okunur.', s: TARA.slice(TARA.length - 1) }
    ], son: KOLONLAR.concat(TARA),
    gorev: [{ s: 'Kapalı alana desen dolduran komut?', c: ['HATCH', 'H', 'BH', 'TARA', 'TARAMA'] }, { s: 'Aks kesişimine kolon yerleştiren komut?', c: ['KOLON', 'COLUMN', 'KL'] }, { s: 'Tarama alanı dolmuyor, tarama dışarı taşıyor. Neden?', o: ['Sınır kapalı değil; duvar ucunda boşluk var', 'Desen ölçeği çok büyük', 'Katman kapalı', 'Ölçü stili yok'], d: 0 }],
    kon: ['Kolonlar aks kesişimlerinde ve koyu', 'Dış duvar taraması kesilen elemanlarda', 'Tarama ölçeği çıktıda okunur', 'Tarama ayrı katmanda ve ince'],
    ip: ['Taramayı en son yap: duvar değiştikçe tarama sınırı bozulur.', 'Tarama ilişkili (associative) olursa duvar uzayınca tarama da uzar.'] },
  { id: 'merdiven', ad: 'Teras ve merdiven', ozet: 'Salon önü teras, bahçeye inen basamaklar ve kot farkları.', taban: true, kom: [['MERDIVEN', 'STAIR · MRD', 'Kat yüksekliğinden rıht/basamak hesaplar ve çizer'], ['KOT', 'KT', 'Teras ve bahçe kotu'], ['RECT', 'REC', 'Teras döşemesi']],
    adim: [
      { k: 'RECT → teras 500 × 140 · OFFSET 15 → su yalıtım kıvrımı', t: 'Teras salonun güney cephesi önünde. Kot −0,15: iç mekâna su girmesin diye eşik farkı bırakılır; içte kesikli çizgi parapet/kıvrım sınırı.', s: TERAS.slice(0, 2) },
      { k: 'MERDIVEN → yükseklik 45 → rıht 15 → basamak 30', t: '45 cm kot farkı 3 rıhtla (15 cm) iner. Blondel: 2 × 15 + 30 = 60 cm. Ok, iniş yönünü gösterir ve “İN” yazılır.', s: TERAS.slice(2) },
      { k: 'KOT → teras −0,15', t: 'Teras kotu yazılır; bahçe kotu −0,60 kesitte de aynı gösterilecek.', s: [KOTP[2]] }
    ], son: TERAS.concat([KOTP[2]]),
    gorev: [{ s: 'Rıht ve basamağı hesaplayıp merdiven çizen komut?', c: ['MERDIVEN', 'MERDİVEN', 'STAIR', 'MRD'] }, { s: '45 cm kot farkı 15 cm rıhtla kaç basamakta iner?', c: ['3'] }, { s: 'Teras kotunun iç mekândan düşük tutulmasının nedeni?', o: ['Yağmur suyunun içeri girmemesi', 'Daha geniş görünmesi', 'Yönetmelik terasa merdiven yasakladığı için', 'Tarama kolaylığı'], d: 0 }],
    kon: ['Merdiven Blondel bağıntısına uygun', 'İniş/çıkış oku ve yazısı var', 'Teras kotu ve su yönü belli', 'Kotlar kesitle uyumlu'],
    ip: ['Merdiven okunu her zaman çıkış yönünde ve aynı katmanda çiz.'] },
  { id: 'kesit', ad: 'Kesit ve görünüş', ozet: 'Plandan kesit üret: döşemeler, kesilen duvarlar, açıklıklar, kotlar.', vb: '0 0 440 300', kom: [['GORUNUS', 'ELEVMARK · GRS', 'Planda kesit / görünüş işareti'], ['LINE', 'L', 'Plandan izdüşüm çizgileri'], ['OFFSET', 'O', 'Döşeme kalınlığı, kat yüksekliği'], ['HATCH', 'H', 'Kesilen döşemeye beton taraması'], ['KOT', 'KT', 'Kesitte kot']],
    adim: [
      { k: 'GORUNUS → planda A-A hattı (kuzey–güney, yatak odası 2 ve salondan)', t: 'Kesit hattı önemli mekânlardan, pencere ve kapılardan geçecek şekilde seçilir. Bakış yönü okla belirtilir.', s: [['L', 20, 240, 420, 240, 'i'], ['T', 220, 290, 'zemin ±0,00 · kat yüksekliği 290 cm · döşeme 15 cm', 9]] },
      { k: 'LINE + OFFSET 15 → döşeme ve tavan · OFFSET 290 → kat yüksekliği', t: 'Kesitte önce yatay referanslar: döşeme üst kotu ±0,00, tavan döşemesi +2,90. Planla aynı birim, aynı ölçü.', s: [['R', 40, 236, 330, 6, 'k'], ['R', 40, 92, 330, 6, 'k'], ['H', '40,236 370,236 370,242 40,242', 'beton'], ['H', '40,92 370,92 370,98 40,98', 'beton']] },
      { k: 'Planın aks çizgilerinden izdüşüm → kesilen duvarlar', t: 'Kuzey dış duvar, yatak odası/salon arası duvar ve güney dış duvar kesilir: kalın çizgiyle.', s: [['R', 40, 98, 8, 138, 'k'], ['R', 205, 98, 4, 138, 'k'], ['R', 362, 98, 8, 138, 'k']] },
      { k: 'Açıklıklar: pencere parapet 90 · lento 210 · kapı 210', t: 'Kuzey penceresi ve güneydeki salon kapı-penceresi kesitte boşluk olarak görünür; kesilen doğrama ince çizgidir.', s: [['L', 44, 150, 44, 210, 'i'], ['L', 366, 108, 366, 236, 'i'], ['L', 230, 236, 230, 155, 'i'], ['L', 230, 155, 260, 155, 'i'], ['L', 260, 155, 260, 236, 'i'], ['T', 245, 150, 'kapı (görünen)', 8]] },
      { k: 'KOT → ±0,00 · +2,90 · teras −0,15 · bahçe −0,60', t: 'Kotlar plandaki kotlarla birebir aynı olmalı. Teras ve basamaklar kesitte de görünür.', s: [['L', 370, 241, 418, 241, 'k'], ['L', 370, 250, 418, 250, 'i'], ['T', 410, 232, '−0,15', 8], ['T', 400, 112, '▽ +2,90', 8], ['T', 120, 230, '▽ ±0,00', 8]] },
      { k: 'DIMLIN → düşey ölçü zinciri: 90 · 120 · 80 = 290', t: 'Düşey ölçüler parapet, pencere ve lento yüksekliklerini verir; toplam kat yüksekliğine eşit olmalı.', s: [['D', 30, 236, 30, 98, '290', -6]] }
    ],
    gorev: [{ s: 'Planda kesit ve görünüş işaretini koyan komut?', c: ['GORUNUS', 'GÖRÜNÜŞ', 'ELEVMARK', 'GRS'] }, { s: 'Kesilen döşemeye beton deseni vermek için?', c: ['HATCH', 'H', 'BH', 'TARAMA'] }, { s: 'Kesitte kalın çizilen nedir?', o: ['Kesit düzleminin kestiği duvar ve döşemeler', 'Arkada görünen kapı', 'Kot yazısı', 'Ölçü çizgisi'], d: 0 }],
    kon: ['Kesit hattı planda işaretli, bakış yönü belli', 'Kesilen elemanlar kalın, görünenler ince', 'Kotlar planla aynı', 'Düşey ölçü zinciri toplamı kat yüksekliği'],
    ip: ['Kesiti plandan izdüşüm çizgileriyle türet; ölçüyü ezberden yazma.', 'Kesit hattını merdivenden geçirmek, jüride en çok beğenilen kesiti verir.'] },
  { id: 'pafta', ad: 'Pafta, kontrol ve çıktı', ozet: 'Ölçekli pafta düzeni, antet, çizim kontrolü ve PDF/DXF çıktı.', vb: '0 0 440 320', kom: [['LAYOUT', 'PAFTA · PLOT', 'Pafta boyutu, ölçekli görünüm, PDF yazdır'], ['TABLE', 'TB', 'Antet ve pafta tablosu'], ['MTEXT', 'MT', 'Paftaya not ve açıklama'], ['SUNUM', 'PRESENT', 'Renkli sunum çıktısı'], ['Çizimimi kontrol et', 'üst çubuk', 'AI Inspector: kopuk uç, çakışma, katman hataları']],
    adim: [
      { k: 'LAYOUT → A3 yatay · kenar boşluğu 1 cm (sol 2,5 cm cilt payı)', t: 'Pafta çizimin kâğıda oturduğu yerdir. Çizim modelde 1/1 kalır; ölçeği görünüm penceresi verir.', s: [['R', 10, 10, 420, 297, 'i'], ['R', 30, 20, 390, 277, 'k']] },
      { k: 'Görünüm → ölçek 1/50 · kat planını yerleştir', t: '1/50’de 11 m = 22 cm. A3 (42 × 29,7 cm) bu plan için uygundur. Grafik ölçek ve kuzey oku eklenir.', s: [['R', 50, 40, 220, 172, 'i'], ['L', 50, 126, 270, 126, 'i'], ['L', 122, 40, 122, 212, 'i'], ['L', 194, 40, 194, 126, 'i'], ['T', 160, 230, 'KAT PLANI  1/50', 11], ['L', 60, 250, 160, 250, 'k'], ['T', 110, 264, '0     1     2 m', 8], ['C', 250, 255, 10, 'i'], ['L', 250, 262, 250, 246, 'v'], ['T', 250, 278, 'K', 9]] },
      { k: 'TABLE → antet: proje, öğrenci, ölçek, tarih, pafta no', t: 'Antet sağ altta, her paftada aynı yerde. Ölçek ve pafta numarası mutlaka yazılır.', s: [['R', 300, 222, 116, 70, 'k'], ['L', 300, 240, 416, 240, 'i'], ['L', 300, 258, 416, 258, 'i'], ['L', 300, 275, 416, 275, 'i'], ['T', 358, 235, '2+1 DAİRE · KAT PLANI', 8], ['T', 358, 253, 'öğrenci · Acadex Atölye', 7], ['T', 358, 270, 'ölçek 1/50 · A3', 7], ['T', 358, 287, 'pafta M-01', 7]] },
      { k: 'Çizimimi kontrol et → AI Inspector', t: 'Kopuk duvar uçları, üst üste binen çizgiler, yanlış katmana düşen ölçüler ve mahal alanı bulunamayan odalar listelenir; her bulgu önizlemeyle ve onayınla düzeltilir.', s: [['O', 122, 126, '✓ duvarlar kapalı'], ['O', 194, 90, '✓ katmanlar doğru'], ['O', 250, 180, '✓ mahal alanları']] },
      { k: 'LAYOUT → PDF olarak yazdır · Dışa aktar → DXF', t: 'Jüriye PDF, statik ve tesisat mühendisine DXF gider. Çıktı kalınlıklarını PDF’te mutlaka %100 ölçekte kontrol et.', s: [['T', 340, 60, 'PDF  ✓', 12, 'start'], ['T', 340, 84, 'DXF  ✓', 12, 'start'], ['T', 340, 108, 'SUNUM ✓', 12, 'start']] }
    ],
    gorev: [{ s: 'Pafta düzeni ve PDF yazdırma komutu?', c: ['LAYOUT', 'PAFTA', 'PLOT', 'YAZDIR'] }, { s: 'Antet tablosu oluşturan komut?', c: ['TABLE', 'TB', 'TABLO'] }, { s: '11 m’lik plan 1/50 ölçekte paftada kaç cm olur?', c: ['22', '22CM'] }, { s: 'Çizim hangi ölçekte çizilir?', o: ['Modelde 1/1 (gerçek ölçü); ölçek pafta görünümünde', 'Doğrudan 1/50 küçültülerek', 'Her pafta için ayrı dosyada', 'Ölçek önemsiz'], d: 0 }],
    kon: ['Pafta boyutu ve kenar boşlukları doğru', 'Görünüm ölçeği yazılı, grafik ölçek ve kuzey oku var', 'Antet eksiksiz', 'Çizim kontrolünden hatasız geçti', 'PDF %100 ölçekte kontrol edildi'],
    ip: ['Teslimden bir gün önce bir PDF’i gerçekten yazdır: ekranda ince görünen çizgi kâğıtta kaybolabilir.', 'Dosya adlarını standartla: PROJE_PAFTA_SURUM.pdf'] }
];
var KISA = { LINE: ['L', 'ÇİZGİ', 'CIZGI'], OFFSET: ['O', 'ÖTELE', 'OTELE'], TRIM: ['TR', 'BUDA'], FILLET: ['F', 'YUVARLA'], MIRROR: ['MI', 'AYNALA'] };
var norm = function (s) { return String(s || '').trim().toLocaleUpperCase('tr').replace(/\s+/g, '').replace(/Ç/g, 'C').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/İ/g, 'I'); };

/* taban: önceki plan modüllerinin son hâli */
var taban = function (i) { var s = []; for (var j = 0; j < i; j++) if (M[j].son) s = s.concat(M[j].son); return s; };
var adimlar = function (i) { var m = M[i], b = m.taban ? taban(i) : []; return (b.length ? [{ s: b }] : []).concat(m.adim); };
var tumPlan = function () { var s = []; M.forEach(function (m) { if (m.son && K.cad[m.id] != null) s = s.concat(m.son); }); return s; };

/* ---------------- modül sayfası ---------------- */
var modulAc = function (i, sek) {
  var m = M[i], g = A.simAc('CAD Akademi · ' + (i + 1) + '. ' + m.ad, m.ozet, '#0F1724'), AD = adimlar(i), bas = AD.length - m.adim.length, n = bas + 1, zam = null, yazZ = null;
  sek = sek || 'adim'; A.puanYaz(K.cad[m.id] != null ? '%' + K.cad[m.id] : '');
  g.innerHTML = '<div class="cd-p"><div class="cd-ek"><div class="cd-bar"><i style="background:#FF6B5F"></i><i style="background:#F2C26B"></i><i style="background:#41D98C"></i><b>Acadex CAD</b><span style="margin-left:auto">2+1-daire.acx · model · 1 birim = 1 cm</span></div><div class="cd-tb">' + m.kom.map(function (k) { return '<span data-kb="' + X(k[0]) + '">' + X(k[0]) + '</span>'; }).join('') + '</div><div class="cd-cv cad-ekran"></div><div class="cd-kom">Komut: <span></span><span class="im">▌</span></div><div class="cd-ac"></div><div class="cd-dg"><button type="button" class="at-btn" data-a="-1">‹ önceki</button><button type="button" class="at-btn" data-a="oto">▶ oynat</button><button type="button" class="at-btn pri" data-a="1">sonraki adım ›</button><div class="cd-nok"></div></div></div>' +
    '<div class="cd-sag"><nav class="ax-sek" role="tablist">' + [['adim', 'Adımlar'], ['kom', 'Komutlar'], ['gorev', 'Görev'], ['kon', 'Kontrol listesi']].map(function (s) { return '<button type="button" role="tab" data-sk="' + s[0] + '" aria-selected="' + (s[0] === sek) + '">' + s[1] + '</button>'; }).join('') + '</nav><div class="cd-kart cd-sk"></div><div class="cd-kart"><h4>Usta ipuçları</h4><ul class="cd-ip" style="margin:0;padding-left:18px">' + m.ip.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul></div><div class="at-row" style="margin:0">' + (i > 0 ? '<button type="button" class="at-btn ince" data-mg="' + (i - 1) + '">‹ ' + (i) + '. modül</button>' : '') + (i < M.length - 1 ? '<button type="button" class="at-btn" data-mg="' + (i + 1) + '">' + (i + 2) + '. modül ›</button>' : '') + '<a class="at-btn ince" href="../index.html" target="_blank" rel="noopener">Acadex CAD’de aç ↗</a></div></div></div>';
  var cv = $('.cd-cv', g), km = $('.cd-kom span', g), ac = $('.cd-ac', g);
  var yaz = function (t) { clearInterval(yazZ); if (A.RM) { km.textContent = t; return; } var j = 0; km.textContent = ''; yazZ = setInterval(function () { if (!km.isConnected) { clearInterval(yazZ); return; } j += 2; km.textContent = t.slice(0, j); if (j >= t.length) clearInterval(yazZ); }, 22); };
  var dur = function () { clearInterval(zam); zam = null; clearInterval(yazZ); };
  A.simDurAyarla(dur);
  var ciz = function () {
    var ai = n - bas - 1, st = m.adim[ai];
    cv.innerHTML = A.cizimSVG(AD, n, m.vb || VB, 'buyuk');
    yaz(st.k); ac.innerHTML = '<b>adım ' + (ai + 1) + '/' + m.adim.length + '</b>' + X(st.t);
    $$('.cd-tb span', g).forEach(function (s) { var k = s.getAttribute('data-kb'); s.classList.toggle('on', norm(st.k).indexOf(norm(k)) >= 0 || (KISA[k] || []).some(function (q) { return norm(st.k).indexOf(norm(q) + '→') === 0; })); });
    $('.cd-nok', g).innerHTML = m.adim.map(function (x, j) { return '<button type="button" data-n="' + j + '" class="' + (j < ai ? 'g' : j === ai ? 'on' : '') + '" aria-label="adım ' + (j + 1) + '"></button>'; }).join('');
    $$('[data-n]', g).forEach(function (b) { b.onclick = function () { n = bas + 1 + +b.getAttribute('data-n'); ciz(); }; });
    $('[data-a="-1"]', g).disabled = ai <= 0; $('[data-a="1"]', g).disabled = ai >= m.adim.length - 1; $('[data-a="oto"]', g).textContent = zam ? '❚❚ dur' : '▶ oynat';
    $$('.cd-ad button', g).forEach(function (b) { b.setAttribute('aria-current', +b.getAttribute('data-ad') === ai); });
  };
  $$('[data-a]', g).forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-a'); if (v === 'oto') { if (zam) { clearInterval(zam); zam = null; } else { if (n - bas >= m.adim.length) n = bas + 1; else n++; zam = setInterval(function () { if (!cv.isConnected) { dur(); return; } if (n - bas >= m.adim.length) { clearInterval(zam); zam = null; ciz(); return; } n++; ciz(); }, 4200); } ciz(); return; } n = Math.max(bas + 1, Math.min(AD.length, n + +v)); ciz(); }; });
  $$('[data-mg]', g).forEach(function (b) { b.onclick = function () { dur(); modulAc(+b.getAttribute('data-mg')); }; });
  $$('[data-sk]', g).forEach(function (b) { b.onclick = function () { $$('[data-sk]', g).forEach(function (x) { x.setAttribute('aria-selected', x === b); }); sekme(b.getAttribute('data-sk')); }; });
  var sekme = function (s) {
    var k = $('.cd-sk', g);
    if (s === 'adim') { k.innerHTML = '<h4>Adımlar</h4><ol class="cd-ad">' + m.adim.map(function (a, j) { return '<li><button type="button" data-ad="' + j + '"><i>' + (j + 1) + '</i><span><code>' + X(a.k.length > 64 ? a.k.slice(0, 62) + '…' : a.k) + '</code></span></button></li>'; }).join('') + '</ol>'; $$('[data-ad]', k).forEach(function (b) { b.onclick = function () { n = bas + 1 + +b.getAttribute('data-ad'); ciz(); }; }); ciz(); }
    else if (s === 'kom') k.innerHTML = '<h4>Bu modülün komutları</h4><div class="cd-kl">' + m.kom.map(function (c) { return '<div><code>' + X(c[0]) + '</code><b>' + X(c[1] ? 'kısayol: ' + c[1] : '') + '</b><small>' + X(c[2]) + '</small></div>'; }).join('') + '</div>';
    else if (s === 'kon') { var kk = A.ls.get('cadkon', {}), sk = kk[m.id] || []; k.innerHTML = '<h4>Kendi dosyanda kontrol et</h4><div class="cd-kon">' + m.kon.map(function (c, j) { return '<label><input type="checkbox" data-ck="' + j + '"' + (sk[j] ? ' checked' : '') + '> ' + X(c) + '</label>'; }).join('') + '</div><p class="at-not">İşaretler bu cihazda saklanır.</p>'; $$('[data-ck]', k).forEach(function (c) { c.onchange = function () { sk[+c.getAttribute('data-ck')] = c.checked; kk[m.id] = sk; A.ls.set('cadkon', kk); }; }); }
    else gorev(k);
  };
  var gorev = function (k) {
    var cev = {};
    k.innerHTML = '<h4>Görev: komut satırına yaz ya da seç</h4><div class="cd-g">' + m.gorev.map(function (q, j) { return '<div class="cd-gs" data-q="' + j + '"><p>' + (j + 1) + '. ' + X(q.s) + '</p>' + (q.c ? '<div class="kl">Komut: <input data-in="' + j + '" autocomplete="off" spellcheck="false" aria-label="cevap"></div>' : q.o.map(function (o, oi) { return '<button type="button" class="o" data-o="' + j + ':' + oi + '">' + X(o) + '</button>'; }).join('')) + '<p class="ac" hidden></p></div>'; }).join('') + '</div><div class="at-row"><button type="button" class="at-btn pri" data-gk>Görevi kontrol et</button></div><p class="at-sonuc" aria-live="polite"></p>';
    $$('[data-o]', k).forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-o').split(':'); cev[v[0]] = +v[1]; $$('[data-o^="' + v[0] + ':"]', k).forEach(function (x) { x.style.borderColor = x === b ? '#2F6BFF' : ''; }); }; });
    $$('[data-in]', k).forEach(function (inp) { inp.onkeydown = function (e) { if (e.key === 'Enter') { var nx = $('[data-in="' + (+inp.getAttribute('data-in') + 1) + '"]', k); if (nx) nx.focus(); else $('[data-gk]', k).click(); } }; });
    $('[data-gk]', k).onclick = function () {
      var d = 0; this.disabled = true;
      m.gorev.forEach(function (q, j) {
        var el = $('[data-q="' + j + '"]', k), ok, a = $('.ac', el);
        if (q.c) { var v = norm($('[data-in="' + j + '"]', k).value); ok = q.c.some(function (c) { return norm(c) === v; }); a.textContent = ok ? 'Doğru.' : 'Doğru cevap: ' + q.c[0] + (q.c.length > 1 ? ' (ya da ' + q.c.slice(1, 3).join(', ') + ')' : ''); }
        else { ok = cev[j] === q.d; $$('[data-o^="' + j + ':"]', k).forEach(function (b, oi) { if (oi === q.d) b.classList.add('iyi'); else if (oi === cev[j]) b.classList.add('zay'); }); a.textContent = ok ? 'Doğru.' : 'Doğru cevap: ' + q.o[q.d]; }
        el.classList.add(ok ? 'iyi' : 'zay'); a.hidden = false; if (ok) d++;
      });
      var p = Math.round(d / m.gorev.length * 100), eski = K.cad[m.id];
      if (!(eski >= p)) K.cad[m.id] = p; A.kaydet(); A.ustCiz(); A.puanYaz('%' + p);
      $('.at-sonuc', k).innerHTML = '<b>' + d + ' / ' + m.gorev.length + ' doğru · %' + p + '</b> ' + (p >= 70 ? 'Modül tamamlandı.' + (m.son ? ' Planın bir katman büyüdü.' : '') : 'Animasyonu yeniden izle ve tekrar dene.') + ' <button type="button" class="at-btn ince" data-yine>Tekrar dene</button>' + (p >= 70 && i < M.length - 1 ? ' <button type="button" class="at-btn pri" data-mg2>Sonraki modül →</button>' : '');
      if (p >= 70 && !(eski >= 70)) A.damga('Modül ' + (i + 1));
      $('[data-yine]', k).onclick = function () { gorev(k); };
      var sn = $('[data-mg2]', k); if (sn) sn.onclick = function () { dur(); modulAc(i + 1, 'adim'); };
    };
  };
  sekme(sek);
  if (sek !== 'adim') ciz();
  if (A.hocaKart) { var hy = document.createElement('div'); $('.cd-sag', g).insertBefore(hy, $('.cd-sag', g).firstChild); var hk2 = A.hocaKart(hy, 6, ['Merhaba! Bu modülde “' + m.ad + '” konusunu 2+1 dairemizin üstünde çalışacağız. ' + m.ozet].concat(m.adim.map(function (a, j) { return 'Adım ' + (j + 1) + ': ' + a.t; })).concat(['Şimdi Komutlar ve Görev sekmelerine geç; komutları yazarak pekiştir.']), 'Hoca'); A.simDurAyarla(function () { dur(); if (hk2) hk2.dur(); }); }
};
A.cadModulAc = modulAc;
A.CAD_ESKI = M;
})();
