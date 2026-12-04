/* ==========================================================================
   ACADEX DENTİS LAB · asistan istasyonu (labs/dentis/dn-asistan.js), 04.12.2026
   Alt bölümler (#!asistan/<alt>):
     tepsi    · işleme göre alet tepsisi hazırla (gerekli / uygun / olmamalı)
     dortel   · dört el tekniği: saat bölgeleri (sağ/sol elini kullanan hekim) + transfer canlandırması
     steril   · alet işleme sırası, Spaulding sınıfları, otoklav döngüsü ve izleme
     materyal · karıştırma simülatörü: karıştırma / çalışma / sertleşme zaman pencereleri
     kabul    · hasta kabulü: anamnezde kırmızı bayrak ve yapılacak iş
   İlerleme anahtarları: asistan.{tepsi, dortel, steril, materyal, kabul}
   Süreler eğitim örneğidir (dn-veri.js V.UYARI).
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, alt = 'tepsi';
  var S = { tepsiK: 'kompozit', secim: {}, kontrol: null, el: 'sag', dsor: null, dyan: {}, sira: [], spSec: null, spYer: {}, oto: null, mat: 'aljinat', mx: null, hasta: 0, bayrak: {}, hSonuc: null, hPuan: [] };

  var CSS = '' +
    '.as-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.as-g{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(320px,1fr);gap:18px;align-items:start}@media(max-width:980px){.as-g{grid-template-columns:1fr}}' +
    '.as-dolap{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;max-height:560px;overflow:auto;padding:4px}' +
    '.as-alet{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border-radius:14px;border:1.5px solid var(--line);background:#fff;font-size:12px;font-weight:600;line-height:1.2;text-align:center;transition:transform .18s var(--spring),border-color .2s,background .2s}' +
    '.as-alet svg{width:48px;height:48px}.as-alet:hover{transform:translateY(-3px);border-color:var(--ink)}' +
    '.as-alet[aria-pressed="true"]{background:var(--teal-s);border-color:var(--teal-d);box-shadow:3px 3px 0 var(--teal-d)}' +
    '.as-alet.dogru{background:var(--ok-s);border-color:var(--ok)}.as-alet.eksik{border-color:var(--warn);border-style:dashed;background:var(--warn-s)}.as-alet.yanlis{background:var(--bad-s);border-color:var(--bad)}' +
    '.as-grp{grid-column:1/-1;font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--teal-d);margin:6px 2px 0}' +
    '.as-tepsi{position:relative;min-height:190px;border-radius:18px;padding:18px 16px 16px;background:linear-gradient(180deg,#EEF2F5,#D7DFE6);border:2px solid #8796A6;box-shadow:inset 0 2px 0 #fff,inset 0 -6px 0 #B9C5CF,0 16px 30px -22px rgba(13,24,56,.6)}' +
    '.as-tepsi .yer{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;min-height:120px}' +
    '.as-tepsi .yer svg{width:46px;height:46px;filter:drop-shadow(0 3px 2px rgba(13,24,56,.25));animation:as-in .35s var(--spring) both}' +
    '@keyframes as-in{from{transform:translateY(-24px) rotate(-12deg);opacity:0}}' +
    '.as-tepsi .bos{position:absolute;inset:0;display:grid;place-items:center;color:var(--steel-d);font-family:Caveat,cursive;font-size:22px;pointer-events:none}' +
    '.as-saat svg{display:block;width:100%;max-width:520px;margin:0 auto;height:auto}' +
    '.as-dilim{cursor:pointer;transition:filter .2s}.as-dilim:hover{filter:brightness(.92)}' +
    '.as-sira{display:grid;gap:8px}.as-adim{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line-2);background:#fff;font-size:14px;transition:transform .15s var(--spring)}' +
    '.as-adim:hover:not(:disabled){transform:translateX(3px);border-color:var(--ink)}.as-adim b{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--teal-s);color:var(--teal-d);font-family:"JetBrains Mono",monospace;font-size:12px}' +
    '.as-adim.yerde{opacity:.4}.as-adim.ok b{background:var(--ok);color:#fff}.as-adim.no b{background:var(--bad);color:#fff}' +
    '.as-kova{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}.as-kova button{min-height:120px;padding:10px;border-radius:14px;border:2px dashed var(--line-2);background:#fff;text-align:left;font-size:13px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}' +
    '.as-kova button b{font-family:"Bricolage Grotesque",sans-serif;font-size:15px}.as-kova .chip{font-size:11.5px;padding:3px 8px}.as-kova button.hedef{border-color:var(--teal);background:var(--teal-s)}' +
    '.as-oto svg{display:block;width:100%;height:auto}.as-faz{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:10px}.as-faz div{padding:6px;border-radius:10px;background:var(--line);font-size:11.5px;font-weight:700;text-align:center;color:var(--ink2);transition:background .3s,color .3s}.as-faz div.on{background:var(--teal);color:#fff}.as-faz div.bitti{background:var(--teal-s);color:var(--teal-d)}' +
    '.as-mx{display:grid;grid-template-columns:200px 1fr;gap:16px;align-items:center}@media(max-width:620px){.as-mx{grid-template-columns:1fr}}' +
    '.as-zaman{position:relative;height:46px;border-radius:12px;background:#fff;border:1.5px solid var(--line-2);overflow:hidden}' +
    '.as-zaman .p{position:absolute;top:0;bottom:0}.as-zaman .p span{position:absolute;bottom:3px;left:6px;font-size:10.5px;font-weight:700;white-space:nowrap}' +
    '.as-zaman .imlec{position:absolute;top:-2px;bottom:-2px;width:3px;background:var(--ink);border-radius:2px;transition:left .1s linear}' +
    '.as-sayac{font-family:"JetBrains Mono",monospace;font-size:28px;font-weight:600}' +
    '.as-hasta{display:flex;gap:14px;align-items:flex-start}.as-hasta .av{flex:none;width:64px;height:64px;border-radius:50%;background:var(--lilac);display:grid;place-items:center;border:2px solid var(--ink)}' +
    '.as-bayrak{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:12px}.as-bayrak button{text-align:left;padding:9px 11px;border-radius:12px;border:1.5px solid var(--line-2);background:#fff;font-size:13px;font-weight:600;line-height:1.3}' +
    '.as-bayrak button[aria-pressed="true"]{background:var(--gum-s);border-color:var(--gum-d);box-shadow:2px 2px 0 var(--gum-d)}.as-bayrak button.dogru{background:var(--ok-s);border-color:var(--ok)}.as-bayrak button.yanlis{background:var(--bad-s);border-color:var(--bad)}.as-bayrak button.eksik{border-style:dashed;border-color:var(--warn);background:var(--warn-s)}' +
    '.as-is{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:var(--sky);color:var(--sky-d)}';

  /* ---------- alet simgeleri (48×48) ---------- */
  var sap = function (x1, y1, x2, y2) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="#8796A6" stroke-width="5" stroke-linecap="round"/><path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="#0D1838" stroke-width="1.2" opacity=".35"/>'; };
  var IK = {
    ayna: sap(8, 40, 30, 18) + '<circle cx="34" cy="14" r="8" fill="#CFE3F7" stroke="#0D1838" stroke-width="2.2"/><circle cx="32" cy="12" r="3" fill="#fff"/>',
    sond: sap(8, 40, 32, 16) + '<path d="M32 16 q8 -6 6 -12" stroke="#0D1838" stroke-width="2" fill="none" stroke-linecap="round"/>',
    presel: '<path d="M8 40 L38 8 M12 42 L40 12" stroke="#8796A6" stroke-width="4" stroke-linecap="round"/><path d="M38 8 l4 -3 M40 12 l4 -2" stroke="#0D1838" stroke-width="2"/>',
    psond: sap(8, 40, 28, 20) + '<path d="M28 20 L38 8" stroke="#0D1838" stroke-width="2.4"/><g stroke="#fff" stroke-width="1.6"><path d="M32 15 l2 1M34 12 l2 1"/></g>',
    pamuk: '<rect x="8" y="18" width="32" height="12" rx="6" fill="#fff" stroke="#0D1838" stroke-width="2.2"/><path d="M14 18v12M22 18v12M30 18v12" stroke="#E5ECF0" stroke-width="2"/>',
    tukemici: '<path d="M10 40 C14 28 18 22 26 16 C30 12 34 10 38 12" stroke="#7FCDB3" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M36 10 l6 4" stroke="#0D1838" stroke-width="3" stroke-linecap="round"/>',
    aspirator: '<path d="M8 42 L30 18" stroke="#C9D3DC" stroke-width="9" stroke-linecap="round"/><path d="M30 18 L40 8" stroke="#F7E3A1" stroke-width="7" stroke-linecap="round"/><path d="M8 42 L40 8" stroke="#0D1838" stroke-width="1.4" opacity=".4"/>',
    rubberdam: '<rect x="8" y="8" width="32" height="32" rx="4" fill="#9BD3A8" stroke="#0D1838" stroke-width="2.2"/><circle cx="24" cy="24" r="5" fill="#FFF8EC" stroke="#0D1838" stroke-width="2"/><path d="M14 24 q10 -12 20 0" stroke="#8796A6" stroke-width="2.4" fill="none"/>',
    aerator: '<path d="M8 40 L28 20" stroke="#C9D3DC" stroke-width="8" stroke-linecap="round"/><path d="M28 20 L34 14" stroke="#8796A6" stroke-width="8" stroke-linecap="round"/><rect x="31" y="6" width="10" height="9" rx="3" fill="#8796A6" stroke="#0D1838" stroke-width="2"/><path d="M36 15v6" stroke="#0D1838" stroke-width="2"/><circle cx="12" cy="36" r="2" fill="#2E64B8"/>',
    angldurva: '<path d="M8 40 L24 24 L32 24" stroke="#C9D3DC" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 24 h8" stroke="#0D1838" stroke-width="2.4"/><circle cx="16" cy="32" r="2" fill="#23895A"/>',
    frez: '<rect x="10" y="12" width="28" height="24" rx="4" fill="#fff" stroke="#0D1838" stroke-width="2"/><g stroke="#8796A6" stroke-width="2.4"><path d="M16 32V18M22 32V16M28 32V18M34 32V20"/></g><g fill="#F7C948"><circle cx="16" cy="17" r="2"/><circle cx="22" cy="15" r="2"/><rect x="26" y="15" width="4" height="4"/><path d="M32 20l2-3 2 3z"/></g>',
    ekskavator: sap(8, 40, 30, 18) + '<path d="M30 18 q6 -4 8 -10 q-6 0 -8 4" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/>',
    matriks: '<ellipse cx="24" cy="24" rx="14" ry="9" fill="none" stroke="#8796A6" stroke-width="3"/><rect x="34" y="20" width="10" height="8" rx="2" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/>',
    kama: '<path d="M8 30 L40 22 L40 30 Z" fill="#F7C948" stroke="#0D1838" stroke-width="2"/><path d="M40 22v8" stroke="#B9821F" stroke-width="3"/>',
    adeziv: '<rect x="8" y="18" width="12" height="22" rx="3" fill="#2E64B8" stroke="#0D1838" stroke-width="2"/><rect x="8" y="14" width="12" height="6" rx="2" fill="#0D1838"/><path d="M28 40 L38 10" stroke="#F28B8B" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="10" r="3" fill="#FDE7E6" stroke="#0D1838" stroke-width="1.6"/>',
    kompozit: '<path d="M8 36 L22 22" stroke="#C9D3DC" stroke-width="6" stroke-linecap="round"/><path d="M22 22 l10 -4 l-2 6 z" fill="#F7F3EA" stroke="#0D1838" stroke-width="2"/><path d="M28 30 L40 12" stroke="#8796A6" stroke-width="4" stroke-linecap="round"/><ellipse cx="40" cy="10" rx="3" ry="4" fill="#8796A6"/>',
    isik: '<path d="M8 40 L26 22" stroke="#EEF2F5" stroke-width="10" stroke-linecap="round"/><path d="M8 40 L26 22" stroke="#0D1838" stroke-width="1.4" opacity=".3"/><path d="M26 22 L36 12" stroke="#8796A6" stroke-width="5" stroke-linecap="round"/><path d="M36 12 l6 -2 l-2 6" fill="#7AA7F0" stroke="#2E64B8" stroke-width="1.6"/><path d="M40 6 l4 -3 M43 10 l4 0" stroke="#7AA7F0" stroke-width="2" stroke-linecap="round"/>',
    artikulasyon: '<rect x="8" y="16" width="32" height="16" rx="2" fill="#E8735A" stroke="#0D1838" stroke-width="2"/><rect x="8" y="24" width="32" height="8" rx="2" fill="#2E64B8"/>',
    polisaj: '<circle cx="18" cy="26" r="9" fill="#F7E3A1" stroke="#0D1838" stroke-width="2"/><circle cx="18" cy="26" r="3" fill="#B9821F"/><path d="M30 38 L40 14" stroke="#8796A6" stroke-width="3"/><path d="M38 12 q4 -2 6 2 q-2 4 -6 2z" fill="#F28B8B" stroke="#0D1838" stroke-width="1.6"/>',
    gecici: '<rect x="12" y="14" width="24" height="26" rx="5" fill="#fff" stroke="#0D1838" stroke-width="2"/><rect x="12" y="10" width="24" height="8" rx="3" fill="#F28B8B" stroke="#0D1838" stroke-width="2"/><path d="M18 28h12" stroke="#C9D3DC" stroke-width="3"/>',
    egeler: '<g stroke-linecap="round"><path d="M14 8V40" stroke="#C9D3DC" stroke-width="3"/><rect x="10" y="6" width="8" height="6" rx="1" fill="#F7C948"/><path d="M24 8V40" stroke="#C9D3DC" stroke-width="3"/><rect x="20" y="6" width="8" height="6" rx="1" fill="#E8735A"/><path d="M34 8V40" stroke="#C9D3DC" stroke-width="3"/><rect x="30" y="6" width="8" height="6" rx="1" fill="#2E64B8"/></g><g stroke="#8796A6" stroke-width="1.2"><path d="M12 22l4 2M12 28l4 2M22 22l4 2M22 28l4 2M32 22l4 2M32 28l4 2"/></g>',
    apeks: '<rect x="8" y="10" width="26" height="22" rx="4" fill="#EEF2F5" stroke="#0D1838" stroke-width="2"/><rect x="12" y="14" width="18" height="10" rx="2" fill="#0D1838"/><g fill="#2FD07A"><rect x="14" y="17" width="3" height="5"/><rect x="18" y="17" width="3" height="5"/><rect x="22" y="17" width="3" height="5"/></g><path d="M34 22 q8 4 6 18" stroke="#E8735A" stroke-width="2" fill="none"/>',
    irrigasyon: '<rect x="8" y="18" width="26" height="10" rx="2" fill="#fff" stroke="#0D1838" stroke-width="2"/><path d="M34 23 H44" stroke="#8796A6" stroke-width="2"/><rect x="10" y="20" width="14" height="6" fill="#BFE6D8"/><path d="M4 23h4" stroke="#0D1838" stroke-width="3"/>',
    kagitkon: '<g fill="#FFF8EC" stroke="#0D1838" stroke-width="1.6"><path d="M14 8 l3 32 l3 -32 z"/><path d="M24 8 l3 32 l3 -32 z"/><path d="M34 8 l3 32 l3 -32 z"/></g>',
    gutaperka: '<g fill="#F2A07B" stroke="#0D1838" stroke-width="1.6"><path d="M14 8 l3 32 l3 -32 z"/><path d="M24 8 l3 32 l3 -32 z"/></g><rect x="32" y="24" width="10" height="16" rx="2" fill="#fff" stroke="#0D1838" stroke-width="1.6"/>',
    spreader: sap(8, 40, 26, 22) + '<path d="M26 22 L40 6" stroke="#0D1838" stroke-width="1.8"/>',
    karpul: '<rect x="6" y="20" width="26" height="9" rx="3" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/><rect x="12" y="21.5" width="12" height="6" rx="1" fill="#CFE3F7"/><path d="M32 24.5 H44" stroke="#0D1838" stroke-width="1.6"/><path d="M2 20v9" stroke="#0D1838" stroke-width="3"/>',
    elevator: '<rect x="6" y="28" width="20" height="10" rx="5" fill="#C9D3DC" stroke="#0D1838" stroke-width="2" transform="rotate(-35 16 33)"/><path d="M22 26 L38 12" stroke="#8796A6" stroke-width="4" stroke-linecap="round"/><path d="M38 12 l4 -4" stroke="#0D1838" stroke-width="3" stroke-linecap="round"/>',
    davye: '<path d="M10 42 C14 30 18 24 22 18 M20 42 C20 30 22 24 24 18" stroke="#8796A6" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M22 18 q4 -10 12 -10 M24 18 q8 -6 14 -2" stroke="#0D1838" stroke-width="3" fill="none" stroke-linecap="round"/>',
    kuret: sap(8, 40, 30, 18) + '<path d="M30 18 q4 -6 10 -6 q-2 6 -6 8" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/>',
    gazli: '<rect x="10" y="12" width="28" height="24" rx="3" fill="#fff" stroke="#0D1838" stroke-width="2"/><path d="M10 20h28M10 28h28M18 12v24M28 12v24" stroke="#DCE6EA" stroke-width="1.6"/>',
    sutur: '<path d="M10 40 L30 16" stroke="#8796A6" stroke-width="3"/><path d="M14 40 L32 20" stroke="#8796A6" stroke-width="3"/><circle cx="10" cy="40" r="3" fill="none" stroke="#0D1838" stroke-width="2"/><circle cx="16" cy="42" r="3" fill="none" stroke="#0D1838" stroke-width="2"/><path d="M32 14 q8 2 8 10 q-2 8 -8 6" stroke="#5B3FA0" stroke-width="2" fill="none"/>',
    kasik: '<path d="M8 22 C8 12 40 12 40 22 C40 32 8 32 8 22 Z" fill="#C9D3DC" stroke="#0D1838" stroke-width="2"/><path d="M14 22 C14 16 34 16 34 22" stroke="#fff" stroke-width="2" fill="none"/><path d="M24 30 V44" stroke="#8796A6" stroke-width="5" stroke-linecap="round"/>',
    aljinat: '<rect x="12" y="10" width="20" height="30" rx="4" fill="#F6C8D7" stroke="#0D1838" stroke-width="2"/><rect x="12" y="10" width="20" height="8" rx="3" fill="#E9A3BF"/><path d="M34 22 h8 v16 h-8z" fill="#CFE3F7" stroke="#0D1838" stroke-width="1.6"/>',
    kase: '<path d="M8 22 C8 38 40 38 40 22 Z" fill="#9BD3A8" stroke="#0D1838" stroke-width="2"/><ellipse cx="24" cy="22" rx="16" ry="4" fill="#BEE5C7" stroke="#0D1838" stroke-width="2"/><path d="M30 20 L42 6" stroke="#8796A6" stroke-width="3" stroke-linecap="round"/>',
    olcudez: '<rect x="14" y="14" width="20" height="28" rx="5" fill="#CFE3F7" stroke="#0D1838" stroke-width="2"/><rect x="18" y="8" width="12" height="8" rx="2" fill="#2E64B8"/><path d="M30 10 h8" stroke="#2E64B8" stroke-width="3"/><path d="M20 28 h8 M24 24 v8" stroke="#fff" stroke-width="2.4"/>',
    ultrasonik: '<path d="M8 40 L26 22" stroke="#EEF2F5" stroke-width="9" stroke-linecap="round"/><path d="M8 40 L26 22" stroke="#0D1838" stroke-width="1.4" opacity=".3"/><path d="M26 22 q8 -2 10 -12" stroke="#8796A6" stroke-width="2.6" fill="none"/><path d="M38 8 q3 3 0 6 M41 6 q4 5 0 10" stroke="#7FD8F0" stroke-width="1.6" fill="none"/>',
    gracey: sap(8, 40, 28, 20) + '<path d="M28 20 q6 -2 6 -8 q4 0 4 4" stroke="#0D1838" stroke-width="2" fill="none"/>',
    profi: '<path d="M8 40 L24 24 L30 24" stroke="#C9D3DC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="36" cy="24" r="6" fill="#F28B8B" stroke="#0D1838" stroke-width="2"/><rect x="30" y="34" width="12" height="8" rx="2" fill="#F7E3A1" stroke="#0D1838" stroke-width="1.6"/>'
  };
  var ikon = function (cz) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + (IK[cz] || IK.sond) + '</svg>'; };

  /* ---------- TEPSİ ---------- */
  var tepsi = function () { var t = null; V.TEPSI.forEach(function (x) { if (x.k === S.tepsiK) t = x; }); return t; };
  var tepsiBoya = function () {
    var t = tepsi(), sec = Object.keys(S.secim).filter(function (k) { return S.secim[k]; }), K = S.kontrol;
    var grp = {}; V.ALET.forEach(function (a) { (grp[a.g] = grp[a.g] || []).push(a); });
    var dolap = Object.keys(grp).map(function (g) {
      return '<div class="as-grp">' + X(g) + '</div>' + grp[g].map(function (a) {
        var cl = ''; if (K) { if (K.dogru[a.k]) cl = ' dogru'; else if (K.eksik[a.k]) cl = ' eksik'; else if (K.yanlis[a.k]) cl = ' yanlis'; }
        return '<button type="button" class="as-alet' + cl + '" data-alet="' + a.k + '" aria-pressed="' + (!!S.secim[a.k]) + '" title="' + X(a.d) + '">' + ikon(a.cz) + X(a.ad) + '</button>';
      }).join('');
    }).join('');
    return '<div class="as-g"><div class="card"><span class="k">alet dolabı · ' + V.ALET.length + ' alet</span><h2>' + X(t.ad) + ' tepsisi</h2><p class="sub">İşlemi seç, gereken aletlere dokunup tepsiye koy, sonra kontrol et. Alete uzun bakınca ne işe yaradığını görürsün.</p>' +
      '<div class="seg" style="margin-bottom:12px">' + V.TEPSI.map(function (x) { return '<button type="button" class="chip" data-tepsi="' + x.k + '" aria-pressed="' + (x.k === S.tepsiK) + '">' + X(x.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="as-dolap">' + dolap + '</div></div>' +
      '<div><div class="as-tepsi"><div class="yer">' + sec.map(function (k) { var a = V.alet(k); return a ? ikon(a.cz) : ''; }).join('') + '</div>' + (sec.length ? '' : '<div class="bos">tepsi boş · dolaptan alet seç</div>') + '</div>' +
      '<div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap"><button type="button" class="btn t" data-tepsi-kontrol' + (sec.length ? '' : ' disabled') + '>Kontrol et</button><button type="button" class="btn g" data-tepsi-bosalt>Tepsiyi boşalt</button><span class="chip">' + sec.length + ' alet</span></div>' +
      '<div data-tepsi-sonuc>' + (K ? K.html : C.mineDer('Her tepsi temel setle başlar: <b>ayna, sond, presel</b>. Sonra işleme özgü aletler gelir.', { ayna: true })) + '</div></div></div>';
  };
  var tepsiKontrol = function () {
    var t = tepsi(), sec = S.secim, K = { dogru: {}, eksik: {}, yanlis: {}, fazla: [] }, nG = t.g.length, bul = 0, yanl = 0;
    t.g.forEach(function (k) { if (sec[k]) { K.dogru[k] = 1; bul++; } else K.eksik[k] = 1; });
    t.u.forEach(function (k) { if (sec[k]) K.dogru[k] = 1; });
    Object.keys(sec).forEach(function (k) { if (!sec[k] || K.dogru[k]) return; if (t.y.indexOf(k) >= 0) { K.yanlis[k] = 1; yanl++; } else { K.yanlis[k] = 1; K.fazla.push(k); } });
    var pct = Math.max(0, Math.round((bul - yanl - K.fazla.length * .5) / nG * 100));
    var ad = function (o) { return Object.keys(o).map(function (k) { return V.alet(k).ad; }).join(', '); };
    var items = [[!Object.keys(K.eksik).length, Object.keys(K.eksik).length ? 'Eksik: ' + X(ad(K.eksik)) : 'Gerekli aletlerin hepsi tepside'], [!yanl, yanl ? 'Bu işlemde olmamalı: ' + X(t.y.filter(function (k) { return sec[k]; }).map(function (k) { return V.alet(k).ad; }).join(', ')) : 'Yanlış işleme ait alet yok']];
    if (K.fazla.length) items.push([false, 'Gereksiz: ' + X(K.fazla.map(function (k) { return V.alet(k).ad; }).join(', '))]);
    if (t.u.length) items.push([true, 'İsteğe bağlı (hekime göre): ' + X(t.u.map(function (k) { return V.alet(k).ad; }).join(', '))]);
    K.html = C.karne(pct, t.ad, items, X(t.not));
    S.kontrol = K; C.kaydet('asistan', 'tepsi', pct);
    boya();
  };

  /* ---------- DÖRT EL ---------- */
  var BOLGE = [['operator', 'Operatör (hekim)', '#2E64B8'], ['statik', 'Statik', '#8796A6'], ['asistan', 'Asistan', '#F28B8B'], ['transfer', 'Transfer', '#F7C948']];
  var aralik = function (r) { var a = r[0], b = r[1], o = []; for (var h = a; h !== b; h = h % 12 + 1) o.push(h === 0 ? 12 : h); return o; };
  var saatBolge = function (h) { h = h - 1 || 12; var Z = V.DORTEL[S.el]; for (var i = 0; i < BOLGE.length; i++) if (aralik(Z[BOLGE[i][0]]).indexOf(h) >= 0) return BOLGE[i]; return null; };
  var saatSVG = function () {
    var s = '<svg viewBox="-170 -170 340 340" role="img" aria-label="Dört el tekniği saat diyagramı; hasta başı saat 12">';
    for (var h = 1; h <= 12; h++) {
      var a0 = (h - 1) * 30 - 90, a1 = h * 30 - 90, r = 150, ri = 62, b = saatBolge(h), goster = S.dyan[b ? b[0] : ''] || S.dsor === 'bitti';
      var p = function (a, rr) { return (Math.cos(a * Math.PI / 180) * rr).toFixed(1) + ' ' + (Math.sin(a * Math.PI / 180) * rr).toFixed(1); };
      s += '<path class="as-dilim" data-saat="' + h + '" d="M' + p(a0, ri) + 'L' + p(a0, r) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(a1, r) + 'L' + p(a1, ri) + 'A' + ri + ' ' + ri + ' 0 0 0 ' + p(a0, ri) + 'Z" fill="' + (goster && b ? b[2] : '#F4F8F8') + '" fill-opacity="' + (goster ? .85 : 1) + '" stroke="#fff" stroke-width="2.5"/>';
      var ta = (h * 30 - 90) * Math.PI / 180;
      s += '<text x="' + (Math.cos(ta) * 162).toFixed(1) + '" y="' + (Math.sin(ta) * 162 + 4).toFixed(1) + '" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700" fill="#3D4866">' + (h === 12 ? 12 : h) + '</text>';
    }
    s += '<ellipse cx="0" cy="0" rx="42" ry="54" fill="#F3D9A6" stroke="#0D1838" stroke-width="3"/><ellipse cx="0" cy="-34" rx="30" ry="18" fill="#6B4A2E"/><path d="M-10 26 q10 6 20 0" stroke="#0D1838" stroke-width="2.4" fill="none"/><text x="0" y="74" text-anchor="middle" font-family="Caveat,cursive" font-size="16" fill="#0D1838">hasta (baş saat 12)</text>';
    s += '<g class="as-transfer" opacity="0"><circle r="7" fill="#fff" stroke="#0D1838" stroke-width="2.4"/><path d="M-10 0 h20" stroke="#8796A6" stroke-width="3"/></g>';
    return s + '</svg>';
  };
  var dortelBoya = function () {
    var Z = V.DORTEL[S.el], bitti = S.dsor === 'bitti';
    var soru = bitti ? '<b class="ok">Bütün bölgeler doğru yerleşti.</b>' : S.dsor ? 'Şimdi <b>' + X(BOLGE.filter(function (b) { return b[0] === S.dsor; })[0][1]) + ' bölgesine</b> ait bir dilime dokun.' : 'Başlamak için düğmeye bas.';
    return '<div class="as-g"><div class="card as-saat"><span class="k">dört el tekniği · üstten görünüm</span><h2>Saat bölgeleri</h2>' +
      '<div class="seg" style="margin:8px 0 12px"><button type="button" class="chip" data-el="sag" aria-pressed="' + (S.el === 'sag') + '">Sağ elini kullanan hekim</button><button type="button" class="chip" data-el="sol" aria-pressed="' + (S.el === 'sol') + '">Sol elini kullanan hekim</button></div>' +
      saatSVG() + '<div class="an-olay" style="margin-top:12px" data-dsor>' + soru + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn t" data-dortel-bas>' + (S.dsor ? 'Yeniden başla' : 'Başla') + '</button><button type="button" class="btn g" data-transfer' + (bitti ? '' : ' disabled') + '>Alet transferini izle</button></div></div>' +
      '<div class="card"><h3>Bölgeler (' + (S.el === 'sag' ? 'sağ' : 'sol') + ' elini kullanan hekim)</h3><div class="opts" style="margin:8px 0 14px">' + BOLGE.map(function (b) { var g = S.dyan[b[0]] || bitti; return '<div class="opt" style="cursor:default"><b style="background:' + b[2] + ';color:#0D1838">' + (g ? '✓' : '?') + '</b><span><strong>' + X(b[1]) + '</strong>' + (g ? ': saat ' + Z[b[0]][0] + '–' + Z[b[0]][1] : '') + '</span></div>'; }).join('') + '</div>' +
      '<h3>Kurallar</h3><ul class="sub" style="padding-left:18px">' + V.DORTEL.kural.map(function (k) { return '<li>' + X(k) + '</li>'; }).join('') + '</ul></div></div>';
  };
  var dortelSoru = function () { var kal = BOLGE.map(function (b) { return b[0]; }).filter(function (k) { return !S.dyan[k]; }); S.dsor = kal.length ? kal[Math.floor(Math.random() * kal.length)] : 'bitti'; };
  var transfer = function () {
    var g = el.querySelector('.as-transfer'); if (!g) return;
    var Z = V.DORTEL[S.el], ac = function (h) { var a = (h * 30 - 90) * Math.PI / 180; return [Math.cos(a) * 112, Math.sin(a) * 112]; };
    var orta = function (r) { return r[0] + ((r[1] - r[0] + 12) % 12 || 12) / 2; };
    var yol = [ac(orta(Z.asistan)), ac(orta(Z.transfer)), [0, 70], ac(orta(Z.operator))];
    g.setAttribute('opacity', 1); var t0 = performance.now(), T = C.RM ? 1 : 2600;
    var adim = function (now) {
      var u = Math.min(1, (now - t0) / T), seg = Math.min(2, Math.floor(u * 3)), lu = u * 3 - seg, a = yol[seg], b = yol[seg + 1];
      g.setAttribute('transform', 'translate(' + (a[0] + (b[0] - a[0]) * lu).toFixed(1) + ' ' + (a[1] + (b[1] - a[1]) * lu).toFixed(1) + ')');
      if (u < 1) requestAnimationFrame(adim); else C.toast('Alet asistan bölgesinden, hastanın çenesi altındaki transfer bölgesinden geçerek hekimin eline ulaştı.');
    };
    requestAnimationFrame(adim);
  };

  /* ---------- STERİLİZASYON ---------- */
  var sterilBoya = function () {
    var dogru = V.STERIL.map(function (s) { return s.k; }), karisik = S.karisik || (S.karisik = C.shuffle(dogru)), biten = S.sira.length === dogru.length;
    var spBitti = Object.keys(S.spYer).length === S.spHavuz.length;
    var h = '<div class="as-g"><div><div class="card"><span class="k">1 · alet işleme</span><h2>Doğru sıra</h2><p class="sub">Kirli aletin yolculuğunu sırayla dokunarak diz.</p><div class="as-sira">' +
      karisik.map(function (k) {
        var s = V.STERIL.filter(function (x) { return x.k === k; })[0], i = S.sira.indexOf(k), cl = i >= 0 ? (biten ? (dogru[i] === k ? ' ok' : ' no') : ' yerde') : '';
        return '<button type="button" class="as-adim' + cl + '" data-steril="' + k + '"' + (i >= 0 ? ' disabled' : '') + '><b>' + (i >= 0 ? i + 1 : '·') + '</b><span><strong>' + X(s.ad) + '</strong>' + (biten ? '<br><small>' + X(s.d) + '</small>' : '') + '</span></button>';
      }).join('') + '</div>' + (biten ? '<div style="margin-top:10px">' + S.siraKarne + '</div><button type="button" class="btn g s" style="margin-top:10px" data-steril-yeni>Yeniden diz</button>' : '') + '</div>' +
      '<div class="card" style="margin-top:16px"><span class="k">2 · Spaulding sınıflaması</span><h2>Hangi işlem gerekir?</h2><p class="sub">Aleti seç, sonra kutusuna dokun.</p>' +
      '<div class="seg">' + S.spHavuz.map(function (k) { var a = V.alet(k); if (S.spYer[k]) return ''; return '<button type="button" class="chip" data-sp-alet="' + k + '" aria-pressed="' + (S.spSec === k) + '">' + X(a.ad) + '</button>'; }).join('') + (spBitti ? '<span class="chip on">hepsi yerleşti</span>' : '') + '</div>' +
      '<div class="as-kova">' + V.SPAULDING.map(function (s) { return '<button type="button" data-sp-kova="' + s.k + '"' + (S.spSec ? ' class="hedef"' : '') + '><b>' + X(s.ad) + '</b><small>' + X(s.d) + '</small><span class="as-is">' + X(s.is) + '</span><span class="seg">' + S.spHavuz.filter(function (k) { return S.spYer[k] === s.k; }).map(function (k) { var ok = s.ornek.indexOf(k) >= 0; return '<span class="chip" style="border-color:' + (ok ? 'var(--ok)' : 'var(--bad)') + '">' + (ok ? '✓ ' : '✕ ') + X(V.alet(k).ad) + '</span>'; }).join('') + '</span></button>'; }).join('') + '</div></div></div>';
    h += '<div><div class="card as-oto"><span class="k">3 · otoklav</span><h2>Bir döngü izle</h2><div data-oto-svg>' + otoSVG(0, 0) + '</div><div class="as-faz">' + V.OTOKLAV.map(function (f, i) { return '<div data-faz="' + i + '">' + X(f.ad) + '</div>'; }).join('') + '</div>' +
      '<div class="an-olay" style="margin-top:10px" data-oto-metin>Düğmeye bas: hazne havası çekilir, buhar basıncı yükselir, sterilizasyon süresi tutulur, sonra kurutma.</div><div style="margin-top:10px"><button type="button" class="btn t" data-oto-bas>Döngüyü başlat</button></div><div data-oto-soru></div></div>' +
      '<div class="card" style="margin-top:16px"><span class="k">4 · izleme</span><h3>Sterilizasyon nasıl kanıtlanır?</h3><div class="opts">' + V.IZLEME.map(function (z) { return '<div class="opt" style="cursor:default"><b>' + X(z.ad[0]) + '</b><span><strong>' + X(z.ad) + '</strong>: ' + X(z.d) + '</span></div>'; }).join('') + '</div><p class="alt">' + X(V.UYARI) + '</p></div></div></div>';
    return h;
  };
  /* otoklav çizimi: u = döngü ilerlemesi 0..1, faz */
  var otoSVG = function (u, f) {
    var T = [24, 24, 60, 134, 134, 100, 60], P = [0, -0.8, 0, 2.1, 2.1, 0.2, -0.8];
    var noktalar = ''; var n = 60;
    for (var i = 0; i <= n * u; i++) { var x = i / n, sx = 212 + x * 270, tv = egri(T, x), sy = 190 - (tv - 20) / 120 * 150; noktalar += (i ? 'L' : 'M') + sx.toFixed(1) + ' ' + sy.toFixed(1); }
    var tNow = Math.round(egri(T, u)), pNow = egri(P, u).toFixed(1);
    return '<svg viewBox="0 0 500 230" role="img" aria-label="Otoklav ve sıcaklık eğrisi">' +
      '<rect x="14" y="40" width="150" height="150" rx="16" fill="#EEF2F5" stroke="#0D1838" stroke-width="3.5"/><circle cx="74" cy="115" r="46" fill="#C9D3DC" stroke="#0D1838" stroke-width="3"/>' +
      '<circle cx="74" cy="115" r="34" fill="' + (u > 0 && u < 1 ? '#DDEFF8' : '#9FB0BF') + '"/>' +
      '<g opacity="' + (u > 0 ? 1 : .4) + '"><rect x="56" y="104" width="36" height="22" rx="3" fill="#fff" stroke="#0D1838" stroke-width="1.6"/><path d="M58 112 h32" stroke="' + (u >= .42 ? '#23895A' : '#E8B04A') + '" stroke-width="4"/></g>' +
      '<rect x="128" y="58" width="28" height="18" rx="3" fill="#0D1838"/><text x="142" y="71" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" fill="#7FF0C8">' + tNow + '°</text>' +
      '<text x="142" y="96" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" fill="#3D4866">' + pNow + ' bar</text>' +
      '<g font-family="JetBrains Mono,monospace" font-size="9" fill="#66728F"><text x="216" y="36">°C</text><text x="206" y="54" text-anchor="end">134</text><text x="206" y="194" text-anchor="end">20</text></g>' +
      '<path d="M212 40 V190 H482" stroke="#BFD6D2" stroke-width="1.5" fill="none"/><path d="M212 50.5 H482" stroke="#F28B8B" stroke-dasharray="4 4" stroke-width="1.2"/>' +
      '<path d="' + noktalar + '" stroke="#1F9E92" stroke-width="3.5" fill="none" stroke-linejoin="round"/>' +
      '<text x="347" y="212" text-anchor="middle" font-family="Caveat,cursive" font-size="16" fill="#3D4866">döngü süresi (temsilî)</text></svg>';
  };
  var egri = function (A, x) { var n = A.length - 1, p = x * n, i = Math.min(n - 1, Math.floor(p)), t = p - i; return A[i] + (A[i + 1] - A[i]) * (t * t * (3 - 2 * t)); };
  var otoBas = function () {
    if (S.oto) return; var top = 0; V.OTOKLAV.forEach(function (f) { top += f.s; });
    var t0 = performance.now(), T = C.RM ? 400 : 9000; S.oto = 1;
    var adim = function (now) {
      var u = Math.min(1, (now - t0) / T), acc = 0, f = 0;
      for (var i = 0; i < V.OTOKLAV.length; i++) { if (u * top >= acc) f = i; acc += V.OTOKLAV[i].s; }
      var svg = el.querySelector('[data-oto-svg]'); if (!svg) { S.oto = null; return; }
      svg.innerHTML = otoSVG(u, f);
      el.querySelectorAll('[data-faz]').forEach(function (d, i) { d.className = i === f && u < 1 ? 'on' : i < f || u >= 1 ? 'bitti' : ''; });
      el.querySelector('[data-oto-metin]').innerHTML = '<b>' + X(V.OTOKLAV[f].ad) + '</b>: ' + X(V.OTOKLAV[f].d);
      if (u < 1) requestAnimationFrame(adim);
      else { S.oto = null; otoSoru(); }
    };
    requestAnimationFrame(adim);
  };
  var OTO_S = [
    ['Döngü bitti ama paketlerden birinin içi nemli görünüyor. Ne yaparsın?', ['Kurusun diye tezgâha bırakır, sonra kullanırım', 'Steril saymaz, yeniden paketleyip işleme alırım', 'Hemen kullanırım; yüksek sıcaklıkta kaldı', 'Dezenfektanla silerim'], 1, 'Islak paketten mikroorganizmalar kılcal yolla içeri geçebilir. Islak, yırtık ya da yere düşmüş paket steril sayılmaz.'],
    ['Paketin dışındaki indikatör bant renk değiştirmemiş. Ne yaparsın?', ['Paketi kullanırım; içi muhtemelen sterildir', 'Paketi kullanmam, döngüyü ve cihazı kontrol ettiririm', 'Bantı değiştiririm', 'Paketi açıp içine bakarım'], 1, 'Renk değiştirmeyen indikatör, koşulların sağlanmadığını düşündürür; paket yeniden işlenir ve cihazın kayıtları incelenir.'],
    ['Biyolojik testte üreme oldu. İlk yapılacak hangisi?', ['Hiçbir şey; tek seferlik olabilir', 'Cihazı kullanımdan çekmek, sorumluya bildirmek ve o döngüden sonraki paketleri geri toplamak', 'Testi yarın tekrarlamak, cihazı kullanmaya devam etmek', 'Paketleri bir kez daha otoklava koymak'], 1, 'Biyolojik testte üreme sterilizasyonun başarısız olabileceğini gösterir; kurum protokolüne göre cihaz durdurulur ve etkilenen paketler geri çağrılır.']
  ];
  var otoSoru = function () {
    var q = OTO_S[Math.floor(Math.random() * OTO_S.length)], kut = el.querySelector('[data-oto-soru]'); if (!kut) return;
    kut.innerHTML = '<div style="margin-top:12px"><b>' + X(q[0]) + '</b><div class="opts" style="margin-top:8px">' + q[1].map(function (o, i) { return '<button type="button" class="opt" data-oto-cev="' + i + '"><b>' + C.harf(i) + '</b>' + X(o) + '</button>'; }).join('') + '</div></div>';
    kut.dataset.q = OTO_S.indexOf(q);
  };
  var sterilPuan = function () {
    var p1 = S.siraPuan == null ? 0 : S.siraPuan, ok = 0, n = S.spHavuz.length;
    S.spHavuz.forEach(function (k) { var s = V.SPAULDING.filter(function (x) { return x.k === S.spYer[k]; })[0]; if (s && s.ornek.indexOf(k) >= 0) ok++; });
    var p2 = Object.keys(S.spYer).length === n ? ok / n * 100 : 0;
    C.kaydet('asistan', 'steril', (p1 + p2) / 2);
  };

  /* ---------- MATERYAL ---------- */
  var mat = function () { return V.MATERYAL.filter(function (m) { return m.k === S.mat; })[0]; };
  var HIZ = 3; /* simülasyon hızı: 1 sn = 3 sn */
  var kaseSVG = function (m, durum) {
    /* durum: 'bos' | 'toz' | 'kar' | 'hazir' | 'mat' */
    var dolgu = durum === 'bos' ? '' : durum === 'toz' ? '<g fill="' + m.renk[0] + '">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<circle cx="' + (64 + (i * 37) % 72) + '" cy="' + (88 + (i * 13) % 14) + '" r="' + (3 + i % 3) + '"/>'; }).join('') + '</g>' :
      '<ellipse cx="100" cy="92" rx="56" ry="12" fill="' + (durum === 'mat' ? m.renk[1] : m.renk[0]) + '"/>' + (durum === 'hazir' || durum === 'kar' ? '<ellipse cx="86" cy="89" rx="20" ry="4" fill="#fff" opacity="' + (durum === 'hazir' ? .8 : .45) + '"/>' : '') + (durum === 'kar' ? '<path d="M60 92 q20 -8 40 0 t40 0" stroke="' + m.renk[1] + '" stroke-width="3" fill="none"/>' : '');
    return '<svg viewBox="0 0 200 160" aria-hidden="true"><ellipse cx="100" cy="146" rx="70" ry="8" fill="#0D1838" opacity=".1"/>' +
      '<path d="M30 90 C30 150 170 150 170 90 Z" fill="#9BD3A8" stroke="#0D1838" stroke-width="3.5"/>' + dolgu +
      '<ellipse cx="100" cy="90" rx="70" ry="16" fill="none" stroke="#0D1838" stroke-width="3.5"/>' +
      '<g class="as-spatul" style="transform-origin:100px 90px;' + (durum === 'kar' && !C.RM ? 'animation:don 1s linear infinite' : '') + '"><path d="M100 90 L150 30" stroke="#8796A6" stroke-width="7" stroke-linecap="round"/><path d="M150 30 L160 18" stroke="#0D1838" stroke-width="5" stroke-linecap="round"/></g></svg>';
  };
  var materyalBoya = function () {
    var m = mat(), t = m.t, M = S.mx, top = t.s * 1.1;
    var yuz = function (v) { return (v / top * 100).toFixed(2) + '%'; };
    var zaman = '<div class="as-zaman"><div class="p" style="left:0;width:' + yuz(t.k) + ';background:#EAF2FC"><span style="color:#2E64B8">karıştır</span></div><div class="p" style="left:' + yuz(t.k) + ';width:' + yuz(t.c - t.k) + ';background:#E2F4EA"><span style="color:#23895A">çalışma süresi</span></div><div class="p" style="left:' + yuz(t.c) + ';width:' + yuz(t.s - t.c) + ';background:#FFF4DC"><span style="color:#8A6200">sertleşme</span></div><div class="p" style="left:' + yuz(t.s) + ';right:0;background:#FBE9E6"><span style="color:#C9483B">sert</span></div><div class="imlec" data-imlec style="left:' + (M ? yuz(M.zaman) : '0%') + '"></div></div>';
    var sure = function (s) { return Math.floor(s / 60) + ':' + ('0' + Math.round(s % 60)).slice(-2); };
    var adim = !M ? 'bas' : M.bitti ? 'son' : M.karisti ? 'yerlestir' : 'karistir';
    return '<div class="as-g"><div class="card"><span class="k">materyal karıştırma · simülasyon (×' + HIZ + ' hız)</span><h2>' + X(m.ad) + '</h2>' +
      '<div class="seg" style="margin:8px 0 14px">' + V.MATERYAL.map(function (x) { return '<button type="button" class="chip" data-mat="' + x.k + '" aria-pressed="' + (x.k === S.mat) + '">' + X(x.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="as-mx"><div data-kase>' + kaseSVG(m, !M ? 'toz' : M.durum) + '</div><div><div class="as-sayac" data-sayac>' + (M ? sure(M.zaman) : '0:00') + '</div><p class="sub" style="margin:4px 0 10px">Hedef kıvam: ' + X(m.kivam) + '</p>' + zaman +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
      (adim === 'bas' ? '<button type="button" class="btn t" data-mx="bas">Karıştırmaya başla</button>' : '') +
      (adim === 'karistir' ? '<button type="button" class="btn t" data-mx="karisti">Karıştırmayı bitir</button>' : '') +
      (adim === 'yerlestir' ? '<button type="button" class="btn t" data-mx="yerlestir">' + (m.k === 'aljinat' || m.k === 'asilikon' ? 'Kaşığa doldur, ağza yerleştir' : 'Uygula') + '</button>' : '') +
      (adim === 'son' ? '<button type="button" class="btn g" data-mx="yeni">Yeniden dene</button>' : '') + '</div></div></div>' +
      '<div data-mx-sonuc style="margin-top:14px">' + (M && M.html ? M.html : '') + '</div></div>' +
      '<div class="card"><h3>Bilmen gerekenler</h3><p class="sub">' + X(m.ipucu) + '</p><div class="opts">' +
      '<div class="opt" style="cursor:default"><b>1</b><span>Karıştırma: 0–' + sure(t.k) + '</span></div><div class="opt" style="cursor:default"><b>2</b><span>Çalışma süresi sonu: ' + sure(t.c) + '</span></div><div class="opt" style="cursor:default"><b>3</b><span>Sertleşme: yaklaşık ' + sure(t.s) + '</span></div></div><p class="alt">' + X(V.UYARI) + '</p></div></div>';
  };
  var mxTik = function () {
    var M = S.mx; if (!M || M.bitti) return;
    var m = mat(), now = performance.now(); M.zaman = (now - M.t0) / 1000 * HIZ;
    if (M.karisti && M.zaman >= m.t.c && m.k === 'cis') M.durum = 'mat';
    if (M.zaman > m.t.s * 1.08) { mxBitir('gec-son'); return; }
    var s = el.querySelector('[data-sayac]'), i = el.querySelector('[data-imlec]');
    if (s) s.textContent = Math.floor(M.zaman / 60) + ':' + ('0' + Math.floor(M.zaman % 60)).slice(-2);
    if (i) i.style.left = (M.zaman / (m.t.s * 1.1) * 100).toFixed(2) + '%';
    var k = el.querySelector('[data-kase]'); if (k && M.sonDurum !== M.durum) { k.innerHTML = kaseSVG(m, M.durum); M.sonDurum = M.durum; }
    M.raf = requestAnimationFrame(mxTik);
  };
  var mxBitir = function (neden) {
    var M = S.mx, m = mat(), t = m.t, items = [], pct = 0;
    M.bitti = true; cancelAnimationFrame(M.raf);
    var kOk = M.kSure >= t.k * .75 && M.kSure <= t.k * 1.35, yOk = M.ySure != null && M.ySure <= t.c;
    var fmt = function (s) { return Math.round(s) + ' sn'; };
    items.push([kOk, M.kSure == null ? 'Karıştırma bitirilmedi' : 'Karıştırma ' + fmt(M.kSure) + (kOk ? ' (uygun)' : M.kSure < t.k * .75 ? ' (erken)' : ' (uzun)')]);
    items.push([yOk, M.ySure == null ? 'Madde sertleşti, uygulanmadı' : 'Uygulama ' + fmt(M.ySure) + (yOk ? ': çalışma süresi içinde' : ': çalışma süresi geçmişti')]);
    pct = (kOk ? 50 : 15) + (yOk ? 50 : 0);
    var not = !kOk && M.kSure != null && M.kSure < t.k * .75 ? m.hata.erken : !yOk ? m.hata.gec : 'Doğru zamanlama. ' + m.ipucu;
    M.html = C.karne(pct, m.ad, items, X(not)); M.durum = yOk ? 'hazir' : 'mat';
    C.kaydet('asistan', 'materyal', pct);
    boya();
  };

  /* ---------- HASTA KABULÜ ---------- */
  var kabulBoya = function () {
    var H = V.HASTA[S.hasta], R = S.hSonuc;
    var av = '<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="24" r="12" fill="#F3D9A6" stroke="#0D1838" stroke-width="2.4"/><path d="M12 58c3-13 10-18 20-18s17 5 20 18" fill="#E3D8F4" stroke="#0D1838" stroke-width="2.4"/></svg>';
    return '<div class="as-g"><div class="card"><span class="k">hasta kabulü · ' + (S.hasta + 1) + '/' + V.HASTA.length + '</span><div class="as-hasta"><div class="av">' + av + '</div><div><h2>' + X(H.ad) + '</h2><p class="sub" style="margin:0">' + X(H.not) + '</p></div></div>' +
      '<div class="alt" style="background:#fff;border-color:var(--line-2);color:var(--ink)"><b>Anamnez formundan:</b><ul style="margin:6px 0 0;padding-left:18px">' + H.bilgi.map(function (b) { return '<li>' + X(b) + '</li>'; }).join('') + '</ul></div>' +
      '<p class="sub" style="margin-top:12px">Dosyada işaretlenmesi gereken durumları seç. Hiçbiri yoksa "Bilinen hastalığı yok"u seç.</p>' +
      '<div class="as-bayrak">' + V.ANAMNEZ.map(function (a) {
        var cl = ''; if (R) cl = H.dogru.indexOf(a.k) >= 0 ? (S.bayrak[a.k] ? ' dogru' : ' eksik') : (S.bayrak[a.k] ? ' yanlis' : '');
        return '<button type="button" data-bayrak="' + a.k + '" aria-pressed="' + (!!S.bayrak[a.k]) + '" class="' + cl + '"' + (R ? ' disabled' : '') + '>' + X(a.ad) + (R && (S.bayrak[a.k] || H.dogru.indexOf(a.k) >= 0) ? '<br><span class="as-is">' + X(V.ANAMNEZ_IS[a.is]) + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' + (R ? (S.hasta < V.HASTA.length - 1 ? '<button type="button" class="btn t" data-hasta-sonraki>Sonraki hasta →</button>' : '<button type="button" class="btn g" data-hasta-bas>Baştan</button>') : '<button type="button" class="btn t" data-hasta-kontrol>Dosyayı kaydet</button>') + '</div></div>' +
      '<div class="card"><h3>Ne yapılır?</h3><div data-hasta-sonuc>' + (R ? R : C.mineDer('Asistan tanı koymaz, ilacı kesmez ya da başlatmaz: <b>bilgiyi eksiksiz toplar ve hekime iletir</b>. Bazı bilgiler ise yalnız standart önlem gerektirir.', { salla: false })) + '</div>' +
      '<p class="alt" style="margin-top:12px">Hasta bilgileri gizlidir; yalnız tedavi ekibiyle paylaşılır. Anamnez her yeni seansta güncellenir.</p></div></div>';
  };
  var kabulKontrol = function () {
    var H = V.HASTA[S.hasta], dogru = 0, yanlis = 0;
    V.ANAMNEZ.forEach(function (a) { var sec = !!S.bayrak[a.k], ger = H.dogru.indexOf(a.k) >= 0; if (sec && ger) dogru++; else if (sec && !ger) yanlis++; });
    var pct = Math.max(0, Math.round((dogru - yanlis) / H.dogru.length * 100)); S.hPuan[S.hasta] = pct;
    S.hSonuc = C.karne(pct, H.ad, H.dogru.map(function (k) { var a = V.ANAMNEZ.filter(function (x) { return x.k === k; })[0]; return [!!S.bayrak[k], '<b>' + X(a.ad) + '</b>: ' + X(a.d)]; }).concat(yanlis ? [[false, 'Formda olmayan ' + yanlis + ' durum işaretlendi.']] : []));
    var top = 0, n = 0; S.hPuan.forEach(function (p) { if (p != null) { top += p; n++; } });
    C.kaydet('asistan', 'kabul', top / V.HASTA.length);
    boya();
  };

  /* ---------- çatı ---------- */
  var ALT = [['tepsi', 'Tepsi hazırla'], ['dortel', 'Dört el'], ['steril', 'Sterilizasyon'], ['materyal', 'Materyal karıştırma'], ['kabul', 'Hasta kabulü']];
  var boya = function () {
    var h = '<div class="as-alt seg">' + ALT.map(function (a) { return '<button type="button" class="chip" data-as-alt="' + a[0] + '" aria-pressed="' + (alt === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div>';
    h += alt === 'tepsi' ? tepsiBoya() : alt === 'dortel' ? dortelBoya() : alt === 'steril' ? sterilBoya() : alt === 'materyal' ? materyalBoya() : kabulBoya();
    el.querySelector('[data-as]').innerHTML = h;
  };
  var tikla = function (e) {
    var t = e.target, a;
    if ((a = t.closest('[data-as-alt]'))) { if (S.mx && !S.mx.bitti) { cancelAnimationFrame(S.mx.raf); S.mx = null; } alt = a.getAttribute('data-as-alt'); boya(); DN.bridgeSend(); return; }
    /* tepsi */
    if ((a = t.closest('[data-tepsi]'))) { S.tepsiK = a.getAttribute('data-tepsi'); S.secim = {}; S.kontrol = null; boya(); return; }
    if ((a = t.closest('[data-alet]'))) { var k = a.getAttribute('data-alet'); S.secim[k] = !S.secim[k]; S.kontrol = null; boya(); var b = el.querySelector('[data-alet="' + k + '"]'); if (b) b.focus(); return; }
    if (t.closest('[data-tepsi-kontrol]')) { tepsiKontrol(); return; }
    if (t.closest('[data-tepsi-bosalt]')) { S.secim = {}; S.kontrol = null; boya(); return; }
    /* dört el */
    if ((a = t.closest('[data-el]'))) { S.el = a.getAttribute('data-el'); S.dyan = {}; S.dsor = null; boya(); return; }
    if (t.closest('[data-dortel-bas]')) { S.dyan = {}; dortelSoru(); boya(); return; }
    if ((a = t.closest('[data-saat]')) && S.dsor && S.dsor !== 'bitti') {
      var bl = saatBolge(+a.getAttribute('data-saat')), ok = bl && bl[0] === S.dsor;
      if (ok) { S.dyan[S.dsor] = 1; S.dhata = S.dhata || 0; dortelSoru(); if (S.dsor === 'bitti') C.kaydet('asistan', 'dortel', Math.max(40, 100 - (S.dhata || 0) * 15)); boya(); C.live('Doğru.'); }
      else { S.dhata = (S.dhata || 0) + 1; C.toast('Bu dilim ' + (bl ? bl[1] + ' bölgesinde' : 'bir bölgede değil') + '. Tekrar dene.'); }
      return;
    }
    if (t.closest('[data-transfer]')) { transfer(); return; }
    /* sterilizasyon */
    if ((a = t.closest('[data-steril]'))) {
      S.sira.push(a.getAttribute('data-steril'));
      if (S.sira.length === V.STERIL.length) { var dg = 0; S.sira.forEach(function (k, i) { if (V.STERIL[i].k === k) dg++; }); S.siraPuan = dg / V.STERIL.length * 100; S.siraKarne = C.karne(S.siraPuan, 'Alet işleme sırası', [[dg === V.STERIL.length, dg + '/' + V.STERIL.length + ' adım doğru yerde']], 'Kural: kirliden temize tek yönlü akış. Temizlenmemiş alet sterilize edilemez; kan ve doku artığı buharın yüzeye ulaşmasını engeller.'); sterilPuan(); }
      boya(); return;
    }
    if (t.closest('[data-steril-yeni]')) { S.sira = []; S.karisik = null; S.siraKarne = null; boya(); return; }
    if ((a = t.closest('[data-sp-alet]'))) { S.spSec = a.getAttribute('data-sp-alet'); boya(); return; }
    if ((a = t.closest('[data-sp-kova]')) && S.spSec) { S.spYer[S.spSec] = a.getAttribute('data-sp-kova'); S.spSec = null; sterilPuan(); boya(); return; }
    if (t.closest('[data-oto-bas]')) { otoBas(); return; }
    if ((a = t.closest('[data-oto-cev]'))) {
      var kut = el.querySelector('[data-oto-soru]'), q = OTO_S[+kut.dataset.q], i = +a.getAttribute('data-oto-cev');
      kut.querySelectorAll('[data-oto-cev]').forEach(function (b, j) { b.disabled = true; if (j === q[2]) b.classList.add('dogru'); else if (j === i) b.classList.add('yanlis'); });
      kut.insertAdjacentHTML('beforeend', '<p class="sub" style="margin-top:8px">' + X(q[3]) + '</p>'); return;
    }
    /* materyal */
    if ((a = t.closest('[data-mat]'))) { if (S.mx) cancelAnimationFrame(S.mx.raf); S.mat = a.getAttribute('data-mat'); S.mx = null; boya(); return; }
    if ((a = t.closest('[data-mx]'))) {
      var ne = a.getAttribute('data-mx');
      if (ne === 'bas') { S.mx = { t0: performance.now(), zaman: 0, durum: 'kar', kSure: null, ySure: null }; boya(); S.mx.raf = requestAnimationFrame(mxTik); }
      else if (ne === 'karisti') { S.mx.karisti = true; S.mx.kSure = S.mx.zaman; S.mx.durum = 'hazir'; boya(); cancelAnimationFrame(S.mx.raf); S.mx.raf = requestAnimationFrame(mxTik); }
      else if (ne === 'yerlestir') { S.mx.ySure = S.mx.zaman; mxBitir('ok'); }
      else if (ne === 'yeni') { S.mx = null; boya(); }
      return;
    }
    /* hasta kabulü */
    if ((a = t.closest('[data-bayrak]'))) { var bk = a.getAttribute('data-bayrak'); S.bayrak[bk] = !S.bayrak[bk]; if (bk === 'yok' && S.bayrak.yok) S.bayrak = { yok: true }; else if (bk !== 'yok') delete S.bayrak.yok; boya(); return; }
    if (t.closest('[data-hasta-kontrol]')) { kabulKontrol(); return; }
    if (t.closest('[data-hasta-sonraki]')) { S.hasta++; S.bayrak = {}; S.hSonuc = null; boya(); return; }
    if (t.closest('[data-hasta-bas]')) { S.hasta = 0; S.bayrak = {}; S.hSonuc = null; boya(); }
  };

  DN.st.asistan = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      S.spHavuz = C.shuffle(['sond', 'elevator', 'egeler', 'ayna', 'kasik', 'aerator', 'isik', 'gracey', 'apeks']);
      el.innerHTML = '<div data-as></div>'; el.addEventListener('click', tikla); boya();
    },
    show: function (a) { if (a && ALT.some(function (x) { return x[0] === a; })) { alt = a; boya(); } },
    tepsiAc: function (k) { if (!V.TEPSI.some(function (x) { return x.k === k; })) return; S.tepsiK = k; S.secim = {}; S.kontrol = null; alt = 'tepsi'; if (el) boya(); },
    hide: function () { if (S.mx && !S.mx.bitti) { cancelAnimationFrame(S.mx.raf); S.mx = null; } },
    seviye: function () { boya(); },
    ctx: function () {
      var ad = ALT.filter(function (x) { return x[0] === alt; })[0][1], ek = alt === 'tepsi' ? '; seçili işlem ' + tepsi().ad : alt === 'materyal' ? '; materyal ' + mat().ad : '';
      return { sel: { key: 'dentis.asistan.' + alt, title: 'Asistan istasyonu · ' + ad, la: 'Dentis Lab', rows: [], about: 'öğrenci asistan istasyonunda (' + ad + ek + ').' }, chips: alt === 'steril' ? ['Bowie-Dick testi nedir?', 'Islak paket neden steril değil?'] : [] };
    }
  };
})();
