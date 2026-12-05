/* ==========================================================================
   ACADEX DENTİS LAB · radyoloji (labs/dentis/dn-radyo.js), 04.12.2026
   Alt bölümler (#!radyo/<alt>):
     film   · film okuma: 5 sentetik film (DN.rx, dn-vaka.js), bulguyu film üstünde bul; parlaklık/kontrast/negatif
     opak   · radyoopak mı radyolüsent mi? (10 yapı)
     teknik · paralel/açıortay, dikey-yatay açı simülatörü, film hataları testi, radyasyon güvenliği
   İlerleme anahtarları: radyo.{film, opak, teknik}
   Filmler eğitim çizimidir; gerçek hasta görüntüsü değildir.
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, alt = 'film', fi = 0, F = {}, ayar = { p: 100, k: 100, neg: false }, op = { sec: null, yer: {} }, tk = { dik: 0, yat: 0, q: null, cev: {} };

  /* film bulgu adı → çizicinin anahtarı (aynı dişte birden fazlaysa @diş) */
  var MAP = { bw1: { curuk: 'curuk@1', tasma: 'tasma@2', restorasyon: 'restorasyon@0' }, pa1: { periapikal: 'periapikal', curuk: 'curuk-pulpa' }, pa2: { kanal: 'kanal', kuron: 'kuron' }, bw2: { kemik: 'kemik-kaybi', tas: 'tas' }, pan1: { gomulu: 'gomulu', eksik: 'eksik', kanal: 'mand' } };

  var CSS = '' +
    '.rd-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.rd-g{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(300px,1fr);gap:18px;align-items:start}@media(max-width:980px){.rd-g{grid-template-columns:1fr}}' +
    '.rd-negatoskop{position:relative;padding:18px;border-radius:24px;background:linear-gradient(180deg,#2A3346,#1A2132);border:2px solid var(--ink);box-shadow:inset 0 2px 0 rgba(255,255,255,.08),0 22px 40px -26px rgba(13,24,56,.9)}' +
    '.rd-negatoskop::before{content:"";position:absolute;inset:10px;border-radius:18px;background:radial-gradient(ellipse at 50% 40%,rgba(220,240,255,.18),transparent 70%);pointer-events:none}' +
    '.rd-film{position:relative;border-radius:16px;overflow:hidden;cursor:crosshair}.rd-film svg{display:block;width:100%;height:auto;transition:filter .2s}' +
    '.rd-film .rd-isaret{pointer-events:none}.rd-film .rd-isaret circle{animation:rd-hal .5s var(--spring) both}@keyframes rd-hal{from{transform:scale(.3);opacity:0}}.rd-film .rd-isaret circle{transform-box:fill-box;transform-origin:50% 50%}' +
    '.rd-film .rd-tik{animation:rd-tk .7s ease both}@keyframes rd-tk{to{opacity:0;transform:scale(1.8)}}' +
    '@media (prefers-reduced-motion:no-preference){.rd-tara{position:absolute;left:0;right:0;height:80px;top:-80px;background:linear-gradient(180deg,transparent,rgba(127,240,200,.18),transparent);animation:rd-tr 2.2s ease-in-out 1;pointer-events:none}@keyframes rd-tr{to{top:110%}}}' +
    '.rd-cubuk{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:12px;color:#CFD8E6;font-size:12.5px;font-weight:600}.rd-cubuk label{display:flex;align-items:center;gap:6px}.rd-cubuk input[type=range]{width:110px;accent-color:#7FF0C8}' +
    '.rd-cubuk button{min-height:32px;padding:0 10px;border-radius:9px;border:1.5px solid #4A5873;background:#222B3D;color:#E5ECF5;font-weight:700;font-size:12.5px}.rd-cubuk button[aria-pressed="true"]{background:#7FF0C8;color:#0D1838;border-color:#7FF0C8}' +
    '.rd-filmler{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}' +
    '.rd-bul{display:grid;gap:8px}.rd-bul div{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line-2);background:#fff;font-size:14px}' +
    '.rd-bul div b.n{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--line);font-family:"JetBrains Mono",monospace;font-size:12px}' +
    '.rd-bul div.hedef{border-color:var(--ink);box-shadow:3px 3px 0 var(--ink)}.rd-bul div.ok{border-color:var(--ok);background:var(--ok-s)}.rd-bul div.ok b.n{background:var(--ok);color:#fff}' +
    '.rd-op{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}' +
    '.rd-kutu{min-height:220px;padding:14px;border-radius:18px;border:2px dashed var(--line-2);display:flex;flex-direction:column;gap:8px;align-items:flex-start;text-align:left}' +
    '.rd-kutu.opak{background:linear-gradient(180deg,#FDFEFF,#E6ECF2)}.rd-kutu.lusent{background:linear-gradient(180deg,#2A3346,#141A26);color:#fff}.rd-kutu.hedef{border-color:var(--teal);border-style:solid}' +
    '.rd-kutu h3{margin:0}.rd-kutu small{opacity:.75}' +
    '.rd-tas{display:flex;flex-wrap:wrap;gap:8px;min-height:44px}' +
    '.rd-sim svg{display:block;width:100%;height:auto}' +
    '.rd-aci{display:grid;gap:10px;margin-top:10px}.rd-aci label{display:grid;grid-template-columns:150px 1fr 60px;align-items:center;gap:10px;font-weight:600;font-size:14px}.rd-aci input{accent-color:var(--teal)}.rd-aci output{font-family:"JetBrains Mono",monospace;text-align:right}';

  /* ---------- FİLM ---------- */
  var film = function () { return V.RADYO_FILM[fi]; };
  var durum = function () { var f = film(); return F[f.k] || (F[f.k] = { bulundu: {}, hata: 0, hedef: 0 }); };
  var sahne = function () { var f = film(), m = MAP[f.k]; return DN.rx.sahne(f.tur, f.bul.map(function (b) { return m[b[0]]; })); };
  var yerOf = function (r, b) { var key = (MAP[film().k][b] || b).split('@')[0]; return r.yer[key] || r.yer[b]; };
  var filmBoya = function () {
    var f = film(), D = durum(), r = sahne(), tamam = Object.keys(D.bulundu).length === f.bul.length, as = C.seviye() === 'as';
    var isaret = f.bul.map(function (b, i) { if (!D.bulundu[b[0]]) return ''; var y = yerOf(r, b[0]); return y ? '<circle cx="' + y[0].toFixed(0) + '" cy="' + y[1].toFixed(0) + '" r="' + (y[2] + 6).toFixed(0) + '" fill="none" stroke="#7FF0C8" stroke-width="3.5"/><text x="' + (y[0] + y[2] + 10).toFixed(0) + '" y="' + (y[1] - y[2]).toFixed(0) + '" font-family="JetBrains Mono,monospace" font-size="18" font-weight="700" fill="#7FF0C8">' + (i + 1) + '</text>' : ''; }).join('');
    var filt = 'brightness(' + ayar.p / 100 + ') contrast(' + ayar.k / 100 + ')' + (ayar.neg ? ' invert(1)' : '');
    return '<div class="rd-g"><div><div class="rd-filmler seg">' + V.RADYO_FILM.map(function (x, i) { var d = F[x.k], ok = d && Object.keys(d.bulundu).length === x.bul.length; return '<button type="button" class="chip' + (ok ? ' on' : '') + '" data-film="' + i + '" aria-pressed="' + (i === fi) + '">' + (ok ? '✓ ' : '') + X(x.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="rd-negatoskop"><div class="rd-film" data-film-yuz><svg viewBox="' + r.vb + '" data-film-svg style="filter:' + filt + '" role="img" aria-label="' + X(f.ad) + ' eğitim filmi">' + r.svg + '<g class="rd-isaret">' + isaret + '</g></svg><div class="rd-tara"></div></div>' +
      '<div class="rd-cubuk"><label>Parlaklık <input type="range" min="60" max="160" value="' + ayar.p + '" data-ayar="p"></label><label>Kontrast <input type="range" min="60" max="200" value="' + ayar.k + '" data-ayar="k"></label><button type="button" data-neg aria-pressed="' + ayar.neg + '">Negatif</button><button type="button" data-ayar-sifir>Sıfırla</button></div></div>' +
      '<p class="sub" style="margin-top:10px;font-size:13px">Eğitim çizimidir. Radyografide kural: <b>parlak (radyoopak)</b> = X ışınını tutan yoğun yapı; <b>koyu (radyolüsent)</b> = ışının geçtiği, yoğunluğu az alan.</p></div>' +
      '<div class="card"><span class="k">' + X(f.tur) + '</span><h2>' + X(f.ad) + '</h2><p class="sub">' + X(f.d) + ' ' + (tamam ? '' : 'Listedeki bulguyu filmin üstünde bul ve dokun.') + '</p>' +
      '<div class="rd-bul">' + f.bul.map(function (b, i) { var ok = D.bulundu[b[0]]; return '<div class="' + (ok ? 'ok' : (!tamam && i === D.hedef ? 'hedef' : '')) + '"><b class="n">' + (ok ? '✓' : i + 1) + '</b><span><strong>' + X(b[1]) + '</strong>' + (ok ? '<br><small>' + X(b[2]) + '</small>' : '') + '</span></div>'; }).join('') + '</div>' +
      (tamam ? '<div style="margin-top:12px">' + C.karne(Math.max(40, 100 - D.hata * 10), f.ad, [[D.hata === 0, D.hata ? D.hata + ' yanlış dokunuş' : 'Hatasız']], as ? 'Asistan filmi yorumlamaz ama iyi bir film için sensörün yerini, hastanın başının konumunu ve kılıfı kontrol eder.' : 'Sistematik oku: önce filmin türü ve kalitesi, sonra kemik, sonra dişler tek tek, en son kök uçları.') + (fi < V.RADYO_FILM.length - 1 ? '<button type="button" class="btn t s" style="margin-top:10px" data-film="' + (fi + 1) + '">Sonraki film →</button>' : '') + '</div>' : '<button type="button" class="btn g s" style="margin-top:12px" data-ipucu>İpucu</button>') + '</div></div>';
  };
  var filmTik = function (e) {
    var svg = el.querySelector('[data-film-svg]'); if (!svg) return;
    var f = film(), D = durum(); if (Object.keys(D.bulundu).length === f.bul.length) return;
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = svg.getScreenCTM(); if (!m) return; var p = pt.matrixTransform(m.inverse());
    var r = sahne(), b = f.bul[D.hedef], y = yerOf(r, b[0]);
    var ok = y && Math.hypot(p.x - y[0], p.y - y[1]) <= y[2] + 22;
    if (ok) {
      D.bulundu[b[0]] = 1; C.live(b[1] + ' bulundu.');
      while (D.hedef < f.bul.length && D.bulundu[f.bul[D.hedef][0]]) D.hedef++;
      if (Object.keys(D.bulundu).length === f.bul.length) { var n = 0; V.RADYO_FILM.forEach(function (x) { var d = F[x.k]; if (d && Object.keys(d.bulundu).length === x.bul.length) n++; }); C.kaydet('radyo', 'film', n / V.RADYO_FILM.length * 100); }
      boya();
    } else {
      D.hata++;
      svg.insertAdjacentHTML('beforeend', '<circle class="rd-tik" cx="' + p.x.toFixed(0) + '" cy="' + p.y.toFixed(0) + '" r="14" fill="none" stroke="#FF6B6B" stroke-width="3" style="transform-box:fill-box;transform-origin:50% 50%"/>');
      C.toast('Burada ' + b[1].toLocaleLowerCase('tr') + ' yok. İpucu: ' + b[2]);
    }
  };

  /* ---------- OPAK / LÜSENT ---------- */
  var opBoya = function () {
    if (!op.sira) op.sira = C.shuffle(V.OPAK.map(function (x, i) { return i; }));
    var yer = op.yer, bitti = Object.keys(yer).length === V.OPAK.length, dogru = 0;
    V.OPAK.forEach(function (x, i) { if (yer[i] === x[1]) dogru++; });
    var cip = function (i) { var x = V.OPAK[i], ok = yer[i] === x[1]; return '<span class="chip" style="border-color:' + (ok ? 'var(--ok)' : 'var(--bad)') + ';' + (yer[i] === 'lusent' ? 'background:#222B3D;color:#fff' : '') + '">' + (ok ? '✓ ' : '✕ ') + X(x[0]) + '</span>'; };
    return '<div class="rd-g"><div class="card"><span class="k">ayırt et</span><h2>Parlak mı, koyu mu?</h2><p class="sub">Yapıya dokun, sonra kutusunu seç. Röntgende yoğun yapılar ışını tutar ve <b>parlak</b> görünür.</p>' +
      '<div class="rd-tas">' + op.sira.map(function (i) { return yer[i] ? '' : '<button type="button" class="chip" data-op="' + i + '" aria-pressed="' + (op.sec === i) + '">' + X(V.OPAK[i][0]) + '</button>'; }).join('') + (bitti ? '<span class="chip on">hepsi yerleşti</span>' : '') + '</div>' +
      '<div class="rd-op"><button type="button" class="rd-kutu opak' + (op.sec != null ? ' hedef' : '') + '" data-op-kutu="opak"><h3>Radyoopak</h3><small>parlak, beyaz</small><span class="rd-tas">' + Object.keys(yer).filter(function (i) { return yer[i] === 'opak'; }).map(function (i) { return cip(+i); }).join('') + '</span></button>' +
      '<button type="button" class="rd-kutu lusent' + (op.sec != null ? ' hedef' : '') + '" data-op-kutu="lusent"><h3 style="color:#fff">Radyolüsent</h3><small>koyu, siyah</small><span class="rd-tas">' + Object.keys(yer).filter(function (i) { return yer[i] === 'lusent'; }).map(function (i) { return cip(+i); }).join('') + '</span></button></div>' +
      (bitti ? '<div style="margin-top:12px">' + C.karne(dogru * 10, 'Opak ve lüsent', [[dogru === 10, dogru + '/10 doğru']], 'Çürük, apse ve pulpa koyudur çünkü mine ve kemikten daha az mineral içerir. Metal dolgu, gütaperka ve kuron en parlak görünenlerdir.') + '<button type="button" class="btn g s" style="margin-top:10px" data-op-yeni>Yeniden</button></div>' : '') + '</div>' +
      '<div class="card"><h3>Yoğunluk merdiveni</h3><svg viewBox="0 0 320 300" style="width:100%;height:auto" role="img" aria-label="Parlaktan koyuya yoğunluk sırası">' +
      [['Metal (amalgam, kuron)', '#FFFFFF'], ['Mine', '#E8ECEF'], ['Kortikal kemik', '#C9D0D6'], ['Dentin, sement', '#AEB6BD'], ['Süngerimsi kemik', '#5E6870'], ['Pulpa, PDL aralığı', '#3E464F'], ['Çürük, apse', '#252C33'], ['Hava', '#0E1318']].map(function (x, i) { return '<rect x="10" y="' + (10 + i * 35) + '" width="60" height="28" rx="6" fill="' + x[1] + '" stroke="#0D1838" stroke-width="1.6"/><text x="84" y="' + (29 + i * 35) + '" font-family="Inter,sans-serif" font-size="14" font-weight="600" fill="#0D1838">' + X(x[0]) + '</text>'; }).join('') +
      '<path d="M300 14 V280" stroke="#3D4866" stroke-width="2"/><path d="M294 272 l6 10 l6 -10" fill="#3D4866"/><text x="292" y="150" font-family="Caveat,cursive" font-size="18" fill="#3D4866" text-anchor="end" transform="rotate(-90 292 150)">yoğunluk azalır</text></svg></div></div>';
  };

  /* ---------- TEKNİK ---------- */
  var simSVG = function () {
    var dik = tk.dik, yat = tk.yat, boy = Math.max(.55, Math.min(1.6, 1 - dik / 45)), ust = Math.abs(yat) / 30;
    var kaynak = 'translate(' + (90) + ' ' + (150 + dik * 2.2) + ')';
    var dis = function (x, gx) { return '<g transform="translate(' + x + ' 0)"><path d="M-22 70 C-26 50 -20 34 0 30 C20 34 26 50 22 70 C20 110 10 160 0 186 C-10 160 -20 110 -22 70 Z" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4"/></g>'; };
    var golge = function (x) { return '<g transform="translate(' + x + ' 44) scale(.82 ' + (boy * .82) + ') translate(0 -30)"><path d="M-22 70 C-26 50 -20 34 0 30 C20 34 26 50 22 70 C20 110 10 160 0 186 C-10 160 -20 110 -22 70 Z" fill="#AEB6BD"/><path d="M-22 70 C-26 50 -20 34 0 30 C20 34 26 50 22 70 Z" fill="#E8ECEF"/><path d="M-5 60 C-6 100 -3 140 0 170 C3 140 6 100 5 60 Z" fill="#3E464F"/></g>'; };
    var yorum = Math.abs(dik) <= 6 && Math.abs(yat) <= 6 ? ['Doğru açı: boyut ve temas noktaları doğru.', 'ok'] : Math.abs(dik) > 6 ? (dik < 0 ? ['Uzama: dikey açı yetersiz, diş uzun görünüyor.', 'bad'] : ['Kısalma: dikey açı fazla, diş kısa görünüyor.', 'bad']) : ['Örtüşme: yatay açı hatalı, temas noktaları üst üste biniyor.', 'bad'];
    return '<svg viewBox="0 0 640 260" role="img" aria-label="Açı simülatörü">' +
      '<rect x="0" y="0" width="300" height="260" rx="16" fill="#F4F8F8"/><text x="16" y="24" font-family="JetBrains Mono,monospace" font-size="11" fill="#66728F">YANDAN BAKIŞ</text>' +
      '<g transform="' + kaynak + ' rotate(' + (dik * .9) + ')"><rect x="-56" y="-22" width="70" height="44" rx="10" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4"/><rect x="14" y="-14" width="22" height="28" rx="4" fill="#8796A6" stroke="#0D1838" stroke-width="2"/><path d="M36 0 H120" stroke="#F7C948" stroke-width="3" stroke-dasharray="6 5"/></g>' +
      dis(200) + '<rect x="244" y="40" width="10" height="160" rx="3" fill="#2E64B8" stroke="#0D1838" stroke-width="2"/><text x="250" y="218" text-anchor="middle" font-family="Caveat,cursive" font-size="16" fill="#3D4866">sensör</text>' +
      '<rect x="320" y="0" width="320" height="260" rx="16" fill="#0E1318"/><text x="336" y="24" font-family="JetBrains Mono,monospace" font-size="11" fill="#8F99A1">FİLMDEKİ GÖRÜNTÜ</text>' +
      '<defs><clipPath id="rd-fk"><rect x="320" y="34" width="320" height="190"/></clipPath></defs><g clip-path="url(#rd-fk)">' + golge(420 + ust * 18) + golge(480) + golge(540 - ust * 18) + '</g>' +
      (ust > .2 ? '<path d="M450 62 V96 M510 62 V96" stroke="#FFFFFF" stroke-width="' + (4 + ust * 10).toFixed(0) + '" opacity=".9"/>' : '') +
      '<text x="480" y="246" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="700" fill="' + (yorum[1] === 'ok' ? '#7FF0C8' : '#FF8A8A') + '">' + X(yorum[0]) + '</text></svg>';
  };
  var HATA_S = [['uzama', 'Diş olması gerekenden uzun görünüyor. Neden?'], ['kisalma', 'Kökler kısa ve küt görünüyor. Neden?'], ['ust', 'Komşu dişlerin ara yüzleri üst üste binmiş. Neden?'], ['kesik', 'Görüntünün bir köşesi beyaz ve yuvarlak kenarla kesik. Neden?']];
  var teknikBoya = function () {
    var as = C.seviye() === 'as', top = Object.keys(tk.cev).length, dogru = 0;
    HATA_S.forEach(function (q, i) { if (tk.cev[i] === q[0]) dogru++; });
    return '<div class="rd-g"><div><div class="card rd-sim"><span class="k">açı simülatörü</span><h2>Işını doğru açıyla ver</h2><div data-sim>' + simSVG() + '</div>' +
      '<div class="rd-aci"><label>Dikey açı <input type="range" min="-30" max="30" value="' + tk.dik + '" data-tk="dik"><output data-tk-o="dik">' + tk.dik + '°</output></label><label>Yatay açı <input type="range" min="-30" max="30" value="' + tk.yat + '" data-tk="yat"><output data-tk-o="yat">' + tk.yat + '°</output></label></div></div>' +
      '<div class="card" style="margin-top:16px"><h3>Teknikler</h3><div class="opts">' + V.TEKNIK.map(function (t, i) { return '<div class="opt" style="cursor:default"><b>' + (i + 1) + '</b><span><strong>' + X(t.ad) + '</strong>: ' + X(t.d) + '</span></div>'; }).join('') + '</div></div></div>' +
      '<div><div class="card"><span class="k">film hataları</span><h3>Bu hatanın nedeni ne?</h3>' + HATA_S.map(function (q, i) {
        var c = tk.cev[i];
        return '<div style="margin:12px 0"><b>' + (i + 1) + '. ' + X(q[1]) + '</b><div class="seg" style="margin-top:6px">' + V.RX_HATA.map(function (h) { var cl = c ? (h.k === q[0] ? ' on' : h.k === c ? '' : '') : ''; return '<button type="button" class="chip' + cl + '" data-hata="' + i + '" data-hk="' + h.k + '"' + (c ? ' disabled' : '') + ' style="' + (c && h.k === c && c !== q[0] ? 'border-color:var(--bad);color:var(--bad)' : '') + '">' + X(h.neden) + '</button>'; }).join('') + '</div>' + (c ? '<small class="' + (c === q[0] ? 'ok' : 'bad') + '">' + (c === q[0] ? '✓ ' : '✕ ') + X(V.RX_HATA.filter(function (h) { return h.k === q[0]; })[0].ad + ': ' + V.RX_HATA.filter(function (h) { return h.k === q[0]; })[0].d) + '</small>' : '') + '</div>';
      }).join('') + (top === HATA_S.length ? C.karne(dogru * 25, 'Film hataları', [[dogru === 4, dogru + '/4 doğru']]) : '') + '</div>' +
      '<div class="card" style="margin-top:16px"><span class="k">radyasyon güvenliği</span><h3>' + (as ? 'Asistanın sorumluluğu' : 'Temel ilkeler') + '</h3><ul class="sub" style="padding-left:18px">' + V.RADYASYON.map(function (r) { return '<li>' + X(r) + '</li>'; }).join('') + '</ul></div></div></div>';
  };

  /* ---------- çatı ---------- */
  var ALT = [['film', 'Film okuma'], ['opak', 'Opak / lüsent'], ['teknik', 'Teknik ve güvenlik']];
  var boya = function () {
    var h = '<div class="rd-alt seg">' + ALT.map(function (a) { return '<button type="button" class="chip" data-rd-alt="' + a[0] + '" aria-pressed="' + (alt === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div>';
    h += alt === 'film' ? filmBoya() : alt === 'opak' ? opBoya() : teknikBoya();
    el.querySelector('[data-rd]').innerHTML = h;
  };
  var tikla = function (e) {
    var t = e.target, a;
    if ((a = t.closest('[data-rd-alt]'))) { alt = a.getAttribute('data-rd-alt'); boya(); DN.bridgeSend(); return; }
    if ((a = t.closest('[data-film]'))) { fi = +a.getAttribute('data-film'); boya(); DN.bridgeSend(); return; }
    if (t.closest('[data-neg]')) { ayar.neg = !ayar.neg; boya(); return; }
    if (t.closest('[data-ayar-sifir]')) { ayar = { p: 100, k: 100, neg: false }; boya(); return; }
    if (t.closest('[data-ipucu]')) { var b = film().bul[durum().hedef]; C.toast(b[1] + ': ' + b[2]); return; }
    if (t.closest('[data-film-yuz]')) { filmTik(e); return; }
    if ((a = t.closest('[data-op]'))) { op.sec = +a.getAttribute('data-op'); boya(); return; }
    if ((a = t.closest('[data-op-kutu]')) && op.sec != null) {
      op.yer[op.sec] = a.getAttribute('data-op-kutu'); op.sec = null;
      if (Object.keys(op.yer).length === V.OPAK.length) { var d = 0; V.OPAK.forEach(function (x, i) { if (op.yer[i] === x[1]) d++; }); C.kaydet('radyo', 'opak', d * 10); }
      boya(); return;
    }
    if (t.closest('[data-op-yeni]')) { op = { sec: null, yer: {} }; boya(); return; }
    if ((a = t.closest('[data-hata]'))) {
      tk.cev[+a.getAttribute('data-hata')] = a.getAttribute('data-hk');
      if (Object.keys(tk.cev).length === HATA_S.length) { var dd = 0; HATA_S.forEach(function (q, i) { if (tk.cev[i] === q[0]) dd++; }); C.kaydet('radyo', 'teknik', dd * 25); }
      boya();
    }
  };

  DN.st.radyo = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<div data-rd></div>'; el.addEventListener('click', tikla);
      el.addEventListener('input', function (ev) {
        var t = ev.target;
        if (t.matches('[data-ayar]')) { ayar[t.getAttribute('data-ayar')] = +t.value; var s = el.querySelector('[data-film-svg]'); if (s) s.style.filter = 'brightness(' + ayar.p / 100 + ') contrast(' + ayar.k / 100 + ')' + (ayar.neg ? ' invert(1)' : ''); }
        if (t.matches('[data-tk]')) { tk[t.getAttribute('data-tk')] = +t.value; el.querySelector('[data-tk-o="' + t.getAttribute('data-tk') + '"]').textContent = t.value + '°'; el.querySelector('[data-sim]').innerHTML = simSVG(); }
      });
      boya();
    },
    show: function (a) { if (a && ALT.some(function (x) { return x[0] === a; })) { alt = a; boya(); } },
    seviye: function () { boya(); },
    ctx: function () {
      var f = film();
      return { sel: { key: 'dentis.radyo.' + alt, title: alt === 'film' ? 'Film okuma · ' + f.ad : 'Radyoloji', la: 'Dentis Lab', rows: [], about: 'öğrenci radyoloji bölümünde (' + alt + (alt === 'film' ? ', ' + f.ad : '') + '). Filmler eğitim çizimidir.' }, chips: alt === 'film' ? ['Radyoopak ne demek?', 'Lamina dura nedir?'] : [] };
    }
  };
})();
