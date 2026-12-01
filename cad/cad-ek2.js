/* ===================== ACADEX CAD · EK 2: arayüz, görsel ve animasyon (02.12.2026) =====================
   Fonksiyon : 1) Komut paleti (Ctrl+K) + komut satırında canlı öneri / Tab ile tamamlama
               2) İmleç altı nesne vurgusu + seçim için canlı ölçü balonu (HUD)
               3) Geçmiş paneli: geri al / yinele adımları, tıklayıp o ana dönme
               4) Mini harita: bütün çizim + görünür alan, sürükleyerek gezinme
   Görsel    : 5) Tuval temaları: koyu, mavi kopya, açık, kâğıt
               6) 3B kütle önizleme: duvar + kapı/pencere boşlukları + kolon + mahal zemini
               7) Renkli, etiketli yakalama işaretleri ve yeni imleç
               8) Araç ipucu kartları
   Animasyon : 9) Yumuşak yakınlaştırma / kaydırma   10) Nesne giriş / silme efekti
              11) Çizimi oynat (timelapse)            12) Pencere, panel ve log geçişleri
   Çekirdeğe dokunmaz: CUI/CAD/CKOM/CAPP üzerindeki kancalar (ekUst, ekOn, cizildi, degisti, yakinlas…) sarılır.
   Hareket azaltma tercihinde (prefers-reduced-motion) animasyonlar kapanır, işlevler kalır. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, D = document, W = window;
if (!C || !U || !K || !A || !U.d || !U.ekUst) return;
var G = C.G;
var X = U.esc;
var q = function (s, k) { return (k || D).querySelector(s); };
var qa = function (s, k) { return [].slice.call((k || D).querySelectorAll(s)); };
var azHareket = function () { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); };
var ls = {
  get: function (k, v) { try { var x = localStorage.getItem('acadex.cad.ek2.' + k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } },
  set: function (k, v) { try { localStorage.setItem('acadex.cad.ek2.' + k, JSON.stringify(v)); } catch (e) { } }
};
var el = function (tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
var TRK = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
var trn = function (s) { return String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, function (c) { return TRK[c]; }); };
var fb = function (n, o) { try { return C.bicim(U.d, n, o); } catch (e) { return String(Math.round(n * 100) / 100); } };
var log = function (t, c) { K.logCb(t, c || 'bilgi'); };
var acikMi = function () { return U.tema === 'acik'; };
var simdi = function () { return performance.now(); };
var tuval = q('#cd-tuval'), svgKok = q('#cd-svg'), cOn = q('#cd-k-on');
if (!tuval || !svgKok || !cOn) return;
var xOn = cOn.getContext('2d');
var RAD = Math.PI / 180;
var GRUP_AD = { ciz: 'Çiz', duz: 'Düzenle', olcu: 'Ölçü', kisit: 'Kısıt', blok: 'Blok', yardim: 'Sorgu', mimari: 'Mimari', pafta: 'Pafta', altlik: 'Altlık' };
var TIP_TR = { line: 'Çizgi', pline: 'Polyline', circle: 'Daire', arc: 'Yay', ellipse: 'Elips', text: 'Yazı', mtext: 'Çok satırlı yazı', dim: 'Ölçü', hatch: 'Tarama', insert: 'Blok', leader: 'Kılavuz', point: 'Nokta', duvar: 'Duvar', kolon: 'Kolon', kapi: 'Kapı', pencere: 'Pencere', mahal: 'Mahal', kot: 'Kot', aks: 'Aks', tablo: 'Tablo' };
var tipAd = function (t) { return (C.TIP_ADLARI && C.TIP_ADLARI[t]) || TIP_TR[t] || t; };
var IK = {
  ara: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
  saat: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  kup: '<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
  oynat: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.8v6.4l5.2-3.2z"/></svg>',
  harita: '<svg viewBox="0 0 24 24"><path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  genel: '<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>',
  islem: '<svg viewBox="0 0 24 24"><path d="m13 3-8 11h6l-1 7 8-11h-6z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 6.5v11M15 6.5v11"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  basa: '<svg viewBox="0 0 24 24"><path d="M6 6v12M18 6 9 12l9 6z"/></svg>',
  indir: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>'
};

/* =========================================================================================
   STİL
   ========================================================================================= */
var css = el('style'); css.id = 'cd-ek2-css';
css.textContent = [
':root{--e2-cam:rgba(17,21,29,.92);--e2-cam2:rgba(255,255,255,.07);--e2-yazi:#E8ECF2;--e2-soluk:#97A0B3;--e2-cizgi:rgba(255,255,255,.12);--e2-vurgu:#4FA3FF;--e2-golge:0 16px 40px rgba(0,0,0,.38)}',
'body.acik{--e2-cam:rgba(255,255,255,.95);--e2-cam2:rgba(20,30,50,.05);--e2-yazi:#1E2230;--e2-soluk:#687085;--e2-cizgi:rgba(20,30,50,.12);--e2-vurgu:#2F6BFF;--e2-golge:0 14px 36px rgba(16,24,40,.16)}',
'.e2-cam{background:var(--e2-cam);color:var(--e2-yazi);border:1px solid var(--e2-cizgi);box-shadow:var(--e2-golge);-webkit-backdrop-filter:blur(12px) saturate(1.3);backdrop-filter:blur(12px) saturate(1.3)}',
'.e2-cam svg,.e2-palet svg,.e2-3b svg,.e2-tema svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
'.e2-ub svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
'.e2-ub.on{background:var(--mavi);color:#fff;border-color:var(--mavi)}',
'@media (max-width:1240px){.e2-ub[data-e2="harita"],.e2-ub[data-e2="oynat"]{display:none}}',
'kbd.e2k,.e2-palet kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;border:1px solid var(--e2-cizgi);background:var(--e2-cam2);font:600 10.5px "JetBrains Mono",monospace;color:var(--e2-soluk)}',
/* tuval temaları */
'.cd-tuval{transition:background-color .45s var(--ease)}',
'body[data-tuval="mavi"]{--tuval:#123B6B}',
'body[data-tuval="mavi"] .cd-tuval{background:radial-gradient(130% 100% at 50% 35%,#18508E 0%,#11396A 62%,#0B2747 100%)}',
'body[data-tuval="kagit"]{--tuval:#F4EFE2}',
'body[data-tuval="kagit"] .cd-tuval{background-color:#F4EFE2;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.85%27 numOctaves=%273%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .18 0 0 0 .07 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E"),radial-gradient(120% 100% at 50% 40%,rgba(255,255,255,.55),rgba(214,200,168,.25))}',
'.e2-tperde{position:absolute;inset:0;z-index:4;pointer-events:none;opacity:1;transition:opacity .42s var(--ease)}',
/* tema seçici */
'.e2-tema{position:fixed;z-index:120;width:300px;padding:12px;border-radius:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.e2-tema h4{grid-column:1/-1;margin:0 2px 2px;font:700 11px "Instrument Sans",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--e2-soluk)}',
'.e2-tema button{all:unset;cursor:pointer;border-radius:10px;border:2px solid transparent;padding:4px;display:grid;gap:6px;font:600 12px "Instrument Sans",sans-serif;color:var(--e2-yazi);transition:border-color .2s,transform .2s var(--ease)}',
'.e2-tema button:hover{transform:translateY(-2px)}.e2-tema button:focus-visible{outline:2px solid var(--e2-vurgu);outline-offset:2px}',
'.e2-tema button[aria-pressed="true"]{border-color:var(--e2-vurgu)}',
'.e2-tema i{display:block;height:64px;border-radius:7px;border:1px solid var(--e2-cizgi);background-size:12px 12px,60px 60px,auto;position:relative;overflow:hidden}',
'.e2-tema i:after{content:"";position:absolute;left:16%;top:22%;width:52%;height:46%;border:1.6px solid var(--cz);border-radius:2px}',
/* komut paleti */
'.e2-palet{position:fixed;inset:0;z-index:200;display:flex;align-items:flex-start;justify-content:center;padding:13vh 16px 16px;background:rgba(10,14,22,.42)}',
'.e2-palet[hidden]{display:none}',
'.e2-pk{width:min(660px,100%);max-height:70vh;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:#fff;color:#1E2230;box-shadow:0 30px 80px rgba(8,12,24,.45);border:1px solid rgba(0,0,0,.08)}',
'.e2-pa{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #E6E9EF}',
'.e2-pa svg{width:20px;height:20px;color:#7A8193}',
'.e2-pa input{flex:1;border:0;outline:0;font:500 16px "Instrument Sans",sans-serif;color:#1E2230;background:transparent;min-width:0}',
'.e2-palet kbd{border-color:#DDE1E8;background:#F4F6F9;color:#687085}',
'.e2-pl{overflow-y:auto;overflow-x:hidden;padding:6px;scroll-padding:8px}.e2-po > div{min-width:0}',
'.e2-pg{padding:10px 10px 4px;font:700 10.5px "Instrument Sans",sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#8A91A2}',
'.e2-po{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:10px;background:transparent;text-align:left;cursor:pointer;color:inherit;font:inherit}',
'.e2-po i{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:#F0F3F8;color:#3B4252}',
'.e2-po i svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
'.e2-po b{display:block;font:600 14px "Instrument Sans",sans-serif}.e2-po b mark{background:none;color:#2F6BFF}',
'.e2-po small{display:block;font:400 12px "Instrument Sans",sans-serif;color:#7A8193;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.e2-po span{display:flex;gap:4px;align-items:center;font:600 11px "JetBrains Mono",monospace;color:#8A91A2}',
'.e2-po[aria-selected="true"]{background:#EAF0FF}.e2-po[aria-selected="true"] i{background:#2F6BFF;color:#fff}',
'.e2-pbos{padding:28px;text-align:center;color:#7A8193;font:500 14px "Instrument Sans",sans-serif}',
'.e2-pf{display:flex;gap:16px;padding:9px 16px;border-top:1px solid #E6E9EF;background:#FAFBFC;font:500 11.5px "Instrument Sans",sans-serif;color:#7A8193}',
'.e2-pf span{display:flex;gap:4px;align-items:center}',
'@media (max-width:640px){.e2-pf{display:none}.e2-po span{display:none}}',
/* satır içi öneri */
'.cd-satir{position:relative}',
'.e2-oner{position:absolute;left:0;bottom:calc(100% + 6px);z-index:40;min-width:300px;max-width:min(460px,92vw);padding:5px;border-radius:12px}',
'.e2-oner[hidden]{display:none}',
'.e2-oner button{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:baseline;width:100%;padding:6px 9px;border:0;border-radius:8px;background:transparent;color:inherit;text-align:left;cursor:pointer;font:500 13px "Instrument Sans",sans-serif}',
'.e2-oner button b{font:700 12.5px "JetBrains Mono",monospace;color:var(--e2-vurgu)}',
'.e2-oner button small{font:500 11px "JetBrains Mono",monospace;color:var(--e2-soluk)}',
'.e2-oner button[aria-selected="true"],.e2-oner button:hover{background:var(--e2-cam2)}',
'.e2-oner .e2-oi{padding:5px 9px 3px;font:500 11px "Instrument Sans",sans-serif;color:var(--e2-soluk);display:flex;gap:6px;align-items:center}',
/* tuval üstü katmanlar */
'.e2-ust{position:absolute;inset:0;pointer-events:none;z-index:6}',
'.e2-ust > *{pointer-events:auto;cursor:default}',
'.e2-sutun{position:absolute;top:12px;right:12px;display:flex;flex-direction:column;gap:10px;align-items:flex-end;pointer-events:none;max-height:calc(100% - 24px)}',
'.e2-sutun > *{pointer-events:auto;cursor:default}',
'.e2-sutun{transition:right .38s var(--ease)}.cd-tam.cd-cekmece .e2-sutun{right:calc(var(--panel) + 12px)}',
/* HUD */
'.e2-hud{position:absolute;left:0;top:0;z-index:7;pointer-events:none;min-width:150px;max-width:250px;padding:8px 10px 9px;border-radius:11px;font:500 12px "Instrument Sans",sans-serif;opacity:0;transition:opacity .18s}',
'.e2-hud.on{opacity:1}',
'.e2-hud h5{margin:0 0 5px;display:flex;align-items:center;gap:6px;font:700 11px "Instrument Sans",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--e2-soluk)}',
'.e2-hud h5 i{width:7px;height:7px;border-radius:50%;background:var(--e2-vurgu);box-shadow:0 0 0 3px rgba(79,163,255,.22)}',
'.e2-hud dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 12px}',
'.e2-hud dt{color:var(--e2-soluk)}.e2-hud dd{margin:0;text-align:right;font:600 12px "JetBrains Mono",monospace;white-space:nowrap}',
/* geçmiş */
'.e2-gec{width:270px;max-height:min(440px,60vh);display:flex;flex-direction:column;border-radius:14px;overflow:hidden}',
'.e2-gec[hidden],.e2-harita[hidden]{display:none}',
'.e2-bas{display:flex;align-items:center;gap:8px;padding:9px 10px 8px 12px;border-bottom:1px solid var(--e2-cizgi);font:700 12px "Instrument Sans",sans-serif}',
'.e2-bas small{font-weight:500;color:var(--e2-soluk)}.e2-bas .bos{flex:1}',
'.e2-bas button{all:unset;display:grid;place-items:center;width:24px;height:24px;border-radius:6px;cursor:pointer;color:var(--e2-soluk)}',
'.e2-bas button:hover{background:var(--e2-cam2);color:var(--e2-yazi)}',
'.e2-gl{list-style:none;margin:0;padding:6px;overflow:auto;flex:1}',
'.e2-gl li button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:14px 1fr auto;gap:8px;align-items:center;width:100%;padding:6px 8px;border-radius:8px;font:500 12.5px "Instrument Sans",sans-serif}',
'.e2-gl li button:hover{background:var(--e2-cam2)}',
'.e2-gl li button:focus-visible{outline:2px solid var(--e2-vurgu)}',
'.e2-gl li i{width:9px;height:9px;border-radius:50%;border:2px solid var(--e2-soluk);justify-self:center}',
'.e2-gl li small{font:500 10.5px "JetBrains Mono",monospace;color:var(--e2-soluk)}',
'.e2-gl li.simdi button{background:rgba(79,163,255,.16)}.e2-gl li.simdi i{background:var(--e2-vurgu);border-color:var(--e2-vurgu);box-shadow:0 0 0 3px rgba(79,163,255,.25)}',
'.e2-gl li.ileri button{opacity:.45}.e2-gl li.ileri i{border-style:dashed}',
'.e2-gf{display:flex;gap:6px;padding:8px;border-top:1px solid var(--e2-cizgi)}',
'.e2-gf button{flex:1;padding:6px 8px;border-radius:8px;border:1px solid var(--e2-cizgi);background:var(--e2-cam2);color:var(--e2-yazi);font:600 12px "Instrument Sans",sans-serif;cursor:pointer}',
'.e2-gf button:disabled{opacity:.4;cursor:default}',
/* mini harita */
'.e2-harita{border-radius:12px;overflow:hidden;width:212px}',
'.e2-harita canvas{display:block;width:212px;height:136px;cursor:grab;touch-action:none}',
'.e2-harita canvas:active{cursor:grabbing}',
'.e2-harita .e2-bas{padding:5px 6px 5px 10px;font-size:11px}',
'@media (max-width:900px){.e2-harita{display:none!important}}',
/* araç ipucu */
'.e2-ipucu{position:fixed;z-index:150;width:290px;padding:12px 13px 11px;border-radius:13px;pointer-events:none;font:500 12.5px/1.45 "Instrument Sans",sans-serif;background:rgba(17,21,29,.96);color:#E8ECF2;border:1px solid rgba(255,255,255,.1);box-shadow:0 18px 44px rgba(0,0,0,.35);opacity:0;transform:translateX(-6px);transition:opacity .16s,transform .2s var(--ease)}',
'.e2-ipucu.on{opacity:1;transform:none}',
'.e2-ipucu header{display:flex;align-items:center;gap:9px;margin-bottom:6px}',
'.e2-ipucu header i{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#2F6BFF;color:#fff;flex:none}',
'.e2-ipucu header i svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
'.e2-ipucu header b{display:block;font:700 14px "Instrument Sans",sans-serif}',
'.e2-ipucu header span{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}',
'.e2-ipucu header em{font:600 10.5px "JetBrains Mono",monospace;font-style:normal;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.1);color:#B7C0D2}',
'.e2-ipucu p{margin:0 0 7px;color:#C5CCDA}',
'.e2-ipucu code{display:block;margin:0 0 7px;padding:6px 8px;border-radius:7px;background:rgba(255,255,255,.07);font:500 11px/1.4 "JetBrains Mono",monospace;color:#9FD3FF;white-space:normal}',
'.e2-ipucu ol{margin:0 0 6px;padding-left:18px;color:#C5CCDA}.e2-ipucu li{margin:1px 0}',
'.e2-ipucu footer{font-size:11.5px;color:#8E97AA;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}',
'.e2-ipucu kbd{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 4px;border-radius:4px;border:1px solid rgba(255,255,255,.18);font:600 10.5px "JetBrains Mono",monospace;color:#fff}',
/* çizimi oynat */
'.e2-ta-ort{position:absolute;inset:0;z-index:5;cursor:default}',
'.e2-ta{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:999px;width:min(620px,calc(100% - 24px))}',
'.e2-ta button{all:unset;cursor:pointer;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;flex:none}',
'.e2-ta button:hover{background:var(--e2-cam2)}.e2-ta button:focus-visible{outline:2px solid var(--e2-vurgu)}',
'.e2-ta button.ana{background:var(--e2-vurgu);color:#fff}.e2-ta button.ana:hover{filter:brightness(1.1)}',
'.e2-ta input[type=range]{flex:1;min-width:60px;accent-color:var(--e2-vurgu)}',
'.e2-ta output{font:600 11.5px "JetBrains Mono",monospace;color:var(--e2-soluk);min-width:74px;text-align:center;white-space:nowrap}',
'.e2-ta .hiz{all:unset;cursor:pointer;font:700 11.5px "JetBrains Mono",monospace;padding:5px 8px;border-radius:999px;border:1px solid var(--e2-cizgi);min-width:26px;text-align:center}',
'.e2-ta-et{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:8;padding:6px 12px;border-radius:999px;font:600 12px "Instrument Sans",sans-serif;white-space:nowrap}',
/* 3B */
'.e2-3b{position:fixed;inset:0;z-index:210;display:flex;align-items:center;justify-content:center;padding:3vh 3vw;background:rgba(8,12,20,.55)}',
'.e2-3b[hidden]{display:none}',
'.e2-3k{position:relative;width:100%;height:100%;max-width:1400px;border-radius:18px;overflow:hidden;background:#141922;box-shadow:0 30px 90px rgba(0,0,0,.5);display:flex;flex-direction:column}',
'.e2-3u{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px 10px 16px;background:rgba(255,255,255,.04);border-bottom:1px solid rgba(255,255,255,.08);color:#E8ECF2;font:500 12.5px "Instrument Sans",sans-serif}',
'.e2-3u h3{margin:0;font:700 15px "Instrument Sans",sans-serif;display:flex;align-items:center;gap:8px}',
'.e2-3u .bil{color:#97A0B3;font-size:12px}.e2-3u .bos{flex:1}',
'.e2-3u button{all:unset;cursor:pointer;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.12);font:600 12px "Instrument Sans",sans-serif;color:#E8ECF2;display:flex;gap:6px;align-items:center}',
'.e2-3u button:hover{background:rgba(255,255,255,.08)}.e2-3u button[aria-pressed="true"]{background:#2F6BFF;border-color:#2F6BFF}',
'.e2-3u button:focus-visible{outline:2px solid #4FA3FF}',
'.e2-3u label{display:flex;align-items:center;gap:7px;color:#B7C0D2}.e2-3u input[type=range]{width:110px;accent-color:#4FA3FF}',
'.e2-3u output{font:600 11.5px "JetBrains Mono",monospace;min-width:52px}',
'.e2-3c{flex:1;position:relative;min-height:0}.e2-3c canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}.e2-3c canvas:active{cursor:grabbing}',
'.e2-3not{position:absolute;left:14px;bottom:12px;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,.35);color:#B7C0D2;font:500 11.5px "Instrument Sans",sans-serif;pointer-events:none}',
'.e2-3bos{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#B7C0D2;font:500 14px/1.6 "Instrument Sans",sans-serif;padding:24px}.e2-3bos[hidden]{display:none}',
/* geçişler */
'@media (prefers-reduced-motion:no-preference){',
' .cd-modal:not([hidden]){animation:e2Sol .2s ease both}',
' .cd-modal:not([hidden]) .cd-mk{animation:e2Pop .34s var(--ease) both}',
' .cd-modal.e2-kapan{animation:e2SolCik .17s ease both}',
' .cd-modal.e2-kapan .cd-mk{animation:e2PopCik .17s ease both}',
' #cd-log p:last-child{animation:e2Log .32s var(--ease) both}',
' .cd-panel:not([hidden]){animation:e2Panel .3s var(--ease) both}',
' .cd-arac{transition:background-color .18s,color .18s,transform .16s var(--ease)}',
' .cd-arac:active{transform:scale(.88)}',
' .cd-arac.on{animation:e2Halka 1.8s ease-out infinite}',
' .cd-tb{transition:background-color .18s,color .18s,transform .16s var(--ease),box-shadow .2s}',
' .cd-tb:active{transform:translateY(1px) scale(.96)}',
' .cd-modlar button{transition:background-color .2s,color .2s,transform .16s var(--ease)}',
' .cd-modlar button:active{transform:scale(.94)}',
' .e2-palet:not([hidden]){animation:e2Sol .16s ease both}',
' .e2-palet:not([hidden]) .e2-pk{animation:e2Pop .3s var(--ease) both}',
' .e2-oner:not([hidden]){animation:e2Yuk .18s var(--ease) both}',
' .e2-gec:not([hidden]),.e2-harita:not([hidden]){animation:e2Sag .3s var(--ease) both}',
' .e2-gl li{animation:e2Log .25s var(--ease) both}',
' .e2-tema{animation:e2Pop .24s var(--ease) both}',
' .e2-ta{animation:e2Yuk2 .36s var(--ease) both}',
' .e2-3b:not([hidden]){animation:e2Sol .2s ease both}',
' .e2-3b:not([hidden]) .e2-3k{animation:e2Pop .4s var(--ease) both}',
' .e2-ub.yeni{animation:e2Ziplat 1.1s var(--ease) 2}',
'}',
'@keyframes e2Sol{from{opacity:0}to{opacity:1}}@keyframes e2SolCik{from{opacity:1}to{opacity:0}}',
'@keyframes e2Pop{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
'@keyframes e2PopCik{from{opacity:1;transform:none}to{opacity:0;transform:translateY(6px) scale(.98)}}',
'@keyframes e2Log{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}',
'@keyframes e2Panel{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
'@keyframes e2Yuk{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
'@keyframes e2Yuk2{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}',
'@keyframes e2Sag{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}',
'@keyframes e2Halka{0%{box-shadow:0 0 0 0 rgba(47,107,255,.5)}70%{box-shadow:0 0 0 7px rgba(47,107,255,0)}100%{box-shadow:0 0 0 0 rgba(47,107,255,0)}}',
'@keyframes e2Ziplat{0%,100%{transform:none}30%{transform:translateY(-3px)}60%{transform:translateY(1px)}}'
].join('\n');
D.head.appendChild(css);

/* tuval üstü kap: HUD, sağ sütun (mini harita + geçmiş), oynatma çubuğu */
var ust = el('div', 'e2-ust'); tuval.appendChild(ust);
var sutun = el('div', 'e2-sutun'); ust.appendChild(sutun);

/* =========================================================================================
   ORTAK: son kullanılan komutlar, durum
   ========================================================================================= */
var SON = ls.get('son', []);
var sonEkle = function (ad) { if (!ad) return; SON = [ad].concat(SON.filter(function (x) { return x !== ad; })).slice(0, 8); ls.set('son', SON); };
var zaman = { aktif: false }; /* çizimi oynat durumu (aşağıda) */

/* =========================================================================================
   9) YUMUŞAK YAKINLAŞTIRMA / KAYDIRMA
   ========================================================================================= */
var animNo = 0, sonBelge = null;
var gorAnim = function (hedef, sure) {
  var bas = { x: U.gor.x, y: U.gor.y, z: U.gor.z };
  if (azHareket() || D.hidden || !isFinite(hedef.z) || hedef.z <= 0) { U.gor.x = hedef.x; U.gor.y = hedef.y; U.gor.z = hedef.z; U.ciz(); return; }
  var no = ++animNo, t0 = simdi(), lz0 = Math.log(bas.z), lz1 = Math.log(hedef.z);
  /* uzak geçişlerde araya hafif bir uzaklaşma: "uçuş" hissi */
  var ekran = Math.hypot(hedef.x - bas.x, hedef.y - bas.y) * Math.min(bas.z, hedef.z) / Math.max(U.w, U.h);
  var tepe = Math.min(.9, Math.max(0, ekran - .6) * .35);
  var adim = function () {
    if (no !== animNo) return;
    var t = Math.min(1, (simdi() - t0) / sure), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    U.gor.z = Math.exp(lz0 + (lz1 - lz0) * e - tepe * Math.sin(Math.PI * e));
    U.gor.x = bas.x + (hedef.x - bas.x) * e; U.gor.y = bas.y + (hedef.y - bas.y) * e;
    if (t < 1) { U.cizIste(); requestAnimationFrame(adim); } else { U.ciz(); if (U.hareketSimdi) try { U.hareketSimdi(); } catch (er) { } }
  };
  requestAnimationFrame(adim);
};
var yk0 = U.yakinlas;
U.yakinlas = function (k, pay) {
  var ilk = sonBelge !== U.d; sonBelge = U.d;
  if (!k || ilk || zaman.aktif || azHareket() || D.hidden) { animNo++; return yk0.apply(this, arguments); }
  var w = Math.max(k[2] - k[0], 1e-3), h = Math.max(k[3] - k[1], 1e-3), p = pay || 1.15;
  gorAnim({ x: (k[0] + k[2]) / 2, y: (k[1] + k[3]) / 2, z: Math.min(U.w / (w * p), U.h / (h * p), 4000) }, 520);
};
/* tekerlek: hedef yakınlığa doğru akıcı yaklaşma, imleç altındaki nokta sabit */
var zh = null, zhDongu = null;
var zhAdim = function () {
  zhDongu = null; if (!zh) return;
  var lz = Math.log(U.gor.z), lt = Math.log(zh.z), nl = lz + (lt - lz) * .32, bitti = Math.abs(lt - nl) < .003;
  U.gor.z = Math.exp(bitti ? lt : nl);
  U.gor.x = zh.wx - (zh.mx - U.w / 2) / U.gor.z; U.gor.y = zh.wy - (U.h / 2 - zh.my) / U.gor.z;
  U.cizIste();
  if (bitti) { zh = null; if (U.hareketSimdi) try { U.hareketSimdi(); } catch (er) { } return; }
  zhDongu = requestAnimationFrame(zhAdim);
};
tuval.addEventListener('wheel', function (e) {
  var hedefte = svgKok.contains(e.target) || (zaman.ort && e.target === zaman.ort);
  if (!hedefte || azHareket()) return;
  e.preventDefault(); e.stopPropagation(); animNo++;
  var r = svgKok.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  var dy = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
  if (e.ctrlKey) dy *= 3; /* dokunmatik yüzey sıkıştırma */
  var k = Math.exp(-Math.max(-260, Math.min(260, dy)) * .00165);
  var z0 = zh ? zh.z : U.gor.z;
  zh = { z: Math.max(1e-4, Math.min(1e5, z0 * k)), wx: U.wx(mx), wy: U.wy(my), mx: mx, my: my };
  if (D.hidden) { zhAdim(); return; }
  if (!zhDongu) zhDongu = requestAnimationFrame(zhAdim);
}, { capture: true, passive: false });
svgKok.addEventListener('pointerdown', function () { animNo++; zh = null; }, true);

/* =========================================================================================
   10) NESNE GİRİŞ / SİLME EFEKTİ
   ========================================================================================= */
var fxOnce = null, fxL = [], fxDongu = null;
var FX_SURE = { yeni: 760, sil: 560 };
var anlik = function (d) { var m = {}; for (var i = 0; i < d.v.length; i++) m[d.v[i].id] = d.v[i]; return { d: d, m: m, n: d.v.length, s: C.surum }; };
var fxDon = function () {
  fxDongu = null; if (!fxL.length) return;
  U.ciz();
  if (fxL.length) fxDongu = requestAnimationFrame(fxDon);
};
var fxBaslat = function () { if (!fxDongu && !D.hidden) fxDongu = requestAnimationFrame(fxDon); };
var fxEkle = function (v, tur) { if (azHareket()) return; fxL.push({ v: v, t0: simdi(), tur: tur }); if (fxL.length > 500) fxL.splice(0, fxL.length - 500); fxBaslat(); };
var fxKontrol = function () {
  var d = U.d; if (zaman.aktif) return;
  if (!fxOnce || fxOnce.d !== d) { fxOnce = d.v.length < 40000 ? anlik(d) : { d: d, m: null, n: d.v.length, s: C.surum }; return; }
  if (fxOnce.s === C.surum && fxOnce.n === d.v.length) return;
  if (!fxOnce.m || d.v.length >= 40000) { fxOnce = { d: d, m: null, n: d.v.length, s: C.surum }; return; }
  var yeni = anlik(d), ek = [], sil = [];
  for (var i = 0; i < d.v.length; i++) if (!fxOnce.m[d.v[i].id]) ek.push(d.v[i]);
  for (var id in fxOnce.m) if (!yeni.m[id]) sil.push(fxOnce.m[id]);
  fxOnce = yeni;
  if (ek.length + sil.length > 600 || azHareket()) return;
  ek.forEach(function (v) { fxEkle(v, 'yeni'); }); sil.forEach(function (v) { fxEkle(v, 'sil'); });
};
U.ekUst.push(function (x) {
  if (!fxL.length) return;
  var t = simdi(), ac = acikMi();
  fxL = fxL.filter(function (o) { return t - o.t0 < FX_SURE[o.tur]; });
  fxL.forEach(function (o) {
    var p = (t - o.t0) / FX_SURE[o.tur];
    x.save();
    try {
      if (o.tur === 'yeni') {
        var e = 1 - p, fl = Math.max(0, 1 - p * 3.2); /* kısa beyaz parlama + uzun sönen ışıma */
        x.globalAlpha = .25 + .7 * e;
        U.cizVarlik(x, [o.v], { renk: fl > 0 ? (ac ? '#0B4FE0' : '#FFFFFF') : (ac ? '#1F6FFF' : '#9FE2FF'), sw: 1.4 + 4 * e * e, da: '' }, ac ? 'rgba(31,111,255,.55)' : 'rgba(110,205,255,.95)');
      } else {
        x.globalAlpha = (1 - p) * .9;
        U.cizVarlik(x, [o.v], { renk: '#FF6B5F', sw: 1.4 + 2.6 * (1 - p), da: '5 4' }, 'rgba(255,90,79,.7)');
      }
    } catch (er) { }
    x.restore();
  });
});

/* =========================================================================================
   5) TUVAL TEMALARI
   ========================================================================================= */
var TEMA = [
  { id: 'koyu', ad: 'Koyu', tema: 'koyu', bg: '#1C2029', iz: 'rgba(255,255,255,.08)', cz: '#C8CDD6' },
  { id: 'mavi', ad: 'Mavi kopya', tema: 'koyu', bg: '#13406F', iz: 'rgba(255,255,255,.14)', cz: '#FFFFFF' },
  { id: 'acik', ad: 'Açık', tema: 'acik', bg: '#FAFBFC', iz: 'rgba(0,0,0,.07)', cz: '#1E2230' },
  { id: 'kagit', ad: 'Kâğıt', tema: 'acik', bg: '#F4EFE2', iz: 'rgba(80,60,30,.1)', cz: '#3A3226' }
];
var temaBul = function (id) { return TEMA.filter(function (t) { return t.id === id; })[0] || TEMA[0]; };
var temaSimdi = function () { return D.body.getAttribute('data-tuval') || U.tema; };
var temaUygula = function (id, anim) {
  var t = temaBul(id), eski = getComputedStyle(tuval).backgroundColor;
  if (anim && !azHareket() && temaSimdi() !== t.id) {
    var perde = el('div', 'e2-tperde'); perde.style.background = eski; tuval.appendChild(perde);
    requestAnimationFrame(function () { requestAnimationFrame(function () { perde.style.opacity = '0'; }); });
    setTimeout(function () { perde.remove(); }, 520);
  }
  U.tema = t.tema; D.body.classList.toggle('acik', t.tema === 'acik'); D.body.setAttribute('data-tuval', t.id);
  try { localStorage.setItem('acadex.cad.tema', t.tema); } catch (e) { }
  ls.set('tuval', t.id); harita.imza = ''; U.ciz(true);
};
var temaSonraki = function () { var i = TEMA.indexOf(temaBul(temaSimdi())); temaUygula(TEMA[(i + 1) % TEMA.length].id, true); log('Tuval teması: ' + temaBul(temaSimdi()).ad + '.'); };
var temaPop = null;
var temaKapat = function () { if (temaPop) { temaPop.remove(); temaPop = null; } };
var temaAc = function (btn) {
  if (temaPop) { temaKapat(); return; }
  var p = temaPop = el('div', 'e2-tema e2-cam'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Tuval teması');
  var su = temaSimdi();
  p.innerHTML = '<h4>Tuval teması</h4>' + TEMA.map(function (t) { return '<button type="button" data-tm="' + t.id + '" aria-pressed="' + (t.id === su) + '"><i style="--cz:' + t.cz + ';background-color:' + t.bg + ';background-image:linear-gradient(' + t.iz + ' 1px,transparent 1px),linear-gradient(90deg,' + t.iz + ' 1px,transparent 1px)"></i>' + t.ad + '</button>'; }).join('');
  D.body.appendChild(p);
  var r = btn.getBoundingClientRect(); p.style.top = (r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(W.innerWidth - 308, r.right - 300)) + 'px';
  p.addEventListener('click', function (e) { var b = e.target.closest('[data-tm]'); if (!b) return; temaUygula(b.getAttribute('data-tm'), true); temaKapat(); });
  var bf = q('[aria-pressed="true"]', p); if (bf) bf.focus();
};
D.addEventListener('pointerdown', function (e) { if (temaPop && !temaPop.contains(e.target) && !e.target.closest('[data-is="tema"]')) temaKapat(); }, true);
D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && temaPop) { temaKapat(); e.stopPropagation(); } }, true);
var temaBtn = q('[data-is="tema"]');
if (temaBtn) {
  temaBtn.setAttribute('aria-label', 'Tuval teması'); temaBtn.title = 'Tuval teması: koyu, mavi kopya, açık, kâğıt';
  temaBtn.addEventListener('click', function (e) { e.stopPropagation(); temaAc(temaBtn); });
}

/* =========================================================================================
   4) MİNİ HARİTA
   ========================================================================================= */
var harita = { acik: ls.get('harita', true), imza: '', gor: null, cache: null, dpr: 1, w: 212, h: 136 };
var hKut = el('section', 'e2-harita e2-cam'); hKut.setAttribute('aria-label', 'Mini harita');
hKut.innerHTML = '<div class="e2-bas">' + IK.harita + '<span>Mini harita</span><span class="bos"></span><button type="button" data-h="kapat" aria-label="Mini haritayı kapat" title="Kapat">' + IK.x + '</button></div><canvas aria-label="Çizimin tamamı; görünür alanı taşımak için sürükle" role="img"></canvas>';
sutun.appendChild(hKut);
var hCv = q('canvas', hKut), hX = hCv.getContext('2d');
var BG = { koyu: '#141820', mavi: '#0F3360', acik: '#FFFFFF', kagit: '#EEE7D5' };
var kapsamKutu = function () {
  var ix = U.indeks(), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  ix.b.forEach(function (b) { if (!b) return; if (b[0] < x0) x0 = b[0]; if (b[1] < y0) y0 = b[1]; if (b[2] > x1) x1 = b[2]; if (b[3] > y1) y1 = b[3]; });
  return isFinite(x0) ? [x0, y0, x1, y1] : null;
};
var haritaCiz = function () {
  if (!harita.acik || hKut.hidden) return;
  var d = U.d, dpr = Math.min(W.devicePixelRatio || 1, 2), w = harita.w, h = harita.h;
  if (hCv.width !== Math.round(w * dpr)) { hCv.width = Math.round(w * dpr); hCv.height = Math.round(h * dpr); harita.imza = ''; }
  var im = [C.surum, d.v.length, temaSimdi(), d.katman.map(function (k) { return k.ad + (k.gorunur ? 1 : 0) + k.renk; }).join()].join('|');
  if (!(zaman.aktif && harita.cache) && (im !== harita.imza || harita.d !== d)) {
    harita.imza = im; harita.d = d;
    if (!harita.cache) harita.cache = D.createElement('canvas');
    var cc = harita.cache; cc.width = hCv.width; cc.height = hCv.height;
    var cx = cc.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = BG[temaSimdi()] || BG.koyu; cx.fillRect(0, 0, w, h);
    var k = kapsamKutu();
    if (k) {
      var kw = Math.max(k[2] - k[0], 1e-6), kh = Math.max(k[3] - k[1], 1e-6), z = Math.min(w / (kw * 1.12), h / (kh * 1.12));
      harita.gor = { x: (k[0] + k[2]) / 2, y: (k[1] + k[3]) / 2, z: z };
      var g0 = U.gor, w0 = U.w, h0 = U.h;
      try {
        U.gor = { x: harita.gor.x, y: harita.gor.y, z: z }; U.w = w; U.h = h;
        var km = {}; d.katman.forEach(function (kt) { km[kt.ad] = kt; });
        var L = d.v.filter(function (v) { var kt = km[v.k]; return !(kt && !kt.gorunur) && v.tip !== 'text' && v.tip !== 'mtext'; });
        if (L.length > 20000) { var adim = Math.ceil(L.length / 20000); L = L.filter(function (v, i) { return i % adim === 0; }); }
        U.cizVarlik(cx, L, { sw: 1 });
      } catch (e) { } finally { U.gor = g0; U.w = w0; U.h = h0; }
    } else harita.gor = null;
  }
  hX.setTransform(1, 0, 0, 1, 0, 0); hX.clearRect(0, 0, hCv.width, hCv.height); hX.drawImage(harita.cache, 0, 0);
  hX.setTransform(dpr, 0, 0, dpr, 0, 0);
  var hg = harita.gor; if (!hg) { hX.fillStyle = acikMi() ? '#8A91A2' : '#7A8193'; hX.font = '500 11px "Instrument Sans",sans-serif'; hX.textAlign = 'center'; hX.fillText('Çizim boş', w / 2, h / 2 + 4); return; }
  var mx = function (x) { return (x - hg.x) * hg.z + w / 2; }, my = function (y) { return h / 2 - (y - hg.y) * hg.z; };
  var a = mx(U.wx(0)), b = my(U.wy(0)), c = mx(U.wx(U.w)), e = my(U.wy(U.h));
  var rx = Math.max(-2, a), ry = Math.max(-2, b), rw = Math.min(w + 2, c) - rx, rh = Math.min(h + 2, e) - ry;
  hX.fillStyle = 'rgba(0,0,0,.28)';
  hX.beginPath(); hX.rect(0, 0, w, h); hX.rect(rx, ry, Math.max(rw, 2), Math.max(rh, 2)); hX.fill('evenodd');
  hX.strokeStyle = '#4FA3FF'; hX.lineWidth = 1.5; hX.strokeRect(rx + .5, ry + .5, Math.max(rw, 3), Math.max(rh, 3));
};
var haritaGit = function (ev) {
  var hg = harita.gor; if (!hg) return;
  var r = hCv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  animNo++; zh = null;
  U.gor.x = (px - harita.w / 2) / hg.z + hg.x; U.gor.y = (harita.h / 2 - py) / hg.z + hg.y; U.cizIste();
};
var hSurukle = false;
hCv.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); hSurukle = true; try { hCv.setPointerCapture(e.pointerId); } catch (er) { } haritaGit(e); });
hCv.addEventListener('pointermove', function (e) { if (hSurukle) haritaGit(e); });
hCv.addEventListener('pointerup', function () { hSurukle = false; });
hCv.addEventListener('wheel', function (e) { e.preventDefault(); e.stopPropagation(); U.zoom(e.deltaY < 0 ? 1.25 : 1 / 1.25); }, { passive: false });
hCv.addEventListener('dblclick', function () { U.kapsamaGit(); });
var haritaGoster = function (ac) {
  harita.acik = ac == null ? !harita.acik : !!ac; ls.set('harita', harita.acik); hKut.hidden = !harita.acik; harita.imza = '';
  var b = q('.e2-ub[data-e2="harita"]'); if (b) { b.classList.toggle('on', harita.acik); b.setAttribute('aria-pressed', harita.acik); }
  if (harita.acik) haritaCiz();
};
q('[data-h="kapat"]', hKut).onclick = function () { haritaGoster(false); };
hKut.hidden = !harita.acik;

/* =========================================================================================
   3) GEÇMİŞ PANELİ
   ========================================================================================= */
var gG = [], gI = []; /* geri alınabilir / yinelenebilir adımlar: { ad, t } */
var gKut = el('section', 'e2-gec e2-cam'); gKut.setAttribute('aria-label', 'Geçmiş'); gKut.hidden = true;
gKut.innerHTML = '<div class="e2-bas">' + IK.saat + '<span>Geçmiş</span><small data-g="say"></small><span class="bos"></span><button type="button" data-g="kapat" aria-label="Geçmişi kapat" title="Kapat">' + IK.x + '</button></div><ol class="e2-gl" data-g="liste"></ol><div class="e2-gf"><button type="button" data-g="geri">Geri al</button><button type="button" data-g="ileri">Yinele</button></div>';
sutun.appendChild(gKut);
var gecSure = function (t) { var s = (Date.now() - t) / 1000; if (s < 45) return 'az önce'; if (s < 3600) return Math.round(s / 60) + ' dk'; return new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
var gecmisCiz = function () {
  var g = C.gecmisAdi(); if (!g.geri) gG = []; if (!g.ileri) gI = [];
  if (gKut.hidden) return;
  var L = q('[data-g="liste"]', gKut), h = [], n = gG.length;
  h.push('<li class="' + (n === 0 ? 'simdi' : '') + '"><button type="button" data-git="-1"><i></i><span>Başlangıç</span><small>' + (n === 0 ? 'şimdi' : '') + '</small></button></li>');
  gG.forEach(function (o, i) { var s = i === n - 1; h.push('<li class="' + (s ? 'simdi' : '') + '"><button type="button" data-git="' + i + '" title="Bu adıma dön"><i></i><span>' + X(o.ad) + '</span><small>' + (s ? 'şimdi' : gecSure(o.t)) + '</small></button></li>'); });
  gI.slice().reverse().forEach(function (o, j) { h.push('<li class="ileri"><button type="button" data-ileri="' + j + '" title="Yinele: bu adıma ilerle"><i></i><span>' + X(o.ad) + '</span><small>geri alındı</small></button></li>'); });
  L.innerHTML = h.join('');
  q('[data-g="say"]', gKut).textContent = n + ' adım' + (gI.length ? ' · ' + gI.length + ' ileri' : '');
  q('[data-g="geri"]', gKut).disabled = !n; q('[data-g="ileri"]', gKut).disabled = !gI.length;
  var s = q('li.simdi', L); if (s && s.scrollIntoView) { var lr = L.getBoundingClientRect(), sr = s.getBoundingClientRect(); if (sr.top < lr.top || sr.bottom > lr.bottom) L.scrollTop += sr.top - lr.top - lr.height / 2; }
};
var gecmisSonra = function (ad) {
  U.hayalet = null; A.otoKaydet(); A.bulguEskidi(); A.yenile(); U.ciz(); if (A.secimDegisti) A.secimDegisti();
  if (ad) log('Geçmiş: “' + ad + '” adımına dönüldü.');
};
var gecmisGit = function (geri, ileri) {
  K.iptal(true); var r = null, son = null, i;
  for (i = 0; i < geri; i++) { r = C.geriAl(U.d); if (!r) break; U.d = r.d; son = r; }
  for (i = 0; i < ileri; i++) { r = C.yinele(U.d); if (!r) break; U.d = r.d; son = r; }
  if (son) gecmisSonra(gG.length ? gG[gG.length - 1].ad : 'Başlangıç'); gecmisCiz();
};
gKut.addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  var g = b.getAttribute('data-g');
  if (g === 'kapat') { gecmisGoster(false); return; }
  if (g === 'geri') { A.geriAl(); return; }
  if (g === 'ileri') { A.yinele(); return; }
  if (b.hasAttribute('data-git')) { var hedef = +b.getAttribute('data-git'); gecmisGit(gG.length - 1 - hedef, 0); return; }
  if (b.hasAttribute('data-ileri')) gecmisGit(0, +b.getAttribute('data-ileri') + 1);
});
var gecmisGoster = function (ac) {
  gKut.hidden = ac == null ? !gKut.hidden : !ac;
  var b = q('.e2-ub[data-e2="gecmis"]'); if (b) { b.classList.toggle('on', !gKut.hidden); b.setAttribute('aria-pressed', !gKut.hidden); }
  gecmisCiz();
};
/* geçmiş kancaları: islem → C.degisti(ad); geri al / yinele / sıfırla */
var dg0 = C.degisti;
C.degisti = function (ad) { gG.push({ ad: ad || 'İşlem', t: Date.now() }); if (gG.length > 120) gG.shift(); gI = []; var r = dg0 ? dg0.apply(this, arguments) : undefined; gecmisCiz(); return r; };
var ga0 = C.geriAl;
C.geriAl = function () { var r = ga0.apply(C, arguments); if (r) gI.push(gG.pop() || { ad: r.ad, t: Date.now() }); gecmisCiz(); return r; };
var gy0 = C.yinele;
C.yinele = function () { var r = gy0.apply(C, arguments); if (r) gG.push(gI.pop() || { ad: r.ad, t: Date.now() }); gecmisCiz(); return r; };
var gs0 = C.gecmisSifirla;
C.gecmisSifirla = function () { gG = []; gI = []; var r = gs0.apply(C, arguments); gecmisCiz(); return r; };
setInterval(function () { if (!gKut.hidden && !D.hidden) gecmisCiz(); }, 30000);

/* =========================================================================================
   2) İMLEÇ ALTI VURGU + CANLI ÖLÇÜ BALONU
   ========================================================================================= */
var fareP = null, fareIc = false;
tuval.addEventListener('pointermove', function (e) { if (!svgKok.contains(e.target)) { fareIc = false; return; } var r = svgKok.getBoundingClientRect(); fareP = [e.clientX - r.left, e.clientY - r.top]; fareIc = true; }, true);
tuval.addEventListener('pointerleave', function () { fareIc = false; U.onCiz(); });
var uzunluk = function (v) {
  try {
    if (v.tip === 'line') return Math.hypot(v.x2 - v.x1, v.y2 - v.y1);
    if (v.tip === 'circle') return 2 * Math.PI * v.r;
    if (v.tip === 'arc') return v.r * G.arcAci(v) * RAD;
    if (v.tip === 'pline' || v.tip === 'duvar') { var p = v.p, s = 0; for (var i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (v.kapali && p.length > 2) s += Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]); return s; }
  } catch (e) { }
  return 0;
};
var alanP = function (p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
var alanYaz = function (a) { var b = U.d.birim, t = fb(a) + ' ' + b + '²'; if (b === 'mm' && a >= 1e5) t += ' (' + fb(a / 1e6, 2) + ' m²)'; else if (b === 'cm' && a >= 1e3) t += ' (' + fb(a / 1e4, 2) + ' m²)'; return t; };
var uz = function (n) { return fb(n) + ' ' + U.d.birim; };
var cmYaz = function (n) { try { return fb(C.birimCm(U.d, n), 0) + ' cm'; } catch (e) { return uz(n); } };
var olcuBilgi = function (v) {
  var d = U.d, o = [];
  try {
    switch (v.tip) {
      case 'line': o.push(['Uzunluk', uz(uzunluk(v))], ['Açı', fb(G.ac(v.x2 - v.x1, v.y2 - v.y1), 1) + '°'], ['ΔX · ΔY', fb(v.x2 - v.x1) + ' · ' + fb(v.y2 - v.y1)]); break;
      case 'circle': o.push(['Yarıçap', uz(v.r)], ['Çap', uz(2 * v.r)], ['Çevre', uz(2 * Math.PI * v.r)], ['Alan', alanYaz(Math.PI * v.r * v.r)]); break;
      case 'arc': o.push(['Yarıçap', uz(v.r)], ['Açı', fb(G.arcAci(v), 1) + '°'], ['Yay boyu', uz(uzunluk(v))]); break;
      case 'ellipse': o.push(['Yarı eksenler', fb(v.rx) + ' · ' + fb(v.ry)], ['Alan', alanYaz(Math.PI * v.rx * v.ry)]); break;
      case 'pline': o.push(['Uzunluk', uz(uzunluk(v))], ['Köşe', String(v.p.length)]); if (v.kapali && v.p.length > 2) o.push(['Alan', alanYaz(alanP(v.p))]); break;
      case 'text': case 'mtext': o.push(['Yükseklik', uz(v.h || 0)]); if (v.m) o.push(['Metin', String(v.m).slice(0, 22)]); break;
      case 'duvar': o.push(['Uzunluk', uz(uzunluk(v))], ['Kalınlık', cmYaz(v.t)]); if (v.malz && C.DUVAR_MALZ && C.DUVAR_MALZ[v.malz]) o.push(['Malzeme', C.DUVAR_MALZ[v.malz].ad.split(' ')[0]]); break;
      case 'kolon': o.push(['Kesit', v.yuv ? 'Ø ' + cmYaz(v.b) : cmYaz(v.b) + ' × ' + cmYaz(v.h2)]); break;
      case 'kapi': case 'pencere': o.push(['Genişlik', cmYaz(v.gen || 0)]); break;
      case 'mahal': o.push(['Ad', v.ad || '—'], ['Net alan', C.alanMetin(C.mahalAlan(d, v))]); if (v.zemin) o.push(['Zemin', v.zemin]); break;
      case 'kot': o.push(['Kot', C.kotMetin ? C.kotMetin(v.deger) : String(v.deger)]); break;
    }
  } catch (e) { }
  if (!o.length || ['text', 'mtext', 'mahal', 'kot'].indexOf(v.tip) >= 0) { try { var b = G.kutu(v, d); if (b) o.push(['Boyut', fb(b[2] - b[0]) + ' × ' + fb(b[3] - b[1])]); } catch (e) { } }
  return o;
};
var kisaOlcu = function (v) { var o = olcuBilgi(v); return o.length ? o[0][1] : ''; };
/* imleç altı vurgu (ön katman) */
U.ekOn.push(function (x) {
  if (!fareIc || !fareP || zaman.aktif || U.kutuSec) return;
  if (K.aktif && !K.aktif.secAsamasi) return;
  var v = U.nesneBul(fareP[0], fareP[1]); if (!v || U.sec.indexOf(v.id) >= 0) return;
  var ac = acikMi();
  x.save(); x.globalAlpha = .95;
  try { U.cizVarlik(x, [v], { renk: ac ? '#1F5FD6' : '#9CCBFF', sw: 2.6 }, ac ? 'rgba(31,95,214,.4)' : 'rgba(120,180,255,.7)'); } catch (e) { }
  x.restore();
  var t = tipAd(v.tip) + (kisaOlcu(v) ? ' · ' + kisaOlcu(v) : '') + ' · ' + v.k;
  x.save(); x.font = '600 11.5px "Instrument Sans", sans-serif';
  var tw = x.measureText(t).width + 22, px = Math.min(fareP[0] + 16, U.w - tw - 6), py = Math.min(fareP[1] + 16, U.h - 30);
  x.fillStyle = ac ? 'rgba(255,255,255,.96)' : 'rgba(17,21,29,.92)'; x.strokeStyle = ac ? 'rgba(20,30,50,.15)' : 'rgba(255,255,255,.14)'; x.lineWidth = 1;
  U.yuvarlak(x, px, py, tw, 23, 7); x.fill(); x.stroke();
  x.fillStyle = ac ? '#2F6BFF' : '#4FA3FF'; x.beginPath(); x.arc(px + 10, py + 11.5, 3, 0, Math.PI * 2); x.fill();
  x.fillStyle = ac ? '#1E2230' : '#E8ECF2'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(t, px + 17, py + 12);
  x.restore();
});
/* seçim ölçü balonu */
var hud = el('div', 'e2-hud e2-cam'); hud.setAttribute('aria-live', 'polite'); ust.appendChild(hud);
var hudImza = '';
var hudGuncelle = function () {
  var d = U.d, S = U.sec;
  if (!S.length || zaman.aktif) { hud.classList.remove('on'); hudImza = ''; return; }
  var V = []; for (var i = 0; i < S.length && V.length < 4000; i++) { var v = C.bul(d, S[i]); if (v) V.push(v); }
  if (!V.length) { hud.classList.remove('on'); return; }
  var im = C.surum + '|' + S.join(',').slice(0, 2000) + '|' + d.birim;
  if (im !== hudImza) {
    hudImza = im;
    var h;
    if (V.length === 1) {
      h = '<h5><i></i>' + X(tipAd(V[0].tip)) + ' · ' + X(V[0].k) + '</h5><dl>' + olcuBilgi(V[0]).map(function (r) { return '<dt>' + X(r[0]) + '</dt><dd>' + X(r[1]) + '</dd>'; }).join('') + '</dl>';
    } else {
      var say = {}, top = 0; V.forEach(function (v) { say[v.tip] = (say[v.tip] || 0) + 1; top += uzunluk(v); });
      var tl = Object.keys(say).sort(function (a, b) { return say[b] - say[a]; });
      var satir = tl.slice(0, 3).map(function (t) { return '<dt>' + X(tipAd(t)) + '</dt><dd>' + say[t] + '</dd>'; }).join('') + (tl.length > 3 ? '<dt>Diğer</dt><dd>' + tl.slice(3).reduce(function (s, t) { return s + say[t]; }, 0) + '</dd>' : '');
      if (top > 0) satir += '<dt>Toplam uzunluk</dt><dd>' + X(uz(top)) + '</dd>';
      h = '<h5><i></i>' + S.length + ' nesne seçili</h5><dl>' + satir + '<dt>Kapsam</dt><dd data-k></dd></dl>';
    }
    hud.innerHTML = h;
  }
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  V.forEach(function (v) { try { var b = G.kutu(v, d); if (!b) return; if (b[0] < x0) x0 = b[0]; if (b[1] < y0) y0 = b[1]; if (b[2] > x1) x1 = b[2]; if (b[3] > y1) y1 = b[3]; } catch (e) { } });
  if (!isFinite(x0)) { hud.classList.remove('on'); return; }
  var kk = q('[data-k]', hud); if (kk) kk.textContent = fb(x1 - x0) + ' × ' + fb(y1 - y0);
  var hw = hud.offsetWidth || 170, hh = hud.offsetHeight || 80, sx = U.sx(x1) + 14, sy = U.sy(y1) - 4;
  if (sx + hw > U.w - 8) sx = U.sx(x0) - hw - 14;
  sx = Math.max(8, Math.min(U.w - hw - 8, sx)); sy = Math.max(8, Math.min(U.h - hh - 8, sy));
  if (!gKut.hidden || harita.acik) { var sr = sutun.getBoundingClientRect(), tr = tuval.getBoundingClientRect(); if (sx + hw > sr.left - tr.left - 8 && sy < sr.bottom - tr.top) sx = Math.max(8, sr.left - tr.left - hw - 10); }
  hud.style.transform = 'translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px)';
  hud.classList.add('on');
};

/* =========================================================================================
   7) YAKALAMA İŞARETLERİ VE İMLEÇ
   ========================================================================================= */
var SNAP = { uc: ['#FFC94A', '#B87400', 'Uç nokta'], orta: ['#41D98C', '#118A52', 'Orta nokta'], merkez: ['#4FA3FF', '#1F5FD6', 'Merkez'], kesisim: ['#FF6B6B', '#C93A3A', 'Kesişim'], ceyrek: ['#D49BFF', '#8243C4', 'Çeyrek'], izgara: ['#AEB6C6', '#5E6678', 'Izgara'], ekleme: ['#FFC94A', '#B87400', 'Ekleme noktası'], dik: ['#FF9F43', '#C26A10', 'Dik'], yakin: ['#7FD3FF', '#1C7FB0', 'En yakın'], izleme: ['#7EE8B0', '#14824A', 'İzleme'] };
var snapAnah = '', snapT0 = 0, snapDongu = null;
var on0 = U.onCiz;
var imlecCiz = function (x, im, Y, ip, iz) {
  var ac = acikMi(), cx = Math.round(U.sx(im[0])) + .5, cy = Math.round(U.sy(im[1])) + .5, komut = U.komutVar && U.komutVar() && !(K.aktif && K.aktif.secAsamasi);
  var cr = ac ? '30,34,48' : '232,236,242';
  x.save();
  /* imleç: komut sırasında tuval boyu ince kılavuz + kısa kollar; boşta seçim kutusu */
  x.lineWidth = 1;
  if (komut) {
    x.strokeStyle = 'rgba(' + cr + ',.16)'; x.beginPath(); x.moveTo(0, cy); x.lineTo(U.w, cy); x.moveTo(cx, 0); x.lineTo(cx, U.h); x.stroke();
    x.strokeStyle = 'rgba(' + cr + ',.95)'; x.beginPath(); x.moveTo(cx - 20, cy); x.lineTo(cx - 5, cy); x.moveTo(cx + 5, cy); x.lineTo(cx + 20, cy); x.moveTo(cx, cy - 20); x.lineTo(cx, cy - 5); x.moveTo(cx, cy + 5); x.lineTo(cx, cy + 20); x.stroke();
    x.fillStyle = 'rgba(' + cr + ',.95)'; x.fillRect(cx - 1, cy - 1, 2, 2);
  } else {
    x.strokeStyle = 'rgba(' + cr + ',.95)'; x.beginPath(); x.moveTo(cx - 13, cy); x.lineTo(cx - 6, cy); x.moveTo(cx + 6, cy); x.lineTo(cx + 13, cy); x.moveTo(cx, cy - 13); x.lineTo(cx, cy - 6); x.moveTo(cx, cy + 6); x.lineTo(cx, cy + 13); x.stroke();
    x.strokeStyle = 'rgba(' + cr + ',.75)'; x.strokeRect(cx - 4.5, cy - 4.5, 9, 9);
  }
  if (iz && iz.p) iz.p.forEach(function (p) { var qx = U.sx(p[0]), qy = U.sy(p[1]); x.strokeStyle = ac ? '#14824A' : '#7EE8B0'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(qx - 5, qy); x.lineTo(qx + 5, qy); x.moveTo(qx, qy - 5); x.lineTo(qx, qy + 5); x.stroke(); });
  if (Y && SNAP[Y.tur]) {
    var S = SNAP[Y.tur], renk = ac ? S[1] : S[0], yx = Math.round(U.sx(Y.x) * 10) / 10, yy = Math.round(U.sy(Y.y) * 10) / 10;
    var anah = Y.tur + '|' + Math.round(yx) + '|' + Math.round(yy);
    if (anah !== snapAnah) { snapAnah = anah; snapT0 = simdi(); if (!azHareket() && !snapDongu) { var dn = function () { snapDongu = null; if (simdi() - snapT0 < 200) { U.onCiz(); snapDongu = requestAnimationFrame(dn); } }; snapDongu = requestAnimationFrame(dn); } }
    var p = azHareket() ? 1 : Math.min(1, (simdi() - snapT0) / 180), s = 7 * (1 + .65 * (1 - p) * (1 - p));
    x.lineWidth = 2; x.strokeStyle = renk; x.fillStyle = renk;
    x.shadowColor = renk; x.shadowBlur = ac ? 0 : 10;
    x.beginPath();
    switch (Y.tur) {
      case 'uc': case 'ekleme': x.rect(yx - s, yy - s, 2 * s, 2 * s); break;
      case 'orta': x.moveTo(yx, yy - s * 1.1); x.lineTo(yx + s, yy + s * .8); x.lineTo(yx - s, yy + s * .8); x.closePath(); break;
      case 'merkez': x.arc(yx, yy, s, 0, Math.PI * 2); break;
      case 'kesisim': x.moveTo(yx - s, yy - s); x.lineTo(yx + s, yy + s); x.moveTo(yx + s, yy - s); x.lineTo(yx - s, yy + s); break;
      case 'ceyrek': x.moveTo(yx, yy - s); x.lineTo(yx + s, yy); x.lineTo(yx, yy + s); x.lineTo(yx - s, yy); x.closePath(); break;
      case 'izgara': x.arc(yx, yy, s * .45, 0, Math.PI * 2); break;
      case 'dik': x.moveTo(yx - s, yy + s); x.lineTo(yx + s, yy + s); x.moveTo(yx - s, yy + s); x.lineTo(yx - s, yy - s); x.moveTo(yx - s, yy + s * .1); x.lineTo(yx - s * .1, yy + s * .1); x.lineTo(yx - s * .1, yy + s); break;
      case 'yakin': x.moveTo(yx - s, yy - s); x.lineTo(yx + s, yy - s); x.lineTo(yx - s, yy + s); x.lineTo(yx + s, yy + s); x.closePath(); break;
      case 'izleme': x.moveTo(yx - s, yy); x.lineTo(yx + s, yy); x.moveTo(yx, yy - s); x.lineTo(yx, yy + s); break;
    }
    x.stroke();
    if (['uc', 'ekleme', 'orta', 'merkez', 'ceyrek', 'yakin'].indexOf(Y.tur) >= 0) { x.globalAlpha = .18; x.fill(); x.globalAlpha = 1; }
    x.shadowBlur = 0;
    var ad = Y.tur === 'izleme' ? (Y.izAd || S[2]) : S[2];
    x.font = '600 11px "Instrument Sans", sans-serif'; var tw = x.measureText(ad).width + 22, lx = Math.min(yx + 13, U.w - tw - 4), ly = Math.max(4, yy - 33);
    x.fillStyle = ac ? 'rgba(255,255,255,.96)' : 'rgba(14,18,26,.9)'; x.strokeStyle = renk; x.globalAlpha = p; x.lineWidth = 1;
    U.yuvarlak(x, lx, ly, tw, 21, 10.5); x.fill(); x.globalAlpha = p * .7; x.stroke(); x.globalAlpha = p;
    x.fillStyle = renk; x.beginPath(); x.arc(lx + 10, ly + 10.5, 3, 0, Math.PI * 2); x.fill();
    x.fillStyle = ac ? '#1E2230' : '#E8ECF2'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(ad, lx + 17, ly + 11);
    x.globalAlpha = 1;
  } else snapAnah = '';
  if (ip) {
    x.font = '600 11.5px "JetBrains Mono", monospace'; var w2 = x.measureText(ip).width + 16, ix = Math.min(cx + 18, U.w - w2 - 4), iy = Math.min(cy + 16, U.h - 28);
    x.fillStyle = ac ? 'rgba(255,255,255,.96)' : 'rgba(14,18,26,.9)'; x.strokeStyle = ac ? 'rgba(20,30,50,.18)' : 'rgba(255,255,255,.16)'; x.lineWidth = 1;
    U.yuvarlak(x, ix, iy, w2, 23, 6); x.fill(); x.stroke();
    x.fillStyle = ac ? '#1E2230' : '#FFD58A'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(ip, ix + 8, iy + 12);
  }
  x.restore();
};
U.onCiz = function () {
  var im = U.imlec;
  if (!im || zaman.aktif) return on0.apply(this, arguments);
  var Y = U.yakala, ip = U.ipucu, iz = U.izleme;
  U.imlec = null;
  try { on0.apply(this, arguments); } finally { U.imlec = im; }
  try { imlecCiz(xOn, im, Y, ip, iz); } catch (e) { }
};

/* =========================================================================================
   8) ARAÇ İPUCU KARTLARI
   ========================================================================================= */
var ipK = el('div', 'e2-ipucu'); ipK.setAttribute('role', 'tooltip'); ipK.id = 'e2-ipucu'; D.body.appendChild(ipK);
var ipZ = null, ipSon = 0, ipBtn = null;
var dokunmatik = W.matchMedia && W.matchMedia('(hover: none)').matches;
var ipGizle = function () { clearTimeout(ipZ); if (ipBtn) ipBtn.removeAttribute('aria-describedby'); ipBtn = null; if (ipK.classList.contains('on')) ipSon = simdi(); ipK.classList.remove('on'); };
var ipGoster = function (b) {
  var ad = b.getAttribute('data-komut'), t = K.TANIM[ad]; if (!t) return;
  var ikon = q('svg', b);
  var ad2 = (t.kisa || []).slice(0, 3);
  ipK.innerHTML = '<header><i>' + (ikon ? ikon.outerHTML : IK.genel) + '</i><div><b>' + X(t.tr) + '</b><span><em>' + X(ad) + '</em>' + ad2.map(function (k) { return '<em>' + X(k) + '</em>'; }).join('') + '<em>' + X(GRUP_AD[t.grup] || t.grup || '') + '</em></span></div></header>' +
    (t.aciklama ? '<p>' + X(t.aciklama) + '</p>' : '') + (t.satir ? '<code>' + X(t.satir) + '</code>' : '') +
    (t.adimlar && t.adimlar.length ? '<ol>' + t.adimlar.slice(0, 3).map(function (a) { return '<li>' + X(a) + '</li>'; }).join('') + '</ol>' : '') +
    '<footer>Tıkla ya da komut satırına <kbd>' + X((t.kisa && t.kisa[0]) || ad) + '</kbd> yaz · <kbd>Ctrl</kbd>+<kbd>K</kbd> tüm komutlar</footer>';
  var r = b.getBoundingClientRect(), w = 290;
  ipK.style.left = '0px'; ipK.style.top = '0px'; ipK.classList.add('on');
  var h = ipK.offsetHeight, left = r.right + 12, top = r.top + r.height / 2 - h / 2;
  if (left + w > W.innerWidth - 8) { left = Math.max(8, Math.min(W.innerWidth - w - 8, r.left)); top = r.bottom + 10; }
  top = Math.max(8, Math.min(W.innerHeight - h - 8, top));
  ipK.style.left = Math.round(left) + 'px'; ipK.style.top = Math.round(top) + 'px';
  ipBtn = b; b.setAttribute('aria-describedby', 'e2-ipucu');
};
var araclar = q('#cd-araclar');
if (araclar && !dokunmatik) {
  qa('.cd-arac[title]', araclar).forEach(function (b) { b.setAttribute('data-e2-title', b.title); b.removeAttribute('title'); });
  var ipPlan = function (b) { if (b === ipBtn) return; clearTimeout(ipZ); var sicak = simdi() - ipSon < 500 || ipK.classList.contains('on'); ipZ = setTimeout(function () { ipGoster(b); }, sicak ? 40 : 420); };
  araclar.addEventListener('mouseover', function (e) { var b = e.target.closest('.cd-arac'); if (b) ipPlan(b); });
  araclar.addEventListener('mouseleave', ipGizle);
  araclar.addEventListener('focusin', function (e) { var b = e.target.closest('.cd-arac'); if (b && b.matches(':focus-visible')) ipPlan(b); });
  araclar.addEventListener('focusout', ipGizle);
  araclar.addEventListener('pointerdown', ipGizle);
  araclar.addEventListener('scroll', ipGizle, { passive: true });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') ipGizle(); });
}

/* =========================================================================================
   11) ÇİZİMİ OYNAT (timelapse)
   ========================================================================================= */
var taBar = null, taEt = null;
var taBitir = function () {
  if (!zaman.aktif) return;
  var asil = zaman.asil; zaman.aktif = false; if (zaman.raf) cancelAnimationFrame(zaman.raf);
  U.d = asil; if (zaman.ort) zaman.ort.remove(); if (taBar) taBar.remove(); if (taEt) taEt.remove(); taBar = taEt = null; zaman.ort = null;
  fxL = []; fxOnce = null; U.dizinBoz && U.dizinBoz(); U.ciz(true); hudGuncelle();
  var b = q('.e2-ub[data-e2="oynat"]'); if (b) b.classList.remove('on');
};
var taCiz = function (n, fx) {
  var z = zaman, eski = z.kopya.v.length; n = Math.max(0, Math.min(z.V.length, Math.round(n)));
  if (n === eski) return;
  z.kopya.v = z.V.slice(0, n);
  if (fx && n > eski && n - eski < 60) for (var i = eski; i < n; i++) fxEkle(z.V[i], 'yeni');
  U.ciz();
  var son = n ? z.V[n - 1] : null;
  if (taBar) { q('input', taBar).value = n; q('output', taBar).textContent = n + ' / ' + z.V.length; }
  if (taEt) taEt.textContent = son ? tipAd(son.tip) + ' · ' + son.k : 'Başlangıç';
};
var taDurum = function (oyn) {
  zaman.oynuyor = oyn; if (!taBar) return;
  var b = q('[data-ta="oyn"]', taBar); b.innerHTML = oyn ? IK.pause : IK.play; b.setAttribute('aria-label', oyn ? 'Duraklat' : 'Oynat');
  if (oyn) { zaman.son = simdi(); if (zaman.kopya.v.length >= zaman.V.length) { zaman.n = 0; taCiz(0); } zaman.raf = requestAnimationFrame(taDongu); }
};
var taDongu = function () {
  var z = zaman; if (!z.aktif || !z.oynuyor) return;
  var t = simdi(), dt = Math.min(.1, (t - z.son) / 1000); z.son = t;
  z.n += z.hizTaban * z.hiz * dt; taCiz(z.n, true);
  if (z.n >= z.V.length) { z.n = z.V.length; taDurum(false); if (taEt) taEt.textContent = 'Bitti · ' + z.V.length + ' nesne'; return; }
  z.raf = requestAnimationFrame(taDongu);
};
var oynatAc = function () {
  if (zaman.aktif) { taBitir(); return; }
  var d = U.d, km = {}; d.katman.forEach(function (k) { km[k.ad] = k; });
  var V = d.v.filter(function (v) { var k = km[v.k]; return !(k && !k.gorunur); });
  if (V.length < 2) { log('Oynatılacak kadar nesne yok: önce birkaç nesne çiz.', 'uyari'); return; }
  K.iptal(true); U.sec = []; if (A.secimDegisti) A.secimDegisti();
  U.kapsamaGit();
  var kopya = {}; Object.keys(d).forEach(function (k) { kopya[k] = d[k]; }); kopya.v = [];
  zaman = { aktif: true, asil: d, kopya: kopya, V: V, n: 0, hiz: ls.get('hiz', 1), hizTaban: Math.max(4, Math.min(500, V.length / 9)), oynuyor: false, son: 0 };
  U.d = kopya; U.dizinBoz && U.dizinBoz();
  zaman.ort = el('div', 'e2-ta-ort'); tuval.appendChild(zaman.ort);
  taEt = el('div', 'e2-ta-et e2-cam', 'Başlangıç'); tuval.appendChild(taEt);
  taBar = el('div', 'e2-ta e2-cam'); taBar.setAttribute('role', 'toolbar'); taBar.setAttribute('aria-label', 'Çizimi oynat');
  taBar.innerHTML = '<button type="button" class="ana" data-ta="oyn" aria-label="Oynat">' + IK.play + '</button><button type="button" data-ta="basa" aria-label="Baştan" title="Baştan">' + IK.basa + '</button>' +
    '<input type="range" min="0" max="' + V.length + '" step="1" value="0" aria-label="Oynatma konumu"><output>0 / ' + V.length + '</output>' +
    '<button type="button" class="hiz" data-ta="hiz" title="Oynatma hızı">' + zaman.hiz + '×</button><button type="button" data-ta="kapat" aria-label="Oynatmayı kapat" title="Kapat (Esc)">' + IK.x + '</button>';
  tuval.appendChild(taBar);
  taBar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ta]'); if (!b) return; var t = b.getAttribute('data-ta');
    if (t === 'oyn') taDurum(!zaman.oynuyor);
    else if (t === 'basa') { zaman.n = 0; taCiz(0); if (!zaman.oynuyor) taDurum(true); }
    else if (t === 'hiz') { var H = [1, 2, 4, 8], i = H.indexOf(zaman.hiz); zaman.hiz = H[(i + 1) % H.length]; b.textContent = zaman.hiz + '×'; ls.set('hiz', zaman.hiz); }
    else if (t === 'kapat') taBitir();
  });
  q('input', taBar).addEventListener('input', function () { zaman.n = +this.value; taCiz(zaman.n, false); });
  var b0 = q('.e2-ub[data-e2="oynat"]'); if (b0) b0.classList.add('on');
  U.ciz(true);
  setTimeout(function () { if (zaman.aktif) taDurum(true); }, azHareket() ? 0 : 450);
  log('Çizim oynatılıyor: ' + V.length + ' nesne. Boşluk: duraklat · Esc: kapat.');
};
/* oynatma sırasında başka bir yere dokunmak/kısayol: önce gerçek belgeye dön (yarım belge asla kaydedilmez) */
D.addEventListener('pointerdown', function (e) { if (!zaman.aktif) return; if ((taBar && taBar.contains(e.target)) || e.target === zaman.ort || (zaman.ort && zaman.ort.contains(e.target)) || (e.target.closest && e.target.closest('.e2-ub[data-e2="oynat"]'))) return; taBitir(); }, true);
D.addEventListener('keydown', function (e) {
  if (!zaman.aktif) return;
  var yaz = e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'TEXTAREA');
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); taBitir(); return; }
  if (e.key === ' ' && !yaz) { e.preventDefault(); e.stopImmediatePropagation(); taDurum(!zaman.oynuyor); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (e.target && e.target.type === 'range') return; e.preventDefault(); e.stopImmediatePropagation(); zaman.n = Math.max(0, Math.min(zaman.V.length, Math.round(zaman.n) + (e.key === 'ArrowRight' ? 1 : -1))); taCiz(zaman.n, true); return; }
  if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].indexOf(e.key) >= 0) return;
  taBitir();
}, true);
var ok0 = C.otoKayit;
if (ok0) C.otoKayit = function (d) { if (zaman.aktif && d === zaman.kopya) { var a = [].slice.call(arguments); a[0] = zaman.asil; return ok0.apply(C, a); } return ok0.apply(C, arguments); };

/* =========================================================================================
   6) 3B KÜTLE ÖNİZLEME
   ========================================================================================= */
var uc = (function () {
  var kut = null, cv = null, x = null, info = null, durum = null, model = null, raf = null, kirli = true;
  var V3 = { sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, norm: function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  var hex = function (h) { h = String(h || '#CCCCCC').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h.slice(0, 6), 16); return isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [200, 200, 200]; };
  var ccw = function (p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s >= 0 ? p : p.slice().reverse(); };
  /* yüzler: { p: [[x,y,z]...], c: [r,g,b], a: opaklık, cift: iki yüzlü, uzun: yükselme animasyonuna katılır } */
  var prizma = function (Y, poly, z0, z1, c, a) {
    poly = ccw(poly); var n = poly.length;
    Y.push({ p: poly.map(function (p) { return [p[0], p[1], z1]; }), c: c, a: a, z: [z0, z1] });
    Y.push({ p: poly.slice().reverse().map(function (p) { return [p[0], p[1], z0]; }), c: c, a: a, z: [z0, z1] });
    for (var i = 0; i < n; i++) { var p0 = poly[i], p1 = poly[(i + 1) % n]; Y.push({ p: [[p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z1]], c: c, a: a, z: [z0, z1] }); }
  };
  var kur = function () {
    var d = U.d, cm = function (v) { return C.cmBirim(d, v); }, H = cm(durum.H), Y = [], say = { duvar: 0, kapi: 0, pencere: 0, kolon: 0, mahal: 0, kutle: 0 };
    var km = {}; d.katman.forEach(function (k) { km[k.ad] = k; }); var gor = function (v) { var k = km[v.k]; return !(k && !k.gorunur); };
    var KAPI_H = Math.min(cm(210), H * .92), PEN_A = Math.min(cm(90), H * .4), PEN_U = Math.min(cm(210), H * .92);
    var DUVAR_R = [234, 229, 220], CAM = [120, 190, 255], KOLON_R = [176, 184, 198];
    var S = []; try { S = C.duvarAg(d) || []; } catch (e) { S = []; }
    var acik = {};
    d.v.forEach(function (o) {
      if ((o.tip !== 'kapi' && o.tip !== 'pencere') || !o.duvar || !gor(o)) return;
      var P = S.filter(function (s) { return s.v.id === o.duvar; });
      for (var i = 0; i < P.length; i++) { var s = P[i], s0 = s.s0 || 0; if ((o.s >= s0 - 1e-9 && o.s <= s0 + s.l + 1e-9) || i === P.length - 1) { var t = Math.max(0, Math.min(s.l, o.s - s0)), w = (o.gen || 0) / 2; (acik[s.v.id + '#' + s.i] = acik[s.v.id + '#' + s.i] || []).push({ a: t - w, b: t + w, tur: o.tip }); say[o.tip]++; break; } }
    });
    S.forEach(function (s) {
      say.duvar++;
      var ks = [-s.e0, s.l + s.e1], L = acik[s.v.id + '#' + s.i] || [];
      L.forEach(function (r) { ks.push(Math.max(-s.e0, r.a), Math.min(s.l + s.e1, r.b)); });
      ks.sort(function (a, b) { return a - b; });
      var nok = function (t, w) { return [s.c0[0] + s.u[0] * t + s.n[0] * w, s.c0[1] + s.u[1] * t + s.n[1] * w]; };
      for (var i = 0; i < ks.length - 1; i++) {
        var a = ks[i], b = ks[i + 1]; if (b - a < 1e-6) continue;
        var m = (a + b) / 2, ac = L.filter(function (r) { return m > r.a && m < r.b; })[0];
        var poly = [nok(a, -s.h), nok(b, -s.h), nok(b, s.h), nok(a, s.h)];
        if (!ac) prizma(Y, poly, 0, H, DUVAR_R, 1);
        else if (ac.tur === 'kapi') prizma(Y, poly, KAPI_H, H, DUVAR_R, 1);
        else {
          prizma(Y, poly, 0, PEN_A, DUVAR_R, 1); prizma(Y, poly, PEN_U, H, DUVAR_R, 1);
          var g0 = nok(a, 0), g1 = nok(b, 0); Y.push({ p: [[g0[0], g0[1], PEN_A], [g1[0], g1[1], PEN_A], [g1[0], g1[1], PEN_U], [g0[0], g0[1], PEN_U]], c: CAM, a: .38, cift: true, z: [PEN_A, PEN_U] });
        }
      }
    });
    d.v.forEach(function (v) {
      if (v.tip !== 'kolon' || !gor(v)) return; say.kolon++;
      var p;
      if (v.yuv) { var r = v.b / 2; p = []; for (var i = 0; i < 20; i++) { var t = i / 20 * Math.PI * 2; p.push([v.x + r * Math.cos(t), v.y + r * Math.sin(t)]); } }
      else { var a = (v.a || 0) * RAD, ca = Math.cos(a), sa = Math.sin(a), bx = v.b / 2, by = (v.h2 || v.b) / 2; p = [[-bx, -by], [bx, -by], [bx, by], [-bx, by]].map(function (q) { return [v.x + q[0] * ca - q[1] * sa, v.y + q[0] * sa + q[1] * ca]; }); }
      prizma(Y, p, 0, H, KOLON_R, 1);
    });
    var yapi = Y.length > 0;
    d.v.forEach(function (v) {
      if (v.tip !== 'mahal' || !v.sinir || v.sinir.length < 3 || !gor(v)) return; say.mahal++;
      Y.push({ p: ccw(v.sinir).map(function (p) { return [p[0], p[1], 0]; }), c: hex(C.mahalRenk ? C.mahalRenk(v.ad) : '#EDE7F6'), a: 1, cift: true, zemin: true });
    });
    var not = '';
    if (!yapi) {
      /* duvar/kolon yoksa: kapalı şekiller kütle olarak yükseltilir */
      var K2 = [];
      d.v.forEach(function (v) {
        if (!gor(v)) return; var kt = km[v.k], c = hex(kt && kt.renk);
        if (v.tip === 'pline' && v.kapali && v.p && v.p.length >= 3) K2.push({ p: v.p.map(function (q) { return [q[0], q[1]]; }), c: c });
        else if (v.tip === 'circle') { var p = []; for (var i = 0; i < 28; i++) { var t = i / 28 * Math.PI * 2; p.push([v.cx + v.r * Math.cos(t), v.cy + v.r * Math.sin(t)]); } K2.push({ p: p, c: c, delik: true }); }
        else if (v.tip === 'ellipse') { var p2 = [], rc = Math.cos((v.rot || 0) * RAD), rs = Math.sin((v.rot || 0) * RAD); for (var j = 0; j < 28; j++) { var u = j / 28 * Math.PI * 2, ex = v.rx * Math.cos(u), ey = v.ry * Math.sin(u); p2.push([v.cx + ex * rc - ey * rs, v.cy + ex * rs + ey * rc]); } K2.push({ p: p2, c: c }); }
      });
      if (K2.length) {
        var kk = kapsamKutu() || [0, 0, 1, 1], boy = Math.max(kk[2] - kk[0], kk[3] - kk[1]) * .14;
        K2.sort(function (a, b) { return alanP(b.p) - alanP(a.p); });
        /* iç içe şekiller: kapsayan şeklin üstüne oturur (kademeli kütle) */
        var kutuP = function (p) { var b = [Infinity, Infinity, -Infinity, -Infinity]; p.forEach(function (q) { if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; }); return b; };
        var yer = [];
        K2.slice(0, 1500).forEach(function (o, i) {
          var b = kutuP(o.p), ana = null;
          for (var j = yer.length - 1; j >= 0; j--) { var a = yer[j].b; if (b[0] >= a[0] - 1e-9 && b[1] >= a[1] - 1e-9 && b[2] <= a[2] + 1e-9 && b[3] <= a[3] + 1e-9) { ana = yer[j]; break; } }
          var z0 = ana ? ana.z1 : 0, z1 = z0 + boy * (ana ? .45 : (i === 0 ? 1 : .6 + .4 * ((i * 37) % 10) / 10));
          yer.push({ b: b, z1: z1 });
          var c = o.c.map(function (x) { return Math.round(x * .55 + 255 * .45); }); prizma(Y, o.p, z0, z1, c, 1); say.kutle++;
        });
        not = 'Duvar/kolon bulunamadı: kapalı şekiller kütle olarak yükseltildi.';
      }
    }
    if (Y.length > 60000) { Y = Y.slice(0, 60000); not = 'Model çok büyük: ilk 60.000 yüz gösteriliyor.'; }
    var x0 = Infinity, y0 = Infinity, z1 = 0, x1 = -Infinity, y1 = -Infinity;
    Y.forEach(function (f) { f.p.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; if (p[2] > z1) z1 = p[2]; }); });
    model = { Y: Y, say: say, not: not, kutu: isFinite(x0) ? [x0, y0, x1, y1, z1] : null };
    var parca = [];
    if (say.duvar) parca.push(say.duvar + ' duvar parçası'); if (say.kapi) parca.push(say.kapi + ' kapı'); if (say.pencere) parca.push(say.pencere + ' pencere'); if (say.kolon) parca.push(say.kolon + ' kolon'); if (say.mahal) parca.push(say.mahal + ' mahal'); if (say.kutle) parca.push(say.kutle + ' kütle');
    info.textContent = parca.join(' · ') || 'Model boş';
    q('.e2-3not', kut).textContent = (not ? not + ' · ' : '') + 'Sürükle: döndür · Shift/sağ tık: kaydır · Tekerlek: yakınlaş · Çift tık: sıfırla';
    q('.e2-3bos', kut).hidden = !!Y.length;
  };
  var ciz = function () {
    raf = null; if (!kut || kut.hidden) return;
    var t = simdi();
    if (durum.buyu < 1) durum.buyu = Math.min(1, (t - durum.b0) / 1100);
    if (durum.oto && !durum.surukle) durum.yaw += .18;
    var dpr = Math.min(W.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(), w = r.width, h = r.height;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var gk = x.createLinearGradient(0, 0, 0, h); gk.addColorStop(0, '#222A38'); gk.addColorStop(1, '#0E1219'); x.fillStyle = gk; x.fillRect(0, 0, w, h);
    if (!model || !model.kutu) return;
    var k = model.kutu, cx = (k[0] + k[2]) / 2, cy = (k[1] + k[3]) / 2, R = Math.max(Math.hypot(k[2] - k[0], k[3] - k[1], k[4]) / 2, 1e-6);
    var e = durum.buyu, ei = azHareket() ? 1 : 1 - Math.pow(1 - e, 3);
    var yaw = durum.yaw * RAD, pit = durum.pitch * RAD, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    var zc = k[4] * ei / 2, olc = Math.min(w, h) * .42 / R * durum.zoom, uzak = R * 3.2;
    var F = [syw * cp, cyw * cp, -sp]; /* bakış yönü (ekrandan içeri; kamera yukarıdan bakar) */
    var pr = function (p) {
      var X0 = p[0] - cx, Y0 = p[1] - cy, Z0 = p[2] * ei - zc;
      var x1 = X0 * cyw - Y0 * syw, y1 = X0 * syw + Y0 * cyw;
      var der = y1 * cp - Z0 * sp, yuk = Z0 * cp + y1 * sp, f = durum.persp ? uzak / Math.max(uzak * .2, uzak + der) : 1;
      return [w / 2 + durum.pan[0] + x1 * olc * f, h / 2 + durum.pan[1] - yuk * olc * f, der];
    };
    /* zemin ızgarası */
    var adim = Math.pow(10, Math.floor(Math.log10(R / 2))), gx0 = Math.floor((k[0] - R * .4) / adim) * adim, gx1 = k[2] + R * .4, gy0 = Math.floor((k[1] - R * .4) / adim) * adim, gy1 = k[3] + R * .4;
    x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.07)'; x.beginPath();
    var n = 0;
    for (var gx = gx0; gx <= gx1 && n < 200; gx += adim, n++) { var a = pr([gx, gy0, 0]), b = pr([gx, gy1, 0]); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }
    for (var gy = gy0; gy <= gy1 && n < 400; gy += adim, n++) { var a2 = pr([gx0, gy, 0]), b2 = pr([gx1, gy, 0]); x.moveTo(a2[0], a2[1]); x.lineTo(b2[0], b2[1]); }
    x.stroke();
    /* yüzler: arkadan öne */
    var L = V3.norm([-.45, -.62, .9]), liste = [];
    for (var i = 0; i < model.Y.length; i++) {
      var fz = model.Y[i], p = fz.p, nn = V3.norm(V3.cross(V3.sub(p[1], p[0]), V3.sub(p[2], p[0])));
      var gorunur = V3.dot(nn, F) < 0;
      if (!gorunur && !fz.cift) continue;
      if (!gorunur) nn = [-nn[0], -nn[1], -nn[2]];
      var P = p.map(pr), dep = 0; for (var j = 0; j < P.length; j++) dep += P[j][2]; dep /= P.length;
      if (fz.zemin) dep += R * 4; /* zemin her zaman en altta */
      var isik = .52 + .48 * Math.max(0, V3.dot(nn, L));
      liste.push({ P: P, dep: dep, c: fz.c, a: fz.a, isik: isik, zemin: fz.zemin });
    }
    liste.sort(function (a, b) { return b.dep - a.dep; });
    x.lineJoin = 'round';
    liste.forEach(function (o) {
      x.beginPath(); x.moveTo(o.P[0][0], o.P[0][1]); for (var j = 1; j < o.P.length; j++) x.lineTo(o.P[j][0], o.P[j][1]); x.closePath();
      x.fillStyle = 'rgba(' + Math.round(o.c[0] * o.isik) + ',' + Math.round(o.c[1] * o.isik) + ',' + Math.round(o.c[2] * o.isik) + ',' + o.a + ')'; x.fill();
      if (!o.zemin) { x.strokeStyle = o.a < 1 ? 'rgba(160,210,255,.6)' : 'rgba(25,30,42,.55)'; x.lineWidth = .8; x.stroke(); }
    });
    if (durum.buyu < 1 || durum.oto || kirli) { kirli = false; if (durum.buyu < 1 || durum.oto) raf = requestAnimationFrame(ciz); }
  };
  var iste = function () { kirli = true; if (!raf) raf = requestAnimationFrame(ciz); };
  var olustur = function () {
    kut = el('div', 'e2-3b'); kut.setAttribute('role', 'dialog'); kut.setAttribute('aria-modal', 'true'); kut.setAttribute('aria-label', '3B kütle önizleme'); kut.hidden = true;
    kut.innerHTML = '<div class="e2-3k"><div class="e2-3u"><h3>' + IK.kup + '3B kütle</h3><span class="bil" data-3="info"></span><span class="bos"></span>' +
      '<label>Kat yüksekliği <input type="range" min="240" max="450" step="10" data-3="H" aria-label="Kat yüksekliği (cm)"><output data-3="Ho"></output></label>' +
      '<button type="button" data-3="izo">İzometrik</button><button type="button" data-3="ust">Üstten</button><button type="button" data-3="persp" aria-pressed="true">Perspektif</button><button type="button" data-3="oto" aria-pressed="false">Döndür</button>' +
      '<button type="button" data-3="png" title="Görüntüyü PNG olarak indir">' + IK.indir + 'PNG</button><button type="button" data-3="kapat" aria-label="Kapat (Esc)">' + IK.x + '</button></div>' +
      '<div class="e2-3c"><canvas aria-label="3B kütle modeli" role="img"></canvas><div class="e2-3not"></div><div class="e2-3bos" hidden>Gösterilecek kütle yok.<br>DUVAR ve KOLON ile plan çiz ya da kapalı şekiller (dikdörtgen, daire, kapalı polyline) ekle.</div></div></div>';
    D.body.appendChild(kut);
    cv = q('canvas', kut); x = cv.getContext('2d'); info = q('[data-3="info"]', kut);
    durum = { yaw: -38, pitch: 32, zoom: 1, pan: [0, 0], persp: true, H: ls.get('katH', 300), oto: false, buyu: 1, b0: 0 };
    var Hi = q('[data-3="H"]', kut), Ho = q('[data-3="Ho"]', kut); Hi.value = durum.H; Ho.textContent = durum.H + ' cm';
    Hi.addEventListener('input', function () { durum.H = +Hi.value; Ho.textContent = durum.H + ' cm'; ls.set('katH', durum.H); kur(); iste(); });
    var git = function (yaw, pitch) { var y0 = durum.yaw, p0 = durum.pitch, t0 = simdi(); if (azHareket()) { durum.yaw = yaw; durum.pitch = pitch; iste(); return; } var ad = function () { var t = Math.min(1, (simdi() - t0) / 600), e = 1 - Math.pow(1 - t, 3); durum.yaw = y0 + (yaw - y0) * e; durum.pitch = p0 + (pitch - p0) * e; kirli = true; ciz(); if (t < 1) requestAnimationFrame(ad); }; requestAnimationFrame(ad); };
    kut.addEventListener('click', function (e) {
      if (e.target === kut) { kapat(); return; }
      var b = e.target.closest('[data-3]'); if (!b || b.tagName !== 'BUTTON') return; var t = b.getAttribute('data-3');
      if (t === 'kapat') kapat();
      else if (t === 'izo') git(-45, 35.26);
      else if (t === 'ust') git(0, 89);
      else if (t === 'persp') { durum.persp = !durum.persp; b.setAttribute('aria-pressed', durum.persp); iste(); }
      else if (t === 'oto') { durum.oto = !durum.oto; b.setAttribute('aria-pressed', durum.oto); iste(); }
      else if (t === 'png') { try { var a = D.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = (C.dosyaAdi ? C.dosyaAdi(U.d.ad || 'cizim') : (U.d.ad || 'cizim')) + '-3b.png'; D.body.appendChild(a); a.click(); a.remove(); } catch (er) { log('PNG oluşturulamadı.', 'hata'); } }
    });
    var sur = null;
    cv.addEventListener('pointerdown', function (e) { sur = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2 || e.button === 1 }; durum.surukle = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!sur) return; var dx = e.clientX - sur.x, dy = e.clientY - sur.y; sur.x = e.clientX; sur.y = e.clientY; if (sur.pan) { durum.pan[0] += dx; durum.pan[1] += dy; } else { durum.yaw += dx * .4; durum.pitch = Math.max(4, Math.min(89, durum.pitch + dy * .3)); } iste(); });
    cv.addEventListener('pointerup', function () { sur = null; durum.surukle = false; iste(); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); durum.zoom = Math.max(.2, Math.min(12, durum.zoom * Math.exp(-e.deltaY * .0015))); iste(); }, { passive: false });
    cv.addEventListener('dblclick', function () { durum.zoom = 1; durum.pan = [0, 0]; git(-38, 32); });
    kut.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } });
    if (W.ResizeObserver) new ResizeObserver(function () { iste(); }).observe(cv);
  };
  var onceOdak = null;
  var ac = function () {
    if (!kut) olustur();
    if (zaman.aktif) taBitir();
    onceOdak = D.activeElement; kut.hidden = false;
    durum.zoom = 1; durum.pan = [0, 0]; durum.yaw = azHareket() ? -38 : -70; durum.pitch = 32;
    kur();
    durum.buyu = azHareket() ? 1 : 0; durum.b0 = simdi();
    if (!azHareket()) { var y0 = durum.yaw, t0 = simdi(); var don = function () { var t = Math.min(1, (simdi() - t0) / 1300), e = 1 - Math.pow(1 - t, 3); if (!durum.surukle) durum.yaw = y0 + (-38 - y0) * e; iste(); if (t < 1 && !kut.hidden) requestAnimationFrame(don); }; requestAnimationFrame(don); }
    iste(); setTimeout(function () { var b = q('[data-3="kapat"]', kut); if (b) b.focus(); }, 30);
    var b3 = q('.e2-ub[data-e2="3b"]'); if (b3) b3.classList.add('on');
  };
  var kapat = function () { if (!kut || kut.hidden) return; kut.hidden = true; durum.oto = false; var b = q('[data-3="oto"]', kut); if (b) b.setAttribute('aria-pressed', 'false'); var b3 = q('.e2-ub[data-e2="3b"]'); if (b3) b3.classList.remove('on'); if (onceOdak && onceOdak.focus) onceOdak.focus(); };
  return { ac: ac, kapat: kapat, acikMi: function () { return !!kut && !kut.hidden; }, model: function () { return model; } };
})();

/* =========================================================================================
   1) KOMUT PALETİ + SATIR İÇİ ÖNERİ
   ========================================================================================= */
var EYLEM = [
  { ad: 'PALET', tr: 'Komut paleti', kisa: ['PALET'], grup: 'Görünüm', aciklama: 'Bütün komut ve işlemleri arayarak çalıştır (Ctrl+K).', calis: function () { paletAc(); }, gizli: true },
  { ad: 'KAPSAM', tr: 'Tümünü göster', kisa: ['Z'], grup: 'Görünüm', aciklama: 'Bütün çizimi ekrana sığdırır.', calis: function () { U.kapsamaGit(); } },
  { ad: 'TEMA', tr: 'Tuval teması değiştir', kisa: ['TEMA'], grup: 'Görünüm', aciklama: 'Koyu → mavi kopya → açık → kâğıt.', calis: temaSonraki },
  { ad: '3B', tr: '3B kütle önizleme', kisa: ['3B', '3D', 'KÜTLE'], grup: 'Görünüm', aciklama: 'Duvar, kapı/pencere ve kolonları yükseltip döndürülebilir 3B kütle gösterir.', calis: function () { uc.ac(); } },
  { ad: 'OYNAT', tr: 'Çizimi oynat', kisa: ['OYNAT', 'TIMELAPSE'], grup: 'Görünüm', aciklama: 'Çizimin nesne nesne oluşumunu baştan oynatır (sunum ve ders için).', calis: function () { oynatAc(); } },
  { ad: 'GECMIS', tr: 'Geçmiş paneli', kisa: ['GEÇMİŞ', 'HISTORY'], grup: 'Görünüm', aciklama: 'Geri al / yinele adımlarını listeler; bir adıma tıklayıp o ana dön.', calis: function () { gecmisGoster(); } },
  { ad: 'HARITA', tr: 'Mini harita', kisa: ['HARİTA', 'MINIMAP'], grup: 'Görünüm', aciklama: 'Köşede bütün çizimin küçük görünümünü açar/kapatır.', calis: function () { haritaGoster(); } },
  { ad: 'KONTROL', tr: 'Çizimimi kontrol et', kisa: ['KONTROL'], grup: 'Proje', aciklama: 'AI Inspector çizimi kurallara göre denetler.', calis: function () { A.kontrol(); } },
  { ad: 'PROJELER', tr: 'Projeler', kisa: ['PROJE'], grup: 'Proje', aciklama: 'Proje listesi, yeni proje, şablonlar.', calis: function () { A.projeler(); }, yazilmaz: true },
  { ad: 'KAYDET', tr: 'Kaydet ve sürümler', kisa: ['KAYDET'], grup: 'Proje', aciklama: 'Sürüm kaydet, eski sürümlere dön (Ctrl+S).', calis: function () { A.surumAc(); }, yazilmaz: true },
  { ad: 'DISA', tr: 'Dışa aktar', kisa: ['DXF', 'SVG', 'PNG'], grup: 'Proje', aciklama: 'DXF, SVG, PNG, PDF ve proje dosyası.', calis: function () { A.disaAktar(); }, yazilmaz: true },
  { ad: 'RAPOR', tr: 'Rapor', kisa: ['RAPOR'], grup: 'Proje', aciklama: 'Çizim raporu ve denetim özeti.', calis: function () { A.rapor(); }, yazilmaz: true },
  { ad: 'GERI', tr: 'Geri al', kisa: ['U'], grup: 'Düzen', aciklama: 'Son işlemi geri alır (Ctrl+Z).', calis: function () { A.geriAl(); } },
  { ad: 'YINELE', tr: 'Yinele', kisa: ['REDO'], grup: 'Düzen', aciklama: 'Geri alınanı yineler (Ctrl+Y).', calis: function () { A.yinele(); } },
  { ad: 'KATMANLAR', tr: 'Katmanlar ve özellikler', kisa: ['LA'], grup: 'Düzen', aciklama: 'Özellik · Katman panelini açar.', calis: function () { A.sekmeAc('ozellik'); } },
  { ad: 'ACADIA', tr: 'Acadia\'ya sor', kisa: ['ACADIA'], grup: 'Yardım', aciklama: 'Mimarlık ve çizim asistanı (Alt+A).', calis: function () { A.sekmeAc('acadia'); }, yazilmaz: true },
  { ad: 'TUR', tr: 'Tanıtım turu', kisa: ['TUR'], grup: 'Yardım', aciklama: 'Arayüzü adım adım tanıtır.', calis: function () { A.tur(0); }, yazilmaz: true }
];
var KOMUTLAR = function () {
  return Object.keys(K.TANIM).map(function (ad) { var t = K.TANIM[ad]; return { ad: ad, tr: t.tr, kisa: t.kisa || [], grup: GRUP_AD[t.grup] || t.grup || 'Komut', aciklama: t.aciklama || '', komut: true }; });
};
var aranacak = null;
var dizin = function () {
  if (aranacak) return aranacak;
  aranacak = KOMUTLAR().concat(EYLEM.filter(function (e) { return !e.gizli; })).map(function (o) {
    return { o: o, ad: trn(o.ad), tr: trn(o.tr), trK: trn(o.tr).split(/[\s·,()/]+/), kisa: o.kisa.map(trn), ack: trn(o.aciklama), grup: trn(o.grup) };
  });
  return aranacak;
};
var ara = function (s, sadeceYazilir) {
  var Q = trn(s).trim().split(/\s+/).filter(Boolean); if (!Q.length) return [];
  var out = [];
  dizin().forEach(function (r) {
    if (sadeceYazilir && r.o.yazilmaz) return;
    var top = 0;
    for (var i = 0; i < Q.length; i++) {
      var w = Q[i], p = 0;
      if (r.ad === w || r.kisa.indexOf(w) >= 0) p = 100;
      else if (r.ad.indexOf(w) === 0 || r.kisa.some(function (k) { return k.indexOf(w) === 0; })) p = 78;
      else if (r.tr.indexOf(w) === 0) p = 66;
      else if (r.trK.some(function (k) { return k.indexOf(w) === 0; })) p = 52;
      else if (r.ad.indexOf(w) >= 0 || r.tr.indexOf(w) >= 0) p = 34;
      else if (!sadeceYazilir && r.grup.indexOf(w) === 0) p = 20;
      else if (!sadeceYazilir && w.length >= 3 && r.ack.indexOf(w) >= 0) p = 12;
      if (!p) return; top += p;
    }
    var si = SON.indexOf(r.o.ad); if (si >= 0) top += 8 - si;
    out.push({ o: r.o, p: top });
  });
  out.sort(function (a, b) { return b.p - a.p || a.o.ad.length - b.o.ad.length; });
  return out.map(function (x) { return x.o; });
};
var calistir = function (o) {
  if (!o) return;
  if (o.komut) { sonEkle(o.ad); K.basla(o.ad); var g = q('#cd-girdi'); if (g) g.focus(); }
  else { sonEkle(o.ad); o.calis(); }
};
var ikonAl = function (o) {
  if (o.komut) { var s = q('.cd-arac[data-komut="' + o.ad + '"] svg'); if (s) return s.outerHTML; return IK.genel; }
  return ({ '3B': IK.kup, OYNAT: IK.oynat, GECMIS: IK.saat, HARITA: IK.harita, PALET: IK.ara })[o.ad] || IK.islem;
};
var vurgula = function (metin, s) {
  var w = trn(s).trim().split(/\s+/)[0] || ''; var t = String(metin); if (!w) return X(t);
  var i = trn(t).indexOf(w); if (i < 0) return X(t);
  return X(t.slice(0, i)) + '<mark>' + X(t.slice(i, i + w.length)) + '</mark>' + X(t.slice(i + w.length));
};
/* palet */
var pal = el('div', 'e2-palet'); pal.hidden = true; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', 'Komut paleti');
pal.innerHTML = '<div class="e2-pk"><div class="e2-pa">' + IK.ara + '<input type="text" placeholder="Komut ya da işlem ara… (ör. daire, taşı, duvar, 3B)" aria-label="Komut ara" aria-controls="e2-pl" aria-autocomplete="list" role="combobox" aria-expanded="true" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div class="e2-pl" id="e2-pl" role="listbox" aria-label="Sonuçlar"></div>' +
  '<div class="e2-pf"><span><kbd>↑</kbd><kbd>↓</kbd> gez</span><span><kbd>Enter</kbd> çalıştır</span><span><kbd>Ctrl</kbd><kbd>K</kbd> aç / kapat</span><span style="margin-left:auto" data-p="say"></span></div></div>';
D.body.appendChild(pal);
var pIn = q('input', pal), pL = q('.e2-pl', pal), pS = [], pI = 0, pOnce = null;
var paletCiz = function () {
  var s = pIn.value, h = [], L;
  if (!s.trim()) {
    var son = SON.map(function (ad) { return K.TANIM[ad] ? { ad: ad, tr: K.TANIM[ad].tr, kisa: K.TANIM[ad].kisa || [], grup: GRUP_AD[K.TANIM[ad].grup] || '', aciklama: K.TANIM[ad].aciklama || '', komut: true } : EYLEM.filter(function (e) { return e.ad === ad; })[0]; }).filter(Boolean);
    var gr = [['Son kullanılanlar', son], ['Görünüm ve proje', EYLEM.filter(function (e) { return !e.gizli && son.indexOf(e) < 0; })], ['Komutlar', KOMUTLAR().filter(function (o) { return SON.indexOf(o.ad) < 0; })]];
    pS = []; gr.forEach(function (g) { if (!g[1].length) return; h.push('<div class="e2-pg" role="presentation">' + g[0] + '</div>'); g[1].forEach(function (o) { h.push(satirH(o, pS.length, '')); pS.push(o); }); });
  } else {
    L = ara(s, false).slice(0, 60); pS = L;
    L.forEach(function (o, i) { h.push(satirH(o, i, s)); });
    if (!L.length) h.push('<div class="e2-pbos">“' + X(s) + '” için sonuç yok.<br><small>Türkçe bir soru yazıp Enter\'a basarsan Acadia\'ya sorarım.</small></div>');
  }
  pL.innerHTML = h.join(''); pI = Math.min(pI, Math.max(0, pS.length - 1)); paletSec(pI, false);
  q('[data-p="say"]', pal).textContent = pS.length + ' sonuç';
};
var satirH = function (o, i, s) {
  var k = (o.kisa || []).slice(0, 2);
  return '<button type="button" class="e2-po" role="option" id="e2-po' + i + '" data-i="' + i + '" aria-selected="false"><i>' + ikonAl(o) + '</i><div><b>' + vurgula(o.tr, s) + '</b><small>' + X(o.grup) + (o.aciklama ? ' · ' + X(o.aciklama) : '') + '</small></div><span>' + (o.komut ? '<kbd>' + X(o.ad) + '</kbd>' : '') + k.filter(function (x) { return x !== o.ad; }).map(function (x) { return '<kbd>' + X(x) + '</kbd>'; }).join('') + '</span></button>';
};
var paletSec = function (i, kaydir) {
  var B = qa('.e2-po', pL); if (!B.length) { pIn.removeAttribute('aria-activedescendant'); return; }
  pI = (i + B.length) % B.length;
  B.forEach(function (b, j) { b.setAttribute('aria-selected', j === pI); });
  pIn.setAttribute('aria-activedescendant', 'e2-po' + pI);
  if (kaydir !== false) B[pI].scrollIntoView({ block: 'nearest' });
};
var paletAc = function () {
  if (!pal.hidden) { paletKapat(); return; }
  if (zaman.aktif) taBitir();
  pOnce = D.activeElement; pal.hidden = false; pIn.value = ''; pI = 0; paletCiz(); pIn.focus(); ipGizle();
};
var paletKapat = function (odakGeri) { if (pal.hidden) return; pal.hidden = true; if (odakGeri !== false) { var g = q('#cd-girdi'); if (pOnce && pOnce.focus && pOnce !== D.body) pOnce.focus(); else if (g) g.focus(); } };
pIn.addEventListener('input', function () { pI = 0; paletCiz(); });
pIn.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowDown') { e.preventDefault(); paletSec(pI + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); paletSec(pI - 1); }
  else if (e.key === 'PageDown') { e.preventDefault(); paletSec(Math.min(pS.length - 1, pI + 8)); }
  else if (e.key === 'PageUp') { e.preventDefault(); paletSec(Math.max(0, pI - 8)); }
  else if (e.key === 'Enter') {
    e.preventDefault(); var o = pS[pI];
    if (o) { paletKapat(false); calistir(o); return; }
    var t = pIn.value.trim(); if (t && window.CACADIA) { paletKapat(false); window.CACADIA.gonder(t); }
  }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); paletKapat(); }
  else if (e.key === 'Tab') { e.preventDefault(); paletSec(pI + (e.shiftKey ? -1 : 1)); }
});
pL.addEventListener('click', function (e) { var b = e.target.closest('.e2-po'); if (!b) return; var o = pS[+b.getAttribute('data-i')]; paletKapat(false); calistir(o); });
pL.addEventListener('mousemove', function (e) { var b = e.target.closest('.e2-po'); if (b && +b.getAttribute('data-i') !== pI) paletSec(+b.getAttribute('data-i'), false); });
pal.addEventListener('pointerdown', function (e) { if (e.target === pal) paletKapat(); });
D.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K' || (e.shiftKey && (e.key === 'p' || e.key === 'P')))) { e.preventDefault(); e.stopPropagation(); paletAc(); }
}, true);
/* satır içi öneri */
var gir = q('#cd-girdi'), satir = gir && gir.closest('.cd-satir');
var oner = el('div', 'e2-oner e2-cam'); oner.hidden = true; oner.setAttribute('role', 'listbox'); oner.id = 'e2-oner'; oner.setAttribute('aria-label', 'Komut önerileri');
var oL = [], oI = -1;
var onerKapat = function () { oner.hidden = true; oL = []; oI = -1; if (gir) { gir.setAttribute('aria-expanded', 'false'); gir.removeAttribute('aria-activedescendant'); } };
var yazilis = function (o) { return o.komut ? o.ad : (o.kisa[0] || o.ad); };
var onerCiz = function () {
  oner.innerHTML = oL.map(function (o, i) { return '<button type="button" role="option" id="e2-on' + i + '" data-i="' + i + '" aria-selected="' + (i === oI) + '"><b>' + X(yazilis(o)) + '</b><span>' + vurgula(o.tr, gir.value) + '</span><small>' + X((o.kisa || []).filter(function (k) { return k !== yazilis(o); }).slice(0, 2).join(' · ')) + '</small></button>'; }).join('') +
    '<div class="e2-oi"><kbd class="e2k">Tab</kbd> tamamla <kbd class="e2k">↑↓</kbd> seç <kbd class="e2k">Enter</kbd> çalıştır</div>';
  if (oI >= 0) gir.setAttribute('aria-activedescendant', 'e2-on' + oI); else gir.removeAttribute('aria-activedescendant');
};
var onerGuncelle = function () {
  var v = gir.value.trim();
  if (K.aktif || !v || /^[@\d\-+.,;(]/.test(v) || /\s/.test(v)) { onerKapat(); return; }
  oL = ara(v, true).slice(0, 6);
  if (!oL.length || (oL.length === 1 && trn(yazilis(oL[0])) === trn(v))) { onerKapat(); return; }
  oI = -1; oner.hidden = false; gir.setAttribute('aria-expanded', 'true'); onerCiz();
};
if (gir && satir) {
  satir.appendChild(oner);
  gir.setAttribute('role', 'combobox'); gir.setAttribute('aria-controls', 'e2-oner'); gir.setAttribute('aria-expanded', 'false'); gir.setAttribute('aria-autocomplete', 'list');
  gir.addEventListener('input', onerGuncelle);
  gir.addEventListener('blur', function () { setTimeout(onerKapat, 160); });
  gir.addEventListener('keydown', function (e) {
    if (oner.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); oI = (oI + (e.key === 'ArrowDown' ? 1 : -1) + oL.length + 1) % (oL.length + 1); if (oI === oL.length) oI = -1; onerCiz(); return; }
    if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); var o = oL[oI < 0 ? 0 : oI]; gir.value = yazilis(o); onerKapat(); return; }
    if (e.key === 'Enter' && oI >= 0) { gir.value = yazilis(oL[oI]); onerKapat(); return; }
    if (e.key === 'Enter' || e.key === 'Escape') onerKapat();
  }, true);
  oner.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  oner.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var o = oL[+b.getAttribute('data-i')]; gir.value = ''; onerKapat(); calistir(o); });
}
/* yazılı işlem adları (3B, OYNAT, GEÇMİŞ, HARİTA, TEMA, PALET) */
var oz0 = K.ozel;
K.ozel = function (t) {
  var u = trn(t).trim();
  var m = { '3b': uc.ac, '3d': uc.ac, 'kutle': uc.ac, 'oynat': oynatAc, 'timelapse': oynatAc, 'gecmis': function () { gecmisGoster(); }, 'history': function () { gecmisGoster(); }, 'harita': function () { haritaGoster(); }, 'minimap': function () { haritaGoster(); }, 'tema': temaSonraki, 'palet': paletAc };
  if (m[u]) { m[u](); return true; }
  return oz0 ? oz0.apply(this, arguments) : false;
};
/* son kullanılan komutlar */
var kb0 = K.basla;
K.basla = function (ad) { var r = kb0.apply(this, arguments); if (r) sonEkle(ad); return r; };

/* =========================================================================================
   ÜST ÇUBUK DÜĞMELERİ
   ========================================================================================= */
var ustR = q('.cd-ust-r');
if (ustR && temaBtn) {
  var ub = function (id, etiket, ikon, fn) { var b = el('button', 'cd-tb ik e2-ub', ikon); b.type = 'button'; b.setAttribute('aria-label', etiket); b.title = etiket; b.setAttribute('data-e2', id); b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); ustR.insertBefore(b, temaBtn); return b; };
  ub('palet', 'Komut paleti (Ctrl+K)', IK.ara, paletAc);
  ub('gecmis', 'Geçmiş paneli', IK.saat, function () { gecmisGoster(); }).setAttribute('aria-pressed', 'false');
  ub('harita', 'Mini harita', IK.harita, function () { haritaGoster(); }).setAttribute('aria-pressed', String(harita.acik));
  ub('3b', '3B kütle önizleme', IK.kup, function () { uc.ac(); });
  ub('oynat', 'Çizimi oynat', IK.oynat, oynatAc);
  q('.e2-ub[data-e2="harita"]').classList.toggle('on', harita.acik);
  if (!ls.get('tanitildi', false)) { qa('.e2-ub').forEach(function (b) { b.classList.add('yeni'); }); ls.set('tanitildi', true); setTimeout(function () { qa('.e2-ub.yeni').forEach(function (b) { b.classList.remove('yeni'); }); }, 2600); }
}

/* =========================================================================================
   12) PENCERE GEÇİŞLERİ (açılış CSS ile; kapanışta kısa bir sönme)
   ========================================================================================= */
var mNo = 0, md0 = A.modal, kp0 = A.kapat, modal = q('#cd-modal');
A.modal = function () { mNo++; if (modal) modal.classList.remove('e2-kapan'); return md0.apply(this, arguments); };
A.kapat = function () {
  if (!modal || modal.hidden || azHareket() || D.hidden) return kp0.apply(this, arguments);
  if (modal.classList.contains('e2-kapan')) return;
  var no = mNo, self = this, args = arguments; modal.classList.add('e2-kapan');
  setTimeout(function () { modal.classList.remove('e2-kapan'); if (no === mNo) kp0.apply(self, args); }, 165);
};

/* =========================================================================================
   ÇİZİM SONRASI KANCALAR
   ========================================================================================= */
var cz0 = U.cizildi;
U.cizildi = function () {
  if (cz0) try { cz0.apply(this, arguments); } catch (e) { }
  try { fxKontrol(); } catch (e) { }
  try { hudGuncelle(); } catch (e) { }
  try { haritaCiz(); } catch (e) { }
};
var sd0 = A.secimDegisti;
A.secimDegisti = function () { var r = sd0.apply(this, arguments); try { hudGuncelle(); } catch (e) { } return r; };

/* =========================================================================================
   BAŞLANGIÇ
   ========================================================================================= */
temaUygula(ls.get('tuval', null) || U.tema, false);
sonBelge = U.d;
gecmisCiz();
U.ciz(true);

/* test ve hata ayıklama için */
W.CEK2 = { paletAc: paletAc, paletKapat: paletKapat, ara: ara, temaUygula: temaUygula, temalar: TEMA, uc: uc, oynat: oynatAc, oynatBitir: taBitir, zaman: function () { return zaman; }, gecmis: function () { return { geri: gG.slice(), ileri: gI.slice() }; }, gecmisGoster: gecmisGoster, gecmisGit: gecmisGit, harita: haritaGoster, olcuBilgi: olcuBilgi, fx: function () { return fxL.length; } };
})();
