/* ==========================================================================
   ACADEX DENTİS LAB · diş anatomisi (labs/dentis/dn-anatomi.js), 04.12.2026
   Alt bölümler (#!anatomi/<alt>):
     odontogram · FDI numaralı iki çene, diş seçimi ve ayrıntı kartı (tipe göre profil çizimi)
     kesit      · molar boyuna kesiti: 7 doku katmanı + çürük ilerlemesi (5 evre, vakaya bağlanır)
     surme      · yaş kaydırıcısı: süt / karma / daimi dişlenme canlı
     bul        · "dişi bul" oyunu (10 tur)
   İlerleme anahtarları: anatomi.{bul, kesit, surme}
   Bütün çizimler kodla üretilir (SVG); dış model ya da görsel yok.
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, alt = '3b', v3 = null, k3 = { maske: true, diseti: true, kemik: true, dil: true }, acik3 = 22, secili = 36, kip = 'daimi', yas = 8, gorulenDoku = {}, gorulenYas = {}, curuk = 0, oyun = null;

  var CSS = '' +
    '.an-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.an-3b{position:relative;height:min(64vh,600px);min-height:380px;border-radius:22px;overflow:hidden;border:1.5px solid #F1CBC6;background:radial-gradient(ellipse at 50% 35%,#FDFBF8,#EAF4F2 60%,#D2E6E2)}.an-3b-yuk{position:absolute;inset:0;display:grid;place-items:center;text-align:center;font-weight:600;color:var(--ink2)}' +
    '.an-3b-cubuk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.an-3b-ac{display:flex;align-items:center;gap:8px;margin-left:auto;font-size:13px;font-weight:600}.an-3b-ac input{accent-color:var(--teal)}' +
    '.dn3-etk{position:absolute;inset:0;pointer-events:none;overflow:hidden}.dn3-lbl{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;font:700 12.5px "Instrument Sans",sans-serif;color:#0D1838;white-space:nowrap;transition:opacity .2s;animation:dn3-in .5s var(--spring) both}.dn3-lbl i{width:9px;height:9px;border-radius:50%;background:#fff;border:2.5px solid #0D1838;margin-left:-6px;box-shadow:0 0 0 3px rgba(255,255,255,.6)}.dn3-lbl{margin-top:-9px;text-shadow:0 0 4px #fff,0 0 8px #fff,0 0 12px #fff}' +
    '@keyframes dn3-in{from{opacity:0;filter:blur(4px)}}.dn3-num{position:absolute;left:0;top:0;margin:-9px 0 0 -11px;min-width:22px;padding:2px 4px;border-radius:7px;background:rgba(13,24,56,.86);color:#fff;font:700 10.5px "JetBrains Mono",monospace;text-align:center;animation:dn3-in .4s both}' +
    '.dn3-tur{position:absolute;left:12px;right:12px;bottom:12px;padding:12px 14px 10px;border-radius:16px;background:rgba(13,24,56,.88);backdrop-filter:blur(8px);color:#F2F6FB;box-shadow:0 18px 30px -18px rgba(0,0,0,.6);animation:dn3-in .4s both}.dn3-tur p{margin:0 0 8px;font-size:14.5px;line-height:1.45;font-weight:500}' +
    '.dn3-tur-alt{display:flex;align-items:center;gap:6px}.dn3-tur-n{display:flex;gap:5px;margin-right:auto}.dn3-tur-n i{width:8px;height:8px;border-radius:50%;background:#3A4A72}.dn3-tur-n i.ok{background:#7FF0C8}.dn3-tur-n i.on{background:#fff;transform:scale(1.25)}' +
    '.dn3-tur button{width:34px;height:30px;border-radius:9px;border:1.5px solid #3A4A72;background:transparent;color:#fff;font-size:13px}.dn3-tur button:hover{background:#24345C}.dn3-tur-bar{height:3px;border-radius:9px;background:#24345C;margin-top:8px;overflow:hidden}.dn3-tur-bar b{display:block;height:100%;background:#7FF0C8;animation:dn3-bar linear both}@keyframes dn3-bar{from{width:0}to{width:100%}}' +
    '.an-3b-is{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.an-3b-is .btn[disabled]{opacity:.45}' +
    '@media(max-width:640px){.dn3-tur{left:8px;right:8px;bottom:8px;padding:9px 11px 8px}.dn3-tur p{font-size:12.5px;margin-bottom:6px}.dn3-lbl{font-size:11px}.dn3-num{font-size:9px;min-width:18px}}' +
    '.dn3-etiket{position:absolute;pointer-events:none;padding:4px 9px;border-radius:9px;background:var(--ink);color:#fff;font-family:"JetBrains Mono",monospace;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:0 6px 14px -6px rgba(13,24,56,.6)}' +
    '.an-g{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(300px,1fr);gap:18px;align-items:start}@media(max-width:980px){.an-g{grid-template-columns:1fr}}' +
    '.an-ark{position:relative;border-radius:22px;background:radial-gradient(ellipse at 50% 50%,#FFF6F4 0,#FDEBE8 55%,#F7DAD6 100%);border:1.5px solid #F1CBC6;overflow:hidden}' +
    '.an-ark svg{display:block;width:100%;height:auto}' +
    '.an-dis{cursor:pointer;transition:transform .25s var(--spring);transform-box:fill-box;transform-origin:50% 50%}' +
    '.an-dis:hover{transform:scale(1.12)}.an-dis:focus-visible{outline:none}.an-dis:focus-visible .an-sekil{stroke:#2E64B8;stroke-width:3.4}' +
    '.an-dis.sec .an-sekil{fill:#E7F7F4;stroke:#1F9E92;stroke-width:3.6}.an-dis.sec{filter:drop-shadow(0 4px 6px rgba(31,158,146,.45))}' +
    '.an-dis.yok{opacity:.22;pointer-events:none}.an-dis.yok .an-sekil{stroke-dasharray:3 3}' +
    '.an-dis.surer{animation:an-sur 1.4s ease-in-out infinite}' +
    '@keyframes an-sur{50%{opacity:.55}}' +
    '.an-no{font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:600;fill:#6B5458;pointer-events:none}' +
    '.an-no.sec{fill:#0F6E66;font-weight:700}' +
    '.an-kart h2{display:flex;align-items:center;gap:10px}.an-kart .fdi{display:inline-grid;place-items:center;min-width:44px;height:34px;padding:0 8px;border-radius:10px;background:var(--ink);color:#fff;font-family:"JetBrains Mono",monospace;font-size:16px}' +
    '.an-ozet{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.an-ozet div{padding:9px 10px;border-radius:12px;background:var(--teal-s);text-align:center}.an-ozet b{display:block;font-family:"Bricolage Grotesque",sans-serif;font-size:17px}.an-ozet small{color:var(--teal-d);font-size:11.5px;font-weight:600}' +
    '.an-prof{display:flex;gap:14px;align-items:center}.an-prof svg{flex:none;width:120px;height:170px}' +
    '.an-kesit svg{display:block;width:100%;height:auto;max-height:560px}' +
    '.an-katman{cursor:pointer;transition:opacity .3s,filter .3s}.an-katman:hover{filter:brightness(1.06) drop-shadow(0 0 4px rgba(31,158,146,.6))}' +
    '.an-katman.kapali{opacity:.08}' +
    '.an-lej{display:grid;gap:6px}.an-lej button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:8px 10px;border-radius:12px;border:1.5px solid var(--line);background:#fff;font-weight:600;font-size:14px;transition:border-color .2s,transform .2s var(--spring)}' +
    '.an-lej button:hover{transform:translateX(3px)}.an-lej button.on{border-color:var(--ink);box-shadow:3px 3px 0 var(--ink)}.an-lej button i{flex:none;width:22px;height:22px;border-radius:7px;border:1.5px solid var(--ink)}' +
    '.an-lej button .gz{margin-left:auto;font-size:12px;color:var(--muted);font-weight:500}' +
    '.an-evre{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.an-evre button{flex:1 1 0;min-width:84px}' +
    '.an-curuk{transition:opacity .6s ease,d .6s ease}' +
    '.an-ilt{transform-box:fill-box;transform-origin:50% 50%}' +
    '@media (prefers-reduced-motion:no-preference){.an-ilt.on{animation:an-nab 1.1s ease-in-out infinite}.an-lez.on{animation:an-lez 2.4s ease-in-out infinite}}' +
    '@keyframes an-nab{50%{filter:brightness(1.35) saturate(1.4)}}@keyframes an-lez{50%{opacity:.75}}' +
    '.an-yas{display:flex;align-items:center;gap:14px;margin:6px 0 14px}.an-yas input{flex:1;accent-color:var(--teal)}.an-yas output{min-width:96px;text-align:center;font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:22px}' +
    '.an-olay{min-height:66px;padding:12px 14px;border-radius:14px;background:#fff;border:1.5px dashed var(--line-2);font-size:14px;line-height:1.5}' +
    '.an-soru{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:14px;background:var(--ink);color:#fff;margin-bottom:12px}.an-soru b{font-family:"Bricolage Grotesque",sans-serif;font-size:19px}' +
    '.an-flash .an-sekil{animation:an-fl .7s ease 2}@keyframes an-fl{50%{fill:#FFE7A3}}';

  /* ---------- diş biçimleri (oklüzal görünüm, yerel koordinat; w = meziodistal genişlik) ---------- */
  var sekil = function (s, w) {
    var h, d;
    if (s === 'k') { h = w * .62; d = 'M' + (-w / 2) + ' ' + (-h * .1) + 'Q' + (-w / 2) + ' ' + (-h / 2) + ' 0 ' + (-h / 2) + 'Q' + (w / 2) + ' ' + (-h / 2) + ' ' + (w / 2) + ' ' + (-h * .1) + 'Q' + (w * .42) + ' ' + (h / 2) + ' 0 ' + (h / 2) + 'Q' + (-w * .42) + ' ' + (h / 2) + ' ' + (-w / 2) + ' ' + (-h * .1) + 'Z'; return { d: d, h: h, ic: '<path d="M' + (-w * .38) + ' ' + (-h * .18) + 'H' + (w * .38) + '" stroke="#C9B79C" stroke-width="1.4"/>' }; }
    if (s === 'c') { h = w * .9; d = 'M0 ' + (-h / 2) + 'Q' + (w * .55) + ' ' + (-h * .25) + ' ' + (w * .45) + ' ' + (h * .1) + 'Q' + (w * .3) + ' ' + (h / 2) + ' 0 ' + (h / 2) + 'Q' + (-w * .3) + ' ' + (h / 2) + ' ' + (-w * .45) + ' ' + (h * .1) + 'Q' + (-w * .55) + ' ' + (-h * .25) + ' 0 ' + (-h / 2) + 'Z'; return { d: d, h: h, ic: '<circle cx="0" cy="' + (-h * .12) + '" r="1.8" fill="#C9B79C"/>' }; }
    if (s === 'p') { h = w * 1.18; d = 'M' + (-w / 2) + ' 0C' + (-w / 2) + ' ' + (-h / 2) + ' ' + (w / 2) + ' ' + (-h / 2) + ' ' + (w / 2) + ' 0C' + (w / 2) + ' ' + (h / 2) + ' ' + (-w / 2) + ' ' + (h / 2) + ' ' + (-w / 2) + ' 0Z'; return { d: d, h: h, ic: '<path d="M' + (-w * .3) + ' 0H' + (w * .3) + '" stroke="#C9B79C" stroke-width="1.4"/><circle cx="0" cy="' + (-h * .22) + '" r="1.6" fill="#C9B79C"/><circle cx="0" cy="' + (h * .22) + '" r="1.6" fill="#C9B79C"/>' }; }
    h = w * .96; var r = w * .3;
    d = 'M' + (-w / 2 + r) + ' ' + (-h / 2) + 'H' + (w / 2 - r) + 'Q' + (w / 2) + ' ' + (-h / 2) + ' ' + (w / 2) + ' ' + (-h / 2 + r) + 'V' + (h / 2 - r) + 'Q' + (w / 2) + ' ' + (h / 2) + ' ' + (w / 2 - r) + ' ' + (h / 2) + 'H' + (-w / 2 + r) + 'Q' + (-w / 2) + ' ' + (h / 2) + ' ' + (-w / 2) + ' ' + (h / 2 - r) + 'V' + (-h / 2 + r) + 'Q' + (-w / 2) + ' ' + (-h / 2) + ' ' + (-w / 2 + r) + ' ' + (-h / 2) + 'Z';
    return { d: d, h: h, ic: '<path d="M' + (-w * .32) + ' 0H' + (w * .32) + 'M0 ' + (-h * .32) + 'V' + (h * .32) + '" stroke="#C9B79C" stroke-width="1.4"/><g fill="#C9B79C"><circle cx="' + (-w * .22) + '" cy="' + (-h * .22) + '" r="1.6"/><circle cx="' + (w * .22) + '" cy="' + (-h * .22) + '" r="1.6"/><circle cx="' + (-w * .22) + '" cy="' + (h * .22) + '" r="1.6"/><circle cx="' + (w * .22) + '" cy="' + (h * .22) + '" r="1.6"/></g>' };
  };
  /* meziodistal genişlik (görece, mm’ye yakın) */
  var GEN = { us: [8.6, 6.6, 7.6, 7, 6.6, 10.2, 9, 8.6], as: [5.2, 5.8, 7, 7, 7.2, 11, 10.4, 10] };
  var GEN_SUT = { us: [6.5, 5.2, 7, 7.2, 8.8], as: [4.2, 4.6, 5.8, 7.8, 9.8] };
  var TUR = ['k', 'k', 'c', 'p', 'p', 'm', 'm', 'm'], TUR_SUT = ['k', 'k', 'c', 'm', 'm'];

  /* yarım elips boyunca yerleşim: front = orta hat, cene 'us' (üstte, önü yukarı) / 'as' (altta, önü aşağı) */
  var yerlesim = function (cene, sut) {
    var gen = sut ? GEN_SUT[cene] : GEN[cene], n = gen.length, tot = 0, cum = [], i;
    for (i = 0; i < n; i++) { cum.push(tot + gen[i] / 2); tot += gen[i]; }
    var cx = 360, cy = cene === 'us' ? 214 : 274, a = sut ? 170 : 236, b = sut ? 128 : 182, son = sut ? 28 : 12;
    var sc = (sut ? 1.55 : 1.6) * (cene === 'as' ? 1 : 1);
    return cum.map(function (c, j) {
      var t = c / tot, th = (90 - t * (90 - son)) * Math.PI / 180;
      var y = cene === 'us' ? cy - b * Math.sin(th) : cy + b * Math.sin(th);
      var dx = a * Math.cos(th);
      var aci = Math.atan2(cene === 'us' ? -b * Math.cos(th) : b * Math.cos(th), a * Math.sin(th)) * 180 / Math.PI;
      return { dx: dx, y: y, cx: cx, aci: aci, w: gen[j] * sc * 2.9, d: j + 1 };
    });
  };

  var disSVG = function (fdi, p, sag, s, sut, durum) {
    var x = sag ? p.cx - p.dx : p.cx + p.dx, a = sag ? -p.aci : p.aci, sh = sekil(s, p.w * (sut ? .92 : 1));
    var ad = V.disAd(fdi);
    return '<g class="an-dis' + (durum ? ' ' + durum : '') + (fdi === secili ? ' sec' : '') + '" data-fdi="' + fdi + '" tabindex="0" role="button" aria-label="' + fdi + ': ' + X(ad) + '" transform="translate(' + x.toFixed(1) + ' ' + p.y.toFixed(1) + ')"><g transform="rotate(' + a.toFixed(1) + ')">' +
      '<path class="an-sekil" d="' + sh.d + '" fill="' + (sut ? '#FBFDFF' : '#FFF8EC') + '" stroke="#0D1838" stroke-width="2.2" stroke-linejoin="round"/>' + sh.ic +
      '<path d="' + sh.d + '" fill="none" stroke="#fff" stroke-width="1.2" opacity=".7" transform="scale(.72)"/></g></g>';
  };
  var etiket = function (fdi, p, sag, cene, sut) {
    var x = sag ? p.cx - p.dx * 1.2 : p.cx + p.dx * 1.2, y = cene === 'us' ? p.cy0 - (p.cy0 - p.y) * 1.22 : p.cy0 + (p.y - p.cy0) * 1.2;
    return '<text class="an-no' + (fdi === secili ? ' sec' : '') + '" x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle">' + fdi + '</text>';
  };

  /* yaşa göre durum: 'var' | 'surer' | 'yok' */
  var durumYas = function (k, sut) {
    if (sut) { var s = V.SUT_YAS[k]; if (!s) return 'yok'; if (yas < s[0]) return yas > s[0] - .25 ? 'surer' : 'yok'; if (yas >= s[1]) return 'yok'; return 'var'; }
    var e = V.SURME_YAS[k]; if (yas < e - .5) return 'yok'; if (yas < e) return 'surer'; return 'var';
  };

  var ark = function (mod) {
    var s = '<svg viewBox="0 -34 720 560" aria-label="Odontogram: üst ve alt çene, FDI numaralı dişler">' +
      '<defs><radialGradient id="an-dam" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#F9C9C6"/><stop offset="1" stop-color="#F2A8A4"/></radialGradient></defs>' +
      '<path d="M140 214 C140 40 580 40 580 214 C560 230 160 230 140 214Z" fill="url(#an-dam)" opacity=".55"/>' +
      '<ellipse cx="360" cy="340" rx="150" ry="70" fill="#F09A96" opacity=".35"/>' +
      '<path d="M360 20V470" stroke="#C99A96" stroke-width="1.5" stroke-dasharray="5 6"/>' +
      '<text x="120" y="244" class="an-no" style="font-size:12px">hastanın sağı</text><text x="600" y="244" class="an-no" style="font-size:12px" text-anchor="end">hastanın solu</text>' +
      '<text x="360" y="-16" class="an-no" text-anchor="middle" style="font-size:12px">ÜST ÇENE (1 · 2)</text><text x="360" y="516" class="an-no" text-anchor="middle" style="font-size:12px">ALT ÇENE (4 · 3)</text>';
    var cizCene = function (cene, sut) {
      var L = yerlesim(cene, sut), out = '', tur = sut ? TUR_SUT : TUR;
      var qSag = sut ? (cene === 'us' ? 5 : 8) : (cene === 'us' ? 1 : 4), qSol = sut ? (cene === 'us' ? 6 : 7) : (cene === 'us' ? 2 : 3);
      L.forEach(function (p, j) {
        p.cy0 = cene === 'us' ? 214 : 274;
        var k = cene + (j + 1);
        [[qSag, true], [qSol, false]].forEach(function (q) {
          var fdi = +(q[0] + '' + (j + 1)), dur = mod === 'yas' ? durumYas(k, sut) : '';
          if (dur === 'var') dur = '';
          out += disSVG(fdi, p, q[1], tur[j], sut, dur);
          if (mod !== 'yas' || dur !== 'yok') out += etiket(fdi, p, q[1], cene, sut);
        });
      });
      return out;
    };
    if (mod === 'yas') {
      s += cizCene('us', false) + cizCene('as', false);
      /* süt dişleri, daiminin hafif önünde (dudak tarafında) */
      s += '<g transform="translate(36 -8) scale(.9)">' + cizCene('us', true) + '</g><g transform="translate(36 56) scale(.9)">' + cizCene('as', true) + '</g>';
    } else if (kip === 'sut') s += cizCene('us', true) + cizCene('as', true);
    else s += cizCene('us', false) + cizCene('as', false);
    return s + '</svg>';
  };

  /* ---------- yan profil (ayrıntı kartı): kök sayısına göre ---------- */
  var profil = function (fdi) {
    var f = V.fdi(fdi); if (!f) return '';
    var s = f.sut ? TUR_SUT[f.d - 1] : TUR[f.d - 1], ust = f.k.indexOf('us') === 0, t = f.sut ? null : V.TIP[f.k];
    var kok = t ? t.kok : (s === 'm' ? (ust ? 3 : 2) : 1); if (typeof kok !== 'number') kok = 2;
    var crown, roots;
    if (s === 'k' || s === 'c') { crown = 'M38 70 C34 40 42 14 60 10 C78 14 86 40 82 70 Z'; roots = ['M40 70 C42 110 52 150 60 ' + (s === 'c' ? 162 : 150) + ' C68 150 78 110 80 70 Z']; }
    else if (s === 'p') { crown = 'M30 72 C26 40 40 16 50 22 L60 30 L70 22 C80 16 94 40 90 72 Z'; roots = kok === 2 ? ['M34 72 C36 110 42 140 48 150 C54 140 58 110 58 74 Z', 'M62 74 C62 110 66 140 72 150 C78 140 84 110 86 72 Z'] : ['M34 72 C38 112 50 146 60 152 C70 146 82 112 86 72 Z']; }
    else { crown = 'M22 74 C16 44 30 18 42 24 L52 30 L60 24 L68 30 L78 24 C90 18 104 44 98 74 Z'; roots = kok >= 3 ? ['M26 74 C24 110 28 136 34 146 C42 134 46 104 48 78 Z', 'M50 78 C52 110 56 140 60 150 C64 140 68 110 70 78 Z', 'M72 78 C74 104 78 134 86 146 C92 136 96 110 94 74 Z'] : ['M26 74 C26 110 32 140 40 150 C48 138 52 106 54 80 Z', 'M66 80 C68 106 72 138 80 150 C88 140 94 110 94 74 Z']; }
    var g = '<svg viewBox="0 0 120 170" aria-hidden="true"><g transform="' + (ust ? 'translate(0 170) scale(1 -1)' : '') + '">' +
      roots.map(function (r) { return '<path d="' + r + '" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/>'; }).join('') +
      '<path d="' + crown + '" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M42 74 H78" stroke="#E4676B" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>' +
      '<text x="60" y="' + (ust ? 14 : 166) + '" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" fill="#66728F">' + (ust ? 'kökler yukarı' : 'kökler aşağı') + '</text></svg>';
    return g;
  };

  var kart = function () {
    var f = V.fdi(secili); if (!f) return '';
    var dt = C.seviye() === 'dt', t = f.sut ? V.SUT[f.k] : V.TIP[f.k];
    var cene = f.k.indexOf('us') === 0 ? 'üst' : 'alt';
    var h = '<div class="card an-kart"><span class="k">seçili diş · ' + (f.sut ? 'süt dişi' : 'daimi diş') + '</span>' +
      '<h2><span class="fdi">' + secili + '</span>' + X(t.ad) + '</h2>' +
      '<p class="sub">Çeyrek ' + f.q + ' (' + cene + ' çene, hastanın ' + f.yan + 'ı) · çeyrekte ' + f.d + '. diş</p>';
    if (f.sut) {
      h += '<div class="an-ozet"><div><b>' + X(t.surme) + '</b><small>sürme</small></div><div><b>' + X(t.dus) + '</b><small>düşme</small></div><div><b>' + (+(f.q + '' + f.d) + 0 > 0 ? (f.q - 4) + '' + f.d : '') + '</b><small>yerine gelen daimi</small></div></div>' +
        '<div class="an-prof">' + profil(secili) + '<div><h3>Süt dişlerinin farkı</h3><ul class="sub" style="padding-left:18px;margin:0">' + V.SUT_FARK.slice(0, dt ? 5 : 3).map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ul></div></div>';
    } else {
      h += '<div class="an-ozet"><div><b>' + X(t.kok) + '</b><small>kök</small></div><div><b>' + X(t.kanal) + '</b><small>kanal</small></div><div><b>' + X(t.surme) + '</b><small>sürme</small></div></div>' +
        '<div class="an-prof">' + profil(secili) + '<div><p class="sub" style="margin:0">' + X(dt ? t.o : (t.a || t.o)) + '</p>' + (dt && t.a ? '<p class="alt">Asistan notu: ' + X(t.a) + '</p>' : '') + '</div></div>';
    }
    h += '<p class="sub" style="margin-top:12px;font-size:13px">FDI: ilk rakam çeyrek (daimi 1–4, süt 5–8; hastanın sağ üstünden saat yönünde), ikinci rakam orta hattan sayılan diş.</p>';
    return h + '</div>';
  };

  /* ---------- boyuna kesit ---------- */
  var BODY = 'M206 230 C196 190 196 140 216 110 L300 138 L384 108 C404 140 404 190 394 230 C396 290 404 380 392 456 Q384 472 372 460 C356 390 340 330 300 302 C260 330 244 390 228 460 Q216 472 206 458 C196 380 204 290 206 230 Z';
  var MINE = 'M206 230 C188 190 186 130 208 100 Q222 86 236 100 L300 124 L364 98 Q378 84 392 98 C414 130 414 190 394 230 C404 190 404 140 384 108 L300 138 L216 110 C196 140 196 190 206 230 Z';
  var PULPA = 'M244 200 C244 170 266 168 272 182 L300 194 L328 182 C334 168 356 170 356 200 C358 226 354 250 346 268 C354 330 368 400 382 452 L376 454 C360 404 344 340 332 286 C320 280 280 280 268 286 C256 340 240 404 224 454 L218 452 C232 400 246 330 254 268 C246 250 242 226 244 200 Z';
  DN.disYol = { BODY: BODY, MINE: MINE, PULPA: PULPA };
  var EVRE = [
    { ad: 'Sağlam', d: 'Mine bütün, pulpa sağlıklı. Soğuk testinde kısa, normal yanıt.', vaka: null },
    { ad: 'Mine çürüğü', d: 'Fissürde başlayan demineralizasyon: önce tebeşirimsi beyaz leke, sonra kahverengi. Genellikle belirti vermez; florür ve fissür örtücüyle durdurulabilir.', vaka: 'fissur' },
    { ad: 'Dentin çürüğü', d: 'Çürük mine-dentin sınırında yayılır ve dentine ilerler. Soğuk ve tatlıyla kısa süren sızı: reversibl pulpit tablosu olabilir. Tedavi: çürük temizliği ve restorasyon.', vaka: 'reversibl' },
    { ad: 'Pulpaya ulaştı', d: 'Bakteriler pulpaya ulaşır, pulpa iltihaplanır. Kendiliğinden, gece artan, uyaran kalkınca uzun süren ağrı: semptomatik irreversibl pulpit. Tedavi: kök kanal tedavisi.', vaka: 'irreversibl' },
    { ad: 'Nekroz ve apikal lezyon', d: 'Pulpa canlılığını yitirir (soğuğa yanıt yok); enfeksiyon kök ucundan kemiğe geçer. Perküsyon hassasiyeti, kök ucunda radyolüsensi, şişlik ve apse gelişebilir.', vaka: 'apse' }
  ];
  var kesitSVG = function () {
    var dokular = {};
    V.DOKU.forEach(function (d) { dokular[d.k] = d; });
    var c = curuk;
    var curukYol = ['', 'M292 126 L300 112 L308 126 Z', 'M282 128 L300 106 L318 128 L332 168 C318 186 282 186 268 168 Z', 'M276 128 L300 104 L324 128 L346 186 L330 214 C312 222 288 222 270 214 L254 186 Z', 'M276 128 L300 104 L324 128 L346 186 L330 214 C312 222 288 222 270 214 L254 186 Z'][c];
    return '<svg viewBox="80 60 440 470" role="img" aria-label="Alt molar dişin boyuna kesiti: doku katmanları">' +
      '<defs><pattern id="an-trab" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#E9DFCB"/><circle cx="6" cy="6" r="3.2" fill="#D9CBAF"/><circle cx="16" cy="15" r="4" fill="#DCCFB5"/><circle cx="17" cy="4" r="1.8" fill="#D2C3A6"/></pattern>' +
      '<clipPath id="an-kokc"><rect x="80" y="252" width="440" height="300"/></clipPath><clipPath id="an-semc"><rect x="80" y="232" width="440" height="320"/></clipPath></defs>' +
      '<g class="an-katman" data-doku="kemik"><path d="M90 258 C150 252 186 254 204 262 L396 262 C414 254 450 252 510 258 V530 H90 Z" fill="url(#an-trab)" stroke="#BCA985" stroke-width="2"/></g>' +
      '<g class="an-katman" data-doku="pdl" clip-path="url(#an-kokc)"><path d="' + BODY + '" fill="none" stroke="#9E8C6C" stroke-width="22"/><path d="' + BODY + '" fill="none" stroke="#C9A3D8" stroke-width="18"/></g>' +
      '<g class="an-katman" data-doku="sement" clip-path="url(#an-semc)"><path d="' + BODY + '" fill="none" stroke="#E5C68A" stroke-width="9"/></g>' +
      '<g class="an-katman" data-doku="dentin"><path d="' + BODY + '" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<g stroke="#E2C48C" stroke-width="1.2" opacity=".8">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<path d="M' + (230 + i * 23) + ' 150 Q' + (238 + i * 21) + ' 170 ' + (250 + i * 17) + ' 190"/>'; }).join('') + '</g></g>' +
      '<g class="an-katman" data-doku="pulpa"><path class="an-ilt' + (c === 3 ? ' on' : '') + '" d="' + PULPA + '" fill="' + (c >= 4 ? '#9C8C8C' : c === 3 ? '#D2363E' : '#E4676B') + '" stroke="#8E2A2E" stroke-width="2"/>' +
      '<path d="M300 200 V270 M262 300 L232 440 M338 300 L368 440" stroke="#FFD2D2" stroke-width="1.6" stroke-dasharray="4 5" opacity="' + (c >= 4 ? 0 : .8) + '"/></g>' +
      '<g class="an-katman" data-doku="mine"><path d="' + MINE + '" fill="#FFF8EC" stroke="#0D1838" stroke-width="2.4" stroke-linejoin="round"/><path d="M220 112 C214 140 212 170 214 196" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/></g>' +
      '<path class="an-curuk" d="' + (curukYol || 'M300 120 Z') + '" fill="' + (c === 1 ? '#E8DCC0' : '#6B4A2E') + '" opacity="' + (c ? .92 : 0) + '" stroke="' + (c ? '#4A2F1A' : 'none') + '" stroke-width="1.5"/>' +
      (c >= 4 ? '<g class="an-lez on"><ellipse cx="222" cy="470" rx="34" ry="26" fill="#3E3040" opacity=".55"/><ellipse cx="378" cy="470" rx="30" ry="24" fill="#3E3040" opacity=".5"/></g>' : '') +
      '<g class="an-katman" data-doku="disetu"><path d="M90 262 V240 C140 234 176 226 198 216 C203 224 204 240 205 262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/><path d="M510 262 V240 C460 234 424 226 402 216 C397 224 396 240 395 262 Z" fill="#F2A3A6" stroke="#B4474A" stroke-width="2"/>' +
      '<path d="M199 218 L205 236 M401 218 L395 236" stroke="#7E2A2E" stroke-width="2.4"/></g>' +
      '<g font-family="JetBrains Mono,monospace" font-size="10.5" fill="#66728F"><text x="92" y="200">mine-sement sınırı</text><path d="M150 205 L204 230" stroke="#66728F"/><text x="420" y="300">alveol kemiği</text><text x="244" y="522">kök ucu (apeks)</text></g>' +
      '</svg>';
  };

  /* ---------- görünümler ---------- */
  var boyaAlt = function () {
    var sv = C.seviye(), h = '<div class="an-alt seg" role="tablist">' + [['3b', '3B ağız'], ['odontogram', '2B şema'], ['kesit', 'Kesit ve çürük'], ['surme', 'Sürme takvimi'], ['bul', 'Dişi bul']].map(function (a) { return '<button type="button" class="chip" data-alt="' + a[0] + '" aria-pressed="' + (alt === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div>';
    if (v3) { try { v3.yok(); } catch (e2) { } v3 = null; }
    if (alt === '3b') {
      h += '<div class="an-g"><div><div class="an-3b" data-an3><div class="an-3b-yuk">' + C.mine(60, { salla: true }) + '<br>Fantom kafa hazırlanıyor…</div></div>' +
        '<div class="an-3b-cubuk">' + [['maske', 'Fantom yüz'], ['diseti', 'Diş eti'], ['kemik', 'Çene kemiği'], ['dil', 'Dil']].map(function (k) { return '<button type="button" class="chip" data-k3="' + k[0] + '" aria-pressed="' + k3[k[0]] + '">' + k[1] + '</button>'; }).join('') + '<label class="an-3b-ac">Ağız açıklığı <input type="range" min="0" max="30" value="' + acik3 + '" data-ac3></label></div>' +
        '<div class="an-3b-is" data-an3-is>' + isDug() + '</div>' +
        '<p class="sub" style="margin-top:8px;font-size:13px">Sürükle: döndür · tekerlek ya da iki parmak: yakınlaştır · dişe dokun: seç, sonra “Dişi çıkar” ile yuvasından al ve kesitine bak. Diş eti ve kemiği kapatınca kökleri görürsün. Süt dişleri için 2B şemayı kullan.</p></div>' +
        '<div data-kart>' + kart() + '</div></div>';
    } else if (alt === 'odontogram') {
      h += '<div class="an-g"><div><div class="seg" style="margin-bottom:10px">' + [['daimi', 'Daimi (32)'], ['sut', 'Süt (20)']].map(function (k) { return '<button type="button" class="chip" data-kip="' + k[0] + '" aria-pressed="' + (kip === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div>' +
        '<div class="an-ark" data-ark>' + ark('') + '</div><p class="sub" style="margin-top:8px;font-size:13px">Dişe dokun ya da sekme tuşuyla gez, Enter ile seç. Görünüm dişhekiminin karşıdan bakışıdır: hastanın sağı solda.</p></div>' +
        '<div data-kart>' + kart() + '</div></div>';
    } else if (alt === 'kesit') {
      h += '<div class="an-g"><div class="card an-kesit"><span class="k">alt birinci molar · bukkolingual kesit</span>' + '<div data-kesit>' + kesitSVG() + '</div></div>' +
        '<div><div class="card"><h3>Doku katmanları</h3><p class="sub">Katmana dokun: ne olduğunu oku; göz simgesiyle gizle.</p><div class="an-lej" data-lej>' + V.DOKU.map(function (d) { return '<button type="button" data-doku-sec="' + d.k + '"' + (gorulenDoku[d.k] ? ' class="on"' : '') + '><i style="background:' + d.renk + '"></i>' + X(d.ad) + '<span class="gz" data-gizle="' + d.k + '" role="button" aria-label="' + X(d.ad) + ' katmanını gizle/göster">◉</span></button>'; }).join('') + '</div>' +
        '<div class="an-olay" data-doku-acik style="margin-top:10px">' + C.mineDer('Bir katmana dokun. Yedi katmanın hepsini okuyunca bu bölüm tamamlanır.', { salla: false }) + '</div></div>' +
        '<div class="card" style="margin-top:16px"><h3>Çürük ilerlemesi</h3><p class="sub">Evreye dokun; kesit canlı değişir, ilgili vakayı aç.</p><div class="an-evre">' + EVRE.map(function (e, i) { return '<button type="button" class="btn s ' + (i === curuk ? '' : 'g') + '" data-evre="' + i + '">' + (i) + ' · ' + X(e.ad) + '</button>'; }).join('') + '</div><div class="an-olay" data-evre-metin>' + evreMetin() + '</div></div></div></div>';
    } else if (alt === 'surme') {
      h += '<div class="an-g"><div><div class="an-yas"><span class="k" style="margin:0">yaş</span><input type="range" min="0" max="21" step="0.25" value="' + yas + '" data-yas aria-label="Yaş"><output data-yas-o>' + yasYazi(yas) + '</output></div>' +
        '<div class="an-ark" data-ark>' + ark('yas') + '</div><p class="sub" style="margin-top:8px;font-size:13px">Mavimsi küçük dişler süt dişleri, fildişi olanlar daimi. Yanıp sönen diş sürmekte.</p></div>' +
        '<div class="card"><h3>Bu yaşta ağızda</h3><div class="an-olay" data-yas-olay>' + yasOlay() + '</div><p class="alt" style="margin-top:12px">' + (sv === 'dt' ? 'Sürme zamanları ortalamadır; ±1 yıl normal kabul edilir. Kız çocuklarında sürme genellikle biraz erkendir.' : 'Velilere sık sorulan: "Arkada çıkan yeni diş süt dişi mi?" 6 yaş civarında son süt azının arkasından çıkan diş daimi birinci molardır; ömür boyu kalır.') + '</p></div></div>';
    } else {
      h += '<div class="an-g"><div><div class="an-soru" data-oyun-soru><b>Hazır mısın?</b><button type="button" class="btn t s" data-oyun-bas>Başla</button></div><div class="an-ark" data-ark>' + ark('') + '</div></div>' +
        '<div class="card"><h3>Dişi bul</h3><p class="sub">10 tur: istenen dişe dokun. ' + (sv === 'dt' ? 'Numara ya da ad sorulur.' : 'FDI numarası sorulur: kayıtta ve hekimin söylediği dişi bulmakta hız kazan.') + '</p><div data-oyun-durum class="an-olay">Puanın burada görünecek.</div></div></div>';
    }
    el.querySelector('[data-an]').innerHTML = h;
    if (alt === '3b') an3Kur();
  };
  var an3Kur = function () {
    var kap = el.querySelector('[data-an3]'); if (!kap) return;
    var yazi = function (m) { var y = kap.querySelector('.an-3b-yuk'); if (y) y.innerHTML = m; };
    if (!DN.webgl || !DN.webgl()) { yazi('Bu cihazda 3B açılamadı. <button type="button" class="btn s" data-alt="odontogram">2B şemayı aç</button>'); return; }
    DN.uc().then(function (D3) {
      if (alt !== '3b' || !el.contains(kap)) return;
      var y = kap.querySelector('.an-3b-yuk'); if (y) y.remove();
      if (kip === 'sut' || secili > 50) { kip = 'daimi'; secili = 36; }
      an3Is = 'yerinde'; an3Tur = false; isBoya();
      v3 = D3.anatomi(kap, { acik: acik3, ad: function (f) { return V.disAd(f); }, onIncele: function (d, f, kn) { an3Is = d; if (d === 'kesit') { C.live(f + ' kesiti: mine, dentin, pulpa' + (kn ? ', ' + kn + ' kanal' : '')); C.kaydet('anatomi', 'kesit3b', 100); DN.bridgeSend(); } isBoya(); }, onTur: function (i, n) { an3Tur = i >= 0; if (!an3Tur) an3Is = 'yerinde'; if (i === n - 1) C.kaydet('anatomi', 'tur', 100); isBoya(); }, onSec: function (f) { secili = f; isBoya(); var k = el.querySelector('[data-kart]'); if (k) k.innerHTML = kart(); C.live(f + ': ' + V.disAd(f)); C.kaydet('anatomi', '3b', Math.min(100, (an3Gor[f] = 1, Object.keys(an3Gor).length) / 10 * 100)); DN.bridgeSend(); } });
      Object.keys(k3).forEach(function (k) { if (!k3[k]) v3.katman(k, false); });
    }).catch(function (e) { yazi('3B yüklenemedi (' + X(e.message) + '). <button type="button" class="btn s" data-alt="odontogram">2B şemayı aç</button>'); });
  };
  var an3Gor = {};
  /* diş inceleme ve tur düğmeleri: durum 3B'den gelir (yerinde | kalkiyor | vitrin | kesit | tur) */
  var an3Is = 'yerinde', an3Tur = false;
  var isDug = function () {
    var mesgul = an3Is === 'kalkiyor', d = function (k, m, on) { return '<button type="button" class="btn s ' + (k === 'tur' ? 't' : 'g') + '" data-an3-is="' + k + '"' + (on ? '' : ' disabled') + '>' + m + '</button>'; };
    if (an3Tur) return d('turbitir', '✕ Turu bitir', true);
    return d('tur', '▶ Sinematik tur', true) + d('cikar', '🦷 Dişi çıkar · ' + secili, an3Is === 'yerinde') + d('kesit', an3Is === 'kesit' ? 'Kesiti kapat' : '✂ Kesit', an3Is === 'vitrin' || an3Is === 'kesit') + d('yerine', '↩ Yerine koy', an3Is === 'vitrin' || an3Is === 'kesit') + (mesgul ? '<span class="sub" style="align-self:center;font-size:12.5px">diş yuvasından çıkıyor…</span>' : '');
  };
  var isBoya = function () { var k = el && el.querySelector('[data-an3-is]'); if (k && k.tagName !== 'BUTTON') k.innerHTML = isDug(); };
  var evreMetin = function () { var e = EVRE[curuk]; return '<b>' + curuk + ' · ' + X(e.ad) + '</b><br>' + X(e.d) + (e.vaka ? '<div style="margin-top:8px"><button type="button" class="btn s" data-vaka-ac="' + e.vaka + '">Bu tabloyla gelen hastayı muayene et →</button></div>' : ''); };
  var yasYazi = function (y) { return y < 1 ? Math.round(y * 12) + ' ay' : (Math.round(y * 4) / 4).toString().replace('.', ',') + ' yaş'; };
  var yasOlay = function () {
    var sut = 0, dai = 0, surer = [];
    ['us', 'as'].forEach(function (c) {
      for (var d = 1; d <= 5; d++) { var st = durumYas(c + d, true); if (st === 'var') sut += 2; if (st === 'surer') surer.push('süt ' + V.SUT[c + d].ad.toLocaleLowerCase('tr').replace(/^(üst|alt) süt /, '$1 ')); }
      for (var e = 1; e <= 8; e++) { var sd = durumYas(c + e, false); if (sd === 'var') dai += 2; if (sd === 'surer') surer.push(V.TIP[c + e].ad.toLocaleLowerCase('tr')); }
    });
    var ev = dai === 0 ? (sut ? 'Süt dişlenmesi.' : 'Henüz diş sürmemiş.') : sut === 0 ? 'Daimi dişlenme.' : 'Karma dişlenme: süt ve daimi dişler birlikte.';
    return '<b>' + ev + '</b><br>Süt dişi: ' + sut + ' · daimi diş: ' + dai + (surer.length ? '<br>Sürmekte: ' + X(surer.slice(0, 4).join(', ')) + (surer.length > 4 ? '…' : '') : '');
  };

  /* ---------- oyun ---------- */
  var oyunSoru = function () {
    var havuz = []; [1, 2, 3, 4].forEach(function (q) { for (var d = 1; d <= 8; d++) havuz.push(+(q + '' + d)); });
    var n = havuz[Math.floor(Math.random() * havuz.length)], adSor = C.seviye() === 'dt' && Math.random() < .5;
    oyun.hedef = n;
    el.querySelector('[data-oyun-soru]').innerHTML = '<b>' + (adSor ? X(V.disAd(n)) : n + ' numaralı diş') + '</b><span class="mono">' + (oyun.tur + 1) + '/10 · ✓ ' + oyun.dogru + '</span>';
  };
  var oyunCevap = function (fdi) {
    var ok = fdi === oyun.hedef, g = el.querySelector('[data-ark] [data-fdi="' + oyun.hedef + '"]');
    if (ok) oyun.dogru++; else if (g) { g.classList.add('an-flash'); setTimeout(function () { g.classList.remove('an-flash'); }, 1500); }
    C.live(ok ? 'Doğru.' : 'Yanlış; doğru diş ' + oyun.hedef + '.');
    el.querySelector('[data-oyun-durum]').innerHTML = ok ? '<b class="ok">✓ Doğru!</b> ' + X(V.disAd(fdi)) : '<b class="bad">✕ O ' + fdi + ' (' + X(V.disAd(fdi)) + ')</b>. Doğrusu yanıp sönüyor: ' + oyun.hedef + '.';
    oyun.tur++;
    if (oyun.tur >= 10) {
      var pct = oyun.dogru * 10; C.kaydet('anatomi', 'bul', pct);
      el.querySelector('[data-oyun-soru]').innerHTML = '<b>Bitti: ' + oyun.dogru + '/10</b><button type="button" class="btn t s" data-oyun-bas>Yeniden</button>';
      el.querySelector('[data-oyun-durum]').innerHTML = C.karne(pct, 'Dişi bul', [[pct >= 80, 'FDI çeyreklerini ayırt etme'], [pct >= 60, 'Diş tiplerini tanıma']], 'İpucu: önce çeyreği bul (1 sağ üst → saat yönünde 4 sağ alt), sonra orta hattan say.');
      oyun = null; return;
    }
    setTimeout(oyunSoru, ok ? 450 : 1300);
  };

  var tikla = function (e) {
    var t = e.target;
    var a = t.closest('[data-alt]'); if (a) { alt = a.getAttribute('data-alt'); boyaAlt(); DN.bridgeSend(); return; }
    var isb = t.closest('button[data-an3-is]'); if (isb && v3) { var ik = isb.getAttribute('data-an3-is');
      if (ik === 'tur') { an3Tur = true; isBoya(); v3.tur(); }
      else if (ik === 'turbitir') v3.turBitir();
      else if (ik === 'cikar') { an3Is = 'kalkiyor'; isBoya(); v3.incele(secili); }
      else if (ik === 'kesit') v3.kesit(an3Is !== 'kesit');
      else if (ik === 'yerine') { an3Is = 'kalkiyor'; isBoya(); v3.yerine(); }
      return; }
    var k3b = t.closest('[data-k3]'); if (k3b) { var kk3 = k3b.getAttribute('data-k3'); k3[kk3] = !k3[kk3]; k3b.setAttribute('aria-pressed', String(k3[kk3])); if (v3) v3.katman(kk3, k3[kk3]); return; }
    var k = t.closest('[data-kip]'); if (k) { kip = k.getAttribute('data-kip'); secili = kip === 'sut' ? 85 : 36; boyaAlt(); return; }
    var gz = t.closest('[data-gizle]'); if (gz) { e.stopPropagation(); var kk = gz.getAttribute('data-gizle'), g = el.querySelector('.an-katman[data-doku="' + kk + '"]'); if (g) { g.classList.toggle('kapali'); gz.textContent = g.classList.contains('kapali') ? '○' : '◉'; } return; }
    var ds = t.closest('[data-doku-sec]') || t.closest('.an-katman'); if (ds && alt === 'kesit') { dokuSec(ds.getAttribute('data-doku-sec') || ds.getAttribute('data-doku')); return; }
    var ev = t.closest('[data-evre]'); if (ev) { curuk = +ev.getAttribute('data-evre'); el.querySelector('[data-kesit]').innerHTML = kesitSVG(); el.querySelector('[data-evre-metin]').innerHTML = evreMetin(); el.querySelectorAll('[data-evre]').forEach(function (b) { b.classList.toggle('g', +b.getAttribute('data-evre') !== curuk); }); return; }
    var va = t.closest('[data-vaka-ac]'); if (va) { if (DN.st.vaka && DN.st.vaka.ac) { C.setTab('vaka'); DN.st.vaka.ac(va.getAttribute('data-vaka-ac')); } return; }
    var ob = t.closest('[data-oyun-bas]'); if (ob) { oyun = { tur: 0, dogru: 0, hedef: 0 }; el.querySelector('[data-oyun-durum]').textContent = 'İstenen dişe dokun.'; oyunSoru(); return; }
    var d = t.closest('.an-dis'); if (d) disSec(+d.getAttribute('data-fdi'));
  };
  var disSec = function (fdi) {
    if (alt === 'bul') { if (oyun) oyunCevap(fdi); return; }
    if (alt !== 'odontogram') return;
    secili = fdi;
    el.querySelectorAll('[data-ark] .an-dis').forEach(function (g) { g.classList.toggle('sec', +g.getAttribute('data-fdi') === fdi); });
    el.querySelectorAll('[data-ark] .an-no').forEach(function (n) { n.classList.toggle('sec', +n.textContent === fdi); });
    el.querySelector('[data-kart]').innerHTML = kart();
    C.live(fdi + ': ' + V.disAd(fdi)); DN.bridgeSend();
  };
  var dokuSec = function (k) {
    var d = null; V.DOKU.forEach(function (x) { if (x.k === k) d = x; }); if (!d) return;
    gorulenDoku[k] = 1;
    el.querySelectorAll('[data-doku-sec]').forEach(function (b) { if (b.getAttribute('data-doku-sec') === k) b.classList.add('on'); });
    var n = Object.keys(gorulenDoku).length, dt = C.seviye() === 'dt';
    el.querySelector('[data-doku-acik]').innerHTML = '<b>' + X(d.ad) + '</b><br>' + X(d.o) + (d.a ? '<div class="alt">' + (dt ? 'Klinik bağlantı: ' : '') + X(d.a) + '</div>' : '') + '<div class="mono" style="margin-top:8px;font-size:12px;color:var(--muted)">' + n + '/' + V.DOKU.length + ' katman okundu</div>';
    C.kaydet('anatomi', 'kesit', n / V.DOKU.length * 100);
  };

  DN.st.anatomi = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<div data-an></div>';
      el.addEventListener('click', tikla);
      el.addEventListener('keydown', function (ev) { var d = ev.target.closest && ev.target.closest('.an-dis'); if (d && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); disSec(+d.getAttribute('data-fdi')); } });
      el.addEventListener('input', function (ev) {
        if (ev.target.matches('[data-ac3]')) { acik3 = +ev.target.value; if (v3) v3.acik(acik3); return; }
        if (!ev.target.matches('[data-yas]')) return;
        yas = +ev.target.value; gorulenYas[Math.floor(yas)] = 1;
        el.querySelector('[data-yas-o]').textContent = yasYazi(yas);
        el.querySelector('[data-ark]').innerHTML = ark('yas'); el.querySelector('[data-yas-olay]').innerHTML = yasOlay();
        C.kaydet('anatomi', 'surme', Math.min(100, Object.keys(gorulenYas).length / 6 * 100));
      });
      boyaAlt();
    },
    sahne: function () { return v3; },
    show: function (a) { if (a && /^(3b|odontogram|kesit|surme|bul)$/.test(a)) { alt = a; boyaAlt(); } else if (alt === '3b' && !v3) boyaAlt(); },
    hide: function () { if (v3) { try { v3.yok(); } catch (e) { } v3 = null; } },
    seviye: function () { boyaAlt(); },
    ctx: function () {
      var t = V.disAd(secili);
      return { sel: { key: 'dentis.anatomi.' + alt, title: alt === 'odontogram' ? secili + ' · ' + t : 'Diş anatomisi', la: 'Dentis Lab', rows: [], about: 'öğrenci diş anatomisi bölümünde (' + alt + ')' + (alt === 'odontogram' ? '; seçili diş ' + secili + ' (' + t + ')' : alt === 'kesit' ? '; çürük evresi ' + curuk + ' (' + EVRE[curuk].ad + ')' : '') + '.' }, chips: alt === 'odontogram' ? [secili + ' kaç kanallı?', 'Bu diş ne zaman sürer?'] : [] };
    }
  };
})();
