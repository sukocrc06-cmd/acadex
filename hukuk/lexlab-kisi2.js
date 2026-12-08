/* ===================== LexLab · Karakter 2.0 =====================
   Tam boy figür çizimi (hikâye dersleri, adliye, sahneler). index.html'deki LXKISI.kisi bu modülü çağırır;
   bu modül null dönerse eski çizim kullanılır (doktor, gebe, maske gibi LexLab dışı varyantlar).
   Sözleşme eskisiyle aynı: ayaklar (0,0), yetişkin ≈ 340 birim; sınıflar kisi, breath, kolL, kolR[data-kol],
   bas, blink, bebek, mouth, [data-yz], bacak bL/bR, diz. Yenilikler: gerçekçi oranlar (≈5,5 baş), iki
   eklemli kollar ve gerçek el, takım elbise / blazer / cübbe kumaş katmanları, yüz gölgesi, saç katmanları,
   badem göz ve kapak, ifade başına kaş+ağız, ince kontur. */
(function (W) {
  'use strict';
  var N = 0, R = function (n) { return Math.round(n * 10) / 10; };
  var ton = function (h, k) {
    h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
    return '#' + c.map(function (v) { v = Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join('');
  };
  var hs = function (s) { s = String(s || ''); var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
  var IRIS = ['#5B3A26', '#3E2A1E', '#4C6E8E', '#5E7A3E', '#6B4A2E'];
  var KRAVAT = ['#7A1F2B', '#1F3A5F', '#5A2A4A', '#2F5A46', '#8A5A2B', '#3A3A46'];
  var CUBBE_RENK = { ceza: '#B3262E', hukuk: '#2E7D4F', idare: '#8A8F98', savci: '#B3262E', avukat: '#2A2A33', ogrenci: '#8E2433' };
  var KONTUR = '#241C2A';

  var defs = function (id, c) {
    return '<defs>' +
      '<radialGradient id="' + id + 't" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="' + ton(c.ten, .2) + '"/><stop offset=".55" stop-color="' + c.ten + '"/><stop offset="1" stop-color="' + ton(c.ten, -.16) + '"/></radialGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="' + ton(c.sac, .26) + '"/><stop offset=".5" stop-color="' + c.sac + '"/><stop offset="1" stop-color="' + ton(c.sac, -.32) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'k" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="' + ton(c.ust, .16) + '"/><stop offset=".45" stop-color="' + c.ust + '"/><stop offset="1" stop-color="' + ton(c.ust, -.3) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + ton(c.pan, .12) + '"/><stop offset=".5" stop-color="' + c.pan + '"/><stop offset="1" stop-color="' + ton(c.pan, -.3) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'c" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="#3C3C4A"/><stop offset=".35" stop-color="#22222C"/><stop offset="1" stop-color="#0B0B10"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0D1020" stop-opacity=".32"/><stop offset="1" stop-color="#0D1020" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'f"><path d="' + c.yuzD + '"/></clipPath>' +
      '</defs>';
  };

  /* ---------- yüz şekli ---------- */
  var yuzYolu = function (k, cocuk) {
    if (cocuk) return 'M-26 -298 C-26 -322 -14 -328 0 -328 C14 -328 26 -322 26 -298 C26 -278 16 -264 0 -263 C-16 -264 -26 -278 -26 -298 Z';
    if (k) return 'M-24 -300 C-24 -321 -13 -327 0 -327 C13 -327 24 -321 24 -300 C24 -283 19 -270 9 -264 C5 -262 -5 -262 -9 -264 C-19 -270 -24 -283 -24 -300 Z';
    return 'M-25 -300 C-25 -321 -14 -327 0 -327 C14 -327 25 -321 25 -300 C25 -284 22 -272 13 -265 C8 -262 -8 -262 -13 -265 C-22 -272 -25 -284 -25 -300 Z';
  };

  /* ---------- gözler ---------- */
  var gozler = function (iris, k, yasli, uyku) {
    var gy = -295, s = '';
    if (uyku) return '<path d="M-15 ' + gy + ' q5.5 4 11 0 M4 ' + gy + ' q5.5 4 11 0" stroke="#1D1520" stroke-width="2" fill="none" stroke-linecap="round"/>';
    s += '<g class="blink">';
    [-9.5, 9.5].forEach(function (x) { s += '<path d="M' + R(x - 5.6) + ' ' + gy + ' Q' + x + ' ' + (gy - 5) + ' ' + R(x + 5.6) + ' ' + gy + ' Q' + x + ' ' + (gy + 3.8) + ' ' + R(x - 5.6) + ' ' + gy + ' Z" fill="#FBFAF7"/>'; });
    s += '<g class="bebek">';
    [-9.5, 9.5].forEach(function (x) { s += '<circle cx="' + x + '" cy="' + (gy - .3) + '" r="3" fill="' + iris + '"/><circle cx="' + x + '" cy="' + (gy - .3) + '" r="1.45" fill="#0B0D18"/><circle cx="' + R(x + 1.1) + '" cy="' + R(gy - 1.4) + '" r=".9" fill="#fff"/>'; });
    s += '</g>';
    [-1, 1].forEach(function (d) {
      var x = d * 9.5;
      s += '<path d="M' + R(x - 5.8) + ' ' + R(gy + .3) + ' Q' + x + ' ' + R(gy - 5.6) + ' ' + R(x + 5.8) + ' ' + R(gy + .3) + '" stroke="#1D1520" stroke-width="' + (k ? 1.9 : 1.6) + '" fill="none" stroke-linecap="round"/>';
      if (k) s += '<path d="M' + R(x + d * 5.6) + ' ' + R(gy - .4) + ' l' + (d * 2.6) + ' -2" stroke="#1D1520" stroke-width="1.5" stroke-linecap="round"/>';
      s += '<path d="M' + R(x - 4) + ' ' + R(gy + 3.4) + ' Q' + x + ' ' + R(gy + 4.8) + ' ' + R(x + 4) + ' ' + R(gy + 3.4) + '" stroke="#1D1520" stroke-width=".7" fill="none" opacity=".28"/>';
      if (yasli) s += '<path d="M' + R(x + d * 6.5) + ' ' + R(gy + 1) + ' l' + (d * 3) + ' 1.4 M' + R(x + d * 6.5) + ' ' + R(gy - 1) + ' l' + (d * 3) + ' -.6" stroke="#1D1520" stroke-width=".7" opacity=".3"/>';
    });
    return s + '</g>';
  };

  /* ---------- kaş + ağız (ifade katmanları) ---------- */
  var yuzler = function (kasR) {
    var KAS = function (d, w) { return '<path d="' + d + '" stroke="' + kasR + '" stroke-width="' + (w || 2.6) + '" fill="none" stroke-linecap="round"/>'; };
    var DUDAK = '#B4495A', AGIZIC = '#6E2530';
    var AG = function (d, ic) { return '<path class="mouth" d="' + d + '" fill="' + (ic || DUDAK) + '" stroke="' + ton(DUDAK, -.35) + '" stroke-width=".9" stroke-linejoin="round"/>'; };
    return {
      normal: KAS('M-15.5 -303.5 Q-10 -306.5 -4.5 -304 M15.5 -303.5 Q10 -306.5 4.5 -304') + AG('M-7 -274.3 Q0 -268.6 7 -274.3 Q0 -271.6 -7 -274.3 Z'),
      rahat: KAS('M-15.5 -304.5 Q-10 -308 -4.5 -305 M15.5 -304.5 Q10 -308 4.5 -305') + '<path d="M-6.2 -275.3 Q0 -273.6 6.2 -275.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' + AG('M-8.5 -276 Q0 -264.5 8.5 -276 Q0 -273 -8.5 -276 Z', AGIZIC),
      mutlu: KAS('M-15.5 -304.5 Q-10 -308 -4.5 -305 M15.5 -304.5 Q10 -308 4.5 -305') + '<path d="M-6.2 -275.3 Q0 -273.6 6.2 -275.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' + AG('M-8.5 -276 Q0 -264.5 8.5 -276 Q0 -273 -8.5 -276 Z', AGIZIC),
      ciddi: KAS('M-15.5 -302 L-4.5 -302.6 M15.5 -302 L4.5 -302.6', 2.9) + AG('M-6.5 -273.4 Q0 -272.6 6.5 -273.4 Q0 -271.2 -6.5 -273.4 Z'),
      endise: KAS('M-15.5 -302 Q-10 -303 -4.5 -307 M15.5 -302 Q10 -303 4.5 -307') + '<path d="M22 -312 q3.4 6 0 8.6 q-3.4 -2.6 0 -8.6z" fill="#8CC2EC" opacity=".9"/>' + AG('M-6.5 -272.6 q3.2 -2.6 6.5 0 q3.2 2.6 6.5 0 q-3.2 1.6 -6.5 .4 q-3.2 -1.2 -6.5 -.4 Z'),
      uzgun: KAS('M-15.5 -301.5 Q-10 -302 -4.5 -306 M15.5 -301.5 Q10 -302 4.5 -306') + AG('M-6.5 -271 Q0 -276 6.5 -271 Q0 -273.6 -6.5 -271 Z'),
      kizgin: KAS('M-15.5 -307 L-4.5 -302 M15.5 -307 L4.5 -302', 3.1) + '<path d="M-20 -314 l4 3 M20 -314 l-4 3" stroke="#C9483B" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>' + AG('M-6.5 -271.4 Q0 -275 6.5 -271.4 Q0 -272.6 -6.5 -271.4 Z'),
      saskin: KAS('M-15.5 -308 Q-10 -312 -4.5 -309 M15.5 -308 Q10 -312 4.5 -309') + '<ellipse class="mouth" cx="0" cy="-272" rx="4.2" ry="5.4" fill="' + AGIZIC + '" stroke="' + ton(DUDAK, -.35) + '" stroke-width="1"/>',
      agri: KAS('M-15.5 -305 L-5 -302 M15.5 -305 L5 -302', 2.8) + '<path d="M24 -316 q4 7 0 10 q-4 -3 0 -10z" fill="#8CC2EC"/>' + '<path d="M-6 -272.6 h12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' + AG('M-8 -270 Q0 -277 8 -270 Q0 -272 -8 -270 Z', AGIZIC)
    };
  };

  /* ---------- kol ve el ---------- */
  var KOL = {
    normal: [[44, -234], [56, -186], [58, -144]],
    tokmak: [[44, -234], [74, -226], [77, -284]],
    isaret: [[44, -234], [78, -222], [108, -216]],
    kaldir: [[44, -234], [58, -282], [60, -326]],
    dosyaL: [[-44, -234], [-58, -196], [-28, -180]],
    normalL: [[-44, -234], [-56, -186], [-58, -144]]
  };
  var segment = function (a, b, w, renk) { return '<path d="M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1] + '" stroke="' + renk + '" stroke-width="' + w + '" stroke-linecap="round"/>'; };
  var el = function (w, ang, id, ten, isaret) {
    /* el: avuç + başparmak + parmak çizgisi; (w) bilek noktası, ang kol yönü */
    var deg = R(Math.atan2(ang[1], ang[0]) * 180 / Math.PI - 90), L = Math.sqrt(ang[0] * ang[0] + ang[1] * ang[1]) || 1;
    var cx = R(w[0] + ang[0] / L * 8), cy = R(w[1] + ang[1] / L * 8), tk = ton(ten, -.32);
    var s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + deg + ')">';
    if (isaret) s += '<rect x="-2.4" y="4" width="4.8" height="15" rx="2.4" fill="url(#' + id + 't)" stroke="' + tk + '" stroke-width=".8"/>';
    s += '<path d="M-7 -5 C-8 4 -6 10 0 11 C6 10 8 4 7 -5 C5 -8 -5 -8 -7 -5 Z" fill="url(#' + id + 't)" stroke="' + tk + '" stroke-width=".9"/>';
    s += '<ellipse cx="-6.2" cy="0" rx="2.6" ry="5" transform="rotate(-24 -6.2 0)" fill="url(#' + id + 't)" stroke="' + tk + '" stroke-width=".8"/>';
    if (!isaret) s += '<path d="M-2.5 5 v4 M1 5.6 v4 M4.2 5 v3.4" stroke="' + tk + '" stroke-width=".8" stroke-linecap="round" opacity=".55"/>';
    return s + '</g>';
  };
  var kolCiz = function (p, c, id, poz) {
    var s = p[0], e = p[1], w = p[2], kenar = c.kolK, ana = c.kolF;
    var w1 = c.cubbe ? 25 : 19, w2 = c.cubbe ? 27 : 16;
    var out = segment(s, e, w1 + 2.6, kenar) + segment(e, w, w2 + 2.6, kenar) + segment(s, e, w1, ana) + segment(e, w, w2, ana);
    out += '<path d="M' + R(s[0] - 3) + ' ' + R(s[1] + 4) + ' L' + R(e[0] - 3) + ' ' + e[1] + '" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".14"/>';
    var dx = w[0] - e[0], dy = w[1] - e[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
    var m1 = [R(w[0] - ux * 7), R(w[1] - uy * 7)];
    if (c.cubbe) out += segment(m1, w, w2 + 4, ton('#1C1C24', -.2)) + segment([R(w[0] - ux * 2), R(w[1] - uy * 2)], w, 12, '#F4F3EE');
    else if (c.manset) out += segment(m1, w, w2 - 3, c.manset);
    out += el(w, [ux, uy], id, c.ten, poz === 'isaret');
    if (poz === 'tokmak') out += '<g transform="translate(' + R(w[0] + 2) + ' ' + R(w[1] - 14) + ') rotate(-28)"><rect x="-3.5" y="-4" width="7" height="42" rx="3" fill="#5A3322" stroke="#2E1A10" stroke-width=".8"/><rect x="-17" y="-19" width="34" height="17" rx="6" fill="#3D2418" stroke="#22130C" stroke-width=".8"/><rect x="-17" y="-13" width="34" height="3" fill="#C99A2E"/></g>';
    return out;
  };

  /* ---------- saç ---------- */
  var sacArka = function (tip, k, g, id) {
    var f = 'url(#' + id + 's)';
    if (tip === 'kel' || tip === 'kisa' || (!k && tip !== 'uzun' && tip !== 'kivircik')) return '';
    if (tip === 'kivircik') return '<g fill="' + f + '">' + [[-26, -296, 13], [26, -296, 13], [-24, -278, 11], [24, -278, 11], [-18, -264, 9], [18, -264, 9]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>';
    if (tip === 'topuz') return '<circle cx="0" cy="-333" r="12.5" fill="' + f + '"/><path d="M-8 -340 q8 -5 16 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".25"/>';
    var alt = tip === 'uzun' ? -222 : -248;
    return '<path d="M-27 -304 C-31 -336 31 -336 27 -304 C30 -284 33 ' + (alt + 22) + ' 31 ' + alt + ' C23 ' + (alt + 5) + ' 15 ' + (alt + 1) + ' 12 ' + (alt - 8) + ' L-12 ' + (alt - 8) + ' C-15 ' + (alt + 1) + ' -23 ' + (alt + 5) + ' -31 ' + alt + ' C-33 ' + (alt + 22) + ' -30 -284 -27 -304 Z" fill="' + f + '"/>';
  };
  var sacOn = function (tip, k, yasli, sac, id) {
    var f = 'url(#' + id + 's)', par = '<path d="M-12 -324 C-4 -329 8 -329 15 -324" stroke="' + ton(sac, .45) + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/>';
    if (tip === 'kel') return '<path d="M-25 -300 C-26 -310 -24 -316 -21 -318 L-20 -296 Z M25 -300 C26 -310 24 -316 21 -318 L20 -296 Z" fill="' + f + '"/><ellipse cx="-7" cy="-319" rx="8" ry="3.4" fill="#fff" opacity=".22"/>';
    if (tip === 'kivircik') return '<g fill="' + f + '">' + [[-20, -322, 10], [-8, -330, 11], [6, -331, 11], [19, -324, 10], [-25, -310, 8], [25, -310, 8]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>';
    if (tip === 'topuz') return '<path d="M-25 -301 C-27 -332 27 -332 25 -301 C21 -314 9 -319 0 -319 C-9 -319 -21 -314 -25 -301 Z" fill="' + f + '"/><path d="M0 -330 v10" stroke="' + ton(sac, -.35) + '" stroke-width="1.2" opacity=".5"/>' + par;
    if (yasli && !k) return '<path d="M-25 -298 C-27 -312 -24 -320 -16 -324 L-14 -312 C-19 -310 -22 -305 -23 -296 Z M25 -298 C27 -312 24 -320 16 -324 L14 -312 C19 -310 22 -305 23 -296 Z" fill="' + f + '"/><path d="M-12 -326 C-4 -330 6 -330 13 -326 C8 -323 -6 -323 -12 -326 Z" fill="' + f + '" opacity=".85"/>';
    if (k) return '<path d="M-26 -299 C-29 -328 -12 -335 2 -334 C19 -333 28 -323 26 -299 C22 -313 13 -320 3 -318 C-6 -311 -16 -306 -26 -299 Z" fill="' + f + '"/>' +
      '<path d="M-26 -299 C-27 -287 -26 -276 -22 -268 L-19.5 -270 C-22 -282 -22 -293 -20 -304 Z M26 -299 C27 -287 26 -276 22 -268 L19.5 -270 C22 -282 22 -293 20 -306 Z" fill="' + f + '"/>' + par;
    return '<path d="M-26 -297 C-29 -330 -12 -339 2 -338 C18 -337 29 -327 26 -297 C24 -308 20 -314 13 -317 C3 -313 -10 -315 -20 -312 C-23 -308 -25 -303 -26 -297 Z" fill="' + f + '"/>' +
      '<path d="M-25.5 -298 v10 l2.5 1 v-11 Z M25.5 -298 v10 l-2.5 1 v-11 Z" fill="' + f + '"/>' + par;
  };

  /* ---------- kıyafet (gövde) ---------- */
  var govde = function (c, id) {
    var k = c.k, f = 'url(#' + id + 'k)', kk = c.kiyK, s = '';
    var D = k ? 'M-22 -251 C-36 -249 -45 -244 -47 -230 L-41 -176 C-38 -160 -40 -144 -44 -126 C-20 -120 20 -120 44 -126 C40 -144 38 -160 41 -176 L47 -230 C45 -244 36 -249 22 -251 Z'
              : 'M-24 -251 C-40 -249 -50 -244 -52 -228 L-46 -172 C-45 -154 -44 -140 -44 -126 C-20 -121 20 -121 44 -126 C44 -140 45 -154 46 -172 L52 -228 C50 -244 40 -249 24 -251 Z';
    if (c.tisort) {
      s += '<path d="' + D + '" fill="' + f + '" stroke="' + kk + '" stroke-width="1.3"/>';
      s += '<path d="M-12 -251 Q0 -238 12 -251" fill="url(#' + id + 't)" stroke="' + kk + '" stroke-width="2"/>';
      s += '<path d="M-44 -132 C-20 -126 20 -126 44 -132" stroke="' + kk + '" stroke-width="2" fill="none" opacity=".5"/>';
      return s;
    }
    /* gömlek / bluz zemini */
    var gom = c.gomlek;
    s += '<path d="' + D + '" fill="' + f + '" stroke="' + kk + '" stroke-width="1.3"/>';
    if (k) {
      s += '<path d="M-13 -251 L0 -226 L13 -251 Z" fill="' + gom + '"/>';
      s += '<path d="M-14 -251 C-18 -236 -14 -214 -2 -196 L-4 -186 C-14 -200 -24 -222 -24 -246 Z M14 -251 C18 -236 14 -214 2 -196 L4 -186 C14 -200 24 -222 24 -246 Z" fill="' + ton(c.ust, -.1) + '" stroke="' + kk + '" stroke-width="1"/>';
      s += '<path d="M-13 -250 L0 -226 L13 -250" stroke="' + ton(gom, -.2) + '" stroke-width="1" fill="none"/>';
      s += '<circle cx="0" cy="-222" r="2.2" fill="#E8C36A" stroke="#B48E3A" stroke-width=".6"/>';
      s += '<circle cx="0" cy="-176" r="2.4" fill="' + ton(c.ust, -.4) + '"/><circle cx="0" cy="-158" r="2.4" fill="' + ton(c.ust, -.4) + '"/>';
    } else {
      s += '<path d="M-12 -251 L0 -214 L12 -251 Z" fill="' + gom + '"/>';
      s += '<path d="M-12 -251 L-3 -232 L-15 -230 Z M12 -251 L3 -232 L15 -230 Z" fill="' + ton(gom, -.04) + '" stroke="' + ton(gom, -.22) + '" stroke-width=".9" stroke-linejoin="round"/>';
      if (c.kravat) s += '<path d="M-3.6 -238 h7.2 l-1.4 7 h-4.4 Z" fill="' + ton(c.kravat, -.1) + '"/><path d="M-2.2 -231 L-5 -196 L0 -188 L5 -196 L2.2 -231 Z" fill="' + c.kravat + '" stroke="' + ton(c.kravat, -.35) + '" stroke-width=".8"/><path d="M-3.6 -214 l7.2 -5 M-4.2 -204 l8.4 -6" stroke="#fff" stroke-width="1" opacity=".18"/>';
      s += '<path d="M-13 -252 L-28 -245 L-22 -212 L-3 -180 L-6 -212 L-10 -232 Z M13 -252 L28 -245 L22 -212 L3 -180 L6 -212 L10 -232 Z" fill="' + ton(c.ust, -.08) + '" stroke="' + kk + '" stroke-width="1" stroke-linejoin="round"/>';
      s += '<path d="M-28 -245 L-22 -212 L-3 -180" stroke="#fff" stroke-width="1" fill="none" opacity=".2"/>';
      s += '<circle cx="1" cy="-166" r="2.4" fill="' + ton(c.ust, -.45) + '"/><circle cx="1" cy="-148" r="2.4" fill="' + ton(c.ust, -.45) + '"/>';
      s += '<path d="M-38 -150 h15 M24 -150 h15 M25 -206 h12" stroke="' + kk + '" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>';
    }
    s += '<path d="M' + (k ? 30 : 34) + ' -246 C' + (k ? 44 : 48) + ' -238 ' + (k ? 42 : 46) + ' -200 ' + (k ? 40 : 44) + ' -128 L' + (k ? 28 : 30) + ' -124 C' + (k ? 32 : 34) + ' -170 ' + (k ? 34 : 38) + ' -214 ' + (k ? 30 : 34) + ' -246 Z" fill="#0D1020" opacity=".12"/>';
    return s;
  };
  var cubbe = function (t, id) {
    var c = CUBBE_RENK[t] || '#2A2A33', yargi = t !== 'avukat' && t !== 'ogrenci', s = '';
    s += '<path d="M-28 -253 C-48 -250 -56 -238 -57 -222 L-68 -44 C-30 -34 30 -34 68 -44 L57 -222 C56 -238 48 -250 28 -253 Z" fill="url(#' + id + 'c)" stroke="#07070B" stroke-width="1.4"/>';
    s += '<path d="M-34 -170 C-38 -120 -42 -80 -46 -42 M34 -170 C38 -120 42 -80 46 -42 M-12 -186 C-14 -130 -14 -90 -16 -38 M12 -186 C14 -130 14 -90 16 -38" stroke="#000" stroke-width="2" fill="none" opacity=".4"/>';
    s += '<path d="M-26 -238 C-40 -200 -46 -140 -50 -50 M26 -238 C40 -200 46 -140 50 -50" stroke="#fff" stroke-width="1.6" fill="none" opacity=".07"/>';
    s += '<path d="M-22 -254 C-12 -224 -9 -190 -11 -128 M22 -254 C12 -224 9 -190 11 -128" stroke="' + c + '" stroke-width="' + (yargi ? 10 : 7) + '" fill="none" stroke-linecap="round"/>';
    s += '<path d="M-24 -262 Q0 -250 24 -262 L23 -251 Q0 -241 -23 -251 Z" fill="' + c + '"/>';
    s += '<path d="M-11 -251 L0 -222 L11 -251 Z" fill="#F7F7F2"/><path d="M-6 -232 h5.6 v27 l-2.8 4 l-2.8 -4 Z M.4 -232 h5.6 v27 l-2.8 4 l-2.8 -4 Z" fill="#FBFBF7" stroke="#D3D3CB" stroke-width=".9"/>';
    if (yargi) s += '<path d="M-21 -256 q-7 6 -4 13 M-18 -240 q-7 6 -4 13 M-15 -224 q-7 6 -4 13 M21 -256 q7 6 4 13 M18 -240 q7 6 4 13 M15 -224 q7 6 4 13" stroke="#E2B53C" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (t === 'savci') s += '<path d="M42 -242 C34 -202 8 -186 -16 -160" stroke="#E2B53C" stroke-width="4.5" stroke-dasharray="5 3" fill="none"/><path d="M-16 -160 l-4 16 M-16 -160 l2 16 M-16 -160 l7 14" stroke="#E2B53C" stroke-width="2.4" stroke-linecap="round"/>';
    return s;
  };

  /* ---------- bacaklar ---------- */
  var ayakkabi = function (x, yon, renk) {
    var k = ton(renk, -.45), X = function (d) { return R(x + yon * d); };
    return '<path d="M' + X(-11) + ' 0 C' + X(-12) + ' -12 ' + X(-7) + ' -15 ' + x + ' -15 C' + X(9) + ' -15 ' + X(19) + ' -10 ' + X(21) + ' -3 C' + X(21) + ' 0 ' + X(18) + ' 1 ' + X(14) + ' 1 L' + X(-9) + ' 1 Z" fill="' + renk + '" stroke="' + k + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M' + X(3) + ' -11 Q' + X(10) + ' -10 ' + X(15) + ' -6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".16"/>';
  };
  var bacak = function (x, yon, cls, id, c) {
    var pk = ton(c.pan, -.42), f = 'url(#' + id + 'p)';
    return '<g class="bacak ' + cls + '"><path d="M' + (x - 15) + ' -138 L' + (x + 15) + ' -138 L' + (x + 12) + ' -66 L' + (x - 12) + ' -66 Z" fill="' + f + '" stroke="' + pk + '" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<g class="diz"><path d="M' + (x - 12.5) + ' -74 L' + (x + 12.5) + ' -74 L' + (x + 11.5) + ' -12 L' + (x - 11.5) + ' -12 Z" fill="' + f + '" stroke="' + pk + '" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M' + (x + yon * 2) + ' -132 v118" stroke="' + pk + '" stroke-width="1" opacity=".35"/>' + ayakkabi(x, yon, c.ayk) + '</g></g>';
  };
  var oturBacak = function (id, c) {
    var pk = ton(c.pan, -.42), f = 'url(#' + id + 'p)', s = '';
    [[0, 58, ton(c.pan, -.16)], [10, 76, null]].forEach(function (v) {
      var dy = v[0], x = v[1], fill = v[2] || f;
      s += '<path d="M-36 ' + (-146 + dy) + ' C-38 ' + (-160 + dy) + ' -20 ' + (-162 + dy) + ' -6 ' + (-158 + dy) + ' L' + (x + 4) + ' ' + (-146 + dy) + ' C' + (x + 16) + ' ' + (-144 + dy) + ' ' + (x + 16) + ' ' + (-118 + dy) + ' ' + (x + 4) + ' ' + (-116 + dy) + ' L-28 ' + (-114 + dy) + ' C-40 ' + (-118 + dy) + ' -40 ' + (-136 + dy) + ' -36 ' + (-146 + dy) + ' Z" fill="' + fill + '" stroke="' + pk + '" stroke-width="1.1"/>';
      s += '<path d="M' + (x - 9) + ' ' + (-128 + dy) + ' L' + (x + 14) + ' ' + (-128 + dy) + ' L' + (x + 11) + ' -12 L' + (x - 10) + ' -12 Z" fill="' + fill + '" stroke="' + pk + '" stroke-width="1.1"/>' + ayakkabi(x, 1, c.ayk);
    });
    return s;
  };

  /* ---------- yandan görünüş (yürürken): sağa bakar; flip ile sola. Sınıflar yürüme animasyonuyla uyumlu ---------- */
  var yan = function (v, c, id) {
    var f = 'url(#' + id + 'k)', fs = 'url(#' + id + 's)', ft = 'url(#' + id + 't)', fp = 'url(#' + id + 'p)', kk = c.kiyK, pk = ton(c.pan, -.42), tk = ton(v.ten, -.26);
    var s = '<g class="k2-yan" aria-hidden="true">';
    var pBacak = function (cls, koyu) {
      var fl = koyu ? ton(c.pan, -.2) : fp, ay = koyu ? ton(c.ayk, -.25) : c.ayk;
      return '<g class="bacak ' + cls + '"><path d="M-13 -140 L13 -140 L11 -66 L-11 -66 Z" fill="' + fl + '" stroke="' + pk + '" stroke-width="1.1"/>' +
        '<g class="diz"><path d="M-11.5 -74 L11.5 -74 L10 -12 L-10 -12 Z" fill="' + fl + '" stroke="' + pk + '" stroke-width="1.1"/>' +
        '<path d="M-11 0 C-12 -10 -8 -15 -2 -15 L8 -15 C16 -14 24 -10 26 -3 C26 0 24 1 20 1 L-9 1 Z" fill="' + ay + '" stroke="' + ton(ay, -.45) + '" stroke-width="1.2"/></g></g>';
    };
    var pKol = function (cls, koyu) {
      var w1 = v.cubbe ? 24 : 18, w2 = v.cubbe ? 26 : 15, a = [2, -234], e = [4, -188], w = [6, -146];
      var ana = v.cubbe ? 'url(#' + id + 'c)' : (koyu ? ton(c.ust, -.25) : f), ke = v.cubbe ? '#07070B' : kk;
      var o = '<g class="' + cls + '">' + segment(a, e, w1 + 2.6, ke) + segment(e, w, w2 + 2.6, ke) + segment(a, e, w1, ana) + segment(e, w, w2, ana);
      if (v.cubbe) o += segment([6, -152], w, w2 + 4, '#14141A') + segment([6, -148], w, 11, '#F4F3EE');
      else if (c.manset) o += segment([6, -151], w, w2 - 3, c.manset);
      o += '<path d="M1 -146 C-1 -136 1 -128 6 -126 C12 -126 14 -134 13 -144 Z" fill="' + ft + '" stroke="' + tk + '" stroke-width=".9"/><ellipse cx="12" cy="-140" rx="2.6" ry="5" fill="' + ft + '" stroke="' + tk + '" stroke-width=".8"/>';
      return o + '</g>';
    };
    s += pKol('kolL', true) + pBacak('bL', true) + pBacak('bR', false);
    if (v.esya === 'canta') s += '<g class="breath"><path d="M-44 -240 C-50 -210 -50 -176 -44 -156 L-24 -156 L-24 -240 Z" fill="' + (v.cantaRenk || CANTA) + '" stroke="' + ton(v.cantaRenk || CANTA, -.4) + '" stroke-width="1.2"/><rect x="-50" y="-206" width="10" height="26" rx="3" fill="' + ton(v.cantaRenk || CANTA, -.15) + '"/></g>';
    /* gövde */
    s += '<g class="breath">';
    if (v.cubbe) {
      var cr = CUBBE_RENK[v.cubbe] || '#2A2A33';
      s += '<path d="M-8 -254 C-26 -250 -32 -236 -32 -214 L-40 -44 C-10 -36 26 -36 46 -44 L32 -214 C30 -236 22 -250 10 -254 Z" fill="url(#' + id + 'c)" stroke="#07070B" stroke-width="1.3"/>';
      s += '<path d="M-20 -170 C-24 -120 -28 -80 -30 -44 M10 -180 C12 -130 14 -90 16 -40" stroke="#000" stroke-width="2" fill="none" opacity=".4"/>';
      s += '<path d="M14 -252 C24 -220 28 -180 30 -130" stroke="' + cr + '" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M8 -254 L20 -228 L22 -252 Z" fill="#F7F7F2"/>';
    } else if (c.tisort) {
      s += '<path d="M-8 -252 C-23 -250 -28 -240 -28 -222 L-25 -128 L24 -128 L27 -198 C28 -230 22 -248 10 -252 Z" fill="' + f + '" stroke="' + kk + '" stroke-width="1.2"/>';
    } else {
      s += '<path d="M-8 -252 C-24 -250 -29 -240 -29 -222 L-26 -126 L25 -126 C24 -150 25 -176 28 -200 C29 -230 23 -248 10 -252 Z" fill="' + f + '" stroke="' + kk + '" stroke-width="1.2"/>';
      s += '<path d="M8 -252 L20 -240 L22 -230 L16 -232 Z" fill="' + c.gomlek + '"/>';
      if (c.kravat) s += '<path d="M21 -236 L27 -198 L24 -192 L19 -232 Z" fill="' + c.kravat + '"/>';
      s += '<path d="M12 -248 C20 -232 22 -206 25 -184" stroke="' + kk + '" stroke-width="1.4" fill="none" opacity=".8"/><circle cx="24" cy="-168" r="2.2" fill="' + ton(c.ust, -.45) + '"/>';
      s += '<path d="M-28 -224 C-29 -190 -27 -150 -26 -126 L-16 -126 C-16 -160 -17 -200 -16 -236 Z" fill="#0D1020" opacity=".1"/>';
    }
    s += '</g>';
    if (v.esya === 'canta') s += '<path d="M-14 -250 C-4 -232 2 -206 0 -176" stroke="' + ton(v.cantaRenk || CANTA, -.15) + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
    s += pKol('kolR', false);
    if (v.esya === 'kitap') s += '<g transform="rotate(8 12 -186)"><rect x="2" y="-206" width="26" height="40" rx="2.5" fill="#7A1F2B" stroke="#4A1018" stroke-width="1"/><rect x="24" y="-205" width="4" height="38" fill="#E2B53C"/></g>';
    if (v.esya === 'evrak') s += evrak(8, -126);
    /* boyun ve baş */
    s += '<path d="M-5 -268 L-5 -248 Q3 -244 11 -248 L11 -268 Z" fill="' + ft + '"/><path d="M-5 -262 Q4 -256 11 -262 L11 -266 L-5 -266 Z" fill="' + tk + '" opacity=".5"/>';
    s += '<g class="bas">' + (v.bs ? '<g transform="translate(0 -262) scale(' + v.bs + ') translate(0 262)">' : '');
    if (v.k && (v.tip === '' || v.tip === 'uzun')) s += '<path d="M-24 -300 C-26 -326 4 -336 16 -326 L4 -300 C2 -280 0 ' + (v.tip === 'uzun' ? -226 : -250) + ' -4 ' + (v.tip === 'uzun' ? -224 : -248) + ' C-14 ' + (v.tip === 'uzun' ? -224 : -248) + ' -22 ' + (v.tip === 'uzun' ? -230 : -254) + ' -26 ' + (v.tip === 'uzun' ? -238 : -262) + ' C-28 -276 -26 -290 -24 -300 Z" fill="' + fs + '"/>';
    if (v.tip === 'topuz') s += '<circle cx="-22" cy="-318" r="11.5" fill="' + fs + '"/>';
    var Y = 'M-21 -300 C-22 -322 -8 -330 6 -328 C19 -326 25 -315 25 -303 L29.5 -291 C30.5 -288.5 29.5 -287 26.5 -286.5 L26 -281 C27 -277.5 25.5 -275 24.5 -273 C23.5 -266 15 -262 6 -262.5 C-4 -263 -13 -268 -17 -277 C-20 -284 -21 -292 -21 -300 Z';
    s += '<path d="' + Y + '" fill="' + ft + '" stroke="' + KONTUR + '" stroke-width="1" stroke-opacity=".3"/>';
    s += '<path d="M10 -262.5 C18 -263 24 -268 24.5 -273" stroke="' + tk + '" stroke-width="1" fill="none" opacity=".5"/>';
    s += '<ellipse cx="-3" cy="-292" rx="5" ry="7.4" fill="' + ft + '" stroke="' + tk + '" stroke-width=".9"/><path d="M-4 -296 q-2 4 .5 8" stroke="' + tk + '" stroke-width="1" fill="none"/>';
    if (v.k && !v.cocuk) s += '<circle cx="-3" cy="-283" r="1.9" fill="#E8C36A"/>';
    s += '<ellipse cx="16" cy="-281" rx="5" ry="2.8" fill="#EE7F7F" opacity=".22"/>';
    if (v.sakal) s += '<path d="M-6 -284 C-4 -270 6 -262 14 -262 C22 -263 26 -270 25 -276 L20 -278 C16 -276 10 -276 6 -280 C2 -278 -2 -280 -6 -284 Z" fill="' + fs + '"/><path d="M18 -279.5 C21 -281 24 -281 26 -279.5 L24.5 -277.5 C22 -278 20 -278 18 -277.5 Z" fill="' + fs + '"/>';
    var gy = -295;
    s += '<g class="blink"><path d="M14 ' + gy + ' Q18 ' + (gy - 4) + ' 21.5 ' + (gy - .5) + ' Q18 ' + (gy + 3) + ' 14 ' + gy + ' Z" fill="#FBFAF7"/><circle cx="18.6" cy="' + (gy - .3) + '" r="2.4" fill="' + v.iris + '"/><circle cx="19" cy="' + (gy - .3) + '" r="1.2" fill="#0B0D18"/><path d="M13.6 ' + (gy + .2) + ' Q18 ' + (gy - 5) + ' 22 ' + (gy - .6) + '" stroke="#1D1520" stroke-width="1.6" fill="none" stroke-linecap="round"/>' + (v.k ? '<path d="M21.6 ' + (gy - .8) + ' l2.4 -1.6" stroke="#1D1520" stroke-width="1.3" stroke-linecap="round"/>' : '') + '</g>';
    s += '<path d="M12 -304 Q17 -307 23 -304.5" stroke="' + v.kasR + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    s += '<path class="mouth" d="M19 -273.6 Q22.6 -272.2 25 -273.6 Q22.6 -271 19 -273.6 Z" fill="#B4495A" stroke="#7A2E3A" stroke-width=".8"/>';
    /* ön saç */
    var t = v.tip;
    if (t === 'kel') s += '<path d="M-20 -296 C-22 -306 -18 -312 -12 -314 L-8 -298 C-12 -294 -16 -292 -20 -296 Z" fill="' + fs + '"/><ellipse cx="6" cy="-322" rx="10" ry="3.4" fill="#fff" opacity=".2"/>';
    else if (t === 'kivircik') s += '<g fill="' + fs + '">' + [[-16, -320, 10], [-4, -330, 11], [10, -330, 10], [20, -322, 8], [-20, -306, 9], [-14, -294, 7]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>';
    else if (v.yasli && !v.k) s += '<path d="M-21 -298 C-23 -312 -18 -322 -8 -326 L-6 -312 C-10 -306 -12 -298 -12 -292 C-16 -290 -19 -292 -21 -298 Z" fill="' + fs + '"/>';
    else if (v.k) s += '<path d="M-22 -298 C-25 -324 -6 -336 10 -333 C22 -330 27 -320 25 -306 C20 -316 12 -318 6 -316 C0 -312 -4 -304 -6 -296 C-12 -292 -18 -292 -22 -298 Z" fill="' + fs + '"/><path d="M-4 -326 C4 -330 14 -329 20 -324" stroke="#fff" stroke-width="2" fill="none" opacity=".2" stroke-linecap="round"/>';
    else s += '<path d="M-22 -296 C-25 -326 -4 -336 10 -333 C22 -330 27 -320 26 -306 C20 -314 12 -316 6 -313 C1 -308 -2 -302 -4 -294 C-10 -290 -17 -290 -22 -296 Z" fill="' + fs + '"/><path d="M-2 -327 C6 -331 14 -330 20 -325" stroke="#fff" stroke-width="2" fill="none" opacity=".2" stroke-linecap="round"/>';
    if (v.gozluk) s += '<rect x="13" y="-301" width="11" height="11" rx="4" fill="rgba(210,232,255,.16)" stroke="#2A2E3E" stroke-width="1.5"/><path d="M13 -297 L-2 -294" stroke="#2A2E3E" stroke-width="1.5"/>';
    if (v.bere) s += '<path d="M-24 -308 C-24 -340 26 -340 26 -308 Z" fill="' + v.bere + '"/><path d="M-26 -310 h52 l-2 7 h-48 Z" fill="' + ton(v.bere, -.35) + '"/><path d="M20 -306 C30 -306 38 -302 40 -298 L22 -300 Z" fill="#14161C"/><path d="M14 -332 h8 v8 h-8z" fill="#E2B53C"/>';
    s += (v.bs ? '</g>' : '') + '</g>';
    return s + '</g>';
  };


  /* ---------- eşyalar: sırt çantası, kitap, evrak çantası ---------- */
  var CANTA = '#2E3A52';
  var cantaOn = function (renk) { var r = renk || CANTA, k = ton(r, -.4); return '<path d="M-40 -238 C-44 -200 -44 -168 -40 -150 L40 -150 C44 -168 44 -200 40 -238 Z" fill="' + r + '" stroke="' + k + '" stroke-width="1.2"/>'; };
  var cantaAski = function (renk) { var r = ton(renk || CANTA, -.15); return '<path d="M-24 -250 C-30 -226 -30 -196 -26 -170 M24 -250 C30 -226 30 -196 26 -170" stroke="' + r + '" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-27 -200 h-4 M27 -200 h4" stroke="#C9A24A" stroke-width="3" stroke-linecap="round"/>'; };
  var kitapOn = function () { return '<g transform="rotate(-4 0 -188)"><rect x="-34" y="-212" width="66" height="22" rx="3" fill="#7A1F2B" stroke="#4A1018" stroke-width="1"/><rect x="-30" y="-208" width="58" height="3" fill="#E2B53C"/><rect x="-36" y="-192" width="70" height="20" rx="3" fill="#2F5A46" stroke="#1C3A2C" stroke-width="1"/><rect x="-32" y="-180" width="62" height="3" fill="#F4F0E6"/><path d="M-30 -212 v40" stroke="#fff" stroke-width="1" opacity=".25"/></g>'; };
  var evrak = function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-7 0 v-6 a3 3 0 0 1 3 -3 h8 a3 3 0 0 1 3 3 v6" stroke="#3A2418" stroke-width="2.4" fill="none"/><rect x="-17" y="0" width="34" height="25" rx="3.5" fill="#6B3E22" stroke="#3A2418" stroke-width="1.2"/><path d="M-17 9 h34" stroke="#3A2418" stroke-width="1"/><rect x="-3" y="7" width="6" height="5" rx="1" fill="#E2B53C"/></g>'; };

  /* ---------- ana çizim ---------- */
  var kisi = function (o) {
    o = o || {};
    if (o.rol === 'mentor' || o.gebe || o.maske || o.bone || o.poz === 'yat' || o.poz === 'bust') return null;
    var g = o.gorunum || 'yetiskin', k = o.cins === 'K', cocuk = g === 'cocuk', yasli = g === 'yasli', genc = g === 'genc';
    var sc = cocuk ? (o.yas && o.yas < 7 ? 0.58 : 0.72) : genc ? 0.95 : 1; sc *= o.olcek || 1;
    var otur = o.poz === 'otur', ifade = o.ifade || 'normal';
    var h = hs((o.ad || '') + (o.sac || '') + (o.kiyafet || '') + (o.cins || ''));
    var ten = o.ten || '#F2C7A1', sac = o.sac || (yasli ? '#C9C4BA' : k ? '#5A3A22' : '#2E241C');
    var ust = o.kiyafet || (k ? '#8A3A44' : '#2E3E5C'), pan = o.alt || (k ? ton(ust, -.35) : '#2A3248');
    var tip = o.sacTip || (k ? (yasli ? 'topuz' : '') : (yasli ? 'yasli' : 'kisa'));
    var id = 'k2' + (++N);
    var c = { k: k, ten: ten, sac: sac, ust: ust, pan: pan, yuzD: yuzYolu(k, cocuk), cubbe: o.cubbe };
    c.kiyK = ton(ust, -.36);
    c.gomlek = k ? ton(ust, .82) : (h % 3 === 0 ? '#EAF0F7' : '#FBFBF8');
    c.kravat = !k && !cocuk && !genc ? (o.kravat || KRAVAT[h % KRAVAT.length]) : null;
    c.tisort = cocuk || genc;
    c.ayk = k ? (h % 2 ? '#2A1E1A' : '#5A2E2A') : (h % 2 ? '#1C1A1E' : '#3A2418');
    c.kolF = o.cubbe ? 'url(#' + id + 'c)' : 'url(#' + id + 'k)';
    c.kolK = o.cubbe ? '#07070B' : c.kiyK;
    c.manset = o.cubbe || c.tisort ? null : c.gomlek;
    var tenK = ton(ten, -.24), kasR = yasli ? ton(sac, -.35) : ton(sac, -.25);

    var s = '<g class="kisi kisi2 ' + (o.cls || '') + '" transform="translate(' + o.x + ' ' + o.y + ') scale(' + (o.flip ? -sc : sc) + ' ' + sc + ')">' + defs(id, c);
    s += '<ellipse cx="' + (otur ? 26 : 0) + '" cy="0" rx="' + (otur ? 76 : 58) + '" ry="10" fill="url(#' + id + 'g)"/>';
    s += '<g class="k2-on">';
    /* bacaklar */
    if (otur) s += oturBacak(id, c);
    else s += '<path d="M-14 -140 L14 -140 L6 -110 Q0 -104 -6 -110 Z" fill="' + ton(pan, -.18) + '"/>' + bacak(16, 1, 'bR', id, c) + bacak(-16, -1, 'bL', id, c);
    /* gövde */
    if (o.esya === 'canta' && !otur) s += '<g class="breath">' + cantaOn(o.cantaRenk) + '</g>';
    s += '<g class="breath">' + govde(c, id) + (o.cubbe ? cubbe(o.cubbe, id) : '') + (o.esya === 'canta' ? cantaAski(o.cantaRenk) : '') + '</g>';
    /* kollar */
    var p = o.kol || (o.esya === 'kitap' ? 'dosya' : 'normal'), dosya = p === 'dosya';
    s += '<g class="kolL">' + kolCiz(dosya ? KOL.dosyaL : KOL.normalL, c, id, 'normal') + '</g>';
    if (dosya && o.esya === 'kitap') s += kitapOn();
    else if (dosya) s += '<g><rect x="-40" y="-214" width="80" height="52" rx="4" fill="#E9C46A" stroke="#A8862A" stroke-width="1.6"/><rect x="-32" y="-222" width="64" height="12" rx="2" fill="#F7F2E6" stroke="#D8CDB4" stroke-width=".8"/><path d="M-26 -196 h40 M-26 -186 h30 M-26 -176 h34" stroke="#A8862A" stroke-width="1.6"/></g>';
    ['normal', 'tokmak', 'isaret', 'kaldir'].forEach(function (kk) {
      var aktif = kk === (dosya ? 'normal' : p);
      if (!o.kollar && !aktif) return;
      s += '<g class="kolR" data-kol="' + kk + '"' + (aktif ? '' : ' display="none"') + '>' + kolCiz(KOL[kk], c, id, kk) + (kk === 'normal' && o.esya === 'evrak' ? evrak(60, -128) : '') + '</g>';
    });
    /* boyun */
    s += '<path d="M-8.5 -268 L-8.5 -248 Q0 -243 8.5 -248 L8.5 -268 Z" fill="url(#' + id + 't)"/><path d="M-8.5 -262 Q0 -254 8.5 -262 L8.5 -266 L-8.5 -266 Z" fill="' + tenK + '" opacity=".55"/>';
    /* baş */
    var bs = cocuk ? 1.16 : (o.sevimli ? (+o.sevimli > 1 ? +o.sevimli : 1.24) : 0);
    s += '<g class="bas">' + (bs ? '<g transform="translate(0 -262) scale(' + bs + ') translate(0 262)">' : '');
    s += sacArka(tip, k, g, id);
    s += '<ellipse cx="-24.5" cy="-293" rx="4.6" ry="7.2" fill="url(#' + id + 't)" stroke="' + tenK + '" stroke-width=".8"/><ellipse cx="24.5" cy="-293" rx="4.6" ry="7.2" fill="url(#' + id + 't)" stroke="' + tenK + '" stroke-width=".8"/>';
    s += '<path d="M-25 -296 q-2 4 .5 8 M25 -296 q2 4 -.5 8" stroke="' + tenK + '" stroke-width="1.1" fill="none" opacity=".7"/>';
    if (k && !cocuk) s += '<circle cx="-24.5" cy="-284" r="2" fill="#E8C36A"/><circle cx="24.5" cy="-284" r="2" fill="#E8C36A"/>';
    s += '<path d="' + c.yuzD + '" fill="url(#' + id + 't)" stroke="' + KONTUR + '" stroke-width="1" stroke-opacity=".3"/>';
    s += '<g clip-path="url(#' + id + 'f)"><ellipse cx="22" cy="-290" rx="14" ry="38" fill="' + ton(ten, -.5) + '" opacity=".13"/><ellipse cx="0" cy="-322" rx="28" ry="6" fill="' + ton(ten, -.5) + '" opacity=".12"/><ellipse cx="0" cy="-262" rx="16" ry="6" fill="' + ton(ten, -.5) + '" opacity=".1"/></g>';
    if (yasli) s += '<path d="M-11 -314 q11 -3 22 0 M-8 -309 q8 -2 16 0" stroke="' + tenK + '" stroke-width="1" fill="none" opacity=".6"/><path d="M-11 -283 q-4 6 -1 11 M11 -283 q4 6 1 11" stroke="' + tenK + '" stroke-width="1.1" fill="none" opacity=".55"/>';
    s += '<ellipse cx="-13" cy="-282" rx="5" ry="2.8" fill="#EE7F7F" opacity=".22"/><ellipse cx="13" cy="-282" rx="5" ry="2.8" fill="#EE7F7F" opacity=".22"/>';
    if (o.sakal) s += '<path d="M-24 -294 C-24 -276 -14 -260 0 -259 C14 -260 24 -276 24 -294 C21 -282 15 -277 9 -279 C5 -276 -5 -276 -9 -279 C-15 -277 -21 -282 -24 -294 Z" fill="url(#' + id + 's)" opacity=".95"/><path d="M-9 -279.5 C-5 -282 5 -282 9 -279.5 C5 -277.6 -5 -277.6 -9 -279.5 Z" fill="url(#' + id + 's)"/>';
    if (yasli && !k && !o.sakal) s += '<path d="M-10 -279.5 C-5 -283 5 -283 10 -279.5 C5 -277.4 -5 -277.4 -10 -279.5 Z" fill="' + sac + '" stroke="' + ton(sac, -.3) + '" stroke-width=".6"/>';
    s += gozler(o.goz || IRIS[h % IRIS.length], k, yasli, ifade === 'uyku');
    s += '<path d="M-.5 -291 Q-3.6 -282.5 -1.2 -280.4 Q1 -279.4 3.4 -281" stroke="' + tenK + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><ellipse cx="-1.2" cy="-286" rx="1.1" ry="2.6" fill="#fff" opacity=".2"/>';
    s += sacOn(tip === 'yasli' ? '' : tip, k, yasli, sac, id);
    if (o.gozluk) s += '<g fill="rgba(210,232,255,.16)" stroke="#2A2E3E" stroke-width="1.5"><rect x="-17" y="-301" width="15" height="12" rx="4.5"/><rect x="2" y="-301" width="15" height="12" rx="4.5"/></g><path d="M-2 -296 h4 M-17 -297 l-7 -2 M17 -297 l7 -2" stroke="#2A2E3E" stroke-width="1.5" fill="none"/><path d="M-14 -299 l4 0" stroke="#fff" stroke-width="1" opacity=".5"/>';
    if (o.bere) s += '<path d="M-28 -310 C-28 -342 28 -342 28 -310 Z" fill="' + o.bere + '" stroke="' + ton(o.bere, -.4) + '" stroke-width="1"/><path d="M-31 -312 h62 l-4 8 h-54 Z" fill="' + ton(o.bere, -.35) + '"/><path d="M-22 -305 C-10 -298 10 -298 22 -305 L20 -300 C8 -295 -8 -295 -20 -300 Z" fill="#14161C"/><path d="M-5 -332 h10 v9 h-10z" fill="#E2B53C" stroke="#A8862A" stroke-width=".7"/>';
    /* ifade katmanları */
    var Y = yuzler(kasR), aktifY = Y[ifade] ? ifade : 'normal';
    if (ifade === 'uyku') s += '<path d="M-15 -304 q5 -3 10 -1 M15 -304 q-5 -3 -10 -1" stroke="' + kasR + '" stroke-width="2.4" fill="none" stroke-linecap="round"/><path class="mouth" d="M-5 -273 h10" stroke="#7A2E22" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    else Object.keys(Y).forEach(function (y) { s += '<g data-yz="' + y + '"' + (y === aktifY ? '' : ' display="none"') + '>' + Y[y] + '</g>'; });
    s += (bs ? '</g>' : '') + '</g></g>';
    if (!otur) s += yan({ bs: bs, esya: o.esya, cantaRenk: o.cantaRenk, k: k, cocuk: cocuk, yasli: yasli, tip: tip, sac: sac, ten: ten, sakal: o.sakal, gozluk: o.gozluk, bere: o.bere, cubbe: o.cubbe, kasR: kasR, iris: o.goz || IRIS[h % IRIS.length] }, c, id);
    return s + '</g>';
  };


  /* ---------- sırtı dönük dinleyici (amfi sıraları): omuz, boyun, ensesi görünen baş ve saç ---------- */
  var arka = function (o) {
    var id = 'ka' + (++N), sc = (o.r || 24) / 24, ten = o.ten || '#E2B48C', sac = o.sac || '#2B1D14', ust = o.ust || '#3E5C88';
    var tip = o.tip || 'kisa', ceket = !!o.ceket;
    var s = '<g class="kisi2-arka" transform="translate(' + o.x + ' ' + o.y + ') scale(' + R(sc) + ')"><defs>' +
      '<linearGradient id="' + id + 'k" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="' + ton(ust, .14) + '"/><stop offset=".5" stop-color="' + ust + '"/><stop offset="1" stop-color="' + ton(ust, -.34) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="' + ton(sac, .28) + '"/><stop offset=".55" stop-color="' + sac + '"/><stop offset="1" stop-color="' + ton(sac, -.3) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 't" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="' + ton(ten, .16) + '"/><stop offset="1" stop-color="' + ton(ten, -.2) + '"/></radialGradient></defs>';
    var fs = 'url(#' + id + 's)', kk = ton(ust, -.4);
    s += '<path d="M-44 48 C-44 22 -36 10 -18 6 L18 6 C36 10 44 22 44 48 Z" fill="url(#' + id + 'k)" stroke="' + kk + '" stroke-width="1"/>';
    if (ceket) s += '<path d="M-10 6 L0 18 L10 6" fill="none" stroke="' + kk + '" stroke-width="1.6"/><path d="M0 18 V48" stroke="' + kk + '" stroke-width="1.2" opacity=".6"/>';
    else s += '<path d="M-12 7 Q0 13 12 7" fill="none" stroke="' + kk + '" stroke-width="2"/>';
    s += '<path d="M30 14 C40 22 42 34 42 48 L32 48 C32 34 30 24 26 16 Z" fill="#0D1020" opacity=".14"/>';
    s += '<path d="M-8 -6 L-8 8 Q0 11 8 8 L8 -6 Z" fill="url(#' + id + 't)"/>';
    s += '<g class="bas">';
    if (tip === 'uzun') s += '<path d="M-21 -24 C-24 -2 -24 14 -18 22 C-8 26 8 26 18 22 C24 14 24 -2 21 -24 Z" fill="' + fs + '"/>';
    s += '<ellipse cx="-20" cy="-18" rx="3.4" ry="5.6" fill="url(#' + id + 't)"/><ellipse cx="20" cy="-18" rx="3.4" ry="5.6" fill="url(#' + id + 't)"/>';
    s += '<ellipse cx="0" cy="-20" rx="20" ry="23" fill="url(#' + id + 't)"/>';
    if (tip === 'kisa') s += '<path d="M-21 -18 C-23 -52 23 -52 21 -18 C20 -10 16 -6 12 -5 C6 -8 -6 -8 -12 -5 C-16 -6 -20 -10 -20.5 -18 Z" fill="' + fs + '"/><path d="M-9 -6 Q0 -9 9 -6" stroke="' + ton(sac, -.3) + '" stroke-width="1" fill="none" opacity=".6"/>';
    else if (tip === 'kivircik') s += '<g fill="' + fs + '">' + [[-14, -30, 10], [0, -36, 11], [14, -30, 10], [-18, -16, 9], [18, -16, 9], [-8, -8, 8], [8, -8, 8], [0, -20, 12]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>';
    else s += '<path d="M-21.5 -18 C-24 -53 24 -53 21.5 -18 C21 -4 14 2 0 3 C-14 2 -21 -4 -21 -18 Z" fill="' + fs + '"/>';
    if (tip === 'topuz') s += '<circle cx="0" cy="-36" r="9" fill="' + fs + '"/><path d="M-7 -30 Q0 -27 7 -30" stroke="' + ton(sac, -.35) + '" stroke-width="1.6" fill="none"/>';
    if (tip === 'atkuyrugu') s += '<path d="M-4 -8 C-8 6 -6 18 0 24 C6 18 8 6 4 -8 Z" fill="' + fs + '"/><rect x="-4.5" y="-10" width="9" height="4" rx="2" fill="' + ton(ust, -.1) + '"/>';
    s += '<path d="M-10 -36 C-4 -40 6 -40 12 -36" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".18"/>';
    return s + '</g></g>';
  };

  W.LXKISI2 = { kisi: kisi, arka: arka, ton: ton, surum: '2.0' };
})(window);
