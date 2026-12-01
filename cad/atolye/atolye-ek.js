/* ===================== ACADEX ATÖLYE · EK: arama, ilerleme, tekrar, seri, tema, animasyon (02.12.2026) =====================
   Fonksiyon : 1) Genel arama (Ctrl+K): ders, konu, kavram, alıştırma, CAD Akademi, çizim yöntemi, jüri, araç, not
               2) İlerleme panosu (yeni "İlerleme" ekranı): ders halkaları, 14 günlük XP, ısı haritası, zayıf konular, öneri
               3) Aralıklı tekrar (Leitner, 5 kutu): yanlış cevaplanan sorular otomatik, kavramlar elle eklenir
               4) Not + yer imi her konuda; "kaldığın yerden devam et" kartı
   Motivasyon: 5) Günlük XP hedefi ve seri (üst çubukta alev + bugünün halkası)
   Görsel    : 6) Açık / koyu tema (sistem tercihi varsayılan)   7) Taşmayan menü: "Daha" menüsü, telefonda alt sekme çubuğu
               8) Ders kartları: kapak çizimi (dersin ilk paftası), ilerleme halkası, etiketler
               9) Fakülte sahnesi: odalarda ilerleme rozeti ve ilerledikçe yanan ışık
   Animasyon :10) Ekran geçişleri (View Transitions) ve karttan açılan ders penceresi
              11) Sayıların sayarak artması, çubukların dolması, kaydırdıkça beliren kartlar
              12) Karakter: odaya bakıp zıplar; soru cevabında küçük tepki
   Çekirdeğe dokunmaz; kendi verisini acadex.atolye.ek.* anahtarlarında tutar. Hareket azaltma tercihinde animasyonlar kapanır. */
(function () {
'use strict';
var A = window.ATL, D = document, W = window;
if (!A || !A.K) return;
var K = A.K, X = A.X, $ = A.$, $$ = A.$$;
var RM = function () { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); };
var ls = {
  get: function (k, v) { try { var r = localStorage.getItem('acadex.atolye.ek.' + k); return r == null ? v : JSON.parse(r); } catch (e) { return v; } },
  set: function (k, v) { try { localStorage.setItem('acadex.atolye.ek.' + k, JSON.stringify(v)); } catch (e) { } }
};
var el = function (t, c, h) { var e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
var TRK = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
var trn = function (s) { return String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, function (c) { return TRK[c]; }); };
var gunAnah = function (d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
var GUN_MS = 864e5;
var YIL = { 1: '1. sınıf', 2: '2. sınıf', 3: '3. sınıf', 4: '4. sınıf' };
var IK = {
  ara: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
  ay: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  gunes: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  alev: '<svg viewBox="0 0 24 24"><path d="M12 22c4.4 0 7-2.9 7-6.6 0-3.5-2.3-5.6-3.6-8.4-.4 2-1.4 3.2-2.6 3.8C13 7 11.6 4.3 9 2c.3 3.7-4 6.4-4 11.6C5 18.6 7.9 22 12 22z"/><path d="M12 22c-1.9 0-3.2-1.4-3.2-3.2 0-2 1.8-3.1 2.4-5 1 1.2 1.6 1.6 2.2 1.6.6 1 1.8 2 1.8 3.5 0 1.7-1.3 3.1-3.2 3.1z"/></svg>',
  yildiz: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  kalem: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  kart: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="14" height="13" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v11"/></svg>',
  devam: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  grafik: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  daha: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
};
var NAV_IK = {
  bina: '<path d="M4 21V9l8-5 8 5v12M9 21v-6h6v6"/>', kampanya: '<path d="M5 21V4M5 4l12 4-12 4"/>', dersler: '<path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7"/><path d="M20 5v13h-7"/>',
  alistirma: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', cadakademi: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M7 13l3-3 2 2 4-4"/>', juri: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5"/>',
  araclar: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2"/>', kutuphane: '<path d="M5 4h3v16H5zM10 4h3v16h-3zM15 5l3-1 3 15-3 1z"/>', ilerleme: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
};

/* =========================================================================================
   STİL
   ========================================================================================= */
var css = el('style'); css.id = 'atolye-ek-css';
css.textContent = [
'@property --p{syntax:"<percentage>";inherits:true;initial-value:0%}',
'.ae-ik svg,.ae-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
/* üst çubuk eklemeleri */
'.ae-ust{display:flex;align-items:center;gap:6px;flex:none}',
'.ae-ub{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#E8EEF7;cursor:pointer;transition:background-color .18s,transform .16s var(--ease)}',
'.ae-ub:hover{background:rgba(255,255,255,.14)}.ae-ub:active{transform:scale(.94)}.ae-ub:focus-visible{outline:2px solid var(--sari);outline-offset:2px}',
'.ae-ub svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
'.ae-seri{display:flex;align-items:center;gap:7px;height:36px;padding:0 10px 0 6px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#E8EEF7;cursor:pointer;font:700 13px var(--mono);transition:background-color .18s}',
'.ae-seri:hover{background:rgba(255,255,255,.14)}.ae-seri:focus-visible{outline:2px solid var(--sari);outline-offset:2px}',
'.ae-seri .hl{position:relative;width:28px;height:28px;display:grid;place-items:center}',
'.ae-seri .hl svg.r{position:absolute;inset:0;width:28px;height:28px;transform:rotate(-90deg)}',
'.ae-seri .hl svg.r circle{fill:none;stroke-width:3}.ae-seri .hl svg.r .z{stroke:rgba(255,255,255,.16)}.ae-seri .hl svg.r .d{stroke:var(--sari);stroke-linecap:round;transition:stroke-dashoffset .8s var(--ease)}',
'.ae-seri .hl svg.a{width:15px;height:15px;fill:#9AA4B5;stroke:none}.ae-seri.yandi .hl svg.a{fill:#FF8A3D;filter:drop-shadow(0 0 4px rgba(255,138,61,.7))}',
'.ae-seri small{font:600 10px var(--mono);opacity:.7;display:block;line-height:1}',
'@media (max-width:760px){.ae-seri small{display:none}.ae-ub{width:34px;height:34px}}',
/* menü: Daha + alt çubuk */
'.at-nav{overflow:visible!important;position:relative;min-width:0}',
'.at-nav > .ae-gizli{display:none!important}',
'.ae-daha{flex:none;display:flex;align-items:center;gap:4px;border:0;background:none;color:#C9D6E8;padding:8px 10px;border-radius:9px;font-weight:600;font-size:14px;cursor:pointer}',
'.ae-daha:hover{background:rgba(255,255,255,.08);color:#fff}.ae-daha.on{background:var(--kag);color:var(--lac)}.ae-daha[hidden]{display:none}',
'.ae-daha svg{width:16px;height:16px;fill:currentColor;stroke:none}',
'.ae-menu{position:absolute;z-index:70;min-width:200px;padding:6px;border-radius:12px;background:#fff;color:var(--ink);box-shadow:0 18px 44px rgba(10,20,40,.28);border:1px solid var(--line);display:grid;gap:2px}',
'.ae-menu[hidden]{display:none}',
'.ae-menu button,.ae-menu a{display:flex;align-items:center;gap:10px;border:0;background:none;padding:9px 10px;border-radius:8px;font:600 14px "Instrument Sans",sans-serif;color:var(--ink);text-align:left;text-decoration:none;cursor:pointer}',
'.ae-menu button:hover,.ae-menu a:hover,.ae-menu button:focus-visible{background:var(--kag2)}.ae-menu .on{background:var(--kag2);color:var(--lac)}',
'.ae-menu svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}',
'.at-nav .ae-nik{display:none}',
'@media (max-width:640px){',
' body{padding-bottom:calc(64px + env(safe-area-inset-bottom))}',
' .at-nav{position:fixed!important;left:0;right:0;bottom:0;z-index:75;order:initial!important;flex-basis:auto!important;display:flex;justify-content:space-around;gap:0;padding:6px 4px calc(6px + env(safe-area-inset-bottom));background:var(--lac);box-shadow:0 -6px 20px rgba(0,0,0,.2)}',
' .at-nav button,.at-nav a,.ae-daha{flex:1 1 0!important;min-width:0;display:flex!important;flex-direction:column;align-items:center;gap:3px;padding:6px 2px!important;font-size:10.5px!important;border-radius:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
' .at-nav > .ae-gizli{display:none!important}',
' .at-nav .ae-nik{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
' .at-nav .at-cad{display:none!important}',
' .ae-menu{position:fixed;left:auto!important;right:8px!important;top:auto!important;bottom:calc(72px + env(safe-area-inset-bottom))}',
' .at-sim .at-sim-g{padding-bottom:24px}',
' .at-ust{flex-wrap:nowrap!important;gap:6px!important;padding:8px 10px!important}',
' .at-logo span{display:none}',
' .ae-ust{margin-left:auto;gap:5px}',
' .at-rol{min-width:0!important;max-width:118px;margin-left:0!important;padding:4px 8px!important}',
' .at-rol b{display:block;font-size:11px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'}',
/* tema: koyu */
'body[data-tema="koyu"]{--kag:#222B3B;--kag2:#2A3446;--ink:#E4E9F1;--muted:#9AA4B5;--line:#344055;--bg:#131925;--kart:#1A2130;--lac:#0D1830;--lac2:#07101F;--kraft:#5A5140;color-scheme:dark}',
'body[data-tema="koyu"] .at-nav button.on,body[data-tema="koyu"] .ae-daha.on{background:#E8EEF7;color:#0D1830}',
'body[data-tema="koyu"] .at-btn{background:var(--kart);color:var(--ink);border-color:var(--line)}',
'body[data-tema="koyu"] .at-btn.pri{background:#3F6FD8;border-color:#3F6FD8;color:#fff}',
'body[data-tema="koyu"] .at-btn.ince{background:transparent}',
'body[data-tema="koyu"] .ae-menu .on{color:#A9C4F0}',
'body[data-tema="koyu"] .ae-hsec button[aria-pressed="true"],body[data-tema="koyu"] .ae-pf button[aria-pressed="true"],body[data-tema="koyu"] .ae-devam > i{background:#3F6FD8;border-color:#3F6FD8;color:#fff}',
'body[data-tema="koyu"] .at-mk,body[data-tema="koyu"] .ae-menu{background:#1C2433;color:var(--ink);border-color:var(--line)}',
'body[data-tema="koyu"] input,body[data-tema="koyu"] textarea,body[data-tema="koyu"] select{background:#111722;color:var(--ink);border-color:var(--line)}',
'body[data-tema="koyu"] .at-dk,body[data-tema="koyu"] .at-ds-b,body[data-tema="koyu"] .at-konu,body[data-tema="koyu"] .at-toc,body[data-tema="koyu"] .at-sim-u{background-color:var(--kart)}',
'body[data-tema="koyu"] .at-dk{background:var(--kart)}',
'body[data-tema="koyu"] .at-main.gecis::before{background:linear-gradient(90deg,rgba(19,25,37,0),rgba(19,25,37,.96) 12%,rgba(19,25,37,.96) 88%,rgba(19,25,37,0))}',
'body[data-tema="koyu"] details,body[data-tema="koyu"] .at-olay,body[data-tema="koyu"] .at-gor,body[data-tema="koyu"] .at-mt th,body[data-tema="koyu"] .at-mt td{background-color:transparent;color:var(--ink);border-color:var(--line)}',
'body[data-tema="koyu"] .at-ks-o button{background:var(--kart);color:var(--ink);border-color:var(--line)}',
'body[data-tema="koyu"] .at-ks-o button.iyi{background:#173A2A;border-color:#2E8A5A}body[data-tema="koyu"] .at-ks-o button.zay{background:#45201C;border-color:#C8573A}',
/* çizim alanları koyu temada da kâğıt kalır */
'body[data-tema="koyu"] .cz-svg,body[data-tema="koyu"] .at-sahne-svg,body[data-tema="koyu"] .at-yapi,body[data-tema="koyu"] .cz-oy,body[data-tema="koyu"] .at-pr-cz,body[data-tema="koyu"] .ae-kapak{--ink:#1B2433;--lac:#16325C;--kag:#F4F0E4;--kag2:#E9E3D6;--kart:#FBF9F4;--muted:#5D6675;--line:#D6CDBA}',
'body{transition:background-color .35s var(--ease),color .35s var(--ease)}',
/* palet (arama) */
'.ae-palet{position:fixed;inset:0;z-index:200;display:flex;align-items:flex-start;justify-content:center;padding:12vh 14px 14px;background:rgba(10,18,32,.45)}',
'.ae-palet[hidden]{display:none}',
'.ae-pk{width:min(680px,100%);max-height:72vh;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--kart);color:var(--ink);border:1px solid var(--line);box-shadow:0 30px 80px rgba(8,14,28,.45)}',
'.ae-pa{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}',
'.ae-pa svg{width:20px;height:20px;fill:none;stroke:var(--muted);stroke-width:1.8;stroke-linecap:round}',
'.ae-pa input{flex:1;min-width:0;border:0!important;outline:0;background:transparent!important;font:500 16px "Instrument Sans",sans-serif;color:var(--ink)}',
'.ae-pk kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;border:1px solid var(--line);background:var(--kag);font:600 10.5px var(--mono);color:var(--muted)}',
'.ae-pf{display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid var(--line)}',
'.ae-pf button{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:999px;padding:3px 10px;font:600 12px "Instrument Sans",sans-serif;cursor:pointer}',
'.ae-pf button[aria-pressed="true"]{background:var(--lac);border-color:var(--lac);color:#fff}',
'.ae-pl{overflow-y:auto;overflow-x:hidden;padding:6px}',
'.ae-po{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;width:100%;padding:9px 10px;border:0;border-radius:10px;background:transparent;color:inherit;text-align:left;cursor:pointer;font:inherit}',
'.ae-po > div{min-width:0}.ae-po b{display:block;font:600 14.5px "Instrument Sans",sans-serif}.ae-po b mark{background:none;color:var(--kir);text-decoration:underline;text-underline-offset:2px}',
'.ae-po small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.ae-po em{font:700 10.5px var(--mono);font-style:normal;letter-spacing:.04em;text-transform:uppercase;padding:3px 7px;border-radius:6px;background:var(--kag2);color:var(--muted);white-space:nowrap}',
'.ae-po i{width:10px;height:10px;border-radius:3px;background:var(--c,var(--lac))}',
'.ae-po[aria-selected="true"]{background:var(--kag2)}',
'.ae-pbos{padding:28px;text-align:center;color:var(--muted)}',
'.ae-pal{display:flex;gap:14px;padding:8px 14px;border-top:1px solid var(--line);font-size:11.5px;color:var(--muted)}.ae-pal span{display:flex;gap:4px;align-items:center}',
'@media (max-width:640px){.ae-pal{display:none}.ae-po em{display:none}}',
/* konu araç çubuğu: yer imi, not, tekrar */
'.ae-kb{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}',
'.ae-btn{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);border-radius:999px;padding:6px 12px;font:600 13px "Instrument Sans",sans-serif;cursor:pointer;transition:border-color .2s,background-color .2s,transform .16s var(--ease)}',
'.ae-btn:hover{border-color:var(--lac3)}.ae-btn:active{transform:scale(.96)}.ae-btn:focus-visible{outline:2px solid var(--sari);outline-offset:2px}',
'.ae-btn[aria-pressed="true"]{background:var(--sari);border-color:var(--sari);color:#1B2433}',
'.ae-btn[aria-pressed="true"] svg{fill:currentColor}',
'.ae-not{margin:0 0 16px;padding:12px;border-radius:12px;border:1.5px dashed var(--kraft);background:var(--kag)}',
'.ae-not[hidden]{display:none}',
'.ae-not textarea{width:100%;min-height:96px;resize:vertical;border:1px solid var(--line);border-radius:8px;padding:10px;font:500 14px/1.5 "Instrument Sans",sans-serif;background:var(--kart);color:var(--ink)}',
'.ae-not small{display:block;margin-top:6px;color:var(--muted);font-size:12px}',
'.ae-kvb{margin-left:8px;border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:999px;padding:1px 8px;font:600 11px "Instrument Sans",sans-serif;cursor:pointer;vertical-align:middle}',
'.ae-kvb[aria-pressed="true"]{background:var(--yes);border-color:var(--yes);color:#fff}',
'.at-toc .ae-tim{color:var(--sari);margin-left:4px}',
/* devam kartı */
'.ae-devam{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0 4px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);text-align:left;cursor:pointer;transition:transform .2s var(--ease),border-color .2s}',
'.ae-devam:hover{transform:translateY(-2px);border-color:var(--lac3)}',
'.ae-devam > i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--lac);color:#fff;flex:none}',
'.ae-devam > i svg{width:16px;height:16px;fill:currentColor}',
'.ae-devam span{display:grid;min-width:0}.ae-devam small{color:var(--muted);font-size:12px}.ae-devam b{font:700 14.5px var(--bas);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
/* ilerleme panosu */
'.ae-pano{display:grid;gap:18px}',
'.ae-ust2{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:18px}',
'@media (max-width:900px){.ae-ust2{grid-template-columns:1fr}}',
'.ae-kart{border:1.5px solid var(--line);border-radius:var(--r);background:var(--kart);padding:16px 18px}',
'.ae-kart h3{margin:0 0 12px;font:800 16px var(--bas);display:flex;align-items:center;gap:8px}',
'.ae-kart h3 small{font:500 12px "Instrument Sans",sans-serif;color:var(--muted);margin-left:auto}',
'.ae-hedef{display:flex;gap:18px;align-items:center}',
'.ae-hedef .bh{position:relative;width:120px;height:120px;flex:none}',
'.ae-hedef .bh svg{width:120px;height:120px;transform:rotate(-90deg)}',
'.ae-hedef .bh circle{fill:none;stroke-width:11}.ae-hedef .bh .z{stroke:var(--kag2)}.ae-hedef .bh .d{stroke:var(--sari);stroke-linecap:round;transition:stroke-dashoffset 1.2s var(--ease)}',
'.ae-hedef .bh div{position:absolute;inset:0;display:grid;place-items:center;align-content:center;text-align:center}',
'.ae-hedef .bh b{font:800 26px var(--bas);line-height:1}.ae-hedef .bh small{font:600 11px var(--mono);color:var(--muted)}',
'.ae-hedef p{margin:0 0 8px;color:var(--muted)}',
'.ae-hsec{display:flex;gap:6px;flex-wrap:wrap}',
'.ae-hsec button{border:1.5px solid var(--line);background:transparent;color:var(--ink);border-radius:999px;padding:4px 11px;font:700 12px var(--mono);cursor:pointer}',
'.ae-hsec button[aria-pressed="true"]{background:var(--lac);border-color:var(--lac);color:#fff}',
'.ae-seri2{display:flex;gap:16px;margin-top:10px}.ae-seri2 div{display:grid}.ae-seri2 b{font:800 22px var(--bas)}.ae-seri2 small{color:var(--muted);font-size:12px}',
'.ae-tas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}',
'.ae-ta{border:1.5px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--kart)}',
'.ae-ta small{display:block;color:var(--muted);font-size:12px}.ae-ta b{display:block;font:800 26px/1.1 var(--bas);margin-top:4px}.ae-ta span{font-size:12px;color:var(--muted)}',
'.ae-halkalar{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:12px}',
'.ae-hk{display:grid;justify-items:center;gap:6px;padding:12px 8px;border-radius:12px;border:1.5px solid var(--line);background:transparent;color:var(--ink);cursor:pointer;text-align:center;transition:transform .2s var(--ease),border-color .2s}',
'.ae-hk:hover{transform:translateY(-2px);border-color:var(--dr,var(--lac3))}',
'.ae-hk .r{position:relative;width:64px;height:64px}.ae-hk .r svg{width:64px;height:64px;transform:rotate(-90deg)}',
'.ae-hk circle{fill:none;stroke-width:7}.ae-hk .z{stroke:var(--kag2)}.ae-hk .d{stroke:var(--dr,var(--lac));stroke-linecap:round;transition:stroke-dashoffset 1.1s var(--ease)}',
'.ae-hk .r b{position:absolute;inset:0;display:grid;place-items:center;font:800 14px var(--mono)}',
'.ae-hk span{font:600 12.5px/1.25 "Instrument Sans",sans-serif}',
'.ae-zayif{list-style:none;margin:0;padding:0;display:grid;gap:6px}',
'.ae-zayif li{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--kag)}',
'.ae-zayif li small{display:block;color:var(--muted);font-size:12px}.ae-zayif li b{font:600 14px "Instrument Sans",sans-serif}',
'.ae-zayif li em{font:800 13px var(--mono);font-style:normal;color:var(--kir)}',
'.ae-isi{display:grid;grid-template-rows:repeat(7,1fr);grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;max-width:520px}',
'.ae-isi i{aspect-ratio:1;border-radius:3px;background:var(--kag2)}',
'.ae-isi i[data-s="1"]{background:#E8C98A}.ae-isi i[data-s="2"]{background:#D9A23A}.ae-isi i[data-s="3"]{background:#C8573A}.ae-isi i[data-s="4"]{background:#8E2F1F}',
'.ae-isi i.bugun{outline:2px solid var(--lac3);outline-offset:1px}',
'.ae-lej{display:flex;gap:4px;align-items:center;font-size:11.5px;color:var(--muted);margin-top:8px}.ae-lej i{width:11px;height:11px;border-radius:3px;display:inline-block;background:var(--kag2)}',
'.ae-cubuk svg{width:100%;height:150px;display:block}',
'.ae-cubuk rect.b{fill:var(--lac3);transition:height .8s var(--ease),y .8s var(--ease)}.ae-cubuk rect.b.bugun{fill:var(--sari)}',
'.ae-cubuk text{font:600 10px var(--mono);fill:var(--muted)}',
'.ae-oneri{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:var(--r);background:linear-gradient(120deg,var(--lac),var(--lac3));color:#fff}',
'.ae-oneri span{display:grid;flex:1}.ae-oneri small{opacity:.8}.ae-oneri b{font:800 18px var(--bas)}',
'.ae-oneri .at-btn{background:#fff;color:var(--lac);border-color:#fff}',
'.ae-kutu{display:flex;gap:6px;align-items:flex-end;height:70px;margin:6px 0 10px}',
'.ae-kutu div{flex:1;display:grid;justify-items:center;gap:4px;font:600 11px var(--mono);color:var(--muted)}',
'.ae-kutu div i{width:100%;border-radius:6px 6px 2px 2px;background:var(--lac3);min-height:3px}',
'.ae-notl{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:300px;overflow:auto}',
'.ae-notl li button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:2px;width:100%;padding:8px 10px;border-radius:10px;background:var(--kag)}',
'.ae-notl li button:hover{background:var(--kag2)}.ae-notl li button:focus-visible{outline:2px solid var(--sari)}',
'.ae-notl small{color:var(--muted);font-size:12px}.ae-notl b{font:600 14px "Instrument Sans",sans-serif}.ae-notl p{margin:0;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.ae-bos{color:var(--muted);font-size:13.5px;margin:0}',
/* tekrar oturumu */
'.ae-tk{max-width:760px;margin:0 auto;padding:22px 18px 40px}',
'.ae-tk-u{display:flex;align-items:center;gap:12px;margin-bottom:14px;color:var(--muted);font:600 13px var(--mono)}',
'.ae-tk-u i{flex:1;height:6px;border-radius:6px;background:var(--kag2);position:relative;overflow:hidden}',
'.ae-tk-u i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);background:var(--yes);border-radius:inherit;transition:width .4s var(--ease)}',
'.ae-tkk{border:1.5px solid var(--line);border-radius:18px;background:var(--kart);padding:24px;box-shadow:0 10px 30px rgba(20,30,50,.08)}',
'.ae-tkk .k{display:block;margin-bottom:8px}',
'.ae-tkk h3{margin:0 0 16px;font:700 19px/1.4 var(--bas)}',
'.ae-tko{display:grid;gap:8px}',
'.ae-tko button{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:11px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);font:500 14.5px "Instrument Sans",sans-serif;cursor:pointer;transition:border-color .2s,background-color .2s}',
'.ae-tko button:hover:not(:disabled){border-color:var(--lac3)}.ae-tko button i{font:700 12px var(--mono);font-style:normal;color:var(--muted);min-width:16px}',
'.ae-tko button.iyi{border-color:var(--yes);background:rgba(46,138,90,.12)}.ae-tko button.zay{border-color:var(--kir);background:rgba(200,87,58,.12)}',
'.ae-tka{margin:14px 0 0;padding:10px 12px;border-radius:10px;background:var(--kag);font-size:14px}',
'.ae-tkd{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}',
'.ae-tkk.cevir .ae-tkt{margin-top:8px;padding-top:14px;border-top:1px dashed var(--line);font-size:15.5px}',
'.ae-tks{text-align:center;padding:30px 10px}.ae-tks b{display:block;font:800 40px var(--bas)}',
/* tepki maskotu */
'.ae-tepki{position:fixed;right:18px;bottom:22px;z-index:190;display:flex;align-items:flex-end;gap:6px;pointer-events:none}',
'.ae-tepki svg{width:64px;height:auto}',
'.ae-tepki span{margin-bottom:46px;padding:7px 12px;border-radius:14px 14px 4px 14px;background:var(--kart);color:var(--ink);border:1.5px solid var(--line);font:700 13px "Instrument Sans",sans-serif;box-shadow:0 8px 20px rgba(20,30,50,.18)}',
'.ae-tepki.iyi span{border-color:var(--yes)}.ae-tepki.zay span{border-color:var(--kir)}',
'@media (max-width:640px){.ae-tepki{bottom:84px}}',
/* ders kartı yeni tasarım */
'.at-dk.ae-dk{display:grid;grid-template-columns:1fr;align-items:stretch;gap:0;padding:0!important;background:var(--kart)!important}',
'.ae-dk .ae-kapak{position:relative;height:118px;overflow:hidden;background:#F4F0E4;border-bottom:1.5px solid var(--line)}',
'.ae-dk .ae-kapak::before{content:"";position:absolute;inset:0 0 auto 0;height:5px;background:var(--dr);z-index:2}',
'.ae-dk .ae-kapak svg.cz-svg{position:absolute;inset:0;width:100%!important;height:100%!important;opacity:.92;transition:transform .5s var(--ease)}',
'.ae-dk:hover .ae-kapak svg.cz-svg{transform:scale(1.05)}',
'.ae-dk .ae-kapak .ae-yil{position:absolute;left:10px;top:12px;z-index:2;font:700 10.5px var(--mono);letter-spacing:.05em;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:var(--dr);color:#fff}',
'.ae-dk > .ae-halka{position:absolute;right:12px;top:92px;z-index:3;width:52px;height:52px;border-radius:50%;background:var(--kart);box-shadow:0 4px 12px rgba(20,30,50,.18);display:grid;place-items:center}',
'.ae-dk .ae-halka svg{position:absolute;inset:4px;width:44px;height:44px;transform:rotate(-90deg)}',
'.ae-dk .ae-halka circle{fill:none;stroke-width:4.5}.ae-dk .ae-halka .z{stroke:var(--kag2)}.ae-dk .ae-halka .d{stroke:var(--dr);stroke-linecap:round;transition:stroke-dashoffset 1s var(--ease)}',
'.ae-dk .ae-halka b{position:absolute;inset:0;display:grid;place-items:center;margin:0;font:800 12px var(--mono)!important;color:var(--ink)}',
'.ae-dk > svg.at-dk-hoca{position:absolute;left:8px;bottom:8px;width:46px!important;opacity:.95}',
'.ae-dk > span{padding:14px 16px 14px 62px;min-height:96px}',
'.ae-dk > span i{display:none!important}',
'.ae-dk .at-dk-ant{display:none!important}',
'.ae-dk .ae-cip{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}.ae-dk .ae-cip em{font:600 11px var(--mono);font-style:normal;padding:2px 7px;border-radius:6px;background:var(--kag2);color:var(--muted)}',
'.at-dk.ae-dk:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(20,30,50,.12)}',
/* sahne: ilerleme rozeti */
'.ae-oroz rect{fill:#2E8A5A}.ae-oroz text{fill:#fff;font:700 12px "JetBrains Mono",monospace}',
'.ae-oroz.sifir rect{fill:#5D6675}.ae-oroz.tam rect{fill:#D9A23A}',
'.ae-oisik{pointer-events:none;mix-blend-mode:screen}',
'.ae-hopg{transform-box:fill-box;transform-origin:50% 100%}',
'.ae-hop{animation:aeHop .5s var(--spring)}',
/* hareketler */
'@media (prefers-reduced-motion:no-preference){',
' .ae-gizle{opacity:0;transform:translateY(14px)}',
' .ae-gor{opacity:1;transform:none;transition:opacity .5s var(--ease) calc(var(--ae-i,0) * 45ms),transform .55s var(--ease) calc(var(--ae-i,0) * 45ms)}',
' .ae-p{animation:aeP 1.1s var(--ease) both}',
' .at-sim:not([hidden]){animation:aeSim .38s var(--ease) both;transform-origin:var(--ox,50%) var(--oy,30%)}',
' .ae-palet:not([hidden]){animation:aeSol .16s ease both}.ae-palet:not([hidden]) .ae-pk{animation:aePop .3s var(--ease) both}',
' .ae-menu:not([hidden]){animation:aePop .22s var(--ease) both}',
' .ae-tkk{animation:aeKart .42s var(--ease) both}',
' .ae-tepki{animation:aeTepki 1.9s var(--ease) both}',
' .ae-seri.yandi .hl svg.a{animation:aeAlev 1.6s ease-in-out infinite}',
' .ae-not:not([hidden]){animation:aePop .26s var(--ease) both}',
' ::view-transition-old(root){animation:aeVtCik .26s ease both}',
' ::view-transition-new(root){animation:aeVtGir .38s var(--ease) both}',
'}',
'.at-ust{view-transition-name:ae-ust}',
'::view-transition-group(ae-ust){animation:none}',
'@keyframes aeP{from{--p:0%}}',
'@keyframes aeSim{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}',
'@keyframes aeSol{from{opacity:0}to{opacity:1}}',
'@keyframes aePop{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}',
'@keyframes aeKart{from{opacity:0;transform:translateX(24px) rotate(1deg)}to{opacity:1;transform:none}}',
'@keyframes aeTepki{0%{opacity:0;transform:translateY(30px) scale(.8)}12%{opacity:1;transform:translateY(-4px) scale(1.04)}20%{transform:none}82%{opacity:1;transform:none}100%{opacity:0;transform:translateY(16px)}}',
'@keyframes aeAlev{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.12) rotate(-4deg)}}',
'@keyframes aeHop{0%{transform:none}35%{transform:translateY(-14px) scaleY(1.04)}65%{transform:translateY(0) scaleY(.94)}100%{transform:none}}',
'@keyframes aeVtCik{to{opacity:0;transform:translateY(-10px)}}',
'@keyframes aeVtGir{from{opacity:0;transform:translateY(14px)}}'
].join('\n');
D.head.appendChild(css);

/* =========================================================================================
   VERİ: paket dizini (soru, kavram, konu)
   ========================================================================================= */
var dizinHazir = false, qIdx = {}, kvIdx = {};
var paketler = function (cb) { if (dizinHazir) { cb(); return; } A.paketHepsi(function () { dizinKur(); cb(); }); };
var dizinKur = function () {
  qIdx = {}; kvIdx = {};
  A.dersler().forEach(function (d) { A.konular(d).forEach(function (k) {
    (k.t || []).forEach(function (q, i) { qIdx[trn(q[0]).trim()] = k.id + '#q' + i; });
    (k.kv || []).forEach(function (v, i) { var a = trn(v[0]).trim(); if (!kvIdx[a]) kvIdx[a] = k.id + '#k' + i; });
  }); });
  dizinHazir = true;
};
var kartCoz = function (id) {
  var m = /^(.+)#([qk])(\d+)$/.exec(id); if (!m) return null; var r = A.konuBul(m[1]); if (!r) return null;
  var i = +m[3];
  if (m[2] === 'q') { var q = r.k.t[i]; return q ? { tip: 'soru', q: q, r: r } : null; }
  var v = r.k.kv[i]; return v ? { tip: 'kavram', v: v, r: r } : null;
};

/* =========================================================================================
   5) GÜNLÜK HEDEF VE SERİ
   ========================================================================================= */
var GN = ls.get('gunluk', { gun: {}, sonXp: null, hedef: 30, rekor: 0 });
var gnKaydet = function () { ls.set('gunluk', GN); };
var xpIzle = function () {
  var x = A.xp().xp;
  if (GN.sonXp == null || x < GN.sonXp) { GN.sonXp = x; gnKaydet(); return; }
  if (x > GN.sonXp) { var g = gunAnah(); GN.gun[g] = (GN.gun[g] || 0) + (x - GN.sonXp); GN.sonXp = x; var s = seri(); if (s.n > (GN.rekor || 0)) GN.rekor = s.n; gnKaydet(); seriCiz(); }
};
var seri = function () {
  var n = 0, d = new Date(), bugun = (GN.gun[gunAnah(d)] || 0) >= GN.hedef;
  if (!bugun) d = new Date(d.getTime() - GUN_MS);
  for (var i = 0; i < 400; i++) { if ((GN.gun[gunAnah(d)] || 0) >= GN.hedef) { n++; d = new Date(d.getTime() - GUN_MS); } else break; }
  return { n: n, bugun: GN.gun[gunAnah()] || 0, tamam: bugun };
};
var seriB = null;
var seriCiz = function () {
  if (!seriB) return;
  var s = seri(), o = Math.min(1, s.bugun / GN.hedef), C = 2 * Math.PI * 11.5;
  seriB.classList.toggle('yandi', s.tamam);
  seriB.innerHTML = '<span class="hl"><svg class="r" viewBox="0 0 28 28"><circle class="z" cx="14" cy="14" r="11.5"/><circle class="d" cx="14" cy="14" r="11.5" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - o)).toFixed(1) + '"/></svg>' + IK.alev.replace('<svg', '<svg class="a"') + '</span><span>' + s.n + '<small>gün</small></span>';
  seriB.setAttribute('aria-label', 'Seri: ' + s.n + ' gün. Bugün ' + s.bugun + ' / ' + GN.hedef + ' XP. İlerleme panosunu aç.');
  seriB.title = 'Seri ' + s.n + ' gün · bugün ' + s.bugun + ' / ' + GN.hedef + ' XP';
};

/* =========================================================================================
   4) NOTLAR, YER İMLERİ, KALDIĞIN YERDEN DEVAM
   ========================================================================================= */
var NOT = ls.get('not', {});        /* konuId → { n: not, y: yer imi, t } */
var SON = ls.get('son', null);      /* { tip, ad, alt, ac: [fonksiyon adı, argümanlar], t } */
var notKaydet = function () { ls.set('not', NOT); };
var sonYaz = function (o) { o.t = Date.now(); SON = o; ls.set('son', o); };
var sonAc = function (o) {
  o = o || SON; if (!o || !o.ac) return;
  var f = A[o.ac[0]]; if (typeof f !== 'function') return;
  try { f.apply(A, o.ac.slice(1)); } catch (e) { }
};
var devamKart = function () {
  if (!SON) return null;
  var b = el('button', 'ae-devam'); b.type = 'button';
  b.innerHTML = '<i>' + IK.devam + '</i><span><small>Kaldığın yerden devam et · ' + X(SON.tur || '') + '</small><b>' + X(SON.ad) + '</b>' + (SON.alt ? '<small>' + X(SON.alt) + '</small>' : '') + '</span>';
  b.onclick = function () { sonAc(); };
  return b;
};
/* açılan pencereden "son" kaydı: başlık biçimleri modüllerin kendi simAc çağrılarından */
var sa0 = A.simAc, sonTik = null;
A.simAc = function (baslik, alt) {
  var g = sa0.apply(this, arguments);
  try {
    var s = D.getElementById('at-sim');
    if (sonTik && Date.now() - sonTik.t < 1500) { s.style.setProperty('--ox', sonTik.x + 'px'); s.style.setProperty('--oy', sonTik.y + 'px'); } else { s.style.removeProperty('--ox'); s.style.removeProperty('--oy'); }
    var t = String(baslik || ''), m;
    if ((m = /^CAD Akademi · (\d+)\.(\d+) (.+)$/.exec(t))) { var si = (A.CAD_SV || []).findIndex(function (v) { return String(v.no) === m[1]; }); if (si >= 0) sonYaz({ tur: 'CAD Akademi', ad: m[1] + '.' + m[2] + ' ' + m[3], alt: alt, ac: ['cadYolModul', si, +m[2] - 1] }); }
    else if ((m = /^CAD Akademi · (\d+)\. (.+)$/.exec(t))) sonYaz({ tur: 'CAD Akademi', ad: m[2], alt: alt, ac: ['cadModulAc', +m[1] - 1] });
    else if ((m = /^Alıştırma · (.+)$/.exec(t))) { var a = (A.AL_TASARIM || []).filter(function (x) { return x.ad === m[1]; })[0]; if (a) sonYaz({ tur: 'Alıştırma', ad: a.ad, alt: a.alt, ac: ['alTasarimAc', a.id] }); }
    else if ((m = /^Çizim yöntemi · (.+)$/.exec(t))) { var y = (A.CIZIM_YONTEMLERI || []).filter(function (x) { return x.ad === m[1]; })[0]; if (y) sonYaz({ tur: 'Çizim yöntemi', ad: y.ad, ac: ['yontemAc', y.id] }); }
    else if ((m = /^Jüri · (.+)$/.exec(t))) { var p = (A.JURI || []).filter(function (x) { return x.ad === m[1]; })[0]; if (p) sonYaz({ tur: 'Jüri', ad: p.ad, alt: p.tur, ac: ['juriAc', p.id] }); }
  } catch (e) { }
  return g;
};
D.addEventListener('pointerdown', function (e) { sonTik = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);

/* konu sayfası geliştirmeleri: yer imi, not, kavram → tekrar, devam kaydı */
var konuGelistir = function (art) {
  if (art.__ae) return; art.__ae = true;
  var g = art.closest('.at-ds'), cur = g && g.querySelector('.at-toc [aria-current]'); if (!cur) return;
  var id = cur.getAttribute('data-kn'), r = A.konuBul(id); if (!r) return;
  sonYaz({ tur: 'Ders', ad: r.k.ad, alt: r.d.ad, ac: ['dersAc', r.d.id, id, 'konu'] });
  var kay = NOT[id] || {};
  var bar = el('div', 'ae-kb');
  bar.innerHTML = '<button type="button" class="ae-btn" data-ae="y" aria-pressed="' + !!kay.y + '">' + IK.yildiz + '<span>' + (kay.y ? 'İşaretli' : 'Yer imi') + '</span></button><button type="button" class="ae-btn" data-ae="n" aria-expanded="' + !!kay.n + '">' + IK.kalem + '<span>' + (kay.n ? 'Notum' : 'Not al') + '</span></button>';
  var notK = el('div', 'ae-not'); notK.hidden = !kay.n;
  notK.innerHTML = '<label class="k" for="ae-not-ta">kişisel not</label><textarea id="ae-not-ta" placeholder="Bu konuyla ilgili notun… (yalnız bu cihazda saklanır)" maxlength="6000"></textarea><small>Otomatik kaydedilir. Notlar genel aramada ve İlerleme panosunda görünür.</small>';
  var h3 = art.querySelector('h3'); if (!h3) return;
  h3.insertAdjacentElement('afterend', bar); bar.insertAdjacentElement('afterend', notK);
  var ta = notK.querySelector('textarea'); ta.value = kay.n || '';
  var z = 0;
  ta.addEventListener('input', function () { clearTimeout(z); z = setTimeout(function () { var k2 = NOT[id] || {}; k2.n = ta.value.slice(0, 6000); k2.t = Date.now(); if (!k2.n && !k2.y) delete NOT[id]; else NOT[id] = k2; notKaydet(); aramaDizin = null; }, 400); });
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ae]'); if (!b) return;
    if (b.getAttribute('data-ae') === 'y') {
      var k2 = NOT[id] || {}; k2.y = !k2.y; k2.t = Date.now(); if (!k2.n && !k2.y) delete NOT[id]; else NOT[id] = k2; notKaydet(); aramaDizin = null;
      b.setAttribute('aria-pressed', !!k2.y); b.querySelector('span').textContent = k2.y ? 'İşaretli' : 'Yer imi'; A.toast(k2.y ? 'Yer imine eklendi.' : 'Yer imi kaldırıldı.');
      var tb = g.querySelector('.at-toc [data-kn="' + id + '"]'); if (tb) tocYildiz(tb, id);
    } else { notK.hidden = !notK.hidden; b.setAttribute('aria-expanded', !notK.hidden); if (!notK.hidden) ta.focus(); }
  });
  /* kavramlar: tekrar destesine ekle */
  $$('dl.at-kv:not(.tum) dt', art).forEach(function (dt, i) {
    var kid = id + '#k' + i, b = el('button', 'ae-kvb'); b.type = 'button';
    var var_ = !!SRS.k[kid]; b.setAttribute('aria-pressed', var_); b.textContent = var_ ? '✓ destede' : '+ tekrar'; b.title = 'Aralıklı tekrar destesine ekle / çıkar';
    b.onclick = function () { if (SRS.k[kid]) { delete SRS.k[kid]; A.toast('Kavram desteden çıkarıldı.'); } else { kartEkle(kid); A.toast('Kavram tekrar destesine eklendi.'); } srsKaydet(); var v2 = !!SRS.k[kid]; b.setAttribute('aria-pressed', v2); b.textContent = v2 ? '✓ destede' : '+ tekrar'; };
    dt.appendChild(b);
  });
  $$('.at-toc [data-kn]', g).forEach(function (tb) { tocYildiz(tb, tb.getAttribute('data-kn')); });
};
var tocYildiz = function (tb, id) { var s = tb.querySelector('.ae-tim'); var y = NOT[id] && NOT[id].y; if (y && !s) { s = el('span', 'ae-tim', '★'); s.setAttribute('aria-label', 'işaretli'); tb.appendChild(s); } else if (!y && s) s.remove(); };

/* =========================================================================================
   3) ARALIKLI TEKRAR (Leitner)
   ========================================================================================= */
var ARA = [0, 0, 1, 3, 7, 16]; /* kutu → gün */
var SRS = ls.get('srs', { k: {} });
var srsKaydet = function () { ls.set('srs', SRS); };
var kartEkle = function (id) { var c = SRS.k[id]; if (c) { c.kutu = 1; c.vade = Date.now(); } else SRS.k[id] = { kutu: 1, vade: Date.now(), e: Date.now() }; };
var vadeli = function () { var t = Date.now(); return Object.keys(SRS.k).filter(function (id) { return SRS.k[id].vade <= t; }); };
/* ders sorusu yanlış cevaplanınca otomatik ekle (+ maskot tepkisi) */
D.addEventListener('click', function (e) {
  var b = e.target.closest('.at-ks [data-o]'); if (!b) return;
  var ks = b.closest('.at-ks'); if (!ks.classList.contains('cevap') || ks.__ae) return; ks.__ae = true;
  var ok = b.classList.contains('iyi');
  tepki(ok);
  if (ok) return;
  var p = ks.querySelector('p'); if (!p) return;
  var metin = trn(p.textContent.replace(/^\s*\d+\.\s*/, '')).trim();
  paketler(function () { var id = qIdx[metin]; if (!id) return; kartEkle(id); srsKaydet(); });
});
var tekrarAc = function () {
  paketler(function () {
    var ids = vadeli().filter(function (id) { return kartCoz(id); });
    var g = A.simAc('Tekrar destesi', ids.length ? ids.length + ' kartın vadesi geldi' : 'Vadesi gelen kart yok', '#2E8A5A');
    if (!ids.length) {
      var tum = Object.keys(SRS.k).length;
      g.innerHTML = '<div class="ae-tk"><div class="ae-tkk ae-tks"><b>✓</b><h3>Bugünlük tekrar bitti</h3><p class="at-not">' + (tum ? 'Destede ' + tum + ' kart var; sıradaki kartların vadesi gelince burada görünecek.' : 'Deste boş. Ders sorularında yanlış yaptığın sorular otomatik eklenir; konu sayfasındaki kavramlara "+ tekrar" ile kart ekleyebilirsin.') + '</p><div class="ae-tkd" style="justify-content:center"><button type="button" class="at-btn" data-git="ilerleme">İlerleme panosu</button></div></div></div>';
      return;
    }
    ids = A.karistir(ids).slice(0, 20);
    var i = 0, dogru = 0;
    var bitir = function () {
      g.innerHTML = '<div class="ae-tk"><div class="ae-tkk ae-tks"><b data-ae-say="' + dogru + '">' + dogru + '</b><h3>' + ids.length + ' karttan ' + dogru + ' tanesi doğru</h3><p class="at-not">Doğrular bir üst kutuya geçti (daha seyrek sorulacak); yanlışlar ilk kutuya döndü.</p><div class="ae-tkd" style="justify-content:center"><button type="button" class="at-btn pri" data-git="ilerleme">İlerleme panosu</button></div></div></div>';
      sayAnim(g);
    };
    var sonuc = function (id, ok) {
      var c = SRS.k[id]; if (!c) return;
      if (ok) { c.kutu = Math.min(5, c.kutu + 1); c.vade = Date.now() + ARA[c.kutu] * GUN_MS; dogru++; } else { c.kutu = 1; c.vade = Date.now() + 6e5; }
      c.son = Date.now(); srsKaydet();
    };
    var ciz = function () {
      if (i >= ids.length) { bitir(); return; }
      var id = ids[i], c = kartCoz(id), kut = SRS.k[id].kutu;
      var ust = '<div class="ae-tk-u"><span>' + (i + 1) + ' / ' + ids.length + '</span><i style="--p:' + Math.round(i / ids.length * 100) + '%"></i><span>kutu ' + kut + '</span></div>';
      var kaynak = '<span class="k">' + X(c.r.d.ad) + ' · ' + X(c.r.k.ad) + '</span>';
      if (c.tip === 'soru') {
        var q = c.q;
        g.innerHTML = '<div class="ae-tk">' + ust + '<div class="ae-tkk">' + kaynak + '<h3>' + X(q[0]) + '</h3><div class="ae-tko">' + q[1].map(function (o, j) { return '<button type="button" data-j="' + j + '"><i>' + 'ABCDE'[j] + '</i><span>' + X(o) + '</span></button>'; }).join('') + '</div><div class="ae-tka" hidden></div><div class="ae-tkd" hidden><button type="button" class="at-btn pri" data-son>Sonraki kart →</button><button type="button" class="at-btn ince" data-konu>Konuya git</button></div></div></div>';
        $$('[data-j]', g).forEach(function (b) { b.onclick = function () {
          var j = +b.getAttribute('data-j'), ok = j === q[2];
          $$('[data-j]', g).forEach(function (x) { x.disabled = true; }); b.classList.add(ok ? 'iyi' : 'zay'); if (!ok) $$('[data-j]', g)[q[2]].classList.add('iyi');
          var a = $('.ae-tka', g); a.hidden = false; a.innerHTML = (ok ? '<b style="color:var(--yes)">Doğru.</b> ' : '<b style="color:var(--kir)">Yanlış.</b> Doğru cevap ' + 'ABCDE'[q[2]] + '. ') + X(q[3] || '');
          sonuc(id, ok); tepki(ok); $('.ae-tkd', g).hidden = false; $('[data-son]', g).focus();
        }; });
      } else {
        var v = c.v;
        g.innerHTML = '<div class="ae-tk">' + ust + '<div class="ae-tkk">' + kaynak + '<h3>' + X(v[0]) + '</h3><p class="at-not">Tanımını hatırlamaya çalış, sonra kartı çevir.</p><div class="ae-tkd"><button type="button" class="at-btn pri" data-cevir>Kartı çevir</button></div></div></div>';
        $('[data-cevir]', g).onclick = function () {
          var kk = $('.ae-tkk', g); kk.classList.add('cevir');
          kk.innerHTML = kaynak + '<h3>' + X(v[0]) + '</h3><div class="ae-tkt">' + X(v[1]) + '</div><div class="ae-tkd"><button type="button" class="at-btn" data-bil="0">Bilemedim</button><button type="button" class="at-btn pri" data-bil="1">Bildim</button><button type="button" class="at-btn ince" data-konu>Konuya git</button></div>';
          $$('[data-bil]', g).forEach(function (b) { b.onclick = function () { var ok = b.getAttribute('data-bil') === '1'; sonuc(id, ok); tepki(ok); i++; ciz(); }; });
          kk.querySelector('[data-bil="1"]').focus(); bagla();
        };
      }
      var bagla = function () { var kg = $('[data-konu]', g); if (kg) kg.onclick = function () { A.dersAc(c.r.d.id, c.r.k.id, 'konu'); }; };
      bagla();
      var sb = $('[data-son]', g); if (sb) sb.onclick = function () { i++; ciz(); };
    };
    ciz();
  });
};
/* klavye: tekrar oturumunda 1–5 şık, Boşluk kartı çevirir */
D.addEventListener('keydown', function (e) {
  var g = D.getElementById('at-sim-g'); if (!g || D.getElementById('at-sim').hidden || !g.querySelector('.ae-tk')) return;
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (/^[1-5]$/.test(e.key)) { var b = g.querySelectorAll('[data-j]')[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  else if (e.key === ' ') { var c = g.querySelector('[data-cevir]'); if (c) { e.preventDefault(); c.click(); } }
});

/* =========================================================================================
   12a) SORU TEPKİSİ (maskot)
   ========================================================================================= */
var tepkiEl = null, tepkiZ = 0;
var tepki = function (ok) {
  if (RM()) return;
  if (tepkiEl) tepkiEl.remove(); clearTimeout(tepkiZ);
  var L = ok ? ['Doğru!', 'Harika!', 'Aynen böyle.', 'Tam isabet!'] : ['Olsun, tekrar destesinde.', 'Bir dahakine!', 'Kartını ekledim.'];
  var t = L[Math.floor(Math.random() * L.length)];
  tepkiEl = el('div', 'ae-tepki ' + (ok ? 'iyi' : 'zay'));
  tepkiEl.setAttribute('aria-hidden', 'true');
  tepkiEl.innerHTML = '<span>' + X(t) + '</span><svg viewBox="-60 -340 120 350">' + A.kisi({ x: 0, y: 0, olcek: 1, cins: 'K', ten: '#E7BD98', sac: '#4A3426', sacTip: 'topuz', kiyafet: '#C8573A', kol: ok ? 'kaldir' : 'normal', ifade: ok ? 'rahat' : 'endise' }) + '</svg>';
  D.body.appendChild(tepkiEl);
  var e2 = tepkiEl; tepkiZ = setTimeout(function () { e2.remove(); if (tepkiEl === e2) tepkiEl = null; }, 1950);
};

/* =========================================================================================
   1) GENEL ARAMA
   ========================================================================================= */
var aramaDizin = null;
var TUR_RENK = { Bölüm: '#16325C', Ders: '#C8573A', Konu: '#2C4D7A', Kavram: '#2E8A5A', Alıştırma: '#D9A23A', 'CAD Akademi': '#0F1724', Yöntem: '#7A4A7A', Jüri: '#8A3A2E', Araç: '#2E5E78', Not: '#B8860B' };
var EKRAN_AD = [['bina', 'Fakülte', 'bina sahnesi, odalar'], ['ilerleme', 'İlerleme panosu', 'seri, hedef, ders halkaları, tekrar destesi'], ['kampanya', 'Eskizden yapıya', 'yedi duraklı kampanya'], ['dersler', 'Dersler', '16 ders, konular, test, kavram'], ['alistirma', 'Alıştırmalar', 'tuvalde çizim alıştırmaları'], ['cadakademi', 'CAD Akademi', '30 seviye, modüller, sınavlar'], ['juri', 'Jüri', 'projeni savun'], ['araclar', 'Araçlar', 'imar, merdiven, otopark, U değeri'], ['kutuphane', 'Kütüphane', 'referans rafı']];
var ARACLAR = [['imar', 'İmar hesabı', 'TAKS, KAKS (emsal), çekme mesafesi, kat'], ['merdiven', 'Merdiven ve rampa', 'Blondel bağıntısı, basamak, eğim'], ['otopark', 'Otopark ihtiyacı', 'daire ve alan başına otopark'], ['u', 'U değeri', 'duvar katmanları, ısı geçirgenliği'], ['onboyut', 'Taşıyıcı ön boyut', 'kiriş, döşeme ve kolon kesiti'], ['gunes', 'Güneş ve gölge', 'güneş açısı, gölge boyu, güneş yolu'], ['program', 'Alan programı', 'mekân listesi, sirkülasyon, balon diyagram'], ['pafta', 'Pafta ve ölçek', 'kâğıt boyu, ölçek seçimi, antet']];
var kavramVurgula = function (terim) {
  var dene = 0, t = trn(terim).trim();
  var ara = function () {
    var dt = $$('#at-sim-g dl.at-kv dt').filter(function (x) { return trn(x.firstChild ? x.firstChild.textContent : x.textContent).trim() === t; })[0];
    if (!dt) { if (++dene < 20) setTimeout(ara, 80); return; }
    dt.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
    dt.animate && dt.animate([{ backgroundColor: 'rgba(217,162,58,.55)' }, { backgroundColor: 'transparent' }], { duration: 1800, easing: 'ease-out' });
  };
  ara();
};
var dizinAra = function () {
  if (aramaDizin) return aramaDizin;
  var L = [];
  var ekle = function (tur, ad, alt, ac, metin, oncelik) { L.push({ tur: tur, ad: ad, alt: alt || '', ac: ac, a: trn(ad), m: trn((alt || '') + ' ' + (metin || '')), o: oncelik || 0 }); };
  EKRAN_AD.forEach(function (e) { ekle('Bölüm', e[1], e[2], function () { A.ekran(e[0]); }, '', 6); });
  ekle('Bölüm', 'Tekrar destesi', 'aralıklı tekrar kartları', tekrarAc, 'flashcard leitner kart', 5);
  A.dersler().forEach(function (d) {
    ekle('Ders', d.ad, (YIL[d.yil] || '') + ' · ' + A.konular(d).length + ' konu', function () { A.dersAc(d.id); }, d.ozet, 4);
    A.konular(d).forEach(function (k) {
      ekle('Konu', k.ad, d.ad, function () { A.dersAc(d.id, k.id, 'konu'); }, (k.alt || []).map(function (a) { return a[0]; }).join(' ') + ' ' + String(k.a || '').slice(0, 400), 3);
      (k.kv || []).forEach(function (v) { ekle('Kavram', v[0], d.ad + ' · ' + k.ad + ' — ' + String(v[1]).slice(0, 90), function () { A.dersAc(d.id, k.id, 'konu'); kavramVurgula(v[0]); }, v[1], 2); });
    });
  });
  (A.AL_TASARIM || []).forEach(function (a) { ekle('Alıştırma', a.ad, a.alt, function () { A.alTasarimAc(a.id); }, '', 3); });
  (A.CAD_SV || []).forEach(function (s, si) { (s.m || []).forEach(function (m, mi) { ekle('CAD Akademi', s.no + '.' + (mi + 1) + ' ' + m.ad, 'Seviye ' + s.no + ' · ' + s.ad, function () { A.cadYolModul(si, mi); }, s.alt, 2); }); });
  (A.CIZIM_YONTEMLERI || []).forEach(function (y) { ekle('Yöntem', y.ad, 'Çizim yöntemi', function () { A.yontemAc(y.id); }, y.ozet || '', 2); });
  (A.JURI || []).forEach(function (p) { ekle('Jüri', p.ad, p.tur, function () { A.juriAc(p.id); }, '', 2); });
  ARACLAR.forEach(function (a) { ekle('Araç', a[1], a[2], function () { A.ekran('araclar', a[0]); }, '', 3); });
  Object.keys(NOT).forEach(function (id) { var r = A.konuBul(id), n = NOT[id]; if (!r) return; ekle('Not', (n.y ? '★ ' : '') + r.k.ad, n.n ? n.n.slice(0, 120) : 'yer imi · ' + r.d.ad, function () { A.dersAc(r.d.id, id, 'konu'); }, n.n || '', 5); });
  aramaDizin = L; return L;
};
var aramaYap = function (s, tur) {
  var Q = trn(s).trim().split(/\s+/).filter(Boolean), L = dizinAra().filter(function (r) { return !tur || r.tur === tur; });
  if (!Q.length) return [];
  var out = [];
  L.forEach(function (r) {
    var p = 0;
    for (var i = 0; i < Q.length; i++) {
      var w = Q[i], x = 0;
      if (r.a === w) x = 100; else if (r.a.indexOf(w) === 0) x = 80; else if (r.a.split(/[\s·,()/.:-]+/).some(function (k) { return k.indexOf(w) === 0; })) x = 60; else if (r.a.indexOf(w) >= 0) x = 40; else if (w.length >= 3 && r.m.indexOf(w) >= 0) x = 14;
      if (!x) return; p += x;
    }
    out.push({ r: r, p: p + r.o * 3 });
  });
  out.sort(function (a, b) { return b.p - a.p || a.r.ad.length - b.r.ad.length; });
  return out.slice(0, 80).map(function (x) { return x.r; });
};
var vurgula = function (t, s) { var w = trn(s).trim().split(/\s+/)[0] || '', i = trn(t).indexOf(w); if (!w || i < 0) return X(t); return X(t.slice(0, i)) + '<mark>' + X(t.slice(i, i + w.length)) + '</mark>' + X(t.slice(i + w.length)); };
var pal = el('div', 'ae-palet'); pal.hidden = true; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', 'Atölyede ara');
var FILTRE = ['Tümü', 'Konu', 'Kavram', 'Ders', 'CAD Akademi', 'Alıştırma', 'Araç', 'Not'];
pal.innerHTML = '<div class="ae-pk"><div class="ae-pa">' + IK.ara + '<input type="search" placeholder="Konu, kavram, alıştırma, CAD modülü ara… (ör. merdiven, emsal, kesit)" aria-label="Ara" role="combobox" aria-controls="ae-pl" aria-expanded="true" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>' +
  '<div class="ae-pf" role="group" aria-label="Tür filtresi">' + FILTRE.map(function (f, i) { return '<button type="button" data-f="' + (i ? f : '') + '" aria-pressed="' + (i === 0) + '">' + f + '</button>'; }).join('') + '</div>' +
  '<div class="ae-pl" id="ae-pl" role="listbox" aria-label="Sonuçlar"></div><div class="ae-pal"><span><kbd>↑</kbd><kbd>↓</kbd> gez</span><span><kbd>Enter</kbd> aç</span><span><kbd>Ctrl</kbd><kbd>K</kbd> aç / kapat</span><span style="margin-left:auto" data-ps></span></div></div>';
D.body.appendChild(pal);
var pIn = pal.querySelector('input'), pL = pal.querySelector('.ae-pl'), pS = [], pI = 0, pTur = '', pOnce = null;
var paletCiz = function () {
  var s = pIn.value;
  if (!dizinHazir) { pL.innerHTML = '<div class="ae-pbos">Dersler yükleniyor…</div>'; return; }
  if (!s.trim()) {
    var son = SON ? [{ tur: 'Devam', ad: SON.ad, alt: 'kaldığın yerden devam et · ' + (SON.tur || ''), ac: function () { sonAc(); } }] : [];
    var vd = vadeli().length;
    pS = son.concat(vd ? [{ tur: 'Bölüm', ad: 'Tekrar destesi', alt: vd + ' kartın vadesi geldi', ac: tekrarAc }] : []).concat(dizinAra().filter(function (r) { return r.tur === 'Bölüm' || r.tur === 'Not'; }));
  } else pS = aramaYap(s, pTur);
  pL.innerHTML = pS.length ? pS.map(function (r, i) { return '<button type="button" class="ae-po" role="option" id="ae-po' + i + '" data-i="' + i + '" aria-selected="false" style="--c:' + (TUR_RENK[r.tur] || '#16325C') + '"><i></i><div><b>' + vurgula(r.ad, s) + '</b><small>' + X(r.alt) + '</small></div><em>' + X(r.tur) + '</em></button>'; }).join('') : '<div class="ae-pbos">“' + X(s) + '” için sonuç yok.</div>';
  pal.querySelector('[data-ps]').textContent = pS.length + ' sonuç';
  pI = 0; paletSec(0, false);
};
var paletSec = function (i, kaydir) {
  var B = $$('.ae-po', pL); if (!B.length) { pIn.removeAttribute('aria-activedescendant'); return; }
  pI = (i + B.length) % B.length; B.forEach(function (b, j) { b.setAttribute('aria-selected', j === pI); });
  pIn.setAttribute('aria-activedescendant', 'ae-po' + pI); if (kaydir !== false) B[pI].scrollIntoView({ block: 'nearest' });
};
var paletAc = function () {
  if (!pal.hidden) { paletKapat(); return; }
  pOnce = D.activeElement; pal.hidden = false; pIn.value = ''; paletCiz(); pIn.focus();
  if (!dizinHazir) paketler(function () { if (!pal.hidden) paletCiz(); });
};
var paletKapat = function (geri) { if (pal.hidden) return; pal.hidden = true; if (geri !== false && pOnce && pOnce.focus) pOnce.focus(); };
var calistir = function (r) { paletKapat(false); if (r && r.ac) setTimeout(r.ac, 0); };
pIn.addEventListener('input', paletCiz);
pIn.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowDown') { e.preventDefault(); paletSec(pI + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); paletSec(pI - 1); }
  else if (e.key === 'Enter') { e.preventDefault(); calistir(pS[pI]); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); paletKapat(); }
});
pal.querySelector('.ae-pf').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; pTur = b.getAttribute('data-f'); $$('[data-f]', pal).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); paletCiz(); pIn.focus(); });
pL.addEventListener('click', function (e) { var b = e.target.closest('.ae-po'); if (b) calistir(pS[+b.getAttribute('data-i')]); });
pL.addEventListener('mousemove', function (e) { var b = e.target.closest('.ae-po'); if (b && +b.getAttribute('data-i') !== pI) paletSec(+b.getAttribute('data-i'), false); });
pal.addEventListener('pointerdown', function (e) { if (e.target === pal) paletKapat(); });
D.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopPropagation(); paletAc(); return; }
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable && pal.hidden) { e.preventDefault(); paletAc(); }
}, true);

/* =========================================================================================
   6) TEMA
   ========================================================================================= */
var temaTercih = ls.get('tema', 'sistem');
var sistemKoyu = W.matchMedia ? W.matchMedia('(prefers-color-scheme: dark)') : null;
var temaEtkin = function () { return temaTercih === 'sistem' ? (sistemKoyu && sistemKoyu.matches ? 'koyu' : 'acik') : temaTercih; };
var temaB = null;
/* koyu temada, modüllerin sabit koyu yazı renkleri (çoğu var(--lac)) koyu zeminde kalırsa okunur tona çevrilir */
var lum = function (c) { var m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return null; if (m.length > 3 && +m[3] === 0) return null; return (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255; };
var zeminLum = function (e) { for (var p = e; p && p !== D.documentElement; p = p.parentElement) { var l = lum(getComputedStyle(p).backgroundColor); if (l != null) return l; } return lum(getComputedStyle(D.body).backgroundColor) || 0; };
var koyuDuzelt = function (kok) {
  if (!kok || D.body.getAttribute('data-tema') !== 'koyu') return;
  var L = kok.querySelectorAll('h1,h2,h3,h4,h5,h6,b,strong,em,i,span,small,p,a,button,label,dt,dd,li,td,th,summary,output,div');
  for (var i = 0; i < L.length && i < 6000; i++) {
    var e = L[i]; if (e.hasAttribute('data-ae-r') || e.closest('svg,.cz-oy,.ae-kapak')) continue;
    var metin = false; for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.textContent.trim()) { metin = true; break; }
    if (!metin) continue;
    var cs = getComputedStyle(e), l = lum(cs.color); if (l == null || l >= .3) continue;
    if (zeminLum(e) >= .35) continue;
    var m = cs.color.match(/[\d.]+/g), mavi = +m[2] > +m[0] + 20;
    e.setAttribute('data-ae-r', e.style.color || ''); e.style.color = mavi ? '#A9C4F0' : '#E4E9F1';
  }
};
var koyuGeriAl = function () { $$('[data-ae-r]').forEach(function (e) { e.style.color = e.getAttribute('data-ae-r'); e.removeAttribute('data-ae-r'); }); };
var koyuHepsi = function () { koyuDuzelt(D.getElementById('at-main')); var s = D.getElementById('at-sim'); if (s && !s.hidden) koyuDuzelt(s); $$('.at-modal').forEach(koyuDuzelt); };
var temaUygula = function () {
  var t = temaEtkin(); D.body.setAttribute('data-tema', t);
  if (t === 'koyu') setTimeout(koyuHepsi, 30); else koyuGeriAl();
  var mt = D.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', t === 'koyu' ? '#0D1830' : '#16325C');
  if (temaB) { temaB.innerHTML = t === 'koyu' ? IK.gunes : IK.ay; var l = (t === 'koyu' ? 'Açık temaya geç' : 'Koyu temaya geç') + (temaTercih === 'sistem' ? ' (şu an sistem tercihi)' : ''); temaB.setAttribute('aria-label', l); temaB.title = l; }
};
var temaDegis = function () {
  var yeni = temaEtkin() === 'koyu' ? 'acik' : 'koyu';
  var uygula = function () { temaTercih = yeni; ls.set('tema', yeni); temaUygula(); };
  if (D.startViewTransition && !RM()) D.startViewTransition(uygula); else uygula();
};
if (sistemKoyu && sistemKoyu.addEventListener) sistemKoyu.addEventListener('change', function () { if (temaTercih === 'sistem') temaUygula(); });

/* =========================================================================================
   ÜST ÇUBUK: arama, tema, seri
   ========================================================================================= */
var ustEl = D.querySelector('.at-ust'), rolEl = D.getElementById('at-rol');
if (ustEl && rolEl) {
  var kap = el('div', 'ae-ust');
  var araB = el('button', 'ae-ub', IK.ara); araB.type = 'button'; araB.setAttribute('aria-label', 'Atölyede ara (Ctrl+K)'); araB.title = 'Ara (Ctrl+K ya da /)'; araB.onclick = paletAc;
  temaB = el('button', 'ae-ub'); temaB.type = 'button'; temaB.onclick = temaDegis;
  seriB = el('button', 'ae-seri'); seriB.type = 'button'; seriB.onclick = function () { A.ekran('ilerleme'); };
  kap.appendChild(araB); kap.appendChild(temaB); kap.appendChild(seriB);
  ustEl.insertBefore(kap, rolEl);
  var xpZ = 0; new MutationObserver(function () { clearTimeout(xpZ); xpZ = setTimeout(xpIzle, 250); }).observe(rolEl, { childList: true, subtree: true });
}
temaUygula();

/* =========================================================================================
   7) MENÜ: "Daha" + alt çubuk simgeleri
   ========================================================================================= */
var nav = D.querySelector('.at-nav');
if (nav) {
  /* İlerleme bölümü */
  var ilB = el('button'); ilB.type = 'button'; ilB.setAttribute('data-git', 'ilerleme'); ilB.textContent = 'İlerleme';
  var kutB = nav.querySelector('[data-git="kutuphane"]'); if (kutB && kutB.nextSibling) nav.insertBefore(ilB, kutB.nextSibling); else nav.appendChild(ilB);
  $$('button[data-git], a', nav).forEach(function (b) { var g = b.getAttribute('data-git'), ik = NAV_IK[g] || (b.classList.contains('at-cad') ? '<path d="M7 17 17 7M8 7h9v9"/>' : null); if (ik) b.insertAdjacentHTML('afterbegin', '<svg class="ae-nik" viewBox="0 0 24 24" aria-hidden="true">' + ik + '</svg>'); });
  var dahaB = el('button', 'ae-daha'); dahaB.type = 'button'; dahaB.setAttribute('aria-haspopup', 'true'); dahaB.setAttribute('aria-expanded', 'false');
  dahaB.innerHTML = '<svg class="ae-nik" viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg><span>Daha</span>';
  nav.appendChild(dahaB);
  var menu = el('div', 'ae-menu'); menu.hidden = true; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Diğer bölümler'); D.body.appendChild(menu);
  var ogeler = function () { return $$(':scope > button[data-git], :scope > a', nav); };
  var yerlestir = function () {
    var L = ogeler(); L.forEach(function (b) { b.classList.remove('ae-gizli'); }); dahaB.hidden = true;
    var mobil = W.matchMedia && W.matchMedia('(max-width: 640px)').matches;
    var gizle = [];
    if (mobil) { var gor = L.filter(function (b) { return !b.classList.contains('at-cad'); }); gizle = gor.slice(4); }
    else if (nav.scrollWidth > nav.clientWidth + 1) {
      dahaB.hidden = false;
      var sinir = nav.clientWidth - dahaB.offsetWidth - 6, toplam = 0;
      L.forEach(function (b) { toplam += b.offsetWidth + 2; if (toplam > sinir) gizle.push(b); });
    }
    gizle.forEach(function (b) { b.classList.add('ae-gizli'); });
    dahaB.hidden = !gizle.length && !(mobil && L.some(function (b) { return b.classList.contains('at-cad'); }));
    dahaB.__gizli = gizle.concat(mobil ? L.filter(function (b) { return b.classList.contains('at-cad'); }) : []);
    dahaB.classList.toggle('on', gizle.some(function (b) { return b.classList.contains('on'); }));
  };
  var menuKapat = function () { menu.hidden = true; dahaB.setAttribute('aria-expanded', 'false'); };
  dahaB.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu.hidden) { menuKapat(); return; }
    menu.innerHTML = (dahaB.__gizli || []).map(function (b, i) { var g = b.getAttribute('data-git'); return '<button type="button" role="menuitem" data-mi="' + i + '" class="' + (b.classList.contains('on') ? 'on' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (NAV_IK[g] || '<path d="M7 17 17 7M8 7h9v9"/>') + '</svg>' + X(b.textContent.trim()) + '</button>'; }).join('');
    var r = dahaB.getBoundingClientRect(); menu.style.left = Math.max(8, Math.min(W.innerWidth - 216, r.right - 210)) + 'px'; menu.style.top = (r.bottom + 6) + 'px';
    menu.hidden = false; dahaB.setAttribute('aria-expanded', 'true'); var f = menu.querySelector('button'); if (f) f.focus();
  });
  menu.addEventListener('click', function (e) { var b = e.target.closest('[data-mi]'); if (!b) return; var o = dahaB.__gizli[+b.getAttribute('data-mi')]; menuKapat(); if (o) o.click(); });
  menu.addEventListener('keydown', function (e) { var B = $$('button', menu), i = B.indexOf(D.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); B[(i + 1) % B.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); B[(i - 1 + B.length) % B.length].focus(); } else if (e.key === 'Escape') { menuKapat(); dahaB.focus(); } });
  D.addEventListener('pointerdown', function (e) { if (!menu.hidden && !menu.contains(e.target) && e.target !== dahaB && !dahaB.contains(e.target)) menuKapat(); });
  if (W.ResizeObserver) new ResizeObserver(function () { yerlestir(); }).observe(nav); else W.addEventListener('resize', yerlestir);
  new MutationObserver(function () { dahaB.classList.toggle('on', (dahaB.__gizli || []).some(function (b) { return b.classList.contains('on'); })); }).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(yerlestir);
  setTimeout(yerlestir, 0);
}

/* =========================================================================================
   10) EKRAN GEÇİŞLERİ (View Transitions)
   ========================================================================================= */
var ek0 = A.ekran;
var vtEkran = function (ad, arg) {
  if (!D.startViewTransition || RM() || D.hidden) return ek0(ad, arg);
  D.startViewTransition(function () { ek0(ad, arg); var m = D.getElementById('at-main'); if (m) m.classList.remove('gecis'); });
};
A.ekran = vtEkran;
/* çekirdeğin [data-git] tıklaması da geçişli olsun (sim içi bağlantılar çekirdekte de dışarıda kalır) */
D.addEventListener('click', function (e) {
  var g = e.target.closest && e.target.closest('[data-git]'); if (!g || g.closest('.at-sim-g')) return;
  e.preventDefault(); e.stopPropagation(); vtEkran(g.getAttribute('data-git'));
}, true);
/* tekrar ve pano içindeki [data-git] bağlantıları (sim içinde) */
D.addEventListener('click', function (e) {
  var g = e.target.closest && e.target.closest('.ae-tk [data-git]'); if (!g) return;
  e.preventDefault(); A.simKapat(true); vtEkran(g.getAttribute('data-git'));
});

/* =========================================================================================
   2) İLERLEME PANOSU (yeni ekran)
   ========================================================================================= */
var halkaSVG = function (r, sw, oran, cls) { var C = 2 * Math.PI * r, s = r * 2 + sw; return '<svg viewBox="0 0 ' + s + ' ' + s + '" class="' + (cls || '') + '"><circle class="z" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" stroke-width="' + sw + '"/><circle class="d" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" stroke-width="' + sw + '" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '" data-o="' + (C * (1 - Math.max(0, Math.min(1, oran)))).toFixed(2) + '"/></svg>'; };
var halkaDoldur = function (kap) { var H = $$('circle.d[data-o]', kap); var f = function () { H.forEach(function (c) { c.setAttribute('stroke-dashoffset', c.getAttribute('data-o')); }); }; if (RM()) f(); else setTimeout(f, 40); };
var sayAnim = function (kap) {
  $$('[data-ae-say]', kap).forEach(function (n) {
    var hedef = +n.getAttribute('data-ae-say'), son = n.getAttribute('data-ae-son') || '', on = n.getAttribute('data-ae-on') || '';
    if (RM() || !isFinite(hedef) || hedef === 0) { n.textContent = on + hedef + son; return; }
    var t0 = performance.now(), sure = Math.min(1400, 500 + Math.log10(hedef + 1) * 350);
    (function ad(t) { var k = Math.min(1, (t - t0) / sure); n.textContent = on + Math.round(hedef * (1 - Math.pow(1 - k, 3))) + son; if (k < 1 && n.isConnected) requestAnimationFrame(ad); })(t0);
  });
};
var oneriBul = function () {
  var vd = vadeli().length; if (vd) return { ust: 'Önce tekrar', ad: vd + ' kartın tekrar vakti geldi', btn: 'Tekrara başla', ac: tekrarAc };
  var L = A.dersler().map(function (d) { return { d: d, p: A.ilerleme(d) }; }).filter(function (x) { return x.p.oran < 100; });
  L.sort(function (a, b) { return b.p.oran - a.p.oran || a.d.yil - b.d.yil; });
  var x = L[0]; if (!x) return { ust: 'Tebrikler', ad: 'Bütün dersleri çalıştın', btn: 'Jüriye çık', ac: function () { A.ekran('juri'); } };
  var k = A.konular(x.d).filter(function (q) { return !K.ders.ok[q.id] && !K.ders.izl[q.id]; })[0];
  return { ust: 'Sıradaki adım · ' + x.d.ad + ' (%' + x.p.oran + ')', ad: k ? k.ad : x.d.ad, btn: 'Konuyu aç', ac: function () { A.dersAc(x.d.id, k && k.id, 'konu'); } };
};
A.EKRAN.ilerleme = function (M) {
  M.innerHTML = '<div class="at-sayfa"><header class="at-bas"><span class="k">dekanlık · öğrenci işleri</span><h1>İlerleme</h1><p>Günlük hedefin, serin, derslerdeki ilerlemen, zayıf konuların ve tekrar destesi tek yerde.</p></header><div class="ae-pano"><p class="at-yuk">Yükleniyor…</p></div></div>';
  paketler(function () {
    var P = M.querySelector('.ae-pano'); if (!P) return;
    var x = A.xp(), s = seri(), Ld = A.dersler();
    var tKon = 0, okKon = 0; Ld.forEach(function (d) { var p = A.ilerleme(d); tKon += p.n; okKon += p.ok; });
    var tv = Object.keys(K.ders.test).map(function (k) { return K.ders.test[k]; }), tOrt = tv.length ? Math.round(tv.reduce(function (a, b) { return a + b; }, 0) / tv.length) : 0;
    var cadT = (A.CAD_SV || []).reduce(function (a, v) { return a + (v.m || []).length; }, 0), cadOk = Object.keys(K.cad || {}).filter(function (k) { return K.cad[k] >= 70; }).length;
    var jv = Object.keys(K.juri).map(function (k) { return K.juri[k]; }), jOrt = jv.length ? Math.round(jv.reduce(function (a, b) { return a + b; }, 0) / jv.length) : 0;
    var vd = vadeli().length, tum = Object.keys(SRS.k).length;
    var o = oneriBul(), C = 2 * Math.PI * 52, oran = Math.min(1, s.bugun / GN.hedef);
    /* 14 gün çubuk */
    var gunler = []; for (var i = 13; i >= 0; i--) { var dd = new Date(Date.now() - i * GUN_MS); gunler.push({ a: gunAnah(dd), g: dd, v: GN.gun[gunAnah(dd)] || 0 }); }
    var mx = Math.max(GN.hedef, Math.max.apply(null, gunler.map(function (g) { return g.v; })));
    var W2 = 560, H2 = 150, bw = W2 / 14;
    var cub = '<svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="Son 14 günün XP grafiği"><line x1="0" x2="' + W2 + '" y1="' + (H2 - 22 - (H2 - 34) * GN.hedef / mx).toFixed(1) + '" y2="' + (H2 - 22 - (H2 - 34) * GN.hedef / mx).toFixed(1) + '" stroke="var(--sari)" stroke-dasharray="4 4"/>' +
      gunler.map(function (g, i) { var h = (H2 - 34) * g.v / mx; return '<rect class="b' + (i === 13 ? ' bugun' : '') + '" x="' + (i * bw + 6).toFixed(1) + '" width="' + (bw - 12).toFixed(1) + '" y="' + (H2 - 22) + '" height="0" data-y="' + (H2 - 22 - h).toFixed(1) + '" data-h="' + h.toFixed(1) + '" rx="4"><title>' + g.a + ': ' + g.v + ' XP</title></rect><text x="' + (i * bw + bw / 2).toFixed(1) + '" y="' + (H2 - 6) + '" text-anchor="middle">' + g.g.getDate() + '</text>'; }).join('') + '</svg>';
    /* 12 hafta ısı haritası (pazartesi başlangıç) */
    var bugun = new Date(), gc = (bugun.getDay() + 6) % 7, bas = new Date(bugun.getTime() - (gc + 7 * 11) * GUN_MS), isi = '';
    for (var j = 0; j < 84; j++) { var d2 = new Date(bas.getTime() + j * GUN_MS), a2 = gunAnah(d2), v2 = GN.gun[a2] || 0, sv = d2 > bugun ? -1 : v2 <= 0 ? 0 : v2 < GN.hedef * .5 ? 1 : v2 < GN.hedef ? 2 : v2 < GN.hedef * 2 ? 3 : 4; isi += sv < 0 ? '<i style="visibility:hidden"></i>' : '<i data-s="' + sv + '" title="' + a2 + ': ' + v2 + ' XP"' + (a2 === gunAnah() ? ' class="bugun"' : '') + '></i>'; }
    var zayif = Object.keys(K.ders.test).filter(function (k) { return K.ders.test[k] < 70 && A.konuBul(k); }).sort(function (a, b) { return K.ders.test[a] - K.ders.test[b]; }).slice(0, 6);
    var kutular = [1, 2, 3, 4, 5].map(function (k) { return Object.keys(SRS.k).filter(function (id) { return SRS.k[id].kutu === k; }).length; }), kmx = Math.max(1, Math.max.apply(null, kutular));
    var notlar = Object.keys(NOT).filter(function (id) { return A.konuBul(id); }).sort(function (a, b) { return (NOT[b].t || 0) - (NOT[a].t || 0); });
    P.innerHTML =
      '<div class="ae-oneri ae-anim"><span><small>' + X(o.ust) + '</small><b>' + X(o.ad) + '</b></span><button type="button" class="at-btn" data-oneri>' + X(o.btn) + ' →</button></div>' +
      '<div class="ae-ust2"><section class="ae-kart ae-anim"><h3>' + IK.alev.replace('<svg', '<svg style="width:18px;height:18px;fill:#FF8A3D"') + ' Bugünün hedefi <small>' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</small></h3>' +
        '<div class="ae-hedef"><div class="bh"><svg viewBox="0 0 120 120"><circle class="z" cx="60" cy="60" r="52"/><circle class="d" cx="60" cy="60" r="52" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-o="' + (C * (1 - oran)).toFixed(1) + '"/></svg><div><b data-ae-say="' + s.bugun + '">0</b><small>/ ' + GN.hedef + ' XP</small></div></div>' +
        '<div><p>' + (s.tamam ? 'Bugünkü hedef tamam, serin devam ediyor.' : 'Hedefe ' + Math.max(0, GN.hedef - s.bugun) + ' XP kaldı. Bir konu çalışmak ~6, bir testi bitirmek ~12 XP.') + '</p><div class="ae-hsec" role="group" aria-label="Günlük hedef">' + [20, 30, 50, 80, 120].map(function (h) { return '<button type="button" data-h="' + h + '" aria-pressed="' + (h === GN.hedef) + '">' + h + ' XP</button>'; }).join('') + '</div>' +
        '<div class="ae-seri2"><div><b data-ae-say="' + s.n + '">0</b><small>günlük seri</small></div><div><b data-ae-say="' + (GN.rekor || 0) + '">0</b><small>en uzun seri</small></div></div></div></div></section>' +
        '<section class="ae-kart ae-anim"><h3>' + IK.kart.replace('<svg', '<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8"') + ' Tekrar destesi <small>' + tum + ' kart</small></h3><div class="ae-kutu" aria-label="Kutulara göre kart sayısı">' + kutular.map(function (n, i) { return '<div><span>' + n + '</span><i style="height:' + Math.round(n / kmx * 52 + 3) + 'px"></i><span>K' + (i + 1) + '</span></div>'; }).join('') + '</div>' +
        '<p class="ae-bos">' + (vd ? '<b>' + vd + '</b> kartın vadesi geldi.' : tum ? 'Vadesi gelen kart yok.' : 'Yanlış cevapladığın ders soruları buraya kendiliğinden düşer.') + '</p><div class="at-row" style="margin-top:10px"><button type="button" class="at-btn' + (vd ? ' pri' : '') + '" data-tekrar>' + (vd ? 'Tekrara başla' : 'Desteyi aç') + '</button></div></section></div>' +
      '<div class="ae-tas">' +
        '<div class="ae-ta ae-anim"><small>Toplam XP</small><b data-ae-say="' + x.xp + '">0</b><span>' + X(x.ad) + '</span></div>' +
        '<div class="ae-ta ae-anim"><small>Çalışılan konu</small><b data-ae-say="' + okKon + '">0</b><span>/ ' + tKon + ' konu</span></div>' +
        '<div class="ae-ta ae-anim"><small>Konu testi ortalaması</small><b data-ae-say="' + tOrt + '" data-ae-on="%">0</b><span>' + tv.length + ' test</span></div>' +
        '<div class="ae-ta ae-anim"><small>CAD Akademi</small><b data-ae-say="' + cadOk + '">0</b><span>/ ' + cadT + ' modül (70+)</span></div>' +
        '<div class="ae-ta ae-anim"><small>Jüri ortalaması</small><b data-ae-say="' + jOrt + '">0</b><span>' + jv.length + ' proje</span></div>' +
      '</div>' +
      '<section class="ae-kart ae-anim"><h3>Ders halkaları <small>tıkla: dersi aç</small></h3><div class="ae-halkalar">' + Ld.map(function (d) { var p = A.ilerleme(d); return '<button type="button" class="ae-hk ae-anim" data-ders="' + d.id + '" style="--dr:' + d.renk + '"><div class="r">' + halkaSVG(28, 7, p.oran / 100) + '<b data-ae-say="' + p.oran + '" data-ae-on="%">%0</b></div><span>' + X(d.ad) + '</span></button>'; }).join('') + '</div></section>' +
      '<div class="ae-ust2"><section class="ae-kart ae-anim ae-cubuk"><h3>' + IK.grafik.replace('<svg', '<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8"') + ' Son 14 gün <small>kesik çizgi: günlük hedef</small></h3>' + cub + '</section>' +
        '<section class="ae-kart ae-anim"><h3>12 hafta <small>her kare bir gün</small></h3><div class="ae-isi" role="img" aria-label="Son 12 haftanın çalışma ısı haritası">' + isi + '</div><div class="ae-lej">az <i></i><i style="background:#E8C98A"></i><i style="background:#D9A23A"></i><i style="background:#C8573A"></i><i style="background:#8E2F1F"></i> çok</div></section></div>' +
      '<div class="ae-ust2"><section class="ae-kart ae-anim"><h3>Zayıf konular <small>konu testi %70 altı</small></h3>' + (zayif.length ? '<ul class="ae-zayif">' + zayif.map(function (k) { var r = A.konuBul(k); return '<li><span><b>' + X(r.k.ad) + '</b><small>' + X(r.d.ad) + '</small></span><em>%' + K.ders.test[k] + '</em><button type="button" class="at-btn ince" data-kon="' + k + '">Tekrar et</button></li>'; }).join('') + '</ul>' : '<p class="ae-bos">Şimdilik yok. Konu sayfalarındaki kontrol sorularını çözdükçe burada zayıf kaldığın konular listelenir.</p>') + '</section>' +
        '<section class="ae-kart ae-anim"><h3>' + IK.yildiz.replace('<svg', '<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8"') + ' Notlar ve yer imleri <small>' + notlar.length + '</small></h3>' + (notlar.length ? '<ul class="ae-notl">' + notlar.map(function (id) { var r = A.konuBul(id), n = NOT[id]; return '<li><button type="button" data-kon="' + id + '"><small>' + (n.y ? '★ ' : '') + X(r.d.ad) + '</small><b>' + X(r.k.ad) + '</b>' + (n.n ? '<p>' + X(n.n) + '</p>' : '') + '</button></li>'; }).join('') + '</ul>' : '<p class="ae-bos">Konu sayfasındaki "Yer imi" ve "Not al" düğmeleriyle eklediklerin burada toplanır.</p>') + '</section></div>';
    var dv = devamKart(); if (dv) P.insertBefore(dv, P.firstChild);
    P.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-oneri')) o.ac();
      else if (b.hasAttribute('data-tekrar')) tekrarAc();
      else if (b.hasAttribute('data-ders')) A.dersAc(b.getAttribute('data-ders'));
      else if (b.hasAttribute('data-kon')) { var r = A.konuBul(b.getAttribute('data-kon')); if (r) A.dersAc(r.d.id, r.k.id, 'konu'); }
      else if (b.hasAttribute('data-h')) { GN.hedef = +b.getAttribute('data-h'); gnKaydet(); seriCiz(); A.ekran('ilerleme'); }
    });
    sayAnim(P); halkaDoldur(P);
    var cubDoldur = function () { $$('.ae-cubuk rect.b', P).forEach(function (r) { r.setAttribute('y', r.getAttribute('data-y')); r.setAttribute('height', r.getAttribute('data-h')); }); };
    if (RM()) cubDoldur(); else setTimeout(cubDoldur, 60);
    goster(P);
  });
};

/* =========================================================================================
   8) DERS KARTLARI  ·  9) FAKÜLTE SAHNESİ  ·  11) KAYDIRINCA BELİRME
   ========================================================================================= */
var kapakOnb = {};
var kapak = function (d) {
  if (kapakOnb[d.id] != null) return kapakOnb[d.id];
  var k = A.konular(d).filter(function (q) { return q.cz && q.cz.length; })[0], h = '';
  if (k) { try { h = A.cizimSVG(k.cz, k.cz.length, k.vb).replace('<svg class="cz-svg ', '<svg preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="cz-svg ').replace(/ yeni"/g, '"'); } catch (e) { h = ''; } }
  kapakOnb[d.id] = h; return h;
};
var kartGelistir = function (b) {
  if (b.__ae) return; b.__ae = true;
  var d = window.ATL_PAKET && window.ATL_PAKET[b.getAttribute('data-ders')]; if (!d) return;
  var p = A.ilerleme(d), sn = A.konular(d).reduce(function (s, q) { return s + (q.t || []).length; }, 0);
  b.classList.add('ae-dk');
  var kp = el('div', 'ae-kapak'); kp.innerHTML = kapak(d) + '<span class="ae-yil">' + X(YIL[d.yil] || 'Seçmeli') + '</span>';
  b.insertBefore(kp, b.firstChild);
  var hk = el('span', 'ae-halka', halkaSVG(19, 4.5, p.oran / 100) + '<b>%' + p.oran + '</b>'); hk.setAttribute('aria-hidden', 'true'); b.appendChild(hk);
  halkaDoldur(hk);
  var sp = b.querySelector(':scope > span');
  if (sp) { var smalls = sp.querySelectorAll('small'); if (smalls[2]) smalls[2].remove(); if (smalls[1]) smalls[1].remove(); var c = el('span', 'ae-cip', '<em>' + p.n + ' konu</em><em>' + sn + ' soru</em>' + (d.pratik && d.pratik.length ? '<em>' + d.pratik.length + ' pratik</em>' : '') + '<em>' + p.ok + '/' + p.n + ' çalışıldı</em>'); sp.appendChild(c); }
  b.setAttribute('aria-label', d.ad + ', ' + (YIL[d.yil] || '') + ', ilerleme yüzde ' + p.oran);
  halkaDoldur(kp);
};
var ODA_ORAN = function (id) {
  var Ld = A.dersler(), t = 0, n = 0;
  if (id === 'dersler') { Ld.forEach(function (d) { var p = A.ilerleme(d); t += p.n; n += p.ok; }); return t ? n / t : null; }
  if (id === 'cad') { t = (A.CAD_SV || []).reduce(function (a, v) { return a + (v.m || []).length; }, 0); n = Object.keys(K.cad || {}).filter(function (k) { return K.cad[k] >= 70; }).length; return t ? n / t : null; }
  if (id === 'juri') { t = (A.JURI || []).length; n = Object.keys(K.juri).filter(function (k) { return K.juri[k] >= 70; }).length; return t ? n / t : null; }
  if (id === 'alistirma') { t = (A.AL_TASARIM || []).length + 6; n = Object.keys(K.alis).filter(function (k) { return K.alis[k] >= 70; }).length; return t ? Math.min(1, n / t) : null; }
  if (id === 'hesap') return Math.min(1, ['imar', 'merdiven', 'otopark', 'u', 'onboyut'].filter(function (k) { return K.arac[k]; }).length / 5);
  if (id === 'iklim') return K.arac.gunes ? 1 : 0;
  if (id === 'program') return Math.min(1, ['program', 'pafta'].filter(function (k) { return K.arac[k]; }).length / 2);
  if (id === 'teras') { try { var kd = A.kampanyaDurum(); return kd.reduce(function (a, x) { return a + x[1]; }, 0) / kd.length / 100; } catch (e) { return null; } }
  return null;
};
var sahneGelistir = function (sec) {
  if (sec.__ae) return; sec.__ae = true;
  var svg = sec.querySelector('.at-sahne-svg'); if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  paketler(function () {
    $$('.at-oda', svg).forEach(function (g) {
      var id = g.getAttribute('data-oda'), o = ODA_ORAN(id); if (o == null) return;
      var hit = g.querySelector('.at-oda-hit');
      if (hit && o > 0) { var r = D.createElementNS(NS, 'rect'); ['x', 'y', 'width', 'height'].forEach(function (a) { r.setAttribute(a, hit.getAttribute(a)); }); r.setAttribute('class', 'ae-oisik'); r.setAttribute('fill', '#FFD98A'); r.setAttribute('opacity', (.06 + .3 * o).toFixed(2)); g.insertBefore(r, hit.nextSibling); }
      var pl = g.querySelector('.at-plaka'), pr = pl && pl.querySelector('rect'); if (!pr) return;
      var w = +pr.getAttribute('width'), yuz = Math.round(o * 100);
      var rz = D.createElementNS(NS, 'g'); rz.setAttribute('class', 'ae-oroz' + (yuz >= 100 ? ' tam' : yuz === 0 ? ' sifir' : '')); rz.setAttribute('transform', 'translate(' + (w + 5) + ' 0)');
      var t = yuz >= 100 ? '★' : '%' + yuz, tw = t.length * 8 + 14;
      rz.innerHTML = '<rect width="' + tw + '" height="24" rx="12"/><text x="' + (tw / 2) + '" y="16.5" text-anchor="middle">' + t + '</text>';
      pl.appendChild(rz);
      var al = g.getAttribute('aria-label'); if (al) g.setAttribute('aria-label', al + ' · ilerleme yüzde ' + yuz);
    });
  });
  /* devam kartı sahne kartına */
  var sk = sec.querySelector('.at-sahne-kart .at-row'), dv = devamKart(); if (sk && dv) sk.parentNode.insertBefore(dv, sk);
  /* 12) karakter: odanın üstüne gelince o yöne dönüp zıplar */
  var ogr = svg.querySelector('.at-ogr'), icg = ogr && ogr.querySelector(':scope > g');
  if (!ogr || !icg) return;
  var hop = D.createElementNS(NS, 'g'); hop.setAttribute('class', 'ae-hopg');
  while (icg.firstChild) hop.appendChild(icg.firstChild); icg.appendChild(hop);
  var sonHop = 0;
  var bak = function (odaId) {
    if (RM() || D.querySelector('#at-main.giriyor') || icg.classList.contains('yuruyor')) return;
    var g = svg.querySelector('.at-oda[data-oda="' + odaId + '"] .at-oda-hit'); if (!g) return;
    var m = /translate\(([-\d.]+)px/.exec(ogr.style.transform); var cx = m ? +m[1] : 266, ox = +g.getAttribute('x') + +g.getAttribute('width') / 2;
    icg.style.transform = ox < cx ? 'scaleX(-1)' : '';
    if (Date.now() - sonHop < 450) return; sonHop = Date.now();
    hop.classList.remove('ae-hop'); void hop.getBBox; hop.getBoundingClientRect(); hop.classList.add('ae-hop');
    A.ifade(ogr, 'saskin'); setTimeout(function () { A.ifade(ogr, 'rahat'); }, 520);
  };
  $$('.at-oda', svg).forEach(function (g) { g.addEventListener('mouseenter', function () { bak(g.getAttribute('data-oda')); }); g.addEventListener('focus', function () { bak(g.getAttribute('data-oda')); }); });
  $$('[data-oda-b]', sec).forEach(function (b) { b.addEventListener('mouseenter', function () { bak(b.getAttribute('data-oda-b')); }); });
};
/* kaydırınca beliren öğeler ve dolan çubuklar */
var io = W.IntersectionObserver ? new IntersectionObserver(function (L) { L.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('ae-gor'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -6% 0px' }) : null;
var BELIR = '.at-dk, .at-al-g > *, .at-ju-g > *, .at-kp-l > li, .ae-anim, .at-ar-n > button, .ae-devam';
var goster = function (kap) {
  if (RM() || !io) return;
  var sayac = new Map();
  $$(BELIR, kap).forEach(function (e) {
    if (e.__aeB || e.closest('.at-sim')) return; e.__aeB = true;
    var p = e.parentNode, n = sayac.get(p) || 0; sayac.set(p, n + 1);
    e.style.setProperty('--ae-i', Math.min(n, 12)); e.classList.add('ae-gizle'); io.observe(e);
  });
  $$('[style*="--p"]', kap).forEach(function (e) { if (e.__aeP || e.closest('#at-rol')) return; e.__aeP = true; e.classList.add('ae-p'); });
};
var anaGozle = function () {
  var m = D.getElementById('at-main'); if (!m) return;
  var bekle = 0;
  new MutationObserver(function () {
    if (bekle) return; bekle = setTimeout(function () {
      bekle = 0;
      $$('.at-dk[data-ders]', m).forEach(kartGelistir);
      var sec = m.querySelector('.at-sahne'); if (sec) sahneGelistir(sec);
      goster(m); koyuDuzelt(m);
    }, 16);
  }).observe(m, { childList: true, subtree: true });
  var sg = D.getElementById('at-sim-g'), sgZ = 0;
  if (sg) new MutationObserver(function () { var a = sg.querySelector('article.at-konu'); if (a) konuGelistir(a); clearTimeout(sgZ); sgZ = setTimeout(function () { koyuDuzelt(D.getElementById('at-sim')); }, 30); }).observe(sg, { childList: true, subtree: true });
  D.addEventListener('click', function () { if (D.body.getAttribute('data-tema') === 'koyu') setTimeout(koyuHepsi, 60); });
  new MutationObserver(function (L) { L.forEach(function (x) { [].forEach.call(x.addedNodes, function (n) { if (n.classList && (n.classList.contains('at-modal') || n.classList.contains('ae-menu'))) setTimeout(function () { koyuDuzelt(n); }, 0); }); }); }).observe(D.body, { childList: true });
};
anaGozle();

/* başlangıç */
xpIzle(); seriCiz();
setTimeout(function () { paketler(function () { }); }, 1200); /* arama dizinini arka planda hazırla */

/* test ve hata ayıklama */
W.AEK = { paletAc: paletAc, aramaYap: function (s, t) { return aramaYap(s, t).map(function (r) { return r.tur + ': ' + r.ad; }); }, tekrarAc: tekrarAc, srs: function () { return SRS; }, kartEkle: function (id) { kartEkle(id); srsKaydet(); }, vadeli: vadeli, gunluk: function () { return GN; }, seri: seri, not: function () { return NOT; }, son: function () { return SON; }, sonAc: sonAc, tema: function (t) { if (t) { temaTercih = t; ls.set('tema', t); temaUygula(); } return temaEtkin(); }, paketler: paketler };
})();
