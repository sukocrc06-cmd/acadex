/* ==========================================================================
   ACADEX DENTİS LAB · vaka ve prosedür (labs/dentis/dn-vaka.js), 04.12.2026
   Alt bölümler (#!vaka/<alt>):
     vakalar  · 8 kurgusal hasta: şikâyet → sorular → testler → radyografi → tanı → tedavi → karne
                Asistan seviyesinde tanı hekimden gelir; öğrenci kırmızı bayrağı ve tepsiyi seçer.
     prosedur · 4 işlem (kompozit, kanal, çekim, implant): kesit üzerinde adım adım canlandırma
   Ayrıca DN.rx: sentetik radyografi çizici (radyoloji modülü de kullanır).
   İlerleme anahtarları: vaka.<vaka k>, vaka.p-<prosedür k>
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, alt = 'vakalar', aktif = null, P = { k: 'kompozit', i: 0, oto: null, gor: {} };

  /* ======================= sentetik radyografi ======================= */
  var Y = DN.disYol;
  var INC = { BODY: 'M252 110 C246 160 248 200 252 236 C258 330 280 420 300 462 C320 420 342 330 348 236 C352 200 354 160 348 110 C336 98 264 98 252 110 Z', MINE: 'M252 110 C246 160 248 200 252 236 L348 236 C352 200 354 160 348 110 C336 98 264 98 252 110 Z', PULPA: 'M288 150 C284 200 286 250 292 300 L300 440 L308 300 C314 250 316 200 312 150 C306 140 294 140 288 150 Z' };
  /* bulgu çizimleri (dişin yerel koordinatı) ve sıcak nokta merkezi */
  var BUL = {
    'curuk': ['<path d="M199 150 L232 140 L252 190 L203 202 Z" fill="#141A20" filter="url(#rx-yum)"/>', [222, 172, 34]],
    'curuk-derin': ['<path d="M199 146 L240 136 L262 196 L246 214 L203 206 Z" fill="#141A20" filter="url(#rx-yum)"/>', [228, 176, 40]],
    'curuk-pulpa': ['<path d="M332 116 L388 108 L398 170 L346 206 L322 172 Z" fill="#141A20" filter="url(#rx-yum)"/>', [356, 160, 44]],
    'pdl-genis': ['<path d="M396 240 C399 290 408 380 396 458 Q388 476 370 462" fill="none" stroke="#1A2026" stroke-width="11" filter="url(#rx-yum)"/>', [398, 360, 48]],
    'periapikal': ['<ellipse cx="300" cy="462" rx="118" ry="48" fill="#161C22" filter="url(#rx-bul)"/>', [300, 462, 70]],
    'restorasyon': ['<path d="M246 116 L300 132 L354 116 L350 184 L250 184 Z" fill="#FBFCFD"/>', [300, 152, 46]],
    'tasma': ['<path d="M197 196 L246 196 L246 184 L250 184 L248 206 L200 212 L186 240 L194 210 Z" fill="#FBFCFD"/>', [196, 220, 30]],
    'kanal': ['<path d="M300 196 V250 M262 300 L230 450 M338 300 L370 450" stroke="#FBFCFD" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M262 280 L338 280 L330 210 L270 210 Z" fill="#F2F5F7"/>', [300, 360, 80]],
    'kuron': ['<path d="M196 236 C186 190 186 128 208 100 Q222 86 236 100 L300 124 L364 98 Q378 84 392 98 C414 128 414 190 404 236 Z" fill="#FBFCFD"/>', [300, 160, 70]],
    'tas': ['<g fill="#DCE2E6"><circle cx="203" cy="250" r="5"/><circle cx="199" cy="262" r="3.6"/><circle cx="398" cy="254" r="5"/><circle cx="402" cy="266" r="3.4"/></g>', [300, 256, 110]],
    'kirik': ['<path d="M240 92 L304 92 L296 108 L282 104 L270 122 L256 118 L248 140 Z" fill="#10151B"/>', [270, 112, 34]],
    'acik-apeks': ['<path d="M262 410 L338 410 L346 480 L254 480 Z" fill="#59636C"/><path d="M286 400 L272 460 M314 400 L328 460" stroke="#2A3138" stroke-width="6"/>', [300, 440, 44]]
  };
  var disRx = function (yol, tx, sc, bul, ayna) {
    var g = '<g transform="translate(' + tx[0] + ' ' + tx[1] + ') scale(' + sc + (ayna ? ' ' + (-sc) : '') + ')">' +
      '<path d="' + yol.BODY + '" fill="none" stroke="#9AA3AA" stroke-width="9"/><path d="' + yol.BODY + '" fill="none" stroke="#252C33" stroke-width="5"/>' +
      '<path d="' + yol.BODY + '" fill="#AEB6BD"/><path d="' + yol.MINE + '" fill="#E3E8EC"/><path d="' + yol.PULPA + '" fill="#3E464F"/>';
    (bul || []).forEach(function (b) { if (BUL[b]) g += BUL[b][0]; });
    return g + '</g>';
  };
  /* tur: periapikal | bitewing | panoramik; bulgular: ['curuk', 'tasma@2', ...]; on: kesici diş */
  var rxSahne = function (tur, bulgular, sec) {
    sec = sec || {};
    var yer = {}, per = {}, i;
    (bulgular || []).forEach(function (b) { var p = b.split('@'), k = p[0], d = p[1] != null ? +p[1] : 1; (per[d] = per[d] || []).push(k); });
    var defs = '<defs><filter id="rx-yum"><feGaussianBlur stdDeviation="3"/></filter><filter id="rx-bul"><feGaussianBlur stdDeviation="9"/></filter>' +
      '<filter id="rx-gren"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .55  0 0 0 0 .6  0 0 0 .14 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<pattern id="rx-trab" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#5E6870"/><circle cx="7" cy="8" r="4.5" fill="#4C565E"/><circle cx="19" cy="18" r="5.5" fill="#525C64"/><circle cx="20" cy="5" r="2.4" fill="#48525A"/></pattern>' +
      '<radialGradient id="rx-vin" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>';
    var vb, s = '';
    if (tur === 'panoramik') {
      vb = '0 0 800 380';
      s += '<rect width="800" height="380" rx="26" fill="#0E1318"/>' +
        '<path d="M64 110 C66 300 200 364 400 364 C600 364 734 300 736 110 L690 100 C688 250 590 330 400 330 C210 330 112 250 110 100 Z" fill="url(#rx-trab)" opacity=".95"/><path d="M120 150 C200 120 600 120 680 150 L680 60 C600 30 200 30 120 60 Z" fill="url(#rx-trab)" opacity=".55"/>' +
        '<path d="M70 60 C60 90 64 116 100 116 M730 60 C740 90 736 116 700 116" stroke="#8F99A1" stroke-width="10" fill="none" stroke-linecap="round"/>' +
        '<g fill="#3A434B" opacity=".9"><ellipse cx="220" cy="92" rx="92" ry="42"/><ellipse cx="580" cy="92" rx="92" ry="42"/></g>' +
        '<path d="M120 270 C200 312 300 326 400 326 C500 326 600 312 680 270 M126 284 C206 322 300 338 400 338 C500 338 594 322 674 284" stroke="#8A949C" stroke-width="2.5" fill="none" opacity="' + (per[1] && per[1].indexOf('mand') >= 0 ? 1 : .55) + '"/>';
      var dis = function (x, y, w, h, ust, egik, m) {
        var c = h * .3, cr = 'M' + (-w / 2) + ' ' + c + ' C' + (-w / 2) + ' -3 ' + (w / 2) + ' -3 ' + (w / 2) + ' ' + c + ' Z';
        var kok = m ? 'M' + (-w * .46) + ' ' + c + ' L' + (-w * .04) + ' ' + c + ' L' + (-w * .16) + ' ' + h + ' L' + (-w * .34) + ' ' + (h * .94) + ' Z M' + (w * .04) + ' ' + c + ' L' + (w * .46) + ' ' + c + ' L' + (w * .34) + ' ' + (h * .94) + ' L' + (w * .16) + ' ' + h + ' Z' : 'M' + (-w * .42) + ' ' + c + ' L' + (w * .42) + ' ' + c + ' L' + (w * .1) + ' ' + h + ' L' + (-w * .1) + ' ' + h + ' Z';
        return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (egik || 0) + ') scale(1 ' + (ust ? -1 : 1) + ')"><path d="' + kok + '" fill="#A9B1B8"/><path d="' + cr + '" fill="#E3E8EC"/><path d="M' + (-w * .12) + ' ' + (c * .55) + ' H' + (w * .12) + ' L' + (w * .05) + ' ' + (h * .9) + ' H' + (-w * .05) + ' Z" fill="#3E464F"/></g>';
      };
      var W = [24, 21, 26, 28, 28, 46, 44, 42], oc = function (dx) { return 196 - Math.pow(Math.abs(dx) / 330, 2) * 46; };
      [1, -1].forEach(function (yon) {
        var x = 400;
        for (i = 0; i < 8; i++) {
          var w = W[i], cx = 400 + yon * (x - 400 + w / 2), cy = oc(cx - 400), m = i >= 5;
          s += dis(cx, cy - 3, w - 3, 92, true, yon * -i * 1.2, m);
          var alt1 = (yon === -1 && i === 5 && per[1] && per[1].indexOf('eksik') >= 0), gom = (yon === 1 && i === 7 && per[1] && per[1].indexOf('gomulu') >= 0);
          if (gom) { s += dis(cx + 6, cy + 40, w - 4, 96, false, -62, true); yer.gomulu = [cx + 30, cy + 50, 48]; }
          else if (!alt1) s += dis(cx, cy + 3, w - 3, 104, false, yon * i * 1.2, m);
          else yer.eksik = [cx, cy + 50, 34];
          x += w;
        }
      });
      yer.mand = [400, 330, 60]; yer.kanal = yer.mand;
    } else {
      var bw = tur === 'bitewing', sc = .72, kret = 258 + (per[1] && (per[1].indexOf('kemik-kaybi') >= 0 || per[1].indexOf('kemik') >= 0) ? 56 : 0);
      vb = bw ? '0 0 600 330' : '0 0 600 430';
      var ty = bw ? 160 - 108 * sc + 10 : 34 - 98 * sc, kretY = ty + kret * sc;
      s += '<rect width="600" height="' + (bw ? 330 : 430) + '" rx="22" fill="#0E1318"/>';
      s += '<path d="M0 ' + kretY.toFixed(1) + ' C120 ' + (kretY - 6).toFixed(1) + ' 480 ' + (kretY - 6).toFixed(1) + ' 600 ' + kretY.toFixed(1) + ' V430 H0 Z" fill="url(#rx-trab)"/>';
      if (bw) { var ustY = ty - 26; s += '<path d="M0 ' + (ustY - (kret - 258) * sc - 10).toFixed(1) + ' C120 ' + (ustY - 4).toFixed(1) + ' 480 ' + (ustY - 4).toFixed(1) + ' 600 ' + (ustY - 10).toFixed(1) + ' V0 H0 Z" fill="url(#rx-trab)" transform="translate(0 0)"/>'; }
      var yol = sec.on ? INC : Y, X0 = [140, 300, 460];
      for (i = 0; i < 3; i++) {
        var tx = [X0[i] - 300 * sc, ty], b = per[i] || [];
        if (i === 1 && sec.on) s += disRx(INC, tx, sc, b); else s += disRx(i === 1 ? yol : Y, tx, sc, b);
        if (bw) s += disRx(Y, [X0[i] - 300 * sc + (i - 1) * 6, ty - 20 + 108 * sc * 2 - 30 - 6], sc, [], true).replace('scale(' + sc + ' ' + (-sc) + ')', 'scale(' + sc + ' ' + (-sc) + ')');
        b.forEach(function (k) { if (BUL[k]) { var h = BUL[k][1]; yer[k] = [tx[0] + h[0] * sc, tx[1] + h[1] * sc, h[2] * sc]; } });
      }
      /* bulgu anahtarı eşlemesi: radyoloji modülü kendi adlarını kullanır */
      if (yer['kemik-kaybi']) yer.kemik = yer['kemik-kaybi'];
      if (per[1] && (per[1].indexOf('kemik') >= 0 || per[1].indexOf('kemik-kaybi') >= 0)) yer.kemik = [300, kretY, 70];
    }
    var h = vb.split(' ');
    return { vb: vb, yer: yer, svg: defs + s + '<rect width="' + h[2] + '" height="' + h[3] + '" rx="22" fill="url(#rx-vin)"/><rect width="' + h[2] + '" height="' + h[3] + '" rx="22" filter="url(#rx-gren)" fill="#fff"/>' };
  };
  DN.rx = { sahne: rxSahne };

  /* ======================= vakalar ======================= */
  var CSS = '' +
    '.vk-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.vk-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}' +
    '.vk-kart{position:relative;text-align:left;padding:16px;border-radius:18px;border:1.5px solid var(--line-2);background:#fff;display:flex;flex-direction:column;gap:8px;min-height:170px;transition:transform .2s var(--spring),box-shadow .2s,border-color .2s}' +
    '.vk-kart:hover{transform:translateY(-4px);border-color:var(--ink);box-shadow:5px 5px 0 var(--ink)}' +
    '.vk-kart .ust{display:flex;align-items:center;gap:8px}.vk-kart .no{display:inline-grid;place-items:center;min-width:38px;height:28px;padding:0 6px;border-radius:9px;background:var(--ink);color:#fff;font-family:"JetBrains Mono",monospace;font-size:13px}' +
    '.vk-kart h3{margin:0;font-size:17px}.vk-kart p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.4}.vk-kart .rozet{position:absolute;top:12px;right:12px}' +
    '.vk-kart .kb{margin-top:auto;font-size:12px;font-weight:700;color:var(--bad)}' +
    '.vk-adim{display:flex;gap:4px;margin:4px 0 16px;flex-wrap:wrap}.vk-adim span{flex:1 1 0;min-width:70px;padding:7px 4px;border-radius:10px;background:var(--line);text-align:center;font-size:11.5px;font-weight:700;color:var(--muted);transition:background .3s,color .3s}' +
    '.vk-adim span.on{background:var(--ink);color:#fff}.vk-adim span.bitti{background:var(--teal-s);color:var(--teal-d)}' +
    '.vk-g{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(300px,1fr);gap:18px;align-items:start}@media(max-width:980px){.vk-g{grid-template-columns:1fr}}' +
    '.vk-balon{position:relative;padding:14px 16px;border-radius:18px 18px 18px 4px;background:#fff;border:1.5px solid var(--ink);box-shadow:3px 3px 0 var(--ink);font-size:15px;line-height:1.5;margin-bottom:12px;animation:vin .35s var(--ease)}' +
    '.vk-balon.hekim{border-radius:18px 18px 4px 18px;background:var(--teal-s);margin-left:40px;box-shadow:3px 3px 0 var(--teal-d);border-color:var(--teal-d)}' +
    '.vk-sor{display:grid;gap:8px}.vk-sor button{text-align:left;padding:10px 12px;border-radius:12px;border:1.5px dashed var(--line-2);background:#fff;font-weight:600;font-size:14px}.vk-sor button:hover{border-color:var(--ink)}' +
    '.vk-test{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}@media(max-width:620px){.vk-test{grid-template-columns:1fr}}' +
    '.vk-test button{text-align:left;min-height:96px;padding:12px;border-radius:14px;border:1.5px solid var(--line-2);background:#fff;display:flex;flex-direction:column;gap:6px;transition:transform .2s var(--spring)}' +
    '.vk-test button:hover:not(:disabled){transform:translateY(-3px);border-color:var(--ink)}.vk-test button b{font-size:15px}.vk-test button small{color:var(--muted);font-size:13px;line-height:1.4}' +
    '.vk-test button.ok{border-color:var(--ok);background:var(--ok-s)}.vk-test button.orta{border-color:var(--warn);background:var(--warn-s)}.vk-test button.kotu{border-color:var(--bad);background:var(--bad-s)}' +
    '.vk-film{border-radius:20px;overflow:hidden;background:#0E1318;border:2px solid var(--ink);box-shadow:0 18px 30px -20px rgba(13,24,56,.8)}.vk-film svg{display:block;width:100%;height:auto}' +
    '.vk-film .yanal{animation:vk-yan 1.2s ease both}@keyframes vk-yan{from{opacity:0;filter:brightness(2.5)}}' +
    '.vk-hasta{display:flex;gap:14px;align-items:center;margin-bottom:12px}.vk-hasta svg{flex:none}' +
    /* prosedür */
    '.pr-sahne{border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#FFFFFF,#EAF4F2);border:1.5px solid var(--line-2)}.pr-sahne svg{display:block;width:100%;height:auto;max-height:560px}' +
    '.pr-adimlar{display:grid;gap:6px}.pr-adimlar button{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:9px 11px;border-radius:12px;border:1.5px solid var(--line);background:#fff;font-size:14px;font-weight:600;transition:border-color .2s,transform .2s var(--spring)}' +
    '.pr-adimlar button b{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--line);color:var(--ink2);font-family:"JetBrains Mono",monospace;font-size:12px}' +
    '.pr-adimlar button.on{border-color:var(--ink);box-shadow:3px 3px 0 var(--ink);transform:translateX(4px)}.pr-adimlar button.on b{background:var(--teal);color:#fff}.pr-adimlar button.gor b{background:var(--teal-s);color:var(--teal-d)}' +
    '.pr-cubuk{display:flex;align-items:center;gap:8px;margin-top:12px}.pr-cubuk .bar{flex:1}' +
    '@media (prefers-reduced-motion:no-preference){' +
    '.pr-yeni{animation:pr-gir .8s var(--ease) both}@keyframes pr-gir{from{opacity:0;transform:translateY(-16px)}}' +
    '.pr-don{transform-box:fill-box;transform-origin:50% 50%;animation:don .25s linear infinite}' +
    '.pr-titre{animation:pr-tit .12s linear infinite}@keyframes pr-tit{50%{transform:translate(1px,-1px)}}' +
    '.pr-damla{animation:pr-dam 1s linear infinite}@keyframes pr-dam{from{transform:translateY(-10px);opacity:0}30%{opacity:1}to{transform:translateY(40px);opacity:0}}' +
    '.pr-iner{animation:pr-in 2.4s var(--ease) both}@keyframes pr-in{from{transform:translateY(-130px)}}' +
    '.pr-cikar{animation:pr-cik 2.8s var(--ease) 1s both}@keyframes pr-cik{to{transform:translateY(-150px) rotate(-4deg)}}' +
    '.pr-sallan{transform-box:view-box;transform-origin:300px 300px;animation:pr-sal 1.2s ease-in-out infinite}@keyframes pr-sal{50%{transform:rotate(-3deg)}}' +
    '.pr-dolu{transform-box:fill-box;transform-origin:50% 0;animation:pr-dol 2.2s var(--ease) both}@keyframes pr-dol{from{transform:scaleY(0)}}' +
    '.pr-yukari{transform-box:fill-box;transform-origin:50% 100%;animation:pr-yuk 1.8s var(--ease) both}@keyframes pr-yuk{from{transform:scaleY(0)}}' +
    '.pr-isik{animation:pr-is 1s ease-in-out infinite}@keyframes pr-is{50%{opacity:.25}}' +
    '.pr-git{animation:pr-gi 1.8s ease-in-out infinite alternate}@keyframes pr-gi{to{transform:translateY(46px)}}' +
    '.pr-sol{animation:pr-so 1.4s var(--ease) both}@keyframes pr-so{to{transform:translateX(-46px)}}.pr-sag{animation:pr-sa 1.4s var(--ease) both}@keyframes pr-sa{to{transform:translateX(46px)}}' +
    '.pr-nabiz{transform-box:fill-box;transform-origin:50% 50%;animation:pr-nb 1.6s ease-out infinite}@keyframes pr-nb{from{transform:scale(.4);opacity:.9}to{transform:scale(2.2);opacity:0}}' +
    '.pr-dis{animation:pr-ds 1s var(--ease) both}@keyframes pr-ds{from{stroke-dashoffset:400}}' +
    '}';

  var ADIM = ['Şikâyet', 'Sorular', 'Muayene', 'Radyografi', 'Tanı', 'Tedavi', 'Sonuç'];
  var ADIM_AS = ['Şikâyet', 'Sorular', 'Muayene', 'Radyografi', 'Kırmızı bayrak', 'Tepsi', 'Sonuç'];
  var vaka = function (k) { return V.VAKA.filter(function (v) { return v.k === k; })[0]; };
  var yeniDurum = function (v) { return { v: v, a: 0, sor: {}, test: {}, rx: false, tani: null, tedavi: null, bayrak: null, tepsi: null, puan: null }; };

  var listeBoya = function () {
    var IL = C.ilerleme(), as = C.seviye() === 'as';
    return '<p class="sub" style="max-width:760px">' + (as ? 'Hasta koltuğa oturdu. Sen asistansın: şikâyeti dinle, testleri izle, acil durum işaretini yakala ve hekim için doğru tepsiyi hazırla.' : 'Her vakada önce dinle, sonra sor, test et, radyografiyi oku; tanı ve tedaviyi seç. Vakalar kurgusaldır.') + '</p>' +
      '<div class="vk-liste">' + V.VAKA.map(function (v) {
        var p = (IL.vaka || {})[v.k];
        return '<button type="button" class="vk-kart" data-vaka="' + v.k + '"><div class="ust"><span class="no">' + (v.dis || '—') + '</span><span class="k" style="margin:0">' + X(v.hasta) + '</span></div><h3>' + X(v.ad) + '</h3><p>“' + X(v.sikayet) + '”</p>' +
          (p != null ? '<span class="chip rozet' + (p >= 70 ? ' on' : '') + '">%' + Math.round(p) + '</span>' : '') + (v.kirmizi ? '<span class="kb">⚠ acil işaret içerebilir</span>' : '') + '</button>';
      }).join('') + '</div>';
  };
  var hastaSVG = function (v) {
    var yasl = /(\d+)/.exec(v.hasta), yas = yasl ? +yasl[1] : 30, cocuk = yas < 14, renk = ['#E3D8F4', '#DCEBFA', '#FFE7A3', '#D7F0E4'][v.k.length % 4];
    return '<svg viewBox="0 0 80 80" width="72" height="72" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="' + renk + '" stroke="#0D1838" stroke-width="2.4"/>' +
      '<circle cx="40" cy="' + (cocuk ? 36 : 32) + '" r="' + (cocuk ? 14 : 15) + '" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4"/>' + (yas > 50 ? '<path d="M27 26 q13 -14 26 0" stroke="#B9C0C6" stroke-width="5" fill="none"/>' : '<path d="M25 28 q15 -18 30 0 q-15 -6 -30 0" fill="#6B4A2E"/>') +
      '<circle cx="35" cy="' + (cocuk ? 36 : 32) + '" r="1.8" fill="#0D1838"/><circle cx="45" cy="' + (cocuk ? 36 : 32) + '" r="1.8" fill="#0D1838"/><path d="M35 ' + (cocuk ? 43 : 39) + ' q5 ' + (/ağrı|şiş|acı/i.test(v.sikayet) ? -3 : 3) + ' 10 0" stroke="#0D1838" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      (/şiş/i.test(v.sikayet) ? '<ellipse cx="' + (v.dis % 10 > 3 && Math.floor(v.dis / 10) % 2 === 0 ? 30 : 50) + '" cy="40" rx="6" ry="5" fill="#F2A3A6" opacity=".8"/>' : '') +
      '<path d="M14 72 c4 -14 14 -20 26 -20 s22 6 26 20" fill="#fff" stroke="#0D1838" stroke-width="2.4"/></svg>';
  };
  var vakaBoya = function () {
    var A = aktif, v = A.v, as = C.seviye() === 'as', ad = as ? ADIM_AS : ADIM;
    var h = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><button type="button" class="btn g s" data-vk-geri>← Vakalar</button><span class="k" style="margin:0">' + X(v.ad) + (v.dis ? ' · diş ' + v.dis : '') + '</span></div>' +
      '<div class="vk-adim">' + ad.map(function (a, i) { return '<span class="' + (i === A.a ? 'on' : i < A.a ? 'bitti' : '') + '">' + (i + 1) + ' · ' + a + '</span>'; }).join('') + '</div>';
    var sol = '', sag = '';
    var balonlar = '<div class="vk-hasta">' + hastaSVG(v) + '<div><b>' + X(v.hasta) + '</b><div class="sub" style="margin:0">' + (v.dis ? X(V.disAd(v.dis)) + ' bölgesi' : 'Yumuşak doku') + '</div></div></div><div class="vk-balon">“' + X(v.sikayet) + '”</div>';
    v.soru.forEach(function (q, i) { if (A.sor[i]) balonlar += '<div class="vk-balon hekim">' + X(q[0]) + '</div><div class="vk-balon">' + X(q[1]) + '</div>'; });
    if (A.a <= 1) {
      sol = '<div class="card">' + balonlar + '</div>';
      var kalan = v.soru.filter(function (q, i) { return !A.sor[i]; }).length;
      sag = '<div class="card"><h3>' + (A.a === 0 ? 'Hastayı dinle' : 'Sor') + '</h3><p class="sub">' + (A.a === 0 ? 'Şikâyeti okudun. Ağrının karakterini anlamak için soru sor.' : 'Soruya dokun; cevap sohbete düşer. En az iki soru sor.') + '</p>' +
        '<div class="vk-sor">' + v.soru.map(function (q, i) { return A.sor[i] ? '' : '<button type="button" data-sor="' + i + '">❓ ' + X(q[0]) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="btn t" style="margin-top:12px" data-ileri' + (Object.keys(A.sor).length >= 2 || kalan === 0 ? '' : ' disabled') + '>Muayeneye geç →</button></div>';
    } else if (A.a === 2) {
      sol = '<div class="card"><h3>Klinik testler</h3><p class="sub">Teste dokun, sonucu gör. Yeşil normal, sarı şüpheli, kırmızı belirgin bulgu.</p><div class="vk-test">' + v.test.map(function (t, i) { var g = A.test[i]; return '<button type="button" data-test="' + i + '"' + (g ? ' class="' + t[2] + '" disabled' : '') + '><b>' + X(t[0]) + '</b><small>' + (g ? X(t[1]) : 'dokun ve uygula') + '</small></button>'; }).join('') + '</div></div>';
      sag = '<div class="card">' + balonlar.replace(/<div class="vk-balon hekim">[\s\S]*$/, '') + '<p class="sub">' + (as ? 'Asistan testleri hekimle birlikte izler: soğuk test için pamuk ve sprey, perküsyon için ayna sapı hazırdır.' : 'Pulpanın durumunu soğuk testi, kök ucu çevresini perküsyon ve palpasyon anlatır.') + '</p><button type="button" class="btn t" data-ileri' + (Object.keys(A.test).length >= v.test.length ? '' : ' disabled') + '>' + (v.rx.tur === 'yok' ? 'Değerlendirmeye geç →' : 'Radyografiye geç →') + '</button></div>';
    } else if (A.a === 3) {
      if (v.rx.tur === 'yok') { sol = '<div class="card"><h3>Radyografi</h3><p class="sub">' + X(v.rx.d) + '</p></div>'; }
      else {
        var r = rxSahne(v.rx.tur, v.rx.bulgu, { on: v.dis % 10 <= 3 && v.dis > 0 });
        sol = '<div class="card"><span class="k">' + X(v.rx.tur) + ' radyografi · eğitim çizimi</span><div class="vk-film"><svg viewBox="' + r.vb + '" class="yanal" role="img" aria-label="' + X(v.rx.d) + '">' + r.svg + (A.rx ? Object.keys(r.yer).filter(function (k) { return v.rx.bulgu.indexOf(k) >= 0; }).map(function (k) { var y = r.yer[k]; return '<circle cx="' + y[0].toFixed(0) + '" cy="' + y[1].toFixed(0) + '" r="' + (y[2] + 8).toFixed(0) + '" fill="none" stroke="#F7C948" stroke-width="3" stroke-dasharray="7 5"/>'; }).join('') : '') + '</svg></div></div>';
      }
      sag = '<div class="card"><h3>Ne görüyorsun?</h3>' + (A.rx ? '<p>' + X(v.rx.d) + '</p>' : '<p class="sub">Önce filme kendin bak: koyu (radyolüsent) alanlar doku kaybı, parlak (radyoopak) alanlar yoğun yapı ya da dolgudur.</p><button type="button" class="btn g" data-rx-ac>Raporu göster</button>') +
        '<button type="button" class="btn t" style="margin-top:12px" data-ileri' + (A.rx || v.rx.tur === 'yok' ? '' : ' disabled') + '>' + (as ? 'Değerlendir →' : 'Tanıya geç →') + '</button></div>';
    } else if (A.a === 4 || A.a === 5) {
      var tani = A.a === 4;
      if (as) {
        sol = '<div class="card"><div class="vk-balon hekim"><b>Hekim:</b> Tanım: ' + X(v.tani.filter(function (t) { return t[1]; })[0][0].toLocaleLowerCase('tr')) + '.' + (tani ? '' : ' Plan: ' + X(v.tedavi.filter(function (t) { return t[1]; })[0][0].toLocaleLowerCase('tr')) + '.') + '</div>' + C.mineDer(tani ? 'Bu hastada hekime hemen söylenmesi ya da acil yönlendirme gerektiren bir işaret var mı?' : 'Hekimin planına göre hangi tepsiyi hazırlarsın?', { salla: false }) + '</div>';
        if (tani) {
          var sec = [['evet', 'Evet: acil işaret var, hekime hemen bildiririm'], ['hayir', 'Hayır: rutin akış, tedaviye hazırlanırım']];
          sag = '<div class="card"><h3>Kırmızı bayrak</h3><div class="opts">' + sec.map(function (s, i) { var cl = ''; if (A.bayrak != null) { var dg = (v.kirmizi ? 'evet' : 'hayir'); cl = s[0] === dg ? ' dogru' : s[0] === A.bayrak ? ' yanlis' : ''; } return '<button type="button" class="opt' + cl + '" data-bayrak="' + s[0] + '"' + (A.bayrak != null ? ' disabled' : '') + '><b>' + C.harf(i) + '</b>' + X(s[1]) + '</button>'; }).join('') + '</div>' +
            (A.bayrak != null ? '<div class="alt' + (v.kirmizi ? ' kirmizi' : '') + '" style="margin-top:12px">' + X(v.kirmizi || 'Bu vakada acil yönlendirme gerektiren bir işaret yok; yine de anamnez her seansta güncellenir.') + '</div><button type="button" class="btn t" style="margin-top:12px" data-ileri>Tepsiye geç →</button>' : '') + '</div>';
        } else {
          var tl = V.TEPSI.map(function (t) { return [t.k, t.ad]; }).concat([['yok', 'Tepsi yok: hasta uzmana yönlendiriliyor']]), dog = v.asistan || 'yok';
          sag = '<div class="card"><h3>Tepsi seç</h3><div class="opts">' + tl.map(function (t, i) { var cl = A.tepsi != null ? (t[0] === dog ? ' dogru' : t[0] === A.tepsi ? ' yanlis' : '') : ''; return '<button type="button" class="opt' + cl + '" data-tepsi-sec="' + t[0] + '"' + (A.tepsi != null ? ' disabled' : '') + '><b>' + C.harf(i) + '</b>' + X(t[1]) + '</button>'; }).join('') + '</div>' + (A.tepsi != null ? '<button type="button" class="btn t" style="margin-top:12px" data-ileri>Sonucu gör →</button>' : '') + '</div>';
        }
      } else {
        var L = tani ? v.tani : v.tedavi, secilen = tani ? A.tani : A.tedavi;
        if (!A['sira' + A.a]) A['sira' + A.a] = C.shuffle(L.map(function (x, i) { return i; }));
        sol = '<div class="card"><h3>' + (tani ? 'Bulguların özeti' : 'Tanın: ' + X(v.tani[A.tani][0])) + '</h3><ul class="sub" style="padding-left:18px">' + v.test.map(function (t) { return '<li><b>' + X(t[0]) + ':</b> ' + X(t[1]) + '</li>'; }).join('') + (v.rx.tur !== 'yok' ? '<li><b>Radyografi:</b> ' + X(v.rx.d) + '</li>' : '') + '</ul></div>';
        sag = '<div class="card"><h3>' + (tani ? 'Tanın ne?' : 'Tedavi planın?') + '</h3><div class="opts">' + A['sira' + A.a].map(function (j, i) { var cl = secilen != null ? (L[j][1] ? ' dogru' : j === secilen ? ' yanlis' : '') : ''; return '<button type="button" class="opt' + cl + '" data-sec="' + j + '"' + (secilen != null ? ' disabled' : '') + '><b>' + C.harf(i) + '</b>' + X(L[j][0]) + '</button>'; }).join('') + '</div>' +
          (secilen != null ? '<button type="button" class="btn t" style="margin-top:12px" data-ileri>' + (tani ? 'Tedaviye geç →' : 'Sonucu gör →') + '</button>' : '') + '</div>';
      }
    } else {
      sol = '<div class="card">' + A.karne + '</div>';
      sag = '<div class="card"><h3>Neden?</h3><p>' + X(v.neden) + '</p>' + (v.kirmizi ? '<div class="alt kirmizi">' + X(v.kirmizi) + '</div>' : '') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' + (UC3[v.k] ? '<button type="button" class="btn t s" data-uc3="' + v.k + '">🦷 Tedaviyi 3B\'de uygula' + (UC3[v.k].fdi !== v.dis ? ' (alt azıda)' : '') + '</button>' : '') + (v.asistan ? '<button type="button" class="btn g s" data-tepsi-git="' + v.asistan + '">Bu işlemin tepsisini hazırla</button>' : '') + (PRK[v.k] ? '<button type="button" class="btn g s" data-prosedur-git="' + PRK[v.k] + '">İşlemi canlandırmada izle</button>' : '') +
        '<button type="button" class="btn t s" data-vk-geri>Başka vaka</button></div></div>';
    }
    return h + '<div class="vk-g"><div>' + sol + '</div><div>' + sag + '</div></div>';
  };
  /* vaka → 3B tedavi (dn-tedavi.js): yalnız modelde olan alt birinci molarlar */
  var UC3 = { reversibl: { p: 'dolgu', fdi: 46, curuk: 'okluzal-distal', derin: 0.75 }, irreversibl: { p: 'kanal', fdi: 46, curuk: 'okluzal-distal', derin: 1, pulpaya: true }, apse: { p: 'kanal', fdi: 36, curuk: 'okluzal', derin: 1, pulpaya: true }, fissur: { p: 'dolgu', fdi: 36, curuk: 'okluzal', derin: 0.25 } };
  var PRK = { reversibl: 'kompozit', irreversibl: 'kanal', apse: 'kanal', travma: 'kompozit', perikoronit: 'cekim' };
  var bitir = function () {
    var A = aktif, v = A.v, as = C.seviye() === 'as', soru = Object.keys(A.sor).length, items, pct;
    if (as) {
      var bOk = A.bayrak === (v.kirmizi ? 'evet' : 'hayir'), tOk = A.tepsi === (v.asistan || 'yok');
      pct = (bOk ? 45 : 0) + (tOk ? 45 : 0) + (soru >= 3 ? 10 : 5);
      items = [[bOk, 'Kırmızı bayrak kararı'], [tOk, 'Doğru tepsi: ' + X(v.asistan ? V.TEPSI.filter(function (t) { return t.k === v.asistan; })[0].ad : 'yönlendirme')], [soru >= 3, soru + ' soru soruldu']];
    } else {
      var tn = !!v.tani[A.tani][1], td = !!v.tedavi[A.tedavi][1];
      pct = (tn ? 50 : 0) + (td ? 40 : 0) + (soru >= 3 ? 10 : 5);
      items = [[tn, 'Tanı: ' + X(v.tani[A.tani][0])], [td, 'Tedavi: ' + X(v.tedavi[A.tedavi][0])], [soru >= 3, soru + '/' + v.soru.length + ' soru soruldu']];
    }
    A.karne = C.karne(pct, v.ad, items, as ? 'Asistan tanı koymaz; ama acil işareti yakalamak ve doğru hazırlık hastanın güvenliğini doğrudan etkiler.' : 'Tanıyı tek bulgu değil, bulguların birlikteliği koydurur: ağrının karakteri + testler + radyografi.');
    C.kaydet('vaka', v.k, pct);
  };

  /* ======================= prosedür sahneleri ======================= */
  var pr = function () { return V.PROSEDUR.filter(function (p) { return p.k === P.k; })[0]; };
  var kemikDis = function (disVar, ekGum) {
    return '<path d="M90 258 C150 252 186 254 204 262 L396 262 C414 254 450 252 510 258 V530 H90 Z" fill="url(#an-trab2)" stroke="#BCA985" stroke-width="2"/>' +
      (disVar ? '' : '') + (ekGum || '');
  };
  var DEFS = '<defs><pattern id="an-trab2" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#E9DFCB"/><circle cx="6" cy="6" r="3.2" fill="#D9CBAF"/><circle cx="16" cy="15" r="4" fill="#DCCFB5"/><circle cx="17" cy="4" r="1.8" fill="#D2C3A6"/></pattern>' +
    '<pattern id="pr-vida" width="44" height="12" patternUnits="userSpaceOnUse"><rect width="44" height="12" fill="#AEB8C2"/><path d="M0 12 L44 0" stroke="#6E7A86" stroke-width="3"/></pattern>' +
    '<pattern id="pr-gaz" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><path d="M0 5h10M5 0v10" stroke="#E2E8EC" stroke-width="1.4"/></pattern>' +
    '<linearGradient id="pr-isin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7AA7F0" stop-opacity=".85"/><stop offset="1" stop-color="#7AA7F0" stop-opacity="0"/></linearGradient></defs>';
  var GUM = '<path d="M90 262 V240 C140 234 176 226 198 216 C203 224 204 240 205 262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/><path d="M510 262 V240 C460 234 424 226 402 216 C397 224 396 240 395 262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/>';
  var GUM_DUZ = '<path d="M90 262 V236 C200 228 400 228 510 236 V262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/>';
  var disCiz = function (o) {
    o = o || {};
    return '<g' + (o.cl ? ' class="' + o.cl + '"' : '') + '><path d="' + Y.BODY + '" fill="none" stroke="#C9A3D8" stroke-width="10" opacity="' + (o.pdl == null ? 1 : o.pdl) + '"/><path d="' + Y.BODY + '" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="' + Y.PULPA + '" fill="' + (o.pulpa || '#E4676B') + '" stroke="' + (o.pulpaS || '#8E2A2E') + '" stroke-width="2"/>' +
      (o.kuron ? '<path d="' + Y.MINE + '" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4"/><path d="M196 236 C186 190 186 128 208 100 Q222 86 236 100 L300 124 L364 98 Q378 84 392 98 C414 128 414 190 404 236 Z" fill="#D7DEE5" stroke="#0D1838" stroke-width="2.4"/><path d="M214 116 C210 150 210 180 214 210" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>' : '<path d="' + Y.MINE + '" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/>') +
      (o.ek || '') + '</g>';
  };
  var KAV = 'M214 116 L268 134 L270 184 L246 194 L199 194 C197 168 202 136 214 116 Z';
  var GIR = 'M262 128 L300 140 L338 128 L346 196 L254 196 Z';
  var alet = {
    frez: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-14" y="-150" width="28" height="90" rx="10" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4"/><rect x="-5" y="-60" width="10" height="40" fill="#8796A6" stroke="#0D1838" stroke-width="2"/><g class="pr-don"><ellipse cx="0" cy="-12" rx="9" ry="12" fill="#F7C948" stroke="#0D1838" stroke-width="2"/><path d="M-7 -16 l14 6 M-7 -8 l14 6" stroke="#B9821F" stroke-width="2"/></g></g>'; },
    ege: function (sag, boy) { var p = sag ? [[330, 120], [338, 200], [348, 268], [362, 360], [374, 446]] : [[270, 120], [262, 200], [252, 268], [238, 360], [226, 446]], n = boy || 5; return '<g><path d="M' + p[0][0] + ' ' + (p[0][1] - 60) + ' L' + p[0][0] + ' ' + p[0][1] + '" stroke="#F7C948" stroke-width="12" stroke-linecap="round"/><path d="M' + p.slice(0, n).map(function (q) { return q.join(' '); }).join(' L') + '" stroke="#6E7A86" stroke-width="4" stroke-dasharray="3 2" fill="none" stroke-linejoin="round"/></g>'; },
    igne: function (x, y, rot) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><rect x="-70" y="-9" width="58" height="18" rx="5" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.2"/><rect x="-58" y="-5" width="30" height="10" fill="#CFE3F7"/><path d="M-12 0 H40" stroke="#0D1838" stroke-width="2"/><path d="M-90 -9 v18" stroke="#0D1838" stroke-width="4"/></g>'; }
  };
  /* her işlem için adım → SVG içeriği (önceki adımların kalıcı sonucu + bu adımın canlandırması) */
  var SAHNE = {
    kompozit: function (i) {
      var kav = i >= 1, mat = i >= 2 && i <= 4, dolu = i >= 4, s = kemikDis(true) + GUM;
      var ek = '';
      if (kav && !dolu) ek += '<path d="' + KAV + '" fill="#F7F1E4" stroke="#B49B6E" stroke-width="2" class="' + (i === 1 ? 'pr-yeni' : '') + '"/>';
      if (i === 3) ek += '<path d="' + KAV + '" fill="#4F8FE8" opacity=".55" class="pr-yeni"/><g class="pr-isik"><circle cx="228" cy="150" r="3" fill="#fff"/><circle cx="246" cy="172" r="2.4" fill="#fff"/><circle cx="214" cy="178" r="2" fill="#fff"/></g>';
      if (dolu) ek += '<path d="' + KAV + '" fill="#FBF6EA" stroke="' + (i === 5 ? '#0D1838' : '#C9B79C') + '" stroke-width="2"' + (i === 4 ? ' class="pr-yukari"' : '') + '/>' + (i === 4 ? '<path d="M200 180 H262 M201 160 H266 M206 140 H262" stroke="#E6D9BF" stroke-width="1.6"/>' : '');
      if (i === 5) ek += '<path d="M232 120 l8 4 M310 128 l10 -2" stroke="#D2363E" stroke-width="5" stroke-linecap="round" class="pr-yeni"/><path d="M226 128 C222 150 222 170 224 186" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" class="pr-isik"/>';
      s += disCiz({ ek: ek });
      if (i === 0) s += '<g class="pr-yeni"><path d="M86 200 Q150 186 198 208 L198 230 Q150 214 86 228 Z M514 200 Q450 186 402 208 L402 230 Q450 214 514 228 Z" fill="#7FC796" opacity=".85" stroke="#2E7A4B" stroke-width="2"/><path d="M188 224 Q300 198 412 224" stroke="#8796A6" stroke-width="7" fill="none"/><path d="M188 224 q-10 -20 6 -30 M412 224 q10 -20 -6 -30" stroke="#8796A6" stroke-width="5" fill="none"/></g>';
      if (i === 1) s += '<g class="pr-titre">' + alet.frez(236, 150) + '</g>';
      if (mat) s += '<g class="' + (i === 2 ? 'pr-yeni' : '') + '"><path d="M186 100 L194 100 L196 238 L188 238 Z" fill="#C9D3DC" stroke="#6E7A86" stroke-width="1.6"/><path d="M164 252 L204 238 L204 256 Z" fill="#F7C948" stroke="#0D1838" stroke-width="2"/></g>';
      if (i === 4) s += '<g><path d="M230 0 L250 40 L232 46 L212 6 Z" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/><path d="M222 46 L250 40 L272 180 L196 180 Z" fill="url(#pr-isin)" class="pr-isik"/></g>';
      return s;
    },
    kanal: function (i) {
      var s = kemikDis(true) + GUM, acik = i >= 1 && i < 6, temiz = i >= 3, dolu = i >= 5;
      var pulpa = dolu ? '#F2A07B' : temiz ? '#FBE9E6' : '#E4676B', ek = '';
      if (acik) ek += '<path d="' + GIR + '" fill="' + (dolu ? '#F2A07B' : temiz ? '#FBE9E6' : '#3B2F35') + '" stroke="#8E2A2E" stroke-width="1.6"' + (i === 1 ? ' class="pr-yeni"' : '') + '/>';
      if (i === 6) ek += '<path d="' + GIR + '" fill="#F2A07B"/>';
      if (i === 4) ek += '<g class="pr-yeni"><path d="M270 130 L262 200 L252 268 L238 360 L228 444 M330 130 L338 200 L348 268 L362 360 L372 444" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M270 130 L262 200 L252 268 L238 360 L228 444 M330 130 L338 200 L348 268 L362 360 L372 444" stroke="#DCE4EA" stroke-width="2" fill="none"/></g>';
      s += disCiz({ pulpa: pulpa, pulpaS: dolu ? '#B4562E' : '#8E2A2E', kuron: i === 6, ek: ek + (dolu && i === 5 ? '<path d="' + Y.PULPA + '" fill="#F2A07B" class="pr-dolu"/>' : '') });
      if (i === 0) s += '<g class="pr-yeni">' + alet.igne(170, 236, -24) + '</g><circle cx="200" cy="250" r="12" fill="#7AA7F0" opacity=".5" class="pr-nabiz"/><g class="pr-yeni"><path d="M86 200 Q150 186 198 208 L198 230 Q150 214 86 228 Z M514 200 Q450 186 402 208 L402 230 Q450 214 514 228 Z" fill="#7FC796" opacity=".85"/></g>';
      if (i >= 1 && i <= 5) s += '<path d="M86 200 Q150 186 198 208 L198 230 Q150 214 86 228 Z M514 200 Q450 186 402 208 L402 230 Q450 214 514 228 Z" fill="#7FC796" opacity=".85"/>';
      if (i === 1) s += '<g class="pr-titre">' + alet.frez(300, 140) + '</g>';
      if (i === 2) s += '<g class="pr-yeni">' + alet.ege(false) + '</g><g class="pr-yeni"><rect x="420" y="80" width="90" height="70" rx="10" fill="#EEF2F5" stroke="#0D1838" stroke-width="2.4"/><rect x="430" y="92" width="70" height="30" rx="4" fill="#0D1838"/><text x="465" y="113" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="13" fill="#2FD07A">0.0 APX</text><path d="M440 132 h50" stroke="#2FD07A" stroke-width="6" class="pr-dis" stroke-dasharray="50"/><path d="M420 120 C380 120 340 170 300 220" stroke="#E8735A" stroke-width="2" fill="none"/></g>';
      if (i === 3) s += '<g class="pr-git">' + alet.ege(true, 4) + '</g><g fill="#4F8FE8"><circle cx="262" cy="120" r="5" class="pr-damla"/><circle cx="272" cy="110" r="4" class="pr-damla" style="animation-delay:.4s"/><circle cx="254" cy="126" r="3.6" class="pr-damla" style="animation-delay:.7s"/></g>';
      if (i === 6) s += '<path d="M196 236 C186 190 186 128 208 100" stroke="#fff" stroke-width="0"/>';
      return s;
    },
    cekim: function (i) {
      var s = '<path d="M90 258 C150 252 186 254 204 262 L396 262 C414 254 450 252 510 258 V530 H90 Z M206 262 C200 330 204 400 210 458 Q218 470 228 460 C244 390 260 330 300 302 C340 330 356 390 372 460 Q382 472 390 458 C396 400 400 330 394 262 Z" fill="url(#an-trab2)" fill-rule="evenodd" stroke="#BCA985" stroke-width="2"/>';
      var bos = i >= 4;
      if (!bos) s += '<path d="M206 262 C200 330 204 400 210 458 Q218 470 228 460 C244 390 260 330 300 302 C340 330 356 390 372 460 Q382 472 390 458 C396 400 400 330 394 262 Z" fill="#C98A8C"/>';
      if (bos) s += '<path d="M206 262 C200 330 204 400 210 458 Q218 470 228 460 C244 390 260 330 300 302 C340 330 356 390 372 460 Q382 472 390 458 C396 400 400 330 394 262 Z" fill="#9C2F35" opacity=".8" class="pr-yeni"/>';
      s += i === 1 ? GUM.replace(/C203 224 204 240 205 262/, 'C196 228 190 246 188 262').replace(/C397 224 396 240 395 262/, 'C404 228 410 246 412 262') : GUM;
      if (!bos) s += '<g class="' + (i === 2 ? 'pr-sallan' : i === 3 ? 'pr-cikar' : '') + '">' + disCiz({ pdl: i >= 2 ? .4 : 1 }) + (i === 3 ? '<g><path d="M150 40 C170 110 190 150 196 200" stroke="#8796A6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M450 40 C430 110 410 150 404 200" stroke="#8796A6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M196 200 l8 26 M404 200 l-8 26" stroke="#0D1838" stroke-width="6" stroke-linecap="round"/></g>' : '') + '</g>';
      if (i === 0) s += '<g class="pr-yeni">' + alet.igne(170, 246, -20) + '</g><circle cx="204" cy="258" r="12" fill="#7AA7F0" opacity=".5" class="pr-nabiz"/>';
      if (i === 1) s += '<g class="pr-yeni"><path d="M120 120 L188 232" stroke="#8796A6" stroke-width="6" stroke-linecap="round"/><path d="M188 232 l6 14" stroke="#0D1838" stroke-width="3"/></g>';
      if (i === 2) s += '<g class="pr-yeni"><rect x="110" y="200" width="70" height="24" rx="12" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4" transform="rotate(38 145 212)"/><path d="M168 236 L204 276" stroke="#8796A6" stroke-width="7" stroke-linecap="round"/></g>';
      if (i === 4) s += '<g class="pr-yeni"><path d="M300 60 L300 250" stroke="#8796A6" stroke-width="5"/><path d="M300 250 q12 6 6 22 q-14 -4 -6 -22" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/></g>';
      if (i === 5) s += '<g class="pr-yeni"><rect x="196" y="188" width="208" height="78" rx="14" fill="url(#pr-gaz)" stroke="#0D1838" stroke-width="2.4"/><path d="M200 196 q100 -24 200 0" stroke="#F2A3A6" stroke-width="3" fill="none" opacity=".7"/></g>';
      return s;
    },
    implant: function (i) {
      var s = kemikDis(false), delik = i >= 2, vida = i >= 3, iyi = i >= 4;
      if (i >= 4) s += '<g class="' + (i === 4 ? 'pr-yeni' : '') + '" fill="#CDBB96">' + [[262, 300], [338, 320], [258, 360], [342, 380], [266, 410], [334, 270], [262, 280]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6"/>'; }).join('') + '</g>';
      s += '<path d="M120 488 C220 476 380 476 480 488" stroke="#E2B53E" stroke-width="16" fill="none" stroke-linecap="round" opacity=".8"/><path d="M120 488 C220 476 380 476 480 488" stroke="#9B7A1C" stroke-width="2" fill="none" stroke-dasharray="6 6"/><text x="490" y="474" font-family="JetBrains Mono,monospace" font-size="11" fill="#8A6200" text-anchor="end">alt alveolar kanal</text>';
      if (delik && !vida) s += '<rect x="278" y="258" width="44" height="172" rx="10" fill="#3B2F35" class="pr-dolu"/>';
      if (vida) s += '<g class="' + (i === 3 ? 'pr-iner' : '') + '"><path d="M280 262 H320 V412 Q320 432 300 434 Q280 432 280 412 Z" fill="url(#pr-vida)" stroke="#0D1838" stroke-width="2.4"/><rect x="282" y="248" width="36" height="16" rx="3" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/></g>';
      if (i === 5) s += '<g class="pr-yeni"><path d="M288 248 L284 214 L316 214 L312 248 Z" fill="#AEB8C2" stroke="#0D1838" stroke-width="2.2"/><path d="M226 214 C214 180 220 140 240 126 L300 140 L360 126 C380 140 386 180 374 214 C350 224 250 224 226 214 Z" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4"/><path d="M240 140 C236 160 236 180 238 200" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>';
      if (i === 1 || i === 2 || i === 3) s += '<g class="' + (i === 1 ? 'pr-sol' : '') + '" style="' + (i > 1 ? 'transform:translateX(-46px)' : '') + '"><path d="M90 262 V236 C200 228 280 228 300 230 V262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/></g><g class="' + (i === 1 ? 'pr-sag' : '') + '" style="' + (i > 1 ? 'transform:translateX(46px)' : '') + '"><path d="M300 230 C320 228 400 228 510 236 V262 H300 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/></g>';
      else s += i === 5 ? GUM_DUZ.replace('M90 262 V236 C200 228 400 228 510 236 V262 Z', 'M90 262 V236 C200 228 270 228 280 232 L280 262 Z M320 232 C330 228 400 228 510 236 V262 H320 Z') : GUM_DUZ;
      if (i === 0) s += '<g class="pr-yeni"><path d="M300 236 V430" stroke="#2E64B8" stroke-width="2.4" stroke-dasharray="8 6"/><rect x="278" y="262" width="44" height="168" rx="10" fill="none" stroke="#2E64B8" stroke-width="2.4" stroke-dasharray="8 6"/><path d="M350 430 V474" stroke="#D2363E" stroke-width="2.4"/><path d="M344 436 l6 -8 l6 8 M344 468 l6 8 l6 -8" stroke="#D2363E" stroke-width="2.4" fill="none"/><text x="362" y="458" font-family="JetBrains Mono,monospace" font-size="12" fill="#D2363E">güvenlik payı</text></g><g class="pr-isik" stroke="#2E64B8" stroke-width="1" opacity=".5">' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<path d="M' + (120 + k * 72) + ' 80 V520"/>'; }).join('') + '</g>';
      if (i === 2) s += '<g class="pr-iner"><rect x="286" y="110" width="28" height="110" rx="8" fill="#C9D3DC" stroke="#0D1838" stroke-width="2.4"/><rect x="292" y="220" width="16" height="70" fill="#8796A6" stroke="#0D1838" stroke-width="2" class="pr-titre"/></g><g fill="#4F8FE8"><circle cx="330" cy="200" r="5" class="pr-damla"/><circle cx="270" cy="190" r="4" class="pr-damla" style="animation-delay:.5s"/></g>';
      if (i === 4) s += '<text x="300" y="100" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="30" fill="#0F6E66" class="pr-yeni">birkaç ay</text><text x="300" y="124" text-anchor="middle" font-family="Caveat,cursive" font-size="20" fill="#3D4866">kemik implanta kaynaşıyor</text>';
      return s;
    }
  };
  var sahneSVG = function () { return '<svg viewBox="80 0 440 540" role="img" aria-label="' + X(pr().ad + ': ' + pr().adim[P.i][1]) + '">' + DEFS + SAHNE[P.k](P.i) + '</svg>'; };
  var prBoya = function () {
    var p = pr(), a = p.adim[P.i], gor = P.gor[P.k] || {};
    return '<div class="vk-g"><div class="card"><div class="k">' + X(p.ad) + ' · adım ' + (P.i + 1) + '/' + p.adim.length + '</div>' +
      '<div class="seg" style="margin:8px 0 12px">' + V.PROSEDUR.map(function (x) { return '<button type="button" class="chip" data-pr="' + x.k + '" aria-pressed="' + (x.k === P.k) + '">' + X(x.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="pr-sahne" data-pr-sahne>' + sahneSVG() + '</div>' +
      '<div class="pr-cubuk"><button type="button" class="btn g s" data-pr-git="-1" aria-label="Önceki adım"' + (P.i ? '' : ' disabled') + '>←</button><button type="button" class="btn t s" data-pr-oto>' + (P.oto ? '❚❚ Durdur' : '▶ Oynat') + '</button><button type="button" class="btn g s" data-pr-git="1" aria-label="Sonraki adım"' + (P.i < p.adim.length - 1 ? '' : ' disabled') + '>→</button><div class="bar"><i style="width:' + ((P.i + 1) / p.adim.length * 100) + '%"></i></div></div></div>' +
      '<div class="card"><h2 style="margin-top:0">' + (P.i + 1) + ' · ' + X(a[1]) + '</h2><p>' + X(a[2]) + '</p>' +
      '<div class="pr-adimlar" style="margin-top:12px">' + p.adim.map(function (x, j) { return '<button type="button" class="' + (j === P.i ? 'on' : gor[j] ? 'gor' : '') + '" data-pr-adim="' + j + '"><b>' + (j + 1) + '</b>' + X(x[1]) + '</button>'; }).join('') + '</div>' +
      (P.k !== 'implant' ? '<button type="button" class="btn g s" style="margin-top:12px" data-tepsi-git="' + P.k + '">Bu işlemin tepsisini hazırla →</button>' : '<p class="alt" style="margin-top:12px">' + (C.seviye() === 'as' ? 'Asistan implantta steril alanı korur, motorun soğutma suyunu ve aspirasyonu yönetir, implant paketini hekime steril olarak açar.' : 'İmplant cerrahisinde sinir ve sinüs komşuluğu planlamanın merkezindedir; kemik ısınmasını önlemek için bol soğutma yapılır.') + '</p>') + '</div></div>';
  };
  var prGit = function (i) {
    var p = pr(); P.i = Math.max(0, Math.min(p.adim.length - 1, i));
    (P.gor[P.k] = P.gor[P.k] || {})[P.i] = 1;
    var n = Object.keys(P.gor[P.k]).length; C.kaydet('vaka', 'p-' + P.k, n / p.adim.length * 100);
    boya(); DN.bridgeSend();
  };
  var otoDur = function () { if (P.oto) { clearInterval(P.oto); P.oto = null; } };

  /* ======================= çatı ======================= */
  var boya = function () {
    var h = '<div class="vk-alt seg"><button type="button" class="chip" data-vk-alt="vakalar" aria-pressed="' + (alt === 'vakalar') + '">Vakalar (' + V.VAKA.length + ')</button><button type="button" class="chip" data-vk-alt="prosedur" aria-pressed="' + (alt === 'prosedur') + '">Prosedür canlandırmaları</button></div>';
    h += alt === 'prosedur' ? prBoya() : aktif ? vakaBoya() : listeBoya();
    el.querySelector('[data-vk]').innerHTML = h;
  };
  var ac = function (k) { var v = vaka(k); if (!v) return; otoDur(); alt = 'vakalar'; aktif = yeniDurum(v); if (el) boya(); };
  var tikla = function (e) {
    var t = e.target, a;
    if ((a = t.closest('[data-vk-alt]'))) { otoDur(); alt = a.getAttribute('data-vk-alt'); boya(); DN.bridgeSend(); return; }
    if ((a = t.closest('[data-vaka]'))) { ac(a.getAttribute('data-vaka')); DN.bridgeSend(); return; }
    if (t.closest('[data-vk-geri]')) { aktif = null; boya(); DN.bridgeSend(); return; }
    var A = aktif;
    if ((a = t.closest('[data-sor]'))) { A.sor[+a.getAttribute('data-sor')] = 1; if (A.a === 0) A.a = 1; boya(); return; }
    if ((a = t.closest('[data-test]'))) { A.test[+a.getAttribute('data-test')] = 1; boya(); return; }
    if (t.closest('[data-rx-ac]')) { A.rx = true; boya(); return; }
    if ((a = t.closest('[data-sec]'))) { if (A.a === 4) A.tani = +a.getAttribute('data-sec'); else A.tedavi = +a.getAttribute('data-sec'); boya(); return; }
    if ((a = t.closest('[data-bayrak]'))) { A.bayrak = a.getAttribute('data-bayrak'); boya(); return; }
    if ((a = t.closest('[data-tepsi-sec]'))) { A.tepsi = a.getAttribute('data-tepsi-sec'); boya(); return; }
    if (t.closest('[data-ileri]')) {
      if (A.a === 0) A.a = 1;
      A.a++; if (A.a === 6) bitir();
      boya(); if (!C.RM) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); DN.bridgeSend(); return;
    }
    if ((a = t.closest('[data-uc3]'))) { var cfg = Object.assign({ sikayet: aktif ? aktif.v.sikayet : '', ad: aktif ? aktif.v.hasta.split(',')[0] : '' }, UC3[a.getAttribute('data-uc3')]); C.setTab('tedavi'); if (DN.st.tedavi && DN.st.tedavi.baslat) DN.st.tedavi.baslat(cfg); return; }
    if ((a = t.closest('[data-tepsi-git]'))) { var k = a.getAttribute('data-tepsi-git'); C.setTab('asistan:tepsi'); if (DN.st.asistan.tepsiAc) DN.st.asistan.tepsiAc(k); return; }
    if ((a = t.closest('[data-prosedur-git]'))) { alt = 'prosedur'; P.k = a.getAttribute('data-prosedur-git'); prGit(0); return; }
    if ((a = t.closest('[data-pr]'))) { otoDur(); P.k = a.getAttribute('data-pr'); prGit(0); return; }
    if ((a = t.closest('[data-pr-adim]'))) { otoDur(); prGit(+a.getAttribute('data-pr-adim')); return; }
    if ((a = t.closest('[data-pr-git]'))) { otoDur(); prGit(P.i + +a.getAttribute('data-pr-git')); return; }
    if (t.closest('[data-pr-oto]')) {
      if (P.oto) { otoDur(); boya(); return; }
      if (P.i >= pr().adim.length - 1) P.i = -1;
      P.oto = setInterval(function () { if (P.i >= pr().adim.length - 1) { otoDur(); boya(); return; } prGit(P.i + 1); }, 3600);
      prGit(P.i + 1);
    }
  };

  DN.st.vaka = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<div data-vk></div>'; el.addEventListener('click', tikla); boya();
    },
    show: function (a) {
      if (!a) return;
      if (a === 'prosedur' || a === 'vakalar') { alt = a; boya(); }
      else if (/^p-/.test(a)) { alt = 'prosedur'; P.k = a.slice(2); if (!pr()) P.k = 'kompozit'; prGit(0); }
      else if (vaka(a)) ac(a);
    },
    hide: otoDur,
    ac: ac,
    seviye: function () { if (aktif && aktif.a > 3 && aktif.a < 6) { aktif.a = 4; aktif.tani = aktif.tedavi = aktif.bayrak = aktif.tepsi = null; } boya(); },
    ctx: function () {
      if (alt === 'prosedur') { var p = pr(); return { sel: { key: 'dentis.prosedur.' + P.k, title: p.ad + ' · ' + p.adim[P.i][1], la: 'Dentis Lab', rows: [], about: 'öğrenci ' + p.ad + ' canlandırmasında, adım ' + (P.i + 1) + ': ' + p.adim[P.i][1] + '.' }, chips: [] }; }
      if (!aktif) return null;
      var v = aktif.v, bitti = aktif.a >= 6;
      /* tanıyı öğrenci seçmeden Acadia'ya verme */
      return { sel: { key: 'dentis.vaka.' + v.k, title: 'Vaka: ' + v.ad, la: 'Dentis Lab', rows: [], about: 'öğrenci kurgusal bir vakayı çözüyor (' + v.hasta + ', şikâyet: ' + v.sikayet + ')' + (bitti ? '; doğru tanı: ' + v.tani.filter(function (x) { return x[1]; })[0][0] + '.' : '; tanıyı henüz seçmedi, tanıyı söyleme, düşünmesine yardım et.') }, chips: bitti ? [] : ['Hangi test pulpayı ayırt eder?'] };
    }
  };
})();
